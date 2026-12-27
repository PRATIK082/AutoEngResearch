# SWC-EN-IMD-EST

**Parent ECU:** `ECU-EN-IMD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

### 6.2 `SWC-EN-IMD-EST` — Y-Capacitance-Compensated Isolation Resistance Estimator

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** separate resistive leakage from HV-system Y-capacitance and inverter common-mode current to produce qualified `R_iso_DC`, `R_iso_AC` and `R_iso_Combined` estimates.

#### Block architecture

```mermaid
flowchart LR
    ACQ["Leakage and excitation vector from ACQ"] --> SYNC["In phase and quadrature separation"]
    YC["Y capacitance compensation model"] --> SYNC
    SYNC --> TEMP["Temperature and contamination drift correction"]
    TEMP --> DC["DC bus resistance estimate"]
    TEMP --> AC["AC and combined bus resistance estimate"]
    DC --> CONF["Convergence and plausibility qualifier"]
    AC --> CONF
    CONF --> PUB["Qualified Riso vector to GATE WARN DIA"]
    CONF -->|"non convergence or conflict"| SAFE["RisoValid false and inhibit demand"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdEst_ComputeResistance on acquisition"] --> VALID["AcqConfidence ok and self test ok"]
    VALID -->|no| SAFE["RisoValid false and request inhibit"]
    VALID -->|yes| ILEAK["Leakage current strictly positive"]
    ILEAK -->|no| SAFE
    ILEAK -->|yes| YC["Separate resistive and capacitive quadrature components"]
    YC -->|model invalid| SAFE
    YC -->|model ok| RANGE["Riso within physical measurement range"]
    RANGE -->|no| SAFE
    RANGE -->|yes| DUAL["Dual window corroboration for rising resistance"]
    DUAL --> OUT["Publish Riso DC AC Combined with validity true"]
    SAFE --> DEM["Log estimator confidence fault if persistent"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ACQ as "SWC EN IMD ACQ"
    participant EST as "SWC EN IMD EST"
    participant GATE as "SWC EN IMD GATE"
    participant WARN as "SWC EN IMD WARN"
    participant DIA as "SWC EN IMD DIA"
    ACQ->>EST: "I_Leak_uA V_Excite_mV AcqConfidence"
    EST->>EST: "Apply Y capacitance and temperature compensation"
    alt Estimation valid and converged
        EST->>GATE: "Riso DC AC Combined and RisoValid true"
        GATE-->>EST: "Floor evaluation result"
        EST->>DIA: "Qualified resistance snapshot for DID 0xF6A0"
    else Non convergence saturation or conflict
        EST->>GATE: "RisoValid false and inhibit demand"
        EST->>WARN: "Driver warning request"
        EST->>DIA: "Estimator confidence Dem event"
    end
```

#### State / timing view (estimation cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> SETTLING : hv_energised_or_precharge_request
    INIT --> INVALID : acq_confidence_false
    SETTLING --> VALID : quadrature_converged
    SETTLING --> INVALID : settling_timeout
    VALID --> DEGRADED : resistance_trend_downward
    VALID --> INVALID : confidence_lost
    DEGRADED --> VALID : resistance_recovered
    DEGRADED --> INVALID : dual_window_conflict
    INVALID --> SETTLING : acquisition_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `I_Leak_uA`, `V_Excite_mV`, `AcqConfidence`, `Temperature_C`, `HvBusVoltage_V`, `ContactorState`, `YCapaModelVersion`, `SignedCalibration` |
| Outputs | `R_iso_DC`, `R_iso_AC`, `R_iso_Combined`, `RisoValid`, estimator confidence fault |
| Scheduling | 100 ms estimator cage *(assumption)*; WCET 2.5 ms *(assumption)*; settling <= 1 s after HV energisation *(assumption)* |
| Calibration | Y-capacitance model, quadrature filter cutoffs, temperature coefficients, rising-resistance dual-window counter *(all illustrative)* |
| Failure modes | Zero/near-zero leakage division, Y-capacitance overcompensation, inverter common-mode swamping, stale compensation model, ADC stuck-high |
| DTC / UDS | Local Dem estimator confidence fault; DID `0xF6A0` *(illustrative)* exposes all three resistance values plus validity |
