# V-Model and Spec Kit in AutoEngResearch

This page explains how AutoEngResearch applies the V-Model to feature-level engineering work. It covers the installed toolchain (GitHub Spec Kit with the `spec-kit-v-model` extension), the `.specify/` layout, the paired artifacts and ID schema, the ISO 26262 domain overlay, artifact status rules, the deterministic validators with PowerShell 5.1 commands, and the order in which artifacts are produced.

Normative repository rules live in the Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and the Constitution (`../../.specify/memory/constitution.md`, local-only) (Principle III). Tool versions and invocation are pinned in [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md). Where this page describes validator behaviour, the source is the installed scripts under .specify/extensions/v-model/scripts/powershell/ (`../../.specify/extensions/v-model/scripts/powershell/`, local-only) (accessed 2026-12-25).

## 1. Purpose and source of truth

Each feature lives in `specs/NNN-kebab-name/` (for example `specs/001-walk-away-locking/`) and contains:

- `spec.md` - feature specification from the Spec Kit core template (.specify/templates/spec-template.md (`../../.specify/templates/spec-template.md`, local-only)).
- `plan.md`, `tasks.md` - canonical Spec Kit planning artifacts (produced or enriched by the V-Model bridge commands and checked against the pinned core templates).
- `v-model/` - the canonical V-Model artifact set: `requirements.md`, `acceptance-plan.md`, `system-design.md`, `system-test.md`, `architecture-design.md`, `integration-test.md`, `module-design.md`, `unit-test.md`, `hazard-analysis.md`, and the generated `traceability-matrix.md`.

**Source of truth.** For a feature, the paired artifacts in `v-model/` are the authoritative specification and verification record. `plan.md` and `tasks.md` are downstream projections for organizing implementation; per the extension's agent guidance, V-Model artifacts authorize sibling files and never the reverse (extension AGENTS.md (`../../.specify/extensions/v-model/AGENTS.md`, local-only)).

**What Spec Kit and the extension contribute**

