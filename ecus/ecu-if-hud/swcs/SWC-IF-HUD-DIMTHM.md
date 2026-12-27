# SWC-IF-HUD-DIMTHM

**Parent ECU:** `ECU-IF-HUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

### 5.5 SWC-IF-HUD-DIMTHM — Brightness / Dimming & Thermal Supervision

### 5.5.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  AMB["ambient_lux and cab_temp"] --> TARGET["Luminance target and night clamp"]
  PWR["power_mode and shed_level"] --> TARGET
  TARGET --> PI["Closed-loop dimming controller"]
  TEMP["led_temp and dmd_temp"] --> EST["Junction temperature estimator"]
  EST --> LADDER["Thermal derate ladder"]
  LADDER --> PI
  PI --> LIMIT["Dual-inverted safety enable"]
  LIMIT --> PWM["LED current and PWM driver"]
  PWM --> ENGINE["Light engine"]
  EST --> EFUSE["eFuse and hard shutoff"]
  EFUSE --> ENGINE
```

### 5.5.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  CYC["Dimming and thermal cycle"] --> SENS{"Ambient and temp sensors valid"}
  SENS -->|"no"| SAFE["Hold safe intermediate luminance"]
  SENS -->|"yes"| THR{"Junction above derate threshold"}
  THR -->|"yes"| DER["Step down LED current"]
  THR -->|"no"| AMB2{"Night glare clamp active"}
  AMB2 -->|"yes"| DIMN["Apply minimum night luminance"]
  AMB2 -->|"no"| TRK["Track ambient target"]
  DER --> HARD{"Junction above hard shutoff"}
  HARD -->|"yes"| OFF["Command optical shutoff and warn"]
  HARD -->|"no"| OUT["Apply dual-inverted enable"]
  DIMN --> OUT
  TRK --> OUT
```

### 5.5.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant RLS as ECU-BD-RLS
  participant CDC as ECU-IF-CDC
  participant DIM as SWC-IF-HUD-DIMTHM
  participant HW as LED driver and thermal sensor
  participant DEM as ECU-SY-DEM
  RLS->>DIM: ambient_lux
  CDC->>DIM: power_mode and shed_level
  HW->>DIM: led_temp and dmd_temp
  DIM->>DIM: estimate junction and compute target
  alt overtemperature
    DIM->>HW: derate current then hard shutoff
    DIM->>DEM: report thermal event with snapshot
  else normal
    DIM->>HW: dual-inverted luminance enable
  end
```

### 5.5.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Off and dark adapted" as OFF
  state "Normal dimming" as NORM
  state "Night clamp" as NIGHT
  state "Thermal derate" as DERATE
  state "Hard optical shutoff" as SHUT
  [*] --> OFF
  OFF --> NORM : KL30 and self-test ok
  NORM --> NIGHT : ambient below night threshold
  NIGHT --> NORM : ambient rises
  NORM --> DERATE : junction above derate threshold
  NIGHT --> DERATE : junction above derate threshold
  DERATE --> NORM : junction cooled with hysteresis
  DERATE --> SHUT : junction above hard shutoff
  SHUT --> OFF : safe-state latched
  SHUT --> DERATE : authenticated service clear and cool down
```

### 5.5.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ambient_lux` (lux), `cab_temp` (degC), `led_temp`, `dmd_temp` (degC), `lamp_current`, `power_mode`, `shed_level`, `veh_speed` (km/h) |
| Outputs | `luminance_cmd`, `led_current_limit`, `dual_inv_enable`, `thermal_derate_state`, `hud_fault`, Dem event requests |
| Scheduling | 20 ms cyclic control loop *(illustrative)*; independent 5 ms hardware thermal comparator in safety island *(illustrative)*; hard shutoff not dependent on software scheduler |
| Calibration | Ambient-to-luminance curve, night glare clamp floor, derate start/stop hysteresis, junction thermal-resistance coefficients, crank shed step *(all illustrative)*; validated with SAE J1757-2 luminance and contrast methods [R3] |
| Failure modes / DTC | Luminance out of range -> `B2423` *(illustrative)*; LED/light-engine overtemperature -> `B2424` *(illustrative)*; ambient sensor stuck/plausibility -> `B2427` *(illustrative)*; safe state = clamp luminance, derate or blank optical head and route warning to `ECU-IF-IC` + `ECU-IF-AUD` |

---
