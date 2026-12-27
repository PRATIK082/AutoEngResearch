# SWC-PT-FIC-DIAG

**Parent ECU:** `ECU-PT-FIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md).

### 6.3 `SWC-PT-FIC-DIAG` — `InjectorDiag_SW` — Injector Electrical Diagnostics and OBD Mirror

**ASIL:** D for stuck-injector detection, ASIL-B/QM for OBD mirror *(illustrative decomposition)* · **Responsibility:** monitor per-cylinder current profiles, detect open/short and stuck-open injectors, debounce faults and mirror fuel-system DTC/readiness to `ECU-PT-ECM`/`ECU-PT-PCM`. · **Partition:** ASIL-D/QM separated diagnostic task.

#### Block architecture

```mermaid
flowchart LR
    subgraph OBS["Per cylinder observables"]
        CMD["Commanded pulse"]
        CUR["Measured current"]
        RAIL["Rail decay"]
    end
    subgraph DIAG["Monitors"]
        ELEC["Open and short check"]
        DECAY["Current decay and stuck check"]
        MIL["OBD mirror builder"]
    end
    subgraph OUT["Outputs"]
        DEM["Dem and freeze frame"]
        SAFE["Fuel cut escalation"]
        PCM["Mirror to ECM or PCM"]
    end
    CMD --> ELEC
    CUR --> ELEC
    CUR --> DECAY
    RAIL --> DECAY
    ELEC --> DEM
    DECAY --> SAFE
    DECAY --> DEM
    DEM --> MIL --> PCM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["InjCurrentDiag_Run 5 ms"] --> CMD["Injector event completed and current sampled"]
    CMD --> ELEC["Peak and hold current within cylinder band"]
    ELEC -->|no| SAFE["Request FuelCut_SW disable affected bank"]
    ELEC -->|yes| DECAY["Current decayed to zero before next event"]
    DECAY -->|no| STUCK["Stuck injector debounce"]
    STUCK --> LIMIT["Debounce exceeded"]
    LIMIT -->|yes| SAFE
    LIMIT -->|no| OK["Clear cylinder debounce"]
    DECAY -->|yes| OK
    SAFE --> DEM["Report P020x and mirror to ECM or PCM"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Injector driver and current sense"
    participant DIAG as "InjectorDiag_SW"
    participant CUT as "FuelCut_SW"
    participant ECM as "ECU PT ECM or PCM"
    participant DEM as "Dem and DCM"
    DRV->>DIAG: "Per cylinder peak hold and decay current"
    alt open short or stuck injector
        DIAG->>CUT: "Disable injector bank"
        DIAG->>DEM: "P020x or P1A61 and freeze frame"
        DIAG->>ECM: "Fuel DTC and readiness mirror"
    else current profile valid
        DIAG->>DIAG: "Update injector trim adaptation"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> MONITOR
    MONITOR --> ELEC_SUSPECT : current_out_of_band
    ELEC_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    MONITOR --> STUCK_SUSPECT : decay_incomplete
    STUCK_SUSPECT --> MONITOR : decay_recovered
    STUCK_SUSPECT --> FAULT_LATCHED : debounce_exceeded
    FAULT_LATCHED --> MONITOR : service_reset_and_injector_ok
```

| Aspect | Specification |
|---|---|
| Inputs | Commanded pulse width/timing, per-cylinder peak/hold/decay current, rail pressure, injector voltage, E2E status |
| Outputs | Injector cut escalation, `P0201`..`P0204`/`P1A61` Dem events, DTC and readiness mirror to `ECU-PT-ECM`/`ECU-PT-PCM`, RID `0x0303` result |
| Scheduling | 5 ms *(illustrative)* diagnostic polling; event-driven current sampling; WCET 1.2 ms *(assumption)* |
| Calibration | Peak/hold current bands, decay time threshold, stuck-injector debounce, OBD fault thresholds — all *(illustrative)* per UN R154 Annex C5 |
| Failure modes | Injector coil short/open, driver MOSFET stuck-on, current-sense offset, injector coking, false misfire classification |
| DTC / UDS | `P0300` Misfire, `P0201`..`P0204` Injector Circuit, `P1A61` Dual-invert enable mismatch *(illustrative)*; RID `0x0303` in `SERVICE` only |

**Implements:** `SWE1-FIC-001`, `REQ-PT-FIC-FUN-003`, `REQ-PT-FIC-DIA-004`. **Status**: Approved *(pending calibration sign-off)*.
