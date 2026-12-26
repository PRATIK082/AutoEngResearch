# Level Chain - Body Domain Roll-Up (DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific architecture)  
**Owner:** Body domain architect (with BCM, door module, seat module, lighting driver and zone controller owners)  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-BODY-SYS-001` (Functional / Algorithmic), `CH-BODY-SYS-002` (Safety), `CH-BODY-SYS-003` (Non-Functional / Interface), `CH-BODY-SYS-004` (Hardware and Domain)  
**Canonical anchors:** `StR-BODY-*`, `REQ-BODY-SYS-001` to `REQ-BODY-SYS-030`, `REQ-BODY-EXT-011`, `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-CLI-001`, `REQ-BODY-WIP-002`, `REQ-BODY-MIR-001`, `REQ-BODY-INT-001`, `REQ-BODY-ACC-001`, `REQ-BCM-*`, `REQ-DDM-*`, `SWC-BCM-*`, `SWC-DDM-*`, `SWC-SEAT-*`, `SWC-LIGHT-*`, `SWC-ZC-*`  
**Normative basis:** [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025); [Body domain README](README.md), [Scope and boundaries](01-scope.md), [ECUs and components](02-ecus-and-components.md), [Requirements catalogue](04-requirements/requirements-catalogue.md), [Traceability matrix](../../04-requirements/traceability-matrix.md)

## 1. Feature scope and assumptions

This roll-up links OEM and vehicle-level body intent down to module design and code-level constructs for all nine body functions (exterior lighting, doors, windows, mirrors, seats, climate, wipers, access/security and interior lighting) and the five body ECU families (BCM, door module, seat module, lighting driver and zone controller). It is a domain-level aggregation: the authoritative requirement text stays in the owning function pages, the [requirements catalogue](04-requirements/requirements-catalogue.md) and the ECU folders; chain IDs here are additive and never renumber existing IDs. Operational states mirror `REQ-BODY-SYS-001` (OFF, ACC, RUN, CRANK, SLEEP, WAKE) plus degraded and safe actuator states.

**ASIL and value discipline:** all ASIL allocations are draft assumptions pending the OEM HARA (`REQ-BODY-SYS-024`), with a baseline ASIL B inherited from protected signal paths (`REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`) up to ASIL D where a decomposed or inherited safety goal applies *(assumption)*. Timing, FTTI, quiescent-current, task-period, WCET, RAM/ROM, DTC event names and pin/current thresholds are *(illustrative)* unless fixed by a cited standard clause (for example UN R48 Annex 13 2 s auto low-beam activation, FMVSS No. 118 / UN R21 100 N anti-pinch force, ISO 14229-2 P2 = 50 ms and P2* = 5000 ms, ISO 16750-2 code C 9 V to 16 V). Per the repository convention in `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs; both are reported with their ASPICE 4.1 mapping so no process claim contradicts ASPICE. Non-goals: chassis braking and stability control, ADAS perception/planning, powertrain propulsion and HV thermal management, RF/UWB key-fob hardware, and OTA campaign backend ownership (see [01-scope.md](01-scope.md)).

**Child level-chain links (planned, not yet present in this worktree):** feature chains live under `book/02-domains/body/09-level-chains/*.md` and ECU chains under `ecus/<ecu>/level-chain.md`. Paths are given as inline code to avoid broken relative links until those files are created; the canonical anchors below are the authoritative IDs already in the repository.

