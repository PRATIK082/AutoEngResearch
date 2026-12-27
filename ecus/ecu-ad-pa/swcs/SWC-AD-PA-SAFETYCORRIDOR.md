# SWC-AD-PA-SAFETYCORRIDOR

**Parent ECU:** `ECU-AD-PA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

### 6.3 `SWC-AD-PA-SAFETYCORRIDOR` — Dynamic Corridor and VRU Monitor

**Responsibility:** continuously check the swept-path corridor against all USS/camera obstacles and VRU candidates, including low-speed cross-traffic and occluded-zone assumptions, and emit `CorridorVerdict`. Traces `REQ-PA-FUN-003`, `REQ-PA-SAF-001`, `REQ-PA-SAF-004`, `UTP-PA-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ParkingTrajectory` | in | `SWC-AD-PA-TRAJPLAN` | 20 ms *(illustrative)* | Waypoints, swept-path envelope, digest |
| `UssObstacleMap` | in | `ECU-AD-USS` | 20–50 ms *(illustrative)* | m, confidence, LIN checksum / E2E Profile 1 |
| `BsmStatus` | in | `ECU-AD-BSM` | 20 ms *(illustrative)* | Rear cross-traffic warning and degradation |
| `CorridorVerdict` | out | `SWC-AD-PA-STOPGATE` | 10 ms *(illustrative)* | CLEAR / HOLD / VIOLATION with reason |

Diagram D14 — `SAFETYCORRIDOR` block architecture:

```mermaid
flowchart LR
  TRAJ["ParkingTrajectory and swept-path envelope"] --> SWEPT["Occupancy grid projection"]
  OBS["UssObstacleMap and camera objects"] --> GATE["Dynamic obstacle and VRU gate"]
  BSM["BsmStatus and VehicleDynamics"] --> GATE
  SWEPT --> VERDICT["Corridor verdict and hysteresis"]
  GATE --> VERDICT
  VERDICT --> OUT["CorridorVerdict publisher"]
```

Diagram D15 — `SAFETYCORRIDOR` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate swept path against obstacles and VRU"] --> B{"USS and camera health valid?"}
  B -->|"no"| Z["Fail-safe VIOLATION and U1A14 stop"]
  B -->|"yes"| C{"Any obstacle or VRU inside safety corridor?"}
  C -->|"yes"| H["HOLD or VIOLATION with stop distance check"]
  C -->|"no"| D{"BsmStatus rear cross-traffic warning active?"}
  D -->|"yes"| H
  D -->|"no"| E["Corridor CLEAR with margin status"]
  H --> F{"Time to stop within calibrated brake envelope?"}
  F -->|"no"| Z
  F -->|"yes"| G["Publish HOLD and inhibit trajectory request"]
```

Diagram D16 — `SAFETYCORRIDOR` sequence:

```mermaid
sequenceDiagram
  participant TP as "TRAJPLAN"
  participant USS as "ECU-AD-USS"
  participant BSM as "ECU-AD-BSM"
  participant SC as "SAFETYCORRIDOR"
  participant SG as "STOPGATE"
  TP->>SC: "ParkingTrajectory and swept-path envelope"
  USS->>SC: "UssObstacleMap"
  BSM->>SC: "BsmStatus rear cross traffic"
  SC->>SG: "CorridorVerdict clear"
  Note over USS,SG: "Fault injection: child enters swept path"
  USS-->>SC: "Close-range obstacle inside corridor"
  SC->>SG: "CorridorVerdict VIOLATION and U1A14"
```

**Failure modes / DTC:** `U1A14` PA emergency stop, `U1A74` corridor violation, `U1A75` rear cross-traffic inhibit. Scheduling: `PA_CorridorCheck()` 10 ms *(illustrative)*, WCET 1–3 ms *(assumption)*; fixed-size grid cells, no heap.
