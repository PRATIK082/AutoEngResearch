# SWC-PTG-PINCH

**Parent ECU:** `ECU-BD-PTG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

### 5.1 `SWC-PTG-PINCH` — Zone-Aware Anti-Pinch Detector

**Responsibility.** Fuse pinch-strip force for the strip zone and motor-current/Hall force estimation for the bottom zone, enforcing QC/T 1210-2024 para 4.2.4 (<=50 N strip, <=150 N bottom, pause or reverse) while rejecting road bumps over 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]; command immediate pause/reversal within FHTI.

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-001`, `REQ-PTG-SF-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STRIP["Pinch strip force sensor"] --> ZONE["Zone classifier strip vs bottom"]
  CURR["Motor current and Hall velocity"] --> EST["Bottom-zone force estimator"]
  BUMP["Road-bump and acceleration model"] --> FUSE["Bump-vs-pinch fusion"]
  CFG["NVM pinch thresholds and voltage temperature compensation"] --> FUSE
  ZONE --> FUSE
  EST --> FUSE
  FUSE --> ACT["Pause or reversal decision"]
  ACT --> DRV["SWC-PTG-DRIVE"]
  ACT --> DEM["Dem pinch event"]
  WDG["SBC watchdog"] --> ACT
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-SF-002`, `REQ-PTG-CF-003`, [Ref 10, Ref 12].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["2 ms pinch runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Inhibit close, allow open only, Dem"]
  CFG -->|"Yes"| ZONE["Closing motion active"]
  ZONE -->|"No"| MON["Monitor strip and current plausibility"]
  ZONE -->|"Yes"| BUMP["Bump signature vs pinch signature"]
  BUMP -->|"Bump only"| MON
  BUMP -->|"Strip zone force above 50 N"| REV["Pause or reverse immediately"]
  BUMP -->|"Bottom zone force above 150 N"| REV
  MON --> PL["Sensor plausibility fault"]
  PL -->|"Yes"| SAFE2["Motor off and Dem sensor fault"]
  PL -->|"No"| OUT["Publish PinchStatus"]
  REV --> DEM["Dem event with zone and force snapshot"]
  SAFE --> DEM
  SAFE2 --> DEM
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-DI-002`; thresholds normative per [Ref 10], debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (strip-zone pinch pause and reversal)

```mermaid
sequenceDiagram
  participant "SWC-PTG-DRIVE" as DRV
  participant "SWC-PTG-PINCH" as PINCH
  participant "Strip and motor sensors" as SENS
  participant "H-bridge" as HB
  participant "Dem" as DEM
  DRV->>PINCH: "Closing active in strip zone"
  SENS-->>PINCH: "Strip force rising toward 50 N"
  PINCH->>HB: "Pause and cut-off within FHTI"
  PINCH->>DRV: "Reversal request with dual-inverted word"
  DRV->>HB: "Reverse enable and PWM"
  HB-->>SENS: "Force decreasing as gate opens"
  PINCH->>DEM: "Dem strip-zone pinch event with snapshot"
  PINCH-->>DRV: "Compliant pause or reversal confirmed"
```

Traces: `REQ-PTG-PT-001`, `REQ-PTG-SF-002`, `REQ-PTG-FN-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "PINCH_IDLE" as IDLE
  state "MONITOR_CLOSE" as MON
  state "BUMP_REJECT" as BUMP
  state "PAUSE_HOLD" as PAUSE
  state "REVERSING" as REV
  state "SENSOR_FAULT" as FAULT
  state "SAFE_OPEN" as OPEN
  [*] --> IDLE
  IDLE --> MON: "Close command valid"
  MON --> BUMP: "Bump signature classified"
  BUMP --> MON: "Close motion resumed"
  MON --> PAUSE: "Zone force threshold exceeded"
  PAUSE --> REV: "Obstacle still present or operator retry"
  PAUSE --> MON: "Obstacle cleared and confirmed retry"
  REV --> OPEN: "Gate at safe open position"
  OPEN --> IDLE: "Reset and command cleared"
  MON --> FAULT: "Strip or current channel invalid"
  FAULT --> IDLE: "Fault cleared and relearned"
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Pinch-strip force, motor current and derivative, Hall velocity/position, chassis acceleration, NVM zone thresholds, temperature/voltage compensation. |
| **Outputs** | `PinchPauseReq`, `PinchReversalReq`, `HBridgeCutOffReq`, `PinchStatus`, `NuisanceReversalCount`, `Dem` events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL-B partition; hardware comparator independently cuts motor current; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | Strip <=50 N and bottom <=150 N predicates *[normative]*, bump filter window, temperature/ageing compensation, reversal travel *(illustrative)* to be calibrated against force-bench traces across 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]. |
| **Failure modes / DTC / UDS** | Strip-zone pinch `B2211-01` *(illustrative)*; bottom-zone pinch `B2211-02` *(illustrative)*; strip open/short `B2211-03` *(illustrative)*; reversal timeout `B2211-04` *(illustrative)*; read via `0x19`, clear via `0x14`, pinch learn via `0x31` [Ref 5]. |

---
