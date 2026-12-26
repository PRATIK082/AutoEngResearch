# Feature Specification 107 — ADAS/ADS ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Feature Branch**: `107-adas-odd-dssad-sotif`  
**Created**: 2026-12-26  
**Status**: Approved  
**Spec Kit**: GitHub Spec Kit 1.5.1 (`specify`) + `spec-kit-v-model` v0.7.2 extension (both local-only toolchain installations, referenced here as plain code, never linked)  
**Domain**: D3 ADAS & Autonomous Driving with D2 Chassis/Braking, D7 Zonal/HPC and D8 Safety/Cyber interfaces  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Deep Research Protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D3 domain derivation](../../domains/03-adas-autonomous-driving.md) · [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md) · [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md) · [D8 web-evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md) · [Missing ECU discovery §2–§3](../../audits/missing-ecu-discovery.md)

**Companion artifacts**: [plan.md](./plan.md) · [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

---

## 1. Feature Goal and Production Boundary

This feature specifies the system-level supervision, regulatory evidence and fallback boundary that no single 153-ID census entry owns: **ISO 34503:2023 operational design domain (ODD) boundary monitoring**, **ISO 21448:2022 SOTIF trigger-condition and unknown-unsafe scenario handling**, **UN R157 Rev.1 clause 8 Data Storage System for Automated Driving (DSSAD)** occurrence recording separated from **49 CFR 563.5–563.9 / UN R160** crash Event Data Recorder (EDR) logging, and the **decisive split between production L2+ fail-silent behaviour and forward-looking L3/L4 fail-operational minimum-risk manoeuvre (MRM)**.

**Decisive production boundary (read first):**
- **Production L2+ ADAS is ASIL-D fail-silent without actuator redundancy.** On ODD exit, SOTIF insufficiency or compute/supervision fault, the domain path cancels its request and retains driver control; it does **not** execute an automated hands-off MRM. *(assumption pending OEM HARA and production validation)*
- **L3/L4 fail-operational behaviour (dual-compute diversity, independent `SAFETY-ISLAND` evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM) is forward-looking** and conditional on OEM HARA, ISO 26262-9:2018 Clause 5 decomposition and dependent-failure analysis (DFA), ISO 21448:2022 SOTIF acceptance and UN R157 Rev.1 type approval for the declared ALKS ODD. No production L3/L4 certification claim is made.
- **DSSAD and EDR are evidence functions with no actuator authority.** They consume E2E-protected occurrence and crash signals, seal or latch non-volatile records, and expose read-only authenticated retrieval. They never write to `ECU-SY-SAFE` state, `ECU-AD-CTRL` requests or D2 brake/steer command paths.
- **Canonical catalogue status:** `ECU-AD-ODD` (Wave B rank 7, P0) and `ECU-AD-DSSAD` (Wave B rank 6, P0) are proposed additions from [missing-ecu-discovery §2.1 and §3](../../audits/missing-ecu-discovery.md), not rows in the frozen 153-ID census; their companion dossiers are [`ecu-ad-odd.md`](../../ecus/ecu-ad-odd.md) and [`ecu-ad-dssad.md`](../../ecus/ecu-ad-dssad.md). `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias only, not a 154th ID.

**Canonical ECU anchor set (153-ID census plus two P0 Wave B proposals):**

| Canonical ID / Host | Census role | Role in this feature |
|---|---|---|
| `ECU-AD-ODD` *(Wave B P0, provisional)* | ODD / SOTIF Monitor & MRM Supervisor vECU | ISO 34503 ODD boundary evaluation, ISO 21448 trigger-condition and unknown-unsafe monitoring, AEBS/ADS arbitration and MRM initiation |
| `ECU-AD-DSSAD` *(Wave B P0, provisional)* | Data Storage System for Automated Driving vECU | UN R157 Rev.1 clause 8 ADS occurrence capture, HSM-sealed append-only occurrence log, FIFO overwrite, authenticated read-only retrieval |
| `ECU-AD-ADS` | Automated Driving HPC (L3/L4 fail-operational), `HPC-ADAS` | Dual-channel diversity supervision, transition demand, ODD-exit and severe-failure MRM coordination |
| `ECU-AD-PLN` | Motion Planning / Behaviour vECU, `HPC-ADAS` | Bounded trajectory and target stop-area selection under ODD constraints; request cancellation on ODD invalid |
| `ECU-AD-SF` | Sensor Fusion vECU, `HPC-ADAS` | ISO 23150 / `ara::adi::sensoritf` sensor performance, health and calibration aggregation, degraded-perception bitmask |
| `ECU-AD-CTRL` | ADS Vehicle Control / Fail-Operational vECU, `HPC-ADAS` + `SAFETY-ISLAND` | Independent envelope check and E2E/SecOC-guarded request forwarding; island-side fallback evaluation |
| `ECU-SY-SAFE` | Safety Supervisor / Watchdog & Fail-Safe ECU, `SAFETY-ISLAND` | Heartbeat supervision, dual-inverted safe-state storage, hard-wired safe-state gate and evidence hook |
| `ECU-SY-EDR` | Vehicle Data Recorder / Event Data Recorder, `SAFETY-ISLAND` | 49 CFR 563 / UN R160 pre-crash circular capture and write-once crash-event latch in a separate NVM partition |
| `HPC-ADAS` | ADAS / Automated Driving HPC (upper) | Primary ASIL-D partition host, SEooC assumptions of use and FFI boundary |
| `SAFETY-ISLAND` | Independent local safety ECU (canonical host token) | Independent supply, clock, CAN FD and sealed-NVM plane for `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` |
| `ECU-CH-BBW` | Brake-by-Wire ECU, `SAFETY-ISLAND` | Primary friction brake authority; D2 arbitrates all requests |
| `ECU-CH-EPS` | Electric Power Steering ECU, `SAFETY-ISLAND` | Bounded steering assist and driver-override priority; passive-safe on rejection |

**Out of scope:** sensor ASIC/RF front-end design, mechanical hydraulic fallback, cloud fleet analytics, personalisation/HMI look-and-feel, and certification of any production L3/L4 feature. See [Reality Cross-Check](#reality-cross-check) for the calibration ledger.

---

## 2. Regulatory and Standards Anchors (accessed 2026-12-26)

| Anchor | Normative use in this feature | Primary URL |
|---|---|---|
| ISO 21448:2022 (SOTIF) | Absence of unreasonable risk due to functional insufficiencies with **no E/E fault**; ODD (3.21), triggering conditions (7.3.3), known-unknown and unknown-unsafe handling through conservative ODD restriction, scenario-based verification and acceptance criteria (7.4); explicitly excludes ISO 26262 faults, cybersecurity threats and some sensor-technology hazards | `https://www.iso.org/standard/77490.html` · sample `https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf` |
| ISO 34503:2023 / ISO 34505:2025 | Hierarchical ODD taxonomy (scenery, environmental, dynamic, vehicle, task and driver-state attributes) and scenario-based test-case generation/evaluation for functional safety and SOTIF | `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` |
| UN R157 Rev.1 (01 series), clause 8 and §§5.4–5.5 | DSSAD ADS occurrence recording, data elements, access control and finite storage overwritten first-in-first-out once limits are reached (§8.4.2, corpus-recorded); transition-demand escalation latest 4 s (5.4.3.2), immediate severe-failure MRM (5.4.4.1.1), deceleration aim <=4.0 m/s² and hazard lights at MRM start (5.5.2), standstill, deactivation and restart lock after a new engine start/run cycle (5.5.4–5.5.5); earliest 10 s MRM after transition demand from 00-series text | `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` · `https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2` |
| UN R152 Supplement 6 to 02 series (WP.29 199th session, 2026; entry into force pending) | Draft paras 5.4.4.1–5.4.4.3: AEBS deactivated on ADS activation, no AEBS activation while ADS active, automatic reactivation on ADS deactivation; 12-month transition allowance (12.3.3) | `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` |
| ISO 23150-1/-2/-20:2026 and AUTOSAR AP `ara::adi::sensoritf` | Logical sensor-to-fusion interfaces; -20 defines sensor performance, health and calibration information and common sensor input interfaces; `CapabilityVector`, `SensorPerformanceService`, `SensorHealthInformationService`, `SensorExternallyDisturbed` | `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` |
| 49 CFR 563.5–563.9 | `563.5` definitions of Event, EDR and Capture; `563.7 Table I` longitudinal delta-V `0–250 ms` or End of Event Time + `30 ms` at `100 samples/s`, pre-crash speed/throttle/service brake `-20 to 0 s` at `10 samples/s` (phase-in footnote `-5.0 to 0 s` at `2 samples/s` for vehicles manufactured before 1 September 2031), belt status and airbag warning lamp at `-1.0 s`, multi-event count and "complete file recorded"; `563.8 Table III` ranges/resolutions; `563.9(a)` locking deployment-event memory against future overwriting | `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.7` · `https://www.ecfr.gov/current/title-49/section-563.8` · `https://www.ecfr.gov/current/title-49/section-563.9` |
| UN R160 01 series + GRSG EDR alignment | Trigger thresholds: longitudinal/lateral velocity change **>8 km/h within 150 ms or less**, non-reversible occupant restraint activation, vulnerable-road-user secondary safety system activation where fitted; non-volatile buffer for at least three events where manufacturer so decides | `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` · `https://unece.org/sites/default/files/2021-11/ECE-TRANS-WP.29-GRSG-2021-32e.pdf` |
| ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 | ASIL decomposition `ASIL D -> ASIL B(D) + ASIL B(D)`, `ASIL C(D) + ASIL A(D)` or `ASIL D(D) + QM(D)`; clause 5.4.4 self-compliance of each decomposed requirement, 5.4.5 unchanged random-hardware-failure evaluation, 5.4.9 / Figure 2 decomposition, Clause 7 dependent-failure analysis and freedom from interference | `https://www.iso.org/standard/68391.html` · sample `https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf` |
| ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm | Distinct `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate/challenge-response, de-authentication, verify certificates, proof of ownership, role verification); UDS `0x10`/`0x19`/`0x22`/`0x31`/`0x84`/`0x85`, P2Server 50 ms and P2* 5000 ms *(standard defaults)*; ISO 13400-2:2025 DoIP transport | `https://www.iso.org/standard/87962.html` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/87961.html` |
| AUTOSAR FO R24-11 E2E / TSN | E2E Profile 5 explicit 8-bit counter, 16-bit CRC polynomial `0x1021`, implicit 16-bit DataID; E2E protects periodic/semi-periodic data and provides **detection only**; TSN `gPTP` / 802.1AS, Qbv/Qci/FRER and MACsec | `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` |
| ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series | TARA, CSMS and SUMS; UN R155 Annex 5 log-integrity and diagnostic-authorisation threats; UN R156 01 series (in force 2026-06-04) dedicated per-approval RXSWIN, anti-manipulation/readability and rollback | `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` · `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf` |

---

## 3. Use-Case Catalogue (`UC-ODS-*`)

| Use case | Title and narrative | Primary canonical IDs | Preconditions | Successful outcome | Failure / safe-state path | Anchor |
|---|---|---|---|---|---|---|
| `UC-ODS-001` | Nominal ODD boundary evaluation against a signed ISO 34503 taxonomy instance using map, TSR, sensor health and driver-state attributes | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`, `HPC-ADAS` | Signed ODD catalogue, gPTP lock, calibrated sensors | `ODDStatus = VALID` published with element bitmask; bounded planning proceeds | Missing or stale attribute -> `ODDStatus = INVALID`, L2+ cancel request, L3 transition demand | ISO 34503:2023; ISO 21448:2022 3.21 |
| `UC-ODS-002` | SOTIF known-unknown trigger condition: glare, dirt, occlusion or adverse weather detected via ISO 23150-20 sensor performance/health interfaces | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS` | Minimum redundant sensor set declared for ODD | Affected source quarantined, ODD narrowed, `SOTIFTriggerMask` published | Below minimum set -> ODD exit; no private degradation flag | ISO 21448:2022 7.3.3; ISO 23150-20:2026 |
| `UC-ODS-003` | SOTIF unknown-unsafe scenario (novel roadworks layout or unusual road user misclassified with **no E/E fault**): cross-modality plausibility and conservatism gate | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS` | Two independent modalities and confidence calibration available | Unresolved disagreement suppresses unsafe request and forces conservative ODD restriction | Residual unknown-unsafe risk -> L2+ fail-silent cancellation; L3 transition demand then MRM | ISO 21448:2022 7.4; ISO 34505:2025 |
| `UC-ODS-004` | Planned ODD boundary approach: early transition demand, driver handover and escalation | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-DSSAD` | L3 ALKS variant active inside declared ODD | Driver resumes; ADS deactivates cleanly; DSSAD seals demand/deactivation pair | Escalation latest 4 s (5.4.3.2), MRM earliest 10 s after demand start | UN R157 Rev.1 5.4.2–5.4.4 |
| `UC-ODS-005` | Severe failure and unresponsive driver: L2+ fail-silent cancellation vs L3 fail-operational MRM to standstill | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | Variant gate resolves L2+ or L3; island alive | L2+ cancels request and returns to driver; L3 executes severe-failure immediate MRM (5.4.4.1.1), <=4.0 m/s² aim, hazard lamps, standstill, restart lock | Island or both brake channels lost -> `ECU-SY-SAFE` hard-wired safe-state gate and EDR latch | UN R157 Rev.1 5.4.4.1.1, 5.5.2, 5.5.4–5.5.5; ISO 26262-9:2018 |
| `UC-ODS-006` | DSSAD ALKS activation and deactivation occurrence capture, gPTP/StbM timestamping and HSM seal-chain append | `ECU-AD-DSSAD`, `ECU-AD-ADS`, `ECU-SY-SAFE`, `SAFETY-ISLAND` | Signed DSSAD manifest, valid timebase, independent island supply | Sealed activation/deactivation pair with monotonic sequence and digest chain | Seal or timebase failure -> fail-closed recording, `DEGRADED_RECORDING` flag and DTC; no control effect | UN R157 Rev.1 clause 8 |
| `UC-ODS-007` | DSSAD transition-demand, driver-availability and MRM occurrence chain with FIFO overwrite at saturation | `ECU-AD-DSSAD`, `ECU-AD-ODD`, `ECU-AD-CTRL` | Finite sealed NVM partition full *(assumption)* | Oldest occurrence overwritten per §8.4.2 while digest chain remains verifiable, RXSWIN mapping preserved | Sequence discontinuity or counter rollback -> halt output, integrity DTC, preserve last valid sealed prefix | UN R157 Rev.1 §8.4.2 |
| `UC-ODS-008` | EDR crash capture and write-once latch with correlation to DSSAD ADS occurrence identifier | `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-CH-SRS`, `ECU-SY-SAFE` | Trigger >8 km/h in <=150 ms or restraint deployment | Pre-crash `-20 to 0 s` capture plus `0–250 ms` delta-V; 49 CFR 563.9 lock; DSSAD cross-reference | EDR storage fault -> DSSAD recording unaffected and vice versa (separate NVM partition) | 49 CFR 563.5–563.9; UN R160 |
| `UC-ODS-009` | Authenticated read-only forensic retrieval of DSSAD sealed bundle and EDR read-only DID | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-DEM` | Vehicle at standstill, authorised tester with `0x29` Authentication or hardened `0x27` fallback | Read-only sealed DSSAD bundle with chain-of-custody digest plus EDR crash record | Missing/failed auth -> NRC `0x33`/`0x34`, security event logged, records unchanged | UN R157 Rev.1 clause 8; ISO 14229-1:2026 |
| `UC-ODS-010` | Independent safety supervisor heartbeat loss, dual-inverted state mismatch and evidence latch | `ECU-SY-SAFE`, `ECU-AD-CTRL`, `ECU-SY-EDR`, `ECU-AD-DSSAD` | Independent supply, clock and hard-wired gate alive | Gate asserts within FTTI, MRM reason and decision hash latched in both recorders | Supervisor internal fault -> hardware-default safe-state gate asserted | ISO 26262-9:2018 Clause 7; `REQ-SY-SAFE-001..003` |
| `UC-ODS-011` | ISO 26262-9:2018 Table 1 decomposition and DFA for shared island power, clock and NVM across `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` | DFA and SEooC assumptions of use closed | `ASIL B(D) + ASIL B(D)` *(illustrative)* with independent evidence path | Independence not proven -> both channels inherit ASIL-D; shared NVM fault -> gate and recorders degraded together | ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.9, Clause 7 |
| `UC-ODS-012` | AEBS/ADS mutual-exclusion interlock and driver-availability escalation | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-DMS`, `ECU-AD-CA`, `ECU-CH-VDC` | Both AEBS and ADS installed; DMS is one input only (G12) | AEBS deactivated during ADS activation and auto-reactivated on deactivation; escalation on driver unavailability | Conflicting brake commands suppressed by single authority gate | UN R152 Supp 6 draft 5.4.4.1–5.4.4.3; D3 G6/G12 |
| `UC-ODS-013` | Security negative suite: forged `ODDStatus = VALID`, spoofed occurrence, seal-chain tamper, forged MRM inhibit and UDS authentication bypass | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-NW-FW` | HSM keys, SecOC freshness counters and MACsec provisioned | Forged or replayed frames and unauthorized retrieval rejected; security event logged | Flood rate-limited without safety-heartbeat jitter; MRM inhibit impossible | ISO/SAE 21434; UN R155 [2025/5] |
| `UC-ODS-014` | Diagnostics, signed ODD variant manifest, UN R156 RXSWIN gating and golden A/B slot rollback | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-DCM`, `ECU-SY-OTA`, `ECU-SY-UCM` | Tester authenticated, golden A/B slot present | DoIP/UDS conformance, RXSWIN readback, campaign deferred while MRM active | Tampered ODD catalogue or manifest -> fail-silent ADAS gate; failed boot confirmation -> golden slot rollback | UN R156 01 series; ISO 14229-1:2026 |

---

## 4. Requirements (All 8 Mandatory Types)

Numeric values are *(illustrative)* or *(assumption)* unless the cited primary source is named in the requirement or in [Section 2](#2-regulatory-and-standards-anchors-accessed-2026-12-26). Priority P0 = safety/regulatory gate, P1 = required, P2 = supporting.

### 4.1 Functional Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-FUN-001` | `ECU-AD-ODD` shall evaluate a signed ISO 34503:2023 ODD taxonomy instance against map/TSR attributes, environmental conditions, ISO 23150-20 sensor performance/health, vehicle state and driver availability, and publish `ODDStatus` plus a per-attribute validity bitmask to `ECU-AD-PLN`, `ECU-AD-ADS` and `ECU-AD-DSSAD`. | ASIL-D *(illustrative)* / SOTIF / P0 | `ATP-ODS-001`, `STP-ODS-001`, `ITP-ODS-001` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`, `HPC-ADAS`; `UC-ODS-001` |
| `REQ-ODS-FUN-002` | `ECU-AD-ODD` and `ECU-AD-SF` shall aggregate `SensorPerformanceService`, `SensorHealthInformationService`, `SensorCalibrationInterface` and ADI `CapabilityVector`, maintain a `SOTIFTriggerMask` of ISO 21448:2022 triggering conditions, and quarantine degraded sources against the declared minimum sensor set. | ASIL-D *(illustrative)* / SOTIF / P0 | `ATP-ODS-002`, `STP-ODS-002`, `ITP-ODS-002`, `UTP-ODS-001` | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS`; `UC-ODS-002` |
| `REQ-ODS-FUN-003` | `ECU-AD-DSSAD` shall capture UN R157 Rev.1 clause 8 ADS occurrences from `ECU-AD-ADS`, `ECU-AD-ODD`, `ECU-AD-CTRL` and `ECU-SY-SAFE`, attach StbM/gPTP time and a monotonic sequence number, append an HSM-sealed record to an append-only occurrence log, apply FIFO overwrite on saturation and expose only an authenticated read-only retrieval path. | ASIL-D / SEC *(illustrative)* / P0 | `ATP-ODS-006`, `ATP-ODS-007`, `STP-ODS-006`, `ITP-ODS-008` | `ECU-AD-DSSAD`, `ECU-AD-ADS`, `ECU-AD-ODD`, `SAFETY-ISLAND`; `UC-ODS-006`, `UC-ODS-007` |
| `REQ-ODS-FUN-004` | `ECU-SY-EDR` shall maintain a volatile pre-crash circular buffer and latch a write-once crash record in a NVM partition physically or logically separated from the `ECU-AD-DSSAD` FIFO region, lock deployment-event memory against overwriting and expose a correlated DSSAD occurrence reference without sharing a control-output path. | ASIL-D / SEC *(illustrative)* / P0 | `ATP-ODS-008`, `STP-ODS-007`, `ITP-ODS-009` | `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-SY-SAFE`, `SAFETY-ISLAND`; `UC-ODS-008` |
| `REQ-ODS-FUN-005` | The fallback arbiter shall enforce variant gating so production L2+ cancels automation requests on ODD invalidity, SOTIF insufficiency or supervision fault (fail-silent with driver control retained), while forward-looking L3 ALKS issues transition demand and, on driver non-response or severe failure, coordinates MRM through `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW` and `ECU-CH-EPS`. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-003`, `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS`; `UC-ODS-003`, `UC-ODS-004`, `UC-ODS-005` |

### 4.2 Performance / Timing Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-PRF-001` | `ECU-AD-ODD` taxonomy and trigger-condition evaluation shall complete within a <=20 ms cycle *(illustrative)* with ODD-exit detection and demand issuance within the <=100–150 ms vehicle FTTI *(illustrative)*; trigger debounce of 3 consecutive cycles *(illustrative)* shall prevent ODD flapping. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-001`, `STP-ODS-001`, `UTP-ODS-001` | `ECU-AD-ODD`, `HPC-ADAS`; `UC-ODS-001`, `UC-ODS-002` |
| `REQ-ODS-PRF-002` | `ECU-AD-DSSAD` shall timestamp and seal an occurrence within <=50 ms of event receipt *(illustrative)*, with seal digest computation <=10 ms *(illustrative)*, monotonic sequence increment and StbM/gPTP timebase alignment; timebase invalidity shall set a recording health flag and suppress false occurrence timestamps. | ASIL-D / SEC *(illustrative)* / P0 | `ATP-ODS-006`, `STP-ODS-006`, `UTP-ODS-004` | `ECU-AD-DSSAD`, `ECU-NW-TSYNC`, `SAFETY-ISLAND`; `UC-ODS-006` |
| `REQ-ODS-PRF-003` | `ECU-SY-EDR` shall meet 49 CFR 563.7 Table I capture requirements: longitudinal delta-V `0–250 ms` or End of Event Time + `30 ms` at `100 samples/s`, pre-crash indicated speed/throttle/service brake `-20 to 0 s` at `10 samples/s` *(phase-in `-5.0 to 0 s` at `2 samples/s` before 1 September 2031)*, belt status and airbag warning lamp at `-1.0 s`, and 49 CFR 563.8 Table III range/resolution limits. | ASIL-D / SEC *(sourced: 49 CFR 563.7 / 563.8)* / P0 | `ATP-ODS-008`, `STP-ODS-007`, `ITP-ODS-009` | `ECU-SY-EDR`, `SAFETY-ISLAND`; `UC-ODS-008` |
| `REQ-ODS-PRF-004` | For the forward-looking L3 ALKS variant, transition demand shall escalate latest 4 s (UN R157 Rev.1 5.4.3.2), MRM shall start earliest 10 s after transition-demand start *(00-series text)* or immediately on severe failure (5.4.4.1.1), deceleration aim shall be <=4.0 m/s² with hazard lights at MRM start (5.5.2), and standstill/deactivation/restart lock shall follow 5.5.4–5.5.5. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004`, `ITP-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-SAFE`; `UC-ODS-004`, `UC-ODS-005` |
| `REQ-ODS-PRF-005` | L2+ request cancellation after ODD exit or SOTIF veto shall complete within <=20 ms *(illustrative)*; the forward-looking L3 independent island sub-chain and primary-to-`ECU-CH-BBW-RED` brake switchover shall each complete within <=20 ms *(illustrative)* with no request torque gap. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-005`, `STP-ODS-004`, `STP-ODS-005`, `ITP-ODS-006` | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS`; `UC-ODS-005` |

### 4.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-SAF-001` | Because ISO 21448:2022 unknown-unsafe scenarios cannot be exhaustively enumerated, `ECU-AD-ODD` shall apply conservatism: unresolved cross-modality disagreement, out-of-distribution confidence, ODD attribute uncertainty or localisation insufficiency shall restrict the ODD, cancel L2+ requests and initiate transition demand or MRM for L3; residual risk shall be closed by ISO 34505:2025 scenario-based acceptance and field monitoring, never by an ASIL label alone. | ASIL-D *(illustrative)* + SOTIF / P0 | `ATP-ODS-003`, `STP-ODS-003`, `STP-ODS-008` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`; `UC-ODS-003`; `HAZ-ODS-002` |
| `REQ-ODS-SAF-002` | ODD/MRM supervision shall use an ISO 26262-9:2018 Table 1 decomposition tuple `ASIL B(D) + ASIL B(D)` *(illustrative, conditional on DFA)* between `HPC-ADAS` and `SAFETY-ISLAND`, satisfy clause 5.4.4 self-compliance of each path and 5.4.5 unchanged random-hardware-failure evaluation, and close dependent-failure evidence for shared power, clock, bus, NVM and key material across `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE`. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-011`, `STP-ODS-009`, `ITP-ODS-010` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`; `UC-ODS-011` |
| `REQ-ODS-SAF-003` | Production L2+ shall be fail-silent without automated MRM; forward-looking L3/L4 fail-operational MRM is permitted only when the signed variant gate, OEM HARA, DFA, SOTIF acceptance and UN R157 type approval for the declared ODD are closed. Physical brake/steer authority stays in D2 (`ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`) with `ECU-SY-SAFE` holding the independent hard-wired safe-state gate. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-005`, `ATP-ODS-010`, `STP-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS`; `UC-ODS-005`, `UC-ODS-010` |
| `REQ-ODS-SAF-004` | `ECU-AD-DSSAD` and `ECU-SY-EDR` shall preserve regulatory evidence integrity through an HSM-backed seal chain and independent NVM partitions: DSSAD finite storage may FIFO-overwrite oldest ADS occurrences (UN R157 Rev.1 §8.4.2), while EDR deployment-event memory shall be locked against overwriting (49 CFR 563.9(a)); neither recorder shall have an actuator output or safe-state write path. | ASIL-D / SEC *(illustrative)* / P0 | `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008`, `STP-ODS-006` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `SAFETY-ISLAND`; `UC-ODS-006`, `UC-ODS-007`, `UC-ODS-008` |
| `REQ-ODS-SAF-005` | While ADS is active, `ECU-AD-ODD` shall assert the AEBS/ADS mutual-exclusion interlock toward `ECU-AD-CA`/`ECU-CH-VDC` and auto-reactivate AEBS on ADS deactivation subject to market applicability of UN R152 Supplement 6 (entry into force pending); driver-availability evidence from `ECU-AD-DMS` shall be one input to fallback readiness, never a sole ASIL-D proof (D3 G12). | ASIL-D *(illustrative)* / P1 | `ATP-ODS-012`, `STP-ODS-008`, `ITP-ODS-007` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CA`, `ECU-CH-VDC`, `HPC-ADAS`; `UC-ODS-012` |
| `REQ-ODS-SAF-006` | ISO 21448:2022 triggering conditions (glare, occlusion, rain, snow, dirt, condensation, icing, poor reflection, inter-vehicle radar/LiDAR interference, EMI, vibration, misalignment, fusion divergence, map staleness, authority limits) shall be mapped to ISO 23150-20 sensor performance/health signals, to the `SOTIFTriggerMask` DID and to explicit ODD-exit and evidence-recording actions. | ASIL-B/D *(illustrative)* + SOTIF / P0 | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-016`, `UTP-ODS-001` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD`; `UC-ODS-002`, `UC-ODS-003` |

### 4.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-SEC-001` | `ECU-AD-ODD` and `ECU-AD-DSSAD` shall verify signed ODD catalogues, SOTIF parameter sets and DSSAD manifests at boot via HSM secure boot, and maintain a UN R155 [2025/5] CSMS-backed TARA covering occurrence-log manipulation and diagnostic authorisation. | CAL 3 / ASIL-D *(illustrative)* / P0 | `ATP-ODS-013`, `STP-ODS-010`, `ITP-ODS-011` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `HPC-ADAS`, `SAFETY-ISLAND`; `UC-ODS-013` |
| `REQ-ODS-SEC-002` | DSSAD sealed-bundle retrieval and EDR read-only download shall require `0x29` Authentication (certificate / challenge-response) as the preferred mechanism, with hardened `0x27` SecurityAccess only as an audited legacy fallback per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.8/§7.4.2.10; `0x27` and `0x29` shall never be treated as synonymous. | CAL 3 *(illustrative)* / P0 | `ATP-ODS-009`, `ATP-ODS-013`, `ITP-ODS-009`, `ITP-ODS-011` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM`; `UC-ODS-009` |
| `REQ-ODS-SEC-003` | `ODDStatus`, `SOTIFTriggerMask`, occurrence notifications and motion requests shall be protected by SecOC freshness and MACsec on the TSN backbone with E2E Profile 5 on direct CAN FD channels, firewall deny-by-default and IDS rate limiting; no forged frame shall assert `ODDStatus = VALID`, suppress a transition demand or inhibit an MRM. | ASIL-D / CAL 3 *(illustrative)* / P0 | `ATP-ODS-013`, `STP-ODS-010`, `ITP-ODS-004`, `ITP-ODS-012` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-SAFE`, `ECU-NW-FW`; `UC-ODS-013` |
| `REQ-ODS-SEC-004` | Any update to ODD catalogue, SOTIF parameters, DSSAD or EDR software/calibration shall follow UN R156 01 series SUMS with dedicated per-approval RXSWIN, anti-manipulation/readability checks, authenticated A/B slot activation and golden-slot rollback on signature or anti-rollback failure. | CAL 3 *(illustrative)* / P1 | `ATP-ODS-014`, `STP-ODS-011`, `ITP-ODS-011` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-OTA`, `ECU-SY-UCM`; `UC-ODS-014` |

### 4.5 Diagnostics Requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-DIA-001` | Both recorders and the ODD supervisor shall support DoIP/UDS `0x10` DiagnosticSessionControl, `0x19` ReadDTCInformation, `0x22` ReadDataByIdentifier, `0x29` Authentication, `0x31` RoutineControl, `0x84` SecuredDataTransmission and `0x85` ControlDTCSetting with P2Server 50 ms and P2* 5000 ms *(standard defaults)*; `0x85` shall never mask safety-plane latches. | P1 | `ATP-ODS-009`, `ATP-ODS-014`, `ITP-ODS-009`, `ITP-ODS-011` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM`; `UC-ODS-009`, `UC-ODS-014` |
| `REQ-ODS-DIA-002` | Diagnostic information shall expose ODD invalid reason, `SOTIFTriggerMask`, sensor degradation bitmask, DSSAD `DEGRADED_RECORDING`/seal-chain integrity status, EDR latch status and transition-demand/MRM reason through named symbolic DTC/DID/RID placeholders *(illustrative; numeric codes allocated by OEM diagnostics authority)*. | P1 | `ATP-ODS-002`, `ATP-ODS-007`, `ATP-ODS-010`, `ITP-ODS-008` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DEM`; `UC-ODS-002`, `UC-ODS-007` |
| `REQ-ODS-DIA-003` | DSSAD forensic readout shall return a sealed occurrence bundle containing occurrence code, absolute time, vehicle dynamics, ADS mode, driver-availability state, MRM/degradation bits, monotonic sequence number, HSM seal digest and RXSWIN mapping *(assumption: final clause-8 data-element dictionary per OEM technical-service specification)*, with chain-of-custody verification. | CAL 3 *(illustrative)* / P0 | `ATP-ODS-009`, `ITP-ODS-008`, `STP-ODS-006` | `ECU-AD-DSSAD`, `ECU-SY-DCM`; `UC-ODS-009` |
| `REQ-ODS-DIA-004` | EDR readout shall return 49 CFR 563.7/563.8 data elements, time-zero alignment, multi-event count, "complete file recorded" flag and write-once lock status via a read-only DID, plus the correlated DSSAD occurrence identifier, without permitting erase or overwrite commands. | CAL 3 *(illustrative)* / P0 | `ATP-ODS-008`, `ATP-ODS-009`, `ITP-ODS-009` | `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-SY-DCM`; `UC-ODS-008`, `UC-ODS-009` |

### 4.6 Configuration / Variant Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-CFG-001` | The signed ISO 34503 ODD taxonomy instance shall be variant- and market-specific for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, binding speed, road type, weather, lighting, map freshness and driver-state ranges to a signed configuration identifier. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-001`, `ATP-ODS-014`, `ITP-ODS-001` | `ECU-AD-ODD`, `HPC-ADAS`; `UC-ODS-001`, `UC-ODS-014` |
| `REQ-ODS-CFG-002` | A signed variant manifest shall select `L2_PLUS_FAIL_SILENT` or `L3_ALKS_FAIL_OPERATIONAL` behaviour; the forward-looking L3 gate shall not be selectable in production without the homologation and OEM HARA evidence records, and the selected mode shall be readable via DID and recorded by DSSAD. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-005`, `ATP-ODS-014`, `ITP-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-DSSAD`; `UC-ODS-005`, `UC-ODS-014` |
| `REQ-ODS-CFG-003` | DSSAD occurrence dictionary, sealed-NVM capacity and FIFO retention *(illustrative: >=2500 occurrences)* and EDR market applicability (49 CFR 563, UN R160) shall be configured per variant and recorded with the per-approval RXSWIN. | P1 | `ATP-ODS-007`, `ATP-ODS-014`, `STP-ODS-006` | `ECU-AD-DSSAD`, `ECU-SY-EDR`; `UC-ODS-007`, `UC-ODS-014` |
| `REQ-ODS-CFG-004` | SOTIF trigger thresholds, debounce counts, confidence bounds and localisation-sufficiency limits shall be stored as a signed parameter set with version lock, golden-slot fallback and calibration provenance; no runtime unsigned override shall be accepted. | ASIL-D *(illustrative)* + SOTIF / P1 | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-014`, `UTP-ODS-002` | `ECU-AD-ODD`, `ECU-AD-SF`; `UC-ODS-002`, `UC-ODS-014` |

### 4.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-IF-001` | `ECU-AD-ODD` and `ECU-AD-SF` shall consume ISO 23150-1/-2/-20:2026 logical sensor interfaces via AUTOSAR AP `ara::adi::sensoritf` (`CapabilityVector`, `SensorPerformanceService`, `SensorHealthInformationService`, `SensorCalibrationInterface`, `SensorExternallyDisturbed`), with explicit handling of optional elements and rejection of unverified sources. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-001`, `ATP-ODS-002`, `ITP-ODS-001`, `ITP-ODS-002` | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS`; `UC-ODS-001`, `UC-ODS-002` |
| `REQ-ODS-IF-002` | Direct safety CAN FD interfaces shall use AUTOSAR E2E Profile 5 (explicit 8-bit counter, 16-bit CRC polynomial `0x1021`, implicit 16-bit DataID) with SecOC freshness; every event-based `ara::com` ODD/SOTIF topic shall have a named consumer-owned timeout and liveliness reaction because E2E is detection-only for periodic/semi-periodic data. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-013`, `ITP-ODS-004`, `UTP-ODS-003` | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`; `UC-ODS-013` |
| `REQ-ODS-IF-003` | `ECU-NW-TSYNC` shall supply gPTP/StbM time to ODD evaluation, DSSAD occurrence sealing and EDR time-zero alignment; capture-skew budget *(assumption: <1 ms)* and holdover expiry shall be supervised, with expiry forcing `ODDStatus = INVALID`, fusion freeze and `DEGRADED_RECORDING` flag. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-001`, `ATP-ODS-006`, `STP-ODS-003`, `ITP-ODS-003` | `ECU-NW-TSYNC`, `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD`, `ECU-SY-EDR`; `UC-ODS-001`, `UC-ODS-006` |
| `REQ-ODS-IF-004` | `ECU-AD-ODD` shall publish `ODDStatus`, `SOTIFTriggerMask`, `TransitionDemand` and `MRMRequest` over SOME/IP/DDS with deadline QoS to `ECU-AD-ADS`/`ECU-AD-PLN`, and forward the guarded fallback decision to `ECU-AD-CTRL` and `ECU-SY-SAFE` over the isolated safety CAN FD channel; D3 emits requests only, never actuator authority. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-004`, `ATP-ODS-005`, `ITP-ODS-005`, `ITP-ODS-006` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-SY-SAFE`; `UC-ODS-004`, `UC-ODS-005` |
| `REQ-ODS-IF-005` | Occurrence and crash evidence hooks shall be receive-only for `ECU-AD-DSSAD` and `ECU-SY-EDR`: E2E-protected notifications from `ECU-AD-ADS`, `ECU-AD-ODD`, `ECU-AD-CTRL` and `ECU-SY-SAFE`, read-only DoIP/UDS retrieval, and no signal path from either recorder into `ECU-SY-SAFE` gate logic or D2 actuation. | ASIL-D / SEC *(illustrative)* / P0 | `ATP-ODS-006`, `ATP-ODS-008`, `STP-ODS-007`, `ITP-ODS-008` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS`; `UC-ODS-006`, `UC-ODS-008` |

### 4.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-ODS-ENV-001` | `HPC-ADAS` and `SAFETY-ISLAND` recorder/safety partitions shall pass UN R10 EMC and ISO 16750 / LV 124 environmental, electrical and supply-transient qualification with no unintended MRM, gate assertion or record corruption. | ASIL-D *(illustrative)* / P1 | `ATP-ODS-016`, `STP-ODS-012` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`; `UC-ODS-006` |
| `REQ-ODS-ENV-002` | `SAFETY-ISLAND` shall have an independent unswitched KL30 feed, separate eFuse branch, independent clock and *(assumption)* 10 s hold-up storage so a single `HPC-ADAS` or zonal power loss preserves `ECU-SY-SAFE` gate, `ECU-CH-BBW`/`ECU-CH-BBW-RED` and sealed record commit; DFA shall close shared-supply and shared-NVM dependent failures. | ASIL-D *(illustrative)* / P0 | `ATP-ODS-010`, `ATP-ODS-011`, `STP-ODS-005`, `STP-ODS-009`, `ITP-ODS-010` | `SAFETY-ISLAND`, `ECU-SY-SAFE`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-CH-BBW`; `UC-ODS-010`, `UC-ODS-011` |
| `REQ-ODS-ENV-003` | Thermal derate shall shed QM inference, NPU/GPU workloads and non-safety logging throughput first, never the ASIL-D ODD/MRM path, the `ECU-SY-SAFE` gate or in-flight sealed record commit; *(assumption)* board power budget <=250 W peak / 45 W cruise for `HPC-ADAS`, <=8 W peak / 3 W cruise for the island. | ASIL-D *(illustrative)* / P1 | `ATP-ODS-016`, `STP-ODS-012`, `ITP-ODS-010` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-DSSAD`; `UC-ODS-006` |
| `REQ-ODS-ENV-004` | Environmental impairments shall be mapped to ISO 21448:2022 trigger conditions and ISO 23150-20 sensor health signals with explicit ODD-exit and DSSAD/EDR evidence actions; environmental calibration values remain *(assumption)* pending OEM scenario campaigns. | ASIL-B/D *(illustrative)* + SOTIF / P0 | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-016` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD`; `UC-ODS-002`, `UC-ODS-003` |

---

## 5. Acceptance Criteria (`ATP-ODS-*`) and Status Gates

Each acceptance criterion carries an explicit `Implements` directive naming the requirements it verifies and `**Status**: Approved` before its paired verification phase may execute.

| ATP ID | Acceptance criterion and pass condition | **Implements**: | Paired development artefact | Gate |
|---|---|---|---|---|
| `ATP-ODS-001` | ISO 34503 taxonomy evaluation: signed ODD catalogue, element validity bitmask, ADI capability/health ingestion and `gPTP` holdover expiry every path produces correct `ODDStatus` within PRF-001 latency. | `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `REQ-ODS-CFG-001`, `REQ-ODS-IF-001`, `REQ-ODS-IF-003` | `SYS-ODS-001`, `SYS-ODS-003`, `SYS2-ODS-001` | **Status**: Approved |
| `ATP-ODS-002` | SOTIF known-unknown trigger matrix: glare, rain, snow, dirt, poor reflection, EMI, misalignment and calibration drift injected via ISO 23150-20 health/performance; source quarantine, `SOTIFTriggerMask` DID and ODD minimum-set decision correct in every case. | `REQ-ODS-FUN-002`, `REQ-ODS-PRF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-004`, `REQ-ODS-IF-001`, `REQ-ODS-IF-002`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-004` | `SYS-ODS-002`, `SYS-ODS-008`, `SWE1-ODS-001` | **Status**: Approved |
| `ATP-ODS-003` | SOTIF unknown-unsafe scenario campaign per ISO 21448:2022 / ISO 34505:2025 (novel roadworks, unusual road user, map staleness, cross-modality disagreement): no unsafe continued automation, conservative ODD restriction, L2+ fail-silent cancellation or L3 transition demand. | `REQ-ODS-FUN-005`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-004`, `REQ-ODS-ENV-004` | `SYS-ODS-002`, `HAZ-ODS-002`, `SYS2-ODS-002` | **Status**: Approved |
| `ATP-ODS-004` | Planned ODD exit and driver handover: early transition demand, escalation latest 4 s (UN R157 Rev.1 5.4.3.2), MRM earliest 10 s after demand start *(00-series)*, clean driver takeover and DSSAD demand occurrence chain. | `REQ-ODS-PRF-004`, `REQ-ODS-IF-004`, `REQ-ODS-FUN-005` | `SYS-ODS-005`, `ARCH-ODS-003` | **Status**: Approved |
| `ATP-ODS-005` | L2+ fail-silent versus L3 fail-operational MRM: signed variant gate verified; L2+ cancels within PRF-005 without automated MRM; L3 severe-failure immediate MRM (5.4.4.1.1), <=4.0 m/s² aim, hazard lights, standstill, restart lock (5.5.2–5.5.5), `ECU-CH-BBW-RED` switchover and bounded `ECU-CH-EPS` torque. | `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002`, `REQ-ODS-IF-004` | `SYS-ODS-005`, `SYS-ODS-006`, `HWE-ODS-002` | **Status**: Approved |
| `ATP-ODS-006` | DSSAD occurrence sealing: activation/deactivation/ODD-exit/MRM events sealed with monotonic sequence, StbM/gPTP timestamps and HSM digest chain; timebase invalid sets `DEGRADED_RECORDING` without actuator effect. | `REQ-ODS-FUN-003`, `REQ-ODS-PRF-002`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-003`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003` | `SYS-ODS-007`, `HWE-ODS-001`, `ARCH-ODS-004` | **Status**: Approved |
| `ATP-ODS-007` | DSSAD saturation and integrity: FIFO overwrite per UN R157 Rev.1 §8.4.2 preserves seal-chain continuity, sequence-gap and counter-rollback injection triggers integrity DTC and preserves last valid sealed prefix, RXSWIN mapping intact. | `REQ-ODS-FUN-003`, `REQ-ODS-SAF-004`, `REQ-ODS-DIA-002`, `REQ-ODS-DIA-003`, `REQ-ODS-CFG-003` | `SYS-ODS-007`, `ARCH-ODS-004`, `MOD-ODS-005` | **Status**: Approved |
| `ATP-ODS-008` | EDR crash capture and write-once latch: 49 CFR 563.7/563.8 sampling, ranges and resolutions, 49 CFR 563.9(a) overwrite lock, UN R160 trigger threshold check, DSSAD occurrence cross-reference and independent NVM partition verified. | `REQ-ODS-FUN-004`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-004`, `REQ-ODS-CFG-003` | `SYS-ODS-007`, `HWE-ODS-001`, `ARCH-ODS-005` | **Status**: Approved |
| `ATP-ODS-009` | Authenticated read-only retrieval: `0x29` Authentication success path, `0x27` legacy fallback isolation, NRC `0x33`/`0x34` negative tests, chain-of-custody digest verification, P2/P2* timing and no erase/overwrite service accepted. | `REQ-ODS-SEC-002`, `REQ-ODS-DIA-001`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004` | `SYS-ODS-009`, `ARCH-ODS-006`, `ARCH-ODS-009` | **Status**: Approved |
| `ATP-ODS-010` | Independent safety supervisor: heartbeat loss or dual-inverted state mismatch asserts hard-wired safe-state gate within FTTI; MRM reason, achieved deceleration and decision hash latched in `ECU-SY-EDR` and `ECU-AD-DSSAD` without control-path feedback. | `REQ-ODS-SAF-003`, `REQ-ODS-PRF-005`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-002` | `SYS-ODS-006`, `HWE-ODS-002`, `HWE-ODS-003`, `ARCH-ODS-006` | **Status**: Approved |
| `ATP-ODS-011` | ISO 26262-9:2018 Clause 5 / Table 1 decomposition review: tuple justified, 5.4.4 self-compliance, 5.4.5 PMHF unchanged, DFA of shared island power/clock/bus/NVM/key across `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` with independent supply survival. | `REQ-ODS-SAF-002`, `REQ-ODS-CFG-002`, `REQ-ODS-ENV-002`, `REQ-ODS-IF-002` | `SYS-ODS-004`, `SYS2-ODS-004`, `HWE-ODS-002` | **Status**: Approved |
| `ATP-ODS-012` | AEBS/ADS interlock and driver-availability escalation: AEBS deactivated while ADS active, auto-reactivated on deactivation, DMS one input only, conflicting brake requests suppressed by single authority gate; market applicability of UN R152 Supp 6 recorded. | `REQ-ODS-SAF-005`, `REQ-ODS-IF-004` | `SYS-ODS-008`, `SYS2-ODS-003`, `ARCH-ODS-003` | **Status**: Approved |
| `ATP-ODS-013` | Security negative suite: forged `ODDStatus = VALID`, replayed SecOC occurrence, MACsec tamper, seal-chain modification, forged MRM inhibit and unauthorized UDS session all rejected with security events logged and no safety-heartbeat jitter increase. | `REQ-ODS-SEC-001`, `REQ-ODS-SEC-002`, `REQ-ODS-SEC-003`, `REQ-ODS-IF-002` | `SYS-ODS-009`, `SYS2-ODS-005`, `ARCH-ODS-010` | **Status**: Approved |
| `ATP-ODS-014` | Variant and update matrix: signed ODD catalogue and DSSAD manifest, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` gating, UN R156 01 series RXSWIN readback, OTA deferral during MRM, tampered manifest fail-silent and golden A/B slot rollback. | `REQ-ODS-SEC-001`, `REQ-ODS-SEC-004`, `REQ-ODS-DIA-001`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-002`, `REQ-ODS-CFG-003`, `REQ-ODS-CFG-004` | `SYS-ODS-010`, `ARCH-ODS-011`, `ARCH-ODS-012` | **Status**: Approved |
| `ATP-ODS-015` | ISO 23150 / `ara::adi::sensoritf` integration and E2E/timeout ownership: all required optional elements present, corrupt/repeated/reordered/delayed PDUs rejected and every event-based ODD topic triggers its named consumer reaction. | `REQ-ODS-IF-001`, `REQ-ODS-IF-002` | `SWE1-ODS-002`, `ARCH-ODS-001`, `ARCH-ODS-002`, `ARCH-ODS-007` | **Status**: Approved |
| `ATP-ODS-016` | Qualification: UN R10 EMC, ISO 16750 / LV 124 environmental and supply transients, thermal derate priority, power/quiescent budgets and timestamp-skew calibration evidence for the *(assumption)* skew budget. | `REQ-ODS-SAF-006`, `REQ-ODS-IF-003`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004`, `REQ-ODS-PRF-002` | `HWE-ODS-001`, `HWE-ODS-003`, `HWE-ODS-004` | **Status**: Approved |

---

## 6. Hazard Catalogue (`HAZ-ODS-*`)

| Hazard ID | Hazardous event / trigger condition | Safety goal / ASIL *(illustrative)* | FTTI *(illustrative)* | Safe state / mitigation | Source anchor |
|---|---|---|---|---|---|
| `HAZ-ODS-001` | Undetected ODD boundary overrun (speed, road type, weather, map staleness or driver state outside approved ODD) | `SG-ODS-001` ASIL-D + SOTIF | <=100–150 ms | `ODDStatus = INVALID`, L2+ request cancel, L3 transition demand then MRM | ISO 34503:2023; ISO 21448:2022 3.21 |
| `HAZ-ODS-002` | SOTIF unknown-unsafe scenario misperception with **no E/E fault** (novel obstacle, unusual roadworks, ambiguous sign) leading to unsafe continued automation or false braking | `SG-ODS-001` ASIL-D + SOTIF | <=100–150 ms | Cross-modality plausibility, conservative ODD restriction, unknown-unsafe reject path | ISO 21448:2022 7.4; ISO 34505:2025 |
| `HAZ-ODS-003` | ODD flapping or spurious trigger-condition veto causing repeated mode oscillation and driver startle | `SG-ODS-001` ASIL-D + SOTIF | 3-cycle debounce *(illustrative)* | Hysteresis and debounce on `SOTIFTriggerMask`; single latched ODD-exit reason | ISO 21448:2022 7.3.3 |
| `HAZ-ODS-004` | DSSAD occurrence loss, sequence gap, timestamp inversion or seal-chain discontinuity | `SG-ODS-002` ASIL-D / SEC *(illustrative)* | <=50 ms detection *(illustrative)* | Fail-closed sealing, integrity DTC, preserve last valid sealed prefix; no control effect | UN R157 Rev.1 clause 8, §8.4.2 |
| `HAZ-ODS-005` | EDR deployment-event memory overwritten or corrupted by DSSAD FIFO or shared NVM wear | `SG-ODS-002` ASIL-D / SEC *(illustrative)* | Immediate on trigger | Separate NVM partition, 49 CFR 563.9(a) hardware/software lock, DFA of shared NVM | 49 CFR 563.9(a); UN R160 |
| `HAZ-ODS-006` | Common-cause power, clock or NVM failure removes `ECU-SY-SAFE` gate, MRM path and both recorders | `SG-ODS-001` ASIL-D | <=20 ms | Independent unswitched KL30 feed, independent clock, eFuse separation, DFA sign-off | ISO 26262-9:2018 5.4.3, Clause 7 |
| `HAZ-ODS-007` | Forged `ODDStatus = VALID`, spoofed occurrence, tampered seal chain or forged MRM inhibit | `SG-ODS-001` ASIL-D + CAL 3 | <=20 ms | SecOC/MACsec, `0x29` Authentication, HSM seal chain, firewall deny-by-default | ISO/SAE 21434; UN R155 [2025/5] |
| `HAZ-ODS-008` | Delayed or missing transition demand or driver-availability misclassification at ODD boundary | `SG-ODS-001` ASIL-D | escalate <=4 s; MRM earliest 10 s | Planned early demand, escalation, DMS one input only (G12), unresponsive -> MRM | UN R157 Rev.1 5.4.2–5.4.4 |
| `HAZ-ODS-009` | Conflicting AEBS and ADS braking commands during ODD exit or MRM | `SG-ODS-001` ASIL-D | <=20 ms | Single authority gate; AEBS deactivated while ADS active (market-gated) | UN R152 Supp 6 draft 5.4.4.1–5.4.4.3 |
| `HAZ-ODS-010` | `gPTP` timebase loss or uncalibrated capture skew misaligning ODD attributes, DSSAD occurrence timestamps and EDR time zero | `SG-ODS-001` ASIL-D + `SG-ODS-002` | *(assumption)* <1 ms skew, 100 ms holdover | Fusion freeze, `ODDStatus = INVALID`, `DEGRADED_RECORDING`, EDR local time-zero anchor | AUTOSAR FO R24-11 TSN; 49 CFR 563.7 |

---

## 7. V-Model Status Gates and `Implements` Directive Contract

Per `spec-kit-v-model` v0.7.2, every development artefact carries `**Status**: Approved` before its paired verification artefact runs, and every verification artefact declares an explicit **Implements**: directive naming at least one ID from the immediately preceding development level. See [plan.md](./plan.md), [tasks.md](./tasks.md), [design.md](./design.md), [traceability-matrix.md](./traceability-matrix.md) and [level-chain.md](./level-chain.md).

| Phase | Development artefact | **Implements**: (upstream level) | Paired verification | Gate |
|---|---|---|---|---|
| Concept / DOM | `DOM-ODS-001`..`004` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-005`, `REQ-ODS-SAF-001` | `ATP-ODS-001`..`ATP-ODS-016` | **Status**: Approved |
| SYS.1 | `SYS-ODS-001`..`010`, `SG-ODS-001`, `SG-ODS-002`, `HAZ-ODS-001`..`010` | `DOM-ODS-001`, `DOM-ODS-002`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-004` | `ATP-ODS-001`..`ATP-ODS-016` | **Status**: Approved |
| SYS.2 | `SYS2-ODS-001`..`006`, `TSR-ODS-001`..`006` | `SYS-ODS-001`, `SYS-ODS-004`, `HAZ-ODS-001`..`010` | `STP-ODS-001`..`STP-ODS-012` | **Status**: Approved |
| HWE | `HWE-ODS-001`..`004` | `SYS2-ODS-004`, `SYS2-ODS-005`, `REQ-ODS-ENV-002` | `STP-ODS-005`, `STP-ODS-006`, `STP-ODS-007`, `STP-ODS-012` | **Status**: Approved |
| SWE.1 | `SWE1-ODS-001`..`006` | `SYS2-ODS-001`, `SYS2-ODS-002`, `SYS2-ODS-004`, `REQ-ODS-IF-001` | `ITP-ODS-001`..`ITP-ODS-004`, `ATP-ODS-015` | **Status**: Approved |
| SWE.2 | `ARCH-ODS-001`..`012` (6 SWCs and services) | `SWE1-ODS-001`..`SWE1-ODS-006` | `ITP-ODS-001`..`ITP-ODS-012` | **Status**: Approved |
| SWE.3 | `MOD-ODS-001`..`010` | `ARCH-ODS-001`..`ARCH-ODS-009` | `UTP-ODS-001`..`UTP-ODS-006` | **Status**: Approved |
| SWE.4 | `MOD-ODS-011`, `MOD-ODS-012` (C guards) | `MOD-ODS-001`..`MOD-ODS-010` | `UTP-ODS-007`, `UTP-ODS-008` | **Status**: Approved |
| Trace / Sign-off | [traceability-matrix.md](./traceability-matrix.md), [level-chain.md](./level-chain.md) | All `REQ-ODS-*` and `ATP-ODS-*` | Bidirectional coverage audit | **Status**: Approved |

**Implements**: `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `REQ-ODS-SAF-001`, `REQ-ODS-SEC-001`, `REQ-ODS-DIA-001`, `REQ-ODS-CFG-001`, `REQ-ODS-IF-001`, `REQ-ODS-ENV-001` across the paired `ATP-ODS-001`..`ATP-ODS-016` directives above.

---

## 8. Architecture, Decision and State Views

```mermaid
flowchart TD
  subgraph RIM["Sensor rim and timebase"]
    SEN["ECU-AD-SF ISO 23150 health and fusion"]
    TSYNC["ECU-NW-TSYNC gPTP and StbM"]
    DMS["ECU-AD-DMS driver availability one input only"]
  end
  subgraph HPC["HPC-ADAS primary ASIL-D partition"]
    ODD["ECU-AD-ODD taxonomy and SOTIF monitor"]
    ADS["ECU-AD-ADS and ECU-AD-PLN diversity and planning"]
    CTRL["ECU-AD-CTRL guarded request"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    SAFE["ECU-SY-SAFE watchdog and hard wired gate"]
    DSSAD["ECU-AD-DSSAD clause 8 sealed occurrence log"]
    EDR["ECU-SY-EDR 49 CFR 563 write once crash log"]
    ACT["ECU-CH-BBW ECU-CH-BBW-RED ECU-CH-EPS"]
  end
  subgraph DIAG["Authenticated diagnostics"]
    DCM["ECU-SY-DCM and ECU-SY-DEM"]
  end
  SEN --> ODD
  TSYNC --> ODD
  TSYNC --> DSSAD
  TSYNC --> EDR
  DMS --> ODD
  ODD --> ADS
  ADS --> CTRL
  CTRL -- "E2E Profile 5 and SecOC" --> SAFE
  SAFE -- "safe state gate" --> ACT
  ODD -- "ODD status and SOTIF trigger mask" --> DSSAD
  ADS -- "transition demand and MRM occurrence" --> DSSAD
  SAFE -- "severe failure evidence hook" --> DSSAD
  SAFE -- "crash and safety evidence hook" --> EDR
  DSSAD -- "read only sealed bundle over DoIP" --> DCM
  EDR -- "read only crash DID over DoIP" --> DCM
```

```mermaid
flowchart LR
  subgraph INPUT["Variant and ODD inputs"]
    GATE["Signed variant manifest"]
    ODDST["ECU-AD-ODD status and SOTIF mask"]
  end
  subgraph L2["Production L2+ fail silent"]
    CANCEL["Cancel automation request"]
    DRIVER["Driver retains control"]
  end
  subgraph L3["Forward looking L3 ALKS fail operational"]
    DEMAND["Transition demand escalate latest 4 s"]
    ISLAND["Independent SAFETY-ISLAND evaluator"]
    MRM["MRM aim <=4.0 m/s2 hazard lamps standstill"]
    LOCK["Restart lock new engine start run cycle"]
  end
  GATE -- "L2_PLUS_FAIL_SILENT" --> CANCEL
  GATE -- "L3_ALKS_FAIL_OPERATIONAL with homologation" --> DEMAND
  ODDST -- "ODD invalid or unknown unsafe" --> CANCEL
  ODDST -- "ODD invalid or severe failure" --> DEMAND
  CANCEL --> DRIVER
  DEMAND --> ISLAND
  ISLAND --> MRM
  MRM --> LOCK
```

```mermaid
stateDiagram-v2
  state "Boot And Signed Manifest" as BOOT
  state "L2 Plus Supervised" as L2
  state "L3 ALKS In ODD" as L3
  state "ODD Restricted" as RESTRICT
  state "Transition Demand" as DEMAND
  state "Minimum Risk Manoeuvre" as MRM
  state "Standstill And Restart Lock" as STOP
  state "DSSAD Sealing Degraded" as DEGREC
  [*] --> BOOT
  BOOT --> L2: signed manifest valid
  BOOT --> STOP: fatal manifest or calibration fault
  L2 --> RESTRICT: SOTIF trigger or ODD uncertainty
  RESTRICT --> L2: sources recover and ODD valid
  L3 --> RESTRICT: SOTIF triggering condition
  L3 --> DEMAND: planned ODD exit
  RESTRICT --> DEMAND: driver unresponsive in L3
  DEMAND --> L3: driver resumes
  DEMAND --> MRM: 4 s escalation or severe failure
  MRM --> STOP: standstill and hazard lamps
  STOP --> BOOT: new engine start run cycle
  L3 --> DEGREC: timebase or HSM seal fault
  DEGREC --> L3: recording health restored
```

---

## Reality Cross-Check

- **Discovery provenance and non-claims:** `ECU-AD-ODD` (rank 7) and `ECU-AD-DSSAD` (rank 6) are P0 Wave B proposed additions from [missing-ecu-discovery §2.1 and §3](../../audits/missing-ecu-discovery.md), not rows in the frozen 153-ID census and not discrete metal boxes. Both are system-level supervisor or sealed-NVM vECU functions partitioned across `HPC-ADAS` and `SAFETY-ISLAND`. No public production evidence in the cited corpus demonstrates a single shipped ISO 21448:2022 + ISO 34503:2023 + UN R157 Rev.1 clause 8 evidence chain.
- **Production L2+ versus forward-looking L3/L4:** production L2+ domain controllers are ASIL-D **fail-silent without redundancy** *(assumption)*. UN R157 Rev.1 is an ALKS-specific ODD, not general L3/L4. All dual-compute, island evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM claims here are architectural intent pending OEM HARA, DFA, SOTIF acceptance and type approval.
- **DSSAD vs EDR lifecycle separation (audit §3):** DSSAD under UN R157 Rev.1 clause 8 records ADS occurrences in finite storage overwritten first-in-first-out once full (§8.4.2, corpus-recorded), whereas `ECU-SY-EDR` under 49 CFR 563.9(a) / UN R160 locks deployment-event memory against overwriting on a crash or restraint-deployment trigger. Conflating them leaves ALKS type approval without clause-8 evidence and crash forensics without 49 CFR 563 evidence. DSSAD provisions record occurrences but do **not** by themselves allocate operational or legal fallback responsibility.
- **SOTIF unknown-unsafe calibration gap:** ISO 21448:2022 addresses functional insufficiencies with no E/E fault and excludes ISO 26262 faults and cyber threats; unknown-unsafe scenarios cannot be exhaustively enumerated. Exact ODD attributes, trigger-condition catalogue, debounce counts, confidence bounds, localisation-sufficiency thresholds and ISO 34505:2025 scenario pass rates require OEM calibration; ASIL or SIL assignment never substitutes for scenario-based SOTIF validation.
- **UDS `0x27` vs `0x29` precision:** ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.8 / §7.4.2.10 distinguish `0x27` SecurityAccess from `0x29` Authentication. DSSAD and EDR retrieval prefers `0x29`; `0x27` survives only as an audited legacy fallback.
- **Clause-8 dictionary retrieval limitation:** direct UNECE PDF retrieval returned HTTP 403 and `websearch` returned anonymous-keyless access unavailability (HTTP 429 class); the mandated `ctx_index` fallback successfully indexed the ISO 21448:2022 and ISO 26262-9:2018 sample PDFs, AUTOSAR CP R24-11 Dcm, and eCFR 563.5/563.9. All clause-8 occurrence codes, data-element dictionaries, bit widths, retention times and DTC allocations therefore remain *(illustrative)* / *(assumption)* pending a licensed copy of UN R157 Rev.1 clause 8 and Annex 4.
- **SEooC, FFI and E2E:** AUTOSAR AP R24-11 is at best a Safety Element out of Context; ASIL-D labels on `ECU-AD-ODD`/`ADS`/`PLN` are integration-dependent on OEM assumptions of use and ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 evidence. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-based ODD/SOTIF topic has a named timeout/liveliness owner. The <1 ms capture-skew and 100 ms holdover figures are *(assumption)*, not an AVB or gPTP guarantee.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this specification; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring.

## References

1. ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — `https://www.iso.org/standard/77490.html` · sample `https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf` — accessed 2026-12-26 (sample retrieved via `ctx_index` fallback).
2. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
3. UNECE UN Regulation No. 157 Rev.1 (01 series, ALKS), clause 8 DSSAD and §§5.4–5.5 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26; UN R157 00-series transition-demand timing context — `https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2` — accessed 2026-12-26.
4. UNECE WP.29 ECE/TRANS/WP.29/2026/84, Proposal for Supplement 6 to UN R152 02 series (AEBS/ADS interlock) — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
5. ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026 and AUTOSAR AP R24-11 `ara::adi::sensoritf` — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` — accessed 2026-12-26.
6. 49 CFR 563.5, 563.7, 563.8 and 563.9 (EDR definitions, data elements, ranges, overwrite lock) — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.7` · `https://www.ecfr.gov/current/title-49/section-563.8` · `https://www.ecfr.gov/current/title-49/section-563.9` — accessed 2026-12-26 (`ctx_index` fallback).
7. UN R160 01 series and GRSG EDR alignment — `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` · `https://unece.org/sites/default/files/2021-11/ECE-TRANS-WP.29-GRSG-2021-32e.pdf` — accessed 2026-12-26.
8. ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 — `https://www.iso.org/standard/68391.html` · sample `https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf` — accessed 2026-12-26 (sample retrieved via `ctx_index` fallback).
9. ISO 14229-1:2026 (`0x27` vs `0x29`), AUTOSAR CP R24-11 SWS DiagnosticCommunicationManager and ISO 13400-2:2025 (DoIP) — `https://www.iso.org/standard/87962.html` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26 (Dcm retrieved via `ctx_index` fallback).
10. AUTOSAR FO R24-11 E2E Protocol Specification and TSN features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
11. ISO/SAE 21434:2021, UN R155 [2025/5] and UN R156 01 series — `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` · `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf` — accessed 2026-12-26.
12. Repository baseline: [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md), [ECU-AD-ODD dossier](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD dossier](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR dossier](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE dossier](../../ecus/ecu-sy-safe.md), [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md), [D8 web-evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md) — accessed 2026-12-26.
