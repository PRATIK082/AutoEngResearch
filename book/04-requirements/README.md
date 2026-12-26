# Requirements Engineering

**Section:** `book/04-requirements/`  
**Baseline:** 1.0.0 (2026-12-25), aligned with SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) v1.0.0  
**Companion documents:** [Traceability matrix](traceability-matrix.md), [Scenario library](../05-scenarios/README.md), [Scenario conventions](../05-scenarios/scenario-conventions.md)

## Purpose

This section defines how AutoEngResearch writes, identifies, classifies, allocates, verifies, and traces requirements. It is the entry point to the requirements layer that connects:

```text
Stakeholder need -> System requirement -> Software / SWC requirement -> Scenario -> Verification
```

The repository keeps two linked working layers (see the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)):

1. **Layer 1 - Domain & ECU handbook:** requirement records live on body function pages, in the body requirements catalogue, and in `ecus/<ecu>/` SWC pages. IDs use the `REQ-BODY-<FUNC>-NNN` and `REQ-<ECU>-<SWC>-NNN` schemes.
2. **Layer 2 - Spec Kit / V-Model feature specs:** feature-level requirements and their paired test artifacts live in `specs/NNN-feature/v-model/` and use the feature-local `REQ-NNN`, `ATP-NNN-X`, `SCN-NNN-X#`, `SYS-NNN`, `ARCH-NNN`, `MOD-NNN`, and `HAZ-NNN` schemes.

