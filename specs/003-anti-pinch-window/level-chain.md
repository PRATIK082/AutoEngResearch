# Level Chain - Power Window Anti-Pinch and One-Touch Control (Body / Door Module)

**Chain record IDs:** `CH-SPEC-003-001` (Functional / Algorithmic Chain), `CH-SPEC-003-002` (Safety Chain), `CH-SPEC-003-003` (Non-Functional / Interface Chain), `CH-SPEC-003-004` (Hardware and Domain Chain)  
**Status:** Draft (illustrative thresholds, ASIL, FTTI and timing labelled; confirm against OEM HARA and homologation plan)  
**Owner:** Body domain / Door module (`ECU-BODY-DDM`)  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-WIN-001..010`, `REQ-DDM-WIN-001..023`, `REQ-001..015`, `REQ-NF-001..004`, `REQ-IF-001..005`, `REQ-CN-001..004`, `StR-BODY-WIN-001`, `SWC-DDM-WIN`, `SYS-001..011`, `ARCH-001..013`, `MOD-001..017`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987, ISO 24089)

## 1. Feature scope and assumptions

This document links the vehicle-level occupant-protection intent for powered window closing down to module contracts and MISRA C:2025 code-level guards in the door module `ECU-BODY-DDM` / `SWC-DDM-WIN`. Closing modes in scope are local manual up, one-touch auto-up and BCM global close; Hall-sensor speed deceleration and motor-current ripple are the illustrative sensing concept, with a safe state of motor de-energized and auto-up inhibited. ASIL B, FTTI, sensor thresholds, reversal times, LIN cycle times, DTC event names and thermal limits are engineering `(illustrative)` / `(assumption)` values pending the project HARA, OEM electrical specification and homologation test plan; only the 100 N regulatory limit and market-specific reopening options are sourced from FMVSS No. 118 and UNECE R21. Non-goals are sunroof control, BCM-side remote authentication/range and ventilation/partial-open position (`REQ-BODY-WIN-004` is upstream-only for this spec). Note the documented master-timing discrepancy: spec 003 assumes a 10 ms LIN command / 20 ms status schedule with a 5 ms control tick, while the window-control function page and `SWC-DDM-WIN` assume a 20 ms LIN frame cycle and 300 ms / 100 ms command timeouts respectively; the binding requirement remains detection-to-reversal within the illustrative timing budget, and the schedule must be frozen per vehicle variant.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-APW-001 | DOM | Vehicle closing function shall detect an obstruction and stop and reverse before squeezing force on the regulatory test rod reaches 100 N anywhere in the applicable test zone. | Occupant entrapment protection; 100 N is a regulatory compliance limit, not a calibration target. | ASIL B (illustrative) / P1 | `REQ-BODY-WIN-002`, `REQ-CN-002`, `StR-BODY-WIN-001` | Homologation bench rod test with force measurement | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004` |
| DOM-APW-002 | DOM | Keep market regimes separate: FMVSS No. 118 S5.2 requires reopening to start position or at least 125 mm more open (or 200 mm rod option); UNECE R21 paragraph 5.8.3.1.2 requires at least 50 mm more open (or start / 200 mm rod options) over its 200-4 mm test band; both regimes use 100 N. | FMVSS 118 and UNECE R21 differ in test rod stiffness, test band and reopening distance; a single merged calibration is invalid. | ASIL B (illustrative) / P1 | `REQ-BODY-WIN-002`, `REQ-CN-002`, `REQUIREMENT_DECOMPOSITION_STANDARD.md` | Regulatory matrix inspection and market-specific compliance test | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-005` |
| DOM-APW-003 | DOM | Global close from remote or lock activation shall be authenticated and freshness-protected, shall apply anti-pinch to every closing panel, and shall abort on button release, switch press, door open or obstacle. | Unsupervised remote closing is the highest-risk mode; remote range conditions apply per FMVSS 118 S4(g). | ASIL B (illustrative) / P1 | `REQ-BODY-WIN-003`, `StR-BODY-WIN-002`, `REQ-014` | Vehicle range, release-stop and obstacle HIL test; security negative test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003`, `SCN-DDM-WIN-012` |
| DOM-APW-004 | DOM | Driver-controlled child lock shall block rear local window switches without overriding auto-reverse; closing from ventilation or partial-open position shall retain anti-pinch unless remaining opening is below 4 mm. | Child safety and unintended entrapment avoidance in partial-open closing. | ASIL A (illustrative) / QM / P2 | `REQ-BODY-WIN-004`, `REQ-BODY-WIN-005`, `REQ-008` | Vehicle lockout test and closing-from-vent HIL test | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003`, `SCN-DDM-WIN-009` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-APW-001 | SWE.1 / SWE.3 | Arbitrate local stop over local switch over global close over other LIN commands, ignore simultaneous up/down, debounce local switches 10-30 ms (illustrative) and enforce 50 ms (illustrative) direction-reversal dead time. | Deterministic command selection and H-bridge shoot-through avoidance. | ASIL B (illustrative) / P1 | `REQ-001`, `REQ-015`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-022`, `MOD-002` | Unit test and HIL command conflict injection | `SCN-DDM-WIN-001`, `SCN-DDM-WIN-012` |
| ALG-APW-002 | SWE.1 / SWE.3 | Execute manual hold-to-run and one-touch auto-up / auto-down only when `PosValid`, voltage, anti-pinch self-test and non-blocking fault preconditions hold; stop motor within 50 ms (illustrative) of release or end stop. | Auto-up is the hazardous closing mode and requires a verified sensing chain. | ASIL B (illustrative) / P1 | `REQ-001`, `REQ-002`, `REQ-003`, `REQ-DDM-WIN-002`, `REQ-DDM-WIN-004`, `REQ-BODY-WIN-001` | Unit test and HIL timing measurement | `SCN-BODY-WIN-001`, `SCN-DDM-WIN-002`, `SCN-DDM-WIN-003` |
| ALG-APW-003 | SWE.1 / SWE.3 | Detect closing obstruction from median-filtered Hall speed deceleration combined with current-ripple energy exceeding a temperature/voltage-compensated threshold, qualified over consecutive samples with a saturating debounce counter. | Dual-evidence qualification suppresses false reversal from cold seals and supply corners while detecting a real obstacle. | ASIL B (illustrative) / P1 | `REQ-004`, `REQ-DDM-WIN-005`, `MOD-003`, `PP-BODY-003` | SIL replay of motor traces and unit test | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005` |
| ALG-APW-004 | SWE.3 | Gate anti-pinch evaluation to the calibrated pinch zone (illustrative 4-200 mm below closed end stop) with bounded start-up and end-stop blanking (illustrative 100 ms); blanking shall never suppress detection at regulated test-rod locations. | Prevents false reversal at mechanical stops without creating an unprotected zone. | ASIL B (illustrative) / P1 | `REQ-005`, `REQ-DDM-WIN-021`, `MOD-004` | Pinch-zone sweep HIL test with test rods | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005` |
| ALG-APW-005 | SWE.1 / SWE.3 | Track position by qualified Hall pulse counts, learn upper/lower end stops, persist position and calibration with validity flag and CRC-16 in redundant NVM, and disable auto-up when normalization is invalid or corrupted. | Position validity is a precondition for pinch-zone gating and release distance. | ASIL B (illustrative) / P1 | `REQ-006`, `REQ-DDM-WIN-009`, `REQ-DDM-WIN-010`, `REQ-CN-004`, `MOD-005` | Unit test, NVM CRC fault injection, battery-disconnect test | `SCN-DDM-WIN-007`, `SCN-BODY-WIN-005` |
| ALG-APW-006 | SWE.1 / SWE.3 | Estimate motor thermal load with a fixed-point I2t model, derate or inhibit drive above warning/limit thresholds with cool-down hysteresis; qualify stall after 100 ms (illustrative) of no Hall edges with high current and de-energize within 50 ms (illustrative). | Prevents winding damage and fire from repeated reversal or jammed regulator. | QM / P2 (thermal), ASIL B (illustrative) / P1 (stall) | `REQ-007`, `REQ-009`, `REQ-DDM-WIN-011`, `REQ-DDM-WIN-012`, `MOD-006`, `MOD-007` | Thermal chamber test and HIL stall injection | `SCN-DDM-WIN-008`, `SCN-BODY-WIN-005` |
| ALG-APW-007 | SWE.3 | On qualified pinch, command up drive off and reverse drive within 50 ms design target (illustrative; within the 100 ms budget of `REQ-BODY-WIN-002`), open to the market-selected regulatory release distance, and inhibit auto-up until the next explicit command. | Guarantees force and reopening compliance for the selected market regime. | ASIL B (illustrative) / P1 | `REQ-004`, `REQ-DDM-WIN-006`, `REQ-BODY-WIN-002`, `MOD-001` | HIL obstacle reversal and force measurement | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-APW-001 | SYS.2 / SWE.3 | Meet timing budgets (all illustrative): command-to-motion <= 100 ms, release-to-off <= 50 ms, obstacle qualification to reverse drive <= 50 ms design target within 100 ms budget, position update >= 100 Hz, 1 ms anti-pinch runnable with WCET <= 2.0 ms per 5 ms task and RAM <= 4 KB. | Bounded detection-to-reversal latency keeps closing force below the regulatory limit. | ASIL B (illustrative) / P1 | `REQ-NF-001`, `ARCH-003`, `SWC-DDM-WIN`, `REQ-DDM-WIN-005` | Worst-case timing analysis and HIL measurement | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005` |
| NFR-APW-002 | SYS.2 / SWE.1 | FTTI <= 100 ms (illustrative) with safe state motor de-energized and auto-up inhibited; freedom from interference between ASIL B (illustrative) supervision and QM convenience functions through memory partitioning, execution-time monitoring and independent plausibility checks. | Mixed-criticality door-module software must not let QM faults corrupt pinch protection. | ASIL B (illustrative) / P1 | `REQ-NF-002`, `REQ-BODY-WIN-002`, `SYS-010` | FFI analysis, timing protection and fault injection | `SCN-DDM-WIN-006`, `SCN-DDM-WIN-012` |
| NFR-APW-003 | SYS.2 / HWE | Survive -40 C to +85 C operating temperature (illustrative OEM target), thermal shock, vibration, humidity and supply transients per ISO 16750-1 without false reversal, missed reversal or learned-data loss; sleep after 5 s (illustrative) of LIN and switch idle. | Cold seals and electrical noise are known false-reversal triggers. | QM / P2 | `REQ-NF-003`, `REQ-013`, `REQ-CN-001`, `SWC-DDM-WIN` | Environmental and EMC validation, quiescent-current test | `SCN-BODY-WIN-005`, `SCN-DDM-WIN-005` |
| NFR-APW-004 | SWE.3 / SWE.4 | Store DTCs with freeze-frame context in NVM and answer UDS requests within ISO 14229-1 P2Server_max of 50 ms (illustrative default) across reset; no dynamic allocation after initialization. | Workshop diagnosability and deterministic safety-related execution. | QM / ASIL B (illustrative fault path) / P2 | `REQ-NF-004`, `REQ-CN-003`, `REQ-CN-004`, `MOD-017` | Diagnostic conformance test and static analysis | `SCN-BODY-WIN-004`, `SCN-DDM-WIN-006` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-APW-001 | SYS.2 / SWE.2 | Implement LIN 2.2A / ISO 17987 responder to BCM with 10 ms command and 20 ms status frames (spec 003 assumption; window-control page and `SWC-DDM-WIN` assume 20 ms cycle), PID and checksum validation, and command timeout (300 ms in spec 003 / `REQ-BODY-WIN-009`, 100 ms in `SWC-DDM-WIN`; discrepancy to be frozen per variant). | Deterministic command/status contract; documented schedule and timeout discrepancy must be reconciled before detailed design. | QM with ASIL B (illustrative) timeout path / P1 | `REQ-011`, `REQ-IF-001`, `REQ-BODY-WIN-009`, `REQ-DDM-WIN-016`, `SYS-007` | LIN conformance and bus-loss HIL test | `SCN-DDM-WIN-001`, `SCN-DDM-WIN-011` |
| IF-APW-002 | SYS.2 / SWE.2 | BCM coordinates global-close and child-lock over CAN FD per ISO 11898-1/2 and distributes authenticated requests to the door LIN cluster. | Cross-ECU coordination stays in BCM scope while door module executes anti-pinch locally. | QM / ASIL B (illustrative global-close path) / P1 | `REQ-BODY-WIN-003`, `REQ-BODY-WIN-009`, `REQ-014`, `ARCH-007` | Gateway integration test and vehicle test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` |
| IF-APW-003 | SYS.2 / HWE | Interface to two-channel Hall sensor (illustrative quadrature 5 V, edge timestamp resolution <= 10 us, glitch filter) and shunt current sense (illustrative 10-20 kHz ADC sampling); detect open, short and stuck-at conditions by plausibility. | Position and speed metrics depend on valid sensor feedback. | ASIL B (illustrative) / P1 | `REQ-IF-002`, `REQ-DDM-WIN-008`, `ARCH-009`, `SYS-009` | Sensor fault injection and scope measurement | `SCN-DDM-WIN-006` |
| IF-APW-004 | SYS.2 / SWE.2 | Drive motor H-bridge with illustrative 20 kHz PWM, dead time, forward/reverse/brake/coast modes, analog current feedback and driver fault input; HAL rejects out-of-range duty and reports driver faults. | Protects MOSFETs and provides current-ripple signal for pinch detection. | ASIL B (illustrative) / P1 | `REQ-IF-003`, `REQ-DDM-WIN-017`, `MOD-012`, `ARCH-009` | H-bridge bench test and HAL unit test | `SCN-DDM-WIN-008`, `SCN-DDM-WIN-012` |
| IF-APW-005 | SWE.2 / SWE.3 | Expose UDSonLIN ISO 14229-1 / ISO 14229-7 services 0x19, 0x22, 0x14 and security-protected 0x31 normalization and 0x2F actuator test; accept active-low local switches with 10-30 ms (illustrative) debounce. | Standardized workshop diagnostics and reliable local command acquisition. | QM / P2 | `REQ-IF-004`, `REQ-IF-005`, `REQ-BODY-WIN-008`, `MOD-016`, `MOD-013` | Diagnostic tester conformance and switch bounce test | `SCN-BODY-WIN-004`, `SCN-DDM-WIN-007` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-APW-001 | SYS.1 | Safety Goal: prevent occupant entrapment injury during powered window closing in manual up, auto-up and global close by stopping and reversing on obstruction; ASIL B (illustrative) pending project HARA. | Stakeholder anti-pinch protection need; ASIL is an engineering allocation, not a HARA result. | ASIL B (illustrative) / P1 | `REQ-NF-002`, `REQ-BODY-WIN-002`, `StR-BODY-WIN-001` | HARA and safety-goal review | `SCN-BODY-WIN-002` |
| SF-APW-002 | SYS.2 | TSR: qualify a closing obstruction and command stop/reverse before 100 N with FTTI <= 100 ms (illustrative), reaching the market-specific release distance; safe state is motor de-energized and auto-up inhibited. | Translates the safety goal into a testable system mechanism and safe state. | ASIL B (illustrative) / P1 | `REQ-004`, `REQ-CN-002`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-007`, `SYS-002` | Test-rod force test and HIL fault injection | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-005` |
| SF-APW-003 | SYS.2 / SWE.1 | SSR: verify Hall/current plausibility, sensor-window age and sequence counter, E2E CRC/counter on LIN commands and CRC-16 calibration integrity; on any failure stop closing and inhibit auto-up and global close. | Loss of sensing, command or calibration validity must never leave unprotected closing active. | ASIL B (illustrative) / P1 | `REQ-006`, `REQ-010`, `REQ-CN-004`, `REQ-DDM-WIN-008`, `REQ-DDM-WIN-018` | SIL fault injection and safety analysis | `SCN-DDM-WIN-006`, `SCN-BODY-WIN-004` |
| SF-APW-004 | SWE.3 | Module safety mechanism: zone gate plus debounced dual-evidence pinch qualification, independent safety-supervisor heartbeat and timing check, and hardware-priority safe-state override of H-bridge outputs. | Independent supervision prevents a stuck or late software task from defeating reversal. | ASIL B (illustrative) / P1 | `SYS-002`, `SYS-010`, `ARCH-002`, `ARCH-010`, `MOD-003`, `MOD-014`, `REQ-NF-002` | Unit test, timing analysis and fault injection | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006` |
| SF-APW-005 | SWE.4 | Code-level safety guard: dual-inverted motor-enable bytes, bounded loops, explicit enum defaults, E2E check before actuation and Dem_SetEventStatus reporting; any non-OK guard forces motor OFF and safe state. | Defensive implementation pattern per ISO 26262 Part 6 Annex D/E and MISRA C:2025. | ASIL B (illustrative) / P1 | `REQ-CN-003`, `REQ-CN-004`, `MOD-014`, `ARCH-010` | Static analysis and unit branch coverage | `SCN-DDM-WIN-006`, `SCN-DDM-WIN-011` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-APW-001 | HWE.1 | Provide two-channel Hall inputs with input capture and glitch filtering, plus shunt current-sense amplifier and ADC channel; hardware supports detection of open, short and stuck-at sensor states. | Primary speed and current-ripple sensing path for pinch qualification. | ASIL B (illustrative) / P1 | `REQ-IF-002`, `REQ-DDM-WIN-008`, `ARCH-009` | Bench sensor characterization and fault injection | `SCN-DDM-WIN-006` |
| HWE-APW-002 | HWE.2 | Provide H-bridge MOSFET driver with dead-time insertion, overcurrent/short/thermal diagnostic feedback and an independent hardware-disable gate that forces outputs high-Z independently of MCU PWM. | Prevents shoot-through and gives a hardware safe-state path on MCU or software failure. | ASIL B (illustrative) / P1 | `REQ-IF-003`, `REQ-010`, `REQ-DDM-WIN-017`, `SYS-009`, `SYS-010` | H-bridge short and thermal bench test | `SCN-DDM-WIN-008`, `SCN-BODY-WIN-004` |
| HWE-APW-003 | HWE.2 | Provide 12 V nominal supply with reverse-polarity and transient protection, PMIC supply monitor and brownout reset; 9-16 V continuous operating window (illustrative OEM assumption). | Low or unstable supply corrupts Hall and current sensing and reduces motor torque. | ASIL A (illustrative) / P1 | `REQ-012`, `REQ-CN-001`, `REQ-BODY-WIN-010`, `REQ-DDM-WIN-015`, `SYS-008` | Programmable supply sweep and cranking profile test | `SCN-BODY-WIN-005`, `SCN-DDM-WIN-010` |
| HWE-APW-004 | HWE.3 | Provide independent watchdog, clock monitoring, ADC reference plausibility and fail-safe high-Z H-bridge behavior; validate EMC and environmental stress per ISO 16750-1. | Hardware safety mechanisms support freedom from interference and detect silent failures. | ASIL B (illustrative) / P1 | `REQ-NF-002`, `REQ-NF-003`, `REQ-DDM-WIN-020`, `ARCH-010`, `ARCH-013` | Watchdog fault injection and EMC test | `SCN-DDM-WIN-006`, `SCN-BODY-WIN-005` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-APW-001 | SYS.1 | Vehicle shall protect occupants from powered-window closing entrapment across auto-up, manual up and global close with a 100 N regulatory force limit and market-specific reopening distance. | Top-level customer-visible safety behavior. | ASIL B (illustrative) / P1 | `REQ-BODY-WIN-002`, `REQ-CN-002`, `StR-BODY-WIN-001`, `REQ-004` | Vehicle obstacle test and homologation | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004` |
| SYS1-APW-002 | SYS.1 | Vehicle shall provide one-touch up/down, authenticated global close, child lock, thermal protection and partial-open closing coordination while preserving anti-pinch on every powered close. | Convenience functions must not bypass safety monitoring. | ASIL B (illustrative) / QM / P2 | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-005`, `REQ-BODY-WIN-006` | Vehicle functional test | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003`, `SCN-BODY-WIN-005` |
| SYS2-APW-001 | SYS.2 | Allocate sensing, motion control, pinch evaluation, thermal/stall protection, LIN responder and diagnostics to `ECU-BODY-DDM`; allocate global-close command origin and CAN FD coordination to BCM. | Consistent with door-module LIN topology and CAN FD body backbone. | ASIL B (illustrative) / P1 | `REQ-011`, `REQ-BODY-WIN-009`, `SYS-001`, `ARCH-001`, `ARCH-007` | HIL integration and network trace review | `SCN-BODY-WIN-003`, `SCN-DDM-WIN-012` |
| SYS2-APW-002 | SYS.2 | Allocate ASIL B (illustrative) safety supervision and FFI memory/timing partition to `ARCH-010`, keep QM convenience functions in a separate partition, and route the safe-state override to hardware. | Prevents QM faults from interfering with the safety function. | ASIL B (illustrative) / P1 | `REQ-NF-002`, `SYS-010`, `ARCH-010` | Partition, timing and FFI analysis | `SCN-DDM-WIN-006` |
| SYS2-APW-003 | SYS.2 | Define degradation matrix: Hall/current fault -> stop and inhibit auto-up; LIN timeout -> stop LIN-commanded motion while retaining local manual control with anti-pinch; thermal/stall -> derate or inhibit; supply out of range -> park motor off and require re-normalization after brownout. | Fault containment ensures anti-pinch is never silently bypassed. | ASIL B (illustrative) / P1 | `REQ-010`, `REQ-012`, `REQ-DDM-WIN-018`, `SYS-005`, `SYS-008` | HIL fault-injection matrix | `SCN-BODY-WIN-004`, `SCN-DDM-WIN-006`, `SCN-DDM-WIN-011` |
| SYS3-APW-001 | SYS.3 | Decompose `SYS-001..SYS-011` into architecture elements `ARCH-001..ARCH-013` and derived modules `MOD-001..MOD-017`, preserving bidirectional coverage of `REQ-001..015` and `REQ-IF-*`. | ASPICE 4.1 SYS.3 allocation and bidirectional traceability. | QM / P2 | `SYS-001`, `SYS-002`, `SYS-011`, `REQ-001`, `REQ-015`, `ARCH-001` | Coverage inspection and traceability matrix | `SCN-BODY-WIN-001`, `SCN-DDM-WIN-001` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-APW-001 | SWE.1 | Validate command E2E CRC, rolling counter and freshness, arbitrate command sources and check `PosValid`, voltage, child lock and self-test preconditions before motion. | Software-level realization of safe command acceptance. | ASIL B (illustrative) / P1 | `REQ-001`, `REQ-002`, `REQ-015`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-004` | SIL and unit test | `SCN-DDM-WIN-001`, `SCN-DDM-WIN-012` |
| SWE1-APW-002 | SWE.1 | Implement pinch qualification, pinch-zone/blanking gate, position tracking and anti-pinch self-test at init and wake; report `antiPinchAvailability`. | Preserves detection validity across power cycles and wake events. | ASIL B (illustrative) / P1 | `REQ-004`, `REQ-005`, `REQ-006`, `REQ-DDM-WIN-020`, `REQ-DDM-WIN-021` | SIL trace replay and unit test | `SCN-DDM-WIN-003`, `SCN-DDM-WIN-004` |
| SWE1-APW-003 | SWE.1 | Implement debounced fault detection, DTC/freeze-frame reporting, degraded-mode entry, sleep/wake safe stop and security-protected diagnostic routines. | Diagnosability and deterministic fault reaction. | ASIL B (illustrative) / QM / P1 | `REQ-010`, `REQ-013`, `REQ-IF-004`, `REQ-CN-004`, `REQ-DDM-WIN-014` | Unit test and diagnostic test | `SCN-DDM-WIN-006`, `SCN-DDM-WIN-010` |
| SWE2-APW-001 | SWE.2 | Partition Classic AUTOSAR software into `ARCH-001..ARCH-013` with RTE/VFB ports and illustrative 1 ms anti-pinch, 5 ms control, 10 ms command and 20 ms communication tasks. | Static real-time architecture with ASIL/QM separation. | ASIL B (illustrative) / P1 | `REQ-CN-003`, `ARCH-001`, `ARCH-002`, `ARCH-010`, `SWC-DDM-WIN` | Integration test and schedule inspection | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-012` |
| SWE2-APW-002 | SWE.2 | Integrate RTE/VFB E2E protection, Com/LinIf/LinTp, Dem/Dcm, NvM/Fee/Fls, WdgM and MCAL ADC/Pwm/Gpt/Dio; enforce watchdog alive supervision. | BSW and MCAL provide validated transport, diagnostics and hardware access. | ASIL B (illustrative) / P1 | `REQ-IF-001`, `REQ-IF-004`, `REQ-NF-004`, `ARCH-007`, `ARCH-013` | Integration test and watchdog fault injection | `SCN-DDM-WIN-011` |
| SWE3-APW-001 | SWE.3 | Define module contracts for `MOD-001..MOD-017` with runnable entry points, fixed-size 16/32-entry sensor windows, explicit return codes `E_OK`, `E_PRECHECK_FAILED`, `E_SENSOR_WINDOW_STALE`, `E_PROFILE_INVALID`, `E_PINCH_QUALIFIED` and `E_DEGRADED_FAULT`. | Detailed design with bounded resources and explicit error propagation. | ASIL B (illustrative) / P1 | `MOD-001`, `MOD-002`, `MOD-003`, `MOD-014`, `REQ-NF-001` | Unit test and interface inspection | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006` |
| SWE3-APW-002 | SWE.3 | Implement state machine with OFF, STANDBY, READY, ONE_TOUCH_UP, MANUAL_MOVING, ANTIPINCH_REVERSAL, THERMAL_DERATE, DEGRADED and FAULT states and explicit guard conditions. | Single authoritative operational and degraded state behavior. | ASIL B (illustrative) / P1 | `SYS-001`, `MOD-001`, `REQ-007`, `REQ-010`, `REQ-DDM-WIN-012` | State-transition unit test | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-008`, `SCN-DDM-WIN-010` |
| SWE4-APW-001 | SWE.4 | Apply MISRA C:2025 / CERT C patterns: static allocation, fixed-point arithmetic, bounded loops, dual-inverted safety enable storage, CRC-16 NVM verification, Dem event guards and safe-state default on invalid inputs. | Code-level defense against memory corruption, stale data and silent faults. | ASIL B (illustrative) / P1 | `REQ-CN-003`, `REQ-CN-004`, `MOD-003`, `MOD-014`, `MOD-015` | Static analysis and unit test | `SCN-DDM-WIN-006`, `SCN-DDM-WIN-007` |
| SWE4-APW-002 | SWE.4 | Verify safety-related units per ISO 26262-6 ASIL B (illustrative) with branch/decision coverage, static analysis and WCET measurement; no floating point in the 1 ms task. | Produces unit verification evidence for the safety case. | ASIL B (illustrative) / P2 | `REQ-NF-001`, `REQ-NF-002`, `REQ-CN-003`, `MOD-003`, `MOD-014` | Unit coverage, static analysis and timing measurement | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-APW-001 | SYS.2 / SWE.1 | Accept global-close and remote commands only from an authenticated vehicle key/lock source with freshness protection; reject replayed or unauthenticated requests. | Unauthorized remote closing creates entrapment and theft risk; TARA-driven control. | ASIL B (illustrative) / P1 | `REQ-BODY-WIN-003`, `REQ-011`, `REQ-014`, `REQ-DDM-WIN-001`, `SCN-BODY-WIN-003` | Security negative test and HIL replay injection | `SCN-BODY-WIN-003`, `SCN-DDM-WIN-012` |
| SEC-APW-002 | SYS.2 / SWE.2 | Enforce UDS SecurityAccess 0x27 before 0x31 normalization, 0x2F actuator test and calibration writes; return NRC 0x33 on denial and log security events. | Prevents unauthorized calibration or actuator abuse. | QM / P2 | `REQ-IF-004`, `REQ-CN-004`, `REQ-BODY-WIN-008`, `ARCH-012`, `MOD-016` | Diagnostic security test | `SCN-BODY-WIN-004`, `SCN-DDM-WIN-007` |
| SEC-APW-003 | SWE.1 / SWE.4 | Validate LIN protected identifier, checksum, CRC and rolling counter; reject stale command windows; protect keys in secure storage and report security events. | Ensures command integrity and rejects spoofed or stale bus traffic. | ASIL B (illustrative) / P1 | `REQ-011`, `REQ-IF-001`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-016`, `ARCH-007` | Fuzzing, E2E negative test and inspection | `SCN-DDM-WIN-011` |
| SEC-APW-004 | SYS.2 | No unauthenticated diagnostic actuator or calibration path shall exist; where calibration is updated via OTA, align key handling and update integrity with ISO 24089 and UN R156 processes. | Calibration tampering could silently disable or mis-range anti-pinch. | QM / P2 | `REQ-CN-004`, `REQ-BODY-WIN-003`, `REQ-IF-004`, `StR-BODY-WIN-002` | TARA review and secure-update audit | `SCN-DDM-WIN-007` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-003-001 | Functional and algorithmic chain record for window anti-pinch, DOM -> SWE.4 | `REQ-BODY-WIN-001..010`; `REQ-001..015`; `REQ-DDM-WIN-001..023` | Chain trace review |
| SYS.1 | SYS1-APW-001 | Stop and reverse before 100 N during powered closing in manual up, auto-up and global close with market-specific reopening. | `REQ-BODY-WIN-002`, `REQ-004`, `REQ-CN-002` | Homologation rod test and vehicle test |
| SYS.2 | SYS2-APW-001 | Allocate Hall/current sensing, control, H-bridge and diagnostics to `ECU-BODY-DDM`; BCM supplies authenticated global-close and LIN master schedule. | `REQ-BODY-WIN-009`, `REQ-011`, `SYS-001`, `ARCH-007` | HIL integration and network trace |
| SWE.1 | SWE1-APW-002 | Qualify obstruction from Hall speed deceleration plus current ripple, gated by pinch zone, blanking, position validity and voltage compensation. | `REQ-004`, `REQ-005`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-021` | SIL replay and unit test |
| SWE.2 | SWE2-APW-001 | Partition `ARCH-001` motion, `ARCH-002` anti-pinch and `ARCH-010` supervisor across RTE/VFB with timed runnables. | `ARCH-001`, `ARCH-002`, `ARCH-010`, `SWC-DDM-WIN` | Integration test and schedule review |
| SWE.3 | SWE3-APW-001 | `MOD-003` computes debounced decision, `MOD-004` gates zone and blanking, `MOD-001` commands reversal and `MOD-014` enforces safe state. | `MOD-001`, `MOD-003`, `MOD-004`, `MOD-014` | Unit test and state-transition test |
| SWE.4 | SWE4-APW-001 | Static-bound C implementation checks sensor age, CRC and dual-inverted enable before writing H-bridge reverse command and reporting Dem. | `REQ-CN-003`, `MOD-003`, `MOD-014` | Static analysis and unit branch coverage |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-SPEC-003-002 | ISO 26262 safety chain record for window anti-pinch, Safety Goal -> code guard | ASIL B (illustrative) | `REQ-NF-002`; `REQ-BODY-WIN-002`; `REQ-CN-002` | Chain trace review |
| SYS.1 | SF-APW-001 | Safety Goal: prevent entrapment injury during powered closing; safe state motor de-energized and auto-up inhibited. | ASIL B (illustrative) / FTTI <= 100 ms (illustrative) | `REQ-NF-002`, `REQ-BODY-WIN-002`, `StR-BODY-WIN-001` | HARA and safety-goal review |
| SYS.2 | SF-APW-002 | TSR: dual-evidence obstruction detection and reversal before 100 N; hardware-disable gate and independent supervisor path. | ASIL B (illustrative) / FTTI <= 100 ms (illustrative) | `REQ-004`, `REQ-CN-002`, `REQ-DDM-WIN-006`, `SYS-010` | Rod force test and HIL fault injection |
| SWE.1 | SF-APW-003 | SSR: Hall/current plausibility, E2E CRC/counter, sensor-window age and CRC-16 calibration checks with fail-safe reaction. | ASIL B (illustrative) / <= 50 ms design target (illustrative) | `REQ-006`, `REQ-010`, `REQ-CN-004`, `REQ-DDM-WIN-018` | SIL fault injection |
| SWE.3 | SF-APW-004 | Module mechanism: debounced pinch qualification, zone gate, heartbeat/timing monitor and hardware-priority safe-state override. | ASIL B (illustrative) / <= 50 ms design target (illustrative) | `ARCH-002`, `ARCH-010`, `MOD-003`, `MOD-014` | Unit test, timing analysis and fault injection |
| SWE.4 | SF-APW-005 | Code guard: dual-inverted motor enable, bounded loops, explicit enum defaults, E2E check before actuation and Dem_SetEventStatus reporting. | ASIL B (illustrative) | `REQ-CN-003`, `MOD-014`, `ARCH-010` | Static analysis and unit branch coverage |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-003-003 | Non-functional and interface chain record for window anti-pinch, timing -> UDS/Dem | `REQ-NF-001..004`; `REQ-IF-001..005`; `REQ-011` | Chain trace review |
| SYS.1 | NFR-APW-002 | Occupant protection timing budget and freedom from interference between safety and QM functions. | `REQ-NF-002`, `REQ-BODY-WIN-002` | FFI and timing analysis |
| SYS.2 | NFR-APW-001 | Command-to-motion <= 100 ms, release-to-off <= 50 ms, qualification-to-reverse <= 50 ms design target, position update >= 100 Hz (all illustrative). | `REQ-NF-001`, `SWC-DDM-WIN`, `ARCH-003` | Worst-case timing analysis and HIL |
| SWE.1 | IF-APW-001 | LIN 2.2A / ISO 17987 command and status contract with E2E validation and timeout (10 ms vs 20 ms schedule and 100 ms vs 300 ms timeout discrepancies documented). | `REQ-011`, `REQ-IF-001`, `REQ-BODY-WIN-009` | LIN conformance and bus-loss HIL test |
| SWE.3 | NFR-APW-004 | 1 ms/5 ms/10 ms/20 ms runnable budgets, RAM <= 4 KB (illustrative), DTC freeze-frame storage and UDS P2Server_max <= 50 ms (illustrative). | `REQ-NF-001`, `REQ-NF-004`, `MOD-017` | Static budget check and diagnostic test |
| SWE.4 | SEC-APW-003 | CRC/counter/stale-window guards and static allocation in command path; no dynamic memory. | `REQ-011`, `REQ-IF-001`, `REQ-DDM-WIN-016` | Static analysis and E2E negative test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-003-004 | Hardware and domain chain record for window anti-pinch, DOM -> HWE.3 | `REQ-BODY-WIN-002`; `REQ-IF-002..003`; `REQ-CN-001` | Chain trace review |
| DOM | DOM-APW-001 | 100 N regulatory limit and separate FMVSS 118 / UNECE R21 reopening and test-band regimes. | `REQ-BODY-WIN-002`, `REQ-CN-002`, `StR-BODY-WIN-001` | Homologation matrix review |
| SYS.1 | SYS1-APW-001 | Vehicle anti-pinch goal across all powered closing modes. | `REQ-BODY-WIN-002`, `REQ-004` | Vehicle obstacle test |
| SYS.2 | SYS2-APW-003 | Fault degradation matrix including hardware-disable safe state and supply inhibit. | `REQ-010`, `REQ-012`, `REQ-DDM-WIN-018` | HIL fault-injection matrix |
| HWE.1 | HWE-APW-001 | Two-channel Hall capture and shunt current-sense ADC with open/short/stuck plausibility. | `REQ-IF-002`, `REQ-DDM-WIN-008`, `ARCH-009` | Bench sensor characterization |
| HWE.2 | HWE-APW-002 | H-bridge MOSFET driver, 20 kHz PWM (illustrative), dead time and independent hardware-disable gate. | `REQ-IF-003`, `REQ-DDM-WIN-017`, `SYS-009` | H-bridge bench and short test |
| HWE.3 | HWE-APW-004 | Independent watchdog, clock monitor, ADC reference plausibility, EMC per ISO 16750-1 and high-Z fail-safe outputs. | `REQ-NF-002`, `REQ-NF-003`, `ARCH-010`, `ARCH-013` | Watchdog injection and EMC test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-APW-001`, `SYS1-APW-001`, `SYS2-APW-001`, `HWE-APW-001`, `SWE1-APW-002`, `SWE3-APW-001`, `SWE4-APW-001`.

```mermaid
flowchart TD
    V["Vehicle Driver and BCM"] --> DOM["DOM-APW-001 Regulatory and OEM intent"]
    DOM --> S1["SYS1-APW-001 Anti-pinch safety goal"]
    S1 --> S2["SYS2-APW-001 Door module allocation"]
    S2 --> HWE1["HWE-APW-001 Hall and current sense"]
    HWE1 --> ECU["ECU-BODY-DDM Door Module"]
    ECU --> RTE["AUTOSAR Classic RTE and VFB"]
    RTE --> SWC["SWC-DDM-WIN and ARCH-002 AntiPinchSWC"]
    SWC --> MOD["MOD-003 PinchDetector and MOD-001 MotionStateMachine"]
    MOD --> CODE["SWE4-APW-001 MISRA C 2025 guards"]
    CODE --> ACT["H-bridge and Window Motor"]
    ACT --> HWE1
