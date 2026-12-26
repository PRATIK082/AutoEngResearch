# Level Chain - Interior Lighting (Body / BCM and Zonal Controller)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-BCM` and zonal controller  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-INT-001..010`, `SCN-BODY-INT-001..005`, `REQ-BCM-PWR-001..010`, `REQ-ZC-POWER-001..009`, `REQ-BCM-LIGHT-006`, `REQ-BCM-LIGHT-007`, `REQ-BCM-LIGHT-009`, `SWC-BCM-PWR`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG`, `SWC-ZC-POWER`, `SWC-ZC-IO`, `IF-BCM-PWR-001`, `IF-BCM-LIGHT-005`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic/Adaptive, ISO 14229-1:2026, ISO 11898-1:2015, ISO 17987-3:2025, ISO 16750-2:2023)

## 1. Feature scope and assumptions

This level chain decomposes the body interior lighting function from vehicle intent down to MISRA C:2025 code-level guards. It covers door-ajar and unlock courtesy lighting, theatre fade, reading/demand lamps, battery rundown protection, four-quadrant ambient LED control, PWM dimming and voltage compensation, LIN/CAN FD supervision, low-voltage shedding, sleep/wake quiescent-current control, and secured UDS diagnostics. Interior lighting is baseline QM in the body domain baseline ([body domain README](../README.md)); all ASIL, FTTI, DTC, pin, current and threshold values below are `(illustrative)` or `(assumption)` unless attributed to a cited standard or datasheet, and a completed ISO 26262-3:2018 HARA may raise the glare/dark-adaptation and battery-drain claims to a provisional ASIL A (illustrative). Non-goals are exterior headlamp beam control (`REQ-BODY-EXT-011`), battery management and high-voltage distribution (`SWC-ZC-POWER`), and cabin thermal control.

