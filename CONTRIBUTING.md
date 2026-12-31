# Contributing to AutoEngResearch

AutoEngResearch is a domain-first automotive software engineering handbook (`book/`), an ECU and software-component catalogue (`ecus/`), and a Spec Kit + V-Model feature layer (`specs/`). The legacy `research/` corpus is frozen and is not rewritten. This guide covers how to propose, author, validate, review, and merge changes. The operational detail for authoring and validation lives in the Spec Kit + V-Model playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); the principles every page must satisfy live in the constitution (`.specify/memory/constitution.md`, local-only). Step-by-step how-tos for adding a domain, function, ECU, or SWC are in [Contributing to the Book](book/00-front-matter/contributing-to-the-book.md).

## Before you start

- Read the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), the constitution (`.specify/memory/constitution.md`, local-only), and [Notation and conventions](book/00-front-matter/notation-and-conventions.md) before writing content that defines IDs or records.
- Work in your assigned scope only. Do not edit another contributor's files, `Task.md`, `research/`, `.specify/` extension code, or `scripts/` unless your task explicitly assigns them.
- Existing content is preserved: extend and correct it, do not delete or rewrite unrelated material. See [COPYRIGHT.md](COPYRIGHT.md).
- Every factual claim about a standard, regulation, vendor product, or numeric limit must be cited or explicitly labelled; see [Citation and evidence discipline](#citation-and-evidence-discipline).
- Never commit secrets, tokens, credentials, personal data, or `scripts/node_modules/` / other installed dependencies.


## Public contribution and licensing boundary

The repository currently carries an **All Rights Reserved** notice in [COPYRIGHT.md](COPYRIGHT.md), and does not publish a general open-source license for the repository contents. Public visibility is not a grant to reuse, redistribute, or create derivative works. An issue or pull request is a proposal for maintainer review; it does not itself grant reuse rights or change the copyright notice. Before enabling unrestricted community contributions, the maintainer must choose a repository license and contribution terms (such as a Developer Certificate of Origin or Contributor License Agreement) and publish them clearly. Third-party projects referenced by this handbook retain their own independent licenses and terms.

## Contribution workflow

```mermaid
flowchart LR
    BR["Create branch from main"] --> AU["Author or update content"]
    AU --> VAL["Run local validation"]
    VAL --> PASS{"Checks pass?"}
    PASS -->|No| AU
    PASS -->|Yes| PR["Open pull request"]
    PR --> REV["Review and reality cross-check"]
    REV --> OK{"Approved?"}
    OK -->|Changes requested| AU
    OK -->|Yes| MERGE["Squash merge to main"]
```

1. **Branch** from an up-to-date `main` using the naming rules below. Keep one logical change per branch.
2. **Author** new or updated content from the matching template under [templates/](templates/) or the V-Model templates (`.specify/extensions/v-model/templates/`, local-only), and keep cross-links to the pages you touched accurate.
3. **Validate** locally with the Node checks and, when you touch `specs/`, the PowerShell V-Model validators and traceability-matrix build.
4. **Open a pull request** using `.github/PULL_REQUEST_TEMPLATE.md` and complete the author checklist.
5. **Review** against the review checklist below. Resolve all blocking comments and re-run validation after changes.
6. **Merge** after approval and green checks. Do not merge with failing validation or unresolved review threads.

## Branch naming

Branch from `main` and use lowercase kebab-case after the prefix. One branch (and pull request) should carry one logical change.

| Prefix | Use for | Example |
|---|---|---|
| `domain/<domain-name>` | New or substantially expanded domain chapter under `book/02-domains/<domain>/` | `domain/chassis` |
| `ecu/<ecu-name>` | ECU, SWC, interface, or working-concept pages under `ecus/` | `ecu/bcm` |
| `feat/<spec-slug>` | Spec Kit + V-Model feature under `specs/NNN-feature/` | `feat/walk-away-locking` |
| `docs/<scope>` | Playbook, templates, contributing guides, ADRs, and other docs-only changes | `docs/v-model-validator-guide` |
| `research/<theme>` | Source gathering, reality-check reports, and exploratory studies | `research/domain-ecu-taxonomy` |

- Keep the branch scoped: split unrelated domain, ECU, spec, and docs work into separate branches and PRs.
- Rebase or merge `main` into your branch before requesting final review so validation reflects current `main`.
- Do not reuse a branch after its PR is merged.

## Commit message style

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) in the form `type(scope): summary`.

