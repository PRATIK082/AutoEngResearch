# ECU-BD-SCM-P Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-p.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMP-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for passenger-seat adjustment, memory comfort, occupant classification reporting, thermal safety, µA parked sleep and diagnostics | `ATP-SCMP-001` (Acceptance Test Plan) | Vehicle-level comfort, FMVSS 208 classification, thermal-burn and customer acceptance | `REQ-SCMP-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SCMP-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: prevent seat entrapment and heater burn and ensure invalid classification is never masked | `ATP-SCMP-002` (Vehicle Acceptance) | HARA validation, bench obstruction/heater/classification witness, vehicle airbag-indicator test | `REQ-SCMP-FN-002`, `REQ-SCMP-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SCMP-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended seat movement, NVM corruption, heater overrun and occupant sensor fault [Ref 8, Ref 9] | `ATP-SCMP-002`, `STP-SCMP-001` | ISO 26262 hazard review, FMEDA, ASIL A/B allocation confirmation | `REQ-SCMP-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-SCMP-001` | `**Implements**:` `HAZ-SCMP-001`, `SYS2-BD-001` — allocation to `ZCU-FR` + seat edge ECU, CAN FD + LIN + dedicated SRS interface, cut-off <= 100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 | `STP-SCMP-001` (System Test Plan) | HIL network and SRS fault injection, motion/thermal/classification timing, crank dips | `REQ-SCMP-PT-001`, `REQ-SCMP-SF-002`, `REQ-SCMP-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SCMP-001` | `**Implements**:` `SYS2-SCMP-001` — multi-axis H-bridges, heater high-side drivers, occupant sensing front-end, current/Hall/NTC conditioning, independent hardware comparators, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-SCMP-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal cut-off, occupant sensor fault and EMC pre-scan | `REQ-SCMP-EN-001`..`003`, `REQ-SCMP-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMP-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, profile CRC, recall interlocks, classification validity dominance, FFI | `ITP-SCMP-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism, NVM and SRS-interface verification | `REQ-SCMP-SF-003`, `REQ-SCMP-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SCMP-001` | `**Implements**:` `SWE1-SCMP-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-SCMP-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SCMP-PT-002`, `REQ-SCMP-DI-002`, `REQ-SCMP-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMP-001` | `**Implements**:` `SWE2-SCMP-001` — module design: per-SWC state machines, 20 ms switch debounce, obstruction estimator, NTC and occupant plausibility, bounded recall | `UTP-SCMP-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SCMP-DI-003`, `REQ-SCMP-CF-003`, `REQ-SCMP-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMP-001` | `**Implements**:` `SWE3-SCMP-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, classification validity fail-safe and Dem call | `UTP-SCMP-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SCMP-SF-002`, `REQ-SCMP-SE-002`, `REQ-SCMP-FN-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SCMP-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SCMP-001`/`002`, `HAZ-SCMP-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SCMP-001`, `STP-SCMP-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SCMP-001` | HARA / FTA / FMEA for motion, heater and occupancy | Feeds `SYS1-SCMP-001` Safety Goal and `SYS2-SCMP-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SCMP-001`, `ITP-SCMP-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SCMP-001`, `UTP-SCMP-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SCMP-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — occupant classification, recall abort and SRS invalidity interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-P-OCCUP" as OCCUP
  participant "ECU-CH-SRS" as SRS
  participant "SWC-SCM-P-POS" as POS
  participant "SWC-SCM-P-HEAT-DIAG" as COMFORT
  participant "Sensors and comparators" as HW
  participant "Dem" as DEM
  OCCUP->>HW: "Sample pressure and capacitive element"
  HW-->>OCCUP: "Adult signature valid"
  OCCUP->>SRS: "OccupancyState ADULT and validity VALID with E2E"
  HW-->>OCCUP: "Element open circuit fault"
  OCCUP->>SRS: "OccupancyValidity INVALID within 100 ms with E2E"
  SRS->>SRS: "Adopt default airbag strategy and indicator"
  OCCUP->>DEM: "Dem_SetEventStatus occupant sensor fault"
  BCM->>POS: "MemoryRecallReq profile 1 with SecOC"
  POS->>HW: "Axis H-bridge drive"
  HW-->>POS: "Obstruction current and Hall rate drop"
  POS->>HW: "Stop and reverse up to 20 mm or 2 s"
  BCM->>COMFORT: "SeatHeatCmd level 2"
  HW-->>COMFORT: "NTC above calibrated limit"
  HW->>HW: "Independent hardware heater cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater over-temperature"
```

Traces: `REQ-SCMP-FN-001`, `REQ-SCMP-FN-002`, `REQ-SCMP-FN-003`, `REQ-SCMP-EN-003`.

---
