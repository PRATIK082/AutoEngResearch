# Level Chain - Vehicle Control Unit (ECU-PTW-VCU / Powertrain)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Powertrain domain / ECU-PTW-VCU owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-ECU-VCU-001` (Functional / Algorithmic), `CH-ECU-VCU-002` (Safety), `CH-ECU-VCU-003` (Non-Functional / Interface), `CH-ECU-VCU-004` (Hardware and Domain), `CH-ECU-VCU-005`..`CH-ECU-VCU-008` (per-SWC chains), `CH-ECU-VCU-009`..`CH-ECU-VCU-011` (views and module/code design)  
**Canonical anchors:** `REQ-VCU-TORQUE-001..018`, `REQ-VCU-ENERGY-001..018`, `REQ-VCU-GEAR-001..016`, `REQ-VCU-THERMAL-001..018`, `REQ-PWT-TRQ-001`, `REQ-PWT-SAF-001..003`, `REQ-PWT-BMS-001`, `REQ-PWT-CHG-001`, `REQ-PWT-SHF-001`, `REQ-PWT-THM-001`, `REQ-PWT-IF-001..003`, `REQ-PWT-SEC-001..002`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-028`, `IF-VCU-*`, `SG-VCU-01..04`, `SCN-VCU-TORQUE-001..013`, `SCN-VCU-ENERGY-001..013`, `SCN-VCU-GEAR-001..013`, `SCN-VCU-THERMAL-001..013`, `DTC-VCU-*`  
**Normative basis:** [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025); canonical ECU baseline [README](README.md), [architecture](architecture.md), [working-concept](working-concept.md), [requirements-trace](requirements-trace.md) and [Powertrain domain README](../../book/02-domains/powertrain/README.md)

## 1. Feature scope and assumptions

This document expands ECU-PTW-VCU into an unbroken, bidirectional chain from vehicle/domain intent (DOM / SYS.1) through ECU, network and hardware allocation (SYS.2 / HWE), software requirements and AUTOSAR architecture (SWE.1 / SWE.2), module design (SWE.3) and MISRA C:2025 code-level patterns (SWE.4). The VCU is the supervisory controller of a battery-electric or hybrid-electric powertrain and owns four software components: [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md) (torque arbitration, plausibility, envelope limiting, E2E command, dual-path monitoring), [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md) (BMS state, power/regen limits, HV precharge, contactors, charging), [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md) (shift-by-wire interlocks, park lock) and [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md) (thermal loops, staged derating, runaway coordination).

**ASIL and FTTI assumptions:** ASIL D for the torque safety goal SG-VCU-01 with a 50 ms FTTI, decomposed illustratively into ASIL B(D) functional chain + ASIL B(D) independent monitoring chain; ASIL C/D for gear/park and HV/thermal goals SG-VCU-02 and SG-VCU-03 with 50 ms torque disable / 50-100 ms HV reaction; ASIL B/C for loss-of-drive-torque goal SG-VCU-04 with 100 ms derate notification. All ASIL values, FTTIs, torque/speed/temperature thresholds, cycle times, WCET/RAM budgets, DTC numbers, pin names and current limits are **(illustrative)** or **(assumption)** pending the project HARA, TSR and hardware selection; they mirror the canonical VCU baseline rather than a certified OEM allocation. Non-goals: inverter field-oriented control and PWM, BMS cell balancing and insulation measurement, TCU ratio execution, ESC pressure modulation, ADAS perception and off-board EVSE internals (see [README](README.md) section 1). Per the repository convention in `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs; both are reported with their ASPICE 4.1 mapping so no process claim contradicts ASPICE 4.1.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-VCU-001 | DOM | The vehicle shall deliver driver and ADAS longitudinal intent as bounded, monotone torque requests while preventing unintended acceleration, unintended vehicle movement and HV exposure across all drive, charge and degraded modes *(assumption)*. | Vehicle-level powertrain intent with cross-domain safety constraints. | ASIL D *(assumption)* / Critical | `REQ-PWT-TRQ-001`, `REQ-PWT-SAF-001`, `REQ-VCU-TORQUE-001`, `SG-VCU-01` | HARA review, vehicle test | `SCN-VCU-TORQUE-001`, `SCN-PWT-TRQ-001` |
| DOM-VCU-002 | DOM | OEM feature policy allocates supervisory torque, HV, gear and thermal coordination to ECU-PTW-VCU, with chassis/ADAS owning ESC intervention and ADAS planning, body owning power mode and HVAC HMI, and BMS/MCU owning cell protection and motor control *(assumption)*. | Fixes authority boundaries and avoids duplicated actuation. | QM with safety interface / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023`, `REQ-PWT-IF-001`, `REQ-VCU-ENERGY-014` | Architecture review, interface control document audit | `SCN-VCU-TORQUE-002`, `SCN-VCU-ENERGY-001` |
| DOM-VCU-003 | DOM | Powertrain domain constraints cover torque request and monitoring, battery limits, charging, shift-by-wire, thermal management, HV safety, diagnostics, EMC and ENV categories across CAN FD, LIN, Ethernet and hardwired interfaces. | Single-source domain taxonomy for ECU decomposition. | QM / High | `REQ-PWT-TRQ-002`, `REQ-PWT-BMS-001`, `REQ-PWT-CHG-001`, `REQ-PWT-SHF-001`, `REQ-PWT-THM-001`, `REQ-PWT-ENV-001`, `REQ-PWT-EMC-001` | Domain traceability audit | `SCN-PWT-TRQ-002`, `SCN-PWT-CHG-001`, `SCN-PWT-HV-001` |
| DOM-VCU-004 | DOM | Regulatory and standards context includes ISO 26262:2018 (functional safety), ISO 21448:2022 (SOTIF for ADAS requests and pedal misapplication), ISO/SAE 21434:2021 and UNECE R155/R156 (security and software updates), ISO 6469-3 (HV safety) and the GB 38031-2025 thermal-event alarm preview *(assumption)*. | Aligns ECU requirements with type-approval and safety/security regulations. | QM with safety/security interface / High | `REQ-PWT-SAF-003`, `REQ-PWT-SEC-001`, `REQ-PWT-SEC-002`, `REQ-VCU-THERMAL-014`, `REQ-VCU-ENERGY-017` | Regulatory gap review, TARA and HARA review | `SCN-VCU-THERMAL-011`, `SCN-VCU-ENERGY-013` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-VCU-001 | SWE.1 / SWE.3 | Arbitrate torque requests in deterministic priority order: safe-state cut > ESC/TCS reduction > brake override > ADAS longitudinal request > driver pedal demand; validate E2E/alive counter and age of every external request before inclusion *(priority order illustrative)*. | Prevents conflicting requests from producing unsafe torque. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-008`, `REQ-PWT-TRQ-002` | SIL arbitration matrix, HIL fault injection | `SCN-VCU-TORQUE-002`, `SCN-PWT-TRQ-002` |
| ALG-VCU-002 | SWE.1 / SWE.3 | Cross-check dual accelerator pedal channels for range, open/short and channel divergence *(illustrative 5% full-scale)*; apply brake override so positive drive torque is zero when brake and accelerator coincide; demand 0 Nm on plausibility fault. | Detects stuck or drifting pedal and pedal misapplication. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-013`, `SCN-PWT-PED-001` | SIL plausibility injection, HIL, test track | `SCN-VCU-TORQUE-004`, `SCN-VCU-TORQUE-005` |
| ALG-VCU-003 | SWE.1 / SWE.3 | Limit arbitrated torque to the minimum of BMS discharge/charge power envelope, thermal derating limit, gear direction/torque enable, motor/inverter capability and speed limiter, with rate limiting and hysteresis; never modify monitored actual torque values. | Single envelope gate protects battery, inverter and drivability. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-006`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-GEAR-010` | SIL/HIL limit matrices, fault injection | `SCN-VCU-TORQUE-006`, `SCN-VCU-TORQUE-009` |
| ALG-VCU-004 | SWE.1 / SWE.3 | Compute permissible discharge and charge/regen power from E2E-validated BMS limits, cell temperature, SOC, thermal derating and 12 V state; publish a regenerative torque window and zero regen at high SOC or low cell temperature *(<= 0 degC illustrative)*. | Prevents overcharge, over-discharge and invalid regen. | ASIL C *(assumption)* / High | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-ENERGY-009`, `REQ-VCU-ENERGY-015` | SIL boundary tests, HIL BMS fault injection | `SCN-VCU-ENERGY-004`, `SCN-VCU-ENERGY-007` |
| ALG-VCU-005 | SWE.1 / SWE.3 | Debounce and plausibility-check the P/R/N/D selector; permit P->D, P->R, N->D, N->R and D<->R only with brake applied and accelerator released; inhibit P and park-lock engagement above 3 km/h *(illustrative)*; verify park-lock feedback against command and independently cross-check selector, gear, direction, speed and park state. | Prevents unintended direction enable and park-lock release. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-006`, `REQ-PWT-SHF-001` | SIL state/plausibility tests, HIL speed sweep | `SCN-VCU-GEAR-002`, `SCN-VCU-GEAR-003`, `SCN-VCU-GEAR-004` |
| ALG-VCU-006 | SWE.1 / SWE.3 | Generate staged thermal derating limits from inverter, motor, battery cell and coolant temperature *(illustrative stages: inverter 85/100/115 degC -> 70%/40%/0% torque; battery discharge 45/50/55 degC -> 70%/40%/0%)* with 5 degC release hysteresis and one-stage-per-100 ms rate limiting; force maximum safe cooling, charging stop and torque inhibit on validated BMS thermal-runaway alarm. | Protects components and occupants while avoiding torque oscillation. | ASIL C *(assumption)* / High | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014`, `REQ-PWT-THM-001` | SIL derating curve test, HIL thermal runaway injection | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-011` |
| ALG-VCU-007 | SWE.1 / SWE.3 | Select drive-mode torque map (Eco, Normal, Sport or coded custom), blend regenerative torque across zero crossings, provide calibrated creep/standstill launch, and cap positive torque to keep speed within the active speed-limiter tolerance *(illustrative)*. | Customer-visible drive feel and speed regulation. | ASIL B *(assumption)* / High | `REQ-VCU-TORQUE-003`, `REQ-VCU-TORQUE-004`, `REQ-VCU-TORQUE-005`, `REQ-VCU-TORQUE-012` | SIL map/blend test, HIL, vehicle drive test | `SCN-VCU-TORQUE-001`, `SCN-VCU-TORQUE-003` |
| ALG-VCU-008 | SWE.1 / SWE.3 | Sequence HV wake, HVIL/isolation cross-check, precharge voltage window check *(illustrative 300 ms timeout)*, contactor close with weld/feedback supervision, and AC/DC charging ramp/limit control; abort charging and request contactor opening on CP/PP loss, SECC timeout, HVIL open or isolation fault. | Ensures HV energy is enabled only in a verified safe configuration. | ASIL D *(assumption)* / Critical | `REQ-VCU-ENERGY-004`, `REQ-VCU-ENERGY-005`, `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-007`, `REQ-VCU-ENERGY-008`, `REQ-VCU-ENERGY-010` | HIL HV/charger fault injection, bench precharge test | `SCN-VCU-ENERGY-001`, `SCN-VCU-ENERGY-005`, `SCN-VCU-ENERGY-006` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-VCU-001 | SYS.1 | End-to-end pedal-to-MCU torque command latency <= 20 ms and step torque 90% response <= 50 ms under normal conditions *(illustrative)*; safe-state reaction within FTTI <= 50 ms *(illustrative)*. | Vehicle-level responsiveness and hazard timing. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-018`, `REQ-PWT-SAF-010`, `REQ-PWT-TRQ-010` | HIL timing trace, vehicle measurement | `SCN-VCU-TORQUE-001`, `SCN-VCU-TORQUE-007` |
| NFR-VCU-002 | SYS.2 / SWE.1 | Allocate 10 ms `Tq_Main`, `Ge_Main`, `En_Limits` and `Safety_Monitor` tasks, 20 ms `Th_Control`, 50 ms `En_Charging`, 100 ms energy state and 1 s range tasks with WCET budgets 2-5 ms *(illustrative)*; torque-path wake-to-ready <= 200 ms and full READY <= 1.2 s *(illustrative)*. | Deterministic scheduling and timing margin across cores/partitions. | ASIL D *(assumption)* / High | `REQ-VCU-TORQUE-018`, `REQ-VCU-ENERGY-014`, `REQ-VCU-THERMAL-016` | Timing analysis, HIL startup trace | `SCN-VCU-TORQUE-010`, `SCN-VCU-ENERGY-010` |
| NFR-VCU-003 | SWE.3 | Module budgets *(illustrative)*: `Tq_Main` WCET <= 5 ms / RAM <= 8 KB, `Safety_Monitor` WCET <= 2 ms, `Ge_Main` WCET <= 3 ms, `Th_Control` WCET <= 4 ms; ECU flash 8-16 MB, RAM 1-2 MB, all buffers statically sized. | Bounded resource use and freedom from interference. | ASIL D *(assumption)* / High | `REQ-VCU-TORQUE-008`, `REQ-VCU-GEAR-006`, `REQ-VCU-THERMAL-007` | WCET measurement, linker map review, MPU partition audit | `SCN-VCU-TORQUE-007` |
| NFR-VCU-004 | SWE.4 | No dynamic allocation, recursion or unbounded loops in ASIL D tasks; bounded loops, explicit initialization, U-suffixed constants, E2E/Dem guards and dual-inverted safety enables per MISRA C:2025 / CERT C *(assumption)*. | Static analysability and deterministic safety code. | ASIL D *(assumption)* / High | `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-016`, `REQ-VCU-GEAR-015` | Static analysis, MC/DC unit test, bit-flip fault injection | `SCN-VCU-TORQUE-007`, `SCN-VCU-GEAR-005` |
| NFR-VCU-005 | HWE / SWE.3 | ECU sleep quiescent current <= 1 mA at 12 V and 23 degC *(illustrative)* with wake on KL15, CAN/Ethernet/LIN, charger CP/PP, timer and BMS thermal alarm; run-mode logic 180-400 mA *(illustrative)*. | Low-voltage battery retention and defined wake behaviour. | QM / Medium | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-023` | Quiescent-current bench, sleep/wake HIL | `SCN-VCU-ENERGY-010`, `SCN-VCU-THERMAL-012` |
| NFR-VCU-006 | SYS.2 / SWE.1 | Provide staged degradation L1 derate, L2 limp-home, L3 no drive torque and L4 HV shutdown with driver warning and Dem freeze-frame storage; recovery requires hysteresis and valid E2E inputs *(assumption)*. | Availability balanced against safe-state persistence. | ASIL D *(assumption)* / High | `REQ-VCU-TORQUE-015`, `REQ-VCU-TORQUE-017`, `REQ-VCU-GEAR-013`, `REQ-VCU-THERMAL-013` | HIL degradation matrix, diagnostic tester check | `SCN-VCU-TORQUE-011`, `SCN-VCU-GEAR-011` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-VCU-001 | SYS.2 / SWE.2 | Transmit E2E-protected torque command to MCU/inverter every 10 ms on powertrain CAN FD per ISO 11898-1/2 with AUTOSAR E2E CRC, alive counter and data ID; supervise MCU actual torque and heartbeat with 50 ms timeout *(illustrative)*. | Detects corruption, loss, repetition and delay on the actuation path. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-007`, `REQ-VCU-TORQUE-011`, `REQ-VCU-TORQUE-014`, `IF-VCU-TORQUE-001`, `REQ-PWT-IF-001`, `REQ-BODY-SYS-021` | E2E conformance test, CAN FD fault injection | `SCN-VCU-TORQUE-006`, `SCN-VCU-TORQUE-007` |
| IF-VCU-002 | SYS.2 / SWE.2 | Receive BMS SOC, SOH, pack voltage/current, cell temperature, charge/discharge limits, isolation and contactor feedback on CAN FD with E2E and age checks; publish HV sequence and power limits at 10 ms *(illustrative)*. | Supplies validated battery envelope to torque and charging functions. | ASIL C/D *(assumption)* / High | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-013`, `IF-VCU-ENERGY-001`, `IF-VCU-ENERGY-013`, `REQ-PWT-BMS-001` | HIL BMS frame fault injection, E2E analysis | `SCN-VCU-ENERGY-004`, `SCN-VCU-ENERGY-008` |
| IF-VCU-003 | SYS.2 / SWE.2 | Acquire shift-by-wire selector via LIN or CAN FD (10 ms, 100 ms timeout illustrative), brake/discrete and redundant park-lock position feedback; publish gear/READY/park state with E2E and drive park-lock H-bridge or LIN actuator with current/force limiting. | Physically diverse inputs and guarded park-lock actuation. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-004`, `REQ-VCU-GEAR-008`, `REQ-VCU-GEAR-009`, `IF-VCU-GEAR-001`, `IF-VCU-GEAR-006`, `REQ-PWT-IF-002` | LIN/CAN fault injection, actuator rig | `SCN-VCU-GEAR-005`, `SCN-VCU-GEAR-006`, `SCN-VCU-GEAR-007` |
| IF-VCU-004 | SYS.2 / SWE.2 | Acquire coolant, ambient, cabin, evaporator and refrigerant sensors (analog/NTC, LIN or CAN) and BMS/MCU thermal frames (20 ms, 100 ms timeout illustrative); publish internal `ThermalLimit_t` to TORQUE and ENERGY via RTE/Ioc with validity and age flags at 20 ms. | Timely, validated derating propagation between SWCs. | ASIL C *(assumption)* / High | `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-009`, `IF-VCU-THERMAL-001`, `IF-VCU-THERMAL-012`, `REQ-PWT-IF-003` | Sensor open/short injection, cross-core age test | `SCN-VCU-THERMAL-001`, `SCN-VCU-THERMAL-009` |
| IF-VCU-005 | SYS.2 / SWE.1 | Support UDS ISO 14229-1 services 0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x29, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85 and 0x87 over CAN FD ISO-TP and DoIP, with Dem freeze frames for `DTC-VCU-TQ-001..006`, `DTC-VCU-EN-001..009`, `DTC-VCU-GR-001..004` and `DTC-VCU-TH-001..005` *(illustrative DTC numbers)*. | Standardised service and forensic fault reporting. | QM with safety interface / High | `REQ-VCU-TORQUE-015`, `REQ-VCU-ENERGY-016`, `REQ-VCU-GEAR-014`, `REQ-VCU-THERMAL-017`, `REQ-PWT-DIAG-001`, `REQ-PWT-DIAG-002`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | UDS conformance test, Dem freeze-frame audit | `SCN-VCU-TORQUE-013`, `SCN-VCU-ENERGY-012`, `SCN-VCU-GEAR-012` |
| IF-VCU-006 | SYS.2 / SWE.2 | Exchange ADAS longitudinal requests, remote gear/park requests, charging authentication and OTA transport over automotive Ethernet and CAN FD via gateway, with E2E and SecOC/MAC where required by the vehicle architecture *(assumption)*. | Protects safety-relevant network boundaries against spoofing. | Security + ASIL D *(assumption)* / High | `REQ-VCU-GEAR-015`, `REQ-VCU-ENERGY-017`, `IF-VCU-GEAR-012`, `REQ-PWT-SEC-002`, `REQ-PWT-CHG-020` | Bus fuzzing, replay injection, SecOC negative test | `SCN-VCU-GEAR-013`, `SCN-VCU-ENERGY-013` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-VCU-001 | SYS.1 | **Safety Goal SG-VCU-01:** Avoid unintended acceleration or unintended drive torque; FTTI <= 50 ms *(illustrative)*; safe state = torque command 0 Nm, torque enable off, independent safety enable de-asserted. | Severe hazard from torque exceeding arbitration demand. | ASIL D *(assumption)* / Critical | `SG-VCU-01`, `REQ-PWT-SAF-001`, `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-010` | HARA, FTA/FMEA, HIL torque fault injection | `SCN-VCU-TORQUE-007`, `SCN-PWT-SAF-001` |
| SF-VCU-002 | SYS.1 | **Safety Goal SG-VCU-02:** Avoid unintended vehicle movement from gear or park state; FTTI <= 50 ms torque disable and <= 500 ms park-lock confirmation *(illustrative)*; safe state = torque disabled, park lock commanded to safe state, gear function locked. | Wrong direction enable or park release can move the vehicle uncommanded. | ASIL C/D *(assumption)* / Critical | `SG-VCU-02`, `REQ-PWT-SHF-001`, `REQ-VCU-GEAR-006`, `REQ-VCU-GEAR-007` | HARA, FTA, HIL selector/park fault injection | `SCN-VCU-GEAR-004`, `SCN-VCU-GEAR-007` |
| SF-VCU-003 | SYS.1 | **Safety Goal SG-VCU-03:** Avoid HV exposure, overcharge and over-temperature; FTTI 50-100 ms *(illustrative)*; safe state = charging stopped, contactors requested open, HV not enabled, maximum safe cooling. | HVIL, isolation, weld, overcharge and thermal-runaway hazards. | ASIL C/D *(assumption)* / Critical | `SG-VCU-03`, `REQ-PWT-SAF-003`, `REQ-PWT-BMS-001`, `REQ-VCU-ENERGY-007`, `REQ-VCU-THERMAL-014` | HARA, FMEA, HIL HV/thermal fault injection | `SCN-VCU-ENERGY-005`, `SCN-VCU-THERMAL-011` |
| SF-VCU-004 | SYS.1 / SYS.2 | **Safety Goal SG-VCU-04:** Avoid uncontrolled loss of drive torque at speed; 100 ms derate notification *(illustrative)*; safe state = controlled limp-home/derate and driver warning, safe stop if capability is lost. | Abrupt torque loss from inverter or coolant failure. | ASIL B/C *(assumption)* / High | `SG-VCU-04`, `REQ-PWT-INV-010`, `REQ-VCU-TORQUE-017`, `REQ-VCU-THERMAL-013` | HARA, HIL derating and limp-home test | `SCN-VCU-TORQUE-011`, `SCN-VCU-THERMAL-004` |
| SF-VCU-005 | SYS.2 | **TSR and ASIL decomposition:** Decompose SG-VCU-01 illustratively into ASIL B(D) functional torque chain and ASIL B(D) independent monitoring chain on separate cores/MPU partitions, with diverse algorithms, separate safety output stage, lockstep, WdgM Level 3 question-and-answer and SBC window watchdog; DFA covers shared power, clock, pins and buses. | Single-fault tolerance and freedom from interference per ISO 26262 Parts 4/6/9. | ASIL D = B(D) + B(D) *(assumption)* / Critical | `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-010`, `REQ-PWT-SAF-002`, `REQ-PWT-SAF-003` | DFA/FMEA report, HIL single-fault injection | `SCN-VCU-TORQUE-007`, `SCN-VCU-TORQUE-010` |
| SF-VCU-006 | SWE.1 | **SSR:** Verify AUTOSAR E2E CRC/counter/data ID and age on torque command, pedal/ADAS/ESC requests, BMS state, selector and thermal frames; cross-check dual pedal channels, commanded vs actual torque and selector vs park feedback; on failure set Dem event, 0 Nm and safe torque-off. | Software-level detection of random hardware and communication faults. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-008`, `REQ-VCU-TORQUE-011`, `REQ-BODY-SYS-020` | SIL fault injection, E2E profile conformance test | `SCN-VCU-TORQUE-004`, `SCN-VCU-TORQUE-006`, `SCN-VCU-TORQUE-007` |
| SF-VCU-007 | SWE.3 | **Module safety mechanism:** Execute E2E and plausibility gates before arbitration and envelope limiting; run independent `VCU_SafetyMonitorRunnable` on the lockstep safety core to recalculate permissible torque and compare commanded/actual torque; force `VCU_STATE_SAFE_TORQUE` and report `DTC-VCU-TQ-001` *(illustrative)* on two consecutive deviations. | Deterministic safety gate independent of the functional chain. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-009`, `REQ-VCU-GEAR-006`, `REQ-VCU-ENERGY-007`, `REQ-VCU-THERMAL-014` | SIL/HIL integration fault injection, WdgM checkpoint test | `SCN-VCU-TORQUE-007`, `SCN-VCU-GEAR-008` |
| SF-VCU-008 | SWE.4 | **Code-level safety guard:** Store torque enable and park-release enable as dual-inverted bytes (`0xAAU` / `0x55U`, *(illustrative)*) and require complementarity plus valid E2E and thermal/energy/gear preconditions before commanding torque or releasing park lock; otherwise de-assert independent safety enable. | Detects stuck-at and single-bit corruption of safety enables. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-010`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-007` | Static analysis, bit-flip/stuck-at fault injection | `SCN-VCU-TORQUE-007`, `SCN-VCU-GEAR-007` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-VCU-001 | HWE.1 / HWE.2 | Provide a multicore lockstep-capable automotive MCU with HSM and external SBC/window watchdog with independent clock, voltage monitor, memory ECC/parity and MPU; route the independent safe torque-off enable through a CDD-controlled output stage separate from the application CAN path *(AURIX TC39x class illustrative, vendor claim)*. | Hardware basis for ASIL D decomposition and Level 3 monitoring. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-010`, `REQ-PWT-SAF-002`, `REQ-BODY-SYS-016` | Hardware bench fault injection, watchdog/supply dip test | `SCN-VCU-TORQUE-007`, `SCN-VCU-TORQUE-008` |
| HWE-VCU-002 | HWE.1 / HWE.3 | Provide dual-channel pedal acquisition, redundant brake switch input, discrete HVIL loop through HV connectors cross-checked with BMS HVIL status, precharge/contactor supervision interface, and 12 V KL30/KL15 supply monitoring per ISO 16750-2:2023. | Physically diverse inputs for torque, brake override and HV safety. | ASIL D *(assumption)* / High | `REQ-VCU-TORQUE-001`, `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-007`, `REQ-VCU-ENERGY-013`, `REQ-PWT-SAF-003`, `REQ-BODY-SYS-006` | Sensor open/short bench, HVIL injection, supply dip test | `SCN-VCU-TORQUE-004`, `SCN-VCU-ENERGY-005` |
| HWE-VCU-003 | HWE.1 / HWE.2 | Provide shift-by-wire selector interface (LIN/CAN FD), dual redundant park-lock position feedback channels and a separately fused park-lock H-bridge with current/force and duty-cycle limiting *(illustrative 5-15 A nominal, 20 A cutoff)* and fail-safe high-Z output on fault. | Safe mechanical park state without uncontrolled actuator torque. | ASIL D *(assumption)* / High | `REQ-VCU-GEAR-004`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-016`, `REQ-PWT-SHF-001` | Actuator rig current ramp, stall and feedback mismatch test | `SCN-VCU-GEAR-006`, `SCN-VCU-GEAR-007` |
| HWE-VCU-004 | HWE.1 / HWE.3 | Provide analog/NTC and LIN/CAN sensor inputs for coolant, refrigerant pressure, ambient and cabin, plus fail-safe PWM/H-bridge or LIN outputs for coolant pump, multi-way valve, fan, electric compressor and PTC heater, with over-current/over-temperature protection. | Enables thermal control and fail-safe cooling defaults. | ASIL B/C *(assumption)* / High | `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-002`, `REQ-VCU-THERMAL-010`, `REQ-VCU-THERMAL-011`, `REQ-VCU-THERMAL-013` | Sensor fault injection, actuator fail-safe bench | `SCN-VCU-THERMAL-002`, `SCN-VCU-THERMAL-004`, `SCN-VCU-THERMAL-005` |
| HWE-VCU-005 | HWE.3 | Operate within the powertrain environmental and EMC envelope *(illustrative -40 to +85 degC or +105 degC board rating, ISO 16750-2 / ISO 16750-4 / CISPR 25 / ISO 11452 levels per domain)* with CAN FD transceivers supporting partial networking and selective wake. | Avoids environmental or EMI-induced common-cause faults and battery drain. | QM with safety interface / High | `REQ-PWT-ENV-001`, `REQ-PWT-ENV-002`, `REQ-PWT-EMC-001`, `REQ-PWT-IF-002` | Thermal chamber, EMC immunity/emissions, sleep-current bench | `SCN-VCU-TORQUE-008`, `SCN-VCU-ENERGY-009` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-VCU-001 | SYS.1 | Deliver driver, brake-override and ADAS/ESC longitudinal intent as a bounded torque command while preventing unintended acceleration; safe state 0 Nm and independent safety enable off within 50 ms *(illustrative)*. | Vehicle-level torque function and ASIL D safety goal. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-010`, `REQ-PWT-TRQ-001`, `SG-VCU-01` | Vehicle test, HIL fault injection, HARA review | `SCN-VCU-TORQUE-001`, `SCN-VCU-TORQUE-007` |
| SYS1-VCU-002 | SYS.1 | Provide HV-ready, charging and regenerative capability only when HVIL, isolation, precharge, contactor feedback and BMS/thermal limits are valid; stop charging and isolate HV on fault. | Vehicle-level HV and energy safety intent. | ASIL C/D *(assumption)* / Critical | `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-007`, `REQ-VCU-ENERGY-010`, `SG-VCU-03` | HIL HV fault injection, vehicle charge test | `SCN-VCU-ENERGY-001`, `SCN-VCU-ENERGY-005` |
| SYS1-VCU-003 | SYS.1 | Confirm P/R/N/D and park-lock state before enabling drive torque, prevent unintended movement or direction change, and hold the vehicle in Park when stationary or powered off. | Vehicle-level gear and park intent. | ASIL C/D *(assumption)* / Critical | `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-012`, `SG-VCU-02` | Vehicle shift test, HIL interlock sweep | `SCN-VCU-GEAR-001`, `SCN-VCU-GEAR-003`, `SCN-VCU-GEAR-010` |
| SYS1-VCU-004 | SYS.1 | Maintain battery, e-drive and cabin temperatures within limits through staged torque/charge derating, fail-safe cooling defaults and driver warning; coordinate maximum safe cooling and torque inhibit on thermal-runaway alarm. | Vehicle-level thermal protection and availability. | ASIL B/C/D *(assumption)* / High | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014`, `SG-VCU-03`, `SG-VCU-04` | Vehicle thermal test, HIL runaway injection | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-011` |
| SYS2-VCU-001 | SYS.2 / SYS.3 | Allocate torque arbitration, envelope limiting, E2E command and dual-path monitoring to ECU-PTW-VCU across application core 1 and lockstep safety core 0; allocate pedal, brake, HVIL and chassis/ADAS CAN FD or Ethernet inputs and independent safety enable output; 10 ms cycle, FTTI <= 50 ms *(illustrative)*. | Concrete ECU/HW/SW allocation for the torque chain. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-009`, `REQ-PWT-SAF-002`, `REQ-BODY-SYS-021` | Architecture review, HIL timing and fault injection | `SCN-VCU-TORQUE-002`, `SCN-VCU-TORQUE-007` |
| SYS2-VCU-002 | SYS.2 / SYS.3 | Allocate BMS state acquisition, power/regen limit computation, HV precharge/contactor sequencing, charging coordination and 12 V DC-DC supervision to `SWC-VCU-ENERGY` on core 2, with E2E-protected CAN FD paths to BMS and OBC/SECC and discrete HVIL input; 10 ms limits, 50 ms charging, 50-100 ms HV FTTI *(illustrative)*. | Allocates energy/HV functions and safety timing to ECU elements. | ASIL C/D *(assumption)* / Critical | `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-013`, `REQ-PWT-BMS-001` | HIL limit matrix, HV precharge and weld test | `SCN-VCU-ENERGY-002`, `SCN-VCU-ENERGY-006` |
| SYS2-VCU-003 | SYS.2 / SYS.3 | Allocate gear selection, brake/accelerator/speed interlocks, park-lock control and shift plausibility monitoring to `SWC-VCU-GEAR` on core 3 plus safety-partition plausibility monitor; LIN/CAN selector, discrete/CAN brake and redundant park feedback; 10 ms tasks, 50 ms torque-disable FTTI *(illustrative)*. | Allocates shift-by-wire safety chain and independent monitor. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-006`, `REQ-VCU-GEAR-007`, `REQ-PWT-SHF-001` | HIL interlock and park-lock fault injection | `SCN-VCU-GEAR-003`, `SCN-VCU-GEAR-006` |
| SYS2-VCU-004 | SYS.2 / SYS.3 | Allocate thermal sensor acquisition, pump/valve/fan/compressor/PTC control and staged derating generation to `SWC-VCU-THERMAL` on core 4, publishing `ThermalLimit_t` via RTE/Ioc to `SWC-VCU-TORQUE` and `SWC-VCU-ENERGY`; 20 ms control, 100 ms derate notification *(illustrative)*. | Allocates thermal loops and limit propagation path. | ASIL B/C *(assumption)* / High | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014`, `REQ-PWT-THM-001` | HIL thermal stage and fail-safe test | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-004` |
| SYS2-VCU-005 | SYS.2 / SYS.3 | Partition Classic AUTOSAR across lockstep core 0 (safety), cores 1-4 (application SWCs), core 5 (communication and diagnostics) and HSM, with MPU/OS memory and timing protection, exclusive-area Ioc data consistency, global 20 ms torque latency and 50 ms safe-state reaction *(all illustrative)*. | System-level FFI, resource and timing decomposition. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-018`, `REQ-BODY-SYS-020`, `REQ-PWT-IF-001` | Timing analysis, MPU/Ioc audit, HIL end-to-end trace | `SCN-VCU-TORQUE-007`, `SCN-PWT-COM-001` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-VCU-001 | SWE.1 | `SWC-VCU-TORQUE` shall validate dual pedal channels, E2E/alive/age of ADAS and ESC requests, arbitrate by fixed priority, enforce the minimum torque envelope, transmit 10 ms E2E torque commands, compare commanded vs actual torque and cut torque on monitor trip. | Software requirements for the Level 1 functional torque path. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-008`, `REQ-VCU-TORQUE-011` | SIL requirements-based test, fault injection | `SCN-VCU-TORQUE-001`, `SCN-VCU-TORQUE-004`, `SCN-VCU-TORQUE-007` |
| SWE1-VCU-002 | SWE.1 | `SWC-VCU-ENERGY` shall validate BMS E2E and age, compute discharge/charge/regen limits from BMS, thermal and LV inputs, supervise HVIL, isolation, precharge and contactor feedback, coordinate AC/DC charging and stop charging with contactor-open request on fault. | Software requirements for HV, battery and charging safety. | ASIL C/D *(assumption)* / Critical | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-ENERGY-007`, `REQ-VCU-ENERGY-010` | SIL boundary test, HIL HV/charge fault injection | `SCN-VCU-ENERGY-004`, `SCN-VCU-ENERGY-005` |
| SWE1-VCU-003 | SWE.1 | `SWC-VCU-GEAR` shall debounce and validate selector requests, enforce brake/accelerator and speed interlocks, control and confirm park lock, independently check shift plausibility, publish E2E gear/READY state and disable torque enable on gear fault. | Software requirements for shift-by-wire and park safety. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-007`, `REQ-VCU-GEAR-010` | SIL state/interlock test, HIL actuator rig | `SCN-VCU-GEAR-003`, `SCN-VCU-GEAR-004`, `SCN-VCU-GEAR-007` |
| SWE1-VCU-004 | SWE.1 | `SWC-VCU-THERMAL` shall validate sensor and BMS/MCU thermal data, control pump/valve/fan/compressor/PTC within limits, generate staged derating limits with hysteresis, prioritise defrost and runaway alarms, and report Dem faults with freeze-frame data. | Software requirements for thermal protection and derating. | ASIL B/C *(assumption)* / High | `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014`, `REQ-VCU-THERMAL-017` | SIL derating curve test, HIL sensor/actuator fault injection | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-011` |
| SWE2-VCU-001 | SWE.2 | Partition Classic AUTOSAR into the four application SWCs plus `VCU_SafetyMonitorRunnable` in the safety partition, connected over RTE/VFB and Ioc to BSW Com/E2E/CanIf/CanTp/EthIf/DoIP/IoHwAb/Dem/Dcm/FiM/NvM/WdgM/EcuM and MCAL/CDD for independent safety enable, park-lock H-bridge and thermal failsafe PWM. | Enables ASIL decomposition, FFI and clear port ownership. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-009`, `REQ-VCU-GEAR-006`, `REQ-BODY-SYS-020`, `REQ-PWT-IF-001` | RTE integration test, ASIL/FFI architecture review | `SCN-VCU-TORQUE-007`, `SCN-VCU-GEAR-005` |
| SWE2-VCU-002 | SWE.2 | `SWC-VCU-TORQUE` provides `TorqueCommand_t` to MCU via Com/E2E and consumes `AccelStatus_t`, `BrakeStatus_t`, `PowerLimit_t`, `ThermalLimit_t`, `GearState_t` and `RemoteTorqueRequest_t` over RTE ports. | Defines functional SWC boundary and data flow. | ASIL D *(assumption)* / High | `IF-VCU-TORQUE-001`, `IF-VCU-ENERGY-013`, `IF-VCU-THERMAL-012`, `IF-VCU-GEAR-005` | VFB/RTE port integration test | `SCN-VCU-TORQUE-002`, `SCN-VCU-TORQUE-009` |
| SWE2-VCU-003 | SWE.2 | `SWC-VCU-ENERGY` and `SWC-VCU-GEAR` exchange `PowerLimit_t`, `HvSequence_t`, `GearState_t` and `ParkLockCommand_t` through RTE/Ioc with age/validity flags and E2E protection on external buses; safety-relevant cross-core data uses double buffering/seqlock *(assumption)*. | Prevents stale or torn cross-core safety data. | ASIL C/D *(assumption)* / High | `IF-VCU-ENERGY-013`, `IF-VCU-ENERGY-016`, `IF-VCU-GEAR-005`, `IF-VCU-GEAR-006` | Cross-core consistency and E2E conformance test | `SCN-VCU-ENERGY-008`, `SCN-VCU-GEAR-008` |
| SWE2-VCU-004 | SWE.2 | `SWC-VCU-THERMAL` consumes `BmsThermal_t`, `McuThermal_t`, `HvacRequest_t` and `ThermalRequest_t`, publishes `ThermalLimit_t` (20 ms) to TORQUE/ENERGY and drives actuator commands via IoHwAb/CDD with Dem diagnostics over RTE. | Separates QM comfort arbitration from ASIL derating output. | ASIL B/C *(assumption)* / High | `IF-VCU-THERMAL-002`, `IF-VCU-THERMAL-012`, `IF-VCU-THERMAL-016` | RTE integration test, timing/age injection | `SCN-VCU-THERMAL-001`, `SCN-VCU-THERMAL-009` |
| SWE3-VCU-001 | SWE.3 | `VCU_TorqueCoordRunnable()` (10 ms, core 1) implements pedal plausibility, priority arbitration, envelope limiting, rate limiting and E2E command preparation; `VCU_SafetyMonitorRunnable()` (10 ms, core 0) independently recalculates permissible torque and drives the safe-state gate; contract defines ports, internal data and return codes. | Detailed design of the ASIL D torque functional and monitoring modules. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-010` | Unit test, MC/DC, state-machine coverage | `SCN-VCU-TORQUE-002`, `SCN-VCU-TORQUE-007` |
| SWE3-VCU-002 | SWE.3 | `VCU_EnergyLimitRunnable()` (10 ms) and `VCU_ChargingRunnable()` (50 ms) hold validated BMS state in static structures, compute min-of-limits discharge/charge/regen envelopes, supervise HVIL/contactor feedback and run the HV/charge state machine with Dem reporting. | Detailed design of BMS-limit and HV sequencing modules. | ASIL C/D *(assumption)* / High | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-ENERGY-006` | Unit limit-matrix test, HIL state-machine test | `SCN-VCU-ENERGY-002`, `SCN-VCU-ENERGY-006` |
| SWE3-VCU-003 | SWE.3 | `VCU_GearInterlockRunnable()` and `VCU_ParkLockActuatorRunnable()` (10 ms) implement selector debounce, brake/accelerator/speed interlocks, park-lock current/time supervision and redundant feedback comparison; any non-OK return disables torque enable and commands safe park state. | Detailed design of the gear interlock and park-lock module. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-004`, `REQ-VCU-GEAR-007` | Unit interlock test, actuator rig timing test | `SCN-VCU-GEAR-003`, `SCN-VCU-GEAR-006` |
| SWE3-VCU-004 | SWE.3 | `VCU_ThermalDeratingRunnable()` (20 ms) implements static const derating lookup tables, temperature hysteresis, one-stage-per-100 ms rate limiting, fail-safe actuator defaults and BMS thermal-runaway coordination through RTE calls to ENERGY and TORQUE. | Detailed design of staged derating and fail-safe thermal module. | ASIL C *(assumption)* / High | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014` | Unit derating stage test, HIL fault injection | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-011` |
| SWE4-VCU-001 | SWE.4 | Torque code shall perform bounded plausibility checks, fixed-priority arbitration and min-of-envelope limiting with U-suffixed constants, static storage, E2E status check before actuation, Dem fault reporting and dual-inverted torque-enable bytes (`0xAAU`/`0x55U` illustrative) per MISRA C:2025 / CERT C. | Code-level realisation of torque arbitration and safety guard. | ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-010`, `REQ-VCU-TORQUE-016` | Static analysis, MC/DC unit test, bit-flip injection | `SCN-VCU-TORQUE-004`, `SCN-VCU-TORQUE-007` |
| SWE4-VCU-002 | SWE.4 | Energy code shall clamp discharge/charge/regen limits to non-negative static bounds after BMS E2E and age validation, force zero limits and charging stop on HVIL/isolation/timeout fault, and report Dem events without dynamic allocation. | Defensive limit computation prevents overflow and stale BMS data. | ASIL C/D *(assumption)* / High | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-ENERGY-007` | Static analysis, boundary/fault-injection unit test | `SCN-VCU-ENERGY-004`, `SCN-VCU-ENERGY-008` |
| SWE4-VCU-003 | SWE.4 | Gear code shall gate every range change on brake-applied/accel-released/speed-below-threshold checks, refuse park engagement above threshold, require dual-inverted park-release enable bytes and hold the last safe gear on selector E2E or plausibility failure with Dem reporting. | Code-level interlock against unintended movement. | ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-009` | Static analysis, MC/DC interlock test | `SCN-VCU-GEAR-004`, `SCN-VCU-GEAR-005` |
| SWE4-VCU-004 | SWE.4 | Thermal code shall index static const stage tables with explicitly clamped temperature indices, apply hysteresis and rate limiting, and cap derating to fail-safe values on sensor/actuator or network fault before publishing to TORQUE/ENERGY. | Avoids out-of-bounds table access and unsafe derating values. | ASIL C *(assumption)* / High | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-018` | Static analysis, boundary unit test, table-index injection | `SCN-VCU-THERMAL-003`, `SCN-VCU-THERMAL-009` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-VCU-001 | SYS.2 / SWE.1 | Verify bootloader, application and calibration integrity with HSM-based secure boot and checksums/signature at startup and before torque/HV enable; store keys in HSM-protected memory and lock production debug *(assumption)*. | Prevents tampering with torque maps, interlocks and limits. | Security + ASIL D *(assumption)* / Critical | `REQ-VCU-TORQUE-016`, `REQ-VCU-ENERGY-018`, `REQ-VCU-GEAR-015`, `REQ-VCU-THERMAL-018`, `REQ-PWT-SEC-001`, `REQ-BODY-SYS-016` | Boot integrity negative test, calibration tamper test | `SCN-VCU-TORQUE-013`, `SCN-VCU-ENERGY-012` |
| SEC-VCU-002 | SYS.2 / SWE.1 | Authenticate remote gear/park requests and charging-session authorisation (ISO 15118-20 / SECC context) with freshness/counter and SecOC/MAC where configured; reject stale, replayed or unauthenticated requests while keeping local ASIL D interlocks authoritative. | Protects external network boundaries under ISO/SAE 21434 and UNECE R155. | Security + ASIL D *(assumption)* / Critical | `REQ-VCU-GEAR-015`, `REQ-VCU-ENERGY-017`, `REQ-PWT-SEC-002`, `REQ-PWT-CHG-020` | Bus fuzzing, replay injection, TARA control audit | `SCN-VCU-GEAR-013`, `SCN-VCU-ENERGY-013` |
| SEC-VCU-003 | SYS.2 / SWE.1 | Gate protected UDS services (0x27 SecurityAccess or 0x29 Authentication, 0x2E, 0x2F, 0x31, 0x34-0x37) on rate limiting, safe vehicle state (Park, standstill, no torque/HV enable) and security-event logging; enforce firewall/TLS on DoIP. | Prevents workshop or remote misuse of actuator routines and flash. | Security (QM with safety interface) / High | `REQ-VCU-TORQUE-015`, `REQ-VCU-ENERGY-016`, `REQ-VCU-GEAR-014`, `REQ-VCU-THERMAL-017`, `REQ-PWT-DIAG-001` | UDS fuzzing, DoIP penetration test, log review | `SCN-VCU-TORQUE-013`, `SCN-VCU-GEAR-012` |
| SEC-VCU-004 | SYS.2 | Permit OTA/software update only in Park, standstill, HV open and charging-inactive safe state with HSM-verified signed package, A/B or rollback capability, RXSWIN reporting and post-update self-test; block activation on failed self-test. | UNECE R156 / ISO 24089 software-update engineering constraints. | Security (QM with safety constraints) / High | `REQ-VCU-TORQUE-016`, `REQ-VCU-ENERGY-018`, `REQ-PWT-SEC-001`, `REQ-PWT-DIAG-002`, `REQ-BODY-SYS-016` | Interrupted-update test, signature rejection, rollback test | `SCN-VCU-ENERGY-012`, `SCN-VCU-GEAR-012` |

