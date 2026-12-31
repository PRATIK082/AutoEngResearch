# Level Chain - Door and Access Advanced Behaviour (Body / BCM, Door Modules and PSD)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific architecture)  
**Owner:** Body domain / BCM and door-module owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain record:** CH-BODY-DOORDD-001 (deep-dive level chain for door/access advanced behaviour)  
**Canonical anchors:** `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-031..045`, `SCN-BODY-DOOR-031..040`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `REQ-001..REQ-015`, `SWC-BCM-DOOR`, `SWC-DDM-LOCK`  
**Normative basis:** [Requirement Decomposition Standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025); baseline [door and access deep dive](../door-and-access.md) and Spec Kit V-Model Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

## 1. Feature scope and assumptions

This chain expands canonical `REQ-BODY-DOOR-031..045` and `SCN-BODY-DOOR-031..040` from the [door and access deep dive](../door-and-access.md) into an unbroken, bidirectional vehicle-to-code chain for passive entry and passive start, walk-away locking (`REQ-BODY-DOOR-014` and its refinement `REQ-BODY-DOOR-035`), soft close, power sliding door (PSD) obstacle detection, child lock, theft alarm, phone-as-key and relay-attack hardening. It traces the flagship [walk-away locking V-Model requirements](../../../../../specs/001-walk-away-locking/v-model/requirements.md) and the [access and security function page](../../03-functions/access-and-security.md).

