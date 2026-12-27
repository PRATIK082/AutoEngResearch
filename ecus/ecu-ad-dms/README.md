# ECU-AD-DMS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

# ECU-AD-DMS — Driver Monitoring System ECU: Per-ECU V-Model Deep Dossier

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Canonical ID:** `ECU-AD-DMS` (USER-45, D3 ADAS & Autonomous Driving)  
**Canonical baseline:** [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain derivation](../domains/03-adas-autonomous-driving.md)  
**Method:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Local-only toolchain references (plain code, not links):** `.opencode/commands`, `.specify/extensions/v-model/`, `Task.md`  
**Safety target:** ASIL-B *(illustrative; catalogue allocation)*, with an ASIL-D *(illustrative)* fail-safe interface toward `ECU-AD-ADS` and `SAFETY-ISLAND` for L3 transition demand.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-DMS` is a cabin-facing vision function that continuously observes the driver with a near-infrared (NIR) camera, estimates face/eye geometry, gaze direction, head pose and eyelid closure, and converts those observations into two distinct safety outputs: (a) driver state warnings and adaptive support interventions for L2 and Euro NCAP Driver Engagement, and (b) a regulatory driver-availability verdict for UN R157 ALKS L3 operation. It is a **virtual ECU partition**, not a discrete metal box: the NIR sensor terminates at the cabin optical front-end while inference, availability arbitration and HMI coupling run inside `HPC-COCKPIT` behind a privacy-restricted partition, with authenticated services toward `HPC-ADAS` and `SAFETY-ISLAND`.

| Attribute | Canonical / derived value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-AD-DMS` — Driver Monitoring System ECU | Master catalogue row 86 |
| Input provenance | USER-45 | Master catalogue |
| Host | `HPC-COCKPIT`, cabin-facing HMI sharing | Master catalogue; D3 domain Sec. 2 |
| SoC class | Vision SoC / HPC partition with deterministic NPU and safety wrapper | Master catalogue |
| Stack | SOME/IP + SOME/IP-SD, DDS, DoIP, UDS, SecOC / MACsec | Master catalogue; AUTOSAR R24-11 baseline |
| Safety | ASIL-B *(illustrative)*; FFI-protected ASIL-D *(illustrative)* safety interface | Master catalogue; `REQ-AD-SAF-004` |
| Placement | HPC with G5 sensor SEooC boundary; G1/G4 interface for L3 fallback | Master catalogue; D3 domain Sec. 2 |

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Applies to `ECU-AD-DMS`? | Decision and rationale |
|---|---|---|
| **G1** | Interface only | Emergency braking/steering supervision remains on an independent lockstep `SAFETY-ISLAND` MCU with separate power, clock and CAN FD (`REQ-AD-SAF-003`). DMS never commands actuators directly; it supplies an availability/transition-demand input. |
| **G2** | Partial | Cabin NIR sensor deserialisation and LED current limiting sit at the nearest cabin sensor interface / zone eFuse boundary to minimise analogue loss and harness length; raw pixels are not routed across the vehicle backbone. |
| **G3** | No | Compute-bound multi-sensor world model and planning stay on `HPC-ADAS`; DMS inference stays local to `HPC-COCKPIT` to avoid raw cabin image egress and to preserve partition-level FFI. |
| **G4** | Interface only | In L3, DMS status is one of two independent availability criteria feeding `ECU-AD-ADS` and the `SAFETY-ISLAND` fallback supervisor; failure of the cockpit SoC shall not mask an unavailable driver. |
| **G5** | **Primary gate** | Supplier-certified NIR front-end object generation (face box, landmarks, illumination quality) stays inside its own isolated partition; derived numeric driver-state outputs cross a secured gateway under SEooC assumptions of use. |

### 1.2 Power, Thermal and Resource Envelope

| Parameter | Value | Status / trace |
|---|---|---|
| DMS subsystem electrical budget | 2–4 W nominal *(illustrative)* | D3 `REQ-AD-ENV-004`; covers NIR imager, LED illumination and partition compute share |
| NIR LED illumination | Pulsed current-limited drive with photodiode feedback; eye-safety verification required at certification *(assumption)* | Cabin optical safety; no unverified numeric limit asserted |
| Partition compute reservation | <=60 % steady-state NPU/CPU share *(assumption: static resource group per REQ-AD-PRF-007)* | FFI against QM cabin infotainment on `HPC-COCKPIT` |
| Thermal derate policy | Shed non-safety HMI effects and raise exposure frame-skipping before any reduction of availability publication rate *(assumption)* | Aligned with `REQ-AD-ENV-003` |
| Supply and EMC | UN R10 EMC and ISO 16750 cabin temperature, humidity, mechanical and chemical loading | `REQ-AD-ENV-001` |
| Frame cadence | 30–60 fps NIR capture *(illustrative)*; 20 ms availability arbitration *(illustrative)* | D3 `REQ-AD-PRF-005`; this dossier |

### 1.3 Variant Applicability

| Variant | DMS configuration and regulatory scope |
|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | DMS mandatory; L2 drowsiness, long/short distraction and phone-use warnings; Euro NCAP Driver Engagement target where rated; L3 `ECU-AD-ADS` dual-compute channel optional (`REQ-AD-CFG-001`). |
| `VAR-PSUV-001` *(assumption: premium SUV)* | Full feature set: all Euro NCAP 2026 transient and non-transient states, adaptive Forward/Lane Support Sensitivity, Emergency Function coupling and UN R157 driver-availability recognition for L3 ALKS (`REQ-AD-CFG-002`). |
| `VAR-CVAN-001` *(assumption: commercial van)* | Drowsiness/attention baseline; when ALKS is type-approved for heavy vehicles, presence and availability criteria apply per UN R157 heavy-vehicle extension; parking/night-vision disabled (`REQ-AD-CFG-003`). |

Signed variant manifest at boot selects the parameter set; an unknown or tampered manifest fails silent the DMS activation gate (`REQ-AD-CFG-004`).

---

## 2. Use-Case Catalogue

