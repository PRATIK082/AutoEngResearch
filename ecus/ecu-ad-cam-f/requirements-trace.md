# ECU-AD-CAM-F Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-f.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-f.md).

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