| Component | Role | Pinned evidence |
|---|---|---|
| GitHub Spec Kit | Open-source toolkit giving AI coding agents structured processes, reusable templates and documented outcomes; Spec-Driven Development runs specify -> plan -> tasks -> implement with a constitution, templates, scripts, extensions and hooks ([GitHub Spec Kit](https://github.com/github/spec-kit), accessed 2026-12-25) | init-options.json (`../../.specify/init-options.json`, local-only): `speckit_version: 1.5.1`, `ai: opencode`, `integration: opencode`, `script: ps`, `feature_numbering: sequential` |
| `spec-kit-v-model` 0.7.2 (MIT, author leocamello) | Extension that enforces paired generation of development specs and test specs with deterministic coverage validation, 5 traceability matrices (A-D, H), hazard analysis, domain overlays and V-Model-aware bridge commands ([spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) and [v0.7.2 release](https://github.com/leocamello/spec-kit-v-model/releases/tag/v0.7.2), accessed 2026-12-25) | extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only): `version: "0.7.2"`, 17 commands, `output_dir: "v-model"`; .registry (`../../.specify/extensions/.registry`, local-only): `source: local`, 17 commands registered for `opencode` |
| OpenCode integration | Registers slash commands under `.opencode/commands/` (`speckit.*` for core Spec Kit and `speckit.v-model.*` for the extension) | integration.json (`../../.specify/integration.json`, local-only), opencode.manifest.json (`../../.specify/integrations/opencode.manifest.json`, local-only) |

The upstream README currently illustrates Spec Kit with skill-style names (`/speckit-specify`, `/speckit-plan`) for its example integration. This repository's installed OpenCode commands use dot-style names (`speckit.specify`, `speckit.v-model.requirements`); use the names in `.opencode/commands/` and the playbook.

## 2. The two working layers

The repository keeps two layers deliberately separate and links them by explicit references (playbook sections 1 and 7 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).

```mermaid
flowchart TD
    subgraph L1["Layer 1 - Domain and ECU handbook"]
        BOOK["book/ domain narrative<br/>functions, requirements, scenarios"]
        ECUS["ecus/ ECU and SWC design<br/>ECU-BODY-BCM, SWC-BCM-LIGHT"]
        BOOK --> ECUS
    end
    subgraph L2["Layer 2 - Spec Kit feature specs"]
        SPEC["spec.md<br/>feature intent"]
        VM["v-model/ paired artifacts<br/>REQ, ATP, SYS, ARCH, MOD, HAZ"]
        BRIDGE["plan.md and tasks.md<br/>bridge outputs"]
        SPEC --> VM
        VM --> BRIDGE
    end
    ECUS -->|"selects feature and supplies constraints"| SPEC
    VM -->|"coverage evidence and trace links"| ECUS
    VM -->|"reviewed against domain narrative"| BOOK
```

| Aspect | Layer 1 - Domain and ECU handbook | Layer 2 - Spec Kit feature specs |
|---|---|---|
| Location | `book/`, `ecus/` | `specs/NNN-feature/` |
| Purpose | Domain-first narrative, functions, requirements, scenarios, SWC design, working concept | One feature formalized for verification with paired design and test artifacts |
| Identifier style | `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-EXT-012`, `SWC-BCM-LIGHT`, `REQ-BCM-LIGHT-001` | `REQ-001`, `REQ-NF-001`, `ATP-001-A`, `SCN-001-A1`, `SYS-001`, `ARCH-001`, `MOD-001`, `HAZ-001` |
| Numbering scope | Per domain/function owner block (playbook section 3.1) | Per feature and per level; numbers at different levels are independent |
| Enforcement | Templates, review, ID uniqueness, link and Mermaid checks | Deterministic coverage validators, status check, generated traceability matrix |
| When to use it | Capturing and discussing engineering knowledge across a domain | Fixing a feature baseline that must pass coverage and status gates before implementation |

**Linking rule.** A Layer 2 requirement never inherits meaning from a Layer 1 number. `REQ-001` in a feature is independent of `REQ-BODY-DOOR-001`. State the originating handbook ID in the feature requirement's Rationale/Description or in the feature traceability notes, and keep the detailed handbook trace in [book/04-requirements/traceability-matrix.md](../04-requirements/traceability-matrix.md).

## 3. Installed toolchain and `.specify/` layout

Installed by Spec Kit 1.5.1 (`script: ps`, `integration: opencode`), with the extension vendored under `.specify/extensions/v-model/`:

| Path | Contents | Use |
|---|---|---|
| `.specify/memory/constitution.md` | AutoEngResearch Constitution I-VI, including the pairing table in Principle III | Governing principles; read before authoring |
| `.specify/templates/` | `spec-template.md`, `plan-template.md`, `tasks-template.md`, `checklist-template.md`, `constitution-template.md` | Core Spec Kit templates; `plan.md`/`tasks.md` schemas are pinned to these |
| `.specify/scripts/powershell/` | Core Spec Kit PowerShell scripts (`create-new-feature.ps1`, `setup-plan.ps1`, `setup-tasks.ps1`, `check-prerequisites.ps1`, `common.ps1`, `resolve-template.ps1`, `markdown_sections.py`) | Feature scaffolding and plan/tasks setup |
| `.specify/integration.json`, `.specify/init-options.json` | Integration state (OpenCode, `script: ps`, version 1.5.1) | Tooling provenance |
| `.specify/extensions.yml` | `installed: [v-model]`, `auto_execute_hooks: true`, and four hooks: `after_specify` offers `speckit.v-model.requirements`; `after_tasks`, `before_implement` and `after_implement` offer `speckit.v-model.trace` | Hooks connect core Spec Kit commands to the V-Model chain (all optional, enabled) |
| `.specify/extensions/.registry` | v-model 0.7.2, `source: local`, `enabled: true`, priority 10, 17 `opencode` commands registered | Installed extension record |
| `.specify/extensions/v-model/extension.yml` | Extension manifest: 17 commands (`speckit.v-model.requirements` ... `speckit.v-model.trace`, plus bridge commands `plan`, `tasks`, `implement`), config `v-model-config.yml`, hooks, defaults (`output_dir: v-model`, ID prefixes, `coverage_threshold: 100`, `batch_size: 5`) | Command and default reference |
| `.specify/extensions/v-model/v-model-config.yml` | Working configuration: `domain: "iso_26262"`, `output_dir: "v-model"`, `coverage_threshold: 100`, `batch_size: 5`, categories functional/non-functional/interface/constraint enabled, verification methods Test/Inspection/Analysis/Demonstration | Enables ISO 26262 overlay guidance in commands |
| `.specify/extensions/v-model/templates/` | `requirements-template.md`, `acceptance-plan-template.md`, `system-design-template.md`, `system-test-template.md`, `architecture-design-template.md`, `integration-test-template.md`, `module-design-template.md`, `unit-test-template.md`, `hazard-analysis-template.md`, `traceability-matrix-template.md`, `audit-report-template.md`, `peer-review-template.md` | Exact shapes for artifacts |
| `.specify/extensions/v-model/commands/` and `commands/overlays/` | 17 command prompts; domain deltas under `overlays/iso_26262/` (plus `do_178c/`, `iec_62304/`) | How artifacts are generated; overlay content is appended to base commands |
| `.specify/extensions/v-model/scripts/powershell/` and `scripts/bash/` | Deterministic validators and helpers with Bash/PowerShell pairs (`validate-*-coverage`, `validate-artifact-status`, `validate-domain-profile`, `validate-core-schema`, `build-matrix`, `impact-analysis`, `diff-requirements`, `Peer-Review-Check`, `Build-Audit-Report`, `Ingest-Test-Results`, `run-v-model-gate`, etc.) | Coverage, matrix and gate checks (this repo calls the PowerShell scripts directly) |
| `.specify/extensions/v-model/docs/` and `README.md` | Extension documentation: overview, ID schema guide, standards reference, compliance guide, config, usage examples | Method background |
| `.specify/workflows/speckit/workflow.yml` | Bundled "Full SDD Cycle" workflow (specify -> review gate -> plan -> review gate -> tasks -> implement) | Optional Spec Kit workflow; the V-Model commands add the paired artifacts |
| `.opencode/commands/` | Installed slash commands: core (`speckit.constitution`, `speckit.specify`, `speckit.clarify`, `speckit.plan`, `speckit.tasks`, `speckit.analyze`, `speckit.checklist`, `speckit.implement`, `speckit.converge`) and 17 `speckit.v-model.*` commands | What a user invokes in OpenCode |

Do not edit files under `.specify/extensions/**` or `.specify/scripts/**` by hand; treat them as vendored tooling (playbook section 2 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)). Version or invocation changes go through the tooling and an update to ADR-004 and the playbook.

## 4. Paired artifacts and ID schema

The extension pairs every design-side artifact with a test-side artifact and encodes parentage in the IDs (v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only), id-schema-guide.md (`../../.specify/extensions/v-model/docs/id-schema-guide.md`, local-only)). The validators accept these forms (playbook section 3.2 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)):

| Level | Design side | Test case | Executable step | Pairing rule | Matrix |
|---|---|---|---|---|---|
| L1 Requirements / Acceptance | `REQ-NNN`, `REQ-NF-NNN`, `REQ-IF-NNN`, `REQ-CN-NNN` | `ATP-NNN-X`, `ATP-NF-NNN-X` | `SCN-NNN-X#`, `SCN-NF-NNN-X#` | Requirement base key equals test-case base key; each ATP has at least one SCN whose suffix starts with the ATP key | A |
| L2 System design / System test | `SYS-NNN` | `STP-NNN-X` | `STS-NNN-X#` | `STP` and `STS` share the `SYS` number; each `SYS` lists `Parent Requirements` | B |
| L3 Architecture / Integration test | `ARCH-NNN` | `ITP-NNN-X` | `ITS-NNN-X#` | `ITP` and `ITS` share the `ARCH` number; each `ARCH` lists `Parent System Components` | C |
| L4 Module design / Unit test | `MOD-NNN` | `UTP-NNN-X` | `UTS-NNN-X#` | `UTP` and `UTS` share the `MOD` number; each `MOD` lists `Parent Architecture Modules` | D |
| Cross-cutting hazards | `HAZ-NNN` | - | - | Each `HAZ` names a `SYS-NNN` component, an operational state, and mitigation references (`REQ-...` or `SYS-...`) | H |
| Advisory | `PRF-{ARTIFACT}-NNN` (peer review finding), `WAV-NNN` (waiver) | - | - | Not part of the four-level parent/child encoding | - |

Validator regexes (from the scripts and playbook section 3.2): `REQ-([A-Z]+-)?[0-9]{3}`, `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]`, `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+`, `SYS-[0-9]{3}`, `STP-[0-9]{3}-[A-Z]`, `STS-[0-9]{3}-[A-Z][0-9]+`, `ARCH-[0-9]{3}`, `ITP-[0-9]{3}-[A-Z]`, `ITS-[0-9]{3}-[A-Z][0-9]+`, `MOD-[0-9]{3}`, `UTP-[0-9]{3}-[A-Z]`, `UTS-[0-9]{3}-[A-Z][0-9]+`, `HAZ-[0-9]{3}`. Only requirements, acceptance test cases and scenarios accept the optional category infix (`NF`, `IF`, `CN`); system, architecture, module and hazard IDs are numeric only.

**Two kinds of links**

- **Intra-level links are encoded in the ID**: `ATP-001-A` belongs to `REQ-001`; `SCN-001-A1` belongs to `ATP-001-A`; `UTS-001-A1` belongs to `UTP-001-A`, which tests `MOD-001`.
- **Inter-level links are recorded in artifact content**: `SYS` rows carry `Parent Requirements` (`REQ`), `ARCH` rows carry `Parent System Components` (`SYS`), and each module carries `**Parent Architecture Modules**` (`ARCH`). The deterministic scripts parse exactly these fields.

**Layouts the validators parse** (copy the templates; the scripts are regex-based and section-scoped):

| Artifact | Required layout | Validator note |
|---|---|---|
| `system-design.md` | Decomposition View row: `\| SYS-001 \| Name \| Description \| REQ-001, REQ-002 \| Subsystem \|` | 5 content columns; column 4 is the parent-REQ cell. Any `SYS-001` row with at least 4 content columns contributes its column-4 `REQ-...` IDs |
| `system-design.md` (states) | A table such as `\| PARKED \| description \|` under a heading containing "Operational States", "Operating Modes" or "System States" | State names must match `^\|[A-Z][A-Z_-]+\|`; the hazard validator accepts `ALL` always and assumes an implicit `NORMAL` state when no state table exists |
| `architecture-design.md` | Logical View row: `\| ARCH-001 \| Name \| Description \| SYS-001, SYS-002 \| Component \|` or `\| [CROSS-CUTTING] - rationale \|` as the parent cell | `ARCH` rows are read from the `## Logical...` section; an `[CROSS-CUTTING]` parent cell is valid without a `SYS` parent |
| `module-design.md` | Heading `### Module: MOD-001 (Name)` followed before the first `####` heading by `**Parent Architecture Modules**: ARCH-001` | `validate-module-coverage.ps1` finds modules by the `### Module:` heading and reads parents only from the `**Parent Architecture Modules**:` line. The playbook summary describes this as a `\| MOD-001 \| ... \| ARCH-001 \|` row; the installed template and validator use the heading plus metadata line, so follow the template |
| `hazard-analysis.md` | FMEA row with 10 content columns: `\| HAZ-001 \| SYS-001 \| Failure description \| STATE \| System-level effect \| Severity \| Likelihood \| Risk Level \| REQ-NNN / SYS-NNN refs \| Residual risk \|` | Rows need at least 10 content columns; column 4 is a state (or comma-separated states) checked against `system-design.md`; column 9 must reference an existing `REQ-...` or `SYS-...` |

**Scope markers.** `[EXTERNAL]` on a `MOD` means it is a wrapper around a third-party or hardware-facing element: document its wrapper configuration only and it is bypassed for unit-test coverage. `[CROSS-CUTTING]` on an `ARCH` means it has no single `SYS` parent and is validated across dependent modules; it is tested normally. Tags are defined in the templates and scripts, not invented per feature.

**Lifecycle.** IDs are never renumbered or reused. Requirement rows are deprecated as `[DEPRECATED - Superseded by REQ-NNN]`; downstream artifacts affected by a change are marked `[SUSPECT - Parent ... modified]`. Deprecated entries stay in the file as audit history (id-schema-guide.md (`../../.specify/extensions/v-model/docs/id-schema-guide.md`, local-only)).

**Deprecation and the coverage filter (verified in the scripts).** `validate-requirement-coverage.ps1` and `-system-coverage.ps1` remove a line from the active requirement set only when it matches the regex `\| \[DEPRECATED` - that is, a table cell begins with `[DEPRECATED`. The requirements template instead puts the tag at the start of the Description cell (`| REQ-004 | [DEPRECATED - Superseded by REQ-001] ... |`), which does not match that filter, so such a row is still extracted as an active `REQ` by the current scripts. After deprecating a requirement, run the validator and check the reported total; do not assume a template-style deprecated row is excluded from coverage.

## 5. Artifact catalog and status rules

| Artifact | Paired with | Template | Method and standard basis (extension design) | ID prefix |
|---|---|---|---|---|
| `requirements.md` | `acceptance-plan.md` | requirements-template.md (`../../.specify/extensions/v-model/templates/requirements-template.md`, local-only) | ISO/IEC/IEEE 29148 requirements; functional, non-functional, interface and constraint sections; priority, rationale, verification method | `REQ` |
| `acceptance-plan.md` | `requirements.md` | acceptance-plan-template.md (`../../.specify/extensions/v-model/templates/acceptance-plan-template.md`, local-only) | Acceptance test cases (`ATP`) and BDD Given/When/Then user scenarios (`SCN`) | `ATP`, `SCN` |
| `system-design.md` | `system-test.md` | system-design-template.md (`../../.specify/extensions/v-model/templates/system-design-template.md`, local-only) | IEEE 1016:2009 views: Decomposition, Dependency, Interface, Data Design | `SYS` |
| `system-test.md` | `system-design.md` | system-test-template.md (`../../.specify/extensions/v-model/templates/system-test-template.md`, local-only) | ISO 29119-4 system test techniques (interface contract, boundary value, fault injection, equivalence partitioning) with named technique per procedure | `STP`, `STS` |
| `architecture-design.md` | `integration-test.md` | architecture-design-template.md (`../../.specify/extensions/v-model/templates/architecture-design-template.md`, local-only) | IEEE 42010:2022 / Kruchten 4+1: Logical, Process, Interface, Data Flow views | `ARCH` |
| `integration-test.md` | `architecture-design.md` | integration-test-template.md (`../../.specify/extensions/v-model/templates/integration-test-template.md`, local-only) | ISO 29119-4 integration techniques; mocking strategy; SIL/HIL compatibility and resource contention where the overlay applies | `ITP`, `ITS` |
| `module-design.md` | `unit-test.md` | module-design-template.md (`../../.specify/extensions/v-model/templates/module-design-template.md`, local-only) | Four views per module: Algorithmic/Logic (pseudocode), State Machine, Internal Data Structures, Error Handling & Return Codes | `MOD` |
| `unit-test.md` | `module-design.md` | unit-test-template.md (`../../.specify/extensions/v-model/templates/unit-test-template.md`, local-only) | ISO 29119-4 white-box techniques: statement and branch coverage, boundary value analysis, equivalence partitioning, state transition testing; strict isolation with mock registries | `UTP`, `UTS` |
| `hazard-analysis.md` | Mitigations in `requirements.md` / `system-design.md` | hazard-analysis-template.md (`../../.specify/extensions/v-model/templates/hazard-analysis-template.md`, local-only) | Cross-cutting FMEA with operational states; HARA/FMEA/FTA style; risk matrix (domain overlay selects ASIL scale) | `HAZ` |
| `traceability-matrix.md` | All levels | traceability-matrix-template.md (`../../.specify/extensions/v-model/templates/traceability-matrix-template.md`, local-only) | Generated by `build-matrix.ps1`: Matrices A-D and H when the corresponding artifacts exist, coverage and gap analysis | - |
| `plan.md`, `tasks.md` | Implementation planning | `.specify/templates/plan-template.md`, `.specify/templates/tasks-template.md` | Spec Kit canonical schema; V-Model bridge commands (`speckit.v-model.plan`, `speckit.v-model.tasks`, `speckit.v-model.implement`) enrich these and run strict gates | - |

The nine canonical requirements, design, test and hazard templates ship with `**Status**: Draft` in the header (the traceability matrix, peer-review and audit templates do not carry a status line). The repository requires replacing that placeholder with `**Status**: Approved` (a working baseline approved for review is acceptable; see playbook section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)), removing `[ ]` placeholders and `TODO` cells, and leaving all table headings intact.

