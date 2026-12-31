# Level Chain - Climate Control (Body / HVAC)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, thermal architecture and supplier datasheets)  
**Owner:** Body domain / HVAC control function  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain record set:** `CH-BODY-CLI-001` .. `CH-BODY-CLI-009` (additive level-chain records; no existing IDs renumbered)  
**Canonical anchors:** `REQ-BODY-CLI-001..010`, `SCN-BODY-CLI-001..005`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-006`..`008`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028`, `REQ-BCM-PWR-001`, `REQ-BCM-PWR-005`..`010`, `REQ-ZC-IO-001`..`009`, `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-008`..`011`, `REQ-VCU-THERMAL-015`, `REQ-VCU-THERMAL-017`, `REQ-VCU-THERMAL-018`, `SWC-BCM-PWR`, `SWC-ZC-IO`, `SWC-VCU-THERMAL`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 14229-1; ISO 11898-1; ISO 17987; ISO 24089; MISRA C:2025; CERT C)

## 1. Feature scope and assumptions

This chain decomposes the body climate-control function from vehicle intent down to MISRA C:2025 code-level constructs for the HVAC control unit (`ECU-BODY-HVAC`, which may be integrated into the BCM or a zone controller depending on vehicle architecture; assumption). It traces the canonical requirements `REQ-BODY-CLI-001..010` and scenarios `SCN-BODY-CLI-001..005` from [Climate Control](../03-functions/climate-control.md), along with the body signal catalogue in [Signal Catalogue](../06-interfaces/signal-catalogue.md), the BCM power SWC [SWC-BCM-PWR](../../../../ecus/bcm/swcs/SWC-BCM-PWR.md), the zonal I/O SWC [SWC-ZC-IO](../../../../ecus/zone-controller/swcs/SWC-ZC-IO.md) and the thermal arbitration SWC [SWC-VCU-THERMAL](../../../../ecus/vehicle-control-unit/swcs/SWC-VCU-THERMAL.md).

Operational states are Off, Auto, Manual, Defrost, Preconditioning, Degraded, SafeAirflow and HvDeEnergized. Comfort regulation is QM in the body baseline; defrost/visibility and refrigerant/HV compressor and PTC safety carry **provisional ASIL A** assignments in the canonical page pending a project HARA per ISO 26262-3. All thresholds, ASIL assignments, FTTI values, DTC numbers, pin numbers and current limits in this document are marked `(illustrative)` or `(assumption)` unless fixed by a cited regulation or public datasheet. This is a documentation chain, not a safety case or homologation proof. Non-goals: battery-cell thermal-runaway detection (BMS), torque arbitration (VCU), refrigerant mechanical circuit design and infotainment HMI rendering.

**Chain record set:** `CH-BODY-CLI-001` .. `CH-BODY-CLI-009` are additive chain-level index records distributed across the four chain tables below; they do not replace or renumber any canonical ID.

## 2. Requirement groups

