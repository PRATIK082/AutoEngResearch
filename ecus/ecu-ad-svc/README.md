# ECU-AD-SVC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-svc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-svc.md).

# ECU-AD-SVC — Surround View Camera ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-SVC` (Surround View Camera ECU, `USER-48`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, latency, cycle, timeout, power, memory and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-SVC-*`)

Five concrete use cases derived from the D3 catalogue (`UC-AD-008`, `UC-AD-005`, `UC-AD-004`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-SVC-001` | 360-degree bird's-eye view during low-speed manoeuvring | `UC-AD-008` | 4–6 cameras calibrated, gPTP locked, ignition on | Seamless projected view with calibration-validity flag on `HPC-COCKPIT` | Camera deserialiser lock loss -> sector occlusion mask and telltale; no control impact |
| `UC-SVC-002` | Close-range visual context for automated parking trajectory | `UC-AD-005` | `ECU-AD-PA` active, low speed, camera exposure within limits | Calibrated ground-plane view and optional camera feature hints to `ECU-AD-PA` | Extrinsic checksum fail -> inhibit automated parking via `ECU-AD-DC`, no displayed false free space |
| `UC-SVC-003` | Curb and blind-zone visual association for BSM information | `UC-AD-004` | Rear/side cameras healthy, corner-radar calibration valid | Low-confidence visual context only; warning remains owned by `ECU-AD-BSM` | Camera glare/icing -> mask sector and set `SVC_DEGRADED` health bit; never issue BSM warning itself |
| `UC-SVC-004` | Multi-camera exposure harmonisation in sun-glare / tunnel transition | `UC-AD-008` | Auto-exposure enabled, camera heaters available as applicable | Bounded brightness mismatch across seams; confidence flag attached | Exposure convergence timeout -> mask over-bright sector instead of showing washed-out free space |
| `UC-SVC-005` | Cold start, signed calibration update, diagnostics and A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | Calibration DID hash accepted, UDS/DoIP reachable, signed image activated | Calibration or image hash mismatch -> retain previous valid calibration, golden slot rollback, fail-silent display |

Diagram D3 — Use-case to SWC allocation (traces all `UC-SVC-*` and `REQ-SVC-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-SVC-001 360-degree display"] --> S4["SVC-StitchDisplay"]
  U2["UC-SVC-002 automated parking context"] --> S4
  U3["UC-SVC-003 curb and blind-zone context"] --> S3["SVC-ExtrinsicCal"]
  U4["UC-SVC-004 exposure harmonisation"] --> S2["SVC-ISP"]
  U5["UC-SVC-005 calibration and OTA"] --> S3
  S1["SVC-Deser"] --> S2
  S2 --> S4
  S3 --> S2
  S3 --> S4
  S4 --> O1["HPC-COCKPIT and ECU-AD-PA"]
  S4 --> O2["ECU-AD-DC health"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-SVC-<TYPE>-NNN` and trace back to canonical `ECU-AD-SVC` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-FUN-001` | `ECU-AD-SVC` shall terminate 4–6 perimeter camera feeds *(assumption)* from `ECU-AD-CAM-F/R`, validate deserialiser link CRC, frame counter and hardware capture timestamps, and report per-camera link health. | ASIL-B *(illustrative)* / P1 | `UTP-SVC-001`, `ITP-SVC-003` | `ECU-AD-SVC`, `REQ-AD-FUN-008`; `UC-SVC-001` |
| `REQ-SVC-FUN-002` | `ECU-AD-SVC` shall perform ISP (black-level, demosaic, tone mapping, lens distortion correction), per-camera exposure/white-balance control and cross-camera brightness harmonisation. | QM–ASIL-B *(illustrative)* / P1 | `UTP-SVC-002`, `ITP-SVC-004` | `ECU-AD-SVC`, `REQ-AD-IF-001`; `UC-SVC-004` |
| `REQ-SVC-FUN-003` | `ECU-AD-SVC` shall load signed intrinsic and extrinsic calibration, verify calibration hash against vehicle variant and publish projected, seam-blended 360-degree views with a calibration-validity flag. | ASIL-B *(illustrative)* / P1 | `UTP-SVC-003`, `ITP-SVC-005` | `ECU-AD-SVC`, `REQ-AD-DIA-003`; `UC-SVC-001`, `UC-SVC-002` |
| `REQ-SVC-FUN-004` | `ECU-AD-SVC` shall publish an occlusion mask and telltale for every missing, skewed or out-of-calibration camera sector, and expose health plus optional ISO 23150-13 camera feature/detection outputs to `ECU-AD-DC` / `ECU-AD-PA` / `ECU-AD-SF`. | ASIL-B *(illustrative)* / P1 | `ITP-SVC-006` | `ECU-AD-SVC`, `REQ-AD-DIA-002`; `UC-SVC-001`, `UC-SVC-002`, `UC-SVC-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-PRF-001` | Deserialiser-to-display latency shall be <=100 ms *(illustrative)* at 30 fps *(illustrative)*; a 100 ms frame timeout or 3-frame fault debounce *(illustrative)* shall mask the affected camera sector. | ASIL-B *(illustrative)* / P1 | `STP-SVC-003` (HIL frame-latency trace) | `ECU-AD-SVC`, `REQ-AD-PRF-002`; `UC-SVC-001` |
| `REQ-SVC-PRF-002` | Cross-camera capture-timestamp skew shall be <1 ms *(assumption)* including exposure-start and rolling-shutter effects; a timestamp discontinuity shall invalidate the affected sector until 3 consecutive healthy frames *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-SVC-004` | `ECU-AD-SVC`, `REQ-AD-PRF-003`; `UC-SVC-001` |
| `REQ-SVC-PRF-003` | A signed calibration update shall be verified and activated within 2 s *(assumption)* of `0x31` completion; any checksum or monotonic-version failure shall retain the previous valid calibration atomically. | ASIL-B *(illustrative)* / P2 | `ITP-SVC-007` | `ECU-AD-SVC`, `REQ-AD-DIA-003`; `UC-SVC-005` |
| `REQ-SVC-PRF-004` | The ASIL-B `ECU-AD-SVC` partition shall reserve worst-case CPU/GPU/DSP execution time with static resource groups and <=50 % steady-state compute *(assumption)* so masking and health checks remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-SVC-008` (load and DVFS stress) | `ECU-AD-SVC`, `REQ-AD-PRF-007`; `UC-SVC-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-SAF-001` | `ECU-AD-SVC` implements the allocation of Safety Goal `SG-AD-005` (no misleading free-space representation from a surround-view fault): ASIL-B *(illustrative)* display-integrity requirement; the display is advisory only and never provides the sole basis for parking braking or steering. | ASIL-B *(illustrative)* / P1 | `ATP-SVC-001`, `STP-SVC-005` | `ECU-AD-SVC`, `REQ-AD-SAF-003`; `UC-SVC-001`, `UC-SVC-002` |
| `REQ-SVC-SAF-002` | Technical Safety Requirement `TSR-SVC-001`: detection of deserialiser lock loss, link CRC/counter error, timestamp jump, calibration hash mismatch, ISP saturation or warp failure shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (sector occlusion mask, telltale, `SVC_DEGRADED` health bit and DTC), and fail-silent the full stitched view if calibration is invalid. | ASIL-B *(illustrative)* / P1 | `STP-SVC-006`, `ITP-SVC-009` (fault injection) | `ECU-AD-SVC`, `REQ-AD-SAF-005`; `UC-SVC-001`, `UC-SVC-003` |
| `REQ-SVC-SAF-003` | SOTIF measures per ISO 21448:2022 shall address glare, low-light, lens icing/soiling, seam artefacts and occluded sectors by confidence-weighted blending, explicit occlusion masks and ODD restriction of automated parking when camera visibility is insufficient, with no E/E fault present. | ASIL-B *(illustrative)* / P1 | `ATP-SVC-002` (scenario catalogue) | `ECU-AD-SVC`, `REQ-AD-SAF-006`; `UC-SVC-003`, `UC-SVC-004` |
| `REQ-SVC-SAF-004` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-SVC` partition and QM cockpit infotainment / GPU partitions via spatial/temporal isolation, memory protection and resource-group budgets; cockpit display restarts must never suppress safety telltales or occlusion masks. | ASIL-B *(illustrative)* / P1 | `STP-SVC-007`, `ITP-SVC-010` | `ECU-AD-SVC`; `UC-SVC-001` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-SEC-001` | Camera frame channels and SOME/IP display/camera-object services shall be protected by MACsec on the backbone, E2E/SecOC where applicable, and `ara::com` Identity and Access Management authorisation of every subscription; raw frames remain in a restricted partition behind a privacy gate. | CAL 2 *(assumption)* / P1 | `ITP-SVC-011`, `STP-SVC-008` | `ECU-AD-SVC`, `REQ-AD-SEC-001`; `UC-SVC-001` |
| `REQ-SVC-SEC-002` | Secure boot with signed images and signed extrinsic/intrinsic calibration payloads shall gate activation of `ECU-AD-SVC`; a signature failure shall select the golden A/B slot, fail-silent the stitched display and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-SVC-012` | `ECU-AD-SVC`, `REQ-AD-SEC-002`; `UC-SVC-005` |
| `REQ-SVC-SEC-003` | Diagnostic calibration writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or certificate-based `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` calibration requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-SVC-013` | `ECU-AD-SVC`, `REQ-AD-DIA-003`; `UC-SVC-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-DIA-001` | `ECU-AD-SVC` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-SVC-014` | `ECU-AD-SVC`, `REQ-AD-DIA-001`; `UC-SVC-005` |
| `REQ-SVC-DIA-002` | Deserialiser lock loss, frame CRC/counter, timestamp jump, ISP saturation, extrinsic hash mismatch and warp overflow shall set source-specific DTCs in the `U1A60`–`U1A6F` range *(assumption)* and set the matching `SVC_DEGRADED` / camera-source bit in the `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-SVC-009`, `ITP-SVC-015` | `ECU-AD-SVC`, `REQ-AD-DIA-002`; `UC-SVC-001`, `UC-SVC-003` |
| `REQ-SVC-DIA-003` | Calibration routines (`0x31` RID for per-camera intrinsics, fisheye/ground-plane extrinsics and seam weights) shall verify signed payload, checksum and monotonic calibration version before commit to NvM; failed commit retains previous valid calibration atomically. | ASIL-B *(illustrative)* / P2 | `ITP-SVC-016` | `ECU-AD-SVC`, `REQ-AD-DIA-003`, `REQ-SVC-SEC-003`; `UC-SVC-005` |
| `REQ-SVC-DIA-004` | `ECU-AD-SVC` shall expose DID values for capability vector, calibration hash and version, per-camera link health, occlusion bitmask, last capture-skew measurement and last pre-event frame digest *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-SVC-010` | `ECU-AD-SVC`, `REQ-AD-DIA-004`; `UC-SVC-001` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the 4-camera surround-view parameter set with 360-degree display only; ISO 23150-13 object hints are disabled. | QM / P1 | `ATP-SVC-003` | `ECU-AD-SVC`, `REQ-AD-CFG-001`; `UC-SVC-001` |
| `REQ-SVC-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the 6-camera high-resolution set and optional ISO 23150-13 feature/detection-level outputs to `ECU-AD-PA` / `ECU-AD-SF` *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-SVC-004` | `ECU-AD-SVC`, `REQ-AD-CFG-002`; `UC-SVC-002` |
| `REQ-SVC-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select wide-body / trailer-aware extrinsic geometry and heavier-vehicle ground-plane limits *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent the stitched display and set `U1A6E`. | ASIL-B *(illustrative)* / P1 | `ATP-SVC-005`, `ITP-SVC-017` | `ECU-AD-SVC`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-SVC-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-IF-001` | Raw camera transport shall use GMSL2 / FPD-Link to the nearest zone deserialiser and MIPI CSI-2 thereafter; these physical links are **outside** ISO 23150. Logical camera feature/detection outputs, if enabled, shall follow ISO 23150-13:2026 and ISO 23150-20:2026 sensor health/calibration semantics via AUTOSAR AP R24-11 `ara::adi::sensoritf` non-platform services *(standard mapping)*. | ASIL-B *(illustrative)* / P1 | `ITP-SVC-018` (schema and capability conformance) | `ECU-AD-SVC`, `REQ-AD-IF-001`; `UC-SVC-001`, `UC-SVC-002` |
| `REQ-SVC-IF-002` | Consumers shall process camera data by its package capture timestamp, not arrival time, with fixed design-time capability vector *(standard: `SWS_ADI_00005`)*; calibrated geometry uses SI units (m, rad), little-endian payloads on automotive Ethernet and explicit network byte order in SOME/IP display/camera-object services. | ASIL-B *(illustrative)* / P1 | `ITP-SVC-019` | `ECU-AD-SVC`, `REQ-AD-IF-002`; `UC-SVC-002` |
| `REQ-SVC-IF-003` | Periodic camera health and display-frame metadata shall use AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit Data ID); E2E detects faults only, so `SVC-StitchDisplay` shall own the sector-masking reaction and explicit frame-timeout supervision *(standard: AUTOSAR FO E2E)*. | ASIL-B *(illustrative)* / P1 | `ITP-SVC-020` (E2E fault injection) | `ECU-AD-SVC`, `REQ-AD-IF-003`; `UC-SVC-001` |
| `REQ-SVC-IF-004` | `IEEE 802.1AS` gPTP shall provide the single domain timebase, with 802.1Qbv scheduled gates, 802.1CB frame replication/elimination and MACsec on the backbone; `ECU-AD-SVC` shall publish `SurroundViewFrame` SOME/IP and `CameraHealth` to `HPC-COCKPIT` and `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `STP-SVC-011`, `ITP-SVC-021` | `ECU-AD-SVC`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-SVC-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-SVC-ENV-001` | Perimeter camera modules, deserialisers and host partition shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration and chemical loading for exterior mounting; lens heater/cleaner status shall map to ISO 23150-20 `StatusSensorHeating` / `StatusSensorCleaning` semantics *(standard mapping)*. | QM–ASIL-B / P1 | `STP-SVC-012` (environmental qualification) | `ECU-AD-SVC`, `ECU-AD-CAM-F/R`, `REQ-AD-ENV-001`; `UC-SVC-003`, `UC-SVC-005` |
| `REQ-SVC-ENV-002` | During crank dip or eFuse load-shed, lens heaters and non-safety display refresh shall be shed first while the calibration store, health monitor and `SAFETY-ISLAND` supply remain available with hold-up storage *(assumption: 10 s)*. | ASIL-B *(illustrative)* / P1 | `STP-SVC-013` (crank-dip test) | `ECU-AD-SVC`, `REQ-AD-ENV-002`; `UC-SVC-005` |
| `REQ-SVC-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce display frame rate and QM seam quality; ASIL-B masking, health and calibration-check runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-SVC-014` (thermal chamber + DVFS stress) | `ECU-AD-SVC`, `REQ-AD-ENV-003`; `UC-SVC-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-SVC-001` Domain intent | Multi-camera surround view provides a calibrated advisory 360-degree representation and camera-health context without any actuation authority | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-SVC-001` | Vehicle acceptance of parking/low-speed display and occlusion scenarios | `ECU-AD-SVC` |
| `SYS.1` | `SYS1-SVC-001` Vehicle/system requirements | `SG-AD-005` ASIL-B *(illustrative)* display-integrity goal, SOTIF glare/icing and seam-artefact scenario envelope, end-to-end FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals | `ATP-SVC-002` | Proving-ground and scenario-catalogue acceptance including lens soiling and tunnel glare | `ECU-AD-SVC`, `REQ-SVC-SAF-001` |
| `SYS.2` | `SYS2-SVC-001` System allocation and TSR | Allocate camera rim to `ZCU-*`, surround-view partition to `HPC-COCKPIT` / `HPC-ADAS`; `TSR-SVC-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-SVC-001` | System/HIL test of partitioning, sector masking, FFI and safe-state behaviour | `ECU-AD-SVC`, `REQ-SVC-SAF-002` |
| `HWE` | `HWE-SVC-001` Hardware requirements | Vision SoC with multi-channel deserialiser, ISP/warp engine, HSM, 1000BASE-T1, gPTP, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-SVC-002` | HW fault injection, deserialiser/link fault, EMC/power/temperature qualification | `ECU-AD-SVC`, `ECU-AD-CAM-F/R` |
| `SWE.1` | `SWE1-SVC-001` Software requirements / SSR | ISO 23150-13/-20 semantics where enabled, timestamp-based processing, signed calibration, E2E check + sector-mask reaction, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-SVC-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-SVC`, `REQ-SVC-FUN-003`, `REQ-SVC-IF-003` |
| `SWE.2` | `SWE2-SVC-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` SOME/IP + `ara::adi::sensoritf`, isolated ASIL-B display-integrity partition | SWE.2 | Software architectural design | `ITP-SVC-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-SVC` |
| `SWE.3` | `SWE3-SVC-001` Module / detailed design | Bounded deserialiser frame supervision, ISP/exposure pipeline, signed calibration LUT generation, ground-plane warp and confidence-weighted seam blending | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-SVC-001` | Module unit test with missing-camera, glare, skew and calibration-corruption vectors | `ECU-AD-SVC` |
| `SWE.4` | `SWE4-SVC-001` Code-level design | Static frame pools, bounded loops, dual-inverted display publication gate, calibration hash checked before warp, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-SVC-002` | Static analysis, branch coverage *(assumption: 100 % for masking guards)*, WCET and memory measurement | `ECU-AD-SVC` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SVC-001`..`ATP-SVC-005` | `DOM-SVC-001`, `SYS1-SVC-001` | `REQ-SVC-FUN-*`, `REQ-SVC-SAF-003`, `REQ-SVC-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-SVC-001..005` scenarios pass; SOTIF glare/icing scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-SVC-001`..`STP-SVC-014` | `SYS2-SVC-001`, `HWE-SVC-001` | `SYS2-SVC-001`, `HWE-SVC-001` | `**Status**: Approved` on `HWE` | HIL camera/unplug and calibration fault injection passes; FFI, timebase and power/thermal budgets verified |
| Integration | `ITP-SVC-001`..`ITP-SVC-021` | `SWE1-SVC-001`, `SWE2-SVC-001` | `SWE1-SVC-001`, `SWE2-SVC-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-13/-20 (if enabled), `ara::adi::sensoritf`, E2E/MACsec, UDS/DoIP verified |
| Unit | `UTP-SVC-001`..`UTP-SVC-004` | `SWE3-SVC-001`, `SWE4-SVC-001` | `SWE3-SVC-001`, `SWE4-SVC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on masking guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-SVC-001` through `UTP-SVC-002`):

