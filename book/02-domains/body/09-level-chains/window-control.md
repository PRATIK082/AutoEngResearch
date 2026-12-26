# Level Chain - Window and Sunroof Control (Body / ECU-BODY-DDM and ECU-BODY-BCM)

**Chain record IDs:** `CH-BODY-WIN-001` (Functional / Algorithmic Chain), `CH-BODY-WIN-002` (Safety Chain), `CH-BODY-WIN-003` (Non-Functional / Interface Chain), `CH-BODY-WIN-004` (Hardware and Domain Chain)  
**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-DDM` and `ECU-BODY-BCM`  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`, `REQ-DDM-WIN-001..023`, `SWC-DDM-WIN`, `IF-DDM-WIN-001..008`, `REQ-001..015`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229; ISO 11898; ISO 17987; ISO 24089), FMVSS 118, UNECE R21.

## 1. Feature scope and assumptions

This chain decomposes vehicle-level power window and sunroof/panoramic roof control from domain intent down to MISRA C:2025 module constructs, tracing the canonical function requirements `REQ-BODY-WIN-001..010`, scenarios `SCN-BODY-WIN-001..005`, and door-module SWC requirements `REQ-DDM-WIN-001..023` ([window-control function page](../03-functions/window-control.md), [SWC-DDM-WIN](../../../../ecus/door-module/swcs/SWC-DDM-WIN.md)). Operational modes span one-touch up/down, manual hold-to-run, ventilation/partial-open, child lock (window lockout), authenticated global close/open, normalization, thermal protection and degraded/safe states; non-goals are key authentication algorithms, mirror/latch control and walk-away locking policy, which remain in BCM and `SWC-DDM-LOCK`. The pinch force limit of 100 N in the 4 mm to 200 mm zone is normative (FMVSS 118 S5.1; UNECE R21 5.8.3.1.1); ASIL B for anti-pinch/global close/one-touch is an engineering allocation `(illustrative, pending HARA)` because public HARA examples yield ASIL A while a vendor whitepaper positions ASIL B for body control. All timing, FTTI, DTC, pin/current thresholds and memory budgets not sourced from the cited standards or datasheets are explicitly labelled `(illustrative)` or `(assumption)`, and regulations constrain force, not reaction time.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-WIN-001 | DOM | Every powered window, partition and roof-panel closing outside the permitted unsupervised conditions shall stop and reverse before exerting squeezing force of 100 N or more on a test rod in the 4 mm to 200 mm opening zone (Normative: FMVSS 118 S5.1; UNECE R21 5.8.3.1.1). | Regulatory occupant protection for fingers, hands and necks. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `REQ-CN-002` | Compliance bench pinch test with force-deflection rods; vehicle test | `SCN-BODY-WIN-002` |
| DOM-WIN-002 | DOM | Unsupervised global closing shall satisfy FMVSS 118 S4 or S5 and UNECE R21 5.8.2 conditions, including continuous remote activation, 6 m range or 11 m with opaque-surface blocking (Normative), and retained-accessory closing shall end when a front door opens (FMVSS 118 S4(e); UNECE R21 5.8.2.5). | Prevents closing on an unaware or exiting occupant. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-003`, `SCN-BODY-WIN-003` | Vehicle remote range, opaque-surface and door-open termination test | `SCN-BODY-WIN-003` |
| DOM-WIN-003 | DOM | Rear window, roof-panel and partition switches shall be disableable by a driver-controlled switch located forward of the front seat R points, and that lockout shall not override or disable the auto-reversing device (Normative: UNECE R21 5.8.4.2). | Child safety while retaining driver control and pinch reversal. | ASIL A `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-005`, `REQ-DDM-WIN-013`, `REQ-008` | HIL and vehicle child-lock plus anti-pinch override test | `SCN-BODY-WIN-003` |
| DOM-WIN-004 | DOM | Body domain policy allocates power-mode and retained-accessory timing to `ECU-BODY-BCM` and local pinch supervision to the door/roof module, with cross-ECU coordination over CAN FD and door bus distribution over LIN. | Domain-level interface and responsibility boundary across BCM and door modules. | QM / Medium | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | Architecture inspection; vehicle network integration test | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-WIN-001 | SWE.1 / SWE.3 | Debounce two-detent switch inputs for 10 ms to 20 ms `(illustrative)` and classify a release inside 300 ms `(illustrative)` as one-touch; a longer hold is manual hold-to-run, and an opposite press or stop command ends automatic motion within 50 ms `(illustrative)`. | Deterministic switch qualification prevents unintended automatic motion. | QM / High | `REQ-BODY-WIN-001`, `REQ-DDM-WIN-002`, `REQ-DDM-WIN-003`, `REQ-001`, `REQ-002`, `REQ-003` | Unit test of debounce and pulse classification; HIL timing test | `SCN-BODY-WIN-001` |
| ALG-WIN-002 | SWE.1 / SWE.3 | In the 1 ms control loop compute Hall pulse speed and motor-current ripple metric and declare a pinch hazard when speed drop plus ripple threshold is exceeded for the position, temperature and supply operating point, with thresholds adapted only within calibrated bounds (vendor: Microchip AVR480, ST AN2334). | Detects obstacles without a dedicated force sensor while bounding false reversals. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-021`, `REQ-004`, `REQ-005` | SIL replay of recorded Hall and current traces; bench obstacle test | `SCN-BODY-WIN-002` |
| ALG-WIN-003 | SWE.3 | On pinch detection, switch off the up drive and command down drive within 100 ms `(illustrative)` and reopen to the closing-initiation position, at least 125 mm more open than the reversal position (FMVSS 118 S5.2) or at least 50 mm more open (UNECE R21 5.8.3.1.2); five reversals within 60 s `(illustrative)` move the drive to `COOLDOWN`. | Releases the entrapped object and prevents repeated thermal stress. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-022`, `REQ-BODY-WIN-006` | Compliance rod test at 4 mm and 200 mm boundaries; HIL fault injection | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-005` |
| ALG-WIN-004 | SWE.1 / SWE.3 | Execute authenticated continuous global close (hold >= 2 s `(illustrative)`) as auto-up with identical anti-pinch supervision and no bypass path; abort on button release, any stop/switch request, door open or obstacle detection. | Unsupervised closing is the highest-risk mode and must retain protection on every panel. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-003`, `REQ-DDM-WIN-019`, `REQ-014`, `SCN-DDM-WIN-012` | HIL global-close obstacle injection; vehicle release-stop test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` |
| ALG-WIN-005 | SWE.3 | Move to a calibrated ventilation/partial-open target of 20 mm to 50 mm `(illustrative)` on dedicated switch, global-open or HMI request, keep anti-pinch and thermal protection active on subsequent closing, and suppress reversal only inside the last 4 mm (Normative: FMVSS 118 S4(f); UNECE R21 5.8.2.6). | Comfort position must not create an unprotected closing zone. | QM / Medium | `REQ-BODY-WIN-004`, `REQ-DDM-WIN-023`, `SCN-DDM-WIN-013` | HIL position accuracy and closing-from-ventilation test | `SCN-BODY-WIN-001` |
| ALG-WIN-006 | SWE.3 | Accumulate motor thermal load with an I2t model from measured current and run time; derate duty above the warning threshold, inhibit auto-up above the inhibit threshold, and allow motion only after cool-down (for example 30 s `(illustrative)`), or when the H-bridge thermal flag clears (vendor: ST AN4892 junction shutdown at 150 degC with 7 degC to 15 degC hysteresis). | Prevents winding and H-bridge overheating during stall, ice binding or repeated reversal. | QM / High | `REQ-BODY-WIN-006`, `REQ-DDM-WIN-011`, `REQ-DDM-WIN-012`, `REQ-007`, `REQ-009` | Thermal-chamber test; HIL stall and repeated-reversal stress | `SCN-BODY-WIN-005` |
| ALG-WIN-007 | SWE.3 | Arm auto-up only when `PosValid = true`, the init/wake anti-pinch self-test passed, Hall/current sensing is fault-free, child lock does not block the source and supply is in range (9 V to 16 V `(illustrative)`); arbitrate local stop > local switch > global close > other LIN commands and ignore conflicting simultaneous up/down requests (vendor: ST AN2334 for 12 V motor). | Prevents blind closing and deterministic command conflict handling. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-004`, `REQ-DDM-WIN-020`, `REQ-DDM-WIN-022`, `REQ-002`, `REQ-015` | Unit test of arming matrix and arbitration table; HIL conflicting-command injection | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-WIN-001 | SYS.2 / SWE.3 | FTTI from first obstacle contact to reversal command shall be bounded by 100 ms `(illustrative)` with release travel started within 300 ms `(illustrative)`; the regulatory criterion is force below 100 N and these times are engineering allocations to be confirmed by bench pinch tests. | Converts the force limit into an implementable timing budget. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-021`, `REQ-NF-001` | Timing analysis plus force-measured bench pinch test over supply and temperature | `SCN-BODY-WIN-002` |
| NFR-WIN-002 | SWE.3 / SWE.4 | On an 80 MHz class MCU `(illustrative)`, WCET budgets are 250 us for `MotorCtrl_1ms`, 200 us for `State_10ms`, 300 us for `Com_20ms`, 100 us for `Thermal_100ms` and 5 us for `HallCapture_ISR` `(illustrative)`; fixed-point arithmetic only in the 1 ms loop. | Bounded latency protects the anti-pinch detection path. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-008`, `REQ-NF-001` | WCET measurement and worst-case scheduling analysis | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |
| NFR-WIN-003 | SWE.3 / SWE.4 | Static allocation only, no dynamic memory, state and tables below 512 bytes and a 16 to 32 entry Hall capture buffer `(illustrative)`; no floating point in safety runnables. | Determinism, memory safety and ISO 26262 freedom from interference. | ASIL B `(illustrative, pending HARA)` / Medium | `REQ-DDM-WIN-009`, `REQ-NF-002`, `REQ-CN-003` | Static analysis (MISRA C:2025), RAM/ROM budget check | `SCN-BODY-WIN-004` |
| NFR-WIN-004 | SYS.2 | Supply operating window 9 V to 16 V `(illustrative)`, valid supply debounce 200 ms `(illustrative)`, power-mode sleep after 5 s LIN idle `(illustrative)`, and retained-accessory closing about 3 min after ACC/OFF while front doors remain closed (Vendor: Hyundai NE1N owner manual). | Low-voltage sensing margin and quiescent-current control. | ASIL A `(illustrative, pending HARA)` / Medium | `REQ-BODY-WIN-010`, `REQ-DDM-WIN-014`, `REQ-DDM-WIN-015`, `REQ-012`, `REQ-013` | Programmable supply ramp, cold-crank and sleep-current measurement | `SCN-BODY-WIN-005` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-WIN-001 | SYS.2 / SWE.2 | `ECU-BODY-DDM` operates as LIN 2.2A / ISO 17987 responder with commander frame `0x22` `DDM_WinCmd` (20 ms cycle `(illustrative)`) and responder frame `0x23` `DDM_WinStatus` (20 ms cycle `(illustrative)`), protected by AUTOSAR E2E Profile 1 (CRC-8 plus 4-bit alive counter `(illustrative)`), with a 300 ms command timeout `(illustrative)`. | Body LIN command and status path with freshness and corruption detection. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-016`, `IF-DDM-WIN-001`, `IF-DDM-WIN-006`, `REQ-IF-001` | HIL E2E CRC/counter/timeout fault injection; LIN schedule analysis | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-004` |
| IF-WIN-002 | SYS.2 / HWE | Hall A/B quadrature edge capture at 1 us resolution `(illustrative)` with 100 ms no-edge timeout `(illustrative)`, motor current ADC sample every 1 ms with 5 ms stale timeout `(illustrative)` and 10 ms to 20 kHz ripple sampling `(illustrative)`, plus H-bridge `IN1`/`IN2`/`EN` PWM at 20 kHz (Vendor: ST AN2334) and DIAG/CS fault feedback. | Local sensor and actuator path for the anti-pinch loop. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-008`, `REQ-DDM-WIN-017`, `IF-DDM-WIN-003`, `IF-DDM-WIN-004`, `IF-DDM-WIN-005`, `REQ-IF-002`, `REQ-IF-003` | HIL sensor signal injection; oscilloscope timing verification | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |
| IF-WIN-003 | SYS.2 / SWE.1 | `ECU-BODY-BCM` exchanges power mode, retained-accessory timer, front-door ajar, vehicle speed and crash status with gateway/other ECUs over CAN FD (ISO 11898-1:2015), coordinates global close/open, and distributes lockout and roof-panel requests to door/roof modules over LIN or hardwired inputs. | Cross-ECU vehicle-state gating for unsupervised closing. | QM / High | `REQ-BODY-WIN-003`, `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020`, `REQ-IF-005` | CAN FD gateway integration test; vehicle network test | `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004` |
| IF-WIN-004 | SYS.2 / SWE.1 | Support UDS (ISO 14229-1) services 0x10, 0x14, 0x19, 0x22, 0x27, 0x2F, 0x31 and 0x3E for DTCs, freeze frames, DID readout, forced drive and normalization; illustrative body DTCs `B0A10`, `B0B01`, `B0B02`, `B0C10`, `B0D01`, `B0E01`, `B0E02`, `B0F01` `(illustrative, not SAE-defined)` shall be replaced by OEM DTCs aligned with SAE J2012 / ISO 15031-6. | Serviceability and verification of safety mechanisms. | QM / Medium | `REQ-BODY-WIN-008`, `REQ-DDM-WIN-017`, `IF-DDM-DIAG-002`, `REQ-NF-004`, `REQ-IF-004` | Diagnostic conformance test; HIL DTC set/clear and routine test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004`, `SCN-BODY-WIN-005` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-WIN-001 | SYS.1 | Safety Goal: avoid injury caused by unintended or unprotected closing of a power window, sunroof or panoramic roof panel on an occupant, with ASIL B `(illustrative, pending HARA; public HARA example yields ASIL A)`, without crediting anti-pinch reversal to lower the HARA controllability rating. | ISO 26262-3 HARA -> Safety Goal; SOTIF sensing limitations for objects under 4 mm and soft objects. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `REQ-NF-002`, `HAZ-001`, `SYS-001` | HARA workshop, FMEA/FTA, safety case review | `SCN-BODY-WIN-002` |
| SF-WIN-002 | SYS.2 | TSR: detect and reverse closing before 100 N squeezing force in the 4 mm to 200 mm zone (Normative), with safe state "motor de-energized or braked, no closing motion, anti-pinch valid for any permitted motion", FTTI <= 100 ms `(illustrative)`, and independent local reversal not delegated to LIN. | System-level allocation of the safety goal to local sensing and H-bridge shutoff. | ASIL B `(illustrative, pending HARA)` / FTTI <= 100 ms `(illustrative)` | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-018`, `SYS-001` | Fault injection, HIL pinch bench, FFI timing/memory analysis | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |
| SF-WIN-003 | SWE.1 | SSR: `antiPinchAvailability` shall be set only after init/wake self-test of ADC offset, zero-drive current plausibility and Hall idle levels; every closing command shall pass E2E, freshness, Hall/current plausibility and child-lock/voltage gating, with no software path that bypasses anti-pinch. | Latent sensing faults must be detected before a real pinch event. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-004`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020`, `REQ-DDM-WIN-022`, `REQ-002` | SIL fault-injection of stuck ADC and Hall idle levels; unit test | `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004` |
| SF-WIN-004 | SWE.3 | Module safety mechanism: dual-inverted safety enable (`0xA5` / `0x5A` `(illustrative)`), static const position-indexed threshold table, bounded start-up and end-stop blanking in the regulated zone, reversal counter, and MPU/timing isolation of the ASIL B 1 ms partition from QM comfort tasks. | Detects corrupted safety state, bounds calibration and provides freedom from interference. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-021`, `REQ-BODY-SYS-026` | Unit test of complement check and table bounds; MPU configuration inspection | `SCN-BODY-WIN-002` |
| SF-WIN-005 | SWE.4 | Code-level guard: verify dual-inverted enable complement, E2E validity, command age and current freshness before writing PWM registers; default both half-bridges off on any error path and report `Dem_SetEventStatus` for safety faults. | Defensive coding prevents unintended drive from stale or corrupted state. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-017`, `REQ-DDM-WIN-021`, `REQ-CN-003` | MISRA C:2025 static analysis; unit test of every return-code branch | `SCN-BODY-WIN-004` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-WIN-001 | HWE.1 | Brushed DC window-lift motor draws under 2.5 A running and under 20 A stall (Vendor: ST AN2334); H-bridge provides bidirectional drive with 20 kHz PWM (Vendor: ST AN2334), 100 us break-before-make dead time `(illustrative)`, and hardware-forced safe default with both half-bridges off. | Actuator and driver hardware define the achievable torque and safe-off behaviour. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-005`, `REQ-BODY-WIN-006`, `IF-DDM-WIN-005`, `REQ-IF-003` | Bench motor stall and PWM dead-time measurement; HIL drive test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-005` |
| HWE-WIN-002 | HWE.1 | Hall sensor A/B with multipole magnetic ring supplies position from pulse count, speed from pulse frequency and direction from phase (Vendor: TI E2E Hall/current-ripple blog); hardware input capture with glitch filtering and no-edge timeout of 100 ms `(illustrative)`. | Position and speed feedback are the primary pinch detection inputs. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-008`, `REQ-DDM-WIN-009`, `IF-DDM-WIN-003`, `REQ-IF-002` | Hall phase/glitch injection on bench; endurance vibration test | `SCN-BODY-WIN-004` |
| HWE-WIN-003 | HWE.2 | Current-sense shunt or integrated amplifier plus H-bridge DIAG/CS reports open load, short to ground/battery, overcurrent and thermal shutdown at 150 degC minimum junction with about 7 degC or 15 degC hysteresis (Vendor: ST AN4892); ADC sampling at 10 kHz to 20 kHz `(illustrative)` with hardware trigger. | Current path enables torque/pinch estimation, stall detection and electrical fault diagnosis. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-007`, `REQ-DDM-WIN-017`, `IF-DDM-WIN-004`, `REQ-IF-003` | Open/short and overcurrent bench injection; thermal chamber test | `SCN-BODY-WIN-004`, `SCN-BODY-WIN-005` |
| HWE-WIN-004 | HWE.3 | 12 V nominal supply with validated 9 V to 16 V operating window `(illustrative)`, load-dump and reverse-battery protection, SBC watchdog/voltage supervision, and EMC qualification for a door-mounted ECU (ISO 16750-2 Code C range cited in `specs/003` as `(illustrative)`). | Supply faults must not defeat sensing or cause unintended motion. | ASIL A `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-010`, `REQ-DDM-WIN-015`, `REQ-DDM-WIN-014`, `REQ-CN-001`, `REQ-NF-003` | Supply sweep, load-dump, EMC and reset-source test | `SCN-BODY-WIN-005` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-WIN-001 | SYS.1 | The vehicle shall provide one-touch up/down, manual hold-to-run, ventilation/partial-open, driver child lock and authenticated global close/open for windows and roof panels, with anti-pinch active on every powered closing (Normative: FMVSS 118 S5; UNECE R21 5.8). | Customer-visible body comfort and safety function. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-004`, `REQ-BODY-WIN-005`, `StR-BODY-WIN-001` | Vehicle functional test; HIL scenario replay | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003` |
| SYS1-WIN-002 | SYS.1 | The system shall prevent crushing injury by stopping and reversing before 100 N squeezing force in the 4 mm to 200 mm zone for windows, partitions, sliding roof leading edges and tilting roof trailing edges (Normative: FMVSS 118 S5.1; UNECE R21 5.8.3.1.1), with ASIL B `(illustrative, pending HARA)` safety goal and FTTI <= 100 ms `(illustrative)`. | Vehicle-level safety goal and regulatory homologation basis. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `SCN-BODY-WIN-002` | Compliance rod test, bench force measurement, HARA review | `SCN-BODY-WIN-002` |
| SYS2-WIN-001 | SYS.2 | Allocate anti-pinch detection and reversal locally to `ECU-BODY-DDM` / `SWC-DDM-WIN` (1 ms loop on local Hall/current signals and H-bridge outputs), allocate LIN commander, CAN FD coordination, remote authentication and global-close arbitration to `ECU-BODY-BCM`, and forbid any remote or LIN-only command from disabling local reversal. | Local safety loop survives bus loss; BCM owns vehicle-level coordination. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-016`, `REQ-DDM-WIN-019` | Architecture inspection; HIL LIN-cut during closing | `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004` |
| SYS2-WIN-002 | SYS.2 | On Hall fault, motor circuit fault, supply out of range or LIN timeout, stop the affected motor within 100 ms `(illustrative)`, inhibit one-touch auto-up and global close, retain only lawful manual motion with local anti-pinch, store a DTC, and require normalization when position validity is lost. | Degradation preserves the safe state and other windows remain available. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-DDM-WIN-010`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-016` | HIL fault injection matrix; diagnostic DTC verification | `SCN-BODY-WIN-004`, `SCN-BODY-WIN-005` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-WIN-001 | SWE.1 | `SWC-DDM-WIN` shall validate every `DDM_WinCmd` for E2E CRC, alive counter, freshness within 300 ms `(illustrative)` and direction consistency, perform the anti-pinch self-test after reset/wake, and record rejected frames for diagnostics. | Replayed or corrupted commands must not move a window unexpectedly. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-020`, `REQ-BODY-WIN-009`, `REQ-001` | Unit test; HIL E2E and reset/wake fault injection | `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004` |
| SWE2-WIN-001 | SWE.2 | Implement `SWC-DDM-WIN` in a Classic AUTOSAR ASIL B `(illustrative)` memory-protected partition alongside `SWC-DDM-LOCK` and `SWC-DDM-DIAG`, connected through RTE/VFB ports `P-WinCmd`, `P-LocalSwitch`, `P-Hall`, `P-MotorCurrent`, `P-Supply`, `P-ChildLock`, `P-DiagOverride`, `P-MotorDrive`, `P-WinStatus`, `P-FaultEvent`, `P-RoutineStatus`, with BSW Com/LinIf/E2E/Dem/Dcm/NvM/WdgM and ADC/PWM drivers. | Partitioning enforces FFI and defines deterministic RTE interfaces. | ASIL B `(illustrative, pending HARA)` / High | `SWC-DDM-WIN`, `IF-DDM-WIN-001`, `IF-DDM-WIN-006`, `REQ-DDM-WIN-022`, `REQ-BODY-SYS-026` | Software architecture inspection; integration test | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-004` |
| SWE3-WIN-001 | SWE.3 | Module design shall define `MotorCtrl_1ms`, `State_10ms`, `Com_20ms` and `Thermal_100ms` runnables plus `HallCapture_ISR`, fixed-point Hall speed and ripple metrics, CRC-protected NVM storage of learned stops, and return codes `WIN_OK`, `WIN_ERR_CMD_E2E`, `WIN_ERR_SENSOR`, `WIN_ERR_THERMAL`, `WIN_ERR_SUPPLY`, `WIN_ERR_PINCH`, `WIN_ERR_SAFETY_ENABLE`. | Detailed design bounds WCET and makes every error path explicit. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-009`, `REQ-DDM-WIN-012`, `MOD-001` | Unit test and detailed-design inspection | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-005` |
| SWE3-WIN-002 | SWE.3 | Position tracking shall count qualified Hall pulses from the learned lower stop, store learned upper/lower stops with a CRC-16 protected validity flag `(illustrative)`, and set `PosValid = false` on NVM CRC failure, battery disconnect or interrupted learning so auto-up remains inhibited until full normalization succeeds. | Lost position invalidates the anti-pinch zone and reversal distance. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-009`, `REQ-DDM-WIN-010`, `REQ-BODY-WIN-010`, `REQ-006` | Unit test of NVM corruption; HIL battery-disconnect test | `SCN-BODY-WIN-004`, `SCN-BODY-WIN-005` |
| SWE4-WIN-001 | SWE.4 | Code-level implementation shall use static allocation, no dynamic memory, bounded loops, explicit initialization, dual-inverted safety enable, static const threshold lookup, E2E and freshness checks before PWM output, and Dem event reporting; compliant with MISRA C:2025 and CERT C. | Prevents undefined behaviour and corrupted safety actuation. | ASIL B `(illustrative, pending HARA)` / High | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-017`, `REQ-DDM-WIN-021`, `REQ-CN-003` | MISRA C:2025 static analysis; unit test of code guards | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-WIN-001 | SYS.2 / SWE.1 | Remote global close/open shall be authenticated and freshness-protected (rolling code, counter or challenge-response) by key fob/RF receiver and BCM; replayed, spoofed or unauthenticated CAN FD/LIN closing requests shall be rejected and logged where a security event logger exists (ISO/SAE 21434, UNECE R155 CSMS interface). | Prevents unauthorized or relay-assisted closing on occupants. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-003`, `SCN-BODY-WIN-003`, `REQ-DDM-WIN-019` | Security negative test with replay/spoof injection; TARA review | `SCN-BODY-WIN-003` |
| SEC-WIN-002 | SWE.1 / SWE.2 | LIN has no native authentication or encryption; the BCM gateway shall filter CAN-to-LIN commands and `SWC-DDM-WIN` shall enforce E2E CRC/counter, frame-ID and state plausibility so a compromised LIN node cannot bypass anti-pinch or override child lock. | Trust boundary lies at BCM LIN master and door-local safety loop. | ASIL B `(illustrative, pending HARA)` / High | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-013`, `IF-DDM-WIN-001` | Penetration test on LIN frame spoofing; E2E fault injection | `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004` |
| SEC-WIN-003 | SYS.2 / SWE.1 | Diagnostic services 0x2F forced control, 0x31 normalization and 0x14 clear DTC require 0x27 SecurityAccess `(assumption, align with OEM policy)`, shall be inhibited while the vehicle is moving, and anti-pinch override or normalization attempts shall be audited. | A diagnostic tester must not silently disable occupant protection. | QM / High | `REQ-BODY-WIN-008`, `IF-DDM-DIAG-004`, `REQ-CN-003` | Diagnostic security negative test; audit-log inspection | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIN-001 | Functional and algorithmic chain record for window and sunroof control, DOM -> SWE.4 | `REQ-BODY-WIN-001..010`, `REQ-DDM-WIN-001..023` | Bidirectional trace inspection |
| SYS.1 | SYS1-WIN-001 | Vehicle provides one-touch up/down, manual hold-to-run, ventilation, child lock and authenticated global close with anti-pinch on every panel. | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-004`, `REQ-BODY-WIN-005`, `StR-BODY-WIN-001` | Vehicle functional test; HIL scenario replay |
| SYS.2 | SYS2-WIN-001 | BCM authenticates remote requests and coordinates global close over CAN FD and LIN; `ECU-BODY-DDM` owns local Hall/current anti-pinch and H-bridge reversal without LIN dependency. | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-019`, `REQ-DDM-WIN-016` | Architecture inspection; HIL LIN-cut during auto-up |
| SWE.1 | SWE1-WIN-001 | Validate `DDM_WinCmd` E2E/counter/freshness, run init/wake anti-pinch self-test and gate arming on `PosValid`, supply, child lock and fault state. | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-004`, `REQ-DDM-WIN-020` | Unit test; SIL self-test fault injection |
| SWE.2 | SWE2-WIN-001 | Classic AUTOSAR `SWC-DDM-WIN` in ASIL B `(illustrative)` partition with RTE/VFB ports, E2E, Com/LinIf, Dem/Dcm, NvM and WdgM; QM comfort and child-lock gates isolated. | `SWC-DDM-WIN`, `IF-DDM-WIN-001`, `IF-DDM-WIN-006`, `REQ-DDM-WIN-022` | Integration test; MPU partition inspection |
| SWE.3 | SWE3-WIN-001 | `MotorCtrl_1ms` computes Hall speed and current-ripple metric against zone-indexed threshold; pinch detection triggers reversal and release travel per FMVSS 118 S5.2 / UNECE R21 5.8.3.1.2; thermal I2t load derates or inhibits drive. | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-012`, `REQ-DDM-WIN-021` | Unit test; SIL trace replay; compliance rod test |
| SWE.4 | SWE4-WIN-001 | MISRA C:2025 static pattern verifies dual-inverted safety enable, E2E validity, freshness and current sample age before writing PWM registers; safe default outputs off on every error return. | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-017`, `REQ-DDM-WIN-021` | Static analysis; unit test of every return-code branch |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-WIN-002 | Safety chain record for anti-pinch and unsupervised closing, HARA -> code guard | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `REQ-DDM-WIN-006` | Safety case and fault-injection review |
| SYS.1 | SF-WIN-001 | Safety Goal: avoid injury from unintended or unprotected window/roof closing on an occupant; anti-pinch reversal is not credited to reduce HARA controllability. | ASIL B `(illustrative, pending HARA)` / FTTI <= 100 ms `(illustrative)` | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `HAZ-001`, `SYS-001` | HARA, FMEA/FTA, safety case review |
| SYS.2 | SF-WIN-002 | TSR: stop and reverse before 100 N in 4 mm to 200 mm zone (Normative); safe state motor de-energized or braked with auto-up/global close inhibited; local reversal never delegated to LIN. | ASIL B `(illustrative, pending HARA)` / FTTI <= 100 ms `(illustrative)` | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-DDM-WIN-018` | Fault injection; HIL pinch bench; FFI analysis |
| SWE.1 | SF-WIN-003 | SSR: init/wake self-test of ADC offset, zero-drive current and Hall idle levels; E2E, freshness, plausibility and voltage gating; no anti-pinch bypass path. | ASIL B `(illustrative, pending HARA)` / sensor stale <= 5 ms `(illustrative)` | `REQ-DDM-WIN-004`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020`, `REQ-DDM-WIN-022` | SIL stuck-ADC and Hall fault injection; unit test |
| SWE.3 | SF-WIN-004 | Dual-inverted safety enable (`0xA5`/`0x5A` `(illustrative)`), static const zone threshold table, bounded blanking, reversal counter and MPU/timing isolation of the 1 ms safety loop from QM tasks. | ASIL B `(illustrative, pending HARA)` / detection-to-reversal <= 100 ms `(illustrative)` | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-021`, `REQ-BODY-SYS-026` | Unit test of complement and table bounds; MPU inspection |
| SWE.4 | SF-WIN-005 | Guard complement, E2E counter, command age and current freshness before PWM write; outputs off and `Dem_SetEventStatus` on fault. | ASIL B `(illustrative, pending HARA)` / guard <= 1 ms `(illustrative)` | `REQ-DDM-WIN-001`, `REQ-DDM-WIN-017` | MISRA C:2025 static analysis; unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIN-003 | Non-functional and interface chain record for timing, LIN, E2E and resource budgets | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-016`, `REQ-NF-001` | Timing analysis and HIL verification |
| SYS.1 | NFR-WIN-001 | FTTI allocation <= 100 ms `(illustrative)` detection-to-reversal and <= 300 ms `(illustrative)` release travel start, validated against the normative 100 N force limit. | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-006`, `REQ-NF-001` | Force-measured bench pinch test over supply and temperature |
| SYS.2 | NFR-WIN-004 | 9 V to 16 V `(illustrative)` supply window, 200 ms `(illustrative)` valid-supply debounce, 5 s `(illustrative)` LIN-idle sleep, RAP about 3 min while front doors stay closed (Vendor: Hyundai). | `REQ-BODY-WIN-010`, `REQ-DDM-WIN-014`, `REQ-DDM-WIN-015` | Supply ramp, cold-crank and quiescent-current test |
| SWE.1 | IF-WIN-001 | LIN `0x22`/`0x23` command/status at 20 ms `(illustrative)` with AUTOSAR E2E Profile 1 and 300 ms `(illustrative)` command timeout. | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-001`, `REQ-DDM-WIN-016`, `IF-DDM-WIN-001` | HIL E2E CRC/counter/timeout injection |
| SWE.2 | IF-WIN-002 | RTE ports for Hall A/B capture (1 us `(illustrative)`), 1 ms motor-current ADC (5 ms stale timeout `(illustrative)`), 20 kHz PWM (Vendor: ST AN2334) and DIAG/CS feedback. | `IF-DDM-WIN-003`, `IF-DDM-WIN-004`, `IF-DDM-WIN-005`, `REQ-DDM-WIN-008` | HIL sensor injection; timing measurement |
| SWE.3 | NFR-WIN-002 | WCET budgets 250 us for 1 ms loop, 200 us for 10 ms task, 300 us for 20 ms Com, 100 us for 100 ms thermal, 5 us ISR `(illustrative)`; fixed-point only in safety loop. | `REQ-DDM-WIN-005`, `REQ-DDM-WIN-008`, `REQ-NF-001` | WCET measurement and scheduling analysis |
| SWE.4 | NFR-WIN-003 | Static allocation, no heap, state/tables below 512 bytes and Hall buffer 16 to 32 entries `(illustrative)`. | `REQ-DDM-WIN-009`, `REQ-NF-002`, `REQ-CN-003` | Static analysis; RAM/ROM budget report |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-WIN-004 | Hardware and domain chain record from regulatory pinch limit to H-bridge and sensing | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-010`, `IF-DDM-WIN-005` | Compliance bench and hardware inspection |
| DOM | DOM-WIN-001 | FMVSS 118 S5.1 / UNECE R21 5.8.3.1.1: stop and reverse before 100 N squeezing force in the 4 mm to 200 mm zone (Normative). | `REQ-BODY-WIN-002`, `REQ-DDM-WIN-007`, `REQ-CN-002` | Regulatory compliance bench test |
| SYS.1 | SYS1-WIN-002 | Vehicle safety goal prevents pinch injury with ASIL B `(illustrative, pending HARA)` and FTTI <= 100 ms `(illustrative)`. | `REQ-BODY-WIN-002`, `SCN-BODY-WIN-002` | HARA review; HIL pinch bench |
| SYS.2 | SYS2-WIN-001 | Local anti-pinch in `ECU-BODY-DDM` / `SWC-DDM-WIN`; BCM is LIN commander and CAN FD global-close coordinator. | `REQ-BODY-WIN-009`, `REQ-DDM-WIN-019`, `REQ-BODY-SYS-021` | Architecture inspection; LIN-cut HIL test |
| HWE.1 | HWE-WIN-001 | Brushed DC motor under 2.5 A running / under 20 A stall and 20 kHz PWM H-bridge (Vendor: ST AN2334); 100 us dead time `(illustrative)` and hardware-forced outputs off. | `REQ-DDM-WIN-005`, `IF-DDM-WIN-005`, `REQ-BODY-WIN-006` | Bench current/dead-time measurement |
| HWE.2 | HWE-WIN-002 | Hall A/B quadrature sensors with multipole ring for position/speed/direction (Vendor: TI E2E); input capture with 100 ms no-edge timeout `(illustrative)`. | `REQ-DDM-WIN-008`, `REQ-DDM-WIN-009`, `IF-DDM-WIN-003` | Hall fault injection; vibration endurance |
| HWE.3 | HWE-WIN-004 | 12 V supply over 9 V to 16 V `(illustrative)`, load-dump and reverse-battery protection, SBC watchdog and voltage monitor, EMC qualification. | `REQ-BODY-WIN-010`, `REQ-DDM-WIN-015`, `REQ-CN-001` | Supply sweep, load-dump and EMC test |

## Vehicle-to-Stack Context Diagram

Traces `DOM-WIN-001`, `SYS1-WIN-001`, `SYS2-WIN-001`, `HWE-WIN-001..004`, `SWE1-WIN-001`, `SWE2-WIN-001`, `SWE3-WIN-001`, `SWE4-WIN-001` from vehicle intent to code-level guards.

```mermaid
flowchart TD
    DRV["Driver and occupants plus key fob"] --> VEH["Vehicle body domain: comfort and pinch safety"]
    VEH --> DOM["DOM-WIN-001: FMVSS 118 and UN R21 100 N limit"]
    DOM --> SYS1["SYS.1: one-touch, child lock, global close"]
    SYS1 --> SYS2["SYS.2: BCM LIN commander and DDM local anti-pinch"]
    SYS2 --> HWE["HWE: H-bridge, DC motor, Hall A/B, current sense"]
    SYS2 --> SWE1["SWE.1: SSR, E2E, plausibility, diagnostics"]
    SWE1 --> SWE2["SWE.2: AUTOSAR SWC-DDM-WIN and RTE"]
    SWE2 --> SWE3["SWE.3: MotorCtrl_1ms and state machine"]
    SWE3 --> SWE4["SWE.4: MISRA C:2025 guards and dual-inverted enable"]