> Every group table uses columns: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-CLI-001 | DOM | The vehicle shall provide a windshield defrosting and defogging system meeting the 49 CFR 571.103 / SAE J902 demonstration, and (EU) air-conditioning systems shall use refrigerant with GWP <= 150 (Directive 2006/40/EC); R1234yf (A2L) installations shall follow SAE J639 high-pressure cutoff, pressure relief, warning label and unique fittings. | Regulatory forward visibility and refrigerant/climate protection. | ASIL A (assumption) / High | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`; [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) (accessed 2026-12-25, Standard); [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) (accessed 2026-12-25, Standard) | Homologation chamber test, inspection | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |
| DOM-CLI-002 | DOM | OEM feature policy shall offer AUTO, Manual, front/rear defrost, rear-zone control with rear lock, air-quality recirculation and authenticated remote/scheduled preconditioning, with comfort functions QM in the body baseline. | Occupant comfort with predictable driver authority and low workload. | QM / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-005`, `REQ-BODY-CLI-008`; `StR-BODY-CLI-001..005` | Design review, vehicle evaluation | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005` |
| DOM-CLI-003 | DOM | Cabin climate demand shall be arbitrated against battery and e-drive thermal demand with defrost/demist priority, while predictable sensor limits are mitigated per SOTIF rather than treated as random malfunctions. | Shared HV thermal capacity and foreseeable performance limits. | ASIL A (assumption) / High | `REQ-BODY-CLI-007`, `REQ-VCU-THERMAL-008`, `REQ-VCU-THERMAL-009`; [ISO 21448:2022](https://www.iso.org/standard/77490.html) (accessed 2026-12-25, Standard) | HIL arbitration test, SOTIF analysis | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-CLI-001 | SWE.1 / SWE.3 | In AUTO, the controller shall run a cabin-temperature closed loop from `HVAC_CabinTemp`, ambient, evaporator and sunload inputs, updating blower, blend-door, mode-door, recirculation, compressor and PTC requests at least every 100 ms (illustrative) with a default setpoint of 22 degC (illustrative). | Stable comfort regulation with bounded actuator activity. | QM / High | `REQ-BODY-CLI-001`; `HVAC_CabinTemp`, `HVACP_TempSetpointReq` | HIL step-response and climatic-chamber test | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` |
| ALG-CLI-002 | SWE.1 / SWE.3 | Front panel requests over LIN shall be applied within 200 ms (illustrative), rear-zone requests within 500 ms (illustrative), and rear inputs shall be ignored while the front rear-lock is active; manual changes exit AUTO. | Driver authority and rear child-safety lockout. | QM / High | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`; `HVACP_BlowerLevelReq`, `HVACP_TempSetpointReq` | HIL response test, LIN conformance test | `SCN-BODY-CLI-001` |
| ALG-CLI-003 | SWE.3 | A front-defrost or automatic-fog request shall take priority over comfort, recirculation and preconditioning: enter Defrost within 1 s (illustrative), close recirculation, force fresh air and windshield distribution, command maximum blower and heating/dehumidification, and hold until explicit cancel. | Regulatory visibility priority and fog prevention. | ASIL A (assumption) / High | `REQ-BODY-CLI-004`, `REQ-VCU-THERMAL-009`; `HVACP_ModeDefrostReq` | FMVSS 103 chamber test, HIL priority test | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` |
| ALG-CLI-004 | SWE.3 | Auto recirculation shall use PM2.5 and windshield-humidity inputs, limit continuous recirculation to 10 min (illustrative) before returning to fresh air, and hard-close recirculation whenever Defrost is active. | Cabin air quality and fog avoidance. | QM / Medium | `REQ-BODY-CLI-005`; Sensirion SAPS and SAAF vendor claims | HIL sensor injection, vehicle air-quality test | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002` |
| ALG-CLI-005 | SWE.1 / SWE.3 | All analogue and LIN/CAN sensor inputs shall pass range, rate-of-change, cross-sensor plausibility and freshness checks with bounded debounce; invalid temperature inputs shall use a modelled substitute, while invalid refrigerant pressure shall remove the compressor request within 100 ms (illustrative). | Prevent unsafe actuation from stuck, drifted or fraudulent signals. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`; `REQ-ZC-IO-002`, `REQ-VCU-THERMAL-001` | SIL fault injection, HIL sensor simulation | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-CLI-001 | SYS.1 / SYS.2 | Vehicle-level response budgets (illustrative): defrost entry <= 1 s, compressor removal on overpressure or invalid pressure <= 100 ms, blower fault detection <= 2 s, door-actuator stall detection <= 5 s, AUTO-to-Manual transfer <= 200 ms. | Bound exposure to visibility loss, refrigerant overpressure and actuator damage. | ASIL A (assumption) / High | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-020` | HIL timing measurement, fault-injection campaign | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| NFR-CLI-002 | SYS.2 / SWE.3 | The 100 ms climate control runnable shall have WCET <= 5 ms, RAM <= 8 kB and ROM <= 64 kB (all illustrative), with static allocation and no heap use. | Deterministic schedulability on a Classic AUTOSAR MCU. | QM / High | `REQ-BODY-CLI-001`; `REQ-BCM-PWR-005` | WCET analysis, static memory map, static analysis | `SCN-BODY-CLI-001` |
| NFR-CLI-003 | HWE / SYS.2 | The ECU shall operate on the 9 V to 16 V supply window, shed PTC, compressor and rear blower below 9.5 V for 500 ms while preserving the front defrost air path, recover above 10.5 V for 2 s, and meet an ECU sleep quiescent budget of 100 uA at 12 V (all illustrative). | Cold-crank robustness and battery drain prevention. | QM / High | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-006`, `REQ-BCM-PWR-010` | Bench load-shed test, quiescent-current measurement | `SCN-BODY-CLI-002` |
| NFR-CLI-004 | SWE.1 | Input freshness supervision shall use the configured timeouts (illustrative): LIN panel heartbeat 1 s with default defrost fallback after 5 s, compressor/PTC/HVAC feedback 500 ms, humidity/PM2.5 LIN 500 ms, `BCM_Climate_PreconditionReq` 300 ms, and powertrain/HV CAN 100 to 500 ms. | Deterministic detection of lost communication per cross-cutting timeout policy. | QM / High | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020`, `REQ-ZC-IO-004` | HIL network fault injection | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| NFR-CLI-005 | SWE.4 | Code-level fault reporting shall use bounded debounce counters, explicit initialization, no dynamic allocation and Dem event status calls with snapshot data; diagnosis shall be masked only during configured wake stabilization (illustrative 2 s) and defined supply dips. | MISRA C:2025 / CERT C compliance and reliable diagnostic evidence. | ASIL A (assumption) / Medium | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-013`; [MISRA C:2025](https://www.misra.org.uk/) (accessed 2026-12-26, Standard) | Static analysis, unit test, diagnostic conformance | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-CLI-001 | SYS.2 / SWE.2 | Front/rear panel requests and climate status shall use LIN-HVAC `LIN_HVAC_REQ` 0x50 / `LIN_HVAC_STATUS` 0x51 with LIN checksum and application timeout supervision (illustrative 300 ms defrost bit, 500 ms setpoint and blower); the HVAC control unit or BCM/ZCU acts as LIN master (assumption). | Deterministic panel acquisition over a low-cost single-master bus. | QM / High | `REQ-BODY-CLI-002`, `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020`, `REQ-ZC-IO-004`, `REQ-ZC-IO-009`; `HVACP_ModeDefrostReq`, `HVAC_ClimateStatus` | LIN conformance test, HIL wire-open injection | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` |
| IF-CLI-002 | SYS.2 / SWE.2 | Vehicle power mode, speed, gear, door locks, crash, HV SoC, available HV power, isolation and interlock shall arrive over CAN FD with E2E protection (illustrative E2E P11 for status and P5 where an ASIL is confirmed per `REQ-BODY-SYS-021`); `BCM_Climate_PreconditionReq` shall use E2E P11 plus authenticated remote command validation. | Protect safety-relevant vehicle-state and remote-activation paths. | ASIL A (assumption) / High | `REQ-BODY-CLI-008`, `REQ-BODY-SYS-021`, `REQ-BCM-PWR-001`, `IF-BCM-PWR-001`, `IF-VCU-THERMAL-008`; [AUTOSAR E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-25, Standard) | HIL E2E fault injection, integration test | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| IF-CLI-003 | SYS.2 / SWE.2 | Compressor enable/speed and PTC power requests and feedback shall use LIN or CAN (illustrative: compressor LIN/CAN, PTC LIN) with 500 ms feedback timeout; air-path blower PWM and blend/mode/recirc actuator commands shall carry current, speed or position feedback. | Supervisor coverage for HV and air-path actuators. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-CLI-009`, `REQ-VCU-THERMAL-010`, `REQ-VCU-THERMAL-011`, `HVAC_BlowerFeedback` | HIL actuator fault injection, bench stall test | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| IF-CLI-004 | SWE.1 / SWE.2 | Diagnostic access over DoCAN (ISO 14229 / ISO 15765) shall support 0x19, 0x22, 0x2E, 0x2F, 0x31, 0x14, 0x27, 0x3E and 0x85; 0x2F/0x31 actuator control requires extended session, 0x27 SecurityAccess, standstill (< 5 km/h, illustrative) and a 30 s (illustrative) limit with returnControlToECU. | Safe service actuation and standardized fault evidence. | QM / High | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-ZC-IO-008`, `REQ-VCU-THERMAL-017`; [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) (accessed 2026-12-25, Standard) | UDS conformance test, security test | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-CLI-001 | SYS.1 | Safety Goal SG1: prevent unreasonable risk of loss of windshield visibility caused by HVAC blower, door-actuator, sensor or air-path failure, by maintaining the fail-safe airflow path and a driver-visible degraded-defrost warning (HARA pending). | Visibility loss contributes to collision risk. | ASIL A (assumption) / High | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009`; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25, Standard) | HARA, FMEA `FM-BODY-016` / `FM-BODY-017`, HIL | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003` |
| SF-CLI-002 | SYS.1 | Safety Goal SG2: prevent refrigerant overpressure / A2L release and unintended HV compressor or PTC energization under overpressure, invalid sensor, HV isolation/interlock fault or crash (HARA pending). | Refrigerant release and HV energy hazard. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`; [49 CFR 571.103](https://www.law.cornell.edu/cfr/text/49/571.103) and [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) (accessed 2026-12-25, Standard / Verified) | HARA, HIL fault injection, bench overpressure test | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| SF-CLI-003 | SYS.2 | TSR: on blower/actuator fault within 2 s / 5 s (illustrative) command windshield distribution, fresh air and maximum open-loop blower where feedback is missing, store a DTC and warn the driver; on overpressure, invalid pressure or lost feedback remove the compressor request within 100 ms / 500 ms (illustrative) and keep PTC or ventilation where safe. | Define FTTI and safe states at system allocation. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028`, `REQ-BCM-PWR-010` | HIL fault-injection and recovery test | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| SF-CLI-004 | SWE.1 | SSR: E2E and freshness checks on all ASIL-relevant CAN FD inputs, pressure range/plausibility cross-check against ambient and compressor model, defrost priority arbitration and Dem reporting with freeze-frame data before executing any HV or fail-safe transition. | Software safety mechanisms for SG1 and SG2. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-021`, `REQ-VCU-THERMAL-001`, `REQ-VCU-THERMAL-013`; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25, Standard) | SIL fault injection, requirement review | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| SF-CLI-005 | SWE.3 | Module safety mechanism: dual-inverted storage of compressor-enable and defrost-fail-safe flags, bounded debounce counters, independent hardware high-pressure cutoff path and freedom from interference between comfort and visibility/HV safety elements. | Detect single-point storage corruption and prevent comfort tasks from blocking safe-state transitions. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25, Standard) | Unit test, fault injection, FFI analysis | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |
| SF-CLI-006 | SWE.4 | Code-level safety guard: verify E2E CRC/counter, raw sensor range and pressure plausibility before setting the dual-inverted compressor-enable flags; on any failure set the safe inverted pair, call `Dem_SetEventStatus` and return an explicit error code. | Make the safe state the default code path. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | Static analysis (MISRA C:2025 / CERT C), unit test | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-CLI-001 | HWE.1 | Acquire cabin, ambient and evaporator NTC temperatures, windshield RH and glass temperature (SAAF LIN 2.2 at 19.2 kBd, 9 to 16 V supply, response < 10 s, vendor claim), PM2.5 over LIN and refrigerant high-side pressure via analog ADC or private LIN with open/short detection. | Provide physically valid control and safety inputs. | QM / ASIL A (assumption) | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-005`, `REQ-BODY-CLI-006`, `REQ-ZC-IO-002`; [Sensirion SAAF](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor) (accessed 2026-12-25, Vendor claim) | Bench sensor characterization, ADC range test | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |
| HWE-CLI-002 | HWE.2 | Drive the blower via MOSFET PWM or smart blower/BLDC module with current and speed feedback, and blend/mode/recirculation doors via stepper or DC motor drivers with potentiometer or Hall position feedback; protect outputs with current limiting, thermal shutdown and eFuse/high-side diagnostics. | Enable closed-loop air-path control and stall/short detection. | ASIL A (assumption) / High | `REQ-BODY-CLI-009`, `REQ-ZC-IO-003`, `REQ-ZC-IO-005`; [Infineon HVAC control module](https://www.infineon.com/application/automotive-hvac-control) (accessed 2026-12-25, Vendor claim) | Bench stall, open-load and short-circuit test | `SCN-BODY-CLI-003` |
| HWE-CLI-003 | HWE.3 | Hardware safety mechanisms shall include an SAE J639 high-pressure compressor cutoff switch and pressure relief device independent of software, HV interlock and isolation supervision by BMS/VCU, hardware PWM/platform shutdown on crash or MCU reset, and a voltage supervisor forcing outputs off below 9.0 V (illustrative). | Independent last line of defence for refrigerant, HV and low-voltage hazards. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-006`, `REQ-BCM-PWR-007`; [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) (accessed 2026-12-25, Verified) | Bench overpressure trip, crash/reset de-energize test | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-005` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-CLI-001 | SYS.1 | The vehicle shall regulate cabin temperature to the occupant setpoint in AUTO, execute panel and rear-zone commands, manage recirculation and air quality, and enable remote/scheduled preconditioning only under the stated parked, locked, SoC and authentication conditions. | Customer-visible climate and convenience intent. | QM / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-005`, `REQ-BODY-CLI-008` | Vehicle test, HIL | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005` |
| SYS1-CLI-002 | SYS.1 | The vehicle shall satisfy the provisional safety goals SG1 (visibility) and SG2 (refrigerant/HV) derived from HARA, together with FMVSS 103 / SAE J902 defrost performance, before series release. | Regulatory and functional-safety acceptance at vehicle level. | ASIL A (assumption) / High | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-CLI-009`; `SF-CLI-001`, `SF-CLI-002` | HARA, FMVSS 103 chamber test, HIL | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |
| SYS2-CLI-001 | SYS.2 | Allocate cabin mode decision, closed-loop regulation, air-path actuation and panel supervision to `ECU-BODY-HVAC` (or integrated BCM/ZCU host, assumption); allocate LIN master / I/O abstraction to `SWC-ZC-IO` or BCM, body power mode and load shedding to `SWC-BCM-PWR`, and shared compressor/PTC capacity arbitration and defrost priority to `SWC-VCU-THERMAL`. | Assign responsibilities across body, zonal and powertrain ECUs. | QM / ASIL A (assumption) / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-007`, `REQ-VCU-THERMAL-008`, `REQ-VCU-THERMAL-009`, `REQ-BCM-PWR-001`, `REQ-ZC-IO-006` | Architecture review, HIL integration test | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-004` |
| SYS2-CLI-002 | SYS.2 | Allocate safe-state paths: fail-safe defrost airflow held on air-path faults, compressor/PTC requests removed on pressure/HV/crash faults, low-voltage load shedding coordinated with `SWC-BCM-PWR`, cluster warning via `REQ-BODY-SYS-028`, and diagnostic control via `Dem`/`Dcm`. | Ensure deterministic degradation across ECU boundaries. | ASIL A (assumption) / High | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028`, `REQ-BCM-PWR-010` | HIL fault injection and recovery test | `SCN-BODY-CLI-002`, `SCN-BODY-CLI-003`, `SCN-BODY-CLI-004` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-CLI-001 | SWE.1 | Software shall validate range, freshness, E2E status and cross-sensor plausibility for panel, temperature, humidity, PM2.5, pressure, compressor/PTC feedback, vehicle and HV signals; substitutes shall be bounded and invalid HV/pressure signals shall inhibit compressor request. | Prevent propagation of corrupted inputs into actuation. | ASIL A (assumption) / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-010`, `REQ-ZC-IO-002`, `REQ-VCU-THERMAL-001` | SIL fault injection, review | `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005` |
| SWE2-CLI-001 | SWE.2 | On AUTOSAR Classic, partition the HVAC control SWC (conceptual allocation), `SWC-BCM-PWR`, `SWC-ZC-IO` and `SWC-VCU-THERMAL` behind RTE/VFB ports, with Com/LinIf/CanIf/E2E, Dem/Dcm, EcuM/ComM/CanNm and IoHwAb/NvM BSW services; authenticated remote preconditioning enters through the gateway/Adaptive path. | Clear ASIL/QM separation and standardized basic-software services. | QM / ASIL A (assumption) / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-008`, `REQ-BODY-CLI-010`, `SWC-BCM-PWR`, `SWC-ZC-IO`, `SWC-VCU-THERMAL`; [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25, Standard) | Integration test, architecture inspection | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005` |
| SWE3-CLI-001 | SWE.3 | Detailed design shall specify the 100 ms `ClimaCtrl_Run` runnable, the operational/degraded/safe state machine, bounded PI/blend-door lookup tables, debounce counters, fallback timers, return codes and dual-inverted safety-enable storage. | Deterministic implementation of mode logic and fail-safe behavior. | ASIL A (assumption) / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009`, `REQ-BCM-PWR-010` | Unit test, state-transition coverage | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-003` |
| SWE4-CLI-001 | SWE.4 | Implementation shall use static allocation, bounded loops, explicit initialization, named constants, MISRA C:2025 / CERT C compliant constructs, E2E/plausibility gates before actuation, dual-inverted safety flags and `Dem_SetEventStatus` reporting with snapshot data. | Defensive code patterns that preserve safe state under faults. | ASIL A (assumption) / High | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`; [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) (accessed 2026-12-26, Standard) | Static analysis, unit test, MISRA compliance report | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-CLI-001 | SYS.2 / SWE.1 | Remote or scheduled preconditioning requests shall be authenticated, authorized and replay-protected by the backend/T-Box, accepted only from the T-Box/gateway and only when parked, gear P, ignition OFF, doors locked and HV healthy; rejected or aborted requests shall cause no HV activation and be logged in the telematics/event log. | Prevent unauthorized HV energization and energy drain. | QM / High (UNECE R155 interface) | `REQ-BODY-CLI-008`, `REQ-BODY-SYS-017`, `BCM_Climate_PreconditionReq`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25, Standard) | Penetration test, HIL replay test | `SCN-BODY-CLI-005` |
| SEC-CLI-002 | SWE.1 / SWE.2 | Because LIN provides checksum and error detection but no native cryptography, spoofed HVAC panel or sensor frames shall not enable HV loads, bypass defrost fail-safe behavior or suppress warnings; CAN FD safety-relevant messages shall use E2E protection. | Compensate for unauthenticated LIN sub-networks. | QM / ASIL A (assumption) / High | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-021`, `REQ-ZC-IO-004`; [LIN 2.2A Specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) (accessed 2026-12-25, Standard) | LIN fuzz test, HIL spoofing test | `SCN-BODY-CLI-004` |
| SEC-CLI-003 | SYS.2 / SWE.1 | Diagnostic actuator control (0x2F/0x31) and safety-relevant calibration writes (0x2E) shall require extended session, 0x27 SecurityAccess, standstill and a bounded time limit with logging; software and calibration updates shall use signed packages under the OEM CSMS/SUMS and ISO 24089 process. | Prevent diagnostic misuse and unauthorized calibration changes. | QM / High | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-014`, `REQ-ZC-IO-008`, `REQ-VCU-THERMAL-018`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25, Standard) | Security test, diagnostic conformance test | `SCN-BODY-CLI-003`, `SCN-BODY-CLI-005` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-CLI-001 | Functional and algorithmic chain record for climate control, DOM -> SWE.4 | `REQ-BODY-CLI-001..010`; `SCN-BODY-CLI-001..005` | Chain trace review |
| CHAIN | CH-BODY-CLI-002 | Cabin-temperature closed loop with defrost priority and fault fallback | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | HIL and chamber test |
| SYS.1 | SYS1-CLI-001 | Regulate cabin temperature to the setpoint, execute panel and rear-zone commands, and manage air quality and remote preconditioning. | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-002`, `REQ-BODY-CLI-003`, `REQ-BODY-CLI-005`, `REQ-BODY-CLI-008` | Vehicle test, HIL |
| SYS.2 | SYS2-CLI-001 | Allocate mode decision and air-path control to `ECU-BODY-HVAC`, LIN/I/O to BCM/ZCU, power/load shedding to `SWC-BCM-PWR` and capacity arbitration with defrost priority to `SWC-VCU-THERMAL`. | `REQ-BODY-CLI-001`, `REQ-VCU-THERMAL-008`, `REQ-VCU-THERMAL-009`, `REQ-ZC-IO-006` | Architecture review, HIL integration |
| SWE.1 | SWE1-CLI-001 | Specify input plausibility, freshness, E2E checks, substitute values, defrost priority and Dem reporting before actuation. | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-010` | SIL fault injection |
| SWE.3 | SWE3-CLI-001 | Implement `ClimaCtrl_Run` (100 ms illustrative), cabin-temperature closed loop, defrost override, recirculation timer and dual-inverted safety flags. | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | Unit test, state-transition coverage |
| SWE.4 | SWE4-CLI-001 | Enforce static allocation, bounded loops, explicit initialization, named constants, E2E/plausibility gates and `Dem_SetEventStatus` before compressor or PTC release. | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | Static analysis, unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-CLI-003 | Safety chain record for visibility and refrigerant/HV hazards | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-CLI-009` | HARA and HIL fault injection |
| CHAIN | CH-BODY-CLI-004 | ISO 26262-3 HARA to ISO 26262-6 software safety mechanisms and MISRA C:2025 guards | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-BODY-CLI-006` | Safety review, static analysis |
| SYS.1 | SF-CLI-001 | SG1: prevent loss of windshield visibility from HVAC air-path, actuator or sensor failure. | ASIL A (assumption) / HARA pending | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-009` | HARA, FMEA `FM-BODY-016` / `-017`, HIL |
| SYS.2 | SF-CLI-003 | TSR: fail-safe defrost airflow path, driver warning, and compressor/PTC removal on pressure, HV or feedback faults. | ASIL A (assumption) / FTTI 100 ms or 2 s / 5 s (illustrative) | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028` | HIL fault injection |
| SWE.1 | SF-CLI-004 | SSR: E2E and freshness checks, pressure plausibility versus ambient and compressor model, defrost priority and Dem freeze-frame reporting. | ASIL A (assumption) / 100 ms (illustrative) | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-SYS-021`, `REQ-VCU-THERMAL-001` | SIL fault injection |
| SWE.3 | SF-CLI-005 | Dual-inverted compressor-enable and defrost-fail-safe storage, bounded debounce and FFI from comfort functions. | ASIL A (assumption) / per FTTI above | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | Unit test, FFI analysis |
| SWE.4 | SF-CLI-006 | Guard with E2E CRC/counter, raw range and pressure plausibility before setting safe inverted pair; report Dem failure and return explicit error code. | ASIL A (assumption) / immediate on overpressure | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010` | Static analysis (MISRA C:2025), unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-CLI-005 | Non-functional and interface chain record for timing, LIN/CAN, E2E and UDS | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | HIL and conformance test |
| CHAIN | CH-BODY-CLI-006 | Resource and code-level constraint chain record, static allocation and Dem reporting | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-010`, `REQ-BCM-PWR-005` | WCET analysis, static analysis |
| SYS.1 | NFR-CLI-001 | Vehicle response budgets: defrost entry <= 1 s, compressor cutoff <= 100 ms, blower fault <= 2 s, actuator fault <= 5 s (all illustrative). | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009` | HIL timing measurement |
| SYS.2 | IF-CLI-001 | LIN-HVAC panel `LIN_HVAC_REQ` 0x50 / `LIN_HVAC_STATUS` 0x51, CAN FD E2E-protected vehicle/HV state and LIN/CAN compressor and PTC requests. | `REQ-BODY-CLI-002`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-ZC-IO-004` | LIN/CAN conformance, HIL timeout injection |
| SWE.1 | NFR-CLI-004 | Signal timeout supervision: panel 1 s / fallback 5 s, actuator and feedback 500 ms, preconditioning command 300 ms, CAN 100 to 500 ms (illustrative). | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-020` | HIL network fault injection |
| SWE.3 | NFR-CLI-002 | 100 ms cyclic runnable WCET <= 5 ms, RAM <= 8 kB, ROM <= 64 kB (illustrative), static allocation only. | `REQ-BODY-CLI-001`, `REQ-BCM-PWR-005` | WCET analysis, memory-map inspection |
| SWE.4 | NFR-CLI-005 | Bounded debounce counters, no heap, explicit initialization, Dem event status with snapshot and masked-diagnosis windows only as configured. | `REQ-BODY-CLI-010`, `REQ-BODY-SYS-013` | Static analysis, unit test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-CLI-007 | Hardware and domain chain record for HVAC sensors, actuators and HW safety mechanisms | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-ZC-IO-002` | Bench and HIL |
| CHAIN | CH-BODY-CLI-008 | AUTOSAR SWC architecture chain record across BCM, ZCU and VCU | `SWC-BCM-PWR`, `SWC-ZC-IO`, `SWC-VCU-THERMAL`, `REQ-BODY-CLI-001` | Integration test |
| CHAIN | CH-BODY-CLI-009 | Cross-cutting security, diagnostics and timing chain record | `REQ-BODY-CLI-008`, `REQ-BODY-CLI-010`, `REQ-BODY-SYS-017` | Penetration and diagnostic test |
| DOM | DOM-CLI-001 | FMVSS 103 / SAE J902 defrost and defog demonstration, EU GWP <= 150 MAC Directive and SAE J639 A2L refrigerant safeguards. | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006` | Homologation chamber test, regulatory inspection |
| SYS.1 | SYS1-CLI-002 | Provisional ASIL A safety goals for visibility and refrigerant/HV hazards pending ISO 26262-3 HARA. | `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-CLI-009` | HARA, HIL |
| SYS.2 | SYS2-CLI-002 | HW/SW safe-state allocation: fail-safe airflow, compressor and PTC removal, load shedding and driver warning. | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BCM-PWR-010`, `REQ-BODY-SYS-027` | HIL fault injection |
| HWE.1 | HWE-CLI-001 | Cabin/ambient/evaporator NTC, windshield RH and glass temperature (SAAF LIN 2.2, 19.2 kBd, 9 to 16 V, vendor claim), PM2.5 LIN and refrigerant pressure sensor. | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-005`, `REQ-BODY-CLI-006`, `REQ-ZC-IO-002` | Bench characterization |
| HWE.2 | HWE-CLI-002 | Blower PWM / smart blower with current and speed feedback, blend/mode/recirc door actuators with position feedback, protected H-bridge or stepper drivers. | `REQ-BODY-CLI-009`, `REQ-ZC-IO-003`, `REQ-ZC-IO-005` | Bench stall and short-circuit test |
| HWE.3 | HWE-CLI-003 | SAE J639 high-pressure cutoff switch and pressure relief, HV interlock/isolation supervision, hardware shutdown on crash/reset and undervoltage supervisor. | `REQ-BODY-CLI-006`, `REQ-BODY-CLI-007`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-006` | Bench trip and de-energize test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-CLI-001..003`, `SYS1-CLI-001..002`, `SYS2-CLI-001` and the chain records `CH-BODY-CLI-001` .. `CH-BODY-CLI-008`.

