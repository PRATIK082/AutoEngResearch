# ECU-BD-BCM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-BCM-001` | Body-control domain intent: access policy, legal lighting, crash escape, power-mode/load shedding, parked-current and diagnostic service across `VAR-*` | `ATP-BCM-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance of body functions | `REQ-BCM-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-BCM-001` | Vehicle functional and safety goals: 2 s walk-away *(illustrative)*, crash unlock and emergency lighting, <= 100 N pinch upstream [Ref 10], compliant lighting fallback | `ATP-BCM-002` (Vehicle Acceptance) | HARA validation, track test, UN R48 / UN R21 / FMVSS 118 witness [Ref 10] | `REQ-BCM-FN-001`, `REQ-BCM-SF-001`, `REQ-BODY-DOOR-014` | **Status**: Approved |
| `SYS.2` | `SYS2-BCM-001` | Allocation to `ZCU-FL` / `ZCU-RL`, CAN FD + LIN + 1000BASE-T1, TSRs, FTTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G4 gates | `STP-BCM-001` (System Test Plan) | HIL network fault injection, FTTI timing, zone failover, cold-crank dips | `REQ-BCM-PT-001`, `REQ-BCM-SF-002`, `REQ-BCM-IF-001` | **Status**: Approved |
| `HWE` | `HWE-BCM-001` | High-side/eFuse groups, current and temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-BCM-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, thermal derate | `REQ-BCM-EN-001`..`003`, `REQ-BD-SF-004` | **Status**: Approved |
| `SWE.1` | `SWE1-BCM-001` | Software safety and security requirements: dual-inverted enables, E2E checks, SecOC rejection, crash dominance, shed priority, Dem reporting, FFI | `ITP-BCM-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-BCM-SF-003`, `REQ-BCM-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-BCM-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-BCM-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-BCM-PT-002`, `REQ-BCM-DI-002`, `REQ-BCM-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-BCM-001` | Module/detailed design: per-SWC state machines, arbitration tables, eFuse debounce/plausibility, bounded loop and error return codes | `UTP-BCM-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-BCM-DI-003`, `REQ-BCM-CF-003`, `REQ-BCM-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-BCM-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-BCM-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-BCM-SF-002`, `REQ-BCM-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-BCM-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-BCM-001`/`002`, `HAZ-BCM-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-BCM-001`, `STP-BCM-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-BCM-001` | HARA / FTA / FMEA for crash unlock, lighting, power mode, eFuse | Feeds `SYS1-BCM-001` Safety Goal and `SYS2-BCM-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-BCM-001`, `ITP-BCM-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-BCM-001`, `UTP-BCM-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-BCM-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — global power-mode, crash and cold-crank interaction

```mermaid
sequenceDiagram
  participant "Tester or HPC" as HPC
  participant "ECU-CH-SRS" as SRS
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-LAMP-EFUSE" as LAMP
  participant "SWC-BCM-GW-DIAG" as GW
  participant "Dem and Dcm" as DEM
  HPC->>GW: "PowerModeState SOME/IP with sequence counter"
  GW->>PM: "Validated PowerMode via RTE"
  PM->>LAMP: "VehicleState RUN and lamp enable"
  PWRMGR->>PM: "ShedCommand cold crank"
  PM->>LAMP: "Shed comfort groups, keep exterior lighting"
  LAMP->>DEM: "Dem event if eFuse group trips"
  SRS->>GW: "CrashUnlockReq CAN FD with E2E"
  GW->>PM: "E2E OK, top priority"
  PM->>LAMP: "Hazard and interior lamps ON"
  PM->>GW: "UnlockPolicy to LIN door responders"
  GW->>DEM: "Snapshot battery voltage and lock state"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-004`, `REQ-BCM-SF-003`, `REQ-BCM-EN-001`.

---
