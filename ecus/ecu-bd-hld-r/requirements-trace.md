# ECU-BD-HLD-R Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-FN-001` | SYS.2 | On E2E-valid `AdbShadingMask` the right lamp shall energise only unshaded segments, maintain cut-off and Class C illumination, and preserve bean symmetry with `ECU-BD-HLD-L`. | Prevent right-side glare and asymmetric illumination | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, `UC-BD-03`, [Ref 1, Ref 14] | Optics bench plus left-right symmetry HIL | `UC-HLDR-02` |
| `REQ-HLDR-FN-002` | SWE.1 | The ECU shall enforce UN R48 AFS activation predicates for V, E, W and T signals from protected inputs, defaulting to Class C whenever no other passing-beam class applies. | Normative automatic AFS operation without glare | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.4.1–6.22.7.4.5], [Ref 3 Annex 10] | Signal-matrix HIL and type-approval test drive | `UC-HLDR-03` |
| `REQ-HLDR-FN-003` | SWE.1 | Manual main-beam switching and deactivation of automatic adaptation shall be by a simple, immediate operation without sub-menus, and neutral AFS state plus return to automatic shall always be possible. | Normative manual override and neutral-state access | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.1.3, 6.22.7.5] | HMI stalk HIL and driver test | `UC-HLDR-01`, `UC-HLDR-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-PT-001` | SYS.2 | ADB shading commands shall be cyclohexic at 20 ms *(illustrative)* with E2E Profile 2 CRC, counter and Data-ID plus SecOC MAC; timeout fallback to compliant low beam within 100 ms *(illustrative)*; sudden-appearance ADB adaptation <=2.5 s *[Ref 15]*. | Fresh deterministic shading; bounded loss reaction; normative adaptation | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 7, Ref 15], `REQ-BD-PT-002` | Bus trace, counter-skip/CRC injection and glare-target bench | `UC-HLDR-02` |
| `REQ-HLDR-PT-002` | SYS.2 | Automatic dipped beam shall switch ON within 2 s below 1,000 lx and switch OFF after more than 5 s and no more than 300 s above 7,000 lx; adaptive main beam shall switch OFF above 7,000 lx; direction indicator 90 ± 30/min with <=1 s ON and <=1.5 s extinction; ESS 4.0 ± 1.0 Hz above 50 km/h. | Normative UN R48 lighting timings | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 Annex 13, para. 6.5.9, 6.22.9.4.1.3, 6.23.7], [Ref 2] | Lux-chamber stepped illuminance and photometric flash test | `UC-HLDR-01`, `UC-HLDR-04`, `UC-HLDR-05` |
| `REQ-HLDR-PT-003` | SWE.2 | DRL and turn PWM shall run at 400 Hz *(illustrative)*; matrix constant-current update latency from RTE runnable to driver register shall be under 5 ms *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*. | Flicker-free actuation, bounded phase lag, low stand drain | QM / ASIL B *(illustrative)* / P2 | `REQ-BODY-EXT-011`, `REQ-BD-PT-004`, [Ref 3 para. 5.11.2, Ref 13] | Oscilloscope, flicker measurement and LV 124 E-19 sleep test | `UC-HLDR-04`, `UC-HLDR-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-SF-001` | SYS.1 | Safety Goal: preserve legally required right-front illumination and prevent glare under single-point faults in the right headlamp path, reaching compliant passing-beam or off safe state within FTTI under 200 ms *(illustrative)*. | HARA-derived visibility and anti-glare goal | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, `REQ-BD-SF-001`, [Ref 4, Ref 1 para. 6.22.9.3.3] | HARA, FTA, FMEDA and fault-injection bench | `UC-HLDR-01`, `UC-HLDR-02`, `UC-HLDR-06` |
| `REQ-HLDR-SF-002` | SYS.2 | TSR: any E2E mismatch, SecOC failure, segment open/short, loss of thermal ADC, watchdog expiry or leveling plausibility fault shall disable ADB and command Class C default; if Class C itself is faulty, all affected light sources shall stop emitting together. | Deterministic safe state; UN R123/R149 failure photometry | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 3 para. 5.7.2–5.7.3, 5.9, Ref 14] | Bus, current-sense and ADC fault injection | `UC-HLDR-02`, `UC-HLDR-06` |
| `REQ-HLDR-SF-003` | SWE.1 | SSR: safety-relevant light enables shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B runnables shall be temporally and spatially partitioned from QM choreography runnables for FFI. | Independence and FFI per ISO 26262 Part 6 | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5, Ref 12] | Unit fault injection plus OS timing-partition test | `UC-HLDR-06`, `UC-HLDR-07` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-SE-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal` and `LampCmd` CAN FD I-PDUs shall carry AUTOSAR SecOC freshness counter and MAC via PduR/CSM; invalid MAC or replay shall be rejected and logged without altering lamp state. | Prevent forged glare or blackout commands | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and replay HIL | `UC-HLDR-02`, `UC-HLDR-03` |
| `REQ-HLDR-SE-002` | SWE.1 | `0x2E` writes to lux hysteresis, leveling offsets and matrix calibration, plus `0x31` calibration routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 9, Ref 16] | Negative-response and rollback test | `UC-HLDR-07` |
| `REQ-HLDR-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, unexpected SOME/IP-SD offers and LIN NAD spoofing, and forward security events to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface | Security-critical / P1 | `REQ-BD-SE-004`, `REQ-BODY-SYS-028`, [Ref 16] | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-HLDR-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` for the matrix driver responder with N_As 1000 ms *(standard)*. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 9, Ref 10, Ref 17] | UDS conformance and UDSonLIN multi-frame test | `UC-HLDR-07` |
| `REQ-HLDR-DI-002` | SWE.1 | On any lamp fault the ECU shall store a DTC with snapshot of battery voltage, driver junction temperature, per-segment current bitmap and last valid `AdbShadingMask` *(illustrative)*, and activate the non-flashing AFS failure tell-tale. | Field root cause and regulatory failure indication | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-003`, [Ref 1 para. 6.22.8.2] | Fault injection plus DTC snapshot and tell-tale check | `UC-HLDR-06`, `UC-HLDR-07` |
| `REQ-HLDR-DI-003` | SWE.3 | `0x31` RoutineControl shall cover matrix segment open/short test, leveling end-of-range learn and auto-lux hysteresis learn, storing pass/fail plus checksum in NVM; unsafe routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 9] | EOL HIL plus speed-inhibit test | `UC-HLDR-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set segment count, AFS class enable mask and ADB availability; invalid CRC defaults to Class C low beam. | One binary family across variants | QM / ASIL B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-HLDR-07` |
| `REQ-HLDR-CF-002` | SWE.2 | Market coding shall select UN R48/R123/R149 predicates or FMVSS market policy without modifying safety mechanism source code; LDF NADs and CAN FD I-PDU IDs shall be variant-generated. | Regulatory compliance by data, not forks | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 1, Ref 3, Ref 14] | Market-variant regulatory bench plus LDF check | `UC-HLDR-03`, `UC-HLDR-05` |
| `REQ-HLDR-CF-003` | SWE.3 | Thermal derate curve, eFuse trip threshold, lux hysteresis and leveling limits shall be CRC-protected calibration sets with independent default-to-safe values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-HLDR-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-IF-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal`, `VehicleSpeed`, `AmbientLux`, `SteerAngle` and `LevelingCmd` shall arrive over CAN FD via `ZCU-FR` with little-endian byte order, AUTOSAR E2E Profile 2 and SecOC MAC on shading commands *(illustrative)*. | Protected deterministic zone command transport | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 7, Ref 8] | Bus trace plus E2E/SecOC fault injection | `UC-HLDR-02`, `UC-HLDR-03` |
| `REQ-HLDR-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to the matrix driver responder shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NAD and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 17]*. | Low-cost deterministic LED actuator bus | ASIL B *(illustrative)* / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003`, [Ref 2, Ref 3, Ref 17] | LIN schedule timing and checksum injection | `UC-HLDR-02`, `UC-HLDR-07` |
| `REQ-HLDR-IF-003` | SWE.1 | The ECU shall publish `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `PeerShadingState` and `TellTaleReq` to `ECU-BD-HLD-L`, `ECU-BD-LCM` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with 100 ms *(illustrative)* heartbeat; heartbeat loss shall freeze shading. | Closed-loop symmetry without stale-command hazards | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-HLDR-02`, `UC-HLDR-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-EN-001` | HWE | Electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 11] | ISO 16750-2 bench plus EMC chamber | `UC-HLDR-06` |
| `REQ-HLDR-EN-002` | HWE | Matrix driver shall derate per-segment constant current on junction-temperature rise and fall back to compliant Class C low beam before thermal shutdown; hardware comparator shall cut outputs on overcurrent without MCU intervention *(threshold illustrative)*. | Prevent LED damage and legal lighting loss | ASIL B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber plus short-circuit bench | `UC-HLDR-06` |
| `REQ-HLDR-EN-003` | SYS.2 | During cold-crank dip the `ZCU-FR` shall retain compliant exterior lighting while shedding seats, blower, ambient and sunroof first; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with LIN go-to-sleep *[Ref 2, Ref 13]*. | Preserve visibility while protecting start and stand-time battery | ASIL B *(illustrative)* / P0 | `REQ-BD-EN-004`, `REQ-BODY-SYS-029`, `REQ-BD-PT-004`, [Ref 11, Ref 13] | Crank-profile HIL and LV 124 E-19 sleep measurement | `UC-HLDR-06` |

---
