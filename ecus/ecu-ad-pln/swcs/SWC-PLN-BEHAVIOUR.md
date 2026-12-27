# SWC-PLN-BEHAVIOUR

**Parent ECU:** `ECU-AD-PLN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

### 6.1 `SWC-PLN-BEHAVIOUR` — Manoeuvre & Behaviour Arbiter

**Responsibility:** Evaluate `WorldModel`, pose/HD-map lane and speed attributes, `SpeedLimit` signs, ODD constraints and SOTIF trigger flags to select a bounded manoeuvre intent (lane centring, headway follow, stop, conservative hold or ODD-exit handover). ASIL-D *(illustrative)*; map decoding and QM cost heuristics isolated by FFI.

#### 6.1.1 Block Architecture

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-002`, `SWE2-PLN-001`.

```mermaid
flowchart LR
  WM["ECU-AD-SF WorldModel"] --> COR["CorridorAndOccupancyEvaluator"]
  MAP["ECU-AD-MAP pose and lane attributes"] --> COR
  TSR["ECU-AD-TSR speed limit"] --> LIM["SpeedAndODDConstraintBuilder"]
  DC["ECU-AD-DC ODD status"] --> LIM
  COR --> SEL["ManoeuvreSelector"]
  LIM --> SEL
  SOTIF["SOTIF trigger flags"] --> SEL
  SEL --> INT["ManoeuvreIntent and ConstraintVector"]
  SEL -->|"ODD exit"| MRM["MRM handover to ENVELOPE-TX"]
  SEL --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-PLN-SAF-001`, `REQ-PLN-SAF-002`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Periodic behaviour evaluation 20 ms assumption"] --> FRESH{"WorldModel pose ODD fresh"}
  FRESH -- "No" --> HOLD["Suppress intent and set planning degraded"]
  FRESH -- "Yes" --> ODD{"ODD constraints valid"}
  ODD -- "No" --> EXIT["Select ODD exit or MRM handover"]
  ODD -- "Yes" --> SOTIF{"SOTIF trigger conditions absent"}
  SOTIF -- "No" --> CONS["Select conservative hold or reduced speed"]
  SOTIF -- "Yes" --> COR{"Collision free corridor exists"}
  COR -- "No" --> STOP["Select controlled stop intent"]
  COR -- "Yes" --> SEL["Select lane centring or headway manoeuvre"]
  SEL --> OUT["Publish ManoeuvreIntent and ConstraintVector"]
  CONS --> OUT
  STOP --> OUT
  EXIT --> OUT
  HOLD --> DEM["Report U1A20 assumption stale input DTC"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-PLN-FUN-001`, `REQ-PLN-DIA-002`, `UTP-PLN-001`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant MAP as "ECU-AD-MAP"
  participant TSR as "ECU-AD-TSR"
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant DEM as "ECU-SY-DEM"
  SF->>BEH: "WorldModel tracks occupancy and SOTIF flags"
  MAP->>BEH: "Pose lane geometry and map tile version"
  TSR->>BEH: "SpeedLimit and map reconciliation result"
  BEH->>BEH: "Build corridor and ODD constraint vector"
  BEH->>TJ: "ManoeuvreIntent and ConstraintVector"
  Note over SF,DEM: "Fault injection: stale map tile and occlusion SOTIF trigger"
  MAP-->>BEH: "Map tile age beyond assumption"
  BEH->>DEM: "Report U1A49 assumption map stale DTC"
  BEH-->>TJ: "Conservative hold intent with reduced speed cap"
```

#### 6.1.4 Manoeuvre State Machine

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-002`.

```mermaid
stateDiagram-v2
  state "INIT waiting for fresh inputs" as INIT
  state "LANE_CENTRE nominal lane guidance" as LANE_CENTRE
  state "HEADWAY_FOLLOW adaptive speed control" as HEADWAY_FOLLOW
  state "CONSERVATIVE_HOLD reduced speed and margin" as CONSERVATIVE_HOLD
  state "CONTROLLED_STOP stop within corridor" as CONTROLLED_STOP
  state "ODD_EXIT transition demand handover" as ODD_EXIT
  state "INHIBITED planning suppressed" as INHIBITED
  [*] --> INIT
  INIT --> INHIBITED : "stale world model or invalid ODD"
  INIT --> LANE_CENTRE : "inputs fresh and ODD valid"
  LANE_CENTRE --> HEADWAY_FOLLOW : "lead object inside headway"
  HEADWAY_FOLLOW --> LANE_CENTRE : "corridor clear"
  LANE_CENTRE --> CONSERVATIVE_HOLD : "SOTIF trigger or map staleness"
  HEADWAY_FOLLOW --> CONTROLLED_STOP : "lead object stopped or corridor blocked"
  CONSERVATIVE_HOLD --> LANE_CENTRE : "trigger cleared"
  CONTROLLED_STOP --> ODD_EXIT : "L3 MRM required"
  ODD_EXIT --> INHIBITED : "stop and restart lock"
  INHIBITED --> INIT : "authenticated recovery and fresh inputs"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `WorldModel` DDS, `Pose`/`MapAttributes` DDS, `SpeedLimit` SOME/IP/DDS, `ODDStatus` from `ECU-AD-DC`, SOTIF trigger flags, signed ODD constraint set |
| Outputs | `ManoeuvreIntent`, `ConstraintVector` (speed/accel/lateral/corridor bounds), ODD-exit handover flag, Dem events |
| Units / byte order | m, m/s, m/s^2, deg, SI units; big-endian SOME/IP, little-endian DDS payload |
| Scheduling | 20 ms *(assumption)* cyclic runnable, WCET *(assumption: <=4 ms)*, ASIL-D partition isolated from QM map decoding |
| Calibration | Corridor margins, headway time gap, ODD constraint bounds and SOTIF conservative-hold thresholds signed in A/B parameter slots |
| Failure modes | Stale world model, map tile staleness, sign/map conflict, corridor misclassification, SOTIF false trigger, ODD status loss |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A49` stale map tile, `U1A4A` corridor conflict, `U1A4B` ODD constraint invalid; DID `0xF1E0` manoeuvre status via `0x22` |

---