| ID | Use case | Primary actors | Trigger and expected behaviour | Source |
|---|---|---|---|---|
| `UC-DMS-001` | Drowsiness detection and rest warning | Driver, `ECU-AD-DMS`, HMI | From >=50 km/h after at most 10 min learning *(sourced: Euro NCAP v1.2)*, detect KSS >7 or equivalent and issue immediate visual plus haptic/audible warning. | Euro NCAP Driver Engagement v1.2 Sec. 1.3.2, 1.4.2 |
| `UC-DMS-002` | Long visual distraction | Driver, `ECU-AD-DMS`, `ECU-AD-DC` | Detect 3–4 s single off-road glance preceded by 4 s on-road gaze; warn immediately at >=20 km/h and raise Forward Support Sensitivity within <=1 s. | Euro NCAP v1.2 Sec. 1.2.1, 1.4.1, 1.4.3.1 |
| `UC-DMS-003` | Short distraction / visual attention time sharing | Driver, `ECU-AD-DMS` | Detect cumulative 10 s off-road glance within 30 s; warn and adjust support sensitivity with >=2 s post-state termination debounce. | Euro NCAP v1.2 Sec. 1.2.2, 1.4.3 |
| `UC-DMS-004` | Phone-use recognition | Driver, `ECU-AD-DMS`, HMI | Recognise repeated glances and handheld interaction with a mobile phone; warn and intervene; suppression only when a dedicated charge port hides the screen. | Euro NCAP v1.2 Sec. 1.2.3 |
| `UC-DMS-005` | Microsleep and sleep escalation | Driver, `ECU-AD-DMS`, `ECU-AD-ADS` | Eye closure 1–2 s = microsleep; >=3 s = sleep; distinct higher-urgency warning and Assisted Mode / Forward plus Lane Support intervention. | Euro NCAP v1.2 Sec. 1.3.3, 1.3.4, 1.4.2 |
| `UC-DMS-006` | Unresponsive driver and emergency function | Driver, `ECU-AD-DMS`, `ECU-AD-DC`, `ECU-AD-ADS` | Eyes closed >=6 s or gaze not returning within 3 s after a distraction warning; distinct warning <1 s then Emergency Function <=5 s, total 12–13 s from eyes-off-road. | Euro NCAP v1.2 Sec. 1.3.5, 1.4.3.3 |
| `UC-DMS-007` | L3 driver availability and transition demand | Driver, `ECU-AD-DMS`, `ECU-AD-ADS`, `ECU-SY-EDR` | ALKS presence plus >=2 independent availability criteria over 30 s; on unavailability raise transition demand and escalate to MRM if availability is not restored within the OEM-calibrated window *(assumption)*. | UN R157 press release; `UC-AD-006`, `UC-AD-010`, `REQ-AD-SAF-007` |
| `UC-DMS-008` | Occlusion, privacy and diagnostic service | Driver, technician, `ECU-AD-DMS`, `ECU-SY-DEM` | Notify within 10 s when eyewear/hat/hair occlusion makes DMS non-functional; keep raw frames inside G5 partition; expose UDS/DoIP calibration and DTC readouts under `0x29`. | Euro NCAP v1.2 Sec. 1.1.1.2; `REQ-AD-SEC-004` |

---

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

## 4. V-Model Level Chain and Paired ATP / STP / ITP / UTP

Development levels follow the repository requirement decomposition standard with ASPICE 4.1 mapping and ISO 26262 work products. `**Status**: Approved` gates every level; each test plan carries an `**Implements**:` directive pointing to the immediately preceding development artefact; bidirectional links live in the Spec Kit `v-model/traceability-matrix.md` artefact (local-only toolchain path, plain-code reference).

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-DMS-001` Domain intent | Cabin driver-state observation supports Euro NCAP Driver Engagement and UN R157 ALKS availability without raw-image egress | SYS.1 context | Stakeholder requirements, SOTIF ODD context | `ATP-DMS-001` | Vehicle acceptance of regulatory and rating scope | `ECU-AD-DMS`, `ECU-AD-ADS` |
| `SYS.1` | `SYS1-DMS-001` Vehicle/system requirements | `SG-DMS-001` false-available prevention; 10 s ALKS transition-demand context; Euro NCAP state definitions | SYS.1 Extract | HARA, Safety Goals | `ATP-DMS-002` | Proving-ground and laboratory driver-state scenario acceptance | `ECU-AD-DMS`, `ECU-SY-EDR` |
| `SYS.2` | `SYS2-DMS-001` System allocation and TSR | Allocate NIR front-end to G5 partition, inference/arbitration to `HPC-COCKPIT`, fallback interface to `SAFETY-ISLAND`; `TSR-DMS-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-DMS-001` | HIL fault injection, FFI and safe-state verification | `ECU-AD-DMS`, `ECU-AD-ADS` |
| `HWE` | `HWE-DMS-001` Hardware requirements | NIR imager, pulsed LED driver with current sense, deserialiser CRC, protected power rail, HSM, thermal sensor | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-DMS-002` | Optical, EMC, thermal and crank-dip qualification | `ECU-AD-DMS` |
| `SWE.1` | `SWE1-DMS-001` Software requirements / SSR | E2E Profile 5, plausibility, confidence gating, occlusion notification, DTC/UDS, privacy confinement, fail-safe UNAVAILABLE | SWE.1 | SSR, software requirements | `ITP-DMS-001` | Interface, safety-mechanism and privacy integration test | `ECU-AD-DMS` |
| `SWE.2` | `SWE2-DMS-001` Software architecture | Four AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP plus Classic front-end SWC on RTE/VFB via signal-to-service translation | SWE.2 | Software architectural design | `ITP-DMS-002` | SWC/service integration, scheduling and FFI test | `ECU-AD-DMS` |
| `SWE.3` | `SWE3-DMS-001` Module / detailed design | Runnables, PERCLOS ring buffer, gaze-zone state machine, dual-inverted availability enable, bounded debounce counters | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-DMS-001` | Module unit test with boundary and fault-injection vectors | `ECU-AD-DMS` |
| `SWE.4` | `SWE4-DMS-001` Code-level design | Static allocation, bounded loops, explicit init, finite-value checks, E2E CRC/counter guard before availability publication, MISRA C:2025 / CERT C | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-DMS-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-B/D guards)*, WCET measurement | `ECU-AD-DMS` |

### 4.1 Paired Test Plan Matrix (spec-kit-v-model)

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative coverage)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-DMS-001`..`ATP-DMS-012` | `DOM-DMS-001`, `SYS1-DMS-001` | `REQ-DMS-FUN-*`, `REQ-DMS-SAF-001`, `REQ-DMS-CFG-001..003` | `**Status**: Approved` on `SYS.1` | All `UC-DMS-001..008` scenarios passed; Euro NCAP noise-variable matrix and UN R157 availability criteria demonstrated |
| System | `STP-DMS-001`..`STP-DMS-019` | `SYS2-DMS-001`, `HWE-DMS-001` | `SYS1-DMS-001`, `SYS2-DMS-001`, `HWE-DMS-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; 150 ms *(assumption)* availability fail-safe FTTI; FFI, gPTP and 2–4 W *(illustrative)* power budget verified |
| Integration | `ITP-DMS-001`..`ITP-DMS-012` | `SWE1-DMS-001`, `SWE2-DMS-001` | `SWE1-DMS-001`, `SWE2-DMS-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC/MACsec, SOME/IP-SD, DDS QoS, UDS/DoIP, privacy non-egress and `0x29` gating verified |
| Unit | `UTP-DMS-001`..`UTP-DMS-004` | `SWE3-DMS-001`, `SWE4-DMS-001` | `SWE3-DMS-001`, `SWE4-DMS-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, boundary/fault vectors pass, WCET <= allocation *(illustrative)* |

---

## 5. Overall Architecture, Decision and Interaction Views

### 5.1 Block Architecture and G5 Partition Boundary (DOM / SYS.2 / HWE)

Traces `REQ-DMS-FUN-001`, `REQ-DMS-SAF-003`, `REQ-DMS-SEC-001`, `SYS2-DMS-001`.

```mermaid
flowchart LR
  subgraph CAB["Cabin sensor front-end G2 and G5"]
    NIR["NIR imager and lens"]
    LED["Pulsed NIR LED driver and photodiode"]
    DES["Deserialiser link CRC and hardware timestamp"]
  end
  subgraph HPC["HPC-COCKPIT restricted G5 partition"]
    CAP["SWC DMS-NIRCapture"]
    INF["SWC DMS-GazeInfer"]
    AVA["SWC DMS-Availability"]
    PRV["SWC DMS-PrivacyGate"]
    RAW["Restricted raw frame buffer"]
    SEC["HSM secure boot and model hash"]
  end
  subgraph VEH["Vehicle safety and HMI consumers"]
    HMI["Cabin HMI warning and occlusion notice"]
    DC["ECU-AD-DC support sensitivity"]
    ADS["ECU-AD-ADS L3 availability client"]
    ISL["SAFETY-ISLAND independent supervisor"]
    EDR["ECU-SY-EDR DSSAD log"]
    DEM["ECU-SY-DEM diagnostics over DoIP"]
    ZCU["ZCU eFuse and crank-dip supply"]
  end
  NIR --> DES
  LED --> NIR
  DES -->|"MIPI CSI-2 and gPTP timestamp"| CAP
  CAP --> RAW
  RAW --> INF
  CAP --> PRV
  INF --> AVA
  PRV -->|"derived state only"| HMI
  AVA -->|"warning request"| HMI
  AVA -->|"intervention request"| DC
  AVA -->|"E2E Profile 5 availability"| ADS
  AVA -->|"fail-safe unavailable input"| ISL
  AVA --> EDR
  SEC --> PRV
  ZCU --> CAB
  DEM <-->|"UDS 0x19 0x22 0x29 0x31"| PRV