## Level chains

Chain record index: `CH-ECU-VCU-001` (Functional / Algorithmic Chain), `CH-ECU-VCU-002` (Safety Chain), `CH-ECU-VCU-003` (Non-Functional / Interface Chain), `CH-ECU-VCU-004` (Hardware and Domain Chain), `CH-ECU-VCU-005`..`CH-ECU-VCU-008` (per-SWC chains).

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-VCU-001 | Record | ECU-level functional and algorithmic chain for ECU-PTW-VCU | `REQ-VCU-TORQUE-002`, `REQ-PWT-TRQ-001` | Requirements-based test and HIL |
| SYS.1 | SYS1-VCU-001 | Deliver bounded torque from driver/ADAS/ESC intent; prevent unintended acceleration within 50 ms FTTI *(illustrative)*. | `REQ-VCU-TORQUE-002`, `REQ-PWT-TRQ-001`, `SG-VCU-01` | Vehicle test, HARA/FTA review |
| SYS.2 | SYS2-VCU-001 | Allocate arbitration, envelope limiting, E2E command and dual-path monitor to ECU-PTW-VCU cores 1 and 0 with 10 ms cycle and independent safety enable. | `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-009`, `REQ-PWT-SAF-002` | Architecture review, HIL timing test |
| SWE.1 | SWE1-VCU-001 | Validate dual pedal channels and E2E of ADAS/ESC requests; arbitrate by fixed priority; enforce minimum envelope; cut torque on monitor trip. | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-008`, `REQ-VCU-TORQUE-011` | SIL requirements-based and fault-injection test |
| SWE.2 | SWE2-VCU-001 | Four application SWCs plus safety monitor over RTE/VFB and Ioc; BSW Com/E2E/Dem/WdgM and CDD safety output stage. | `REQ-VCU-TORQUE-009`, `IF-VCU-ENERGY-013`, `IF-VCU-THERMAL-012` | RTE integration test, FFI audit |
| SWE.3 | SWE3-VCU-001 | `VCU_TorqueCoordRunnable()` (10 ms) implements plausibility, priority arbitration, envelope and rate limiting; `VCU_SafetyMonitorRunnable()` recalculates permissible torque independently. | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-009` | Unit test, MC/DC, state coverage |
| SWE.4 | SWE4-VCU-001 | Bounded plausibility (`f32_DeltaPedal <= VCU_PEDAL_DELTA_PCT`), fixed priority selection, min-of-envelope clamp, E2E/Dem guards and dual-inverted torque enable. | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-010` | Static analysis, MC/DC, bit-flip injection |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-ECU-VCU-002 | Record | ECU-level ISO 26262 safety chain for SG-VCU-01..04 | `REQ-PWT-SAF-001`, `REQ-VCU-TORQUE-009` | HARA, FTA, HIL fault injection |
| SYS.1 | SF-VCU-001 | Safety Goal SG-VCU-01: avoid unintended acceleration; safe state 0 Nm and independent safety enable off. | ASIL D *(assumption)* / 50 ms *(illustrative)* | `SG-VCU-01`, `REQ-PWT-SAF-001`, `REQ-VCU-TORQUE-010` | HARA, FTA, HIL torque fault injection |
| SYS.2 | SF-VCU-005 | TSR: ASIL B(D) functional + ASIL B(D) monitoring decomposition, separate cores/MPU/safety output, lockstep and WdgM Level 3; DFA for shared elements. | ASIL B(D) + B(D) *(assumption)* / 50 ms *(illustrative)* | `REQ-VCU-TORQUE-009`, `REQ-PWT-SAF-002`, `REQ-PWT-SAF-003` | DFA/FMEA, HIL single-fault injection |
| SWE.1 | SF-VCU-006 | SSR: E2E CRC/counter/age on torque, pedal, ADAS/ESC, BMS, selector and thermal frames; pedal and commanded-vs-actual torque cross-checks with Dem reporting. | ASIL D *(assumption)* / within 50 ms FTTI | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-008`, `REQ-VCU-TORQUE-011` | SIL fault injection, E2E conformance test |
| SWE.3 | SF-VCU-007 | E2E and plausibility gates before arbitration; independent `VCU_SafetyMonitorRunnable` on lockstep core 0 forces `VCU_STATE_SAFE_TORQUE` after two consecutive deviations. | ASIL D *(assumption)* / 10 ms task *(illustrative)* | `REQ-VCU-TORQUE-009`, `REQ-VCU-GEAR-006`, `REQ-VCU-ENERGY-007` | SIL/HIL integration fault injection |
| SWE.4 | SF-VCU-008 | Dual-inverted torque and park-release enables (`0xAAU`/`0x55U`, *(illustrative)*) checked with E2E/thermal/energy/gear preconditions before actuation; else safe torque-off. | ASIL D *(assumption)* / before GPIO/CAN actuation | `REQ-VCU-TORQUE-010`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-007` | Static analysis, bit-flip/stuck-at injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-VCU-003 | Record | ECU-level timing, interface and resource chain | `REQ-VCU-TORQUE-018`, `REQ-PWT-IF-001` | Timing analysis and E2E conformance |
| SYS.1 | NFR-VCU-001 | Pedal-to-MCU latency <= 20 ms, 90% step torque response <= 50 ms, safe-state within 50 ms *(all illustrative)*. | `REQ-VCU-TORQUE-018`, `REQ-PWT-SAF-010` | HIL timing trace, vehicle measurement |
| SYS.2 | NFR-VCU-002 | 10 ms torque/gear/limits/monitor tasks, 20 ms thermal, 50 ms charging, WCET 2-5 ms, wake-to-ready <= 200 ms *(all illustrative)*. | `REQ-VCU-TORQUE-018`, `REQ-VCU-ENERGY-014`, `REQ-VCU-THERMAL-016` | Timing analysis, HIL startup trace |
| SWE.1 | IF-VCU-001 | 10 ms E2E-protected CAN FD torque command, 50 ms MCU heartbeat/actual-torque timeout, BMS/selector/thermal E2E and age checks *(illustrative)*. | `REQ-VCU-TORQUE-007`, `REQ-VCU-TORQUE-014`, `IF-VCU-TORQUE-001`, `REQ-PWT-IF-001` | E2E conformance, CAN FD fault injection |
| SWE.3 | NFR-VCU-003 | `Tq_Main` WCET <= 5 ms / RAM <= 8 KB, `Safety_Monitor` <= 2 ms, static buffers, Ioc double-buffering *(illustrative)*. | `REQ-VCU-TORQUE-008`, `REQ-VCU-GEAR-006`, `REQ-VCU-THERMAL-007` | WCET measurement, linker map review |
| SWE.4 | NFR-VCU-004 | Static allocation only, no recursion, bounded loops, explicit initialization, U suffixes and MISRA C:2025 / CERT C compliance *(assumption)*. | `REQ-VCU-TORQUE-016`, `REQ-VCU-GEAR-015`, `REQ-VCU-THERMAL-018` | Static analysis, MC/DC unit test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-ECU-VCU-004 | Record | ECU-level domain and hardware chain | `REQ-PWT-SAF-002`, `REQ-PWT-ENV-001` | Architecture review and hardware bench |
| DOM | DOM-VCU-001 | Vehicle/domain intent: bounded torque delivery with prevention of unintended acceleration, movement and HV exposure. | `REQ-PWT-TRQ-001`, `REQ-PWT-SAF-001`, `REQ-VCU-TORQUE-001` | HARA review, vehicle test |
| SYS.1 | SYS1-VCU-002 | HV-ready/charging/regen only when HVIL, isolation, precharge, contactor and BMS/thermal limits are valid; safe stop on fault. | `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-007`, `SG-VCU-03` | HIL HV fault injection |
| SYS.2 | SYS2-VCU-005 | Allocate lockstep core 0 safety, cores 1-4 SWCs, core 5 Com/Diag, HSM, MPU/Ioc isolation and independent safety output stage. | `REQ-VCU-TORQUE-009`, `REQ-BODY-SYS-020`, `REQ-PWT-SAF-002` | Architecture review, FFI/DFA audit |
| HWE.1 | HWE-VCU-001 | Lockstep MCU, HSM, SBC window watchdog with independent clock, voltage monitor, ECC/parity and CDD safe torque-off output *(illustrative MCU class, vendor claim)*. | `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-010`, `REQ-PWT-SAF-002` | Hardware bench watchdog/supply injection |
| HWE.2 | HWE-VCU-003 | Dual park-lock feedback and separately fused H-bridge with current/force limiting and fail-safe high-Z; dual-channel pedal acquisition. | `REQ-VCU-GEAR-004`, `REQ-VCU-GEAR-005`, `REQ-VCU-TORQUE-001` | Actuator rig, sensor open/short bench |
| HWE.3 | HWE-VCU-005 | Environmental/EMC envelope (ISO 16750-2, ISO 16750-4, CISPR 25, ISO 11452 levels illustrative), CAN FD partial networking and KL30/KL15 wake supply. | `REQ-PWT-ENV-001`, `REQ-PWT-ENV-002`, `REQ-PWT-EMC-001`, `REQ-PWT-IF-002` | Thermal chamber, EMC and sleep-current bench |

### Per-SWC Level Chains

#### CH-ECU-VCU-005 - SWC-VCU-TORQUE
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-VCU-001 | Bounded driver/ADAS/ESC torque with no unintended acceleration; 0 Nm safe state within 50 ms *(illustrative)*. | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-010`, `SG-VCU-01` | Vehicle test, HIL fault injection |
| SYS.2 | SYS2-VCU-001 | ECU-PTW-VCU 10 ms torque task + independent safety core; E2E CAN FD to MCU and independent safety enable; ASIL B(D) + B(D) *(assumption)*. | `REQ-VCU-TORQUE-007`, `REQ-VCU-TORQUE-009`, `REQ-PWT-SAF-002` | Architecture review, HIL timing test |
| HWE | HWE-VCU-001 | Lockstep MCU, SBC watchdog, dual-channel pedal input and CDD independent safety output stage *(illustrative)*. | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-009` | Bench fault injection, supply dip test |
| SWE.1 | SWE1-VCU-001 | Pedal plausibility, E2E/alive/age checks, priority arbitration, min envelope, actual-torque tracking and safe torque cut. | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-006`, `REQ-VCU-TORQUE-011` | SIL requirements and fault-injection test |
| SWE.2 | SWE2-VCU-002 | `SWC-VCU-TORQUE` over RTE ports for pedal, brake, ADAS/ESC, BMS limits, thermal limits and gear state; E2E and Dem via BSW. | `IF-VCU-TORQUE-001`, `IF-VCU-ENERGY-013`, `IF-VCU-THERMAL-012`, `IF-VCU-GEAR-005` | RTE/VFB integration test |
| SWE.3 | SWE3-VCU-001 | `VCU_TorqueCoordRunnable()` and `VCU_SafetyMonitorRunnable()` with static arbitration table, envelope struct and Dem error return codes. | `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-009`, `REQ-VCU-TORQUE-015` | Unit test, MC/DC, state coverage |
| SWE.4 | SWE4-VCU-001 | Bounded dual-pedal difference check, fixed priority cascade, min-of-envelope clamp, E2E/Dem guards and dual-inverted torque enable (`0xAAU`/`0x55U` illustrative). | `REQ-VCU-TORQUE-001`, `REQ-VCU-TORQUE-002`, `REQ-VCU-TORQUE-010` | Static analysis, bit-flip injection |

