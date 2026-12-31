# Level Chain - Wiper and Washer (Body / BCM)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, LDF schedule and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-BCM` wiper function owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Level-chain record ID:** `CH-BODY-WIP-001` (group anchors `CH-BODY-WIP-001`..`CH-BODY-WIP-009`)  
**Canonical anchors:** `REQ-BODY-WIP-001`..`REQ-BODY-WIP-010`, `SCN-BODY-WIP-001`..`SCN-BODY-WIP-005`, `REQ-BCM-WIPER-001`..`REQ-BCM-WIPER-010`, `SWC-BCM-WIPER`, `PP-BODY-005`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229-1; ISO 11898-1/2; ISO 17987; ISO 24089)

## 1. Feature scope and assumptions

This chain decomposes the body-domain wiper and washer function from vehicle/regulation intent down to a MISRA C:2025 code-level stall and diagnostic guard in `SWC-BCM-WIPER` on `ECU-BODY-BCM`. Operational states cover manual LOW/HIGH/intermittent, rain-sensor AUTO, wash-wipe, park and winter park, service position, stall/block protection, LIN loss park-run and secured diagnostic actuation. Safety values (ASIL B for loss of forward vision, ASIL A for rain-auto degradation), FTTI, current thresholds, DTC values, pin numbers, timings and retry counts are engineering assumptions or illustrative values unless explicitly attributed to a cited standard or datasheet; they must be confirmed by a project HARA and the supplier LIN Description File (LDF). Non-goals are rain-sensor optical performance guarantees (SOTIF limitation), mechanical linkage design and safety confirmation of the type-approval sweep performance, which remain owned by the vehicle homologation and mechanism suppliers. The `PP-BODY-005` field failure pattern (wiper LIN stall or unexpected stop) is the primary degradation driver for the safety, hardware and code-level views.

## 2. Requirement groups

