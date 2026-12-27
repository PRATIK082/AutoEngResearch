# ECU-AD-TSR Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-tsr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-tsr.md).

## 3. Requirements (All 8 Mandatory Types)

IDs follow `REQ-TSR-<TYPE>-NNN` and trace back to canonical `ECU-AD-TSR` and the D3 domain requirements. Every numeric threshold below is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard.

### 3.1 Functional Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-FUN-001` | `ECU-AD-TSR` shall ingest front-camera frames or ISO 23150-13 camera feature/detection signals and detect circular and rectangular traffic-sign candidate ROIs within the calibrated camera field of view. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-001`, `ITP-TSR-003` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-001` |
| `REQ-TSR-FUN-002` | `ECU-AD-TSR` shall classify sign type and speed value using a signed model and regional sign catalogue, attach numerical confidence and physical plausibility (size, position, country catalogue), and parse supplementary condition plates where enabled *(assumption)*. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-002`, `ITP-TSR-004` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-001`, `UC-TSR-004` |
| `REQ-TSR-FUN-003` | `ECU-AD-TSR` shall apply M-of-N temporal debounce *(assumption: 3 of 5 frames)*, track sign persistence and reject implausible speed jumps, selecting the conservative minimum limit on disagreement or low confidence. | ASIL-B *(illustrative)* / P1 | `UTP-TSR-003`, `ITP-TSR-005` | `ECU-AD-TSR`, `REQ-AD-SAF-006`; `UC-TSR-002`, `UC-TSR-004` |
| `REQ-TSR-FUN-004` | `ECU-AD-TSR` shall reconcile sign-derived limits with `ECU-AD-MAP` speed attributes per regional priority policy, publish the `SpeedLimit` DDS topic and HMI sign service, and report confidence and conflict status to `ECU-AD-DC`. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-006` | `ECU-AD-TSR`, `REQ-AD-FUN-008`; `UC-TSR-002`, `UC-TSR-003` |

### 3.2 Performance and Timing Requirements (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-PRF-001` | Camera frame-to-`SpeedLimit` publication latency shall be <=80 ms *(illustrative)* at 30 fps *(illustrative)*; a 100 ms frame timeout or 3-frame fault debounce *(illustrative)* shall withdraw the TSR contribution and set `TSR_LOW_CONFIDENCE`. | ASIL-B *(illustrative)* / P1 | `STP-TSR-003` (HIL latency trace) | `ECU-AD-TSR`, `REQ-AD-PRF-002`; `UC-TSR-001` |
| `REQ-TSR-PRF-002` | `SpeedLimit` DDS publication shall run at 20 ms *(illustrative)* with QoS deadline and liveliness; a deadline miss >50 ms *(illustrative)* shall cause `ECU-AD-ACC` / `ECU-AD-PLN` to fall back to driver/map limit (explicit timeout owner: `TSR-MapCompare`). | ASIL-B *(illustrative)* / P1 | `STP-TSR-004`, `ITP-TSR-007` | `ECU-AD-TSR`, `REQ-AD-PRF-001`; `UC-TSR-002` |
| `REQ-TSR-PRF-003` | Camera capture-to-inference timestamp skew shall be <1 ms *(assumption)* including exposure and rolling-shutter effects; a timestamp discontinuity shall quarantine the frame until 3 consecutive healthy frames *(illustrative)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-005` | `ECU-AD-TSR`, `REQ-AD-PRF-003`; `UC-TSR-004` |
| `REQ-TSR-PRF-004` | The ASIL-B `ECU-AD-TSR` partition shall reserve worst-case CPU/NPU execution time with static resource groups and <=50 % steady-state compute *(assumption)* so confidence filtering and conservative fallback remain schedulable under thermal derate. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-008` (load and DVFS stress) | `ECU-AD-TSR`, `REQ-AD-PRF-007`; `UC-TSR-005` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-SAF-001` | `ECU-AD-TSR` implements the allocation of Safety Goal `SG-AD-006` (no hazardous overspeed advisory from a sign-recognition fault): ASIL-B *(illustrative)* requirement; `ECU-AD-ACC` and `ECU-AD-PLN` arbitrate the final speed request and D2/D1 enforce actuator limits. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-001`, `STP-TSR-006` | `ECU-AD-TSR`, `REQ-AD-SAF-003`; `UC-TSR-001`, `UC-TSR-002` |
| `REQ-TSR-SAF-002` | Technical Safety Requirement `TSR-TSR-001`: detection of camera link loss, timestamp jump, model-hash mismatch, confidence collapse, implausible speed jump or E2E/deadline fault shall within the FTTI budget of 100–150 ms *(illustrative)* drive the safe state (withdraw `SpeedLimit` contribution, conservative minimum on conflict, DTC and HMI note). | ASIL-B *(illustrative)* / P1 | `STP-TSR-007`, `ITP-TSR-009` (fault injection) | `ECU-AD-TSR`, `REQ-AD-SAF-005`; `UC-TSR-001`, `UC-TSR-002` |
| `REQ-TSR-SAF-003` | SOTIF measures per ISO 21448:2022 shall address glare, low sun, rain/snow, occlusion, sign tilt, faded signs and adversarial sticker perturbations without an E/E fault by confidence thresholds, physical plausibility, conservative-limit selection and ODD restriction; verification uses scenario-based evaluation under ISO 34505:2025 *(standard)*. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-002` (scenario catalogue) | `ECU-AD-TSR`, `REQ-AD-SAF-006`; `UC-TSR-004` |
| `REQ-TSR-SAF-004` | Freedom from interference shall be demonstrated between the ASIL-B `ECU-AD-TSR` partition and QM vision/HMI partitions via spatial/temporal isolation, memory protection and resource-group budgets; HMI restarts must never suppress the conservative-limit flag or diagnostic snapshot. | ASIL-B *(illustrative)* / P1 | `STP-TSR-008`, `ITP-TSR-010` | `ECU-AD-TSR`; `UC-TSR-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155) (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-SEC-001` | Camera feature channels, `SpeedLimit` DDS topics and HMI sign services shall be protected by MACsec on the backbone, E2E/SecOC where applicable, and `ara::com` Identity and Access Management authorisation of subscriptions; tampering with the sign catalogue shall be detectable. | CAL 2 *(assumption)* / P1 | `ITP-TSR-011`, `STP-TSR-009` | `ECU-AD-TSR`, `REQ-AD-SEC-001`; `UC-TSR-001` |
| `REQ-TSR-SEC-002` | Secure boot with signed model weights, signed regional sign catalogue and signed images shall gate activation of `ECU-AD-TSR`; signature or model-hash failure shall select the golden A/B slot, withdraw `SpeedLimit` and log a security event to `ECU-SY-DEM`. | CAL 2 *(assumption)* / P1 | `ITP-TSR-012` | `ECU-AD-TSR`, `REQ-AD-SEC-002`; `UC-TSR-005` |
| `REQ-TSR-SEC-003` | Diagnostic and model/catalogue writes via UDS shall require authenticated elevation (`0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026); unsigned `0x2E` / `0x31` requests shall be rejected and logged. | CAL 2 *(assumption)* / P2 | `ITP-TSR-013` | `ECU-AD-TSR`, `REQ-AD-DIA-003`; `UC-TSR-005` |

