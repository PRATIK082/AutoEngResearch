# ECU-AD-CAM-F ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-f.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-f.md).

# ECU-AD-CAM-F — Front Camera Module ECU: Per-ECU V-Model Deep Dossier

**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Canonical ID:** `ECU-AD-CAM-F` (Front Camera Module ECU, `DERIVED`, domain D3 — ADAS & Autonomous Driving)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

Toolchain scaffolding uses GitHub Spec Kit and the local `spec-kit-v-model` v0.7.2 extension; both are local-only and cited here as plain code, never as links. All ASIL, FTTI, cycle, latency, power, memory, temperature, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except facts explicitly attributed to a standard with a URL in [References](#references). Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-CAM-F` is the **front mono/stereo camera module** terminating raw optical frames at the sensor rim on `ZCU-FL`. It controls exposure and hardware trigger, runs image-signal processing (black-level correction, demosaic, tone mapping, lens distortion correction), executes initial front-scene detection (vehicles, pedestrians, cyclists, lane markings, free space), attaches a hardware capture timestamp tied to the `IEEE 802.1AS` gPTP domain clock, and publishes ISO 23150-13:2026 camera logical interfaces plus ISO 23150-20:2026 sensor-health/calibration signals to `ECU-AD-RC` / `ECU-AD-SF` via `ara::adi::sensoritf`. It has **no brake or steering authority**; AEB, ACC and LKA decisions remain with `ECU-AD-CA`, `ECU-AD-ACC`, `ECU-AD-LKA` and `ECU-AD-CTRL`.

Working principle in one cycle: (1) synchronise exposure start or exposure midpoint to the gPTP timebase or a hardware FSYNC line; (2) stream raw frames over GMSL2 to the `ZCU-FL` deserialiser (MIPI CSI-2 at the deserialiser; physical link is outside ISO 23150); (3) run ISP with frame CRC and counter check and detect 2D objects, lane features and free space; (4) convert detections into ISO 23150-13 CFI / CADI / CDI logical structures with `TimeStamp`, `InterfaceID`, `NumberOfValidServingSensors` and exposure/rolling-shutter metadata; (5) publish health signals (`SensorHealthInformationInterface`, `SensorExternalDisturbed`, `SensorDefectReason:kThermalDefect`, `SensorInputSignalStatus:kMissing` / `kImplausible`, `StatusSensorHeating`, `StatusSensorCleaning`) and fail silent on frame timeout, ISP CRC fault or unverified calibration.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-CAM-F` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — supervision remains in `ECU-AD-CA` / `ECU-AD-CTRL` | Camera is a perception producer; its detections are checked by an independent channel before actuation |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL` sensor rim** | GMSL2 coax keeps analogue loss and harness mass low; `ZCU-FL` provides eFuse power and hardware capture stamping |
| **G3** | Centralise cross-zone fusion, world model, planning and control on `HPC-ADAS` | **Not hosted here** — cross-modal fusion lives in `ECU-AD-RC` / `ECU-AD-SF` | Front camera exports logical interfaces, not a world model |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Upstream diversity source for G4** — supplies one independent modality to `SAFETY-ISLAND` checks | Camera health and timestamp flags gate L3 ODD supervision without hosting the supervisor |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **G5 boundary realised here** — ISP and front detection remain in the sensor SEooC partition; integration only through ISO 23150 / `ara::adi::sensoritf` | Sensor-internal algorithms are not ported to central HPC; SEooC assumptions of use are documented |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` camera rim module, feeding `ECU-AD-RC` / `ECU-AD-SF` on `HPC-ADAS` | Baseline catalogue |
| **SoC class** | Vision SoC with ISP, NPU accelerator, hardware frame CRC and GMSL2 serializer interface *(illustrative selection; no part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE for sensor control and exposure on the camera MCU; ISO 23150-13/-20:2026 logical interface bound via AUTOSAR AP R24-11 `ara::adi::sensoritf` `CameraDetectionsService` / `SensorHealthInformationService` on `HPC-ADAS` side; GMSL2 physical link, 100BASE-T1 to `ZCU-FL`, IEEE 802.1AS gPTP, UDS over DoIP via zone gateway | Baseline + standard mapping |
| **Power / thermal** | Camera module 4–8 W cruise, lens heater up to 6 W *(illustrative)*; crank-dip load-shed of heater while image path remains supplied *(assumption)*; lens icing/heater status reported via `StatusSensorHeating` | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Pre-allocated frame pool sized for 1 active + 1 spare frame *(assumption)*; no heap in ISP/detection path; static detection array cap *(assumption: <=128 2D boxes per frame)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for front-object/detection integrity and timeliness feeding `ECU-AD-RC`; ISO 21448:2022 SOTIF for glare, low contrast, occlusion and lens contamination | *(illustrative)* |
| **Variant applicability** | `VAR-CEV-001`: mono front camera, lane and VRU detection for L2 AEBS/LKA *(assumption)* · `VAR-PSUV-001`: stereo front camera with higher-resolution detection and L3 ODD contribution *(assumption)* · `VAR-CVAN-001`: wider field-of-view and truck/trailer geometrical calibration *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-CAMF-IF-001`, `REQ-CAMF-SAF-001`):

```mermaid
flowchart LR
  OPT["Front CMOS stereo or mono sensors"] --> EXP["CAMF-Exposure trigger and shutter"]
  EXP --> ISP["CAMF-ISP rectify and tone map"]
  ISP --> DET["CAMF-Det 2D objects and lanes"]
  DET --> GMSL["CAMF-GMSL frame pack and CRC"]
  GMSL --> ZCU["ZCU-FL deserialiser and eFuse"]
  ZCU --> ADI["ara::adi::sensoritf CameraDetectionsService"]
  ADI --> RC["ECU-AD-RC and ECU-AD-SF"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> EXP
  TSYNC --> GMSL
  HTR["CAMF-Heater lens defog and status"] --> ADI
  DIAG["Tester via DoIP and ECU-SY-DEM"] --> EXP
```

Diagram D2 — Placement-gate and safe-state decision (traces `G2`, `G5`, `REQ-CAMF-SAF-002`, `REQ-CAMF-SAF-004`):

```mermaid
flowchart TD
  A["Raw optical frame at sensor rim"] --> B{"G2 analogue or short-reach link?"}
  B -->|"yes"| C["Keep exposure ISP and detection at ZCU-FL"]
  B -->|"no"| D["Return to central HPC allocation"]
  C --> E{"G5 supplier certified front end?"}
  E -->|"yes"| F["Expose only ISO 23150-13 and -20 logical interface"]
  E -->|"no"| G["Expose private detections"]
  F --> H{"Frame CRC exposure and timestamp valid?"}
  G --> H
  H -->|"no"| Z["Fail silent and set SensorInputSignalStatus kImplausible"]
  H -->|"yes"| I{"Calibration hash and thermal window OK?"}
  I -->|"no"| Z
  I -->|"yes"| J["Publish CFI CADI CDI and SensorHealthInformationInterface"]
```

