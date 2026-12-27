# SWC-BD-MIR-DIM

**Parent ECU:** `ECU-BD-MIRROR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-mirror.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md).

### 5.2 `SWC-BD-MIR-DIM` — Electrochromic Dimming and Reverse Clear Override

**Responsibility.** Convert ambient/glare sensor LIN values into an electrochromic reflectance ramp while guaranteeing reverse-gear high-reflectance clear state and clear-on-fault behaviour. Implements `SWE3-MIR-001`, **Implements**: `ARCH-MIR-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  G["Glare and ambient LIN frame with checksum counter"] --> VAL["Range plausibility and freshness"]
  R["ReverseGearActive via RTE E2E"] --> OVR["Reverse clear override"]
  CFG["NVM dim curve and reflectance limits"] --> RAMP["Electrochromic ramp calculator"]
  VAL --> RAMP
  OVR --> RAMP
  RAMP --> DRV["EC voltage ramp driver interior and exterior"]
  DRV --> GLASS["Electrochromic mirror elements"]
  SENS["Ramp feedback and temperature"] --> MON["Ramp stall and overvoltage monitor"]
  MON --> DRV
  MON --> DEM["Dem event reporting"]
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`, `REQ-BODY-MIR-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> GEAR["ReverseGearActive valid and true"]
  GEAR -->|"Yes"| CLEAR["Force clear state within 1 s"]
  GEAR -->|"No"| LINOK["Glare LIN checksum counter and range OK"]
  LINOK -->|"No"| CLEAR
  LINOK -->|"Yes"| CFGOK["Dim curve CRC valid"]
  CFGOK -->|"No"| CLEAR
  CFGOK -->|"Yes"| RAMP["Compute bounded reflectance step"]
  RAMP --> FB["Ramp feedback within tolerance"]
  FB -->|"No"| FAULT["Latch ramp fault and Dem, force clear"]
  FB -->|"Yes"| APPLY["Apply EC ramp voltage"]
  CLEAR --> OUT["Publish MirrorDimStatus clear"]
  APPLY --> OUT
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-DI-003`; ramp timings *(illustrative)*.

#### 5.2.3 Interaction sequence (reverse override and glare loss)

```mermaid
sequenceDiagram
  participant "LIN Glare Sensor" as GLARE
  participant "SWC-BD-MIR-DIAG" as DIAG
  participant "SWC-BD-MIR-DIM" as DIM
  participant "EC Ramp Driver" as EC
  participant "Dem" as DEM
  GLARE-->>DIAG: "AmbientLux and GlareLux with counter"
  DIAG->>DIM: "Validated glare inputs via RTE"
  DIM->>EC: "Ramp toward target reflectance"
  DIAG->>DIM: "ReverseGearActive E2E valid"
  DIM->>EC: "Immediate clear command within 1 s"
  GLARE-->>DIAG: "LIN timeout on glare frame"
  DIAG->>DIM: "GlareValid false"
  DIM->>EC: "Hold clear state and disable auto-dim"
  DIM->>DEM: "Dem_SetEventStatus glare LIN timeout"
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`, `REQ-MIR-DI-002`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "CLEAR" as CLEAR
  state "AUTO_DIM" as AUTO
  state "REVERSE_CLEAR" as REV
  state "SENSOR_DEGRADED" as DEG
  state "RAMP_FAULT" as FAULT
  [*] --> CLEAR
  CLEAR --> AUTO: "Valid glare and no reverse"
  AUTO --> REV: "ReverseGearActive valid"
  REV --> AUTO: "Reverse cleared and glare valid"
  AUTO --> DEG: "Glare LIN timeout or implausible lux"
  DEG --> CLEAR: "Hold clear and disable auto-dim"
  AUTO --> FAULT: "EC ramp stall or overvoltage"
  FAULT --> CLEAR: "Dem stored and driver warning"
```

Traces: `REQ-MIR-FN-002`, `REQ-MIR-SF-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AmbientLux`, `GlareLux`, `GlareValid` via LIN/RTE; `ReverseGearActive`, `VehicleState` via CAN FD E2E; NVM dim curve. |
| **Outputs** | `MirrorDimStatus`, EC ramp voltage command, `Dem` events. |
| **Scheduling** | 20 ms cyclic runnable in QM partition with ASIL visibility interface; immediate clear path on E2E-valid reverse transition *(illustrative)*. |
| **Calibration** | Glare/ambient thresholds, ramp slew rate, hysteresis, reverse-clear timeout, clear-on-fault default *(illustrative)* [Ref 4]. |
| **Failure modes / DTC / UDS** | Electrochromic ramp fault `B2220-03` *(illustrative)*; glare sensor LIN timeout `U0140`; reverse signal E2E invalid `U0100`; read via `0x19`, curve calibration via `0x2E` behind `0x27`/`0x29`. |
