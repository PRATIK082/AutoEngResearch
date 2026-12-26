# Level Chain - Vehicle E/E Architecture (Domain, Zonal, Central HPC, Gateways and Power Modes)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, topology decision and vehicle power budget)  
**Chain ID:** `CH-EEA-001`  
**Owner:** Vehicle E/E architecture / body-domain system engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `StR-BODY-PWR-001`..`005`, `REQ-BODY-SYS-001`..`030`, `REQ-ZC-POWER-001`..`009`, `REQ-ZC-GATEWAY-001`..`009`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-IO`, `SWC-ZC-UPDATE`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, ISO 14229-1, ISO 11898, ISO 17987, AUTOSAR Classic/Adaptive, ISO 24089:2023, MISRA C:2025, CERT C)

## 1. Feature scope and assumptions

This level chain traces the vehicle E/E architecture itself, not an individual body actuator: domain-vs-zonal topology selection, central HPC consolidation with mixed-criticality partitions, central and zonal gateways across CAN FD, LIN and 1000BASE-T1 with TSN/gPTP time synchronization, and the vehicle power-mode state machine including deterministic sleep/wake and quiescent-current budgeting. It follows the DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 convention of `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, where SWE.3 is module/detailed design and SWE.4 is code-level design and implementation constructs (ASPICE 4.1 assigns unit construction to SWE.3 and unit verification to SWE.4).

The safety baseline is QM for architecture plumbing with ASIL B baseline inherited up to ASIL D for safety-related signal paths and mixed-criticality coexistence, matching `REQ-BODY-SYS-021` and `REQ-BODY-SYS-026`; any ASIL, FTTI, timing, DTC, pin and current allocation in this document is `(illustrative)` or `(assumption)` until project HARA, FFI analysis and vehicle power budget are approved. Domain-vs-zonal topology is a portfolio decision: production 2024-2026 vehicles mix domain-oriented HPCs, zonal controllers and legacy buses, so both topologies are represented rather than declaring one universal. Non-goals are individual body control laws, OEM-specific connector pinouts and exact supplier trim values; published OEM service current limits and transceiver standby figures are cited as benchmarks only, not as this vehicle's allocation.

## 2. Requirement groups