#### CH-ECU-VCU-006 - SWC-VCU-ENERGY
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-VCU-002 | HV-ready, charging and regen only with valid HVIL, isolation, precharge, contactors, BMS and thermal limits; stop HV on fault. | `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-007`, `SG-VCU-03` | HIL HV fault injection, vehicle charge test |
| SYS.2 | SYS2-VCU-002 | `SWC-VCU-ENERGY` on core 2, 10 ms limits / 50 ms charging, E2E CAN FD to BMS/OBC/SECC and discrete HVIL; 50-100 ms HV FTTI *(illustrative)*. | `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-006`, `REQ-PWT-BMS-001` | HIL limit matrix, precharge/weld test |
| HWE | HWE-VCU-002 | Discrete HVIL loop, KL30/KL15 supply monitor and CAN FD transceivers with partial networking *(illustrative)*. | `REQ-VCU-ENERGY-007`, `REQ-VCU-ENERGY-013`, `REQ-PWT-SAF-003` | HVIL injection, supply dip bench |
| SWE.1 | SWE1-VCU-002 | Validate BMS E2E/age, compute discharge/charge/regen limits, supervise HVIL/precharge/weld, coordinate charging and stop on fault. | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-003`, `REQ-VCU-ENERGY-010` | SIL boundary test, HIL fault injection |
| SWE.2 | SWE2-VCU-003 | RTE/Ioc `PowerLimit_t` and `HvSequence_t` ports with validity/age and E2E; double-buffered cross-core limit publication *(assumption)*. | `IF-VCU-ENERGY-013`, `IF-VCU-ENERGY-016` | Cross-core consistency test |
| SWE.3 | SWE3-VCU-002 | `VCU_EnergyLimitRunnable()` (10 ms) and `VCU_ChargingRunnable()` (50 ms) with static BMS-state struct, min-of-limits calculation and HV state machine. | `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-006`, `REQ-VCU-ENERGY-016` | Unit limit-matrix and state-machine test |
| SWE.4 | SWE4-VCU-002 | Clamp BMS-derived limits to static nonnegative bounds after E2E/age check; force zero discharge/charge/regen and charging stop on HVIL/isolation/timeout fault. | `REQ-VCU-ENERGY-001`, `REQ-VCU-ENERGY-002`, `REQ-VCU-ENERGY-007` | Static analysis, boundary/fault injection |

#### CH-ECU-VCU-007 - SWC-VCU-GEAR
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-VCU-003 | Confirm gear and park state before drive torque; prevent unintended movement; hold Park when stationary or powered off. | `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-012`, `SG-VCU-02` | Vehicle shift test, HIL interlock sweep |
| SYS.2 | SYS2-VCU-003 | `SWC-VCU-GEAR` on core 3 plus safety-partition plausibility monitor; selector LIN/CAN FD, brake and redundant park feedback; 50 ms torque-disable FTTI *(illustrative)*. | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-006`, `REQ-VCU-GEAR-007` | HIL selector/park fault injection |
| HWE | HWE-VCU-003 | Dual park-lock feedback, fused H-bridge with 5-15 A nominal / 20 A cutoff *(illustrative)* and fail-safe high-Z output. | `REQ-VCU-GEAR-004`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-016` | Actuator rig current ramp, stall test |
| SWE.1 | SWE1-VCU-003 | Selector debounce/plausibility, brake/accelerator/speed interlocks, park-lock command/feedback check, independent shift plausibility and torque disable on fault. | `REQ-VCU-GEAR-001`, `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-005`, `REQ-VCU-GEAR-007` | SIL interlock test, HIL rig |
| SWE.2 | SWE2-VCU-003 | E2E gear/READY state and `ParkLockCommand_t` via RTE/Ioc and CAN FD/LIN; authenticated remote gear request boundary. | `IF-VCU-GEAR-005`, `IF-VCU-GEAR-006`, `IF-VCU-GEAR-012` | E2E conformance, remote-request negative test |
| SWE.3 | SWE3-VCU-003 | `VCU_GearInterlockRunnable()` and `VCU_ParkLockActuatorRunnable()` (10 ms) with interlock gates, current/time supervision and Dem error return codes. | `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-004` | Unit interlock and transition coverage |
| SWE.4 | SWE4-VCU-003 | Brake/accel/under-speed gate on shift, park inhibit above 3 km/h *(illustrative)*, dual-inverted park-release enable, hold last safe gear on E2E/plausibility fault. | `REQ-VCU-GEAR-002`, `REQ-VCU-GEAR-003`, `REQ-VCU-GEAR-009` | Static analysis, MC/DC interlock test |

#### CH-ECU-VCU-008 - SWC-VCU-THERMAL
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-VCU-004 | Maintain battery/e-drive/cabin thermal limits through staged derating and fail-safe cooling; max safe cooling and torque inhibit on thermal runaway. | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014` | Vehicle thermal test, HIL runaway injection |
| SYS.2 | SYS2-VCU-004 | `SWC-VCU-THERMAL` on core 4, 20 ms control / 100 ms derate notification, `ThermalLimit_t` via RTE/Ioc to TORQUE and ENERGY *(illustrative)*. | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-012`, `REQ-PWT-THM-001` | HIL thermal stage test |
| HWE | HWE-VCU-004 | NTC/analog and LIN/CAN thermal sensors; fail-safe PWM/H-bridge or LIN outputs for pump, valve, fan, compressor and PTC with over-current protection. | `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-002`, `REQ-VCU-THERMAL-010` | Sensor/actuator fail-safe bench |
| SWE.1 | SWE1-VCU-004 | Sensor plausibility, bounded actuator control, staged derating with hysteresis, defrost priority, runaway coordination and Dem reporting. | `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-014` | SIL derating curve test, HIL fault injection |
| SWE.2 | SWE2-VCU-004 | `BmsThermal_t`, `McuThermal_t`, `HvacRequest_t` inputs; `ThermalLimit_t` and actuator command outputs via RTE/Ioc, IoHwAb/CDD and Dem. | `IF-VCU-THERMAL-002`, `IF-VCU-THERMAL-012`, `IF-VCU-THERMAL-016` | RTE integration and age-injection test |
| SWE.3 | SWE3-VCU-004 | `VCU_ThermalDeratingRunnable()` (20 ms) with static const stage table, hysteresis, one-stage-per-100 ms rate limit and fail-safe actuator defaults. | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-018` | Unit derating stage and table-boundary test |
| SWE.4 | SWE4-VCU-004 | Clamped lookup index into static const stage table, explicit hysteresis/rate limit and fail-safe cap on sensor/actuator/network fault before publishing limits. | `REQ-VCU-THERMAL-007`, `REQ-VCU-THERMAL-013`, `REQ-VCU-THERMAL-017` | Static analysis, boundary/index injection |

