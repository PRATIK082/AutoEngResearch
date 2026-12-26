# Level Chain - Powertrain Domain (DOM -> SWE.4)

**Status:** Draft research baseline (2026-12-26). All un-sourced ASIL, torque, timing and threshold values are marked `(illustrative)` or `(assumption)` and require confirmation against the project HARA, supplier specifications and OEM requirement baselines.  
**Owner:** Powertrain domain architecture (VCU, ECM, TCU, MCU/inverter, BMS, thermal ECU)  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-VCU-TORQUE-001..018`, `REQ-VCU-ENERGY-001..018`, `REQ-VCU-GEAR-001..016`, `REQ-VCU-THERMAL-001..018`, `SWC-VCU-TORQUE`, `SWC-VCU-ENERGY`, `SWC-VCU-GEAR`, `SWC-VCU-THERMAL`, `REQ-BODY-SYS-*`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 14229-1:2026; ISO 11898-1:2024 / ISO 11898-2:2026; ISO 17987; ISO 24089:2023; MISRA C:2025; CERT C)

## 1. Feature scope and assumptions

This level chain expresses the powertrain domain intent -- torque coordination and delivery across engine, transmission, e-motor, inverter, battery and thermal subsystems -- as an unbroken bidirectional chain from DOM to SWE.4. It covers ICE, HEV/PHEV and BEV variants on one canvas; a real vehicle implements a subset. The supervisory allocation follows `ECU-PTW-VCU` and its four AUTOSAR Classic SWCs (`SWC-VCU-TORQUE`, `SWC-VCU-ENERGY`, `SWC-VCU-GEAR`, `SWC-VCU-THERMAL`) as documented in `ecus/vehicle-control-unit/README.md` and `ecus/vehicle-control-unit/requirements-trace.md`, with peer ECUs ECM, TCU, MCU/inverter, BMS, OBC/SECC and thermal controller.

**Identifier provenance.** `book/02-domains/powertrain/README.md` section 7 proposes the `PWT` prefix (`ECU-PWT-*`, `REQ-PWT-*`, `SCN-PWT-*`, `SWC-PWT-*`) as an **assumption** pending an owner allocation decision; no requirement record is defined on that page. This document therefore uses the additive chain IDs below (`CH-PWT-NNN` document records and level-tagged `DOM-PWT`, `SYS1-PWT`, `SYS2-PWT`, `HWE-PWT`, `SWE1-PWT`, `SWE2-PWT`, `SWE3-PWT`, `SWE4-PWT`, `NFR-PWT`, `IF-PWT`, `SF-PWT`, `SEC-PWT`, `ALG-PWT`) and traces every requirement row to existing canonical IDs in `ecus/vehicle-control-unit/` and `book/02-domains/body/` rather than inventing new approved requirements.

**Safety and threshold assumptions.** ASIL is a property of the item HARA, not of the domain. Planning baseline: torque and HV safety functions ASIL C/D `(illustrative)`; E-Gas v6.0 reference analysis rates unintended acceleration ASIL B for its single-combustion-engine reference item (cited in `book/02-domains/powertrain/README.md`), while vendor material claims VCU support up to ASIL D and inverter software mixed ASIL A-D (vendor claims). Torque-path FTTI <= 100 ms and detection-to-reaction <= 50 ms, torque command cycle 10 ms, BMS limit cycle 20 ms, thermal cycle 100 ms-1 s, torque magnitude 450 Nm and pedal plausibility window 12 percent are all `(illustrative)`. Non-goals: friction brake actuation, steering/suspension, ADAS perception and planning, cabin comfort HVAC ownership, passive restraints and off-board EVSE internals.

| Chain document record | Group / chain covered |
|---|---|
| `CH-PWT-001` | Domain Requirements (DOM) |
| `CH-PWT-002` | Functional and Algorithmic Requirements (FR / ALG) |
| `CH-PWT-003` | Non-Functional Requirements (NFR) |
| `CH-PWT-004` | Interface Requirements (IF) |
| `CH-PWT-005` | Safety Requirements (ISO 26262) |
| `CH-PWT-006` | Hardware Requirements (HWE) |
| `CH-PWT-007` | System-Level Requirements (SYS.1 / SYS.2 / SYS.3) |
| `CH-PWT-008` | Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4) |
| `CH-PWT-009` | Security Requirements (ISO/SAE 21434) |

## 2. Requirement groups

> Every group uses columns `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`. Canonical traces point to defined records in `ecus/vehicle-control-unit/requirements-trace.md`, `ecus/vehicle-control-unit/README.md`, `book/02-domains/powertrain/README.md` and `book/02-domains/body/`. Proposed `REQ-PWT-*` IDs appear only as domain category cross-references as defined in `book/02-domains/powertrain/README.md` section 6.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-PWT-001 | DOM | Powertrain domain owns driver demand interpretation, torque arbitration and distribution to road wheels, energy storage, HV distribution, charging, thermal control and ICE/hybrid OBD; friction braking, steering, ADAS planning and body comfort remain outside ownership | Matches AUTOSAR Powertrain Coordinator boundary and powertrain README section 1 | QM / High | `REQ-VCU-TORQUE-001`; `REQ-PWT-TRQ-001` (proposed category); `REQ-BODY-SYS-001` | Inspection / interface review | `SCN-PWT-TRQ-001` |
| DOM-PWT-002 | DOM | Operating states Off, Standby, Ready, Drive, Charging, Sleep and Service are defined; traction torque is inhibited while charging or in service (assumption typical EV design) | Prevents unintended propulsion during charging and maintenance | QM / High | `REQ-VCU-ENERGY-004`; `REQ-BODY-SYS-001` | Inspection / HIL state test | `SCN-PWT-PWR-001`; `SCN-PWT-CHG-001` |
| DOM-PWT-003 | DOM | Proposed `PWT` prefix is used for powertrain requirement, scenario, ECU and SWC blocks per `book/02-domains/powertrain/README.md` section 7; final numeric block allocation is an open owner decision (assumption) | Preserves single-source-of-truth and avoids renumbering existing IDs | QM / Medium | `REQ-PWT-TRQ-001` (proposed category); `REQ-PWT-SAF-001` (proposed category) | Inspection | N/A - governance record |
| DOM-PWT-004 | DOM | Cross-domain contracts are maintained with chassis/ESC for reduction-only interventions and wheel speeds, ADAS for longitudinal requests, body for power mode, crash and telltales, and body climate for compressor/PTC capacity arbitration | Torque and thermal capacity cross domain boundaries | ASIL C (illustrative) / High | `REQ-BODY-SYS-001`; `REQ-BODY-SYS-028`; `REQ-VCU-TORQUE-002`; `REQ-VCU-THERMAL-008` | Interface inspection / HIL | `SCN-PWT-TRQ-002`; `SCN-BODY-CLI-001` |
| DOM-PWT-005 | DOM | Regulatory scope covers ISO 26262:2018 functional safety, ISO 21448:2022 SOTIF for pedal misapplication, ISO/SAE 21434:2021 and UNECE R155/R156 for security and updates, ISO 24089:2023 update engineering, ISO 6469-3:2021 HV electrical safety, GB 38031-2025 thermal-event alarm in China and OBD for ICE/hybrid | Statutory and safety obligations define domain constraints | QM / High | `REQ-VCU-THERMAL-014`; `REQ-VCU-TORQUE-016`; `REQ-BODY-SYS-030` | Compliance review / certification evidence | `SCN-PWT-BMS-002`; `SCN-PWT-DIAG-001` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-PWT-001 | SWE.1 / SWE.3 | Interpret dual-channel accelerator pedal, brake status and drive mode into driver torque demand; reject channel disagreement above 12 percent for 3 consecutive cycles and give brake override priority (illustrative) | Plausibility and brake override mitigate unintended acceleration and pedal misuse | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-001`; `REQ-VCU-TORQUE-013` | SIL / HIL fault injection | `SCN-PWT-PED-001` |
| ALG-PWT-002 | SYS.2 / SWE.3 | Arbitrate driver, ADAS and ESC requests with priority ESC reduction > brake override > driver > ADAS cruise, then clamp to the minimum of BMS discharge power, inverter current, thermal derating and gear capability envelopes | Single arbitrator prevents conflicting torque requests exceeding capability | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-002`; `REQ-VCU-TORQUE-006`; `REQ-VCU-ENERGY-002` | SIL / HIL limit matrix | `SCN-PWT-TRQ-002`; `SCN-PWT-BMS-001` |
| ALG-PWT-003 | SWE.1 / SWE.3 | Split requested wheel torque between combustion engine and e-motor (hybrid) or drive and regeneration (BEV); apply rate limiting and e-motor torque fill during engine start-stop and shifts so wheel torque stays within +/- 5 percent of target (illustrative) | Maintains driveability and avoids driveline shock during mode transitions | ASIL C (illustrative) / High | `REQ-VCU-TORQUE-004`; `REQ-VCU-ENERGY-009`; `REQ-VCU-GEAR-004` | SIL / HIL / vehicle test | `SCN-PWT-TRQ-001`; `SCN-PWT-HYB-001` |
| ALG-PWT-004 | SWE.1 / SWE.3 | Compute charge, discharge and regeneration power limits from BMS SOC, cell voltage, cell temperature and SOP; apply hysteresis of 5 degC and 5 percent SOC on recovery (illustrative) | Protects cells from overcharge, over-discharge and overtemperature | ASIL C (illustrative) / High | `REQ-VCU-ENERGY-001`; `REQ-VCU-ENERGY-003`; `REQ-VCU-ENERGY-005` | SIL / HIL limit matrix | `SCN-PWT-BMS-001` |
| ALG-PWT-005 | SWE.1 / SWE.3 | Coordinate coolant pumps, multi-way valves, fan, chiller and compressor/PTC requests with body HVAC; issue staged battery/inverter derating on overtemperature and evaluate cell thermal-event alarm criteria | Thermal capacity is shared between powertrain and cabin; overheating leads to derating or thermal runaway | ASIL B/C (illustrative) / High | `REQ-VCU-THERMAL-002`; `REQ-VCU-THERMAL-007`; `REQ-VCU-THERMAL-014` | SIL / HIL fault injection | `SCN-PWT-INV-001`; `SCN-PWT-BMS-002` |
| ALG-PWT-006 | SWE.1 / SWE.3 | Sequence HV precharge, main contactor closure, HVIL cross-check and crash shutdown; block closure if bus voltage is outside the precharge window within 500 ms (illustrative) | Prevents contactor weld, arcing and unintended HV energisation | ASIL D (illustrative) / High | `REQ-VCU-ENERGY-006`; `REQ-VCU-ENERGY-007`; `REQ-VCU-ENERGY-008` | HIL fault injection / FMEA | `SCN-PWT-HV-001`; `SCN-PWT-SAF-001` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-PWT-001 | SYS.2 / SWE.3 | Control periods: VCU torque coordination and monitor 10 ms, inverter current loop 0.1-0.5 ms, BMS state and limits 20 ms, thermal control 100 ms-1 s, charging 50 ms (illustrative) | Sampling periods must be fast enough to meet torque response and FTTI budgets | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-018`; `REQ-VCU-ENERGY-014` | WCET and timing analysis / HIL measurement | `SCN-PWT-TRQ-001` |
| NFR-PWT-002 | SYS.1 / SYS.2 | Torque-path FTTI <= 100 ms with detection-to-safe-reaction <= 50 ms from fault onset; precharge supervision timeout 500 ms (illustrative) | Bounds hazard exposure time for unintended torque and HV faults | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-010`; `REQ-VCU-ENERGY-006` | HIL timing measurement / FTA | `SCN-VCU-TORQUE-007`; `SCN-PWT-HV-001` |
| NFR-PWT-003 | SWE.2 / SWE.4 | Resource budget on Classic AUTOSAR safety MCU: 8 MB Flash, 1.5 MB RAM, torque task WCET <= 3 ms, torque module RAM <= 4 kB, sleep current <= 1 mA at 12 V and 23 degC (illustrative) | Fits static allocation and low-power requirements without dynamic memory | ASIL D (illustrative) / Medium | `REQ-VCU-TORQUE-018`; `REQ-VCU-ENERGY-012` | Static analysis / bench current measurement | `SCN-PWT-PWR-001` |
| NFR-PWT-004 | SWE.1 / SWE.3 | Communication diagnosis: declare input invalid after 3 consecutive E2E failures or 30 ms signal timeout (illustrative); store DTC with freeze frame and heal only after defined valid-frame hysteresis | Provides bounded fault detection and service diagnosability | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-008`; `REQ-VCU-ENERGY-016` | HIL fault injection / diagnostic test | `SCN-PWT-COM-001`; `SCN-PWT-DIAG-001` |
| NFR-PWT-005 | HWE / SWE.1 | Environmental and EMC: ISO 16750-2 and ISO 16750-4 electrical and climatic loads, ISO 7637 transients, ambient -40 degC to +85 degC (illustrative); no unintended torque or HV closure during LV brownout or DC-DC loss | Supply disturbance must not create a propulsion or HV hazard | ASIL C (illustrative) / High | `REQ-VCU-ENERGY-013`; `REQ-VCU-TORQUE-010`; `REQ-PWT-ENV-001` (proposed category) | Bench / EMC / HIL supply fault injection | `SCN-PWT-LV-001` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-PWT-001 | SYS.2 / SWE.2 | Powertrain CAN FD backbone per ISO 11898-1:2024 and ISO 11898-2:2026 carries E2E-protected torque command and MCU actual torque at 10 ms, BMS status and power limits at 20 ms and OBC/DC-DC status (illustrative) | Deterministic high-bandwidth transport for safety-relevant torque and limit frames | ASIL D (illustrative) / High | `IF-VCU-TORQUE-001`; `IF-VCU-ENERGY-001`; `REQ-VCU-TORQUE-007` | E2E conformance / HIL bus test | `SCN-PWT-COM-001` |
| IF-PWT-002 | SWE.1 / SWE.2 | E2E protection uses CRC, alive counter and explicit or implicit data ID per AUTOSAR E2E profiles; detects corruption, loss, repetition, delay and masquerade; E2E is a random-fault safety mechanism and not cryptographic authentication | Prevents undetected corruption on torque and BMS-limit frames | ASIL D (illustrative) / High | `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-VCU-TORQUE-008` | E2E conformance / HIL fault injection | `SCN-BODY-SYS-021`; `SCN-PWT-COM-001` |
| IF-PWT-003 | SYS.2 / HWE | Independent hardwired safe torque-off / gate-off output to MCU plus HVIL discrete loop, cross-checked against BMS contactor feedback; de-energised safe state where applicable | Provides a shutdown path independent of the CAN FD command path | ASIL D (illustrative) / High | `IF-VCU-ENERGY-001`; `REQ-VCU-TORQUE-014`; `REQ-VCU-ENERGY-007` | HIL electrical fault injection / FMEA | `SCN-PWT-HV-001`; `SCN-PWT-ACT-001` |
| IF-PWT-004 | SYS.2 / SWE.2 | LIN sub-buses per ISO 17987 serve shift selector, park lock actuator and smart thermal nodes; SENT/analog inputs serve pedal and resolver; diagnostics use UDS ISO 14229-1:2026 over DoCAN ISO 15765-2:2024 and DoIP ISO 13400-2:2025 | Matches low-bandwidth actuator and diagnostic transport standards | QM to ASIL C (illustrative) / Medium | `IF-VCU-GEAR-001`; `IF-VCU-THERMAL-001`; `REQ-BODY-SYS-013` | Interface test / UDS tester on HIL | `SCN-PWT-DIAG-001`; `SCN-VCU-GEAR-001` |
| IF-PWT-005 | SYS.2 / SWE.1 | Charging interface exchanges CP/PP per IEC 61851 and PLC per ISO 15118 with EVSE, and charge current/voltage limits over CAN FD between OBC, BMS and VCU; traction torque stays inhibited during charging | Aligns off-board charging limits with battery protection | ASIL C (illustrative) / High | `IF-VCU-THERMAL-004`; `REQ-VCU-ENERGY-004`; `REQ-VCU-ENERGY-010` | HIL charge session and fault test | `SCN-PWT-CHG-001` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-PWT-001 | SYS.1 | Safety Goal SG-PWT-01: prevent unintended vehicle acceleration or excess wheel torque and prevent unintended deceleration or loss of propulsion under single-point fault; ASIL D `(illustrative; E-Gas v6.0 reference item ASIL B, project HARA required)` | HARA-derived vehicle-level safety goal for the torque item | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-010`; `REQ-PWT-SAF-002` (proposed category) | HARA / FTA / vehicle HIL | `SCN-PWT-TRQ-002`; `SCN-PWT-PED-001` |
| SF-PWT-002 | SYS.2 | TSR: dual-channel pedal plausibility plus independent E-Gas-style Level 2 torque monitoring that recomputes permissible torque and triggers safe torque-off within FTTI <= 100 ms (illustrative); Level 3 controller monitoring requires an independent hardware/shutdown path where the HARA demands it | Independent monitoring catches Level 1 software or processor faults | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-011`; `REQ-VCU-TORQUE-009` | HIL torque-deviation injection / DFA | `SCN-VCU-TORQUE-007`; `SCN-VCU-TORQUE-011` |
| SF-PWT-003 | SYS.2 | TSR: HV safety per ISO 6469-3:2021 voltage class B, with precharge/contactor supervision, HVIL and isolation monitoring, crash shutdown and defined safe state (contactors open where hazard analysis permits); GB 38031-2025 requires a thermal event alarm no later than 5 minutes after cell thermal runaway trigger in China | Prevents electric shock, arcing and uncontrolled thermal propagation | ASIL D (illustrative) / High | `REQ-VCU-ENERGY-006`; `REQ-VCU-ENERGY-008`; `REQ-VCU-THERMAL-014` | HIL / FMEA / isolation and thermal test | `SCN-PWT-HV-001`; `SCN-PWT-SAF-001`; `SCN-PWT-BMS-002` |
| SF-PWT-004 | SWE.1 | SSR: verify E2E CRC, counter and data ID, signal timeout, dual-pedal plausibility and BMS/inverter/thermal limits before writing any torque command; report failures to Dem with freeze frame | Software-level safety mechanisms enforce the TSR on the command path | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-008` | SIL / E2E conformance / HIL | `SCN-BODY-SYS-021`; `SCN-PWT-COM-001` |
| SF-PWT-005 | SWE.3 | Module safety mechanism: dual-inverted safety state storage, independent permissible-torque recomputation, bounded debounce and freedom from interference via memory protection, timing protection and lockstep core against lower-ASIL tasks | Detects stale or corrupted safety state and prevents QM interference | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-009`; `REQ-BODY-SYS-026` | Unit test / FFI and DFA analysis | `SCN-VCU-TORQUE-011` |
| SF-PWT-006 | SWE.4 | Code-level guard: no dynamic allocation, bounded loops, explicit initialisation, zero-torque default on any invalid E2E, plausibility or dual-inverted state check, and Dem_SetEventStatus reporting before recovery | Defensive implementation pattern per MISRA C:2025 and CERT C | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-010`; `REQ-VCU-TORQUE-008` | Static analysis / unit test / fault injection | `SCN-PWT-COM-001`; `SCN-PWT-PED-001` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-PWT-001 | HWE.1 | Provide two independent accelerator pedal position channels (SENT/analog), BMS cell-monitoring AFE and pack current shunt/Hall sensor, and resolver/rotor position and DC-link sensing for the inverter | Independent sensing enables plausibility and torque/current control | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-001`; `REQ-VCU-ENERGY-001` | Schematic inspection / bench characterisation | `SCN-PWT-PED-001`; `SCN-PWT-ACT-001` |
| HWE-PWT-002 | HWE.2 | HV battery pack and BDU include main positive/negative contactors, precharge relay and resistor, fuse, service disconnect and HVIL loop; voltage class B creepage, clearance and orange cable marking follow ISO 6469-3:2021 | Hardware isolation and disconnect are the primary electric-shock protection layer | ASIL D (illustrative) / High | `REQ-VCU-ENERGY-006`; `REQ-VCU-ENERGY-008` | HV bench / HIL contactor feedback test | `SCN-PWT-HV-001` |
| HWE-PWT-003 | HWE.3 | Inverter SiC/IGBT half-bridges include gate-driver desaturation and short-circuit protection, phase current and DC-link voltage sensing, and an independent hardware safe torque-off / gate-off or active short-circuit path | Fast hardware reaction is required before software can intervene on power-stage faults | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-014`; `REQ-VCU-THERMAL-006` | Power-stage rig / fault injection | `SCN-PWT-ACT-001`; `SCN-PWT-INV-001` |
| HWE-PWT-004 | HWE.2 | ECM injector/ignition/throttle drivers, TCU clutch/shift solenoid drivers and thermal pump/valve/fan/PTC outputs include current sense, open-load and short-circuit diagnostics and fail-safe PWM or de-energised outputs | Actuator faults must be detected and driven to a defined safe output | ASIL B/C (illustrative) / Medium | `REQ-VCU-GEAR-016`; `REQ-VCU-THERMAL-004` | Bench electrical fault injection | `SCN-VCU-GEAR-006`; `SCN-VCU-THERMAL-004` |
| HWE-PWT-005 | HWE.1-HWE.3 | Safety microcontroller with lockstep cores, HSM, external SBC window watchdog and voltage monitor; 12 V KL30/KL15 supply and transceivers designed to ISO 16750-2:2023, ISO 16750-4:2023 and ISO 7637 | Provides hardware safety mechanisms and defined reset behaviour on supply loss | ASIL D (illustrative) / High | `REQ-VCU-ENERGY-013`; `REQ-BODY-SYS-006` | Bench / EMC / FMEA | `SCN-PWT-LV-001` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-PWT-001 | SYS.1 | Vehicle torque intent from driver, ADAS and ESC is fulfilled within the available capability envelope, with no unintended acceleration, unintended deceleration or loss of propulsion under a single-point fault | Top-level customer-visible propulsion and safety goal | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-001`; `REQ-PWT-TRQ-001` (proposed category) | Vehicle test / HARA / HIL | `SCN-PWT-TRQ-001`; `SCN-PWT-TRQ-002` |
| SYS1-PWT-002 | SYS.1 | HV is enabled only when precharge, HVIL, isolation and contactor feedback are valid; cell thermal-event alarm is issued within 5 minutes of a cell thermal runaway trigger where GB 38031-2025 applies | Vehicle-level HV and battery safety goal | ASIL D (illustrative) / High | `REQ-VCU-ENERGY-006`; `REQ-VCU-THERMAL-014` | Compliance test / HIL | `SCN-PWT-HV-001`; `SCN-PWT-BMS-002` |
| SYS1-PWT-003 | SYS.1 | Energy and thermal limits are announced to the driver, limp-home permits controlled reduced propulsion where safe, and charging is mutually exclusive with traction drive (illustrative) | Graceful degradation and driver information | ASIL C (illustrative) / Medium | `REQ-VCU-TORQUE-017`; `REQ-VCU-THERMAL-007`; `REQ-BODY-SYS-028` | Vehicle test / HIL degradation matrix | `SCN-PWT-INV-001`; `SCN-PWT-PWR-001` |
| SYS2-PWT-001 | SYS.2 | Allocate torque coordination, envelope limiting and E2E torque command to `ECU-PTW-VCU` / `SWC-VCU-TORQUE` on CAN FD with MCU/inverter, ECM and TCU; allocate an independent monitor path to the hardwired safe torque-off | System architecture allocation for the torque safety goal | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-011` | HIL / architecture inspection | `SCN-PWT-COM-001`; `SCN-VCU-TORQUE-011` |
| SYS2-PWT-002 | SYS.2 | Allocate BMS limit and contactor/HVIL supervision and charging coordination to BMS plus `SWC-VCU-ENERGY`; allocate coolant, valve, pump, compressor and PTC coordination to thermal ECU plus `SWC-VCU-THERMAL` | Separates energy/thermal capability from torque arbitration | ASIL C (illustrative) / High | `REQ-VCU-ENERGY-002`; `REQ-VCU-THERMAL-002` | HIL limit matrix / interface test | `SCN-PWT-BMS-001`; `SCN-VCU-THERMAL-001` |
| SYS2-PWT-003 | SYS.2 | Allocate shift-by-wire gear, speed/brake interlocks and park lock control to `SWC-VCU-GEAR` with TCU ratio execution; enforce FFI by partitioning, lockstep monitoring and independent safety output | Prevents unintended gear engagement or drive-away | ASIL C (illustrative) / High | `REQ-VCU-GEAR-003`; `REQ-BODY-SYS-026` | HIL / DFA / FMEA | `SCN-VCU-GEAR-003`; `SCN-VCU-GEAR-006` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-PWT-001 | SWE.1 | `SWC-VCU-TORQUE` shall check dual-pedal plausibility, E2E status, timeout and BMS/inverter/thermal limits before writing torque command, and report Dem events on invalid inputs | Implements SSR for torque safety | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-008` | SIL / unit test | `SCN-VCU-TORQUE-006`; `SCN-PWT-PED-001` |
| SWE1-PWT-002 | SWE.1 | `SWC-VCU-ENERGY` and `SWC-VCU-THERMAL` shall validate BMS limits, precharge/contactor feedback and temperature-sensor plausibility, and suppress charging or torque release on detected faults | Implements SSR for energy and thermal safety | ASIL C (illustrative) / High | `REQ-VCU-ENERGY-001`; `REQ-VCU-THERMAL-001` | SIL / unit test | `SCN-VCU-ENERGY-004`; `SCN-VCU-THERMAL-013` |
| SWE2-PWT-001 | SWE.2 | Classic AUTOSAR layering: four VCU application SWCs over RTE/VFB, BSW Com/PduR/CanIf/CanTp/E2E/Dcm/Dem/FiM/NvM/WdgM/Os/EcuM/IoHwAb, MCAL and a safety CDD; 10 ms torque and monitor, 20 ms thermal, 50 ms charging and 100 ms energy tasks (illustrative) | Static deterministic architecture for hard real-time control | ASIL D (illustrative) / High | `SWC-VCU-TORQUE`; `SWC-VCU-ENERGY`; `SWC-VCU-GEAR`; `SWC-VCU-THERMAL` | Architecture inspection / integration test | `SCN-PWT-TRQ-001` |
| SWE2-PWT-002 | SWE.2 | Mixed-criticality partitioning isolates the ASIL D torque monitor from QM or lower-ASIL energy analytics and thermal capacity arbitration using memory protection, timing protection and core assignment | Evidence for ISO 26262 freedom from interference | ASIL D (illustrative) / High | `REQ-BODY-SYS-026`; `REQ-VCU-TORQUE-009` | FFI analysis / integration test | `SCN-VCU-TORQUE-011` |
| SWE3-PWT-001 | SWE.3 | Module contract for `Pwt_TorqueArb_10ms` and `Pwt_TorqueMon_10ms`: typed ports, static input/limit structs, dual-inverted safety state, debounce counters and return codes `PWT_OK`, `PWT_E_E2E`, `PWT_E_PLAUS`, `PWT_E_TIMEOUT`, `PWT_E_LIMIT` | Detailed design for deterministic implementation and unit verification | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-011`; `SWC-VCU-TORQUE` | Unit test / detailed design inspection | `SCN-VCU-TORQUE-007` |
| SWE4-PWT-001 | SWE.4 | Code-level implementation uses MISRA C:2025 and CERT C: static allocation only, bounded loops, explicit initialisation, E2E and Dem guards before actuation, and zero-torque default on any guard failure | Prevents dynamic-memory, overflow and uninitialised-state faults in safety code | ASIL D (illustrative) / High | `REQ-VCU-TORQUE-010`; `REQ-VCU-TORQUE-008` | Static analysis / unit test | `SCN-PWT-COM-001` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-PWT-001 | SYS.2 / SWE.1 | Secure boot and HSM hardware root of trust validate signed software images for VCU, MCU, BMS, ECM, TCU and OBC; RXSWIN and tamper-protected update delivery follow UNECE R156 and ISO 24089:2023 | Prevents malicious or corrupted powertrain firmware | Security / High (R156) | `REQ-VCU-TORQUE-016`; `REQ-BODY-SYS-030` | Security analysis / negative update test | `SCN-PWT-DIAG-001` |
| SEC-PWT-002 | SYS.2 / SWE.2 | Authenticated diagnostic access via UDS SecurityAccess (0x27) and SecureAccess (0x29) protects flashing, variant coding and calibration writes; production debug and XCP are disabled or authenticated | External diagnostic channel is an attack surface | Security / High | `REQ-VCU-TORQUE-016`; `REQ-BODY-SYS-016` | Penetration test / configuration inspection | `SCN-PWT-DIAG-001` |
| SEC-PWT-003 | SYS.2 / SWE.1 | SecOC or equivalent MAC authenticates safety/security-critical CAN FD torque and BMS-limit frames in addition to E2E; E2E CRC/counter does not defend against a deliberate attacker | Separates random-fault safety from message authenticity | Security / High | `REQ-BODY-SYS-021`; `REQ-VCU-TORQUE-016` | Security test / HIL spoofing | `SCN-PWT-COM-001` |
| SEC-PWT-004 | SYS.2 | Charging stack applies ISO 15118 / IEC 61851 authentication and certificate handling at the CP/PP and PLC boundary; gateway segmentation, rate limiting and intrusion monitoring protect the telematics-fed OTA path | Charging inlet and OTA are externally reachable boundaries | Security / High | `REQ-VCU-ENERGY-017`; `REQ-VCU-ENERGY-018` | Penetration test / interface review | `SCN-PWT-CHG-001` |
| SEC-PWT-005 | SWE.1 / SWE.4 | Reject spoofed BMS limits, SOC and remote torque or gear requests using PDU length/range checks, plausibility windows and rate limiting; log security events for R155 CSMS monitoring | Reduces tampering, emissions defeat and unauthorised control risk | Security / Medium | `REQ-VCU-GEAR-015`; `REQ-VCU-THERMAL-018` | Fuzzing / negative test | `SCN-VCU-GEAR-013` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PWT-010 | Record | Chain record for functional and algorithmic torque, energy and thermal decomposition across engine, transmission, e-motor, inverter, battery and thermal subsystems | `REQ-VCU-TORQUE-001`, `REQ-VCU-ENERGY-001`, `REQ-VCU-THERMAL-001` | Bidirectional trace review |
| SYS.1 | SYS1-PWT-001 | Vehicle torque demand from driver, ADAS and ESC is delivered within battery, inverter and thermal capability without unintended acceleration, unintended deceleration or loss of propulsion | `REQ-VCU-TORQUE-001`; `REQ-PWT-TRQ-001` (proposed category) | Vehicle test / HARA |
| SYS.2 | SYS2-PWT-001 | Allocate torque arbitration, limit envelope and E2E command to `ECU-PTW-VCU` / `SWC-VCU-TORQUE`; BMS and thermal ECUs supply 20 ms and 100 ms limit feedback over CAN FD and LIN | `REQ-VCU-TORQUE-002`; `REQ-VCU-ENERGY-002`; `REQ-VCU-THERMAL-002` | HIL limit matrix / architecture inspection |
| SWE.1 | SWE1-PWT-001 | Check dual-pedal plausibility, E2E status, timeout and available-torque limits before writing any torque command; compute regen and hybrid split | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-013`; `REQ-VCU-ENERGY-009` | SIL / unit test |
| SWE.3 | SWE3-PWT-001 | `Pwt_TorqueArb_10ms` applies priority arbitration, static const drive-mode scale, thermal and BMS clamp, bounded debounce and dual-inverted safety state; `Pwt_TorqueMon_10ms` recomputes permissible torque | `REQ-VCU-TORQUE-006`; `REQ-VCU-TORQUE-011` | Unit test / detailed design inspection |
| SWE.4 | SWE4-PWT-001 | Static-allocation C implementation with explicit initialisation, bounded loops, E2E and Dem guards, and zero-torque default on any plausibility or BMS-limit violation | `REQ-VCU-TORQUE-008`; `REQ-VCU-TORQUE-010` | Static analysis / unit test / fault injection |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-PWT-011 | Record | Chain record for ISO 26262 Safety Goal, TSR, SSR, module safety mechanism and code-level guard on torque and HV paths | `REQ-VCU-TORQUE-010`, `REQ-VCU-ENERGY-006` | Bidirectional trace review |
| SYS.1 | SF-PWT-001 | Safety Goal SG-PWT-01: prevent unintended acceleration, unintended deceleration and loss of propulsion; HV safety goal prevents shock and uncontrolled thermal propagation | ASIL D `(illustrative; E-Gas v6.0 reference ASIL B)` / FTTI <= 100 ms `(illustrative)` | `REQ-VCU-TORQUE-010`; `REQ-VCU-ENERGY-006` | HARA / FTA / vehicle HIL |
| SYS.2 | SF-PWT-002 | TSR: dual-channel pedal plausibility, independent Level 2 torque monitoring with safe torque-off, precharge/HVIL/contactor supervision and crash shutdown | ASIL D `(illustrative)` / FTTI <= 100 ms `(illustrative)` | `REQ-VCU-TORQUE-011`; `REQ-VCU-ENERGY-008` | HIL torque and HV fault injection / DFA |
| SWE.1 | SF-PWT-004 | SSR: E2E CRC/counter/data-ID check, signal timeout, plausibility, BMS power-limit validation and Dem event reporting before torque actuation | ASIL D `(illustrative)` / reaction <= 50 ms `(illustrative)` | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-008` | SIL / E2E conformance / HIL |
| SWE.3 | SF-PWT-005 | Module safety mechanism: dual-inverted safety state, independent permissible-torque recomputation, FFI by memory/timing protection and lockstep monitoring | ASIL D `(illustrative)` / reaction <= 50 ms `(illustrative)` | `REQ-VCU-TORQUE-009`; `REQ-BODY-SYS-026` | Unit test / FFI and DFA analysis |
| SWE.4 | SF-PWT-006 | Code-level guard: no dynamic allocation, bounded loops, zero-torque default, Dem_SetEventStatus on E2E, pedal or BMS-limit failure, explicit state inversion check | ASIL D `(illustrative)` / reaction <= 50 ms `(illustrative)` | `REQ-VCU-TORQUE-010`; `REQ-VCU-TORQUE-008` | Static analysis / unit test / HIL fault injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-PWT-012 | Record | Chain record for FTTI, CAN FD and LIN interfaces, E2E protection and MCU resource budgets | `REQ-VCU-TORQUE-018`, `IF-VCU-TORQUE-001` | Bidirectional trace review |
| SYS.1 | NFR-PWT-002 | Detection-to-safe-reaction <= 50 ms within FTTI <= 100 ms on the torque path; thermal-event alarm <= 5 min per GB 38031-2025 where applicable `(illustrative torque timing; GB 38031-2025 alarm is normative in China)` | `REQ-VCU-TORQUE-010`; `REQ-VCU-THERMAL-014` | HIL timing measurement / compliance test |
| SYS.2 | NFR-PWT-001 | CAN FD torque command and MCU status 10 ms, BMS state/limits 20 ms, thermal 100 ms-1 s, charging 50 ms; LIN and hardwired safe torque-off path `(illustrative)` | `REQ-VCU-TORQUE-018`; `IF-VCU-TORQUE-001`; `IF-VCU-ENERGY-001` | Bus timing analysis / HIL |
| SWE.1 | NFR-PWT-004 | E2E failure debounce 3 consecutive invalid frames or 30 ms timeout (illustrative); DTC, freeze frame and healing through Dem and FiM | `REQ-VCU-TORQUE-008`; `REQ-VCU-ENERGY-016` | HIL fault injection / diagnostic test |
| SWE.3 | IF-PWT-002 | RTE sender-receiver ports carry E2E-protected torque and BMS-limit data with CRC, alive counter and data ID; static const calibration lookup tables | `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021` | E2E conformance / unit test |
| SWE.4 | NFR-PWT-003 | WCET <= 3 ms, RAM <= 4 kB, static allocation only, bounded loops, sleep current <= 1 mA at 12 V `(illustrative)` | `REQ-VCU-TORQUE-018`; `REQ-VCU-ENERGY-012` | Static analysis / WCET / bench |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-PWT-013 | Record | Chain record for DOM, SYS.1, SYS.2 and HWE.1-HWE.3 allocation of pedal sensing, HV battery/BDU and inverter power stages | `REQ-VCU-ENERGY-006`, `REQ-VCU-TORQUE-014` | Bidirectional trace review |
| DOM | DOM-PWT-001 | Domain owns torque request interpretation to road-wheel delivery plus energy, HV, charging, thermal and ICE/hybrid OBD; `PWT` prefix proposed in powertrain README section 7 | `REQ-PWT-TRQ-001` (proposed category); `REQ-BODY-SYS-001` | Inspection |
| SYS.1 | SYS1-PWT-002 | HV enabled only after valid precharge, HVIL, isolation and contactor feedback; thermal-event alarm within 5 min per GB 38031-2025 in China | `REQ-VCU-ENERGY-006`; `REQ-VCU-THERMAL-014` | Compliance / HIL |
| SYS.2 | SYS2-PWT-001 | Allocate torque coordination to `ECU-PTW-VCU` / `SWC-VCU-TORQUE` with CAN FD E2E to MCU, ECM and TCU and independent safe torque-off output | `REQ-VCU-TORQUE-007`; `REQ-VCU-TORQUE-014` | HIL / architecture review |
| HWE.1 | HWE-PWT-001 | Dual independent pedal sensors, BMS cell AFE and pack current sensor, resolver/rotor position and DC-link sensing | `REQ-VCU-TORQUE-001`; `REQ-VCU-ENERGY-001` | Schematic inspection / bench |
| HWE.2 | HWE-PWT-002 | HV battery pack, BDU, main contactors, precharge relay/resistor, fuse, service disconnect, HVIL loop and ISO 6469-3 voltage class B clearance/creepage | `REQ-VCU-ENERGY-006`; `REQ-VCU-ENERGY-008` | HV bench / isolation test |
| HWE.3 | HWE-PWT-003 | Inverter SiC/IGBT power stage, gate-driver desaturation protection, phase current sense and independent hardware gate-off / active short-circuit path | `REQ-VCU-TORQUE-014`; `REQ-VCU-THERMAL-006` | Power-stage rig / fault injection |

## Vehicle-to-Stack Context Diagram

Traces `DOM-PWT-001`, `SYS1-PWT-001`, `SYS2-PWT-001`, `HWE-PWT-001..003` and `SWE1-PWT-001` through `SWE4-PWT-001` (`CH-PWT-001..CH-PWT-009`).

```mermaid
flowchart TD
    VH["Vehicle and Driver"] --> DOM["DOM: powertrain domain intent and regulation"]
    DOM --> S1["SYS.1: torque, energy and HV safety goals and FTTI"]
    S1 --> S2["SYS.2: ECU allocation and network architecture"]
    S2 --> HW["HWE.1-HWE.3: sensors, actuators, HV power stages, HVIL"]
    S2 --> SW1["SWE.1: SSR, E2E, plausibility, diagnostics"]
    SW1 --> SW2["SWE.2: AUTOSAR SWCs, RTE, BSW, CDD"]
    SW2 --> SW3["SWE.3: runnables, state machines, module contracts"]
    SW3 --> SW4["SWE.4: MISRA C 2025 guards and dual-inverted state"]
    HW --> SW4
