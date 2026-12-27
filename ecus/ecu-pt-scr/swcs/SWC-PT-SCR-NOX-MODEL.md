# SWC-PT-SCR-NOX-MODEL

**Parent ECU:** `ECU-PT-SCR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

### 6.2 `SWC-PT-SCR-NOX-MODEL` — NOx Conversion and Catalyst Thermal Model

**ASIL:** B/QM *(illustrative)* · **Function:** estimate SCR conversion efficiency, NH3 storage/slip margin and catalyst temperature; publish raw conversion evidence.

#### Block architecture

```mermaid
flowchart LR
    NOXUP["Upstream NOx ppm"] --> EFF["Conversion efficiency"]
    NOXDN["Downstream NOx ppm"] --> EFF
    TEMP["Catalyst and exhaust temp"] --> STORE["NH3 storage model"]
    EFF --> SLIP["NH3 slip limit estimator"]
    STORE --> SLIP
    SLIP --> EVID["Raw conversion and slip evidence"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["NoxModel_Run 50 ms"] --> RANGE["NOx and temp in calibrated range"]
    RANGE -->|no| INVALID["Publish SensorInvalid evidence"]
    RANGE -->|yes| EST["Compute conversion efficiency and NH3 storage"]
    EST --> SLIP["Slip margin above limit"]
    SLIP -->|no| LIMIT["Publish SlipLimitActive to DOSE CTL"]
    SLIP -->|yes| PUB["Publish raw conversion evidence with E2E"]
    LIMIT --> PUB
    INVALID --> DEM["Local Dem ScrNoxSensorFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "Upstream and downstream NOx sensors"
    participant MOD as "SWC PT SCR NOX MODEL"
    participant CTL as "SWC PT SCR DOSE CTL"
    participant RELAY as "SWC PT SCR OBM RELAY"
    SENS->>MOD: "NOx upstream ppm, downstream ppm and catalyst deg C"
    MOD->>MOD: "Conversion efficiency and NH3 storage estimate"
    alt Slip margin low
        MOD->>CTL: "SlipLimitActive cap dosing duty"
    else Normal
        MOD->>RELAY: "Time resolved NOx conversion evidence"
    end
    RELAY->>RELAY: "Forward raw evidence to ECM for OBM maturity"
    Note over RELAY: "ECM alone computes OBM status P20EE and IUPR"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> MEASURE : sensors_valid
    INIT --> SENSOR_FAULT : range_error
    MEASURE --> SLIP_CAP : slip_margin_below_limit
    MEASURE --> PUBLISH : slip_margin_ok
    SLIP_CAP --> PUBLISH : cap_applied
    PUBLISH --> MEASURE : tick_50ms
    SENSOR_FAULT --> INIT : sensors_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `SCR_NoxUpstream_ppm`, `SCR_NoxDownstream_ppm`, `SCR_CatTemp_degC`, `EngineExhaustFlow_gps`, `SCR_ActualDose_gps` |
| Outputs | `ScrConversion_Pct`, `Nh3SlipMargin`, `SlipLimitActive`, `ScrNoxSensorInvalid`, raw NOx evidence |
| Scheduling | 50 ms periodic *(illustrative)*; bounded fixed-point model; WCET 2 ms *(assumption)* |
| Calibration | `MinConversion_Target_Pct`, `Nh3Storage_Capacity_g`, `Slip_Limit_ppm` *(illustrative)*, `CatThermal_Tau_s` |
| Failure modes | NOx sensor cross-sensitivity, sensor heater fault, ammonia slip, catalyst ageing, thermal-model drift |
| DTC / UDS | Local Dem `ScrNoxSensorFault` / `ScrSlipLimitActive`; DID `0xF4C1` upstream/downstream NOx |