```

## System Architecture Diagram

Traces `SYS2-WIN-001`, `IF-WIN-001..003`, `HWE-WIN-001..004` and `SF-WIN-002` with the window motor, Hall/current sensor, door module and safe-state path.

```mermaid
flowchart LR
    BCM["ECU-BODY-BCM<br/>LIN commander and CAN FD node"] -->|"Body LIN 0x22 command"| DDM["ECU-BODY-DDM<br/>Door module and SWC-DDM-WIN"]
    DDM -->|"Body LIN 0x23 status"| BCM
    GW["Gateway and vehicle ECUs<br/>power mode, speed, door ajar, crash"] <-->|"CAN FD ISO 11898"| BCM
    SW["Two-detent switch panel<br/>and child lock"] -->|"Local or private LIN"| DDM
    RF["Key fob and RF receiver<br/>authenticated global close"] --> BCM
    DDM -->|"PWM IN1 IN2 EN"| HB["H-bridge driver<br/>current sense and DIAG CS"]
    HB --> MOT["Brushed DC window motor<br/>and regulator"]
    MOT --> HALL["Hall sensor A and B<br/>quadrature pulses"]
    HALL -->|"Edge capture"| DDM
    HB -->|"Current sense and fault flags"| DDM
    HB -->|"Safe state: half-bridges off"| SAFE["Motor de-energized or braked<br/>no closing motion"]
    SUP["12 V supply 9 to 16 V<br/>load dump protection"] --> HB
