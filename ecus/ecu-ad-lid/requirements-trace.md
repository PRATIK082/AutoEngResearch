# ECU-AD-LID Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-LID-<TYPE>-NNN` and trace back to canonical `ECU-AD-LID` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-FUN-001` | `ECU-AD-LID` shall drive laser/APD or SPAD firing within eye-safety interlocks and monitor laser current, APD bias, motor/scan health and optical window temperature. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-LID-001`, `ITP-LID-003` | `ECU-AD-LID`, `REQ-AD-FUN-001`; `UC-LID-001`, `UC-LID-005` |
| `REQ-LID-FUN-002` | `ECU-AD-LID` shall convert return pulses into calibrated range/intensity points with a bounded TDC pipeline and reject saturated, out-of-range and invalid returns. **Implements**: `SWE1-LID-001` | ASIL-B *(illustrative)* / P1 | `UTP-LID-002`, `ITP-LID-004` | `ECU-AD-LID`, `REQ-AD-FUN-001`; `UC-LID-002` |
| `REQ-LID-FUN-003` | `ECU-AD-LID` shall attach 802.1AS hardware capture timestamps to every scan slice, packetise point clouds into ISO 23150 logical interfaces with sensor performance and health/calibration signals, and veto partial or truncated scans before publication. | ASIL-B *(illustrative)* / P1 | `STP-LID-004`, `ITP-LID-005` | `ECU-AD-LID`, `REQ-AD-FUN-001`, `REQ-AD-DIA-002`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-FUN-004` | `ECU-AD-LID` shall publish sensor health, calibration validity, thermal/aerosol degradation flags and partial-scan status to `ECU-AD-DC` and `ECU-AD-SF`. | ASIL-B *(illustrative)* / P2 | `ITP-LID-006` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-004`, `UC-LID-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-PRF-001` | LiDAR point-cloud input shall run at 10–20 Hz *(illustrative)* with 150 ms timeout *(illustrative)* and partial-scan veto; a deadline miss exceeding 150 ms shall quarantine the source and set `DEGRADED_PERCEPTION`. | ASIL-B *(illustrative)* / P1 | `STP-LID-005` (HIL timestamp trace) | `ECU-AD-LID`, `REQ-AD-PRF-006`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-PRF-002` | gPTP capture-timestamp alignment across sensor modalities shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; the AVB +/-500 ns over 7 hops at 100 Mb/s figure cited by AUTOSAR is a network synchronisation target, **not** a guaranteed scan-skew or automotive capture-skew bound (`G10`). | ASIL-B *(illustrative)* / P1 | `STP-LID-006` | `ECU-AD-LID`, `REQ-AD-PRF-003`, `REQ-AD-IF-005`; `UC-LID-001` |
| `REQ-LID-PRF-003` | Point-cloud packetisation and CRC-32 over 1000BASE-T1 shall complete within 10 ms of scan slice closure *(illustrative)*; DDS QoS deadline/liveliness shall detect publication overrun and trigger partial-scan veto. | ASIL-B *(illustrative)* / P1 | `ITP-LID-007` | `ECU-AD-LID`, `REQ-AD-PRF-002`; `UC-LID-001` |
| `REQ-LID-PRF-004` | The ASIL-B `ECU-AD-LID` vECU partition shall reserve worst-case FPGA/CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so timestamp and veto checks remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-LID-008` (load and DVFS stress) | `ECU-AD-LID`, `REQ-AD-PRF-007`; `UC-LID-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-SAF-001` | `ECU-AD-LID` implements ASIL-B *(illustrative)* point-cloud integrity and timeliness safety requirements allocated from `SG-AD-001` context, with partial-scan veto and health reporting to `ECU-AD-SF` / `ECU-AD-DC`; decomposition and ASIL determination remain pending OEM HARA. | ASIL-B *(illustrative)* / P1 | `ATP-LID-001`, `STP-LID-007`, fault injection | `ECU-AD-LID`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-SAF-002` | Technical Safety Requirement `TSR-LID-001`: detection of CRC-32/E2E faults, timestamp discontinuities, partial or frozen scans, laser/APD faults, calibration checksum mismatch and thermal exceedance shall drive the safe state (partial-scan veto, fail-silent publication, `LID_DEGRADED`, DTC report) within the 150 ms timeout *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-LID-008`, `ITP-LID-009` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-004` |
| `REQ-LID-SAF-003` | Freedom from interference shall be demonstrated between ASIL-B `ECU-AD-LID` partitions and QM point-cloud rendering / NPU / DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-B *(illustrative)* / P1 | `STP-LID-009`, `ITP-LID-010` | `ECU-AD-LID`, `REQ-AD-SAF-004`; `UC-LID-001` |
| `REQ-LID-SAF-004` | SOTIF measures per ISO 21448:2022 shall address rain/fog/snow aerosol backscatter, black low-reflectivity targets, direct sunlight, cover-glass soiling/icing and partial occlusion by issuing performance/degradation flags and ODD restrictions to `ECU-AD-DC` / `ECU-AD-SF` when no E/E fault is present; UN R157 / R152 / R151 envelopes are consumer context only. | ASIL-B *(illustrative)* / P1 | `ATP-LID-002`, `ATP-LID-003` (scenario catalogue) | `ECU-AD-LID`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-LID-001`, `UC-LID-002`, `UC-LID-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-SEC-001` | Point-cloud streams and health/performance services shall be protected by MACsec on the TSN backbone, CRC-32 payload integrity and DDS QoS liveliness; Communication Management Identity and Access Management shall authorise every `ara::adi::sensoritf` subscription. | CAL 3 *(assumption)* / P1 | `ITP-LID-011`, `STP-LID-010` | `ECU-AD-LID`, `REQ-AD-SEC-001`; `UC-LID-001` |
| `REQ-LID-SEC-002` | Secure boot with signed FPGA bitstream, signed images, signed intrinsic/extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-LID`; a signature failure shall select the golden A/B slot, veto point-cloud publication and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-LID-012` | `ECU-AD-LID`, `REQ-AD-SEC-002`; `UC-LID-005` |
| `REQ-LID-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-LID-013` | `ECU-AD-LID`, `REQ-AD-SEC-004`; `UC-LID-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-DIA-001` | `ECU-AD-LID` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-B / P1 | `ITP-LID-014` | `ECU-AD-LID`, `REQ-AD-DIA-001`; `UC-LID-005` |
| `REQ-LID-DIA-002` | Partial scan, 150 ms timeout, CRC-32/payload fault, timestamp jump, laser/APD fault, thermal exceedance, cover-glass soiling and calibration checksum faults shall set `U1A16` (LiDAR degraded, canonical D3 derivation) and sub-fault DTCs `U1A80`–`U1A86` *(assumption; OEM allocation pending)*, and set the matching LiDAR degradation bit in `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-LID-011`, `ITP-LID-015` | `ECU-AD-LID`, `REQ-AD-DIA-002`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-DIA-003` | Calibration routines (`0x31` RID for TDC range offset, intensity correction, sensor intrinsics and vehicle extrinsics) shall verify signed payload and checksum before NvM/FPGA commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-LID-016` | `ECU-AD-LID`, `REQ-AD-DIA-003`; `UC-LID-005` |
| `REQ-LID-DIA-004` | `ECU-AD-LID` shall expose DID values for scan completeness, last gPTP sync error, laser/APD health, window temperature/soiling estimate, calibration hash and last pre-event point-cloud digest *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-LID-012` | `ECU-AD-LID`, `REQ-AD-DIA-004`; `UC-LID-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall not require LiDAR hardware; the vECU capability vector reports absent and consumers remain radar/camera-based. | QM / P2 | `ATP-LID-004` | `ECU-AD-LID`, `REQ-AD-CFG-001`; `UC-LID-001` |
| `REQ-LID-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable roof LiDAR at 10–20 Hz with full 360-degree sector health and L3 ODD diversity contribution *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-LID-005` | `ECU-AD-LID`, `REQ-AD-CFG-002`; `UC-LID-001` |
| `REQ-LID-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select front-sector point-cloud parameters and reduced point rate *(assumption)*; an unknown or tampered signed variant manifest or FPGA bitstream shall fail-silent LiDAR activation. | ASIL-B *(illustrative)* / P1 | `ATP-LID-006`, `ITP-LID-017` | `ECU-AD-LID`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-LID-002` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-IF-001` | Point-cloud and feature ingress/egress shall follow ISO 23150-1/-2/-12/-20:2026 logical semantics (object level, lidar-specific level, sensor performance and health/calibration/performance interfaces); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B *(illustrative)* / P1 | `ITP-LID-018` (schema conformance) | `ECU-AD-LID`, `REQ-AD-IF-001`; `UC-LID-001` |
| `REQ-LID-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, s, rad, intensity normalized) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B *(illustrative)* / P1 | `ITP-LID-019` | `ECU-AD-LID`, `REQ-AD-IF-002`; `UC-LID-002` |
| `REQ-LID-IF-003` | Point-cloud payloads over 1000BASE-T1 shall use CRC-32 with DDS QoS deadline/liveliness, and periodic health/performance streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-LID-PACKETISE` shall implement the consumer reaction and partial-scan veto. | ASIL-B *(illustrative)* / P1 | `ITP-LID-020` (E2E/CRC fault injection) | `ECU-AD-LID`, `REQ-AD-IF-003`; `UC-LID-001`, `UC-LID-004` |
| `REQ-LID-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec on the 1000BASE-T1 backbone; `ECU-AD-LID` shall publish `PointCloud` DDS and `SensorHealthInformationInterface` to `ECU-AD-SF`, `ECU-AD-RC` and `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `STP-LID-013`, `ITP-LID-021` | `ECU-AD-LID`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-LID-001`, `UC-LID-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LID-ENV-001` | Sensor head and host hardware shall meet UN R10 electromagnetic compatibility, IEC 60825-1 laser product safety *(assumption: Class 1)* and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for roof/front exterior mounting locations. | QM–ASIL-B / P1 | `STP-LID-014` (environmental and laser safety qualification) | `ECU-AD-LID`, `REQ-AD-ENV-001`; `UC-LID-005` |
| `REQ-LID-ENV-002` | Optical window heater and defroster shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `HPC-ADAS` core and `SAFETY-ISLAND` branch remain supplied with hold-up storage *(assumption: 10 s)*; heater fault shall set a soiling/icing degradation flag rather than publish corrupt points. | ASIL-B *(illustrative)* / P1 | `STP-LID-015` (crank-dip test) | `ECU-AD-LID`, `REQ-AD-ENV-002`; `UC-LID-005` |
| `REQ-LID-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM point-cloud visualisation and non-safety logging; ASIL-B laser-interlock, TDC, timestamp and partial-scan-veto runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-LID-016` (thermal chamber + DVFS stress) | `ECU-AD-LID`, `REQ-AD-ENV-003`; `UC-LID-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
