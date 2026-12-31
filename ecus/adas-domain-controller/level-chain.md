# Level Chain - ADAS/AD Domain Controller (ECU-ADAS-DC)

**Status:** Draft (illustrative values labelled; confirm against the OEM vehicle HARA, TARA and project-specific architecture)  
**Owner:** ADAS/AD domain and ECU-ADAS-DC owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-ECU-ADAS-001` (ECU level), `CH-ECU-ADAS-002` (`SWC-ADAS-PERCEPT`), `CH-ECU-ADAS-003` (`SWC-ADAS-PLAN`), `CH-ECU-ADAS-004` (`SWC-ADAS-VIF`), `CH-ECU-ADAS-005` (`SWC-ADAS-DMS`), `CH-ECU-ADAS-006` (safety chain), `CH-ECU-ADAS-007` (NFR/interface chain), `CH-ECU-ADAS-008` (hardware/domain chain), `CH-ECU-ADAS-009` (SWE.3 module contract and SWE.4 code patterns)  
**Canonical anchors:** `REQ-ADAS-PERCEPT-001..012`, `REQ-ADAS-PLAN-001..012`, `REQ-ADAS-VIF-001..014`, `REQ-ADAS-DMS-001..012`, `IF-ADAS-PERCEPT-001..009`, `IF-ADAS-PLAN-001..011`, `IF-ADAS-VIF-001..009`, `IF-ADAS-DMS-001..007`, `SCN-ADAS-*`, `SG-ADAS-01..04`  
**Normative basis:** [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; MISRA C++:2023; CERT C; AUTOSAR Classic/Adaptive; ISO 14229; ISO 11898; ISO 24089)

## Scope and Assumptions

This document extends the [ECU-ADAS-DC README](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md) and [requirements-trace.md](requirements-trace.md) into an unbroken, bidirectional vehicle-to-code chain covering `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF` and `SWC-ADAS-DMS`. Vehicle-level intent is SAE J3016 Level 0-3 assistance and, where fitted, conditional automated driving inside an ODD with a fallback-ready user; chassis (ESC, EPS, brake-by-wire) and powertrain (VCU) retain actuation authority and arbitrate ADAS requests. All ASIL allocations, FTTI, latency, debounce, timeout, DTC event names, pin counts and budget figures are **(illustrative)** or **(assumption)** engineering values pending the vehicle HARA and interface specification; there is no standard-mandated ASIL per ADAS feature. Per the repository convention in the decomposition standard, SWE.3 denotes module/detailed design (ASPICE 4.1 SWE.3) and SWE.4 denotes code-level design and implementation constructs (ASPICE 4.1 SWE.3 construction plus SWE.4 unit verification). Non-goals: sensor optics/firmware design, chassis actuator drive, HMI rendering, V2X/cloud backend and any claim of ISO 26262 or UNECE certification.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-ADAS-001 | DOM | The vehicle offers SAE J3016 L0-L3 driving functions (AEB, ACC, LKA, parking, DMS warning and optional ODD-bounded automated driving) with the driver or chassis retaining override authority *(assumption)*. | Fixes automation taxonomy and cross-domain responsibility; ADAS requests are not direct actuator commands. | QM / High (safety goals derived per feature HARA) | `ECU-ADAS-DC`, `REQ-ADAS-PLAN-007`, `REQ-ADAS-VIF-006` | Domain architecture review, vehicle function audit | `SCN-ADAS-DRV-002`, `SCN-ADAS-ODD-001` |
| DOM-ADAS-002 | DOM | Regulatory scope includes EU GSR DDAW/ADDW, UN R157 ALKS where L3 is offered, UNECE R10 EMC, UN R155 CSMS and UN R156 SUMS; ODD and SOTIF acceptance are OEM/market-specific *(assumption)*. | Aligns domain intent with type-approval and SOTIF argument boundaries. | QM / High | `REQ-ADAS-DMS-005`, `REQ-ADAS-PERCEPT-007`, `REQ-ADAS-PLAN-007` | Regulatory gap review, type-approval matrix | `SCN-ADAS-ODD-001`, `SCN-ADAS-FOG-001` |
| DOM-ADAS-003 | DOM | DMS shall warn on drowsiness, distraction and DMS unavailability while processing in-cabin imagery with privacy by design: no raw image storage or biometric identification *(Normative: EU 2019/2144, EU 2021/1341, GDPR)*. | Statutory driver-monitoring and privacy boundary for in-cabin sensing. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-008` | Regulatory review, privacy audit | `SCN-ADAS-DRV-001`, `SCN-ADAS-DMS-004` |
| DOM-ADAS-004 | DOM | Cross-domain ownership: chassis owns brake/steer execution and stability, powertrain owns torque/gear/park, body owns telltales/hazard lamps/cleaning, cockpit owns HMI rendering, connectivity owns GNSS/V2X/OTA transport *(assumption)*. | Prevents duplicated actuation authority and conflicting safe states. | QM / High | `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-008`, `REQ-BODY-SYS-026` | Interface control document review | `SCN-ADAS-ACT-001`, `SCN-ADAS-NET-001` |
| DOM-ADAS-005 | DOM | Software, perception/planning/DMS models, HD maps and calibration shall be signed, version-pinned as an approved combination and updateable with authenticated rollback under UN R156 and ISO 24089 *(Normative: UN R156)*. | Guards against mismatched or tampered ADAS releases. | QM with safety gating / High | `REQ-ADAS-PERCEPT-010`, `REQ-ADAS-PLAN-012`, `REQ-ADAS-DMS-012`, `REQ-ADAS-VIF-011` | Update campaign audit, signature test | `SCN-ADAS-OTA-001`, `SCN-ADAS-DIAG-001` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-ADAS-001 | SWE.1 / SWE.3 | PERCEPT shall align camera, radar, LiDAR and ultrasonic samples to the gPTP controller time base with residual alignment error within 10 ms *(illustrative)*, and invalidate fusion after time-sync loss beyond 150 ms *(illustrative)*. | Time-synchronised multi-modal fusion requires bounded skew; stale samples must not be fused. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-001`, `REQ-ADAS-PERCEPT-002`, `IF-ADAS-PERCEPT-005` | SIL timestamp fault injection, HIL gPTP loss test | `SCN-ADAS-PERCEPT-001`, `SCN-ADAS-PERCEPT-003` |
| ALG-ADAS-002 | SWE.1 / SWE.3 | PERCEPT shall associate detections with a bounded-loop Kalman-style track update *(illustrative algorithm)* and reject or downgrade single-modality high-confidence object hypotheses that lack cross-modality or kinematic plausibility. | Suppresses phantom targets and single-sensor spoofing as a SOTIF and security control. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-003`, `REQ-ADAS-PERCEPT-004` | SIL scenario suite, phantom projection test | `SCN-ADAS-PERCEPT-002`, `SCN-ADAS-SEC-001` |
| ALG-ADAS-003 | SWE.3 | PERCEPT shall debounce per-sensor health anomalies for 200-500 ms *(illustrative)*, expose Nominal/Reduced/Minimal/Fault degradation with active-sensor mask and SOTIF trigger flags, and never publish a stale fused model. | Ensures deterministic degradation without false nominal claims. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-005`, `REQ-ADAS-PERCEPT-006`, `REQ-ADAS-PERCEPT-007`, `REQ-ADAS-PERCEPT-008` | Fault injection, degradation state-machine test | `SCN-ADAS-PERCEPT-005`, `SCN-ADAS-PERCEPT-006` |
| ALG-ADAS-004 | SWE.1 / SWE.3 | PLAN shall generate a dynamics-feasible trajectory at 50 ms *(illustrative)* and provide ACC, LKA and AEB request interfaces bounded by acceleration, jerk, curvature and steering-angle envelopes *(illustrative limits)*. | Prevents requests outside vehicle capability or driver intent. | ASIL D *(illustrative; decomposed)* / High | `REQ-ADAS-PLAN-001`, `REQ-ADAS-PLAN-002`, `REQ-ADAS-PLAN-003`, `REQ-ADAS-PLAN-004` | SIL envelope test, HIL closed-loop test | `SCN-ADAS-PLAN-001`, `SCN-ADAS-PLAN-004` |
| ALG-ADAS-005 | SWE.3 | PLAN shall supervise ODD and driver state, cancel or yield to driver brake/steer and ESC intervention within one 20 ms cycle *(illustrative)*, and trigger takeover escalation or fallback/MRM when ODD exit, unavailability or driver non-response persists. | Defines the functional transition from assistance to safe state or minimal-risk manoeuvre. | ASIL D *(illustrative)* / High | `REQ-ADAS-PLAN-007`, `REQ-ADAS-PLAN-008`, `REQ-ADAS-DMS-004`, `REQ-ADAS-VIF-006` | HIL fault injection, driver-in-the-loop test | `SCN-ADAS-PLAN-006`, `SCN-ADAS-DRV-001`, `SCN-ADAS-ODD-001` |
| ALG-ADAS-006 | SWE.1 / SWE.3 | VIF shall arbitrate motion requests by fixed priority (driver/chassis > AEB > ACC/LKA > parking), allow only one active path, and forward only a request with matching `SafetyRelease`, valid E2E, allowed envelope and whitelist match. | Enforces deterministic authority and the safety-island actuator firewall. | ASIL D *(illustrative)* / High | `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-006`, `REQ-ADAS-VIF-010` | HIL arbitration matrix, firewall fault injection | `SCN-ADAS-VIF-003`, `SCN-ADAS-VIF-004` |
| ALG-ADAS-007 | SWE.1 / SWE.3 | DMS shall classify driver presence, gaze zone, head pose, drowsiness and distraction with confidence, time-filter and debounce indicators (500 ms face loss, 2-4 s warning persistence *(illustrative)*) with hysteresis, and publish `DriverState` validity at 10 Hz *(illustrative)*. | Prevents flicker and false attentive or false drowsy declarations. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-002`, `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-004` | SIL classifier replay, HIL debounce test | `SCN-ADAS-DMS-002`, `SCN-ADAS-DMS-003` |
| ALG-ADAS-008 | SWE.3 | On camera occlusion, IR fault, low confidence or persistent face loss, DMS shall enter Degraded/Unavailable, emit `DmsWarning`, and PLAN shall restrict L2 availability or escalate L3 takeover/MRM while using indirect driver-activity cues where configured *(assumption)*. | Missing driver availability must never be reported as attentive. | ASIL B *(illustrative; may rise for L3)* / High | `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-006`, `REQ-ADAS-PLAN-007`, `SCN-ADAS-DMS-005` | Camera blockage and IR fault injection, HIL | `SCN-ADAS-DMS-005`, `SCN-ADAS-DMS-006`, `SCN-ADAS-DRV-001` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-ADAS-001 | SYS.1 | Sense-to-actuation request latency shall be within 150 ms *(illustrative)* for the reference ADAS function, with FTTI derived from vehicle HARA rather than assumed from this target. | Customer-visible response and safety timing envelope. | ASIL D *(illustrative)* / High | `REQ-ADAS-PERCEPT-012`, `REQ-ADAS-PLAN-010`, `REQ-ADAS-VIF-013` | End-to-end HIL timing trace | `SCN-ADAS-PLAN-002`, `SCN-ADAS-PERCEPT-008` |
| NFR-ADAS-002 | SYS.2 / SWE.3 | Cyclic budgets *(illustrative)*: 10 ms CAN FD RX/E2E, 10 ms monitor handshake, 20 ms motion-request TX with jitter <= 5 ms, 50 ms perception/fusion and planning, 100 ms driver-state output, 125 ms gPTP sync interval. | Allocates latency to deterministic tasks on the safety island and safety VM. | ASIL B/D *(illustrative)* / High | `REQ-ADAS-VIF-013`, `REQ-ADAS-PERCEPT-008`, `REQ-ADAS-DMS-011` | WCET measurement, task-trace analysis, jitter test | `SCN-ADAS-VIF-007`, `SCN-ADAS-PERCEPT-008` |
| NFR-ADAS-003 | SWE.1 / SWE.3 | PHM shall supervise perception, planning and DMS deadlines and report overruns; a late result shall be marked invalid rather than published, and QM Linux workloads shall be shed before safety budgets are affected. | Temporal freedom from interference under overload and thermal throttling. | ASIL B/D *(illustrative)* / High | `REQ-ADAS-PERCEPT-012`, `REQ-ADAS-PLAN-010`, `REQ-ADAS-DMS-011`, `REQ-ADAS-VIF-010` | PHM deadline injection, QM stress and thermal test | `SCN-ADAS-PERCEPT-008`, `SCN-ADAS-VIF-008` |
| NFR-ADAS-004 | HWE / SWE.1 | Sleep quiescent current target 2-10 mA at 12 V and active power 15-45 W *(illustrative)* with supply operating window 9-16 V *(illustrative)*; undervoltage inhibits actuation. | Reconciles ADAS power with vehicle quiescent and cranking budgets. | QM with safety inhibit / Medium | `REQ-ADAS-VIF-014`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-006` | Bench power/current measurement, supply-dip HIL | `SCN-ADAS-PWR-001` |
| NFR-ADAS-005 | SWE.1 / SWE.4 | Persistent faults shall be recorded as DTCs with freeze-frame context (speed, supply, temperature, feature state, sensor health, driver state, request ID and reason); diagnostic traffic shall not block safety cycles. | Workshop diagnosability and SOTIF/field-monitoring evidence. | QM with safety link / Medium | `REQ-ADAS-PERCEPT-011`, `REQ-ADAS-PLAN-011`, `REQ-ADAS-VIF-012`, `REQ-ADAS-DMS-010` | UDS 0x19 readback, fault-injection audit | `SCN-ADAS-DIAG-001`, `SCN-ADAS-VIF-009` |
| NFR-ADAS-006 | SWE.4 | Safety-related units shall use static allocation, bounded loops, explicit initialisation, fixed-width counters and no blocking I/O; WCET <= 2 ms and RAM <= 64 KB per safety-island SWC *(illustrative)*. | Determinism and predictable resource use under MISRA C:2025 / CERT C. | ASIL D *(illustrative)* / High | `REQ-ADAS-VIF-013`, `SWC-ADAS-VIF`, `REQ-ADAS-PLAN-006` | Static analysis, linker map review, WCET test | `SCN-ADAS-VIF-007`, `SCN-ADAS-FAIL-001` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-ADAS-001 | SYS.2 / SWE.2 | Ingest camera serial links (GMSL/coax or MIPI CSI-2), radar (CAN FD or Ethernet), LiDAR (1000BASE-T1), ultrasonic (CAN FD/private via parking ECU) and DMS NIR camera plus IR driver; attach gPTP-aligned hardware timestamps *(illustrative link allocation)*. | Bounded, time-aligned multi-modal inputs for fusion and DMS. | ASIL B *(illustrative)* / High | `IF-ADAS-PERCEPT-001`, `IF-ADAS-PERCEPT-002`, `IF-ADAS-PERCEPT-003`, `IF-ADAS-PERCEPT-004`, `IF-ADAS-DMS-001`, `REQ-ADAS-PERCEPT-001` | Interface timing test, sensor fault injection | `SCN-ADAS-PERCEPT-001`, `SCN-ADAS-DMS-001` |
| IF-ADAS-002 | SWE.2 / SWE.3 | Publish `FusedEnvironmentModel` at 50 ms *(illustrative)* and `SensorHealthStatus` at 100 ms *(illustrative)* with E2E, cycle counter, validity, covariance, health and ODD flags via Adaptive `ara::com` to PLAN. | Prevents silent stale or unevaluated perception data reaching planning. | ASIL B *(illustrative)* / High | `IF-ADAS-PERCEPT-007`, `IF-ADAS-PERCEPT-008`, `IF-ADAS-PLAN-001`, `IF-ADAS-PLAN-002`, `REQ-ADAS-PERCEPT-008` | E2E fault injection, freshness test | `SCN-ADAS-PERCEPT-004`, `SCN-ADAS-PERCEPT-007` |
| IF-ADAS-003 | SYS.2 / SWE.1 | Vehicle signals (wheel speeds, yaw rate, steering angle, brake/throttle, gear, door/open, power mode, actuator limits) on CAN FD ISO 11898-1/2 at 10 ms RX with AUTOSAR E2E CRC, alive counter and data ID, and 30 ms timeout *(illustrative)*. | Detects corruption, loss and replay on chassis/powertrain signals. | ASIL D *(illustrative)* / High | `IF-ADAS-VIF-003`, `IF-ADAS-VIF-007`, `REQ-ADAS-VIF-001`, `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-007` | Bus fault injection (CRC, counter, timeout, replay) | `SCN-ADAS-VIF-001`, `SCN-ADAS-NET-001` |
| IF-ADAS-004 | SYS.2 / SWE.2 | Carry `MotionRequest` (E2E-protected, request ID, timestamp, accel/steer/gear fields) and 10 ms heartbeat from PLAN to the safety-island monitor, returning `SafetyRelease` or `FallbackCommand` with a matching release token; 30 ms release timeout *(illustrative)*. | Independent approval gate is the basis of the illustrative ASIL B(D)+B(D) decomposition. | ASIL D *(illustrative)* / High | `IF-ADAS-PLAN-006`, `IF-ADAS-PLAN-007`, `IF-ADAS-PLAN-010`, `IF-ADAS-VIF-005`, `REQ-ADAS-PLAN-009` | Release-token mismatch and timeout injection | `SCN-ADAS-PLAN-005`, `SCN-ADAS-VIF-004`, `SCN-ADAS-FAIL-001` |
| IF-ADAS-005 | SWE.2 / SWE.3 | Provide SOME/IP vehicle-state, body/status, HMI and diagnostics services over Automotive Ethernet with service discovery, version check, timeout and integrity/authentication where required; forward body warning/telltale, MRM hazard and cleaning/heating requests to BCM. | Covers service-oriented vehicle and body interplay with fallback warning paths. | ASIL B/D *(illustrative)* / High | `IF-ADAS-VIF-003`, `IF-ADAS-VIF-006`, `IF-ADAS-PLAN-008`, `IF-ADAS-DMS-005`, `REQ-ADAS-VIF-003`, `REQ-ADAS-VIF-008`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028` | SOME/IP conformance test, service-loss HIL | `SCN-ADAS-VIF-005`, `SCN-ADAS-VIF-008` |
| IF-ADAS-006 | SWE.2 / SWE.3 | Publish `DriverState` and `DmsWarning` over `IF-ADAS-DMS-004` and `IF-ADAS-DMS-005` with validity, confidence and takeover-readiness fields only; raw NIR frames stay inside the DMS SWC. | Supports PLAN ODD supervision and privacy-by-design simultaneously. | ASIL B *(illustrative)* / High | `IF-ADAS-DMS-001`, `IF-ADAS-DMS-002`, `IF-ADAS-DMS-004`, `IF-ADAS-DMS-005`, `IF-ADAS-PLAN-003`, `REQ-ADAS-DMS-004` | Interface schema test, memory/privacy audit | `SCN-ADAS-DMS-003`, `SCN-ADAS-DMS-004` |
| IF-ADAS-007 | SYS.2 / SWE.1 | Expose UDS ISO 14229-1 services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27/0x29, 0x2E, 0x31, 0x34-0x37, 0x3E, 0x85 over DoIP ISO 13400-2 or ISO-TP ISO 15765-2, with standstill and authentication interlocks on calibration and privileged routines *(illustrative service set)*. | Enables service and calibration without bypassing safety gates. | QM with safety interface / High | `IF-ADAS-VIF-008`, `IF-ADAS-PERCEPT-009`, `REQ-ADAS-VIF-011`, `REQ-ADAS-VIF-012`, `REQ-ADAS-PERCEPT-011` | UDS conformance test, unauthorised-access test | `SCN-ADAS-DIAG-001`, `SCN-ADAS-VIF-009` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-ADAS-001 | SYS.1 | SG-ADAS-01 (illustrative): avoid unintended longitudinal/lateral motion request or actuation beyond driver intent and vehicle envelope; safe state is request withdrawal or zero-safe default with driver control retained, or controlled stop/MRM in automated modes. | HARA-derived vehicle-level safety goal; ASIL is not assigned by standard for ADAS generically. | ASIL D *(illustrative)* / Critical | `SG-ADAS-01`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-VIF-005`, `SCN-ADAS-FAIL-001` | HARA review, vehicle fault-injection test | `SCN-ADAS-FAIL-001`, `SCN-ADAS-VIF-004` |
| SF-ADAS-002 | SYS.2 | TSR (illustrative): implement two independent legs, ASIL B(D) planning/request path on compute safety VM and ASIL B(D) safety-island monitor plus VIF actuator firewall; independence requires separate clock/reset/power, no shared writable memory and dependent failure analysis (DFA). | ASIL decomposition validity depends on demonstrated independence (ISO 26262-9). | ASIL B(D) + ASIL B(D) -> ASIL D *(illustrative; DFA pending)* / Critical | `SG-ADAS-01`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-010` | DFA report, FFI and interference testing | `SCN-ADAS-FAIL-001`, `SCN-ADAS-VIF-008` |
| SF-ADAS-003 | SYS.1 / SWE.1 | SG-ADAS-02 (illustrative): prevent loss of a required AEB deceleration request on a confirmed hazard; preserve bounded braking within chassis capability or warn driver and record fault, never emit unapproved stale braking. | Balances availability of emergency braking against unintended braking. | ASIL D *(illustrative)* / Critical | `SG-ADAS-02`, `REQ-ADAS-PLAN-004`, `REQ-ADAS-VIF-005` | HIL AEB scenario and fault injection | `SCN-ADAS-PLAN-004`, `SCN-ADAS-ACT-001` |
| SF-ADAS-004 | SWE.1 | SG-ADAS-03 (illustrative): prevent false driver-attentive state or loss of driver warning when DMS is degraded; output `DriverState` unknown/unavailable, warn driver and restrict L2 or escalate L3 takeover/MRM. | DMS must fail toward unavailability rather than false attentiveness. | ASIL B *(illustrative; may rise for L3)* / High | `SG-ADAS-03`, `REQ-ADAS-DMS-004`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-005` | DMS occlusion/IR fault injection, HIL | `SCN-ADAS-DMS-005`, `SCN-ADAS-DRV-001` |
| SF-ADAS-005 | SWE.1 | SG-ADAS-04 (illustrative): prevent stale or misleading perception output reaching planning through E2E, freshness, time-sync validity, cross-modality plausibility and health/degradation flags; mark model invalid on loss. | Guards planning against corrupted or insufficient world models. | ASIL B *(illustrative)* / High | `SG-ADAS-04`, `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-008` | Time-sync and E2E fault injection | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PERCEPT-004` |
| SF-ADAS-006 | SWE.3 | Safety mechanisms in modules: bounded time-alignment and plausibility gates in PERCEPT, envelope guard and request-cancel timer in PLAN, dual-inverted `SafetyRelease` predicate and E2E checks in VIF, confidence/debounce and unknown-state fallback in DMS, plus Dem reporting on confirmed faults. | Implements ISO 26262-6 Annex D/E defensive patterns at module level. | ASIL B/D *(illustrative)* / Critical | `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-005`, `REQ-ADAS-DMS-006` | Unit test, MC/DC, bit-flip injection | `SCN-ADAS-PERCEPT-004`, `SCN-ADAS-PLAN-005`, `SCN-ADAS-VIF-004` |
| SF-ADAS-007 | SWE.4 | Code-level guards: verify CRC/counter/data ID and dual-inverted safety enable before any request forwarding, clamp motion values to static const envelope, reject out-of-window sensor timestamps, force driver-unavailable on low DMS confidence and trigger MRM on unacknowledged takeover. | Last-line defence against random corruption, stale data and systematic overrun. | ASIL B/D *(illustrative)* / Critical | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-DMS-003`, `REQ-ADAS-PLAN-006` | Static analysis (MISRA C:2025 / CERT C), fault injection | `SCN-ADAS-VIF-004`, `SCN-ADAS-DMS-005`, `SCN-ADAS-ODD-001` |
| SF-ADAS-008 | SWE.1 / SWE.4 | FTTI *(illustrative 150 ms end-to-end; safety-island detection/reaction 10-30 ms and withdrawal within 50 ms)* shall be derived from the vehicle HARA and verified with fault-injection timing; watchdog, lockstep, PMIC error pin and safe-default outputs remain active if SoC/hypervisor hangs. | Guarantees safe reaction when compute partition or network fails. | ASIL D *(illustrative)* / Critical | `SG-ADAS-01`, `REQ-ADAS-VIF-014`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-005` | HIL FTTI measurement, watchdog/heartbeat injection | `SCN-ADAS-FAIL-001`, `SCN-ADAS-PWR-001` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-ADAS-001 | HWE.1 | Provide a heterogeneous compute SoC (CPU/GPU/NPU/ISP, LPDDR/flash) plus an independent lockstep safety island MCU with own SRAM, timer, watchdog and CAN FD/Ethernet controllers; HSM provides secure boot, key storage and crypto *(illustrative reference baseline)*. | Separates high-throughput perception from deterministic safety supervision. | ASIL B main domain / ASIL D safety island *(illustrative)* / High | `ECU-ADAS-DC`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-010` | Hardware architecture review, SEooC safety-manual audit | `SCN-ADAS-FAIL-001` |
| HWE-ADAS-002 | HWE.1 | Terminate camera (4-8 GMSL/coax or MIPI CSI-2), DMS NIR camera plus IR LED driver, radar (2-4 CAN FD/Ethernet), LiDAR (1-3 1000BASE-T1) and ultrasonic (CAN FD/private via parking ECU) links on deserialisers/PHYs supervised by the ECU *(illustrative pin/link allocation)*. | Supports time-aligned perception and safe control of IR illumination. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-001`, `REQ-ADAS-DMS-001`, `IF-ADAS-PERCEPT-001` | Bench link integrity and eye-safety current/duty test | `SCN-ADAS-PERCEPT-001`, `SCN-ADAS-DMS-001` |
| HWE-ADAS-003 | HWE.2 | Supply KL30 permanent and KL15/wake inputs with PMIC/SBC voltage monitoring, external watchdog and error pin; operating window 9-16 V *(illustrative)* per ISO 16750-2 functional classes; safety island stays powered in Sleep. | Enables deterministic safe state during brown-out and wake supervision. | ASIL D *(illustrative)* / High | `REQ-ADAS-VIF-014`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | Supply transient bench, quiescent-current measurement | `SCN-ADAS-PWR-001` |
| HWE-ADAS-004 | HWE.2 | Provide CAN FD transceivers (ISO 11898-1/2) and Automotive Ethernet PHY/switch to chassis ESC/EPS/brake-by-wire, VCU, BCM, gateway and HMI; brake/steer interfaces remain arbitration points owned by chassis ECUs. | Connects approved requests to real actuators without bypassing chassis control. | ASIL D *(illustrative)* / High | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-006` | HIL bus-off and latency test | `SCN-ADAS-ACT-001`, `SCN-ADAS-NET-001` |
| HWE-ADAS-005 | HWE.3 | Enforce hardware independence between compute SoC and safety island: separate clock, reset and power domains, no shared writable memory, hypervisor IOMMU/MPU isolation of Safety VM from Rich QM VM and from vehicle-bus DMA. | Physical basis for FFI and the illustrative ASIL decomposition. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-VIF-010`, `REQ-ADAS-VIF-011`, `REQ-BODY-SYS-026` | Interference fault injection, memory/DMA isolation test | `SCN-ADAS-FAIL-001`, `SCN-ADAS-VIF-008` |
| HWE-ADAS-006 | HWE.3 | Provide hardware timestamp/trigger support for camera and gPTP/IEEE 802.1AS time distribution, plus SoC/PMIC thermal sensors that trigger QM load shedding before safety-function degradation *(illustrative thermal policy)*. | Maintains fusion time alignment and thermal safety margins. | ASIL B *(illustrative)* / Medium | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-VIF-014`, `REQ-ADAS-PERCEPT-012` | Time-sync accuracy bench, thermal chamber test | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PWR-001` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-ADAS-001 | SYS.1 | ECU: provide SAE J3016 L0-L3 ADAS/AD functions inside a validated ODD, honouring driver/chassis override and transitioning to withdrawal or MRM when the ODD or safety chain is lost. | Vehicle-level function and safe-state intent for ECU-ADAS-DC. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-PLAN-007`, `REQ-ADAS-VIF-006`, `SCN-ADAS-ODD-001` | Vehicle test, HIL scenario suite | `SCN-ADAS-ODD-001`, `SCN-ADAS-DRV-002` |
| SYS1-ADAS-002 | SYS.1 | PERCEPT: deliver a fresh, time-aligned, plausibility-checked fused environment model with truthful health, degradation and SOTIF trigger flags. | Vehicle-level perception intent and SOTIF boundary. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-003`, `REQ-ADAS-PERCEPT-006`, `REQ-ADAS-PERCEPT-007` | Scenario validation, sensor fault injection | `SCN-ADAS-PERCEPT-002`, `SCN-ADAS-FOG-001` |
| SYS1-ADAS-003 | SYS.1 | PLAN: generate dynamically feasible, bounded ACC/LKA/AEB motion requests and withdraw them on envelope violation, deadline miss or missing approval. | Prevents unintended vehicle motion requests. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-PLAN-001`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006` | HIL closed-loop and guard test | `SCN-ADAS-PLAN-001`, `SCN-ADAS-PLAN-005` |
| SYS1-ADAS-004 | SYS.1 | VIF: acquire and validate vehicle state, arbitrate all ADAS requests and forward only approved, E2E-protected requests with safe defaults and firewall enforcement. | Vehicle interface is the single controlled actuation gate. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-VIF-001`, `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-005` | HIL arbitration and firewall test | `SCN-ADAS-VIF-003`, `SCN-ADAS-VIF-004` |
| SYS1-ADAS-005 | SYS.1 | DMS: report truthful driver availability and warning levels, degrading to unknown/unavailable on occlusion, IR fault or low confidence. | Prevents false confidence in driver takeover readiness. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-004`, `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-006` | Driver-state fault injection | `SCN-ADAS-DMS-005` |
| SYS2-ADAS-001 | SYS.2 | ECU: allocate PERCEPT, PLAN and DMS to the compute SoC Safety VM (Adaptive AUTOSAR on POSIX) and VIF plus independent safety monitor to the lockstep safety island (Classic AUTOSAR), with controlled E2E request/release channel and default-deny firewall. | System architecture allocation satisfying mixed-criticality FFI. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-VIF-010`, `SWC-ADAS-PERCEPT`, `SWC-ADAS-VIF` | Architecture audit, interference test | `SCN-ADAS-FAIL-001`, `SCN-ADAS-VIF-008` |
| SYS2-ADAS-002 | SYS.2 | PERCEPT: 50 ms fusion cycle *(illustrative)*, time-sync loss invalidates fusion after 150 ms *(illustrative)*, per-modality health debounce 200-500 ms *(illustrative)*, E2E publication to PLAN. | System-level timing and validity allocation to perception. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-008`, `REQ-ADAS-PERCEPT-012` | HIL timing and time-sync loss test | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PERCEPT-008` |
| SYS2-ADAS-003 | SYS.2 | PLAN: 20 ms response after fresh model *(illustrative)*, local envelope guard plus 10 ms heartbeat and 30 ms monitor approval timeout *(illustrative)*, no-request default on any miss. | Allocates planning reaction time and independent approval boundary. | ASIL B(D) *(illustrative)* / Critical | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-010` | HIL approval-timeout injection | `SCN-ADAS-PLAN-005`, `SCN-ADAS-FAIL-001` |
| SYS2-ADAS-004 | SYS.2 | VIF: 10 ms CAN FD RX/E2E, 20 ms TX with <= 5 ms jitter *(illustrative)*, 30 ms signal timeout, release-token and whitelist check before any forwarded request. | Deterministic safety-island vehicle interface budget. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-013` | HIL jitter measurement, E2E fault injection | `SCN-ADAS-VIF-001`, `SCN-ADAS-VIF-007` |
| SYS2-ADAS-005 | SYS.2 | DMS: 10 Hz `DriverState` with frame-to-output <= 150 ms *(illustrative)*, 500 ms face-loss and 2-4 s warning debounce *(illustrative)*, degraded/unavailable fallback path into PLAN and HMI. | Allocates driver-state latency and fallback behaviour. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-011` | SIL replay, camera blockage HIL | `SCN-ADAS-DMS-003`, `SCN-ADAS-DMS-005` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-ADAS-001 | SWE.1 | ECU: allocate software safety requirements across all four SWCs with bidirectional trace to `REQ-ADAS-*` canonical IDs, E2E/validity/freshness rules, safe defaults and Dem reporting. | ASPICE SWE.1 and ISO 26262-6 SSR baseline. | ASIL B/D *(illustrative)* / Critical | `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS` | Traceability audit, SIL/HIL review | `SCN-ADAS-FAIL-001` |
| SWE1-ADAS-002 | SWE.1 | PERCEPT SSR: reject samples beyond per-modality age limit or residual alignment error > 10 ms *(illustrative)*, gate confirmed objects on cross-modality plausibility and publish only fresh models. | Turns time-sync and plausibility into testable software safety requirements. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-008` | SIL fault injection, unit test | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PERCEPT-004` |
| SWE1-ADAS-003 | SWE.1 | PLAN SSR: validate input validity, freshness and dynamics envelope before submission; protect `MotionRequest` with AUTOSAR E2E; output zero-request or fallback request on approval/deadline miss within 50 ms *(illustrative)*. | Prevents out-of-envelope or stale actuation requests. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-009` | SIL unit and integration test | `SCN-ADAS-PLAN-005`, `SCN-ADAS-PLAN-006` |
| SWE1-ADAS-004 | SWE.1 | VIF SSR: verify AUTOSAR E2E CRC/alive counter/data ID and timeout on all safety vehicle signals, match `SafetyRelease` token, arbitrate priority and drop or mask unapproved requests within 20 ms *(illustrative)*. | Makes E2E and firewall checks explicit software safety requirements. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-007`, `REQ-ADAS-VIF-010` | SIL bus fault injection, HIL | `SCN-ADAS-VIF-001`, `SCN-ADAS-VIF-004`, `SCN-ADAS-NET-001` |
| SWE1-ADAS-005 | SWE.1 | DMS SSR: debounce drowsiness/distraction/face loss with hysteresis, publish validity and confidence, degrade to unknown/unavailable and request warnings on failure, with no raw frames leaving volatile memory. | Ensures truthful driver state and privacy compliance. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-008` | SIL classifier replay, privacy audit | `SCN-ADAS-DMS-003`, `SCN-ADAS-DMS-005` |
| SWE2-ADAS-001 | SWE.2 | ECU software architecture: Adaptive AUTOSAR functional clusters (`ara::com`, EM/SM, PHM, Time Sync, Diagnostics, UCM, IAM) in the Safety VM on POSIX; Classic AUTOSAR OS/RTE/Com/CanIf/Dem/Dcm/WdgM/E2E on the safety island; Rich VM isolated as QM. | Defines runtime partitioning and controlled inter-partition communication. | ASIL B/D *(illustrative)* / Critical | `SWC-ADAS-PERCEPT`, `SWC-ADAS-VIF`, `REQ-ADAS-VIF-010` | Architecture review, integration test | `SCN-ADAS-VIF-008`, `SCN-ADAS-FAIL-001` |
| SWE2-ADAS-002 | SWE.2 | PERCEPT architecture: ingest, time-align, detect/track, fuse, plausibility and health runnables connected to `ara::com` services `FusedEnvironmentModel` and `SensorHealthStatus`, with PHM checkpoints. | Separates timing-critical alignment from inference and publication. | ASIL B *(illustrative)* / High | `IF-ADAS-PERCEPT-007`, `IF-ADAS-PERCEPT-008`, `REQ-ADAS-PERCEPT-012` | SWC integration test, PHM check | `SCN-ADAS-PERCEPT-008` |
| SWE2-ADAS-003 | SWE.2 | PLAN architecture: model-input check, trajectory/motion generation, envelope guard, ODD/driver-state supervision, monitor heartbeat and diagnostic-event runnables exchanging E2E `MotionRequest` with the safety island. | Keeps safety guard independent of optimisation logic within the SWC. | ASIL B(D)/D *(illustrative)* / Critical | `IF-ADAS-PLAN-001`, `IF-ADAS-PLAN-006`, `IF-ADAS-PLAN-007`, `REQ-ADAS-PLAN-005` | Interface and handshake integration test | `SCN-ADAS-PLAN-005`, `SCN-ADAS-ODD-001` |
| SWE2-ADAS-004 | SWE.2 | VIF architecture: Classic RTE/VFB runnables for CAN FD RX/E2E, SOME/IP vehicle services, arbitration, firewall/release verification, TX framing and Dem/Dcm interface, with signed FFI whitelist. | Centralises vehicle-bus access behind one verifiable gate. | ASIL B(D)/D *(illustrative)* / Critical | `IF-ADAS-VIF-005`, `IF-ADAS-VIF-008`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-010` | RTE integration test, firewall conformance | `SCN-ADAS-VIF-004`, `SCN-ADAS-VIF-008` |
| SWE2-ADAS-005 | SWE.2 | DMS architecture: volatile NIR frame capture and IR sync, feature extraction, confidence/debounce classification, `DriverState`/`DmsWarning` publication and tamper/config validation, with no raw-frame service port. | Enforces data minimisation and clean state publication boundary. | ASIL B *(illustrative)* / High | `IF-ADAS-DMS-001`, `IF-ADAS-DMS-004`, `IF-ADAS-DMS-005`, `REQ-ADAS-DMS-008` | Interface audit, memory inspection | `SCN-ADAS-DMS-004`, `SCN-ADAS-DMS-007` |
| SWE3-ADAS-001 | SWE.3 | ECU module design: startup/self-test gating, operational/degraded/safe-stop state machine and fallback/MRM orchestration with debounce, hysteresis, recovery inhibition and Dem freeze frames. | Makes state transitions and fallback triggers unambiguous for implementation. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-VIF-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-014` | State-machine coverage test, HIL | `SCN-ADAS-ODD-001`, `SCN-ADAS-PWR-001` |
| SWE3-ADAS-002 | SWE.3 | PERCEPT module contract: bounded timestamp-alignment window, static track table, cross-modality plausibility gate, health debounce counters and degradation-level output with defined return codes. | Realises time-sync and plausibility safety mechanisms in module form. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-005` | Unit test, fault injection | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PERCEPT-004` |
| SWE3-ADAS-003 | SWE.3 | PLAN module contract: envelope clamp, request-validity struct, approval-wait timer, override cancellation and takeover/MRM trigger with hysteresis and reason codes. | Local guard is the first ASIL B(D) leg of the illustrative decomposition. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007` | SIL unit test, MC/DC | `SCN-ADAS-PLAN-005`, `SCN-ADAS-PLAN-006` |
| SWE3-ADAS-004 | SWE.3 | VIF module contract: E2E check with CRC/counter/data ID, release-token equality against dual-inverted storage, priority arbitration table, whitelist lookup and fail-safe default output with Dem event reporting. | Second independent ASIL B(D) leg and actuator firewall. | ASIL B(D)/D *(illustrative)* / Critical | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-012` | Unit test, E2E fault injection, bit-flip test | `SCN-ADAS-VIF-001`, `SCN-ADAS-VIF-004` |
| SWE3-ADAS-005 | SWE.3 | DMS module contract: driver-availability state enumeration (Unknown, Unavailable, Degraded, Attentive, Drowsy, Distracted), confidence/debounce counters, warning escalation and unknown-state fallback. | Guarantees no false attentive declaration on missing or uncertain evidence. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-004`, `REQ-ADAS-DMS-006` | Unit test, classifier replay | `SCN-ADAS-DMS-003`, `SCN-ADAS-DMS-005` |
| SWE4-ADAS-001 | SWE.4 | ECU code-level rules: MISRA C:2025 for Classic safety-island C and MISRA C++:2023 with AUTOSAR C++14 guidelines for Adaptive C++ units, CERT C defensiveness, static allocation, bounded loops, explicit init and dual-inverted safety storage. | Deterministic, analysable implementation with no heap or unbounded recursion. | ASIL B/D *(illustrative)* / Critical | `REQ-ADAS-VIF-005`, `REQ-ADAS-PLAN-009`, `SWC-ADAS-VIF` | Static analysis, lint deviation audit, linker map | `SCN-ADAS-FAIL-001` |
| SWE4-ADAS-002 | SWE.4 | PERCEPT code guard: fixed-width timestamp difference with saturation, static const plausibility thresholds, bounded sensor loop and Dem event on time-sync or plausibility failure. | Prevents integer overflow, stale fusion and unbounded iteration. | ASIL B *(illustrative)* / High | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-011` | Static analysis, unit and boundary test | `SCN-ADAS-PERCEPT-003`, `SCN-ADAS-PERCEPT-004` |
| SWE4-ADAS-003 | SWE.4 | PLAN code guard: clamp acceleration and steering requests against static const envelope, enforce fail-safe zero-request on approval timeout or deadline miss, and set MRM trigger only with explicit ODD-exit plus driver-non-response conditions. | Code-level realisation of bounded request and fallback trigger. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-PLAN-001`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007` | MC/DC unit test, static analysis | `SCN-ADAS-PLAN-005`, `SCN-ADAS-ODD-001` |
| SWE4-ADAS-004 | SWE.4 | VIF code guard: validate E2E CRC/counter/data ID and dual-inverted release token before framing any CAN FD motion request, output no-request default otherwise and report Dem event `EVENT_VIF_E2E_FAIL` *(illustrative DTC event name)*. | E2E and firewall enforcement at the last point before the vehicle bus. | ASIL D *(illustrative)* / Critical | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-007`, `REQ-ADAS-VIF-012` | Static analysis, CRC/counter fault injection | `SCN-ADAS-VIF-001`, `SCN-ADAS-VIF-004`, `SCN-ADAS-NET-001` |
| SWE4-ADAS-005 | SWE.4 | DMS code guard: force `DriverState` Unknown/Unavailable unless confidence and debounce pass, keep NIR frame buffer volatile and cleared after feature extraction, and report Dem event `EVENT_DMS_UNAVAIL` *(illustrative DTC event name)*. | Truthful availability state and privacy-by-design at code level. | ASIL B *(illustrative)* / High | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-008`, `REQ-ADAS-DMS-010` | Static analysis, unit and memory-scrub test | `SCN-ADAS-DMS-005`, `SCN-ADAS-DMS-006` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-ADAS-001 | SYS.2 / SWE.1 | HSM-backed secure boot and measured launch shall verify boot images, safety-island firmware, hypervisor and VM images; debug shall be locked in series life and keys stored in HSM *(assumption/practice informed by ISO/SAE 21434 and R155)*. | Prevents tampered code and key extraction. | Security / High | `REQ-ADAS-PERCEPT-010`, `REQ-ADAS-DMS-009`, `REQ-ADAS-VIF-011` | Secure-boot negative test, debug-lock audit | `SCN-ADAS-SEC-001`, `SCN-ADAS-OTA-001` |
| SEC-ADAS-002 | SYS.2 / SWE.1 | Use AUTOSAR E2E for random-fault detection and add SecOC/MAC or authenticated transport on vehicle/sensor links where a deliberate attacker is in scope; E2E alone is not an authenticity mechanism. | Separates functional-fault detection from anti-spoofing authenticity. | Security / High | `REQ-ADAS-VIF-002`, `REQ-ADAS-PERCEPT-009`, `REQ-ADAS-VIF-010` | Spoof/replay test, MAC negative test | `SCN-ADAS-SEC-001`, `SCN-ADAS-NET-001` |
| SEC-ADAS-003 | SWE.1 / SWE.2 | Require UDS 0x27 SecurityAccess or 0x29 Authentication and vehicle-state gating for privileged routines, coding and FFI-policy writes; verify signed FFI policy version before activation and log security events. | Prevents diagnostic bypass of the actuator firewall. | Security / High | `REQ-ADAS-VIF-011`, `REQ-ADAS-VIF-010`, `IF-ADAS-VIF-008` | Penetration test, UDS fuzzing | `SCN-ADAS-DIAG-001`, `SCN-ADAS-VIF-009` |
| SEC-ADAS-004 | SWE.1 / SWE.3 | PERCEPT and DMS shall reject or flag corrupted/spoofed sensor inputs using E2E, link integrity, cross-modality plausibility and tamper detection, and record security events without raw imagery. | Mitigates phantom projection, blinding and replay attacks as a SOTIF/security interface. | Security / High | `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-009`, `REQ-ADAS-DMS-009` | Camera/radar spoof test, fuzzing | `SCN-ADAS-SEC-001`, `SCN-ADAS-PERCEPT-006` |
| SEC-ADAS-005 | SWE.1 / SWE.4 | Signed and anti-rollback software, model, map and calibration packages with A/B slots, standstill/power preconditions, post-update self-test and RXSWIN/version records; DMS frames processed only in volatile memory with immediate deletion and no biometric identification. | Satisfies R156/ISO 24089 update integrity and EU privacy expectations. | Security / High | `REQ-ADAS-DMS-008`, `REQ-ADAS-DMS-010`, `REQ-ADAS-PERCEPT-010`, `REQ-ADAS-PLAN-012` | Update rollback test, privacy audit | `SCN-ADAS-OTA-001`, `SCN-ADAS-DMS-007` |

## Level Chains

### Functional / Algorithmic Chain
Explicit `SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4` rows for the ECU (`CH-ECU-ADAS-001`) and each of the four SWCs (`CH-ECU-ADAS-002..005`). All numbers are *(illustrative)* unless cited.

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-ADAS-001 | Record | ECU and per-SWC functional and algorithmic chain record | `REQ-ADAS-PERCEPT-001..012`, `REQ-ADAS-PLAN-001..012`, `REQ-ADAS-VIF-001..014`, `REQ-ADAS-DMS-001..012` | Bidirectional trace review |
| SYS.1 | SYS1-ADAS-001 | ECU: deliver ODD-bounded L0-L3 ADAS/AD functions with driver/chassis override and safe withdrawal or MRM. | `REQ-ADAS-PLAN-007`, `REQ-ADAS-VIF-006`, `SCN-ADAS-ODD-001` | Vehicle test, HIL scenario suite |
| SYS.2 | SYS2-ADAS-001 | ECU: split Adaptive AUTOSAR Safety VM and Classic AUTOSAR safety island with controlled E2E request/release channel and default-deny firewall. | `REQ-ADAS-VIF-010`, `SWC-ADAS-PERCEPT`, `SWC-ADAS-VIF` | Architecture audit, FFI test |
| HWE | HWE-ADAS-001 | ECU: heterogeneous compute SoC plus independent lockstep safety island, HSM, PMIC/watchdog and CAN FD/Ethernet PHYs. | `ECU-ADAS-DC`, `REQ-ADAS-VIF-005` | Hardware review, SEooC audit |
| SWE.1 | SWE1-ADAS-001 | ECU: allocate software safety requirements across four SWCs with E2E, validity, safe defaults and Dem reporting. | `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS` | Traceability audit, SIL/HIL |
| SWE.2 | SWE2-ADAS-001 | ECU: Adaptive `ara::com`/EM/SM/PHM/Time Sync/UCM/IAM in Safety VM, Classic RTE/BSW on safety island, QM Linux VM isolated. | `SWC-ADAS-VIF`, `REQ-ADAS-VIF-010` | Integration test, isolation test |
| SWE.3 | SWE3-ADAS-001 | ECU: startup/self-test gating, operational/degraded/MRM state machine, debounce/hysteresis and Dem freeze frames. | `REQ-ADAS-VIF-005`, `REQ-ADAS-PLAN-006` | State-machine coverage, HIL |
| SWE.4 | SWE4-ADAS-001 | ECU: MISRA C:2025 / MISRA C++:2023 / CERT C static allocation, bounded loops, explicit init and dual-inverted safety enable. | `REQ-ADAS-VIF-005`, `REQ-ADAS-PLAN-009` | Static analysis, fault injection |
| SYS.1 | SYS1-ADAS-002 | PERCEPT: deliver fresh, time-aligned, plausibility-checked fused environment model with truthful health and SOTIF flags. | `REQ-ADAS-PERCEPT-003`, `REQ-ADAS-PERCEPT-006`, `REQ-ADAS-PERCEPT-007` | Scenario validation |
| SYS.2 | SYS2-ADAS-002 | PERCEPT: 50 ms fusion cycle, 150 ms time-sync loss invalidation, 200-500 ms health debounce *(illustrative)*. | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-008`, `REQ-ADAS-PERCEPT-012` | HIL timing and sync-loss test |
| HWE | HWE-ADAS-002 | PERCEPT hardware: camera serialisers, radar CAN FD/Ethernet, LiDAR 1000BASE-T1, ultrasonic link, gPTP hardware timestamps. | `REQ-ADAS-PERCEPT-001`, `IF-ADAS-PERCEPT-005` | Bench link and timestamp test |
| SWE.1 | SWE1-ADAS-002 | PERCEPT: reject out-of-window samples, gate confirmed tracks on cross-modality plausibility, publish only fresh models. | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-008` | SIL fault injection |
| SWE.2 | SWE2-ADAS-002 | PERCEPT: ingest, align, detect/track, fuse, plausibility and health runnables over `ara::com` with PHM checkpoints. | `IF-ADAS-PERCEPT-007`, `IF-ADAS-PERCEPT-008` | SWC integration test |
| SWE.3 | SWE3-ADAS-002 | PERCEPT module: bounded alignment window, static track table, plausibility gate, health debounce counters and return codes. | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-005` | Unit test, fault injection |
| SWE.4 | SWE4-ADAS-002 | PERCEPT code: saturated fixed-width timestamp delta, static const thresholds, bounded sensor loop, Dem on sync/plausibility fail. | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PERCEPT-011` | Static analysis, boundary test |
| SYS.1 | SYS1-ADAS-003 | PLAN: generate feasible bounded ACC/LKA/AEB requests and withdraw on envelope, deadline or approval loss. | `REQ-ADAS-PLAN-001`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006` | HIL closed-loop test |
| SYS.2 | SYS2-ADAS-003 | PLAN: 20 ms response after fresh model, local guard, 10 ms heartbeat, 30 ms approval timeout, no-request default *(illustrative)*. | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-010` | HIL timeout injection |
| HWE | HWE-ADAS-001 | PLAN hardware host: compute SoC Safety VM under hypervisor partitioning with PHM supervision, no direct vehicle-bus access. | `REQ-ADAS-PLAN-010`, `REQ-ADAS-VIF-010` | Hypervisor isolation test |
| SWE.1 | SWE1-ADAS-003 | PLAN: validate input validity, freshness and envelope before submission, E2E-protect `MotionRequest`, fail-safe on miss. | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-009` | SIL unit and integration test |
| SWE.2 | SWE2-ADAS-003 | PLAN: model-input, trajectory, envelope guard, ODD/driver supervision and monitor-heartbeat runnables. | `IF-ADAS-PLAN-001`, `IF-ADAS-PLAN-006`, `IF-ADAS-PLAN-007` | Handshake integration test |
| SWE.3 | SWE3-ADAS-003 | PLAN module: envelope clamp, request-validity struct, approval-wait timer, override cancellation, takeover/MRM trigger. | `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007` | SIL MC/DC unit test |
| SWE.4 | SWE4-ADAS-003 | PLAN code: clamp accel/steer to static const envelope, zero-request on approval timeout, MRM only on explicit ODD-exit plus non-response. | `REQ-ADAS-PLAN-001`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007` | MC/DC, static analysis |
| SYS.1 | SYS1-ADAS-004 | VIF: acquire/validate vehicle state, arbitrate requests and forward only approved E2E-protected requests with firewall enforcement. | `REQ-ADAS-VIF-001`, `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-005` | HIL arbitration and firewall test |
| SYS.2 | SYS2-ADAS-004 | VIF: 10 ms CAN FD RX/E2E, 20 ms TX with <= 5 ms jitter, 30 ms signal timeout, release-token and whitelist gate *(illustrative)*. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-013` | HIL jitter and E2E injection |
| HWE | HWE-ADAS-004 | VIF hardware: lockstep safety island MCU, CAN FD transceivers, Ethernet PHY/switch to ESC/EPS/brake-by-wire, VCU and BCM. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-006` | HIL bus-off and latency test |
| SWE.1 | SWE1-ADAS-004 | VIF: verify E2E CRC/alive/data ID and timeouts, match release token, arbitrate priority and drop unapproved requests within 20 ms. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-007`, `REQ-ADAS-VIF-010` | SIL bus fault injection |
| SWE.2 | SWE2-ADAS-004 | VIF: Classic RTE/VFB runnables for RX/E2E, SOME/IP, arbitration, firewall/release check, TX framing and Dem/Dcm. | `IF-ADAS-VIF-005`, `IF-ADAS-VIF-008`, `REQ-ADAS-VIF-010` | RTE integration test |
| SWE.3 | SWE3-ADAS-004 | VIF module: E2E check, dual-inverted release predicate, priority table, whitelist lookup, safe-default output and Dem reporting. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-004`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-012` | Unit, bit-flip and E2E injection |
| SWE.4 | SWE4-ADAS-004 | VIF code: CRC/counter/data ID and dual-inverted release check before CAN FD framing, else no-request default and Dem event. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-007`, `REQ-ADAS-VIF-012` | Static analysis, fault injection |
| SYS.1 | SYS1-ADAS-005 | DMS: report truthful driver availability and warnings, degrading to unknown/unavailable on occlusion, IR fault or low confidence. | `REQ-ADAS-DMS-004`, `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-006` | DMS fault injection |
| SYS.2 | SYS2-ADAS-005 | DMS: 10 Hz `DriverState`, <= 150 ms frame-to-output, 500 ms face loss and 2-4 s warning debounce *(illustrative)*. | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-011` | SIL replay, camera blockage HIL |
| HWE | HWE-ADAS-002 | DMS hardware: private NIR camera link, IR LED driver with current/duty eye-safety envelope, volatile frame memory. | `REQ-ADAS-DMS-001`, `REQ-ADAS-DMS-008` | Eye-safety bench, privacy audit |
| SWE.1 | SWE1-ADAS-005 | DMS: debounce drowsiness/distraction/face loss with hysteresis, publish validity, degrade to unknown/unavailable, no raw frame export. | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-005`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-008` | SIL replay, privacy audit |
| SWE.2 | SWE2-ADAS-005 | DMS: volatile capture/IR sync, feature extraction, classification, `DriverState`/`DmsWarning` publication and config validation. | `IF-ADAS-DMS-001`, `IF-ADAS-DMS-004`, `IF-ADAS-DMS-005` | Interface audit, memory inspection |
| SWE.3 | SWE3-ADAS-005 | DMS module: driver-availability state enum, confidence/debounce counters, warning escalation and unknown-state fallback. | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-004`, `REQ-ADAS-DMS-006` | Unit test, classifier replay |
| SWE.4 | SWE4-ADAS-005 | DMS code: force Unknown/Unavailable unless confidence and debounce pass, scrub volatile frames, report Dem event. | `REQ-ADAS-DMS-003`, `REQ-ADAS-DMS-006`, `REQ-ADAS-DMS-008`, `REQ-ADAS-DMS-010` | Static analysis, memory-scrub test |

### Safety Chain (ISO 26262)
`CH-ECU-ADAS-006`: illustrative SG-ADAS-01..04 chain; ASIL and FTTI are assumptions pending vehicle HARA.

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-ECU-ADAS-006 | Record | ISO 26262 illustrative SG-ADAS-01..04 safety goal to code guard chain | `SG-ADAS-01`, `SG-ADAS-02`, `SG-ADAS-03`, `SG-ADAS-04` | HARA / FTA / FMEA review |
| SYS.1 | SF-ADAS-001 | SG-ADAS-01: avoid unintended longitudinal/lateral motion request beyond driver intent and vehicle envelope; safe state = withdrawal or controlled stop/MRM. | ASIL D *(illustrative)* / FTTI 150 ms *(illustrative, HARA pending)* | `SG-ADAS-01`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-VIF-005`, `SCN-ADAS-FAIL-001` | HARA review, vehicle fault injection |
| SYS.2 | SF-ADAS-002 | TSR: ASIL B(D) planning/request leg plus independent ASIL B(D) safety-island monitor and VIF firewall; separate clock/reset/power, controlled channel and DFA. | ASIL B(D) + ASIL B(D) -> ASIL D *(illustrative; DFA pending)* / monitor reaction 10-30 ms *(illustrative)* | `SG-ADAS-01`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-010` | DFA, FFI and interference testing |
| SWE.1 | SF-ADAS-003 | SSR: SG-ADAS-02 AEB availability with bounded braking or driver warning; SG-ADAS-03 truthful DMS driver availability; SG-ADAS-04 fresh plausible perception. | ASIL D / B / B *(illustrative)* / 150 ms end-to-end *(illustrative)* | `SG-ADAS-02`, `SG-ADAS-03`, `SG-ADAS-04`, `REQ-ADAS-PLAN-004`, `REQ-ADAS-DMS-006`, `REQ-ADAS-PERCEPT-002` | SIL fault injection, HIL scenario suite |
| SWE.1 | SF-ADAS-004 | SSR: E2E CRC/counter/data ID and timeout on vehicle signals and `MotionRequest`, health/freshness gating on fused model, Dem reporting on failure. | ASIL B/D *(illustrative)* / 30 ms signal timeout *(illustrative)* | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-007`, `REQ-ADAS-PLAN-009`, `REQ-ADAS-PERCEPT-008` | AUTOSAR E2E bus fault injection |
| SWE.3 | SF-ADAS-006 | Module mechanisms: time-align gate and plausibility in PERCEPT, envelope guard and cancel timer in PLAN, dual-inverted release and firewall in VIF, debounce and unknown fallback in DMS. | ASIL B/D *(illustrative)* / withdrawal within 50 ms *(illustrative)* | `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-005`, `REQ-ADAS-DMS-006` | Unit test, MC/DC, bit-flip injection |
| SWE.4 | SF-ADAS-007 | Code guards: reject stale timestamps, clamp motion requests, verify E2E and dual-inverted release before CAN FD framing, force DMS Unknown on low confidence, trigger MRM on unacknowledged takeover. | ASIL B/D *(illustrative)* / 30 ms approval timeout *(illustrative)* | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PLAN-001`, `REQ-ADAS-VIF-005`, `REQ-ADAS-DMS-003`, `REQ-ADAS-PLAN-007` | Static analysis (MISRA C:2025), fault injection |
| SWE.4 | SF-ADAS-008 | Safe-default code path with static allocation, Dem event reporting and no-request output when watchdog, lockstep, PMIC or heartbeat supervision fails. | ASIL D *(illustrative)* / 10-30 ms detection/reaction *(illustrative)* | `SG-ADAS-01`, `REQ-ADAS-VIF-014`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-012` | Watchdog/heartbeat injection, HIL |

