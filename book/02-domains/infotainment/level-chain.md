# Level Chain - Infotainment and Cockpit Domain (CH-INF-001..004)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Infotainment / Cockpit domain owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-CDC-HMI-001`..`REQ-CDC-HMI-013`, `REQ-CDC-AUDIO-001`..`REQ-CDC-AUDIO-013`, `REQ-CDC-NAV-001`..`REQ-CDC-NAV-011`, `REQ-CDC-VSTATE-001`..`REQ-CDC-VSTATE-013`, `REQ-BODY-SYS-001`, `REQ-BODY-SYS-012`..`REQ-BODY-SYS-030`, `IF-CDC-HMI-*`, `IF-CDC-AUDIO-*`, `IF-CDC-NAV-*`, `IF-CDC-VSTATE-*`, `SWC-CDC-HMI`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, `SWC-CDC-VSTATE`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018 Parts 1/3/6/9; ISO 21448:2022; ISO/SAE 21434:2021; ISO 24089; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive; ISO 14229; ISO 11898; ISO 17987).  
**Domain ECU aliases:** the canonical controller folder is `ECU-IVI-CDC` (`ecus/cockpit-domain-controller/`); the domain README uses `ECU-INF-CDC` for the same controller class, plus proposed `ECU-INF-CLSTR`, `ECU-INF-DISP`, `ECU-INF-AMP` and `ECU-INF-RSE` labels for satellite ECUs. All satellite ECU identifiers are illustrative proposals, not allocated `ecus/` folders.

## Feature Scope and Assumptions