> Requirement table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`. Level-tagged chain IDs use the repository prefixes `DOM-INT`, `SYS1-INT`, `SYS2-INT`, `HWE-INT`, `SWE1-INT`, `SWE2-INT`, `SWE3-INT`, `SWE4-INT`, `NFR-INT`, `IF-INT`, `SF-INT`, `SEC-INT`, `ALG-INT`; requirement records use `CH-BODY-INT` or the domain-tag prefix of their group.

## 2. Requirement groups

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-BODY-INT-001 | DOM | The vehicle shall provide safe entry and exit illumination of the dome, footwell and door/scuff lamps on authorised unlock or door ajar, with calibrated theatre fade, while preserving night dark adaptation. | Occupant orientation and glare avoidance are OEM body feature policy; SOTIF glare is relevant even without a component failure. | QM / High | REQ-BODY-INT-001, REQ-BODY-INT-002, StR-BODY-ACCESS-001 | Vehicle night evaluation, photodiode ramp measurement | SCN-BODY-INT-001, SCN-BODY-INT-004 |
| CH-BODY-INT-002 | DOM | The parked vehicle shall bound interior lamp on-time and meet the body quiescent-current budget so that a lamp left on or a LIN node that fails to sleep does not flatten the battery. | Battery rundown is the dominant interior lighting field complaint and a parked-energy regulation concern. | QM / High | REQ-BODY-INT-004, REQ-BODY-INT-009, REQ-BODY-SYS-005 | Bench battery-drain test, sleep-current measurement | SCN-BODY-INT-002, SCN-BODY-INT-004 |
| CH-BODY-INT-003 | DOM | Interior lighting shall operate over the 9 V to 16 V supply range of a 12 V system (ISO 16750-2:2023 Code C, Standard) and follow the vehicle power mode from the body power-mode owner. | Cold crank and weak-battery dips are normal vehicle conditions; lighting must not flicker or falsely diagnose. | QM / High | REQ-BODY-INT-008, REQ-BODY-SYS-006, REQ-ZC-POWER-001 | programmable supply sweep, HIL profile test | SCN-BODY-INT-005 |
| CH-BODY-INT-004 | DOM | The domain shall constrain ambient colour, brightness and dynamics to avoid night distraction (ISO 21448:2022) and protect diagnosis and coding against misuse under UNECE R155. | Comfort lighting can degrade driver attention at night; diagnostic actuation can be abused to drain the battery or cause flashes. | QM / High | REQ-BODY-INT-005, REQ-BODY-INT-010, ISO/SAE 21434:2021 | HMI/vehicle glare review, negative security test | SCN-BODY-INT-003 |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-INT-001 | SWE.1 / SWE.3 | On a debounced door-ajar or authorised unlock with ignition OFF and dome switch in DOOR/AUTO, arbitrate dome, footwell and door/scuff lamps on within 200 ms (illustrative), hold the 20 s (illustrative; vendor 20 to 30 s) exit delay after all doors close, and cancel immediately on ignition ON or central lock. | Matches production BCM courtesy arbitration; bounded on-time avoids stuck requests. | QM / High | REQ-BODY-INT-001, SCN-BODY-INT-001, REQ-BCM-LIGHT-007 | HIL door/lock/ignition matrix | SCN-BODY-INT-001, SCN-BODY-INT-004, SCN-BCM-LIGHT-004 |
| ALG-INT-002 | SWE.3 | Ramp lamp brightness by a calibrated step accumulator with about 0.5 s fade-in and about 3 s fade-out (vendor values), reversing from the current brightness on door reopen or new request without a brightness step. | Theatre dimming protects dark adaptation and avoids perceptible steps. | QM / Medium | REQ-BODY-INT-002, SCN-BODY-INT-001 | photodiode ramp measurement, HIL fade-interruption test | SCN-BODY-INT-001, SCN-BODY-INT-002 |
| ALG-INT-003 | SWE.1 / SWE.3 | Give each reading/map lamp a local switch request independent of door-ajar state with precedence over courtesy fade-out, and enforce the ignition-OFF battery-protection timeout of 10 minutes (illustrative; vendor default) with a 90 s (illustrative) re-activation limit after shed. | Occupant task lighting must not be blacked out by courtesy timing, yet stuck switches must be bounded. | QM / High | REQ-BODY-INT-003, REQ-BODY-INT-004, SCN-BODY-INT-002 | HIL simulated-clock timer test, stuck-switch fault injection | SCN-BODY-INT-002 |
| ALG-INT-004 | SWE.1 / SWE.3 | Drive four ambient quadrants (front-left, front-right, rear-left, rear-right, illustrative) with zone-addressed RGB, intensity and fade time over LIN; apply day/night and dimmer dimming, fall back to the safe low-brightness night scene on invalid day/night input, and inhibit high-brightness or flashing scenes while moving (illustrative guard). | Zone isolation keeps healthy quadrants available; low night brightness reduces glare and distraction. | QM / High | REQ-BODY-INT-005, SCN-BODY-INT-003, U1C30-87 | HIL LIN frame capture, photometric colour test | SCN-BODY-INT-001, SCN-BODY-INT-003 |
| ALG-INT-005 | SWE.3 | Compute PWM duty in the 200 Hz to 4 kHz band (illustrative) with at least 8-bit effective resolution (illustrative) and battery-voltage compensation to hold brightness within +/-10 % (illustrative) over 9 V to 16 V; isolate a single failed quadrant or hardwired channel on LIN no-response, LED open/short, or over-temperature after confirmation. | Voltage compensation stabilises perceived brightness; per-zone isolation prevents total lighting loss. | QM / High | REQ-BODY-INT-006, REQ-BODY-INT-007, SCN-BODY-INT-003 | oscilloscope PWM test, voltage sweep, fault injection | SCN-BODY-INT-003, SCN-BODY-INT-005 |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-INT-001 | SYS.2 / SWE.3 | Meet 200 ms (illustrative) courtesy/wake restoration latency, 10 ms (illustrative) KL30 voltage sampling, 1 s (illustrative) LIN status supervision timeout and 500 ms (illustrative) low-voltage recovery; FTTI for the glare/safe-state claim is 500 ms (illustrative). | Bounded reaction time prevents night glare and reset-induced flicker. | QM (FTTI illustrative) / High | REQ-BODY-INT-001, REQ-BODY-INT-007, REQ-BODY-INT-008, REQ-BCM-PWR-006 | HIL timing measurement, bench supply sweep | SCN-BODY-INT-001, SCN-BODY-INT-003, SCN-BODY-INT-005 |
| NFR-INT-002 | SYS.2 / SWE.3 | In SLEEP, target no more than 50 uA (illustrative project budget) per LIN ambient node versus 60 uA maximum (Vendor claim, IS32LT3183A datasheet), with no partial wake or dominant LIN bus; BCM and zonal sleep budgets follow the project power budget. | Quiescent drain over a parked vehicle lifetime is a hard OEM constraint. | QM / High | REQ-BODY-INT-009, REQ-BCM-PWR-005, REQ-ZC-POWER-002, SCN-BODY-INT-004 | bench sleep-current measurement, stuck-wake fault injection | SCN-BODY-INT-004, SCN-BCM-PWR-002, SCN-ZC-POWER-002 |
| NFR-INT-003 | SWE.3 | Fit the interior lighting arbiter in 2 ms WCET, 4 KiB RAM and 24 KiB ROM (illustrative) with static allocation only and no dynamic memory in safety-related units. | Deterministic execution and MISRA C:2025 static allocation support unit verification. | QM / Medium | REQ-BODY-INT-006, REQ-BCM-PWR-005 | WCET analysis, static-analysis report | SCN-BODY-INT-001, SCN-BODY-INT-005 |
| NFR-INT-004 | SWE.3 | Confirm hardwired output electrical faults over 2 consecutive operation cycles outside inrush and PWM off-time, heal confirmed DTCs after 40 fault-free cycles (illustrative), and mask supply/lamp diagnostics outside 9 V to 16 V to avoid false DTCs. | Prevents LED open-load false DTCs and crank-related nuisance faults. | QM / Medium | REQ-BODY-INT-007, REQ-BODY-INT-008, PP-BODY-002 | bench fault injection, UDS 0x19/0x14 lifecycle test | SCN-BODY-INT-003, SCN-BODY-INT-005 |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-INT-001 | SYS.2 / SWE.2 | Exchange `BCM_IntLight_DomeReq`, `BCM_IntLight_ReadingReq` and `BCM_IntLight_AmbientLevelReq` on `LIN_LIGHT_CMD` 0x10 (event + 50 ms cyclic, illustrative) and `LD_IntLight_Status` on `LIN_LIGHT_STATUS` 0x11 (50 ms cyclic, illustrative) with E2E P11 and 300 ms (illustrative) timeout; use `BCM_LinSleepCmd` 0x3C with command byte 0x00 for go-to-sleep and a 250 us to 5 ms wake pulse (LIN 2.2A). | Canonical signal catalogue and LIN 2.2A define the master-slave schedule, supervision and deterministic sleep/wake. | QM / High | REQ-BODY-INT-001, REQ-BODY-INT-007, REQ-BODY-INT-009, BCM_IntLight_DomeReq, LD_IntLight_Status, BCM_LinSleepCmd | LIN frame capture, E2E fault injection, sleep/wake bench test | SCN-BODY-INT-001, SCN-BODY-INT-003, SCN-BODY-INT-004 |
| IF-INT-002 | SYS.2 / SWE.2 | Consume CAN FD `ZC_PowerMode` (`FR_PWR_MODE` 0x300), `ZC_BatteryVoltage` and `ZC_PowerSupplyStatus` (`FR_PWR_STATUS` 0x301) with E2E P11 and 300 ms/500 ms (illustrative) timeouts, and CAN NM `ZC_NetworkMgmt_PN` (`FR_NM` 0x400) for coordinated sleep; publish `IF-BCM-PWR-001` body power mode with wake reason. | BCM and zonal controller must agree on power mode, supply class and network release before shedding or sleeping. | QM / High | REQ-BODY-INT-008, REQ-BCM-PWR-001, REQ-ZC-POWER-001, ZC_PowerMode, ZC_BatteryVoltage | CAN FD bus trace, HIL power-mode matrix | SCN-BODY-INT-005, SCN-BCM-PWR-002, SCN-ZC-POWER-004 |
| IF-INT-003 | SWE.2 | Expose UDS over CAN FD/DoIP per ISO 14229-1:2026 services 0x19, 0x14, 0x22, 0x2E, 0x2F, 0x31, 0x3E with 0x27 SecurityAccess or 0x29 Authentication, and UDSonLIN (ISO 14229-7:2022) through master frames 0x3C/0x3D for class III lighting nodes. | Enables DTC lifecycle, coding, and secured actuator tests with a single diagnostic path. | QM / High | REQ-BODY-INT-010, REQ-ZC-POWER-008, REQ-BCM-LIGHT-009, DIAG_UDS_Request | UDS integration test, negative security test | SCN-BODY-INT-003, SCN-ZC-POWER-003 |
| IF-INT-004 | SWE.2 / SWE.3 | Route RTE ports `P-LoadRequests` and `P-LoadShed` between `SWC-BCM-PWR` and `SWC-BCM-LIGHT`, `P-InteriorLampReq` (`IF-BCM-LIGHT-005`) to the zonal/interior path, `P-DiagControl` from `SWC-BCM-DIAG`, and `IF-ZC-POWER-004` `LoadShedLevel` from `SWC-ZC-POWER` to `SWC-ZC-IO`; apply 300 ms (illustrative) input timeouts. | Explicit ports preserve single-source-of-truth arbitration and coordinated load shedding across ECUs. | QM / High | REQ-BCM-PWR-001, REQ-BCM-PWR-010, REQ-ZC-POWER-006, REQ-BODY-SYS-027 | RTE integration test, HIL load-shed test | SCN-BODY-INT-002, SCN-BODY-INT-005, SCN-BCM-PWR-004 |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-INT-001 | SYS.1 | Safety Goal (provisional QM baseline; provisional ASIL A (illustrative) if HARA upgrades glare and battery drain): prevent sustained maximum interior brightness or flashing while driving, and prevent an unbounded interior lamp drain that depletes the starter battery; safe state is the affected output off or at a dim, steady level with unaffected lamps available. | Night glare degrades dark adaptation and attention; battery depletion can strand the occupant. | QM baseline, ASIL A (illustrative) / High | REQ-BODY-INT-004, REQ-BODY-INT-005, REQ-BODY-SYS-027, StR-BODY-PWR-001 | HARA/FTA review, vehicle night evaluation | SCN-BODY-INT-002, SCN-BODY-INT-003 |
| SF-INT-002 | SYS.2 | TSR (illustrative FTTI 500 ms): enforce a vehicle-speed interlock on ambient brightness and flash rate, bound every lamp-on cause by the battery-protection timer, isolate a faulted driver/quadrant, keep outputs in safe idle during reset, and provide freedom from interference from powertrain/ADAS CAN FD traffic via E2E P11 and gateway filtering. | System-level gates prevent a single fault or corrupted message from causing glare or a stuck lamp. | QM / ASIL A decomposition (illustrative) | REQ-BODY-INT-004, REQ-BODY-INT-005, REQ-BODY-SYS-020, REQ-BODY-SYS-027, REQ-ZC-POWER-009 | HIL fault injection, FFI analysis, E2E corruption test | SCN-BODY-INT-002, SCN-BODY-INT-003, SCN-ZC-POWER-003 |
| SF-INT-003 | SWE.1 | SSR: verify E2E P11 on `LD_IntLight_Status` and CAN FD power-mode/battery signals, check door-ajar plausibility against vehicle speed and door-module status over 5 s (illustrative), mask electrical diagnostics outside 9 V to 16 V, and report Dem events on confirmed timeout, short/open load, over-temperature or quiescent-current violation. | Software must detect sensor, bus and output faults before commanding lamps. | QM / High | REQ-BODY-INT-007, REQ-BODY-INT-008, REQ-BODY-SYS-020, B1C13-62 | SIL test, fault-injection test | SCN-BODY-INT-003, SCN-BODY-INT-005 |
| SF-INT-004 | SWE.3 / SWE.4 | Implement dual-inverted safe-state storage for the lamp enable, a bounded luminance/flash clamp, a quiescent-current guard that vetoes LIN NO_COM while lamp requests or excess sleep current persist, and Dem reporting on violation; keep PWM outputs idle/off on reset until initialisation completes. | Defensive module and code guards make the safe state achievable under stuck-bit and reset faults. | QM / High | REQ-BODY-INT-006, REQ-BODY-INT-009, REQ-BCM-PWR-005, REQ-ZC-POWER-002 | unit test, static analysis, bit-flip fault injection | SCN-BODY-INT-003, SCN-BODY-INT-004 |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-INT-001 | HWE.1 | BCM hardware shall provide protected high-side lamp drivers with current sense, PWM generation, an ADC/PMIC KL30 monitor covering 6 V to 18 V (illustrative), and a LIN transceiver supporting wake-up and low-power sleep over ISO 16750-2:2023 Code C. | Output diagnosis and supply classification require per-channel current and voltage measurement outside inrush and PWM off-time. | QM / High | REQ-BODY-INT-006, REQ-BODY-INT-007, REQ-BODY-INT-008, NCV7755 (SRC-016) | bench current-sense and supply sweep, EMC test | SCN-BODY-INT-003, SCN-BODY-INT-005 |
| HWE-INT-002 | HWE.2 | Dome/map LED drivers and four-quadrant ambient LIN LED nodes (IS32LT3183A or NCV7430 class devices, Vendor claim) shall regulate per-channel LED current, detect LED open/short and over-temperature locally, and draw no more than 60 uA (Vendor claim) in sleep. | Linear/constant-current LED control needs local fault detection and ultra-low sleep current. | QM / High | REQ-BODY-INT-002, REQ-BODY-INT-005, REQ-BODY-INT-007, REQ-BODY-INT-009 | node bench test, thermal chamber, sleep-current measurement | SCN-BODY-INT-001, SCN-BODY-INT-003, SCN-BODY-INT-004 |
| HWE-INT-003 | HWE.3 | Zonal eFuse/load-switch channels feeding interior lamp circuits shall enforce soft-start, per-channel current limit and thermal trip, with hardware-disable path and safe-state power removal controlled by `SWC-ZC-POWER` / `SWC-ZC-IO`. | Protects harness and supply on a shorted lamp feeder without extinguishing unrelated zones. | QM (safety-relevant feeder illustrative) / High | REQ-BODY-INT-003, REQ-ZC-POWER-004, REQ-ZC-POWER-005, REQ-ZC-POWER-009 | HIL short-circuit trip test, thermal derating test | SCN-BODY-INT-002, SCN-ZC-POWER-003 |
| HWE-INT-004 | HWE.3 | Door/liftgate ajar and local lamp switches shall be routed to wake-capable BCM/SBC inputs with 20 ms (illustrative) hardware/software debounce; LIN bus dominant/idle supervision shall detect a node held awake by a stuck local wake input. | A non-wake-capable ajar input prevents night entry courtesy lighting; a stuck LIN wake breaks the parked current budget. | QM / Medium | REQ-BODY-INT-001, REQ-BODY-INT-009, REQ-BCM-PWR-003, REQ-BCM-PWR-004 | sleep/wake bench test, stuck-wake fault injection | SCN-BODY-INT-001, SCN-BODY-INT-004, SCN-BCM-PWR-003 |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-BODY-INT-005 | SYS.1 | Vehicle-level courtesy, theatre fade, reading/demand, ambient welcome and battery-protection behaviour shall satisfy the observable timings of `REQ-BODY-INT-001..005` without lamp flash or uncommanded maximum brightness. | Customer-visible function and OEM feature policy. | QM / High | REQ-BODY-INT-001, REQ-BODY-INT-002, REQ-BODY-INT-003, REQ-BODY-INT-004, REQ-BODY-INT-005 | HIL timing matrix, vehicle night test | SCN-BODY-INT-001, SCN-BODY-INT-002 |
| CH-BODY-INT-006 | SYS.2 | Allocate LIN master and lighting arbitration to `ECU-BODY-BCM` (`SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`), interior feeder distribution to the zonal controller (`SWC-ZC-POWER`, `SWC-ZC-IO`), and power-mode coordination to CAN FD `IF-BCM-PWR-001` and `ZC_PowerMode`. | Matches the body ECU taxonomy and avoids duplicate power-mode arbiters. | QM / High | REQ-BODY-INT-005, REQ-BCM-PWR-001, REQ-ZC-POWER-001, REQ-BCM-LIGHT-007, SWC-BCM-PWR, SWC-ZC-POWER | architecture inspection, HIL integration test | SCN-BODY-INT-001, SCN-BCM-PWR-001, SCN-ZC-POWER-001 |
| CH-BODY-INT-007 | SYS.2 | Allocate sleep/wake and low-voltage degradation jointly to `SWC-BCM-PWR`, `SWC-BCM-LIGHT` and `SWC-ZC-POWER`: release `P-NmRequest`, request LIN NO_COM and send 0x3C go-to-sleep only when all lamp requests are cleared and sleep current is inside budget; on low voltage shed ambient/backlighting first and drive all outputs off below 8 V (illustrative). | Coordinated sleep and load shedding keep the battery above crank capability and prevent partial wake. | QM / High | REQ-BODY-INT-008, REQ-BODY-INT-009, REQ-BCM-PWR-002, REQ-BCM-PWR-010, REQ-ZC-POWER-002, REQ-ZC-POWER-006 | HIL sleep/wake and supply-sweep test | SCN-BODY-INT-004, SCN-BODY-INT-005, SCN-BCM-PWR-004, SCN-ZC-POWER-004 |
| CH-BODY-INT-008 | SYS.3 | Map the function onto `ECU-BODY-BCM` (HSD/LIN master), `ECU-BODY-LIGHT` and four quadrant ambient LIN nodes, the zonal controller eFuse array, door modules/RKE, cockpit HMI, and the gateway diagnostic path, with harness protection and variant coding stored in BCM NvM. | Provides the physical allocation for ASPICE SYS.3 and variant handling. | QM / High | REQ-BODY-INT-007, REQ-BODY-INT-010, REQ-BODY-SYS-023, REQ-BODY-SYS-029 | harness and architecture review, vehicle validation | SCN-BODY-INT-003, SCN-BODY-INT-004 |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| CH-BODY-INT-009 | SWE.1 | Specify 20 ms (illustrative) door-ajar debounce, 5 s (illustrative) door/speed plausibility, E2E P11 checks, LIN/CAN FD timeout fallbacks, 1 s (illustrative) node supervision, Dem events (`B1C10-87`, `B1C12-92`, `B1C13-62`, `U1C30-87`, `B1C50-16`, illustrative) and safe-state reactions. | Turns system timing and diagnostics into testable software requirements. | QM / High | REQ-BODY-INT-007, REQ-BODY-INT-008, REQ-BCM-PWR-006, REQ-ZC-POWER-008 | SIL and requirements review | SCN-BODY-INT-003, SCN-BODY-INT-005 |
| CH-BODY-INT-010 | SWE.2 | Partition AUTOSAR Classic software into `SWC-BCM-LIGHT` (arbitration), `SWC-BCM-PWR` (power mode and sleep), `SWC-BCM-DIAG` (secured diagnostics) and zonal `SWC-ZC-POWER` / `SWC-ZC-IO`, with RTE/VFB ports and BSW Com, LinIf, LinSM, Pwm, Dem, Dcm, EcuM, ComM, NvM and E2E. | Standard BSW provides LIN schedule, PWM idle and network management without bespoke drivers. | QM / High | REQ-BCM-PWR-001, REQ-ZC-POWER-001, REQ-BCM-LIGHT-007, SWC-BCM-PWR, SWC-ZC-POWER | SWC integration test, RTE configuration review | SCN-BODY-INT-001, SCN-BODY-INT-004 |
| CH-BODY-INT-011 | SWE.3 | Design `IntLight_Arbitrator` with a 20 ms (illustrative) runnable, static quadrant/brightness lookup tables, fade accumulator, battery-protection timer, quiescent-current guard, dual-inverted safe enable, and documented error codes `E_OK`, `E_NOT_OK`, `E_INVALID_ARG`, `E_TIMEOUT`. | Detailed design fixes timing, data structures and deterministic error handling before coding. | QM / High | REQ-BODY-INT-002, REQ-BODY-INT-004, REQ-BODY-INT-009, SWE3-INT-001 | unit test, design inspection | SCN-BODY-INT-001, SCN-BODY-INT-002, SCN-BODY-INT-004 |
| CH-BODY-INT-012 | SWE.4 | Implement the module in MISRA C:2025 / CERT C compliant C with static allocation, bounded quadrant loops, explicit initialisation, NULL checks, E2E/status age checks before actuation, quiescent-current and safe-inversion guards, and Dem event reporting. | Prevents undefined behaviour, dynamic memory and unsafe actuation on stale or corrupted inputs. | QM / High | REQ-BODY-INT-009, REQ-BODY-INT-010, REQ-BCM-PWR-005, SWE4-INT-001 | static analysis, unit test, fault injection | SCN-BODY-INT-003, SCN-BODY-INT-004 |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-INT-001 | SYS.2 / SWE.1 | TARA shall cover physical LIN bus injection of colour/brightness/fade frames, spoofed CAN FD HMI or power-mode requests, and sleep-prevention flooding; apply rate limiting, range checks, moving-state brightness/flash clamps and security-event logging under UNECE R155. | Interior lighting is lower-tier but visible and battery-relevant; malicious flashes distract the driver. | QM / High | REQ-BODY-INT-005, REQ-BODY-INT-010, ISO/SAE 21434:2021, UNECE R155 | TARA review, bus-flood fault injection | SCN-BODY-INT-003 |
| SEC-INT-002 | SWE.1 / SWE.2 | Accept `0x2E` coding writes, `0x2F` lamp actuator tests and `0x31` routines only after successful SecurityAccess 0x27 or Authentication 0x29 from `SWC-BCM-DIAG`, restricted to standstill below 5 km/h (illustrative) and at most 30 s (illustrative), returning control to normal lighting on session end or timeout and logging each actuation in NvM. | Prevents unauthorised lamp forcing or coding changes while moving. | QM / High | REQ-BODY-INT-010, REQ-BCM-LIGHT-009, REQ-ZC-POWER-008, REQ-BCM-PWR-009 | negative security test, speed-interlock and timeout HIL test | SCN-BODY-INT-003, SCN-BCM-LIGHT-005 |
| SEC-INT-003 | SWE.3 | Transport mode entered only through authenticated standstill diagnosis via `SWC-BCM-PWR` shall suppress welcome/comfort interior lighting and NVM coding shall be protected by checksum with a safe default fallback on corruption. | Prevents defeating battery protection via coding or transport-mode misuse. | QM / Medium | REQ-BCM-PWR-009, REQ-BODY-SYS-029, REQ-BODY-INT-005 | coding-checksum fault injection, integration test | SCN-BCM-PWR-006, SCN-BODY-INT-003 |
| SEC-INT-004 | SWE.4 | Code-level diagnostic handling shall validate session/security state, DID length and value ranges before any `Rte_Write_*` actuation, fail closed to safe idle with Dem reporting, and avoid unbounded parsing loops. | Malformed UDS payloads must not bypass security or hang the 20 ms task. | QM / Medium | REQ-BODY-INT-010, REQ-ZC-POWER-008, SWE4-INT-001 | static analysis, fuzz/negative UDS test | SCN-BODY-INT-003 |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-INT-013 | End-to-end functional and algorithmic chain for interior lighting, DOM -> SWE.4 | REQ-BODY-INT-001..010; SCN-BODY-INT-001..005; SWC-BCM-PWR; SWC-ZC-POWER | Chain trace review |
| SYS.1 | SYS1-INT-001 | Unlock or door ajar produces dome/footwell/courtesy light within 200 ms (illustrative) with 0.5 s fade-in and 3 s fade-out, reading lamp precedence, ambient welcome, and 10 min (illustrative) battery protection. | REQ-BODY-INT-001, REQ-BODY-INT-002, REQ-BODY-INT-003, REQ-BODY-INT-004, REQ-BODY-INT-005 | HIL timing matrix, vehicle night test |
| SYS.2 | SYS2-INT-001 | `ECU-BODY-BCM` owns LIN master and arbitration via `SWC-BCM-LIGHT`; `SWC-BCM-PWR` owns power mode and sleep; `SWC-ZC-POWER` / `SWC-ZC-IO` own interior feeder energisation and shed; CAN FD and LIN carry commands and status. | REQ-BODY-INT-001, REQ-BCM-PWR-001, REQ-ZC-POWER-001, REQ-BCM-LIGHT-007 | HIL integration test, bus trace |
| SWE.1 | SWE1-INT-001 | Debounce door/switch inputs, validate E2E P11 on LIN status and CAN FD power mode, apply quadrant day/night and moving guards, enforce protection timer and timeout fallbacks. | REQ-BODY-INT-005, REQ-BODY-INT-007, REQ-BODY-SYS-020 | SIL test, requirements review |
| SWE.2 | SWE2-INT-001 | RTE/VFB connects `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` and zonal `SWC-ZC-POWER` through `P-LoadRequests`, `P-LoadShed`, `P-InteriorLampReq` and `P-DiagControl`; BSW LinSM/Pwm/Dem/EcuM provide schedule, idle and diagnostics. | IF-BCM-LIGHT-005, IF-BCM-PWR-001, IF-ZC-POWER-004, REQ-ZC-POWER-006 | RTE integration test |
| SWE.3 | SWE3-INT-001 | `IntLight_Arbitrator` uses a 20 ms (illustrative) runnable, static quadrant/RGB/fade lookup tables, fade accumulator, door/exit-delay state, voltage-compensated PWM duty, per-zone fault mask and quiescent-current guard. | ALG-INT-002, ALG-INT-004, ALG-INT-005, REQ-BODY-INT-006 | unit test, design inspection |
| SWE.4 | SWE4-INT-001 | Static C implementation with bounded 4-quadrant loop, E2E/status-age checks before duty write, dual-inverted safe enable, Dem reporting and PWM idle on invalid or sleeping state. | REQ-BODY-INT-006, REQ-BODY-INT-009, SWE4-INT-001 | static analysis, unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-INT-014 | Provisional QM baseline safety chain with illustrative ASIL A glare/battery upgrade | REQ-BODY-INT-004; REQ-BODY-INT-005; REQ-BODY-SYS-027 | HARA and chain trace review |
| SYS.1 | SF-INT-005 | Safety Goal: no sustained maximum interior brightness or flashing while driving, and no unbounded parked lamp drain; affected output off or dim steady safe state. | QM baseline, ASIL A (illustrative) / FTTI 500 ms (illustrative) | REQ-BODY-INT-004, REQ-BODY-INT-005, StR-BODY-PWR-001 | HARA/FTA review, night vehicle test |
| SYS.2 | SF-INT-006 | TSR: speed interlock on ambient brightness/flash rate, battery-protection timeout on every lamp-on cause, zone isolation, PWM idle on reset, E2E P11 and FFI from powertrain/ADAS traffic. | QM / ASIL A decomposition (illustrative), FTTI 500 ms (illustrative) | REQ-BODY-INT-004, REQ-BODY-SYS-020, REQ-BODY-SYS-027, REQ-ZC-POWER-009 | HIL fault injection, FFI analysis |
| SWE.1 | SF-INT-007 | SSR: E2E P11 and timeout supervision on `LD_IntLight_Status`, `ZC_PowerMode` and `ZC_BatteryVoltage`, door-ajar/speed plausibility, diagnostic masking outside 9 V to 16 V, Dem confirmation. | QM / High | REQ-BODY-INT-007, REQ-BODY-INT-008, B1C13-62, U1C30-87 | SIL fault-injection test |
| SWE.3 | SF-INT-008 | Module safety mechanism: dual-inverted lamp-enable storage, bounded luminance/flash clamp, quiescent-current guard that blocks LIN NO_COM while any lamp request or excess current persists, per-quadrant fault mask. | QM / High | REQ-BODY-INT-005, REQ-BODY-INT-009, REQ-BCM-PWR-005, REQ-ZC-POWER-002 | unit test, bit-flip injection |
| SWE.4 | SF-INT-009 | Code-level guard: validate pointers, E2E/status age, battery thresholds and safe-inversion complement before any output write; report Dem failures and force `u8_PwmDuty = 0U` on invalid input. | QM / High | REQ-BODY-INT-006, REQ-BODY-INT-009, SWE4-INT-001 | static analysis, unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-INT-015 | Timing, resource and interface chain across LIN-Light and CAN FD | REQ-BODY-INT-007; REQ-BODY-INT-008; REQ-BODY-INT-009 | Chain trace review |
| SYS.1 | NFR-INT-005 | Courtesy/wake response within 200 ms (illustrative), low-voltage recovery within 500 ms (illustrative), and no false open/short DTCs during the ISO 16750-2:2023 crank profile. | REQ-BODY-INT-001, REQ-BODY-INT-008 | HIL timing and supply-sweep test |
| SYS.2 | NFR-INT-006 | LIN-Light 0x10/0x11 with E2E P11 and 300 ms (illustrative) supervision, CAN FD `FR_PWR_MODE` 0x300 and `FR_PWR_STATUS` 0x301 with E2E P11, and LIN 0x3C go-to-sleep with 50 uA (illustrative) node sleep budget. | REQ-BODY-INT-007, REQ-BODY-INT-009, ZC_PowerMode, BCM_LinSleepCmd | bus trace, bench sleep-current test |
| SWE.1 | NFR-INT-007 | 10 ms (illustrative) KL30 sampling, 1 s (illustrative) LIN node timeout, 20 ms (illustrative) door debounce, 40-cycle (illustrative) DTC healing and supply-diagnostic masking outside 9 V to 16 V. | REQ-BODY-INT-007, REQ-BODY-INT-008, REQ-BCM-PWR-006 | SIL test, HIL diagnostic test |
| SWE.2 | IF-INT-005 | RTE and BSW allocate Com, LinIf, LinSM, Pwm, Dem, Dcm, EcuM, ComM, NvM and E2E to `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`, `SWC-ZC-POWER` and `SWC-ZC-IO`. | IF-BCM-LIGHT-005, IF-BCM-PWR-001, IF-ZC-POWER-004 | RTE/B configuration review, integration test |
| SWE.3 | NFR-INT-008 | 2 ms WCET, 4 KiB RAM and 24 KiB ROM (illustrative), 20 ms (illustrative) runnable period, static quadrant tables and bounded loops; DTC and freeze-frame data held in NvM. | REQ-BODY-INT-006, REQ-BCM-PWR-005 | WCET analysis, RAM/ROM report |
| SWE.4 | NFR-INT-009 | No dynamic allocation, explicit initialisation, 4-iteration bounded quadrant loop, NULL and range guards, Dem event status calls with explicit `(void)` return discard, MISRA C:2025 compliance. | REQ-BODY-INT-009, REQ-BODY-INT-010, SWE4-INT-001 | static analysis, coverage unit test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-INT-016 | Domain-to-hardware chain from OEM intent to HSD, LED nodes and eFuse | REQ-BODY-INT-001..010; SWC-BCM-PWR; SWC-ZC-POWER | Chain trace review |
| DOM | DOM-INT-001 | Vehicle requires safe night entry/exit illumination, glare-free ambient scenes, bounded battery drain and 9 V to 16 V operation (ISO 16750-2:2023 Code C). | REQ-BODY-INT-001, REQ-BODY-INT-002, REQ-BODY-INT-004, REQ-BODY-INT-008 | vehicle test, domain review |
| SYS.1 | SYS1-INT-002 | Customer-visible courtesy, fade, reading, ambient and rundown protection with QM baseline and provisional glare/battery safety goal. | REQ-BODY-INT-001..010, SCN-BODY-INT-001..005 | HIL and vehicle validation |
| SYS.2 | SYS2-INT-002 | BCM as LIN master and arbitrator, zonal controller as feeder/power-mode partner, CAN FD power-mode/battery distribution, safe-state isolation path. | REQ-BCM-PWR-001, REQ-ZC-POWER-001, REQ-BCM-LIGHT-007 | HIL integration, FMEA |
| HWE.1 | HWE-INT-005 | BCM protected high-side outputs with current sense, PWM stage, KL30 ADC/PMIC monitor and LIN transceiver with wake/low-power modes. | REQ-BODY-INT-006, REQ-BODY-INT-008, NCV7755 | bench electrical test |
| HWE.2 | HWE-INT-006 | Dome/map LED driver and four quadrant ambient LIN LED nodes with constant-current regulation, local LED open/short and thermal detection, and <= 60 uA (Vendor claim) sleep current. | REQ-BODY-INT-002, REQ-BODY-INT-005, REQ-BODY-INT-007, IS32LT3183A | node bench test, sleep-current test |
| HWE.3 | HWE-INT-007 | Zonal eFuse/load-switch soft-start, overcurrent and thermal protection with hardware-disable gate; wake-capable door/liftgate inputs and LIN bus dominance detection. | REQ-BODY-INT-001, REQ-BODY-INT-009, REQ-ZC-POWER-004, REQ-ZC-POWER-005, REQ-BCM-PWR-004 | HIL short-circuit and stuck-wake tests |

## Vehicle-to-Stack Context Diagram

Traces `DOM-INT-001`, `SYS1-INT-001`, `SYS2-INT-001`, `SWE3-INT-001` and `SWE4-INT-001` from driver intent to code-level guards.

```mermaid
flowchart TD
    V["Vehicle and Driver"] --> D["Body Domain: courtesy, ambient, battery protection"]
    D --> E["ECU-BODY-BCM and Zonal Controller"]
    E --> HW["HW: high-side drivers, PWM, LIN transceiver, eFuse"]
    HW --> SWC["AUTOSAR SWCs: SWC-BCM-LIGHT, SWC-BCM-PWR, SWC-ZC-POWER"]
    SWC --> MOD["Module: IntLight_Arbitrator 20 ms runnable"]
    MOD --> CODE["SWE.4: quiescent guard, E2E check, Dem report"]
    CODE --> ACT["Dome, map, footwell, backlighting, 4 ambient quadrants"]