| Scope | Planned level-chain path | Status | Canonical anchors |
|---|---|---|---|
| Exterior lighting | `book/02-domains/body/09-level-chains/exterior-lighting.md` | Planned | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BODY-EXT-013`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM` |
| Doors and closures | `book/02-domains/body/09-level-chains/door-control.md` | Planned | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-005`, `REQ-BCM-DOOR-001`, `SWC-DDM-LOCK` |
| Windows and sunroof | `book/02-domains/body/09-level-chains/window-control.md` | Planned | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `REQ-DDM-WIN-001`, `SWC-DDM-WIN` |
| Mirrors | `book/02-domains/body/09-level-chains/mirror-control.md` | Planned | `REQ-BODY-MIR-001`, `REQ-BODY-MIR-003`, `REQ-DDM-MIR-001`, `SWC-DDM-MIR` |
| Seats and comfort | `book/02-domains/body/09-level-chains/seat-comfort.md` | Planned | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-011`, `SWC-SEAT-POS` |
| Climate control | `book/02-domains/body/09-level-chains/climate-control.md` | Planned | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BCM-PWR-001`, `SWC-SEAT-HVAC` |
| Wipers and washers | `book/02-domains/body/09-level-chains/wiper-and-washer.md` | Planned | `REQ-BODY-WIP-001`, `REQ-BODY-WIP-002`, `REQ-BCM-WIPER-001`, `SWC-BCM-WIPER` |
| Access and security | `book/02-domains/body/09-level-chains/access-and-security.md` | Planned | `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`, `REQ-BODY-SYS-017`, `SWC-BCM-DOOR` |
| Interior lighting | `book/02-domains/body/09-level-chains/interior-lighting.md` | Planned | `REQ-BODY-INT-001`, `REQ-BODY-INT-004`, `REQ-BODY-INT-005`, `SWC-BCM-LIGHT` |
| BCM ECU chain | `ecus/bcm/level-chain.md` | Planned | `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-001`, `REQ-BCM-PWR-001`, `SWC-BCM-PWR` |
| Door module ECU chain | `ecus/door-module/level-chain.md` | Planned | `REQ-DDM-LOCK-011`, `REQ-DDM-WIN-001`, `REQ-DDM-MIR-001`, `SWC-DDM-WIN` |
| Seat module ECU chain | `ecus/seat-module/level-chain.md` | Planned | `REQ-BODY-SEAT-003`, `SWC-SEAT-MEM`, `SWC-SEAT-OCC`, `SWC-SEAT-POS` |
| Lighting driver ECU chain | `ecus/lighting-driver/level-chain.md` | Planned | `REQ-BODY-EXT-013`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-DIAG` |
| Zone controller ECU chain | `ecus/zone-controller/level-chain.md` | Planned | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` |

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-BODY-001 | DOM | OEM feature policy shall coordinate one body power mode and deterministic sleep/wake across all body functions and ECUs, with cross-domain interfaces to powertrain, chassis, ADAS, infotainment and connectivity *(assumption)*. | Prevents conflicting actuator and network states across the domain. | QM / High | `StR-BODY-PWR-003`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023` | Architecture review, HIL power-mode test | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| DOM-BODY-002 | DOM | Mandatory exterior lighting shall meet UN R48 Annex 13 automatic dipped-beam thresholds (ON <= 2 s below 1000 lux; OFF after > 5 s and <= 300 s above 7000 lux; Standard) and UN R121 telltale rules. | Statutory visibility and driver-information obligations. | QM regulatory / High | `StR-BODY-EXT-001`, `StR-BODY-EXT-003`, `REQ-BODY-EXT-011`, `REQ-BODY-SYS-028` | Regulation review, vehicle photometric and telltale test | `SCN-BODY-EXT-012`, `SCN-BODY-SYS-028` |
| DOM-BODY-003 | DOM | Powered windows, sunroofs and powered seats shall stop and reverse or inhibit motion before the 100 N closing-force compliance limit under FMVSS No. 118 clause S5 and UN R21 paragraph 5.8 (Standard; test rods and reopening distances differ by jurisdiction). | Occupant pinch and trapping protection. | ASIL A/B candidate *(assumption)* / Critical | `StR-BODY-WIN-001`, `StR-BODY-SEAT-003`, `REQ-BODY-WIN-002`, `REQ-BODY-SEAT-003` | Homologation test, HIL force-ramp injection | `SCN-BODY-WIN-001`, `SCN-BODY-SEAT-001` |
| DOM-BODY-004 | DOM | Access and immobilizer functions shall prevent unauthorised entry and use under UN R116 and shall follow TARA-driven cybersecurity controls per ISO/SAE 21434 and UN R155 *(Standard for regulations; assumption for ECU allocation)*. | Theft protection and CSMS obligations for external interfaces. | QM security-relevant / High | `StR-BODY-ACCESS-002`, `StR-BODY-ACCESS-003`, `StR-BODY-ACCESS-005`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-017` | TARA review, penetration test, vehicle key-range test | `SCN-BODY-DOOR-021`, `SCN-BODY-SYS-016` |
| DOM-BODY-005 | DOM | Body ECUs shall operate over the 12 V supply and climatic envelope defined by ISO 16750-2 code C (9 V to 16 V) and ISO 16750-4 code C (-40 degC to +65 degC) or E (-40 degC to +75 degC) by mounting location, with UN R10 EMC compliance *(Standard; code selection is an assumption)*. | Environmental robustness across vehicle lifetime. | QM / High | `StR-BODY-PWR-002`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-010`, `REQ-BODY-SYS-011` | Bench electrical/climatic/EMC test per standard clause | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-010`, `SCN-BODY-SYS-011` |
| DOM-BODY-006 | DOM | Body software updates shall be gated by standstill, supply and authenticity conditions per UN R156 and ISO 24089, and body diagnostic services shall preserve ISO 14229-1 conformance *(Standard; body ECU split is an assumption)*. | Safe update and serviceability across the domain. | QM / Medium | `StR-BODY-PWR-004`, `StR-BODY-PWR-005`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-030` | Update campaign test, UDS conformance test | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-030` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-BODY-001 | SWE.1 / SWE.3 | Derive and distribute one body power mode (OFF, ACC, RUN, CRANK, SLEEP, WAKE), debounce wake sources and release network requests deterministically before sleep *(thresholds illustrative)*. | Single authoritative mode avoids conflicting body outputs. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BCM-PWR-001`, `SWC-BCM-PWR` | SIL state-machine test, HIL sleep/wake test | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003` |
| ALG-BODY-002 | SWE.1 / SWE.3 | Compare filtered rain/light sensor illuminance against hysteresis thresholds and switch low beam within 300 ms *(illustrative; inside the 2 s UN R48 limit)*, with manual switch override always authoritative. | Avoids lamp chatter and satisfies automatic light control. | QM / High | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM` | HIL sensor ramp, vehicle lux test | `SCN-BODY-EXT-012` |
| ALG-BODY-003 | SWE.1 / SWE.3 | Run walk-away locking after all key fobs leave the interior zone and all closures are closed for 2 s *(illustrative)*, cancelling the timer on any door, hood or luggage ajar input. | Prevents lock-in and false lock-out. | QM / High | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `REQ-BCM-DOOR-001`, `SWC-BCM-DOOR` | HIL timer and ajar-injection test, vehicle test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| ALG-BODY-004 | SWE.1 / SWE.3 | Monitor window motor current and Hall position in the 4 mm to 200 mm closing zone; stop and reverse before 100 N *(Standard)* with a reaction time of 100 ms *(illustrative)*, and inhibit auto-close when normalisation is invalid. | Pinch protection with validated position reference. | ASIL A/B *(assumption)* / Critical | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `REQ-DDM-WIN-001`, `SWC-DDM-WIN` | HIL obstacle injection, bench current-ramp and reversal test | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002` |
| ALG-BODY-005 | SWE.1 / SWE.3 | Apply mirror fold jam cut-off within 500 ms *(illustrative)*, seat anti-pinch current reversal and memory-recall interlocks, including easy-entry and occupant-detection plausibility *(thresholds illustrative)*. | Protects occupants and actuators during powered motion. | ASIL A/B candidate for seat anti-pinch *(assumption)*; QM mirror / High | `REQ-BODY-MIR-003`, `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-005`, `SWC-DDM-MIR`, `SWC-SEAT-POS` | HIL jam/stall injection, memory power-cycle test | `SCN-BODY-MIR-003`, `SCN-BODY-SEAT-003` |
| ALG-BODY-006 | SWE.1 / SWE.3 | Regulate cabin temperature in AUTO mode, enter Defrost within 1 s *(illustrative)*, and schedule rain-sensing intermittent and wash-wipe cycles with park-position supervision *(illustrative timings)*. | Visibility and comfort control with deterministic wiper parking. | QM / High | `REQ-BODY-CLI-001`, `REQ-BODY-CLI-004`, `REQ-BODY-WIP-002`, `REQ-BODY-WIP-003`, `REQ-BCM-WIPER-001`, `SWC-BCM-WIPER` | HIL climate and wiper cycle test, vehicle defrost test | `SCN-BODY-CLI-001`, `SCN-BODY-WIP-004` |
| ALG-BODY-007 | SWE.1 / SWE.3 | Fade interior courtesy and ambient lamps in calibrated steps and switch all courtesy/reading lamps off after the battery-rundown timeout with ignition OFF *(timeout illustrative)*. | Prevents glare, battery drain and night-time distraction. | QM / Medium | `REQ-BODY-INT-002`, `REQ-BODY-INT-004`, `REQ-BODY-INT-005`, `SWC-BCM-LIGHT` | Bench dimming ramp, HIL rundown-timer test | `SCN-BODY-INT-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-BODY-001 | SYS.1 / SYS.2 | Apply every commanded power-mode transition to all body ECUs within 200 ms *(illustrative)*; enter sleep after 5 s of NO_COMMUNICATION within 1 s *(illustrative)*, including LIN go-to-sleep. | Bounded propagation and parking battery protection. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-023` | HIL transition timing, LIN bus sleep trace | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| NFR-BODY-002 | SYS.2 / SWE.1 | Restore non-volatile configuration before first actuation and accept network commands within 100 ms of a valid wake event *(illustrative)*. | Driver-perceived responsiveness after unlock. | QM / High | `REQ-BODY-SYS-003`, `REQ-BCM-PWR-002`, `SWC-BCM-PWR` | HIL wake-source matrix, NvM power-cycle test | `SCN-BODY-SYS-003` |
| NFR-BODY-003 | SYS.2 / HWE | Quiescent current <= 100 uA per body ECU at 12 V and 23 degC and <= 50 mA for the body domain after 30 min settling *(all illustrative)*; CAN partial networking shall suppress false wakes. | Parked battery endurance. | QM / High | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `StR-BODY-PWR-001` | Bench quiescent-current measurement, HIL partial-networking test | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-005` |
| NFR-BODY-004 | SYS.1 / SYS.2 | End-to-end response targets: auto low beam 300 ms *(illustrative; <= 2 s UN R48)*, window anti-pinch reversal 100 ms *(illustrative)*, walk-away lock 2 s *(illustrative)*, cold-crank resume 500 ms *(illustrative)*. | Allocates observable vehicle timing to ECUs and networks. | ASIL B baseline *(assumption)* / High | `REQ-BODY-EXT-011`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-008` | HIL timing measurement, vehicle transient test | `SCN-BODY-EXT-012`, `SCN-BODY-WIN-001`, `SCN-BODY-SYS-008` |
| NFR-BODY-005 | SWE.1 / SWE.3 | Execute body coordination runnables in a 10 ms OS task with WCET <= 300 us, RAM <= 8 KB and ROM <= 128 KB per ECU *(all illustrative)*; no dynamic allocation. | Deterministic mixed-criticality execution with FFI. | ASIL B baseline *(assumption)* / High | `REQ-BODY-SYS-026`, `SWC-BCM-PWR`, `SWC-DDM-WIN`, `SWC-ZC-GATEWAY` | WCET measurement, linker-map review, timing trace | `SCN-BODY-SYS-026` |
| NFR-BODY-006 | SYS.2 / SWE.1 | Diagnostic response within P2Server = 50 ms or P2*Server = 5000 ms with response pending 0x78 per ISO 14229-2 (Standard); bus-off recovery per AUTOSAR CanSM fast then slow strategy. | Service timing and network availability. | QM / Medium | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-022` | UDS timing test, CAN bus-off injection | `SCN-BODY-SYS-015`, `SCN-BODY-SYS-022` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-BODY-001 | SYS.2 / HWE | CAN FD backbone per ISO 11898-1/2 links zone controller, BCM, door and seat modules; LIN sub-buses per ISO 17987 link lighting drivers, rain/light sensor, HVAC panel and switch panels *(topology assumption)*. | Standardised physical and data-link carriers for body signals. | QM / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-011` | Bus load and timing analysis, HIL frame trace | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-023` |
| IF-BODY-002 | SYS.2 / SWE.1 | Protect every safety-allocated body signal with AUTOSAR E2E profile P01 (CRC, sequence counter, data ID); receiver shall evaluate E2E status before actuation and report a Dem event on mismatch *(profile illustrative)*. | Detects corruption, loss, delay and replay on ASIL signal paths. | ASIL B baseline, inherits up to D *(assumption)* / Critical | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-WIN-002` | AUTOSAR E2E fault injection, CRC/counter/replay test | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-026` |
| IF-BODY-003 | SWE.1 / SWE.2 | Apply signal timeout and invalid-value substitution per interface specification, release CAN network within 500 ms *(illustrative)* after last local request, and enter defined safe output on bus-off. | Prevents stale-command actuation and network hang. | QM with safety interface / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023` | Timeout injection, bus-off recovery test | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-022` |
| IF-BODY-004 | SYS.2 / SWE.2 | Support ISO 14229-1 UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x28, 0x2E, 0x31 and 0x3E over DoCAN, UDSonLIN and DoIP via the zone controller, with DTC status, snapshot and healing. | Uniform service and diagnostics access across body ECUs. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-029` | UDS conformance suite, DTC healing test | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` |
| IF-BODY-005 | SWE.2 / SWE.3 | Expose RTE/VFB ports `Rte_Read_*` and `Rte_Write_*` for switch, sensor, mode and actuator commands across `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-WIPER`, `SWC-DDM-WIN`, `SWC-SEAT-POS`, `SWC-LIGHT-BEAM` and `SWC-ZC-GATEWAY` *(port names illustrative)*. | Isolates application SWCs from BSW and ECU hardware. | ASIL B / QM mixed *(assumption)* / High | `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-DDM-WIN`, `SWC-SEAT-POS`, `SWC-LIGHT-BEAM`, `SWC-ZC-GATEWAY` | RTE integration test, interface audit | `SCN-BODY-SYS-026` |
| IF-BODY-006 | SYS.2 / HWE | Zone controller terminates CAN FD and LIN segments and routes SOME/IP and DoIP over Automotive Ethernet to the central gateway/HPC; hardwire wake and disable lines bypass software for safe-state paths *(split assumption)*. | Zonal consolidation while preserving independent safety paths. | QM with ASIL B allocation *(assumption)* / High | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-030`, `SWC-ZC-POWER`, `SWC-ZC-GATEWAY` | Gateway routing test, hardwire inhibit bench test | `SCN-BODY-SYS-027`, `SCN-BODY-SYS-030` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-BODY-001 | SYS.1 | **Safety Goal:** prevent unintended window, sunroof, door, seat, mirror or wiper motion and unintended unlocking, and ensure anti-pinch reversal before 100 N; FTTI <= 100 ms *(illustrative)*; safe state = affected H-bridge high-Z and outputs held. | HARA baseline for crushing, trapping and unintended opening hazards; final ASIL requires OEM HARA. | ASIL B baseline; inherits protected signal ASIL up to D *(assumption)* / Critical | `StR-BODY-WIN-001`, `StR-BODY-SEAT-003`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027` | HARA, FTA and FMEA review, vehicle fault injection | `SCN-BODY-WIN-001`, `SCN-BODY-SYS-027` |
| SF-BODY-002 | SYS.1 | Preserve mandatory lighting and telltale behaviour and driver notification on degraded body functions; automatic low beam ON <= 2 s below 1000 lux (UN R48 Annex 13, Standard) and telltale lamp-check at power-on. | Regulatory visibility and UN R121 information duties remain in degraded modes. | QM regulatory / High | `StR-BODY-EXT-003`, `REQ-BODY-SYS-028`, `REQ-BODY-EXT-013` | Regulation review, lamp-out and telltale fault injection | `SCN-BODY-EXT-021`, `SCN-BODY-SYS-028` |
| SF-BODY-003 | SYS.2 | **TSR:** use E2E-protected redundant position/speed plausibility, current-based obstacle detection and an independent hardware-disable H-bridge gate; decompose ASIL only per ISO 26262-9 clause 5 and demonstrate FFI in mixed-criticality ECUs. | Single-fault tolerance and independence for the ASIL actuator path. | ASIL B(D) + ASIL B(D) *(illustrative decomposition)* / Critical | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | HIL fault injection, FTA, ASIL decomposition and FFI audit | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-025`, `SCN-BODY-SYS-026` |
| SF-BODY-004 | SWE.1 | **SSR:** check AUTOSAR E2E CRC/counter and signal timeout on every safety-relevant body input, cross-check Hall position against motor current and supply voltage validity, and substitute safe default before actuation. | Blocks corrupted or implausible sensor and bus data at the software boundary. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-WIN-002`, `REQ-BODY-SEAT-003` | SIL fault injection, E2E conformance and plausibility test | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| SF-BODY-005 | SWE.3 | Execute `BodySafetyMonitor_Runnable()` before `BodyActuation_Runnable()`; on E2E, plausibility or WdgM fault force `BODY_STATE_SAFE`, de-energise outputs and report Dem event `EVENT_BODY_ACT_INHIBIT` *(illustrative)*. | Deterministic safety gate ahead of application actuation logic. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `SWC-DDM-WIN`, `SWC-BCM-PWR` | SIL integration fault injection, WdgM checkpoint test | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-027` |
| SF-BODY-006 | SWE.4 | Store every safety-related actuator enable as dual-inverted bytes (0xAAU and 0x55U, *(illustrative)*), require complementarity before GPIO/H-bridge enable, and keep the safety path free of dynamic allocation and unbounded loops. | Detects single-bit and stuck-at corruption of enables per MISRA C:2025 / CERT C practice. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029` | Static analysis, bit-flip and stuck-at fault injection | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-027` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-BODY-001 | HWE.1 / HWE.2 | Provide H-bridge motor stages with current-sense shunt and Hall inputs plus an independent hardware inhibit gate for window, sunroof, door, seat, mirror and wiper actuators *(illustrative pin/current allocation)*. | Enables current-based anti-pinch and a software-independent safe-state path. | ASIL A/B candidate *(assumption)* / Critical | `REQ-BODY-WIN-002`, `REQ-BODY-SEAT-003`, `REQ-BODY-SYS-027`, `REQ-DDM-WIN-001` | Bench current ramp, stall, inhibit and open-load test | `SCN-BODY-WIN-001`, `SCN-BODY-SYS-027` |
| HWE-BODY-002 | HWE.1 / HWE.2 | Use smart high-side/low-side switches and LED driver ICs with PWM dimming, open-load, short-circuit and thermal diagnostics, for example ON Semiconductor NCV7755 *(Vendor claim; see Reality Cross-Check)*. | Drives exterior and interior lamps and detects lamp-out telltale conditions. | QM / High | `REQ-BODY-EXT-013`, `REQ-BODY-INT-005`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG` | Bench load fault injection, thermal cycling | `SCN-BODY-EXT-021`, `SCN-BODY-INT-005` |
| HWE-BODY-003 | HWE.2 | Terminate rain/light sensor, latch switches, HVAC panel and switch panels on ISO 17987 LIN sub-buses with single-master scheduling and wake-up/go-to-sleep support *(topology assumption)*. | Cost-effective sensor and HMI connectivity with deterministic sleep. | QM / Medium | `REQ-BODY-EXT-011`, `REQ-BODY-WIP-002`, `REQ-BODY-CLI-002`, `REQ-BODY-DOOR-003` | LIN conformance test, sensor plausibility bench | `SCN-BODY-EXT-012`, `SCN-BODY-CLI-001` |
| HWE-BODY-004 | HWE.3 | Survive ISO 16750-2 code C 9 V to 16 V operation, cold-crank, load dump, overvoltage and reverse polarity with defined reset behaviour, hardware watchdog and supply monitor; meet ISO 16750-4 temperature codes and UN R10 EMC *(Standard; code selection assumption)*. | Prevents undefined actuator states during supply transients. | QM with safety interface / High | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`, `REQ-BODY-SYS-009`, `REQ-BODY-SYS-010`, `REQ-BODY-SYS-011` | ISO 16750-2/-4 lab test, EMC chamber, supply-dip HIL | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008`, `SCN-BODY-SYS-009` |
| HWE-BODY-005 | HWE.1 / HWE.3 | Zone controller shall provide CAN FD/LIN transceivers, Automotive Ethernet PHY, eFuse/smart power switches, local wake lines and a hardware safe-state power_distribution path with quiescent-current control *(illustrative hardware)*. | Central zonal power and sleep/wake authority with independent cut-off. | QM; ASIL B if safety routing allocated *(assumption)* / High | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`, `SWC-ZC-POWER` | Bench power switching, quiescent-current and wake-matrix test | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003`, `SCN-BODY-SYS-005` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-BODY-001 | SYS.1 | Provide customer-visible vehicle functions for exterior and interior lighting, doors, windows, mirrors, seats, climate, wipers and access/security with one coordinated power mode across all body ECUs. | Vehicle-level intent for the nine body functions. | QM baseline / High | `StR-BODY-PWR-003`, `StR-BODY-EXT-001`, `StR-BODY-WIN-001`, `StR-BODY-ACCESS-003`, `REQ-BODY-SYS-001` | Vehicle function test, HIL domain test | `SCN-BODY-SYS-001`, `SCN-BODY-EXT-011`, `SCN-BODY-WIN-001` |
| SYS1-BODY-002 | SYS.1 | Prevent unintended body actuator motion and unlocking and enforce anti-pinch reversal before 100 N (Standard); assign and verify safety goals by HARA. | Top-level ISO 26262 safety goals for the body item. | ASIL B baseline up to D *(assumption)* / Critical | `StR-BODY-WIN-001`, `StR-BODY-SEAT-003`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027` | HARA review, FTA, FMEA, vehicle fault injection | `SCN-BODY-WIN-001`, `SCN-BODY-SYS-027` |
| SYS1-BODY-003 | SYS.1 | Achieve deterministic sleep entry, selective CAN partial networking and wake response/restoration after door handle, key fob, wake frame, ignition or charging events *(timings illustrative)*. | Parked battery endurance with immediate driver response. | QM / High | `StR-BODY-PWR-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004` | Vehicle sleep/wake test, HIL partial-networking test | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003`, `SCN-BODY-SYS-004` |
| SYS1-BODY-004 | SYS.1 | Meet regulatory lighting and telltale duties, resist unauthorised access, and accept OTA software updates only under verified safe standstill and supply conditions. | Regulatory, security and update compliance at vehicle level. | QM regulatory / High | `StR-BODY-EXT-003`, `StR-BODY-ACCESS-005`, `StR-BODY-PWR-005`, `REQ-BODY-SYS-028`, `REQ-BODY-SYS-030` | Type-approval review, TARA, OTA campaign test | `SCN-BODY-SYS-016`, `SCN-BODY-SYS-028`, `SCN-BODY-SYS-030` |
| SYS2-BODY-001 | SYS.2 | Allocate exterior/interior lighting, access coordination, wipers, power-mode coordination, LIN command and diagnostics to the BCM with Classic AUTOSAR SWC partitioning; retain hardwired latch and wake paths. | Central body logic and LIN master ownership. | QM; ASIL B where allocated *(assumption)* / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-001`, `REQ-BCM-WIPER-001`, `REQ-BCM-PWR-001`, `REQ-BCM-DIAG-001`, `SWC-BCM-PWR` | HIL BCM test, architecture review | `SCN-BODY-SYS-001`, `SCN-BODY-EXT-012` |
| SYS2-BODY-002 | SYS.2 | Allocate central locking, window and mirror actuation, latch/ajar acquisition and local anti-pinch to the four door modules with H-bridge current sensing and Hall feedback. | Places closed-loop pinch control close to the motor. | ASIL A/B candidate *(assumption)* / Critical | `REQ-DDM-LOCK-011`, `REQ-DDM-WIN-001`, `REQ-DDM-MIR-001`, `REQ-DDM-DIAG-001`, `SWC-DDM-WIN` | HIL door module anti-pinch and lock test | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-001` |
| SYS2-BODY-003 | SYS.2 | Allocate seat position, memory and comfort loads to the seat module, and lamp power switching and diagnostics to the lighting driver ECU, with shared power and thermal supervision. | Distributes high-current loads and local diagnostics. | QM; ASIL A/B seat anti-pinch candidate *(assumption)* / High | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-005`, `REQ-BODY-EXT-013`, `SWC-SEAT-POS`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG` | Bench seat motor and lamp-load fault test | `SCN-BODY-SEAT-001`, `SCN-BODY-EXT-021` |
| SYS2-BODY-004 | SYS.2 | Allocate CAN FD/LIN termination, Ethernet gatewaying, local power switching, coordinated sleep/wake and OTA distribution to the zone controller, sharing the boundary with platform E/E ownership. | Zonal aggregation and service-oriented backbone interface. | QM; ASIL B routing *(assumption)* / High | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | HIL gateway and network-management test | `SCN-BODY-SYS-023`, `SCN-BODY-SYS-030` |
| SYS2-BODY-005 | SYS.2 | Allocate E2E protection, signal timeout, FFI partitioning, safe-state de-energisation, UDS diagnostics and checksummed variant coding across BCM, door, seat, lighting driver and zone controller. | Cross-cutting system properties required by every body feature. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029` | System FMEA, HIL fault injection, UDS/coding test | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-026`, `SCN-BODY-SYS-029` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-BODY-001 | SWE.1 | Specify BCM software requirements for automatic and manual lighting, interior dimming, central locking coordination, wiper modes and power-mode state handling *(numeric targets illustrative unless regulatory)*. | Direct software decomposition of BCM-allocated SYS.2 requirements. | QM; ASIL B where allocated *(assumption)* / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-DOOR-001`, `REQ-BCM-WIPER-001`, `REQ-BCM-PWR-001`, `REQ-BODY-EXT-011` | SIL requirements-based test, inspection | `SCN-BODY-EXT-012`, `SCN-BODY-WIP-004` |
| SWE1-BODY-002 | SWE.1 | Specify door-module software requirements for authenticated lock commands, window one-touch and anti-pinch reversal, mirror fold jam cut-off and local diagnostics. | Software-level statement of door-local closed-loop behaviour. | ASIL A/B candidate *(assumption)* / Critical | `REQ-DDM-LOCK-011`, `REQ-DDM-WIN-001`, `REQ-DDM-MIR-001`, `REQ-DDM-DIAG-001`, `REQ-BODY-WIN-002` | SIL unit and integration test | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-001` |
| SWE1-BODY-003 | SWE.1 | Specify seat-module, climate and lighting-driver software requirements including seat memory integrity, defrost/demist, lamp PWM dimming and open-load DTC reporting. | Completes SWE.1 coverage for remaining body ECUs and functions. | QM; ASIL A/B seat anti-pinch *(assumption)* / High | `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-004`, `REQ-BODY-CLI-001`, `REQ-BODY-EXT-013`, `SWC-SEAT-MEM`, `SWC-LIGHT-DIAG` | SIL test, bench load-fault test | `SCN-BODY-SEAT-001`, `SCN-BODY-CLI-001` |
| SWE1-BODY-004 | SWE.1 | **SSR:** validate E2E CRC/counter, signal reception timing and Hall/current plausibility before any body actuation; emit Dem event and force safe default on invalid input *(event names illustrative)*. | Software safety requirements for bus and sensor faults. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | SIL fault injection, E2E conformance test | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| SWE2-BODY-001 | SWE.2 | Partition AUTOSAR Classic software into `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-DIAG`, `SWC-DDM-WIN`, `SWC-DDM-LOCK`, `SWC-DDM-MIR`, `SWC-SEAT-POS`, `SWC-LIGHT-BEAM` and `SWC-LIGHT-DIAG` over RTE/VFB with BSW Com/E2E/Dem/Dcm/NvM/EcuM/BswM/WdgM and MCAL drivers. | Establishes SWC boundaries, ASIL/QM partitioning and reusable BSW services. | ASIL B / QM mixed *(assumption)* / High | `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-DDM-WIN`, `SWC-SEAT-POS`, `SWC-LIGHT-BEAM`, `REQ-BODY-SYS-026` | RTE integration test, architecture and FFI audit | `SCN-BODY-SYS-026` |
| SWE2-BODY-002 | SWE.2 | Coexist Classic ECUs with Adaptive AUTOSAR services at the zone controller/HPC boundary: Classic gateway handles CAN FD/LIN NM and safe-state I/O, while Adaptive ara::com/SOME/IP and UCM host service routing and OTA orchestration *(split assumption)*. | Supports zonal service-oriented features without relaxing real-time Classic control. | QM; ASIL B gateway allocation *(assumption)* / High | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `SWC-ZC-GATEWAY`, `SWC-ZC-UPDATE` | Integration test across Classic/Adaptive boundary, OTA gating test | `SCN-BODY-SYS-023`, `SCN-BODY-SYS-030` |
| SWE3-BODY-001 | SWE.3 | Define module contracts for `BodyPowerMgr_Runnable`, `BodyLightCtrl_Runnable`, `BodyAntiPinch_Runnable`, `BodySafetyMonitor_Runnable` and `BodyDiagAdapter_Runnable`: 10 ms task, explicit ports, internal state and error codes *(illustrative)*. | Detailed design of nominal body functional and algorithmic paths. | ASIL B baseline up to D *(assumption)* / High | `REQ-BODY-SYS-001`, `REQ-BODY-WIN-002`, `REQ-BODY-EXT-011`, `SWC-BCM-PWR`, `SWC-DDM-WIN` | Unit test, state-machine coverage, interface review | `SCN-BODY-SYS-001`, `SCN-BODY-WIN-001` |
| SWE3-BODY-002 | SWE.3 | Sequence `BodySafetyMonitor_Runnable()` ahead of every actuation runnable; on any E2E, timeout, plausibility or dual-inverted enable fault transition to `BODY_STATE_SAFE`, gate hardware inhibit and report Dem status. | Guarantees a deterministic safety gate in module design. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `SWC-DDM-WIN`, `SWC-BCM-PWR` | SIL integration fault injection, WdgM checkpoint test | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-027` |
| SWE4-BODY-001 | SWE.4 | Implement safety-related body units with static allocation only, bounded loops, explicit initialisation, CONST flash lookup tables and dual-inverted enable bytes per MISRA C:2025 / CERT C *(assumption)*. | Eliminates heap nondeterminism and detects enable corruption. | ASIL B baseline up to D *(assumption)* / Critical | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029` | Static analysis, MC/DC unit test, linker-map review | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-029` |
| SWE4-BODY-002 | SWE.4 | Place `E2E_P01Check()` and timeout checks ahead of `Rte_Write_*` actuation calls, report `Dem_SetEventStatus()` on failure, and verify checksummed NvM coding before applying variant configuration *(event and port names illustrative)*. | Code-level realisation of communication, diagnostic and coding guards. | ASIL B / QM *(assumption)* / High | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | Static analysis, fault injection, NvM corrupt-data test | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-029` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-BODY-001 | SYS.2 / SWE.1 | Perform ISO/SAE 21434 TARA for every body ECU with external interfaces (RF/keyless receiver, BLE, digital key, telematics, diagnostics, OTA) and implement the resulting risk treatments under a CSMS per UN R155 *(Standard for process)*. | Cybersecurity lifecycle and R155 type-approval context; an ECU is not R155 certified by itself. | Security / High | `StR-BODY-ACCESS-005`, `REQ-BODY-SYS-016` | TARA review, CSMS audit, penetration test | `SCN-BODY-SYS-016` |
| SEC-BODY-002 | SYS.2 / SWE.1 | Authenticate and check freshness of remote lock, unlock, opening, start-authorisation and lighting commands with rolling counter and replay rejection before execution. | Blocks replay, relay and spoofed access commands. | Security / High | `StR-BODY-ACCESS-002`, `REQ-BODY-SYS-017`, `REQ-BODY-DOOR-011`, `REQ-BODY-DOOR-012` | Bus fuzzing, replay injection, key-range test | `SCN-BODY-SYS-017`, `SCN-BODY-DOOR-021` |
| SEC-BODY-003 | SYS.2 / SWE.1 | Require UDS SecurityAccess (0x27) or Authentication (0x29) before configuration writes, coding changes or actuator override routines, with session timeouts and lockout after repeated failures. | Protects diagnostic actuator surfaces from misuse. | Security with safety interface / High | `StR-BODY-ACCESS-005`, `REQ-BODY-SYS-014`, `REQ-BCM-DIAG-001`, `REQ-DDM-DIAG-001` | UDS fuzzing, auth bypass test | `SCN-BODY-SYS-014` |
| SEC-BODY-004 | SYS.2 / HWE | Verify boot integrity and update-package authenticity, protect debug and programming interfaces in series production, and store keys in secure hardware with pairing, revocation and replacement support. | Prevents persistent compromise and enables key lifecycle management. | Security / High | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-019`, `REQ-BODY-ACC-001`, `StR-BODY-ACCESS-005` | Secure boot test, key revocation test, hardware audit | `SCN-BODY-SYS-018`, `SCN-BODY-ACC-002` |
| SEC-BODY-005 | SYS.2 / SWE.2 | Permit body ECU OTA activation only at verified safe standstill and sufficient supply voltage, with signature verification, rollback and security-event logging across the zone-controller distribution path. | UN R156 / ISO 24089 safe update and recovery constraints. | Security / High | `StR-BODY-PWR-005`, `REQ-BODY-SYS-030`, `SWC-ZC-UPDATE` | Interrupted-update test, signature rejection, audit log review | `SCN-BODY-SYS-030` |

## Level chains

Chain record index: `CH-BODY-SYS-001` (Functional / Algorithmic Chain), `CH-BODY-SYS-002` (Safety Chain), `CH-BODY-SYS-003` (Non-Functional / Interface Chain), `CH-BODY-SYS-004` (Hardware and Domain Chain). Each row is a roll-up of the planned function and ECU chains listed in section 1.

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-BODY-SYS-001 | Record | Chain record for body-domain functional and algorithmic decomposition across nine functions and five ECUs | `REQ-BODY-SYS-001`, `REQ-BODY-EXT-011`, `REQ-BODY-WIN-002` | Bidirectional trace review |
| SYS.1 | SYS1-BODY-001 | Deliver lighting, doors, windows, mirrors, seats, climate, wipers, access/security and interior lighting under one coordinated body power mode. | `REQ-BODY-SYS-001`, `StR-BODY-PWR-003` | Vehicle function test, HIL domain test |
| SYS.2 | SYS2-BODY-001 | Allocate lighting, access coordination, wipers and power mode to BCM, pinch and lock control to door modules, comfort loads to seat module, lamp power to lighting driver and gateway/power to zone controller. | `REQ-BCM-LIGHT-001`, `REQ-DDM-WIN-001`, `REQ-BODY-SEAT-003`, `REQ-BODY-SYS-023` | HIL allocation test, architecture review |
| SWE.1 | SWE1-BODY-001 | Specify debounce, hysteresis, power-mode transitions, anti-pinch reversal and safe-default substitution for all allocated body SWCs. | `REQ-BODY-EXT-011`, `REQ-BODY-WIN-002`, `REQ-BODY-SYS-020` | SIL requirements-based test |
| SWE.2 | SWE2-BODY-001 | Partition Classic SWCs over RTE/VFB with BSW Com/E2E/Dem/Dcm/NvM/EcuM/BswM/WdgM and coexist with Adaptive SOME/IP/UCM services at the zone boundary. | `SWC-BCM-LIGHT`, `SWC-DDM-WIN`, `SWC-ZC-GATEWAY`, `REQ-BODY-SYS-030` | RTE integration test, Classic/Adaptive boundary test |
| SWE.3 | SWE3-BODY-001 | `BodyPowerMgr_Runnable`, `BodyLightCtrl_Runnable`, `BodyAntiPinch_Runnable` and `BodySafetyMonitor_Runnable` in a 10 ms task implementing the body state machine and gates *(illustrative)*. | `REQ-BODY-SYS-001`, `REQ-BODY-WIN-002`, `SWC-BCM-PWR` | Unit test, state-machine coverage |
| SWE.4 | SWE4-BODY-001 | Static allocation, CONST flash tables and `if ((u8_DebounceCnt >= 5U) && (b_E2EStatus == E2E_P01_STATUS_OK))` guard before `Rte_Write_*` actuation *(illustrative)*. | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026` | Static analysis, MC/DC unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-BODY-SYS-002 | Record | Chain record for body-domain ISO 26262 Safety Goal, TSR, SSR, module mechanism and code guard | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027` | HARA, FTA, FMEA and trace review |
| SYS.1 | SF-BODY-001 | Safety Goal: prevent unintended body actuator motion or unlocking and enforce anti-pinch reversal below 100 N *(Standard)*; safe state = outputs de-energised. | ASIL B baseline up to D *(assumption)* / FTTI <= 100 ms *(illustrative)* | `StR-BODY-WIN-001`, `StR-BODY-SEAT-003`, `REQ-BODY-SYS-027` | HARA, FTA, FMEA review, vehicle fault injection |
| SYS.2 | SF-BODY-003 | TSR: E2E-protected redundant plausibility, current-based pinch detection, independent hardware-disable H-bridge gate, ISO 26262-9 clause 5 decomposition and FFI partitioning. | ASIL B(D) + ASIL B(D) *(illustrative)* / FTTI <= 50 ms *(illustrative)* | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | HIL fault injection, FTA, FFI audit |
| SWE.1 | SF-BODY-004 | SSR: E2E CRC/counter, signal timeout and Hall/current plausibility checks with safe-default substitution before actuation. | ASIL B baseline up to D *(assumption)* / within SYS.2 FTTI | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-WIN-002` | SIL fault injection, E2E conformance test |
| SWE.3 | SF-BODY-005 | `BodySafetyMonitor_Runnable()` runs before actuation; mismatch forces `BODY_STATE_SAFE`, hardware inhibit and Dem event `EVENT_BODY_ACT_INHIBIT` *(illustrative)*. | ASIL B baseline up to D *(assumption)* / within 10 ms task *(illustrative)* | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `SWC-DDM-WIN` | SIL integration fault injection, WdgM checkpoint test |
| SWE.4 | SF-BODY-006 | Dual-inverted enable bytes 0xAAU and 0x55U *(illustrative)* checked before GPIO/H-bridge enable; static allocation and bounded loops. | ASIL B baseline up to D *(assumption)* / before GPIO transition | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | Static analysis, bit-flip and stuck-at injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-BODY-SYS-003 | Record | Chain record for body timing, resources, CAN FD/LIN, E2E and UDS interfaces | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | Timing trace, bus and UDS conformance review |
| SYS.1 | NFR-BODY-004 | Auto low beam 300 ms *(illustrative; <= 2 s UN R48)*, anti-pinch reversal 100 ms *(illustrative)*, walk-away lock 2 s *(illustrative)*, cold-crank resume 500 ms *(illustrative)*. | `REQ-BODY-EXT-011`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-014` | HIL and vehicle timing measurement |
| SYS.2 | NFR-BODY-001 | Power-mode propagation <= 200 ms, sleep entry <= 1 s after 5 s NO_COMMUNICATION, CAN NM release <= 500 ms, quiescent <= 100 uA per ECU *(all illustrative)*. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023` | HIL timing trace, bench quiescent-current test |
| SWE.1 | IF-BODY-002 | AUTOSAR E2E profile P01 CRC/counter/data-ID on ASIL signals; timeout and invalid substitution on every function-relevant input *(profile illustrative)*. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | SIL E2E conformance and timeout injection |
| SWE.2 | IF-BODY-004 | UDS ISO 14229-1 services 0x10, 0x11, 0x14, 0x19, 0x22, 0x28, 0x2E, 0x31, 0x3E with P2 = 50 ms and P2* = 5000 ms per ISO 14229-2 (Standard). | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015` | UDS conformance suite, timing test |
| SWE.3 | NFR-BODY-005 | 10 ms task, WCET <= 300 us, RAM <= 8 KB, ROM <= 128 KB per ECU, bounded loops and explicit initialisation *(all illustrative)*. | `REQ-BODY-SYS-026`, `SWC-BCM-PWR` | WCET measurement, linker-map review |
| SWE.4 | SWE4-BODY-002 | `E2E_P01Check()` and timeout checks before `Rte_Write_*`; `Dem_SetEventStatus()` on failure and checksummed NvM variant coding *(names illustrative)*. | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-029` | Static analysis, fault injection, NvM test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-BODY-SYS-004 | Record | Chain record for body domain, hardware architecture and ISO 16750 / EMC envelope | `StR-BODY-PWR-002`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-023` | Architecture, regulation and lab-test review |
| DOM | DOM-BODY-001 | One coordinated body power mode with cross-domain boundaries and regulatory lighting, pinch, access, environmental and OTA constraints. | `StR-BODY-PWR-003`, `StR-BODY-EXT-001`, `StR-BODY-WIN-001`, `StR-BODY-ACCESS-005` | Domain architecture review, regulation review |
| SYS.1 | SYS1-BODY-003 | Deterministic sleep/wake, selective partial networking and wake-to-command restoration across all body ECUs *(timings illustrative)*. | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004` | Vehicle sleep/wake test, HIL wake matrix |
| SYS.2 | SYS2-BODY-004 | Zone controller terminates CAN FD/LIN, routes Ethernet/SOME/IP, distributes power and coordinates OTA and NM; BCM owns LIN command and central body logic. | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `SWC-ZC-POWER`, `SWC-BCM-PWR` | HIL gateway and power-mode test |
| HWE.1 | HWE-BODY-001 | H-bridge motor stages with current sense, Hall inputs and independent hardware-disable gate; smart high-side/low-side LED drivers with PWM and load diagnostics. | `REQ-BODY-WIN-002`, `REQ-BODY-SYS-027`, `REQ-BODY-EXT-013` | Bench stall, inhibit and open-load test |
| HWE.2 | HWE-BODY-003 | ISO 17987 LIN sub-buses for rain/light sensor, latch switches, HVAC panel, lighting drivers and switch panels; CAN FD ISO 11898 backbone for ECU coordination. | `REQ-BODY-EXT-011`, `REQ-BODY-CLI-002`, `REQ-BODY-SYS-020` | LIN/CAN conformance and bus-load test |
| HWE.3 | HWE-BODY-004 | 9 V to 16 V operation, load dump, reverse polarity and cold-crank reset behaviour per ISO 16750-2, ISO 16750-4 climatic codes, UN R10 EMC, watchdog and zone eFuse cut-off. | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009`, `REQ-BODY-SYS-011`, `SWC-ZC-POWER` | ISO 16750-2/-4 lab test, EMC chamber, supply-dip HIL |

## Vehicle-to-Stack Context Diagram

Traces `DOM-BODY-001`, `SYS1-BODY-001`, `SYS2-BODY-001`, `SWE1-BODY-001`, `SWE2-BODY-001`, `SWE3-BODY-001` and `SWE4-BODY-001` from vehicle intent down to the code guard.

```mermaid
flowchart TD
    DRV["Driver and Vehicle<br/>nine body functions"] --> DOM["DOM OEM intent<br/>power mode regulations security"]
    DOM --> SYS1["SYS.1 Vehicle requirement<br/>lighting doors windows mirrors seats"]
    SYS1 --> SYS2["SYS.2 System allocation<br/>BCM door seat lighting driver zone"]
    SYS2 --> HWE["HWE Hardware<br/>H-bridge LIN CAN FD PMIC watchdog"]
    SYS2 --> SWE1["SWE.1 Software requirements<br/>E2E debounce plausibility safe state"]
    SWE1 --> SWE2["SWE.2 AUTOSAR RTE and VFB<br/>Classic SWCs plus Adaptive services"]
    SWE2 --> SWE3["SWE.3 Module design<br/>runnables state machine contracts"]
    SWE3 --> SWE4["SWE.4 Code guards<br/>MISRA C 2025 dual-inverted enable"]
    HWE --> ACT["Body loads<br/>lamps motors heaters locks"]
    SWE4 --> ACT