## Vehicle-to-Stack Context Diagram

`CH-ECU-VCU-009`: traces `DOM-VCU-001`, `SYS1-VCU-001..004`, `SYS2-VCU-001..005`, `SWE3-VCU-001..004` and `SWE4-VCU-001..004` from OEM/vehicle intent down to MISRA C:2025 guards.

```mermaid
flowchart TD
    DRV["Driver / Vehicle<br/>pedal, brake, selector, HV and cabin intent"] --> DOM["DOM / OEM intent<br/>bounded torque, no unintended movement or HV exposure"]
    DOM --> SYS1["SYS.1 Vehicle requirements<br/>SG-VCU-01 to SG-VCU-04 ASIL illustrative"]
    SYS1 --> SYS2["SYS.2 System allocation<br/>ECU-PTW-VCU CAN FD LIN Ethernet HW SW"]
    SYS2 --> HWE["HWE.1 to HWE.3<br/>lockstep MCU SBC HVIL pedal park lock thermal IO"]
    HWE --> SWE1["SWE.1 Software requirements<br/>REQ-VCU-TORQUE ENERGY GEAR THERMAL"]
    SWE1 --> SWE2["SWE.2 AUTOSAR architecture<br/>4 SWCs RTE VFB Ioc BSW CDD"]
    SWE2 --> SWE3["SWE.3 Module design<br/>torque energy gear thermal runnables"]
    SWE3 --> SWE4["SWE.4 Code-level guards<br/>E2E plausibility min-limits dual-inverted enables"]
```

