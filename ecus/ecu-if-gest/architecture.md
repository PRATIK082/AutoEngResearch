# ECU-IF-GEST Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-gest.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md).

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  SENS["IR ToF cabin sensor and hardware shutter"] --> CAP["SWC-IF-GEST-CAP"]
  CAP --> CLS["SWC-IF-GEST-CLS NPU inference"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> GATE["SWC-IF-GEST-GATE"]
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> GATE
  CLS --> GATE
  GATE --> VISS["SWC-IF-GEST-VISS"]
  VISS --> HUB["HPC-CENTRAL allowlisted broker"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  HUB --> MFM["ECU-IF-MFM focus manager"]
  VISS --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-GEST-CAP` | Depth-frame acquisition, exposure/IR health, hardware shutter and privacy indication | QM(B) | 30 Hz *(illustrative)* | `R_DepthAcquire`, `R_ShutterGuard`, `R_SensorHealth` |
| `SWC-IF-GEST-CLS` | 3D landmark features, bounded gesture classifier, confidence calibration | QM(B) + SOTIF containment | 30 Hz event *(illustrative)* | `R_FeatureExtract`, `R_GestureInfer`, `R_ConfidenceCal` |
| `SWC-IF-GEST-GATE` | Occupancy, gaze, motion, ISO 15005 dialogue gating, debounce and fail-safe inhibition | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* | 20 ms / event | `R_OccupancyCheck`, `R_DialogGate`, `R_InhibitSafe` |
| `SWC-IF-GEST-VISS` | Authorised VSS/VISS intent publication, UDS/DoIP/SOVD, privacy/security events | QM with safety-event retention | 50 ms / event | `R_VissPublish`, `R_DiagDispatch`, `R_PrivacyEvent` |

```mermaid
stateDiagram-v2
  [*] --> GEST_OFF
  GEST_OFF --> GEST_INIT: KL30 wake and signed model manifest verified
  GEST_INIT --> GEST_READY: Sensor health shutter open and DMS occupancy valid
  GEST_READY --> GEST_ARMED: Driver gaze plausible and ISO 15005 dialogue allowed
  GEST_ARMED --> GEST_EMIT: Confident debounced gesture intent published
  GEST_EMIT --> GEST_ARMED: Intent acknowledged and cooldown elapsed
  GEST_ARMED --> GEST_INHIBITED: Gaze away passenger-only or motion lockout
  GEST_EMIT --> GEST_INHIBITED: Confidence below floor or occlusion detected
  GEST_INHIBITED --> GEST_READY: Prerequisites restored after debounce
  GEST_READY --> GEST_PRIVACY_OFF: Privacy switch or hardware shutter engaged
  GEST_PRIVACY_OFF --> GEST_INIT: Privacy switch released and signed boot ok
```

---
