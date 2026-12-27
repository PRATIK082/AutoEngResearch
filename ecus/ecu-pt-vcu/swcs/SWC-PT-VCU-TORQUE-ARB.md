# SWC-PT-VCU-TORQUE-ARB

**Parent ECU:** `ECU-PT-VCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-vcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md).

### 6.2 `SWC-PT-VCU-TORQUE-ARB` — Ordered Gate Chain and Fast/Slow Dispatch

**ASIL:** D *(illustrative)* · **Function:** apply ordered limit gates with ESC precedence and dispatch fast/slow torque commands within calibrated tolerance.

#### Block architecture

```mermaid
flowchart LR
    PED["Pedal demand Nm"] --> G1["Gate 1 pedal and READY HVIL"]
    BMS["BMS power limits"] --> G2["Gate 2 energy envelope"]
    ESC["ESC stability truncation"] --> G3["Gate 3 stability precedence"]
    THERM["Thermal and HPC policy"] --> G4["Gate 4 advisory derate"]
    G1 --> G2 --> G3 --> G4 --> SPLIT["Fast slow torque split"]
    SPLIT --> INV["Dual inverted torque enable"]
    INV --> OUT["CAN FD PT_VCU_TorqueCmd"]
    OUT --> TOL["Actual torque tolerance monitor"]
    TOL --> STO["Safe torque off on deviation"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["TorqueArb_Run 10 ms"] --> G1["Pedal plausible and READY and HVIL closed"]
    G1 -->|no| ZERO["Torque zero and propulsion unavailable"]
    G1 -->|yes| G2["BMS discharge and regen limits fresh"]
    G2 -->|no| ZERO
    G2 -->|yes| G3["ESC truncation fresh and applied with priority"]
    G3 -->|no| ZERO
    G3 -->|yes| G4["Thermal and local HPC policy valid"]
    G4 -->|no| FALL["Hold last valid local policy and cap torque"]
    G4 -->|yes| MIN["Take minimum of all limits"]
    MIN --> SPLIT["Dispatch fast and slow torque with tolerance band"]
    SPLIT --> TOL["Actual torque within tolerance"]
    TOL -->|no| ZERO
    TOL -->|yes| PUB["Publish E2E protected torque command"]
    FALL --> PUB
    ZERO --> DEM["Report Dem and freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PLAUS as "SWC PT VCU PEDAL PLAUS"
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant ARB as "SWC PT VCU TORQUE ARB"
    participant MCU as "ECU PT MCU"
    PLAUS->>ARB: "PedalDemand Nm and PedalPlausible"
    BMS->>ARB: "PT_BMS_PowerLimits E2E P4 and SecOC"
    ESC->>ARB: "CH_ESC_StabilityTorqueLimit E2E P4"
    ARB->>ARB: "Apply ordered gates with ESC precedence"
    alt Any critical gate fail
        ARB->>MCU: "PT_VCU_TorqueCmd zero E2E P4"
        ARB->>ESC: "PropulsionUnavailable for friction blend"
    else All gates pass
        ARB->>MCU: "Fast and slow torque requests with tolerance band E2E P4"
        MCU-->>ARB: "Actual torque and phase current plausibility"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> GATES : tick_10ms
    GATES --> DISPATCH : all_critical_gates_pass
    GATES --> ZERO : gate_or_e2e_fail
    GATES --> FALLBACK : hpc_policy_timeout
    DISPATCH --> MONITOR : command_published
    MONITOR --> IDLE : torque_within_tolerance
    MONITOR --> ZERO : tolerance_violation
    FALLBACK --> IDLE : local_policy_held
    ZERO --> IDLE : fault_cleared
```

| Aspect | Specification |
|---|---|
| Inputs | `PedalDemand_Nm`, `PT_BMS_PowerLimits`, `CH_ESC_StabilityTorqueLimit`, `TmsDerateAdvisory`, `PT.EnergyPolicy` cached |
| Outputs | `PT_VCU_TorqueCmd` fast/slow, `PropulsionUnavailable`, `torque_enable` / `torque_enable_inv` |
| Scheduling | 10 ms periodic *(illustrative)*, fast gate reaction 2 ms *(assumption)*; WCET 4 ms *(assumption)* |
| Calibration | `TorqueTolerance_Nm` / `TorqueTolerance_Pct` per SAE 2023-01-0548 derivation *(illustrative)*, `FastSlowSplit_Gradient_NmPerMs`, `HpcPolicy_Timeout_ms` *(illustrative 50 ms)* |
| Failure modes | Conflicting limit sources, stale ESC truncation, torque deviation, policy oscillation, actuator saturation |
| DTC / UDS | `P1A11` torque command timeout, `P1A12` torque tolerance violation, `U0100`, `U0293`; DID `0xF40D` active torque limits |