```text
feat(body): add walk-away locking requirement and scenarios

Define the walk-away locking behaviour, rationale, ASIL, source,
verification method, and linked fault scenarios.

Refs: REQ-BODY-DOOR-014, SCN-BODY-DOOR-021, SCN-BODY-DOOR-022
```

| Type | Use for |
|---|---|
| `feat` | New handbook content, function page, ECU/SWC page, domain chapter, or `specs/` feature |
| `fix` | Correction to an inaccurate statement, broken link, invalid Mermaid block, schema violation, or failing validator |
| `docs` | Contributor guides, playbook, templates, README, changelog, and other docs-only changes |
| `test` | Validation scripts, CI checks, fixtures, or gates |
| `refactor` | Restructuring that does not change meaning, IDs, or traceability |
| `chore` | Tooling, workflows, dependency pins, repository hygiene |
| `research` | Source gathering, reality-check notes, and exploratory evaluations |

Rules:

- Use the imperative mood in the summary ("add", "fix", "document", not "added" or "fixes"); lowercase `type` and `scope`; no trailing period.
- Keep the header to 72 characters or fewer. Wrap the body at 72 characters and explain what changed and why.
- Cite the IDs you add or change in the body or footer, for example `Refs: REQ-BODY-DOOR-014, SCN-BODY-DOOR-021` or `Refs: ADR-004, REQ-NF-001`.
- Mark breaking changes with `!` after the type/scope (for example `docs(playbook)!: ...`) and a `BREAKING CHANGE:` footer that states the migration.
- Do not include secrets, tokens, credentials, personal data, or internal hostnames. Do not commit `scripts/node_modules/`, build output, or large binaries.
- Keep each commit a reviewable step; do not mix unrelated formatting churn with content changes.

## Local validation

Run these commands from the repository root. Install the Node dependencies once:

```powershell
cd scripts
npm ci
cd ..
```

Use `npm ci` when `scripts/package-lock.json` exists; use `npm install` if there is no lockfile. The CI workflow installs with `npm ci` when the lockfile is present and `npm install` otherwise.

### Documentation checks

```powershell
node scripts/check_repo.mjs
node scripts/validate-mermaid.mjs
```

- `check_repo.mjs` verifies that relative Markdown links resolve across `book/`, `ecus/`, `specs/`, `diagrams/`, `docs/`, `templates/`, `adr/`, and the root guides, and reports duplicate handbook requirement/scenario definitions in the body function pages and deep dives. It also prints file, link, Mermaid, and ID counts. A non-zero exit means a broken relative link or duplicate ID definition.
- `validate-mermaid.mjs` parses every fenced `mermaid` block with the Mermaid parser. A non-zero exit means at least one diagram does not parse; fix it before opening the PR.

### V-Model validation (only when the PR touches `specs/`)

