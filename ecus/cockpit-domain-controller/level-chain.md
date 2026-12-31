# Level Chain - Cockpit Domain Controller (ECU-IVI-CDC / ECU-INF-CDC)

**Status:** Draft (illustrative timing/ASIL/FTTI values labelled; confirm against OEM HARA, TARA and project-specific architecture)  
**Owner:** Cockpit / Infotainment Domain Engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-CDC-HMI-001`..`013`, `REQ-CDC-AUDIO-001`..`013`, `REQ-CDC-NAV-001`..`011`, `REQ-CDC-VSTATE-001`..`013`, `REQ-INF-*`, `REQ-BODY-SYS-*`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive; ISO 14229-1; ISO 11898; ISO 24089)

## 1. Feature scope and assumptions

This document extends the ECU-level and per-SWC decomposition of the cockpit domain controller (CDC) from vehicle/domain intent down to module contracts and C-level safety guards for four SWCs: `SWC-CDC-HMI`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV` and `SWC-CDC-VSTATE`. The controller is a high-performance computer (HPC) combining a Type 1 hypervisor, an application SoC (Adaptive AUTOSAR/Linux/QNX guests) and an independent safety island (AUTOSAR Classic or safety RTOS) that supervises cluster critical-state rendering, telltales, the safety chime path and the rear-camera bypass.

**Naming discrepancy (documented, not invented):** `ecus/cockpit-domain-controller/README.md`, `architecture.md`, `working-concept.md`, `requirements-trace.md` and `swcs/*.md` use `ECU-IVI-CDC`, while `book/02-domains/infotainment/README.md` uses `ECU-INF-CDC` for the same CDC class. `docs/reality-check/REALITY_CHECK_REPORT.md` section 4.3 records this as a metadata cleanup item with no functional contradiction. This page uses both existing labels for traceability and does **not** introduce a new ECU ID.

**Illustrative baseline (not a HARA):** ASIL B on cluster safety content, telltales, safety chimes, reverse-camera display and safety-relevant vehicle-state signals is an engineering assumption *(illustrative)* pending the OEM HARA; QM applies to media, navigation, comfort HMI and connected features. Derived FTTI and latency values (telltale <= 200 ms, safety chime <= 100 ms, cluster first frame within 2 s, CAN/Ethernet signal timeout 200 ms, guest heartbeat loss 300 ms, chime acknowledgement 50 ms) are *(illustrative)* engineering assumptions from `working-concept.md` and `architecture.md`, not regulatory limits. Vendor claims on QNX OS/Hypervisor for Safety ASIL D pre-certification, AAOS Display Safety and Analog Devices A2B are labelled **vendor claim / unverified** in `## Reality Cross-Check`; AAOS is not treated as an ASIL-D RTOS. Non-goals: body actuation, powertrain torque/BMS control, ADAS sensor fusion, crash sensing and cellular modem/eCall backend ownership remain outside this ECU.

