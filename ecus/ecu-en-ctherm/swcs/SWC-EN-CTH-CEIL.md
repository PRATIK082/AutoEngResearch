# SWC-EN-CTH-CEIL

**Parent ECU:** `ECU-EN-CTHERM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-ctherm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md).

### 6.2 `SWC-EN-CTH-CEIL` — Cabin Comfort and Airflow Optimisation

**Responsibility:** acquires panel/HMI target temperature and cabin/ambient/humidity inputs, computes comfort error and airflow setpoints (blower RPM, flap position, recirculation), enforces defrost/demist override and feed-forward solar/ambient compensation, and passes `cabin_t_target`, `cabin_t` and `defrost_req` to `SWC-EN-CTH-PTC`. QM with ASIL-B interface to defrost path *(illustrative)*.

```mermaid
flowchart TD
    PANEL["HVAC panel target and blower request"] --> FILT["InputDebounceAndFilter"]
    CAB["Cabin temp and humidity sensors"] --> FILT
    AMB["Ambient and solar inputs"] --> FF["FeedForwardComp"]
    FILT --> ERR["ComfortError"]
    FF --> ERR
    DEF["Defrost or demist demand"] --> OVER["DefrostOverride"]
    ERR --> MAP["AirflowMap"]
    OVER --> MAP
    MAP --> BLOW["blower_rpm"]
    MAP --> FLAP["flap_pos and recirc_lock"]
    MAP --> DEMOUT["cabin_t_target cabin_t defrost_req"]
    BLOW --> LIN["LIN actuator outputs"]
    FLAP --> LIN
    FILT -->|"sensor_open_or_short"| SAFE["Request degraded ventilation via SAFE"]
```

```mermaid
flowchart TD
    S["Evaluate comfort error"] --> D{"defrost_req active"}
    D -->|"yes"| F["flap = WINDSHIELD; recirc = OFF"]
    D -->|"no"| R{"recirculation requested AND air_quality_ok"}
    R -->|"yes"| C["recirc = ON"]
    R -->|"no"| V["recirc = OFF; fresh air"]
    F --> B{"abs_error > comfort_deadband"}
    C --> B
    V --> B
    B -->|"yes"| H["blower_rpm = map error and target temp"]
    B -->|"no"| L["blower_rpm = minimum ventilation"]
    H --> G{"cold_heater_lockout OR cutout_active"}
    L --> G
    G -->|"yes"| Z["blower_rpm = 0 until heater case warm"]
    G -->|"no"| O["Publish blower and flap setpoints"]
    Z --> O
```

```mermaid
sequenceDiagram
    participant DRV as "Driver HVAC panel"
    participant CEIL as "SWC-EN-CTH-CEIL"
    participant SENS as "LIN cabin and humidity sensors"
    participant PTC as "SWC-EN-CTH-PTC"
    participant SAFE as "SWC-EN-CTH-SAFE"
    participant ACT as "LIN blower and flap actuators"
    DRV->>CEIL: "target_temp blower_req defrost_switch"
    SENS-->>CEIL: "cabin_t humidity"
    CEIL->>CEIL: "debounce filter and comfort error"
    CEIL->>PTC: "cabin_t_target cabin_t defrost_req"
    CEIL->>ACT: "blower_rpm flap_pos recirc"
    ACT-->>CEIL: "actuator_ack or LIN_timeout"
    alt "LIN timeout or sensor fault"
        CEIL->>SAFE: "comfort_io_fault"
        SAFE->>ACT: "safe ventilation and defrost default"
    end
```

| Aspect | Design |
|---|---|
| Inputs | HVAC panel target/blower/defrost, `cabin_t`, `humidity`, `ambient_t`, solar load *(assumption)*, LIN actuator acknowledgements |
| Outputs | `blower_rpm`, `flap_pos`, `recirc_lock` (LIN actuators); `cabin_t_target`, `cabin_t`, `defrost_req` (PTC SWC); `comfort_io_fault` (SAFE SWC) |
| Scheduling | 100 ms *(illustrative)* QM OS task on isolated OS-Application; no direct hardware PTC enable path |
| Calibration | Comfort deadband, blower map, defrost humidity/frost threshold, cold-heater blower lockout temperature *(illustrative)*, variant zone count for `VAR-PSUV-001` *(assumption)* |
| Failure modes / DTC | Cabin sensor open/short, LIN blower/flap timeout, actuator end-stop stall → `DTC-EN-CTH-05..07` *(illustrative)*; UDS `0x22` DID `F1A2` *(illustrative)* |