```mermaid
flowchart LR
  D["DOM-SVC-001"] --> S1["SYS1-SVC-001"]
  S1 --> S2["SYS2-SVC-001"]
  S2 --> H["HWE-SVC-001"]
  H --> W1["SWE1-SVC-001"]
  W1 --> W2["SWE2-SVC-001"]
  W2 --> W3["SWE3-SVC-001"]
  W3 --> W4["SWE4-SVC-001"]
  A["ATP-SVC-001"] -.->|"Verifies"| S1
  ST["STP-SVC-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-SVC-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-SVC-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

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

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `SVC-Deser` — Deserialiser Supervision and Time Latch

**Role:** supervise GMSL2/FPD-Link deserialiser lock, frame CRC/counter and hardware capture timestamp alignment for each perimeter camera. Traces `REQ-SVC-FUN-001`, `REQ-SVC-PRF-001`, `REQ-SVC-PRF-002`, `UTP-SVC-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `MIPI_CSI2_Frame` | in | `ZCU-FL/FR/RL/RR` deserialisers | 30 fps *(illustrative)* | Link CRC, frame counter, capture stamp |
| `TimeRef_gPTP` | in | `ECU-NW-TSYNC` | 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `ValidFrame` | out | `SVC-ISP` | 30 fps | Frame pool index, source ID, capture time |
| `DeserHealth` | out | `SVC-StitchDisplay`, `ECU-AD-DC` | 10 ms *(illustrative)* | Per-camera link, skew, timeout flags |

