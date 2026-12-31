# Requirements Engineering for Automotive Software

This page is the requirements-engineering companion to [book/04-requirements/README.md](../04-requirements/README.md). It focuses on the engineering rules needed by design work: requirement types, ID rules, ASIL allocation, Automotive SPICE SWE.1 and SWE.2 alignment, the ISO/IEC/IEEE 29148:2018 quality characteristics, worked good/bad body-domain examples, and verification methods. The requirements catalogue itself lives on the domain pages (start with [body requirements](../02-domains/body/04-requirements/README.md)) and the curated matrix in [traceability-matrix.md](../04-requirements/traceability-matrix.md).

## 1. Scope and source documents

- **Normative repository rules:** Spec Kit + V-Model Playbook sections 3, 4 and 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), Constitution Principle III (`../../.specify/memory/constitution.md`, local-only), [requirement template](../../templates/requirement-template.md).
- **Handbook layer:** requirement records and scenarios in `book/` and `ecus/` (nine-field record, IDs such as `REQ-BODY-DOOR-014`).
- **Feature layer:** `specs/NNN-feature/v-model/requirements.md` and its paired `acceptance-plan.md`, validated by `spec-kit-v-model` (IDs `REQ-001`, `REQ-NF-001`, `REQ-IF-001`, `REQ-CN-001`). See [v-model-and-spec-kit.md](v-model-and-spec-kit.md).

A requirement is a statement that translates or expresses a need and its associated constraints and conditions (ISO/IEC/IEEE 29148:2018, Clause 5.2.4). It states **what** must be achieved and how well, not how the software is structured; design decisions belong in `system-design.md`, `architecture-design.md` and `module-design.md` ([ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html), accessed 2026-12-25).

## 2. Requirement Layers, IDs and Records

### 2.1 Trace chain

```mermaid
flowchart LR
    STR["Stakeholder need<br/>StR-BODY-ACCESS-003"] --> HREQ["Handbook requirement<br/>REQ-BODY-DOOR-014"]
    HREQ --> SWREQ["SWC requirement<br/>REQ-ECU-SWC-NNN"]
    SWREQ --> FREQ["Feature requirement<br/>REQ-001, REQ-NF-001, REQ-IF-001, REQ-CN-001"]
    FREQ --> ATP["Acceptance test case and scenario<br/>ATP-001-A, SCN-001-A1"]
    FREQ --> SYS["System design element<br/>SYS-001"]
    SYS --> ARCH["Architecture element<br/>ARCH-001"]
    ARCH --> MOD["Module design<br/>MOD-001"]
    MOD --> UTP["Unit test procedure and scenario<br/>UTP-001-A, UTS-001-A1"]
```

The two layers use separate namespaces. Handbook IDs are allocated per domain/function owner; feature IDs are allocated per feature and per V-Model level. Record the source handbook ID in the feature requirement text or rationale rather than assuming equal numbers.

### 2.2 ID rules

**Handbook layer** (playbook section 3.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [notation and conventions](../00-front-matter/notation-and-conventions.md)):

| Entity | Pattern | Example |
|---|---|---|
| Stakeholder need | `StR-<DOMAIN>-<AREA>-NNN` | `StR-BODY-ACCESS-003` |
| System-level requirement | `REQ-<DOMAIN>-SYS-NNN` | `REQ-BODY-SYS-001` |
| Domain function requirement | `REQ-<DOMAIN>-<FUNC>-NNN` | `REQ-BODY-DOOR-014` |
| Domain function scenario | `SCN-<DOMAIN>-<FUNC>-NNN` | `SCN-BODY-EXT-012` |
| SWC requirement | `REQ-<ECU>-<SWC>-NNN` | `REQ-BCM-LIGHT-001` |
| SWC use case / scenario | `UC-<ECU>-<SWC>-NNN`, `SCN-<ECU>-<SWC>-NNN` | `UC-BCM-LIGHT-001`, `SCN-BCM-LIGHT-001` |
| Interface / signal | `IF-<ECU>-<SWC>-NNN` | `IF-BCM-LIGHT-001` |
| ECU / SWC | `ECU-<DOMAIN>-<CODE>`, `SWC-<ECU>-<NAME>` | `ECU-BODY-BCM`, `SWC-BCM-LIGHT` |
| Problem pattern / ADR | `PP-<DOMAIN>-NNN`, `ADR-NNN` | `PP-BODY-001`, `ADR-001` |

