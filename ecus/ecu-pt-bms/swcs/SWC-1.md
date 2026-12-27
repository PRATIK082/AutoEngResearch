# SWC-1

**Parent ECU:** `ECU-PT-BMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

### 6.1 SWC-1 `CellMon_SocSoh_SW` — Cell Monitoring & SOC/SOH Estimation

**ASIL:** D *(illustrative)* · **Function:** acquire cell voltages/temperatures from `ECU-PT-CMU`, validate chain integrity and plausibility, estimate SOC/SOH, compute charge/discharge power limits, publish `PT_BMS_PowerLimits`.

#### Block architecture

```mermaid
flowchart LR
    subgraph CMU_IN["Acquisition"]
        CHAIN["CMU IsoSPI chain"]
        CRC["CRC and counter check"]
        PLAUS["Range and delta plausibility"]
    end
    subgraph EST["Estimation"]
        COUL["Coulomb counter"]
        OCV["OCV SOC fusion"]
        SOH["SOH capacity estimator"]
        LIMIT["Power limit solver"]
    end
    subgraph OUT["Publication"]
        E2E["E2E Profile 4 protect"]
        RTE["RTE write PT_BMS_PowerLimits"]
        DEM["Dem cell fault events"]
    end
    CHAIN --> CRC --> PLAUS --> COUL --> OCV --> SOH --> LIMIT --> E2E --> RTE
    PLAUS --> DEM
    LIMIT --> DEM
```

#### Decision flowchart

```mermaid
flowchart TD
    START["CellScan_Run 10 ms"] --> CHK["Chain CRC and counter valid"]
    CHK -->|no| SAFE["Freeze limits to zero and Dem event"]
    CHK -->|yes| RANGE["All cell mV and deg C in calibrated range"]
    RANGE -->|no| LIMIT["Derate or open contactors per severity"]
    RANGE -->|yes| DELTA["Cell delta below limit"]
    DELTA -->|no| BAL["Request balancing and cap power"]
    DELTA -->|yes| EST["Update SOC SOH and power limits"]
    EST --> E2E["E2E protect and publish"]
    BAL --> E2E
    LIMIT --> DEM["Report DTC and freeze frame"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant CMU as "ECU PT CMU"
    participant RTE as "RTE and E2E Transformer"
    participant SWC as "CellMon_SocSoh_SW"
    participant DEM as "Dem and DCM"
    participant VCU as "ECU PT VCU"
    CMU->>RTE: "CellV and CellTemp with chain CRC and counter"
    RTE->>SWC: "Checked I signals and E2E status"
    alt E2E or plausibility fail
        SWC->>DEM: "Report cell fault and freeze frame"
        SWC->>RTE: "Power limits zero"
        RTE->>VCU: "E2E protected zero power limits"
    else data valid
        SWC->>SWC: "Coulomb count and OCV fusion and SOH update"
        SWC->>RTE: "Charge and discharge kW SOC SOH max cell temp"
        RTE->>VCU: "PT_BMS_PowerLimits E2E Profile 4"
    end
```

#### State / timing view (10 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ACQUIRE : tick_10ms
    ACQUIRE --> VALIDATE : frame_received
    VALIDATE --> ESTIMATE : crc_and_plausibility_ok
    VALIDATE --> FAULT : crc_or_range_error
    ESTIMATE --> PUBLISH : limits_computed
    PUBLISH --> IDLE : e2e_protected
    FAULT --> IDLE : zero_limits_published
```

| Aspect | Specification |
|---|---|
| Inputs | `CMU_CellV[1..N]` mV, `CMU_CellTemp[1..M]` deg C, `PackCurrent_A` A, `IMD_Resistance` kOhm *(illustrative unit)*, `E2E_Status` |
| Outputs | `PT_BMS_PowerLimits` (charge/discharge kW, pack V, SOC %, max cell deg C), `CellDelta_mV`, `SOH_pct`, `CellFault_Flag` |
| Scheduling | 10 ms periodic *(illustrative)* on ASIL-D core; WCET 3 ms *(assumption)*; E2E checked via RTE transformer before read; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | `CellV_Min_mV`, `CellV_Max_mV`, `CellDelta_Warn_mV`, `Temp_Max_degC`, `SOC_OcvBlend_Gain`, `SOH_Ah_Nominal`, `PowerLimit_Derate_Tau_ms` — all *(illustrative)*, bound to signed variant dataset `REQ-PT-BMS-CFG-002` |
| Failure modes | Open sense wire, AFE ADC stuck-at, chain CRC/counter break, coulomb-current offset drift, OCV hysteresis error, cell delta ribbon growth |
| DTC / UDS | `P0A80` Replace Charge Pack (cell delta), `P0AFA` HV battery voltage too low *(illustrative)*, `U0293` Lost communication with HV battery monitor; DID `0xF40A` SOC, `0xF40B` cell delta; RID `0x0302` AFE balancing test in `SERVICE` only |
