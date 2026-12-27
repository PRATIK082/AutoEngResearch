# SWC-PT-SCR-DOSE-CTL

**Parent ECU:** `ECU-PT-SCR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-scr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md).

### 6.1 `SWC-PT-SCR-DOSE-CTL` — DEF Dosing Closed-Loop Control

**ASIL:** B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 ASIL-B on `ZCU-RR` · **Function:** convert `ECM_DefDoseReq` to bounded dosing duty, enforce dual-inverted enable and detect dosing-line faults.

#### Block architecture

```mermaid
flowchart LR
    REQ["E2E checked DefDoseReq and exhaust flow"] --> MAP["Dose mass flow to duty map"]
    MAP --> LIMIT["Temperature and NH3 slip guards"]
    LIMIT --> CTL["Bounded dosing controller"]
    CTL --> INV["Dual inverted safety enable"]
    INV --> DRV["LIN dosing valve with read back"]
    DRV --> DIAG["Line pressure and deviation detector"]
    DIAG --> DEM["Local Dem event and ECM raw fault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["DefDoseCtl_Run 50 ms"] --> E2E["E2E and SecOC valid"]
    E2E -->|no| SAFE["De energise dosing closed and Dem event"]
    E2E -->|yes| INV["Dual inverted enable agrees"]
    INV -->|no| SAFE
    INV -->|yes| HB["ZCU heartbeat and supply OK"]
    HB -->|no| SAFE
    HB -->|yes| TEMP["Catalyst temp above minimum dosing window"]
    TEMP -->|no| INH["Publish ScrDoseInhibit raw flag to ECM"]
    TEMP -->|yes| CMD["Compute bounded dosing duty"]
    CMD --> DEV["Dose deviation within bound for 300 ms"]
    DEV -->|no| FAULT["DoseFault flag and close dosing"]
    DEV -->|yes| OUT["Publish SCR_ActualDose_gps with E2E"]
    SAFE --> DEM["Report local zonal Dem event"]
    FAULT --> DEM
    INH --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM"
    participant RTE as "RTE E2E and SecOC"
    participant CTL as "SWC PT SCR DOSE CTL"
    participant IO as "Zonal LIN actuator driver"
    participant VALVE as "DEF dosing valve"
    ECM->>RTE: "ECM_DefDoseReq CAN FD E2E P11 plus SecOC"
    RTE->>CTL: "Verified dose request and E2E status"
    alt E2E heartbeat or temp fail
        CTL->>IO: "De energise dosing valve closed"
        CTL->>ECM: "ScrActuatorFault or ScrDoseInhibit raw evidence"
    else Dosing permitted
        CTL->>IO: "Bounded dosing duty and inverted enable"
        IO->>VALVE: "LIN 2.2A frame with checksum and counter"
        VALVE-->>IO: "Dose pressure and feedback"
        IO-->>CTL: "Read back and actual dose"
        CTL->>ECM: "SCR_ActualDose_gps with E2E CRC and counter"
    end
```

#### State / timing view (50 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CHECK : tick_50ms
    CHECK --> CONTROL : e2e_enable_temp_ok
    CHECK --> CLOSED : e2e_enable_or_temp_fail
    CONTROL --> MONITOR : duty_applied
    MONITOR --> IDLE : deviation_within_bound
    MONITOR --> CLOSED : dosing_line_fault
    CLOSED --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ECM_DefDoseReq` (g/s), `EngineExhaustFlow_gps`, `SCR_ActualDose_gps`, `ZCU_RR_Heartbeat`, `SupplyVoltage_V`, `E2E_Status` |
| Outputs | `SCR_ValveDuty_Pct`, `SCR_ActualDose_gps`, `ScrActuatorFault`, `ScrDoseInhibit`, dual-inverted dose enable |
| Scheduling | 50 ms periodic *(illustrative)*; WCET 2.5 ms *(assumption)*; WdgM alive supervision 50 ms *(illustrative)* |
| Calibration | `DoseToDutyMap`, `DoseSlewRate_gpsPerMs`, `DoseDeviation_Threshold_Pct` *(illustrative 10 pct)*, `DoseDeviation_Debounce_ms` *(illustrative 300 ms)*, `MinDosingTemp_degC` *(illustrative)* |
| Failure modes | Injector clogging, DEF crystallisation, dosing-line leak, LIN slave timeout, valve stuck open, output read-back mismatch |
| DTC / UDS | Local Dem `ScrDoseFault` only; **no OBD `P20EE`/`P204F` here** — owned by `ECU-PT-ECM`; DID `0xF4C2` actual dose |