**How `validate-artifact-status.ps1` decides**

- It checks these nine canonical artifacts, in order: `requirements.md`, `system-design.md`, `architecture-design.md`, `module-design.md`, `hazard-analysis.md`, `unit-test.md`, `integration-test.md`, `system-test.md`, `acceptance-plan.md`. `traceability-matrix.md`, `plan.md` and `tasks.md` are not in this list.
- Only the **first** line matching `^\*\*Status\*\*:` in each file is read. A missing file is skipped silently. A missing status line gives `STATUS: <artifact>: <missing>` on stderr and exit 1; any value other than `Approved` (or the supplied `-RequiredStatus` list) gives `STATUS: <artifact>: <value>` and exit 1.
- On success it prints `STATUS: PASS` and exits 0.
- This `**Status**:` line is separate from the handbook record field `Status: Draft | In review | Approved | Deprecated` used on `book/` and `ecus/` pages.

## 6. ISO 26262 domain overlay

**Configuration in this repository.** The extension ships a working v-model-config.yml (`../../.specify/extensions/v-model/v-model-config.yml`, local-only) with `domain: "iso_26262"`, `output_dir: "v-model"`, `coverage_threshold: 100`, `batch_size: 5`, all four requirement categories enabled, and verification methods `Test`, `Inspection`, `Analysis`, `Demonstration`. Domain overlays are purely additive: base command behaviour is unchanged without a domain, and with `domain: iso_26262` the extension appends the matching overlay prompt under commands/overlays/iso_26262/ (`../../.specify/extensions/v-model/commands/overlays/iso_26262/`, local-only) (v-model-config.md (`../../.specify/extensions/v-model/docs/v-model-config.md`, local-only), overlay _domain.yml (`../../.specify/extensions/v-model/commands/overlays/iso_26262/_domain.yml`, local-only)). Valid domain values are `iso_26262`, `do_178c` and `iec_62304`; the overlay manifest names the classification system as ASIL with levels `QM`, `ASIL A`-`ASIL D`.

