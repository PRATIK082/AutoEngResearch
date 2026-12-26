# Level Chain - Chassis Domain (EPS, ESC/ESP, EPB, Air Suspension, Steer-by-Wire)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)
**Owner:** Chassis domain architect
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4
**Canonical anchors:** `REQ-CHASSIS-STR-001..003`, `REQ-CHASSIS-BRK-001..004`, `REQ-CHASSIS-SUS-001..002`, `REQ-CHASSIS-STAB-001`, `REQ-CHASSIS-SYS-001..008`, `SCN-CHASSIS-*`, `StR-CHASSIS-*`
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic/Adaptive, ISO 14229-1, ISO 11898, ISO 17987, ISO 24089)
**EPB exemplar:** [Electric Parking Brake level chain (`CH-CHAS-EPB-001`)](../../05-scenarios/chains/EPB_electric-parking-brake.md) expands the EPB anchor `REQ-CHASSIS-BRK-004` (see also [Chassis Domain README](README.md) and [Scenarios README](../../05-scenarios/README.md))

## 1. Feature scope and assumptions

This level chain expresses the chassis domain from vehicle intent down to ASIL D code-level safety guards for electric power steering (EPS), electronic stability control (ESC/ESP) with ABS and brake-by-wire redundancy, electric parking brake (EPB), adaptive air suspension and continuous damping, and steer-by-wire (SbW) handwheel/roadwheel actuators. Steering and braking safety goals are treated as ASIL D *(assumption; Infineon states unwanted EPS steering torque is ASIL D, [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), accessed 2026-12-25)*; EPB static hold is ASIL B *(assumption)* and air-suspension level control is QM to ASIL B *(assumption)* per `REQ-CHASSIS-BRK-004` and `REQ-CHASSIS-SUS-002`. Regulatory context is UNECE R13 (heavy vehicles), UNECE R13-H (M1/N1 braking and ESC), UNECE R79 (steering equipment including Annex 6 for SbW), FMVSS No. 126 (ESC), and FMVSS No. 135 (service and parking braking, including EPB per NHTSA interpretation 22597). Non-goals are powertrain torque generation, ADAS perception/planning, passive restraint systems, and foundation brake mechanical sizing. All FTTI, WCET, timing, memory, current, and threshold numbers not explicitly traced to a standard or datasheet are `(illustrative)` or `(assumption)` and must be replaced by project HARA, FTTI analysis, and measured WCET before design freeze. This repository's level-chain conformance claim is structural traceability only, not an ISO 26262 safety case, homologation approval, or cybersecurity certification.

## 2. Requirement groups

