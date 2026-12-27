# ECU-AD-ACC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-acc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-ACC-<TYPE>-NNN` and trace back to canonical `ECU-AD-ACC` and D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-FUN-001` | `ECU-AD-ACC` shall select a lead object from `WorldModel` using the ego lane corridor, range/range-rate bounds and time-to-collision gating, and compute a time-gap headway target. **Status**: Approved | ASIL-D *(illustrative)* / P1 | `UTP-ACC-001`, `ITP-ACC-003` | `ECU-AD-ACC`, `REQ-AD-FUN-003`; `UC-ACC-001` |
| `REQ-ACC-FUN-002` | `ECU-AD-ACC` shall compute a smooth target speed and acceleration/deceleration profile bounded by driver setpoint, `SpeedLimit`, road grade and actuator capability. **Implements**: `SWE1-ACC-001` | ASIL-D *(illustrative)* / P1 | `UTP-ACC-002`, `ITP-ACC-004` | `ECU-AD-ACC`, `REQ-AD-FUN-003`; `UC-ACC-001`, `UC-ACC-002` |
| `REQ-ACC-FUN-003` | `ECU-AD-ACC` shall arbitrate its request against driver pedal override, AEBS emergency deceleration from `ECU-AD-CA`, active ADS mode from `ECU-AD-DC` and independent supervisor agreement, cancelling its own request whenever another authority wins. | ASIL-D *(illustrative)* / P1 | `STP-ACC-006`, `ITP-ACC-005` | `ECU-AD-ACC`, `REQ-AD-SAF-001`, `REQ-AD-FUN-011`; `UC-ACC-003`, `UC-ACC-004` |
| `REQ-ACC-FUN-004` | `ECU-AD-ACC` shall publish active/cancelled state, target headway, lead-track ID, requested acceleration, degradation flags and cancellation reason to `ECU-AD-DC`, `ECU-AD-CA` and `ECU-SY-EDR`. | ASIL-B/D *(illustrative)* / P2 | `ITP-ACC-006` | `ECU-AD-ACC`, `REQ-AD-DIA-004`; `UC-ACC-004`, `UC-ACC-005` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-PRF-001` | Headway and speed-profile computation shall complete within a 20 ms cycle *(illustrative)*; a deadline miss exceeding 50 ms *(illustrative)* shall cancel the request and set `DEGRADED_PERCEPTION`. | ASIL-D *(illustrative)* / P1 | `STP-ACC-004` (HIL timestamp trace) | `ECU-AD-ACC`, `REQ-AD-PRF-002`, `REQ-AD-PRF-004`; `UC-ACC-001` |
| `REQ-ACC-PRF-002` | Longitudinal motion-request CAN FD frames shall transmit at 10 ms with 30 ms reception timeout and 3-cycle debounce *(illustrative)*; gPTP capture-timestamp alignment shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-007`, `STP-ACC-005` | `ECU-AD-ACC`, `REQ-AD-PRF-003`, `REQ-AD-PRF-004`; `UC-ACC-001` |
| `REQ-ACC-PRF-003` | Driver override and AEBS priority suppression shall take effect within the next 10 ms request cycle *(illustrative)* and in any case within the 100–150 ms end-to-end FTTI budget *(illustrative)* with ASIL-D supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-007` (override and AEBS fault injection) | `ECU-AD-ACC`, `REQ-AD-PRF-001`; `UC-ACC-003` |
| `REQ-ACC-PRF-004` | The ASIL-D `ECU-AD-ACC` partition shall reserve worst-case CPU execution time with a static resource group, <=60 % steady-state compute *(assumption)*, so safety checks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-008` (load and DVFS stress) | `ECU-AD-ACC`, `REQ-AD-PRF-007`; `UC-ACC-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-SAF-001` | `ECU-AD-ACC` implements the allocation of Safety Goal `SG-AD-001` (no unintended acceleration or deceleration from a perception or software fault): ASIL-D *(illustrative)* request integrity decomposed with the independent `SAFETY-ISLAND` evaluator per ISO 26262-9:2018 Clause 5.4.9 / Table 1 *(illustrative decomposition pending OEM HARA)*. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-001`, `STP-ACC-008`, fault injection | `ECU-AD-ACC`, `REQ-AD-SAF-001`, `REQ-AD-SAF-005`; `UC-ACC-001`, `UC-ACC-004` |
| `REQ-ACC-SAF-002` | Technical Safety Requirement `TSR-ACC-001`: detection of E2E CRC/counter faults, timestamp discontinuities, lead-target drop, implausible `SpeedLimit`, override/AEBS arbitration fault and envelope violation shall within the FTTI budget drive the safe state (fail-silent cancellation, `ACC_CANCELLED`, DTC report) with supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-009`, `ITP-ACC-009` | `ECU-AD-ACC`, `REQ-AD-SAF-005`; `UC-ACC-001`, `UC-ACC-003` |
| `REQ-ACC-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-D `ECU-AD-ACC` partition and QM NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-ACC-010`, `ITP-ACC-010` | `ECU-AD-ACC`, `REQ-AD-SAF-004`; `UC-ACC-004` |
| `REQ-ACC-SAF-004` | SOTIF measures per ISO 21448:2022 shall address cut-in/cut-out, stationary-vehicle occlusion, low-radar-reflectivity targets, rain/ice attenuation and adversarial speed-sign recognition by cross-modality plausibility, time-gap hysteresis, ODD restriction and degradation flags when no E/E fault is present; UN R152 AEBS envelope (G13) remains the minimum emergency-braking acceptance context and is never suppressed by ACC. | ASIL-B/D *(illustrative)* / P1 | `ATP-ACC-002` (scenario catalogue) | `ECU-AD-ACC`, `REQ-AD-SAF-006`, `REQ-AD-SAF-009`; `UC-ACC-001`, `UC-ACC-002`, `UC-ACC-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-SEC-001` | `WorldModel`, `SpeedLimit`, driver-setpoint and request-release messages shall be protected by MACsec on the TSN backbone and SecOC/AUTOSAR E2E on CAN FD; Communication Management Identity and Access Management shall authorise every `ara::com` subscription. | CAL 3 *(assumption)* / P1 | `ITP-ACC-011`, `STP-ACC-011` | `ECU-AD-ACC`, `REQ-AD-SEC-001`; `UC-ACC-001` |
| `REQ-ACC-SEC-002` | Secure boot with signed images, signed headway/envelope calibration payloads and model-hash verification shall gate activation of `ECU-AD-ACC`; a signature failure shall select the golden A/B slot, cancel longitudinal requests and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `ITP-ACC-012` | `ECU-AD-ACC`, `REQ-AD-SEC-002`; `UC-ACC-005` |
| `REQ-ACC-SEC-003` | Diagnostic and calibration access via UDS shall require authenticated diagnostic elevation: `0x27` SecurityAccess (seed/key) or `0x29` Authentication (certificate / challenge-response) per ISO 14229-1:2026; unsigned `0x2E` / `0x31` requests shall be rejected and audit-logged per UN R155. | CAL 2 *(assumption)* / P2 | `ITP-ACC-013` | `ECU-AD-ACC`, `REQ-AD-SEC-004`; `UC-ACC-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-DIA-001` | `ECU-AD-ACC` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard ISO 14229 default timing)*. | QM–ASIL-D / P1 | `ITP-ACC-014` | `ECU-AD-ACC`, `REQ-AD-DIA-001`; `UC-ACC-005` |
| `REQ-ACC-DIA-002` | Lead-target drop, E2E counter/timeout, implausible `SpeedLimit`, driver-override fault, AEBS arbitration conflict and calibration checksum faults shall set `U1A12` (ACC cancelled, canonical D3 derivation) and sub-fault DTCs `U1A56`–`U1A5C` *(assumption; OEM allocation pending)*, and set the matching ACC degradation bit in `ECU-AD-DC` health DID. | ASIL-B/D *(illustrative)* / P1 | `STP-ACC-012`, `ITP-ACC-015` | `ECU-AD-ACC`, `REQ-AD-DIA-002`; `UC-ACC-001`, `UC-ACC-003` |
| `REQ-ACC-DIA-003` | Calibration routines (`0x31` RID for time-gap map, maximum acceleration/deceleration, jerk limits and speed-limit hysteresis) shall verify signed payload and checksum before NvM commit; a failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-ACC-016` | `ECU-AD-ACC`, `REQ-AD-DIA-003`; `UC-ACC-005` |
| `REQ-ACC-DIA-004` | `ECU-AD-ACC` shall expose DID values for cancellation reason, target headway, selected lead-track ID, last requested acceleration, override/AEBS state and last pre-event speed profile *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-D *(illustrative)* / P2 | `STP-ACC-013` | `ECU-AD-ACC`, `REQ-AD-DIA-004`; `UC-ACC-004` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate L2 ACC stop-and-go with regenerative-braking-aware deceleration and standard time-gap settings *(illustrative)*; L3 ODD interlock is not required. | QM–ASIL-D *(illustrative)* / P1 | `ATP-ACC-003` | `ECU-AD-ACC`, `REQ-AD-CFG-001`; `UC-ACC-001` |
| `REQ-ACC-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable map speed-limit preview, full speed-range ACC and L3 ODD interlock with `ECU-AD-ADS` / `ECU-AD-DC` *(assumption)*. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-004` | `ECU-AD-ACC`, `REQ-AD-CFG-002`; `UC-ACC-002`, `UC-ACC-004` |
| `REQ-ACC-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select extended headway and longer stopping-distance calibration plus heavy-vehicle deceleration envelope *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent ACC activation. | ASIL-D *(illustrative)* / P1 | `ATP-ACC-005`, `ITP-ACC-017` | `ECU-AD-ACC`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-ACC-001` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-IF-001` | Front-object and radar ingress shall follow ISO 23150-1/-2/-11/-20:2026 logical semantics (potentially moving objects, radar detection level, sensor performance and health); AUTOSAR AP R24-11 `ara::adi::sensoritf` exposes these as non-platform `ara::com` services with capability vector fixed at design time *(standard: AUTOSAR SWS Sensor Interfaces)*. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-018` (schema conformance) | `ECU-AD-ACC`, `REQ-AD-IF-001`; `UC-ACC-001` |
| `REQ-ACC-IF-002` | Consumers shall process sensor and `WorldModel` data according to the package timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; SI units (m, m/s, s, m/s^2, Nm) shall be used with little-endian automotive Ethernet payloads, explicit network byte order in SOME/IP, and DDS QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-019` | `ECU-AD-ACC`, `REQ-AD-IF-002`; `UC-ACC-002` |
| `REQ-ACC-IF-003` | Safety-related periodic `WorldModel`, `SpeedLimit` and longitudinal motion-request streams shall use AUTOSAR E2E Profile 5 with 8-bit explicit counter, 16-bit CRC (polynomial 0x1021) and system-unique 16-bit implicit Data ID *(standard: AUTOSAR E2E Profile 5)*; E2E detects only, so `SWC-AD-ACC-ARBITER` and `SWC-AD-ACC-REQTX` shall implement the consumer reaction and timeout supervision. | ASIL-D *(illustrative)* / P1 | `ITP-ACC-020` (E2E fault injection) | `ECU-AD-ACC`, `REQ-AD-IF-003`; `UC-ACC-001` |
| `REQ-ACC-IF-004` | IEEE 802.1AS gPTP shall provide the domain timebase with 802.1Qbv scheduled gates, 802.1CB FRER and MACsec; `ECU-AD-ACC` shall publish `AccStatus` DDS and E2E/SecOC-protected CAN FD requests to `SAFETY-ISLAND` → `ECU-PT-VCU` / `ECU-CH-ESC`, and consume `SpeedLimit` SOME/IP from `ECU-AD-TSR`. | ASIL-D *(illustrative)* / P1 | `STP-ACC-014`, `ITP-ACC-021` | `ECU-AD-ACC`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-ACC-002`, `UC-ACC-004` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-ACC-ENV-001` | Host hardware and front sensor modules shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for cabin-HPC and exterior radar-radome mounting locations. | QM–ASIL-D / P1 | `STP-ACC-015` (environmental qualification) | `ECU-AD-ACC`, `REQ-AD-ENV-001`; `UC-ACC-005` |
| `REQ-ACC-ENV-002` | Radar radome and camera lens heaters shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and dedicated CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-016` (crank-dip test) | `ECU-AD-ACC`, `REQ-AD-ENV-002`; `UC-ACC-005` |
| `REQ-ACC-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce QM inference and non-safety logging; ASIL-D headway, speed-profile, arbiter and request runnables and the safety MCU reserve shall never be throttled below their static resource group *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-ACC-017` (thermal chamber + DVFS stress) | `ECU-AD-ACC`, `REQ-AD-ENV-003`; `UC-ACC-005` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