> Table columns for every requirement group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-CDC-001 | DOM | The cockpit domain shall present mandatory cluster telltales, speed and gear to the driver from power-on through cold start, active driving and degraded operation, independent of QM guest availability. | Driver information and warning visibility is a cross-domain safety obligation. | ASIL B *(illustrative)* / High | `REQ-INF-CLST-001`, `REQ-INF-SAFE-001`, `REQ-CDC-HMI-002`, `REQ-BODY-SYS-028` | HIL timing test, video analysis, fault injection | `SCN-INF-BOOT-001`, `SCN-INF-DISP-001`, `SCN-CDC-HMI-001` |
| DOM-CDC-002 | DOM | The cockpit domain shall enforce UN R121 / FMVSS 101 telltale presentation and UN R46 / UN R158 / FMVSS 111 rear-view image or camera-unavailable indication under HPC supervision. | Regulatory display obligations survive QM software failure. | ASIL B *(illustrative)* / High | `REQ-INF-SAFE-001`, `REQ-INF-CAM-001`, `REQ-CDC-HMI-013` | HIL display test, regulatory checklist | `SCN-INF-CAM-001`, `SCN-CDC-HMI-006` |
| DOM-CDC-003 | DOM | The cockpit domain shall keep safety chime output available when the QM audio service, A2B link or amplifier channel fails, and shall gate driver-distraction functions by verified vehicle state. | Audio/visual warnings must not be silenced by infotainment faults. | ASIL B *(illustrative)* / High | `REQ-INF-AUD-001`, `REQ-INF-SAFE-001`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-006` | HIL acoustic and fault-injection test | `SCN-INF-AUD-001`, `SCN-CDC-AUDIO-002`, `SCN-CDC-VSTATE-008` |
| DOM-CDC-004 | DOM | The cockpit domain shall share vehicle power-mode, time-base and OTA readiness intent with body, powertrain, ADAS and connectivity domains through the gateway without granting QM traffic write access to safety state. | Cross-domain coordination must preserve freedom from interference (FFI). | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-030`, `REQ-INF-IF-001`, `REQ-CDC-VSTATE-008` | Integration test, TARA review | `SCN-INF-WAKE-001`, `SCN-INF-UPD-001`, `SCN-CDC-VSTATE-003` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-CDC-001 | SWE.1 / SWE.3 | On cold start the safety island shall run self-test, assert default telltales and mute the amplifier before releasing the SoC; the HMI safety layer shall render cluster critical state over the QM composition within 2 s *(illustrative)* under safety-island watchdog supervision. | Safe defaults must precede QM workloads. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-002`, `REQ-INF-PERF-001`, `REQ-BODY-SYS-028` | HIL cold-start timing, boot log inspection | `SCN-CDC-HMI-001`, `SCN-INF-BOOT-001` |
| ALG-CDC-002 | SWE.1 / SWE.3 | The HMI shall arbitrate telltale priority, run the power-on lamp check, fail visible for mandatory telltales on timeout, and switch to fallback cluster content when a QM guest heartbeat is lost for 3 missed cycles *(illustrative)*. | Prevents frozen or blank cluster content. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011`, `REQ-INF-SAFE-001` | Unit test, HIL fault injection | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-003`, `SCN-INF-DISP-001` |
| ALG-CDC-003 | SWE.1 / SWE.3 | The audio SWC shall arbitrate focus by priority (safety chime highest, eCall second, warning/navigation prompt third, phone fourth, media fifth) and duck or pause lower sources; on a 50 ms chime acknowledgement timeout *(illustrative)* or A2B/amplifier fault it shall escalate safety chimes to the safety-island dedicated path. | QM audio hang must not block safety chimes. | ASIL B *(illustrative)* / High | `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-005`, `REQ-INF-AUD-001` | Unit test, HIL A2B fault injection | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004`, `SCN-INF-AUD-001` |
| ALG-CDC-004 | SWE.1 / SWE.3 | The navigation SWC shall fuse GNSS with dead reckoning, verify map slot integrity/signature, and on navigation SOME/IP service timeout or stale guidance shall stop publishing stale cues, retain the last bounded route checkpoint and degrade map detail rather than block guidance. | Timely degradation avoids misleading route guidance (SOTIF). | QM / High | `REQ-CDC-NAV-001`, `REQ-CDC-NAV-003`, `REQ-CDC-NAV-007`, `REQ-CDC-NAV-008`, `REQ-INF-NAV-001` | SIL/HIL service-timeout test | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-008`, `SCN-INF-NAV-001` |
| ALG-CDC-005 | SWE.1 / SWE.3 | The vehicle-state SWC shall validate each CAN FD / Ethernet signal by E2E CRC and rolling counter, timeout timer and cross-signal plausibility (speed, wheel speeds, gear, longitudinal acceleration, safety-island cross-check), and treat invalid speed as moving and invalid charging data as unknown. | Conservative defaults prevent defeat of driving restrictions. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-004`, `REQ-BODY-SYS-021` | Unit test, E2E fault injection | `SCN-CDC-VSTATE-005`, `SCN-INF-NET-001`, `SCN-BODY-SYS-020` |
| ALG-CDC-006 | SWE.2 / SWE.3 | State transitions shall be debounced (parked-to-driving 100 ms, driving-to-parked standstill 500 ms, OTA standstill 1 s *(illustrative)*), driving restrictions shall fail active on validity loss, and recovery from `Degraded` or `Fault` shall require confirmed valid signals plus power cycle or secured reset. | Prevents oscillation and premature restriction release. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-006`, `REQ-CDC-VSTATE-012`, `REQ-CDC-HMI-006` | Unit state-machine test, HIL | `SCN-CDC-VSTATE-008`, `SCN-CDC-VSTATE-005`, `SCN-CDC-HMI-005` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-CDC-001 | SYS.1 | Cluster safety content shall be visible within 2 s of power-on, safety-island self-test and default telltales within 500 ms, camera view within 2 s of reverse engagement, and center UI within 15 s of VM-IVI start *(illustrative)*. | Driver information must be available at the start of use. | ASIL B *(illustrative)* / High | `REQ-INF-PERF-001`, `REQ-CDC-HMI-001`, `REQ-CDC-HMI-013` | HIL cold-start timing measurement | `SCN-INF-BOOT-001`, `SCN-CDC-HMI-001` |
| NFR-CDC-002 | SYS.2 | Telltale reaction <= 200 ms, safety chime <= 100 ms from trigger, state-publication staleness 200 ms, guest-loss detection 300 ms and signal timeout 200 ms *(illustrative)*; worst-case execution budgets: VSTATE acquisition 2 ms / 10 ms period, HMI overlay 2 ms / 20 ms, audio focus 2 ms / 10 ms, NAV fusion 2 ms / 20 ms *(illustrative)*. | Bounded latency and WCET support FTTI compliance. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-004`, `REQ-INF-PERF-001` | Timing analysis, HIL fault injection | `SCN-CDC-HMI-007`, `SCN-CDC-AUDIO-002`, `SCN-CDC-VSTATE-005` |
| NFR-CDC-003 | SWE.1 | `VM-SAFE` memory budget 256-512 MB class, `VM-AUDIO` 256-512 MB class with pre-allocated audio buffers and at least 20 percent A2B channel/bandwidth headroom, VSTATE under 8 MB code / 32 MB data, HMI safety layer under 32 MB data, NAV guidance/fusion under 16 MB *(illustrative)*; no heap allocation in safety or mixing paths. | Deterministic resource use and FFI. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-005`, `REQ-CDC-NAV-008` | Static analysis, memory budget review | `SCN-CDC-HMI-003`, `SCN-CDC-NAV-009` |
| NFR-CDC-004 | SWE.3 | Parked quiescent current is a single-digit mA class for the whole ECU in Standby and 1-3 W in Suspend *(illustrative)*; thermal derating shall reduce display brightness and SoC performance before warning and shutdown while prioritising telltale visibility. | Low battery drain and thermal safety. | QM / Medium | `REQ-INF-ENV-001`, `REQ-CDC-HMI-008`, `REQ-CDC-VSTATE-005` | Bench power/thermal test | `SCN-INF-PWR-001`, `SCN-INF-THERM-001` |
| NFR-CDC-005 | SWE.4 | Safety-related units shall use static allocation, bounded loops, explicit initialisation, immutable publication snapshots and MISRA C:2025 / CERT C compliant guards, with dual-inverted storage for safety-critical enable flags. | Prevents undefined behaviour and single-point corruption. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-004` | Static analysis (MISRA/CERT), unit test | `SCN-CDC-HMI-003`, `SCN-CDC-VSTATE-002` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-CDC-001 | SYS.2 / SWE.2 | CAN FD via gateway (ISO 11898-2:2016) shall carry E2E-protected speed, wheel speeds, gear, parking brake, power mode, door/lock and warning requests on the safety-island path; Ethernet (100/1000BASE-T1, SOME/IP, SOME/IP-SD, gPTP, DoIP) shall carry VehicleState, GNSS/time, warnings, map/OTA and diagnostics. | Separates safety bus path from high-bandwidth services. | ASIL B *(illustrative)* / High | `REQ-INF-IF-001`, `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-004`, `REQ-BODY-SYS-021` | Network trace, E2E fault injection | `SCN-INF-NET-001`, `SCN-CDC-VSTATE-005` |
| IF-CDC-002 | SYS.2 / SWE.2 | Display links (LVDS/eDP, GMSL or FPD-Link *(assumption)*) shall carry cluster, center, HUD and optional passenger streams with a safety-island-controlled overlay/camera mux; A2B *(vendor example, unverified)* or I2S/TDM/Ethernet AVB-TSN shall carry amplifier, microphone and ANC channels with a dedicated safety chime trigger. | Independent output paths are the FFI backbone. | ASIL B *(illustrative)* / High | `REQ-INF-IF-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-005`, `REQ-CDC-HMI-013` | HIL display/audio measurement | `SCN-INF-DISP-001`, `SCN-INF-AUD-001`, `SCN-CDC-AUDIO-004` |
| IF-CDC-003 | SYS.2 / SWE.2 | Cross-guest interfaces shall use hypervisor-controlled shared memory and SOME/IP with allow-listed service IDs/instances; `ChimeRequest`/`AudioAck` carry requestId, priority and deadline, `VehicleState` is published every 20 ms *(illustrative)* with heartbeat and validity flags, and `NavGuidance`/`HudContent` carry freshness timestamps. | Consumers must detect stale or spoofed data. | ASIL B *(illustrative)* / High | `IF-CDC-HMI-003`, `IF-CDC-HMI-011`, `IF-CDC-VSTATE-004`, `IF-CDC-NAV-003`, `REQ-CDC-HMI-007` | Interface integration test, SIL | `SCN-CDC-HMI-007`, `SCN-CDC-NAV-008` |
| IF-CDC-004 | SYS.2 / SWE.1 | Diagnostics shall support UDS (ISO 14229-1) over DoIP (ISO 13400-2) and DoCAN (ISO 15765-2): 0x10, 0x11, 0x19, 0x14, 0x22, 0x2E, 0x27/0x29, 0x31 with DTC snapshots and standstill gating for test routines and state simulation; DoIP diagnostic access uses TLS/mTLS where deployed *(assumption)*. | Serviceability without unsafe diagnostic actuation. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-CDC-VSTATE-011`, `REQ-CDC-AUDIO-011`, `REQ-CDC-NAV-011`, `REQ-INF-DIAG-001` | Diagnostic conformance test | `SCN-INF-DIAG-001`, `SCN-CDC-AUDIO-009`, `SCN-CDC-VSTATE-012` |
| IF-CDC-005 | SWE.1 / SWE.2 | gPTP/IEEE 802.1AS time-base validity shall be published with `VehicleState`; loss of synchronisation shall flag affected events without changing vehicle state, and OTA/map packages shall be accepted only with verified signature and A/B slot metadata (ISO 24089). | Trustworthy timestamps and update integrity. | QM / High | `REQ-CDC-VSTATE-013`, `REQ-CDC-NAV-002`, `REQ-CDC-NAV-005`, `REQ-INF-UPD-001` | Time-sync fault test, signature test | `SCN-CDC-VSTATE-013`, `SCN-INF-UPD-001`, `SCN-CDC-NAV-006` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-CDC-001 | SYS.1 | Safety Goal: the cockpit HPC shall continuously provide correct, non-frozen critical cluster state, mandatory telltales, reverse-camera indication and audible safety warnings within the FTTI *(illustrative: 200 ms telltale, 100 ms chime, 2 s camera)* despite QM guest or communication failure. | HARA-derived driver-information and warning goal (illustrative baseline). | ASIL B *(illustrative)* / High | `REQ-INF-SAFE-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-HMI-013` | HARA/FTA, HIL fault injection | `SCN-INF-DISP-001`, `SCN-INF-AUD-001`, `SCN-CDC-HMI-003` |
| SF-CDC-002 | SYS.2 | TSR: safety island shall supervise `VM-SAFE`/hypervisor by heartbeat and watchdog, hold telltale overlay, camera bypass and dedicated safety chime trigger, and cross-check speed/gear/standstill on an independent CAN FD path; invalid speed shall be treated as moving and restrictions shall fail active. | Independent hardware-backed safe path and FFI. | ASIL B *(illustrative)* / High | `REQ-BODY-SYS-026`, `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-012`, `REQ-CDC-HMI-011` | FFI analysis, HIL watchdog/cross-check injection | `SCN-CDC-VSTATE-009`, `SCN-CDC-HMI-003`, `SCN-BODY-SYS-026` |
| SF-CDC-003 | SWE.1 | SSR: VSTATE shall reject signals failing E2E CRC/counter or plausibility and publish validity flags; HMI shall fail visible for mandatory telltales; AUDIO shall escalate unacknowledged safety chimes to the safety island; NAV shall suppress stale speed-limit and guidance cues. | Software-level detection and safe defaults. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-HMI-003`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-007` | SIL fault injection, unit test | `SCN-CDC-VSTATE-005`, `SCN-CDC-HMI-002`, `SCN-CDC-AUDIO-002` |
| SF-CDC-004 | SWE.3 | Module safety mechanism: dual-inverted safety enable words with CRC, immutable snapshot publication, bounded chime-ack timer and monotonic freshness counters for HMI/VSTATE/AUDIO; NAV service-timeout monitor suppresses stale guidance and requests degraded mode. | Detects single-point and temporal faults inside modules. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-004`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-003`, `REQ-CDC-NAV-003` | Unit test, fault injection | `SCN-CDC-HMI-007`, `SCN-CDC-NAV-008`, `SCN-CDC-VSTATE-002` |
| SF-CDC-005 | SWE.4 | Code-level safety guard: verify E2E status, validity and dual-inverted enable before any cluster/restriction output; escalate on chime/A2B or service timeout; report `Dem_SetEventStatus` and never write frozen values to safety outputs. | Defensive implementation of SSR/TSR. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-AUDIO-005`, `REQ-CDC-HMI-002`, `REQ-BODY-SYS-020` | MISRA C:2025 static analysis, unit test | `SCN-CDC-VSTATE-005`, `SCN-CDC-AUDIO-004`, `SCN-INF-NET-001` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-CDC-001 | HWE.1 | Safety island shall use lockstep safety cores or a companion safety MCU with independent clock, RAM/ROM self-test, watchdog, HSM, its own CAN FD transceiver and direct display-overlay/camera-mux/safety-chime control *(illustrative ASIL B target, platform capable of higher ASIL)*. | Hardware separation for FFI and safe-state generation. | ASIL B *(illustrative)* / High | `REQ-BODY-SYS-026`, `REQ-INF-SAFE-001`, `REQ-CDC-HMI-013`, `REQ-CDC-AUDIO-002` | Hardware inspection, fault injection | `SCN-CDC-HMI-003`, `SCN-CDC-AUDIO-002` |
| HWE-CDC-002 | HWE.2 | Application SoC shall provide Type 1 hypervisor second-stage translation, IOMMU/MPU/MMU protection, reserved CPU/display/audio resources and an HSM root of trust with secure boot and debug lockout; A2B/I2S amplifier, SerDes display links and rear camera connect through hardware-controlled muxes. | Spatial/temporal isolation and hardware-backed output paths. | ASIL B *(illustrative)* / High | `REQ-INF-SEC-001`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-004`, `REQ-CDC-HMI-002` | Hardware design review, bench test | `SCN-CDC-HMI-011`, `SCN-CDC-AUDIO-004` |
| HWE-CDC-003 | HWE.3 | Power architecture shall provide KL30 permanent supply, virtual KL15 ignition, wake logic alive in Standby, and controlled SoC rail power-down with amplifier muted and displays blanked on SleepReady; transient ride-through and quiescent current limits follow the OEM supply profile *(illustrative)*. | Deterministic start-up/shutdown and low parked drain. | QM / High | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023`, `REQ-INF-ENV-001`, `REQ-CDC-VSTATE-005` | Bench power cycle, wake/sleep test | `SCN-INF-PWR-001`, `SCN-INF-WAKE-001`, `SCN-CDC-VSTATE-006` |
| HWE-CDC-004 | HWE.1-HWE.3 | Display serializer, amplifier and A2B node supervision shall expose link/error/thermal status to the safety island and `VM-AUDIO`; EMC and ESD robustness shall follow the OEM/ISO 10605 profile *(illustrative)*, with over-temperature brightness reduction before blanking. | Earlier fault detection and hardware protection. | QM / Medium | `REQ-INF-ENV-001`, `REQ-CDC-AUDIO-011`, `REQ-CDC-HMI-008`, `REQ-CDC-AUDIO-005` | Bench EMC/thermal test, diagnostics | `SCN-INF-THERM-001`, `SCN-INF-AUD-001`, `SCN-CDC-AUDIO-003` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-CDC-001 | SYS.1 | Vehicle-level: the cockpit shall present driver-critical state and warnings from cold start onward in all operational modes and shall not present misleading frozen speed, gear, telltale or navigation cues. | Vehicle/intent level driver-information requirement. | ASIL B *(illustrative)* / High | `REQ-INF-CLST-001`, `REQ-INF-SAFE-001`, `REQ-CDC-HMI-002` | Vehicle/HIL test | `SCN-INF-BOOT-001`, `SCN-INF-DISP-001` |
| SYS1-CDC-002 | SYS.1 | The cockpit HPC shall be supervision owner for cluster critical-state rendering, safety chimes, camera bypass and state plausibility, with safe defaults existing before QM guests start. | Boot-order and safety-island supervision goal. | ASIL B *(illustrative)* / High | `REQ-INF-SAFE-001`, `REQ-INF-PERF-001`, `REQ-CDC-HMI-001`, `REQ-CDC-VSTATE-013` | HIL boot-order test | `SCN-CDC-HMI-001`, `SCN-CDC-VSTATE-001` |
| SYS2-CDC-001 | SYS.2 | Allocate HMI safety layer and VSTATE to `VM-SAFE` (ASIL B), AUDIO to `VM-AUDIO` with safety-island chime mirror (QM + ASIL B fallback), HMI UI and NAV to `VM-IVI` (QM), and supervision/overlay/chime/camera bypass to the safety island; define SOME/IP and shared-memory interfaces with E2E and validity flags. | ASPICE SYS.3 allocation with FFI. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-002`, `REQ-BODY-SYS-026` | Architecture inspection, HIL | `SCN-CDC-HMI-003`, `SCN-CDC-VSTATE-009` |
| SYS2-CDC-002 | SYS.2 | Allocate speed, gear and standstill cross-check to both `VM-SAFE` and the safety island's independent CAN FD path; on disagreement enter `Degraded`, block OTA and assert conservative restrictions. | Redundancy against single-channel signal faults. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-012`, `REQ-BODY-SYS-021` | HIL signal fault injection | `SCN-CDC-VSTATE-005`, `SCN-BODY-SYS-021` |
| SYS2-CDC-003 | SYS.2 | Allocate A2B/amplifier supervision to `VM-AUDIO` and the dedicated safety chime trigger to the safety island; define fallback on 50 ms ack timeout or A2B link loss *(illustrative)*. | Independent audible warning path. | ASIL B *(illustrative)* / High | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `REQ-INF-AUD-001` | HIL A2B fault injection | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-004` |
| SYS2-CDC-004 | SYS.2 | Allocate navigation fusion/guidance to `VM-IVI` with bounded service-timeout detection and route checkpointing, and gate OTA installation on verified `Parked` state, sufficient power and signed packages. | Service availability and R156 update safety. | QM / High | `REQ-CDC-NAV-003`, `REQ-CDC-NAV-009`, `REQ-CDC-VSTATE-008`, `REQ-INF-UPD-001` | SIL/HIL timeout and OTA test | `SCN-CDC-NAV-008`, `SCN-INF-UPD-001`, `SCN-CDC-VSTATE-011` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-CDC-001 | SWE.1 | Software requirements for the HMI safety layer: trusted overlay ownership, lamp check, telltale arbitration, fail-visible safe indication, restriction enforcement and guest-fallback presentation. | Turns HMI system allocation into testable SSR. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-006`, `REQ-CDC-HMI-011`, `REQ-CDC-HMI-012` | SIL requirement test | `SCN-CDC-HMI-002`, `SCN-CDC-HMI-011` |
| SWE1-CDC-002 | SWE.1 | Software requirements for VSTATE: E2E CRC/counter verification, receive timeouts, speed/gear plausibility, heartbeat publication, conservative invalid-speed-as-moving default and startup never entering `Driving` from NVM. | Deterministic safe vehicle state. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-013` | SIL unit test, E2E injection | `SCN-CDC-VSTATE-001`, `SCN-CDC-VSTATE-005` |
| SWE1-CDC-003 | SWE.1 | Software requirements for AUDIO: priority mixing, chime deduplication and acknowledgement timer, amplifier mute until clock/A2B config valid, A2B fault degradation, ANC fail-silent and physical microphone mute gating. | Safe audio fallback and privacy. | ASIL B *(illustrative)* / QM / High | `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-003`, `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `REQ-CDC-AUDIO-012` | SIL unit test, HIL | `SCN-CDC-AUDIO-002`, `SCN-CDC-AUDIO-010` |
| SWE1-CDC-004 | SWE.1 | Software requirements for NAV: GNSS/DR fusion with accuracy bound, map integrity verification, bounded route service timeout, stale guidance suppression, speed-limit validity gating and consent-gated off-board location. | Functional safety of guidance (SOTIF) and privacy. | QM / High | `REQ-CDC-NAV-001`, `REQ-CDC-NAV-003`, `REQ-CDC-NAV-006`, `REQ-CDC-NAV-007`, `REQ-CDC-NAV-008` | SIL timeout/validity test | `SCN-CDC-NAV-001`, `SCN-CDC-NAV-007`, `SCN-CDC-NAV-008` |
| SWE2-CDC-001 | SWE.2 | Software architecture shall partition `SWC-CDC-HMI` safety layer and `SWC-CDC-VSTATE` into `VM-SAFE` with Adaptive AUTOSAR State/Execution Management and SOME/IP, `SWC-CDC-AUDIO` into `VM-AUDIO`, and `SWC-CDC-HMI` UI plus `SWC-CDC-NAV` into `VM-IVI`, with RTE/VFB-style ports, hypervisor-controlled channels and runnable scheduling. | ASPICE SWE.2 allocation and FFI. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-001`, `REQ-CDC-NAV-003` | Architecture review, integration test | `SCN-CDC-HMI-003`, `SCN-CDC-VSTATE-002` |
| SWE3-CDC-001 | SWE.3 | Detailed design shall define runnables, static tables, dual-inverted safety words, debounce/freshness counters, fault state enumeration and error/return codes for all four SWCs, with no blocking calls on QM services in safety paths. | Deterministic module behaviour and WCET. | ASIL B *(illustrative)* / High | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-004`, `REQ-CDC-AUDIO-003`, `REQ-CDC-NAV-008` | Unit test, WCET analysis | `SCN-CDC-HMI-007`, `SCN-CDC-NAV-008` |
| SWE4-CDC-001 | SWE.4 | Code-level implementation shall use static allocation, bounded loops, explicit initialisation, E2E CRC/counter checks, freshness/deadline tests, dual-inverted safety storage, Dem event reporting and MISRA C:2025 / CERT C compliant guards for cluster, audio, navigation and VSTATE paths. | Defensive unit implementation and verification evidence. | ASIL B *(illustrative)* / High | `REQ-CDC-VSTATE-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-003`, `REQ-BODY-SYS-021` | Static analysis, unit/fault-injection test | `SCN-CDC-VSTATE-005`, `SCN-CDC-AUDIO-004`, `SCN-INF-NET-001` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-CDC-001 | SYS.2 / SWE.1 | Secure boot, HSM key storage, debug lockout, hypervisor isolation and VLAN/firewall allow-listing shall prevent a compromised QM guest from reaching safety-island CAN, overlay registers, camera mux or safety chime trigger. | R155/R156 and ISO/SAE 21434 threat mitigation for SOA cockpit. | Security / High | `REQ-INF-SEC-001`, `REQ-BODY-SYS-016`, `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-012` | Penetration test, isolation audit | `SCN-CDC-HMI-011`, `SCN-CDC-VSTATE-002`, `SCN-CDC-VSTATE-009` |
| SEC-CDC-002 | SWE.1 / SWE.2 | Safety-relevant SOME/IP and vehicle signals shall use MAC/E2E authentication and service-ID/instance allow-lists; diagnostic writes, variant coding, test tones and state simulation shall require SecurityAccess (0x27) or Authentication (0x29) and standstill. | Prevents spoofed state or diagnostic abuse. | Security / High | `REQ-CDC-VSTATE-010`, `REQ-CDC-HMI-010`, `REQ-CDC-AUDIO-011`, `REQ-CDC-NAV-011`, `REQ-BODY-SYS-014` | Fuzz/penetration test, diagnostic test | `SCN-CDC-VSTATE-012`, `SCN-CDC-HMI-010`, `SCN-INF-DIAG-001` |
| SEC-CDC-003 | SWE.1 / SWE.3 | Microphone hardware mute shall be gated by an authorised call/voice session and physical mute switch, the in-use indicator shall reflect actual capture state, and unauthorised access attempts shall be rejected and logged; off-board location sharing requires valid user consent. | Privacy-by-design for cabin sensors and location. | Security / High | `REQ-CDC-AUDIO-012`, `REQ-CDC-NAV-006`, `REQ-INF-PRIV-001`, `REQ-INF-PHONE-001` | Penetration test, consent test | `SCN-CDC-AUDIO-010`, `SCN-CDC-NAV-007`, `SCN-INF-PHONE-001` |
| SEC-CDC-004 | SYS.2 / SWE.3 | Map and OTA packages shall be signed, anti-rollback checked and installed only to inactive A/B slots under verified `Parked`/power/temperature conditions; GNSS spoofing/jamming suspicion shall be logged as a security event and never silently corrupt guidance. | Supply-chain and sensor-spoofing resilience. | Security / High | `REQ-CDC-NAV-002`, `REQ-CDC-NAV-005`, `REQ-CDC-NAV-010`, `REQ-CDC-VSTATE-008`, `REQ-INF-UPD-001` | Signature test, spoofing injection | `SCN-CDC-NAV-011`, `SCN-CDC-NAV-006`, `SCN-INF-UPD-001` |