> Every row below is an additive level-chain record using the standard prefixes. The `Source / Trace to existing ID` column cites canonical IDs from `book/02-domains/chassis/README.md` to preserve single-source-of-truth. Table columns: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-CHAS-001 | DOM | Driver and vehicle shall retain directional and braking control after any single E/E fault, with fail-operational actuation for a defined emergency operation where no mechanical fallback exists | Vehicle-level safety intent for steering and braking | ASIL D *(assumption; traced to StR)* | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-003` | HARA/FMEA review, HIL single-fault injection, vehicle tests | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-BRK-005` |
| DOM-CHAS-002 | DOM | Chassis functions shall meet UNECE R13, R13-H, R79 (including Annex 6 for SbW), FMVSS 126, and FMVSS 135 type-approval envelopes for their vehicle categories | Homologation is a domain-level boundary constraint | Regulatory / High | `StR-CHASSIS-SAFE-002`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-STR-003` | Regulation gap review, type-approval test plan | `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-STR-002` |
| DOM-CHAS-003 | DOM | Motion requests from driver, ABS/ESC, torque vectoring, and ADAS/HPC shall be arbitrated with deterministic priority, vehicle-state limits, and rejection of stale or E2E-failed requests | Independent actuators can otherwise fight each other | ASIL D *(assumption)* | `REQ-CHASSIS-STAB-001`, `StR-CHASSIS-SAFE-001` | HIL arbitration and timeout tests, vehicle manoeuvres | `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SYS-003` |
| DOM-CHAS-004 | DOM | Chassis domain requests powertrain torque reduction and supplies E2E-protected motion state signals; body/HMI renders tell-tales from chassis warning flags | Cross-domain ownership boundary | QM / ASIL D interface *(assumption)* | `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-SYS-001` | Interface inspection, integration test | `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SYS-005` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-CHAS-001 | SYS.1 / SWE.3 | EPS shall provide speed-dependent torque assist and shall inhibit or ramp down assist on faults that could produce unintended steering torque within the steering FTTI | Unwanted steering is the dominant EPS hazard | ASIL D | `REQ-CHASSIS-STR-001` | Fault injection on torque sensor and inverter, HIL, track test | `SCN-CHASSIS-STR-001` |
| CH-CHAS-002 | SYS.1 / SWE.3 | ESC/ESP shall estimate wheel slip and vehicle speed, compare desired with actual yaw rate, and apply wheel-individual pressure plus powertrain torque-reduction requests | ABS/ESC is the regulated stability foundation | ASIL D | `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-002` | HIL hydraulic plant, sine-with-dwell, mu-split vehicle test | `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-BRK-003` |
| CH-CHAS-003 | SYS.1 / SWE.3 | EPB shall clamp and hold the vehicle by a self-locking mechanical device, support drive-away release and re-clamp, and remain applicable after an electrical control failure; unintended dynamic EPB application is treated as ASIL D in the [EPB exemplar](../../05-scenarios/chains/EPB_electric-parking-brake.md) | Statutory parking-brake performance and fail-safe hold | ASIL B for static hold *(assumption)*; ASIL D for unintended dynamic braking *(exemplar)* | `REQ-CHASSIS-BRK-004`, `CH-CHAS-EPB-001` | 20% gradient test, electrical fault injection, endurance test | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` |
| CH-CHAS-004 | SYS.1 / SWE.3 | Air suspension shall regulate ride height by speed and drive mode and shall inhibit level changes or abort with fixed height on leak, sensor, or speed-limit faults | Ride-height change at speed affects stability | QM *(assumption)* | `REQ-CHASSIS-SUS-002` | Height/leak bench, speed-threshold HIL, vehicle test | `SCN-CHASSIS-SUS-001` |
| CH-CHAS-005 | SYS.1 / SWE.3 | SbW shall emulate handwheel feel and control roadwheel angle through dual channels, transferring actuation to the healthy channel on any single channel fault | No mechanical fallback exists on SbW | ASIL D | `REQ-CHASSIS-STR-003` | Single-fault injection per channel on HIL, DFA, R79 Annex 6 review | `SCN-CHASSIS-STR-002` |
| ALG-CHAS-001 | SWE.1 / SWE.3 | Dual-channel plausibility, wheel-speed filtering, torque/angle cross-check, debounce counters, and E2E CRC/counter validation shall gate every actuation command | Detects corruption, stuck values, drift, and latent channel faults | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-BRK-001` | SIL unit test, fault injection, boundary-value test | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-CHAS-001 | SYS.1 / SYS.2 | Steering fault detection and reaction shall complete within an FTTI budget of 20-50 ms `(illustrative)`; SbW channel switchover shall complete within 10-50 ms `(illustrative)` (vendor order of magnitude is milliseconds) | Late reaction turns a controllable fault into loss of directional control | ASIL D | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-STR-003` | Timing analysis, WCET measurement, HIL fault-injection timing | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002` |
| NFR-CHAS-002 | SYS.2 / SWE.3 | ESC yaw comparison 40 ms (25 Hz vendor-published), ESC control cycle 10 ms `(illustrative)`, CAN FD signal cycle 10 ms and E2E timeout 30-100 ms `(illustrative)` | Deterministic sampling bounds phase lag and stale-data risk | ASIL D | `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-SYS-001` | Bus load and schedule analysis, HIL timing measurement | `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-SYS-003` |
| NFR-CHAS-003 | SWE.1 / SWE.3 | Safety control runnable WCET <= 5 ms `(illustrative)`, CPU load <= 60% `(illustrative)`, RAM <= 64 kB and ROM <= 512 kB per ECU `(illustrative)`, with bounded loops and static allocation | WCET headroom supports FTTI and freedom from interference | ASIL D | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-SYS-002` | Static analysis, Worst-Case Execution Time measurement, MCPS test | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SYS-002` |
| NFR-CHAS-004 | HWE / SWE.4 | Sleep quiescent current <= 100 uA `(illustrative)`; ambient -40 degC to +125 degC with +150 degC grade MCUs (vendor); ISO 11452 and CISPR 25 EMC immunity, load-dump and cranking transients | Environmental stress causes sensor and actuator faults | ASIL D / QM *(assumption)* | `REQ-CHASSIS-SYS-008`, `REQ-CHASSIS-SYS-003` | Environmental chamber, EMC chamber, supply-dip bench test | `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-BRK-002` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-CHAS-001 | SYS.2 / SWE.2 | Safety-critical CAN FD signals (wheel speeds, steering angle, brake pressure, yaw rate, requests) shall use ISO 11898-1 CAN FD with AUTOSAR E2E Profile 1 (8-bit CRC, 4-bit counter, Data ID check) and timeout 30-100 ms `(illustrative)` | Detects corruption, repetition, loss, delay, and masquerading on the chassis bus | ASIL D | `REQ-CHASSIS-SYS-001` | Bus fault injection, E2E error-detection analysis, HIL | `SCN-CHASSIS-SYS-003`, `SCN-CHASSIS-BRK-001` |
| IF-CHAS-002 | SYS.2 / SWE.2 | ADAS/HPC motion requests over 100BASE-T1 Ethernet SOME/IP and LIN height/level sensors (ISO 17987) shall carry E2E protection and freshness monitoring `(illustrative configuration)` | Cross-domain and sensor links are part of the safety communication path | ASIL D / QM *(assumption)* | `REQ-CHASSIS-STAB-001`, `REQ-CHASSIS-SUS-002` | Interface conformance test, timeout and replay fault injection | `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SUS-001` |
| IF-CHAS-003 | SYS.2 / SWE.1 | Diagnostic interface shall support ISO 14229-1 UDS over ISO 15765 DoCAN services 0x10, 0x19, 0x22, 0x27, 0x29, 0x2E, 0x31 with Dem DTC, freeze frame, and tell-tale status | Workshop diagnosis, calibration, and regulatory warning visibility | QM with safety interface | `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-SYS-006` | UDS conformance, fault-to-DTC-to-tell-tale traceability | `SCN-CHASSIS-SYS-005` |
| IF-CHAS-004 | SYS.2 / HWE | Private redundant links shall connect HWA to RWA, EPS redundant torque/angle sensors to the inverter, wheel-speed sensors to ESC/EPB, and the EPB switch to the parking-brake controller | Private links reduce shared-point failures and permit independent channel checks | ASIL D | `REQ-CHASSIS-STR-003`, `REQ-CHASSIS-BRK-004` | Harness inspection, link fault injection, DFA | `SCN-CHASSIS-STR-002`, `SCN-CHASSIS-BRK-004` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-CHAS-001 | SYS.1 | Safety Goal SG-CHAS-01: prevent unintended steering torque (EPS) and unintended roadwheel angle / loss of steering control (SbW) | ASIL D hazard from HARA for unwanted steering | ASIL D | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-STR-003` | HARA, FTA/FMEA, HIL sensor and inverter fault injection | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002` |
| SF-CHAS-002 | SYS.1 | Safety Goal SG-CHAS-02: prevent loss of braking capability and yaw instability after a single electrical or mechatronic fault, including EPB static-hold loss | Regulated braking and stability hazards | ASIL D for service brake/ESC; ASIL B for EPB *(assumption)* | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-BRK-004` | HARA, FTA, hydraulic bench, HIL, gradient test | `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-BRK-003`, `SCN-CHASSIS-BRK-005` |
| SF-CHAS-003 | SYS.2 | TSR: dual-channel sensor and actuator cross-check, independent hardware-disable gate, WdgM alive/deadline/logical supervision, and transition to safe state within FTTI 20-50 ms `(illustrative)` | Detects single-point and latent faults independently of the control application | ASIL D | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-BRK-003` | DFA, FMEDA, watchdog and disable-path fault injection | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-BRK-005`, `SCN-CHASSIS-SYS-002` |
| SF-CHAS-004 | SWE.1 | SSR: E2E_P01Check CRC/counter/timeout validation, dual-channel plausibility, dual-inverted actuator enable, Dem event reporting, and freedom from interference between ASIL D and QM partitions | Software safety mechanisms implementing TSRs | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-STAB-001` | SIL fault injection, partition and FFI review | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| SF-CHAS-005 | SWE.3 | Module safety mechanism: bounded guard runnable with dual-inverted safety enable, debounce state machine, static const plausibility tables, and safe-state return codes | Prevents single-bit corruption from producing an unintended enable | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Unit test, code inspection, bit-flip fault injection | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SYS-003` |
| SF-CHAS-006 | SWE.4 | Code-level guard: E2E_P01Check before actuation, complementary enable bytes verified before output write, no dynamic allocation, explicit initialization, Dem_SetEventStatus on failure | MISRA C:2025 / CERT C and ISO 26262-6 defensive implementation | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Static analysis (MISRA/CERT), unit test, MC/DC | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-CHAS-001 | HWE.1 | EPS and SbW shall use dual redundant torque and steering-angle sensors with independent ADC channels and lockstep safety MCU cores (for example AURIX TC3xx); SbW shall use dual controllers, dual power supplies, and dual links | Sensor and controller redundancy enables single-fault detection and takeover | ASIL D | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-STR-003`, `REQ-CHASSIS-SYS-002` | FMEDA, pin/ADC fault injection, HIL | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002` |
| HWE-CHAS-002 | HWE.2 | Motor inverter H-bridge / 3-, 6-, or 12-phase BLDC stage shall provide redundant phase-current shunts, desaturation and short-circuit protection, and an independent hardware safe-torque-off disable gate `(current limits illustrative)` | Prevents unintended torque and detects actuator electrical faults | ASIL D | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-003` | Bench short/open test, current-sense fault injection | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-BRK-005` |
| HWE-CHAS-003 | HWE.2 | ESC hydraulic modulator shall include wheel-individual valves, pump/accumulator, and dual pressure sensors; EPB motor gear unit shall hold load by a self-locking spindle (vendor ZF cites 13.5-25 kN clamp force and over 100,000 duty cycles) | Provides hydraulic fallback and statutory mechanical parking hold | ASIL D / ASIL B *(assumption)* | `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-BRK-004` | Hydraulic bench test, gradient hold, endurance test | `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-005` |
| HWE-CHAS-004 | HWE.3 | PMIC shall provide independent voltage monitoring and window watchdog for ASIL D ECUs; dual supplies for SbW; hardware shall meet ISO 11452/CISPR 25 EMC and -40 degC to +125 degC ambient (`+150 degC` grade vendor option) | Power and EMC faults are common-cause drivers of latent failures | ASIL D | `REQ-CHASSIS-STR-003`, `REQ-CHASSIS-SYS-003`, `REQ-CHASSIS-SYS-008` | Supply-dip bench, EMC chamber, thermal cycling | `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-002` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-CHAS-001 | SYS.1 | Vehicle-level chassis functions (EPS assist, ABS/ESC, brake-by-wire boosting, EPB hold/release, air suspension level and damping, SbW HWA/RWA) shall satisfy stakeholder safety and performance needs across standstill to maximum design speed | SYS.1 extraction of customer-visible function and safety goals | ASIL D / ASIL B / QM *(assumption by function)* | `StR-CHASSIS-SAFE-001`, `StR-CHASSIS-PERF-001`, `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-SUS-002` | Requirements review, vehicle acceptance test | `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SUS-001` |
| SYS1-CHAS-002 | SYS.1 | Defined safe states shall be: EPS assist ramp-down with manual steering, ESC hydraulic fallback with driver warning, EPB mechanical hold, air suspension fixed height, and SbW healthy-channel takeover or steer-by-brake | Safe state is the FTTI reaction target for each function | ASIL D / ASIL B / QM *(assumption by function)* | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-STR-003`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SUS-001` | FMEA, HIL degradation test, vehicle test | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002`, `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SUS-001` |
| SYS2-CHAS-001 | SYS.2 | Allocate functions to EPS ECU, ESC/one-box ECU, EPB Parking Brake Controller library, suspension ECU, HWA/RWA ECUs, and optional motion coordinator; interconnect via CAN FD, Ethernet, LIN, and private links with ASIL D and QM partitions | SYS.2/SYS.3 system architecture allocation | ASIL D | `REQ-CHASSIS-STAB-001`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Architecture review, integration test, DFA | `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SYS-003` |
| SYS2-CHAS-002 | SYS.2 | Independent watchdog and hardware-disable path shall be outside the application control task; dependent failures and coexistence of ASIL D with QM elements shall be analysed per ISO 26262-9 | Freedom from interference and single-point fault control | ASIL D | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003` | DFA, FMEDA, watchdog and supply fault injection | `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-002` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-CHAS-001 | SWE.1 | Software safety requirements shall specify E2E_P01Check validation, dual-channel plausibility, timeout/debounce, NvM calibration plausibility at startup, Dem event reporting, and tell-tale flag output | SSR refinement of system technical safety requirements | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-SYS-006` | SIL test, requirements inspection | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-005` |
| SWE2-CHAS-001 | SWE.2 | AUTOSAR Classic shall host real-time chassis ECUs (SWCs, RTE/VFB, Com, E2E, Dem, Dcm, WdgM, EcuM, NvM, MCAL); AUTOSAR Adaptive shall host the motion coordinator with ara::com SOME/IP, Platform Health Management, State Management, and UCM | Platform split matches real-time determinism versus service-oriented compute | ASIL D / QM *(assumption)* | `REQ-CHASSIS-STAB-001`, `REQ-CHASSIS-SYS-002` | Architecture and partition inspection, integration test | `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SYS-003` |
| SWE3-CHAS-001 | SWE.3 | Detailed design of the 10 ms `(illustrative)` guard runnable shall define ports, static state struct, dual-inverted enable, debounce counters, bounded loops, and return codes `CHAS_RET_OK`, `CHAS_RET_SAFE`, `CHAS_RET_INV`, `CHAS_RET_DEBOUNCE` | Unit-level specification for ASIL D implementation | ASIL D | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-SYS-001` | Unit test, design inspection | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SYS-003` |
| SWE4-CHAS-001 | SWE.4 | Implementation shall use static allocation, explicit initialization, MISRA C:2025 / CERT C rules, `E2E_P01Check` before any actuation write, dual-inverted enable verification, and `Dem_SetEventStatus` on failure | Code-level safety and Static analysis compliance | ASIL D | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Static analysis, unit test, MC/DC, fault injection | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| CH-CHAS-006 | SWE.1 / SWE.4 | Software shall reject unauthenticated calibration and actuation requests, verify update signatures, and preserve calibration across reset and rollback | Security and update constraints on chassis software | QM with safety interface | `REQ-CHASSIS-SYS-004`, `REQ-CHASSIS-SYS-006`, `REQ-CHASSIS-SYS-007` | UDS fuzzing, interrupted-update test, NvM retention test | `SCN-CHASSIS-SYS-005`, `SCN-CHASSIS-SYS-006` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-CHAS-001 | SYS.2 / SWE.1 | Chassis ECUs shall perform HSM-based secure boot and protect actuation, calibration writes, and programming with UDS SecurityAccess (0x27) or SecureDataTransmission (0x29) under ISO/SAE 21434 and UNECE R155 | Diagnostic and update paths can actuate brakes and steering | Security / High | `StR-CHASSIS-SEC-001`, `REQ-CHASSIS-SYS-004` | Penetration test, boot-integrity test, UDS fuzzing | `SCN-CHASSIS-SYS-005`, `SCN-CHASSIS-SYS-006` |
| SEC-CHAS-002 | SYS.2 | OTA updates shall be allowed only in stationary safe state (parked, EPB applied or Park) with verified signatures, sufficient power, A/B partition or rollback, and secure logging per UNECE R156 and ISO 24089 | Failed or interrupted flash must never leave an unsafe vehicle | Security with safety interface | `REQ-CHASSIS-SYS-007`, `StR-CHASSIS-SEC-001` | Power-cut and rollback test, signature rejection test | `SCN-CHASSIS-SYS-006` |
| SEC-CHAS-003 | SWE.2 / SWE.4 | Security events and invalid E2E/authentication attempts shall be logged in Dem/NvM; unauthorised actuation shall be analysed as a safety-relevant threat with FFI to ASIL D control | Cybersecurity and functional-safety co-analysis | ASIL D interface *(assumption)* | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-004`, `REQ-CHASSIS-SYS-005` | Threat analysis and risk assessment, security test, fault injection | `SCN-CHASSIS-SYS-003`, `SCN-CHASSIS-SYS-005` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-CHAS-007 | Chassis functional and algorithmic chain record, DOM -> SWE.4 across EPS, ESC/ESP, EPB, air suspension, SbW | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SUS-002`, `REQ-CHASSIS-STR-003` | Chain trace review |
| SYS.1 | SYS1-CHAS-001 | Vehicle-level EPS, ESC/ESP, EPB, air suspension, and SbW behaviour and safe states | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-SUS-002` | Vehicle acceptance test |
| SYS.2 | SYS2-CHAS-001 | Allocation to EPS, ESC/EPB, suspension, HWA/RWA ECUs and motion coordinator with arbitration and redundant paths | `REQ-CHASSIS-STAB-001`, `REQ-CHASSIS-STR-003` | Architecture review, HIL integration |
| SWE.1 | SWE1-CHAS-001 | E2E_P01Check, dual-channel plausibility, debounce, timeout, and Dem/SSR specification | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-005` | SIL requirements test |
| SWE.3 | SWE3-CHAS-001 | 10 ms `(illustrative)` guard runnable contract, state machine, dual-inverted enable, bounded loops, return codes | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-SYS-001` | Unit test, design inspection |
| SWE.4 | SWE4-CHAS-001 | Static C implementation with E2E_P01Check gate, complementary enable bytes, Dem_SetEventStatus | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Static analysis, MC/DC, fault injection |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-CHAS-008 | Chassis ISO 26262 safety chain record: HARA safety goals -> TSR -> SSR -> safety mechanism -> code guard | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Safety case and chain trace review |
| SYS.1 | SF-CHAS-001 | SG-CHAS-01 prevent unintended steering torque and loss of steering control | ASIL D / 20-50 ms `(illustrative)` | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-STR-003` | HARA, FTA, HIL fault injection |
| SYS.1 | SF-CHAS-002 | SG-CHAS-02 prevent loss of braking and yaw instability; EPB mechanical hold | ASIL D, EPB ASIL B *(assumption)* / 20-50 ms `(illustrative)` | `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-BRK-004` | HARA, FTA, gradient and HIL test |
| SYS.2 | SF-CHAS-003 | TSR dual-channel cross-check, hardware-disable gate, WdgM supervision, safe-state switchover | ASIL D / 20-50 ms `(illustrative)` | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-SYS-002` | DFA, FMEDA, watchdog injection |
| SWE.1 | SF-CHAS-004 | SSR E2E_P01Check, plausibility, dual-inverted enable, FFI partition boundary | ASIL D / 10 ms cycle `(illustrative)` | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-STAB-001` | SIL fault injection, FFI review |
| SWE.3 | SF-CHAS-005 | Guard module with debounce, static plausibility table, safe-state return codes | ASIL D / WCET <= 5 ms `(illustrative)` | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Unit test, bit-flip injection |
| SWE.4 | SF-CHAS-006 | Defensive code: E2E_P01Check before actuation, inverted enable pair, no malloc, Dem report | ASIL D / inside guard WCET | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | MISRA C:2025 static analysis, MC/DC |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-CHAS-009 | Chassis timing, interface, and resource chain record from FTTI to code-level guard budget | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-008` | Timing and chain trace review |
| SYS.1 | NFR-CHAS-001 | Steering FTTI 20-50 ms `(illustrative)`; SbW switchover 10-50 ms `(illustrative)` | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-STR-003` | Timing analysis, HIL measurement |
| SYS.2 | IF-CHAS-001 | CAN FD 10 ms cycle, E2E Profile 1 8-bit CRC and 4-bit counter, timeout 30-100 ms `(illustrative)` | `REQ-CHASSIS-SYS-001` | Bus fault injection, schedule analysis |
| SWE.1 | IF-CHAS-003 | UDS ISO 14229-1 services, Dem DTC and freeze frame, E2E status to tell-tale | `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-SYS-006` | UDS conformance test |
| SWE.3 | NFR-CHAS-003 | WCET <= 5 ms, CPU <= 60%, RAM <= 64 kB, ROM <= 512 kB `(illustrative)` | `REQ-CHASSIS-STR-002` | WCET measurement, static analysis |
| SWE.4 | NFR-CHAS-004 | Quiescent current <= 100 uA `(illustrative)`, -40 to +125 degC, ISO 11452/CISPR 25 | `REQ-CHASSIS-SYS-008` | Bench and chamber test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-CHAS-010 | Chassis domain and hardware chain record from OEM intent through HWE.1-HWE.3 safety mechanisms | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-SYS-008` | DFA, FMEDA, chain trace review |
| DOM | DOM-CHAS-001 | Single-fault directional and braking control intent under UNECE R13/R13-H, R79, FMVSS 126/135 | `StR-CHASSIS-SAFE-001`, `StR-CHASSIS-SAFE-002` | HARA, regulation review |
| SYS.1 | SYS1-CHAS-002 | Function-specific safe states for EPS, ESC, EPB, air suspension, SbW | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SUS-001` | FMEA, HIL degradation test |
| SYS.2 | SYS2-CHAS-002 | Independent watchdog and hardware-disable path with ISO 26262-9 FFI argument | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003` | DFA, FMEDA, fault injection |
| HWE.1 | HWE-CHAS-001 | Dual torque/angle sensors, lockstep MCU, dual SbW controllers and supplies | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-STR-003` | FMEDA, HIL sensor injection |
| HWE.2 | HWE-CHAS-002 | Inverter H-bridge with redundant current sense and safe-torque-off gate | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-003` | Bench short/open test |
| HWE.3 | HWE-CHAS-004 | PMIC voltage monitoring, window watchdog, EMC and temperature envelope | `REQ-CHASSIS-SYS-003`, `REQ-CHASSIS-SYS-008` | Supply-dip and EMC test |

## Vehicle-to-Stack Context Diagram

Vehicle-to-stack decomposition for `DOM-CHAS-001`, `SYS1-CHAS-001`, `SYS2-CHAS-001`, `HWE-CHAS-001`, `SWE1-CHAS-001`, `SWE2-CHAS-001`, `SWE3-CHAS-001`, `SWE4-CHAS-001`:

```mermaid
flowchart TD
    V["Vehicle and Driver / Regulations R13 R13-H R79 FMVSS 126 135"] --> DOM["DOM: Chassis domain intent and safety policy"]
    DOM --> S1["SYS.1: Safety goals and stakeholder requirements"]
    S1 --> S2["SYS.2: ECU network and HW SW allocation"]
    S2 --> HWE["HWE: Redundant sensors actuators inverter power"]
    S2 --> SW1["SWE.1: Functional and software safety requirements"]
    HWE --> SW2["SWE.2: AUTOSAR Classic Adaptive RTE VFB SWCs"]
    SW1 --> SW2
    SW2 --> SW3["SWE.3: Guard runnable state machine contracts"]
    SW3 --> SW4["SWE.4: MISRA C:2025 E2E_P01Check dual-inverted enable"]
    SW4 --> ACT["Safe actuation or defined safe state"]