```

## Functional and Algorithmic Flow Diagram

Traces `ALG-WIN-001..007`, `DOM-WIN-001`, `NFR-WIN-001` with one-touch/global-close, anti-pinch, plausible arming and thermal-protection branches.

```mermaid
flowchart TD
    IN["Switch, LIN command or authenticated global close"] --> E2E{"E2E CRC, counter and freshness valid?"}
    E2E -->|"no"| REJ["Reject command and count rejection"]
    E2E -->|"yes"| ARM{"Arming gates: normalized, voltage in range, no child-lock block, self-test pass"}
    ARM -->|"no"| DEG["Inhibit auto-up and global close; allow lawful manual with local anti-pinch"]
    ARM -->|"yes"| CMD{"Command class"}
    CMD -->|"one-touch or global close"| CLOSE["CLOSING_AUTO with pinch zone armed"]
    CMD -->|"manual up"| MAN["CLOSING_MANUAL with pinch zone armed"]
    CMD -->|"opening or ventilation"| OPEN["OPENING_AUTO or partial-open target"]
    CLOSE --> MON["1 ms loop: Hall speed and current ripple metric"]
    MAN --> MON
    MON --> PINCH{"Speed drop plus ripple threshold exceeded in 4 to 200 mm zone?"}
    PINCH -->|"yes"| REV["Stop up drive and command reversal within 100 ms illustrative"]
    REV --> REL["Release travel: >= 125 mm FMVSS or >= 50 mm R21 or initiation position"]
    PINCH -->|"no"| THRM{"I2t thermal limit or H-bridge thermal flag?"}
    THRM -->|"yes"| COOL["COOLDOWN: motor off and thermal DTC"]
    THRM -->|"no"| STOP{"Top stop, release or stop request?"}
    STOP -->|"yes"| IDLE["IDLE: position and status published"]
    STOP -->|"no"| MON
    OPEN --> IDLE