## 3. Level chains

The ECU-level chain index below preserves bidirectional ASPICE traceability from canonical `REQ-CDC-*` records through SYS.1/SYS.2/HWE/SWE.1/SWE.2 to SWE.3/SWE.4. Chain records are additive; no existing canonical ID is renumbered.

| ECU chain record | Covered SWC | Canonical anchor(s) | ECU-level chain statement | Linked per-SWC chain |
|---|---|---|---|---|
| CH-ECU-CDC-001 | `SWC-CDC-HMI` | `REQ-CDC-HMI-001`, `-002`, `-003`, `-011` | Cluster critical-state rendering under HPC/safety-island supervision with fail-visible fallback | SYS1-CDC-011 -> SYS2-CDC-011 -> HWE-CDC-011 -> SWE1-CDC-011 -> SWE2-CDC-011 -> SWE3-CDC-011 -> SWE4-CDC-011 |
| CH-ECU-CDC-002 | `SWC-CDC-AUDIO` | `REQ-CDC-AUDIO-001`, `-002`, `-004`, `-005` | Priority audio mixing with A2B/amplifier fault fallback to the safety-island chime path | SYS1-CDC-021 -> SYS2-CDC-021 -> HWE-CDC-021 -> SWE1-CDC-021 -> SWE2-CDC-021 -> SWE3-CDC-021 -> SWE4-CDC-021 |
| CH-ECU-CDC-003 | `SWC-CDC-NAV` | `REQ-CDC-NAV-001`, `-003`, `-007`, `-008` | Navigation service timeout and stale-guidance suppression with bounded dead reckoning | SYS1-CDC-031 -> SYS2-CDC-031 -> HWE-CDC-031 -> SWE1-CDC-031 -> SWE2-CDC-031 -> SWE3-CDC-031 -> SWE4-CDC-031 |
| CH-ECU-CDC-004 | `SWC-CDC-VSTATE` | `REQ-CDC-VSTATE-001`, `-003`, `-004`, `-012` | Vehicle-state signal E2E, plausibility and conservative fail-active restrictions | SYS1-CDC-041 -> SYS2-CDC-041 -> HWE-CDC-041 -> SWE1-CDC-041 -> SWE2-CDC-041 -> SWE3-CDC-041 -> SWE4-CDC-041 |

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-CDC-001 | Record | ECU-level functional and algorithmic chain record for cockpit HPC behavior | `REQ-CDC-HMI-001`, `REQ-CDC-VSTATE-001` | Bidirectional trace review |
| SYS.1 | SYS1-CDC-001 | Driver sees correct cluster critical state, telltales and warnings from cold start onward; misleading frozen cues are prohibited. | `REQ-INF-CLST-001`, `REQ-INF-SAFE-001`, `REQ-CDC-HMI-002` | Vehicle/HIL test |
| SYS.2 | SYS2-CDC-001 | Allocate HMI safety layer/VSTATE to `VM-SAFE`, AUDIO to `VM-AUDIO`, HMI UI/NAV to `VM-IVI`, supervision/overlay/chime/camera bypass to safety island. | `REQ-CDC-HMI-011`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-002` | Architecture review, HIL |
| SWE.1 | SWE1-CDC-001 | HMI safety layer arbitrates telltales, runs lamp check, fails visible on timeout, and switches to fallback on QM guest heartbeat loss. | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011` | SIL/HIL fault injection |
| SWE.3 | SWE3-CDC-001 | Runnables use static tables, dual-inverted overlay enable, freshness counters and bounded chime-ack timer with defined return codes; no blocking call into QM. | `REQ-CDC-HMI-007`, `REQ-CDC-VSTATE-004`, `REQ-CDC-AUDIO-003` | Unit test, WCET analysis |
| SWE.4 | SWE4-CDC-001 | C guards verify E2E, validity and dual-inverted enable before cluster/restriction output; escalate on timeout and report Dem events. | `REQ-CDC-VSTATE-001`, `REQ-CDC-AUDIO-002`, `REQ-BODY-SYS-020` | Static analysis, unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-ECU-CDC-002 | Record | ECU-level ISO 26262 safety chain record for cluster, chime and state supervision | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002` | Bidirectional trace review |
| SYS.1 | SF-CDC-001 | Safety Goal: correct non-frozen cluster state, mandatory telltales, camera indication and safety chimes under QM/communication failure. | ASIL B *(illustrative)* / 200 ms telltale, 100 ms chime, 2 s camera *(illustrative)* | `REQ-INF-SAFE-001`, `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002` | HARA/FTA, HIL |
| SYS.2 | SF-CDC-002 | TSR: safety-island heartbeat/watchdog, overlay/camera/chime hardware paths, independent speed/gear cross-check, invalid-speed-as-moving. | ASIL B *(illustrative)* / 200 ms signal timeout *(illustrative)* | `REQ-BODY-SYS-026`, `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-012` | FFI analysis, fault injection |
| SWE.1 | SF-CDC-003 | SSR: E2E CRC/counter and plausibility rejection, fail-visible telltales, safety-chime escalation, stale guidance suppression. | ASIL B *(illustrative)* / 50 ms chime ack *(illustrative)* | `REQ-CDC-VSTATE-001`, `REQ-CDC-HMI-003`, `REQ-CDC-NAV-007` | SIL fault injection |
| SWE.3 | SF-CDC-004 | Dual-inverted safety enable words with CRC, immutable snapshots, bounded freshness/ack counters, navigation service-timeout monitor. | ASIL B *(illustrative)* / 20 ms state heartbeat *(illustrative)* | `REQ-CDC-VSTATE-004`, `REQ-CDC-HMI-011`, `REQ-CDC-NAV-003` | Unit test, fault injection |
| SWE.4 | SF-CDC-005 | Defensive C guard: dual-word check, E2E status check, timeout escalation, Dem reporting, no frozen output writes. | ASIL B *(illustrative)* / immediate on detection | `REQ-CDC-VSTATE-001`, `REQ-CDC-AUDIO-005`, `REQ-BODY-SYS-021` | MISRA C:2025 analysis, unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-ECU-CDC-003 | Record | ECU-level timing, resource and interface chain record | `REQ-INF-PERF-001`, `REQ-INF-IF-001` | Bidirectional trace review |
| SYS.1 | NFR-CDC-001 | Cluster first frame within 2 s, safety-island default telltales within 500 ms, camera within 2 s, center UI within 15 s *(illustrative)*. | `REQ-INF-PERF-001`, `REQ-CDC-HMI-001`, `REQ-CDC-HMI-013` | HIL cold-start timing |
| SYS.2 | NFR-CDC-002 | Telltale <= 200 ms, chime <= 100 ms, signal timeout 200 ms, guest-loss 300 ms, state publication 20 ms, WCET budgets 1-5 ms *(illustrative)*. | `REQ-CDC-HMI-002`, `REQ-CDC-AUDIO-002`, `REQ-CDC-VSTATE-004` | Timing analysis, HIL |
| SWE.1 | NFR-CDC-003 | Static RAM/ROM budgets, pre-allocated audio buffers, >= 20 percent A2B headroom, no heap in safety/mixing paths *(illustrative)*. | `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-005`, `REQ-CDC-NAV-008` | Static analysis, budget review |
| SWE.3 | NFR-CDC-004 | Quiescent single-digit mA class in Standby, 1-3 W in Suspend, thermal brightness derating before blanking *(illustrative)*. | `REQ-INF-ENV-001`, `REQ-CDC-HMI-008`, `REQ-CDC-VSTATE-005` | Bench power/thermal test |
| SWE.4 | NFR-CDC-005 | Bounded loops, explicit initialisation, static allocation, MISRA C:2025 / CERT C compliance, Dem/DTC snapshot capture outside critical paths. | `REQ-CDC-VSTATE-011`, `REQ-CDC-AUDIO-011`, `REQ-CDC-NAV-011` | Static analysis, unit test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-ECU-CDC-004 | Record | ECU-level domain-to-hardware chain record for cockpit HPC | `REQ-INF-CLST-001`, `REQ-BODY-SYS-026` | Bidirectional trace review |
| DOM | DOM-CDC-001 | Vehicle/domain requires mandatory cluster telltales, speed and gear from power-on through degraded states; ECU naming `ECU-IVI-CDC` / `ECU-INF-CDC` denotes the same CDC class. | `REQ-INF-CLST-001`, `REQ-INF-SAFE-001`, `REQ-BODY-SYS-028` | Domain review, HIL |
| SYS.1 | SYS1-CDC-002 | Cockpit HPC supervision owns safe defaults before QM guests start and continuous supervision of cluster critical-state rendering. | `REQ-CDC-HMI-001`, `REQ-CDC-VSTATE-013`, `REQ-INF-PERF-001` | HIL boot-order test |
| SYS.2 | SYS2-CDC-002 | Independent CAN FD cross-check of speed/gear/standstill in safety island plus `VM-SAFE` plausibility, E2E protection and FFI partitioning. | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-CDC-VSTATE-001` | FFI analysis, signal injection |
| HWE.1 | HWE-CDC-001 | Lockstep safety cores or companion MCU, independent clock, RAM/ROM self-test, watchdog, HSM, own CAN FD transceiver and direct overlay/camera/chime paths *(illustrative)*. | `REQ-INF-SAFE-001`, `REQ-CDC-HMI-013`, `REQ-CDC-AUDIO-002` | Hardware inspection, fault injection |
| HWE.2 | HWE-CDC-002 | Hypervisor second-stage translation, IOMMU/MPU, reserved CPU/display/audio slots, SerDes display links, A2B/I2S amplifier and muxes. | `REQ-INF-SEC-001`, `REQ-CDC-VSTATE-009`, `REQ-CDC-AUDIO-004` | Design review, bench test |
| HWE.3 | HWE-CDC-003 | KL30/KL15 virtual supply, Standby wake domain, amplifier mute and display blank before SoC rail removal, OEM transient/EMC profile *(illustrative)*. | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-023`, `REQ-INF-ENV-001` | Power-cycle and sleep/wake bench test |

### Per-SWC Level Chains (SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

#### SWC-CDC-HMI: Cluster Critical-State Rendering under HPC Supervision (CH-ECU-CDC-001)
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-CDC-011 | Driver sees correct speed, gear and mandatory telltales from cold start; cluster never shows frozen QM content. | `REQ-CDC-HMI-001`, `REQ-CDC-HMI-002`, `REQ-INF-CLST-001` | HIL cold-start/video test |
| SYS.2 | SYS2-CDC-011 | HMI safety layer in `VM-SAFE`, UI in `VM-IVI`; safety island owns overlay layer, watchdog and lamp-check handover with reserved display bandwidth. | `REQ-CDC-HMI-011`, `REQ-CDC-HMI-012`, `REQ-BODY-SYS-026` | Architecture review, FFI analysis |
| HWE.1-HWE.3 | HWE-CDC-011 | Hardware display overlay layer and camera mux not writable by QM; SerDes link status and backlight control reported to safety island. | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-013`, `REQ-INF-IF-001` | Bench display fault injection |
| SWE.1 | SWE1-CDC-011 | Fail-visible mandatory telltales, priority arbitration, restriction enforcement, guest heartbeat loss detection and trusted input path. | `REQ-CDC-HMI-003`, `REQ-CDC-HMI-006`, `REQ-CDC-HMI-012` | SIL/HIL test |
| SWE.2 | SWE2-CDC-011 | Runnables: telltale/overlay supervision 20 ms, restriction processing 20 ms, guest heartbeat 50 ms, chime supervision 10 ms; SOME/IP `VehicleState` and `TelltaleStatus` ports. | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-007`, `IF-CDC-HMI-001` | Integration test, WCET |
| SWE.3 | SWE3-CDC-011 | `HmiSupervise()` reconciles telltale requests, dual-inverted `overlayEnable`, lamp-check timer, fallback surface and bounded chime-ack timer. | `REQ-CDC-HMI-003`, `REQ-CDC-HMI-011`, `SCN-CDC-HMI-003` | Unit test |
| SWE.4 | SWE4-CDC-011 | Static `telltalePriorityTbl[]`, CRC + inverted enable check, freshness check on `VehicleState`/`TelltaleStatus`, Dem events, no QM blocking calls. | `REQ-CDC-HMI-002`, `REQ-CDC-HMI-011`, `REQ-BODY-SYS-028` | MISRA C:2025, fault injection |

#### SWC-CDC-AUDIO: Audio / A2B Fault Fallback (CH-ECU-CDC-002)
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-CDC-021 | Safety-critical chimes remain audible despite QM audio hang, A2B link loss or amplifier faults; eCall path retains priority below safety chimes. | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-013`, `REQ-INF-AUD-001` | HIL acoustic test |
| SYS.2 | SYS2-CDC-021 | `SWC-CDC-AUDIO` in `VM-AUDIO`; safety-island dedicated chime trigger into amplifier/DSP independent of QM; defined 50 ms ack / 100 ms playback FTTI *(illustrative)*. | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-005`, `REQ-BODY-SYS-028` | FFI analysis, HIL |
| HWE.1-HWE.3 | HWE-CDC-021 | A2B *(vendor example, unverified)* or I2S/TDM/AVB-TSN link, amplifier status/thermal feedback, dedicated hardware safety-chime channel, pop-free mute control. | `REQ-CDC-AUDIO-004`, `REQ-CDC-AUDIO-005`, `REQ-INF-AUD-001` | Bench A2B/amplifier fault test |
| SWE.1 | SWE1-CDC-021 | Priority mixing, chime deduplication/ack, amplifier mute until clock/A2B valid, A2B degradation, ANC fail-silent, microphone privacy gating. | `REQ-CDC-AUDIO-001`, `REQ-CDC-AUDIO-003`, `REQ-CDC-AUDIO-012` | SIL unit test |
| SWE.2 | SWE2-CDC-021 | Runnables: focus arbitration 10 ms, chime timer 10 ms, A2B supervision 100 ms, mixing audio frame 1-10 ms; ports `ChimeRequest`, `AudioAck`, `AmplifierStatus`. | `REQ-CDC-AUDIO-003`, `REQ-CDC-AUDIO-011`, `IF-CDC-AUDIO-001` | Integration test, WCET |
| SWE.3 | SWE3-CDC-021 | `AudioArbitrate()` computes priority, ducks lower sources, tracks `chimeAckTimers` and `a2bErrorCounters`, escalates to safety island on timeout/link loss. | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-005`, `SCN-CDC-AUDIO-004` | Unit fault injection |
| SWE.4 | SWE4-CDC-021 | Static `audioPriorityTbl[]`, pre-allocated buffers, `A2B_LINK_OK` check and chime-ack deadline guard, Dem reporting, fallback to `SI_CHIME_TRIGGER`. | `REQ-CDC-AUDIO-002`, `REQ-CDC-AUDIO-004`, `REQ-BODY-SYS-020` | Static analysis, HIL |

