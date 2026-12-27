# ECU-BD-LCM Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-lcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-LCM-001` | Exterior-lighting domain intent: manual/auto low beam, DRL, stop, turn, hazard, ESS, ADB, telltales, lamp diagnostics and µA sleep across `VAR-*` | `ATP-LCM-001` (Acceptance Test Plan) | Vehicle-level UN R48 / UN R121 / UN R149 regulatory acceptance | `REQ-LCM-FN-001`..`003`, `REQ-BD-FN-005` | **Status**: Approved |
| `SYS.1` | `SYS1-LCM-001` | Vehicle functional and safety goals: 90 ± 30/min, ≤1 s / ≤1.5 s, ESS 4 ± 1 Hz >50 km/h, Annex 13 auto low beam, ADB OFF >7,000 lx, ≤2.5 s adaptation [Ref 1, Ref 2, Ref 3] | `ATP-LCM-002` (Vehicle Acceptance) | HARA/SOTIF review, track braking witness, light-chamber and ADB target tests | `REQ-LCM-SF-001`, `REQ-LCM-FN-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-LCM-001` | Allocation to `ZCU-FL`/`ZCU-RR`, HLD-L/R edge drivers, CAN FD + LIN, TSRs, 20 ms ADB cycle / 100 ms timeout *(illustrative)*, SecOC/E2EXf, G2 + G4 + G5 | `STP-LCM-001` (System Test Plan) | HIL E2E timeout, RLS loss, crank dip, node-swap discovery | `REQ-LCM-PT-001`, `REQ-LCM-SF-002`, `REQ-LCM-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-LCM-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for loss of low beam, delayed indicator, stop-lamp failure and ADB glare | `ATP-LCM-003` (Safety/SOTIF Acceptance) | Confirm ASIL-B or escalate per OEM HARA; glare and DFA/FFI evidence | `REQ-LCM-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-LCM-001` | Regional high-side lamp power stages, LED driver interfaces, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 | `STP-LCM-002` (Hardware Integration Test) | Bench electrical stress, short/open load, thermal derate, E-19/E-22 | `REQ-LCM-EN-001`..`003`, `REQ-BODY-EXT-033` | **Status**: Approved |
| `SWE.1` | `SWE1-LCM-001` | Software safety/security requirements: dual-inverted enables, E2E/SecOC rejection, regulatory timing monitor, fail-to-passing-beam, telltale consistency, `0x27`/`0x29` gate | `ITP-LCM-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, timing-monitor and diagnostic negative tests | `REQ-LCM-SF-003`, `REQ-LCM-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-LCM-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 7] | `ITP-LCM-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-LCM-PT-002`, `REQ-LCM-DI-002`, `REQ-LCM-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-LCM-001` | Module/detailed design: per-SWC state machines, flash generator, Annex 13 hysteresis, ADB plausibility, bounded loops, error return codes | `UTP-LCM-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-LCM-DI-003`, `REQ-LCM-CF-003`, `REQ-LCM-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-LCM-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-LCM-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-LCM-SF-002`, `REQ-LCM-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-LCM-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-LCM-001`/`002`, `HAZ-LCM-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-LCM-001`, `STP-LCM-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-LCM-001` | HARA / FTA / SOTIF for low beam, signalling and ADB glare | Feeds `SYS1-LCM-001` Safety Goal and `SYS2-LCM-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-LCM-001`, `ITP-LCM-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-LCM-001`, `UTP-LCM-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-LCM-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-LCM-FN-003` → `HAZ-LCM-001` → `SYS2-LCM-001` → `SWC-LCM-ADB-ROUTE` → `UTP-LCM-001`, verified by `ATP-LCM-002` ADB glare witness. **Implements**: `REQ-LCM-DI-002` → `SWC-LCM-DIAG` → `ITP-LCM-002` node-discovery test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LAMP_SAFE_DEFAULT" as LAMP_SAFE_DEFAULT
  state "MANUAL_LIGHT" as MANUAL_LIGHT
  state "AUTO_LOW_BEAM" as AUTO_LOW_BEAM
  state "ADB_ACTIVE" as ADB_ACTIVE
  state "TURN_HAZARD" as TURN_HAZARD
  state "ESS_ACTIVE" as ESS_ACTIVE
  state "LIMP_HOME" as LIMP_HOME
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Stalk brake hazard LIN pulse or CAN wake"
  WAKE_QUALIFY --> LAMP_SAFE_DEFAULT: "NVM CRC valid and supply above 6.5 V"
  WAKE_QUALIFY --> LIMP_HOME: "NVM invalid or supply brown-out"
  LAMP_SAFE_DEFAULT --> MANUAL_LIGHT: "Manual stalk selection"
  LAMP_SAFE_DEFAULT --> AUTO_LOW_BEAM: "AUTO and valid AmbientLux"
  AUTO_LOW_BEAM --> LIMP_HOME: "RLS timeout 60 ms or 1 s per coded profile"
  AUTO_LOW_BEAM --> ADB_ACTIVE: "High beam AUTO and ADB E2E OK and lux below 7000"
  ADB_ACTIVE --> AUTO_LOW_BEAM: "Ambient above 7000 lx or E2E timeout"
  MANUAL_LIGHT --> TURN_HAZARD: "Turn or hazard switch"
  AUTO_LOW_BEAM --> TURN_HAZARD: "Turn or hazard switch"
  TURN_HAZARD --> ESS_ACTIVE: "Emergency braking and speed above 50 km/h"
  ESS_ACTIVE --> TURN_HAZARD: "Braking ended or hazard active"
  TURN_HAZARD --> LIMP_HOME: "Flash timing or output fault"
  LAMP_SAFE_DEFAULT --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> LIMP_HOME: "Session timeout or authentication failure"
  LIMP_HOME --> SLEEP: "Fault cleared and sleep request"
```

Traces: `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-041`, `REQ-BD-FN-005`.

### 4.4 Diagram — global ADB timeout, brake and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "HPC-ADAS" as ADAS
  participant "ECU-CH-ESC" as ESC
  participant "SWC-LCM-LAMP-CTRL" as LCTL
  participant "SWC-LCM-ADB-ROUTE" as ADB
  participant "SWC-LCM-TURN-HAZ" as THZ
  participant "ECU-BD-HLD-L and R" as HLD
  participant "SWC-LCM-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  RLS->>LCTL: "LIN AmbientLux with counter"
  LCTL->>ADB: "AutoHighBeamAllowed and lux below 7000"
  ADAS->>ADB: "AdbShadingMask CAN FD E2E at 20 ms assumption"
  ADB->>HLD: "Shading segment commands with E2E"
  ADAS--xADB: "E2E timeout 100 ms assumption"
  ADB->>HLD: "Fail to basic passing beam"
  ADB->>DIAG: "ADB degrade status"
  DIAG->>DEM: "Dem_SetEventStatus with lux and E2E counters"
  ESC->>THZ: "EmergencyBrake and VehicleSpeed above 50 km/h"
  THZ->>HLD: "ESS 4 +/- 1 Hz stop lamp pattern"
  DIAG->>DEM: "UDS 0x19 lamp fault snapshot"
```

Traces: `REQ-BODY-EXT-041`, `REQ-BODY-EXT-043`, `REQ-BD-FN-005`, `REQ-LCM-SF-003`.

---