---

## 2. Use Cases (`UC-CAMF-*`)

Six concrete use cases derived from the D3 catalogue (`UC-AD-001`, `UC-AD-002`, `UC-AD-007`, `UC-AD-010`, `UC-AD-011`, `UC-AD-012`); extension IDs are local traces and do not renumber canonical IDs.

| Use-case ID | Use case | Trace to D3 | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|
| `UC-CAMF-001` | Front camera 2D vehicle, pedestrian and cyclist detections for AEB | `UC-AD-001` | Ignition on, calibration hash valid, lens clear | Timestamped CADI detections within front-perception deadline *(illustrative)* | Glare, occlusion or frame timeout -> `kImplausible` / `SensorExternalDisturbed`, fusion omits unconfirmed object |
| `UC-CAMF-002` | Lane-marking and road-boundary features for LKA and ACC | `UC-AD-002` | Exposure within HDR limits, gPTP locked | CFI lane features with existence probability | Low contrast or rolling-shutter shear -> lane confidence downgrade, LKA suppression |
| `UC-CAMF-003` | Traffic-sign region and semantic cues for `ECU-AD-TSR` | `UC-AD-007` | Front camera calibrated, sign ROI enabled | Sign detection and classification candidates to TSR | Overexposure or defocus -> conservative speed limit, no sign promotion |
| `UC-CAMF-004` | Front-camera modality contribution to L3 ODD supervision | `UC-AD-010` | `VAR-PSUV-001`, dual-modality diversity healthy | Health, disturbance and exposure metadata to `ECU-AD-SF` / `ECU-AD-ADS` | Thermal defect or frozen frame -> ODD exit trigger (G8) and MRM via `ECU-AD-CTRL` |
| `UC-CAMF-005` | Cold-weather lens icing detection, heater control and status reporting | `UC-AD-011` | Ambient below 5 deg C *(assumption)*, heater eFuse enabled | Heater commanded, `StatusSensorHeating` published, image clarity restored | Heater eFuse shed during crank dip -> report reduced visibility, degrade detection confidence |
| `UC-CAMF-006` | Cold start, intrinsic/extrinsic calibration verification and signed A/B rollback | `UC-AD-012` | Secure boot enabled, golden A/B slot present | gPTP lock, signed calibration DID accepted, DoIP reachable | Boot or calibration hash mismatch -> retain previous valid calibration, golden slot rollback, fail-silent |

Diagram D3 — Use-case to SWC allocation (traces all `UC-CAMF-*` and `REQ-CAMF-FUN-001..004`):

```mermaid
flowchart LR
  U1["UC-CAMF-001 AEB detections"] --> S3["CAMF-Det"]
  U2["UC-CAMF-002 lane features"] --> S3
  U3["UC-CAMF-003 sign cues"] --> S3
  U4["UC-CAMF-004 L3 ODD health"] --> S5["CAMF-GMSL"]
  U5["UC-CAMF-005 lens icing heater"] --> S4["CAMF-Heater"]
  U6["UC-CAMF-006 calibration and OTA"] --> S2["CAMF-ISP"]
  S1["CAMF-Exposure"] --> S2
  S2 --> S3
  S3 --> S5
  S4 --> S5
  S5 --> OUT["ZCU-FL and ECU-AD-RC"]
```