**Assumptions:** ASIL A for latch integrity and ajar warning and ASIL B (baseline, confirm in HARA) for PSD obstacle reversal are preliminary targets from the deep dive; walk-away locking, convenience locking, theft alarm and anti-relay protection are ASIL QM with security goals under ISO/SAE 21434 (illustrative pending project HARA/TARA). All numeric limits not fixed by a cited standard or fetched vendor source (for example 2 s walk-away lock, 20 ms task, 300 ms timeout, 500 ms exit debounce, 100 mm hysteresis, current limits and DTC identifiers) are marked `(illustrative)` or `(assumption)` per the [Reality Check Report](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md). Non-goals: no homologation statement, no safety case for a specific vehicle programme, and no OEM key-allocation or pin-allocation claim.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-DOORDD-001 | DOM | Rear side doors shall prevent operation of the interior door handle by a child safety lock or separate locking action; a visual door closure warning shall be given when a latch is not fully latched and the ignition is on (Standard: UN R11 2.9 and 6.3.2; FMVSS 206 S4.3.1). | Statutory door-retention and child-safety baseline across U.S. and UNECE markets. | QM / High | `REQ-BODY-DOOR-036`, `REQ-BODY-DOOR-038` | Regulation review, vehicle test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-037` |
| DOM-DOORDD-002 | DOM | A vehicle alarm system shall detect and signal opening of any door, hood or luggage compartment, sound for 25-30 s, stop on valid unset, be impossible to set while the engine runs, and pass UN R116 false-alarm tests including a 4.5 J impact and slow battery discharge (Standard: UN R116 6.3, 6.4, 7.3, 7.4). | Anti-theft and false-alarm immunity are regulated vehicle-level properties, not ECU-only features. | QM / High | `REQ-BODY-DOOR-042`, `REQ-BODY-ACC-003` | Regulation review, HIL and vehicle test | `SCN-BODY-DOOR-040` |
| DOM-DOORDD-003 | DOM | Powered sliding door motion shall be permitted only at low vehicle speed (QC/T 1102-2019 4.1.6: below 3 km/h; Kia uses Park and 5 km/h as a vendor example) and shall respect adopted pinch-force limits (QC/T 1102-2019 4.2.4: 100 N within 200 mm of opening at normal temperature on level ground, 250 N otherwise, 50 N with an anti-pinch bar, 350 N in the opening direction). | Prevents injury and door damage during powered motion; US FMVSS 118 is scoped to power windows/roof panels, not sliding doors. | ASIL B (baseline, confirm in HARA) / High | `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-041` | Regulation review, pinch-force rig test | `SCN-BODY-DOOR-038` |
| DOM-DOORDD-004 | DOM | Under UN R155 the manufacturer shall operate a Cybersecurity Management System (CSMS) covering access-control threats (relay, replay, spoofing, diagnostic abuse); a feature or ECU is not individually "R155 certified" (Standard/regulator guidance: UNECE R155, VCA; ISO/SAE 21434 TARA). | Domain-level security process and threat-analysis context for keyless entry and phone-as-key. | QM / High | `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045`, `REQ-CN-003` | TARA, CSMS audit evidence review | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034` |
| DOM-DOORDD-005 | DOM | OEM feature policy delegates walk-away locking arbitration and alarm arming to the BCM, latch and actuator execution to door modules or zone controllers, and UWB secure ranging to the access/phone-as-key subsystem; the mechanical unlock path remains independent of software (OEM architecture choice). | Keeps decision authority single-owner while permitting centralized CAN FD or LIN door-module variants. | QM / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-035`, `StR-BODY-ACCESS-003` | Architecture inspection, HIL test | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-DOORDD-001 | SWE.1 / SWE.3 | Debounce half-latch, full-latch, ratchet, child-lock and ajar switches at a 10 ms sample period for 20-50 ms application debounce (illustrative), and require 80 ms wake qualification with plausibility before a network wake (PP-BODY-001); reject half-latch and full-latch both active or full-latch active with ratchet released for more than 500 ms (illustrative) and hold the door state as not fully latched. | Contact bounce and stuck switches otherwise cause phantom wakes, battery drain and false ajar extinguishing. | ASIL A (illustrative) / High | `REQ-BODY-DOOR-037`, `PP-BODY-001` | HIL bounce injection 1-100 ms, stuck-switch fault injection, 72 h sleep-current test | `SCN-BODY-DOOR-036`, `SCN-BODY-DOOR-037` |
| ALG-DOORDD-002 | SWE.1 / SWE.3 | On handle wake, authenticate the RKE rolling counter or challenge-response, classify each learned credential with interior/boundary/exterior hysteresis (100 mm boundary hysteresis and 500 ms exit debounce, illustrative), and authorise an exterior unlock only with an authorised exterior credential and passive start only with an authorised cabin credential. | Zone separation prevents interior-fob exterior unlock and outside-fob passive start. | QM / High | `REQ-BODY-DOOR-032`, `REQ-BODY-DOOR-033`, `REQ-004`, `REQ-IF-004` | HIL zone-matrix test, boundary-of-zone sweep, interior-fob rejection test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-033` |
| ALG-DOORDD-003 | SWE.1 / SWE.3 | Before passive entry or passive start, verify UWB time-of-flight or distance-bounding against the calibrated zone boundary and ranging integrity/freshness counter; for LF/UHF-only credentials apply signal-level, request-rate and fob-motion plausibility, and reject credentials with inconsistent distance, timing or missing cabin evidence as relay-suspicion. | Physical-layer relay bypasses cryptography; UWB secure ranging is the industry countermeasure. | QM / High | `REQ-BODY-DOOR-034`, `REQ-014`, `SCN-BODY-DOOR-034` | Relay bench test with BLE/UWB and LF/UHF relays, attack-tree analysis | `SCN-BODY-DOOR-034` |
| ALG-DOORDD-004 | SWE.1 / SWE.3 | Arm walk-away locking only when power mode is OFF, all doors, hood and luggage compartment are closed and unlocked, and no learned fob or phone is inside the cabin; lock within 2 s (illustrative canonical target) after all credentials leave the approach zone, or after the approach-zone timeout of 2.5 min (vendor example) with the vehicle secure; cancel on credential re-entry or any unlock request before all doors report LOCKED. | Anti-lock-in and secure-state guards refine `REQ-BODY-DOOR-014` and prevent mis-lock. | QM / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-035`, `REQ-001`, `REQ-002`, `REQ-003`, `REQ-007` | HIL and vehicle walk-away test, fob-in-cabin and approach-zone boundary tests | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| ALG-DOORDD-005 | SWE.3 | Engage or release rear child lock only on a valid request at standstill and confirm via the feedback switch; if command and feedback disagree or state is unknown, fail to the protective state (interior release inoperative) while preserving exterior handle release when unlocked. | UN R11 6.3.2 and FMVSS 206 S4.3.1 require the interior release to be blocked; exterior escape must remain available. | QM / High | `REQ-BODY-DOOR-036`, `SCN-BODY-DOOR-026` | HIL command/feedback mismatch injection, vehicle inspection | `SCN-BODY-DOOR-031` |
| ALG-DOORDD-006 | SWE.1 / SWE.3 | Drive soft-close cinch from half-latch to full latch, cut power within 100 ms (illustrative) after full-latch confirmation and on stall, over-current or 1.5 s timeout (illustrative); for PSD monitor motor current, Hall speed and anti-pinch strip or hinge sensor, stop and reverse on obstacle, stop on a second opposite-direction obstruction and inhibit powered motion after more than two reversals in one cycle (illustrative). | Bounded motor actuation limits pinch, overheat and battery-drain risk while meeting reversal expectations. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-039`, `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-041` | Bench latch rig, pinch-force rig and obstacle matrix, HIL sensor fault injection | `SCN-BODY-DOOR-038`, `SCN-BODY-DOOR-039` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-DOORDD-001 | SYS.1 / SYS.2 | End-to-end walk-away lock latency from last credential exit to all doors reporting LOCKED <= 2 s at the 100th percentile across temperature and voltage; RKE unlock within 1 s (illustrative) and passive entry within 1 s of handle event (illustrative). | Customer-visible response budgets inherited from canonical and flagship requirements; all are illustrative, not regulation values. | QM / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-032`, `REQ-BODY-DOOR-033`, `REQ-NF-001` | HIL timing measurement across voltage/temperature matrix | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-033`, `SCN-BODY-DOOR-035` |
| NFR-DOORDD-002 | SYS.2 / SWE.3 | Run BCM walk-away and lock arbitration in a 20 ms cyclic task with WCET <= 5 ms and RAM <= 2 KB (illustrative); CAN FD body cycle 20 ms with 200 ms supervision timeout (illustrative); LIN sub-bus schedule 100 ms (illustrative). | Deterministic timing and bounded resources for a body-domain ECU variant. | QM / High | `REQ-NF-005`, `REQ-IF-001`, `REQ-IF-002`, `REQ-BODY-SYS-021` | WCET measurement, schedule analysis, map file review | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-039` |
| NFR-DOORDD-003 | SYS.2 / SWE.3 | Maintain low-power sleep with quiescent-current contribution <= 5 mA (illustrative), wake to evaluate a credential event within 100 ms (illustrative), and suppress unconfirmed latch-bounce wakes for 72 h parked. | Prevents battery drain from noisy latch switches and repeated PEPS polls. | QM / High | `REQ-NF-003`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-044`, `PP-BODY-001` | 72 h sleep-current test, wake-counter regression | `SCN-BODY-DOOR-033`, `SCN-BODY-DOOR-037` |
| NFR-DOORDD-004 | SYS.1 / HWE | Maintain specified function across -40 degC to +85 degC and 9 V to 16 V at ECU terminals (illustrative engineering assumption aligned with ISO 16750-2/4); inhibit powered motion outside the supply window and retain last valid lock state across undervoltage and power loss. | Environmental and electrical envelope for body electronics; calibrated per vehicle programme. | QM / High | `REQ-NF-002`, `REQ-BODY-DOOR-044`, `REQ-012` | Bench temperature and voltage sweep, brown-out test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-039` |
| NFR-DOORDD-005 | SWE.4 | Static allocation only (no malloc/free), bounded loops over learned credentials and door modules, explicit initialization, CRC-protected calibration in NVM with default fallback, and Dem event reporting with freeze-frame (MISRA C:2025 / CERT C practice, assumption). | Deterministic code-level behaviour and diagnosability in safety-relevant and security-relevant units. | ASIL A / ASIL B / QM / Medium | `REQ-CN-004`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-045` | Static analysis, unit test, linker map inspection | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-039` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-DOORDD-001 | SYS.2 / SWE.2 | Exchange lock commands, per-door lock/latch status, ajar status, alarm state, vehicle speed, gear and power mode on CAN FD (ISO 11898) with AUTOSAR E2E profile P01 CRC, alive counter and data ID; treat a missing or invalid speed message as "not stationary" (illustrative fail-safe). | Shared body bus carries arbitration commands and safety-relevant status; loss of speed must inhibit PSD motion. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-009`, `REQ-BODY-DOOR-040`, `REQ-IF-002`, `REQ-IF-004`, `SCN-BODY-DOOR-038` | HIL E2E corruption and bus-off injection | `SCN-BODY-DOOR-038`, `SCN-BODY-DOOR-039` |
| IF-DOORDD-002 | SYS.2 / HWE | Where a LIN (ISO 17987 / LIN 2.2A) door sub-bus is used, BCM acts as master with a 100 ms schedule (illustrative) for lock commands and latch feedback, with message timeouts of 100-300 ms (illustrative) and gateway plausibility filtering because LIN has no native authentication. | Documents the alternate OEM topology noted in the reality-check consistency backlog. | QM / High | `REQ-IF-001`, `REQ-IF-005`, `REQ-BODY-DOOR-031` | LIN schedule and timeout fault injection | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-039` |
| IF-DOORDD-003 | SWE.1 / SWE.2 | Expose RTE ports for credential ID, zone classification, authentication status, freshness counter, ranging distance and integrity flag from the access/PEPS SWC at a 20 ms update period (illustrative); reject signals stale for more than 500 ms (illustrative) and store DTC B1A00 (illustrative). | Walk-away and passive entry depend on authenticated, fresh zone results. | QM / High | `REQ-IF-004`, `REQ-009`, `REQ-BODY-DOOR-034` | SIL stale-frame and counter-skip tests | `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-035` |
| IF-DOORDD-004 | SYS.2 / SWE.1 | Support UDS (ISO 14229-1) services 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, 0x22 ReadDataByIdentifier, 0x2E WriteDataByIdentifier, 0x27 SecurityAccess or 0x29 SecureDataTransmission, 0x2F InputOutputControl and 0x31 RoutineControl; gate actuator control behind authentication, standstill and a time limit. | Prevents diagnostic abuse of lock/door actuation and supports incident forensics. | QM / High | `REQ-IF-003`, `REQ-BODY-DOOR-045` | Diagnostic negative-response and security-access tests | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-040` |
| IF-DOORDD-005 | SWE.3 / SWE.4 | Report latch plausibility, comm loss, cinch stall, PSD sensor fault and supply fault via Dem_SetEventStatus with freeze-frame; interpret U0140 ("Lost Communication With Body Control Module") as a receiver-side timeout recorded by receiving ECUs, not proof of BCM internal failure. | Aligns DTC semantics with the reality-check correction and enables healed/history status handling. | ASIL A (illustrative) / Medium | `REQ-013`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-039`, `SCN-BODY-DOOR-039` | HIL fault injection and DTC read/clear test | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-039` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-DOORDD-001 | SYS.1 | Safety Goal: prevent injury from unintended or obstructed powered door motion and prevent the driver from believing a door is fully latched when it is not (preliminary HARA target pending project safety plan). | Derived from door-retention recalls (Ford 20V177000/23V775000, Honda Odyssey 18V795000) and PSD obstruction recalls (Kia 18V338). | ASIL B / ASIL A (baseline, confirm in HARA) / High | `REQ-BODY-DOOR-038`, `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-041` | HARA, FTA/FMEA, vehicle validation | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038` |
| SF-DOORDD-002 | SYS.2 | TSR: hardware and software permission gates shall de-energise lock, cinch and PSD H-bridge outputs when supply is outside 9-16 V (illustrative), vehicle speed is >= 3 km/h or not stationary, a permission is lost mid-travel, or E2E/zone status times out at 200-300 ms (illustrative); safe state is high-Z outputs, clutch release and preserved mechanical escape. | Independent hardware-disable path enforces the safe state without relying on a single software decision. | ASIL B (baseline) / High | `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-041`, `REQ-BODY-DOOR-044`, `REQ-010` | HIL fault injection, HW bench disable-gate test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-038`, `SCN-BODY-DOOR-039` |
| SF-DOORDD-003 | SWE.1 | SSR: before actuation verify E2E CRC/counter, debounced latch plausibility, standstill permission, obstacle-sensor plausibility and redacted/valid authentication; on any failure force the not-fully-latched or motion-inhibited safe state, keep the ajar warning active and report a Dem event. | Software safety mechanism prevents acting on corrupted or contradictory inputs. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-038`, `REQ-BODY-DOOR-041`, `REQ-011` | SIL fault injection, unit test | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038` |
| SF-DOORDD-004 | SWE.3 | Module safety mechanism: dual-inverted walk-away/actuation enable bytes (0xAA/0x55), bounded credential and door loops, exit hysteresis and debounce timers, reversal counter and cinch timeout supervision; any corrupted enable or timeout puts the module in DEGRADED_NO_MOTION. | Detects bit flips, stuck timers and unbounded loops; freedom from interference between QM convenience logic and ASIL ajar/PSD paths. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-039`, `REQ-BODY-DOOR-041`, `REQ-015` | Unit test with bit-flip and timer fault injection | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-039` |
| SF-DOORDD-005 | SWE.4 | Code-level guard: check enable complement, E2E status, authentication and freshness counter before any RTE write of lock/cinch/PSD commands; de-energise outputs by default and call Dem_SetEventStatus on rejection. | Defensive implementation of the ISO 26262 Part 6 Annex D/E independent-monitor and E2E practice. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-045`, `REQ-014`, `REQ-CN-002` | Static analysis, MISRA C:2025 check, unit test | `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-037` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-DOORDD-001 | HWE.1 | LF antenna drivers (125 kHz or 134 kHz wake/challenge, illustrative) and UHF/BLE/UWB receivers shall support exterior and interior zone coverage with defined field boundaries; LF-only links have no native authentication, so gateway filtering and plausibility are required. | LF downlink is the known relay-attack surface; antenna zone geometry underpins interior/exterior classification. | QM / High | `REQ-BODY-DOOR-033`, `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045` | Bench RSSI/field-map and relay-bench test | `SCN-BODY-DOOR-033`, `SCN-BODY-DOOR-034` |
| HWE-DOORDD-002 | HWE.2 | Lock and cinch motors shall be driven by protected bidirectional H-bridges with current sense and an independent hardware-disable gate; PSD drive shall include clutch release and Hall position/speed sensing; outputs default to high-Z on reset, undervoltage or watchdog failure (pin numbers and current limits illustrative/assumption). | Prevents motor runaway, stall overheat and trapped occupants during electronic failure. | ASIL B (baseline) / High | `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-039`, `REQ-BODY-DOOR-040`, `REQ-IF-005` | Bench stall, over-current and disable-gate test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-039` |
| HWE-DOORDD-003 | HWE.3 | Latch switches (half-latch, full-latch, ratchet, ajar, child-lock feedback), anti-pinch strip resistance or conductive rubber input, and hinge contact/capacitive obstacle sensor shall be conditioned with EMC filtering for the vehicle environment; anti-pinch strip open/short shall be detectable (thresholds illustrative). | Sensor integrity is required for obstacle reversal, ajar warning and child-lock confirmation. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-036`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-041`, `SCN-BODY-DOOR-038` | Sensor bench, EMC and harness-fault test | `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038` |
| HWE-DOORDD-004 | HWE.3 | Key material and pairing data shall reside in a secure element or hardware security module with boot integrity verification and tamper-evident monotonic counters; mechanical key cylinder, exterior handle release and interior mechanical release shall remain functional without electrical power. | Anchors credential protection in hardware and guarantees UN R11 6.3.1 and UN R116 6.2.5 escape/fail-safe provisions. | QM / High | `REQ-BODY-DOOR-044`, `REQ-BODY-DOOR-045` | Hardware security assessment, inspection of mechanical path | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-034` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-DOORDD-001 | SYS.1 | The vehicle shall lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed (canonical walk-away target, illustrative), shall inhibit locking while a key/phone is inside or a closure is open, and shall confirm an executed lock with audible/visual feedback. | Customer-visible anti-theft and anti-lock-in convenience behaviour. | QM / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-043`, `StR-BODY-ACCESS-003` | Vehicle test, HIL test | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SYS1-DOORDD-002 | SYS.1 | The vehicle shall execute authorised passive entry/start, remote entry, central locking, soft close, PSD obstruction reversal, child lock and theft alarm with the regulatory and response behaviour in `REQ-BODY-DOOR-031..045`. | Aggregates the customer-visible advanced door and access functions. | QM / ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-033`, `REQ-BODY-DOOR-036`, `REQ-BODY-DOOR-041`, `REQ-BODY-DOOR-042` | Vehicle and HIL test matrix | `SCN-BODY-DOOR-031..040` |
| SYS1-DOORDD-003 | SYS.1 | The vehicle shall resist relay, replay and spoofing attacks on passive entry and phone-as-key, binding unlock and start authorisation to secure ranging or interior-zone evidence and logging security events. | Security goal under ISO/SAE 21434 TARA; protects against theft without removing mechanical access. | QM / High | `REQ-BODY-DOOR-032`, `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045`, `SEC-DOORDD-001` | Penetration test, relay-bench test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034` |
| SYS2-DOORDD-001 | SYS.2 | Allocate walk-away arbitration, alarm control, feedback and ajar warning to `ECU-BODY-BCM` / `SWC-BCM-DOOR`; allocate latch debounce, lock/cinch drive and feedback to `ECU-BODY-DDM` / `SWC-DDM-LOCK`; allocate PSD permission and reversal to the PSD controller; allocate LF/UHF/BLE/UWB authentication to the access/PEPS function. | Establishes clear ECU ownership and bidirectional traceability across CAN FD or LIN variants. | QM / ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-041`, `REQ-001` | Architecture inspection, HIL integration test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-038` |
| SYS2-DOORDD-002 | SYS.2 | Allocate E2E P01 protection and 200 ms supervision on CAN FD body signals (illustrative), hardware-disable gates on motor H-bridges, and supply/wake management with <= 5 mA quiescent contribution (illustrative). | Provides the system-level timing, supervision and safe-state mechanisms. | ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-044`, `REQ-BODY-SYS-021`, `REQ-NF-003` | FTA, HIL fault injection, quiescent-current test | `SCN-BODY-DOOR-033`, `SCN-BODY-DOOR-039` |
| SYS2-DOORDD-003 | SYS.2 | Allocate key storage, boot integrity, SecurityAccess/SecureDataTransmission and tamper-evident security-event counters to the secure element, access SWC and DCM/DEM stack; gate diagnostic actuator control on standstill and authentication. | Implements the R155/ISO 21434 interface constraints at system level. | QM / High | `REQ-BODY-DOOR-045`, `REQ-CN-003`, `REQ-IF-003` | TARA, penetration test, diagnostic test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-DOORDD-001 | SWE.1 | Specify debounce, zone hysteresis, exit debounce, ranging integrity, E2E plausibility, supply window and authentication checks as software requirements with explicit safe-state and Dem reactions. | Makes the boundary between functional convenience logic and safety/security mechanisms testable at software level. | QM / ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-045`, `REQ-004`, `REQ-014` | SIL requirement-based test | `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-037` |
| SWE1-DOORDD-002 | SWE.1 | Specify CRC-protected NVM calibration for interior/exterior thresholds, hysteresis, exit debounce, lock timer, retry count and authorised-key count, with range checks at startup and before use and documented default fallback. | Prevents corrupted calibration from causing mis-lock or denial of legitimate access. | QM / High | `REQ-015`, `REQ-CN-004`, `REQ-BODY-DOOR-035` | Unit test with NVM CRC fault injection | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036` |
| SWE2-DOORDD-001 | SWE.2 | Partition AUTOSAR Classic SWCs into `SWC-BCM-ACCESS` (PEPS/RKE/BLE/UWB auth), `SWC-BCM-DOOR` (lock arbitration, walk-away, alarm, ajar), `SWC-DDM-LOCK` and `SWC-PSD-CTRL`, connected through RTE/VFB ports and BSW Com, E2E, Dem, Dcm, Csm/CryIf, WdgM and EcuM. | Matches the existing SWC allocations and isolates QM convenience from ASIL monitoring paths. | QM / ASIL A / ASIL B (baseline) / High | `SWC-BCM-DOOR`, `SWC-DDM-LOCK`, `REQ-IF-002`, `REQ-NF-005` | Software architecture inspection, integration test | `SCN-BODY-DOOR-031`, `SCN-BODY-DOOR-035` |
| SWE2-DOORDD-002 | SWE.2 | Interface the phone-as-key UWB/BLE stack and secure element through a gateway or adaptive/secure co-processor path that publishes authenticated zone, distance and integrity results to the Classic BCM over an authenticated fresh signal. | Supports CCC Digital Key Release 3.0 secure ranging without assuming a single ECU implementation. | QM / High | `REQ-BODY-DOOR-033`, `REQ-BODY-DOOR-034`, `REQ-IF-004` | Integration test, interface inspection | `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-033` |
| SWE3-DOORDD-001 | SWE.3 | Implement `DoorAccess_MainRunnable()` with the door/access state machine, bounded static credential/door arrays, dual-inverted actuation enable, debounce counters, hysteresis zone memory, exit and walk-away timers, reversal counter and defined return codes. | Provides the detailed module design traced from SYS/SWE requirements. | QM / ASIL A / ASIL B (baseline) / High | `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-041`, `REQ-006` | Unit test, state-transition coverage | `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038` |
| SWE3-DOORDD-002 | SWE.3 | On non-OK E2E status, stale zone status, failed authentication, implausible ranging or supply/timeout fault, transition to DEGRADED_NO_MOTION or SAFE_STATE, de-energise outputs, preserve last valid lock state and report Dem events. | Guarantees deterministic degraded behaviour and diagnosability. | ASIL A / ASIL B (baseline) / High | `REQ-009`, `REQ-010`, `REQ-BODY-DOOR-038`, `REQ-BODY-DOOR-044` | Fault-injection unit test | `SCN-BODY-DOOR-036`, `SCN-BODY-DOOR-039` |
| SWE4-DOORDD-001 | SWE.4 | Implement MISRA C:2025 / CERT C compliant static C with no dynamic allocation, bounded loops, explicit initialization, U-suffixed constants, enable-complement checks, freshness-counter comparison, hysteresis and timer checks, and Dem guards before any actuation write. | Code-level evidence for safety and security mechanisms. | ASIL A / ASIL B (baseline) / QM / High | `REQ-CN-002`, `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045`, `SF-DOORDD-005` | Static analysis, MISRA check, unit test | `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-035` |
| SWE4-DOORDD-002 | SWE.4 | Keep security-event counter updates monotonic in NVM with access control, and keep calibration and ranging constants in CONST flash; no writable key material in stack or heap (assumption). | Prevents rollback, counter overflow and key leakage. | QM / High | `REQ-NF-006`, `REQ-CN-004`, `REQ-BODY-DOOR-045` | Static analysis, NVM roll-back test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-DOORDD-001 | SYS.2 / SWE.1 | Perform TARA for passive entry, RKE, phone-as-key, diagnostic actuation and OTA calibration updates; treat relay, replay, spoofing, jamming, key extraction and diagnostic abuse as threats with explicit risk-treatment decisions (Standard: ISO/SAE 21434 clause 15; UNECE R155 CSMS). | Establishes security goals and justification for ranging and authentication controls. | QM / High | `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045`, `REQ-CN-003` | TARA workshop, CSMS review | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034` |
| SEC-DOORDD-002 | SWE.1 / SWE.3 | Accept RKE and passive-entry commands only after paired-key authentication, rolling-counter or challenge freshness and valid message-window checks; reject replayed or forged frames without changing lock state and resynchronise only after the OEM-defined consecutive-press sequence (UN R116 8.3.5.1.2 rolling codes/scan time). | Protects the most-used external access path against capture-replay and forgery. | QM / High | `REQ-BODY-DOOR-032`, `SCN-BODY-DOOR-032` | RF capture-replay, forged-frame and jamming bench tests | `SCN-BODY-DOOR-032` |
| SEC-DOORDD-003 | SWE.1 / SWE.3 | Bind passive unlock and passive start to UWB time-of-flight or distance-bounding integrity plus freshness counter (CCC Digital Key Release 3.0; ranging keys limited to 12 h as vendor claim) and apply rate limiting and motion plausibility for LF/UHF-only credentials; classify relay suspicion and refuse authorisation. | Physical-layer relay is demonstrable on LF/UHF and BLE-only proximity; UWB secure ranging is the countermeasure. | QM / High | `REQ-BODY-DOOR-034`, `REQ-014`, `SCN-BODY-DOOR-034` | Relay bench test, penetration test | `SCN-BODY-DOOR-034` |
| SEC-DOORDD-004 | SYS.2 / SWE.1 | Store key material and pairing data in a secure element or HSM, verify software/configuration integrity at boot, and require UDS 0x27 or 0x29 authentication plus standstill and time limits before 0x2F or 0x31 can move locks or doors (ISO 14229-1; UNECE R116 Annex 11 digital-key safety provisions). | Prevents key extraction and unauthenticated diagnostic actuation. | QM / High | `REQ-BODY-DOOR-045`, `REQ-IF-003`, `REQ-CN-003` | Penetration test, diagnostic negative-response test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-040` |
| SEC-DOORDD-005 | SWE.1 / SWE.4 | Rate-limit and log authentication failures, replay rejections, relay suspicion and configuration writes in a tamper-evident non-volatile log with monotonic counter; support key pairing, revocation and authorised-key-count queries, and protect OTA/key updates under UNECE R156 SUMS and ISO 24089 engineering processes. | Supports incident response, forensics and key lifecycle revocation; R156 is a manufacturer SUMS approval, not an ECU certificate. | QM / High | `REQ-NF-006`, `REQ-BODY-DOOR-045`, `SCN-BODY-DOOR-040` | Log tamper test, revocation functional test | `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-034`, `SCN-BODY-DOOR-040` |

## Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOORDD-002 | Functional and algorithmic chain record for advanced door/access behaviour, DOM -> SWE.4 | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-031..045`; `SCN-BODY-DOOR-031..040` | Chain trace review |
| SYS.1 | SYS1-DOORDD-001 | Lock all doors within 2 s (illustrative) after last credential exits interior zone with all closures closed; inhibit on cabin key or open closure; confirm with feedback. | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-043`, `SCN-BODY-DOOR-035`, `SCN-BODY-DOOR-036` | HIL and vehicle walk-away test |
| SYS.2 | SYS2-DOORDD-001 | Allocate walk-away/alarm to BCM `SWC-BCM-DOOR`, latch/lock/cinch to `SWC-DDM-LOCK`, PSD to PSD controller, and LF/UHF/BLE/UWB auth to access SWC. | `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-035`, `REQ-BODY-DOOR-040`, `REQ-001` | Architecture inspection and HIL integration test |
| SWE.1 | ALG-DOORDD-002 | Authenticate rolling counter or challenge response; classify zones with hysteresis and exit debounce; verify UWB ToF or LF/UHF plausibility before unlock or start. | `REQ-BODY-DOOR-032`, `REQ-BODY-DOOR-033`, `REQ-BODY-DOOR-034`, `REQ-004`, `REQ-014` | SIL boundary and relay-bench test |
| SWE.3 | ALG-DOORDD-004 | `DoorAccess_MainRunnable()` implements arm guards, 2 s lock timer, 2.5 min approach-zone fallback (vendor example), re-entry cancellation and bounded retry on missing feedback. | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-035`, `REQ-006`, `REQ-007` | Unit test, state-transition coverage |
| SWE.4 | SWE4-DOORDD-001 | Static C enforces hysteresis bounds, exit-debounce and lock-timer checks, freshness-counter comparison, enable complement and Dem reporting before any RTE actuation write. | `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-035`, `REQ-CN-002`, `SF-DOORDD-005` | Static analysis and unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-DOORDD-003 | ISO 26262 safety chain record from Safety Goal to code-level guard | `REQ-BODY-DOOR-038`; `REQ-BODY-DOOR-040`; `REQ-BODY-DOOR-041` | Chain trace review and HARA confirmation |
| SYS.1 | SF-DOORDD-001 | Safety Goal: prevent injury from unintended or obstructed powered door motion and prevent false fully-latched confirmation. | ASIL B / ASIL A (baseline, confirm in HARA); FTTI <= 100 ms for PSD reversal (illustrative) | `REQ-BODY-DOOR-038`, `REQ-BODY-DOOR-041`, `SCN-BODY-DOOR-037`, `SCN-BODY-DOOR-038` | HARA, FTA/FMEA, vehicle test |
| SYS.2 | SF-DOORDD-002 | TSR: hardware-disable gate on H-bridges; supply window, standstill permission and E2E timeout gates; safe state high-Z, clutch release and mechanical escape. | ASIL B (baseline); reaction <= 100 ms (illustrative), supervision 200 ms (illustrative) | `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-044`, `REQ-010` | HIL fault injection, HW bench test |
| SWE.1 | SF-DOORDD-003 | SSR: E2E CRC/counter, latch plausibility, standstill and obstacle-sensor plausibility checks before actuation; ajar warning stays active on unknown state. | ASIL A / ASIL B (baseline); 200 ms warning activation (illustrative) | `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-038`, `REQ-011` | SIL fault injection, unit test |
| SWE.3 | SF-DOORDD-004 | Module mechanism: dual-inverted enable bytes, bounded credential and door loops, hysteresis/debounce timers, cinch timeout and reversal counter; DEGRADED_NO_MOTION on fault. | ASIL A / ASIL B (baseline); cinch cutoff <= 100 ms (illustrative) | `REQ-BODY-DOOR-039`, `REQ-BODY-DOOR-041`, `REQ-015` | Unit test with bit-flip and timer faults |
| SWE.4 | SF-DOORDD-005 | Defensive C guard: verify enable complement, E2E status, auth and freshness before command writes; default de-energise and Dem_SetEventStatus on any rejection. | ASIL A / ASIL B (baseline); WCET <= 5 ms (illustrative) | `REQ-BODY-DOOR-045`, `REQ-014`, `REQ-CN-002` | MISRA C:2025 static analysis, unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOORDD-004 | Non-functional and interface chain record for timing, bus protection and resource budgets | `REQ-NF-001`; `REQ-IF-001..004`; `REQ-BODY-SYS-021` | Chain trace review |
| SYS.1 | NFR-DOORDD-001 | Walk-away lock <= 2 s and RKE/passive unlock <= 1 s (illustrative) from customer event across temperature and voltage. | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-032`, `REQ-BODY-DOOR-033`, `REQ-NF-001` | Vehicle and HIL timing test |
| SYS.2 | IF-DOORDD-001 | CAN FD body bus 20 ms cycle, E2E P01 CRC/counter, 200 ms supervision (illustrative); LIN 100 ms schedule and 100-300 ms timeouts in LIN variants. | `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-021`, `REQ-IF-001`, `REQ-IF-002` | HIL E2E and bus-off injection |
| SWE.1 | IF-DOORDD-003 | RTE zone/auth/ranging ports at 20 ms update; stale zone status > 500 ms (illustrative) invalid and DTC B1A00 (illustrative); UDS 0x19/0x14/0x22/0x27/0x29/0x2F/0x31 gating. | `REQ-IF-003`, `REQ-IF-004`, `REQ-009` | SIL stale-frame test, diagnostic test |
| SWE.3 | NFR-DOORDD-002 | 20 ms runnable, WCET <= 5 ms, RAM <= 2 KB, sleep quiescent <= 5 mA and 100 ms wake budget (illustrative). | `REQ-NF-003`, `REQ-NF-005`, `REQ-BODY-DOOR-037` | WCET measurement, 72 h sleep test |
| SWE.4 | NFR-DOORDD-005 | Static allocation, bounded loops, CONST flash tables, explicit initialization, CRC NVM fallback and Dem reporting per MISRA C:2025 / CERT C. | `REQ-CN-004`, `REQ-BODY-DOOR-045` | Static analysis and linker map review |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOORDD-005 | Domain and hardware chain record from regulation to sensors, actuators and safe state | `DOM-DOORDD-001`; `REQ-BODY-DOOR-033`; `REQ-BODY-DOOR-044` | Chain trace review |
| DOM | DOM-DOORDD-001 | UN R11 6.3.2 / FMVSS 206 S4.3.1 rear child-lock prohibition and visual closure warning when ignition is on. | `REQ-BODY-DOOR-036`, `REQ-BODY-DOOR-038` | Regulation review, vehicle test |
| SYS.1 | SYS1-DOORDD-002 | Vehicle-level passive entry, walk-away, soft close, PSD reversal, child lock, alarm and relay hardening behaviour. | `REQ-BODY-DOOR-031..045`, `SCN-BODY-DOOR-031..040` | Vehicle and HIL test matrix |
| SYS.2 | SYS2-DOORDD-002 | Allocate CAN FD/LIN supervision, hardware-disable gates and supply/wake management to BCM, door modules and PSD controller. | `REQ-BODY-DOOR-040`, `REQ-BODY-DOOR-044`, `REQ-BODY-SYS-021` | FTA, HIL fault injection |
| HWE.1 | HWE-DOORDD-001 | LF antenna drivers (125/134 kHz, illustrative), UHF/BLE/UWB receivers and secure element/HSM for credential storage. | `REQ-BODY-DOOR-033`, `REQ-BODY-DOOR-034`, `REQ-BODY-DOOR-045` | Field-map, relay-bench and hardware security test |
| HWE.2 | HWE-DOORDD-002 | Protected bidirectional H-bridges with current sense, independent disable gate and PSD clutch release; default high-Z outputs. | `REQ-BODY-DOOR-031`, `REQ-BODY-DOOR-039`, `REQ-BODY-DOOR-040`, `REQ-IF-005` | Bench stall, over-current and disable test |
| HWE.3 | HWE-DOORDD-003 | Debounced latch switches, anti-pinch strip, hinge obstacle sensor, Hall position sensing and EMC conditioning; mechanical escape path preserved. | `REQ-BODY-DOOR-036`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-041`, `REQ-BODY-DOOR-044` | Sensor bench, EMC and inspection |

