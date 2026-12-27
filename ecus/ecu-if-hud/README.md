# ECU-IF-HUD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-hud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md).

# ECU-IF-HUD — Head-Up Display / AR-HUD ECU Deep Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Canonical ID:** `ECU-IF-HUD` (USER-35)  
**Domain:** D5 — Infotainment, Connectivity & HMI  
**Level coverage:** `DOM`, `SYS.1`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [G1-G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)

**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.

---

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

## 2. Use-Case Catalogue (`UC-IF-HUD-*`)

| Use case ID | Actor / trigger | Primary IDs | Supporting IDs | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-IF-HUD-001` | KL30 wake / ignition-on; cold start | `ECU-IF-HUD`, `ECU-IF-CDC` | `ECU-EN-PWR`, `ECU-IF-IC` | Safety island and direct fail-safe pattern pass self-test before any QM surface is projected; optical LUT CRC verified *(assumption order)* | `PERF-IF-004`, `SAF-IF-002`, `DIAG-IF-003` |
| `UC-IF-HUD-002` | ADAS take-over request / MRM state | `ECU-IF-HUD`, `HPC-ADAS` | `ECU-IF-IC`, `ECU-IF-AUD`, `ECU-SY-SAFE` | E2E-valid AR take-over cue rendered within FTTI *(illustrative 200 ms)*; cluster tell-tale and chime accompany it | `FR-IF-001`, `SAF-IF-001`, `PERF-IF-001` |
| `UC-IF-HUD-003` | Active route guidance / lane path display | `ECU-IF-HUD`, `ECU-IF-NAV` | `ECU-AD-LKA`, `ECU-AD-DMS` | World-registered path ribbon and turn cue aligned to lane and ego pose; cue suppressed if registration confidence invalid | `FR-IF-001`, `IF-IF-002`, `ENV-IF-003` |
| `UC-IF-HUD-004` | Compositor black screen or frozen frame | `ECU-IF-HUD`, `ECU-IF-DISP` | `ECU-IF-IC`, `ECU-SY-DEM` | Safety island bypasses QM compositor, drives direct fail-safe pattern or blanks projection, and requests acoustic warning | `SAF-IF-003`, `IF-IF-003`, `DIAG-IF-003` |
| `UC-IF-HUD-005` | Sunlight transition, tunnel entry, night glare or thermal rise | `ECU-IF-HUD` | `ECU-BD-RLS`, `ECU-IF-CDC` | Closed-loop luminance tracks ambient with night glare clamp and thermal derate ladder; no sudden distraction *(illustrative)* | `PERF-IF-003`, `ENV-IF-003`, `ENV-IF-004` |
| `UC-IF-HUD-006` | Windshield replacement, body repair or eye-position drift | `ECU-IF-HUD` | `ECU-AD-DMS`, `ECU-SY-DEM` | Optical distortion LUT / registration re-qualified via authenticated workshop routine; stale calibration disables AR registration while retaining flat tell-tales | `DIAG-IF-004`, `SEC-IF-002`, `IF-IF-003` |
| `UC-IF-HUD-007` | Tester diagnostics or OTA A/B switch | `ECU-IF-HUD`, `ECU-SY-OTA` | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-NW-DIAG` | Authenticated UDS/SOVD read of DTC, DID and calibration fingerprint; staged update gated by `PARK` with rollback preserving the safety projection | `SEC-IF-003`, `DIAG-IF-001`, `VAR-IF-004` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