> Every group uses the eight columns `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`. Group anchors are `CH-BODY-WIP-001`..`CH-BODY-WIP-009` in this order.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-WIP-001 | DOM | The vehicle shall provide two distinct front wiper sweep frequencies (10 to 55 cycles/min and at least 45 complete cycles/min, separated by at least 15 cycles/min) and sweep coverage of at least 98 % of vision area A and 80 % of vision area B, as specified in Regulation (EU) 2021/535 Annex IV (Standard). | Type-approval visibility requirement; fixes the vehicle-level function envelope. | QM / High | `REQ-BODY-WIP-001`; Regulation (EU) 2021/535 Annex IV | Type-approval test / vehicle test | `SCN-BODY-WIP-001` |
| DOM-WIP-002 | DOM | The windscreen washer shall clear at least 60 % of vision area A from a reservoir of at least 1.0 litre and withstand blocked nozzles under the -18 degC to +80 degC environmental conditions of Regulation (EU) 2021/535 Annex IV (Standard). | Ensures cleaning performance and fluid availability across the operating environment. | QM / High | `REQ-BODY-WIP-004`; Regulation (EU) 2021/535 Annex IV | Homologation / bench test | `SCN-BODY-WIP-005` |
| DOM-WIP-003 | DOM | The headlamp cleaning device shall operate only when the headlamps are switched on and shall achieve at least 70 % cleaning efficiency at the defined measuring points per UN Regulation No. 45 Rev. 2 (Standard). | Regulatory interlock and night-time visibility performance. | QM / High | `REQ-BODY-WIP-007`; UN R45 Rev. 2 | Homologation / HIL test | `SCN-BODY-WIP-005` |
| DOM-WIP-004 | DOM | The wiper system shall withstand a blocked or snow-loaded stall for 15 s without fuse blow or hazardous overheating per Regulation (EU) 2021/535 Annex IV, and the function is domain-classified as safety-relevant for forward vision (ASIL B assumption, confirm by HARA). | Snow/ice blockage is a real field hazard that must degrade to a defined safe state. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027`; `PP-BODY-005` | HARA / stall bench test | `SCN-BODY-WIP-004` |
| DOM-WIP-005 | DOM | Winter park and raised service position strategies are OEM-specific sequences and park targets, not fixed by regulation; cross-domain coordination with power mode and cluster warnings is required. | Prevents an unintended raised blade while driving and defines cross-domain HMI duties. | QM / Medium | `REQ-BODY-WIP-003`; `REQ-BODY-WIP-008`; `REQ-BODY-WIP-009` | Inspection / vehicle test | `SCN-BODY-WIP-002`, `SCN-BODY-WIP-004` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-WIP-001 | SWE.1 / SWE.3 | Debounce the front wiper stalk for 20 to 50 ms (illustrative) and command the selected intermittent, LOW or HIGH mode over `IF-BCM-WIPER-001` within 200 ms (illustrative) of a debounced selection. | Avoids nuisance transitions while preserving responsive manual control. | ASIL A (assumption) | `REQ-BODY-WIP-001`; `REQ-BCM-WIPER-001`; `SCN-BODY-WIP-001` | SIL / HIL test | `SCN-BODY-WIP-001` |
| ALG-WIP-002 | SWE.1 / SWE.3 | In AUTO/INT with valid rain data, compute intermittent dwell from a static rain-intensity and vehicle-speed map such that dwell decreases as rain intensity and speed increase, and transition to LOW/HIGH when rain crosses debounced thresholds. | Keeps the windscreen clear with minimal distraction; static map avoids dynamic allocation. | ASIL A (assumption) | `REQ-BODY-WIP-002`; `REQ-BCM-WIPER-002`; `SCN-BODY-WIP-002` | SIL / bench test | `SCN-BODY-WIP-002` |
| ALG-WIP-003 | SWE.1 / SWE.3 | On deselection or wash-wipe completion, request the park target (normal or winter park), verify park confirmation by comparing park-switch and Hall/angle feedback within a calibrated timeout of 5 s (illustrative), and de-energise only after park is confirmed. | Park verification prevents blades stopping in the driver field of view or freezing to the glass. | ASIL A (assumption) | `REQ-BODY-WIP-003`; `REQ-BCM-WIPER-003`; `SCN-BODY-WIP-001` | HIL / bench test | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002` |
| ALG-WIP-004 | SWE.1 / SWE.3 | While the front or rear washer switch is active and supply is valid, run the corresponding pump and coordinate a wash-wipe cycle; cut the pump on overcurrent, low voltage or a 10 s maximum continuous run time (illustrative) and finish with the wipers parked. | Delivers fluid ahead of the sweep and protects the pump against dry run or stall. | QM / High | `REQ-BODY-WIP-004`; `REQ-BCM-WIPER-004`; `SCN-BODY-WIP-005` | HIL / bench test | `SCN-BODY-WIP-005` |
| ALG-WIP-005 | SWE.1 / SWE.3 | Detect a stall when motor current exceeds a calibrated threshold and/or Hall/angle speed falls below a calibrated minimum for longer than a stall timeout of 1000 ms (illustrative, derived from the 1 s illustrative detection target); cut drive, report a stall status over LIN, attempt a bounded reverse retry (2 to 3 retries, reduced duty, illustrative) and stop with a DTC if blockage persists while keeping the park reference valid. On LIN timeout (3 to 5 missed frames or 250 to 500 ms illustrative, derived from the LDF), the motor slave drives a controlled local-Hall park run instead of holding the last command. | Directly mitigates `PP-BODY-005` late stall cut-off, hold-last-command and park-position loss. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BCM-WIPER-005`; `PP-BODY-005`; `SCN-BODY-WIP-004` | Fault injection / HIL / stall bench test | `SCN-BODY-WIP-004` |
| ALG-WIP-006 | SWE.1 / SWE.3 | Supervise `IF-BCM-WIPER-003` rain frames; when no valid rain data arrives for 1 s (illustrative), store a LIN timeout DTC, fall back to a fixed-interval intermittent dwell in AUTO and indicate degraded automatic operation, leaving manual LOW/HIGH unaffected. | Prevents stale rain values or unexpected full-speed wiping after LIN loss. | ASIL A (assumption) | `REQ-BODY-WIP-006`; `REQ-BCM-WIPER-006`; `SCN-BODY-WIP-003` | LIN fault injection / HIL | `SCN-BODY-WIP-003` |
| ALG-WIP-007 | SWE.1 / SWE.3 | Interlock the headlamp washer with `P-HeadlampOn` and a windscreen washer request, suppress further cleaning during a configured cleaning period (illustrative); debounce the low washer fluid switch over 3 consecutive readings or 10 s (illustrative) before requesting the cluster warning. | Conserves fluid and prevents slosh-induced nuisance warnings. | QM / Medium | `REQ-BODY-WIP-007`; `REQ-BODY-WIP-009`; `REQ-BCM-WIPER-007`; `REQ-BCM-WIPER-009`; `SCN-BODY-WIP-005` | HIL / bench test | `SCN-BODY-WIP-005` |
| ALG-WIP-008 | SWE.1 / SWE.3 | Enter and hold service position only after the ignition-OFF then MIST sequence (ignition OFF then MIST within 20 s, held more than 2 s, illustrative) and exit on ignition ON or timeout (10 min illustrative); accept UDS `0x2F`/`0x31` actuator overrides only after authentication, below 5 km/h and for at most 30 s (illustrative). | Prevents unintended movement during blade service or diagnostic actuation. | QM / High | `REQ-BODY-WIP-008`; `REQ-BODY-WIP-010`; `REQ-BCM-WIPER-008`; `REQ-BCM-WIPER-010` | HIL / security test | `SCN-BODY-WIP-004`, `SCN-BODY-WIP-005` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-WIP-001 | SYS.2 / SWE.3 | Stall-to-current-cut FTTI of 1000 ms (illustrative), wiper feedback LIN loss detection of 200 ms (illustrative) and command response within 200 ms (illustrative) of a debounced stalk change. | Bounds the time in a stalled or visibility-degraded condition. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BCM-WIPER-001`; `REQ-BCM-WIPER-005`; `SWC-BCM-WIPER` | Timing analysis / HIL | `SCN-BODY-WIP-004` |
| NFR-WIP-002 | SWE.2 / SWE.3 | Task WCET budget of 0.7 ms in `BcmBody20ms` and 0.4 ms in `BcmFast10ms`, about 4 to 5 % CPU, static allocation only and approximately 2 KB stack (all illustrative); confirm on target. | Fits the BCM body task without dynamic memory or timing overrun. | QM / High | `SWC-BCM-WIPER`; `REQ-BODY-SYS-020` | WCET analysis / static analysis | `SCN-BODY-WIP-001` |
| NFR-WIP-003 | SYS.2 / SWE.1 | Power and sleep availability: never stop the LIN schedule or enter BCM sleep while the wiper is away from park; delay sleep or low-voltage shutdown until park confirmation or a park timeout expires (illustrative). | Eliminates the `PP-BODY-005` park-before-sleep race and mid-sweep stop. | ASIL B (assumption) | `REQ-BODY-WIP-003`; `PP-BODY-005`; `REQ-BODY-SYS-007` | Sleep/wake race HIL test | `SCN-BODY-WIP-001` |
| NFR-WIP-004 | SYS.2 / SWE.1 | Diagnosability: record freeze-frame data (requested mode, position/Hall count, park-switch state, motor and pump current, supply voltage, temperature, LIN frame age, rain intensity) for wiper faults and heal confirmed DTCs after 40 fault-free operation cycles (illustrative). | Supports service diagnosis of intermittent LIN and stall faults. | QM / High | `REQ-BODY-WIP-005`; `REQ-BODY-WIP-006`; `PP-BODY-005` | UDS `0x19` snapshot test | `SCN-BODY-WIP-003`, `SCN-BODY-WIP-004` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-WIP-001 | SYS.2 / SWE.2 | `IF-BCM-WIPER-001`: BCM as LIN master sends front wiper mode, speed, wipe count, dwell and park target plus rear wiper command to the LIN wiper motor slave, event plus 20 to 50 ms periodic (illustrative); command timeout defaults to OFF/park. | Provides a deterministic actuator command channel with a defined safe default. | ASIL B (assumption) | `REQ-BCM-WIPER-001`; `IF-BCM-WIPER-001`; `SCN-BODY-WIP-001` | LIN trace / HIL | `SCN-BODY-WIP-001` |
| IF-WIP-002 | SYS.2 / SWE.2 | `IF-BCM-WIPER-002`: wiper motor slave publishes motor current, Hall/angle, park switch, temperature and fault flags every 50 to 100 ms (illustrative); BCM supervision timeout 200 ms (illustrative) treated as a wiper fault. | Enables stall detection, park verification and plausibility checks in `SWC-BCM-WIPER`. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010`; `IF-BCM-WIPER-002` | LIN fault injection / HIL | `SCN-BODY-WIP-004` |
| IF-WIP-003 | SYS.2 / SWE.2 | `IF-BCM-WIPER-003`: rain/light sensor LIN slave publishes rain intensity and validity every 50 to 100 ms (illustrative), shared with `SWC-BCM-LIGHT`; verify checksum, counter and calibrated range per LIN 2.2A / ISO 17987, with 1 s supervision timeout (illustrative). | Detects corrupted, stale or missing sensor data before it affects wiping. | ASIL A (assumption) | `REQ-BODY-WIP-006`; `REQ-BCM-WIPER-006`; `IF-BCM-WIPER-003` | LIN fault injection / SIL | `SCN-BODY-WIP-003` |
| IF-WIP-004 | SYS.2 / SWE.2 | `IF-BCM-WIPER-004` vehicle speed over CAN FD (20 ms illustrative, E2E protection assumed), `IF-BCM-WIPER-005` hardwired stalk/MIST/washer switch (debounce 20 to 50 ms illustrative), `IF-BCM-WIPER-006` hardwired HSD/PWM washer pump outputs and pulsed fluid level input, `IF-BCM-WIPER-007` low-fluid warning over CAN FD. | Separates safety-relevant bus signals from local body I/O with explicit supervision. | QM / High | `REQ-BODY-WIP-009`; `IF-BCM-WIPER-004`; `IF-BCM-WIPER-005`; `IF-BCM-WIPER-006`; `IF-BCM-WIPER-007` | Integration test / HIL | `SCN-BODY-WIP-005` |
| IF-WIP-005 | SYS.2 / SWE.1 | UDS over CAN/DoIP per ISO 14229-1: `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation, `0x22` ReadDataByIdentifier, `0x2E` WriteDataByIdentifier, `0x2F` InputOutputControlByIdentifier, `0x31` RoutineControl, `0x27`/`0x29` SecurityAccess/Authentication, `0x3E` TesterPresent; illustrative DTCs `B2A13-96`, `B2A20-62`, `U1C01-87`, `U1C02-87`, `B2B10-11`, `B2B20-7B`. | Standardised service diagnosis and restricted actuator control. | QM / High | `REQ-BODY-WIP-010`; `REQ-BCM-WIPER-010`; `SCN-BODY-WIP-005` | UDS integration test | `SCN-BODY-WIP-005` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-WIP-001 | SYS.1 | Safety Goal: prevent prolonged loss of forward field of vision caused by wiper stall, unintended stop away from park or loss of automatic wiping in rain; ASIL B is an engineering assumption pending HARA. | Loss of visibility in rain or snow is the dominant wiper hazard. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027`; `PP-BODY-005` | HARA / safety analysis | `SCN-BODY-WIP-004` |
| SF-WIP-002 | SYS.2 | TSR: detect stall or blocked motion within the 1000 ms illustrative FTTI, cut or limit motor drive, attempt bounded reverse retry and command park; on LIN slave frame loss, execute a controlled local-Hall park run; never sleep or deactivate the LIN schedule while the wiper is away from park. | Converts the safety goal into system-level timing, safe state and fail-safe behaviour. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BODY-WIP-003`; `PP-BODY-005` | Fault injection / HIL | `SCN-BODY-WIP-004` |
| SF-WIP-003 | SWE.1 | SSR: supervise `IF-BCM-WIPER-002` with a 200 ms illustrative timeout, validate E2E counter/checksum and park-switch versus Hall/angle plausibility, and report Dem events on stall, park loss or LIN fault; safe output default is OFF with park request. | Software detects sensor/actuator faults before commanding drive. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | SIL / fault injection | `SCN-BODY-WIP-004` |
| SF-WIP-004 | SWE.3 | Module safety mechanism: bounded stall timer and retry counter, dual-inverted drive-enable storage, state-machine inhibition of automatic retries after a confirmed stall, and local-Hall park-on-LIN-timeout handshaking in the motor slave. | Prevents endless drive, unintended resume at unknown position and stuck command state. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `PP-BODY-005` | Unit test / fault injection | `SCN-BODY-WIP-004` |
| SF-WIP-005 | SWE.4 | Defensive code guard: static const calibrated thresholds, explicit initialisation, bounded loops, dual-inverted `0xA5U`/`0x5AU` enable words, E2E check before actuation and `Dem_SetEventStatus` on stall or supervision failure. | Implements ISO 26262 Part 6 and MISRA C:2025 / CERT C defensive patterns at code level. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | Static analysis / unit test | `SCN-BODY-WIP-004` |
| SF-WIP-006 | SYS.1 / SWE.1 | SOTIF and freedom from interference: rain-sensor optical blockage, sunlight, dirt or static droplets are performance limitations under ISO 21448 rather than malfunctions; keep manual LOW/HIGH available and isolate wiper tasks from non-safety body load control by timing and memory partitioning (assumption). | Prevents an unavailability of manual wiping when AUTO degrades and bounds interference. | ASIL B (assumption) | `REQ-BODY-WIP-002`; `REQ-BODY-WIP-006`; `REQ-BODY-SYS-020` | FFI analysis / HIL | `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-WIP-001 | HWE.1 | Smart LIN wiper motor slave integrates DC/BLDC motor, H-bridge driver, shunt current sense, Hall/angle park sensor, temperature sensing and LIN 2.x / ISO 17987 transceiver; the BCM is the LIN master. | Local sensing enables stall detection and park-on-LIN-timeout even when the bus is silent. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `PP-BODY-005`; `IF-BCM-WIPER-001`; `IF-BCM-WIPER-002` | Schematic inspection / bench test | `SCN-BODY-WIP-004` |
| HWE-WIP-002 | HWE.2 | BCM provides current-sensed HSD/PWM outputs for front, rear and headlamp washer pumps and a pulsed washer fluid level input; the 12 V supply shall tolerate ISO 16750-2 Code C 9 to 16 V (Standard) with under/over-voltage monitor masking illustrative below 9 V and above 16 V. | Detects pump open/short and avoids false DTCs during crank or overvoltage. | QM / High | `REQ-BODY-WIP-004`; `REQ-BODY-WIP-009`; `IF-BCM-WIPER-006` | Bench test / HIL | `SCN-BODY-WIP-005` |
| HWE-WIP-003 | HWE.3 | Hardware safety mechanisms: motor-driver overcurrent and thermal cutout sized for the 15 s regulatory stall withstand, park Hall edge spacing validation, LIN transceiver dominant timeout, connector sealing/strain relief and EMC filtering on the LIN harness; fuse and H-bridge current limits are (illustrative) pending supplier datasheet. | Prevents overheating and reduces LIN-loss triggers while preserving the slave park fail-safe. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `PP-BODY-005` | Thermal/EMC test / FMEA | `SCN-BODY-WIP-004` |
| HWE-WIP-004 | HWE.2 | Rain/light sensor LIN slave supply of 9 to 16 V and less than 50 mA (vendor claim, Hella brief information) with total-reflection optical sensing; range/plausibility debounce is performed in `SWC-BCM-WIPER`. | Documents the real sensor interface bounded by BCM supervision. | QM / Medium | `REQ-BODY-WIP-002`; `REQ-BODY-WIP-006`; `IF-BCM-WIPER-003` | Bench test / inspection | `SCN-BODY-WIP-003` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-WIP-001 | SYS.1 | The vehicle shall provide driver-selected LOW/HIGH/intermittent wiping, rain-sensor AUTO wiping, wash-wipe and park/winter park with a 200 ms illustrative command response and verified park confirmation. | Customer-visible function extracted from body stakeholder intent. | ASIL A (assumption) | `REQ-BODY-WIP-001`; `REQ-BODY-WIP-002`; `REQ-BODY-WIP-003`; `SCN-BODY-WIP-001` | Vehicle test / HIL | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002` |
| SYS1-WIP-002 | SYS.1 | The vehicle shall keep the windscreen clear of obstruction and tolerate 15 s stalled operation without fire, fuse blow or uncontrolled motion; ASIL B assumed for the forward-vision safety goal. | Links the regulatory stall withstand to the ISO 26262 safety goal. | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027`; `PP-BODY-005` | HARA / vehicle stall test | `SCN-BODY-WIP-004` |
| SYS2-WIP-001 | SYS.2 | Allocate stalk and rain-data interpretation, dwell map, wash-wipe coordination, LIN master command scheduling and feedback supervision to `ECU-BODY-BCM` / `SWC-BCM-WIPER`; allocate motor drive, current/Hall stall detection and local park-on-LIN-timeout fail-safe to the LIN wiper motor slave. | Fixes the ECU and SWC boundary forASPICE SYS.3 allocation and supplier responsibilities. | ASIL B (assumption) | `REQ-BCM-WIPER-001`..`REQ-BCM-WIPER-006`; `SWC-BCM-WIPER`; `REQ-BODY-SYS-020` | Architecture inspection / HIL | `SCN-BODY-WIP-001`..`SCN-BODY-WIP-005` |
| SYS2-WIP-002 | SYS.2 | Allocate rain/light sensor communication to LIN, washer pumps and level switch to BCM hardwired outputs/inputs, vehicle speed to CAN FD with E2E protection (assumption), and park-before-sleep gating to `SWC-BCM-PWR` and LIN schedule management. | Defines network, hardware and power-mode allocation including the park-before-sleep gate. | ASIL B (assumption) | `REQ-BODY-WIP-003`; `REQ-BODY-WIP-007`; `PP-BODY-005`; `IF-BCM-WIPER-004` | HIL / sleep-wake race test | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-003` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-WIP-001 | SWE.1 | `SWC-BCM-WIPER` shall implement `REQ-BCM-WIPER-001`..`REQ-BCM-WIPER-010`, including stalk debounce, rain dwell/fallback, park confirmation, washer interlocks, service position and secured diagnostic override. | Single software requirement set for the wiper SWC. | ASIL A (assumption) | `REQ-BCM-WIPER-001`; `REQ-BCM-WIPER-002`; `REQ-BCM-WIPER-006`; `REQ-BCM-WIPER-007` | SIL / inspection | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002` |
| SWE1-WIP-002 | SWE.1 | SSR: supervise motor feedback and rain frames with timeouts of 200 ms and 1 s (illustrative), check E2E counter/checksum and park plausibility, and default `P-WiperCmd` to OFF/park on timeout, fault or LOW_VOLTAGE. | Defines software-level safe-state reaction before module design. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010`; `SWC-BCM-WIPER` | SIL / fault injection | `SCN-BODY-WIP-003`, `SCN-BODY-WIP-004` |
| SWE2-WIP-001 | SWE.2 | AUTOSAR Classic allocation: application SWCs `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG` over RTE/VFB; BSW `Com`, `LinIf`, `LinTp`, `Dem`, `Dcm`, `EcuM`, `IoHwAb`; scheduling in `BcmFast10ms`, `BcmBody20ms`, `BcmSlow100ms`. | Matches the existing BCM architecture and non-reentrant runnable constraints. | ASIL B (assumption) | `SWC-BCM-WIPER`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-020` | Integration test / inspection | `SCN-BODY-WIP-001`..`SCN-BODY-WIP-005` |
| SWE3-WIP-001 | SWE.3 | `Wip_MainFunction` (20 ms period) shall run the wiper state machine, static dwell/stall/run timers and park-debounce logic; `Wip_FastSupervision` (10 ms) shall update current-based stall detection and output guards; runnables are non-reentrant. | Maps software architecture to concrete module interfaces and timing. | ASIL B (assumption) | `REQ-BCM-WIPER-001`; `REQ-BCM-WIPER-003`; `REQ-BCM-WIPER-005`; `SWC-BCM-WIPER` | Unit test / coverage | `SCN-BODY-WIP-004` |
| SWE3-WIP-002 | SWE.3 | Module contract shall define ports (`Rte_Read_P-RainData`, `Rte_Read_P-WiperFeedback`, `Rte_Write_P-WiperCmd`, `Dem_SetEventStatus`), static internal data structures and return codes `WIP_E_OK`, `WIP_E_TIMEOUT`, `WIP_E_STALL`, `WIP_E_PARK_LOST`, `WIP_E_E2E`. | Gives a testable SWE.3 module boundary and deterministic error handling. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | Unit test / interface inspection | `SCN-BODY-WIP-004`, `SCN-BODY-WIP-005` |
| SWE4-WIP-001 | SWE.4 | Safety-related wiper code shall use static allocation only, bounded loops, explicit initialisation, dual-inverted drive-enable storage, E2E verification before actuation and Dem reporting on stall or supervision loss, in line with MISRA C:2025 and CERT C. | Prevents dynamic memory faults, unintended actuation and silent suppression of faults. | ASIL B (assumption) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | Static analysis / unit test | `SCN-BODY-WIP-004` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-WIP-001 | SYS.2 / SWE.1 | LIN provides no native authentication or confidentiality; `SWC-BCM-WIPER` shall validate rain and feedback frame ranges, counters and checksums and rate-limit mode changes so physical LIN injection cannot cause unsafe wiping or silent sensor spoofing (ISO/SAE 21434, UN R155). | Mitigates bus-level spoofing of rain data or wiper commands. | Security / High | `REQ-BODY-WIP-010`; `REQ-BCM-WIPER-006`; `REQ-BCM-WIPER-010` | Penetration test / SIL | `SCN-BODY-WIP-003`, `SCN-BODY-WIP-005` |
| SEC-WIP-002 | SWE.2 / SWE.3 | UDS `0x2F` and `0x31` actuator routines shall be routed by `SWC-BCM-DIAG` only after successful SecurityAccess `0x27` or Authentication `0x29`, at standstill below 5 km/h (illustrative) and valid supply, with a 30 s actuation cap (illustrative) and non-volatile event logging. | Prevents unauthorised or unsafe motor/pump actuation in the service bay or field. | Security / High | `REQ-BODY-WIP-010`; `REQ-BCM-WIPER-010`; `REQ-BODY-SYS-014` | Security test / UDS test | `SCN-BODY-WIP-005` |
| SEC-WIP-003 | SYS.2 / SWE.1 | Calibration of dwell maps, stall thresholds and LIN schedule parameters via `0x2E` or authenticated OTA shall be integrity-checked and versioned per ISO 24089 and `REQ-BODY-SYS-029`; an invalid NVM checksum defaults to wipers OFF, manual modes functional and AUTO disabled. | Protects safety calibration against tampering or corrupted updates (UN R156). | Security / High | `REQ-BODY-WIP-010`; `REQ-BODY-SYS-029`; `REQ-BCM-WIPER-010` | Fuzz / OTA negative test | `SCN-BODY-WIP-005` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIP-002 | Functional and algorithmic chain record for wiper and washer control | `REQ-BODY-WIP-001`..`010`; `REQ-BCM-WIPER-001`..`010` | Chain trace review |
| SYS.1 | SYS1-WIP-001 | Driver-selected modes, rain-sensor AUTO, wash-wipe and verified park within the regulatory sweep envelope | `REQ-BODY-WIP-001`; `REQ-BODY-WIP-002`; `REQ-BODY-WIP-003` | Vehicle test / homologation |
| SYS.2 | SYS2-WIP-001 | BCM owns stalk/RLS interpretation, dwell map, LIN master command and feedback supervision; LIN motor slave owns drive, stall detection and local park fail-safe | `REQ-BCM-WIPER-001`..`REQ-BCM-WIPER-006`; `SWC-BCM-WIPER` | HIL / architecture inspection |
| SWE.1 | SWE1-WIP-001 | `SWC-BCM-WIPER` implements debounce, rain dwell/fallback, park confirmation, washer interlocks and secured diagnostics | `REQ-BCM-WIPER-001`; `REQ-BCM-WIPER-002`; `REQ-BCM-WIPER-006`; `REQ-BCM-WIPER-010` | SIL / inspection |
| SWE.3 | SWE3-WIP-001 | 20 ms `Wip_MainFunction` executes state machine and static timers; 10 ms `Wip_FastSupervision` checks stall timeout and guards | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-003`; `SWC-BCM-WIPER` | Unit test / fault injection |
| SWE.4 | SWE4-WIP-001 | Static const thresholds, bounded stall-timer increment, dual-inverted enable and Dem report on stall timeout | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | Static analysis / unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-WIP-003 | ISO 26262 safety chain record for forward-vision and stall protection | `REQ-BODY-WIP-005`; `REQ-BCM-WIPER-005`; `PP-BODY-005` | Safety analysis review |
| SYS.1 | SF-WIP-001 | Safety Goal: prevent prolonged loss of forward vision from stall, unexpected stop away from park or rain-AUTO loss | ASIL B (assumption) | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027`; `PP-BODY-005` | HARA / safety analysis |
| SYS.2 | SF-WIP-002 | TSR: stall cut and bounded reverse retry, slave park-on-LIN-timeout, no LIN sleep while away from park | ASIL B (assumption) / FTTI 1000 ms (illustrative) | `REQ-BCM-WIPER-005`; `PP-BODY-005` | Fault injection / HIL |
| SWE.1 | SF-WIP-003 | SSR: 200 ms illustrative feedback timeout, E2E check and park-switch versus Hall plausibility, OFF/park safe default | ASIL B (assumption) / 200 ms (illustrative) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | SIL / fault injection |
| SWE.3 | SF-WIP-004 | Module safety mechanism: stall timer, retry cap, dual-inverted drive enable, automatic-retry inhibit and park-run handshake | ASIL B (assumption) / 1000 ms (illustrative) | `REQ-BCM-WIPER-005`; `PP-BODY-005` | Unit test / fault injection |
| SWE.4 | SF-WIP-005 | Defensive code guard: static const limits, bounded loop, E2E gate before actuation, `Dem_SetEventStatus` on stall | ASIL B (assumption) / 1000 ms (illustrative) | `REQ-BCM-WIPER-005`; `REQ-BCM-WIPER-010` | Static analysis / unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIP-004 | Non-functional and interface chain record for timing, LIN and diagnostics | `IF-BCM-WIPER-001`..`007`; `SWC-BCM-WIPER` | Interface review |
| SYS.1 | NFR-WIP-001 | 200 ms illustrative stalk-to-command response, 1000 ms illustrative stall FTTI, 15 s regulatory stall withstand | `REQ-BODY-WIP-001`; `REQ-BODY-WIP-005`; Regulation (EU) 2021/535 | Timing test / homologation |
| SYS.2 | IF-WIP-001 | `IF-BCM-WIPER-001` LIN command and `IF-BCM-WIPER-002` feedback frames, 200 ms illustrative feedback supervision, park-before-sleep gate | `IF-BCM-WIPER-001`; `IF-BCM-WIPER-002`; `PP-BODY-005` | LIN trace / HIL |
| SWE.1 | NFR-WIP-003 | Delay sleep and low-voltage LIN shutdown until park confirmation or park timeout; diagnose freeze-frame data | `REQ-BODY-WIP-003`; `PP-BODY-005` | Sleep/wake race test |
| SWE.3 | NFR-WIP-002 | WCET 0.7 ms in 20 ms task and 0.4 ms in 10 ms task, static 2 KB stack, no dynamic memory (all illustrative) | `SWC-BCM-WIPER`; `REQ-BODY-SYS-020` | WCET / static analysis |
| SWE.4 | IF-WIP-005 | UDS `0x19`/`0x14`/`0x22`/`0x2E`/`0x2F`/`0x31` with `0x27`/`0x29` gating; Dem event status on confirmed faults | `REQ-BODY-WIP-010`; `REQ-BCM-WIPER-010`; ISO 14229-1 | UDS integration test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIP-005 | Hardware and domain chain record for sensors, actuators and power | `REQ-BODY-WIP-003`; `REQ-BODY-WIP-004`; `REQ-BODY-WIP-005` | Hardware review |
| DOM | DOM-WIP-004 | Vision-area sweep performance and 15 s stall withstand are regulatory domain constraints; safety case assumes ASIL B | `REQ-BODY-WIP-001`; `REQ-BODY-WIP-005`; Regulation (EU) 2021/535 | Homologation / HARA |
| SYS.1 | SYS1-WIP-002 | Vehicle safety goal to prevent prolonged forward-vision loss with defined safe state | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027` | Safety analysis |
| SYS.2 | SYS2-WIP-002 | LIN wiper motor slave and RLS behind BCM master; hardwired pumps; CAN FD vehicle speed; park-before-sleep gate | `PP-BODY-005`; `IF-BCM-WIPER-004`; `SWC-BCM-WIPER` | Architecture / HIL |
| HWE.1 | HWE-WIP-001 | Smart LIN wiper motor slave with H-bridge, shunt current sense, Hall/angle park sensor and LIN transceiver | `REQ-BODY-WIP-005`; `PP-BODY-005` | Schematic / bench test |
| HWE.2 | HWE-WIP-002 | BCM HSD/PWM pump drivers, pulsed fluid level input and 9 to 16 V Code C supply tolerance | `REQ-BODY-WIP-004`; `REQ-BODY-WIP-009`; ISO 16750-2 | Bench / HIL test |
| HWE.3 | HWE-WIP-003 | Overcurrent/thermal cutout, Hall edge validation, LIN dominant timeout, connector/EMC hardening and fuse sizing (illustrative) | `REQ-BODY-WIP-005`; `PP-BODY-005` | FMEA / EMC / thermal test |