```

## Interaction Sequence Diagram

Traces `SYS2-WIN-001`, `ALG-WIN-003`, `ALG-WIN-004`, `SF-WIN-002`, `IF-WIN-001` and `IF-WIN-004` with pinch fault injection, reversal, degradation and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant BCM as ECU-BODY-BCM
    participant LIN as Body LIN
    participant DDM as ECU-BODY-DDM
    participant RTE as AUTOSAR RTE
    participant AP as SWC-DDM-WIN
    participant HBR as H-Bridge and Motor
    participant DEM as Dem / SWC-DDM-DIAG
    DRV->>BCM: Hold lock button for global close
    BCM->>BCM: Authenticate key and check door closed and vehicle state
    BCM->>LIN: DDM_WinCmd 0x22 GlobalClose E2E Profile 1
    LIN->>DDM: Deliver command within 20 ms schedule illustrative
    DDM->>RTE: Rte_Read P-WinCmd plus E2E check
    RTE->>AP: Validated GlobalClose request
    AP->>AP: Check PosValid, supply, self-test and anti-pinch availability
    AP->>HBR: PWM up drive with soft start
    HBR-->>AP: Hall A/B edges and motor current sample every 1 ms
    Note over AP,HBR: Fault injection: 25 mm obstacle rod at 100 mm below top edge
    HBR-->>AP: Current rise and Hall speed drop
    AP->>AP: Pinch hazard confirmed in 4 to 200 mm zone
    AP->>HBR: Up drive off and down drive on within 100 ms illustrative
    HBR-->>DRV: Reversal travel releases obstacle
    AP->>RTE: Rte_Write P-WinStatus with AntiPinchEvent 1
    RTE->>LIN: DDM_WinStatus 0x23
    LIN->>BCM: Report anti-pinch event
    AP->>DEM: Anti-pinch event with freeze-frame data
    alt Hall or current fault injected
        AP->>HBR: Motor off within 50 ms illustrative
        AP->>DEM: Confirm Hall or motor circuit DTC
        AP->>RTE: Inhibit auto-up and global close and keep lawful manual
    else LIN timeout beyond 300 ms injected
        AP->>HBR: Stop automatic close within 50 ms illustrative
        AP->>DEM: LIN timeout DTC candidate
        AP->>RTE: Keep local manual closing with local anti-pinch
    else Recovery
        DRV->>BCM: New request after release or DTC clear and normalization
        BCM->>LIN: Fresh validated command
        LIN->>DDM: Resume CLOSING_AUTO with pinch armed
    end
```

