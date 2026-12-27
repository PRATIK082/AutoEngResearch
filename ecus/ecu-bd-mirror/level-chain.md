# ECU-BD-MIRROR Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-MIR-001` | Body indirect-vision domain intent: adjustable/foldable/dimmable/heated mirrors, UN R46 CMS readiness, legal side repeaters and parked-current policy across `VAR-*` | `REQ-MIR-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-MIR-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-MIR-001` | Vehicle functional and safety goals: fold travel ≤ 10 s *(illustrative)*, jam stop ≤ 500 ms *(illustrative)*, reverse clear ≤ 1 s *(illustrative)*, 90 ± 30/min repeater [Ref 7] and UN R46 CMS field-of-view/warning [Ref 1] | `REQ-MIR-FN-001`, `REQ-MIR-SF-001`, `REQ-BODY-MIR-002`, `REQ-BODY-MIR-010` | `ATP-MIR-002` (Vehicle Acceptance) | HARA validation, track test, UN R46 / FMVSS 111 / UN R48 witness | **Status**: Approved |
| `HAZ` | `HAZ-MIR-001` | Hazard: unintended or obstructed mirror fold causes pinch or loss of indirect vision; example published body HARA literature rates power-window unintended closing at ASIL A [Ref 22], so mirror fold pinch is ASIL-A/B *(illustrative pending OEM HARA)* | `REQ-MIR-SF-001`, `REQ-MIR-PT-001` | `ATP-MIR-002` | Hazard-to-goal trace, force/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-MIR-001` | Allocate fold/dim/heat/diag SWCs to `ZCU-FL`/`ZCU-FR`, CAN FD + LIN 2.2A + CMS SOME/IP health, TSRs, 2 ms hardware cut-off *(illustrative)*, SecOC/E2EXf, G2 + G1 gates | `REQ-MIR-PT-001`, `REQ-MIR-SF-002`, `REQ-MIR-IF-001` | `STP-MIR-001` (System Test Plan) | HIL network fault injection, pinch timing, zone failover | **Status**: Approved |
| `HWE` | `HWE-MIR-001` | Dual H-bridge with current sense and Hall feedback, electrochromic ramp driver, heater high-side, glare ADC, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-MIR-EN-001`..`003`, `REQ-MIR-SF-002` | `STP-MIR-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, EMC, thermal derate | **Status**: Approved |
| `SWE.1` | `SWE1-MIR-001` | Software safety and security requirements: dual-inverted fold enables, E2E checks, SecOC rejection, reverse clear dominance, cooldown, Dem reporting, FFI | `REQ-MIR-SF-003`, `REQ-MIR-SE-001`..`003` | `ITP-MIR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-MIR-001` / `ARCH-MIR-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 5/10/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 12, Ref 13, Ref 18] | `REQ-MIR-PT-002`, `REQ-MIR-DI-002`, `REQ-MIR-CF-002` | `ITP-MIR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-MIR-001` / `MOD-MIR-001` | Module/detailed design: per-SWC state machines, fold debounce/plausibility, dimming curve, heater duty timer, bounded loop and error return codes | `REQ-MIR-DI-003`, `REQ-MIR-CF-003`, `REQ-MIR-IF-002` | `UTP-MIR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-MIR-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-MIR-SF-002`, `REQ-MIR-SE-002` | `UTP-MIR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-MIR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-MIR-001`/`002`, `HAZ-MIR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-MIR-001`, `STP-MIR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-MIR-001` | HARA / FTA / FMEA for fold pinch, indirect vision and CMS readiness | Feeds `SYS1-MIR-001` Safety Goal and `SYS2-MIR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-MIR-001`, `ITP-MIR-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-MIR-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-MIR-001`, `UTP-MIR-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-MIR-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-MIR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-MIR-001` **Implements**: `SYS2-MIR-001`; `SWE2-MIR-001` / `ARCH-MIR-001` **Implements**: `SWE1-MIR-001`; `SWE3-MIR-001` / `MOD-MIR-001` **Implements**: `ARCH-MIR-001`; `SWE4-MIR-001` **Implements**: `MOD-MIR-001`. **Status**: Approved *(pending OEM HARA, UN R46 type-approval and CMS integration sign-off)*.

### 4.3 Diagram — global fold, reverse clear and CMS handshake interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "HPC-COCKPIT" as HPC
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-FOLD" as FOLD
  participant "SWC-BD-MIR-DIM" as DIM
  participant "LIN Mirror Node" as NODE
  participant "Dem and Dcm" as DEM
  BCM->>DIAG: "LockState LOCKED and SecOC MAC"
  DIAG->>FOLD: "Validated auto-fold request via RTE"
  FOLD->>NODE: "LIN fold motor ON with payload counter"
  NODE-->>FOLD: "Current and Hall no-progress stall"
  FOLD->>NODE: "Hardware cut-off and bounded retry limit"
  FOLD->>DEM: "Dem_SetEventStatus fold stall with snapshot"
  HPC->>DIAG: "ReverseGearActive SOME/IP with sequence counter"
  DIAG->>DIM: "Validated reverse state"
  DIM->>DIM: "Force high-reflectance clear within 1 s"
  HPC->>DIAG: "CmsHealthState loss of field of view"
  DIAG->>HPC: "Driver warning request and degraded mirror state"
  DIAG->>DEM: "CMS readiness DTC and security event"
```

Traces: `REQ-MIR-FN-001`, `REQ-MIR-FN-003`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-010`.

---