```

### 5.2 End-to-End Driver State Decision Flow (FR / ALG)

Traces `REQ-DMS-FUN-002`, `REQ-DMS-PERF-003`, `REQ-DMS-SAF-002`, `REQ-DMS-ENV-003`.

```mermaid
flowchart TD
  START["NIR frame and hardware timestamp"] --> Q["Image quality illumination blur occlusion check"]
  Q -->|"quality below threshold"| OCC["Declare non-functional and notify driver within 10 s"]
  Q -->|"quality acceptable"| FACE["Face detection and eye landmark regression"]
  FACE -->|"no face or implausible geometry"| UNAV["Set fail-safe UNAVAILABLE and report DTC"]
  FACE -->|"face valid"| GAZE["Gaze vector and head pose fusion"]
  GAZE --> PER["PERCLOS eyelid closure and glance accumulation"]
  PER --> TR["Transient state long distraction VATS phone use"]
  PER --> NT["Non-transient state drowsiness impairment microsleep sleep unresponsive"]
  TR --> DEB["Debounce and confidence plausibility gate"]
  NT --> DEB
  DEB -->|"conflict or stale data"| UNAV
  DEB -->|"state confirmed"| ARB["Availability arbitration and HMI urgency selection"]
  ARB --> L2["L2 warning and Forward plus Lane Support Sensitivity"]
  ARB --> L3["L3 two-criteria availability and transition demand"]
  L3 -->|"no recovery inside calibrated window"| MRM["MRM request to ECU-AD-ADS and SAFETY-ISLAND"]
  OCC --> UNAV
```

### 5.3 L3 Inattention, Transition Demand and Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `UC-DMS-006`, `UC-DMS-007`, `REQ-DMS-SAF-002`, `REQ-DMS-DIA-004`, `STP-DMS-009`.

```mermaid
sequenceDiagram
  participant DRV as "Driver"
  participant CAM as "NIR sensor and DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant AVA as "DMS-Availability"
  participant HMI as "HPC-COCKPIT HMI"
  participant ADS as "ECU-AD-ADS"
  participant ISL as "SAFETY-ISLAND"
  participant EDR as "ECU-SY-EDR"
  participant DEM as "ECU-SY-DEM"
  CAM->>INF: "Landmarks plus quality CRC and timestamp"
  INF->>AVA: "Eyes closed 6 s and confidence high"
  AVA->>HMI: "Distinct urgent warning within 1 s"
  HMI-->>DRV: "Visual plus auditory and haptic alert"
  AVA->>ADS: "Driver unavailable and transition demand request"
  AVA->>EDR: "DARS event with gPTP timestamp"
  Note over CAM,DEM: "Fault injection: corrupt E2E counter on availability stream"
  CAM-->>INF: "Three consecutive invalid link CRC frames"
  INF->>DEM: "Report sensor quarantine DTC U1A11"
  INF-->>AVA: "Confidence collapse and stale state flag"
  AVA->>ADS: "Fail-safe UNAVAILABLE and transition demand held"
  ADS->>ISL: "Independent fallback readiness check"
  ISL-->>ADS: "MRM supervision armed"
  ADS->>HMI: "Suspend non-driving displays on transition demand"
  Note over DRV,ISL: "No driver response inside calibrated window leads to MRM"
```

### 5.4 Overall Operating State Machine (SWE.3)

Traces `REQ-DMS-SAF-001`, `REQ-DMS-SAF-002`, `REQ-DMS-DIA-001`, `UC-DMS-008`.

```mermaid
stateDiagram-v2
  state "BOOT_VERIFY secure boot and model hash" as BOOT
  state "INIT_CALIB sensor self-test and exposure learn" as INIT
  state "MONITOR_L2 active driver state classification" as MON_L2
  state "MONITOR_L3 DARS criteria and transition arbitration" as MON_L3
  state "DEGRADED_OCCLUSION quality loss or occlusion notice" as DEG
  state "WARN_ESCALATE warning and support sensitivity" as WARN
  state "TRANSITION_DEMAND L3 handover window" as TD
  state "FAIL_SAFE_UNAVAILABLE availability denied" as FS
  state "SERVICE UDS DoIP calibration and OTA" as SVC
  [*] --> BOOT
  BOOT --> FS : "signature or model hash invalid"
  BOOT --> INIT : "signed image and variant manifest valid"
  INIT --> MON_L2 : "NIR self-test and calibration checksum pass"
  INIT --> FS : "calibration or gPTP lock failed"
  MON_L2 --> MON_L3 : "ALKS active and ODD valid"
  MON_L3 --> MON_L2 : "ALKS deactivated"
  MON_L2 --> DEG : "glare or occlusion or low confidence"
  MON_L3 --> DEG : "one availability criterion invalid"
  DEG --> MON_L2 : "quality restored for 500 ms assumption"
  DEG --> FS : "occlusion timeout or frame quarantine"
  MON_L2 --> WARN : "transient or non-transient state"
  WARN --> MON_L2 : "state ended and debounce elapsed"
  MON_L3 --> TD : "driver unavailable or ODD exit"
  TD --> MON_L3 : "driver resumed inside window"
  TD --> FS : "handover window expired"
  MON_L2 --> FS : "FTTI or watchdog expiry"
  MON_L3 --> FS : "E2E or ASIL-B partition fault"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or calibration committed"
  FS --> [*]