```

## System Architecture Diagram

Traces `SYS2-PWT-001..003`, `HWE-PWT-001..005`, `IF-PWT-001..005` and `SF-PWT-003` including HV battery, inverter, e-motor, CAN FD backbone and the independent safe-state path.

```mermaid
flowchart LR
    subgraph INP["Inputs"]
        PED["Dual accelerator pedal and brake switch"]
        SEL["Gear selector and drive mode"]
        CRASH["Crash signal from body domain"]
        HVIL["HVIL loop and insulation monitor"]
        SENS["Coolant, refrigerant and temperature sensors"]
    end
    subgraph BUS["Networks"]
        CANFD["CAN FD backbone ISO 11898-1 and ISO 11898-2"]
        ETH["Automotive Ethernet to gateway and HPC"]
        LIN["LIN sub-buses ISO 17987"]
    end
    subgraph ECUS["Powertrain ECUs"]
        VCU["ECU-PTW-VCU: torque, energy, gear and thermal SWCs"]
        ECM["ECM: engine torque and emissions"]
        TCU["TCU: ratio and clutch control"]
        MCU["MCU / traction inverter control"]
        BMS["BMS: cells, SOC, limits and contactors"]
        THM["Thermal ECU: pumps, valves, fan and chiller"]
        OBC["OBC / SECC: AC and DC charge control"]
    end
    subgraph POWER["HV and mechanical power path"]
        HVBAT["HV battery pack and BDU"]
        PRE["Precharge relay and resistor"]
        CONT["Main contactors"]
        INV["Inverter power stage SiC or IGBT"]
        EM["E-motor / generator"]
        ENG["Combustion engine"]
        TRANS["Transmission and clutch"]
        TACT["Pumps, valves, fan, chiller and PTC"]
        STO["Independent safe torque-off and gate-off path"]
    end
    PED --> VCU
    SEL --> VCU
    CRASH --> VCU
    CRASH --> BMS
    HVIL --> BMS
    SENS --> THM
    VCU <-->|"E2E torque and status"| CANFD
    CANFD <--> MCU
    CANFD <--> BMS
    CANFD <--> ECM
    CANFD <--> TCU
    CANFD <--> THM
    CANFD <--> OBC
    VCU <--> ETH
    THM --> LIN
    LIN --> TACT
    VCU --> STO
    STO --> INV
    BMS --> CONT
    BMS --> PRE
    HVBAT --> CONT
    CONT --> INV
    PRE --> CONT
    INV <--> EM
    ECM --> ENG
    ENG --> TRANS
    EM --> TRANS
    TRANS --> WHL["Road wheels"]
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-PWT-001..006`, `SWE1-PWT-001..002`, `SF-PWT-001..004` and `IF-PWT-002`: pedal plausibility, torque/energy/thermal coordination, E2E command path and safe-state branch.

```mermaid
flowchart TD
    A["Driver pedal, ADAS and ESC requests"] --> B["Dual pedal plausibility and debounce"]
    B --> C{"Plausible and brake override clear?"}
    C -->|"no"| SAFE["Safe state: zero torque, DTC, telltale"]
    C -->|"yes"| D["Arbitration priority: ESC reduction, brake override, driver, ADAS"]
    D --> E["Envelope: min of BMS discharge limit, inverter current, thermal derate, gear limit"]
    E --> F{"Torque split and rate limit within envelope?"}
    F -->|"no"| LIM["Clamp to available envelope and request derating"]
    F -->|"yes"| G["Generate E2E-protected torque command on CAN FD"]
    LIM --> G
    G --> H["MCU torque and current control"]
    H --> I["Actual torque monitoring and closed-loop check"]
    I --> J{"Deviation within tolerance and E2E valid?"}
    J -->|"no"| SAFE
    J -->|"yes"| K["Deliver wheel torque and update energy and thermal estimators"]
    K --> L["BMS SOC and power limits plus thermal derating feedback"]
    L --> E
    SAFE --> DEM["Dem event and freeze frame via DCM"]
