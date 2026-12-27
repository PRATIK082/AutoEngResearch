# SWC-SG-AMBIENT-IN

**Parent ECU:** `ECU-BD-SG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

### 5.2 `SWC-SG-AMBIENT-IN` — Ambient and Glare Sensor Acquisition

**Responsibility.** Acquire forward ambient and rear-facing glare sensors over LIN, cross-check `AmbientLux` from `ECU-BD-RLS`, apply checksum/counter and range plausibility and publish `GlareDifferential` with explicit validity to `SWC-SG-TINT-RAMP` [Ref 4, Ref 5].

**Implements**: `SWE1-SG-001`, `REQ-SG-FN-001`, `REQ-SG-IF-002`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  FWD["Forward ambient LIN sensor"] --> CHK["Checksum counter range check"]
  REAR["Rear-facing glare LIN sensor"] --> CHK
  RLS["AmbientLux from ECU-BD-RLS"] --> CMP["Cross-sensor plausibility"]
  CHK --> CMP
  NVM["NVM sensor offsets"] --> CMP
  CMP --> GLARE["GlareDifferential and validity"]
  CMP --> DEM["Dem sensor fault reporting"]
  WDG["SBC watchdog"] --> CHK
```

Traces: `REQ-SG-FN-001`, `REQ-SG-FN-003`, `REQ-SG-IF-002`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms sensor runnable entry"] --> CRC["NVM offsets CRC valid"]
  CRC -->|"No"| INVALID["Publish invalid flag and Dem"]
  CRC -->|"Yes"| LIN["LIN checksum and payload counter OK"]
  LIN -->|"No"| INVALID
  LIN -->|"Yes"| RANGE["Ambient and glare within calibrated range"]
  RANGE -->|"No"| INVALID
  RANGE -->|"Yes"| PL["RLS AmbientLux plausible vs local forward sensor"]
  PL -->|"No"| CONS["Hold conservative clear or last safe tint"]
  PL -->|"Yes"| PUB["Publish GlareDifferential validity true"]
  INVALID --> DEM["Dem sensor fault with snapshot"]
  CONS --> DEM
```

Traces: `REQ-SG-SF-003`, `REQ-SG-DI-002`; plausibility band *(illustrative)*.

#### 5.2.3 Interaction sequence (RLS plausibility mismatch)

```mermaid
sequenceDiagram
  participant "ECU-BD-RLS" as RLS
  participant "Local ambient and glare sensors" as HW
  participant "SWC-SG-AMBIENT-IN" as AMB
  participant "SWC-SG-TINT-RAMP" as RAMP
  participant "Dem" as DEM
  RLS-->>AMB: "AmbientLux with checksum and counter"
  HW-->>AMB: "Forward ambient and rear glare frames"
  AMB->>AMB: "Cross-sensor plausibility mismatch"
  AMB->>RAMP: "Validity false, inhibit darker tint"
  AMB->>DEM: "Dem plausibility fault with lux snapshot"
  RAMP->>RAMP: "Hold conservative state or clear"
```

Traces: `REQ-SG-FN-003`, `REQ-SG-DI-002`, `REQ-SG-IF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SENS_INIT" as INIT
  state "SENS_VALID" as VALID
  state "SENS_DEGRADED" as DEG
  state "SENS_INVALID" as INVALID
  [*] --> INIT
  INIT --> VALID: "NVM offsets and LIN frames valid"
  INIT --> INVALID: "NVM or LIN invalid"
  VALID --> DEG: "Cross-sensor plausibility warning"
  DEG --> VALID: "Plausibility restored"
  VALID --> INVALID: "Checksum counter or range failure"
  DEG --> INVALID: "Persistent disagreement"
  INVALID --> VALID: "Frames recovered and offsets verified"
```

Traces: `REQ-SG-FN-001`, `REQ-SG-SF-003`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Forward ambient LIN frame, rear glare LIN frame, `AmbientLux` from `ECU-BD-RLS`, NVM sensor offsets, LIN checksum/counter status. |
| **Outputs** | `GlareDifferential`, `AmbientLuxStatus`, validity flag, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition; WCET <=30 % of period *(illustrative)* [Ref 1]. |
| **Calibration** | Sensor offsets/gain, plausibility band, LIN frame timeout *(illustrative 150 ms)*, glare hysteresis [Ref 4, Ref 7]. |
| **Failure modes / DTC / UDS** | Forward sensor fault `B2218-05` *(illustrative)*; rear glare sensor fault `B2218-06` *(illustrative)*; RLS plausibility `B2218-07` *(illustrative)*; LIN timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, offset learn via `0x31` [Ref 8]. |

---