The practice described here follows Automotive SPICE (ASPICE) SWE.1 through SWE.6, ISO 26262-4/-6/-8, ISO/SAE 21434, and ISO/IEC/IEEE 29148. Sources are listed under [Standards alignment](#standards-alignment) and [References](#references).

### What lives where

| Location | Content | ID scheme |
|---|---|---|
| [traceability-matrix.md](traceability-matrix.md) | Central matrix: stakeholder need -> system requirement -> software/SWC requirement -> scenario -> verification | All layers |
| [`book/02-domains/body/04-requirements/`](../02-domains/body/04-requirements/README.md) | Body requirements layer: [stakeholder needs](../02-domains/body/04-requirements/stakeholder-needs.md), [requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md) (incl. `REQ-BODY-SYS-001..030` and canonical examples), conventions, and body-level traceability | `StR-BODY-*`, `REQ-BODY-SYS-001..030` |
| `book/02-domains/body/03-functions/*.md` | Function requirements with rationale, ASIL, verification, and linked scenarios | `REQ-BODY-<FUNC>-NNN` |
| `ecus/<ecu>/swcs/*.md`, `ecus/<ecu>/requirements-trace.md` | SWC requirements, SWC scenarios, and SWC-level traceability | `REQ-<ECU>-<SWC>-NNN`, `SCN-<ECU>-<SWC>-NNN` |
| `specs/NNN-feature/v-model/` | V-Model artifacts (requirements, acceptance, design, test, hazard analysis, generated matrix) | `REQ-NNN` / `REQ-NF-NNN` / `REQ-IF-NNN` / `REQ-CN-NNN`, `ATP-NNN-X`, `SYS-NNN`, `ARCH-NNN`, `MOD-NNN`, `HAZ-NNN` |
| [../../templates/requirement-template.md](../../templates/requirement-template.md) | Requirement record template and field rules | - |
| [../../templates/scenario-template.md](../../templates/scenario-template.md) | Scenario record template and Given/When/Then form | - |

## Requirement engineering practice

Requirements are managed as controlled work products, not as prose. The workflow below is the minimum practice for every change.

| Step | Activity | Output | Standard hook |
|---|---|---|---|
| 1 | **Elicit and structure needs** from customer, regulation, field issues, and hazards | Stakeholder needs `StR-BODY-*`; system requirements `REQ-BODY-SYS-NNN` | ASPICE SWE.1 identifies requirements from system requirements and architecture; stakeholder requirements are the basis when developing software only. ISO/IEC/IEEE 29148 requires each requirement to be traceable to its source |
| 2 | **Specify** one testable behaviour per requirement using the nine-field record | Requirement record with `ID`, `Title`, `Requirement`, `Rationale`, `ASIL`, `Source`, `Verification`, `Scenarios`, `Status` | ISO/IEC/IEEE 29148 requirement characteristics; ASPICE SWE.1.BP1 |
| 3 | **Analyse and review** correctness, feasibility, and impact on the operating environment | Review record; corrected requirement text | ASPICE SWE.1.BP3-BP4; ISO 26262-8 Clause 9 verification (walk-through, inspection, semi-formal, formal) |
| 4 | **Allocate** to system elements, ECUs, software components, and units | `REQ-BODY-*` linked to `ECU-*` / `SWC-*` / `REQ-<ECU>-<SWC>-NNN`; feature-level `REQ-NNN` | ISO 26262-6: software safety requirements refined from the technical safety concept (Clause 6) and allocated hierarchically down to software units (7.4.6); ASPICE SWE.2 |
| 5 | **Define scenarios and verification** before or alongside implementation | Scenarios (`SCN-BODY-*`), verification method and test means; V-Model `ATP` / `STP` / `ITP` / `UTP` artifacts | ISO/IEC/IEEE 29148 6.5.2.2 (verification method selected when the requirement is created); ISO 26262-8 9.4.2 (test case specification); ASPICE SWE.4-SWE.6 |
| 6 | **Trace and baseline** upward and downward | Traceability rows in [traceability-matrix.md](traceability-matrix.md), SWC `requirements-trace.md`, generated `v-model/traceability-matrix.md` | ASPICE SWE.1-SWE.6 bidirectional traceability; ISO 26262-8 Clause 6.4.3.2 |
| 7 | **Manage change** with impact analysis; never renumber or reuse IDs | Updated requirement, scenarios, verification, trace rows, and change rationale | ASPICE SWE.1.BP5 (impact analysis); ISO 26262-8 Clause 6 traceability |

### Requirement quality criteria

Each requirement record is checked against these criteria before `Status: Approved`:

| Criterion | Check question |
|---|---|
| Necessary | Does the requirement trace to a stakeholder need, regulation, hazard, or engineering constraint? |
| Singular | Does the record state exactly one testable behaviour (no hidden "and/or" requirements)? |
| Unambiguous | Can two engineers reach the same pass/fail interpretation? |
| Verifiable | Is there a stated verification method, test means, and measurable acceptance criterion? |
| Feasible | Is the requirement technically achievable within the stated operating conditions and constraints? |
| Consistent | Does it avoid contradicting other requirements at the same level? |
| Design-free | Does it state *what*, not prescribe an implementation unless it is a genuine constraint? |
| Traceable | Does it carry a unique ID, a source, and at least one linked scenario? |

Quantitative thresholds must carry a source or be explicitly marked `(illustrative)`. Status values are `Draft`, `In review`, `Approved`, and `Deprecated`; `Approved` is only allowed once verification planning exists.

### Requirement record format

Records use the nine fields from [templates/requirement-template.md](../../templates/requirement-template.md). Canonical example (walk-away locking):

```text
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

The body requirements catalogue records the 2 s value as `(illustrative)` until the owning page attaches a timing source; keep that marker wherever the value is quoted. The `Scenarios` field is labelled `Linked Scenarios` in `Task.md` and in the body requirements catalogue - the two labels mean the same field.

Field rules are normative in the template. Key points:

- **Requirement** states one observable behaviour with timing or conditions; use **shall** for mandatory and **should** for recommended.
- **Source** is a stakeholder need ID, hazard ID, standard clause, or `Assumption`.
- **Verification** combines an ISO/IEC/IEEE 29148 verification method (Inspection, Analysis, Demonstration, Test) with concrete means (bench, SIL, HIL, vehicle, fault injection).
- **Scenarios** lists at least one scenario ID; every scenario links at least one requirement.

## Requirement types

All requirement types below must be covered across a domain where relevant. A single requirement record has one primary type in its title/rationale; types are not separate ID namespaces in the handbook layer.

| Type | What belongs here | Typical verification emphasis |
|---|---|---|
| Functional | Nominal behaviour and state transitions of the function | HIL, bench, vehicle test against scenarios |
| Performance / timing | Latency, reaction time, cycle time, capacity, tolerance | Time-stamped HIL or bench measurement; analysis |
| Safety (ASIL) | Safe state, fault reaction, degradation, fault detection, freedom from interference | HIL fault injection, FMEA/FTA analysis, review; rigor rises with ASIL |
| Security | Authentication, integrity, access control, tamper detection, logging, secure update | Security test, penetration test, analysis per TARA (ISO/SAE 21434) |
| Diagnostics (DTC / UDS) | DTC set/heal conditions, debounce, freeze frames, UDS services 0x22 / 0x2E / 0x2F / 0x31 | Diagnostic tester on bench/HIL, fault injection, DTC heal cycles |
| Configuration / calibration | Variant coding, calibration parameters, configuration limits | Inspection, analysis, bench/HIL parameter sweep |
| Interface | Signals, protocols, timeouts, validity, E2E protection | Interface test, bench/HIL, network simulation |
| Environmental / EMC / quality | Temperature, voltage range, vibration, EMC, ingress protection | Environmental chamber, EMC test, analysis |

## ASIL allocation

Automotive Safety Integrity Levels (ASIL) are assigned through the hazard analysis and risk assessment (HARA) in ISO 26262-3:2018, which evaluates severity, exposure, and controllability to determine a safety goal and its ASIL (QM, A, B, C, or D). `QM` means no safety goal is violated and the requirement is handled under quality management.

| ASIL | Meaning in this repository | Handling expectation |
|---|---|---|
| QM | No safety goal affected | Standard review and verification; canonical example `REQ-BODY-DOOR-014` |
| A / B / C / D | Safety goal affected; D is the highest integrity level | ASIL shown on the record; upward trace to the safety goal / hazard; verification methods and independence per ISO 26262-8 Clause 9; confirmations per the applicable part |

Rules applied when allocating ASIL:

- **ASIL comes from analysis, not from the feature name.** For safety-related functions such as window anti-pinch (`REQ-BODY-WIN-001`), the ASIL on the record must be derived from the HARA or the feature `HAZ-NNN` hazard analysis. If no HARA exists yet, record the ASIL as "to be confirmed by HARA" rather than guessing.
- **Inheritance:** derived safety requirements inherit the ASIL of the requirement they are derived from, unless ASIL decomposition is applied in accordance with ISO 26262-9 (ISO 26262-8, 6.4.2.2).
- **Software refinement:** software safety requirements are refined from the technical safety concept and system architectural design, including the hardware-software interface (ISO 26262-6, Clause 6). They are allocated hierarchically down to software units, and each software component is developed to the highest ASIL of any requirement allocated to it (ISO 26262-6, 7.4.6).
- **Traceability:** safety requirements are traceable to the next upper level, the next lower level or design realisation, and the verification specification (ISO 26262-8, 6.4.3.2).
- **Independence:** verification should be performed by a person different from the author, and test cases should be reviewed by a different person than the author of the work product under verification (ISO 26262-8, 9.4.2.4 and 9.4.3.2).

## Verification methods

ISO/IEC/IEEE 29148 defines four standard verification methods. A verification method should be attached to a requirement when the requirement is created and recorded in the requirements traceability matrix (RTM) or verification cross-reference matrix (VCRM).

| Method | Definition | Automotive application in this repository |
|---|---|---|
| **Inspection** | Examination of the item against documentation to confirm compliance (non-destructive observation, gauging, measurement) | Review of configuration/calibration data, interface tables, harness and connector checks, DTC configuration inspection |
| **Analysis** (including modelling and simulation) | Analytical data or simulations under defined conditions to show theoretical compliance; may use similarity | Timing analysis, FMEA/FTA, power budget, SIL simulation, range/robustness calculations |
| **Demonstration** | Qualitative exhibition of functional performance with little or no instrumentation | Vehicle walk-around demonstration of lighting or locking behaviour, service tester demonstration |
| **Test** | Quantitative verification under controlled real or simulated conditions, with instrumentation and pass/fail criteria | Bench test, HIL test, vehicle test, key-fob range test, fault injection, environmental/EMC test |

ISO 26262-8 Clause 9 adds safety-specific verification rigor:

- Safety requirements are verified with an appropriate combination of walk-through, inspection, semi-formal verification, and formal verification according to ASIL (Table 2 of ISO 26262-8).
- Each test case specification includes a unique identifier, the version of the work product under verification, preconditions and configuration, environmental conditions, input data with time sequence and values, expected behaviour including acceptable ranges and timing/tolerance behaviour, and pass/fail criteria (9.4.2.2).
- ASPICE applies verification at three software levels: unit verification (SWE.4), software component and integration verification (SWE.5), and software verification against the software requirements (SWE.6). SWE.6.BP1 notes that technique selection depends on the requirement content, including boundary values, equivalence classes, positive tests, and negative tests such as fault injection.

In handbook records, the `Verification` field names both the method and the practical test means - for example `HIL test, vehicle test, key-fob range test` for `REQ-BODY-DOOR-014`. Each scenario linked to the requirement is executed by one or more of these means; see [Scenario conventions](../05-scenarios/scenario-conventions.md).

## Traceability

The central traceability matrix is [traceability-matrix.md](traceability-matrix.md). It shows the complete chain for worked examples and the cross-domain roll-up:

```text
Stakeholder need (StR-BODY-*)
  -> System requirement (REQ-BODY-<FUNC>-NNN / REQ-BODY-SYS-NNN)
     -> Software / SWC requirement (REQ-<ECU>-<SWC>-NNN)
     -> Scenario (SCN-BODY-<FUNC>-NNN / SCN-<ECU>-<SWC>-NNN)
        -> Verification (HIL / bench / vehicle / analysis / inspection / demonstration)
```

Traceability is **bidirectional** at every level: every requirement traces upward to a need/source and downward to scenarios and verification; every scenario traces to at least one requirement; every SWC requirement traces to a body requirement. The playbook's ID rules (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md#3-id-rules`, local-only) and the [traceability matrix maintenance section](traceability-matrix.md#how-the-matrix-is-maintained-and-validated) describe ownership and review.

Feature-level V-Model traceability matrices are generated deterministically by scripts, not written by hand.

## Spec Kit + V-Model feature specs

Feature specs live under [specs/](../../specs/) following the workflow in playbook section 8. Each feature folder contains `spec.md`, `plan.md`, `tasks.md`, and a `v-model/` directory with paired development and verification artifacts in this order:

1. `requirements.md` (`REQ-NNN`, plus `REQ-NF-NNN`, `REQ-IF-NNN`, `REQ-CN-NNN`)
2. `acceptance-plan.md` (`ATP-NNN-X` with Given/When/Then `SCN-NNN-X#`)
3. `system-design.md` (`SYS-NNN`) and `system-test.md` (`STP` / `STS`)
4. `hazard-analysis.md` (`HAZ-NNN` with mitigation references)
5. `architecture-design.md` (`ARCH-NNN`) and `integration-test.md` (`ITP` / `ITS`)
6. `module-design.md` (`MOD-NNN`) and `unit-test.md` (`UTP` / `UTS`)
7. `traceability-matrix.md` (generated/validated with `build-matrix.ps1`)
8. `plan.md` and `tasks.md` (Spec Kit bridge)

Baseline body-domain features in this wave:

| Feature | Deliverable | Handbook link | Generated V-Model matrix |
|---|---|---|---|
| [001-walk-away-locking](../../specs/001-walk-away-locking/) | Walk-away locking | `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` | [v-model/traceability-matrix.md](../../specs/001-walk-away-locking/v-model/traceability-matrix.md) |
| [002-auto-light-control](../../specs/002-auto-light-control/) | Automatic light control (low beam) | `StR-BODY-EXT-001`, `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` | [v-model/traceability-matrix.md](../../specs/002-auto-light-control/v-model/traceability-matrix.md) |
| [003-anti-pinch-window](../../specs/003-anti-pinch-window/) | Window anti-pinch | `StR-BODY-WIN-001`, `REQ-BODY-WIN-001`, `SCN-BODY-WIN-001` | [v-model/traceability-matrix.md](../../specs/003-anti-pinch-window/v-model/traceability-matrix.md) |

V-Model IDs are **feature-local** (`REQ-001`, `ATP-001-A`, `SCN-001-A1`, ...). They do not replace handbook IDs. The feature `spec.md` and/or `v-model/requirements.md` records the link to the handbook IDs (`StR-BODY-*`, `REQ-BODY-*`, `SCN-BODY-*`). Pairing rules enforced by the validators:

- Requirement base key equals test-case base key: `REQ-NF-001` <-> `ATP-NF-001-A`.
- Each ATP has at least one scenario whose suffix starts with the ATP key: `ATP-001-A` <-> `SCN-001-A1`.
- Every `REQ` appears as a parent in a `system-design.md` decomposition row; every `SYS` appears in an architecture parent cell (or `[CROSS-CUTTING]`); every `ARCH` appears as a module parent.
- Every `SYS` is covered by a hazard row, and each hazard carries a mitigation reference (`REQ-...` or `SYS-...`).

Validation commands (Windows PowerShell 5.1, run from repository root; `run-v-model-gate.ps1` is not used because `pwsh` is not installed):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/001-walk-away-locking/v-model -Output specs/001-walk-away-locking/v-model/traceability-matrix.md
```

All five coverage validators must exit 0. Replace `001-walk-away-locking` with `002-auto-light-control` or `003-anti-pinch-window` for the other features.

## ID rules

The authoritative ID rules are in SPEC_KIT_V_MODEL_PLAYBOOK.md section 3 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md#3-id-rules`, local-only). Summary:

### Handbook layer

| Entity | Pattern | Example |
|---|---|---|
| Stakeholder need | `StR-BODY-<AREA>-NNN` | `StR-BODY-ACCESS-003` |
| System-level body requirement | `REQ-BODY-SYS-NNN` | `REQ-BODY-SYS-001` |
| Domain function requirement | `REQ-BODY-<FUNC>-NNN` | `REQ-BODY-DOOR-014` |
| Domain function scenario | `SCN-BODY-<FUNC>-NNN` | `SCN-BODY-EXT-012` |
| SWC | `SWC-<ECU>-<NAME>` | `SWC-BCM-LIGHT` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` |
| ECU | `ECU-<DOMAIN>-<CODE>` | `ECU-BODY-BCM` |
| Problem pattern / ADR | `PP-BODY-NNN` / `ADR-NNN` | `PP-BODY-001` / `ADR-001` |

`<FUNC>` codes: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access & security, `SYS` body cross-cutting.

### V-Model layer

Feature-local IDs follow the validator regexes: `REQ-([A-Z]+-)?[0-9]{3}`, `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]`, `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+`, `SYS-[0-9]{3}`, `STP`/`STS`, `ARCH-[0-9]{3}`, `ITP`/`ITS`, `MOD-[0-9]{3}`, `UTP`/`UTS`, `HAZ-[0-9]{3}`. Requirement category tags are `REQ-NF-NNN` (non-functional), `REQ-IF-NNN` (interface), and `REQ-CN-NNN` (constraint).

### ID rules

- IDs are **unique and immutable**. Never renumber; never reuse an ID from a deprecated record.
- Allocate new IDs **only from the owning page block** listed in playbook section 3.1 (for example, the access-and-security page owns `REQ-BODY-DOOR-011..030` and `SCN-BODY-DOOR-021..030`; the window-control page owns `REQ-BODY-WIN-001..010` and `SCN-BODY-WIN-001..005`).
- Do not invent requirement IDs outside the defined blocks. If a new block is needed, update the playbook first in the same PR.
- Use ASCII hyphens; do not use Unicode arrows in IDs or validator-parsed files.
- SWC-level IDs must align with the owning ECU folder (`ecus/<ecu>/`) and its `requirements-trace.md`; rows pending that alignment are marked `planned` in the [traceability matrix](traceability-matrix.md).

## Templates and how to add a requirement

1. **Check scope and owner block.** Confirm the owning function page or catalogue in playbook section 3.1, and choose the requirement type.
2. **Copy the record format** from [templates/requirement-template.md](../../templates/requirement-template.md). Keep all nine fields; allocate the next free ID in the block.
3. **Link the source and assign ASIL.** Reference the `StR-BODY-*` need, hazard, standard clause, or assumption. Assign QM or an ASIL from the HARA; do not guess.
4. **Add scenarios and verification.** Write at least one scenario per requirement using [templates/scenario-template.md](../../templates/scenario-template.md) and the [scenario conventions](../05-scenarios/scenario-conventions.md). Name the verification method and test means.
5. **Update every trace surface:** the owning function page, [traceability-matrix.md](traceability-matrix.md), SWC `requirements-trace.md` if allocated, and the related `specs/NNN-feature/` artifacts and matrix if the requirement belongs to a V-Model feature.
6. **Review and approve.** Reviewers check the quality criteria and bidirectional links. If a feature spec changed, run the validators and `build-matrix.ps1` and attach the results to the PR.

## Standards alignment

| Standard | Relevant scope | What it requires in this repository | Source (accessed 2026-12-25) |
|---|---|---|---|
| **ASPICE SWE.1** Software Requirements Analysis | Software requirements consistent with system requirements and system architecture; structured, prioritised, analysed, communicated; bidirectional traceability (SWE.1.BP5) | Handbook and feature requirements trace upward to system/stakeholder requirements and downward to verification | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf); [VDA QMC Automotive SPICE](https://vda-qmc.de/en/automotive-spice/) |
| **ASPICE SWE.2** Software Architectural Design | Static and dynamic software architecture consistent with software requirements; bidirectional traceability (SWE.2.BP4) | SWC allocation (`SWC-*`, `ARCH-NNN`) traces to requirements | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) |
| **ASPICE SWE.3** Software Detailed Design and Unit Construction | Detailed design and units consistent with architecture; traceability between detailed design, source code, and software requirements | `MOD-NNN` / unit design traces to `ARCH-NNN` and requirements | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) |
| **ASPICE SWE.4** Software Unit Verification | Verification measures per software unit, selected and recorded; bidirectional traceability between measures, units, and results | Unit test plans (`UTP-NNN-X`) and results trace to `MOD-NNN` | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) |
| **ASPICE SWE.5** Software Component Verification and Integration Verification | Verify components against architecture and integrated software against architecture/detailed design; traceability of measures and results | Integration test plans (`ITP-NNN-X`) and results trace to `ARCH-NNN` and interfaces | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) |
| **ASPICE SWE.6** Software Verification | Integrated software verified against software requirements; measures selected with pass/fail criteria; bidirectional traceability (SWE.6.BP4) | Acceptance test plans (`ATP-NNN-X`) and scenarios (`SCN-NNN-X#`) trace to `REQ-NNN`; test case selection includes positive and negative/fault-injection tests | [Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf); [UL - ASPICE SWE.6 Guide](https://www.ul.com/sis/resources/process-swe-6) |
| **ISO 26262-4:2018** Product development at the system level | Technical safety requirements, technical safety concept, system architectural design, item integration and testing, safety validation | System-level safety requirements and allocation to ECUs; validation evidence | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) |
| **ISO 26262-6:2018** Product development at the software level | Software safety requirements (Clause 6), software architectural design (Clause 7), unit design and implementation (Clause 8), integration and testing, verification | SWC safety requirements, hierarchical allocation to units (7.4.6), ASIL-appropriate verification methods | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) |
| **ISO 26262-8:2018** Supporting processes | Safety requirements management (Clause 6: hierarchical structure, traceability upward/downward/to verification); verification (Clause 9: methods, test case specification, evaluation) | Requirement records with source, ASIL inheritance/decomposition note, verification spec with preconditions, inputs, expected behaviour, pass/fail criteria | [ISO 26262-8:2018](https://www.iso.org/standard/68390.html); [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-8-2018.pdf) |
| **ISO/SAE 21434:2021** Road vehicles - Cybersecurity engineering | Concept and TARA (Clause 9: cybersecurity goals and requirements), product development (Clause 10: specifications, implementation, verification), cybersecurity validation (Clause 11) | Security requirements traceable from cybersecurity goals through TARA to verification; misuse/abuse scenarios included where relevant | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO/SAE 21434 preview](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) |
| **ISO/IEC/IEEE 29148:2018** Requirements engineering | Requirement characteristics, verification methods (inspection, analysis, demonstration, test), requirements traceability, RTM/VCRM | Nine-field records, verification method per requirement, traceability matrix | [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html); [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+IEEE+29148-2018.pdf) |