> Every requirement row below uses the eight columns `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios` and cites existing canonical IDs. Thresholds not fixed by a cited standard or datasheet are marked `(illustrative)` or `(assumption)`.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-EEA-001 | DOM | The vehicle architecture shall support a documented domain-oriented, zonal or hybrid partition with explicit allocation of body/chassis/powertrain I/O to zones and ADAS/infotainment compute to central HPCs, including a per-variant topology decision record (assumption). | Production 2024-2026 programs mix domain and zonal architectures; topology choice determines harness, latency and update strategy. | QM / High | `REQ-BODY-SYS-001`, `StR-BODY-PWR-003` | Architecture inspection, trade-off review | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| DOM-EEA-002 | DOM | Centralized compute shall preserve freedom from interference (FFI) between QM and ASIL guests through spatial, temporal and device isolation, with an independent safety island retaining authority over safety-critical outputs (assumption). | Consolidation removes physical separation between functions of different criticality; ISO 26262 Part 6/9 FFI argument is system-specific. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | FFI analysis, DFA, isolation audit | `SCN-BODY-SYS-026`, `SCN-BODY-SYS-027` |
| DOM-EEA-003 | DOM | Parked vehicle shall meet an OEM quiescent-current policy with a defined measurement state (temperature, time after key-off, latch/key-fob/charger/tester conditions); vehicle-level target <=20 mA average and per-ECU 100 uA class are (illustrative) assumptions, not OEM allocations. | A single node failing to sleep dominates parked battery drain; published OEM service thresholds vary by model. | QM / High | `REQ-BODY-SYS-005`, `StR-BODY-PWR-001` | Vehicle soak measurement, budget breakdown | `SCN-BODY-SYS-005` |
| DOM-EEA-004 | DOM | E/E architecture shall provide segmented external interfaces, authenticated diagnostics and update coordination with rollback under the UNECE R155 CSMS and R156 SUMS frames (R155/R156 apply to manufacturer management systems, not to an ECU in isolation). | External attack surface and software-update safety are vehicle-level regulatory concerns. | QM / High | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-030` | Compliance review, threat analysis | `SCN-BODY-SYS-016`, `SCN-BODY-SYS-030` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-EEA-001 | SYS.2 / SWE.3 | Power-mode arbitration shall resolve competing OFF, SLEEP, WAKE, ACC, RUN, CRANK, AFTER_RUN and SERVICE_UPDATE requests by fixed priority with 20 ms request debounce (illustrative) and reject a request whose E2E status or timeout is invalid. | Prevents conflicting actuator and network states from transient or corrupted requests. | QM / High | `REQ-BODY-SYS-001`, `REQ-ZC-POWER-001` | HIL transition matrix, fault injection | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| ALG-EEA-002 | SWE.1 / SWE.3 | Sleep entry shall be gated on no active wake source, all dependent tasks complete and AUTOSAR NM NO_COMMUNICATION for >=5 s (illustrative), then open all non-keep-alive eFuse groups in a deterministic order. | Deterministic sequencing avoids orphan nodes and partial powering that causes quiescent drain. | QM / High | `REQ-BODY-SYS-002`, `REQ-ZC-POWER-002`, `REQ-BODY-SYS-023` | HIL NM test, bench current trace | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-023` |
| ALG-EEA-003 | SWE.1 / SWE.3 | Wake response shall validate each wake source with 20 ms debounce (illustrative), restore last valid non-volatile eFuse and mode configuration, then energize required groups with soft-start and inrush delay. | Distinguishes genuine user/remote wake from noise and protects against inrush. | QM / High | `REQ-BODY-SYS-003`, `REQ-ZC-POWER-003`, `REQ-ZC-POWER-004` | HIL wake-source matrix | `SCN-BODY-SYS-003` |
| ALG-EEA-004 | SWE.1 / SWE.3 | Gateway routing shall look up the CRC-protected routing table, enforce per-signal cycle and timeout supervision, translate between CAN FD, LIN and SOME/IP, and never forward an invalid E2E-protected value; translation adds freshness metadata (assumption). | Protocol translation is a latency and safety boundary; stale or corrupted data must not propagate across buses. | ASIL B (inherits up to D) / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-003` | HIL routing matrix, E2E fault injection | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| ALG-EEA-005 | SWE.3 | Time synchronization shall select a statically configured gPTP grandmaster, monitor offset and link delay, and enter a timestamp-holdover/degraded state after grandmaster loss instead of accepting unsynchronized timestamps (assumption). | Static automotive gPTP profiles avoid dynamic BMCA; stale timestamps corrupt diagnostic and security logs. | QM / Medium | `REQ-ZC-GATEWAY-005` | Grandmaster-loss injection, offset measurement | `SCN-ZC-GATEWAY-007` |
| ALG-EEA-006 | SWE.3 | Load shedding shall evaluate battery voltage and state of charge every 100 ms (illustrative), apply hysteresis before changing shed level, and shed comfort groups before safety-relevant feeders during low-voltage/crank conditions. | Hysteresis prevents oscillation near thresholds; essential loads must survive cold crank. | QM / High | `REQ-ZC-POWER-006`, `REQ-BODY-SYS-008` | HIL voltage-profile test | `SCN-BODY-SYS-008`, `SCN-ZC-POWER-004` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-EEA-001 | SYS.2 | Zone power-mode transition FTTI <=200 ms (illustrative) from validated request to eFuse state; signal timeout supervision 100 ms (illustrative) and safety-related reaction FTTI <=200 ms (illustrative), to be replaced by project HARA values. | Bounds the time a stale command or energized faulted feeder can persist. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-020`, `REQ-ZC-POWER-001`, `REQ-ZC-POWER-005` | HIL timing measurement, FTA | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-027` |
| NFR-EEA-002 | SYS.2 / SWE.3 | End-to-end gateway routing latency CAN FD -> 1000BASE-T1 -> CAN FD <=10 ms (illustrative) and gateway routing runnable WCET <=2 ms (illustrative) on the zone MCU. | Each zone hop and protocol translation adds latency; deterministic scheduling keeps routing bounded. | QM / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-005` | HIL latency measurement, WCET analysis | `SCN-BODY-SYS-020`, `SCN-ZC-GATEWAY-001` |
| NFR-EEA-003 | SYS.2 / SWE.3 | Zone controller gateway/power software budget <=256 KiB RAM, <=1 MiB ROM and <=60 percent CPU average (illustrative) on the target microcontroller, leaving headroom for OTA and diagnostics. | Mixed-criticality consolidation needs resource isolation and update headroom. | QM / Medium | `REQ-ZC-GATEWAY-001`, `REQ-ZC-POWER-001`, `REQ-BODY-SYS-030` | Static resource analysis, build report | `SCN-BODY-SYS-030` |
| NFR-EEA-004 | SYS.2 / HWE | Vehicle parked average current <=20 mA (illustrative assumption) after defined sleep settle time; published OEM service references range from about 9-22 mA to 40-70 mA depending on model and measurement protocol (benchmark, not this vehicle's allocation). | Vehicle battery must retain cold-start capability over the target parking duration. | QM / High | `REQ-BODY-SYS-005`, `StR-BODY-PWR-001` | Vehicle soak test, current budget audit | `SCN-BODY-SYS-005` |
| NFR-EEA-005 | HWE / SWE.2 | ECU sleep current target 100 uA class (published IEEE 802.3 tutorial example); transceiver standby benchmarks LIN 1-8 uA, CAN 18-30 uA, OPEN Alliance TC10 PHY single PHY 35 uA and TC10 global wake target <=250 ms including link start (published references; per-vehicle allocation is (assumption)). | Always-on wake circuits in sum determine parked drain and must wake within a bounded time. | QM / High | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-ZC-GATEWAY-006` | Bench current measurement, wake-time test | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-005` |
| NFR-EEA-006 | SWE.2 / SWE.3 | gPTP synchronized time offset <=1 ms (illustrative) between grandmaster and a zone endpoint across two bridges, with accuracy budgeted from oscillator, bridge count and link asymmetry (assumption). | Time-critical and safety-related functions and secure logs require a bounded time-base error; IEEE 802.1AS accuracy is configuration-dependent. | QM / Medium | `REQ-ZC-GATEWAY-005` | Bench offset measurement, configuration review | `SCN-ZC-GATEWAY-007` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-EEA-001 | SYS.2 / SWE.2 | CAN FD network shall use ISO 11898-1:2024 data link with up to 64 byte payload and data-phase bit rate typically 2 or 5 Mbit/s (standard/vendor capability; arbitration rate 500 kbit/s (illustrative)), with ISO 11898-2:2026 high-speed PMA and E2E protection on safety-related PDUs. | CAN FD remains the deterministic signal bus at the vehicle rim and feeds the zonal gateway. | ASIL B (inherits up to D) / High | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003` | Bus conformance test, E2E fault injection | `SCN-BODY-SYS-021`, `SCN-ZC-GATEWAY-003` |
| IF-EEA-002 | SYS.2 / SWE.2 | LIN clusters shall follow ISO 17987:2025 commander/responder terminology, single-wire up to 20 kbit/s with 8 byte frames, schedule tables, go-to-sleep and wake-up commands; frame cycle 20 ms (illustrative). | Low-cost rim sensors/actuators remain on LIN in hybrid architectures. | QM / Medium | `REQ-BODY-SYS-004`, `REQ-ZC-GATEWAY-001` | LIN schedule and sleep/wake test | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` |
| IF-EEA-003 | SYS.2 / SWE.2 | Ethernet backbone shall use 1000BASE-T1 (IEEE 802.3bp) with VLAN separation and TSN prioritization/shaping (assumption where specific TSN features are selected), carrying AUTOSAR SOME/IP R25-11 methods, events, fields and SOME/IP-SD over UDP/TCP. | High-bandwidth central HPC and zonal gateways need a service-oriented, segmented backbone. | QM / High | `REQ-ZC-GATEWAY-002`, `REQ-BODY-SYS-022` | SOME/IP conformance, VLAN/TSN audit | `SCN-ZC-GATEWAY-002`, `SCN-BODY-SYS-022` |
| IF-EEA-004 | SWE.1 / SWE.2 | Safety-related signals shall carry AUTOSAR E2E CRC, alive counter and DataID, with timeout and plausibility supervision; invalid E2E status shall force safe default values and Dem reporting at sender and receiver. | Detects repetition, loss, delay, insertion and masquerade across gateway translation boundaries. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003` | E2E fault injection, SIL/unit test | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| IF-EEA-005 | SYS.2 / SWE.2 | Time base shall be distributed from a static gPTP grandmaster using IEEE 802.1AS-2025 and AUTOSAR EthTSyn with StbM on Classic Platform, providing synchronized timestamps to gateway, diagnostic snapshots and security event logs. | Common time base aligns TSN scheduling, sensor fusion, diagnostics and forensic logging. | QM / Medium | `REQ-ZC-GATEWAY-005`, `REQ-BODY-SYS-013` | Time-sync conformance, GM-loss injection | `SCN-ZC-GATEWAY-007` |
| IF-EEA-006 | SYS.2 / SWE.2 | Diagnostic traffic shall route DoIP (ISO 13400-2) and local CAN FD requests to UDS (ISO 14229-1) services 0x19, 0x22, 0x2E, 0x2F and 0x31 using ISO-TP over CAN FD and UDSonLIN over LIN, with P2 timing per ISO 14229-2 (P2 = 50 ms and P2* = 5000 ms (illustrative) unless OEM-tested). | Service and workshop access spans Ethernet and legacy buses. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-ZC-GATEWAY-004` | DoIP/UDS conformance and negative tests | `SCN-BODY-SYS-012`, `SCN-ZC-GATEWAY-004` |
| IF-EEA-007 | SWE.2 | Coordinated sleep shall use AUTOSAR network management PNC bit vectors (PNI/PNSR), CAN selective wake per ISO 11898-2:2026 and OPEN Alliance TC10 LPS/WUR/WUP for Ethernet PHY sleep/wake, with sleep-abort reporting to the power-mode arbiter. | Partial networking keeps non-required ECUs asleep while targeted nodes respond. | QM / High | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023`, `REQ-ZC-GATEWAY-006` | HIL NM/PN test, false-wake test | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-EEA-001 | SYS.1 | Safety Goal: the E/E architecture shall not cause unintended actuation, loss of a safety-relevant command or delayed power-mode arbitration leading to an unsafe vehicle state; ASIL B baseline inherits up to ASIL D from protected signals (assumption pending HARA). | Architecture faults propagate across buses and power feeders; hazard level is function-specific, not fixed by architecture naming. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027` | HARA, FTA, safety concept review | `SCN-BODY-SYS-024`, `SCN-BODY-SYS-027` |
| SF-EEA-002 | SYS.2 | TSR: on detected feeder overcurrent, short circuit or undervoltage, the zone shall disable the faulted eFuse via an independent hardware disable gate within FTTI <=200 ms (illustrative), preserve redundant supply to safety-relevant functions, and enter the defined safe state. | Independent hardware disable does not rely on software scheduling when the MCU is faulted. | ASIL B up to D (assumption) / High | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009`, `REQ-BODY-SYS-027` | HIL fault injection, hardware trip timing | `SCN-ZC-POWER-003`, `SCN-BODY-SYS-027` |
| SF-EEA-003 | SYS.2 / SWE.1 | SSR: gateway and power-mode software shall verify E2E CRC/counter/DataID, freshness and plausibility before routing or actuation, and shall set outputs to a defined safe default on detection of invalid or timed-out signals. | Prevents stale, corrupted or spoofed commands from crossing bus and power boundaries. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-020` | SIL, E2E fault injection | `SCN-BODY-SYS-021`, `SCN-ZC-GATEWAY-003` |
| SF-EEA-004 | SWE.3 | Module safety mechanism: power-mode and eFuse enable commands shall use dual-inverted storage, an independent supervision watchdog and a safety-island monitor on the HPC that can force a safe state if a QM or ADAS partition violates spatial/temporal budgets (assumption). | Implements ISO 26262 FFI and single-point-fault tolerance for mixed-criticality consolidation. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | FFI/DFA analysis, fault injection | `SCN-BODY-SYS-026`, `SCN-ZC-POWER-003` |
| SF-EEA-005 | SWE.4 | Code-level safety guard: no actuation or signal forwarding before complementary dual-inverted enable validation and E2E check; every rejected transition shall report a Dem event with snapshot, and loops shall be statically bounded. | Defensive implementation of the SWE.3 mechanism with verifiable static analysis evidence. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-027`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-013` | Static analysis, unit test, fault injection | `SCN-BODY-SYS-027`, `SCN-ZC-GATEWAY-003` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-EEA-001 | HWE.1 | ECU power supply shall implement KL30 permanent battery, KL15 switched ignition and KL31 ground conventions with ISO 16750-2:2023 DC supply range, cold-crank (4.6.3), reset at voltage drop (4.6.2), load dump, overvoltage and reverse-polarity immunity (4.3, 4.6.4, 4.7). | Supply transients are a known cause of unintended reset or undefined actuator state. | QM / High | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008`, `REQ-BODY-SYS-009` | Bench supply-profile test, HIL reset test | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008`, `SCN-BODY-SYS-009` |
| HWE-EEA-002 | HWE.1 / HWE.2 | Bus physical layers shall provide CAN FD transceiver per ISO 11898-2:2026 with selective-wake capability, LIN transceiver per ISO 17987-4:2025 with low-power wake, and 1000BASE-T1 PHY with OPEN Alliance TC10 sleep/wake and wake-forwarding support. | Sleep/wake hardware must allow main MCU and SoC power domains to be off while parked. | QM / High | `REQ-BODY-SYS-004`, `REQ-ZC-GATEWAY-006`, `REQ-ZC-POWER-002` | Bench standby current and wake test | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-005` |
| HWE-EEA-003 | HWE.2 | Zone power distribution shall use eFuse/load-switch channels with per-channel current and temperature sensing, soft-start/inrush control and an independent hardware overcurrent trip (trip time <=10 ms (illustrative)); protected channels feed safety-relevant loads through a redundant path where required. | Hardware protection limits fault propagation and supports the TSR safe state. | ASIL B up to D (assumption) / High | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | Bench short-circuit and inrush test | `SCN-ZC-POWER-002`, `SCN-ZC-POWER-003` |
| HWE-EEA-004 | HWE.2 / HWE.3 | Central HPC hardware shall combine an application SoC with MMU/IOMMU/SMMU isolation and an independent lockstep safety island MCU with separate power/reset domain and watchdog (vendor implementations such as AURIX TC4x, S32G or integrated ASIL D MCU are vendor claims, not a mandated part selection). | Safety island retains output authority when the high-performance SoC or a guest OS fails. | ASIL D (assumption) / High | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-018` | Isolation audit, fault injection | `SCN-BODY-SYS-026` |
| HWE-EEA-005 | HWE.3 | Hardware shall meet UN R10 EMC immunity/emissions, ISO 7637-2 supply-line transients and ISO 16750-4 operating temperature range, with thermal monitoring and derating of eFuse channels before overtemperature (threshold values (illustrative)). | EMC, transient and thermal faults must not create unsafe or undiagnosed states. | QM / High | `REQ-BODY-SYS-010`, `REQ-BODY-SYS-011`, `REQ-ZC-POWER-007` | EMC test, transient bench test, thermal soak | `SCN-BODY-SYS-010`, `SCN-BODY-SYS-011`, `SCN-ZC-POWER-004` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-EEA-001 | SYS.1 | The vehicle shall coordinate OFF, STANDBY/SLEEP, ACC, RUN/READY, CRANK, AFTER_RUN and SERVICE_UPDATE modes across central HPC, zone controllers and rim ECUs without lost or spurious commands (mode names are an industry-common model, not a normative state machine). | Supplies the vehicle-level power-mode intent that all ECUs must interpret consistently. | QM / High | `REQ-BODY-SYS-001`, `StR-BODY-PWR-003` | Vehicle test, HIL matrix | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| SYS1-EEA-002 | SYS.1 | The vehicle shall enter deterministic sleep with verified quiescent-current budget and restore functions on valid wake within 200 ms (illustrative) for body-relevant wake sources. | Balances parked battery life against owner-perceived responsiveness. | QM / High | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005` | Vehicle soak, wake-response measurement | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-005` |
| SYS2-EEA-001 | SYS.2 | The system shall allocate functions to central HPC, zone gateways and rim ECUs, define the CAN FD/LIN/1000BASE-T1 routing matrix, segment traffic by bus and VLAN, and maintain a CRC-protected routing configuration (illustrative CRC and versioning scheme). | Defines the concrete architecture that satisfies topology, latency and segmentation goals. | QM / High | `REQ-BODY-SYS-022`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-009` | Routing table review, HIL routing test | `SCN-BODY-SYS-022`, `SCN-ZC-GATEWAY-001` |
| SYS2-EEA-002 | SYS.2 | The system shall distribute a synchronized time base via static gPTP grandmaster and StbM, and shall declare degraded timestamp behaviour on grandmaster loss. | Deterministic Ethernet and secure logging need a bounded, verifiable time source. | QM / Medium | `REQ-ZC-GATEWAY-005` | Time-sync test, GM-loss injection | `SCN-ZC-GATEWAY-007` |
| SYS2-EEA-003 | SYS.2 | The system shall allocate QM, ASIL B and ASIL D elements to isolated HPC partitions and zone safety elements with documented FFI mechanisms and independent watchdog supervision (ASIL split is (assumption) pending HARA). | Preserves safety arguments when compute is consolidated. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | FFI/DFA, partition audit | `SCN-BODY-SYS-025`, `SCN-BODY-SYS-026` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-EEA-001 | SWE.1 | Software shall implement power-mode arbitration, wake-source debounce, NM sleep gating and eFuse group sequencing as specified software requirements with explicit safe-state reactions. | Converts SYS.2 power allocation into testable software behaviour. | QM / High | `REQ-BODY-SYS-001`, `REQ-ZC-POWER-001`, `REQ-ZC-POWER-002` | SIL, unit test | `SCN-ZC-POWER-001`, `SCN-ZC-POWER-002` |
| SWE1-EEA-002 | SWE.1 | Software shall implement signal supervision, E2E checks, plausibility, timeout handling, bus-off recovery and Dem event reporting for all routed and power-related signals. | Software is the final supervision point before actuation or forwarding. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-ZC-GATEWAY-007` | SIL, fault injection | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021`, `SCN-BODY-SYS-022` |
| SWE2-EEA-001 | SWE.2 | Zone ECU software shall partition `SWC-ZC-POWER`, `SWC-ZC-GATEWAY`, `SWC-ZC-IO` and `SWC-ZC-UPDATE` over AUTOSAR Classic RTE/VFB and BSW (Com, PduR, CanSM, LinSM, EthTSyn, StbM, Nm, Dem, Dcm, EcuM); HPC shall host isolated Adaptive/Classic/QM guests under a Type-1 hypervisor with safety-island supervision (partition map is (assumption)). | Separation of power, routing, I/O and update software supports FFI and independent verification. | ASIL B up to D (assumption) / High | `SWC-ZC-POWER`, `SWC-ZC-GATEWAY`, `SWC-ZC-IO`, `SWC-ZC-UPDATE` | Software architecture inspection, integration test | `SCN-BODY-SYS-026`, `SCN-ZC-GATEWAY-001` |
| SWE2-EEA-002 | SWE.2 | Software architecture shall define task periods (routing and power supervision 10 ms (illustrative), battery evaluation 100 ms (illustrative)), static priorities and WCET budgets per core, with no unbounded waiting on bus or service responses. | Bounded scheduling keeps routing and power reactions within FTTI. | QM / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-POWER-001`, `REQ-ZC-POWER-006` | WCET analysis, scheduling audit | `SCN-ZC-POWER-001` |
| SWE3-EEA-001 | SWE.3 | Module detailed design shall specify the power-mode arbitration state machine, CRC-protected routing table, dual-inverted enable storage, internal debounce counters, error return codes and Dem reporting per runnable. | Provides an unambiguous unit specification for implementation and unit verification. | ASIL B up to D (assumption) / High | `REQ-ZC-POWER-002`, `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-003` | Unit design review, unit test | `SCN-ZC-POWER-002`, `SCN-ZC-GATEWAY-003` |
| SWE4-EEA-001 | SWE.4 | Code-level design shall use MISRA C:2025 and CERT C patterns: static allocation only, no dynamic memory, bounded loops, explicit initialization, complementary dual-inverted enable checks, E2E CRC/counter verification before forwarding or actuation, and Dem_SetEventStatus on rejection. | Makes the safety and resource constraints statically analysable and testable. | ASIL B up to D (assumption) / High | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-ZC-GATEWAY-003` | Static analysis, MISRA check, unit test | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-027` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-EEA-001 | SYS.2 / SWE.1 | Gateway firewall shall enforce allowlists of CAN IDs, SOME/IP services and diagnostic addresses, payload format checks and rate limits, and shall log rejected frames with gPTP timestamps (rule thresholds (illustrative)). | Segmentation and policing limit lateral movement and DoS across domain and zonal buses; DoIP has no inherent authentication. | QM / High | `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016` | Fuzz test, penetration test, rule review | `SCN-BODY-SYS-016`, `SCN-ZC-GATEWAY-006` |
| SEC-EEA-002 | SWE.1 / SWE.2 | Reconfiguration of routing tables, firewall rules and variant coding shall be permitted only in an authenticated diagnostic session using UDS 0x29 SecureAccess and 0x2E/0x31 with standstill interlock. | Prevents unauthorized modification of safety-relevant routing and power configuration. | QM / High | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`, `REQ-ZC-GATEWAY-009` | Negative diagnostic test, security test | `SCN-BODY-SYS-014`, `SCN-ZC-GATEWAY-004` |
| SEC-EEA-003 | SYS.2 / HWE | HPC and zone controllers shall provide secure boot, hardware-backed key storage, debug protection, authenticated OTA with signature verification and rollback protection per ISO 24089 and UNECE R156 (key sizes and algorithms (assumption)). | Protects the update chain and software integrity across heterogeneous Classic, Adaptive and Linux/Android guests. | QM / High | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-019`, `REQ-BODY-SYS-030` | Boot-chain audit, OTA rollback test | `SCN-BODY-SYS-018`, `SCN-BODY-SYS-030` |
| SEC-EEA-004 | SWE.3 / SWE.4 | External wake, SOME/IP and diagnostic messages shall carry freshness/replay protection and be logged with synchronized timestamps; security events shall be mapped to OEM IDS reporting with rate-limited storage (illustrative). | Detects replay, jamming-induced false wake and unauthorized commands while preserving forensic evidence. | QM / Medium | `REQ-BODY-SYS-017`, `REQ-ZC-GATEWAY-005`, `REQ-ZC-GATEWAY-008` | Replay test, log audit | `SCN-BODY-SYS-017`, `SCN-ZC-GATEWAY-006` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-EEA-001 | Vehicle coordinates power modes and wake/sleep intent across domains without lost or spurious commands | `REQ-BODY-SYS-001`, `StR-BODY-PWR-003` | Vehicle test, HIL matrix |
| SYS.2 | SYS2-EEA-001 | Allocate functions to central HPC, zones and rim ECUs; define CAN FD/LIN/1000BASE-T1 routing and segmentation | `REQ-BODY-SYS-022`, `REQ-ZC-GATEWAY-001` | Routing review, HIL test |
| SWE.1 | SWE1-EEA-002 | Specify E2E, freshness, plausibility, timeout and bus-off reactions for all routed and power signals | `REQ-BODY-SYS-020`, `REQ-ZC-GATEWAY-003` | SIL, fault injection |
| SWE.3 | SWE3-EEA-001 | Detailed design of arbitration state machine, routing table lookup and dual-inverted enable storage | `REQ-ZC-POWER-002`, `REQ-ZC-GATEWAY-003` | Unit design review, unit test |
| SWE.4 | SWE4-EEA-001 | Static MISRA C:2025 implementation with bounded loops, E2E check and Dem guard before forwarding or actuation | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` | Static analysis, unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SF-EEA-001 | Safety Goal: no unintended actuation or delayed power/command arbitration causing unsafe vehicle state | ASIL B up to D (assumption) / vehicle FTTI pending HARA | `REQ-BODY-SYS-024`, `REQ-BODY-SYS-027` | HARA, FTA |
| SYS.2 | SF-EEA-002 | TSR: independent hardware eFuse disable gate, redundant safety feeder and defined safe state on feeder or supply fault | ASIL B up to D (assumption) / FTTI <=200 ms (illustrative) | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | HIL fault injection, bench trip timing |
| SWE.1 | SF-EEA-003 | SSR: E2E CRC/counter/DataID, freshness and plausibility with safe default on invalid or timed-out signal | ASIL B up to D (assumption) / 100 ms timeout (illustrative) | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003` | SIL, E2E fault injection |
| SWE.3 | SF-EEA-004 | Module safety mechanism: dual-inverted enable storage, supervision watchdog and safety-island monitor of HPC partitions | ASIL B up to D (assumption) / <=200 ms (illustrative) | `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | FFI/DFA, fault injection |
| SWE.4 | SF-EEA-005 | Code-level guard: complementary storage validation and E2E verification before action, Dem event with snapshot on rejection | ASIL B up to D (assumption) / synchronous in 10 ms task (illustrative) | `REQ-BODY-SYS-027`, `REQ-BODY-SYS-013` | Static analysis, unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-EEA-001 | Vehicle-level wake response <=200 ms (illustrative) and parked current <=20 mA average (illustrative assumption) | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005` | Vehicle soak, wake measurement |
| SYS.2 | NFR-EEA-004 | Zone transition <=200 ms (illustrative); CAN FD 64 byte payload, LIN 20 kbit/s, 1000BASE-T1 backbone, TSN/gPTP time base | `REQ-ZC-POWER-001`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-005` | HIL timing, bus conformance |
| SWE.1 | IF-EEA-004 | E2E CRC/counter/DataID, signal timeout, DoIP/UDS routing and AUTOSAR NM PNC supervision specified per signal | `REQ-BODY-SYS-020`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-006` | Interface inspection, SIL |
| SWE.3 | IF-EEA-005 | Time-base holder and timestamp API to Com/StbM, Dem and security log; holdover on grandmaster loss | `REQ-ZC-GATEWAY-005` | GM-loss injection, offset test |
| SWE.4 | NFR-EEA-006 | Bounded routing runnable WCET <=2 ms (illustrative), static <=256 KiB RAM (illustrative), no dynamic allocation | `REQ-ZC-GATEWAY-001`, `REQ-ZC-POWER-001` | WCET analysis, build report, static analysis |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-EEA-001 | Domain, zonal and hybrid topology portfolio with FFI and parked-current policy | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-026`, `StR-BODY-PWR-001` | Architecture review |
| SYS.1 | SYS1-EEA-002 | Vehicle sleep/wake and quiescent-current intent | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005` | Vehicle test |
| SYS.2 | SYS2-EEA-003 | Mixed-criticality allocation to HPC partitions and zone safety elements | `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | FFI/DFA, DFA |
| HWE.1 | HWE-EEA-001 | KL30/KL15/KL31 supply and ISO 16750-2:2023 electrical requirements | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-008`, `REQ-BODY-SYS-009` | Bench supply test |
| HWE.2 | HWE-EEA-003 | CAN FD/LIN/Ethernet PHY wake circuits, eFuse groups and hardware overcurrent disable | `REQ-ZC-POWER-004`, `REQ-ZC-POWER-005`, `REQ-ZC-GATEWAY-006` | Bench current and trip test |
| HWE.3 | HWE-EEA-005 | EMC, ISO 7637-2 transients, thermal derating and safety-island hardware partition | `REQ-BODY-SYS-010`, `REQ-BODY-SYS-011`, `REQ-ZC-POWER-007` | EMC, thermal and fault test |

## Vehicle-to-Stack Context Diagram

Sources: `DOM-EEA-001`, `SYS1-EEA-001`, `SYS2-EEA-001`, `SWE2-EEA-001`, `SWE3-EEA-001`, `SWE4-EEA-001`.

```mermaid
flowchart TD
    V["Vehicle and Driver - power modes, wake sources, commands"] --> D["DOM and SYS.1 - E/E policy, topology, FFI, quiescent budget"]
    D --> SYS["SYS.2 - central HPC, zone ECUs, CAN FD, LIN, 1000BASE-T1, gPTP"]
    SYS --> HW["HWE - KL30/KL15, SBC, transceivers, eFuses, safety island"]
    HW --> ECU["ECU platform - MCAL and AUTOSAR BSW"]
    ECU --> SWC["SWC - SWC-ZC-POWER, SWC-ZC-GATEWAY, SWC-ZC-IO, SWC-ZC-UPDATE"]
    SWC --> MOD["SWE.3 module - arbitration state machine, routing table, runnable"]
    MOD --> CODE["SWE.4 code - MISRA C:2025 guards, dual-inverted enable, E2E, Dem"]
```

## System Architecture Diagram

Illustrative hybrid topology; exact ECU count, bus rate and channel assignment are `(assumption)`. Sources: `SYS2-EEA-001`, `SYS2-EEA-002`, `SYS2-EEA-003`, `HWE-EEA-002`, `HWE-EEA-003`, `HWE-EEA-004`, `SF-EEA-002`.

```mermaid
flowchart LR
    BAT["KL30 battery and KL15 ignition"] --> PWR["Power distribution and eFuse groups"]
    PWR --> ZF["Zone Front ECU and gateway"]
    PWR --> ZR["Zone Rear ECU and gateway"]
    PWR --> HPC["Central HPC - hypervisor and safety island"]
    TST["Diagnostic tester - DoIP and UDS"] --> SW["1000BASE-T1 TSN switch backbone"]
    SW --> HPC
    SW --> ZF
    SW --> ZR
    HPC --> GM["Static gPTP grandmaster and StbM"]
    GM --> SW
    ZF --> CF["CAN FD body and chassis branch"]
    ZR --> CR["CAN FD rear branch"]
    ZF --> LF["LIN commander - rim sensors and actuators"]
    ZR --> LR["LIN commander - rear rim loads"]
    CF --> SAFE["Safe-state path - eFuse disable and redundant safety feeder"]
    PWR --> SAFE
    HPC --> SAFE
```

## Functional and Algorithmic Flow Diagram

Sources: `ALG-EEA-001`, `ALG-EEA-002`, `ALG-EEA-003`, `ALG-EEA-004`, `ALG-EEA-005`, `SF-EEA-003`. All timing values in decision gates are `(illustrative)`.

```mermaid
flowchart TD
    A["Power request or routed signal"] --> B{"E2E CRC, counter and freshness OK"}
    B -->|"no"| SAFE["Safe default, halt forward, Dem event"]
    B -->|"yes"| C{"20 ms debounce and plausibility OK"}
    C -->|"no"| SAFE
    C -->|"yes"| D["Power-mode arbitration by fixed priority"]
    D --> E["Gateway routing table lookup and SOME/IP or CAN FD or LIN mapping"]
    E --> F{"NM NO_COMMUNICATION >= 5 s and no wake source"}
    F -->|"yes"| G["Ordered eFuse shutdown and TC10 or CAN selective sleep"]
    F -->|"no"| H["Validate wake source and soft-start required eFuse groups"]
    G --> I["Parked low-power state with quiescent-current audit"]
    H --> J["Publish mode and restore functions"]
    E --> K{"gPTP offset and grandmaster OK"}
    K -->|"no"| L["Timestamp holdover and degraded time log"]
    K -->|"yes"| J
    SAFE --> M{"Fault cleared and recovery conditions met"}
    M -->|"yes"| D
```

## Interaction Sequence Diagram

Sources: `ALG-EEA-002`, `ALG-EEA-003`, `IF-EEA-006`, `SF-EEA-002`, `SEC-EEA-002`. Fault-injection timing and recovery thresholds are `(illustrative)`.

```mermaid
sequenceDiagram
    participant DRV as Driver or Vehicle
    participant SBC as SBC and Wake Logic
    participant HPC as Central HPC
    participant ZGW as Zone Gateway SWC
    participant RTE as AUTOSAR RTE
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester

    DRV->>SBC: Valid door or remote wake event
    SBC->>ZGW: Wake interrupt after 20 ms debounce
    ZGW->>RTE: Restore eFuse configuration and publish WAKE
    RTE->>HPC: SOME/IP mode notification with gPTP timestamp
    HPC-->>ZGW: RUN arbitration grant with E2E CRC and counter

    alt Network fault injection - CAN FD bus-off
        ZGW->>ZGW: CanSM bus-off detected
        ZGW-->>DEM: Report bus-off DTC with snapshot
        ZGW->>RTE: Mark failed-channel signals invalid
        RTE->>HPC: Degraded routing status over 1000BASE-T1
    else Power fault injection - undervoltage and feeder overcurrent
        SBC->>ZGW: Supply monitor and eFuse overcurrent trip
        ZGW->>RTE: Hardware disable faulted feeder within 200 ms
        ZGW-->>DEM: Report feeder fault with voltage snapshot
        HPC-->>ZGW: Safety island requests safe state on redundant path
    end

    TST->>ZGW: UDS 0x29 SecureAccess and 0x19 read DTC over DoIP
    ZGW->>DEM: Authorized diagnostic request after standstill check
    DEM-->>TST: DTC and freeze-frame response
    DRV->>SBC: Key-off and lock with no wake source
    ZGW->>RTE: NM NO_COMMUNICATION for 5 s then sleep entry
    RTE->>SBC: Request TC10 sleep and keep-alive only
```

## SWC and Software Architecture Diagram

Sources: `SWE2-EEA-001`, `SWE2-EEA-002`, `IF-EEA-003`, `IF-EEA-005`, `SF-EEA-004`. Partition assignment is `(assumption)` pending FFI analysis.

```mermaid
flowchart TD
    subgraph ZONE["Zone ECU - AUTOSAR Classic"]
        ZP["SWC-ZC-POWER"]
        ZG["SWC-ZC-GATEWAY"]
        ZI["SWC-ZC-IO"]
        ZU["SWC-ZC-UPDATE"]
        RTE["AUTOSAR RTE and VFB"]
        BSW["BSW - Com, PduR, CanSM, LinSM, EthTSyn, StbM, Nm"]
        DIAG["Dem and Dcm and EcuM"]
        MCAL["MCAL - CAN FD, LIN, Eth, eFuse, SBC drivers"]
        ZP --> RTE
        ZG --> RTE
        ZI --> RTE
        ZU --> RTE
        RTE --> BSW
        RTE --> DIAG
        BSW --> MCAL
    end
    subgraph HPCNODE["Central HPC - Type-1 hypervisor"]
        HV["Spatial and temporal isolation - MMU, IOMMU, SMMU"]
        VMQ["QM VM - IVI Linux or Android"]
        VMA["ADAS VM - Adaptive AUTOSAR"]
        VMS["Safety VM - Classic AUTOSAR or RTOS"]
        SI["Safety island MCU - lockstep and watchdog"]
        HV --> VMQ
        HV --> VMA
        HV --> VMS
        VMA --> SI
        VMS --> SI
    end
    BSW <--> ETH["1000BASE-T1 TSN switch and SOME/IP"]
    ETH <--> VMA
    ETH <--> VMS
    SI --> SAFEOUT["Fail-safe control outputs"]
```

## State Flow and State Machine

Illustrative vehicle power-mode state machine aligned with `SYS1-EEA-001`, `ALG-EEA-001`, `ALG-EEA-002`, `ALG-EEA-003`, `SF-EEA-002` and `REQ-ZC-POWER-001`; production vehicles add transport, factory and charging states.

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> SLEEP: battery connected and self-test passed
    SLEEP --> WAKE: valid debounced wake source
    WAKE --> ACC: unlocked or accessory request
    WAKE --> RUN: start or ready request
    ACC --> RUN: brake pressed and start
    RUN --> CRANK: starter engagement
    CRANK --> RUN: crank complete and voltage recovered
    RUN --> AFTER_RUN: ignition off with run-on task
    AFTER_RUN --> SLEEP: run-on complete and NM silent
    ACC --> SLEEP: lock or accessory timeout
    RUN --> SLEEP: power off and lock
    SLEEP --> SLEEP: NM NO_COMMUNICATION and no wake source
    RUN --> DEGRADED: bus-off or grandmaster loss
    DEGRADED --> RUN: channel recovered and E2E valid
    RUN --> SAFE_STATE: feeder fault or E2E violation
    DEGRADED --> SAFE_STATE: safety island trip
    SAFE_STATE --> ACC: fault cleared and watchdog satisfied
    SLEEP --> OFF: battery disconnect or transport isolation
    RUN --> SERVICE_UPDATE: authenticated UDS session and standstill
    SERVICE_UPDATE --> RUN: update verified and rollback check passed
    SERVICE_UPDATE --> SAFE_STATE: integrity check failed
```

## Module Design and Code-Level Design

**SWE.3 module contract** (`SWE3-EEA-001`, tracing `REQ-ZC-POWER-001`, `REQ-ZC-POWER-002`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`):