```mermaid
flowchart TD
    DRV["Vehicle Driver and Mobile App"] --> DOM["Body Domain Policy: FMVSS 103, MAC GWP 150, StR-BODY-CLI"]
    DOM --> SYS1["SYS.1 Vehicle Intent: Comfort, Defrost Visibility, Preconditioning"]
    SYS1 --> SYS2["SYS.2 Allocation: ECU-BODY-HVAC, BCM, ZCU, VCU"]
    SYS2 --> HW["HWE: Panel LIN, NTC and RH Sensors, Blower, Blend Door Actuators, Compressor, PTC"]
    SYS2 --> SWE2["SWE.2 AUTOSAR RTE and VFB"]
    HW --> SWC["Application SWCs: HVAC Control Conceptual, SWC-BCM-PWR, SWC-ZC-IO, SWC-VCU-THERMAL"]
    SWE2 --> SWC
    SWC --> MOD["SWE.3 Module: ClimaCtrl_Run, State Machine, Plausibility, Debounce"]
    MOD --> CODE["SWE.4 Code: MISRA C 2025 Guards, Dual-Inverted Flags, Dem"]
```

## System Architecture Diagram

Traces `SYS2-CLI-001..002`, `IF-CLI-001..003`, `HWE-CLI-001..003`, `SF-CLI-003` and `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`.