Clause summaries above are paraphrased from public previews and public summaries; consult the licensed standard text for normative wording.

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| ASPICE SWE.1-SWE.6 require bidirectional traceability between requirements, architecture, design, and verification measures/results | VDA QMC Automotive SPICE PAM v4.0; UL SWE.6 guide (accessed 2026-12-25) | Traceability alone does not prove consistency (PAM notes); reviews and analyses must confirm content consistency |
| ISO 26262-8 requires safety requirements to be traceable to the upper level, the lower level/design, and the verification specification | ISO 26262-8:2018, 6.4.3.2 (preview accessed 2026-12-25) | This matrix mirrors the three directions at handbook level |
| ISO 26262-6 allocates software safety requirements down to units; components take the highest allocated ASIL | ISO 26262-6:2018, 6.4 and 7.4.6 (preview accessed 2026-12-25) | SWC requirement rows must record their ASIL source |
| ISO/IEC/IEEE 29148 defines inspection, analysis, demonstration, and test as the four standard verification methods | ISO/IEC/IEEE 29148:2018, 6.5.2.2 (preview accessed 2026-12-25) | Verification method is attached when each requirement is created |
| ISO/SAE 21434 covers concept/TARA, product development, and vehicle-level cybersecurity validation | ISO/SAE 21434:2021 Clauses 9-11 (preview accessed 2026-12-25) | Security requirements and misuse scenarios are in scope of this section |

