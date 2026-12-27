# ECU-IF-VR Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  MIC["ECU-IF-MIC A2B PCM and hardware mute"] --> WAKE["SWC-IF-VR-WAKE"]
  WAKE --> ASR["SWC-IF-VR-ASR local NPU"]
  HUB["HPC-CENTRAL mTLS 1.3 cloud ASR"] --> ASR
  ASR --> DISP["SWC-IF-VR-DISPATCH"]
  DMS["ECU-AD-DMS cabin_occ and gaze_plausible"] --> DISP
  CDC["ECU-IF-CDC veh_speed and power_mode"] --> DISP
  DISP --> VISS["AUTOSAR AP VSS VISS gateway"]
  VISS --> ICU["ECU-IF-ICU HMI shell"]
  DISP --> DIA["SWC-IF-VR-DIALOG"]
  DIA --> AUD["ECU-IF-AUD ducking and TTS"]
  DIA --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-VR-WAKE` | Always-on wake spotting, hardware mute interlock, recording indication | QM(B) + SOTIF containment | 10 ms audio block | `R_WakeSpot`, `R_MuteGuard`, `R_RecIndication` |
| `SWC-IF-VR-ASR` | Local NPU ASR, authenticated cloud fallback, confidence calibration | QM(B) | Event / streaming | `R_LocalAsr`, `R_CloudFallback`, `R_ConfidenceCal` |
| `SWC-IF-VR-DISPATCH` | Intent allowlist, occupancy/motion plausibility, VSS/VISS publication | QM(B) / ASIL-B(B) inhibition boundary *(illustrative)* | 20 ms / event | `R_IntentAllow`, `R_OccupancyGate`, `R_VissPublish` |
| `SWC-IF-VR-DIALOG` | ISO 15005 dialogue state, ducking/TTS request, UDS/privacy events | QM with safety-event retention | 50 ms / event | `R_DialogState`, `R_DuckReq`, `R_DiagDispatch` |

```mermaid
stateDiagram-v2
  [*] --> VR_OFF
  VR_OFF --> VR_MUTED: KL30 wake with hardware mute asserted until policy check
  VR_MUTED --> VR_LISTEN: Privacy switch released and visible indication active
  VR_LISTEN --> VR_LOCAL_ASR: Valid wake word and confidence above floor
  VR_LOCAL_ASR --> VR_CLOUD_ASR: Local confidence low and cloud allowed by variant
  VR_LOCAL_ASR --> VR_DISPATCH: Confident local intent
  VR_CLOUD_ASR --> VR_DISPATCH: Authenticated TLS 1.3 result within 2 s illustrative
  VR_CLOUD_ASR --> VR_LISTEN: Cloud timeout or certificate rejection
  VR_DISPATCH --> VR_LISTEN: Intent acknowledged or declined by ISO 15005 gate
  VR_LISTEN --> VR_INHIBITED: Gaze away passenger-only or DMS E2E loss
  VR_DISPATCH --> VR_INHIBITED: Occupancy invalid or ASIL-B tell-tale active
  VR_INHIBITED --> VR_LISTEN: Prerequisites restored after debounce
  VR_LISTEN --> VR_MUTED: Hardware privacy switch engaged
```

---