```mermaid
flowchart LR
    subgraph CABIN["Cabin Inputs"]
        PANEL["Front and Rear HVAC Panel LIN"]
        HUM["Windshield Humidity Sensor SAAF"]
        PM["PM2.5 Sensor SAPS"]
        TEMP["Cabin Ambient and Evaporator NTC"]
    end
    subgraph AIRPATH["Air Path Actuators"]
        BLOW["Blower Motor and PWM Driver"]
        BLEND["Blend Mode and Recirc Door Actuators"]
    end
    subgraph REFRIG["HV and Refrigerant Subsystem"]
        PRES["Refrigerant Pressure Sensor"]
        COMP["Electric A/C Compressor"]
        PTC["HV PTC Heater"]
        CUTOFF["HW High-Pressure Cutoff and Relief"]
    end
    subgraph CTRL["Controllers and Networks"]
        HVAC["ECU-BODY-HVAC Climate Controller"]
        BCM["ECU-BODY-BCM Gateway and Power"]
        ZCU["Zone Controller ZCU I/O"]
        VCU["ECU-PTW-VCU Thermal Arbitration"]
        TB["T-Box and Backend"]
    end
    PANEL -->|"LIN-HVAC 0x50"| HVAC
    HUM -->|"LIN 2.2 19.2 kBd"| HVAC
    PM -->|"LIN"| HVAC
    TEMP -->|"ADC or LIN"| HVAC
    PRES -->|"Analog or LIN"| HVAC
    PRES --> CUTOFF
    CUTOFF -->|"Independent HW Cutoff"| COMP
    HVAC -->|"PWM and Feedback"| BLOW
    HVAC -->|"Bounded Drive and Position"| BLEND
    HVAC -->|"LIN or CAN Request"| COMP
    HVAC -->|"LIN Power Request"| PTC
    HVAC <-->|"CAN FD E2E"| BCM
    HVAC <-->|"LIN Master"| ZCU
    HVAC <-->|"Capacity Arbitration"| VCU
    TB -->|"Authenticated Request"| BCM
    BCM --> HVAC
    HVAC -->|"Safe-State Airflow"| SAFE["Defrost Fail-Safe Fresh Air Windshield Max Blower"]
    HVAC -->|"HV De-Energize"| SHED["Compressor and PTC Off, Load Shed, Warning"]
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-CLI-001..005`, `SF-CLI-003..004`, `IF-CLI-004` and `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`.

