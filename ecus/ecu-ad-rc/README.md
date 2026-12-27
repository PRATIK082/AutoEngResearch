# ECU-AD-RC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-rc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-rc.md).

# ECU-AD-RC — Radar/Camera Sensor ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-RC` (Radar & Camera ECU, `USER-40`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-RC-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-001`, `UC-AD-002`, `UC-AD-005`, `UC-AD-007`, `UC-AD-010`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-RC-001` | Forward vehicle, pedestrian and cyclist detection feeding AEB | `UC-AD-001` | Ignition on, front radar/camera calibrated, within ODD *(assumption)* | Fused front object with class, range, radial velocity and covariance before AEB deadline | Source disagreement or E2E loss -> `DEGRADED_PERCEPTION` / omit unconfirmed object; supervisor mismatch -> MRM in `SAFETY-ISLAND` |
| `UC-RC-002` | Lead-object tracking for ACC stop-and-go headway | `UC-AD-002` | `ECU-AD-ACC` active, valid ego velocity and gPTP lock | Stable lead track with existence probability and low range-rate jitter *(illustrative)* | Track coast then drop; freeze headway briefly *(illustrative)* then request ACC cancel via `ECU-AD-DC` |
| `UC-RC-003` | Low-speed front obstacle and VRU fusion for automated parking approach | `UC-AD-005` | Low speed, gear selected, camera exposure within limits | Close-range fused object handed to `ECU-AD-PA` safety corridor | Camera glare/icing or radar near-range blind zone -> inhibit automated parking and flag degradation |
| `UC-RC-004` | Fused front object and road-user context for traffic-sign / speed-limit assist | `UC-AD-007` | `ECU-AD-TSR` active, front camera calibrated | Camera detection-level road-object signals accompany fused front objects | Low ISP confidence or extrinsic checksum fail -> conservative limit, no object promotion |
| `UC-RC-005` | Front perception input to L3 ODD supervision and MRM | `UC-AD-010` | `VAR-PSUV-001` hardware present, dual-channel diversity healthy | Dual-source front object list plus health vector to `ECU-AD-ADS` / `ECU-AD-CA` | Timestamp jump, frozen object list or channel divergence -> transition demand / MRM via `SAFETY-ISLAND` |
| `UC-RC-006` | Cold start, sensor bring-up, calibration verification, diagnostics and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed calibration hash accepted, UDS/DoIP reachable | Boot or calibration hash mismatch -> retain previous valid calibration, golden slot rollback, fail-silent D3 |