```

## System Architecture Diagram

Traces `SYS2-BODY-001` to `SYS2-BODY-005`, `SYS2-BODY-004`, `HWE-BODY-001`, `HWE-BODY-002`, `HWE-BODY-004`, `HWE-BODY-005`, `SF-BODY-003` and `IF-BODY-006`, showing the zonal, BCM and ECU split with networks, power and the safe-state path. Block sizes use Mermaid v11 `block-beta` spans.

```mermaid
block-beta
  columns 4
  HPC["Central gateway or HPC<br/>Adaptive services"]:2
  ZC["Zone controller<br/>gateway and power"]:2
  BCM["BCM<br/>lighting access wipers power"]:2
  CAN["CAN FD backbone<br/>ISO 11898 E2E"]:2
  DM["Door module<br/>lock window mirror"]
  SM["Seat module<br/>memory comfort anti-pinch"]
  LD["Lighting driver<br/>PWM and load diag"]
  HVAC["HVAC panel<br/>LIN HMI"]
  LIN["LIN sub-buses<br/>ISO 17987"]:2
  SEN["Rain light sensor<br/>latches and switches"]:2
  ACT["Lamps motors heaters H-bridges"]:2
  SAFE["Hardware safe-state inhibit<br/>eFuse power cut"]:2
  HPC --> ZC
  ZC --> CAN
  CAN --> BCM
  CAN --> DM
  CAN --> SM
  BCM --> LIN
  LIN --> LD
  LIN --> HVAC
  LIN --> SEN
  DM --> ACT
  SM --> ACT
  LD --> ACT
  SAFE --> ACT
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-BODY-001` to `ALG-BODY-007`, `SF-BODY-004`, `SWE1-BODY-004` and `SWE3-BODY-002`, including wake/power-mode gate, debounce, E2E and plausibility checks, and the safe-state plus Dem branch.

```mermaid
flowchart TD
    REQ["Switch or remote or sensor request"] --> PM{"Power mode RUN or ACC or WAKE"}
    PM -->|"no"| SLP["Defer or return to SLEEP"]
    PM -->|"yes"| E2E["E2E_P01Check and timeout check"]
    E2E -->|"invalid"| SAFE["BODY_STATE_SAFE<br/>H-bridge high-Z"]
    SAFE --> DEM["Dem_SetEventStatus<br/>report DTC and snapshot"]
    E2E -->|"valid"| PL{"Hall current and supply plausibility"}
    PL -->|"invalid"| SAFE
    PL -->|"valid"| DB["Debounce counter<br/>five 10 ms cycles illustrative"]
    DB -->|"below limit"| IDLE["Hold last valid state"]
    DB -->|"at limit"| FEAT{"Feature gate<br/>anti-pinch or auth or lux"}
    FEAT -->|"anti-pinch threshold reached"| REV["Stop and reverse motor<br/>before 100 N Standard"]
    FEAT -->|"auth or mode rejected"| SAFE
    FEAT -->|"permitted"| CMD["Dual-inverted enable check<br/>then Rte_Write actuator command"]
    CMD -->|"enable corrupt"| SAFE
    CMD -->|"enable valid"| OUT["Drive lamp or motor or lock<br/>with supervision"]
    OUT -->|"stall overtemp or timeout"| SAFE
    OUT -->|"cycle complete"| IDLE
