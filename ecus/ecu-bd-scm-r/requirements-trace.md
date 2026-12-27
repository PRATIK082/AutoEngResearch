# ECU-BD-SCM-R Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md).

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