```

## System Architecture Diagram

Chassis domain architecture with redundant sensors, redundant EPS/SbW/ESC/EPB actuators, networks, power supervision, and an explicit safe-state path (`SYS2-CHAS-001`, `SYS2-CHAS-002`, `HWE-CHAS-001`..`HWE-CHAS-004`, `SF-CHAS-003`):

```mermaid
flowchart LR
    subgraph SENSORS["Redundant sensing"]
        TQ["Dual steering torque and angle sensors"]
        WSS["Four active wheel-speed sensors"]
        IMU["Yaw rate and lateral acceleration cluster"]
        PR["Dual brake pressure sensors"]
    end

    subgraph ECUS["Chassis ECUs and actuators"]
        EPS["EPS ECU channel A and B"]
        EINV["Dual-shunt BLDC inverter and H-bridge"]
        SBW["SbW HWA and RWA dual channels"]
        ESC["ESC ESP and hydraulic modulator"]
        EPB["EPB PBC and self-locking motor gear"]
        AIR["Air suspension compressor valves and CDC"]
    end

    subgraph NETWORK["Networks and power"]
        CAN["CAN FD 10 ms E2E Profile 1"]
        ETH["Ethernet SOME/IP to HPC and ADAS"]
        PRIV["Private redundant sensor and actuator links"]
        PWR["Dual supply PMIC and window watchdog"]
    end

    subgraph SAFE["Safe-state path independent of application"]
        GATE["Hardware safe-torque-off disable gate"]
        MAN["EPS manual steering fallback"]
        HYD["ESC hydraulic fallback and EPB mechanical hold"]
        FIX["Air suspension fixed height"]
        SBB["SbW healthy channel or steer-by-brake"]
    end

    TQ --> PRIV
    WSS --> CAN
    IMU --> CAN
    PR --> ESC
    PRIV --> EPS
    PRIV --> SBW
    CAN --> EPS
    CAN --> ESC
    CAN --> EPB
    CAN --> AIR
    ETH --> ESC
    PWR --> EPS
    PWR --> SBW
    PWR --> ESC
    EPS --> EINV
    EINV --> GATE
    SBW --> GATE
    ESC --> HYD
    EPB --> HYD
    AIR --> FIX
    GATE --> MAN
    GATE --> SBB