Body `<FUNC>` codes: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access and security, `SYS` body cross-cutting. Each owner writes only inside its allocated number block (for example the door-control page owns `REQ-BODY-DOOR-001..010`, the access-and-security page owns `REQ-BODY-DOOR-011..030` and `REQ-BODY-ACC-001..010`); the full block table is in the playbook section 3.1. Mandatory worked examples include `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` and `SCN-BODY-EXT-012`.

**Feature layer** (validator regexes; playbook section 3.2 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)):

| Category | Requirement | Acceptance test case | Scenario |
|---|---|---|---|
| Functional | `REQ-NNN` | `ATP-NNN-X` | `SCN-NNN-X#` |
| Non-functional | `REQ-NF-NNN` | `ATP-NF-NNN-X` | `SCN-NF-NNN-X#` |
| Interface | `REQ-IF-NNN` | `ATP-IF-NNN-X` | `SCN-IF-NNN-X#` |
| Constraint | `REQ-CN-NNN` | `ATP-CN-NNN-X` | `SCN-CN-NNN-X#` |

Regexes: `REQ-([A-Z]+-)?[0-9]{3}`, `ATP-([A-Z]+-)?[0-9]{3}-[A-Z]`, `SCN-([A-Z]+-)?[0-9]{3}-[A-Z][0-9]+`. The category infix is part of the base key, so `REQ-NF-001` pairs with `ATP-NF-001-A`, not `ATP-001-A`. Lower-level IDs (`SYS`, `STP`, `STS`, `ARCH`, `ITP`, `ITS`, `MOD`, `UTP`, `UTS`, `HAZ`) are numeric only.

**Universal ID rules**

- IDs are ASCII, hyphen-separated, unique and immutable. Never renumber or reuse an ID; gaps are acceptable.
- A modified requirement keeps its ID; downstream artifacts become suspect (`[SUSPECT - Parent ... modified]`).
- A removed requirement is marked, not deleted: `[DEPRECATED - Superseded by REQ-NNN]` or `[DEPRECATED - Withdrawn: reason]`. In the installed coverage scripts, however, the active-row filter matches only lines containing `| [DEPRECATED` (a table cell starting with the tag); the template's `[DEPRECATED ...]` placed at the start of the Description cell is not filtered. Run `validate-requirement-coverage.ps1` after deprecating and verify the reported total.
- Derive new IDs sequentially from the current maximum in the block/level, never from the count of active rows.

### 2.3 Handbook record format (nine fields)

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

| Field | Rule |
|---|---|
| `ID` | Pattern from section 2.2; unique; immutable |
| `Title` | Short noun phrase, no full stop |
| `Requirement` | One observable, testable behaviour; `shall` for mandatory, `should` for recommended; timing/condition quantified |
| `Rationale` | Why the requirement exists (need, safety goal, regulation, architecture decision) |
| `ASIL` | `QM`, `A`, `B`, `C` or `D` from hazard analysis; QM rationale where safety relevance could be assumed |
| `Source` | Stakeholder need ID, hazard ID, standard clause or `Assumption` |
| `Verification` | One or more verification methods (Inspection, Analysis, Demonstration, Test) plus concrete means (bench, SIL, HIL, vehicle, fault injection) |
| `Scenarios` | At least one scenario ID; `Task.md` calls this field "Linked Scenarios" - same meaning |
| `Status` | `Draft`, `In review`, `Approved`, `Deprecated`; `Approved` only after verification planning exists |

The walk-away locking record is the canonical worked example. Its 2 s threshold is marked *(illustrative)* in the body requirements catalogue until the owning page attaches a timing source; keep that marker wherever the value is quoted. Any production timing value needs an OEM requirement, a standard clause or a hazard-derived allocation.

### 2.4 Feature requirement row (`requirements.md`)

The V-Model template uses a five-column table per category: `| ID | Description | Priority | Rationale | Verification Method |`. The Description is read by the coverage/matrix scripts from column 2, so keep that shape; put lifecycle tags and ASIL/mechanism tags inline in the Description.

```markdown
| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-001 | The BCM SHALL lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed (illustrative timing; source REQ-BODY-DOOR-014) | P1 | Prevents accidental lock-in and theft | Test |
| REQ-NF-001 | [ASIL B] The BCM SHALL report lamp output status on CAN FD within 100 ms of a state change (illustrative timing) | P1 | Interface timing for exterior lighting (source REQ-BODY-EXT-011) | Test |
| REQ-CN-001 | The lighting SWC MUST use only the qualified platform runtime and MISRA-compliant C | P1 | Platform constraint | Inspection |
```