Diagram D8 — `SVC-Deser` block architecture:

```mermaid
flowchart LR
  IN["Multi-camera MIPI CSI-2 frames"] --> CRC["Link CRC and frame counter check"]
  CRC --> LATCH["Capture timestamp latch"]
  TSYNC["gPTP TimeRef"] --> LATCH
  LATCH --> SKEW["Cross-camera skew check"]
  SKEW --> POOL["Static frame pool publish"]
  CRC --> HLTH["DeserHealth and U1A60"]
  SKEW --> HLTH
  HLTH --> MON["SVC-StitchDisplay"]
```

Diagram D9 — `SVC-Deser` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Camera frame received"] --> B{"Deserialiser lock and CRC OK?"}
  B -->|"no"| E["Increment CRC/lock counter and report U1A60"]
  B -->|"yes"| C{"Frame counter continuous?"}
  C -->|"no"| E
  C -->|"yes"| D{"Capture skew within 1 ms assumption?"}
  D -->|"no"| F["Flag skewed source and mask sector"]
  D -->|"yes"| G["Write static frame pool and publish ValidFrame"]
  E --> H["3-frame debounce assumption then source quarantine"]
  F --> H
```

Diagram D10 — `SVC-Deser` sequence (normal + link loss):

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-RL deserialiser"
  participant DES as "SVC-Deser"
  participant TSYNC as "ECU-NW-TSYNC"
  participant ISP as "SVC-ISP"
  participant ST as "SVC-StitchDisplay"
  ZCU->>DES: "Frame with CRC counter capture time"
  TSYNC->>DES: "gPTP domain time"
  DES->>ISP: "ValidFrame with source ID"
  DES->>ST: "DeserHealth OK"
  Note over ZCU,ST: "Fault injection: GMSL2 deserialiser lock loss"
  ZCU-->>DES: "Frame timeout and CRC error"
  DES->>ST: "DeserHealth CAM_RL_LOST after 3-frame debounce"
  DES--xISP: "No ValidFrame for affected source"
```

