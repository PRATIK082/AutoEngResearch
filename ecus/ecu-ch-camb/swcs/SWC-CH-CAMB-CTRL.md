# SWC-CH-CAMB-CTRL

**Parent ECU:** `ECU-CH-CAMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

### 5.2 `SWC-CH-CAMB-CTRL` — Actuator Closed Loop

**Architecture & responsibility.** `R_AngleLoop` executes a bounded PI position loop on dual angle sensors with `R_CurrentLimit` motor-current protection and `R_ThermalDerate` junction-temperature ceiling; `R_EndStop` compares position progression against commanded motion to detect mechanical end-stop stall without relying solely on current threshold.

```mermaid
flowchart TD
  A["CH_CAMB_Ref from KIN"] --> B["R_AngleLoop bounded PI"]
  C["Dual angle sensors and motor current"] --> B
  C --> D["R_EndStop stall detection"]
  C --> E["R_ThermalDerate ceiling"]
  E --> B
  B --> F{"GUARD enable gate active"}
  F -- "No" --> G["Zero PWM and mechanical neutral return"]
  F -- "Yes" --> H["48 V H-bridge or LIN actuator command"]
  H --> I["Left and right camber toe actuators"]
  I --> J["CH_CAMB_ActDeg_1 and 2 plus current"]
  D --> K["C1B00 stall event to Dem and GUARD"]
```

**State machine (actuator control modes).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "NEUTRAL_HOLD" as NEUTRAL_HOLD
  state "TRACKING" as TRACKING
  state "RATE_DERATED" as RATE_DERATED
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "NEUTRAL_FAILSAFE" as NEUTRAL_FAILSAFE
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> NEUTRAL_HOLD: Dual angle sensors and supply pass
  INIT --> NEUTRAL_FAILSAFE: Self test fail
  NEUTRAL_HOLD --> TRACKING: GUARD enable and valid reference
  TRACKING --> RATE_DERATED: Rate or current ceiling active
  TRACKING --> THERMAL_DERATED: Junction above 105 C assumption
  RATE_DERATED --> TRACKING: Ceiling cleared
  THERMAL_DERATED --> TRACKING: Temperature recovered
  TRACKING --> NEUTRAL_HOLD: Target neutral and speed low
  TRACKING --> NEUTRAL_FAILSAFE: Stall divergence or supply loss
  RATE_DERATED --> NEUTRAL_FAILSAFE: Stall confirmed
  THERMAL_DERATED --> NEUTRAL_FAILSAFE: Overcurrent
  NEUTRAL_FAILSAFE --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Failure modes / DTC / UDS:** end-stop stall or position deviation → `C1B00` *(illustrative)*, neutral return, `0x19 0x02`; thermal derate → `C1B01` *(illustrative)*, DID live data; 48 V undervoltage / 12 V logic loss → neutral hold and `U0121` where communication lost.
