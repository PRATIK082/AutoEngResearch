# SWC-CH-RWS-CTRL

**Parent ECU:** `ECU-CH-RWS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

### 6.2 `SWC-CH-RWS-CTRL` — Position and Current Control

**Purpose:** track the clipped rear angle target with a fixed-point position/current PI law, protect motor and rack against end-stops and thermal overload, and execute neutral return on request from `SWC-CH-RWS-PLAUS`. **Implements**: `REQ-RWS-FUN-001`, `REQ-RWS-ENV-004`.

```mermaid
flowchart LR
  TGT["CH_RWS_AngleCmd deg"] --> ERR["Angle error and feedforward"]
  A1["Rear angle feedback 1 and 2"] --> SEL["Voted rear angle"]
  SEL --> ERR
  ERR --> PI["Position PI and current limit"]
  CUR["Phase current and end stop"] --> CLIP["Current and duty clip plus thermal derate"]
  PI --> CLIP
  CLIP --> RAW["Raw inverter duty to PLAUS gate"]
```

```mermaid
flowchart TD
  START["2 to 5 ms position control runnable"] --> INV{"Dual inverted drive enable from PLAUS"}
  INV -->|"NO"| SAFE["Fail safe: zero inverter duty and neutral return command"]
  INV -->|"YES"| FB{"Dual angle feedback valid"}
  FB -->|"NO"| SAFE
  FB -->|"YES"| END{"End stop and phase current within window"}
  END -->|"NO"| SAFE
  END -->|"YES"| THERM{"Thermal derate active"}
  THERM -->|"YES"| REDUCE["Reduce rate and current within neutral preserving budget"]
  THERM -->|"NO"| NORM["Publish nominal duty to PLAUS"]
  REDUCE --> NORM
  SAFE --> DIA["Dem C1B00 and yellow warning"]
  NORM --> ENDNODE["Publish duty and achieved angle"]
```

```mermaid
sequenceDiagram
  autonumber
  participant LIM as SWC CH RWS LIM
  participant CTRL as SWC CH RWS CTRL
  participant PLAUS as SWC CH RWS PLAUS
  participant INV as Rear PMSM inverter
  participant SENS as Dual rear angle sensors
  LIM->>CTRL: Clipped rear angle target deg
  SENS->>CTRL: Angle channel 1 and 2 with CRC
  CTRL->>CTRL: Voted angle position PI and feedforward
  CTRL->>PLAUS: Raw inverter duty request
  PLAUS->>INV: Guarded drive enable and duty
  INV-->>SENS: Rear rack moves
  SENS-->>CTRL: Achieved rear angle feedback
  Note over SENS,INV: Inject rear rack end stop stall
  SENS-->>CTRL: Angle does not follow target and current rises
  CTRL->>PLAUS: End stop stall and current limit request
  PLAUS->>INV: Clear enable words and command neutral return
  PLAUS->>DIA: Dem C1B00 freeze frame and warning
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_RWS_AngleCmd`, `CH_RWS_AngleAct_1/2`, `CH_RWS_PhaseCurrent`, `CH_RWS_Temp` | deg, deg, A, C | Internal ASIL-D VFB + ADC | 2–5 ms *(illustrative)* |
| Out | `CH_RWS_RawDuty`, `CH_RWS_AchievedAngle` | %, deg | Internal ASIL-D VFB -> `PLAUS` | 2–5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_RwsCtrl` 2–5 ms *(illustrative)*, WCET 1.4 ms *(illustrative)*; calibration: position PI gains, current ceiling, end-stop soft limit, neutral-return rate, thermal derate above 105 C *(illustrative)*.

**Failure modes and DTC / UDS** *(illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| End-stop stall | Angle error persistent and current above ceiling | Clear enable, neutral return | `C1B00` |
| Inverter over-current / thermal | Phase current or board temp above limit | Derate then neutral return | `C1B00` freeze frame |
| Angle feedback loss | Both channels invalid | Zero duty, neutral return | `C1B00`, `U0121` |
