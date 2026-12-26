<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-FUN-007, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004, SYS-HV-001, SYS-HV-002, ARCH-HV-001, ARCH-HV-002, MOD-HV-001, MOD-HV-002, MOD-HV-003, MOD-HV-004, MOD-HV-005, MOD-HV-006, HAZ-HV-01, HAZ-HV-14 -->

# V-Model Implementation Plan: HV Battery Thermal-Runaway Detection, Isolation and Controlled Propulsion Derate

**Branch**: `research/domain-ecu-vmodel-deep-research` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code reference; local-only tooling is not linked)  
**Companion artifacts**: [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

---

## 1. Summary and Technical Context

This plan realises `UC-HV-01`..`UC-HV-16` across `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-PT-VCU`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-COOLP`, `ECU-EN-TSUP`, `ECU-CH-BBW`, `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-SY-EDR`, `ECU-NW-DIAG` and `ECU-IF-IC`, using the canonical [153-ID catalogue](../../../../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) and the [deep research protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).

- **Language / platform**: C99, MISRA C:2012 and CERT C oriented, AUTOSAR Classic Platform on ASIL-D edge ECUs, Adaptive AUTOSAR services on `HPC-CENTRAL` for orchestration and warning coordination *(assumption)*.
- **Safety**: ISO 26262:2018 ASIL-D item *(illustrative pending OEM HARA)*; FTTI <= 20 ms *(illustrative)*; decomposition `ASIL B(D) + ASIL B(D)` between `ECU-PT-BMS` and `ECU-SY-SAFE` + `ECU-PT-HV-JB` per ISO 26262-9:2018 Table 1 with DFA independence evidence. Complementary electrical/thermal safety per ISO 6469-3:2021 and UN R100 05 series (5-minute egress warning, 100 Ω/V DC / 500 Ω/V AC isolation) [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26.
- **Security**: ISO/SAE 21434 TARA, UN R155 CSMS, SecOC/E2E on safety CAN FD, MACsec on safety-relevant SOME/IP, UDS `0x29` PKI Authentication with `0x27` coexistence, and TLS 1.3 mutual X.509 for ISO 15118-20 EVCC charging abort [ISO 15118-20 text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26.
- **Project type**: Regulated automotive specification and V-Model package; no executable source baseline exists in this repository. Planned source/test trees are plain-code targets `src/hv_bms/`, `src/hv_jb/`, `src/hv_tsup/`, `src/hv_bbw/`, `src/hv_dcm/`, `tests/unit/`, `tests/integration/`, `tests/system/`, `tests/acceptance/`.
- **Storage**: CRC-protected variant calibration in NvM, Dem/DTC freeze-frame memory, tamper-evident `ECU-SY-EDR` event record *(sizes illustrative)*.
- **Testing**: SIL unit tests, bus/HIL integration tests, full-vehicle HIL system tests and UN R100 Annex 9K type-approval evidence review.

---

## 2. Work Products by V-Model Level

### 2.1 SYS.1 — Vehicle / Item Definition and Safety Goals

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `SYS-HV-001` | Item definition: HV traction battery thermal-runaway detection, isolation, derate and warning; operating states and ODD *(assumption)* | `REQ-HV-FUN-001`..`003`, `REQ-HV-CFG-003`, `UC-HV-01`..`03`, `UC-HV-15` | `ATP-HV-FUN-001`..`003`, `ATP-HV-CFG-003`, `STP-HV-001` | **Status**: Approved |
| `SYS-HV-002` | Safety Goals SG1–SG4: prevent uncontrolled HV energy release, ensure egress warning, preserve braking, maintain isolation; functional safety concept with independent G4 channel | `REQ-HV-SAF-001`, `REQ-HV-SAF-004`, `REQ-HV-SAF-005`, `REQ-HV-PERF-003`, `HAZ-HV-01`, `HAZ-HV-05`, `HAZ-HV-06`, `HAZ-HV-07` | `ATP-HV-SAF-001`, `ATP-HV-SAF-004`, `ATP-HV-SAF-005`, `ATP-HV-PERF-003`, `STP-HV-002` | **Status**: Approved |

### 2.2 SYS.2 — System Architectural Design and TSR Allocation

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `SYS-HV-003` | Allocation of detection, derate, cooling, contactor, warning and diagnostic functions to canonical ECU/ZCU/HPC IDs; G1/G2/G3/G4 placement and signal/power matrix | `REQ-HV-FUN-004`..`007`, `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, `REQ-HV-SAF-006`, `REQ-HV-IF-001`..`004`, `HAZ-HV-02`..`04`, `HAZ-HV-08`, `HAZ-HV-12` | `ATP-HV-SAF-002`, `ATP-HV-SAF-003`, `ATP-HV-SAF-006`, `STP-HV-003` | **Status**: Approved |
| `SYS-HV-004` | Timing and FTTI budget across `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` and `ECU-CH-BBW` *(illustrative budget)* | `REQ-HV-PERF-001`, `REQ-HV-PERF-002`, `REQ-HV-PERF-004`, `REQ-HV-PERF-005` | `ATP-HV-PERF-001`, `ATP-HV-PERF-002`, `ATP-HV-PERF-004`, `STP-HV-004` | **Status**: Approved |
| `SYS-HV-005` | TARA and cybersecurity concept: CAN FD SecOC/E2E, Ethernet MACsec, `0x29`/`0x27` diagnostic boundary, TLS 1.3 EVCC abort, EDR evidence | `REQ-HV-SEC-001`..`004`, `HAZ-HV-11`, `HAZ-HV-12` | `ATP-HV-SEC-001`..`004`, `STP-HV-005` | **Status**: Approved |

### 2.3 HWE — Hardware Requirements and Architecture

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `ARCH-HV-HW-001` | Independent `ECU-SY-SAFE` power/clock, hard-wired contactor cut and dual-inverted enable/disable interface to `ECU-PT-HV-JB` and `ECU-PT-MCU` | `REQ-HV-SAF-003`, `REQ-HV-IF-003`, `REQ-HV-FUN-007`, `HAZ-HV-03`, `HAZ-HV-08` | `ATP-HV-SAF-003`, `ATP-HV-IF-003`, `STP-HV-HWE-001` | **Status**: Approved |
| `ARCH-HV-HW-002` | Cell-monitor daisy-chain analog front end, isolation measurement circuit, HVIL loop, precharge and active discharge path | `REQ-HV-IF-002`, `REQ-HV-IF-003`, `REQ-HV-ENV-002`, `HAZ-HV-01`, `HAZ-HV-07`, `HAZ-HV-14` | `ATP-HV-IF-002`, `ATP-HV-ENV-002`, `STP-HV-HWE-002` | **Status**: Approved |
| `ARCH-HV-HW-003` | 12 V critical-rail architecture: `ECU-EN-DCDC`, zonal eFuse selective shedding, ISO 16750-2 code A 6–16 V, 18 V / 60 min and load dump robustness | `REQ-HV-ENV-001`, `REQ-HV-ENV-004`, `HAZ-HV-10` | `ATP-HV-ENV-001`, `ATP-HV-ENV-004`, `STP-HV-HWE-003` | **Status**: Approved |

### 2.4 SWE.1 — Software Requirements

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `ARCH-HV-SW-001` | Software safety requirements (SSR): CRC, E2E/SecOC, timeout, plausibility, two-channel corroboration, contactor feedback agreement and safe-default substitution | `REQ-HV-FUN-001`..`003`, `REQ-HV-IF-001`..`003`, `REQ-HV-SAF-002`, `HAZ-HV-01`, `HAZ-HV-02`, `HAZ-HV-14` | `ATP-HV-IF-001`, `ATP-HV-IF-002`, `STP-HV-SWE1-001` | **Status**: Approved |
| `ARCH-HV-SW-002` | Diagnostic and configuration software requirements: `0x29`/`0x27` role matrix, Dem freeze-frame, FiM inhibition, CRC-checked variant load | `REQ-HV-DIA-001`..`005`, `REQ-HV-CFG-001`..`003`, `REQ-HV-SEC-002`, `REQ-HV-SEC-004` | `ATP-HV-DIA-001`..`005`, `ATP-HV-CFG-001`..`003`, `STP-HV-SWE1-002` | **Status**: Approved |

### 2.5 SWE.2 — Software Architectural Design

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `ARCH-HV-001` | AUTOSAR Classic SWC partitioning (`SWC-HV-PRECURSOR`, `SWC-HV-DERATE`, `SWC-HV-CONTACTOR-SEQ`, `SWC-HV-THM-ARB`, `SWC-HV-BRAKE-FILL`, `SWC-HV-DIAG-AUTH`) over RTE/VFB with BSW Com/E2E/SecOC/Dcm/Dem/FiM/NvM/WdgM | `REQ-HV-FUN-004`..`007`, `REQ-HV-IF-004`, `REQ-HV-IF-005`, `REQ-HV-DIA-003` | `ATP-HV-FUN-004`, `ATP-HV-DIA-003`, `ITP-HV-001` | **Status**: Approved |
| `ARCH-HV-002` | Classic-to-Adaptive boundary at `HPC-CENTRAL` / `ZCU-*`: SOME/IP thermal arbitration, warning orchestration and DoIP routing; local ASIL-D control never delegated to Adaptive | `REQ-HV-SAF-006`, `REQ-HV-SEC-001`, `REQ-HV-SEC-003`, `REQ-HV-IF-004` | `ATP-HV-SAF-006`, `ATP-HV-SEC-001`, `ITP-HV-002` | **Status**: Approved |

### 2.6 SWE.3 — Module Design and SWE.4 — Code-Level Design

| ID | Work product | Implements | Verification pair | Status |
|---|---|---|---|---|
| `MOD-HV-001` | `HvPrecursor_Evaluate` module contract and 2 ms runnable *(illustrative)* in `SWC-HV-PRECURSOR` | `REQ-HV-FUN-001`..`003`, `REQ-HV-IF-002`, `REQ-HV-CFG-003` | `ATP-HV-FUN-001`..`003`, `UTP-HV-001-A`, `UTP-HV-001-B` | **Status**: Approved |
| `MOD-HV-002` | `HvDerate_Step` module contract and monotonic ceiling logic in `SWC-HV-DERATE` | `REQ-HV-FUN-004`, `REQ-HV-FUN-005`, `REQ-HV-PERF-001` | `ATP-HV-FUN-004`, `ATP-HV-PERF-001`, `UTP-HV-002-A`, `UTP-HV-002-B` | **Status**: Approved |
| `MOD-HV-003` | `HvContactor_Sequence` module contract and dual-inverted activation guard in `SWC-HV-CONTACTOR-SEQ` | `REQ-HV-FUN-007`, `REQ-HV-PERF-002`, `REQ-HV-PERF-004`, `REQ-HV-IF-003`, `REQ-HV-SAF-003` | `ATP-HV-FUN-007`, `ATP-HV-PERF-002`, `ATP-HV-PERF-004`, `UTP-HV-003-A`, `UTP-HV-003-B`, `UTP-HV-003-C` | **Status**: Approved |
| `MOD-HV-004` | `HvThermal_Arbitrate` module contract including battery-loop priority and PTC shed | `REQ-HV-FUN-006`, `REQ-HV-ENV-003`, `REQ-HV-CFG-001`, `REQ-HV-CFG-002` | `ATP-HV-FUN-006`, `ATP-HV-ENV-003`, `UTP-HV-004-A`, `UTP-HV-004-B` | **Status**: Approved |
| `MOD-HV-005` | `HvBrakeFill_Run` module contract for friction-fill compensation on regen inhibition | `REQ-HV-FUN-005`, `REQ-HV-SAF-004` | `ATP-HV-SAF-004`, `UTP-HV-005-A` | **Status**: Approved |
| `MOD-HV-006` | `HvDiagAuth_Dispatch` module contract for `0x29`/`0x27` coexistence, Dem/FiM and EDR lockout release | `REQ-HV-SEC-002`, `REQ-HV-SEC-004`, `REQ-HV-DIA-001`..`005` | `ATP-HV-SEC-002`, `ATP-HV-DIA-003`, `ATP-HV-DIA-005`, `UTP-HV-006-A`, `UTP-HV-006-B` | **Status**: Approved |

---

## 3. Verification Matrix (Paired V-Model Test Plans)

| Level | Test ID | Scope | Covers REQ / HAZ | Method | Status |
|---|---|---|---|---|---|
| Acceptance | `ATP-HV-FUN-001`..`007` | Use-case acceptance across 16 `UC-HV-*` | `REQ-HV-FUN-001`..`007`, `HAZ-HV-01`..`05`, `HAZ-HV-09`, `HAZ-HV-12` | HIL + vehicle + EVCC/SECC | **Status**: Approved |
| Acceptance | `ATP-HV-PERF-001`..`005` | FTTI, hard-wire cut, 5-min egress, discharge guard, UDS P2 timing | `REQ-HV-PERF-001`..`005`, `HAZ-HV-02`, `HAZ-HV-06` | Timestamped HIL + UN R100 evidence | **Status**: Approved |
| Acceptance | `ATP-HV-SAF-001`..`006` | Safety goals, decomposition, independence, brake fill, warning, fallback | `REQ-HV-SAF-001`..`006`, `HAZ-HV-01`..`08` | HARA/FTA/DFA + HIL | **Status**: Approved |
| Acceptance | `ATP-HV-SEC-001`..`004` | SecOC/MACsec, `0x29`/`0x27`, TLS 1.3 abort, lockout protection | `REQ-HV-SEC-001`..`004`, `HAZ-HV-11`, `HAZ-HV-12` | Fuzzing, UDS auth matrix, pen-test | **Status**: Approved |
| Acceptance | `ATP-HV-DIA-001`..`005` | UDS services, freeze-frame, FiM, DID/RID, EDR reset | `REQ-HV-DIA-001`..`005` | UDS conformance + HIL | **Status**: Approved |
| Acceptance | `ATP-HV-CFG-001`..`003` | Variant map, CRC fault, warning-parameter traceability | `REQ-HV-CFG-001`..`003`, `HAZ-HV-13` | Variant matrix + audit | **Status**: Approved |
| Acceptance | `ATP-HV-IF-001`..`005` | Byte order, E2E/SecOC, CMU plausibility, HVIL/welded, zone routing, timebase | `REQ-HV-IF-001`..`005`, `HAZ-HV-01`, `HAZ-HV-04` | Interface conformance + fault injection | **Status**: Approved |
| Acceptance | `ATP-HV-ENV-001`..`004` | ISO 16750-2, UN R10, coolant flow, 12 V critical rail | `REQ-HV-ENV-001`..`004`, `HAZ-HV-09`, `HAZ-HV-10`, `HAZ-HV-14` | Lab + thermal chamber + HIL | **Status**: Approved |
| System | `STP-HV-001`..`005`, `STP-HV-HWE-001`..`003`, `STP-HV-SWE1-001`..`002` | Vehicle-level function, safety goals, allocation, timing, TARA, hardware and SSR | `SYS-HV-001`..`005`, `ARCH-HV-HW-001`..`003`, `ARCH-HV-SW-001`..`002` | Full-vehicle HIL, EMC lab, isolation bench, power-cut | **Status**: Approved |
| Integration | `ITP-HV-001`..`006` | RTE wiring, Classic/Adaptive boundary, Dem/FiM, SecOC/MACsec, zone fallback, HV gate-off and discharge sequencing, UDS gateway | `ARCH-HV-001`, `ARCH-HV-002`, `MOD-HV-001`..`006` | SIL bus integration + restbus HIL + HV bench | **Status**: Approved |
| Unit | `UTP-HV-001-A`..`006-B` | Per-module logic, boundary, MC/DC, fault injection, static analysis | `MOD-HV-001`..`006` | Host-compiled SIL unit tests | **Status**: Approved |

---

## 4. Responsibilities

| Role | Owns | Gate authority |
|---|---|---|
| Vehicle function owner | `UC-HV-*` acceptance, driver-warning policy, UN R100 6.15.1.1 documentation | SYS.1 |
| Functional safety manager | HARA, FTA/DFA, ASIL decomposition evidence, FTTI budget, safety case | SYS.1 / SYS.2 |
| HV hardware owner | `ECU-PT-HV-JB`, `ECU-SY-SAFE` hard-wire cut, isolation/HVIL, precharge/discharge, ISO 16750-2 / UN R10 | HWE |
| BMS software owner | `SWC-HV-PRECURSOR`, `SWC-HV-DERATE`, cell-monitor plausibility, calibration CRC | SWE.1–SWE.4 |
| Thermal and braking owners | `SWC-HV-THM-ARB`, `SWC-HV-BRAKE-FILL`, `ECU-EN-CTHERM` shed, friction-fill contract | SWE.2 / SWE.3 |
| Diagnostics and security owner | `SWC-HV-DIAG-AUTH`, `0x29`/`0x27` role matrix, Dem/FiM, EDR, SecOC/MACsec, EVCC TLS abort | SWE.1–SWE.4 |
| Verification owner | `STP-*`, `ITP-*`, `UTP-*`, `ATP-*` execution and calibration closure | All exit gates |

---

## 5. Entry / Exit Gates

| Phase | Entry gate | Exit gate |
|---|---|---|
| SYS.1 | Canonical 153-ID baseline, variant matrix, OEM HARA draft | Safety goals, warning-trigger parameters documented per UN R100 6.15.1.1, `ATP-HV-*` agreed, **Status**: Approved |
| SYS.2 | Approved safety goals and placement gates G1–G5 | TSR allocation, FTTI budget, DFA plan, TARA complete; no G1 safety loop dependent on `HPC-CENTRAL` |
| HWE | Approved TSR and HV topology class *(illustrative 400 V vs 800 V open)* | Independent supervisor supply/clock verified, ISO 6469-3 de-energization and ISO 16750-2 / UN R10 lab plan signed |
| SWE.1 | Approved system architecture | SSR bidirectional trace to `REQ-HV-*`, diagnostic security policy fixed |
| SWE.2 | Approved SSR and BSW configuration | SWC interface contract, RTE/VFB and FFI partitioning reviewed, `ITP-HV-*` pass |
| SWE.3 | Approved SWC architecture | State machines, module contracts and fail-safe logic reviewed, `UTP-HV-*` pass |
| SWE.4 | Approved module contracts | MISRA C / CERT C static analysis clean, MC/DC and fault-injection coverage, linker map shows no dynamic allocation |
| Acceptance | All lower gates closed | All `ATP-HV-*` pass, UN R100 Annex 9K or 6.15.4 evidence, calibration ledger items closed or formally waived |

---

## 6. Constitution Check (spec-kit-v-model v0.7.2)

| Principle | Gate result | Evidence |
|---|---|---|
| Evidence before assertion | PASS | Normative clauses cited with URLs accessed 2026-12-26; unsourced numbers marked *(illustrative)* or *(assumption)* |
| Safety and security by design | PASS | ASIL-D independent channel, ISO 6469-3 / UN R100 electrical and thermal controls, `0x29` preferred over `0x27`, EDR evidence |
| Traceability and V-Model pairing | PASS | Every `REQ-HV-*` maps to `ATP-HV-*` and forward to `SYS-*`, `ARCH-*`, `MOD-*`, `STP-*`, `ITP-*`, `UTP-*` in [traceability-matrix.md](./traceability-matrix.md) |
| Domain-first, ECU-aware decomposition | PASS | Derived from [D1](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md), [D6](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md), [D7](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md), [D8](../../../../book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) and [153-ID catalogue](../../../../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) |
| GitHub-renderable diagrams | PASS | Flowchart, sequenceDiagram and stateDiagram-v2 only, with quoted ASCII labels |
| Small steps, reviewable contributions | PASS | Only files inside `book/01d-domain-ecu-vmodel/specs/101-hv-battery-thermal-safety/` authored; no commit, push or merge |

**GATE: PASS**

---

## Reality Cross-Check

| Plan claim | Primary evidence (accessed 2026-12-26) | Verdict / open calibration |
|---|---|---|
| ASIL-D decomposition `ASIL B(D) + ASIL B(D)` is permissible | ISO 26262-9:2018 clause 5.4.9 Table 1 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) | Permitted *(illustrative)*; DFA per 5.4.3 and hardware metrics at parent ASIL D per 5.4.5 required |
| ISO 26262 alone does not cover shock, fire and smoke | ISO 26262-3:2018 scope [package](https://www.iso.org/publication/PUB200262.html) | Confirmed; ISO 6469-3:2021 and UN R100 05 series added as complementary controls |
| 5-minute warning margin and 100 Ω/V DC / 500 Ω/V AC isolation | UN R100 05 series 5.1.3.1, 6.15.1, 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng); ISO 6469-3:2021 6.3.2.1 [ISO](https://www.iso.org/standard/81746.html) | Normative; precursor sensor thresholds and FTTI remain OEM calibration |
| `0x29` preferred and coexisting with `0x27`, Dem drives FiM | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`; Dem `SWS_Dem_00029` [Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Confirmed; `0x27` is legacy symmetric seed-key, `0x29` is PKI role-based |
| Charging abort requires TLS 1.3 EVCC mutual X.509 | ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf); CharIN TLS guide [PDF](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) | Confirmed for `-20`; TLS 1.2 retained only for `-2` compatibility |
| Battery-loop cooling priority over cabin | [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); flow study [source](https://www.sciencedirect.com/science/article/pii/S0017931024009955) | Priority order and derate ceiling are *(assumption)* / *(illustrative)* pending refrigerant and pack calibration |

---

## References

1. ISO 26262:2018 Parts 2–9, especially Part 3 clause 6 and Part 9 clause 5.4.9 Table 1 — https://www.iso.org/publication/PUB200262.html — accessed 2026-12-26; https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf — accessed 2026-12-26.
2. ISO 6469-3:2021 clauses 6.3.2 and 6.3.4 — https://www.iso.org/standard/81746.html — accessed 2026-12-26; https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 — accessed 2026-12-26.
3. UN Regulation No. 100, 05 series (EUR-Lex 2026/1695) — https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng — accessed 2026-12-26.
4. ISO 15118-20:2022 full text — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf — accessed 2026-12-26; CharIN TLS guide — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf — accessed 2026-12-26.
5. AUTOSAR CP R24-11 Dcm — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26; Dem — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf — accessed 2026-12-26.
6. ISO 14229-1:2020 — https://www.iso.org/standard/72439.html — accessed 2026-12-26; ISO 13400-2:2025 — https://www.iso.org/standard/87961.html — accessed 2026-12-26.
7. ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html — accessed 2026-12-26; UN R10 07 series — https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26; ISO 16750-2:2023 preview — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf — accessed 2026-12-26.
8. Battery coolant-loop flow study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 — accessed 2026-12-26; HV precharge 5τ note — https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf — accessed 2026-12-26.