**Important for validation.** `validate-domain-profile.ps1` looks for `v-model-config.yml` only at the **repository root**, and expects the overlay directory at repo-root `commands/overlays/<domain>/`. This repository has no root-level `v-model-config.yml` (the config is vendored inside `.specify/extensions/v-model/`), so the script prints `DOMAIN: SKIP (no v-model-config.yml)` and exits 0. The playbook records this as `DOMAIN: SKIP` (playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)). If a root config is ever added, it must contain a valid `domain:` key and a matching `commands/overlays/<domain>/` directory or the script fails (exit 1).

**What the ISO 26262 overlay adds** (extension guidance, not verbatim standard text):

| Artifact / command | Overlay additions |
|---|---|
| `requirements` | ASIL allocation tags `[ASIL A]`-`[ASIL D]` inherited from hazard analysis unless decomposed; `[DERIVED]` flag and justification for derived safety requirements; safety mechanism tags `[MECHANISM: Detection]`, `[MECHANISM: Prevention]`, `[MECHANISM: Mitigation]`; emphasis on functional safety, temporal constraints and diagnostic coverage |
| `system-design` | Freedom from Interference (FFI) table across spatial, temporal and communication interference; Restricted Complexity metrics and thresholds; Safety Mechanisms Allocation table with fault addressed, diagnostic coverage and fault reaction time |
| `system-test` | Structural coverage (MC/DC targets), resource usage testing (WCET, stack, heap), ASIL-dependent technique justification |
| `architecture-design` | Safety Integrity Decomposition (ASIL decomposition per module) with independence argument; Defensive Programming; Temporal and Execution Constraints |
| `integration-test` | SIL/HIL compatibility table and resource contention analysis |
| `module-design` | ASIL-dependent complexity limits, MISRA C:2012 / MISRA C++:2023 compliance and deviation records, memory management rules (dynamic allocation limits, stack/heap budgets, provable loop bounds), single entry/exit rules for ASIL C/D |
| `unit-test` | MC/DC coverage and variable-level fault injection tables |
| `hazard-analysis` | Overlay severity table (S0 with QM, S1 with ASIL A, S2 with ASIL B, S3 with ASIL C or D - a simplified presentation), HARA method with Severity x Exposure x Controllability, FMEA/FTA/FMEDA guidance, ASIL-dependent mitigation verification rigor |
| Supporting commands (`trace`, `peer-review`, `impact-analysis`, `audit-report`, `test-results`) | ASIL-aware traceability, review methods by ASIL, safety impact assessment, functional safety audit, ASIL-dependent coverage metrics |

