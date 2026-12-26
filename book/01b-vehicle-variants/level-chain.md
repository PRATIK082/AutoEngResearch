# Level Chain - Vehicle Variants (DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, TARA and project-specific architecture)  
**Owner:** Vehicle-variant and body-domain architecture  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain records:** `CH-VAR-001` (Functional / Algorithmic), `CH-VAR-002` (Safety), `CH-VAR-003` (Non-Functional / Interface), `CH-VAR-004` (Hardware and Domain)  
**Canonical anchors:** `REQ-VAR-001` to `REQ-VAR-024`, `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, `REQ-BODY-DOOR-014`, `REQ-BODY-EXT-011`, `REQ-BODY-WIN-001` to `REQ-BODY-WIN-003`, `REQ-BCM-DOOR-002`, `REQ-BCM-LIGHT-001`, `REQ-DDM-LOCK-011`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-019`, `SWC-BCM-DOOR`, `SWC-BCM-LIGHT`, `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-LIGHT-BEAM`  
**Normative basis:** [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Variant Requirements](variant-requirements.md), [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md)

## 1. Scope, variant anchors and assumptions

This document decomposes the three reference variants `VAR-CEV-001` (Compact EV), `VAR-PSUV-001` (Premium SUV) and `VAR-CVAN-001` (Commercial Van) from OEM/domain intent down to MISRA C:2025 code-level guards. It traces three concrete variant chains across all nine body/access functions: (1) walk-away locking from `REQ-VAR-003`, `REQ-VAR-012`, `REQ-VAR-020` and canonical `REQ-BODY-DOOR-014` through `REQ-BCM-DOOR-002` and `REQ-DDM-LOCK-011`; (2) automatic light control from `REQ-VAR-004`, `REQ-VAR-013`, `REQ-VAR-021` and canonical `REQ-BODY-EXT-011` through `REQ-BCM-LIGHT-001` to `SWC-LIGHT-BEAM`; (3) anti-pinch window control from `REQ-VAR-002`, `REQ-VAR-005`, `REQ-VAR-010`, `REQ-VAR-014`, `REQ-VAR-018`, `REQ-VAR-022` and canonical `REQ-BODY-WIN-001` to `REQ-BODY-WIN-003` through `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006` and `REQ-DDM-WIN-019` to `SWC-DDM-WIN`.

