# ECU-BD-SCM-D Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SCMD-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for driver-seat adjustment, memory comfort, obstruction/thermal safety, µA parked sleep and diagnostics | `ATP-SCMD-001` (Acceptance Test Plan) | Vehicle-level comfort, memory, thermal-burn and customer acceptance | `REQ-SCMD-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SCMD-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: prevent seat-motion entrapment and heater burn under single-point faults | `ATP-SCMD-002` (Vehicle Acceptance) | HARA validation, bench obstruction/heater runaway witness, vehicle recall test | `REQ-SCMD-FN-002`, `REQ-SCMD-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SCMD-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended seat movement, NVM corruption, obstruction and heater over-temperature [Ref 7] | `ATP-SCMD-002`, `STP-SCMD-001` | ISO 26262 hazard review, FMEDA, ASIL A/B allocation confirmation | `REQ-SCMD-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-SCMD-001` | `**Implements**:` `HAZ-SCMD-001`, `SYS2-BD-001` — allocation to `ZCU-FL` + seat edge ECU, CAN FD + LIN, cut-off <= 100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 | `STP-SCMD-001` (System Test Plan) | HIL network fault injection, motion/thermal timing, mirror-link coordination, crank dips | `REQ-SCMD-PT-001`, `REQ-SCMD-SF-002`, `REQ-SCMD-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SCMD-001` | `**Implements**:` `SYS2-SCMD-001` — multi-axis H-bridges, heater high-side drivers, current/Hall/NTC conditioning, independent hardware comparators, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-SCMD-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal cut-off, derate and EMC pre-scan | `REQ-SCMD-EN-001`..`003`, `REQ-SCMD-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SCMD-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, profile CRC, recall interlocks, FFI | `ITP-SCMD-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism, NVM and diagnostic verification | `REQ-SCMD-SF-003`, `REQ-SCMD-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SCMD-001` | `**Implements**:` `SWE1-SCMD-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-SCMD-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SCMD-PT-002`, `REQ-SCMD-DI-002`, `REQ-SCMD-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SCMD-001` | `**Implements**:` `SWE2-SCMD-001` — module design: per-SWC state machines, 20 ms switch debounce, obstruction estimator, NTC plausibility, bounded recall and error return codes | `UTP-SCMD-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SCMD-DI-003`, `REQ-SCMD-CF-003`, `REQ-SCMD-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SCMD-001` | `**Implements**:` `SWE3-SCMD-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, profile CRC and Dem call | `UTP-SCMD-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SCMD-SF-002`, `REQ-SCMD-SE-002`, `REQ-SCMD-FN-003` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SCMD-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SCMD-001`/`002`, `HAZ-SCMD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SCMD-001`, `STP-SCMD-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SCMD-001` | HARA / FTA / FMEA for motion, memory and heater | Feeds `SYS1-SCMD-001` Safety Goal and `SYS2-SCMD-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SCMD-001`, `ITP-SCMD-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SCMD-001`, `UTP-SCMD-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SCMD-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — memory recall, obstruction and heater fault interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM and HPC" as BCM
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "SWC-SCM-D-COMFORT-DIAG" as COMFORT
  participant "Axis NTC and comparator hardware" as HW
  participant "Dem" as DEM
  BCM->>MEM: "MemoryRecallReq profile 2 with SecOC freshness"
  MEM->>MEM: "Verify NVM CRC sequence counter and speed zero"
  MEM->>MOTION: "Validated axis targets and mirror profile link"
  MOTION->>HW: "Dual-inverted enable and H-bridge drive"
  HW-->>MOTION: "Motor current and Hall edge rate"
  HW-->>MOTION: "Obstruction current above reference and Hall drop"
  MOTION->>HW: "Stop and reverse up to 20 mm or 2 s"
  MOTION->>DEM: "Dem_SetEventStatus obstruction reversal with snapshot"
  BCM->>COMFORT: "SeatHeatCmd level 2"
  COMFORT->>HW: "PWM heater high-side and NTC readback"
  HW-->>COMFORT: "NTC open fault"
  HW->>HW: "Independent hardware heater cut-off"
  COMFORT->>DEM: "Dem_SetEventStatus heater NTC fault"
```

Traces: `REQ-SCMD-FN-002`, `REQ-SCMD-FN-003`, `REQ-SCMD-DI-003`, `REQ-SCMD-EN-003`.

---