```

## Interaction Sequence Diagram

Traces `SYS2-PWT-001`, `IF-PWT-001..003`, `NFR-PWT-004` and `SF-PWT-004..006` with fault injection on BMS discharge limit and pedal plausibility, Dem reporting, UDS 0x19 read and recovery (`SCN-PWT-COM-001`, `SCN-PWT-PED-001`, `SCN-PWT-BMS-001`).

```mermaid
sequenceDiagram
    actor DRV as Driver
    participant PED as Pedal sensors
    participant VCU as ECU-PTW-VCU
    participant BMS as BMS
    participant RTE as AUTOSAR RTE
    participant MCU as MCU inverter
    participant DEM as Dem and Dcm
    participant TST as Diagnostic tester
    DRV->>PED: Depress accelerator
    PED->>VCU: Dual pedal channels A and B
    VCU->>VCU: Plausibility and torque arbitration
    BMS->>VCU: CAN FD discharge power limit with E2E
    VCU->>RTE: Rte_Write torque command with E2E
    RTE->>MCU: E2E-protected torque request every 10 ms
    MCU->>MCU: E2E check and current control
    Note over VCU,MCU: Fault injection: BMS discharge limit drops to 0 kW or pedal channels disagree
    alt BMS limit violation or pedal plausibility fault
        BMS->>VCU: Discharge limit 0 kW or invalid E2E
        VCU->>VCU: Debounce 3 cycles and clamp torque to 0 Nm
        VCU->>RTE: Rte_Write safe torque request and safe state
        RTE->>MCU: Safe torque request plus hardwired safe torque-off
        MCU->>MCU: Gate-off or active short per safe state
        VCU->>DEM: Dem_SetEventStatus FAILED and freeze frame
        TST->>DEM: UDS 0x19 ReadDTCInformation
        DEM-->>TST: DTC and snapshot data
    else No fault
        MCU-->>VCU: Actual torque and inverter status
        VCU->>VCU: Independent torque monitor check
    end
    Note over DRV,DEM: Recovery after limits return within hysteresis and 3 valid E2E frames
    VCU->>DEM: Dem_SetEventStatus PASSED