### 6.2 SWC `SVC-ISP` — Image Signal Processing and Exposure Harmonisation

**Role:** rectify each camera with signed intrinsics and harmonise exposure/white balance to bound seam discontinuities. Traces `REQ-SVC-FUN-002`, `REQ-SVC-PRF-002`, `REQ-SVC-SAF-003`, `UTP-SVC-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ValidFrame` | in | `SVC-Deser` | 30 fps *(illustrative)* | Static frame pool reference |
| `IntrinsicsLUT` | in | `SVC-ExtrinsicCal` | boot + on calibration | Signed distortion coefficients, CRC |
| `RectifiedFrame` | out | `SVC-StitchDisplay` | 30 fps | Rectified frame, exposure metadata, confidence |
| `ISPHealth` | out | `SVC-StitchDisplay` | 30 fps | Saturation ratio, exposure convergence, `U1A61` |

Diagram D11 — `SVC-ISP` block architecture:

```mermaid
flowchart LR
  IN["ValidFrame"] --> BL["Black level and demosaic"]
  BL --> TM["Tone mapping and white balance"]
  LUT["IntrinsicsLUT"] --> RECT["Lens distortion rectification"]
  TM --> RECT
  RECT --> EXP["Cross-camera exposure harmonisation"]
  EXP --> OUT["RectifiedFrame and confidence"]
  EXP --> HLTH["ISPHealth and U1A61"]
```