## Vehicle-to-Stack Context Diagram

Traces `DOM-DOORDD-001`, `SYS1-DOORDD-001`, `SYS2-DOORDD-001`, `SWE3-DOORDD-001` and `SWE4-DOORDD-001` from OEM/regulatory intent to code-level guards.

```mermaid
flowchart TD
    V["Vehicle and Driver: lock unlock walk away PSD request"] --> DOM["DOM: UN R11 FMVSS 206 UN R116 UN R155"]
    DOM --> SYS1["SYS.1: REQ-BODY-DOOR-014 and REQ-BODY-DOOR-031..045"]
    SYS1 --> SYS2["SYS.2: BCM door modules PSD controller access PEPS"]
    SYS2 --> HWE["HWE: LF antennas UHF BLE UWB latch switches H-bridges anti-pinch strip"]
    SYS2 --> SWE2["SWE.2: AUTOSAR RTE VFB and SWCs"]
    HWE --> SWE1["SWE.1: SSR E2E plausibility auth checks"]
    SWE1 --> SWE3["SWE.3: DoorAccess_MainRunnable and state machine"]
    SWE3 --> SWE4["SWE.4: MISRA C guards hysteresis timer auth counters Dem"]
    SWE4 --> ACT["Actuation: lock motor cinch motor PSD motor siren telltale"]
```

