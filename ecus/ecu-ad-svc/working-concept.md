# ECU-AD-SVC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-svc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-svc.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-SVC` is the **surround-view camera aggregation, calibration and 360-degree stitching function** that turns four to six perimeter camera feeds *(assumption)* into a calibrated bird's-eye / 360-degree display feed for `HPC-COCKPIT` and a calibrated camera-health / low-speed visual-context feed for `ECU-AD-PA`. Its display output is **advisory only (QM/ASIL-B display integrity declaration)**: a missing or distorted camera must never silently show a false free-space region; instead the affected sector is masked with an explicit occlusion indicator and a telltale is raised. It has **no direct brake or steering authority**, and it does not participate in the UN R152 AEBS / ADS mutual-exclusion interlock governed by `ECU-AD-DC`.

Working principle in one cycle: (1) `SVC-Deser` terminates GMSL2 / FPD-Link raw camera streams at the zone deserialisers (`ZCU-FL/FR/RL/RR`), validates link CRC/frame counter and latches hardware capture timestamps against `IEEE 802.1AS` gPTP; (2) `SVC-ISP` performs black-level correction, demosaic, lens distortion correction, exposure/white-balance harmonisation across cameras; (3) `SVC-ExtrinsicCal` loads signed intrinsic and extrinsic calibration from NvM/DID, verifies the calibration hash and rejects stale or mismatched vehicle-variant calibration; (4) `SVC-StitchDisplay` projects rectified views onto a common ground plane, blends seams with confidence weighting, draws dynamic occlusion masks for missing/degraded cameras, and publishes the `SurroundViewFrame` over SOME/IP to `HPC-COCKPIT` plus `CameraHealth` and, where enabled, ISO 23150-13 feature/detection-level camera objects via `ara::adi::sensoritf` to `ECU-AD-SF` / `ECU-AD-PA`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-SVC` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | Surround-view display is an advisory HMI function, not an emergency actuation path |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Raw camera coax terminates at `ZCU-FL/FR/RL/RR`** (`ECU-AD-CAM-F/R`); `ECU-AD-SVC` consumes deserialised digital frames | Minimises analogue loss and harness length; ZCUs supply eFuse power and capture stamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Hosted as `HPC-COCKPIT` / `HPC-ADAS` vision partition** (`USER-48`, G3) | Multi-camera stitching needs shared 802.1AS timebase, calibrated vehicle geometry and display proximity |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable** — display function degrades to masked sectors | No safety-island supervision needed for a non-actuating HMI feed |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Camera ISP / SEooC at rim; ISO 23150-13 / SOME/IP boundary to consumers** | Preserves supplier ISP assumptions of use; raw GMSL2/FPD-Link is outside ISO 23150 |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-COCKPIT` / `HPC-ADAS` vision SoC partition; camera deserialisers in `ZCU-FL/FR/RL/RR` | Baseline catalogue |
| **SoC class** | Vision SoC with multi-channel MIPI CSI-2 / GMSL deserialiser, ISP and GPU/DSP warp engine *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` SOME/IP for display frames, `ara::adi::sensoritf` non-platform service for optional ISO 23150-13 camera objects, `ara::diag`/UDS over DoIP); GMSL2/FPD-Link to deserialiser; 1000BASE-T1/100BASE-T1 backbone with 802.1AS gPTP, 802.1Qbv and MACsec | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-SVC` partition share 8–20 W cruise, up to 35 W peak *(illustrative)*; camera modules 2–4 W each *(illustrative)*; thermal derate reduces display frame rate before dropping calibration or health monitoring | *(illustrative)* |
| **Memory / compute** | Pre-allocated frame pool for 4–6 cameras x 2 frames *(assumption)*; fixed warp LUTs derived from signed calibration; <=50 % steady GPU/DSP reservation to preserve FFI under DVFS *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for "no misleading surround-view display representation" (display-integrity safety requirement under ISO 26262); QM for pure infotainment overlay; CAL 2 *(assumption)* for calibration-write authentication | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: 4-camera surround view, parking aid only *(assumption)* · `VAR-PSUV-001`: 6-camera high-resolution surround view + ISO 23150-13 object hints to `ECU-AD-PA` *(assumption)* · `VAR-CVAN-001`: wide-body geometry and trailer-aware calibration set *(assumption)*; unknown signed variant manifest inhibits stitched display | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-SVC-001`, `HWE-SVC-001`, `REQ-SVC-IF-001`, `REQ-SVC-SAF-001`):

```mermaid
flowchart LR
  C1["ECU-AD-CAM-F and ECU-AD-CAM-R modules"] -->|"GMSL2 FPD-Link raw frames"| ZCU["ZCU-FL FR RL RR deserialisers"]
  ZCU -->|"MIPI CSI-2 and gPTP capture stamp"| DES["SVC-Deser"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> DES
  DES --> ISP["SVC-ISP"]
  CAL["SVC-ExtrinsicCal signed calibration DID"] --> ISP
  ISP --> ST["SVC-StitchDisplay"]
  CAL --> ST
  ST -->|"SurroundViewFrame SOME/IP"| HMI["HPC-COCKPIT display"]
  ST -->|"CameraHealth and occlusion mask"| DC["ECU-AD-DC"]
  ST -->|"Low-speed visual context"| PA["ECU-AD-PA"]
  ST -->|"Optional ISO 23150-13 camera objects"| SF["ECU-AD-SF"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| ST
```

Diagram D2 — Stitch gate and safe-display decision (traces `G1`–`G5`, `REQ-SVC-SAF-002`, `REQ-SVC-FUN-004`):

```mermaid
flowchart TD
  A["Camera frames with capture stamp"] --> B{"G2 deserialiser CRC and frame counter OK?"}
  B -->|"no"| M["Mask affected sector and set U1A60 DTC"]
  B -->|"yes"| C{"G3 capture skew within 1 ms assumption?"}
  C -->|"no"| M
  C -->|"yes"| D{"G5 signed extrinsic and intrinsic hash valid?"}
  D -->|"no"| Z["Fail-silent stitched display and retain previous calibration"]
  D -->|"yes"| E{"ISP exposure and white balance converged?"}
  E -->|"no"| M
  E -->|"yes"| F["Project rectified views and blend seams"]
  F --> G{"All sectors covered and confidence OK?"}
  G -->|"yes"| H["Publish full 360-degree SurroundViewFrame"]
  G -->|"no"| M
  M --> I["Publish masked sectors with occlusion telltale"]
  Z --> I
```

---