## System Architecture Diagram

`CH-ECU-VCU-010`: traces `SYS2-VCU-001..005`, `HWE-VCU-001..005`, `IF-VCU-001..006` and `NFR-VCU-002` for the ECU, its network counterparts, power and safe-state path.

```mermaid
flowchart LR
    subgraph IN["Inputs and sensors"]
        PED["Dual-channel accelerator pedal"]
        BRK["Brake switch and ESC brake status"]
        SEL["Shift-by-wire selector"]
        HVIL["HVIL loop and crash input"]
        TSENS["Coolant ambient cabin refrigerant sensors"]
    end
    subgraph VCU["ECU-PTW-VCU Classic AUTOSAR"]
        TQ["SWC-VCU-TORQUE"]
        EN["SWC-VCU-ENERGY"]
        GE["SWC-VCU-GEAR"]
        TH["SWC-VCU-THERMAL"]
        MON["Independent safety monitor and CDD safe output"]
        PWR["SBC PMIC HSM KL30 KL15"]
    end
    subgraph BUS["Networks"]
        PFD["Powertrain CAN FD"]
        CFD["Chassis and ADAS CAN FD"]
        LIN["LIN sub-buses"]
        ETH["Automotive Ethernet and DoIP"]
    end
    subgraph PEER["Counterpart ECUs"]
        MCU["MCU traction inverter"]
        BMS["BMS"]
        OBC["OBC SECC EVSE"]
        ESC["ESC chassis"]
        ADAS["ADAS HPC"]
        BCM["BCM body HVAC"]
        TCU["TCU transmission"]
    end
    subgraph OUT["Actuators and safe-state path"]
        PL["Park lock H-bridge"]
        THACT["Pump valve fan compressor PTC"]
        STO["Independent safe torque-off to MCU"]
    end
    PED --> TQ
    BRK --> TQ
    BRK --> GE
    SEL --> LIN
    HVIL --> EN
    TSENS --> TH
    TQ --> PFD
    EN --> PFD
    GE --> PFD
    TH --> PFD
    ADAS --> CFD
    ESC --> CFD
    BCM --> CFD
    PFD <--> MCU
    PFD <--> BMS
    PFD <--> OBC
    PFD <--> TCU
    LIN <--> SEL
    LIN <--> PL
    LIN <--> THACT
    ETH <--> ADAS
    ETH <--> BCM
    TQ --> MON
    GE --> MON
    MON --> STO
    MON --> CDD["CDD actuator output stage"]
    CDD --> PL
    CDD --> THACT
    PWR --> MON
```

