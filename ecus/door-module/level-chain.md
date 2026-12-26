# Level Chain - Door Control Module (Body / ECU-BODY-DDM)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA, LDF schedule and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-DDM` owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Level-chain record IDs:** `CH-ECU-DDM-001` (ECU baseline), `CH-ECU-DDM-002` (`SWC-DDM-LOCK`), `CH-ECU-DDM-003` (`SWC-DDM-WIN`), `CH-ECU-DDM-004` (`SWC-DDM-MIR`), `CH-ECU-DDM-005` (`SWC-DDM-DIAG`)  
**Canonical anchors:** `REQ-DDM-LOCK-001`..`REQ-DDM-LOCK-018`, `REQ-DDM-WIN-001`..`REQ-DDM-WIN-023`, `REQ-DDM-MIR-001`..`REQ-DDM-MIR-015`, `REQ-DDM-DIAG-001`..`REQ-DDM-DIAG-020`, `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-MIR-001`..`REQ-BODY-MIR-010`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`..`REQ-BODY-SYS-030`, `IF-DDM-LOCK-001`..`IF-DDM-DIAG-011`, `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic/Adaptive; ISO 14229-1/-7; ISO 11898-1/2; ISO 17987; ISO 24089)

## 1. Feature scope and assumptions

This document gives the unbroken ECU-level and per-SWC level chain for `ECU-BODY-DDM`, a one-door LIN 2.2A slave module behind the BCM/gateway that owns [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md) and [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md). Operational states span SLEEP, STARTUP, RUN, DIAG, SLEEP-PREP, lock/unlock/deadlock actuation, manual and one-touch window motion with anti-pinch reversal, mirror adjust/fold/heater, and defined safe states on sensor, actuator, supply or communication faults ([README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md)).

The 100 N closing-force limit and the stop/reversal/reopening obligations are normative from FMVSS No. 118 S5.1/S5.2 and UN Regulation No. 21 paragraph 5.8; LIN 2.2A sleep/wake behaviour and UDS P2/P2*/S3 defaults are normative from the cited specifications. All other ASIL assignments (ASIL B illustrative for the anti-pinch chain, ASIL A illustrative for latch/ajar supervision, QM for walk-away locking `REQ-BODY-DOOR-014`), FTTI values, debounce times, current thresholds, stall thresholds, DTC numbers, frame IDs, pin counts and quiescent-current targets are engineering assumptions or illustrative values pending the OEM HARA and LDF. Non-goals are key-fob authentication, passive-entry localisation, vehicle-level lock policy and telltales, soft-close cinching and powered sliding doors (`REQ-BODY-DOOR-004` to `REQ-BODY-DOOR-006`), and OTA campaign orchestration; these remain with the BCM, gateway or other ECUs. The dominant field-degradation drivers are repeated wake from latch bounce (`PP-BODY-001`), false anti-pinch reversal with cold seals and low voltage (`PP-BODY-003`) and LIN sleep-current drain (`PP-BODY-006`).

## 2. Requirement groups