Replace `specs/001-walk-away-locking/v-model` with each feature's actual `v-model` directory. On Windows PowerShell 5.1, use the `powershell` form and run commands on separate lines (do not chain with `&&`):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/001-walk-away-locking/v-model -Output specs/001-walk-away-locking/v-model/traceability-matrix.md
```

- On Linux, macOS, or CI where `pwsh` is available, replace `powershell -NoProfile -ExecutionPolicy Bypass -File` with `pwsh -NoProfile -File`.
- Do **not** call `run-v-model-gate.ps1` from Windows PowerShell: it shells out to `pwsh`, which may not be installed. Run the inner validators directly as shown above. The CI workflow runs the same six validators and `build-matrix.ps1` over every `specs/*/v-model` directory with `pwsh`.
- `validate-domain-profile.ps1` prints `DOMAIN: SKIP (no v-model-config.yml)` and exits 0 when there is no repo-root `v-model-config.yml`; this is expected.
- Spec Kit schema checks for the bridge files are optional but recommended when you touch them:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-core-schema.ps1 specs/001-walk-away-locking/plan.md -Plan
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-core-schema.ps1 specs/001-walk-away-locking/tasks.md -Tasks
```

- All six validators must exit 0. `build-matrix.ps1` regenerates `v-model/traceability-matrix.md`; commit the regenerated file and do not hand-edit generated matrices.
- The CI workflow in `.github/workflows/docs-quality.yml` runs `check_repo.mjs`, `validate-mermaid.mjs`, all six validators, and `build-matrix.ps1` for every `specs/*/v-model` directory on pull requests and pushes to `main`, and uploads the traceability matrices as a workflow artifact.

## Pull request checklist

Complete this checklist in the PR description (it mirrors `.github/PULL_REQUEST_TEMPLATE.md`):

- [ ] Branch follows the naming rules and was created from an up-to-date `main`; the PR contains one logical change.
- [ ] Commits follow the commit message style, with relevant IDs cited in the body.
- [ ] Existing content is preserved; corrections or replacements state their rationale.
- [ ] All relative links resolve, and new links point to files that exist or are added in this PR.
- [ ] IDs are unique, follow the playbook, and no existing ID has been renumbered, reused, or deleted.
- [ ] Requirement records contain all nine fields; scenario records contain all eight fields.
- [ ] Every factual claim is cited with a public https URL and an access date, or explicitly labelled `Normative`, `Vendor`, `Assumption`, or *(illustrative)*; no invented clause numbers, measurements, durations, or prices.
- [ ] Major pages include a `## Reality cross-check` table with at least two independent public sources, and evidence labels are applied correctly.
- [ ] Mermaid diagrams parse (`node scripts/validate-mermaid.mjs`), follow the diagram rules, and have captions; SysML v2 models live under `diagrams/sysml/` and are consistent with the linked Mermaid/page.
- [ ] `node scripts/check_repo.mjs` passes, or the only failures are pre-existing and outside this PR's scope (note them in the PR).
- [ ] `node scripts/validate-mermaid.mjs` passes with no failures.
- [ ] For every touched `specs/*/v-model`: all six V-Model validators exit 0, `build-matrix.ps1` has regenerated `traceability-matrix.md`, and the result is included.
- [ ] `CHANGELOG.md` has an entry under `[Unreleased]` for user-visible changes.
- [ ] Templates, indexes, cross-links, and traceability matrices affected by the change are updated.
- [ ] No secrets, tokens, credentials, personal data, `scripts/node_modules/`, or unrelated files are included.

## Review checklist

Reviewers check the following before approving:

- **Technical accuracy and citations**: claims match real automotive practice and the cited sources; `Normative`, `Vendor`, `Assumption`, and *(illustrative)* labels are used correctly; access dates are present; no clause numbers, measurements, or durations are invented; the `## Reality cross-check` table has at least two independent public sources on major pages.
- **Safety and security**: safety-relevant requirements carry an ASIL (`QM`, `A`, `B`, `C`, or `D`) with rationale; pages touching a safety goal identify the safe state and degradation path; cybersecurity concerns reference ISO/SAE 21434 and UNECE R155/R156 where relevant; externally reachable interfaces consider authentication, secure boot, nonces, and access control; SOTIF aspects reference ISO 21448 where relevant.
- **Traceability**: requirement/scenario/test ID chains are complete and consistent at each V-Model level; every `REQ` appears in a decomposition row; every `SYS`, `ARCH`, and `MOD` has its paired tests; every `SYS` is covered by a hazard row and every hazard has a mitigation reference; handbook and generated traceability matrices are updated and not hand-edited where generated.
- **Schema and IDs**: all required fields and template sections are present and in order; IDs match the playbook formats, are globally unique, and were not renumbered or reused; deprecated entries use `[DEPRECATED ...]` and remain in place; canonical V-Model artifacts carry `**Status**: Approved` as the first `**Status**:` line and contain no `[ ]` placeholders or `TODO` cells.
- **Diagram validity**: Mermaid parses and is GitHub-safe; labels are quoted where needed; state machines start from `[*]` with labeled transitions; node counts stay readable; captions are present; SysML v2 text is valid and consistent with the linked views.
- **Scope and structure**: one logical change, one H1 per file, required headings present in template order, existing content preserved, cross-links resolve, no files outside the task's ownership were modified, and `CHANGELOG.md` is updated when required.