```

## SWC and Software Architecture Diagram

Traces `SWE2-PWT-001..002`, `SWC-VCU-TORQUE`, `SWC-VCU-ENERGY`, `SWC-VCU-GEAR`, `SWC-VCU-THERMAL` and `SF-PWT-005` on AUTOSAR Classic with RTE/VFB, E2E Library, Dem/Dcm and the safety CDD.

```mermaid
flowchart TD
    subgraph APP["Application layer SWCs"]
        TQ["SWC-VCU-TORQUE: TorqueArb_10ms and TorqueMon_10ms"]
        EN["SWC-VCU-ENERGY: LimitMgr_20ms and HvStateMgr_100ms"]
        GE["SWC-VCU-GEAR: GearInterlock_10ms"]
        TH["SWC-VCU-THERMAL: ThermalCoord_20ms"]
        PEER["Peer ECU SWCs: BMS, MCU, ECM, TCU, Thermal"]
    end
    subgraph RTELAYER["AUTOSAR RTE and VFB"]
        RTE["RTE ports, SenderReceiver and ClientServer interfaces"]
        IOC["IoC cross-core communication"]
    end
    subgraph BSW["Basic Software"]
        E2E["E2E Library and E2E Transformer"]
        COM["Com, PduR, CanIf, CanTp, CanNm, EthIf, LinIf"]
        DIAG["Dcm, Dem, FiM, NvM"]
        WDG["WdgM, Os, EcuM, IoHwAb"]
    end
    subgraph MCAL["MCAL and CDD"]
        DRV["CAN FD, Ethernet, LIN, SPI, ADC, PWM and SENT drivers"]
        CDD["Safety CDD: independent safe torque-off output"]
    end
    TQ --> RTE
    EN --> RTE
    GE --> RTE
    TH --> RTE
    PEER --> COM
    RTE --> IOC
    IOC --> E2E
    IOC --> COM
    RTE --> DIAG
    RTE --> WDG
    E2E --> COM
    COM --> DRV
    DIAG --> DRV
    WDG --> DRV
    TQ --> CDD
    CDD --> DRV