## Functional and Algorithmic Flow Diagram

`CH-ECU-VCU-011`: traces `ALG-VCU-001..008`, `SWE1-VCU-001..004` and `SF-VCU-006..007`, showing arbitration, plausibility, envelope limiting, energy/BMS limits, gear interlock, thermal derating and the safe-state branch with `DTC-VCU-TQ-002` *(illustrative)*.

```mermaid
flowchart TD
    START["10 ms torque cycle"] --> E2E["E2E CRC counter data ID and age check"]
    E2E -->|"invalid"| SAFE["Safe state: 0 Nm, enable off, Dem DTC"]
    E2E -->|"valid"| PED["Dual pedal channel plausibility and brake override"]
    PED -->|"divergence or brake conflict"| SAFE
    PED -->|"valid"| ARB{"Fixed priority arbitration<br/>ESC TCS then brake then ADAS then driver"}
    ARB --> ENV["Envelope min: BMS power, thermal derate, gear enable, speed limiter"]
    BMS["BMS E2E valid?"] -->|"no"| LIM["Conservative zero or reduced limits"]
    BMS -->|"yes"| LIM
    LIM --> ENV
    GEAR{"Gear interlock<br/>brake and accel and speed below threshold"}
    GEAR -->|"fail"| SAFE
    GEAR -->|"pass"| ENV
    TH["Thermal stage table and hysteresis"] --> ENV
    ENV --> RATE["Rate limit and monitor cross-check"]
    RATE -->|"deviation above threshold"| SAFE
    RATE -->|"within envelope"| CMD["E2E-protected 10 ms torque command to MCU"]
    SAFE --> DEM["Dem_SetEventStatus and freeze frame"]
    DEM --> REC["Recovery after valid E2E, hysteresis and standstill"]
```