Status for canonical V-model artifacts is the first `**Status**:` line in the header block; set it to `Approved` once the artifact is a working baseline approved for review (playbook section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).

## 3. Requirement Types

All types below must be covered across a domain where relevant; the extension configuration enables functional, non-functional, interface and constraint categories. In the handbook layer types are not separate ID namespaces; a record's primary type comes from the template list in [templates/requirement-template.md](../../templates/requirement-template.md).

| Type | What it covers | Handbook ID slot | Feature `requirements.md` category | Body-domain example topics |
|---|---|---|---|---|
| Functional | Nominal behaviour and state transitions | `REQ-BODY-<FUNC>-NNN` | Functional `REQ-NNN` | Low beam on/off, central locking, seat memory recall |
| Performance / timing | Latency, reaction time, cycle time, capacity | same functional block | Non-functional `REQ-NF-NNN` | Lamp on latency, unlock response, CAN signal age |
| Safety | Safe state, fault reaction, degradation, fault detection, freedom from interference | functional block with ASIL, or `REQ-BODY-SYS-NNN` | Non-functional / functional with `[ASIL x]` and `[MECHANISM: ...]` tags | Window anti-pinch reversal, hazard-lamp failure behaviour |
| Security | Authentication, integrity, access control, tamper detection, logging, secure update | functional block or `REQ-BODY-SYS-NNN` | Non-functional `REQ-NF-NNN` | Protected diagnostics on gateway-reachable body ECUs, secure OTA |
| Diagnostics (DTC/UDS) | DTC set/heal, debounce, freeze frames, UDS services | functional block | Functional or non-functional `REQ-*` | Bulb/LED open-load DTC, routines (`0x31`), clear/read DTC (`0x14`, `0x19`) |
| Configuration / calibration | Variant coding, calibration parameters, thresholds | functional block or `REQ-BODY-SYS-NNN` | Constraint `REQ-CN-NNN` | Market-specific lamp behaviour, sensitivity thresholds |
| Interface | Signals, protocols, timeouts, validity, E2E protection | functional block | Interface `REQ-IF-NNN` | Light-switch signal on LIN, lamp-command E2E on CAN FD |
| Environmental / EMC / quality | Temperature, voltage range, vibration, EMC, ingress protection | `REQ-BODY-SYS-NNN` or functional block | Constraint `REQ-CN-NNN` | Operating voltage range, thermal derating of lamp drivers |

Classification matters for pairing: a `REQ-IF-001` needs `ATP-IF-001-*` and `SCN-IF-001-*`; `REQ-CN-001` needs `ATP-CN-001-*`. When a requirement mixes categories (for example a functional behaviour with a timing bound), choose the category matching its primary claim - or split it if each part needs its own verification.

## 4. ISO/IEC/IEEE 29148:2018 Quality Characteristics

ISO/IEC/IEEE 29148:2018 ("Systems and software engineering - Life cycle processes - Requirements engineering") defines individual requirement characteristics in Clause 5.2.5, characteristics of a set of requirements in Clause 5.2.6, and requirement language criteria in Clause 5.2.7 ([ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html), accessed 2026-12-25). The V-Model extension's requirements command states that it enforces eight quality criteria - Unambiguous, Testable, Atomic, Complete, Consistent, Traceable, Feasible, Necessary (compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only)); the table below follows the standard itself.

### 4.1 Individual requirement characteristics (Clause 5.2.5)

| Characteristic | Meaning (paraphrased from the standard) | Review question | Body-domain check |
|---|---|---|---|
| **Necessary** | Defines an essential capability, characteristic, constraint or quality factor; without it a deficiency would exist; still current | If removed, what need or constraint is unmet? | Trace to `StR-BODY-*`, hazard or regulation |
| **Appropriate** | Level of detail is appropriate to the entity level; avoids unnecessary design constraints unless they are genuine constraints | Is this a requirement for this level, or a design solution? | A BCM requirement should not prescribe an internal task period |
| **Unambiguous** | Stated simply so it can be interpreted in only one way | Could two engineers disagree on pass/fail? | Define "leaving the detection zone", "closed", valid key fob |
| **Complete** | Sufficiently describes the needed capability, characteristic, constraint or quality factor without other information | Are conditions, thresholds and exceptions all stated? | State supply range, fault response, timing bound |
| **Singular** | States a single capability, characteristic, constraint or quality factor (it may have multiple conditions) | Does it join two actions with "and"? | Split "turn on lamp, dim display and store DTC" |
| **Feasible** | Can be realized within system constraints with acceptable risk | Is it technically achievable within voltage, thermal and bus constraints? | No reversal time that physics or actuator dynamics cannot meet |
| **Verifiable** | Structured and worded so realization can be proven to the customer; measurability helps | Is there a finite, objective test, inspection, analysis or demonstration? | Each requirement links a scenario or verification method |
| **Correct** | Accurate representation of the need from which it was transformed | Does the source need actually say this? | Check source `REQ-BODY-*` / `StR-*` / hazard |
| **Conforming** | Conforms to the approved template and style for writing requirements | Does the record use the nine fields and `shall`/`should`? | Template conformance; ASCII IDs |

