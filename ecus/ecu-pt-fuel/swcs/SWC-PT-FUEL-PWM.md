# SWC-PT-FUEL-PWM

**Parent ECU:** `ECU-PT-FUEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

### 6.1 `SWC-PT-FUEL-PWM` — `PumpPwm_SW` (Pump Actuation and Command Gate)

**Role (ASIL-B *(illustrative)*):** Validates ECM/PCM pump command freshness, bounds duty slew and executes 25 kHz PWM or three-phase commutation with measured-duty and current feedback. Traces `REQ-PT-FUEL-FUN-001`, `REQ-PT-FUEL-SAF-003`, `REQ-PT-FUEL-IF-001`, `REQ-PT-FUEL-IF-002`.

**Diagram 4 — Block architecture.**

```mermaid
flowchart LR
    CMD["ECM duty or speed command"] --> E2E["E2E and rolling counter gate"]
    TIM["Command timeout timer"] --> E2E
    E2E --> SLEW["Duty slew rate limiter"]
    SLEW --> GEN["25 kHz PWM or 3 phase commutation"]
    CUR["Pump current shunt"] --> CURMON["Current limit and duty plausibility"]
    GEN --> STAGE["Power stage"]
    CURMON -->|"Overcurrent"| HW["Hardware overcurrent latch"]
    HW --> STAGE
    CURMON --> FPM["Measured duty and current feedback"]
    FPM --> ECM["ECM rail pressure loop"]
```

**Diagram 5 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["10 ms pump command tick"] --> VAL{"Command E2E and counter valid"}
    VAL -- "No" --> LIMP["Apply passive safe limp duty or pump off"]
    VAL -- "Yes" --> CRASH{"Crash cut or overcurrent latch clear"}
    CRASH -- "No" --> OFF["Disable power stage and report fault"]
    CRASH -- "Yes" --> SLEW["Slew limit duty toward command"]
    SLEW --> CUR{"Measured current within expected band"}
    CUR -- "No" --> OFF
    CUR -- "Yes" --> OUT["Apply PWM duty and publish FPM status"]
    LIMP --> TMO{"Link outage within calibrated limp window"}
    TMO -- "No" --> OFF
    TMO -- "Yes" --> OUT
```

**Diagram 6 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant PWM as "PumpPwm_SW"
    participant HW as "25 kHz or 3 phase power stage"
    participant PUMP as "Fuel pump and shunt"
    ECM->>PWM: "Pump duty or speed command with E2E"
    PWM->>PWM: "Validate counter timeout and duty slew"
    PWM->>HW: "Apply duty with current limit"
    HW->>PUMP: "PWM or three phase drive"
    PUMP-->>HW: "Motor current"
    HW-->>PWM: "Current and measured duty"
    PWM-->>ECM: "FPM status and FUEL_PumpDuty_Act"
    alt Overcurrent or timeout
      HW->>HW: "Hardware latch disables stage"
      PWM-->>ECM: "P0230 or U0100 fault report"
    end
```

**Diagram 7 — State view.**

```mermaid
stateDiagram-v2
  state "OFF" as OFF
  state "PRIMING" as PRIMING
  state "TRACKING" as TRACKING
  state "SLEW_LIMITED" as SLEW_LIMITED
  state "LIMP" as LIMP
  state "HW_TRIP" as HW_TRIP
  [*] --> OFF
  OFF --> PRIMING: "Valid command and no latch"
  PRIMING --> TRACKING: "ECM pressure feedback stable"
  TRACKING --> SLEW_LIMITED: "Duty step exceeds slew bound"
  SLEW_LIMITED --> TRACKING: "Duty within slew bound"
  TRACKING --> LIMP: "Command timeout"
  LIMP --> TRACKING: "Valid command restored"
  TRACKING --> HW_TRIP: "Overcurrent or crash cut"
  LIMP --> HW_TRIP: "Outage beyond limp window"
  HW_TRIP --> OFF: "Diagnosed reset"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-001`).**

| Item | Detail |
|---|---|
| Inputs | ECM/PCM duty or speed command (percent or rpm), E2E/rolling counter, `Crash_Cut_HW`, pump current shunt, signed pump topology |
| Outputs | `PWM_Duty`, three-phase commutation duty, `FUEL_PumpDuty_Act`, `FPM_Status`, Dem `P0230`/`P0231`/`P0232`/`P023F` |
| Scheduling | `TASK_FUEL_10MS` 10 ms *(illustrative)*; 25 kHz PWM generated in hardware; overcurrent latch <20 ms *(illustrative)* |
| Calibration *(illustrative)* | Duty-to-speed map, 25 kHz carrier [sourced service example], duty slew limit, current trip threshold up to 15 A pump class, limp timeout |
| Failure modes and DTC/UDS | Open pump, short-to-ground, short-to-battery, overcurrent, command timeout → pump off or bounded limp; `0x22` DID `0xF42A`/`0xF42B`, `0x31` RID `0x0420` with engine stopped |
