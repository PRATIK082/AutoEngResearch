# Level Chain - Electric Parking Brake (EPB) (Chassis / ESC-EPB)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Chassis domain / ESC-EPB ECU owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain record:** CH-CHAS-EPB-001 (flagship EPB worked exemplar)  
**Canonical anchors:** `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-005`, `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-003`  
**Normative basis:** [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025); domain baseline [Chassis domain README](../../02-domains/chassis/README.md) and [Reality-check sources](../../../docs/reality-check/SOURCES.md)

## 1. Feature scope and assumptions

This flagship exemplar expands the user's EPB example into an unbroken, bidirectional chain from vehicle intent (DOM / SYS.1) through ECU and hardware allocation (SYS.2 / HWE), software requirements and architecture (SWE.1 / SWE.2), module design (SWE.3) and code-level guards (SWE.4). The operational scope is static park apply and release from the driver's hardwired EPB switch at vehicle speed below 3 km/h *(illustrative)*, drive-away release, auto-reclamp, sleep/wake clamp retention, and driver/service diagnostics. Regulation context is UNECE R13-H 5.1.2.3 (20% gradient purely mechanical retention) and the 2026 amended 5.2.19.2 electrical-failure fallback (8% gradient or automatic apply when stationary), with the US FMVSS No. 135 note per NHTSA Interpretation 22597; both are summarised in [Chassis domain README](../../02-domains/chassis/README.md) and [Reality-check sources](../../../docs/reality-check/SOURCES.md).

