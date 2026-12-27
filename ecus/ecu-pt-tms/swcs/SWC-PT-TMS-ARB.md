# SWC-PT-TMS-ARB

**Parent ECU:** `ECU-PT-TMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md).

### 6.1 `SWC-PT-TMS-ARB` — Single Thermal Demand Arbitrator

**ASIL:** B *(illustrative)* · **Function:** rank battery, inverter, engine and cabin thermal demand and select the active arbitration mode under the signed authority matrix.

#### Block architecture

```mermaid
flowchart LR
    BAT["Battery demand from BMS and BTHERM"] --> RANK["Priority ranker battery first"]
    INV["Inverter demand from MCU"] --> RANK
    ENG["Engine demand from ECM"] --> RANK
    CAB["Cabin demand from HVAC"] --> RANK
    RANK --> MAT["Signed authority matrix check"]
    MAT --> MODE["Active arbitration mode"]
    MODE --> OUT["Ranked demand and derate advisory"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Arbitrate_Run 50 ms"] --> AUTH["Authority matrix selects HPC as sole arbitrator"]
    AUTH -->|no| FB["Advertise TmsArbitratorConflict and local fallback"]
    AUTH -->|yes| FRESH["All thermal inputs fresh and E2E valid"]
    FRESH -->|no| FB
    FRESH -->|yes| BATD["Battery demand above threshold"]
    BATD -->|yes| BMODE["Select BATTERY_FIRST and cap comfort"]
    BATD -->|no| PW["Powertrain demand above threshold"]
    PW -->|yes| PMODE["Select POWERTRAIN_MODE"]
    PW -->|no| CM["Select COMFORT_MODE"]
    BMODE --> PUB["Publish ranked demand with rate limit"]
    PMODE --> PUB
    CM --> PUB
    FB --> DEM["Report local Dem event"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant MCU as "ECU PT MCU"
    participant ARB as "SWC PT TMS ARB"
    participant TSUP as "ECU EN TSUP D6 executor"
    BMS->>ARB: "Cell temp and discharge charge limit E2E"
    MCU->>ARB: "Inverter coolant temp E2E"
    ARB->>ARB: "Battery first priority and rate limiting"
    ARB->>TSUP: "PT.TmsSetpoints ranked advisory with freshness counter"
    TSUP-->>ARB: "ArbitratorId acknowledgement and local loop state"
    Note over TSUP: "TSUP executes local loop and does not arbitrate a second policy"
```

#### State / timing view (50 ms supervisory cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RANK : tick_50ms
    RANK --> PUBLISH : authority_and_freshness_ok
    RANK --> FALLBACK : authority_or_freshness_fail
    PUBLISH --> IDLE : rate_limited
    FALLBACK --> IDLE : conflict_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_BMS_PowerLimits`, `CellMaxTemp`, `PT_MCU_CoolantTemp`, `PT_ECM_CoolantTemp`, `HVAC_ComfortReq`, `TmsArbitratorId` |
| Outputs | `TmsDemandRank`, `TmsPumpTarget_Pct`, `TmsValveTarget_Pct`, `TmsDerateAdvisory_Pct` |
| Scheduling | 50 ms periodic *(illustrative)*; WCET 8 ms *(assumption)*; CPU budget <= 20 percent of partition |
| Calibration | `BatteryDerate_Start_degC`, `InverterCoolant_Start_degC`, `DemandRateLimit_PctPerTick`, `ComfortDefer_SocPct` — all *(illustrative)* |
| Failure modes | Stale thermal input, dual arbitrator conflict, rank oscillation, solver overrun |
| DTC / UDS | Local `TmsArbitratorConflict`, `TmsFreshnessLoss`; DID `0xF4T0` arbitrator ID, `0xF4T1` demand rank |