## System Architecture Diagram

PEPS/LF-RF, phone-as-key, body network, hardware and safe-state path for `SYS2-DOORDD-001..003` and `HWE-DOORDD-001..004`.

```mermaid
flowchart LR
    subgraph CRED["Credentials and External"]
        FOB["Key fob: LF wake and UHF response"]
        PHONE["Phone digital key: BLE auth UWB ranging NFC backup"]
    end
    subgraph BODY["Body Domain ECUs"]
        PEPS["Access PEPS SWC: LF driver UHF BLE Rx UWB ranging"]
        BCM["BCM ECU-BODY-BCM: lock arbiter walk-away owner alarm"]
        DDM["Door module ECU-BODY-DDM: latch lock and cinch"]
        PSD["PSD controller: permission Hall current anti-pinch"]
        GW["Gateway: diagnostics power mode and secure co-processor"]
    end
    subgraph HW["Hardware and Safe State"]
        LF["LF antennas 125 kHz"]
        HBR["Protected H-bridges and current sense"]
        SAFE["Safe state: high-Z outputs clutch release mechanical unlock"]
    end
    FOB <-->|"LF challenge and UHF response"| LF
    PHONE <-->|"BLE UWB ToF NFC"| PEPS
    LF <--> PEPS
    PEPS -->|"CAN FD E2E auth and zone"| BCM
    BCM <-->|"CAN FD or LIN commands and status"| DDM
    BCM <-->|"CAN FD permission and speed"| PSD
    GW <--> BCM
    DDM --> HBR
    PSD --> HBR
    HBR --> SAFE
    BCM --> SAFE
```

