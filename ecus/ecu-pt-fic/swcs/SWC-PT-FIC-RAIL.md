# SWC-PT-FIC-RAIL

**Parent ECU:** `ECU-PT-FIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

### 6.2 `SWC-PT-FIC-RAIL` — `RailPress_SW` — High-Pressure Rail Regulation

**ASIL:** D *(illustrative)* · **Responsibility:** close the high-pressure rail loop by commanding pump metering with feed-forward and over/underpressure supervision; initiate safe default on rail sensor or actuator fault. · **Partition:** ASIL-D 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph SENS["Rail sensing"]
        TGT["Rail target"]
        PSENS["Rail pressure sensor"]
        TEMP["Fuel temperature"]
    end
    subgraph CTL["Regulation"]
        FF["Flow feed forward"]
        PI["Metering PI controller"]
        LIMIT["Overpressure hard limit"]
    end
    subgraph OUT["Actuation"]
        METER["High pressure pump metering"]
        FAULT["Rail fault and cut request"]
    end
    TGT --> PI
    PSENS --> PI
    TEMP --> FF --> PI
    PI --> LIMIT --> METER
    PSENS --> LIMIT
    LIMIT --> FAULT
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RailCtrl_Run 10 ms"] --> SENS["Rail sensor range and rate valid"]
    SENS -->|no| SAFE["Metering safe default and request injector cut"]
    SENS -->|yes| HARD["Rail pressure below hard overpressure limit"]
    HARD -->|no| SAFE
    HARD -->|yes| LOW["Rail pressure above minimum injection limit"]
    LOW -->|no| ABORT["Inhibit injection and request cut"]
    LOW -->|yes| CTRL["Compute metering command with anti windup"]
    CTRL --> OUT["Apply metering duty and publish rail status"]
    ABORT --> DEM["Report P0087 or P0088"]
    SAFE --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TIM as "InjTiming_SW"
    participant RAIL as "RailPress_SW"
    participant PUMP as "High pressure pump metering unit"
    participant SENS as "Rail pressure sensor"
    participant CUT as "FuelCut_SW"
    SENS->>RAIL: "Rail pressure and fuel temperature"
    TIM->>RAIL: "Required rail setpoint and injection flow estimate"
    alt rail overpressure or sensor invalid
        RAIL->>PUMP: "Metering to safe default"
        RAIL->>CUT: "Request all injector disable"
        RAIL->>DEM: "P0088 or P0190 and freeze frame"
    else rail in envelope
        RAIL->>PUMP: "Closed loop metering duty"
        PUMP-->>RAIL: "Pressure response"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> RAIL_BUILD
    RAIL_BUILD --> REGULATING : pressure_within_target_band
    RAIL_BUILD --> OVERPRESSURE : hard_limit_exceeded
    REGULATING --> UNDERPRESSURE : pressure_below_min_limit
    REGULATING --> OVERPRESSURE : pressure_above_hard_limit
    UNDERPRESSURE --> REGULATING : pressure_recovered
    OVERPRESSURE --> SAFE_DEFAULT : metering_and_cut_requested
    SAFE_DEFAULT --> RAIL_BUILD : service_reset_and_rail_depressurised
```

| Aspect | Specification |
|---|---|
| Inputs | Rail pressure sensor, fuel temperature, rail target, injection flow estimate, sensor validity |
| Outputs | Pump metering command, rail status, `P0087`/`P0088`/`P0190`/`P0191` Dem events, cut request |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; sensor age timeout 20 ms *(illustrative)*; WCET 1 ms *(assumption)* |
| Calibration | Rail target map, feed-forward flow table, PI gains, hard overpressure/underpressure limits, fuel-density correction — all *(illustrative)* |
| Failure modes | Rail sensor stuck-at, metering valve stuck, high-pressure leak, fuel aeration, cavitation, overpressure relief valve open |
| DTC / UDS | `P0087` Fuel Rail/System Pressure Too Low, `P0088` Fuel Rail/System Pressure Too High, `P0190` Rail Pressure Sensor Circuit, `P0191` Rail Pressure Performance |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-002`, `REQ-PT-FIC-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.
