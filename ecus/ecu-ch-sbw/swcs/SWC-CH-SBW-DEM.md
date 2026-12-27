# SWC-CH-SBW-DEM

**Parent ECU:** `ECU-CH-SBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

### 6.1 `SWC-CH-SBW-DEM` — Driver Demand and Force-Feedback Plausibility

**Purpose:** acquire dual steering-wheel angle and hand-torque sensor channels over redundant interfaces, plausibilise divergence, apply speed-dependent variable steering ratio and UN R79 §6.2.6 effort limits (15 daN intact / 30 daN failed for M1), and drive the force-feedback pod with a road-reaction and end-stop model that never masks a steering fault.

```mermaid
flowchart LR
  SA["Hand angle channel A"] --> PLAUS["Dual channel plausibility and debounce"]
  SB["Hand angle channel B"] --> PLAUS
  TA["Hand torque channel A"] --> PLAUS
  TB["Hand torque channel B"] --> PLAUS
  VSPD["Vehicle speed and IMU yaw"] --> RATIO["Speed dependent ratio and effort limit"]
  PLAUS --> RATIO
  RATIO --> SET["Road wheel angle set point and rate limit"]
  SET --> OUT["Port SBW_RoadAngleTarget"]
  FB["Road angle A and rack force"] --> FFB["Force feedback and end stop model"]
  RATIO --> FFB
  FFB --> POD["Steering wheel feedback pod torque"]
  PLAUS --> STATE["Port SBW_DemandState"]
```

```mermaid
flowchart TD
  ST["5 ms demand runnable"] --> DUAL{"Both hand channels plausible"}
  DUAL -->|"YES"| AVG["Conservative average angle and torque"]
  DUAL -->|"NO"| DIV{"Divergence over threshold and debounce"}
  DIV -->|"NO"| HOLD["Hold last valid demand during short debounce"]
  DIV -->|"YES"| SINGLE{"One channel valid"}
  SINGLE -->|"YES"| ONE["Single channel derated demand and yellow warning"]
  SINGLE -->|"NO"| FAIL["Demand invalid request MON degraded or safe state"]
  AVG --> LIM{"Within UN R79 effort and speed angle envelope"}
  LIM -->|"YES"| SET["Publish road angle target"]
  LIM -->|"NO"| CLAMP["Saturate to calibrated angle ceiling and warn"]
  HOLD --> SET
  ONE --> SET
  SET --> FFB["Compute feedback torque and end stop cues"]
  FAIL --> SAFE["Fail safe branch no new steering demand"]
```

```mermaid
sequenceDiagram
  autonumber
  participant POD as Feedback pod sensors
  participant DEM as SWC CH SBW DEM
  participant DIA as SWC CH SBW DIA
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  POD->>DEM: Dual angle and hand torque frames
  DEM->>DIA: Request E2E status and speed plausibility
  DIA-->>DEM: Valid E2E P05 and vehicle speed
  DEM->>DEM: Divergence debounce and variable ratio map
  DEM->>CTRL: SBW_RoadAngleTarget and rate limit
  DEM->>POD: Feedback torque with road reaction
  Note over POD,MON: Inject hand angle channel B stuck fault
  POD-->>DEM: Channel B frozen while channel A turns
  DEM->>DEM: Divergence exceeds 2 deg for 20 ms illustrative
  DEM->>DIA: Dem event dual sensor divergence
  DEM->>MON: Demand degraded single channel state
  MON->>CTRL: Allow bounded single source hold with warning
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> DUAL_OK: Dual zero learn and plausibility pass
  INIT --> DEMAND_FAIL: Dual invalid at startup
  DUAL_OK --> SINGLE_OK: One channel invalid after debounce
  SINGLE_OK --> DUAL_OK: Both channels recovered
  SINGLE_OK --> DEMAND_FAIL: Remaining channel invalid
  DUAL_OK --> CLAMPED: Target beyond speed or effort envelope
  CLAMPED --> DUAL_OK: Demand returns inside envelope
  DUAL_OK --> DEMAND_FAIL: Common cause sensor or E2E loss
  DEMAND_FAIL --> INIT: Authenticated repair and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_HandAngle_a/b`, `SBW_HandTorque_a/b` | deg, Nm | Independent E2E Data IDs, divergence > 2 deg / > 0.8 Nm for > 20 ms *(illustrative)* | 5 ms *(illustrative)* |
| In | `CH_ESC_RefSpeed`, `CH_IMU_YawRate` | m/s, deg/s | E2E P05 / P04 via `SWC-CH-SBW-DIA` | 5 ms *(illustrative)* |
| Out | `SBW_RoadAngleTarget`, `SBW_RateLimit` | deg, deg/s | Internal ASIL-D VFB -> `CTRL` | 5 ms *(illustrative)* |
| Out | `SBW_FeedbackTrq`, `SBW_DemandState` | Nm, bitfield | To feedback pod and `MON` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Demand` 5 ms *(illustrative)*, WCET 1.0 ms *(illustrative)*; calibration: variable-ratio curve vs speed, M1 15 daN / 30 daN effort ceilings sourced from UN R79 §6.2.6, divergence debounce 20 ms *(illustrative)*, feedback stiffness/damping and end-stop gradient *(illustrative)*; signed NvM storage with variant binding.

**Failure modes and DTC / UDS** *(hex codes illustrative pending OEM J2012 matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Hand angle or torque channel open/short | Dual divergence / sensor diagnostics | Single-channel derated demand, yellow warning | `C0460`, `C0461`, `0x19` freeze frame |
| Dual demand implausible or E2E loss | Both channels invalid / CRC counter fail | No new steering demand, request `MON` degraded or safe state | `U0100`, `U0121`, `C0462` *(illustrative)* |
| Feedback pod motor overcurrent | Current sense and thermal model | Reduce feedback torque, preserve road-wheel control | `C0470` *(illustrative)* |
| Steering effort beyond UN R79 envelope | Effort estimator vs 15/30 daN | Saturate assist/feedback and warn driver | `C0465` *(illustrative)*, lamp check |