## Vehicle-to-Stack Context Diagram

Cites `DOM-WIP-001`..`DOM-WIP-004`, `SYS1-WIP-001`, `SYS2-WIP-001`, `SWE2-WIP-001`, `SWE3-WIP-001`, `SWE4-WIP-001` and canonical anchors `REQ-BODY-WIP-001`..`REQ-BODY-WIP-010`, `REQ-BCM-WIPER-001`..`REQ-BCM-WIPER-010`.

```mermaid
flowchart TD
    VEH["Vehicle and driver: vision law, stalk, rain, snow load"] --> DOM["DOM: EU 2021/535, UN R45, ISO 26262 assumption"]
    DOM --> SYS1["SYS.1: visibility goal and manual / AUTO wipe intent"]
    SYS1 --> SYS2["SYS.2: BCM allocation, LIN master, TSR and FTTI"]
    SYS2 --> HWE["HWE: rain sensor, LIN wiper motor, Hall, HSD pumps"]
    SYS2 --> SWE1["SWE.1: SWC-BCM-WIPER requirements and SSR"]
    SWE1 --> SWE2["SWE.2: AUTOSAR RTE / VFB, SWCs, BSW, tasks"]
    SWE2 --> SWE3["SWE.3: Wip_MainFunction, state machine, timers"]
    SWE3 --> SWE4["SWE.4: MISRA C 2025 stall timeout and Dem guard"]
    SWE4 --> ACT["Safe state: OFF / park cut, park-on-LIN-timeout"]
```

