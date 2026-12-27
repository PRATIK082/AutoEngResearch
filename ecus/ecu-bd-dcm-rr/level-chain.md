# ECU-BD-DCM-RR Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMRR-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for rear-right access, child protection, anti-pinch, eFuse isolation, µA parked sleep and diagnostics | `ATP-DCMRR-001` (Acceptance Test Plan) | Vehicle-level UN R11, UN R21, FMVSS 206/118, GB 11552 acceptance | `REQ-DCMRR-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMRR-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: pinch <= 100 N in 4–200 mm [Ref 9, Ref 10], child containment and crash unlock | `ATP-DCMRR-002` (Vehicle Acceptance) | HARA validation, force-rod bench witness, child-lock and escape test | `REQ-DCMRR-FN-001`, `REQ-DCMRR-FN-003`, `REQ-DCMRR-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMRR-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended close, pinch sensor stuck-at, eFuse trip cascade and child-lock contradiction | `ATP-DCMRR-002`, `STP-DCMRR-001` | ISO 26262 hazard review, FMEDA, ASIL A vs B confirmation [Ref 11] | `REQ-DCMRR-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMRR-001` | `**Implements**:` `HAZ-DCMRR-001`, `SYS2-BD-001` — allocation to `ZCU-RR`, CAN FD + LIN, FHTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G1, eFuse separation from tailgate | `STP-DCMRR-001` (System Test Plan) | HIL network fault injection, FHTI with tailgate active, front-drives-rear gateway, crank dips | `REQ-DCMRR-PT-001`, `REQ-DCMRR-SF-002`, `REQ-DCMRR-IF-001` | **Status**: Approved |
| `HWE` | `HWE-DCMRR-001` | `**Implements**:` `SYS2-DCMRR-001` — dual H-bridges, eFuse groups, shunt/Hall conditioning, independent comparator cut-off, child-lock switch interface, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-DCMRR-002` (Hardware Integration Test) | Bench short circuit, eFuse trip, E-19/E-22, thermal derate, child-lock mechanical check | `REQ-DCMRR-EN-001`..`003`, `REQ-DCMRR-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMRR-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, crash/child-lock priority, FFI | `ITP-DCMRR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-DCMRR-SF-003`, `REQ-DCMRR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMRR-001` | `**Implements**:` `SWE1-DCMRR-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-DCMRR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMRR-PT-002`, `REQ-DCMRR-DI-002`, `REQ-DCMRR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMRR-001` | `**Implements**:` `SWE2-DCMRR-001` — module design: per-SWC state machines, 20 ms debounce, child-lock plausibility, pinch estimator, eFuse fault classification | `UTP-DCMRR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMRR-DI-003`, `REQ-DCMRR-CF-003`, `REQ-DCMRR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMRR-001` | `**Implements**:` `SWE3-DCMRR-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, Dem call and child-lock veto check (Section 5.5) | `UTP-DCMRR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMRR-SF-002`, `REQ-DCMRR-SE-002`, `REQ-DCMRR-FN-003` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMRR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMRR-001`/`002`, `HAZ-DCMRR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMRR-001`, `STP-DCMRR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMRR-001` | HARA / FTA / FMEA for pinch, latch, child lock and eFuse | Feeds `SYS1-DCMRR-001` Safety Goal and `SYS2-DCMRR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-DCMRR-001`, `ITP-DCMRR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMRR-001`, `UTP-DCMRR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMRR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — child lock, eFuse trip and crash-unlock interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRR-LATCH" as LATCH
  participant "SWC-DCMRR-WIN" as WIN
  participant "Rear-right eFuse and sensors" as HW
  participant "SWC-DCMRR-DIAG" as DIAG
  BCM->>LATCH: "DDM_LockCmd and ChildLockState request with SecOC"
  LATCH->>HW: "Sample latch primary secondary and child-lock feedback"
  HW-->>LATCH: "Child lock engaged and latch fully latched"
  LATCH-->>BCM: "DoorStatus LOCKED and ChildLockState ACTIVE"
  BCM->>WIN: "WinCmd one-touch close with E2E"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Current above pinch threshold in 4 to 200 mm"
  HW->>WIN: "Independent comparator cut-off"
  WIN->>HW: "Reverse drive, lockout never disables anti-pinch"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch, keep child-lock interior inhibit"
  DIAG->>HW: "UDSonLIN 0x3C diagnostic read via rear NAD"
  HW-->>DIAG: "UDS 0x3D response with eFuse and pinch status"
```

Traces: `REQ-DCMRR-FN-001`, `REQ-DCMRR-FN-002`, `REQ-DCMRR-FN-003`, `REQ-DCMRR-SF-002`.

---
