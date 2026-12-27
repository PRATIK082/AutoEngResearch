# ECU-AD-LKA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lka.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-LKA-<TYPE>-NNN` and trace back to canonical `ECU-AD-LKA` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-FUN-001` | `ECU-AD-LKA` shall compute a bounded lane-centring path from ISO 23150 road/lane-boundary features and `WorldModel` ego pose, including curvature, confidence and boundary type. **Status**: Approved | ASIL-D *(illustrative)* / P1 | `UTP-LKA-001`, `ITP-LKA-003` | `ECU-AD-LKA`, `REQ-AD-FUN-004`; `UC-LKA-001` |
| `REQ-LKA-FUN-002` | `ECU-AD-LKA` shall convert the lane path into a bounded steering torque or angle request limited by vehicle speed, lateral acceleration and actuator envelope. **Implements**: `SWE1-LKA-001` | ASIL-D *(illustrative)* / P1 | `UTP-LKA-002`, `ITP-LKA-004` | `ECU-AD-LKA`, `REQ-AD-FUN-004`; `UC-LKA-001`, `UC-LKA-003` |
| `REQ-LKA-FUN-003` | `ECU-AD-LKA` shall suppress its request immediately on driver override from `ECU-BD-COL`, on LKA deactivation by `ECU-AD-DC`, or on EPS rejection, and shall never command steering without independent supervisor agreement. | ASIL-D *(illustrative)* / P1 | `STP-LKA-006`, `ITP-LKA-005` | `ECU-AD-LKA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; `UC-LKA-002` |
| `REQ-LKA-FUN-004` | `ECU-AD-LKA` shall publish lane confidence, active/suppressed state, request digest and degradation flags to `ECU-AD-DC`, `ECU-AD-CA` and `ECU-SY-EDR` for mode arbitration and event recording. | ASIL-B/D *(illustrative)* / P2 | `ITP-LKA-006` | `ECU-AD-LKA`, `REQ-AD-DIA-004`; `UC-LKA-004`, `UC-LKA-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-PRF-001` | Lane-path update and request computation shall complete within a 20 ms cycle *(illustrative)*; a deadline miss exceeding 50 ms *(illustrative)* shall cancel the request and set `DEGRADED_PERCEPTION`. | ASIL-D *(illustrative)* / P1 | `STP-LKA-004` (HIL timestamp trace) | `ECU-AD-LKA`, `REQ-AD-PRF-002`, `REQ-AD-PRF-004`; `UC-LKA-001` |
| `REQ-LKA-PRF-002` | Motion-request CAN FD frames shall transmit at 10 ms with 30 ms reception timeout and 3-cycle debounce *(illustrative)*; gPTP capture-timestamp alignment shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-007`, `STP-LKA-005` | `ECU-AD-LKA`, `REQ-AD-PRF-003`, `REQ-AD-PRF-004`; `UC-LKA-001`, `UC-LKA-003` |
| `REQ-LKA-PRF-003` | Driver-override suppression shall take effect on the next 10 ms request cycle *(illustrative)* and in any case within the 100–150 ms end-to-end FTTI budget *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-007` (override fault injection) | `ECU-AD-LKA`, `REQ-AD-PRF-001`; `UC-LKA-002` |
| `REQ-LKA-PRF-004` | The ASIL-D `ECU-AD-LKA` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so safety checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-008` (load and DVFS stress) | `ECU-AD-LKA`, `REQ-AD-PRF-007`; `UC-LKA-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-SAF-001` | `ECU-AD-LKA` implements the allocation of Safety Goal `SG-AD-001` (no unintended steering request from a perception or software fault): ASIL-D *(illustrative)* request integrity decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative decomposition pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-001`, `STP-LKA-008`, fault injection | `ECU-AD-LKA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-LKA-001`, `UC-LKA-004` |
| `REQ-LKA-SAF-002` | Technical Safety Requirement `TSR-LKA-001`: detection of E2E CRC/counter faults, timestamp discontinuities, lane-confidence collapse, driver-override stuck/frozen state, request envelope violation and supervisor disagreement shall within the FTTI budget drive the safe state (fail-silent request cancellation, `LKA_SUPPRESSED`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-009`, `ITP-LKA-009` | `ECU-AD-LKA`, `REQ-AD-SAF-005`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `ECU-AD-LKA` partition and QM NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-LKA-010`, `ITP-LKA-010` | `ECU-AD-LKA`, `REQ-AD-SAF-004`; `UC-LKA-004` |
| `REQ-LKA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address faded or obscured lane paint, glare, snow/ice coverage, construction-zone temporary markings and cut-in occlusion by lane-confidence gating, map-supported boundary hold and ODD restriction when no E/E fault is present. | ASIL-B/D *(illustrative)* / P1 | `ATP-LKA-002` (scenario catalogue) | `ECU-AD-LKA`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-LKA-001`, `UC-LKA-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-SEC-001` | `WorldModel`, `MapAttributes`, driver-override and request-release messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 3 *(assumption)* / P1 | `ITP-LKA-011`, `STP-LKA-011` | `ECU-AD-LKA`, `REQ-AD-SEC-001`; `UC-LKA-001` |
| `REQ-LKA-SEC-002` | Secure boot with signed images, signed lane-calibration payloads and model-hash verification shall gate activation of `ECU-AD-LKA`; a signature failure shall select the golden A/B slot, cancel steering requests and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-LKA-012` | `ECU-AD-LKA`, `REQ-AD-SEC-002`; `UC-LKA-005` |
| `REQ-LKA-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-LKA-013` | `ECU-AD-LKA`, `REQ-AD-SEC-004`; `UC-LKA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-DIA-001` | `ECU-AD-LKA` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-LKA-014` | `ECU-AD-LKA`, `REQ-AD-DIA-001`; `UC-LKA-005` |
| `REQ-LKA-DIA-002` | Lane-confidence loss, E2E counter/timeout, override-stuck, request-envelope rejection, supervisor mismatch and calibration checksum faults shall set `U1A11` (LKA suppressed, canonical D3 derivation) and sub-fault DTCs `U1A50`–`U1A54` *(assumption; OEM allocation pending)*, and set the matching LKA degradation bit in the `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-LKA-012`, `ITP-LKA-015` | `ECU-AD-LKA`, `REQ-AD-DIA-002`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-DIA-003` | Calibration routines (`0x31` RID for lateral-acceleration envelope, torque limits, lane-confidence hysteresis and camera-to-vehicle extrinsic alignment) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-LKA-016` | `ECU-AD-LKA`, `REQ-AD-DIA-003`; `UC-LKA-005` |
| `REQ-LKA-DIA-004` | `ECU-AD-LKA` shall expose DID values for active suppression reason, last lane confidence, request digest, override state and last pre-event lane path *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-LKA-013` | `ECU-AD-LKA`, `REQ-AD-DIA-004`; `UC-LKA-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate L2 lane-keeping assist with torque-limited request and driver-override supervision *(illustrative envelope)*; L3 ODD interlock is not required. | QM–ASIL-D *(illustrative)* / P1 | `ATP-LKA-003` | `ECU-AD-LKA`, `REQ-AD-CFG-001`; `UC-LKA-001` |
| `REQ-LKA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable map-supported lane-boundary hold, wider speed range and L3 ODD interlock with `ECU-AD-ADS` / `ECU-AD-DC` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-004` | `ECU-AD-LKA`, `REQ-AD-CFG-002`; `UC-LKA-004` |
| `REQ-LKA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the wider vehicle corridor and reduced maximum lateral acceleration profile *(illustrative)*; an unknown or tampered signed variant manifest shall fail-silent LKA activation. | ASIL-D *(illustrative)* / P1 | `ATP-LKA-005`, `ITP-LKA-017` | `ECU-AD-LKA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-LKA-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-IF-001` | Lane and road-boundary ingress shall follow ISO 23150-1/-2/-12/-13/-20:2026 logical semantics (moving/road/static objects, camera detection level, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-018` (schema conformance) | `ECU-AD-LKA`, `REQ-AD-IF-001`; `UC-LKA-001` |
| `REQ-LKA-IF-002` | Consumers shall process sensor and `WorldModel` data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad, Nm) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-019` | `ECU-AD-LKA`, `REQ-AD-IF-002`; `UC-LKA-003` |
| `REQ-LKA-IF-003` | Safety-related periodic `WorldModel`, driver-override and EPS motion-request streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E provides detection only, so `SWC-AD-LKA-OVERRIDEGATE` and `SWC-AD-LKA-REQTX` shall implement the consumer reaction. | ASIL-D *(illustrative)* / P1 | `ITP-LKA-020` (E2E fault injection) | `ECU-AD-LKA`, `REQ-AD-IF-003`; `UC-LKA-001`, `UC-LKA-002` |
| `REQ-LKA-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-LKA` shall publish `LkaStatus` DDS and an E2E/SecOC-protected CAN FD EPS request through `SAFETY-ISLAND`, and consume `DriverOverride` CAN FD from `ECU-BD-COL`. | ASIL-D *(illustrative)* / P1 | `STP-LKA-014`, `ITP-LKA-021` | `ECU-AD-LKA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-LKA-001`, `UC-LKA-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-LKA-ENV-001` | Host hardware and sensor front-ends shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for cabin-HPC and exterior camera mounting locations. | QM–ASIL-D / P1 | `STP-LKA-015` (environmental qualification) | `ECU-AD-LKA`, `REQ-AD-ENV-001`; `UC-LKA-005` |
| `REQ-LKA-ENV-002` | Camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-016` (crank-dip test) | `ECU-AD-LKA`, `REQ-AD-ENV-002`; `UC-LKA-005` |
| `REQ-LKA-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM vision inference and non-safety logging; the ASIL-D lane-path, override, torque-limit and request runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-LKA-017` (thermal chamber + DVFS stress) | `ECU-AD-LKA`, `REQ-AD-ENV-003`; `UC-LKA-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
