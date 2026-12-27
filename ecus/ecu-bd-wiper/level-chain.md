# ECU-BD-WIPER Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-WIP-001` | Wiper/washer domain intent: manual, intermittent, AUTO, wash-wipe, park/winter/service, stall and washer/headlamp-cleaner interlock across `VAR-*` | `ATP-WIP-001` (Acceptance Test Plan) | Vehicle-level EU 2021/535 and UNECE R45 type-approval acceptance | `REQ-WIP-FN-001`..`003`, `REQ-BODY-WIP-001` | **Status**: Approved |
| `SYS.1` | `SYS1-WIP-001` | Vehicle functional and safety goals: 98 % / 80 % vision coverage, 10–55 / ≥45 cycles/min, ≤100 N notch not applicable, 15 s stall and −18 °C dry wipe, forward visibility [Ref 2] | `ATP-WIP-002` (Vehicle Acceptance) | HARA/SOTIF review, windscreen field and sweep-frequency witness, snow-block test | `REQ-WIP-SF-001`, `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005` | **Status**: Approved |
| `SYS.2` | `SYS2-WIP-001` | Allocation to `ZCU-FL`, LIN RLS and wiper mechatronic node, TSRs, stall cut-off ≤1 s *(illustrative)*, SecOC/E2EXf, G2 + G1 + G5 gates | `STP-WIP-001` (System Test Plan) | HIL RLS timeout, park fault, crank dip, stall and UDSonLIN gateway | `REQ-WIP-PT-001`, `REQ-WIP-SF-002`, `REQ-WIP-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-WIP-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for loss of visibility, unintended motion, stall blindness and rain-sensor fouling | `ATP-WIP-003` (Safety/SOTIF Acceptance) | Confirm canonical ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-WIP-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-WIP-001` | H-bridge/relay, shunt current sense, Hall/park acquisition, washer pump HSD, SBC watchdog, ISO 16750-2 / LV 124 | `STP-WIP-002` (Hardware Integration Test) | Bench locked-rotor, −18 °C dry wipe, E-19/E-22, thermal derate | `REQ-WIP-EN-001`..`003`, `REQ-BODY-WIP-005` | **Status**: Approved |
| `SWE.1` | `SWE1-WIP-001` | Software safety/security requirements: dual-inverted H-bridge enable, E2E/SecOC rejection, stall cut-off, park plausibility, RLS fallback, Dem reporting | `ITP-WIP-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, stall/fallback and diagnostic negative tests | `REQ-WIP-SF-003`, `REQ-WIP-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-WIP-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10/20 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 6] | `ITP-WIP-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-WIP-PT-002`, `REQ-WIP-DI-002`, `REQ-WIP-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-WIP-001` | Module/detailed design: per-SWC state machines, rain-to-dwell map, park/stall plausibility, bounded loops, error return codes | `UTP-WIP-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-WIP-DI-003`, `REQ-WIP-CF-003`, `REQ-WIP-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-WIP-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-WIP-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-WIP-SF-002`, `REQ-WIP-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-WIP-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-WIP-001`/`002`, `HAZ-WIP-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-WIP-001`, `STP-WIP-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-WIP-001` | HARA / FTA / SOTIF for visibility, park and stall | Feeds `SYS1-WIP-001` Safety Goal and `SYS2-WIP-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-WIP-001`, `ITP-WIP-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-WIP-001`, `UTP-WIP-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-WIP-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-WIP-FN-001` → `SYS2-WIP-001` → `SWC-WIPER-SPEED` → `UTP-WIP-001`, verified by `ATP-WIP-002` sweep-frequency witness. **Implements**: `REQ-WIP-DI-002` → `SWC-WIPER-DIAG` → `ITP-WIP-002` UDSonLIN test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "PARKED" as PARKED
  state "LOW_HIGH" as LOW_HIGH
  state "INTERMITTENT_AUTO" as INTERMITTENT_AUTO
  state "WASH_WIPE" as WASH_WIPE
  state "PARKING" as PARKING
  state "SERVICE_POSITION" as SERVICE_POSITION
  state "STALL_FAULT" as STALL_FAULT
  state "DIAG_OVERRIDE" as DIAG_OVERRIDE
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Stalk LIN pulse or CAN wake"
  WAKE_QUALIFY --> PARKED: "Park plausibility valid"
  WAKE_QUALIFY --> STALL_FAULT: "Park switch contradiction or supply invalid"
  PARKED --> LOW_HIGH: "Manual LOW or HIGH and E2E OK"
  PARKED --> INTERMITTENT_AUTO: "AUTO with valid RLS or fixed fallback"
  LOW_HIGH --> PARKING: "Stalk OFF"
  INTERMITTENT_AUTO --> PARKING: "Stalk OFF"
  WASH_WIPE --> PARKING: "Wash cycles complete"
  PARKING --> PARKED: "Park switch and Hall confirm target"
  PARKING --> STALL_FAULT: "Park timeout or stall"
  LOW_HIGH --> STALL_FAULT: "Current high and Hall low"
  INTERMITTENT_AUTO --> STALL_FAULT: "Current high and Hall low"
  LOW_HIGH --> WASH_WIPE: "Washer request and supply valid"
  PARKED --> SERVICE_POSITION: "Ignition OFF stalk sequence"
  SERVICE_POSITION --> PARKING: "Ignition ON or wiper input"
  PARKED --> DIAG_OVERRIDE: "0x27 or 0x29 session and standstill"
  DIAG_OVERRIDE --> PARKING: "Session end or timeout"
  PARKED --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-BODY-WIP-001`, `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-008`.

### 4.4 Diagram — global RLS loss, stall and diagnostic interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-STALL" as STL
  participant "SWC-WIPER-PARK" as PRK
  participant "H-bridge and Motor" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem and Dcm" as DEM
  RLS->>SPD: "LIN RainIntensity frame with counter"
  SPD->>PRK: "WiperMode AUTO dwell target"
  PRK->>HW: "Dual-inverted enable and direction"
  HW-->>STL: "Current and Hall speed"
  HW-->>PRK: "Park switch and Hall angle"
  HW-->>STL: "Current above stall limit with no Hall edges"
  STL->>HW: "Hardware cut-off and reverse retry"
  STL->>DEM: "Dem_SetEventStatus stall with voltage current snapshot"
  RLS--xSPD: "LIN supervision timeout 60 ms or 1 s per coded profile"
  SPD->>SPD: "Fall back to fixed intermittent AUTO"
  DIAG->>DEM: "UDS 0x19 DTC read and 0x14 clear"
```

Traces: `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010`.

---