## System Architecture Diagram

Cites `SYS2-WIP-001`, `SYS2-WIP-002`, `HWE-WIP-001`..`HWE-WIP-003`, `IF-WIP-001`..`IF-WIP-004` and `SF-WIP-002`, with rain sensor, wiper motor, LIN, BCM, washer pump and the safe-state path from `PP-BODY-005`.

```mermaid
flowchart LR
    STALK["Wiper stalk and washer switches"] -->|"hardwired debounce"| BCM["ECU-BODY-BCM LIN master"]
    RLS["Rain and light sensor LIN slave"] -->|"IF-BCM-WIPER-003 rain data"| BCM
    ESP["ESP / VCU vehicle speed"] -->|"CAN FD with E2E"| BCM
    BCM -->|"IF-BCM-WIPER-001 command"| MOTOR["Smart wiper motor LIN slave"]
    MOTOR -->|"IF-BCM-WIPER-002 current Hall park temp"| BCM
    MOTOR --> HBR["H-bridge and DC / BLDC motor"]
    HBR --> HALL["Hall park and angle sensor"]
    HBR --> SHUNT["Shunt current and thermal sense"]
    BCM -->|"IF-BCM-WIPER-006 HSD / PWM"| PUMP["Front rear and headlamp washer pumps"]
    LEVEL["Washer fluid level switch"] -->|"pulsed input"| BCM
    BCM -->|"CAN FD warning"| CLUSTER["Instrument cluster"]
    BCM --> SAFE["Safe state: OFF and park request"]
    MOTOR --> SAFE2["Slave fail-safe: local Hall park run"]
    BCM -->|"park confirmed before sleep"| PWR["SWC-BCM-PWR sleep gate"]
```