---

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-CAMF-<TYPE>-NNN` and trace back to canonical `ECU-AD-CAM-F` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-FUN-001` | `ECU-AD-CAM-F` shall control exposure and global-shutter or rolling-shutter trigger, perform black-level correction, demosaic, tone mapping and lens distortion correction, and attach an acquisition timestamp. | ASIL-B *(illustrative)* / P1 | `UTP-CAMF-001`, `ITP-CAMF-003` | `ECU-AD-CAM-F`, `REQ-AD-FUN-002`; `UC-CAMF-001` |
| `REQ-CAMF-FUN-002` | `ECU-AD-CAM-F` shall generate ISO 23150-13:2026 camera feature (CFI), advanced-detection (CADI) and detection (CDI) logical outputs with interface version, `InterfaceID`, sensor ID and `NumberOfValidServingSensors`. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-004`, `UTP-CAMF-002` | `REQ-AD-IF-001`; `UC-CAMF-001` |
| `REQ-CAMF-FUN-003` | `ECU-AD-CAM-F` shall publish ISO 23150-20:2026 / `ara::adi::sensoritf` health, calibration, external-disturbance and heating status signals instead of private degradation flags. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-005` | `REQ-AD-DIA-003`; `UC-CAMF-004`, `UC-CAMF-005` |
| `REQ-CAMF-FUN-004` | `ECU-AD-CAM-F` shall detect lens icing or contamination using image-blur/heating feedback and command the lens heater via `ECU-EN-EFUSE` while reporting `StatusSensorHeating`. | QM / P2 | `STP-CAMF-007` | `REQ-AD-ENV-002`; `UC-CAMF-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-PRF-001` | Camera frames shall run at 30–60 fps *(illustrative)*; a 100 ms frame timeout *(illustrative)* or 3-frame sensor fault debounce *(illustrative)* shall quarantine the source. | ASIL-B *(illustrative)* / P1 | `STP-CAMF-002`, `ITP-CAMF-006` | `REQ-AD-PRF-005`; `UC-CAMF-001` |
| `REQ-CAMF-PRF-002` | ISP and front detection shall complete within 12–18 ms *(illustrative)* including rolling-shutter motion compensation metadata; overrun sheds non-safety NPU inference first. | ASIL-B *(illustrative)* / P1 | `UTP-CAMF-003`, `ITP-CAMF-007` | `REQ-AD-ENV-003`; `UC-CAMF-001` |
| `REQ-CAMF-PRF-003` | Hardware capture timestamp shall reference exposure midpoint for global shutter or per-row readout time `t_row(v) = t_frame_start + row_index * row_readout_time` for rolling shutter; calibration of this offset is mandatory before fusion association. | ASIL-B *(illustrative)* / P1 | `STP-CAMF-008`, `ITP-CAMF-008` | `REQ-AD-IF-001`; `UC-CAMF-002` |
| `REQ-CAMF-PRF-004` | GMSL2 link CRC and frame counter errors shall be detected within 1 frame and reported within 20 ms *(illustrative)*. | ASIL-B *(illustrative)* / P2 | `ITP-CAMF-009` | `REQ-AD-IF-006`; `UC-CAMF-001` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-SAF-001` | Safety Goal `SG-AD-001` contribution: `ECU-AD-CAM-F` shall not output a falsely confident front object or lane that causes an unintended brake/steer request; ASIL-B *(illustrative)* decomposition pending OEM HARA. | ASIL-B *(illustrative)* / P1 | `HAZ-CAMF-001`, `ATP-CAMF-001` | `REQ-AD-SAF-001`; `UC-CAMF-001` |
| `REQ-CAMF-SAF-002` | Detection confidence, existence probability and `TimeStampDifference` shall be published with every CADI/CFI entity so the consumer can reject stale or implausible objects. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-010` | `REQ-AD-SAF-002`; `UC-CAMF-004` |
| `REQ-CAMF-SAF-003` | ISO 21448:2022 SOTIF trigger conditions for glare, low contrast, partial occlusion, lens icing and adverse weather shall be reported via `SensorExternalDisturbed` and covered by ISO 34505:2025 scenario evaluation. | ASIL-B *(illustrative)* / P1 | `ATP-CAMF-002`, `STP-CAMF-009` | `REQ-AD-SAF-009`; `UC-CAMF-001` |
| `REQ-CAMF-SAF-004` | Safe state on unrecoverable frame, calibration or timestamp fault is fail-silent output with `SensorInputSignalStatus:kMissing` / `kImplausible` and `U1A22`, leaving driver control intact. | ASIL-B *(illustrative)* / P1 | `STP-CAMF-003`, `ITP-CAMF-011` | `REQ-AD-SAF-005`; `UC-CAMF-004` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-SEC-001` | Secure boot, HSM-backed image verification and authenticated diagnostic access shall protect the camera SEooC partition per ISO/SAE 21434:2021 and UN R155 [2025/5]. | QM / P1 | `STP-CAMF-010`, `ITP-CAMF-012` | `REQ-AD-SEC-001`; `UC-CAMF-006` |
| `REQ-CAMF-SEC-002` | OTA/RXSWIN updates shall follow UN R156 01 series (in force 2026-06-04) with signed A/B images and rollback to golden slot on hash mismatch. | QM / P1 | `ATP-CAMF-006` | `REQ-AD-SEC-002`; `UC-CAMF-006` |
| `REQ-CAMF-SEC-003` | Calibration DID writes and `0x31` routines shall require UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; the two services are distinct. | QM / P1 | `ITP-CAMF-013` | `REQ-AD-SEC-004`; `UC-CAMF-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-DIA-001` | `ECU-AD-CAM-F` shall report frame timeout, ISP CRC fault, GMSL2 deserialiser lock loss and calibration mismatch via UDS `0x19` DTC `U1A22` and derived codes `U1A41`–`U1A45` *(assumption)* with snapshot. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-014`, `STP-CAMF-011` | `REQ-AD-DIA-001`; `UC-CAMF-006` |
| `REQ-CAMF-DIA-002` | UDS `0x22` DID shall expose exposure time, rolling-shutter readout time, gPTP offset, `SensorExternalDisturbed` state and calibration version *(assumption)*; writes via `0x2E` require `0x27` or `0x29`. | QM / P2 | `ITP-CAMF-015` | `REQ-AD-DIA-002`; `UC-CAMF-005` |
| `REQ-CAMF-DIA-003` | UDS `0x31` routine control for intrinsics, lens shading and stereo extrinsic calibration shall verify a signed payload, checksum and monotonic version before NvM commit; ADI does not support sensor-control interfaces. | ASIL-B *(illustrative)* / P2 | `ITP-CAMF-016` | `REQ-AD-DIA-003`; `UC-CAMF-006` |
| `REQ-CAMF-DIA-004` | `ECU-AD-CAM-F` shall expose disturbance and thermal-defect DIDs to `ECU-AD-DC` and log pre-fault exposure/frame-counter snapshot to `ECU-SY-DEM`. | QM / P2 | `STP-CAMF-012` | `REQ-AD-DIA-004`; `UC-CAMF-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-CFG-001` | `VAR-CEV-001` shall select mono front camera, 30 fps *(illustrative)* and lane/VRU detection capability vector *(assumption)*. | QM / P1 | `ATP-CAMF-003` | `REQ-AD-CFG-001`; `UC-CAMF-001` |
| `REQ-CAMF-CFG-002` | `VAR-PSUV-001` shall select stereo front camera, 60 fps *(illustrative)* and full CADI/CFI/CDI capability vector fixed at design time *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-CAMF-004` | `REQ-AD-CFG-002`; `UC-CAMF-004` |
| `REQ-CAMF-CFG-003` | `VAR-CVAN-001` shall load wide-FOV optical calibration and heavier-vehicle detection ROI parameters *(assumption)*. | QM / P2 | `ATP-CAMF-005` | `REQ-AD-CFG-003`; `UC-CAMF-003` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-IF-001` | Raw GMSL2 frames (MIPI CSI-2 at `ZCU-FL` deserialiser) shall carry link CRC and frame counter; ISO 23150-13:2026 CFI/CADI/CDI logical outputs shall be published through `ara::adi::sensoritf` with capability vector fixed at design time. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-001` | `REQ-AD-IF-001`; `UC-CAMF-001` |
| `REQ-CAMF-IF-002` | Consumers shall process ADI data by the package timestamp, not arrival time (`SWS_ADI_00005`), and shall use ISO 23150-20:2026 health signals for degradation gating. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-002` | `REQ-AD-IF-001`; `UC-CAMF-004` |
| `REQ-CAMF-IF-003` | Front detections shall use SI units (m, rad, probability), little-endian byte order, and an explicit timeout/liveliness owner on event-driven SOME/IP or DDS status topics because AUTOSAR E2E protects periodic data only and provides detection only. | ASIL-B *(illustrative)* / P1 | `ITP-CAMF-006` | `REQ-AD-IF-003`, `REQ-AD-IF-006`; `UC-CAMF-001` |
| `REQ-CAMF-IF-004` | Hardware FSYNC or gPTP-triggered exposure command shall expose exposure-start and readout-completion timestamps to `ZCU-FL` for capture-skew calibration. | ASIL-B *(illustrative)* / P2 | `ITP-CAMF-008` | `REQ-AD-IF-001`; `UC-CAMF-002` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-CAMF-ENV-001` | Camera module shall meet UN R10 EMC and ISO 16750 temperature, humidity, vibration, sealing and chemical loading for exterior windscreen mounting *(illustrative mounting class)*. | ASIL-B *(illustrative)* / P1 | `STP-CAMF-013` | `REQ-AD-ENV-001`; `UC-CAMF-005` |
| `REQ-CAMF-ENV-002` | Lens heater shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and core camera image path remain supplied *(assumption)*. | QM / P1 | `STP-CAMF-014` | `REQ-AD-ENV-002`; `UC-CAMF-005` |
| `REQ-CAMF-ENV-003` | Thermal derate shall shed non-safety NPU inference first; ISP, frame stamping and health reporting remain within the front-perception budget up to the qualified temperature limit *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-CAMF-015` | `REQ-AD-ENV-003`; `UC-CAMF-004` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries **Status**: Approved before its paired test plan may verify it, and every **Implements**: directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-CAMF-001` Domain intent | Front camera module delivers time-stamped optical detections and standard health signals to front fusion across variants | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-CAMF-001` | Vehicle acceptance of AEB/LKA/TLR front-vision intent | `ECU-AD-CAM-F` |
| `SYS.1` | `SYS1-CAMF-001` Vehicle/system requirements | ASIL-B *(illustrative)* detection integrity, UN R152 front-vision scenario envelope, SOTIF glare/icing trigger conditions | SYS.1 Extract | HARA, Safety Goals | `ATP-CAMF-002` | Proving-ground and ISO 34505:2025 scenario acceptance | `ECU-AD-CAM-F`, `REQ-CAMF-SAF-001` |
| `HAZ` | `HAZ-CAMF-001` Hazard analysis and risk assessment | False-positive/false-negative front object, lane drop, frozen frame; ASIL-B *(illustrative)* pending OEM HARA; SOTIF glare/occlusion analysis | SYS.1 / SYS.2 | HARA, FMEA/FTA, SOTIF trigger analysis | `ATP-CAMF-005` | Hazard coverage and trigger-condition sign-off | `REQ-CAMF-SAF-001`, `REQ-CAMF-SAF-003` |
| `SYS.2` | `SYS2-CAMF-001` System allocation and TSR | Place sensor front-end at `ZCU-FL`, define ISO 23150-13/-20 + `ara::adi::sensoritf` boundary and exposure/timestamp contract; `TSR-CAMF-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-CAMF-001` | System/HIL test of partitioning, capture skew, safe state | `ECU-AD-CAM-F`, `REQ-CAMF-SAF-002` |
| `HWE` | `HWE-CAMF-001` Hardware requirements | Vision SoC, GMSL2 serializer/deserialiser, global/rolling shuttersensor, hardware FSYNC and gPTP timestamp latch, HSM, heater eFuse, UN R10 / ISO 16750 | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-CAMF-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-CAM-F`, `ZCU-FL` |
| `SWE.1` | `SWE1-CAMF-001` Software requirements / SSR | **Implements**: `SYS2-CAMF-001`, `HWE-CAMF-001`; exposure control, ISP checks, CFI/CADI/CDI semantics, ADI health signals, UDS behaviour | SWE.1 | SSR, software requirements | `ITP-CAMF-001` | Interface, safety-mechanism and diagnostic integration | `REQ-CAMF-FUN-002`, `REQ-CAMF-IF-001` |
| `SWE.2` | `SWE2-CAMF-001` Software architecture | **Implements**: `SWE1-CAMF-001`; five SWCs on Classic RTE with AP ADI service bridge and secured gateway boundary | SWE.2 | Software architectural design | `ITP-CAMF-002` | SWC integration, scheduling and FFI test | `ECU-AD-CAM-F` |
| `SWE.3` | `SWE3-CAMF-001` Module / detailed design | **Implements**: `SWE2-CAMF-001`; exposure state machine, ISP pipeline with frame CRC, bounded detection post-processing, rolling-shutter timestamp model | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-CAMF-001` | Module boundary, glare, occlusion and fault-input unit tests | `ECU-AD-CAM-F` |
| `SWE.4` | `SWE4-CAMF-001` Code-level design | **Implements**: `SWE3-CAMF-001`; static frame pool, bounded loops, explicit init, timestamp and CRC guard before publish, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-CAMF-002` | Static analysis, branch coverage on safety guards, WCET | `ECU-AD-CAM-F` |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CAMF-001`..`ATP-CAMF-006` | `DOM-CAMF-001`, `SYS1-CAMF-001`, `HAZ-CAMF-001` | `REQ-CAMF-FUN-*`, `REQ-CAMF-SAF-003`, `REQ-CAMF-CFG-001..003` | `**Status**: Approved` on `SYS.1` and `HAZ` | All `UC-CAMF-001..006` pass; SOTIF glare/icing scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-CAMF-001`..`STP-CAMF-015` | `SYS2-CAMF-001`, `HWE-CAMF-001` | `SYS2-CAMF-001`, `HWE-CAMF-001` | `**Status**: Approved` on `HWE` | HIL fault injection, exposure/rolling-shutter calibration, EMC/thermal verified |
| Integration | `ITP-CAMF-001`..`ITP-CAMF-016` | `SWE1-CAMF-001`, `SWE2-CAMF-001` | `SWE1-CAMF-001`, `SWE2-CAMF-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-13/-20 schema, `ara::adi::sensoritf` capability vector, GMSL2 CRC, UDS `0x27`/`0x29`, DoIP verified |
| Unit | `UTP-CAMF-001`..`UTP-CAMF-004` | `SWE3-CAMF-001`, `SWE4-CAMF-001` | `SWE3-CAMF-001`, `SWE4-CAMF-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage on safety guards, WCET within budget |

Diagram D4 — V-Model bidirectional trace (traces `DOM-CAMF-001` through `UTP-CAMF-002`):

```mermaid
flowchart LR
  D["DOM-CAMF-001"] --> S1["SYS1-CAMF-001"]
  S1 --> HZ["HAZ-CAMF-001"]
  HZ --> S2["SYS2-CAMF-001"]
  S2 --> H["HWE-CAMF-001"]
  H --> W1["SWE1-CAMF-001"]
  W1 --> W2["SWE2-CAMF-001"]
  W2 --> W3["SWE3-CAMF-001"]
  W3 --> W4["SWE4-CAMF-001"]
  A["ATP-CAMF-001"] -.->|"Verifies"| S1
  A -.->|"Verifies"| HZ
  ST["STP-CAMF-001"] -.->|"Verifies"| S2
  ST -.->|"Verifies"| H
  I["ITP-CAMF-001"] -.->|"Verifies"| W1
  I -.->|"Verifies"| W2
  U["UTP-CAMF-001"] -.->|"Verifies"| W3
  U -.->|"Verifies"| W4