**ASIL assumption:** this worked example takes ASIL D for the safety goal "Prevent unintended braking while driving at high speed", consistent with the ASIL D chassis safety posture (`StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002`). The canonical `REQ-CHASSIS-BRK-004` assigns ASIL B *(assumption)* to regulatory static hold and electrical-failure fallback; the higher ASIL D allocation here applies to the dynamic unintended-apply hazard and is explicitly an engineering *(assumption)* pending project HARA. All numeric thresholds, FTTI values, DTC event names, pin allocations, task periods, WCET/RAM budgets, switch debounce counts, motor current cut-off and hardware inhibit speed are *(illustrative)* or *(assumption)* unless marked as a cited regulatory requirement. Non-goals: dynamic emergency braking and ADAS/valet EPB arbitration are referenced at the interface boundary only. Per the repository convention in `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs; both are reported with their ASPICE 4.1 mapping so no process claim contradicts ASPICE.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-EPB-001 | DOM | The EPB shall hold the laden vehicle stationary on a 20% up or down gradient by a purely mechanical locking device (UNECE R13-H 5.1.2.3, Standard). | Statutory parking-hold performance independent of electrical energy. | ASIL B *(assumption; regulatory)* / High | `StR-CHASSIS-SAFE-002`, `REQ-CHASSIS-BRK-004` | Regulation review, laden gradient vehicle test | `SCN-CHASSIS-BRK-004` |
| DOM-EPB-002 | DOM | After an electrical failure in EPB control or wiring (excluding the energy supply), the EPB shall remain applicable from the driver's seat or apply automatically when stationary and hold on an 8% gradient (UNECE R13-H 5.2.19.2, 2026 amendment; Standard). | Safe behaviour after single E/E fault in the control path. | ASIL B *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Electrical fault injection plus 8% gradient test | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` |
| DOM-EPB-003 | DOM | OEM feature policy allocates EPB control to the ESC ECU (VDA 305-100 PBC library) or a stand-alone EPB ECU, with body/cockpit owning the switch and tell-tale and powertrain owning park-lock and drive-torque status *(assumption)*. | Fixes cross-domain ownership and prevents duplicated actuation authority. | QM / High | `StR-CHASSIS-PERF-001`, `REQ-CHASSIS-BRK-004` | Architecture review, interface control document audit | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-005` |
| DOM-EPB-004 | DOM | For US type approval, an EPB with purely mechanical retention is acceptable under FMVSS No. 135 per NHTSA Interpretation 22597 (Standard); the 8% electrical-failure fallback wording differs between R13-H and US rules. | Documents jurisdictional difference in fallback requirements. | QM / Medium | `StR-CHASSIS-SAFE-002`, `REQ-CHASSIS-BRK-004` | Regulatory gap review per market | `SCN-CHASSIS-BRK-004` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-EPB-001 | SWE.1 | Debounce the hardwired EPB switch for 50 ms using five 10 ms samples *(illustrative)*, verify VehSpd below 3.0 km/h *(illustrative)*, and set MotorCmd = CLAMP until MotorCurr reaches 18000 mA *(illustrative)*. | Deterministic, noise-immune apply with current-based clamp termination. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | SIL unit test, HIL current-ramp test | `SCN-CHASSIS-BRK-004` |
| ALG-EPB-002 | SWE.3 | The EPB state machine shall transition RELEASED -> CLAMPING -> CLAMPED, support drive-away release and auto-reclamp, and reject apply when speed or plausibility gates fail *(assumption)*. | Prevents actuator fighting and unintended apply/release. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` | State-machine coverage test, HIL sequence test | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` |
| ALG-EPB-003 | SWE.1 | Cross-check two redundant vehicle-speed estimates (CAN FD VehSpd and independent wheel-speed aggregation) within +/-2 km/h *(illustrative)*; a mismatch shall inhibit clamp and set Dem event `EVENT_SPD_PLAUS` *(illustrative)*. | Detects corrupted or stuck speed signals before actuation. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-BRK-001` | SIL fault injection, bus fault injection | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| ALG-EPB-004 | SWE.3 | Terminate CLAMP when MotorCurr >= 18000 mA *(illustrative)* or when the clamp-time supervision limit expires *(illustrative)*; de-energise the H-bridge and store clamp status in NvM. | Avoids motor stall damage and confirms mechanical self-locking retention. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-006` | Bench stall test, NvM power-cycle test | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-EPB-001 | SYS.1 | Complete mechanical clamp within 1.2 s of switch pull *(illustrative)* from the driver's perspective. | OEM customer response target for park actuation. | ASIL B *(assumption)* / High | `StR-CHASSIS-PERF-001`, `REQ-CHASSIS-BRK-004` | Vehicle timing measurement on 20% gradient | `SCN-CHASSIS-BRK-004` |
| NFR-EPB-002 | SYS.2 / SWE.1 | ECU wake-to-actuation <= 100 ms *(illustrative)* and mechanical clamp <= 1.1 s *(illustrative)*, leaving 100 ms *(illustrative)* margin against the SYS.1 target. | Allocates end-to-end timing budget across wake, CAN, software and motor. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` | HIL timing trace, bench motor-ramp timing | `SCN-CHASSIS-SYS-004` |
| NFR-EPB-003 | SWE.1 / SWE.3 | Schedule EPB_MainRunnable in a 10 ms OS task *(illustrative)*; CAN Rx timeout 50 ms *(illustrative)*; WCET <= 150 us and RAM <= 2 KB *(illustrative)*. | Deterministic real-time execution with bounded resource use. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | WCET measurement, linker map review, timeout injection | `SCN-CHASSIS-SYS-003` |
| NFR-EPB-004 | SWE.4 | Static allocation only (no malloc/free); lookup tables placed in a CONST flash section; bounded loops and explicit initialization per MISRA C:2025 / CERT C *(assumption)*. | Eliminates heap fragmentation and nondeterminism in safety code. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003` | Static analysis, linker map inspection, unit test | `SCN-CHASSIS-BRK-004` |
| NFR-EPB-005 | HWE / SWE.3 | Maintain low quiescent current in sleep while retaining EPB clamp state across sleep/wake *(assumption)* and tolerate cold-crank supply dips within the chassis envelope (`REQ-CHASSIS-SYS-008`). | Avoids battery drain and unintended release during voltage transients. | ASIL B *(assumption)* / Medium | `REQ-CHASSIS-SYS-003`, `REQ-CHASSIS-SYS-008` | Quiescent-current bench, supply-dip HIL | `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-004` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-EPB-001 | SYS.2 / HWE | Acquire the EPB switch via a hardwired dual-contact input *(illustrative pin allocation)* and receive wheel speeds and VehSpd on CAN FD at a 10 ms cycle *(illustrative)* per ISO 11898-1/2. | Independent hardwired driver path plus network dynamics signals. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-001` | HIL I/O test, CAN bus timing analysis | `SCN-CHASSIS-BRK-004` |
| IF-EPB-002 | SWE.1 / SWE.2 | Protect CAN speed signals with AUTOSAR E2E profile P01 (CRC, counter, data ID); discard data after a 50 ms Rx timeout *(illustrative)* and report `EVENT_SPD_PLAUS` *(illustrative DTC event)*. | Detects corruption, loss, delay and replay on the speed path. | ASIL D / High | `REQ-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-003` | AUTOSAR E2E bus fault injection (CRC, counter, timeout, replay) | `SCN-CHASSIS-SYS-003` |
| IF-EPB-003 | SWE.2 / SWE.3 | Expose RTE ports `Rte_Read_SwitchSts()`, `Rte_Read_VehSpd()`, `Rte_Read_MotorCurr()`, `Rte_Write_MotorCmd()`, plus `Dem_SetEventStatus()` and `WdgM_CheckpointReached()` *(illustrative port names)*. | Clean AUTOSAR SWC boundary for VFB integration and safety supervision. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-005` | RTE integration test, WdgM checkpoint audit | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-005` |
| IF-EPB-004 | SYS.2 / SWE.1 | Support UDS ISO 14229-1 services 0x10, 0x27 or 0x29, 0x19, 0x14 and 0x31 (EPB service mode and clamp calibration) only under standstill and authenticated safe-state interlocks; publish EPB status and tell-tale request to body/cockpit. | Prevents workshop or network misuse and supports regulated diagnostics. | QM with safety interface / High | `REQ-CHASSIS-SYS-004`, `REQ-CHASSIS-SYS-005`, `REQ-CDC-VSTATE-008` | UDS conformance test, fuzzing, HIL interlock test | `SCN-CHASSIS-SYS-005` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-EPB-001 | SYS.1 | **Safety Goal:** Prevent unintended braking while driving at high speed; FTTI <= 100 ms *(illustrative)*; safe state = EPB motor de-energised with H-bridge high-Z while vehicle is moving. | Unintended rear-axle lock at speed is a severe ASIL D hazard. | ASIL D *(assumption)* / Critical | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-BRK-004` | HARA, FTA, FMEA review, vehicle fault injection | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-003` |
| SF-EPB-002 | SYS.2 | **TSR:** Use dual-channel speed signals (CAN FD + redundant wheel-speed path) and a hardware-disable H-bridge gate if speed exceeds 10 km/h *(illustrative)* within FTTI <= 50 ms *(illustrative)*, independent of application software. | Single-fault tolerance and independent hardware safe-state path per ISO 26262 Part 4/5. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | HIL fault injection, hardware bench inhibit test, FTA | `SCN-CHASSIS-SYS-003`, `SCN-CHASSIS-SYS-002` |
| SF-EPB-003 | SWE.1 | **SSR:** Validate E2E CRC/counter on CAN speed and cross-check redundant wheel speeds within +/-2 km/h *(illustrative)*; on mismatch inhibit clamp and set `Dem_SetEventStatus(EVENT_SPD_PLAUS, FAILED)` *(illustrative event)*. | Prevents corrupted speed data from enabling a moving-vehicle clamp. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-002` | SIL fault injection, E2E profile error-detection analysis | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| SF-EPB-004 | SWE.3 | Execute `E2E_P01Check()` before `EPB_MainRunnable()`; set `EVENT_SPD_PLAUS` failed and force `EPB_STATE_SAFE` on mismatch; supervise program flow with WdgM. | Deterministic safety gate ahead of actuation logic. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | SIL integration fault injection, WdgM checkpoint test | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| SF-EPB-005 | SWE.4 | Store the clamp enable as dual-inverted bytes (`u8_ClampEnable = 0xAAU`, `u8_ClampEnableInv = 0x55U`, *(illustrative)*) and require both to be complementary before setting the H-bridge GPIO; enforce FFI from QM diagnostics. | Detects single-bit and stuck-at corruption of the actuation enable. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-005` | Static analysis, bit-flip/stuck-at fault injection | `SCN-CHASSIS-SYS-005` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-EPB-001 | HWE.1 | Provide an H-bridge MOSFET motor stage with an independent hardware inhibit gate driven by a speed comparator (> 10 km/h *(illustrative)*) and watchdog output; inhibit forces all bridge outputs to high-Z. | Provides a software-independent safe-state path. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-002` | Hardware bench fault injection, oscilloscope timing | `SCN-CHASSIS-SYS-003` |
| HWE-EPB-002 | HWE.1 / HWE.2 | Measure motor current via a low-side shunt and ADC with 18000 mA *(illustrative)* clamp cut-off, overcurrent and open-load diagnostics; mechanical self-locking spindle provides purely mechanical retention. | Enables current-controlled clamping and R13-H mechanical hold. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004` | Bench current ramp, stall and open-load injection, gradient test | `SCN-CHASSIS-BRK-004` |
| HWE-EPB-003 | HWE.2 | Use dual independent wheel-speed sensor channels (active Hall or magnetoresistive sensors, two-wire to ESC ECU) plus an E2E-protected CAN FD distribution of vehicle speed; four-wheel ABS sensing feeds the redundant estimate. | Supplies physically diverse speed evidence for plausibility. | ASIL D / High | `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-SYS-001`, `SCN-CHASSIS-BRK-001` | Sensor fault injection,CAN fault injection, HIL | `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-SYS-003` |
| HWE-EPB-004 | HWE.3 | Supervise the safety MCU with a hardware watchdog and lockstep core (AURIX TC3xx class, vendor claim in [Reality-check sources](../../../docs/reality-check/SOURCES.md)); monitor supply undervoltage and operate within the chassis environmental and EMC envelope (-40 degC to +125 degC *(illustrative)*, ISO 11452 / CISPR 25 levels per `REQ-CHASSIS-SYS-008`). | Detects timing/flow faults and environmental stress before unsafe actuation. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003`, `REQ-CHASSIS-SYS-008` | Watchdog injection, supply dip, EMC and thermal chamber | `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-BRK-002` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-EPB-001 | SYS.1 | Engage the parking brake when the driver pulls the EPB switch at vehicle speed below 3 km/h *(illustrative)* and hold the laden vehicle on a 20% gradient (UNECE R13-H 5.1.2.3, Standard). | Customer-visible EPB function and statutory hold. | ASIL B *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Vehicle test, gradient test, HMI check | `SCN-CHASSIS-BRK-004` |
| SYS1-EPB-002 | SYS.1 | Prevent unintended braking while driving at high speed (Safety Goal); warn the driver and store a DTC when the EPB safety path degrades. | Vehicle-level ASIL D hazard and driver notification. | ASIL D *(assumption)* / Critical | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-SYS-005` | HARA review, fault injection, tell-tale/DTC test | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-005` |
| SYS2-EPB-001 | SYS.2 | Read the hardwired switch and CAN wheel-speed, command the motor H-bridge until current reaches 18 A *(illustrative)*; allocate dual-channel speed signals, E2E protection, 10 ms scheduling and hardware-disable H-bridge above 10 km/h *(illustrative)* to the ESC/EPB ECU. | Concrete ECU/HW/SW allocation with independent safe-state gate. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | HIL test, FMEA/FTA, architecture review | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-003` |
| SYS2-EPB-002 | SYS.2 | Allocate wake-to-actuation <= 100 ms and mechanical clamp <= 1.1 s *(illustrative)*; on electrical control/wiring failure apply automatically when stationary or from the driver's seat on 8% gradient, and retain clamp through sleep/wake. | Timing decomposition and regulatory fallback in the system architecture. | ASIL B/D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` | HIL timing test, wiring fault injection, sleep/wake test | `SCN-CHASSIS-SYS-004`, `SCN-CHASSIS-BRK-004` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-EPB-001 | SWE.1 | Debounce switch 50 ms, check VehSpd below 3.0 km/h, set MotorCmd = CLAMP until MotorCurr >= 18000 mA *(all illustrative)*; reject apply on any speed or E2E failure. | Direct software decomposition of the SYS.1/SYS.2 functional chain. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | SIL test, requirements-based unit test | `SCN-CHASSIS-BRK-004` |
| SWE1-EPB-002 | SWE.1 | Validate E2E CRC/counter on CAN speed and cross-check redundant wheel speeds within +/-2 km/h *(illustrative)*; mismatch shall set `Dem_SetEventStatus(EVENT_SPD_PLAUS, FAILED)` and inhibit clamp. | Software safety requirement for corrupted or implausible speed. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-003` | SIL fault injection, E2E conformance test | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| SWE2-EPB-001 | SWE.2 | Partition AUTOSAR Classic SWCs into `EPB_SafetyMonitor`, `EPB_Ctrl` and `EPB_Diag` over the RTE/VFB, with BSW Com/E2E/Dem/Dcm/WdgM/NvM and MCAL Dio/Adc/CanIf/Pwm; 10 ms task *(illustrative)*. | Enables ASIL D / QM freedom from interference and clear port ownership. | ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | RTE integration test, ASIL decomposition review | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-005` |
| SWE3-EPB-001 | SWE.3 | `EPB_MainRunnable()` (10 ms task) calls `Rte_Read_SwitchSts()` and transitions `EPB_State` RELEASED -> CLAMPING; module contract defines ports, internal data, bounded error handling and return codes. | Detailed design of the nominal functional path. | ASIL D *(assumption)* / High | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Unit test, state-machine transition coverage | `SCN-CHASSIS-BRK-004` |
| SWE3-EPB-002 | SWE.3 | Call `E2E_P01Check()` before `EPB_MainRunnable()`; on mismatch set `Dem_SetEventStatus(EVENT_SPD_PLAUS, FAILED)` and command `EPB_STATE_SAFE`; independent safety monitor owns the hardware inhibit state. | Positions the safety gate ahead of application actuation logic. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-005` | SIL integration test, fault injection | `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-003` |
| SWE4-EPB-001 | SWE.4 | Implement `if ((u8_SwitchDebounceCnt >= 5U) && (u16_VehSpd_kph < 300U)) { e_EpbState = EPB_STATE_CLAMPING; }` with dual-inverted enable bytes checked before GPIO, static allocation only and CONST flash lookup tables (MISRA C:2025 / CERT C). | Code-level realisation of the functional guard and defensive storage. | ASIL D *(assumption)* / Critical | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-002` | Static analysis, MC/DC unit test, bit-flip injection | `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-005` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-EPB-001 | SYS.2 / SWE.1 | Protect EPB service release and caliper calibration with HSM-based secure boot and UDS SecurityAccess (0x27) or Authentication (0x29), session timeouts and lockout after repeated failures. | Diagnostic actuation is a direct attack surface under ISO/SAE 21434 and UNECE R155. | Security (QM with safety interface) / High | `StR-CHASSIS-SEC-001`, `REQ-CHASSIS-SYS-004` | Penetration test, UDS fuzzing, boot integrity test | `SCN-CHASSIS-SYS-005` |
| SEC-EPB-002 | SYS.2 / SWE.1 | Authenticate any remote or ADAS-originated EPB request with freshness/counter validation and E2E protection; reject stale, replayed or unauthenticated requests and keep the ASIL D standstill interlock authoritative. | Prevents spoofed release or unintended apply from network attackers. | Security + ASIL D *(assumption)* / High | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-STAB-001`, `SCN-CHASSIS-SYS-003` | Bus fuzzing, replay injection, HIL interlock test | `SCN-CHASSIS-SYS-003` |
| SEC-EPB-003 | SYS.2 | Permit OTA update of EPB/ESC software only in the stationary safe state (parked, EPB clamped, gear P) with verified signature, rollback and calibration retention; log security events. | UNECE R156 / ISO 24089 safe update and recovery. | Security (QM with safety constraints) / High | `StR-CHASSIS-SVC-001`, `REQ-CHASSIS-SYS-007`, `REQ-CDC-VSTATE-008` | Interrupted-update test, signature rejection, audit log review | `SCN-CHASSIS-SYS-006` |

## Level chains

Chain record index: `CH-CHAS-EPB-001` (Functional / Algorithmic Chain), `CH-CHAS-EPB-002` (Safety Chain), `CH-CHAS-EPB-003` (Non-Functional / Interface Chain), `CH-CHAS-EPB-004` (Hardware and Domain Chain).

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-CHAS-EPB-001 | Record | Chain record for nominal EPB functional and algorithmic decomposition | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Bidirectional trace review |
| SYS.1 | SYS1-EPB-001 | Engage parking brake when driver pulls EPB switch at vehicle speed below 3 km/h *(illustrative)*; mechanical hold on 20% gradient (Standard). | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Vehicle gradient and HMI test |
| SYS.2 | SYS2-EPB-001 | Read hardwired switch + CAN wheel-speed, command motor H-bridge until current reaches 18 A *(illustrative)*. | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-001` | HIL test, bench current ramp |
| SWE.1 | SWE1-EPB-001 | Debounce switch 50 ms, check VehSpd below 3.0 km/h, set MotorCmd = CLAMP until MotorCurr >= 18000 mA *(illustrative)*. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | SIL / requirements-based unit test |
| SWE.3 | SWE3-EPB-001 | `EPB_MainRunnable()` (10 ms task) calls `Rte_Read_SwitchSts()` and transitions `EPB_State` RELEASED -> CLAMPING *(illustrative)*. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Unit test, state-machine coverage |
| SWE.4 | SWE4-EPB-001 | `if ((u8_SwitchDebounceCnt >= 5U) && (u16_VehSpd_kph < 300U)) { e_EpbState = EPB_STATE_CLAMPING; }` *(illustrative thresholds)*. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Static analysis, MC/DC unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-CHAS-EPB-002 | Record | Chain record for ISO 26262 ASIL D safety goal to code guard decomposition | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-SYS-001` | HARA / FTA / FMEA review |
| SYS.1 | SF-EPB-001 | Safety Goal: Prevent unintended braking while driving at high speed; safe state = H-bridge high-Z while moving. | ASIL D *(assumption)* / FTTI <= 100 ms *(illustrative)* | `StR-CHASSIS-SAFE-001`, `REQ-CHASSIS-BRK-004` | HARA / FTA / FMEA review, vehicle fault injection |
| SYS.2 | SF-EPB-002 | TSR: dual-channel speed signals + hardware-disable H-bridge if speed exceeds 10 km/h *(illustrative)*, independent of application software. | ASIL D *(assumption)* / FTTI <= 50 ms *(illustrative)* | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | HIL fault injection, hardware inhibit bench test |
| SWE.1 | SF-EPB-003 | SSR: E2E CRC/counter on CAN speed + cross-check redundant wheel speeds within +/-2 km/h *(illustrative)*. | ASIL D *(assumption)* / within SYS.2 FTTI | `REQ-CHASSIS-SYS-001`, `SCN-CHASSIS-SYS-003` | SIL fault injection, E2E analysis |
| SWE.3 | SF-EPB-004 | `E2E_P01Check()` before `EPB_MainRunnable()`, mismatch sets `Dem_SetEventStatus(EVENT_SPD_PLAUS, FAILED)` *(illustrative event)* and forces `EPB_STATE_SAFE`. | ASIL D *(assumption)* / within 10 ms task *(illustrative)* | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-005` | SIL integration fault injection, WdgM checkpoint test |
| SWE.4 | SF-EPB-005 | Dual-inverted boolean storage (`u8_ClampEnable = 0xAA`, `u8_ClampEnableInv = 0x55`, *(illustrative)*) checked before setting GPIO. | ASIL D *(assumption)* / before GPIO transition | `REQ-CHASSIS-SYS-002`, `SCN-CHASSIS-SYS-005` | Static analysis, bit-flip fault injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-CHAS-EPB-003 | Record | Chain record for timing, resource and signal interface decomposition | `StR-CHASSIS-PERF-001`, `REQ-CHASSIS-SYS-001` | Timing analysis / interface review |
| SYS.1 | NFR-EPB-001 | Clamp within 1.2 s of switch pull *(illustrative)*. | `StR-CHASSIS-PERF-001`, `REQ-CHASSIS-BRK-004` | Vehicle timing test |
| SYS.2 | NFR-EPB-002 | ECU wake-to-actuation <= 100 ms, mechanical clamp <= 1.1 s *(illustrative)*. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004` | HIL / bench timing trace |
| SWE.1 | NFR-EPB-003 | 10 ms OS task, CAN Rx timeout 50 ms *(illustrative)*, E2E P01 CRC/counter on speed. | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Schedule analysis, timeout and E2E injection |
| SWE.3 | NFR-EPB-004 | `EPB_MainRunnable` WCET <= 150 us, RAM <= 2 KB *(illustrative)*; RTE port contract and Dem interface. | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-005` | WCET measurement, map file review, RTE test |
| SWE.4 | NFR-EPB-005 | Static allocation only (no malloc), lookup tables in CONST flash section *(assumption)*. | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003` | Static analysis, linker map inspection |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-CHAS-EPB-004 | Record | Chain record for domain, regulation and hardware allocation | `StR-CHASSIS-SAFE-002`, `REQ-CHASSIS-SYS-002` | Regulation and architecture review |
| DOM | DOM-EPB-001 | OEM/regulatory context: UNECE R13-H 5.1.2.3 (20% gradient mechanical hold), 5.2.19.2 (8% fallback), FMVSS 135 note. | `StR-CHASSIS-SAFE-002`, `REQ-CHASSIS-BRK-004` | Regulation review, gradient vehicle test |
| SYS.1 | SYS1-EPB-001 | Vehicle-level EPB apply below 3 km/h *(illustrative)* and park hold. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Vehicle test |
| SYS.2 | SYS2-EPB-002 | Allocate H-bridge, motor current shunt, dual wheel-speed sensors, hardware inhibit gate and watchdog to ESC/EPB ECU. | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-SYS-002` | Architecture review, FMEA/FTA |
| HWE.1 | HWE-EPB-001 | H-bridge with independent hardware-disable gate above 10 km/h *(illustrative)* and high-Z safe-state path. | `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SYS-002` | HW bench fault injection |
| HWE.2 | HWE-EPB-002 | Motor current shunt and ADC terminating CLAMP at 18000 mA *(illustrative)*; self-locking spindle. | `REQ-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-004` | Bench current ramp, gradient test |
| HWE.3 | HWE-EPB-004 | Dual wheel-speed sensor channels, hardware watchdog, supply monitor and environmental/EMC envelope. | `REQ-CHASSIS-SYS-002`, `REQ-CHASSIS-SYS-003`, `REQ-CHASSIS-SYS-008` | Sensor/WDI injection, EMC and thermal tests |