#### SWC-CDC-NAV: Navigation Service Timeout (CH-ECU-CDC-003)
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-CDC-031 | Guidance, turn cues and speed-limit display stay timely and non-misleading; stale or missing services degrade gracefully without blocking the driver. | `REQ-CDC-NAV-003`, `REQ-CDC-NAV-007`, `REQ-INF-NAV-001` | SIL/HIL guidance test |
| SYS.2 | SYS2-CDC-031 | `SWC-CDC-NAV` in `VM-IVI` (QM) with bounded service-timeout detection on SOME/IP guidance/energy services, 30 s route checkpointing *(illustrative)* and dead-reckoning fallback. | `REQ-CDC-NAV-001`, `REQ-CDC-NAV-009`, `REQ-CDC-NAV-008` | Integration timeout test |
| HWE.1-HWE.3 | HWE-CDC-031 | GNSS antenna/IMU and TCU Ethernet path, GPU/display queue isolation so map rendering pressure cannot starve `VM-SAFE` cluster content. | `REQ-CDC-NAV-008`, `REQ-INF-IF-001`, `REQ-CDC-HMI-011` | GPU contention bench test |
| SWE.1 | SWE1-CDC-031 | Fix-age and service-freshness checks, map slot signature/integrity verification, stale speed-limit suppression, consent-gated off-board location. | `REQ-CDC-NAV-002`, `REQ-CDC-NAV-006`, `REQ-CDC-NAV-007` | SIL unit test |
| SWE.2 | SWE2-CDC-031 | Runnables: GNSS/DR fusion 20 ms, guidance update 1 Hz, render submission up to 30 fps, EV planner 1 s worker, checkpoint 30 s; ports `NavGuidance`, `EnergyState`, `GnssFix`. | `REQ-CDC-NAV-001`, `REQ-CDC-NAV-004`, `IF-CDC-NAV-003` | Integration test |
| SWE.3 | SWE3-CDC-031 | `NavGuidanceGuard()` checks service age and checksummed checkpoint, suppresses stale cues, computes dead-reckoning error bound and reduces render quality. | `REQ-CDC-NAV-003`, `REQ-CDC-NAV-008`, `SCN-CDC-NAV-008` | Unit timeout injection |
| SWE.4 | SWE4-CDC-031 | Static fusion state, monotonic `guidanceAgeMs` deadline guard, immutable guidance snapshot, Dem event on timeout, no stale speed-limit publication. | `REQ-CDC-NAV-007`, `REQ-CDC-NAV-011`, `REQ-CDC-NAV-010` | Static analysis, unit test |