```

---

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `CAMF-Exposure` | Trigger/exposure control, HDR decision, shutter-mode and gPTP/FSYNC timestamp latch | ASIL-B | `ZCU-FL` camera Classic RTE | frame trigger 30–60 fps *(illustrative)* | `gPTPTime`, `SceneLuma`, `ShutterMode` | `ExposureMeta`, `FrameTrigger`, `TimeStamp_gPTP` |
| `CAMF-ISP` | Black-level, demosaic, tone mapping, lens distortion correction, frame CRC and calibration hash check | ASIL-B | `ZCU-FL` vision ISP partition | per frame *(illustrative)* | Raw frame, `CalibrationDID`, `ExposureMeta` | `RectifiedFrame`, `ISPHealth`, `DefectMask` |
| `CAMF-Det` | Bounded 2D object, lane-feature and free-space detection with existence probability | ASIL-B | `ZCU-FL` vision NPU / CPU | per frame *(illustrative)* | `RectifiedFrame`, `ROICfg` | `CameraDetections`, `FeatureList`, `Confidence` |
| `CAMF-GMSL` | Frame packing, link CRC/counter, GMSL2 serialisation and ISO 23150-13/-20 / `ara::adi::sensoritf` publication | ASIL-B | `ZCU-FL` interface partition + AP bridge | per frame + 20 ms health *(illustrative)* | `CameraDetections`, `ISPHealth`, `HeaterStatus` | GMSL2 frames, `CameraDetectionsService`, `SensorHealthInformationService` |
| `CAMF-Heater` | Lens icing/contamination estimation, heater demand and eFuse load-shed supervision | QM | `ZCU-FL` body/sensor control | 100 ms *(illustrative)* | `DefectMask`, `AmbientTemp`, `EFuseState` | `HeaterCmd`, `StatusSensorHeating` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-CAMF-FUN-001..004`, `REQ-CAMF-SAF-004`):

