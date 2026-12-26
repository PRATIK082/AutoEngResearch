<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-FUN-007, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004 -->

# Level Chain - HV Battery Thermal-Runaway Detection, Isolation and Controlled Propulsion Derate (DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

**Status**: Approved  
**Owner**: HV battery safety architect with powertrain, energy/thermal, zonal/HPC and safety/cyber/diagnostics owners  
**Feature branch**: `research/domain-ecu-vmodel-deep-research`  
**Canonical anchors**: [153-ID Master Catalogue](../../../../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md), [specification.md](./specification.md), [plan.md](./plan.md), [tasks.md](./tasks.md), [design.md](./design.md), [traceability-matrix.md](./traceability-matrix.md)  
**Level-chain records**: `CH-HV-001` (Functional / Algorithmic Chain), `CH-HV-002` (Safety Chain), `CH-HV-003` (Non-Functional / Interface Chain), `CH-HV-004` (Hardware and Domain Chain)  
**Normative basis**: ISO 26262:2018 Parts 2–9 (Part 9 clause 5.4.9 Table 1), ISO 6469-3:2021, UN Regulation No. 100 05 series, ISO 15118-20:2022, AUTOSAR CP R24-11 Dcm/Dem/FiM, ISO 14229-1:2020, ISO 16750-2:2023, UN R10 07 series, ISO/SAE 21434:2021. All unsourced ASIL, FTTI, thresholds, currents, voltages and timings are *(illustrative)* or *(assumption)* pending OEM HARA and calibration.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-HV-001` | DOM | The vehicle shall detect HV traction-battery thermal-runaway precursors, request maximum active battery cooling, execute controlled propulsion and regen derate, open HV contactors in a defined sequence, warn the driver and preserve the 12 V critical rail *(illustrative pending OEM HARA)*. | Prevent uncontrolled HV energy release and provide occupant egress margin. | ASIL-D *(illustrative)* / P0 | `UC-HV-01`..`UC-HV-12`; `REQ-EN-FUN-003`, `REQ-EN-SAF-001`; [D6 domain](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) | Vehicle HIL and UN R100 Annex 9K evidence review | `UC-HV-01`, `UC-HV-07`, `UC-HV-09` |
| `DOM-HV-002` | DOM | Driver warning shall be given on thermal propagation so no fire, explosion or smoke enters the passenger compartment within **5 minutes** following the warning signal, unless paragraph 6.15.1 (b) or (c) applies *(Standard)*. | Occupant egress margin mandated by UN R100 05 series. | ASIL-D safety-related warning / P0 | UN R100 6.15.1, 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26; `REQ-HV-PERF-003` | Type-approval evidence review + tell-tale test | `UC-HV-09` |
| `DOM-HV-003` | DOM | HV isolation resistance shall meet **100 Ω/V DC** and **500 Ω/V AC** minimums, and live parts shall de-energize below **30 V AC / 60 V DC** or **≤ 0.2 J** with touch current **≤ 2 mA AC / ≤ 10 mA DC** *(Standard)*. | Electrical shock protection complementary to ISO 26262 scope. | ASIL-D / P0 | ISO 6469-3:2021 6.3.2, 6.3.4 [ISO](https://www.iso.org/standard/81746.html), accessed 2026-12-26; UN R100 5.1.3.1 | Isolation bench, HV discharge trace | `UC-HV-07`, `UC-HV-08` |
| `DOM-HV-004` | DOM | Diagnostic access shall use UDS ISO 14229-1 with `0x29` PKI Authentication preferred and `0x27` SecurityAccess coexisting for legacy tools; charging abort shall use ISO 15118-20 TLS 1.3 mutual X.509. | Diagnostic privilege and external charging trust boundaries. | ASIL-B / SEC / P1 | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252` [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), accessed 2026-12-26; ISO 15118-20 `[V2G20-1264]` | UDS auth matrix + EVCC/SECC conformance | `UC-HV-10`, `UC-HV-13`, `UC-HV-16` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `FR-HV-001` | SWE.1 / SWE.3 | Acquire per-cell temperature and voltage from `ECU-PT-CMU`, validate CRC and plausibility, and compute graded precursor severity with hysteresis *(thresholds illustrative)*. | Early detection before propagation. | ASIL-D / P0 | `REQ-HV-FUN-001`, `REQ-HV-IF-002`, `MOD-HV-001` / `SWC-HV-PRECURSOR` | SIL threshold sweep, HIL ramp | `UC-HV-01`, `UC-HV-14` |
| `FR-HV-002` | SWE.1 / SWE.3 | Evaluate rise rate and multi-cell spread, corroborate at least two independent channels and latch confirmation; prevent a single invalid sample from masking an adjacent-cell alarm. | Reduces nuisance trips and missed detections. | ASIL-D / P0 | `REQ-HV-FUN-002`, `REQ-HV-FUN-003`, `MOD-HV-001` | HIL dual-fault injection | `UC-HV-02`, `UC-HV-03` |
| `FR-HV-003` | SWE.1 / SWE.3 | Publish monotonically decreasing torque and current ceiling to `ECU-PT-VCU` and `ECU-PT-MCU` with E2E protection; inhibit regen and request friction fill from `ECU-CH-BBW`. | Controlled derate without loss of braking or torque reversal. | ASIL-D / P0 | `REQ-HV-FUN-004`, `REQ-HV-FUN-005`, `MOD-HV-002`, `MOD-HV-005` | HIL torque and brake-blend trace | `UC-HV-04`, `UC-HV-05` |
| `FR-HV-004` | SWE.1 / SWE.3 | Arbitrate battery coolant priority over cabin demand, command maximum `ECU-EN-COOLP` pump duty, shed `ECU-EN-CTHERM` PTC and abort charging via `ECU-EN-CCM`. | Removes heat and external energy feed. | ASIL-D battery / ASIL-B cabin / P0 | `REQ-HV-FUN-006`, `REQ-HV-ENV-003`, `MOD-HV-004` / `SWC-HV-THM-ARB` | Thermal-loop HIL and EVCC abort test | `UC-HV-06`, `UC-HV-10`, `UC-HV-11` |
| `FR-HV-005` | SWE.2 / SWE.3 | Enforce gate-driver disable before contactor separation, active DC-link discharge, dual-inverted contactor feedback agreement and hard-wired emergency cut via `ECU-SY-SAFE`. | Deterministic isolation sequence. | ASIL-D / P0 | `REQ-HV-FUN-007`, `REQ-HV-IF-003`, `MOD-HV-003` / `SWC-HV-CONTACTOR-SEQ` | HV bench sequencing | `UC-HV-07`, `UC-HV-08` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-HV-001` | SYS.2 / SWE.1 | Precursor-to-zero-torque latency within OEM HARA FTTI *(illustrative: <= 20 ms)*; hard-wired `ECU-SY-SAFE` cut within FTTI without Ethernet or `HPC-CENTRAL` *(illustrative: <= 20 ms)*. | Hard real-time G1 loop. | ASIL-D / P0 | `REQ-HV-PERF-001`, `REQ-HV-PERF-002`; [D6 domain §3.2](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) | Timestamped HIL and power-cut HIL | `UC-HV-04`, `UC-HV-08` |
| `NFR-HV-002` | SYS.1 / SYS.2 | Warning activation at confirmation or reliably identified propagation yields **>= 5 minutes** before hazardous condition *(Standard)*; UDS timing meets ISO 14229-2 `P2Server = 50 ms` and `P2*Server = 5000 ms`. | Regulatory egress margin and diagnostic responsiveness. | ASIL-D warning / ASIL-B diag / P0 | `REQ-HV-PERF-003`, `REQ-HV-PERF-005`; UN R100 6.15.1, 6.15.3.4 | UN R100 evidence + UDS timing test | `UC-HV-09`, `UC-HV-13` |
| `NFR-HV-003` | SWE.3 / SWE.4 | Safety runnables execute in a 2 ms cyclic task with bounded loops, no dynamic allocation, explicit initialisation and dual-inverted enables *(all illustrative)*. | Deterministic WCET and fault detection. | ASIL-D / P0 | `REQ-HV-SAF-002`, `MOD-HV-001`..`003` | WCET, static analysis, MC/DC | `UC-HV-14` |
| `NFR-HV-004` | HWE / SYS.2 | ISO 16750-2:2023 code A **6–16 V**, **18 V / 60 min** overvoltage and UN R10 07-series immunity (**30 V/m 20–2000 MHz; 10 V/m 2000–6000 MHz**) *(Standard)*; 12 V critical rail sustained during shedding *(budget illustrative)*. | Environmental and transient robustness. | ASIL-D / P0 | `REQ-HV-ENV-001`, `REQ-HV-ENV-002`, `REQ-HV-ENV-004`; [ISO 16750-2 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26 | Lab electrical/EMC + supply-dip HIL | `UC-HV-11` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-HV-001` | SYS.2 / SWE.1 | CAN FD safety signals use little-endian byte order, explicit scaling, AUTOSAR E2E P01 or SecOC freshness *(profile illustrative)*; SOME/IP thermal arbitration carries sequence numbers and timestamps. | Detects corruption, loss and replay. | ASIL-D / P0 | `REQ-HV-IF-001`, `REQ-HV-SEC-001`; [Protocol matrix](../../../../book/01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) | Interface conformance and bus fuzzing | `UC-HV-04`, `UC-HV-14` |
| `IF-HV-002` | SYS.2 / HWE | `ECU-PT-HV-JB` provides dual-inverted contactor feedback and HVIL to `ECU-PT-BMS` and `ECU-SY-SAFE`; closure inhibited unless both channels agree OPEN, HVIL closed and isolation >= 100 Ω/V DC or 500 Ω/V AC *(Standard)*. | Prevents unintended HV energisation. | ASIL-D / P0 | `REQ-HV-IF-003`; ISO 6469-3 6.3.2.1, UN R100 5.1.3.1 | Welded-contact and HVIL bench | `UC-HV-07`, `UC-HV-14` |
| `IF-HV-003` | SYS.2 / SWE.2 | `ZCU-FL/FR/RL/RR` route local CAN FD/LIN actuator commands and forward SOME/IP to `HPC-CENTRAL`; on zone heartbeat loss *(illustrative: 3 misses / 60 ms)* local safety island keeps contactor and warning paths available. | Zone failure must not remove safe state. | ASIL-D / P0 | `REQ-HV-IF-004`, `REQ-HV-SAF-006`; [D7 domain](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) | Zone power-cut HIL | `UC-HV-12` |
| `IF-HV-004` | SWE.2 / SWE.3 | `ECU-SY-DCM` routes UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x84`, `0x85` over DoCAN and DoIP; Dem/FiM inhibition and gPTP-derived freeze-frame timestamps *(topology assumption)*. | Uniform workshop diagnostics and evidence. | ASIL-B / P1 | `REQ-HV-DIA-001`, `REQ-HV-IF-005`; ISO 14229-1:2020 [ISO](https://www.iso.org/standard/72439.html), accessed 2026-12-26 | UDS conformance and timebase trace | `UC-HV-13`, `UC-HV-16` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-HV-001` | SYS.1 | **Safety Goal:** prevent uncontrolled HV energy release, electric shock and fire/smoke caused by malfunctioning E/E behaviour; safe state = gates off, contactors open, active discharge complete, torque zero, driver warned. | HARA baseline; ISO 26262-3 excludes direct shock/fire/smoke hazards. | ASIL-D *(illustrative)* / FTTI <= 20 ms *(illustrative)* | `REQ-HV-SAF-001`, `HAZ-HV-01`, `HAZ-HV-03`, `HAZ-HV-06`; ISO 26262-3:2018 [package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-26 | HARA, FTA, HIL | `UC-HV-03`, `UC-HV-07` |
| `SF-HV-002` | SYS.2 | **TSR:** decompose ASIL-D isolation-and-derate into `ASIL B(D)` in `ECU-PT-BMS` and `ASIL B(D)` in `ECU-SY-SAFE` + `ECU-PT-HV-JB` *(illustrative ISO 26262-9 Table 1 choice)*; dependent failure analysis per 5.4.3 and hardware metrics at parent ASIL D per 5.4.5. | Independent redundant channels. | `ASIL B(D) + ASIL B(D)` *(illustrative)* / P0 | `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, `HAZ-HV-08`; ISO 26262-9:2018 Table 1 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26 | DFA/FTA + independent supply-cut HIL | `UC-HV-08` |
| `SF-HV-003` | SYS.2 / SWE.1 | **SSR:** require two-channel corroboration, E2E/SecOC freshness, timeout and plausibility checks with safe-default substitution before any actuation; brake friction fill when regen inhibited. | Software boundary protection and deceleration preservation. | ASIL-D / within FTTI | `REQ-HV-FUN-003`, `REQ-HV-SAF-004`, `REQ-HV-IF-002`, `HAZ-HV-05` | SIL fault injection + brake HIL | `UC-HV-03`, `UC-HV-05` |
| `SF-HV-004` | SWE.3 / SWE.4 | Execute `HvPrecursor_Evaluate`, `HvDerate_Step` and `HvContactor_Sequence` in fixed order ahead of output writes; on fault force safe state, report Dem and inhibit FiM entities. | Deterministic safety gate in module design. | ASIL-D / 2 ms *(illustrative)* | `REQ-HV-DIA-003`, `MOD-HV-001`..`003` | SIL integration fault injection | `UC-HV-14`, `UC-HV-16` |
| `SF-HV-005` | SWE.4 | Store actuator enables as dual-inverted bytes 0xAAU / 0x55U *(illustrative)* and require complementarity plus E2E OK before any gate or contactor output; static allocation and bounded loops only. | Detects single-bit and stuck-at corruption. | ASIL-D / before output transition | `REQ-HV-FUN-007`, `REQ-HV-IF-003`, `MOD-HV-003` | Static analysis, bit-flip injection, MC/DC | `UC-HV-07`, `UC-HV-14` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-HV-001` | HWE.1 / HWE.2 | Independent 12 V supply and clock in `ECU-SY-SAFE` with hard-wired shutdown line to `ECU-PT-HV-JB` and `ECU-PT-MCU`, plus dual-inverted contactor feedback and HVIL supervision. | Independent safety channel for ASIL decomposition. | ASIL-D / P0 | `REQ-HV-SAF-003`, `REQ-HV-IF-003`, `ARCH-HV-HW-001` | Independent power-cut HIL and bench | `UC-HV-08` |
| `HWE-HV-002` | HWE.2 | Cell-monitor daisy-chain analog front end, isolation measurement circuit (100 Ω/V DC / 500 Ω/V AC limit), precharge 5τ resistor and active discharge path with contactor weld detection *(topology illustrative)*. | Physical HV sensing and de-energization. | ASIL-D / P0 | `REQ-HV-IF-002`, `REQ-HV-IF-003`, `REQ-HV-PERF-004`; [precharge design](https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf), accessed 2026-12-26 | Isolation bench, HV sequencing | `UC-HV-07`, `UC-HV-14` |
| `HWE-HV-003` | HWE.3 | ISO 16750-2 code A supply and load-dump robustness, UN R10 07-series EMC immunity, zonal eFuse selective coordination and `ECU-EN-DCDC` 12 V critical-rail hold during contactor opening *(shed order assumption)*. | Prevents supervisor or brake reset during transition. | ASIL-D / P0 | `REQ-HV-ENV-001`, `REQ-HV-ENV-002`, `REQ-HV-ENV-004`; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26 | Lab EMC/transient + supply-dip HIL | `UC-HV-11` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS-HV-001` | SYS.1 | Deliver customer-visible thermal precursor detection, cooling escalation, derate, contactor isolation, charging abort and driver warning for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. | Vehicle-level feature intent. | ASIL-D *(illustrative)* / P0 | `UC-HV-01`..`UC-HV-16`, `REQ-HV-FUN-001`..`007`, `REQ-HV-CFG-001` | Vehicle function test, HIL | `UC-HV-01`..`UC-HV-12` |
| `SYS-HV-002` | SYS.1 | Achieve Safety Goals SG1–SG4, document warning trigger parameters per UN R100 6.15.1.1 and verify the 5-minute egress margin *(Standard)*. | Functional safety and type-approval basis. | ASIL-D / P0 | `REQ-HV-SAF-001`, `REQ-HV-SAF-005`, `REQ-HV-PERF-003`, `HAZ-HV-01`, `HAZ-HV-06` | HARA/FTA + UN R100 evidence | `UC-HV-09` |
| `SYS-HV-003` | SYS.2 | Allocate functions to canonical IDs with G1/G2/G3/G4 placement, FTTI budgets `SYS-HV-004`, TARA controls `SYS-HV-005` and no G1 safe-state dependency on `HPC-CENTRAL` or `ZCU-*`. | System decomposition and independence. | ASIL-D / SEC / P0 | `REQ-HV-FUN-004`..`007`, `REQ-HV-SAF-002`, `REQ-HV-SAF-006`, `REQ-HV-SEC-001`..`004` | HIL allocation and power-cut | `UC-HV-08`, `UC-HV-12` |
| `SYS-HV-004` | SYS.2 | Set end-to-end FTTI, hard-wire cut latency, gate-off/contactor guard interval and UDS P2 timing budgets *(illustrative except ISO 14229-2 P2)*. | Timing budget allocation. | ASIL-D / P0 | `REQ-HV-PERF-001`..`005` | Timestamped HIL and timing trace | `UC-HV-04`, `UC-HV-07` |
| `SYS-HV-005` | SYS.2 | Enforce security controls: SecOC/E2E CAN FD, MACsec SOME/IP, `0x29` preferred with `0x27` legacy coexistence, TLS 1.3 EVCC abort and EDR forensic latch. | TARA risk treatment and UN R155 CSMS. | SEC / P0 | `REQ-HV-SEC-001`..`004`, `REQ-HV-DIA-005` | Fuzzing, UDS auth matrix, EVCC conformance | `UC-HV-10`, `UC-HV-13`, `UC-HV-16` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE1-HV-001` | SWE.1 | Specify SSR for CRC, E2E/SecOC, timeout, plausibility, two-channel corroboration and safe-default substitution ahead of actuation. | Captures software safety boundary. | ASIL-D / P0 | `REQ-HV-FUN-001`..`003`, `REQ-HV-IF-001`, `REQ-HV-IF-002`, `ARCH-HV-SW-001` | SIL requirements-based test | `UC-HV-01`, `UC-HV-14` |
| `SWE1-HV-002` | SWE.1 | Specify diagnostic SSR for `0x29`/`0x27` role gating, Dem freeze-frame, FiM inhibition and CRC-checked variant load. | Diagnostic privilege and configuration integrity. | ASIL-B / SEC / P1 | `REQ-HV-DIA-001`..`005`, `REQ-HV-CFG-001`..`003`, `ARCH-HV-SW-002` | UDS conformance and NvM test | `UC-HV-13`, `UC-HV-15` |
| `SWE2-HV-001` | SWE.2 | Partition `SWC-HV-PRECURSOR`, `SWC-HV-DERATE`, `SWC-HV-CONTACTOR-SEQ`, `SWC-HV-THM-ARB`, `SWC-HV-BRAKE-FILL`, `SWC-HV-DIAG-AUTH` over RTE/VFB with BSW Com/E2E/SecOC/Dcm/Dem/FiM/NvM/WdgM. | SWC boundaries and FFI partitioning. | ASIL-D / QM mixed *(assumption)* / P0 | `ARCH-HV-001`, `MOD-HV-001`..`006` | RTE integration test, FFI audit | `UC-HV-04`, `UC-HV-13` |
| `SWE2-HV-002` | SWE.2 | Coexist Classic edge control with Adaptive `HPC-CENTRAL` SOME/IP supervision and DoIP routing; local ASIL-D safe state never delegated to Adaptive. | Mixed-criticality deployment. | ASIL-D / SEC / P0 | `ARCH-HV-002`, `REQ-HV-SAF-006`, `REQ-HV-IF-004` | Classic/Adaptive boundary integration | `UC-HV-12` |
| `SWE3-HV-001` | SWE.3 | Define 2 ms module contracts for `HvPrecursor_Evaluate`, `HvDerate_Step`, `HvContactor_Sequence`, `HvThermal_Arbitrate`, `HvBrakeFill_Run` and event-driven `HvDiagAuth_Dispatch` *(cycle illustrative)*. | Detailed module design. | ASIL-D / P0 | `MOD-HV-001`..`006`, `REQ-HV-FUN-001`..`007` | Unit test, state-machine coverage | `UC-HV-01`..`UC-HV-08` |
| `SWE4-HV-001` | SWE.4 | Implement static-allocation C99 guards with E2E and dual-inverted enable checks ahead of output writes, Dem reporting on fault and no unbounded loops per MISRA C:2012 / CERT C *(assumption)*. | Code-level safety realisation. | ASIL-D / P0 | `MOD-HV-003`, `REQ-HV-FUN-007`, `REQ-HV-IF-003` | Static analysis, MC/DC, bit-flip injection | `UC-HV-07`, `UC-HV-14` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-HV-001` | SYS.2 / SWE.1 | Perform TARA over diagnostic, DoIP, OTA and charging interfaces; protect CAN FD safety signals with SecOC/E2E and SOME/IP supervision with MACsec under CSMS. | UN R155 and ISO/SAE 21434 compliance. | SEC / P0 | `REQ-HV-SEC-001`, `SYS-HV-005`, `HAZ-HV-11`; ISO/SAE 21434:2021 [ISO](https://www.iso.org/standard/70918.html), accessed 2026-12-26 | TARA review + bus fuzzing | `UC-HV-14` |
| `SEC-HV-002` | SYS.2 / SWE.1 | Gate privileged `0x2E`/`0x2F`/`0x31`/lockout release with `0x29` PKI role authentication; retain legacy `0x27` SecurityAccess with attempt and delay limits and return NRC `0x33`/`0x35`/`0x36`/`0x37` or generic authentication NRC. | Prevents unauthorised actuation and lockout clearing. | SEC with ASIL-D interface / P0 | `REQ-HV-SEC-002`, `REQ-HV-SEC-004`, `REQ-HV-DIA-005`; AUTOSAR Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`, `SWS_Dcm_00217`, `SWS_Dcm_01560` | UDS auth matrix + pen-test | `UC-HV-13`, `UC-HV-16` |
| `SEC-HV-003` | SYS.2 / SWE.2 | Execute ISO 15118-20 charging abort over TLS 1.3 mutual X.509 with EVCC as TLS client; permit TLS 1.2 only for ISO 15118-2 backward compatibility. | Protects external charging session. | SEC / P1 | `REQ-HV-SEC-003`; ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26; CharIN TLS guide [PDF](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf), accessed 2026-12-26 | EVCC/SECC conformance + negative TLS | `UC-HV-10` |
| `SEC-HV-004` | SWE.2 / SWE.4 | Store forensic freeze-frame in `ECU-SY-EDR` on thermal event and authentication denial; no external command may clear the lockout without authenticated role and service preconditions *(assumption)*. | Evidence retention and tamper resistance. | SEC / ASIL-D / P1 | `REQ-HV-SEC-004`, `REQ-HV-DIA-002`, `REQ-HV-DIA-005`; UN R155 | EDR audit + auth-negative test | `UC-HV-16` |

---

## Level chains

Chain record index: `CH-HV-001` (Functional / Algorithmic Chain), `CH-HV-002` (Safety Chain), `CH-HV-003` (Non-Functional / Interface Chain), `CH-HV-004` (Hardware and Domain Chain). Rows aggregate the feature's bidirectional decomposition from vehicle intent down to code guards.

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | `SYS-HV-001` | Vehicle-level thermal precursor detection, cooling escalation, controlled derate, contactor isolation and warning. | `REQ-HV-FUN-001`..`007`, `UC-HV-01`..`12` | `STP-HV-001`, `ATP-HV-FUN-001`..`007` |
| SYS.1 | `SYS-HV-002` | Safety Goals SG1–SG4, warning-trigger parameter documentation and 5-minute egress margin. | `REQ-HV-SAF-001`, `REQ-HV-SAF-005`, `REQ-HV-PERF-003` | `STP-HV-002`, `ATP-HV-PERF-003` |
| SYS.2 | `SYS-HV-003` | Allocation to `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-CH-BBW`, `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE`. | `REQ-HV-FUN-004`..`007`, `ARCH-HV-001` | `STP-HV-003`, `ITP-HV-001` |
| SWE.1 | `FR-HV-001` | SSR for cell acquisition, two-channel corroboration, monotonic derate and friction-fill handover. | `REQ-HV-FUN-001`..`005`, `ARCH-HV-SW-001` | `STP-HV-SWE1-001`, `UTP-HV-001-A` |
| SWE.3 | `SWE3-HV-001` | `HvPrecursor_Evaluate`, `HvDerate_Step`, `HvContactor_Sequence`, `HvThermal_Arbitrate`, `HvBrakeFill_Run` in a 2 ms cycle *(illustrative)*. | `MOD-HV-001`..`005`, `REQ-HV-FUN-001`..`007` | `UTP-HV-001-A`..`005-A` |
| SWE.4 | `SWE4-HV-001` | `Hv_ContactorOpenGuard()` checks E2E, HVIL, plausibility and dual-inverted enables before output. | `MOD-HV-003`, `REQ-HV-FUN-007`, `REQ-HV-IF-003` | `UTP-HV-003-A`, `UTP-HV-003-B` |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | `SF-HV-001` | Safety Goal: prevent uncontrolled HV energy release, shock and fire/smoke from malfunctioning E/E behaviour; safe state = gates off, contactors open, torque zero, warning. | ASIL-D *(illustrative)* / FTTI <= 20 ms *(illustrative)* | `REQ-HV-SAF-001`, `HAZ-HV-01`, `HAZ-HV-03`, `HAZ-HV-06` | HARA, FTA, `STP-HV-002`, `ATP-HV-SAF-001` |
| SYS.1 | `REQ-HV-PERF-003` | Warning at confirmation or reliably identified propagation with 5-minute egress margin *(Standard)* per UN R100 6.15.1 and 6.15.3.4. | ASIL-D safety-related / P0 | `REQ-HV-SAF-005`, `HAZ-HV-06`, UN R100 | UN R100 Annex 9K evidence, `ATP-HV-PERF-003` |
| SYS.2 | `SF-HV-002` | TSR: `ASIL B(D) + ASIL B(D)` decomposition across `ECU-PT-BMS` and `ECU-SY-SAFE` + `ECU-PT-HV-JB`, independent supply and clock, DFA per ISO 26262-9 5.4.3. | `ASIL B(D) + ASIL B(D)` *(illustrative)* / FTTI <= 20 ms *(illustrative)* | `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, `HAZ-HV-08` | DFA/FTA, `STP-HV-HWE-001`, `ATP-HV-SAF-002` |
| SWE.1 | `SF-HV-003` | SSR: two-channel corroboration, E2E/SecOC, timeout and plausibility checks, safe-default substitution and friction-fill compensation. | ASIL-D / within SYS.2 FTTI | `REQ-HV-FUN-003`, `REQ-HV-SAF-004`, `REQ-HV-IF-002` | SIL fault injection, `UTP-HV-001-B`, `UTP-HV-005-A` |
| SWE.3 | `SF-HV-004` | Safety gate ordering ahead of output writes; Dem report and FiM inhibition of propulsion, regen and cabin PTC entities. | ASIL-D / 2 ms *(illustrative)* | `REQ-HV-DIA-003`, `MOD-HV-001`..`003` | SIL integration, `ITP-HV-001`, `ITP-HV-006` |
| SWE.4 | `SF-HV-005` | Dual-inverted 0xAAU / 0x55U enables *(illustrative)* and E2E OK before GPIO/contactor output; static allocation and bounded loops. | ASIL-D / before output transition | `REQ-HV-FUN-007`, `REQ-HV-IF-003`, `MOD-HV-003` | Static analysis, bit-flip injection, `UTP-HV-003-C` |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | `NFR-HV-002` | 5-minute egress warning margin *(Standard)*; UDS `P2Server = 50 ms` and `P2*Server = 5000 ms` *(Standard)*. | `REQ-HV-PERF-003`, `REQ-HV-PERF-005` | UN R100 evidence, `ATP-HV-PERF-003`, `ATP-HV-PERF-005` |
| SYS.1 | `NFR-HV-004` | ISO 16750-2 code A 6–16 V and 18 V / 60 min overvoltage; UN R10 07-series immunity 30 V/m and 10 V/m *(Standard)*. | `REQ-HV-ENV-001`, `REQ-HV-ENV-002` | Lab electrical/EMC, `ATP-HV-ENV-001`, `ATP-HV-ENV-002` |
| SYS.2 | `NFR-HV-001` | Precursor-to-zero-torque and hard-wired `ECU-SY-SAFE` cut <= 20 ms *(illustrative)* within OEM HARA FTTI. | `REQ-HV-PERF-001`, `REQ-HV-PERF-002`, `SYS-HV-004` | Timestamped HIL, `ATP-HV-PERF-001`, `ATP-HV-PERF-002` |
| SWE.1 | `IF-HV-001` | CAN FD little-endian, E2E P01 or SecOC freshness; SOME/IP sequence numbers and timestamps *(profile illustrative)*. | `REQ-HV-IF-001`, `REQ-HV-SEC-001` | Interface conformance, `ITP-HV-001`, `ITP-HV-002` |
| SWE.3 | `NFR-HV-003` | 2 ms safety task, bounded loops, no dynamic allocation, dual-inverted enables *(illustrative)*. | `REQ-HV-SAF-002`, `MOD-HV-001`..`003` | WCET, static analysis, `UTP-HV-003-A` |
| SWE.4 | `IF-HV-004` | `E2E_P01Check()` and timeout checks before `Rte_Write_*`, `Dem_SetEventStatus()` on failure, CRC-checked NvM coding *(names illustrative)*. | `REQ-HV-IF-001`, `REQ-HV-CFG-002`, `MOD-HV-006` | Static analysis, NvM corruption test, `UTP-HV-006-A` |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | `DOM-HV-001` | Vehicle-level thermal-runaway detection, isolation, derate, cooling, warning and 12 V critical-rail preservation. | `UC-HV-01`..`12`, `REQ-HV-FUN-001`..`007` | Vehicle HIL, `STP-HV-001` |
| DOM | `DOM-HV-002` | UN R100 5-minute egress warning and ISO 6469-3 / UN R100 100 Ω/V DC / 500 Ω/V AC isolation and de-energization limits *(Standard)*. | `REQ-HV-PERF-003`, `REQ-HV-IF-003`, UN R100 5.1.3.1, 6.15.1 | Type-approval evidence, isolation bench |
| SYS.1 | `SYS-HV-002` | Safety Goals SG1–SG4 and warning-trigger parameter documentation per UN R100 6.15.1.1. | `REQ-HV-SAF-001`, `REQ-HV-SAF-005`, `REQ-HV-CFG-003` | HARA/FTA, `ATP-HV-SAF-001`, `ATP-HV-CFG-003` |
| SYS.2 | `SYS-HV-003` | Allocation to G1 edge ECUs, G2 zones, G3 HPC and G4 independent supervisor with FTTI and TARA. | `REQ-HV-FUN-004`..`007`, `REQ-HV-SEC-001`..`004` | HIL allocation, `STP-HV-003`, `STP-HV-005` |
| HWE.1 | `HWE-HV-001` | Independent `ECU-SY-SAFE` supply/clock and hard-wired shutdown to `ECU-PT-HV-JB` and `ECU-PT-MCU`, dual-inverted feedback and HVIL. | `REQ-HV-SAF-003`, `REQ-HV-IF-003`, `ARCH-HV-HW-001` | Power-cut HIL, `STP-HV-HWE-001` |
| HWE.2 | `HWE-HV-002` | Cell-monitor daisy-chain front end, isolation monitor, precharge 5τ and active discharge path *(topology illustrative)*. | `REQ-HV-IF-002`, `REQ-HV-PERF-004`, `ARCH-HV-HW-002` | Isolation bench, `STP-HV-HWE-002` |
| HWE.3 | `HWE-HV-003` | ISO 16750-2 code A, UN R10 07 series, `ECU-EN-DCDC` and zonal eFuse 12 V critical-rail hold. | `REQ-HV-ENV-001`, `REQ-HV-ENV-002`, `REQ-HV-ENV-004`, `ARCH-HV-HW-003` | Lab EMC/transient, `STP-HV-HWE-003` |

---

## Vehicle-to-Stack Context Diagram

Traces `DOM-HV-001` and `SYS-HV-001` down to `SWE4-HV-001` with the item boundary and normative anchors.

```mermaid
flowchart TD
    DRV["Vehicle and Occupants"] --> DOM["DOM Thermal runaway detection isolation and warning"]
    DOM --> SYS1["SYS.1 Safety goals SG1 to SG4 and UN R100 egress"]
    SYS1 --> SYS2["SYS.2 Canonical ECU allocation and FTTI"]
    SYS2 --> HWE["HWE Independent supervisor HVIL isolation and 12 V rail"]
    SYS2 --> SWE1["SWE.1 SSR corroboration E2E and safe default"]
    SWE1 --> SWE2["SWE.2 AUTOSAR SWC and RTE partitioning"]
    SWE2 --> SWE3["SWE.3 Runnables and state machines"]
    SWE3 --> SWE4["SWE.4 MISRA C guards and dual inverted enables"]
    HWE --> HV["HV Pack Contactors Inverter and Cooling Loop"]
    SWE4 --> HV
```

## System Architecture Diagram

Traces `SYS-HV-003`, `HWE-HV-001`..`003`, `SF-HV-002` and `IF-HV-002`, showing the G1/G4 local authoritative path, G2 zones and G3 orchestration.

```mermaid
flowchart LR
    CMU["ECU-PT-CMU Cell slaves"] --> BMS["ECU-PT-BMS ASIL-D master"]
    BMS --> JB["ECU-PT-HV-JB Contactors HVIL"]
    BMS --> MCU["ECU-PT-MCU Inverter"]
    BMS --> DCDC["ECU-EN-DCDC HV to LV"]
    BMS --> BTH["ECU-EN-BTHERM Battery loop"]
    SAFE["ECU-SY-SAFE Independent G4"] -->|"Hardwired cut"| JB
    SAFE -->|"Hardwired gate off"| MCU
    JB -->|"Dual feedback"| BMS
    JB -->|"Dual feedback"| SAFE
    BTH --> COOLP["ECU-EN-COOLP Pump and valve"]
    TSUP["ECU-EN-TSUP HPC thermal arbitration"] --> CTH["ECU-EN-CTHERM Cabin PTC"]
    TSUP --> BTH
    BMS --> VCU["ECU-PT-VCU"]
    BMS --> BBW["ECU-CH-BBW Friction fill"]
    HPC["HPC-CENTRAL Orchestration"] --> ZCU["ZCU-FL FR RL RR"]
    ZCU --> IC["ECU-IF-IC Warning"]
    BMS --> DEM["ECU-SY-DEM and FiM"]
    DEM --> DCM["ECU-SY-DCM UDS"]
    DCM --> DIAG["ECU-NW-DIAG DoIP"]
    DEM --> EDR["ECU-SY-EDR"]
```

## Functional and Algorithmic Flow Diagram

Traces `FR-HV-001`..`005`, `SF-HV-003`, `NFR-HV-001` and the seven-step working concept with safe-default and contactor branches.

```mermaid
flowchart TD
    ACQ["Step 1 Acquire cell V T and isolation"] --> CHK["Step 2 Verify CRC E2E and plausibility"]
    CHK -->|"invalid"| DEF["Safe default zero torque and Dem event"]
    CHK -->|"valid"| SEV["Step 3 Compute severity and corroborate channels"]
    SEV -->|"precursor"| COOL["Step 4 Max battery cooling and cabin PTC shed"]
    SEV -->|"confirmed"| DER["Step 5 Monotonic torque zero and regen inhibit"]
    COOL --> DER
    DER --> FILL["ECU-CH-BBW friction fill"]
    DER --> ISO["Step 6 Gate off then contactors open and discharge"]
    DEF --> ISO
    ISO --> WARN["Step 7 Driver warning Dem FiM and EDR"]
```

## Interaction Sequence Diagram

Traces `FR-HV-003`, `FR-HV-005`, `SF-HV-003`, `SEC-HV-003` and `PERF-003` across detection, cooling, derate, isolation and warning.

```mermaid
sequenceDiagram
    participant CMU as "ECU-PT-CMU"
    participant BMS as "ECU-PT-BMS"
    participant TSUP as "ECU-EN-TSUP"
    participant MCU as "ECU-PT-MCU"
    participant SAFE as "ECU-SY-SAFE"
    participant JB as "ECU-PT-HV-JB"
    participant BBW as "ECU-CH-BBW"
    participant HPC as "HPC-CENTRAL"
    CMU->>BMS: "Cell V T and rise rate"
    BMS->>TSUP: "Max battery cooling and PTC shed"
    BMS->>MCU: "E2E torque ceiling to zero"
    BMS->>BBW: "Regen inhibit and friction fill"
    BMS->>SAFE: "Independent event asserted"
    SAFE->>MCU: "Hardwired gate off"
    SAFE->>JB: "Hardwired contactor cut"
    BMS->>JB: "Open contactors after guard interval"
    JB->>MCU: "Active discharge enable"
    JB-->>BMS: "Dual feedback OPEN and DC link voltage"
    BMS->>HPC: "Warning and egress advisory"
    HPC->>HPC: "Present tell tale and chime per UN R100"
```

## SWC and Software Architecture Diagram

Traces `SWE2-HV-001`, `SWE2-HV-002`, `SWE3-HV-001`, `MOD-HV-001`..`006` with AUTOSAR BSW services and diagnostic coexistence.

```mermaid
flowchart LR
    PREC["SWC-HV-PRECURSOR MOD-HV-001"] --> DER["SWC-HV-DERATE MOD-HV-002"]
    DER --> RTE["AUTOSAR RTE E2E and SecOC"]
    RTE --> CT["SWC-HV-CONTACTOR-SEQ MOD-HV-003"]
    RTE --> THM["SWC-HV-THM-ARB MOD-HV-004"]
    RTE --> BRK["SWC-HV-BRAKE-FILL MOD-HV-005"]
    RTE --> DCM["SWC-HV-DIAG-AUTH MOD-HV-006"]
    DCM --> DCMD["Dcm UDS 0x29 and 0x27"]
    DCM --> DEMM["Dem DTC freeze frame"]
    DEMM --> FIMM["FiM inhibition"]
    DCMD --> HSM["HSM and KeyM"]
    CT --> DIO["MCAL DIO dual inverted"]
```

## State Flow and State Machine

Thermal-runaway state machine tracing `FR-HV-001`..`005` and `SF-HV-004`, followed by contactor sequencing state flow for `FR-HV-005` and `SWE4-HV-001`.

```mermaid
stateDiagram-v2
    [*] --> HV_NORMAL
    HV_NORMAL --> HV_DERATE : "Precursor severity level one"
    HV_DERATE --> HV_PRECURSOR : "Multi cell rise rate"
    HV_PRECURSOR --> HV_ISOLATE : "Two channels confirm"
    HV_ISOLATE --> HV_COOLDOWN : "Gates off contactors open"
    HV_COOLDOWN --> HV_LOCKOUT : "Dem and EDR latched"
    HV_LOCKOUT --> HV_DIAG : "Authenticated 0x29 release"
    HV_DIAG --> HV_NORMAL : "CRC valid and self test pass"
    HV_ISOLATE --> HV_LOCKOUT : "Supervisor hardwired cut"
    HV_NORMAL --> [*]
```

```mermaid
flowchart TD
    CT_OPEN["CT OPEN"] --> CT_PRE["CT PRECHARGE 5 tau"]
    CT_PRE --> CT_CLOSED["CT CLOSED"]
    CT_CLOSED --> CT_GATE["CT GATE OFF"]
    CT_GATE --> CT_GUARD["Guard interval elapsed"]
    CT_GUARD --> CT_OPENING["Main contactors open"]
    CT_OPENING --> CT_DIS["Active discharge below ISO 6469-3"]
    CT_DIS --> CT_OPEN
    CT_OPENING --> CT_WELD["Feedback mismatch welded"]
    CT_WELD --> CT_LOCK["CT LOCKOUT and Dem"]
```

## Module Design and Code-Level Design

Traces `MOD-HV-001`..`006` to the `SWE4-HV-001` code-level guard, showing ordering of E2E, plausibility, dual-inverted enable and Dem reporting.

```mermaid
flowchart TD
    IN["HvInputType"] --> NULLCHK["NULL and range check"]
    NULLCHK --> E2E["E2E_P01Check and HVIL and CMU plausibility"]
    E2E -->|"fail"| SAFE["Force gate off and contactor open and Dem failed"]
    E2E -->|"pass"| GUARD["Dual inverted enable and guard counter"]
    GUARD --> FBK["Dual contactor feedback agreement"]
    FBK -->|"pass"| DIS["Active discharge permit"]
    FBK -->|"fail"| SAFE
```

```c
/* Implements: REQ-HV-FUN-007, REQ-HV-SAF-003, REQ-HV-IF-003, MOD-HV-003 */
#include <stdint.h>
#include "HvContactorTypes.h"
#include "E2E_P01.h"
#include "Dem.h"

#define HV_ENABLE_A    (0xAAU) /* illustrative dual-inverted encoding */
#define HV_ENABLE_B    (0x55U) /* illustrative dual-inverted encoding */
#define HV_GUARD_TICKS (10U)   /* illustrative >= 5 ms at 2 ms cycle */

static uint8_t Hv_DualInvertedOk(uint8_t a, uint8_t b)
{
    return ((a == HV_ENABLE_A) && (b == HV_ENABLE_B)) ? 1U : 0U;
}

/* Implements: SWE4-HV-001, REQ-HV-FUN-007 */
uint8_t Hv_ContactorOpenGuard(const HvInputType * const in,
                              HvOutputType * const out)
{
    uint8_t e2e_ok;
    uint8_t permit = 0U;

    if ((in == NULL) || (out == NULL)) {
        (void)Dem_SetEventStatus(HV_E_E2E, DEM_EVENT_STATUS_FAILED);
        return 0U;
    }
    e2e_ok = (uint8_t)(E2E_P01Check(&in->e2e_cfg, &in->e2e_state) == E2E_P01_STATUS_OK);
    if ((e2e_ok == 0U) ||
        (Hv_DualInvertedOk(in->supervisor_a, in->supervisor_b) == 0U) ||
        (in->hvil_state != HV_HVIL_CLOSED)) {
        out->gate_disable = 1U;
        out->contactor_open = 1U;
        (void)Dem_SetEventStatus(HV_E_SAFE_GATE, DEM_EVENT_STATUS_FAILED);
        return 1U;
    }
    if (in->tr_confirm == 1U) {
        out->gate_disable = 1U;
        out->contactor_open = 1U;
        permit = (uint8_t)((in->guard_ticks >= HV_GUARD_TICKS) &&
                           (in->fbk_a_open == 1U) && (in->fbk_b_open == 1U));
        out->active_discharge_enable = permit;
    }
    return permit;
}
```

---

## Reality Cross-Check

| Claim in this level chain | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| `ASIL B(D) + ASIL B(D)` decomposition of ASIL-D isolation and derate | ISO 26262-9:2018 clause 5.4.9 Table 1 / Figure 2 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf); Table 1 summary [article](https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405) | Permitted schema *(illustrative choice)*; dependent failure analysis per 5.4.3 and hardware metrics at parent ASIL D per 5.4.5 are mandatory |
| Warning signal with 5-minute egress margin and 100 Ω/V DC / 500 Ω/V AC isolation | UN R100 05 series 5.1.3.1, 5.2.3, 6.15.1, 6.15.1.1, 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng); ISO 6469-3:2021 6.3.2, 6.3.4 [ISO](https://www.iso.org/standard/81746.html) | Normative limits confirmed; precursor sensor thresholds, FTTI and warning calibration remain OEM-owned |
| ISO 26262 does not cover shock, fire and smoke directly | ISO 26262-3:2018 scope [package](https://www.iso.org/publication/PUB200262.html); [D6 web evidence §Reality Cross-Check](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) | Confirmed; complementary electrical and thermal standards required |
| UDS `0x29` PKI Authentication coexists with legacy `0x27` SecurityAccess; Dem triggers FiM | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`, `SWS_Dcm_01522`, `SWS_Dcm_01560` [Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); Dem `SWS_Dem_00029`, `SWS_Dem_01325` [Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Confirmed; `0x29` ACR challenge-response is out of AUTOSAR Dcm scope without a custom callout |
| ISO 15118-20 charging abort requires TLS 1.3 mutual X.509 with EVCC as TLS client | ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf); CharIN TLS guide [PDF](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) | Confirmed for `-20`; TLS 1.2 is backward compatibility for `-2` only |
| Environmental and EMC envelope | ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min [preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf); UN R10 07 series [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) | Confirmed normative test envelope; mounting-location codes and shed order are *(assumption)* |
| Battery-loop cooling priority over cabin | [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); 1.5–3.5 L/min flow study [source](https://www.sciencedirect.com/science/article/pii/S0017931024009955) | Topologically supported; priority order and derate points are *(assumption)* / *(illustrative)* |

## References

1. ISO 26262-9:2018 Part 9, clause 5.4.9 Table 1 / Figure 2 — https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf — accessed 2026-12-26; Table 1 summary — https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405 — accessed 2026-12-26.
2. ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26; clause preview — https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 — accessed 2026-12-26.
3. UN Regulation No. 100, 05 series (EUR-Lex 2026/1695) — https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng — accessed 2026-12-26.
4. ISO 15118-20:2022 full text — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf — accessed 2026-12-26; CharIN TLS implementation guide — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf — accessed 2026-12-26.
5. AUTOSAR CP R24-11 Dcm — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26; Dem — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf — accessed 2026-12-26; FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf — accessed 2026-12-26.
6. ISO 14229-1:2020 — https://www.iso.org/standard/72439.html — accessed 2026-12-26; ISO 13400-2:2025 — https://www.iso.org/standard/87961.html — accessed 2026-12-26.
7. ISO 26262:2018 package — https://www.iso.org/publication/PUB200262.html — accessed 2026-12-26; ISO/SAE 21434:2021 — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
8. ISO 16750-2:2023 preview — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf — accessed 2026-12-26; UN R10 07 series — https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26.
9. Battery coolant-loop flow study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 — accessed 2026-12-26; HV precharge design — https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf — accessed 2026-12-26.
