# ECU-BD-CLIM-Z Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; sourced values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-FN-001` | SYS.2 | On valid zone setpoints the ECU shall compute per-zone target temperatures and air-distribution setpoints and arbitrate them against the defrost override with unconditional safety priority. | Maintain comfort without compromising visibility | ASIL B defrost / QM comfort / P0 | `REQ-BD-HVAC`, `REQ-BD-DEFROST` | Climate chamber HIL plus defrost priority test | `UC-CLIMZ-01`, `UC-CLIMZ-02` |
| `REQ-CLIMZ-FN-002` | SWE.1 | The ECU shall drive 5–8 LIN flap actuators and front/rear blower power stages with closed-loop position feedback, stall detection and recirculation-flap hardware default to fresh-air/defrost on power loss. | Achieve air distribution with deterministic safe position | ASIL B defrost / QM comfort / P0 | `REQ-BD-AIR-DIST`, [Ref 13] | Flap bench plus power-loss safe-position test | `UC-CLIMZ-01`, `UC-CLIMZ-03`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-FN-003` | SWE.1 | The ECU shall publish `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` and `ShedAck` to `ECU-BD-BCM` and `HPC-CENTRAL`, and shall never command exterior lighting or restraint functions. | Closed-loop status with strict interface boundary | QM / ASIL B reporting interface / P1 | `REQ-BD-HVAC`, `REQ-BD-IF-002` | Gateway SiL plus interface audit | `UC-CLIMZ-02`, `UC-CLIMZ-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-PT-001` | SYS.2 | Flap LIN bus shall operate at 19.2–20 kbit/s *(illustrative)* with 20–50 ms command slots, 150 ms frame timeout and 2–5 s full flap travel *[Ref 13]*; setpoint tracking 0.1 K and disturbance rejection 0.3 K are research-controller reference targets *(not a regulatory limit)*. | Deterministic air distribution and comfort quality | QM / P2 | `REQ-BD-IF-003`, [Ref 13] | Bus timing trace plus flap travel bench | `UC-CLIMZ-01` |
| `REQ-CLIMZ-PT-002` | SYS.2 | On a valid defrost request the ECU shall command recirculation OFF and maximum available blower airflow within <=2 s *(assumption)*, with FTTI for visibility loss to be set by OEM HARA. | Bound windscreen fogging exposure | ASIL B *(illustrative)* / P0 | `REQ-BD-DEFROST`, `REQ-BODY-SYS-029` | Defrost step-response chamber test | `UC-CLIMZ-02` |
| `REQ-CLIMZ-PT-003` | SWE.3 | Parked quiescent current of the `ECU-BD-CLIM-Z` path shall target <100 µA per 12 V ECU *(sourced target)* with blower controller standby <10 µA, verified by LV 124 E-19 after 2 h soak. | Prevent battery drain during stand time | QM / P0 | `REQ-BD-PT-004`, [Ref 10] | Sleep-current bench after 2 h soak | `UC-CLIMZ-04` |

### 3.3 Safety requirements (ISO 26262 — defrost visibility)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-SF-001` | SYS.1 | Safety Goal: preserve windscreen defrost and demist capability under single-point faults in the multi-zone climate path, reaching fresh-air defrost airflow within the OEM FTTI *(illustrative pending HARA)*. | HARA-derived visibility goal | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-001`, `REQ-BD-DEFROST`, [Ref 8] | HARA, FTA, FMEDA, DFA with power/load-shed path | `UC-CLIMZ-02`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-SF-002` | SYS.2 | TSR: any defrost request E2E failure, flap stall in non-defrost position, recirculation flap fault, blower eFuse trip or LIN timeout shall command fresh-air/defrost default, inhibit recirculation and report a Dem event; if blower power is lost, the fault shall be reported to the driver interface. | Deterministic safe-state transition for visibility | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 8] | Stall, eFuse and bus fault injection | `UC-CLIMZ-02`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-SF-003` | SWE.1 | SSR: defrost enable and recirculation inhibit shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B defrost runnables shall be temporally and spatially partitioned from QM comfort and SOME-IP HMI runnables for FFI. | Independence and FFI per ISO 26262 Part 6 | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5, Ref 14] | Unit fault injection plus OS timing-partition test | `UC-CLIMZ-02`, `UC-CLIMZ-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-SE-001` | SYS.2 | `DefrostReq`, `ClimateSetpoint` and `AirDistCmd` CAN FD I-PDUs and SOME/IP service offers shall carry E2E Profile 2 CRC, counter and Data-ID with SecOC MAC on defrost override; invalid MAC or replay shall be rejected without altering airflow. | Prevent forged defrost-off or blower command | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and SOME/IP-SD fuzz HIL | `UC-CLIMZ-02` |
| `REQ-CLIMZ-SE-002` | SWE.1 | `0x2E` writes to flap end-stop offsets, blower curves and zone calibration plus `0x31` EOL routines shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 15] | Negative-response and rollback test | `UC-CLIMZ-05` |
| `REQ-CLIMZ-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing, and forward security events to `ECU-SY-SEC`; OTA rollback shall verify per-approval RXSWIN and preserve defrost calibration. | Bound diagnostic, service and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 15] | Fuzz test on DoIP, SOME/IP-SD and LIN NAD plus rollback trial | `UC-CLIMZ-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with N_As 1000 ms *(standard)* routed via the ZCU flap-master gateway. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 16] | UDS conformance and UDSonLIN multi-frame test | `UC-CLIMZ-05` |
| `REQ-CLIMZ-DI-002` | SWE.1 | On flap stall, blower short, sensor plausibility or LIN timeout the ECU shall store a DTC with snapshot of battery voltage, blower current, flap Hall position, cabin/rear temperatures and last valid `DefrostReq` *(illustrative)*. | Field root cause and visibility-fault evidence | ASIL B defrost / QM comfort / P1 | `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-CLIMZ-04` |
| `REQ-CLIMZ-DI-003` | SWE.3 | `0x31` RoutineControl shall cover flap end-stop learn, blower current calibration, recirculation-fail-safe check and cabin sensor plausibility learn, storing pass/fail plus CRC in NVM; actuator routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B defrost / P1 | `REQ-BD-DI-004`, [Ref 7] | EOL HIL plus speed-inhibit test | `UC-CLIMZ-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set flap node count, rear-zone availability and blower power limits; invalid CRC defaults to defrost-capable single-zone mode with recirculation OFF. | One binary family across variants | QM / ASIL B defrost / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-CLIMZ-05` |
| `REQ-CLIMZ-CF-002` | SWE.2 | Market coding shall select 12 V or 24 V blower eFuse curves and front/rear flap master ownership without modifying safety mechanism source code; LIN NADs and LDF schedules shall be variant-generated. | Regulatory and power policy by data, not forks | ASIL B defrost / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 13] | Market-variant bench plus LDF check | `UC-CLIMZ-03`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-CF-003` | SWE.3 | Flap end-stop offsets, blower derate curve, humidity/demist threshold and setpoint tracking gains shall be CRC-protected calibration sets with independent default-to-defrost values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B defrost / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-CLIMZ-02`, `UC-CLIMZ-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-IF-001` | SYS.2 | `ClimateSetpoint`, `AirDistCmd`, `DefrostReq`, `AmbientLux`, `RainIntensity` and `ShedCommand` shall arrive over CAN FD via `ZCU-FL` with little-endian byte order and E2E Profile 2 CRC, counter and Data-ID; SOME/IP climate service is gateway-mediated to QM HMI clients only *(illustrative)*. | Protected deterministic zone command transport | ASIL B defrost / QM comfort / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 4, Ref 6] | Bus/SOME-IP trace plus E2E/SecOC fault injection | `UC-CLIMZ-01`, `UC-CLIMZ-02` |
| `REQ-CLIMZ-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to 5–8 flap nodes and front/rear blower modules shall use 19.2–20 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 2, Ref 3, Ref 16]*. | Low-cost deterministic air-handling bus | ASIL B defrost / QM comfort / P2 | `REQ-BD-IF-003`, [Ref 16] | LIN schedule timing and checksum injection | `UC-CLIMZ-01`, `UC-CLIMZ-05` |
| `REQ-CLIMZ-IF-003` | SWE.1 | The ECU shall publish `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` and `ShedAck` to `ECU-BD-BCM`, `ECU-BD-HVAC` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with a 100 ms *(illustrative)* heartbeat; heartbeat loss shall not disable local defrost. | Closed-loop status without stale-command hazards | ASIL B defrost / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-CLIMZ-02`, `UC-CLIMZ-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-EN-001` | HWE | Zone and blower/flap electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 9] | ISO 16750-2 bench plus EMC chamber | `UC-CLIMZ-04` |
| `REQ-CLIMZ-EN-002` | HWE | Blower smart eFuse with I2t wire protection and analog current sense shall isolate motor short without disturbing defrost-capable front blower group; flap actuator stall detection + cut-off shall be bounded *(threshold illustrative)*; hardware recirculation-flap spring returns to fresh air on power loss. | Prevent harness fire and fresh-air loss | ASIL B defrost / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, [Ref 10, Ref 17] | Short-circuit bench and power-loss flap test | `UC-CLIMZ-04` |
| `REQ-CLIMZ-EN-003` | SYS.2 | During cold-crank dip the zone shall shed rear blower and rear flaps first, then comfort blower stage while preserving front defrost airflow; parked state shall meet <100 µA per 12 V ECU *(sourced target)* with blower standby <10 µA *[Ref 10]*. | Preserve start capability, visibility and stand-time battery | ASIL B availability / QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 9, Ref 10] | Crank-profile HIL plus LV 124 E-19 sleep measurement | `UC-CLIMZ-04` |

---
