# ECU-BD-SRF Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SRF-001` | D4 sunroof intent: compliant anti-pinch reversal, road-bump discrimination, crash inhibit, safe diagnostics across `VAR-*` | `ATP-SRF-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | `REQ-SRF-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-SRF-001` | Vehicle functional and safety goals: reverse before 100 N in 4–200 mm [Ref 8, Ref 10, Ref 11], compliant reopening, HARA confirmation of ASIL A vs B (G-03) | `ATP-SRF-002` (Vehicle Acceptance) | UN R21 / GB 11552 / FMVSS 118 test-rod witness and HARA sign-off | `REQ-SRF-FN-001`, `REQ-SRF-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SRF-001` | Allocation to `ZCU-FL` I/O island (G2 + G1), CAN FD + LIN, TSR dual-channel plausibility, FHTI <=100 ms *(assumption)*, SecOC/E2EXf | `STP-SRF-001` (System Test Plan) | HIL FHTI, test-rod reversal, crank dip and crash inhibit | `REQ-SRF-PT-001`, `REQ-SRF-SF-002`, `REQ-SRF-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SRF-001` | H-bridge, eFuse comparator, current/Hall/pinch-strip sensing, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-SRF-002` (Hardware Integration Test) | Bench stall, short circuit, E-19/E-22, thermal derate and cut-off timing | `REQ-SRF-EN-001`..`003`, `REQ-SRF-SF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SRF-001` | Software safety and security requirements: dual-channel pinch detection, dual-inverted direction enable, E2E checks, SecOC rejection, FFI, Dem reporting | `ITP-SRF-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E, SecOC and diagnostic verification | `REQ-SRF-FN-002`, `REQ-SRF-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SRF-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/5/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-SRF-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SRF-PT-002`, `REQ-SRF-DI-001`, `REQ-SRF-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SRF-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch filter, reversal-travel predicates, bounded loops and error codes | `UTP-SRF-001` (Unit Test Plan) | Unit boundary, sensor fault injection, state coverage, WCET | `REQ-SRF-DI-002`, `REQ-SRF-CF-003`, `REQ-SRF-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SRF-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted direction word, explicit init, Dem call | `UTP-SRF-002` (Unit Verification Report) | Static analysis, MC/DC on safety guards, object-code and compiler check | `REQ-SRF-SF-002`, `REQ-SRF-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SRF-001`..`002` | `DOM-SRF-001`, `SYS1-SRF-001` | `REQ-SRF-FN-001`..`003`, `REQ-SRF-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SRF-01`..`06` pass; 4–200 mm force trace below 100 N; market reopen witness |
| System | `STP-SRF-001`..`002` | `SYS2-SRF-001`, `HWE-SRF-001` | **Implements**: `SYS2-SRF-001`, `HWE-SRF-001` | `**Status**: Approved` on `HWE` | HIL FHTI, crash inhibit, E-19/E-22 and thermal cut-off pass |
| Integration | `ITP-SRF-001`..`002` | `SWE1-SRF-001`, `SWE2-SRF-001` | **Implements**: `SWE1-SRF-001`, `SWE2-SRF-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, market coding and end-stop learn pass |
| Unit | `UTP-SRF-001`..`002` | `SWE3-SRF-001`, `SWE4-SRF-001` | **Implements**: `SWE3-SRF-001`, `SWE4-SRF-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on reversal guards; WCET within budget |

`SWE1-SRF-001` **Implements**: `SYS2-SRF-001`; `SWE2-SRF-001` **Implements**: `SWE1-SRF-001`; `SWE3-SRF-001` **Implements**: `SWE2-SRF-001`; `SWE4-SRF-001` **Implements**: `SWE3-SRF-001`. **Status**: Approved *(pending OEM HARA, TARA and pinch-bench calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SRF-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SRF-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SRF-001`, `STP-SRF-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SRF-001` | HARA / FTA / FMEA for sunroof anti-pinch and motor stall | Feeds `SYS1-SRF-001` Safety Goal and `SYS2-SRF-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SRF-001`, `ITP-SRF-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SRF-001`, `UTP-SRF-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SRF-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — pinch event, reversal and diagnostic sequence

```mermaid
sequenceDiagram
  participant "HMI or HPC" as HPC
  participant "SWC-SRF-DRIVE" as DRV
  participant "SWC-SRF-PINCH" as PINCH
  participant "H-bridge and sensors" as HW
  participant "Dem and Dcm" as DEM
  HPC->>DRV: "RoofCmd express close with SecOC and E2E"
  DRV->>HW: "Dual-inverted close enable and PWM"
  HW-->>PINCH: "Motor current and Hall velocity"
  HW-->>PINCH: "Obstruction current rise in 4 to 200 mm zone"
  PINCH->>HW: "H-bridge cut-off and reverse command within FHTI"
  HW-->>DRV: "Hall position moving open"
  DRV->>DEM: "Dem pinch reversal event with snapshot"
  PINCH-->>DRV: "Reversal travel >= compliant threshold"
  DRV-->>HPC: "RoofStatus reversed and one-touch close inhibited"
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-PT-001`, `REQ-SRF-DI-002`, [Ref 8, Ref 11].

---