```

## State Flow and State Machine

Traces `DOM-PWT-002`, `ALG-PWT-006`, `SF-PWT-003` and `SYS1-PWT-003` for drive-mode, charging, derating and safe-state transitions. All timing and threshold guards are `(illustrative)` unless cited from GB 38031-2025.

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY: wake event and KL15
    STANDBY --> PRECHARGE: start request and gear P or N
    STANDBY --> CHARGING: charger connected and vehicle stationary
    PRECHARGE --> READY: bus voltage in range and HVIL closed
    PRECHARGE --> SAFE_TORQUE_OFF: precharge timeout or contactor fault
    READY --> DRIVE_EV: gear D and torque enabled
    READY --> CHARGING: charge session authorized and traction inhibited
    DRIVE_EV --> DRIVE_HEV: hybrid start condition and SOC threshold
    DRIVE_HEV --> DRIVE_EV: EV mode condition met
    DRIVE_EV --> REGEN: brake or coast request and BMS regen limit valid
    REGEN --> DRIVE_EV: accel request or regen limit zero
    DRIVE_EV --> DERATED: BMS power limit or thermal derate active
    DRIVE_HEV --> DERATED: BMS power limit or thermal derate active
    DERATED --> DRIVE_EV: limits cleared with hysteresis
    DERATED --> LIMP_HOME: sustained thermal or inverter fault
    LIMP_HOME --> SAFE_TORQUE_OFF: critical fault or crash
    DRIVE_EV --> SAFE_TORQUE_OFF: torque plausibility fault or E2E fail
    DRIVE_HEV --> SAFE_TORQUE_OFF: torque plausibility fault or E2E fail
    REGEN --> SAFE_TORQUE_OFF: pedal plausibility fault or BMS limit zero
    CHARGING --> SAFE_TORQUE_OFF: charge fault or isolation low or crash
    SAFE_TORQUE_OFF --> HV_SHUTDOWN: contactors open command
    HV_SHUTDOWN --> STANDBY: fault cleared and service reset
    CHARGING --> STANDBY: charge complete
    STANDBY --> OFF: sleep entry
    HV_SHUTDOWN --> OFF: shutdown complete
```