All numeric thresholds, ASIL allocations, FTTI values, memory/CPU budgets, calibration tolerances and DTC numbers not directly quoted from a cited standard are marked *(illustrative)* or *(assumption)*. `[R1]`-`[R11]` resolve in `## References` with `accessed 2026-12-26`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `FR-HUD-001` | The ECU shall render E2E-valid safety warnings and AR take-over cues with deterministic priority arbitration across safety, guidance and comfort overlays | `FR-IF-001`; ISO 15005:2017 dialogue management principles [R1] | ATP HIL warning matrix; priority inversion injection; driver-visible capture | `ECU-IF-HUD`; `FR-IF-001` |
| `FR-HUD-002` | The ECU shall register world-referenced AR objects to the exterior view using ego pose, lane geometry and driver eye position, and shall suppress registration when plausibility fails | `UC-IF-HUD-003`; ISO/TS 21957:2023 HUD image geometry [R4]; SAE J1757-2 distortion/ghosting methods [R3] | ATP optical bench and static/dynamic field assessment; SOTIF low-confidence injection | `ECU-IF-HUD`; `FR-IF-001` |
| `FR-HUD-003` | The ECU shall control projection luminance as a function of ambient illumination and vehicle power mode, and shall preserve mandatory warning legibility during derate | ISO 15008:2017 legibility context [R2] *(design guidance only; HUD excluded from its scope)*; SAE J1757-2 luminance/contrast methods [R3] | STP sunlight-to-tunnel ramp test; luminance and contrast measurement per SAE J1757-2 | `ECU-IF-HUD`; `FR-IF-001`, `ENV-IF-003` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `PERF-HUD-001` | Safety warning onset from E2E-valid producer packet to projected photon shall be below 20 ms *(illustrative)* and within the OEM FTTI *(illustrative 200 ms; assumption)* | `PERF-IF-001`, `SAF-IF-001` | STP worst-case CPU/GPU-load HIL photometric onset measurement | `ECU-IF-HUD`; `PERF-IF-001` |
| `PERF-HUD-002` | AR registration warp update shall run at 60 Hz *(illustrative)* with end-to-end pose-to-photon latency below 50 ms *(illustrative)* | Baseline AR-HUD envelope *(illustrative)* | STP pose-stimulation latency sweep; frame-drop counter audit | `ECU-IF-HUD`; `IF-IF-002` |
| `PERF-HUD-003` | Luminance closed-loop settle time after a step ambient change shall be below 300 ms *(illustrative)*; thermal derate shall act before hard optical shutoff *(assumption)* | Baseline dimming envelope *(illustrative)* | STP ambient step and thermal-chamber derate ramp | `ECU-IF-HUD`; `PERF-IF-003`, `ENV-IF-003` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `SAF-HUD-001` | Safety Goal `SG-D5-001` allocation: the HUD shall present mandatory warnings and AR take-over cues within the allocated FTTI *(illustrative ASIL-B, 200 ms FTTI)* without misleading registration | ISO 26262-3:2018 HARA and Safety Goal [R5]; `SAF-IF-001` | ATP + FTA/HIL fault-injection campaign including misregistration and missing cue | `ECU-IF-HUD`; `SAF-IF-001` |
| `SAF-HUD-002` | Every `ar_overlay`, `tell-tale_req`, `mrm_state` and `ego_pose` packet shall carry E2E CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall hold the last valid safety cue or enter a defined fail-safe default and report a Dem event | ISO 26262-9:2018 ASIL-oriented analyses [R6]; AUTOSAR AP E2E protocol layer [R8]; `SAF-IF-002` | STP CRC/counter/deadline injection on SOME/IP and CAN FD gateway | `ECU-IF-HUD`; `SAF-IF-002` |
| `SAF-HUD-003` | On frame-liveness timeout, black screen or GMSL2 link loss, the safety island shall bypass the QM compositor, drive a direct fail-safe pattern or blank the projection, and request an acoustic warning; FFI shall be demonstrated by MMU/IOMPU and budgeted GPU/CPU isolation | `SAF-IF-003`, `SAF-IF-004`, `IF-IF-003`; ISO 26262-9:2018 coexistence criteria [R6] | STP compositor hang, link-cut, resource-starvation and IOMPU violation tests | `ECU-IF-HUD`; `SAF-IF-003`, `SAF-IF-004` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `SEC-HUD-001` | Optical calibration LUT, distortion table and variant coding shall be integrity-protected and written only under authenticated `0x2E`/`0x31` with `0x29` SecureAccess; any authentication failure shall lock calibration updates and log a gPTP-stamped security event | `SEC-IF-005`, `VAR-IF-004`; ISO/SAE 21434:2021 TARA [R10]; UN R155 [R11] | STP unauthorized calibration write, LUT tamper and audit-log integrity test | `ECU-IF-HUD`; `SEC-IF-005`, `VAR-IF-004` |
| `SEC-HUD-002` | SOME/IP service offers for HUD overlay and calibration shall be restricted to a firewall allowlist with MACsec on the backbone; no QM guest shall gain a direct route to the safety-island fail-safe channel | `SEC-IF-002`; AUTOSAR AP R24-11 `ara::com` [R7] | STP rogue SOME/IP-SD injection and MACsec key-rollover test | `ECU-IF-HUD`; `SEC-IF-002` |
| `SEC-HUD-003` | A/B HUD software and calibration packages shall be authenticated by UCM, version-reported with RXSWIN, validated on boot and rolled back to a known functional state on measured-boot failure | `SEC-IF-004`; AUTOSAR AP UCM [R9]; UN R156 [R12] | STP signed/unsigned package, interrupted flash and rollback test | `ECU-IF-HUD`; `SEC-IF-004` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `DIAG-HUD-001` | The HUD SoftwareCluster shall expose UDS ISO 14229-1 services over DoIP ISO 13400-2 and SOVD over HTTPS/TLS where AP is present, with per-cluster diagnostic addressing | AUTOSAR AP R24-11 SWS Diagnostics [R8]; `DIAG-IF-001` | ITP+STP UDS/SOVD conformance and multi-cluster addressing test | `ECU-IF-HUD`; `DIAG-IF-001` |
| `DIAG-HUD-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `power_mode`, `veh_speed`, `ambient_lux`, `led_temp` and `gmsl2_link_state` *(illustrative snapshot set)* | `DIAG-IF-002`; AUTOSAR AP DM [R8] | ITP fault-latch, snapshot and ageing test | `ECU-IF-HUD`; `DIAG-IF-002` |
| `DIAG-HUD-003` | Routine Control `0x31` (distortion self-test, registration calibration, luminance sweep, thermal derate verification) shall abort when safety-relevant drive state is active *(assumption)*; `0x85` shall never suppress ASIL-B warning events | `DIAG-IF-004`; AUTOSAR AP DM session/security gating [R8] | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-HUD`; `DIAG-IF-004` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `VAR-HUD-001` | `VAR-CEV-001` shall omit the HUD optical front-end and suppress all HUD service offers; `VAR-CVAN-001` shall likewise disable HUD | `VAR-IF-001`, `VAR-IF-003` | ATP variant-matrix BOM and service-offer audit | `ECU-IF-HUD`; `VAR-IF-001`, `VAR-IF-003` |
| `VAR-HUD-002` | `VAR-PSUV-001` shall enable full AR-HUD content with wide-FOV optical LUT, eye-tracking registration and thermal derate ladder *(assumption)* | `VAR-IF-002` | ATP full-feature functional coverage run | `ECU-IF-HUD`; `VAR-IF-002` |
| `VAR-HUD-003` | Variant coding and optical LUT selection shall be stored in dual-bank memory with authenticated `0x2E` writes and bound to the vehicle RXSWIN record | `VAR-IF-004`; UN R156 [R12] | STP unauthorized-write rejection and power-cut-during-write test | `ECU-IF-HUD`; `VAR-IF-004` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `IF-HUD-001` | Service-oriented HUD communication shall use SOME/IP + SOME/IP-SD over `ara::com` events/fields with network byte order and an independent E2E protocol layer; S2S translation shall be used where signal bridging is configured | AUTOSAR AP R24-11 SW Architecture [R7]; Communication Management E2E [R8]; `IF-IF-001` | ITP SOME/IP-SD, wire byte-order and transport-fault test | `ECU-IF-HUD`; `IF-IF-001` |
| `IF-HUD-002` | Safety HMI signals (`ar_overlay`, `tell-tale_req`, `mrm_state`, `ego_pose`, `eye_position`) shall carry CRC, rolling counter and deadline supervision; GMSL2 inner link shall expose `gmsl2_link_state` and frame-liveness | `IF-IF-002`, `SAF-IF-002` | ITP bus-level E2E golden vectors and GMSL2 link-cut test | `ECU-IF-HUD`; `IF-IF-002` |
| `IF-HUD-003` | Physical units shall be `km/h` for `veh_speed`, `deg` for `yaw_rate`, `lux` for `ambient_lux`, `degC` for `led_temp` and `m` for `virtual_image_distance`, with explicit big-endian multi-byte encoding *(assumption)* | `IF-IF-005` *(assumption)*; ISO/TS 21957:2023 HUD geometry vocabulary [R4] | ITP signal-unit conformance and byte-order golden-vector test | `ECU-IF-HUD`; `IF-IF-005` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical / D5 IDs |
|---|---|---|---|---|
| `ENV-HUD-001` | HUD electronic and optical assemblies shall meet vehicle EMC type approval and electrical-disturbance immunity (UN R10; ISO 16750 / LV 124 load-dump and transients) | `ENV-IF-001`; UN R10 and ISO 16750 / LV 124 baseline | STP EMC chamber and load-dump bench test | `ECU-IF-HUD`; `ENV-IF-001` |
| `ENV-HUD-002` | Light-engine junction temperature limit 105 degC *(illustrative)* shall be enforced by on-die sensors, derate at 85 degC *(illustrative)* and eFuse coordination; optical luminance and chromaticity sweep shall be verified under simulated high ambient illumination | `ENV-IF-003`; SAE J1757-2 optical-metrology methods [R3] | STP thermal-chamber derate/shutdown and optical ambient-sweep test | `ECU-IF-HUD`; `ENV-IF-003` |
| `ENV-HUD-003` | Cranking below 12 V *(illustrative)* shall shed HUD brightness before cluster tell-tales and eCall, while sleep power stays below 0.5 W for the shared `HPC-COCKPIT` domain *(assumption)* | `ENV-IF-004` *(illustrative / assumption)* | STP crank-dip load-shed and quiescent-current test | `ECU-IF-HUD`; `ENV-IF-004` |

