# ECU-AD-CAM-R Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-r.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-CAM-R` is the **multi-instance rear and side camera ECU family** terminated at `ZCU-RL` and `ZCU-RR`. Instances typically cover rear, left and right mirror-substitute / surround-view fields of view *(assumption: 2–4 instances depending on variant)*. Each instance controls exposure, performs ISP and distortion correction, attaches a hardware capture timestamp on the `IEEE 802.1AS` gPTP domain clock, and streams GMSL2 frames to its zone deserialiser. Logical camera detections and health signals follow ISO 23150-13:2026 and ISO 23150-20:2026 bound through AUTOSAR AP R24-11 `ara::adi::sensoritf`, feeding `ECU-AD-SVC` (360-degree stitching), `ECU-AD-BSM` (blind-spot / rear-cross-traffic per UN R151 Amd.1) and `ECU-AD-PA` (parking corridor). It has **no brake or steering authority**; surround view is advisory and rear-collision warnings remain with `ECU-AD-BSM` / `ECU-AD-PA`.

Working principle in one cycle: (1) trigger all camera instances against the common gPTP timebase or a synchronised hardware FSYNC so 360-degree stitching seams remain phase-coherent; (2) perform exposure control, frame CRC/counter verification and ISP with signed per-instance intrinsics/extrinsics; (3) generate ISO 23150-13 CFI/CADI/CDI detections and ISO 23150-20 health/calibration/heating signals; (4) publish per-instance ADI services with `SensorID`, `InterfaceID`, `NumberOfValidServingSensors` and `TimeStampDifference`; (5) on deserialiser lock loss, frame timeout, extrinsic checksum failure or thermal defect, quarantine only the affected instance and signal degraded surround view / BSM availability rather than failing the whole zone.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-CAM-R` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` | Rear/side camera is an advisory and perception input, not an independent safety supervisor |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-RL` / `ZCU-RR` sensor rim** | GMSL2 coax minimises analogue loss and harness length for mirror-substitute cameras |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Stitching and BSM fusion on `HPC-ADAS`**, not here | Multi-instance 360-degree stitching needs a shared calibrated coordinate frame |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not a G4 host** — contributes rear/side health to `ECU-AD-DC` / `ECU-AD-BSM` | Rear/side camera loss triggers advisory degradation or parking inhibit, not L3 MRM alone |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **G5 boundary realised here** — camera SEooC partition publishes ISO 23150 logical outputs only | Raw GMSL2/FPD-Link frames sit outside ISO 23150 and stay supplier-specific |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-RL` / `ZCU-RR` rear and side camera instances, feeding `ECU-AD-SVC`, `ECU-AD-BSM`, `ECU-AD-PA` | Baseline catalogue |
| **SoC class** | Vision SoC or multi-deserialiser camera MCU with ISP, hardware FSYNC/timestamp latch and GMSL2 links *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE for exposure/ISP/frame control; ISO 23150-13/-20:2026 logical outputs bound via AUTOSAR AP R24-11 `ara::adi::sensoritf` `CameraDetectionsService` / `SensorHealthInformationService` on the consumer side; GMSL2, 100BASE-T1, IEEE 802.1AS gPTP, UDS over DoIP via zone gateway | Baseline + standard mapping |
| **Power / thermal** | 3–6 W per camera instance plus up to 4 W lens heater *(illustrative)*; heater load-shed by `ECU-EN-EFUSE` during crank dip while image path remains supplied *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Pre-allocated frame pool per instance (1 active + 1 spare *(assumption)*); bounded detection array per instance *(assumption: <=64 2D boxes)*; no heap | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for rear/side detection and stitching-feed integrity; ISO 21448:2022 SOTIF for glare, occlusion, mirror-substitute display latency | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: rear camera only plus 2 side cameras for surround view *(assumption)* · `VAR-PSUV-001`: full 4-instance high-resolution surround and BSIS contribution *(assumption)* · `VAR-CVAN-001`: extended side-camera coverage for trailer/blind-spot enveloping *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-CAMR-IF-001`, `REQ-CAMR-SAF-001`):

```mermaid
flowchart LR
  REAR["Rear and side CMOS instances"] --> EXP["CAMR-Exposure sync trigger"]
  EXP --> ISP["CAMR-ISP per instance"]
  ISP --> CAL["CAMR-Intrinsics signed lens and extrinsic LUT"]
  ISP --> GMSL["CAMR-GMSL link CRC and frame pack"]
  CAL --> GMSL
  GMSL --> ZCU["ZCU-RL and ZCU-RR deserialisers"]
  ZCU --> ADI["ara::adi::sensoritf CameraDetectionsService"]
  ADI --> SVC["ECU-AD-SVC 360 stitch"]
  ADI --> BSM["ECU-AD-BSM and ECU-AD-PA"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> EXP
  HTR["CAMR-Heater lens defog"] --> ADI
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> EXP
```

Diagram D2 — Placement-gate and safe-state decision (traces `G2`, `G5`, `REQ-CAMR-SAF-002`, `REQ-CAMR-SAF-004`):

```mermaid
flowchart TD
  A["Rear or side optical frame"] --> B{"G2 short-reach analogue or coax rim?"}
  B -->|"yes"| C["Terminate at ZCU-RL or ZCU-RR"]
  B -->|"no"| D["Centralise at HPC"]
  C --> E{"G5 supplier certified front end?"}
  E -->|"yes"| F["Publish ISO 23150-13 and -20 per instance"]
  E -->|"no"| G["Private frame stream"]
  F --> H{"Instance phase extrinsic and CRC valid?"}
  G --> H
  H -->|"no"| X["Quarantine only affected instance and set kImplausible"]
  H -->|"yes"| I["Publish synced frames and health to SVC BSM PA"]
```

---
