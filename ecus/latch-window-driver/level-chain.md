# Level Chain - Latch and Window Driver (Body / ECU-BODY-LWD)

**Status:** Draft (2026-12-26; illustrative values labelled; confirm against OEM HARA, LDF and project-specific architecture)
**Owner:** Body domain / `ECU-BODY-LWD` owner
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE.1 -> HWE.2 -> HWE.3 -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4
**Level-chain record IDs:** `CH-LWD-001` (domain and system), `CH-LWD-002` (functional and algorithmic), `CH-LWD-003` (non-functional), `CH-LWD-004` (interface), `CH-LWD-005` (safety), `CH-LWD-006` (hardware), `CH-LWD-007` (software), `CH-LWD-008` (security), `CH-LWD-009` (hardware and domain chain)
**Canonical anchors:** `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-012`..`-016`, `-020`, `-021`, `-024`..`-027`, `-029`, `PP-BODY-001`, `PP-BODY-003`, `PP-BODY-006`, `REQ-LWD-LATCH-001`..`016`, `REQ-LWD-WIN-001`..`020`, `REQ-LWD-DIAG-001`..`016`, `IF-LWD-LATCH-001`..`006`, `IF-LWD-WIN-001`..`008`, `IF-LWD-BUS-001`, `IF-LWD-BUS-002`, `IF-LWD-DIAG-001`..`006`, `SWC-LWD-LATCH`, `SWC-LWD-WIN`, `SWC-LWD-DIAG`
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C); FMVSS No. 118 S5.1/S5.2, UN Regulation No. 21 paragraph 5.8, LIN 2.2A, ISO 14229-1/-7, AUTOSAR Classic.

This document gives the unbroken vehicle-to-code chain for `ECU-BODY-LWD`, a door-local dual-actuator ECU hosting [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md), [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) and [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md). Operational states are SLEEP, WAKE_VALIDATE, STARTUP, RUN, DIAG, ACTIVE_MOTION, SAFE_STOP and SLEEP_PREP *(illustrative)*, with local latch veto, soft-close cinch and obstacle reversal, window one-touch with anti-pinch current-ripple and Hall-speed detection, travel learning, thermal/stall/low-voltage inhibits, and defined safe states on sensing, actuator, supply or communication faults ([README.md](README.md), [architecture.md](architecture.md), [working-concept.md](working-concept.md), [requirements-trace.md](requirements-trace.md)). The 100 N closing-force limit, the 4 mm to 200 mm zone and the 125 mm (FMVSS 118 S5.2) / 50 mm (UN R21 5.8.3.1.2) reopening distances are normative; LIN sleep/wake and UDS defaults are from the cited specifications. All ASIL assignments (ASIL B anti-pinch, ASIL A latch/ajar veto, QM policy and diagnostics), FTTI, debounce, current thresholds, frame IDs, DTC numbers and quiescent-current targets are *(illustrative)* or *(assumption)* pending the OEM HARA and bench calibration. Non-goals are key-fob authentication, vehicle-level walk-away policy, remote range checks, multi-window global-close arbitration, mirror functions and OTA campaign management, which remain with the BCM, `ECU-BODY-DDM` or gateway. Dominant degradation drivers are repeated wake from latch bounce (`PP-BODY-001`), false anti-pinch reversal with cold seals and low voltage (`PP-BODY-003`), and LIN sleep-current drain (`PP-BODY-006`).