---

## 4. V-Model Chain and Paired Verification

### 4.1 Eight-level derivation chain (`DOM` -> `SWE.4`)

| Level | Chain ID | Work product / design statement | Trace to canonical / D5 IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-ECU-IF-HUD-001` | Domain intent: present safety-relevant driver warnings and AR guidance with FFI from QM media; conform to dialogue ergonomics and HUD optical metrology; no propulsion/braking authority | `ECU-IF-HUD`; `UC-IF-HUD-001`..`007` | `**Status**: Approved` DOM review | `ATP-HUD-001` |
| `SYS.1` | `SYS1-HUD-001` | Vehicle-level Safety Goal `SG-D5-001` *(illustrative ASIL-B, 200 ms FTTI)*, ISO 15005 dialogue principles [R1], ISO 15008 design guidance [R2], HUD visibility framework ISO/TS 21957:2023 [R4] | `ECU-IF-HUD`; `SAF-IF-001` | `**Status**: Approved` SYS.1 review + HARA | `ATP-HUD-002` |
| `SYS.2` | `SYS2-HUD-001` | TSR/FTTI allocation, `G3+G4` host placement, E2E safety channel, unidirectional vehicle-state bridge, direct fail-safe panel path, power-shed order *(illustrative)* | `ECU-IF-HUD`; `SYS2-IF-001` | `**Status**: Approved` SYS.2 review + TARA | `STP-HUD-001` |
| `HWE` | `HWE-HUD-001` | Microdisplay and LED/laser-phosphor engine, freeform optics, GMSL2 deserialiser, ambient/thermal sensors, safety-island power/clock supervisor, eFuse, eyebox camera interface *(illustrative)* | `ECU-IF-HUD`; `HWE-IF-001` | `**Status**: Approved` HWE review | `STP-HUD-002` |
| `SWE.1` | `SWE1-HUD-001` | SSR: E2E CRC/counter/deadline, registration plausibility, warning priority, frame liveness, luminance/thermal derate, authenticated calibration, Dem reporting and snapshots | `ECU-IF-HUD`; `SWE1-IF-001` | `**Status**: Approved` SWE.1 review | `STP-HUD-003` |
| `SWE.2` | `SWE2-HUD-001` | Four SWC partitions (`OPTREG`, `SAFAR`, `DIMTHM`, `E2ELIVE`), `ara::com` ports, safety-island proxy, `ara::diag` DM instance, runnable scheduling and CPU/GPU budgets *(illustrative)* | `ECU-IF-HUD`; `SWE2-IF-001` | `**Status**: Approved` SWE.2 review | `ITP-HUD-001` |
| `SWE.3` | `SWE3-HUD-001` | Module design: distortion-LUT interpolator, AR registration confidence gate, priority arbiter, dimming state machine, thermal derate ladder, E2E/liveness supervisor; error codes and return contracts | `ECU-IF-HUD`; `SWE3-IF-001` | `**Status**: Approved` SWE.3 review | `UTP-HUD-001` |
| `SWE.4` | `SWE4-HUD-001` | Code-level constructs: static allocation, bounded loops, explicit initialization, dual-inverted safety enable storage, E2E guard before photon output, MISRA C:2025 and CERT C compliance | `ECU-IF-HUD`; `SWE4-IF-001` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-HUD-002` |

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-HUD-001` | `DOM` | Validate use cases, variant applicability and ISO 15005 / ISO/TS 21957 scope [R1][R4] | CEV/PSUV/CVAN matrix; negative propulsion-authority check | `**Status**: Approved` |
| `ATP-HUD-002` | `SYS.1` | Validate vehicle-visible warning matrix, dialogue priority and AR registration plausibility | Take-over cue onset; low-confidence AR suppression; driver-visible capture | `**Status**: Approved` |
| `STP-HUD-001` | `SYS.2` | Validate host placement, FFI, E2E, supply shedding and fail-safe interlock | CRC/counter/deadline injection; IOMPU violation; crank dip; compositor hang | `**Status**: Approved` |
| `STP-HUD-002` | `HWE` | Validate board-level optical, thermal and link mechanisms | GMSL2 link cut; LED overtemp; high-ambient luminance/contrast per SAE J1757-2 [R3] | `**Status**: Approved` |
| `STP-HUD-003` | `SWE.1` | Validate SSR conformance including authenticated calibration, MACsec allowlist and UCM rollback | Tampered LUT; rogue SOME/IP-SD; interrupted A/B update; snapshot readback | `**Status**: Approved` |
| `ITP-HUD-001` | `SWE.2` | Validate SWC integration over `ara::com`, E2E, GMSL2 and diagnostic servers | SOME/IP-SD failover; E2E golden vectors; DM multi-cluster addressing [R8] | `**Status**: Approved` |
| `UTP-HUD-001` | `SWE.3` | Validate module state machines, LUT boundary interpolation, priority ties and derate ladder | Counter wrap; LUT out-of-range; priority tie; eye-position stale | `**Status**: Approved` |
| `UTP-HUD-002` | `SWE.4` | Validate defensive C/C++ units, dual-inverted safety enables and bounded loops | Bit-flip injection; short-frame input; MISRA/CERT static-analysis clean report | `**Status**: Approved` |

### 4.3 Diagram 2 — V-Model trace chain and approval gates (`flowchart`)

```mermaid
flowchart LR
  DOM["DOM CH-ECU-IF-HUD-001"] --> ATP["ATP-HUD-001"]
  DOM --> SYS1["SYS.1 SYS1-HUD-001"]
  SYS1 --> ATP2["ATP-HUD-002"]
  SYS1 --> SYS2["SYS.2 SYS2-HUD-001"]
  SYS2 --> STP1["STP-HUD-001"]
  SYS2 --> HWE["HWE HWE-HUD-001"]
  HWE --> STP2["STP-HUD-002"]
  HWE --> SWE1["SWE.1 SWE1-HUD-001"]
  SWE1 --> STP3["STP-HUD-003"]
  SWE1 --> SWE2["SWE.2 SWE2-HUD-001"]
  SWE2 --> ITP["ITP-HUD-001"]
  SWE2 --> SWE3["SWE.3 SWE3-HUD-001"]
  SWE3 --> UTP1["UTP-HUD-001"]
  SWE3 --> SWE4["SWE.4 SWE4-HUD-001"]
  SWE4 --> UTP2["UTP-HUD-002"]
