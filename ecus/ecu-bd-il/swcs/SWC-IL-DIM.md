# SWC-IL-DIM

**Parent ECU:** `ECU-BD-IL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

### 5.1 `SWC-IL-DIM` — Dimming, Fade and Rundown Controller

**Responsibility.** Convert validated `InteriorLampCmd`, `ReadingLampCmd` and `ShedCommand` into compensated PWM/high-side drive with deterministic fade and rundown timers; hold PWM idle/OFF on reset and NVM fault [Ref 10].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["InteriorLampCmd from BCM"] --> VAL["RTE E2EXf and SecOC status"]
  IN2["Reading and dome local switches"] --> DEB["Switch debounce and priority"]
  IN3["ShedCommand and PowerModeState"] --> RUN["Rundown and shed arbiter"]
  VAL --> RAMP["Fade ramp and brightness table"]
  DEB --> RAMP
  RUN --> RAMP
  NVM["CRC checked NVM coding and fade table"] --> RAMP
  RAMP --> COMP["Voltage compensated PWM duty"]
  COMP --> HS["High-side PWM pre-driver"]
  HS --> LAMP["Dome reading and footwell lamps"]
  ADC["Supply voltage and current feedback"] --> COMP
  RAMP --> FAULT["Safe-off and Dem reporter"]
  FAULT --> HS
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-SF-002`, `REQ-IL-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> INIT["PWM idle OFF and NVM CRC valid"]
  INIT -->|"No"| SAFE["All outputs OFF and Dem NVM fault"]
  INIT -->|"Yes"| VOLT["Supply within validated 9 to 16 V"]
  VOLT -->|"No"| SAFE
  VOLT -->|"Yes"| E2E["E2E CRC counter Data-ID OK"]
  E2E -->|"No"| HOLD["Hold last safe state and Dem E2E fault"]
  E2E -->|"Yes"| SHED["ShedCommand or rundown expired"]
  SHED -->|"Yes"| SHEDOUT["Shed ambient, bound all lamp-on causes"]
  SHED -->|"No"| READ["Reading demand active"]
  READ -->|"Yes"| DRIVE["Apply reading precedence and compensated PWM"]
  READ -->|"No"| FADE["Compute fade step from current duty"]
  FADE --> DRIVE
  SHEDOUT --> CHECK["Read back current"]
  DRIVE --> CHECK
  CHECK --> PUBLISH["Publish LampStatus and duty to DIAG"]
```

Traces: `REQ-IL-FN-002`, `REQ-IL-FN-003`, `REQ-IL-SF-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (fade interruption and rundown)

```mermaid
sequenceDiagram
  participant "SWC-IL-WELCOME" as WEL
  participant "SWC-IL-DIM" as DIM
  participant "PWM and ADC" as HW
  participant "SWC-IL-DIAG" as DIAG
  participant "Dem" as DEM
  WEL->>DIM: "CourtesyTarget 80 percent with 0.5 s fade"
  DIM->>HW: "Compensated PWM duty ramp"
  HW-->>DIM: "Supply voltage and output current"
  DIM->>DIM: "Reading demand interrupts fade-out"
  DIM->>HW: "Reverse ramp from current duty, no step"
  HW-->>DIAG: "Open load detected on zone 2"
  DIAG->>DEM: "Dem_SetEventStatus with voltage and duty snapshot"
  DIAG-->>DIM: "Zone 2 inhibit, other zones unaffected"
```

Traces: `REQ-BODY-INT-002`, `REQ-BODY-INT-003`, `REQ-BODY-INT-007`.

#### 5.1.4 State machine (dimming channel)

```mermaid
stateDiagram-v2
  state "PWM_IDLE" as PWM_IDLE
  state "FADE_IN" as FADE_IN
  state "HOLD_ON" as HOLD_ON
  state "FADE_OUT" as FADE_OUT
  state "READING_HOLD" as READING_HOLD
  state "SHED_LOW" as SHED_LOW
  state "SAFE_OFF" as SAFE_OFF
  [*] --> PWM_IDLE
  PWM_IDLE --> FADE_IN: "Valid lamp request and E2E OK"
  FADE_IN --> HOLD_ON: "Target duty reached"
  HOLD_ON --> FADE_OUT: "Exit timer or lamp OFF"
  FADE_OUT --> FADE_IN: "New request reverses from current duty"
  HOLD_ON --> READING_HOLD: "Reading demand precedence"
  READING_HOLD --> FADE_OUT: "Reading demand released"
  HOLD_ON --> SHED_LOW: "ShedCommand"
  FADE_IN --> SHED_LOW: "ShedCommand"
  SHED_LOW --> SAFE_OFF: "Supply below undervoltage or rundown expiry"
  SAFE_OFF --> PWM_IDLE: "Fault cleared and power cycle"
```

Traces: `REQ-IL-FN-001`..`003`, `REQ-IL-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `InteriorLampCmd`, `ReadingLampCmd`, `WelcomeScene`, `ShedCommand`, `PowerModeState` via RTE; local switch matrix; ADC supply/output current/temperature; NVM fade and coding tables; `E2EXf` return code. |
| **Outputs** | `LampStatus`, `ActualDuty`, `RundownActive` to `SWC-IL-DIAG` and `ECU-BD-BCM`; high-side/PWM gate commands; Dem events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition; PWM idle enforced in hardware reset state [Ref 10]; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Fade-in/fade-out durations, PWM frequency (200 Hz–4 kHz band), ≥8-bit resolution, voltage compensation curve, rundown timeout (10 min illustrative), shed thresholds, supply validity window *(illustrative)* [Ref 9, Ref 10]. |
| **Failure modes / DTC / UDS** | Lamp open load `B2219-01` *(illustrative)*; short to ground `B2219-02` *(illustrative)*; short to battery / overcurrent `B2219-03` *(illustrative)*; thermal cut-back `B2219-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, self-test via `0x31` [Ref 2]. |

---