## Module Design and Code-Level Design

Traces `SWE3-PWT-001`, `SWE4-PWT-001`, `SF-PWT-005..006`, `NFR-PWT-003` and `REQ-VCU-TORQUE-006..011`.

**SWE.3 module contract (`SWC-VCU-TORQUE`):**

| Item | Contract |
|---|---|
| Runnables / tasks | `Pwt_TorqueArb_10ms` and `Pwt_TorqueMon_10ms`, 10 ms cyclic on safety core (illustrative); WCET <= 3 ms, RAM <= 4 kB (illustrative) |
| Input ports | `Rte_Read_PedalA_pct`, `Rte_Read_PedalB_pct`, `Rte_Read_BmsDischLim_kW`, `Rte_Read_ThmDerat_pct`, `Rte_Read_DriveMode`, `Rte_Read_E2EState` (from Com/E2E) |
| Output ports | `Rte_Write_TorqueCmd_Nm` (to Com/E2E and MCU), `Rte_Write_SafeTorqueOff` (to safety CDD), `Dem_SetEventStatus` |
| Internal data | `Pwt_InputType` static input snapshot; `static const uint16_t au16_ModeScale[3]` calibration table; `s_u8_SafetyState` and `s_u8_SafetyStateInv` dual-inverted safety storage; `s_u8_FaultDebounce` bounded counter |
| Error handling / return codes | `E_OK`, `E_NOT_OK`; module codes `PWT_OK`, `PWT_E_E2E`, `PWT_E_PLAUS`, `PWT_E_TIMEOUT`, `PWT_E_LIMIT`; Dem events `PWT_EV_TORQUE_E2E`, `PWT_EV_PEDAL_PLAUS` |
| Safe-state policy | Zero torque command and safe torque-off assertion on E2E failure, dual-inverted state mismatch or pedal disagreement beyond 12 percent (illustrative); recovery requires hysteresis and 3 valid frames (illustrative) |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* SWE.4 illustrative pattern: MISRA C:2025 and CERT C; SWC-VCU-TORQUE */
/* Static allocation only, bounded loops, explicit init, dual-inverted safety state. */
#include "Pwt_Types.h"
#include "Dem.h"
#include "Rte_SWC_VCU_TORQUE.h"

