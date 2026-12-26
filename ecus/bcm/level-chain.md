# Level Chain - Body Control Module (ECU-BODY-BCM)

**Status:** Draft (illustrative thresholds, ASIL allocations, FTTI, DTC event names, pin counts and current limits are labelled; confirm against OEM HARA, body bus matrix and diagnostic specification)
**Owner:** Body ECU architecture / ECU-BODY-BCM
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4
**Canonical anchors:** `REQ-BODY-SYS-001`, `REQ-BODY-EXT-011`, `REQ-BODY-DOOR-014`, `REQ-BODY-WIP-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-001`, `REQ-BCM-WIPER-001`, `REQ-BCM-PWR-001`, `REQ-BCM-DIAG-001`, `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5 / SWE.1-SWE.6 / HWE.1-HWE.4, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987, ISO 24089)
**Companion pages:** [README](README.md), [architecture](architecture.md), [working-concept](working-concept.md), [requirements-trace](requirements-trace.md), [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md), [SWC-BCM-DOOR](swcs/SWC-BCM-DOOR.md), [SWC-BCM-WIPER](swcs/SWC-BCM-WIPER.md), [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md), [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md)

## 1. Feature scope and assumptions

`ECU-BODY-BCM` is the body feature hub for lighting coordination (`SWC-BCM-LIGHT`), central locking and access (`SWC-BCM-DOOR`), wiper and washer coordination (`SWC-BCM-WIPER`), body power mode and sleep/wake (`SWC-BCM-PWR`), and UDS diagnostic services (`SWC-BCM-DIAG`). It commands physical actuators owned by `ECU-BODY-LIGHT`, `ECU-BODY-DDM`, `ECU-BODY-SEAT` and the wiper motor control ECU over CAN FD (ISO 11898) and LIN (ISO 17987), while keeping hardwired pump, telltale and wake paths. Operational states are OFF, SLEEP, WAKE, ACC, RUN, CRANK, AFTER_RUN, LOW_VOLTAGE, TRANSPORT and SAFE_STATE.

The ECU is mixed-criticality: most convenience functions are QM, while selected lighting, access, wiper and safe-state functions carry provisional ASIL A/B `(illustrative; confirm against OEM HARA per REQ-BODY-SYS-024)`. All numeric FTTI, ASIL, current, timing, memory and debounce values not traced to a cited standard are `(illustrative)` or `(assumption)`; no OEM DTC hexadecimal numbers, pin numbers or current limits are invented. Non-goals: lamp LED power stages, door/window/seat motor drive, powertrain torque arbitration, DoIP/gateway routing, HMI rendering and immobilizer cryptography enforcement, per [README](README.md) and [architecture](architecture.md).

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-BCM-001 | DOM | The body domain assigns the BCM to coordinate lighting, access, wiper/washer, power mode and diagnostics, and to distribute the body power mode to body ECUs; local actuation remains with the slave ECUs. | Single owner per concern avoids conflicting actuator commands across domain ECUs. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-EXT-011`, `REQ-BODY-DOOR-014`, `REQ-BODY-WIP-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-PWR-001` | Inspection, vehicle test | `SCN-BODY-SYS-001`, `SCN-BODY-EXT-012` |
| DOM-BCM-002 | DOM | Exterior lighting shall satisfy UN R48 Annex 13 automatic dipped-beam switch-on and switch-off behaviour and UN R48 direction-indicator/hazard flash-rate requirements. | Type-approval regulation constrains ALC timing and turn-indicator flash rate. | QM / ASIL B (illustrative) / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-005` | Regulatory conformance test, timing measurement | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-003` |
| DOM-BCM-003 | DOM | The BCM participates in the OEM cybersecurity TARA/CSMS under UNECE R155 and in software-update engineering under UNECE R156 and ISO 24089 for authenticated coding, diagnostics and updates. | External RF, diagnostic and update paths are in the vehicle attack surface. | QM / High | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-006` | TARA review, penetration test, update test | `SCN-BCM-DIAG-002`, `SCN-BCM-DIAG-004` |
| DOM-BCM-004 | DOM | The domain permits QM and safety-related functions to share one ECU only with freedom-from-interference measures and a documented HARA confirming ASIL allocation. | Mixed-criticality partitioning is required before software allocation. | ASIL B (illustrative) / High | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-026`, `REQ-BCM-LIGHT-005`, `REQ-BCM-DOOR-009` | HARA review, FFI analysis | `SCN-BCM-LIGHT-003`, `SCN-BCM-DOOR-006` |
| DOM-BCM-005 | DOM | In SLEEP the BCM shall meet the body-domain quiescent-current allocation of <= 100 uA at 12 V and 23 degC `(illustrative)` while remaining wake-capable. | Battery drain budget constrains SBC, transceiver and Always-on rail selection. | QM / Medium | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-005` | Bench quiescent-current measurement | `SCN-BCM-PWR-002`, `SCN-BCM-LIGHT-004` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-BCM-001 | SWE.1 / SWE.3 | In AUTO mode and RUN/READY, request low beam after ambient illuminance stays below the dark threshold for the debounce period and issue the LIN request within 300 ms `(illustrative; within UN R48 Annex 13 2 s limit)`; withdraw above 7000 lux for 5 s to 300 s with hysteresis. | Debounce and hysteresis prevent flicker at the threshold and ensure timely activation. | QM / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BODY-EXT-011` | HIL, bench light-sensor test, timing measurement | `SCN-BCM-LIGHT-001` |
| ALG-BCM-002 | SWE.1 / SWE.3 | Flash turn indicators and hazard at 90 +/- 30 flashes per minute with hazard overriding turn indicators and crash activating hazard; on open load, short or > 1 s feedback timeout `(illustrative)`, request lamp-failure telltale and keep remaining lamps functional. | Warns other road users and avoids single-failure loss of all lighting. | ASIL B (illustrative; confirm HARA) / High | `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-022`, `REQ-BODY-SYS-028` | HIL fault injection, flash-rate and bench open-load test | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-004` |
| ALG-BCM-003 | SWE.1 / SWE.3 | Verify rolling-counter freshness and authenticator before executing RKE/keyless commands; lock walk-away only when all authenticated fobs are outside and all closures are closed; reject or reverse lock requests with an interior fob; on valid crash signal request unlock of non-child-locked doors within 500 ms `(illustrative)`. | Prevents replay, lock-in and delayed post-crash egress. | QM / ASIL B (illustrative; confirm HARA) / High | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-009`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-009` | HIL, vehicle test, fault injection | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-004`, `SCN-BCM-DOOR-006` |
| ALG-BCM-004 | SWE.1 / SWE.3 | Send lock/unlock/child-lock commands with AUTOSAR E2E protection and bounded retry (max 3 attempts `(illustrative)`); freeze lock state on `IF-BCM-DOOR-002` timeout (200 ms `(illustrative)`) or E2E failure; arm alarm only with all closures closed and authenticated unlock/disarm. | Bounded retries and E2E prevent unintended unlock and indefinite bus retries. | ASIL B (illustrative; confirm HARA) / High | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-006`, `REQ-BCM-DOOR-007`, `REQ-BCM-DOOR-008`, `REQ-BODY-DOOR-003`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | HIL, E2E fault injection, SIL test | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-006`, `SCN-BCM-DOOR-007` |
| ALG-BCM-005 | SWE.1 / SWE.3 | Derive rain-sensor intermittent dwell from valid rain intensity; request park target and verify park confirmation; de-energise wiper drive when motor current exceeds calibrated threshold and/or Hall/angle speed is below threshold within 1 s `(illustrative)`; fall back to manual intermittent on RLS LIN timeout > 1 s `(illustrative)`; interlock headlamp washer with headlamp-on. | Park, stall and fallback algorithms prevent mechanical damage and maintain visibility. | ASIL A / ASIL B (illustrative; confirm HARA) / High | `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-006`, `REQ-BCM-WIPER-007`, `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006` | HIL stall injection, bench test, vehicle test | `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-003`, `SCN-BCM-WIPER-004` |
| ALG-BCM-006 | SWE.1 / SWE.3 | Derive body power mode from `IF-BCM-PWR-002`, KL15/wake inputs and CAN NM state and publish within 200 ms `(illustrative)`; enter SLEEP after 5 s NO_COMMUNICATION and no local wake `(illustrative)`; shed non-essential loads when filtered KL30 < 9 V for 100 ms `(illustrative)` and restore within 500 ms above 11 V `(illustrative)`. | Deterministic mode and load-shed logic protects starting and battery state. | QM / High | `REQ-BCM-PWR-001`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-007`, `REQ-BCM-PWR-010`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-008` | HIL, power-supply bench test, sleep-current measurement | `SCN-BCM-PWR-001`, `SCN-BCM-PWR-002`, `SCN-BCM-PWR-004` |
| ALG-BCM-007 | SWE.1 / SWE.3 | Accept UDS routine (0x31) and IO-control (0x2F) requests only with authenticated session, standstill and valid supply; abort on fault, speed or voltage violation; configure DEM debounce and enable conditions so secondary undervoltage-induced DTCs are suppressed during LOW_VOLTAGE. | Safe diagnostic abort and DTC suppression avoid nuisance faults and unsafe actuation. | ASIL B (illustrative; confirm HARA) / QM / High | `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-005`, `REQ-BCM-DIAG-007`, `REQ-BCM-DIAG-008`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` | UDS conformance test, HIL abort test | `SCN-BCM-DIAG-003`, `SCN-BCM-DIAG-005`, `SCN-BCM-DIAG-006` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-BCM-001 | SYS.2 / SWE.3 | Task periods 10 ms / 20 ms / 50 ms / 100 ms with WCET budgets 2.0 ms / 3.5 ms / 2.5 ms / 2.0 ms and total CPU utilisation <= 70 % `(all illustrative)`; confirm by timing analysis on the selected MCU. | Bounded scheduling provides timing margin for diagnostics and update routines. | QM / High | `REQ-BODY-SYS-001`, `REQ-BCM-PWR-006`, `REQ-BCM-LIGHT-001`, `SCN-BCM-LIGHT-001` | WCET analysis, CPU-load measurement | `SCN-BCM-PWR-001`, `SCN-BCM-LIGHT-001` |
| NFR-BCM-002 | SYS.2 / HWE.3 | SLEEP quiescent current <= 100 uA at 12 V and 23 degC `(illustrative)` with SBC, RKE receiver and CAN selective-wake transceiver inside the allocation. | Meets body battery-drain budget over vehicle stand time. | QM / High | `REQ-BODY-SYS-005`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-002` | Bench current measurement in SLEEP | `SCN-BCM-PWR-002` |
| NFR-BCM-003 | SYS.1 / SYS.2 | Ready to accept and execute network commands within 100 ms of valid wake `(illustrative)`; distribute body power mode within 200 ms `(illustrative)`; complete fault reaction within 100 ms `(illustrative)`. | Bounds startup and fault-reaction latency for safety and convenience. | ASIL B (illustrative; confirm HARA) / High | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-003`, `REQ-BCM-WIPER-005` | HIL timing measurement, fault-injection timing | `SCN-BCM-PWR-003`, `SCN-BCM-WIPER-003` |
| NFR-BCM-004 | SYS.2 / SWE.3 | Memory budgets `(illustrative)`: program flash 4 MB class (2 to 3 MB used), SRAM 512 KB class, NVM 64 KB class for coding, DTC snapshots, security counters and transport flags; task stacks 1 to 4 KB confirmed by static stack analysis. | Static budgets prevent RAM/ROM exhaustion and NVM overwrite. | QM / Medium | `REQ-BODY-SYS-029`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-009`, `REQ-BCM-PWR-009` | Static stack/RAM analysis, NVM lifecycle test | `SCN-BCM-DIAG-002`, `SCN-BCM-PWR-006` |
| NFR-BCM-005 | SYS.1 / SWE.1 | UDS P2Server = 50 ms for immediately available responses, otherwise P2*Server = 5000 ms with response pending 0x78, per ISO 14229-2:2021. | Diagnostic tester timeouts are standardised. | QM / High | `REQ-BODY-SYS-015`, `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-001` | UDS conformance test | `SCN-BCM-DIAG-006` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-BCM-001 | SYS.2 / SWE.2 | CAN FD (ISO 11898-1/-2) body/zone bus carries `IF-BCM-PWR-001`, `IF-BCM-DOOR-001/002/004/005/006`, `IF-BCM-LIGHT-004/005/007`, `IF-BCM-WIPER-004/007`, `IF-BCM-DIAG-001/005`; safety-relevant latch/ajar/lock/feedback signals use AUTOSAR E2E CRC, alive counter and data ID with timeout supervision. | E2E and timeouts detect corrupted or stale CAN FD data across ECUs. | ASIL B (illustrative; confirm HARA) / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-BCM-DOOR-005`, `REQ-BCM-PWR-001` | CANoe/HIL fault injection, E2E test | `SCN-BCM-DOOR-006`, `SCN-BCM-PWR-005` |
| IF-BCM-002 | SYS.2 / SWE.2 | BCM is sole LIN master (ISO 17987 / LIN 2.x) for `IF-BCM-LIGHT-001/002/003`, `IF-BCM-WIPER-001/002/003` and UDSonLIN `IF-BCM-DIAG-004`; schedule, go-to-sleep and wake are owned by `SWC-BCM-PWR`, and a slave timeout shall not block other LIN frames. | LIN master ownership guarantees deterministic bus scheduling and sleep. | QM / ASIL A (illustrative) / High | `REQ-BODY-SYS-023`, `REQ-BCM-LIGHT-001`, `REQ-BCM-WIPER-006`, `REQ-BCM-DIAG-004`, `IF-BCM-LIGHT-001` | LIN bus trace, fault injection | `SCN-BCM-LIGHT-002`, `SCN-BCM-WIPER-002`, `SCN-BCM-DIAG-006` |
| IF-BCM-003 | SYS.2 / HWE.2 | Hardwired inputs (`IF-BCM-LIGHT-006`, `IF-BCM-WIPER-005`, `IF-BCM-DOOR-007`, `IF-BCM-PWR-003`) and PWM/HSD outputs and KL30 ADC (`IF-BCM-WIPER-006`, `IF-BCM-PWR-006`) pass through IoHwAb/MCAL with debounce, current limiting and wake routing via SBC. | Application SWCs never access MCU registers directly. | QM / ASIL B (illustrative) / High | `REQ-BCM-PWR-006`, `REQ-BCM-WIPER-004`, `REQ-BCM-LIGHT-003`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009` | Bench I/O test, ADC and current-limit test | `SCN-BCM-WIPER-006`, `SCN-BCM-PWR-004` |
| IF-BCM-004 | SYS.2 / SWE.2 | UDS over CAN FD via ISO-TP (ISO 15765-2) is handled by DCM; `IF-BCM-DIAG-002` maps DEM event status and snapshots to `SWC-BCM-DIAG`, `IF-BCM-DIAG-003` carries RTE client/server routine and IO-control ports, and `IF-BCM-DIAG-006` carries diagnostic keep-awake to `SWC-BCM-PWR`. | Separates protocol, event memory and application coordination per AUTOSAR. | QM / High | `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-008`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-015` | UDS conformance, DEM snapshot test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-005` |
| IF-BCM-005 | SWE.2 | Inter-SWC communication uses only RTE sender/receiver and client-server ports: `SWC-BCM-PWR` publishes body power mode, `SWC-BCM-DIAG` issues routine/IO-control and keep-awake, `SWC-BCM-DOOR` requests lock-feedback flash from `SWC-BCM-LIGHT`, `SWC-BCM-LIGHT` publishes headlamp-on to `SWC-BCM-WIPER`, and load demands go to `SWC-BCM-PWR`. | Prevents direct runnable calls and preserves SWC encapsulation. | QM / ASIL B (illustrative) / High | `REQ-BCM-PWR-001`, `REQ-BCM-LIGHT-007`, `REQ-BCM-WIPER-007`, `REQ-BCM-DIAG-005`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` | RTE integration test, architecture inspection | `SCN-BCM-DIAG-003`, `SCN-BCM-PWR-001` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-BCM-001 | SYS.1 | Safety Goal: prevent unintended door unlock or denial of post-crash unlock caused by corrupted access commands or missing door feedback; safe state is frozen lock state with no automatic unlock and hazard request on valid crash. | HARA access hazard (provisional allocation pending OEM HARA). | ASIL B (illustrative; confirm HARA) / FTTI 100 ms (illustrative) | `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027`, `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009` | HARA/FTA, HIL fault injection | `SCN-BCM-DOOR-006`, `SCN-BCM-DOOR-007` |
| SF-BCM-002 | SYS.1 | Safety Goal: maintain turn-indicator/hazard availability and inform the driver of lamp failure; single lamp failure shall not disable remaining lamps or hide the failure telltale. | Road-user warning and driver notification depend on lighting availability. | ASIL B (illustrative; confirm HARA) / FTTI 100 ms (illustrative) | `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BODY-EXT-022`, `REQ-BODY-SYS-028`, `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006` | HARA, bench open-load test, HIL | `SCN-BCM-LIGHT-003` |
| SF-BCM-003 | SYS.1 | Safety Goal: prevent wiper mechanical hazard and loss of visibility caused by stall, loss of park position or motor feedback loss; safe state de-energises wiper drive and requests park. | Stall or uncontrolled wipe obstructs driver view and damages the mechanism. | ASIL B (illustrative; confirm HARA) / FTTI 100 ms (illustrative) | `REQ-BODY-WIP-005`, `REQ-BODY-SYS-027`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005` | HARA/FMEA, stall fault injection | `SCN-BCM-WIPER-003`, `SCN-BCM-WIPER-006` |
| SF-BCM-004 | SYS.2 | TSR: allocate E2E protection on safety-relevant CAN FD signals, MPU partitioning and OS timing protection for QM/ASIL separation, WdgM/SBC watchdog supervision, lockstep monitoring and HW safe-state disable paths; fault reaction <= 100 ms `(illustrative)`. | ISO 26262 Part 4/6 technical safety measures and FFI. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-007`, `REQ-BCM-WIPER-005` | FFI analysis, watchdog and lockstep fault injection | `SCN-BCM-WIPER-003`, `SCN-BCM-PWR-005`, `SCN-BCM-DIAG-003` |
| SF-BCM-005 | SWE.1 | SSR: every ASIL-tagged SWC shall validate timeout, range, plausibility, E2E CRC/counter and command authentication before actuation, report faults to DEM, and transition to its defined safe state on invalid input. | Software safety requirements refine TSR into checkable SW behaviour. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009`, `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-005`, `REQ-BCM-LIGHT-004` | SIL test, requirements inspection | `SCN-BCM-LIGHT-002`, `SCN-BCM-DOOR-006`, `SCN-BCM-WIPER-003` |
| SF-BCM-006 | SWE.3 / SWE.4 | Module and code-level safety mechanisms shall use dual-inverted storage for safety-critical enables, bounded loops, explicit initialisation, static allocation, and E2E/Dem guards before RTE write; no unintended actuation on reset or shutdown. | Defensive constructs prevent single-point corruption and undefined C behaviour (MISRA C:2025 / CERT C). | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-LIGHT-006`, `REQ-BCM-PWR-007`, `REQ-BODY-SYS-007` | Static analysis, unit test, bit-flip fault injection | `SCN-BCM-DOOR-006`, `SCN-BCM-WIPER-003`, `SCN-BCM-PWR-004` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-BCM-001 | HWE.1 | KL30 permanent supply through fuse and reverse-polarity/load-dump protection feeding SBC and protected HSD/low-side drivers; KL31 return; ADC KL30 voltage sense every 10 ms `(illustrative)`; supply immunity per ISO 16750-2:2023. | Supply variations and transients must not cause unintended output or loss of wake capability. | QM / ASIL B (illustrative) / High | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009`, `REQ-BCM-PWR-006`, `REQ-BCM-WIPER-004` | Bench supply transient test, ADC accuracy test | `SCN-BCM-PWR-004`, `SCN-BCM-WIPER-006` |
| HWE-BCM-002 | HWE.1 | Dual-core lockstep 32-bit automotive MCU of AURIX TC3xx class `(illustrative; part number open)`, 4 MB flash / 512 KB SRAM class `(illustrative)`, MPU memory regions, separate watchdog supervision windows and hardware-protected key storage. | Provides ASIL B capable compute and FFI mechanisms for mixed-criticality software. | ASIL B (illustrative) / High | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-026`, `REQ-BCM-DIAG-004`, `REQ-BCM-PWR-010` | Hardware inspection, MPU configuration audit | `SCN-BCM-DIAG-002`, `SCN-BCM-PWR-006` |
| HWE-BCM-003 | HWE.2 | CAN FD transceiver(s) with low-power/selective wake (ISO 11898-2), 4 / 8 LIN master channels (BCM-BASE / BCM-ZONAL `(illustrative)`) and 4 to 8 wake-capable SBC inputs for door handle, RKE wake, KL15, charger plug and RTC timer. | Wake sources must be debounced in hardware before releasing the MCU from reset. | QM / High | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-023`, `REQ-BCM-PWR-003`, `REQ-BCM-PWR-004`, `REQ-BCM-PWR-008` | HIL wake/bus-off test, NM timing test | `SCN-BCM-PWR-002`, `SCN-BCM-PWR-003`, `SCN-BCM-PWR-005` |
| HWE-BCM-004 | HWE.2 | Hardwired switch inputs, current-limited washer pump PWM/HSD outputs, fail-safe telltale outputs and relay drivers; pin counts 16 to 24 switch inputs and 4 to 8 outputs `(illustrative; confirm against OEM connector)`. | Local safe outputs remain available when LIN/CAN slaves do not respond. | QM / ASIL B (illustrative) / Medium | `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-004`, `REQ-BCM-WIPER-009`, `REQ-BCM-LIGHT-003`, `REQ-BODY-SYS-028` | Bench output and current-limit test | `SCN-BCM-WIPER-006`, `SCN-BCM-LIGHT-004` |
| HWE-BCM-005 | HWE.3 | Hardware safety mechanisms: SBC window watchdog, lockstep error signalling, independent HSD cut-off on overcurrent/undervoltage, MCU core supply gate and SLEEP current budget <= 100 uA `(illustrative)` including SBC, RKE and transceiver quiescent current. | Provides independent hardware safe-state path when software is faulty. | ASIL B (illustrative) / High | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-005`, `REQ-BCM-WIPER-005` | Watchdog fault injection, quiescent-current measurement | `SCN-BCM-PWR-002`, `SCN-BCM-WIPER-003` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-BCM-001 | SYS.1 | The vehicle-level body power mode shall be derived and distributed to body ECUs so comfort and safety-relevant outputs follow OFF/ACC/RUN/CRANK/SLEEP/WAKE within 200 ms `(illustrative)`, with deterministic sleep entry and wake capability. | Coordinates body functions with vehicle state and protects battery. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BCM-PWR-001`, `REQ-BCM-PWR-003` | Vehicle test, HIL | `SCN-BODY-SYS-001`, `SCN-BCM-PWR-001`, `SCN-BCM-PWR-003` |
| SYS1-BCM-002 | SYS.1 | The vehicle shall provide automatic low beam and manual override, turn indicators, hazard warning and lamp-failure notification through the BCM and lighting driver. | Visibility and road-user warning at vehicle level. | QM / ASIL B (illustrative) / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-005` | Vehicle test, regulatory test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001` |
| SYS1-BCM-003 | SYS.1 | The vehicle shall provide authenticated central locking, walk-away locking, anti-lock-in, child lock, alarm supervision and crash unlock through BCM and door modules. | Access security and post-crash egress at vehicle level. | QM / ASIL B (illustrative) / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-009`, `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-009` | Vehicle test, crash-signal HIL | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BCM-DOOR-002` |
| SYS1-BCM-004 | SYS.1 | The vehicle shall provide manual and rain-sensor automatic wiping, park position, washer/wash-wipe and fault-safe wiper behaviour. | Driver visibility in rain and washer use. | ASIL A / ASIL B (illustrative) / High | `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BCM-WIPER-001`, `REQ-BCM-WIPER-005` | Vehicle test, HIL | `SCN-BODY-WIP-001`, `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-003` |
| SYS1-BCM-005 | SYS.1 | The vehicle shall expose BCM UDS diagnostics, DTC snapshots, secured routines and coordinated authenticated software update through the gateway/zone controller. | Workshop service and R156 update compliance. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-001` | UDS conformance, update test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-004` |
| SYS2-BCM-001 | SYS.2 | Allocate system functions to five BCM application SWCs above Classic AUTOSAR RTE, with `SWC-BCM-PWR` owning body power mode and hardware abstraction enforced through BSW/MCAL. | Single-owner allocation and hardware isolation. | QM / ASIL B (illustrative) / High | `REQ-BODY-SYS-026`, `REQ-BCM-PWR-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-001`, `REQ-BCM-WIPER-001`, `REQ-BCM-DIAG-001` | Architecture inspection, integration test | `SCN-BCM-PWR-001`, `SCN-BCM-DIAG-003` |
| SYS2-BCM-002 | SYS.2 | Allocate CAN FD body/zone communication, LIN master scheduling, hardwired IO and E2E/timeout supervision to BSW and SWC ports per `IF-BCM-001` to `IF-BCM-005`; CAN bus-off triggers CanSM recovery and safe-state outputs. | Defines system-level interface and communication-fault allocation. | ASIL B (illustrative) / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-BCM-DOOR-005`, `REQ-BCM-LIGHT-004` | HIL bus-off and E2E fault injection | `SCN-BCM-DOOR-006`, `SCN-BCM-PWR-005` |
| SYS2-BCM-003 | SYS.2 | Allocate fault-reaction FTTI <= 100 ms `(illustrative)` to SWC detection, RTE/BSW propagation and HW safe-state paths; inhibit unintended actuation on reset, shutdown and undervoltage. | Ensures system-level FTTI budget is met end to end. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-007`, `REQ-BODY-SYS-027`, `REQ-BCM-WIPER-005`, `REQ-BCM-DOOR-009`, `REQ-BCM-LIGHT-006` | Fault-injection timing measurement | `SCN-BCM-WIPER-003`, `SCN-BCM-LIGHT-003`, `SCN-BCM-PWR-004` |
| SYS2-BCM-004 | SYS.2 | Allocate deterministic sleep/wake to SBC wake inputs, CAN partial networking, LIN go-to-sleep, NVM save and keep-awake release; network released within 500 ms `(illustrative)` after last local request. | Coordinates bus and ECU sleep across the body network. | QM / High | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-023`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-004`, `REQ-BCM-PWR-008`, `REQ-BCM-DIAG-008` | HIL NM/sleep trace, bench current | `SCN-BCM-PWR-002`, `SCN-BCM-PWR-005`, `SCN-BCM-DIAG-005` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-BCM-001 | SWE.1 | Specify executable software requirements for all five SWCs: ALC/hysteresis and telltales, authenticated access and E2E locking, wiper/park/washer coordination, power-mode derivation, and UDS/DCM/DEM coordination. | Baseline SWE.1 software requirements per ASPICE 4.1. | QM / ASIL A-B (illustrative) / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-002`, `REQ-BCM-WIPER-002`, `REQ-BCM-PWR-001`, `REQ-BCM-DIAG-001`, `REQ-BODY-SYS-001` | SIL, requirements inspection | `SCN-BCM-LIGHT-001`, `SCN-BCM-DOOR-002`, `SCN-BCM-WIPER-002`, `SCN-BCM-PWR-001`, `SCN-BCM-DIAG-001` |
| SWE1-BCM-002 | SWE.1 | Specify SSR for E2E CRC/counter validation, timeout and plausibility checks, dual-inverted safety enables, DEM event reporting and defined safe states on invalid input. | Refines ISO 26262 SSR to software-checkable conditions. | ASIL B (illustrative) / High | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009`, `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-005`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | SIL fault injection | `SCN-BCM-DOOR-006`, `SCN-BCM-WIPER-003` |
| SWE1-BCM-003 | SWE.1 | Specify DEM debounce/enable conditions, snapshot data set (vehicle speed, KL30 voltage, power mode, temperature, wake reason), UDS timing and keep-awake release on S3 timeout. | Diagnostic requirements must be verifiable at software level. | QM / Medium | `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-007`, `REQ-BCM-DIAG-008`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-015` | UDS/DEM test | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-005` |
| SWE2-BCM-001 | SWE.2 | Partition software into `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` above RTE/VFB; SWCs interact only through RTE ports and BSW services, never by direct runnable calls. | Encapsulation and mixed-criticality separation. | QM / ASIL B (illustrative) / High | `SWC-BCM-PWR`, `SWC-BCM-DIAG`, `REQ-BCM-PWR-001`, `REQ-BCM-DIAG-005`, `REQ-BODY-SYS-026` | Software architecture inspection, RTE integration test | `SCN-BCM-DIAG-003`, `SCN-BCM-PWR-001` |
| SWE2-BCM-002 | SWE.2 | Map runnables to `BcmFast10ms`, `BcmBody20ms`, `BcmApp50ms`, `BcmSlow100ms` and allocate Com/PduR/CanIf/LinIf/Dcm/Dem/FiM/NvM/CanNm/ComM/EcuM/WdgM/IoHwAb `(all periods illustrative)`; protect shared signals by RTE or OS critical sections. | Defines scheduling and BSW service allocation. | QM / High | `REQ-BCM-PWR-006`, `REQ-BCM-DIAG-001`, `REQ-BCM-LIGHT-001`, `REQ-BODY-SYS-001` | Timing analysis, integration test | `SCN-BCM-PWR-001`, `SCN-BCM-DIAG-006` |
| SWE3-BCM-001 | SWE.3 | Detail per-SWC runnables, state machines, internal debounce counters, E2E check data, return codes and safe-state transitions for lighting, door, wiper, power and diagnostic modules. | Detailed design linking SWE.1 requirements to code units. | QM / ASIL A-B (illustrative) / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-PWR-002`, `REQ-BCM-DIAG-005` | Unit test, design inspection | `SCN-BCM-LIGHT-001`, `SCN-BCM-DOOR-006`, `SCN-BCM-WIPER-003`, `SCN-BCM-PWR-002`, `SCN-BCM-DIAG-003` |
| SWE4-BCM-001 | SWE.4 | Implement MISRA C:2025 / CERT C compliant code-level patterns: static allocation, bounded loops, explicit initialisation, dual-inverted storage for safety-critical enables, E2E/Dem guards before actuation, and no dynamic allocation. | Prevents undefined behaviour and single-point safety violations. | ASIL B (illustrative) / High | `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-LIGHT-006`, `REQ-BCM-PWR-005`, `REQ-BCM-DIAG-005`, `REQ-BODY-SYS-027` | Static analysis, unit test, fault injection | `SCN-BCM-DOOR-006`, `SCN-BCM-WIPER-003`, `SCN-BCM-DIAG-003` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-BCM-001 | SYS.2 / SWE.1 | Secure boot with hardware-protected keys, debug port disabled in series production and lockstep/MPU protection of key storage. | Prevents unauthorized code or key extraction. | QM / High | `REQ-BODY-SYS-018`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-009` | Security audit, boot-chain test | `SCN-BCM-DIAG-002` |
| SEC-BCM-002 | SYS.2 / SWE.1 | Authenticate RKE and keyless commands with rolling-counter freshness and MAC/authenticator; reject counter reuse or replay, rate-limit attempts and log security events with no lock/unlock actuation on failure. | Protects RF path against replay and relay-style attacks. | QM / High | `REQ-BODY-SYS-017`, `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-004`, `REQ-BCM-DOOR-007` | Penetration test, HIL replay test | `SCN-BCM-DOOR-004`, `SCN-BCM-DOOR-005` |
| SEC-BCM-003 | SYS.2 / SWE.1 | Require successful SecurityAccess (0x27) or Authentication (0x29) before diagnostic writes (0x2E), coding, DTC clear (0x14) or actuator routines/IO-control (0x31/0x2F); enforce standstill and valid-voltage gates and rate limiting. | Restricts powerful diagnostic services per ISO/SAE 21434 and R155. | QM / High | `REQ-BODY-SYS-014`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`, `REQ-BCM-LIGHT-009`, `REQ-BCM-WIPER-010` | UDS security test, penetration test | `SCN-BCM-DIAG-002`, `SCN-BCM-DIAG-003`, `SCN-BCM-LIGHT-005`, `SCN-BCM-WIPER-005` |
| SEC-BCM-004 | SWE.1 / SWE.3 | Protect variant coding with checksum/authenticity validation; on mismatch fall back to safe default coding, inhibit coding-dependent functions and set a DTC. | Corrupted coding must not disable safety-relevant behaviour. | QM / Medium | `REQ-BODY-SYS-029`, `REQ-BCM-DIAG-009`, `REQ-BCM-PWR-009`, `REQ-BCM-LIGHT-007` | NVM fault injection, SIL test | `SCN-BCM-DIAG-002`, `SCN-BCM-PWR-006` |
| SEC-BCM-005 | SYS.2 / SWE.1 | Accept OTA/workshop update requests only in safe standstill with sufficient supply voltage via the authenticated zone controller/UCM path; verify package authenticity before activation, keep outputs safe and support rollback; maintain key lifecycle/revocation. | Meets UNECE R156 and ISO 24089 update integrity constraints. | QM / High | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-019`, `REQ-BCM-DIAG-006`, `REQ-BCM-PWR-009` | Update and rollback test, security audit | `SCN-BCM-DIAG-004`, `SCN-BCM-PWR-006` |