```

## System Architecture Diagram

Traces `SYS2-APW-001`, `SYS2-APW-003`, `HWE-APW-001..004`, `IF-APW-001..004`, `SF-APW-002`; includes window motor, Hall and current sense, door module, LIN and CAN FD, power and safe-state path.

```mermaid
flowchart LR
    BCM["BCM LIN Master and CAN FD Gateway"] -->|"LIN 2.2A command 10 ms assumption"| LIN["LIN Bus ISO 17987"]
    BCM -->|"CAN FD global close and child lock"| CAN["Body CAN FD ISO 11898"]
    LIN --> DDM["ECU-BODY-DDM Door Module"]
    CAN --> BCM
    SW["Local Window Switches"] --> DDM
    HALL["Two-channel Hall Sensor"] -->|"Quadrature edges"| DDM
    CS["Shunt Current Sense and ADC"] -->|"Current and ripple"| DDM
    PWR["12 V Supply PMIC 9-16 V assumption"] --> DDM
    DDM --> HAL["H-bridge Driver and PWM"]
    HAL --> MOT["Window Motor and Regulator"]
    MOT --> HALL
    MOT --> CS
    DDM -->|"20 ms status and DTC assumption"| LIN
    DDM -->|"Safe state motor off auto-up inhibited"| SAFE["Safety Supervisor and Watchdog Path"]
    SAFE -->|"Hardware disable high-Z"| HAL
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-APW-001..007`, `SF-APW-002..004`, `DOM-APW-001..002`; includes E2E and debounce gates, current/torque proxy threshold, pinch qualification and reversal branch. Motor current and Hall deceleration are torque/obstacle proxies calibrated to stay below 100 N.

```mermaid
flowchart TD
    A["Command Input local switch or LIN"] --> B{"E2E CRC counter and freshness valid"}
    B -->|"no"| SAFE["Reject command and keep motor off"]
    B -->|"yes"| C{"Arbitration and child lock"}
    C -->|"blocked"| SAFE
    C -->|"closing request"| D["Debounce 10-30 ms assumption and check arming"]
    D --> E{"PosValid voltage self-test and no blocking fault"}
    E -->|"fail"| DEG["Degraded auto-up inhibited and DTC"]
    E -->|"pass"| F["Drive H-bridge up with start-up blanking"]
    F --> G["Sample Hall speed and motor current threshold proxy"]
    G --> H{"Pinch zone active and blanking expired"}
    H -->|"no"| I{"End stop or command release"}
    H -->|"yes"| J{"Speed drop and current ripple above compensated threshold"}
    J -->|"no"| I
    J -->|"yes"| K["Debounce consecutive qualifying samples"]
    K -->|"not reached"| I
    K -->|"reached"| L["Command up off and reverse within 50 ms design target"]
    L --> M["Reopen to market-specific release distance and report Dem event"]
    I -->|"yes"| N["Stop motor and return READY"]
    I -->|"no"| G