### Non-Functional / Interface Chain
`CH-ECU-ADAS-007`: timing, resource and interface allocation from vehicle target to defensive C/C++ constructs.

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-ADAS-007 | Record | NFR and interface chain record for timing, resource and signal decomposition | `NFR-ADAS-001..006`, `IF-ADAS-001..007` | Timing analysis and interface review |
| SYS.1 | NFR-ADAS-001 | Sense-to-actuation request latency <= 150 ms *(illustrative)*, FTTI derived from HARA. | `REQ-ADAS-PERCEPT-012`, `REQ-ADAS-PLAN-010`, `REQ-ADAS-VIF-013` | End-to-end HIL timing trace |
| SYS.2 | NFR-ADAS-002 | 10 ms CAN FD RX and monitor heartbeat, 20 ms request TX with <= 5 ms jitter, 50 ms perception/planning, 100 ms DMS, 125 ms gPTP *(illustrative)*. | `REQ-ADAS-VIF-013`, `REQ-ADAS-PERCEPT-008`, `REQ-ADAS-DMS-011` | WCET and jitter measurement |
| SWE.1 | IF-ADAS-001 | Bounded sensor ingestion with gPTP timestamps, E2E and per-modality age limits *(10 ms residual skew and 150 ms sync-loss timeout illustrative)*. | `IF-ADAS-PERCEPT-001`, `IF-ADAS-PERCEPT-005`, `REQ-ADAS-PERCEPT-001`, `REQ-ADAS-PERCEPT-002` | Timestamp fault injection |
| SWE.1 | IF-ADAS-003 | CAN FD vehicle signals with AUTOSAR E2E CRC/alive/data ID, 10 ms cycle and 30 ms timeout *(illustrative)*. | `IF-ADAS-VIF-003`, `IF-ADAS-VIF-007`, `REQ-ADAS-VIF-001`, `REQ-ADAS-VIF-002` | Bus CRC/counter/timeout injection |
| SWE.3 | IF-ADAS-004 | E2E `MotionRequest` plus heartbeat and matching `SafetyRelease` token with 30 ms approval timeout *(illustrative)*. | `IF-ADAS-PLAN-006`, `IF-ADAS-PLAN-010`, `IF-ADAS-VIF-005`, `REQ-ADAS-PLAN-009` | Release-token mismatch injection |
| SWE.3 | NFR-ADAS-003 | PHM deadline supervision and QM workload shedding before safety deadlines; late results marked invalid. | `REQ-ADAS-PERCEPT-012`, `REQ-ADAS-PLAN-010`, `REQ-ADAS-DMS-011`, `REQ-ADAS-VIF-010` | PHM overrun test, QM stress |
| SWE.4 | NFR-ADAS-006 | Static allocation, bounded loops, fixed-width counters, WCET <= 2 ms and RAM <= 64 KB per safety-island SWC *(illustrative)*. | `REQ-ADAS-VIF-013`, `SWC-ADAS-VIF`, `REQ-ADAS-PLAN-006` | Static analysis, linker map, WCET |