Approve only when every blocking comment is resolved and the documentation checks (plus V-Model checks for touched specs) are green.

## Requirement ID rules

IDs are ASCII, hyphen-separated, and immutable. The full conventions are in [Notation and conventions](book/00-front-matter/notation-and-conventions.md) and the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

### Global functional ID families (handbook layer)

| Entity | Pattern | Example |
|---|---|---|
| Domain function requirement | `REQ-<DOMAIN>-<FUNC>-NNN` (body: `REQ-BODY-<FUNC>-NNN`) | `REQ-BODY-DOOR-014` |
| Domain function scenario | `SCN-<DOMAIN>-<FUNC>-NNN` (body: `SCN-BODY-<FUNC>-NNN`) | `SCN-BODY-EXT-012` |
| Stakeholder need | `StR-<DOMAIN>-<AREA>-NNN` | `StR-BODY-ACCESS-003` |
| System-level requirement | `REQ-<DOMAIN>-SYS-NNN` | `REQ-BODY-SYS-001` |
| Problem pattern | `PP-<DOMAIN>-NNN` | `PP-BODY-001` |
| Architecture Decision Record | `ADR-NNN` | `ADR-001` |
| ECU | `ECU-<DOMAIN>-<CODE>` | `ECU-BODY-BCM` |
| SWC | `SWC-<ECU>-<NAME>` | `SWC-BCM-LIGHT` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| SWC use case | `UC-<ECU>-<SWC>-NNN` | `UC-BCM-LIGHT-001` |
| SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` |
| Interface / signal | `IF-<ECU>-<SWC>-NNN` | `IF-BCM-LIGHT-001` |

Body `<FUNC>` codes: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access and security, `SYS` cross-cutting. Number ranges are allocated per owner in the playbook (section 3.1); claim your block before writing and do not exceed it or edit another owner's block. New domains follow the same family pattern with their domain code and must have their ID blocks recorded in the playbook before IDs are used.

### V-Model ID families (feature layer)

| Level | Requirement / design ID | Paired test procedure | Paired test step / scenario |
|---|---|---|---|
| Requirements <-> Acceptance | `REQ-NNN` (functional), `REQ-NF-NNN` (non-functional), `REQ-IF-NNN` (interface), `REQ-CN-NNN` (constraint) | `ATP-([A-Z]+-)?NNN-X` | `SCN-([A-Z]+-)?NNN-X#` |
| System design <-> System test | `SYS-NNN` (derived: `SYS-DR-NNN`) | `STP-NNN-X` | `STS-NNN-X#` |
| Architecture <-> Integration test | `ARCH-NNN` | `ITP-NNN-X` | `ITS-NNN-X#` |
| Module design <-> Unit test | `MOD-NNN` | `UTP-NNN-X` | `UTS-NNN-X#` |
| Hazard analysis (cross-cutting) | `HAZ-NNN` | mitigation reference | `REQ-...` or `SYS-...` |

The validators parse these exact shapes: `REQ-([A-Z]+-)?[0-9]{3}`, `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]`, `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+`, `SYS-[0-9]{3}`, `STP/STS`, `ARCH-[0-9]{3}`, `ITP/ITS`, `MOD-[0-9]{3}`, `UTP/UTS`, and `HAZ-[0-9]{3}`. Pairing rules:

- A requirement's base key must equal its test case's base key: `REQ-NF-001` <-> `ATP-NF-001-A`, `SYS-001` <-> `STP-001-A`, `ARCH-001` <-> `ITP-001-A`, `MOD-001` <-> `UTP-001-A`.
- Every test procedure has at least one paired step/scenario whose suffix starts with the procedure key: `ATP-001-A` <-> `SCN-001-A1`, `STP-001-A` <-> `STS-001-A1`, and likewise at each level.
- Every `REQ` must appear as a parent in a `system-design.md` decomposition row; every `SYS` must appear in an architecture parent cell unless that cell contains `[CROSS-CUTTING]`; every `ARCH` must appear as a module parent; every `SYS` must be covered by a hazard row and each hazard must carry a mitigation reference (`REQ-...` or `SYS-...`).
- Copy the validator table layouts from the V-Model templates (`.specify/extensions/v-model/templates/`, local-only) exactly (see the playbook section 3.2 for the column layouts, including the 10-column `hazard-analysis.md` FMEA row and its `STATE` requirement).