```

## Functional and Algorithmic Flow Diagram

Dual-channel plausibility, E2E gating, debounce/filter, control laws, and safe-state branch for `ALG-CHAS-001`, `SF-CHAS-004`, `SWE3-CHAS-001`, `SWE4-CHAS-001`:

```mermaid
flowchart TD
    A["Read channel A and channel B inputs"] --> B{"E2E_P01Check CRC counter timeout OK"}
    B -->|no| SAFE["Safe state and Dem_SetEventStatus FAILED"]
    B -->|yes| C{"Dual-channel plausibility within thresholds"}
    C -->|no| SAFE
    C -->|yes| D["Filter and debounce wheel speed torque yaw"]
    D --> E{"Debounce counter below limit"}
    E -->|no| SAFE
    E -->|yes| F["Control law EPS assist ESC yaw EPB clamp SbW RWA air level"]
    F --> G{"Dual-inverted enable pair valid"}
    G -->|no| SAFE
    G -->|yes| H["Write actuator command via RTE"]
    SAFE --> I["Driver tell-tale and degraded mode state"]
```

## Interaction Sequence Diagram

Wheel-speed fault injection and recovery across Driver/Vehicle, sensors, ESC ECU, RTE, SWC, safety monitor, Dem and Tester (`IF-CHAS-001`, `SF-CHAS-004`, `SWE1-CHAS-001`):

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant SEN as Wheel-Speed Sensors
    participant ECU as ESC ECU / HWE
    participant RTE as AUTOSAR RTE
    participant SWC as ESC Control SWC
    participant MON as Safety Monitor SWC
    participant DEM as Dem and Tester

    DRV->>ECU: Brake and steer request on CAN FD 10 ms
    SEN->>ECU: Four wheel-speed pulses
    ECU->>RTE: CAN FD PDU with E2E Profile 1 CRC and counter
    RTE->>SWC: Rte_Read wheel speeds and E2E status
    SWC->>MON: Cross-check yaw rate and wheel speeds
    MON-->>SWC: Plausibility OK
    SWC-->>ECU: Wheel-individual pressure command
    ECU-->>DRV: Normal ESC intervention if required

    DEM->>ECU: Inject wheel-speed dropout on channel A
    SEN->>ECU: Stuck or invalid wheel speed
    ECU->>RTE: PDU with E2E_NOTOK and stale counter
    RTE->>SWC: Rte_Read returns E2E_NOTOK
    SWC->>MON: Dual-channel plausibility mismatch
    MON->>ECU: Request safe state within FTTI
    ECU->>DEM: Dem_SetEventStatus FAILED with DTC and freeze frame
    ECU-->>DRV: ESC tell-tale and degraded braking mode
    DEM->>ECU: Clear injected fault and request recovery
    ECU->>RTE: Fresh E2E_OK PDU after debounce
    RTE->>SWC: Rte_Read valid channels
    SWC->>MON: Plausibility re-established
    MON-->>ECU: Release safe state after self-test
    ECU-->>DRV: Return to normal mode
```

