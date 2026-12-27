# ECU-BD-AQ Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-aq.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AQ-001` | Body cabin-air domain intent: PM/VOC monitoring, bounded recirculation advice, fragrance dosing and ioniser comfort with defrost dominance and cabin-air compliance across `VAR-*` | `REQ-AQ-FN-001`..`003`, `REQ-BODY-CLI-005` | `ATP-AQ-001` (Acceptance Test Plan) | Vehicle-level comfort, SOTIF and cabin-air acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-AQ-001` | Vehicle functional goals: bounded AQI, 10-min recirc limit *(illustrative)*, defrost fresh-air dominance [Ref 1], dose-per-hour bound and ioniser leakage/ozone inhibit *(assumption)* | `REQ-AQ-FN-001`, `REQ-AQ-SF-001`, `REQ-BODY-CLI-005` | `ATP-AQ-002` (Vehicle Acceptance) | Vehicle air-quality test, defrost witness, cabin-air/ozone chamber | **Status**: Approved |
| `HAZ` | `HAZ-AQ-001` | SOTIF / hazard analysis: PM sensor cross-sensitivity, stale recirculation fogging, fragrance nuisance and ioniser HV leakage; QM function with FFI boundary to ASIL-B ZCU visibility tasks [Ref 7, Ref 16] | `REQ-AQ-SF-001`, `REQ-AQ-SF-003` | `ATP-AQ-002` | SOTIF review, FFI and fault-injection sign-off | **Status**: Approved |
| `SYS.2` | `SYS2-AQ-001` | Allocate PM/VOC, fragrance, ioniser and diag SWCs to `ZCU-FL`, LIN 2.2A + CAN FD + SOME/IP health, 500 ms LIN timeout *(illustrative)*, SecOC/E2EXf, G2 + G3 client gates | `REQ-AQ-PT-001`, `REQ-AQ-SF-002`, `REQ-AQ-IF-001` | `STP-AQ-001` (System Test Plan) | HIL sensor injection, defrost arbitration, network fault injection | **Status**: Approved |
| `HWE` | `HWE-AQ-001` | PM/VOC LIN sensor interface, dosing pump driver with eFuse, isolated ioniser HV stage and independent leakage comparator, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-AQ-EN-001`..`003`, `REQ-AQ-SF-002` | `STP-AQ-002` (Hardware Integration Test) | Bench electrical stress, leakage injection, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-AQ-001` | Software safety/SOTIF and security requirements: fresh-air default, defrost dominance, dual-inverted HV enable, E2E/SecOC rejection, Dem reporting, FFI | `REQ-AQ-SF-003`, `REQ-AQ-SE-001`..`003` | `ITP-AQ-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, sensor plausibility and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-AQ-001` / `ARCH-AQ-001` | AUTOSAR CP R26-11 SWC partitioning (4 SWCs), RTE/VFB ports, 20/50/100 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 4, Ref 5, Ref 10] | `REQ-AQ-PT-002`, `REQ-AQ-DI-002`, `REQ-AQ-CF-002` | `ITP-AQ-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-AQ-001` / `MOD-AQ-001` | Module/detailed design: per-SWC state machines, AQI bounds, dose-per-hour timer, HV leakage debounce, bounded loop and error return codes | `REQ-AQ-DI-003`, `REQ-AQ-CF-003`, `REQ-AQ-IF-002` | `UTP-AQ-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-AQ-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted HV safety word, explicit init, Dem call | `REQ-AQ-SF-002`, `REQ-AQ-SE-002` | `UTP-AQ-002` (Unit Verification Report) | Static analysis, boundary values, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-AQ-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-AQ-001`/`002`, `HAZ-AQ-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-AQ-001`, `STP-AQ-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-AQ-001` | SOTIF / hazard / FFI analysis for sensor limits, recirculation fogging and ioniser HV | Feeds `SYS1-AQ-001` goals and `SYS2-AQ-001` TSR | SOTIF and FFI review | **Status**: Approved |
| `ARCH-AQ-001`, `ITP-AQ-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-AQ-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-AQ-001`, `UTP-AQ-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-AQ-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-AQ-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-AQ-001` **Implements**: `SYS2-AQ-001`; `SWE2-AQ-001` / `ARCH-AQ-001` **Implements**: `SWE1-AQ-001`; `SWE3-AQ-001` / `MOD-AQ-001` **Implements**: `ARCH-AQ-001`; `SWE4-AQ-001` **Implements**: `MOD-AQ-001`. **Status**: Approved *(pending OEM cabin-air calibration, SOTIF sign-off and market emission/ozone test report)*.

### 4.3 Diagram — global air quality, defrost dominance and fault interaction

```mermaid
sequenceDiagram
  participant "HPC-COCKPIT" as HPC
  participant "ECU-BD-HVAC" as HVAC
  participant "SWC-BD-AQ-DIAG" as DIAG
  participant "SWC-BD-PM-VOC" as PM
  participant "SWC-BD-FRAGRANCE" as FRAG
  participant "SWC-BD-IONISER" as ION
  participant "Dem" as DEM
  HPC->>DIAG: "FragranceCmd and IoniserCmd SOME/IP with sequence counter"
  DIAG->>PM: "Validated sensor frames via RTE"
  PM->>HVAC: "AirQualityIndex and RecircAdvice"
  DIAG->>FRAG: "Authorised dosing request"
  DIAG->>ION: "Authorised HV enable"
  HVAC->>DIAG: "DefrostReq CAN FD SecOC"
  DIAG->>PM: "Defrost dominance: close auto-recirculation"
  DIAG->>FRAG: "Suspend dosing and fresh-air purge"
  DIAG->>ION: "De-energise HV stage"
  PM->>DEM: "Dem_SetEventStatus PM2.5 LIN timeout U1D43-87"
  DIAG->>HPC: "Air-quality degraded state and fresh-air default"
```

Traces: `REQ-AQ-FN-001`, `REQ-AQ-SF-001`, `REQ-AQ-DI-003`, `REQ-BODY-CLI-005`.

---
