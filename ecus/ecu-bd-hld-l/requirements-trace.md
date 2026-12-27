# ECU-BD-HLD-L Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-FN-001` | SYS.2 | On E2E-valid `AdbShadingMask` the ECU shall energise only unshaded matrix segments, keeping the cut-off and required Class C illumination, and shall mirror the mask symmetry with `ECU-BD-HLD-R`. | Prevent glare and asymmetric road illumination | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, `UC-BD-03`, [Ref 1] | Optics bench plus left-right symmetry HIL | `UC-HLD-02` |
| `REQ-HLD-FN-002` | SWE.1 | The ECU shall enforce UN R48 AFS activation predicates for V, E, W and T signals from protected vehicle inputs, defaulting to Class C whenever no other passing-beam class predicate holds. | Normative automatic AFS operation without discomfort or glare | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.4.1–6.22.7.4.5], [Ref 3 Annex 10] | Signal-matrix HIL and type-approval test-drive rehearsal | `UC-HLD-03` |
| `REQ-HLD-FN-003` | SWE.1 | Manual main-beam switching and deactivation of automatic adaptation shall be by a simple, immediate driver operation without sub-menus, and the driver shall be able to set neutral AFS state and return to automatic operation. | Normative manual override and neutral-state access | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.1.3, 6.22.7.5] | HMI stalk HIL and driver test | `UC-HLD-01`, `UC-HLD-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-PT-001` | SYS.2 | ADB shading commands shall be cyclohexic at 20 ms *(illustrative)* with E2E Profile 2 CRC, counter and Data-ID verification on every cycle, and timeout fallback to compliant low beam within 100 ms *(illustrative)*. | Fresh, deterministic shading with bounded loss reaction | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 7], `REQ-BD-PT-002` | Bus trace plus counter-skip and CRC injection | `UC-HLD-02` |
| `REQ-HLD-PT-002` | SYS.2 | Automatic dipped beam shall switch ON within 2 s when ambient illuminance falls below 1,000 lx and switch OFF between 5 s and 300 s above 7,000 lx; adaptive main beam shall switch OFF above 7,000 lx. | Normative UN R48 activation timing calibration | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 Annex 13, para. 6.22.9.4.1.3], [Ref 2 Annex 13] | Lux-chamber stepped illuminance test | `UC-HLD-01`, `UC-HLD-05` |
| `REQ-HLD-PT-003` | SWE.2 | DRL and turn PWM outputs shall run at 400 Hz *(illustrative)* with 1.5 Hz *(illustrative)* flash cadence; matrix constant-current update latency from RTE runnable to driver register shall be under 5 ms *(illustrative)*. | Flicker-free LED actuation and bounded phase lag | QM / ASIL B *(illustrative)* / P2 | `REQ-BODY-EXT-011`, [Ref 3 para. 5.11.2] | Oscilloscope and optical flicker measurement | `UC-HLD-04`, `UC-HLD-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-SF-001` | SYS.1 | Safety Goal: preserve legally required exterior front illumination and prevent glare to other road users under single-point faults in the left headlamp path, reaching a compliant passing-beam or off safe state within FTTI under 200 ms *(illustrative)*. | HARA-derived item safety goal for visibility and anti-glare | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, `REQ-BD-SF-001`, [Ref 4 clause 6.4.2.2], [Ref 1 para. 6.22.9.3.3] | HARA, FTA, FMEDA plus fault-injection bench | `UC-HLD-01`, `UC-HLD-02`, `UC-HLD-06` |
| `REQ-HLD-SF-002` | SYS.2 | TSR: any E2E mismatch, SecOC failure, segment open/short, loss of thermal ADC, watchdog expiry or leveling plausibility fault shall disable ADB and command the compliant Class C default; if Class C itself is faulty, all affected light sources shall stop emitting light together. | Deterministic safe-state transition; UN R123 failure photometry | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 3 para. 5.7.2, 5.7.3], [Ref 4] | Fault injection on bus, current sense and ADC | `UC-HLD-02`, `UC-HLD-06` |
| `REQ-HLD-SF-003` | SWE.1 | SSR: safety-relevant light enables shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B runnables shall be temporally and spatially partitioned from QM welcome/choreography runnables for freedom from interference. | Independence and FFI per ISO 26262 Part 6 practice | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5 clause 6.4.1–6.4.4], [Ref 7] | Unit fault injection plus OS timing partition test | `UC-HLD-06`, `UC-HLD-07` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-SE-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal` and `LampCmd` CAN FD I-PDUs shall carry AUTOSAR SecOC freshness counter and MAC via PduR/CSM; invalid MAC or replay shall be rejected and logged without altering lamp state. | Prevent forged glare or blackout commands | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and replay HIL | `UC-HLD-02`, `UC-HLD-03` |
| `REQ-HLD-SE-002` | SWE.1 | `0x2E` writes to lux hysteresis, leveling offsets and matrix calibration, plus `0x31` calibration routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 8] | Negative-response and rollback test | `UC-HLD-07` |
| `REQ-HLD-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, unexpected SOME/IP-SD service offers and LIN NAD spoofing, and forward security events to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface | Security-critical / P1 | `REQ-BD-SE-004`, `REQ-BODY-SYS-028` | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-HLD-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` for the matrix driver responder. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 8] | UDS conformance and UDSonLIN multi-frame test | `UC-HLD-07` |
| `REQ-HLD-DI-002` | SWE.1 | On any lamp fault the ECU shall store a DTC with snapshot of battery voltage, driver junction temperature, per-segment current bitmap and last valid `AdbShadingMask` *(illustrative)*, and activate the non-flashing AFS failure tell-tale. | Field root cause and regulatory failure indication | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-003`, [Ref 1 para. 6.22.8.2] | Fault injection plus DTC snapshot and tell-tale check | `UC-HLD-06`, `UC-HLD-07` |
| `REQ-HLD-DI-003` | SWE.3 | `0x31` RoutineControl shall cover matrix segment open/short test, leveling end-of-range learn and auto-lux hysteresis learn, storing pass/fail plus checksum in NVM; unsafe routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 8] | EOL HIL plus speed-inhibit test | `UC-HLD-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set segment count, AFS class enable mask and ADB availability; invalid CRC defaults to Class C low beam. | One binary family across variants | QM / ASIL B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-HLD-07` |
| `REQ-HLD-CF-002` | SWE.2 | Market coding shall select UN R48/R123 activation predicates or FMVSS market policy without modifying safety mechanism source code; LDF NADs and CAN FD I-PDU IDs shall be variant-generated. | Regulatory compliance by data, not forks | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 1, Ref 3] | Market-variant regulatory bench plus LDF check | `UC-HLD-03`, `UC-HLD-05` |
| `REQ-HLD-CF-003` | SWE.3 | Thermal derate curve, eFuse trip threshold, lux hysteresis and leveling limits shall be CRC-protected calibration sets with independent default-to-safe values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-HLD-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-IF-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal`, `VehicleSpeed`, `AmbientLux`, `SteerAngle` and `LevelingCmd` shall arrive over CAN FD via `ZCU-FL` with little-endian byte order, AUTOSAR E2E Profile 2 (CRC, counter, Data-ID) and SecOC MAC on shading commands *(illustrative)*. | Protected deterministic zone command transport | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 6, Ref 7] | Bus trace plus E2E/SecOC fault injection | `UC-HLD-02`, `UC-HLD-03` |
| `REQ-HLD-IF-002` | SWE.2 | The local LIN 2.2A / ISO 17987 channel to the matrix driver responder shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with checksum plus payload counter, unique NAD and UDSonLIN `0x3C`/`0x3D` transport. | Low-cost deterministic LED actuator bus | ASIL B *(illustrative)* / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003`, [Ref 6] | LIN schedule timing and checksum injection | `UC-HLD-02`, `UC-HLD-07` |
| `REQ-HLD-IF-003` | SWE.1 | The ECU shall publish `LampFaultBitmap`, `AfsModeState`, `AdbActive` and `TellTaleReq` to `ECU-BD-LCM` and `HPC-CENTRAL` over E2E-protected CAN FD / SOME-IP gateway, including a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall not assert a new shading command. | Closed-loop status without stale-command hazards | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-HLD-02`, `UC-HLD-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-EN-001` | HWE | Electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I electrical tests and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 10] | ISO 16750-2 bench plus EMC chamber | `UC-HLD-06` |
| `REQ-HLD-EN-002` | HWE | Matrix driver shall derate per-segment constant current on junction-temperature rise and fall back to compliant Class C low beam before thermal shutdown; hardware comparator shall cut outputs on overcurrent without MCU intervention *(threshold illustrative)*. | Prevent LED damage and legal lighting loss | ASIL B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber plus short-circuit bench | `UC-HLD-06` |
| `REQ-HLD-EN-003` | SYS.2 | During cold-crank dip the ZCU shall retain compliant exterior lighting while shedding seats, blower, ambient and sunroof first; on rail recovery the ECU shall resync matrix calibration state before re-enabling ADB *(assumption)*. | Preserve visibility while protecting start capability | ASIL B *(illustrative)* / P0 | `REQ-BD-EN-004`, `REQ-BODY-SYS-029`, [Ref 10] | Crank-profile HIL with low-voltage recovery | `UC-HLD-06` |

---