```

## System Architecture Diagram

Traces `SYS2-INT-001`, `SYS2-INT-002`, `IF-INT-001`, `IF-INT-002`, `HWE-INT-005`, `HWE-INT-006`, `HWE-INT-007` including dome/map/ambient LED drivers, LIN and CAN FD paths, and the safe-state path.

```mermaid
flowchart LR
    IN["Door ajar, RKE, dome and reading switches, RLS, dimmer"] --> BCM["ECU-BODY-BCM: SWC-BCM-LIGHT, SWC-BCM-PWR, SWC-BCM-DIAG"]
    CAN["CAN FD 0x300, 0x301, 0x400 with E2E P11"] <--> BCM
    ZC["Zonal Controller: SWC-ZC-POWER, SWC-ZC-IO"] <--> CAN
    ZC --> EF["eFuse array and protected interior feeders"]
    BCM --> HSD["High-side dome and footwell drivers with current sense"]
    BCM --> PWM["PWM backlighting driver"]
    BCM -->|"LIN-Light 0x10 / 0x11 / 0x3C"| LIN["LIN-Light cluster, BCM as master"]
    LIN --> DOME["Dome and map LED driver node"]
    LIN --> Q1["Ambient quadrant FL LED driver"]
    LIN --> Q2["Ambient quadrant FR LED driver"]
    LIN --> Q3["Ambient quadrant RL LED driver"]
    LIN --> Q4["Ambient quadrant RR LED driver"]
    HSD --> SAFE["Safe-state path: affected output off, PWM idle, zone isolation"]
    LIN --> SAFE
    EF --> SAFE
    BCM --> DEM["Dem and Dcm via gateway UDS"]
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-INT-001..005` and `SWE3-INT-001`: door-ajar arbitration, debounce and plausibility, theatre dimming, reading precedence, battery-protection timer, quadrant logic and safe-state branch.

```mermaid
flowchart TD
    A["Inputs: door ajar, unlock, switches, day/night, speed, KL30"] --> B{"Debounce and plausibility: 20 ms door, 5 s speed check"}
    B -->|"invalid or E2E fail"| SAFE["Safe state: affected output off, Dem event"]
    B -->|"valid"| C{"Ignition OFF battery-protection timer expired"}
    C -->|"expired or stuck request"| SAFE
    C -->|"active window"| D{"Door ajar or authorised unlock in DOOR mode"}
    D -->|"yes"| E["Courtesy on within 200 ms, 0.5 s fade-in"]
    D -->|"no"| F["Reading and demand lamps per local switch"]
    E --> G{"Reading lamp request or door reopen during fade-out"}
    G -->|"reading active"| H["Reading precedence: hold reading lamp"]
    G -->|"reopen"| I["Reverse theatre fade from current brightness"]
    H --> J["Quadrant logic: day/night scene, dimmer, moving guard"]
    I --> J
    F --> J
    J --> K{"Per-quadrant LIN status and LED fault valid"}
    K -->|"fault"| L["Degrade only affected quadrant, Dem B1C10-87 or B1C12-92"]
    K -->|"valid"| M["PWM voltage compensation, +/-10 % target"]
    L --> M
    M --> N{"Sleep request with all lamp requests cleared"}
    N -->|"yes and quiescent current within budget"| O["LIN NO_COM, 0x3C go-to-sleep, SBC sleep"]
    N -->|"no or residual request"| SAFE
