# SWC-PT-HCU-FUELCUT

**Parent ECU:** `ECU-PT-HCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

### 6.3 `SWC-PT-HCU-FUELCUT` — `FuelCutSup_SW` — Fuel-Cut and Engine-Stop Supervision

**ASIL:** D for safety cut, ASIL-B for economy stop *(illustrative decomposition)* · **Responsibility:** issue and verify fuel/ignition cut on overrun, EV-only mode or ASIL-D fault; supervise engine stop completion and crash/rollover cut requests. · **Partition:** ASIL-D 5 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph TRIG["Cut triggers"]
        OVERRUN["Overrun and EV mode"]
        SAFETY["ASIL D safe state"]
        CRASH["Crash and rollover input"]
    end
    subgraph SUP["Cut supervision"]
        ARB["Cut priority arbiter"]
        DUAL["Dual inverted cut words"]
        RDBK["Fuel and ignition read-back"]
    end
    subgraph OUT["Outputs"]
        ENGINE["ECU PT ECM or PCM"]
        DEM["Dem cut events"]
    end
    OVERRUN --> ARB
    SAFETY --> ARB
    CRASH --> ARB
    ARB --> DUAL --> ENGINE
    ENGINE --> RDBK --> ARB
    ARB --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["FuelCut_Run 5 ms"] --> PRIO["Resolve cut request priority"]
    PRIO -->|safety or crash| HARD["Assert dual inverted hard cut"]
    PRIO -->|economy| SOFT["Assert economy fuel cut"]
    PRIO -->|none| ENABLE["Enable fuel and ignition"]
    HARD --> RDBK["Read-back confirms injectors disabled"]
    RDBK -->|no| SAFE["Escalate to engine stop and torque zero"]
    SOFT --> VERIFY["Engine torque decays to zero"]
    VERIFY -->|no| SAFE
    ENABLE --> DONE["Fuel enable valid"]
    SAFE --> DEM["Report cut verification DTC"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SUP as "FuelCutSup_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant CRASH as "ECU CH CRASH or ECU SY SAFE"
    participant MON as "TorqueMonitor_SW"
    participant DEM as "Dem and DCM"
    CRASH->>SUP: "Hard fuel cut request"
    SUP->>ECM: "Dual inverted fuel and ignition cut"
    ECM-->>SUP: "Injector enable read-back and indicated torque"
    alt cut read-back mismatch
        SUP->>MON: "Escalate to total torque zero"
        SUP->>DEM: "Log cut path fault"
    else cut verified
        SUP->>ECM: "Engine stop request after deceleration"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> FUEL_ON
    FUEL_ON --> ECONOMY_CUT : overrun_or_ev_mode
    ECONOMY_CUT --> FUEL_ON : driver_demand_positive
    FUEL_ON --> HARD_CUT : safety_or_crash_request
    ECONOMY_CUT --> HARD_CUT : fault_escalation
    HARD_CUT --> ENGINE_STOPPED : speed_zero_and_cut_verified
    HARD_CUT --> FUEL_ON : service_reset_and_diagnostics_ok
    ENGINE_STOPPED --> FUEL_ON : restart_authorized
```

| Aspect | Specification |
|---|---|
| Inputs | Overrun/EV state, ASIL-D safe-state flag, crash/rollover hard-cut request, injector enable read-back, engine speed/torque |
| Outputs | Dual-inverted fuel/ignition cut words, economy cut request, engine stop request, cut-verification Dem events |
| Scheduling | 5 ms *(illustrative)* ASIL-D cyclic; WCET 0.8 ms *(assumption)* |
| Calibration | Economy cut resume hysteresis, hard-cut verification debounce, post-cut engine stop delay — all *(illustrative)* |
| Failure modes | Stuck injector enable, ECM cut acknowledgement stale, crash signal false positive, engine stop while driveline engaged |
| DTC / UDS | `P1A43` Fuel cut verification fault *(illustrative)*, `P0300` misfire follow-on, `U0100`; freeze frame with cut word and engine speed |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-003`, `REQ-PT-HCU-SAF-005`. **Status**: Approved *(pending calibration sign-off)*.