```mermaid
flowchart TD
    START["Wake-Up and Read Panel Sensor CAN and LIN Inputs"] --> VAL["Range, Freshness, E2E, LIN Checksum and Plausibility"]
    VAL -->|"Invalid"| SUB["Substitute Modelled Value and Increment Debounce"]
    SUB --> DEB{"Debounce Exceeded or Overpressure?"}
    VAL -->|"Valid"| PRIO{"Defrost or Auto-Fog Request Active?"}
    PRIO -->|"Yes"| DEF["DEFROST PRIORITY: Fresh Air, Recirc Closed, Windshield, Max Blower and Heat"]
    DEF --> AIR["Command Air Path and Check 1 s Entry Guard"]
    PRIO -->|"No"| MODE{"AUTO or MANUAL or PRECONDITIONING?"}
    MODE -->|"AUTO"| LOOP["Cabin Temp Error and PI or Blend-Door Map"]
    LOOP --> ACT["Blower Blend Mode Recirc Compressor and PTC Requests"]
    ACT --> MEAS["Measure Cabin Temp Humidity Evaporator and Sunload"]
    MEAS -->|"100 ms Cycle"| VAL
    MODE -->|"MANUAL"| MAN["Map Panel Requests within 200 ms"]
    MAN --> ACT
    MODE -->|"PRECOND"| PRE["Gate Parked Locked Gear P SoC HV Health and Auth"]
    PRE -->|"Pass"| ACT
    PRE -->|"Fail"| REJ["Reject Request, Log Event, No HV Activation"]
    DEB -->|"Yes"| SAFE["Safe State: Hold Defrost Airflow, Compressor and PTC Off, Dem DTC, Warning"]
    DEB -->|"No"| PRIO
    ACT --> SUP["Supervise Blower Current Speed and Door Position"]
    SUP -->|"Stall or Deviation"| SAFE
```

