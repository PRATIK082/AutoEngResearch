# Level Chain - Door Control (Body Domain / BCM + Door Module)

**Status:** Draft (illustrative thresholds and ASIL labels pending OEM HARA and communication matrix)  
**Owner:** Body domain / ECU-BODY-BCM and ECU-BODY-DDM  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain record IDs:** `CH-BODY-DOOR-001` (Functional / Algorithmic Chain), `CH-BODY-DOOR-002` (Safety Chain), `CH-BODY-DOOR-003` (Non-Functional / Interface Chain), `CH-BODY-DOOR-004` (Hardware and Domain Chain)  
**Canonical anchors:** `REQ-BODY-DOOR-001..010`, `SCN-BODY-DOOR-001..010`, `REQ-DDM-LOCK-001..018`, `REQ-BCM-DOOR-001..009`, `IF-BCM-DOOR-001..007`, `IF-DDM-LOCK-001..008`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; MISRA C:2025; CERT C; AUTOSAR Classic; ISO 14229-1; ISO 11898-1/2; ISO 17987; ISO 24089)  
**Canonical sources:** [Door Control](<../03-functions/door-control.md>), [SWC-DDM-LOCK](<../../../../ecus/door-module/swcs/SWC-DDM-LOCK.md>), [SWC-BCM-DOOR](<../../../../ecus/bcm/swcs/SWC-BCM-DOOR.md>), [Decomposition Standard](<../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md>)

## 1. Feature scope and assumptions

This chain traces vehicle-level door control (central locking, authenticated RKE/passive keyless, walk-away locking, child lock, deadlock, soft-close cinching, power sliding door permission and anti-pinch, door-ajar warning, diagnostics and fail-safe reaction) from DOM through SWE.4 for the `ECU-BODY-BCM` / `ECU-BODY-DDM` topology. It covers the canonical `REQ-BODY-DOOR-001..010` and `SCN-BODY-DOOR-001..010` blocks plus the allocated `SWC-BCM-DOOR` and `SWC-DDM-LOCK` requirements. All ASIL assignments, FTTI values, DTC identities, thresholds, pin numbers and current limits are engineering assumptions labeled `(illustrative)` or `(assumption)` pending a project HARA and OEM communication matrix; only the child-lock and power-sliding-door pinch limits are tied to cited regulations (`UN Regulation No. 11`, `49 CFR 571.206`, `QC/T 1102-2019`). The documented network split uses CAN FD between BCM and zone/cockpit plus body LIN (`LIN 2.2A` / `ISO 17987`) from BCM master to door modules, consistent with the DDM architecture; a CAN FD-to-door variant is an OEM allocation choice noted in the reality check. Non-goals: key-fob cryptography and key management (owned by access-and-security), window/mirror control and full vehicle OTA orchestration.

