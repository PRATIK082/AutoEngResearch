# SWC-PT-FUEL-PRES

**Parent ECU:** `ECU-PT-FUEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

### 6.2 `SWC-PT-FUEL-PRES` — `PressReg_SW` (Rail-Pressure Plausibility Echo)

**Role (ASIL-B *(illustrative)*):** Acquires or echoes rail-pressure sensor data and checks sensor range, stuck-in-range and duty-versus-pressure consistency on behalf of `ECU-PT-ECM` / `PCM`. This SWC **never closes the pressure regulator**; it provides local plausibility and monitoring evidence to the homologated emissions ECU. Traces `REQ-PT-FUEL-FUN-003`, `REQ-PT-FUEL-DIA-004`, `REQ-PT-FUEL-IF-003` (gap `G-03`).

**Diagram 8 — Block architecture.**

```mermaid
flowchart LR
    FRP["Fuel rail pressure sensor"] --> RANGE["Range and stuck in range check"]
    DUTY["Measured pump duty"] --> CORR["Duty versus pressure correlation"]
    RANGE --> CORR
    TEMP["Fuel temperature"] --> CORR
    CORR -->|"Plausible"| ECHO["Publish FUEL_RailPlaus to ECM"]
    CORR -->|"Bias or stuck detected"| DEM["Report P018B or P018C or P018D to ECM"]
    ECM["ECM OBD and MIL owner"] --> ECHO
    ECM --> DEM
```

**Diagram 9 — Decision flowchart with fail-safe branch.**

```mermaid
flowchart TD
    START["12.5 ms rail plausibility tick"] --> VOLT{"Sensor voltage within valid band"}
    VOLT -- "No" --> STUCK{"Low or high short"}
    STUCK -- "Yes" --> DTC["Report P018C or P018D and freeze frame"]
    STUCK -- "No" --> FLAG["Flag sensor invalid to ECM"]
    VOLT -- "Yes" --> CHANGE{"Intrusive pressure response above minimum"}
    CHANGE -- "No" --> P018B["Report P018B stuck in range"]
    CHANGE -- "Yes" --> CORR{"Duty pressure correlation within envelope"}
    CORR -- "No" --> FLAG
    CORR -- "Yes" --> OK["Publish plausible rail status to ECM"]
    DTC --> ECMOWN["ECM owns MIL and IUPR decision"]
    P018B --> ECMOWN
    FLAG --> ECMOWN
```

**Diagram 10 — Interaction sequence.**

```mermaid
sequenceDiagram
    participant FRP as "Rail pressure sensor"
    participant PRES as "PressReg_SW"
    participant PWM as "PumpPwm_SW"
    participant ECM as "ECU PT ECM or PCM"
    FRP->>PRES: "Pressure voltage"
    PWM-->>PRES: "Measured duty and current"
    PRES->>PRES: "Range stuck and duty pressure plausibility"
    PRES-->>ECM: "FUEL_RailPlaus and diagnostic event"
    ECM->>ECM: "Close rail pressure loop and decide MIL IUPR"
    alt Sensor bias detected
      PRES-->>ECM: "P018B and correlation deviation"
      ECM-->>PRES: "Request bounded safe pressure mode"
    end
```

**Diagram 11 — State view.**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PLAUSIBLE" as PLAUSIBLE
  state "SENSOR_LOW" as SENSOR_LOW
  state "SENSOR_HIGH" as SENSOR_HIGH
  state "STUCK_RANGE" as STUCK_RANGE
  state "CORRELATION_FAULT" as CORRELATION_FAULT
  [*] --> INIT
  INIT --> PLAUSIBLE: "Sensor in range and correlation OK"
  INIT --> CORRELATION_FAULT: "Duty pressure mismatch at boot"
  PLAUSIBLE --> SENSOR_LOW: "Voltage below low threshold"
  PLAUSIBLE --> SENSOR_HIGH: "Voltage above high threshold"
  PLAUSIBLE --> STUCK_RANGE: "Intrusive response below floor"
  PLAUSIBLE --> CORRELATION_FAULT: "Bias signature detected"
  SENSOR_LOW --> PLAUSIBLE: "Wiring repaired and 40 ok cycles"
  SENSOR_HIGH --> PLAUSIBLE: "Wiring repaired and 40 ok cycles"
  STUCK_RANGE --> PLAUSIBLE: "Pressure follows command again"
  CORRELATION_FAULT --> PLAUSIBLE: "Correlation restored"
```

**Inputs / outputs, scheduling and calibration (`MOD-FUEL-002`).**

| Item | Detail |
|---|---|
| Inputs | `FRP_Sensor_V`, `Pump_I_A`, `FUEL_PumpDuty_Act`, fuel temperature, ECM intrusive-test request |
| Outputs | `FUEL_RailPlaus`, Dem `P018B`/`P018C`/`P018D`, correlation deviation metric |
| Scheduling | 12.5 ms monitoring loop *(sourced service-example cadence)* |
| Calibration *(illustrative)* | Sensor voltage low/high fault bounds (example 0.14 V / 4.86 V), 72-of-80 sample debounce, intrusive-test pressure delta floor (example <=30 kPa, 5–12 s duration), duty-to-pressure lookup |
| Failure modes and DTC/UDS | Sensor short low/high, stuck in range, positive/negative bias → local plausibility flag and DTC; MIL/IUPR/OBD data owned by `ECU-PT-ECM` / `PCM` via `0x19`/`0x22` |