#### SWC-CDC-VSTATE: Vehicle-State Signal E2E (CH-ECU-CDC-004)
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-CDC-041 | Driving restrictions and vehicle-state consumers rely on authentic, fresh speed, gear and standstill; invalid speed is treated as moving. | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-INF-SAFE-001` | HIL restriction test |
| SYS.2 | SYS2-CDC-041 | `SWC-CDC-VSTATE` in `VM-SAFE`; CAN FD safety-island independent monitor and `VM-SAFE` E2E/plausibility cross-check with 200 ms timeout and 20 ms heartbeat *(illustrative)*. | `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-012`, `REQ-BODY-SYS-021` | FFI analysis, fault injection |
| HWE.1-HWE.3 | HWE-CDC-041 | Safety-island CAN FD transceiver and HSM/MAC acceleration, wake domain retaining signal monitoring in Standby, protected `VM-SAFE` memory. | `REQ-CDC-VSTATE-009`, `REQ-CDC-VSTATE-010`, `REQ-BODY-SYS-026` | Hardware review, bench test |
| SWE.1 | SWE1-CDC-041 | E2E CRC/counter verification, timeout timers, speed/wheel/gear/acceleration plausibility, validity flags, startup never `Driving`, OTA gating. | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-003`, `REQ-CDC-VSTATE-013` | SIL E2E injection |
| SWE.2 | SWE2-CDC-041 | Runnables: acquisition/validation 10 ms, state machine 20 ms, plausibility 20 ms, publication 20 ms, heartbeat supervision 50 ms; SOME/IP `VehicleState`. | `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-004`, `IF-CDC-VSTATE-004` | Integration test, WCET |
| SWE.3 | SWE3-CDC-041 | `VstateValidate()` checks E2E profile CRC/counter, freshness, plausibility and safety-island cross-check; updates dual-inverted safety word and fail-active restrictions. | `REQ-CDC-VSTATE-004`, `REQ-CDC-VSTATE-006`, `SCN-CDC-VSTATE-005` | Unit test |
| SWE.4 | SWE4-CDC-041 | Static signal table, bounded loops, CRC/counter check before state use, dual-inverted `restrictionsSafe`, Dem snapshot on E2E/timeout error. | `REQ-CDC-VSTATE-001`, `REQ-CDC-VSTATE-011`, `REQ-BODY-SYS-021` | MISRA C:2025, unit test |

## Vehicle-to-Stack Context Diagram