> Table columns for every requirement group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## 2. Requirement groups

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-DOOR-001 | DOM | Rear side doors shall provide a child locking device that prevents interior handle operation and requires separate actions to open, while exterior release remains available when unlocked (UN Regulation No. 11, 6.3.2; 49 CFR 571.206, S4.3.1). | Regulatory occupant protection for rear-seat children; vehicle-level domain constraint on door latch hardware and software. | QM / High | `REQ-BODY-DOOR-003`; `StR-BODY-DOOR-001`; `REQ-BCM-DOOR-006`; `REQ-DDM-LOCK-009` | Inspection against regulation, HIL and vehicle child-lock test | `SCN-BODY-DOOR-004`; `SCN-DDM-LOCK-004` |
| DOM-DOOR-002 | DOM | A visual door-closure warning visible to the driver shall be active when a door latch is not fully latched while the ignition/power mode is activated (UN Regulation No. 11, 2.9; 49 CFR 571.206); the warning shall extinguish only when all latches are fully latched. | Driver must be informed of an unlatched door before vehicle motion. | QM / High | `REQ-BODY-DOOR-007`; `StR-BODY-DOOR-002`; `REQ-BCM-DOOR-008`; `REQ-DDM-LOCK-003` | HIL telltale matrix, bench latch-switch test, vehicle test | `SCN-BODY-DOOR-005`; `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-010` |
| DOM-DOOR-003 | DOM | Powered sliding-door opening shall be inhibited at vehicle speed >= 3 km/h (QC/T 1102-2019, 4.1.6) and closing/reversal shall keep pinch force within 100 N (200 mm opening, normal conditions), 250 N (other conditions), 50 N (anti-pinch bar fitted) and 350 N in the opening direction (QC/T 1102-2019, 4.2.4). | Uniform vehicle-level safety boundary for powered closures; prevents powered opening while moving and limits pinch injury. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-005`; `REQ-BODY-DOOR-006`; `StR-BODY-DOOR-004` | Bench pinch-force rig, HIL speed sweep, vehicle test | `SCN-BODY-DOOR-007`; `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009` |
| DOM-DOOR-004 | DOM | OEM access policy shall permit central, remote and passive keyless locking with alarm arming (UN R116 scope where fitted) and walk-away locking within 2 s (illustrative) only when authenticated fobs are outside the interior zone and all closures are closed. | Convenience and theft-protection intent without weakening anti-lock-in protection. | QM / Medium | `REQ-BODY-DOOR-002`; `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-002`; `REQ-BCM-DOOR-007` | HIL, vehicle test, key-fob localization test | `SCN-BODY-DOOR-001`; `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-003` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-DOOR-001 | SWE.1 / SWE.3 | The door module shall sample `PrimaryLatch`, `SecondaryLatch` and `AjarSwitch` every 10 ms, accept a contact change only after 20 ms stability (illustrative), and classify `AJAR`, `PRIMARY_LATCHED` or `FULLY_LATCHED` only after an 80 ms debounce/plausibility confirmation window (illustrative); impossible switch combinations shall be reported as `DoorAjar = true` with `LatchFault`, and bouncing longer than 100 ms (illustrative) shall raise a switch fault. | Contact bounce and stuck-closed ajar switches must never produce a false closed classification or spurious wake-ups (`PP-BODY-001`). | ASIL A (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-BODY-DOOR-007`; `REQ-BCM-DOOR-008` | Unit test with bounce traces, fault injection, HIL | `SCN-DDM-LOCK-001`; `SCN-BODY-DOOR-010`; `SCN-BCM-DOOR-003` |
| ALG-DOOR-002 | SWE.1 / SWE.3 | On an E2E-valid interior lock-switch or authenticated remote request, the BCM shall command every allocated actuator and each door module shall confirm `LockState` within 300 ms (illustrative); the BCM shall retry at most 3 times (illustrative) when confirmation is absent within 200 ms (illustrative) and shall never fall back to unlock on a failed lock. | Unambiguous command arbitration prevents unintended unlock or lock-state divergence. | ASIL B (illustrative) / High | `REQ-BODY-DOOR-001`; `REQ-BCM-DOOR-005`; `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-006` | HIL timing and retry test, integration test | `SCN-BODY-DOOR-001`; `SCN-BODY-DOOR-002`; `SCN-BCM-DOOR-006` |
| ALG-DOOR-003 | SWE.1 / SWE.3 | RKE and passive keyless commands shall execute only after rolling-counter freshness, authenticator and inside/outside key localisation checks; walk-away locking shall start only when all fobs are outside and all closures are closed, and the local DDM shall veto with `LockResult = VETO_AJAR` or `VETO_HANDLE` if its debounced latch is not `FULLY_LATCHED` or a handle is pulled, publishing the result in at least two consecutive status frames. | Local latch truth is the last line of defence against lock-in and accidental locking of an ajar door. | QM / High | `REQ-BODY-DOOR-002`; `REQ-BCM-DOOR-001`; `REQ-BCM-DOOR-002`; `REQ-BCM-DOOR-003`; `REQ-BCM-DOOR-004`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-013` | HIL, key-fob range/replay test, unit test | `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-003`; `SCN-BCM-DOOR-002`; `SCN-BCM-DOOR-003`; `SCN-DDM-LOCK-006`; `SCN-DDM-LOCK-008` |
| ALG-DOOR-004 | SWE.1 / SWE.3 | The control algorithms shall enforce rear child-lock electrical interior-unlock inhibition and persistence, deadlock preconditions (`FULLY_LATCHED`, handles released, child-lock valid, speed < 5 km/h illustrative), soft-close cinch stop within 100 ms of full latch and stall stop after 1.5 s (illustrative), PSD speed/gear/flap permission and obstacle reversal, plus BCM crash unlock of all non-child-locked doors within 500 ms (illustrative). | Combines occupant protection, containment and rescue requirements across all door modes. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-003`; `REQ-BODY-DOOR-004`; `REQ-BODY-DOOR-005`; `REQ-BODY-DOOR-006`; `REQ-BCM-DOOR-006`; `REQ-BCM-DOOR-009`; `REQ-DDM-LOCK-008`; `REQ-DDM-LOCK-009`; `REQ-DDM-LOCK-018` | Bench latch/cinch rig, HIL obstacle and crash injection, vehicle test | `SCN-BODY-DOOR-004`; `SCN-BODY-DOOR-005`; `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-007`; `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009`; `SCN-DDM-LOCK-003`; `SCN-BCM-DOOR-006` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-DOOR-001 | SYS.2 / SWE.3 | End-to-end detection-to-safe-state FTTI shall be <= 500 ms (illustrative) with CAN FD supervision timeout 200 ms (illustrative), LIN command timeout 100 ms (illustrative), lock drive cap 350 ms (illustrative) and actuator overcurrent switch-off within 20 ms after 5 ms threshold (illustrative); mechanical handle release shall remain effective with power removed. | Bounds hazard exposure time and prevents thermal/battery damage while preserving mechanical egress. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-008`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-010`; `REQ-DDM-LOCK-014` | FTTI analysis, HIL fault injection, bench current sweep | `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-010`; `SCN-DDM-LOCK-005`; `SCN-DDM-LOCK-007` |
| NFR-DOOR-002 | SWE.2 / SWE.3 | The 10 ms latch/state runnable shall have WCET <= 200 us, the 10 ms command/E2E runnable <= 300 us, and the 1 ms current monitor <= 50 us; state variables shall use static allocation only (< 256 bytes RAM illustrative, no heap/dynamic allocation). | Deterministic scheduling and freedom from interference in a mixed-criticality door ECU. | ASIL A (illustrative) / Medium | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-003`; `REQ-BODY-SYS-026` | WCET measurement, static-analysis report, MPU/timing-protection inspection | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-010` |
| NFR-DOOR-003 | SYS.2 / SWE.3 | Quiescent current shall meet the OEM sleep budget (assumption; no numeric allocation without OEM spec); the BCM shall stay awake while a closure is ajar, and confirmed DTCs shall heal after 40 consecutive fault-free cycles (illustrative) with NVM CRC protection across sleep/wake. | Prevents battery drain while preserving alarm/ajar availability and serviceable fault memory. | QM / Medium | `REQ-BODY-DOOR-008`; `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-007`; `REQ-DDM-LOCK-017` | Sleep-current bench test, HIL sleep/wake and DTC healing test | `SCN-BODY-DOOR-009`; `SCN-BCM-DOOR-007`; `SCN-DDM-LOCK-010` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-DOOR-001 | SYS.2 / SWE.2 | CAN FD (`ISO 11898-1/2`, 50 ms status cycle illustrative, 200 ms timeout illustrative) shall carry `IF-BCM-DOOR-001` lock/child-lock commands, `IF-BCM-DOOR-002` door/latch status, and `IF-BCM-DOOR-005` access/ajar/alarm status between BCM, cockpit and gateway, with E2E protection and request counter on safety-relevant frames. | Backbone for cross-ECU status and diagnostic visibility with corruption and loss detection. | ASIL B (illustrative) / High | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-007`; `REQ-BCM-DOOR-005`; `REQ-BCM-DOOR-008`; `IF-BCM-DOOR-001`; `IF-BCM-DOOR-002`; `IF-BCM-DOOR-005` | CAN FD bus trace, E2E negative test, HIL timeout injection | `SCN-BODY-DOOR-001`; `SCN-BODY-DOOR-010`; `SCN-BCM-DOOR-006` |
| IF-DOOR-002 | SYS.2 / SWE.2 | Body LIN (`LIN 2.2A` / `ISO 17987`, 20 ms schedule illustrative) shall carry BCM-master `IF-DDM-LOCK-004` (`DDM_LockCmd`, frame `0x20` illustrative) and DDM-slave `IF-DDM-LOCK-005` (`DDM_DoorStatus`, frame `0x21` illustrative), protected by AUTOSAR E2E Profile 1 with alive counter; command loss > 100 ms (illustrative) starts no new drive and acceptance resumes after three consecutive valid frames. | Deterministic low-cost door link with freshness and CRC checks against stale/replayed frames. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-003`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-014`; `IF-DDM-LOCK-004`; `IF-DDM-LOCK-005` | LIN bus trace, CRC/counter fault injection, HIL loss injection | `SCN-DDM-LOCK-009`; `SCN-DDM-LOCK-002`; `SCN-BODY-DOOR-010` |
| IF-DOOR-003 | SWE.1 / SWE.2 | Hardwired `IF-DDM-LOCK-001` latch switches (10 ms poll + edge interrupt), `IF-DDM-LOCK-003` motor current ADC (1 ms, 5 ms stale timeout), `IF-DDM-LOCK-006` child-lock feedback, `IF-DDM-LOCK-007` handle release, and `IF-DDM-LOCK-002` H-bridge outputs (safe default off) shall be mediated by IoHwAb with open/short plausibility. | Direct sensing and actuation path where latched state and stall current must be observed locally. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-007`; `REQ-BODY-DOOR-004`; `REQ-BODY-DOOR-008`; `IF-DDM-LOCK-001`; `IF-DDM-LOCK-002`; `IF-DDM-LOCK-003`; `IF-DDM-LOCK-006`; `IF-DDM-LOCK-007` | Bench switch/current injection, oscilloscope timing, HIL | `SCN-BODY-DOOR-004`; `SCN-BODY-DOOR-005`; `SCN-BODY-DOOR-006`; `SCN-DDM-LOCK-001` |
| IF-DOOR-004 | SYS.2 / SWE.1 | UDS (`ISO 14229-1`) over DoCAN (`ISO 15765-2`) and LIN TP frames `0x3C`/`0x3D` (illustrative) shall expose DTC and freeze-frame reads, and require `0x27` SecurityAccess before `0x2F` actuator control or `0x31` routine control; DEM/DCM (`AUTOSAR`) shall store confirmed plausibility, stall, supply and lost-communication events (U0140 context as receiver-side lost-communication DTC). | Service diagnosis and protection of actuator-level diagnostic entry points. | QM / High | `REQ-BODY-DOOR-008`; `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-007`; `IF-DDM-DIAG-001`; `IF-DDM-DIAG-002`; `IF-DDM-DIAG-004` | UDS conformance test, security negative test, DTC readout | `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-010`; `SCN-DDM-LOCK-009`; `SCN-BCM-DOOR-004` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-DOOR-001 | SYS.1 | Safety Goal: prevent unintended powered door motion, unintended deadlock, and obstruction of occupant egress during a crash or stall across all door modes. | HARA-derived vehicle-level hazard; ASIL B baseline is an engineering assumption pending project HARA (mechanical release remains an independent fallback). | ASIL B baseline (illustrative) | `REQ-BODY-DOOR-006`; `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-009`; `StR-BODY-DOOR-004`; `StR-BODY-DOOR-005` | HARA/FTA, HIL fault injection, vehicle test | `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-007`; `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009` |
| SF-DOOR-002 | SYS.2 | TSR: on actuator fault, supply outside 9 V to 16 V (illustrative), or CAN FD loss > 200 ms (illustrative), the affected motor outputs shall be de-energised, powered motion inhibited, latches kept in current mechanical state and a DTC stored within FTTI <= 500 ms (illustrative). | Defines verifiable safe state (no unintended powered motion, latches engaged, manual operability preserved). | ASIL B baseline (illustrative) / FTTI <= 500 ms (illustrative) | `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-008`; `REQ-DDM-LOCK-016`; `REQ-BODY-SYS-027` | HIL network/supply fault injection, bench voltage sweep | `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009`; `SCN-BODY-DOOR-010` |
| SF-DOOR-003 | SWE.1 | SSR: E2E/SecOC validity and alive counter shall be verified before any lock drive; invalid latch plausibility shall fail-safe to `DoorAjar = true`; deadlock shall be refused when ajar or speed >= 5 km/h (illustrative); crash unlock shall exclude child-locked doors. | Software-level safety mechanisms for communication loss, sensor implausibility and conflicting safety commands. | ASIL A/B (illustrative) | `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-018`; `REQ-BCM-DOOR-009`; `REQ-BODY-SYS-021` | SIL fault injection, E2E negative test, HIL | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-008`; `SCN-DDM-LOCK-009`; `SCN-BCM-DOOR-006` |
| SF-DOOR-004 | SWE.3 / SWE.4 | Module safety mechanism and code guard: dual-inverted lock-enable storage, bounded 350 ms drive timer, 20 ms overcurrent switch-off, static allocation and MPU/timing-protection partitioning for safety-relevant latch/lock state (`REQ-BODY-SYS-026` FFI). | Prevents latent single-point corruption and runaway actuation; enforces freedom from interference from QM convenience functions. | ASIL A/B (illustrative) | `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-015`; `REQ-BODY-SYS-026` | Unit test, static analysis (MISRA C:2025), fault injection | `SCN-DDM-LOCK-007`; `SCN-DDM-LOCK-009` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-DOOR-001 | HWE.1 | Three latch switch contacts (`PrimaryLatch`, `SecondaryLatch`, `AjarSwitch`), interior/exterior handle microswitch and rear child-lock feedback switch shall be sampled with pull-up/open-circuit detection and EMC filtering; a harness open shall default to no electrical lock change. | Enables debounce and plausibility detection of impossible latch combinations. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-007`; `REQ-BODY-DOOR-008`; `IF-DDM-LOCK-001` | Schematic inspection, bench switch-fault and EMC test | `SCN-BODY-DOOR-010`; `SCN-DDM-LOCK-001` |
| HWE-DOOR-002 | HWE.2 | The lock H-bridge/relay output shall have a hardware pull-down so all drives are off in reset, with 1 ms current-sense ADC for stall/open-load/short detection; the PSD drive path shall meet the QC/T 1102-2019 pinch-force limits with independent reversal sensing. | Hardware safe default and measurable actuator current protect against runaway drive and pinch injury. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-004`; `REQ-BODY-DOOR-006`; `REQ-BODY-DOOR-009`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-015`; `IF-DDM-LOCK-002`; `IF-DDM-LOCK-003` | Bench current injection, stall/thermal test, pinch-force rig | `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-007`; `SCN-DDM-LOCK-007` |
| HWE-DOOR-003 | HWE.3 | SBC supply/wake/watchdog shall monitor the 9 V to 16 V valid window (illustrative), filter wake-pin glitches for 10 ms (illustrative) and hold resets safely; CAN FD transceiver (`ISO 11898-2`) and LIN 2.2A transceiver shall provide bus fault tolerance and sleep/wake. | Brown-out and bus faults must not cause partial actuation or battery drain. | ASIL B baseline (illustrative) / Medium | `REQ-BODY-DOOR-009`; `REQ-DDM-LOCK-016`; `REQ-DDM-LOCK-017`; `REQ-BODY-SYS-007` | HIL voltage sweep, cold-crank test, transceiver fault test | `SCN-BODY-DOOR-009`; `SCN-DDM-LOCK-010` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-DOOR-001 | SYS.1 | The vehicle shall command every allocated central-locking actuator on a valid interior-switch or authenticated keyless request and report resulting lock state within 300 ms (illustrative) of the debounced request, or within 1 s (illustrative) of an authenticated RKE/PKE request. | Customer-visible central and keyless locking response. | QM / High | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-002`; `StR-BODY-DOOR-003` | HIL timing test, vehicle test | `SCN-BODY-DOOR-001`; `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-003` |
| SYS1-DOOR-002 | SYS.1 | The vehicle shall enforce rear child lock, soft-close cinching, PSD permission/reversal, door-ajar telltale within 200 ms (illustrative) of debounced ajar detection, and diagnostic fault storage with UDS readout. | Regulatory and convenience system behaviour visible to occupants and service technicians. | QM / ASIL B PSD (illustrative) / High | `REQ-BODY-DOOR-003`; `REQ-BODY-DOOR-004`; `REQ-BODY-DOOR-005`; `REQ-BODY-DOOR-006`; `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-008` | HIL telltale matrix, bench cinch/pinch rig, UDS test | `SCN-BODY-DOOR-004`; `SCN-BODY-DOOR-005`; `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-007`; `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009` |
| SYS2-DOOR-001 | SYS.2 | Allocate access arbitration, authentication supervision, key-zone evaluation, alarm and crash-unlock coordination to `ECU-BODY-BCM` (`SWC-BCM-DOOR`, CAN FD and body LIN master), local latch sensing, debounce, lock/deadlock/child-lock actuation and status reporting to `ECU-BODY-DDM` (`SWC-DDM-LOCK`, LIN slave), and powered-sliding-door control to the PSD controller. | Single owner per concern; local actuator control stays with the ECU that owns the sensors. | QM / ASIL B (illustrative) / High | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-005`; `REQ-BCM-DOOR-005`; `REQ-DDM-LOCK-003`; `ECU-BODY-BCM`; `ECU-BODY-DDM` | Architecture inspection, HIL integration test | `SCN-BODY-DOOR-001`; `SCN-BODY-DOOR-007`; `SCN-BCM-DOOR-001` |
| SYS2-DOOR-002 | SYS.2 | Allocate supervision and safe state: CAN FD timeout 200 ms (illustrative) and E2E error at BCM -> Degraded with ajar-unknown and no unintended unlock; LIN timeout 100 ms (illustrative) and CRC/counter error at DDM -> no new drive, hold last confirmed lock state and notify `SWC-DDM-DIAG`; supply outside 9 V to 16 V -> abort active drive safely; mechanical handle release stops any active lock drive. | Bounds communication and supply faults to a defined safe state at each ECU. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-008`; `REQ-DDM-LOCK-010`; `REQ-DDM-LOCK-014`; `REQ-DDM-LOCK-016`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-027` | HIL network/supply fault injection, bench test | `SCN-BODY-DOOR-008`; `SCN-BODY-DOOR-009`; `SCN-BODY-DOOR-010`; `SCN-DDM-LOCK-009` |
| SYS2-DOOR-003 | SYS.2 | Allocate diagnostic supervision (`SWC-BCM-DIAG`, `SWC-DDM-DIAG`, DEM/DCM) with freeze-frame DTCs and 40-cycle healing (illustrative), and allocate valid crash-signal handling (`SWC-BCM-DOOR`) to request unlock of all non-child-locked doors within 500 ms (illustrative). | Serviceability plus rescue access without defeating child-lock protection. | ASIL B (illustrative) / High | `REQ-BODY-DOOR-008`; `REQ-BCM-DOOR-009`; `REQ-BCM-DOOR-006`; `REQ-DDM-LOCK-015` | HIL crash injection, UDS conformance, DTC healing test | `SCN-BODY-DOOR-006`; `SCN-BCM-DOOR-006`; `SCN-BCM-DOOR-007` |
| SYS2-DOOR-004 | SYS.2 | Allocate command protection: authenticated RKE/PKE via access-and-security, E2E/SecOC on CAN FD and E2E Profile 1 on body LIN, `0x27` SecurityAccess gate before `0x2F`/`0x31` actuator control, and security-event logging on rejected/replayed frames. | Protects externally reachable lock and powered-door attack surfaces per ISO/SAE 21434 and UN R116 intent. | QM / High | `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-001`; `REQ-BCM-DOOR-007`; `REQ-BCM-DOOR-004`; `REQ-DDM-LOCK-004` | Penetration/replay/fuzzing negative test, TARA review | `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-003`; `SCN-BCM-DOOR-004`; `SCN-BCM-DOOR-005` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-DOOR-001 | SWE.1 | `SWC-DDM-LOCK` shall debounce latch inputs (20 ms contact stability plus 80 ms plausibility confirmation, illustrative), classify latch state with fail-safe `DoorAjar = true`, publish E2E-protected `DDM_DoorStatus` every 20 ms (illustrative), and reject CRC-error or stale-counter `DDM_LockCmd` frames. | Software requirements for sensor plausibility and command integrity. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-003`; `REQ-DDM-LOCK-004`; `REQ-BCM-DOOR-008` | SIL unit test, E2E negative test | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-009`; `SCN-BODY-DOOR-010` |
| SWE1-DOOR-002 | SWE.1 | `SWC-DDM-LOCK` shall implement bounded lock/unlock/deadlock actuation, stall/electrical fault reaction, walk-away anti-lock-in veto, child-lock inhibition, 100 ms communication-loss safe reaction, low-voltage blocking and NVM/switch state reconstruction before command acceptance after reset. | Allocating every local failure mode to an explicit software safety/convenience reaction. | ASIL A / QM mixed (illustrative) / High | `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-006`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-008`; `REQ-DDM-LOCK-009`; `REQ-DDM-LOCK-011`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-013`; `REQ-DDM-LOCK-014`; `REQ-DDM-LOCK-015`; `REQ-DDM-LOCK-016`; `REQ-DDM-LOCK-017`; `REQ-DDM-LOCK-018` | SIL test, HIL fault injection | `SCN-DDM-LOCK-002`; `SCN-DDM-LOCK-003`; `SCN-DDM-LOCK-006`; `SCN-DDM-LOCK-007`; `SCN-DDM-LOCK-008`; `SCN-DDM-LOCK-010` |
| SWE2-DOOR-001 | SWE.2 | AUTOSAR Classic architecture shall partition BCM (`SWC-BCM-DOOR`, `SWC-BCM-DIAG`, `SWC-BCM-PWR`, `SWC-BCM-LIGHT`) and DDM (`SWC-DDM-LOCK`, `SWC-DDM-DIAG`, `SWC-DDM-WIN`, `SWC-DDM-MIR`) behind RTE/VFB sender-receiver ports; SWCs shall not access peripherals or peer SWC memory directly. | Enforces encapsulation, single ownership and mixed-criticality partitioning. | QM / ASIL B (illustrative) / High | `REQ-BCM-DOOR-001`; `REQ-BCM-DOOR-002`; `REQ-BCM-DOOR-003`; `REQ-BCM-DOOR-004`; `REQ-BCM-DOOR-005`; `REQ-BCM-DOOR-006`; `REQ-BCM-DOOR-007`; `REQ-BCM-DOOR-008`; `REQ-BCM-DOOR-009`; `REQ-DDM-LOCK-001` | Architecture inspection, RTE integration test | `SCN-BCM-DOOR-001`; `SCN-DDM-LOCK-002` |
| SWE2-DOOR-002 | SWE.2 | BSW layering shall provide `Com`, `PduR`, `CanIf`, `LinIf`, `Dcm`, `Dem`, `NvM`, `EcuM`, `WdgM` and `IoHwAb`; DDM runnables shall run at 10 ms (debounce/state and command/E2E), 1 ms (current monitor) and 20 ms (status publication) with MPU/timing protection for ASIL-tagged data. | Maps timing and safety partitions onto concrete OS/BSW resources. | ASIL A/B (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-003`; `REQ-BCM-DOOR-008`; `REQ-BODY-SYS-026` | WCET/trace analysis, integration test | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-010` |
| SWE3-DOOR-001 | SWE.3 | The `Ddm_LockStateMachine` module shall expose initialized ports, an explicit state table (`UNQUALIFIED`, `UNLOCKED_CLOSED`, `LOCK_PENDING`, `LOCKED`, `DEADLOCKED`, `WALK_AWAY_PENDING`, `DEGRADED_COMM`, `AJAR_UNSAFE`, `SAFE_STATE`, `DIAG_OVERRIDE`), the 80 ms plausibility/debounce timer, dual-inverted lock-enable storage and typed return codes (`E_OK`, `E_NOT_OK`, `E_REJECTED_E2E`, `E_REJECTED_AJAR`, `E_BUSY`). | Detailed design that makes every guard, timeout and safe transition auditable. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-014`; `REQ-DDM-LOCK-017` | Unit test with fault traces, design inspection | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-008`; `SCN-DDM-LOCK-009` |
| SWE3-DOOR-002 | SWE.3 | The `Ddm_ActuatorControl` module shall enforce a 350 ms maximum drive time (illustrative), 20 ms overcurrent trip after 5 ms threshold (illustrative), one walk-away retry, mechanical-release abort, soft-close cinch stop and PSD obstacle reversal with static const lookup thresholds. | Prevents runaway actuation and binds hardware protection to module logic. | ASIL B baseline (illustrative) / High | `REQ-BODY-DOOR-004`; `REQ-BODY-DOOR-006`; `REQ-DDM-LOCK-005`; `REQ-DDM-LOCK-006`; `REQ-DDM-LOCK-007`; `REQ-DDM-LOCK-010`; `REQ-DDM-LOCK-015` | Unit test, bench motor rig, HIL current injection | `SCN-DDM-LOCK-007`; `SCN-BODY-DOOR-005`; `SCN-BODY-DOOR-006`; `SCN-BODY-DOOR-007` |
| SWE4-DOOR-001 | SWE.4 | Code-level guards shall use MISRA C:2025 / CERT C compliant static allocation, explicit initialization, bounded loops, E2E/SecOC verification before actuation, Dem event reporting for confirmed faults (including U0140-context receiver-side lost communication), and dual-inverted safety storage for the lock-enable predicate. | Defensive implementation guards against memory faults, stale commands and single-bit corruption. | ASIL A/B (illustrative) / High | `REQ-DDM-LOCK-004`; `REQ-DDM-LOCK-014`; `REQ-BODY-DOOR-008`; `REQ-BODY-DOOR-010` | Static analysis, MISRA check, unit/fault-injection test | `SCN-DDM-LOCK-009`; `SCN-BODY-DOOR-010`; `SCN-BCM-DOOR-004` |
| SWE4-DOOR-002 | SWE.4 | The 80 ms debounce/plausibility check and deadlock/walk-away veto shall be implemented with fixed-width unsigned counters, saturation-safe bounds and no floating point or dynamic allocation, defaulting to `DoorAjar = true` and outputs off on any implausible or timed-out input. | Guarantees deterministic execution and fail-safe default under sensor faults. | ASIL A (illustrative) / High | `REQ-DDM-LOCK-001`; `REQ-DDM-LOCK-002`; `REQ-DDM-LOCK-012`; `REQ-DDM-LOCK-018` | Static analysis, MISRA check, SIL boundary test | `SCN-DDM-LOCK-001`; `SCN-DDM-LOCK-003`; `SCN-DDM-LOCK-008` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-DOOR-001 | SYS.2 / SWE.1 | Lock, unlock, deadlock and powered-door commands shall be accepted only from authenticated and integrity-protected sources; RKE rolling counters and authenticators shall be verified, replayed or forged frames rejected, rate-limited and logged as security events, and key-fob localisation shall gate walk-away and permissive-start authorization. | Mitigates relay, replay and spoofing attacks (UN R155 CSMS and UN R116 anti-theft intent; key management owned by access-and-security). | QM / High | `REQ-BODY-DOOR-002`; `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-001`; `REQ-BCM-DOOR-004`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019` | RF bench replay/relay test, HIL fuzzing, TARA review | `SCN-BODY-DOOR-002`; `SCN-BODY-DOOR-003`; `SCN-BCM-DOOR-004`; `SCN-BCM-DOOR-005` |
| SEC-DOOR-002 | SYS.2 / SWE.1 | `0x27` SecurityAccess shall precede any `0x2F` actuator control or `0x31` routine that can move a latch or powered door; session/security state shall re-lock on timeout/reset, and invalid diagnostic attempts shall be counted and logged. | Protects workshop/diagnostic entry points from unauthorised actuation. | QM / High | `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-007`; `IF-DDM-DIAG-003`; `IF-DDM-DIAG-004` | UDS security negative test, penetration test | `SCN-BCM-DOOR-004`; `SCN-BCM-DOOR-007`; `SCN-BODY-DOOR-010` |
| SEC-DOOR-003 | SYS.2 / SWE.2 | CAN FD safety/access frames shall carry E2E/SecOC protection as configured by the vehicle communication matrix, LIN frames shall use E2E Profile 1 and alive counters, and software update interfaces shall respect authenticated update/rollback handshakes per ISO 24089 / UN R156 without weakening door security state. | Preserves command authenticity and integrity across network and update boundaries. | QM / Medium | `REQ-BODY-DOOR-010`; `REQ-BCM-DOOR-005`; `REQ-DDM-LOCK-004`; `REQ-BODY-SYS-021` | Bus fuzzing, E2E negative test, update-handshake review | `SCN-BODY-DOOR-010`; `SCN-DDM-LOCK-009`; `SCN-BCM-DOOR-006` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOOR-001 | Functional and algorithmic chain record for door control, DOM -> SWE.4 | `REQ-BODY-DOOR-001..010`; `REQ-BCM-DOOR-001..009`; `REQ-DDM-LOCK-001..018` | Chain trace review |
| SYS.1 | SYS1-DOOR-001 | Vehicle-level central and keyless locking with 300 ms / 1 s feedback targets (illustrative), ajar telltale, child lock and PSD constraints | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-007`, `SCN-BODY-DOOR-001..010` | HIL and vehicle test |
| SYS.2 | SYS2-DOOR-001 | Allocation to BCM arbitration/LIN master, DDM local latch and actuation, and PSD controller | `REQ-BCM-DOOR-005`, `REQ-DDM-LOCK-003`, `REQ-BODY-DOOR-005`, `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-007` | Architecture inspection, HIL integration test |
| SWE.1 | SWE1-DOOR-001 | 20 ms contact debounce + 80 ms plausibility confirmation, fail-safe ajar, E2E-valid command acceptance | `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-004`, `SCN-DDM-LOCK-001` | SIL fault-injection test |
| SWE.3 | SWE3-DOOR-001 | State machine, veto guards, 350 ms drive cap, dual-inverted lock-enable storage and typed return codes | `REQ-DDM-LOCK-005`, `REQ-DDM-LOCK-012`, `REQ-DDM-LOCK-014`, `SCN-DDM-LOCK-008` | Unit test, design review |
| SWE.4 | SWE4-DOOR-002 | Fixed-width saturation-safe 80 ms counters, static allocation, fail-safe `DoorAjar = true` and outputs off | `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-018`, `SCN-DDM-LOCK-001` | Static analysis, MISRA C:2025 check, SIL boundary test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-BODY-DOOR-002 | ISO 26262 safety chain record for door control, Safety Goal -> code guard | `REQ-BODY-DOOR-006`; `REQ-BODY-DOOR-009`; `REQ-BCM-DOOR-009` | Chain trace review |
| SYS.1 | SF-DOOR-001 | Safety Goal: no unintended powered motion, deadlock or egress obstruction | ASIL B baseline (illustrative) | `REQ-BODY-DOOR-006`, `REQ-BODY-DOOR-009`, `REQ-BCM-DOOR-009`, `SCN-BODY-DOOR-006..009` | HARA, FTA, HIL |
| SYS.2 | SF-DOOR-002 | TSR: de-energise outputs, inhibit powered motion, hold mechanical latch state on actuator/supply/communication fault | ASIL B baseline (illustrative); FTTI <= 500 ms (illustrative) | `REQ-BODY-DOOR-009`, `REQ-BCM-DOOR-008`, `REQ-DDM-LOCK-016`, `SCN-BODY-DOOR-008..010` | HIL fault injection, voltage sweep |
| SWE.1 | SF-DOOR-003 | SSR: E2E before actuation, latch plausibility fail-safe ajar, deadlock/ajar and crash/child-lock interlocks | ASIL A/B (illustrative) | `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-004`, `REQ-DDM-LOCK-018`, `SCN-DDM-LOCK-001`, `SCN-BCM-DOOR-006` | SIL fault injection, E2E negative test |
| SWE.3 | SF-DOOR-004 | Dual-inverted lock-enable storage, 350 ms drive timer, 20 ms overcurrent trip, MPU/timing-protection partition | ASIL A/B (illustrative) | `REQ-DDM-LOCK-007`, `REQ-DDM-LOCK-015`, `REQ-BODY-SYS-026`, `SCN-DDM-LOCK-007` | Unit test, MPU inspection |
| SWE.4 | SWE4-DOOR-001 | Defensive code guard: static allocation, E2E check before drive, Dem U0140-context event, inverted-enable equality check | ASIL A/B (illustrative) | `REQ-DDM-LOCK-004`, `REQ-DDM-LOCK-014`, `REQ-BODY-DOOR-008`, `SCN-DDM-LOCK-009` | Static analysis, MISRA C:2025 check, fault injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOOR-003 | Non-functional and interface chain record for door control, timing -> UDS/DEM | `REQ-BODY-DOOR-008`; `REQ-BCM-DOOR-005`; `REQ-DDM-LOCK-003` | Chain trace review |
| SYS.1 | NFR-DOOR-001 | 300 ms lock feedback, 200 ms ajar telltale, 500 ms crash unlock and <= 500 ms safe-state FTTI (all illustrative) | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BCM-DOOR-009`, `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-006` | HIL timing and FTTI analysis |
| SYS.2 | IF-DOOR-001 | CAN FD 50 ms status / 200 ms timeout, E2E protection on `IF-BCM-DOOR-001/002/005` | `REQ-BCM-DOOR-005`, `REQ-BCM-DOOR-008`, `REQ-BODY-DOOR-009`, `SCN-BODY-DOOR-010` | Bus trace, timeout injection |
| SWE.1 | IF-DOOR-002 | Body LIN 20 ms schedule, `0x20`/`0x21` illustrative frames, E2E Profile 1, 100 ms command timeout and 3-frame recovery | `REQ-DDM-LOCK-003`, `REQ-DDM-LOCK-004`, `REQ-DDM-LOCK-014`, `SCN-DDM-LOCK-009` | LIN trace, CRC/counter fault injection |
| SWE.3 | NFR-DOOR-002 | 10 ms / 1 ms / 20 ms runnables; WCET <= 200/50/300 us and < 256 bytes static RAM (illustrative) | `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-003`, `REQ-BODY-SYS-026` | WCET measurement, static analysis |
| SWE.4 | IF-DOOR-004 | UDS `0x27`/`0x2F`/`0x31` gating, DEM/DCM freeze-frame storage and U0140-context receiver-side event reporting | `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-010`, `SCN-DDM-LOCK-009`, `SCN-BCM-DOOR-004` | UDS conformance, security negative test |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-BODY-DOOR-004 | Hardware and domain chain record for door control, DOM -> HWE.3 | `REQ-BODY-DOOR-003`; `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-009` | Chain trace review |
| DOM | DOM-DOOR-001 | UN R11 6.3.2 / FMVSS 206 S4.3.1 child-lock and UN R11 2.9 / FMVSS 206 door-closure warning domain constraints | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-007`, `SCN-BODY-DOOR-004`, `SCN-BODY-DOOR-010` | Regulatory inspection, vehicle test |
| SYS.1 | SYS1-DOOR-002 | Vehicle-level child lock, soft close, PSD permission/pinch, ajar warning and diagnostics | `REQ-BODY-DOOR-003..008`, `SCN-BODY-DOOR-004..009` | HIL, bench and vehicle test |
| SYS.2 | SYS2-DOOR-002 | Safe-state allocation for CAN FD 200 ms, LIN 100 ms, 9 V to 16 V supply window and mechanical handle override (illustrative) | `REQ-BODY-DOOR-009`, `REQ-DDM-LOCK-010`, `REQ-DDM-LOCK-014`, `REQ-DDM-LOCK-016` | HIL network/supply fault injection |
| HWE.1 | HWE-DOOR-001 | Triple latch contacts, handle microswitch and child-lock feedback with open-circuit detection and EMC filtering | `REQ-DDM-LOCK-001`, `REQ-BODY-DOOR-008`, `IF-DDM-LOCK-001` | Schematic inspection, bench switch-fault test |
| HWE.2 | HWE-DOOR-002 | Lock H-bridge/relay with pull-down safe-off, 1 ms current-sense ADC, stall/open/short detection and PSD pinch-force path | `REQ-BODY-DOOR-006`, `REQ-DDM-LOCK-007`, `REQ-DDM-LOCK-015`, `IF-DDM-LOCK-002` | Bench stall/thermal and pinch-force rig |
| HWE.3 | HWE-DOOR-003 | SBC supply/wake/watchdog, 10 ms wake glitch filter, CAN FD and LIN transceivers | `REQ-BODY-DOOR-009`, `REQ-DDM-LOCK-016`, `REQ-DDM-LOCK-017` | HIL voltage sweep, cold-crank test |

## Vehicle-to-Stack Context Diagram

Mermaid `flowchart` tracing vehicle/intent down to code-level guards for `CH-BODY-DOOR-001`, `SYS1-DOOR-001` and `SYS1-DOOR-002`.

```mermaid
flowchart TD
    V["Vehicle and Driver: lock, unlock, walk away, close door"] --> DOM["DOM: UN R11 / FMVSS 206 child lock and ajar warning, QC/T 1102 PSD limits, OEM access policy"]
    DOM --> S1["SYS.1: central locking, keyless entry, ajar telltale, PSD permission and safe state"]
    S1 --> S2["SYS.2: ECU-BODY-BCM arbitration and LIN master, ECU-BODY-DDM local latch and actuator, PSD controller"]
    S2 --> HW["HWE: latch switches, handle switch, H-bridge and current sense, SBC and CAN FD / LIN"]
    S2 --> SW["SWE.1 / SWE.2: SWC-BCM-DOOR and SWC-DDM-LOCK over AUTOSAR RTE"]
    HW --> MOD["SWE.3: Ddm_LockStateMachine and Ddm_ActuatorControl modules"]
    SW --> MOD
    MOD --> CODE["SWE.4: MISRA C 2025 guards, 80 ms plausibility, dual-inverted lock enable, Dem U0140 context"]
    CODE --> ACT["Safe actuation or de-energised outputs and DTC"]
```

## System Architecture Diagram

Mermaid `flowchart` for `SYS2-DOOR-001`, `SYS2-DOOR-002` and `HWE-DOOR-001..003`: latch switches and handle/child-lock inputs into the door module, lock actuator via H-bridge, BCM as CAN FD participant and body LIN master, plus the explicit safe-state path.

```mermaid
flowchart LR
    subgraph VEH["Vehicle inputs"]
        LS["Latch switches: PrimaryLatch, SecondaryLatch, AjarSwitch"]
        HS["Handle microswitches and rear child-lock feedback"]
        SWI["Central lock switch and ajar switches"]
        RKE["RF receiver and keyless ECU: authenticated requests"]
        CRASH["Crash signal"]
    end
    subgraph BCM["ECU-BODY-BCM"]
        BCD["SWC-BCM-DOOR: access arbitration and supervision"]
        BDIAG["SWC-BCM-DIAG and Dem / Dcm"]
        CANFD["CAN FD transceiver: ISO 11898"]
        LINM["Body LIN master transceiver: LIN 2.2A"]
    end
    subgraph BUS["Networks"]
        CFDBUS["CAN FD body bus"]
        LINBUS["Body LIN 20 ms schedule, illustrative"]
    end
    subgraph DDM["ECU-BODY-DDM"]
        DLOCK["SWC-DDM-LOCK: debounce, plausibility, lock state machine"]
        DDIAG["SWC-DDM-DIAG"]
        HB["Lock H-bridge and current-sense ADC"]
        SBC["SBC: 9 V to 16 V monitor, watchdog, wake, illustrative"]
    end
    ACT["Lock actuator and deadlock motor"]
    PSD["Power sliding door controller: permission and anti-pinch"]
    SAFE["Safe-state path: outputs off, latches hold, manual release, DTC"]
    CFGBUS["Gateway and cockpit telltale"]

    LS --> DLOCK
    HS --> DLOCK
    SWI --> BCD
    RKE --> BCD
    CRASH --> BCD
    BCD <-->|"IF-BCM-DOOR-001 / 002 / 005, E2E"| CFDBUS
    BCD <-->|"IF-BCM-DOOR-004 key zone"| CFDBUS
    CFDBUS <--> CANFD
    CFDBUS <--> PSD
    CFDBUS <--> CFGBUS
    CANFD <--> BCD
    BCD <-->|"DDM_LockCmd 0x20 / DDM_DoorStatus 0x21, E2E Profile 1"| LINM
    LINM --> LINBUS
    LINBUS <--> DLOCK
    DLOCK --> DDIAG
    BDIAG <--> BCD
    DDIAG --> LINBUS
    DLOCK --> HB
    HB --> ACT
    SBC --> DLOCK
    SBC --> HB
    DLOCK -->|"timeout, supply fault, stall, ajar implausible"| SAFE
    BCD -->|"CAN FD loss or E2E failure: Degraded, no unintended unlock"| SAFE
    SAFE --> ACT
```

## Functional and Algorithmic Flow Diagram

Mermaid `flowchart` for `ALG-DOOR-001..004` with contact debounce, the 80 ms debounce/plausibility gate (illustrative), door-ajar plausibility, command veto and the safe-state branch.

```mermaid
flowchart TD
    START["10 ms latch and command poll"] --> E2E{"E2E CRC, counter and freshness valid?"}
    E2E -->|"no"| REJECT["Reject frame, count reject, no drive"]
    E2E -->|"yes"| DEB["20 ms contact stability filter, illustrative"]
    DEB --> PLAUS{"80 ms debounce and plausibility pass, illustrative"}
    PLAUS -->|"impossible combination or bounce over 100 ms"| AJAR["Fail-safe DoorAjar = true, LatchFault"]
    PLAUS -->|"valid"| CLS["Classify AJAR, PRIMARY_LATCHED or FULLY_LATCHED"]
    AJAR --> DTC["Report FaultEvent to Dem and store DTC with freeze frame"]
    CLS --> SUPPLY{"Supply 9 V to 16 V and no actuator fault, illustrative"}
    SUPPLY -->|"no"| SAFE["Safe state: outputs off, hold lock state, manual release"]
    SUPPLY -->|"yes"| PRE{"Local preconditions: FULLY_LATCHED, handle released, child lock valid, speed below 5 km/h"}
    PRE -->|"no"| VETO["Veto: LockResult REJECTED or VETO_AJAR or VETO_HANDLE"]
    PRE -->|"yes"| DRIVE["Bounded drive: max 350 ms, end-of-travel or 20 ms overcurrent trip"]
    DRIVE --> CONF["Publish confirmed LockState, DoorAjar, ChildLockState via E2E"]
    REJECT --> COMMLOSS{"No valid command for 100 ms, illustrative"}
    COMMLOSS -->|"yes"| SAFE
    COMMLOSS -->|"no"| START
    VETO --> CONF
    SAFE --> DTC
```

## Interaction Sequence Diagram

Mermaid `sequenceDiagram` for `CH-BODY-DOOR-003`, `IF-DOOR-002`, `SCN-DDM-LOCK-001`, `SCN-DDM-LOCK-009` and `SCN-BODY-DOOR-010`, including latch bounce fault injection, 80 ms plausibility and U0140-context lost-communication recovery.

```mermaid
sequenceDiagram
    participant DRV as Driver and Vehicle
    participant LATCH as Latch Switch Harness
    participant DDM as ECU-BODY-DDM SWC-DDM-LOCK
    participant LIN as Body LIN 0x20 / 0x21
    participant BCM as ECU-BODY-BCM SWC-BCM-DOOR
    participant DEM as Dem / SWC-DDM-DIAG
    participant TST as Tester UDS

    DRV->>BCM: Interior lock switch or authenticated RKE request
    BCM->>BCM: Verify rolling counter, authenticator, key zone, all closures closed
    BCM->>LIN: DDM_LockCmd with E2E Profile 1 and alive counter
    LIN->>DDM: Deliver command
    Note over LATCH,DDM: Fault injection: latch contact bounces longer than 100 ms, illustrative
    LATCH-->>DDM: Alternating PrimaryLatch and AjarSwitch edges
    DDM->>DDM: 20 ms contact filter and 80 ms plausibility check, illustrative
    DDM->>DEM: Report LatchFault and fail-safe DoorAjar = true
    DDM->>LIN: DDM_DoorStatus with DoorAjar = true, LockResult = VETO_AJAR
    LIN->>BCM: Status delivered
    BCM->>DRV: Cancel lock, show ajar warning, keep alarm disarmed
    Note over LIN,DDM: Fault injection: BCM LIN command absent for 100 ms, illustrative
    LIN--xDDM: Command timeout
    DDM->>DDM: Block new drives, hold last confirmed LockState
    DDM->>DEM: Report U0140-context lost-communication event
    TST->>DEM: Read DTC and freeze frame via UDS 0x19 after 0x27 SecurityAccess
    DEM-->>TST: Return confirmed event data
    Note over LIN,DDM: Recovery: three consecutive E2E-valid frames and plausible latch for 80 ms
    LIN->>DDM: Fresh DDM_LockCmd with new alive counter
    DDM->>DDM: Requalify latch state and re-enable command acceptance
    DDM->>LIN: DDM_DoorStatus with updated LockState and cleared fail-safe flag
    LIN->>BCM: Status delivered
    BCM->>DRV: Update lock state and clear ajar warning
```

## SWC and Software Architecture Diagram

Mermaid `flowchart` of the AUTOSAR Classic layering for `SWE2-DOOR-001` and `SWE2-DOOR-002`, showing SWCs, RTE/VFB, runnables, BSW and MCAL.

```mermaid
flowchart TD
    subgraph APP["Application Layer - BCM"]
        BDOOR["SWC-BCM-DOOR: RkeCmd, KeyZone, LockCmd, DoorStatus"]
        BPWR["SWC-BCM-PWR: power mode and wake"]
        BLIGHT["SWC-BCM-LIGHT: hazard feedback"]
        BDIAG["SWC-BCM-DIAG: Dcm, Dem coordination"]
    end
    subgraph RTE["AUTOSAR RTE / VFB"]
        RTEB["BCM RTE ports: IF-BCM-DOOR-001..007"]
        RTED["DDM RTE ports: IF-DDM-LOCK-001..008"]
    end
    subgraph APP2["Application Layer - ECU-BODY-DDM"]
        DLOCK["SWC-DDM-LOCK"]
        DRUN1["10 ms Runnable_DebounceState: 20 ms contact and 80 ms plausibility"]
        DRUN2["10 ms Runnable_CommandE2E: CRC, counter, veto"]
        DRUN3["1 ms Runnable_CurrentMonitor: stall and end of travel"]
        DRUN4["20 ms Runnable_StatusPublish: E2E Profile 1"]
        DDIAG["SWC-DDM-DIAG"]
    end
    subgraph BSW["BSW Services"]
        COM["Com / PduR / CanIf / LinIf"]
        DCM["Dcm / Dem / NvM"]
        OS["Os / WdgM / EcuM / IoHwAb"]
    end
    MCAL["MCAL: Can, Lin, Adc, Dio, Pwm, Fls"]
    HWIO["Latch switches, handle switches, current sense, lock H-bridge, SBC"]

    BDOOR <--> RTEB
    BPWR <--> RTEB
    BLIGHT <--> RTEB
    BDIAG <--> RTEB
    RTEB <--> COM
    RTEB <--> DCM
    COM <-->|"CAN FD and body LIN"| RTED
    DCM <--> RTED
    RTED <--> DLOCK
    RTED <--> DDIAG
    DLOCK --> DRUN1
    DLOCK --> DRUN2
    DLOCK --> DRUN3
    DLOCK --> DRUN4
    DLOCK <--> DDIAG
    DRUN1 --> OS
    DRUN2 --> OS
    DRUN3 --> OS
    DRUN4 --> COM
    DDIAG <--> DCM
    OS <--> MCAL
    MCAL <--> HWIO
```

## State Flow and State Machine

Mermaid `stateDiagram-v2` for `SWE3-DOOR-001` and `SWE3-DOOR-002`, covering normal, degraded, ajar-unsafe and safe states.

```mermaid
stateDiagram-v2
    [*] --> UNQUALIFIED: reset / wake
    UNQUALIFIED --> UNLOCKED_CLOSED: NVM CRC ok and latch FULLY_LATCHED for 80 ms
    UNQUALIFIED --> AJAR_UNSAFE: latch implausible or not FULLY_LATCHED
    UNLOCKED_CLOSED --> LOCK_PENDING: E2E-valid LockReq and preconditions pass
    UNLOCKED_CLOSED --> WALK_AWAY_PENDING: E2E-valid WalkAwayLockReq and all-closed
    WALK_AWAY_PENDING --> LOCK_PENDING: FULLY_LATCHED and handle released
    WALK_AWAY_PENDING --> AJAR_UNSAFE: not FULLY_LATCHED or handle pulled
    LOCK_PENDING --> LOCKED: end of travel and confirmed LockResult OK
    LOCK_PENDING --> SAFE_STATE: stall, overcurrent, supply out of range or 350 ms timeout
    LOCKED --> DEADLOCKED: E2E-valid DeadlockReq, FULLY_LATCHED, speed below 5 km/h
    LOCKED --> UNLOCKED_CLOSED: E2E-valid UnlockReq or valid crash unlock
    DEADLOCKED --> UNLOCKED_CLOSED: E2E-valid UnlockReq after deadlock preconditions
    DEADLOCKED --> SAFE_STATE: ajar detected or speed >= 5 km/h
    UNLOCKED_CLOSED --> AJAR_UNSAFE: debounced ajar or impossible latch combination
    AJAR_UNSAFE --> UNLOCKED_CLOSED: plausible latch for 80 ms and DoorAjar false
    UNLOCKED_CLOSED --> DEGRADED_COMM: no valid command for 100 ms or E2E failure
    LOCKED --> DEGRADED_COMM: no valid command for 100 ms or E2E failure
    DEGRADED_COMM --> UNLOCKED_CLOSED: three consecutive valid frames and requalified state
    DEGRADED_COMM --> LOCKED: three consecutive valid frames and requalified state
    DEGRADED_COMM --> SAFE_STATE: actuator or supply fault
    SAFE_STATE --> UNQUALIFIED: fault cleared for 200 ms and new valid request
    UNLOCKED_CLOSED --> DIAG_OVERRIDE: extended session, 0x27 SecurityAccess and override allowed
    DIAG_OVERRIDE --> UNQUALIFIED: routine stop, S3 timeout or abort
```

## Module Design and Code-Level Design

**SWE.3 module contract:** `Ddm_LockStateMachine` and `Ddm_ActuatorControl` in `SWC-DDM-LOCK`, 10 ms periodic runnable (WCET <= 200 us illustrative), 1 ms current monitor (<= 50 us illustrative), 20 ms status publication (<= 300 us illustrative), static RAM < 256 bytes (illustrative), no dynamic allocation.

- **Required ports:** `P-LatchRaw` (`IF-DDM-LOCK-001`), `P-LockCurrent` (`IF-DDM-LOCK-003`), `P-LockCmd` (`IF-DDM-LOCK-004`), `P-HandleRelease` (`IF-DDM-LOCK-007`), `P-ChildLockFb` (`IF-DDM-LOCK-006`), `P-Mode` (power mode and supply voltage), `P-DiagOverride` (`IF-DDM-DIAG-004`).
- **Provided ports:** `P-LockDrive` (`IF-DDM-LOCK-002`), `P-DoorStatus` (`IF-DDM-LOCK-005`), `P-Wake` (`IF-DDM-LOCK-008`), `P-LockState` (`IF-DDM-MIR-006`, internal), `P-FaultEvent` (`IF-DDM-DIAG-002`).
- **Internal data structures:** `uint8_t au8_StableCount[3]` and `uint8_t au8_RawShadow[3]` for `PrimaryLatch`, `SecondaryLatch`, `AjarSwitch`; `uint16_t u16_PlausStableMs` for the 80 ms debounce/plausibility window; `uint16_t u16_LockEnable` and `uint16_t u16_LockEnableInv` dual-inverted safety storage; `uint16_t u16_DriveTimerMs`; `uint16_t u16_CommLossMs`; `DoorStateType e_State`; `LockResultType e_LockResult`.
- **Error handling and return codes:** `E_OK`, `E_NOT_OK`, `E_REJECTED_E2E`, `E_REJECTED_AJAR`, `E_REJECTED_SUPPLY`, `E_BUSY`; any confirmed latch plausibility, stall, open/short or communication-loss fault reports a `FaultEvent` through `IF-DDM-DIAG-002` to Dem with freeze-frame data (supply voltage, drive state, current).

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; U0140 is receiver-side lost-communication context, not a BCM self-fault):**