```

## Interaction Sequence Diagram

Traces `IF-INT-001`, `IF-INT-002`, `CH-BODY-INT-007`, `NFR-INT-005` and `NFR-INT-006`: wake/courtesy, low-voltage shedding, LIN fault injection and recovery, and sleep entry with quiescent-current guard.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant BCM as ECU-BODY-BCM
    participant LGT as SWC-BCM-LIGHT
    participant PWR as SWC-BCM-PWR
    participant ZC as SWC-ZC-POWER
    participant RTE as AUTOSAR RTE
    participant LIN as LIN Ambient Nodes
    participant DEM as Dem and Dcm
    DRV->>BCM: RKE unlock and door ajar local wake
    BCM->>PWR: Validate wake reason via RTE
    PWR->>RTE: Publish WAKE and IF-BCM-PWR-001
    RTE->>ZC: ZC_PowerMode WAKE on CAN FD 0x300
    PWR->>LIN: LIN wake-up pulse 250 us to 5 ms
    LGT->>LIN: LIN_LIGHT_CMD 0x10 courtesy and welcome scene
    LIN-->>LGT: LIN_LIGHT_STATUS 0x11 with E2E P11
    LGT->>DRV: Dome and quadrant lamps within 200 ms
    Note over DRV,ZC: Fault injection: KL30 drops below 9 V then below 8 V
    ZC->>RTE: ZC_BatteryVoltage low via FR_PWR_STATUS 0x301
    PWR->>RTE: P-LoadShed non-essential lighting
    RTE->>LGT: Shed ambient and backlighting, outputs off below 8 V
    Note over LGT,LIN: Fault injection: rear-left LIN status absent for 1 s
    LGT->>DEM: Dem_SetEventStatus B1C10-87 failed
    LGT->>LIN: Fade failed quadrant off, keep other quadrants and hardwired lamps
    DRV->>LGT: Repair LIN wire, 3 consecutive valid status frames
    LGT->>DEM: Dem_SetEventStatus B1C10-87 passed, re-init quadrant
    DRV->>PWR: All requests released, vehicle locked, NO_COM for 5 s
    PWR->>LGT: Quiescent guard check: zero lamp requests, current within budget
    LGT->>LIN: BCM_LinSleepCmd 0x3C go-to-sleep and stop schedule
    PWR->>ZC: Coordinated sleep over CAN NM
    PWR->>DEM: Report stuck wake or excess sleep current if guard fails
```