## Level Chains

Chain record index (additive IDs; each record cites existing canonical IDs rather than redefining them):

| Chain record ID | Scope | Canonical anchors |
|---|---|---|
| CH-ECU-BCM-001 | Domain and vehicle-to-ECU allocation | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-024`, `REQ-BCM-PWR-001` |
| CH-ECU-BCM-002 | System architecture and interface allocation | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BCM-DOOR-005` |
| CH-ECU-BCM-003 | Hardware and safe-state chain | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-005` |
| CH-ECU-BCM-004 | Lighting and wiper functional chain | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-005`, `REQ-BCM-LIGHT-001`, `REQ-BCM-WIPER-005` |
| CH-ECU-BCM-005 | Access and power functional chain | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-002`, `REQ-BCM-DOOR-009`, `REQ-BCM-PWR-002` |
| CH-ECU-BCM-006 | Diagnostic, security and update chain | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-030`, `REQ-BCM-DIAG-005` |
| CH-ECU-BCM-007 | Module and MISRA C:2025 code-level chain | `REQ-BCM-LIGHT-006`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-PWR-006`, `REQ-BCM-DIAG-005` |

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-BCM-004 | Record | Chain record for nominal BCM functional and algorithmic decomposition across all five SWCs | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-WIPER-001` | Bidirectional trace review |
| SYS.1 | SYS1-BCM-002 | Vehicle provides automatic low beam, manual override, turn/hazard warning and wiper/washer visibility functions within regulatory and HARA bounds. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BODY-WIP-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-WIPER-001` | Vehicle and regulatory test |
| SYS.2 | SYS2-BCM-002 | Allocate low-beam request to `SWC-BCM-LIGHT` over LIN `IF-BCM-LIGHT-001`, wiper command to `SWC-BCM-WIPER` over `IF-BCM-WIPER-001`, and safe-state reactions to SWCs and HW. | `REQ-BODY-SYS-020`, `REQ-BCM-LIGHT-001`, `REQ-BCM-WIPER-005` | HIL and bus trace |
| HWE | HWE-BCM-004 | Hardware provides debounced stalk/switch inputs via IoHwAb, sensed KL30 ADC and current-limited HSD outputs with independent safe cut-off. | `REQ-BCM-LIGHT-003`, `REQ-BCM-WIPER-004`, `REQ-BCM-PWR-006` | Bench I/O test |
| SWE.1 | SWE1-BCM-001 | ALC dark debounce/hysteresis, turn/hazard flash and priority, rain-dwell, park/stall detection and lamp-failure telltale are specified as testable SWE.1 requirements. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-005` | SIL and HIL test |
| SWE.2 | SWE2-BCM-001 | `SWC-BCM-LIGHT` and `SWC-BCM-WIPER` exchange headlamp-on status and power mode through RTE ports; runnables map to 20 ms body task. | `REQ-BCM-LIGHT-007`, `REQ-BCM-WIPER-007`, `SWC-BCM-LIGHT`, `SWC-BCM-WIPER` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | Detailed state machines with dark counter, hysteresis timer, flash-rate generator, stall sample counter, park confirmation and bounded retry return codes. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005` | Unit test |
| SWE.4 | SWE4-BCM-001 | Static counters, bounded debounce loops, explicit initialisation, dual-inverted low-beam/wiper enable and Dem_SetEventStatus on invalid sensor status. | `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-005` | Static analysis and unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-ECU-BCM-003 | Record | Chain record for BCM ISO 26262 safety decomposition from Safety Goal to code-level guard | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005` | Bidirectional trace review |
| SYS.1 | SF-BCM-001 | Safety Goal: no unintended door unlock and no denial of crash unlock; lamp-failure and wiper safe-state safety goals. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-027`, `REQ-BCM-DOOR-009`, `REQ-BCM-LIGHT-006`, `REQ-BCM-WIPER-005` | HARA, FTA/FMEA |
| SYS.2 | SF-BCM-004 | TSR: E2E CRC/counter on `IF-BCM-DOOR-001/002`, MPU/OS FFI, WdgM/SBC watchdog, lockstep error and HW safe-state disable path. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | FFI analysis, fault injection |
| HWE | HWE-BCM-005 | Hardware watchdog, lockstep monitor, protected HSD cut-off and sleep quiescent budget support independent hardware safe state. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-005`, `REQ-BCM-WIPER-005` | Hardware fault injection |
| SWE.1 | SF-BCM-005 | SSR: validate E2E, counter freshness, timeout, plausibility and authentication before actuation; report DEM events and enter safe state. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`, `REQ-BCM-WIPER-005`, `REQ-BCM-LIGHT-006` | SIL fault injection |
| SWE.2 | SWE2-BCM-001 | Mixed-criticality SWC partitioning with RTE-only interfaces, MPU regions and separate WdgM supervision points for safety-related runnables. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BODY-SYS-026`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005` | Architecture and FFI inspection |
| SWE.3 | SF-BCM-006 | Module safety mechanisms: dual-inverted lock/crash-unlock and wiper-enable storage, bounded stall sampling, freeze lock state on E2E failure. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005` | Unit test and bit-flip injection |
| SWE.4 | SWE4-BCM-001 | Code-level guards: complement check before RTE write, E2E CRC/counter check before actuation, Dem_SetEventStatus on fault, no dynamic allocation. | ASIL B (illustrative) / FTTI 100 ms (illustrative) | `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-LIGHT-006` | Static analysis and unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-BCM-002 | Record | Chain record for BCM timing, resource and interface decomposition | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BCM-PWR-001`, `REQ-BCM-DIAG-001` | Bidirectional trace review |
| SYS.1 | NFR-BCM-005 | UDS P2Server 50 ms, P2*Server 5000 ms per ISO 14229-2; wake-to-ready 100 ms `(illustrative)`; fault reaction 100 ms `(illustrative)`. | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-003` | HIL and UDS timing test |
| SYS.2 | IF-BCM-001 | CAN FD E2E and timeout supervision, LIN master schedule, hardwired IO, NM 500 ms cycle and 5 s NO_COMMUNICATION sleep condition `(illustrative)`. | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BCM-DOOR-005`, `REQ-BCM-PWR-008` | Bus trace and HIL |
| HWE | NFR-BCM-002 | KL30 ADC 10 ms sampling, quiescent current <= 100 uA in SLEEP, 1 / 2 CAN FD channels and 4 / 8 LIN masters `(illustrative)`. | `REQ-BODY-SYS-005`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-006` | Bench power and current measurement |
| SWE.1 | IF-BCM-004 | Define UDS/DCM/DEM ports, E2E check points, signal timeouts (CAN 200 ms, LIN RL 1 s `(illustrative)`) and keep-awake release on S3 timeout. | `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-008`, `REQ-BCM-LIGHT-004` | SIL and UDS conformance |
| SWE.2 | SWE2-BCM-002 | RTE port mapping plus 10 / 20 / 50 / 100 ms tasks with total CPU <= 70 % and static memory budgets `(illustrative)`. | `REQ-BODY-SYS-001`, `REQ-BCM-PWR-006`, `REQ-BCM-DIAG-001` | Timing and stack analysis |
| SWE.3 | NFR-BCM-001 | Bounded counters and loop bounds per runnable, WCET budget per task (2.0 / 3.5 / 2.5 / 2.0 ms `(illustrative)`), DEM snapshot capture. | `REQ-BCM-LIGHT-001`, `REQ-BCM-DIAG-002`, `REQ-BODY-SYS-013` | WCET analysis and unit test |
| SWE.4 | SWE4-BCM-001 | Static const tables, bounded loops, no malloc, explicit integer suffixes and casts; RTE write only after validity check. | `REQ-BCM-DIAG-005`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005` | Static analysis (MISRA C:2025) |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-ECU-BCM-001 | Record | Chain record for BCM domain-to-hardware decomposition | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-026`, `REQ-BCM-PWR-005` | Bidirectional trace review |
| DOM | DOM-BCM-005 | Body domain sets SLEEP quiescent-current budget <= 100 uA at 12 V and 23 degC `(illustrative)` and mixed-criticality FFI policy. | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-026` | Domain budget review |
| SYS.1 | SYS1-BCM-001 | Vehicle requires wake-capable body power modes, deterministic sleep and 100 ms wake-to-ready `(illustrative)`. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003` | HIL and vehicle test |
| SYS.2 | SYS2-BCM-004 | Allocate wake and NM coordination to SBC wake inputs, CAN selective wake, LIN go-to-sleep, NVM save and keep-awake. | `REQ-BODY-SYS-023`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-004`, `REQ-BCM-PWR-008` | NM trace and sleep test |
| HWE.1 | HWE-BCM-001 | KL30 fuse, reverse-polarity/load-dump protection, SBC regulators, wake logic and KL30 ADC sense per ISO 16750-2:2023. | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009`, `REQ-BCM-PWR-006` | Bench supply test |
| HWE.2 | HWE-BCM-002 | Dual-core lockstep MCU class, MPU regions, flash/SRAM/NVM resources and CAN FD/LIN transceivers with wake. | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-026`, `REQ-BCM-PWR-003` | Hardware and configuration audit |
| HWE.3 | HWE-BCM-005 | SBC window watchdog, lockstep error, HSD cut-off and low-power state enforce hardware safe state and quiescent budget. | `REQ-BODY-SYS-005`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-005`, `REQ-BCM-WIPER-005` | Fault injection and current measurement |