### One definition per ID

- IDs must be unique across `book/`, `ecus/`, and `specs/`. A requirement or scenario is defined in exactly one owning page or table row; other pages reference it.
- Never renumber, reuse, or delete an ID. When a requirement or artifact is retired, keep the row and mark it `[DEPRECATED - Superseded by ...]`, `[DEPRECATED - Withdrawn: <reason>]`, or `Deprecated`; for V-Model artifacts use the lifecycle tags from the templates (`[DEPRECATED ...]`, `[SUSPECT ...]`).
- Add new IDs by appending the next unused number in your allocated block. Do not edit blocks owned by another contributor without coordination.
- Use ASCII hyphens in IDs and `->` instead of Unicode arrows in files that validators parse.

### Requirement record fields (handbook layer)

Every requirement record has all nine fields, as a Markdown table or definition list:

| Field | Rule |
|---|---|
| `ID` | Unique ID in the pattern above. |
| `Title` | Short imperative title. |
| `Requirement` | Observable, testable behaviour with timing or conditions. Use `shall` for mandatory and `should` for recommended. |
| `Rationale` | Why the requirement exists (customer, safety, regulatory, or architectural reason). |
| `ASIL` | `QM`, `A`, `B`, `C`, or `D` (format `QM` or the single letter). Add the rationale where safety relevance could be assumed. |
| `Source` | Stakeholder need (`StR-...`), hazard, standard reference, or explicit assumption. |
| `Verification` | Method and technique: Test, Inspection, Analysis, or Demonstration, plus HIL, bench, vehicle, SIL, fault injection, or similar. |
| `Linked Scenarios` | Linked scenario IDs (`SCN-...`). The template label may also be `Scenarios`; `Task.md` calls the field "Linked Scenarios". |
| `Status` | `Draft`, `In review`, `Approved`, or `Deprecated`. |

Across a domain, cover the relevant requirement types: functional, performance, safety (ASIL), security, diagnostics (DTC/UDS), configuration, interface, and environmental/EMC. Use the [requirement template](templates/requirement-template.md) for the record shape. V-Model requirement tables in `specs/NNN-feature/v-model/requirements.md` use the template columns `ID | Description | Priority | Rationale | Verification Method`, with `MUST`/`SHALL`/`SHOULD` wording, priority `P1`/`P2`/`P3`, and verification method `Test`/`Inspection`/`Analysis`/`Demonstration` (see the V-Model requirements template (`.specify/extensions/v-model/templates/requirements-template.md`, local-only)).

Example record (from `Task.md`):

```text
ID: REQ-BODY-DOOR-014
Title: Walk-away locking
Requirement: The BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed.
Rationale: Prevent accidental lock-in and theft.
ASIL: QM
Source: StR-BODY-ACCESS-003
Verification: HIL test, vehicle test, key-fob range test
Linked Scenarios: SCN-BODY-DOOR-021, SCN-BODY-DOOR-022
Status: Draft
```

### Scenario format (handbook layer)

Every scenario record has all eight fields:

| Field | Rule |
|---|---|
| `Scenario ID` | Unique `SCN-...` ID. |
| `Title` | Short descriptive title. |
| `Preconditions` | State, mode, or setup before the trigger. |
| `Trigger` | Event or input that starts the behaviour. |
| `Expected Behavior` | Observable outcome, including timing where relevant. |
| `Fault Injection` | Injected fault, or `None` for a normal-flow scenario. |
| `Recovery` | Recovery or degradation behaviour and any DTC/limp-home state; use `None` only when no recovery applies. |
| `Linked Requirements` | Requirement IDs the scenario verifies (`REQ-...`). |

