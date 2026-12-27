# ECU-BD-PTG Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-PTG-001` | D4 power-tailgate intent: QC/T 1210-2024 strip/bottom anti-pinch, authenticated hands-free, height memory, safe latch across `VAR-*` | `ATP-PTG-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | `REQ-PTG-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-PTG-001` | Vehicle functional and safety goals: <=50 N strip / <=150 N bottom [Ref 10], FMVSS 118 exclusion [Ref 11], FMVSS 206 latch, HARA ASIL A vs B (G-03) | `ATP-PTG-002` (Vehicle Acceptance) | Force-bench witness, bump discrimination and HARA sign-off | `REQ-PTG-FN-001`, `REQ-PTG-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-PTG-001` | Allocation to `ZCU-RR` I/O island (G2 + G1), CAN FD + LIN, TSR dual-channel plausibility, FHTI <=100 ms *(assumption)*, SecOC/E2EXf | `STP-PTG-001` (System Test Plan) | HIL FHTI, strip/bottom force bench, crank dip and crash inhibit | `REQ-PTG-PT-001`, `REQ-PTG-SF-002`, `REQ-PTG-IF-001` | **Status**: Approved |
| `HWE` | `HWE-PTG-001` | H-bridge, eFuse comparator, strip/current/Hall sensing, power latch feedback, SBC watchdog and hardware cut-off | `STP-PTG-002` (Hardware Integration Test) | Bench stall, short circuit, E-19/E-22, thermal derate and cut-off timing | `REQ-PTG-EN-001`..`003`, `REQ-PTG-SF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-PTG-001` | Software safety and security requirements: zone-aware pinch fusion, dual-inverted enables, E2E checks, kick auth, FFI, Dem reporting | `ITP-PTG-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E, SecOC and diagnostic verification | `REQ-PTG-FN-002`, `REQ-PTG-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-PTG-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/5/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-PTG-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-PTG-PT-002`, `REQ-PTG-DI-001`, `REQ-PTG-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-PTG-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch filter, strip/bottom zone predicates, bounded loops and error codes | `UTP-PTG-001` (Unit Test Plan) | Unit boundary, sensor fault injection, state coverage, WCET | `REQ-PTG-DI-002`, `REQ-PTG-CF-003`, `REQ-PTG-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-PTG-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted direction word, explicit init, Dem call | `UTP-PTG-002` (Unit Verification Report) | Static analysis, MC/DC on safety guards, object-code and compiler check | `REQ-PTG-SF-002`, `REQ-PTG-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-PTG-001`..`002` | `DOM-PTG-001`, `SYS1-PTG-001` | `REQ-PTG-FN-001`..`003`, `REQ-PTG-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-PTG-01`..`06` pass; strip <=50 N and bottom <=150 N witnessed; FMVSS 206 latch verified |
| System | `STP-PTG-001`..`002` | `SYS2-PTG-001`, `HWE-PTG-001` | **Implements**: `SYS2-PTG-001`, `HWE-PTG-001` | `**Status**: Approved` on `HWE` | HIL FHTI, crash inhibit, E-19/E-22 and thermal cut-off pass |
| Integration | `ITP-PTG-001`..`002` | `SWE1-PTG-001`, `SWE2-PTG-001` | **Implements**: `SWE1-PTG-001`, `SWE2-PTG-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, kick-auth gate and height learn pass |
| Unit | `UTP-PTG-001`..`002` | `SWE3-PTG-001`, `SWE4-PTG-001` | **Implements**: `SWE3-PTG-001`, `SWE4-PTG-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on pinch guards; WCET within budget |

`SWE1-PTG-001` **Implements**: `SYS2-PTG-001`; `SWE2-PTG-001` **Implements**: `SWE1-PTG-001`; `SWE3-PTG-001` **Implements**: `SWE2-PTG-001`; `SWE4-PTG-001` **Implements**: `SWE3-PTG-001`. **Status**: Approved *(pending OEM HARA, TARA and pinch-bench calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-PTG-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-PTG-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-PTG-001`, `STP-PTG-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-PTG-001` | HARA / FTA / FMEA for tailgate anti-pinch, drop and latch | Feeds `SYS1-PTG-001` Safety Goal and `SYS2-PTG-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-PTG-001`, `ITP-PTG-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-PTG-001`, `UTP-PTG-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-PTG-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — kick-auth, pinch pause/reversal and latch sequence

```mermaid
sequenceDiagram
  participant "ECU-BD-KICK" as KICK
  participant "SWC-PTG-HEIGHT-DIAG" as HEIGHT
  participant "SWC-PTG-PINCH" as PINCH
  participant "SWC-PTG-DRIVE" as DRV
  participant "H-bridge and strip" as HW
  participant "Dem and Dcm" as DEM
  KICK->>HEIGHT: "KickAuth plus proximity authorised"
  HEIGHT->>DRV: "TailgateCmd close to height memory with SecOC and E2E"
  DRV->>HW: "Dual-inverted close enable"
  HW-->>PINCH: "Pinch strip force and bottom-zone current estimate"
  PINCH->>DRV: "Strip > 50 N or bottom > 150 N, pause or reverse"
  DRV->>HW: "Cut-off and reverse or pause"
  DRV->>DEM: "Dem pinch event with voltage current strip snapshot"
  DRV-->>HEIGHT: "TailgatePosition and LatchState confirmed"
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-PT-001`, `REQ-PTG-DI-002`, [Ref 10].

---