This chain decomposes the vehicle-level infotainment and cockpit intent - cluster and HMI, audio, navigation, phone and projection, media, rear-seat entertainment (RSE), camera display, and cockpit power/start-up - from DOM through SYS.1, SYS.2, HWE, SWE.1, SWE.2, SWE.3 and SWE.4 for the cockpit domain controller (`ECU-IVI-CDC` / `ECU-INF-CDC`), cluster and display ECUs, and the external audio amplifier. Safety-relevant telltales, cluster critical state, safety chimes and reverse-camera display are allocated to a separated safety island / safety VM path with an illustrative ASIL B baseline pending an OEM HARA (ISO 26262:2018 Part 3); general IVI, phone, media and RSE functions are QM with ISO 21448 SOTIF attention to mode confusion and distraction. All timing, FTTI, DTC, current, memory and threshold figures not fixed by a cited standard or public datasheet are marked `(illustrative)` or `(assumption)`; vendor ASIL and bus figures are explicitly marked vendor/unverified in `## Reality Cross-Check`. Non-goals: body, powertrain and ADAS actuation owned by other domains, cellular modem and RF hardware owned by connectivity, and ASIL assignment or safety certification claims for any specific production vehicle.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-INF-001 | DOM | The cockpit domain shall present cluster vehicle state and mandatory telltales, center HMI, audio, navigation, phone, media and RSE functions across cluster, center, HUD and rear displays under one domain policy. | Domain scope spans driver information and occupant entertainment; consistent state prevents conflicting driver messages. | ASIL B (cluster, illustrative) / QM (IVI) | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-001`, `REQ-CDC-NAV-003`, `REQ-BODY-SYS-028` | Inspection / Vehicle test | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002` |
| DOM-INF-002 | DOM | Telltale location, identification, colour, illumination and common-space priority shall comply with UN R121 (M and N vehicles) and FMVSS 101 (US), with priority telltales displacing lower-priority messages. | Regulatory driver-information requirement; common-space arbitration is a legal constraint, not an HMI preference. | ASIL B (illustrative) / Regulatory | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-BODY-SYS-028` | Regulation conformance / HIL video analyzer | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003` |
| DOM-INF-003 | DOM | Reverse-camera and indirect-vision display shall take display priority on reverse gear per UN R46 / UN R158 context and shall start before the full infotainment stack is ready. | Early-boot camera availability is a safety-relevant display obligation. | ASIL B (illustrative) / Regulatory | `REQ-CDC-HMI-013`, `REQ-CDC-VSTATE-002` | Vehicle test / Boot timing test | `SCN-CDC-HMI-006`, `SCN-CDC-HMI-012` |
| DOM-INF-004 | DOM | Driver visual-manual interaction shall follow OEM glance targets consistent with NHTSA voluntary guidance (individual glances <= 2 s, 85 percent of glances <= 2 s, cumulative eyes-off-road <= 12 s); video and text-entry lockouts apply while driving. | Distraction and mode-confusion mitigation per ISO 21448 SOTIF context. | QM / High | `REQ-CDC-HMI-006`, `REQ-CDC-VSTATE-006` | HMI usability test / Inspection | `SCN-CDC-HMI-005`, `SCN-CDC-VSTATE-008` |
| DOM-INF-005 | DOM | A single vehicle power-mode, wake and OTA-readiness policy from body/vehicle domains shall govern cockpit start-up, suspend and shutdown across all guests and satellite ECUs. | Coordinated sleep avoids quiescent-current drain and interrupted updates. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `REQ-CDC-VSTATE-005` | Integration test / Bench power measurement | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-INF-001 | SWE.1 / SWE.3 | `SWC-CDC-HMI` safety layer shall arbitrate telltales by fixed priority, enforce UN R121 common-space rules and run lamp-check / placeholder generation on cluster start-up. | Deterministic priority prevents masking of mandatory warnings. | ASIL B (illustrative) | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `SWC-CDC-HMI` | Unit test / HIL video analyzer | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003` |
| ALG-INF-002 | SWE.1 / SWE.3 | `SWC-CDC-AUDIO` shall arbitrate audio focus across safety chime, eCall, warning, navigation, phone, media and RSE zones, with ducking and pop-free unmute; safety chimes intercept all other audio. | Focus mixing preserves audibility of safety and emergency signals. | ASIL B (safety chime, illustrative) / QM (media) | `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-003`, `REQ-CDC-AUDIO-004` | Unit test / Acoustic HIL | `SCN-CDC-AUDIO-001`, `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-003` |
| ALG-INF-003 | SWE.1 / SWE.3 | `SWC-CDC-NAV` shall fuse GNSS with IMU and wheel-speed dead reckoning, reject implausible position/jumping and GNSS spoofing indicators, and degrade gracefully to last known valid pose. | Plausibility filtering reduces misleading guidance (SOTIF). | QM / Medium | `REQ-CDC-NAV-001`, `REQ-CDC-NAV-010`, `REQ-CDC-NAV-008` | SIL / HIL GNSS simulation | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-011` |
| ALG-INF-004 | SWE.1 / SWE.3 | Staged cold start shall bring the safety island and default telltales first (<= 500 ms illustrative), then cluster critical state (<= 2 s illustrative) and EVS camera view (<= 2 s of reverse illustrative), then center home (<= 15 s illustrative) and map (<= 30 s illustrative); if an HPC service does not answer within its timeout (50 ms ack / 200 ms heartbeat illustrative), the HMI shall switch to a degraded trusted view. | Cluster-critical-state priority and bounded HPC service timeout keep mandatory driver information visible while QM services boot or fail. | ASIL B (cluster path, illustrative) / QM (HPC UI) | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-013` | Boot timing test / Fault injection | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003`, `SCN-CDC-VSTATE-013` |
| ALG-INF-005 | SWE.1 / SWE.3 | Phone integration (Bluetooth HFP/A2DP/AVRCP/PBAP/MAP and projection) and media playback shall obey a single focus owner and priority order, with driving lockout for video and rear-zone isolation for RSE. | Prevents driver distraction and audio leakage from rear-seat entertainment. | QM / High | `REQ-CDC-AUDIO-008`, `REQ-CDC-AUDIO-009`, `REQ-CDC-HMI-006`, `REQ-CDC-VSTATE-006` | Integration test / HIL | `SCN-CDC-AUDIO-007`, `SCN-CDC-HMI-005` |
| ALG-INF-006 | SWE.1 / SWE.3 | `SWC-CDC-VSTATE` shall debounce and check plausibility of speed, gear, standstill and power-mode signals (E2E and timeout supervised; 20 ms cycle and 100 ms timeout illustrative) before publishing safety-tagged VehicleState. | Stale or corrupted vehicle state must not drive telltales or restrictions. | ASIL B (illustrative) | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-004`, `REQ-BODY-SYS-020` | Unit test / Signal fault injection | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-005` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-INF-001 | SYS.2 / SWE.3 | Cold-start and degraded-mode timing targets: safety-island defaults <= 500 ms, cluster first frame <= 2 s, rear-camera first frame <= 500 ms from stream start and >= 10 fps once active (AAOS EVS vendor target), center home <= 15 s, map <= 30 s (all illustrative except cited EVS vendor figures). | Availability of safety and regulatory output precedes comfort functions. | ASIL B (safety path, illustrative) / QM | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-009`, `REQ-CDC-HMI-013`, `SCN-CDC-HMI-001` | Boot measurement / Video analyzer | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-012` |
| NFR-INF-002 | SYS.2 / SWE.3 | WCET budgets (illustrative): VSTATE acquisition 2 ms / 10 ms, VSTATE state machine 3 ms / 20 ms, HMI telltale supervision 2 ms / 20 ms, audio focus 2 ms / 10 ms, map rendering 5 ms CPU per frame; safety-island telltale reaction <= 200 ms and safety chime <= 100 ms (illustrative FTTI). | Temporal partitioning and bounded execution support FFI and deadline guarantees. | ASIL B (illustrative) | `REQ-CDC-HMI-003`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-002`, `REQ-CDC-NAV-008` | WCET analysis / Timing test | `SCN-CDC-HMI-002`, `SCN-CDC-AUDIO-002` |
| NFR-INF-003 | SYS.2 / HWE | Resource budgets (illustrative): `VM-SAFE` 256-512 MB, `VM-AUDIO` 256-512 MB, `VM-IVI` 8-24 GB class; 1-4 display pipelines with reserved hardware overlay layer; >= 20 percent A2B/TDM channel headroom; A/B slots for hypervisor, guests and map store; KL30 quiescent current single-digit mA class. | Static budgeting prevents QM growth from starving safety partitions and supports rollback. | QM / High | `REQ-CDC-VSTATE-005`, `REQ-CDC-NAV-002`, `REQ-CDC-HMI-008`, `REQ-CDC-AUDIO-005` | Resource audit / Bench current measurement | `SCN-CDC-VSTATE-006`, `SCN-CDC-NAV-006` |
| NFR-INF-004 | SWE.2 / SWE.3 | Touch-to-photon latency and HMI frame rate shall meet OEM usability targets (illustrative: <= 100 ms touch-to-photon, 60 fps QM composition where GPU budget permits) without violating safety overlay deadlines. | Responsiveness and predictable composition avoid driver frustration and SOTIF concerns. | QM / Medium | `REQ-CDC-HMI-004`, `REQ-CDC-NAV-008` | PERF test / Trace analysis | `SCN-CDC-HMI-004` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-INF-001 | SYS.2 / SWE.2 | Vehicle signals (speed, wheel speeds, gear, parking brake, door/lock, power mode, warning requests) shall arrive over CAN FD per ISO 11898-1/2 via gateway, with E2E protection and timeout supervision on safety-tagged signals (20 ms cycle / 100 ms timeout illustrative). | E2E and timeout detection prevent stale values reaching cluster and restrictions. | ASIL B (illustrative) | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-CDC-VSTATE-001`, `IF-CDC-VSTATE-001` | HIL / E2E fault injection | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` |
| IF-INF-002 | SYS.2 / SWE.2 | Service-oriented cockpit interfaces shall use Automotive Ethernet (100/1000BASE-T1) with SOME/IP per AUTOSAR FO and gPTP synchronisation; HPC service ack timeout 50 ms and heartbeat 200 ms (illustrative) trigger degraded HMI. | Bounded service supervision enables deterministic fallback when QM services stall. | ASIL B (fallback, illustrative) / QM | `REQ-CDC-VSTATE-004`, `REQ-CDC-HMI-011`, `IF-CDC-VSTATE-004` | Network test / Fault injection | `SCN-CDC-VSTATE-002`, `SCN-CDC-HMI-011` |
| IF-INF-003 | SYS.2 / HWE | Cluster, center, HUD and RSE display links shall use point-to-point SerDes (GMSL or FPD-Link, vendor/illustrative) carrying video plus bidirectional I2C/GPIO back channel for touch, backlight and link diagnostics; safety overlay uses a reserved hardware layer. | SerDes back channel integrates display ECU control and link health without a separate harness. | ASIL B (overlay, illustrative) / QM | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-008`, `IF-CDC-HMI-003`, `IF-CDC-HMI-004` | Bench SerDes test / Video analyzer | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-008` |
| IF-INF-004 | SYS.2 / HWE | Audio transport shall use A2B (vendor/illustrative) or I2S/TDM between CDC, amplifier, microphones and ANC sensors, carrying control, clock and bus power with open/short diagnostics; safety chime has a direct safety-island trigger path. | A separated chime path survives QM audio service failure. | ASIL B (chime, illustrative) / QM | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `IF-CDC-AUDIO-004` | HIL / Bus fault injection | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` |
| IF-INF-005 | SYS.2 / HWE | Power-mode handshake between VMCU and application SoC (SPI exposed in Vehicle HAL) and wake lines shall coordinate Off, Standby, Suspend, Active and Degraded modes; GNSS/IMU and rear-camera links feed NAV and EVS respectively. | Coordinated power state prevents display blanking or audio pops on transitions. | QM / High | `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`, `REQ-CDC-HMI-013`, `REQ-CDC-NAV-001` | Bench power test / Integration test | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` |
| IF-INF-006 | SYS.2 / SWE.1 | Diagnostics shall support UDS (ISO 14229-1) over DoIP (ISO 13400-2) and gateway-routed CAN, with DTC storage, freeze frames, display/touch/speaker/camera test routines, variant coding and SecureAccess 0x29 gating of privileged services. | Service and field diagnostics require authenticated access and traceable fault evidence. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-CDC-HMI-010`, `REQ-CDC-AUDIO-011` | Diagnostic conformance test | `SCN-CDC-VSTATE-012`, `SCN-CDC-HMI-010` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-INF-001 | SYS.1 | Safety Goal: mandatory cluster telltales, speed and gear indication, and safety chimes shall remain present and legible in all operational and degraded states determined by the OEM HARA. | Loss or misleading presentation of mandatory driver information is the cockpit safety hazard; ASIL is HARA-derived, not assumed. | ASIL B (illustrative, pending HARA) | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-AUDIO-002`, `REQ-BODY-SYS-028` | HARA / FTA / HIL fault injection | `SCN-CDC-HMI-002`, `SCN-CDC-AUDIO-002` |
| SF-INF-002 | SYS.2 | TSR: the safety island / `VM-SAFE` path shall generate or regenerate mandatory telltales, placeholder screens and the direct safety chime within FTTI (illustrative: <= 200 ms telltale, <= 100 ms chime) when a QM guest, HPC service or display link fails; safe state is mandatory telltales plus muted non-safety audio. | Safety path must be independent of QM guests and bounded in time. | ASIL B (illustrative) | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-009`, `REQ-BODY-SYS-026` | Fault injection / FFI analysis | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003`, `SCN-CDC-AUDIO-004` |
| SF-INF-003 | SWE.1 | SSR: `SWC-CDC-VSTATE` and `SWC-CDC-HMI` shall check E2E CRC/counter, signal timeout and speed/standstill plausibility before updating safety-tagged state, and report failures to Dem with stale-value masking. | Prevents corrupted or frozen signals from driving warnings. | ASIL B (illustrative) | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-011`, `REQ-BODY-SYS-021` | Unit test / Fault injection | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` |
| SF-INF-004 | SWE.3 | Module safety mechanism: telltale priority arbiter and chime-escalation state machine shall use dual-inverted safety storage (`u16_Enable` and `u16_EnableInv`) plus watchdog heartbeat from `VM-SAFE` to safety island; mismatch forces the safe state. | Dual-inverted storage detects single-bit corruption and stuck enable paths. | ASIL B (illustrative) | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-012`, `SWC-CDC-HMI` | Unit test / Bit-flip fault injection | `SCN-CDC-HMI-002`, `SCN-CDC-VSTATE-009` |
| SF-INF-005 | SWE.4 | Code-level safety guard: no safety output shall be written unless E2E status is valid, dual-inverted storage agrees, HPC service timeout has not expired, and Dem event status is evaluated; any failed guard selects degraded HMI / safe state. | Defensive coding closes timing and data-integrity gaps at the actuation point. | ASIL B (illustrative) | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-012`, `REQ-CDC-VSTATE-004` | Static analysis / Unit test / Coverage | `SCN-CDC-HMI-003`, `SCN-CDC-VSTATE-002` |
| SF-INF-006 | SYS.2 | Freedom from interference (ISO 26262-9): hypervisor spatial/temporal partitioning, IOMMU/MPU protection, restricted shared memory, separate display overlay and audio safety paths, and independent watchdog supervision shall isolate QM guests from safety elements. | Isolation is necessary for coexistence of QM Android/Linux and safety VM/safety island; isolation alone does not prove FFI. | ASIL B (illustrative) | `REQ-BODY-SYS-026`, `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-011` | FFI analysis / Penetration test | `SCN-CDC-HMI-011`, `SCN-CDC-VSTATE-009` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-INF-001 | HWE.1 | The cockpit SoC/board shall provide a lockstep safety island or companion safety MCU with independent clock, RAM, watchdog and CAN FD path for telltale, chime and power supervision (ASIL D-capable island is a vendor/illustrative claim; OEM HARA decides the goal). | A separated hardware element supports an independent safe-state path. | ASIL B (illustrative) | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-009`, `REQ-BODY-SYS-026` | HW inspection / Fault injection | `SCN-CDC-HMI-011`, `SCN-CDC-VSTATE-009` |
| HWE-INF-002 | HWE.2 | Cluster and display ECUs shall provide SerDes deserializer, display controller, touch controller, backlight PWM/SPI/I2C driver, PMIC and housekeeping MCU; AEC-Q100 grade 2 display-link temperature range (-40 degC to 105 degC) is a vendor datasheet figure for DS90UB983-Q1 (vendor claim). | Display and backlight health affect legibility and lamp-check evidence. | ASIL B (cluster overlay, illustrative) / QM | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-008`, `IF-CDC-HMI-003` | Bench thermal / EMC / Link test | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-008` |
| HWE-INF-003 | HWE.2 | The audio amplifier ECU shall provide Class-D channels, DSP, A2B main/subnode or I2S/TDM interface, speaker open/short load diagnostics and a direct safety-chime input from the safety island; A2B 50 Mbps / about 50 us / 50 W figures are vendor claims and remain unverified. | Amplifier and bus faults must not silence safety chimes without detection. | ASIL B (chime path, illustrative) / QM | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `REQ-CDC-AUDIO-011` | Amplifier bench test / Bus fault injection | `SCN-CDC-AUDIO-003`, `SCN-CDC-AUDIO-004` |
| HWE-INF-004 | HWE.3 | KL30/KL15 virtual wake lines, VMCU SPI handshake, HSM root of trust and power-rail sequencing shall keep wake logic alive in Standby while gating SoC rails; ESD (ISO 10605), EMC and thermal derating shall be verified for the cockpit harness. | Power sequencing and hardware trust anchor are prerequisites for fast, safe boot and low quiescent current. | QM / High | `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`, `REQ-CDC-HMI-012`, `REQ-BODY-SYS-023` | Bench power / EMC test | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-INF-001 | SYS.1 | The vehicle shall provide cluster and driver-information presentation, telltales, audio, navigation, phone, media and RSE as a customer-visible cockpit function with defined cold-start availability and regulatory compliance. | Stakeholder-level cockpit intent before ECU allocation. | ASIL B (cluster, illustrative) / QM | `REQ-BODY-SYS-028`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-001`, `REQ-CDC-NAV-003` | Vehicle test / Inspection | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-002` |
| SYS1-INF-002 | SYS.1 | On power-on or wake, mandatory telltales and cluster critical state shall become visible before non-safety IVI content; on HPC service failure the vehicle shall present a degraded but legible driver view. | Cluster-critical-state priority protects driver awareness during start-up and partial failure. | ASIL B (illustrative) | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-013` | Boot timing / HIL fault injection | `SCN-CDC-HMI-001`, `SCN-CDC-HMI-003` |
| SYS2-INF-001 | SYS.2 | Allocate cluster and HMI safety layer, VSTATE and safety chime mirror to `ECU-IVI-CDC` safety island / `VM-SAFE`; allocate QM UI, NAV, phone and media to `VM-IVI`; allocate audio mixing to `VM-AUDIO`; allocate display termination to `ECU-INF-DISP` / `ECU-INF-CLSTR`, amplification to `ECU-INF-AMP` and rear media to `ECU-INF-RSE` (illustrative satellite labels). | Maps vehicle functions to concrete ECUs, partitions and satellite hardware (ASPICE SYS.3). | ASIL B (illustrative) / QM | `REQ-CDC-HMI-001`, `REQ-CDC-AUDIO-001`, `REQ-CDC-NAV-001`, `REQ-CDC-VSTATE-002`, `SWC-CDC-HMI` | Architecture review / Integration test | `SCN-CDC-HMI-001`, `SCN-CDC-AUDIO-001` |
| SYS2-INF-002 | SYS.2 | Allocate vehicle signals to CAN FD via gateway with E2E, service state to Automotive Ethernet SOME/IP with gPTP, video to GMSL/FPD-Link SerDes, audio to A2B or I2S/TDM, and diagnostics to UDS over DoIP (bus choices illustrative except cited standards). | Network allocation supports safety separation and service-oriented EV/OTA features. | ASIL B (safety signals, illustrative) / QM | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-012`, `IF-CDC-VSTATE-001` | Network integration / E2E test | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-012` |
| SYS2-INF-003 | SYS.2 | Allocate hardware and software elements of the safety path to independent CPU/time partitions with heartbeat and watchdog supervision; define safe state as mandatory telltales plus direct safety chime and muted non-safety audio. | Establishes TSR and FFI mechanism across HW/SW boundary. | ASIL B (illustrative) | `REQ-BODY-SYS-026`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-002` | FFI analysis / Fault injection | `SCN-CDC-HMI-011`, `SCN-CDC-AUDIO-002` |
| SYS2-INF-004 | SYS.2 | Coordinate cockpit start-up, suspend and shutdown with body power mode, network management and OTA gating through `SWC-CDC-VSTATE`; guests save state before sleep acknowledgement. | Prevents interrupted updates and uncoordinated power-down. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-008` | HIL power test / Integration test | `SCN-CDC-VSTATE-006`, `SCN-CDC-VSTATE-007` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-INF-001 | SWE.1 | Software requirements shall specify E2E checking, plausibility, signal-timeout handling, driving restriction flags, telltale arbitration and Dem reporting for `SWC-CDC-VSTATE`, `SWC-CDC-HMI`, `SWC-CDC-AUDIO` and `SWC-CDC-NAV`. | SWE.1 makes SSR and diagnostic behaviour testable before architecture design. | ASIL B (safety SWCs, illustrative) / QM | `REQ-CDC-VSTATE-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-010` | SIL / Inspection | `SCN-CDC-VSTATE-005`, `SCN-CDC-HMI-002` |
| SWE1-INF-002 | SWE.1 | Software shall publish a bounded, versioned VehicleState and HPC service contract with freshness timestamps and explicit degraded-mode fields; missing fields default to safe placeholder values. | Consumers need explicit validity to avoid stale or partial HMI rendering. | ASIL B (safety fields, illustrative) / QM | `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-012`, `REQ-CDC-HMI-001` | Interface test / SIL | `SCN-CDC-VSTATE-002`, `SCN-CDC-HMI-001` |
| SWE2-INF-001 | SWE.2 | Software architecture shall host AUTOSAR Classic safety-island SWCs, Adaptive AUTOSAR / QNX OS for Safety in `VM-SAFE`, Linux or QNX audio in `VM-AUDIO`, and Android Automotive or Linux in `VM-IVI` under a Type 1 hypervisor, using `ara::com`/SOME/IP, RTE/VFB and virtio/vsock channels (QNX/AAOS ASIL claims are vendor/unverified). | Mixed-criticality coexistence of QM and safety workloads requires explicit partitioning and allow-listed IPC. | ASIL B (illustrative) / QM | `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, `REQ-BODY-SYS-026` | Architecture review / Integration test | `SCN-CDC-HMI-011`, `SCN-CDC-VSTATE-009` |
| SWE2-INF-002 | SWE.2 | SWC partitioning shall keep telltale arbitration and VehicleState validity in `VM-SAFE`, the safety-island chime mirror outside QM guests, and phone/media/RSE/navigation apps in `VM-IVI` with no direct write access to safety display layers or CAN safety frames. | Enforces least privilege and FFI at software architecture level. | ASIL B (illustrative) / QM | `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-006`, `REQ-CDC-VSTATE-009` | Static architecture check / Penetration test | `SCN-CDC-HMI-011`, `SCN-CDC-AUDIO-010` |
| SWE3-INF-001 | SWE.3 | Detailed design shall define runnables, fixed task periods, static lookup tables for telltale/chime priority, state machines for cold start and degraded HMI, and explicit return codes (`INF_OK`, `INF_E_E2E`, `INF_E_TIMEOUT`, `INF_E_PLAUS`, `INF_E_SAFE`). | Deterministic module contracts enable unit verification and WCET analysis. | ASIL B (illustrative) / QM | `REQ-CDC-HMI-003`, `REQ-CDC-AUDIO-003`, `REQ-CDC-VSTATE-002`, `SWC-CDC-HMI` | Unit test / Design inspection | `SCN-CDC-HMI-002`, `SCN-CDC-VSTATE-001` |
| SWE3-INF-002 | SWE.3 | Safety-critical enable/state storage shall use dual-inverted variables, and every HPC service request shall carry a deadline timestamp checked by the degraded-HMI module before display commit. | Detects bit corruption and bounds stale HPC data. | ASIL B (illustrative) | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-012`, `REQ-CDC-HMI-001` | Unit test / Fault injection | `SCN-CDC-HMI-003`, `SCN-CDC-HMI-011` |
| SWE4-INF-001 | SWE.4 | Code shall use static allocation only (no dynamic memory in safety paths), bounded loops, explicit initialisation, MISRA C:2025 and CERT C compliance, E2E CRC/counter checks before state update, and Dem event reporting on invalid input. | Prevents nondeterminism, memory corruption and undetected communication faults. | ASIL B (illustrative) / QM | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-011`, `REQ-CDC-HMI-011` | Static analysis / Unit test | `SCN-CDC-VSTATE-005`, `SCN-CDC-VSTATE-010` |
| SWE4-INF-002 | SWE.4 | Every safety output write shall be guarded by dual-inverted agreement, freshness/deadline validation and a fallback branch to degraded HMI or safe state; unit tests shall cover guard branches to the ASIL-appropriate coverage target. | Verifiable defensive code at the module boundary. | ASIL B (illustrative) | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-012` | Static analysis / MC-DC unit test | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-INF-001 | SYS.2 / SWE.1 | Hardware root of trust shall verify bootloader, hypervisor, safety-island firmware and guest images before release; debug interfaces shall be locked in production and security events logged. | Prevents unauthorised code from reaching the safety path. | QM / High (security) | `REQ-CDC-HMI-012`, `REQ-CDC-VSTATE-010`, `REQ-BODY-SYS-016` | Penetration test / Boot chain audit | `SCN-CDC-HMI-010`, `SCN-CDC-VSTATE-012` |
| SEC-INF-002 | SYS.2 / SWE.1 | Hypervisor isolation, SELinux/app sandbox, VHAL property permissions and service-ID allow-lists shall block QM guest compromise from reaching safety telltales, safety chimes, camera bypass and safety-island CAN. | Compromise of IVI must not escalate into a safety hazard (FFI and security). | ASIL B (safety boundary, illustrative) / QM | `REQ-CDC-HMI-011`, `REQ-CDC-HMI-012`, `REQ-CDC-VSTATE-009`, `REQ-BODY-SYS-026` | Penetration test / FFI analysis | `SCN-CDC-HMI-011`, `SCN-CDC-VSTATE-009` |
| SEC-INF-003 | SWE.1 / SWE.2 | Bluetooth pairing, PBAP/MAP consent, USB data-port policy, projection session authentication and microphone in-use indication shall protect privacy; contacts, call logs and location history shall be deleted on unpair, user change, valet mode or factory reset. | Cockpit wireless and personal-data surfaces are empirically targeted. | QM / High (security/privacy) | `REQ-CDC-AUDIO-012`, `REQ-CDC-NAV-006`, `REQ-CDC-AUDIO-008`, `REQ-BODY-SYS-016` | Penetration test / Privacy audit | `SCN-CDC-AUDIO-010`, `SCN-CDC-NAV-007` |
| SEC-INF-004 | SYS.2 / SWE.1 | OTA and map updates shall verify package signatures, enforce parked/state-of-charge/temperature preconditions via `SWC-CDC-VSTATE`, use A/B or virtual A/B slots with rollback and post-update self-test, and keep SUMS/RXSWIN evidence per UN R156 and ISO 24089; privileged UDS services require SecureAccess 0x29. | Authenticated, recoverable updates satisfy R155/R156 interface constraints and map-integrity needs. | QM / High (regulatory) | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-030`, `REQ-CDC-NAV-002`, `REQ-CDC-NAV-005`, `REQ-CDC-VSTATE-008` | Update fault-injection / Diagnostic test | `SCN-CDC-VSTATE-003`, `SCN-CDC-NAV-006` |