### Hardware and Domain Chain
`CH-ECU-ADAS-008`: vehicle/domain intent down to hardware requirements HWE.1-HWE.3.

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-ECU-ADAS-008 | Record | Hardware and domain chain record from vehicle intent to HWE.1-HWE.3 | `DOM-ADAS-001`, `HWE-ADAS-001..006` | Architecture and hardware review |
| DOM | DOM-ADAS-001 | SAE J3016 L0-L3 ADAS/AD with cross-domain chassis/powertrain/body/HMI ownership and ODD-bounded automated driving. | `ECU-ADAS-DC`, `REQ-ADAS-PLAN-007`, `REQ-ADAS-VIF-006` | Domain architecture review |
| SYS.1 | SYS1-ADAS-001 | Vehicle-level safe ADAS behaviour with driver override, safe state or MRM. | `REQ-ADAS-VIF-005`, `SCN-ADAS-ODD-001` | Vehicle and HIL test |
| SYS.2 | SYS2-ADAS-001 | Allocate PERCEPT/PLAN/DMS to compute Safety VM and VIF/monitor to independent safety island with E2E controlled channel. | `REQ-ADAS-VIF-010`, `SWC-ADAS-VIF` | Architecture and FFI audit |
| HWE.1 | HWE-ADAS-001 | Compute SoC plus lockstep safety island MCU, HSM and memory architecture. | `ECU-ADAS-DC`, `REQ-ADAS-VIF-005` | Hardware review, SEooC audit |
| HWE.1 | HWE-ADAS-002 | Camera, radar, LiDAR, ultrasonic and DMS NIR/IR links with deserialisers/PHYs and hardware timestamps. | `REQ-ADAS-PERCEPT-001`, `REQ-ADAS-DMS-001` | Bench link test |
| HWE.2 | HWE-ADAS-003 | KL30/KL15 supply, PMIC/SBC voltage monitor, watchdog/error pin and Sleep wake logic. | `REQ-ADAS-VIF-014`, `REQ-BODY-SYS-006` | Supply transient bench |
| HWE.2 | HWE-ADAS-004 | CAN FD and Automotive Ethernet transceivers to ESC/EPS/brake-by-wire, VCU, BCM and gateway/HMI. | `REQ-ADAS-VIF-002`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-006` | HIL bus-off and latency test |
| HWE.3 | HWE-ADAS-005 | Separate clock/reset/power domains, no shared writable memory, hypervisor IOMMU/MPU isolation. | `REQ-ADAS-VIF-010`, `REQ-BODY-SYS-026` | Interference fault injection |
| HWE.3 | HWE-ADAS-006 | Hardware time-sync trigger and thermal sensing with QM-first load shedding. | `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-VIF-014` | Time sync and thermal test |

## Vehicle-to-Stack Context Diagram
`CH-ECU-ADAS-001`, `CH-ECU-ADAS-002..005`: unbroken trace from driver/vehicle intent through domain, ECU hardware, SWCs, modules and SWE.4 guards. Traces `DOM-ADAS-001`, `SYS1-ADAS-001..005`, `SYS2-ADAS-001..005`, `HWE-ADAS-001..006`, `SWE1-ADAS-001..005`, `SWE2-ADAS-001..005`, `SWE3-ADAS-001..005`, `SWE4-ADAS-001..005`.

```mermaid
flowchart TD
    V["Vehicle and Driver - ODD, override, takeover"] --> D["ADAS AD Domain - DOM, regulations, feature policy"]
    D --> ECU["ECU-ADAS-DC - SYS.1 and SYS.2 allocation"]
    ECU --> HW["HWE - compute SoC, lockstep safety island, HSM, sensors, brake and steer links"]
    HW --> AP["Adaptive AUTOSAR Safety VM - POSIX"]
    HW --> CP["Classic AUTOSAR Safety Island"]
    AP --> PER["SWC-ADAS-PERCEPT"]
    AP --> PLAN["SWC-ADAS-PLAN"]
    AP --> DMS["SWC-ADAS-DMS"]
    CP --> VIF["SWC-ADAS-VIF and safety monitor"]
    PER --> MPER["PERCEPT modules - time align, fusion, plausibility, health"]
    PLAN --> MPLAN["PLAN modules - trajectory, envelope guard, MRM trigger"]
    DMS --> MDMS["DMS modules - classification, debounce, availability state"]
    VIF --> MVIF["VIF modules - E2E, arbitration, release token, firewall"]
    MPER --> C1["SWE.4 - bounded timestamp delta, plausibility gate, Dem"]
    MPLAN --> C2["SWE.4 - envelope clamp, fail-safe zero, MRM guard"]
    MDMS --> C3["SWE.4 - unknown-state fallback, volatile frame scrub"]
    MVIF --> C4["SWE.4 - E2E CRC and dual-inverted release guard"]
    C1 --> ACT["Approved motion request to chassis ESC EPS brake-by-wire"]
    C2 --> ACT
    C3 --> ACT
    C4 --> ACT