### Per-SWC Level Chains (SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

#### SWC-BCM-LIGHT Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-BCM-002 | Vehicle automatic low beam within UN R48 Annex 13, manual override, hazard/turn warning and lamp-failure notification. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-016`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-005` | Vehicle and regulatory test |
| SYS.2 | SYS2-BCM-002 | Allocate lamp requests to LIN `IF-BCM-LIGHT-001`, lamp status `IF-BCM-LIGHT-002`, RLS `IF-BCM-LIGHT-003` and telltales `IF-BCM-LIGHT-004`. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`, `REQ-BODY-SYS-020` | HIL and LIN trace |
| HWE | HWE-BCM-004 | Debounced light/stalk switches via IoHwAb, LIN master transceiver and fail-safe telltale outputs. | `REQ-BCM-LIGHT-003`, `REQ-BCM-LIGHT-006`, `IF-BCM-LIGHT-006` | Bench I/O test |
| SWE.1 | SWE1-BCM-001 | Dark threshold debounce, 7000 lux 5 s to 300 s hysteresis, 90 +/- 30 flashes/min, RLS timeout fallback and lamp-failure telltale. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-005`, `REQ-BCM-LIGHT-006` | SIL and HIL fault injection |
| SWE.2 | SWE2-BCM-001 | `SWC-BCM-LIGHT` receives power mode from `SWC-BCM-PWR`, lock-feedback flash from `SWC-BCM-DOOR`, publishes headlamp-on to `SWC-BCM-WIPER`; runnable in `BcmBody20ms`. | `REQ-BCM-LIGHT-007`, `REQ-BCM-LIGHT-008`, `SWC-BCM-LIGHT`, `SWC-BCM-DIAG` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | ALC state machine with dark counter, hysteresis timer, flash-rate generator, fog interlock and Dem fault reporting. | `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-008`, `REQ-BCM-LIGHT-009` | Unit test |
| SWE.4 | SWE4-BCM-001 | Static dark counter, bounded debounce, dual-inverted low-beam enable and Dem_SetEventStatus on RLS invalid status. | `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006` | Static analysis and unit test |