> Every group uses the eight columns `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`. Group anchors are `CH-ECU-DDM-001`..`CH-ECU-DDM-009` in this order.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-DDM-001 | DOM | The body domain shall execute central locking, local latch/ajar sensing and walk-away lock confirmation at each door while the BCM owns key-fob authentication, interior localisation and vehicle lock policy; the DDM local latch is a safety veto and not an authentication mechanism. | Splits vehicle access intent from door-local actuator execution and prevents a stale BCM command from locking an ajar door. | QM / High | `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-007`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012` | HARA / vehicle test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| DOM-DDM-002 | DOM | Power-operated window closing shall stop and reverse before squeezing force reaches 100 N and shall reopen far enough to release the trapped object, per FMVSS No. 118 S5.1/S5.2 and UN Regulation No. 21 paragraph 5.8 (Standard). | Normative occupant-entrapment protection that fixes the window safety envelope at vehicle level. | ASIL B (illustrative, pending HARA) / Mandatory | `REQ-BODY-WIN-002`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-007`; FMVSS No. 118 S5.1/S5.2; UN R21 5.8 | Compliance test with test rods / homologation | `SCN-BODY-WIN-002` |
| DOM-DDM-003 | DOM | The body domain shall provide one-touch and global window closing, ventilation position, rear child lock, mirror X/Y adjustment, power fold/auto-fold on lock, heated glass and memory/recall while keeping a defined fail-safe visible mirror position. | Vehicle-level visibility and comfort intent allocated across the four DDM SWCs. | QM / High | `REQ-BODY-WIN-001`; `REQ-BODY-WIN-003`..`REQ-BODY-WIN-006`; `REQ-BODY-MIR-001`..`REQ-BODY-MIR-007`; `REQ-DDM-WIN-023`; `REQ-DDM-MIR-005`; `REQ-DDM-MIR-007` | Vehicle test / inspection | `SCN-BODY-WIN-001`, `SCN-BODY-MIR-001`, `SCN-BODY-MIR-002` |
| DOM-DDM-004 | DOM | The body domain shall bound parked quiescent current, survive ISO 16750-2 supply transients, protect diagnostic access and support secured software update orchestration by the BCM/gateway (UN R155/R156, ISO/SAE 21434). | Cross-domain power, cyber and update constraints that the ECU budget must satisfy. | QM / High | `REQ-BODY-SYS-005`; `REQ-BODY-SYS-006`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-030`; `PP-BODY-006` | Power measurement / security audit | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-014` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-DDM-001 | SWE.1 / SWE.3 | `SWC-DDM-LOCK` shall sample `PrimaryLatch`, `SecondaryLatch` and `AjarSwitch` every 10 ms and accept a change only after the new value is stable for 20 ms (illustrative); bouncing longer than 100 ms (illustrative) shall set `LatchFault` and keep the last valid state, and an impossible switch combination shall report fail-safe `DoorAjar = true` within 100 ms (illustrative). | Unfiltered latch bounce causes false ajar events and repeated wake-ups (`PP-BODY-001`); a false closed classification defeats the walk-away veto. | ASIL A (illustrative, pending HARA) | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-008`; `IF-DDM-LOCK-001` | Unit test with bounce traces / HIL fault injection | `SCN-DDM-LOCK-001`, `SCN-BODY-DOOR-001` |
| ALG-DDM-002 | SWE.1 / SWE.3 | On an E2E-valid fresh `WalkAwayLockReq`, `SWC-DDM-LOCK` shall veto and report `VETO_AJAR` or `VETO_HANDLE` whenever the local debounced latch is not `FULLY_LATCHED` or a handle is pulled; otherwise drive the lock actuator for at most 350 ms (illustrative) with one retry, confirm `LockResult` in at least two consecutive E2E-protected status frames and complete within 500 ms (illustrative, inside the 2 s illustrative vehicle budget). | Combines BCM authority with the freshest local latch measurement to avoid locking in an occupant or a partially closed door. | ASIL A (veto, illustrative) / QM (actuation) | `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-013` | HIL / vehicle test / E2E fault injection | `SCN-DDM-LOCK-006`, `SCN-DDM-LOCK-008`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| ALG-DDM-003 | SWE.1 / SWE.3 | `SWC-DDM-LOCK` shall refuse deadlock unless `FULLY_LATCHED`, both handles released, child-lock state valid and BCM-forwarded speed below 5 km/h (illustrative); it shall block electrical interior unlock while rear child lock is active, preserve mechanical release when not deadlocked, and never auto-reapply deadlock on wake without latch requalification. | Prevents occupant entrapment and partial deadlock while preserving the mechanical escape path. | QM / High | `REQ-DDM-LOCK-008`; `REQ-DDM-LOCK-009`; `REQ-DDM-LOCK-010`; `REQ-DDM-LOCK-018`; `REQ-BODY-DOOR-003`; `REQ-BODY-DOOR-023` | Unit test / HIL / vehicle test | `SCN-DDM-LOCK-003`, `SCN-DDM-LOCK-004`, `SCN-DDM-LOCK-005` |
| ALG-DDM-004 | SWE.1 / SWE.3 | In the 1 ms window loop, `SWC-DDM-WIN` shall sample motor current, compute Hall speed and a current-ripple metric, and declare a pinch hazard when the speed-drop and ripple threshold calibrated for position, temperature and supply voltage (illustrative) is exceeded inside the regulated pinch zone; on hazard it shall switch the up drive off and command reversal within 50 ms design target / 100 ms maximum (illustrative) and reopen by at least 125 mm under FMVSS No. 118 S5.2 or 50 mm under UN R21 5.8.3.1.2, reporting `AntiPinchEvent = 1`. | Current threshold plus Hall plausibility detects an obstacle without a force sensor while keeping squeezing force below the 100 N normative limit; reversal cannot be bypassed by a LIN command. | ASIL B (illustrative, pending HARA) / Mandatory | `REQ-BODY-WIN-002`; `REQ-DDM-WIN-005`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-007`; `REQ-DDM-WIN-021`; `IF-DDM-WIN-004` | SIL with recorded traces / HIL obstacle rod / compliance test | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005`, `SCN-BODY-WIN-002` |
| ALG-DDM-005 | SWE.1 / SWE.3 | `SWC-DDM-WIN` shall arm one-touch auto-up and global close only when `PosValid = true`, the init/wake anti-pinch self-test passed, no Hall or current-sensing fault is active, child lock does not block the source and supply is within 9 V to 16 V (illustrative); after battery disconnect or NVM CRC failure it shall set `PosValid = false`, inhibit auto-up until a reduced-torque end-stop learn completes, and arbitrate local stop above local switch above global close without ever cancelling an active reversal. | Prevents closing without a trustworthy position and sensing chain, a known false-reversal driver (`PP-BODY-003`). | ASIL B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-WIN-003`; `REQ-BODY-WIN-010`; `REQ-DDM-WIN-004`; `REQ-DDM-WIN-009`; `REQ-DDM-WIN-010`; `REQ-DDM-WIN-020`; `REQ-DDM-WIN-022` | Unit test / HIL / battery-disconnect test | `SCN-DDM-WIN-003`, `SCN-DDM-WIN-006`, `SCN-DDM-WIN-007`, `SCN-DDM-WIN-012` |
| ALG-DDM-006 | SWE.1 / SWE.3 | `SWC-DDM-MIR` shall drive X/Y and fold motors to their end stops within 10 s (illustrative), detect fold obstacle or stall when current exceeds the stall threshold for more than 50 ms (illustrative), stop the affected axis within 50 ms (illustrative), allow at most two automatic retries, refuse fold/auto-fold above 5 km/h (illustrative), keep the mirror in its last visible position and inhibit auto-fold on `FoldState = UNKNOWN` or `MirFault`. | Prevents mirror-motor overheating and an obstructed or folded mirror blocking the driver rearward view. | QM / High | `REQ-BODY-MIR-001`..`REQ-BODY-MIR-003`; `REQ-DDM-MIR-002`; `REQ-DDM-MIR-004`; `REQ-DDM-MIR-005`; `REQ-DDM-MIR-009`; `REQ-DDM-MIR-010`; `REQ-DDM-MIR-015` | Unit test / HIL motor bench / vehicle test | `SCN-DDM-MIR-002`, `SCN-DDM-MIR-003`, `SCN-DDM-MIR-005` |
| ALG-DDM-007 | SWE.1 / SWE.3 | `SWC-DDM-MIR` shall energise the heater only while a valid rear defogger request and 9 V to 16 V supply (illustrative) are present, shut off at 15 minutes maximum continuous on-time (illustrative) or on open/short/over-temperature fault debounced for 100 ms (illustrative), and recall stored memory or reverse kerb positions only when stationary (below 5 km/h, illustrative) with valid CRC-protected NVM data. | Limits battery drain and thermal load while maintaining visibility and repeatable mirror positions. | QM / Medium | `REQ-BODY-MIR-004`; `REQ-BODY-MIR-006`; `REQ-BODY-MIR-007`; `REQ-DDM-MIR-007`; `REQ-DDM-MIR-008`; `REQ-DDM-MIR-014` | HIL heater/thermal test / cold chamber | `SCN-DDM-MIR-004`, `SCN-DDM-MIR-008` |
| ALG-DDM-008 | SWE.1 / SWE.3 | `SWC-DDM-DIAG` shall debounce motor open/short and Hall/position faults for 100 ms (illustrative), record DTC status, occurrence counters and freeze-frame snapshots in CRC-protected double-buffered NVM, detect lost BCM communication after 100 ms (lock/mirror) or 300 ms (window one-touch, illustrative) and emit `U0140-87` (illustrative), heal DTCs after fault-free operation cycles (illustrative) and bound UDS actuator/EOL routines with automatic abort on precondition violation. | Gives service visibility and a deterministic fail-safe trigger across all three actuator SWCs. | QM / High | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-020`; `REQ-DDM-DIAG-007`; `REQ-DDM-DIAG-008`; `REQ-DDM-DIAG-013`; `REQ-DDM-DIAG-014`; `REQ-DDM-DIAG-015`; `REQ-DDM-DIAG-016`; `REQ-DDM-DIAG-017` | SIL / HIL fault injection / UDS test | `SCN-DDM-DIAG-003`, `SCN-DDM-DIAG-007`, `SCN-DDM-DIAG-009`, `SCN-DDM-DIAG-010` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-DDM-001 | SYS.2 / SWE.3 | Timing targets (illustrative): pinch-detection-to-reverse command <= 100 ms (50 ms design target), Hall no-edge or window sensing fault stop <= 50 ms, lock actuator stall cut-off <= 20 ms after 5 ms current qualification, mirror stall stop <= 50 ms, first E2E status frames within 100 ms of wake, latch qualification within 150 ms, and walk-away lock local actuation within 500 ms inside the 2 s vehicle budget. | Bounds exposure to entrapment, overcurrent and stale commands at ECU and SWC level. | ASIL B (anti-pinch, illustrative) / High | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-WIN-007`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-008`; `REQ-DDM-LOCK-007`; `REQ-DDM-MIR-009` | Timing analysis / HIL fault injection | `SCN-BODY-WIN-002`, `SCN-BODY-DOOR-021`, `SCN-DDM-LOCK-007` |
| NFR-DDM-002 | SWE.2 / SWE.3 | Resource budgets (illustrative): `MotorCtrl_1ms` WCET <= 250 us, `HallCapture_ISR` <= 5 us, `App_10ms` <= 300 us, `Com_20ms` <= 300 us, `Diag_100ms` <= 300 us; static allocation only with no heap, window state < 512 bytes, lock state < 256 bytes, mirror state < 384 bytes, 40 to 60 KB RAM and 400 to 600 KB flash on the `DDM-DR` 1 MB flash / 128 KB SRAM class MCU. | Guarantees bounded execution and MISRA C:2025 static-memory discipline in a mixed-criticality ECU. | QM / High | `SWC-DDM-LOCK`; `SWC-DDM-WIN`; `SWC-DDM-MIR`; `SWC-DDM-DIAG`; `REQ-BODY-SYS-027`; [architecture.md](architecture.md) section 6 | WCET measurement / static analysis | `SCN-BODY-SYS-027` |
| NFR-DDM-003 | SYS.2 / SWE.1 | Sleep current target 150 uA at 13.5 V and 23 degC (illustrative), all drives off before NVM flush, private LIN Go-to-Sleep issued before SBC low-power entry, and no motion after wake without a new valid command; sleep after about 4 s bus idle and no later than 10 s per LIN 2.2A (Standard). | Prevents battery drain (`PP-BODY-006`) and surprise actuation across power-mode transitions. | QM / High | `REQ-BODY-SYS-002`; `REQ-BODY-SYS-003`; `REQ-BODY-SYS-005`; `REQ-DDM-LOCK-017`; `REQ-DDM-WIN-014`; `REQ-DDM-MIR-015`; `PP-BODY-006` | Sleep-current measurement / sleep-wake HIL | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003` |
| NFR-DDM-004 | SYS.2 / SWE.1 | Diagnosability and availability: snapshot data includes supply voltage, drive state, motor current, Hall/position status, last alive counter and frame age; DTC writes are asynchronous, double-buffered and filtered against NVM wear; heal confirmed DTCs after a configurable number of fault-free operation cycles (illustrative). | Supports service diagnosis without blocking the 1 ms anti-pinch loop or exhausting NVM endurance. | QM / Medium | `REQ-BODY-SYS-013`; `REQ-DDM-DIAG-007`; `REQ-DDM-DIAG-008`; `REQ-DDM-DIAG-017` | UDS `0x19` snapshot test / NVM power-loss test | `SCN-DDM-DIAG-003`, `SCN-DDM-DIAG-004` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-DDM-001 | SYS.2 / SWE.2 | Body LIN 2.2A / ISO 17987 slave interface at 19.2 kbit/s (illustrative, 20 ms cycle) with `DDM_LockCmd` (`0x20`), `DDM_DoorStatus` (`0x21`), `DDM_WinCmd` (`0x22`), `DDM_WinStatus` (`0x23`), `DDM_MirCmd` (`0x24`), `DDM_MirStatus` (`0x25`) and diagnostic frames `0x3C`/`0x3D` (frame IDs illustrative); protect safety-related PDUs with AUTOSAR E2E Profile 1 (CRC-8 plus 4-bit alive counter and Data ID, illustrative) and reject repeated or stale counters. | Gives corruption, loss, repetition and delay detection over the BCM-owned LIN segment; E2E is not authentication. | ASIL B (window, illustrative) / High | `REQ-BODY-SYS-021`; `IF-DDM-LOCK-004`; `IF-DDM-LOCK-005`; `IF-DDM-WIN-001`; `IF-DDM-WIN-006`; `IF-DDM-MIR-001`; `IF-DDM-MIR-005`; `REQ-DDM-LOCK-004` | LIN trace / E2E fault injection | `SCN-DDM-LOCK-009`, `SCN-DDM-WIN-011` |
| IF-DDM-002 | SYS.2 / SWE.1 | Command supervision measured from the last E2E-valid frame: 100 ms lock and mirror timeout (three missed 20 ms frames, illustrative), 300 ms window one-touch/global-close timeout (aligned with `REQ-BODY-WIN-009`, illustrative), acceptance only after three consecutive fresh valid frames; on timeout no new drive, safe stop of active drive, hold last confirmed state and notify `SWC-DDM-DIAG`. | Reconciles the DDM LIN timeouts with the CAN FD 200 ms timeout at the BCM (open allocation item in [README.md](README.md) section 9). | ASIL A (lock, illustrative) / High | `REQ-BODY-SYS-020`; `REQ-BODY-WIN-009`; `REQ-DDM-LOCK-014`; `REQ-DDM-WIN-016`; `REQ-DDM-MIR-012`; [architecture.md](architecture.md) section 5.2 | HIL network-loss injection / unit test | `SCN-DDM-LOCK-009`, `SCN-DDM-WIN-011`, `SCN-DDM-MIR-007` |
| IF-DDM-003 | HWE / SWE.2 | Hardwired interfaces: three latch switches and handle/child-lock feedback sampled every 10 ms with 20 ms debounce (illustrative), window Hall A/B edge capture and 1 ms current ADC (10 to 20 kHz sampling for ripple, illustrative), lock/mirror current-sense ADC, mirror position potentiometers (10 ms), supply voltage and board thermistor, plus H-bridge PWM (20 kHz window illustrative) and heater MOSFET with outputs default off on reset. | Keeps safety-critical sensing and actuation local to the DDM and independent of bus latency. | ASIL B (anti-pinch, illustrative) / High | `IF-DDM-LOCK-001`..`IF-DDM-LOCK-003`; `IF-DDM-LOCK-006`..`IF-DDM-LOCK-008`; `IF-DDM-WIN-002`..`IF-DDM-WIN-005`; `IF-DDM-WIN-008`; `IF-DDM-MIR-002`..`IF-DDM-MIR-004`; `REQ-DDM-WIN-005` | Schematic inspection / HIL signal injection | `SCN-DDM-LOCK-001`, `SCN-DDM-WIN-004`, `SCN-DDM-MIR-001` |
| IF-DDM-004 | SWE.2 / SWE.3 | Inter-SWC RTE/VFB ports: `SWC-DDM-LOCK` publishes `LockState`/`LockStateValid` to `SWC-DDM-MIR` for auto-fold and `ChildLockActive`/`ChildLockValid` to `SWC-DDM-WIN` for rear-window inhibit; all three actuator SWCs publish `FaultEvent` and `RoutineStatus` to `SWC-DDM-DIAG`; `SWC-DDM-DIAG` publishes `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed` and `RoutineRequest` with automatic STOP on timeout or S3 loss. | Enables cross-SWC coordination while keeping diagnostic override strictly bounded and validated in the safety partition. | ASIL B (FFI gate, illustrative) / High | `IF-DDM-WIN-007`; `IF-DDM-MIR-006`; `IF-DDM-DIAG-002`..`IF-DDM-DIAG-005`; `IF-DDM-DIAG-011`; `REQ-BODY-SYS-026` | Integration test / FFI analysis | `SCN-DDM-MIR-003`, `SCN-DDM-WIN-009`, `SCN-DDM-DIAG-007` |
| IF-DDM-005 | SYS.2 / SWE.2 | UDSonLIN via `0x3C` master request and `0x3D` slave response (NAD `0x21` illustrative) routed by the BCM/gateway: `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` plus optional `0x28`/`0x85` and programming-session `0x34`-`0x37`; ISO 14229-1 defaults P2Server_max 50 ms, P2*Server_max 5000 ms after NRC `0x78`, S3Server 5000 ms (Standard); private LIN sub-bus frames `0x30` to `0x35` (illustrative) carry local smart-node signals with no gateway access. | Standardised service diagnosis over the gateway with timing margins for LIN transport segmentation. | QM / High | `REQ-BODY-SYS-012`; `REQ-BODY-SYS-015`; `REQ-DDM-DIAG-001`; `REQ-DDM-DIAG-002`; `REQ-DDM-DIAG-003`; `REQ-DDM-DIAG-018`; `IF-DDM-DIAG-001` | UDS conformance / HIL timing test | `SCN-DDM-DIAG-001`, `SCN-DDM-DIAG-008` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-DDM-001 | SYS.1 | Safety Goal: prevent occupant entrapment or pinch injury from power-window closing by stopping and reversing before 100 N squeezing force and reopening to the regulated release distance; ASIL B is illustrative pending HARA, while the 100 N limit itself is normative. | Primary DDM hazard with direct occupant injury potential. | ASIL B (illustrative) / Mandatory | `REQ-BODY-WIN-002`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-007`; `REQ-BODY-SYS-024`; FMVSS No. 118 S5.1/S5.2; UN R21 5.8 | HARA / compliance test | `SCN-BODY-WIN-002`, `SCN-DDM-WIN-004` |
| SF-DDM-002 | SYS.1 | Safety Goal: prevent unintended door locking, deadlocking or false ajar reporting that could trap an occupant or hide an unlatched door, including the walk-away anti-lock-in veto; ASIL A illustrative pending HARA (`REQ-BODY-DOOR-014` walk-away policy itself is QM). | Latch misclassification or stale lock commands defeat occupant containment and safe exit. | ASIL A (illustrative) / High | `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-014`; `REQ-BODY-DOOR-015`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-018` | HARA / fault injection | `SCN-BODY-DOOR-022`, `SCN-DDM-LOCK-001`, `SCN-DDM-LOCK-008` |
| SF-DDM-003 | SYS.2 | TSR with FTTI and safe state (illustrative FTTI: 100 ms pinch-to-reverse, 100 ms Hall loss, 20 ms lock overcurrent cut): anti-pinch reversal is computed locally from Hall and current sense and cannot be bypassed by any LIN command; safe state is all H-bridges/heater off, auto-up and deadlock inhibited, last confirmed mechanical state held, fail-safe `DoorAjar = true` on latch implausibility, and hardware pull-downs enforcing outputs off during reset or watchdog failure. | Converts the safety goals into timing, hardware-disable and redundancy allocations. | ASIL B / ASIL A (illustrative) | `REQ-DDM-WIN-004`; `REQ-DDM-WIN-018`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-018`; `REQ-BODY-SYS-027` | Fault injection / HIL / FMEA | `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006`, `SCN-DDM-LOCK-003` |
| SF-DDM-004 | SWE.1 | SSR: verify E2E CRC, counter, Data ID and freshness before accepting `DDM_LockCmd`/`DDM_WinCmd`, cross-check latch switch combinations and Hall speed against current direction, run the init/wake anti-pinch self-test, and report Dem events on sensing, stall, supply and communication faults while defaulting outputs to OFF on any lost supervision. | Software-level detection of corrupted data and latent sensing faults before actuation. | ASIL B / ASIL A (illustrative) | `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-004`; `REQ-DDM-WIN-008`; `REQ-DDM-WIN-020`; `REQ-BODY-SYS-021`; `REQ-DDM-DIAG-016` | SIL / E2E and sensor fault injection | `SCN-DDM-LOCK-009`, `SCN-DDM-WIN-003`, `SCN-DDM-WIN-006` |
| SF-DDM-005 | SWE.3 | Module safety mechanisms: 20 ms latch debounce and 100 ms bounce/plausibility timers, dual-inverted drive-enable storage, bounded 350 ms lock drive with one retry, 1 ms anti-pinch current threshold with static calibrated limits and Hall speed-drop gating, auto-up inhibit when `PosValid = false`, mirror stall counter capped at two retries, and priority arbitration that never lets a lower-priority command cancel a reversal. | Deterministic module-level guards that enforce the safe state without dynamic behaviour. | ASIL B / ASIL A (illustrative) | `REQ-DDM-LOCK-001`; `REQ-DDM-WIN-005`; `REQ-DDM-WIN-010`; `REQ-DDM-WIN-022`; `REQ-DDM-MIR-009`; `PP-BODY-003` | Unit test / MC-DC structural coverage | `SCN-DDM-LOCK-001`, `SCN-DDM-WIN-004`, `SCN-DDM-MIR-005` |
| SF-DDM-006 | SWE.4 | Defensive code guard: static const calibrated thresholds, explicit initialisation, bounded loops, no dynamic allocation, dual-inverted `0xA5U`/`0x5AU` drive enable, E2E check before actuation and `Dem_SetEventStatus` reporting on latch plausibility, pinch sensing fault, stall and communication loss. | Implements ISO 26262 Part 6 and MISRA C:2025 / CERT C defensive patterns at code level. | ASIL B / ASIL A (illustrative) | `REQ-DDM-WIN-018`; `REQ-DDM-LOCK-002`; `REQ-DDM-DIAG-020`; `REQ-BODY-SYS-027` | Static analysis / unit test | `SCN-DDM-WIN-006`, `SCN-DDM-LOCK-001` |
| SF-DDM-007 | SWE.1 / SWE.2 | SOTIF and freedom from interference (ISO 21448, ISO 26262 Part 6): cold seal, seal ageing and low supply voltage are performance conditions that must not cause false reversal or exceed 100 N; isolate the ASIL B window and ASIL A latch data/tasks from QM mirror, comfort and diagnostic load by MPU partitions and timing protection so a QM overrun cannot starve the 1 ms loop. | Bounds interference and systematic performance limitations in a mixed-criticality MCU. | ASIL B (illustrative) / High | `REQ-BODY-WIN-002`; `REQ-BODY-SYS-026`; `REQ-DDM-WIN-021`; `PP-BODY-003`; `REQ-DDM-MIR-013` | FFI analysis / timing analysis / cold-seal test | `SCN-DDM-WIN-005`, `SCN-BODY-SYS-027` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-DDM-001 | HWE.1 | `DDM-DR` baseline uses an Arm Cortex-M4F class automotive MCU at 80 to 120 MHz with 1 MB flash, 128 KB SRAM and 16 KB emulated EEPROM/NVM (illustrative) plus an SBC with window watchdog, wake logic and brown-out reset; KL30/GND supply operating window 9 V to 16 V (illustrative) with ISO 16750-2 cold-crank, load-dump and reverse-polarity survival, 40 A module fuse (illustrative), one body LIN slave transceiver and one private LIN master transceiver (illustrative). | Defines the compute, power and bus hardware baseline supporting mixed-criticality partitions. | ASIL B capable (illustrative) / High | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007`; `REQ-DDM-LOCK-016`; `REQ-DDM-WIN-015`; `REQ-DDM-DIAG-020`; `IF-DDM-DIAG-007` | Schematic inspection / supply transient bench | `SCN-BODY-SYS-006`, `SCN-DDM-LOCK-010` |
| HWE-DDM-002 | HWE.2 | Hardware sensing: latch primary/secondary/ajar and handle release switches with wake-capable glitch-filtered inputs (10 ms qualification, illustrative), window Hall A/B input capture, lock/window/mirror/heater shunt or amplifier current sense, mirror X/Y potentiometers or encoders, supply ADC and board thermistor; ADC sequence reserves deterministic slots so mirror conversions never delay the window anti-pinch 1 ms sampling (illustrative design rule). | Provides trustworthy local measurements with bounded jitter for debounce and anti-pinch. | ASIL B (anti-pinch chain, illustrative) / High | `IF-DDM-LOCK-001`; `IF-DDM-LOCK-003`; `IF-DDM-WIN-003`; `IF-DDM-WIN-004`; `IF-DDM-MIR-002`; `IF-DDM-MIR-004`; `REQ-DDM-WIN-005` | Bench signal injection / timing measurement | `SCN-DDM-LOCK-001`, `SCN-DDM-WIN-004`, `SCN-DDM-MIR-006` |
| HWE-DDM-003 | HWE.3 | Actuator drive and hardware safety mechanisms: window H-bridge with 20 kHz PWM (illustrative) and 100 us dead time, lock H-bridge/relay pair, mirror X/Y/fold H-bridges with 100 ms direction dead time and heater MOSFET/relay; all outputs have hardware pull-downs forcing OFF during reset or watchdog failure, current-sense overcurrent/thermal cutout, and 9 V to 16 V under/over-voltage inhibit (illustrative thresholds pending supplier datasheet). | Hardware Disable path and thermal protection are independent of software state. | ASIL B (window drive, illustrative) / High | `REQ-BODY-SYS-027`; `IF-DDM-LOCK-002`; `IF-DDM-WIN-005`; `IF-DDM-MIR-003`; `REQ-DDM-WIN-012`; `REQ-DDM-LOCK-007`; `REQ-DDM-MIR-011` | HIL current injection / thermal test / reset test | `SCN-DDM-WIN-008`, `SCN-DDM-LOCK-007`, `SCN-DDM-MIR-005` |
| HWE-DDM-004 | HWE.3 | EMC filtering and connector/wiring hardening on LIN and switch harnesses, LIN transceiver dominant timeout so the DDM never holds body LIN dominant in sleep, 10 ms wake glitch filter, RAM/ROM CRC self-test support and window watchdog supervision of the 1 ms and 10 ms tasks (illustrative). | Reduces false wake, latch bounce from EMC and silent single-point hardware faults. | ASIL A (illustrative) / High | `REQ-BODY-SYS-005`; `REQ-BODY-SYS-009`; `REQ-BODY-SYS-010`; `REQ-DDM-DIAG-020`; `PP-BODY-001`; `PP-BODY-006` | EMC / sleep-current / watchdog fault injection | `SCN-BODY-SYS-010`, `SCN-DDM-DIAG-012` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-DDM-001 | SYS.1 | The vehicle shall provide per-door latch and ajar reporting, central lock/unlock/deadlock and child lock, one-touch and global window close with anti-pinch reversal, mirror adjust/fold/heater/memory and local fault reporting with a 2 s illustrative walk-away lock end-to-end budget. | Customer-visible vehicle functions extracted from body stakeholder intent. | ASIL B / ASIL A (illustrative) / High | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-001`..`REQ-BODY-WIN-004`; `REQ-BODY-MIR-001`..`REQ-BODY-MIR-004`; `SCN-BODY-DOOR-021` | Vehicle test / HIL | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-001`, `SCN-BODY-MIR-001` |
| SYS1-DDM-002 | SYS.1 | The vehicle shall prevent window pinch injury below 100 N and prevent unintended lock-in from stale or ajar-door commands, with safe states defined for actuator, sensing, supply and communication faults; ASIL B (anti-pinch) and ASIL A (latch/ajar) are illustrative pending HARA. | Links customer intent to ISO 26262 Safety Goals and regulatory obligations. | ASIL B / ASIL A (illustrative) / Mandatory | `REQ-BODY-WIN-002`; `REQ-BODY-WIN-007`; `REQ-BODY-DOOR-009`; `REQ-BODY-DOOR-015`; `REQ-BODY-SYS-024`; `REQ-BODY-SYS-027`; FMVSS No. 118 S5.1 | HARA / compliance test | `SCN-BODY-WIN-002`, `SCN-BODY-DOOR-022` |
| SYS2-DDM-001 | SYS.2 | Allocate latch debounce, lock/deadlock/walk-away execution and anti-lock-in veto to `SWC-DDM-LOCK`; window control and local anti-pinch to `SWC-DDM-WIN`; mirror adjust/fold/heater and auto-fold to `SWC-DDM-MIR`; UDS/DTC/EOL and communication supervision to `SWC-DDM-DIAG`, all within `ECU-BODY-DDM`. ASPICE SYS.3 allocation fixes supplier and SWC boundaries. | Makes the four-SWC responsibility split and ASIL partitioning explicit. | ASIL B / ASIL A / QM (illustrative) | `SWC-DDM-LOCK`; `SWC-DDM-WIN`; `SWC-DDM-MIR`; `SWC-DDM-DIAG`; `REQ-DDM-LOCK-011`; `REQ-DDM-WIN-005`; `REQ-DDM-MIR-005`; `REQ-DDM-DIAG-017` | Architecture inspection / integration test | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-002`, `SCN-BODY-MIR-002` |
| SYS2-DDM-002 | SYS.2 | Allocate BCM as body LIN master, key-fob authentication and CAN FD/Ethernet gateway mapping; DDM is a LIN 2.2A slave with a private LIN master sub-bus for smart nodes and hardwired critical Hall/current/latch signals; reconciling the 100 ms DDM LIN timeout with the 200 ms CAN FD timeout in `REQ-BODY-DOOR-009` is an open system item. | Documents the actual bus hierarchy, trust boundary and the known cross-document timing mismatch. | QM / High | `REQ-BODY-DOOR-009`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-022`; [README.md](README.md) section 9 | Network trace / HIL with BCM simulator | `SCN-BODY-SYS-020`, `SCN-BODY-DOOR-021` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-DDM-001 | SWE.1 | `SWC-DDM-LOCK` shall implement latch acquisition/debounce (10 ms sample, 20 ms stability, 100 ms bounce fault, illustrative), plausibility with fail-safe ajar, E2E-valid command acceptance, bounded actuation with stall protection, deadlock/child-lock interlocks, walk-away veto/confirmation and NVM state reconstruction; SSR rejects stale or CRC-invalid commands and holds the last confirmed state on 100 ms LIN loss. | Turns the door/access allocation into unambiguous software requirements. | ASIL A / QM (illustrative) | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-003`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-006`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-008`; `REQ-DDM-LOCK-009`; `REQ-DDM-LOCK-010`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-013`; `REQ-DDM-LOCK-014`; `REQ-DDM-LOCK-015`; `REQ-DDM-LOCK-016`; `REQ-DDM-LOCK-017`; `REQ-DDM-LOCK-018`; `REQ-BODY-DOOR-014`; `IF-DDM-LOCK-004` | SIL / unit test | `SCN-DDM-LOCK-001`, `SCN-DDM-LOCK-006`, `SCN-DDM-LOCK-009` |
| SWE1-DDM-002 | SWE.1 | `SWC-DDM-WIN` shall implement command validation and arbitration, manual/one-touch/global-close motion, anti-pinch arming and 1 ms hazard detection/reversal, Hall plausibility and end-stop learning, thermal I^2t protection, child-lock inhibit, low-voltage/sleep safe stop, 300 ms LIN supervision and degraded-mode auto-up inhibit; SSR refuses any closing path that bypasses anti-pinch supervision. | Highest-criticality software requirement set on the DDM. | ASIL B / QM (illustrative) | `REQ-DDM-WIN-001`; `REQ-DDM-WIN-002`; `REQ-DDM-WIN-003`; `REQ-DDM-WIN-004`; `REQ-DDM-WIN-005`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-007`; `REQ-DDM-WIN-008`; `REQ-DDM-WIN-009`; `REQ-DDM-WIN-010`; `REQ-DDM-WIN-011`; `REQ-DDM-WIN-012`; `REQ-DDM-WIN-013`; `REQ-DDM-WIN-014`; `REQ-DDM-WIN-015`; `REQ-DDM-WIN-016`; `REQ-DDM-WIN-017`; `REQ-DDM-WIN-018`; `REQ-DDM-WIN-019`; `REQ-DDM-WIN-020`; `REQ-DDM-WIN-021`; `REQ-DDM-WIN-022`; `REQ-DDM-WIN-023`; `REQ-BODY-WIN-002`; `REQ-BODY-WIN-005`; `REQ-BODY-WIN-007`; `REQ-BODY-WIN-008`; `REQ-BODY-WIN-009` | SIL / fault injection / compliance test | `SCN-DDM-WIN-003`, `SCN-DDM-WIN-004`, `SCN-DDM-WIN-006` |
| SWE1-DDM-003 | SWE.1 | `SWC-DDM-MIR` shall implement E2E-valid command handling, X/Y adjust and position feedback, manual and auto fold/unfold on `LockState`, heater timed shutoff, stall/obstacle and open/short detection, memory recall/reverse kerb view and CRC-protected NVM persistence; `SWC-DDM-DIAG` shall implement UDSonLIN sessions, DTC memory/snapshots/healing, secured routines, EOL sequence, internal self-test and communication-loss DTC. | Completes software requirements for the mirror and diagnostic SWCs. | QM / High | `REQ-DDM-MIR-001`; `REQ-DDM-MIR-002`; `REQ-DDM-MIR-003`; `REQ-DDM-MIR-004`; `REQ-DDM-MIR-005`; `REQ-DDM-MIR-006`; `REQ-DDM-MIR-007`; `REQ-DDM-MIR-008`; `REQ-DDM-MIR-009`; `REQ-DDM-MIR-010`; `REQ-DDM-MIR-011`; `REQ-DDM-MIR-012`; `REQ-DDM-MIR-013`; `REQ-DDM-MIR-014`; `REQ-DDM-MIR-015`; `REQ-DDM-DIAG-001`; `REQ-DDM-DIAG-002`; `REQ-DDM-DIAG-003`; `REQ-DDM-DIAG-004`; `REQ-DDM-DIAG-005`; `REQ-DDM-DIAG-006`; `REQ-DDM-DIAG-007`; `REQ-DDM-DIAG-008`; `REQ-DDM-DIAG-009`; `REQ-DDM-DIAG-010`; `REQ-DDM-DIAG-011`; `REQ-DDM-DIAG-012`; `REQ-DDM-DIAG-013`; `REQ-DDM-DIAG-014`; `REQ-DDM-DIAG-015`; `REQ-DDM-DIAG-016`; `REQ-DDM-DIAG-017`; `REQ-DDM-DIAG-018`; `REQ-DDM-DIAG-019`; `REQ-DDM-DIAG-020`; `REQ-BODY-MIR-002`; `REQ-BODY-SYS-013` | SIL / UDS conformance / HIL | `SCN-DDM-MIR-003`, `SCN-DDM-DIAG-003`, `SCN-DDM-DIAG-008` |
| SWE2-DDM-001 | SWE.2 | AUTOSAR Classic Platform (R20-11 or later, illustrative) allocation: four application SWCs over RTE/VFB with static sender-receiver ports; BSW `Com`, `LinIf`, `LinTp`, `E2E`, `Dcm`, `Dem`, `NvM`, `WdgM`, `EcuM`, `IoHwAb` and MCAL; tasks `MotorCtrl_1ms`, `HallCapture_ISR`, `Adc_ISR`, `App_10ms`, `Com_20ms`, `Status_50ms`, `Diag_100ms`; MPU partitions for ASIL B, ASIL A and QM. | Maps requirements to the existing ECU software architecture and mixed-criticality scheduling. | ASIL B / ASIL A / QM (illustrative) | `SWC-DDM-LOCK`; `SWC-DDM-WIN`; `SWC-DDM-MIR`; `SWC-DDM-DIAG`; `REQ-BODY-SYS-026`; `IF-DDM-DIAG-002`; [architecture.md](architecture.md) section 6 | Integration test / scheduling analysis | `SCN-BODY-SYS-027` |
| SWE3-DDM-001 | SWE.3 | Detailed design: `Lock_Main10ms` (10 ms) runs latch debounce/plausibility and door state machine, `Win_Ctrl1ms` (1 ms) runs current/Hall pinch detection and PWM, `Mir_Ctrl1ms` (1 ms) runs fold/obstacle stall supervision, `Com_Main20ms` runs E2E/status PDU handling and `Diag_Main100ms` runs DTC/NVM work; all runnables are non-reentrant with static internal data and bounded return codes. | Defines the module-level runnable structure and timing for all four SWCs. | ASIL B / ASIL A / QM (illustrative) | `REQ-DDM-LOCK-001`; `REQ-DDM-WIN-005`; `REQ-DDM-MIR-009`; `REQ-DDM-DIAG-007`; `SWC-DDM-WIN` section 8 | Unit test / coverage | `SCN-DDM-LOCK-001`, `SCN-DDM-WIN-004`, `SCN-DDM-MIR-005` |
| SWE3-DDM-002 | SWE.3 | Module contract (see `## Module Design and Code-Level Design`) shall specify `Rte_Read_*`/`Rte_Write_*` ports, static state structures, debounce and stall counters, dual-inverted drive enable, freeze-frame snapshot record and return codes `DDM_E_OK`, `DDM_E_E2E`, `DDM_E_TIMEOUT`, `DDM_E_STALL`, `DDM_E_PLAUS`, `DDM_E_SUPPLY`. | Gives a testable SWE.3 interface boundary with deterministic error handling. | ASIL B (illustrative) | `IF-DDM-LOCK-001`..`IF-DDM-LOCK-008`; `IF-DDM-WIN-001`..`IF-DDM-WIN-008`; `IF-DDM-DIAG-002`; `REQ-BODY-SYS-027` | Interface inspection / unit test | `SCN-DDM-WIN-006`, `SCN-DDM-LOCK-009` |
| SWE4-DDM-001 | SWE.4 | MISRA C:2025 and CERT C code-level patterns shall cover lock debounce/plausibility (static counters, fail-safe ajar), anti-pinch current threshold (static const calibrated limit, Hall speed-drop gate, bounded reversal) and mirror fold/obstacle (stall counter, retry cap, visible-position safe state); static allocation only, bounded loops, explicit initialisation, dual-inverted `0xA5U`/`0x5AU` drive enable, E2E gate before actuation and `Dem_SetEventStatus` on faults. | Prevents dynamic-memory faults, silent suppression of sensing failures and unintended actuation. | ASIL B / ASIL A (illustrative) | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-WIN-005`; `REQ-DDM-WIN-006`; `REQ-DDM-MIR-009`; `REQ-DDM-DIAG-020` | Static analysis / MISRA check / unit test | `SCN-DDM-LOCK-001`, `SCN-DDM-WIN-004`, `SCN-DDM-MIR-005` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-DDM-001 | SYS.2 / SWE.1 | The DDM trust boundary shall be documented in the TARA: the DDM has no direct external interface, trusts the BCM as LIN master for command authenticity, and independently validates E2E integrity, counter freshness and local range/state preconditions; local latch veto is a safety check and not an authentication control. | LIN provides no native authentication; replay and relay defence remains with the BCM access-and-security function (ISO/SAE 21434, UN R155). | Security / High | `REQ-BODY-SYS-016`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019`; `REQ-BODY-DOOR-010`; `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-012` | TARA / penetration test support | `SCN-BODY-DOOR-021`, `SCN-DDM-LOCK-009` |
| SEC-DDM-002 | SWE.1 / SWE.3 | UDS `0x14`, `0x27`, `0x2E` and `0x31` write/routine/actuator-test services shall require extended session plus SecurityAccess `0x27` or Authentication `0x29` (where available), with NVM-backed failed-attempt counter and lockout (for example 3 attempts and 10 s delay, illustrative), no default production keys, bounded routine timeout and automatic abort on session or precondition loss. | Protects the diagnostic surface against unauthorised actuator drive and coding tampering. | Security / High | `REQ-BODY-SYS-014`; `REQ-DDM-DIAG-006`; `REQ-DDM-DIAG-009`; `REQ-DDM-DIAG-010`; `REQ-DDM-DIAG-011`; `REQ-DDM-DIAG-013`; `IF-DDM-DIAG-010` | Security test / UDS negative-response test | `SCN-DDM-DIAG-005`, `SCN-DDM-DIAG-006`, `SCN-DDM-DIAG-007` |
| SEC-DDM-003 | SYS.2 / SWE.2 | MCU secure boot with signed image and production debug lock shall be enabled; variant coding, learned window/mirror positions and DTC blocks shall be CRC-protected and double-buffered with range validation on read, and gateway-orchestrated LIN firmware updates shall support version readback and rollback at system level (UN R156, ISO 24089). | Preserves software and calibration integrity across reset and update. | Security / High | `REQ-BODY-SYS-018`; `REQ-BODY-SYS-029`; `REQ-BODY-SYS-030`; `REQ-DDM-DIAG-011`; `REQ-DDM-DIAG-020`; `REQ-DDM-WIN-009`; `REQ-DDM-MIR-015` | Secure-boot test / NVM power-loss test | `SCN-BODY-SYS-018`, `SCN-DDM-DIAG-011` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-DDM-001 | ECU functional and algorithmic chain record for `ECU-BODY-DDM` across all four SWCs | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-MIR-001`; `REQ-DDM-LOCK-001`; `REQ-DDM-WIN-005` | Chain trace review |
| SYS.1 | SYS1-DDM-001 | Vehicle provides door latch/ajar and lock commands including `REQ-BODY-DOOR-014`, window one-touch/global close with anti-pinch, mirror adjust/fold/heater and fault reporting | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-001`; `REQ-BODY-WIN-002`; `REQ-BODY-MIR-001`; `REQ-BODY-MIR-002` | Vehicle test / homologation |
| SYS.2 | SYS2-DDM-001 | BCM authenticates and schedules LIN master frames; `ECU-BODY-DDM` allocates LOCK, WIN, MIR and DIAG SWCs plus hardwired safety I/O and private LIN master sub-bus | `SWC-DDM-LOCK`; `SWC-DDM-WIN`; `SWC-DDM-MIR`; `SWC-DDM-DIAG`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-021` | Architecture inspection / HIL |
| HWE | HWE-DDM-002 | Latch switches, Hall A/B, current sense and mirror position sensors sampled locally with 10 ms / 1 ms deadlines; H-bridges default OFF on reset | `IF-DDM-LOCK-001`; `IF-DDM-WIN-003`; `IF-DDM-WIN-004`; `IF-DDM-MIR-002`; `REQ-DDM-WIN-005` | Schematic / bench injection |
| SWE.1 | SWE1-DDM-001 | LOCK debounce/plausibility, walk-away veto and confirmation; WIN anti-pinch arming/hazard/reversal; MIR fold/obstacle and heater; DIAG fault collection | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-011`; `REQ-DDM-WIN-005`; `REQ-DDM-MIR-005`; `REQ-DDM-DIAG-015` | SIL / unit test |
| SWE.2 | SWE2-DDM-001 | AUTOSAR Classic RTE/VFB connects the four SWCs to 1 ms / 10 ms / 20 ms / 50 ms / 100 ms tasks and BSW with MPU partitions | `IF-DDM-WIN-007`; `IF-DDM-MIR-006`; `IF-DDM-DIAG-002`; `REQ-BODY-SYS-026` | Integration test / timing analysis |
| SWE.3 | SWE3-DDM-001 | `Lock_Main10ms` debounce and state machine; `Win_Ctrl1ms` current-ripple and Hall pinch detection; `Mir_Ctrl1ms` fold stall/retry; `Com_Main20ms` E2E/status | `REQ-DDM-LOCK-001`; `REQ-DDM-WIN-005`; `REQ-DDM-MIR-009`; `REQ-DDM-DIAG-017` | Unit test / MC-DC |
| SWE.4 | SWE4-DDM-001 | Static const thresholds, dual-inverted drive enable, latch fail-safe ajar, bounded current-threshold pinch check, mirror retry cap, E2E gate and Dem report | `REQ-DDM-LOCK-002`; `REQ-DDM-WIN-006`; `REQ-DDM-MIR-009`; `REQ-DDM-DIAG-020` | Static analysis / unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-ECU-DDM-001 | ECU ISO 26262 safety chain from Safety Goal to code-level guard | ASIL B / ASIL A (illustrative, pending HARA) | `REQ-BODY-WIN-002`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-027` | HARA / safety analysis |
| SYS.1 | SF-DDM-001 | Safety Goal: prevent window pinch injury via stop/reversal below 100 N and sufficient reopening | ASIL B (illustrative); 100 N normative | `REQ-BODY-WIN-002`; `REQ-DDM-WIN-007`; FMVSS No. 118 S5.1/S5.2 | HARA / compliance test |
| SYS.1 | SF-DDM-002 | Safety Goal: prevent unintended lock/deadlock or false ajar reporting including local walk-away veto | ASIL A (illustrative) | `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-018` | HARA / vehicle test |
| SYS.2 | SF-DDM-003 | TSR: local non-bypassable anti-pinch, hardware pull-down safe state, latch fail-safe ajar, bounded drive timers and FTTI allocation | ASIL B / ASIL A (illustrative); FTTI <= 100 ms pinch, <= 20 ms lock stall (illustrative) | `REQ-BODY-SYS-027`; `REQ-DDM-WIN-006`; `REQ-DDM-LOCK-007` | Fault injection / HIL |
| HWE | HWE-DDM-003 | Hardware Disable: reset pull-downs on every H-bridge/heater, overcurrent/thermal cutout, watchdog and brown-out supervision | ASIL B capable (illustrative) | `REQ-BODY-SYS-027`; `IF-DDM-WIN-005`; `REQ-DDM-WIN-012` | Reset / thermal / current bench |
| SWE.1 | SF-DDM-004 | SSR: E2E CRC/counter/freshness, latch plausibility, Hall speed-direction and init/wake anti-pinch self-test, Dem reporting | ASIL B / ASIL A (illustrative) | `REQ-DDM-LOCK-002`; `REQ-DDM-WIN-008`; `REQ-DDM-WIN-020`; `REQ-BODY-SYS-021` | SIL / fault injection |
| SWE.2 | SF-DDM-007 | FFI: MPU and timing isolation of ASIL B window / ASIL A latch partitions from QM mirror, comfort and diagnostic load | ASIL B (illustrative) | `REQ-BODY-SYS-026`; `PP-BODY-003` | FFI / WCET analysis |
| SWE.3 | SF-DDM-005 | Module mechanisms: debounce/plausibility counters, dual-inverted enable, anti-pinch threshold + Hall gate, `PosValid` inhibit, mirror retry cap | ASIL B / ASIL A (illustrative); 50 ms reverse target (illustrative) | `REQ-DDM-LOCK-001`; `REQ-DDM-WIN-005`; `REQ-DDM-WIN-010`; `REQ-DDM-MIR-009` | Unit test / fault injection |
| SWE.4 | SF-DDM-006 | Code guards: static const limits, bounded loops, `0xA5U`/`0x5AU` enable pair, E2E gate before actuation, `Dem_SetEventStatus` | ASIL B / ASIL A (illustrative) | `REQ-DDM-LOCK-002`; `REQ-DDM-WIN-018`; `REQ-DDM-DIAG-020` | Static analysis / unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-DDM-001 | ECU timing, resource, communication and diagnostic chain | (illustrative values pending OEM LDF and WCET measurement) | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021` | Timing analysis / HIL |
| SYS.1 | NFR-DDM-001 | 2 s illustrative walk-away lock end-to-end budget, 100 N normative pinch limit, 150 uA illustrative sleep target | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-SYS-005` | Vehicle test / sleep measurement |
| SYS.2 | IF-DDM-001 | Body LIN 19.2 kbit/s illustrative with `0x20`..`0x25`, `0x3C`/`0x3D`, E2E Profile 1; private LIN master sub-bus `0x30`..`0x35` illustrative | `REQ-BODY-SYS-021`; `IF-DDM-LOCK-004`; `IF-DDM-WIN-001`; `IF-DDM-MIR-001` | LIN trace / E2E test |
| HWE | HWE-DDM-002 | 10 ms latch poll, 1 ms current ADC with 10 to 20 kHz ripple sampling, Hall edge interrupt, 20 kHz window PWM (all illustrative) | `IF-DDM-WIN-003`; `IF-DDM-WIN-004`; `IF-DDM-WIN-005` | Bench timing measurement |
| SWE.1 | IF-DDM-002 | 100 ms lock/mirror and 300 ms window command supervision measured from last E2E-valid frame, three valid frames to resume | `REQ-BODY-SYS-020`; `REQ-BODY-WIN-009`; `REQ-DDM-WIN-016` | HIL network-loss injection |
| SWE.2 | IF-DDM-004 | Inter-SWC RTE ports for `LockState`, `ChildLockActive`, `FaultEvent`, `DiagSession`, `ActuatorOverrideAllowed` and `RoutineRequest` | `IF-DDM-WIN-007`; `IF-DDM-MIR-006`; `IF-DDM-DIAG-002`; `IF-DDM-DIAG-003` | Integration test |
| SWE.3 | NFR-DDM-002 | WCET 250 us in 1 ms task, 300 us in 10 ms and 20 ms tasks, static RAM < 512 bytes window state, no dynamic memory (illustrative) | `SWC-DDM-WIN` section 8; `REQ-BODY-SYS-027` | WCET / static analysis |
| SWE.4 | IF-DDM-005 | UDSonLIN `0x3C`/`0x3D` with P2 50 ms, P2* 5000 ms, S3 5000 ms (ISO 14229-1 defaults); Dem event reporting on confirmed faults | `REQ-BODY-SYS-015`; `REQ-DDM-DIAG-001`; `REQ-DDM-DIAG-018` | UDS conformance / timing test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-ECU-DDM-001 | Domain intent to hardware safety mechanism chain for `ECU-BODY-DDM` | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-SYS-006` | HARA / schematic inspection |
| DOM | DOM-DDM-001 | Body domain owns walk-away access policy and unlock authority; DDM owns local latch and lock execution with anti-lock-in veto | `REQ-BODY-DOOR-014`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012` | HARA / vehicle test |
| DOM | DOM-DDM-002 | Normative 100 N closing-force limit and reversal/reopening obligation for power windows | `REQ-BODY-WIN-002`; FMVSS No. 118 S5.1/S5.2; UN R21 5.8 | Compliance test |
| SYS.1 | SYS1-DDM-002 | Vehicle safety goals for anti-pinch and latch/ajar supervision with defined safe states | `REQ-BODY-WIN-007`; `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-027` | HARA / safety analysis |
| SYS.2 | SYS2-DDM-002 | BCM LIN master and CAN FD gateway; DDM LIN slave with private LIN master sub-bus and hardwired critical signals | `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-020`; [architecture.md](architecture.md) | Network trace / HIL |
| HWE.1 | HWE-DDM-001 | MCU/SBC baseline, 9 V to 16 V operating window, KL30/GND, 40 A fuse, body LIN slave and private LIN master transceivers (illustrative) | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007`; `REQ-DDM-LOCK-016` | Schematic / supply bench |
| HWE.2 | HWE-DDM-002 | Latch/handle switches, Hall A/B, current-sense amplifiers, mirror potentiometers, supply ADC and thermistor with deterministic ADC slots | `IF-DDM-LOCK-001`; `IF-DDM-WIN-003`; `IF-DDM-WIN-004`; `IF-DDM-MIR-002` | Signal injection / timing test |
| HWE.3 | HWE-DDM-003 | Window H-bridge and current-sense path enabling independent 1 ms anti-pinch and hardware overcurrent cut | `REQ-DDM-WIN-005`; `REQ-DDM-WIN-006`; `REQ-DDM-WIN-012` | HIL / thermal test |
| HWE.3 | HWE-DDM-003 | Lock H-bridge/relays and latch switch conditioning with reset pull-downs and stall current supervision | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-015` | HIL current injection |
| HWE.3 | HWE-DDM-003 | Mirror X/Y/fold H-bridges and heater MOSFET with current sense, thermal cutout and reset pull-downs | `REQ-DDM-MIR-008`; `REQ-DDM-MIR-009`; `REQ-DDM-MIR-011` | HIL / thermal test |

### Per-SWC Level Chain Matrix

Explicit `SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4` progression for each of the four DDM SWCs (all values not from a cited standard are illustrative):

| SWC | SYS.1 | SYS.2 | HWE | SWE.1 | SWE.2 | SWE.3 | SWE.4 |
|---|---|---|---|---|---|---|---|
| `SWC-DDM-LOCK` (`CH-ECU-DDM-002`) | `SYS1-DDM-001` / `SYS1-DDM-002`: ajar reporting and walk-away lock with local veto (`REQ-BODY-DOOR-014`) | `SYS2-DDM-001`: allocate latch sensing, lock/deadlock/child lock, veto and confirmation to LOCK (`REQ-DDM-LOCK-001`..`018`) | `HWE-DDM-002` / `HWE-DDM-003`: latch/handle switches, lock H-bridge and current sense (`IF-DDM-LOCK-001`..`003`) | `SWE1-DDM-001`: 10 ms sample / 20 ms debounce / 100 ms bounce fault, E2E gate, 350 ms drive (`REQ-DDM-LOCK-001`, `-004`, `-011`, `-012`) | `SWE2-DDM-001`: `Lock_Main10ms` in `App_10ms`, RTE ports `LockState`, `ChildLockActive`, `FaultEvent` (`IF-DDM-WIN-007`, `IF-DDM-MIR-006`) | `SWE3-DDM-002`: `Lock_Main10ms` state machine, debounce counters, plausibility truth table, stall/retry and NVM reconstruction (`REQ-DDM-LOCK-002`, `-017`) | `SWE4-DDM-004`: static debounce counters, fail-safe `DoorAjar = true`, dual-inverted enable, bounded drive timer, Dem report |
| `SWC-DDM-WIN` (`CH-ECU-DDM-003`) | `SYS1-DDM-001` / `SYS1-DDM-002`: one-touch/global close with anti-pinch below 100 N (`REQ-BODY-WIN-002`) | `SYS2-DDM-001`: allocate window control and non-bypassable local anti-pinch to WIN (`REQ-DDM-WIN-001`..`023`) | `HWE-DDM-002` / `HWE-DDM-003`: Hall A/B edge capture, window current ADC, H-bridge PWM with pull-downs (`IF-DDM-WIN-003`..`005`) | `SWE1-DDM-002`: arming, 1 ms hazard detection/reversal, Hall plausibility, learn, low-voltage and degraded mode (`REQ-DDM-WIN-004`..`010`, `-020`, `-021`) | `SWE2-DDM-001`: `Win_Ctrl1ms` in `MotorCtrl_1ms` ASIL B partition, RTE ports `ChildLockActive`, `FaultEvent` (`IF-DDM-WIN-004`, `IF-DDM-WIN-007`) | `SWE3-DDM-005`: fixed-point ripple/speed metric, static threshold table, reversal distance counter, I^2t thermal accumulator (`REQ-DDM-WIN-005`, `-006`, `-012`) | `SWE4-DDM-005`: static const current threshold, Hall speed-drop gate, bounded reversal, E2E gate, Dem report |
| `SWC-DDM-MIR` (`CH-ECU-DDM-004`) | `SYS1-DDM-001`: adjustment, fold/auto-fold, heater and visible fail-safe position (`REQ-BODY-MIR-001`..`004`) | `SYS2-DDM-001`: allocate mirror functions and QM partition to MIR (`REQ-DDM-MIR-001`..`015`) | `HWE-DDM-002` / `HWE-DDM-003`: position potentiometers, X/Y/fold H-bridges, heater MOSFET and current sense (`IF-DDM-MIR-002`..`004`) | `SWE1-DDM-003`: E2E validation, 10 s fold end stop, stall current for 50 ms and max two retries, heater 15 min cap (`REQ-DDM-MIR-004`, `-007`, `-009`) | `SWE2-DDM-001`: `Mir_Ctrl1ms` in QM partition, RTE ports `LockState`, `FaultEvent`, `RoutineRequest` (`IF-DDM-MIR-006`, `IF-DDM-DIAG-004`) | `SWE3-DDM-006`: median position filter, fold/unfold state machine, retry counter, NVM fold persistence (`REQ-DDM-MIR-003`, `-005`, `-015`) | `SWE4-DDM-006`: static stall current threshold, bounded retry loop, speed/supply precondition, dual-inverted enable, Dem report |
| `SWC-DDM-DIAG` (`CH-ECU-DDM-005`) | `SYS1-DDM-002`: diagnosability and safe-state supervision across door, window and mirror (`REQ-BODY-SYS-013`) | `SYS2-DDM-001` / `SYS2-DDM-002`: allocate UDSonLIN, DTC memory, fault collection and EOL to DIAG (`REQ-DDM-DIAG-001`..`020`) | `HWE-DDM-001` / `HWE-DDM-004`: LIN transceivers, SBC watchdog, NVM and ADC reference self-test (`IF-DDM-DIAG-001`, `IF-DDM-DIAG-006`) | `SWE1-DDM-003`: session/S3/SecurityAccess, 100 ms fault debounce, `U0140-87` communication loss, byte-bound routines (`REQ-DDM-DIAG-007`, `-009`, `-013`, `-017`) | `SWE2-DDM-001`: `Diag_Main100ms`, Dcm/Dem/NvM BSW, RTE ports `FaultEvent`, `DiagSession`, `RoutineRequest` (`IF-DDM-DIAG-002`..`005`) | `SWE3-DDM-007`: service dispatch table, double-buffered DTC memory, aging/healing counters, abort conditions (`REQ-DDM-DIAG-008`, `-012`, `-020`) | `SWE4-DDM-007`: static DTC table, bounded transport reassembly, NVM CRC check, no dynamic buffers, Dem status updates |

## Vehicle-to-Stack Context Diagram

Cites `DOM-DDM-001`..`DOM-DDM-004`, `SYS1-DDM-001`, `SYS2-DDM-001`, `SWE2-DDM-001`, `SWE3-DDM-001`, `SWE4-DDM-001` and canonical anchors `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-002`, `REQ-BODY-MIR-001`, `REQ-DDM-LOCK-011`, `REQ-DDM-WIN-005`, `REQ-DDM-MIR-005`, `REQ-DDM-DIAG-017`.

```mermaid
flowchart TD
    DRV["Vehicle / Driver"] --> DOM["Body domain intent: door lock, anti-pinch, mirror, diagnostics"]
    DOM --> BCM["BCM / Gateway - CAN FD and Ethernet"]
    BCM -->|"Body LIN 2.2A frames 0x20 to 0x25 and 0x3C / 0x3D"| ECU["ECU-BODY-DDM - hardware and software"]
    subgraph ECU["ECU-BODY-DDM"]
        HWE["MCU, SBC, H-bridges, current sense, LIN transceivers"]
        RTE["AUTOSAR Classic RTE / VFB"]
        LCK["SWC-DDM-LOCK"]
        WIN["SWC-DDM-WIN"]
        MIR["SWC-DDM-MIR"]
        DAG["SWC-DDM-DIAG"]
        MOD["Runnables: latch debounce, anti-pinch, fold control, UDS"]
        HWE --> RTE
        RTE --> LCK
        RTE --> WIN
        RTE --> MIR
        RTE --> DAG
        LCK --> MOD
        WIN --> MOD
        MIR --> MOD
        DAG --> MOD
    end
    BCM --> RTE
    MOD --> CODE["SWE.4 MISRA C 2025 guards: dual-inverted enable, E2E, Dem"]