**Reality check on overlay numbering.** The overlay's numeric policy and clause labels are the extension's presentation. For example, the overlay heading calls HARA "Part 3 section 7", but in ISO 26262-3:2018 hazard analysis and risk assessment, classification (S0-S3, E0-E4, C0-C3) and ASIL determination (Table 4) are in Clause 6; ISOs 26262-9:2018 Clause 5 covers requirements decomposition with respect to ASIL tailoring, Clause 6 coexistence of elements, Clause 7 dependent failures and Clause 8 safety analyses. Always cite the standard edition and clause from the standard itself. The overlay's numeric limits (for example cyclomatic complexity limits by ASIL) are tool policy, not quoted ISO threshold values.

## 7. Validators and commands (PowerShell 5.1)

`pwsh` (PowerShell 7) is not installed in this environment (playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)). Call Windows PowerShell directly for each inner validator. Do **not** call `run-v-model-gate.ps1`; it shells out to `pwsh` and cannot run here. Run all commands from the repository root.

| Script under `.specify/extensions/v-model/scripts/powershell/` | What it checks | Exit behaviour |
|---|---|---|
| `validate-artifact-status.ps1 <v-model-dir>` | First `**Status**:` line of the nine canonical artifacts must be `Approved` | 0 with `STATUS: PASS`; 1 on missing/wrong status |
| `validate-requirement-coverage.ps1 <v-model-dir>` | Every active `REQ` has at least one `ATP` with matching base key; every `ATP` has at least one `SCN` with matching full key; no orphaned `ATP` | 0 full coverage; 1 gaps (supports `-Json`) |
| `validate-system-coverage.ps1 <v-model-dir>` | Every `REQ` is in a `SYS` parent cell in `system-design.md`; every `SYS` has `STP` and every `STP` has `STS`; no orphans | 0 pass; 1 gaps; forward-only partial mode if `system-test.md` is absent |
| `validate-architecture-coverage.ps1 <v-model-dir>` | Every `SYS` has an `ARCH` (except `[CROSS-CUTTING]` rows); every `ARCH` has `ITP` and every `ITP` has `ITS`; no orphans | 0 pass; 1 gaps |
| `validate-module-coverage.ps1 <v-model-dir>` | Every `ARCH` has at least one `MOD`; every non-`[EXTERNAL]` `MOD` has `UTP` and every `UTP` has `UTS`; no orphaned `MOD`; `[EXTERNAL]` bypassed, `[CROSS-CUTTING]` tested normally | 0 pass; 1 gaps |
| `validate-hazard-coverage.ps1 <v-model-dir>` | Every `SYS` is covered by at least one `HAZ`; every `HAZ` mitigation references an existing `REQ`/`SYS`; every `HAZ` state exists in `system-design.md` (or `ALL`; implicit `NORMAL` if no state table) | 0 pass; 1 gaps; `-Partial` skips backward check when requirements are absent |
| `build-matrix.ps1 <v-model-dir> -Output <file>` | Deterministically builds Matrix A always and Matrices B, C, D and H when the corresponding artifacts exist; reports coverage and gaps | Writes the matrix; fails if `requirements.md` or `acceptance-plan.md` is missing |
| `validate-core-schema.ps1 <target-file> -Plan` or `-Tasks` | Target `plan.md`/`tasks.md` contains every `##` heading of the pinned core template, in the same order, with no non-canonical `##` wedged between canonical headings | 0 pass; 1 with `SCHEMA: FAIL`; extra headings before the first or after the last canonical heading are tolerated |
| `validate-domain-profile.ps1 [<repo-root>]` | Optional root `v-model-config.yml` has a valid `domain:` and matching `commands/overlays/<domain>/` | 0 with `DOMAIN: SKIP` when no root config; 0 with `DOMAIN: PASS (domain=...)`; 1 when invalid |
| `Validate-Level.ps1 <v-model-dir> <level>` | Dispatch wrapper: `acceptance`, `system-test`, `integration-test`, `unit-test`, `hazard-analysis` | 0 pass; 1 gaps; 2 invalid arguments |

