# ECU-BD-KICK Level Chain

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-KICK-001` | D4 domain intent: hands-free rear access as QM convenience gated by distance-bounded key authorisation, with fail-silent sensor behaviour and µA-class parked current **Implements**: `DOM-BD-001` | `ATP-KICK-001` (Acceptance Test Plan) | Customer hands-free access acceptance and theft-resistance demonstration | `REQ-KICK-FN-001`..`003`, `UC-BD-08` | **Status**: Approved |
| `SYS.1` | `SYS1-KICK-001` | Vehicle functional and security goals: rear UWB zone authorisation, relay/distance-reduction denial, QM-to-ASIL FFI boundary toward `ECU-BD-PTG` anti-pinch (`<=100 N`, 4–200 mm upstream) [Ref 24, Ref 25] | `ATP-KICK-002` (Vehicle Acceptance) | Track gesture matrix, relay attack rig, UN R116/R162 context review and upstream anti-pinch witness | `REQ-KICK-FN-001`, `REQ-KICK-SF-001`, `REQ-KICK-SE-001` | **Status**: Approved |
| `SYS.2` | `SYS2-KICK-001` | Allocation to `ZCU-RR`, LIN 2.2A electrode front-end + CAN FD SecOC/E2EXf to `ECU-BD-PTG`, TSR/FSR, FFI and G2/G4 gates | `STP-KICK-001` (System Test Plan) | HIL network fault injection, UWB ranging inconsistency, LIN wake/sleep and cold-crank | `REQ-KICK-PT-001`, `REQ-KICK-SF-002`, `REQ-KICK-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-KICK-001` | HARA / TARA / FMEA for false-open theft, unintended tailgate motion, electrode fault and relay amplification; SEooC-FFI assumptions toward `ECU-BD-PTG` and `ECU-BD-PEPS` *(illustrative)* | ISO 26262 safety review + ISO/SAE 21434 TARA review | Confirm QM allocation vs ASIL A/B, attack feasibility rating and FFI criteria [Ref 20, Ref 22] | `REQ-KICK-SF-001`..`003`, `REQ-KICK-SE-001`..`003` | **Status**: Approved |
| `HWE` | `HWE-KICK-001` | Electrode AFE, nano-IQ LDO, ADC/comparator wake, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 limits | `STP-KICK-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, salt/wash environmental and wake-pulse qualification | `REQ-KICK-EN-001`..`003`, `REQ-KICK-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-KICK-001` | Software safety and security requirements: dual-inverted `KickAuth`, SecOC/E2E rejection, UWB distance-bound gate, fail-silent on absence, Dem reporting | `ITP-KICK-001` (Software Integration Test Plan) | SiL/vECU SecOC, E2E, ranging fault and diagnostic verification | `REQ-KICK-SF-003`, `REQ-KICK-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-KICK-001` | AUTOSAR CP R26-11 SWC partitioning, RTE/VFB ports, 5 ms DSP / 10 ms auth / 10 ms wake scheduling, BSW SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 8, Ref 9, Ref 11] | `ITP-KICK-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-KICK-PT-001`, `REQ-KICK-IF-002`, `REQ-KICK-DI-002` | **Status**: Approved |
| `SWE.3` | `SWE3-KICK-001` | Module/detailed design: per-SWC state machines, drift-compensated gesture classifier, authorisation arbiter, bounded loops and explicit error codes | `UTP-KICK-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-KICK-FN-002`, `REQ-KICK-DI-003`, `REQ-KICK-CF-001` | **Status**: Approved |
| `SWE.4` | `SWE4-KICK-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted authorisation word and explicit init | `UTP-KICK-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-KICK-SF-002`, `REQ-KICK-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-KICK-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-KICK-001`/`002`, `HAZ-KICK-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-KICK-001`, `STP-KICK-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-KICK-001` | HARA / TARA / FMEA with SEooC-FFI caveats | Feeds `SYS1-KICK-001` goals and `SYS2-KICK-001` TSR | ISO 26262 / 21434 review | **Status**: Approved |
| `ARCH-KICK-001`, `ITP-KICK-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-KICK-001`, `UTP-KICK-001`/`002` | Module design + unit test specs | **Implements**: `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-KICK-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — relay-attack rejection and authorised kick sequence

```mermaid
sequenceDiagram
  participant "Key Fob and UWB Anchor" as KEY
  participant "ECU-BD-PEPS" as PEPS
  participant "Bumper Electrode AFE" as AFE
  participant "SWC-BD-KICK-DSP" as DSP
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "SWC-BD-WAKE" as WAKE
  participant "ECU-BD-PTG" as PTG
  participant "Dem and ECU-SY-SEC" as DEM
  AFE->>DSP: "Differential capacitance and wake qualifier"
  DSP->>AUTH: "KickGesture and quality metric"
  KEY->>PEPS: "UWB DS-TWR with STS and CIR"
  PEPS->>AUTH: "KeyAuthSta range and SecOC freshness"
  AUTH->>AUTH: "Range bound STS integrity and CIR plausibility"
  alt "Distance bound and freshness OK"
    AUTH->>WAKE: "KickAuth granted with dual-inverted word"
    WAKE->>PTG: "TailgateOpenReq with SecOC MAC and E2E"
    PTG-->>WAKE: "TailgateStatus opening"
  else "Relay or ghost-peak inconsistency detected"
    AUTH->>DEM: "Denied and security event with range snapshot"
    AUTH-->>WAKE: "KickAuth denied, no CAN FD command"
  end
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-FN-002`, `REQ-KICK-SE-001`, `REQ-KICK-SF-002`.

---