Write each scenario in Given/When/Then form as well as the record fields; see the [scenario template](templates/scenario-template.md) and [Scenario conventions](book/05-scenarios/scenario-conventions.md). Each function page needs at least three Given/When/Then scenarios, and across the page they must cover normal operation, boundary conditions, sensor failure, actuator failure, network loss, low voltage, sleep/wake, and diagnostics.

Example scenario (from the playbook):

```text
Scenario ID: SCN-BODY-EXT-012
Title: Low beam activation with automatic light control
Preconditions: Vehicle in READY, light switch in AUTO, ambient light below threshold
Trigger: Rain and light sensor reports darkness
Expected Behavior: Low beam on within 300 ms, telltale on, DRL transitions to position mode
Fault Injection: Light sensor invalid value
Recovery: Default to manual switch state and set DTC
Linked Requirements: REQ-BODY-EXT-011, REQ-BODY-EXT-012
```

V-Model scenarios live under their acceptance test case with the `SCN-...` ID and Given/When/Then steps (see the acceptance plan template (`.specify/extensions/v-model/templates/acceptance-plan-template.md`, local-only) and the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) section 3.2).

### Traceability rules

- Every requirement traces forward to at least one scenario and verification method, and backward to a source (stakeholder need, hazard, standard, or assumption).
- Every requirement, test case, and scenario pairing must follow the ID rules above; there are no orphan test cases, scenarios, or design elements.
- Update [the handbook traceability matrix](book/04-requirements/traceability-matrix.md) and any per-domain traceability page when you add, change, or deprecate requirements or scenarios.
- V-Model traceability matrices (`specs/NNN-feature/v-model/traceability-matrix.md`) are generated by `build-matrix.ps1`; regenerate them instead of editing by hand.
- ECU and SWC traceability tables must reference at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario for functions in the body domain.

## Diagram rules