## Functional and Algorithmic Flow Diagram

Cites `ALG-WIP-001`..`ALG-WIP-008`, `SF-WIP-003` and `SF-WIP-004`, covering rain-AUTO, park position and stall detection from `REQ-BODY-WIP-002`, `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`.

```mermaid
flowchart TD
    START["Debounced stalk and washer inputs"] --> MODE{"Stalk mode"}
    MODE -->|"AUTO or INT"| RAIN{"Rain data valid and fresh"}
    RAIN -->|"yes"| DWELL["Compute dwell from rain and speed map"]
    RAIN -->|"no within 1 s illustrative"| FALL["Fixed-interval fallback and Dem RLS timeout"]
    DWELL --> CMD["Send LIN mode and dwell command"]
    FALL --> CMD
    MODE -->|"LOW or HIGH"| CMD
    MODE -->|"OFF or wash-wipe end"| PARKREQ["Request normal or winter park target"]
    MODE -->|"service sequence"| SVC["Enter service position at standstill"]
    CMD --> STALL{"Current high or Hall speed low for stall timeout"}
    STALL -->|"yes"| CUT["Cut drive, report stall, bounded reverse retry"]
    CUT --> RETRY{"Retry within cap"}
    RETRY -->|"yes"| CMD
    RETRY -->|"no"| SAFE["Safe state: OFF, park if possible, Dem stall DTC"]
    STALL -->|"no"| FBACK{"Park confirmation or LIN feedback valid"}
    PARKREQ --> FBACK
    FBACK -->|"valid"| PARKED["Parked: de-energise motor, allow sleep"]
    FBACK -->|"timeout or LIN loss"| SLP["Inhibit sleep, command park, Dem fault"]
    SLP --> SAFE
```