## Level Chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-INF-001 | Functional and algorithmic chain record for infotainment and cockpit, DOM -> SWE.4 | `REQ-CDC-HMI-001..013`; `REQ-CDC-AUDIO-001..013`; `REQ-CDC-NAV-001..011`; `REQ-CDC-VSTATE-001..013` | Chain trace review |
| SYS.1 | SYS1-INF-001 | Customer-visible cluster, telltales, HMI, audio, navigation, phone, media and RSE with cold-start availability and regulatory compliance | `REQ-BODY-SYS-028`, `REQ-CDC-HMI-002` | Vehicle test / Inspection |
| SYS.2 | SYS2-INF-001 | Allocate safety layer and VSTATE to `VM-SAFE` / safety island, QM UI and NAV to `VM-IVI`, audio to `VM-AUDIO`, displays/amp/RSE to satellite ECUs; staged boot gives cluster priority over HPC services | `REQ-CDC-HMI-001`, `REQ-CDC-VSTATE-002`, `SWC-CDC-HMI` | Architecture review / Boot timing test |
| SWE.1 | SWE1-INF-001 | Specify E2E, plausibility, timeout, telltale priority, audio focus and HPC service-deadline behaviour for all four CDC SWCs | `REQ-CDC-VSTATE-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-001` | SIL / Inspection |
| SWE.3 | SWE3-INF-001 | Runnables with static priority tables, cold-start/degraded-HMI state machines, dual-inverted safety storage and explicit return codes | `REQ-CDC-HMI-003`, `REQ-CDC-VSTATE-002`, `SWC-CDC-HMI` | Unit test / Design inspection |
| SWE.4 | SWE4-INF-002 | Guarded commit: check E2E, deadline and dual-inverted agreement before writing telltale or audio safety output; else degraded HMI | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-012` | Static analysis / MC-DC unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-INF-002 | ISO 26262 safety chain record for cockpit cluster, telltales, chimes and camera, Safety Goal -> code guard | ASIL B (illustrative, pending HARA) | `REQ-CDC-HMI-002`; `REQ-CDC-AUDIO-002`; `REQ-CDC-VSTATE-009`; `REQ-BODY-SYS-026`; `REQ-BODY-SYS-028` | Chain trace review |
| SYS.1 | SF-INF-001 | Safety Goal: mandatory telltales, speed/gear and safety chimes present and legible in all operational and degraded states | ASIL B (illustrative, HARA pending) | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-BODY-SYS-028` | HARA / FTA / HIL |
| SYS.2 | SF-INF-002 | TSR: safety island / `VM-SAFE` regenerates mandatory telltales and direct chime on QM guest or HPC service failure; mandatory telltales plus muted non-safety audio as safe state | ASIL B (illustrative); FTTI <= 200 ms telltale, <= 100 ms chime (illustrative) | `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-002`, `REQ-BODY-SYS-026` | Fault injection / FFI analysis |
| SWE.1 | SF-INF-003 | SSR: E2E CRC/counter, signal timeout and speed/standstill plausibility with stale-value masking and Dem reporting | ASIL B (illustrative); 20 ms acquisition, 100 ms timeout (illustrative) | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-BODY-SYS-021` | Unit test / Signal fault injection |
| SWE.3 | SF-INF-004 | Module safety mechanism: priority arbiter, chime escalation, dual-inverted storage and watchdog heartbeat between `VM-SAFE` and safety island | ASIL B (illustrative) | `REQ-CDC-HMI-002`, `REQ-CDC-VSTATE-012`, `SWC-CDC-HMI` | Unit test / Bit-flip injection |
| SWE.4 | SF-INF-005 | Defensive code guard: no actuation without valid E2E, matching dual-inverted pair and unexpired HPC deadline; Dem status checked on every failure branch | ASIL B (illustrative) | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-011` | Static analysis / Coverage |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-INF-003 | Non-functional and interface chain record for cockpit cold start, buses, resources and diagnostics | `REQ-CDC-HMI-001`; `REQ-BODY-SYS-012`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `IF-CDC-VSTATE-001` | Chain trace review |
| SYS.1 | NFR-INF-001 | Cold-start availability: safety defaults <= 500 ms, cluster/EVS <= 2 s, center home <= 15 s, map <= 30 s; EVS >= 10 fps (AAOS vendor target), all illustrative unless cited | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-013` | Boot timing measurement / Video analyzer |
| SYS.2 | IF-INF-001 | CAN FD vehicle signals with E2E and timeout, Ethernet SOME/IP + gPTP with 50 ms ack / 200 ms heartbeat (illustrative), SerDes video and A2B/I2S audio, UDS over DoIP | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `IF-CDC-VSTATE-001`, `REQ-BODY-SYS-012` | Network integration / E2E fault injection |
| SWE.1 | IF-INF-006 | Bounded HPC service interface with freshness timestamps and degraded-mode fields; Dem DTC and freeze-frame reporting per UDS | `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-011`, `REQ-BODY-SYS-013` | Interface test / Diagnostic conformance |
| SWE.3 | NFR-INF-002 | Task periods and WCET budgets (VSTATE 2 ms/10 ms, HMI 2 ms/20 ms, audio focus 2 ms/10 ms, map 5 ms/frame; all illustrative) | `REQ-CDC-HMI-003`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-008` | WCET analysis / Timing test |
| SWE.4 | NFR-INF-003 | Static allocation, bounded loops, no QM dynamic memory in safety path, resource budgets (`VM-SAFE` 256-512 MB, `VM-AUDIO` 256-512 MB, illustrative) | `REQ-CDC-VSTATE-005`, `REQ-CDC-AUDIO-005`, `REQ-CDC-HMI-008` | Static analysis / Resource audit |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-INF-004 | Hardware and domain chain record for cockpit SoC, safety island, displays, audio amplifier and power | `REQ-CDC-HMI-008`; `REQ-CDC-AUDIO-005`; `REQ-CDC-VSTATE-005`; `REQ-BODY-SYS-026` | Chain trace review |
| DOM | DOM-INF-002 | UN R121 / FMVSS 101 telltale rules, UN R46/R158 camera display priority and NHTSA glance guidance bound cockpit intent | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-013` | Regulation conformance / HMI review |
| SYS.1 | SYS1-INF-002 | Cluster-critical state and mandatory telltales visible before non-safety IVI; degraded legible view on HPC service loss | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011` | Boot timing / HIL fault injection |
| SYS.2 | SYS2-INF-003 | Independent safety island / `VM-SAFE` partition with CAN FD E2E, reserved display overlay, direct chime path and watchdog | `REQ-BODY-SYS-026`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-002` | FFI analysis / Architecture review |
| HWE.1 | HWE-INF-001 | Lockstep safety island or companion safety MCU with independent clock, RAM and watchdog; ASIL D island capability is a vendor claim | `REQ-CDC-HMI-002`, `REQ-CDC-VSTATE-009` | HW inspection / Fault injection |
| HWE.2 | HWE-INF-002 | SerDes display links and display ECU backlight/PMIC/touch; DS90UB983-Q1 AEC-Q100 grade 2 figure is a vendor datasheet claim | `REQ-CDC-HMI-008`, `IF-CDC-HMI-003` | Bench thermal / Link diagnostics test |
| HWE.3 | HWE-INF-003 | A2B or I2S/TDM audio amplifier with load diagnostics and direct safety-chime input; A2B quantitative figures are vendor/unverified | `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `REQ-CDC-AUDIO-011` | Amplifier bench / Bus fault injection |