Diagram D3 — Use-case to SWC allocation (traces all `UC-RC-*` and `REQ-RC-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-RC-001 AEB front object"] --> S3["RC-AssocFuse"]
  U2["UC-RC-002 ACC lead track"] --> S3
  U3["UC-RC-003 low speed parking approach"] --> S3
  U4["UC-RC-004 sign and road object context"] --> S2["RC-CamISPPrep"]
  U5["UC-RC-005 L3 ODD and MRM"] --> S4["RC-HealthSyncIf"]
  U6["UC-RC-006 bring-up calibration and OTA"] --> S4
  S1["RC-RadarSigProc"] --> S3
  S2 --> S3
  S3 --> S4
  S4 --> O1["ECU-AD-SF and ECU-AD-CA"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-RC-<TYPE>-NNN` and trace back to canonical `ECU-AD-RC` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-FUN-001` | `ECU-AD-RC` shall process front radar chirps through range/velocity FFT, CFAR peak detection, clustering and multi-object tracking to output radar object position, radial velocity, RCS *(illustrative)* and covariance. | ASIL-D *(illustrative)* / P1 | `UTP-RC-001`, `ITP-RC-003` | `ECU-AD-RC`, `REQ-AD-FUN-002`; `UC-RC-001` |
| `REQ-RC-FUN-002` | `ECU-AD-RC` shall perform camera ISP (black-level, demosaic, tone mapping, lens distortion correction), exposure control and 2D object / lane-feature preprocessing on the front camera stream. | ASIL-B *(illustrative)* / P1 | `UTP-RC-002`, `ITP-RC-004` | `ECU-AD-RC`, `REQ-AD-FUN-002`; `UC-RC-004` |
| `REQ-RC-FUN-003` | `ECU-AD-RC` shall time-align radar objects and camera detections, associate them with calibrated extrinsics and gated Mahalanobis distance, and publish a fused front-object list with existence probability and per-source flags. | ASIL-D *(illustrative)* / P1 | `STP-RC-003`, `ITP-RC-005` | `ECU-AD-RC`, `REQ-AD-FUN-002`; `UC-RC-001`, `UC-RC-002` |
| `REQ-RC-FUN-004` | `ECU-AD-RC` shall publish sensor health, capability vector, calibration validity and degradation bits to `ECU-AD-DC` and gate front-object publication on timebase and integrity checks. | ASIL-D *(illustrative)* / P1 | `ITP-RC-006` | `ECU-AD-RC`, `REQ-AD-DIA-002`; `UC-RC-005`, `UC-RC-006` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-PRF-001` | Radar capture-to-object and camera frame-to-detection pipelines shall complete within a 20 ms fused front-object publication cycle *(illustrative)*; a deadline miss exceeding 50 ms *(illustrative)* shall escalate to source quarantine and `DEGRADED_PERCEPTION`. | ASIL-D *(illustrative)* / P1 | `STP-RC-004` (HIL timestamp trace) | `ECU-AD-RC`, `REQ-AD-PRF-001`, `REQ-AD-PRF-002`; `UC-RC-001` |
| `REQ-RC-PRF-002` | gPTP capture-timestamp alignment between radar and camera shall be <1 ms *(assumption)*; an AVB synchronization target of +/-500 ns over 7 hops at 100 Mb/s is cited from AUTOSAR TSN explanation as a network target, not an automotive capture-skew guarantee. | ASIL-D *(illustrative)* / P1 | `STP-RC-005` | `ECU-AD-RC`, `REQ-AD-PRF-003`, `REQ-AD-IF-005`; `UC-RC-005` |
| `REQ-RC-PRF-003` | Front camera framing shall run at 30–60 fps *(illustrative)* and radar detection at a 20–60 ms cycle *(illustrative)*; a 100 ms camera frame timeout or 3-frame fault debounce *(illustrative)* shall quarantine the camera source; a 3-cycle radar E2E error debounce *(illustrative)* shall quarantine the radar source. | ASIL-B/D *(illustrative)* / P1 | `ITP-RC-007` (fault injection) | `ECU-AD-RC`, `REQ-AD-PRF-005`; `UC-RC-001` |
| `REQ-RC-PRF-004` | The ASIL-D `ECU-AD-RC` partition shall reserve worst-case CPU/NPU/DSP execution time with static resource groups, <=60 % steady-state compute *(assumption)*, so safety checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-RC-008` (load and DVFS stress) | `ECU-AD-RC`, `REQ-AD-PRF-007`; `UC-RC-006` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-SAF-001` | `ECU-AD-RC` implements the allocation of Safety Goal `SG-AD-001` (no unintended deceleration or steering request from a perception fault): ASIL-D *(illustrative)* front-object integrity requirement decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9 Clause 5 *(illustrative decomposition)*. | ASIL-D *(illustrative)* / P1 | `ATP-RC-001`, `STP-RC-006`, fault injection | `ECU-AD-RC`, `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; `UC-RC-001`, `UC-RC-005` |
| `REQ-RC-SAF-002` | Technical Safety Requirement `TSR-RC-001`: detection of E2E CRC/counter faults, timestamp discontinuities, calibration checksum mismatch, frozen outputs and radar/camera association divergence shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (fail-silent front-object output, `DEGRADED_PERCEPTION` flag, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-RC-007` | `ECU-AD-RC`, `REQ-AD-PRF-001`, `REQ-AD-SAF-005`; `UC-RC-001` |
| `REQ-RC-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `ECU-AD-RC` partition and QM NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-RC-008`, `ITP-RC-009` | `ECU-AD-RC`, `REQ-AD-SAF-004`; `UC-RC-005` |
| `REQ-RC-SAF-004` | SOTIF measures per ISO 21448 shall address glare, low-radar-reflectivity targets, rain/ice radome attenuation, occlusion and sensor blind zones by cross-modality plausibility, ODD restriction and degradation flags when no E/E fault is present. | ASIL-B/D *(illustrative)* / P1 | `ATP-RC-002` (scenario catalogue) | `ECU-AD-RC`, `REQ-AD-SAF-006`; `UC-RC-001`, `UC-RC-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-SEC-001` | Sensor streams and front-object publications shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on bus segments; Communication Management Identity and Access Management shall authorise every `ara::adi::sensoritf` subscription. | CAL 3 *(assumption)* / P1 | `ITP-RC-010`, `STP-RC-009` | `ECU-AD-RC`, `REQ-AD-SEC-001`; `UC-RC-005` |
| `REQ-RC-SEC-002` | Secure boot with signed images, signed calibration payloads and model-hash verification shall gate activation of `ECU-AD-RC`; a signature failure shall select the golden A/B slot, fail-silent the front-object output and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-RC-011` | `ECU-AD-RC`, `REQ-AD-SEC-002`; `UC-RC-006` |
| `REQ-RC-SEC-003` | Diagnostic and calibration access via UDS shall require an authenticated diagnostic session (`0x29` SecurityAccess); unsigned `0x2E` / `0x31` requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-RC-012` | `ECU-AD-RC`, `REQ-AD-DIA-003`; `UC-RC-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-DIA-001` | `ECU-AD-RC` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values cited from D3 baseline)*. | QM–ASIL-D / P1 | `ITP-RC-013` | `ECU-AD-RC`, `REQ-AD-DIA-001`; `UC-RC-006` |
| `REQ-RC-DIA-002` | Radar link CRC, E2E counter/timeout, camera frame timeout, ISP CRC, calibration checksum and thermal faults shall set source-specific DTCs in the `U1A10`–`U1A3F` *(illustrative numbering; `U1A10` allocated to `ECU-AD-RC` in the D3 baseline)* range and set the matching `DEGRADED_PERCEPTION` bit in the `ECU-AD-DC` health DID *(assumption)*. | ASIL-B/D *(illustrative)* / P1 | `STP-RC-010`, `ITP-RC-014` | `ECU-AD-RC`, `REQ-AD-DIA-002`; `UC-RC-001` |
| `REQ-RC-DIA-003` | Calibration routines (`0x31` RID for camera intrinsics, radar-camera extrinsics and radar alignment) shall verify signed payload and checksum before commit to non-volatile storage; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-RC-015` | `ECU-AD-RC`, `REQ-AD-DIA-003`; `UC-RC-006` |
| `REQ-RC-DIA-004` | `ECU-AD-RC` shall expose DID values for capability vector, calibration hash, last gPTP sync error, degradation bitmask and last pre-event front-object snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-RC-011` | `ECU-AD-RC`, `REQ-AD-DIA-004`; `UC-RC-005` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate front mono/stereo camera and long-range radar association with L2 AEBS/ACC front-object thresholds *(illustrative)*; LiDAR-backed redundancy is not required. | QM / P1 | `ATP-RC-003` | `ECU-AD-RC`, `REQ-AD-CFG-001`; `UC-RC-001`, `UC-RC-002` |
| `REQ-RC-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the full front radar + high-resolution camera parameter set, dual-channel object plausibility to `ECU-AD-CA` and L3 ODD health flags *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-RC-004` | `ECU-AD-RC`, `REQ-AD-CFG-002`; `UC-RC-005` |
| `REQ-RC-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the UN R152 AEBS / UN R151 BSIS-derived front-object corridor and heavy-vehicle radar detection profile *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent ADAS activation. | ASIL-D *(illustrative)* / P1 | `ATP-RC-005`, `ITP-RC-016` | `ECU-AD-RC`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-RC-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-IF-001` | Ingress and egress shall follow ISO 23150 logical semantics (object level, camera feature/detection level, radar detection level, sensor performance and sensor health information); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services, with the optional-signal capability vector fixed at design time *(standard: AUTOSAR AP SWS Sensor Interfaces)*. | ASIL-D *(illustrative)* / P1 | `ITP-RC-017` (schema and capability conformance) | `ECU-AD-RC`, `REQ-AD-IF-001`; `UC-RC-001` |
| `REQ-RC-IF-002` | Consumers shall process incoming sensor data according to the timestamp inside the package, not package arrival time *(standard: `SWS_ADI_00005`)*; object attributes shall use SI units (m, m/s, s, rad), little-endian payloads on automotive Ethernet and explicit network byte order in SOME/IP payloads; DDS topics shall carry QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-RC-018` | `ECU-AD-RC`, `REQ-AD-IF-002`; `UC-RC-002`, `UC-RC-005` |
| `REQ-RC-IF-003` | Safety-related periodic radar/camera and front-object streams shall use AUTOSAR E2E Profile 5 with an 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and a system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E only detects faults, so `RC-AssocFuse` and `RC-HealthSyncIf` shall implement the consumer reaction. | ASIL-D *(illustrative)* / P1 | `ITP-RC-019` (E2E fault injection) | `ECU-AD-RC`, `REQ-AD-IF-003`; `UC-RC-001` |
| `REQ-RC-IF-004` | IEEE 802.1AS gPTP shall provide the single domain timebase, with 802.1Qbv scheduled gates, 802.1CB frame replication/elimination and MACsec on the backbone; `ECU-AD-RC` shall publish `FrontObjectList` DDS and a `SensorHealth` SOME/IP service to `ECU-AD-DC` and `ECU-AD-CA`. | ASIL-D *(illustrative)* / P1 | `STP-RC-012`, `ITP-RC-020` | `ECU-AD-RC`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-RC-005` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-RC-ENV-001` | Hosted hardware and sensor front-ends shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for under-hood / exterior radar-radome and front-camera mounting locations. | QM–ASIL-D / P1 | `STP-RC-013` (environmental qualification) | `ECU-AD-RC`, `ECU-AD-FR`, `ECU-AD-CAM-F`, `REQ-AD-ENV-001`; `UC-RC-006` |
| `REQ-RC-ENV-002` | Camera lens and radar radome heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and redundant CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-RC-014` (crank-dip test) | `ECU-AD-RC`, `REQ-AD-ENV-002`; `UC-RC-006` |
| `REQ-RC-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM vision inference and non-safety logging; the ASIL-D radar/association/health runnables and safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-RC-015` (thermal chamber + DVFS stress) | `ECU-AD-RC`, `REQ-AD-ENV-003`; `UC-RC-006` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan may verify it, and every `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-RC-001` Domain intent | Front radar/camera perception cluster delivers time-aligned front objects and health to D3 fusion and independent safety supervision across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-RC-001` | Vehicle acceptance of AEB/ACC/L3 front-perception intent | `ECU-AD-RC` |
| `SYS.1` | `SYS1-RC-001` Vehicle/system requirements | `SG-AD-001` ASIL-D *(illustrative)* allocation, UN R152 / UN R157 scenario envelope, end-to-end FTTI 100–150 ms *(illustrative)* | SYS.1 Extract | HARA, Safety Goals | `ATP-RC-002` | Proving-ground and scenario-catalogue acceptance including glare and low-reflectivity cases | `ECU-AD-RC`, `REQ-RC-SAF-001` |
| `SYS.2` | `SYS2-RC-001` System allocation and TSR | Allocate radar/camera front-ends to `ZCU-FL`, `ECU-AD-RC` to `HPC-ADAS` ASIL-D partition, independent evaluator to `SAFETY-ISLAND`; `TSR-RC-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-RC-001` | System/HIL test of partitioning, FFI, safe-state and fault reaction | `ECU-AD-RC`, `REQ-RC-SAF-002` |
| `HWE` | `HWE-RC-001` Hardware requirements | ADAS SoC with DSP/NPU + lockstep safety MCU, 100BASE-T1 and GMSL2 deserialiser interfaces, HSM, independent power/clock, UN R10 and ISO 16750 qualification | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-RC-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-RC`, `ECU-AD-FR`, `ECU-AD-CAM-F` |
| `SWE.1` | `SWE1-RC-001` Software requirements / SSR | ISO 23150 semantics, capability vector, timestamp-based processing, E2E Profile 5 check + reaction, plausibility, quarantine, DTC/UDS behaviour | SWE.1 | SSR, software requirements | `ITP-RC-001` | Interface, safety-mechanism and diagnostic integration test | `ECU-AD-RC`, `REQ-RC-FUN-003`, `REQ-RC-IF-003` |
| `SWE.2` | `SWE2-RC-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP + `ara::adi::sensoritf`, isolated ASIL-D partition, Classic safety-MCU supervision via RTE/VFB | SWE.2 | Software architectural design | `ITP-RC-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-RC` |
| `SWE.3` | `SWE3-RC-001` Module / detailed design | FFT/CFAR/clustering/tracking runnables, ISP pipeline, extrinsic projection and association gate, gPTP alignment buffer, dual-inverted safety enable, bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-RC-001` | Module unit test with boundary, glare, occlusion and fault-input vectors | `ECU-AD-RC` |
| `SWE.4` | `SWE4-RC-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter and timestamp guard before publication, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-RC-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D guards)*, WCET and memory measurement | `ECU-AD-RC` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-RC-001`..`ATP-RC-005` | `DOM-RC-001`, `SYS1-RC-001` | `REQ-RC-FUN-*`, `REQ-RC-SAF-004`, `REQ-RC-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-RC-001..006` scenarios pass; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-RC-001`..`STP-RC-015` | `SYS2-RC-001`, `HWE-RC-001` | `SYS2-RC-001`, `HWE-RC-001` | `**Status**: Approved` on `HWE` | HIL fault injection passes; FFI, timebase and power/thermal budgets verified |
| Integration | `ITP-RC-001`..`ITP-RC-020` | `SWE1-RC-001`, `SWE2-RC-001` | `SWE1-RC-001`, `SWE2-RC-001` | `**Status**: Approved` on `SWE.2` | ISO 23150 schema, `ara::adi::sensoritf` capability vector, E2E/SecOC/MACsec, UDS/DoIP verified |
| Unit | `UTP-RC-001`..`UTP-RC-004` | `SWE3-RC-001`, `SWE4-RC-001` | `SWE3-RC-001`, `SWE4-RC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-RC-001` through `UTP-RC-002`):

```mermaid
flowchart LR
  D["DOM-RC-001"] --> S1["SYS1-RC-001"]
  S1 --> S2["SYS2-RC-001"]
  S2 --> H["HWE-RC-001"]
  H --> W1["SWE1-RC-001"]
  W1 --> W2["SWE2-RC-001"]
  W2 --> W3["SWE3-RC-001"]
  W3 --> W4["SWE4-RC-001"]
  A["ATP-RC-001"] -.->|"Verifies"| S1
  ST["STP-RC-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-RC-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-RC-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC | Role | ASIL *(illustrative)* | Hosting partition | Scheduling context | Primary inputs | Primary outputs |
|---|---|---|---|---|---|---|
| `RC-RadarSigProc` | Radar FFT, CFAR, clustering, tracking | ASIL-D | `HPC-ADAS` ASIL-D partition + DSP | 10 ms periodic *(illustrative)*; highest safety priority | `RadarDetection`, `RadarObject`, gPTP stamp | `TrackedRadarObject`, radar health |
| `RC-CamISPPrep` | Camera ISP and vision preprocessing | ASIL-B *(ASIL-D health wrapper)* | `HPC-ADAS` ISP/NPU partition | 16.7 ms / 30 fps or 33.3 ms *(illustrative)* | GMSL2 frames, exposure feedback, intrinsics | `CameraDetection`, `CameraFeature`, ISP health |
| `RC-AssocFuse` | Radar-camera time alignment, association, fused front-object generation | ASIL-D | `HPC-ADAS` ASIL-D partition | 20 ms periodic *(illustrative)* | `TrackedRadarObject`, `CameraDetection`, extrinsics | `FrontObjectList`, covariance, degradation mask |
| `RC-HealthSyncIf` | Sensor health, 802.1AS timebase supervision, E2E/UDS interface output | ASIL-D | `HPC-ADAS` ASIL-D partition + safety MCU bridge | 10 ms monitor + event-driven diagnostics *(illustrative)* | Health signals, E2E status, gPTP state, UDS requests | `SensorHealth`, `FrontObjectList` publication gate, DTC/DID/RID |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-RC-FUN-001..004`, `REQ-RC-SAF-002`, `REQ-RC-SAF-004`):

```mermaid
flowchart TD
  A["Radar and camera frames with gPTP capture stamp"] --> B{"Capability vector and calibration hash valid?"}
  B -->|"no"| Z["Fail-silent output and U1A10 DTC"]
  B -->|"yes"| C{"Timestamp skew within 1 ms assumption?"}
  C -->|"no"| Y["Quarantine skewed source and set DEGRADED_PERCEPTION"]
  C -->|"yes"| D["RC-RadarSigProc FFT CFAR cluster track"]
  C -->|"yes"| E["RC-CamISPPrep ISP rectify detect"]
  D --> F{"E2E Profile 5 CRC counter OK?"}
  E --> G{"Frame CRC ISP and exposure OK?"}
  F -->|"no"| Y
  G -->|"no"| Y
  F -->|"yes"| H["RC-AssocFuse projection and gated association"]
  G -->|"yes"| H
  H --> I{"Cross-modal plausibility and covariance within bounds?"}
  I -->|"no"| X["Publish single-source tracks with degradation flag"]
  I -->|"yes"| J["Fused FrontObjectList with existence probability"]
  J --> K{"Health and thermal window OK?"}
  K -->|"no"| Z
  K -->|"yes"| L["Publish DDS and SensorHealth over SOME/IP"]
  X --> L
  Y --> L
```

Diagram D6 — Capture-to-publication and fault-injection sequence (traces `REQ-RC-PRF-001`, `REQ-RC-IF-002`, `REQ-RC-IF-003`, `STP-RC-007`):

```mermaid
sequenceDiagram
  participant RDR as "ECU-AD-FR"
  participant CAM as "ECU-AD-CAM-F"
  participant ZCU as "ZCU-FL"
  participant RS as "RC-RadarSigProc"
  participant CS as "RC-CamISPPrep"
  participant AF as "RC-AssocFuse"
  participant HS as "RC-HealthSyncIf"
  participant SF as "ECU-AD-SF"
  participant ISL as "SAFETY-ISLAND supervisor"
  RDR->>ZCU: "Radar detections and objects with capture timestamp"
  CAM->>ZCU: "GMSL2 frames with capture timestamp"
  ZCU->>RS: "RadarDetection E2E Profile 5 and gPTP time"
  ZCU->>CS: "Frame pool and gPTP time"
  RS->>AF: "TrackedRadarObject and covariance"
  CS->>AF: "CameraDetection and confidence"
  AF->>HS: "FrontObjectList candidate and degradation mask"
  HS->>SF: "DDS FrontObjectList with QoS deadline"
  HS->>ISL: "Health vector and object-list digest"
  Note over CAM,HS: "Fault injection: inject camera glare and stale timestamp"
  CS-->>AF: "Low-confidence detection and timestamp jump"
  AF->>HS: "Quarantine camera and radar-only tracks"
  HS->>SF: "DEGRADED_PERCEPTION bit and radar-only list"
  HS->>ISL: "Degradation verdict within 20 ms assumption"
```

Diagram D7 — `ECU-AD-RC` operating state machine (traces `REQ-RC-SAF-002`, `REQ-RC-DIA-001`, `UC-RC-006`):

```mermaid
stateDiagram-v2
  state "BOOT_SECURE signed boot and self-test" as BOOT
  state "CALIB_CHECK hash and capability vector check" as CALIB
  state "SYNC_LOCK gPTP holdover and sensor bring-up" as SYNC
  state "ACTIVE_FULL dual-modality fusion" as FULL
  state "ACTIVE_DEGRADED single-modality or reduced ODD" as DEG
  state "FAIL_SILENT no front-object publication" as SILENT
  state "SERVICE UDS diagnostics and calibration" as SERVICE
  [*] --> BOOT
  BOOT --> SILENT : "signature or hardware self-test failed"
  BOOT --> CALIB : "secure boot pass"
  CALIB --> SILENT : "calibration hash or manifest invalid"
  CALIB --> SYNC : "signed calibration accepted"
  SYNC --> SILENT : "100 ms holdover expired assumption"
  SYNC --> FULL : "gPTP lock and both sources healthy"
  FULL --> DEG : "one source quarantined"
  DEG --> FULL : "both sources recovered for 500 ms assumption"
  DEG --> SILENT : "recovery timeout or second source fault"
  FULL --> SILENT : "timestamp jump or E2E debounce trip"
  SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `RC-RadarSigProc` — Radar FFT, Clustering and Object Tracking

**Role:** convert front-radar detection data into tracked radar objects with range, range-rate, azimuth, RCS *(illustrative)* and covariance, tagged with the originating gPTP capture time. Traces `REQ-RC-FUN-001`, `REQ-RC-PRF-001`, `REQ-RC-IF-001`, `REQ-RC-IF-003`, `REQ-RC-SAF-002`, `UTP-RC-001`.

**Inputs / outputs:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RadarDetection` | in | `ECU-AD-FR` via `ZCU-FL` | 20–60 ms *(illustrative)* | m, m/s, rad; ISO 23150 radar detection level, E2E Profile 5, SecOC MAC |
| `RadarObject` | in | `ECU-AD-FR` | 20–60 ms *(illustrative)* | ISO 23150 potentially moving object, timestamped |
| `TimeStamp_gPTP` | in | `RC-HealthSyncIf` | event + 10 ms *(illustrative)* | 802.1AS domain time, holdover status |
| `RadarExtrinsics` | in | `RC-HealthSyncIf` | boot + on calibration | signed calibration DID, checksum |
| `TrackedRadarObject` | out | `RC-AssocFuse` | 20 ms *(illustrative)* | SI units, covariance, track ID, source health |
| `RadarHealth` | out | `RC-HealthSyncIf` | 10 ms *(illustrative)* | CRC/counter status, blockage estimate, temperature |

Diagram D8 — `RC-RadarSigProc` block architecture:

```mermaid
flowchart LR
  IN["E2E check and timestamp latch"] --> FFT["Range FFT and Doppler FFT"]
  FFT --> CFAR["CFAR peak detection"]
  CFAR --> CL["DBSCAN-style clustering assumption"]
  CL --> TRK["Kalman track prediction and update"]
  CAL["RadarExtrinsics and calibration hash"] --> TRK
  TRK --> GATE["Track quality and covariance gate"]
  GATE --> OUT["TrackedRadarObject publisher"]
  GATE --> HLTH["RadarHealth and E2E status"]
  HLTH --> MON["RC-HealthSyncIf"]
```

Diagram D9 — `RC-RadarSigProc` decision flowchart:

```mermaid
flowchart TD
  A["Receive RadarDetection"] --> B{"E2E Profile 5 CRC and counter OK?"}
  B -->|"no"| E["Increment E2E fault counter and report"]
  B -->|"yes"| C{"Timestamp delta within 1 ms assumption?"}
  C -->|"no"| F["Flag time jump and quarantine frame"]
  C -->|"yes"| D["FFT CFAR and clustering with bounded loops"]
  D --> G{"Cluster count within static buffer limit?"}
  G -->|"no"| H["Truncate to bounded limit and set overflow flag"]
  G -->|"yes"| I["Associate detections to tracks by gated distance"]
  H --> I
  I --> J{"Track confirmed after M-of-N hits assumption?"}
  J -->|"no"| K["Keep tentative track and coast"]
  J -->|"yes"| L["Publish TrackedRadarObject with covariance"]
  E --> M["3-cycle debounce assumption then source quarantine"]
  F --> M
```

Diagram D10 — `RC-RadarSigProc` sequence (normal + fault):

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL"
  participant E2E as "E2E supervision"
  participant FFT as "FFT and CFAR"
  participant TRK as "Tracker"
  participant AF as "RC-AssocFuse"
  participant HS as "RC-HealthSyncIf"
  ZCU->>E2E: "RadarDetection with Counter CRC DataID"
  E2E->>FFT: "Verified sample buffer and capture time"
  FFT->>TRK: "Cluster centroids and radial velocity"
  TRK->>AF: "TrackedRadarObject and covariance"
  TRK->>HS: "RadarHealth OK"
  Note over ZCU,HS: "Fault injection: counter jump greater than MaxDeltaCounter"
  ZCU-->>E2E: "WRONGSEQUENCE frame"
  E2E->>HS: "E2E_P05STATUS_WRONGSEQUENCE"
  HS->>AF: "Quarantine radar source after 3-cycle debounce assumption"
```

Diagram D11 — `RC-RadarSigProc` state view:

```mermaid
stateDiagram-v2
  state "INIT static buffer allocation" as INIT
  state "ACQUIRE E2E and timestamp check" as ACQ
  state "PROCESS FFT CFAR cluster track" as PROC
  state "PUBLISH tracked objects" as PUB
  state "COAST hold tracks for debounce window" as COAST
  state "QUARANTINE radar source degraded" as QUAR
  [*] --> INIT
  INIT --> ACQ : "calibration hash valid"
  ACQ --> QUAR : "E2E error debounce tripped"
  ACQ --> PROC : "valid frame and timestamp"
  PROC --> PUB : "WCET within 10 ms assumption"
  PROC --> QUAR : "buffer overflow or WCET overrun"
  PUB --> ACQ : "next cycle"
  PUB --> COAST : "no confirmed detection"
  COAST --> ACQ : "detection recovered"
  COAST --> QUAR : "coast timeout assumption"
  QUAR --> ACQ : "3 healthy cycles assumption"
```

**Scheduling:** `RC_RadarProtect()` on ASIL-D core at 10 ms *(illustrative)*, WCET 3–5 ms *(assumption)*; `RC_RadarTrack()` 20 ms *(illustrative)*, WCET 4–6 ms *(assumption)*; `RC_RadarHealth()` 10 ms *(illustrative)*; all runnables statically allocated, no heap, bounded loop caps *(assumption: <=256 clusters per frame)*.

**Calibration:** radar channel offsets, chirp slope, antenna array phase, extrinsic yaw/pitch/roll and detection threshold stored as signed DID payloads with CRC and monotonic calibration version; commit only via authenticated `0x31` routine with rollback on checksum failure (`REQ-RC-DIA-003`).

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| E2E CRC error / counter jump | AUTOSAR E2E Profile 5 `E2E_P05Check` | 3 cycles *(illustrative)* | `U1A11` | `0x19` read, quarantine radar, set degradation bit |
| Radar MMIC / link timeout | Frame reception timeout 100 ms *(illustrative)* | 3 cycles *(illustrative)* | `U1A12` | `0x19`, `0x22` DID link health, radar-only fusion off |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A13` | `0x19`, discard frame, request `SYNC_LOCK` re-evaluation |
| Calibration checksum mismatch | Signed hash compare at boot | immediate | `U1A14` | `0x31` rollback to previous valid set, fail-silent |
| Cluster/track buffer overflow | Bounded-index guard | immediate | `U1A15` | `0x19`, truncate and flag reduced-object confidence |

**SWE.3 / SWE.4 design rules:** fixed-size `static` detection and track arrays; every loop bound derived from a compile-time constant; dual-inverted `enable` / `enable_inv` words for the radar publication gate; E2E check result consumed before any track update; `Dem_ReportErrorStatus()` on debounced faults; MISRA C:2025 / CERT C compliant static functions with explicit initialisation and no recursion.

---

### 6.2 SWC `RC-CamISPPrep` — Camera Image / ISP and Vision Preprocessing

**Role:** turn raw front-camera frames into rectified, exposure-normalised imagery plus 2D object and lane-feature detections with confidence and capture timestamp. Traces `REQ-RC-FUN-002`, `REQ-RC-PRF-003`, `REQ-RC-SAF-004`, `REQ-RC-IF-002`, `UTP-RC-002`.

**Inputs / outputs:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CamFrameRaw` | in | `ECU-AD-CAM-F` via `ZCU-FL` GMSL2 | 30–60 fps *(illustrative)* | Frame counter, link CRC, capture timestamp |
| `CamIntrinsics` | in | `RC-HealthSyncIf` | boot + on calibration | Signed lens/distortion table, checksum |
| `ExposureFeedback` | out | `ECU-AD-CAM-F` | per frame *(illustrative)* | Exposure time, gain; link-authenticated |
| `CameraDetection` | out | `RC-AssocFuse` | 20 ms *(illustrative)* | Bounding box in m/rad after ground-plane projection, confidence, E2E Profile 5 |
| `CameraFeature` | out | `RC-AssocFuse`, `ECU-AD-TSR` via `ECU-AD-SF` | 20 ms *(illustrative)* | ISO 23150 camera feature level, road-object attributes |
| `IspHealth` | out | `RC-HealthSyncIf` | 10 ms *(illustrative)* | Glare estimate, icing/blur score, frame timeout flag |

Diagram D12 — `RC-CamISPPrep` block architecture:

```mermaid
flowchart LR
  DES["GMSL2 deserialiser and frame CRC"] --> ISP["Black level demosaic tone map"]
  ISP --> RECT["Lens distortion correction and rectify"]
  RECT --> EXP["Exposure and white-balance control loop"]
  RECT --> DET["2D object and lane-feature inference"]
  CAL["CamIntrinsics signed table"] --> RECT
  DET --> PROJ["Ground-plane box to vehicle frame"]
  PROJ --> OUT["CameraDetection and CameraFeature"]
  EXP --> HLTH["IspHealth glare blur and timeout"]
  ISP --> HLTH
  HLTH --> MON["RC-HealthSyncIf"]
```

Diagram D13 — `RC-CamISPPrep` decision flowchart:

```mermaid
flowchart TD
  A["Receive CamFrameRaw"] --> B{"Link CRC and frame counter OK?"}
  B -->|"no"| E["Report link fault and drop frame"]
  B -->|"yes"| C{"Capture timestamp valid?"}
  C -->|"no"| F["Flag time jump and quarantine camera"]
  C -->|"yes"| D["ISP and rectification with signed intrinsics"]
  D --> G{"Intrinsics checksum valid?"}
  G -->|"no"| H["Use golden calibration and set DTC"]
  G -->|"yes"| I["Exposure adapt and glare blur estimate"]
  I --> J{"Glare or blur above SOTIF threshold assumption?"}
  J -->|"yes"| K["Lower detection confidence and set degradation flag"]
  J -->|"no"| L["Run bounded vision detection"]
  K --> L
  L --> M["Publish CameraDetection with confidence and E2E"]
  E --> N["3-frame debounce assumption then quarantine"]
  F --> N
```

Diagram D14 — `RC-CamISPPrep` sequence:

```mermaid
sequenceDiagram
  participant CAM as "ECU-AD-CAM-F"
  participant ZCU as "ZCU-FL"
  participant ISP as "ISP and rectify"
  participant DET as "Vision detection"
  participant AF as "RC-AssocFuse"
  participant HS as "RC-HealthSyncIf"
  CAM->>ZCU: "GMSL2 frame and capture timestamp"
  ZCU->>ISP: "Verified frame buffer"
  ISP->>CAM: "Exposure and gain feedback"
  ISP->>DET: "Rectified image and intrinsics"
  DET->>AF: "CameraDetection and confidence"
  DET->>HS: "IspHealth glare and blur score"
  Note over CAM,HS: "Fault injection: 100 ms frame timeout"
  ZCU-->>ISP: "No new frame within 100 ms assumption"
  ISP->>HS: "Frame timeout and link health fault"
  HS->>AF: "Quarantine camera and keep radar-only path"
```

Diagram D15 — `RC-CamISPPrep` state view:

```mermaid
stateDiagram-v2
  state "INIT intrinsics and frame pool" as INIT
  state "STREAM ISP and detection active" as STR
  state "ADAPT exposure glare mitigation" as ADP
  state "HOLDOVER frame timeout coast" as HOLD
  state "QUARANTINE camera degraded" as QUAR
  state "CALIBRATE authenticated intrinsics update" as CAL
  [*] --> INIT
  INIT --> QUAR : "intrinsics checksum failed"
  INIT --> STR : "checksum valid and frames present"
  STR --> ADP : "glare or low light above threshold assumption"
  ADP --> STR : "exposure stabilised"
  STR --> HOLD : "frame timeout detected"
  HOLD --> STR : "frames resumed within 3-frame debounce assumption"
  HOLD --> QUAR : "debounce expired"
  STR --> CAL : "authenticated 0x31 routine"
  CAL --> STR : "signed commit and checksum pass"
  QUAR --> INIT : "diagnostic reset or warm restart"
```

**Scheduling:** `RC_CamFrameReceive()` event-driven on frame arrival *(illustrative)*; `RC_CamISP()` and `RC_CamDetect()` pipelined on ISP/NPU resource group at 30 fps *(illustrative)*, WCET 12–18 ms *(assumption)*; `RC_CamHealth()` 10 ms *(illustrative)*; QM vision refinements run in a separate lower-priority partition to preserve FFI.

**Calibration:** camera intrinsics (focal length, principal point, distortion coefficients), glare/blur thresholds and exposure limits stored as signed calibration DIDs; `0x31` routine validates signature, checksum and version monotonicity before committing, else retains previous valid set (`REQ-RC-DIA-003`).

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| GMSL2 link CRC / deserialiser lock loss | Link CRC and frame counter | 3 frames *(illustrative)* | `U1A21` | `0x19`, `0x22` link status, quarantine camera |
| Frame timeout | 100 ms reception timer *(illustrative)* | 3 cycles *(illustrative)* | `U1A22` | `0x19`, set `DEGRADED_PERCEPTION` |
| ISP / NPU CRC or inference watchdog | Hardware CRC and watchdog | immediate | `U1A23` | `0x19`, restart pipeline in isolated partition |
| Intrinsics checksum mismatch | Signed hash compare | immediate | `U1A24` | `0x31` rollback, fail-silent camera detection |
| Glare / icing / blur (SOTIF, no E/E fault) | Glare and sharpness estimator | 3 frames *(illustrative)* | `U1A25` *(informational)* | Confidence downgrade and ODD restriction, no DTC if E/E healthy *(assumption)* |

**SWE.3 / SWE.4 design rules:** pre-allocated double-buffered frame pool; fixed maximum detection list length; integer/fixed-point bounding-box projection where NPU allows; explicit saturation checks on exposure gain; no dynamic allocation; camera confidence combined with glare score before publication; MISRA C:2025 / CERT C compliance.

---

### 6.3 SWC `RC-AssocFuse` — Radar-Camera Association and Fused Front-Object Output

**Role:** align radar tracks and camera detections on the 802.1AS timebase, associate them using calibrated extrinsics and a gated Mahalanobis cost matrix, and emit the fused front-object list with covariance, existence probability and degradation flags. Traces `REQ-RC-FUN-003`, `REQ-RC-PRF-001`, `REQ-RC-SAF-001`, `REQ-RC-SAF-002`, `REQ-RC-SAF-004`, `REQ-RC-IF-002`, `UTP-RC-003`.

**Inputs / outputs:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `TrackedRadarObject` | in | `RC-RadarSigProc` | 20 ms *(illustrative)* | SI units, E2E Profile 5, covariance |
| `CameraDetection` | in | `RC-CamISPPrep` | 20 ms *(illustrative)* | SI units after projection, confidence, E2E Profile 5 |
| `ExtrinsicsAndTimeOffset` | in | `RC-HealthSyncIf` | boot + on calibration | Signed calibration, radar-camera time offset *(assumption)* |
| `EgoMotion` | in | `ECU-AD-SF` / `ECU-CH-VDC` gateway | 10–20 ms *(illustrative)* | E2E-protected ego velocity and yaw rate for motion compensation |
| `FrontObjectList` | out | `RC-HealthSyncIf` -> `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-ADS` | 20 ms *(illustrative)* | ISO 23150 potentially moving / road object semantics, E2E Profile 5, CRC-32 DDS integrity |
| `AssocDiagnostics` | out | `RC-HealthSyncIf` | 20 ms *(illustrative)* | Unmatched counts, disagreement score, degradation mask |

Diagram D16 — `RC-AssocFuse` block architecture:

```mermaid
flowchart LR
  RT["Radar track ingress and motion compensation"] --> AL["802.1AS time alignment and interpolation"]
  CD["Camera detection ingress and confidence filter"] --> AL
  EX["Signed extrinsics and time offset"] --> AL
  AL --> GATE["Gated Mahalanobis cost matrix"]
  GATE --> ASSOC["Greedy or Hungarian association bounded"]
  ASSOC --> FUSE["State and covariance fusion"]
  ASSOC --> SINGLE["Single-source track retention"]
  FUSE --> VAL["Plausibility and existence probability"]
  SINGLE --> VAL
  VAL --> PUB["FrontObjectList and AssocDiagnostics"]
```

Diagram D17 — `RC-AssocFuse` decision flowchart:

```mermaid
flowchart TD
  A["Time-aligned radar tracks and camera detections"] --> B{"Both source E2E and health OK?"}
  B -->|"radar only"| R["Publish radar-only front objects with camera-missing flag"]
  B -->|"camera only"| C["Publish camera-only front objects with radar-missing flag"]
  B -->|"none"| Z["Fail-silent and set DEGRADED_PERCEPTION"]
  B -->|"both"| D["Project and build gated cost matrix"]
  D --> E{"Association cost below calibrated gate?"}
  E -->|"yes"| F["Fuse state and covariance with source weights"]
  E -->|"no"| G["Keep separate single-source tracks"]
  F --> H{"Range and range-rate plausibility vs ego motion OK?"}
  G --> H
  H -->|"no"| I["Suppress implausible object and report disagreement"]
  H -->|"yes"| J{"Cross-modal disagreement above SOTIF threshold assumption?"}
  J -->|"yes"| K["Lower existence probability and set degradation bit"]
  J -->|"no"| L["Publish fused FrontObjectList with full confidence"]
  K --> L
```

Diagram D18 — `RC-AssocFuse` sequence:

```mermaid
sequenceDiagram
  participant RS as "RC-RadarSigProc"
  participant CS as "RC-CamISPPrep"
  participant HS as "RC-HealthSyncIf"
  participant AF as "RC-AssocFuse"
  participant SF as "ECU-AD-SF"
  participant ISL as "SAFETY-ISLAND supervisor"
  RS->>AF: "TrackedRadarObject and covariance with capture time"
  CS->>AF: "CameraDetection and confidence with capture time"
  HS->>AF: "Extrinsics checksum and gPTP sync status"
  AF->>AF: "Align motion compensate associate fuse"
  AF->>HS: "FrontObjectList candidate and digest"
  HS->>SF: "DDS FrontObjectList with degradation mask"
  HS->>ISL: "Object-list digest for independent evaluation"
  Note over RS,ISL: "Fault injection: frozen radar track list for 3 cycles assumption"
  AF->>HS: "Freeze detection and plausibility failure"
  HS->>SF: "Fail-silent radar contribution and DEGRADED_PERCEPTION"
```

Diagram D19 — `RC-AssocFuse` state view:

```mermaid
stateDiagram-v2
  state "INIT load signed extrinsics" as INIT
  state "DUAL full radar and camera fusion" as DUAL
  state "RADAR_ONLY degraded single source" as RAD
  state "CAM_ONLY degraded single source" as CAM
  state "PLAUSIBILITY_CHECK cross-modal disagreement" as CHK
  state "FAIL_SILENT object publication suppressed" as SIL
  [*] --> INIT
  INIT --> SIL : "extrinsics invalid"
  INIT --> DUAL : "extrinsics valid and both sources healthy"
  DUAL --> CHK : "disagreement or timestamp offset"
  CHK --> DUAL : "resolved within window assumption"
  CHK --> SIL : "unresolved plausibility failure"
  DUAL --> RAD : "camera quarantined"
  DUAL --> CAM : "radar quarantined"
  RAD --> DUAL : "camera recovered for 500 ms assumption"
  CAM --> DUAL : "radar recovered for 500 ms assumption"
  RAD --> SIL : "radar fault or deadline miss"
  CAM --> SIL : "camera fault or deadline miss"
  SIL --> INIT : "diagnostic reset and re-calibration"
```

**Scheduling:** `RC_Align()` 20 ms *(illustrative)*, WCET 1–2 ms *(assumption)*; `RC_Associate()` 20 ms *(illustrative)*, WCET 3–5 ms *(assumption)* with static cost-matrix cap *(assumption: <=64 radar x <=32 camera objects)*; `RC_FusePublish()` 20 ms *(illustrative)*, WCET 1–2 ms *(assumption)*; deadline monitor escalates after >50 ms *(illustrative)*.

**Calibration:** radar-camera extrinsic translation/rotation, radar-camera relative time offset, association gate Mahalanobis threshold and source fusion weights stored under signed calibration DIDs; calibration validity verified at boot and after every `0x31` update.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Radar-camera association divergence | Gated cost and disagreement score | 3 cycles *(illustrative)* | `U1A31` | `0x19`, publish degraded flags and inform `ECU-AD-CA` |
| Extrinsics checksum mismatch | Signed calibration hash | immediate | `U1A32` | `0x31` rollback, fail-silent fused output |
| Frozen or repeated object list | Track-liveness and digest comparison | 3 cycles *(illustrative)* | `U1A33` | `0x19`, `0x22` last-object snapshot DID, fail-silent |
| Publication deadline miss | 20 ms / 50 ms timers *(illustrative)* | 1 escalation | `U1A34` | `0x19`, set `DEGRADED_PERCEPTION` and notify `ECU-AD-DC` |
| Implausible object vs ego motion | Range/range-rate consistency check | 2 cycles *(illustrative)* | `U1A35` | `0x19`, suppress object and preserve covariance integrity |

**SWE.3 / SWE.4 design rules:** static cost matrix and bounded greedy/Hungarian association with iteration cap; no floating-point undefined behaviour (guarded divisions, finite-value checks before covariance inversion); dual-inverted publication enable; object-list digest computed before release to `RC-HealthSyncIf`; MISRA C:2025 / CERT C compliance.

---

### 6.4 SWC `RC-HealthSyncIf` — Sensor Health, Time-Sync and Interface Output

**Role:** supervise the 802.1AS gPTP timebase, aggregate radar/camera/association health, enforce capability-vector and E2E protection, gate publication of `FrontObjectList`, and serves UDS/DoIP diagnostics and calibration/OTA coordination. Traces `REQ-RC-FUN-004`, `REQ-RC-PRF-002`, `REQ-RC-SEC-001..003`, `REQ-RC-DIA-001..004`, `REQ-RC-IF-001..004`, `UTP-RC-004`.

**Inputs / outputs:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `gPTPTimeAndHoldover` | in | `ECU-NW-TSYNC` | event + 10 ms *(illustrative)* | 802.1AS domain time, phase/frequency discontinuity flags |
| `SourceHealth` | in | `RC-RadarSigProc`, `RC-CamISPPrep`, `RC-AssocFuse` | 10 ms *(illustrative)* | E2E status, timeout, calibration validity, thermal |
| `FrontObjectListCandidate` | in | `RC-AssocFuse` | 20 ms *(illustrative)* | E2E Profile 5 protected |
| `UDS_Request` | in | Tester / `ECU-SY-DCM` via DoIP ISO 13400 | event | `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37`/`0x29`, authenticated |
| `FrontObjectList` | out | `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-ADS` | 20 ms *(illustrative)* | DDS QoS deadline/liveliness, CRC-32, MACsec |
| `SensorHealth` | out | `ECU-AD-DC`, `SAFETY-ISLAND` | 10 ms *(illustrative)* | ISO 23150 sensor health information, SOME/IP service, degradation bitmask |
| `DemEvents` | out | `ECU-SY-DEM` | event | DTC, DID snapshot, security event log |

Diagram D20 — `RC-HealthSyncIf` block architecture:

```mermaid
flowchart LR
  PTP["802.1AS gPTP receive and holdover monitor"] --> TB["Timebase validity and skew gate"]
  HL["Source health aggregation"] --> GATE["Publication enable dual-inverted"]
  TB --> GATE
  CAP["Capability vector and calibration hash"] --> GATE
  E2E["E2E Profile 5 protect and check"] --> GATE
  GATE --> PUB["FrontObjectList DDS and SensorHealth SOME/IP"]
  UDS["UDS and DoIP dispatcher with 0x29"] --> CAL["DID RID calibration and A/B routine"]
  CAL --> DEM["Dem DTC and security event log"]
  GATE --> DEM
```

Diagram D21 — `RC-HealthSyncIf` decision flowchart:

```mermaid
flowchart TD
  A["Aggregate timebase health and object candidate"] --> B{"gPTP lock or valid holdover?"}
  B -->|"no"| Z["Close publication gate and set U1A41"]
  B -->|"yes"| C{"Capability vector matches subscription?"}
  C -->|"no"| Y["Reject service subscription and log IAM event"]
  C -->|"yes"| D{"Calibration hash and variant manifest valid?"}
  D -->|"no"| Z
  D -->|"yes"| E{"E2E Profile 5 protect and digest OK?"}
  E -->|"no"| Z
  E -->|"yes"| F{"Thermal and deadline window OK?"}
  F -->|"no"| X["Set degradation bit and publish reduced or no output"]
  F -->|"yes"| G["Set dual-inverted enable and publish"]
  G --> H["Report Dem health and DID snapshot"]
  U["UDS request"] --> V{"0x29 SecurityAccess authenticated?"}
  V -->|"no"| W["Reject request NRC 0x33 and log security event"]
  V -->|"yes"| CAL["Execute 0x19 0x22 0x2E 0x31 0x34 to 0x37"]
```

Diagram D22 — `RC-HealthSyncIf` sequence (diagnostics + safe-state):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant PTP as "ECU-NW-TSYNC"
  participant SRC as "Radar Camera Assoc SWCs"
  participant HS as "RC-HealthSyncIf"
  participant DEM as "ECU-SY-DEM"
  participant SF as "ECU-AD-SF"
  PTP->>HS: "gPTP domain time and discontinuity flag"
  SRC->>HS: "Health vector and FrontObjectList candidate"
  HS->>SF: "E2E protected FrontObjectList and SensorHealth"
  TST->>HS: "0x29 SecurityAccess request"
  HS-->>TST: "Seed and authenticated key response"
  TST->>HS: "0x31 calibration routine with signed payload"
  HS->>HS: "Verify signature checksum and monotonic version"
  HS->>DEM: "Report calibration commit or rollback DTC"
  HS-->>TST: "Positive response or NRC"
  Note over PTP,SF: "Fault injection: gPTP holdover expired"
  PTP-->>HS: "Holdover timeout after 100 ms assumption"
  HS->>SF: "Close publication gate and send DEGRADED_PERCEPTION"
```

Diagram D23 — `RC-HealthSyncIf` state view:

```mermaid
stateDiagram-v2
  state "INIT secure boot and IAM policy load" as INIT
  state "SYNCED gPTP lock and capability verified" as SYNC
  state "HOLDOVER timebase without grandmaster" as HOLD
  state "PUBLISH gate open dual-inverted enable" as PUB
  state "DEGRADED reduced health publication" as DEG
  state "GATED no front-object publication" as GATE
  state "SERVICE UDS session and signed update" as SVC
  [*] --> INIT
  INIT --> GATE : "boot or manifest failure"
  INIT --> SYNC : "signed boot and manifest valid"
  SYNC --> PUB : "all source health and E2E OK"
  SYNC --> HOLD : "grandmaster lost and holdover active"
  HOLD --> PUB : "grandmaster restored within 100 ms assumption"
  HOLD --> GATE : "holdover expired"
  PUB --> DEG : "one source degraded"
  DEG --> PUB : "health restored"
  DEG --> GATE : "safety gate tripped"
  GATE --> SVC : "authenticated diagnostic session"
  SVC --> INIT : "signed A/B activation or calibration commit"
```

**Scheduling:** `RC_TimebaseMonitor()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*; `RC_HealthAggregate()` 10 ms *(illustrative)*; `RC_PublishGate()` event-driven on 20 ms object tick *(illustrative)*; `RC_UdsHandler()` event-driven with `P2Server` 50 ms / `P2*` 5000 ms *(standard timing from D3 baseline)*, executed with lower priority than ASIL-D runnables to preserve FFI.

**Calibration / variant manifest:** signed manifest selects `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` parameter sets at boot (`REQ-RC-CFG-001..003`); A/B slot activation verified by HSM and rolled back to golden slot on hash mismatch (`REQ-RC-SEC-002`); calibration DIDs carry CRC and monotonic version counter.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| gPTP lock loss / holdover expiry | 802.1AS state and 100 ms timer *(assumption)* | immediate on expiry | `U1A41` | `0x19`, close publication gate, `DEGRADED_PERCEPTION` |
| Capability vector mismatch / IAM denial | Subscription validation and IAM check | immediate | `U1A42` *(security event)* | Reject subscription, log `ECU-SY-DEM`, no output change |
| E2E / MACsec / SecOC integrity fault | Profile 5 check + MAC verification | 3 cycles *(illustrative)* | `U1A43` | `0x19`, `0x22` E2E status DID, quarantine channel |
| Signed calibration or A/B slot hash fail | HSM signature + hash compare | immediate | `U1A44` | `0x31` / `0x34`–`0x37` rollback to golden slot, fail-silent |
| Diagnostics authentication failure | `0x29` SecurityAccess | 3 attempts *(assumption)* | `U1A45` *(security event)* | NRC `0x33`, negative-response counter and security log |

**SWE.3 / SWE.4 design rules:** dual-inverted publication enable checked by an independent safety-MCU monitor; E2E `E2E_P05Protect()` called only after the consumer-side plausibility gate; UDS handler never writes directly to calibration NvM without signature and version check; all security events timestamped with 802.1AS time; MISRA C:2025 / CERT C compliance.

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | Source-specific `U1A11`–`U1A45` *(assumption)* with status mask and snapshot | `REQ-RC-DIA-001`, `REQ-RC-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Capability vector, calibration hash, gPTP sync error, degradation bitmask, last-object snapshot *(assumption)*; writes require `0x29` | `REQ-RC-DIA-003`, `REQ-RC-DIA-004`, `REQ-RC-SEC-003` |
| Routine control | UDS `0x31` | Camera intrinsics, radar-camera extrinsics, radar alignment; signed payload, checksum and monotonic version before NvM commit | `REQ-RC-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-RC-SEC-002`, `UC-RC-006` |
| Security access | UDS `0x29` | Seed/key authentication for calibration and diagnostic elevation; security-event logging | `REQ-RC-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-RC-DIA-001` |

Diagram D24 — Calibration and signed A/B rollback sequence (traces `UC-RC-006`, `REQ-RC-SEC-002`, `REQ-RC-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant HS as "RC-HealthSyncIf"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>HS: "0x29 SecurityAccess"
  TST->>HS: "0x31 signed calibration payload"
  HS->>HSM: "Verify signature and checksum"
  HSM-->>HS: "Verification verdict"
  alt "signature valid"
    HS->>NVM: "Commit calibration with monotonic version"
    HS-->>TST: "0x31 positive response"
  else "signature invalid"
    HS->>NVM: "Retain previous valid calibration"
    HS->>DEM: "Report U1A44 and security event"
    HS-->>TST: "0x31 negative response"
  end
  OTA->>HS: "0x34 to 0x37 signed A/B image"
  HS->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>HS: "Activate new slot"
  else "hash invalid"
    HSM-->>HS: "Roll back to golden slot and fail-silent"
    HS->>DEM: "Report U1A44"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the D3 FTTI budget of 100–150 ms *(illustrative)* with a supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Sensor capture and gPTP timestamp | `ECU-AD-FR`, `ECU-AD-CAM-F`, `ZCU-FL` | 0–20 ms *(assumption)* | Frame quarantine on timestamp jump or >100 ms timeout *(illustrative)* |
| Radar FFT / CFAR / clustering / tracking | `RC-RadarSigProc` | 3–6 ms *(assumption)* | Truncate clusters to static cap, set overflow flag |
| Camera ISP / rectification / detection | `RC-CamISPPrep` | 12–18 ms *(assumption)* | Shed QM inference, downgrade confidence |
| Time alignment and gated association | `RC-AssocFuse` | 4–7 ms *(assumption)* | Publish single-source tracks with degradation bit |
| Health, E2E protect and DDS publication | `RC-HealthSyncIf` | 1–3 ms *(assumption)* | Fail-silent gate, `DEGRADED_PERCEPTION` |
| Independent supervisor check | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | MRM or request cancellation via D2/D1 |
| **Total front-perception to supervisor decision** | `ECU-AD-RC` + `SAFETY-ISLAND` | **<=50 ms *(illustrative)* of the 100–150 ms FTTI budget** | Preserves margin for D2/D1 brake and steer actuation |

---

## Reality Cross-Check

- **ISO 23150 status:** ISO 23150:2023 (Edition 2, 344 pages) is listed as **withdrawn** on the ISO catalogue and replaced by the ISO 23150-1:2026, -2:2026, -11..-15:2026 and -20:2026 multi-part series; the 2023 edition's modular logical interface (object, feature, detection, sensor performance and sensor health levels) remains the semantic basis used here, but new programmes should target the 2026 parts. ISO 23150 defines a *logical* interface only — electrical, mechanical and raw-data interfaces are out of scope, so GMSL2 / 100BASE-T1 / CAN FD bindings are implementation choices.
- **AUTOSAR AP R24-11 `ara::adi::sensoritf`:** sensor information is exposed via `ara::com` **non-platform services**, not direct APIs; `SWS_ADI_00005` requires consumers to process sensor data by the **package timestamp, not arrival time**; optional signals are selected and fixed at **design time** via a capability vector and must not appear or disappear at run time; sensor control interfaces (reset, initialisation, calibration) and sensor capability configuration are explicitly **not supported** by ADI, so `ECU-AD-RC` must route calibration through UDS `0x31` / OEM service rather than ADI. Communication Management applies Identity and Access Management to service subscriptions.
- **E2E semantics:** AUTOSAR E2E protects periodic / mixed-periodic communication and provides **detection only**; the consumer must implement the reaction. E2E Profile 5 uses an explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and an implicit system-unique 16-bit Data ID; `E2E_P05Check` status values (`OK`, `NONEWDATA`, `ERROR`, `REPEATED`, `OKSOMELOST`, `WRONGSEQUENCE`) map directly to the debounce logic in `RC-RadarSigProc` and `RC-HealthSyncIf`.
- **IEEE 802.1AS:** 802.1AS-2020 defines transport of synchronised time, best-master selection and indication of phase/frequency discontinuities; it is superseded by 802.1AS-2025. The widely quoted +/-500 ns over 7 hops at 100 Mb/s figure is an **AVB network synchronization target**, not a guaranteed radar-to-camera capture skew; the <1 ms alignment budget here is an *(assumption)* to be proven by hardware timestamp measurement on the real ZCU-FL / HPC-ADAS board.
- **Safety boundary:** ISO 26262:2018 (Parts 3, 4, 6, 9) governs E/E faults, while ISO 21448:2022 (SOTIF) governs hazards without an E/E fault (glare, low reflectivity, occlusion, sensor limits); `ECU-AD-RC` needs both arguments plus ODD restriction, so a single ASIL number is insufficient. ASIL decomposition across `HPC-ADAS` and `SAFETY-ISLAND` must use a tuple permitted by ISO 26262-9:2018 Clause 5 once the OEM HARA is closed.
- **Production reality gap:** `ECU-AD-RC` is an architecture-level **HPC virtual ECU partition**, not a separate metal box; `ECU-AD-FR` and `ECU-AD-CAM-F` remain supplier-oriented sensor front-ends on `ZCU-FL`. Radar range/velocity FFT and camera ISP normally execute inside those front-ends; clustering, object generation or raw detection exchange across the ISO 23150 boundary is a design choice driven by bandwidth and SEooC assumptions. Every ASIL, FTTI, cycle, latency, power, memory and DTC figure in this dossier remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

---

## References

1. ISO 23150:2023 — Road vehicles — Data communication between sensors and data fusion unit for automated driving functions — Logical interface (Edition 2, 2023-05; withdrawn, replaced by the 2026 multi-part series): https://www.iso.org/standard/83293.html — accessed 2026-12-26.
2. ISO 23150-1:2026 (general information and principles) and ISO 23150-2:2026 (object-level interfaces): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html — accessed 2026-12-26.
3. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level (TSR, technical safety concept, system architectural design): https://www.iso.org/standard/68386.html — accessed 2026-12-26.
4. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26.
5. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
6. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, capability vector, `SWS_ADI_00005`, sensor health and performance services): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
7. AUTOSAR AP R24-11 — Requirements on Automated Driving Interfaces: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_AutomatedDrivingInterfaces.pdf — accessed 2026-12-26.
8. AUTOSAR FO R22-11 / R24-11 — E2E Protocol Specification (Profile 5 counter, CRC-16 polynomial 0x1021, implicit Data ID, check status enumeration) and Requirements on E2E: https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf — accessed 2026-12-26.
9. AUTOSAR FO R24-11 — Explanation of Time Sensitive Network features (IEEE 802.1AS gPTP profiling, AVB +/-500 ns target, Qbv/Qci/CB) and Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
10. IEEE SA — IEEE 802.1AS-2020 (Timing and Synchronization for Time-Sensitive Applications; superseded by IEEE 802.1AS-2025): https://standards.ieee.org/ieee/802.1AS/7121/ — accessed 2026-12-26.
11. UNECE UN Regulation No. 157 Rev.1 (ALKS transition demand and MRM) and UN R152 (AEBS M1/N1): https://unece.org/sites/default/files/2025-06/R157r1e.pdf · https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
12. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