## SWC and Software Architecture Diagram

AUTOSAR Classic real-time chassis ECUs plus Adaptive motion coordinator with RTE/VFB, BSW, MCAL, and ASIL D / QM partitioning (`SWE2-CHAS-001`, `SF-CHAS-004`):

```mermaid
flowchart TD
    subgraph AP["AUTOSAR Adaptive motion coordinator HPC"]
        APP["Adaptive Motion Arbitration Application"]
        ARA["ara::com SOME/IP and Platform Health Management"]
        UCM["State Management and Update Configuration Management"]
        APP --> ARA
        ARA --> UCM
    end

    subgraph ASILD["AUTOSAR Classic ASIL D OS application"]
        SW_EPS["SWC EPS Assist and Torque Guard"]
        SW_ESC["SWC ESC ABS and Yaw Stability"]
        SW_SBW["SWC SbW Channel Arbitration"]
        SW_MON["SWC Safety Monitor and Dual-Inverted Enable"]
    end

    subgraph QM["AUTOSAR Classic QM OS application with FFI boundary"]
        SW_EPB["SWC EPB Parking Brake Controller"]
        SW_AIR["SWC Air Suspension Level and CDC"]
        SW_DIAG["SWC Diagnostic and Tell-Tale"]
    end

    subgraph BSW["Classic BSW"]
        RTE["RTE and VFB"]
        COM["Com E2E Library P01"]
        DEM["Dem Dcm NvM WdgM EcuM"]
        MCAL["MCAL ADC PWM DIO CAN FD LIN Wdg"]
    end

    APP --> ARA
    ARA --> RTE
    SW_EPS --> RTE
    SW_ESC --> RTE
    SW_SBW --> RTE
    SW_MON --> RTE
    SW_EPB --> RTE
    SW_AIR --> RTE
    SW_DIAG --> RTE
    RTE --> COM
    RTE --> DEM
    COM --> MCAL
    DEM --> MCAL
```