```

### 4.4 Traceability discipline

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Implementation tasks cite concrete requirement IDs (`FR-HUD-*`, `SAF-HUD-*`, etc.) rather than free-text directives, satisfying the `Implements`-directive guard. Local-only toolchain directories are referenced as plain code only and never linked from published Markdown.

---

## 5. Per-SWC Design

### 5.1 SWC partition overview and refinement mapping

The four SWCs below refine the three D5 §6 placeholder names (`SWC-IF-HUD-AR`, `SWC-IF-HUD-E2E`, `SWC-IF-HUD-PANELLIVE`): `SWC-IF-HUD-AR` splits into `SWC-IF-HUD-OPTREG` and `SWC-IF-HUD-SAFAR`; `SWC-IF-HUD-E2E` and `SWC-IF-HUD-PANELLIVE` combine into `SWC-IF-HUD-E2ELIVE`; `SWC-IF-HUD-DIMTHM` is added for the light-engine control and thermal supervision path *(illustrative engineering refinement)*.

| SWC ID | Responsibility | ASIL *(illustrative)* | Host partition | Primary cycle *(illustrative)* | D5 trace |
|---|---|---|---|---|---|
| `SWC-IF-HUD-OPTREG` | Optical / distortion calibration, eyebox parallax and AR world registration | ASIL-B (registration gate), QM (cosmetic warp) | Safety partition + GPU/DPU | 16.7 ms (60 Hz) | `FR-IF-001`, `IF-IF-002` |
| `SWC-IF-HUD-SAFAR` | Safety warning rendering, priority arbitration and AR path guidance | ASIL-B | Safety island / safety partition | Event + 10 ms cyclic | `FR-IF-001`, `SAF-IF-001` |
| `SWC-IF-HUD-DIMTHM` | Brightness / dimming closed loop and thermal supervision | ASIL-B (thermal guard), QM (comfort dimming) | Safety island + board driver | 20 ms | `ENV-IF-003`, `ENV-IF-004` |
| `SWC-IF-HUD-E2ELIVE` | E2E gate, frame liveness, direct fail-safe channel and Dem reporting | ASIL-B | Independent safety island | 5 ms + hardware watchdog | `SAF-IF-002`, `SAF-IF-003`, `IF-IF-003` |

### 5.2 Diagram 3 — AUTOSAR SWC architecture (`flowchart`)

```mermaid
flowchart TD
  subgraph AP["AUTOSAR AP safety partition"]
    COM["ara::com SOME/IP and E2E"]
    DM["ara::diag DM UDS and SOVD"]
    UCM["ara::ucm package handling"]
    OPT["SWC-IF-HUD-OPTREG"]
    SAF["SWC-IF-HUD-SAFAR"]
    DIM["SWC-IF-HUD-DIMTHM"]
    DPU["GPU and warp DPU"]
  end
  subgraph ISLAND["Safety island independent power and clock"]
    E2E["SWC-IF-HUD-E2ELIVE"]
    FS["Direct fail-safe pattern generator"]
    WDT["Hardware watchdog and eFuse"]
  end
  COM --> E2E
  COM --> SAF
  COM --> OPT
  DM --> OPT
  DM --> DIM
  UCM --> E2E
  E2E --> SAF
  E2E --> DIM
  E2E --> FS
  OPT --> DPU
  SAF --> DPU
  DIM --> WDT
  DPU --> GMSL["GMSL2 link"]
  FS --> GMSL
  WDT --> GMSL
  GMSL --> PANEL["Optical head and microdisplay"]
```

Diagram 3 realises `SWE.2` (`SWE2-HUD-001`) and the `SAF-IF-004` FFI boundary: the direct fail-safe generator sits behind the independent safety island, not in the QM guest.

---

### 5.3 SWC-IF-HUD-OPTREG — Optical / Distortion Calibration & Registration

### 5.3.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  IN["Ego pose, lane geometry, eye position"] --> PRE["Plausibility and age check"]
  CAL["Dual-bank distortion LUT and windshield ID"] --> CRC["LUT integrity check"]
  CRC --> WARP["Perspective and wedge distortion warp"]
  PRE --> REG["AR anchor registration"]
  WARP --> REG
  REG --> CONF["Registration confidence gate"]
  CONF --> OUT["World-locked AR geometry to SAFAR"]
  CONF --> DEM["Dem event on invalid calibration"]
```

### 5.3.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  START["Registration cycle"] --> LUT{"LUT CRC and version valid"}
  LUT -->|"no"| FALL["Disable AR registration"]
  LUT -->|"yes"| AGE{"Pose and eye age within budget"}
  AGE -->|"no"| FALL
  AGE -->|"yes"| CONF{"Registration confidence above threshold"}
  CONF -->|"no"| FALL
  CONF -->|"yes"| CLIP{"Anchor inside eyebox and FOV"}
  CLIP -->|"no"| SUPP["Clip or suppress off-eyebox anchor"]
  CLIP -->|"yes"| PUB["Publish AR geometry"]
  FALL --> FLAT["Allow flat tell-tales only"]
```

### 5.3.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant DMS as ECU-AD-DMS
  participant COM as ara::com
  participant OREG as SWC-IF-HUD-OPTREG
  participant DEM as ECU-SY-DEM
  ADAS->>COM: ego_pose and lane_geometry
  DMS->>COM: eye_position
  COM->>OREG: E2E checked inputs
  OREG->>OREG: verify dual-bank LUT CRC
  alt calibration valid and confidence ok
    OREG->>COM: ar_geometry world locked
  else stale pose or LUT mismatch
    OREG->>DEM: report calibration or plausibility event
    OREG->>COM: ar_registration_valid false
  end
```

### 5.3.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Uncalibrated" as UNC
  state "LUT self-test" as TEST
  state "Registered AR" as REG
  state "Flat-only degraded" as FLAT
  state "Calibration fault" as FAULT
  [*] --> UNC
  UNC --> TEST : ignition on or windshield coding change
  TEST --> REG : LUT CRC ok and optical check ok
  TEST --> FAULT : LUT CRC mismatch
  REG --> FLAT : pose stale or confidence low
  REG --> FAULT : repeated registration failure
  FLAT --> REG : plausibility restored
  FAULT --> TEST : authenticated 0x31 recalibration
  REG --> UNC : variant coding change
