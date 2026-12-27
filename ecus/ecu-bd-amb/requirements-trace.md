# ECU-BD-AMB Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; sourced values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-FN-001` | SYS.2 | On a valid `RgbTheme` command the ECU shall compute gamma-corrected R/G/B setpoints and publish per-zone intensity frames to addressed LIN RGB nodes, preserving zone order and fade continuity. | Consistent cabin ambience across zones | QM / P1 | `REQ-BD-AMB-THEME`, [Ref 13] | LIN bus trace plus optical colour bench | `UC-AMB-01` |
| `REQ-AMB-FN-002` | SWE.1 | The ECU shall synchronise theme transitions with drive-mode, door-ajar and welcome events using bounded fade ramps and shall never assert a safety tell-tale or exterior lamp command. | Protect functional separation from safety functions | QM / P1 | `REQ-BD-THEME-SYNC`, `REQ-BD-SF-003` | HMI SiL plus interface boundary audit | `UC-AMB-02`, `UC-AMB-03` |
| `REQ-AMB-FN-003` | SWE.1 | The ECU shall support an explicit off state and shall turn all ambient channels off on crash or emergency override request from `ECU-BD-BCM` *(assumption)*. | Avoid cabin distraction after crash | QM / P2 | `REQ-BD-IL-DIM`, `UC-BD-22` | Crash-signal HIL | `UC-AMB-02` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-PT-001` | SYS.2 | LIN 2.2A / ISO 17987 channel shall run at 19.2 kbit/s *(illustrative)* with 50 ms theme slots, 150 ms frame timeout and 20 ms fade tick; colour resolution shall support 16,383 colours and 1,023 intensity levels *[Ref 13]*. | Deterministic smooth colour actuation | QM / P2 | `REQ-BD-IF-003`, [Ref 3, Ref 13] | Bus schedule timing and colour-resolution check | `UC-AMB-01` |
| `REQ-AMB-PT-002` | SWE.2 | Parked quiescent current of the `ECU-BD-AMB` path shall target <100 µA per 12 V ECU *(sourced target)* with RGB node standby <10 µA, verified by LV 124 E-19 after 2 h soak; wake on LIN 250 µs–5 ms pulse. | Prevent battery drain and respect normative LIN wake | QM / P0 | `REQ-BD-PT-004`, [Ref 2, Ref 10] | Sleep-current bench and LIN wake-pulse test | `UC-AMB-03` |
| `REQ-AMB-PT-003` | SWE.3 | RGB channel update latency from RTE runnable to LIN frame transmission shall be under 40 ms *(illustrative)* and theme ramp shall be bounded to <=2 s for full-scale change *(illustrative)* to avoid flicker. | Flicker-free user experience | QM / P2 | `REQ-BD-IF-003`, [Ref 13] | Oscilloscope and camera flicker capture | `UC-AMB-01`, `UC-AMB-02` |

### 3.3 Safety requirements (ISO 26262 — QM with FFI controls)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-SF-001` | SYS.1 | No ISO 26262 safety goal is allocated to `ECU-BD-AMB` (QM classification); the zone integration safety concept shall nevertheless bound this function's power, CPU and bus influence so it cannot violate ASIL B exterior-lighting or restraint partitions *(assumption)*. | FFI and dependent-failure control at shared ZCU boundary | QM / ASIL B FFI interface / P0 | `REQ-BD-SF-003`, [Ref 6, Ref 12] | FFI analysis, timing partition and eFuse isolation test | `UC-AMB-04` |
| `REQ-AMB-SF-002` | SYS.2 | TSR (interface-level): any RGB node short circuit, overtemperature or stuck-dominant LIN line shall be isolated by the smart eFuse or LIN driver current limit without disturbing `ZCU-FL` ASIL B power rails or CAN FD communication. | Prevent cascading power or bus failure | QM / ASIL B FFI interface / P0 | `REQ-BD-SF-004`, `REQ-BD-EN-003` | Short-circuit and bus-dominant fault injection | `UC-AMB-04` |
| `REQ-AMB-SF-003` | SWE.1 | SSR: QM ambient runnables shall execute in a time-protected non-ASIL partition with bounded WCET, static buffers and watchdog supervision; no ambient SWC shall write to ASIL B lamp or restraint ports. | Spatial and temporal partitioning per ISO 26262 Part 6 practice | QM / FFI interface / P1 | `REQ-BD-SF-003`, [Ref 5, Ref 6] | OS partition test plus static-call audit | `UC-AMB-02`, `UC-AMB-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-SE-001` | SYS.2 | `RgbTheme` and `AmbientLampCmd` CAN FD / SOME/IP commands shall carry E2E Profile 2 CRC, counter and Data-ID; malformed or replayed frames shall be ignored without altering current theme and logged as a security event. | Prevent spoofed cabin control and bus flood | Security-critical / P2 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 4] | CRC/counter injection and replay HIL | `UC-AMB-01` |
| `REQ-AMB-SE-002` | SWE.1 | `0x2E` writes to theme profiles, RGB calibration and NAD coding, plus `0x31` EOL routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 14] | Negative-response and rollback test | `UC-AMB-05` |
| `REQ-AMB-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing; OTA rollback shall verify per-approval RXSWIN and preserve authenticated theme coding. | Bound diagnostic and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 14] | Fuzz test on DoIP and LIN NAD plus rollback trial | `UC-AMB-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with N_As 1000 ms *(standard)* routed through the ZCU gateway. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 15] | UDS conformance and UDSonLIN multi-frame test | `UC-AMB-05` |
| `REQ-AMB-DI-002` | SWE.1 | On LED channel open/short, overcurrent, overtemperature or LIN timeout the ECU shall store a DTC with snapshot of battery voltage, driver temperature, per-channel current bitmap and active theme ID *(illustrative)*. | Field root cause and channel isolation | QM / P1 | `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-AMB-04` |
| `REQ-AMB-DI-003` | SWE.3 | `0x31` RoutineControl shall cover RGB channel open/short test, gamma-table CRC check and fade learn, storing pass/fail plus CRC in NVM; actuator routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | QM / P1 | `REQ-BD-DI-004`, [Ref 7] | EOL HIL plus speed-inhibit test | `UC-AMB-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set LIN node count, channel map and permitted themes; invalid CRC turns ambient outputs off. | One binary family across variants | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-AMB-05` |
| `REQ-AMB-CF-002` | SWE.2 | Market coding shall select maximum cabin luminance policy and 12 V or 24 V eFuse trip curves without modifying source code; LIN NADs and LDF schedules shall be variant-generated. | Policy by data, not forks | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003` | Market-variant bench plus LDF check | `UC-AMB-04` |
| `REQ-AMB-CF-003` | SWE.3 | Gamma table, derate curve, fade slope and theme palettes shall be CRC-protected calibration sets with independent default-to-off values on invalid NVM. | Deterministic behaviour under corrupt calibration | QM / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-AMB-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-IF-001` | SYS.2 | `RgbTheme`, `AmbientLampCmd`, `DriveModeState`, `WelcomeEvent` and `ShedCommand` shall arrive over CAN FD / SOME-IP gateway via `ZCU-FL` with little-endian byte order and E2E Profile 2 CRC, counter and Data-ID *(illustrative)*. | Protected deterministic command transport | QM / P2 | `REQ-BD-IF-001`, [Ref 4] | Bus trace plus E2E fault injection | `UC-AMB-01`, `UC-AMB-02` |
| `REQ-AMB-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to RGB responder nodes shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 2, Ref 3, Ref 15]*. | Low-cost deterministic LED actuator bus | QM / P2 | `REQ-BD-IF-003`, [Ref 15] | LIN schedule timing and checksum injection | `UC-AMB-01`, `UC-AMB-05` |
| `REQ-AMB-IF-003` | SWE.1 | The ECU shall publish `AmbientStatus`, `AmbientFaultBitmap` and `ShedAck` to `ECU-BD-BCM` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with a 200 ms *(illustrative)* heartbeat; it shall not publish any ASIL B lamp or restraint signal. | Closed-loop status with strict interface boundary | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat and interface audit | `UC-AMB-02`, `UC-AMB-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-EN-001` | HWE | Zone and RGB node electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 9] | ISO 16750-2 bench plus EMC chamber | `UC-AMB-04` |
| `REQ-AMB-EN-002` | HWE | RGB driver shall derate per-channel constant current on junction rise and cut off at 110 degC *(illustrative)*; smart eFuse with I2t wire protection and analog current sense shall isolate a shorted strip without affecting ASIL B eFuse groups. | Prevent LED damage and harness overheating | QM / FFI interface / P1 | `REQ-BD-EN-003`, [Ref 11] | Thermal chamber plus short-circuit bench | `UC-AMB-04` |
| `REQ-AMB-EN-003` | SYS.2 | During cold-crank dip the zone shall shed ambient lighting before exterior lights and restraint paths; parked state shall meet <100 µA per 12 V ECU *(sourced target)* with RGB driver standby <10 µA and LIN go-to-sleep *[Ref 2, Ref 10]*. | Preserve start capability and stand-time battery | QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 10] | Crank-profile HIL plus LV 124 E-19 sleep measurement | `UC-AMB-03`, `UC-AMB-04` |

---
