# SWC-PT-TMS-MODEL

**Parent ECU:** `ECU-PT-TMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

### 6.2 `SWC-PT-TMS-MODEL` — Bounded Thermal State and Demand Prediction

**ASIL:** QM/B *(illustrative)* · **Function:** maintain bounded lumped-parameter thermal model of battery, inverter, coolant and cabin; predict short-horizon demand without unbounded optimisation.

#### Block architecture

```mermaid
flowchart LR
    TEMP["Temperature sensors deg C"] --> FILT["Bounded filter and plausibility"]
    FLOW["Coolant flow and pump duty"] --> LUMP["Lumped RC thermal model"]
    FILT --> LUMP
    LUMP --> PRED["Fixed horizon demand prediction"]
    PRED --> DEM["Thermal headroom and derate advisory"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ThermalModel_Run 50 ms"] --> RANGE["Inputs in calibrated range"]
    RANGE -->|no| RESET["Hold last bounded estimate and flag invalid"]
    RANGE -->|yes| STEP["Fixed step RC model update"]
    STEP --> DIVERGE["Estimate divergence below bound"]
    DIVERGE -->|no| CLAMP["Clamp estimate and report model fault"]
    DIVERGE -->|yes| PRED["Compute bounded horizon headroom"]
    PRED --> OUT["Publish headroom to ARB"]
    RESET --> DEM["Local Dem TmsModelInvalid"]
    CLAMP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "BMS MCU ECM and D6 thermal sensors"
    participant MOD as "SWC PT TMS MODEL"
    participant ARB as "SWC PT TMS ARB"
    SENS->>MOD: "Temperatures deg C and coolant flow l min"
    MOD->>MOD: "Bounded RC step and plausibility clamp"
    alt Model divergence
        MOD->>ARB: "ModelInvalid and last clamped headroom"
    else Model converged
        MOD->>ARB: "Predicted battery and inverter headroom"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> RUNNING : sensors_valid
    INIT --> INVALID : sensor_range_error
    RUNNING --> CLAMPED : divergence_detected
    RUNNING --> RUNNING : tick_50ms
    CLAMPED --> RUNNING : estimate_recovered
    INVALID --> INIT : sensors_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | Cell/pack temperature, inverter coolant outlet, engine coolant, coolant flow, pump duty, ambient |
| Outputs | `BatteryHeadroom_kW`, `InverterHeadroom_kW`, `ThermalModelValid`, `ModelClampCount` |
| Scheduling | 50 ms fixed step *(illustrative)*; WCET 6 ms *(assumption)*; bounded matrix size |
| Calibration | RC thermal capacitances and resistances, `ModelDivergence_Bound_degC` *(illustrative 5 deg C)*, horizon 1–3 s *(illustrative)* |
| Failure modes | Sensor drift, coolant-flow sensor stuck, model divergence, parameter mismatch after HVAC retrofit |
| DTC / UDS | Local `TmsModelInvalid` / `TmsModelClamped`; DID `0xF4T2` model status |
