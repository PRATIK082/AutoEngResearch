# ADR-002: Separate Requirements, Scenarios, and Design Artifacts

- **Status:** Accepted
- **Date:** 2026-12-25
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Domain authors, safety and requirements reviewers, research agents
- **Supersedes:** none

## Context

Automotive development must show traceability between stakeholder needs, requirements, design, verification, and hazards. Automotive SPICE (SWE.1-SWE.6 and supporting processes) expects bidirectional traceability and consistency across requirements, design, and test; ISO 26262 requires traceability from safety requirements through design to verification and confirmation measures; ISO/SAE 21434 extends similar expectations to cybersecurity. Reviewers and assessors ask for evidence that every requirement is decomposed, implemented, and verified, and that every test and design element traces back to a need.

Early handbook drafts tend to put narrative, requirements, scenarios, design views, and test notes on one long page. That is quick to start but hard to verify: gaps hide inside prose, two authors collide on one file, diffs are noisy, and automated validation cannot reliably read record boundaries or parent links. The repository also runs two layers that must stay aligned:

- **Handbook layer** (`book/`, `ecus/`): narrative domain reference with human-readable requirement and scenario records, plus per-ECU traceability.
- **Spec Kit V-Model layer** (`specs/NNN-kebab-name/v-model/`): feature-scoped, validator-enforced requirements, design, tests, hazards, and traceability.

Constraints: everything stays in Git-versioned Markdown, validators must run offline in Windows PowerShell 5.1, there is no ALM or database backend, and the separation must work for both humans and AI agents producing files in parallel.

## Decision

Requirements, scenarios, design artifacts, and traceability are **separate, single-responsibility, ID-linked files or record units**. They are never merged into one monolithic page, and each layer keeps its own ID scheme with explicit cross-links between layers.

### Handbook layer (`book/` and `ecus/`)

- Requirement records use `REQ-BODY-<FUNC>-NNN` (plus `REQ-BODY-SYS-NNN`, `StR-BODY-<AREA>-NNN`, `IF-<ECU>-<SWC>-NNN`, and `REQ-<ECU>-<SWC>-NNN`) and the nine-field record format from playbook section 4: `ID`, `Title`, `Requirement`, `Rationale`, `ASIL`, `Source`, `Verification`, `Scenarios`, `Status` (`Draft | In review | Approved | Deprecated`). Requirement types cover functional, performance, safety (ASIL), security, diagnostics (DTC/UDS), configuration, interface, and environmental/EMC where relevant; `shall` is mandatory and `should` is recommended.
- Scenario records use `SCN-BODY-<FUNC>-NNN` (plus `SCN-BODY-SYS-NNN`, `SCN-<ECU>-<SWC>-NNN`, and `UC-<ECU>-<SWC>-NNN`) and the eight-field record format from playbook section 5: `Scenario ID`, `Title`, `Preconditions`, `Trigger`, `Expected Behavior`, `Fault Injection`, `Recovery`, `Linked Requirements`, written as Given/When/Then with normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, and diagnostic coverage.
- Function pages describe purpose, state machine, flows, diagnostics, safety/security, interfaces, and failure modes, and **reference** their allocated requirement and scenario records. The domain catalogues under `book/02-domains/<domain>/04-requirements/` and `05-scenarios/` (for Body: `REQ-BODY-SYS-*`, `StR-BODY-*`, `SCN-BODY-SYS-*`) are the roll-up files.
- Deep dives own their extension ID blocks and stand apart from the base function pages.
- Traceability is a separate linked view: per-domain traceability and per-ECU `requirements-trace.md` map SWC requirement -> body requirement -> scenario -> verification/test, and every Body ECU traceability table references at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario.

### Spec Kit V-Model layer (`specs/NNN-kebab-name/v-model/`)

- Each concern is its own file, generated from `.specify/extensions/v-model/templates/*.md` and validated by the `spec-kit-v-model` 0.7.2 scripts: `requirements.md` (`REQ-001`, `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`), `acceptance-plan.md` (`ATP-*`, `SCN-*`), `system-design.md` plus `system-test.md` (`SYS`, `STP`, `STS`), `hazard-analysis.md` (`HAZ-*`), `architecture-design.md` plus `integration-test.md` (`ARCH`, `ITP`, `ITS`), `module-design.md` plus `unit-test.md` (`MOD`, `UTP`, `UTS`), and `traceability-matrix.md`.
- Left-side (design and requirements) and right-side (test) artifacts are paired by base key: `REQ-NF-001` with `ATP-NF-001-A`, `ATP-001-A` with `SCN-001-A1`, and equivalently at system, architecture, integration, module, and unit levels. Every `REQ` appears as a parent in a `system-design.md` decomposition row, every `SYS` as an architecture parent, every `ARCH` as a module parent, and every `SYS` is covered by a `HAZ` row with a mitigation reference.
- `traceability-matrix.md` is a derived artifact regenerated with `build-matrix.ps1`; it is validated, not hand-maintained.
- `spec.md`, `plan.md`, and `tasks.md` stay the Spec Kit intent and work-breakdown files and link to the V-Model artifacts; they do not duplicate requirement, design, or test records.