```

## Interaction Sequence Diagram

Traces `IF-APW-001`, `IF-APW-005`, `ALG-APW-003`, `ALG-APW-007`, `SF-APW-003..005`; shows nominal global close, obstacle/fault injection, reversal and diagnostics.

```mermaid
sequenceDiagram
    participant DRV as Driver and Obstacle
    participant BCM as BCM LIN Master
    participant DDM as ECU-BODY-DDM
    participant RTE as AUTOSAR RTE
    participant SWC as SWC-DDM-WIN
    participant DEM as Dem and Dcm
    participant TST as HIL Tester
    BCM->>DDM: LIN GlobalClose with CRC and counter
    DDM->>RTE: Receive command frame
    RTE->>SWC: Rte_Read WinCmd after E2E check
    SWC->>SWC: Check arbitration child lock PosValid and voltage
    SWC->>RTE: Rte_Write MotorDrive FORWARD
    RTE->>DDM: PWM and H-bridge enable
    DRV->>DDM: Inject test rod obstacle in pinch zone
    DDM->>SWC: Hall speed drop and current ripple window
    SWC->>SWC: Debounce against compensated current threshold
    SWC->>RTE: Rte_Write MotorDrive REVERSE
    RTE->>DDM: Reverse drive to release distance
    SWC->>DEM: Dem_SetEventStatus pinch event snapshot
    TST->>DDM: Inject Hall loss or supply drop fault
    DDM->>SWC: Stale sensor window and voltage fault flags
    SWC->>RTE: Rte_Write MotorDrive OFF safe state
    SWC->>DEM: Dem_SetEventStatus Hall or supply DTC
    DEM-->>BCM: Fault status in LIN status frame