```

## System Architecture Diagram
`CH-ECU-ADAS-008`: ADAS DC system architecture with camera, radar, LiDAR, ultrasonic, HPC compute partition, safety island and brake/steer vehicle interfaces. Traces `SYS2-ADAS-001`, `HWE-ADAS-001..006`, `IF-ADAS-001`, `IF-ADAS-003`, `IF-ADAS-004`, `IF-ADAS-005`.

```mermaid
flowchart LR
    subgraph SENS["Sensors and private links"]
        CAM["Cameras - GMSL or MIPI CSI-2"]
        RAD["Radar - CAN FD or Ethernet"]
        LID["LiDAR - 1000BASE-T1"]
        USS["Ultrasonic via parking ECU"]
        DMSCAM["DMS NIR camera and IR LED driver"]
    end
    subgraph ADCU["ECU-ADAS-DC"]
        HPC["HPC Compute SoC - CPU GPU NPU ISP, LPDDR, flash"]
        HYP["Hypervisor - spatial and temporal isolation"]
        SVM["Safety VM - Adaptive AUTOSAR on POSIX"]
        RVM["Rich VM - Linux QM logging and staging"]
        SI["Safety Island MCU - lockstep, own clock and power"]
        MON["Independent safety monitor and MRM sequencer"]
        VIF["SWC-ADAS-VIF - firewall and Classic RTE"]
        HSM["HSM - secure boot, keys, crypto"]
        PMIC["PMIC and watchdog - KL30 KL15, error pin"]
    end
    subgraph VEH["Vehicle interfaces and actuators"]
        CHASSIS["Chassis ESC EPS brake-by-wire - CAN FD"]
        VCU["Powertrain VCU and inverter - CAN FD"]
        BODY["Body BCM - telltales, hazard, cleaning"]
        GW["Gateway and Ethernet backbone - SOME/IP, gPTP, DoIP"]
        HMI["Cockpit HMI and cluster"]
    end
    CAM --> HPC
    RAD --> HPC
    LID --> HPC
    USS --> HPC
    DMSCAM --> HPC
    HPC --> HYP
    HYP --> SVM
    HYP --> RVM
    HSM --> HPC
    HSM --> SI
    PMIC --> SI
    PMIC --> HPC
    SVM -->|"E2E MotionRequest"| MON
    MON -->|"SafetyRelease or Fallback"| VIF
    VIF -->|"E2E CAN FD brake and steer requests"| CHASSIS
    VIF -->|"E2E torque and gear requests"| VCU
    VIF -->|"warning, hazard and cleaning requests"| BODY
    VIF <-->|"SOME/IP services and E2E frames"| GW
    GW --> HMI
    CHASSIS -->|"wheel speeds, yaw, brake status"| VIF
    VCU -->|"gear, torque limits"| VIF
    BODY -->|"door, power mode"| VIF
    MON -->|"safe default and MRM path"| VIF
