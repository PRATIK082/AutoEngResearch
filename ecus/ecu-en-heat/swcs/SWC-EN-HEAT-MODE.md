# SWC-EN-HEAT-MODE

**Parent ECU:** `ECU-EN-HEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-heat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md).

### 5.2 SWC-1: `SWC-EN-HEAT-MODE` — Heat-Pump Mode, EXV and Priority Fallback

**Responsibility:** Resolves thermal mode (cabin heating/cooling, dehumidify, battery chiller, waste-heat recovery) from `ECU-EN-TSUP` ceilings, `ECU-BD-CLIM-Z` demand and local sensors, issues bounded `comp_speed_setpoint` and EXV opening targets, and enters local safe cooling when G3 supervision is lost. Implements `REQ-HEAT-FUN-001..003`, `REQ-HEAT-PER-003`, `REQ-HEAT-IF-002`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["Supervisory And Local Inputs"]
        TSUP["ECU-EN-TSUP Mode And Ceiling"]
        CLIM["ECU-BD-CLIM-Z Cabin Demand"]
        SENS["Pressure Evap Temp Superheat"]
        BTH["ECU-EN-BTHERM Cell Temp"]
    end
    subgraph SWC["SWC-EN-HEAT-MODE"]
        E2E["E2E Freshness Check"]
        PRIO["Priority And Conflict Resolver"]
        MODSEL["Heat Pump Mode Selector"]
        EXV["EXV And Superheat Scheduler"]
        FALL["Local Safe Cooling Fallback"]
    end
    TSUP --> E2E
    CLIM --> E2E
    BTH --> E2E
    SENS --> EXV
    E2E --> PRIO
    PRIO --> MODSEL
    MODSEL --> EXV
    E2E --> FALL
    FALL --> MODSEL
    EXV --> OUT["RTE Port To SWC-EN-HEAT-COMP And EXV Drivers"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive mode ceiling and cabin battery demands"] --> B{"E2E and SOME IP supervision fresh?"}
    B -->|"no"| F["LOCAL_FALLBACK Bounded safe cooling mode and speed cap"]
    B -->|"yes"| C{"Battery fast charge or runaway precursor active?"}
    C -->|"yes"| D["Select battery chiller or max cooling priority"]
    C -->|"no"| E{"Cabin heat demand with ambient heat pump feasible?"}
    E -->|"yes"| G["Select heat pump heating mode"]
    E -->|"no"| H["Select cabin cooling or standby"]
    D --> I["Compute EXV opening and compressor speed setpoint"]
    G --> I
    F --> I
    H --> I
    I --> J{"Setpoint within superheat and pressure window?"}
    J -->|"no"| Z["FAIL_SAFE Clamp to bounded minimum and request SAFE check"]
    J -->|"yes"| K["Publish comp_speed_setpoint and exv_targets"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TSUP as "ECU-EN-TSUP"
    participant CLIM as "ECU-BD-CLIM-Z"
    participant E2E as "Mode E2E Check"
    participant PRIO as "Priority Resolver"
    participant EXV as "EXV And Speed Scheduler"
    participant COMP as "SWC-EN-HEAT-COMP"
    participant SF as "SWC-EN-HEAT-SAFE"
    TSUP->>E2E: "thermal_mode and derate_ceiling"
    CLIM->>E2E: "cabin_heat_request"
    E2E->>PRIO: "Validated demands"
    PRIO->>EXV: "Selected mode and priority"
    EXV->>COMP: "comp_speed_setpoint and exv_targets"
    Note over TSUP,E2E: "Fault injection: G3 supervision timeout"
    E2E->>EXV: "Local safe cooling fallback and speed cap"
    EXV->>SF: "Fallback mode event for Dem"
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Pressure Equalised" as ID
    state "COOLING Cabin Or Chiller" as COOL
    state "HEATING Heat Pump" as HEAT
    state "DEHUMIDIFY" as DEH
    state "BATTERY_PRIORITY" as BPR
    state "LOCAL_FALLBACK Safe Cooling" as FALL
    state "MODE_FAULT" as ERR
    [*] --> ID
    ID --> HEAT : "Heating mode and pressure nominal"
    ID --> COOL : "Cooling mode and pressure nominal"
    HEAT --> DEH : "Dehumidify request"
    DEH --> HEAT : "Dehumidify complete"
    HEAT --> BPR : "Battery fast charge priority"
    COOL --> BPR : "Battery cooling priority"
    BPR --> COOL : "Battery demand satisfied"
    HEAT --> FALL : "G3 supervision lost"
    COOL --> FALL : "G3 supervision lost"
    BPR --> FALL : "G3 supervision lost"
    FALL --> COOL : "G3 restored and resynchronised"
    ID --> ERR : "Sensor plausibility fault"
    HEAT --> ERR : "Superheat out of window"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `thermal_mode`, `derate_ceiling`, `cabin_heat_request`, `cell_t_max`, `coolant_flow` | enum / kW / bool / degC / L/min | E2E CRC + counter + SOME/IP freshness | `ECU-EN-TSUP`, `ECU-BD-CLIM-Z`, `ECU-EN-BTHERM`, `ECU-EN-COOLP` |
| Input | `discharge_p`, `evap_temp`, `superheat_k` | bar / degC / K | Range + dual-sense plausibility | Refrigerant sensors |
| Output | `comp_speed_setpoint`, `exv_opening`, `hp_mode`, `fallback_flag` | rpm / % / enum / bool | Bounded slew + range clamp | `SWC-EN-HEAT-COMP`, EXV drivers |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModeArbiterRunnable` | 100 ms *(illustrative)*, P2 | <= 300 us *(illustrative)* | Bounded priority table |
| `ExvScheduleRunnable` | 50–200 ms *(illustrative)*, P2 | <= 500 us *(illustrative)* | Fixed-point superheat control |

| Calibration item | Value | Status |
|---|---|---|
| `C_TSUP_SUPERVISION_TIMEOUT_MS` | 200 *(illustrative)* | `REQ-HEAT-PER-003` |
| `C_THERMAL_PRIORITY` | battery > HV electronics > cabin > solar *(assumption, mode-dependent)* | `G-D6-07`; pending OEM calibration |
| `C_EXV_SUPERHEAT_WINDOW_K` | *(illustrative, refrigerant dependent)* | OEM refrigerant calibration |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| G3 `ECU-EN-TSUP` supervision lost | SOME/IP timeout + E2E loss | Local bounded safe cooling mode | `U1011` Thermal arbiter lost *(illustrative)*; `0x19`, DID `0xF2A1` *(illustrative)* |
| Priority conflict unresolved | Conflicting mode flags | Default safe cooling + driver derate notice | `U1012` Thermal mode conflict *(illustrative)* |
| Superheat or EXV feedback implausible | Range + travel plausibility | Clamp EXV, request `SAFE` gate check | `U1013` EXV plausibility *(illustrative)*; `0x22` DID `0xF2A2` *(illustrative)* |