```

## Interaction Sequence Diagram

Traces `ALG-BODY-001`, `NFR-BODY-001`, `NFR-BODY-002`, `IF-BODY-003`, `IF-BODY-004`, `SF-BODY-005` and `SEC-BODY-003` for cross-body wake/sleep, E2E fault injection and UDS diagnostics and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant PWR as Powertrain VCU
    participant ZC as Zone Controller
    participant BCM as BCM
    participant ECU as Door and Seat ECUs
    participant SWC as RTE and Body SWCs
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: Door handle or key fob wake event
    BCM->>ZC: Local wake request on hardwire
    ZC->>PWR: Coordinate transition to WAKE or RUN
    PWR-->>ZC: Power mode confirmed
    ZC->>BCM: Distribute body power mode on CAN FD
    BCM->>ECU: CAN NM network request and E2E protected command
    ECU->>SWC: Rte_Read with E2E_P01Check before actuation
    alt E2E CRC or counter fault injected
        SWC->>DEM: Report EVENT_BODY_ACT_INHIBIT FAILED illustrative
        SWC->>ECU: Force BODY_STATE_SAFE and H-bridge high-Z
        ECU->>BCM: Safe-state status on CAN FD
        TST->>ZC: UDS 0x10 then 0x27 or 0x29 then 0x19
        ZC->>DEM: Read DTC status and snapshot
        DEM-->>TST: Return fault details
    else Signals valid
        SWC->>ECU: Dual-inverted enable and Rte_Write command
        ECU-->>DRV: Lighting lock window or seat action confirmed
    end
    DRV->>BCM: Exit and lock vehicle
    BCM->>ECU: Release network request and LIN go-to-sleep
    ECU->>ZC: CAN NM NO_COMMUNICATION after 5 s illustrative
    ZC->>BCM: Confirm deterministic sleep entry within 1 s illustrative
    DEM->>DEM: Healing check on restored valid communication
```

