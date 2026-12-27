# SWC-DC-FUSION-WORLD

**Parent ECU:** `ECU-AD-DC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

### 6.2 `SWC-DC-FUSION-WORLD` — Perception Fusion & Object/Scene Model

**Responsibility:** Consolidate the validated sensor batch with the `ECU-AD-SF` world-model publication, map pose and HD-map attributes; perform cross-modality association, persistent-object tracking, free-space and road-object modelling, and covariance/confidence estimation; publish a single domain scene model with degradation flags. ASIL-D *(illustrative)*; sensor-specific NPU inference stays in G5/QM partitions behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-002`.

```mermaid
flowchart LR
  VAL["ValidatedSensorBatch"] --> ASSOC["MultiModalAssociation"]
  SF["ECU-AD-SF world model"] --> DIVERSE["DiverseSafetyObjectCheck"]
  ASSOC --> TRACK["TrackAndStateEstimator"]
  DIVERSE --> TRACK
  MAP["ECU-AD-MAP pose and lane attributes"] --> ROAD["RoadAndFreeSpaceModel"]
  TRACK --> FUSE["ObjectLevelFusion"]
  ROAD --> FUSE
  FUSE --> COV["CovarianceAndConfidence"]
  COV --> WORLD["DomainSceneModel and DegradationMask"]
  COV -->|"Conflict"| VETO["TrackVetoAndSourceDowngrade"]
  VETO --> WORLD
  VETO --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-003`, `SWE3-DCDC-001`.

```mermaid
flowchart TD
  IN["Aligned sensor batch and SF world model"] --> SYNC{"All required modalities fresh"}
  SYNC -- "No" --> DOWN["Downgrade missing source and mark ODD degradation"]
  SYNC -- "Yes" --> ASSOC["Associate detections by position velocity class"]
  ASSOC --> PL{"Cross-modality position and velocity plausible"}
  PL -- "No" --> VETO["Veto conflicting track and quarantine disagreeing source"]
  PL -- "Yes" --> DIVERSE{"DC safety objects and ECU-AD-SF agree"}
  DIVERSE -- "No" --> VETO
  DIVERSE -- "Yes" --> FUSE["Fuse state and covariance with map constraints"]
  DOWN --> ODD{"ODD validity still holds"}
  VETO --> ODD
  FUSE --> ODD
  ODD -- "No" --> MRM["Request reduced ODD or MRM"]
  ODD -- "Yes" --> PUB["Publish DomainSceneModel with confidence"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-IF-001`, `ITP-DCDC-001`.

```mermaid
sequenceDiagram
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant SF as "ECU-AD-SF"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant MAP as "ECU-AD-MAP"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant DEM as "ECU-SY-DEM"
  SYNC->>FUS: "Time-aligned ISO 23150 batch"
  SF->>FUS: "Primary surround world model"
  MAP->>FUS: "Pose lane topology speed limit"
  FUS->>FUS: "Associate tracks and check diverse safety objects"
  FUS->>PLN: "DomainSceneModel and covariance"
  Note over SYNC,DEM: "Fault injection: radar and camera disagree on lead object range"
  FUS->>DEM: "Report cross-modality plausibility DTC"
  FUS->>PLN: "Veto unconfirmed track and raise uncertainty"
  PLN->>PLN: "Conservative speed or MRM per ODD validity"
```

#### 6.2.4 Scene Model State Machine

Traces `REQ-DCDC-SAF-003`, `REQ-DCDC-DIA-002`.

```mermaid
stateDiagram-v2
  state "INIT no validated scene" as INIT
  state "NOMINAL full modality coverage" as NOMINAL
  state "DEGRADED reduced modalities and elevated covariance" as DEGRADED
  state "CONFLICT cross-modality or SF disagreement" as CONFLICT
  state "ODD_INVALID scene insufficient for automation" as ODD_INVALID
  state "FROZEN hold last safe scene for short horizon" as FROZEN
  [*] --> INIT
  INIT --> NOMINAL : "all required sources fresh and map pose valid"
  INIT --> ODD_INVALID : "mandatory source missing at start"
  NOMINAL --> DEGRADED : "one optional source quarantined"
  DEGRADED --> NOMINAL : "all sources healthy for 500 ms assumption"
  NOMINAL --> CONFLICT : "diverse safety-object disagreement"
  DEGRADED --> CONFLICT : "remaining sources disagree"
  CONFLICT --> FROZEN : "veto track and request ODD review"
  FROZEN --> DEGRADED : "plausibility restored"
  FROZEN --> ODD_INVALID : "freeze horizon expired or ODD exit"
  DEGRADED --> ODD_INVALID : "mandatory modality lost"
  ODD_INVALID --> INIT : "new drive cycle after reset"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ValidatedSensorBatch`, `ECU-AD-SF` world model, `ECU-AD-MAP` pose/lane/speed attributes, `ECU-AD-TSR` classified limit, ODD definition dataset |
| Outputs | `DomainSceneModel` DDS topic, `DegradationMask`, per-object covariance and existence probability, track veto events |
| Units / byte order | Poses in vehicle frame (m, rad), velocities in m/s, covariances in m2; SI big-endian wire encoding *(assumption)* |
| Scheduling | Periodic 20 ms *(assumption)* fusion runnable with static track table *(assumption: <=256 tracks)*, bounded association loops, WCET *(assumption: <=8 ms)* on ASIL-D CPU core; NPU/GPU QM workloads in separate resource group |
| Calibration | Sensor extrinsics, fusion weights, association gates and SOTIF confidence thresholds stored in signed parameter set selected by variant manifest; calibration hash checked at boot and on UDS `0x31` routine |
| Failure modes | Stale map pose, association ambiguity, cross-modality disagreement, covariance divergence, track-table overflow, ECU-AD-SF world-model timeout |
| DTC / UDS *(illustrative)* | `U1A20` association gate overflow, `U1A21` SF world-model timeout, `U1A22` cross-modality plausibility conflict, `U1A23` map pose invalid, `U1A24` calibration hash mismatch; DID `0xF1A1` scene-quality flags via `0x22`, routine `0x31` calibration verify, `0x19` DTC read |

---