## SWC and Software Architecture Diagram

Traces `SWE2-WIN-001`, `IF-WIN-001`, `IF-WIN-002`, `SF-WIN-004` and `SEC-WIN-002` in a Classic AUTOSAR SWC architecture.

```mermaid
flowchart TD
    subgraph APP["Application layer - Classic AUTOSAR"]
        WIN["SWC-DDM-WIN<br/>ASIL B illustrative partition"]
        LOCK["SWC-DDM-LOCK<br/>child lock and latch"]
        DIAG["SWC-DDM-DIAG<br/>UDS and DTC server"]
    end
    subgraph RTE_L["RTE and VFB"]
        RTE["RTE ports: P-WinCmd, P-Hall, P-MotorCurrent, P-MotorDrive, P-WinStatus"]
        E2E["E2E Profile 1<br/>CRC-8 and alive counter"]
    end
    subgraph BSW["Basic software"]
        COM["Com and LinIf"]
        LIN["Lin driver and transceiver"]
        DEM["Dem and Dcm"]
        NVM["NvM and WdgM"]
        ADC["ADC and PWM driver"]
    end
    WIN --> RTE
    LOCK --> RTE
    DIAG --> RTE
    RTE --> E2E
    E2E --> COM
    COM --> LIN
    WIN --> DEM
    DIAG --> DEM
    WIN --> NVM
    WIN --> ADC
    ADC --> HWH["Hall A/B, current sense and H-bridge"]
```

