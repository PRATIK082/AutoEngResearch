# SWC-HVAC-DEFROST

**Parent ECU:** `ECU-BD-HVAC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

### 5.1 `SWC-HVAC-DEFROST` — Windshield Defrost and Visibility Safety Arbiter

**Responsibility.** Arbitrate HMI, `HPC-CENTRAL` and inferred frost/humidity defrost requests with top priority over comfort recirculation; issue defrost blend and blower minimum duty over E2E-protected RTE ports and hold defrost-capable state on communication loss [D4 domain](../domains/04-body-comfort-lighting.md) §5.8.

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-FN-001`, `REQ-HVAC-SF-003`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  HMI["DefrostReq HMI and HPC SOME/IP"] --> E2E["RTE E2EXf and SecOC status"]
  SENS["Cabin humidity and temperature plausibility"] --> PL["Frost risk estimator"]
  PWR["PowerModeState from BCM"] --> ARB["Defrost priority arbiter"]
  E2E --> ARB
  PL --> ARB
  ARB --> VETO["Recirculation veto and dual-inverted enable"]
  VETO --> BLEND["WindshieldBlendCmd to BLEND-DIAG"]
  VETO --> BLOW["DefrostBlowerDuty to BLOWER"]
  ARB --> DEM["Dem defrost fault reporting"]
  WDG["SBC independent watchdog"] --> VETO
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-IF-002`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Outside air, recirculation OFF, Dem NVM fault"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe defrost state and Dem E2E fault"]
  E2E -->|"Yes"| REQ["DefrostReq active or frost risk above threshold"]
  REQ -->|"Yes"| OVR["Override recirculation and set windshield blend"]
  REQ -->|"No"| CLR["Clear override only on confirmed defrost OFF"]
  OVR --> SEND["Publish dual-inverted enable and blower minimum duty"]
  CLR --> SEND
  SEND --> END["Publish DefrostState and Dem status"]
```

Traces: `REQ-HVAC-FN-002`, `REQ-HVAC-SF-003`; frost-risk thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (defrost override and SOME/IP timeout)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-HVAC-DEFROST" as DEF
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "SWC-HVAC-BLOWER" as BLOW
  participant "Dem" as DEM
  HPC->>DEF: "Recirculation ON comfort request"
  DEF->>DEF: "Defrost active, deny recirculation"
  DEF->>BLEND: "OutsideAir and WindshieldBlend with E2E"
  DEF->>BLOW: "DefrostBlowerDuty minimum"
  BLEND-->>DEF: "FlapPos confirmed after LIN travel"
  HPC--xDEF: "SOME/IP timeout 300 ms"
  DEF->>DEF: "Hold last safe defrost-capable state"
  DEF->>DEM: "Dem event SOME/IP timeout with snapshot"
```

Traces: `REQ-HVAC-IF-002`, `REQ-HVAC-SF-003`, `REQ-HVAC-PT-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "DEFROST_IDLE" as IDLE
  state "DEFROST_ACTIVE" as ACTIVE
  state "RECIRC_VETO_HOLD" as HOLD
  state "DEFROST_SAFE" as SAFE
  [*] --> IDLE
  IDLE --> ACTIVE: "Valid DefrostReq or frost risk"
  ACTIVE --> HOLD: "Command source timeout"
  HOLD --> ACTIVE: "Valid command restored"
  ACTIVE --> IDLE: "Defrost OFF and flap confirmed"
  ACTIVE --> SAFE: "E2E or NVM or watchdog fault"
  HOLD --> SAFE: "Dual-inverted enable invalid"
  SAFE --> ACTIVE: "Fault cleared and calibrated retry"
```

Traces: `REQ-HVAC-FN-001`, `REQ-HVAC-SF-002`, `REQ-HVAC-SF-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DefrostReq`, `ClimateSetpoint`, `PowerModeState` via RTE; humidity/temperature plausibility; `E2EXf` and SecOC status; NVM variant defrost table. |
| **Outputs** | `WindshieldBlendCmd`, `RecircVeto`, `DefrostBlowerDuty`, `DefrostState`, dual-inverted enable word, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; WCET <= 30 % of period *(illustrative)* [Ref 6, Ref 7]. |
| **Calibration** | Defrost FTTI, frost-risk hysteresis, minimum blower duty, flap confirmation timeout *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Defrost command E2E invalid `U0140` *(illustrative)*; recirculation flap stuck `B2216-01` *(illustrative)*; defrost minimum duty unavailable `B2216-02` *(illustrative)*; read via `0x19`, clear via `0x14`, defrost policy learn via `0x31` [Ref 5, Ref 13]. |

---