```

### 5.3.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ego_pose` (m, deg), `lane_geometry` (m), `object_list`, `eye_position` (mm, Hz *(assumption)*), `windshield_id`, `calib_version`, `power_mode`, `veh_speed` (km/h) |
| Outputs | `ar_geometry` (projected screen coordinates + VID in m), `ar_registration_valid`, `distortion_lut_crc`, Dem event requests |
| Scheduling | 16.7 ms cyclic *(illustrative 60 Hz)* on GPU/DPU partition with bounded 8 ms WCET *(illustrative)*; safety-island confidence gate at 10 ms *(illustrative)*; no dynamic allocation |
| Calibration | End-of-line 2D wedge/distortion LUT indexed by windshield part number *(assumption)*; VID scale, yaw/pitch/roll offsets, eyebox parallax gain, thermal-drift coefficients; dual-bank storage with authenticated `0x31` write and CRC |
| Failure modes / DTC | LUT CRC mismatch -> `B2420` *(illustrative)*; distortion out of tolerance -> `B2421` *(illustrative)*; AR misregistration -> `B2422` *(illustrative)*; stale/absent eye position -> `B2426` *(illustrative)*; safe state = suppress world-locked AR, retain flat tell-tales |

---

### 5.4 SWC-IF-HUD-SAFAR — Safety Warning Rendering & AR Path Guidance

### 5.4.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  WARN["tell-tale_req and mrm_state"] --> ARB["Deterministic priority arbiter"]
  NAV["turn_cue and path guidance"] --> ARB
  E2E["SWC-IF-HUD-E2ELIVE gate"] --> ARB
  REG["SWC-IF-HUD-OPTREG ar_geometry"] --> REND["Safety surface renderer"]
  ARB --> CLUT["Clutter and eyebox budget guard"]
  CLUT --> REND
  REND --> FRAME["Frame buffer and frame_live stamp"]
  FRAME --> OUT["GMSL2 to optical head"]
  ARB --> AUD["Acoustic chime request"]
```

### 5.4.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  IN["Incoming overlay requests"] --> VAL{"E2E gate valid"}
  VAL -->|"no"| HOLD["Hold last valid safety cue or default"]
  VAL -->|"yes"| PRIO{"Safety warning present"}
  PRIO -->|"yes"| SAF["Pre-empt guidance and media"]
  PRIO -->|"no"| GUID{"Guidance valid and registered"}
  GUID -->|"no"| NONE["Suppress AR guidance"]
  GUID -->|"yes"| BUD{"Eyebox clutter budget ok"}
  BUD -->|"no"| TRIM["Drop low priority objects"]
  BUD -->|"yes"| DRAW["Render and tag frame_live"]
  SAF --> DRAW
```

### 5.4.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS
  participant GATE as SWC-IF-HUD-E2ELIVE
  participant SAFAR as SWC-IF-HUD-SAFAR
  participant OREG as SWC-IF-HUD-OPTREG
  participant AUD as ECU-IF-AUD
  participant PANEL as Optical head
  ADAS->>GATE: ar_overlay and mrm_state with E2E
  GATE->>SAFAR: verified safety cue
  SAFAR->>OREG: request world anchor geometry
  OREG-->>SAFAR: ar_geometry or invalid
  SAFAR->>SAFAR: arbitrate priority and clutter budget
  SAFAR->>AUD: chime request for high priority warning
  SAFAR->>PANEL: rendered frame and frame_live ticket
  Note over SAFAR,PANEL: Onset measured against FTTI illustrative 200 ms
```

### 5.4.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Blank projection" as BLANK
  state "Guidance active" as GUIDE
  state "Safety pre-emption" as WARN
  state "Hold last valid" as HOLD
  state "Fail-safe direct" as FS
  [*] --> BLANK
  BLANK --> GUIDE : registered guidance available
  GUIDE --> WARN : E2E valid safety warning
  WARN --> GUIDE : warning cleared and FTTI ok
  WARN --> HOLD : input E2E invalid
  HOLD --> WARN : valid frame restored
  GUIDE --> FS : frame_live timeout
  WARN --> FS : render deadline miss
  FS --> BLANK : safe-state acknowledged
```

### 5.4.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ar_overlay`, `mrm_state`, `tell-tale_req`, `turn_cue`, `surface_prio`, `frame_live`, `ar_registration_valid`, `ar_geometry`, `audio_focus_token` |
| Outputs | `hud_frame`, `frame_live_ticket`, `active_warning_id`, `chime_req`, Dem event requests |
| Scheduling | Event-driven safety-warning task plus 10 ms cyclic arbitration *(illustrative)*; ASIL-B task on isolated core with reserved GPU queue *(illustrative)*; static frame-buffer pool |
| Calibration | Warning glyph palette and luminance ratio against background *(illustrative)*; maximum simultaneous AR objects and overlay area fraction of eyebox *(illustrative)*; ISO 15005 dialogue priority rules [R1] applied as pre-emption policy *(ISO 15005 excludes TICS failures; fail-safe handled under ISO 26262)* |
| Failure modes / DTC | Priority inversion or stale cue -> `B1342` *(illustrative, ECU internal fault)*; frozen AR cue -> `B1291` *(illustrative, display fault)*; lost producer communication -> `U0100` *(illustrative)*; safe state = direct fail-safe pattern + cluster warning + acoustic chime |

---

### 5.5 SWC-IF-HUD-DIMTHM — Brightness / Dimming & Thermal Supervision

### 5.5.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  AMB["ambient_lux and cab_temp"] --> TARGET["Luminance target and night clamp"]
  PWR["power_mode and shed_level"] --> TARGET
  TARGET --> PI["Closed-loop dimming controller"]
  TEMP["led_temp and dmd_temp"] --> EST["Junction temperature estimator"]
  EST --> LADDER["Thermal derate ladder"]
  LADDER --> PI
  PI --> LIMIT["Dual-inverted safety enable"]
  LIMIT --> PWM["LED current and PWM driver"]
  PWM --> ENGINE["Light engine"]
  EST --> EFUSE["eFuse and hard shutoff"]
  EFUSE --> ENGINE
```

### 5.5.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  CYC["Dimming and thermal cycle"] --> SENS{"Ambient and temp sensors valid"}
  SENS -->|"no"| SAFE["Hold safe intermediate luminance"]
  SENS -->|"yes"| THR{"Junction above derate threshold"}
  THR -->|"yes"| DER["Step down LED current"]
  THR -->|"no"| AMB2{"Night glare clamp active"}
  AMB2 -->|"yes"| DIMN["Apply minimum night luminance"]
  AMB2 -->|"no"| TRK["Track ambient target"]
  DER --> HARD{"Junction above hard shutoff"}
  HARD -->|"yes"| OFF["Command optical shutoff and warn"]
  HARD -->|"no"| OUT["Apply dual-inverted enable"]
  DIMN --> OUT
  TRK --> OUT
```

### 5.5.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant RLS as ECU-BD-RLS
  participant CDC as ECU-IF-CDC
  participant DIM as SWC-IF-HUD-DIMTHM
  participant HW as LED driver and thermal sensor
  participant DEM as ECU-SY-DEM
  RLS->>DIM: ambient_lux
  CDC->>DIM: power_mode and shed_level
  HW->>DIM: led_temp and dmd_temp
  DIM->>DIM: estimate junction and compute target
  alt overtemperature
    DIM->>HW: derate current then hard shutoff
    DIM->>DEM: report thermal event with snapshot
  else normal
    DIM->>HW: dual-inverted luminance enable
  end
