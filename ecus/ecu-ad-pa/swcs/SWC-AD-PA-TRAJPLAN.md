# SWC-AD-PA-TRAJPLAN

**Parent ECU:** `ECU-AD-PA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

### 6.2 `SWC-AD-PA-TRAJPLAN` — Low-Speed Trajectory Generation

**Responsibility:** compute a bounded, jerk-limited low-speed parking trajectory from slot geometry, pose and obstacle constraints, with a digest for supervisor checking. Traces `REQ-PA-FUN-002`, `REQ-PA-PRF-004`, `REQ-PA-SAF-002`, `UTP-PA-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ParkingSlot` | in | `SWC-AD-PA-SLOTDET` | 20 ms *(illustrative)* | Geometry, confidence |
| `Pose` / `WorldModel` | in | `ECU-AD-MAP`, `ECU-AD-SF` | 20 ms *(illustrative)* | m, rad; DDS QoS deadline, E2E Profile 5 |
| `TrajectoryCal` | in | `SWC-AD-PA-STOPGATE` | boot + on calibration | Signed curvature, speed and swept-path margin table |
| `ParkingTrajectory` | out | `SWC-AD-PA-SAFETYCORRIDOR` | 20 ms *(illustrative)* | Waypoints, curvature, v_max, digest |

Diagram D11 — `TRAJPLAN` block architecture:

```mermaid
flowchart LR
  SLOT["ParkingSlot and Pose"] --> INIT["Candidate path generation"]
  INIT --> OPT["Curvature and clearance optimisation"]
  CAL["Signed speed and margin table"] --> OPT
  OPT --> BOUND["Speed jerk and curvature clamp"]
  BOUND --> DIG["Trajectory digest"]
  DIG --> OUT["ParkingTrajectory publisher"]
```

Diagram D12 — `TRAJPLAN` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate slot, pose and WorldModel"] --> B{"Pose E2E and localisation confidence OK?"}
  B -->|"no"| Z["Suppress trajectory and report U1A73"]
  B -->|"yes"| C{"Feasible collision-free path exists?"}
  C -->|"no"| Z
  C -->|"yes"| D["Compute curvature-bounded path with static iteration cap"]
  D --> E{"v_max and swept-path margin within calibration?"}
  E -->|"no"| F["Reduce speed and widen margin or abort"]
  E -->|"yes"| G["Publish ParkingTrajectory with digest"]
  F --> G
```

Diagram D13 — `TRAJPLAN` sequence:

```mermaid
sequenceDiagram
  participant SD as "SLOTDET"
  participant MAP as "ECU-AD-MAP"
  participant TP as "TRAJPLAN"
  participant SC as "SAFETYCORRIDOR"
  SD->>TP: "ParkingSlot geometry and confidence"
  MAP->>TP: "Pose and localisation confidence"
  TP->>SC: "ParkingTrajectory and swept-path digest"
  Note over MAP,SC: "Fault injection: pose drift or infeasible slot"
  MAP-->>TP: "Low confidence and pose jump"
  TP->>SC: "Abort trajectory and request U1A73"
```

**SWE.3 / SWE.4 design rules:** fixed-point waypoint representation *(assumption)*, static iteration bound *(assumption: <=32 optimiser iterations)*, bounded loops, explicit initialisation, MISRA C:2025 / CERT C compliance; scheduling `PA_TrajPlan()` 20 ms *(illustrative)*, WCET 4–7 ms *(assumption)*.
