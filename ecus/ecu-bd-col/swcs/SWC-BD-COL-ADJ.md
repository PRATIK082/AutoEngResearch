# SWC-BD-COL-ADJ

**Parent ECU:** `ECU-BD-COL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

### 5.2 `SWC-BD-COL-ADJ` — Column Telescope/Tilt Drive and Obstruction Reversal

**Responsibility.** Drive telescope/tilt motors under stationary interlock with Hall position feedback, current/Hall obstruction reversal, bounded retries and independent hardware cut-off. Implements `SWE3-COL-001`, **Implements**: `ARCH-COL-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["ColumnAdjCmd and MemoryProfile via RTE"] --> E2E["E2EXf and SecOC status gate"]
  SPEED["VehicleSpeed and GearState E2E"] --> INT["Stationary interlock"]
  CFG["NVM travel limits and curves"] --> ARB["Position and travel arbiter"]
  E2E --> ARB
  INT --> ARB
  ARB --> EN["Dual-inverted enable and retry limiter"]
  SENS["Hall position and motor current"] --> SUP["Obstruction and end-stop supervisor"]
  SUP --> EN
  EN --> HB["H-bridge and eFuse"]
  HB --> MOT["Telescope and tilt motors"]
  SUP --> FAULT["Fault classifier and cooldown"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HB
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-002`, `REQ-COL-EN-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM coding CRC valid"]
  CFGOK -->|"No"| SAFE["Inhibit adjustment, hold position, Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID and SecOC OK"]
  E2EOK -->|"No"| HOLD["Hold last position and Dem comm fault"]
  E2EOK -->|"Yes"| STAT["VehicleSpeed below threshold and P or neutral"]
  STAT -->|"No"| SAFE
  STAT -->|"Yes"| OBSTR["Current above trip or Hall no-progress"]
  OBSTR -->|"Yes"| REV["Hardware cut-off and bounded reverse"]
  REV --> COOL["Retry limit and cooldown timer start"]
  OBSTR -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive toward target"]
  DERATE --> CONF["Hall position and end-stop check"]
  DRIVE --> CONF
  CONF --> END["Publish ColumnPosStatus to DIAG"]
  HOLD --> END
  SAFE --> END
  COOL --> END
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-003`, `REQ-COL-DI-003`; force/current/speed thresholds *(illustrative)*.

#### 5.2.3 Interaction sequence (obstruction reversal and speed interlock)

```mermaid
sequenceDiagram
  participant "ECU-PT-VCU" as VCU
  participant "SWC-BD-COL-DIAG" as DIAG
  participant "SWC-BD-COL-ADJ" as ADJ
  participant "Telescope Motor and Hall" as HW
  participant "Dem" as DEM
  VCU->>DIAG: "VehicleSpeed 0 km/h and Gear P SecOC"
  DIAG->>ADJ: "Stationary interlock granted"
  ADJ->>HW: "Dual-inverted enable and telescope toward memory"
  HW-->>ADJ: "Current spike and Hall no-progress"
  ADJ->>HW: "Hardware cut-off and bounded reverse"
  ADJ->>DEM: "Dem_SetEventStatus column obstruction with snapshot"
  VCU->>DIAG: "VehicleSpeed above threshold SecOC"
  DIAG->>ADJ: "Speed interlock violation"
  ADJ->>HW: "Immediate motor stop and hold position"
```

Traces: `REQ-COL-FN-002`, `REQ-COL-PT-001`, `REQ-COL-SF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "COL_IDLE" as IDLE
  state "ADJUSTING" as ADJ
  state "OBSTRUCTION_REVERSE" as REV
  state "COOLDOWN" as COOL
  state "INTERLOCK_HOLD" as HOLD
  [*] --> IDLE
  IDLE --> ADJ: "Valid request and stationary interlock"
  ADJ --> IDLE: "Hall target reached"
  ADJ --> REV: "Current trip or Hall no-progress"
  REV --> COOL: "Dem stored and retries bounded"
  COOL --> IDLE: "Cooldown expired and self-test pass"
  ADJ --> HOLD: "Speed above threshold or E2E invalid"
  IDLE --> HOLD: "NVM CRC invalid or communication lost"
  HOLD --> IDLE: "Interlock restored and valid communication"
```

Traces: `REQ-COL-FN-002`, `REQ-COL-SF-003`, `REQ-COL-EN-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `ColumnAdjCmd`, `MemoryProfile`, `VehicleSpeed`, `GearState`, `PowerModeState` via RTE; Hall/current/temperature ADC; NVM travel limits; `E2EXf`/SecOC return codes. |
| **Outputs** | `ColumnPosStatus`, `ColumnFaultBitmap`, H-bridge PWM, dual-inverted enable word to SBC cut-off logic, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; 2 ms hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 9]. |
| **Calibration** | Speed interlock threshold *(illustrative 5 km/h)*, nominal/trip current, Hall counts, end-stop timeout, retry bound, cooldown, travel limits *(illustrative)*; CRC-protected NVM per `VAR-*`. |
| **Failure modes / DTC / UDS** | Column adjust obstruction `B2223-03` *(illustrative)*; Hall plausibility `B2223-04`; E2E invalid `U0140`; SecOC reject `U0100`; read via `0x19`, clear via `0x14`, Hall learn via `0x31` behind `0x27`/`0x29`. |