## State Flow and State Machine

Chassis degraded-mode state machine covering normal, degraded, safe, service, and initialization states (`SYS1-CHAS-002`, `SWE3-CHAS-001`, `SF-CHAS-003`):

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> NORMAL: Calibration OK and E2E OK
    INIT --> SAFE_STATE: Calibration invalid or startup self-test failed
    NORMAL --> DEGRADED_ASSIST: Single sensor plausibility fault
    DEGRADED_ASSIST --> NORMAL: Fault cleared and debounce passed
    NORMAL --> DEGRADED_REDUNDANT: SbW channel A fault and channel B healthy
    DEGRADED_REDUNDANT --> NORMAL: Fault cleared and channel sync OK
    DEGRADED_REDUNDANT --> SAFE_STATE: Second channel fault
    DEGRADED_ASSIST --> SAFE_STATE: FTTI timeout or WdgM fault
    NORMAL --> SAFE_STATE: Dual-channel implausibility or E2E_NOTOK or WdgM fault
    SAFE_STATE --> SERVICE: Authenticated UDS diagnostic session
    SERVICE --> INIT: Reprogram rollback and reboot
    SAFE_STATE --> NORMAL: All faults cleared and self-test OK
    SAFE_STATE --> [*]: Ignition off
```

## Module Design and Code-Level Design

**SWE.3 module contract (`SWE3-CHAS-001`, `SF-CHAS-005`):**
- Runnable: `ChasMotionGuard_Run`, 10 ms `(illustrative)` periodic in ASIL D OS application, WCET <= 5 ms `(illustrative)`, RAM <= 64 kB and ROM <= 512 kB `(illustrative)`.
- Ports: `Rte_Read_WheelSpd_kph` (4 channels), `Rte_Read_CanPdu` (8 bytes CAN FD `(illustrative)`), `Rte_Read_ChannelBPlausible`, `Rte_Write_ActuatorEnable`, `Dem_SetEventStatus`, `Rte_Write_TellTaleReq`.
- Internal data structures: static `ChasGuardStateType` holding `u16_WheelSpd_kph[4]`, `u8_Enable`, `u8_EnableInv`, `u8_FaultDebounce`, `b_SafeState`; static const `ChasPlausibilityTable`; retained static `E2E_P01CheckStateType` initialized by `E2E_P01Init`.
- Error handling and return codes: `CHAS_RET_OK`, `CHAS_RET_SAFE`, `CHAS_RET_INV`, `CHAS_RET_DEBOUNCE`; E2E `E2E_OK`, `E2E_NOTOK`, `E2E_NO_NEW_DATA`; on any error force complementary-invalid enable pair and report `CHAS_EV_WSS_PLAUS` to Dem.
- Dual-inverted enable: actuation permitted only when `u8_Enable == 0xA5U` and `u8_EnableInv == 0x5AU`; both bytes are written identically to `0x5AU` on fault so no single-bit stuck-at condition can sustain actuation `(illustrative pattern)`.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; `SWE4-CHAS-001`, `SF-CHAS-006`):**

```c
/* Static allocation only; no dynamic memory; E2E check before actuation. */
#include "E2E_P01.h"
#include "Dem.h"

