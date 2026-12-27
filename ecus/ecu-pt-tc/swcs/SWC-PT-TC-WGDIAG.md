# SWC-PT-TC-WGDIAG

**Parent ECU:** `ECU-PT-TC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md).

### 6.2 `SWC-PT-TC-WGDIAG` — `WastegateDiag_SW` — Actuator and Position-Sensor Diagnostics

**ASIL:** B *(illustrative)* · **Responsibility:** detect actuator open/short, stall, position-sensor plausibility and linkage drift, debounce faults and mirror standardised DTCs to `ECU-PT-ECM`/`ECU-PT-PCM`. · **Partition:** ASIL-B 50 ms *(illustrative)* diagnostic task.

#### Block architecture

```mermaid
flowchart LR
    subgraph OBS["Observables"]
        CMD["Commanded position"]
        POS["Measured position"]
        CUR["Actuator current"]
        TEMP["Exhaust temperature"]
    end
    subgraph DIAG["Diagnostic monitors"]
        STALL["Stall and rate monitor"]
        ELEC["Electrical open short"]
        PLAUS["Position and boost plausibility"]
    end
    subgraph OUT["Outputs"]
        FIM["FiM fault masking"]
        DEM["Dem and DTC mirror"]
        SAFE["Passive safe request"]
    end
    CMD --> STALL
    POS --> STALL
    CUR --> ELEC
    POS --> PLAUS
    TEMP --> PLAUS
    STALL --> FIM --> DEM
    ELEC --> SAFE
    PLAUS --> SAFE
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ActuatorDiag_Run 50 ms"] --> ELEC["Actuator current in calibrated range"]
    ELEC -->|no| SAFE["De energise actuator and report P0243"]
    ELEC -->|yes| FOLLOW["Measured position follows command within band"]
    FOLLOW -->|no| DEB["Increment stall debounce counter"]
    DEB --> LIMIT["Debounce exceeded"]
    LIMIT -->|yes| SAFE2["Passive safe open and report P2563"]
    LIMIT -->|no| PLAUS["Position boost and temperature plausible"]
    FOLLOW -->|yes| PLAUS
    PLAUS -->|no| SAFE2
    PLAUS -->|yes| OK["Clear diagnostic counters"]
    SAFE --> DEM["Mirror DTC to ECM or PCM"]
    SAFE2 --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BOOST as "BoostCtl_SW"
    participant DIAG as "WastegateDiag_SW"
    participant ACT as "Actuator and LIN slave"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    BOOST->>DIAG: "Commanded and measured position"
    ACT->>DIAG: "Actuator current and LIN status"
    alt stall or electrical fault
        DIAG->>ACT: "De energise to passive safe"
        DIAG->>ECM: "P0243 or P2563 mirror and freeze frame"
        DIAG->>DEM: "Store confirmed DTC"
    else tracking valid
        DIAG->>DIAG: "Update adaptation and clear debounce"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> STALL_SUSPECT : position_error_above_band
    STALL_SUSPECT --> MONITOR : error_recovered_before_debounce
    STALL_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    MONITOR --> ELECTRICAL_FAULT : current_out_of_range
    FAULT_LATCHED --> MONITOR : service_reset_and_actuator_ok
    ELECTRICAL_FAULT --> MONITOR : harness_repaired
```

| Aspect | Specification |
|---|---|
| Inputs | Commanded/measured position, actuator current, boost pressure, exhaust temperature, LIN status, ZCU heartbeat |
| Outputs | Passive-safe request, `P0243`/`P2563` Dem events, DTC mirror to `ECU-PT-ECM`/`ECU-PT-PCM`, RID `0x0307` result |
| Scheduling | 50 ms *(illustrative)* ASIL-B cyclic; WCET 1.5 ms *(assumption)* |
| Calibration | Position tolerance band, stall debounce time, electrical current limits, linkage polarity, sweep endpoints — all *(illustrative)* |
| Failure modes | Vane coking, pneumatic hose leak, actuator gear wear, sensor potentiometer wear, false stall on cold viscous ATF/exhaust |
| DTC / UDS | `P0243` Turbo Wastegate Solenoid, `P2563` Turbocharger Boost Control Position Sensor, `P0299` underboost *(mirror)*; RID `0x0307` in `SERVICE` only |

**Implements:** `SWE1-TC-001`, `REQ-PT-TC-FUN-003`, `REQ-PT-TC-DIA-004`. **Status**: Approved *(pending calibration sign-off)*.
