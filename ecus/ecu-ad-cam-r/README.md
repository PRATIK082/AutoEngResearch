# ECU-AD-CAM-R ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-r.md).

# ECU-AD-CAM-R — Rear / Side Camera ECU (multi-instance): Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-CAM-R` (Rear / Side Camera ECU (multi-instance), `DERIVED`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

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

## 2. Use Cases (`UC-CAMR-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-004`, `UC-AD-005`, `UC-AD-008`, `UC-AD-011`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-CAMR-001` | Rear and side blind-spot object contribution to `ECU-AD-BSM`, including UN R151 Amd.1 bicycle envelope (5–20 km/h, lateral 0.9–4.25 m, <=30 m rear or <=7 m front of front-right corner) | `UC-AD-004` | All required instances healthy, extrinsics signed, speed within BSIS range | Timestamped CADI objects with existence probability | Instance loss or extrinsic checksum fail -> BSM warning inhibited for that zone, `U1A23` |
| `UC-CAMR-002` | Rear-cross-traffic detection while reversing | `UC-AD-004` | Reverse gear, rear camera clear, gPTP locked | Rear object detections with relative motion | Glare or frame timeout -> advisory warning suppressed, driver relies on direct view |
| `UC-CAMR-003` | 360-degree surround-view stitching feed for `ECU-AD-SVC` | `UC-AD-008` | 4–6 cameras phase-synchronised, stitching calibration valid | Phase-coherent frames with extrinsic DID and capture stamps | One instance desynchronised or lock lost -> seam blanking / degraded view, never a stale stitched frame |
| `UC-CAMR-004` | Close-range rear obstacle and free-space feed for automated parking | `UC-AD-005` | Low speed, `ECU-AD-PA` active, USS corridor valid | Rear free-space and obstacle detections | Camera occlusion or thermal defect -> inhibit automated parking, request MRM stop if corridor violated |
| `UC-CAMR-005` | Cold-weather lens icing detection, heater control and status reporting | `UC-AD-011` | Ambient below 5 deg C *(assumption)*, eFuse heater enabled | Heater commanded per instance, `StatusSensorHeating` reported | Heater eFuse shed during crank dip -> reduced-visibility flag, confidence downgrade |
| `UC-CAMR-006` | Cold start, per-instance calibration verification and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed calibration DID accepted, DoIP reachable | Boot or calibration mismatch -> retain previous valid set, golden slot rollback, fail-silent |