```

---

## 6. Per-SWC Design (4 SWCs)

All SWCs are allocated in `SWE2-DMS-001`. Scheduling numbers, RAM/ROM budgets and DTC hex codes are *(illustrative)* or *(assumption)* unless traced to a cited protocol.

### 6.1 SWC-1: `DMS-NIRCapture` — IR Camera Acquisition and Face/Gaze Detection

**Responsibility.** Control NIR exposure and pulsed illumination, acquire deserialised frames with gPTP hardware timestamps, verify link CRC/counter and detect face plus eye landmarks under a G5-certified front-end wrapper.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `NIRFrameStream` | GMSL2 / MIPI CSI-2 raw monochrome, 30–60 fps *(illustrative)* | Deserialiser link CRC + frame counter |
| IN | `CaptureTimestamp`, `LEDCurrentFB`, `SensorTemp` | gPTP ns, mA, degC | E2E Profile 5 / analogue plausibility |
| IN | `IntrinsicsCal` | DID-backed calibration blob | SHA-256 checksum + `0x29` write gate |
| OUT | `RawFrameBuffer` | Restricted partition memory handle | Isolation and privacy token only |
| OUT | `FaceBox`, `LandmarkSet`, `ImageQuality`, `FrameValidity` | px, normalised coordinates, lux/blur/occlusion enum, OK/FAULT | E2E CRC + counter to `DMS-GazeInfer` |

**Scheduling and calibration.** Periodic runnable `RE_NIRCapture` at 20 ms *(illustrative)* plus DMA completion ISR; WCET 4 ms *(illustrative)*, deadline 10 ms *(illustrative)*. Calibrations: exposure/LED duty table versus ambient lux and skin tone, lens intrinsics, deserialiser CRC debounce of 3 frames *(illustrative)*.

**Failure modes and DTC/UDS.** Link CRC/counter error `U1A10` *(illustrative)*, frame timeout >100 ms `U1A11` *(illustrative, REQ-AD-PRF-005)*, NIR LED open/short `U1A12` *(illustrative)*, sensor over-temperature `U1A13` *(illustrative)*, calibration checksum `U1A14` *(illustrative)*. UDS `0x19` ReadDTCInformation, `0x22` DID for frame counter/temperature, `0x31` exposure self-test, `0x2E` calibration write under `0x29`.

```mermaid
flowchart LR
  LEDC["LED control and current limit"] --> SEN["NIR imager"]
  SEN --> DES["Deserialiser CRC and timestamp"]
  DES --> VAL["Frame validity and counter check"]
  VAL --> EXP["Exposure and quality estimator"]
  EXP --> FACE["Face and eye landmark detector"]
  FACE --> BUF["Restricted raw frame buffer"]
  FACE --> OUT["FaceBox LandmarkSet ImageQuality"]
  VAL -->|"3-frame fault debounce"| DTC["Dem fault report"]
  BUF --> PRV["PrivacyGate token check"]
```

```mermaid
flowchart TD
  RX["Frame received with timestamp"] --> CRC{"Link CRC and counter valid?"}
  CRC -->|"no"| DEB{"3 consecutive faults?"}
  DEB -->|"no"| DROP["Drop frame and increment counter"]
  DEB -->|"yes"| QUAR["Quarantine source and set U1A10 or U1A11"]
  CRC -->|"yes"| FROZ{"Timestamp newer than previous?"}
  FROZ -->|"no"| QUAR
  FROZ -->|"yes"| Q{"Illumination and blur in calibrated range?"}
  Q -->|"no"| OCC["Set ImageQuality OCCLUDED and adjust LED duty"]
  Q -->|"yes"| FAC{"Face and both eyes detected?"}
  FAC -->|"no"| NOF["Publish NO_FACE with confidence zero"]
  FAC -->|"yes"| PUB["Publish FaceBox LandmarkSet and FrameValidity OK"]
```

```mermaid
sequenceDiagram
  participant SEN as "NIR sensor and deserialiser"
  participant CAP as "DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant DEM as "ECU-SY-DEM"
  SEN->>CAP: "DMA frame plus hardware timestamp"
  CAP->>CAP: "Verify CRC counter and exposure"
  CAP->>CAP: "Run face and landmark detection"
  CAP->>INF: "LandmarkSet and ImageQuality with E2E"
  Note over SEN,DEM: "Fault injection: three frames with bad link CRC"
  SEN-->>CAP: "Invalid CRC frames"
  CAP->>CAP: "Debounce three-cycle counter"
  CAP->>DEM: "Set U1A10 and sensor quarantine"
  CAP-->>INF: "FrameValidity FAULT and stale flag"
  CAP->>SEN: "Reset deserialiser and re-request LED duty"
```

```mermaid
stateDiagram-v2
  state "INIT exposure table load" as INIT
  state "STREAM nominal acquisition" as STREAM
  state "ADAPT LED duty and exposure adaptation" as ADAPT
  state "DEBOUNCE transient link fault" as DEB
  state "QUARANTINE sensor source" as QUAR
  state "CALIBRATE authenticated service routine" as CAL
  [*] --> INIT
  INIT --> STREAM : "calibration checksum and gPTP pass"
  INIT --> QUAR : "calibration or LED self-test fail"
  STREAM --> ADAPT : "illumination out of range"
  ADAPT --> STREAM : "quality recovered"
  STREAM --> DEB : "single CRC or counter error"
  DEB --> STREAM : "valid frame received"
  DEB --> QUAR : "3 consecutive faults"
  QUAR --> CAL : "authenticated diagnostic routine"
  CAL --> INIT : "signed calibration committed"