## Vehicle-to-Stack Context Diagram

Traces `DOM-EPB-001`, `SYS1-EPB-001`, `SYS2-EPB-001`, `SWE3-EPB-001` and `SWE4-EPB-001` from OEM intent down to the code guard.

```mermaid
flowchart TD
    DRV["Driver / Vehicle<br/>EPB switch and road gradient"] --> DOM["DOM / OEM intent<br/>R13-H hold and no unintended braking"]
    DOM --> SYS1["SYS.1 Vehicle requirement<br/>apply below 3 km/h illustrative"]
    SYS1 --> SYS2["SYS.2 System allocation<br/>ESC-EPB ECU sensor and H-bridge"]
    SYS2 --> HWE["HWE Hardware<br/>H-bridge shunt inhibit gate watchdog"]
    SYS2 --> SWE1["SWE.1 Software requirements<br/>debounce speed gate E2E"]
    SWE1 --> SWE2["SWE.2 AUTOSAR RTE and VFB<br/>SWCs and 10 ms task"]
    SWE2 --> SWE3["SWE.3 Module design<br/>EPB_MainRunnable state machine"]
    SWE3 --> SWE4["SWE.4 Code guards<br/>dual-inverted enable static storage"]
    HWE --> ACT["EPB caliper motor<br/>mechanical self-locking retention"]
```