## Interaction Sequence Diagram

Traces `IF-CLI-002..004`, `SF-CLI-003..006`, `NFR-CLI-001`, `NFR-CLI-004` and `SCN-BODY-CLI-004`, `SCN-BODY-CLI-005`; includes the A/C request and refrigerant-pressure fault fallback with recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver or App
    participant BCM as BCM Gateway
    participant HVECU as ECU-BODY-HVAC
    participant SWC as HVAC Control SWC
    participant RTE as AUTOSAR RTE
    participant VCU as VCU Thermal SWC
    participant COMP as E-Compressor
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: AUTO and setpoint 22 degC over LIN-HVAC
    BCM->>HVECU: Panel frame HVACP_TempSetpointReq
    HVECU->>RTE: Rte_Read panel and sensor ports
    RTE->>SWC: Validated input signals
    SWC->>VCU: Cabin cooling capacity request over CAN FD E2E P11
    VCU-->>SWC: HV power grant and compressor limit
    SWC->>COMP: A/C enable and speed request over LIN
    COMP-->>SWC: Speed current and fault feedback
    Note over SWC,COMP: Fault injection - refrigerant pressure above 32 bar or invalid sensor
    COMP->>HVECU: Pressure out of range or overpressure indication
    HVECU->>SWC: Plausibility check fails in 100 ms
    SWC->>COMP: Remove compressor request within 100 ms
    SWC->>DEM: Dem_SetEventStatus B1D42-62 failed with snapshot
    SWC->>BCM: Degraded cooling warning and PTC fallback request
    BCM-->>DRV: Cluster climate fault message
    TST->>DEM: UDS 0x19 ReadDTCInformation
    DEM-->>TST: Stored DTC and snapshot record
    Note over SWC,DEM: Recovery - valid pressure 5 s and clear DTC with UDS 0x14
```

## SWC and Software Architecture Diagram

Traces `SWE2-CLI-001`, `IF-CLI-001..004`, `SEC-CLI-002`, `SWC-BCM-PWR`, `SWC-ZC-IO` and `SWC-VCU-THERMAL` (the HVAC control SWC is a conceptual allocation pending ECU consolidation decision).

```mermaid
flowchart TD
    subgraph APP["AUTOSAR Classic Application Layer"]
        HCSW["HVAC Control SWC Conceptual: Mode State Machine, Regulation, Plausibility"]
        PWR["SWC-BCM-PWR: Power Mode, Voltage, Load Shed"]
        IO["SWC-ZC-IO: LIN Master, ADC and Debounce"]
        THM["SWC-VCU-THERMAL: Capacity Arbitration and Defrost Priority"]
        DIAG["Diagnostic SWC: UDS 0x19 0x22 0x2F 0x31"]
    end
    subgraph RTEVFB["RTE and VFB"]
        RTE["AUTOSAR RTE and VFB Ports"]
    end
    subgraph BSW["Basic Software"]
        COM["Com and CanIf and LinIf and E2E"]
        DEM["Dem and Dcm"]
        ECUM["EcuM and ComM and CanNm"]
        IOAB["IoHwAb and ADC and PWM and Dio"]
        NVM["NvM and Coding Checksum"]
    end
    subgraph MCAL["MCAL and Drivers"]
        DRV["PWM Blower Driver, Stepper Drivers, LIN and CAN FD Transceivers"]
    end
    HCSW --> RTE
    PWR --> RTE
    IO --> RTE
    THM --> RTE
    DIAG --> RTE
    RTE --> COM
    RTE --> DEM
    RTE --> ECUM
    RTE --> NVM
    RTE --> IOAB
    COM --> DRV
    IOAB --> DRV
    DEM --> DIAG