### 3.5 Diagnostics Requirements (UDS ISO 14229-1:2026 / DoIP ISO 13400 / DTC / DID / RID) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-DIA-001` | `ECU-AD-TSR` shall be reachable over DoIP ISO 13400 for UDS ISO 14229-1:2026 services `0x19`, `0x22`, `0x2E`, `0x31`, `0x34`–`0x37` with `P2Server` 50 ms and `P2*` 5000 ms *(standard timing values from D3 baseline)*. | QM–ASIL-B / P1 | `ITP-TSR-014` | `ECU-AD-TSR`, `REQ-AD-DIA-001`; `UC-TSR-005` |
| `REQ-TSR-DIA-002` | Camera link CRC/timeout, timestamp jump, model-hash mismatch, confidence collapse, implausible speed jump, map-conflict unresolved and DDS deadline miss shall set source-specific DTCs in the `U1A70`–`U1A7F` range *(assumption)* and set the `TSR_LOW_CONFIDENCE` bit in the `ECU-AD-DC` health DID. | ASIL-B *(illustrative)* / P1 | `STP-TSR-010`, `ITP-TSR-015` | `ECU-AD-TSR`, `REQ-AD-DIA-002`; `UC-TSR-001`, `UC-TSR-004` |
| `REQ-TSR-DIA-003` | Model/catalogue routines (`0x31` RID for model hash, regional sign list and confidence thresholds) shall verify signed payload, checksum and monotonic version before NvM commit; failed commit retains the previous valid configuration. | ASIL-B *(illustrative)* / P2 | `ITP-TSR-016` | `ECU-AD-TSR`, `REQ-AD-DIA-003`, `REQ-TSR-SEC-003`; `UC-TSR-005` |
| `REQ-TSR-DIA-004` | `ECU-AD-TSR` shall expose DID values for model hash, sign-catalogue revision, last detected sign class/confidence, active `SpeedLimit`, map-conflict flag, degradation bitmask and last pre-event sign snapshot *(assumption)* for `ECU-SY-EDR` and `ECU-SY-DEM`. | ASIL-B *(illustrative)* / P2 | `STP-TSR-011` | `ECU-AD-TSR`, `REQ-AD-DIA-004`; `UC-TSR-002` |