```mermaid
flowchart TD
  A["gPTP or FSYNC frame trigger"] --> B["CAMF-Exposure latch acquisition time"]
  B --> C["Raw frame over GMSL2 to ZCU-FL deserialiser"]
  C --> D{"Link CRC and frame counter OK?"}
  D -->|"no"| X["Fail-silent: kImplausible and U1A22"]
  D -->|"yes"| E["CAMF-ISP rectify and check calibration hash"]
  E --> F{"ISP CRC and calibration valid?"}
  F -->|"no"| X
  F -->|"yes"| G["CAMF-Det objects lanes free space"]
  G --> H{"Existence probability and rolling-shutter fit within bounds?"}
  H -->|"no"| Y["Publish CFI CDI with low confidence and disturbance flag"]
  H -->|"yes"| I["CAMF-GMSL publish ISO 23150-13 and -20 services"]
  I --> J{"Thermal and heater window OK?"}
  J -->|"no"| Z["Set kThermalDefect and shed heater load"]
  J -->|"yes"| K["Nominal publication to ECU-AD-RC"]
```

Diagram D6 — Capture-to-publication and fault-injection sequence (traces `REQ-CAMF-PRF-001`, `REQ-CAMF-IF-002`, `STP-CAMF-008`):

```mermaid
sequenceDiagram
  participant TSYNC as "ECU-NW-TSYNC and FSYNC"
  participant EXP as "CAMF-Exposure"
  participant ISP as "CAMF-ISP"
  participant DET as "CAMF-Det"
  participant PUB as "CAMF-GMSL and ADI"
  participant RC as "ECU-AD-RC"
  TSYNC->>EXP: "gPTP timebase and hardware trigger"
  EXP->>ISP: "Raw frame exposure midpoint and row time"
  ISP->>DET: "Rectified frame and calibration hash OK"
  DET->>PUB: "CADI detections and CFI lane features"
  PUB->>RC: "Package timestamp and SensorHealthInformationInterface"
  Note over EXP,RC: "Fault injection: rolling-shutter skew above calibrated bound"
  EXP-->>ISP: "Row readout time exceeds bound"
  ISP->>PUB: "SensorExternalDisturbed and kImplausible"
  PUB->>RC: "Quarantine front camera after 3-frame debounce assumption"
```

