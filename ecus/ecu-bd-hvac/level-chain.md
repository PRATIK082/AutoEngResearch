# ECU-BD-HVAC Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HVAC-001` | D4 HVAC intent: windshield visibility, zone comfort, safe blower/flap actuation, µA parked current and diagnostic service across `VAR-*` | `ATP-HVAC-001` (Acceptance Test Plan) | Vehicle-level defrost, comfort and energy acceptance | `REQ-HVAC-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-HVAC-001` | Vehicle functional and safety goals: defrost availability, recirculation veto, blower thermal safety, HARA confirmation of ASIL-B *(illustrative)* | `ATP-HVAC-002` (Vehicle Acceptance) | HARA validation, fog-chamber and cold-crank acceptance | `REQ-HVAC-FN-001`, `REQ-HVAC-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-HVAC-001` | Allocation to `ZCU-FL` + edge blower/flap modules; CAN FD + LIN + SOME/IP; TSR, FTTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G3 client | `STP-HVAC-001` (System Test Plan) | HIL network fault injection, defrost FTTI, crank dips, rear-zone gateway | `REQ-HVAC-PT-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-IF-001` | **Status**: Approved |
| `HWE` | `HWE-HVAC-001` | Blower eFuse groups, current/temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-HVAC-002` (Hardware Integration Test) | Bench electrical stress, stall/short circuit, E-19/E-22, thermal derate | `REQ-HVAC-EN-001`..`003`, `REQ-BD-SF-004` | **Status**: Approved |
| `SWE.1` | `SWE1-HVAC-001` | Software safety and security requirements: dual-inverted enables, E2E checks, SecOC rejection, defrost dominance, shed priority, Dem reporting, FFI | `ITP-HVAC-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-HVAC-SF-003`, `REQ-HVAC-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-HVAC-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-HVAC-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-HVAC-PT-002`, `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HVAC-001` | Module/detailed design: per-SWC state machines, defrost arbitration table, flap/blower plausibility, bounded loops and error return codes | `UTP-HVAC-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-HVAC-DI-003`, `REQ-HVAC-CF-003`, `REQ-HVAC-IF-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HVAC-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-HVAC-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-HVAC-SF-002`, `REQ-HVAC-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-HVAC-001`..`002` | `DOM-HVAC-001`, `SYS1-HVAC-001` | `REQ-HVAC-FN-001`..`003`, `REQ-HVAC-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-HVAC-01`..`06` pass; fog-chamber defrost and crank acceptance witnessed |
| System | `STP-HVAC-001`..`002` | `SYS2-HVAC-001`, `HWE-HVAC-001` | **Implements**: `SYS2-HVAC-001`, `HWE-HVAC-001` | `**Status**: Approved` on `HWE` | HIL fault injection, FTTI, E-19/E-22 and thermal derate pass |
| Integration | `ITP-HVAC-001`..`002` | `SWE1-HVAC-001`, `SWE2-HVAC-001` | **Implements**: `SWE1-HVAC-001`, `SWE2-HVAC-001` | `**Status**: Approved` on `SWE.2` | SecOC/E2EXf, UDS/UDSonLIN, variant coding and rear-zone gateway pass |
| Unit | `UTP-HVAC-001`..`002` | `SWE3-HVAC-001`, `SWE4-HVAC-001` | **Implements**: `SWE3-HVAC-001`, `SWE4-HVAC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on safety guards; WCET within budget |

`SWE1-HVAC-001` **Implements**: `SYS2-HVAC-001`; `SWE2-HVAC-001` **Implements**: `SWE1-HVAC-001`; `SWE3-HVAC-001` **Implements**: `SWE2-HVAC-001`; `SWE4-HVAC-001` **Implements**: `SWE3-HVAC-001`. **Status**: Approved *(pending OEM HARA, TARA and calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-HVAC-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-HVAC-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-HVAC-001`, `STP-HVAC-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-HVAC-001` | HARA / FTA / FMEA for defrost, blower stall and thermal | Feeds `SYS1-HVAC-001` Safety Goal and `SYS2-HVAC-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-HVAC-001`, `ITP-HVAC-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-HVAC-001`, `UTP-HVAC-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-HVAC-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — global defrost, cold-crank and rear-zone interaction

```mermaid
sequenceDiagram
  participant "HMI or HPC" as HPC
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "LIN blower and flap nodes" as LIN
  participant "Dem and Dcm" as DEM
  HPC->>DEF: "DefrostReq SOME/IP with sequence counter"
  DEF->>BLEND: "OutsideAir and WindshieldBlend override"
  DEF->>BLOW: "DefrostBlowerDuty with E2E"
  BLEND->>LIN: "LIN flap position commands"
  LIN-->>BLEND: "FlapPos and stall status with counter"
  PWRMGR->>BLOW: "ShedCommand cold crank"
  BLOW->>BLOW: "Shed comfort blower, keep defrost minimum"
  BLOW->>DEM: "Dem event on stall or eFuse trip"
  DEF->>DEM: "Snapshot voltage and defrost state"
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-PT-001`, `REQ-HVAC-SF-003`, `REQ-HVAC-EN-001`.

---