#define PWT_DEBOUNCE_MAX      3U
#define PWT_PEDAL_DIFF_MAX    12U   /* percent (illustrative) */
#define PWT_TORQUE_CMD_MAX    450U  /* Nm (illustrative) */
#define PWT_MODE_COUNT        3U

typedef struct
{
    uint16_t u16_PedalA_pct;
    uint16_t u16_PedalB_pct;
    uint16_t u16_BmsDischLim_kW;
    uint16_t u16_ThmDerat_pct;
    uint8_t  u8_DriveMode;
    uint8_t  u8_E2EState;
} Pwt_InputType;

static const uint16_t au16_ModeScale[PWT_MODE_COUNT] =
{
    70U,   /* Eco (illustrative) */
    85U,   /* Normal (illustrative) */
    100U   /* Sport (illustrative) */
};

static uint8_t s_u8_SafetyState = PWT_STATE_SAFE;
static uint8_t s_u8_SafetyStateInv = (uint8_t)(~PWT_STATE_SAFE);
static uint8_t s_u8_FaultDebounce = 0U;

static boolean Pwt_IsStateValid(uint8_t u8_State, uint8_t u8_StateInv)
{
    boolean b_Valid = FALSE;

    if (((uint8_t)(~u8_State)) == u8_StateInv)
    {
        b_Valid = TRUE;
    }
    return b_Valid;
}

static uint16_t Pwt_GetModeScale(uint8_t u8_Mode)
{
    uint16_t u16_Scale = 0U;
    uint8_t u8_Idx;

    for (u8_Idx = 0U; u8_Idx < PWT_MODE_COUNT; u8_Idx++)
    {
        if (u8_Idx == u8_Mode)
        {
            u16_Scale = au16_ModeScale[u8_Idx];
        }
    }
    return u16_Scale;
}