Diagram D12 — `SVC-ISP` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["ValidFrame received"] --> B{"Intrinsics LUT hash valid?"}
  B -->|"no"| Z["Fail-silent ISP output and set U1A62"]
  B -->|"yes"| C["Black level demosaic tone map rectify"]
  C --> D{"Saturation ratio within bound assumption?"}
  D -->|"no"| Y["Flag glare or overexposure and lower confidence"]
  D -->|"yes"| E{"Exposure converged within debounce?"}
  E -->|"no"| Y
  E -->|"yes"| F["Publish RectifiedFrame with confidence"]
  Y --> G["SVC-StitchDisplay masks over-bright sector"]
  Z --> G
```

Diagram D13 — `SVC-ISP` sequence (normal + glare fault):

```mermaid
sequenceDiagram
  participant DES as "SVC-Deser"
  participant CAL as "SVC-ExtrinsicCal"
  participant ISP as "SVC-ISP"
  participant ST as "SVC-StitchDisplay"
  participant DEM as "ECU-SY-DEM"
  DES->>ISP: "ValidFrame and capture time"
  CAL->>ISP: "IntrinsicsLUT with valid hash"
  ISP->>ST: "RectifiedFrame and confidence"
  Note over DES,DEM: "Fault injection: direct sun glare saturates rear camera"
  DES-->>ISP: "ValidFrame with high luminance"
  ISP->>ST: "Low confidence and saturation flag"
  ISP->>DEM: "Report U1A61 after debounce"
  ST->>ST: "Mask over-bright sector and raise telltale"
