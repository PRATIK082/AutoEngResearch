# SWC-PT-SCR-DEF-THERM

**Parent ECU:** `ECU-PT-SCR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

### 6.3 `SWC-PT-SCR-DEF-THERM` — DEF Level, Quality and Freeze/Thaw Supervision

**ASIL:** QM/B *(illustrative)* · **Function:** supervise DEF tank level, concentration, temperature and bounded heater duty; publish `DefAvailable`.

#### Block architecture

```mermaid
flowchart LR
    LVL["DEF level and quality sensor"] --> AVAIL["DefAvailable estimator"]
    TANK["DEF tank and line temperature"] --> FREEZE["Freeze and thaw detector"]
    FREEZE --> HEAT["Bounded heater duty controller"]
    HEAT --> MON["Heater current and overtemp read back"]
    AVAIL --> EVID["DEF evidence to OBM RELAY and ECM"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DefThermal_Run 100 ms"] --> RANGE["Level temp and quality in range"]
    RANGE -->|no| UNAVAIL["DefAvailable false and raw fault"]
    RANGE -->|yes| CONC["DEF concentration within 32.5 pct tolerance band"]
    CONC -->|no| UNAVAIL
    CONC -->|yes| FRZ["Tank or line temperature below freeze guard"]
    FRZ -->|yes| HEAT["Enable bounded heater duty with overtemp guard"]
    FRZ -->|no| OK["DefAvailable true and heater off"]
    HEAT --> OT["Heater current and temp within limit"]
    OT -->|no| UNAVAIL
    OT -->|yes| OK
    UNAVAIL --> DEM["Local Dem ScrDefHeaterFault or DefQualityFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "DEF level temp and quality sensors"
    participant TH as "SWC PT SCR DEF THERM"
    participant IO as "Zonal LIN heater driver"
    participant ECM as "ECU PT ECM"
    SENS->>TH: "Level pct, temperature deg C and concentration"
    alt DEF frozen and heater budget OK
        TH->>IO: "Bounded heater duty with overtemp read back"
    else Empty diluted or heater fault
        TH->>ECM: "DefAvailable false and raw DEF fault evidence"
    else Nominal
        TH->>ECM: "DefAvailable true and DEF level evidence"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> AVAILABLE : level_quality_temp_ok
    INIT --> UNAVAILABLE : sensor_or_quality_fault
    AVAILABLE --> HEATING : freeze_guard_active
    HEATING --> AVAILABLE : thaw_complete
    HEATING --> UNAVAILABLE : heater_overtemp_or_current_fault
    UNAVAILABLE --> INIT : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `DEF_Level_Pct`, `DEF_Temp_degC`, `DEF_Concentration_Pct`, heater current and temperature read-back |
| Outputs | `DefAvailable`, `DefHeaterDuty_Pct`, `DefFreezeStatus`, raw DEF evidence |
| Scheduling | 100 ms periodic *(illustrative)*; heater hardware overtemp cut independent of software |
| Calibration | `DefConc_Min_Pct` / `DefConc_Max_Pct` *(illustrative around 32.5 pct ISO 22241)*, `Heater_MaxTemp_degC`, `Freeze_Guard_degC` |
| Failure modes | Empty tank, water dilution, frozen DEF, heater short/open, level-sensor stuck |
| DTC / UDS | Local Dem `ScrDefHeaterFault`, `DefQualityFault`; DID `0xF4C3` DEF level/quality; regulatory `P204F` owned solely by `ECM` |
