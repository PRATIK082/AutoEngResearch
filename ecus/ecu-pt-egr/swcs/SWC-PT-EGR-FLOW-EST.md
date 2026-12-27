# SWC-PT-EGR-FLOW-EST

**Parent ECU:** `ECU-PT-EGR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

### 6.2 `SWC-PT-EGR-FLOW-EST` — Differential-Pressure Flow Estimation and Coking Adaptation

**ASIL:** B/QM *(illustrative)* · **Function:** estimate EGR mass flow from differential pressure, temperature and orifice map; detect coking drift and publish raw deviation evidence.

#### Block architecture

```mermaid
flowchart LR
    DP["Differential pressure kPa"] --> FILT["Bounded low pass filter"]
    TEMP["EGR temperature deg C"] --> DENS["Density correction"]
    FILT --> FLOW["Orifice flow equation"]
    DENS --> FLOW
    FLOW --> COMP["Compare to ECM expected flow"]
    COMP --> ADAPT["Bounded coking trim"]
    ADAPT --> EVID["EgrFlowDeviation_Raw"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["FlowPlaus_Run 20 ms"] --> SENS["DP and temp in calibrated range"]
    SENS -->|no| INVALID["Publish SensorInvalid evidence"]
    SENS -->|yes| EST["Compute EGR mass flow g s"]
    EST --> COMP["Deviation vs expected flow map small"]
    COMP -->|no| TRIM["Update bounded coking trim"]
    COMP -->|yes| PUB["Publish raw flow and trim with E2E"]
    TRIM --> PUB
    INVALID --> DEM["Local Dem EgrSensorRange"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "DP and EGR temp sensors"
    participant EST as "SWC PT EGR FLOW EST"
    participant RELAY as "SWC PT EGR OBD RELAY"
    participant ECM as "ECU PT ECM"
    SENS->>EST: "Differential pressure kPa and temperature deg C"
    EST->>EST: "Density correction and orifice mass flow estimate"
    EST->>RELAY: "EgrFlowEst g s and EgrFlowDeviation_Raw"
    RELAY->>ECM: "CAN FD E2E raw evidence for OBD OBM maturity"
    Note over RELAY,ECM: "ECM alone generates P0401 P0402 IUPR and OBM status"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> MEASURE : sensors_valid
    INIT --> SENSOR_FAULT : range_error
    MEASURE --> ADAPT : deviation_persistent
    MEASURE --> PUBLISH : deviation_within_map
    ADAPT --> PUBLISH : trim_bounded
    PUBLISH --> MEASURE : tick_20ms
    SENSOR_FAULT --> INIT : sensor_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `EGR_DiffPress_kPa`, `EGR_Temp_degC`, `EngineSpeed_Rpm`, `IntakeMAF_gps` from `ECU-PT-ECM` |
| Outputs | `EgrFlowEst_gps`, `EgrFlowDeviation_Raw`, `EgrCokingTrim_Pct`, `EgrSensorInvalid` |
| Scheduling | 20 ms periodic *(illustrative)*; bounded fixed-point or floating-point polynomial *(assumption)*; WCET 1.5 ms *(assumption)* |
| Calibration | `OrificeArea_cm2`, `DischargeCoeff`, `FlowFilter_Tau_ms`, `CokingTrim_Max_Pct` *(illustrative 15 pct)*, `Deviation_Threshold_Pct` *(illustrative 20 pct)* — all *(illustrative)* |
| Failure modes | Differential-pressure hose blockage, condensation ice, sensor offset drift, coking, exhaust pulse ripple aliasing |
| DTC / UDS | Local Dem `EgrSensorRange` / `EgrCokingTrimLimit`; DID `0xF4E2` differential pressure, `0xF4E3` flow deviation *(illustrative)* |