## Vehicle-to-Stack Context Diagram

This diagram traces DOM-INF-001, SYS1-INF-001, SYS2-INF-001, SWE2-INF-001, SWE3-INF-001 and SWE4-INF-002 from vehicle driver intent down to guarded code, and anchors to `REQ-CDC-HMI-002`, `REQ-CDC-VSTATE-001` and `REQ-BODY-SYS-028`.

```mermaid
flowchart TD
    V["Vehicle and Driver"] --> DOM["DOM-INF: cockpit policy, UN R121, FMVSS 101, NHTSA glance guidance"]
    DOM --> S1["SYS1-INF: cluster, telltales, HMI, audio, nav, phone, media, RSE"]
    S1 --> S2["SYS2-INF: ECU-IVI-CDC and satellite ECU allocation, FFI, safe state"]
    S2 --> HW["HWE-INF: safety island, SerDes displays, A2B amplifier, VMCU power"]
    HW --> SW2["SWE2-INF: Classic safety island, QNX or Linux VM-SAFE, AAOS VM-IVI"]
    SW2 --> SWC["SWC-CDC-HMI, SWC-CDC-VSTATE, SWC-CDC-AUDIO, SWC-CDC-NAV"]
    SWC --> MOD["SWE3-INF: runnables, priority tables, dual-inverted storage"]
    MOD --> CODE["SWE4-INF: static C guards, E2E check, Dem report, degraded HMI"]
```

