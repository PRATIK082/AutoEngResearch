# SWC-PT-TCM-SHIFT

**Parent ECU:** `ECU-PT-TCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-tcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md).

### 6.1 `SWC-PT-TCM-SHIFT` — `ShiftCtl_SW` — Shift Scheduling and Torque Intervention

**ASIL:** D *(illustrative)* · **Responsibility:** compute target gear, negotiate fast/slow torque intervention with `ECU-PT-ECM`/`ECU-PT-PCM`, command shift phases and solenoid targets to `ClutchPress_SW`. · **Partition:** AUTOSAR CP ASIL-D core, 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        MAP["Shift map and selector"]
        SPEED["Vehicle and shaft speed"]
        ESCIN["ESC torque truncation"]
    end
    subgraph CTL["Shift control"]
        TARG["Target gear selection"]
        PHASE["Shift phase state machine"]
        REQ["Torque intervention request"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E Profile 4 protect"]
        PRESS["Clutch pressure setpoint"]
        DEM["Dem shift events"]
    end
    MAP --> TARG
    SPEED --> TARG
    ESCIN --> PHASE
    TARG --> PHASE
    PHASE --> REQ --> E2E
    PHASE --> PRESS
    TARG --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    START["ShiftCtl_Run 10 ms"] --> VAL["Selector and speed E2E and range valid"]
    VAL -->|no| SAFE["Cancel shift and neutral safe state"]
    VAL -->|yes| ESCCHK["ESC truncation permits shift"]
    ESCCHK -->|no| HOLD["Hold current gear and honour ESC limit"]
    ESCCHK -->|yes| MAPCHK["Target gear inside ratio and speed envelope"]
    MAPCHK -->|no| SAFE
    MAPCHK -->|yes| REQ["Request torque intervention and shift phase"]
    REQ --> ACK["ECM torque acknowledgement fresh"]
    ACK -->|no| ABORT["Abort shift and restore torque"]
    ACK -->|yes| PRESS["Command clutch pressure setpoint"]
    ABORT --> DEM["Report DTC and freeze frame"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver selector"
    participant SHIFT as "ShiftCtl_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant PRESS as "ClutchPress_SW"
    participant ESC as "ECU CH ESC"
    DRV->>SHIFT: "Selector and pedal demand"
    SHIFT->>ESC: "Read stability torque truncation"
    alt ESC truncation active
        ESC->>SHIFT: "EscTqCluPtMaxFast limit"
        SHIFT->>PRESS: "Hold current gear and inhibit shift"
    else shift permitted
        SHIFT->>ECM: "TrsmTqCluMaxFastReqforShiftIntv with E2E"
        ECM-->>SHIFT: "Torque intervention acknowledgement"
        SHIFT->>PRESS: "Off-going and on-coming pressure setpoints"
        PRESS-->>SHIFT: "Clutch slip and pressure feedback"
        SHIFT->>ECM: "Restore engine torque after shift"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PREPARE : shift_threshold_reached
    PREPARE --> TORQUE_PHASE : ecm_acknowledgement_ok
    PREPARE --> IDLE : ecm_acknowledgement_timeout
    TORQUE_PHASE --> INERTIA_PHASE : offgoing_clutch_released
    INERTIA_PHASE --> ENGAGE_PHASE : speed_synchronised
    ENGAGE_PHASE --> IDLE : oncoming_clutch_locked
    IDLE --> SAFE : ratio_or_esc_fault
    TORQUE_PHASE --> SAFE : torque_ack_lost
    ENGAGE_PHASE --> SAFE : tie_up_detected
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Selector position (dual channel), vehicle speed, input/output/turbine speed, pedal demand, `EscTqCluPtMaxFast`, `PT_VCU_TorqueCmd`, ATF temperature |
| Outputs | `PT_TCM_GearActual`, target gear, `TrsmTqCluMaxFastReqforShiftIntv`, shift-phase state, `ClutchPress_Setpoint` |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; WCET 2.5 ms *(assumption)*; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | Shift up/down speed hysteresis *(illustrative)*, torque-intervention timeout *(illustrative)*, shift-phase timers *(illustrative)*, kickdown map — bound to signed variant dataset `REQ-PT-TCM-CFG-002` |
| Failure modes | Selector divergence, speed-sensor drop-out, stale ESC truncation, ECM torque-ack timeout, excessive shift time, stuck shift solenoid |
| DTC / UDS | `P0700` MIL request pointer, `P0730` Incorrect Gear Ratio, `P0750` Shift Solenoid A, `U0100`, `U0121`; services `0x10`, `0x19`, `0x22`, `0x27`, `0x29`; DID `0xF40C` |

**Implements:** `SWE1-TCM-001`, `REQ-PT-TCM-FUN-001`, `REQ-PT-TCM-IF-003`. **Status**: Approved *(pending calibration sign-off)*.
