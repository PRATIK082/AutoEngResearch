# ECU-BD-DCM-FR Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMFR-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for front-right access, anti-pinch, mirror comfort, µA parked sleep and diagnostics | `ATP-DCMFR-001` (Acceptance Test Plan) | Vehicle-level UN R21, FMVSS 118, GB 11552 and customer acceptance | `REQ-DCMFR-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMFR-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: pinch <= 100 N in 4–200 mm [Ref 9, Ref 10, Ref 11] and crash unlock | `ATP-DCMFR-002` (Vehicle Acceptance) | HARA validation, force-rod bench witness, escape test | `REQ-DCMFR-FN-001`, `REQ-DCMFR-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMFR-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended close, pinch sensor stuck-at, latch contradiction and mirror fold | `ATP-DCMFR-002`, `STP-DCMFR-001` | ISO 26262 hazard review, FMEDA, ASIL A vs B confirmation [Ref 12] | `REQ-DCMFR-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMFR-001` | `**Implements**:` `HAZ-DCMFR-001`, `SYS2-BD-001` — allocation to `ZCU-FR`, CAN FD + LIN, FHTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G1 | `STP-DCMFR-001` (System Test Plan) | HIL network fault injection, FHTI timing, hierarchical LIN gateway, crank dips | `REQ-DCMFR-PT-001`, `REQ-DCMFR-SF-002`, `REQ-DCMFR-IF-001` | **Status**: Approved |
| `HWE` | `HWE-DCMFR-001` | `**Implements**:` `SYS2-DCMFR-001` — dual H-bridges, shunt/Hall conditioning, independent comparator cut-off, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-DCMFR-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal derate, EMC pre-scan | `REQ-DCMFR-EN-001`..`003`, `REQ-DCMFR-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMFR-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E check return handling, crash dominance, shed priority, FFI | `ITP-DCMFR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-DCMFR-SF-003`, `REQ-DCMFR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMFR-001` | `**Implements**:` `SWE1-DCMFR-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-DCMFR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMFR-PT-002`, `REQ-DCMFR-DI-002`, `REQ-DCMFR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMFR-001` | `**Implements**:` `SWE2-DCMFR-001` — module design: per-SWC state machines, 20 ms latch debounce, pinch estimator, bounded actuation, error return codes | `UTP-DCMFR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMFR-DI-003`, `REQ-DCMFR-CF-003`, `REQ-DCMFR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMFR-001` | `**Implements**:` `SWE3-DCMFR-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word and Dem call | `UTP-DCMFR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMFR-SF-002`, `REQ-DCMFR-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMFR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMFR-001`/`002`, `HAZ-DCMFR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMFR-001`, `STP-DCMFR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMFR-001` | HARA / FTA / FMEA for pinch, latch and mirror | Feeds `SYS1-DCMFR-001` Safety Goal and `SYS2-DCMFR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-DCMFR-001`, `ITP-DCMFR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMFR-001`, `UTP-DCMFR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMFR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — global close, pinch reversal and UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFR-LATCH" as LATCH
  participant "SWC-DCMFR-WIN" as WIN
  participant "H-bridge and sensors" as HW
  participant "SWC-DCMFR-DIAG" as DIAG
  participant "Dem and Tester" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC MAC and E2E"
  LATCH->>HW: "Sample latch primary and secondary with 20 ms debounce"
  HW-->>LATCH: "Latch closed and door ajar false"
  LATCH-->>BCM: "DoorStatus LOCKED within 300 ms"
  BCM->>WIN: "WinCmd close with E2E Profile 1"
  WIN->>HW: "Dual-inverted enable and PWM drive"
  HW-->>WIN: "Current and Hall edge rate"
  HW-->>WIN: "Obstacle current spike in 4 to 200 mm"
  WIN->>HW: "H-bridge cut-off and reversal within FHTI"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal with snapshot"
  SRS->>LATCH: "CrashUnlockReq independent E2E top priority"
  LATCH->>HW: "Unlock latch and inhibit closing motion"
  DEM->>DIAG: "UDS 0x3C segmented request via NAD"
  DIAG-->>DEM: "UDS 0x3D response with DTC snapshot"
```

Traces: `REQ-DCMFR-FN-001`, `REQ-DCMFR-FN-003`, `REQ-DCMFR-DI-002`, `REQ-DCMFR-DI-003`.

---
