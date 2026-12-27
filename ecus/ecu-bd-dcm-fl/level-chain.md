# ECU-BD-DCM-FL Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMFL-001` | Front-left DCU domain intent: latch/lock/cinch, window anti-pinch, mirror, front-drives-rear LIN commander, µA sleep and hierarchical diagnostics across `VAR-*` | `ATP-DCMFL-001` (Acceptance Test Plan) | Vehicle-level access, egress and anti-pinch regulatory acceptance | `REQ-DCMFL-FN-001`..`003`, `REQ-BODY-WIN-002` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMFL-001` | Vehicle functional and safety goals: 300 ms lock feedback *(illustrative)*, crash egress, ≤100 N pinch before reversal [Ref 2, Ref 3, Ref 4], reversal travel [Ref 2, Ref 4] | `ATP-DCMFL-002` (Vehicle Acceptance) | HARA/SOTIF review, pinch-force rig witness, UN R21 / GB 11552 / FMVSS 118 tests | `REQ-DCMFL-SF-001`, `REQ-DCMFL-FN-002` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMFL-001` | Allocation to front-left door edge DCU, CAN FD to `ZCU-FL`, private LIN commander, TSRs, FTTI ≤100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 + G5 | `STP-DCMFL-001` (System Test Plan) | HIL network fault injection, ZCU↔DCU↔leaf gateway, crank dips, latch plausibility | `REQ-DCMFL-PT-001`, `REQ-DCMFL-SF-002`, `REQ-DCMFL-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMFL-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for unintended closing, pinch blind spots, latch contradiction and crash egress | `ATP-DCMFL-003` (Safety/SOTIF Acceptance) | Confirm published ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-DCMFL-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-DCMFL-001` | Window/latch/mirror H-bridges, Hall/current/pinch-strip acquisition, SBC watchdog hardware cut-off, ISO 16750-2 / LV 124 / QC/T 1210-2024 | `STP-DCMFL-002` (Hardware Integration Test) | Bench locked-rotor, short circuit, thermal, E-19/E-22, cold chamber | `REQ-DCMFL-EN-001`..`003`, `REQ-BODY-WIN-007` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMFL-001` | Software safety/security requirements: dual-inverted H-bridge enables, E2E/SecOC rejection, pinch reversal, latch plausibility, `0x27`/`0x29` diagnostic gate | `ITP-DCMFL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and diagnostic negative tests | `REQ-DCMFL-SF-003`, `REQ-DCMFL-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMFL-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 6] | `ITP-DCMFL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMFL-PT-002`, `REQ-DCMFL-DI-002`, `REQ-DCMFL-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMFL-001` | Module/detailed design: per-SWC state machines, force estimation, latch plausibility, bounded loops, error return codes | `UTP-DCMFL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMFL-DI-003`, `REQ-DCMFL-CF-003`, `REQ-DCMFL-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMFL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-DCMFL-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMFL-SF-002`, `REQ-DCMFL-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMFL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMFL-001`/`002`, `HAZ-DCMFL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMFL-001`, `STP-DCMFL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMFL-001` | HARA / FTA / SOTIF for anti-pinch, latch and egress | Feeds `SYS1-DCMFL-001` Safety Goal and `SYS2-DCMFL-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-DCMFL-001`, `ITP-DCMFL-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMFL-001`, `UTP-DCMFL-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMFL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-DCMFL-FN-002` → `HAZ-DCMFL-001` → `SYS2-DCMFL-001` → `SWC-DCMFL-WIN` → `UTP-DCMFL-001`, verified by `ATP-DCMFL-002` pinch-force rig witness. **Implements**: `REQ-DCMFL-DI-002` → `SWC-DCMFL-DIAG` → `ITP-DCMFL-002` ZCU↔DCU↔leaf gateway test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LATCH_MONITOR" as LATCH_MONITOR
  state "CRASH_UNLOCK" as CRASH_UNLOCK
  state "WINDOW_CLOSING" as WINDOW_CLOSING
  state "ANTIPINCH_REVERSE" as ANTIPINCH_REVERSE
  state "DEGRADED_LV" as DEGRADED_LV
  state "DIAG_GATEWAY" as DIAG_GATEWAY
  state "SAFE_MECHANICAL" as SAFE_MECHANICAL
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Handle latch LIN pulse or CAN wake"
  WAKE_QUALIFY --> LATCH_MONITOR: "E2E CRC counter Data-ID OK"
  WAKE_QUALIFY --> SAFE_MECHANICAL: "NVM CRC invalid or supply out of range"
  LATCH_MONITOR --> CRASH_UNLOCK: "E2E valid CrashUnlockReq top priority"
  CRASH_UNLOCK --> LATCH_MONITOR: "Unlock confirmed and crash cleared"
  LATCH_MONITOR --> WINDOW_CLOSING: "Authenticated one-touch or local close"
  WINDOW_CLOSING --> ANTIPINCH_REVERSE: "Force above 100 N limit or Hall stall"
  ANTIPINCH_REVERSE --> LATCH_MONITOR: "Reversal travel confirmed"
  WINDOW_CLOSING --> DEGRADED_LV: "Supply below 9 V or LIN timeout"
  DEGRADED_LV --> SAFE_MECHANICAL: "Motor off, auto-up and global close inhibited"
  DEGRADED_LV --> LATCH_MONITOR: "Supply valid and new request"
  LATCH_MONITOR --> DIAG_GATEWAY: "0x27 or 0x29 session and standstill"
  DIAG_GATEWAY --> SAFE_MECHANICAL: "Session timeout or authentication failure"
  LATCH_MONITOR --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`.

### 4.4 Diagram — global crash, anti-pinch and hierarchical UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFL-LATCH" as LAT
  participant "SWC-DCMFL-WIN" as WIN
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Rear or Smart Window Leaf" as LEAF
  participant "Dem and Dcm" as DEM
  ZFL->>LAT: "DDM_LockCmd CAN FD with SecOC"
  LAT->>ZFL: "DDM_DoorStatus confirmed lock and latch"
  SRS->>LAT: "CrashUnlockReq independent E2E"
  LAT->>LAT: "Unlock and inhibit child-lock and closing"
  ZFL->>WIN: "WinCmd one-touch up with E2E"
  WIN->>WIN: "Hall current and pinch strip monitored"
  WIN->>WIN: "Reverse within 100 ms assumption"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal snapshot"
  DIAG->>LEAF: "0x3C master request routed by this DCU"
  LEAF-->>DIAG: "0x3D slave response with classic checksum"
  DIAG->>DEM: "Gateway log and UDS 0x19 response"
```

Traces: `REQ-BODY-DOOR-028`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-DCMFL-DI-002`.

---
