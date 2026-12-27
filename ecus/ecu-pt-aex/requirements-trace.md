# ECU-PT-AEX Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

## 3. Mandatory Requirement Types (8 Groups, 25 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Requirements trace to [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-01`/`G-03`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-FUN-001` | The AEX function shall command flap position from validated `ECU-PT-ECM`/`PCM` targets with closed-loop position feedback. | `UC-AEX-01`; D1 §3.1 | `ATP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-FUN-002` | The AEX function shall force passive-open on any active exhaust thermal inhibit received from the emissions controller. | `UC-AEX-02`; [S-43] thermal trip hierarchy | `STP-AEX-002`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-FUN-003` | The AEX function shall detect actuator stall, overcurrent and end-stop deviation and report the fault to `ECU-PT-ECM`/`PCM` for OBD ownership. | `G-03`, UN R154 §5.10 [S-23] | `ITP-AEX-003`, `UTP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-FUN-004` | The AEX function shall support acoustic/comfort flap modulation only when enabled by signed variant calibration. | `UC-AEX-06`, `REQ-PT-CFG-003` | `ATP-AEX-002`, `ITP-AEX-004` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-PERF-001` | Flap position response to a valid target shall complete within 300 ms *(illustrative)* excluding mechanical slew. | Zonal auxiliary response 50–300 ms *(illustrative)*, web-evidence §3 | `STP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-PERF-002` | Passive-safe transition after LIN timeout or thermal inhibit shall complete within 300 ms *(illustrative)*, matching the `ASIL-A` *(illustrative)* FTTI. | `G-01`, `G-02` | `STP-AEX-002`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-PERF-003` | LIN 2.2A schedule cycle shall be 20 ms *(illustrative)* with bus load below 60 percent *(illustrative)* on the rear LIN trunk. | Web-evidence §3 LIN 20–100 ms class | `STP-AEX-001` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-SAF-001` | **Safety Goal `SG-PT-AEX-001`:** the exhaust flap shall not remain commanded closed under exhaust over-temperature or back-pressure excess; `ASIL-A` *(illustrative)*, FTTI 300 ms *(illustrative)*, safe state passive-open. | ISO 26262-3 safety-goal attribution [S-01]; `G-01` | `HAZ-AEX-001`, `ATP-AEX-003`, `STP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-SAF-002` | On loss of ZCU heartbeat, LIN supervision, motor-drive power or actuator feedback plausibility, the function shall enter fail-silent passive-open within FTTI. | ISO 26262-6 safety mechanisms, `G-03` | `ITP-AEX-003`, `UTP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-SAF-003` | No AEX output shall command propulsion torque, HV contactors, braking or stability intervention; FFI shall be demonstrated between ASIL-A supervision and QM acoustic scheduling. | `G-02`, `REQ-PT-SAF-007`, ISO 26262-9:2018 Cl. 5.4.9 / Table 1 | `STP-AEX-003`, `ITP-AEX-004` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-SEC-001` | The AEX calibration and variant dataset shall be signed and verified at `ZCU-RR` boot with anti-rollback under UN R156 01 series. | UN R156 01 series in force 2026-06-04; `REQ-PT-SEC-005` | `STP-AEX-004`, `ITP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-SEC-002` | Diagnostic routines `0x31` that move the actuator shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026) and an engine-off interlock. | ISO 14229-1:2026; `UC-AEX-05` | `ITP-AEX-004`, `UTP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-SEC-003` | CAN FD gateway frames carrying exhaust thermal inhibit shall be E2E- and SecOC-protected; unauthenticated position commands shall be ignored fail-silent. | AUTOSAR SecOC [S-18], E2E [S-17] | `ITP-AEX-002`, `ITP-AEX-003` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-DIA-001` | The AEX function shall report actuator stall, overcurrent and end-stop faults to `ECU-PT-ECM`/`PCM`, which owns OBD DTC, MIL and IUPR/OBM counters. | `G-03`, UN R154 §5.10 [S-23], UN R180 §7.8 [S-25], SAE J2012 [S-26] | `ITP-AEX-003`, `ATP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-DIA-002` | DTC `P0475`/`P0478` *(exhaust pressure control valve circuit/high, sourced SAE J2012 wording)*, `U0100` and `U0140` shall be stored with freeze frame in the emissions controller and mirrored as local `ZCU-RR` events. | SAE J2012:202509 [S-26], ISO 15031-6 [S-27] | `ITP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-DIA-003` | UDS services `0x10`, `0x19`, `0x22`, `0x2E`, `0x31` and `0x27`/`0x29` shall be reachable via the `ZCU-RR` DoIP/CAN FD diagnostic gateway with DID `0xF4A1` and RID `0x0401`. | ISO 14229-1:2026, ISO 13400 | `ITP-AEX-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-CFG-001` | The AEX function shall be absent on pure BEV `VAR-CEV-001` and present on exhaust-equipped `VAR-PSUV-001` / `VAR-CVAN-001`. | D1 Reality Cross-Check; `G-03` | `ATP-AEX-002`, `STP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-CFG-002` | Flap geometry, end-stop calibration, LIN node address and thermal inhibit thresholds shall be bound from a signed variant dataset at boot. | `REQ-PT-CFG-004` | `STP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-CFG-003` | Acoustic drive-mode scheduling shall be disabled unless the `ECU-PT-ECM`/`PCM` calibration hash matches the signed AEX variant hash. | `UC-AEX-06` *(assumption)* | `ITP-AEX-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-IF-001` | Position target, actual position, inhibit flag and heartbeat shall be exchanged over CAN FD gateway (E2E Profile 11 for 8-byte PDUs, Profile 4 for larger PDUs, big-endian byte order *(assumption)*). | AUTOSAR E2E [S-17][S-46], CAN FD CRC [S-44] | `ITP-AEX-001`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-IF-002` | Actuator control and position/temperature feedback shall use LIN 2.2A with protected identifiers, 19.2 kbit/s *(illustrative)* and enhanced checksum. | LIN 2.2A; catalogue stack `LIN` | `STP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-IF-003` | Fault reporting to `ECU-PT-ECM`/`PCM` shall carry fault class, debounce counter and freeze-frame trigger without any direct MIL output from `ZCU-RR`. | `G-03` | `ITP-AEX-003` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-ENV-001` | The actuator driver and LIN transceiver shall meet UN R10 immunity/emissions including ISO 7637-2 transients on 12 V systems. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-AEX-005` | **Status**: Approved |
| `REQ-PT-AEX-ENV-002` | The `ZCU-RR` AEX partition shall tolerate radiant exhaust heat with local derate above 105 deg C *(illustrative)* without resetting the zone safety supervisor. | `UC-AEX-02`; thermal envelope *(assumption)* | `STP-AEX-005`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-ENV-003` | Standby current contribution shall align with the 60–140 µA SBC standby class *(sourced [S-32][S-33])* and survive 6 V cold-crank hold-up *(illustrative)*. | `G-14` | `STP-AEX-005` | **Status**: Approved |

---
