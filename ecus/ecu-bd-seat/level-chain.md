# ECU-BD-SEAT Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SEAT-001` | D4 seat intent: occupancy plausibility, safe position/memory motion, thermal-safe heating, crank shedding and diagnostics across `VAR-*` | `ATP-SEAT-001` (Acceptance Test Plan) | Vehicle-level occupancy, comfort and thermal acceptance | `REQ-SEAT-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-SEAT-001` | Vehicle functional and safety goals: occupancy interface to restraint controller, motion trap and heater burn prevention, HARA confirmation *(illustrative ASIL-B)* | `ATP-SEAT-002` (Vehicle Acceptance) | Occupancy load-matrix and restraint-interface HARA sign-off | `REQ-SEAT-FN-001`, `REQ-SEAT-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SEAT-001` | Allocation to `ZCU-FL/FR/RL/RR`, CAN FD + LIN, TSR dual-channel plausibility, eFuse hardware cut-off, FFI, SecOC/E2EXf | `STP-SEAT-001` (System Test Plan) | HIL occupancy fault injection, crank dips, crash inhibit and heater stall | `REQ-SEAT-PT-001`, `REQ-SEAT-SF-002`, `REQ-SEAT-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SEAT-001` | Mat analogue front-end, high-side/eFuse heater groups, current/temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off | `STP-SEAT-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, thermal derate | `REQ-SEAT-EN-001`..`003`, `REQ-SEAT-SF-002` | **Status**: Approved |
| `SWE.1` | `SWE1-SEAT-001` | Software safety and security requirements: dual-inverted enables, occupancy validity flags, E2E checks, SecOC rejection, `UNKNOWN` fallback, Dem reporting | `ITP-SEAT-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-SEAT-SF-003`, `REQ-SEAT-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SEAT-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-SEAT-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SEAT-PT-002`, `REQ-SEAT-DI-001`, `REQ-SEAT-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SEAT-001` | Module/detailed design: per-SWC state machines, occupancy plausibility, motor stagger, heater derate curves, bounded loops and error codes | `UTP-SEAT-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SEAT-DI-002`, `REQ-SEAT-CF-003`, `REQ-SEAT-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SEAT-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-SEAT-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SEAT-SF-002`, `REQ-SEAT-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SEAT-001`..`002` | `DOM-SEAT-001`, `SYS1-SEAT-001` | `REQ-SEAT-FN-001`..`003`, `REQ-SEAT-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SEAT-01`..`06` pass; occupancy matrix and restraint interface signed off |
| System | `STP-SEAT-001`..`002` | `SYS2-SEAT-001`, `HWE-SEAT-001` | **Implements**: `SYS2-SEAT-001`, `HWE-SEAT-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FFI, E-19/E-22 and thermal derate pass |
| Integration | `ITP-SEAT-001`..`002` | `SWE1-SEAT-001`, `SWE2-SEAT-001` | **Implements**: `SWE1-SEAT-001`, `SWE2-SEAT-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, variant coding and occupancy fallback pass |
| Unit | `UTP-SEAT-001`..`002` | `SWE3-SEAT-001`, `SWE4-SEAT-001` | **Implements**: `SWE3-SEAT-001`, `SWE4-SEAT-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on safety guards; WCET within budget |

`SWE1-SEAT-001` **Implements**: `SYS2-SEAT-001`; `SWE2-SEAT-001` **Implements**: `SWE1-SEAT-001`; `SWE3-SEAT-001` **Implements**: `SWE2-SEAT-001`; `SWE4-SEAT-001` **Implements**: `SWE3-SEAT-001`. **Status**: Approved *(pending OEM HARA, TARA and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SEAT-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SEAT-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SEAT-001`, `STP-SEAT-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SEAT-001` | HARA / FTA / FMEA for occupancy, motion trap and heater thermal | Feeds `SYS1-SEAT-001` Safety Goal and `SYS2-SEAT-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SEAT-001`, `ITP-SEAT-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SEAT-001`, `UTP-SEAT-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SEAT-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — occupancy, crank shed and crash interaction

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-SEAT-OCCUP" as OCC
  participant "SWC-SEAT-ROUTE" as ROUTE
  participant "SWC-SEAT-HEAT-DIAG" as HEAT
  participant "Dem and Dcm" as DEM
  OCC->>SRS: "OccupancyState with validity and E2E"
  ROUTE->>OCC: "SeatPosition and buckle plausibility"
  HEAT->>DEM: "Thermal derate event and snapshot"
  PWRMGR->>HEAT: "ShedCommand cold crank"
  HEAT->>HEAT: "Shed heater and ventilation, retain occupancy"
  HEAT-->>OCC: "Occupancy interface retained"
  SRS->>ROUTE: "Crash signal with independent E2E"
  ROUTE->>ROUTE: "Inhibit all seat motion"
  ROUTE->>DEM: "Snapshot voltage and seat position"
```

Traces: `REQ-SEAT-FN-001`, `REQ-SEAT-SF-003`, `REQ-SEAT-EN-001`, `REQ-BD-FN-004`.

---