## Interaction Sequence Diagram

`CH-ECU-VCU-009`: traces `ALG-VCU-002`, `SF-VCU-001`, `SF-VCU-007`, `SWE1-VCU-001`, `IF-VCU-001` and `DTC-VCU-TQ-002` *(illustrative)* with a torque-plausibility fault injection, safe-state entry and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant RTE as AUTOSAR RTE and E2E
    participant TQ as SWC-VCU-TORQUE
    participant MON as Safety Monitor
    participant MCU as MCU Inverter
    participant DEM as Dem / Tester
    DRV->>RTE: Dual pedal channels and brake status
    RTE->>TQ: Rte_Read with E2E check valid
    TQ->>TQ: Plausibility priority arbitration and envelope limiting
    TQ->>MCU: E2E torque command every 10 ms
    MCU-->>MON: Actual torque feedback and heartbeat
    DRV->>RTE: Fault injection pedal channel divergence above 5 pct
    RTE->>TQ: Invalid plausibility flag
    TQ->>MON: Request safe torque-off
    TQ->>MCU: 0 Nm and torque enable off
    MON->>MCU: De-assert independent safety enable
    TQ->>DEM: Dem_SetEventStatus DTC-VCU-TQ-002 failed
    DEM-->>DRV: Warning telltale and freeze frame
    DRV->>RTE: Pedal released and channels consistent for 500 ms
    RTE->>TQ: Valid plausibility restored
    TQ->>MON: Monitor re-arm after hysteresis
    TQ->>DEM: Dem_SetEventStatus passed