### 3.6 Configuration and Variant Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate the home-market speed-limit and no-overtaking sign set with HMI and ACC display only *(assumption)*. | QM / P1 | `ATP-TSR-003` | `ECU-AD-TSR`, `REQ-AD-CFG-001`; `UC-TSR-001` |
| `REQ-TSR-CFG-002` | `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the full signed multi-region sign catalogue, map reconciliation and ADS speed-advisory input *(assumption)*. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-004` | `ECU-AD-TSR`, `REQ-AD-CFG-002`; `UC-TSR-002`, `UC-TSR-003` |
| `REQ-TSR-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* shall select heavy-vehicle speed-limit and bridge/weight-sign parameters *(assumption)*; an unknown or tampered signed variant manifest shall fail-silent TSR and set `U1A7E`. | ASIL-B *(illustrative)* / P1 | `ATP-TSR-005`, `ITP-TSR-017` | `ECU-AD-TSR`, `REQ-AD-CFG-003`, `REQ-AD-CFG-004`; `UC-TSR-005` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E) (4 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-IF-001` | Front-camera logical ingress shall follow ISO 23150-13:2026 camera feature/detection semantics and ISO 23150-20:2026 sensor health/calibration semantics where the front-camera module exposes ADI; raw GMSL2 video remains outside ISO 23150 and is mapped via AUTOSAR AP R24-11 `ara::adi::sensoritf` non-platform services *(standard mapping)*. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-018` (schema conformance) | `ECU-AD-TSR`, `REQ-AD-IF-001`; `UC-TSR-001` |
| `REQ-TSR-IF-002` | Consumers shall process camera inputs by package capture timestamp, not arrival time *(standard: `SWS_ADI_00005`)*; `SpeedLimit` shall use SI units (m/s internally, km/h on HMI display), little-endian payloads on automotive Ethernet and explicit network byte order in SOME/IP HMI services. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-019` | `ECU-AD-TSR`, `REQ-AD-IF-002`; `UC-TSR-002` |
| `REQ-TSR-IF-003` | `SpeedLimit` DDS and periodic camera-health streams shall use AUTOSAR E2E Profile 5 (8-bit counter, 16-bit CRC polynomial 0x1021, system-unique 16-bit Data ID) with DDS QoS deadline/liveliness; E2E detects faults only, so `TSR-MapCompare` shall own the timeout and conservative-limit reaction *(standard: AUTOSAR FO E2E)*. | ASIL-B *(illustrative)* / P1 | `ITP-TSR-020` (E2E and deadline fault injection) | `ECU-AD-TSR`, `REQ-AD-IF-003`, `REQ-AD-IF-006`; `UC-TSR-002` |
| `REQ-TSR-IF-004` | `IEEE 802.1AS` gPTP shall provide the single domain timebase, with 802.1Qbv scheduled gates, 802.1CB frame replication/elimination and MACsec on the backbone; `ECU-AD-TSR` shall publish `SpeedLimit` DDS to `ECU-AD-ACC` / `ECU-AD-PLN` and `SignInfo` SOME/IP to `HPC-COCKPIT`. | ASIL-B *(illustrative)* / P1 | `STP-TSR-012`, `ITP-TSR-021` | `ECU-AD-TSR`, `REQ-AD-IF-004`, `REQ-AD-IF-005`; `UC-TSR-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements (3 rows)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-TSR-ENV-001` | Front camera and host partition shall meet UN R10 electromagnetic compatibility and ISO 16750 temperature, humidity, vibration and chemical loading for front-windscreen mounting; lens icing/soiling status maps to ISO 23150-20 external-disturbance and heating signals *(standard mapping)*. | QM–ASIL-B / P1 | `STP-TSR-013` (environmental qualification) | `ECU-AD-TSR`, `ECU-AD-CAM-F`, `REQ-AD-ENV-001`; `UC-TSR-004`, `UC-TSR-005` |
| `REQ-TSR-ENV-002` | During crank dip or eFuse load-shed, camera lens heater and non-safety HMI overlay refresh shall be shed first while `ECU-AD-TSR` confidence filtering and `SAFETY-ISLAND` supply remain available with hold-up storage *(assumption: 10 s)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-014` (crank-dip test) | `ECU-AD-TSR`, `REQ-AD-ENV-002`; `UC-TSR-005` |
| `REQ-TSR-ENV-003` | Under `ECU-EN-TSUP` cooling priority, thermal derate shall first reduce non-safety HMI and QM inference parallelism; ASIL-B confidence-filter, conservative-limit and diagnostic runnables shall never be throttled below their static resource group *(assumption)*. | ASIL-B *(illustrative)* / P1 | `STP-TSR-015` (thermal chamber + DVFS stress) | `ECU-AD-TSR`, `REQ-AD-ENV-003`; `UC-TSR-004` |

**Requirement coverage:** 8 mandatory types, 29 rows (4 + 4 + 4 + 3 + 4 + 3 + 4 + 3), exceeding the >=16-row floor.

---