```

## System Architecture Diagram

Cites `SYS2-DDM-002`, `HWE-DDM-001`..`HWE-DDM-004`, `IF-DDM-001`..`IF-DDM-003` and canonical anchors `REQ-BODY-DOOR-009`, `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-020`, `IF-DDM-WIN-005`, `IF-DDM-DIAG-001`. CAN FD terminates at the BCM/gateway in this illustrative LIN-slave allocation; reconciling it with the CAN FD signals described on the body function page is an open item in [README.md](README.md) section 9.

```mermaid
flowchart LR
    CAN["CAN FD backbone - vehicle speed, power mode, diagnostics"]
    GW["Gateway / BCM - LIN master, authentication and security owner"]
    CAN --- GW
    GW ---|"Body LIN 2.2A 19.2 kbit/s illustrative - DDM is slave"| BUSB["Body LIN bus"]
    BUSB --- DDM
    subgraph DDM["ECU-BODY-DDM"]
        KL30["KL30 and GND - 9 V to 16 V operating window illustrative"]
        SBC["SBC - wake logic, window watchdog, brown-out"]
        MCU["MCU - Cortex-M4F class illustrative, MPU safety partitions"]
        LINB["Body LIN slave transceiver"]
        LINM["Private LIN master transceiver"]
        HBL["Lock H-bridge and relays plus current sense"]
        HBW["Window H-bridge 20 kHz PWM plus current sense"]
        HBM["Mirror X Y fold H-bridges and heater MOSFET"]
        MCU --> HBL
        MCU --> HBW
        MCU --> HBM
    end
    BUSB --- LINB
    LINB --- MCU
    KL30 --- SBC
    SBC --- MCU
    MCU --- LINM
    LINM ---|"Private LIN frames 0x30 to 0x35 illustrative"| PLIN["Private LIN sub-bus"]
    PLIN --- NODE["Smart motor nodes, latch switch node, switch panel"]
    LAT["Latch switches and handle switches"] ---|"Hardwired 10 ms poll illustrative"| MCU
    HAL["Window Hall A B and current sense"] ---|"Hardwired edge interrupt and 1 ms ADC illustrative"| MCU
    POT["Mirror position potentiometers"] ---|"Hardwired ADC 10 ms illustrative"| MCU
    HBL --- LACT["Lock actuator"]
    HBW --- WACT["Window motor"]
    HBM --- MACT["Mirror fold motors and heater grid"]
    MCU ---|"Hardware pull-downs and outputs off on reset"| SAFE["Safe-state path"]