## Functional and Algorithmic Flow Diagram

Interior-zone classification, authentication, hysteresis, plausibility, ranging and safe-state branches for `ALG-DOORDD-001..006` and `SWE1-DOORDD-001..002`.

```mermaid
flowchart TD
    START["Wake: handle switch credential or timer"] --> DEB["Switch debounce 20-50 ms and wake qualification 80 ms"]
    DEB --> PLAUS["Latch combination plausibility check"]
    PLAUS -->|"impossible combination"| SAFE["Safe state: not fully latched warning on DTC and freeze-frame"]
    PLAUS -->|"plausible"| AUTH["Auth: rolling counter or challenge response freshness E2E"]
    AUTH -->|"invalid or replay"| REJ["Reject rate-limit and log security event"]
    AUTH -->|"valid"| ZONE["Zone classification with hysteresis and exit debounce"]
    ZONE -->|"cabin key present or closure open"| INH["Inhibit walk-away lock and warn driver"]
    ZONE -->|"exterior and ranging consistent"| RANGE["UWB ToF or LF/UHF plausibility versus zone boundary"]
    RANGE -->|"relay suspected"| REJ
    RANGE -->|"consistent"| TIMER["Walk-away timer <= 2 s and supply window 9-16 V"]
    TIMER -->|"expired and guards clear"| LOCK["Command lock verify feedback and set alarm"]
    TIMER -->|"re-entry or timeout"| INH
    LOCK -->|"feedback missing"| SAFE
    LOCK -->|"all locked"| FB["Answer-back and sleep"]
```