## SWC and Software Architecture Diagram

Traces `SWE2-BODY-001`, `SWE2-BODY-002`, `IF-BODY-005` and `SF-BODY-005`, showing AUTOSAR Classic/Adaptive coexistence, RTE/VFB, SWCs, runnables and interfaces.

```mermaid
flowchart TD
    subgraph CP["AUTOSAR Classic - BCM Door Seat Lighting Driver"]
        MON["BodySafetyMonitor SWC<br/>E2E plausibility inhibit"]
        PWR["BodyPowerMgr SWC<br/>mode sleep wake runnables"]
        LGT["BodyLightCtrl SWC<br/>lighting and interior dimming"]
        ACC["BodyAccessWiper SWC<br/>locking and wiper runnables"]
        PINCH["BodyAntiPinch SWC<br/>current Hall reversal"]
        DIAG["BodyDiagAdapter SWC QM<br/>Dcm Dem NvM adapter"]
    end
    CP --> RTE["AUTOSAR RTE and VFB<br/>Rte_Read and Rte_Write ports"]
    RTE --> BSW["Classic BSW<br/>Com E2E CanIf LinIf CanNm Dem Dcm NvM EcuM BswM WdgM"]
    BSW --> MCAL["MCAL<br/>Dio Adc Pwm Can Lin WdgIf"]
    MCAL --> HW["Body Hardware<br/>H-bridge LED drivers safe inhibit"]
    MON -->|"safety inhibit"| RTE
    PWR --> RTE
    LGT --> RTE
    ACC --> RTE
    PINCH --> RTE
    DIAG --> RTE
    BSW <-->|"CAN FD gateway and NM"| ZC["Zone Controller Classic Gateway<br/>SWC-ZC-GATEWAY SWC-ZC-POWER"]
    ZC <-->|"SOME/IP and DoIP boundary"| AP["AUTOSAR Adaptive Services<br/>ara:com UCM OTA orchestration"]
    AP --> UPD["SWC-ZC-UPDATE<br/>authenticated update distribution"]
```