```

## Functional and Algorithmic Flow Diagram
`CH-ECU-ADAS-002..005` and `CH-ECU-ADAS-006`: perception -> fusion -> planning flow with time-sync, plausibility, health and safe-state branches. Traces `ALG-ADAS-001..008`, `REQ-ADAS-PERCEPT-002`, `REQ-ADAS-PERCEPT-004`, `REQ-ADAS-PLAN-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-DMS-006`, `REQ-ADAS-VIF-005`.

```mermaid
flowchart TD
    SEN["Camera radar LiDAR ultrasonic samples"] --> SYNC{"Time sync within 10 ms window"}
    SYNC -->|"No - sync loss beyond 150 ms"| PINV["Perception invalid, DTC and degradation"]
    SYNC -->|"Yes"| DET["Detection, tracking and fusion"]
    DET --> PLAUS{"Cross-modality plausibility and health gate"}
    PLAUS -->|"Rejected or single unverified modality"| LOWCONF["Downgrade confidence or reject track"]
    LOWCONF --> DEG["Degraded ODD and sensor mask"]
    PLAUS -->|"Plausible"| MODEL["FusedEnvironmentModel with E2E and freshness"]
    DMS["DMS driver availability and confidence"] --> ODD["ODD and driver-state supervision"]
    MODEL --> ODD
    DEG --> ODD
    PINV --> ODD
    ODD -->|"ODD exit, DMS unavailable or non-response"| TO["Takeover escalation via HMI"]
    TO -->|"Driver takes over"| WD["Withdraw ADAS request to ready"]
    TO -->|"No response"| MRM["Fallback or MRM to controlled stop with hazard lamps"]
    ODD -->|"Within ODD"| PLAN["Trajectory and bounded motion request"]
    PLAN --> GUARD{"Envelope, input validity and deadline pass"}
    GUARD -->|"No"| SAFE["No-request zero-safe default and Dem event"]
    GUARD -->|"Yes"| MON{"Safety-island approval and E2E release match"}
    MON -->|"No"| SAFE
    MON -->|"Yes"| VIF["VIF arbitration and firewall check"]
    VIF -->|"Driver or ESC override"| WD
    VIF -->|"Approved"| ACT["E2E CAN FD motion request to chassis"]
    SAFE --> MRM