> Every requirement group uses eight columns: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-LWD-001 | DOM | The body domain shall execute walk-away locking within 2 s after all key fobs leave the interior zone and all doors are closed, with the BCM owning authentication and vehicle policy and each door-local latch providing an anti-lock-in veto. | Separates vehicle authority from local latch truth and prevents locking an ajar door. | QM policy, ASIL A veto *(illustrative)* / Mandatory | `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-004`; `REQ-LWD-LATCH-005`; [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md) | HARA / vehicle test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| DOM-LWD-002 | DOM | Power-operated window closing shall stop and reverse before squeezing force reaches 100 N anywhere in the 4 mm to 200 mm opening zone and shall reopen to the regulated release distance (125 mm FMVSS 118 S5.2 or 50 mm UN R21 5.8.3.1.2). | Normative occupant-entrapment protection from FMVSS No. 118 S5.1/S5.2 and UN R21 5.8. | ASIL B *(illustrative)* / Mandatory | `REQ-BODY-WIN-002`; `REQ-LWD-WIN-007`..`010`; `PP-BODY-003` | Compliance rod test / homologation | `SCN-BODY-WIN-002` |
| DOM-LWD-003 | DOM | The body domain shall provide one-touch and global window closing with local anti-pinch, ventilation position, rear child lock that never overrides anti-pinch, and powered latch cinch with obstacle reversal while preserving the mechanical release path. | Vehicle-level comfort and child-safety intent allocated between BCM and door-local actuator. | ASIL B / ASIL A *(illustrative)* / High | `REQ-BODY-WIN-001`, `-003`, `-004`, `-005`; `REQ-BODY-DOOR-004`; `REQ-LWD-WIN-011`, `-012`, `-013`; `REQ-LWD-LATCH-006`..`009` | Vehicle test / inspection | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003`, `SCN-LWD-LATCH-005` |
| DOM-LWD-004 | DOM | The body domain shall bound parked quiescent current, qualify local wake sources, survive ISO 16750-2 supply transients, protect diagnostic access and support gateway-orchestrated software update (UN R155/R156, ISO/SAE 21434). | Cross-domain power, cyber and update constraints that the small ECU budget must satisfy. | QM / High | `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-014`, `-016`, `-030`; `PP-BODY-001`; `PP-BODY-006` | Parked-current test / security audit | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003`, `SCN-LWD-DIAG-006` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-LWD-001 | SWE.1 / SWE.3 | `SWC-LWD-LATCH` shall sample primary, secondary, ajar and handle contacts every 10 ms *(illustrative)* and accept a transition only after 80 ms stability *(illustrative, `PP-BODY-001`)* with secondary-channel agreement; contradiction beyond 100 ms *(illustrative)* shall set fail-safe `DoorAjar = true` and `LatchPlausFault`. | Prevents false ajar classification and repeated parked wake (`PP-BODY-001`). | ASIL A *(illustrative)* | `REQ-LWD-LATCH-001`..`003`; `REQ-BODY-DOOR-014`; `PP-BODY-001` | Unit test with bounce traces / HIL injection | `SCN-LWD-LATCH-001`, `-002`, `-003` |
| ALG-LWD-002 | SWE.1 / SWE.3 | On an E2E-valid fresh `WalkAwayLockReq`, `SWC-LWD-LATCH` shall veto with `VETO_AJAR` or `VETO_HANDLE` unless `LatchState = FULL_LATCH` and handle released; otherwise it shall bound cinch drive to 1.5 s *(illustrative)*, detect the end-of-travel current signature and confirm `LockResult` in two consecutive protected status frames. | Combines BCM authority with freshest local latch truth to prevent lock-in. | ASIL A veto / QM actuation *(illustrative)* | `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-004`..`007`, `-011`; `SCN-BODY-DOOR-022` | HIL walk-away test / E2E fault injection | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-LWD-LATCH-004`, `-006` |
| ALG-LWD-003 | SWE.1 / SWE.3 | `SWC-LWD-LATCH` shall drive cinch only in the half-latch zone with valid supply 9 V to 16 V *(illustrative)*, no handle pull or thermal inhibit, and shall reverse on a current-rise with falling-speed obstacle signature within a bounded retry count *(illustrative)*. | Prevents cinch motor overheating and striker entrapment. | ASIL A obstacle *(illustrative)* / QM comfort | `REQ-LWD-LATCH-006`..`008`, `-014`; `REQ-BODY-DOOR-004` | Motor bench / striker obstruction test | `SCN-LWD-LATCH-005`, `-007` |
| ALG-LWD-004 | SWE.1 / SWE.3 | `SWC-LWD-WIN` shall accept one-touch auto-up only after 300 ms *(illustrative)* switch qualification with `PosValid = true`, passed init/wake anti-pinch self-test, healthy Hall and current channels, no child-lock/thermal/fault inhibit and supply within 9 V to 16 V *(illustrative)*; it shall arbitrate STOP > active reversal > door-open abort > local switch > one-touch > global close. | Prevents unprotected closing; guarantees reversal is never cancelled by lower-priority commands. | ASIL B *(illustrative)* | `REQ-BODY-WIN-001`, `-003`; `REQ-LWD-WIN-001`..`003`, `-016`; `REQ-LWD-WIN-007` | HIL priority matrix / unit test | `SCN-LWD-WIN-001`, `-008`, `-009` |
| ALG-LWD-005 | SWE.1 / SWE.3 | `SWC-LWD-WIN` shall learn upper and lower stops by reduced-torque drives to end-stop current signature, store counts in CRC-protected double-buffered NVM and clear `PosValid` on battery disconnect, NVM CRC failure or Hall fault, inhibiting auto-up and global close until learning succeeds. | A trustworthy travel reference is a precondition for zone-gated anti-pinch and ventilation accuracy. | ASIL B / QM *(illustrative)* | `REQ-BODY-WIN-001`, `-004`, `-010`; `REQ-LWD-WIN-004`..`006`; `REQ-LWD-DIAG-008`, `-009` | Learn bench / battery-disconnect and NVM CRC test | `SCN-LWD-WIN-003`, `-004` |
| ALG-LWD-006 | SWE.1 / SWE.3 | In the 1 ms loop, `SWC-LWD-WIN` shall compute Hall-derived speed and a motor-current ripple energy metric and declare a pinch hazard when the speed-deceleration and ripple threshold compensated for position, estimated temperature and supply voltage is exceeded inside the 4 mm to 200 mm zone, switching the up drive off and commanding reversal within 100 ms *(illustrative)*. | Current-ripple plus Hall gating detects obstacles without a force sensor while keeping force below the normative 100 N; compensation addresses cold seal and low-voltage false reversal (`PP-BODY-003`). | ASIL B *(illustrative)*; 100 N normative | `REQ-BODY-WIN-002`; `REQ-LWD-WIN-007`..`009`; `PP-BODY-003` | SIL with recorded traces / cold and low-voltage rod tests | `SCN-BODY-WIN-002`, `SCN-LWD-WIN-005`, `-006` |
| ALG-LWD-007 | SWE.1 / SWE.3 | On pinch hazard, `SWC-LWD-WIN` shall reopen to at least the closing-initiation position, at least 125 mm more open under FMVSS 118 S5.2 or at least 50 mm more open under UN R21 5.8.3.1.2, capped by lower-stop stall detection, and report `AntiPinchEvent` and freeze-frame data; no closing path including UDS IO control shall bypass anti-pinch. | Satisfies market-specific regulatory release obligations and closes diagnostic bypass. | ASIL B *(illustrative)*; reopening normative | `REQ-BODY-WIN-002`, `-003`; `REQ-LWD-WIN-010`, `-011`, `-019`, `-020` | Compliance rod test / diagnostic negative test | `SCN-LWD-WIN-005`, `-006`, `-007` |
| ALG-LWD-008 | SWE.1 / SWE.3 | `SWC-LWD-DIAG` shall debounce stall, overcurrent, open/short, Hall and communication faults for 100 ms *(illustrative)*, store CRC-protected double-buffered DTC status/counters/freeze frames, heal after fault-free cycles *(illustrative)*, enforce SecurityAccess lockout and gate `SleepReady` on drives off, NVM flush and bus sleep. | Gives deterministic service visibility and protects parked battery and diagnostic surface (`PP-BODY-001`, `PP-BODY-006`). | QM / High | `REQ-LWD-DIAG-001`..`014`; `REQ-BODY-WIN-008`; `REQ-BODY-SYS-013`, `-020` | SIL / HIL fault injection / UDS conformance | `SCN-LWD-DIAG-001`..`006` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-LWD-001 | SYS.2 / SWE.3 | Timing targets *(illustrative)*: pinch-detection-to-reverse command <= 100 ms (50 ms design target), Hall/motor fault stop <= 100 ms, latch command timeout 100 ms, window command timeout 300 ms, latch qualification <= 150 ms, cinch bound 1.5 s and walk-away local confirmation inside the 2 s vehicle budget. | Bounds entrapment exposure and stale-command risk at ECU and SWC level. | ASIL B / ASIL A *(illustrative)* / High | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`, `-007`, `-009`; `REQ-LWD-LATCH-002`, `-007`, `-012`; `REQ-LWD-WIN-009`, `-015`, `-017` | Timing analysis / HIL fault injection | `SCN-BODY-WIN-002`, `SCN-BODY-DOOR-021`, `SCN-LWD-DIAG-003` |
| NFR-LWD-002 | SWE.2 / SWE.3 | Resource budgets *(illustrative)*: `MotorCtrl_1ms` WCET <= 250 us, `HallCapture_ISR` <= 5 us, `App_10ms` <= 300 us, `Com_20ms` <= 300 us, `Diag_Main100ms` <= 300 us; static allocation only with no heap; latch state < 256 bytes, window state < 512 bytes, diagnostic pool < 2 KB; 40 to 60 KB RAM and 300 to 500 KB flash on `LWD-SC`. | Guarantees bounded execution and MISRA C:2025 static-memory discipline. | QM / High | `SWC-LWD-LATCH`; `SWC-LWD-WIN`; `SWC-LWD-DIAG`; `REQ-BODY-SYS-027`; [architecture.md](architecture.md) | WCET measurement / static analysis | `SCN-LWD-DIAG-005` |
| NFR-LWD-003 | SYS.2 / SWE.1 | Sleep current target 120 uA at 13.5 V and 23 degC *(illustrative, assumption)*; all drives off before NVM flush; LIN Go-to-Sleep handling per LIN 2.2A (about 4 s bus idle, no later than 10 s) and CAN NM bus-sleep in `LWD-CAN`; no motion after wake without a new validated command. | Prevents parked battery drain (`PP-BODY-001`, `PP-BODY-006`) and surprise actuation across power transitions. | QM / High | `REQ-BODY-SYS-002`, `-003`, `-005`; `REQ-LWD-DIAG-011`..`013`; `PP-BODY-001`; `PP-BODY-006` | Sleep-current measurement / sleep-wake HIL | `SCN-LWD-LATCH-002`, `SCN-LWD-DIAG-006` |
| NFR-LWD-004 | SYS.2 / SWE.1 | Diagnosability and maintainability: freeze frames include supply voltage, drive state, motor current, Hall/position, wake reason and frame age; DTC writes are asynchronous, double-buffered and wear-filtered; UDS default timing P2 = 50 ms, P2* = 5000 ms, S3 = 5000 ms. | Supports service diagnosis without blocking the 1 ms anti-pinch loop or exhausting NVM endurance. | QM / Medium | `REQ-BODY-WIN-008`; `REQ-LWD-DIAG-004`, `-005`, `-009`, `-016`; [working-concept.md](working-concept.md) | UDS `0x19` snapshot test / NVM power-loss test | `SCN-LWD-DIAG-004`, `SCN-LWD-DIAG-005` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-LWD-001 | SYS.2 / SWE.2 | Body LIN 2.2A / ISO 17987 responder at 19.2 kbit/s *(illustrative)* with 20 ms tick *(illustrative)*, `0x40 LWD_LatchCmd`, `0x41 LWD_LatchStatus`, `0x42 LWD_WinCmd`, `0x43 LWD_WinStatus`, diagnostic `0x3C`/`0x3D` (frame IDs *(illustrative)*), protected by AUTOSAR E2E Profile 1 CRC, counter and Data ID *(illustrative)*; reject stale or repeated counters. | Provides corruption, loss, repetition and delay detection over the commander-owned LIN segment; E2E is not authentication. | ASIL B window / ASIL A latch *(illustrative)* / High | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-021`; `IF-LWD-BUS-001`; `IF-LWD-BUS-002`; `IF-LWD-LATCH-006`; `IF-LWD-WIN-006` | LIN trace / E2E fault injection | `SCN-LWD-LATCH-006`, `SCN-LWD-WIN-008` |
| IF-LWD-002 | SYS.2 / SWE.1 | Command supervision from last E2E-valid frame: 100 ms latch timeout and 300 ms window one-touch/global-close timeout *(illustrative, aligned with `REQ-BODY-WIN-009`)*; on timeout stop active drive, inhibit auto-up/global close and cinch, keep local manual window with local anti-pinch, hold last confirmed latch state and notify diagnostics. | Reconciles local timeouts with BCM CAN FD timing and preserves local protection during network loss. | ASIL B / ASIL A *(illustrative)* / High | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-020`; `REQ-LWD-WIN-017`, `-018`; `REQ-LWD-LATCH-012`; `REQ-LWD-DIAG-010` | HIL network-loss injection | `SCN-LWD-LATCH-008`, `SCN-LWD-WIN-008`, `SCN-LWD-DIAG-003` |
| IF-LWD-003 | HWE / SWE.2 | Hardwired sensing and drive: primary/secondary/ajar and handle switches with wake-capable qualified inputs (10 ms poll, 80 ms stability *(illustrative)*), Hall A/B edge capture, 1 ms latch/window current ADC, supply and board temperature, plus latch and window H-bridge PWM with hardware pull-downs and overcurrent cutout. | Keeps safety-critical sensing and actuation local and independent of bus latency. | ASIL B / ASIL A *(illustrative)* / High | `IF-LWD-LATCH-001`..`005`; `IF-LWD-WIN-003`..`005`; `IF-LWD-DIAG-006`; `REQ-LWD-LATCH-001`; `REQ-LWD-WIN-004` | Schematic inspection / HIL signal injection | `SCN-LWD-LATCH-001`, `SCN-LWD-WIN-009` |
| IF-LWD-004 | SWE.2 / SWE.3 | Inter-SWC RTE/VFB ports: `SWC-LWD-LATCH` publishes `DoorOpenState` to `SWC-LWD-WIN`; all SWCs publish `FaultEvent`, `WakeInfo` and `RoutineStatus` to `SWC-LWD-DIAG`; `SWC-LWD-DIAG` publishes `DiagSession`, `SecurityLevel`, `ActuatorOverrideAllowed` and `RoutineRequest` with automatic abort on S3 or precondition loss. | Enables local coordination while keeping diagnostic overrides bounded and FFI-gated. | ASIL B FFI gate *(illustrative)* / High | `IF-LWD-WIN-008`; `IF-LWD-DIAG-001`..`004`; `REQ-BODY-SYS-026`; `REQ-LWD-WIN-019` | Integration test / FFI analysis | `SCN-LWD-WIN-007`, `SCN-LWD-WIN-008`, `SCN-LWD-DIAG-005` |
| IF-LWD-005 | SYS.2 / SWE.2 | UDSonLIN via `0x3C`/`0x3D` (NAD *(illustrative)*) or CAN FD: `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` with ISO 14229-1 defaults P2 50 ms, P2* 5000 ms, S3 5000 ms; `LWD-CAN` variant adds CAN NM partial networking. | Standardised service diagnosis and low-power network management across bus variants. | QM / High | `REQ-BODY-WIN-008`; `REQ-BODY-SYS-012`, `-015`; `IF-LWD-DIAG-005`; `REQ-LWD-DIAG-005`, `-013` | UDS conformance / bus-sleep timing test | `SCN-LWD-DIAG-004`, `SCN-LWD-DIAG-006` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-LWD-001 | SYS.1 | Safety Goal: prevent occupant pinch injury from power-window closing by stopping and reversing before 100 N squeezing force and reopening to the regulated release distance; ASIL B *(illustrative)* pending HARA, with 100 N normative. | Primary ECU hazard with direct occupant-injury potential. | ASIL B *(illustrative)*; 100 N normative / Mandatory | `REQ-BODY-WIN-002`; `REQ-LWD-WIN-007`..`010`; `REQ-BODY-SYS-024`; `PP-BODY-003` | HARA / compliance rod test | `SCN-BODY-WIN-002`, `SCN-LWD-WIN-005`, `-006` |
| SF-LWD-002 | SYS.1 | Safety Goal: prevent unintended latch locking, false ajar reporting or cinch entrapment, including the local walk-away anti-lock-in veto; ASIL A *(illustrative)* pending HARA while `REQ-BODY-DOOR-014` policy is QM. | Latch misclassification or stale command defeats occupant containment and safe exit. | ASIL A *(illustrative)* / High | `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-002`..`004`, `-008`, `-009`; `PP-BODY-001` | HARA / fault injection | `SCN-BODY-DOOR-022`, `SCN-LWD-LATCH-003`, `-004` |
| SF-LWD-003 | SYS.2 | TSR with FTTI and safe state *(illustrative FTTI: 100 ms pinch-to-reverse, 100 ms Hall or motor fault stop, 20 ms stall qualification)*: anti-pinch reversal is computed locally from Hall and current sense and cannot be bypassed by LIN/CAN or UDS; safe state is both H-bridges OFF, auto-up and cinch inhibited, fail-safe `DoorAjar = true` on latch implausibility, and hardware pull-downs forcing outputs OFF on reset or watchdog failure. | Converts Safety Goals into timing, hardware-disable and redundancy allocations. | ASIL B / ASIL A *(illustrative)* | `REQ-BODY-SYS-027`; `REQ-LWD-WIN-009`, `-015`, `-019`; `REQ-LWD-LATCH-003`, `-009`; `REQ-LWD-DIAG-001` | Fault injection / HIL / FMEA | `SCN-LWD-WIN-005`, `SCN-LWD-WIN-009`, `SCN-LWD-LATCH-003` |
| SF-LWD-004 | SWE.1 | SSR: verify E2E CRC, counter, Data ID and freshness before accepting `LWD_LatchCmd` or `LWD_WinCmd`; cross-check latch channels and Hall speed against current direction; run init/wake anti-pinch self-test; report Dem events on sensing, stall, supply and communication faults; default outputs OFF on lost supervision. | Software-level detection of corrupted data and latent sensing failures before actuation. | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-002`, `-011`; `REQ-LWD-WIN-007`, `-017`; `REQ-BODY-SYS-021`; `REQ-LWD-DIAG-015` | SIL / E2E and sensor fault injection | `SCN-LWD-LATCH-006`, `SCN-LWD-WIN-004`, `SCN-LWD-DIAG-003` |
| SF-LWD-005 | SWE.3 | Module safety mechanisms: 80 ms latch qualification and 100 ms plausibility timer, dual-inverted drive-enable storage, bounded 1.5 s cinch timer, 1 ms temperature/voltage-compensated ripple threshold with Hall speed-drop gate, `PosValid` auto-up inhibit, capped diagnostic retry, and arbitration that never lets a lower-priority command cancel a reversal. | Deterministic module-level guards enforcing the safe state without dynamic behaviour. | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-002`, `-007`; `REQ-LWD-WIN-003`, `-006`, `-008`; `PP-BODY-003` | Unit test / MC-DC structural coverage | `SCN-LWD-LATCH-002`, `SCN-LWD-WIN-005`, `-006` |
| SF-LWD-006 | SWE.4 | Defensive code guards: static const calibrated thresholds, explicit initialisation, bounded loops, no dynamic allocation, dual-inverted `0xA5U`/`0x5AU` drive enable, E2E check before actuation and `Dem_SetEventStatus` on latch plausibility, pinch sensing fault, stall and communication loss. | Implements ISO 26262 Part 6 and MISRA C:2025 / CERT C defensive patterns at code level. | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-003`, `-016`; `REQ-LWD-WIN-019`; `REQ-LWD-DIAG-015` | Static analysis / unit test | `SCN-LWD-WIN-007`, `SCN-LWD-LATCH-003` |
| SF-LWD-007 | SWE.1 / SWE.2 | SOTIF and freedom from interference (ISO 21448, ISO 26262 Part 6): cold seals, aged grease and low supply voltage are performance conditions that must not cause false reversal or exceed 100 N; MPU and timing partitions isolate ASIL B window and ASIL A latch data/tasks from QM diagnostic/EOL load. | Bounds systematic performance limitations and interference in a mixed-criticality MCU. | ASIL B *(illustrative)* / High | `REQ-BODY-WIN-002`; `REQ-BODY-SYS-026`; `REQ-LWD-WIN-008`; `REQ-LWD-DIAG-016`; `PP-BODY-003` | FFI / timing analysis / cold-seal test | `SCN-LWD-WIN-006`, `SCN-LWD-DIAG-005` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-LWD-001 | HWE.1 | `LWD-SC` baseline uses a 32-bit automotive MCU at 48 to 80 MHz with 512 KB flash, 64 KB SRAM and 16 KB emulated NVM *(illustrative)* plus an SBC with window watchdog, wake logic and brown-out reset; KL30/GND operating window 9 V to 16 V *(illustrative)* with ISO 16750-2 transient survival, 25 A fuse *(illustrative)*, one LIN 2.2A transceiver and optional CAN FD transceiver. | Defines compute, supply and bus hardware baseline supporting mixed-criticality partitions. | ASIL B capable *(illustrative)* / High | `REQ-BODY-SYS-006`, `-007`; `REQ-LWD-WIN-016`; `REQ-LWD-LATCH-014` | Schematic inspection / supply transient bench | `SCN-LWD-WIN-010`, `SCN-LWD-LATCH-007` |
| HWE-LWD-002 | HWE.2 | Hardware sensing: primary/secondary/ajar and handle switches with wake-capable glitch-filtered inputs (10 ms qualification *(illustrative)*), window Hall A/B edge capture, latch and window current-sense shunts with amplifiers, supply ADC and board thermistor; deterministic ADC slots prevent diagnostic conversions from delaying 1 ms anti-pinch sampling. | Provides trustworthy local measurements with bounded jitter for latch qualification and anti-pinch. | ASIL B / ASIL A *(illustrative)* / High | `IF-LWD-LATCH-001`..`003`; `IF-LWD-WIN-003`, `-004`; `IF-LWD-DIAG-006`; `REQ-LWD-LATCH-001`; `REQ-LWD-WIN-004` | Bench signal injection / timing measurement | `SCN-LWD-LATCH-001`, `SCN-LWD-WIN-009` |
| HWE-LWD-003 | HWE.3 | Actuator drive and hardware safety mechanisms: latch H-bridge with current-limited cinch and window H-bridge with 20 kHz PWM and 100 us dead time *(illustrative)*; all outputs have hardware pull-downs forcing OFF during reset or watchdog failure, current-sense overcurrent/thermal cutout *(vendor example 150 deg C junction, Ref 12)* and 9 V to 16 V under/over-voltage inhibit. | Hardware disable path and thermal protection are independent of software state. | ASIL B *(illustrative)* / High | `IF-LWD-LATCH-005`; `IF-LWD-WIN-005`; `REQ-BODY-SYS-027`; `REQ-LWD-LATCH-007`, `-014`; `REQ-LWD-WIN-014`, `-015` | HIL current injection / thermal and reset test | `SCN-LWD-LATCH-005`, `SCN-LWD-DIAG-002` |
| HWE-LWD-004 | HWE.3 | EMC filtering on LIN/CAN and switch harnesses, LIN transceiver dominant timeout so the node never holds body LIN dominant in sleep, 10 ms wake glitch filter, RAM/ROM CRC self-test support and window watchdog supervision of 1 ms and 10 ms tasks *(illustrative)*. | Reduces false wake, EMC-induced latch bounce and silent single-point hardware faults. | ASIL A *(illustrative)* / High | `REQ-BODY-SYS-005`, `-009`, `-010`; `REQ-LWD-DIAG-013`; `PP-BODY-001`; `PP-BODY-006` | EMC / sleep-current / watchdog fault injection | `SCN-LWD-LATCH-002`, `SCN-LWD-DIAG-006` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-LWD-001 | SYS.1 | The vehicle shall provide per-door latch/ajar reporting with a walk-away lock veto and confirmation within the 2 s *(illustrative)* budget of `REQ-BODY-DOOR-014`, plus one-touch and global window closing with local anti-pinch, ventilation, child lock and fault reporting. | Customer-visible vehicle functions extracted from body stakeholder intent. | ASIL B / ASIL A *(illustrative)* / High | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-001`..`005`; `SCN-BODY-DOOR-021` | Vehicle test / HIL | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-001` |
| SYS1-LWD-002 | SYS.1 | The vehicle shall prevent window pinch injury below 100 N and prevent unintended locking or false ajar reporting, with defined safe states for actuator, sensing, supply and communication faults; ASIL B anti-pinch and ASIL A latch veto are *(illustrative)* pending HARA. | Links customer intent to ISO 26262 Safety Goals and regulatory obligations. | ASIL B / ASIL A *(illustrative)* / Mandatory | `REQ-BODY-WIN-002`, `-007`, `-010`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-024`, `-027` | HARA / compliance test | `SCN-BODY-WIN-002`, `SCN-BODY-DOOR-022` |
| SYS2-LWD-001 | SYS.2 | Allocate latch state, cinch and local walk-away veto to `SWC-LWD-LATCH`; window motion, travel learning and anti-pinch to `SWC-LWD-WIN`; stall/overcurrent, DTC/UDS and quiescent supervision to `SWC-LWD-DIAG`, all within `ECU-BODY-LWD`. ASPICE SYS.3 allocation fixes SWC and supplier boundaries. | Makes the three-SWC responsibility split and ASIL partitioning explicit. | ASIL B / ASIL A / QM *(illustrative)* | `SWC-LWD-LATCH`; `SWC-LWD-WIN`; `SWC-LWD-DIAG`; `REQ-LWD-LATCH-004`; `REQ-LWD-WIN-007`; `REQ-LWD-DIAG-016` | Architecture inspection / integration test | `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-002`, `SCN-LWD-DIAG-006` |
| SYS2-LWD-002 | SYS.2 | Allocate BCM as LIN commander, key-fob authenticator and CAN FD gateway; `ECU-BODY-LWD` is a LIN responder (or CAN FD node in `LWD-CAN`) with hardwired Hall/current/latch sensing and dual H-bridges; reconcile the 100 ms latch timeout *(illustrative)* with the 300 ms window timeout in `REQ-BODY-WIN-009`. | Documents bus hierarchy, trust boundary and known cross-document timing reconciliation item. | QM / High | `REQ-BODY-WIN-009`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-020`, `-021`; [README.md](README.md) | Network trace / HIL with BCM simulator | `SCN-BODY-SYS-020`, `SCN-LWD-WIN-008` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-LWD-001 | SWE.1 | `SWC-LWD-LATCH` shall implement 10 ms latch sampling, 80 ms stability plus secondary agreement, fail-safe ajar, E2E-valid command acceptance, bounded cinch with obstacle reversal, walk-away veto/confirmation, NVM reconstruction and qualified wake reporting. | Turns the latch/access allocation into unambiguous software requirements. | ASIL A / QM *(illustrative)* | `REQ-LWD-LATCH-001`..`016`; `REQ-BODY-DOOR-014`; `PP-BODY-001` | SIL / unit test | `SCN-LWD-LATCH-001`, `-004`, `-006` |
| SWE1-LWD-002 | SWE.1 | `SWC-LWD-WIN` shall implement switch debounce, command arbitration, one-touch/global-close/ventilation motion, travel learning, anti-pinch arming and 1 ms hazard detection/reversal, thermal/stall/low-voltage inhibits, 300 ms supervision and degraded-mode auto-up inhibit; SSR refuses any closing path that bypasses anti-pinch. | Highest-criticality software requirement set on the ECU. | ASIL B / QM *(illustrative)* | `REQ-LWD-WIN-001`..`020`; `REQ-BODY-WIN-002`, `-005`, `-007`, `-010`; `PP-BODY-003` | SIL / fault injection / compliance test | `SCN-LWD-WIN-004`, `-005`, `-006` |
| SWE1-LWD-003 | SWE.1 | `SWC-LWD-DIAG` shall implement motor stall/overcurrent collection, 100 ms fault debounce, DTC/free-frame NVM with CRC double buffering, UDS services and SecurityAccess lockout, bounded EOL/actuator/normalization routines, Dem reporting, quiescent-current and wake-reason monitoring, and FFI-gated scheduling. | Completes software requirements for diagnostic and power supervision. | QM / High | `REQ-LWD-DIAG-001`..`016`; `REQ-BODY-WIN-008`; `REQ-BODY-SYS-013`, `-014` | SIL / UDS conformance / HIL | `SCN-LWD-DIAG-001`, `-004`, `-005`, `-006` |
| SWE2-LWD-001 | SWE.2 | AUTOSAR Classic Platform allocation: three application SWCs over RTE/VFB with static sender-receiver ports; BSW `Com`, `LinIf`/`CanIf`, `CanNm`, `E2E`, `Dcm`, `Dem`, `NvM`, `WdgM`, `EcuM`, `IoHwAb` and MCAL; tasks `MotorCtrl_1ms`, `HallCapture_ISR`, `Adc_ISR`, `App_10ms`, `Com_20ms`, `Diag_100ms`; MPU partitions for ASIL B, ASIL A and QM. | Maps requirements to ECU software architecture and mixed-criticality scheduling. | ASIL B / ASIL A / QM *(illustrative)* | `SWC-LWD-LATCH`; `SWC-LWD-WIN`; `SWC-LWD-DIAG`; `REQ-BODY-SYS-026`; [architecture.md](architecture.md) | Integration test / scheduling analysis | `SCN-LWD-DIAG-005` |
| SWE3-LWD-001 | SWE.3 | Detailed design: `Latch_Main10ms` performs latch debounce/plausibility and state machine; `Latch_Ctrl1ms` supervises cinch current and bounded timer; `Win_Ctrl1ms` performs ripple/Hall pinch detection and PWM; `Win_Learn` handles stop learning; `Com_Main20ms` handles E2E/status; `Diag_Main100ms` handles DTC/NVM and sleep checks; all runnables are non-reentrant with static internal data and bounded return codes. | Defines module-level runnable structure and timing for all three SWCs. | ASIL B / ASIL A / QM *(illustrative)* | `REQ-LWD-LATCH-001`, `-007`; `REQ-LWD-WIN-005`, `-008`; `REQ-LWD-DIAG-004`; [working-concept.md](working-concept.md) | Unit test / coverage | `SCN-LWD-LATCH-001`, `SCN-LWD-WIN-005`, `SCN-LWD-DIAG-004` |
| SWE3-LWD-002 | SWE.3 | Module contract (see `## Module Design and Code-Level Design`) shall specify `Rte_Read_*`/`Rte_Write_*` ports, static state structures, debounce and stall counters, dual-inverted drive enable, freeze-frame snapshot record and return codes `LWD_E_OK`, `LWD_E_E2E`, `LWD_E_TIMEOUT`, `LWD_E_PLAUS`, `LWD_E_STALL`, `LWD_E_SUPPLY`, `LWD_E_HALL`. | Gives a testable SWE.3 interface boundary with deterministic error handling. | ASIL B *(illustrative)* | `IF-LWD-LATCH-001`..`006`; `IF-LWD-WIN-001`..`008`; `IF-LWD-DIAG-001`..`006`; `REQ-BODY-SYS-027` | Interface inspection / unit test | `SCN-LWD-WIN-005`, `SCN-LWD-LATCH-006` |
| SWE4-LWD-001 | SWE.4 | MISRA C:2025 and CERT C code-level patterns shall cover latch plausibility and fail-safe ajar, compensated current-ripple anti-pinch threshold with Hall gate and bounded reversal, cinch stall timer, diagnostic SecurityAccess lockout and Dem reporting; static allocation only, bounded loops, explicit initialisation, dual-inverted `0xA5U`/`0x5AU` drive enable, E2E gate before actuation. | Prevents dynamic-memory faults, silent suppression of sensing failures and unintended actuation. | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-003`, `-016`; `REQ-LWD-WIN-008`, `-019`; `REQ-LWD-DIAG-006`, `-015` | Static analysis / MISRA check / unit test | `SCN-LWD-LATCH-003`, `SCN-LWD-WIN-007` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-LWD-001 | SYS.2 / SWE.1 | The `ECU-BODY-LWD` trust boundary shall be documented in the TARA: no direct external interface, trusts the BCM as LIN commander for command authenticity, and independently validates E2E integrity, counter freshness and local state/range preconditions; local latch veto is a safety check and not an authentication control. | LIN provides no native authentication; replay and relay defence stays with BCM access-and-security (ISO/SAE 21434, UN R155). | Security / High | `REQ-BODY-SYS-016`, `-017`, `-019`; `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-004`, `-011` | TARA / penetration test support | `SCN-BODY-DOOR-021`, `SCN-LWD-LATCH-006` |
| SEC-LWD-002 | SWE.1 / SWE.3 | UDS `0x14`, `0x27`, `0x2E`, `0x2F` and `0x31` shall require extended session plus SecurityAccess `0x27` (or `0x29` where available), with NVM-backed failed-attempt counter and lockout *(3 attempts, 10 s illustrative)*, no production default keys, bounded routine timeout and automatic abort on session or precondition loss. | Protects the diagnostic surface against unauthorised actuator drive, learned-stop tampering and coding changes. | Security / High | `REQ-BODY-SYS-014`; `REQ-LWD-DIAG-006`, `-007`; `REQ-LWD-WIN-019` | Security test / UDS negative-response test | `SCN-LWD-DIAG-005`, `SCN-LWD-WIN-007` |
| SEC-LWD-003 | SYS.2 / SWE.2 | MCU secure boot with signed image and production debug lock shall be enabled; learned window stops, latch NVM state and DTC blocks shall be CRC-protected and double-buffered with range validation on read; gateway-orchestrated software updates shall support version readback and rollback at system level (UN R156, ISO 24089). | Preserves software and calibration integrity across reset and update. | Security / High | `REQ-BODY-SYS-018`, `-029`, `-030`; `REQ-LWD-DIAG-009`; `REQ-LWD-WIN-006`; `REQ-LWD-LATCH-015` | Secure-boot test / NVM power-loss test | `SCN-LWD-DIAG-004` |

## 3. Level Chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-LWD-002 | End-to-end functional and algorithmic chain record for `ECU-BODY-LWD` across LATCH, WIN and DIAG SWCs | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-001`..`010`; `REQ-LWD-LATCH-002`; `REQ-LWD-WIN-008` | Chain trace review |
| SYS.1 | SYS1-LWD-001 | Vehicle provides walk-away lock veto/confirmation and one-touch/global window closing with local anti-pinch | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-001`..`003`; `SCN-BODY-DOOR-021` | Vehicle test / HIL |
| SYS.2 | SYS2-LWD-001 | BCM authenticates and commands; `ECU-BODY-LWD` allocates LATCH, WIN and DIAG SWCs plus hardwired sensing and dual H-bridges | `SWC-LWD-LATCH`; `SWC-LWD-WIN`; `SWC-LWD-DIAG`; `REQ-BODY-SYS-021` | Architecture inspection / HIL |
| HWE | HWE-LWD-002 | Latch contacts, Hall A/B, latch/window shunts and supply/temperature sampled locally with 10 ms / 1 ms deadlines; H-bridges default OFF on reset | `IF-LWD-LATCH-001`..`004`; `IF-LWD-WIN-003`, `-004`; `REQ-LWD-WIN-004` | Schematic / bench injection |
| SWE.1 | SWE1-LWD-001 | LATCH debounce/plausibility, walk-away veto and cinch; WIN travel learning, anti-pinch arming/hazard/reversal; DIAG fault collection | `REQ-LWD-LATCH-002`, `-004`; `REQ-LWD-WIN-005`, `-008`; `REQ-LWD-DIAG-004` | SIL / unit test |
| SWE.2 | SWE2-LWD-001 | AUTOSAR Classic RTE/VFB connects three SWCs to 1 ms / 10 ms / 20 ms / 100 ms tasks and BSW with MPU partitions | `IF-LWD-WIN-008`; `IF-LWD-DIAG-001`..`004`; `REQ-BODY-SYS-026` | Integration test / timing analysis |
| SWE.3 | SWE3-LWD-001 | `Latch_Main10ms` qualification and state machine; `Win_Ctrl1ms` current-ripple and Hall pinch detection; `Diag_Main100ms` DTC/NVM | `REQ-LWD-LATCH-002`, `-007`; `REQ-LWD-WIN-008`; `REQ-LWD-DIAG-004` | Unit test / MC-DC |
| SWE.3 | SWE3-LWD-002 | Static module contract with `Rte_Read_*`/`Rte_Write_*`, state records, dual-inverted enable and bounded return codes | `IF-LWD-BUS-001`; `IF-LWD-BUS-002`; `IF-LWD-DIAG-002`; `REQ-BODY-SYS-027` | Interface inspection / unit test |
| SWE.4 | SWE4-LWD-001 | Static const compensated thresholds, dual-inverted drive enable, latch fail-safe ajar, E2E gate before actuation and Dem report | `REQ-LWD-LATCH-003`; `REQ-LWD-WIN-008`, `-019`; `REQ-LWD-DIAG-015` | Static analysis / unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-LWD-005 | ISO 26262 safety chain record from Safety Goal to code-level guard for `ECU-BODY-LWD` | `REQ-BODY-WIN-002`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-027` | HARA / safety analysis |
| SYS.1 | SF-LWD-001 | Safety Goal: prevent window pinch injury via stop/reversal below 100 N and reopening to regulated distance | ASIL B *(illustrative)*; 100 N normative | `REQ-BODY-WIN-002`; `REQ-LWD-WIN-010` | HARA / compliance rod test |
| SYS.1 | SF-LWD-002 | Safety Goal: prevent unintended latch locking, false ajar reporting and cinch entrapment including walk-away veto | ASIL A *(illustrative)* | `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-004` | HARA / vehicle test |
| SYS.2 | SF-LWD-003 | TSR: local non-bypassable anti-pinch, hardware pull-down safe state, fail-safe ajar, bounded drive timers and FTTI allocation | ASIL B / ASIL A *(illustrative)*; FTTI <= 100 ms pinch and fault stop *(illustrative)* | `REQ-BODY-SYS-027`; `REQ-LWD-WIN-009`, `-015`; `REQ-LWD-LATCH-003`, `-007` | Fault injection / HIL / FMEA |
| HWE | HWE-LWD-003 | Hardware Disable: reset pull-downs on both H-bridges, overcurrent/thermal cutout, watchdog and brown-out supervision | ASIL B capable *(illustrative)* | `IF-LWD-LATCH-005`; `IF-LWD-WIN-005`; `REQ-BODY-SYS-027` | Reset / thermal / current bench |
| SWE.1 | SF-LWD-004 | SSR: E2E CRC/counter/freshness, dual-channel latch plausibility, Hall speed versus current and init/wake anti-pinch self-test, Dem reporting | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-002`, `-011`; `REQ-LWD-WIN-007`, `-017`; `REQ-BODY-SYS-021` | SIL / fault injection |
| SWE.2 | SF-LWD-007 | FFI: MPU and timing isolation of ASIL B window and ASIL A latch partitions from QM diagnostics and EOL load | ASIL B *(illustrative)* | `REQ-BODY-SYS-026`; `REQ-LWD-DIAG-016`; `PP-BODY-003` | FFI / WCET analysis |
| SWE.3 | SF-LWD-005 | Module mechanisms: 80 ms latch qualification, plausibility timers, dual-inverted enable, 1 ms compensated ripple threshold plus Hall gate, `PosValid` inhibit and reversal priority | ASIL B / ASIL A *(illustrative)*; 50 ms reverse target *(illustrative)* | `REQ-LWD-LATCH-002`, `-007`; `REQ-LWD-WIN-006`, `-008` | Unit test / fault injection |
| SWE.4 | SF-LWD-006 | Code guards: static const limits, bounded loops, `0xA5U`/`0x5AU` enable pair, E2E gate before actuation, `Dem_SetEventStatus` on faults | ASIL B / ASIL A *(illustrative)* | `REQ-LWD-LATCH-016`; `REQ-LWD-WIN-019`; `REQ-LWD-DIAG-015` | Static analysis / unit test |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-LWD-003 | Non-functional and interface chain record for timing, resource, LIN/CAN and UDS budgets | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-005`, `-020`, `-021` | Timing analysis / HIL |
| SYS.1 | NFR-LWD-001 | 2 s *(illustrative)* walk-away lock vehicle budget, 100 N normative pinch limit and 120 uA *(illustrative, assumption)* sleep target | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-SYS-005` | Vehicle test / sleep measurement |
| SYS.2 | IF-LWD-001 | Body LIN 19.2 kbit/s *(illustrative)* with `0x40`..`0x43` and `0x3C`/`0x3D`, E2E Profile 1; CAN FD variant with NM | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-021`; `IF-LWD-BUS-001`; `IF-LWD-BUS-002` | LIN/CAN trace / E2E test |
| HWE | HWE-LWD-002 | 10 ms latch poll, 80 ms stability qualification, 1 ms current ADC, Hall edge interrupt, 20 kHz window PWM *(all illustrative)* | `IF-LWD-LATCH-001`; `IF-LWD-WIN-003`, `-004`, `-005` | Bench timing measurement |
| SWE.1 | IF-LWD-002 | 100 ms latch and 300 ms window command supervision from last E2E-valid frame; safe stop and local manual fallback | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-020`; `REQ-LWD-WIN-017`, `-018` | HIL network-loss injection |
| SWE.2 | IF-LWD-004 | Inter-SWC RTE ports for `DoorOpenState`, `FaultEvent`, `WakeInfo`, `DiagSession`, `ActuatorOverrideAllowed` and `RoutineRequest` | `IF-LWD-WIN-008`; `IF-LWD-DIAG-001`..`004` | Integration test |
| SWE.3 | NFR-LWD-002 | WCET 250 us in 1 ms task, 300 us in 10 ms/20 ms/100 ms tasks, static RAM < 512 bytes window state, no dynamic memory *(illustrative)* | `SWC-LWD-WIN`; `REQ-BODY-SYS-027` | WCET / static analysis |
| SWE.3 | NFR-LWD-003 | Sleep current 120 uA *(illustrative, assumption)*, drives off before NVM flush, LIN sleep after about 4 s idle and no later than 10 s | `REQ-BODY-SYS-002`, `-003`, `-005`; `REQ-LWD-DIAG-011`..`013` | Sleep-current measurement |
| SWE.4 | IF-LWD-005 | UDSonLIN `0x3C`/`0x3D` with P2 50 ms, P2* 5000 ms, S3 5000 ms (ISO 14229-1 defaults); Dem reporting on confirmed faults | `REQ-BODY-WIN-008`; `REQ-BODY-SYS-015`; `REQ-LWD-DIAG-005`, `-015` | UDS conformance / timing test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-LWD-009 | Domain intent to hardware safety mechanism chain for `ECU-BODY-LWD` | `REQ-BODY-DOOR-014`; `REQ-BODY-WIN-002`; `REQ-BODY-SYS-006` | HARA / schematic inspection |
| DOM | DOM-LWD-001 | Body domain owns walk-away access policy; `ECU-BODY-LWD` owns local latch qualification and execution with anti-lock-in veto | `REQ-BODY-DOOR-014`; `REQ-LWD-LATCH-004`; `REQ-LWD-LATCH-005` | HARA / vehicle test |
| DOM | DOM-LWD-002 | Normative 100 N closing-force limit and reversal/reopening obligations for power windows | `REQ-BODY-WIN-002`; `REQ-LWD-WIN-010` | Compliance rod test |
| SYS.1 | SYS1-LWD-002 | Vehicle safety goals for anti-pinch and latch/ajar supervision with defined safe states | `REQ-BODY-WIN-007`; `REQ-BODY-DOOR-014`; `REQ-BODY-SYS-027` | HARA / safety analysis |
| SYS.2 | SYS2-LWD-002 | BCM LIN commander and CAN FD gateway; `ECU-BODY-LWD` LIN responder or CAN FD node with hardwired Hall, current and latch paths | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-020`; [architecture.md](architecture.md) | Network trace / HIL |
| HWE.1 | HWE-LWD-001 | MCU/SBC baseline, 9 V to 16 V operating window, KL30/GND, 25 A fuse, LIN and optional CAN FD transceivers *(illustrative)* | `REQ-BODY-SYS-006`; `REQ-LWD-WIN-016`; `REQ-LWD-LATCH-014` | Schematic / supply bench |
| HWE.2 | HWE-LWD-002 | Latch/handle switches, Hall A/B, current-sense amplifiers, supply ADC and thermistor with deterministic ADC slots | `IF-LWD-LATCH-001`..`003`; `IF-LWD-WIN-003`, `-004`; `IF-LWD-DIAG-006` | Signal injection / timing test |
| HWE.3 | HWE-LWD-003 | Latch H-bridge and window H-bridge with current sense enabling independent 1 ms anti-pinch and hardware overcurrent cut | `REQ-LWD-WIN-005`, `-008`, `-014`; `REQ-LWD-LATCH-007` | HIL / thermal test |
| HWE.3 | HWE-LWD-004 | EMC hardening, LIN dominant timeout, glitch-filtered wake inputs, RAM/ROM CRC and window watchdog | `REQ-BODY-SYS-005`, `-009`, `-010`; `REQ-LWD-DIAG-013`; `PP-BODY-001` | EMC / sleep-current / watchdog test |