**Value and ASIL discipline.** Regulatory values are cited as standards: UN R48 Annex 13 automatic dipped-beam ON <= 2 s below 1000 lx and OFF after > 5 s and <= 300 s above 7000 lx; FMVSS No. 118 S5.1 and UNECE R21 5.8.3.1.1 100 N pinch force limit in the 4 mm to 200 mm zone; ISO 14229-2 P2 = 50 ms / P2* = 5000 ms; ISO 16750-2 code C 9 V to 16 V. All other timing, FTTI, current, memory, pin, task-period and ASIL figures are *(illustrative)* or *(assumption)* pending the project HARA, TARA and bus-load measurements. Per the repository convention in the [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs; both are reported with their ASPICE 4.1 mapping so no process claim contradicts ASPICE. Chain IDs `CH-VAR-001` to `CH-VAR-004` and all `*-VAR-*` IDs are additive; canonical IDs are never renumbered. Non-goals: OEM-specific key-fob RF algorithms, HV traction control and telematics backend ownership.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-VAR-001 | DOM | All three variants shall satisfy UN R48 Annex 13 automatic dipped-beam thresholds (ON <= 2 s below 1000 lx; OFF after > 5 s and <= 300 s above 7000 lx; Standard) and UN R121 telltale requirements; `VAR-PSUV-001` shall additionally satisfy applicable ADB conditions when fitted *(assumption)*. | Common statutory lighting baseline with an SUV option delta. | QM regulatory / High | `REQ-VAR-001`, `REQ-VAR-009`, `REQ-VAR-017`, `REQ-BODY-EXT-011`, `StR-BODY-EXT-001` | Regulation review; light-chamber and tunnel test | `SCN-BODY-EXT-012` |
| DOM-VAR-002 | DOM | All variants shall enforce closing-force pinch protection before 100 N in the 4 mm to 200 mm zone under FMVSS No. 118 S5.1 and UNECE R21 5.8.3.1.1 (Standard); unsupervised global close shall meet FMVSS 118 S4 / UNECE R21 5.8.2 where fitted, and child lock shall never override auto-reverse (UNECE R21 5.8.4.2). | Occupant entrapment protection across 4-door, 3-row and cargo-van body layouts. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-VAR-002`, `REQ-VAR-010`, `REQ-VAR-018`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `StR-BODY-WIN-001` | Homologation rod test; HIL obstacle injection | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` |
| DOM-VAR-003 | DOM | Access and immobilizer functions shall follow UN R116 and TARA-driven cybersecurity controls under ISO/SAE 21434 and UN R155 (Standard); mechanical interior door release remains available and no remote command may bypass cab-door authentication. | Anti-theft, CSMS and post-crash egress obligations across RF, UWB and telematics interfaces. | QM security-relevant / High | `REQ-VAR-007`, `REQ-VAR-011`, `REQ-VAR-019`, `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`, `REQ-BODY-SYS-017` | TARA review; penetration test; key-range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-ACC-001` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-VAR-001 | SWE.1 / SWE.3 | Walk-away state machine shall confirm fresh authenticated credential consensus outside the cabin and all closure latches closed, start a 2 s timer *(illustrative)*, cancel on any ajar or in-cabin credential, and issue an E2E-protected lock command only on timer expiry. | Prevents lock-in and false lock-out while delivering automatic locking. | QM security-relevant / High | `REQ-VAR-003`, `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-DDM-LOCK-011`, `SCN-BCM-DOOR-002` | HIL timer and ajar/fob injection; SIL state-machine coverage | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| ALG-VAR-002 | SWE.1 / SWE.3 | Automatic light control shall qualify 3 of 5 rain/light sensor samples *(illustrative)* over a 300 ms debounce window *(illustrative; inside the 2 s UN R48 limit)*, apply 7000 lx off hysteresis for 5 s to 300 s (Standard), give manual switch priority, and fall back to manual-only with Dem report after 1 s sensor timeout *(illustrative)*. | Avoids lamp chatter while satisfying statutory ON/OFF bounds and graceful degradation. | QM / High | `REQ-VAR-004`, `REQ-BODY-EXT-011`, `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004` | HIL lux ramp; sensor-timeout injection; SIL debounce test | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| ALG-VAR-003 | SWE.1 / SWE.3 | Anti-pinch control shall sample motor current each 1 ms and Hall edges on interrupt, compute speed drop and current ripple in the 4 mm to 200 mm pinch zone, command reversal within 100 ms of qualification *(illustrative timing)*, and reopen to the closing-initiation position or the jurisdictional minimum (125 mm FMVSS 118 S5.2 / 50 mm UNECE R21 5.8.3.1.2; Standard). | Detects entrapment without a dedicated force sensor and releases the trapped object. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-VAR-005`, `REQ-BODY-WIN-002`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-021` | Compliance rod test; HIL Hall/current replay; unit test | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-VAR-001 | SYS.1 / SWE.3 | End-to-end response targets: walk-away lock 2 s *(illustrative)*, auto low beam 300 ms *(illustrative; <= 2 s UN R48)*, anti-pinch detection-to-reversal 100 ms *(illustrative)*; 10 ms body task WCET <= 300 us, RAM <= 8 KB and ROM <= 128 KB per body ECU *(all illustrative)*. | Allocates observable vehicle timing and embedded resource budgets to variants and runnables. | ASIL B baseline *(illustrative)* / High | `REQ-VAR-003`, `REQ-VAR-004`, `REQ-VAR-005`, `NFR-BODY-004`, `REQ-BODY-SYS-026` | HIL timing trace; WCET measurement; linker-map review | `SCN-BODY-DOOR-021`, `SCN-BODY-EXT-012`, `SCN-BODY-WIN-002` |
| NFR-VAR-002 | SYS.1 / SYS.2 | Sleep entry within 1 s after 5 s CAN NM NO_COMMUNICATION and quiescent current <= 100 uA for `VAR-CEV-001`, <= 150 uA for `VAR-PSUV-001`, <= 120 uA for `VAR-CVAN-001` per body ECU *(all illustrative)*. | Protects 12 V battery across parking, charging and fleet idle duty cycles. | QM / Medium | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005` | Vehicle sleep-current trace; HIL NM matrix | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` |
| NFR-VAR-003 | SWE.3 / SWE.4 | Safety-related runnables shall use static allocation, bounded loops, explicit initialisation and no floating point in the 1 ms anti-pinch path; calibration tables reside in `CONST` flash with CRC check at init *(MISRA C:2025 / CERT C practice)*. | Bounds WCET and prevents memory corruption or latent calibration errors. | ASIL B *(illustrative)* / High | `REQ-VAR-005`, `REQ-DDM-WIN-021`, `SWE4-WAL-001`, `SWE4-APW-001` | Static analysis; MISRA check; unit branch coverage | `SCN-DDM-WIN-004`, `SCN-BCM-DOOR-002` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-VAR-001 | SYS.2 / SWE.2 | `ECU-BODY-BCM` shall broadcast authenticated credential zone status and E2E-protected `WalkAwayLockReq` over CAN FD (`FR_DOOR_CMD` 0x220) with 20 ms cyclic repetition, 200 ms receiver timeout *(all illustrative)* and door-module confirmation on `FR_DOOR_STATUS`. | Ensures door modules execute only fresh, uncorrupted lock decisions with feedback. | QM security-relevant; E2E inherits ASIL B *(assumption)* / High | `REQ-VAR-003`, `REQ-BODY-SYS-021`, `REQ-BCM-DOOR-005`, `REQ-DDM-LOCK-011` | HIL E2E CRC/counter and replay injection | `SCN-BODY-SYS-021`, `SCN-BCM-DOOR-006` |
| IF-VAR-002 | SYS.2 / SWE.2 | Rain/light sensor shall publish illuminance over ISO 17987 LIN (`LIN_RLS_AMB` 0x20) at 100 ms cyclic rate with LIN checksum and 500 ms timeout *(all illustrative)*; BCM shall publish low-beam demand to `ECU-BODY-LIGHT` over LIN (`LIN_LIGHT_CMD` 0x10) with 200 ms timeout and lamp-fault feedback. | Deterministic sensor and actuator bus contract with explicit timeout fallbacks. | QM / High | `REQ-VAR-004`, `REQ-BODY-EXT-011`, `REQ-BODY-SYS-020`, `IF-BCM-LIGHT-001` | LIN conformance; timeout and checksum fault injection | `SCN-BODY-EXT-012`, `SCN-BCM-LIGHT-002` |
| IF-VAR-003 | SYS.2 / SWE.2 | Door modules shall publish window position, motion and anti-pinch event status over CAN FD (`FR_WIN_STATUS` 0x223) or LIN (`LIN_DOOR_STATUS` 0x31) with E2E P5 / LIN checksum and 300 ms command timeout *(all illustrative)*; UDS 0x19 / 0x14 / 0x22 / 0x31 over CAN FD shall follow ISO 14229-1 with P2 = 50 ms and P2* = 5000 ms (Standard). | Preserves local pinch supervision on lost communication and enables service access. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-VAR-005`, `REQ-BODY-WIN-008`, `REQ-BODY-WIN-009`, `REQ-DDM-WIN-016` | HIL bus-loss injection; UDS conformance suite | `SCN-BODY-WIN-004`, `SCN-DDM-WIN-011` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-VAR-001 | SYS.1 | Safety Goal: prevent powered-window or roof closing that injures an occupant and prevent unintended door unlock after a crash; safe state = motor outputs high-Z and lock state unchanged on invalid inputs (100 N pinch limit is Standard). | HARA-level vehicle safety intent shared by all variants. | ASIL B *(illustrative, pending HARA)* / FTTI <= 100 ms *(illustrative)* | `REQ-VAR-002`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-027` | HARA, FTA and FMEA review; vehicle fault injection | `SCN-BODY-WIN-002`, `SCN-BODY-DOOR-006` |
| SF-VAR-002 | SYS.2 | TSR: E2E-protected redundant plausibility on Hall speed and motor current, independent hardware-disable H-bridge gate, and ISO 26262-9 clause 5 decomposition with freedom from interference between QM access convenience and ASIL pinch supervision *(decomposition assumption)*. | Detects single-point sensor or communication faults before the safe state is breached. | ASIL B(D) + ASIL B(D) *(illustrative)* / FTTI <= 50 ms *(illustrative)* | `REQ-VAR-005`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | HIL fault injection; FTA; FFI audit | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-026` |
| SF-VAR-003 | SWE.1 | SSR: verify E2E CRC, sequence counter, signal timeout, sensor age, Hall/current plausibility and supply validity before actuation; substitute safe default and report Dem event on any failure. | Blocks corrupted or implausible inputs at the software boundary. | ASIL B *(illustrative)* / within SYS.2 FTTI | `REQ-VAR-002`, `REQ-BODY-SYS-020`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020` | SIL fault injection; E2E conformance test | `SCN-DDM-WIN-006`, `SCN-BODY-SYS-020` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-VAR-001 | HWE.1 | Door modules shall provide H-bridge motor stages with shunt current sense, two-channel Hall capture and an independent hardware-disable gate; lighting drivers shall provide PWM high-side outputs with open-load and short-circuit feedback *(pin/current values illustrative)*. | Enables current-based anti-pinch and software-independent safe state. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-VAR-005`, `REQ-VAR-013`, `REQ-BODY-WIN-002`, `REQ-BODY-EXT-013`, `HWE-BODY-001` | Bench current ramp; stall, open-load and inhibit test | `SCN-BODY-WIN-002`, `SCN-BCM-LIGHT-003` |
| HWE-VAR-002 | HWE.2 | `VAR-CEV-001` and `VAR-CVAN-001` shall terminate CAN FD ISO 11898-2 body backbone plus ISO 17987 LIN sub-buses; `VAR-PSUV-001` shall add redundant 100/1000BASE-T1 Ethernet to zone controllers and HPC *(topology assumption)*. | Gives each variant a deterministic bus realizeable from the network topology catalogue. | QM / High | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `REQ-BODY-SYS-023` | Bus conformance; bus-load and gateway latency test | `SCN-BODY-SYS-021`, `SCN-BODY-SYS-023` |
| HWE-VAR-003 | HWE.3 | All body ECUs shall survive ISO 16750-2 code C 9 V to 16 V operation, cold-crank dips, load dump and reverse polarity *(Standard for test profile concept; code choice assumption)*, with watchdog, clock monitor and zone eFuse cut-off for safe-state power removal. | Prevents supply faults from corrupting sensing or leaving actuators energised. | ASIL B *(illustrative)* / High | `REQ-VAR-023`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-009`, `HWE-BODY-004` | ISO 16750-2 lab test; supply-dip and watchdog injection | `SCN-BODY-SYS-006`, `SCN-BODY-WIN-005` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-VAR-001 | SYS.1 | Walk-away locking: lock all doors within 2 s *(illustrative)* after all authentic credentials leave the cabin and all cab/cargo closures are latched, with ajar/in-cabin veto, warning and alarm arming across `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. | Vehicle-observable security and anti-lock-in behaviour. | QM security-relevant / High | `REQ-VAR-003`, `REQ-VAR-012`, `REQ-VAR-020`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015` | HIL and vehicle walk-away matrix | `UC-VAR-CEV-001`, `UC-VAR-PSUV-001`, `UC-VAR-CVAN-001`; `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SYS1-VAR-002 | SYS.1 | Automatic low beam: switch ON within 300 ms *(illustrative; <= 2 s UN R48)* on debounced darkness and OFF according to UN R48 Annex 13 above 7000 lx, with manual priority and sensor-fault fallback in all variants. | Statutory visibility with consistent OEM feature behaviour. | QM / High | `REQ-VAR-004`, `REQ-VAR-013`, `REQ-VAR-021`, `REQ-BODY-EXT-011` | Light-chamber, tunnel and HIL lux-ramp test | `UC-VAR-CEV-002`, `UC-VAR-PSUV-002`, `UC-VAR-CVAN-002`; `SCN-BODY-EXT-012` |
| SYS1-VAR-003 | SYS.1 | Anti-pinch window and global close: stop and reverse before 100 N (Standard) on every powered closing panel with 100 ms detection-to-reversal command *(illustrative timing)*, auto-up inhibited when position normalisation is invalid. | Regulatory pinch protection plus position-reference integrity. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-VAR-002`, `REQ-VAR-005`, `REQ-VAR-010`, `REQ-VAR-014`, `REQ-VAR-022`, `REQ-BODY-WIN-002` | Compliance rod test; HIL obstacle and NVM corruption injection | `UC-VAR-CEV-003`, `UC-VAR-PSUV-003`, `UC-VAR-CVAN-003`; `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` |
| SYS2-VAR-001 | SYS.2 | Allocate walk-away policy and credential consensus to `SWC-BCM-DOOR` on `ECU-BODY-BCM`, local latch veto and actuator drive to `SWC-DDM-LOCK` on `ECU-BODY-DDM`, with E2E-protected CAN FD command/status and 200 ms status timeout *(illustrative)*. | Places policy where credential zones are known and actuation where latch state is known. | QM security-relevant / High | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-005`, `REQ-DDM-LOCK-011`, `ECU-BODY-BCM`, `ECU-BODY-DDM` | HIL allocation test; architecture inspection | `SCN-BCM-DOOR-002`, `SCN-DDM-LOCK-006`; `SCN-BODY-DOOR-021` |
| SYS2-VAR-002 | SYS.2 | Allocate lux debounce, hysteresis and manual priority to `SWC-BCM-LIGHT`, LIN mastership of the rain/light sensor to `ECU-BODY-BCM`, and lamp power stages plus open-load feedback to `ECU-BODY-LIGHT` (`SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG`). | Separates control decision from lamp power electronics and diagnostics. | QM; ASIL B *(illustrative)* for lamp-fault path / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`, `SWC-LIGHT-BEAM` | HIL integration test; bench lamp-fault injection | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| SYS2-VAR-003 | SYS.2 | Allocate 1 ms anti-pinch sampling, Hall/current plausibility and reversal to `SWC-DDM-WIN` on `ECU-BODY-DDM`, with BCM global-close coordination only over E2E-protected frames and no BCM bypass of local reversal. | Local closed-loop supervision cannot be defeated by network loss or stale commands. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-016`, `REQ-DDM-WIN-019`, `SWC-DDM-WIN` | HIL network-loss and obstacle injection; FFI audit | `SCN-DDM-WIN-011`, `SCN-DDM-WIN-012`; `SCN-BODY-WIN-002` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-VAR-001 | SWE.1 | Specify credential freshness, zone consensus, ajar/latch veto, 2 s lock timer *(illustrative)*, E2E verification and warning requests for `SWC-BCM-DOOR` and `SWC-DDM-LOCK`. | Software-level statement of walk-away locking without weakening anti-lock-in. | QM security-relevant / High | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-008`, `REQ-DDM-LOCK-011` | SIL requirements-based test | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003` |
| SWE1-VAR-002 | SWE.1 | Specify 3-of-5 darkness debounce, 7000 lx off hysteresis, manual override priority, 1 s sensor timeout fallback *(illustrative)* and lamp open-load Dem reporting for `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM`. | Deterministic automatic lighting behaviour and diagnosable fallback. | QM; ASIL B *(illustrative)* for lamp-fault path / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006` | SIL requirements-based test | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| SWE1-VAR-003 | SWE.1 | Specify anti-pinch enable conditions (`PosValid`, self-test passed, voltage 9 V to 16 V illustrative), 1 ms current sampling, Hall.speed plausibility, 100 ms reversal *(illustrative)* and degraded auto-up inhibit for `SWC-DDM-WIN`. | Ensures no closing path can bypass supervision when sensing is untrusted. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-DDM-WIN-004`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020` | SIL fault injection; compliance review | `SCN-DDM-WIN-003`, `SCN-DDM-WIN-006` |
| SWE2-VAR-001 | SWE.2 | Partition walk-away locking across `SWC-BCM-DOOR`, `SWC-DDM-LOCK` and `SWC-BCM-DIAG` over AUTOSAR RTE/VFB with Com/E2E/CanNm/Dem/Dcm/NvM/WdgM BSW; `VAR-PSUV-001` adds SOME/IP credential status from the UWB access service at the zone boundary *(assumption)*. | Supports Classic/Adaptive coexistence without moving safety-relevant actuation to HPC. | QM / High | `SWC-BCM-DOOR`, `SWC-DDM-LOCK`, `SWC-BCM-DIAG`, `REQ-BODY-SYS-030` | RTE integration test; Classic/Adaptive boundary test | `SCN-BCM-DOOR-006`, `SCN-BODY-SYS-016` |
| SWE2-VAR-002 | SWE.2 | Partition automatic lighting across `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM` / `SWC-LIGHT-DIAG` with RTE ports for illuminance, switch position, low-beam demand and lamp-fault flags; shared LIN frame with `SWC-BCM-WIPER` uses Com timeouts. | Keeps lighting decision and lamp diagnostics modular and testable. | QM / High | `SWC-BCM-LIGHT`, `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG`, `SWC-BCM-WIPER` | RTE integration test; LIN schedule test | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-003` |
| SWE2-VAR-003 | SWE.2 | Partition anti-pinch control into `WindowMotionSWC` (`MOD-001`), `AntiPinchSWC` (`MOD-003`, `MOD-004`), `PositionManagerSWC` (`MOD-005`), `MotorProtectionSWC` (`MOD-006`, `MOD-007`) and `SafetySupervisorSWC` (`MOD-014`) under `SWC-DDM-WIN` with 1 ms / 10 ms runnables. | Isolates ASIL supervision from comfort arbitration and diagnostic services. | ASIL B *(illustrative)* / Critical | `SWC-DDM-WIN`, `REQ-DDM-WIN-022`, `specs/003-anti-pinch-window/v-model/module-design.md` | Integration test; WCET and FFI audit | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-012` |
| SWE3-VAR-001 | SWE.3 | Define `WalkAwayStateMachine_Runnable()` and `DoorLockCmd_Runnable()` in a 10 ms task with ports for credential zone mask, closure ajar mask, `WalkAwayLockReq`, latch state and `LockResult`, bounded retry count 3 *(illustrative)* and explicit return codes. | Detailed design of the walk-away chain runnables and error handling. | QM security-relevant / High | `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `specs/001-walk-away-locking/v-model/module-design.md` | Unit test; state-machine coverage | `SCN-BCM-DOOR-002`, `SCN-DDM-LOCK-006` |
| SWE3-VAR-002 | SWE.3 | Define `LuxDebounce_Runnable()` and `LowBeamCtrl_Runnable()` in a 10 ms task with a static 5-sample ring buffer, `t_LuxHysteresis[]` in `CONST` flash, manual-switch override gate and Dem event codes for sensor timeout and open load. | Detailed design of filtering, hysteresis and fallback paths. | QM / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `specs/002-auto-light-control/v-model/module-design.md` | Unit test; SIL lux-ramp replay | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| SWE3-VAR-003 | SWE.3 | Define `MotionStateMachine_Step()` and `PinchDecision_Evaluate()` in the 1 ms control loop with static Hall/current ring buffers, calibrated `t_PinchCurrentByPos[]` in `CONST` flash, pinch-zone and blanking windows, and return codes `OK`, `PINCH`, `FAULT`, `DEGRADED`. | Detailed design of the anti-pinch control law and safe transitions. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-021`, `specs/003-anti-pinch-window/v-model/module-design.md` | Unit test; MC/DC coverage; HIL replay | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005` |
| SWE4-VAR-001 | SWE.4 | Implement walk-away eligibility with dual-inverted `0xAAU` / `0x55U` lock-permit bytes *(illustrative)*, bounded credential/latch loops, freshness and E2E checks before `Rte_Write_WalkAwayLockReq()`, and Dem/security event reporting on invalid data. | Defensive code pattern against bit flips, stale credentials and replay. | QM security-relevant / High | `REQ-BCM-DOOR-002`, `SWE4-WAL-001`, `REQ-BODY-SYS-017` | Static analysis; MC/DC unit test; bit-flip injection | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003` |
| SWE4-VAR-002 | SWE.4 | Implement auto low-beam actuation with static 5-sample buffer, bounded debounce counter, explicit initialisation, E2E and lux-plausibility gate before `Rte_Write_LowBeamReq()`, and `Dem_SetEventStatus()` on sensor timeout or lamp open load. | Prevents chatter and makes fallback observable to diagnostics. | QM / High | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004`, `SWE4-ALC-001` | Static analysis; MISRA check; unit test | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| SWE4-VAR-003 | SWE.4 | Implement anti-pinch reversal with fixed-point arithmetic, static allocation, CRC-checked NVM position, dual-inverted H-bridge enable bytes, E2E and sensor-age guard before reversal command, and Dem reporting on Hall/current fault. | Code-level safety guard against silent sensing faults and corrupted enables. | ASIL B *(illustrative, pending HARA)* / Critical | `REQ-DDM-WIN-006`, `REQ-DDM-WIN-008`, `SWE4-APW-001` | Static analysis; MISRA C:2025 check; branch coverage | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-VAR-001 | SYS.2 / SWE.1 | RF, UWB and phone-as-a-key credential samples shall be authenticated and freshness-checked before zone consensus; replayed, relayed or unauthenticated samples shall be rejected, logged as security events and never start a walk-away lock timer. | Prevents spoofed key exit or range extension from driving locking decisions. | QM security-relevant / High | `REQ-VAR-007`, `REQ-VAR-011`, `REQ-BODY-ACC-001`, `REQ-BODY-SYS-017`, `SWE4-WAL-002` | Security negative test; HIL replay injection | `SCN-BODY-ACC-001`, `SCN-BODY-DOOR-022` |
| SEC-VAR-002 | SYS.2 / SWE.1 | Diagnostic actuator override, routine control and NVM variant coding shall require authenticated session (UDS 0x27 or 0x29), standstill and valid voltage, with role-gated fleet read access on `VAR-CVAN-001` and signed update packages on `VAR-PSUV-001`. | Protects service and OTA paths under UN R155/R156 without blocking fleet maintenance. | QM security-relevant / High | `REQ-VAR-008`, `REQ-VAR-016`, `REQ-VAR-024`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` | UDS auth negative test; OTA signature test | `SCN-BODY-SYS-016`, `SCN-BODY-WIN-004` |
| SEC-VAR-003 | SWE.4 | Security-relevant C guards shall check message age, counter and authenticator status before consensus or actuation, use static buffers with bounded loops, and report rejected frames to the security event log without leaking credential state. | Defence in depth against tampering and memory exploitation at code level. | QM security-relevant / High | `REQ-VAR-019`, `REQ-BODY-SYS-016`, `SEC-BCM-DOOR-001` | Static analysis; fuzz and fault-injection test | `SCN-BODY-ACC-004`, `SCN-BCM-DOOR-004` |

## Level chains

Chain record index: `CH-VAR-001` (Functional / Algorithmic Chain), `CH-VAR-002` (Safety Chain), `CH-VAR-003` (Non-Functional / Interface Chain), `CH-VAR-004` (Hardware and Domain Chain). Each chain table carries the three concrete variant chains: A = walk-away locking (`REQ-BODY-DOOR-014`), B = automatic light control (`REQ-BODY-EXT-011`), C = anti-pinch window (`REQ-BODY-WIN-002`).

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-VAR-001 | A: lock all doors within 2 s (illustrative) after all credentials leave the cabin and all closures latch; veto on ajar or in-cabin credential. | `REQ-VAR-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021` | HIL and vehicle walk-away matrix |
| SYS.1 | SYS1-VAR-002 | B: switch low beam ON within 300 ms (illustrative; <= 2 s UN R48) on debounced darkness and OFF per UN R48 Annex 13. | `REQ-VAR-004`, `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` | Light-chamber and HIL lux ramp |
| SYS.1 | SYS1-VAR-003 | C: stop and reverse before 100 N (Standard) on every powered closing panel; inhibit auto-up when position invalid. | `REQ-VAR-005`, `REQ-BODY-WIN-002`, `SCN-BODY-WIN-002` | Compliance rod and HIL obstacle test |
| SYS.2 | SYS2-VAR-001 | A: allocate credential consensus and 2 s timer to `SWC-BCM-DOOR`, local latch veto and lock drive to `SWC-DDM-LOCK`, E2E CAN FD command/status with 200 ms timeout (illustrative). | `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `REQ-BCM-DOOR-008` | HIL allocation and timeout test |
| SYS.2 | SYS2-VAR-002 | B: allocate lux debounce and hysteresis to `SWC-BCM-LIGHT`, LIN-RLS sensor mastership to BCM, lamp drive and fault feedback to `ECU-BODY-LIGHT`. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-002`, `SWC-LIGHT-BEAM` | HIL integration test |
| SYS.2 | SYS2-VAR-003 | C: allocate 1 ms pinch supervision and reversal to `SWC-DDM-WIN`; BCM global close is a request only with no anti-pinch bypass. | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-019` | HIL network-loss and obstacle injection |
| SWE.1 | SWE1-VAR-001 | A: specify fresh credential zone mask, ajar veto, timer cancellation, E2E check, retry ceiling 3 (illustrative) and warning requests. | `REQ-BCM-DOOR-002`, `REQ-BCM-DOOR-003`, `REQ-BCM-DOOR-005` | SIL requirements-based test |
| SWE.1 | SWE1-VAR-002 | B: specify 3-of-5 darkness debounce, 7000 lx off hysteresis, manual override and sensor-timeout fallback to manual-only with Dem. | `REQ-BCM-LIGHT-001`, `REQ-BCM-LIGHT-004` | SIL lux-ramp and fault test |
| SWE.1 | SWE1-VAR-003 | C: specify `PosValid` and self-test arming, Hall/current pinch criteria, reversal distance and degraded-mode auto-up inhibit. | `REQ-DDM-WIN-004`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-018` | SIL fault injection |
| SWE.3 | SWE3-VAR-001 | A: `WalkAwayStateMachine_Runnable()` and `DoorLockCmd_Runnable()` in 10 ms task with explicit return codes and bounded retry loop. | `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `MOD-001` of `specs/001-walk-away-locking/v-model/module-design.md` | Unit test and state coverage |
| SWE.3 | SWE3-VAR-002 | B: `LuxDebounce_Runnable()` and `LowBeamCtrl_Runnable()` with static 5-sample buffer and `CONST` hysteresis table in 10 ms task. | `REQ-BCM-LIGHT-001`, `MOD-004` of `specs/002-auto-light-control/v-model/module-design.md` | Unit test and SIL replay |
| SWE.3 | SWE3-VAR-003 | C: `MotionStateMachine_Step()` and `PinchDecision_Evaluate()` in 1 ms loop with `t_PinchCurrentByPos[]` and blanking windows. | `REQ-DDM-WIN-006`, `MOD-001` and `MOD-003` of `specs/003-anti-pinch-window/v-model/module-design.md` | Unit test and MC/DC coverage |
| SWE.4 | SWE4-VAR-001 | A: dual-inverted lock-permit bytes `0xAAU` / `0x55U` (illustrative), freshness and E2E gate before `Rte_Write_WalkAwayLockReq()`, Dem on invalid. | `SWE4-WAL-001`, `REQ-BODY-SYS-017` | Static analysis and unit test |
| SWE.4 | SWE4-VAR-002 | B: static 5-sample buffer, bounded debounce counter, plausibility gate before `Rte_Write_LowBeamReq()`, Dem on sensor timeout. | `SWE4-ALC-001`, `REQ-BCM-LIGHT-004` | Static analysis and unit test |
| SWE.4 | SWE4-VAR-003 | C: fixed-point arithmetic, dual-inverted H-bridge enable, E2E and sensor-age guard before reversal command, Dem on Hall/current fault. | `SWE4-APW-001`, `REQ-DDM-WIN-008` | Static analysis and branch coverage |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SF-VAR-004 | A: never unlock all doors unintentionally on invalid walk-away or crash input; safe state keeps lock state unchanged and reports warning. | ASIL B *(assumption for unintended-unlock goal)* / FTTI <= 500 ms *(illustrative)* | `REQ-BODY-DOOR-009`, `REQ-BCM-DOOR-009`, `REQ-BODY-SYS-027` | HARA and fault-injection review |
| SYS.1 | SF-VAR-005 | B: preserve mandatory exterior lighting and telltale on lamp or sensor fault; safe fallback to manual switch control. | ASIL B *(illustrative for lamp-fault path)* / FTTI <= 1 s *(illustrative; within UN R48 2 s ON limit)* | `REQ-BODY-EXT-011`, `REQ-BCM-LIGHT-006` | HIL lamp-fault injection |
| SYS.1 | SF-VAR-006 | C: prevent injurious powered-window or roof closing; stop and reverse before 100 N (Standard), outputs high-Z when sensing untrusted. | ASIL B *(illustrative, pending HARA)* / FTTI <= 100 ms *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `SF-VAR-001` | HARA, FTA, compliance rod test |
| SYS.2 | SF-VAR-007 | A: E2E-protected redundant latch/credential plausibility and door confirmation with retry ceiling; no unlock fallback on failed lock. | ASIL B *(assumption)* / within SYS.1 FTTI | `REQ-BCM-DOOR-005`, `REQ-BODY-SYS-021` | HIL E2E injection |
| SYS.2 | SF-VAR-008 | B: LIN sensor timeout detection, lamp open-load qualification and independent safe-state path for lamp power stage. | ASIL B *(illustrative)* / within SYS.1 FTTI | `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`, `REQ-BODY-SYS-020` | Bench open-load and timeout test |
| SYS.2 | SF-VAR-009 | C: Hall speed versus current plausibility, independent hardware-disable H-bridge gate and ASIL decomposition with FFI from QM comfort tasks. | ASIL B(D) + ASIL B(D) *(illustrative)* / FTTI <= 50 ms *(illustrative)* | `REQ-DDM-WIN-008`, `REQ-BODY-SYS-025`, `REQ-BODY-SYS-026` | HIL fault injection; FFI audit |
| SWE.1 | SF-VAR-010 | A: SSR verifies E2E CRC/counter, credential freshness and latch validity before any lock command; invalid input keeps lock state. | ASIL B *(assumption)* / within SYS.2 FTTI | `REQ-BCM-DOOR-005`, `REQ-DDM-LOCK-011` | SIL fault injection |
| SWE.1 | SF-VAR-011 | B: SSR verifies sensor age, lux range and lamp feedback before low-beam demand; substitute manual switch state on invalid. | ASIL B *(illustrative)* / within SYS.2 FTTI | `REQ-BCM-LIGHT-004`, `REQ-BODY-SYS-020` | SIL plausibility test |
| SWE.1 | SF-VAR-012 | C: SSR verifies E2E, Hall/current plausibility, `PosValid` and supply range before closing drive; substitute safe default. | ASIL B *(illustrative)* / within SYS.2 FTTI | `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020`, `SF-VAR-003` | SIL fault injection |
| SWE.3 | SF-VAR-013 | A: `DoorLockCmd_Runnable()` checks dual-channel confirmation and suppresses drive on mismatch, reporting Dem event `EVENT_VAR_LOCK_INHIBIT` *(illustrative)*. | ASIL B *(assumption)* / within 10 ms task *(illustrative)* | `REQ-BCM-DOOR-009`, `SWE3-VAR-001` | SIL integration test |
| SWE.3 | SF-VAR-014 | B: `LowBeamCtrl_Runnable()` falls back to manual state on sensor timeout and de-energises only the faulted lamp channel. | ASIL B *(illustrative)* / within 10 ms task *(illustrative)* | `REQ-BCM-LIGHT-004`, `REQ-BCM-LIGHT-006`, `SWE3-VAR-002` | SIL and bench fault injection |
| SWE.3 | SF-VAR-015 | C: `SafetySupervisorSWC` (`MOD-014`) runs before H-bridge enable; mismatch forces high-Z, inhibit pin and Dem event `EVENT_VAR_APW_INHIBIT` *(illustrative)*. | ASIL B *(illustrative)* / within 1 ms loop | `REQ-DDM-WIN-018`, `SWE3-VAR-003` | SIL integration and WdgM test |
| SWE.4 | SF-VAR-016 | A: dual-inverted `0xAAU` / `0x55U` lock-permit storage and bounded loops checked before `Rte_Write_WalkAwayLockReq()`. | ASIL B *(assumption)* / before GPIO transition | `SWE4-VAR-001`, `SWE4-WAL-001` | Static analysis; bit-flip injection |
| SWE.4 | SF-VAR-017 | B: bounded open-load retry ceiling 3 *(illustrative)* with explicit initialisation and Dem failed/passed reporting. | ASIL B *(illustrative)* / before PWM enable | `SWE4-VAR-002`, `SWE4-ALC-002` | Static analysis; unit test |
| SWE.4 | SF-VAR-018 | C: dual-inverted H-bridge enable bytes, CRC-checked NVM position and fixed-point pinch threshold before reversal write. | ASIL B *(illustrative)* / before H-bridge transition | `SWE4-VAR-003`, `SWE4-APW-001` | Static analysis; stuck-at injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-VAR-004 | A: 2 s walk-away lock delay (illustrative); B: 300 ms auto low beam (illustrative; <= 2 s UN R48); C: 100 ms reversal command (illustrative; force limit is Standard). | `REQ-VAR-003`, `REQ-VAR-004`, `REQ-VAR-005`, `NFR-BODY-004` | HIL and vehicle timing trace |
| SYS.1 | NFR-VAR-005 | Variant sleep entry <= 1 s after 5 s NO_COMMUNICATION and quiescent <= 100 / 150 / 120 uA per ECU for CEV / PSUV / CVAN respectively (all illustrative). | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `NFR-VAR-002` | Vehicle sleep-current trace |
| SYS.1 | NFR-VAR-006 | Supply validity 9 V to 16 V (ISO 16750-2 code C, Standard for test profile; code choice assumption); below 9 V inhibit auto-up and global close (illustrative). | `REQ-VAR-022`, `REQ-VAR-023`, `REQ-BODY-WIN-010` | Programmable supply ramp; cold-crank test |
| SYS.2 | NFR-VAR-007 | CAN FD `FR_DOOR_CMD` 0x220 and `FR_WIN_CMD` 0x222 cyclic 20 ms / 50 ms, E2E P11 / P5, status timeout 200 ms / 300 ms (all illustrative). | `IF-VAR-001`, `IF-VAR-003`, `REQ-BODY-WIN-009` | CAN FD conformance and timeout injection |
| SYS.2 | NFR-VAR-008 | LIN `LIN_RLS_AMB` 0x20 at 100 ms and `LIN_LIGHT_CMD` 0x10 event + 20 ms with LIN checksum and 500 ms / 200 ms timeouts (all illustrative). | `IF-VAR-002`, `REQ-BCM-LIGHT-004` | LIN schedule and timeout test |
| SWE.1 | NFR-VAR-009 | E2E CRC/counter/data-ID check, sensor-age check and safe-default substitution on every function-relevant input before actuation (profile P11/P5 illustrative). | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `IF-BODY-002` | SIL E2E conformance test |
| SWE.1 | NFR-VAR-010 | UDS ISO 14229-1 services 0x10, 0x14, 0x19, 0x22, 0x27, 0x29, 0x31 with P2 = 50 ms and P2* = 5000 ms (Standard). | `REQ-VAR-008`, `REQ-VAR-024`, `REQ-BODY-SYS-012` | UDS conformance suite |
| SWE.3 | NFR-VAR-011 | 10 ms body task WCET <= 300 us and 1 ms anti-pinch task WCET <= 250 us; RAM <= 8 KB and ROM <= 128 KB per body ECU (all illustrative). | `NFR-VAR-001`, `NFR-VAR-003`, `SWE3-VAR-003` | WCET measurement; linker-map review |
| SWE.3 | NFR-VAR-012 | Static 5-sample lux buffer and 16-slot Hall/current ring buffers with `CONST` calibration tables; no dynamic allocation. | `SWE3-VAR-002`, `SWE3-VAR-003`, `NFR-VAR-003` | Static analysis; memory budget review |
| SWE.4 | NFR-VAR-013 | `E2E_PxxCheck()` and timeout guards before `Rte_Write_*` actuation; `Dem_SetEventStatus()` on invalid CRC, counter, timeout or plausibility (names illustrative). | `SWE4-VAR-001`, `SWE4-VAR-002`, `SWE4-VAR-003` | Static analysis; fault injection |
| SWE.4 | NFR-VAR-014 | MISRA C:2025 / CERT C compliance with static allocation, bounded loops, explicit initialisation and dual-inverted safety bytes `0xAAU` / `0x55U` (constants illustrative). | `NFR-VAR-003`, `SWE4-APW-001` | MISRA check; unit branch coverage |
| SWE.4 | NFR-VAR-015 | CRC-checked NVM position and variant coding with redundant A/B copy and bounded write retries (illustrative) to survive reset during write. | `REQ-DDM-WIN-009`, `REQ-DDM-WIN-010` | NVM corruption and power-cut test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-VAR-004 | Variant family policy fixes statutory lighting, pinch, access and cybersecurity baselines while allowing per-variant feature and network content. | `REQ-VAR-001`, `REQ-VAR-009`, `REQ-VAR-017`, `ADR-006` | Domain architecture and regulation review |
| DOM | DOM-VAR-005 | Body domain allocates walk-away policy to BCM, local latch and motor protection to door modules, lamp power to lighting driver and zone power/gateway to zone controller. | `REQ-BODY-SYS-023`, `REQ-BODY-SYS-027`, `REQ-VAR-015` | Architecture inspection; HIL integration |
| SYS.1 | SYS1-VAR-004 | Vehicle-level power-mode and sleep/wake behaviour is coordinated across all body ECUs with wake-to-command restoration and no surprise actuation after reset. | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `REQ-BODY-SYS-001` | Vehicle sleep/wake and reset test |
| SYS.1 | SYS1-VAR-005 | Shared three-chain behaviour (walk-away locking, auto light control, anti-pinch window) is observable on every variant with only documented feature deltas. | `REQ-VAR-003`, `REQ-VAR-004`, `REQ-VAR-005`, `CH-VAR-001` | Cross-variant HIL matrix |
| SYS.2 | SYS2-VAR-004 | `VAR-CEV-001` uses zonal gateway plus CAN FD/LIN; `VAR-PSUV-001` adds redundant Ethernet, HPC and two zone controllers; `VAR-CVAN-001` uses heavy CAN FD/LIN and telematics gateway (all illustrative). | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `HWE-VAR-002` | Topology review; bus-load test |
| SYS.2 | SYS2-VAR-005 | Safe-state paths de-energise H-bridges through independent hardware inhibit and zone eFuse when software supervision or supply validity fails. | `REQ-BODY-SYS-027`, `SF-VAR-009`, `HWE-VAR-001` | Bench inhibit and supply-dip test |
| HWE.1 | HWE-VAR-004 | H-bridge motor stages with shunt current sense, two-channel Hall capture, LED high-side PWM drivers and hardware-disable gate (pin/current illustrative). | `REQ-VAR-005`, `REQ-VAR-013`, `HWE-BODY-001` | Bench stall, current-ramp and inhibit test |
| HWE.1 | HWE-VAR-005 | Rain/light sensor analogue front end, key-fob or UWB receiver front end and latch switch conditioning with ESD and EMC hardening (illustrative). | `REQ-VAR-004`, `REQ-VAR-012`, `REQ-BODY-EXT-011` | Sensor bench and EMC chamber test |
| HWE.2 | HWE-VAR-006 | ISO 11898-2 CAN FD body backbone and ISO 17987 LIN sub-buses for RLS, switches and lighting driver; redundant IEEE 802.3 Ethernet for `VAR-PSUV-001` (topology assumption). | `REQ-VAR-006`, `REQ-VAR-015`, `REQ-VAR-023`, `HWE-VAR-002` | Bus conformance and latency test |
| HWE.3 | HWE-VAR-007 | 9 V to 16 V operation (ISO 16750-2 code C, Standard for test profile concept; code choice assumption), load dump, reverse polarity, watchdog and zone eFuse cut-off. | `REQ-VAR-023`, `HWE-VAR-003`, `HWE-BODY-004` | ISO 16750-2 and watchdog injection test |
| HWE.3 | HWE-VAR-008 | Independent hardware current-limit and thermal shutdown on each window H-bridge with high-Z fail-safe output on supply loss (thresholds vendor-specific and illustrative). | `REQ-BODY-WIN-006`, `REQ-DDM-WIN-017`, `SF-VAR-009` | Thermal chamber and open/short injection |
| HWE.3 | HWE-VAR-009 | Quiescent-current budget per ECU and selective LIN wake for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` (all illustrative). | `NFR-VAR-002`, `REQ-BODY-SYS-005` | Vehicle quiescent-current measurement |

## Vehicle-to-Stack Context Diagram

Traces `DOM-VAR-001`, `DOM-VAR-002`, `SYS1-VAR-001`, `SYS1-VAR-002`, `SYS1-VAR-003`, `SYS2-VAR-001`, `SWE1-VAR-001`, `SWE3-VAR-001` and `SWE4-VAR-001` from three vehicle variants down to code guards.

```mermaid
flowchart TD
    V1["VAR-CEV-001 Compact EV"] --> DOM["DOM OEM intent and regulations"]
    V2["VAR-PSUV-001 Premium SUV"] --> DOM
    V3["VAR-CVAN-001 Commercial Van"] --> DOM
    DOM --> SYS1["SYS.1 Walk-away lock auto light anti-pinch"]
    SYS1 --> SYS2["SYS.2 BCM door module lighting driver zone"]
    SYS2 --> HWE["HWE H-bridge LIN CAN FD PMIC watchdog"]
    SYS2 --> SWE1["SWE.1 E2E debounce hysteresis plausibility"]
    SWE1 --> SWE2["SWE.2 AUTOSAR RTE VFB and BSW"]
    SWE2 --> SWE3["SWE.3 Runnables state machines module contracts"]
    SWE3 --> SWE4["SWE.4 MISRA C 2025 dual-inverted guards"]
    HWE --> ACT["Lamps locks window motors"]
    SWE4 --> ACT
```

## System Architecture Diagram

Traces `SYS2-VAR-001` to `SYS2-VAR-005`, `HWE-VAR-001` to `HWE-VAR-009`, `SF-VAR-009` and `IF-VAR-001` to `IF-VAR-003`, showing variant networks, ECU allocation, power and the safe-state path.

```mermaid
flowchart LR
    subgraph VARIANT["Variant bus and compute backbone"]
        VCU["ECU-PTW-VCU power mode and speed"]
        HPC["HPC Adaptive services PSUV only"]
        ZCU["ECU-ZONE-ZCU gateway and eFuse"]
        CAN["CAN FD backbone ISO 11898 E2E"]
        LIN["LIN sub-buses ISO 17987"]
        ETH["Redundant Ethernet PSUV only"]
    end
    subgraph BODY["Body and access ECUs"]
        BCM["ECU-BODY-BCM BCM door light power diag"]
        DDM["ECU-BODY-DDM lock window mirror diag"]
        LIGHT["ECU-BODY-LIGHT PWM and load feedback"]
        SEN["RLS latches switches and fob receiver"]
    end
    VCU --> CAN
    ZCU --> CAN
    CAN --> BCM
    CAN --> DDM
    ETH --> HPC
    ETH --> ZCU
    BCM --> LIN
    LIN --> LIGHT
    LIN --> SEN
    DDM --> ACT["H-bridges lamps locks and window motors"]
    LIGHT --> ACT
    SAFE["Independent hardware inhibit and eFuse cut-off"] --> ACT
    BCM --> SAFE
    DDM --> SAFE
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-VAR-001` to `ALG-VAR-003`, `SWE1-VAR-001` to `SWE1-VAR-003`, `SWE3-VAR-001` to `SWE3-VAR-003` and `SF-VAR-012`, including credential and E2E gates, lux debounce, pinch qualification and the safe-state plus Dem branch.

```mermaid
flowchart TD
    REQ["Switch sensor or credential request"] --> PM{"Power mode RUN or ACC or WAKE"}
    PM -->|"no"| SLEEP["Defer request and return to SLEEP"]
    PM -->|"yes"| AUTH{"Credential and E2E freshness valid"}
    AUTH -->|"no"| SAFE["Safe state outputs high-Z and lock unchanged"]
    AUTH -->|"yes"| BRANCH{"Chain selector"}
    BRANCH -->|"walk-away locking"| WA["Ajar and in-cabin veto then 2 s timer illustrative"]
    BRANCH -->|"auto light control"| LUX["3 of 5 lux samples and 7000 lx off hysteresis"]
    BRANCH -->|"anti-pinch window"| PINCH["Hall speed and current ripple in 4 to 200 mm zone"]
    WA -->|"veto or timeout"| SAFE
    LUX -->|"sensor invalid over 1 s illustrative"| MAN["Manual switch fallback and Dem event"]
    PINCH -->|"pinch qualified"| REV["Stop up drive and command reversal under 100 N Standard"]
    PINCH -->|"position invalid or Hall fault"| SAFE
    WA -->|"timer expired and all closed"| CMD["Dual-inverted enable check then Rte_Write command"]
    LUX -->|"darkness debounced"| CMD
    REV --> CMD
    CMD -->|"enable corrupt"| SAFE
    CMD -->|"enable valid"| OUT["Drive lamp lock or window with supervision"]
    OUT -->|"stall overtemperature or E2E loss"| SAFE
    OUT -->|"cycle complete"| IDLE["Hold last valid state"]
    SAFE --> DEM["Dem_SetEventStatus and diagnostic snapshot"]
    MAN --> DEM
```

## Interaction Sequence Diagram

Traces `ALG-VAR-001`, `IF-VAR-001`, `IF-VAR-002`, `IF-VAR-003`, `SF-VAR-015`, `SEC-VAR-001` and `SEC-VAR-002` for walk-away locking, auto light and anti-pinch fault injection and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver and Fobs
    participant RLS as Rain Light Sensor
    participant BCM as ECU-BODY-BCM
    participant DDM as ECU-BODY-DDM
    participant SWC as RTE and Body SWCs
    participant DEM as Dem and Dcm
    participant TST as Diagnostic Tester
    DRV->>BCM: Fob exits cabin and all closures latch
    BCM->>SWC: Rte_Read credential zone and latch status with E2E check
    SWC-->>BCM: Eligibility true and 2 s timer started illustrative
    BCM->>DDM: CAN FD WalkAwayLockReq with E2E P11 illustrative
    DDM->>SWC: Rte_Read local latch and command freshness
    alt Walk-away fault injected
        DDM->>SWC: Latch ajar or E2E CRC mismatch
        SWC->>DEM: Report lock inhibit event FAILED illustrative
        SWC-->>BCM: LockResult veto and keep doors unlocked
    else Walk-away valid
        SWC-->>DDM: Dual-inverted enable and lock actuator drive
        DDM-->>BCM: LockResult OK and alarm armed
    end
    RLS->>BCM: LIN ambient light below 1000 lx threshold
    BCM->>SWC: LuxDebounce_Runnable three of five samples
    SWC-->>BCM: LowBeamReq ON within 300 ms illustrative
    alt Sensor timeout injected
        BCM->>DEM: Report sensor timeout FAILED
        BCM->>SWC: Fall back to manual switch state
    end
    DRV->>DDM: One-touch up switch pressed
    DDM->>SWC: 1 ms motor current and Hall edge sampling
    alt Pinch obstacle injected
        SWC->>DEM: Report anti-pinch event FAILED illustrative
        SWC-->>DDM: H-bridge reverse command under 100 N Standard
    end
    TST->>BCM: UDS 0x27 or 0x29 then 0x19 with authentication
    BCM->>DEM: Read DTC status and freeze frame
    DEM-->>TST: Return fault details
```

## SWC and Software Architecture Diagram

Traces `SWE2-VAR-001` to `SWE2-VAR-003`, `IF-VAR-001` to `IF-VAR-003` and `SF-VAR-015`, showing AUTOSAR Classic/Adaptive coexistence, RTE/VFB, SWCs and runnables across the three chains.

```mermaid
flowchart TD
    subgraph CP["AUTOSAR Classic BCM and Door Modules"]
        WAL["SWC-BCM-DOOR WalkAwayStateMachine_Runnable"]
        DLK["SWC-DDM-LOCK DoorLockCmd_Runnable"]
        LGT["SWC-BCM-LIGHT LuxDebounce_Runnable"]
        BMS["SWC-LIGHT-BEAM LowBeamCtrl_Runnable"]
        WIN["SWC-DDM-WIN MotionStateMachine_Step and PinchDecision_Evaluate"]
        SUP["SafetySupervisorSWC MOD-014 inhibit gate"]
        DIAG["SWC-BCM-DIAG and SWC-DDM-DIAG QM"]
    end
    WAL --> RTE["AUTOSAR RTE and VFB Rte_Read Rte_Write"]
    DLK --> RTE
    LGT --> RTE
    BMS --> RTE
    WIN --> RTE
    SUP --> RTE
    DIAG --> RTE
    RTE --> BSW["Classic BSW Com E2E CanIf LinIf CanNm Dem Dcm NvM EcuM WdgM"]
    BSW --> MCAL["MCAL Dio Adc Pwm Can Lin WdgIf"]
    MCAL --> HW["H-bridge LED drivers hardware inhibit and eFuse"]
    BSW <-->|"CAN FD and LIN gateway"| ZC["ECU-ZONE-ZCU gateway and power"]
    ZC <-->|"SOME/IP and DoIP boundary PSUV"| AP["AUTOSAR Adaptive services UCM OTA"]
```

## State Flow and State Machine

Traces `ALG-VAR-001` to `ALG-VAR-003`, `SWE3-VAR-001` to `SWE3-VAR-003`, `SF-VAR-006` and `NFR-VAR-002`; all numeric guards not fixed by a cited standard are *(illustrative)*.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> OFF: self test passed
    INIT --> SAFE_STATE: E2E or watchdog fault
    OFF --> SLEEP: no wake source and NO_COMMUNICATION 5 s illustrative
    SLEEP --> WAKE: fob handle or light change wake
    WAKE --> RUN: power mode RUN or READY confirmed
    RUN --> MONITOR: AUTO selected and credential outside zone
    MONITOR --> PENDING_LOCK: all fobs outside and all closures latched
    MONITOR --> INHIBITED: fob in cabin or door ajar
    PENDING_LOCK --> LOCKING: 2 s timer expired illustrative
    PENDING_LOCK --> INHIBITED: veto detected before expiry
    INHIBITED --> MONITOR: obstruction cleared and credentials outside
    LOCKING --> RUN: lock confirmed and alarm armed
    RUN --> AUTO_LIGHT: 3 of 5 dark samples and 300 ms illustrative
    AUTO_LIGHT --> MANUAL_FALLBACK: sensor invalid over 1 s illustrative
    AUTO_LIGHT --> RUN: illuminance above 7000 lx for 5 to 300 s Standard
    MANUAL_FALLBACK --> AUTO_LIGHT: sensor valid and debounce passed
    RUN --> MOVING_UP: one-touch or global close and PosValid true
    MOVING_UP --> REVERSING: pinch qualified under 100 N Standard
    MOVING_UP --> RUN: end stop or stop request
    REVERSING --> RUN: reopening distance reached
    RUN --> DEGRADED: Hall current or E2E fault
    MONITOR --> SAFE_STATE: E2E mismatch or enable corrupt
    MOVING_UP --> SAFE_STATE: supply below 9 V illustrative or enable corrupt
    DEGRADED --> RUN: fault healed and self test passed
    SAFE_STATE --> RUN: fault cleared and self test passed
    RUN --> SERVICE_MODE: authenticated UDS session at standstill
    SERVICE_MODE --> RUN: routine completed and auth valid
    SERVICE_MODE --> SAFE_STATE: motion detected or auth failure
    RUN --> OFF: driver power off
```

## Module Design and Code-Level Design

**SWE.3 module contract** (traces `SWE3-VAR-001`, `SWE3-VAR-002`, `SWE3-VAR-003`, `NFR-VAR-011`, `NFR-VAR-012`, `SF-VAR-015`; all budgets, port names and Dem event names *(illustrative)*):

| Field | Contract |
|---|---|
| Runnables and task | `WalkAwayStateMachine_Runnable()` and `LuxDebounce_Runnable()` in a 10 ms OS task; `MotionStateMachine_Step()` and `PinchDecision_Evaluate()` in a 1 ms control loop; `SafetySupervisor_Runnable()` executes before any H-bridge or lock output |
| Input ports | `Rte_Read_CredZoneMask()`, `Rte_Read_ClosureAjarMask()`, `Rte_Read_WalkAwayLockReq()`, `Rte_Read_AmbientLuxIndex()`, `Rte_Read_ManualSwitchPos()`, `Rte_Read_MotorCurr_mA()`, `Rte_Read_HallPulseCnt()`, `Rte_Read_CanSignalE2E()` |
| Output ports | `Rte_Write_WalkAwayLockReq()`, `Rte_Write_LowBeamReq()`, `Rte_Write_HBridgeDir()`, `Rte_Write_ActuatorEnable()`, `Dem_SetEventStatus()`, `WdgM_CheckpointReached()` |
| Internal data | `e_VarWalkState`, `u16_LockTimer_ms`, `au16_LuxSamples[5]`, `u8_LuxIdx`, `u8_DebounceCnt`, `u16_HallPulseCnt`, `u16_MotorCurr_mA`, `u16_CanTimeoutCnt`, `u8_ActEnable`, `u8_ActEnableInv`, `u16_PinchCurr_mA` |
| Lookup tables | `t_LuxHysteresis[]` and `t_PinchCurrentByPos[]` in `CONST` flash with CRC checked at init; no writable calibration in RAM |
| Error handling and return codes | `E2E_P11_STATUS_OK` / `E2E_P11_STATUS_INVALID` (profile illustrative); `VAR_RET_OK`, `VAR_RET_E2E_FAIL`, `VAR_RET_TIMEOUT`, `VAR_RET_PLAUS_FAIL`, `VAR_RET_ENABLE_CORRUPT`, `VAR_RET_PINCH`; any non-OK result forces safe state, high-Z outputs and Dem event |
| Budgets | 10 ms task WCET <= 300 us, 1 ms task WCET <= 250 us, RAM <= 8 KB, ROM <= 128 KB per body ECU, static allocation only, ASIL B baseline for pinch/lamp-fault paths *(illustrative, pending HARA)* |

**SWE.4 code-level pattern** (MISRA C:2025 / CERT C; illustrative thresholds, port names and Dem events; static allocation, bounded loops, dual-inverted safety storage and E2E/Dem guards):

```c
/* CH-VAR-001 to CH-VAR-004: SWE4-VAR-001, SWE4-VAR-002, SWE4-VAR-003
 * Static allocation only; no malloc/free; CONST flash calibration tables. */
#define VAR_LUX_SAMPLE_COUNT_U8     (5U)
#define VAR_DARK_DEBOUNCE_U8        (3U)
#define VAR_LUX_ON_THRESHOLD_U16    (1000U)
#define VAR_LUX_OFF_THRESHOLD_U16   (7000U)
#define VAR_CAN_TIMEOUT_TICKS_U16   (15U)
#define VAR_SENSOR_TIMEOUT_TICKS_U16 (10U)
#define VAR_ENABLE_OK_U8            (0xAAU)
#define VAR_ENABLE_INV_U8           (0x55U)
#define VAR_PINCH_CURR_MA_U16       (600U)
#define VAR_LOCK_TIMER_TICKS_U16    (200U)

typedef enum {
    VAR_RET_OK = 0,
    VAR_RET_E2E_FAIL = 1,
    VAR_RET_TIMEOUT = 2,
    VAR_RET_PLAUS_FAIL = 3,
    VAR_RET_ENABLE_CORRUPT = 4,
    VAR_RET_PINCH = 5
} VarRetType;

static uint16 au16_LuxSamples[VAR_LUX_SAMPLE_COUNT_U8] = {0U, 0U, 0U, 0U, 0U};
static uint8 u8_LuxIdx = 0U;
static uint16 u16_CanTimeoutCnt = 0U;
static uint16 u16_SensorTimeoutCnt = 0U;
static uint16 u16_LockTimerTicks = 0U;
static uint8 u8_ActEnable = 0U;
static uint8 u8_ActEnableInv = 0U;

static VarRetType Var_CheckActuationGate(uint16 u16_MotorCurr_mA,
                                         uint8 u8_E2EStatus,
                                         uint8 u8_SignalValid)
{
    VarRetType e_Ret = VAR_RET_OK;

    if ((u8_E2EStatus != 0U) || (u8_SignalValid == 0U))
    {
        e_Ret = VAR_RET_E2E_FAIL;
    }
    else if (u16_CanTimeoutCnt >= VAR_CAN_TIMEOUT_TICKS_U16)
    {
        e_Ret = VAR_RET_TIMEOUT;
    }
    else if ((u8_ActEnable != VAR_ENABLE_OK_U8) ||
             (u8_ActEnableInv != VAR_ENABLE_INV_U8))
    {
        e_Ret = VAR_RET_ENABLE_CORRUPT;
    }
    else if (u16_MotorCurr_mA >= VAR_PINCH_CURR_MA_U16)
    {
        e_Ret = VAR_RET_PINCH;
    }
    else
    {
        e_Ret = VAR_RET_OK;
    }
    return e_Ret;
}

static uint8 Var_CountDarkSamples(void)
{
    uint8 u8_Idx;
    uint8 u8_DarkCnt = 0U;

    for (u8_Idx = 0U; u8_Idx < VAR_LUX_SAMPLE_COUNT_U8; u8_Idx++)
    {
        if (au16_LuxSamples[u8_Idx] < VAR_LUX_ON_THRESHOLD_U16)
        {
            u8_DarkCnt++;
        }
        else
        {
            /* Keep counting bounded static samples */
        }
    }
    return u8_DarkCnt;
}

void Var_SafetySupervisorRunnable(uint16 u16_Lux,
                                  uint16 u16_MotorCurr_mA,
                                  uint8 u8_E2EStatus,
                                  uint8 u8_LatchAjarMask,
                                  uint8 u8_CredOutsideMask,
                                  uint8 u8_SignalValid)
{
    VarRetType e_Ret;

    au16_LuxSamples[u8_LuxIdx] = u16_Lux;
    u8_LuxIdx++;
    if (u8_LuxIdx >= VAR_LUX_SAMPLE_COUNT_U8)
    {
        u8_LuxIdx = 0U;
    }
    else
    {
        /* Static ring buffer index stays in range */
    }

    if (u8_E2EStatus == 0U)
    {
        u16_CanTimeoutCnt = 0U;
    }
    else if (u16_CanTimeoutCnt < VAR_CAN_TIMEOUT_TICKS_U16)
    {
        u16_CanTimeoutCnt++;
    }
    else
    {
        /* Keep saturated timeout count */
    }

    if ((u16_Lux >= VAR_LUX_ON_THRESHOLD_U16) &&
        (u16_Lux <= VAR_LUX_OFF_THRESHOLD_U16))
    {
        u16_SensorTimeoutCnt = 0U;
    }
    else if (u16_SensorTimeoutCnt < VAR_SENSOR_TIMEOUT_TICKS_U16)
    {
        u16_SensorTimeoutCnt++;
    }
    else
    {
        /* Keep saturated sensor timeout count */
    }

    e_Ret = Var_CheckActuationGate(u16_MotorCurr_mA, u8_E2EStatus,
                                   u8_SignalValid);

    if ((e_Ret == VAR_RET_OK) && (u8_LatchAjarMask == 0U) &&
        (u8_CredOutsideMask != 0U))
    {
        if (u16_LockTimerTicks < VAR_LOCK_TIMER_TICKS_U16)
        {
            u16_LockTimerTicks++;
        }
        else if ((Var_CountDarkSamples() >= VAR_DARK_DEBOUNCE_U8) ||
                 (e_Ret == VAR_RET_OK))
        {
            u8_ActEnable = VAR_ENABLE_OK_U8;
            u8_ActEnableInv = VAR_ENABLE_INV_U8;
            (void)Rte_Write_WalkAwayLockReq(1U);
            (void)Rte_Write_LowBeamReq(1U);
        }
        else
        {
            /* Wait for qualified darkness debounce */
        }
    }
    else
    {
        u16_LockTimerTicks = 0U;
        u8_ActEnable = 0U;
        u8_ActEnableInv = 0U;
        (void)Rte_Write_HBridgeDir(0U);
        (void)Rte_Write_ActuatorEnable(0U);
        (void)Dem_SetEventStatus(EVENT_VAR_ACT_INHIBIT,
                                 DEM_EVENT_STATUS_FAILED);
    }
    (void)WdgM_CheckpointReached(VAR_WDGM_CHECKPOINT_MAIN);
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 defines SYS.1-SYS.5 and SWE.1-SWE.6; this repository maps SWE.3 to module design and SWE.4 to code-level design as a documented convention | [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 | Verified / Standard |
| Automatic dipped-beam headlamps switch ON within 2 s below 1000 lx and OFF after more than 5 s and no more than 300 s above 7000 lx; the 300 ms target in `REQ-BODY-EXT-011` is illustrative and stricter | [UNECE R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) - accessed 2026-12-25 | Verified / Standard; 300 ms (illustrative) |
| Power window and sunroof anti-pinch must stop and reverse before 100 N closing force; FMVSS 118 and UN R21 differ in test rods and reopening distances (125 mm / 50 mm) | [eCFR 49 CFR 571.118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) - accessed 2026-12-25; [UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25 | Verified / Standard; 100 ms reversal (illustrative) |
| Walk-away locking is QM in the canonical `REQ-BODY-DOOR-014` record; ASIL B for unintended unlock is an engineering assumption pending the project HARA, and ISO 26262-9 clause 5 constrains decomposition | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) - accessed 2026-12-25; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25; [Access and Security](../02-domains/body/03-functions/access-and-security.md) - accessed 2026-12-26 | Verified / Standard; ASIL labels (assumption) |
| AUTOSAR E2E provides CRC, sequence counter and data ID; ISO 14229-1 UDS and ISO 14229-2 P2 = 50 ms / P2* = 5000 ms are standardised | [AUTOSAR PRS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25 | Verified / Standard; P11/P5 profile choice (illustrative) |
| 12 V body ECUs operate over 9 V to 16 V (ISO 16750-2 code C) with load dump, reverse polarity and cold-crank requirements | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) - accessed 2026-12-25 | Verified / Standard; code choice (assumption) |
| UN R116, UN R155 and UN R156 define theft, CSMS and SUMS obligations; ISO/SAE 21434 and ISO 24089 are the engineering standards | [UN R155](https://eur-lex.europa.eu/eli/reg/2021/387/oj) - accessed 2026-12-25; [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj) - accessed 2026-12-25; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25 | Verified / Standard; variant security allocation (assumption) |
| Static allocation, bounded loops, explicit initialisation and dual-inverted safety enable storage follow MISRA C:2025 / CERT C practice; `0xAAU` and `0x55U` are illustrative | [MISRA C:2025](https://www.misra.org.uk/) - accessed 2026-12-26; [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 | Verified / Standard for practice; constants (illustrative) |
| Three reference variants, their bus topologies, timing budgets, memory budgets and quiescent-current targets are illustrative, not measured OEM data | [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - accessed 2026-12-26; [Variant Requirements](variant-requirements.md) - accessed 2026-12-26 | Verified repository evidence; values (illustrative / assumption) |

## References

1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - accessed 2026-12-26 (Verified repository evidence).
2. [Variant Requirements](variant-requirements.md), [Body Domain Level Chain](../02-domains/body/level-chain.md), [Network Topology Layer](../03b-networks/README.md) - accessed 2026-12-26 (Verified repository evidence).
3. [Access and Security](../02-domains/body/03-functions/access-and-security.md), [Exterior Lighting](../02-domains/body/03-functions/exterior-lighting.md), [Window Control](../02-domains/body/03-functions/window-control.md), [Window Control Level Chain](../02-domains/body/09-level-chains/window-control.md) - accessed 2026-12-26 (Canonical handbook IDs).
4. [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md), [SWC-BCM-LIGHT](../../ecus/bcm/swcs/SWC-BCM-LIGHT.md), [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](../../ecus/door-module/swcs/SWC-DDM-WIN.md) - accessed 2026-12-26 (Canonical ECU/SWC IDs).
5. [Walk-Away Locking Level Chain](../../specs/001-walk-away-locking/level-chain.md), [Auto Light Control Level Chain](../../specs/002-auto-light-control/level-chain.md), [Anti-Pinch Window Level Chain](../../specs/003-anti-pinch-window/level-chain.md) and their `v-model/module-design.md` companions - accessed 2026-12-26 (Canonical V-Model module IDs).
6. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
7. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
8. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard).
9. [UNECE R48 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), [UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), [UN R155](https://eur-lex.europa.eu/eli/reg/2021/387/oj), [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj) - accessed 2026-12-25 (Standard).
10. [eCFR 49 CFR 571.118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) - accessed 2026-12-25 (Standard).
11. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 11898-2](https://www.iso.org/standard/67244.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-25 (Standard).
12. [AUTOSAR PRS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25 (Standard).
13. [MISRA C:2025](https://www.misra.org.uk/), [CERT C](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26 (Standard / practice).
