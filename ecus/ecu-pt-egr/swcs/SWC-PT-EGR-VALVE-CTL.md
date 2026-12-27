# SWC-PT-EGR-VALVE-CTL

**Parent ECU:** `ECU-PT-EGR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

### 6.1 `SWC-PT-EGR-VALVE-CTL` — EGR Valve Closed-Loop Positioning

**ASIL:** B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 ASIL-B on `ZCU-FR` · **Function:** convert `ECM_EgrRateReq` to bounded valve command, close position loop and enforce dual-inverted safety enable.

#### Block architecture

```mermaid
flowchart LR
    REQ["E2E checked EgrRateReq and ActualPos"] --> MAP["EGR rate to valve map"]
    MAP --> LIMIT["Rate limiter and stop guards"]
    LIMIT --> PID["Bounded positional controller"]
    PID --> INV["Dual inverted safety enable"]
    INV --> DRV["LIN duty command and read back"]
    DRV --> STALL["Stall and deviation detector"]
    STALL --> DEM["Local Dem event and ECM raw fault"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["EgrPosCtl_Run 20 ms"] --> E2E["E2E and SecOC valid"]
    E2E -->|no| SAFE["De energise valve closed and Dem event"]
    E2E -->|yes| INV["Dual inverted enable agrees"]
    INV -->|no| SAFE
    INV -->|yes| HB["ZCU heartbeat and supply OK"]
    HB -->|no| SAFE
    HB -->|yes| CMD["Compute bounded valve command"]
    CMD --> STALL["Position deviation within 10 pct for 200 ms"]
    STALL -->|no| FAULT["Stall flag to ECM and close valve"]
    STALL -->|yes| OUT["Publish EGR_ActualPos with E2E"]
    SAFE --> DEM["Report local zonal Dem event"]
    FAULT --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM"
    participant RTE as "RTE E2E and SecOC"
    participant CTL as "SWC PT EGR VALVE CTL"
    participant IO as "SWC PT EGR ZCU IO"
    participant ACT as "EGR valve actuator"
    ECM->>RTE: "ECM_EgrRateReq CAN FD E2E P11 plus SecOC"
    RTE->>CTL: "Verified rate request and E2E status"
    alt E2E or heartbeat fail
        CTL->>IO: "Valve de energise to closed"
        CTL->>ECM: "EgrActuatorFault raw evidence only"
    else request valid
        CTL->>IO: "Bounded position duty and inverted enable"
        IO->>ACT: "LIN 2.2A frame with checksum and counter"
        ACT-->>IO: "Position feedback"
        IO-->>CTL: "Read back and position feedback"
        CTL->>ECM: "EGR_ActualPos with E2E CRC and counter"
    end
```

#### State / timing view (20 ms task cage)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CHECK : tick_20ms
    CHECK --> CONTROL : e2e_and_enable_ok
    CHECK --> CLOSED : e2e_or_enable_fail
    CONTROL --> MONITOR : command_applied
    MONITOR --> IDLE : feedback_plausible
    MONITOR --> CLOSED : stall_or_timeout
    CLOSED --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `ECM_EgrRateReq` (percent), `EngineSpeed_Rpm`, `EGR_ActualPos_Pct`, `ZCU_FR_Heartbeat`, `SupplyVoltage_V`, `E2E_Status` |
| Outputs | `EGR_ValveDuty_Pct`, `EGR_ActualPos` (percent), `EgrActuatorFault`, `EgrValveEnable` / `EgrValveEnableInv` |
| Scheduling | 20 ms periodic *(illustrative)*; WCET 2 ms *(assumption)*; WdgM alive supervision 20 ms *(illustrative)* |
| Calibration | `EgrRateToPosMap`, `ValveSlewRate_PctPerMs`, `PosStall_Threshold_Pct` *(illustrative 10 pct)*, `PosStall_Debounce_ms` *(illustrative 200 ms)*, `ClosedStop_Pct` — all *(illustrative)* bound to signed dataset |
| Failure modes | Linkage coking, solenoid open/short, vacuum leak, position sensor stuck-at, LIN slave timeout, E2E counter jump |
| DTC / UDS | Local Dem `EgrActuatorStall` and `EgrZcuHeartbeatLoss` only; **no OBD `P0401`/`P0402` here** — owned by `ECU-PT-ECM`; DID `0xF4E1` valve position; RID `0x0304` standstill sweep |