The four chains above correspond to level-chain records `CH-LWD-002` (functional/algorithmic), `CH-LWD-005` (safety), `CH-LWD-003`/`CH-LWD-004` (non-functional/interface) and `CH-LWD-009` (hardware/domain), each citing canonical `REQ-BODY-*` and `REQ-LWD-*` IDs without renumbering.

## Vehicle-to-Stack Context Diagram

`flowchart TD` from vehicle intent to code-level guards, citing `CH-LWD-001`, `REQ-BODY-DOOR-014` and `REQ-BODY-WIN-001`..`010`:

```mermaid
flowchart TD
    V["Vehicle and driver: walk-away lock and window close"]
    DOM["Body domain: REQ-BODY-DOOR-014 and REQ-BODY-WIN-001 to 010"]
    BCM["ECU-BODY-BCM: authentication and LIN commander"]
    ECU["ECU-BODY-LWD: dual H-bridge, Hall and latch IO, LIN or CAN FD"]
    SWC["SWC-LWD-LATCH, SWC-LWD-WIN, SWC-LWD-DIAG"]
    MOD["Module runnables: Latch_Main10ms, Win_Ctrl1ms, Diag_Main100ms"]
    CODE["SWE.4 guards: E2E gate, compensated threshold, dual-inverted enable"]

    V --> DOM
    DOM --> BCM
    BCM -->|"validated commands"| ECU
    ECU --> SWC
    SWC --> MOD
    MOD --> CODE
    CODE -->|"safe actuation and status"| ECU
    ECU -->|"latch veto and anti-pinch status"| BCM
```