```

## SWC and Software Architecture Diagram

Traces `SWE2-APW-001..002`, `SWE3-APW-001`, `SF-APW-004`, `ARCH-001..013`; Classic AUTOSAR layers, RTE/VFB, partitioned SWCs and runnables.

```mermaid
flowchart TD
    subgraph APP["Application Layer ASIL B and QM Partitioned"]
        WIN["ARCH-001 WindowMotionSWC MOD-001 MOD-002"]
        APW["ARCH-002 AntiPinchSWC MOD-003 MOD-004"]
        POS["ARCH-003 PositionManagerSWC MOD-005"]
        MPR["ARCH-004 MotorProtectionSWC MOD-006 MOD-007"]
        FDM["ARCH-005 FaultDiagnosticsSWC MOD-008"]
        SUP["ARCH-010 SafetySupervisorSWC MOD-014"]
        NVMC["ARCH-011 NvmCalibrationSWC MOD-015"]
        DIAG["ARCH-012 DiagServiceSWC MOD-016"]
    end
    subgraph RTEVFB["AUTOSAR Classic RTE and VFB"]
        RTE["Rte_Read and Rte_Write ports with E2E checks"]
    end
    subgraph BSW["Basic Software BSW and MCAL"]
        COM["Com LinIf LinTp"]
        DEM["Dem and Dcm"]
        WDG["WdgM and Watchdog"]
        NVM["NvM Fee Fls"]
        IO["Adc Pwm Gpt Dio MCAL"]
    end
    WIN --> RTE
    APW --> RTE
    POS --> RTE
    MPR --> RTE
    FDM --> RTE
    NVMC --> RTE
    DIAG --> RTE
    SUP --> WDG
    SUP --> IO
    RTE --> COM
    RTE --> DEM
    RTE --> NVM
    RTE --> IO