### 4.2 Set-level characteristics (Clause 5.2.6)

A set of requirements must be **Complete** (no To Be Defined/Specified/Resolved items), **Consistent** (no conflicts or overlaps, homogeneous units and terminology), **Feasible**, **Comprehensible**, and **Able to be validated** (satisfying the set leads to achieving the entity needs). Review the set, not only rows: duplicate requirements, contradictory lamp priorities between pages, or mixed units (ms vs s, degrees C vs K) are set-level defects.

### 4.3 Language criteria (Clause 5.2.7)

Avoid wording that makes a requirement hard to verify or open to multiple readings:

- superlatives ("best", "most") and subjective language ("user friendly", "comfortable", "responsive");
- vague pronouns ("it", "this", "that") without a clear referent;
- ambiguous adverbs and adjectives ("fast", "quickly", "significant", "minimal", "robust", "appropriate");
- ambiguous logic ("or", "and/or") when separate requirements are meant;
- open-ended lists ("including but not limited to", "as a minimum");
- comparative phrases ("better than", "higher quality") without a reference value;
- loopholes ("if possible", "as appropriate", "as applicable");
- totality terms ("all", "always", "never", "every") without a bounded scope;
- incomplete references (cite the standard and edition rather than "the standard").

Each assumption should be recorded in an attribute such as Rationale or a declared `Assumption` source.

## 5. ASIL Allocation (ISO 26262)

### 5.1 From HARA to ASIL

Automotive Safety Integrity Levels are assigned through the hazard analysis and risk assessment (HARA). ISO 26262-3:2018 Clause 6.4 classifies hazardous events by **Severity** (S0-S3), **Exposure** (E0-E4) and **Controllability** (C0-C3), and Table 4 derives **QM, ASIL A, ASIL B, ASIL C or ASIL D** (ASIL D is the highest integrity) ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). The overlay's "Part 3 section 7" label is an older/extension numbering; use Clause 6.4 for the 2018 edition.

- **S0, E0 and C0** mean no ASIL assignment; **QM** means quality management processes are sufficient for the identified risk (ISO 26262-3:2018, 6.4.3.4, 6.4.3.7, 6.4.3.9).
- A **safety goal** carries the ASIL and is refined into functional safety requirements (Part 3 Clause 7 functional safety concept), technical safety requirements (Part 4) and **software safety requirements** (ISO 26262-6 Clause 6) (compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only)).
- Software safety requirements are allocated hierarchically to components and units; each software component is developed to the highest ASIL of any requirement allocated to it unless freedom from interference or decomposition argues otherwise (ISO 26262-6 architectural design; see [book/04-requirements ASIL section](../04-requirements/README.md)).

### 5.2 Allocation and decomposition rules in this repository

| Rule | What to record | Where |
|---|---|---|
| ASIL comes from analysis, not the feature name | ASIL value plus source (`HAZ-NNN` or safety goal); if HARA is missing, state "to be confirmed by HARA" rather than guessing | Handbook `ASIL` field; feature `[ASIL x]` tag |
| Derived safety requirements | `[DERIVED]` tag and justification for requirements not traceable to an upper-level safety requirement; review by safety engineer | Feature requirement Description; overlay guidance |
| Safety mechanisms | Type tag `[MECHANISM: Detection]`, `[MECHANISM: Prevention]` or `[MECHANISM: Mitigation]`; mechanism and diagnostic coverage | Requirement Description; `hazard-analysis.md`; working concept |
| ASIL inheritance | Requirements derived from a safety goal inherit its ASIL unless decomposed | Requirement rationale and traceability |
| ASIL decomposition | Performed only with an independence argument (ISO 26262-9:2018 Clause 5); notation such as ASIL B(D) + ASIL B(D) for an ASIL D requirement is an example, not automatic | `architecture-design.md` Safety Integrity Decomposition section; hazard notes |
| Freedom from interference | Mixed-ASIL components need spatial, temporal and communication isolation evidence; otherwise treat shared resource as highest ASIL | `system-design.md` FFI table; architecture rationale |
| QM with rationale | QM record still needs quality verification and a short reason ("no safety goal affected") where relevance could be assumed | Handbook record or function page |