Diagrams are text-first: Mermaid for flows, state machines, sequences, architecture comparisons, and context views; SysML v2 textual models for formal structure, interface, or use-case views. Binary or GUI-only diagram formats are not accepted as the source of truth. See [ADR-005](adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and the playbook section 6.

- **Mermaid**: use GitHub-renderable types (`flowchart LR|TD`, `stateDiagram-v2`, `sequenceDiagram`, `erDiagram` rarely, `C4Context` only where appropriate). Avoid extensions GitHub does not render.
- **Labels**: quote labels that contain spaces or punctuation, for example `A["BCM (Body Controller)"]`. `<br/>` is allowed inside quoted labels for line breaks. Inside `stateDiagram-v2`, avoid parentheses and colons in transition labels.
- **Nodes and size**: use short ASCII node IDs (`BCM`, `LAMP_L`), do not use `end` as a node ID, keep one concern per diagram, and keep flowcharts to about 25 nodes or fewer.
- **Forbidden**: `%%{init: ...}%%` directives, HTML blocks or tags other than `<br/>`, custom fonts, and `style` directives that rely on CSS variables.
- **State machines**: use `stateDiagram-v2` with an explicit initial state (`[*]`) and labeled transitions; mention debounce and timeouts where relevant.
- **Captions and alt text**: add a concise caption or lead-in sentence for every diagram (for example `Figure: Door control states.`). Mermaid blocks do not have an HTML alt attribute, so the caption must carry the meaning; when a diagram is exported or shown as an image, provide descriptive alt text. Do not rely on surrounding color or styling to convey meaning.
- **SysML v2**: store `.sysml` files under `diagrams/sysml/` with a clear package or model name, keep IDs consistent with the matching Mermaid view and page, and state which page or view the model refines. SysML is not rendered natively by GitHub, so pair it with a Mermaid view when a rendered diagram is needed.
- **Validation**: run `node scripts/validate-mermaid.mjs` after editing or adding any Mermaid block.

## Citation and evidence discipline

Every factual claim about a standard, regulation, vendor product, or numeric limit must be traceable to a source or labelled as an assumption. Follow the constitution (`.specify/memory/constitution.md`, local-only) and [Notation and conventions](book/00-front-matter/notation-and-conventions.md).

| Label | Use for | How to write it |
|---|---|---|
| **Normative** | Requirements or definitions from a standard, regulation, or official specification | Name the standard and part/clause, for example "ISO 14229-1 defines ..."; cite the source URL and access date |
| **Vendor** | Datasheet, OEM, Tier-1, or silicon-vendor claims | Attribute the claim to the vendor and link the source; treat it as a vendor claim, not a standard |
| **Assumption** | Engineering estimates or design decisions not taken from a source | Write `Assumption:` and give the reasoning and what must be verified |
| **Illustrative** | Example numbers (timeouts, currents, latencies) that are not sourced or measured | Mark the value *(illustrative)*; never present it as a production measurement or a standard limit |

- **Cite inline** with a public `https://` URL and access date, for example `([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25)`, or list sources in a `## References` section. Use ISO 8601 dates (`YYYY-MM-DD`) and the actual date you accessed each source.
- **Never invent** standard clause numbers, measurements, lifecycle durations, or price figures. If you have not verified a clause, cite the standard at document or part level without a clause number, or label the statement as an assumption. Do not attribute a claim to a standard unless you checked the source.
- **Standards in scope** include ISO 26262 (functional safety), ISO/SAE 21434 (cybersecurity), UNECE R155 and R156 (cyber/software update), ISO 21448 (SOTIF), AUTOSAR Classic and Adaptive platforms, ISO 14229 (UDS), ISO 15765 (DoCAN), ISO 11898 (CAN), LIN 2.x, and ISO 13400 (DoIP). Name the exact standard and part or clause family where used, and verify the current edition before relying on a clause.
- **Numbers that matter** (wake debounce, lock timeout, current draw, latency): give a sourced range or an explicit engineering assumption. If no source exists, mark the value *(illustrative)*.
- **Reality cross-check**: major pages (domain, ECU, function) include a `## Reality cross-check` table with columns `Claim | Reality / source | Notes` and at least two independent public sources. Record gaps and findings under `docs/reality-check/`.

## Spec Kit and V-Model workflow

Feature specifications live in `specs/NNN-kebab-name/` with `spec.md`, `plan.md`, `tasks.md`, and a `v-model/` directory. Feature names describe an automotive deliverable (for example `specs/001-walk-away-locking/`). Each feature's `v-model/` directory carries the paired artifacts in this order:

1. **Requirements**: `requirements.md` with `REQ-NNN` plus `REQ-NF-*`, `REQ-IF-*`, and `REQ-CN-*` as needed. The first `**Status**:` line must be `**Status**: Approved`.
2. **Acceptance**: `acceptance-plan.md` with `ATP-...` test cases and `SCN-...` Given/When/Then scenarios.
3. **System design and test**: `system-design.md` with `SYS-...` (and `SYS-DR-...` if derived) and `system-test.md` with `STP-...` / `STS-...`.
4. **Hazard analysis**: `hazard-analysis.md` with `HAZ-...` rows, operational state names matching a state table in `system-design.md`, and mitigation references.
5. **Architecture and integration test**: `architecture-design.md` with `ARCH-...` and `integration-test.md` with `ITP-...` / `ITS-...`.
6. **Module design and unit test**: `module-design.md` with `MOD-...` and `unit-test.md` with `UTP-...` / `UTS-...`.
7. **Traceability**: `traceability-matrix.md` generated by `build-matrix.ps1`; do not hand-edit it.
8. **Spec Kit bridge**: `plan.md` and `tasks.md`; `tasks.md` must follow the template headings checked by `validate-core-schema.ps1 ... -Tasks`.
9. **Audit**: generate the audit report from the audit report template (`.specify/extensions/v-model/templates/audit-report-template.md`, local-only) (`Build-Audit-Report.ps1`) and complete the peer review template (`.specify/extensions/v-model/templates/peer-review-template.md`, local-only) before requesting approval.

Every canonical artifact must carry `**Status**: Approved` as its first `**Status**:` line (a working baseline approved for review is acceptable), remove `[ ]` placeholders and `TODO` cells, and follow the exact section and table layouts in the V-Model templates (`.specify/extensions/v-model/templates/`, local-only). See the playbook section 8 and the ID schema guide (`.specify/extensions/v-model/docs/id-schema-guide.md`, local-only) for details.

| Check | Enforces |
|---|---|
| `validate-artifact-status.ps1` | Every present canonical artifact's first `**Status**:` line is `Approved` |
| `validate-requirement-coverage.ps1` | Every active `REQ` has at least one `ATP`, and every `ATP` has at least one `SCN`, with matching keys |
| `validate-system-coverage.ps1` | Every `REQ` is parented in a `SYS` decomposition row; every `SYS` has paired `STP`/`STS` when system tests exist |
| `validate-architecture-coverage.ps1` | Every `SYS` is covered by an `ARCH` parent cell (or `[CROSS-CUTTING]`); every `ARCH` has paired `ITP`/`ITS` when integration tests exist |
| `validate-module-coverage.ps1` | Every `ARCH` is covered by a `MOD` parent row; every `MOD` has paired `UTP`/`UTS` when unit tests exist |
| `validate-hazard-coverage.ps1` | Every `SYS` is covered by a `HAZ` row and every hazard has a mitigation reference (`REQ-...` or `SYS-...`) |
| `build-matrix.ps1` | Regenerates `v-model/traceability-matrix.md` from the artifacts |

CI runs these checks for every `specs/*/v-model` directory; run them locally as described in [Local validation](#local-validation) before opening the PR.

## Changelog expectations

Maintain [CHANGELOG.md](CHANGELOG.md) in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format with an `[Unreleased]` section at the top.

- Put user-visible changes under `[Unreleased]` using the applicable headings: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.
- Record new domains, function pages, ECU/SWC pages, `specs/` features, ADRs, templates, validation scripts, workflows, and convention or ID-scheme changes. Cite relevant IDs or PR numbers where practical.
- Document breaking convention or schema changes under `Changed` or `Removed` with a migration note, and deprecate IDs or artifacts before removing them (never renumber).
- Do not bump version numbers or rename `[Unreleased]` in feature PRs; maintainers do that at release time using semantic versioning and an ISO date (`## [x.y.z] - YYYY-MM-DD`).
- Do not edit already-released sections except to correct a typo or broken link.

## Code of conduct

> **Placeholder:** A dedicated code of conduct document has not yet been adopted. Until one is added, contributors and maintainers are expected to be respectful, constructive, and professional, and to assume good faith when reviewing contributions. Harassment, discrimination, personal attacks, and disclosure of private information are not acceptable.

Report conduct concerns through GitHub Issues or GitHub's built-in reporting tools for the repository; do not post sensitive personal details publicly. No dedicated conduct email address exists; do not invent one.

## Security reporting

> **Placeholder:** A dedicated security policy (`SECURITY.md`) has not yet been adopted. Do not open a public issue containing exploit details, credentials, or other sensitive information.

If you find a security problem in the repository or its tooling, use GitHub private vulnerability reporting (the repository's **Security** tab, **Report a vulnerability**) when it is enabled. If private reporting is unavailable, open a minimal public issue asking the maintainers for a private channel, without disclosing the details. For automotive cybersecurity content, follow the disclosure expectations of ISO/SAE 21434 where relevant. No security email address exists; do not invent one.

## Definition of done

A change is ready to merge when:

- [ ] The files exist at their assigned paths, one H1 per file, with required template headings present and in order.
- [ ] Existing content is preserved and cross-links use real paths or files added in the same PR.
- [ ] All IDs follow the rules above, are unique, and were not renumbered or reused; requirement and scenario records contain all required fields.
- [ ] Claims are cited and labelled; illustrative numbers are marked *(illustrative)*; major pages include a `## Reality cross-check`.
- [ ] `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` pass; every touched `specs/*/v-model` passes all six V-Model validators and its traceability matrix is regenerated with `build-matrix.ps1`.
- [ ] `CHANGELOG.md` is updated under `[Unreleased]` for user-visible changes.
- [ ] The PR checklist is complete and the review checklist has been satisfied. The full quality checklist is in the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) section 9.