```

## Functional and Algorithmic Flow Diagram

Cites `ALG-DDM-001`..`ALG-DDM-008`, `SF-DDM-003`, `SF-DDM-005` and canonical anchors `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-012`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-MIR-009`, `REQ-BODY-WIN-002`.

```mermaid
flowchart TD
    START["Wake or command reception"] --> E2E{"E2E CRC, counter and freshness valid"}
    E2E -->|"no"| HOLD["Hold last state, no new drive, Dem U0140-type"]
    E2E -->|"yes"| DEB{"Latch debounce 20 ms stable and plausibility OK"}
    DEB -->|"bounce over 100 ms or impossible combination"| AJAR["Fail-safe DoorAjar true and LatchFault"]
    DEB -->|"yes"| VETO{"FULLY_LATCHED and handle released"}
    VETO -->|"no"| VETO_OUT["VETO_AJAR or VETO_HANDLE, lock drive inhibited"]
    VETO -->|"yes"| LOCKDRV["Bounded lock drive up to 350 ms with stall current check"]
    LOCKDRV --> STALL{"Current above stall threshold"}
    STALL -->|"yes"| OFF["Outputs off within 20 ms, one retry, fault event"]
    STALL -->|"no"| OK["Report LockResult OK with E2E status"]
    E2E -->|"window command"| ARM{"PosValid, self-test and supply 9 V to 16 V OK"}
    ARM -->|"no"| NOAUTO["Auto-up inhibited, manual only where regulated"]
    ARM -->|"yes"| PINCH{"1 ms current threshold and Hall speed-ripple exceeded"}
    PINCH -->|"yes"| REV["Drive off then reverse, reopen per FMVSS 118 S5.2"]
    PINCH -->|"no"| UP["Continue supervised auto-up"]
    E2E -->|"mirror command"| FOLD{"Speed below 5 km/h, supply valid, obstacle clear"}
    FOLD -->|"stall current over threshold for 50 ms"| MSAFE["Stop axis, max 2 retries, keep visible position"]
    FOLD -->|"yes"| MDRV["Fold or unfold to end stop within 10 s"]
    HOLD --> DEM["Dem_SetEventStatus and DTC snapshot"]
    AJAR --> DEM
    OFF --> DEM
    MSAFE --> DEM
```

