# ECU-AD-TSR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-tsr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-tsr.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-TSR` is the **traffic-sign detection, classification and speed-limit semantic function** on `HPC-ADAS`, consuming front-camera frames/features from `ECU-AD-CAM-F` via `ZCU-FL` and map speed attributes from `ECU-AD-MAP`. It publishes a confidence-qualified `SpeedLimit` DDS topic to `ECU-AD-ACC` and `ECU-AD-PLN` plus an HMI sign service to `HPC-COCKPIT`. It has **no direct brake, steering or propulsion authority**: `ECU-AD-ACC` and `ECU-AD-PLN` arbitrate any speed adaptation, and the UN R152 AEBS / ADS mutual-exclusion interlock remains owned by `ECU-AD-DC`.

Working principle in one cycle: (1) `TSR-SignDet` ingests gPTP-stamped front-camera frames or ISO 23150-13 camera feature/detection signals and finds circular/rectangular sign candidate ROIs within the calibrated camera geometry; (2) `TSR-Classify` runs a bounded multi-class sign classifier with numerical confidence, sign plausibility (country/region sign catalogue, physical size and position) and supplementary plate/condition parsing *(assumption)*; (3) `TSR-ConfFilter` performs M-of-N temporal debounce, tracks sign persistence and distance, rejects physically impossible speed jumps, and chooses the conservative limit on disagreement or low confidence; (4) `TSR-MapCompare` reconciles the sign-derived limit with `ECU-AD-MAP` speed attributes (map priority vs sign priority by region *(assumption)*), publishes `SpeedLimit` DDS with QoS deadline/liveliness and E2E Profile 5, and exposes calibration/confidence diagnostics via UDS/DoIP.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-TSR` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | A misread speed limit must never by itself cause emergency braking; ACC/PLN arbitrate |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Front camera stays at `ZCU-FL`** (`ECU-AD-CAM-F`); `ECU-AD-TSR` consumes digital frames / ISO 23150-13 features | Minimises analogue loss; `ZCU-FL` supplies eFuse power and capture timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Primary placement: `HPC-ADAS` vision SoC partition** (`USER-49`, G3) | Needs shared gPTP timebase, NPU inference and proximity to `ECU-AD-MAP`, `ECU-AD-ACC` |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; TSR confidence is one input to `ECU-AD-ADS` ODD checks | Loss of TSR causes conservative speed fallback, not MRM by itself |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Front camera ISP SEooC at `ZCU-FL`; ISO 23150-13 / DDS boundary** | Preserves supplier ISP assumptions; raw GMSL2 frames are outside ISO 23150 |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `HPC-ADAS` vision SoC partition; front camera at `ZCU-FL` | Baseline catalogue |
| **SoC class** | Vision SoC with NPU/DSP inference accelerator and HSM *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Adaptive Platform (`ara::com` DDS `SpeedLimit`, SOME/IP HMI service, `ara::adi::sensoritf` optional camera feature ingress, `ara::diag`/UDS over DoIP); 1000BASE-T1/100BASE-T1 with 802.1AS gPTP, 802.1Qbv and MACsec | Baseline + standard mapping |
| **Power / thermal** | `ECU-AD-TSR` partition share 5–12 W cruise, up to 25 W peak *(illustrative)*; thermal derate reduces non-safety HMI overlays before reducing sign-detection runnables | *(illustrative)* |
| **Memory / compute** | Static ROI and track pools *(assumption: <=32 sign candidates, <=8 active speed-limit tracks)*; model weights hash-verified at boot; <=50 % steady NPU reservation to preserve FFI under DVFS *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for "no hazardous speed-limit over-read" safety requirement; ISO 21448:2022 SOTIF scenario argument for glare, occlusion, weather and adversarial signage; CAL 2 *(assumption)* for model/calibration signature protection | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: speed-limit sign and no-overtaking display to HMI and ACC *(assumption)* · `VAR-PSUV-001`: full sign catalogue, map reconciliation and ADS speed-advisory input *(assumption)* · `VAR-CVAN-001`: heavy-vehicle speed-limit and bridge/weight-sign profile *(assumption)*; unknown signed variant manifest inhibits TSR | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-TSR-001`, `HWE-TSR-001`, `REQ-TSR-IF-001`, `REQ-TSR-SAF-001`):

```mermaid
flowchart LR
  CAM["ECU-AD-CAM-F front camera"] -->|"GMSL2 frames or ISO 23150-13 features"| ZCU["ZCU-FL deserialiser"]
  ZCU -->|"Frame pool and gPTP capture stamp"| DET["TSR-SignDet"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> DET
  DET --> CLS["TSR-Classify"]
  MODEL["Signed model hash and region catalogue"] --> CLS
  CLS --> CF["TSR-ConfFilter"]
  CF --> MAPC["TSR-MapCompare"]
  MAP["ECU-AD-MAP speed attributes"] --> MAPC
  MAPC -->|"SpeedLimit DDS with QoS deadline"| ACC["ECU-AD-ACC and ECU-AD-PLN"]
  MAPC -->|"HMI sign service"| HMI["HPC-COCKPIT"]
  MAPC -->|"TSRHealth and low confidence"| DC["ECU-AD-DC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| CF
```

Diagram D2 — Recognition and conservative-limit decision (traces `G1`–`G5`, `REQ-TSR-SAF-002`, `REQ-TSR-FUN-003`):

```mermaid
flowchart TD
  A["Front camera frame with capture stamp"] --> B{"Camera health and timestamp OK?"}
  B -->|"no"| Z["Withdraw TSR limit and set U1A70 DTC"]
  B -->|"yes"| C{"Signed model hash and variant manifest valid?"}
  C -->|"no"| Z
  C -->|"yes"| D["TSR-SignDet ROI and TSR-Classify"]
  D --> E{"Classification confidence and physical plausibility OK?"}
  E -->|"no"| Y["Reject candidate and hold previous valid limit briefly assumption"]
  E -->|"yes"| F{"M of N temporal debounce passed?"}
  F -->|"no"| Y
  F -->|"yes"| G{"Sign and map speed attributes consistent?"}
  G -->|"no"| H["Select conservative minimum limit and flag conflict"]
  G -->|"yes"| I["Publish reconciled SpeedLimit"]
  H --> J["Publish conservative SpeedLimit and TSR_LOW_CONFIDENCE"]
  Y --> J
```

---
