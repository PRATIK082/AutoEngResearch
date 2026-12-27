# ECU-BD-SUNSH Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SUNSH-001` | D4 domain intent: powered sunshade/panoramic shade comfort with normatively bounded anti-pinch reversal, roof/tint interlock, µA-class sleep and diagnostic service **Implements**: `DOM-BD-001` | `ATP-SUNSH-001` (Acceptance Test Plan) | Vehicle-level comfort, regulatory witness and customer acceptance | `REQ-SUNSH-FN-001`..`003`, `UC-BD-07` | **Status**: Approved |
| `SYS.1` | `SYS1-SUNSH-001` | Vehicle functional and safety goals: reverse before >100 N in 4–200 mm, compliant reopen travel, roof/shade/tint interlock, HARA-based ASIL attribution [Ref 1, Ref 2, Ref 3, Ref 4, Ref 14] | `ATP-SUNSH-002` (Vehicle Acceptance) | UN R21 / GB 11552 / FMVSS 118 / QC/T 1210-2024 test-rod witness and HARA validation | `REQ-SUNSH-FN-001`, `REQ-SUNSH-SF-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SUNSH-001` | Allocation to `ZCU-FL` + local roof LIN motor node, 5 ms local reversal loop, E2EXf/SecOC, FTTI ≤100 ms *(assumption)*, G1/G2/G4 gates | `STP-SUNSH-001` (System Test Plan) | HIL pinch fault injection, reversal timing, interlock matrix, cold-crank shed | `REQ-SUNSH-PT-001`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-SUNSH-001` | HARA / FTA / FMEA for trap, unintended closing, thermal runaway and SEooC-FFI assumptions toward `ECU-BD-SRF` and `ECU-BD-BCM` *(illustrative)* | ISO 26262 safety review | Confirm QM vs ASIL A/B and FFI criteria [Ref 14, Ref 22] | `REQ-SUNSH-SF-001`..`003` | **Status**: Approved |
| `HWE` | `HWE-SUNSH-001` | H-bridge, current shunt, Hall/end-stop, pinch-strip analogue comparator, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / QC/T 1210-2024 limits | `STP-SUNSH-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, comparator trip, −30 °C to +80 °C chamber | `REQ-SUNSH-EN-001`..`003`, `REQ-SUNSH-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SUNSH-001` | Software safety and security requirements: dual-inverted enable, E2E/SecOC rejection, pinch-strip inhibit, comparator independence, Dem reporting | `ITP-SUNSH-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and watchdog verification | `REQ-SUNSH-SF-003`, `REQ-SUNSH-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SUNSH-001` | AUTOSAR CP R26-11 SWC partitioning, RTE/VFB ports, 5 ms drive/pinch + 10 ms coord/diag scheduling, BSW E2EXf/SecOC/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 9, Ref 10, Ref 11] | `ITP-SUNSH-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SUNSH-PT-002`, `REQ-SUNSH-DI-002`, `REQ-SUNSH-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SUNSH-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch classifier, reversal trajectory table, bounded loops and error return codes | `UTP-SUNSH-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-SUNSH-FN-002`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-CF-001` | **Status**: Approved |
| `SWE.4` | `SWE4-SUNSH-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted H-bridge enable and explicit init | `UTP-SUNSH-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-SUNSH-SF-002`, `REQ-SUNSH-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SUNSH-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SUNSH-001`/`002`, `HAZ-SUNSH-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SUNSH-001`, `STP-SUNSH-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SUNSH-001` | HARA / FTA / FMEA with SEooC-FFI caveats | Feeds `SYS1-SUNSH-001` goals and `SYS2-SUNSH-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SUNSH-001`, `ITP-SUNSH-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SUNSH-001`, `UTP-SUNSH-001`/`002` | Module design + unit test specs | **Implements**: `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SUNSH-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — anti-pinch detection, reversal and diagnostic sequence

```mermaid
sequenceDiagram
  participant "Roof Switch and HPC" as HMI
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "H-bridge Hall Strip and Current" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "Dem and Dcm" as DEM
  HMI->>COORD: "SunshadeCmd one-touch close with E2E"
  COORD->>DRIVE: "Interlocks clear, close enable with dual-inverted word"
  DRIVE->>HW: "H-bridge PWM soft start"
  HW-->>PINCH: "Hall travel, current rise and strip contact"
  PINCH->>PINCH: "4 to 200 mm zone and bump-vs-pinch check"
  alt "Obstacle detected"
    PINCH->>HW: "Hardware comparator cut-off and reverse direction"
    PINCH->>DRIVE: "ReverseCmd target compliant reopen travel"
    PINCH->>DEM: "Dem pinch event with voltage temperature position snapshot"
    DRIVE-->>COORD: "SunshadeStatus reversed"
  else "Bump rejected and no obstacle"
    PINCH-->>DRIVE: "Continue close, pinch monitor active"
  end
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-002`, `REQ-SUNSH-PT-001`, `REQ-SUNSH-SF-002`.

---