Std_ReturnType Pwt_TorqueArb_10ms(const Pwt_InputType * const pst_In,
                                  uint16_t * const pu16_TorqueCmd_Nm)
{
    Std_ReturnType e_Ret = E_NOT_OK;
    uint16_t u16_Pedal;
    uint16_t u16_Available_Nm;
    uint16_t u16_Demand_Nm;

    if ((pst_In == NULL_PTR) || (pu16_TorqueCmd_Nm == NULL_PTR))
    {
        e_Ret = E_NOT_OK;
    }
    else
    {
        *pu16_TorqueCmd_Nm = 0U;

        if ((pst_In->u8_E2EState != PWT_E2E_OK) ||
            (Pwt_IsStateValid(s_u8_SafetyState, s_u8_SafetyStateInv) == FALSE) ||
            (s_u8_SafetyState != PWT_STATE_ACTIVE))
        {
            if (s_u8_FaultDebounce < PWT_DEBOUNCE_MAX)
            {
                s_u8_FaultDebounce++;
            }
            if (s_u8_FaultDebounce >= PWT_DEBOUNCE_MAX)
            {
                s_u8_SafetyState = PWT_STATE_SAFE;
                s_u8_SafetyStateInv = (uint8_t)(~PWT_STATE_SAFE);
                (void)Dem_SetEventStatus(PWT_EV_TORQUE_E2E, DEM_EVENT_STATUS_FAILED);
            }
        }
        else if (pst_In->u16_PedalA_pct > pst_In->u16_PedalB_pct)
        {
            if ((uint16_t)(pst_In->u16_PedalA_pct - pst_In->u16_PedalB_pct) > PWT_PEDAL_DIFF_MAX)
            {
                s_u8_SafetyState = PWT_STATE_SAFE;
                s_u8_SafetyStateInv = (uint8_t)(~PWT_STATE_SAFE);
                (void)Dem_SetEventStatus(PWT_EV_PEDAL_PLAUS, DEM_EVENT_STATUS_FAILED);
            }
            else
            {
                s_u8_FaultDebounce = 0U;
            }
        }
        else
        {
            if ((uint16_t)(pst_In->u16_PedalB_pct - pst_In->u16_PedalA_pct) > PWT_PEDAL_DIFF_MAX)
            {
                s_u8_SafetyState = PWT_STATE_SAFE;
                s_u8_SafetyStateInv = (uint8_t)(~PWT_STATE_SAFE);
                (void)Dem_SetEventStatus(PWT_EV_PEDAL_PLAUS, DEM_EVENT_STATUS_FAILED);
            }
            else
            {
                u16_Pedal = pst_In->u16_PedalA_pct;
                u16_Available_Nm = Pwt_GetModeScale(pst_In->u8_DriveMode);
                if (pst_In->u16_ThmDerat_pct >= 100U)
                {
                    u16_Available_Nm = 0U;
                }
                else
                {
                    u16_Available_Nm = (uint16_t)
                        (((uint32_t)u16_Available_Nm * (100U - pst_In->u16_ThmDerat_pct)) / 100U);
                }
                if (pst_In->u16_BmsDischLim_kW == 0U)
                {
                    u16_Available_Nm = 0U;
                }
                u16_Demand_Nm = (uint16_t)(((uint32_t)u16_Pedal * PWT_TORQUE_CMD_MAX) / 100U);
                if (u16_Demand_Nm > u16_Available_Nm)
                {
                    u16_Demand_Nm = u16_Available_Nm;
                }
                *pu16_TorqueCmd_Nm = u16_Demand_Nm;
                s_u8_FaultDebounce = 0U;
                e_Ret = E_OK;
            }
        }
    }
    return e_Ret;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 maps SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; this page uses SWE.3 = detailed module design and SWE.4 = code-level design as documented repository convention | [VDA QMC publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/) (2026-12-25); `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` | Standard / Verified |
| ASIL is derived per item HARA, not from a component category; E-Gas v6.0 reference item rates unintended acceleration ASIL B while VCU vendor material claims up to ASIL D and inverter software spans ASIL A-D | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [E-Gas concept](https://iso26262.academy/features/concepts/e-gas); [E-Mobility Academy VCU](https://emobility.academy/article/vehicle-control-unit); [MDPI Modelling 2021](https://www.mdpi.com/2673-3951/2/4/38) (all 2026-12-25) | Standard / Vendor claim / (illustrative ASIL D planning baseline) |
| Torque FTTI <= 100 ms, reaction <= 50 ms, 10 ms torque cycle, 20 ms BMS cycle, 450 Nm, 12 percent pedal window and 3-cycle debounce | Engineering assumptions aligned with `book/02-domains/powertrain/README.md` section 4 and `ecus/vehicle-control-unit/README.md` section 3 (2026-12-25) | (illustrative) |
| CAN FD is covered by ISO 11898-1:2024 (data link/PCS, CAN CC/FD/XL) and ISO 11898-2:2026 (high-speed PMA, selective wake); LIN by ISO 17987; UDS application layer by ISO 14229-1:2026 over ISO 15765-2:2024 (DoCAN) and ISO 13400-2:2025 (DoIP) | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html); [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 15765-2:2024](https://www.iso.org/standard/84211.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); `book/08-standards/communication-and-diagnostic-standards.md` (2026-12-25) | Standard / Verified |
| AUTOSAR specifies E2E Library and E2E Transformer profiles with CRC, counter and data ID, but explicitly provides no powertrain safety concept; safety concepts and diagnostics are project-specific | [AUTOSAR AI Powertrain R23-11](https://autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf); [AUTOSAR SRS E2E](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SRS_E2E.pdf); [AUTOSAR PRS E2EProtocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf); [E2E limits](https://emobility.academy/ev-projects/autosar-e2e-protection) (2026-12-25) | Standard / Verified |
| ISO 6469-3:2021 covers voltage class B electrical safety; secondary summary reports 100 ohm/V DC and 500 ohm/V AC isolation limits - confirm against purchased primary text before fixing design thresholds | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html); [Battery Design overview](https://batterydesign.net/legislation-rules-and-regulations/iso-6469-3/) (2026-12-25) | Standard / secondary source (numeric limits unverified) |
| GB 38031-2025 (China, in force 2026-07-01) requires no fire/explosion after cell thermal runaway trigger and a thermal event alarm no later than 5 minutes after trigger | [GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025) (2026-12-25) | Standard (China) / Verified via powertrain README |
| ISO/SAE 21434:2021 covers lifecycle cybersecurity; UNECE R155/R156 require CSMS/SUMS and RXSWIN/update protection; ISO 24089:2023 covers software update engineering | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) (2026-12-25) | Standard / Verified |
| MISRA C:2025 is current for critical C (C11/C18); static allocation, bounded loops and explicit initialisation are engineering patterns aligned with the guideline and CERT C | [MISRA C:2025](https://misra.org.uk/product/misra-c2025/); `book/08-standards/communication-and-diagnostic-standards.md` section 9 (2026-12-25) | Standard / (illustrative implementation) |
| Proposed `PWT` prefix for powertrain ECU, requirement, scenario and SWC IDs is an assumption pending owner allocation; canonical VCU IDs are `REQ-VCU-*` / `SWC-VCU-*` / `ECU-PTW-VCU` | `book/02-domains/powertrain/README.md` section 7 and section 9; `ecus/vehicle-control-unit/README.md` (2026-12-25) | Assumption / Verified |

## References
1. `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` and `templates/level-chain-template.md` - normative repository standard and template (accessed 2026-12-26).
2. `book/02-domains/powertrain/README.md`, `ecus/vehicle-control-unit/README.md`, `ecus/vehicle-control-unit/requirements-trace.md`, `book/08-standards/communication-and-diagnostic-standards.md`, `docs/reality-check/SOURCES.md`, `docs/reality-check/REALITY_CHECK_REPORT.md` - canonical internal anchors (accessed 2026-12-25/26).
3. [ASPICE 4.1 - VDA QMC publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/) - Standard, accessed 2026-12-25.
4. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) and [ISO 26262:2018 overview](https://www.iso.org/standard/68383.html) - Standard, accessed 2026-12-25.
5. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html) - Standard, accessed 2026-12-25.
6. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR AI Powertrain R23-11](https://autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf), [AUTOSAR SRS E2E](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SRS_E2E.pdf), [AUTOSAR PRS E2EProtocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) - Standard, accessed 2026-12-25.
7. [E-Gas concept v6.0](https://iso26262.academy/features/concepts/e-gas), [E-Mobility Academy VCU](https://emobility.academy/article/vehicle-control-unit), [AUTOSAR E2E limits](https://emobility.academy/ev-projects/autosar-e2e-protection), [MDPI Modelling 2021](https://www.mdpi.com/2673-3951/2/4/38) - Verified industry / vendor claims, accessed 2026-12-25.
8. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - Standard, accessed 2026-12-25.
9. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) - Standard, accessed 2026-12-25.
10. [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [Battery Design overview](https://batterydesign.net/legislation-rules-and-regulations/iso-6469-3/), [GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025) - Standard and secondary source (isolation numeric limits to confirm), accessed 2026-12-25.
11. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - Standard, accessed 2026-12-25.
12. [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) - Standard, accessed 2026-12-25.

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Powertrain domain README](./README.md)*