Supporting helpers exist for change and audit workflows: `impact-analysis.ps1` (suspect-artifact/blast-radius traversal), `diff-requirements.ps1`, `Peer-Review-Check.ps1`, `Build-Audit-Report.ps1`, `Ingest-Test-Results.ps1`, `setup-plan.ps1`, `setup-tasks.ps1`, `setup-implement.ps1`. Bash equivalents live under `scripts/bash/`.

**Required command set for a feature** (example feature `specs/001-walk-away-locking/v-model`, from playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); all five coverage validators must exit 0):

```powershell
# Run from the repository root with Windows PowerShell 5.1.
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/001-walk-away-locking/v-model -Output specs/001-walk-away-locking/v-model/traceability-matrix.md
```

**Schema and profile checks** (when the files exist; adjust the feature folder):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-core-schema.ps1 specs/001-walk-away-locking/plan.md -Plan
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-core-schema.ps1 specs/001-walk-away-locking/tasks.md -Tasks
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-domain-profile.ps1
```

**Division of labour.** The AI drafts artifact content; deterministic scripts (not the AI) calculate coverage, build matrices, detect gaps and check status; a human reviews and approves. Coverage is binary pattern matching, so an AI must not self-certify that a feature passes; run the scripts (id-schema-guide.md (`../../.specify/extensions/v-model/docs/id-schema-guide.md`, local-only), extension AGENTS.md (`../../.specify/extensions/v-model/AGENTS.md`, local-only)).

**Strict vs hybrid mode.** Upstream distinguishes compliant mode (use the V-Model bridge commands `plan` -> `tasks` -> `implement`, which run the gates) from hybrid mode (feed a V-Model `tasks.md` to core `/speckit.implement`, which bypasses the gates and trace hook). Only compliant mode is evidence of V-Model compliance ([spec-kit-v-model README](https://github.com/leocamello/spec-kit-v-model), accessed 2026-12-25).

## 8. Workflow order

The order below follows playbook section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and the extension's command and hook definitions (extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only), extensions.yml (`../../.specify/extensions.yml`, local-only)).

| Order | Command | Produces | Gate / note |
|---|---|---|---|
| 0 | `/speckit.specify` (optionally `/speckit.clarify`, `/speckit.plan`, `/speckit.tasks` for core artifacts) | `specs/NNN-feature/spec.md` and core scaffolding | The `after_specify` hook offers `/speckit.v-model.requirements` |
| 1 | `/speckit.v-model.requirements` | `v-model/requirements.md` (`REQ-*`, `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`) | Set `**Status**: Approved` in the header block |
| 2 | `/speckit.v-model.acceptance` | `v-model/acceptance-plan.md` (`ATP`, `SCN` with Given/When/Then) | Paired with requirements; `validate-requirement-coverage.ps1` exits 0 |
| 3 | `/speckit.v-model.system-design` and `/speckit.v-model.system-test` | `v-model/system-design.md` (`SYS`) and `v-model/system-test.md` (`STP`, `STS`) | Declare operational states used by hazards; `validate-system-coverage.ps1` exits 0 |
| 4 | `/speckit.v-model.hazard-analysis` | `v-model/hazard-analysis.md` (`HAZ`) | Cross-cutting; needs `system-design.md` operational states and mitigation refs; `validate-hazard-coverage.ps1` exits 0 |
| 5 | `/speckit.v-model.architecture-design` and `/speckit.v-model.integration-test` | `v-model/architecture-design.md` (`ARCH`) and `v-model/integration-test.md` (`ITP`, `ITS`) | `validate-architecture-coverage.ps1` exits 0 |
| 6 | `/speckit.v-model.module-design` and `/speckit.v-model.unit-test` | `v-model/module-design.md` (`MOD`) and `v-model/unit-test.md` (`UTP`, `UTS`) | `validate-module-coverage.ps1` exits 0 |
| 7 | `/speckit.v-model.trace` or `build-matrix.ps1` | `v-model/traceability-matrix.md` (Matrices A-D, H; coverage; gaps) | Generated file; never hand-edit |
| 8 | `/speckit.v-model.plan`, `/speckit.v-model.tasks`, `/speckit.v-model.implement` (optional bridge) | `plan.md`, `tasks.md`, implementation and tests with `Implements` directives | Strict mode requires all eight canonical V-Model artifacts present and `Approved` before bridges run; `validate-core-schema.ps1` checks `plan.md`/`tasks.md` |
| Ongoing | `/speckit.v-model.impact-analysis`, `/speckit.v-model.peer-review`, `/speckit.v-model.test-results`, `/speckit.v-model.audit-report` | Blast radius and suspect artifacts, peer-review findings (`PRF`), test result ingestion, audit report | Change management and audit evidence; hooks also offer `trace` after tasks and before/after implement |

```mermaid
flowchart LR
    REQ["requirements.md<br/>REQ-NNN, REQ-NF, REQ-IF, REQ-CN"]
    ACC["acceptance-plan.md<br/>ATP-NNN-X, SCN-NNN-X#"]
    SYS["system-design.md<br/>SYS-NNN"]
    STP["system-test.md<br/>STP-NNN-X, STS-NNN-X#"]
    HAZ["hazard-analysis.md<br/>HAZ-NNN"]
    ARCH["architecture-design.md<br/>ARCH-NNN"]
    ITP["integration-test.md<br/>ITP-NNN-X, ITS-NNN-X#"]
    MOD["module-design.md<br/>MOD-NNN"]
    UTP["unit-test.md<br/>UTP-NNN-X, UTS-NNN-X#"]
    TRACE["traceability-matrix.md<br/>Matrices A, B, C, D, H"]

    REQ --> ACC
    REQ --> SYS
    SYS --> STP
    SYS --> HAZ
    SYS --> ARCH
    ARCH --> ITP
    ARCH --> MOD
    MOD --> UTP
    ACC --> TRACE
    STP --> TRACE
    ITP --> TRACE
    UTP --> TRACE
    HAZ --> TRACE
    TRACE --> GATE["coverage validators exit 0"]
