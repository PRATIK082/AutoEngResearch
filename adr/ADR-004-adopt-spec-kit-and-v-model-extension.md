# ADR-004: Adopt GitHub Spec Kit and the V-Model Extension

- **Status:** Accepted
- **Date:** 2026-12-25
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Requirements and safety reviewers, research agents, contributors using OpenCode
- **Supersedes:** none

## Context

Feature-level work under `specs/` needs a repeatable, regulated V-model workflow instead of ad hoc Markdown or flat web-application specs. Automotive deliverables must pair each design or requirement artifact with its verification artifact, include hazard analysis, keep bidirectional traceability, gate on document status, and produce coverage evidence that stands up to ASPICE and ISO 26262 review.

GitHub Spec Kit provides a spec-driven development workflow (constitution, specify, clarify, plan, tasks, implement) with integrations for AI coding agents, and its templates target software product features. On its own it does not enforce V-model pairing, hazard analysis, architecture-to-module decomposition, coverage gates, or traceability matrix generation for regulated hardware and software items. The repository therefore needed either a purpose-built extension or a different framework.

The `spec-kit-v-model` extension adds 17 commands across four V-model levels plus a bridge to implementation: requirements, acceptance, system design and test, hazard analysis, architecture design and integration test, module design and unit test, impact analysis, peer review, traceability, test-results ingestion, audit report, and V-Model-aware plan, tasks, and implement commands. It ships templates, deterministic coverage validators, and a domain overlay mechanism whose valid domains include `iso_26262`, `do_178c`, and `iec_62304`.

Constraints and environment facts:

- OpenCode is the agent runtime for this repository (`.opencode/` holds the generated commands).
- The repository runs on Windows without `pwsh` (PowerShell 7) installed. Upstream Spec Kit installation guidance assumes Python 3.11+, `uv`, and PowerShell 7+ for PowerShell scripts. In this environment the extension's validators must be invoked through Windows PowerShell 5.1 (`powershell -NoProfile -ExecutionPolicy Bypass -File ...`), as recorded in the playbook.
- Tooling, templates, and scripts are vendored under `.specify/`; versions must be pinned so every contributor and agent runs the same rules.
- An ISO 26262 overlay improves the engineering workflow, but it is not a certified safety case and does not qualify tools under ISO 26262-8.

## Decision

Adopt **GitHub Spec Kit (Specify CLI) 1.5.1** with the **spec-kit-v-model extension 0.7.2**, an **OpenCode** integration, and the **ISO 26262 domain overlay** for Layer 2 feature specs under `specs/NNN-kebab-name/`.

### Pinned configuration

| Item | Value | Evidence in repository |
|---|---|---|
| Spec Kit CLI | 1.5.1 | `.specify/init-options.json` (`speckit_version: 1.5.1`), `.specify/integration.json` (`version: 1.5.1`) |
| Agent integration | OpenCode with PowerShell scripts, dot invocation separator | `.specify/init-options.json` (`ai: opencode`, `integration: opencode`, `script: ps`), `.specify/integration.json` |
| Feature numbering | Sequential (`NNN`) | `.specify/init-options.json` (`feature_numbering: sequential`) |
| V-Model extension | v-model 0.7.2 (MIT) | `.specify/extensions/v-model/extension.yml` (`version: "0.7.2"`) |
| Domain overlay | ISO 26262 | `.specify/extensions/v-model/v-model-config.yml` (`domain: "iso_26262"`) |
| Artifact output | `specs/<feature>/v-model/` | `output_dir: "v-model"` and playbook section 8 |

### Workflow and artifacts

