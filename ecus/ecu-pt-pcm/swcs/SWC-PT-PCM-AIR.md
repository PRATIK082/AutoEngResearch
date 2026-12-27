# SWC-PT-PCM-AIR

**Parent ECU:** `ECU-PT-PCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-pcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md).

### 6.1 `SWC-PT-PCM-AIR` — `AirPath_SW` — Air-Path, Boost and Fast Engine Torque

**ASIL:** D *(illustrative)* · **Responsibility:** compute indicated crankshaft torque from air mass, rail pressure and ignition timing; execute fast and slow torque requests; supervise throttle, boost and fuel-cut paths. · **Partition:** ASIL-D crank-synchronous / 10 ms *(illustrative)* tasks.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Combustion sensing"]
        CRANK["Crank cam VRS"]
        AIR["Air mass boost and throttle"]
        RAIL["Rail pressure and lambda"]
    end
    subgraph CTRL["Torque control"]
        IND["Indicated torque model"]
        FAST["Fast ignition path"]
        SLOW["Slow air path"]
        ARB["Fast slow arbitration"]
    end
    subgraph OUT["Actuation"]
        INJ["Injector and ignition drivers"]
        CUT["Dual inverted fuel cut"]
        DEM["Dem misfire and boost events"]
    end
    CRANK --> IND
    AIR --> IND
    RAIL --> IND
    IND --> ARB
    FAST --> ARB
    SLOW --> ARB
    ARB --> INJ
    ARB --> CUT
    IND --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FastTorque_Run 2 ms"] --> SYNC["Crank cam synchronisation valid"]
    SYNC -->|no| SAFE["Dual inverted fuel ignition cut"]
    SYNC -->|yes| E2E["Torque requests and limits E2E valid"]
    E2E -->|no| SAFE
    E2E -->|yes| ESC["ESC and VLC limits applied"]
    ESC --> LOW["Indicated torque within fast path capability"]
    LOW -->|yes| SLOWREQ["Delegate residual to slow air path"]
    LOW -->|no| DERATE["Cap fast torque and request air path"]
    SLOWREQ --> OUT["Apply injector duration and ignition timing"]
    DERATE --> OUT
    SAFE --> DEM["Report P0300 or P0606 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant ESC as "ECU CH ESC"
    participant AIR as "AirPath_SW"
    participant DRV as "Injector and ignition drivers"
    participant DEM as "Dem and DCM"
    VCU->>AIR: "PT_VCU_TorqueCmd with E2E Profile 4"
    ESC->>AIR: "EscTqCluPtMaxFast truncation"
    AIR->>AIR: "Arbitrate fast ignition and slow air path"
    alt crank sync lost or E2E fail
        AIR->>DRV: "Dual inverted fuel ignition cut"
        AIR->>DEM: "P0300 or U0100 and freeze frame"
    else torque request valid
        AIR->>DRV: "Injector pulse and ignition advance"
        DRV-->>AIR: "Phase current and misfire feedback"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> STOPPED
    STOPPED --> SYNCING : crank_turn_detected
    SYNCING --> FAST_CONTROL : crank_cam_ratio_plausible
    SYNCING --> SAFE_STATE : sync_timeout
    FAST_CONTROL --> SLOW_ASSIST : torque_below_fast_limit
    SLOW_ASSIST --> FAST_CONTROL : air_path_settled
    FAST_CONTROL --> CUT_STATE : ctm_or_e2e_fault
    CUT_STATE --> STOPPED : fault_cleared_and_service_reset
    SAFE_STATE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Crank/cam VRS, air mass, manifold pressure, throttle position, rail pressure, lambda, `PT_VCU_TorqueCmd`, `EscTqCluPtMaxFast`, `VlcTqWhlPtMax/Min` |
| Outputs | `PT_ECM_IndicatedTorque`, injector duration, ignition advance, electronic throttle setpoint, fuel-cut enable words, misfire/boost Dem events |
| Scheduling | 2 ms *(illustrative)* crank-synchronous fast path, 10 ms *(illustrative)* slow air path; WCET 1.2 ms *(assumption)* |
| Calibration | Fast/slow torque split boundary, ignition efficiency map, air-path PID gains, misfire debounce, boost limit map — all *(illustrative)* |
| Failure modes | Crank/cam tooth loss, air-mass sensor drift, stuck throttle, injector driver short, rail overpressure, E2E counter wrap |
| DTC / UDS | `P0300` Misfire, `P0234` Turbocharger Overboost, `P0088` Rail Pressure Too High, `P0606` PCM Processor Fault, `U0100`; DID `0xF40E` |

**Implements:** `SWE1-PCM-001`, `REQ-PT-PCM-FUN-001`, `REQ-PT-PCM-IF-003`. **Status**: Approved *(pending calibration sign-off)*.