## Interaction Sequence Diagram

Cites `SF-WIP-002`, `SF-WIP-003`, `IF-WIP-002`, `NFR-WIP-003` and `PP-BODY-005`; demonstrates LIN stall fault injection, slave park-on-timeout, Dem reporting and recovery per `SCN-BODY-WIP-004` and `REQ-BCM-WIPER-005`.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant BCM as SWC-BCM-WIPER
    participant RTE as AUTOSAR RTE
    participant LIN as LinIf / LIN bus
    participant MOT as Wiper motor LIN slave
    participant DEM as Dem / Dcm
    participant TST as Diagnostic tester
    DRV->>BCM: Stalk LOW selected and debounced
    BCM->>RTE: Rte_Write P-WiperCmd LOW
    RTE->>LIN: Schedule IF-BCM-WIPER-001 header
    LIN->>MOT: Wipe command frame
    MOT-->>LIN: Feedback current Hall park status
    LIN-->>BCM: IF-BCM-WIPER-002 valid response
    Note over LIN,MOT: Fault injection - snow load stall then suppress slave responses
    MOT->>MOT: Stall timeout 1000 ms illustrative exceeded
    MOT-->>LIN: No response for 3 to 5 frames illustrative
    LIN-->>BCM: Feedback timeout 200 ms illustrative
    BCM->>RTE: Rte_Read P-WiperFeedback timeout
    BCM->>RTE: Rte_Write P-WiperCmd OFF and park
    BCM->>DEM: Dem_SetEventStatus wiper stall and LIN timeout FAILED
    MOT->>MOT: Local Hall controlled park run on LIN timeout
    MOT-->>LIN: Park confirmed status on bus restore
    LIN-->>BCM: Park confirmed feedback
    BCM->>RTE: Report Off and park confirmed
    BCM->>DEM: Dem_SetEventStatus fault PASSED after clean sweep
    TST->>BCM: UDS 0x19 ReadDTCInformation snapshot
    BCM-->>TST: Freeze-frame current Hall supply LIN frame age
    DRV->>BCM: New manual wipe request after blockage removed
    BCM->>LIN: Command LOW and normal wiping resumes
```

## SWC and Software Architecture Diagram

Cites `SWE2-WIP-001`, `SWE3-WIP-001`, `SWE3-WIP-002`, `IF-WIP-001`..`IF-WIP-005` and `SEC-WIP-002`, showing AUTOSAR Classic layers, RTE/VFB, SWCs, runnables and interfaces.

```mermaid
flowchart TD
    APP["Application layer"]
    WIP["SWC-BCM-WIPER: Wip_MainFunction 20 ms and Wip_FastSupervision 10 ms"]
    PWR["SWC-BCM-PWR: power mode and park-before-sleep gate"]
    LGT["SWC-BCM-LIGHT: headlamp-on and shared RLS data"]
    DIA["SWC-BCM-DIAG: UDS 0x27 / 0x29 gate and 0x2F / 0x31 routing"]
    RTE["AUTOSAR RTE / VFB: P-WiperCmd P-WiperFeedback P-RainData P-DemEvent"]
    COM["BSW Com / LinIf / LinTp: IF-BCM-WIPER-001..003"]
    DEM["BSW Dem / Dcm: DTC, freeze-frame and UDS"]
    ECUM["BSW EcuM / SwM: sleep and wake gate"]
    IO["BSW IoHwAb: stalk, fluid level and washer HSD PWM"]
    MCAL["MCAL: LIN, CAN FD, ADC, PWM, DIO, PORT"]
    APP --> WIP
    APP --> PWR
    APP --> LGT
    APP --> DIA
    WIP <-->|"RTE ports and VFB"| RTE
    PWR <--> RTE
    LGT <--> RTE
    DIA <--> RTE
    RTE <--> COM
    RTE <--> DEM
    RTE <--> ECUM
    RTE <--> IO
    COM --> MCAL
    DEM --> COM
    IO --> MCAL