```

## Interaction Sequence Diagram
`CH-ECU-ADAS-003`, `CH-ECU-ADAS-004`, `CH-ECU-ADAS-006`: radar loss, degradation, takeover escalation, minimal-risk manoeuvre fallback and Dem reporting. Traces `REQ-ADAS-PERCEPT-005`, `REQ-ADAS-PERCEPT-006`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007`, `REQ-ADAS-DMS-004`, `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-008`, `REQ-ADAS-VIF-012`, `SCN-ADAS-SENS-001`, `SCN-ADAS-ODD-001`.

```mermaid
sequenceDiagram
    autonumber
    participant DRV as Driver and Vehicle
    participant SEN as Sensors and Time Sync
    participant PER as SWC-ADAS-PERCEPT
    participant DMS as SWC-ADAS-DMS
    participant PLN as SWC-ADAS-PLAN
    participant MON as Safety Island Monitor
    participant VIF as SWC-ADAS-VIF
    participant DEM as Dem and Diagnostics
    participant CHA as Chassis ESC EPS and BCM
    DRV->>SEN: Feature engaged inside ODD
    SEN->>PER: Aligned camera radar LiDAR ultrasonic samples
    DMS->>PLN: DriverState attentive with validity
    PER->>PLN: FusedEnvironmentModel and SensorHealthStatus
    PLN->>MON: E2E MotionRequest and heartbeat
    MON->>VIF: SafetyRelease with matching token
    VIF->>CHA: E2E brake and steer request
    SEN--xPER: Radar timeout and E2E failure
    PER->>PER: Debounce sensor health 200 to 500 ms
    PER->>PLN: Reduced degradation level and reduced ODD
    PER->>DEM: Report sensor timeout DTC with freeze frame
    PLN->>DRV: Escalating takeover request via VIF and HMI
    DMS->>PLN: DriverState unavailable after persistent non-response
    PLN->>MON: Withdraw MotionRequest and request fallback
    MON->>VIF: FallbackCommand MRM controlled stop
    VIF->>CHA: Bounded stop request and hazard lamps via BCM
    VIF->>DEM: Report MRM and release mismatch context
    CHA-->>VIF: Applied brake status and standstill
    VIF-->>PLN: VehicleStatusFeedback standstill
    PLN->>DRV: Safe stop reached, fresh re-engagement required
```

