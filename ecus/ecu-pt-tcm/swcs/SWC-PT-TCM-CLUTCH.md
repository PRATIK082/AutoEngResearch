# SWC-PT-TCM-CLUTCH

**Parent ECU:** `ECU-PT-TCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

### 6.2 `SWC-PT-TCM-CLUTCH` — `ClutchPress_SW` — Clutch Pressure and Solenoid Current Control

**ASIL:** D *(illustrative)* · **Responsibility:** regulate feed-forward plus feedback clutch pressure via proportional solenoid current, adapt fill time over ATF temperature and ageing, verify solenoid current read-back and pressure plausibility. · **Partition:** AUTOSAR CP ASIL-D core, 2 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Hydraulic sensing"]
        PSENS["Clutch pressure sensor"]
        CUR["Solenoid current read-back"]
        ATF["ATF temperature"]
    end
    subgraph LOOP["Inner control"]
        FILL["Fill time adaptation"]
        PI["Pressure PI controller"]
        INV["Current to pressure map"]
    end
    subgraph SAFE["Enable path"]
        DUAL["Dual inverted solenoid enable"]
        RDBK["Independent read-back"]
    end
    PSENS --> PI
    ATF --> FILL --> PI
    PI --> INV --> DUAL --> RDBK
    CUR --> PI
    RDBK --> FAULT["Fail-safe open clutch"]
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ClutchPress_Run 2 ms"] --> EN["Dual enable words inverted and read-back match"]
    EN -->|no| SAFE["Disable both solenoid enables and neutral"]
    EN -->|yes| SENS["Pressure and current within calibrated bounds"]
    SENS -->|no| SAFE
    SENS -->|yes| TRACK["Measured pressure tracks setpoint within band"]
    TRACK -->|no| ADAPT["Update fill adaptation and cap slip energy"]
    TRACK -->|yes| CMD["Apply solenoid current with slew limiting"]
    ADAPT --> DEM["Report hydraulic DTC if persistent"]
    SAFE --> DEM
    CMD --> DONE["Return pressure status"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SHIFT as "ShiftCtl_SW"
    participant PRESS as "ClutchPress_SW"
    participant DRV as "Solenoid driver hardware"
    participant SENS as "Pressure and current sensors"
    participant DEM as "Dem and DCM"
    SHIFT->>PRESS: "On-coming and off-going pressure setpoints"
    PRESS->>SENS: "Read clutch pressure ATF temp and solenoid current"
    alt enable mismatch or pressure implausible
        PRESS->>DRV: "Dual inverted enables low"
        PRESS->>SHIFT: "Clutch open and shift abort"
        PRESS->>DEM: "P0750 or hydraulic DTC and freeze frame"
    else pressure tracking valid
        PRESS->>DRV: "Peak-and-hold solenoid current command"
        DRV-->>PRESS: "Current read-back"
        SENS-->>PRESS: "Clutch pressure feedback"
        PRESS-->>SHIFT: "Slip and pressure status"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> FILL : shift_phase_requested
    FILL --> SLIP_CTRL : fill_pressure_reached
    SLIP_CTRL --> LOCKED : slip_below_threshold
    LOCKED --> OPEN : shift_complete_or_neutral
    FILL --> SAFE : enable_mismatch_or_sensor_fault
    SLIP_CTRL --> SAFE : pressure_divergence_persistent
    LOCKED --> SAFE : solenoid_stuck_detected
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Pressure setpoint from `ShiftCtl_SW`, clutch pressure sensor, solenoid current read-back, ATF temperature, dual-channel enable request |
| Outputs | Solenoid peak-and-hold current command, `Enable_A`/`Enable_B`, `PT_TCM_ClutchPress`, fill-adaptation state, hydraulic DTC events |
| Scheduling | 2 ms *(illustrative)* ASIL-D cyclic; WCET 1 ms *(assumption)*; current read-back within 1 ms *(illustrative)* |
| Calibration | Fill pressure vs ATF temperature, fill adaptation gain, slip-energy limit, pressure tolerance band, solenoid offset trim — all *(illustrative)* |
| Failure modes | Solenoid open or short, spool valve sticking, pressure-sensor drift, ATF aeration, low pump pressure, dual-enable stuck-at |
| DTC / UDS | `P0741` Torque Converter Clutch Performance, `P0750` Shift Solenoid A, `P0755` Shift Solenoid B *(illustrative)*, `P1A32` Clutch pressure implausible *(illustrative)*; RID `0x0304` solenoid sweep in `SERVICE` only |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-FUN-002`, `REQ-PT-TCM-SAF-004`. **Status**: Approved *(pending calibration sign-off)*.
