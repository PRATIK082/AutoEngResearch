# ECU-CH-CDC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CDC-001` | Skyhook body-motion damping | Road excitation / driver mode | Four valve currents track skyhook/groundhook reference within calibrated characteristic map | `REQ-CDC-FUN-001`, `REQ-CDC-PERF-002` |
| `UC-CH-CDC-002` | Stability-coordinated damping | `ECU-CH-VDC` / `ECU-CH-ARS` | Roll/pitch damping command applied inside `CH_CDC_CurrentLim` envelope without conflicting with ESC | `REQ-CDC-FUN-002`, `REQ-CDC-IF-002` |
| `UC-CH-CDC-003` | Valve open/short or sensor implausibility | Coil fault / piston-velocity sensor fault | Passive damping current or last known-safe current held, `C1C00` and driver warning | `REQ-CDC-SAF-001`, `REQ-CDC-DIA-002` |
| `UC-CH-CDC-004` | ZCU FFI violation or E2E loss | QM co-resident task / bus fault | ASIL-B guard blocks PWM writes, `ECU-CH-VDC` cancels damping coordination | `REQ-CDC-SAF-002`, `REQ-CDC-IF-001` |
| `UC-CH-CDC-005` | Thermal derate and cold soak | High duty cycle / -40 °C start | Graduated current ceiling; passive hold outside thermal envelope | `REQ-CDC-ENV-003` |
| `UC-CH-CDC-006` | Workshop valve characterisation and authenticated update | Tester / OTA orchestrator | UDS `0x31` valve learn under `0x27`/`0x29`; signed calibration with rollback | `REQ-CDC-DIA-001`, `REQ-CDC-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Reference tags `[R1]`–`[R10]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CDC-FUN-001` | Functional | Compute per-corner skyhook/groundhook valve current references from body acceleration, suspension deflection and driver mode within the calibrated damper characteristic | ASIL B *(illustrative)* / P1 | `UC-CH-CDC-001`; `REQ-CH-FUN-007` | HIL body-motion sweep + ATP | 001 |
| `REQ-CDC-FUN-002` | Functional | Apply `ECU-CH-VDC`/`ECU-CH-ARS` stability damping coordination bounded by `CH_CDC_CurrentLim` without opposing ESC yaw/roll authority | ASIL B *(illustrative)* / P1 | `UC-CH-CDC-002`; `REQ-CH-IF-004` | HIL stability scenario campaign | 002 |
| `REQ-CDC-FUN-003` | Functional | On confirmed valve, sensor or supervision fault, transition to calibrated passive damping current within FTTI and latch warning | ASIL B *(illustrative)* / P0 | `REQ-CH-FUN-007`; [R2] | Fault injection + STP | 003, 004 |
| `REQ-CDC-PERF-001` | Performance / timing | FTTI 20 ms *(illustrative)* from loss of authority to passive damping; chassis command cycle 5 ms [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-002`; [R10] | HIL WCET + timing trace | 001–004 |
| `REQ-CDC-PERF-002` | Performance / timing | Valve current tracking error within `+/-0.05 A` *(assumption)*; valve response within 20 ms *(assumption)*; current slew limited to prevent damping step disturbance | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-003`; *(assumption)* | Damper rig + ITP | 001, 003 |
| `REQ-CDC-PERF-003` | Performance / timing | Chassis active-element failure behaviour under UN R79 Annex 4 ASE envelope: no sudden significant change in vehicle behaviour [R2] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-004`; [R2] | Vehicle acceptance ATP | 001–003 |
| `REQ-CDC-SAF-001` | Safety (ISO 26262) | Detect proportional-valve open/short, current-regulator saturation, piston-velocity sensor implausibility and body-accel stuck faults; passive damping within FTTI [R1] | ASIL B *(illustrative)* / P0 | `SF-CH-004`; [R1] | FMEA/FTA + STP fault injection | 003 |
| `REQ-CDC-SAF-002` | Safety (ISO 26262) | Enforce MPU-backed freedom from interference between ASIL-B damping partition and QM zonal software; without FFI evidence the partition inherits highest ASIL [R4][R5] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-005`; [R4][R5] | Linker/MPU audit + FFI integration test | 004 |
| `REQ-CDC-SAF-003` | Safety (ISO 26262 / SOTIF) | Bound functional insufficiency without E/E fault (damper characteristic drift, split-mu body-accel bias) by current envelope and triggering-condition log [R8] | ASIL B *(illustrative)* / P1 | `REQ-CH-SAF-004`; [R8] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CDC-SEC-001` | Security (ISO/SAE 21434) | Authenticate `CH_CDC_CurrentLim` and stability damping PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R7] | SEC / P1 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 002, 004 |
| `REQ-CDC-SEC-002` | Security (ISO/SAE 21434) | Protect valve characterisation, variant and calibration DIDs behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; gate OTA by safe state under UN R156 01 series [R11] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CDC-SEC-003` | Security (ISO/SAE 21434) | Store keys and verify MAC in HSM; log authentication failures and freshness rollback without blocking passive damping or brake/steer paths | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 004, 006 |
| `REQ-CDC-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP via diagnostics gateway; `0x31` valve characterisation interlocked to standstill and authenticated session | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance + interlock test | 006 |
| `REQ-CDC-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1C00` (damping valve circuit / performance fault) and `U0121` (lost communication with chassis control module) *(canonical D2 family)* with freeze-frame DID snapshot | ASIL B *(illustrative)* / P1 | `C1C00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003, 004 |
| `REQ-CDC-DIA-003` | Diagnostics (ISO 14229) | Expose per-corner `CH_CDC_ValveCurrent_1..4`, `CH_CDC_BodyAccel`, coil temperature and FFI partition state via DID; latch `C1C01` on thermal derate and `C1C03` on variant CRC mismatch *(illustrative)* | P2 | `REQ-CH-DIA-002`; *(illustrative)* | DID readback + ITP | 003, 005 |
| `REQ-CDC-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch forces passive current (`C1C03`) | ASIL B *(illustrative)* / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CDC-CFG-002` | Configuration / variant | Load variant-specific damper characteristic, passive fallback current and mode gain schedule from calibrated DIDs; no run-time variant switching while vehicle speed `> 0` | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001, 002 |
| `REQ-CDC-CFG-003` | Configuration / variant | Gate active damping authority by variant feature bit and authenticated flag; `VAR-CVAN-001` holds passive current and reports `C1C02` on nonzero command | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-003`; *(variant policy)* | Variant + security ITP | 002, 006 |
| `REQ-CDC-IF-001` | Interface | `CH_CDC_CurrentLim`, `CH_CDC_Mode` and stability damping requests use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` for 5 ms cycle [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 004 |
| `REQ-CDC-IF-002` | Interface | Publish `CH_CDC_ValveCurrent_1..4` (A), `CH_CDC_BodyAccel` (m/s²), `CH_CDC_State`, `CH_CDC_FFI_OK` to `ECU-CH-VDC`; E2E detection-only requires consumer timeout and reaction [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-004`; [R6] | Network trace + ITP | 002, 004 |
| `REQ-CDC-IF-003` | Interface | Local LIN or CAN FD link carries per-corner valve current command, actual current and coil temperature with galvanic isolation from 48 V power stage where fitted [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-IF-004`; [R10] | Bus trace + ITP | 001, 003 |
| `REQ-CDC-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended damping current step during conducted transient test | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-CDC-ENV-002` | Environmental / EMC / thermal / power | Separate 12 V Terminal 30 logic and 48 V Terminal 40 power feeds [R10]; common-cause eFuse analysis with other `ZCU-RL` functions; watchdog hardware holds passive current on logic loss | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-002`; [R10] | Supply fault injection + STP | 003, 004 |
| `REQ-CDC-ENV-003` | Environmental / EMC / thermal / power | Coil/junction thermal derate above +105 °C *(assumption)*; cold-soak to -40 °C *(assumption)*; passive current hold if thermal envelope cannot be maintained | ASIL B *(illustrative)* / P1 | `REQ-CH-ENV-003`; *(assumption)* | Thermal chamber + ATP | 005 |

---