```

### 5.5.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Off and dark adapted" as OFF
  state "Normal dimming" as NORM
  state "Night clamp" as NIGHT
  state "Thermal derate" as DERATE
  state "Hard optical shutoff" as SHUT
  [*] --> OFF
  OFF --> NORM : KL30 and self-test ok
  NORM --> NIGHT : ambient below night threshold
  NIGHT --> NORM : ambient rises
  NORM --> DERATE : junction above derate threshold
  NIGHT --> DERATE : junction above derate threshold
  DERATE --> NORM : junction cooled with hysteresis
  DERATE --> SHUT : junction above hard shutoff
  SHUT --> OFF : safe-state latched
  SHUT --> DERATE : authenticated service clear and cool down
```

### 5.5.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ambient_lux` (lux), `cab_temp` (degC), `led_temp`, `dmd_temp` (degC), `lamp_current`, `power_mode`, `shed_level`, `veh_speed` (km/h) |
| Outputs | `luminance_cmd`, `led_current_limit`, `dual_inv_enable`, `thermal_derate_state`, `hud_fault`, Dem event requests |
| Scheduling | 20 ms cyclic control loop *(illustrative)*; independent 5 ms hardware thermal comparator in safety island *(illustrative)*; hard shutoff not dependent on software scheduler |
| Calibration | Ambient-to-luminance curve, night glare clamp floor, derate start/stop hysteresis, junction thermal-resistance coefficients, crank shed step *(all illustrative)*; validated with SAE J1757-2 luminance and contrast methods [R3] |
| Failure modes / DTC | Luminance out of range -> `B2423` *(illustrative)*; LED/light-engine overtemperature -> `B2424` *(illustrative)*; ambient sensor stuck/plausibility -> `B2427` *(illustrative)*; safe state = clamp luminance, derate or blank optical head and route warning to `ECU-IF-IC` + `ECU-IF-AUD` |

---

### 5.6 SWC-IF-HUD-E2ELIVE — E2E Gate, Panel Liveness & Fail-Safe Supervisor

### 5.6.1 Block architecture (`flowchart`)

```mermaid
flowchart LR
  RX["SOME/IP and CAN FD gateway frames"] --> E2E["CRC counter and deadline supervision"]
  E2E --> PL["Plausibility and freshness gate"]
  LIVE["frame_live and gmsl2_link_state"] --> MON["Panel liveness monitor"]
  WDT["Independent watchdog"] --> MON
  PL --> DISP["Verified cue release"]
  MON --> DISP
  DISP --> FS["Direct fail-safe pattern generator"]
  PL --> DEM["Dem and gPTP security log"]
  MON --> DEM
  DEM --> AUD["Acoustic warning request"]
```

### 5.6.2 Decision flowchart (`flowchart`)

```mermaid
flowchart TD
  FR["Receive safety frame"] --> CRC{"CRC and counter valid"}
  CRC -->|"no"| INC["Increment E2E error counter"]
  CRC -->|"yes"| DL{"Deadline and freshness ok"}
  DL -->|"no"| INC
  DL -->|"yes"| LIVE{"Panel frame_live and link ok"}
  LIVE -->|"no"| FS["Assert direct fail-safe channel"]
  LIVE -->|"yes"| REL["Release cue to renderer"]
  INC --> THR{"Error counter above debounce"}
  THR -->|"no"| HOLD["Hold last valid cue"]
  THR -->|"yes"| FS
  FS --> LOG["Latch DTC and request chime"]
```

### 5.6.3 Interaction sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant PROD as HPC-ADAS and ECU-IF-CDC
  participant GATE as SWC-IF-HUD-E2ELIVE
  participant COMP as ECU-IF-DISP
  participant FS as Direct fail-safe generator
  participant DEM as ECU-SY-DEM
  PROD->>GATE: safety frame with CRC and counter
  GATE->>GATE: verify E2E and deadline
  GATE->>COMP: verified release token
  COMP-->>GATE: frame_live and gmsl2_link_state
  alt liveness timeout or link cut
    GATE->>FS: bypass QM compositor
    FS->>DEM: latch fault with gPTP snapshot
    GATE->>PROD: acoustic warning request via ECU-IF-AUD
  else liveness ok
    GATE->>COMP: continue safety surface
  end
```

### 5.6.4 State machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Init and self-test" as INIT
  state "E2E nominal" as NOM
  state "E2E degraded hold" as HOLD
  state "Direct fail-safe" as FS
  state "Latched fault" as FAULT
  [*] --> INIT
  INIT --> NOM : self-test pattern acknowledged
  INIT --> FS : self-test failed
  NOM --> HOLD : single E2E or deadline error
  HOLD --> NOM : valid frame sequence restored
  HOLD --> FS : debounce exceeded or liveness lost
  NOM --> FS : GMSL2 link cut or watchdog trip
  FS --> FAULT : Dem event latched
  FAULT --> INIT : authenticated service clear and power cycle
```

### 5.6.5 I/O, scheduling, calibration and failure modes

| Aspect | Contract |
|---|---|
| Inputs | `ar_overlay`, `mrm_state`, `tell-tale_req`, `ego_pose`, `frame_live`, `gmsl2_link_state`, hardware watchdog, Dem/DM configuration |
| Outputs | `verified_release`, `direct_fs_cmd`, `hud_fault`, `chime_req`, Dem event and gPTP-stamped snapshot requests |
| Scheduling | 5 ms cyclic E2E supervision *(illustrative)* plus interrupt-driven frame-liveness and watchdog; independent power/clock domain per `G4`; static-configured E2E profile with ROM constants |
| Calibration | E2E profile CRC/counter/deadline parameters *(illustrative CRC-8 / 4-bit counter)*, error debounce thresholds, liveness timeout, self-test pattern; AUTOSAR E2E protocol layer independent of SOME/IP [R8] |
| Failure modes / DTC | Lost communication -> `U0100`; GMSL2 link loss -> `B2425` *(illustrative)*; ECU internal / watchdog fault -> `B1342`; display fault -> `B1291`; safe state = direct fail-safe pattern or blank projection plus cluster warning and chime |

---

### 5.7 Shared UDS / DoIP / SOVD diagnostic contract (`DIAG-HUD-001`..`003`)