## Interaction Sequence Diagram

Walk-away locking, relay-attack fault injection, security logging and recovery for `SYS1-DOORDD-001`, `SEC-DOORDD-003` and `IF-DOORDD-004`.

```mermaid
sequenceDiagram
    autonumber
    actor DRV as Driver with fob and phone
    participant VEH as Vehicle closures and power mode
    participant ACC as Access and PEPS SWC
    participant BCM as BCM SWC-BCM-DOOR
    participant DDM as Door module SWC-DDM-LOCK
    participant DEM as Dem and security log
    participant TST as Diagnostic tester
    DRV->>VEH: Power OFF close all doors walk away with credential
    VEH->>BCM: Closures closed and unlocked power OFF
    BCM->>ACC: Query learned credential zones
    ACC-->>BCM: All credentials EXTERIOR auth fresh no cabin key
    BCM->>BCM: Start walk-away timer 2 s
    BCM->>DDM: Lock command with E2E P01
    DDM-->>BCM: LOCKED feedback for all doors
    BCM-->>DRV: Indicator flash and horn confirmation
    Note over DRV,ACC: Fault injection - attacker relays BLE/UWB or LF/UHF at handle
    DRV->>ACC: Exterior handle wake under relay
    ACC->>ACC: UWB ToF inconsistent with unlock zone
    ACC-->>BCM: Auth rejected with relay suspicion flag
    BCM->>DEM: Log security event and increment rejection counter
    BCM-->>DRV: Doors stay locked no answer-back
    TST->>BCM: UDS 0x27 SecurityAccess then 0x22 read security events
    BCM-->>TST: Event counter and timestamp
    Note over DRV,DDM: Recovery - legitimate owner uses local NFC or fob
    DRV->>ACC: Local authenticated unlock request
    ACC-->>BCM: Auth OK and exterior zone OK
    BCM->>DDM: Unlock command with E2E P01
    DDM-->>BCM: UNLOCKED feedback
```

## SWC and Software Architecture Diagram

AUTOSAR Classic/Adaptive partitioning and RTE/VFB interfaces for `SWE2-DOORDD-001..002` and `SWE1-DOORDD-001`.

```mermaid
flowchart TD
    subgraph APP["Application Layer SWCs"]
        ACC["SWC-BCM-ACCESS: PEPS RKE BLE UWB auth key management"]
        WAL["SWC-BCM-DOOR: central lock walk-away alarm ajar warning"]
        DDM_SW["SWC-DDM-LOCK: latch debounce lock and cinch control"]
        PSD_SW["SWC-PSD-CTRL: permission and obstacle reversal"]
    end
    subgraph RTE_LAYER["AUTOSAR Classic RTE and VFB"]
        RTE["RTE ports and VFB: ZoneSts AuthSts LockCmd LatchSts ObstacleSts"]
    end
    subgraph BSW["BSW Foundation and Services"]
        COM["Com and E2E P01"]
        DEM["Dem and Dcm: 0x19 0x14 0x27 0x29 0x2F"]
        CRY["Csm and CryIf and SecOC"]
        WDG["WdgM and EcuM"]
        IO["Dio Pwm Adc LinIf CanIf"]
    end
    subgraph ADAPT["Adaptive or Secure Co-Processor"]
        UWB["Phone-as-key UWB ranging and secure element"]
    end
    ACC --> RTE
    WAL --> RTE
    DDM_SW --> RTE
    PSD_SW --> RTE
    RTE <--> COM
    RTE <--> DEM
    RTE <--> CRY
    RTE <--> WDG
    RTE <--> IO
    UWB -->|"authenticated zone over gateway"| COM
```

## State Flow and State Machine

Operational, degraded and safe states for `SWE3-DOORDD-001..002`, covering `SCN-BODY-DOOR-031..040` and `REQ-BODY-DOOR-014`.

```mermaid
stateDiagram-v2
    [*] --> SLEEP_UNLOCKED
    SLEEP_UNLOCKED --> ARMING: power OFF and closures closed and no cabin key
    ARMING --> WALK_AWAY_PENDING: last credential exits approach zone
    ARMING --> SLEEP_UNLOCKED: cabin key detected or closure opens
    WALK_AWAY_PENDING --> LOCKED_ALARMED: timer expired and all doors locked
    WALK_AWAY_PENDING --> SLEEP_UNLOCKED: credential re-entry or unlock request
    LOCKED_ALARMED --> UNLOCKED_DISARMED: authenticated unlock
    LOCKED_ALARMED --> ALARM_ACTIVE: closure opened while armed
    ALARM_ACTIVE --> UNLOCKED_DISARMED: valid unset
    UNLOCKED_DISARMED --> SLEEP_UNLOCKED: power OFF and sleep timeout
    UNLOCKED_DISARMED --> PSD_ACTIVE: standstill permission and PSD request
    PSD_ACTIVE --> PSD_REVERSING: obstacle detected
    PSD_REVERSING --> PSD_INHIBITED: second obstacle or reversal limit
    PSD_INHIBITED --> UNLOCKED_DISARMED: new user command and manual close
    UNLOCKED_DISARMED --> CINCHING: half latch and soft close enabled
    CINCHING --> UNLOCKED_DISARMED: full latch confirmed
    CINCHING --> DEGRADED_NO_MOTION: stall or overcurrent or timeout
    DEGRADED_NO_MOTION --> UNLOCKED_DISARMED: new closing event and fault cleared
    ARMING --> DEGRADED_NO_MOTION: low voltage or E2E loss or latch implausible
    WALK_AWAY_PENDING --> DEGRADED_NO_MOTION: missing zone status or comm timeout
    PSD_ACTIVE --> DEGRADED_NO_MOTION: permission lost or sensor fault
    LOCKED_ALARMED --> SAFE_STATE: auth or ranging fault or supply outside window
    DEGRADED_NO_MOTION --> SAFE_STATE: safety relevant contradiction
    SAFE_STATE --> UNLOCKED_DISARMED: mechanical reset and verified recovery
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-DOORDD-001`, `SWE3-DOORDD-002`, `NFR-DOORDD-002`; all budgets `(illustrative)`):

| Field | Contract |
|---|---|
| Runnable and task | `DoorAccess_MainRunnable()` in a 20 ms cyclic OS task; `E2E_P01Check()` and credential freshness validation run before actuation logic in the same cycle |
| Input ports | `Rte_Read_CredZone()` (INTERIOR/BOUNDARY/EXTERIOR plus distance and integrity), `Rte_Read_AuthSts()` (auth OK, rolling or ranging counter), `Rte_Read_ClosureSts()` (debounced latches, hood, luggage), `Rte_Read_PowerMode()`, `Rte_Read_VehSpd()`, `Rte_Read_SupplySts()` |
| Output ports | `Rte_Write_LockCmd()` (LOCK/UNLOCK/OFF), `Rte_Write_ActEnable()` (dual-inverted bytes), `Rte_Write_AlarmCmd()`, `Dem_SetEventStatus()`, `WdgM_CheckpointReached()` |
| Internal data | `e_DoorAccessState` (file-scope static, initialized to `DA_SAFE_STATE`), `a_u16_RangeCm[4]` and `a_u8_Zone[4]` for at most four learned credentials, `u16_ExitDebounceMs`, `u16_WalkAwayTimerMs`, `u16_ApproachTimeoutMs`, `u8_ZoneHysteresisCnt`, `u8_ReversalCnt`, `u8_Enable` and `u8_EnableInv` |
| Lookup tables | `t_DoorAccessCal[]` CRC-protected in CONST flash with documented default fallback; no writable calibration or key material in RAM/heap |
| Error handling and return codes | `DA_RET_OK`, `DA_RET_E2E_FAIL`, `DA_RET_AUTH_FAIL`, `DA_RET_RELAY_SUSPECT`, `DA_RET_ZONE_STALE`, `DA_RET_SUPPLY_FAIL`, `DA_RET_ENABLE_CORRUPT`, `DA_RET_CLOSURE_OPEN`; any non-OK result forces `DA_DEGRADED_NO_MOTION`, de-energises outputs and reports Dem |
| Budgets and ASIL | WCET <= 5 ms, RAM <= 2 KB, static allocation only; ASIL QM walk-away with ASIL A/ASIL B monitoring paths `(assumption)` |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C; thresholds, event names and DTCs `(illustrative)`):

