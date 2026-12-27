# SWC-PT-FCU-H2SENS

**Parent ECU:** `ECU-PT-FCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

### 6.1 `SWC-PT-FCU-H2SENS` — Hydrogen Leak, Storage Pressure and Fuel-Quality Plausibility Acquisition

**ASIL:** ASIL-D *(illustrative)* for containment-relevant channels · **Partition:** AUTOSAR CP R24-11 ASIL-D partition on `ECU-PT-FCU` · **Function:** acquire isolated H2 concentration, tank pressure/temperature, fuel-line pressure and stack voltage/current evidence, validate E2E/SecOC and plausibility, and publish a verified hydrogen system state plus hardware-comparator leak event.

#### Block architecture

```mermaid
flowchart LR
    ANALOG["Isolated H2 concentration and tank pressure channels"] --> ADC["Isolated ADC and PSI5 decoding"]
    HWINT["Independent HW leak comparator"] --> ARB["ASIL D evidence arbiter"]
    ADC --> E2E["E2E CRC counter and timeout check"]
    PDU["CAN FD tank crash and stack PDUs"] --> E2E
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> DECODE["Little endian signal decoding"]
    DECODE --> PLAUS["Range slope tank pressure temperature and drift plausibility"]
    PLAUS --> ARB
    ARB --> PUB["Verified hydrogen state to SAFE STACK PWR DIA"]
    E2E -->|"fail"| FAULT["FcuEvidenceInvalid Dem event"]
    SEC -->|"replay"| FAULT
    PLAUS -->|"conflict"| FAULT
    HWINT -->|"over limit"| LEAK["Direct FcuH2LeakShutdown interrupt to SAFE"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["H2Sens_Acquire 10 ms"] --> HW["HW comparator leak above limit"]
    HW -->|"yes"| ISOLATE["Assert direct leak interrupt to SAFE"]
    HW -->|"no"| E2E["E2E CRC and counter valid"]
    E2E -->|"no"| HOLD["Mark channel invalid and request fail safe"]
    E2E -->|"yes"| MAC["SecOC MAC and freshness valid"]
    MAC -->|"no"| HOLD
    MAC -->|"yes"| RANGE["H2 ppm tank bar line bar temp degC in calibrated range"]
    RANGE -->|"no"| HOLD
    RANGE -->|"yes"| SLOPE["Cross channel plausibility and sensor drift OK"]
    SLOPE -->|"no"| HOLD
    SLOPE -->|"yes"| PUB["Publish verified hydrogen state with timestamp"]
    ISOLATE --> DEM["Log FcuH2LeakShutdown and notify DIA"]
    HOLD --> DEM2["Log FcuEvidenceInvalid and notify SAFE"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SENS as "H2 and tank pressure sensors"
    participant HW as "Independent HW leak comparator"
    participant RTE as "RTE E2E and SecOC"
    participant H2 as "SWC PT FCU H2SENS"
    participant SAFE as "SWC PT FCU SAFE"
    participant DIA as "SWC PT FCU DIA"
    SENS->>H2: "Isolated H2 ppm and tank bar values"
    HW->>SAFE: "Direct hardware leak interrupt"
    RTE->>H2: "Crash and stack PDUs with E2E P4 and SecOC"
    alt Leak or plausibility or MAC fail
        H2->>SAFE: "HydrogenState Invalid with channel ID"
        H2->>DIA: "FcuEvidenceInvalid or FcuH2LeakShutdown event"
    else Evidence valid
        H2->>SAFE: "Verified HydrogenState with timestamp"
        SAFE-->>H2: "SupervisionAck and containment state"
    end
```

#### State / timing view (10 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_SAMPLE
    WAIT_SAMPLE --> CHECK_HW : sample_received
    CHECK_HW --> LEAK_TRIP : comparator_over_limit
    CHECK_HW --> CHECK_E2E : comparator_below_limit
    CHECK_E2E --> CHECK_MAC : e2e_ok
    CHECK_E2E --> INVALID : e2e_fail
    CHECK_MAC --> CHECK_PLAUS : mac_fresh_ok
    CHECK_MAC --> INVALID : mac_replay
    CHECK_PLAUS --> VALID : plausibility_ok
    CHECK_PLAUS --> INVALID : plausibility_fail
    VALID --> WAIT_SAMPLE : state_published
    INVALID --> WAIT_SAMPLE : fail_safe_requested
    LEAK_TRIP --> WAIT_SAMPLE : direct_interrupt_issued
```

| Aspect | Specification |
|---|---|
| Inputs | `H2Concentration_ch1..chN_ppm`, `TankPressure_bar`, `TankTemp_degC`, `LinePressure_bar`, `Fcu_CrashFlag`, `Fcu_StackVoltage_V`, `E2E_Status`, `SecOC_Status`, `HW_LeakInterrupt`, `SupplyVoltage_V` |
| Outputs | `FcuHydrogenState`, `FcuHydrogenValid`, `FcuH2LeakShutdown` direct interrupt, `FcuEvidenceInvalid`, source channel diagnostic record |
| Scheduling | 10 ms periodic *(illustrative)* + asynchronous hardware comparator interrupt *(illustrative)*; WCET 1.2 ms *(assumption)*; timeout 3 missed frames / 30 ms *(illustrative)* |
| Calibration | H2 warning and shutdown ppm thresholds *(assumption pending UN R134 type-approval calibration)*, `TankPressureMax_bar` *(assumption)*, `H2MaxSlope_ppmPerS` and sensor-drift drift-window *(all illustrative)*; ISO 14687:2019 fuel grade assumed at refuelling boundary *(assumption)* |
| Failure modes | H2 sensor poisoning/drift, tank pressure transducer stuck-at, SecOC replay, cross-channel disagreement, HV-LV isolation degradation, off-spec dispensed hydrogen |
| DTC / UDS | `P1A60` H2 leak, `P1A61` tank pressure implausible *(illustrative)*; local Dem `FcuEvidenceInvalid`; DID `0xF6A1` snapshot *(illustrative)* |