#### SWC-BCM-DOOR Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-BCM-003 | Vehicle authenticated locking, walk-away locking, anti-lock-in, child lock, alarm and crash unlock. | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-009`, `REQ-BCM-DOOR-002` | Vehicle and crash-signal HIL |
| SYS.2 | SYS2-BCM-002 | Allocate lock commands `IF-BCM-DOOR-001`, door feedback `IF-BCM-DOOR-002`, RKE `IF-BCM-DOOR-003`, key zone `IF-BCM-DOOR-004` and permissive `IF-BCM-DOOR-006` with E2E. | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-005`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-021` | HIL E2E/replay test |
| HWE | HWE-BCM-003 | Wake-capable SBC door-handle/RKE inputs and CAN FD transceiver with selective wake. | `REQ-BCM-DOOR-003`, `REQ-BCM-PWR-003`, `IF-BCM-DOOR-007` | Bench wake test |
| SWE.1 | SWE1-BCM-002 | Freshness/authenticator check, bounded retry <= 3 `(illustrative)`, freeze lock state on E2E/timeout, crash unlock within 500 ms `(illustrative)` and ajar debounce 100 ms `(illustrative)`. | `REQ-BCM-DOOR-001`, `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`, `REQ-BCM-DOOR-009` | SIL and HIL fault injection |
| SWE.2 | SWE2-BCM-001 | `SWC-BCM-DOOR` requests lock-feedback flash from `SWC-BCM-LIGHT`, wake from `SWC-BCM-PWR`, routines from `SWC-BCM-DIAG`; runnable in `BcmBody20ms`. | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-006`, `SWC-BCM-DOOR`, `SWC-BCM-PWR` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | Access state machine, security-check gate, bounded retry counter, crash-unlock override and child-lock/anti-lock-in interlocks. | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-006`, `REQ-BCM-DOOR-009` | Unit test |
| SWE.4 | SWE4-BCM-001 | E2E CRC/counter check before RTE command write, dual-inverted crash-unlock enable, static const command table and Dem event guard. | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009`, `REQ-BODY-SYS-017` | Static analysis and bit-flip test |

#### SWC-BCM-WIPER Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-BCM-004 | Vehicle manual/rain-auto wiping, park, wash-wipe and fault-safe wiper behaviour. | `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BCM-WIPER-001` | Vehicle and HIL test |
| SYS.2 | SYS2-BCM-003 | Allocate wiper command `IF-BCM-WIPER-001`, motor feedback `IF-BCM-WIPER-002`, RLS rain `IF-BCM-WIPER-003`, vehicle speed `IF-BCM-WIPER-004` and HSD pump outputs `IF-BCM-WIPER-006`. | `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-005`, `REQ-BODY-SYS-027` | HIL stall and LIN timeout test |
| HWE | HWE-BCM-004 | LIN master transceiver, current-limited washer pump HSD and fluid-level switch input. | `REQ-BCM-WIPER-004`, `REQ-BCM-WIPER-009`, `IF-BCM-WIPER-006` | Bench current-limit test |
| SWE.1 | SWE1-BCM-002 | Rain dwell algorithm, park confirmation, stall current/speed threshold within 1 s `(illustrative)`, RLS timeout fallback > 1 s `(illustrative)` and washer interlocks. | `REQ-BCM-WIPER-002`, `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-006`, `REQ-BCM-WIPER-007` | SIL and HIL fault injection |
| SWE.2 | SWE2-BCM-001 | `SWC-BCM-WIPER` consumes headlamp-on from `SWC-BCM-LIGHT`, power mode from `SWC-BCM-PWR`, routines from `SWC-BCM-DIAG`; runnable in `BcmBody20ms`. | `REQ-BCM-WIPER-007`, `REQ-BCM-WIPER-010`, `SWC-BCM-WIPER`, `SWC-BCM-LIGHT` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | Wiper/washer state machine with stall sample counter, park verify, pump timer, fluid debounce (3 valid readings `(illustrative)`) and return codes. | `REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-009` | Unit test |
| SWE.4 | SWE4-BCM-001 | Bounded stall sampling, dual-inverted wiper-enable storage, pump off on overcurrent/low voltage and Dem_SetEventStatus on fault. | `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-006`, `REQ-BCM-WIPER-010` | Static analysis and unit test |

#### SWC-BCM-PWR Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-BCM-001 | Vehicle body power mode distribution within 200 ms `(illustrative)`, wake-to-ready 100 ms `(illustrative)` and quiescent current <= 100 uA `(illustrative)`. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005` | HIL and bench power test |
| SYS.2 | SYS2-BCM-004 | Allocate wake inputs `IF-BCM-PWR-003`, vehicle mode `IF-BCM-PWR-002`, NM `IF-BCM-PWR-004`, LIN sleep `IF-BCM-PWR-005` and KL30 ADC `IF-BCM-PWR-006`. | `REQ-BCM-PWR-001`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-008`, `REQ-BODY-SYS-023` | NM trace and sleep test |
| HWE | HWE-BCM-001 | KL30 protection and ADC voltage divider, SBC wake logic, selective-wake CAN FD transceiver and HSD load cut-off. | `REQ-BCM-PWR-005`, `REQ-BCM-PWR-006`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009` | Bench supply transient test |
| SWE.1 | SWE1-BCM-001 | Power-mode derivation, 5 s NO_COMMUNICATION sleep `(illustrative)`, KL30 < 9 V for 100 ms shed and > 11 V for 500 ms recovery `(illustrative)`, transport mode gate. | `REQ-BCM-PWR-001`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-009`, `REQ-BCM-PWR-010` | SIL and HIL power-profile test |
| SWE.2 | SWE2-BCM-002 | `SWC-BCM-PWR` publishes body power mode to all four other SWCs and receives keep-awake from `SWC-BCM-DIAG`; runnable in `BcmFast10ms`. | `REQ-BCM-PWR-001`, `REQ-BCM-PWR-008`, `REQ-BCM-DIAG-008`, `SWC-BCM-PWR` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | Power/sleep state machine, voltage filter, load-shed table, shutdown sequence (NVM, LIN sleep, NM release, SBC low-power) and reset-reason handling. | `REQ-BCM-PWR-002`, `REQ-BCM-PWR-003`, `REQ-BCM-PWR-007`, `REQ-BCM-PWR-010` | Unit test |
| SWE.4 | SWE4-BCM-001 | Static bounded moving average, undervoltage debounce counter, dual-inverted sleep-allow flag and guarded SBC low-power command. | `REQ-BCM-PWR-005`, `REQ-BCM-PWR-006`, `REQ-BCM-PWR-010` | Static analysis and unit test |

#### SWC-BCM-DIAG Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-BCM-005 | Vehicle UDS diagnostics, DTC snapshots, secured routines, keep-awake and authenticated software update coordination. | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-030` | UDS conformance and update test |
| SYS.2 | SYS2-BCM-001 | Allocate UDS transport to DCM/ISO-TP, event memory to DEM, UDSonLIN to LinTp and routine/security coordination to `SWC-BCM-DIAG`. | `REQ-BCM-DIAG-001`, `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-006` | Architecture inspection, HIL |
| HWE | HWE-BCM-002 | Hardware-protected keys and debug disable support SecureAccess/Authentication and secure boot. | `REQ-BODY-SYS-018`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-009` | Security audit |
| SWE.1 | SWE1-BCM-003 | P2Server 50 ms / P2*Server 5000 ms, DEM debounce and enable conditions, snapshot data set, authenticated gates and S3 keep-awake release. | `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-007`, `REQ-BCM-DIAG-008` | UDS and DEM test |
| SWE.2 | SWE2-BCM-002 | `SWC-BCM-DIAG` interfaces with DCM/DEM via RTE, routes routines to all four other SWCs and requests keep-awake from `SWC-BCM-PWR`; slow task 100 ms. | `REQ-BCM-DIAG-003`, `REQ-BCM-DIAG-005`, `REQ-BCM-DIAG-008`, `SWC-BCM-DIAG` | RTE integration test |
| SWE.3 | SWE3-BCM-001 | Session state machine, security gate, static const routine table, safe-abort conditions, coding checksum validation and update readiness handshake. | `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`, `REQ-BCM-DIAG-006`, `REQ-BCM-DIAG-009` | Unit and integration test |
| SWE.4 | SWE4-BCM-001 | Bounded iteration over static const routine table, explicit return codes, Dem_SetEventStatus guard and no dynamic allocation. | `REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-005`, `REQ-BCM-DIAG-009` | Static analysis and unit test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-BCM-001` / `SYS1-BCM-001` / `SYS1-BCM-002` down to `SWE4-BCM-001` through `REQ-BODY-SYS-001`, `REQ-BODY-EXT-011`, `REQ-BCM-LIGHT-001` and `REQ-BCM-PWR-001`.

