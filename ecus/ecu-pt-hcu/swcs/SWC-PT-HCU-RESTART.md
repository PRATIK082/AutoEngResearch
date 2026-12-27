# SWC-PT-HCU-RESTART

**Parent ECU:** `ECU-PT-HCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

### 6.2 `SWC-PT-HCU-RESTART` — `RestartState_SW` — Engine Start/Stop and E-Start Interlock

**ASIL:** D *(illustrative)* · **Responsibility:** sequence automatic stop and electric/crank restart with neutral/clutch, SOC, 12 V and speed interlocks and bounded crank abort. · **Partition:** ASIL-D 10 ms *(illustrative)* state machine.

#### Block architecture

```mermaid
flowchart LR
    subgraph COND["Interlocks"]
        GEAR["Neutral and clutch state"]
        GUARD["SOC and 12 V crank guard"]
        SPEED["Vehicle speed gate"]
    end
    subgraph SEQ["Restart sequencer"]
        STOPREQ["Stop request"]
        CRANK["ISG or starter crank"]
        FIRE["Fuel and ignition enable"]
        ABORT["Crank timeout abort"]
    end
    subgraph OUT["Outputs"]
        INH["Restart inhibit word"]
        DEM["Dem restart events"]
    end
    GEAR --> CRANK
    GUARD --> CRANK
    SPEED --> CRANK
    STOPREQ --> CRANK --> FIRE --> INH
    CRANK --> ABORT --> INH
    ABORT --> DEM
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    REQ["Restart or stop request"] --> VAL["Gear neutral clutch and speed E2E valid"]
    VAL -->|no| SAFE["Inhibit restart and hold fuel cut"]
    VAL -->|yes| GUARD["SOC and 12 V above crank guard"]
    GUARD -->|no| SAFE
    GUARD -->|yes| CRANK["Command ISG or starter crank with timeout"]
    CRANK --> FIRE["Engine speed above fire threshold"]
    FIRE -->|no| TIMEOUT["Crank timeout"]
    TIMEOUT --> SAFE
    FIRE -->|yes| RUN["Enable fuel ignition and blend torque"]
    RUN --> MON["Track engine speed stabilization"]
    MON -->|stall| SAFE
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant DRV as "Driver and stop start demand"
    participant REST as "RestartState_SW"
    participant TCM as "ECU PT TCM or PCM"
    participant BMS as "ECU PT BMS"
    participant ISG as "ECU PT ISG"
    participant ECM as "ECU PT ECM or PCM"
    DRV->>REST: "Restart demand"
    REST->>TCM: "Neutral or clutch disengaged status"
    REST->>BMS: "SOC and discharge limit"
    alt interlock failed or crank timeout
        REST->>ISG: "Crank torque zero"
        REST->>ECM: "Fuel cut and engine stop"
    else interlocks valid
        REST->>ISG: "E start crank torque request"
        ISG-->>REST: "Engine speed feedback"
        REST->>ECM: "Fuel and ignition enable"
        ECM-->>REST: "Indicated torque confirmed"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> ENGINE_RUNNING
    ENGINE_RUNNING --> STOPPED : stop_conditions_met
    STOPPED --> INTERLOCK_CHECK : restart_demand
    INTERLOCK_CHECK --> ABORTED : neutral_or_soc_or_12v_fail
    INTERLOCK_CHECK --> CRANKING : interlocks_ok
    CRANKING --> ABORTED : crank_timeout
    CRANKING --> FIRING : speed_above_fire_threshold
    FIRING --> ENGINE_RUNNING : indicated_torque_plausible
    FIRING --> ABORTED : stall_detected
    ABORTED --> STOPPED : abort_latched
```

| Aspect | Specification |
|---|---|
| Inputs | Stop/restart demand, neutral/clutch state, vehicle speed, SOC, 12 V supply voltage, engine speed, `ECU-PT-SSS` authority flag |
| Outputs | ISG/starter crank request, fuel/ignition enable, `RestartInhibit_Word`, `P1A42` Dem events |
| Scheduling | 10 ms *(illustrative)* ASIL-D state machine; abort within 100 ms *(illustrative)*; WCET 1 ms *(assumption)* |
| Calibration | Stop speed/accessory thresholds, crank guard SOC and 12 V floor, crank timeout, fire threshold, post-start stabilization timer — all *(illustrative)* |
| Failure modes | Crank stall, starter relay welded, SOC underestimate, neutral switch stuck, correlated 12 V dip, SSS/HCU command collision |
| DTC / UDS | `P1A42` Hybrid restart abort *(illustrative)*, `P0A93` thermal derate, `U0100`, `U0293`; RID `0x0306` e-start test in `SERVICE` only |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-002`, `REQ-PT-HCU-SAF-002`. **Status**: Approved *(pending calibration sign-off)*.
