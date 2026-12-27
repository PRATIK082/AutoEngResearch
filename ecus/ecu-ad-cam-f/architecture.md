# ECU-AD-CAM-F Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-f.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-f.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `CAMF-Exposure` | Trigger/exposure control, HDR decision, shutter-mode and gPTP/FSYNC timestamp latch | ASIL-B | `ZCU-FL` camera Classic RTE | frame trigger 30–60 fps *(illustrative)* | `gPTPTime`, `SceneLuma`, `ShutterMode` | `ExposureMeta`, `FrameTrigger`, `TimeStamp_gPTP` |
| `CAMF-ISP` | Black-level, demosaic, tone mapping, lens distortion correction, frame CRC and calibration hash check | ASIL-B | `ZCU-FL` vision ISP partition | per frame *(illustrative)* | Raw frame, `CalibrationDID`, `ExposureMeta` | `RectifiedFrame`, `ISPHealth`, `DefectMask` |
| `CAMF-Det` | Bounded 2D object, lane-feature and free-space detection with existence probability | ASIL-B | `ZCU-FL` vision NPU / CPU | per frame *(illustrative)* | `RectifiedFrame`, `ROICfg` | `CameraDetections`, `FeatureList`, `Confidence` |
| `CAMF-GMSL` | Frame packing, link CRC/counter, GMSL2 serialisation and ISO 23150-13/-20 / `ara::adi::sensoritf` publication | ASIL-B | `ZCU-FL` interface partition + AP bridge | per frame + 20 ms health *(illustrative)* | `CameraDetections`, `ISPHealth`, `HeaterStatus` | GMSL2 frames, `CameraDetectionsService`, `SensorHealthInformationService` |
| `CAMF-Heater` | Lens icing/contamination estimation, heater demand and eFuse load-shed supervision | QM | `ZCU-FL` body/sensor control | 100 ms *(illustrative)* | `DefectMask`, `AmbientTemp`, `EFuseState` | `HeaterCmd`, `StatusSensorHeating` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CAMF-FUN-001..004`, `REQ-CAMF-SAF-004`):

```mermaid
flowchart TD
  A["gPTP or FSYNC frame trigger"] --> B["CAMF-Exposure latch acquisition time"]
  B --> C["Raw frame over GMSL2 to ZCU-FL deserialiser"]
  C --> D{"Link CRC and frame counter OK?"}
  D -->|"no"| X["Fail-silent: kImplausible and U1A22"]
  D -->|"yes"| E["CAMF-ISP rectify and check calibration hash"]
  E --> F{"ISP CRC and calibration valid?"}
  F -->|"no"| X
  F -->|"yes"| G["CAMF-Det objects lanes free space"]
  G --> H{"Existence probability and rolling-shutter fit within bounds?"}
  H -->|"no"| Y["Publish CFI CDI with low confidence and disturbance flag"]
  H -->|"yes"| I["CAMF-GMSL publish ISO 23150-13 and -20 services"]
  I --> J{"Thermal and heater window OK?"}
  J -->|"no"| Z["Set kThermalDefect and shed heater load"]
  J -->|"yes"| K["Nominal publication to ECU-AD-RC"]
```

Diagram D6 — Capture-to-publication and fault-injection sequence (traces `REQ-CAMF-PRF-001`, `REQ-CAMF-IF-002`, `STP-CAMF-008`):

```mermaid
sequenceDiagram
  participant TSYNC as "ECU-NW-TSYNC and FSYNC"
  participant EXP as "CAMF-Exposure"
  participant ISP as "CAMF-ISP"
  participant DET as "CAMF-Det"
  participant PUB as "CAMF-GMSL and ADI"
  participant RC as "ECU-AD-RC"
  TSYNC->>EXP: "gPTP timebase and hardware trigger"
  EXP->>ISP: "Raw frame exposure midpoint and row time"
  ISP->>DET: "Rectified frame and calibration hash OK"
  DET->>PUB: "CADI detections and CFI lane features"
  PUB->>RC: "Package timestamp and SensorHealthInformationInterface"
  Note over EXP,RC: "Fault injection: rolling-shutter skew above calibrated bound"
  EXP-->>ISP: "Row readout time exceeds bound"
  ISP->>PUB: "SensorExternalDisturbed and kImplausible"
  PUB->>RC: "Quarantine front camera after 3-frame debounce assumption"
```

Diagram D7 — `ECU-AD-CAM-F` operating modes (traces `UC-CAMF-001..006`, `REQ-CAMF-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT secure boot and calibration check" as INIT
  state "NOMINAL exposure ISP and detection" as NOM
  state "HDR_OR_DEFROST reduced detection confidence" as DEG
  state "QUARANTINE kImplausible or kMissing" as QUAR
  state "ROLLBACK golden calibration or A/B slot" as RB
  [*] --> INIT
  INIT --> NOM : "calibration hash and gPTP lock valid"
  NOM --> DEG : "glare icing or heater load shed"
  DEG --> NOM : "disturbance cleared for 3 frames assumption"
  NOM --> QUAR : "frame timeout 100 ms or CRC debounce"
  DEG --> QUAR : "ISP CRC or thermal defect"
  QUAR --> NOM : "3 healthy frames assumption"
  QUAR --> RB : "signed image or calibration hash invalid"
  RB --> INIT : "golden slot restored"
```

---
