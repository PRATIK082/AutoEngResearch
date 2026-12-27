# ECU-AD-BSM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-bsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-BSM-<TYPE>-NNN` and trace back to canonical `ECU-AD-BSM` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-FUN-001` | `ECU-AD-BSM` shall evaluate right/left blind-spot and rear cross-traffic zone occupancy from ISO 23150 corner-radar objects and rear-camera detections, transformed to vehicle coordinates using signed extrinsics. **Status**: Approved | ASIL-B *(illustrative)* / P1 | `UTP-BSM-001`, `ITP-BSM-003` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-001`, `UC-BSM-003` |
| `REQ-BSM-FUN-002` | `ECU-AD-BSM` shall apply UN R151 Amendment 1 BSIS detection envelope criteria (bicycle 5–20 km/h, lateral separation 0.9–4.25 m, impact position 0–6 m from front-right corner, with no information signal required beyond 30 m rear / 7 m front) as minimum acceptance criteria for right-side warning calibration, plus close-proximity front-wheel-zone criteria where equipped. **Implements**: `SWE1-BSM-001` | ASIL-B *(illustrative)* / P1 | `ATP-BSM-001`, `STP-BSM-004` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-001` |
| `REQ-BSM-FUN-003` | `ECU-AD-BSM` shall debounce genuine moving-object occupancies and suppress warnings for stationary roadside objects (traffic signs, parked cars, cones) per UN R151 paras 6.5.8 and 6.7; it shall issue warnings only via visual/tactile HMI and shall have no brake or steering actuation interface. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-002`, `UTP-BSM-002` | `ECU-AD-BSM`, `REQ-AD-FUN-005`; `UC-BSM-002` |
| `REQ-BSM-FUN-004` | `ECU-AD-BSM` shall publish warning state, left/right occupancy bits, sensor degradation mask and suppression reason to `HPC-COCKPIT` HMI and `ECU-AD-DC`. | QM–ASIL-B *(illustrative)* / P2 | `ITP-BSM-006` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-003`, `UC-BSM-004` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-PRF-001` | Corner-radar object cycle shall be 20 ms TX with 60 ms timeout and 3-cycle debounce *(illustrative)*; rear camera 30–60 fps with 100 ms frame timeout and 3-frame debounce *(illustrative)*; zone occupancy evaluation shall complete within a 20 ms cycle *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-005` (HIL timestamp trace) | `ECU-AD-BSM`, `REQ-AD-PRF-004`, `REQ-AD-PRF-005`; `UC-BSM-001` |
| `REQ-BSM-PRF-002` | Warning issuance latency from object capture to HMI telltale shall be <=150 ms *(assumption)*; for vehicle speeds <=5 km/h the 1.4 s advance-warning criterion from UN R151 Amd.1 para 6.5.10 *(sourced)* shall be met by the warning timing calibration. | ASIL-B *(illustrative)* / P1 | `STP-BSM-006`, `ATP-BSM-001` | `ECU-AD-BSM`, `REQ-AD-PRF-004`; `UC-BSM-001` |
| `REQ-BSM-PRF-003` | gPTP capture-timestamp alignment across corner radars and rear camera shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes; E2E Profile 5 counter/timeout faults shall quarantine the affected source after 3 cycles *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-007`, `ITP-BSM-007` | `ECU-AD-BSM`, `REQ-AD-PRF-003`; `UC-BSM-001`, `UC-BSM-003` |
| `REQ-BSM-PRF-004` | The ASIL-B `ECU-AD-BSM` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so warnings remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-008` (load and DVFS stress) | `ECU-AD-BSM`, `REQ-AD-PRF-007`; `UC-BSM-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-SAF-001` | `ECU-AD-BSM` implements ASIL-B *(illustrative)* warning integrity: no hazardous omission of an in-corridor bicycle and no hazardous false warning that provokes an unsafe steering manoeuvre; ASIL determined by OEM HARA pending confirmation. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-003`, `STP-BSM-008`, fault injection | `ECU-AD-BSM`, `REQ-AD-SAF-005`; `UC-BSM-001`, `UC-BSM-002` |
| `REQ-BSM-SAF-002` | Technical Safety Requirement `TSR-BSM-001`: detection of E2E CRC/counter faults, timestamp discontinuities, corner-radar timeout, calibration checksum mismatch, warning-latch stuck-active and degraded-source conditions shall drive the safe state (suppress warning, `BSM_UNAVAILABLE`, DTC report) within 150 ms *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-009`, `ITP-BSM-009` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-001` |
| `REQ-BSM-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-BSM` partition and QM HMI/NPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-B *(illustrative)* / P1 | `STP-BSM-010`, `ITP-BSM-010` | `ECU-AD-BSM`, `REQ-AD-SAF-004`; `UC-BSM-004` |
| `REQ-BSM-SAF-004` | SOTIF measures per ISO 21448:2022 shall address stationary roadside objects, occlusion by parked vehicles, bicycle lateral-motion prediction error, glare, heavy rain and corner-radar blind zones via cross-modality plausibility, relative-motion gating and degradation flags when no E/E fault is present. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-002`, `ATP-BSM-004` (scenario catalogue) | `ECU-AD-BSM`, `REQ-AD-SAF-006`; `UC-BSM-001`, `UC-BSM-002`, `UC-BSM-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-SEC-001` | `WorldModel`, corner-radar and HMI warning messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 2 *(assumption)* / P1 | `ITP-BSM-011`, `STP-BSM-011` | `ECU-AD-BSM`, `REQ-AD-SEC-001`; `UC-BSM-001` |
| `REQ-BSM-SEC-002` | Secure boot with signed images, signed corner-radar/camera extrinsic calibration and model-hash verification shall gate activation of `ECU-AD-BSM`; a signature failure shall select the golden A/B slot, suppress warnings and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-BSM-012` | `ECU-AD-BSM`, `REQ-AD-SEC-002`; `UC-BSM-005` |
| `REQ-BSM-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-BSM-013` | `ECU-AD-BSM`, `REQ-AD-SEC-004`; `UC-BSM-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-DIA-001` | `ECU-AD-BSM` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-B / P1 | `ITP-BSM-014` | `ECU-AD-BSM`, `REQ-AD-DIA-001`; `UC-BSM-005` |
| `REQ-BSM-DIA-002` | Corner-radar loss, E2E counter/timeout, camera frame timeout, warning-latch fault, calibration checksum mismatch and exterior-lighting/thermal faults shall set `U1A13` (BSM unavailable, canonical D3 derivation) and sub-fault DTCs `U1A60`–`U1A65` *(assumption; OEM allocation pending)*, and set the matching BSM degradation bit in `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-BSM-012`, `ITP-BSM-015` | `ECU-AD-BSM`, `REQ-AD-DIA-002`; `UC-BSM-001` |
| `REQ-BSM-DIA-003` | Calibration routines (`0x31` RID for corner-radar alignment, BSIS corridor geometry, rear-camera extrinsics and stationary-object filter thresholds) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-BSM-016` | `ECU-AD-BSM`, `REQ-AD-DIA-003`; `UC-BSM-005` |
| `REQ-BSM-DIA-004` | `ECU-AD-BSM` shall expose DID values for left/right occupancy, active warning state, suppression reason, last corner-radar health, calibration hash and last pre-event object snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-BSM-013` | `ECU-AD-BSM`, `REQ-AD-DIA-004`; `UC-BSM-003` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate left/right corner radar occupancy with visual telltale and UN R151 Amd.1 right-side bicycle envelope *(assumption)*. | QM–ASIL-B *(illustrative)* / P1 | `ATP-BSM-005` | `ECU-AD-BSM`, `REQ-AD-CFG-001`; `UC-BSM-001` |
| `REQ-BSM-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable rear-camera cross-traffic confirmation and the near-front-wheel zone (0.25–0.9 m lateral, -0.6 to +0.6 m longitudinal relative to front-wheel centre) *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-006` | `ECU-AD-BSM`, `REQ-AD-CFG-002`; `UC-BSM-003` |
| `REQ-BSM-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select the UN R151 Amd.1 BSIS bicycle corridor as primary homologation envelope and wider blind-spot zone geometry *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent BSM warning output. | ASIL-B *(illustrative)* / P1 | `ATP-BSM-007`, `ITP-BSM-017` | `ECU-AD-BSM`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-BSM-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-IF-001` | Corner-radar and rear-camera ingress shall follow ISO 23150-1/-2/-11/-13/-20:2026 logical semantics (potentially moving objects, radar/camera technology-specific levels, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-018` (schema conformance) | `ECU-AD-BSM`, `REQ-AD-IF-001`; `UC-BSM-001` |
| `REQ-BSM-IF-002` | Consumers shall process sensor data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, rad) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-019` | `ECU-AD-BSM`, `REQ-AD-IF-002`; `UC-BSM-003` |
| `REQ-BSM-IF-003` | Safety-related periodic corner-radar, camera and warning-status streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-BSM-DEBOUNCE` and `SWC-AD-BSM-WARNTX` shall implement the consumer reaction and timeout supervision. | ASIL-B *(illustrative)* / P1 | `ITP-BSM-020` (E2E fault injection) | `ECU-AD-BSM`, `REQ-AD-IF-003`; `UC-BSM-001` |
| `REQ-BSM-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-BSM` shall publish `BsmWarning` SOME/IP/DDS to `HPC-COCKPIT` HMI and `BsmStatus` to `ECU-AD-DC`, with no CAN FD brake or steering request interface. | ASIL-B *(illustrative)* / P1 | `STP-BSM-014`, `ITP-BSM-021` | `ECU-AD-BSM`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-BSM-001`, `UC-BSM-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-BSM-ENV-001` | Host hardware and corner sensor modules shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity, vibration and chemical loading for exterior corner-radar and rear-camera mounting locations. | QM–ASIL-B / P1 | `STP-BSM-015` (environmental qualification) | `ECU-AD-BSM`, `REQ-AD-ENV-001`; `UC-BSM-005` |
| `REQ-BSM-ENV-002` | Corner-radar radome and rear-camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while `HPC-ADAS` core supply remains protected *(assumption)*; heater fault shall set a degradation flag rather than a false occupancy warning. | ASIL-B *(illustrative)* / P1 | `STP-BSM-016` (crank-dip test) | `ECU-AD-BSM`, `REQ-AD-ENV-002`; `UC-BSM-005` |
| `REQ-BSM-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM logging and non-safety inference; ASIL-B zone-occupancy, debounce, warning and health runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-BSM-017` (thermal chamber + DVFS stress) | `ECU-AD-BSM`, `REQ-AD-ENV-003`; `UC-BSM-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