### Across layers

- Handbook IDs and V-Model IDs are different namespaces; neither implies the other. Cross-layer links are explicit references in the relevant records (for example, a feature for walk-away locking cites `REQ-BODY-DOOR-014` and scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022` from the handbook).
- Changes flow through IDs and impact analysis, not copied prose.

## Consequences

### Positive

- Single responsibility: each file or record has one owner, one review lens, and smaller, reviewable diffs; agents can author separate artifacts in parallel without merge collisions.
- Traceability becomes machine-checkable: ID patterns, parent columns, status headers, pairing rules, and coverage validators catch missing links before merge.
- ASPICE-, ISO 26262-, and ISO/SAE 21434-style evidence is easier to assemble because requirement -> design -> test -> hazard chains are explicit in the Spec Kit V-Model layer and readable in the handbook.
- Handbook narrative stays approachable for learning while records remain structured and reusable.
- Regenerating `traceability-matrix.md` and running impact analysis replaces manual matrix maintenance.

### Negative / Trade-offs

- More files and more navigation than a single page; each function or feature spans several linked documents.
- Contributors and agents must respect two ID schemes and exact table column layouts that validators parse; formatting mistakes fail gates.
- Link drift is still possible if records are edited without updating counterpart links; validators only cover the V-Model layer, so the handbook layer relies on review and traceability tables.
- Small changes can touch several files (requirement, scenario, trace, test), increasing coordination cost.

### Neutral

- The handbook and V-Model layers intentionally coexist: the handbook is the domain reference and teaching surface, while `specs/` is the feature-scoped regulated artifact set.
- Traceability matrices and reports are derived views over source records, not additional sources of truth.
- The record formats are Markdown-native; structured exports (CSV, JSON, or query stores) can be generated later without changing the authoring model.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| Monolithic pages (one page per function or feature containing narrative, requirements, scenarios, design, and tests together) | Fastest to start, but large diffs, single-file ownership, and merged review concerns; validators cannot reliably prove pairing or coverage; traceability goes stale inside prose; contradicts single-responsibility and the V-Model pairing model. |
| Wiki-only authoring (GitHub Wiki or an external wiki) | Convenient editing, but outside pull-request review and CI validation, weak version linkage to repository artifacts, harder automated checking, and easy to drift from the code and templates. |
| Spreadsheets as the source of truth (Excel/CSV traceability matrix) | Familiar to assessors, but binary files and row locking cause merge conflicts, content sits apart from narrative and templates, PR review is poor, and IDs get duplicated; spreadsheets are acceptable only as generated exports. |

## Compliance and Enforcement

- Source templates: `templates/requirement-template.md`, `templates/scenario-template.md`, `templates/function-template.md`, `templates/ecu-template.md`, `templates/swc-template.md`, `templates/use-case-template.md`, and `.specify/extensions/v-model/templates/*.md`.
- ID uniqueness and formatting follow playbook section 3; IDs use ASCII hyphens and arrows in parsed files are written as `->`.
- Handbook checks (playbook section 9): every requirement record has all nine fields and an allowed status; each function page has at least 5 requirements, at least 3 Given/When/Then scenarios, at least 1 Mermaid state machine, diagnostics, safety/security, and failure modes; every ECU traceability table references at least one `REQ-BODY-*` and one `SCN-BODY-*`.
- V-Model validators (run from the repository root with Windows PowerShell 5.1; `pwsh` is not installed, so do not call `run-v-model-gate.ps1`):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/NNN-feature/v-model -Output specs/NNN-feature/v-model/traceability-matrix.md
```

- All five coverage validators (`requirement`, `system`, `architecture`, `module`, `hazard`) must exit 0 before merge; `validate-artifact-status.ps1` requires the first `**Status**:` line to be Approved; `build-matrix.ps1` regenerates the traceability matrix; `validate-core-schema.ps1 -Tasks` checks `tasks.md` headings.
- PR checklist: no orphan requirement (missing source, scenario, or verification), no orphan scenario (missing linked requirement), no orphan design or test ID, and no hand-edited contents in `traceability-matrix.md`.
- Changes to record formats or ID rules require a superseding ADR and coordinated updates to templates and validators.

## Related Decisions and References

- [ADR-001](ADR-001-domain-based-repository-taxonomy.md) - where each artifact type lives
- [ADR-003](ADR-003-body-domain-as-first-deep-dive.md) - first domain applying these record formats
- [ADR-004](ADR-004-adopt-spec-kit-and-v-model-extension.md) - tooling and validation for the V-Model layer
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 3-5, 7-9
- [VDA QMC - Automotive SPICE](https://vda-qmc.de/en/automotive-spice/) (accessed 2026-12-25)
- [ISO 26262-1:2018 - Road vehicles - Functional safety](https://www.iso.org/standard/68383.html) (accessed 2026-12-25)
- [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
- [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) (accessed 2026-12-25)