| Service / DID / RID | Purpose | Gate / interlock |
|---|---|---|
| `0x10` Diagnostic Session Control | Default / Extended / Programming sessions | Programming only in `PARK`, no latched ASIL-B warning *(assumption)* |
| `0x19` Read DTC Information | DTC status, occurrence/ageing counters, gPTP snapshots | Read allowed in all sessions; `0x85` never masks ASIL-B events |
| `0x22` ReadDataByIdentifier | DID `F190` VIN, `F195` SW version, `F19A` RXSWIN *(illustrative)*, `F2A0` distortion-LUT fingerprint, `F2A1` light-engine hours, `F2A2` variant coding | RXSWIN readability per UN R156 [R12] |
| `0x29` Authentication / SecureAccess | Unlock `0x2E` and `0x31` calibration/write services | Required for LUT, variant coding and calibration writes (`SEC-HUD-001`) |
| `0x2A` ReadDataByPeriodicIdentifier | `ambient_lux`, `led_temp`, `ar_registration_valid`, `gmsl2_link_state` *(illustrative periodic set)* | Rate-limited; no safety cue modification |
| `0x2E` WriteDataByIdentifier | Dual-bank variant coding and windshield part-number mapping | `0x29` authentication, dual-bank commit and power-cut safety |
| `0x31` RoutineControl | RID `0x0101` distortion self-test, `0x0102` registration calibration, `0x0103` luminance sweep, `0x0104` thermal derate verification | Abort if safety-relevant drive state active; `0x29` gate |
| `0x85` ControlDTCSetting | Workshop DTC suppression for QM functions only | Hard interlock: ASIL-B warning events always latched |

**Representative DTC table *(illustrative OEM assignments)*:** `U0100` lost communication with producer ECU; `B1291` projection/display panel fault; `B1342` ECU internal / watchdog fault; `B2420` optical LUT CRC invalid; `B2421` distortion out of tolerance; `B2422` AR registration misalignment; `B2423` luminance out of range; `B2424` light-engine overtemperature; `B2425` GMSL2 inner link loss; `B2426` eye-position unavailable/stale; `B2427` ambient sensor plausibility fault; `U2103` network/service configuration fault *(D5 `DIAG-IF-003`)*.

---

### 5.8 Diagram 20 — End-to-end take-over and fail-safe interaction (`sequenceDiagram`)

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant ADAS as HPC-ADAS
  participant CGW as Unidirectional bridge
  participant E2E as SWC-IF-HUD-E2ELIVE
  participant SAFAR as SWC-IF-HUD-SAFAR
  participant OREG as SWC-IF-HUD-OPTREG
  participant HEAD as Optical head
  participant IC as ECU-IF-IC
  participant AUD as ECU-IF-AUD
  DRV->>ADAS: takeover condition arises
  ADAS->>CGW: ar_overlay and mrm_state with E2E
  CGW->>E2E: safety frame
  E2E->>SAFAR: verified cue
  SAFAR->>OREG: request anchor geometry
  OREG-->>SAFAR: ar_geometry valid or flat fallback
  SAFAR->>HEAD: rendered safety frame
  HEAD-->>E2E: frame_live and link status
  alt frame_live timeout or link loss
    E2E->>HEAD: direct fail-safe pattern bypassing QM
    E2E->>IC: redundant tell-tale request
    E2E->>AUD: chime request
  else nominal
    HEAD->>DRV: projected AR take-over cue
  end
```

### 5.9 Diagram 21 — Top-level HUD operational state machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Boot and self-test" as BOOT
  state "Flat tell-tale mode" as FLAT
  state "AR guidance active" as AR
  state "Safety pre-emption" as WARN
  state "Degraded dimming" as DEG
  state "Fail-safe safe state" as SAFE
  [*] --> BOOT
  BOOT --> FLAT : self-test and LUT CRC ok
  BOOT --> SAFE : self-test failed
  FLAT --> AR : registration valid and PSUV coding
  FLAT --> WARN : E2E valid safety warning
  AR --> WARN : E2E valid safety warning
  WARN --> AR : warning cleared and registration valid
  WARN --> FLAT : warning cleared and registration invalid
  AR --> DEG : thermal or supply derate
  DEG --> AR : thermal and supply restored
  AR --> SAFE : liveness loss or link cut
  WARN --> SAFE : render deadline miss
  SAFE --> BOOT : fault cleared and authenticated restart
```

Diagram 5 summarises the joint behaviour of all four SWCs and maps to `SAF-HUD-001`, `SAF-HUD-003`, `SAF-IF-003` and the D5 operational state machine.

---

## 6. Working Concept and Degradation Timeline

1. **Boot (`UC-IF-HUD-001`):** The safety island powers and self-tests the direct fail-safe pattern channel, verifies the dual-bank optical LUT CRC and only then permits the QM compositor to publish any surface *(assumption order)*.
2. **Nominal AR (`UC-IF-HUD-003`):** `ECU-IF-HUD` consumes E2E-protected `ego_pose`, `lane_geometry` and `eye_position`, warps ANCHOR geometry through the windshield distortion LUT and projects world-registered guidance within the *(illustrative)* 50 ms pose-to-photon envelope.
3. **Safety pre-emption (`UC-IF-HUD-002`):** On an ADAS take-over request, `SWC-IF-HUD-E2ELIVE` verifies CRC/counter/deadline, `SWC-IF-HUD-SAFAR` pre-empts guidance and media overlays, `ECU-IF-AUD` ducks audio and sounds a chime, and the cue reaches the driver within the *(illustrative 200 ms)* FTTI.
4. **Presentation fault (`UC-IF-HUD-004`):** Frame-liveness timeout, compositor freeze or GMSL2 link cut forces the direct fail-safe channel or blank projection, with redundant tell-tale on `ECU-IF-IC` and acoustic warning; `ECU-SY-DEM` latches the gPTP-stamped DFC.
5. **Environmental adaptation (`UC-IF-HUD-005`):** `SWC-IF-HUD-DIMTHM` tracks ambient illumination with night glare clamp and a thermal derate ladder; above the *(illustrative)* hard shutoff threshold the light engine is disabled by hardware comparator and eFuse, independent of software scheduling.
6. **Calibration and update (`UC-IF-HUD-006`, `UC-IF-HUD-007`):** Optical LUT and variant coding sit in dual-bank storage; writes require `0x29` authentication and are bound to RXSWIN. OTA staging occurs only in `PARK` with no latched ASIL-B tell-tale, and UCM rollback restores the last verified projection state [R9][R12].

| Timeline stage | Budget | Status / marker |
|---|---|---|
| E2E verify + priority arbitration | < 5 ms *(illustrative)* | `PERF-HUD-001`, `SWC-IF-HUD-E2ELIVE` |
| Warp + render + GMSL2 transport | < 15 ms *(illustrative)* | `PERF-HUD-001`, `PERF-HUD-002` |
| Total warning onset to photon | < 20 ms *(illustrative)*; within *(illustrative 200 ms)* FTTI | `PERF-IF-001`, `SAF-IF-001` |
| Luminance settle after ambient step | < 300 ms *(illustrative)* | `PERF-HUD-003` |

---

## 7. Open Calibration Ledger