```

### 6.2 SWC-2: `DMS-GazeInfer` — Drowsiness and Distraction Classification

**Responsibility.** Convert landmarks and quality into gaze/head-pose estimates, eyelid closure metrics, PERCLOS and Euro NCAP transient/non-transient driver-state classification with SOTIF confidence gating.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `FaceBox`, `LandmarkSet`, `ImageQuality`, `FrameValidity` | Derived front-end data | E2E CRC + counter + freshness |
| IN | `VehicleSpeed`, `SteeringEntropy`, `LaneSupportState` | m/s, dimensionless, enum | E2E from `ECU-AD-DC` |
| IN | `SeatingCalibration` | gaze-zone polygon table | Checksum + variant manifest |
| OUT | `GazeVector`, `HeadPose`, `PERCLOS`, `EyeClosureDuration` | rad, rad, ratio, s | CRC + timestamp |
| OUT | `DriverStateClass`, `StateConfidence`, `SOTIFDegradation` | enum, 0..1, flag | E2E Profile 5 to `DMS-Availability` |

**Scheduling and calibration.** Periodic `RE_GazeInfer` at 50 ms *(illustrative, 20 Hz)* in a static NPU partition; WCET 12 ms *(assumption)*. Calibrations: gaze-zone geometry by seat position, KSS-equivalent drowsiness threshold triggered by KSS >7 at the latest *(sourced: Euro NCAP v1.2)*, 10 min learning period at >=50 km/h *(sourced)*, rolling PERCLOS window and confidence/debounce counters *(illustrative)*.

**Failure modes and DTC/UDS.** Model confidence collapse `U1A20` *(illustrative)*, implausible gaze jump or non-finite value `U1A21` *(illustrative)*, stale front-end input `U1A22` *(illustrative)*, model-hash mismatch `U1A23` *(illustrative)*, SOTIF glare/occlusion `U1A24` *(illustrative)*. All faults degrade to `UNKNOWN` with zero availability contribution, never to `ATTENTIVE`.

```mermaid
flowchart LR
  LAND["LandmarkSet and quality"] --> GZ["Gaze and head-pose fusion"]
  VEH["Speed and steering entropy"] --> PL["Plausibility and SOTIF gate"]
  GZ --> CL["Eyelid aperture and PERCLOS estimator"]
  CL --> TR["Transient classifier long VATS phone"]
  CL --> NT["Non-transient classifier drowsiness microsleep sleep unresponsive"]
  PL --> TR
  PL --> NT
  TR --> CONF["Confidence merging and debounce"]
  NT --> CONF
  CONF --> OUT["DriverStateClass and StateConfidence"]
  CONF --> DTC["Dem SOTIF and model fault report"]
```

```mermaid
flowchart TD
  IN["Valid landmarks and speed"] --> CONF{"StateConfidence above calibrated floor?"}
  CONF -->|"no"| UNK["Publish UNKNOWN and SOTIFDegradation"]
  CONF -->|"yes"| EYE{"Eye closure duration >=6 s?"}
  EYE -->|"yes"| UNRESP["UNRESPONSIVE"]
  EYE -->|"no"| SLEEP{"Closure >=3 s?"}
  SLEEP -->|"yes"| SLEEPC["SLEEP"]
  SLEEP -->|"no"| MICRO{"Closure 1 to 2 s with drowsiness prior?"}
  MICRO -->|"yes"| MICROC["MICROSLEEP"]
  MICRO -->|"no"| DROWS{"PERCLOS or KSS equivalent above threshold at >=50 km/h?"}
  DROWS -->|"yes"| DROWC["DROWSINESS IMPAIRMENT"]
  DROWS -->|"no"| GAZEZ{"Off-road gaze 3 to 4 s?"}
  GAZEZ -->|"yes"| LONG["LONG DISTRACTION"]
  GAZEZ -->|"no"| VATS{"10 s off-road within 30 s?"}
  VATS -->|"yes"| VATSC["SHORT DISTRACTION VATS"]
  VATS -->|"no"| PH{"Repeated phone glance and hand region?"}
  PH -->|"yes"| PHON["PHONE USE"]
  PH -->|"no"| ONRD["ON ROAD"]
```

```mermaid
sequenceDiagram
  participant CAP as "DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant DC as "ECU-AD-DC"
  participant AVA as "DMS-Availability"
  participant DEM as "ECU-SY-DEM"
  CAP->>INF: "LandmarkSet plus ImageQuality"
  DC->>INF: "Speed and steering entropy"
  INF->>INF: "Gaze fusion and PERCLOS rolling window"
  INF->>AVA: "DROWSINESS high confidence"
  Note over CAP,DEM: "Fault injection: glare saturation and confidence collapse"
  CAP-->>INF: "ImageQuality GLARE with valid landmarks"
  INF->>INF: "Plausibility gate rejects gaze vector"
  INF->>DEM: "Set U1A24 SOTIF degradation"
  INF-->>AVA: "UNKNOWN and SOTIFDegradation true"
```

```mermaid
stateDiagram-v2
  state "LEARN baseline acquisition at speed" as LEARN
  state "CLASSIFY nominal state inference" as CLS
  state "DEBOUNCE accumulate glance or closure window" as DEB
  state "CONFIRM state published with confidence" as CONF
  state "DEGRADE SOTIF quality or distribution shift" as DEG
  state "FAULT model or input integrity error" as FLT
  [*] --> LEARN
  LEARN --> CLS : "baseline or learning period complete"
  CLS --> DEB : "threshold crossed"
  DEB --> CONF : "debounce counter satisfied"
  CONF --> CLS : "state ended"
  CLS --> DEG : "glare or occlusion or low confidence"
  DEG --> CLS : "quality restored"
  DEG --> FLT : "model hash or non-finite value"
  FLT --> LEARN : "fault cleared and authenticated reset"
```

### 6.3 SWC-3: `DMS-Availability` — Attention Warning, Escalation and DTC

**Responsibility.** Arbitrate driver availability from classification plus independent vehicle-control criteria, issue ISO 15005-compliant warnings, request adaptive support sensitivity and L3 transition demand, and report failure/DTC state with dual-inverted safety enable.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `DriverStateClass`, `StateConfidence`, `SOTIFDegradation` | From `DMS-GazeInfer` | E2E CRC + counter + freshness |
| IN | `SteeringInput`, `BrakeInput`, `SeatBelt`, `ODDStatus`, `ALKSActive` | Vehicle-control and ADS status | SecOC / E2E Profile 5 |
| IN | `HMI Ack`, `WarningActuatorStatus` | Acknowledgement enum | Timeout monitor |
| OUT | `DriverAvailabilityState` | AVAILABLE / UNAVAILABLE / UNKNOWN | Dual-inverted storage + E2E Profile 5 |
| OUT | `DARS_CriteriaVector`, `TransitionDemand`, `MRM_Request` | 30 s criteria bitmap, demand flag, MRM flag | E2E CRC-16 + counter to `ECU-AD-ADS` / `SAFETY-ISLAND` |
| OUT | `WarningRequest`, `InterventionRequest`, `DSSAD_Event` | Urgency enum, sensitivity enum, timestamped record | SOME/IP + DDS QoS deadline |

**Scheduling and calibration.** Periodic `RE_AvailabilityArbiter` at 20 ms *(illustrative)* with event-triggered escalation on state-change; watchdog 50 ms *(assumption)*; FTTI 150 ms *(assumption)* to UNAVAILABLE on loss of inputs. Calibrations: two-of-criteria mapping over 30 s *(sourced: UN R157)*, transition-demand window *(OEM-calibrated assumption)*, occlusion warning 10 s *(sourced: Euro NCAP v1.2)*, HMI suppression/reinstatement at journey start *(sourced)*.

**Failure modes and DTC/UDS.** Stale classification `U1A30` *(illustrative)*, conflicting availability criteria `U1A31` *(illustrative)*, warning actuator failure `U1A32` *(illustrative)*, dual-inverted enable mismatch `U1A33` *(illustrative)*, watchdog/E2E loss `U1A34` *(illustrative)*. Safe state is `UNAVAILABLE` plus transition-demand/MRM request; no path to `AVAILABLE` on fault.

```mermaid
flowchart LR
  ST["DriverStateClass and confidence"] --> CRIT["Two-criteria DARS evaluation over 30 s"]
  VEH["Steering brake and seat belt"] --> CRIT
  ODD["ODDStatus and ALKSActive"] --> ARB["Availability arbitration dual-inverted"]
  CRIT --> ARB
  WDG["Watchdog and E2E monitor"] --> ARB
  ARB --> WARN["Warning escalation ISO 15005 urgency"]
  ARB --> INT["Forward and Lane Support Sensitivity request"]
  ARB --> TD["Transition demand to ECU-AD-ADS"]
  ARB --> ISL["Fail-safe unavailable to SAFETY-ISLAND"]
  ARB --> EDR["DSSAD event to ECU-SY-EDR"]
  ARB --> DEM["Dem DTC U1A30 to U1A34"]