- Runnable: `Eea_PowerRoute_Main`, 10 ms periodic task (illustrative), WCET <=2 ms and RAM <=8 KiB for this module (illustrative).
- Inputs: `Rte_Read_Pwr_ModeRequest` (E2E-protected), `Rte_Read_Nm_PncRequest`, `Rte_Read_Gw_RxPdu` with CRC/counter/DataID, `Rte_Read_Pwr_BatteryVoltage_mV`, `Rte_Read_Efuse_Current_mA`.
- Outputs: `Rte_Write_Pwr_ModeState`, `Rte_Write_Efuse_EnableMask`, `Rte_Write_Gw_TxPdu` with recomputed E2E, `Dem_SetEventStatus` reporting.
- Internal data structures: `Eea_ModeStateType` state variable, `uint16_t u16_DebounceCnt` bounded by `EEA_DEBOUNCE_LIMIT`, `uint8_t au8_RouteTable[EEA_ROUTE_TABLE_SIZE]` static const CRC-protected mapping, `uint8_t u8_Enable` / `uint8_t u8_EnableInv` dual-inverted complementary storage, `uint32_t u32_LastSyncTime_us`.
- Error handling and return codes: `EEA_OK`, `EEA_E_E2E`, `EEA_E_TIMEOUT`, `EEA_E_PLAUS`, `EEA_E_ENABLE_INTEGRITY`, `EEA_E_ROUTE_INDEX`; any non-OK result suppresses forwarding or energisation, selects the defined safe state and reports a Dem event with snapshot.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative, compiled against AUTOSAR types):**

