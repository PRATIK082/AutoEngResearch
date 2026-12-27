# ECU-BD-HORN Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HRN-001` | Body acoustic-warning domain intent: UN R28 audible warning, UN R116 alarm audible output, confirmed lock chirp, pedestrian-alert boundary and parked-current policy across `VAR-*` | `REQ-HRN-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-HRN-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-HRN-001` | Vehicle functional and safety goals: mandatory horn availability within 50 ms *(illustrative)*, alarm audible 25–30 s [Ref 4], chirp suppression on ajar/rejected lock [Ref 3], acoustic priority and independent alarm circuits | `REQ-HRN-FN-001`, `REQ-HRN-SF-001`, `REQ-BODY-DOOR-042`, `REQ-BODY-DOOR-043` | `ATP-HRN-002` (Vehicle Acceptance) | HARA validation, acoustic chamber, UN R28 / UN R116 witness | **Status**: Approved |
| `HAZ` | `HAZ-HRN-001` | Hazard: missing mandatory audible warning or welding of horn relay creates warning unavailability or persistent nuisance; ASIL-B *(illustrative pending OEM HARA)* | `REQ-HRN-SF-001`, `REQ-HRN-PT-001` | `ATP-HRN-002` | Hazard-to-goal trace and acoustic/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-HRN-001` | Allocate drive/arbiter/diag SWCs to `ZCU-FL`, CAN FD + LIN + hardwired switch path, TSRs, SecOC/E2EXf, dual-inverted enables, G2 gate | `REQ-HRN-PT-001`, `REQ-HRN-SF-002`, `REQ-HRN-IF-001` | `STP-HRN-001` (System Test Plan) | HIL priority matrix, network fault injection, switch-path autonomy | **Status**: Approved |
| `HWE` | `HWE-HRN-001` | Horn high-side/relay H-bridge, coil current and contact feedback, independent horn/alarm circuits, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-HRN-EN-001`..`003`, `REQ-HRN-SF-002` | `STP-HRN-002` (Hardware Integration Test) | Bench electrical stress, relay weld, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-HRN-001` | Software safety and security requirements: dual-inverted horn enables, E2E checks, SecOC rejection, priority dominance, fail-silent network outputs, Dem reporting, FFI | `REQ-HRN-SF-003`, `REQ-HRN-SE-001`..`003` | `ITP-HRN-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-HRN-001` / `ARCH-HRN-001` | AUTOSAR CP R26-11 SWC partitioning (3 SWCs), RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 10, Ref 11, Ref 14] | `REQ-HRN-PT-002`, `REQ-HRN-DI-002`, `REQ-HRN-CF-002` | `ITP-HRN-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-HRN-001` / `MOD-HRN-001` | Module/detailed design: per-SWC state machines, priority table, relay-weld debounce, duty timer, bounded loop and error return codes | `REQ-HRN-DI-003`, `REQ-HRN-CF-003`, `REQ-HRN-IF-002` | `UTP-HRN-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-HRN-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-HRN-SF-002`, `REQ-HRN-SE-002` | `UTP-HRN-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-HRN-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-HRN-001`/`002`, `HAZ-HRN-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-HRN-001`, `STP-HRN-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-HRN-001` | HARA / FTA / FMEA for horn availability, relay weld and alarm circuit independence | Feeds `SYS1-HRN-001` Safety Goal and `SYS2-HRN-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-HRN-001`, `ITP-HRN-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-HRN-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-HRN-001`, `UTP-HRN-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-HRN-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-HRN-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-HRN-001` **Implements**: `SYS2-HRN-001`; `SWE2-HRN-001` / `ARCH-HRN-001` **Implements**: `SWE1-HRN-001`; `SWE3-HRN-001` / `MOD-HRN-001` **Implements**: `ARCH-HRN-001`; `SWE4-HRN-001` **Implements**: `MOD-HRN-001`. **Status**: Approved *(pending OEM HARA, UN R28 / UN R116 type-approval and acoustic calibration sign-off)*.

### 4.3 Diagram — global horn priority, alarm and fault interaction

```mermaid
sequenceDiagram
  participant "Horn Switch" as SW
  participant "ECU-BD-BCM" as BCM
  participant "HPC-CENTRAL" as HPC
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Dem" as DEM
  HPC->>DIAG: "PedestrianAlertReq SOME/IP with sequence counter"
  DIAG->>ARB: "Validated low-priority alert request"
  BCM->>DIAG: "AlarmAudibleReq CAN FD with SecOC"
  DIAG->>ARB: "Validated alarm request with top alarm priority"
  ARB->>DRV: "Alarm acoustic output 25 s to 30 s"
  SW->>ARB: "Hardwired horn switch dominant"
  ARB->>DRV: "Immediate mandatory horn preemption"
  DRV->>DEM: "Dem_SetEventStatus relay weld with voltage current"
  BCM->>DIAG: "Valid unset command SecOC freshness valid"
  DIAG->>ARB: "Alarm stop request"
  ARB->>DRV: "De-energise outputs, remaining alarm aspects intact"
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`.

---
