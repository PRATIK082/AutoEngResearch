# ECU-AD-PA Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-PA-<TYPE>-NNN` and trace back to canonical `ECU-AD-PA` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-FUN-001` | `ECU-AD-PA` shall detect parking slots from USS obstacle maps and surround-view camera features and publish slot geometry with validity and confidence. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-PA-001`, `ITP-PA-003` | `ECU-AD-PA`, `REQ-AD-FUN-006`; `UC-PA-001`, `UC-PA-003` |
| `REQ-PA-FUN-002` | `ECU-AD-PA` shall generate a low-speed trajectory bounded by curvature, speed and swept-path limits from pose, slot geometry and nearby obstacles. **Implements**: `SWE1-PA-001` | ASIL-B *(illustrative)* / P1 | `UTP-PA-002`, `ITP-PA-004` | `ECU-AD-PA`, `REQ-AD-FUN-006`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-FUN-003` | `ECU-AD-PA` shall continuously monitor the dynamic safety corridor and command an immediate stop when a close-range obstacle or VRU violates the corridor, when USS echo is anomalous, or when authorisation is withdrawn; the emergency-stop path is ASIL-D *(illustrative)* decomposed with `SAFETY-ISLAND`. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-006`, `ITP-PA-005` | `ECU-AD-PA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-FUN-004` | `ECU-AD-PA` shall publish active slot, trajectory status, corridor-clearance bits, stop reason and sensor degradation mask to `ECU-AD-DC`, `ECU-AD-BSM`, `HPC-COCKPIT` HMI and `ECU-SY-EDR`. | ASIL-B/D *(illustrative)* / P2 | `ITP-PA-006` | `ECU-AD-PA`, `REQ-AD-DIA-004`; `UC-PA-003`, `UC-PA-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-PRF-001` | USS obstacle map ingress shall run at 20–50 ms cycle with 150 ms timeout and 2-cycle echo debounce *(illustrative)*; trajectory and corridor evaluation shall complete within a 20 ms cycle *(illustrative)*. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-004` (HIL timestamp trace) | `ECU-AD-PA`, `REQ-AD-PRF-004`, `REQ-AD-PRF-005`; `UC-PA-001` |
| `REQ-PA-PRF-002` | Corridor violation to emergency-stop brake request shall complete within 100 ms *(assumption)* inside the D3 100–150 ms FTTI budget *(illustrative)*, with ASIL-D supervisor sub-chain <20 ms *(illustrative)*; CAN FD request TX 10 ms, 30 ms timeout, 3-cycle debounce *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-005`, `STP-PA-007` | `ECU-AD-PA`, `REQ-AD-PRF-001`, `REQ-AD-PRF-004`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-PRF-003` | gPTP capture-timestamp alignment across USS and camera modalities shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; LIN checksum / E2E Profile 1 fault debounce 2 cycles *(illustrative)* and E2E Profile 5 CAN FD debounce 3 cycles *(illustrative)*. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-007`, `STP-PA-008` | `ECU-AD-PA`, `REQ-AD-PRF-003`; `UC-PA-001` |
| `REQ-PA-PRF-004` | The ASIL-B/D `ECU-AD-PA` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so emergency-stop checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-PA-008` (load and DVFS stress) | `ECU-AD-PA`, `REQ-AD-PRF-007`; `UC-PA-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-SAF-001` | `ECU-AD-PA` implements Safety Goal `SG-AD-001` allocation for parking (no unintended low-speed motion or failure to stop on close-range obstacle): ASIL-B/D *(illustrative)* decomposed between `HPC-ADAS` trajectory/corridor and independent `SAFETY-ISLAND` stop gate per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative tuple pending OEM HARA)*. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-001`, `STP-PA-009`, fault injection | `ECU-AD-PA`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-SAF-002` | Technical Safety Requirement `TSR-PA-001`: detection of USS echo anomaly, LIN/E2E CRC or counter faults, timestamp discontinuities, corridor violation, authorisation loss and supervisor disagreement shall drive the safe state (immediate stop, `PA_EMERGENCY_STOP`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-010`, `ITP-PA-009` | `ECU-AD-PA`, `REQ-AD-SAF-005`; `UC-PA-001` |
| `REQ-PA-SAF-003` | Freedom from interference shall be demonstrated between ASIL-B/D `ECU-AD-PA` partitions and QM surround-view rendering / NPU / DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-PA-011`, `ITP-PA-010` | `ECU-AD-PA`, `REQ-AD-SAF-004`; `UC-PA-002` |
| `REQ-PA-SAF-004` | SOTIF measures per ISO 21448:2022 shall address low-speed VRU cross-traffic, USS crosstalk, tow-ball/curb false echoes, camera glare, occluded children and blind-zone echoes by cross-modality plausibility, swept-path corridor margins, ODD restriction and degradation flags when no E/E fault is present; UN R151 Amd.1 BSIS and UN R152 AEBS envelopes inform adjacent VRU geometry but are not parking type-approval anchors. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-002`, `ATP-PA-003` (scenario catalogue) | `ECU-AD-PA`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-PA-001`, `UC-PA-002`, `UC-PA-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-SEC-001` | USS obstacle map, surround-view feed, operator authorisation and low-speed motion requests shall be protected by MACsec on the TSN backbone, SecOC/AUTOSAR E2E on CAN FD and LIN checksum/E2E Profile 1 on USS segments; Identity and Access Management shall authorise `ara::com` subscriptions and remote-parking commands. | CAL 3 *(assumption)* / P1 | `ITP-PA-011`, `STP-PA-012` | `ECU-AD-PA`, `REQ-AD-SEC-001`; `UC-PA-002` |
| `REQ-PA-SEC-002` | Secure boot with signed images, signed USS/camera extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-PA`; a signature failure shall select the golden A/B slot, inhibit parking motion and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-PA-012` | `ECU-AD-PA`, `REQ-AD-SEC-002`; `UC-PA-005` |
| `REQ-PA-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-PA-013` | `ECU-AD-PA`, `REQ-AD-SEC-004`; `UC-PA-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-DIA-001` | `ECU-AD-PA` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-PA-014` | `ECU-AD-PA`, `REQ-AD-DIA-001`; `UC-PA-005` |
| `REQ-PA-DIA-002` | USS echo anomaly, LIN/E2E CRC or counter faults, camera frame timeout, corridor violation, trajectory timeout, authorisation loss and calibration checksum faults shall set `U1A14` (PA emergency stop, canonical D3 derivation) and sub-fault DTCs `U1A70`–`U1A76` *(assumption; OEM allocation pending)*, and set the matching PA degradation bit in `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-013`, `ITP-PA-015` | `ECU-AD-PA`, `REQ-AD-DIA-002`; `UC-PA-001`, `UC-PA-002` |
| `REQ-PA-DIA-003` | Calibration routines (`0x31` RID for USS transducer offsets, surround-view extrinsics, swept-path safety margin and stop distance) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-PA-016` | `ECU-AD-PA`, `REQ-AD-DIA-003`; `UC-PA-005` |
| `REQ-PA-DIA-004` | `ECU-AD-PA` shall expose DID values for stop reason, active slot ID, corridor-clearance bitmask, last USS obstacle snapshot, authorisation state and last trajectory digest *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-PA-014` | `ECU-AD-PA`, `REQ-AD-DIA-004`; `UC-PA-002` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate USS + rear-camera park-in/park-out with driver authorisation and standard swept-path margin *(illustrative)*. | QM–ASIL-D *(illustrative)* / P1 | `ATP-PA-004` | `ECU-AD-PA`, `REQ-AD-CFG-001`; `UC-PA-001` |
| `REQ-PA-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable remote parking with surround-view, close-range VRU corridor hold and enhanced USS crosstalk filtering *(assumption)*. | ASIL-B/D *(illustrative)* / P1 | `ATP-PA-005` | `ECU-AD-PA`, `REQ-AD-CFG-002`; `UC-PA-002` |
| `REQ-PA-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select wider vehicle swept-path corridor and larger stopping margin *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent parking activation. | ASIL-D *(illustrative)* / P1 | `ATP-PA-006`, `ITP-PA-017` | `ECU-AD-PA`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-PA-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-IF-001` | USS and camera ingress shall follow ISO 23150-1/-2/-13/-14/-20:2026 logical semantics (object level, camera and ultrasonic specific levels, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-018` (schema conformance) | `ECU-AD-PA`, `REQ-AD-IF-001`; `UC-PA-001` |
| `REQ-PA-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B/D *(illustrative)* / P1 | `ITP-PA-019` | `ECU-AD-PA`, `REQ-AD-IF-002`; `UC-PA-002` |
| `REQ-PA-IF-003` | USS LIN segments shall use LIN checksum / AUTOSAR E2E Profile 1 *(assumption)*; safety-related periodic CAN FD low-speed requests and `WorldModel` streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-PA-SAFETYCORRIDOR` and `SWC-AD-PA-STOPGATE` shall implement the consumer reaction. | ASIL-D *(illustrative)* / P1 | `ITP-PA-020` (E2E fault injection) | `ECU-AD-PA`, `REQ-AD-IF-003`; `UC-PA-001` |
| `REQ-PA-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-PA` shall publish `PaStatus` DDS and E2E/SecOC-protected CAN FD requests to `SAFETY-ISLAND` → `ECU-CH-EPS` / `ECU-CH-BBW`, and consume `BsmStatus` from `ECU-AD-BSM`. | ASIL-B/D *(illustrative)* / P1 | `STP-PA-015`, `ITP-PA-021` | `ECU-AD-PA`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-PA-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-PA-ENV-001` | Host hardware and USS/camera front-ends shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for bumper and exterior camera mounting locations. | QM–ASIL-D / P1 | `STP-PA-016` (environmental qualification) | `ECU-AD-PA`, `REQ-AD-ENV-001`; `UC-PA-005` |
| `REQ-PA-ENV-002` | Rear/surround camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` stop branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-017` (crank-dip test) | `ECU-AD-PA`, `REQ-AD-ENV-002`; `UC-PA-005` |
| `REQ-PA-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM surround-view rendering and non-safety logging; ASIL-B/D slot, trajectory, corridor and stop runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-PA-018` (thermal chamber + DVFS stress) | `ECU-AD-PA`, `REQ-AD-ENV-003`; `UC-PA-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
