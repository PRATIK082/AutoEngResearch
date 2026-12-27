# SWC-PLN-TRAJ-OPT

**Parent ECU:** `ECU-AD-PLN`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

### 6.2 `SWC-PLN-TRAJ-OPT` — Bounded Trajectory Optimiser

**Responsibility:** Generate a kinematically and dynamically feasible trajectory from `ManoeuvreIntent` and `ConstraintVector` using a hard iteration/deadline cap, evaluate collision, comfort and ODD cost, and select a deterministic fallback trajectory when convergence fails. ASIL-D *(illustrative)* supervision around QM/NPU optimiser kernels behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-PLN-FUN-002`, `REQ-PLN-PRF-002`, `REQ-PLN-SAF-003`.

```mermaid
flowchart LR
  INT["ManoeuvreIntent and ConstraintVector"] --> INIT["FeasibilitySeedGenerator"]
  WM["WorldModel occupancy and tracks"] --> COST["CollisionAndComfortCost"]
  INIT --> LOOP["BoundedOptimiserLoop"]
  LOOP --> COST
  CAP["Hard iteration and deadline cap"] --> LOOP
  COST --> SEL["CandidateSelector"]
  FALL["DeterministicFallbackLibrary"] --> SEL
  SEL --> OUT["Trajectory with FeasibilityFlag"]
  SEL -->|"No feasible candidate"| FBACK["SelectFallbackOrAbort"]
  FBACK --> OUT
  FBACK --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-PLN-PRF-002`, `REQ-PLN-DIA-002`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Optimiser cycle start 20 ms assumption"] --> CAP{"Iteration and deadline budget available"}
  CAP -- "No" --> FALL["Load deterministic fallback trajectory"]
  CAP -- "Yes" --> STEP["Compute candidate and cost"]
  STEP --> FEAS{"Kinematic dynamic and collision feasible"}
  FEAS -- "No" --> CAP
  FEAS -- "Yes" --> BEST{"Cost better than current best"}
  BEST -- "Yes" --> SAVE["Store best candidate"]
  BEST -- "No" --> CAP
  SAVE --> CAP
  FALL --> VAL{"Fallback safely executable"}
  VAL -- "No" --> ABORT["Abort and request suppression"]
  VAL -- "Yes" --> OUT["Publish trajectory with FALLBACK flag"]
  ABORT --> DEM["Report U1A4C assumption optimiser timeout DTC"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-PLN-FUN-002`, `REQ-PLN-PRF-001`, `UTP-PLN-001`.

```mermaid
sequenceDiagram
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant FALL as "FallbackLibrary"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant DEM as "ECU-SY-DEM"
  BEH->>TJ: "ManoeuvreIntent and ConstraintVector"
  TJ->>TJ: "Seed bounded loop with hard iteration cap"
  TJ->>ENV: "Trajectory with FEASIBLE flag"
  Note over BEH,DEM: "Fault injection: deadline budget exhausted"
  BEH-->>TJ: "Dense occupancy and tight ODD constraints"
  TJ->>FALL: "Request deterministic fallback"
  FALL-->>TJ: "Controlled stop candidate"
  TJ->>DEM: "Report U1A4C assumption optimiser timeout DTC"
  TJ-->>ENV: "Trajectory with FALLBACK flag"
```

#### 6.2.4 Optimiser State Machine

Traces `REQ-PLN-PRF-002`, `REQ-PLN-SAF-003`.

```mermaid
stateDiagram-v2
  state "IDLE awaiting manoeuvre intent" as IDLE
  state "SEEDING generate feasible seed" as SEEDING
  state "OPTIMISING bounded iterations" as OPTIMISING
  state "CONVERGED feasible candidate chosen" as CONVERGED
  state "FALLBACK deterministic library selected" as FALLBACK
  state "ABORT suppression requested" as ABORT
  [*] --> IDLE
  IDLE --> SEEDING : "intent and constraints received"
  SEEDING --> OPTIMISING : "seed valid"
  SEEDING --> FALLBACK : "no valid seed"
  OPTIMISING --> CONVERGED : "feasible candidate within budget"
  OPTIMISING --> FALLBACK : "iteration or deadline cap reached"
  CONVERGED --> IDLE : "next planning cycle"
  FALLBACK --> IDLE : "fallback validated"
  FALLBACK --> ABORT : "fallback infeasible"
  ABORT --> IDLE : "suppression acknowledged"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ManoeuvreIntent`, `ConstraintVector`, `WorldModel` occupancy/tracks, hard iteration and deadline cap, deterministic fallback library |
| Outputs | `Trajectory` with feasibility/fallback flag, cost telemetry, Dem events |
| Units / byte order | Path points in m, speed m/s, accel m/s^2, jerk m/s^3, time s; SI units, little-endian DDS payload |
| Scheduling | 20 ms *(assumption)* cycle, WCET *(assumption: <=10 ms hard cap)*, ASIL-D deadline monitor independent of optimiser iteration count |
| Calibration | Cost weights, horizon, discretisation, iteration cap, fallback stop profile, comfort bounds signed in A/B parameter slots; supplier optimiser SEooC assumptions documented |
| Failure modes | Optimiser timeout, numerical divergence, infeasible constraints, cost-weight tampering, fallback corridor blocked, deadline overrun |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A4C` optimiser timeout, `U1A4D` infeasible constraints, `U1A4E` fallback rejected; routine `0x31` signed cost-weight verify |

---
