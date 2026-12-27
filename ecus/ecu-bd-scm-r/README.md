# ECU-BD-SCM-R ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

# ECU-BD-SCM-R — Rear Seat Control Module: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-SCM-R` · **Canonical name:** Seat Control Module — Rear · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Input provenance:** `WEB-B` (canonical catalogue row) · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE/ISO 26262 V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All ASIL, FTTI, cycle times, currents, powers, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-SCM-R` is the **rear seat control function**: it commands rear seat heating, recline/fold actuators and rear occupancy sensing while protecting occupants from unintended fold, trap or thermal injury. It is a **logical ECU function hosted in `ZCU-RL` / `ZCU-RR`**, not a separate metal enclosure; persistent LIN smart edge nodes may carry the local fold motor H-bridge, heater power stage and Hall/latch sensors, while the zone MCU runs the safety-relevant control SWCs *[Ref 3, Ref 12]*. The ECU never inhibits emergency crash unlock or rear belt/airbag decisions owned by `ECU-CH-SRS` and `ECU-BD-BCM`.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-SCM-R`, Seat Control Module — Rear, `WEB-B`, `ZCU-RL / ZCU-RR`, `S32K3`, `LIN, CAN FD`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-RL` or `ZCU-RR` zonal MCU; catalogue `S32K3`-class MCU plus LIN smart seat edge nodes and smart high-side eFuse channels *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 7, Ref 8, Ref 9, Ref 10]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; published power-window HARA yields ASIL A for unintended closing, so rear fold/trap ASIL requires OEM confirmation; safe state = fold motor stopped with latch held or reversed, heater eFuse open, occupancy marked INVALID | [Ref 4], [Ref 12], web-evidence G-03 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 11]*; rear heater pair 80 W, fold motor peak 12 A *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*, eFuse channel <10 µA, low-Iq LDO <3 µA *[Ref 13]* | [Ref 11, Ref 13], rest *(illustrative)* |
| Thermal envelope | Seat edge-node ambient -40 to 85 degC; heater mat NTC cut-out at 48 degC and derate from 42 degC, eFuse thermal foldback *(illustrative)* | *(illustrative)* |
| Timing envelope | Fold H-bridge cut-off <=20 ms and trap reversal command <=100 ms from threshold crossing *(assumption)*; LIN 19.2 kbit/s slot 20 ms, frame timeout 150 ms, CAN FD 50 ms cycle / 300 ms timeout *(illustrative)*; wake qualification 10 ms and sleep delay 2–5 s *(assumption)* | *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-SCM-R` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Conditional.** If OEM HARA sets fold-trap FTTI below 20 ms, a local latch comparator and H-bridge cut-off in the seat edge node provide the fast path; otherwise ZCU-hosted control with 20 ms cut-off is sufficient *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Rear-seat LIN bus, eFuse groups, CAN FD zone access and occupancy aggregation reside in `ZCU-RL` / `ZCU-RR`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Cabin comfort policy, power-mode arbitration and signed OTA campaigns run on `HPC-CENTRAL`; rear seat SWCs consume protected commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ECU-BD-SCM-D` / `ECU-BD-SCM-P` and peer `ZCU-FL` mirror heater shed state and seat-fold authorization; loss of zone heartbeat freezes actuators and holds last safe latch state. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The smart seat node is treated as an intelligent actuator with documented hardware safe state and HSI, not a recertification boundary. |