## System Architecture Diagram

This diagram covers IF-INF-001 to IF-INF-006, HWE-INF-001 to HWE-INF-004 and SYS2-INF-001 to SYS2-INF-003, including cluster and display ECUs, GMSL/FPD-Link SerDes, A2B audio, automotive Ethernet, CAN FD, hypervisor boundaries and the safe-state path; canonical anchors are `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-001` and `REQ-BODY-SYS-026`.

```mermaid
flowchart LR
    GW["Gateway / Body / Powertrain / ADAS"] -->|"CAN FD with E2E"| SI["Safety Island - AUTOSAR Classic"]
    GW -->|"100/1000BASE-T1 SOME/IP and gPTP"| SOC["ECU-IVI-CDC Application SoC with Type 1 Hypervisor"]
    TCU["TCU / GNSS / IMU / Rear Camera"] --> SOC
    SI -->|"watchdog, safe-state override, direct chime"| SOC
    SI -->|"safe overlay and default telltales"| CLSTR["ECU-INF-CLSTR Cluster Display ECU"]
    SOC -->|"GMSL or FPD-Link SerDes video plus back channel"| CLSTR
    SOC -->|"GMSL or FPD-Link SerDes"| DISP["ECU-INF-DISP Center / HUD / Passenger Displays"]
    SOC -->|"SerDes or Ethernet"| RSE["ECU-INF-RSE Rear-Seat Entertainment"]
    SOC -->|"A2B or I2S/TDM"| AMP["ECU-INF-AMP Audio Amplifier and DSP"]
    SI -->|"direct safety chime trigger"| AMP
    AMP --> SPK["Speakers, Microphones, ANC Sensors"]
    VMCU["VMCU and KL30 Wake Logic"] -->|"SPI power handshake and wake lines"| SI
    VMCU --> SOC
    DIAG["Diagnostic Tester - UDS over DoIP"] --> SOC
    SOC -->|"degraded HMI and heartbeat"| CLSTR
```

