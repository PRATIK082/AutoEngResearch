# SWC-IF-NAV-ROUTE

**Parent ECU:** `ECU-IF-NAV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

### 5.2 `SWC-IF-NAV-ROUTE` — Route Planner and ISO 15005 Cue Manager

**Block architecture (Diagram D4).** Traces `REQ-IF-NAV-F01`, `REQ-IF-NAV-F02`, `REQ-IF-NAV-P01`, `REQ-IF-NAV-S03`. `R_MapMatch` consumes the fused pose, `R_RoutePlan` computes the cost-optimal path under range and dimension constraints, and `R_TurnCue` enforces ISO 15005 timing/priority and ISO 15008 legibility metadata for the rendering clients [R7][R8].

```mermaid
flowchart LR
  POSE["SWC-IF-NAV-DEADRECK fused pose"] --> MM["R_MapMatch confidence gate"]
  META["SWC-IF-NAV-MAP tiles and stale flag"] --> RP["R_RoutePlan EV and dimension costs"]
  MM --> RP
  RP --> TC["R_TurnCue ISO 15005 and ISO 15008 policy"]
  TC --> VISS["SWC-IF-NAV-VISS publication"]
  TC --> DEM["ECU-SY-DEM diagnostics"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-NAV-02`, `UC-IF-NAV-04`, ISO 15005 [R7] and NHTSA glance limits [R18].

```mermaid
flowchart TD
  CUE["Turn cue ready"] --> CONF{"Pose confidence above minimum assumption"}
  CONF -- "No" --> HOLD["Suppress cue and request dead-reckoning recovery"]
  CONF -- "Yes" --> STALE{"is_stale flag set"}
  STALE -- "Yes" --> DEG["Emit verify-signage cue with staleness age"]
  STALE -- "No" --> MOT{"Vehicle in motion indicative"}
  MOT -- "Yes" --> GLANCE{"Single glance and cumulative budget OK"}
  GLANCE -- "No" --> SIMPLE["Simplify dialogue and defer non-safety detail"]
  GLANCE -- "Yes" --> LEG["ISO 15008 contrast font and stability check"]
  LEG -- "No" --> SAFETHEME["Request safe theme fallback and log B2573"]
  LEG -- "Yes" --> PUB["Publish E2E-protected cue status"]
  HOLD --> FB["Fail-safe hold last valid cue or safe default"]
  DEG --> PUB
  SIMPLE --> PUB
  SAFETHEME --> PUB
```

**Sequence diagram (Diagram D6).** Cue pre-emption by an ASIL-B take-over surface (traces `REQ-IF-NAV-P01`, `REQ-IF-NAV-S03`).

```mermaid
sequenceDiagram
  participant TEL as "ECU-IF-TEL GNSS"
  participant DR as "SWC-IF-NAV-DEADRECK"
  participant RT as "SWC-IF-NAV-ROUTE"
  participant VISS as "SWC-IF-NAV-VISS"
  participant ICU as "ECU-IF-ICU"
  participant IC as "ECU-IF-IC safety island"
  TEL->>DR: gnss_pos and quality indicator
  DR->>RT: Fused pose with confidence
  RT->>RT: R_MapMatch and R_RoutePlan within 100 ms illustrative
  RT->>VISS: turn_cue and route_eta with E2E metadata
  VISS->>ICU: Publish via authorised VSS VISS path
  IC->>ICU: ASIL-B take-over cue pre-empts QM navigation surface
  Note over RT,IC: "QM turn cue never pre-empts an ASIL-B tell-tale"
  RT->>RT: Defer non-safety cue and await warning clear
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_FusedPose` | In | `pos_lat`, `pos_lon`, `heading`, `confidence` | deg, deg, deg, percent | 20 ms | CRC + counter |
| `CH_MapMeta` | In | `is_stale`, `map_age_days`, tiles | Bool, days, blob | 100 ms | Hash + counter |
| `CH_VehState` | In | `veh_speed`, `gear_state`, `power_mode` via VSS/VISS | km/h, enum, enum | 20 ms | E2E + authorisation |
| `CH_TurnCue` | Out | `turn_cue`, `route_eta`, `cue_confidence` | Enum, s, percent | Event | E2E CRC/counter/deadline |
| `CH_CueStatus` | Out | `cue_status` to `ECU-IF-IC` consumer | Enum | 50 ms | E2E-protected CAN FD gateway |

**Scheduling and calibration.** 100 ms cyclic *(illustrative)*, ≤ 8 ms WCET *(illustrative)*; cue event priority above route recomputation. Calibration: turn-cue lead distance 150 m *(assumption)*, confidence floor 70 % *(assumption)*, glance envelope <= 2 s / <= 12 s *(NHTSA guideline [R18])*, cue-latency budget 100 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Map mismatch or wrong-turn cue | Confidence threshold and plausibility | Suppress cue; fall back to signage advisory | `B1342` | `0x19` snapshot; `0x31` route-consistency routine |
| Route planner timeout / CPU starvation | Watchdog and supervisor budget | Hold last valid route; request throttle | `U3000`, `B1342` | `0x22` DID `F195`; `0x85` denied for cue-status faults |
| Legibility policy regression | `R_TurnCue` theme self-check | Request ISO 15008 safe theme fallback | `B2573` | `0x2E` theme coding under `0x29` auth |