```mermaid
flowchart TD
    V["Vehicle and Driver - body intent"] --> D["Body domain - REQ-BODY-SYS-001"]
    D --> E["ECU-BODY-BCM - mixed-criticality body hub"]
    E --> HW["HWE: KL30, SBC, lockstep MCU, CAN FD and LIN"]
    HW --> BSW["MCAL and Classic AUTOSAR BSW"]
    E --> SW["SWE.2: RTE and five application SWCs"]
    SW --> LGT["SWC-BCM-LIGHT"]
    SW --> DOR["SWC-BCM-DOOR"]
    SW --> WIP["SWC-BCM-WIPER"]
    SW --> PWR["SWC-BCM-PWR"]
    SW --> DAG["SWC-BCM-DIAG"]
    LGT --> ML["SWE.3: ALC and lamp-fault modules"]
    DOR --> MD["SWE.3: access and E2E modules"]
    WIP --> MW["SWE.3: park and stall modules"]
    PWR --> MP["SWE.3: power mode and sleep modules"]
    DAG --> MI["SWE.3: UDS and Dem modules"]
    ML --> CODE["SWE.4: MISRA C:2025 guards"]
    MD --> CODE
    MW --> CODE
    MP --> CODE
    MI --> CODE
    BSW --> CODE
```

