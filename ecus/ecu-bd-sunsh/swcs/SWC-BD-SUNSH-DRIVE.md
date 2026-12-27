# SWC-BD-SUNSH-DRIVE

**Parent ECU:** `ECU-BD-SUNSH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

### 5.1 `SWC-BD-SUNSH-DRIVE` — H-Bridge Motor Control and Travel Supervision

**Responsibility.** Convert validated `SunshadeCmd` and `ReverseCmd` into bounded H-bridge PWM with soft start/stop, Hall position feedback, end-stop learning and stall/thermal cut-back [Ref 5, Ref 15, Ref 16]. Interface: `SunshadeCmd`, `ReverseCmd`, `HallPulse`, `CurrentSense`, `DieTemp` → `MotorPwm`, `DualInvertedEnable`, `SunshadeStatus` [Ref 9, Ref 22].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["SunshadeCmd and ReverseCmd"] --> E2E["RTE E2EXf check"]
  CFG["NVM Hall scale and variant map"] --> POS["Hall position and end-stop estimator"]
  HALL["Hall pulses and end-stop switches"] --> POS
  CUR["Current shunt and die temperature"] --> SUP["Stall and thermal supervisor"]
  E2E --> ARB["Direction arbiter and soft start stop"]
  POS --> ARB
  SUP --> ARB
  ARB --> EN["Dual-inverted H-bridge enable"]
  EN --> PWM["H-bridge PWM pre-driver"]
  PWM --> MOT["Shade DC motor"]
  COMP["Hardware comparator cut-off"] --> PWM
  WDG["SBC independent watchdog"] --> EN
  ARB --> STATUS["SunshadeStatus and Dem reporting"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-SF-002`, `REQ-SUNSH-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms drive runnable"] --> CFGOK["Variant and calibration CRC valid"]
  CFGOK -->|"No"| SAFE["H-bridge safe-off and Dem coding fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK"]
  E2EOK -->|"No"| HOLD["Hold stopped and Dem E2E fault"]
  E2EOK -->|"Yes"| ENDK["End-stop and Hall plausibility OK"]
  ENDK -->|"No"| POSF["Stop motion, Dem Hall no-progress"]
  ENDK -->|"Yes"| REV["ReverseCmd active"]
  REV -->|"Yes"| PWMREV["Cut off and drive reverse to compliant travel"]
  REV -->|"No"| STALL["Stall or overcurrent signature"]
  STALL -->|"Yes"| CUT["Hardware comparator cut-off and Dem stall"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate and lighting comfort check"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and soft-start PWM"]
  DERATE --> CONF["Read back current Hall and die temperature"]
  DRIVE --> CONF
  CONF --> END["Publish SunshadeStatus to COORD and DIAG"]
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-EN-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (normal close, stall and reversal)

```mermaid
sequenceDiagram
  participant "SWC-BD-SUNSH-COORD" as COORD
  participant "SWC-BD-SUNSH-DRIVE" as DRIVE
  participant "H-bridge Hall and Current" as HW
  participant "SWC-BD-SUNSH-PINCH" as PINCH
  participant "Dem and Dcm" as DEM
  COORD->>DRIVE: "SunshadeCmd close with E2E"
  DRIVE->>HW: "Dual-inverted enable and soft-start PWM"
  HW-->>DRIVE: "Hall pulses and motor current"
  HW-->>PINCH: "Current rise and strip contact"
  PINCH->>DRIVE: "ReverseCmd before 100 N"
  DRIVE->>HW: "H-bridge cut-off and reverse PWM"
  HW-->>DRIVE: "Stall comparator trip on group"
  DRIVE->>DEM: "Dem_SetEventStatus stall with current and Hall snapshot"
  DRIVE-->>COORD: "SunshadeStatus reversed"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-DI-003`, `REQ-SUNSH-SF-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as MOTOR_OFF
  state "SOFT_START" as SOFT_START
  state "DRIVE_CLOSE" as DRIVE_CLOSE
  state "DRIVE_OPEN" as DRIVE_OPEN
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "STALL_CUT" as STALL_CUT
  state "REVERSING" as REVERSING
  [*] --> MOTOR_OFF
  MOTOR_OFF --> SOFT_START: "E2E OK and dual-inverted enable valid"
  SOFT_START --> DRIVE_CLOSE: "Close direction and current settled"
  SOFT_START --> DRIVE_OPEN: "Open direction"
  DRIVE_CLOSE --> REVERSING: "ReverseCmd from PINCH"
  DRIVE_OPEN --> MOTOR_OFF: "Full open end-stop"
  DRIVE_CLOSE --> THERMAL_DERATE: "Junction above derate threshold"
  THERMAL_DERATE --> DRIVE_CLOSE: "Temperature recovered"
  DRIVE_CLOSE --> STALL_CUT: "Stall or comparator trip"
  REVERSING --> MOTOR_OFF: "Compliant reopen travel reached"
  STALL_CUT --> MOTOR_OFF: "Dem stored and ignition cycle or 0x14 clear"
```

Traces: `REQ-SUNSH-FN-001`, `REQ-SUNSH-FN-003`, `REQ-SUNSH-EN-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SunshadeCmd`, `ReverseCmd`, `VehicleState`, Hall pulses, end-stop switches, current shunt, die temperature, NVM Hall scale. |
| **Outputs** | `MotorPwm`, dual-inverted H-bridge enable, `SunshadeStatus`, `MotorCurrent` diagnostic value, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in local safety task; WCET <= 30 % of period *(illustrative)*; hardware comparator cut-off is independent of software [Ref 1, Ref 22]. |
| **Calibration** | Soft-start ramp, PWM duty limit, Hall pulses/mm, end-stop offsets, stall current/time window, derate start 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 5, Ref 16]. |
| **Failure modes / DTC / UDS** | Motor open load `B2226-01` *(illustrative)*; short to ground `B2226-02` *(illustrative)*; stall / overcurrent `B2226-03` *(illustrative)*; thermal cut-back `B2226-04` *(illustrative)*; Hall no-progress `B2226-05` *(illustrative)*; read via `0x19`, clear via `0x14`, motor self-test via `0x31` [Ref 10, Ref 11]. |

---
