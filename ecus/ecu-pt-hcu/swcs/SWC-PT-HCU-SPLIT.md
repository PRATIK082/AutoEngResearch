# SWC-PT-HCU-SPLIT

**Parent ECU:** `ECU-PT-HCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

### 6.1 `SWC-PT-HCU-SPLIT` — `TorqueSplit_SW` — Combustion/Electric Torque Allocation

**ASIL:** D *(illustrative)* · **Responsibility:** allocate driver-allowed torque between engine, ISG and traction drive within VCU cap, BMS power limits and ESC truncation; output E2E-protected `PT_HCU_SplitReq`. · **Partition:** ASIL-D 10 ms *(illustrative)* task.

#### Block architecture

```mermaid
flowchart LR
    subgraph IN["Inputs"]
        PEDAL["Driver and VCU demand"]
        ENVELOPE["BMS and thermal limits"]
        STATE["Hybrid mode and SOC"]
    end
    subgraph OPT["Split allocation"]
        CAP["Minimum limit cap"]
        EFF["Efficiency and catalyst map"]
        ALLOC["Engine ISG MCU split"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E Profile 4 protect"]
        MON["Total torque estimate"]
    end
    PEDAL --> CAP
    ENVELOPE --> CAP
    STATE --> EFF --> ALLOC
    CAP --> ALLOC --> E2E
    ALLOC --> MON
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["SplitCalc_Run 10 ms"] --> E2E["VCU BMS ESC and mode E2E valid"]
    E2E -->|no| SAFE["Zero engine ISG and MCU split requests"]
    E2E -->|yes| CAP["Compute minimum of VCU BMS ESC and thermal caps"]
    CAP --> SOC["SOC and 12 V envelope permits electric assist"]
    SOC -->|no| ENG["Assign demand to engine within cap"]
    SOC -->|yes| OPT["Optimise split over efficiency and catalyst map"]
    ENG --> SUM["Check sum of setpoints equals capped demand"]
    OPT --> SUM
    SUM -->|mismatch| SAFE
    SUM -->|match| PUB["Publish E2E protected PT_HCU_SplitReq"]
    SAFE --> DEM["Report P1A41 and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant VCU as "ECU PT VCU"
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant SPLIT as "TorqueSplit_SW"
    participant ACT as "ECM ISG and MCU"
    VCU->>SPLIT: "Vehicle torque demand with E2E"
    BMS->>SPLIT: "Discharge and charge kW limits SOC"
    ESC->>SPLIT: "Stability torque truncation"
    alt any E2E or envelope invalid
        SPLIT->>ACT: "Zero split requests"
        SPLIT->>DEM: "P1A41 torque split divergence"
    else valid envelope
        SPLIT->>ACT: "E2E protected engine ISG and motor setpoints"
        ACT-->>SPLIT: "Actual torque and speed feedback"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> EV_ASSIST : soc_above_threshold_and_cold_catalyst
    EV_ASSIST --> BLEND : catalyst_warm_and_demand_high
    BLEND --> EV_ASSIST : soc_low_or_efficiency_optimum
    BLEND --> ENGINE_ONLY : electric_derate_or_fault
    EV_ASSIST --> SAFE : bms_or_vcu_e2e_fault
    BLEND --> SAFE : split_sum_mismatch
    ENGINE_ONLY --> SAFE : total_torque_divergence
    SAFE --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_VCU_TorqueCmd`, `PT_BMS_PowerLimits`, `CH_ESC_StabilityTorqueLimit`, SOC, catalyst temperature, hybrid mode, thermal derate flags |
| Outputs | `PT_HCU_SplitReq` (engine/ISG/MCU Nm), mode request, total expected torque for `TorqueMonitor_SW` |
| Scheduling | 10 ms *(illustrative)* ASIL-D cyclic; WCET 2 ms *(assumption)*; WdgM alive supervision 10 ms *(illustrative)* |
| Calibration | SOC assist/charge thresholds, catalyst light-off boost strategy, efficiency map weights, electric derate curves — all *(illustrative)* |
| Failure modes | Stale BMS limits, conflicting VCU/HPC policy, SOC estimator bias, split-sum rounding error, motor thermal derate mismatch |
| DTC / UDS | `P1A41` Torque split divergence *(illustrative)*, `P0A93` thermal performance, `U0100`, `U0293`; DID `0xF40D` |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-001`, `REQ-PT-HCU-SAF-001`. **Status**: Approved *(pending calibration sign-off)*.