```

## State Flow and State Machine

Cites `ALG-WIP-003`, `ALG-WIP-005`, `ALG-WIP-008`, `SF-WIP-002`, `SF-WIP-004` and `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-008`, covering operational, degraded and safe states for `SWC-BCM-WIPER`.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Off: valid coding and park feedback
    Init --> SafeStop: invalid coding or NVM checksum error
    Off --> Intermittent: AUTO or INT with valid rain
    Off --> Low: debounced stalk LOW
    Off --> High: debounced stalk HIGH
    Off --> WasherCycle: washer switch active
    Off --> Service: ignition off MIST sequence at standstill
    Off --> WinterPark: winter park request
    Intermittent --> Low: heavy rain threshold
    Intermittent --> High: intense rain threshold
    Low --> High: stalk HIGH
    High --> Low: stalk LOW
    Low --> Off: stalk OFF request park
    High --> Off: stalk OFF request park
    Intermittent --> Off: stalk OFF request park
    WasherCycle --> Off: pump off and park confirmed
    Service --> Off: ignition on or service timeout
    WinterPark --> Off: winter park disabled
    Off --> RlsFallback: rain LIN timeout 1 s illustrative
    RlsFallback --> Intermittent: valid rain frames return
    Low --> StallFault: stall timeout and reverse retries exhausted
    High --> StallFault: stall timeout and reverse retries exhausted
    Intermittent --> StallFault: stall timeout and reverse retries exhausted
    Low --> LinPark: feedback timeout 200 ms illustrative
    High --> LinPark: feedback timeout 200 ms illustrative
    StallFault --> SafeStop: cut drive and Dem stall event
    LinPark --> SafeStop: park run bounded and Dem LIN event
    SafeStop --> Off: fault cleared and new manual request
    SafeStop --> [*]: ignition cycle
```

## Module Design and Code-Level Design

