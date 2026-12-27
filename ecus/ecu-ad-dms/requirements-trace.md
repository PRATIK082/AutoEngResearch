# ECU-AD-DMS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

## 3. Requirements (All 8 Mandatory Types)

Canonical parent traces use D3 IDs from `../domains/03-adas-autonomous-driving.md`; all unsourced numeric values are marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-FUN-001` | `ECU-AD-DMS` shall classify gaze, head pose and fatigue from cabin NIR imagery and publish an availability score to `ECU-AD-ADS`. | `REQ-AD-FUN-007` | ASIL-B *(illustrative)* / P1 | `ATP-DMS-001`, `STP-DMS-003` |
| `REQ-DMS-FUN-002` | The ECU shall classify transient states (long distraction 3–4 s, VATS 10 s/30 s, phone use) and non-transient states (impairment, microsleep 1–2 s, sleep >=3 s, unresponsive >=6 s eyes closed). | Euro NCAP Driver Engagement v1.2 Sec. 1.2–1.3 | ASIL-B *(illustrative)* / P1 | `ATP-DMS-002`, `STP-DMS-005` |
| `REQ-DMS-FUN-003` | The ECU shall evaluate driver presence and at least two independent availability criteria over a 30 s window and export an available/unavailable verdict when L3 is active. | UN R157 DARS requirement (UNECE press release) | ASIL-B/D *(illustrative interface)* / P1 | `ATP-DMS-003`, `STP-DMS-006` |
| `REQ-DMS-FUN-004` | Warning dialogues shall follow ISO 15005 dialogue management principles and default ON at every journey start, with no momentary single-push deactivation and no user-adjustable sensitivity. | ISO 15005:2017; Euro NCAP v1.2 General Requirements | QM / P1 | `ATP-DMS-004`, `ITP-DMS-004` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-PERF-001` | NIR capture shall run at 30–60 fps *(illustrative)*; a 100 ms frame timeout *(illustrative)* or 3-frame fault debounce *(illustrative)* shall quarantine the sensor source. | `REQ-AD-PRF-005` | ASIL-B *(illustrative)* / P1 | `STP-DMS-004`, `ITP-DMS-002` |
| `REQ-DMS-PERF-002` | End-to-end capture-to-availability publication shall complete within 80 ms *(illustrative)* with an availability arbitration cycle of 20 ms *(illustrative)* and deadline-miss escalation after 50 ms *(assumption)*. | Derived from `REQ-AD-PRF-002` and Euro NCAP <=1 s support activation | ASIL-B *(illustrative)* / P1 | `ITP-DMS-003`, `UTP-DMS-002` |
| `REQ-DMS-PERF-003` | Forward Support Sensitivity change shall activate <=1 s after any continuous off-road glance and immediately on non-transient classification, with >=200 ms FCW/AEB trigger-time difference versus attentive state. | Euro NCAP v1.2 Sec. 1.4.3.1 | ASIL-B *(illustrative)* / P1 | `ATP-DMS-005`, `STP-DMS-007` |
| `REQ-DMS-PERF-004` | Occlusion-induced non-functionality shall be notified with visual and/or auditory cues within 10 s, repeating visual information permanently or every 10 min for the journey. | Euro NCAP v1.2 Sec. 1.1.1.2 | QM / P2 | `ATP-DMS-006` |