```

```mermaid
flowchart TD
  IN["Arbitration tick 20 ms"] --> WDG{"Watchdog E2E and freshness OK?"}
  WDG -->|"no"| FS["Force UNAVAILABLE and set U1A34"]
  WDG -->|"yes"| INV{"Dual-inverted enable words agree?"}
  INV -->|"no"| FS
  INV -->|"yes"| L3{"ALKS active?"}
  L3 -->|"yes"| DARS{"At least two criteria available in 30 s?"}
  DARS -->|"no"| TD["Publish UNAVAILABLE and transition demand"]
  DARS -->|"yes"| CHK{"Non-transient or unresponsive state?"}
  CHK -->|"yes"| TD
  CHK -->|"no"| L2{"Transient state or occlusion?"}
  L3 -->|"no"| L2
  L2 -->|"yes"| ESC["Warn and request support sensitivity"]
  L2 -->|"no"| AVAIL["Publish AVAILABLE"]
  TD --> MRM{"Recovery inside calibrated window?"}
  MRM -->|"no"| MRMO["Request MRM through ECU-AD-ADS"]
```

```mermaid
sequenceDiagram
  participant INF as "DMS-GazeInfer"
  participant AVA as "DMS-Availability"
  participant HMI as "HPC-COCKPIT HMI"
  participant DC as "ECU-AD-DC"
  participant ADS as "ECU-AD-ADS"
  participant ISL as "SAFETY-ISLAND"
  participant EDR as "ECU-SY-EDR"
  INF->>AVA: "Unresponsive state with high confidence"
  AVA->>AVA: "Check dual-inverted enable and criteria bitmap"
  AVA->>HMI: "Distinct urgent warning within 1 s"
  HMI-->>AVA: "Warning actuator acknowledgement"
  AVA->>DC: "Emergency Function and sensitivity request"
  AVA->>ADS: "Driver unavailable and transition demand"
  AVA->>EDR: "DARS unavailable event with timestamp"
  Note over INF,ISL: "Fault injection: supply watchdog expiry"
  INF-->>AVA: "No publication for 50 ms"
  AVA->>AVA: "Dual-inverted enable forced to fail-safe"
  AVA->>ISL: "UNAVAILABLE and MRM supervision request"
  AVA->>EDR: "DMS fault and transition demand reason"
```

```mermaid
stateDiagram-v2
  state "AVAILABLE two criteria satisfied" as AVAIL
  state "WARN transient escalation" as WARN
  state "SUPPORT sensitivity intervention active" as SUP
  state "UNAVAILABLE transition demand" as UNAV
  state "MRM_REQUEST handover expired" as MRM
  state "FAIL_SAFE internal fault" as FS
  state "SERVICE diagnostics and calibration" as SVC
  [*] --> AVAIL
  AVAIL --> WARN : "long distraction VATS phone or occlusion"
  WARN --> SUP : "within 1 s of off-road glance"
  SUP --> AVAIL : "state ended plus 2 s debounce"
  AVAIL --> UNAV : "criteria below two or non-transient state"
  WARN --> UNAV : "unresponsive after warning"
  UNAV --> AVAIL : "driver response inside window and criteria restored"
  UNAV --> MRM : "window expired without response"
  AVAIL --> FS : "watchdog E2E or dual-inverted mismatch"
  WARN --> FS : "actuator fault and no acknowledgement"
  FS --> UNAV : "force transition demand"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> AVAIL : "fault cleared and signed calibration committed"
```

### 6.4 SWC-4: `DMS-PrivacyGate` — Raw-Frame Confinement, Security and Diagnostics

**Responsibility.** Enforce the G5 privacy boundary, authenticate diagnostic and calibration access, verify SecOC/MACsec freshness on external messages and log security events without exposing cabin imagery.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `RawFrameAccessRequest`, `ServiceRequest` | Internal authorization token, SOME/IP/DoIP request | Role whitelist + HSM challenge |
| IN | `SecurityToken`, `OTA_SlotHash`, `VariantManifest` | `0x29` token, SHA-256, signed manifest | HSM verification + freshness |
| OUT | `AccessGrant`, `DerivedStateOnly` | Token, numeric state without pixels | Enforced by partition memory protection |
| OUT | `SecurityEventLog`, `PrivacyGateStatus` | Audit record, OK/QUARANTINED | MACsec to `ECU-SY-DEM` |

**Scheduling and calibration.** Event-triggered `RE_PrivacyGate` on every frame-buffer access plus 100 ms periodic freshness/key check *(illustrative)*; WCET 2 ms *(illustrative)*. Calibrations: role whitelist, SecOC freshness window *(assumption)*, key-rotation interval *(assumption)*, transient buffer retention TTL *(assumption)*.

**Failure modes and DTC/UDS.** Unauthenticated buffer read `U1A40` *(illustrative)*, replayed or stale service frame `U1A41` *(illustrative)*, invalid signature/model/slot hash `U1A42` *(illustrative)*, privilege escalation attempt `U1A43` *(illustrative)*. Failure quarantines the requesting source, locks the raw buffer and logs a UN R155 security event.

```mermaid
flowchart LR
  REQ["Access or diagnostic request"] --> AUTH["HSM signature and 0x29 role check"]
  FR["SecOC and MACsec freshness"] --> AUTH
  SLOT["OTA slot and variant manifest"] --> AUTH
  AUTH -->|"authorised"| TOK["Issue scoped access token"]
  AUTH -->|"denied or replay"| QUAR["Quarantine source and lock raw buffer"]
  TOK --> REL["Derived numeric state only"]
  QUAR --> LOG["Security event log over MACsec"]
  QUAR --> DTC["Dem U1A40 to U1A43"]