```

## State Flow and State Machine

Traces `ALG-CLI-003`, `SWE3-CLI-001`, `SF-CLI-003`, `SF-CLI-005` and `REQ-BODY-CLI-004`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-008`, `REQ-BODY-CLI-009`; priority is `HvDeEnergized` and `SafeAirflow` > `Defrost` > `Preconditioning` > `Auto` / `Manual`.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Auto: valid wake and AUTO request
    Off --> Manual: manual panel request
    Off --> Preconditioning: authenticated request and parked locked gear P SoC ok
    Auto --> Manual: driver changes fan or mode
    Manual --> Auto: AUTO selected
    Auto --> Defrost: defrost button or auto fog request
    Manual --> Defrost: defrost button
    Auto --> Preconditioning: remote request accepted while parked
    Defrost --> Auto: defrost cancelled and AUTO was active
    Defrost --> Manual: defrost cancelled and manual restored
    Preconditioning --> Auto: cabin target reached
    Preconditioning --> Off: door unlock or drive gear or timeout
    Auto --> Degraded: sensor implausible or LIN timeout
    Manual --> Degraded: sensor implausible or LIN timeout
    Degraded --> Auto: fault healed and valid sensors
    Degraded --> Manual: fault healed and manual request
    Auto --> SafeAirflow: blower or actuator fault
    Manual --> SafeAirflow: blower or actuator fault
    Defrost --> SafeAirflow: blower fault or critical sensor invalid
    Preconditioning --> SafeAirflow: HV or pressure fault
    Degraded --> SafeAirflow: debounce exceeded
    SafeAirflow --> Off: ignition cycle or fault cleared
    SafeAirflow --> Auto: fault healed and AUTO selected
    SafeAirflow --> Manual: fault healed and manual request
    Auto --> HvDeEnergized: overpressure or HV isolation fault or crash
    Defrost --> HvDeEnergized: overpressure or HV isolation fault or crash
    HvDeEnergized --> SafeAirflow: pressure valid and no HV fault
    HvDeEnergized --> Off: crash latch or ignition cycle
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-CLI-001`, `ALG-CLI-005`, `SF-CLI-005`, `NFR-CLI-002`):

| Contract item | Definition (illustrative unless cited) |
|---|---|
| Module / runnable | `ClimaCtrl_Run` in the HVAC control SWC (conceptual allocation), 100 ms cyclic on `OS_TASK_CLIMA_10MS` decimated by 10; ASIL A (assumption) elements partitioned from QM comfort scheduling |
| Required ports | `Rte_Read_PanelSetpoint`, `Rte_Read_PanelModeDefrost`, `Rte_Read_CabinTemp`, `Rte_Read_AmbientTemp`, `Rte_Read_EvapTemp`, `Rte_Read_WindshieldRH`, `Rte_Read_Pm25`, `Rte_Read_RefrigerantPressure`, `Rte_Read_VehPowerMode`, `Rte_Read_HvLimits`, `Rte_Read_PrecondAuth` |
| Provided ports | `Rte_Write_BlowerPwmReq`, `Rte_Write_BlendDoorTarget`, `Rte_Write_ModeDoorTarget`, `Rte_Write_RecircDoorTarget`, `Rte_Write_CompressorReq`, `Rte_Write_PtcPowerReq`, `Rte_Write_ClimateStatus`, `Rte_Write_WarningReq` |
| Internal data | `Cli_StateType e_State`; `Cli_PressureStateType s_ClimaPressure` with `u16_CompEnableSafe` and `u16_CompEnableSafeInv`; `uint8` debounce counters; 16-entry static const blend-door lookup table; 32-sample ring buffer for cabin-temperature filtering |
| Error handling / return codes | `CLI_RET_OK`, `CLI_RET_INVALID_INPUT`, `CLI_RET_OVERPRESSURE`, `CLI_RET_E2E_FAILED`; on any non-OK return the compressor enable pair is set to safe inverted values, `Dem_SetEventStatus` is called and `SafeAirflow` or `HvDeEnergized` is entered |
| Timing / resource budget | WCET <= 5 ms, RAM <= 8 kB, ROM <= 64 kB (illustrative), static allocation only; Dem debounce 100 ms for pressure plausibility and 2 s / 5 s for blower / door faults (illustrative) |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; traces `SWE4-CLI-001`, `SF-CLI-006`, `REQ-BODY-CLI-006`, `REQ-BODY-CLI-009`, `REQ-BODY-CLI-010`):** sensor plausibility gate with dual-inverted compressor-enable storage and Dem reporting. `Dem_SetEventStatus` and `CLI_DTC_PRESSURE_PLAUS` (illustrative mapping to `B1D42-62`) are provided by the AUTOSAR Dem configuration.

```c
/* Static allocation only; no dynamic memory; bounded loops; explicit initialization. */
#include <stdint.h>
/* Dem_SetEventStatus and CLI_DTC_PRESSURE_PLAUS are provided by AUTOSAR Dem. */

#define CLI_PRESSURE_RAW_MIN_U16      0U
#define CLI_PRESSURE_RAW_MAX_U16      4095U
#define CLI_AMBIENT_MAX_DECIDEG_U16   850U
#define CLI_PRESSURE_CUTOFF_BAR_U16   32U /* illustrative or OEM calibrated */
#define CLI_DEBOUNCE_LIMIT_U8         10U /* 100 ms at 10 ms call rate, illustrative */
#define CLI_COMP_ENABLE_SAFE_U16      0xA55AU
#define CLI_COMP_ENABLE_SAFE_INV_U16  0x5A5AU
#define CLI_COMP_DISABLE_U16          0x0000U
#define CLI_COMP_DISABLE_INV_U16      0xFFFFU

typedef enum
{
    CLI_RET_OK = 0,
    CLI_RET_INVALID_INPUT,
    CLI_RET_OVERPRESSURE,
    CLI_RET_E2E_FAILED
} Cli_ReturnType;

typedef struct
{
    uint16_t u16_PressureRaw;
    uint16_t u16_PressureBar;
    uint8_t  u8_FaultDebounce;
    uint16_t u16_CompEnableSafe;
    uint16_t u16_CompEnableSafeInv;
} Cli_PressureStateType;

static Cli_PressureStateType s_ClimaPressure;

static uint8_t Cli_IsPressurePlausible(uint16_t u16_Raw,
                                       uint16_t u16_AmbientDeciDegC)
{
    uint8_t u8_Ok = 0U;
    if ((u16_Raw > CLI_PRESSURE_RAW_MIN_U16) &&
        (u16_Raw < CLI_PRESSURE_RAW_MAX_U16) &&
        (u16_AmbientDeciDegC <= CLI_AMBIENT_MAX_DECIDEG_U16))
    {
        u8_Ok = 1U;
    }
    return u8_Ok;
}