## SWC and Software Architecture Diagram
`CH-ECU-ADAS-001..005`, `CH-ECU-ADAS-007`: Adaptive AUTOSAR / POSIX SWC architecture on the compute SoC and Classic AUTOSAR on the safety island. Traces `SWE2-ADAS-001..005`, `REQ-ADAS-VIF-010`, `IF-ADAS-004`, `IF-ADAS-007`.

```mermaid
flowchart TD
    subgraph SOC["Compute SoC"]
        HV["Type 1 Hypervisor - memory CPU interrupt and IO isolation"]
        subgraph SVM["Safety VM - certified POSIX with Adaptive AUTOSAR"]
            ARA["ara::com, Execution Management, State Management, PHM, Time Sync, Diagnostics, IAM, UCM"]
            PER["SWC-ADAS-PERCEPT - ingest, align, detect, fuse, plausibility, health"]
            PLN["SWC-ADAS-PLAN - trajectory, envelope guard, ODD, monitor handshake"]
            DMS["SWC-ADAS-DMS - NIR capture, classification, debounce, availability"]
            ARA --> PER
            ARA --> PLN
            ARA --> DMS
            PER -->|"FusedEnvironmentModel and SensorHealthStatus"| PLN
            DMS -->|"DriverState and DmsWarning"| PLN
        end
        subgraph RVM["Rich VM - Linux QM"]
            LOG["Logging, visualization, OTA staging, tooling"]
        end
        HV --> SVM
        HV --> RVM
    end
    subgraph ISL["Safety Island MCU - lockstep with Classic AUTOSAR"]
        RTE["Classic RTE and VFB"]
        VIF["SWC-ADAS-VIF - RX E2E, arbitration, release check, firewall, TX"]
        MON["Independent safety monitor, MRM sequencer, WdgM"]
        BSW["BSW - Com, CanIf, CanTp, Dcm, Dem, NvM, E2E, WdgIf"]
        POL["Signed FFI whitelist policy"]
        RTE --> VIF
        MON -->|"SafetyRelease or FallbackCommand"| VIF
        POL --> VIF
        VIF --> BSW
    end
    PLN -->|"Controlled IPC with E2E MotionRequest and heartbeat"| MON
    VIF -->|"VehicleStatusFeedback with E2E"| PLN
    LOG -.->|"No direct actuator path"| MON
```

## State Flow and State Machine
`CH-ECU-ADAS-001`, `CH-ECU-ADAS-005` and `CH-ECU-ADAS-006`: ECU operational, degraded, takeover, MRM and fault states with guard conditions and recovery hysteresis. Traces `REQ-ADAS-VIF-005`, `REQ-ADAS-VIF-014`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-PLAN-007`, `REQ-ADAS-DMS-006`, `SCN-ADAS-ODD-001`, `SCN-ADAS-PWR-001`.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Sleep: KL30 applied
    Sleep --> SelfTest: validated wake event
    SelfTest --> Ready: BIST secure boot and calibration pass
    SelfTest --> Fault: self test or policy failure
    Ready --> Active: driver engages feature and ODD valid
    Active --> Degraded: sensor loss time sync loss DMS unavailable or thermal limit
    Degraded --> Active: all conditions valid after recovery hysteresis
    Active --> TakeoverPending: ODD exit or driver unavailable
    Degraded --> TakeoverPending: no recovery or driver unavailable
    TakeoverPending --> Ready: driver takes over and withdraws request
    TakeoverPending --> MRM: escalation timeout and driver non response
    Active --> MRM: critical fault or missing safety release
    Degraded --> MRM: safety chain degraded to unsafe
    MRM --> SafeStop: controlled stop with hazard lamps
    SafeStop --> Ready: standstill and fault cleared with fresh engagement
    SafeStop --> Fault: service required
    Active --> Ready: driver cancels or overrides
    Degraded --> Ready: driver cancels or overrides
    Ready --> Sleep: ignition off and shutdown complete
    Fault --> SelfTest: service reset
    Sleep --> Off: KL30 removed
```

## Module Design and Code-Level Design
`CH-ECU-ADAS-009`: SWE.3 module contracts for all four SWCs and SWE.4 MISRA C:2025 / MISRA C++:2023 / CERT C code-level patterns covering sensor time-sync and fusion plausibility, E2E on vehicle signals, DMS driver-availability state and fallback/MRM trigger. All budgets, thresholds and Dem event names below are **(illustrative)**.

**SWE.3 module contract (illustrative):**

| Module / SWC | Runnable and task period | Ports | Internal static data | Error handling and return codes | Budget (illustrative) |
|---|---|---|---|---|---|
| `AdasPercept_AlignFuse` / `SWC-ADAS-PERCEPT` | `Percept_MainRunnable`, 50 ms | `Rte_Read_CamFrame`, `Rte_Read_RadarObj`, `Rte_Read_LidarCloud`, `Rte_Read_UssRange`, `Rte_Read_TimeQuality`, `Rte_Write_FusedModel`, `Rte_Write_SensorHealth`, `Dem_SetEventStatus` | `static AdasTrackTable_s TrackTbl[ADAS_MAX_TRACKS]`; per-modality timestamp and health counters; static const plausibility thresholds | `ADAS_OK`, `ADAS_ERR_SYNC_LOSS`, `ADAS_ERR_PLAUS_FAIL`, `ADAS_ERR_TIMEOUT`; invalid model and `EVENT_PERCEPT_SYNC` / `EVENT_PERCEPT_PLAUS` Dem events | WCET <= 30 ms compute safety VM; RAM <= 64 KB |
| `AdasPlan_GuardAndMrm` / `SWC-ADAS-PLAN` | `Plan_MainRunnable`, 50 ms; guard at 20 ms | `Rte_Read_FusedModel`, `Rte_Read_DriverState`, `Rte_Read_VehicleFeedback`, `Rte_Write_MotionRequest`, `Rte_Write_Heartbeat`, `Rte_Write_HmiRequest`, `Dem_SetEventStatus` | static request-validity struct, approval-wait timer, driver-non-response timer, static const envelope table | `ADAS_OK`, `ADAS_ERR_INPUT_INVALID`, `ADAS_ERR_ENVELOPE`, `ADAS_ERR_APPROVAL_TIMEOUT`, `ADAS_MRM_TRIGGER`; zero-safe default and Dem event | WCET <= 20 ms; response within 20 ms of fresh model |
| `AdasVif_E2EArbitrate` / `SWC-ADAS-VIF` | `Vif_RxRunnable`, 10 ms; `Vif_TxRunnable`, 20 ms | `Rte_Read_VehSigCanFd`, `Rte_Read_MotionRequest`, `Rte_Read_SafetyRelease`, `Rte_Write_ApprovedFrame`, `Rte_Write_VehicleFeedback`, `Dem_SetEventStatus`, `WdgM_CheckpointReached` | static E2E context per PDU, dual-inverted release predicate (`u8_Release` / `u8_ReleaseInv`), static const whitelist and priority table | `ADAS_OK`, `ADAS_ERR_E2E`, `ADAS_ERR_TIMEOUT`, `ADAS_ERR_RELEASE_MISMATCH`, `ADAS_ERR_FIREWALL`; no-request default and Dem event | WCET <= 2 ms; RAM <= 64 KB; TX jitter <= 5 ms |
| `AdasDms_Availability` / `SWC-ADAS-DMS` | `Dms_MainRunnable`, 100 ms | `Rte_Read_NirFrame`, `Rte_Read_IrFeedback`, `Rte_Write_DriverState`, `Rte_Write_DmsWarning`, `Dem_SetEventStatus` | volatile frame buffer cleared after extraction, confidence history ring, debounce/hysteresis counters, static availability state enum | `ADAS_OK`, `ADAS_ERR_CAM_BLOCKED`, `ADAS_ERR_IR_FAULT`, `ADAS_ERR_LOW_CONF`; Unknown/Unavailable state and Dem event | frame-to-output <= 150 ms; no raw image persistence |

**SWE.4 code-level pattern (MISRA C:2025 for Classic C units, MISRA C++:2023 for Adaptive C++ units, CERT C defensiveness - illustrative):** static allocation only, bounded loops, explicit initialisation, fixed-width saturation-safe timestamp and debounce counters, E2E CRC/counter/data ID and dual-inverted safety storage before actuation, Dem guards and safe defaults.