```

```mermaid
flowchart TD
  REQ["Request received"] --> ROLE{"Role in whitelist?"}
  ROLE -->|"no"| DENY["Deny and set U1A40 or U1A43"]
  ROLE -->|"yes"| FRESH{"Signature and freshness valid?"}
  FRESH -->|"no"| DENY
  FRESH -->|"yes"| PIX{"Request asks for raw pixels?"}
  PIX -->|"yes"| LOCK["Refuse egress and keep buffer in G5 partition"]
  PIX -->|"no"| SCOPE{"Token scope covers derived field?"}
  SCOPE -->|"no"| DENY
  SCOPE -->|"yes"| GRANT["Grant and audit log"]
  LOCK --> DENY
```

```mermaid
sequenceDiagram
  participant TST as "Diagnostic tester DoIP"
  participant PRV as "DMS-PrivacyGate"
  participant HSM as "HSM key store"
  participant RAW as "Restricted frame buffer"
  participant DEM as "ECU-SY-DEM"
  TST->>PRV: "0x29 SecurityAccess request seed"
  PRV->>HSM: "Generate challenge and verify role"
  HSM-->>PRV: "Signed token and role level"
  PRV-->>TST: "Seed then authentication granted"
  TST->>PRV: "0x22 read derived DID and attempted raw-frame read"
  PRV->>RAW: "Check partition egress policy"
  PRV-->>TST: "Derived numeric state returned raw frame denied"
  Note over TST,DEM: "Fault injection: replayed seed response"
  TST-->>PRV: "Stale authentication token"
  PRV->>DEM: "Set U1A41 and log security event"
```

```mermaid
stateDiagram-v2
  state "LOCKED default deny" as LOCK
  state "AUTHENTICATE challenge and signature" as AUTH
  state "GRANT scoped derived access" as GRANT
  state "AUDIT security event logging" as AUDIT
  state "QUARANTINE source locked" as QUAR
  [*] --> LOCK
  LOCK --> AUTH : "authorised service or internal token"
  AUTH --> GRANT : "signature freshness and role valid"
  AUTH --> QUAR : "replay or invalid signature"
  GRANT --> LOCK : "token expired or access complete"
  QUAR --> AUDIT : "log UN R155 security event"
  AUDIT --> LOCK : "buffer locked and source isolated"
  QUAR --> LOCK : "authenticated reset and key refresh"