## System Architecture Diagram

`flowchart LR` showing ECU, sensors, actuators, buses, power and safe-state path, citing `CH-LWD-006`, `HWE-LWD-001`..`004` and `IF-LWD-001`..`003`:

```mermaid
flowchart LR
    PWR["KL30 and SBC with watchdog and wake"]
    MCU["ECU-BODY-LWD MCU"]
    LIN["Body LIN 2.2A or CAN FD"]
    BCM["BCM commander and gateway"]
    LHB["Latch H-bridge and shunt"]
    WHB["Window H-bridge and shunt"]
    LM["Latch cinch motor"]
    WM["Window lift motor"]
    SEN["Latch contacts, Hall A/B, current sense, supply and temperature"]
    SAFE["Safe state: both bridges off, ajar fail-safe, auto-up inhibited"]

    PWR --> MCU
    BCM ---|"E2E command and status"| LIN
    LIN --- MCU
    SEN --> MCU
    MCU --> LHB
    MCU --> WHB
    LHB --> LM
    WHB --> WM
    MCU -->|"fault or watchdog"| SAFE
    SAFE -->|"hardware pull-down"| LHB
    SAFE -->|"hardware pull-down"| WHB
```

## Functional and Algorithmic Flow Diagram

`flowchart TD` with qualification, debounce, anti-pinch decision gates and safe-state branch, citing `CH-LWD-002`, `ALG-LWD-001`..`008` and `SF-LWD-003`:

```mermaid
flowchart TD
    REQ["Valid E2E command or qualified local wake"]
    LQ{"Latch stable 80 ms and secondary agrees"}
    PQ{"PosValid true, sensing self-test passed and supply valid"}
    DRIVE["Drive latch cinch or window motor with 1 ms supervision"]
    ZONE{"Closing in 4 to 200 mm zone"}
    PINCH{"Compensated ripple and Hall speed drop exceed limit"}
    REV["Stop and reverse to regulated release distance"]
    SAFE["Safe state: drives off, auto-up inhibited, Dem event"]
    STORE["Update status PDU and NVM freeze frame"]

    REQ --> LQ
    LQ -->|no| SAFE
    LQ -->|yes| PQ
    PQ -->|no| SAFE
    PQ -->|yes| DRIVE
    DRIVE --> ZONE
    ZONE -->|no| STORE
    ZONE -->|yes| PINCH
    PINCH -->|yes| REV
    PINCH -->|no| STORE
    REV --> STORE
    SAFE --> STORE
```

## Interaction Sequence Diagram

`sequenceDiagram` with Driver/Vehicle, BCM, ECU, SWC, RTE, Dem and Tester including fault injection and recovery, citing `CH-LWD-004`, `IF-LWD-002` and `IF-LWD-005`:

```mermaid
sequenceDiagram
    participant DRV as Driver or vehicle
    participant BCM as BCM - LIN commander
    participant ECU as ECU-BODY-LWD
    participant SWC as SWC-LWD-WIN and SWC-LWD-LATCH
    participant RTE as AUTOSAR RTE
    participant DEM as Dem and NVM
    participant TST as Diagnostic tester

    DRV->>BCM: request one touch up or walk away lock
    BCM->>ECU: E2E protected command with counter and CRC
    ECU->>RTE: Rte_Read command and run E2E check
    RTE->>SWC: validated command and local latch or Hall inputs
    SWC-->>RTE: drive command or local veto
    RTE-->>ECU: H-bridge PWM or status PDU
    Note over ECU,SWC: Fault injection: obstacle rod, latch bounce or bus loss
    SWC->>DEM: Dem_SetEventStatus and freeze frame on confirmed fault
    TST->>ECU: UDS 0x19 read DTC and 0x31 normalization
    ECU->>SWC: bounded RoutineRequest after SecurityAccess
    SWC-->>ECU: anti-pinch reversal complete or fault healed
    ECU-->>BCM: E2E protected status with AntiPinchEvent or VetoReason
```

## SWC and Software Architecture Diagram

`flowchart LR` showing AUTOSAR Classic layers, RTE/VFB, the three SWCs, runnables and interfaces, citing `CH-LWD-007`, `SWE2-LWD-001` and `IF-LWD-004`:

```mermaid
flowchart LR
    LATCH["SWC-LWD-LATCH<br/>Latch_Main10ms"]
    WIN["SWC-LWD-WIN<br/>Win_Ctrl1ms and Win_Learn"]
    DIAG["SWC-LWD-DIAG<br/>Diag_Main100ms"]
    RTE["AUTOSAR RTE / VFB<br/>DoorOpenState, FaultEvent, RoutineRequest"]
    BSW["BSW: Com, LinIf or CanIf, CanNm, E2E, Dcm, Dem, NvM, WdgM, EcuM"]
    MCAL["MCAL: PWM, ADC, ICU, DIO, LIN or CAN"]
    HW["Dual H-bridge, latch switches, Hall, shunts, SBC"]

    LATCH -->|"DoorOpenState"| WIN
    LATCH -->|"FaultEvent and WakeInfo"| DIAG
    WIN -->|"FaultEvent and RoutineStatus"| DIAG
    DIAG -->|"DiagSession and RoutineRequest"| WIN
    DIAG -->|"ActuatorOverrideAllowed"| LATCH
    LATCH --> RTE
    WIN --> RTE
    DIAG --> RTE
    RTE --> BSW
    BSW --> MCAL
    MCAL --> HW
```

## State Flow and State Machine

`stateDiagram-v2` with operational, degraded and safe states plus guard conditions, citing `CH-LWD-001`, `SF-LWD-003`, `SWE3-LWD-001` and [working-concept.md](working-concept.md):

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> QUALIFY: qualified bus or local wake
    SLEEP --> SLEEP: short latch glitch rejected
    QUALIFY --> STARTUP: wake reason accepted
    QUALIFY --> SLEEP: wake rejected
    STARTUP --> RUN: sensing self test passed
    STARTUP --> SAFE_STOP: self test failed
    RUN --> LATCH_CINCH: qualified cinch request
    RUN --> WIN_AUTO_UP: normalized one touch or global close
    RUN --> DIAG: UDS session active
    LATCH_CINCH --> RUN: full latch or reversal complete
    WIN_AUTO_UP --> WIN_REVERSING: pinch hazard detected
    WIN_AUTO_UP --> RUN: upper stop or stop request
    WIN_REVERSING --> RUN: release distance reached
    WIN_AUTO_UP --> SAFE_STOP: Hall or motor fault
    RUN --> SAFE_STOP: supply low or command timeout
    DIAG --> RUN: session closed and routines aborted
    SAFE_STOP --> RUN: fault healed and fresh command
    RUN --> SLEEP_PREP: idle and drives off
    SLEEP_PREP --> SLEEP: NVM flushed and bus asleep
