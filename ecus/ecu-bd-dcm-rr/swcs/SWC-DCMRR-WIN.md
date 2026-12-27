# SWC-DCMRR-WIN

**Parent ECU:** `ECU-BD-DCM-RR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md).

### 5.2 `SWC-DCMRR-WIN` — Rear Window Drive, eFuse and Anti-Pinch

**Responsibility.** Execute rear-right window motion in a 5 ms safety task with dual-channel current + Hall plausibility, hardware comparator cut-off, eFuse supervision and regulatory reversal; enforce driver window lockout on rear switches without ever disabling anti-pinch [Ref 9, Ref 10, Ref 11, Ref 12].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  WINCMD["CAN FD WinCmd and rear switch"] --> LOCKOUT["Driver window-lockout gate"]
  LOCKOUT --> E2E["E2EXf and command validity"]
  E2E --> EST["Pinch estimator and position model"]
  HALL["Hall edges and end-stop"] --> PL["Current and Hall plausibility"]
  CUR["Motor current shunt"] --> PL
  PL --> EST
  EFUSE["Door eFuse group independent of tailgate"] --> CUT["Hardware H-bridge cut-off"]
  HWCOMP["Independent current comparator"] --> CUT
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Rear-right window motor"]
  EST --> REV["Reversal timer and travel monitor"]
  REV --> HB
  EST --> DEM["Dem pinch Hall eFuse and lockout events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms safety task entry"] --> NORM["Hall normalisation and NVM CRC valid"]
  NORM -->|"No"| SAFE["Inhibit one-touch and global close, keep local anti-pinch"]
  NORM -->|"Yes"| VOLT["Supply within valid sensing window"]
  VOLT -->|"No"| PARK["Park motor off, Dem supply DTC"]
  VOLT -->|"Yes"| FUSE["Door eFuse group healthy and not tripped"]
  FUSE -->|"No"| TRIP["Latch eFuse DTC, inhibit door motion only"]
  FUSE -->|"Yes"| LOCK["Window lockout active on rear switch"]
  LOCK -->|"Yes"| REJECT["Reject rear switch, keep driver master and anti-pinch"]
  LOCK -->|"No"| BUMP["Road bump vs pinch discrimination"]
  BUMP -->|"Pinch current above threshold"| CUT["Hardware cut-off and reverse within FHTI"]
  BUMP -->|"Hall or current implausible"| SAFE
  BUMP -->|"Normal"| THERM["Motor I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit drive until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with end-stop monitor"]
  CUT --> TRAVEL["Reopen >= market reversal travel"]
```

#### 5.2.3 Interaction sequence (eFuse trip and anti-pinch priority)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DCMRR-WIN" as WIN
  participant "eFuse current Hall and comparator" as HW
  participant "Dem" as DEM
  BCM->>WIN: "WindowLockoutState ACTIVE and WinCmd close"
  WIN->>WIN: "Reject rear local switch, accept driver master global close"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Hall position and motor current every 5 ms"
  HW-->>HW: "Independent comparator detects pinch current"
  HW->>WIN: "Hardware cut-off request"
  WIN->>HW: "Reverse drive for market travel >= 50 mm or >= 125 mm"
  HW-->>WIN: "eFuse trip on window group after stall"
  WIN->>DEM: "Dem_SetEventStatus eFuse trip with voltage current snapshot"
  WIN-->>BCM: "DoorEFuseStatus and PinchEvent status"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "WIN_IDLE" as WIN_IDLE
  state "MANUAL_MOVE" as MANUAL_MOVE
  state "AUTO_CLOSE" as AUTO_CLOSE
  state "LOCKOUT_INHIBIT" as LOCKOUT_INHIBIT
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "EFUSE_TRIP" as EFUSE_TRIP
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "UNNORMALISED" as UNNORMALISED
  [*] --> UNNORMALISED
  UNNORMALISED --> WIN_IDLE: "Hall end-stops learned with 0x31"
  WIN_IDLE --> LOCKOUT_INHIBIT: "Driver window lockout and rear switch input"
  LOCKOUT_INHIBIT --> WIN_IDLE: "Lockout released or driver master command"
  WIN_IDLE --> MANUAL_MOVE: "Valid manual request"
  WIN_IDLE --> AUTO_CLOSE: "One-touch or global close and no fault"
  AUTO_CLOSE --> PINCH_REVERSE: "Current Hall pinch threshold"
  MANUAL_MOVE --> PINCH_REVERSE: "Current Hall pinch threshold"
  LOCKOUT_INHIBIT --> PINCH_REVERSE: "Anti-pinch is never overridden by lockout"
  PINCH_REVERSE --> WIN_IDLE: "Market reversal travel reached"
  AUTO_CLOSE --> EFUSE_TRIP: "Door eFuse hardware trip"
  EFUSE_TRIP --> WIN_IDLE: "Fault cleared and 0x14 or ignition cycle"
  AUTO_CLOSE --> THERMAL_INHIBIT: "I2t or H-bridge thermal limit"
  THERMAL_INHIBIT --> WIN_IDLE: "Cool-down complete"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `WinCmd`, rear/local switches, `WindowLockoutState`, Hall pulses, current shunt, eFuse status, supply voltage, NVM normalisation. Outputs: `WinPos`, `PinchEvent`, `DoorEFuseStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: pinch current threshold and bump/temperature compensation over 9–16 V / −30 °C to +80 °C [Ref 12], eFuse trip curve, market reversal travel [Ref 9, Ref 10]. Failure modes: Hall stuck/no edges, motor open/short, eFuse trip, thermal shutdown, LIN timeout, supply below 9 V *(illustrative)* -> park motor off, inhibit auto-up/global close, retain local anti-pinch, DTC `B2210-11` / `B2210-04` / `U0140` *(illustrative)*.