## System Architecture Diagram

Traces `SYS2-EPB-001`, `SF-EPB-002`, `HWE-EPB-001`, `HWE-EPB-002`, `HWE-EPB-003` and `HWE-EPB-004`, including the safe-state hardware path that bypasses application software.

```mermaid
flowchart LR
    SW["Hardwired EPB switch<br/>dual contact illustrative"] --> ECU["ESC-EPB ECU<br/>safety MCU and H-bridge"]
    WS1["Wheel-speed channel A<br/>active sensor"] --> ECU
    WS2["Wheel-speed channel B<br/>independent sensor"] --> ECU
    CAN["CAN FD vehicle bus<br/>VehSpd and wheel speeds E2E P01"] --> ECU
    ECU --> SH["Current shunt and ADC<br/>18000 mA cut-off illustrative"]
    SH --> MOT["EPB motor gear unit<br/>caliper clamp"]
    ECU --> HB["H-bridge power stage<br/>CLAMP RELEASE HIGH-Z"]
    HB --> MOT
    SPD["Speed comparator above 10 km/h illustrative"] --> INH["Hardware inhibit gate"]
    WDG["Hardware watchdog and supply monitor"] --> INH
    INH -->|"inhibit active"| HB
    INH -->|"safe state"| SAFE["H-bridge high-Z<br/>no clamp while moving"]
    ECU --> DEM["Dem and Dcm<br/>EVENT_SPD_PLAUS DTC"]
    DEM --> TEL["Body cockpit HMI<br/>EPB tell-tale"]
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-EPB-001`, `ALG-EPB-002`, `ALG-EPB-003`, `SWE1-EPB-001`, `SWE1-EPB-002` and `SF-EPB-003`, with decision gates and safe-state branch.

