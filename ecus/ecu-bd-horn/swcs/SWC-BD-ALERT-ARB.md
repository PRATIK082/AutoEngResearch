# SWC-BD-ALERT-ARB

**Parent ECU:** `ECU-BD-HORN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

### 5.2 `SWC-BD-ALERT-ARB` — Acoustic Priority Arbitration

**Responsibility.** Arbitrate competing acoustic requests with fixed priority, enforce UN R116 alarm timing and chirp suppression, and guarantee the mandatory horn path dominates all comfort and pedestrian alerts. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  SW["Hardwired horn switch"] --> PRI["Fixed-priority arbiter"]
  HORN["HornCmd CAN FD E2E"] --> VAL["E2E and SecOC validity filter"]
  ALARM["AlarmAudibleReq"] --> VAL
  CHIRP["ChirpReq and finder"] --> VAL
  PED["PedestrianAlertReq"] --> VAL
  VAL --> PRI
  CFG["NVM priority and market coding"] --> PRI
  TIM["Alarm 25 s to 30 s timer and chirp duty timer"] --> PRI
  PRI --> OUT["AcousticDriveReq to HORN-DRIVE"]
  PRI --> LAMP["Alarm optical aspect request to BCM"]
  PRI --> DEM["Dem event reporting"]
```

Traces: `REQ-HRN-FN-001`..`003`, `REQ-HRN-SF-003`, `REQ-BODY-ACC-007`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["Variant and market coding CRC valid"]
  CFGOK -->|"No"| FALLBACK["Mandatory switch horn only, Dem coding fault"]
  CFGOK -->|"Yes"| SWITCH["Hardwired horn switch active"]
  SWITCH -->|"Yes"| MAND["Priority 1 mandatory horn ON"]
  SWITCH -->|"No"| ALARM["Armed alarm trigger and elapsed below 30 s"]
  ALARM -->|"Yes"| ARMOUT["Priority 2 alarm audible ON"]
  ALARM -->|"No"| VALID["Request E2E and SecOC valid"]
  VALID -->|"No"| SILENT["De-energise network outputs and Dem"]
  VALID -->|"Yes"| PED["Pedestrian alert speed gate and horn idle"]
  PED -->|"Yes"| PEDOUT["Priority 3 pedestrian alert or external AVAS gate"]
  PED -->|"No"| CHIRP["Confirmed lock and no ajar veto and duty OK"]
  CHIRP -->|"Yes"| CHIRPOUT["Priority 4 chirp pulse"]
  CHIRP -->|"No"| IDLE["Acoustic outputs OFF"]
  MAND --> END["Publish AcousticDriveReq and active source"]
  ARMOUT --> END
  PEDOUT --> END
  CHIRPOUT --> END
  IDLE --> END
  SILENT --> END
  FALLBACK --> END
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`; priority order *(illustrative)*.

#### 5.2.3 Interaction sequence (alarm preemption and chirp veto)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Dem" as DEM
  BCM->>DIAG: "ChirpReq LOCK_CONFIRMED SecOC"
  DIAG->>ARB: "Validated chirp request"
  ARB->>DRV: "Priority 4 short chirp"
  BCM->>DIAG: "AlarmAudibleReq INTRUSION SecOC"
  DIAG->>ARB: "Validated alarm trigger"
  ARB->>DRV: "Priority 2 alarm audible 25 s to 30 s"
  BCM->>DIAG: "LockState AJAR_UNKNOWN"
  DIAG->>ARB: "Veto state update"
  ARB->>ARB: "Suppress comfort chirp while alarm active"
  BCM->>DIAG: "Valid unset command"
  DIAG->>ARB: "Alarm stop"
  ARB->>DRV: "De-energise acoustic output"
  ARB->>DEM: "Dem alarm activation and duration record"
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-BODY-DOOR-043`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "IDLE_SILENT" as IDLE
  state "MANDATORY_HORN" as HORN
  state "ALARM_25_30S" as ALARM
  state "PED_GATED" as PED
  state "CHIRP_PULSE" as CHIRP
  state "SUPPRESSED" as SUP
  [*] --> IDLE
  IDLE --> HORN: "Switch or HornCmd priority 1"
  IDLE --> ALARM: "Armed intrusion priority 2"
  IDLE --> PED: "Speed-gated pedestrian request priority 3"
  IDLE --> CHIRP: "Confirmed lock and duty OK priority 4"
  HORN --> IDLE: "Request cleared"
  ALARM --> IDLE: "Timer expired or valid unset"
  PED --> IDLE: "Speed gate exited"
  CHIRP --> IDLE: "Pulse complete"
  ALARM --> HORN: "Mandatory horn preempts alarm"
  PED --> HORN: "Mandatory horn preempts pedestrian alert"
  CHIRP --> SUP: "Ajar veto or rejected lock"
  SUP --> IDLE: "Veto cleared"
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `HornCmd`, `ChirpReq`, `AlarmAudibleReq`, `PedestrianAlertReq`, `LockState`, `VehicleSpeed`, `PowerModeState` via RTE; hardwired horn switch; NVM market coding. |
| **Outputs** | `AcousticDriveReq`, `ActiveAlertSource`, `AlarmOpticalReq`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; preemption evaluated every cycle; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Priority table, alarm audible window 25–30 s [Ref 4], chirp pulse length/duty, pedestrian speed gate per UN R138 / FMVSS 141 [Ref 6, Ref 7]. |
| **Failure modes / DTC / UDS** | Missing E2E `U0140`; SecOC reject `U0100`; alarm timer overrun `B2221-06` *(illustrative)*; read via `0x19`, coding via `0x2E` behind `0x27`/`0x29`. |
