# SWC-CH-CDC-VALVE

**Parent ECU:** `ECU-CH-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

### 5.2 `SWC-CH-CDC-VALVE` — Proportional Valve Current Drivers

**Architecture & responsibility.** `R_CurrentLoop` runs bounded PI current regulation per corner against current-sense feedback; `R_PwmDrive` generates high-frequency PWM with dual-inverted hardware enable; `R_CoilThermal` integrates coil temperature to limit continuous duty; `R_ValveMon` detects open circuit ( commanded current with near-zero feedback), short circuit (feedback saturation) and regulator saturation.

```mermaid
flowchart TD
  A["CH_CDC_Ref from SKY"] --> B["R_CurrentLoop bounded PI"]
  C["Valve current sense and coil temperature"] --> B
  C --> D["R_ValveMon open short and saturation"]
  C --> E["R_CoilThermal duty ceiling"]
  E --> B
  B --> F{"FFI enable gate active"}
  F -- "No" --> G["Passive current hardware path and zero PWM"]
  F -- "Yes" --> H["R_PwmDrive dual-inverted enable"]
  H --> I["Four proportional damping valves"]
  I --> J["CH_CDC_ValveCurrent_1..4 and Dem events"]
  D --> K["C1C00 valve fault to Dem and FFI"]
```

**State machine (valve driver modes).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PASSIVE_HOLD" as PASSIVE_HOLD
  state "REGULATING" as REGULATING
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "LAST_SAFE_HOLD" as LAST_SAFE_HOLD
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> PASSIVE_HOLD: Current sense and supply pass
  INIT --> LAST_SAFE_HOLD: Self test fail
  PASSIVE_HOLD --> REGULATING: FFI_OK and valid reference
  REGULATING --> THERMAL_DERATED: Coil or junction above 105 C assumption
  THERMAL_DERATED --> REGULATING: Temperature recovered
  REGULATING --> PASSIVE_HOLD: Demand passive and speed low
  REGULATING --> LAST_SAFE_HOLD: Valve open short or FFI loss
  THERMAL_DERATED --> LAST_SAFE_HOLD: Regulator saturation
  LAST_SAFE_HOLD --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Failure modes / DTC / UDS:** valve open/short or current deviation → `C1C00` *(illustrative)*, passive/last-safe hold, `0x19 0x02`; coil thermal derate → `C1C01` *(illustrative)*, `0x22` live DID; variant mismatch → `C1C03` *(illustrative)*.