```mermaid
flowchart TD
    START["10 ms EPB task<br/>Rte_Read_SwitchSts"] --> E2E["E2E_P01Check on CAN speed<br/>CRC and counter"]
    E2E -->|"invalid"| SAFE["EPB_STATE_SAFE<br/>inhibit clamp"]
    SAFE --> DEM["Dem_SetEventStatus<br/>EVENT_SPD_PLAUS FAILED"]
    E2E -->|"valid"| PL["Cross-check redundant wheel speeds<br/>within +/-2 km/h illustrative"]
    PL -->|"mismatch"| SAFE
    PL -->|"plausible"| DB["Switch debounce counter<br/>50 ms or five 10 ms cycles illustrative"]
    DB -->|"below five"| IDLE["Keep RELEASED state"]
    DB -->|"at least five"| SPD{"VehSpd below 3.0 km/h illustrative"}
    SPD -->|"no"| INH["Hardware inhibit active<br/>speed above threshold"]
    SPD -->|"yes"| EN["Check dual-inverted enable<br/>0xAA and 0x55 illustrative"]
    EN -->|"corrupt"| SAFE
    EN -->|"valid"| CLAMP["EPB_STATE_CLAMPING<br/>MotorCmd equals CLAMP"]
    CLAMP --> CUR{"MotorCurr at least 18000 mA illustrative"}
    CUR -->|"no and within clamp timeout"| CLAMP
    CUR -->|"yes"| HOLD["EPB_STATE_CLAMPED<br/>H-bridge off mechanical hold"]
    CUR -->|"timeout or overcurrent"| SAFE
```