```

**Common failure modes**

| Symptom | Likely cause | Fix |
|---|---|---|
| `STATUS: requirements.md: <missing>` or `Draft` | Template status placeholder left in place | Set the first `**Status**:` line to `Approved` |
| Requirement coverage gap | A `REQ`, `ATP` or `SCN` has no matching child, or a category infix is inconsistent (`REQ-NF-001` needs `ATP-NF-001-A`) | Add the missing paired artifact or correct the category infix |
| System coverage gap | A `REQ` is missing from every `SYS` row's Parent Requirements column, or `SYS-001` row lacks enough columns | Use the 5-column Decomposition View table from the template |
| Module coverage gap | Module is not under a `### Module: MOD-NNN` heading, or `**Parent Architecture Modules**:` is missing/misspelled | Copy the template's module heading and metadata lines |
| Hazard state warning | A state in `HAZ` column 4 is not declared in `system-design.md` or spelled differently | Add a state table under "Operational States", "Operating Modes" or "System States", or use `ALL` |
| Status passes but substance is weak | Schema validation is not substance validation | Human review must check that test procedures really test and designs really specify |
| A deprecated requirement is still counted | The coverage scripts skip only lines matching `\| \[DEPRECATED` (tag at the start of a table cell), while the template places the tag in the Description cell | Run the validator after deprecating; check the reported total and resolve the deprecation form before treating coverage as clean |

