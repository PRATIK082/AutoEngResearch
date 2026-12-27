# SWC-SCM-D-MOTION

**Parent ECU:** `ECU-BD-SCM-D`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-d.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md).

### 5.2 `SWC-SCM-D-MOTION` — Axis Drive, Soft Stops and Obstruction Reversal

**Responsibility.** Execute manual and recall axis targets in a 5 ms safety task with dual-channel current/Hall plausibility, hardware comparator cut-off, soft stops and calibrated obstruction reversal [Ref 7].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  TARGET["Manual switch or MEM axis targets"] --> E2E["E2EXf and command validity"]
  E2E --> BUDGET["Simultaneous axis and current budget"]
  BUDGET --> EST["Obstruction estimator and position model"]
  HALL["Hall pulses and potentiometer"] --> PL["Current and position plausibility"]
  CUR["Axis current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware axis cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Fore-aft height recline tilt motors"]
  EST --> REV["Reversal distance timer"]
  REV --> HB
  EST --> DEM["Dem stall Hall and obstruction events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms motion safety task"] --> FBOK["Hall and potentiometer plausible"]
  FBOK -->|"No"| SAFE["De-energise affected axis, inhibit recall, Dem position DTC"]
  FBOK -->|"Yes"| SUPPLY["Supply within valid range"]
  SUPPLY -->|"No"| PARK["Park all axes off, Dem supply DTC"]
  SUPPLY -->|"Yes"| STOP["Calibrated soft stop or end limit reached"]
  STOP -->|"Yes"| DEENER["De-energise axis within 100 ms"]
  STOP -->|"No"| BUDGET["Axis current budget OK"]
  BUDGET -->|"No"| SHED["Defer lower-priority axis"]
  BUDGET -->|"Yes"| OBSTR["Current above reference and Hall rate drop"]
  OBSTR -->|"Yes"| CUT["Hardware cut-off and reverse up to 20 mm or 2 s"]
  OBSTR -->|"No"| THERM["H-bridge I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit axis until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with bounded travel"]
```

#### 5.2.3 Interaction sequence (obstruction reversal during recall)

```mermaid
sequenceDiagram
  participant "SWC-SCM-D-MEM" as MEM
  participant "SWC-SCM-D-MOTION" as MOTION
  participant "Axis current Hall and comparator" as HW
  participant "Dem" as DEM
  MEM->>MOTION: "Validated fore-aft target with recall priority"
  MOTION->>HW: "Dual-inverted enable and H-bridge drive"
  HW-->>MOTION: "Hall pulses and motor current every 5 ms"
  HW-->>MOTION: "Current above reference and Hall pulse-rate drop"
  HW->>HW: "Independent comparator cut-off"
  MOTION->>HW: "Reverse axis up to 20 mm or 2 s then de-energise"
  MOTION->>MEM: "Obstruction abort recall"
  MOTION->>DEM: "Dem_SetEventStatus obstruction reversal"
  MEM-->>MOTION: "Recall cancelled, manual adjustment retained"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "AXIS_IDLE" as AXIS_IDLE
  state "MANUAL_DRIVE" as MANUAL_DRIVE
  state "RECALL_DRIVE" as RECALL_DRIVE
  state "OBSTRUCTION_REVERSE" as OBSTRUCTION_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "POSITION_FAULT" as POSITION_FAULT
  [*] --> AXIS_IDLE
  AXIS_IDLE --> MANUAL_DRIVE: "Valid switch request"
  AXIS_IDLE --> RECALL_DRIVE: "Validated MEM target"
  MANUAL_DRIVE --> AXIS_IDLE: "Switch released or soft stop reached"
  RECALL_DRIVE --> AXIS_IDLE: "Target reached"
  MANUAL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  RECALL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  OBSTRUCTION_REVERSE --> AXIS_IDLE: "Reversal complete and output off"
  RECALL_DRIVE --> THERMAL_INHIBIT: "I2t or H-bridge limit"
  THERMAL_INHIBIT --> AXIS_IDLE: "Cool-down complete"
  MANUAL_DRIVE --> POSITION_FAULT: "Hall or potentiometer implausible"
  POSITION_FAULT --> AXIS_IDLE: "Fault cleared and 0x14 or calibration"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: manual switches, MEM targets, Hall/potentiometer, current shunt, supply, thermal model. Outputs: axis H-bridge enables, `SeatPosStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: soft stops, current budget, simultaneous-axis mask, obstruction threshold and reversal distance up to 20 mm / 2 s *(illustrative)*. Failure modes: Hall stuck/implausible, motor open/short, stall, overcurrent, supply out of range -> de-energise affected axis, hold seat position, inhibit recall, DTC `B2217-01`/`B2217-02` *(illustrative)*.