- Feature folder: `specs/NNN-kebab-name/` with automotive deliverable names such as `001-walk-away-locking`; content consists of `spec.md`, `plan.md`, `tasks.md`, and `v-model/`.
- OpenCode commands are generated under `.opencode/commands/speckit.*.md`, covering the core Spec Kit commands (`speckit.constitution`, `speckit.specify`, `speckit.clarify`, `speckit.plan`, `speckit.tasks`, `speckit.analyze`, `speckit.checklist`, `speckit.implement`, `speckit.converge`) and the extension commands (for example `speckit.v-model.requirements`, `speckit.v-model.acceptance`, `speckit.v-model.system-design`, `speckit.v-model.system-test`, `speckit.v-model.hazard-analysis`, `speckit.v-model.architecture-design`, `speckit.v-model.integration-test`, `speckit.v-model.module-design`, `speckit.v-model.unit-test`, `speckit.v-model.trace`, `speckit.v-model.peer-review`, `speckit.v-model.impact-analysis`, `speckit.v-model.audit-report`, and the plan, tasks, and implement bridge commands).
- Extension hooks configured in `.specify/extensions.yml` offer `speckit.v-model.requirements` after specification, `speckit.v-model.trace` after tasks, and traceability checks before and after implementation.
- V-Model artifact order (from `.specify/extensions/v-model/templates/*.md`):
  1. `requirements.md` - `REQ-001...` plus `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`; header status Approved.
  2. `acceptance-plan.md` - `ATP-*` test cases and `SCN-*` Given/When/Then scenarios.
  3. `system-design.md` plus `system-test.md` - `SYS-*`, `STP-*`, `STS-*`.
  4. `hazard-analysis.md` - `HAZ-*` rows with operational state, severity, likelihood, risk, mitigation reference, and residual risk.
  5. `architecture-design.md` plus `integration-test.md` - `ARCH-*`, `ITP-*`, `ITS-*`.
  6. `module-design.md` plus `unit-test.md` - `MOD-*`, `UTP-*`, `UTS-*`.
  7. `traceability-matrix.md` - generated or validated with `build-matrix.ps1`.
  8. `plan.md` and `tasks.md` - Spec Kit bridge artifacts; `tasks.md` must follow the headings checked by `validate-core-schema.ps1 -Tasks`.
- Requirements, design, test, hazard, and traceability artifacts remain separate linked files per ADR-002, with a 100% coverage threshold configured in the extension config.

### ISO 26262 domain overlay

- The extension configuration `.specify/extensions/v-model/v-model-config.yml` sets `domain: "iso_26262"`, `output_dir: "v-model"`, `coverage_threshold: 100`, requirement categories functional, non-functional, interface, and constraint, and verification methods Test, Inspection, Analysis, and Demonstration.
- With a domain set, the extension's commands and templates load domain-specific enrichment (severity scales, coverage techniques, coding standards) and expose `validate-domain-profile.ps1`. Per the playbook, `validate-domain-profile.ps1` prints `DOMAIN: SKIP` when no repository-root `v-model-config.yml` exists; the extension config is the active profile.
- The overlay is an engineering aid. It does not replace a project safety plan, hazard analysis and risk assessment sign-off, confirmation measures, or tool qualification.

### Validator invocation on Windows