```

### 6.3 SWC `SVC-ExtrinsicCal` — Signed Calibration and Warp LUT Management

**Role:** store and authenticate per-camera intrinsics, extrinsics and seam weights, generate ground-plane warp LUTs atomically with monotonic version and rollback. Traces `REQ-SVC-FUN-003`, `REQ-SVC-PRF-003`, `REQ-SVC-DIA-003`, `REQ-SVC-SEC-002`, `UTP-SVC-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CalibrationDID` | in | NvM / UDS `0x2E` / `0x31` | boot + signed update | Signed payload, CRC, monotonic version |
| `VariantManifest` | in | `ECU-SY-OTA` | boot | Signed vehicle geometry identifier |
| `WarpLUT` | out | `SVC-ISP`, `SVC-StitchDisplay` | boot + on commit | Fixed-point ground-plane map, CRC |
| `CalibrationValidity` | out | `SVC-StitchDisplay`, `ECU-AD-DC` | 10 ms *(illustrative)* | Valid/invalid, hash, version, `U1A62` |

Diagram D14 — `SVC-ExtrinsicCal` block architecture:

```mermaid
flowchart LR
  IN["Signed calibration DID and variant manifest"] --> VER["Signature version and CRC check"]
  VER --> ATO["Atomic NvM A B commit and rollback"]
  ATO --> LUT["Bounded warp LUT generation"]
  LUT --> OUT["WarpLUT publisher"]
  ATO --> VAL["CalibrationValidity and U1A62"]
  VAL --> MON["SVC-StitchDisplay"]
```

Diagram D15 — `SVC-ExtrinsicCal` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Calibration activation requested"] --> B{"Signature and CRC valid?"}
  B -->|"no"| Z["Reject and retain previous valid calibration"]
  B -->|"yes"| C{"Monotonic version newer and variant matches?"}
  C -->|"no"| Z
  C -->|"yes"| D["Generate bounded warp LUT"]
  D --> E{"LUT bounds and CRC check OK?"}
  E -->|"no"| Z
  E -->|"yes"| F["Atomic commit and publish CalibrationValidity"]
  Z --> G["Fail-silent stitched display and report U1A62"]
```

Diagram D16 — `SVC-ExtrinsicCal` sequence (normal + tampered calibration):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant CAL as "SVC-ExtrinsicCal"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration A B slots"
  participant ST as "SVC-StitchDisplay"
  participant DEM as "ECU-SY-DEM"
  TST->>CAL: "0x29 Authentication then 0x31 signed calibration"
  CAL->>HSM: "Verify signature and monotonic version"
  alt "signature valid"
    HSM-->>CAL: "OK"
    CAL->>NVM: "Atomic commit to inactive slot"
    CAL->>ST: "WarpLUT and CalibrationValidity OK"
  else "signature invalid"
    HSM-->>CAL: "Signature mismatch"
    CAL->>NVM: "Retain previous valid calibration"
    CAL->>ST: "CalibrationValidity INVALID and fail-silent"
    CAL->>DEM: "Report U1A62 and security event"
  end
```

### 6.4 SWC `SVC-StitchDisplay` — Projection, Occlusion Masking and Publication

**Role:** project rectified views to ground plane, blend seams with confidence weighting, mask any degraded sector explicitly, and publish `SurroundViewFrame`, `CameraHealth` and optional ISO 23150-13 feature/detection outputs. Traces `REQ-SVC-FUN-004`, `REQ-SVC-SAF-001`, `REQ-SVC-SAF-002`, `REQ-SVC-IF-003`, `UTP-SVC-004`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RectifiedFrame` | in | `SVC-ISP` | 30 fps *(illustrative)* | Confidence, exposure metadata |
| `WarpLUT` | in | `SVC-ExtrinsicCal` | boot + on commit | Signed fixed-point LUT |
| `SurroundViewFrame` | out | `HPC-COCKPIT` | 30 fps | SOME/IP, E2E metadata, validity flag |
| `CameraHealth` | out | `ECU-AD-DC`, `ECU-AD-PA` | 10 ms *(illustrative)* | ISO 23150-20 aligned health, calibration and disturbance flags |

Diagram D17 — `SVC-StitchDisplay` block architecture:

