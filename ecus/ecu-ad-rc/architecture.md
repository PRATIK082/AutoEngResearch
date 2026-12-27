# ECU-AD-RC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-rc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-rc.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `RC-RadarSigProc` | Radar FFT, CFAR, clustering, tracking | ASIL-D | `HPC-ADAS` ASIL-D partition + DSP | 10 ms periodic *(illustrative)*; highest safety priority | `RadarDetection`, `RadarObject`, gPTP stamp | `TrackedRadarObject`, radar health |
| `RC-CamISPPrep` | Camera ISP and vision preprocessing | ASIL-B *(ASIL-D health wrapper)* | `HPC-ADAS` ISP/NPU partition | 16.7 ms / 30 fps or 33.3 ms *(illustrative)* | GMSL2 frames, exposure feedback, intrinsics | `CameraDetection`, `CameraFeature`, ISP health |
| `RC-AssocFuse` | Radar-camera time alignment, association, fused front-object generation | ASIL-D | `HPC-ADAS` ASIL-D partition | 20 ms periodic *(illustrative)* | `TrackedRadarObject`, `CameraDetection`, extrinsics | `FrontObjectList`, covariance, degradation mask |
| `RC-HealthSyncIf` | Sensor health, 802.1AS timebase supervision, E2E/UDS interface output | ASIL-D | `HPC-ADAS` ASIL-D partition + safety MCU bridge | 10 ms monitor + event-driven diagnostics *(illustrative)* | Health signals, E2E status, gPTP state, UDS requests | `SensorHealth`, `FrontObjectList` publication gate, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-RC-FUN-001..004`, `REQ-RC-SAF-002`, `REQ-RC-SAF-004`):

```mermaid
flowchart TD
  A["Radar and camera frames with gPTP capture stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent output and U1A10 DTC"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| Y["Quarantine skewed source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["RC-RadarSigProc FFT CFAR cluster track"]
  C -->|"yes"| E["RC-CamISPPrep ISP rectify detect"]
  D --> F{"E2E Profile 5 CRC counter OK?"}
  E --> G{"Frame CRC ISP and exposure OK?"}
  F -->|"no"| Y
  G -->|"no"| Y
  F -->|"yes"| H["RC-AssocFuse projection and gated association"]
  G -->|"yes"| H
  H --> I{"Cross-modal plausibility and covariance within bounds?"}
  I -->|"no"| X["Publish single-source tracks with degradation flag"]
  I -->|"yes"| J["Fused FrontObjectList with existence probability"]
  J --> K{"Health and thermal window OK?"}
  K -->|"no"| Z
  K -->|"yes"| L["Publish DDS and SensorHealth over SOME/IP"]
  X --> L
  Y --> L
```

Diagram D6 — Capture-to-publication and fault-injection sequence (traces `REQ-RC-PRF-001`, `REQ-RC-IF-002`, `REQ-RC-IF-003`, `STP-RC-007`):

```mermaid
sequenceDiagram
  participant RDR as "ECU-AD-FR"
  participant CAM as "ECU-AD-CAM-F"
  participant ZCU as "ZCU-FL"
  participant RS as "RC-RadarSigProc"
  participant CS as "RC-CamISPPrep"
  participant AF as "RC-AssocFuse"
  participant HS as "RC-HealthSyncIf"
  participant SF as "ECU-AD-SF"
  participant ISL as "SAFETY-ISLAND supervisor"
  RDR->>ZCU: "Radar detections and objects with capture timestamp"
  CAM->>ZCU: "GMSL2 frames with capture timestamp"
  ZCU->>RS: "RadarDetection E2E Profile 5 and gPTP time"
  ZCU->>CS: "Frame pool and gPTP time"
  RS->>AF: "TrackedRadarObject and covariance"
  CS->>AF: "CameraDetection and confidence"
  AF->>HS: "FrontObjectList candidate and degradation mask"
  HS->>SF: "DDS FrontObjectList with QoS deadline"
  HS->>ISL: "Health vector and object-list digest"
  Note over CAM,HS: "Fault injection: inject camera glare and stale timestamp"
  CS-->>AF: "Low-confidence detection and timestamp jump"
  AF->>HS: "Quarantine camera and radar-only tracks"
  HS->>SF: "DEGRADED_PERCEPTION bit and radar-only list"
  HS->>ISL: "Degradation verdict within 20 ms assumption"
```

Diagram D7 — `ECU-AD-RC` operating state machine (traces `REQ-RC-SAF-002`, `REQ-RC-DIA-001`, `UC-RC-006`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and sensor bring-up" as SYNC
  state "ACTIVE_FULL dual-modality fusion" as FULL
  state "ACTIVE_DEGRADED single-modality or reduced ODD" as DEG
  state "FAIL_SILENT no front-object publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and both sources healthy"
  FULL --> DEG : "one source quarantined"
  DEG --> FULL : "both sources recovered for 500 ms assumption"
  DEG --> SILENT : "recovery timeout or second source fault"
  FULL --> SILENT : "timestamp jump or E2E debounce trip"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