```

## Module Design and Code-Level Design

**SWE.3 module contract (`LWD_SafetyGate`, `MotorCtrl_1ms` and `Latch_Main10ms`, `CH-LWD-007`, `SWE3-LWD-001`, `SWE3-LWD-002`):**
- Runnable period: `MotorCtrl_1ms` at 1 ms (WCET <= 250 us *(illustrative)*), `Latch_Main10ms` at 10 ms (WCET <= 300 us *(illustrative)*); non-reentrant, static internal data only, no heap.
- Required ports: `Rte_Read_LWD_BusCmd` (`IF-LWD-BUS-001`, `IF-LWD-BUS-002`), `Rte_Read_PrimaryLatch`, `Rte_Read_SecondaryLatch`, `Rte_Read_AjarSwitch`, `Rte_Read_HandleRelease`, `Rte_Read_HallPeriodUs`, `Rte_Read_WinMotorCurrentMa`, `Rte_Read_SupplyVoltageMv`.
- Provided ports: `Rte_Write_LatchDrive`, `Rte_Write_WinDrive`, `Rte_Write_LatchStatus`, `Rte_Write_WinStatus`, `Rte_Call_Dem_SetEventStatus` (`IF-LWD-DIAG-015`).
- Internal data: `LwdSafetyState` with `u16_HallPeriodUs`, `u16_CurrentMa`, `u16_SupplyMv`, `u16_RippleEnergy`, `u8_LatchStableCnt`, `u8_DriveEnable`, `u8_DriveEnableInv`, `u8_PosValid`, `e_WinState`; static const calibrated limit table indexed by position, temperature and voltage *(illustrative)*.
- Error handling / return codes: `LWD_E_OK`, `LWD_E_E2E`, `LWD_E_TIMEOUT`, `LWD_E_PLAUS`, `LWD_E_STALL`, `LWD_E_SUPPLY`, `LWD_E_HALL`; any error forces dual-inverted drive enable off before reporting `Dem_SetEventStatus`.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C, `CH-LWD-007`, `SWE4-LWD-001`, `SF-LWD-006` - illustrative):**

```c
/* Static allocation only; no dynamic memory; E2E gate before actuation */
#include "Lwd_Types.h"
#include "Dem.h"

#define LWD_ENABLE_OK       (0xA5U)
#define LWD_ENABLE_INV_OK   (0x5AU)
#define LWD_ENABLE_OFF      (0x00U)
#define LWD_ENABLE_INV_OFF  (0xFFU)
#define LWD_LATCH_STABLE    (8U)      /* 8 x 10 ms illustrative */
#define LWD_SUPPLY_MIN_MV   (9000U)   /* illustrative */

typedef struct {
    uint16 u16_HallPeriodUs;
    uint16 u16_CurrentMa;
    uint16 u16_SupplyMv;
    uint16 u16_RippleEnergy;
    uint8  u8_LatchStableCnt;
    uint8  u8_PosValid;
    uint8  u8_DriveEnable;
    uint8  u8_DriveEnableInv;
} LwdSafetyState;

static LwdSafetyState s_State = {
    0U, 0U, 0U, 0U, 0U, 0U, LWD_ENABLE_OFF, LWD_ENABLE_INV_OFF
};

static const uint16 s_au16_RippleLimit[4] = {
    1200U, 1400U, 1600U, 1800U  /* illustrative calibration table */
};

static LwdReturnType LWD_SafeStop(LwdSafetyState *pst_State, uint8 u8_DemEventId)
{
    LwdReturnType e_Ret = LWD_E_OK;
    if (pst_State == NULL_PTR) {
        e_Ret = LWD_E_PLAUS;
    } else {
        pst_State->u8_DriveEnable = LWD_ENABLE_OFF;
        pst_State->u8_DriveEnableInv = LWD_ENABLE_INV_OFF;
        (void)Dem_SetEventStatus(u8_DemEventId, DEM_EVENT_STATUS_FAILED);
    }
    return e_Ret;
}

LwdReturnType LWD_EnableDrive(LwdSafetyState *pst_State,
                              uint8 u8_E2EValid,
                              uint8 u8_LatchAgreement,
                              uint8 u8_SupplyMv,
                              uint8 u8_RippleIndex)
{
    LwdReturnType e_Ret = LWD_E_OK;
    uint16 u16_Limit;

    if ((pst_State == NULL_PTR) || (u8_RippleIndex >= 4U)) {
        return LWD_E_PLAUS;
    }
    if ((u8_E2EValid == 0U) || (u8_LatchAgreement == 0U)) {
        return LWD_SafeStop(pst_State, LWD_DEM_E2E_PLAUS);
    }
    if ((uint16)u8_SupplyMv < LWD_SUPPLY_MIN_MV) {
        return LWD_SafeStop(pst_State, LWD_DEM_SUPPLY_LOW);
    }
    if (pst_State->u8_LatchStableCnt < LWD_LATCH_STABLE) {
        return LWD_E_TIMEOUT;
    }
    u16_Limit = s_au16_RippleLimit[u8_RippleIndex];
    if ((pst_State->u16_RippleEnergy > u16_Limit) ||
        (pst_State->u8_PosValid == 0U)) {
        return LWD_SafeStop(pst_State, LWD_DEM_PINCH_SENSING);
    }
    pst_State->u8_DriveEnable = LWD_ENABLE_OK;
    pst_State->u8_DriveEnableInv = LWD_ENABLE_INV_OK;
    return e_Ret;
}
```

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| 100 N closing-force limit, 4-200 mm zone, 125 mm FMVSS 118 S5.2 and 50 mm UN R21 5.8.3.1.2 reopening | Ref 1 (49 CFR 571.118 S5.1/S5.2), Ref 2 (UNECE R21 5.8) | Normative standard |
| Motor-current ripple plus Hall-speed deceleration detects pinch; cold seal and low voltage require threshold compensation | Ref 3 (Microchip anti-pinch note), [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | Vendor note plus repository pattern; thresholds *(illustrative)* |
| Single-channel latch wake bounce causes repeated parked wake-ups; dual-channel qualification and EcuM wake validation prevent network wake | [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), Ref 7 (AUTOSAR EcuM) | Repository pattern plus standard; 80 ms qualification *(illustrative)* |
| LIN 2.2A single-master bus up to 20 kbit/s and 8-byte frames; Go-to-Sleep `0x3C`, about 4 s idle to sleep and no later than 10 s, wake pulse 250 us to 5 ms | Ref 4 (LIN 2.2A), Ref 5 (LIN sleep and wake-up) | Normative / vendor documentation |
| UDS default timing P2 50 ms, P2* 5000 ms, S3 5000 ms; UDSonLIN `0x3C`/`0x3D` | Ref 6 (ISO 14229-1 and ISO 14229-7) | Normative standard |
| ASPICE 4.1 level chain, ISO 26262 safety chain, ISO/SAE 21434 security and MISRA C:2025 code rules | Ref 8 (decomposition standard), Ref 9 (ISO 26262:2018), Ref 10 (ISO/SAE 21434), Ref 11 (MISRA C) | Standards / internal normative baseline; ASIL values *(illustrative)* pending HARA |

## References

1. [49 CFR 571.118 - FMVSS No. 118 Power-operated window systems](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25
2. [UN Regulation No. 21 - Safety glazing and window systems](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25
3. [Microchip - Power window anti-pinch using motor current ripple](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - accessed 2026-12-25
4. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25
5. [Twincomm - LIN sleep mode and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - accessed 2026-12-25
6. [ISO 14229-1:2026 - UDS unified diagnostic services](https://www.iso.org/standard/87962.html) - accessed 2026-12-25 and [ISO 14229-7:2022 - UDS on LIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25
7. [AUTOSAR SWS ECU State Manager (fixed state machine)](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - accessed 2026-12-25
8. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - internal baseline, accessed 2026-12-26
9. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
10. [ISO/SAE 21434:2021 - Road vehicles cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25
11. [MISRA - MISRA C guidelines](https://www.misra.org.uk/) - accessed 2026-12-25
12. [ST - H-bridge hardware design guide AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25
13. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25
14. [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25