Diagram D7 — `ECU-AD-CAM-F` operating modes (traces `UC-CAMF-001..006`, `REQ-CAMF-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT secure boot and calibration check" as INIT
  state "NOMINAL exposure ISP and detection" as NOM
  state "HDR_OR_DEFROST reduced detection confidence" as DEG
  state "QUARANTINE kImplausible or kMissing" as QUAR
  state "ROLLBACK golden calibration or A/B slot" as RB
  [*] --> INIT
  INIT --> NOM : "calibration hash and gPTP lock valid"
  NOM --> DEG : "glare icing or heater load shed"
  DEG --> NOM : "disturbance cleared for 3 frames assumption"
  NOM --> QUAR : "frame timeout 100 ms or CRC debounce"
  DEG --> QUAR : "ISP CRC or thermal defect"
  QUAR --> NOM : "3 healthy frames assumption"
  QUAR --> RB : "signed image or calibration hash invalid"
  RB --> INIT : "golden slot restored"
```

---

## 6. Per-SWC Design (SWE.2 / SWE.3 / SWE.4)

### 6.1 SWC `CAMF-Exposure` — Trigger, Exposure and Capture Timestamp

**Role:** generate deterministic frame triggers from gPTP or hardware FSYNC, select HDR exposure, and latch exposure-start/midpoint plus per-row readout metadata for skew calibration. Traces `REQ-CAMF-FUN-001`, `REQ-CAMF-PRF-003`, `REQ-CAMF-IF-004`, `UTP-CAMF-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `TimeStamp_gPTP` | in | `ECU-NW-TSYNC` via `ZCU-FL` | event | 802.1AS domain time, holdover flag |
| `FSYNC` | in | `ZCU-FL` trigger line | frame trigger | Hardware edge *(assumption)* |
| `SceneLuma` | in | `CAMF-ISP` | per frame | Normalised luminance histogram |
| `ExposureMeta` | out | `CAMF-ISP`, `CAMF-GMSL` | per frame | Exposure time, shutter mode, midpoint, row readout time |
| `FrameTrigger` | out | Image sensor | 30–60 fps *(illustrative)* | Hardware trigger |

Diagram D8 — `CAMF-Exposure` block architecture:

```mermaid
flowchart LR
  P["gPTP timebase and FSYNC"] --> TG["Hardware trigger generator"]
  L["SceneLuma histogram"] --> AE["Auto exposure and HDR selection"]
  AE --> TG
  TG --> LATCH["Exposure midpoint and rolling shutter latch"]
  M["Calibrated trigger delay and shutter offset"] --> LATCH
  LATCH --> OUT["ExposureMeta publisher"]
  LATCH --> ACK["Timestamp plausibility counter"]
```

Diagram D9 — `CAMF-Exposure` decision flowchart with explicit fail-safe branch:

```mermaid
flowchart TD
  A["Frame trigger tick"] --> B{"gPTP locked or holdover within 100 ms assumption?"}
  B -->|"no"| X["Fail-safe: suppress publication and set kMissing"]
  B -->|"yes"| C{"Exposure within HDR limits and shadow bound?"}
  C -->|"no"| Y["Clamp exposure and set SensorExternalDisturbed glare flag"]
  C -->|"yes"| D["Latch exposure midpoint and row readout time"]
  D --> E{"Rolling shutter readout within calibrated bound?"}
  E -->|"no"| X
  E -->|"yes"| F["Emit FrameTrigger and ExposureMeta"]
```

Diagram D10 — `CAMF-Exposure` sequence:

```mermaid
sequenceDiagram
  participant CLK as "ECU-NW-TSYNC"
  participant EXP as "CAMF-Exposure"
  participant SEN as "Image sensor"
  participant ISP as "CAMF-ISP"
  participant DEM as "ECU-SY-DEM"
  CLK->>EXP: "802.1AS timebase and lock state"
  EXP->>SEN: "Hardware trigger at planned gPTP instant"
  SEN-->>EXP: "Exposure midpoint and readout complete"
  EXP->>ISP: "ExposureMeta and row readout time"
  Note over CLK,DEM: "Fault injection: gPTP holdover expiry"
  CLK-->>EXP: "Holdover status lost"
  EXP->>DEM: "Report U1A42 and set kMissing"
```

### 6.2 SWC `CAMF-ISP` — Image Signal Processing and Integrity Gate

**Role:** perform black-level correction, demosaic, tone mapping, lens distortion correction and frame integrity checks, and reject frames failing CRC or calibration hash. Traces `REQ-CAMF-FUN-001`, `REQ-CAMF-PRF-002`, `REQ-CAMF-SAF-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RawFrame` | in | `CAMF-GMSL` deserialiser | per frame | Link CRC, frame counter |
| `CalibrationDID` | in | NvM via secured diagnostic path | boot + on calibration | Signed hash, monotonic version |
| `RectifiedFrame` | out | `CAMF-Det` | per frame | Undistorted image buffer |
| `ISPHealth` | out | `CAMF-GMSL` | 20 ms *(illustrative)* | CRC status, defect pixel count, exposure clamp |

Diagram D11 — `CAMF-ISP` block architecture:

```mermaid
flowchart LR
  IN["Frame CRC and counter check"] --> BLC["Black level and demosaic"]
  BLC --> TM["Tone mapping and HDR merge"]
  CAL["Signed intrinsics and distortion LUT"] --> LDC["Lens distortion correction"]
  TM --> LDC
  LDC --> OUT["RectifiedFrame buffer"]
  OUT --> H["ISPHealth and DefectMask"]
```

Diagram D12 — `CAMF-ISP` decision flowchart:

```mermaid
flowchart TD
  A["Receive RawFrame"] --> B{"Frame CRC and counter OK?"}
  B -->|"no"| X["Fail-safe: drop frame and report U1A41"]
  B -->|"yes"| C{"Calibration hash valid?"}
  C -->|"no"| X
  C -->|"yes"| D["Black level demosaic tone mapping"]
  D --> E{"WCET within 12 to 18 ms assumption?"}
  E -->|"no"| Y["Shed non-safety NPU inference and downgrade confidence"]
  E -->|"yes"| F["Lens distortion correction and publish"]
```

Diagram D13 — `CAMF-ISP` sequence:

```mermaid
sequenceDiagram
  participant DES as "ZCU-FL deserialiser"
  participant ISP as "CAMF-ISP"
  participant NVM as "Calibration NvM"
  participant DET as "CAMF-Det"
  participant DEM as "ECU-SY-DEM"
  DES->>ISP: "RawFrame CRC and frame counter"
  ISP->>NVM: "Read signed intrinsics and hash"
  NVM-->>ISP: "Calibration payload and version"
  alt "CRC and hash valid"
    ISP->>DET: "RectifiedFrame and ISPHealth OK"
  else "hash or CRC fault"
    ISP->>DEM: "Report U1A41 and retain previous calibration"
    ISP-->>DET: "No frame published"
  end
```

### 6.3 SWC `CAMF-Det` — Bounded 2D Detection and Feature Extraction

**Role:** detect front road users, lane markings and free space with existence probability and `TimeStampDifference`, enforcing static buffer caps. Traces `REQ-CAMF-FUN-002`, `REQ-CAMF-SAF-003`, `UTP-CAMF-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RectifiedFrame` | in | `CAMF-ISP` | per frame | Pre-allocated buffer |
| `ROICfg` | in | variant configuration | boot | Signed variant ROI set |
| `CameraDetections` | out | `CAMF-GMSL` | per frame | CADI/CFI entities, existence probability |
| `Confidence` | out | `CAMF-GMSL`, `ECU-AD-DC` | per frame | Disturbance and quality flags |

Diagram D14 — `CAMF-Det` block architecture:

```mermaid
flowchart LR
  F["RectifiedFrame"] --> NPU["Bounded 2D object and lane inference"]
  R["ROICfg and variant set"] --> NPU
  NPU --> POST["NMS and existence probability filter"]
  POST --> CAP["Static cap 128 boxes assumption"]
  CAP --> OUT["CADI and CFI entity builder"]
  CAP --> Q["Confidence and disturbance flags"]
```

Diagram D15 — `CAMF-Det` decision flowchart:

```mermaid
flowchart TD
  A["RectifiedFrame available"] --> B{"Inference WCET within budget?"}
  B -->|"no"| X["Fail-safe: shed QM classes and lower confidence"]
  B -->|"yes"| C{"Detection count within static cap?"}
  C -->|"no"| Y["Truncate by confidence and set overflow flag"]
  C -->|"yes"| D["NMS and class confidence filter"]
  D --> E{"Existence probability above publication threshold assumption?"}
  E -->|"no"| Z["Suppress tentative detection"]
  E -->|"yes"| F["Publish CADI CDI or CFI entity"]
```

Diagram D16 — `CAMF-Det` sequence:

```mermaid
sequenceDiagram
  participant ISP as "CAMF-ISP"
  participant DET as "CAMF-Det"
  participant PUB as "CAMF-GMSL"
  participant HEAT as "CAMF-Heater"
  ISP->>DET: "RectifiedFrame and ISPHealth"
  DET->>DET: "Bounded inference NMS and probability filter"
  DET->>PUB: "CADI boxes and CFI lane features"
  HEAT->>DET: "DefectMask and icing estimate"
  Note over ISP,HEAT: "Fault injection: glare saturation"
  ISP->>DET: "SensorExternalDisturbed glare"
  DET->>PUB: "Low confidence detections and disturbance flag"
```

### 6.4 SWC `CAMF-GMSL` — Link Integrity and ISO 23150 / ADI Publication

**Role:** serialise frames over GMSL2 with link CRC/counter and publish ISO 23150-13/-20 logical interfaces through AUTOSAR AP R24-11 `ara::adi::sensoritf` non-platform services with a design-time capability vector. Traces `REQ-CAMF-IF-001`, `REQ-CAMF-IF-002`, `REQ-CAMF-FUN-003`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CameraDetections` | in | `CAMF-Det` | per frame | CADI/CFI/CDI entities |
| `ISPHealth` / `HeaterStatus` | in | `CAMF-ISP`, `CAMF-Heater` | 20 ms *(illustrative)* | ISO 23150-20 health fields |
| `GMSL2Frame` | out | `ZCU-FL` deserialiser | per frame | Link CRC, frame counter |
| `CameraDetectionsService` | out | `ECU-AD-RC` / `ECU-AD-SF` | per frame | `ara::com` non-platform service, capability vector |
| `SensorHealthInformationService` | out | `ECU-AD-DC` / `ECU-AD-RC` | 20 ms *(illustrative)* | `SensorHealthInformationInterface` |

Diagram D17 — `CAMF-GMSL` block architecture:

```mermaid
flowchart LR
  D["CameraDetections"] --> H["ISO 23150 header builder"]
  H["InterfaceID VersionID NumberOfValidServingSensors"] --> H
  I["ISPHealth and HeaterStatus"] --> S["SensorHealthInformationInterface"]
  H --> P["ara::com non-platform service publish"]
  S --> P
  P --> G["GMSL2 CRC and counter frame stream"]
  H --> Q["Explicit timeout and liveliness owner"]
```

Diagram D18 — `CAMF-GMSL` decision flowchart:

```mermaid
flowchart TD
  A["Publish cycle"] --> B{"Capability vector matches variant?"}
  B -->|"no"| X["Fail-safe: refuse optional signals and report U1A43"]
  B -->|"yes"| C{"Link CRC and counter OK?"}
  C -->|"no"| X
  C -->|"yes"| D{"Package timestamp newer than previous?"}
  D -->|"no"| X
  D -->|"yes"| E["Publish CFI CADI CDI and health services"]
  E --> F{"Consumer liveliness deadline supervised?"}
  F -->|"no"| G["Assign explicit timeout owner per REQ-AD-IF-006"]
  F -->|"yes"| H["Nominal ADI publication"]
```

Diagram D19 — `CAMF-GMSL` sequence:

```mermaid
sequenceDiagram
  participant DET as "CAMF-Det"
  participant PUB as "CAMF-GMSL"
  participant ZCU as "ZCU-FL deserialiser"
  participant RC as "ECU-AD-RC ADI consumer"
  participant DEM as "ECU-SY-DEM"
  DET->>PUB: "CameraDetections and package timestamp"
  PUB->>ZCU: "GMSL2 frame with CRC and counter"
  PUB->>RC: "CameraDetectionsService and SensorHealthInformationService"
  Note over ZCU,DEM: "Fault injection: 100 ms frame timeout"
  ZCU-->>PUB: "Link lock lost"
  PUB->>DEM: "Report U1A22 and set kMissing"
  PUB->>RC: "kMissing status and no detections"
```

### 6.5 SWC `CAMF-Heater` — Lens Icing and Heater Supervision

**Role:** estimate lens icing/contamination from defect-mask and image-blur trends, request heater power, and respect `ECU-EN-EFUSE` crank-dip load-shed while publishing `StatusSensorHeating`. Traces `REQ-CAMF-FUN-004`, `REQ-CAMF-ENV-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `DefectMask` / `AmbientTemp` | in | `CAMF-ISP`, zone sensor bus | 100 ms *(illustrative)* | Blur score, temperature |
| `EFuseState` | in | `ECU-EN-EFUSE` | event | Heater supply permission |
| `HeaterCmd` | out | `ZCU-FL` power switch | 100 ms *(illustrative)* | Duty cycle *(assumption)* |
| `StatusSensorHeating` | out | `CAMF-GMSL` | 20 ms *(illustrative)* | ISO 23150-20 heating status |

Diagram D20 — `CAMF-Heater` decision flowchart:

```mermaid
flowchart TD
  A["Assess blur and ambient temperature"] --> B{"Icing or contamination suspected?"}
  B -->|"no"| C["Heater off and publish status"]
  B -->|"yes"| D{"EFuse permits heater load?"}
  D -->|"no"| X["Fail-safe: inhibit heater and report reduced visibility"]
  D -->|"yes"| E["Command bounded heater duty and publish StatusSensorHeating"]
```

**Failure modes and DTC / UDS (all SWCs):**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| GMSL2 link / frame timeout | Link lock + 100 ms frame timeout *(illustrative)* | 3 frames *(illustrative)* | `U1A22` | `0x19` read, `kMissing`, quarantine source |
| Frame CRC or ISP CRC fault | Link CRC + ISP integrity check | 1–3 frames *(illustrative)* | `U1A41` | `0x19`, drop frame, degrade confidence |
| gPTP holdover expiry or timestamp inversion | 802.1AS state + monotonic check | 1 frame *(illustrative)* | `U1A42` | `0x19`, `0x22` DID sync offset, `kImplausible` |
| Capability vector mismatch | Design-time vector compare | immediate | `U1A43` | `0x19`, refuse optional signals |
| Calibration checksum mismatch | Signed hash compare at boot / `0x31` | immediate | `U1A44` | `0x31` rollback to previous valid set, fail-silent |
| Thermal defect / heater eFuse shed | Temperature monitor + eFuse status | 3 cycles *(illustrative)* | `U1A45` | `0x19`, `StatusSensorHeating`, `kThermalDefect` |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A22` and derived `U1A41`–`U1A45` *(assumption)* with status mask and snapshot | `REQ-CAMF-DIA-001` |
| Read / write DID | UDS `0x22` / `0x2E` | Exposure time, rolling-shutter readout time, gPTP offset, disturbance flags, calibration version *(assumption)*; writes require `0x27` or `0x29` | `REQ-CAMF-DIA-002`, `REQ-CAMF-SEC-003` |
| Routine control | UDS `0x31` | Intrinsics, lens shading, stereo extrinsics; signed payload, checksum, monotonic version; ADI does not support sensor-control interfaces | `REQ-CAMF-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image via DoIP ISO 13400; golden slot retained; rollback on hash mismatch | `REQ-CAMF-SEC-002`, `UC-CAMF-006` |
| Security access vs authentication | UDS `0x27` / `0x29` | `0x27` SecurityAccess uses seed/key; `0x29` Authentication uses PKI certificate / challenge-response per ISO 14229-1:2026 | `REQ-CAMF-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms *(standard values from D3 baseline)* | `REQ-CAMF-DIA-001` |

Diagram D21 — Calibration and signed A/B rollback sequence (traces `UC-CAMF-006`, `REQ-CAMF-SEC-002`, `REQ-CAMF-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant ISP as "CAMF-ISP"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>ISP: "0x27 SecurityAccess seed key or 0x29 Authentication"
  TST->>ISP: "0x31 signed intrinsics and stereo extrinsics"
  ISP->>HSM: "Verify signature checksum and version"
  alt "signature valid"
    HSM-->>ISP: "Verified"
    ISP->>NVM: "Commit calibration with monotonic version"
    ISP-->>TST: "0x31 positive response"
  else "signature invalid"
    ISP->>NVM: "Retain previous valid calibration"
    ISP->>DEM: "Report U1A44 and security event"
    ISP-->>TST: "0x31 negative response"
  end
  OTA->>ISP: "0x34 to 0x37 signed A/B image"
  ISP->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>ISP: "Activate new slot"
  else "hash invalid"
    HSM-->>ISP: "Roll back to golden slot and fail-silent"
    ISP->>DEM: "Report U1A44"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET and capture-skew measurement; the sum is bounded by the D3 front-perception budget of <=50 ms *(illustrative)* of the 100–150 ms *(illustrative)* FTTI.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| Trigger and exposure latch | `CAMF-Exposure` | 0–2 ms *(assumption)* | Suppress publication, `U1A42`, `kMissing` |
| GMSL2 transport + deserialiser | `CAMF-GMSL`, `ZCU-FL` | 1–3 ms *(assumption)* | Link CRC error, 100 ms timeout quarantine |
| ISP + rectification | `CAMF-ISP` | 4–8 ms *(assumption)* | Drop frame, `U1A41` |
| 2D detection + NMS + ISO 23150 encoding | `CAMF-Det`, `CAMF-GMSL` | 8–10 ms *(assumption)* | Shed QM classes, static cap truncate, confidence downgrade |
| ADI publication + health | `CAMF-GMSL` | 1–2 ms *(assumption)* | Liveliness/deadline expiry, `kImplausible` |
| **Total camera capture to ADI publication** | `ECU-AD-CAM-F` + `ZCU-FL` | **<=25 ms *(illustrative)* of the <=50 ms front-perception budget** | Preserves margin for fusion and independent supervisor |

---

## Reality Cross-Check

- **ISO 23150:2026 / AUTOSAR AP R24-11 `ara::adi::sensoritf`:** ISO 23150-13:2026 specifies camera feature (CFI), camera advanced-detection (CADI) and camera detection (CDI) logical interfaces built on the generic sensor-cluster feature interface of ISO 23150-1:2026, with interface version ID, `InterfaceID`, `NumberOfValidServingSensors`, sensor ID, `TimeStampDifference` and existence probability; electrical, mechanical and raw-data interfaces are explicitly excluded (`https://www.iso.org/standard/87965.html`, accessed 2026-12-26). AUTOSAR AP R24-11 maps these into `ara::adi::sensoritf` non-platform services exposed via `ara::com`; capability vectors are fixed at design time, `SWS_ADI_00005` requires consumers to process by package timestamp rather than arrival time, and sensor-control/calibration is explicitly unsupported by ADI (therefore UDS `0x31`).
- **gPTP timestamp skew and rolling shutter:** IEEE 802.1AS distributes a common clock but does not itself trigger synchronous exposure; a 1 us / 7-hop goal is often 10x–100x worse in automotive implementations, and published camera-radar sync experiments measured PTP clock gaps of 21.17–23.75 ms versus 2.18–4.12 ms with hardware FSYNC triggering (`https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf`, `https://events.infovaya.com/uploads/documents/pdfviewer/25/a6/214625-0469.pdf`, accessed 2026-12-26). The +/-500 ns over 7 hops at 100 Mb/s AUTOSAR figure is an **AVB target**, not a capture-skew guarantee; global-shutter exposure midpoint and rolling-shutter `t_row(v)` calibration replace the 01c <1 ms *(assumption)* as the binding budget.
- **Safety boundary:** ISO 26262:2018 covers E/E faults while ISO 21448:2022 (SOTIF) covers functional insufficiencies such as glare, low contrast, occlusion and lens contamination without an E/E fault; both arguments plus ISO 34505:2025 scenario evaluation are needed. A single ASIL-B label on the camera module does not make the fused front-object path ASIL-D; decomposition follows ISO 26262-9:2018 Clause 5 once OEM HARA is closed.
- **Production reality gap:** `ECU-AD-CAM-F` is a modular sensor-rim ECU instance (not one of 22 discrete metal boxes per vehicle); stereo/mono variant selection and the split of ISP versus front detection between camera module and `ZCU-FL` / `HPC-ADAS` are integration choices driven by bandwidth and supplier SEooC assumptions. Every ASIL, fps, cycle, latency, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration ledger in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ chains are ASIL-D **fail-silent without redundancy**; `ECU-AD-CAM-F` is a sensor-rim producer whose loss sets health/degradation flags and restricts ODD rather than sustaining control. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a **forward-looking L3/L4** system-level property requiring diverse redundant sensing and OEM homologation (G2), not a camera-node property.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

---

## References

1. ISO 23150-13:2026 — Road vehicles — Logical interface between sensors and data fusion unit for automated driving functions — Part 13: Camera specific interfaces (CFI, CADI, CDI; raw/electrical/mechanical excluded): https://www.iso.org/standard/87965.html · https://cdn.standards.iteh.ai/samples/iso/iso-23150-13-2026/02aae430b1f44fa8b3c91664cc231ba7/iso-23150-13-2026.pdf — accessed 2026-12-26.
2. ISO 23150-1:2026 (general principles), ISO 23150-2:2026 (object level), ISO 23150-20:2026 (sensor performance, health and calibration): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
3. AUTOSAR AP R24-11 — Specification of Sensor Interfaces (`ara::adi::sensoritf`, `CameraDetectionsService`, `SensorHealthInformationInterface`, capability vector, `SWS_ADI_00005`): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
4. AUTOSAR FO R24-11 — E2E Protocol Specification (detection only, periodic/mixed-periodic restriction) and TSN features (802.1AS AVB +/-500 ns target): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
5. IEEE SA — Deploying gPTP in Production Autonomous Vehicles (802.1AS 1 us / 7-hop goal versus real automotive end-station error): https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf — accessed 2026-12-26.
6. Hardware-Triggered Synchronization Method for Robust Camera-Radar Fusion (FSYNC versus PTP and software timestamp gaps): https://events.infovaya.com/uploads/documents/pdfviewer/25/a6/214625-0469.pdf — accessed 2026-12-26.
7. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation), ISO 26262-9:2018 (decomposition and dependent failures): https://www.iso.org/standard/77490.html · https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
8. UNECE UN R152 Supplement 6 to the 02 series (AEBS M1/N1 scenario scope) and UN R157 Rev.1 (ALKS/MRM): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf · https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04): https://www.iso.org/standard/70918.html · https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).

