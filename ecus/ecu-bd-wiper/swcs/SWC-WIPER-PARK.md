# SWC-WIPER-PARK

**Parent ECU:** `ECU-BD-WIPER`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

### 5.2 `SWC-WIPER-PARK` — Park, Winter and Service Position Control

**Responsibility.** Drive the wiper to the designated park, raised winter park or raised service target using park switch and Hall/angle feedback, verify within timeout, and de-energise the motor [Ref 2, Ref 3].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WiperModeCmd and park request"] --> ARB["Target selector normal winter service"]
  POS["Park switch and Hall angle"] --> PL["Dual feedback plausibility"]
  NVM["Learned park and soft-stop targets"] --> ARB
  ARB --> CTRL["Position controller and direction"]
  PL --> CTRL
  CTRL --> DRV["H-bridge enable and PWM"]
  DRV --> MOT["Wiper motor and linkage"]
  PL --> FAULT["Park timeout and contradiction detector"]
  FAULT --> DEM["Dem and safe motor-off"]
  FAULT --> CTRL
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`, `REQ-BODY-WIP-005`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Park runnable entry"] --> PL["Park switch and Hall angle plausible"]
  PL -->|"No"| SAFE["De-energise motor, inhibit auto, Dem position fault"]
  PL -->|"Yes"| TARGET["Target normal winter or service valid"]
  TARGET -->|"No"| SAFE
  TARGET -->|"Yes"| AT["Current position equals target"]
  AT -->|"Yes"| OFF["Motor OFF and publish Parked"]
  AT -->|"No"| TIMEOUT["Park travel time below calibrated timeout"]
  TIMEOUT -->|"No"| SAFE
  TIMEOUT -->|"Yes"| DRIVE["Drive toward target with dual-inverted enable"]
  DRIVE --> CHECK["Re-read position and current"]
  CHECK --> PUBLISH["Publish WiperPosition and ParkState"]
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`; park timeout *(illustrative 5 s)*.

#### 5.2.3 Interaction sequence (park failure and safe motor-off)

```mermaid
sequenceDiagram
  participant "SWC-WIPER-SPEED" as SPD
  participant "SWC-WIPER-PARK" as PRK
  participant "Park Switch and Hall" as HW
  participant "SWC-WIPER-DIAG" as DIAG
  participant "Dem" as DEM
  SPD->>PRK: "WiperMode OFF with park request"
  PRK->>HW: "Drive toward park target"
  HW-->>PRK: "Hall no progress and park switch stuck open"
  PRK->>HW: "De-energise H-bridge and release torque"
  PRK->>DIAG: "Park timeout and plausibility fault"
  DIAG->>DEM: "Dem_SetEventStatus with position and voltage snapshot"
  PRK-->>SPD: "ParkState NOT_PARKED, AUTO inhibited"
```

Traces: `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `SCN-BODY-WIP-004`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WiperModeCmd`, park switch, Hall/angle pulses, NVM learned park/soft-stop targets, service-position sequence flag, vehicle speed. |
| **Outputs** | `ParkState`, `WiperPosition`, H-bridge direction/enable, Dem events. |
| **Scheduling** | 10 ms cyclic position controller with 2 ms motor feedback sampling *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Normal/winter/service park targets, park timeout *(illustrative 5 s)*, service-sequence window *(illustrative ignition OFF then MIST within 20 s held >2 s)*, service exit speed limit *(illustrative 5 km/h)* [Ref 3]. |
| **Failure modes / DTC / UDS** | Park timeout `B2214-05` *(illustrative)*; park switch/Hall contradiction `B2214-06` *(illustrative)*; service abort `B2214-07` *(illustrative)*; `0x19`, `0x31` park learn routine [Ref 7]. |

---
