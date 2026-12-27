# SWC-2

**Parent ECU:** `ECU-AD-DMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

### 6.2 SWC-2: `DMS-GazeInfer` — Drowsiness and Distraction Classification

**Responsibility.** Convert landmarks and quality into gaze/head-pose estimates, eyelid closure metrics, PERCLOS and Euro NCAP transient/non-transient driver-state classification with SOTIF confidence gating.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `FaceBox`, `LandmarkSet`, `ImageQuality`, `FrameValidity` | Derived front-end data | E2E CRC + counter + freshness |
| IN | `VehicleSpeed`, `SteeringEntropy`, `LaneSupportState` | m/s, dimensionless, enum | E2E from `ECU-AD-DC` |
| IN | `SeatingCalibration` | gaze-zone polygon table | Checksum + variant manifest |
| OUT | `GazeVector`, `HeadPose`, `PERCLOS`, `EyeClosureDuration` | rad, rad, ratio, s | CRC + timestamp |
| OUT | `DriverStateClass`, `StateConfidence`, `SOTIFDegradation` | enum, 0..1, flag | E2E Profile 5 to `DMS-Availability` |

**Scheduling and calibration.** Periodic `RE_GazeInfer` at 50 ms *(illustrative, 20 Hz)* in a static NPU partition; WCET 12 ms *(assumption)*. Calibrations: gaze-zone geometry by seat position, KSS-equivalent drowsiness threshold triggered by KSS >7 at the latest *(sourced: Euro NCAP v1.2)*, 10 min learning period at >=50 km/h *(sourced)*, rolling PERCLOS window and confidence/debounce counters *(illustrative)*.

**Failure modes and DTC/UDS.** Model confidence collapse `U1A20` *(illustrative)*, implausible gaze jump or non-finite value `U1A21` *(illustrative)*, stale front-end input `U1A22` *(illustrative)*, model-hash mismatch `U1A23` *(illustrative)*, SOTIF glare/occlusion `U1A24` *(illustrative)*. All faults degrade to `UNKNOWN` with zero availability contribution, never to `ATTENTIVE`.

```mermaid
flowchart LR
  LAND["LandmarkSet and quality"] --> GZ["Gaze and head-pose fusion"]
  VEH["Speed and steering entropy"] --> PL["Plausibility and SOTIF gate"]
  GZ --> CL["Eyelid aperture and PERCLOS estimator"]
  CL --> TR["Transient classifier long VATS phone"]
  CL --> NT["Non-transient classifier drowsiness microsleep sleep unresponsive"]
  PL --> TR
  PL --> NT
  TR --> CONF["Confidence merging and debounce"]
  NT --> CONF
  CONF --> OUT["DriverStateClass and StateConfidence"]
  CONF --> DTC["Dem SOTIF and model fault report"]
```

```mermaid
flowchart TD
  IN["Valid landmarks and speed"] --> CONF{"StateConfidence above calibrated floor?"}
  CONF -->|"no"| UNK["Publish UNKNOWN and SOTIFDegradation"]
  CONF -->|"yes"| EYE{"Eye closure duration >=6 s?"}
  EYE -->|"yes"| UNRESP["UNRESPONSIVE"]
  EYE -->|"no"| SLEEP{"Closure >=3 s?"}
  SLEEP -->|"yes"| SLEEPC["SLEEP"]
  SLEEP -->|"no"| MICRO{"Closure 1 to 2 s with drowsiness prior?"}
  MICRO -->|"yes"| MICROC["MICROSLEEP"]
  MICRO -->|"no"| DROWS{"PERCLOS or KSS equivalent above threshold at >=50 km/h?"}
  DROWS -->|"yes"| DROWC["DROWSINESS IMPAIRMENT"]
  DROWS -->|"no"| GAZEZ{"Off-road gaze 3 to 4 s?"}
  GAZEZ -->|"yes"| LONG["LONG DISTRACTION"]
  GAZEZ -->|"no"| VATS{"10 s off-road within 30 s?"}
  VATS -->|"yes"| VATSC["SHORT DISTRACTION VATS"]
  VATS -->|"no"| PH{"Repeated phone glance and hand region?"}
  PH -->|"yes"| PHON["PHONE USE"]
  PH -->|"no"| ONRD["ON ROAD"]
```

```mermaid
sequenceDiagram
  participant CAP as "DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant DC as "ECU-AD-DC"
  participant AVA as "DMS-Availability"
  participant DEM as "ECU-SY-DEM"
  CAP->>INF: "LandmarkSet plus ImageQuality"
  DC->>INF: "Speed and steering entropy"
  INF->>INF: "Gaze fusion and PERCLOS rolling window"
  INF->>AVA: "DROWSINESS high confidence"
  Note over CAP,DEM: "Fault injection: glare saturation and confidence collapse"
  CAP-->>INF: "ImageQuality GLARE with valid landmarks"
  INF->>INF: "Plausibility gate rejects gaze vector"
  INF->>DEM: "Set U1A24 SOTIF degradation"
  INF-->>AVA: "UNKNOWN and SOTIFDegradation true"
```

```mermaid
stateDiagram-v2
  state "LEARN baseline acquisition at speed" as LEARN
  state "CLASSIFY nominal state inference" as CLS
  state "DEBOUNCE accumulate glance or closure window" as DEB
  state "CONFIRM state published with confidence" as CONF
  state "DEGRADE SOTIF quality or distribution shift" as DEG
  state "FAULT model or input integrity error" as FLT
  [*] --> LEARN
  LEARN --> CLS : "baseline or learning period complete"
  CLS --> DEB : "threshold crossed"
  DEB --> CONF : "debounce counter satisfied"
  CONF --> CLS : "state ended"
  CLS --> DEG : "glare or occlusion or low confidence"
  DEG --> CLS : "quality restored"
  DEG --> FLT : "model hash or non-finite value"
  FLT --> LEARN : "fault cleared and authenticated reset"
```