```mermaid
flowchart LR
  IN["RectifiedFrame and WarpLUT"] --> PRJ["Ground-plane projection"]
  PRJ --> BLEND["Confidence-weighted seam blending"]
  BLEND --> MASK["Explicit occlusion mask composer"]
  HEALTH["DeserHealth ISPHealth CalibrationValidity"] --> MASK
  MASK --> GATE["Dual-inverted display publication gate"]
  GATE --> PUB["SurroundViewFrame SOME/IP"]
  GATE --> HPUB["CameraHealth and DID snapshot"]
```

Diagram D18 — `SVC-StitchDisplay` decision flowchart (fail-safe branch):

```mermaid
flowchart TD
  A["Rectified frames and warp LUT"] --> B{"CalibrationValidity OK?"}
  B -->|"no"| Z["Fail-silent stitched display and retain last safe mask"]
  B -->|"yes"| C["Project and blend with confidence weights"]
  C --> D{"Any sector health bit set?"}
  D -->|"yes"| M["Draw occlusion mask and telltale for that sector"]
  D -->|"no"| E{"Seam confidence within bound assumption?"}
  E -->|"no"| M
  E -->|"yes"| F["Publish full 360-degree view"]
  M --> G["Publish masked view and SVC_DEGRADED"]
  Z --> G
```

Diagram D19 — `SVC-StitchDisplay` sequence (masking + diagnostic read):

```mermaid
sequenceDiagram
  participant ISP as "SVC-ISP"
  participant CAL as "SVC-ExtrinsicCal"
  participant ST as "SVC-StitchDisplay"
  participant HMI as "HPC-COCKPIT"
  participant PA as "ECU-AD-PA"
  participant TST as "Tester via DoIP"
  ISP->>ST: "RectifiedFrame and confidence per camera"
  CAL->>ST: "WarpLUT and CalibrationValidity"
  ST->>HMI: "SurroundViewFrame and validity flag"
  ST->>PA: "CameraHealth and occlusion mask"
  Note over ISP,TST: "Fault injection: one camera sector masked"
  ISP-->>ST: "Low confidence for CAM_FR"
  ST->>HMI: "Occlusion mask for front-right sector and telltale"
  ST->>PA: "SVC_DEGRADED and parking inhibit hint"
  TST->>ST: "UDS 0x19 and 0x22 read occlusion bitmask DID"
  ST-->>TST: "DTC status and health snapshot"
```

### 6.5 Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A60`–`U1A6F` *(assumption)* with status mask and sector snapshot | `REQ-SVC-DIA-001`, `REQ-SVC-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Capability vector, calibration hash/version, per-camera link health, occlusion bitmask, last capture skew, last frame digest *(assumption)*; writes require `0x27` / `0x29` | `REQ-SVC-DIA-004`, `REQ-SVC-SEC-003` |
| Routine control | UDS `0x31` | Intrinsics, extrinsics, seam weights; signed payload, CRC and monotonic version before NvM commit | `REQ-SVC-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-SVC-SEC-002`, `UC-SVC-005` |
| Security access / authentication | UDS `0x27` SecurityAccess, `0x29` Authentication | ISO 14229-1:2026 distinguishes `0x27` seed/key from `0x29` certificate-based authentication; calibration writes require authenticated elevation | `REQ-SVC-SEC-003`, `REQ-SVC-DIA-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-SVC-DIA-001` |