`pwsh` is not installed in this environment; call Windows PowerShell directly and run the inner validators individually. Do **not** call `run-v-model-gate.ps1`, because it shells out to `pwsh`.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/NNN-feature/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/NNN-feature/v-model -Output specs/NNN-feature/v-model/traceability-matrix.md
```

All five coverage validators must exit 0; `validate-artifact-status.ps1` verifies the Approved status header; `build-matrix.ps1` writes `traceability-matrix.md`.

## Consequences

### Positive

- Enforces a regulated V-model workflow: paired development and test artifacts, hazard analysis, 100% coverage gates, and generated traceability matrices.
- OpenCode commands make the workflow repeatable for contributors and research agents without inventing a process per feature.
- Deterministic PowerShell validators check structure, pairing, parent links, status headers, and coverage before merge, reducing review effort.
- The ISO 26262 overlay tunes templates and commands to automotive safety expectations, and impact analysis and peer review support change control.
- Pinned versions and vendored files make runs reproducible; the extension is MIT-licensed open source.

### Negative / Trade-offs

- Upstream tooling moves quickly; pinning 1.5.1 and 0.7.2 means upgrades are deliberate tasks (re-run checks, update this ADR, regenerate commands).
- `pwsh` is absent, so the all-in-one `run-v-model-gate.ps1` cannot be used and contributors must run seven commands (six validators plus matrix build) manually or through a future wrapper.
- The artifact set is verbose: many files per feature, strict table column layouts, and template placeholders (`[ ]`, `TODO`) that must be removed.
- Upstream install and upgrade guidance requires Python 3.11+, `uv`, and PowerShell 7+ for Windows PowerShell scripts; Windows PowerShell 5.1 compatibility of individual validators is relied on here and should be rechecked on upgrades.
- The ISO 26262 overlay is not tool qualification or a substitute for human safety sign-off.

### Neutral

- `.specify/` and `.opencode/commands/speckit.*` are tool-managed vendored files; they are not hand-edited.
- `specs/` is feature-scoped while handbook records stay in `book/` and `ecus/`; the two layers link by explicit IDs (ADR-002).
- Spec Kit's `spec.md`, `plan.md`, and `tasks.md` remain the intent and work-breakdown layer around the V-Model artifact set.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| OpenSpec | Lighter spec-driven change proposals and specs, but it lacks built-in V-model pairing, hazard analysis, coverage validators, and generated traceability matrices expected for ASPICE and ISO 26262 evidence; comparable rigor would require custom scripts and templates. |
| GSD (Get Shit Done) | Focuses on planning and context management for coding agents, not regulated requirements, design, and test decomposition, hazard analysis, or audit artifacts; does not provide deterministic coverage gates. |
| Plain Markdown with hand-written templates | Zero dependencies and flexible, but no deterministic validation, no pairing or coverage enforcement, no generated traceability matrix, and no hooked command workflow; drift and omissions become likely as feature count grows. |

## Compliance and Enforcement

- `.specify/` and `.opencode/commands/speckit.*` are the normative tooling paths. Do not modify `.specify/extensions/**` or `.specify/scripts/**` by hand; upgrades go through the tooling and update the version table in this ADR.
- Feature folders follow `specs/NNN-kebab-name/` with sequential numbering; names describe an automotive deliverable (`001-walk-away-locking`).
- Canonical artifacts follow `.specify/extensions/v-model/templates/*.md` exactly, including table column layouts; the first `**Status**:` line is `**Status**: Approved`; placeholders (`[ ]`, `TODO`) are removed or filled; IDs follow the validator regexes and use ASCII hyphens with `->` for arrows.
- Run the validators listed above from the repository root before opening or merging a feature-spec pull request; all five coverage validators must exit 0 and the matrix must be regenerated with `build-matrix.ps1`.
- `validate-core-schema.ps1 -Tasks` checks `tasks.md`; `validate-domain-profile.ps1` checks the domain profile.
- Never invoke `run-v-model-gate.ps1` while `pwsh` is absent from the environment.
- Playbook section 8 is the operational reference; if versions or invocation change, update this ADR (or supersede it) and the playbook together.

## Related Decisions and References

- [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) - artifact separation and pairing rules enforced by the extension
- [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - diagram sources referenced from design artifacts
- [ADR-001](ADR-001-domain-based-repository-taxonomy.md) - `specs/` placement in the repository taxonomy
- [ADR-003](ADR-003-body-domain-as-first-deep-dive.md) - first feature spec used to prove the toolchain
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 3.2 and 8
- Repository constitution (`../.specify/memory/constitution.md`, local-only)
- Spec Kit init options (`../.specify/init-options.json`, local-only), integration state (`../.specify/integration.json`, local-only), V-Model extension manifest (`../.specify/extensions/v-model/extension.yml`, local-only), and extension config (`../.specify/extensions/v-model/v-model-config.yml`, local-only)
- [GitHub Spec Kit](https://github.com/github/spec-kit) (accessed 2026-12-25)
- [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) (accessed 2026-12-25)
- [VDA QMC - Automotive SPICE](https://vda-qmc.de/en/automotive-spice/) (accessed 2026-12-25)
- [ISO 26262-1:2018 - Road vehicles - Functional safety](https://www.iso.org/standard/68383.html) (accessed 2026-12-25)