```

---

## 7. Consolidated DTC / UDS and Calibration Ledger

| DTC *(illustrative numbering, aligned to D3 `U1A10`–`U1A3F`)* | SWC owner | Fault condition | Default reaction | UDS service / DID / RID |
|---|---|---|---|---|
| `U1A10` | `DMS-NIRCapture` | Link CRC or E2E counter error | 3-cycle debounce then source quarantine | `0x19`, `0x22` frame counter |
| `U1A11` | `DMS-NIRCapture` | Frame timeout >100 ms *(illustrative)* | Fail-safe UNAVAILABLE | `0x19`, `0x31` link self-test |
| `U1A12` / `U1A13` | `DMS-NIRCapture` | LED open/short or sensor over-temperature | Exposure derate then quarantine | `0x22` LED current and sensor temperature |
| `U1A14` | `DMS-NIRCapture` | Intrinsics or exposure-table checksum invalid | Load golden calibration slot | `0x2E` under `0x29`, `0x31` checksum RID |
| `U1A20`..`U1A24` | `DMS-GazeInfer` | Confidence collapse, non-finite value, stale input, model-hash mismatch, SOTIF glare | State `UNKNOWN`, zero availability contribution | `0x19`, `0x22` confidence and model hash |
| `U1A30`..`U1A34` | `DMS-Availability` | Stale classification, criteria conflict, warning actuator fault, dual-inverted mismatch, watchdog/E2E loss | Force `UNAVAILABLE`, transition demand / MRM request | `0x19`, `0x22` DARS criteria vector |
| `U1A40`..`U1A43` | `DMS-PrivacyGate` | Unauthenticated read, replay, invalid OTA/model signature, privilege escalation | Lock raw buffer, quarantine source, security log | `0x29`, `0x19`, `0x22` security event counter |

Calibration and parametric evidence ledger:

| Parameter | Value | Source / status |
|---|---|---|
| Long distraction glance | 3–4 s single off-road gaze after 4 s on-road gaze | Sourced: Euro NCAP Driver Engagement v1.2 Sec. 1.2.1, accessed 2026-12-26 |
| Short distraction VATS | 10 s cumulative off-road within 30 s | Sourced: Euro NCAP v1.2 Sec. 1.2.2 |
| Drowsiness threshold | KSS >7 at the latest, or equivalent risky-sleepiness metric; functional from 50 km/h, <=10 min learning | Sourced: Euro NCAP v1.2 Sec. 1.3.2 |
| Microsleep / sleep / unresponsive | 1–2 s closure / >=3 s closure / >=6 s closure or no return within 3 s after warning | Sourced: Euro NCAP v1.2 Sec. 1.3.3–1.3.5 |
| Emergency Function timing | Distinct warning <1 s, EF <=5 s after warning, 12–13 s from eyes-off-road | Sourced: Euro NCAP v1.2 Sec. 1.4.3.3 |
| Forward Support Sensitivity | >=200 ms FCW/AEB trigger-time difference; activation <=1 s | Sourced: Euro NCAP v1.2 Sec. 1.4.3.1 |
| Occlusion notification | <=10 s visual/auditory notice; repeat visual permanently or every 10 min | Sourced: Euro NCAP v1.2 Sec. 1.1.1.2 |
| Driver Engagement points | 25 Driver Monitoring of 30 Driver Engagement | Sourced: Euro NCAP v1.2 Scoring |
| DARS availability | Presence plus >=2 independent criteria over last 30 s; 10 s ALKS transition demand | Sourced: UNECE UN R157 press release and ALKS summary, accessed 2026-12-26 |
| Driver population / noise variables | Age 16–80, stature AF05–AM95, Fitzpatrick 1–6, eyelid aperture 6.0–12.0 mm, 1–100,000 lux | Sourced: Euro NCAP v1.2 Sec. 1.1.1 |
| DMS power, FTTI, cycles, DTC codes | 2–4 W, 150 ms FTTI, 20/50 ms cycles, `U1A10`–`U1A43` | *(illustrative)* / *(assumption)* as marked in body |

---

## 8. Working Concept

**Nominal L2 journey.** At journey start DMS defaults ON; `DMS-NIRCapture` acquires NIR frames behind the G5 privacy partition and emits face/eye landmarks with gPTP timestamps; `DMS-GazeInfer` fuses gaze, head pose and PERCLOS with speed/steering entropy; `DMS-Availability` issues graduated visual plus haptic/audible warnings under ISO 15005 dialogue principles and requests Forward/Lane Support Sensitivity changes rather than direct actuation. Raw pixels never leave the restricted partition; `DMS-PrivacyGate` returns derived numeric state only.

**L3 ALKS handover.** With `ALKSActive` and valid ODD, `DMS-Availability` builds a 30 s two-criteria availability vector combining DMS observations with driver-exclusive control inputs and seat-belt presence. On unavailability it emits a transition demand to `ECU-AD-ADS` and an independent fail-safe unavailable signal to `SAFETY-ISLAND`; non-driving displays are suspended and DSSAD records the event. If the driver does not resume inside the OEM-calibrated window *(assumption)*, `ECU-AD-ADS` escalates to MRM with `SAFETY-ISLAND` supervision.

**Degradation and safe state.** Glare, eyewear, mask or model-confidence loss moves the ECU to DEGRADED_OCCLUSION with a <=10 s driver notice; persistent frame loss, E2E failure, dual-inverted mismatch or watchdog expiry forces `UNAVAILABLE` within the 150 ms *(assumption)* FTTI, sets the source DTC and holds the transition demand. The DMS never asserts `AVAILABLE` on an unknown or faulty input.

---

## Reality Cross-Check

- **Regulatory and rating pressure is real and dated.** Euro NCAP Driver Engagement Protocol v1.2 (implementation 1 January 2026, version July 2026) makes Driver Monitoring worth 25 of 30 Driver Engagement points, covering transient distraction/phone use and non-transient impairment, microsleep, sleep and unresponsive states; fitment is required for a five-star rating under the expanded 2026 Driver Engagement Protocol. UN R157 ALKS mandates a Driver Availability Recognition System checking presence plus availability with at least two criteria over 30 s, a 10 s transition period and DSSAD event recording. These are cited in Sec. 3 and Sec. 7 rather than invented.
- **Catalogue vs production reality.** The master catalogue allocates `ECU-AD-DMS` as one ASIL-B *(illustrative)* HPC partition on `HPC-COCKPIT`. In production, the NIR front-end is commonly a supplier-certified sensor/SEooC module with its own face/landmark outputs, while warning escalation and ALKS availability arbitration sit in the OEM domain controller; this is why G5 is the primary placement gate and why this dossier splits front-end capture from availability arbitration. No single production vehicle implements the full 22-ID D3 superset as 22 metal ECUs (D3 domain Reality Cross-Check).
- **ASIL boundary tension.** A pure ASIL-B *(illustrative)* DMS cannot by itself justify suppressing an L3 transition demand. The dossier therefore treats every internal DMS fault as fail-safe `UNAVAILABLE` and routes availability/transition-demand status across an E2E-protected, FFI-isolated interface to `ECU-AD-ADS` and `SAFETY-ISLAND` (ASIL-D *(illustrative)*), consistent with `REQ-AD-SAF-004`, `REQ-AD-SAF-007`. The ASIL decomposition and FTTI numbers remain *(assumption)* pending OEM HARA.
- **Safety vs intended functionality.** ISO 21448:2022 SOTIF covers correct-but-insufficient perception under glare, skin-tone, eyewear and posture variation; ISO 26262 covers random/systematic E/E faults. Euro NCAP noise-variable ranges (1–100,000 lux, Fitzpatrick 1–6, AF05–AM95, 6.0–12.0 mm eyelid aperture) are used as the SOTIF validation envelope, while DTC/Dual-inverted/E2E mechanisms cover functional-safety faults.
- **HMI and privacy constraints.** ISO 15005:2017 governs driver-in-motion dialogue management; Euro NCAP forbids momentary single-push deactivation and user-adjustable sensitivity. Privacy law and cabin HMI sharing require raw-frame confinement behind the G5 partition; this dossier specifies derived-feature-only egress, which is an architectural assumption *(assumption)* rather than a quoted statutory clause.
- **Open calibration ledger.** OEM-specific transition-demand window, PERCLOS/KSS mapping curve, gaze-zone polygons, SecOC freshness window, key rotation interval, W/B hardware budgets, DTC hex allocations and test coverage targets are marked *(assumption)* / *(illustrative)* and must be closed with vehicle-level HARA, TARA, optical eye-safety certification and Euro NCAP SD-201 dossier evidence.

---

## References

**Primary standards and public regulations (all accessed 2026-12-26):**

- UNECE press release — UN Regulation No. 157 ALKS milestone, Driver Availability Recognition System, presence and >=2 availability criteria over 30 s, DSSAD: https://unece.org/transport/press/un-regulation-automated-lane-keeping-systems-milestone-safe-introduction-automated — accessed 2026-12-26.
- UNECE — UN Regulation No. 157 Amendment 4 official text (ALKS safety requirements, transition demand, HMI, DSSAD data elements): https://unece.org/sites/default/files/2024-07/R157am4e_1.pdf — accessed 2026-12-26.
- UNECE press release — UN R157 ALKS extended to trucks, buses and coaches, driver availability recognition for heavy vehicles: https://unece.org/sustainable-development/press/un-regulation-automated-lane-keeping-systems-alks-extended-trucks — accessed 2026-12-26.
- Euro NCAP — Safe Driving Driver Engagement Protocol v1.2, July 2026 (scoring, general requirements, noise variables, transient/non-transient states, warning and intervention timing): https://cdn.euroncap.com/cars/assets/Euro_NCAP_Protocol_Safe_Driving_Driver_Engagement_v1_2_ebce03a443.pdf — accessed 2026-12-26.
- Euro NCAP — Safe Driving protocols and technical bulletins index: https://www.euroncap.com/safe-driving/ — accessed 2026-12-26.
- Euro NCAP — Technical Bulletin SD 202 Driver Monitoring Test Procedure v1.2: https://cdn.euroncap.com/cars/assets/SD_202_Driver_Monitoring_Test_Procedure_v1_2_d3420cb629.pdf — accessed 2026-12-26.
- ISO 15005:2017 — Road vehicles, ergonomic aspects of transportation and control systems, dialogue management principles and compliance procedures: https://www.iso.org/standard/69238.html — accessed 2026-12-26.
- ISO/TC 22/SC 32 catalogue — ISO 26262:2018 functional safety and ISO 21448 SOTIF: https://www.iso.org/committee/5383636/x/catalogue/p/1/u/1/w/0/d/0 — accessed 2026-12-26.
- SOTIF / ISO 21448 scope and relationship to ISO 26262: https://www.dspace.com/en/pub/home/applicationfields/portfolio/iso_21448_sotif.cfm — accessed 2026-12-26.
- ISO 26262 vs ISO 21448 SOTIF vs ISO/SAE 21434 boundary analysis: https://iotdigitaltwinplm.com/iso-26262-vs-sotif-iso-21448-vs-iso-sae-21434-functional-safety-intended-functionality-and-cybersecurity-compa — accessed 2026-12-26.

**Repository baseline (published, relative links):**

- [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
- [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)
- [01d handbook](../README.md)
- [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)
- [D3 domain V-Model derivation](../domains/03-adas-autonomous-driving.md)

