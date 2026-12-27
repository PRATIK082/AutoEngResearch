# SWC-3

**Parent ECU:** `ECU-PT-BMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

### 6.3 SWC-3 `ThermalBalance_Diag_SW` — Thermal, Balancing & Diagnostics

**ASIL:** B for balancing and diagnostics, with ASIL-D thermal trip forwarding to `HvSafety_Contactor_SW` *(illustrative decomposition per ISO 26262-9)* · **Function:** thermal model and derate, balancing scheduler, UN R100 driver warning, UDS DID/RID/DTC services and freeze-frame storage.

#### Block architecture

```mermaid
flowchart LR
    subgraph THERM["Thermal and balancing"]
        TMOD["Thermal model"]
        DERATE["Derate and coolant request"]
        BAL["Balancing scheduler"]
    end
    subgraph DIAG["Diagnostics"]
        FIM["FiM fault masking"]
        DEM["Dem event and freeze frame"]
        DCM["DCM UDS handler"]
        WARN["UN R100 tell-tale driver"]
    end
    TMOD --> DERATE --> FIM
    BAL --> FIM
    FIM --> DEM --> WARN
    DCM --> DEM
    DCM --> BAL
    DERATE -->|thermal trip| CONT["HvSafety_Contactor_SW"]
```

#### Decision flowchart

```mermaid
flowchart TD
    TICK["Thermal task 20 ms"] --> TH["Max cell temp above derate threshold"]
    TH -->|yes| COOL["Request coolant flow and derate power"]
    TH -->|no| BALCHK["Cell delta above balance threshold"]
    COOL --> CRIT["Temperature above trip threshold"]
    CRIT -->|yes| TRIP["Forward ASIL D thermal trip"]
    CRIT -->|no| BALCHK
    BALCHK -->|yes and in window| BALON["Enable balancing for selected cells"]
    BALCHK -->|no| BALOFF["Inhibit balancing"]
    BALON --> DEM["Log events and update SOH counter"]
    BALOFF --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TMS as "ECU PT TMS"
    participant SWC as "ThermalBalance_Diag_SW"
    participant DEM as "Dem and DCM"
    participant SAF as "HvSafety_Contactor_SW"
    participant TEST as "Workshop tester"
    SWC->>TMS: "Coolant flow and fan setpoint request"
    TMS-->>SWC: "Coolant temperature and flow feedback"
    alt thermal propagation indicator
        SWC->>SAF: "ASIL D thermal trip to open contactors"
        SWC->>DEM: "Store thermal DTC and freeze frame"
        DEM->>TMS: "UN R100 driver warning to allow egress"
    else normal derate
        SWC->>DEM: "Update derate event counter"
    end
    TEST->>DEM: "UDS 0x22 DID 0xF40B read cell delta"
    DEM-->>TEST: "Cell delta and freeze frame"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> BALANCING : delta_above_threshold_and_window_ok
    BALANCING --> NORMAL : delta_below_threshold
    NORMAL --> DERATING : temp_above_derate
    BALANCING --> DERATING : temp_above_derate
    DERATING --> NORMAL : temp_recovered
    DERATING --> THERMAL_TRIP : temp_above_trip
    THERMAL_TRIP --> NORMAL : service_reset_and_hv_deenergised
```

| Aspect | Specification |
|---|---|
| Inputs | `CMU_CellTemp[1..M]`, `CMU_CellV[1..N]`, coolant inlet/outlet deg C, `HV_State`, UDS request from DCM, `SOH_pct` |
| Outputs | Coolant/pump request to `ECU-PT-TMS`, balancing channel enables to `ECU-PT-CMU`, `ThermalTrip_Req`, Dem events, DID/RID responses, tell-tale command |
| Scheduling | 20 ms thermal task *(illustrative)*, 100 ms *(illustrative)* balancing scheduler; UDS handled in DCM main function with 5 ms *(illustrative)* polling; WCET 2 ms *(assumption)* |
| Calibration | `Derate_Start_degC`, `Thermal_Trip_degC`, `Balance_Start_mV`, `Balance_Max_Temp_degC`, `Prop_Warning_Timer_min = 5` *(sourced UN R100 6.15.1(a) condition)* — remaining *(illustrative)* |
| Failure modes | Coolant flow loss, sensor bias, balancing MOSFET stuck-on, over-discharge of a cell during bleed, DTC memory full, UDS session timeout |
| DTC / UDS | `P0A80` cell delta, `P0A93` cooling system performance, `P1A10` thermal propagation warning *(illustrative)*; services `0x10`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`; DID `0xF190`/`0xF195`/`0xF18C`/`0xF40A`/`0xF40B`; RID `0x0302` |
