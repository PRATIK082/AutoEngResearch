# SWC-PT-HCU-ARB

**Parent ECU:** `ECU-PT-HCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-hcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md).

### 6.4 `SWC-PT-HCU-ARB` — `EnergyArb_SW` — Regen, Thermal and Advisory Policy Arbitration

**ASIL:** B with ASIL-D regen-cap forwarding to `TorqueSplit_SW` *(illustrative decomposition)* · **Responsibility:** allocate regen within BMS charge/ESC limits, arbitrate thermal derate from `ECU-PT-TMS`/`HPC-CENTRAL` advisory, and provide last-valid-policy fallback. · **Partition:** ASIL-B/QM partition with MPU separation from ASIL-D core.

#### Block architecture

```mermaid
flowchart LR
    subgraph SRC["Policy sources"]
        BMS["BMS charge limit"]
        ESC["ESC stability margin"]
        TMS["Thermal derate"]
        HPC["HPC SOME/IP policy"]
    end
    subgraph ARB["Arbitration"]
        FRESH["Advisory freshness check"]
        FALL["Last valid local policy"]
        REGEN["Regen cap solver"]
    end
    subgraph OUT["Outputs"]
        E2E["E2E protected regen cap"]
        BLEND["Friction blend demand to D2"]
    end
    BMS --> REGEN
    ESC --> REGEN
    TMS --> REGEN
    HPC --> FRESH --> REGEN
    FRESH -->|timeout| FALL --> REGEN
    REGEN --> E2E
    REGEN --> BLEND
```

#### Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
    TICK["RegenAlloc_Run 10 ms"] --> FRESH["BMS and ESC inputs E2E valid"]
    FRESH -->|no| SAFE["Regen cap zero and friction only"]
    FRESH -->|yes| HPCCHK["HPC advisory policy fresh"]
    HPCCHK -->|no| FALLBACK["Hold last valid local policy and emit advisory timeout DTC"]
    HPCCHK -->|yes| USEPOL["Apply admissible advisory weight"]
    FALLBACK --> CAP["Cap regen by BMS charge and ESC stability"]
    USEPOL --> CAP
    CAP --> THERM["Thermal derate active"]
    THERM -->|yes| REDUCE["Reduce regen and request friction blend"]
    THERM -->|no| PUB["Publish regen cap and friction blend demand"]
    SAFE --> DEM["Log U0100 or U0293"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant BMS as "ECU PT BMS"
    participant ESC as "ECU CH ESC"
    participant HPC as "HPC CENTRAL"
    participant ARB as "EnergyArb_SW"
    participant SPLIT as "TorqueSplit_SW"
    BMS->>ARB: "Charge power limit and SOC with E2E"
    ESC->>ARB: "Stability margin with E2E"
    HPC->>ARB: "PT.EnergyPolicy SOME/IP advisory"
    alt BMS or ESC stale
        ARB->>SPLIT: "Regen cap zero friction only"
    else advisory timeout
        ARB->>ARB: "Hold last valid local policy"
        ARB->>SPLIT: "Bounded regen cap"
    else all fresh
        ARB->>SPLIT: "Regen cap and friction blend demand"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> ADVISORY_FALLBACK : hpc_policy_timeout
    ADVISORY_FALLBACK --> NORMAL : hpc_policy_resumed
    NORMAL --> THERMAL_DERATE : battery_or_motor_thermal_cap
    THERMAL_DERATE --> NORMAL : thermal_recovered
    NORMAL --> REGEN_INHIBIT : bms_charge_limit_zero_or_esc_intervention
    THERMAL_DERATE --> REGEN_INHIBIT : charge_limit_zero
    REGEN_INHIBIT --> NORMAL : conditions_recovered
```

| Aspect | Specification |
|---|---|
| Inputs | `PT_BMS_PowerLimits`, ESC stability margin, `ECU-PT-TMS` thermal setpoints, HPC `PT.EnergyPolicy`, vehicle speed |
| Outputs | Regen torque cap to `TorqueSplit_SW`, friction-blend demand to D2, advisory timeout Dem events |
| Scheduling | 10 ms *(illustrative)* ASIL-B/QM cyclic; advisory freshness timer 50 ms *(illustrative)*; WCET 1.5 ms *(assumption)* |
| Calibration | Regen low-speed taper, low-temperature charge derate, advisory fallback aging time, friction-blend ramp — all *(illustrative)* |
| Failure modes | HPC outage, BMS charge limit staleness, ESC low-adhesion intervention, coolant overtemperature, policy oscillation |
| DTC / UDS | `U0100`, `U0293`, `P0A93` thermal performance, `B1A02` advisory policy timeout *(illustrative)*; DID `0xF40D` |

**Implements:** `SWE1-HCU-001`, `REQ-PT-HCU-FUN-004`, `REQ-PT-HCU-IF-004`. **Status**: Approved *(pending calibration sign-off)*.