#define CHAS_ENABLE_VAL      (0xA5U)
#define CHAS_ENABLE_INV_VAL  (0x5AU)
#define CHAS_DEBOUNCE_LIMIT  (3U)
#define CHAS_SPD_MAX_KPH     (300U)
#define CHAS_CAN_PDU_LEN     (8U)
#define CHAS_WHEEL_COUNT     (4U)

typedef struct {
    uint16 u16_WheelSpd_kph[CHAS_WHEEL_COUNT];
    uint8  u8_Enable;
    uint8  u8_EnableInv;
    uint8  u8_FaultDebounce;
    boolean b_SafeState;
} ChasGuardStateType;

static ChasGuardStateType s_Guard = {
    {0U, 0U, 0U, 0U}, CHAS_ENABLE_INV_VAL, CHAS_ENABLE_VAL, 0U, TRUE
};
static E2E_P01CheckStateType s_P01CheckState;
static E2E_P01ConfigType s_P01Config;

boolean Chas_IsDualEnableValid(const ChasGuardStateType *p_State)
{
    boolean b_Valid = FALSE;
    if ((p_State->u8_Enable == CHAS_ENABLE_VAL) &&
        (p_State->u8_EnableInv == CHAS_ENABLE_INV_VAL))
    {
        b_Valid = TRUE;
    }
    return b_Valid;
}

void Chas_ForceSafeState(void)
{
    s_Guard.u8_Enable = CHAS_ENABLE_INV_VAL;
    s_Guard.u8_EnableInv = CHAS_ENABLE_INV_VAL;
    s_Guard.b_SafeState = TRUE;
    (void)Dem_SetEventStatus(CHAS_EV_WSS_PLAUS, DEM_EVENT_STATUS_FAILED);
}