```c
/* SWE.4 - ADAS/AD domain controller defensive guards (illustrative values and event names) */
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define ADAS_SYNC_WIN_MS     10U
#define ADAS_SYNC_LOSS_MS    150U
#define ADAS_APPROVAL_TOUT   30U
#define ADAS_MRM_ESCAL_MS    5000U
#define ADAS_MAX_ACCEL       3000U   /* 0.01 m/s2 units, illustrative */
#define ADAS_MAX_DECEL       8000U   /* 0.01 m/s2 units, illustrative */
#define ADAS_E2E_DATA_ID     0x5AU
#define ADAS_RELEASE_OK      0xA5U
#define ADAS_RELEASE_INV     0x5AU

typedef enum {
    ADAS_RETURN_OK = 0,
    ADAS_RETURN_ERR_SYNC,
    ADAS_RETURN_ERR_PLAUS,
    ADAS_RETURN_ERR_E2E,
    ADAS_RETURN_ERR_RELEASE,
    ADAS_RETURN_ERR_CONF
} AdasReturn_e;

typedef enum {
    ADAS_DRV_UNKNOWN = 0,
    ADAS_DRV_UNAVAILABLE,
    ADAS_DRV_DEGRADED,
    ADAS_DRV_ATTENTIVE,
    ADAS_DRV_DROWSY,
    ADAS_DRV_DISTRACTED
} AdasDriverState_e;

typedef struct {
    uint32_t SyncedTimestamp_us;
    uint32_t ModelTimestamp_us;
    uint16_t ConfirmationVote;
    uint8_t  SensorHealthMask;
    uint8_t  PlausibilityPass;
} AdasFusionInput_s;

typedef struct {
    uint16_t AccelReq;
    uint16_t DecelReq;
    int16_t  SteerReq;
    uint8_t  RequestValid;
} AdasMotionReq_s;

typedef struct {
    uint32_t E2E_Counter;
    uint8_t  E2E_Crc;
    uint8_t  E2E_DataId;
} AdasE2eCtx_s;

static uint8_t s_u8_Release;
static uint8_t s_u8_ReleaseInv;
static uint32_t s_u32_ApprovalTimer_ms;
static uint32_t s_u32_TakeoverTimer_ms;
static AdasE2eCtx_s s_E2eCtx;

/* Dem and RTE service prototypes are platform-generated (illustrative). */
extern void Dem_SetEventStatus(uint8_t EventId, uint8_t Status);
extern uint8_t Adas_E2e_CheckCrc(const uint8_t *Data, uint8_t Len, uint8_t CrcRx, uint8_t CounterRx, uint8_t CounterExp, uint8_t DataId);

/* SWE.4 PERCEPT: time-sync and cross-modality plausibility gate (REQ-ADAS-PERCEPT-002/-004) */
static AdasReturn_e Adas_CheckFusionPlausibility(const AdasFusionInput_s *Input)
{
    AdasReturn_e Ret = ADAS_RETURN_OK;
    uint32_t Age_us;
    bool b_SyncValid;
    bool b_Plausible;

    if (Input == NULL) {
        Ret = ADAS_RETURN_ERR_PLAUS;
    } else {
        /* Saturating fixed-width timestamp difference; no signed underflow. */
        if (Input->ModelTimestamp_us >= Input->SyncedTimestamp_us) {
            Age_us = Input->ModelTimestamp_us - Input->SyncedTimestamp_us;
        } else {
            Age_us = Input->SyncedTimestamp_us - Input->ModelTimestamp_us;
        }
        b_SyncValid = ((Age_us <= (ADAS_SYNC_WIN_MS * 1000U)) &&
                       (Input->SensorHealthMask != 0U));
        b_Plausible = ((Input->ConfirmationVote >= 2U) &&
                       (Input->PlausibilityPass != 0U));
        if (!b_SyncValid) {
            Ret = ADAS_RETURN_ERR_SYNC;
            (void)Dem_SetEventStatus(0x01U, 0x02U); /* EVENT_PERCEPT_SYNC, FAILED */
        } else if (!b_Plausible) {
            Ret = ADAS_RETURN_ERR_PLAUS;
            (void)Dem_SetEventStatus(0x02U, 0x02U); /* EVENT_PERCEPT_PLAUS, FAILED */
        } else {
            Ret = ADAS_RETURN_OK;
        }
    }
    return Ret;
}

/* SWE.4 VIF: E2E on vehicle signals and dual-inverted SafetyRelease (REQ-ADAS-VIF-002/-005) */
static bool Adas_ReleaseAndE2eOk(const uint8_t *FrameData, uint8_t FrameLen,
                                 const AdasE2eCtx_s *E2e, uint8_t CrcRx,
                                 uint8_t CounterRx, uint8_t Release, uint8_t ReleaseInv)
{
    bool b_Ok = false;
    uint8_t u8_CrcOk;

    if ((FrameData != NULL) && (E2e != NULL) && (FrameLen > 0U)) {
        u8_CrcOk = Adas_E2e_CheckCrc(FrameData, FrameLen, CrcRx, CounterRx,
                                     E2e->E2E_Counter, E2e->E2E_DataId);
        if ((u8_CrcOk != 0U) && (E2e->E2E_DataId == ADAS_E2E_DATA_ID)) {
            /* Dual-inverted storage detects single-bit corruption of the release token. */
            b_Ok = ((Release == ADAS_RELEASE_OK) && (ReleaseInv == ADAS_RELEASE_INV) &&
                    (s_u8_Release == ADAS_RELEASE_OK) && (s_u8_ReleaseInv == ADAS_RELEASE_INV));
        }
        if (!b_Ok) {
            (void)Dem_SetEventStatus(0x03U, 0x02U); /* EVENT_VIF_E2E_FAIL, FAILED */
        }
    }
    return b_Ok;
}

/* SWE.4 DMS: driver-availability state never defaults to attentive (REQ-ADAS-DMS-003/-006) */
static AdasDriverState_e Adas_UpdateDriverAvailability(uint16_t Confidence,
                                                       uint16_t DebounceCnt,
                                                       uint8_t IrFault,
                                                       uint8_t WarningActive)
{
    AdasDriverState_e State = ADAS_DRV_UNKNOWN;

    if ((IrFault != 0U) || (Confidence < 50U)) {
        State = ADAS_DRV_UNAVAILABLE;
        (void)Dem_SetEventStatus(0x04U, 0x02U); /* EVENT_DMS_UNAVAIL, FAILED */
    } else if (DebounceCnt < 5U) {
        State = ADAS_DRV_DEGRADED;
    } else if (WarningActive != 0U) {
        State = ADAS_DRV_DROWSY;
    } else {
        State = ADAS_DRV_ATTENTIVE;
    }
    return State;
}

/* SWE.4 PLAN: envelope clamp, fail-safe zero and MRM trigger (REQ-ADAS-PLAN-001/-006/-007) */
static AdasMotionReq_s Adas_GuardMotionRequest(const AdasMotionReq_s *Raw,
                                               bool b_ApprovalValid,
                                               bool b_OddValid,
                                               AdasDriverState_e DriverState,
                                               uint32_t NoResponse_ms)
{
    AdasMotionReq_s Out = { 0U, 0U, 0, 0U }; /* Explicit zero-safe default */
    bool b_MrmTrigger;

    if (Raw != NULL) {
        b_MrmTrigger = ((!b_OddValid) &&
                        ((DriverState == ADAS_DRV_UNAVAILABLE) ||
                         (DriverState == ADAS_DRV_DROWSY)) &&
                        (NoResponse_ms >= ADAS_MRM_ESCAL_MS));
        if (b_MrmTrigger) {
            (void)Dem_SetEventStatus(0x05U, 0x02U); /* EVENT_PLAN_MRM, FAILED */
            Out.DecelReq = ADAS_MAX_DECEL;          /* Bounded stop request via monitor */
            Out.RequestValid = 0U;                  /* Withdraw ADAS request */
        } else if (b_ApprovalValid && b_OddValid && (DriverState != ADAS_DRV_UNAVAILABLE)) {
            Out.AccelReq = (Raw->AccelReq <= ADAS_MAX_ACCEL) ? Raw->AccelReq : ADAS_MAX_ACCEL;
            Out.DecelReq = (Raw->DecelReq <= ADAS_MAX_DECEL) ? Raw->DecelReq : ADAS_MAX_DECEL;
            Out.SteerReq = Raw->SteerReq;
            Out.RequestValid = 1U;
        } else {
            Out.RequestValid = 0U;
        }
    }
    return Out;
}

/* SWE.4 integration guard called by the 20 ms VIF TX runnable. */
static void Adas_VifTxGuard(const uint8_t *FrameData, uint8_t FrameLen,
                            const AdasE2eCtx_s *E2e, uint8_t CrcRx,
                            uint8_t CounterRx, uint8_t Release, uint8_t ReleaseInv,
                            const AdasMotionReq_s *Approved)
{
    static AdasMotionReq_s s_SafeReq = { 0U, 0U, 0, 0U }; /* Static allocation */

    if (Adas_ReleaseAndE2eOk(FrameData, FrameLen, E2e, CrcRx, CounterRx,
                             Release, ReleaseInv) &&
        (Approved != NULL) && (Approved->RequestValid != 0U) &&
        (s_u32_ApprovalTimer_ms <= ADAS_APPROVAL_TOUT)) {
        s_SafeReq = *Approved;
        /* Rte_Write_ApprovedFrame(&s_SafeReq) would follow here. */
    } else {
        s_SafeReq.AccelReq = 0U;
        s_SafeReq.DecelReq = 0U;
        s_SafeReq.SteerReq = 0;
        s_SafeReq.RequestValid = 0U;
        (void)Dem_SetEventStatus(0x06U, 0x02U); /* EVENT_VIF_RELEASE, FAILED */
    }
}
```

For Adaptive AUTOSAR C++ units, `ara::com` proxy/skeleton samples and perception/DMS inference wrappers shall follow MISRA C++:2023 and the AUTOSAR C++14 guidelines: no dynamic allocation in cyclic safety runnables, RAII only outside the real-time path, fixed-capacity containers, explicit `std::optional` validity checks before publishing `FusedEnvironmentModel` or `DriverState`, bounded loops over sensor modality arrays, and zero raw-frame serialisation or logging. MC/DC and fault-injection evidence is required for every guard above.

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASILs originate from HARA (severity, exposure, controllability); ISO 26262-3 concept phase, -4 system, -5 hardware, -6 software, -9 decomposition/coexistence/DFA; no standard assigns ASIL D to all ADAS features | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [ISO 26262 roadmap](../../book/08-standards/iso-26262-roadmap.md) | Standard; all ASIL/FTTI values in this page are (illustrative) pending HARA |
| ISO 21448:2022 SOTIF covers hazards from functional insufficiencies and foreseeable misuse without malfunction; ASIL does not solve fog, glare, occlusion or out-of-distribution perception limits | [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) | Standard; mitigation flags and debounce values (illustrative) |
| SAE J3016 defines L0-L5 driving automation taxonomy; L3 requires a fallback-ready user and defines the transition demand / minimal-risk condition boundary | [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles); [ADAS domain README](../../book/02-domains/adas/README.md) | Standard / Verified; ODD and escalation time 5000 ms (illustrative) |
| Heterogeneous SoC plus independent ASIL-D safety island is common public practice; TI TDA4VM lists MCU-domain ASIL D / main-domain ASIL B on select part numbers, with other vendor examples | [TI TDA4VM](https://www.ti.com/product/TDA4VM), [TI Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DRIVE OS FSI](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html); [SOURCES.md](../../docs/reality-check/SOURCES.md) SRC-054/SRC-055 | Vendor claim; hardware baseline in this page is (illustrative), not a product selection |
| AUTOSAR Adaptive on POSIX supplies `ara::com`, EM/SM, PHM, Time Sync, UCM and IAM but is not a complete safety solution; Classic AUTOSAR on a lockstep MCU hosts deterministic vehicle interface and E2E | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP SW Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) | Standard / Verified; partition allocation (illustrative) |
| ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4 plus MISRA C:2025, MISRA C++:2023 and CERT C provide process and coding discipline; SWE.3/SWE.4 split is this repository's documentation convention | [Automotive SPICE](https://www.automotivespice.com/), [MISRA C:2025](https://misra.org.uk/product/misra-c2025/), [MISRA C++:2023](https://misra.org.uk/product/misra-cpp2023/), [SEI CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard); [Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard / (assumption) for repository level-label convention |
| CAN FD (ISO 11898-1/2), UDS (ISO 14229-1), DoIP (ISO 13400-2), gPTP (IEEE 802.1AS) and ISO/SAE 21434 / UN R155 / UN R156 / ISO 24089 govern interfaces, security and update | [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Standard; cycle times, timeouts, DTC numbers and SecOC choices (illustrative) |
| Phantom/sensor spoofing is a demonstrated attack class; cross-modality plausibility and logged anomalies remain relevant mitigations | [Nassi et al., Phantom of the ADAS, ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359) | Verified research demonstration; production effectiveness not claimed |

## References
1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [Reality-check SOURCES.md](../../docs/reality-check/SOURCES.md), [REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md) (accessed 2026-12-25/26).
2. [ECU-ADAS-DC README](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [SWC-ADAS-PERCEPT](swcs/SWC-ADAS-PERCEPT.md), [SWC-ADAS-PLAN](swcs/SWC-ADAS-PLAN.md), [SWC-ADAS-VIF](swcs/SWC-ADAS-VIF.md), [SWC-ADAS-DMS](swcs/SWC-ADAS-DMS.md) (accessed 2026-12-25/26).
3. [ADAS/AD domain README](../../book/02-domains/adas/README.md), [ISO 26262:2018 roadmap](../../book/08-standards/iso-26262-roadmap.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [HPC platform](../../book/03-platform/hpc/README.md), [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) (accessed 2026-12-25/26).
4. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25).
5. [ISO 21448:2022 - SOTIF](https://www.iso.org/standard/77490.html), [ISO/PAS 8800:2024 - Safety and AI](https://www.iso.org/standard/83303.html), [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) (accessed 2026-12-25).
6. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [EU 2019/2144](https://eur-lex.europa.eu/eli/reg/2019/2144/oj/eng), [EU 2021/1341](https://eur-lex.europa.eu/eli/reg_del/2021/1341/oj/eng), [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25).
7. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [Classic Platform](https://www.autosar.org/standards/classic-platform/), [AP SW Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [Safety Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf), [E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [SOME/IP PRS](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Time Sync over Ethernet PRS](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), [AUTOSAR C++14 Guidelines](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf) (accessed 2026-12-25/26).
8. [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/), [MIPI CSI-2](https://www.mipi.org/specifications/csi-2) (accessed 2026-12-25).
9. [Automotive SPICE](https://www.automotivespice.com/), [MISRA C:2025](https://misra.org.uk/product/misra-c2025/), [MISRA C++:2023](https://misra.org.uk/product/misra-cpp2023/), [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) (accessed 2026-12-26).
10. [TI TDA4VM](https://www.ti.com/product/TDA4VM), [TI Jacinto 7 safety overview](https://www.ti.com/lit/po/sprad57/sprad57.pdf), [NXP ADAS safety processor](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf), [Qualcomm Snapdragon Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [NVIDIA DRIVE OS FSI guide](https://developer.nvidia.com/docs/drive/drive-os/7.2.5/public/drive-os-migration-guide/fsissp_changes.html), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [Nassi et al., Phantom of the ADAS](https://dl.acm.org/doi/10.1145/3372297.3423359) (accessed 2026-12-25).

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Requirements trace](requirements-trace.md)*