## 9. Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| The repository vendors Spec Kit 1.5.1 with the OpenCode integration and `spec-kit-v-model` 0.7.2 | init-options.json (`../../.specify/init-options.json`, local-only), integration.json (`../../.specify/integration.json`, local-only), extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only), .registry (`../../.specify/extensions/.registry`, local-only) | Local files are authoritative for installed versions; upstream [Spec Kit](https://github.com/github/spec-kit) and [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) (accessed 2026-12-25) confirm the tool and extension exist with these roles. |
| Upstream Spec Kit installation guidance assumes Python 3.11+, `uv`, and PowerShell 7+ for its PowerShell scripts, while this repository runs inner validators with Windows PowerShell 5.1 | [GitHub Spec Kit README](https://github.com/github/spec-kit) (accessed 2026-12-25); playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md) | Environment constraint: `pwsh` is not installed here; hence the direct `powershell -NoProfile -ExecutionPolicy Bypass -File ...` calls and the prohibition on `run-v-model-gate.ps1`. |
| `spec-kit-v-model` provides 17 commands, paired artifacts at four levels, hazard analysis, domain overlays and deterministic validation | [spec-kit-v-model README](https://github.com/leocamello/spec-kit-v-model) and [v0.7.2 release](https://github.com/leocamello/spec-kit-v-model/releases/tag/v0.7.2) (accessed 2026-12-25); extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only); v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only) | The downstream docs site and README describe compliant vs hybrid modes; strict mode gates bridge commands on Approved artifacts. |
| The ISO 26262 overlay is selected by `domain: iso_26262` and adds ASIL/FFI/safety-mechanism sections | v-model-config.md (`../../.specify/extensions/v-model/docs/v-model-config.md`, local-only), overlay manifest (`../../.specify/extensions/v-model/commands/overlays/iso_26262/_domain.yml`, local-only), v-model-config.yml (`../../.specify/extensions/v-model/v-model-config.yml`, local-only) | Extension overlay text uses some non-2018 clause labels (for example "Part 3 section 7" for HARA, which is Clause 6.4 in [ISO 26262-3:2018](https://www.iso.org/standard/68385.html)); cite the standard for normative claims. |
| ISO 26262-9:2018 Clause 5 covers ASIL decomposition; ISO 26262-6:2018 covers software-level development including unit verification (Clause 9) and integration (Clause 10) | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25) | ISO pages note both editions are published and under revision (ISO/DIS drafts in development); confirm the applicable edition with the safety plan. |
| `validate-domain-profile.ps1` prints `DOMAIN: SKIP` in this repository | Script source validate-domain-profile.ps1 (`../../.specify/extensions/v-model/scripts/powershell/validate-domain-profile.ps1`, local-only); playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | It only inspects repo-root `v-model-config.yml`; the vendored extension config is not read by this validator. |

## 10. References

1. GitHub, [spec-kit](https://github.com/github/spec-kit) - accessed 2026-12-25.
2. leocamello, [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) and [release v0.7.2](https://github.com/leocamello/spec-kit-v-model/releases/tag/v0.7.2) - accessed 2026-12-25.
3. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-25.
4. AutoEngResearch, Constitution (`../../.specify/memory/constitution.md`, local-only) and [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md) - accessed 2026-12-25.
5. AutoEngResearch, vendored extension files: extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only), v-model-config.yml (`../../.specify/extensions/v-model/v-model-config.yml`, local-only), README.md (`../../.specify/extensions/v-model/README.md`, local-only), v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only), id-schema-guide.md (`../../.specify/extensions/v-model/docs/id-schema-guide.md`, local-only), compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only), AGENTS.md (`../../.specify/extensions/v-model/AGENTS.md`, local-only) - accessed 2026-12-25.
6. AutoEngResearch, installed Spec Kit state: init-options.json (`../../.specify/init-options.json`, local-only), integration.json (`../../.specify/integration.json`, local-only), extensions.yml (`../../.specify/extensions.yml`, local-only), .registry (`../../.specify/extensions/.registry`, local-only) - accessed 2026-12-25.
7. ISO, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) - accessed 2026-12-25.