## References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (v1.0.0, 2026-12-25).
2. VDA QMC, [Automotive SPICE Process Assessment Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) - accessed 2026-12-25.
3. VDA QMC, [Automotive SPICE](https://vda-qmc.de/en/automotive-spice/) - accessed 2026-12-25.
4. UL Solutions, [Automotive SPICE SWE.6 Guide - Software Verification](https://www.ul.com/sis/resources/process-swe-6) - accessed 2026-12-25.
5. ISO, [ISO 26262-4:2018 Road vehicles - Functional safety - Part 4: Product development at the system level](https://www.iso.org/standard/68386.html) - accessed 2026-12-25.
6. ISO, [ISO 26262-6:2018 Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
7. ISO, [ISO 26262-8:2018 Road vehicles - Functional safety - Part 8: Supporting processes](https://www.iso.org/standard/68390.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-8-2018.pdf) - accessed 2026-12-25.
8. ISO/SAE International, [ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html); [preview PDF](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) - accessed 2026-12-25.
9. ISO/IEC/IEEE, [ISO/IEC/IEEE 29148:2018 Systems and software engineering - Life cycle processes - Requirements engineering](https://www.iso.org/standard/72089.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+IEEE+29148-2018.pdf) - accessed 2026-12-25.
10. AutoEngResearch, [Requirement template](../../templates/requirement-template.md) and [Scenario template](../../templates/scenario-template.md).
