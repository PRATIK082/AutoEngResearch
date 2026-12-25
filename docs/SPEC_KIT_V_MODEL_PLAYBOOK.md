# Spec Kit + V-Model Playbook (AutoEngResearch)

**Version:** 1.0.0 (2026-12-25)  
**Audience:** contributors, research agents, reviewers.  
**Companion documents:** `.specify/memory/constitution.md`, `Task.md`, `CONTRIBUTING.md`.

This repository has **two working layers** that must stay linked:

1. **Layer 1 - Domain & ECU handbook**: `book/` (domain-first narrative, functions, requirements, scenarios, failure modes) and `ecus/` (ECU → SWC → use cases → design).
2. **Layer 2 - Spec Kit / V-Model feature specs**: `specs/NNN-feature/` containing `spec.md`, `plan.md`, `tasks.md` and paired V-Model artifacts in `v-model/`, validated by the installed `spec-kit-v-model` extension.

```
Vehicle feature -> System function -> Logical architecture -> ECU/HW/SW allocation
-> Requirements (all types) -> Scenarios -> Verification
```

## 1. Repository map (new top-level structure)

| Path | Purpose | Template |
|---|---|---|
| `book/00-front-matter/` | Reading guide, conventions, notation | - |
| `book/01-vehicle-ee-architecture/` | Domain vs zonal, central HPC, gateways/networks, power modes | domain / function |
| `book/02-domains/<domain>/` | Domain READMEs (10 required sections) | `templates/domain-template.md` |
| `book/02-domains/body/` | First deep dive: 9 function pages, deep dives, requirements, scenarios, interfaces, diagnostics, failure modes, diagrams | `templates/function-template.md` |
| `book/03-platform/` | Middleware, OS & hypervisor, HPC, diagnostics, OTA | `templates/domain-template.md` |
| `book/04-requirements/` | Traceability matrix, requirement conventions | `templates/requirement-template.md` |
| `book/05-scenarios/` | Scenario library and conventions | `templates/scenario-template.md` |
| `book/06-design/` | Design methodology (V-model, SWC design, working concept) | - |
| `book/07-problem-patterns/` | Problem-pattern library | `templates/problem-pattern-template.md` |
| `book/08-standards/` | Standards map and compliance notes | - |
| `ecus/` | ECU catalogue, one folder per ECU with SWCs | `templates/ecu-template.md`, `templates/swc-template.md`, `templates/use-case-template.md` |
| `specs/NNN-feature/` | Spec Kit feature with `v-model/` artifacts | `.specify/extensions/v-model/templates/` |
| `templates/` | Reusable authoring templates | - |
| `diagrams/` | Cross-cutting Mermaid and SysML v2 sources | - |
| `adr/` | Architecture Decision Records | `templates/adr-template.md` |
| `.github/` | PR/issue templates and validation workflow | - |
| `docs/reality-check/` | Reality cross-check reports and sources | - |
| `research/` | Legacy 289-record research corpus (frozen; do not rewrite) | - |

## 2. Authoring rules

- GitHub-flavored Markdown, one H1 per file, stable heading names.
- Every factual automotive claim that is not common sense needs a source URL. Use inline links such as `([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/))` or a `## References` table at the end.
- Mark **normative** statements (standard clause), **vendor** statements (datasheet/OEM claim), and **assumption** (engineering estimate) distinctly. Label illustrative numbers *(illustrative)*.
- Do not invent measurements, lifecycle durations, or price figures. Where a number matters (e.g. wake debounce, lock timeout), give a sourced range or an explicit engineering assumption.
- Include a `## Reality cross-check` section on major pages: Claim | Reality / source | Notes. At least two independent public sources for a domain/ECU/function page.
- Never modify `research/**`, `.specify/extensions/**`, `.specify/scripts/**` or existing content outside your ownership when working as a delegated agent.
- ASCII hyphens in IDs; avoid Unicode arrows in files that validators parse (use `->`).
- Relative links only inside the repo; check them. Prefer linking to files that exist or are guaranteed to be created in this wave.