```

## State Flow and State Machine

Traces `SWE3-APW-002`, `ALG-APW-002`, `ALG-APW-006`, `ALG-APW-007`, `SYS2-APW-003`; includes one-touch, anti-pinch reversal, thermal-protection, degraded and safe states. Guard labels use plain ASCII words per Mermaid rules.

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY : supply_ok_and_reset_released
    STANDBY --> READY : wake_and_self_test_pass
    READY --> ONE_TOUCH_UP : auto_up_and_preconditions_ok
    READY --> MANUAL_MOVING : manual_or_auto_down
    ONE_TOUCH_UP --> ANTIPINCH_REVERSAL : pinch_qualified
    ONE_TOUCH_UP --> READY : end_stop_or_release
    ONE_TOUCH_UP --> THERMAL_DERATE : i2t_warning
    ANTIPINCH_REVERSAL --> READY : reopening_distance_reached
    MANUAL_MOVING --> READY : end_stop_or_release
    MANUAL_MOVING --> THERMAL_DERATE : i2t_warning
    THERMAL_DERATE --> READY : cool_down_with_hysteresis
    THERMAL_DERATE --> DEGRADED : i2t_limit_reached
    READY --> DEGRADED : pos_invalid_or_lin_timeout_or_hall_fault
    ONE_TOUCH_UP --> DEGRADED : pinch_unavailable_or_voltage_invalid
    DEGRADED --> READY : fault_cleared_and_conditions_restored
    ONE_TOUCH_UP --> FAULT : hbridge_short_or_stall
    MANUAL_MOVING --> FAULT : hbridge_short_or_stall
    DEGRADED --> FAULT : critical_fault_confirmed
    FAULT --> STANDBY : service_clear_or_power_cycle
    READY --> STANDBY : idle_timeout_5s_assumption
    STANDBY --> OFF : supply_removed
```