## State Flow and State Machine

Traces `ALG-WIN-001..007`, `SYS2-WIN-002` and `SF-WIN-002` with all operational, degraded and safe states per window/roof drive instance.

```mermaid
stateDiagram-v2
    [*] --> UNINIT: Power on
    UNINIT --> NORMALIZING: Normalization requested
    UNINIT --> IDLE: Stored position valid
    NORMALIZING --> IDLE: Top and bottom stops learned
    NORMALIZING --> FAULT: Hall invalid or timeout
    IDLE --> CLOSING_MANUAL: Manual up switch held
    IDLE --> CLOSING_AUTO: One-touch up or global close
    IDLE --> OPENING_MANUAL: Manual down switch held
    IDLE --> OPENING_AUTO: One-touch down or ventilation
    CLOSING_MANUAL --> IDLE: Switch released or top stop
    CLOSING_MANUAL --> REVERSING: Pinch detected
    CLOSING_MANUAL --> COOLDOWN: Overcurrent or thermal shutdown
    CLOSING_AUTO --> IDLE: Top stop or stop request
    CLOSING_AUTO --> REVERSING: Pinch detected or speed implausible
    CLOSING_AUTO --> COOLDOWN: Thermal or reversal limit
    CLOSING_AUTO --> FAULT: LIN timeout during remote close
    CLOSING_AUTO --> DEGRADED_LV: Supply below threshold
    OPENING_MANUAL --> IDLE: Switch released or bottom stop
    OPENING_MANUAL --> FAULT: Motor circuit fault
    OPENING_AUTO --> IDLE: Bottom stop or stop request
    OPENING_AUTO --> FAULT: Motor circuit fault
    REVERSING --> IDLE: Release travel complete
    REVERSING --> COOLDOWN: Reversal limit exceeded
    COOLDOWN --> IDLE: Cool-down complete
    IDLE --> FAULT: Hall or motor circuit fault
    IDLE --> DEGRADED_LV: Supply below threshold
    DEGRADED_LV --> IDLE: Supply recovered and new request
    FAULT --> IDLE: Fault healed and self-test passed
    FAULT --> NORMALIZING: Position lost
```

## Module Design and Code-Level Design

Traces `SWE3-WIN-001`, `SWE3-WIN-002`, `SWE4-WIN-001`, `SF-WIN-004`, `SF-WIN-005`, `REQ-DDM-WIN-001..023` and `NFR-WIN-002..003`.

**SWE.3 module contract (`SWC-DDM-WIN`):**

