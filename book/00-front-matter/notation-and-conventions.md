# Notation and Conventions

This page defines the identifiers, record formats, ASIL/QM notation, evidence labels and diagram conventions used across `book/`, `ecus/` and `specs/`. The authoritative operational detail is the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); reusable shapes are in [templates/](../../templates/).

## 1. Identifier rules (handbook layer)

IDs are ASCII, hyphen-separated, and immutable: never renumber or reuse an ID; deprecate with `[DEPRECATED]` and keep the entry.

| Entity | Pattern | Example |
|---|---|---|
| Stakeholder need | `StR-<DOMAIN>-<AREA>-NNN` | `StR-BODY-ACCESS-003` |
| System-level requirement | `REQ-<DOMAIN>-SYS-NNN` | `REQ-BODY-SYS-001` |
| Domain function requirement | `REQ-<DOMAIN>-<FUNC>-NNN` | `REQ-BODY-DOOR-014` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| Domain function scenario | `SCN-<DOMAIN>-<FUNC>-NNN` | `SCN-BODY-EXT-012` |
| SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` |
| SWC use case | `UC-<ECU>-<SWC>-NNN` | `UC-BCM-LIGHT-001` |
| Interface or signal | `IF-<ECU>-<SWC>-NNN` | `IF-BCM-LIGHT-001` |
| ECU | `ECU-<DOMAIN>-<CODE>` | `ECU-BODY-BCM` |
| Software component | `SWC-<ECU>-<NAME>` | `SWC-BCM-LIGHT` |
| Problem pattern | `PP-<DOMAIN>-NNN` | `PP-BODY-001` |
| Architecture Decision Record | `ADR-NNN` | `ADR-001` |

`<FUNC>` codes in the body domain: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access and security, `SYS` body cross-cutting. Number ranges are allocated per owner in the playbook, section 3.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); stay inside your allocated block. Mandatory worked examples include `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` and `SCN-BODY-EXT-012`.

## 2. Identifier rules (V-Model feature layer)

`specs/NNN-feature/v-model/` artifacts are parsed by `spec-kit-v-model` validators. Use these exact forms:

| Artifact | ID pattern | Example | Pairs with |
|---|---|---|---|
| Requirement | `REQ-([A-Z]+-)?[0-9]{3}` | `REQ-001`, `REQ-NF-001`, `REQ-IF-001`, `REQ-CN-001` | ATP and SCN with the same base key |
| Acceptance test | `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]` | `ATP-001-A`, `ATP-NF-001-A` | `REQ-001`; at least one SCN with matching ATP key |
| Acceptance scenario | `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+` | `SCN-001-A1`, `SCN-NF-001-A1` | `ATP-001-A` |
| System | `SYS-[0-9]{3}` | `SYS-001` | STP and STS with the same base key |
| System test procedure | `STP-[0-9]{3}-[A-Z]` | `STP-001-A` | `SYS-001` |
| System test step | `STS-[0-9]{3}-[A-Z][0-9]+` | `STS-001-A1` | `STP-001-A` |
| Architecture | `ARCH-[0-9]{3}` | `ARCH-001` | ITP and ITS with the same base key |
| Integration test procedure | `ITP-[0-9]{3}-[A-Z]` | `ITP-001-A` | `ARCH-001` |
| Integration test step | `ITS-[0-9]{3}-[A-Z][0-9]+` | `ITS-001-A1` | `ITP-001-A` |
| Module | `MOD-[0-9]{3}` | `MOD-001` | UTP and UTS with the same base key |
| Unit test procedure | `UTP-[0-9]{3}-[A-Z]` | `UTP-001-A` | `MOD-001` |
| Unit test step | `UTS-[0-9]{3}-[A-Z][0-9]+` | `UTS-001-A1` | `UTP-001-A` |
| Hazard | `HAZ-[0-9]{3}` | `HAZ-001` | Mitigation reference `REQ-...` or `SYS-...` |

Pairing rules:

- The base key of a requirement equals the base key of its acceptance test: `REQ-NF-001` <-> `ATP-NF-001-A`; the same rule applies at system, architecture and module level.
- Every ATP/STP/ITP/UTP has at least one scenario/test step whose suffix starts with the procedure key: `ATP-001-A` <-> `SCN-001-A1`, `STP-001-A` <-> `STS-001-A1`.
- Every `REQ` appears as a parent in a `system-design.md` decomposition row; every `SYS` appears in an architecture parent cell unless that cell contains `[CROSS-CUTTING]`; every `ARCH` is a module parent; every `SYS` is covered by a hazard row and every hazard has a mitigation reference.
- Copy the validator table layouts from the templates in .specify/extensions/v-model/templates/ (`../../.specify/extensions/v-model/templates/`, local-only), for example:
  - `system-design.md`: `| SYS-001 | Name | Description | REQ-001, REQ-002 | Subsystem |`
  - `architecture-design.md`: `| ARCH-001 | Name | Description | SYS-001, SYS-002 | Component |` or `| [CROSS-CUTTING] - rationale |` in the parent cell
  - `module-design.md`: `| MOD-001 | Name | Description | ARCH-001 | ... |`
  - `hazard-analysis.md` FMEA row (10 content columns): `| HAZ-001 | SYS-001 | Failure description | STATE | System-level effect | Severity | Likelihood | Risk Level | REQ-NNN / SYS-NNN refs | Residual risk after mitigation |`. The `STATE` cell must match an uppercase state in a system-design table headed "Operational States", "Operating Modes" or "System States" (or `ALL`); without a state table the validator assumes `NORMAL`.
- Every canonical feature artifact has `**Status**: Approved` as its first `**Status**:` line; remove `[ ]` placeholders and `TODO` cells. Acceptance/plan/tasks conventions and validator commands are in the playbook, section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

## 3. Requirement record format (handbook layer)

Use all nine fields, as a Markdown table or definition list:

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

| Field | Rule |
|---|---|
| `ID` | Unique; pattern from section 1. |
| `Title` | Short imperative title. |
| `Requirement` | Observable, testable behaviour with timing or condition. Use `shall` for mandatory and `should` for recommended. |
| `Rationale` | Why the requirement exists: customer, safety, regulatory or architectural reason. |
| `ASIL` | `QM`, `A`, `B`, `C` or `D` (see section 5). |
| `Source` | Stakeholder need (`StR-...`), standard clause, hazard or explicit assumption. |
| `Verification` | Method: Test, Inspection, Analysis or Demonstration, plus technique such as HIL, bench, vehicle, SIL or fault injection. |
| `Scenarios` | Linked scenario IDs (`SCN-...`). `Task.md` calls this field "Linked Scenarios"; the template label is `Scenarios:`. |
| `Status` | `Draft`, `In review`, `Approved` or `Deprecated`. |

Across a domain, cover these requirement types where relevant: functional, performance, safety (ASIL), security, diagnostics (DTC/UDS), configuration, interface, and environmental/EMC. The [requirement template](../../templates/requirement-template.md) contains the full field rules.

## 4. Scenario record format (handbook layer)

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

- Write each scenario in Given/When/Then form as well as the record fields above; the [scenario template](../../templates/scenario-template.md) shows both.
- Each function page needs at least three Given/When/Then scenarios. Across the page cover normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake and diagnostics.
- `Fault Injection: None` is allowed for normal scenarios; fault scenarios must state the recovery behaviour and any DTC or limp-home state.

## 5. ASIL and QM notation

| Notation | Meaning |
|---|---|
| `QM` | Quality Management: no safety goal or ASIL is assigned; quality processes still apply. Give the rationale where safety relevance could be assumed. |
| `ASIL A` | Lowest automotive safety integrity level. |
| `ASIL B` | Integrity level above A. |
| `ASIL C` | Integrity level above B. |
| `ASIL D` | Highest automotive safety integrity level. |

ASILs are assigned per ISO 26262-3 HARA from severity, exposure and controllability ratings; record the value in every requirement's `ASIL` field as `QM`, `A`, `B`, `C` or `D`. A page that touches a safety goal must state the safe state and degradation path (see the constitution (`../../.specify/memory/constitution.md`, local-only)).

## 6. Evidence labels

Every engineering claim a reader could act on needs a source: a public standard, OEM/Tier-1/silicon-vendor document, peer-reviewed paper or named engineering convention. Cite inline with a URL (and access date) or in a `## References` table.