```c
/* Static allocation only; no malloc; E2E check before forwarding or actuation. */
#define EEA_ENABLE_ACTIVE     (0xA5U)
#define EEA_ENABLE_INACTIVE   (0x5AU)
#define EEA_DEBOUNCE_LIMIT    (2U)   /* 20 ms at 10 ms period (illustrative) */
#define EEA_ROUTE_TABLE_SIZE  (32U)  /* illustrative configuration size */

typedef enum
{
    EEA_OK = 0,
    EEA_E_E2E,
    EEA_E_TIMEOUT,
    EEA_E_PLAUS,
    EEA_E_ENABLE_INTEGRITY,
    EEA_E_ROUTE_INDEX
} Eea_ReturnType;

static uint8_t u8_Enable = EEA_ENABLE_INACTIVE;
static uint8_t u8_EnableInv = EEA_ENABLE_ACTIVE;
static uint16_t u16_DebounceCnt = 0U;
static uint8_t au8_RouteTable[EEA_ROUTE_TABLE_SIZE] = {0U};

extern boolean Eea_E2E_Check(const uint8_t * const pu8_Data,
                             uint8_t u8_Len,
                             uint8_t u8_Crc,
                             uint8_t u8_Counter,
                             uint16_t u16_DataId);

static Eea_ReturnType Eea_ValidateEnable(void)
{
    Eea_ReturnType e_Ret;

    if ((u8_Enable == EEA_ENABLE_ACTIVE) &&
        (u8_EnableInv == EEA_ENABLE_INACTIVE))
    {
        e_Ret = EEA_OK;
    }
    else
    {
        e_Ret = EEA_E_ENABLE_INTEGRITY;
    }

    return e_Ret;
}

void Eea_PowerRoute_Main(const uint8_t * const pu8_RxPdu,
                         uint8_t u8_RxCrc,
                         uint8_t u8_RxCounter,
                         uint16_t u16_RxDataId,
                         boolean b_ModeRequestValid,
                         uint16_t u16_VehSpd_kph,
                         uint8_t u8_RouteIndex)
{
    Eea_ReturnType e_Ret = EEA_OK;
    boolean b_E2EOk;
    uint8_t u8_Idx;
    uint8_t u8_MappedId = 0U;

    b_E2EOk = Eea_E2E_Check(pu8_RxPdu, 8U, u8_RxCrc, u8_RxCounter, u16_RxDataId);

    if ((b_E2EOk == FALSE) || (b_ModeRequestValid == FALSE))
    {
        e_Ret = EEA_E_E2E;
    }
    else if (u16_VehSpd_kph >= 300U) /* illustrative plausibility gate */
    {
        e_Ret = EEA_E_PLAUS;
    }
    else if (u8_RouteIndex >= EEA_ROUTE_TABLE_SIZE)
    {
        e_Ret = EEA_E_ROUTE_INDEX;
    }
    else
    {
        e_Ret = Eea_ValidateEnable();
        if (e_Ret == EEA_OK)
        {
            if (u16_DebounceCnt < EEA_DEBOUNCE_LIMIT)
            {
                u16_DebounceCnt++;
            }
            else
            {
                for (u8_Idx = 0U; u8_Idx < EEA_ROUTE_TABLE_SIZE; u8_Idx++)
                {
                    if (u8_Idx == u8_RouteIndex)
                    {
                        u8_MappedId = au8_RouteTable[u8_Idx];
                    }
                }
                (void)u8_MappedId; /* pass verified mapping to Rte_Write_Gw_TxPdu */
            }
        }
    }

    if (e_Ret != EEA_OK)
    {
        u8_Enable = EEA_ENABLE_INACTIVE;
        u8_EnableInv = EEA_ENABLE_ACTIVE;
        u16_DebounceCnt = 0U;
        (void)Dem_SetEventStatus(EEA_DEM_EVT_PWR_ROUTE_FAULT,
                                 DEM_EVENT_STATUS_FAILED);
    }
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| CAN FD is specified in ISO 11898-1:2024 (Edition 3, CAN CC/FD/XL); current high-speed PMA is ISO 11898-2:2026 (Edition 4), superseding withdrawn 2016 and 2024 editions; selective wake-up belongs to ISO 11898-2 | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [standard summary](../../book/08-standards/communication-and-diagnostic-standards.md) | Standard (corrected edition) |
| CAN FD allows payloads up to 64 byte with data-phase rates typically 2 or 5 Mbit/s | [ISO 11898-1:2015 abstract](https://www.iso.org/standard/63648.html), [Bosch CAN FD](https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/), [TI TCAN1042-Q1](https://www.ti.com/product/TCAN1042-Q1) | Standard / Vendor claim |
| LIN is standardized as ISO 17987; 2025 parts use commander/responder terminology, up to 20 kbit/s, 8 byte frames, schedule tables, go-to-sleep and wake commands | [ISO 17987-3:2025](https://www.iso.org/standard/85127.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html), [LIN-CIA standards](https://lin-cia.org/standards) | Standard |
| 1000BASE-T1 is IEEE 802.3bp-2016; SOME/IP R25-11 defines methods, events, fields and SOME/IP-SD; DoIP is ISO 13400-2 and UDS ISO 14229-1 | [AUTOSAR FO SOME/IP](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [ISO 13400-2](https://www.iso.org/standard/74785.html), [ISO 14229-1](https://www.iso.org/standard/72439.html), [standard summary](../../book/08-standards/communication-and-diagnostic-standards.md) | Standard |
| Automotive gPTP uses IEEE 802.1AS (2025 edition) with static topology and no BMCA; AUTOSAR maps EthTSyn to StbM; accuracy depends on oscillator, bridge count and configuration | [AUTOSAR FO TimeSync](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), [AUTOSAR CP EthTSyn](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf), [gateways chapter](gateways-and-networks.md) | Standard / Verified |
| TSN provides 802.1AS timing, scheduled traffic, frame preemption and shaping; AUTOSAR FO describes TSN features | [AUTOSAR FO TSN features](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf) | Standard |
| AUTOSAR NM PNC bit vector, CAN selective wake and OPEN Alliance TC10 LPS/WUR/WUP enable partial networking; TC10 global wake objective <=250 ms | [AUTOSAR FO NM](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf), [TI SLLA521B](https://www.ti.com/lit/an/slla521b/slla521b.pdf), [OPEN Alliance TC10](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) | Standard / Vendor claim |
| Published ECU and transceiver sleep benchmarks: 100 uA ECU example, LIN 1-8 uA, CAN 18-30 uA, TC10 PHY 35 uA; OEM parked-current service references 9-70 mA depending on model and soak protocol | [IEEE 802.3 RTPGE tutorial](https://grouper.ieee.org/groups/802/3/RTPGE/public/july12/hoganmuller_02a_0712.pdf), [TI SNLA411](https://www.ti.com/lit/an/snla411/snla411.pdf), [VW TSB](https://static.nhtsa.gov/odi/tsbs/2015/MC-10147825-9999.pdf), [GM TechLink](https://gm-techlink.com/wp-content/uploads/2021/01/GM_TechLink_24_Mid-December_2020.pdf), [power-modes chapter](power-modes.md) | Verified benchmark, not this vehicle's allocation |
| ISO 26262:2018 FFI for mixed-criticality coexistence and ISO 26262-9 ASIL decomposition; hypervisor pre-certification to ASIL D is a vendor claim tied to exact certificate scope | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [QNX Hypervisor for Safety 8.0](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf), [Vector MICROSAR Hypervisor](https://www.vector.com/en/product/microsar-hypervisor/) | Standard / Vendor claim |
| MISRA C:2025 is the current C guideline (published March 2025, supersedes MISRA C:2023) | [MISRA C:2025](https://misra.org.uk/product/misra-c2025/), [standard summary](../../book/08-standards/communication-and-diagnostic-standards.md) | Standard |
| Mixed domain/zonal production reality: Audi E3 1.2 five domain-oriented HPCs; BMW Neue Klasse four superbrains with zonal harness; McKinsey 2030 forecast 18 percent zonal / 48 percent domain / 34 percent distributed | [Audi E3 1.2](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925), [BMW press release PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf), [McKinsey](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | Vendor claim / Analyst forecast |
| 20 ms debounce, 5 s NM sleep delay, 200 ms transition FTTI, 100 ms signal timeout, 10 ms routing task, <=10 ms gateway latency, <=1 ms gPTP offset, <=20 mA parked target, 100 uA ECU allocation, DTC and ASIL assignments | Engineering assumptions in this document | (illustrative) / (assumption) |

## References

1. ASPICE 4.1 - Automotive SPICE Process Assessment Model, SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4 - [automotivespice.com](https://www.automotivespice.com/) - accessed 2026-12-25; Standard.
2. ISO 26262-1:2018, -3:2018, -6:2018, -9:2018 - [Part 1](https://www.iso.org/standard/68383.html), [Part 3](https://www.iso.org/standard/68385.html), [Part 6](https://www.iso.org/standard/68388.html), [Part 9](https://www.iso.org/standard/68391.html) - accessed 2026-12-25; Standard.
3. ISO 21448:2022 (SOTIF) - [iso.org](https://www.iso.org/standard/77490.html) - accessed 2026-12-25; Standard.
4. ISO/SAE 21434:2021 - [iso.org](https://www.iso.org/standard/70918.html) - accessed 2026-12-25; Standard.
5. UNECE R155 - [unece.org](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); UNECE R156 - [unece.org](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25; Standard (manufacturer CSMS/SUMS).
6. ISO 24089:2023 - [iso.org](https://www.iso.org/standard/77796.html) - accessed 2026-12-25; Standard.
7. ISO 11898-1:2024 and ISO 11898-2:2026 - [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) - accessed 2026-12-26; Standard.
8. ISO 17987-1/-2/-3/-4:2025 - [Part 1](https://www.iso.org/standard/85125.html), [Part 3](https://www.iso.org/standard/85127.html), [Part 4](https://www.iso.org/standard/85128.html) - accessed 2026-12-26; Standard.
9. ISO 14229-1 UDS and ISO 13400-2 DoIP - [ISO 14229-1](https://www.iso.org/standard/72439.html), [ISO 13400-2](https://www.iso.org/standard/74785.html) - accessed 2026-12-25; Standard.
10. ISO 16750-2:2023 and ISO 7637-2:2011 - [ISO 16750-2 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [ISO 7637-2 preview](https://preview.sist.si/sist-preview/50925/cb6a3838eb064cb1b2175258d6a49516/ISO-7637-2-2011.pdf) - accessed 2026-12-25; Standard.
11. AUTOSAR Classic Platform - [autosar.org](https://www.autosar.org/standards/classic-platform/); Adaptive Platform - [autosar.org](https://www.autosar.org/standards/adaptive-platform/) - accessed 2026-12-25; Standard.
12. AUTOSAR FO SOME/IP R25-11 - [PDF](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); TimeSync over Ethernet - [PDF](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf); Network Management - [PDF](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf); TSN Features - [PDF](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf) - accessed 2026-12-25; Standard.
13. OPEN Alliance TC10 Wake-up and Sleep Specification - [opensig.org PDF](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-25; Standard.
14. MISRA C:2025 - [misra.org.uk](https://misra.org.uk/product/misra-c2025/) - accessed 2026-12-25; Standard.
15. Bosch - The E/E architecture of the future - [bosch-mobility.com](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25; Vendor claim.
16. McKinsey - Getting ready for next-generation E/E architecture with zonal compute - [mckinsey.com](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25; Analyst forecast.
17. Audi E3 1.2 media release - [audi.com](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925); BMW Neue Klasse press release - [newsroom.bmwgroup.com PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25; Vendor claim.
18. QNX Hypervisor for Safety 8.0 product brief - [qnx.software PDF](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf); Vector MICROSAR Hypervisor - [vector.com](https://www.vector.com/en/product/microsar-hypervisor/) - accessed 2026-12-25; Vendor claim.
19. TI DP83TC813x-Q1 and SNLA411 - [datasheet](https://www.ti.com/lit/ds/symlink/dp83tc813s-q1.pdf), [application note](https://www.ti.com/lit/an/snla411/snla411.pdf); TI SLLA521B selective wake - [PDF](https://www.ti.com/lit/an/slla521b/slla521b.pdf) - accessed 2026-12-25; Vendor claim.
20. Repository chapter evidence: [domain-vs-zonal.md](domain-vs-zonal.md), [central-hpc.md](central-hpc.md), [gateways-and-networks.md](gateways-and-networks.md), [power-modes.md](power-modes.md) - accessed 2026-12-25; Verified repository baseline.

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