| Contract item | Definition |
|---|---|
| Runnables and task allocation `(illustrative)` | `HallCapture_ISR` (edge interrupt, budget 5 us); `MotorCtrl_1ms` (1 ms, WCET <= 250 us: current sample, Hall speed, ripple metric, PWM update); `State_10ms` (10 ms, <= 200 us: command arbitration and state machine); `Com_20ms` (20 ms, <= 300 us: E2E check and `DDM_WinStatus` packing); `Thermal_100ms` (100 ms, <= 100 us: I2t update and derate) |
| Required ports (`Rte_Read_*`) | `P-WinCmd` `DDM_WinCmd` (`IF-DDM-WIN-001`); `P-LocalSwitch` (`IF-DDM-WIN-002`); `P-Hall` `HallA`/`HallB` (`IF-DDM-WIN-003`); `P-MotorCurrent` (`IF-DDM-WIN-004`); `P-Supply` (`IF-DDM-WIN-008`); `P-ChildLock` (`IF-DDM-WIN-007`); `P-DiagOverride` (`IF-DDM-DIAG-004`); `P-Mode` (BSW mode manager) |
| Provided ports (`Rte_Write_*` / `Rte_Call_*`) | `P-MotorDrive` `WinMotorDrive` (`IF-DDM-WIN-005`); `P-WinStatus` `DDM_WinStatus` (`IF-DDM-WIN-006`); `P-FaultEvent` (`IF-DDM-DIAG-002`); `P-RoutineStatus` (`IF-DDM-DIAG-005`); `Dem_SetEventStatus` |
| Internal data structures (static only) | `WinCtrlStateType`: `u8_State`, `u8_Enable`, `u8_EnableInv` (dual-inverted), `u8_PosValid`, `u8_AntiPinchAvail`, `u8_CmdAgeMs`, `u8_CurrentAgeMs`, `u16_PosFromTopMm`, `u16_CurrentFiltered_mA`, `u16_SpeedCountsPerMs`, `u32_ThermalEnergy`; static const `s_au16_PinchThreshold_mA[WIN_ZONE_TBL_SIZE]` (illustrative fixed-point lookup) |
| Error handling and return codes | `WIN_OK = 0U`, `WIN_ERR_CMD_E2E`, `WIN_ERR_CMD_STALE`, `WIN_ERR_SENSOR`, `WIN_ERR_THERMAL`, `WIN_ERR_SUPPLY`, `WIN_ERR_PINCH`, `WIN_ERR_SAFETY_ENABLE`; any error forces `st_Drive = {0U, 0U, 0U}` (both half-bridges off), inhibits auto-up/global close and reports a Dem event |
| Resources and FFI `(illustrative)` | Static RAM/ROM below 512 bytes, 16 to 32 Hall capture entries, no heap, no floating point in 1 ms loop; ASIL B MPU region for anti-pinch variables/ADC/PWM registers isolated from QM comfort tasks; WdgM alive supervision of 1 ms and 10 ms tasks |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C -- illustrative):**