## Interaction Sequence Diagram

Cites `SYS2-DDM-001`, `SWE2-DDM-001`, `IF-DDM-001`, `IF-DDM-002`, `SF-DDM-004` and canonical anchors `REQ-BODY-DOOR-014`, `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-012`, `REQ-DDM-DIAG-017`, `SCN-DDM-LOCK-008`. Fault injection covers wake with latch contact bounce and recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant BCM as BCM LIN Master
    participant LIN as Body LIN 2.2A
    participant ECU as ECU-BODY-DDM
    participant RTE as AUTOSAR RTE
    participant LCK as SWC-DDM-LOCK
    participant WIN as SWC-DDM-WIN
    participant MIR as SWC-DDM-MIR
    participant DIAG as SWC-DDM-DIAG
    participant DEM as Dem / Tester

    DRV->>BCM: Walk-away lock request and key authentication
    BCM->>LIN: Wake-up pulse 250 us to 5 ms illustrative
    LIN->>ECU: Wake qualified for 10 ms illustrative
    ECU->>RTE: Startup self-test and NVM state reconstruction
    RTE->>LCK: Read debounced latch switches
    Note over LCK: Fault injection - latch contact bounce over 100 ms illustrative
    LCK->>LCK: 10 ms samples fail 20 ms stability
    LCK->>DIAG: FaultEvent LatchFault and fail-safe DoorAjar true
    DIAG->>DEM: Dem_SetEventStatus B1A11-62 illustrative
    BCM->>LIN: DDM_LockCmd frame 0x20 WalkAwayLockReq counter n CRC
    LIN->>RTE: Rx indication and E2E Profile 1 check
    RTE->>LCK: Valid fresh command delivered
    LCK-->>BCM: LockResult VETO_AJAR in DDM_DoorStatus frame 0x21
    Note over DRV,BCM: Recovery - latch stable 20 ms after 500 ms illustrative
    LCK->>LCK: Classify FULLY_LATCHED
    BCM->>LIN: DDM_LockCmd frame 0x20 counter n+1 CRC
    LIN->>RTE: Rx indication and E2E check
    RTE->>LCK: Valid fresh command delivered
    LCK->>ECU: Drive lock actuator up to 350 ms with current supervision
    LCK-->>BCM: LockState LOCKED and LockResult OK in two consecutive frames
    RTE->>MIR: LockState LOCKED rising edge
    MIR->>ECU: Auto-fold mirrors if speed below 5 km/h illustrative
    RTE->>WIN: Supply and command status for anti-pinch supervision
    DIAG->>DEM: Heal latch DTC after fault-free cycles