## State Flow and State Machine

Traces `ALG-BODY-001`, `NFR-BODY-001`, `NFR-BODY-002`, `SWE3-BODY-001`, `SF-BODY-001`, `SF-BODY-005` and `DOM-BODY-001`; all numeric guards are *(illustrative)* unless from a cited standard.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> OFF: self test passed
    INIT --> SAFE_STATE: E2E or watchdog fault
    OFF --> SLEEP: no wake source and NO_COMMUNICATION 5 s
    SLEEP --> WAKE: handle fob wake frame or ignition
    WAKE --> ACC: power mode ACC confirmed
    ACC --> RUN: power mode RUN confirmed
    RUN --> CRANK: engine start profile
    CRANK --> RUN: supply restored within 500 ms
    RUN --> ACTIVE: valid body request and E2E ok
    ACTIVE --> ACTIVE: lamps locks windows seats climate wipers
    ACTIVE --> DEGRADED: sensor timeout or lamp open load
    DEGRADED --> ACTIVE: fault healed and plausibility ok
    ACTIVE --> SAFE_STATE: E2E mismatch or enable corrupt or pinch fault
    DEGRADED --> SAFE_STATE: supply below validity threshold
    SAFE_STATE --> ACTIVE: fault cleared and self test passed
    ACTIVE --> SERVICE_MODE: authenticated UDS session at standstill
    SERVICE_MODE --> ACTIVE: routine completed and auth valid
    SERVICE_MODE --> SAFE_STATE: motion detected or auth failure
    ACTIVE --> OTA_MODE: standstill and sufficient voltage and signature ok
    OTA_MODE --> OFF: update applied or rolled back
    RUN --> OFF: driver power off
    OFF --> SLEEP: 5 s NO_COMMUNICATION
    SLEEP --> SAFE_STATE: supply drop or watchdog reset
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-BODY-001`, `SWE3-BODY-002`, `NFR-BODY-005`, `SF-BODY-005`; all budgets and port names *(illustrative)*):

| Field | Contract |
|---|---|
| Runnables and task | `BodyPowerMgr_Runnable()`, `BodyLightCtrl_Runnable()`, `BodyAntiPinch_Runnable()` and `BodyDiagAdapter_Runnable()` in a 10 ms OS task; `BodySafetyMonitor_Runnable()` executes first in the same cycle |
| Input ports | `Rte_Read_BodyPowerMode()`, `Rte_Read_WakeSource()`, `Rte_Read_SwitchRequest()`, `Rte_Read_Illuminance()`, `Rte_Read_MotorCurr()`, `Rte_Read_HallPos()`, `Rte_Read_CanSignalE2E()` |
| Output ports | `Rte_Write_LampCmd()`, `Rte_Write_ActuatorCmd()`, `Rte_Write_ActuatorEnable()`, `Rte_Write_NmNetworkRequest()`, `Dem_SetEventStatus()`, `WdgM_CheckpointReached()` |
| Internal data | `e_BodyPowerMode`, `e_BodySafeState`, `u8_DebounceCnt`, `u16_AmbientLux`, `u16_MotorCurr_mA`, `u16_HallPos`, `u8_ActEnable`, `u8_ActEnableInv`, `u16_CanTimeoutCnt`, `u16_PinchThreshold_mA` |
| Lookup tables | `t_LuxHysteresis[]`, `t_PinchCurrentByPos[]` and `t_PowerModeTimer[]` in `CONST` flash section; no writable calibration in RAM |
| Error handling and return codes | `E2E_P01_STATUS_OK` / `E2E_P01_STATUS_INVALID`; `BODY_RET_OK`, `BODY_RET_E2E_FAIL`, `BODY_RET_TIMEOUT`, `BODY_RET_PLAUS_FAIL`, `BODY_RET_ENABLE_CORRUPT`, `BODY_RET_PINCH`; any non-OK result forces `BODY_STATE_SAFE`, de-energises outputs, requests Dem event and sets hardware inhibit |
| Budgets | WCET <= 300 us, RAM <= 8 KB, ROM <= 128 KB per ECU, static allocation only, ASIL B baseline up to D *(assumption)* |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C; illustrative thresholds, port names and Dem event):

```c
/* Static allocation only; no malloc/free; CONST flash lookup tables */
#define BODY_DEBOUNCE_LIMIT_U8   (5U)
#define BODY_CAN_TIMEOUT_TICKS_U16 (5U)
#define BODY_ENABLE_OK_U8        (0xAAU)
#define BODY_ENABLE_INV_U8       (0x55U)
#define BODY_PINCH_CURR_MA_U16   (600U)
#define BODY_LUX_ON_THRESHOLD_U16 (1000U)

