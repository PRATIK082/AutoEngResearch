# SWC-SF-TRACK-FUSE

**Parent ECU:** `ECU-AD-SF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

### 6.2 `SWC-SF-TRACK-FUSE` — Multi-Modal Association & Track Fusion

**Responsibility:** Associate validated detections across camera, radar, LiDAR and USS modalities, maintain persistent object tracks with state and covariance estimates, build occupancy and free-space models, and execute a diverse safety-object plausibility check so no single-modality object becomes an unconfirmed ASIL-D emergency trigger. ASIL-D *(illustrative)*; NPU/GPU inference behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-SF-FUN-002`, `REQ-SF-SAF-001`, `REQ-SF-SAF-002`.

```mermaid
flowchart LR
  VAL["ValidatedSensorBatch"] --> GATE["Covariance and FOV gate"]
  GATE --> ASSOC["MultiModalAssociation"]
  ASSOC --> TRACK["TrackAndStateEstimator"]
  SENS["ECU-AD-SF sensor health mask"] --> DIV["DiverseSafetyObjectCheck"]
  TRACK --> FUSE["ObjectLevelFusion"]
  MAP["ECU-AD-MAP pose and road attributes"] --> ROAD["RoadAndFreeSpaceModel"]
  FUSE --> COV["CovarianceAndConfidence"]
  ROAD --> COV
  DIV --> COV
  COV --> OUT["FusedTracks and OccupancyGrid"]
  COV -->|"Conflict"| VETO["TrackVetoAndSourceDowngrade"]
  VETO --> OUT
  VETO --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-SF-SAF-001`, `REQ-SF-SAF-003`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["Aligned sensor batch and health mask"] --> SYNC{"All required modalities fresh"}
  SYNC -- "No" --> DOWN["Downgrade missing source and mark ODD degradation"]
  SYNC -- "Yes" --> GATE{"Gating distance and covariance pass"}
  GATE -- "No" --> NEW["Initiate tentative track"]
  GATE -- "Yes" --> ASSOC["Associate to existing track"]
  ASSOC --> DIV{"Cross modality safety plausibility pass"}
  NEW --> DIV
  DOWN --> DIV
  DIV -- "No" --> VETO["Veto track and downgrade single source"]
  DIV -- "Yes" --> EST["Update state covariance and confidence"]
  EST --> OUT["Publish FusedTracks and OccupancyGrid"]
  VETO --> DEM["Report U1A1F assumption plausibility DTC"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-SF-FUN-003`, `REQ-SF-SAF-002`, `ITP-SF-002`.

```mermaid
sequenceDiagram
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant ISL as "SAFETY-ISLAND ECU-AD-CA"
  participant DEM as "ECU-SY-DEM"
  ING->>FUS: "Aligned camera radar LiDAR detections and health"
  FUS->>FUS: "Gate associate update covariance occupancy"
  FUS->>WLD: "FusedTracks and conflict mask"
  Note over ING,DEM: "Fault injection: single camera false positive object"
  ING-->>FUS: "Camera only pedestrian at 120 m assumption"
  FUS->>FUS: "Diverse plausibility finds no radar or LiDAR support"
  FUS->>WLD: "Veto track and downgrade camera confidence"
  FUS->>DEM: "Report U1A1F assumption plausibility DTC"
  WLD-->>ISL: "World model without unconfirmed safety object"
```

#### 6.2.4 Track Lifecycle State Machine

Traces `REQ-SF-FUN-002`, `SWE3-SF-001`.

```mermaid
stateDiagram-v2
  state "TENTATIVE single cycle unconfirmed" as TENTATIVE
  state "CONFIRMED multi modality associated" as CONFIRMED
  state "COASTING missed updates within budget" as COASTING
  state "CONFLICT cross modality disagreement" as CONFLICT
  state "DEGRADED elevated covariance" as DEGRADED
  state "DELETED aged out or vetoed" as DELETED
  [*] --> TENTATIVE
  TENTATIVE --> CONFIRMED : "M of N cycles assumption and plausibility pass"
  TENTATIVE --> DELETED : "not confirmed within budget"
  CONFIRMED --> COASTING : "update missed within deadline"
  COASTING --> CONFIRMED : "update resumed"
  COASTING --> DELETED : "timeout expired"
  CONFIRMED --> CONFLICT : "diverse safety check disagreement"
  CONFLICT --> DEGRADED : "source downgraded and track retained"
  CONFLICT --> DELETED : "veto confirmed"
  DEGRADED --> CONFIRMED : "cross modality agreement restored"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ValidatedSensorBatch`, `SensorHealth`, `ECU-AD-MAP` pose/road attributes, signed gating/covariance calibration |
| Outputs | `FusedTracks`, `OccupancyGrid`, `FreeSpace`, conflict/degradation mask, Dem events |
| Units / byte order | Position m, velocity m/s, covariance m^2, SI units, little-endian DDS payload, explicit gPTP epoch |
| Scheduling | 20 ms *(assumption)* cyclic runnable, WCET *(assumption: <=12 ms)* for *(assumption)* 256 tracks / 2048 detections, ASIL-D resource group |
| Calibration | Mahalanobis gating thresholds, M-of-N confirmation, track lifetime, occupancy resolution and diverse safety-object plausibility thresholds signed in A/B slots |
| Failure modes | Misassociation, track divergence, covariance collapse, occupancy hole, single-modality hallucination, deadline miss |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A40` track divergence, `U1A41` plausibility veto rate, `U1A42` fusion deadline miss; DID `0xF1A1` track/degradation status via `0x22` |

---