**Gate path:** `G2` primary + `G1` conditional local fold cut-off + `G4` peer state mirroring; matches canonical `G2 + G1` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-SCM-R` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Rear bench heater only; fold disabled; occupancy reported as two-zone pressure mat | Fold SWC inhibited by coding; two heater channels; no rear recline motor |
| `VAR-PSUV-001` | 60/40 split fold, recline, heated rear outboard seats, rear occupancy classification | Four heater channels; dual fold latches; Hall end-stop learn; LIN NADs variant-generated |
| `VAR-CVAN-001` | Reinforced rear heater duty, no fold; 24 V option load-shed policy | 24 V eFuse trip curve and higher NTC derate margin; fold eFuse disabled |

Variant coding is authenticated NVM with CRC and monotonic version; invalid coding disables fold and heater actuators and reports occupancy INVALID (`REQ-SCMR-CF-001`).

---

## 2. Use-Case Catalogue (`UC-SCMR-*`)

ASIL, budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SCMR-01` | Rear seat heating with stepped thermal derate | Heater switch or HMI request; KL15 RUN; battery above shed threshold | `HPC-CENTRAL`, `ZCU-RL/RR`, `ECU-BD-SCM-R` | ASIL B (thermal injury) | Closed-loop NTC regulation; derate at 42 degC and cut at 48 degC *(illustrative)*; crank dip sheds rear heater before exterior lighting | `REQ-BD-SEAT-HEAT`, `REQ-BD-EN-004` |
| `UC-SCMR-02` | Rear seat fold / unfold with obstruction and trap reversal | Fold release or remote fold command; standstill or low speed *(assumption)* | `ECU-BD-SCM-R`, `SWC-BD-SEAT-FOLD`, LIN smart fold node | ASIL B *(illustrative pending OEM HARA)* | Hall position and latch state supervision; H-bridge cut-off <=20 ms and reversal <=100 ms *(assumption)* on trap current; motor stopped on stall | `REQ-BD-SCM-R`, web-evidence G-03 |
| `UC-SCMR-03` | Rear occupancy detection and restraint hand-off | KL15 RUN; pressure/ultrasonic mat stabilised | `ECU-BD-SCM-R`, `ECU-CH-SRS`, `ECU-BD-BCM` | ASIL B *(illustrative; SRS consumer governs final ASIL)* | `OccupancyState` with validity and confidence published over E2E CAN FD; INVALID sentinel on self-test fail or contamination | `REQ-BD-SCM-R`, `REQ-BODY-SYS-007` |
| `UC-SCMR-04` | eFuse trip, LIN timeout and crank load-shed limp-home | Short circuit, node timeout, ISO 16750-2 crank dip | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-BD-SCM-R` | ASIL B availability / QM comfort | Per-channel eFuse latch-off and Dem DTC snapshot; fold frozen in safe latch state; heater inhibited; recovery only after authenticated reset | `REQ-BD-EN-003`, `REQ-BD-DI-003` |
| `UC-SCMR-05` | Diagnostics, EOL learn and signed software rollback | Authorised tester via DoIP/UDS or LIN gateway; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-RL/RR` | QM / security-critical | `0x27`/`0x29` gated `0x2E` coding and `0x31` fold end-stop / heater NTC learn; RXSWIN verified on rollback; UDSonLIN `0x3C`/`0x3D` to leaf NADs | `REQ-BD-DI-004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-FN-001` | SYS.2 | On a valid `SeatFoldCmd` the ECU shall drive the rear backrest fold/unfold sequence with dual Hall position feedback and latch confirmation, reversing or stopping on obstruction before reaching the full-closed trap zone. | Prevent crushing and unintended seat collapse | ASIL B *(illustrative)* / P0 | `REQ-BD-SCM-R`, `UC-BD-14`, [Ref 4] | Bench force/position trace plus fault injection | `UC-SCMR-02` |
| `REQ-SCMR-FN-002` | SWE.1 | The ECU shall regulate each rear heater channel against NTC feedback with closed-loop derate and shall shut the channel off on sensor open/short or over-temperature. | Prevent burns and harness damage | ASIL B *(illustrative)* / P1 | `REQ-BD-SEAT-HEAT`, `REQ-BD-EN-003` | Thermal chamber plus NTC fault injection | `UC-SCMR-01` |
| `REQ-SCMR-FN-003` | SWE.1 | The ECU shall publish rear `OccupancyState`, confidence and validity to `ECU-CH-SRS` and `ECU-BD-BCM` and shall never assert a positive occupancy classification from an unverified or self-test-failing sensor. | Avoid false restraint decisions | ASIL B *(illustrative)* / P0 | `REQ-BD-SCM-R`, `REQ-BODY-SYS-007` | Pressure-mat HIL plus invalid-sentinel injection | `UC-SCMR-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-PT-001` | SYS.2 | Fold obstruction detection-to-H-bridge cut-off shall be <=20 ms and reversal command <=100 ms from confirmed threshold crossing *(assumption)*, validated against calibrated trap-force traces. | Bound trap exposure | ASIL B *(illustrative)* / P0 | `REQ-BD-SCM-R`, web-evidence G-03 | Current/Hall bench trace with instrumented rod | `UC-SCMR-02` |
| `REQ-SCMR-PT-002` | SWE.2 | Rear LIN sub-bus shall operate at 19.2 kbit/s *(illustrative)* with 20 ms command slots, 150 ms frame timeout and 20 ms debounce; CAN FD status cycle shall be 50 ms with 300 ms timeout *(illustrative)*. | Deterministic smart-node supervision | ASIL B / QM *(illustrative)* / P1 | `REQ-BD-IF-003`, [Ref 2, Ref 3] | Bus schedule timing and counter-skip injection | `UC-SCMR-01`, `UC-SCMR-04` |
| `REQ-SCMR-PT-003` | SWE.3 | Parked quiescent current of the always-on zone/sensor path allocated to `ECU-BD-SCM-R` shall target <100 µA per 12 V ECU *(sourced target)* with eFuse channel <10 µA and low-Iq LDO <3 µA, verified by LV 124 E-19 after 2 h soak. | Prevent battery drain over vehicle stand time | QM / P0 | `REQ-BD-PT-004`, [Ref 13] | Microampere sleep-current bench after 2 h soak | `UC-SCMR-04` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-SF-001` | SYS.1 | Safety Goal: prevent unintended rear seat fold or trap injury and rear-seat heater thermal injury under single-point faults, reaching motor-stop/reverse or heater-off safe state within FTTI *(illustrative pending OEM HARA and DFA)*. | HARA-derived item safety goal | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-001`, [Ref 4, Ref 12] | HARA, FTA, FMEDA and bench fault injection | `UC-SCMR-01`, `UC-SCMR-02` |
| `REQ-SCMR-SF-002` | SYS.2 | TSR: any Hall/latch contradiction, trap-current threshold, LIN timeout, eFuse trip, NTC plausibility fault or watchdog expiry shall cut the affected H-bridge or heater output, freeze fold state and report a Dem event; occupancy shall be forced INVALID on sensor fault. | Deterministic safe-state transition | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 4] | Motor stall, short-circuit and ADC fault injection | `UC-SCMR-02`, `UC-SCMR-03`, `UC-SCMR-04` |
| `REQ-SCMR-SF-003` | SWE.1 | SSR: fold enable and heater enable shall use dual-inverted storage with independent compare, E2E state-machine gating and independent watchdog supervision; ASIL runnables shall be temporally and spatially partitioned from QM comfort runnables for freedom from interference. | Independence and FFI per ISO 26262 Part 6 practice | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5, Ref 12] | Unit fault injection plus OS timing-partition test | `UC-SCMR-01`, `UC-SCMR-02` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-SE-001` | SYS.2 | `SeatFoldCmd`, `SeatHeatCmd` and `OccupancyState` CAN FD I-PDUs shall carry AUTOSAR E2E Profile 2 CRC, counter and Data-ID with SecOC MAC on fold commands; invalid MAC or replay shall be rejected without actuation and logged. | Prevent forged fold/thermal commands | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and replay HIL | `UC-SCMR-02` |
| `REQ-SCMR-SE-002` | SWE.1 | `0x2E` writes to fold-trap thresholds, heater derate curves and occupancy calibration, plus `0x31` EOL routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 6, Ref 14] | Negative-response and rollback test | `UC-SCMR-05` |
| `REQ-SCMR-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, unexpected SOME/IP-SD offers and LIN NAD spoofing, and forward security events to `ECU-SY-SEC` without exposing key material; OTA rollback shall verify per-approval RXSWIN. | Bound diagnostic, service and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 14, Ref 15] | Fuzz test on DoIP, SOME/IP-SD and LIN NAD plus rollback trial | `UC-SCMR-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with hierarchical ZCU ↔ DCU ↔ seat-node gateway routing. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 9, Ref 16] | UDS conformance and multi-frame UDSonLIN gateway test | `UC-SCMR-05` |
| `REQ-SCMR-DI-002` | SWE.1 | On any fold, heater or occupancy fault the ECU shall store a DTC with snapshot of battery voltage, eFuse current, NTC temperature, Hall position and last valid `SeatFoldCmd` *(illustrative)*, and inhibit the affected actuator. | Field root cause and safe recovery | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-003`, [Ref 9] | Fault injection plus DTC snapshot check | `UC-SCMR-02`, `UC-SCMR-04` |
| `REQ-SCMR-DI-003` | SWE.3 | `0x31` RoutineControl shall cover fold end-stop learn, Hall zero-point learn, heater NTC saturation check and occupancy mat offset learn, storing pass/fail plus CRC in NVM; actuator routines are inhibited above 5 km/h and with rear seat occupied *(illustrative)*. | Traceable EOL calibration with safety interlock | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 9] | EOL HIL plus speed/occupancy interlock test | `UC-SCMR-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set fold availability, heater channel count and occupancy zones; invalid CRC disables fold and heater outputs. | One binary family across variants | QM / ASIL B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-SCMR-05` |
| `REQ-SCMR-CF-002` | SWE.2 | Market coding shall select 12 V or 24 V load-shed policy and trap-threshold calibration sets without modifying safety mechanism source code; LIN NADs and LDF schedules shall be variant-generated. | Regulatory and power policy by data, not forks | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003` | Market-variant bench plus LDF check | `UC-SCMR-04` |
| `REQ-SCMR-CF-003` | SWE.3 | Fold current threshold, stall timeout, heater NTC derate curve and occupancy confidence limits shall be CRC-protected calibration sets with independent default-to-safe values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-SCMR-01`, `UC-SCMR-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-IF-001` | SYS.2 | `SeatFoldCmd`, `SeatHeatCmd`, `OccupancyState`, `FoldPos` and `ShedCommand` shall arrive over CAN FD via `ZCU-RL`/`ZCU-RR` with little-endian byte order, AUTOSAR E2E Profile 2 (CRC, counter, Data-ID) and SecOC MAC on fold commands *(illustrative)*. | Protected deterministic zone command transport | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 7, Ref 8] | Bus trace plus E2E/SecOC fault injection | `UC-SCMR-02`, `UC-SCMR-03` |
| `REQ-SCMR-IF-002` | SWE.2 | The local LIN 2.2A / ISO 17987 channel to rear seat smart nodes shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D` transport through the ZCU diagnostic gateway. | Low-cost deterministic smart-actuator bus | ASIL B *(illustrative)* / P2 | `REQ-BD-IF-003`, [Ref 2, Ref 3, Ref 16] | LIN schedule timing, checksum injection and NAD fuzz | `UC-SCMR-01`, `UC-SCMR-05` |
| `REQ-SCMR-IF-003` | SWE.1 | The ECU shall publish `FoldLatchState`, `HeaterFaultBitmap`, `OccupancyState` and `RearSeatShedAck` to `ECU-BD-BCM`, `ECU-CH-SRS` and `HPC-CENTRAL` over E2E-protected CAN FD / SOME-IP gateway with a 100 ms *(illustrative)* heartbeat; heartbeat loss shall freeze fold motion. | Closed-loop status without stale-command hazards | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-SCMR-02`, `UC-SCMR-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SCMR-EN-001` | HWE | Zone and seat-node electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 electrical tests and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 11] | ISO 16750-2 bench plus EMC chamber | `UC-SCMR-04` |
| `REQ-SCMR-EN-002` | HWE | Smart eFuse channels shall combine adjustable current trip, I2t wire protection and analog current sense bound to wire gauge and inrush; hardware comparator shall cut the fold H-bridge on overcurrent without MCU intervention *(threshold illustrative)*. | Prevent harness fire and trap overforce | ASIL B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, [Ref 12] | Short-circuit bench plus I2t curve verification | `UC-SCMR-02`, `UC-SCMR-04` |
| `REQ-SCMR-EN-003` | SYS.2 | During cold-crank dip the zone shall shed rear seat heating and comfort loads first while retaining exterior lighting and restraint communication; parked state shall meet <100 µA per 12 V ECU *(sourced target)* and wake on LIN 250 µs–5 ms pulse or local switch. | Preserve start capability and stand-time battery margin | ASIL B availability / QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 2, Ref 13] | Crank-profile HIL plus LV 124 E-19 sleep measurement | `UC-SCMR-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMR-001` | Rear seat comfort, fold trap protection, heater thermal safety and occupancy reporting intent across variants | `ATP-SCMR-001` (Acceptance Test Plan) | Occupant safety, comfort acceptance, variant coverage | `REQ-BD-SCM-R`, `REQ-BD-SEAT-HEAT`, [Ref 4] | **Status**: Approved |
| `SYS.1` | `SYS1-SCMR-001` | Vehicle safety goal: prevent unintended rear fold/trap and thermal injury under single-point faults, ASIL B *(illustrative)* | `ATP-SCMR-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, DFA with SRS and power domain | `REQ-SCMR-SF-001`, [Ref 4, Ref 12] | **Status**: Approved |
| `SYS.2` | `SYS2-SCMR-001` | Allocation to `ZCU-RL`/`ZCU-RR`, LIN smart nodes, eFuse groups, TSR and safe states | `STP-SCMR-001` (System Integration Test Plan) | Bus fault injection, peer shed failover, timing budget | `REQ-SCMR-SF-002`, `REQ-SCMR-PT-001` | **Status**: Approved |
| `HWE` | `HWE-SCMR-001` | Smart eFuse, H-bridge, Hall/latch sensors, heater mat NTC, LIN transceiver, local comparator | `STP-SCMR-002` (Hardware Integration Test Plan) | ISO 16750-2, I2t trip, stall cut-off, LV 124 E-19 | `REQ-SCMR-EN-001`, `REQ-SCMR-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMR-001` | Software requirements and SSR: fold enable interlocks, heater derate, occupancy validity, dual-inverted storage | `ITP-SCMR-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, FFI | `REQ-SCMR-FN-001`, `REQ-SCMR-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-SCMR-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule and calibration interfaces | `ITP-SCMR-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-SCMR-IF-001`, `REQ-SCMR-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMR-001` | Module detailed design: runnables, state machines, debounce, trap discriminator, return codes | `UTP-SCMR-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-SCMR-PT-002`, `REQ-SCMR-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMR-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable, E2E guard before H-bridge write | `UTP-SCMR-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-SCMR-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-SCMR-001` | HARA, FTA, FMEDA and DFA for fold trap, heater burn, false occupancy and common power/eFuse causes | Feeds `SYS1-SCMR-001` Safety Goal and `SYS2-SCMR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-SCMR-001` | System requirements and technical safety concept for `ECU-BD-SCM-R` | Traces `DOM-SCMR-001` → `HWE-SCMR-001` / `SWE1-SCMR-001` | System review plus `STP-SCMR-001` | **Status**: Approved |
| `ARCH-SCMR-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-SCMR-001`; `**Implements**: REQ-SCMR-IF-001, REQ-SCMR-IF-002` | `ITP-SCMR-002` | **Status**: Approved |
| `MOD-SCMR-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-SCMR-001`; `**Implements**: REQ-SCMR-FN-001..003, REQ-SCMR-DI-002..003` | `UTP-SCMR-001` | **Status**: Approved |
| `TRACE-SCMR-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` fold and heater availability → `SYS.2` command arbitration → `SWE.1` trap and NTC predicates → `SWE.3` runnable state machines → `SWE.4` guarded H-bridge writes | `ATP-SCMR-001`, `ITP-SCMR-001`, `UTP-SCMR-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-SCMR-002`, `HAZ-SCMR-001`, `UTP-SCMR-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20/150/300 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-SCMR-001`, `ITP-SCMR-002` |
| Hardware and domain | `DOM` rear comfort → `SYS.1` trap/thermal safety → `SYS.2` `ZCU-RL/RR` placement G2+G1 → `HWE` eFuse/Hall/NTC HSI | `STP-SCMR-002`, [Ref 11, Ref 12, Ref 13] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-SCMR-001`, `SYS2-SCMR-001`, `HWE-SCMR-001` and `REQ-SCMR-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    CENT["HPC-CENTRAL comfort policy coding and OTA"]
    BCM["ECU-BD-BCM power mode and shed authority"]
    SRS["ECU-CH-SRS restraint consumer"]
    COL["ECU-BD-COL rear switch input"]
  end
  subgraph ZRL["G2 ZCU-RL or ZCU-RR and G4 peers"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-SEAT-FOLD fold and trap control"]
    SWC2["SWC-BD-SEAT-HEAT heater regulation"]
    SWC3["SWC-BD-OCCUP rear occupancy classification"]
    SWC4["SWC-BD-DIAG fault limp-home and diagnostics"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse group and current sense"]
  end
  subgraph EDGE["Persistent smart rear seat edge nodes"]
    FOLD["Fold motor H-bridge Hall and latch sensors"]
    HEAT["Heater mat NTC and power switch"]
    MAT["Rear occupancy pressure or ultrasonic mat"]
  end
  PEER["G4 ZCU-FL SCM-D and SCM-P peer shed mirror"]
  CENT --> CANFD
  BCM --> CANFD
  COL --> CANFD
  PEER <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC2
  RTE --> SWC3
  RTE --> SWC4
  SWC4 --> SWC1
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC1 --> LIN
  SWC2 --> EFUSE
  SWC4 --> EFUSE
  LIN --> FOLD
  LIN --> HEAT
  EFUSE --> HEAT
  EFUSE --> FOLD
  MAT --> LIN
  FOLD --> LIN
  HEAT --> LIN
  SWC3 --> CANFD
  SWC4 --> CANFD
  CANFD --> SRS
```

### Diagram 2 — Power and signal path with redundancy topology (HWE / G1 / G4)

Traces `REQ-SCMR-EN-002`, `REQ-SCMR-EN-003`, `REQ-SCMR-SF-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and wake unit"]
  SBC --> MCU["Zonal MCU ASIL B partition"]
  KL30 --> EF1["Rear heater eFuse with I2t"]
  KL30 --> EF2["Fold motor eFuse with I2t"]
  MCU -->|"LIN command and enable"| NODE["Smart seat edge node"]
  EF1 --> HEAT["Rear heater mat"]
  EF2 --> NODE
  NODE --> HBR["Local H-bridge and hardware comparator"]
  HBR --> MOTOR["Fold recline motor"]
  HEAT --> NTC["NTC and current sense feedback"]
  MOTOR --> HALL["Hall and latch feedback"]
  NTC --> NODE
  HALL --> NODE
  NODE -->|"checksum and counter"| MCU
  EF1 -->|"analog current sense"| MCU
  EF2 -->|"analog current sense"| MCU
  COMP["Independent trap comparator"] -->|"hardware cut-off"| HBR
  HALL --> COMP
  PEER["G4 peer ZCU state mirror"] <-->|"CAN FD heartbeat"| MCU
  SBC -->|"undervoltage reset"| MCU
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-SCMR-FN-001`, `REQ-SCMR-FN-002`, `REQ-SCMR-SF-002`, `REQ-SCMR-EN-003`.

```mermaid
flowchart TD
  CMD["Receive SeatFoldCmd SeatHeatCmd ShedCommand and occupancy raw"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| SAFE["Cut H-bridge and heater outputs mark occupancy INVALID"]
  E2E -->|"Valid"| SHED{"Crank shed or eFuse trip active"}
  SHED -->|"Yes"| HEATOFF["Shed rear heater first fold frozen"]
  SHED -->|"No"| OCC{"Occupancy self-test and plausibility OK"}
  OCC -->|"No"| INV["Publish OccupancyState INVALID and inhibit fold"]
  OCC -->|"Yes"| FOLD{"Trap current Hall contradiction or stall"}
  FOLD -->|"Yes"| REV["Hardware cut-off then reverse and DTC snapshot"]
  FOLD -->|"No"| THERM{"NTC below derate threshold and supply OK"}
  THERM -->|"No"| DERATE["Derates or switch off heater channel"]
  THERM -->|"Yes"| APPLY["Apply fold motion and heater duty cycle"]
  APPLY --> FB["Read Hall latch NTC and eFuse current"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and inhibit actuator"]
  CONF -->|"Yes"| PUB["Publish FoldLatchState HeaterFaultBitmap OccupancyState"]
  SAFE --> DIAG
  HEATOFF --> PUB
  INV --> PUB
  REV --> DIAG
  DERATE --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: fold trap reversal and diagnostics (SYS.2 / SWE.2)

Realises `REQ-SCMR-PT-001`, `REQ-SCMR-SE-001`, `REQ-SCMR-SF-002`, `REQ-SCMR-DI-002`.

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM fold authority
  participant ZCU as ZCU-RL CAN FD gateway
  participant FOLD as SWC-BD-SEAT-FOLD
  participant NODE as Smart rear seat edge node
  participant DIAG as SWC-BD-DIAG
  BCM->>ZCU: SeatFoldCmd Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>FOLD: RTE command with E2E check status
  alt E2E valid and occupancy plausible
    FOLD->>NODE: LIN fold enable and direction with payload counter
    NODE->>NODE: Drive H-bridge and sample Hall latch and motor current
    NODE-->>FOLD: Position counter latch status and current
    FOLD-->>ZCU: FoldLatchState and FoldPos
  else Trap current or Hall contradiction
    NODE->>NODE: Hardware comparator cut-off within 20 ms
    NODE-->>FOLD: Trap flag and current snapshot
    FOLD->>NODE: Reverse command within 100 ms
    FOLD->>DIAG: Report fold trap Dem event
    DIAG->>ZCU: DTC B2217-04 snapshot and fold inhibit
    ZCU->>BCM: Fold aborted status
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-SCMR-EN-003`, `REQ-SCMR-SF-002`, `REQ-SCMR-PT-003`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "IDLE_MONITOR" as IDLE
  state "HEATER_REGULATE" as HEAT
  state "FOLD_ACTIVE" as FOLD
  state "TRAP_REVERSE" as REVERSE
  state "THERMAL_DERATE" as DERATE
  state "LIMP_HOME_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or local switch
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> IDLE: Power mode RUN and auth valid
  INIT --> LIMP: NVM CRC or self-test failure
  IDLE --> HEAT: SeatHeatCmd valid and not shed
  IDLE --> FOLD: SeatFoldCmd valid standstill and unoccupied
  FOLD --> REVERSE: Trap current or Hall contradiction
  REVERSE --> IDLE: Reversal travel complete and DTC stored
  HEAT --> DERATE: NTC above derate threshold
  DERATE --> HEAT: Temperature recovered
  DERATE --> IDLE: Cut-out threshold reached
  IDLE --> LIMP: E2E SecOC LIN timeout or eFuse trip
  HEAT --> LIMP: NTC short or heater overcurrent
  FOLD --> LIMP: Stall or latch fault
  LIMP --> IDLE: Fault cleared and authenticated reset
  IDLE --> SERVICE: Tester present speed under 5 km/h and unoccupied
  SERVICE --> IDLE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  IDLE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `SeatFoldCmd` | `ECU-BD-BCM` / `HPC-CENTRAL` → `ZCU-RL/RR` → `ECU-BD-SCM-R` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 8]* | 50 ms / 300 ms | Freeze fold, hold latch safe state |
| `SeatHeatCmd`, `ShedCommand` | `HPC-CENTRAL`, `ECU-EN-PWR` → `ECU-BD-SCM-R` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Heater off |
| `OccupancyState`, `OccupancyValidity` | `ECU-BD-SCM-R` → `ECU-CH-SRS` / `ECU-BD-BCM` | CAN FD E2E Profile 2, gateway SOME/IP | 50 ms / 300 ms | INVALID sentinel, no restraint assertion |
| `FoldLatchState`, `FoldPos`, `HeaterFaultBitmap` | `ECU-BD-SCM-R` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Report fault, inhibit actuator |
| `FoldMotorCmd`, `HeaterDutyCmd`, `OccupancyRaw` | `ECU-BD-SCM-R` → LIN smart edge nodes | LIN 2.2A / ISO 17987, 19.2 kbit/s, checksum + payload counter | 20 ms / 150 ms | Edge-node hardware safe state (H-bridge off) |
| `RearSeatShedAck`, `PeerShedMirror` | `ECU-BD-SCM-R` ↔ `ZCU-FL` / `SCM-D` / `SCM-P` | CAN FD E2E Profile 2 | 100 ms / 300 ms | Treat peer loss as shed active |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-RL/RR` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 9, Ref 16]* | P2 50 ms, P2* 5000 ms, S3 5000 ms *(standard)* | Deny writes, preserve safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, Hall, NTC, eFuse sense) | 10 ms | Highest | ASIL B | 1.0 ms | `SWC-BD-SEAT-FOLD`, `SWC-BD-DIAG` |
| `20ms_FoldControl` (trap discriminator, H-bridge command) | 20 ms | High | ASIL B | 1.8 ms | `SWC-BD-SEAT-FOLD` |
| `50ms_HeaterAndOccupancy` (NTC loop, mat classification) | 50 ms | Medium | ASIL B / QM | 2.0 ms | `SWC-BD-SEAT-HEAT`, `SWC-BD-OCCUP` |
| `20ms_LinSeatTx` (LIN schedule slot) | 20 ms | High | ASIL B / QM | 1.0 ms | `SWC-BD-SEAT-FOLD`, `SWC-BD-SEAT-HEAT` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-DIAG` |
| Background (NVM, calibration CRC, sleep coordination) | Event | Lowest | QM | 2.5 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 72 KB flash and 18 KB RAM *(illustrative)* within the `ZCU-RL`/`ZCU-RR` ASIL B partition; static allocation only, no heap.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-SEAT-FOLD`, `SWC-BD-SEAT-HEAT`, `SWC-BD-OCCUP`, `SWC-BD-DIAG`). All cycles, thresholds, currents, Hall counts and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless explicitly tied to a numbered reference.

### 6.1 `SWC-BD-SEAT-FOLD` — Rear Fold, Recline and Trap Protection

**Role / ASIL:** ASIL B *(illustrative)*. **Status**: Approved · `**Implements**: REQ-SCMR-FN-001, REQ-SCMR-PT-001, REQ-SCMR-SF-002, REQ-SCMR-SF-003`. AUTOSAR CP partition: ASIL B runnable group on `20ms_FoldControl`, RTE ports `SeatFoldCmd`, `FoldEnable`, `FoldMotorCmd`, `FoldPos`, `TrapEvent`.

#### Diagram 6 — `SWC-BD-SEAT-FOLD` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE SeatFoldCmd and E2E status"] --> GATE["E2E SecOC and dual-inverted enable gate"]
  LATCH["Latch and Hall input"] --> PL["Position and latch plausibility"]
  CUR["Motor current and trap comparator"] --> TRAP["Trap discriminator"]
  GATE --> ARB["Fold direction arbiter"]
  PL --> ARB
  TRAP --> ARB
  ARB --> OUT["RTE FoldMotorCmd and LIN payload counter"]
  ARB --> DEM["Dem trap and stall events"]
  ARB --> SAFE["Hardware H-bridge cut-off request"]
```

#### Diagram 7 — `SWC-BD-SEAT-FOLD` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Fold request received"] --> OK{"E2E SecOC and enable OK"}
  OK -->|"No"| CUT["Cut H-bridge and report Dem event"]
  OK -->|"Yes"| INTERLOCK{"Standstill speed under 5 km/h and unoccupied"}
  INTERLOCK -->|"No"| DENY["Reject fold command"]
  INTERLOCK -->|"Yes"| MOVE{"Current and Hall within calibrated window"}
  MOVE -->|"No"| REV["Cut H-bridge within 20 ms then reverse within 100 ms"]
  MOVE -->|"Yes"| DONE{"End-stop and latch confirmed"}
  DONE -->|"No"| MOVE
  DONE -->|"Yes"| HOLD["Hold latch and publish FoldLatchState"]
  CUT --> DENY
  REV --> DENY
```

#### Diagram 8 — `SWC-BD-SEAT-FOLD` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant RTE as AUTOSAR RTE
  participant FOLD as SWC-BD-SEAT-FOLD
  participant NODE as Smart fold edge node
  participant DEM as Dem and FiM
  RTE->>FOLD: SeatFoldCmd with E2E_OK and SecOC_OK
  FOLD->>FOLD: Check dual-inverted enable and interlock
  FOLD->>NODE: FoldMotorCmd with counter and checksum
  NODE-->>FOLD: Hall position latch state motor current
  alt Current over trap threshold
    NODE->>NODE: Hardware comparator cut-off
    FOLD->>NODE: Reverse direction command
    FOLD->>DEM: Report B2217-04 with snapshot
    DEM-->>RTE: FiM inhibit fold until reset
  else Position reached
    FOLD->>RTE: FoldLatchState LATCHED
  end
```

### 6.2 `SWC-BD-SEAT-HEAT` — Rear Heater Regulation and Thermal Derate

**Role / ASIL:** ASIL B *(illustrative thermal injury)*. **Status**: Approved · `**Implements**: REQ-SCMR-FN-002, REQ-SCMR-EN-002, REQ-SCMR-CF-003`. AUTOSAR CP partition: ASIL B monitor with QM duty-cycle calculation; RTE ports `SeatHeatCmd`, `NtcTemp`, `EFuseCurrent`, `HeaterDutyCmd`, `HeaterFaultBitmap`.

#### Diagram 9 — `SWC-BD-SEAT-HEAT` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE SeatHeatCmd and ShedCommand"] --> ARB["Heater setpoint arbiter"]
  NTC["NTC temperature and plausibility"] --> DER["Derate curve and cut-out guard"]
  CUR["eFuse analog current sense"] --> OCP["Overcurrent and open-load detector"]
  ARB --> PWM["Duty cycle limiter"]
  DER --> PWM
  OCP --> PWM
  PWM --> OUT["RTE HeaterDutyCmd to LIN and eFuse"]
  PWM --> DIAG["Dem heater fault events"]
```

#### Diagram 10 — `SWC-BD-SEAT-HEAT` decision flowchart (SWE.3)

```mermaid
flowchart TD
  REQ["Heater level request"] --> GATE{"Shed inactive and supply in range"}
  GATE -->|"No"| OFF["Set heater duty zero and store shed ack"]
  GATE -->|"Yes"| NTC{"NTC plausible and below 42 degC"}
  NTC -->|"No"| FAULT["Force duty zero report NTC fault"]
  NTC -->|"Yes"| ABOVE{"NTC above 42 degC"}
  ABOVE -->|"Yes"| DERATE["Stepwise duty derate toward cut-out at 48 degC"]
  ABOVE -->|"No"| OC{"eFuse current within window"}
  OC -->|"No"| TRIP["Inhibit channel and report overcurrent or open load"]
  OC -->|"Yes"| APPLY["Apply bounded PWM duty and CRC-checked calibration"]
  DERATE --> ABOVE
```

#### Diagram 11 — `SWC-BD-SEAT-HEAT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant HMI as HPC-CENTRAL comfort HMI
  participant HEAT as SWC-BD-SEAT-HEAT
  participant EFUSE as Smart eFuse channel
  participant NODE as Smart heater edge node
  participant DEM as Dem and FiM
  HMI->>HEAT: SeatHeatCmd level 2 over CAN FD E2E
  HEAT->>EFUSE: Read analog current sense and trip status
  EFUSE-->>HEAT: Current nominal and no trip
  HEAT->>NODE: LIN HeaterDutyCmd with counter
  NODE-->>HEAT: NTC temperature and channel current
  alt NTC above 42 degC
    HEAT->>NODE: Reduced duty cycle step
    HEAT->>DEM: Report thermal derate event
  else NTC open or short
    HEAT->>EFUSE: Request channel latch-off
    HEAT->>DEM: Report B2217-02 with snapshot
  end
```

### 6.3 `SWC-BD-OCCUP` — Rear Occupancy Classification and Validity Gate

**Role / ASIL:** ASIL B *(illustrative; safety decision in SRS/BCM consumer)*. **Status**: Approved · `**Implements**: REQ-SCMR-FN-003, REQ-SCMR-SF-002, REQ-SCMR-IF-003`. AUTOSAR CP partition: ASIL B validity gate around QM classification math; RTE ports `OccupancyRaw`, `SeatBeltState`, `OccupancyState`, `OccupancyValidity`.

#### Diagram 12 — `SWC-BD-OCCUP` block architecture (SWE.2)

```mermaid
flowchart TD
  RAW["LIN pressure and ultrasonic raw channels"] --> CAL["Offset temperature and ageing compensation"]
  SELF["Optical or electrical self-test status"] --> VAL["Plausibility and validity gate"]
  CAL --> CLASS["Empty child adult classifier"]
  CLASS --> VAL
  VAL --> PUB["RTE OccupancyState and validity"]
  VAL --> DEM["Dem stuck and saturation events"]
```

#### Diagram 13 — `SWC-BD-OCCUP` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Acquire mat channels"] --> SELF{"Self-test and supply OK"}
  SELF -->|"No"| INVALID["Publish INVALID sentinel and report DTC"]
  SELF -->|"Yes"| SAT{"Channels within calibrated range"}
  SAT -->|"No"| INVALID
  SAT -->|"Yes"| STUCK{"Signal varies over calibrated window"}
  STUCK -->|"No"| INVALID
  STUCK -->|"Yes"| BELT{"Belt and seat-fold plausibility agree"}
  BELT -->|"No"| DEGRADE["Hold last class within frame age then INVALID"]
  BELT -->|"Yes"| CLASS["Classify empty child adult with confidence"]
  CLASS --> PUB["Publish E2E protected OccupancyState"]
```

#### Diagram 14 — `SWC-BD-OCCUP` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant NODE as Occupancy mat LIN responder
  participant OCC as SWC-BD-OCCUP
  participant SRS as ECU-CH-SRS consumer
  participant DEM as Dem and FiM
  NODE->>OCC: LIN raw channel frame with counter and checksum
  OCC->>OCC: Self-test plausibility and saturation checks
  alt Classification valid
    OCC->>SRS: OccupancyState and confidence E2E Profile 2
  else Sensor fault or self-test fail
    OCC->>SRS: OccupancyState INVALID sentinel
    OCC->>DEM: Report B2217-07 with snapshot
    DEM-->>OCC: FiM inhibit adaptive restraint reliance
  end
```

### 6.4 `SWC-BD-DIAG` — Fault, Limp-Home and Diagnostics Supervisor

**Role / ASIL:** QM with ASIL B fault reporting interface *(illustrative)*. **Status**: Approved · `**Implements**: REQ-SCMR-DI-001..003, REQ-SCMR-SE-002..003, REQ-SCMR-PT-003`. AUTOSAR CP partition: Dem/FiM/Dcm/NvM integration, UDSonLIN gateway routing, sleep-current monitor and RXSWIN readout.

#### Diagram 15 — `SWC-BD-DIAG` block architecture (SWE.2)

```mermaid
flowchart TD
  EV["Dem events from fold heat occupancy"] --> FIM["FiM inhibition and safe-state arbiter"]
  UDS["DoIP UDS request and 0x27 or 0x29 gate"] --> DCM["Dcm session and security handler"]
  DCM --> ROUT["0x31 EOL routines and 0x2E coding"]
  DCM --> GW["UDSonLIN 0x3C 0x3D NAD gateway"]
  FIM --> NVM["NvM snapshot CRC and RXSWIN"]
  ROUT --> NVM
  GW --> NODE["LIN smart seat responders"]
  FIM --> PUB["Status PDU and telltale request"]
```

#### Diagram 16 — `SWC-BD-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  EV["Fault event or diagnostic request"] --> AUTH{"0x27 or 0x29 authorisation valid"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log security event"]
  AUTH -->|"Yes"| INTERLOCK{"Speed under 5 km/h and seat unoccupied"}
  INTERLOCK -->|"No"| NRC2["Return NRC 0x22 and inhibit actuator routine"]
  INTERLOCK -->|"Yes"| CRC{"Coding calibration and RXSWIN CRC valid"}
  CRC -->|"No"| LIMP["Default-to-safe coding and DTC B2217-09"]
  CRC -->|"Yes"| RUN["Execute 0x31 routine store snapshot and CRC"]
  RUN --> SLEEP{"No activity after sleep delay"}
  SLEEP -->|"Yes"| PARK["Enter parked ultra-low-current state"]
```

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-RL diagnostic gateway
  participant NODE as LIN smart seat responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl fold end-stop learn
  DCM->>DCM: Check standstill unoccupied and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to seat NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage for fold/heater enables; E2E and SecOC status are checked before any H-bridge or eFuse register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-SCMR-001: defensive rear seat actuator guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint8_t  direction;
    uint8_t  counter;
    uint16_t crc;
    uint16_t data_id;
} SeatFoldCmdType;

static uint32_t g_fold_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_fold_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean SCMR_IsSafeFoldEnable(void) {
    return ((g_fold_enable_primary == 0xA55A5AA5U) &&
            (g_fold_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType SCMR_ApplyFoldCmd(const SeatFoldCmdType *cmd,
                                        E2E_CheckStatusType e2e_status,
                                        boolean secoc_ok,
                                        boolean trap_detected) {
    Std_ReturnType ret = E_NOT_OK;
    uint8_t dir = SCMR_FOLD_DIR_STOP;
    if ((cmd == NULL_PTR) || (FALSE == SCMR_IsSafeFoldEnable())) {
        Dem_ReportErrorStatus(SCMR_DEM_SAFE_ENABLE_FAIL, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) && (FALSE == trap_detected)) {
        dir = (cmd->direction <= SCMR_FOLD_DIR_MAX) ? cmd->direction : SCMR_FOLD_DIR_STOP;
    } else {
        Dem_ReportErrorStatus(SCMR_DEM_E2E_SECOC_OR_TRAP, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled rear fold channels */
    for (uint8_t i = 0U; i < SCMR_FOLD_CHANNEL_COUNT; ++i) {
        (void)SCMR_WriteHBridge(i, dir);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 9]; UDSonLIN routing follows [Ref 16].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2217-00` | Rear seat aggregate failure | Aggregated ASIL fault | Fold stopped, heater off, occupancy INVALID | `0x19 0x02`, `0x22 0xF190` |
| `B2217-01` | Fold E2E / SecOC / LIN timeout | CRC, counter, Data-ID, MAC, 150 ms | Freeze fold, hold latch | `0x22 0xF197` last valid command |
| `B2217-02` | Heater NTC open / short / saturation | ADC range and dual-sense compare | Channel off and eFuse latch-off | `0x22 0xF198` thermal snapshot |
| `B2217-03` | Heater overcurrent / eFuse I2t trip | eFuse analog current sense | Latch-off channel, shed ack | `0x22 0xF191` supply snapshot |
| `B2217-04` | Fold trap or obstruction reversal | Current threshold and trap comparator | H-bridge cut <=20 ms, reverse <=100 ms | `0x31 0x0301`, `0x22 0xF199` Hall/current |
| `B2217-05` | Fold stall or Hall no-progress | Position delta vs time | Motor off, fold inhibited until reset | `0x31 0x0302`, `0x22 0xF199` |
| `B2217-06` | Fold latch contradiction | Dual latch switch disagree | Hold fold disabled | `0x22 0xF19A` latch bitmap |
| `B2217-07` | Occupancy sensor fault or stuck value | Self-test, saturation, stuck counter | `OccupancyState` INVALID to SRS/BCM | `0x31 0x0303`, `0x22 0xF19B` |
| `B2217-08` | Supply undervoltage / crank dip / watchdog | Voltage monitor + WdgM | Comfort shed, restraint path retained | `0x22 0xF191` |
| `B2217-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-safe coding and inhibits | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / comfort master | Heartbeat timeout 300 ms *(illustrative)* | Freeze fold, heater off | `0x19 0x0A` |

UDS services: `0x10` DiagnosticSessionControl, `0x3E` TesterPresent, `0x28` CommunicationControl, `0x85` ControlDTCSetting, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation *[Ref 9]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP, UDSonCAN and UDSonLIN `0x3C`/`0x3D` with hierarchical ZCU ↔ DCU ↔ seat-node NADs *[Ref 16]*.

---

## Reality Cross-Check

- **Logical function, not a metal box (G-02).** Catalogue `WEB-B` lists `ECU-BD-SCM-R` as `ZCU-RL / ZCU-RR` with `S32K3` and `LIN, CAN FD`. Production rear-seat functions are split between zonal control logic and persistent smart edge nodes carrying heater power stages, fold H-bridges, Hall sensors and occupancy mats. The dossier therefore models `ECU-BD-SCM-R` as a ZCU-hosted logical function supervising smart LIN edge nodes, with G1 conditional local comparator cut-off for trap protection.
- **ASIL is provisional (G-03).** Catalogue `ASIL-B` is *(illustrative pending OEM HARA)*; a published power-window HARA yields ASIL A for unintended closing rather than blanket ASIL B. Rear fold trap, heater burn and false-occupancy safety goals require OEM HARA, FTA, FMEDA and DFA (shared KL30, eFuse group, LIN bus and occupancy supply) before ASIL sign-off. ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs any decomposition of safety requirements, never the safety goal *[Ref 12]*.
- **µA parked current supersedes mA targets (G-01).** Earlier 01c illustrative budgets of <4 mA per ZCU are superseded by sourced <100 µA per 12 V ECU OEM targets, with low-Iq LDO <3 µA, eFuse PAAT channel <10 µA and battery monitor <7 µA; verify with LV 124 E-19 after 2 h soak and budget periodic wake/sampling separately *[Ref 13]*.
- **LIN/UDSonLIN and diagnostics hierarchy (G-10).** LIN 2.2A / ISO 17987 provides checksum, counter, unique NADs, 250 µs–5 ms wake pulse and up to 8-byte frames; ISO 14229-7 defines `0x3C` master request and `0x3D` slave response with the LIN master acting as diagnostic gateway *[Ref 2, Ref 3, Ref 16]*. Where a door DCU is LIN master to leaf nodes, the ZCU must route DoIP/UDS to the DCU rather than addressing every leaf NAD directly.
- **UDS service mapping and OTA (ISO 14229-1:2026).** `0x27` SecurityAccess is seed/key; `0x29` Authentication is certificate/PKI based and is retained in ISO 14229-1:2026 Edition 4. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) require CSMS/SUMS alignment, a dedicated RXSWIN per UN Regulation type approval and verified rollback *[Ref 14, Ref 15]*.
- **Contradictions and open calibration ledger.** (1) Fold safety integrity depends on whether the smart edge node or the ZCU owns the trap loop. (2) Occupancy classification is QM sensor math wrapped by an ASIL validity gate; the SRS consumer owns final restraint decisions. (3) Calibration ledger to close before series release: OEM HARA ASIL and FTTI/EOTTI for trap and thermal injury; trap-force threshold and reversal travel vs test bench; Hall zero and end-stop learn; heater NTC derate/cut-out curves; eFuse I2t vs wire gauge and inrush; crank shed order; LIN schedule, NAD and diagnostic route map; occupancy mat ageing/contamination thresholds; µA sleep allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
9. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
13. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html) and EUR-Lex. [UN Regulation No. 155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) (accessed 2026-12-26).
15. UNECE. [UN Regulation No. 156 official document page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) and [ECE/TRANS/WP.29/2025/142 — 01 series proposal](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
16. ISO. [ISO 14229-7:2022 — Unified diagnostic services, Part 7: UDSonLIN](https://www.iso.org/standard/81381.html) and [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HLD-L](./ecu-bd-hld-l.md).

