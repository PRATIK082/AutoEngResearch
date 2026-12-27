# ECU-BD-SG Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SG-001` | D4 smart-glass intent: glare reduction, privacy tint, fail-clear visibility, µA parked current and diagnostic service across `VAR-*` | `ATP-SG-001` (Acceptance Test Plan) | Vehicle-level glare, visibility and comfort acceptance | `REQ-SG-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-SG-001` | Vehicle functional requirements: glare/tint mapping, manual override ergonomics [Ref 12], fail-clear visibility policy, QM classification confirmation | `ATP-SG-002` (Vehicle Acceptance) | Night glare track test, driver-visibility and HMI acceptance | `REQ-SG-FN-001`, `REQ-SG-SF-001`, `UC-BD-06` | **Status**: Approved |
| `SYS.2` | `SYS2-SG-001` | Allocation to `ZCU-FL` + LIN tint responders, sensor plausibility, bounded ramp, watchdog/hardware discharge, SecOC/E2EXf where gateway-routed | `STP-SG-001` (System Test Plan) | HIL glare sweep, LIN timeout, discharge timing, crank shed | `REQ-SG-PT-001`, `REQ-SG-SF-002`, `REQ-SG-IF-002` | **Status**: Approved |
| `HWE` | `HWE-SG-001` | Ambient/glare sensor front-end, high-current capacitive-load tint driver, insulation monitoring, SBC watchdog and discharge path, ISO 11983 / ISO 16750-2 / LV 124 limits | `STP-SG-002` (Hardware Integration Test) | Optical transmittance, switching time, humidity/thermal/insulation bench | `REQ-SG-EN-001`..`003`, [Ref 2, Ref 10, Ref 11] | **Status**: Approved |
| `SWE.1` | `SWE1-SG-001` | Software requirements: sensor plausibility, bounded ramp with hysteresis, fail-clear on fault, diagnostic snapshot, FFI from safety partitions | `ITP-SG-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E and diagnostic verification | `REQ-SG-SF-003`, `REQ-SG-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SG-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 20/50 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 2] | `ITP-SG-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SG-PT-002`, `REQ-SG-DI-001`, `REQ-SG-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SG-001` | Module/detailed design: per-SWC state machines, ramp limiter, glare hysteresis, bounded loops and error codes | `UTP-SG-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SG-DI-002`, `REQ-SG-CF-003`, `REQ-SG-IF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-SG-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, fail-clear discharge guard, explicit init, Dem call | `UTP-SG-002` (Unit Verification Report) | Static analysis, branch coverage on fail-clear guards, WCET | `REQ-SG-SF-002`, `REQ-SG-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SG-001`..`002` | `DOM-SG-001`, `SYS1-SG-001` | `REQ-SG-FN-001`..`003`, `REQ-SG-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SG-01`..`06` pass; night-glare and fail-clear visibility accepted |
| System | `STP-SG-001`..`002` | `SYS2-SG-001`, `HWE-SG-001` | **Implements**: `SYS2-SG-001`, `HWE-SG-001` | `**Status**: Approved` on `HWE` | HIL sensor fault injection, ISO 11983 optical tests, E-19/E-22 pass |
| Integration | `ITP-SG-001`..`002` | `SWE1-SG-001`, `SWE2-SG-001` | **Implements**: `SWE1-SG-001`, `SWE2-SG-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, variant coding and coordination pass |
| Unit | `UTP-SG-001`..`002` | `SWE3-SG-001`, `SWE4-SG-001` | **Implements**: `SWE3-SG-001`, `SWE4-SG-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on fail-clear guards; WCET within budget |

`SWE1-SG-001` **Implements**: `SYS2-SG-001`; `SWE2-SG-001` **Implements**: `SWE1-SG-001`; `SWE3-SG-001` **Implements**: `SWE2-SG-001`; `SWE4-SG-001` **Implements**: `SWE3-SG-001`. **Status**: Approved *(pending OEM HARA confirmation of QM boundary and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SG-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SG-001`/`002` | `ATP` acceptance | **Status**: Approved |
| `SYS-SG-001`, `STP-SG-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SG-001` | QM hazard/visibility review (no ASIL allocation; SOTIF glare trade-off) | Feeds `SYS1-SG-001` visibility policy | OEM HARA confirmation | **Status**: Approved |
| `ARCH-SG-001`, `ITP-SG-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SG-001`, `UTP-SG-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SG-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — glare ramp and fail-clear diagnostic sequence

```mermaid
sequenceDiagram
  participant "Glare and RLS sensors" as SENS
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "LIN tint driver" as DRV
  participant "Dem and Dcm" as DEM
  SENS-->>AMB: "Forward ambient and rear glare frames"
  AMB->>RAMP: "GlareDifferential validity true"
  RAMP->>DRV: "Bounded TintLevel ramp with counter"
  DRV-->>RAMP: "Cell voltage and charge current"
  DRV-->>RAMP: "Insulation leakage and ramp stall fault"
  RAMP->>DRV: "Fast discharge to 0 V clear"
  RAMP->>DEM: "Dem tint driver fault with snapshot"
  SENS--xAMB: "LIN timeout on glare sensor"
  AMB->>RAMP: "Invalid flag, inhibit darker tint"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-DI-002`, [Ref 2].

---