ASIL decomposition without demonstrated independence is a compliance defect, not a paper exercise. If independence cannot be argued, keep the higher ASIL.

## 6. ASPICE SWE.1 and SWE.2

Automotive SPICE PAM 4.0 (VDA QMC, 2023-11-29) defines SWE.1 Software Requirements Analysis and SWE.2 Software Architectural Design among the SWE processes SWE.1-SWE.6 ([Automotive SPICE PAM 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf), accessed 2026-12-25). The mapping below shows how repository artifacts support their outcomes; it is an interpretation, not an assessment.

### 6.1 SWE.1 Software Requirements Analysis

**Purpose:** establish a structured and analyzed set of software requirements consistent with the system requirements and the system architecture.

| SWE.1 outcome (PAM 4.0) | Repository evidence |
|---|---|
| 1. Software requirements are specified | `requirements.md` (`REQ`, `REQ-NF`, `REQ-IF`, `REQ-CN`); handbook records `REQ-BODY-*`, `REQ-<ECU>-<SWC>-NNN` |
| 2. Software requirements are structured and prioritized | Category tables and Priority column (P1/P2/P3); handbook grouping by type and function block |
| 3. Software requirements are analyzed for correctness and technical feasibility | Human review records, open questions, hazard/safety review, feasibility check in the checklist (section 9) |
| 4. Impact of software requirements on the operating environment is analyzed | Interface requirements (`REQ-IF-*`), resource/scheduling constraints, working-concept power/pin analysis |
| 5. Consistency and bidirectional traceability between software requirements and system requirements | `Source` field, source handbook IDs; feature `REQ` to `SYS` parent links; [traceability matrix](../04-requirements/traceability-matrix.md) and generated `traceability-matrix.md` |
| 6. Consistency and bidirectional traceability between software requirements and software architecture | `architecture-design.md` Interface/Logical Views; SWC architecture and requirement mapping on `ecus/` pages |
| 7. Requirements are agreed and communicated | PR review and approval; `Status`/`**Status**` transitions |

Verified base practices: SWE.1.BP1 Specify software requirements (the PAM notes characteristics from standards such as ISO/IEEE 29148, ISO 26262-8:2018 or the INCOSE guide); SWE.1.BP2 Structure software requirements; SWE.1.BP3 Analyze software requirements. Requirement text must be verifiable, unambiguous, free from design/implementation and not contradict other requirements.

### 6.2 SWE.2 Software Architectural Design

**Purpose:** establish an analyzed software architecture, comprising static and dynamic aspects, consistent with the software requirements.

| SWE.2 outcome (PAM 4.0) | Repository evidence |
|---|---|
| 1. Software architecture is designed including static and dynamic aspects | `architecture-design.md`: Logical View (static components and parents), Process View, Interface View, Data Flow View; `system-design.md`; `ecus/<ecu>/architecture.md`; state machines and sequence diagrams |
| 2. Software architecture is analyzed against defined criteria | Architecture review, FFI/Restricted Complexity analysis, hazard analysis, quality attributes recorded in rationale or ADRs |
| 3. Consistency and bidirectional traceability between software architecture and software requirements | `Parent Requirements` on `SYS` rows, `Parent System Components` on `ARCH` rows, `Parent Architecture Modules` on `MOD` entries; generated `traceability-matrix.md`; coverage validators |
| 4. Software architecture is agreed and communicated | PR review; ADRs for significant decisions (see [adr/](../../adr/README.md)) |

Verified base practices: SWE.2.BP1 Specify static aspects (external interfaces, a defined set of software components with interfaces and relationships; the HSI definition is a system-design aspect); SWE.2.BP2 Specify dynamic aspects (behaviour and interaction of components in different modes, concurrency such as interrupts, multi-threading and preemption). The V-Model extension's four architecture views (Logical, Process, Interface, Data Flow) and the SWC pages deliberately mirror this static/dynamic split.

### 6.3 Adjacent processes

