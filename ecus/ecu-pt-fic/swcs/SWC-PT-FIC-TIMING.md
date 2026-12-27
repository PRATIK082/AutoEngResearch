# SWC-PT-FIC-TIMING

**Parent ECU:** `ECU-PT-FIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

### 6.1 `SWC-PT-FIC-TIMING` — `InjTiming_SW` — Crank-Synchronous Injection Scheduling

**ASIL:** D *(illustrative)* · **Responsibility:** compute crank-angle-synchronised start-of-injection and pulse width per cylinder from fuel quantity request, rail pressure and speed/load; schedule peak-and-hold driver events with bounded pulse-width clamping. · **Partition:** ASIL-D 1 ms *(illustrative)* crank-synchronous task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        CRANK["Crank cam angle and speed"]
        QREQ["Fuel quantity request"]
        RAIL["Rail pressure feedback"]
    end
    subgraph CALC["Injection calculation"]
        SOI["Start of injection"]
        PW["Pulse width solver"]
        CLAMP["Min max pulse width clamp"]
    end
    subgraph OUT["Outputs"]
        EV["Per cylinder injector events"]
        PUB["PT_FIC_InjDuration"]
    end
    CRANK --> SOI
    QREQ --> PW
    RAIL --> PW
    SOI --> CLAMP
    PW --> CLAMP
    CLAMP --> EV
    CLAMP --> PUB
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["InjSched_Run 1 ms crank sync"] --> SYNC["Crank cam synchronisation valid"]
    SYNC -->|no| SAFE["Request FuelCut_SW all injectors disabled"]
    SYNC -->|yes| E2E["Fuel request and rail E2E valid"]
    E2E -->|no| SAFE
    E2E -->|yes| PW["Compute SOI and pulse width within injector limits"]
    PW --> CLAMP["Pulse width clamped and rail feasible"]
    CLAMP -->|no| DERATE["Cap quantity and report rail fault"]
    CLAMP -->|yes| CMD["Schedule peak and hold injector event"]
    DERATE --> PUB["Publish PT_FIC_InjDuration"]
    CMD --> PUB
    SAFE --> DEM["Report P0300 or U0100 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ECM as "ECU PT ECM or PCM"
    participant TIM as "InjTiming_SW"
    participant VRS as "Crank cam VRS"
    participant DRV as "Injector peak and hold driver"
    participant CUT as "FuelCut_SW"
    ECM->>TIM: "Fuel quantity request with E2E Profile 4"
    VRS->>TIM: "Crank angle and engine speed"
    alt sync loss or E2E fail
        TIM->>CUT: "Request all injector disable"
        TIM->>DEM: "P0300 or U0100 and freeze frame"
    else valid injection
        TIM->>DRV: "SOI and peak hold pulse width"
        DRV-->>TIM: "Injector current profile feedback"
        TIM->>ECM: "PT_FIC_InjDuration status"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> WAIT_SYNC
    WAIT_SYNC --> ARMED : crank_cam_ratio_plausible
    WAIT_SYNC --> CUT_REQ : sync_timeout
    ARMED --> PEAK_PHASE : cylinder_event_due
    PEAK_PHASE --> HOLD_PHASE : peak_current_reached
    HOLD_PHASE --> ARMED : hold_current_terminated
    PEAK_PHASE --> CUT_REQ : current_profile_fault
    HOLD_PHASE --> CUT_REQ : stuck_injector_detected
    CUT_REQ --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | Crank/cam angle and speed, fuel quantity request, rail pressure, injector voltage, E2E status |
| Outputs | Per-cylinder SOI and peak-and-hold pulse commands, `PT_FIC_InjDuration`, rail-feasibility flag |
| Scheduling | 1 ms *(illustrative)* crank-synchronous with <= 1 deg crank resolution *(assumption)*; WCET 0.6 ms *(assumption)* |
| Calibration | Injection timing map, rail-pressure compensation, min/max pulse widths, peak/hold current thresholds — all *(illustrative)* |
| Failure modes | Crank tooth loss, cam/crank correlation error, rail pressure collapse, pulse-width saturation, injector driver over-temperature |
| DTC / UDS | `P0300` Random/Multiple Cylinder Misfire, `P0191` Rail Pressure Performance, `U0100`; DID `0xF40B` |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-001`, `REQ-PT-FIC-IF-002`. **Status**: Approved *(pending calibration sign-off)*.
