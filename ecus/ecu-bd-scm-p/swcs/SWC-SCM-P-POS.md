# SWC-SCM-P-POS

**Parent ECU:** `ECU-BD-SCM-P`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-scm-p.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md).

### 5.1 `SWC-SCM-P-POS` — Passenger Axis Drive, Memory and Obstruction Reversal

**Responsibility.** Execute manual and recall axis targets in a 5 ms safety task with dual-channel current/Hall plausibility, hardware comparator cut-off, soft stops, CRC-protected memory profiles and calibrated obstruction reversal [Ref 7, Ref 8].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["Passenger switches and CAN FD SeatPosCmd"] --> SEC["SecOC and E2EXf check"]
  SEC --> ARB["Manual and memory arbiter"]
  NVM["CRC-protected double-buffered profiles"] --> CHK["CRC and sequence check"]
  CHK --> ARB
  SPEED["VehicleSpeed and stationary interlock"] --> ARB
  ARB --> BUDGET["Simultaneous axis and current budget"]
  BUDGET --> EST["Obstruction estimator and position model"]
  HALL["Hall pulses and potentiometer"] --> PL["Current and position plausibility"]
  CUR["Axis current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware axis cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Fore-aft height recline tilt motors"]
  EST --> DEM["Dem stall Hall obstruction and NVM events"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms passenger motion task"] --> SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold position, Dem security event"]
  SECOK -->|"Yes"| NVMOK["Memory profile CRC valid if recall"]
  NVMOK -->|"No"| FALLBACK["Reject profile, retain last valid, Dem NVM DTC"]
  NVMOK -->|"Yes"| ZERO["Speed zero for automatic recall"]
  ZERO -->|"No"| ABORT["Abort recall within 100 ms, hold position"]
  ZERO -->|"Yes"| FBOK["Hall and potentiometer plausible"]
  FBOK -->|"No"| SAFE
  FBOK -->|"Yes"| STOP["Soft stop or end limit reached"]
  STOP -->|"Yes"| DEENER["De-energise axis within 100 ms"]
  STOP -->|"No"| OBSTR["Current above reference and Hall rate drop"]
  OBSTR -->|"Yes"| CUT["Hardware cut-off and reverse up to 20 mm or 2 s"]
  OBSTR -->|"No"| DRIVE["Drive H-bridge within current budget"]
```

#### 5.1.3 Interaction sequence (recall abort and obstruction reversal)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-SCM-P-POS" as POS
  participant "Axis current Hall and comparator" as HW
  participant "Local switches" as SW
  participant "Dem" as DEM
  BCM->>POS: "MemoryRecallReq profile 1 with SecOC freshness"
  POS->>POS: "Verify NVM CRC and vehicle speed zero"
  POS->>HW: "Dual-inverted enable and H-bridge drive"
  SW->>POS: "Manual passenger recline switch pressed"
  POS->>HW: "Abort recall within 100 ms"
  HW-->>POS: "Current above reference and Hall rate drop"
  HW->>HW: "Independent comparator cut-off"
  POS->>HW: "Reverse axis up to 20 mm or 2 s then de-energise"
  POS->>DEM: "Dem_SetEventStatus recall abort and obstruction"
  POS-->>BCM: "MemoryProfileStatus ABORTED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "AXIS_IDLE" as AXIS_IDLE
  state "MANUAL_DRIVE" as MANUAL_DRIVE
  state "RECALL_DRIVE" as RECALL_DRIVE
  state "OBSTRUCTION_REVERSE" as OBSTRUCTION_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "POSITION_FAULT" as POSITION_FAULT
  [*] --> AXIS_IDLE
  AXIS_IDLE --> MANUAL_DRIVE: "Valid passenger switch request"
  AXIS_IDLE --> RECALL_DRIVE: "Validated profile and speed zero"
  MANUAL_DRIVE --> AXIS_IDLE: "Switch released or soft stop reached"
  RECALL_DRIVE --> AXIS_IDLE: "Target reached"
  MANUAL_DRIVE --> OBSTRUCTION_REVERSE: "Current high and Hall rate drop"
  RECALL_DRIVE --> OBSTRUCTION_REVERSE: "Current high or manual override"
  OBSTRUCTION_REVERSE --> AXIS_IDLE: "Reversal complete and output off"
  RECALL_DRIVE --> THERMAL_INHIBIT: "I2t or H-bridge limit"
  THERMAL_INHIBIT --> AXIS_IDLE: "Cool-down complete"
  MANUAL_DRIVE --> POSITION_FAULT: "Hall or potentiometer implausible"
  POSITION_FAULT --> AXIS_IDLE: "Fault cleared and 0x14 or calibration"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: passenger switches, `SeatPosCmd`, `MemoryRecallReq`, `VehicleSpeed`, Hall/potentiometer, current shunt, NVM, supply. Outputs: axis H-bridge enables, `SeatPosStatus`, `MemoryProfileStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: soft stops, simultaneous-axis current budget, obstruction threshold and reversal up to 20 mm / 2 s *(illustrative)*. Failure modes: Hall stuck/implausible, motor open/short, stall, overcurrent, NVM CRC failure, supply out of range -> park affected axis off, abort recall within 100 ms *(illustrative)*, DTC `B2217-01`/`B2217-04` *(illustrative)*.