void ChasMotionGuard_Run(const uint8 *p_CanData, uint16 u16_Length,
                         const uint16 *p_WheelSpd_kph, boolean b_ChannelBPlausible)
{
    Std_ReturnType e_E2eRet = E2E_NOTOK;
    uint8 u8_Idx;
    boolean b_InputOk = TRUE;

    if ((p_CanData == NULL_PTR) || (p_WheelSpd_kph == NULL_PTR) ||
        (u16_Length != CHAS_CAN_PDU_LEN))
    {
        b_InputOk = FALSE;
    }
    else
    {
        e_E2eRet = E2E_P01Check(&s_P01Config, &s_P01CheckState,
                                p_CanData, u16_Length);
    }

    if (b_InputOk == TRUE)
    {
        for (u8_Idx = 0U; u8_Idx < CHAS_WHEEL_COUNT; u8_Idx++)
        {
            s_Guard.u16_WheelSpd_kph[u8_Idx] = p_WheelSpd_kph[u8_Idx];
            if (s_Guard.u16_WheelSpd_kph[u8_Idx] > CHAS_SPD_MAX_KPH)
            {
                s_Guard.u8_FaultDebounce++;
            }
        }
        if ((e_E2eRet == E2E_OK) && (b_ChannelBPlausible == TRUE) &&
            (s_Guard.u8_FaultDebounce < CHAS_DEBOUNCE_LIMIT))
        {
            s_Guard.u8_Enable = CHAS_ENABLE_VAL;
            s_Guard.u8_EnableInv = CHAS_ENABLE_INV_VAL;
            s_Guard.b_SafeState = FALSE;
        }
        else
        {
            s_Guard.u8_FaultDebounce++;
        }
    }
    else
    {
        s_Guard.u8_FaultDebounce = CHAS_DEBOUNCE_LIMIT;
    }

    if ((s_Guard.u8_FaultDebounce >= CHAS_DEBOUNCE_LIMIT) ||
        (Chas_IsDualEnableValid(&s_Guard) == FALSE))
    {
        Chas_ForceSafeState();
    }
    else
    {
        (void)Dem_SetEventStatus(CHAS_EV_WSS_PLAUS, DEM_EVENT_STATUS_PASSED);
    }
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Driver and vehicle retain directional and braking control after any single E/E fault; EPS unwanted steering is ASIL D | [Infineon AN1100 - FuSa in a Nutshell EPS](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), accessed 2026-12-25; `StR-CHASSIS-SAFE-001` in [Chassis Domain README](README.md) | Verified / Vendor claim (ASIL D for EPS hazard) |
| UNECE R13 covers M2/M3/N/O braking; R13-H covers M1/N1 braking and ESC (Annex 9 ESC requirements); R79 covers steering up to maximum design speed with Annex 6 for SbW | [UN R13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), [R13-H ESC Annex 9](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf), [UN R79 Rev 5](https://unece.org/sites/default/files/2024-04/R079r5e.pdf), accessed 2026-12-25 | Standard |
| FMVSS No. 126 governs ESC for light vehicles; FMVSS No. 135 governs braking and applies to EPB per NHTSA interpretation 22597 | [49 CFR 571.126](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126), accessed 2026-12-25; [49 CFR 571.135](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.135), accessed 2026-12-26; [NHTSA Interpretation 22597](https://www.nhtsa.gov/interpretations/22597), accessed 2026-12-25 | Standard / Verified |
| EPB holds laden vehicle on 20% gradient by purely mechanical locking and remains applicable after electrical control failure; 13.5-25 kN clamp force and over 100,000 cycles | [UNECE R13-H amendments 2026](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) and [ZF EPB](https://www.zf.com/products/en/cars/products_64237.html), accessed 2026-12-25; `REQ-CHASSIS-BRK-004` | Standard / Vendor claim |
| Bosch publishes ESC comparison at 25 times per second (40 ms); EPS steering FTTI is "in the order of milliseconds" | [Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/), [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), accessed 2026-12-25 | Vendor claim (40 ms ESC comparison) |
| SbW backup path takes over "within milliseconds" on single channel fault | [Nexteer SbW series production](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production), accessed 2026-12-25; `REQ-CHASSIS-STR-003` | Vendor claim |
| AUTOSAR E2E Profile 1 uses 8-bit CRC and 4-bit counter for CAN/CAN FD; E2E Library alone is insufficient for ASIL D without integrator error-detection analysis | [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO RS E2E](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf), accessed 2026-12-25 | Standard |
| Steering FTTI 20-50 ms, SbW switchover 10-50 ms, CAN FD 10 ms cycle and 30-100 ms timeout, WCET <= 5 ms, RAM <= 64 kB, ROM <= 512 kB, quiescent current <= 100 uA | Project engineering budgets in [Chassis Domain README](README.md) section 4.3; no OEM allocation claimed | (illustrative) |
| EPB worked exemplar `CH-CHAS-EPB-001` | [EPB_electric-parking-brake.md](../../05-scenarios/chains/EPB_electric-parking-brake.md), accessed 2026-12-26; EPB canonical anchor `REQ-CHASSIS-BRK-004` in [Chassis Domain README](README.md) | Verified (exemplar); EPB static-hold ASIL B and dynamic unintended-braking ASIL D are `(assumption)` |
| ASPICE 4.1 processes SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; SWE.3/SWE.4 label convention in this repository | [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ISO 26262 roadmap](../../08-standards/iso-26262-roadmap.md) | Standard / Repository convention |

## References
1. [Decomposition Standard - Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (Standard / repository convention).
2. Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26 (Repository convention).
3. [Chassis Domain README](README.md) - accessed 2026-12-26 (Verified canonical `REQ-CHASSIS-*`, `SCN-CHASSIS-*`, `StR-CHASSIS-*` IDs).
4. [EPB worked exemplar CH-CHAS-EPB-001](../../05-scenarios/chains/EPB_electric-parking-brake.md) and [Scenarios README](../../05-scenarios/README.md) - accessed 2026-12-26 (Verified exemplar for `REQ-CHASSIS-BRK-004`).
5. [ISO 26262:2018 Roadmap](../../08-standards/iso-26262-roadmap.md) - accessed 2026-12-26 (Standard overview, ASIL inheritance and FFI).
6. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
7. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
8. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
9. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
10. [UN Regulation No. 13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf) and [R13-H ESC Annex 9](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf) - accessed 2026-12-25 (Standard).
11. [UN Regulation No. 79 Rev 5](https://unece.org/sites/default/files/2024-04/R079r5e.pdf) and [EUR-Lex 2025/3 R79 04 series](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) - accessed 2026-12-25 (Standard).
12. [49 CFR 571.126 FMVSS No. 126](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126) - accessed 2026-12-25 (Standard).
13. [49 CFR 571.135 FMVSS No. 135](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.135) and [NHTSA Interpretation 22597](https://www.nhtsa.gov/interpretations/22597) - accessed 2026-12-26 and 2026-12-25 (Standard / Verified).
14. [UNECE R155 amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf), [VCA R155 R156 ISO 24089](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating) - accessed 2026-12-25 (Standard).
15. [ISO 14229-1 UDS sample](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25 (Standard).
16. [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO RS E2E R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf), [AUTOSAR Functional Safety Measures R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf), [AUTOSAR Layered Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-25 (Standard).
17. [MISRA C:2025 and MISRA Consortium](https://misra.org.uk/) - accessed 2026-12-26 (Standard); CERT C coding standard practice referenced by `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`.
18. [Infineon AN1100 EPS functional safety](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), [Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx), [Nexteer SbW series production](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production), [Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/), [Bosch Brake-by-wire whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf), [ZF EPB](https://www.zf.com/products/en/cars/products_64237.html), [ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html), [Audi Q5 adaptive air suspension](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-q5-adaptive-air-suspensiopn-with-damper-control) - accessed 2026-12-25 (Vendor claim).

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Chassis Domain README](README.md)*
