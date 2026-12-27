# ECU-BD-COL Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-COL-001` | Body driver-control domain intent: stalk/wheel switch matrix, driver override, power column telescope/tilt with obstruction and driving-state interlock, UN R121/FMVSS 101 control identification across `VAR-*` | `REQ-COL-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-COL-001` (Acceptance Test Plan) | Vehicle-level regulatory, ergonomic and safety acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-COL-001` | Vehicle functional and safety goals: stalk latency ≤ 20 ms *(illustrative)*, override integrity, obstruction stop/reverse ≤ 500 ms *(illustrative)*, stationary interlock and UN R21-analogy force target ≤ 100 N *(assumption)* | `REQ-COL-FN-001`, `REQ-COL-SF-001`, `REQ-COL-PT-001` | `ATP-COL-002` (Vehicle Acceptance) | HARA validation, obstruction bench, control/telltale witness [Ref 7] | **Status**: Approved |
| `HAZ` | `HAZ-COL-001` | Hazard: column adjust pinch/entrapment or switch-matrix short generating phantom turn/ADAS-cancel commands; ASIL-B *(illustrative pending OEM HARA)* | `REQ-COL-SF-001`, `REQ-COL-PT-001` | `ATP-COL-002` | Hazard-to-goal trace, FFI and force/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-COL-001` | Allocate mux/adj/override/diag SWCs to `ZCU-FL`, CAN FD + LIN + local matrix/H-bridge, TSRs, 2 ms hardware cut-off *(illustrative)*, SecOC/E2EXf, G2 + G1 gates | `REQ-COL-PT-001`, `REQ-COL-SF-002`, `REQ-COL-IF-001` | `STP-COL-001` (System Test Plan) | HIL network fault injection, obstruction timing, interlock matrix | **Status**: Approved |
| `HWE` | `HWE-COL-001` | Switch-matrix ADC/DIO with window comparators, column H-bridges with current/Hall sense, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-COL-EN-001`..`003`, `REQ-COL-SF-002` | `STP-COL-002` (Hardware Integration Test) | Bench electrical stress, matrix shorts, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-COL-001` | Software safety and security requirements: dual-inverted motor enables, E2E checks, SecOC rejection, fail-silent matrix, speed interlock, Dem reporting, FFI | `REQ-COL-SF-003`, `REQ-COL-SE-001`..`003` | `ITP-COL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-COL-001` / `ARCH-COL-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 4, Ref 5, Ref 14] | `REQ-COL-PT-002`, `REQ-COL-DI-002`, `REQ-COL-CF-002` | `ITP-COL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-COL-001` / `MOD-COL-001` | Module/detailed design: per-SWC state machines, matrix plausibility, obstruction debounce/reversal, speed interlock, bounded loop and error return codes | `REQ-COL-DI-003`, `REQ-COL-CF-003`, `REQ-COL-IF-002` | `UTP-COL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-COL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-COL-SF-002`, `REQ-COL-SE-002` | `UTP-COL-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-COL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-COL-001`/`002`, `HAZ-COL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-COL-001`, `STP-COL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-COL-001` | HARA / FTA / FMEA for column entrapment and phantom override | Feeds `SYS1-COL-001` Safety Goal and `SYS2-COL-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-COL-001`, `ITP-COL-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-COL-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-COL-001`, `UTP-COL-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-COL-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-COL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-COL-001` **Implements**: `SYS2-COL-001`; `SWE2-COL-001` / `ARCH-COL-001` **Implements**: `SWE1-COL-001`; `SWE3-COL-001` / `MOD-COL-001` **Implements**: `ARCH-COL-001`; `SWE4-COL-001` **Implements**: `MOD-COL-001`. **Status**: Approved *(pending OEM HARA, UN R21-analogy column force calibration and ADAS override authority sign-off)*.

### 4.3 Diagram — global stalk, override and column interlock interaction

```mermaid
sequenceDiagram
  participant "Steering Wheel Switch" as SW
  participant "ECU-PT-VCU" as VCU
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "SWC-BD-STALK-MUX" as MUX
  participant "SWC-BD-DRV-OVERRIDE" as OVR
  participant "SWC-BD-COL-ADJ" as ADJ
  participant "Dem" as DEM
  SW->>MUX: "Resolved ADC code and debounce"
  MUX->>DIAG: "Plausibility OK and StalkEvent"
  DIAG->>OVR: "Validated DriverOverride with E2E"
  OVR->>DIAG: "CAN FD broadcast to ADAS and EPS"
  VCU->>DIAG: "VehicleSpeed 0 km/h SecOC"
  DIAG->>ADJ: "Stationary interlock granted"
  ADJ->>ADJ: "Telescope toward memory target"
  VCU->>DIAG: "VehicleSpeed above threshold SecOC"
  DIAG->>ADJ: "Speed interlock violation"
  ADJ->>ADJ: "Immediate motor stop and position hold"
  MUX->>DEM: "Dem_SetEventStatus switch matrix short"
  DIAG->>OVR: "Fail-silent suppress all override outputs"
```

Traces: `REQ-COL-FN-001`, `REQ-COL-FN-002`, `REQ-COL-SF-003`.

---