## Functional and Algorithmic Flow Diagram

This flow realises ALG-INF-001 to ALG-INF-006, SF-INF-002 and the cold-start and cluster-critical-state priority rules of NFR-INF-001; canonical traces are `REQ-CDC-HMI-001`, `REQ-CDC-HMI-003`, `REQ-CDC-VSTATE-003` and `REQ-CDC-HMI-011`.

```mermaid
flowchart TD
    START["KL30 Wake or Ignition On"] --> BOOT["Safety Island Self-Test and Root of Trust"]
    BOOT --> DEFAULT["Default Mandatory Telltales and Amp Muted"]
    DEFAULT --> VSTATE["Acquire CAN FD Signals with E2E CRC and Counter"]
    VSTATE --> PLAUS{"Plausibility and Timeout Check"}
    PLAUS -->|"invalid or stale"| MASK["Mask Stale Value and Report Dem Event"]
    PLAUS -->|"valid"| PRIO["Telltale Priority Arbiter and Lamp Check"]
    MASK --> PRIO
    PRIO --> CLUSTER["Cluster Critical State and Safety Overlay Commit"]
    CLUSTER --> HPC{"HPC Service Ack within Deadline and Heartbeat Alive"}
    HPC -->|"yes"| FULL["Full HMI: Nav, Phone, Media, RSE and Center Apps"]
    HPC -->|"no: timeout or guest fault"| DEGRADED["Degraded Trusted HMI and Placeholder View"]
    DEGRADED --> SAFECHIME["Direct Safety Chime via Safety Island If Required"]
    FULL --> LOCK{"Driving Restriction and Video Lockout"}
    LOCK -->|"restricted"| SUPPRESS["Suppress Video and Driver Text Entry"]
    LOCK -->|"allowed"| NORMAL["Normal Interaction and Audio Focus Mixing"]
    SAFECHIME --> DTC["Store DTC and Freeze Frame"]
    SUPPRESS --> MONITOR["Watchdog and Heartbeat Supervision"]
    NORMAL --> MONITOR
    MONITOR -->|"fault cleared"| FULL
```

## Interaction Sequence Diagram

This sequence covers IF-INF-002, ALG-INF-004 and SF-INF-002 with HPC service timeout, degraded HMI, fault injection and recovery, tracing `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-011` and `REQ-BODY-SYS-013`.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant GW as Gateway and SWC-CDC-VSTATE
    participant HMI as SWC-CDC-HMI Safety Layer
    participant HPC as VM-IVI HPC Service
    participant SI as Safety Island
    participant DEM as Dem and UDS Tester
    DRV->>GW: Wake and ignition on
    GW->>SI: Verified boot release and VehicleState safety signals
    SI->>HMI: Default mandatory telltales and amp muted
    HMI->>HPC: Request center HMI and cluster supplemental content
    Note over HPC: Fault injection: HPC service stalls
    HMI->>HPC: Service request with 50 ms ack deadline
    HPC--xHMI: No ack before deadline
    HMI->>SI: Escalate heartbeat loss and request degraded view
    SI->>HMI: Confirm cluster critical state and safe overlay
    HMI-->>DRV: Render degraded HMI with mandatory telltales
    HMI->>DEM: Report service timeout DTC and freeze frame
    GW->>HMI: Updated E2E-valid vehicle signal
    HMI->>HPC: Retry service after recovery
    HPC-->>HMI: Ack and fresh content
    HMI->>DEM: Heal timeout DTC after recovery confirmation
    HMI-->>DRV: Restore full HMI
```

## SWC and Software Architecture Diagram

This view realises SWE2-INF-001 and SWE2-INF-002 with Adaptive AUTOSAR, Linux, Android Automotive and QNX coexistence, RTE/VFB and ara::com/SOME/IP, virtio/vsock and runnable partitioning; canonical anchors are `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, `REQ-CDC-HMI-011` and `REQ-BODY-SYS-026`.