`flowchart` tracing DOM/SYS.1 vehicle intent through the cockpit DC hardware, HPC guests and SWCs to SWE.3 modules and SWE.4 guards. Source IDs: `DOM-CDC-001`, `SYS1-CDC-001`, `SYS1-CDC-002`, `CH-ECU-CDC-001`..`004`.

```mermaid
flowchart TD
    V["Vehicle and driver / OEM intent DOM"] --> D["Infotainment and cockpit domain REQ-INF-SAFE-001"]
    D --> E["ECU-IVI-CDC / ECU-INF-CDC HPC SYS1-CDC-002"]
    E --> HW["HWE: safety island, SoC, Hypervisor, displays, A2B amp, CAN FD, Ethernet"]
    HW --> GUESTS["VM-SAFE / VM-AUDIO / VM-IVI partition allocation SYS2-CDC-001"]
    GUESTS --> SWC["SWC-CDC-HMI / SWC-CDC-AUDIO / SWC-CDC-NAV / SWC-CDC-VSTATE"]
    SWC --> MOD["SWE.3 runnables: HmiSupervise, AudioArbitrate, NavGuidanceGuard, VstateValidate"]
    MOD --> CODE["SWE.4 guards: E2E CRC/counter, dual-inverted enables, timeouts, Dem"]
    CODE --> SAFE["Safe cluster state, safety chime, restrictions and DTCs"]
    SAFE --> V
```

## System Architecture Diagram

Cockpit DC system architecture with displays, audio amplifier, hypervisor, Ethernet, safety island and the safe-state path. Source IDs: `SYS2-CDC-001`, `SYS2-CDC-002`, `SYS2-CDC-003`, `HWE-CDC-001`..`003`, `IF-CDC-001`..`003`.

```mermaid
flowchart LR
    subgraph VEH["Vehicle network and cabin"]
        GW["Gateway and zonal ECUs"]
        TCU["Connectivity TCU"]
        ADAS["ADAS domain controller"]
        DISP["Cluster, center display, HUD"]
        AMP["Audio amplifier and speakers"]
        CAM["Rear camera"]
        MIC["A2B mics and ANC sensors"]
        GNSS["GNSS antenna and IMU"]
        PWR["KL30 and virtual KL15 power"]
    end
    subgraph CDC["ECU-IVI-CDC / ECU-INF-CDC cockpit HPC"]
        subgraph SI["Safety island AUTOSAR Classic ASIL B illustrative"]
            SUP["Watchdog and heartbeat supervision"]
            OVL["Telltale overlay and camera mux"]
            CHM["Dedicated safety chime trigger"]
            CMON["Independent CAN FD signal monitor"]
        end
        subgraph SOC["Application SoC with Type 1 Hypervisor"]
            HYP["Hypervisor spatial and temporal partitioning"]
            HSM["HSM root of trust and secure boot"]
            VSAFE["VM-SAFE: QNX OS for Safety or hardened Linux plus Adaptive AUTOSAR"]
            VAUD["VM-AUDIO: Linux RT or QNX"]
            VIVI["VM-IVI: Android Automotive OS or Linux AGL"]
            SW["Virtual Ethernet switch and shared-memory channels"]
            HSM --> HYP
            HYP --> VSAFE
            HYP --> VAUD
            HYP --> VIVI
            HYP --> SW
        end
    end
    PWR --> SI
    PWR --> SOC
    GW -->|"CAN FD with E2E"| CMON
    GW -->|"1000BASE-T1 SOME/IP gPTP DoIP"| SW
    TCU -->|"Ethernet GNSS time map OTA"| SW
    ADAS -->|"Ethernet warnings"| SW
    GNSS --> VIVI
    MIC <--> VAUD
    CAM --> OVL
    CMON <-->|"cross-check"| VSAFE
    SUP -->|"watchdog reset power"| HYP
    VSAFE --> OVL
    OVL --> DISP
    VIVI --> DISP
    VAUD -->|"A2B or I2S/TDM"| AMP
    CHM -->|"dedicated safety chime"| AMP
    VSAFE <-->|"VehicleState and services"| SW
    VAUD <--> SW
    VIVI <--> SW
```

## Functional and Algorithmic Flow Diagram

Flow covering cold-start ordering, E2E/plausibility gates, HPC supervision, degraded cluster and audio/navigation fallback. Source IDs: `ALG-CDC-001`..`006`, `SF-CDC-001`..`005`, `REQ-CDC-HMI-001`, `REQ-CDC-VSTATE-001`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-003`.

```mermaid
flowchart TD
    ON["Power-on KL30 and wake"] --> SI["Safety island self-test and default telltales within 500 ms"]
    SI -->|"self-test fail"| SAFE["Safe state: default telltales, amp muted, DTC"]
    SI -->|"pass"| REL["Release SoC, verified boot of hypervisor and guests"]
    REL --> VS["VSTATE Init then Parked or Fault, never Driving from NVM"]
    VS --> E2E{"CAN FD and SOME/IP E2E CRC, counter, timeout OK?"}
    E2E -->|"no"| DEG["VSTATE Degraded: invalid speed treated as moving, restrictions fail active"]
    E2E -->|"yes"| PL{"Speed, gear, wheel speeds and SI cross-check plausible?"}
    PL -->|"no"| DEG
    PL -->|"yes"| CLU["HMI cluster critical state under SI overlay and watchdog"]
    CLU --> GUEST{"QM guest heartbeat and display link healthy?"}
    GUEST -->|"no"| FB["GuestFallback: SI overlay, fallback cluster, lamp check state kept"]
    GUEST -->|"yes"| WARN{"Safety warning or chime request?"}
    WARN -->|"yes"| AUD{"AUDIO ack within 50 ms and A2B link OK?"}
    AUD -->|"yes"| PLAY["Priority mix and play chime"]
    AUD -->|"no"| SI_CH["Escalate to SI dedicated safety chime path"]
    WARN -->|"no"| NAV{"Nav guidance service fresh?"}
    NAV -->|"no"| NAV_DEG["Suppress stale cues, dead reckoning, DTC"]
    NAV -->|"yes"| NORMAL["Normal cluster, guidance and media"]
    DEG --> SAFE_DBG["Degraded cluster with SI telltales and conservative restrictions"]
    FB --> SAFE_DBG
    SI_CH --> SAFE_DBG
    NAV_DEG --> SAFE_DBG
    SAFE_DBG --> REC{"Valid signals and power cycle or secured reset?"}
    REC -->|"yes"| VS
    REC -->|"no"| SAFE
```

## Interaction Sequence Diagram

Sequence with HPC service timeout (navigation guidance / audio chime acknowledgement), fault injection, safety-island escalation and recovery. Source IDs: `SYS2-CDC-001`, `SYS2-CDC-003`, `IF-CDC-003`, `ALG-CDC-003`, `ALG-CDC-004`, `REQ-CDC-HMI-007`, `REQ-CDC-AUDIO-002`, `REQ-CDC-NAV-003`, `SCN-CDC-AUDIO-002`, `SCN-CDC-NAV-008`.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant VSTATE as SWC-CDC-VSTATE in VM-SAFE
    participant HMI as SWC-CDC-HMI safety layer
    participant AUDIO as SWC-CDC-AUDIO in VM-AUDIO
    participant NAV as SWC-CDC-NAV in VM-IVI
    participant SI as Safety island HPC supervisor
    participant DEM as Dem and Dcm
    participant TST as Tester
    DRV->>VSTATE: CAN FD speed gear and SOME/IP vehicle signals
    VSTATE->>VSTATE: Verify E2E CRC counter timeout and plausibility
    VSTATE->>HMI: Publish VehicleState 20 ms with validity and heartbeat
    HMI->>SI: Heartbeat and overlay status
    HMI->>AUDIO: ChimeRequest safety priority deadline 100 ms
    alt HPC audio service healthy
        AUDIO-->>HMI: AudioAck accepted within 50 ms
        AUDIO->>DRV: Mix and play chime via A2B amplifier
    else HPC service timeout or A2B link loss fault injection
        HMI->>SI: Escalate safety chime after 50 ms ack timeout
        SI->>DRV: Trigger dedicated safety chime within 100 ms
        SI->>DEM: Report audio service timeout and A2B fault DTC
        HMI->>HMI: Switch cluster to GuestFallback with SI telltales
    end
    HMI->>NAV: Request NavGuidance and HUD turn cue
    alt HPC navigation service fresh
        NAV-->>HMI: NavGuidance with freshness timestamp
    else HPC navigation service timeout fault injection
        HMI->>HMI: Suppress stale guidance and speed limit
        NAV->>NAV: Dead reckoning with bounded error and checkpoint
        NAV->>DEM: Report guidance service timeout DTC
    end
    TST->>DEM: UDS 0x19 ReadDTCInformation and 0x22 read state DID
    DEM-->>TST: DTC snapshot and degraded state
    TST->>SI: UDS 0x31 secured reset or guest restart at standstill
    SI->>AUDIO: Restart VM-AUDIO and rediscover A2B nodes
    SI->>HMI: Restore healthy heartbeat and cleared fallback
    SI->>DEM: Confirm fault healed
```

## SWC and Software Architecture Diagram

Adaptive AUTOSAR / Linux / QNX coexistence on the cockpit HPC with RTE/VFB-style ports, runnables and safety-island Classic stack. Source IDs: `SYS2-CDC-001`, `SWE2-CDC-001`, `REQ-CDC-VSTATE-009`, `REQ-CDC-HMI-011`, `REQ-CDC-AUDIO-001`, `REQ-CDC-NAV-003`.