### 3.3 Safety Requirements (ISO 26262 / ISO 21448:2022 SOTIF)

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-SAF-001` | Safety Goal `SG-DMS-001`: the ECU shall not publish a false "driver available" verdict that prevents a required L3 transition demand or MRM. | `REQ-AD-SAF-007`, `SG-AD-001` | ASIL-B / D *(illustrative decomposition)* / P1 | `ATP-DMS-007`, `STP-DMS-008` |
| `REQ-DMS-SAF-002` | Technical Safety Requirement `TSR-DMS-001`: loss of NIR frames, model confidence collapse, checksum failure or watchdog expiry shall drive availability to UNAVAILABLE within the FTTI budget of 150 ms *(assumption)* and raise a transition-demand request if L3 is active. | `REQ-AD-SAF-005`, `REQ-AD-SAF-007` | ASIL-B/D *(illustrative)* / P1 | `STP-DMS-009`, `ITP-DMS-005` |
| `REQ-DMS-SAF-003` | Freedom from interference shall be demonstrated between the ASIL-B DMS partition, QM cabin infotainment and NPU/DDR resources via spatial/temporal isolation, memory protection and static compute reservation. | `REQ-AD-SAF-004` | ASIL-B *(illustrative)* / P1 | `STP-DMS-010` |
| `REQ-DMS-SAF-004` | SOTIF measures per ISO 21448:2022 shall address glare, 1–100,000 lux illumination *(sourced range: Euro NCAP v1.2)*, sunglasses, facial hair, masks and seating-posture variation by confidence gating, occlusion declaration and cross-check against vehicle dynamics. | ISO/PAS 21448; `REQ-AD-SAF-006`; Euro NCAP v1.2 Sec. 1.1.1 | ASIL-B *(illustrative)* / P1 | `ATP-DMS-008`, `STP-DMS-011` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-SEC-001` | Raw cabin frames shall never egress the G5 restricted partition; consumers receive only derived numeric state and confidence, gated by `DMS-PrivacyGate`. | D3 domain Sec. 2 privacy gate; TARA *(assumption)* | QM / P1 | `ITP-DMS-006`, `UTP-DMS-004` |
| `REQ-DMS-SEC-002` | Secure boot shall verify signed software and model-hash before DMS activation; invalid signature selects the golden A/B slot and logs a security event. | `REQ-AD-SEC-002` | ASIL-B *(illustrative)* / P1 | `STP-DMS-012` |
| `REQ-DMS-SEC-003` | Ethernet streams shall use MACsec, sensor/safety streams SecOC or E2E CRC+counter, and calibration writes UDS `0x29` SecurityAccess with role authorisation and audit logging. | `REQ-AD-SEC-001`, `REQ-AD-SEC-004`, `REQ-AD-IF-003` | QM / P1 | `ITP-DMS-007` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-DIA-001` | The ECU shall be reachable over DoIP and implement UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x2E`, `0x29`, `0x31` with source-specific DTCs (`U1A10`–`U1A3F` *(illustrative numbering)*). | `REQ-AD-DIA-001`, `REQ-AD-DIA-002` | QM / P1 | `ITP-DMS-008` |
| `REQ-DMS-DIA-002` | Link CRC, E2E counter, frame timeout, calibration checksum, LED fault and model-hash faults shall set a DTC and expose the corresponding failure mode in availability status. | `REQ-AD-DIA-002` | ASIL-B *(illustrative)* / P1 | `STP-DMS-013` |
| `REQ-DMS-DIA-003` | Calibration and exposure routines via `0x31` shall verify a signed payload and checksum before committing to non-volatile memory, with rollback on interrupted write. | `REQ-AD-DIA-003` | QM / P1 | `ITP-DMS-009` |
| `REQ-DMS-DIA-004` | Transition-demand, driver-unavailable and DARS-criteria events shall be exported to `ECU-SY-EDR` / DSSAD with gPTP-aligned timestamps. | UN R157 DSSAD Annex; `REQ-AD-DIA-004` | ASIL-B *(illustrative)* / P1 | `ATP-DMS-009`, `STP-DMS-014` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-CFG-001` | `VAR-CEV-001` shall enable transient-state warnings, drowsiness and L2 support-sensitivity coupling; L3 DARS arbitration is optional. | `REQ-AD-CFG-001` | QM / P1 | `ATP-DMS-010` |
| `REQ-DMS-CFG-002` | `VAR-PSUV-001` shall enable all Euro NCAP 2026 states, Emergency Function coupling and UN R157 DARS for L3. | `REQ-AD-CFG-002` | ASIL-B *(illustrative)* / P1 | `ATP-DMS-011` |
| `REQ-DMS-CFG-003` | `VAR-CVAN-001` shall select the heavy-vehicle presence/availability parameter set when ALKS is fitted, with cabin seating and occlusion masks adapted to commercial-vehicle geometry *(assumption)*. | `REQ-AD-CFG-003`; UN R157 heavy-vehicle extension | QM / P2 | `ATP-DMS-012` |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-IF-001` | `DMS_DriverState` DDS/SOME/IP service shall carry presence, availability, state enum, confidence, PERCLOS, gaze yaw/pitch in rad and eye-closure duration in s, SI units, little-endian payload with explicit network byte order for SOME/IP headers. | `REQ-AD-IF-002`, `REQ-AD-IF-004` | ASIL-B *(illustrative)* / P1 | `ITP-DMS-010` |
| `REQ-DMS-IF-002` | Availability and transition-demand messages shall carry AUTOSAR E2E Profile 5 CRC-16 + counter *(illustrative)* at 20 ms cycle with 50 ms reception timeout *(assumption)*; cabin HMI services use SOME/IP-SD with MACsec on the backbone. | `REQ-AD-IF-003`, `REQ-AD-IF-005` | ASIL-B/D *(illustrative)* / P1 | `ITP-DMS-011` |
| `REQ-DMS-IF-003` | All time-tagged records shall use the IEEE 802.1AS gPTP timebase with <1 ms capture alignment *(assumption)* and 100 ms holdover *(assumption)* before declaring timebase loss. | `REQ-AD-PRF-003`, `REQ-AD-IF-005` | ASIL-B *(illustrative)* / P1 | `STP-DMS-015` |
| `REQ-DMS-IF-004` | `DMS_WarningRequest` and `DMS_InterventionRequest` shall be published to `HPC-COCKPIT` HMI and `ECU-AD-DC` with explicit urgency level and HMI acknowledgement feedback. | ISO 15005:2017; Euro NCAP v1.2 Sec. 1.4 | QM / P1 | `ITP-DMS-012` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Rationale / source | ASIL / Priority | Verification / trace |
|---|---|---|---|---|
| `REQ-DMS-ENV-001` | Cabin hardware shall meet UN R10 EMC and ISO 16750 temperature, humidity, vibration and chemical loading for pillar/windscreen-adjacent mounting. | `REQ-AD-ENV-001` | QM / P1 | `STP-DMS-016` |
| `REQ-DMS-ENV-002` | NIR LED drive shall be current-limited and load-shed during crank dip while the safety-related availability publication stays supplied via the HPC protected rail. | `REQ-AD-ENV-002` | QM / P2 | `STP-DMS-017` |
| `REQ-DMS-ENV-003` | Under thermal derate the partition shall shed QM visual effects first; availability publication cadence and fail-safe UNAVAILABLE path shall never be throttled. | `REQ-AD-ENV-003` | ASIL-B *(illustrative)* / P1 | `STP-DMS-018` |
| `REQ-DMS-ENV-004` | Subsystem power shall remain within 2–4 W nominal *(illustrative)* and survive a defined crank-dip profile without spurious availability assertions. | `REQ-AD-ENV-004` | QM / P2 | `STP-DMS-019` |

---