## 3. ID rules

### 3.1 Handbook layer

| Entity | Pattern | Example |
|---|---|---|
| Domain function requirement | `REQ-BODY-<FUNC>-NNN` | `REQ-BODY-DOOR-014` |
| Domain function scenario | `SCN-BODY-<FUNC>-NNN` | `SCN-BODY-EXT-012` |
| Stakeholder need | `StR-BODY-<AREA>-NNN` | `StR-BODY-ACCESS-003` |
| System-level body requirement | `REQ-BODY-SYS-NNN` | `REQ-BODY-SYS-001` |
| Problem pattern | `PP-BODY-NNN` | `PP-BODY-001` |
| ADR | `ADR-NNN` | `ADR-001` |
| ECU | `ECU-<DOMAIN>-<CODE>` | `ECU-BODY-BCM` |
| SWC | `SWC-<ECU>-<NAME>` | `SWC-BCM-LIGHT` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| SWC use case | `UC-<ECU>-<SWC>-NNN` | `UC-BCM-LIGHT-001` |
| SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` |
| Interface / signal | `IF-<ECU>-<SWC>-NNN` | `IF-BCM-LIGHT-001` |

`<FUNC>` codes: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access & security (walk-away locking uses the `REQ-BODY-DOOR-014` / `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` example from `Task.md`), `SYS` body cross-cutting.

Non-body domain READMEs may propose their own domain prefixes until a domain is promoted to deep-dive status. Known proposed prefixes: `PWT` (powertrain, see `book/02-domains/powertrain/README.md`). Confirm and register a prefix here before reusing it in validated specs.

Function-page ID blocks (do not exceed your block; deep dives use their own extension block):

| Owner | Requirement block | Scenario block |
|---|---|---|
| exterior-lighting page | REQ-BODY-EXT-011..030 | SCN-BODY-EXT-011..020 |
| interior-lighting page | REQ-BODY-INT-001..010 | SCN-BODY-INT-001..005 |
| door-control page | REQ-BODY-DOOR-001..010 | SCN-BODY-DOOR-001..010 |
| window-control page | REQ-BODY-WIN-001..010 | SCN-BODY-WIN-001..005 |
| mirror-control page | REQ-BODY-MIR-001..010 | SCN-BODY-MIR-001..005 |
| seat-comfort page | REQ-BODY-SEAT-001..010 | SCN-BODY-SEAT-001..005 |
| climate-control page | REQ-BODY-CLI-001..010 | SCN-BODY-CLI-001..005 |
| wiper-and-washer page | REQ-BODY-WIP-001..010 | SCN-BODY-WIP-001..005 |
| access-and-security page | REQ-BODY-DOOR-011..030, REQ-BODY-ACC-001..010 | SCN-BODY-DOOR-021..030, SCN-BODY-ACC-001..005 |
| exterior lighting deep dive | REQ-BODY-EXT-031..045 | SCN-BODY-EXT-021..030 |
| seat & comfort deep dive | REQ-BODY-SEAT-011..025 | SCN-BODY-SEAT-011..020 |
| door & access deep dive | REQ-BODY-DOOR-031..045 | SCN-BODY-DOOR-031..040 |
| body requirements catalogue | REQ-BODY-SYS-001..030, StR-BODY-* | - |
| body scenarios catalogue | SCN-BODY-SYS-001..030 | - |

Mandatory Task.md examples that must exist: `REQ-BODY-DOOR-014` (walk-away locking, ASIL QM, source `StR-BODY-ACCESS-003`, scenarios `SCN-BODY-DOOR-021`/`SCN-BODY-DOOR-022`), `SCN-BODY-EXT-012` (low beam activation with automatic light control), and `SCN-BODY-EXT-012`'s fault-injection/recovery fields.

### 3.2 V-Model layer (enforced by validators)

Validators use regexes: `REQ-([A-Z]+-)?[0-9]{3}` (e.g. `REQ-001`, `REQ-NF-001`, `REQ-IF-001`, `REQ-CN-001`), `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]`, `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+`, `SYS-[0-9]{3}`, `STP/STS`, `ARCH-[0-9]{3}`, `ITP/ITS`, `MOD-[0-9]{3}`, `UTP/UTS`, `HAZ-[0-9]{3}`.

Pairing: requirement base key must equal test-case base key (`REQ-NF-001` ↔ `ATP-NF-001-A`), each ATP has at least one SCN whose suffix starts with the ATP full key (`ATP-001-A` ↔ `SCN-001-A1`), and likewise at each level. Every REQ must appear as a parent in a `system-design.md` decomposition row; every SYS must appear in an architecture parent cell unless the parent cell contains `[CROSS-CUTTING]`; every ARCH must appear as a module parent; every SYS must be covered by a hazard row and each hazard needs a mitigation reference (`REQ-...` or `SYS-...`). Follow the table column layouts in the templates exactly (the validators read specific pipe-delimited columns).

Validator-specific table layouts to copy from templates:

- `system-design.md` decomposition row: `| SYS-001 | Name | Description | REQ-001, REQ-002 | Subsystem |` (5 content columns; column 4 is parent requirements).
- `architecture-design.md` decomposition row: `| ARCH-001 | Name | Description | SYS-001, SYS-002 | Component |` (or `| [CROSS-CUTTING] - rationale |` as the parent cell).
- `module-design.md` decomposition row: `| MOD-001 | Name | Description | ARCH-001 | ... |` (parent architecture in column 4).
- `hazard-analysis.md` FMEA row needs 10 content columns: `| HAZ-001 | SYS-001 | Failure description | STATE | System-level effect | Severity | Likelihood | Risk Level | REQ-NNN / SYS-NNN refs | Residual risk after mitigation |`. The `STATE` cell (column 4) must match an uppercase state name defined in a system-design section whose heading contains "Operational States", "Operating Modes", or "System States", in a table like `| PARKED | ... |`; `ALL` is always accepted. If no state table exists, the validator assumes an implicit `NORMAL` state.

## 4. Requirement record format (handbook layer)

```
ID: REQ-BODY-DOOR-014
Title: Walk-away locking
Requirement: The BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed.
Rationale: Prevent accidental lock-in and theft.
ASIL: QM
Source: StR-BODY-ACCESS-003
Verification: HIL test, vehicle test, key-fob range test
Scenarios: SCN-BODY-DOOR-021, SCN-BODY-DOOR-022
Status: Draft
```

Use a Markdown table or definition list per requirement with all nine fields. **Requirement types** to cover across the domain: functional, performance, safety (ASIL), security, diagnostics (DTC/UDS), configuration, interface, and environmental/EMC where relevant. Use `shall` for mandatory, `should` for recommended. Status values: Draft | In review | Approved | Deprecated.

## 5. Scenario record format (handbook layer)

```
Scenario ID: SCN-BODY-EXT-012
Title: Low beam activation with automatic light control
Preconditions: Vehicle in READY, light switch in AUTO, ambient light below threshold
Trigger: Rain and light sensor reports darkness
Expected Behavior: Low beam on within 300 ms, telltale on, DRL transitions to position mode
Fault Injection: Light sensor invalid value
Recovery: Default to manual switch state and set DTC
Linked Requirements: REQ-BODY-EXT-011, REQ-BODY-EXT-012
```

Each function page needs at least 3 Given/When/Then scenarios. Across the page cover normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, and diagnostics.

## 6. Mermaid rules

- Use `flowchart LR|TD`, `stateDiagram-v2`, `sequenceDiagram`, `C4Context` only where appropriate, `erDiagram` rarely. GitHub renders these.
- Quote labels containing spaces + punctuation: `A["BCM (Body Controller)"]`, `S1["Door closed"]`. Inside stateDiagram-v2, avoid parentheses and colons in transition labels; use plain words.
- `<br/>` is allowed inside quoted labels for line breaks.
- One diagram per concern; keep node IDs short ASCII (`BCM`, `LAMP_L`).
- Do not use `%%{init: ...}%%` directives, HTML blocks, or custom fonts. Avoid `end` as a node ID.
- Validate every diagram by running the repository check script (`node scripts/validate-mermaid.mjs` once present) or by extracting blocks and running the Mermaid parser via `npx -y @mermaid-js/parser` / `mmdc`.

## 7. ECU and SWC layer conventions

Each ECU folder has: `README.md` (role, variants, sensors/actuators, network interfaces, power modes, safety/security, diagnostics, suppliers/examples, open questions), `architecture.md` (Mermaid block diagram, SWC list, interface table, scheduling/memory, startup/shutdown), `swcs/<name>.md` (purpose, responsibilities, ports in/out, data types, state machine, sequence diagram, use cases, requirements, scenarios, error handling, verification, traceability), and `requirements-trace.md` (SWC requirement -> body requirement -> scenario -> test). Deep-dive ECUs may add `design.md` and `working-concept.md` (power budget, pin/interfaces, startup/shutdown timing, diagnostics, degradation).

Every ECU page traceability table must reference at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario where the function belongs to the body domain.

## 8. Spec Kit + V-Model workflow for `specs/`

Feature folder: `specs/NNN-kebab-name/` with `spec.md` (Spec Kit template `.specify/templates/spec-template.md`), `plan.md`, `tasks.md`, and `v-model/` artifacts. Feature names must describe an automotive deliverable (e.g. `001-walk-away-locking`).

Artifact order (spec-kit-v-model 0.7.2):

1. `requirements.md` - REQ-001... + REQ-NF/IF/CN; `**Status**: Approved` in the header block.
2. `acceptance-plan.md` - ATP/SCN Given/When/Then.
3. `system-design.md` + `system-test.md` - SYS / STP / STS.
4. `hazard-analysis.md` - HAZ rows (ISO 26262 HARA/FMEA style), mitigation refs.
5. `architecture-design.md` + `integration-test.md` - ARCH / ITP / ITS (IEEE 42010 / Kruchten 4+1 views).
6. `module-design.md` + `unit-test.md` - MOD / UTP / UTS (Algorithmic, State Machine, Data Structures, Error Handling views).
7. `traceability-matrix.md` - generated/validated via `build-matrix.ps1`.
8. `plan.md`, `tasks.md` (Spec Kit bridge; `tasks.md` follows the template headings checked by `validate-core-schema.ps1 -Tasks`).

Use `.specify/extensions/v-model/templates/*.md` as the exact shape for each artifact. Every canonical artifact gets `**Status**: Approved` as the first `**Status**:` line (it can say the document is a working baseline approved for review). Blank templates contain `[ ]` placeholders and `TODO` cells; remove them or fill them.

### 8.1 Validator commands (PowerShell 5.1, run from repo root)

`pwsh` is not installed in this environment; call Windows PowerShell directly. Do **not** call `run-v-model-gate.ps1` (it shells out to `pwsh`). Run each inner validator individually:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/001-walk-away-locking/v-model -Output specs/001-walk-away-locking/v-model/traceability-matrix.md
```

All five coverage validators must exit 0. `validate-domain-profile.ps1` prints `DOMAIN: SKIP` when no repo-root `v-model-config.yml` exists; the extension config has `domain: iso_26262`.

## 9. Quality checklist (before reporting done)

- [ ] All allocated files exist exactly at the paths named in the task.
- [ ] Required headings present and in order for templated pages.
- [ ] Every requirement ID is unique across the repo; format matches section 3.
- [ ] Every function page has >= 5 requirements, >= 3 Given/When/Then scenarios, >= 1 Mermaid state machine, diagnostics, safety/security, failure modes.
- [ ] Sources cited with URLs; claims checked against real automotive practice; uncertainty labelled.
- [ ] Mermaid syntax valid; no orphan/broken relative links.
- [ ] V-Model validators pass (for `specs/` deliverables).
- [ ] Nothing outside the assigned paths was edited; no commits made.
- [ ] Final message: files created, validators run + results, open issues.