## Interaction Sequence Diagram

Traces `SF-EPB-003`, `SF-EPB-004`, `IF-EPB-002`, `IF-EPB-004` and `SWE3-EPB-002`, including CRC fault injection and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant VEH as Vehicle CAN FD
    participant ECU as ESC-EPB ECU
    participant SWC as EPB_RTE and SWC
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>ECU: Pull EPB switch hardwired
    VEH->>ECU: VehSpd and wheel speeds with E2E P01
    ECU->>SWC: E2E_P01Check before EPB_MainRunnable
    alt CRC or counter fault injected
        ECU->>SWC: Mark speed invalid and inhibit clamp
        SWC->>DEM: Dem_SetEventStatus EVENT_SPD_PLAUS FAILED
        ECU->>ECU: Hardware inhibit gate forces H-bridge high-Z
        DEM->>TST: UDS 0x19 returns DTC and snapshot
    else Speed valid and below 3 km/h illustrative
        SWC->>SWC: Debounce 50 ms and check dual-inverted enable
        SWC->>ECU: MotorCmd CLAMP with dual-inverted enable bytes
        ECU->>ECU: Drive H-bridge until MotorCurr 18000 mA illustrative
        ECU-->>DRV: EPB clamp confirmed and tell-tale updated
    end
    TST->>ECU: UDS 0x27 or 0x29 then 0x31 service mode
    ECU->>ECU: Reject unless standstill and authenticated
    VEH->>ECU: Valid speed frames restored
    ECU->>DEM: Healing check and DTC status update
```

## SWC and Software Architecture Diagram

Traces `SWE2-EPB-001`, `IF-EPB-003` and `SF-EPB-004` on AUTOSAR Classic Platform.

```mermaid
flowchart TD
    subgraph APP["Application Layer ASIL D and QM partition"]
        MON["EPB_SafetyMonitor SWC<br/>E2E check plausibility inhibit"]
        CTRL["EPB_Ctrl SWC<br/>EPB_MainRunnable state machine"]
        DIAG["EPB_Diag SWC QM<br/>DCM adapter tell-tale NvM"]
    end
    APP --> RTE["AUTOSAR RTE and VFB<br/>Rte_Read_SwitchSts Rte_Write_MotorCmd"]
    RTE --> BSW["BSW<br/>Com E2E Dem Dcm WdgM EcuM NvM"]
    BSW --> MCAL["MCAL<br/>Dio Adc Pwm CanIf WdgIf"]
    MCAL --> HW["ECU Hardware<br/>H-bridge shunt inhibit gate watchdog"]
    MON -->|"safety inhibit"| RTE
    CTRL -->|"MotorCmd CLAMP"| RTE
    DIAG -->|"Dem event status"| RTE
```

## State Flow and State Machine

Traces `ALG-EPB-002`, `SWE3-EPB-001`, `SF-EPB-001` and `DOM-EPB-002`; states and guard values are *(illustrative)* unless regulatory.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> RELEASED: self test passed and speed plausible
    INIT --> FAULT_SAFE: E2E or watchdog fault
    RELEASED --> CLAMPING: switch debounce 50 ms and VehSpd below 3 kph
    CLAMPING --> CLAMPED: MotorCurr at least 18000 mA
    CLAMPING --> FAULT_SAFE: timeout or overcurrent or speed above 10 kph
    CLAMPED --> RELEASING: switch release request and standstill
    CLAMPED --> CLAMPED: sleep wake retain mechanical clamp
    RELEASING --> RELEASED: release confirmed and motor off
    RELEASED --> AUTO_APPLY: control wiring failure and stationary
    AUTO_APPLY --> CLAMPED: fallback clamp on 8 percent gradient
    RELEASED --> FAULT_SAFE: E2E mismatch or dual-inverted enable corrupt
    CLAMPED --> FAULT_SAFE: speed implausible while moving
    FAULT_SAFE --> RELEASED: fault healed and power cycle self test passed
    RELEASED --> SERVICE_MODE: authenticated UDS session at standstill
    SERVICE_MODE --> RELEASED: service routine completed
    SERVICE_MODE --> FAULT_SAFE: speed above zero or auth failure
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-EPB-001`, `SWE3-EPB-002`, `NFR-EPB-003`; all budgets *(illustrative)*):