## SWC and Software Architecture Diagram

Traces `SWE2-INT-001`, `IF-INT-005`, `CH-BODY-INT-010` on AUTOSAR Classic for the BCM and zonal controller; Adaptive/SOME/IP is not used on this QM body path.

```mermaid
flowchart TD
    subgraph APP["Application SWCs"]
        LGT["SWC-BCM-LIGHT: IntLight_Arbitrator, FadeCtrl, ZoneSupervisor"]
        PWR["SWC-BCM-PWR: PowerModeMgr, SleepEntry, VoltageMonitor"]
        DIAG["SWC-BCM-DIAG: Secured UDS and actuator interlock"]
        ZCP["SWC-ZC-POWER: ZonePowerMode, LoadShed"]
        ZIO["SWC-ZC-IO: eFuse channel control"]
    end
    subgraph RTE_LAYER["AUTOSAR RTE and VFB"]
        RTE["RTE ports: P-LoadRequests, P-LoadShed, P-InteriorLampReq, P-DiagControl"]
    end
    subgraph BSW["BSW"]
        COM["Com, LinIf, LinSM, CanNm, CanSM, E2E"]
        MEM["Dem, Dcm, NvM, EcuM, ComM"]
        DRV["Pwm, Lin, Adc, Dio, Gpt"]
    end
    MCAL["MCAL and Hardware: LIN transceiver, HSD, PWM timer, KL30 ADC, eFuse"]
    LGT --> RTE
    PWR --> RTE
    DIAG --> RTE
    ZCP --> RTE
    ZIO --> RTE
    RTE --> COM
    RTE --> MEM
    COM --> DRV
    MEM --> DRV
    DRV --> MCAL
```