```c
/* Static allocation only; no malloc/free; CONST flash calibration */
#define DA_MAX_CREDS_U8          (4U)
#define DA_MAX_DOORS_U8          (4U)
#define DA_ENABLE_OK_U8          (0xAAU)
#define DA_ENABLE_INV_U8         (0x55U)
#define DA_HYST_IN_CM_U16        (100U)
#define DA_HYST_OUT_CM_U16       (200U)
#define DA_EXIT_DEBOUNCE_MS_U16  (500U)
#define DA_WALKAWAY_MS_U16       (2000U)
#define DA_SUPPLY_MIN_MV_U16     (9000U)
#define DA_SUPPLY_MAX_MV_U16     (16000U)
#define DA_RANGING_CTR_MAX_GAP   (3U)

typedef enum
{
    DA_SAFE_STATE = 0,
    DA_DEGRADED_NO_MOTION = 1,
    DA_ARMED = 2,
    DA_LOCK_PENDING = 3,
    DA_LOCKED_CONFIRMED = 4
} DaStateType;

static DaStateType e_DaState = DA_SAFE_STATE;
static uint8 a_u8_LastZone[DA_MAX_CREDS_U8] = { 0U, 0U, 0U, 0U };
static uint8 u8_ReversalCnt = 0U;

static boolean Da_IsEnableValid(uint8 u8_Enable, uint8 u8_EnableInv)
{
    return ((u8_Enable == DA_ENABLE_OK_U8) && (u8_EnableInv == DA_ENABLE_INV_U8));
}

static uint8 Da_CheckZoneHysteresis(uint16 u16_RangeCm, uint8 u8_ZoneRaw)
{
    uint8 u8_ZoneQual = u8_ZoneRaw;

    /* Hysteresis: enter interior only below 100 cm; exit only above 200 cm */
    if (u16_RangeCm < DA_HYST_IN_CM_U16)
    {
        u8_ZoneQual = 1U;
    }
    else if (u16_RangeCm > DA_HYST_OUT_CM_U16)
    {
        u8_ZoneQual = 0U;
    }
    else
    {
        /* Boundary band: retain the previous stable classification */
        u8_ZoneQual = 2U;
    }
    return u8_ZoneQual;
}

void DoorAccess_MainRunnable(void)
{
    uint8 u8_Idx = 0U;
    uint8 u8_CredCnt = 0U;
    uint8 u8_AnyCabinKey = 0U;
    uint8 u8_AllClosuresClosed = 1U;
    uint8 u8_AllCredsExterior = 1U;
    uint8 u8_AuthOk = 0U;
    uint8 u8_MotionAllowed = 0U;
    uint8 u8_Enable = 0U;
    uint8 u8_EnableInv = 0xFFU;
    uint16 u16_SupplyMv = 0U;
    uint16 u16_ExitDebounceMs = 0U;
    uint16 u16_WalkAwayTimerMs = 0U;
    uint16 u16_RangeCm = 0U;
    uint16 u16_RangingCtr = 0U;
    uint16 u16_LastRangingCtr = 0U;
    uint16 u16_RangingIntegrity = 0U;
    uint16 u16_LatchSts = 0U;
    uint8 u8_ZoneRaw = 0U;
    uint8 u8_ZoneQual = 0U;

    (void)Rte_Read_SupplyMv(&u16_SupplyMv);
    (void)Rte_Read_ExitDebounceMs(&u16_ExitDebounceMs);
    (void)Rte_Read_WalkAwayTimerMs(&u16_WalkAwayTimerMs);
    (void)Rte_Read_CredCnt(&u8_CredCnt);
    (void)Rte_Read_ActEnable(&u8_Enable, &u8_EnableInv);

    /* SF-DOORDD-005: E2E, supply window and dual-inverted enable guards */
    if ((E2E_P01Check(&g_DaP01Cfg, &g_DaP01State) != E2E_P01_STATUS_OK) ||
        (Da_IsEnableValid(u8_Enable, u8_EnableInv) == FALSE) ||
        (u16_SupplyMv < DA_SUPPLY_MIN_MV_U16) ||
        (u16_SupplyMv > DA_SUPPLY_MAX_MV_U16))
    {
        e_DaState = DA_DEGRADED_NO_MOTION;
        u8_MotionAllowed = 0U;
        (void)Rte_Write_LockCmd(DA_CMD_OFF);
        (void)Dem_SetEventStatus(EVENT_DA_SAFETY_GUARD, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        /* Bounded loop over learned credentials; authentication and ranging checks */
        for (u8_Idx = 0U; u8_Idx < DA_MAX_CREDS_U8; u8_Idx++)
        {
            if (u8_Idx >= u8_CredCnt)
            {
                break;
            }
            (void)Rte_Read_CredAuth(u8_Idx, &u8_AuthOk, &u16_RangingCtr,
                                    &u16_RangingIntegrity, &u16_RangeCm, &u8_ZoneRaw);
            if ((u8_AuthOk == 0U) || (u16_RangingIntegrity == 0U) ||
                (u16_RangingCtr <= u16_LastRangingCtr) ||
                ((u16_RangingCtr - u16_LastRangingCtr) > DA_RANGING_CTR_MAX_GAP))
            {
                e_DaState = DA_DEGRADED_NO_MOTION;
                (void)Dem_SetEventStatus(EVENT_DA_AUTH_RELAY, DEM_EVENT_STATUS_FAILED);
                break;
            }
            u16_LastRangingCtr = u16_RangingCtr;
            u8_ZoneQual = Da_CheckZoneHysteresis(u16_RangeCm, u8_ZoneRaw);
            if (u8_ZoneQual == 2U)
            {
                u8_ZoneQual = a_u8_LastZone[u8_Idx];
            }
            a_u8_LastZone[u8_Idx] = u8_ZoneQual;
            if (u8_ZoneQual == 1U)
            {
                u8_AnyCabinKey = 1U;
            }
            if (u8_ZoneQual != 0U)
            {
                u8_AllCredsExterior = 0U;
            }
        }

        (void)Rte_Read_ClosureSts(&u16_LatchSts);
        if ((u16_LatchSts & 0x000FU) != 0x000FU)
        {
            u8_AllClosuresClosed = 0U;
        }

        /* REQ-BODY-DOOR-014 / REQ-BODY-DOOR-035: anti-lock-in and timer guards */
        if ((e_DaState != DA_DEGRADED_NO_MOTION) &&
            (u8_AnyCabinKey == 0U) &&
            (u8_AllClosuresClosed == 1U) &&
            (u8_AllCredsExterior == 1U) &&
            (u16_ExitDebounceMs >= DA_EXIT_DEBOUNCE_MS_U16) &&
            (u16_WalkAwayTimerMs <= DA_WALKAWAY_MS_U16))
        {
            e_DaState = DA_LOCK_PENDING;
            u8_MotionAllowed = 1U;
            (void)Rte_Write_LockCmd(DA_CMD_LOCK);
            (void)Dem_SetEventStatus(EVENT_DA_AUTH_RELAY, DEM_EVENT_STATUS_PASSED);
        }
        else
        {
            e_DaState = DA_DEGRADED_NO_MOTION;
            (void)Rte_Write_LockCmd(DA_CMD_OFF);
        }
    }

    (void)u8_MotionAllowed;
    (void)u8_ReversalCnt;
    (void)WdgM_CheckpointReached(DA_WDGM_CHECKPOINT_MAIN);
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO/SAE 21434 defines cybersecurity engineering, TARA (clause 15) and lifecycle work products; UNECE R155 requires a manufacturer CSMS and a feature/ECU is not "R155 certified" by itself. | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160); [UK VCA R155/R156 guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | Standard / Verified (catalogue and regulator guidance; normative clause text not reproduced) |
| UNECE R156 SUMS and ISO 24089:2023 govern software-update engineering; update paths for keys and calibration must be authenticated and integrity-checked. | [ISO 24089:2023](https://www.iso.org/standard/77796.html); [UK VCA guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) | Standard / Verified (update engineering scope, no prescribed technology) |
| UN R116 sets alarm detection of door/hood/luggage opening, 25-30 s audible and 25 s to 5 min optical warning, setting lock while engine runs, 4.5 J impact and 0.5 V/h battery-ramp false-alarm tests, rolling codes and Annex 11 digital-key provisions. | [UN R116 consolidated text](https://vehicleregulation.com/regulations/un-r116/); [UN R116 01 series with Annex 11](https://unece.org/sites/default/files/2022-09/R116am9e.pdf) | Standard / Verified |
| UN R11 2.9 and 6.3.2 plus FMVSS 206 S4.3.1 require a visual closure warning and rear child-lock interlock; FMVSS 118 anti-pinch reversal applies to power windows/roof panels, not sliding doors. | [UN R11 consolidated 2019](https://eur-lex.europa.eu/eli/reg/2019/1354/oj/eng); [49 CFR 571.206](https://www.law.cornell.edu/cfr/text/49/571.206); [49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118) | Standard / Verified (regulatory scope distinction) |
| QC/T 1102-2019 sets PSD permission below 3 km/h and pinch-force limits (100 N within 200 mm of opening at normal temperature on level ground, 250 N otherwise, 50 N with anti-pinch bar, 350 N opening direction); Kia uses Park and 5 km/h as a vendor example. | [Door and access deep dive Reality Cross-Check](../door-and-access.md) citing QC/T 1102-2019 and [Kia Sedona YP PSD description](https://www.kisedona.com/description_and_operation-1677.html) | Standard / Vendor claim (confirm current edition with approval authority) |
| Relay attacks opened and started production cars via wired/wireless LF/UHF relays; BLE proximity alone was insufficient; CCC Digital Key Release 3.0 uses BLE + UWB secure ranging with secure elements and 12 h ranging-key lifetime. | [Francillon, Danev and Capkun, NDSS 2011](https://www.ndss-symposium.org/wp-content/uploads/2017/09/franc.pdf); [Renesas relay-attack white paper](https://www.renesas.com/en/document/whp/defend-your-vehicle-against-relay-attack-defense-technology-against-latest-automotive-theft); [CCC Digital Key whitepaper v2.1](https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf) | Verified (research) / Vendor claim (CCC and Renesas) |
| Ford walk-away locking locks when the vehicle is OFF, all closures are closed and unlocked, no passive key or phone is inside, after the credential leaves the approach zone or after a 2.5 min timeout; the 2 s lock target is an OEM/example value, not a regulation. | [Ford Walk Away Locking support](https://www.ford.com/support/how-tos/ford-app/phone-as-a-key/how-do-i-use-phone-as-a-key-with-walk-away-locking/); [Ford automatic door locks](https://www.ford.com/support/how-tos/keys-and-locks/door-locks-and-alarms/how-do-automatic-door-locks-work/); [Reality Check Report](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md) | Vendor claim / (illustrative) for 2 s |
| Door latch and PSD recall evidence (Ford 20V177000/23V775000, Honda 18V795000, Kia 18V338/SC164) shows false-latched belief and PSD obstacle blind spots; PP-BODY-001 raised wake debounce to 80 ms with plausibility. | [NHTSA SC164 / 18V338](https://static.nhtsa.gov/odi/rcl/2018/RMISC-18V338-8708.pdf); [Door and access deep dive](../door-and-access.md) | Verified (recall record) |
| U0140 is a receiver-side lost-communication DTC ("Lost Communication With Body Control Module"), not proof of BCM internal failure; all ASIL labels and timings here are illustrative pending HARA and calibration. | [Reality Check Report](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md); [ISO 26262:2018](https://www.iso.org/standard/68383.html) | Verified / (illustrative) |

## References
1. [Requirement Decomposition Standard](../../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and Spec Kit V-Model Playbook (`../../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)  - accessed 2026-12-26 (repository standard).
2. [Reality Check Report](../../../../../docs/reality-check/REALITY_CHECK_REPORT.md) and [SOURCES.md](../../../../../docs/reality-check/SOURCES.md)  - accessed 2026-12-26 (verified source register).
3. [Door and access deep dive](../../../../../book/02-domains/body/deep-dives/door-and-access.md) (`REQ-BODY-DOOR-031..045`, `SCN-BODY-DOOR-031..040`) and [access and security function page](../../03-functions/access-and-security.md) (`REQ-BODY-DOOR-014`)  - accessed 2026-12-26 (canonical anchors).
4. [Walk-away locking V-Model requirements](../../../../../specs/001-walk-away-locking/v-model/requirements.md) (`REQ-001..REQ-015`)  - accessed 2026-12-26 (canonical flagship spec).
5. [ASPICE 4.1](https://www.automotivespice.com/)  - accessed 2026-12-26 (Standard; SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4 process mapping).
6. [ISO 26262:2018](https://www.iso.org/standard/68383.html) and [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html)  - accessed 2026-12-25 (Standard; HARA, ASIL, safety goals).
7. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html)  - accessed 2026-12-25 (Standard; intended-functionality scope distinct from ISO 26262).
8. [ISO/SAE 21434:2021 Cybersecurity engineering](https://www.iso.org/standard/70918.html)  - accessed 2026-12-25 (Standard; TARA clause 15).
9. [UNECE R155/R156 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160) and [UK VCA cyber security guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/)  - accessed 2026-12-25 (Standard / regulator guidance; CSMS/SUMS scope).
10. [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html)  - accessed 2026-12-25 (Standard).
11. [MISRA C:2025](https://www.misra.org.uk/) and [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard)  - accessed 2026-12-26 (Standard / coding guidance).
12. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR LIN Interface](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_LINInterface.pdf)  - accessed 2026-12-25 (Standard).
13. [ISO 14229-1 UDS](https://www.iso.org/standard/72439.html), [ISO 11898-1 CAN FD](https://www.iso.org/standard/86384.html), [ISO 17987 LIN / CiA](https://www.lin-cia.org/), [SAE J2012](https://www.sae.org/standards/content/j2012_202008/)  - accessed 2026-12-25 (Standard).
14. [UN R11 consolidated 2019 text](https://eur-lex.europa.eu/eli/reg/2019/1354/oj/eng), [FMVSS 206](https://www.law.cornell.edu/cfr/text/49/571.206), [FMVSS 118](https://www.law.cornell.edu/cfr/text/49/571.118)  - accessed 2026-12-25 (Standard).
15. [UN R116 consolidated text](https://vehicleregulation.com/regulations/un-r116/) and [UN R116 01 series Annex 11](https://unece.org/sites/default/files/2022-09/R116am9e.pdf)  - accessed 2026-12-25 (Standard).
16. [ISO 16750-2:2023 Electrical loads](https://www.iso.org/standard/76119.html)  - accessed 2026-12-25 (Standard; electrical environment context).
17. [Francillon, Danev and Capkun, NDSS 2011 relay attack paper](https://www.ndss-symposium.org/wp-content/uploads/2017/09/franc.pdf)  - accessed 2026-12-25 (Verified research).
18. [CCC Digital Key whitepaper v2.1](https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf) and [Renesas relay-attack white paper](https://www.renesas.com/en/document/whp/defend-your-vehicle-against-relay-attack-defense-technology-against-latest-automotive-theft)  - accessed 2026-12-25 (Vendor claim).
19. [Ford Walk Away Locking](https://www.ford.com/support/how-tos/ford-app/phone-as-a-key/how-do-i-use-phone-as-a-key-with-walk-away-locking/), [Ford automatic door locks](https://www.ford.com/support/how-tos/keys-and-locks/door-locks-and-alarms/how-do-automatic-door-locks-work/), [BMW Automatic Soft Close (newTIS)](https://www.newtis.info/tisv2/a/en/f07-535i-sat/wiring-functional-info/body/locking-security-functions3/automatic-soft-close-system/XeJHqp1), [Kia Sedona YP PSD](https://www.kisedona.com/description_and_operation-1677.html)  - accessed 2026-12-25 (Vendor claim).
20. [US 9,074,402 B2 sliding door obstacle detection](https://patents.google.com/patent/US9074402B2/en), [NHTSA recall Q&A SC164 / 18V338](https://static.nhtsa.gov/odi/rcl/2018/RMISC-18V338-8708.pdf)  - accessed 2026-12-25 (Verified patent / recall record).