```

## SWC and Software Architecture Diagram

Cites `SWE2-DDM-001`, `SWE3-DDM-001`, `SWE3-DDM-002` and canonical anchors `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG`, `IF-DDM-WIN-007`, `IF-DDM-MIR-006`, `IF-DDM-DIAG-002`, `REQ-BODY-SYS-026`.

```mermaid
flowchart TD
    subgraph APP["Application SWCs - AUTOSAR Classic"]
        LCK["SWC-DDM-LOCK - latch debounce, lock, deadlock, child lock, walk-away veto"]
        WIN["SWC-DDM-WIN - window control and anti-pinch 1 ms loop"]
        MIR["SWC-DDM-MIR - mirror adjust, fold, heater, memory"]
        DIAG["SWC-DDM-DIAG - UDS, DTC, EOL routines"]
        LCK -->|"LockState and ChildLockActive"| MIR
        LCK -->|"ChildLockActive"| WIN
        LCK -->|"FaultEvent"| DIAG
        WIN -->|"FaultEvent and AntiPinchEvent"| DIAG
        MIR -->|"FaultEvent"| DIAG
        DIAG -->|"DiagSession and ActuatorOverrideAllowed"| WIN
        DIAG -->|"RoutineRequest"| LCK
        DIAG -->|"RoutineRequest"| MIR
    end
    subgraph RTE["AUTOSAR RTE and VFB - static ports and runnables"]
        PORTS["Rte_Read and Rte_Write sender-receiver ports"]
        RUNN["Runnables in 1 ms, 10 ms, 20 ms, 50 ms, 100 ms tasks"]
        PORTS --> RUNN
    end
    subgraph BSW["BSW"]
        COM["Com, LinIf, LinTp, E2E Profile 1"]
        DCM["Dcm, Dem, NvM, WdgM, EcuM"]
        IO["IoHwAb, ADC, PWM, DIO, Input Capture"]
    end
    MCAL["MCAL and MCU - MPU ASIL B, ASIL A and QM partitions"]
    LCK --> PORTS
    WIN --> PORTS
    MIR --> PORTS
    DIAG --> PORTS
    RUNN --> COM
    RUNN --> DCM
    RUNN --> IO
    COM --> MCAL
    DCM --> MCAL
    IO --> MCAL