## State Flow and State Machine

Traces `SWE3-INT-001`, `ALG-INT-001..005`, `SF-INT-008`: operational, degraded, sleep and safe states with explicit guards.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> WakeValidate: valid RKE or door ajar wake
    WakeValidate --> Courtesy: debounced door ajar or unlock and DOOR mode
    WakeValidate --> Off: wake source absent after debounce
    Courtesy --> Theater: all doors closed, exit delay started
    Theater --> Courtesy: door reopen reverses fade
    Theater --> ReadingActive: reading switch request precedence
    ReadingActive --> Theater: reading switch off
    Courtesy --> AmbientActive: welcome scene and valid LIN status
    AmbientActive --> BatterySaver: protection timeout or ignition OFF
    Theater --> BatterySaver: protection timeout or ignition OFF
    ReadingActive --> BatterySaver: protection timeout or stuck switch
    BatterySaver --> Off: all outputs off and timer reset condition
    AmbientActive --> LowVoltageShed: supply below 9 V for 500 ms or crank
    LowVoltageShed --> Off: supply below 8 V
    LowVoltageShed --> AmbientActive: supply valid 500 ms and request active
    AmbientActive --> DegradedZone: LIN no response or LED or thermal fault
    DegradedZone --> AmbientActive: 3 valid frames and fault healed
    DegradedZone --> SafeState: bus short or BCM internal fault
    DiagnosticOverride --> Off: session timeout or standstill interlock lost
    Off --> DiagnosticOverride: authenticated 0x2F or 0x31 at standstill
    Off --> Sleep: NO_COM, 0x3C go-to-sleep, quiescent guard passed
    Sleep --> WakeValidate: local wake or LIN wake pulse
    SafeState --> Off: fault cleared and self-test passed
    Off --> SafeState: internal self-test failure