## System Architecture Diagram

System-level allocation from `SYS2-BCM-001` to `SYS2-BCM-004` and `HWE-BCM-001` to `HWE-BCM-005`, including KL30/SBC power, CAN FD, LIN master, hardwired IO and the HW safe-state path (`REQ-BODY-SYS-005`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-027`, `REQ-BCM-PWR-005`).

```mermaid
flowchart LR
    BAT["KL30 battery and protection"] --> SBC["SBC: regulators, watchdog, wake"]
    SBC --> MCU["Lockstep MCU with MPU partition"]
    SBC --> WK["Wake inputs: KL15, RKE, handle, charger, RTC"]
    CAN["CAN FD body bus"] <--> CANX["CAN FD transceiver with selective wake"]
    CANX <--> MCU
    CAN <--> DDM["ECU-BODY-DDM door modules"]
    CAN <--> ZCU["ECU-ZONE-ZCU"]
    CAN <--> VCU["ECU-PTW-VCU"]
    LIN["LIN master sub-bus"] <--> LINX["LIN master transceivers"]
    LINX <--> MCU
    LIN <--> LDRV["Lighting driver"]
    LIN <--> RLS["Rain and light sensor"]
    LIN <--> WECU["Wiper motor control ECU"]
    IO["Hardwired switches, pumps, telltales, KL30 ADC"] <--> MCU
    MCU --> SAFE["HW safe-state path: HSD cut-off, SBC watchdog, lockstep error"]
    SAFE --> OUT["Safe outputs: pumps off, lamps default, no unlock"]
    PWRM["Body power mode"] --> MCU
```

## Functional and Algorithmic Flow Diagram

Decision gates, debounce, E2E/plausibility checks and safe-state branch for `ALG-BCM-001` to `ALG-BCM-007` (`REQ-BCM-LIGHT-004`, `REQ-BCM-DOOR-005`, `REQ-BCM-WIPER-005`, `REQ-BCM-PWR-010`, `REQ-BCM-DIAG-005`).

```mermaid
flowchart TD
    IN["Inputs: switches, CAN FD, LIN, KL30 ADC"] --> DEB["Debounce and validity filter"]
    DEB --> E2E{"E2E CRC, counter and timeout OK?"}
    E2E -->|"no"| SAFE["Safe state and Dem event report"]
    E2E -->|"yes"| PLAUS{"Plausibility and power mode OK?"}
    PLAUS -->|"no"| SAFE
    PLAUS -->|"yes"| ARB["Per-SWC arbitration: LIGHT, DOOR, WIPER, PWR, DIAG"]
    ARB --> AUTH{"Authentication and standstill OK?"}
    AUTH -->|"no"| REJ["Reject command and log security event"]
    AUTH -->|"yes"| CMD["Command via RTE and BSW to LIN, CAN FD, HSD"]
    CMD --> FB["Feedback and load supervision"]
    FB -->|"fault"| SAFE
    FB -->|"ok"| OK["Continue normal operation"]
    SAFE --> REC["Recovery after debounced valid inputs"]
    REC --> IN
```

## Interaction Sequence Diagram

Sequence for normal auto light activation (`SCN-BCM-LIGHT-001`), injected RLS LIN timeout and door E2E failure (`SCN-BCM-LIGHT-002`, `SCN-BCM-DOOR-006`), Dem/UDS interaction (`SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-003`) and recovery, tracing `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `REQ-BCM-DOOR-005`, `REQ-BCM-DIAG-003` and `REQ-BCM-DIAG-005`.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant VCU as VCU / Gateway
    participant PWR as SWC-BCM-PWR
    participant RTE as AUTOSAR RTE
    participant LGT as SWC-BCM-LIGHT
    participant DOR as SWC-BCM-DOOR
    participant WIP as SWC-BCM-WIPER
    participant DAG as SWC-BCM-DIAG
    participant DEM as Dem / Dcm
    participant TST as Diagnostic Tester
    DRV->>PWR: Power mode request and wake
    PWR->>RTE: Publish body power mode
    RTE->>LGT: Power mode RUN
    RTE->>DOR: Power mode RUN
    RTE->>WIP: Power mode RUN
    DRV->>LGT: Light switch AUTO
    LGT->>LGT: Debounce ambient lux and check status
    LGT-->>RTE: Low beam request over LIN
    Note over VCU,DAG: Fault injection - RLS LIN timeout and door E2E failure
    LGT->>DEM: Report RLS timeout event
    DOR->>DEM: Report door feedback E2E failure
    DEM-->>DAG: DTC confirmed with snapshot
    TST->>DAG: UDS 0x19 ReadDTCInformation
    DAG->>DEM: Read DTC and snapshot
    DEM-->>TST: Response via Dcm within P2Server 50 ms
    TST->>DAG: UDS 0x2F secured actuator override
    DAG->>DAG: Check Authentication and standstill
    DAG-->>TST: Negative response if unauthorized or moving
    Note over LGT,WIP: Recovery - valid RLS and door feedback after debounce
    LGT->>DEM: Dem_SetEventStatus PASSED
    DOR->>DEM: Dem_SetEventStatus PASSED
    WIP->>PWR: Release keep-awake at session end
```

## SWC and Software Architecture Diagram

Classic AUTOSAR layering with all five application SWCs, RTE/VFB ports, BSW services, MCAL and hardware, tracing `SWE2-BCM-001`, `SWE2-BCM-002`, `IF-BCM-004` and `IF-BCM-005` (`REQ-BCM-PWR-001`, `REQ-BCM-DIAG-001`, `REQ-BODY-SYS-026`).

```mermaid
flowchart TD
    subgraph APP["Application layer - five AUTOSAR SWCs"]
        LGT["SWC-BCM-LIGHT - ALC and telltale runnables"]
        DOR["SWC-BCM-DOOR - access and lock runnables"]
        WIP["SWC-BCM-WIPER - wipe and park runnables"]
        PWR["SWC-BCM-PWR - power mode runnable"]
        DAG["SWC-BCM-DIAG - UDS and routine runnables"]
    end
    RTE["RTE and VFB - sender-receiver and client-server ports"]
    subgraph BSW["Classic AUTOSAR BSW"]
        COM["Com, PduR, CanIf, LinIf, CanNm, ComM"]
        DM["Dcm, Dem, FiM, NvM"]
        MOD["EcuM, WdgM, Os"]
        IO["IoHwAb"]
    end
    subgraph HW["MCAL and Hardware"]
        DRV["Can, Lin, Adc, Dio, Pwm, Wdg, Fls"]
        MCU["Lockstep MCU, SBC, CAN FD and LIN transceivers"]
    end
    LGT --> RTE
    DOR --> RTE
    WIP --> RTE
    PWR --> RTE
    DAG --> RTE
    RTE --> COM
    RTE --> DM
    RTE --> MOD
    RTE --> IO
    COM --> DRV
    DM --> DRV
    MOD --> DRV
    IO --> DRV
    DRV --> MCU
    PWR -->|"body power mode"| RTE
    DAG -->|"routines and IO control"| RTE
```

## State Flow and State Machine

BCM power/sleep state machine owned by `SWC-BCM-PWR` with degraded LOW_VOLTAGE, SAFE_STATE and TRANSPORT states, tracing `ALG-BCM-006`, `REQ-BCM-PWR-002`, `REQ-BCM-PWR-009`, `REQ-BCM-PWR-010`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-027` and [working-concept](working-concept.md#5-power-mode-state-machine). Thresholds are `(illustrative)`.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Sleep: battery connected and self-test passed
    Sleep --> Wake: SBC valid wake event
    Wake --> Sleep: no wake source and no network request
    Wake --> Acc: accessory request
    Wake --> Run: ignition on
    Acc --> Run: ignition on
    Run --> Crank: VCU crank request
    Crank --> Run: crank ended
    Run --> AfterRun: power mode released
    Acc --> AfterRun: accessory timeout or lock
    AfterRun --> Sleep: NVM saved and NM NO_COMMUNICATION 5 s
    Run --> LowVoltage: KL30 below 9 V for 100 ms
    Crank --> LowVoltage: KL30 below 9 V for 100 ms
    AfterRun --> LowVoltage: KL30 below 9 V for 100 ms
    LowVoltage --> Run: KL30 above 11 V for 500 ms
    LowVoltage --> AfterRun: power mode released
    Run --> SafeState: fault reaction timeout
    Crank --> SafeState: fault reaction timeout
    SafeState --> Run: fault cleared and recovery debounce
    SafeState --> AfterRun: power mode released
    Sleep --> Transport: secured diagnostic entry at standstill
    Transport --> Sleep: secured diagnostic exit
```

## Module Design and Code-Level Design

**SWE.3 module contract** (tasks, budgets and thresholds `(illustrative)`; per `SWE3-BCM-001`, `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-009`, `REQ-BCM-WIPER-005`, `REQ-BCM-PWR-002`, `REQ-BCM-DIAG-005`):

| Module / SWC | Runnable and task period | RTE ports (read / write) | Internal data structures | Error handling and return codes | WCET / RAM budget (illustrative) |
|---|---|---|---|---|---|
| `Bcm_LightCtrl` / `SWC-BCM-LIGHT` | `BcmLight_Ctrl` in `BcmBody20ms` (20 ms) | Read `P_PowerMode`, `P_RlsAmbient`, `P_RlsStatus`, `P_LampFeedback`; write `P_LampRequest`, `P_TelltaleReq`, Dem events | `u8_DarkCnt`, `u16_HysteresisTimer`, dual-inverted `u8_LowBeamReq` / `u8_LowBeamReqInv`, static const threshold table | `BCM_OK`, `BCM_E_SENSOR_INVALID`, `BCM_E_FEEDBACK_TIMEOUT`; fallback to manual switch and Dem report | <= 0.6 ms / <= 1 KB |
| `Bcm_DoorCtrl` / `SWC-BCM-DOOR` | `BcmDoor_Ctrl` in `BcmBody20ms` (20 ms) | Read `P_PowerMode`, `P_RkeCmd`, `P_RkeCounter`, `P_DoorFeedback`, `P_Crash`; write `P_LockCmd`, `P_Permissive`, Dem events | `u8_RetryCnt`, `u32_LastRkeCounter`, dual-inverted `u8_CrashUnlockEn` / `u8_CrashUnlockEnInv`, E2E context | `BCM_OK`, `BCM_E_E2E_FAIL`, `BCM_E_AUTH_FAIL`, `BCM_E_FEEDBACK_TIMEOUT`; freeze lock state, bounded retry, Dem report | <= 0.8 ms / <= 1.5 KB |
| `Bcm_WiperCtrl` / `SWC-BCM-WIPER` | `BcmWiper_Ctrl` in `BcmBody20ms` (20 ms) | Read `P_PowerMode`, `P_Stalk`, `P_RainData`, `P_MotorFeedback`, `P_HeadlampOn`, `P_FluidLevel`; write `P_WiperCmd`, `P_PumpPwm`, Dem events | `u8_StallCnt`, `u8_ParkWaitCnt`, dual-inverted `u8_WiperDriveEn` / `u8_WiperDriveEnInv`, static const dwell table | `BCM_OK`, `BCM_E_STALL`, `BCM_E_PARK_LOST`, `BCM_E_RLS_TIMEOUT`; de-energise drive, request park, Dem report | <= 0.7 ms / <= 1 KB |
| `Bcm_PwrMgr` / `SWC-BCM-PWR` | `BcmPwr_Mode` in `BcmFast10ms` (10 ms) | Read `P_VehPwrReq`, `P_Kl30Adc`, `P_WakeFlags`, `P_NmState`, `P_KeepAwake`; write `P_BodyPowerMode`, `P_LoadShed`, SBC command, Dem events | `u16_VoltFilt`, `u8_UvCnt`, `u8_OvCnt`, `u8_SleepAllow` / `u8_SleepAllowInv`, static const load-shed mask | `BCM_OK`, `BCM_E_UNDERVOLTAGE`, `BCM_E_WAKE_INVALID`; shed loads, inhibit NVM writes, guarded SBC low-power command | <= 0.5 ms / <= 1 KB |
| `Bcm_DiagCoord` / `SWC-BCM-DIAG` | `BcmDiag_Coord` in `BcmSlow100ms` (100 ms) + DCM event | Read `P_SessionState`, `P_AuthState`, `P_VehSpeed`, `P_Kl30Adc`, `P_DemEvent`; write `P_RoutineCmd`, `P_IoControl`, `P_KeepAwake`, Dem_SetEventStatus | static const routine permission table, `u8_Session`, `u32_S3Timer`, coding checksum state | `BCM_OK`, `BCM_E_NOT_AUTH`, `BCM_E_NOT_STANDSTILL`, `BCM_E_LOW_VOLTAGE`; negative response 0x22 / 0x31 conditionNotMet `(illustrative)`, safe abort | <= 0.6 ms / <= 1.2 KB |

**SWE.4 code-level patterns (MISRA C:2025 / CERT C - illustrative).** All patterns use static allocation, bounded loops, explicit initialisation, explicit integer suffixes, dual-inverted safety storage where ASIL applies, E2E checks before actuation and Dem event guards. BSW/SWC API names are illustrative; no dynamic allocation and no hexadecimal OEM DTC numbers are invented.

*SWC-BCM-LIGHT - debounce, sensor validity and dual-inverted low-beam enable (`REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`):*
```c
/* SWE.4 - SWC-BCM-LIGHT: ALC debounce and safe low-beam enable */
#define BCM_LIGHT_DARK_DEBOUNCE_U8   (5U)
#define BCM_LIGHT_RLS_VALID_U8       (1U)
#define BCM_LIGHT_DARK_LUX_U16       (1000U)  /* illustrative */
#define BCM_LIGHT_ENABLE_OK_U8       (0xA5U)
#define BCM_LIGHT_ENABLE_INV_U8      (0x5AU)

static uint8_t u8_DarkCnt = 0U;
static uint8_t u8_LowBeamReq = 0U;
static uint8_t u8_LowBeamReqInv = 0xFFU;

void BcmLight_AutoCtrl(const uint16_t u16_Lux, const uint8_t u8_RlsStatus,
                       const uint8_t u8_PowerMode, uint8_t * const pu8_CmdOut)
{
    uint8_t u8_EnableTmp = 0U;
    uint8_t u8_CmdTmp = 0U;

    if ((pu8_CmdOut != NULL_PTR) && (u8_RlsStatus == BCM_LIGHT_RLS_VALID_U8) &&
        (u8_PowerMode == BCM_PWR_RUN_U8) && (u16_Lux < BCM_LIGHT_DARK_LUX_U16))
    {
        if (u8_DarkCnt < BCM_LIGHT_DARK_DEBOUNCE_U8)
        {
            u8_DarkCnt++;
        }
        else
        {
            u8_DarkCnt = BCM_LIGHT_DARK_DEBOUNCE_U8;
        }
    }
    else
    {
        u8_DarkCnt = 0U;
        (void)Dem_SetEventStatus(BCM_DEM_EV_RLS_INVALID, DEM_EVENT_STATUS_FAILED);
    }

    if (u8_DarkCnt >= BCM_LIGHT_DARK_DEBOUNCE_U8)
    {
        u8_EnableTmp = BCM_LIGHT_ENABLE_OK_U8;
        u8_CmdTmp = 1U;
    }
    else
    {
        u8_EnableTmp = 0U;
        u8_CmdTmp = 0U;
    }

    u8_LowBeamReq = u8_CmdTmp;
    u8_LowBeamReqInv = (uint8_t)(~u8_CmdTmp);

    if ((u8_EnableTmp == BCM_LIGHT_ENABLE_OK_U8) &&
        ((uint8_t)(u8_LowBeamReq ^ u8_LowBeamReqInv) == 0xFFU))
    {
        *pu8_CmdOut = u8_LowBeamReq;
    }
    else
    {
        *pu8_CmdOut = 0U;
    }
}
```

*SWC-BCM-DOOR - E2E CRC/counter check, bounded retry and dual-inverted crash-unlock gate (`REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-009`, `REQ-BODY-SYS-017`):*
```c
/* SWE.4 - SWC-BCM-DOOR: E2E and dual-inverted crash-unlock guard */
#define BCM_DOOR_RETRY_MAX_U8        (3U)
#define BCM_DOOR_E2E_OK_U8           (1U)
#define BCM_DOOR_UNLOCK_EN_U8        (0x5AU)
#define BCM_DOOR_UNLOCK_INV_U8       (0xA5U)

static uint8_t u8_RetryCnt = 0U;
static uint8_t u8_CrashUnlockEn = BCM_DOOR_UNLOCK_INV_U8;
static uint8_t u8_CrashUnlockEnInv = BCM_DOOR_UNLOCK_EN_U8;

uint8_t BcmDoor_EvalCmd(const uint8_t u8_CrcOk, const uint8_t u8_CounterOk,
                        const uint8_t u8_AuthOk, const uint8_t u8_CrashValid,
                        const uint8_t u8_ChildLocked, uint8_t * const pu8_UnlockCmd)
{
    uint8_t u8_Result = BCM_E_OK;

    if (pu8_UnlockCmd == NULL_PTR)
    {
        u8_Result = BCM_E_PARAM;
    }
    else if ((u8_CrcOk == BCM_DOOR_E2E_OK_U8) &&
             (u8_CounterOk == BCM_DOOR_E2E_OK_U8) &&
             (u8_AuthOk == BCM_DOOR_E2E_OK_U8))
    {
        u8_RetryCnt = 0U;
        *pu8_UnlockCmd = 1U;
        (void)Dem_SetEventStatus(BCM_DEM_EV_DOOR_E2E, DEM_EVENT_STATUS_PASSED);
    }
    else if (u8_CrashValid == 1U)
    {
        if (u8_ChildLocked == 0U)
        {
            u8_CrashUnlockEn = BCM_DOOR_UNLOCK_EN_U8;
            u8_CrashUnlockEnInv = BCM_DOOR_UNLOCK_INV_U8;
        }
        else
        {
            u8_CrashUnlockEn = 0U;
            u8_CrashUnlockEnInv = 0xFFU;
        }
        if (u8_RetryCnt < BCM_DOOR_RETRY_MAX_U8)
        {
            u8_RetryCnt++;
        }
        else
        {
            u8_RetryCnt = BCM_DOOR_RETRY_MAX_U8;
        }
        if ((u8_CrashUnlockEn == BCM_DOOR_UNLOCK_EN_U8) &&
            ((uint8_t)(u8_CrashUnlockEn ^ u8_CrashUnlockEnInv) == 0xFFU))
        {
            *pu8_UnlockCmd = 1U;
        }
        else
        {
            *pu8_UnlockCmd = 0U;
        }
        (void)Dem_SetEventStatus(BCM_DEM_EV_DOOR_E2E, DEM_EVENT_STATUS_FAILED);
        u8_Result = BCM_E_E2E_FAIL;
    }
    else
    {
        *pu8_UnlockCmd = 0U;
        u8_Result = BCM_E_AUTH_FAIL;
    }
    return u8_Result;
}
```

*SWC-BCM-WIPER - bounded stall sampling and dual-inverted drive enable (`REQ-BCM-WIPER-003`, `REQ-BCM-WIPER-005`, `REQ-BCM-WIPER-010`):*
```c
/* SWE.4 - SWC-BCM-WIPER: stall protection and safe park request */
#define BCM_WIPER_STALL_SAMPLES_U8   (10U)  /* 10 x 10 ms = 100 ms illustrative */
#define BCM_WIPER_DRIVE_EN_U8        (0x3CU)
#define BCM_WIPER_DRIVE_INV_U8       (0xC3U)

static uint8_t u8_StallCnt = 0U;
static uint8_t u8_WiperDriveEn = 0U;
static uint8_t u8_WiperDriveEnInv = 0xFFU;

void BcmWiper_StallGuard(const uint8_t u8_OverCurrent, const uint8_t u8_SpeedLow,
                         const uint8_t u8_FeedbackValid, uint8_t * const pu8_CmdOut)
{
    uint8_t u8_EnableTmp = 0U;

    if (pu8_CmdOut == NULL_PTR)
    {
        return;
    }
    if (u8_FeedbackValid == 0U)
    {
        u8_StallCnt = BCM_WIPER_STALL_SAMPLES_U8;
    }
    else if ((u8_OverCurrent == 1U) || (u8_SpeedLow == 1U))
    {
        if (u8_StallCnt < BCM_WIPER_STALL_SAMPLES_U8)
        {
            u8_StallCnt++;
        }
        else
        {
            u8_StallCnt = BCM_WIPER_STALL_SAMPLES_U8;
        }
    }
    else
    {
        u8_StallCnt = 0U;
    }

    if (u8_StallCnt >= BCM_WIPER_STALL_SAMPLES_U8)
    {
        u8_EnableTmp = 0U;
        (void)Dem_SetEventStatus(BCM_DEM_EV_WIPER_STALL, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        u8_EnableTmp = BCM_WIPER_DRIVE_EN_U8;
    }
    u8_WiperDriveEn = (uint8_t)(u8_EnableTmp == BCM_WIPER_DRIVE_EN_U8 ? 1U : 0U);
    u8_WiperDriveEnInv = (uint8_t)(~u8_WiperDriveEn);

    if ((u8_WiperDriveEn == 1U) &&
        ((uint8_t)(u8_WiperDriveEn ^ u8_WiperDriveEnInv) == 0xFFU))
    {
        *pu8_CmdOut = 1U;
    }
    else
    {
        *pu8_CmdOut = 0U; /* de-energise drive, park request issued by caller */
    }
}
```

*SWC-BCM-PWR - bounded KL30 filter, undervoltage debounce and guarded sleep allow (`REQ-BCM-PWR-002`, `REQ-BCM-PWR-005`, `REQ-BCM-PWR-010`):*
```c
/* SWE.4 - SWC-BCM-PWR: KL30 undervoltage debounce and sleep-allow guard */
#define BCM_PWR_UV_DEBOUNCE_U8       (10U)  /* 10 x 10 ms = 100 ms illustrative */
#define BCM_PWR_UV_LIMIT_MV_U16      (9000U) /* 9 V illustrative */
#define BCM_PWR_SLEEP_OK_U8          (0x96U)
#define BCM_PWR_SLEEP_INV_U8         (0x69U)

static uint8_t u8_UvCnt = 0U;
static uint8_t u8_SleepAllow = 0U;
static uint8_t u8_SleepAllowInv = 0xFFU;

void BcmPwr_VoltageGuard(const uint16_t u16_Kl30Mv, const uint8_t u8_NoWake,
                         const uint8_t u8_NmNoCom, uint8_t * const pu8_LoadShed)
{
    uint8_t u8_ShedTmp = 0U;

    if (pu8_LoadShed == NULL_PTR)
    {
        return;
    }
    if (u16_Kl30Mv < BCM_PWR_UV_LIMIT_MV_U16)
    {
        if (u8_UvCnt < BCM_PWR_UV_DEBOUNCE_U8)
        {
            u8_UvCnt++;
        }
        else
        {
            u8_UvCnt = BCM_PWR_UV_DEBOUNCE_U8;
        }
    }
    else
    {
        u8_UvCnt = 0U;
    }

    if (u8_UvCnt >= BCM_PWR_UV_DEBOUNCE_U8)
    {
        u8_ShedTmp = 1U;
        (void)Dem_SetEventStatus(BCM_DEM_EV_KL30_UNDERVOLT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        u8_ShedTmp = 0U;
        (void)Dem_SetEventStatus(BCM_DEM_EV_KL30_UNDERVOLT, DEM_EVENT_STATUS_PASSED);
    }
    *pu8_LoadShed = u8_ShedTmp;

    if ((u8_NoWake == 1U) && (u8_NmNoCom == 1U) && (u8_ShedTmp == 0U))
    {
        u8_SleepAllow = BCM_PWR_SLEEP_OK_U8;
    }
    else
    {
        u8_SleepAllow = 0U;
    }
    u8_SleepAllowInv = (uint8_t)(~u8_SleepAllow);
    /* SBC low-power command only when complement check passes */
}
```

*SWC-BCM-DIAG - authenticated routine gate with bounded static table and Dem guard (`REQ-BCM-DIAG-002`, `REQ-BCM-DIAG-004`, `REQ-BCM-DIAG-005`):*
```c
/* SWE.4 - SWC-BCM-DIAG: bounded routine permission table and safe abort */
#define BCM_DIAG_ROUTINE_TABLE_SIZE_U8 (5U)
#define BCM_DIAG_STANDSTILL_KPH_U16    (3U) /* illustrative */

typedef struct
{
    uint16_t u16_RoutineId;
    uint8_t u8_NeedsAuth;
} Bcm_DiagRoutineCfgType;

static const Bcm_DiagRoutineCfgType a_DiagRoutineCfg[BCM_DIAG_ROUTINE_TABLE_SIZE_U8] =
{
    { 0x0101U, 1U }, { 0x0102U, 1U }, { 0x0201U, 1U },
    { 0x0301U, 1U }, { 0x0401U, 0U }
};

uint8_t BcmDiag_CheckRoutine(const uint16_t u16_RoutineId, const uint8_t u8_AuthOk,
                             const uint16_t u16_VehSpeedKph, const uint16_t u16_Kl30Mv)
{
    uint8_t u8_Index = 0U;
    uint8_t u8_Found = 0U;
    uint8_t u8_NeedsAuth = 1U;
    uint8_t u8_Result = BCM_E_NOT_AUTH;

    while (u8_Index < BCM_DIAG_ROUTINE_TABLE_SIZE_U8)
    {
        if (a_DiagRoutineCfg[u8_Index].u16_RoutineId == u16_RoutineId)
        {
            u8_Found = 1U;
            u8_NeedsAuth = a_DiagRoutineCfg[u8_Index].u8_NeedsAuth;
        }
        u8_Index++;
    }

    if (u8_Found == 0U)
    {
        u8_Result = BCM_E_ROUTINE_NOT_FOUND;
    }
    else if ((u8_NeedsAuth == 1U) && (u8_AuthOk == 0U))
    {
        u8_Result = BCM_E_NOT_AUTH;
    }
    else if (u16_VehSpeedKph > BCM_DIAG_STANDSTILL_KPH_U16)
    {
        u8_Result = BCM_E_NOT_STANDSTILL;
    }
    else if (u16_Kl30Mv < BCM_PWR_UV_LIMIT_MV_U16)
    {
        u8_Result = BCM_E_LOW_VOLTAGE;
    }
    else
    {
        u8_Result = BCM_E_OK;
        (void)Dem_SetEventStatus(BCM_DEM_EV_DIAG_ABORT, DEM_EVENT_STATUS_PASSED);
    }
    if (u8_Result != BCM_E_OK)
    {
        (void)Dem_SetEventStatus(BCM_DEM_EV_DIAG_ABORT, DEM_EVENT_STATUS_FAILED);
    }
    return u8_Result;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 process ids SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4 and bidirectional traceability | [ASPICE 4.1](https://www.automotivespice.com/) | Standard |
| ISO 26262:2018 safety chain (HARA, Safety Goal, TSR, SSR, FFI, E2E and safety mechanisms) | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) | Standard |
| ISO 21448:2022 SOTIF scope and ISO/SAE 21434:2021 TARA scope | [ISO 21448:2022](https://www.iso.org/standard/77490.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Standard |
| MISRA C:2025 and CERT C code-level rules (no dynamic allocation, bounded loops, explicit init) | [MISRA](https://www.misra.org.uk/); [CERT C](https://www.cert.org/secure-coding/) | Standard |
| Classic AUTOSAR layering, RTE/VFB, DCM, DEM, EcuM and WdgM module responsibilities | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR DCM](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [AUTOSAR DEM](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Standard |
| AUTOSAR E2E CRC, alive counter and data ID protection on safety-relevant signals | [AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) | Standard |
| UDS services, P2Server / P2*Server timing and DoCAN / UDSonLIN transport | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 14229-2:2021](https://www.iso.org/standard/77322.html); [Vector UDS overview](https://www.vector.com/en/business-unit/testing-validation-diagnostics/diagnostics/standards-knowhow/uds/) | Standard / Vendor claim |
| CAN FD ISO 11898-1/-2 and LIN 2.x / ISO 17987 physical and data-link scope | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [LIN Consortium standards](https://lin-cia.org/standards) | Standard |
| UN R48 Annex 13 automatic dipped-beam timing and direction-indicator/hazard flash rate | [UNECE R41-60 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60) | Standard |
| UNECE R155 cybersecurity, R156 software update and ISO 24089:2023 update engineering | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Standard |
| ISO 16750-2:2023 electrical load requirements (9 V to 16 V operating range context) | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | Standard |
| AURIX TC3xx dual-core lockstep MCU class and SBC/wake architecture pattern | [Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) | Vendor claim |
| Mermaid flowchart, stateDiagram-v2 and sequenceDiagram GitHub-safe syntax | [Mermaid flowchart](https://mermaid.js.org/syntax/flowchart.html); [Mermaid state diagram](https://mermaid.js.org/syntax/stateDiagram.html); [GitHub diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) | Verified |
| ASIL A/B allocation, FTTI 100 ms, debounce/filter thresholds, 300 ms ALC target, 100 uA SLEEP budget, 200 ms door timeout, 1 s LIN timeout, task periods, WCET, memory and pin counts | BCM [README](README.md), [architecture](architecture.md), [working-concept](working-concept.md) and [requirements-trace](requirements-trace.md), with [Source register](../../docs/reality-check/SOURCES.md) | (illustrative) / (assumption) |
| DTC hexadecimal numbers and OEM pin/current limits | Not defined in canonical BCM pages; symbolic DEM event names only | (assumption) - pending OEM diagnostic and connector specification |

## References
1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (repository normative basis)
2. Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26 (authoring and ID rules)
3. [Reality Check Source Register](../../docs/reality-check/SOURCES.md) and [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-25/26 (verified sources)
4. [BCM README](README.md), [BCM Architecture](architecture.md), [BCM Working Concept](working-concept.md), [BCM Requirements Trace](requirements-trace.md) - accessed 2026-12-26 (canonical ECU IDs and interfaces)
5. [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md), [SWC-BCM-DOOR](swcs/SWC-BCM-DOOR.md), [SWC-BCM-WIPER](swcs/SWC-BCM-WIPER.md), [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md), [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md) - accessed 2026-12-26 (canonical `REQ-BCM-*` and scenario IDs)
6. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard)
7. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard)
8. [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard)
9. [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25/26 (Standard)
10. [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 17987 / LIN standards](https://lin-cia.org/standards) - accessed 2026-12-25 (Standard)
11. [ISO 24089:2023](https://www.iso.org/standard/77796.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25 (Standard)
12. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R48 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60) - accessed 2026-12-25 (Standard)
13. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR E2E Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [AUTOSAR Dcm](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AUTOSAR EcuM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf), [AUTOSAR WdgM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25 (Standard)
14. [Infineon AURIX TC3xx](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), [Vector MICROSAR Classic](https://www.vector.com/en/product/microsar-classic/) - accessed 2026-12-25 (Vendor claim)
15. [MISRA](https://www.misra.org.uk/), [CERT C](https://www.cert.org/secure-coding/) - accessed 2026-12-26 (Standard)
16. [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart.html), [Mermaid state diagram syntax](https://mermaid.js.org/syntax/stateDiagram.html), [GitHub diagram docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) - accessed 2026-12-25 (Verified)

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