```mermaid
flowchart TD
    subgraph SI_P["Safety Island - AUTOSAR Classic"]
        SIRTE["RTE and Cyclic Runnables"]
        SISW["Telltale Overlay, Chime Mirror, Watchdog"]
        SIRTE --> SISW
    end
    subgraph HYP_P["Type 1 Hypervisor - Spatial and Temporal Partitioning"]
        subgraph SAFEVM["VM-SAFE - QNX OS for Safety or Hardened Linux"]
            AP["Adaptive AUTOSAR ara::com, ara::diag, ara::phm"]
            VSTATE["SWC-CDC-VSTATE: E2E, plausibility, state machine"]
            HMI_S["SWC-CDC-HMI Safety Layer: priority arbiter, degraded HMI"]
            AP --> VSTATE
            AP --> HMI_S
        end
        subgraph AUDIOVM["VM-AUDIO - Linux RT or QNX"]
            AUD["SWC-CDC-AUDIO: focus, mixing, A2B control"]
            CHIME["Safety Chime Runnables"]
            AUD --> CHIME
        end
        subgraph IVIVM["VM-IVI - Android Automotive OS or Linux"]
            HMI_U["SWC-CDC-HMI UI: DriverUI, center, HUD"]
            NAV["SWC-CDC-NAV: GNSS fusion, map, guidance"]
            APPS["Phone, Media, RSE and Projection Apps"]
            HMI_U --> NAV
            HMI_U --> APPS
        end
    end
    SISW -->|"watchdog and safe-state override"| HMI_S
    HMI_S -->|"VehicleState and warning events"| HMI_U
    HMI_U -->|"chime and focus requests"| AUD
    HMI_S -->|"escalated safety chime on timeout"| SISW
    AP -->|"SOME/IP and gPTP over virtual Ethernet"| AP
    HMI_U -->|"virtio-gpu, virtio-snd and vsock gRPC"| AUD
    NAV -->|"VHAL property read"| VSTATE
    SISW -->|"Classic signal-to-service translation"| AP
```

## State Flow and State Machine

This cockpit power and start-up state machine covers SYS1-INF-002, ALG-INF-004, NFR-INF-001 and SF-INF-002, tracing `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-013`, `REQ-CDC-HMI-001` and `REQ-CDC-HMI-011`. Transition guards use ASCII plain words per repository Mermaid rules.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Standby: KL30 present and wake event
    Standby --> BootSafety: Ignition on or remote wake
    BootSafety --> ClusterCritical: Self-test passed with defaults on
    ClusterCritical --> Active: All guests verified and heartbeat healthy
    ClusterCritical --> SafeState: E2E invalid or self-test failed
    Active --> DegradedHMI: HPC service timeout or QM guest fault
    Active --> Suspend: Short stop and keep-alive requested
    Active --> Shutdown: Power-off request and guests saved
    DegradedHMI --> Active: Service recovered and DTC healed
    DegradedHMI --> SafeState: Safety island heartbeat lost
    SafeState --> ClusterCritical: Safety island reset and self-test passed
    Suspend --> Active: Wake and resume within target
    Suspend --> Shutdown: Sleep timeout expired
    Shutdown --> Standby: Guests saved and amp muted
    Standby --> Off: KL30 removed
    Off --> [*]
```

## Module Design and Code-Level Design

**SWE.3 module contract:** `InfotaleArb_DegradedHmi` module in `SWC-CDC-HMI` safety layer (`VM-SAFE`), cyclic runnable `InfotaleArb_Main` at 20 ms with WCET budget 2 ms and static RAM under 8 KB (all `(illustrative)`), tracing `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-004` and `SWE3-INF-001`/`SWE3-INF-002`.

- **Ports:** `Rte_Read_VehicleState` (speed, gear, doorAjar, E2E status, freshness), `Rte_Read_ChimeAck` (acknowledgement and deadline), `Rte_Call_Dem_SetEventStatus`, `Rte_Write_TelltaleOverlay` (reserved hardware layer), `Rte_Write_DegradedViewRequest` (HPC fallback), `Rte_Write_SafetyChimeRequest` (safety-island escalation).
- **Internal data structures:** `static const InfotalePriorityTable_T st_PriorityTable[INF_TELLTALE_COUNT]`; `static uint16 u16_SafetyEnable` and `static uint16 u16_SafetyEnableInv` (dual-inverted storage); `static uint32 u32_HpcDeadlineMs`; `static InfotaleState_T e_ModuleState`.
- **Error handling / return codes:** `INF_OK`, `INF_E_E2E`, `INF_E_TIMEOUT`, `INF_E_PLAUS`, `INF_E_DUAL_MISMATCH`; any error forces `INF_STATE_DEGRADED_HMI` or `INF_STATE_SAFE` and triggers `Dem_SetEventStatus` without writing a hazardous telltale.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**
```c
/* Static allocation only; no dynamic memory; E2E, deadline and dual-inverted guards */
#define INF_HPC_DEADLINE_MS  50U  /* illustrative */

typedef enum {
    INF_STATE_SAFE = 0,
    INF_STATE_DEGRADED_HMI = 1,
    INF_STATE_ACTIVE = 2
} InfotaleState_T;

static uint16 u16_SafetyEnable = 0U;
static uint16 u16_SafetyEnableInv = 0xFFFFU;
static uint32 u32_HpcAckDeadlineMs = 0U;
static InfotaleState_T e_ModuleState = INF_STATE_SAFE;