1. OEM HARA/TARA sign-off on ASIL-B *(illustrative)* allocation, actual FTTI and warning-onset latency for the HUD versus cluster/chime redundancy.
2. Optical bench qualification per SAE J1757-2 [R3] and ISO/TS 21957:2023 [R4]: virtual-image distance, eyebox, luminance, contrast, uniformity, chromaticity, distortion, aberration and ghosting; numeric thresholds remain *(illustrative / to be calibrated)*.
3. ISO 15005:2017 [R1] dialogue-priority and ISO 15008:2017 [R2] legibility compliance assessment, explicitly accounting for ISO 15008's exclusion of superimposed HUD imagery.
4. End-of-line windshield distortion LUT strategy, thermal-drift coefficients and post-repair recalibration workflow.
5. Eye-position/eyebox availability from `ECU-AD-DMS`, including occlusion, glasses and driver-seat excursion fallbacks.
6. Hypervisor CPU/GPU/RAM/IOMPU partition budgets and FFI evidence per ISO 26262-9:2018 [R6].
7. E2E profile parameters (CRC width, counter width, deadline), liveness timeout and error debounce thresholds.
8. Thermal network model, derate ladder, light-engine lifetime and crank-dip load-shed thresholds.
9. UDS/SOVD diagnostic addressing, `0x29` key lifecycle, RXSWIN binding and security-event logging with `ECU-SY-SOC`.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| Driver dialogue priority is a standardised ergonomic concern, not a stylistic HMI choice; ISO 15005:2017 applies to TICS dialogues while in motion and explicitly excludes TICS failures or malfunctions | ISO 15005:2017 [R1] (accessed 2026-12-26) | The direct fail-safe path for a frozen or black HUD cannot be justified by ISO 15005 alone; it is treated as an ISO 26262 safety mechanism (`SAF-HUD-003`) |
| ISO 15008:2017 specifies minimum image-quality and legibility requirements for dynamic in-vehicle visual presentation, but explicitly **excludes superimposed information on the external field (head-up displays)** | ISO 15008:2017 [R2] (accessed 2026-12-26) | Any numeric ISO 15008 contrast/font threshold must not be asserted as directly normative for AR-HUD; HUD-specific visibility and geometry are covered by ISO/TS 21957:2023 [R4] and SAE J1757-2 [R3] |
| HUD optical performance is measured by dedicated metrology covering virtual-image geometry, eyebox, luminance, contrast, uniformity, distortion, aberration and ghosting; SAE J1757-2 provides measurement methods but does not itself set compliance thresholds | SAE J1757-2 [R3]; ISO/TS 21957:2023 [R4] (accessed 2026-12-26) | All numerical luminance, distortion and timing targets in this dossier remain *(illustrative)* pending OEM optical specification and bench measurement |
| ISO 26262-3:2018 covers item definition, HARA and functional safety concept; ISO 26262-9:2018 covers ASIL decomposition, coexistence of elements and dependent failures; ISO 26262 explicitly does not address nominal performance | ISO 26262-3:2018 [R5]; ISO 26262-9:2018 [R6] (accessed 2026-12-26) | ASIL-B allocation, FTTI and E2E profile parameters are *(illustrative)* and require OEM HARA and safety-case sign-off |
| AUTOSAR AP R24-11 provides `ara::com` (SOME/IP, SOME/IP-SD, S2S, DDS bindings), an E2E protocol layer independent of SOME/IP, per-SoftwareCluster UDS/DoIP and SOVD diagnostic servers, and UCM validation/rollback | AUTOSAR AP R24-11 [R7][R8][R9] (accessed 2026-12-26) | Exact SWC names, four-way partition, CPU/GPU budgets and GMSL2 inner link are *(illustrative / assumption)* architectural refinements, not AUTOSAR-mandated configuration |
| Cybersecurity and update obligations apply to HUD calibration and software packages via TARA, CSMS, authenticated diagnostics and RXSWIN | ISO/SAE 21434:2021 [R10]; UN R155 [R11]; UN R156 [R12] (accessed 2026-12-26) | No vehicle-specific TARA, key lifecycle or back-end PKI design is published here; threat ratings remain to be calibrated |
| Baseline placement `G3+G4` matches the master catalogue and D5 domain derivation for `ECU-IF-HUD` | [Master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | A certified legacy optical-distortion black box would activate `G5`; a hard real-time ASIL-D fail-safe projection loop would activate `G1` |

---

## References

1. `[R1]` ISO 15005:2017 — Road vehicles, Ergonomic aspects of transportation and control systems, Dialogue management principles and compliance procedures — https://www.iso.org/standard/69238.html — accessed 2026-12-26.
2. `[R2]` ISO 15008:2017 — Road vehicles, Ergonomic aspects of transport information and control systems, Specifications and test procedures for in-vehicle visual presentation — https://www.iso.org/standard/62784.html — accessed 2026-12-26.
3. `[R3]` SAE J1757-2:2018 — Optical System HUD for Automotive (measurement methods for w-HUD, c-HUD and AR-HUD virtual-image optical performance) — https://doi.org/10.4271/j1757-2_201811 — accessed 2026-12-26.
4. `[R4]` ISO/TS 21957:2023 — Road vehicles, Visibility, Specifications and test procedures for head-up displays (HUD) — https://www.iso.org/standard/75784.html — accessed 2026-12-26.
5. `[R5]` ISO 26262-3:2018 — Road vehicles, Functional safety, Part 3: Concept phase (item definition, HARA, functional safety concept) — https://www.iso.org/standard/68385.html — accessed 2026-12-26.
6. `[R6]` ISO 26262-9:2018 — Road vehicles, Functional safety, Part 9: ASIL-oriented and safety-oriented analyses (decomposition, coexistence, dependent failures) — https://www.iso.org/standard/68391.html — accessed 2026-12-26.
7. `[R7]` AUTOSAR Adaptive Platform R24-11 — Explanation of Adaptive Platform Software Architecture (SOME/IP, SOME/IP-SD, `ara::com`, S2S, DDS) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf — accessed 2026-12-26.
8. `[R8]` AUTOSAR Adaptive Platform R24-11 — Specification of Diagnostics (UDS ISO 14229-1, DoIP ISO 13400-2, SOVD, per-SoftwareCluster diagnostic servers) and Requirements on Communication Management (E2E supervision) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26; https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf — accessed 2026-12-26.
9. `[R9]` AUTOSAR Adaptive Platform R24-11 — Specification of Update and Configuration Management (version reporting, resource check, validation, rollback) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf — accessed 2026-12-26.
10. `[R10]` ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering (Clause 15 TARA) — https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. `[R11]` UN Regulation No. 155 [2025/5] — Cyber security and cyber security management system — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf — accessed 2026-12-26.
12. `[R12]` UN Regulation No. 156 — Software update and software update management system (RXSWIN, integrity protection, rollback/safe state) — https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-156.en.pdf — accessed 2026-12-26.