```

## Module Design and Code-Level Design

**SWE.3 module contract (`SWE3-INT-001`, `SF-INT-008`, `NFR-INT-008`):**

| Aspect | Specification |
|---|---|
| Module / runnable | `IntLight_Arbitrator`, cyclic 20 ms (illustrative), `WCET <= 2 ms` (illustrative), static RAM 4 KiB and ROM 24 KiB (illustrative) |
| Required ports | `Rte_Read_P-DoorAjar`, `Rte_Read_P-LampSwitch`, `Rte_Read_P-DayNight`, `Rte_Read_P-VehicleSpeed`, `Rte_Read_P-BodyPowerMode`, `Rte_Read_P-BatteryVoltage`, `Rte_Read_P-LinStatus`, `Rte_Read_P-DiagControl` |
| Provided ports | `Rte_Write_P-InteriorLampReq` (`IF-BCM-LIGHT-005`), `Rte_Write_P-LoadRequests` (`P-LoadRequests`), `Pwm_SetDutyCycle`, `LinSM_RequestComMode`, `Dem_SetEventStatus` |
| Internal data | `IntLight_InputsType`, `IntLight_OutputsType`, `au8_QuadrantMask[4]` static const, `u16_ExitDelayMs`, `u16_BattProtectMs`, `u16_FadeStep`, `u8_ZoneFaultMask`, `u8_SafeEnable` and `u8_SafeEnableInv` dual-inverted pair |
| Error handling | Return codes `E_OK`, `E_NOT_OK`, `E_INVALID_ARG`, `E_TIMEOUT`; confirmed Dem events `DEM_INT_LIN_NO_RESPONSE`, `DEM_INT_STUCK_LAMP_REQUEST`, `DEM_INT_QUIESCENT_CURRENT`, `DEM_INT_UNDERVOLTAGE`, `DEM_INT_INTERNAL_FAULT` (illustrative IDs) |
| Safe state | `u8_PwmDuty = 0U`, `u8_SafeEnable = 0U`, `u8_SafeEnableInv = 0xFFU`, affected quadrant faded off, healthy zones and hardwired dome OFF switch retained |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* Static allocation only; no malloc; fixed 4-quadrant loop; Dem guards before actuation */
/* Thresholds and Dem event IDs are illustrative pending OEM calibration */

#include "IntLight_Types.h"
#include "Dem.h"

#define INT_BATT_MIN_MV          9000U
#define INT_BATT_HARD_OFF_MV     8000U
#define INT_LIN_SUPERVISION_MS   1000U
#define INT_QUIESCENT_BUDGET_UA  50U
#define INT_QUADRANT_COUNT       4U
#define INT_SAFE_INVERT_MASK     0xFFU

typedef struct
{
    uint16 u16_BattMv;
    uint16 u16_LinStatusAgeMs;
    uint8  u8_LampRequestMask;
    uint8  u8_AmbientEnabled;
    uint8  u8_SleepRequest;
    uint8  u8_QuiescentCurrentUa;
    uint8  u8_ActiveQuadrants;
} IntLight_InputsType;

typedef struct
{
    uint8 u8_PwmDuty;
    uint8 u8_LinSleepCmd;
    uint8 u8_SafeEnable;
    uint8 u8_SafeEnableInv;
} IntLight_OutputsType;

static const uint8 au8_QuadrantMask[INT_QUADRANT_COUNT] =
{
    0x01U, 0x02U, 0x04U, 0x08U
};

static Std_ReturnType IntLight_QuiescentGuard(
    const IntLight_InputsType * const p_In,
    IntLight_OutputsType * const p_Out)
{
    Std_ReturnType e_Ret = E_NOT_OK;
    uint8 u8_Idx;
    uint8 u8_ValidQuadrants = 0U;

    if ((p_In == NULL_PTR) || (p_Out == NULL_PTR))
    {
        (void)Dem_SetEventStatus(DEM_INT_INTERNAL_FAULT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        p_Out->u8_PwmDuty = 0U;
        p_Out->u8_LinSleepCmd = 0U;
        p_Out->u8_SafeEnable = 0U;
        p_Out->u8_SafeEnableInv = (uint8)(INT_SAFE_INVERT_MASK ^ p_Out->u8_SafeEnable);

        if (p_In->u16_BattMv <= INT_BATT_HARD_OFF_MV)
        {
            (void)Dem_SetEventStatus(DEM_INT_UNDERVOLTAGE, DEM_EVENT_STATUS_FAILED);
        }
        else if (p_In->u8_LampRequestMask != 0U)
        {
            (void)Dem_SetEventStatus(DEM_INT_STUCK_LAMP_REQUEST, DEM_EVENT_STATUS_FAILED);
        }
        else if (p_In->u16_LinStatusAgeMs > INT_LIN_SUPERVISION_MS)
        {
            (void)Dem_SetEventStatus(DEM_INT_LIN_NO_RESPONSE, DEM_EVENT_STATUS_FAILED);
        }
        else
        {
            for (u8_Idx = 0U; u8_Idx < INT_QUADRANT_COUNT; ++u8_Idx)
            {
                if ((p_In->u8_ActiveQuadrants & au8_QuadrantMask[u8_Idx]) != 0U)
                {
                    u8_ValidQuadrants += 1U;
                }
            }

            if ((p_In->u8_AmbientEnabled != 0U) && (u8_ValidQuadrants == 0U))
            {
                (void)Dem_SetEventStatus(DEM_INT_LIN_NO_RESPONSE, DEM_EVENT_STATUS_FAILED);
            }
            else if ((p_In->u8_SleepRequest != 0U) &&
                     (p_In->u8_QuiescentCurrentUa <= INT_QUIESCENT_BUDGET_UA) &&
                     (p_In->u16_BattMv >= INT_BATT_MIN_MV))
            {
                p_Out->u8_LinSleepCmd = 1U; /* LIN go-to-sleep 0x3C */
                e_Ret = E_OK;
            }
            else
            {
                (void)Dem_SetEventStatus(DEM_INT_QUIESCENT_CURRENT, DEM_EVENT_STATUS_FAILED);
            }
        }
    }
    return e_Ret;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| BCM courtesy lights on door ajar/unlock, about 20 to 30 s exit delay, theatre fade, and 10 min battery rundown protection | [GM Upfitter 2025 Colorado Electrical Body Builder Manual](https://www.gmupfitter.com/wp-content/uploads/2025/02/MY25-Colorado-Electrical-BBM.pdf) | Verified (Vendor claim) |
| Reading/demand lamps have their own switches and protected supply and are cut with interior lighting after 10 min ignition OFF | [GM Upfitter 2025 Colorado Electrical Body Builder Manual](https://www.gmupfitter.com/wp-content/uploads/2025/02/MY25-Colorado-Electrical-BBM.pdf) | Verified (Vendor claim) |
| Lamp arbitrator precedence among illuminated entry, exit, delay, battery saver and alarm; sleeping BCM may not serve liftgate ajar | [2014 Ford Edge workshop manual excerpt](https://www.fordedgeforum.com/topic/7564-interior-lights-wont-come-on-when-door-opens/) | Verified (Vendor claim) |
| LIN is used for RGB ambient LED nodes with zone-addressed colour, intensity, fade, diagnostics and low sleep current, 976 Hz and 3.968 kHz PWM options | [Electronic Design - Automotive RGB LED Interior Lighting](https://www.electronicdesign.com/technologies/components/article/21799761/develop-an-automotive-rgb-led-interior-lighting-system); [Microchip DS51714A](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ProductDocuments/UserGuides/51714a.pdf) | Verified (Vendor claim) |
| LIN go-to-sleep frame ID 0x3C with first byte 0x00; slaves sleep after about 4 s and no later than 10 s inactivity; wake pulse 250 us to 5 ms | [Twincomm - LIN Sleep and Wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/); [LIN Specification Package 2.2A](https://www.cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) | Verified |
| IS32LT3183A LIN slave LED driver maximum 60 uA sleep current; local LED open/short and thermal diagnostics | [Lumissil IS32LT3183A datasheet](https://www.lumissil.com/assets/pdf/core/IS32LT3183A_DS.pdf) | Verified (Vendor claim) |
| NCV7755 provides 8 high-side channels, two internal PWM generators, open-load OFF/ON diagnostics and limp-home | [onsemi NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf); [SOURCES.md SRC-016](../../../../docs/reality-check/SOURCES.md) | Verified (Vendor claim) |
| AUTOSAR Classic LinSM states UNINIT, INIT, NO_COM and FULL_COM with go-to-sleep and schedule requests; PWM driver supports Pwm_SetOutputToIdle | [AUTOSAR SWS LIN State Manager R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_LINStateManager.pdf); [AUTOSAR SWS PWM Driver R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_PWMDriver.pdf) | Standard |
| E2E Profile 11 uses 4-bit counter, CRC-8-SAE J1850 and Data ID; CAN FD supports up to 64-byte payload | [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) | Standard |
| Interior lighting is baseline QM; provisional ASIL A for glare and battery drain requires a project HARA | [Body domain README](../README.md); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | (assumption) |
| 9 V to 16 V operating range for 12 V systems (ISO 16750-2:2023 Code C); 200 ms, 1 s, 10 min, 50 uA, 2 ms WCET, DTC numbers and FTTI 500 ms | [Intepro ISO 16750-2 summary](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/); [body interior lighting function page](../03-functions/interior-lighting.md) | (illustrative) except 9 V to 16 V Code C (Standard) |
| Low-brightness ambient lighting improves perceived quality, while high brightness raises discomfort and distraction at night | [Lighting Research & Technology 42 (2010) 297-311](https://doi.org/10.1177/1477153510370554) | Verified |
| Quiescent drain from a LIN ambient node failing to sleep is a known field problem pattern | [PP-BODY-006](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) | Verified (repository) |

## References

1. [Decomposition Standard (repository)](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26, Standard (repository)
2. Spec Kit + V-Model Playbook (repository) (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26, Standard (repository)
3. [Interior Lighting function page (repository)](../03-functions/interior-lighting.md) - accessed 2026-12-26, Verified (repository)
4. [Body Signal Catalogue (repository)](../06-interfaces/signal-catalogue.md) - accessed 2026-12-26, Verified (repository)
5. [SWC-BCM-PWR (repository)](../../../../ecus/bcm/swcs/SWC-BCM-PWR.md) - accessed 2026-12-26, Verified (repository)
6. [SWC-ZC-POWER (repository)](../../../../ecus/zone-controller/swcs/SWC-ZC-POWER.md) - accessed 2026-12-26, Verified (repository)
7. [SWC-BCM-LIGHT (repository)](../../../../ecus/bcm/swcs/SWC-BCM-LIGHT.md) - accessed 2026-12-26, Verified (repository)
8. [Reality-Check Source Register (repository)](../../../../docs/reality-check/SOURCES.md) - accessed 2026-12-26, Verified (repository)
9. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25, Standard
10. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25, Standard
11. [ISO 26262-4:2018 - System level](https://www.iso.org/standard/68386.html) - accessed 2026-12-25, Standard
12. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25, Standard
13. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25, Standard
14. [UNECE Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25, Standard
15. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25, Standard
16. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25, Standard
17. [ISO 11898-1:2015 - CAN data link layer](https://www.iso.org/standard/63648.html) - accessed 2026-12-25, Standard
18. [ISO 17987-3:2025 - LIN protocol specification](https://www.iso.org/standard/85127.html) - accessed 2026-12-25, Standard
19. [Intepro Systems - ISO 16750-2 automotive electrical loads](https://inteprosystems.com/standards/iso-16750-2-automotive-electrical-loads/) - accessed 2026-12-25, Standard summary
20. [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25, Standard
21. [AUTOSAR SWS LIN State Manager R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_LINStateManager.pdf) - accessed 2026-12-25, Standard
22. [AUTOSAR SWS PWM Driver R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_PWMDriver.pdf) - accessed 2026-12-25, Standard
23. [MISRA C:2025](https://www.misra.org.uk/) - accessed 2026-12-26, Standard
24. [CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26, Standard
25. [GM Upfitter - 2025 Chevrolet Colorado Electrical Body Builder Manual](https://www.gmupfitter.com/wp-content/uploads/2025/02/MY25-Colorado-Electrical-BBM.pdf) - accessed 2026-12-25, Vendor claim
26. [Lumissil IS32LT3183A LIN LED driver datasheet](https://www.lumissil.com/assets/pdf/core/IS32LT3183A_DS.pdf) - accessed 2026-12-25, Vendor claim
27. [onsemi NCV7755 octal high-side driver datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) - accessed 2026-12-25, Vendor claim
28. [onsemi AND9103/D - NCV7430 LIN RGB LED driver](https://www.onsemi.com/download/application-notes/pdf/and9103-d.pdf) - accessed 2026-12-25, Vendor claim
29. [Microchip DS51714A - Interior Ambient Lighting Module User's Guide](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ProductDocuments/UserGuides/51714a.pdf) - accessed 2026-12-25, Vendor claim
30. [Electronic Design - Develop An Automotive RGB LED Interior Lighting System](https://www.electronicdesign.com/technologies/components/article/21799761/develop-an-automotive-rgb-led-interior-lighting-system) - accessed 2026-12-25, Vendor claim
31. [LIN Specification Package Revision 2.2A](https://www.cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25, Standard
32. [Twincomm - LIN Sleep and Wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - accessed 2026-12-25, Vendor claim
33. [2014 Ford Edge workshop manual excerpt](https://www.fordedgeforum.com/topic/7564-interior-lights-wont-come-on-when-door-opens/) - accessed 2026-12-25, Vendor claim
34. [Influence of ambient lighting in a vehicle interior on the driver's perceptions, Lighting Research & Technology 42 (2010)](https://doi.org/10.1177/1477153510370554) - accessed 2026-12-25, Verified
35. [PP-BODY-006 - Quiescent current drain from LIN node not sleeping (repository)](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) - accessed 2026-12-26, Verified (repository)

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