```c
/* Static allocation; no malloc; dual-inverted enable and E2E guard before PWM */
#include "Rte_SWC_DDM_WIN.h"
#include "Dem.h"

#define WIN_ENABLE_ACTIVE    (0xA5U)
#define WIN_ENABLE_INACTIVE  (0x5AU)
#define WIN_ZONE_TBL_SIZE    (8U)
#define WIN_PINCH_ZONE_LO    (4U)
#define WIN_PINCH_ZONE_HI    (200U)
#define WIN_CMD_MAX_AGE_MS   (300U)

typedef struct
{
    uint8  u8_State;
    uint8  u8_Enable;
    uint8  u8_EnableInv;
    uint8  u8_PosValid;
    uint8  u8_AntiPinchAvail;
    uint8  u8_CmdAgeMs;
    uint8  u8_CurrentFresh;
    uint16 u16_PosFromTopMm;
    uint16 u16_CurrentFiltered_mA;
    uint16 u16_SpeedCountsPerMs;
    uint32 u32_ThermalEnergy;
} WinCtrlStateType;

static WinCtrlStateType s_WinCtrl =
{
    0U, WIN_ENABLE_INACTIVE, WIN_ENABLE_ACTIVE,
    0U, 0U, 0U, 0U, 0U, 0U, 0U, 0U
};

/* Static const threshold table; values are illustrative and require calibration */
static const uint16 s_au16_PinchThreshold_mA[WIN_ZONE_TBL_SIZE] =
{
    1200U, 1250U, 1300U, 1350U, 1400U, 1450U, 1500U, 1550U
};

static uint8 Win_GetThresholdIdx(const uint16 u16_PosFromTopMm)
{
    uint8 u8_Idx;
    uint8 u8_Result = 0U;

    if (u16_PosFromTopMm <= WIN_PINCH_ZONE_HI)
    {
        for (u8_Idx = 0U; u8_Idx < WIN_ZONE_TBL_SIZE; u8_Idx++)
        {
            if (u16_PosFromTopMm >= ((uint16)((u8_Idx + 1U) * 25U)))
            {
                u8_Result = u8_Idx;
            }
        }
    }
    else
    {
        u8_Result = WIN_ZONE_TBL_SIZE - 1U;
    }
    return u8_Result;
}

uint8 Win_MotorCtrl_1ms(const WinCmdType st_Cmd,
                        const uint16 u16_Current_mA,
                        const uint16 u16_SpeedCounts,
                        const uint16 u16_PosFromTopMm,
                        const uint8 u8_CmdE2EValid,
                        const uint8 u8_CurrentFresh)
{
    uint8 u8_Ret = WIN_OK;
    uint8 u8_Idx;
    uint16 u16_Threshold_mA;
    WinDriveType st_Drive = { 0U, 0U, 0U }; /* IN1, IN2, EN; safe default off */

    if ((s_WinCtrl.u8_Enable != WIN_ENABLE_ACTIVE) ||
        (s_WinCtrl.u8_EnableInv != WIN_ENABLE_INACTIVE) ||
        ((uint8)(s_WinCtrl.u8_Enable ^ 0xFFU) != s_WinCtrl.u8_EnableInv))
    {
        u8_Ret = WIN_ERR_SAFETY_ENABLE;
    }
    else if ((u8_CmdE2EValid == 0U) || (s_WinCtrl.u8_CmdAgeMs > WIN_CMD_MAX_AGE_MS))
    {
        u8_Ret = WIN_ERR_CMD_E2E;
    }
    else if ((u8_CurrentFresh == 0U) || (s_WinCtrl.u8_AntiPinchAvail == 0U))
    {
        u8_Ret = WIN_ERR_SENSOR;
    }
    else
    {
        u8_Idx = Win_GetThresholdIdx(u16_PosFromTopMm);
        u16_Threshold_mA = s_au16_PinchThreshold_mA[u8_Idx];

        if ((st_Cmd.u8_Closing == 1U) &&
            (u16_PosFromTopMm >= WIN_PINCH_ZONE_LO) &&
            (u16_PosFromTopMm <= WIN_PINCH_ZONE_HI) &&
            (u16_Current_mA >= u16_Threshold_mA) &&
            (u16_SpeedCounts < s_WinCtrl.u16_SpeedCountsPerMs))
        {
            /* Pinch hazard: up drive off, down drive on for release travel */
            st_Drive.u8_IN1 = 0U;
            st_Drive.u8_IN2 = 1U;
            st_Drive.u8_EN  = 1U;
            s_WinCtrl.u8_State = WIN_STATE_REVERSING;
            u8_Ret = WIN_ERR_PINCH;
            (void)Dem_SetEventStatus(DEM_WIN_ANTIPINCH_EVENT, DEM_EVENT_STATUS_FAILED);
        }
        else if (st_Cmd.u8_Closing == 1U)
        {
            st_Drive.u8_IN1 = 1U;
            st_Drive.u8_IN2 = 0U;
            st_Drive.u8_EN  = 1U;
            s_WinCtrl.u8_State = WIN_STATE_CLOSING_AUTO;
        }
        else
        {
            /* Opening or idle: outputs off unless arbitration selects down drive */
            st_Drive.u8_IN1 = 0U;
            st_Drive.u8_IN2 = 0U;
            st_Drive.u8_EN  = 0U;
            s_WinCtrl.u8_State = WIN_STATE_IDLE;
        }
    }

    if (u8_Ret != WIN_OK)
    {
        (void)Dem_SetEventStatus(DEM_WIN_SAFETY_FAULT, DEM_EVENT_STATUS_FAILED);
    }
    else
    {
        (void)Dem_SetEventStatus(DEM_WIN_SAFETY_FAULT, DEM_EVENT_STATUS_PASSED);
    }
    (void)Rte_Write_P_MotorDrive_WinMotorDrive(st_Drive);
    return u8_Ret;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| FMVSS 118 S5.1 requires power-operated window, partition and roof panel systems outside S4 to stop and reverse before contacting a test rod or before exerting squeezing force of 100 N or more on a rod in the 4 mm to 200 mm zone; S5.2 allows reopening to the closing-initiation position, at least 125 mm more open, or enough for a 200 mm rod; S4(f) exempts the last 4 mm; S8.1 specifies 65 N/mm for rods 25 mm or smaller and 20 N/mm for larger rods. | [49 CFR 571.118 (Cornell LII mirror)](https://www.law.cornell.edu/cfr/text/49/571.118); [NHTSA interpretation aiam5547](https://www.nhtsa.gov/interpretations/aiam5547) | Standard / Verified (Normative; US) |
| UNECE R21 5.8.3.1.1 requires reversal before pinch force above 100 N in the 200 mm to 4 mm opening above the top edge of power windows/partitions, in front of a sliding roof leading edge and at a tilting roof trailing edge; 5.8.3.1.2 release options include 200 mm rod, initial position, at least 50 mm more open or maximum tilt angle; 5.8.3.1.3 test-rod deflection is 10 +/- 0.5 N/mm; 5.8.4.2 requires the rear-switch lockout not to override auto-reverse. | [UNECE R21 consolidated text (EUR-Lex)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29); [UN R21 Rev.2 Amd.2 (UNECE)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) | Standard / Verified (Normative; UN/EU). Key FMVSS 118 vs UNECE R21 differences: 125 mm vs 50 mm reopening option, 65 N/mm vs 10 +/- 0.5 N/mm rod stiffness, 6 m/11 m remote conditions vs R21 5.8.2.8 line-of-sight rule |
| Detection-to-reversal command <= 100 ms, release travel started <= 300 ms, five reversals in 60 s -> COOLDOWN, 30 s cool-down, 20 ms LIN cycle, 300 ms LIN timeout, 9 V to 16 V supply, 10 ms to 20 ms switch debounce, 2 s remote hold, 20 mm to 50 mm ventilation target, illustrative DTC codes and ASIL B allocation. | [window-control function page](../03-functions/window-control.md); [SWC-DDM-WIN](../../../../ecus/door-module/swcs/SWC-DDM-WIN.md) | (illustrative) / assumption - engineering allocations pending OEM HARA, calibration and diagnostic specification; regulations constrain force, not reaction time |
| Brushed DC window motor under 2.5 A running and under 20 A stall, 20 kHz PWM, 10 ms current and 100 ms power averaging, and reversal down for 800 ms on pinch in a reference door module. | [ST AN2334 - Complete car door module](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) | Vendor claim (datasheet/application note) |
| VIPower M0-5 H-bridge thermal shutdown at 150 degC minimum junction with about 7 degC or 15 degC hysteresis. | [ST AN4892 - VIPower M0-5 H-bridges hardware design guide](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) | Vendor claim (device-specific; not a universal limit) |
| Hall sensor position/speed/direction from multipole ring versus current-ripple counting; AVR480 anti-pinch with Hall and current measurement, speed-derivative detection and blocking-point learning. | [TI E2E Hall and current-ripple blog](https://e2echina.ti.com/blogs_/b/analogwire/posts/53279); [Microchip AVR480](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) | Vendor claim; note AVR480 test-rod deflection range differs from current FMVSS 118 S8.1 / UNECE R21 values |
| Public worked HARA example rates window pinch on a child's hand as S2/E2/C3 -> ASIL A, while TI positions anti-pinch windows at ASIL B as body control entry threshold and lists >=90% single-point fault coverage. | [SDV Atlas HARA examples](https://sdvatlas.com/wiki/functional-safety/hara/); [TI SPRADP9](https://www.ti.com/lit/wp/spradp9/spradp9.pdf) | (illustrative) public example vs Vendor claim; project HARA decides final ASIL |
| LIN frame IDs `0x22` command / `0x23` status, E2E Profile 1 CRC-8 plus alive counter, 1 us Hall capture, 250 us WCET budget, 80 MHz MCU and <512 byte state. | [ECU-BODY-DDM architecture](../../../../ecus/door-module/architecture.md); [SWC-DDM-WIN](../../../../ecus/door-module/swcs/SWC-DDM-WIN.md) | (illustrative) architecture allocation; not OEM measurement |
| ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4, ISO 26262:2018 Parts 3/4/5/6/8, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR Classic, ISO 14229, ISO 11898, ISO 17987, ISO 24089. | [ASPICE 4.1](https://www.automotivespice.com/); [ISO 26262:2018](https://www.iso.org/standard/68383.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [LIN-CIA ISO 17987 index](https://www.lin-cia.org/standards); [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [docs/reality-check/SOURCES.md](../../../../docs/reality-check/SOURCES.md) | Standard / Verified (catalogue links; read controlled editions before safety sign-off) |

## References

1. [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and Spec Kit + V-Model Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26.
2. [Window and sunroof control function page](../../../../book/02-domains/body/03-functions/window-control.md) - canonical `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`; accessed 2026-12-25.
3. [SWC-DDM-WIN](../../../../ecus/door-module/swcs/SWC-DDM-WIN.md) - canonical `REQ-DDM-WIN-001..023`, ports, state machine, scheduling; accessed 2026-12-25.
4. [ECU-BODY-DDM architecture](../../../../ecus/door-module/architecture.md) - LIN schedule, E2E, timeouts, FFI; accessed 2026-12-25.
5. [specs/003-anti-pinch-window/v-model/requirements.md](../../../../specs/003-anti-pinch-window/v-model/requirements.md) - `REQ-001..015`, `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`; accessed 2026-12-25.
6. [docs/reality-check/SOURCES.md](../../../../docs/reality-check/SOURCES.md) and [REALITY_CHECK_REPORT.md](../../../../docs/reality-check/REALITY_CHECK_REPORT.md) - verified source register and open items; accessed 2026-12-25.
7. [49 CFR 571.118 - FMVSS No. 118 (Cornell LII mirror)](https://www.law.cornell.edu/cfr/text/49/571.118) - normative; accessed 2026-12-25.
8. [NHTSA interpretation aiam5547](https://www.nhtsa.gov/interpretations/aiam5547) - normative interpretation, force limit per closing attempt; accessed 2026-12-25.
9. [UNECE Regulation No. 21 consolidated text (EUR-Lex)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [UN R21 Rev.2 Amd.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) - normative; accessed 2026-12-25.
10. [Regulation (EU) 2018/858 Annex II](https://www.legislation.gov.uk/eur/2018/858/annex/II) - normative type-approval reference to UN R21 paragraph 5.8; accessed 2026-12-25.
11. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25.
12. [ISO 26262:2018](https://www.iso.org/standard/68383.html) and [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
13. [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [LIN-CIA ISO 17987 standards](https://www.lin-cia.org/standards), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
14. [ST AN2334 - Complete car door module](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) and [ST AN4892 - VIPower M0-5 H-bridges hardware design guide](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - vendor claims; accessed 2026-12-25.
15. [Microchip AVR480 - Anti-Pinch System for Electrical Window](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) and [TI E2E Hall vs current-ripple blog](https://e2echina.ti.com/blogs_/b/analogwire/posts/53279) - vendor claims; accessed 2026-12-25.
16. [SDV Atlas - HARA worked examples](https://sdvatlas.com/wiki/functional-safety/hara/) and [TI SPRADP9](https://www.ti.com/lit/wp/spradp9/spradp9.pdf) - (illustrative) / vendor claim on ASIL A vs ASIL B; accessed 2026-12-25.
17. [Hyundai 2025 NE1N owner's manual](https://ownersmanual.hyundai.com/full_webhelp/NE1N/2025/en_UK/id0c17f2730d5.html) and [Ford Australia global open/close support](https://www.ford.com.au/support/how-tos/more-vehicle-topics/mirrors-and-windows/how-do-i-use-the-global-open-or-close-windows-feature) - vendor/OEM behaviour; accessed 2026-12-25.

---
*See also: [Decomposition standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