```

## SWC and Software Architecture Diagram

`CH-ECU-VCU-010`: traces `SWE2-VCU-001..004`, `SWE1-VCU-001..004` and `IF-VCU-001..006` for the Classic AUTOSAR layering, RTE/VFB, SWCs and safety partition.

```mermaid
flowchart TD
    subgraph APP["Application partition cores 1 to 4"]
        TQ["SWC-VCU-TORQUE<br/>TorqueCoordRunnable"]
        EN["SWC-VCU-ENERGY<br/>EnergyLimitRunnable ChargingRunnable"]
        GE["SWC-VCU-GEAR<br/>GearInterlockRunnable ParkLockActuatorRunnable"]
        TH["SWC-VCU-THERMAL<br/>ThermalDeratingRunnable"]
    end
    subgraph SAFE["Safety partition lockstep core 0"]
        MON["VCU_SafetyMonitorRunnable"]
        HVSEQ["HV and park lock safety sequencer"]
        WDG["WdgM Level 3 question and answer"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Rte_Read Rte_Write Ioc exclusive areas"]
    end
    subgraph BSW["AUTOSAR Classic BSW"]
        COM["Com PduR CanIf CanTp CanSM EthIf DoIP"]
        E2E["E2E protection library"]
        DIAG["Dcm Dem FiM NvM"]
        OS["AUTOSAR OS memory and timing protection"]
        IO["IoHwAb"]
    end
    subgraph HW["MCAL CDD and hardware"]
        CDD["CDD safety output stage park lock H-bridge thermal PWM"]
        HSM["HSM secure boot and crypto"]
        SBC["SBC window watchdog and voltage monitor"]
    end
    TQ --> PORTS
    EN --> PORTS
    GE --> PORTS
    TH --> PORTS
    PORTS --> COM
    PORTS --> DIAG
    COM --> E2E
    TQ --> MON
    GE --> MON
    MON --> CDD
    HVSEQ --> CDD
    WDG --> SBC
    DIAG --> IO
    HSM --> COM
    OS --> PORTS
```

## State Flow and State Machine

`CH-ECU-VCU-011`: traces `SYS1-VCU-001..004`, `ALG-VCU-001..008` and `SWE3-VCU-001..004`; vehicle power and drive-mode state machine with all operational, degraded and safe states (all speeds, timings and derate stages *(illustrative)*).

```mermaid
stateDiagram-v2
    [*] --> OFF_SLEEP
    OFF_SLEEP --> STANDBY: KL15 CAN LIN charger or timer wake
    STANDBY --> INIT_SELF_TEST: start or charge request
    INIT_SELF_TEST --> FAULT_LOCK: secure boot or BIST failure
    INIT_SELF_TEST --> READY: self-tests pass HVIL and precharge and Park valid
    READY --> DRIVE: valid shift request and all interlocks
    READY --> CHARGING: EVSE connected and Park confirmed
    READY --> THERMAL_PRECOND: schedule or plug-in preconditioning
    DRIVE --> LIMP_HOME: thermal stage or inverter derate or minor fault
    LIMP_HOME --> DRIVE: fault cleared with hysteresis
    DRIVE --> SAFE_TORQUE: monitor trip pedal plausibility E2E loss or crash
    LIMP_HOME --> SAFE_TORQUE: derate limit zero or cooling loss
    CHARGING --> LIMP_HOME: charge derate or thermal limit active
    CHARGING --> HV_SHUTDOWN: HVIL open isolation fault weld or runaway
    DRIVE --> HV_SHUTDOWN: HVIL open or isolation fault
    SAFE_TORQUE --> HV_SHUTDOWN: safe stop completed or HV fault
    SAFE_TORQUE --> READY: valid frames 500 ms standstill and hysteresis
    LIMP_HOME --> THERMAL_AFTERRUN: power off with cooling demand
    DRIVE --> THERMAL_AFTERRUN: power off with cooling demand
    THERMAL_AFTERRUN --> OFF_SLEEP: after-run complete and sleep allowed
    CHARGING --> STANDBY: charge complete or EVSE stop
    READY --> STANDBY: power off request
    READY --> SERVICE_FLASH: diagnostic session and safe preconditions
    SERVICE_FLASH --> INIT_SELF_TEST: signed update verified and reset
    FAULT_LOCK --> OFF_SLEEP: service clear and reset
```

## Module Design and Code-Level Design

`CH-ECU-VCU-009`: **SWE.3 module contract** traces `SWE3-VCU-001..004`, `NFR-VCU-003`, `IF-VCU-001..004` and `SF-VCU-007`; all budgets and port names *(illustrative)*.

| Field | Contract |
|---|---|
| Runnables and tasks | `VCU_TorqueCoordRunnable()` 10 ms core 1; `VCU_SafetyMonitorRunnable()` 10 ms lockstep core 0; `VCU_EnergyLimitRunnable()` 10 ms and `VCU_ChargingRunnable()` 50 ms core 2; `VCU_GearInterlockRunnable()` and `VCU_ParkLockActuatorRunnable()` 10 ms core 3; `VCU_ThermalDeratingRunnable()` 20 ms core 4 |
| Input ports | `Rte_Read_AccelChA_pct()`, `Rte_Read_AccelChB_pct()`, `Rte_Read_BrakeSts()`, `Rte_Read_VehSpd_kph()`, `Rte_Read_AdasTrqReq_Nm()`, `Rte_Read_EscTrqLim_Nm()`, `Rte_Read_BmsState()`, `Rte_Read_SelectorSts()`, `Rte_Read_ParkLockFdbk()`, `Rte_Read_ThermalSensors()`, `Rte_Read_McuActualTrq_Nm()`; E2E via `E2E_P01Check()` / `E2E_P11Check()` before use |
| Output ports | `Rte_Write_TorqueCmd_Nm()`, `Rte_Write_TorqueEnable()`, `Rte_Write_PowerLimit_kW()`, `Rte_Write_ThermalLimit_pct()`, `Rte_Write_ParkLockCmd()`, `Rte_Write_GearState()`, `VCU_SetIndependentSafetyEnable()`, `Dem_SetEventStatus()`, `WdgM_CheckpointReached()` |
| Internal data | Static file-scope `s_TorqueEnvelope_t`, `s_BmsLimits_t`, `s_GearInterlock_t`, `s_ThermalStage_t`; `u8_TorqueEnable`, `u8_TorqueEnableInv`, `u8_ParkReleaseEnable`, `u8_ParkReleaseEnableInv`; no heap allocation |
| Lookup tables | `t_ThermalDeratePct[]` and `t_TorqueMap[]` in `static const` flash section; writable calibration blocked by SEC-VCU-001 |
| Error handling and return codes | `E2E_P01_STATUS_OK` / `E2E_P01_STATUS_INVALID`; `VCU_RET_OK`, `VCU_RET_E2E_FAIL`, `VCU_RET_PEDAL_PLAUS`, `VCU_RET_INTERLOCK_FAIL`, `VCU_RET_BMS_INVALID`, `VCU_RET_THERMAL_FAULT`, `VCU_RET_MONITOR_TRIP`; any non-OK result forces `VCU_STATE_SAFE_TORQUE`, 0 Nm, safety enable off and Dem event |
| Budgets | `Tq_Main` WCET <= 5 ms / RAM <= 8 KB; `Safety_Monitor` WCET <= 2 ms; `Ge_Main` <= 3 ms; `Th_Control` <= 4 ms *(all illustrative)* |

**SWE.4 code-level pattern** (`SWE4-VCU-001..004`, MISRA C:2025 / CERT C; static allocation, E2E and Dem guards, dual-inverted safety storage; all thresholds and event names *(illustrative)*):

```c
/* Static allocation only; no malloc/free; bounded loops; explicit initialization */
#define VCU_PEDAL_DELTA_PCT_U8      (5U)
#define VCU_PARK_SPEED_KPH_U16      (30U)   /* 3.0 km/h in 0.1 km/h units */
#define VCU_TEMP_IDX_MAX_U8         (3U)
#define VCU_ENABLE_OK_U8            (0xAAU)
#define VCU_ENABLE_INV_U8           (0x55U)
#define VCU_DISABLE_OK_U8           (0x00U)
#define VCU_DISABLE_INV_U8          (0xFFU)
#define VCU_TORQUE_ZERO_S16         (0)
#define VCU_KW_TO_NM_S16            (10)

typedef enum
{
    VCU_STATE_SAFE_TORQUE = 0,
    VCU_STATE_READY = 1,
    VCU_STATE_DRIVE = 2,
    VCU_STATE_LIMP_HOME = 3
} VcuState_t;

typedef enum
{
    VCU_RET_OK = 0,
    VCU_RET_E2E_FAIL = 1,
    VCU_RET_PEDAL_PLAUS = 2,
    VCU_RET_INTERLOCK_FAIL = 3,
    VCU_RET_BMS_INVALID = 4,
    VCU_RET_MONITOR_TRIP = 5
} VcuRet_t;

/* Staged thermal derating table: stage 0..3, percent of nominal torque */
static const uint8 t_ThermalDeratePct_U8[4U] = { 100U, 70U, 40U, 0U };

static VcuState_t e_VcuState = VCU_STATE_SAFE_TORQUE;
static uint8 u8_TorqueEnable = VCU_DISABLE_OK_U8;
static uint8 u8_TorqueEnableInv = VCU_DISABLE_INV_U8;
static uint8 u8_ParkReleaseEnable = VCU_DISABLE_OK_U8;
static uint8 u8_ParkReleaseEnableInv = VCU_DISABLE_INV_U8;

static void VCU_EnterSafeTorque(VcuRet_t e_Reason)
{
    e_VcuState = VCU_STATE_SAFE_TORQUE;
    u8_TorqueEnable = VCU_DISABLE_OK_U8;
    u8_TorqueEnableInv = VCU_DISABLE_INV_U8;
    (void)Rte_Write_TorqueCmd_Nm(VCU_TORQUE_ZERO_S16);
    (void)VCU_SetIndependentSafetyEnable(0U);
    switch (e_Reason)
    {
        case VCU_RET_E2E_FAIL:
            (void)Dem_SetEventStatus(DTC_VCU_TQ_004, DEM_EVENT_STATUS_FAILED);
            break;
        case VCU_RET_PEDAL_PLAUS:
            (void)Dem_SetEventStatus(DTC_VCU_TQ_002, DEM_EVENT_STATUS_FAILED);
            break;
        case VCU_RET_MONITOR_TRIP:
            (void)Dem_SetEventStatus(DTC_VCU_TQ_001, DEM_EVENT_STATUS_FAILED);
            break;
        default:
            (void)Dem_SetEventStatus(DTC_VCU_TQ_001, DEM_EVENT_STATUS_FAILED);
            break;
    }
}

void VCU_TorqueCoordRunnable(void)
{
    uint8 u8_AccelA = 0U;
    uint8 u8_AccelB = 0U;
    uint8 u8_Brake = 0U;
    uint8 u8_GearD = 0U;
    uint16 u16_VehSpd_kph = 0U;
    int16 s16_DrvReq_Nm = VCU_TORQUE_ZERO_S16;
    int16 s16_EscLim_Nm = VCU_TORQUE_ZERO_S16;
    int16 s16_Arbitrated_Nm = VCU_TORQUE_ZERO_S16;
    int16 s16_BmsDischLim_kW = 0;
    int32 s32_EnvLim_Nm = 0;
    uint8 u8_ThermalStage = 0U;
    uint8 u8_BmsValid = 0U;
    VcuRet_t e_Ret = VCU_RET_OK;

    /* SF-VCU-006: E2E check before any actuation logic */
    if ((E2E_P01Check(&g_TqP01Cfg, &g_TqP01State) != E2E_P01_STATUS_OK) ||
        (E2E_P01Check(&g_BmsP01Cfg, &g_BmsP01State) != E2E_P01_STATUS_OK))
    {
        e_Ret = VCU_RET_E2E_FAIL;
    }
    else
    {
        (void)Rte_Read_AccelChA_pct(&u8_AccelA);
        (void)Rte_Read_AccelChB_pct(&u8_AccelB);
        (void)Rte_Read_BrakeSts(&u8_Brake);
        (void)Rte_Read_VehSpd_kph(&u16_VehSpd_kph);
        (void)Rte_Read_GearD(&u8_GearD);
        (void)Rte_Read_AdasTrqReq_Nm(&s16_DrvReq_Nm);
        (void)Rte_Read_EscTrqLim_Nm(&s16_EscLim_Nm);

        /* ALG-VCU-002: dual-channel pedal plausibility and brake override */
        if (((u8_AccelA > u8_AccelB) &&
             ((u8_AccelA - u8_AccelB) > VCU_PEDAL_DELTA_PCT_U8)) ||
            ((u8_AccelB > u8_AccelA) &&
             ((u8_AccelB - u8_AccelA) > VCU_PEDAL_DELTA_PCT_U8)))
        {
            e_Ret = VCU_RET_PEDAL_PLAUS;
        }
        else
        {
            /* ALG-VCU-001: fixed priority, negative ESC reduction wins */
            s16_Arbitrated_Nm = s16_DrvReq_Nm;
            if (s16_EscLim_Nm < s16_Arbitrated_Nm)
            {
                s16_Arbitrated_Nm = s16_EscLim_Nm;
            }
            if (u8_Brake != 0U)
            {
                s16_Arbitrated_Nm = VCU_TORQUE_ZERO_S16;
            }

            /* ALG-VCU-004 / SWE4-VCU-002: energy and BMS limit clamp */
            (void)Rte_Read_BmsDischLim_kW(&s16_BmsDischLim_kW);
            (void)Rte_Read_BmsValid(&u8_BmsValid);
            if ((u8_BmsValid == 0U) || (s16_BmsDischLim_kW < 0))
            {
                e_Ret = VCU_RET_BMS_INVALID;
            }
            else
            {
                s32_EnvLim_Nm = ((int32)s16_BmsDischLim_kW * (int32)VCU_KW_TO_NM_S16);

                /* SWE4-VCU-004: clamped index into static const thermal table */
                (void)Rte_Read_ThermalStage(&u8_ThermalStage);
                if (u8_ThermalStage > VCU_TEMP_IDX_MAX_U8)
                {
                    u8_ThermalStage = VCU_TEMP_IDX_MAX_U8;
                }
                s32_EnvLim_Nm = (s32_EnvLim_Nm *
                    (int32)t_ThermalDeratePct_U8[u8_ThermalStage]) / 100;

                /* ALG-VCU-003 / SWE4-VCU-003: envelope and gear interlock */
                if ((u8_GearD == 0U) ||
                    (s32_EnvLim_Nm <= (int32)VCU_TORQUE_ZERO_S16) ||
                    ((int32)s16_Arbitrated_Nm > s32_EnvLim_Nm))
                {
                    s16_Arbitrated_Nm = VCU_TORQUE_ZERO_S16;
                }
                if ((u16_VehSpd_kph > VCU_PARK_SPEED_KPH_U16) &&
                    (u8_ParkReleaseEnable == VCU_ENABLE_OK_U8))
                {
                    u8_ParkReleaseEnable = VCU_DISABLE_OK_U8;
                    u8_ParkReleaseEnableInv = VCU_DISABLE_INV_U8;
                    (void)Dem_SetEventStatus(DTC_VCU_GR_004, DEM_EVENT_STATUS_FAILED);
                }
            }
        }
    }

    if (e_Ret != VCU_RET_OK)
    {
        VCU_EnterSafeTorque(e_Ret);
    }
    else
    {
        /* SF-VCU-008: dual-inverted enable checked before actuation */
        if ((u8_ParkReleaseEnable == VCU_ENABLE_OK_U8) &&
            (u8_ParkReleaseEnableInv == VCU_ENABLE_INV_U8))
        {
            u8_TorqueEnable = VCU_ENABLE_OK_U8;
            u8_TorqueEnableInv = VCU_ENABLE_INV_U8;
            e_VcuState = VCU_STATE_DRIVE;
            (void)Rte_Write_TorqueCmd_Nm(s16_Arbitrated_Nm);
            (void)VCU_SetIndependentSafetyEnable(1U);
        }
        else
        {
            VCU_EnterSafeTorque(VCU_RET_INTERLOCK_FAIL);
        }
    }
    (void)WdgM_CheckpointReached(VCU_SE_ID, VCU_CP_TORQUE_MAIN);
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; the SWE.3 module-design / SWE.4 code-level split is this repository's documentation convention. | [Automotive SPICE](https://www.automotivespice.com/); [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard / (assumption) for level-label convention |
| ASIL is assigned by HARA; ISO 26262:2018 Parts 3, 6 and 9 govern safety goals, software safety mechanisms and ASIL decomposition / dependent failure analysis; the three-level E-Gas torque monitoring pattern is an established industry reference. | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas); [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard / Reference; ASIL D = B(D) + B(D) and all FTTIs are (assumption) / (illustrative) |
| ISO 21448:2022 addresses SOTIF for intended-functionality hazards such as pedal misapplication and ADAS requests, separately from ISO 26262. | [ISO 21448:2022](https://www.iso.org/standard/77490.html); [Reality-check sources](../../docs/reality-check/SOURCES.md) | Standard / Verified |
| ISO/SAE 21434:2021, UNECE R155/R156 and ISO 24089:2023 govern cybersecurity engineering, CSMS/SUMS and software-update engineering; an ECU is not itself "R155 certified". | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html); [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard / Verified |
| AUTOSAR Classic RTE/VFB, E2E library, WdgM, Dem/Dcm and NvM support safety communication, supervision and diagnostics; ISO 11898-1/2 CAN FD, ISO 17987 LIN, ISO 14229-1 UDS, ISO 15765-2 ISO-TP and ISO 13400-2 DoIP define the external interfaces. | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 15765-2:2024](https://www.iso.org/standard/84211.html); [ISO 13400-2:2019](https://www.iso.org/standard/74785.html); [Reality-check sources](../../docs/reality-check/SOURCES.md) | Standard / Verified |
| MISRA C:2025 and CERT C provide static-allocation, bounded-loop, explicit-initialisation and defensive-coding discipline. | [MISRA C:2025](https://misra.org.uk/product/misra-c2025/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) | Standard / (assumption) for project coding-policy scope |
| Infineon AURIX TC3x/TC4x class multicore lockstep MCUs with HSM are a candidate hardware baseline, not a selected part. | [Infineon AURIX TC3x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx); [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x); [VCU README](README.md) | Vendor claim / (assumption) |
| Supply and environmental behaviour follows ISO 16750-2:2023 and ISO 16750-4; 12 V sleep <= 1 mA, -40 to +85/+105 degC and CISPR 25 / ISO 11452 levels are engineering targets. | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [VCU working-concept](working-concept.md); [Powertrain README](../../book/02-domains/powertrain/README.md) | Standard for test method / (illustrative) for numeric targets |
| GB 38031-2025 thermal-runaway alarm timing is referenced as a China regulatory preview; exact alarm deadline and scope require confirmation against the published text. | [GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025); [Powertrain README](../../book/02-domains/powertrain/README.md) | Standard preview / (assumption) |
| All ASIL and FTTI values, torque/speed/temperature thresholds, 10 ms/20 ms/50 ms/100 ms periods, WCET/RAM budgets, DTC codes, pin/H-bridge currents and `0xAA`/`0x55` dual-inverted enables are project assumptions, not values fixed by standards. | [VCU README](README.md); [architecture](architecture.md); [working-concept](working-concept.md); [requirements-trace](requirements-trace.md); [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | (illustrative) / (assumption) |

## References
1. [Requirement Decomposition Standard - AutoEngResearch](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (repository baseline / Standard mapping).
2. [ECU-PTW-VCU README](README.md); [architecture](architecture.md); [working-concept](working-concept.md); [requirements-trace](requirements-trace.md) - accessed 2026-12-26 (canonical ECU IDs, interfaces, ASIL assumptions, thresholds).
3. [SWC-VCU-TORQUE](swcs/SWC-VCU-TORQUE.md); [SWC-VCU-ENERGY](swcs/SWC-VCU-ENERGY.md); [SWC-VCU-GEAR](swcs/SWC-VCU-GEAR.md); [SWC-VCU-THERMAL](swcs/SWC-VCU-THERMAL.md) - accessed 2026-12-26 (canonical `REQ-VCU-*` records and scenarios).
4. [Powertrain domain README](../../book/02-domains/powertrain/README.md); [Reality-check sources](../../docs/reality-check/SOURCES.md); [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26 (domain categories and verified source registry).
5. [Automotive SPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-26 (Standard).
6. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
7. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
8. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security-management-system); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25 (regulatory Standard).
9. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [AUTOSAR CP SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
10. [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 15765-2:2024](https://www.iso.org/standard/84211.html); [ISO 13400-2:2019](https://www.iso.org/standard/74785.html); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) - accessed 2026-12-25 (Standard).
11. [MISRA C:2025](https://misra.org.uk/product/misra-c2025/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (coding Standard).
12. [Infineon AURIX TC3x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx); [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x); [iso26262.academy E-Gas](https://iso26262.academy/features/concepts/e-gas) - accessed 2026-12-25 (Vendor claim / Reference).
13. [GB 38031-2025 preview](https://www.chinesestandard.net/PDF.aspx/GB38031-2025) - accessed 2026-12-26 (Standard preview / (assumption) pending published text).