```c
/* SWE.4: static allocation, explicit init, bounded loops, single exit (MISRA C:2025) */
#include <stdint.h>
#include "Ddm_LockTypes.h"
#include "Rte_DdmLock.h"
#include "Dem.h"

#define DDM_CONTACT_STABLE_MS     20U
#define DDM_PLAUS_STABLE_MS       80U
#define DDM_Bouncing_FAULT_MS     100U
#define DDM_COMM_LOSS_MS          100U
#define DDM_DRIVE_MAX_MS          350U
#define DDM_STALL_TRIP_MS         5U
#define DDM_SUPPLY_MIN_MV         9000U
#define DDM_SUPPLY_MAX_MV        16000U
#define DDM_LOCK_ENABLE_OK        0xA55AU
#define DDM_LOCK_ENABLE_INV       0x5AA5U
#define DDM_SWITCH_COUNT           3U

typedef struct {
    uint8_t  au8_RawShadow[DDM_SWITCH_COUNT];
    uint8_t  au8_StableCount[DDM_SWITCH_COUNT];
    uint16_t u16_PlausStableMs;
    uint16_t u16_CommLossMs;
    uint16_t u16_DriveTimerMs;
    uint16_t u16_LockEnable;
    uint16_t u16_LockEnableInv;
    boolean  b_DoorAjarFailSafe;
    DoorStateType e_State;
} Ddm_LockCtxType;

static Ddm_LockCtxType s_Ctx = {
    { 0U, 0U, 0U }, { 0U, 0U, 0U }, 0U, 0U, 0U,
    0U, 0U, TRUE, DOOR_STATE_UNQUALIFIED
};

static boolean Ddm_IsPlausibleLatch(uint8_t u8_Primary,
                                    uint8_t u8_Secondary,
                                    uint8_t u8_Ajar)
{
    boolean b_Plausible;
    /* Ajar must agree with neither latch engaged; full latch and primary latch together is invalid. */
    if ((u8_Ajar != 0U) && ((u8_Primary != 0U) || (u8_Secondary != 0U))) {
        b_Plausible = FALSE;
    } else if ((u8_Primary != 0U) && (u8_Secondary != 0U)) {
        b_Plausible = FALSE;
    } else {
        b_Plausible = TRUE;
    }
    return b_Plausible;
}

Std_ReturnType Ddm_LockMain10ms(uint16_t u16_SupplyMv,
                                uint16_t u16_StepMs,
                                boolean  b_CmdE2EValid,
                                boolean  b_CmdFresh,
                                boolean  b_LockReq,
                                boolean  b_FullLatched,
                                boolean  b_HandleReleased)
{
    Std_ReturnType e_Ret = E_OK;
    uint8_t  u8_Idx;
    uint8_t  u8_Raw;
    boolean  b_LatchPlausible;
    boolean  b_SupplyOk;
    boolean  b_CommLost;

    /* Bounded loop: fixed 3 latch switches, no dynamic allocation. */
    for (u8_Idx = 0U; u8_Idx < DDM_SWITCH_COUNT; ++u8_Idx) {
        (void)Rte_Read_P_LatchRaw_Raw(&u8_Raw);
        if (u8_Raw == s_Ctx.au8_RawShadow[u8_Idx]) {
            if (s_Ctx.au8_StableCount[u8_Idx] < DDM_Bouncing_FAULT_MS) {
                ++s_Ctx.au8_StableCount[u8_Idx];
            }
        } else {
            s_Ctx.au8_RawShadow[u8_Idx] = u8_Raw;
            s_Ctx.au8_StableCount[u8_Idx] = 0U;
        }
    }

    b_LatchPlausible = Ddm_IsPlausibleLatch(s_Ctx.au8_RawShadow[0U],
                                            s_Ctx.au8_RawShadow[1U],
                                            s_Ctx.au8_RawShadow[2U]);
    if (b_LatchPlausible == FALSE) {
        s_Ctx.u16_PlausStableMs = 0U;
        s_Ctx.b_DoorAjarFailSafe = TRUE;
        (void)Dem_SetEventStatus(DEM_EVT_LATCH_PLAUS, DEM_EVENT_STATUS_FAILED);
    } else if (s_Ctx.u16_PlausStableMs < DDM_PLAUS_STABLE_MS) {
        /* 80 ms debounce/plausibility confirmation window (illustrative). */
        s_Ctx.u16_PlausStableMs = (uint16_t)(s_Ctx.u16_PlausStableMs + u16_StepMs);
        if (s_Ctx.u16_PlausStableMs >= DDM_PLAUS_STABLE_MS) {
            s_Ctx.b_DoorAjarFailSafe = FALSE;
            (void)Dem_SetEventStatus(DEM_EVT_LATCH_PLAUS, DEM_EVENT_STATUS_PASSED);
        }
    } else {
        s_Ctx.b_DoorAjarFailSafe = FALSE;
    }

    b_SupplyOk = ((u16_SupplyMv >= DDM_SUPPLY_MIN_MV) &&
                  (u16_SupplyMv <= DDM_SUPPLY_MAX_MV));
    if ((b_CmdE2EValid != FALSE) && (b_CmdFresh != FALSE)) {
        s_Ctx.u16_CommLossMs = 0U;
    } else if (s_Ctx.u16_CommLossMs < DDM_COMM_LOSS_MS) {
        s_Ctx.u16_CommLossMs = (uint16_t)(s_Ctx.u16_CommLossMs + u16_StepMs);
    } else {
        s_Ctx.u16_CommLossMs = DDM_COMM_LOSS_MS;
    }
    b_CommLost = (s_Ctx.u16_CommLossMs >= DDM_COMM_LOSS_MS);

    /* Dual-inverted safety storage: both words must agree before any drive is enabled. */
    if ((s_Ctx.u16_LockEnable == DDM_LOCK_ENABLE_OK) &&
        (s_Ctx.u16_LockEnableInv == DDM_LOCK_ENABLE_INV)) {
        if ((b_CommLost != FALSE) || (b_SupplyOk == FALSE) ||
            (s_Ctx.b_DoorAjarFailSafe != FALSE)) {
            s_Ctx.u16_LockEnable = 0U;
            s_Ctx.u16_LockEnableInv = 0U;
            s_Ctx.e_State = DOOR_STATE_SAFE;
            (void)Rte_Write_P_LockDrive_AllOff(TRUE);
            (void)Dem_SetEventStatus(DEM_EVT_COMM_LOSS_U0140_CTX,
                                     (b_CommLost != FALSE)
                                         ? DEM_EVENT_STATUS_FAILED
                                         : DEM_EVENT_STATUS_PASSED);
            e_Ret = E_NOT_OK;
        } else if ((b_LockReq != FALSE) && (b_FullLatched != FALSE) &&
                   (b_HandleReleased != FALSE) &&
                   (s_Ctx.u16_PlausStableMs >= DDM_PLAUS_STABLE_MS) &&
                   (b_CmdE2EValid != FALSE) && (b_CmdFresh != FALSE)) {
            s_Ctx.e_State = DOOR_STATE_LOCK_PENDING;
            s_Ctx.u16_DriveTimerMs = 0U;
            (void)Rte_Write_P_LockDrive_LockOut(TRUE);
        } else {
            s_Ctx.e_State = DOOR_STATE_AJAR_UNSAFE;
            (void)Rte_Write_P_LockDrive_AllOff(TRUE);
            e_Ret = E_REJECTED_AJAR;
        }
    } else {
        s_Ctx.e_State = DOOR_STATE_SAFE;
        (void)Rte_Write_P_LockDrive_AllOff(TRUE);
        e_Ret = E_NOT_OK;
    }

    /* Bounded drive timeout is enforced in the 1 ms current monitor (350 ms cap). */
    if (s_Ctx.u16_DriveTimerMs >= DDM_DRIVE_MAX_MS) {
        s_Ctx.u16_DriveTimerMs = DDM_DRIVE_MAX_MS;
        (void)Rte_Write_P_LockDrive_AllOff(TRUE);
        e_Ret = E_NOT_OK;
    }

    (void)Rte_Write_P_DoorStatus_DoorAjar(s_Ctx.b_DoorAjarFailSafe);
    (void)Rte_Write_P_DoorStatus_State(s_Ctx.e_State);
    return e_Ret;
}
```