typedef enum {
    BODY_RET_OK = 0,
    BODY_RET_E2E_FAIL = 1,
    BODY_RET_TIMEOUT = 2,
    BODY_RET_PLAUS_FAIL = 3,
    BODY_RET_ENABLE_CORRUPT = 4,
    BODY_RET_PINCH = 5
} BodyRetType;

static uint8 u8_DebounceCnt = 0U;
static uint16 u16_CanTimeoutCnt = 0U;
static uint8 u8_ActEnable = 0U;
static uint8 u8_ActEnableInv = 0U;

static BodyRetType Body_CheckActuationGate(uint16 u16_MotorCurr_mA,
                                           uint16 u16_Lux,
                                           uint8 u8_E2EStatus,
                                           uint8 u8_SignalValid)
{
    BodyRetType e_Ret = BODY_RET_OK;

    if ((u8_E2EStatus != 0U) || (u8_SignalValid == 0U))
    {
        e_Ret = BODY_RET_E2E_FAIL;
    }
    else if (u16_CanTimeoutCnt >= BODY_CAN_TIMEOUT_TICKS_U16)
    {
        e_Ret = BODY_RET_TIMEOUT;
    }
    else if (u16_Lux < BODY_LUX_ON_THRESHOLD_U16)
    {
        e_Ret = BODY_RET_PLAUS_FAIL;
    }
    else if ((u8_ActEnable != BODY_ENABLE_OK_U8) ||
             (u8_ActEnableInv != BODY_ENABLE_INV_U8))
    {
        e_Ret = BODY_RET_ENABLE_CORRUPT;
    }
    else if (u16_MotorCurr_mA >= BODY_PINCH_CURR_MA_U16)
    {
        e_Ret = BODY_RET_PINCH;
    }
    else
    {
        e_Ret = BODY_RET_OK;
    }
    return e_Ret;
}