**SWE.3 module contract** (cites `SWE3-WIP-001`, `SWE3-WIP-002`, `SF-WIP-004`, `ALG-WIP-005`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-010`):

- **Runnable / task:** `Wip_MainFunction` in `BcmBody20ms` (20 ms period, WCET 0.7 ms illustrative); `Wip_FastSupervision` in `BcmFast10ms` (10 ms period, WCET 0.4 ms illustrative); both non-reentrant, static allocation only, stack budget 2 KB illustrative.
- **Required ports:** `Rte_Read_P-WiperStalk` (`WiperSwitchType`), `Rte_Read_P-RainData` (`RlsRainType`, E2E counter/checksum and validity), `Rte_Read_P-WiperFeedback` (`WiperFeedbackType`, motor current, Hall/angle, park switch, temperature, fault flags, E2E), `Rte_Read_P-VehicleSpeed` (`uint16` km/h with E2E), `Rte_Read_P-PowerMode`, `Rte_Read_P-HeadlampOn`, `Rte_Read_P-FluidLevel`, `Rte_Read_P-DiagControl`.
- **Provided ports:** `Rte_Write_P-WiperCmd` (`WiperCmdType`: front mode, speed, wipe count, dwell, park target, rear wiper), `Rte_Write_P-WasherDrive`, `Rte_Write_P-WasherWarning`, `Rte_Write_P-WiperStatus`, `Rte_Write_P-RainIntensity`, `Dem_SetEventStatus` via `P-DemEvent`.
- **Internal data structures:** static `Wip_StateType e_State`; static `uint16 u16_StallTimerMs`; static `uint8 u8_RetryCnt`; static `uint16 u16_FeedbackAgeMs`; static `uint16 u16_RainAgeMs`; static `uint16 u16_DwellMs`; static `uint16 u16_DriveEnable` and `uint16 u16_DriveEnableInv` (dual-inverted safety storage); static `const Wip_StallCfgType st_StallCfg` in ROM with calibrated current, Hall-speed and timeout values (illustrative).
- **Error handling and return codes:** `WIP_E_OK`, `WIP_E_TIMEOUT`, `WIP_E_STALL`, `WIP_E_PARK_LOST`, `WIP_E_E2E`; any invalid input, E2E failure or timeout forces `P-WiperCmd` to OFF with park request, disables drive-enable words and reports the corresponding Dem event.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative values, ASIL B assumption):**

```c
/* Static allocation only, no dynamic memory, bounded loops, explicit init.
   Dual-inverted drive enable and Dem reporting implement SF-WIP-005. */
#include "Wip_Types.h"
#include "Dem.h"

#define WIP_ENABLE_ACTIVE       (0xA5U)
#define WIP_ENABLE_INACTIVE     (0x5AU)
#define WIP_STALL_TIMEOUT_MS    (1000U)   /* illustrative FTTI */
#define WIP_MAX_RETRY_CNT       (3U)      /* illustrative */
#define WIP_TASK_PERIOD_MS      (20U)

typedef struct
{
    uint16 u16_StallCurrentLimit;
    uint16 u16_MinHallSpeed;
    uint16 u16_StallTimeoutMs;
} Wip_StallCfgType;

static const Wip_StallCfgType st_StallCfg =
{
    WIP_STALL_CURRENT_LIMIT_MA,  /* illustrative calibration */
    WIP_MIN_HALL_SPEED_RPM,      /* illustrative calibration */
    WIP_STALL_TIMEOUT_MS
};

static uint16 u16_StallTimerMs = 0U;
static uint8  u8_RetryCnt = 0U;
static uint16 u16_DriveEnable = WIP_ENABLE_INACTIVE;
static uint16 u16_DriveEnableInv = WIP_ENABLE_ACTIVE;

static boolean Wip_IsDriveAllowed(const Wip_FeedbackType * const pst_Fb,
                                  const uint16 u16_AgeMs,
                                  const boolean b_E2EOk)
{
    boolean b_Allow = FALSE;
    uint8 u8_Idx;
    uint8 u8_StallVotes = 0U;

    if ((pst_Fb != NULL_PTR) && (b_E2EOk == TRUE) &&
        (u16_AgeMs <= WIP_FEEDBACK_TIMEOUT_MS))
    {
        for (u8_Idx = 0U; u8_Idx < WIP_SAMPLE_CNT; u8_Idx++)
        {
            if ((pst_Fb->u16_MotorCurrentMa > st_StallCfg.u16_StallCurrentLimit) ||
                (pst_Fb->u16_HallSpeedRpm < st_StallCfg.u16_MinHallSpeed))
            {
                u8_StallVotes++;
            }
        }
        if (u8_StallVotes < WIP_SAMPLE_CNT)
        {
            u16_StallTimerMs = 0U;
            b_Allow = TRUE;
        }
        else if (u16_StallTimerMs <= (WIP_STALL_TIMEOUT_MS - WIP_TASK_PERIOD_MS))
        {
            u16_StallTimerMs += WIP_TASK_PERIOD_MS;
            b_Allow = TRUE;
        }
        else
        {
            u16_StallTimerMs = 0U;
        }
    }
    else
    {
        u16_StallTimerMs = 0U;
    }
    return b_Allow;
}

void Wip_FastSupervision(const Wip_FeedbackType * const pst_Fb,
                         const uint16 u16_AgeMs,
                         const boolean b_E2EOk,
                         Wip_CmdType * const pst_Cmd)
{
    if (pst_Cmd == NULL_PTR)
    {
        (void)Dem_SetEventStatus(WIP_EVENT_STALL, DEM_EVENT_STATUS_FAILED);
    }
    else if (Wip_IsDriveAllowed(pst_Fb, u16_AgeMs, b_E2EOk) == FALSE)
    {
        u16_DriveEnable = WIP_ENABLE_INACTIVE;
        u16_DriveEnableInv = WIP_ENABLE_ACTIVE;
        pst_Cmd->e_Mode = WIP_MODE_OFF;
        pst_Cmd->b_ParkRequest = TRUE;
        if (u8_RetryCnt < WIP_MAX_RETRY_CNT)
        {
            u8_RetryCnt++;
            pst_Cmd->b_ReverseRetry = TRUE;
        }
        else
        {
            pst_Cmd->b_ReverseRetry = FALSE;
            (void)Dem_SetEventStatus(WIP_EVENT_STALL, DEM_EVENT_STATUS_FAILED);
        }
    }
    else
    {
        u16_DriveEnable = WIP_ENABLE_ACTIVE;
        u16_DriveEnableInv = WIP_ENABLE_INACTIVE;
        u8_RetryCnt = 0U;
        pst_Cmd->b_ReverseRetry = FALSE;
    }
}

boolean Wip_IsSafeToActuate(void)
{
    return ((u16_DriveEnable == WIP_ENABLE_ACTIVE) &&
            (u16_DriveEnableInv == WIP_ENABLE_INACTIVE));
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Two front sweep frequencies 10 to 55 and at least 45 cycles/min separated by at least 15 cycles/min, vision area A >= 98 % and B >= 80 %, 15 s stall withstand, -18 degC to +80 degC dry wipe; washer >= 60 % area A and >= 1.0 litre | [Commission Implementing Regulation (EU) 2021/535, Annex IV, consolidated 2025](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng), accessed 2026-12-25 | Standard / Verified (via body function page) |
| Headlamp cleaner operates only with headlamps on and reaches >= 70 % cleaning efficiency | [UNECE Regulation No. 45 Rev. 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf), accessed 2026-12-25 | Standard / Verified (via body function page) |
| LIN master header and slave response, go-to-sleep and wake-up; application fail-safe is node-specific | [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), accessed 2026-12-25; [ISO 17987 / LIN Consortium standards](https://lin-cia.org/standards), accessed 2026-12-25 | Standard / Verified |
| 12 V Code C supply range 9 to 16 V | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25; [Intepro Systems supply-voltage codes](https://inteprosystems.com/insights/iso-16750-2-supply-voltage-codes/), accessed 2026-12-25 | Standard / Verified |
| Hall-effect park sensing, current-based snow-load stall detection, stall cut, reverse retry, park-on-LIN-timeout and park-before-sleep field pattern | [PP-BODY-005 wiper LIN stall or unexpected stop](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md); [Texas Instruments SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089), accessed 2026-12-25; [Melexis MLX81150 LIN motor controller datasheet](https://media.melexis.com/-/media/files/documents/datasheets/mlx81150-datasheet-melexis.pdf), accessed 2026-12-25 | Verified repository pattern / Vendor claim (thresholds illustrative) |
| Production rain/light sensor LIN 2.1, 9 to 16 V, < 50 mA; NCV76124 sensor interface claims ASIL-B diagnostics and ASIL-A rain channels | [Hella rain/light sensor brief information](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), accessed 2026-12-25; [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), accessed 2026-12-25 | Vendor claim (component-level only, not a system ASIL allocation) |
| UDS diagnostic services, AUTOSAR Classic BSW layering, ISO 26262 safety chain, SOTIF and cybersecurity | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25 | Standard |
| Stall timeout 1000 ms, LIN feedback timeout 200 ms, RLS timeout 1 s, stall current and Hall thresholds, ASIL B/A, FTTI, DTC codes, retry counts, 5 s park timeout, 30 s diagnostic cap, WCET and stack budget | Canonical [wiper and washer function page](../03-functions/wiper-and-washer.md) and [SWC-BCM-WIPER](../../../../ecus/bcm/swcs/SWC-BCM-WIPER.md), 2026-12-25; [PP-BODY-005](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md) | (illustrative) / (assumption); confirm against OEM HARA, LDF and supplier specification |

## References

1. [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and SPEC Kit V-Model Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26 (repository standard / playbook).
2. [Wiper and Washer System function page](../03-functions/wiper-and-washer.md) - accessed 2026-12-25 (canonical `REQ-BODY-WIP-001`..`010`, `SCN-BODY-WIP-001`..`005`, diagnostics and interfaces).
3. [SWC-BCM-WIPER](../../../../ecus/bcm/swcs/SWC-BCM-WIPER.md) - accessed 2026-12-25 (canonical `REQ-BCM-WIPER-001`..`010`, `IF-BCM-WIPER-001`..`007`, port and task design).
4. [Problem Pattern PP-BODY-005 - Wiper LIN stall or unexpected stop](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md) - accessed 2026-12-25 (field failure and verification pattern).
5. [Reality-check sources](../../../../docs/reality-check/SOURCES.md) and [Reality-check report](../../../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-25/26.
6. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
7. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard).
8. [ISO 21448:2022](https://www.iso.org/standard/77490.html) and [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
9. [ISO 14229-1:2020 UDS](https://www.iso.org/standard/72439.html), [ISO 11898-1:2024 CAN](https://www.iso.org/standard/86384.html), [ISO 17987 / LIN Consortium standards](https://lin-cia.org/standards), [ISO 24089 OTA](https://www.iso.org/standard/77622.html) - accessed 2026-12-25/26 (Standard).
10. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [TI SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) - accessed 2026-12-25 (Standard / Vendor claim).
11. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR CP SWS Diagnostic Event Manager R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard).
12. [Commission Implementing Regulation (EU) 2021/535, Annex IV](https://eur-lex.europa.eu/eli/reg_impl/2021/535/2025-01-01/eng) and [UNECE Regulation No. 45 Rev. 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R045rev2_e.pdf) - accessed 2026-12-25 (Standard).
13. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and [Intepro Systems - ISO 16750-2 supply-voltage codes](https://inteprosystems.com/insights/iso-16750-2-supply-voltage-codes/) - accessed 2026-12-25 (Standard / Vendor claim).
14. [Hella rain/light sensor brief information](https://www.hella.com/resources-soe/assets/documents_global/861_BI_Rain_Light_Sensor_HELLA_EN.pdf), [onsemi NCV76124 datasheet](https://www.onsemi.com/download/public-data-sheet/pdf/ncv76124-pd-d.pdf), [Melexis MLX81150 datasheet](https://media.melexis.com/-/media/files/documents/datasheets/mlx81150-datasheet-melexis.pdf), [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) - accessed 2026-12-25 (Vendor claims).
15. [MISRA C:2025](https://www.misra.org.uk/) and [CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard / consensus practice).