The 1 ms current monitor trips within `DDM_STALL_TRIP_MS` (5 ms illustrative) and commands an immediate outputs-off reaction, matching the 20 ms stall switch-off budget of `REQ-DDM-LOCK-007`; `DEM_EVT_COMM_LOSS_U0140_CTX` models the receiver-side lost-communication DTC context reported via `IF-DDM-DIAG-002` (`U0140` is generic "Lost Communication With Body Control Module", so it must not be interpreted as a BCM self-fault).

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 process levels SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4 and bidirectional traceability | [Automotive SPICE](https://www.automotivespice.com/) (accessed 2026-12-25); [Decomposition Standard](<../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md>) | Standard |
| ISO 26262:2018 HARA, Safety Goal, TSR, SSR, FFI and software safety mechanisms | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25) | Standard |
| Rear child-lock requirement preventing interior handle operation | UN Regulation No. 11, 6.3.2 and 49 CFR 571.206 S4.3.1 as cited in [Door Control](<../03-functions/door-control.md>) and [Reality Check Report](<../../../../docs/reality-check/REALITY_CHECK_REPORT.md>) (accessed 2026-12-25) | Standard |
| Door-closure warning visible to driver when ignition is on and latch not fully latched | UN Regulation No. 11, 2.9 and 49 CFR 571.206 as cited in [Door Control](<../03-functions/door-control.md>) (accessed 2026-12-25) | Standard |
| Power sliding door speed inhibit at >= 3 km/h and pinch-force limits 100 N / 250 N / 50 N / 350 N | QC/T 1102-2019, 4.1.6 and 4.2.4 as cited in [Door Control](<../03-functions/door-control.md>) (accessed 2026-12-25) | Standard |
| CAN FD standardized as ISO 11898-1:2015 with 2 Mbps transceiver support | [CAN FD Protocol - Bosch Semiconductors](https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/); [TCAN1042-Q1](https://www.ti.com/product/TCAN1042-Q1) (accessed 2026-12-25) | Vendor claim |
| Body LIN 2.2A / ISO 17987 frame schedule for BCM master to door modules | [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [ECU-BODY-DDM Architecture](<../../../../ecus/door-module/architecture.md>) (accessed 2026-12-25) | Standard / Verified |
| AUTOSAR Classic layering, RTE, SWC partitioning and DCM/DEM diagnostic services | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25) | Standard / Verified |
| UDS ISO 14229-1 services including SecurityAccess 0x27, IOControl 0x2F and RoutineControl 0x31 | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [UDS Overview - Vector](https://www.vector.com/en/business-unit/testing-validation-diagnostics/diagnostics/standards-knowhow/uds/) (accessed 2026-12-25) | Standard / Vendor claim |
| U0140 means "Lost Communication With Body Control Module", a receiver-side generic DTC, not a BCM self-fault | [U0140 DTC - OBD-Codes.com](https://www.obd-codes.com/u0140); [Reality Check Report](<../../../../docs/reality-check/REALITY_CHECK_REPORT.md>) (accessed 2026-12-25) | Verified |
| ISO/SAE 21434 TARA, UN R155/R156 CSMS/SUMS and ISO 24089 software update engineering bound the security interface | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/); [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25) | Standard / Reference |
| PEPS relay-attack exposure justifying authenticated localisation and replay rejection | [Relay Attacks on Passive Keyless Entry and Start Systems](https://eprint.iacr.org/2010/332.pdf) (accessed 2026-12-25) | Verified |
| MISRA C:2025 / CERT C static-allocation, bounded-loop and defensive-code conventions | [Decomposition Standard](<../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md>) (accessed 2026-12-26) | Standard |
| 20 ms contact debounce, 80 ms plausibility confirmation, 100 ms LIN / 200 ms CAN FD timeouts, 350 ms drive cap, 9 V to 16 V window, ASIL A/B and FTTI <= 500 ms | Engineering assumptions aligned with `REQ-DDM-LOCK-001..018`, `REQ-BCM-DOOR-008` and `REQ-BODY-DOOR-009`; no universal standard value | (illustrative) / (assumption) |
| Body LIN door link versus CAN FD door link across handbook pages | [Reality Check Report section 4.3](<../../../../docs/reality-check/REALITY_CHECK_REPORT.md>) (accessed 2026-12-25): different OEM network allocations; freeze one per vehicle variant | Verified |

## References
1. [Requirement Decomposition Standard](<../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md>) - accessed 2026-12-26
2. [Spec Kit + V-Model Playbook](<../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md>) - accessed 2026-12-25
3. [Source Register: Automotive Engineering Reality-Check](<../../../../docs/reality-check/SOURCES.md>) - accessed 2026-12-25
4. [Reality Check Report](<../../../../docs/reality-check/REALITY_CHECK_REPORT.md>) - accessed 2026-12-25
5. [Door Control canonical function](<../03-functions/door-control.md>) - accessed 2026-12-26
6. [SWC-DDM-LOCK](<../../../../ecus/door-module/swcs/SWC-DDM-LOCK.md>) and [ECU-BODY-DDM Architecture](<../../../../ecus/door-module/architecture.md>) - accessed 2026-12-26
7. [SWC-BCM-DOOR](<../../../../ecus/bcm/swcs/SWC-BCM-DOOR.md>) and [ECU-BODY-BCM Architecture](<../../../../ecus/bcm/architecture.md>) - accessed 2026-12-26
8. [Automotive SPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard)
9. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 (Standard)
10. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard)
11. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25 (Standard)
12. [ISO 14229-1:2020 UDS](https://www.iso.org/standard/72439.html), [ISO 15765-2:2016 DoCAN](https://www.iso.org/standard/66574.html) - accessed 2026-12-25 (Standard)
13. [ISO 11898-1:2015 CAN](https://www.iso.org/standard/63648.html), [Bosch CAN FD](https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/), [TCAN1042-Q1](https://www.ti.com/product/TCAN1042-Q1) - accessed 2026-12-25 (Standard / Vendor claim)
14. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25 (Normative industry specification)
15. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard)
16. [VCA Cyber Security and Software Updating](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/), [U0140 DTC](https://www.obd-codes.com/u0140), [Relay Attacks on PKES](https://eprint.iacr.org/2010/332.pdf) - accessed 2026-12-25 (Reference / Verified)
17. [Mermaid Flowchart Syntax](https://mermaid.js.org/syntax/flowchart.html), [Mermaid State Diagrams](https://mermaid.js.org/syntax/stateDiagram.html), [GitHub Creating Diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) - accessed 2026-12-25 (Reference)

---
*See also: [Decomposition Standard](<../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md>) | [Playbook](<../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md>)*
