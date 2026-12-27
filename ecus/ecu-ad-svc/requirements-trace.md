# ECU-AD-SVC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-svc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-svc.md).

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