static uint8 InfotaleArb_Step(const VehicleState_T * const pst_State,
                              const uint32 u32_NowMs,
                              const boolean b_HpcAck,
                              const uint16 u16_TelltaleMask)
{
    uint8 u8_Ret = INF_OK;
    boolean b_SafeToWrite = FALSE;

    if ((pst_State == NULL_PTR) || (u16_TelltaleMask > INF_TELLTALE_MASK_MAX))
    {
        u8_Ret = INF_E_PLAUS;
    }
    else if (pst_State->u8_E2EStatus != INF_E2E_VALID)
    {
        u8_Ret = INF_E_E2E;
    }
    else if (u32_NowMs > u32_HpcAckDeadlineMs)
    {
        u8_Ret = INF_E_TIMEOUT;
    }
    else
    {
        u16_SafetyEnable = u16_TelltaleMask;
        u16_SafetyEnableInv = (uint16)(~u16_TelltaleMask);
        b_SafeToWrite = TRUE;
    }

    if ((u8_Ret == INF_OK) &&
        ((uint16)(u16_SafetyEnable ^ u16_SafetyEnableInv) != 0xFFFFU))
    {
        u8_Ret = INF_E_DUAL_MISMATCH;
        b_SafeToWrite = FALSE;
    }

    if (b_SafeToWrite == TRUE)
    {
        (void)Rte_Write_TelltaleOverlay(u16_SafetyEnable);
        e_ModuleState = INF_STATE_ACTIVE;
    }
    else
    {
        e_ModuleState = INF_STATE_DEGRADED_HMI;
        (void)Rte_Write_DegradedViewRequest(INF_DEGRADED_MANDATORY_ONLY);
        (void)Dem_SetEventStatus(INF_DEM_TELLTALE_SUPERVISION,
                                 DEM_EVENT_STATUS_FAILED);
        if (u8_Ret == INF_E_TIMEOUT)
        {
            (void)Rte_Write_SafetyChimeRequest(INF_CHIME_PRIORITY_SAFETY);
        }
    }

    if (b_HpcAck == TRUE)
    {
        u32_HpcAckDeadlineMs = u32_NowMs + INF_HPC_DEADLINE_MS;
    }

    return u8_Ret;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO 26262:2018 Parts 1, 3, 6, 9 define vocabulary, HARA/ASIL from safety goals, software development and ASIL-oriented analyses / coexistence; ASIL is assigned to safety goals, not components | [ISO 26262-1](https://www.iso.org/standard/68383.html), [ISO 26262-3](https://www.iso.org/standard/68385.html), [ISO 26262-6](https://www.iso.org/standard/68388.html), [ISO 26262-9](https://www.iso.org/standard/68391.html); `docs/reality-check/SOURCES.md` SRC-044..SRC-047 (accessed 2026-12-25) | Standard / Verified |
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; repository uses SWE.3 = detailed design and SWE.4 = code-level design as a documented convention | [VDA QMC Automotive SPICE publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/); `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (accessed 2026-12-26) | Standard / Verified |
| QNX OS for Safety 8.0 certified to ISO 26262 ASIL D, IEC 61508 SIL3, IEC 62304 Class C and QNX Hypervisor for Safety 8.0 pre-certified to ASIL D | [QNX OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); SRC-049, SRC-050 (accessed 2026-12-25) | Vendor claim / unverified: certificate scope and assumptions of use not public; treated as SEooC product scope, not proof of FFI |
| 2026 QNX press item claims SIL 4 in addition to ASIL D, conflicting with SIL3 on the product pages | [QNX press release](https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization); SRC-051; `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.1 (accessed 2026-12-25) | Vendor claim / unverified: confirm exact certificate |
| AAOS Display Safety splits cluster into a QM DriverUI and a HAR rendering safety/regulatory elements and placeholders, targeting ASIL-B safety goals with an opaque fallback on heartbeat loss | [AAOS Display Safety](https://source.android.com/docs/automotive/sdv/display-safety); SRC-060; `book/02-domains/infotainment/README.md` section 10 (accessed 2026-12-25) | Vendor claim / unverified: safety toolchain target, not an independent ASIL-B certificate; AAOS is not an ASIL-D RTOS |
| A2B 1.0 figures: 50 Mbps, about 50 us latency, 32 up / 32 down channels, up to 50 W bus power, open/short diagnostics | [ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html); `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.2 (accessed 2026-12-25) | Vendor claim / unverified: ADI pages could not be fetched during the reality check; use A2B as an illustrative bus example alongside Ethernet AVB/TSN and I2S/TDM |
| GMSL2 / FPD-Link IV DS90UB983-Q1 carry video plus bidirectional control and AEC-Q100 grade 2 (-40 degC to 105 degC) for cluster, center, HUD and RSE | [TI DS90UB983-Q1 datasheet](https://www.ti.com/lit/ds/symlink/ds90ub983-q1.pdf), [ADI GMSL](https://www.analog.com/en/solutions/gigabit-mulitimedia-serial-link.html); `book/02-domains/infotainment/README.md` section 10 (accessed 2026-12-25) | Vendor claim (datasheet); link topology in this chain is illustrative |
| AAOS EVS reference targets app start within 2 s of power-on, frames within 500 ms of stream start and at least 10 fps | [AAOS EVS Camera HAL](https://source.android.com/docs/automotive/camera/evs/camera-hal); `book/02-domains/infotainment/README.md` (accessed 2026-12-25) | Vendor documentation / Verified as documented target, project-specific in production |
| UN R121 and FMVSS 101 regulate telltale location, colour, identification and common-space priority; NHTSA voluntary guidance recommends <= 2 s individual glances and <= 12 s cumulative eyes-off-road | [UN R121 Rev.2 Amendment 5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), [NHTSA Visual-Manual Guidelines](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) (accessed 2026-12-25) | Standard / Voluntary guidance / Verified |
| Cockpit ASIL B baseline for telltales, chimes, camera and state plausibility; FTTI 200 ms / 100 ms; HPC ack 50 ms / heartbeat 200 ms; all cold-start times except cited EVS targets | `ecus/cockpit-domain-controller/README.md` section 6, `architecture.md` sections 8-9, `requirements-trace.md` section 7 (accessed 2026-12-26) | (illustrative): engineering baseline pending OEM HARA and timing analysis |
| `ECU-IVI-CDC` in cockpit ECU pages vs `ECU-INF-CDC` in the infotainment domain README; `REQ-INF-*` / `SCN-INF-*` are illustrative patterns with no allocated blocks | `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.3; `book/02-domains/infotainment/README.md` section 6; `ecus/cockpit-domain-controller/requirements-trace.md` section 7 (accessed 2026-12-26) | Verified consistency gap: this chain cites allocated `REQ-CDC-*` / `REQ-BODY-SYS-*` IDs only |

## References

1. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [Level-chain template](../../../templates/level-chain-template.md) - accessed 2026-12-26.
2. [Infotainment and Cockpit Domain](README.md) - accessed 2026-12-26.
3. [ECU-IVI-CDC: Cockpit and Infotainment Domain Controller](../../../ecus/cockpit-domain-controller/README.md), [Architecture](../../../ecus/cockpit-domain-controller/architecture.md) and [Requirements trace](../../../ecus/cockpit-domain-controller/requirements-trace.md) - accessed 2026-12-26.
4. [ISO 26262:2018 Roadmap](../../08-standards/iso-26262-roadmap.md); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - Standard, accessed 2026-12-25/26.
5. [ASPICE 4.1 - VDA QMC](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/) - Standard, accessed 2026-12-25.
6. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/81324.html) - Standard, accessed 2026-12-25.
7. [ISO 14229-1 UDS](https://www.iso.org/standard/87962.html), [ISO 11898-2 CAN FD](https://www.iso.org/standard/67244.html), [ISO 17987 LIN](https://www.iso.org/standard/63708.html), [ISO 13400-2 DoIP](https://www.iso.org/standard/13400-2) - Standard, accessed 2026-12-25.
8. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR FO SOME/IP Protocol Specification](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf) - Normative, accessed 2026-12-25.
9. [Android Automotive OS documentation](https://source.android.com/docs/automotive), [Display Safety](https://source.android.com/docs/automotive/sdv/display-safety), [EVS Camera HAL](https://source.android.com/docs/automotive/camera/evs/camera-hal), [Power](https://source.android.com/docs/automotive/power), [Virtualization Architecture](https://source.android.com/docs/automotive/virtualization/architecture) - Vendor documentation, accessed 2026-12-25.
10. [QNX OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [QNX Hypervisor 8.0 press release](https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization) - Vendor claims, accessed 2026-12-25.
11. [UN R121 Rev.2 Amendment 5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-uniform-provisions-approval-devices-rear-view), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - Regulation, accessed 2026-12-25.
12. [NHTSA Visual-Manual Driver Distraction Guidelines](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices) - Voluntary guidance, accessed 2026-12-25.
13. [TI DS90UB983-Q1 datasheet](https://www.ti.com/lit/ds/symlink/ds90ub983-q1.pdf), [ADI GMSL Technology](https://www.analog.com/en/solutions/gigabit-mulitimedia-serial-link.html), [ADI A2B Automotive Audio Bus](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) - Vendor claims, accessed 2026-12-25.
14. [Reality-check source register](../../../docs/reality-check/SOURCES.md) and [Reality-check report](../../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26.

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
