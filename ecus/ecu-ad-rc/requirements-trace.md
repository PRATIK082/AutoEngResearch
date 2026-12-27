# ECU-AD-RC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-rc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-rc.md).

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
