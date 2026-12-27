# ECU-BD-DOOR Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DOOR-001` | Door-aggregate domain intent: central lock, ajar veto, crash egress, anti-pinch, child lock, µA sleep and hierarchical diagnostics across `VAR-*` | `ATP-DOOR-001` (Acceptance Test Plan) | Vehicle-level access, egress and anti-pinch regulatory acceptance | `REQ-DOOR-FN-001`..`003`, `REQ-BODY-DOOR-014` | **Status**: Approved |
| `SYS.1` | `SYS1-DOOR-001` | Vehicle functional and safety goals: 2 s walk-away *(illustrative)*, 500 ms crash egress *(illustrative)*, ≤100 N pinch before reversal [Ref 2, Ref 3], reversal travel [Ref 2, Ref 4] | `ATP-DOOR-002` (Vehicle Acceptance) | HARA/SOTIF validation, pinch-force rig witness, UN R21 / GB 11552 / FMVSS 118 tests | `REQ-DOOR-SF-001`, `REQ-DOOR-FN-003`, `REQ-BODY-WIN-002` | **Status**: Approved |
| `SYS.2` | `SYS2-DOOR-001` | Allocation to four ZCU coordinators + four persistent DCUs, CAN FD + private LIN, TSRs, FTTI ≤100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 + G5 gates | `STP-DOOR-001` (System Test Plan) | HIL network fault injection, ZCU↔DCU↔leaf gateway, crank dips, failover limits | `REQ-DOOR-PT-001`, `REQ-DOOR-SF-002`, `REQ-DOOR-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DOOR-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for unintended closing, pinch detection blind spots, latch contradiction and crash unlock | `ATP-DOOR-003` (Safety/SOTIF Acceptance) | Confirm published ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-DOOR-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-DOOR-001` | Local H-bridges, Hall/current/pinch-strip acquisition, SBC/watchdog hardware cut-off, ISO 16750-2 / LV 124 / QC/T 1210-2024 | `STP-DOOR-002` (Hardware Integration Test) | Bench locked-rotor, short circuit, thermal, E-19/E-22, cold chamber | `REQ-DOOR-EN-001`..`003`, `REQ-BODY-WIN-007` | **Status**: Approved |
| `SWE.1` | `SWE1-DOOR-001` | Software safety/security requirements: dual-inverted H-bridge enables, E2E/SecOC rejection, crash dominance, anti-pinch arm gate, shed/fault inhibit, Dem reporting | `ITP-DOOR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and diagnostic negative tests | `REQ-DOOR-SF-003`, `REQ-DOOR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DOOR-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinTp` mapping [Ref 6] | `ITP-DOOR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DOOR-PT-002`, `REQ-DOOR-DI-002`, `REQ-DOOR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DOOR-001` | Module/detailed design: per-SWC state machines, force estimation, latch plausibility, bounded loops, error return codes | `UTP-DOOR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DOOR-DI-003`, `REQ-DOOR-CF-003`, `REQ-DOOR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DOOR-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-DOOR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DOOR-SF-002`, `REQ-DOOR-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DOOR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DOOR-001`/`002`, `HAZ-DOOR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DOOR-001`, `STP-DOOR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DOOR-001` | HARA / FTA / SOTIF for anti-pinch, latch, crash egress | Feeds `SYS1-DOOR-001` Safety Goal and `SYS2-DOOR-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-DOOR-001`, `ITP-DOOR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DOOR-001`, `UTP-DOOR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DOOR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-DOOR-FN-003` → `HAZ-DOOR-001` → `SYS2-DOOR-001` → `SWE1-DOOR-001` → `SWC-DOOR-ANTIPINCH` → `UTP-DOOR-001`, verified by `ATP-DOOR-002` pinch-force rig witness. **Implements**: `REQ-DOOR-DI-002` → `SWC-DOOR-GW-DIAG` → `ITP-DOOR-002` hierarchical UDSonLIN test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LOCK_POLICY" as LOCK_POLICY
  state "CRASH_UNLOCK" as CRASH_UNLOCK
  state "WINDOW_CLOSING" as WINDOW_CLOSING
  state "ANTIPINCH_REVERSE" as ANTIPINCH_REVERSE
  state "DEGRADED_LV" as DEGRADED_LV
  state "DIAG_GATEWAY" as DIAG_GATEWAY
  state "SAFE_MECHANICAL" as SAFE_MECHANICAL
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Handle or latch or LIN pulse or CAN wake"
  WAKE_QUALIFY --> LOCK_POLICY: "E2E CRC counter Data-ID OK"
  WAKE_QUALIFY --> SAFE_MECHANICAL: "NVM CRC invalid or supply out of range"
  LOCK_POLICY --> CRASH_UNLOCK: "E2E valid CrashUnlockReq top priority"
  CRASH_UNLOCK --> LOCK_POLICY: "Crash cleared and latch confirmations"
  LOCK_POLICY --> WINDOW_CLOSING: "Authenticated one-touch or global close"
  WINDOW_CLOSING --> ANTIPINCH_REVERSE: "Pinch force limit or Hall stall"
  ANTIPINCH_REVERSE --> LOCK_POLICY: "Reversal travel achieved"
  WINDOW_CLOSING --> DEGRADED_LV: "Supply below validity or LIN timeout"
  DEGRADED_LV --> SAFE_MECHANICAL: "Motor off, auto-up and global close inhibited"
  DEGRADED_LV --> LOCK_POLICY: "Supply valid and new request"
  LOCK_POLICY --> DIAG_GATEWAY: "0x27 or 0x29 session and standstill"
  DIAG_GATEWAY --> SAFE_MECHANICAL: "Session timeout or authentication failure"
  LOCK_POLICY --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-DOOR-FN-001`..`003`, `REQ-DOOR-SF-003`, `REQ-BODY-WIN-010`.

### 4.4 Diagram — global crash-unlock, anti-pinch and UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DOOR-POLICY" as POL
  participant "SWC-DOOR-ANTIPINCH" as AP
  participant "SWC-DOOR-GW-DIAG" as GW
  participant "DCU and Smart Window" as DCU
  participant "Dem and Dcm" as DEM
  BCM->>POL: "WalkAwayLockReq CAN FD with SecOC"
  POL->>DCU: "LockPolicy LIN frames with counter, ajar veto applied"
  SRS->>POL: "CrashUnlockReq with independent E2E"
  POL->>DCU: "Unlock non-child-locked doors, inhibit closing"
  POL->>AP: "Inhibit all closing motion"
  AP->>DCU: "WindowCmd one-touch up"
  DCU-->>AP: "Current and Hall position"
  AP->>DCU: "Reverse motor within 100 ms assumption"
  AP->>DEM: "Dem_SetEventStatus anti-pinch reversal with snapshot"
  GW->>DCU: "UDSonLIN 0x3C routed via DCU to leaf NAD"
  DCU-->>GW: "0x3D positive response"
  GW->>DEM: "Diagnostic log and security event"
```

Traces: `REQ-BODY-DOOR-028`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-DOOR-DI-002`.

---