```

## State Flow and State Machine

Cites `SWE3-DDM-001`, `SWE3-DDM-002`, `SF-DDM-003`, `SF-DDM-005` and canonical anchors `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-012`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-018`, `REQ-DDM-MIR-009`, `REQ-DDM-MIR-015`. This integrated door-module view combines the LATCH/LOCK, WINDOW and MIRROR sub-states with diagnostic and sleep states; all timing values are illustrative.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> SELF_TEST: power_on_reset
    SELF_TEST --> SAFE_STATE: self_test_failed
    SELF_TEST --> SWITCH_QUALIFY: self_test_passed
    SWITCH_QUALIFY --> DEBOUNCE: switch_edge
    DEBOUNCE --> SWITCH_QUALIFY: stable_20_ms
    DEBOUNCE --> SAFE_STATE: bounce_over_100_ms
    SWITCH_QUALIFY --> AJAR: latch_not_fully_closed
    SWITCH_QUALIFY --> UNLOCKED: closed_and_unlocked
    AJAR --> UNLOCKED: all_latches_closed
    UNLOCKED --> LOCKING: valid_lock_or_walk_away
    LOCKING --> LOCKED: end_of_travel_current
    LOCKING --> UNLOCKED: stall_or_retry_failed
    LOCKED --> UNLOCKING: valid_unlock_or_mechanical_release
    UNLOCKING --> UNLOCKED: end_of_travel_current
    LOCKED --> DEADLOCKING: deadlock_preconditions_met
    DEADLOCKING --> DEADLOCKED: drive_complete
    DEADLOCKING --> LOCKED: ajar_or_speed_veto
    DEADLOCKED --> UNLOCKING: valid_unlock
    LOCKED --> WINDOW_IDLE: window_armed
    WINDOW_IDLE --> WINDOW_AUTO_UP: auto_up_armed
    WINDOW_AUTO_UP --> WINDOW_REVERSING: pinch_hazard_detected
    WINDOW_REVERSING --> WINDOW_IDLE: required_reopen_distance
    WINDOW_IDLE --> SAFE_STATE: hall_or_current_fault
    LOCKED --> MIRROR_UNFOLDED: unlock_or_manual_unfold
    MIRROR_UNFOLDED --> MIRROR_FOLD: auto_fold_on_lock
    MIRROR_FOLD --> MIRROR_UNFOLDED: end_stop_reached
    MIRROR_FOLD --> SAFE_STATE: fold_obstacle_or_stall
    SAFE_STATE --> SWITCH_QUALIFY: fault_healed_and_self_test_passed
    SAFE_STATE --> DIAG: diagnostic_session_active
    DIAG --> SWITCH_QUALIFY: routine_aborted_or_s3_timeout
    UNLOCKED --> SLEEP_PREP: go_to_sleep_or_bus_idle
    LOCKED --> SLEEP_PREP: go_to_sleep_or_bus_idle
    SLEEP_PREP --> SLEEP: nvm_flush_and_drives_off
    SLEEP --> INIT: lin_or_latch_wake
```

## Module Design and Code-Level Design

**SWE.3 module contract (cites `SWE3-DDM-001`, `SWE3-DDM-002`, `SWE4-DDM-001` and canonical anchors `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-002`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-MIR-009`, `REQ-DDM-DIAG-007`):**

| Module / runnable | Task and period (illustrative) | Ports | Internal static data | Return codes / error handling |
|---|---|---|---|---|
| `Ddm_LockDebounce_Check` in `SWC-DDM-LOCK` | `App_10ms`, 10 ms, WCET <= 200 us | `Rte_Read_PrimaryLatch`, `Rte_Read_SecondaryLatch`, `Rte_Read_AjarSwitch`, `Rte_Read_HandleRelease`, `Rte_Write_LatchState`, `Rte_Write_DoorAjar` | `u16_LatchStableCnt`, `u16_LatchBounceCnt`, `u8_LatchDebounced`, 3 x switch last-valid snapshots (< 256 bytes total) | `DDM_E_OK`, `DDM_E_PLAUS`; on bounce > 100 ms or impossible combination keep last valid state, report `DoorAjar = true` + `LatchFault`, `Dem_SetEventStatus(DDM_DEM_LATCH_PLAUS, DEM_EVENT_STATUS_FAILED)` |
| `Ddm_AntiPinch_Check` in `SWC-DDM-WIN` | `MotorCtrl_1ms`, 1 ms, WCET <= 250 us | `Rte_Read_WinMotorCurrent`, `Rte_Read_HallA`, `Rte_Read_HallB`, `Rte_Read_PosValid`, `Rte_Read_AntiPinchSelfTestOk`, `Rte_Write_WinMotorDrive`, `Rte_Write_AntiPinchEvent` | `u16_FilteredCurrent`, `u16_HallPeriodTicks`, `u16_RippleMetric`, `u16_WinStallCnt`, static const calibration table by position/voltage/temperature (< 512 bytes total) | `DDM_E_OK`, `DDM_E_E2E`, `DDM_E_PLAUS`, `DDM_E_STALL`; on hazard dual-inverted enable OFF then reverse drive; on sensing fault auto-up inhibited + Dem report |
| `Ddm_MirrorFold_Check` in `SWC-DDM-MIR` | `MotorCtrl_1ms`, 1 ms, WCET <= 150 us per axis | `Rte_Read_LockState`, `Rte_Read_LockStateValid`, `Rte_Read_VehicleSpeed`, `Rte_Read_MirrorCurrent`, `Rte_Write_FoldState`, `Rte_Write_MirrorDrive` | `u16_MirStallCnt`, `u8_MirRetryCnt`, `u16_FoldElapsedMs`, `u8_MirDriveEnable`/`u8_MirDriveEnableInv` (< 384 bytes total) | `DDM_E_OK`, `DDM_E_SUPPLY`, `DDM_E_STALL`, `DDM_E_TIMEOUT`; after 2 retries stop affected axis, keep visible position, inhibit auto-fold, Dem report |
| `Ddm_DiagFault_Task` in `SWC-DDM-DIAG` | `Diag_100ms`, 100 ms + event, WCET <= 300 us | `Rte_Read_FaultEvent`, `Rte_Read_CommAliveStatus`, `Rte_Write_DiagSession`, `Rte_Write_ActuatorOverrideAllowed`, `Rte_Write_RoutineRequest`, `Dem_SetEventStatus` | Static DTC record array, double-buffered CRC-protected NVM images, `u16_CommLossTimer`, `u8_SecurityAttempts` | `DDM_E_OK`, `DDM_E_TIMEOUT`, `DDM_E_PLAUS`; NVM CRC failure blocks coding use and reports internal-fault DTC |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative thresholds and DTC IDs):**