SWE.3 Software Detailed Design and Unit Construction maps to `module-design.md` and the working concept; SWE.4 Software Unit Verification to `unit-test.md`; SWE.5 Software Component Verification and Integration Verification to `integration-test.md`; SWE.6 Software Verification to `system-test.md` and `acceptance-plan.md`. The detailed alignment is in [swc-design-method.md section 8](swc-design-method.md#8-aspice-traceability-and-iso-26262-work-products).

## 7. Verification Methods

**Verification** provides objective evidence that a system element fulfils its specified requirements ("building the product right"); **validation** provides evidence that the system satisfies stakeholder needs ("building the right product") (V-Model overview (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only); [SEBoK: System Verification](https://sebokwiki.org/wiki/System_Verification), accessed 2026-12-25). Verification methods are attached to a requirement when it is written, not after implementation (ISO/IEC/IEEE 29148 treats the verification method as a requirement attribute; the four-method taxonomy below is the verification guidance summarized in SEBoK and the INCOSE Systems Engineering Handbook for the ISO/IEC/IEEE 15288 verification process).

| Method | Definition (SEBoK / INCOSE summary) | Automotive application | Typical requirement types | Feature column value |
|---|---|---|---|---|
| **Inspection** | Visual or dimensional examination of an element against documentation; relies on observation or simple measurement, generally non-destructive | Document/code review, interface table and wiring inspection, configuration/coding inspection, label and connector checks | Constraint, configuration, interface table, documentation | `Inspection` |
| **Analysis** | Analytical evidence obtained without intervention on the submitted element: mathematical or probabilistic calculation, logical reasoning, modelling and simulation | Timing analysis, WCET estimation, FMEA/FTA/FMEDA, thermal and power budget, SIL simulation, fault-tree reasoning | Performance, safety, power, EMC, robustness | `Analysis` |
| **Demonstration** | Qualitative exhibition of correct operation against operational characteristics with minimal or no instrumentation; observations compared with expected responses | Vehicle walk-around showing lighting/locking behaviour; service tester demonstration; usability observation | Functional behaviours without quantitative precision | `Demonstration` |
| **Test** | Quantitative verification under controlled real or simulated conditions with instrumentation and pass/fail criteria | Bench test, SIL/HIL test, vehicle test, fault injection, environmental/EMC test, key-fob range test | Functional, performance, safety, diagnostics, interface, environmental | `Test` |

Notes:

- MiL, SiL, PiL and HiL are **test environments**, not verification methods; they execute tests or simulations that serve the method `Test` or `Analysis`. Record the method and the environment/means separately, for example `Verification: Test - HIL fault injection` or `Analysis - static WCET analysis`.
- ISO 26262-6:2018 provides ASIL-dependent method tables for software unit verification (Table 7 includes requirements-based test, interface test, fault injection test, resource usage evaluation, back-to-back comparison, control/data flow analysis and static code analysis), integration verification (Table 10), test-case derivation for integration (Table 11: analysis of requirements, equivalence classes, boundary values, error guessing) and structural coverage at the architectural level (Table 12: function and call coverage) ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).
- The extension's requirements template uses the four values `Test`, `Inspection`, `Analysis`, `Demonstration`; the acceptance plan then requires at least one `ATP` and `SCN` per `REQ`. A requirement whose verification method is `Test` without any scenario is incomplete.
- Safety and security claims need higher-rigor combinations: review, analysis, fault injection and target testing according to ASIL, with independence of verification personnel where required.

## 8. Good and Bad Examples (Body Domain)

All numeric thresholds below are illustrative placeholders unless a source is named; the point is the wording pattern. Replace `[T]`, `[T_max]`, `[V_min]` and similar placeholders with sourced values or mark them *(illustrative)*.

| Criterion violated | Weak requirement | Why it fails | Better requirement | Verification |
|---|---|---|---|---|
| Unambiguous, Verifiable | "The BCM shall lock the doors quickly after the driver walks away." | "Quickly" and "walks away" are subjective; no measurable condition or zone | "The BCM shall lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed (walk-away locking; illustrative timing, source `REQ-BODY-DOOR-014`)." | Test - key-fob walk-away bench/vehicle test, HIL timer |
| Singular | "The BCM shall activate the low beam, dim the interior display and store a DTC when the light sensor fails." | Three behaviours (lamp fallback, display behaviour, diagnostic storage) with different owners/verifications | Split: (1) "The BCM shall request low beam within [T] ms when the light switch is AUTO and the light sensor reports an invalid signal." (2) "The BCM shall store DTC [example] when the light sensor signal is invalid for [N] consecutive cycles." (Each with its own ID and test.) | Test - fault injection, DTC read with `0x19` |
| Appropriate (design-free) | "The lighting SWC shall run every 10 ms and use a five-state machine to switch the DRL off." | Prescribes implementation (period, state machine) instead of the needed behaviour | "The BCM shall switch the DRL off and the low beam on within [T] ms after the light switch changes from AUTO/DRL to LOW." | Test - HIL timing measurement |
| Complete | "The seat heating shall be safe." | No observable behaviour, no fault condition, no reaction, no threshold | "The seat heating SWC shall switch off the seat heater output within [T] ms when the seat temperature sensor reports a value above [T_max] or an open-circuit fault, set DTC [example], and keep the output off until a valid request is received after the fault heals (safety-related; ASIL per HARA)." | Test - NTC open-circuit and over-temperature fault injection; Analysis - thermal check |
| Necessary | "The wiper system shall have an intermittent setting." when the same capability is already required by another record for the same variant | Duplicate capability inflates the set, can diverge, and has no unique source | Keep one requirement with a clear source (`StR-BODY-WIP-...`) and rationale; delete the duplicate before approval or mark it `[DEPRECATED - Superseded by ...]` | Inspection - requirement review and trace to `StR-*` |
| Feasible, Correct | "The power window shall reverse within 10 ms at any supply voltage from 0 to 16 V." | 0 V is outside any operating range and a 10 ms reversal ignores actuator and relay dynamics; infeasible as stated | "While the ignition is in RUN and supply is within [V_min] to [V_max], the power window shall reverse direction within [T_rev] ms when an anti-pinch obstacle force exceeds [F_max] N (thresholds from OEM requirement or HARA); outside the supply range, the window shall be disabled or behave as specified in the low-voltage requirement." | Test - force gauge, supply sweep, HIL fault injection; Analysis - timing budget |
| Correct (ASIL is a classification, not a behaviour) | "The hazard lamp function shall be ASIL D." | ASIL is an integrity classification derived from HARA and recorded as an attribute, not a testable behaviour | Record ASIL as an attribute: the hazard-lamp safety requirements carry `[ASIL D]` from the safety goal / `HAZ-...`, and the behaviour is stated testably, e.g. "The BCM shall command both hazard lamps on within [T] ms after a valid hazard request or crash signal, and shall keep a safe fallback [describe] on lamp failure." | Test - fault injection, timing measurement; Analysis - safety analysis; trace ASIL to the hazard analysis |
| Unambiguous, Verifiable (interface) | "The BCM shall communicate over CAN." | No signal, protocol, period, protection or failure behaviour | "The BCM shall transmit exterior lamp status on CAN FD every 20 ms (illustrative) with alive counter and CRC; the receiver shall treat three consecutive missed frames as invalid and fall back to [safe state]." | Test - interface contract test, network fault injection |
| Scenario vs requirement | "When the driver presses unlock, the doors unlock." | Describes one scenario flow, not the condition set, constraints or fault behaviour | "The BCM shall unlock all doors within [T] ms after a valid unlock request from the driver door switch or RF receiver, when the vehicle speed is [0/valid] and supply is in range; if an actuator feedback fault is detected, [reaction]." | Test - normal and fault scenarios on bench/HIL, vehicle test |
| Complete, Conforming | "Lamp failure detected and reported, see attached spreadsheet." | Missing DTC definition, detection time, enabling conditions, healing, and no template fields | "The BCM shall detect an open circuit on each exterior lamp output within [T] ms of activation, store DTC [example, J2012-aligned] with enabling condition [supply range], and heal only after [N] fault-free cycles (illustrative)." | Test - open-load fault injection, `0x19` read, heal cycle test |

Practical review habit: for every requirement, ask what a test would measure, under which conditions, and where the threshold came from. If any of the three cannot be answered, the requirement is not ready for `Approved`.

## 9. Requirement Review Checklist

- [ ] ID matches the layer pattern, is unique, ASCII and hyphenated; nothing was renumbered or reused.
- [ ] The record has all nine handbook fields, or the V-model row has ID, Description, Priority, Rationale and Verification Method.
- [ ] The Description states one capability/quality/constraint per requirement and uses `SHALL`/`MUST`/`SHOULD` consistently.
- [ ] Necessary: source need (`StR-*`), hazard, regulation or architecture decision is named; QM rationale is given if relevance could be assumed.
- [ ] Appropriate: no unnecessary design or implementation prescription; if an implementation constraint is intentional, it is tagged as a constraint (`REQ-CN-*`) and justified.
- [ ] Unambiguous: all terms, modes, zones and thresholds are defined; no vague words or loopholes.
- [ ] Complete: preconditions, supply/mode conditions, timing, fault behaviour and exceptions are stated; no TBD/TODO remains.
- [ ] Feasible: thresholds are achievable within architecture, actuator and budget constraints.
- [ ] Verifiable: verification method (Inspection, Analysis, Demonstration, Test) and means are stated, and at least one test case/scenario is paired.
- [ ] Correct: the wording faithfully represents the source need and hazard analysis.
- [ ] ASIL is taken from analysis, not guessed; safety mechanisms are tagged and traceable to a hazard/requirement.
- [ ] Categories and pairing keys are consistent (`REQ-IF-004` pairs with `ATP-IF-004-A`, not `ATP-004-A`).
- [ ] No duplicate or contradictory requirements exist in the set; units are homogeneous.
- [ ] Status is valid; V-model canonical artifacts carry `**Status**: Approved` as the first `**Status**:` line only when the baseline is ready for review.

## 10. Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| ISO/IEC/IEEE 29148:2018 Clause 5.2.5 lists nine individual requirement characteristics: Necessary, Appropriate, Unambiguous, Complete, Singular, Feasible, Verifiable, Correct, Conforming | [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) (accessed 2026-12-25) | Clause 5.2.6 adds set-level characteristics; Clause 5.2.7 lists language criteria. The extension's "8 criteria" list is similar but not identical wording. |
| ASIL is determined from Severity x Exposure x Controllability per ISO 26262-3:2018 Clause 6.4 and Table 4; ASIL decomposition is governed by ISO 26262-9:2018 Clause 5 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25) | ISO pages note editions under revision (DIS drafts); the extension overlay's "Part 3 section 7" HARA label does not match the 2018 clause numbering. |
| Automotive SPICE 4.0 SWE.1 is Software Requirements Analysis and SWE.2 is Software Architectural Design, with the outcomes and base practices quoted | [VDA QMC Automotive SPICE PAM 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) (2023-11-29, accessed 2026-12-25) | This page paraphrases the PAM; an assessment requires an accredited assessor and evidence of competence/process performance. |
| The four verification methods Inspection, Analysis, Demonstration and Test are the taxonomy used by the repository templates | [requirement template](../../templates/requirement-template.md); v-model-config.yml (`../../.specify/extensions/v-model/v-model-config.yml`, local-only); [SEBoK: System Verification](https://sebokwiki.org/wiki/System_Verification) (accessed 2026-12-25) | SEBoK describes these techniques in verification guidance linked to ISO/IEC/IEEE 15288 and IEEE 1012; ISO 29148 treats verification method as a requirement attribute. Confirm terminology in the project's tailor plan. |
| ISO 26262-6:2018 defines ASIL-dependent verification methods, including requirements-based and interface tests, fault injection, resource usage evaluation and structural coverage | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25) | Method selection by ASIL is in Tables 7, 10, 11 and 12 of Part 6; the overlay summarises but does not replace them. |
| The repository's canonical walk-away locking requirement uses a 2 s lock time | playbook section 4 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [body requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md) | The value is an illustrative worked-example threshold until an owning page attaches a timing source. |

## 11. References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), sections 3, 4, 8 - accessed 2026-12-25.
2. AutoEngResearch, [Requirements Engineering (book/04-requirements)](../04-requirements/README.md) and [Requirements Traceability Matrix](../04-requirements/traceability-matrix.md) - accessed 2026-12-25.
3. AutoEngResearch, [Requirement template](../../templates/requirement-template.md), [Scenario template](../../templates/scenario-template.md), [Notation and conventions](../00-front-matter/notation-and-conventions.md) - accessed 2026-12-25.
4. AutoEngResearch, V-Model overview (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only), compliance guide (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only), requirements template (V-Model) (`../../.specify/extensions/v-model/templates/requirements-template.md`, local-only), ISO 26262 requirements overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/requirements.md`, local-only) - accessed 2026-12-25.
5. ISO, [ISO/IEC/IEEE 29148:2018 - Systems and software engineering - Life cycle processes - Requirements engineering](https://www.iso.org/standard/72089.html) - accessed 2026-12-25.
6. ISO, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25.
7. VDA QMC, [Automotive SPICE Process Assessment / Reference Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf), 2023-11-29 - accessed 2026-12-25.
8. SEBoK, [System Verification](https://sebokwiki.org/wiki/System_Verification) - accessed 2026-12-25.
9. leocamello, [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) and GitHub, [spec-kit](https://github.com/github/spec-kit) - accessed 2026-12-25.
