# SWC-EN-COOLP-PWM

**Parent ECU:** `ECU-EN-COOLP`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-coolp.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md).

### 6.1 `SWC-EN-COOLP-PWM` — Pump Speed Regulation and Motor Protection

**Responsibility:** converts `pump_speed_target` into bounded PWM duty or LIN speed command, supervises pump motor current, stall and overtemperature, and enforces shed and thermal ceilings. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `Pump_Target` from `SWC-EN-COOLP-FLOW`, `Pump_Status` (`pump_rpm`, `pump_i`, `pump_stall`, `pump_duty`), PWM Driver / LIN interface and `ECU-EN-EFUSE` `trip_flag`.

```mermaid
flowchart TD
    TGT["Pump_Target from FLOW"] --> CLAMP["Clamp to variant ceiling and shed limit"]
    CLAMP --> DRV["PWM duty or LIN speed command"]
    FB["pump_i pump_rpm motor_temp"] --> STALL{"Current high and RPM low"}
    FB --> THERM{"Motor temp above derate"}
    STALL -->|"yes"| TRIP["Zero duty and latch stall DTC"]
    THERM -->|"yes"| DERATE["Reduce duty ceiling"]
    THERM -->|"no"| OUT["Publish Pump_Status"]
    DERATE --> DRV
    TRIP --> OUT
```

```mermaid
flowchart TD
    EN{"Feed enabled and EFUSE trip clear"} -->|"no"| SAFE["Zero duty safe state"]
    EN -->|"yes"| R{"Requested RPM within calibrated range"}
    R -->|"no"| SAFE
    R -->|"yes"| I{"Pump current below stall threshold"}
    I -->|"no"| SAFE
    I -->|"yes"| T{"Motor electronics temp below ceiling"}
    T -->|"no"| RED["Apply thermal derate factor"]
    T -->|"yes"| ON["Regulate to requested speed"]
    RED --> ON
```

```mermaid
sequenceDiagram
    participant FLOW as "SWC-EN-COOLP-FLOW"
    participant PWM as "SWC-EN-COOLP-PWM"
    participant DRV as "PWM or LIN driver"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DEM as "Dem"
    FLOW->>PWM: "pump_speed_target and shed_ceiling"
    EFUSE->>PWM: "pump_i trip_flag"
    PWM->>PWM: "Clamp target and check stall"
    PWM->>DRV: "Set duty or LIN speed"
    DRV-->>PWM: "pump_rpm and motor_temp"
    alt "stall or trip"
        PWM->>DRV: "Zero duty"
        PWM->>DEM: "Report pump_stall event"
        PWM-->>FLOW: "Pump_Status STALLED"
    else "normal"
        PWM-->>FLOW: "Pump_Status OK"
    end
```