```mermaid
flowchart TD
    subgraph CLASSIC["Safety island: AUTOSAR Classic ASIL B illustrative"]
        SI_RUN["SI supervision runnable, watchdog, cross-check"]
        SI_OUT["Telltale overlay, camera mux, safety chime trigger"]
        SI_COM["CAN FD driver, Com, Dem, Dcm"]
    end
    subgraph VSAFE_G["VM-SAFE: QNX OS for Safety or hardened Linux plus Adaptive AUTOSAR"]
        VSTATE["SWC-CDC-VSTATE: VstateValidate, StateEval, PublishVehicleState"]
        HMIS["SWC-CDC-HMI safety layer: HmiSupervise, TelltaleArbitrate, ChimeSupervise"]
        AP["Adaptive platform: State Management, Execution Management, PHM, UCM, SOME/IP"]
        RTE_S["RTE and VFB ports: VehicleState, TelltaleStatus, ChimeRequest"]
    end
    subgraph VAUD_G["VM-AUDIO: Linux RT or QNX"]
        AUD["SWC-CDC-AUDIO: AudioArbitrate, ChimeSupervise, A2BSupervise"]
        AUDIO_BSW["Audio drivers: A2B or I2S, amplifier control, Dem proxy"]
    end
    subgraph VIVI_G["VM-IVI: Android Automotive OS or Linux AGL QM"]
        HMIU["SWC-CDC-HMI UI: widgets, input, composition"]
        NAV["SWC-CDC-NAV: NavFusion, NavGuidanceGuard, MapRenderer"]
        VHAL["Vehicle HAL, VSIDL, SOME/IP client, consent manager"]
    end
    HYPER["Type 1 hypervisor: CPU time partitions, IOMMU, shared-memory channels, virtio"]
    CLASSIC -->|"watchdog and safe-state commands"| HYPER
    VSTATE --> RTE_S
    HMIS --> RTE_S
    RTE_S --> AP
    AP --> HYPER
    AUD --> AUDIO_BSW
    AUDIO_BSW --> HYPER
    HMIU --> VHAL
    NAV --> VHAL
    VHAL --> HYPER
    HYPER -->|"allow-listed channels and SOME/IP"| CLASSIC
    RTE_S -->|"VehicleState and restrictions"| AUD
    RTE_S -->|"VehicleState and restrictions"| VHAL
    HMIS -->|"ChimeRequest"| AUD
    SI_RUN --> SI_OUT
```

## State Flow and State Machine

Cockpit power and start-up state machine combining VSTATE operational states with ECU power modes, degraded cluster and safe-state transitions. Guards and timers are *(illustrative)* from `working-concept.md` and `architecture.md`. Source IDs: `REQ-CDC-VSTATE-002`, `REQ-CDC-VSTATE-005`, `REQ-CDC-VSTATE-012`, `REQ-CDC-VSTATE-013`, `REQ-CDC-HMI-001`, `REQ-CDC-HMI-011`.

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Standby: KL30 present and wake domain alive
    Standby --> BootInit: wake event and SI self-test pass
    BootInit --> LampCheck: SI default telltales and amp muted
    BootInit --> SafeState: SI self-test fail or verified boot fail
    LampCheck --> Active: cluster first frame within 2 s and VSTATE Parked
    LampCheck --> SafeState: lamp check fail or SI alarm
    Active --> Standby: sleep granted after guests save state
    Active --> Suspend: short stop with SoC suspend to RAM
    Suspend --> Active: wake event and cluster frame within 1 s
    Active --> DegradedCluster: QM guest heartbeat lost or HPC service timeout
    Active --> DegradedCluster: CAN E2E failure or signal timeout
    Active --> SafeState: SI alarm or plausibility fault
    DegradedCluster --> Active: healthy guest and valid signals confirmed
    DegradedCluster --> SafeState: fault persists or SI alarm
    SafeState --> BootInit: fault cleared and power cycle or secured reset
    SafeState --> Off: sleep timeout
```

## Module Design and Code-Level Design

**SWE.3 module contract (all four SWCs, illustrative budgets):**

| Module / runnable | Partition and period | Ports (`Rte_Read_*` / `Rte_Write_*` / SOME/IP) | Internal static data structures | Error handling and return codes |
|---|---|---|---|---|
| `VstateValidate` / `StateEval` / `PublishVehicleState` (`SWC-CDC-VSTATE`) | `VM-SAFE`, 10 ms / 20 ms / 20 ms, WCET <= 2 ms / 1 ms / 1 ms | Read `Speed`, `WheelSpeeds`, `Gear`, `ParkBrake`, `PowerMode`, `SafetyIslandStatus`, `TimeSync`; write `VehicleState`, `DrivingRestrictions`, heartbeat | `static VstateSignalTbl[16]`, `E2eCtxTbl[16]` (CRC + rolling counter + timeout), `VstateSnapshotT`, `uint32 restrictionsSafe` and `~restrictionsSafe` | `VSTATE_OK`, `VSTATE_E_E2E`, `VSTATE_E_TIMEOUT`, `VSTATE_E_PLAUS`, `VSTATE_E_SI_DISAGREE`; Dem events on CRC/counter/timeout; invalid speed -> moving |
| `HmiSupervise` / `TelltaleArbitrate` / `ChimeSupervise` (`SWC-CDC-HMI`) | `VM-SAFE`, 20 ms / 20 ms / 10 ms, WCET <= 2 ms / 1 ms / 1 ms | Read `VehicleState`, `TelltaleStatus`, `GuestHeartbeat`, `VariantCrc`; write `ClusterSafeSurface`, `OverlayEnable`, `ChimeRequest`, `SiEscalate` | `static TelltalePriorityTbl[]`, `uint32 overlayEnable` and `~overlayEnable` with CRC, `lampCheckTimer`, `guestMissedCnt[3]`, `chimeAckTimer` | `HMI_OK`, `HMI_E_TELLTALE_TIMEOUT`, `HMI_E_GUEST_LOST`, `HMI_E_DISPLAY_LINK`, `HMI_E_UNTRUSTED`; fail-visible mandatory telltales |
| `AudioArbitrate` / `ChimeSupervise` / `A2BSupervise` (`SWC-CDC-AUDIO`) | `VM-AUDIO`, 10 ms / 10 ms / 100 ms, WCET <= 2 ms / 1 ms / 2 ms | Read `ChimeRequest`, `AudioAck`, `AmplifierStatus`, `A2bNodeState`, `VehicleState`; write `AudioStream`, `AmpMute`, `AudioState`, `SiChimeTrigger` | `static AudioPriorityTbl[]` (safety > eCall > warning > nav > phone > media), pre-allocated `ChimeRequestT pendingChimes[8]`, `chimeAckTimers[8]`, `a2bErrorCounters[]` | `AUDIO_OK`, `AUDIO_E_ACK_TIMEOUT`, `AUDIO_E_A2B_LINK`, `AUDIO_E_AMP_FAULT`, `AUDIO_E_MIC_UNAUTH`; escalate to safety island and mute affected channels |
| `NavFusion` / `NavGuidanceGuard` / `MapIntegrityCheck` (`SWC-CDC-NAV`) | `VM-IVI`, 20 ms / 1 Hz / startup-update, WCET <= 2 ms / 5 ms / bounded | Read `GnssFix`, `Imu`, `EnergyState`, `MapSlotMeta`, `ConsentState`; write `NavGuidance`, `SpeedLimit`, `MapDegraded` | `static NavFusionStateT`, `NavCheckpointT` with checksum, `guidanceAgeMs`, `drErrorBound`, `mapSlotActive` | `NAV_OK`, `NAV_E_SERVICE_TIMEOUT`, `NAV_E_STALE_FIX`, `NAV_E_MAP_CORRUPT`, `NAV_E_SPOOF_SUSPECT`; suppress stale cues, dead reckoning, Dem event |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C conventions; all thresholds illustrative; `Dem_SetEventStatus` and RTE signatures are AUTOSAR-style pseudocode):**

```c
/* SWE.4 combined safety guard for HMI cluster, AUDIO A2B fallback,
   NAV service timeout and VSTATE signal E2E (illustrative C). */
#include <stdint.h>
#include <stdbool.h>

#define CDC_SIGNAL_TIMEOUT_MS (200U)
#define CDC_CHIME_ACK_MS      (50U)
#define CDC_NAV_SERVICE_MS    (500U)
#define CDC_SAFETY_MAGIC      (0xA5C3U)
#define CDC_MAX_CHIMES        (8U)

typedef struct {
    uint16_t crc;
    uint8_t  counter;
    uint32_t ageMs;
    bool     valid;
} CdcE2EStateT;

typedef struct {
    uint32_t value;
    uint32_t inverse;
    uint16_t crc;
} CdcDualWordT;

typedef struct {
    uint32_t requestId;
    uint8_t  priority;
    uint32_t waitMs;
    bool     active;
} CdcChimeSlotT;

/* Static storage: no dynamic allocation in safety or mixing paths. */
static CdcE2EStateT  speedE2E;
static CdcE2EStateT  guidanceE2E;
static CdcDualWordT  restrictionsSafe;
static CdcDualWordT  clusterOverlayEnable;
static CdcChimeSlotT chimeSlots[CDC_MAX_CHIMES];
static uint8_t       a2bErrorCount;
static uint16_t      debounceMs;

static bool Cdc_DualWordValid(const CdcDualWordT *pWord)
{
    bool ok = false;
    if (pWord != NULL)
    {
        ok = ((pWord->value ^ pWord->inverse) == 0xFFFFFFFFUL) &&
             (pWord->crc == (uint16_t)(pWord->value ^ CDC_SAFETY_MAGIC));
    }
    return ok;
}

static void Cdc_DualWordSet(CdcDualWordT *pWord, uint32_t value)
{
    if (pWord != NULL)
    {
        pWord->value  = value;
        pWord->inverse = ~value;
        pWord->crc    = (uint16_t)(value ^ CDC_SAFETY_MAGIC);
    }
}

