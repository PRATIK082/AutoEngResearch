# SWC-CH-RWS-LIM

**Parent ECU:** `ECU-CH-RWS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

### 6.1 `SWC-CH-RWS-LIM` — Speed- and FTT-Derived Angle Limiter

**Purpose:** compute the allowed rear steering angle and rate as a function of vehicle speed, lateral-acceleration safety metric and the **113 ms** combined ASIL-D FTT budget; optionally expand limits during detected evasive steering with bounded decay. **Implements**: `REQ-RWS-FUN-002`, `REQ-RWS-PERF-001`.

```mermaid
flowchart LR
  V["Vehicle speed km h"] --> TABLE["Speed dependent angle limit curve"]
  METRIC["Lateral accel safety metric 0.13 g and characteristic velocity 130 km h"] --> TABLE
  FTT["13 ms actuator FTT plus 100 ms ESP FTT"] --> BOUND["113 ms combined reaction bound"]
  TABLE --> BOUND
  SASR["Steering wheel rate"] --> EVASIVE{"Evasive manoeuvre detected"}
  EVASIVE -->|"YES"| EXPAND["Bounded limit expansion and decay"]
  EVASIVE -->|"NO"| CLIP["Clip VDC request to limit"]
  BOUND --> CLIP
  EXPAND --> CLIP
  CLIP --> OUT["Port CH_RWS_AngleCmd and CH_RWS_AngleLimit"]
```

```mermaid
flowchart TD
  START["5 ms angle limit runnable"] --> E2E{"Speed and VDC E2E valid"}
  E2E -->|"NO"| SAFE["Fail safe: angle limit zero, neutral target, Dem U0121"]
  E2E -->|"YES"| FTTCHK{"FTT derived envelope valid for current speed"}
  FTTCHK -->|"NO"| SAFE
  FTTCHK -->|"YES"| RATE{"Requested angle rate within limit"}
  RATE -->|"NO"| CLIPR["Slew clip request to max rate"]
  RATE -->|"YES"| ANG{"Requested angle within limit"}
  CLIPR --> ANG
  ANG -->|"NO"| CLIPA["Clip angle to speed limit"]
  ANG -->|"YES"| OK["Publish clipped target"]
  CLIPA --> OK
  SAFE --> OUT["Neutral target to CTRL and warning to DIA"]
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant VDC as ECU CH VDC and ESP
  participant DIA as SWC CH RWS DIA
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  VDC->>DIA: Rear angle request E2E P04 and SecOC
  DIA->>LIM: Validated request plus vehicle speed
  LIM->>LIM: Compute speed dependent limit under 113 ms budget
  LIM->>CTRL: Clipped rear angle target and rate limit
  PLAUS-->>CTRL: Dual angle and yaw plausibility OK
  Note over VDC,PLAUS: Inject stale VDC request exceeding 100 ms ESP FTT
  DIA-->>LIM: E2E timeout and SecOC freshness fail
  LIM->>CTRL: Angle limit zero and neutral target
  LIM->>DIA: Dem U0121 and UN R79 control cut off warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_VDC_RWS_AngleReq`, `CH_VDC_RWS_Limit`, `CH_VehSpeed` | deg, deg, km/h | E2E P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `CH_SAS_AngleRate`, `CH_IMU_Ay` | deg/s, m/s² | E2E P05 / P04 | 5–10 ms *(illustrative)* |
| Out | `CH_RWS_AngleCmd`, `CH_RWS_AngleLimit`, `CH_RWS_RateLimit` | deg, deg, deg/s | Internal ASIL-D VFB -> `CTRL` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsLim` 5 ms *(illustrative)*, WCET 0.7 ms *(illustrative)*; calibration: characteristic velocity 130 km/h and lateral-accel metric 0.13 g *(patent example)*, yaw-rate bounds < 5 deg/s below 50 km/h and < 3 deg/s above 50 km/h *(assumption)*, evasive steering rate threshold 90 deg/s *(patent study)*, decay constant *(illustrative)*; signed NvM.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| VDC request out of envelope | `|req| > limit` after clip or invalid limit curve | Clip to limit, report diagnostic event | `C1B00` |
| Stale / forged VDC request | E2E timeout or SecOC MAC fail | Angle limit zero, neutral target | `U0121`, `U0293` |
| Evasive expansion not decaying | Decay timer overflow | Revert to base limit curve | `C1B00` freeze frame |