| Field | Contract |
|---|---|
| Runnable and task | `EPB_MainRunnable()` in 10 ms OS task; `EPB_E2EP01Check()` and `E2E_P01Check()` executed before `EPB_MainRunnable()` in the same cycle |
| Input ports | `Rte_Read_SwitchSts()` (hardwired debounced switch), `Rte_Read_VehSpd()` (CAN FD E2E P01), `Rte_Read_WheelSpdA()`, `Rte_Read_WheelSpdB()`, `Rte_Read_MotorCurr()` (shunt ADC) |
| Output ports | `Rte_Write_MotorCmd()` (`CLAMP`, `RELEASE`, `OFF`), `Rte_Write_ClampEnable()` (dual-inverted bytes), `Dem_SetEventStatus(EVENT_SPD_PLAUS, ...)`, `WdgM_CheckpointReached()` |
| Internal data | `e_EpbState` (state enum), `u8_SwitchDebounceCnt`, `u16_VehSpd_kph` (0.1 km/h resolution), `u16_WheelSpdA_kph`, `u16_WheelSpdB_kph`, `u16_MotorCurr_mA`, `u8_ClampEnable`, `u8_ClampEnableInv`, `u16_ClampTimeoutCnt` |
| Lookup tables | `t_EpbClampCurrent_mA[]` and `t_EpbDebounceCfg[]` in `CONST` flash section; no writable calibration in RAM |
| Error handling and return codes | `E2E_P01_STATUS_OK` / `E2E_P01_STATUS_INVALID`; `EPB_RET_OK`, `EPB_RET_SPD_INVALID`, `EPB_RET_PLAUS_FAIL`, `EPB_RET_ENABLE_CORRUPT`, `EPB_RET_TIMEOUT`; any non-OK result forces `EPB_STATE_SAFE`, H-bridge high-Z and Dem event |
| Budgets | WCET <= 150 us, RAM <= 2 KB, static allocation only, ASIL D *(assumption)* |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C, illustrative thresholds and event name):