Diagram D20 — Calibration and signed A/B rollback sequence (traces `UC-SVC-005`, `REQ-SVC-SEC-002`, `REQ-SVC-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant CAL as "SVC-ExtrinsicCal"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>CAL: "0x29 Authentication"
  TST->>CAL: "0x31 signed extrinsic calibration payload"
  CAL->>HSM: "Verify signature CRC and monotonic version"
  alt "signature valid"
    HSM-->>CAL: "Verification OK"
    CAL->>NVM: "Atomic calibration commit"
    CAL-->>TST: "0x31 positive response"
  else "signature invalid"
    HSM-->>CAL: "Verification failed"
    CAL->>NVM: "Retain previous valid calibration"
    CAL->>DEM: "Report U1A62 and security event"
    CAL-->>TST: "0x31 negative response"
  end
  OTA->>CAL: "0x34 to 0x37 signed A/B image"
  CAL->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>CAL: "Activate new slot"
  else "hash invalid"
    HSM-->>CAL: "Roll back to golden slot and fail-silent display"
    CAL->>DEM: "Report U1A62"
  end
```

---

## 7. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware measurement; the sum is bounded by the 100 ms display-latency target *(illustrative)* and the D3 100–150 ms FTTI budget *(illustrative)*, with no path to brake or steering actuation.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Camera capture and GMSL2/FPD-Link deserialisation | `ECU-AD-CAM-F/R`, `ZCU-*` | 0–20 ms *(assumption)* | Sector mask on >100 ms frame timeout *(illustrative)* |
| Deserialiser CRC, counter and capture-time latch | `SVC-Deser` | 1–2 ms *(assumption)* | 3-frame debounce then sector quarantine |
| ISP, rectification and exposure harmonisation | `SVC-ISP` | 8–15 ms *(assumption)* | Shed QM seam quality, lower confidence, mask over-bright sector |
| Signed calibration check and warp LUT lookup | `SVC-ExtrinsicCal` | <=2 ms *(assumption)* | Fail-silent stitched display, `U1A62` |
| Ground-plane projection, blending and masking | `SVC-StitchDisplay` | 6–12 ms *(assumption)* | Draw occlusion mask and telltale |
| SOME/IP display publication and health | `SVC-StitchDisplay` | 2–4 ms *(assumption)* | Fail-silent gate, `SVC_DEGRADED` |
| **Total capture to display frame** | `ECU-AD-SVC` | **<=55 ms *(illustrative)* of 100 ms display target** | Preserves margin for HMI composition and occlusion telltale |

---

## Reality Cross-Check

- **ISO 23150 status:** ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 (published 2026-06) defines the modular logical/semantic sensor-to-fusion interface; ISO 23150:2023 was withdrawn on 2026-06-29. ISO 23150-13 covers camera feature/detection/advanced-detection logical outputs and ISO 23150-20 covers sensor performance, health, calibration and common sensor input; **electrical, mechanical and raw-data interfaces are explicitly out of scope**, so GMSL2/FPD-Link raw frames and MIPI CSI-2 remain supplier-specific physical links (`https://www.iso.org/standard/87965.html`, `https://www.iso.org/standard/87976.html`, `https://www.iso.org/standard/83293.html`, accessed 2026-12-26).
- **AUTOSAR AP R24-11 `ara::adi::sensoritf`:** ISO 23150 information is carried by **non-platform services** over `ara::com`; `SWS_ADI_00005` requires consumers to process sensor data by package timestamp, not arrival time; capability vectors are fixed at design time; sensor control/calibration is **not supported** by ADI and must be routed through UDS `0x31` / OEM service. Standardised ADI signals (`SensorHealthInformationInterface`, `SensorTimeSync`, `SensorExternalDisturbed`, `SensorDefectReason:kThermalDefect`, `StatusSensorHeating`, `StatusSensorCleaning`, `InterfaceCycleTimeVariation`) replace private `DEGRADED_PERCEPTION` flags where ISO 23150-13/-20 outputs are enabled.
- **ADAS HPC SEooC / FFI caveats:** AUTOSAR Adaptive Platform is at best a **Safety Element out of Context (SEooC)** (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, accessed 2026-12-26); ISO 26262-9:2018 Clause 5 / Figure 2 governs decomposition, coexistence and dependent-failure analysis (`https://www.iso.org/standard/68391.html`, accessed 2026-12-26). Shared GPU/NPU/DDR with QM cockpit infotainment requires measured FFI evidence; ASIL-B *(illustrative)* display-integrity claims cannot rest on middleware alone.
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; `SVC-StitchDisplay` explicitly owns timeout, liveliness and sector-masking reactions.
- **UN R152 2026 AEBS/ADS boundary:** UN R152 Supplement 6 to the 02 series (ECE/TRANS/WP.29/2026/84, adopted June 2026, entry into force pending) requires AEBS deactivation while an ADS feature is active and automatic reactivation upon ADS deactivation (`https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`, accessed 2026-12-26). This interlock is executed by `ECU-AD-DC` / `ECU-AD-CA` / `ECU-CH-CA`; `ECU-AD-SVC` is an advisory display/context producer and has no vote in AEBS or MRM actuation.
- **Production reality gap:** `ECU-AD-SVC` is an `HPC-COCKPIT` / `HPC-ADAS` virtual ECU partition aggregating physical camera modules `ECU-AD-CAM-F/R` at `ZCU-*`; not every vehicle has 6 cameras or ISO 23150-13 object outputs. Camera rolling-shutter and exposure-start skew dominate real association error beyond the +/-500 ns AVB gPTP network target; the <1 ms cross-camera skew here is an *(assumption)* to be measured on target hardware. Every ASIL, latency, power and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-SVC` is a QM/low-ASIL display aggregation function that masks affected sectors on camera loss and is never an MRM actuator. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property pending OEM homologation and G2 evidence.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150-13:2026 (camera logical interface) and ISO 23150-20:2026 (sensor performance, health, calibration and common sensor input): https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
2. ISO 23150-1:2026 (general principles) and ISO 23150-2:2026 (object-level interfaces): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html — accessed 2026-12-26.
3. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
4. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`, sensor health/calibration signals): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26; AUTOSAR AP R24-11 Platform Design (SEooC): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — E2E Protocol Specification (Profile 5, detection-only semantics): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26; AUTOSAR FO R24-11 TSN features (802.1AS, +/-500 ns AVB target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
6. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html — accessed 2026-12-26; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html — accessed 2026-12-26; ISO 16750 environmental conditions: https://www.iso.org/standard/68392.html — accessed 2026-12-26.
7. UNECE UN R152 Supplement 6 to 02 series (AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R10 EMC: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-10-uniform-provisions-concerning-electromagnetic-compatibility — accessed 2026-12-26.
8. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

