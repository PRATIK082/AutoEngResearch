# ECU-AD-SVC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-svc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-svc.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `SVC-Deser` | GMSL2/FPD-Link deserialiser supervision, frame CRC/counter, gPTP capture latch | ASIL-B | `HPC-COCKPIT` / `HPC-ADAS` vision partition + `ZCU-*` bridge | 10 ms monitor + frame interrupt *(illustrative)* | MIPI CSI-2 frames, link status, gPTP time | `ValidFrame`, `DeserHealth`, capture stamp |
| `SVC-ISP` | ISP, lens rectification, exposure/white-balance harmonisation | QM–ASIL-B *(ASIL-B health wrapper)* | Vision SoC ISP/DSP partition | 30 fps / 33.3 ms *(illustrative)* | `ValidFrame`, intrinsics, exposure feedback | `RectifiedFrame`, `ISPHealth` |
| `SVC-ExtrinsicCal` | Signed intrinsic/extrinsic calibration store, hash check, warp LUT generation | ASIL-B | Isolated calibration partition + NvM | boot + on signed calibration event | Signed calibration DID, variant manifest | `WarpLUT`, `CalibrationValidity`, DTC |
| `SVC-StitchDisplay` | Ground-plane projection, seam blending, occlusion masking, SOME/IP display and health publication | ASIL-B | `HPC-COCKPIT` / `HPC-ADAS` vision partition | 30 fps + 10 ms health monitor *(illustrative)* | `RectifiedFrame`, `WarpLUT`, `DeserHealth`, `ISPHealth` | `SurroundViewFrame`, `CameraHealth`, `OcclusionMask`, optional ISO 23150-13 objects |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-SVC-FUN-001..004`, `REQ-SVC-SAF-002`, `REQ-SVC-SAF-003`):

```mermaid
flowchart TD
  A["Per-camera frames and capture stamp"] --> B{"Deserialiser CRC counter and link OK?"}
  B -->|"no"| M["Mask affected sector and set U1A60"]
  B -->|"yes"| C{"Capture skew within 1 ms assumption?"}
  C -->|"no"| M
  C -->|"yes"| D{"Signed calibration hash and variant valid?"}
  D -->|"no"| Z["Fail-silent stitched display and retain previous calibration"]
  D -->|"yes"| E["SVC-ISP rectify and harmonise exposure"]
  E --> F{"ISP saturation or exposure timeout?"}
  F -->|"yes"| M
  F -->|"no"| G["SVC-StitchDisplay project and blend seams"]
  G --> H{"Confidence and seam error within bounds?"}
  H -->|"no"| M
  H -->|"yes"| I["Publish full 360-degree SurroundViewFrame"]
  M --> J["Publish masked sector and occlusion telltale"]
  Z --> J
```

Diagram D6 — Camera-unplug and calibration-fault sequence (traces `REQ-SVC-PRF-001`, `REQ-SVC-IF-003`, `STP-SVC-006`):

```mermaid
sequenceDiagram
  participant CAM as "ECU-AD-CAM-R"
  participant ZCU as "ZCU-RL deserialiser"
  participant DES as "SVC-Deser"
  participant ISP as "SVC-ISP"
  participant CAL as "SVC-ExtrinsicCal"
  participant ST as "SVC-StitchDisplay"
  participant HMI as "HPC-COCKPIT"
  participant DC as "ECU-AD-DC"
  CAM->>ZCU: "GMSL2 frame with capture stamp"
  ZCU->>DES: "MIPI CSI-2 frame CRC counter gPTP time"
  DES->>ISP: "ValidFrame"
  CAL->>ISP: "WarpLUT and calibration validity"
  ISP->>ST: "RectifiedFrame and ISPHealth"
  ST->>HMI: "SurroundViewFrame SOME/IP and validity flag"
  Note over CAM,DC: "Fault injection: rear-left camera unplugged and calibration hash corrupted"
  ZCU-->>DES: "Deserialiser lock loss and frame timeout"
  DES->>ST: "DeserHealth CAM_RL_LOST"
  CAL-->>ST: "Calibration hash invalid"
  ST->>HMI: "Masked rear-left sector and occlusion telltale"
  ST->>DC: "SVC_DEGRADED health bit and U1A60 U1A62"
```

Diagram D7 — `ECU-AD-SVC` operating state machine (traces `REQ-SVC-SAF-002`, `REQ-SVC-DIA-001`, `UC-SVC-005`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK extrinsic intrinsic and variant hash" as CALIB
  state "SYNC_LOCK gPTP lock and camera bring-up" as SYNC
  state "ACTIVE_FULL all sectors stitched" as FULL
  state "ACTIVE_MASKED sector occlusion mask active" as MASK
  state "FAIL_SILENT no stitched display" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and all cameras healthy"
  FULL --> MASK : "one camera sector degraded"
  MASK --> FULL : "all cameras recovered for 500 ms assumption"
  MASK --> SILENT : "calibration invalid or multiple sectors lost"
  FULL --> SILENT : "warp failure or E2E debounce trip"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---