Cli_ReturnType Cli_HandleRefrigerantPressure(uint16_t u16_Raw,
                                             uint16_t u16_AmbientDeciDegC,
                                             uint8_t  u8_E2EState,
                                             uint16_t u16_PressureBar)
{
    Cli_ReturnType e_Ret = CLI_RET_OK;

    if (u8_E2EState != 0U)
    {
        e_Ret = CLI_RET_E2E_FAILED;
    }
    else if (Cli_IsPressurePlausible(u16_Raw, u16_AmbientDeciDegC) == 0U)
    {
        e_Ret = CLI_RET_INVALID_INPUT;
    }
    else
    {
        s_ClimaPressure.u16_PressureRaw = u16_Raw;
        s_ClimaPressure.u16_PressureBar = u16_PressureBar;
    }

    if ((e_Ret != CLI_RET_OK) ||
        (u16_PressureBar >= CLI_PRESSURE_CUTOFF_BAR_U16))
    {
        if (s_ClimaPressure.u8_FaultDebounce < CLI_DEBOUNCE_LIMIT_U8)
        {
            s_ClimaPressure.u8_FaultDebounce++;
        }
        /* Immediate removal of compressor request on overpressure or invalid sensor. */
        s_ClimaPressure.u16_CompEnableSafe = CLI_COMP_DISABLE_U16;
        s_ClimaPressure.u16_CompEnableSafeInv = CLI_COMP_DISABLE_INV_U16;
        if (s_ClimaPressure.u8_FaultDebounce >= CLI_DEBOUNCE_LIMIT_U8)
        {
            (void)Dem_SetEventStatus(CLI_DTC_PRESSURE_PLAUS,
                                     DEM_EVENT_STATUS_FAILED);
            if (e_Ret == CLI_RET_OK)
            {
                e_Ret = CLI_RET_OVERPRESSURE;
            }
        }
    }
    else
    {
        s_ClimaPressure.u8_FaultDebounce = 0U;
        /* Dual-inverted safety storage checked by the compressor release gate. */
        s_ClimaPressure.u16_CompEnableSafe = CLI_COMP_ENABLE_SAFE_U16;
        s_ClimaPressure.u16_CompEnableSafeInv = CLI_COMP_ENABLE_SAFE_INV_U16;
        (void)Dem_SetEventStatus(CLI_DTC_PRESSURE_PLAUS,
                                 DEM_EVENT_STATUS_PASSED);
    }
    return e_Ret;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| 49 CFR 571.103 requires a windshield defrosting and defogging system and references SAE J902 section 3 with a 5-minute warm-up and 35-minute test cycle; exact SAE J902 pass criteria not verified from a primary copy | [49 CFR 571.103, Cornell LII](https://www.law.cornell.edu/cfr/text/49/571.103) | Verified (Standard) |
| EU Directive 2006/40/EC bans MAC systems with GWP above 150 from 2011 for new types and 2017 for all new vehicles; HFO-1234yf GWP 4, HFC-134a GWP 1,430 (US EPA) and A2L classification with SAE J639 cutoff, relief, label and unique fittings | [Directive 2006/40/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040); [US EPA MVAC](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) | Verified (Standard) |
| Windshield anti-fogging sensors use LIN 2.2 at 19.2 kBd, 9 to 16 V supply and response time below 10 s; PM2.5 sensors alert HVAC over LIN | [Sensirion SAAF](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor); [Sensirion SAPS](https://sensirion-automotive.com/products/particulate-matter-sensor) | Vendor claim |
| Electric A/C compressors are LIN/CAN-controlled HV scroll machines (24 V to 800 V classes); HV PTC heaters deliver 10 to 12 kW at 250 to 880 V over LIN on selected Webasto units | [Sanden Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/); [Webasto HVH](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html) | Vendor claim |
| Classic HVAC control units are LIN nodes under the BCM while newer architectures use CAN or zonal controllers; door actuators use potentiometer or Hall feedback; blowers use MOSFET or smart drivers with diagnostic feedback | [IC Navigator](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/); [Infineon HVAC](https://www.infineon.com/application/automotive-hvac-control) | Vendor claim / secondary |
| LIN is single-master, up to 19.2 kbit/s, with checksum and error detection but no native cryptography; CAN FD is ISO 11898-1:2015; UDS is ISO 14229-1:2020 | [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) | Standard |
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; ISO 26262:2018 ASIL derives from HARA, not from feature naming; all ASIL A labels here are provisional | [ASPICE 4.1](https://www.automotivespice.com/); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | Standard / (assumption) |
| AUTOSAR Classic RTE, Dem/Dcm and E2E Profiles 11 and 22 (R25-11); Profiles 1 and 2 are legacy | [AUTOSAR Classic](https://www.autosar.org/standards/classic-platform/); [AUTOSAR Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [AUTOSAR E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | Standard |
| 100 ms AUTO cycle, 200 ms panel response, 1 s defrost entry, 100 ms compressor cutoff, 32 bar cutoff, 85 degC PTC outlet limit, 10 min recirculation timer, 20 % SoC and 30 min preconditioning timeout, 2 s / 5 s fault debounce, 100 uA sleep budget | [Climate Control canonical page](../03-functions/climate-control.md); [SWC-BCM-PWR](../../../../ecus/bcm/swcs/SWC-BCM-PWR.md) | (illustrative) |
| B1D4x / U1D4x DTC codes and illustrative thresholds are placeholders; `U0164-87` and `U0100-87` come from the body DTC catalogue | [dtc-catalogue.md](../07-diagnostics/dtc-catalogue.md); [Climate Control canonical page](../03-functions/climate-control.md) | (illustrative) / Verified for U-codes |

## References

1. [ASPICE 4.1 - Automotive SPICE](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard)
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard)
3. [ISO 21448:2022 - SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard)
4. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard)
5. [ISO 14229-1:2020 - UDS application layer](https://www.iso.org/standard/72439.html); [ISO 15765-2:2016 - DoCAN](https://www.iso.org/standard/66574.html) - accessed 2026-12-25 (Standard)
6. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html) - accessed 2026-12-25 (Standard)
7. [LIN Specification Package Revision 2.2A - LIN Consortium](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25 (Standard; ISO 17987 series)
8. [ISO 24089:2023 - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard)
9. [49 CFR 571.103 - Windshield defrosting and defogging systems](https://www.law.cornell.edu/cfr/text/49/571.103) - accessed 2026-12-25 (Standard)
10. [Directive 2006/40/EC - MAC Directive](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32006L0040) - accessed 2026-12-25 (Standard)
11. [US EPA - Acceptable Refrigerants and their Impacts](https://www.epa.gov/mvac/acceptable-refrigerants-and-their-impacts) - accessed 2026-12-25 (Verified regulator guidance; SAE J639 conditions)
12. [Sanden Europe - Electrical Compressor](https://www.sanden-europe.com/product/electrical-compressor/); [Webasto - High Voltage Heaters](https://www.webasto.com/en-int/newsroom/press-releases/efficient-high-voltage-heaters.html) - accessed 2026-12-25 (Vendor claim)
13. [Sensirion Automotive - Anti-fogging sensor SAAF](https://sensirion-automotive.com/products/anti-foggingauto-defrost-sensor); [Particulate matter sensor SAPS](https://sensirion-automotive.com/products/particulate-matter-sensor) - accessed 2026-12-25 (Vendor claim)
14. [IC Navigator - Automotive HVAC Control Unit](https://icnavigator.com/applications/automotive-electronics-assemblies/hvac-control-unit/); [Infineon - HVAC control module](https://www.infineon.com/application/automotive-hvac-control) - accessed 2026-12-25 (Vendor claim / secondary)
15. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR CP SWS Dem R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [AUTOSAR E2E Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25 (Standard)
16. [MISRA C:2025](https://www.misra.org.uk/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard)
17. [NREL - Off-Board Powered Thermal Preconditioning in Electric Drive Vehicles](https://digital.library.unt.edu/ark:/67531/metadc846734/m2/1/high_res_d/1001443.pdf); [MDPI WEVJ 15(6):224, 2024](https://www.mdpi.com/2032-6653/15/6/224) - accessed 2026-12-25 (Verified research; simulation and conference results)
18. Canonical repository chain anchors: [Climate Control](../03-functions/climate-control.md), [Signal Catalogue](../06-interfaces/signal-catalogue.md), [Requirements Catalogue](../04-requirements/requirements-catalogue.md), [DTC Catalogue](../07-diagnostics/dtc-catalogue.md), [Body FMEA](../08-failure-modes/fmea-body.md), [SWC-BCM-PWR](../../../../ecus/bcm/swcs/SWC-BCM-PWR.md), [SWC-ZC-IO](../../../../ecus/zone-controller/swcs/SWC-ZC-IO.md), [SWC-VCU-THERMAL](../../../../ecus/vehicle-control-unit/swcs/SWC-VCU-THERMAL.md) - accessed 2026-12-26
19. [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md); Spec Kit + V-Model Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [Reality Check Sources](../../../../docs/reality-check/SOURCES.md) - accessed 2026-12-26

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