```c
/* Static allocation only; no malloc/free; CONST flash lookup tables */
#define EPB_DEBOUNCE_LIMIT_U8   (5U)
#define EPB_SPD_LIMIT_KPH_U16   (300U)
#define EPB_CURR_LIMIT_MA_U16   (18000U)
#define EPB_ENABLE_OK_U8        (0xAAU)
#define EPB_ENABLE_INV_U8       (0x55U)

static const uint16 t_EpbClampCurrent_mA[1U] = { EPB_CURR_LIMIT_MA_U16 };

void EPB_MainRunnable(void)
{
    uint8 u8_SwitchDebounceCnt = 0U;
    uint16 u16_VehSpd_kph = 0U;
    uint16 u16_WheelSpdA_kph = 0U;
    uint16 u16_WheelSpdB_kph = 0U;
    uint16 u16_MotorCurr_mA = 0U;
    uint8 u8_ClampEnable = 0U;
    uint8 u8_ClampEnableInv = 0xFFU;
    /* e_EpbState is file-scope static and explicitly initialised to RELEASED */

    /* SWE.3 / SF-EPB-004: E2E_P01Check() before EPB_MainRunnable() logic */
    if (E2E_P01Check(&g_SpdP01Cfg, &g_SpdP01State) != E2E_P01_STATUS_OK)
    {
        e_EpbState = EPB_STATE_SAFE;
        (void)Dem_SetEventStatus(EVENT_SPD_PLAUS, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        (void)Rte_Read_SwitchSts(&u8_SwitchDebounceCnt);
        (void)Rte_Read_VehSpd(&u16_VehSpd_kph);
        (void)Rte_Read_WheelSpdA(&u16_WheelSpdA_kph);
        (void)Rte_Read_WheelSpdB(&u16_WheelSpdB_kph);
        (void)Rte_Read_MotorCurr(&u16_MotorCurr_mA);

        /* SF-EPB-003: redundant speed cross-check within +/-2 km/h (illustrative) */
        if (((u16_WheelSpdA_kph > (u16_VehSpd_kph + 20U)) ||
             (u16_VehSpd_kph > (u16_WheelSpdA_kph + 20U))) ||
            ((u16_WheelSpdB_kph > (u16_VehSpd_kph + 20U)) ||
             (u16_VehSpd_kph > (u16_WheelSpdB_kph + 20U))))
        {
            e_EpbState = EPB_STATE_SAFE;
            (void)Dem_SetEventStatus(EVENT_SPD_PLAUS, DEM_EVENT_STATUS_FAILED);
        }
        /* SWE4-EPB-001: nominal functional guard, 50 ms / 3.0 km/h (illustrative) */
        else if ((u8_SwitchDebounceCnt >= 5U) && (u16_VehSpd_kph < 300U))
        {
            e_EpbState = EPB_STATE_CLAMPING;
            if (u16_MotorCurr_mA < t_EpbClampCurrent_mA[0U])
            {
                u8_ClampEnable = EPB_ENABLE_OK_U8;
                u8_ClampEnableInv = EPB_ENABLE_INV_U8;
            }
            else
            {
                u8_ClampEnable = 0U;
                u8_ClampEnableInv = 0xFFU;
                e_EpbState = EPB_STATE_CLAMPED;
            }
        }
        else
        {
            e_EpbState = EPB_STATE_RELEASED;
            u8_ClampEnable = 0U;
            u8_ClampEnableInv = 0xFFU;
        }
    }

    /* SF-EPB-005: dual-inverted enable checked before setting GPIO */
    if ((u8_ClampEnable == EPB_ENABLE_OK_U8) &&
        (u8_ClampEnableInv == EPB_ENABLE_INV_U8) &&
        (e_EpbState == EPB_STATE_CLAMPING) &&
        (u16_VehSpd_kph <= 100U)) /* hardware inhibit above 10 km/h */
    {
        (void)Rte_Write_MotorCmd(EPB_MOTOR_CMD_CLAMP);
        EPB_SetHbridgeGpio(EPB_GPIO_CLAMP_ENABLE);
    }
    else
    {
        (void)Rte_Write_MotorCmd(EPB_MOTOR_CMD_OFF);
        EPB_SetHbridgeGpio(EPB_GPIO_CLAMP_DISABLE);
    }
    (void)WdgM_CheckpointReached(EPB_SE_ID, EPB_CP_MAIN_RUNNABLE);
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| EPB must hold the laden vehicle on a 20% up/down gradient by purely mechanical retention; after electrical failure in control or wiring it must remain applicable from the driver's seat or apply automatically when stationary and hold on an 8% gradient. | [UNECE R13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf); [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng); domain summary in [Chassis README](../../02-domains/chassis/README.md) | Standard / Verified (8% fallback in 2026 amended R13-H 5.2.19.2) |
| An EPB with purely mechanical retention is acceptable under FMVSS No. 135; US and R13-H electrical-failure fallback wording differs. | [NHTSA Interpretation 22597](https://www.nhtsa.gov/interpretations/22597); [Chassis README](../../02-domains/chassis/README.md) | Standard / Verified |
| EPB control software commonly runs in the ESC ECU (VDA 305-100 PBC library); caliper-integrated EPB units deliver 13.5-25 kN clamp force and over 100,000 duty cycles. | [SAE 2021-36-0414](https://www.sae.org/papers/vehicle-system-integration-electric-parking-brake-2021-36-0414); [ZF Electric Park Brake](https://www.zf.com/products/en/cars/products_64237.html); [Chassis README](../../02-domains/chassis/README.md) | Vendor claim / Verified as supplier-portfolio figures only |
| Braking control ASIL D state of the art; canonical `REQ-CHASSIS-BRK-004` assigns ASIL B (assumption) to static hold, while this exemplar assumes ASIL D for the dynamic unintended-apply safety goal. | [Springer Electronic Brake Systems](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [Chassis README](../../02-domains/chassis/README.md) | Standard / (assumption) for project-specific ASIL allocation |
| AUTOSAR Classic E2E P01 CRC/counter, WdgM supervision, Dem/Dcm fault memory and AURIX TC3xx ASIL D lockstep safety MCU support the safety architecture. | [AUTOSAR CP E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [AUTOSAR CP Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf); [AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [Infineon AN0001](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449); [Reality-check sources](../../../docs/reality-check/SOURCES.md) | Standard / Vendor claim (AUTOSAR requires user to prove profile sufficiency) |
| CAN FD is standardised in ISO 11898-1:2015; UDS in ISO 14229-1; ISO/SAE 21434, UNECE R155/R156 and ISO 24089 govern security and software updates. | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf); [ISO 24089:2023](https://www.iso.org/standard/77796.html); [Reality-check sources](../../../docs/reality-check/SOURCES.md) | Standard / Verified |
| ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4 and MISRA C:2025 / CERT C provide process and coding discipline; SWE.3/SWE.4 module/code split is this repository's documentation convention. | [Automotive SPICE](https://www.automotivespice.com/) (accessed 2026-12-26); [MISRA](https://www.misra.org.uk/) (accessed 2026-12-26); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) (accessed 2026-12-26); [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard / (assumption) for repository level-label convention |
| All numeric thresholds (3 km/h, 10 km/h, +/-2 km/h, 18 A / 18000 mA, 50 ms debounce, 1.2 s, 100 ms, 1.1 s, 10 ms task, 50 ms Rx timeout, 150 us WCET, 2 KB RAM, 0xAA/0x55, FTTI) and `EVENT_SPD_PLAUS` are project assumptions, not published standard values. | [Chassis README](../../02-domains/chassis/README.md); [Reality-check sources](../../../docs/reality-check/SOURCES.md) | (illustrative) / (assumption) |

## References
1. [Requirement Decomposition Standard - AutoEngResearch](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (Standard / repository baseline).
2. [Chassis domain README - AutoEngResearch](../../02-domains/chassis/README.md) - accessed 2026-12-26 (canonical IDs and EPB regulatory summary).
3. [Reality-check sources - AutoEngResearch](../../../docs/reality-check/SOURCES.md) - accessed 2026-12-26 (verified source registry).
4. [ASPICE 4.1 - Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-26 (Standard).
5. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
6. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
7. [UN Regulation No. 13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf); [EUR-Lex 42026X0502 (2026 R13-H amendment)](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng); [NHTSA Interpretation 22597](https://www.nhtsa.gov/interpretations/22597) - accessed 2026-12-25 (Standard / regulator).
8. [UNECE R155 amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf); [VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 (Standard / regulator guidance).
9. [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) - accessed 2026-12-25 (Standard).
10. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform); [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [AUTOSAR FO RS E2E R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf); [AUTOSAR CP EXP Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf); [AUTOSAR CP SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
11. [SAE 2021-36-0414 - Vehicle System Integration (Electric Parking Brake)](https://www.sae.org/papers/vehicle-system-integration-electric-parking-brake-2021-36-0414); [ZF Electric Park Brake](https://www.zf.com/products/en/cars/products_64237.html); [Continental EPB with lightweight drum](https://www.continental-automotive.com/en/solutions/brake-system/electric-parking-brake-with-lightweight-drum.html); [Springer Electronic Brake Systems](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25) - accessed 2026-12-25 (Vendor claim / Reference).
12. [Infineon AN0001 - AURIX TC3xx functional safety](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449); [Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx); [TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf) - accessed 2026-12-25 (Vendor claim).
13. [MISRA](https://www.misra.org.uk/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard / coding guidelines).

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Chassis README](../../02-domains/chassis/README.md) | [Reality-check sources](../../../docs/reality-check/SOURCES.md)*
