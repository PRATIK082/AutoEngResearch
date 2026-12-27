# ECU-AD-RC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-rc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-rc.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-RC` is the combined **front radar / front camera perception cluster** that turns two physically diverse sensor modalities into one time-aligned, integrity-protected front-object list. It is a *virtual ECU partition* on `HPC-ADAS`, fed by the `ECU-AD-FR` front radar head and `ECU-AD-CAM-F` front camera module via `ZCU-FL`, and it publishes an ISO 23150-compatible fused front-object stream to `ECU-AD-SF` (sensor fusion), `ECU-AD-CA` / `ECU-AD-CTRL` (independent safety supervisor) and `ECU-AD-DC` (sensor-health orchestration). It has **no direct brake or steering actuation authority**: all motion requests remain with D2 (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`) and D1 (`ECU-PT-VCU`), arbitrated through `SAFETY-ISLAND`.

Working principle in one cycle: (1) acquire radar chirps and camera frames stamped against the `IEEE 802.1AS` gPTP domain clock; (2) radar range/velocity FFT, CFAR detection, clustering and multi-object tracking; (3) camera ISP, distortion correction, exposure/white-balance control and 2D detection / lane-feature extraction; (4) project radar detections and camera boxes into a common vehicle coordinate frame using calibrated extrinsics, associate by gated Mahalanobis distance and publish the fused front-object list with covariance, existence probability and per-source degradation flags; (5) supervise timestamp validity, sensor health, E2E integrity, calibration hash and thermal state, and fail silent on the front-object output when the safety budget is violated.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-RC` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | `ECU-AD-RC` is a perception producer; its output is checked by an independent channel before any D2/D1 request is forwarded |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Sensor front-ends stay at `ZCU-FL`** (`ECU-AD-FR`, `ECU-AD-CAM-F`); `ECU-AD-RC` consumes Ethernet/serial digital streams only | Minimises analogue loss and harness length; `ZCU-FL` supplies eFuse power and hardware capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` ASIL-D partition** | Needs shared 802.1AS timebase, radar/camera cross-modal compute, NPU/DSP acceleration and calibrated extrinsics next to `ECU-AD-SF` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Shared**: `ECU-AD-RC` primary path on `HPC-ADAS`; degradation verdict cross-checked in `SAFETY-ISLAND` supervisor (`G4` split) | Single SoC compute/memory fault cannot silently freeze a stale front-object list into an AEB request |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Interface boundary at ISO 23150 / AUTOSAR `ara::adi::sensoritf`** | `ECU-AD-FR` and `ECU-AD-CAM-F` retain sensor SEooC assumptions; `ECU-AD-RC` integrates only through the standardised logical interface |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` (ASIL-D virtual ECU partition); sensor termination at `ZCU-FL` | Baseline catalogue |
| **SoC class** | ADAS SoC with DSP/MIMO-radar front-end interface, vision ISP/NPU accelerator and an on-die lockstep safety MCU *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS + SOME/IP, `ara::adi::sensoritf`, `ara::log`, `ara::diag`/UDS over DoIP); ASIL-D safety MCU runs AUTOSAR Classic RTE/CAN FD supervision; IEEE 802.1AS gPTP, 802.1Qbv, 802.1CB, MACsec on backbone | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-RC` partition share of `HPC-ADAS`: 25–45 W cruise, up to 120–250 W peak for the full HPC *(illustrative)*; front radar head 3–6 W and front camera 4–8 W *(illustrative)*; heatsink-cooled, thermal derate sheds non-safety NPU inference first while the safety MCU reserve is never throttled *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static allocation for safety runnables, bounded ring buffers for raw detections; <=60 % steady-state CPU/NPU reservation to preserve FFI under DVFS and thermal derate *(assumption)*; radar FFT buffer and camera frame pool sized for 1 frame + 1 pre-allocated spare *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-D *(illustrative)* for the front-object integrity and timeliness safety requirement, decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9 Clause 5 *(illustrative decomposition tuple pending HARA)* | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: front mono/stereo camera + long-range radar, L2 AEBS/ACC *(assumption)* · `VAR-PSUV-001`: full front radar + high-resolution camera + LiDAR-backed L3 ODD, redundant object channel *(assumption)* · `VAR-CVAN-001`: AEBS/BSIS parameter set with wider object corridor and heavier-vehicle braking envelopes *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-RC-IF-001`, `REQ-RC-SAF-001`):

```mermaid
flowchart LR
  RDR["ECU-AD-FR front radar MMIC and MCU"] -->|"RadarDetection and RadarObject over 100BASE-T1"| ZCU["ZCU-FL deserialiser and eFuse"]
  CAM["ECU-AD-CAM-F front camera module"] -->|"GMSL2 frames and capture stamp"| ZCU
  ZCU -->|"ISO 23150 logical interface and gPTP"| RCP["ECU-AD-RC HPC-ADAS ASIL-D partition"]
  RCP -->|"FrontObjectList DDS"| SF["ECU-AD-SF world model"]
  RCP -->|"SensorHealth and degradation mask"| DC["ECU-AD-DC"]
  RCP -->|"Independent plausibility input"| ISL["SAFETY-ISLAND ECU-AD-CA and ECU-AD-CTRL"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] -->|"802.1AS timebase"| ZCU
  TSYNC -->|"802.1AS timebase"| RCP
  PWR["ECU-EN-EFUSE and cooling"] -->|"Independent safety supply and derate gate"| RCP
  RCP -->|"UDS over DoIP"| DEM["ECU-SY-DEM and tester"]
```

Diagram D2 — Placement-gate and safe-state decision (traces `G1`–`G5`, `REQ-RC-SAF-002`, `REQ-RC-SAF-004`):

```mermaid
flowchart TD
  A["Sensor input at ZCU-FL"] --> B{"G2 analogue or RF front-end?"}
  B -->|"yes"| B1["Keep ECU-AD-FR and ECU-AD-CAM-F at ZCU-FL"]
  B -->|"no"| C{"G3 cross-modal compute and shared timebase?"}
  C -->|"yes"| C1["Host ECU-AD-RC on HPC-ADAS"]
  C -->|"no"| D["Return to sensor-rim allocation"]
  C1 --> E{"G4 ASIL-D independent evaluator required?"}
  E -->|"yes"| E1["Cross-check output in SAFETY-ISLAND"]
  E -->|"no"| F{"G5 certified supplier front-end?"}
  E1 --> F
  F -->|"yes"| F1["Integrate via ISO 23150 secured gateway"]
  F -->|"no"| G["Expose FrontObjectList to ECU-AD-SF"]
  F1 --> G
  G --> H{"Timebase E2E calibration and plausibility all OK?"}
  H -->|"yes"| I["Publish fused front objects"]
  H -->|"no"| J["Fail-silent output set DEGRADED_PERCEPTION and report DTC"]
```

---
