# ECU-IF-HUD Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-IF-HUD` generates the driver-visible head-up projection: a microdisplay (DMD or LCoS class *(illustrative)*) is illuminated by a high-brightness LED/laser-phosphor light engine, expanded and folded by freeform optics, and coupled through the windshield or combiner into the driver eyebox to form a virtual image at a defined virtual-image distance (VID). In AR-HUD variants, world-referenced cues (take-over alerts, lane/path guidance, navigation arches, forward-collision markers) are registered to the exterior scene using ego pose, lane geometry, object lists and driver eye position. The ECU is **not an actuation path**: it never commands steering, braking or propulsion; it is a safety-relevant *presentation* channel whose hazard is misleading, missing, frozen or misregistered driver information.

Safety-relevant overlay rendering is allocated to the `HPC-COCKPIT` safety partition / safety island *(illustrative ASIL-B)*, while media, theme and non-safety content run as QM guests. A unidirectional vehicle-state bridge and hypervisor MMU/IOMPU isolation enforce freedom from interference (FFI) per ISO 26262-3:2018 [R5] and ISO 26262-9:2018 [R6]. Panel liveness and a direct fail-safe pattern channel bypass the QM compositor so that a frozen frame or black screen cannot suppress mandatory warnings (`SAF-IF-003`, `IF-IF-003`).

### 1.1 Placement gate evaluation (G1-G5)

| Gate | Question (baseline) | Applicability to `ECU-IF-HUD` | Decision |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | AR overlay is *(illustrative ASIL-B)* with *(illustrative 200 ms)* FTTI; no closed-loop actuator driven by this ECU | **Not triggered** *(assumption pending OEM HARA)* |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | Optical/thermal front-end is physically co-located with the upper cockpit module; no zone-local actuator rim on this ECU | **Not primary**; local ambient sensor and LED driver are board-level peripherals *(assumption)* |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign or ADAS planning? | AR registration consumes cross-zone fusion/graphics; map/theming and OTA originate in HPC/cockpit services | **Active** |
| `G4` | Safety redundancy or OEM variant portability required? | Independent power/clock supervisor, direct fail-safe panel pattern and variant portability across CEV/PSUV/CVAN | **Active** |
| `G5` | Legacy supplier black-box algorithm with certified ASIL? | Baseline uses an in-house calibrated optical LUT; would activate if a certified legacy optical-distortion black box were carried over | **Not triggered** *(assumption)* |

**Effective placement:** `G3+G4` — `HPC-COCKPIT` safety partition with local optical/thermal hardware front-end, matching the master catalogue and D5 §6 row for `ECU-IF-HUD`.

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Allocation | Basis / marker |
|---|---|---|
| Host / runtime | `HPC-COCKPIT` safety partition; optional discrete optical-driver board in the upper instrument panel *(assumption)* | Master catalogue `ECU-IF-HUD`; D5 §6 |
| SoC class | Graphics SoC + independent safety island (GPU/DPU for warp and compositing, lockstep safety MCU for E2E/liveness/thermal guard) *(illustrative)* | Master catalogue "Graphics SoC"; D5 §6 |
| Software stack | AUTOSAR AP `ara::com` (SOME/IP + SOME/IP-SD, E2E), `ara::diag` (UDS over DoIP; SOVD over HTTPS/TLS), `ara::ucm`; safety-island AUTOSAR CP or bare-metal supervisor *(illustrative)*; GMSL2 inner link to optical head *(illustrative)* | AUTOSAR AP R24-11 [R7][R8][R9]; D5 `IF-IF-001`/`DIAG-IF-001` |
| Safety allocation | ASIL-B *(illustrative)* AR warning overlay and safe-state supervision; QM for theme/media overlays | D5 `SAF-IF-001`; ISO 26262-3:2018 [R5] |
| Power envelope | Nominal 8-15 W steady projection; peak 25 W during high-ambient full-white luminance; sleep < 0.5 W shared with `HPC-COCKPIT` *(illustrative / assumption)* | D5 `ENV-IF-004` *(assumption)* |
| Thermal envelope | Light-engine junction limit 105 degC *(illustrative)*; derate begins at 85 degC *(illustrative)*; hard optical shutoff above 100 degC *(illustrative)*; ISO 16750 / LV 124 thermal and transient immunity | D5 `ENV-IF-003`; ISO 16750 / LV 124 baseline |
| Optical verification envelope | Virtual-image geometry, eyebox, luminance, contrast, uniformity, distortion, aberration, ghosting measured per SAE J1757-2 and ISO/TS 21957:2023; ISO 15008 dynamic-display legibility used as design guidance only because it excludes superimposed HUD imagery | SAE J1757-2 [R3]; ISO/TS 21957:2023 [R4]; ISO 15008:2017 [R2] |

### 1.3 Variant applicability

| Variant | HUD content | Optical / thermal configuration *(assumption)* | Gate / coding trace |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | HUD **disabled** in baseline catalogue/D5 `VAR-IF-001`; cluster retains all tell-tales | Optical module not fitted; safety-island failsafe path routes all warnings to `ECU-IF-IC` | `VAR-IF-001`, `VAR-IF-004` |
| `VAR-PSUV-001` (premium SUV) | Full AR-HUD enabled: take-over cues, AR path guidance, navigation, cluster-consistent tell-tales | Wide-FOV windshield AR optical unit, eye-tracking registration, dual-zone dimming *(illustrative)* | `VAR-IF-002` |
| `VAR-CVAN-001` (commercial van) | HUD **disabled** per D5 `VAR-IF-003`; reduced map/audio content on centre display | No windshield AR option; commercial-vehicle eyebox constraint excluded from passenger-car HUD scope *(assumption)* | `VAR-IF-003`, ISO/TS 21957:2023 scope [R4] |

### 1.4 Diagram 1 — Vehicle-to-optical-path context (`flowchart`)

```mermaid
flowchart TD
  V["Vehicle and driver"] --> ADAS["HPC-ADAS and ECU-AD-DMS"]
  V --> AMB["Ambient light and windshield"]
  ADAS --> CGW["ECU-NW-CGW and unidirectional bridge"]
  CGW --> HPC["HPC-COCKPIT safety partition"]
  HPC --> E2E["SWC-IF-HUD-E2ELIVE"]
  E2E --> SAFAR["SWC-IF-HUD-SAFAR"]
  E2E --> OPTREG["SWC-IF-HUD-OPTREG"]
  AMB --> DIM["SWC-IF-HUD-DIMTHM"]
  SAFAR --> COMPOSITE["Safety compositor and warp"]
  OPTREG --> COMPOSITE
  COMPOSITE --> GMSL["GMSL2 inner display link"]
  GMSL --> ENGINE["Microdisplay and LED light engine"]
  DIM --> ENGINE
  ENGINE --> OPTICS["Freeform mirror and windshield combiner"]
  OPTICS --> EYE["Driver eyebox and virtual image"]
  E2E --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
  E2E --> AUDIO["ECU-IF-AUD chime fallback"]
```

Diagram 1 traces `DOM` / `SYS.1` intent through `SYS.2` / `HWE` boundaries into the four `SWE.2` SWCs and the optical actuator. Source requirements: `FR-IF-001`, `SAF-IF-001`, `SAF-IF-003`, `IF-IF-002`, `IF-IF-003`.

---
