# ECU-CH-BBW Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-BBW-001` | Driver service braking | Pedal travel and force | Deceleration meeting UN R13-H Type-0 >= 6.43 m/s² at <= 50 daN *(normative limit)* with pedal-feel emulation | `REQ-CH-FUN-001`, `REQ-CH-PERF-001` |
| `UC-CH-BBW-002` | Regenerative braking blend | `ECU-CH-VDC` / `ECU-PT-MCU` | Friction clamp reduced by regen share without pedal-feel shift; seamless friction takeover at low speed or regen loss | `REQ-CH-FUN-002` |
| `UC-CH-BBW-003` | ABS / ESC friction intervention | Wheel-speed / yaw deviation | Per-wheel clamp modulation; ABS adhesion utilisation epsilon >= 0.75 *(normative)*; individual four-wheel braking | `REQ-CH-FUN-003` |
| `UC-CH-BBW-004` | AEB and ADS MRM deceleration | `ECU-CH-CA` via `ECU-CH-VDC` | Emergency > 5.0 m/s² and MRM aim <= 4.0 m/s² [R3]; standstill and EPB hold | `REQ-CH-SAF-001`, `REQ-CH-FUN-004` |
| `UC-CH-BBW-005` | Primary-to-backup handover | Primary supply, compute or clamp fault | Fail-silent primary within FTTI; independent `BBW-RED` slowdown; `C1A00` and driver warning | `REQ-CH-SAF-002`, `REQ-CH-IF-002` |
| `UC-CH-BBW-006` | Electrical energy reserve depletion | Repeated full actuations + single failure | 8 full actuations then 9th secondary >= 2.44 m/s²; red/acoustic warning and emergency function to <= 20 km/h within 60 s [R1][R2] | `REQ-CH-PERF-004`, `REQ-CH-ENV-002` |
| `UC-CH-BBW-007` | Diagnostics, calibration and authenticated update | Workshop tester / OTA orchestrator | UDS `0x22`/`0x2E`/`0x31` on secured session; signed calibration with rollback | `REQ-CH-DIA-001`, `REQ-CH-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 28 rows)

Reference tags `[R1]`–`[R7]` resolve in `## References`; canonical traces point to the D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-BBW-FUN-001` | Functional | Convert dual validated pedal demand channels into command clamp force with pedal-feel torque emulation and driver-independent safe standby | ASIL D / P0 | `REQ-CH-FUN-001`; `UC-CH-BBW-001` | HIL pedal sweep + ATP | 001 |
| `REQ-BBW-FUN-002` | Functional | Blend regenerative and friction deceleration per `CH_VDC_RegenShare` with bumpless friction takeover on regen loss | ASIL D / P0 | `REQ-CH-FUN-002`; `UC-CH-BBW-002` | HIL regen-drop injection | 002 |
| `REQ-BBW-FUN-003` | Functional | Execute per-wheel ABS/ESC clamp modulation and hill-hold from `ECU-CH-VDC` allocation, epsilon >= 0.75 *(normative ABS adhesion utilisation)* | ASIL D / P0 | `REQ-CH-FUN-003`; `UC-CH-BBW-003`; [R1] | Dyno + track ATP | 003 |
| `REQ-BBW-FUN-004` | Functional | Accept ADS/AEB deceleration requests only via `ECU-CH-VDC` authority gate; enforce MRM cap <= 4.0 m/s² unless severe failure [R3] | ASIL D / P0 | `REQ-CH-FUN-004`; `UC-CH-BBW-004` | SIL + HIL scenario campaign | 004 |
| `REQ-BBW-PERF-001` | Performance / timing | Type-0 service braking MFDD >= 6.43 m/s² at pedal force <= 50 daN from 100 km/h; brake response <= 0.6 s worst axle [R1] | ASIL D / P0 | `REQ-CH-PERF-001`; [R1] | ATP dyno/track type approval | 001, 003 |
| `REQ-BBW-PERF-002` | Performance / timing | Closed-loop clamp control cycle 5 ms *(illustrative)*; demand-to-actuator-enable latency <= 10 ms *(illustrative)*; overall FTTI 20 ms *(illustrative)* | ASIL D / P0 | `REQ-CH-PERF-002`; `SYS2-CH-FUN-002` | HIL WCET + timing trace | 001–005 |
| `REQ-BBW-PERF-003` | Performance / timing | Pressure build 0–10 MPa within 200 ms *(assumption)*; static regulation error +/-0.1 MPa *(assumption)*; clamp slew limited to tyre-road stability envelope | ASIL D / P0 | `REQ-CH-PERF-003`; *(assumption)* | Actuator rig + HIL | 001, 003 |
| `REQ-BBW-PERF-004` | Performance / timing | Electrical storage: first actuation Type-0, then eight full actuations >= 8.0 s / >= 5.0 s interval / <= 8.0 m/s², ninth meets secondary >= 2.44 m/s² [R1][R2] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R2] | ETBS bench + vehicle ATP | 006 |
| `REQ-BBW-SAF-001` | Safety (ISO 26262) | Safety Goal `SG-CH-01`: prevent loss of braking; ASIL D; safe state fail-silent primary + `BBW-RED` handover → `SAFE_STOP` within FTTI 20 ms *(illustrative)* | ASIL D / P0 | `REQ-CH-SAF-001`; `SF-CH-001` | HARA/FTA/FMEDA + STP | 001, 004, 005 |
| `REQ-BBW-SAF-002` | Safety (ISO 26262) | Dual-inverted actuator enable, independent hardware watchdog and lockstep monitor; single-point fault cannot command unintended clamp or block release | ASIL D / P0 | `REQ-CH-SAF-002`; `HWE-CH-001` | Fault injection + UTP | 005 |
| `REQ-BBW-SAF-003` | Safety (ISO 26262) | `B(D)+B(D)` decomposition of the stop-within-distance requirement only after DFA proves independent supply, clock, bus and actuator path; safety goal never decomposed [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; `SF-CH-002`; [R4] | DFA + functional safety assessment | 005 |
| `REQ-BBW-SAF-004` | Safety (ISO 26262) | Detect transverse brake demand asymmetry > 25 % of higher value for decelerations >= 2 m/s² *(normative threshold)* and flag fault before yaw divergence [R2] | ASIL D / P0 | `REQ-CH-SAF-003`; [R2] | HIL asymmetric clamp injection | 003, 005 |
| `REQ-BBW-SAF-005` | Safety (ISO 26262 / SOTIF) | Handle functional insufficiency without E/E fault: false-positive AEB or low-friction over-brake via friction-estimate plausibility and triggering-condition log [R7] | ASIL D / P0 | `REQ-CH-SAF-004`; [R7] (SOTIF) | Scenario-based SOTIF verification | 004 |
| `REQ-BBW-SEC-001` | Security (ISO/SAE 21434) | Authenticate all safety command PDUs with SecOC MAC + freshness value (16-bit `SecOCDataId`, big-endian `DataToAuthenticator` = Data ID concatenated with Authentic I-PDU and Freshness Value) [R6] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R6] | STP fuzz + replay test | 004, 005 |
| `REQ-BBW-SEC-002` | Security (ISO/SAE 21434) | Restrict calibration, variant and actuator self-test routines behind UDS `0x27` SecurityAccess / `0x29` Authentication; sign OTA calibration images and reject rollback | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 interface constraint | Penetration + secure-boot test | 007 |
| `REQ-BBW-SEC-003` | Security (ISO/SAE 21434) | Key storage and MAC verification in HSM; log security events (authentication fail, freshness rollback) to security event memory without blocking braking | SEC / P1 | `REQ-CH-SEC-004`; [R6] | Fault-injection + log audit | 005, 007 |
| `REQ-BBW-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP (`ISO 13400`) via diagnostics gateway | P1 | `REQ-CH-DIA-001`; `DEM`/`DCM` | UDS conformance test | 007 |
| `REQ-BBW-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1A00` (clamp force deviation / fail-silent) and `U0121` (lost communication with brake control module) *(canonical codes from D2 table)*; freeze-frame DID snapshot on first confirmed fault | ASIL D / P1 | `C1A00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 005 |
| `REQ-BBW-DIA-003` | Diagnostics (ISO 14229) | Latch ETBS warning ladder: red warning, acoustic signal <= 60 s after red, then emergency function reducing speed to <= 20 km/h within 60 s [R1][R2] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R2] | HIL energy-depletion ATP | 006 |
| `REQ-BBW-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits enable (`C1A07`) | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–007 |
| `REQ-BBW-CFG-002` | Configuration / variant | Load variant-specific clamp-to-deceleration feedforward, regen blend ceiling and MRM authority via calibrated DIDs; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 002, 004 |
| `REQ-BBW-CFG-003` | Configuration / variant | Gate ADS/MRM request acceptance by variant feature bit and `SEC` authentication flag; `VAR-CVAN-001` inhibits MRM lane-change support | ASIL D / P1 | `REQ-CH-CFG-003`; [R3] | Variant + security ITP | 004 |
| `REQ-BBW-IF-001` | Interface | Pedal demand PDUs use AUTOSAR E2E Profile 5: CRC-16 (0x1021), 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` configured per sender cycle [R5] | ASIL D / P0 | `REQ-CH-IF-001`; `IF-CH-001`; [R5] | E2E verdict-matrix ITP | 001, 005 |
| `REQ-BBW-IF-002` | Interface | ADS/VDC friction commands use E2E Profile 4: CRC-32P4 (0xF4ACFB13), 16-bit counter, 32-bit Data ID, 12-byte header [R5]; SI units and big-endian byte order | ASIL D / P0 | `REQ-CH-IF-001`; `ALG-CH-001`; [R5] | ITP CRC/counter fault injection | 004, 005 |
| `REQ-BBW-IF-003` | Interface | Publish `CH_BBW_ClampAct` (kN per corner), `CH_BBW_ActState`, `CH_BBW_SupplyOk`, `CH_BBW_E2EState`; timeout declared as 2 cycles *(illustrative)* with fail-silent reaction | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-VDC`, `ECU-CH-BBW-RED` | Network trace + ITP | 001, 005 |
| `REQ-BBW-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no clamp-force excursion during conducted transient test | ASIL D / P0 | `REQ-CH-ENV-001`; Protocol §2 | EMC / environmental ATP | 001–006 |
| `REQ-BBW-ENV-002` | Environmental / EMC / thermal / power | Independent `PWR-LV-CRITICAL` feed and monitored electrical energy reserve such that a single eFuse trip cannot remove both `BBW` and `BBW-RED`; warning thresholds calibrated at degraded reserve state [R2] | ASIL D / P0 | `REQ-CH-ENV-002`; `HWE-CH-003`; [R2] | Supply fault injection + STP | 005, 006 |
| `REQ-BBW-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)* with graduated clamp-force ceiling; package -40 to +85 °C ambient *(assumption)*; preserve ETBS ninth-actuation capability | ASIL D / P1 | `REQ-CH-ENV-003`; *(assumption)* + [R2] | Thermal chamber + ATP | 006 |

---
