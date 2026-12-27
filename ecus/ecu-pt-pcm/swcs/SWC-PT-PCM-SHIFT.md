# SWC-PT-PCM-SHIFT

**Parent ECU:** `ECU-PT-PCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

### 6.2 `SWC-PT-PCM-SHIFT` — `ShiftCtl_SW` — Merged Shift and Clutch Pressure Control

**ASIL:** D *(illustrative)* · **Responsibility:** execute gear selection, shift phases and clutch hydraulic pressure regulation internally with local torque intervention, eliminating external ECM-TCM round trip. · **Partition:** ASIL-D 2 ms pressure task + 10 ms shift task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        MAP["Shift map and selector"]
        SENS["Input output pressure ATF"]
        LOCAL["Local torque intervention"]
    end
    subgraph CTL["Merged shift control"]
        GEAR["Target gear and phase"]
        CLUTCH["Clutch pressure loop"]
        TIE["Tie up check"]
    end
    subgraph OUT["Outputs"]
        SOL["Dual solenoid enable and current"]
        PUB["PT_TCM_GearActual and ClutchPress"]
    end
    MAP --> GEAR
    LOCAL --> GEAR
    GEAR --> CLUTCH
    SENS --> CLUTCH
    SENS --> TIE
    CLUTCH --> SOL
    TIE --> SOL
    CLUTCH --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["ShiftMerge_Run 10 ms"] --> VAL["Selector shaft and ATF signals valid"]
    VAL -->|no| SAFE["Open clutches and neutral safe state"]
    VAL -->|yes| TIECHK["Both clutch pressures below tie up threshold"]
    TIECHK -->|no| SAFE
    TIECHK -->|yes| LOCK["Local torque intervention acknowledged"]
    LOCK -->|no| ABORT["Abort shift and restore torque"]
    LOCK -->|yes| PHASE["Execute shift phase and pressure loop"]
    PHASE --> DONE["Publish gear and pressure status"]
    ABORT --> DEM["Report P0730 or P0750"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver selector"
    participant SHIFT as "ShiftCtl_SW"
    participant AIR as "AirPath_SW"
    participant SOL as "Hydraulic solenoids"
    participant SUP as "FfiPartition_SW"
    DRV->>SHIFT: "Selector and pedal demand"
    SHIFT->>AIR: "Local fast torque intervention request"
    AIR-->>SHIFT: "Indicated torque reduction confirmed"
    alt tie up or pressure mismatch
        SUP->>SOL: "Dual solenoid enable override low"
        SHIFT->>AIR: "Restore torque and request cut on escalation"
    else shift valid
        SHIFT->>SOL: "Off-going and on-coming solenoid currents"
        SOL-->>SHIFT: "Current and pressure read-back"
        SHIFT->>AIR: "Restore engine torque"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NEUTRAL
    NEUTRAL --> PREPARE : selector_and_speed_valid
    PREPARE --> TORQUE_PHASE : local_intervention_ack
    TORQUE_PHASE --> INERTIA_PHASE : offgoing_clutch_released
    INERTIA_PHASE --> ENGAGE_PHASE : speed_synchronised
    ENGAGE_PHASE --> GEAR_LOCKED : clutch_locked
    GEAR_LOCKED --> NEUTRAL : neutral_requested
    TORQUE_PHASE --> SAFE_STATE : tie_up_detected
    ENGAGE_PHASE --> SAFE_STATE : pressure_divergence
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Selector, vehicle/input/output speed, clutch pressure, ATF temperature, local indicated-torque state, ESC truncation |
| Outputs | Solenoid current commands, dual-inverted enables, `PT_TCM_GearActual`, `PT_TCM_ClutchPress`, hydraulic DTC events |
| Scheduling | 2 ms pressure loop, 10 ms shift decision *(illustrative)*; WCET 1.5 ms *(assumption)* |
| Calibration | Gear maps, fill pressure vs ATF viscosity, shift-phase timers, tie-up threshold — all *(illustrative)* |
| Failure modes | Solenoid stuck, ATF aeration, pressure-sensor bias, correlated shaft-speed loss, local intervention saturation |
| DTC / UDS | `P0700`, `P0730`, `P0741`, `P0750`, `P1A31` *(illustrative)*; RID `0x0304` in `SERVICE` only |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-FUN-002`, `REQ-PT-PCM-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.