## Module Design and Code-Level Design

**SWE.3 module contract** (`SWE3-APW-001`, `SWE3-APW-002`, `SF-APW-004`, `NFR-APW-001`, `NFR-APW-004`; all numeric budgets *(illustrative)*):

| Field | Contract |
|---|---|
| Runnable and task | `ApwControlRunnable()` in 5 ms OS task *(illustrative; spec 003 also references a 10 ms supervision cycle and `SWC-DDM-WIN` a 1 ms anti-pinch / 10 ms command / 20 ms comm schedule - freeze per variant)*; `ApwE2ECheck()` runs before motion logic; `WdgM_CheckpointReached()` at task end |
| Input ports | `Rte_Read_DDM_WinCmd()` with CRC and rolling counter, `Rte_Read_HallPeriodUs()`, `Rte_Read_MotorCurrentMa()`, `Rte_Read_SupplyMv()`, `Rte_Read_PosValid()`, `Rte_Read_CalProfile()` with CRC-16 |
| Output ports | `Rte_Write_MotorDriveCmd()` (`OFF`, `FORWARD`, `REVERSE`, `BRAKE`), `Rte_Write_ClampEnable()` dual-inverted bytes, `Dem_SetEventStatus(EVENT_APW_PINCH / EVENT_APW_HALL_FAULT / EVENT_APW_SUPPLY_FAULT)` *(event names illustrative)* |
| Internal data | `e_ApwState`, `u8_SwitchDebounceCnt`, `u8_QualifyCnt`, `u8_Enable`, `u8_EnableInv`, `u16_CurrentThresholdMa`, `u16_ReversalDistanceMm`, `u16_CmdSeq`, `u16_PosCount`, `u32_I2tAccum`, `u16_HallWindow[16]` fixed size |
| Lookup tables | `t_ApwCurrentThresholdMa[]` and `t_ApwCompFactorX100[]` in `CONST` flash; no writable calibration in RAM |
| Error handling and return codes | `E2E_P01_STATUS_OK` / `E2E_P01_STATUS_INVALID`; `APW_RET_OK`, `APW_RET_PRECHECK_FAILED`, `APW_RET_SENSOR_STALE`, `APW_RET_PROFILE_INVALID`, `APW_RET_PINCH_QUALIFIED`, `APW_RET_DEGRADED_FAULT`; any non-OK guard forces `APW_STATE_SAFE`, H-bridge high-Z and Dem event |
| Budgets | WCET <= 2.0 ms per 5 ms task, RAM <= 4 KB, static allocation only, ASIL B *(illustrative)* |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C - illustrative thresholds, event names and enable pattern):