Diagram D3 — Use-case to SWC allocation (traces all `UC-CAMR-*` and `REQ-CAMR-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-CAMR-001 BSIS bicycle envelope"] --> S3["CAMR-ISP"]
  U2["UC-CAMR-002 rear cross traffic"] --> S3
  U3["UC-CAMR-003 360 stitch feed"] --> S5["CAMR-Intrinsics"]
  U4["UC-CAMR-004 parking rear obstacles"] --> S4["CAMR-GMSL"]
  U5["UC-CAMR-005 lens icing heater"] --> S2["CAMR-Heater"]
  U6["UC-CAMR-006 calibration and OTA"] --> S5
  S1["CAMR-Exposure"] --> S3
  S3 --> S4
  S5 --> S4
  S2 --> S4
  S4 --> OUT["ZCU-RL and ZCU-RR to SVC BSM PA"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CAMR-<TYPE>-NNN` and trace back to canonical `ECU-AD-CAM-R` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-FUN-001` | `ECU-AD-CAM-R` shall synchronise exposure and capture stamping across all rear/side instances and perform ISP with per-instance signed intrinsics and distortion correction. | ASIL-B *(illustrative)* / P1 | `UTP-CAMR-001`, `ITP-CAMR-003` | `ECU-AD-CAM-R`, `REQ-AD-FUN-002`; `UC-CAMR-003` |
| `REQ-CAMR-FUN-002` | `ECU-AD-CAM-R` shall output ISO 23150-13:2026 CFI/CADI/CDI logical detections and ISO 23150-20:2026 health, calibration, disturbance and heating signals per instance via `ara::adi::sensoritf`. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-004`, `UTP-CAMR-002` | `REQ-AD-IF-001`; `UC-CAMR-001` |
| `REQ-CAMR-FUN-003` | `ECU-AD-CAM-R` shall support the UN R151 Amd.1 BSIS bicycle information envelope (5–20 km/h, lateral 0.9–4.25 m, longitudinal <=30 m rear or <=7 m front of the front-right corner) when configured for BSIS *(assumption: passenger-car BSIS application pending homologation)*. | ASIL-B *(illustrative)* / P1 | `ATP-CAMR-001`, `STP-CAMR-003` | `UC-AD-004`; `UC-CAMR-001` |
| `REQ-CAMR-FUN-004` | `ECU-AD-CAM-R` shall detect lens icing/contamination per instance, command `CAMR-Heater` and publish `StatusSensorHeating` while honoring eFuse load-shed. | QM / P2 | `STP-CAMR-007` | `REQ-AD-ENV-002`; `UC-CAMR-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-PRF-001` | Rear/side frames shall run at 30–60 fps *(illustrative)*; a 100 ms frame timeout *(illustrative)* or 3-frame fault debounce *(illustrative)* shall quarantine the affected instance only. | ASIL-B *(illustrative)* / P1 | `STP-CAMR-002`, `ITP-CAMR-006` | `REQ-AD-PRF-005`; `UC-CAMR-003` |
| `REQ-CAMR-PRF-002` | Phase difference between instances contributing to a 360-degree stitch shall be calibrated to <2 ms *(assumption)* with per-instance exposure midpoint / rolling-shutter row-time metadata published for seam compensation. | QM / P1 | `STP-CAMR-008`, `ITP-CAMR-007` | `REQ-AD-IF-001`; `UC-CAMR-003` |
| `REQ-CAMR-PRF-003` | ISP and detection per instance shall complete within 10–16 ms *(illustrative)*; overrun sheds non-safety inference and lowers confidence before frame drop. | ASIL-B *(illustrative)* / P2 | `UTP-CAMR-003`, `ITP-CAMR-008` | `REQ-AD-ENV-003`; `UC-CAMR-002` |
| `REQ-CAMR-PRF-004` | GMSL2 link CRC and frame counter errors shall be detected within 1 frame and reported within 20 ms *(illustrative)* with the affected `SensorID`. | ASIL-B *(illustrative)* / P2 | `ITP-CAMR-009` | `REQ-AD-IF-006`; `UC-CAMR-001` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-SAF-001` | Safety Goal contribution: `ECU-AD-CAM-R` shall not publish a stale or misassociated rear/side detection that causes an unintended parking brake or steering intervention; ASIL-B *(illustrative)* pending OEM HARA. | ASIL-B *(illustrative)* / P1 | `HAZ-CAMR-001`, `ATP-CAMR-002` | `REQ-AD-SAF-001`; `UC-CAMR-004` |
| `REQ-CAMR-SAF-002` | Per-instance `SensorID`, `NumberOfValidServingSensors`, `TimeStampDifference` and existence probability shall accompany every logical output so consumers can veto an incomplete surround set. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-010` | `REQ-AD-SAF-002`; `UC-CAMR-003` |
| `REQ-CAMR-SAF-003` | ISO 21448:2022 SOTIF trigger conditions for glare, occlusion, lens contamination and display latency shall be reported via `SensorExternalDisturbed` and verified with ISO 34505:2025 scenarios. | ASIL-B *(illustrative)* / P1 | `ATP-CAMR-003`, `STP-CAMR-009` | `REQ-AD-SAF-009`; `UC-CAMR-001` |
| `REQ-CAMR-SAF-004` | Safe state on instance failure is per-instance fail-silent output with `SensorInputSignalStatus:kMissing` / `kImplausible` and `U1A23`; surround-view display blanks the affected seam and BSM/PA inhibit the affected zone. | ASIL-B *(illustrative)* / P1 | `STP-CAMR-003`, `ITP-CAMR-011` | `REQ-AD-SAF-005`; `UC-CAMR-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-SEC-001` | Secure boot and HSM-backed image verification shall protect every camera instance per ISO/SAE 21434:2021 and UN R155 [2025/5]. | QM / P1 | `STP-CAMR-010`, `ITP-CAMR-012` | `REQ-AD-SEC-001`; `UC-CAMR-006` |
| `REQ-CAMR-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images and golden-slot rollback on hash mismatch. | QM / P1 | `ATP-CAMR-006` | `REQ-AD-SEC-002`; `UC-CAMR-006` |
| `REQ-CAMR-SEC-003` | Calibration DID writes and `0x31` routines shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; `0x27` and `0x29` are distinct services. | QM / P1 | `ITP-CAMR-013` | `REQ-AD-SEC-004`; `UC-CAMR-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-DIA-001` | `ECU-AD-CAM-R` shall report deserialiser lock loss, frame timeout, extrinsic checksum fail and thermal defect via UDS `0x19` DTC `U1A23` and derived codes `U1A51`–`U1A55` *(assumption)* with per-instance snapshot. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-014`, `STP-CAMR-011` | `REQ-AD-DIA-001`; `UC-CAMR-006` |
| `REQ-CAMR-DIA-002` | UDS `0x22` DID shall expose per-instance exposure time, phase offset, gPTP offset, `SensorExternalDisturbed` state and calibration version *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-CAMR-015` | `REQ-AD-DIA-002`; `UC-CAMR-005` |
| `REQ-CAMR-DIA-003` | UDS `0x31` routine control for per-instance intrinsics and 360-degree extrinsic stitching calibration shall verify signed payload, checksum and monotonic version before NvM commit; ADI does not support sensor-control interfaces. | ASIL-B *(illustrative)* / P2 | `ITP-CAMR-016` | `REQ-AD-DIA-003`; `UC-CAMR-006` |
| `REQ-CAMR-DIA-004` | `ECU-AD-CAM-R` shall expose per-instance disturbance and heating DIDs to `ECU-AD-DC` and log pre-fault frame-counter snapshot to `ECU-SY-DEM`. | QM / P2 | `STP-CAMR-012` | `REQ-AD-DIA-004`; `UC-CAMR-003` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-CFG-001` | `VAR-CEV-001` shall enable 3 instances (rear, left, right) at 30 fps *(illustrative)* with surround view only *(assumption)*. | QM / P1 | `ATP-CAMR-004` | `REQ-AD-CFG-001`; `UC-CAMR-003` |
| `REQ-CAMR-CFG-002` | `VAR-PSUV-001` shall enable 4 high-resolution instances at 60 fps *(illustrative)* plus BSIS and parking capability vectors fixed at design time *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-CAMR-005` | `REQ-AD-CFG-002`; `UC-CAMR-001` |
| `REQ-CAMR-CFG-003` | `VAR-CVAN-001` shall load extended side-camera coverage and heavy-vehicle blind-spot zone parameters *(assumption)*. | QM / P2 | `ATP-CAMR-006` | `REQ-AD-CFG-003`; `UC-CAMR-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-IF-001` | Raw GMSL2 frames (MIPI CSI-2 at deserialiser) shall carry link CRC and frame counter; ISO 23150-13:2026 CFI/CADI/CDI logical outputs shall be published via `ara::adi::sensoritf` with a fixed design-time capability vector. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-001` | `REQ-AD-IF-001`; `UC-CAMR-001` |
| `REQ-CAMR-IF-002` | Consumers shall process ADI data by package timestamp rather than arrival time (`SWS_ADI_00005`) and use ISO 23150-20:2026 health signals for per-instance degradation gating. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-002` | `REQ-AD-IF-001`; `UC-CAMR-003` |
| `REQ-CAMR-IF-003` | Per-instance detections shall use SI units (m, rad, probability), little-endian byte order, and an explicit timeout/liveliness owner on event-driven SOME/IP or DDS status topics because AUTOSAR E2E protects periodic data only and provides detection only. | ASIL-B *(illustrative)* / P1 | `ITP-CAMR-006` | `REQ-AD-IF-003`, `REQ-AD-IF-006`; `UC-CAMR-004` |
| `REQ-CAMR-IF-004` | Synchronised FSYNC or gPTP-triggered exposure shall expose exposure-start and readout-completion timestamps per `SensorID` for stitch-seam and capture-skew calibration. | QM / P2 | `ITP-CAMR-007` | `REQ-AD-IF-001`; `UC-CAMR-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMR-ENV-001` | Each camera instance shall meet UN R10 EMC and ISO 16750 temperature, humidity, vibration, sealing and chemical loading for exterior/body mounting *(illustrative mounting class)*. | ASIL-B *(illustrative)* / P1 | `STP-CAMR-013` | `REQ-AD-ENV-001`; `UC-CAMR-005` |
| `REQ-CAMR-ENV-002` | Lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while `SAFETY-ISLAND` and core camera image paths remain supplied *(assumption)*. | QM / P1 | `STP-CAMR-014` | `REQ-AD-ENV-002`; `UC-CAMR-005` |
| `REQ-CAMR-ENV-003` | Thermal derate shall shed non-safety inference first and preserve frame stamping, link integrity and health reporting within the qualified temperature limit *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-CAMR-015` | `REQ-AD-ENV-003`; `UC-CAMR-004` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries **Status**: Approved before its paired test plan may verify it, and every **Implements**: directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-CAMR-001` Domain intent | Rear/side multi-instance camera family delivers phase-coherent detections, stitching feed and health to SVC/BSM/PA | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-CAMR-001` | Vehicle acceptance of BSIS, surround view and parking-vision intent | `ECU-AD-CAM-R` |
| `SYS.1` | `SYS1-CAMR-001` Vehicle/system requirements | ASIL-B *(illustrative)* detection integrity, UN R151 Amd.1 BSIS bicycle envelope, SOTIF glare/occlusion trigger conditions | SYS.1 Extract | HARA, Safety Goals | `ATP-CAMR-002` | Proving-ground and ISO 34505:2025 scenario acceptance | `ECU-AD-CAM-R`, `REQ-CAMR-SAF-001` |
| `HAZ` | `HAZ-CAMR-001` Hazard analysis and risk assessment | Stale seam, misassociated blind-spot object, delayed mirror-substitute display; ASIL-B *(illustrative)* pending OEM HARA | SYS.1 / SYS.2 | HARA, FMEA/FTA, SOTIF trigger analysis | `ATP-CAMR-003` | Hazard coverage and trigger-condition sign-off | `REQ-CAMR-SAF-001`, `REQ-CAMR-SAF-003` |
| `SYS.2` | `SYS2-CAMR-001` System allocation and TSR | Place instances at `ZCU-RL`/`ZCU-RR`, define ISO 23150-13/-20 and `ara::adi::sensoritf` boundary; `TSR-CAMR-001` per-instance quarantine | SYS.2 / SYS.3 | TSR, system architectural design | `STP-CAMR-001` | System/HIL test of phase coherence, FFI and safe state | `ECU-AD-CAM-R`, `REQ-CAMR-SAF-002` |
| `HWE` | `HWE-CAMR-001` Hardware requirements | Vision SoC or multi-deserialiser, hardware FSYNC/gPTP latch, GMSL2 links, HSM, heater eFuse, UN R10 / ISO 16750 | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-CAMR-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-CAM-R`, `ZCU-RL`, `ZCU-RR` |
| `SWE.1` | `SWE1-CAMR-001` Software requirements / SSR | **Implements**: `SYS2-CAMR-001`, `HWE-CAMR-001`; exposure sync, per-instance ISP/intrinsics, CFI/CADI/CDI semantics, ADI health, UDS | SWE.1 | SSR, software requirements | `ITP-CAMR-001` | Interface, safety-mechanism and diagnostic integration | `REQ-CAMR-FUN-002`, `REQ-CAMR-IF-001` |
| `SWE.2` | `SWE2-CAMR-001` Software architecture | **Implements**: `SWE1-CAMR-001`; five SWCs instantiated per camera with Classic RTE and AP ADI bridge | SWE.2 | Software architectural design | `ITP-CAMR-002` | SWC multi-instance integration, scheduling and FFI test | `ECU-AD-CAM-R` |
| `SWE.3` | `SWE3-CAMR-001` Module / detailed design | **Implements**: `SWE2-CAMR-001`; per-instance exposure state machine, extrinsic LUT check, bounded detection, frame CRC gate | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-CAMR-001` | Module boundary, phase-skew and fault-input unit tests | `ECU-AD-CAM-R` |
| `SWE.4` | `SWE4-CAMR-001` Code-level design | **Implements**: `SWE3-CAMR-001`; instance-indexed static buffers, bounded loops, timestamp and CRC guard before publish, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-CAMR-002` | Static analysis, branch coverage on safety guards, WCET | `ECU-AD-CAM-R` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CAMR-001`..`ATP-CAMR-006` | `DOM-CAMR-001`, `SYS1-CAMR-001`, `HAZ-CAMR-001` | `REQ-CAMR-FUN-*`, `REQ-CAMR-SAF-003`, `REQ-CAMR-CFG-001..003` | `**Status**: Approved` on `SYS.1` and `HAZ` | All `UC-CAMR-001..006` pass; UN R151 Amd.1 and SOTIF scenario sets signed off |
| System | `STP-CAMR-001`..`STP-CAMR-015` | `SYS2-CAMR-001`, `HWE-CAMR-001` | `SYS2-CAMR-001`, `HWE-CAMR-001` | `**Status**: Approved` on `HWE` | HIL per-instance fault injection, phase coherence, EMC/thermal verified |
| Integration | `ITP-CAMR-001`..`ITP-CAMR-016` | `SWE1-CAMR-001`, `SWE2-CAMR-001` | `SWE1-CAMR-001`, `SWE2-CAMR-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-13/-20 schema, `ara::adi::sensoritf` capability vector, GMSL2 CRC, UDS `0x27`/`0x29`, DoIP verified |
| Unit | `UTP-CAMR-001`..`UTP-CAMR-004` | `SWE3-CAMR-001`, `SWE4-CAMR-001` | `SWE3-CAMR-001`, `SWE4-CAMR-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-CAMR-001` through `UTP-CAMR-002`):

```mermaid
flowchart LR
  D["DOM-CAMR-001"] --> S1["SYS1-CAMR-001"]
  S1 --> HZ["HAZ-CAMR-001"]
  HZ --> S2["SYS2-CAMR-001"]
  S2 --> H["HWE-CAMR-001"]
  H --> W1["SWE1-CAMR-001"]
  W1 --> W2["SWE2-CAMR-001"]
  W2 --> W3["SWE3-CAMR-001"]
  W3 --> W4["SWE4-CAMR-001"]
  A["ATP-CAMR-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-CAMR-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-CAMR-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-CAMR-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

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

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `CAMR-Exposure` — Multi-Instance Synchronised Trigger

**Role:** generate phase-coherent triggers from gPTP or hardware FSYNC for all rear/side instances and latch exposure midpoint plus row-readout metadata per `SensorID`. Traces `REQ-CAMR-FUN-001`, `REQ-CAMR-PRF-002`, `REQ-CAMR-IF-004`, `UTP-CAMR-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `ZCU-RL`/`ZCU-RR` | event | 802.1AS domain time, holdover state |
| `FSYNC` | in | Zone trigger distribution | frame trigger | Hardware edge *(assumption)* |
| `SceneLuma` | in | `CAMR-ISP` | per frame | Per-instance luma histogram |
| `ExposureMeta` | out | `CAMR-ISP`, `CAMR-GMSL` | per frame | Exposure midpoint, row time, phase offset |
| `FrameTrigger` | out | Each camera instance | 30–60 fps *(illustrative)* | Hardware trigger |

Diagram D8 — `CAMR-Exposure` block architecture:

```mermaid
flowchart LR
  CLK["gPTP timebase and FSYNC"] --> PH["Phase offset compensator per SensorID"]
  LUMA["Per instance SceneLuma"] --> AE["Auto exposure and HDR control"]
  AE --> PH
  PH --> TG["Synchronised trigger fanout"]
  TG --> LAT["Exposure midpoint and row time latch"]
  LAT --> META["ExposureMeta publisher"]
```

Diagram D9 — `CAMR-Exposure` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Synchronised trigger tick"] --> B{"gPTP locked or holdover within 100 ms assumption?"}
  B -->|"no"| X["Fail-safe: suppress stitch feed and set kMissing"]
  B -->|"yes"| C{"Inter-instance phase offset within 2 ms assumption?"}
  C -->|"no"| Y["Blank affected stitch seam and report U1A52"]
  C -->|"yes"| D{"Exposure within HDR limits?"}
  D -->|"no"| Z["Clamp exposure and set SensorExternalDisturbed"]
  D -->|"yes"| E["Latch per instance midpoint and row time"]
```

Diagram D10 — `CAMR-Exposure` sequence:

```mermaid
sequenceDiagram
  participant CLK as "ECU-NW-TSYNC"
  participant EXP as "CAMR-Exposure"
  participant CAM as "Rear and side instances"
  participant PUB as "CAMR-GMSL"
  participant DEM as "ECU-SY-DEM"
  CLK->>EXP: "Common 802.1AS timebase"
  EXP->>CAM: "Phase aligned hardware triggers"
  CAM-->>EXP: "Exposure midpoint and readout complete"
  EXP->>PUB: "ExposureMeta with SensorID and phase offset"
  Note over CLK,DEM: "Fault injection: right instance trigger drift"
  CAM-->>EXP: "Phase offset exceeds 2 ms assumption"
  EXP->>DEM: "Report U1A52 and blank right seam"
```

### 6.2 SWC `CAMR-ISP` — Per-Instance ISP and Integrity Gate

**Role:** black-level correction, demosaic, tone mapping, lens distortion correction and frame CRC/counter verification for each camera instance. Traces `REQ-CAMR-FUN-001`, `REQ-CAMR-PRF-001`, `REQ-CAMR-SAF-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RawFrame` | in | `CAMR-GMSL` deserialiser | per frame | Link CRC, frame counter, `SensorID` |
| `IntrinsicLUT` | in | `CAMR-Intrinsics` | boot + on calibration | Signed hash, monotonic version |
| `RectifiedFrame` | out | `ECU-AD-SVC` / `ECU-AD-BSM` via `CAMR-GMSL` | per frame | Instance-tagged buffer |
| `ISPHealth` | out | `CAMR-GMSL` | 20 ms *(illustrative)* | CRC status, blur/ice score |

Diagram D11 — `CAMR-ISP` block architecture:

```mermaid
flowchart LR
  IN["Per instance frame CRC check"] --> BLC["Black level and demosaic"]
  BLC --> TM["Tone mapping and HDR merge"]
  LUT["Signed intrinsics LUT"] --> LDC["Lens distortion correction"]
  TM --> LDC
  LDC --> OUT["Instance tagged RectifiedFrame"]
  OUT --> H["ISPHealth and DefectMask"]
```

Diagram D12 — `CAMR-ISP` decision flowchart:

```mermaid
flowchart TD
  A["Receive RawFrame for SensorID"] --> B{"Link CRC and counter OK?"}
  B -->|"no"| X["Fail-safe: drop instance frame and report U1A51"]
  B -->|"yes"| C{"Intrinsic hash valid?"}
  C -->|"no"| X
  C -->|"yes"| D["ISP and distortion correction"]
  D --> E{"WCET within 10 to 16 ms assumption?"}
  E -->|"no"| Y["Shed QM inference and lower confidence"]
  E -->|"yes"| F["Publish instance frame and health"]
```

Diagram D13 — `CAMR-ISP` sequence:

```mermaid
sequenceDiagram
  participant DES as "ZCU-RL or ZCU-RR deserialiser"
  participant ISP as "CAMR-ISP"
  participant CAL as "CAMR-Intrinsics"
  participant PUB as "CAMR-GMSL"
  participant DEM as "ECU-SY-DEM"
  DES->>ISP: "RawFrame CRC and SensorID"
  CAL->>ISP: "Signed intrinsic LUT"
  alt "CRC and hash valid"
    ISP->>PUB: "RectifiedFrame and ISPHealth OK"
  else "deserialiser lock loss or hash fault"
    ISP->>DEM: "Report U1A51 and quarantine SensorID"
    ISP-->>PUB: "No frame published"
  end
```

### 6.3 SWC `CAMR-Intrinsics` — Signed Multi-Instance Calibration Gate

**Role:** store and validate signed per-instance intrinsics and 360-degree extrinsic stitching LUTs with monotonic version and CRC before any instance publishes frames. Traces `REQ-CAMR-DIA-003`, `REQ-CAMR-SAF-002`, `UTP-CAMR-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CalibrationDID` | in | NvM via secured diagnostic path | boot + on calibration | Signed payload, CRC, version |
| `SensorIDList` | in | variant configuration | boot | Capability vector |
| `ExtrinsicLUT` | out | `CAMR-ISP`, `CAMR-GMSL` | boot + on calibration | Per-instance pose and stitch warp |
| `CalibrationStatus` | out | `CAMR-GMSL`, `ECU-SY-DEM` | event | Hash and version status |

Diagram D14 — `CAMR-Intrinsics` decision flowchart:

```mermaid
flowchart TD
  A["Boot or 0x31 calibration commit"] --> B{"HSM signature and CRC valid?"}
  B -->|"no"| X["Fail-safe: retain previous valid set and report U1A53"]
  B -->|"yes"| C{"Version monotonic and SensorIDList complete?"}
  C -->|"no"| X
  C -->|"yes"| D["Commit per instance intrinsics and extrinsic LUT"]
  D --> E["Publish CalibrationStatus OK"]
```

Diagram D15 — `CAMR-Intrinsics` sequence:

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant CAL as "CAMR-Intrinsics"
  participant HSM as "HSM"
  participant NVM as "Calibration NvM"
  participant DEM as "ECU-SY-DEM"
  TST->>CAL: "0x27 or 0x29 then 0x31 signed extrinsic payload"
  CAL->>HSM: "Verify signature CRC and monotonic version"
  alt "verification passes"
    HSM-->>CAL: "Verified"
    CAL->>NVM: "Commit with monotonic version"
    CAL-->>TST: "0x31 positive response"
  else "verification fails"
    CAL->>NVM: "Retain previous valid calibration"
    CAL->>DEM: "Report U1A53 and security event"
    CAL-->>TST: "0x31 negative response"
  end
```

### 6.4 SWC `CAMR-GMSL` — Link Integrity and ADI Publication

**Role:** pack GMSL2 frames with CRC and counter and publish per-instance ISO 23150-13/-20 services through `ara::adi::sensoritf` with fixed capability vector. Traces `REQ-CAMR-IF-001`, `REQ-CAMR-IF-002`, `REQ-CAMR-FUN-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RectifiedFrame` | in | `CAMR-ISP` | per frame | Instance-tagged |
| `ISPHealth` / `HeaterStatus` | in | `CAMR-ISP`, `CAMR-Heater` | 20 ms *(illustrative)* | ISO 23150-20 health fields |
| `GMSL2Frame` | out | `ZCU-RL`/`ZCU-RR` deserialiser | per frame | Link CRC, frame counter |
| `CameraDetectionsService` | out | `ECU-AD-SVC`, `ECU-AD-BSM`, `ECU-AD-PA` | per frame | `ara::com` non-platform service |
| `SensorHealthInformationService` | out | `ECU-AD-DC`, consumers | 20 ms *(illustrative)* | `SensorHealthInformationInterface` |

Diagram D16 — `CAMR-GMSL` block architecture:

```mermaid
flowchart LR
  D["Instance tagged detections and frames"] --> H["ISO 23150 header builder"]
  I["Health and heater status"] --> S["SensorHealthInformationInterface"]
  H --> P["ara::com per SensorID service publish"]
  S --> P
  P --> G["GMSL2 link CRC and counter"]
  P --> T["Consumer timeout and liveliness owner"]
```

Diagram D17 — `CAMR-GMSL` decision flowchart:

```mermaid
flowchart TD
  A["Publish cycle for SensorID"] --> B{"Capability vector matches variant?"}
  B -->|"no"| X["Fail-safe: refuse optional signals and report U1A54"]
  B -->|"yes"| C{"Link CRC and timestamp monotonic?"}
  C -->|"no"| X
  C -->|"yes"| D["Publish CFI CADI CDI and health"]
  D --> E{"Required instance set complete?"}
  E -->|"no"| Y["Notify SVC seam blanking and BSM zone inhibit"]
  E -->|"yes"| Z["Nominal multi-instance publication"]
```

Diagram D18 — `CAMR-GMSL` sequence:

```mermaid
sequenceDiagram
  participant ISP as "CAMR-ISP"
  participant PUB as "CAMR-GMSL"
  participant ZCU as "ZCU-RL and ZCU-RR deserialisers"
  participant BSM as "ECU-AD-BSM and ECU-AD-SVC"
  participant DEM as "ECU-SY-DEM"
  ISP->>PUB: "RectifiedFrame and package timestamp"
  PUB->>ZCU: "GMSL2 frame with CRC and counter"
  PUB->>BSM: "CameraDetectionsService and health per SensorID"
  Note over ZCU,DEM: "Fault injection: 100 ms frame timeout"
  ZCU-->>PUB: "Link lock lost"
  PUB->>DEM: "Report U1A23 and kMissing for SensorID"
  PUB->>BSM: "Seam blanking and zone inhibit"
```

### 6.5 SWC `CAMR-Heater` — Per-Instance Lens Defog

**Role:** detect icing/contamination per instance and command bounded heater duty under eFuse permission while reporting `StatusSensorHeating`. Traces `REQ-CAMR-FUN-004`, `REQ-CAMR-ENV-002`.

Diagram D19 — `CAMR-Heater` decision flowchart:

```mermaid
flowchart TD
  A["Assess blur defect mask and ambient"] --> B{"Icing suspected for SensorID?"}
  B -->|"no"| C["Heater off and publish status"]
  B -->|"yes"| D{"EFuse permits heater load?"}
  D -->|"no"| X["Fail-safe: inhibit heater and report reduced visibility"]
  D -->|"yes"| E["Command bounded duty and publish StatusSensorHeating"]
```

**SWE.4 instance-safety rule:** every per-instance buffer is indexed by a compile-time constant `CAMR_MAX_INSTANCES` with an explicit bounds check before access; no recursion, no heap, explicit initialisation, static analysis under MISRA C:2025 / CERT C.

**Failure modes and DTC / UDS (all SWCs):**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| GMSL2 link / frame timeout | Link lock + 100 ms frame timeout *(illustrative)* | 3 frames *(illustrative)* | `U1A23` | `0x19` read, per-instance `kMissing`, quarantine |
| Frame CRC or ISP CRC fault | Link CRC + ISP integrity check | 1–3 frames *(illustrative)* | `U1A51` | `0x19`, drop instance frame |
| Inter-instance phase drift | Exposure midpoint and FSYNC phase compare | 2 frames *(assumption)* | `U1A52` | `0x19`, blank affected stitch seam |
| Extrinsic or intrinsic checksum mismatch | Signed hash compare at boot / `0x31` | immediate | `U1A53` | `0x31` rollback to previous valid set |
| Capability vector mismatch | Design-time vector compare | immediate | `U1A54` | `0x19`, refuse optional signals |
| Thermal defect / heater eFuse shed | Temperature monitor + eFuse status | 3 cycles *(illustrative)* | `U1A55` | `0x19`, `StatusSensorHeating`, `kThermalDefect` |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A23` and derived `U1A51`–`U1A55` *(assumption)* with instance `SensorID` snapshot | `REQ-CAMR-DIA-001` |
| Read / write DID | UDS `0x22` / `0x2E` | Per-instance exposure, phase offset, gPTP offset, disturbance, calibration version *(assumption)*; writes require `0x27` or `0x29` | `REQ-CAMR-DIA-002`, `REQ-CAMR-SEC-003` |
| Routine control | UDS `0x31` | Per-instance intrinsics and 360-degree extrinsic stitching calibration; signed payload, checksum, monotonic version; ADI does not support sensor-control interfaces | `REQ-CAMR-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-CAMR-SEC-002`, `UC-CAMR-006` |
| Security access vs authentication | UDS `0x27` / `0x29` | `0x27` SecurityAccess uses seed/key; `0x29` Authentication uses PKI certificate / challenge-response per ISO 14229-1:2026 | `REQ-CAMR-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-CAMR-DIA-001` |

Diagram D20 — Calibration and signed A/B rollback sequence (traces `UC-CAMR-006`, `REQ-CAMR-SEC-002`, `REQ-CAMR-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant CAL as "CAMR-Intrinsics"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>CAL: "0x27 SecurityAccess seed key or 0x29 Authentication"
  TST->>CAL: "0x31 signed per instance intrinsics and extrinsics"
  CAL->>HSM: "Verify signature checksum and version"
  alt "signature valid"
    HSM-->>CAL: "Verified"
    CAL->>NVM: "Commit calibration with monotonic version"
    CAL-->>TST: "0x31 positive response"
  else "signature invalid"
    CAL->>NVM: "Retain previous valid calibration"
    CAL->>DEM: "Report U1A53 and security event"
    CAL-->>TST: "0x31 negative response"
  end
  OTA->>CAL: "0x34 to 0x37 signed A/B image"
  CAL->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>CAL: "Activate new slot"
  else "hash invalid"
    HSM-->>CAL: "Roll back to golden slot and fail-silent"
    CAL->>DEM: "Report U1A53"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and phase-skew measurement; the surround-view display path is advisory while BSM/PA feeds remain within D3 perception budgets.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Synchronised trigger and exposure latch | `CAMR-Exposure` | 0–2 ms *(assumption)* | Blank affected seam, `U1A52` |
| GMSL2 transport + deserialiser | `CAMR-GMSL`, `ZCU-RL`/`ZCU-RR` | 1–3 ms *(assumption)* | Link CRC error, 100 ms timeout quarantine |
| ISP + per-instance rectification | `CAMR-ISP` | 4–7 ms *(assumption)* | Drop instance frame, `U1A51` |
| Detection / encoding + ADI publication | `CAMR-GMSL` | 5–7 ms *(assumption)* | Shed QM classes, `kImplausible`, zone inhibit |
| **Total per-instance capture to ADI publication** | `ECU-AD-CAM-R` + zone | **<=20 ms *(illustrative)* per instance** | Preserves margin for SVC stitching and BSM/PA |

---

## Reality Cross-Check

- **ISO 23150:2026 / AUTOSAR AP R24-11 `ara::adi::sensoritf`:** ISO 23150-13:2026 defines CFI/CADI/CDI built on the generic sensor-cluster feature interface of ISO 23150-1:2026 with interface version ID, `InterfaceID`, `NumberOfValidServingSensors`, sensor ID, `TimeStampDifference` and existence probability, while explicitly excluding electrical, mechanical and raw-data interfaces (`https://www.iso.org/standard/87965.html`, accessed 2026-12-26). AUTOSAR AP R24-11 maps these to `ara::adi::sensoritf` non-platform services with design-time capability vectors; `SWS_ADI_00005` requires package-timestamp processing rather than arrival-time processing, and sensor-control/calibration is routed through UDS `0x31`.
- **gPTP timestamp skew and 360-degree stitching:** IEEE 802.1AS aligns clocks but does not trigger exposure by itself; published production experience shows 1 us / 7-hop intent can degrade by 10x–100x in automotive end stations, and camera-radar experiments measured PTP gaps of 21.17–23.75 ms versus 2.18–4.12 ms with hardware FSYNC (`https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf`, `https://events.infovaya.com/uploads/documents/pdfviewer/25/a6/214625-0469.pdf`, accessed 2026-12-26). Per-instance exposure midpoint, rolling-shutter `t_row(v)` and phase-offset calibration therefore replace the 01c <1 ms *(assumption)* as the binding stitching budget.
- **UN R151 Amd.1 reality:** the concrete BSIS bicycle envelope (5–20 km/h, lateral 0.9–4.25 m, <=30 m rear or <=7 m front of the front-right corner, `https://unece.org/sites/default/files/2025-05/R151am1.e.pdf`, accessed 2026-12-26) is a homologation envelope for BSIS (mainly N2/N3 heavy vehicles). Passenger-car BSIS application and rear/side-camera attribution of that envelope remain *(assumption)* pending OEM homologation; `ECU-AD-CAM-R` supplies rear/side detection inputs, not the BSIS decision itself.
- **Safety boundary:** ISO 26262:2018 covers E/E faults and ISO 21448:2022 (SOTIF) covers glare, occlusion and mirror-substitute display latency; both plus ISO 34505:2025 scenario evaluation are required, and ASIL-B is an *(illustrative)* allocation pending OEM HARA and SEooC assumptions of use.
- **Production reality gap:** `ECU-AD-CAM-R` is a **multi-instance function across `ZCU-RL`/`ZCU-RR`**, not one metal ECU per vehicle; instance count, resolution and the split between camera module, zone deserialiser and `ECU-AD-SVC` stitching are integration choices. Every ASIL, fps, cycle, latency, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-CAM-R` is a rear/side perception producer whose loss triggers advisory degradation or parking inhibit, not MRM. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property outside this node's close-range scope and requires OEM homologation (G2).
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

---

## References

1. ISO 23150-13:2026 — Camera specific logical interfaces (CFI, CADI, CDI; raw/electrical/mechanical excluded): https://www.iso.org/standard/87965.html · https://cdn.standards.iteh.ai/samples/iso/iso-23150-13-2026/02aae430b1f44fa8b3c91664cc231ba7/iso-23150-13-2026.pdf — accessed 2026-12-26.
2. ISO 23150-1:2026 (general principles), ISO 23150-2:2026 (object level), ISO 23150-20:2026 (sensor performance, health and calibration): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `CameraDetectionsService`, `SensorHealthInformationInterface`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
4. AUTOSAR FO R24-11 — E2E Protocol Specification (detection only, periodic/mixed-periodic restriction) and TSN features (802.1AS AVB +/-500 ns target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
5. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (1 us / 7-hop goal versus real automotive end-station error): https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf — accessed 2026-12-26.
6. Hardware-Triggered Synchronization Method for Robust Camera-Radar Fusion (FSYNC versus PTP and software timestamp gaps): https://events.infovaya.com/uploads/documents/pdfviewer/25/a6/214625-0469.pdf — accessed 2026-12-26.
7. UNECE UN R151 Amendment 1 (BSIS bicycle envelope: 5–20 km/h, 0.9–4.25 m lateral, 30 m rear / 7 m front): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26.
8. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation), ISO 26262-9:2018 (decomposition and dependent failures): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04): https://www.iso.org/standard/70918.html · https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

