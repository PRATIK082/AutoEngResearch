# ECU-PT-EAXLE Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-eaxle.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md).

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    VCU["ECU PT VCU axle torque request"] -->|"CAN FD E2E and SecOC"| EAX["ECU PT EAXLE supervised mode"]
    ESC["ECU CH ESC stability truncation"] -->|"EscTqCluPtMaxFast E2E"| EAX
    BMS["ECU PT BMS power limits"] -->|"CAN FD E2E"| EAX
    HPC["HPC CENTRAL advisory efficiency split"] -. "SOME/IP timed policy only" .-> EAX
    EAX -->|"Left channel torque E2E"| MCUL["ECU PT MCU left inverter"]
    EAX -->|"Right channel torque E2E"| MCUR["ECU PT MCU right inverter"]
    MCUL --> MOTL["Left motor and reducer"]
    MCUR --> MOTR["Right motor and reducer"]
    MOTL --> AXLE["Dual motor axle and wheels"]
    MOTR --> AXLE
    EAX --> DIFF["Differential lock or half shaft disconnect"]
    DIFF --> AXLE
    MCUL -->|"Actual torque DESAT thermal"| EAX
    MCUR -->|"Actual torque DESAT thermal"| EAX
    EAX -->|"PT EAXLE ActualTorque E2E"| VCU
    EAX -->|"Propulsion status"| ESC
```

**Diagram 2 — Supervised vs production fallback redundancy topology.**

```mermaid
flowchart LR
    subgraph SUP["Optional supervised mode"]
      COORD["ECU PT EAXLE coordinator"] --> L1["MCU left torque command"]
      COORD --> R1["MCU right torque command"]
      COORD --> PLAUS["Cross motor plausibility"]
    end
    subgraph FALL["Production fallback G 05"]
      VCUF["ECU PT VCU split"] --> L2["MCU left inverter"]
      VCUF --> R2["MCU right inverter"]
      L2 --> P2["Paired inverter fault coordination"]
      R2 --> P2
    end
    CFG["Signed variant mode at boot"] --> SUP
    CFG --> FALL
    ESCX["ESC truncation priority"] --> COORD
    ESCX --> VCUF
    L1 --> HW1["Gate driver DESAT and ASC local"]
    R1 --> HW2["Gate driver DESAT and ASC local"]
    L2 --> HW1
    R2 --> HW2
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "FALLBACK_DISABLED" as FALLBACK_DISABLED
  state "INIT" as INIT
  state "AXLE_IDLE" as AXLE_IDLE
  state "AXLE_SPLIT" as AXLE_SPLIT
  state "TORQUE_VECTORING" as TORQUE_VECTORING
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "ESC_YIELD" as ESC_YIELD
  state "SAFE_TORQUE_OFF" as SAFE_TORQUE_OFF
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> FALLBACK_DISABLED: "Signed config selects VCU dual MCU fallback"
  INIT --> AXLE_IDLE: "Supervised mode and boot self test passed"
  AXLE_IDLE --> AXLE_SPLIT: "Valid axle request ESC limit and BMS limits"
  AXLE_SPLIT --> TORQUE_VECTORING: "Asymmetric adhesion or vectoring demand"
  TORQUE_VECTORING --> AXLE_SPLIT: "Symmetric demand restored"
  AXLE_SPLIT --> THERMAL_DERATE: "Motor inverter or reducer cap reduced"
  TORQUE_VECTORING --> THERMAL_DERATE: "Thermal cap reduced"
  THERMAL_DERATE --> AXLE_SPLIT: "Thermal recovery"
  AXLE_SPLIT --> ESC_YIELD: "ESC intervention active"
  TORQUE_VECTORING --> ESC_YIELD: "ESC intervention active"
  ESC_YIELD --> AXLE_SPLIT: "ESC releases within limit"
  AXLE_SPLIT --> SAFE_TORQUE_OFF: "E2E divergence plausibility or inverter fault"
  TORQUE_VECTORING --> SAFE_TORQUE_OFF: "Cross motor divergence"
  THERMAL_DERATE --> SAFE_TORQUE_OFF: "Thermal trip"
  SAFE_TORQUE_OFF --> AXLE_IDLE: "Fault diagnosed and reset"
  AXLE_IDLE --> SERVICE: "Stationary HV de energised UDS session"
  SERVICE --> AXLE_IDLE: "Routines complete"
```

**Software partitioning and interfaces (`SWE2-EAXLE-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-EAXLE-SPLT` | `AxleSplit_SW` | ASIL-D CP safety partition | `PT_VCU_AxleReq`, `EscTqCluPtMaxFast`, `PT_BMS_PowerLimits`, `Split_L/Nm`, `PT_EAXLE_ActualTorque` | 2 ms runnable |
| `SWC-PT-EAXLE-DIFF` | `DiffLock_SW` | ASIL-B CP partition | `Locker_Cmd`, `Locker_Pos`, `Axle_Speed_rpm`, `Delta_Torque_Nm` | 10 ms runnable |
| `SWC-PT-EAXLE-PLAU` | `CrossMotorPlaus_SW` | ASIL-D CP safety partition | `PT_MCU_ActualTorque_L/R`, `Speed_L/R`, `Inverter_FaultWord_L/R`, `Safe_Torque_Off_Req` | 2 ms runnable |
| `SWC-PT-EAXLE-DERT` | `DerateSup_SW` | ASIL-B CP partition + QM advisory | `Motor_Temp_L/R`, `Inverter_Temp_L/R`, `HPC_Advisory_Split`, `Thermal_Cap_Nm` | 10 ms runnable |

---