void Body_SafetyMonitorRunnable(void)
{
    BodyRetType e_Ret;
    uint8 u8_E2EStatus = 0U;
    uint8 u8_SignalValid = 0U;
    uint16 u16_MotorCurr_mA = 0U;
    uint16 u16_Lux = 0U;

    (void)Rte_Read_CanSignalE2E(&u8_E2EStatus);
    (void)Rte_Read_SwitchRequest(&u8_SignalValid);
    (void)Rte_Read_MotorCurr(&u16_MotorCurr_mA);
    (void)Rte_Read_Illuminance(&u16_Lux);

    if (u8_E2EStatus == 0U)
    {
        u16_CanTimeoutCnt = 0U;
    }
    else if (u16_CanTimeoutCnt < BODY_CAN_TIMEOUT_TICKS_U16)
    {
        u16_CanTimeoutCnt++;
    }
    else
    {
        /* Keep saturated timeout count */
    }

    e_Ret = Body_CheckActuationGate(u16_MotorCurr_mA, u16_Lux,
                                    u8_E2EStatus, u8_SignalValid);

    if (e_Ret == BODY_RET_OK)
    {
        if (u8_DebounceCnt < BODY_DEBOUNCE_LIMIT_U8)
        {
            u8_DebounceCnt++;
        }
        else
        {
            u8_ActEnable = BODY_ENABLE_OK_U8;
            u8_ActEnableInv = BODY_ENABLE_INV_U8;
            (void)Rte_Write_ActuatorEnable(BODY_ENABLE_OK_U8);
            (void)Rte_Write_ActuatorCmd(1U);
        }
    }
    else
    {
        u8_DebounceCnt = 0U;
        u8_ActEnable = 0U;
        u8_ActEnableInv = 0U;
        (void)Rte_Write_ActuatorCmd(0U);
        (void)Dem_SetEventStatus(EVENT_BODY_ACT_INHIBIT,
                                 DEM_EVENT_STATUS_FAILED);
    }
    (void)WdgM_CheckpointReached(BODY_WDGM_CHECKPOINT_MAIN);
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; this repository maps SWE.3 to module design and SWE.4 to code-level design as a documented convention | [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ASPICE 4.1](https://www.automotivespice.com/) | Verified / Standard |
| 12 V body ECUs operate across 9 V to 16 V (ISO 16750-2 code C) and survive cold-crank, load dump, overvoltage and reverse polarity; temperature codes C and E cover -40 degC to +65 degC and -40 degC to +75 degC | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) | Verified / Standard; code choice (assumption) |
| Automatic dipped-beam headlamps switch ON within 2 s below 1000 lux and OFF between 5 s and 300 s above 7000 lux; the 300 ms target is illustrative and stricter than the legal limit | [UNECE R48 Annex 13 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UNECE R48 Rev.13](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) | Verified / Standard; 300 ms (illustrative) |
| Power window and sunroof anti-pinch must stop and reverse before 100 N closing force; FMVSS 118 and UN R21 differ in scope, test rods and reopening distances | [eCFR 49 CFR 571.118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118), [UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) | Verified / Standard; 100 ms reversal (illustrative) |
| UDS services 0x10, 0x11, 0x14, 0x19, 0x22, 0x28, 0x2E, 0x31, 0x3E and P2 = 50 ms, P2* = 5000 ms session timing are standardised | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) | Verified / Standard |
| AUTOSAR E2E provides CRC, sequence counter and data ID up to ASIL D, and CAN NM plus CanSM provide coordinated sleep and bus-off recovery | [AUTOSAR PRS E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP CAN State Manager](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) | Verified / Standard; profile P01 (illustrative) |
| ISO 26262:2018 requires HARA, ASIL, TSR, SSR and independence/FFI; ASIL decomposition schemes are restricted by ISO 26262-9 clause 5 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | Verified / Standard; all body ASIL labels (assumption) |
| UN R155 and UN R156 are manufacturer CSMS/SUMS type-approval regulations in force since 22 January 2021; ISO/SAE 21434 and ISO 24089 are the engineering standards | [UNECE press release](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Verified / Standard |
| ON Semiconductor NCV7755 provides smart load switching, PWM dimming and open-load diagnostics for body lighting loads; NXP TJA1101B is an Automotive Ethernet PHY example | [ON Semiconductor NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), [NXP TJA1101B datasheet](https://www.nxp.com/docs/en/data-sheet/TJA1101B.pdf) | Vendor claim; replaced NXP MC09XS3400 after 404 per [Reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) |
| Static allocation, bounded loops, explicit initialisation and dual-inverted safety storage follow MISRA C:2025 / CERT C practice; 0xAAU and 0x55U are illustrative | [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [EPB exemplar](../../05-scenarios/chains/EPB_electric-parking-brake.md) | Verified / Standard for practice; constants (illustrative) |

## References

1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [Part 3](https://www.iso.org/standard/68385.html), [Part 6](https://www.iso.org/standard/68388.html), [Part 9](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
3. [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 (Standard).
5. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) - accessed 2026-12-25 (Standard).
6. [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25 (Standard).
7. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) - accessed 2026-12-25 (Standard).
8. [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
9. [UNECE R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118), [UN R10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng) - accessed 2026-12-25 (Standard).
10. [UN R155](https://eur-lex.europa.eu/eli/reg/2021/387/oj), [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj), [UNECE press release](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles) - accessed 2026-12-25 (Standard).
11. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/), [AUTOSAR PRS E2E R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR CP CAN State Manager](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf), [AUTOSAR SOME/IP](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25 (Standard).
12. [ON Semiconductor NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf), [NXP TJA1101B datasheet](https://www.nxp.com/docs/en/data-sheet/TJA1101B.pdf), [TI DRV89xx-Q1](https://www.ti.com/lit/pdf/SLVAG33) - accessed 2026-12-25 (Vendor claim).
13. [MISRA C:2025](https://www.misra.org.uk/), [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard / practice).
14. [Source Register](../../../docs/reality-check/SOURCES.md), [Reality-Check Report](../../../docs/reality-check/REALITY_CHECK_REPORT.md), Spec Kit V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-25/26 (Verified repository evidence).