static bool Cdc_E2ECheck(uint16_t rxCrc, uint8_t rxCounter, CdcE2EStateT *pCtx,
                         uint32_t rxAgeMs)
{
    bool ok = false;
    if ((pCtx != NULL) && (rxAgeMs <= CDC_SIGNAL_TIMEOUT_MS))
    {
        /* CRC and rolling counter verified before any safety use (ISO 26262 Part 6). */
        if ((rxCrc == pCtx->crc) && (rxCounter != pCtx->counter))
        {
            pCtx->counter = rxCounter;
            pCtx->ageMs   = rxAgeMs;
            pCtx->valid   = true;
            ok = true;
        }
        else
        {
            pCtx->valid = false;
            (void)Dem_SetEventStatus(DEM_CDC_E2E_SPEED, DEM_EVENT_STATUS_FAILED);
        }
    }
    else if (pCtx != NULL)
    {
        pCtx->valid = false;
        (void)Dem_SetEventStatus(DEM_CDC_SIGNAL_TIMEOUT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        /* Null context: no state update. */
    }
    return ok;
}

/* VSTATE: invalid speed is treated as moving; restrictions stay fail-active. */
static void Cdc_VstateGuard(uint16_t rxCrc, uint8_t rxCounter, uint32_t ageMs,
                            bool speedPlausible, bool siCrossCheckOk)
{
    bool speedOk = Cdc_E2ECheck(rxCrc, rxCounter, &speedE2E, ageMs);
    bool safeRestrict = true;

    if (speedOk && speedPlausible && siCrossCheckOk)
    {
        debounceMs = (debounceMs < 100U) ? (uint8_t)(debounceMs + 10U) : 100U;
        if (debounceMs >= 100U)
        {
            safeRestrict = false;
        }
    }
    else
    {
        debounceMs = 0U;
        safeRestrict = true;
        (void)Dem_SetEventStatus(DEM_CDC_SPEED_PLAUS, DEM_EVENT_STATUS_FAILED);
    }
    Cdc_DualWordSet(&restrictionsSafe, safeRestrict ? 1UL : 0UL);
}

/* HMI cluster critical state under HPC / safety-island supervision. */
static bool Cdc_ClusterRenderGuard(bool speedE2EValid, bool telltaleFresh,
                                   bool siWatchdogOk, uint16_t variantCrcOk)
{
    bool allowRender = false;
    if (siWatchdogOk && speedE2EValid && telltaleFresh && variantCrcOk &&
        Cdc_DualWordValid(&restrictionsSafe))
    {
        Cdc_DualWordSet(&clusterOverlayEnable, 1UL);
        allowRender = true;
    }
    else
    {
        /* Fail-visible: safety-island overlay and fallback cluster stay active. */
        Cdc_DualWordSet(&clusterOverlayEnable, 0UL);
        (void)Dem_SetEventStatus(DEM_CDC_CLUSTER_FALLBACK, DEM_EVENT_STATUS_FAILED);
    }
    return allowRender;
}

/* AUDIO / A2B fault fallback: escalate safety chime when QM ack misses deadline. */
static void Cdc_AudioFallbackGuard(uint8_t chimeSlot, uint32_t ackWaitMs,
                                   bool a2bLinkOk, bool ampStatusValid)
{
    bool escalate = false;
    if (chimeSlot < CDC_MAX_CHIMES)
    {
        chimeSlots[chimeSlot].waitMs = ackWaitMs;
        if ((!chimeSlots[chimeSlot].active) ||
            (ackWaitMs >= CDC_CHIME_ACK_MS) ||
            (!a2bLinkOk) || (!ampStatusValid))
        {
            escalate = true;
            chimeSlots[chimeSlot].active = false;
        }
    }
    else
    {
        escalate = true;
    }
    if (escalate)
    {
        /* Independent safety-island chime path, never routed through QM audio. */
        (void)Rte_Write_SiChimeTrigger(true);
        (void)Dem_SetEventStatus(DEM_CDC_AUDIO_FALLBACK, DEM_EVENT_STATUS_FAILED);
    }
}

/* NAV HPC service timeout: suppress stale cues and keep bounded dead reckoning. */
static bool Cdc_NavServiceGuard(uint16_t rxCrc, uint8_t rxCounter,
                                uint32_t guidanceAgeMs, bool mapVerified)
{
    bool publish = false;
    bool e2eOk = Cdc_E2ECheck(rxCrc, rxCounter, &guidanceE2E, guidanceAgeMs);
    if (e2eOk && mapVerified && (guidanceAgeMs <= CDC_NAV_SERVICE_MS))
    {
        publish = true;
    }
    else
    {
        /* Suppress stale guidance and speed limit; fall back to dead reckoning. */
        (void)Dem_SetEventStatus(DEM_CDC_NAV_SERVICE_TIMEOUT, DEM_EVENT_STATUS_FAILED);
    }
    return publish;
}
```

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 level outcomes SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4 and bidirectional traceability | [ASPICE 4.1](https://www.automotivespice.com/), [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard |
| ISO 26262:2018 HARA (Part 3), software safety (Part 6), ASIL/FFI analyses (Part 9); ASIL comes from HARA, not from a feature name | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [Reality check section 4.1](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard / Verified |
| ISO 21448:2022 SOTIF for functional insufficiencies such as misleading guidance and delayed rendering | [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Standard |
| ISO/SAE 21434:2021, UNECE R155/R156 and ISO 24089 update engineering; OEM CSMS/SUMS approvals are not ECU certificates | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update), [Reality check section 4.1](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Standard / Verified |
| AUTOSAR Classic/Adaptive coexistence, SOME/IP R22-11, AUTOSAR time sync | [AUTOSAR Classic](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive](https://www.autosar.org/standards/adaptive-platform/), [SOME/IP Protocol](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf) | Standard |
| ISO 14229-1 UDS, ISO 11898-2 CAN FD, ISO 13400-2 DoIP, ISO 15765-2 DoCAN | [ISO 14229-1](https://www.iso.org/standard/87962.html), [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 13400-2](https://www.iso.org/standard/13400-2) | Standard |
| QNX OS for Safety 8.0 certified to ISO 26262 ASIL D / IEC 61508 SIL3; QNX Hypervisor for Safety 8.0 pre-certified to ASIL D; separate press item claims SIL4 | [QNX OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [QNX press release](https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization) | Vendor claim / unverified (certificate scope; SIL3 vs SIL4 inconsistency) |
| AAOS documents IVI, Vehicle HAL, Display Safety, dual-VM and separate safety monitor/DriverUI; AAOS is not positioned as an ASIL-D RTOS | [AAOS documentation](https://source.android.com/docs/automotive), [Reality check section 3](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified (Reference / not an ASIL-D RTOS) |
| AGL SoDeV reference platform decouples software from hardware | [Automotive Grade Linux](https://www.automotivelinux.org/) | Verified (Reference) |
| Analog Devices A2B as daisy-chained audio/control link; Ethernet AVB/TSN or I2S/TDM are valid alternatives | [ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html), [Reality check section 4.2](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Vendor claim / unverified (ADI pages returned connection resets) |
| Vector MICROSAR Adaptive / MICROSAR Hypervisor ASIL D claims; EB corbos Hypervisor title verified only | [MICROSAR Adaptive](https://www.vector.com/en/product/microsar-adaptive/), [MICROSAR Hypervisor](https://www.vector.com/en/product/microsar-hypervisor/), [EB corbos Hypervisor](https://www.elektrobit.com/products/ecu/eb-corbos/hypervisor/) | Vendor claim / unverified |
| Mixed-criticality cockpit uses Android/Linux/QNX/Adaptive/hypervisor; safety chime/display paths use separate safety elements; hypervisor pre-certification alone does not prove ECU FFI | [Reality check sections 3 and 4.1](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified |
| `ECU-IVI-CDC` in cockpit pages vs `ECU-INF-CDC` in infotainment page is a naming/metadata cleanup item, not a functional contradiction | [Reality check section 4.3](../../docs/reality-check/REALITY_CHECK_REPORT.md), [Infotainment domain README](../../book/02-domains/infotainment/README.md) | Verified |
| ASIL B baseline, FTTI <= 200 ms telltale / <= 100 ms chime, 2 s cluster frame, 200 ms signal timeout, 50 ms chime ack, 20 ms state publication, WCET and memory budgets | [Working concept](working-concept.md), [Architecture](architecture.md), [SWC-CDC-HMI](swcs/SWC-CDC-HMI.md) | (illustrative) engineering assumptions pending OEM HARA |

## References
1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (Standard, repository baseline).
2. [Level-chain template](../../templates/level-chain-template.md) - accessed 2026-12-26 (Standard, repository template).
3. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
4. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25 (Standard).
5. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
6. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update), [ISO 24089](https://www.iso.org/standard/81442.html) - accessed 2026-12-25 (Standard).
7. [ISO 14229-1](https://www.iso.org/standard/87962.html), [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 13400-2](https://www.iso.org/standard/13400-2), [ISO 15765-2](https://www.iso.org/standard/84211.html) - accessed 2026-12-25 (Standard).
8. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/), [AUTOSAR SOME/IP Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf), [AUTOSAR Time Sync over Ethernet](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) - accessed 2026-12-25 (Standard).
9. [MISRA C:2025](https://www.misra.org.uk/), [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-25 (Standard).
10. [AAOS documentation](https://source.android.com/docs/automotive), [Automotive Grade Linux](https://www.automotivelinux.org/) - accessed 2026-12-25 (Reference / Verified).
11. [QNX OS for Safety](https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), [QNX Automotive Embedded Software](https://qnx.software/en/industries/automotive) - accessed 2026-12-25 (Vendor claim / unverified certificate scope).
12. [Vector MICROSAR Adaptive](https://www.vector.com/en/product/microsar-adaptive/), [Vector MICROSAR Hypervisor](https://www.vector.com/en/product/microsar-hypervisor/), [EB corbos Hypervisor](https://www.elektrobit.com/products/ecu/eb-corbos/hypervisor/) - accessed 2026-12-25 (Vendor claim / unverified).
13. [ADI A2B Automotive Audio Bus](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) - accessed 2026-12-25 (Vendor claim / unverified; fetch failed per reality check).
14. [Reality check sources](../../docs/reality-check/SOURCES.md), [Reality check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26 (Verified repository cross-check).
15. Repository canonical pages: [ECU README](README.md), [ECU architecture](architecture.md), [Working concept](working-concept.md), [Requirements trace](requirements-trace.md), [HMI SWC](swcs/SWC-CDC-HMI.md), [AUDIO SWC](swcs/SWC-CDC-AUDIO.md), [NAV SWC](swcs/SWC-CDC-NAV.md), [VSTATE SWC](swcs/SWC-CDC-VSTATE.md), [Infotainment domain README](../../book/02-domains/infotainment/README.md), [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-26 (Verified canonical IDs).

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
