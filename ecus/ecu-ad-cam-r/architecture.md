# ECU-AD-CAM-R Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-r.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `CAMR-Exposure` | Synchronised trigger and exposure control across rear/side instances, timestamp latch | ASIL-B | `ZCU-RL`/`ZCU-RR` Classic RTE | frame trigger 30–60 fps *(illustrative)* | `TimeStamp_gPTP`, `FSYNC`, `SceneLuma` | `ExposureMeta`, `FrameTrigger`, `PhaseOffset` |
| `CAMR-ISP` | Per-instance ISP, frame CRC, freeze/blur detection | ASIL-B | `ZCU-RL`/`ZCU-RR` vision ISP | per frame *(illustrative)* | Raw frame, `ExposureMeta` | `RectifiedFrame`, `ISPHealth`, `DefectMask` |
| `CAMR-Intrinsics` | Signed per-instance intrinsics and 360-degree extrinsic LUT, checksum and version gate | ASIL-B | `ZCU-RL`/`ZCU-RR` + AP calibration bridge | boot + on calibration | `CalibrationDID`, `SensorID` | `ExtrinsicLUT`, `CalibrationStatus` |
| `CAMR-GMSL` | Link CRC/counter, GMSL2 framing and ISO 23150-13/-20 / `ara::adi::sensoritf` publication | ASIL-B | `ZCU-RL`/`ZCU-RR` interface partition | per frame + 20 ms health *(illustrative)* | `RectifiedFrame`, `CalibrationStatus`, `HeaterStatus` | GMSL2 stream, `CameraDetectionsService`, `SensorHealthInformationService` |
| `CAMR-Heater` | Per-instance lens icing/contamination mitigation under eFuse load-shed | QM | `ZCU-RL`/`ZCU-RR` sensor control | 100 ms *(illustrative)* | `DefectMask`, `AmbientTemp`, `EFuseState` | `HeaterCmd`, `StatusSensorHeating` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CAMR-FUN-001..004`, `REQ-CAMR-SAF-004`):

```mermaid
flowchart TD
  A["gPTP or FSYNC synchronised trigger"] --> B["CAMR-Exposure latch per instance"]
  B --> C["GMSL2 frame to ZCU-RL or ZCU-RR"]
  C --> D{"Link CRC and frame counter OK?"}
  D -->|"no"| X["Fail-safe: quarantine instance and set kMissing"]
  D -->|"yes"| E["CAMR-ISP with signed intrinsics and extrinsics"]
  E --> F{"Calibration hash and phase offset valid?"}
  F -->|"no"| X
  F -->|"yes"| G["Publish ISO 23150-13 and -20 per SensorID"]
  G --> H{"All required instances healthy?"}
  H -->|"no"| Y["Blank affected stitch seam and inhibit zone BSM or PA"]
  H -->|"yes"| Z["Nominal feed to SVC BSM PA"]
```

Diagram D6 — Multi-instance capture and per-instance fault sequence (traces `REQ-CAMR-PRF-002`, `REQ-CAMR-IF-002`, `STP-CAMR-008`):

```mermaid
sequenceDiagram
  participant TSYNC as "ECU-NW-TSYNC and FSYNC"
  participant EXP as "CAMR-Exposure"
  participant CAL as "CAMR-Intrinsics"
  participant PUB as "CAMR-GMSL and ADI"
  participant SVC as "ECU-AD-SVC and ECU-AD-BSM"
  participant DEM as "ECU-SY-DEM"
  TSYNC->>EXP: "Common timebase and synchronous trigger"
  CAL->>PUB: "Signed extrinsic LUT and SensorID list"
  EXP->>PUB: "Per-instance exposure midpoint and row time"
  PUB->>SVC: "CameraDetectionsService and SensorHealthInformationService"
  Note over EXP,DEM: "Fault injection: right side deserialiser lock loss"
  PUB->>DEM: "Report U1A23 and kMissing for right SensorID"
  PUB->>SVC: "Blank right seam and inhibit right BSIS zone"
```

Diagram D7 — `ECU-AD-CAM-R` operating modes (traces `UC-CAMR-001..006`, `REQ-CAMR-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT secure boot and per instance calibration" as INIT
  state "NOMINAL all instances synchronised" as NOM
  state "PARTIAL_DEGRADED one instance quarantined" as PART
  state "SINGLE_INSTANCE_FAIL kMissing" as FAIL
  state "ROLLBACK golden calibration or A/B slot" as RB
  [*] --> INIT
  INIT --> NOM : "all SensorID hashes and phase valid"
  NOM --> PART : "one instance CRC or glare fault"
  PART --> NOM : "affected instance healthy 3 frames assumption"
  PART --> FAIL : "second instance fault or extrinsic mismatch"
  NOM --> FAIL : "sync loss or thermal defect"
  FAIL --> RB : "signed image or calibration hash invalid"
  RB --> INIT : "golden slot restored"
```

---