```c
/* Static allocation only; no malloc/free; CONST flash calibration tables */
#include <stdint.h>

#define APW_DEBOUNCE_LIMIT_U8      (3U)
#define APW_QUALIFY_LIMIT_U8       (3U)
#define APW_CURRENT_LIMIT_MA_U16   (4500U) /* illustrative design margin below 100 N */
#define APW_ENABLE_OK_U8           (0xAAU)
#define APW_ENABLE_INV_U8          (0x55U)
#define APW_WINDOW_LEN_U8          (16U)

typedef enum {
    APW_STATE_SAFE = 0,
    APW_STATE_READY,
    APW_STATE_UP,
    APW_STATE_REVERSING
} ApwStateType;

typedef enum {
    APW_DRIVE_OFF = 0,
    APW_DRIVE_FORWARD,
    APW_DRIVE_REVERSE
} ApwDriveType;

/* File-scope static state, explicitly initialised to safe state */
static ApwStateType e_ApwState = APW_STATE_SAFE;
static uint8 u8_Enable = 0U;
static uint8 u8_EnableInv = 0xFFU;
static uint8 u8_DebounceCnt = 0U;
static uint8 u8_QualifyCnt = 0U;
static uint16 u16_CurrentWindow[APW_WINDOW_LEN_U8] = { 0U };
static const uint16 t_ApwCurrentThresholdMa[1U] = { APW_CURRENT_LIMIT_MA_U16 };

static uint8 Apw_CheckEnable(const uint8 u8_En, const uint8 u8_EnInv)
{
    uint8 u8_Result = 0U;
    if ((u8_En == APW_ENABLE_OK_U8) && (u8_EnInv == APW_ENABLE_INV_U8))
    {
        u8_Result = 1U;
    }
    return u8_Result;
}

void Apw_ControlRunnable(const uint8 u8_E2EStatus,
                         const uint8 u8_SwitchRaw,
                         const uint8 u8_PosValid,
                         const uint16 u16_CurrentMa,
                         const uint16 u16_SpeedDropPct,
                         const uint16 u16_SupplyMv)
{
    uint8 u8_Idx = 0U;
    uint16 u16_ThresholdMa = t_ApwCurrentThresholdMa[0U];
    ApwDriveType e_DriveCmd = APW_DRIVE_OFF;

    /* SF-APW-005: gate motion on E2E, position validity and supply window (illustrative) */
    if ((u8_E2EStatus != 0U) || (u8_PosValid == 0U) ||
        (u16_SupplyMv < 9000U) || (u16_SupplyMv > 16000U))
    {
        e_ApwState = APW_STATE_SAFE;
        (void)Dem_SetEventStatus(EVENT_APW_SUPPLY_FAULT, DEM_EVENT_STATUS_FAILED);
    }
    else if (e_ApwState == APW_STATE_REVERSING)
    {
        e_DriveCmd = APW_DRIVE_REVERSE;
    }
    else
    {
        /* ALG-APW-001: bounded switch debounce */
        if (u8_SwitchRaw != 0U)
        {
            if (u8_DebounceCnt < APW_DEBOUNCE_LIMIT_U8)
            {
                u8_DebounceCnt++;
            }
        }
        else
        {
            u8_DebounceCnt = 0U;
        }

        /* ALG-APW-003: dual-evidence pinch threshold with consecutive-sample debounce */
        if ((u16_SpeedDropPct > 0U) && (u16_CurrentMa > u16_ThresholdMa))
        {
            if (u8_QualifyCnt < APW_QUALIFY_LIMIT_U8)
            {
                u8_QualifyCnt++;
            }
        }
        else
        {
            u8_QualifyCnt = 0U;
        }

        if ((u8_DebounceCnt >= APW_DEBOUNCE_LIMIT_U8) &&
            (u8_QualifyCnt >= APW_QUALIFY_LIMIT_U8))
        {
            e_ApwState = APW_STATE_REVERSING;
            u8_Enable = APW_ENABLE_OK_U8;
            u8_EnableInv = APW_ENABLE_INV_U8;
            e_DriveCmd = APW_DRIVE_REVERSE;
            (void)Dem_SetEventStatus(EVENT_APW_PINCH, DEM_EVENT_STATUS_PASSED);
        }
        else if (u8_DebounceCnt >= APW_DEBOUNCE_LIMIT_U8)
        {
            e_ApwState = APW_STATE_UP;
            u8_Enable = APW_ENABLE_OK_U8;
            u8_EnableInv = APW_ENABLE_INV_U8;
            e_DriveCmd = APW_DRIVE_FORWARD;
        }
        else
        {
            e_ApwState = APW_STATE_SAFE;
            e_DriveCmd = APW_DRIVE_OFF;
        }
    }

    /* SF-APW-005: dual-inverted enable guard before actuation */
    if ((e_DriveCmd != APW_DRIVE_OFF) && (Apw_CheckEnable(u8_Enable, u8_EnableInv) == 0U))
    {
        e_ApwState = APW_STATE_SAFE;
        e_DriveCmd = APW_DRIVE_OFF;
        (void)Dem_SetEventStatus(EVENT_APW_HALL_FAULT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        /* Fixed-size 16-sample current window; bounded loop keeps WCET bounded */
        for (u8_Idx = 0U; u8_Idx < (APW_WINDOW_LEN_U8 - 1U); u8_Idx++)
        {
            u16_CurrentWindow[u8_Idx] = u16_CurrentWindow[u8_Idx + 1U];
        }
        u16_CurrentWindow[APW_WINDOW_LEN_U8 - 1U] = u16_CurrentMa;
        (void)Rte_Write_MotorDriveCmd(e_DriveCmd);
    }
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| FMVSS No. 118 S5.1 / S5.2: 100 N closing force limit on test rod; reopening to start position or at least 125 mm more open, or 200 mm rod option; test rod stiffness 65 N/mm for rods 25 mm or smaller | [49 CFR 571.118 / FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) (SRC-018, accessed 2026-12-25); `docs/reality-check/SOURCES.md` | Verified / Normative (US) |
| UNECE R21 paragraph 5.8: 100 N limit, 200-4 mm test band, 10 +/- 0.5 N/mm rod stiffness, reopening 50 mm or start / 200 mm rod options | [UN Regulation No. 21 Rev.2 Amend.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) (SRC-020, accessed 2026-12-25); `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.1 | Verified (Rev.2 Amend.2 text; confirm current consolidated edition with approval authority) |
| FMVSS 118 vs UNECE R21 reversal and test-band difference (both 100 N, different rods, band and reopening distance) | `docs/reality-check/REALITY_CHECK_REPORT.md` sections 2 and 4.1; SRC-018, SRC-020 (accessed 2026-12-25) | Verified; market regimes kept separate in `DOM-APW-002` and `ALG-APW-007` |
| 100 N is a compliance limit under specified rods/bands, not a calibration target; design margin for seal stiffness, temperature, voltage, ageing and tolerance remains required | `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.1 (accessed 2026-12-25) | Verified (analysis); 4500 mA current threshold in C snippet is (illustrative) |
| Documented master timing discrepancy: spec 003 uses 10 ms master command / 20 ms status and 5 ms control tick, while `window-control.md` and `SWC-DDM-WIN.md` use 20 ms LIN cycle and 300 ms / 100 ms timeouts | `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.3; `specs/003-anti-pinch-window/v-model/requirements.md` REQ-IF-001; `book/02-domains/body/03-functions/window-control.md`; `ecus/door-module/swcs/SWC-DDM-WIN.md` section 8 (accessed 2026-12-26) | Documented discrepancy / (assumption); freeze schedule and timeout per vehicle variant; binding detection-to-reversal budget remains <= 100 ms (illustrative) with 50 ms design target (illustrative) |
| Hall position sensing and motor-current/ripple anti-pinch concept | [TI SLYA089 Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) (SRC-003, accessed 2026-12-25); Microchip doc7559 cited in `spec.md` was HTTP 403 at reality-check time | Vendor claim / (illustrative concept); exact sensor and thresholds are OEM/Tier-1 decisions |
| ASIL B anti-pinch allocation is illustrative pending project HARA; repository is not a safety case | `docs/reality-check/REALITY_CHECK_REPORT.md` sections 4.1 and 7; [ISO 26262:2018](https://www.iso.org/standard/68383.html) (accessed 2026-12-25) | (assumption) / Standard |
| LIN 2.2A / ISO 17987, CAN FD / ISO 11898, UDS / ISO 14229, AUTOSAR Classic, MISRA C:2025, ASPICE 4.1 | `docs/reality-check/SOURCES.md` (accessed 2026-12-25); `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` | Standard |

## References
1. [49 CFR 571.118 / FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) - accessed 2026-12-25 - Standard / Verified (S5.1 100 N, S5.2 reopening, S8.1 test rods).
2. [UN Regulation No. 21 Rev.2 Amendment 2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) - accessed 2026-12-25 - Standard / Verified (paragraph 5.8 power-window auto-reversal; confirm current consolidated text with authority).
3. [UNECE 1958 Agreement addenda, Regulations 21-40](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-21-40) - accessed 2026-12-25 - Standard / Verified via archive capture.
4. [ISO 26262:2018 functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25 - Standard (HARA, ASIL, TSR/SSR, FFI).
5. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 - Standard (functional insufficiencies and false/missed reversal relevance).
6. [ISO/SAE 21434:2021 road vehicle cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 - Standard (TARA and command authentication).
7. [ISO 14229-1 and ISO 14229-7 UDS / UDSonLIN](https://www.iso.org/standard/87962.html) - accessed 2026-12-25 - Standard.
8. [ISO 11898-1:2015 CAN data link layer](https://www.iso.org/standard/63648.html) - accessed 2026-12-25 - Standard.
9. [LIN Consortium / ISO 17987 standards](https://lin-cia.org/standards) - accessed 2026-12-25 - Standard (LIN 2.2A protocol and conformance).
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) - accessed 2026-12-25 - Standard (RTE/VFB, SWC, Dem/Dcm/NvM/WdgM).
11. [MISRA C](https://misra.org.uk/misra-c/) - accessed 2026-12-25 - Standard (MISRA C:2025 coding guidelines).
12. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 - Standard (SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4).
13. [ISO 24089:2023 software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 - Standard (OTA/calibration update process alignment).
14. [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) - accessed 2026-12-25 - Vendor claim (Hall sensing in window motors).
15. [VCA - Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 - Reference (UN R155/R156 management-system scope).
16. Local canonical sources (accessed 2026-12-26): `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `docs/reality-check/SOURCES.md`, `docs/reality-check/REALITY_CHECK_REPORT.md`, `templates/level-chain-template.md`, `book/02-domains/body/03-functions/window-control.md`, `ecus/door-module/swcs/SWC-DDM-WIN.md`, `specs/003-anti-pinch-window/spec.md`, `specs/003-anti-pinch-window/v-model/{requirements,system-design,architecture-design,module-design}.md`, `book/05-scenarios/chains/EPB_electric-parking-brake.md`.

---
*See also: `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` | `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`*