| Label | Use for | How to write it |
|---|---|---|
| **Normative** | Requirements or definitions from a standard, regulation or official specification. | Name the standard and part/clause, e.g. "ISO 14229-1 defines ...". |
| **Vendor** | Datasheet, OEM, Tier-1 or silicon-vendor claims. | Attribute the claim to the vendor and link the source; treat it as a vendor claim, not a standard. |
| **Assumption** | Engineering estimates or design decisions not taken from a source. | Mark `Assumption:` and give the reasoning or what must be verified. |
| **Illustrative** | Example numbers (timeouts, currents, latencies) that are not sourced or measured. | Mark the value *(illustrative)*; never present it as a production measurement. |

Where a number matters (for example wake debounce or lock timeout), give a sourced range or an explicit engineering assumption. Major pages (domain, ECU, function) include a `## Reality cross-check` section with `Claim | Reality / source | Notes` and at least two independent public sources.

## 7. Diagram conventions

### Mermaid

- Use `flowchart LR` or `flowchart TD`, `stateDiagram-v2`, `sequenceDiagram`, `C4Context` where appropriate, and `erDiagram` rarely; GitHub renders these natively.
- Quote labels containing spaces or punctuation: `A["BCM (Body Controller)"]`, `S1["Door closed"]`.
- Inside `stateDiagram-v2`, avoid parentheses and colons in transition labels; use plain words.
- `<br/>` is allowed inside quoted labels for line breaks. One diagram per concern; keep node IDs short ASCII (`BCM`, `LAMP_L`) and flowcharts at about 25 nodes or fewer.
- Do not use `%%{init: ...}%%` directives, HTML blocks or custom fonts. Do not use `end` as a node ID.
- Validate every diagram with the repository Mermaid check script when present, or by parsing the extracted block with `npx -y @mermaid-js/parser` or `mmdc`.

### SysML v2

- Store formal SysML v2 textual models as `.sysml` files under [diagrams/sysml/](../../diagrams/sysml/); use them for precise structure, interface or use-case views where Mermaid is not expressive enough.
- Use valid SysML v2 textual notation with a clear package/model name; keep the model consistent with the matching ID and Mermaid views, and say which diagram or page it refines.
- Cross-cutting Mermaid and SysML sources live in [diagrams/](../../diagrams/). ASCII hyphens and `->` are preferred in files parsed by validators.

## 8. Related templates and rules

- [Requirement template](../../templates/requirement-template.md), [scenario template](../../templates/scenario-template.md), [function template](../../templates/function-template.md), [domain template](../../templates/domain-template.md)
- [ECU template](../../templates/ecu-template.md), [SWC template](../../templates/swc-template.md), [use-case template](../../templates/use-case-template.md)
- [Problem-pattern template](../../templates/problem-pattern-template.md), [ADR template](../../templates/adr-template.md)
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), constitution (`../../.specify/memory/constitution.md`, local-only), V-Model artifact templates (`../../.specify/extensions/v-model/templates/`, local-only)
