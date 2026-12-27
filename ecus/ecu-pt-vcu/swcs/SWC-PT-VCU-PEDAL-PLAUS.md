# SWC-PT-VCU-PEDAL-PLAUS

**Parent ECU:** `ECU-PT-VCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

### 6.1 `SWC-PT-VCU-PEDAL-PLAUS` — Dual Pedal Acquisition and Plausibility

**ASIL:** D *(illustrative)* · **Function:** acquire dual ratiometric pedal channels, check inverse-slope plausibility and divergence debounce, output bounded driver demand.

#### Block architecture

```mermaid
flowchart LR
    CH1["Pedal channel 1 ADC"] --> INV["Inverse slope normalisation"]
    CH2["Pedal channel 2 ADC"] --> INV
    INV --> DELTA["Dual channel delta and stuck check"]
    DELTA --> DEB["20 ms debounce"]
    DEB --> DEMAND["Driver torque demand Nm"]
    DELTA --> DEM["Dem pedal fault event"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PedalAcq_Run 10 ms"] --> RANGE["Both channels in calibrated ADC range"]
    RANGE -->|no| ZERO["Demand zero and Dem event"]
    RANGE -->|yes| SLOPE["Inverse slope mapping agrees"]
    SLOPE -->|no| ZERO
    SLOPE -->|yes| DELTA["Delta below 5 pct full scale"]
    DELTA -->|no| DEB["Debounce 20 ms"]
    DELTA -->|yes| STUCK["Channels not stuck at fixed value"]
    STUCK -->|no| ZERO
    STUCK -->|yes| OUT["Publish pedal demand and status E2E"]
    DEB -->|"still diverging"| ZERO
    DEB -->|"recovered"| OUT
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PED as "Dual pedal sensors"
    participant GUARD as "SWC PT VCU E2E GUARD"
    participant PLAUS as "SWC PT VCU PEDAL PLAUS"
    participant ARB as "SWC PT VCU TORQUE ARB"
    PED->>PLAUS: "Channel 1 and channel 2 ratiometric voltages"
    GUARD->>PLAUS: "E2E and SecOC status for pedal gateway mirror"
    alt Divergence or stuck detected
        PLAUS->>ARB: "PedalDemand zero and PedalFault active"
        PLAUS->>PLAUS: "Report P1A10 context and freeze frame"
    else Plausible
        PLAUS->>ARB: "Bounded PedalDemand Nm and confidence"
    end
```

#### State / timing view (10 ms ASIL-D cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> ACQUIRE : tick_10ms
    ACQUIRE --> PLAUSIBLE : range_slope_delta_and_stuck_ok
    ACQUIRE --> FAULT : plausibility_fail
    PLAUSIBLE --> ACQUIRE : demand_published
    FAULT --> ACQUIRE : fault_cleared_and_debounce_done
```

| Aspect | Specification |
|---|---|
| Inputs | Dual ratiometric pedal ADC channels, supply reference, signed pedal map, `E2E_Status` |
| Outputs | `PedalDemand_Nm`, `PedalPlausible`, `PedalFault`, DID `0xF40C` mirror |
| Scheduling | 10 ms periodic *(illustrative)*; WCET 1.5 ms *(assumption)*; WdgM logical supervision |
| Calibration | `PedalDelta_Max_Pct` *(illustrative 5 pct)*, `PedalDebounce_ms` *(illustrative 20 ms)*, `PedalStuck_Window_ms` *(illustrative 500 ms)* |
| Failure modes | Single-channel stuck-at, drift, connector corrosion, ADC reference fault, common-cause mechanical linkage fault |
| DTC / UDS | `P1A10` pedal plausibility *(illustrative)*; DID `0xF40C` dual pedal channels; RID `0x0307` self-test in `SERVICE` |
