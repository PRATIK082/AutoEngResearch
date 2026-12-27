# ECU-CH-CAMB Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CAMB-001` | Cornering camber gain | `ECU-CH-VDC` / driver steering | Target camber applied within speed/angle envelope; dual angle sensors agree | `REQ-CAMB-FUN-001`, `REQ-CAMB-PERF-002` |
| `UC-CH-CAMB-002` | Stability toe correction | `ECU-CH-VDC` yaw residual | Bounded rear toe correction supports yaw moment without conflicting with ESC/EBCM | `REQ-CAMB-FUN-002`, `REQ-CAMB-IF-002` |
| `UC-CH-CAMB-003` | End-stop stall or dual-sensor divergence | Actuator mechanical stop / sensor fault | Neutral camber/toe, speed-dependent inhibit, `C1B00` and driver warning | `REQ-CAMB-SAF-001`, `REQ-CAMB-DIA-002` |
| `UC-CH-CAMB-004` | ZCU partition interference or E2E loss | QM co-resident task / bus fault | ASIL-B guard blocks actuator enable; `VDC` cancels camber authority | `REQ-CAMB-SAF-002`, `REQ-CAMB-IF-001` |
| `UC-CH-CAMB-005` | Thermal derate and cold soak | High ambient or -40 °C start | Graduated angle-rate ceiling; neutral hold if outside envelope | `REQ-CAMB-ENV-003` |
| `UC-CH-CAMB-006` | Workshop angle learn and authenticated update | Tester / OTA orchestrator | UDS `0x31` neutral learn under `0x27`/`0x29`; signed calibration with rollback | `REQ-CAMB-DIA-001`, `REQ-CAMB-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Reference tags `[R1]`–`[R10]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CAMB-FUN-001` | Functional | Convert `CH_CAMB_TargetDeg` into left/right actuator position commands with dual-angle closed loop and kinematic cross-coupling compensation | ASIL B *(illustrative)* / P1 | `UC-CH-CAMB-001`; `REQ-CH-FUN-006` | HIL angle sweep + ATP | 001 |
| `REQ-CAMB-FUN-002` | Functional | Execute `ECU-CH-VDC` bounded rear toe correction without exceeding `CH_VDC_CAMB_Limit` or conflicting with ESC/EBCM yaw authority | ASIL B *(illustrative)* / P1 | `UC-CH-CAMB-002`; `REQ-CH-IF-004` | HIL yaw scenario campaign | 002 |
| `REQ-CAMB-FUN-003` | Functional | Return to neutral camber/toe and inhibit actuation above the speed-dependent safety limit on any confirmed actuator or supervision fault | ASIL B *(illustrative)* / P0 | `REQ-CH-FUN-006`; [R2] | Fault injection + STP | 003, 004 |
| `REQ-CAMB-PERF-001` | Performance / timing | FTTI 50 ms *(illustrative)* from loss of authority to neutral/inhibit; actuator control cycle 5 ms [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-002`; [R10] | HIL WCET + timing trace | 001–004 |
| `REQ-CAMB-PERF-002` | Performance / timing | Angle tracking error within `+/-0.3 deg` *(assumption)* and dual-channel divergence alarm above `0.5 deg` for `>= 30 ms` *(illustrative)*; actuator rate `>= 25 deg/s` *(assumption [R9])* | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-003`; *(assumption)* [R9] | Actuator rig + ITP | 001, 003 |
| `REQ-CAMB-PERF-003` | Performance / timing | UN R79 Annex 4 Auxiliary Steering Equipment failure behaviour: no sudden significant change in vehicle behaviour, verified by 100 m radius circular test at 80 km/h plus manufacturer transient test [R2] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-004`; [R2] | Vehicle ASE acceptance ATP | 001–003 |
| `REQ-CAMB-SAF-001` | Safety (ISO 26262) | Detect end-stop stall, dual angle divergence, stuck actuator and driver short/open; transition to neutral camber/toe within FTTI with `C1B00` [R1] | ASIL B *(illustrative)* / P0 | `SF-CH-004`; [R1] | FMEA/FTA + STP fault injection | 003 |
| `REQ-CAMB-SAF-002` | Safety (ISO 26262) | Enforce MPU-backed freedom from interference between ASIL-B actuator partition and QM zonal software; without FFI evidence the full ZCU inherits the highest ASIL [R4][R5] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-005`; [R4][R5] | Linker/MPU audit + FFI integration test | 004 |
| `REQ-CAMB-SAF-003` | Safety (ISO 26262 / SOTIF) | Bound unintended camber/toe change from functional insufficiency without E/E fault (kinematic model bias, split-mu misestimate) by envelope limiter and triggering-condition log [R8] | ASIL B *(illustrative)* / P1 | `REQ-CH-SAF-004`; [R8] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CAMB-SEC-001` | Security (ISO/SAE 21434) | Authenticate `CH_VDC_CAMB_Limit` and target angle PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R7] | SEC / P1 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 001, 004 |
| `REQ-CAMB-SEC-002` | Security (ISO/SAE 21434) | Protect neutral-angle learn, variant and calibration writes behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; gate OTA by safe state under UN R156 01 series [R11] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CAMB-SEC-003` | Security (ISO/SAE 21434) | Perform key storage and MAC verification in HSM; log authentication failures and freshness rollback without blocking neutral return or brake/steer functions | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 004, 006 |
| `REQ-CAMB-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP via diagnostics gateway; `0x31` neutral learn interlocked to standstill and authenticated session | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance + interlock test | 006 |
| `REQ-CAMB-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1B00` (camber/toe actuator position fault) and `U0121` (lost communication with brake/ chassis control module) *(canonical D2 family)* with freeze-frame DID snapshot | ASIL B *(illustrative)* / P1 | `C1B00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003, 004 |
| `REQ-CAMB-DIA-003` | Diagnostics (ISO 14229) | Expose `CH_CAMB_ActDeg_1/2`, actuator current, junction temperature and FFI partition state via DID; latch `C1B01` on thermal derate and `C1B03` on variant CRC mismatch *(illustrative)* | P2 | `REQ-CH-DIA-002`; *(illustrative)* | DID readback + ITP | 003, 005 |
| `REQ-CAMB-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits enable (`C1B03`) | ASIL B *(illustrative)* / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CAMB-CFG-002` | Configuration / variant | Load variant-specific angle envelope, rear-axle load scale and rate limit from calibrated DIDs; inhibit run-time variant switching while vehicle speed `> 0` | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001, 002 |
| `REQ-CAMB-CFG-003` | Configuration / variant | Gate camber authority by variant feature bit and `0x29` authenticated flag; `VAR-CVAN-001` forces neutral with `C1B02` if nonzero command received | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-003`; *(variant policy)* | Variant + security ITP | 002, 006 |
| `REQ-CAMB-IF-001` | Interface | `CH_CAMB_TargetDeg` and `CH_VDC_CAMB_Limit` use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` configured for 5 ms cycle [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 004 |
| `REQ-CAMB-IF-002` | Interface | Publish `CH_CAMB_ActDeg_1`, `CH_CAMB_ActDeg_2` (deg), `CH_CAMB_State`, `CH_CAMB_FFI_OK` to `ECU-CH-VDC`; E2E detection-only requires consumer timeout and reaction [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-004`; [R6] | Network trace + ITP | 002, 004 |
| `REQ-CAMB-IF-003` | Interface | Local LIN or CAN FD actuator link carries per-corner command, dual angle feedback, current and temperature with galvanic isolation from 48 V power stage | ASIL B *(illustrative)* / P1 | `REQ-CH-IF-004`; [R10] | Bus trace + ITP | 001, 003 |
| `REQ-CAMB-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended angle excursion during conducted transient test | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-CAMB-ENV-002` | Environmental / EMC / thermal / power | Separate 12 V Terminal 30 logic and 48 V Terminal 40 actuator power feeds [R10]; common-cause eFuse analysis with other `ZCU-RR` functions and independent hold of neutral on logic loss | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-002`; [R10] | Supply fault injection + STP | 003, 004 |
| `REQ-CAMB-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)*; cold-soak operation to -40 °C *(assumption)* with neutral return if rate ceiling cannot be met | ASIL B *(illustrative)* / P1 | `REQ-CH-ENV-003`; *(assumption)* | Thermal chamber + ATP | 005 |

---
