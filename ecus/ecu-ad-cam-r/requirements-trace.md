# ECU-AD-CAM-R Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-cam-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-r.md).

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