```c
#include "Ddm_Types.h"
#include "Dem.h"
#include "Rte_Ddm.h"

#define DDM_ENABLE_ACTIVE        (0xA5U)
#define DDM_ENABLE_INACTIVE      (0x5AU)
#define DDM_LATCH_STABLE_TICKS   (2U)    /* 20 ms at 10 ms task, illustrative */
#define DDM_BOUNCE_FAULT_TICKS   (10U)   /* 100 ms at 10 ms task, illustrative */
#define DDM_LOCK_STALL_TICKS     (5U)    /* 5 ms at 1 ms task, illustrative */
#define DDM_LOCK_MAX_MS          (350U)  /* illustrative */
#define DDM_MIR_STALL_MS         (50U)   /* illustrative */
#define DDM_MIR_MAX_RETRIES      (2U)    /* illustrative */
#define DDM_WIN_CURRENT_LIMIT_M  (1800U) /* scaled current threshold, illustrative */
#define DDM_WIN_REVERSE_MS       (50U)   /* design target, illustrative */
#define DDM_SPEED_VETO_KPH       (5U)    /* illustrative */

/* Static allocation only; no malloc; explicit initialisation */
static uint16 u16_LatchStableCnt = 0U;
static uint16 u16_LatchBounceCnt = 0U;
static uint8  u8_LatchDebounced = DDM_LATCH_UNKNOWN;
static uint16 u16_LockStallCnt = 0U;
static uint16 u16_WinStallCnt = 0U;
static uint16 u16_MirStallCnt = 0U;
static uint8  u8_MirRetryCnt = 0U;
static uint8  u8_DriveEnable = DDM_ENABLE_INACTIVE;
static uint8  u8_DriveEnableInv = (uint8)(~DDM_ENABLE_INACTIVE);

static boolean Ddm_DriveEnableValid(void)
{
    return ((u8_DriveEnable == DDM_ENABLE_ACTIVE) &&
            (u8_DriveEnableInv == (uint8)(~DDM_ENABLE_ACTIVE)));
}

static void Ddm_DisableAllDrives(void)
{
    u8_DriveEnable = DDM_ENABLE_INACTIVE;
    u8_DriveEnableInv = (uint8)(~DDM_ENABLE_INACTIVE);
}

/* LOCK: debounce and plausibility, SWE.4 guard for REQ-DDM-LOCK-001 and -002 */
static uint8 Ddm_LatchClassify(uint8 u8_Pri, uint8 u8_Sec, uint8 u8_Ajar)
{
    uint8 u8_Result = DDM_LATCH_IMPOSSIBLE;

    if ((u8_Ajar == 0U) && (u8_Pri == 1U) && (u8_Sec == 1U))
    {
        u8_Result = DDM_LATCH_FULLY_LATCHED;
    }
    else if ((u8_Ajar == 1U) && (u8_Pri == 0U) && (u8_Sec == 1U))
    {
        u8_Result = DDM_LATCH_PRIMARY_LATCHED;
    }
    else if (u8_Ajar == 1U)
    {
        u8_Result = DDM_LATCH_AJAR;
    }
    else
    {
        u8_Result = DDM_LATCH_IMPOSSIBLE;
    }
    return u8_Result;
}

static uint8 Ddm_LockDebounce_Check(uint8 u8_Pri, uint8 u8_Sec, uint8 u8_Ajar,
                                    uint8 u8_HandlePulled, boolean b_CmdE2EValid)
{
    uint8 u8_Candidate = Ddm_LatchClassify(u8_Pri, u8_Sec, u8_Ajar);
    uint8 u8_Result = DDM_E_OK;

    if ((u8_Candidate == DDM_LATCH_IMPOSSIBLE) ||
        (u16_LatchBounceCnt >= DDM_BOUNCE_FAULT_TICKS))
    {
        /* Fail-safe: never report closed on implausible or bouncing switches */
        (void)Rte_Write_DoorAjar(true);
        (void)Dem_SetEventStatus(DDM_DEM_LATCH_PLAUS, DEM_EVENT_STATUS_FAILED);
        Ddm_DisableAllDrives();
        u8_Result = DDM_E_PLAUS;
    }
    else
    {
        if ((u8_Candidate == u8_LatchDebounced) &&
            (u16_LatchStableCnt < DDM_LATCH_STABLE_TICKS))
        {
            u16_LatchStableCnt++;
            u16_LatchBounceCnt = 0U;
        }
        else if (u8_Candidate != u8_LatchDebounced)
        {
            u16_LatchStableCnt = 0U;
            u16_LatchBounceCnt++;
        }
        else
        {
            u16_LatchBounceCnt = 0U;
        }

        if ((u16_LatchStableCnt >= DDM_LATCH_STABLE_TICKS) &&
            (u16_LatchBounceCnt == 0U))
        {
            u8_LatchDebounced = u8_Candidate;
            (void)Rte_Write_LatchState(u8_LatchDebounced);
            (void)Rte_Write_DoorAjar(u8_LatchDebounced != DDM_LATCH_FULLY_LATCHED);
        }

        /* Local anti-lock-in veto is safety, not authentication */
        if (b_CmdE2EValid && (u8_LatchDebounced == DDM_LATCH_FULLY_LATCHED) &&
            (u8_HandlePulled == 0U) && Ddm_DriveEnableValid())
        {
            (void)Rte_Write_LockDrive(DDM_DRIVE_LOCK);
        }
        else
        {
            Ddm_DisableAllDrives();
            (void)Rte_Write_LockResult(DDM_LOCK_VETO_AJAR);
        }
    }
    return u8_Result;
}

/* WIN: 1 ms anti-pinch current threshold and Hall speed-drop guard */
static uint8 Ddm_AntiPinch_Check(uint16 u16_CurrentM, uint16 u16_HallSpeed,
                                 boolean b_PosValid, boolean b_SelfTestOk,
                                 boolean b_CmdE2EValid, boolean b_AutoUpActive)
{
    uint8 u8_Result = DDM_E_OK;
    static const uint16 au16_CurrentLimit[2] = {
        DDM_WIN_CURRENT_LIMIT_M, (uint16)(DDM_WIN_CURRENT_LIMIT_M + 200U)
    };
    uint16 u16_Limit = au16_CurrentLimit[0];

    if ((!b_PosValid) || (!b_SelfTestOk) || (!b_CmdE2EValid))
    {
        Ddm_DisableAllDrives();
        (void)Rte_Write_AntiPinchAvailable(false);
        (void)Dem_SetEventStatus(DDM_DEM_AP_SENSING, DEM_EVENT_STATUS_FAILED);
        u8_Result = DDM_E_PLAUS;
    }
    else if (b_AutoUpActive && Ddm_DriveEnableValid())
    {
        if (u16_CurrentM >= (u16_Limit + 200U))
        {
            u16_WinStallCnt++;
        }
        else
        {
            u16_WinStallCnt = 0U;
        }

        /* Calibrated current threshold plus Hall speed drop indicates pinch */
        if ((u16_CurrentM > u16_Limit) && (u16_HallSpeed < DDM_HALL_MIN_SPEED))
        {
            Ddm_DisableAllDrives(); /* up drive off before reverse */
            (void)Rte_Write_WinMotorDrive(DDM_DRIVE_REVERSE_DOWN);
            (void)Rte_Write_AntiPinchEvent(true);
            u8_Result = DDM_E_STALL;
        }
        else if (u16_WinStallCnt >= DDM_LOCK_STALL_TICKS)
        {
            Ddm_DisableAllDrives();
            (void)Dem_SetEventStatus(DDM_DEM_WIN_STALL, DEM_EVENT_STATUS_FAILED);
            u8_Result = DDM_E_STALL;
        }
        else
        {
            u8_Result = DDM_E_OK;
        }
    }
    else
    {
        Ddm_DisableAllDrives();
    }
    return u8_Result;
}

/* MIR: fold obstacle and stall protection with bounded retry */
static uint8 Ddm_MirrorFold_Check(uint16 u16_CurrentM, uint16 u16_SpeedKph,
                                  boolean b_SupplyValid, boolean b_FoldRequest)
{
    uint8 u8_Result = DDM_E_OK;

    if ((!b_SupplyValid) || (u16_SpeedKph >= DDM_SPEED_VETO_KPH) || (!b_FoldRequest))
    {
        Ddm_DisableAllDrives();
        (void)Rte_Write_FoldState(DDM_FOLD_UNFOLDED);
        u8_Result = DDM_E_SUPPLY;
    }
    else if (u16_CurrentM >= DDM_MIR_STALL_CURRENT_M)
    {
        u16_MirStallCnt++;
        if (u16_MirStallCnt >= DDM_MIR_STALL_MS)
        {
            Ddm_DisableAllDrives();
            if (u8_MirRetryCnt < DDM_MIR_MAX_RETRIES)
            {
                u8_MirRetryCnt++;
                u16_MirStallCnt = 0U;
            }
            else
            {
                (void)Rte_Write_FoldState(DDM_FOLD_FAULT);
                (void)Dem_SetEventStatus(DDM_DEM_MIR_FOLD_STALL, DEM_EVENT_STATUS_FAILED);
                u8_Result = DDM_E_STALL;
            }
        }
    }
    else
    {
        u16_MirStallCnt = 0U;
        if (Ddm_DriveEnableValid())
        {
            (void)Rte_Write_MirrorDrive(DDM_DRIVE_FOLD);
        }
        else
        {
            Ddm_DisableAllDrives();
            u8_Result = DDM_E_PLAUS;
        }
    }
    return u8_Result;
}
```

Static-analysis notes: all counters and lookup tables are file-scope static or `static const`; no heap or recursion; every `if` has braces and an explicit `else`; casts of complemented `uint8` values are explicit; E2E validity, `PosValid`, self-test and dual-inverted drive enable are checked before any actuator command; confirmed faults call `Dem_SetEventStatus` and leave outputs in the hardware pull-down safe state.

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| LIN 2.2A is single-master, single-wire, up to 16 slaves, 8-byte frames and at most 20 kbit/s; master sends Go-to-Sleep in `0x3C` (`00 FF ...`), slaves sleep after about 4 s idle and no later than 10 s, valid wake pulse 250 us to 5 ms | [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) | Standard / Verified; 19.2 kbit/s and 10 ms schedule tick are (illustrative) |
| Power-window closing shall stop and reverse before squeezing force reaches 100 N and reopen to the required position; FMVSS No. 118 S5.2 allows fully open, at least 125 mm more open or 200 mm rod release, UN R21 5.8.3.1.2 allows 50 mm | [49 CFR 571.118 - FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN Regulation No. 21 Rev.2 Amd.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) | Standard / Verified; 100 N is normative, all software thresholds are (illustrative) |
| Motor-current ripple combined with Hall speed monitoring is a standard anti-pinch sensing approach | [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) | Vendor claim; specific current limits in the C snippet are (illustrative) |
| UDSonLIN uses LIN master request frame `0x3C` and slave response `0x3D` with NAD; ISO 14229-1 defaults are P2Server_max 50 ms, P2*Server_max 5000 ms after NRC `0x78`, S3Server 5000 ms | [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [py-uds - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) | Standard; NAD `0x21` and diagnostic DTC numbers are (illustrative) |
| AUTOSAR Classic layers (RTE, VFB, BSW, MCAL) and E2E profiles add CRC, alive counter, Data ID and timeout supervision for safety-related signals | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [AUTOSAR FO E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | Standard / Verified; E2E Profile 1 on 8-byte LIN frames is (illustrative) |
| ASPICE 4.1 defines SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4; this repository's SWE.3 = module design and SWE.4 = code-level design is a documented convention | [Automotive SPICE 4.1](https://www.automotivespice.com/); [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Standard / Verified |
| ISO 26262:2018 HARA -> Safety Goal -> TSR -> SSR -> safety mechanism -> defensive code, with freedom from interference and E2E checks; ISO 21448 covers SOTIF performance limitations | [ISO 26262:2018](https://www.iso.org/standard/68383.html); [ISO 21448:2022](https://www.iso.org/standard/26019.html) | Standard; ASIL B/A and all FTTI values are (illustrative, pending HARA) |
| ISO/SAE 21434 TARA and UN R155/R156 require cybersecurity and software-update management; ISO 24089 addresses software update engineering | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN R155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf); [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Standard / Verified |
| MISRA C:2025 and CERT C recommend static allocation, bounded loops, explicit initialisation and defensive guards for safety-related C units | [MISRA C:2025](https://www.misra.org.uk/); [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) | Standard / Verified; C snippet constants are (illustrative) |
| CAN FD is standardised in ISO 11898-1 and the DDM body-domain CAN FD versus LIN-slave allocation is an unresolved open item | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [Bosch CAN FD overview](https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/); [README.md](README.md) section 9 | Standard / Verified; bus allocation is (assumption) |
| `U0140` is the generic lost-communication-with-BCM DTC stored by receiving nodes | [OBD-Codes.com - U0140](https://www.obd-codes.com/u0140); [RepairPal - U0140](https://repairpal.com/OBD-II-Code-U0140-lost-communication-with-body-control-module); [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md) | Reference / Verified; `U0140-87` suffix is (illustrative) |

## References

1. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25, Standard.
2. [ISO 26262:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25, Standard.
3. [ISO 21448:2022](https://www.iso.org/standard/26019.html) - accessed 2026-12-25, Standard.
4. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25, Standard.
5. [MISRA C:2025](https://www.misra.org.uk/) and [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard) - accessed 2026-12-26, Standard.
6. [LIN Specification Package Revision 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25, Standard.
7. [Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - accessed 2026-12-25, Vendor claim.
8. [49 CFR 571.118 / FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118) and [UN Regulation No. 21 Rev.2 Amd.2](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf) - accessed 2026-12-25, Standard.
9. [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) and [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) - accessed 2026-12-25, Vendor claim.
10. [ISO 14229-1:2020](https://www.iso.org/standard/72439.html) and [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) - accessed 2026-12-25, Standard.
11. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR FO E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25, Standard.
12. [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) - accessed 2026-12-25, Standard.
13. [UN R155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf), [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) and [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25, Standard.
14. Internal canonical baselines: [README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md), [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md), [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md), [door-control.md](../../book/02-domains/body/03-functions/door-control.md), [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md), [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [uds-services.md](../../book/03-platform/diagnostics/uds-services.md), [dtc-and-dem.md](../../book/03-platform/diagnostics/dtc-and-dem.md), [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md), [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md), [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md), [PP-BODY-006](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md), [SOURCES.md](../../docs/reality-check/SOURCES.md) - accessed 2026-12-26, Verified internal baseline.
15. [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26, Standard (repository authoring rules).

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
