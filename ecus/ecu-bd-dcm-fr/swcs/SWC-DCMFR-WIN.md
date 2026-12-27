# SWC-DCMFR-WIN

**Parent ECU:** `ECU-BD-DCM-FR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

### 5.2 `SWC-DCMFR-WIN` — Window Drive, Hall Normalisation and Anti-Pinch

**Responsibility.** Execute passenger window manual, one-touch and global-close commands in a 5 ms safety task with dual-channel current + Hall/pinch plausibility, hardware comparator cut-off and regulatory reversal [Ref 9, Ref 10, Ref 11, Ref 12, Ref 13].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  WINCMD["CAN FD WinCmd and local switch"] --> E2E["E2EXf and command validity"]
  E2E --> EST["Pinch estimator and position model"]
  HALL["Hall edges and end-stop"] --> PL["Current and Hall plausibility"]
  CUR["Motor current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware H-bridge cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Window motor"]
  EST --> REV["Reversal timer and travel monitor"]
  REV --> HB
  EST --> DEM["Dem pinch and Hall fault events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms safety task entry"] --> NORM["Hall normalisation and NVM CRC valid"]
  NORM -->|"No"| SAFE["Inhibit one-touch and global close, keep local anti-pinch"]
  NORM -->|"Yes"| VOLT["Supply within valid sensing window"]
  VOLT -->|"No"| PARK["Park motor off, Dem supply DTC"]
  VOLT -->|"Yes"| BUMP["Road bump vs pinch discrimination"]
  BUMP -->|"Pinch current above threshold"| CUT["Hardware cut-off and reverse within FHTI"]
  BUMP -->|"Hall or current implausible"| SAFE
  BUMP -->|"Normal"| THERM["Motor I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit drive until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with end-stop monitor"]
  CUT --> TRAVEL["Reopen >= market reversal travel"]
```

#### 5.2.3 Interaction sequence (anti-pinch obstacle and normalisation)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DCMFR-WIN" as WIN
  participant "Current Hall and comparator" as HW
  participant "Dem and Tester" as DEM
  BCM->>WIN: "WinCmd one-touch close with E2E counter"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Hall position and motor current every 5 ms"
  HW-->>HW: "Independent comparator detects pinch current"
  HW->>WIN: "Hardware cut-off request"
  WIN->>HW: "Reverse drive for market travel >= 50 mm or >= 125 mm"
  HW-->>WIN: "Reversal position confirmed"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal with voltage and current snapshot"
  DEM->>WIN: "UDS 0x31 normalisation routine on authorised tester"
  WIN-->>BCM: "WinPos and PinchEvent status"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "WIN_IDLE" as WIN_IDLE
  state "MANUAL_MOVE" as MANUAL_MOVE
  state "AUTO_CLOSE" as AUTO_CLOSE
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "UNNORMALISED" as UNNORMALISED
  [*] --> UNNORMALISED
  UNNORMALISED --> WIN_IDLE: "Hall end-stops learned with 0x31"
  WIN_IDLE --> MANUAL_MOVE: "Local or remote manual request"
  WIN_IDLE --> AUTO_CLOSE: "One-touch or global close and no fault"
  AUTO_CLOSE --> PINCH_REVERSE: "Current Hall pinch threshold"
  MANUAL_MOVE --> PINCH_REVERSE: "Current Hall pinch threshold"
  PINCH_REVERSE --> WIN_IDLE: "Market reversal travel reached"
  AUTO_CLOSE --> THERMAL_INHIBIT: "I2t or H-bridge thermal limit"
  THERMAL_INHIBIT --> WIN_IDLE: "Cool-down complete"
  AUTO_CLOSE --> UNNORMALISED: "Hall position invalid or NVM CRC fail"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `WinCmd`, local switch, Hall pulses, current shunt, supply voltage, NVM normalisation. Outputs: `WinPos`, `PinchEvent`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: pinch current threshold and temperature/bump compensation, 9–16 V / −30 °C to +80 °C per QC/T 1210-2024 [Ref 13], reversal travel by market coding [Ref 9, Ref 10, Ref 11]. Failure modes: Hall stuck/no edges, motor open/short, overcurrent, thermal shutdown, LIN timeout, supply below 9 V *(illustrative)* -> park motor off, inhibit auto-up/global close, retain local anti-pinch, DTC `B2210-11`/`U0140` *(illustrative)*.
