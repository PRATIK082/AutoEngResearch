# Level Chain - Walk-Away Locking (Body / BCM and Door Modules)

**Document ID:** CH-SPEC-001-001  
**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** Body domain / `ECU-BODY-BCM` and `ECU-BODY-DDM`  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE.1..HWE.3 -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-BODY-DOOR-014` (ASIL QM, `StR-BODY-ACCESS-003`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`), `REQ-DDM-LOCK-011..013`, `REQ-001..015` ([v-model/requirements.md](./v-model/requirements.md)), `SWC-BCM-DOOR`, `SWC-DDM-LOCK`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 14229-1; ISO 11898; ISO 17987 / LIN 2.2A; ISO 24089:2023; MISRA C:2025; CERT C)

## 1. Feature scope and assumptions

Walk-away locking is the body-domain function in which the Body Control Module (`ECU-BODY-BCM`, `SWC-BCM-DOOR`) locks all doors within 2 s (illustrative project target inherited from `REQ-BODY-DOOR-014`, not a regulatory limit) after all authenticated key fobs leave the interior detection zone and all doors, hood and luggage compartment are closed and fully latched. Door modules (`ECU-BODY-DDM`, `SWC-DDM-LOCK`) execute the lock drive with a local anti-lock-in veto. Functional safety allocation is ASIL QM per `REQ-BODY-DOOR-014`; the feature is security-relevant under ISO/SAE 21434 and UN R155, and the independent mechanical interior release always remains available.

Operational states covered are INHIBITED, MONITORING, PENDING_LOCK, LOCKED and DEGRADED at the BCM, plus DDM local states from `SWC-DDM-LOCK`. Non-goals: immobilizer SET/UNSET control beyond alarm arming interaction, remote app command authorisation, and crash unlock (each is governed by its own canonical requirement). Numerics not sourced from a standard or public datasheet are marked `(illustrative)` or `(assumption)`; two known cross-document reconciliations are carried explicitly: the BCM-to-DDM bus topology (spec LIN 100 ms schedule vs door-module ECU LIN 20 ms frames vs handbook CAN FD allocation) and low-power monitoring budget (spec 5 mA illustrative vs `REQ-BODY-DOOR-026` 100 uA illustrative at 12 V and 23 degC).

Bidirectional trace convention: chain records (`DOM-WAL-*`, `SYS1-WAL-*`, `SYS2-WAL-*`, `HWE-WAL-*`, `SWE1-WAL-*`, `SWE2-WAL-*`, `SWE3-WAL-*`, `SWE4-WAL-*`, `NFR-WAL-*`, `IF-WAL-*`, `SF-WAL-*`, `SEC-WAL-*`, `ALG-WAL-*`) are additive and cite canonical IDs; no existing ID is renumbered. View records are `CH-SPEC-001-002` through `CH-SPEC-001-009`.

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-WAL-001 | DOM | The BCM shall lock all doors within 2 s (illustrative project target) after all key fobs leave the interior detection zone and all doors are closed. | Prevents theft while avoiding accidental lock-in; OEM-level intent. | QM / P1 | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003` | HIL test, vehicle test, key-fob range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| DOM-WAL-002 | DOM | Walk-away locking shall be inhibited and any pending timer cancelled while any door, hood or luggage compartment is not fully latched or any authenticated key fob or phone key is inside the cabin; locking shall complete within 2 s (project target) after all obstructions clear. | Prevents partial locking, occupant or key lock-in and lock-out. | QM / P1 | `REQ-BODY-DOOR-015`, `SCN-BODY-DOOR-022` | HIL and vehicle fob-in-cabin and door-ajar tests | `SCN-BODY-DOOR-022` |
| DOM-WAL-003 | DOM | Audible or visual lock confirmation shall be issued only after every door reports fully latched and locked, and shall not be issued on a rejected, vetoed or incomplete lock. | Prevents misleading driver feedback. | QM / P1 | `REQ-BODY-DOOR-019`, `REQ-006` | HIL feedback matrix, inspection | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| DOM-WAL-004 | DOM | The function is allocated ASIL QM for functional safety, is security-relevant under ISO/SAE 21434 and UN R155 CSMS, and shall never prevent independent mechanical unlocking with the physical key or interior handle. | QM allocation from canonical record; UN R155 is a manufacturer CSMS approval, not a 2 s timing rule; mechanical release is the safe state. | QM / P1 | `REQ-BODY-DOOR-014`, `REQ-NF-004`, `REQ-CN-002`, `REQ-CN-003` | Inspection, audit, vehicle mechanical unlock test | `SCN-CN-003-A1`, `SCN-NF-004-A1` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-WAL-001 | SYS.1 / SWE.1 | When power mode is OFF or ACC, all closures are closed and latched, and at least one authenticated fob is inside the interior detection zone, the BCM shall arm walk-away monitoring and enter MONITORING within 200 ms (illustrative). | Establishes a validated precondition before arming. | QM / P1 | `REQ-001`, `REQ-BODY-DOOR-014` | SIL test, HIL test | `SCN-002-A1` |
| ALG-WAL-002 | SWE.1 / SWE.3 | The BCM shall classify a fob as outside only after crossing the calibrated exit hysteresis boundary (100 mm default, illustrative) and after the outside classification persists for the exit debounce (500 ms default, illustrative); a fob re-entering before lock confirmation shall cancel the pending lock. | Filters boundary chatter and prevents premature or missed locking. | QM / P1 | `REQ-004`, `REQ-BODY-DOOR-014` | SIL test, key-fob boundary sweep | `SCN-004-A1`, `SCN-004-A2` |
| ALG-WAL-003 | SWE.3 | The BCM shall track all learned fobs and start locking only when every learned fob is outside the interior zone; any occupant detected or any fob inside shall inhibit locking. | Prevents trapping a second fob or occupant inside. | QM / P1 | `REQ-005`, `REQ-008`, `REQ-BODY-DOOR-015` | HIL test, vehicle test | `SCN-005-A2`, `SCN-008-A1` |
| ALG-WAL-004 | SWE.1 / SWE.3 | On a walk-away lock decision the BCM shall send lock commands to all door modules, verify LOCKED latch-switch feedback within 1.5 s (illustrative), retry once on a missing or failed report, issue exactly one confirmation flash only on complete success, and cancel the pending timer on manual override or fob re-entry. | Bounds actuation, recovers from one transient failure and yields to the driver. | QM / P1 | `REQ-006`, `REQ-007`, `REQ-BODY-DOOR-019`, `REQ-DDM-LOCK-011`, `REQ-DDM-LOCK-013` | HIL integration test | `SCN-006-A1`, `SCN-007-A1`, `SCN-007-A2` |
| ALG-WAL-005 | SWE.3 | On an E2E-valid fresh `WalkAwayLockReq` with local `FULLY_LATCHED` latch state, the door module shall drive to `LOCKED` within 500 ms (illustrative), veto with `VETO_AJAR` or `VETO_HANDLE` when not fully latched or a handle is pulled, and publish the result in at least two consecutive E2E-protected `DDM_DoorStatus` frames. | Local latch and handle data is the last line of defence against locking an open or occupied door. | QM / P1 | `REQ-DDM-LOCK-011`, `REQ-DDM-LOCK-012`, `REQ-DDM-LOCK-013`, `REQ-BODY-DOOR-014` | Unit test, HIL fault injection, vehicle test | `SCN-DDM-LOCK-006`, `SCN-DDM-LOCK-008`, `SCN-BODY-DOOR-021` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-WAL-001 | SYS.1 / SYS.2 | End-to-end latency from last fob exit to all doors LOCKED shall be <= 2 s at P100; budget <= 500 ms for localization, debounce and decision and <= 1.5 s for LIN command, actuation and feedback (illustrative decomposition). | Makes the canonical 2 s target verifiable and allocatable. | QM / P1 | `REQ-BODY-DOOR-014`, `REQ-NF-001`, `REQ-CN-001` | HIL timestamp measurement, vehicle timing test | `SCN-BODY-DOOR-021` |
| NFR-WAL-002 | SWE.2 / SWE.3 | BCM walk-away runnables shall run on a 20 ms cyclic task with WCET <= 5 ms (illustrative) and no dynamic allocation after initialization; DDM latch and state machine in a 10 ms runnable (WCET 200 us illustrative), command E2E check in 10 ms (300 us illustrative) and current monitor in 1 ms (50 us illustrative). | Deterministic scheduling and bounded resource use. | QM / P1 | `REQ-NF-005`, `REQ-IF-005`, `SWC-DDM-LOCK` | Timing analysis, static analysis | `SCN-DDM-LOCK-001` |
| NFR-WAL-003 | SYS.2 / HWE | Low-power monitoring shall contribute <= 5 mA (illustrative), wake to evaluate a fob event within 100 ms (illustrative) and enter sleep within 500 ms (illustrative); reconcile against `REQ-BODY-DOOR-026` (BCM at most 100 uA at 12 V and 23 degC, illustrative). | Limits key-off battery drain while protecting the 2 s budget. | QM / P2 | `REQ-NF-003`, `REQ-BODY-DOOR-026` | HIL sleep/wake and 72 h quiescent-current measurement | `SCN-BODY-ACC-005` |
| NFR-WAL-004 | SYS.2 / HWE | The function shall operate from -40 degC to +85 degC and 9 V to 16 V (illustrative), inhibit actuation below 9 V with DTC B1A20 (illustrative), and meet the OEM EMC plan aligned with ISO 11452-2 and ISO 7637-2 (assumption). | Environmental and supply robustness without partial locking. | QM / P1 | `REQ-NF-002`, `REQ-012`, `REQ-BODY-DOOR-027` | Climatic chamber, voltage sweep, EMC test | `SCN-012-A2` |
| NFR-WAL-005 | SWE.1 / SWE.4 | Security events shall be recorded in a non-volatile tamper-evident log with a monotonic counter and access control, retaining at least the last 32 events (illustrative) for authorized UDS read-out. | Post-incident evidence for ISO/SAE 21434 and UN R155 CSMS monitoring. | QM / P1 | `REQ-NF-006`, `REQ-BODY-DOOR-021` | HIL injection, diagnostic read test, inspection | `SCN-014-A1` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-WAL-001 | SYS.2 / SWE.2 | BCM LIN master and door-module LIN slaves shall exchange `DDM_LockCmd` (frame `0x20`, 4 bytes illustrative) and `DDM_DoorStatus` (frame `0x21`, 6 bytes illustrative) per LIN 2.2A with message counter and checksum on a 100 ms schedule (illustrative); BCM timeout 300 ms (illustrative) and DDM command timeout 100 ms (three missed 20 ms frames, illustrative). Reconcile schedule against the `SWC-DDM-LOCK` 20 ms baseline. | Defines the BCM-to-door-module execution and feedback contract. | QM / P1 | `REQ-IF-001`, `IF-DDM-LOCK-004`, `IF-DDM-LOCK-005`, `REQ-DDM-LOCK-014` | HIL, E2E and bus-loss fault injection | `SCN-010-A1`, `SCN-DDM-LOCK-009` |
| IF-WAL-002 | SYS.2 / SWE.2 | The BCM shall receive authenticated fob zone and power-mode inputs over CAN FD (ISO 11898) and publish lock state and walk-away result with alive counter and CRC at 50 ms (illustrative), receive timeout 300 ms (illustrative); align with `P-KeyZone` (`IF-BCM-DOOR-004`), `P-DoorStatus` (`IF-BCM-DOOR-002`) and `P-LockCmd` (`IF-BCM-DOOR-001`) where the vehicle variant uses CAN FD. | Defines the vehicle-network contract to keyless and gateway; topology is variant-dependent. | QM / P1 | `REQ-IF-002`, `IF-BCM-DOOR-004`, `REQ-BODY-DOOR-020` | HIL, CAN FD fault injection | `SCN-009-A1`, `SCN-010-A1` |
| IF-WAL-003 | SWE.1 / SWE.2 | The keyless interface shall provide for each learned fob: fob ID, zone INTERIOR/BOUNDARY/EXTERIOR, authentication status, freshness counter and timestamp at 20 ms (illustrative); samples older than 300 ms (illustrative) shall be invalid. | Defines the input contract consumed by debounce, hysteresis and consensus. | QM / P1 | `REQ-IF-004`, `IF-BCM-DOOR-004` | SIL test, HIL sample injection | `SCN-009-A1` |
| IF-WAL-004 | SYS.2 / SWE.2 | The BCM shall support UDS (ISO 14229-1) services 0x19, 0x14, 0x22, 0x2E and 0x27 (Authentication 0x29 where fitted) with session and security-access gating, and door modules shall report faults over LIN diagnostic frames. | Standardized service, calibration and fault read-out. | QM / P2 | `REQ-IF-003`, `REQ-013`, `REQ-015`, `REQ-BODY-DOOR-025` | UDS diagnostic test | `SCN-015-A1`, `SCN-015-A2` |
| IF-WAL-005 | HWE / SWE.2 | Each door module shall drive the lock actuator through a protected H-bridge or relay (`LOCK_OUT`, `UNLOCK_OUT`, `DEADLOCK_OUT`), sense current at 1 ms, limit drive to 350 ms (illustrative), debounce latch switches for 10 ms poll and 20 ms stable (illustrative; reconcile `REQ-IF-005` 10 ms and `REQ-DDM-LOCK-001` 20 ms), and report open-load, short-circuit and plausibility faults. | Defines the hardware/software boundary and local fault signals. | QM / P2 | `REQ-IF-005`, `IF-DDM-LOCK-001`, `IF-DDM-LOCK-002`, `IF-DDM-LOCK-003`, `REQ-DDM-LOCK-005` | Bench electrical test, HIL | `SCN-DDM-LOCK-007` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-WAL-001 | SYS.1 | Safety Goal / QM allocation: walk-away locking is ASIL QM; no software fault in this feature shall prevent independent mechanical unlocking with the physical key or interior handle; unintended locking shall be controlled as a mis-lock prevention concern. | Canonical ASIL allocation; mechanical interior release is the independent safe state. | QM / P1 | `REQ-BODY-DOOR-014`, `REQ-NF-004`, `REQ-CN-002`, `REQ-BODY-DOOR-015` | HARA review, FTA, vehicle mechanical unlock test | `SCN-NF-004-A1`, `SCN-BODY-DOOR-022` |
| SF-WAL-002 | SYS.2 | TSR: inhibit locking and cancel the pending timer whenever any closure is ajar, any fob or phone key is inside or an occupant is detected; DDM shall veto regardless of BCM command if local debounced latch is not `FULLY_LATCHED` or a handle is pulled. FTTI <= 2 s (illustrative project target, QM). | Prevents lock-in and partial locking before actuation. | QM; FTTI <= 2 s (illustrative) / P1 | `REQ-003`, `REQ-008`, `REQ-BODY-DOOR-015`, `REQ-DDM-LOCK-012` | HIL fault injection, vehicle test | `SCN-003-A1`, `SCN-DDM-LOCK-008` |
| SF-WAL-003 | SWE.1 | SSR: apply E2E alive counter and CRC to `DDM_LockCmd`, `DDM_DoorStatus` and `P-KeyZone`; reject stale or invalid frames, report Dem events, treat missing data as UNKNOWN rather than clear, and never report lock success without valid feedback. | Prevents corrupted or missing data from causing an unintended lock or false confirmation. | QM; detection <= 300 ms (illustrative) / P1 | `REQ-009`, `REQ-010`, `REQ-DDM-LOCK-004`, `REQ-BODY-SYS-021` | SIL test, E2E fault injection | `SCN-009-A1`, `SCN-010-A1`, `SCN-DDM-LOCK-009` |
| SF-WAL-004 | SWE.3 | Module safety mechanism: dual-inverted storage of the lock eligibility confirmation in the BCM arbiter and DDM local veto gate; latch plausibility truth table (impossible switch combination reports `DoorAjar = true`); at most one lock retry. | Detects memory corruption and sensor inconsistency before actuator drive. | QM; <= 1 retry / P1 | `REQ-006`, `REQ-011`, `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-013` | Unit test, fault injection | `SCN-011-A1`, `SCN-DDM-LOCK-001` |
| SF-WAL-005 | SWE.4 | Code-level safety guard: static allocation, bounded loops, explicit initialization, E2E and voltage plausibility checks before drive, fail-safe default all H-bridge drivers off, and `Dem_SetEventStatus` on detected faults. | Defensive implementation with deterministic behaviour and serviceable faults. | QM; WCET <= 5 ms (illustrative) / P1 | `REQ-NF-005`, `REQ-012`, `REQ-DDM-LOCK-010`, `REQ-DDM-LOCK-016` | MISRA C:2025 / CERT C static analysis, unit test | `SCN-012-A2`, `SCN-DDM-LOCK-005` |
| SF-WAL-006 | SYS.2 | Freedom from interference (FFI): DDM latch and lock-state functions carry illustrative ASIL A pending HARA while convenience functions are QM; place latch inputs and lock-state variables in an MPU-protected partition or separate task with timing protection. | Preserves mixed-criticality separation without claiming OS pre-certification as FFI proof. | QM / A (illustrative, pending HARA) / P1 | `REQ-BODY-SYS-026`, `SWC-DDM-LOCK`, `REQ-NF-004` | Memory-protection and timing analysis | `SCN-DDM-LOCK-001` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-WAL-001 | HWE.1 | LF antenna set for cabin and door-zone localization (production PEPS commonly uses seven to nine 125 kHz LF antennas, vendor claim), UHF fob response, and RKE receiver wake-capable while the BCM sleeps. | Interior-zone classification needs multi-antenna range evidence; the fob sleeps to save its coin cell. | QM / P1 | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-026`, `REQ-IF-004` | Bench RF range test, HIL, vehicle key-fob range test | `SCN-BODY-DOOR-021` |
| HWE-WAL-002 | HWE.1 | Per-door latch switch triplet `PrimaryLatch`, `SecondaryLatch`, `AjarSwitch` sampled every 10 ms with 20 ms stable debounce (illustrative); impossible switch combination shall be reported fail-safe as `DoorAjar = true` with `LatchFault`. | Unfiltered bounce or an impossible combination could hide an unlatched door and defeat the veto. | A (illustrative, pending HARA) / P1 | `IF-DDM-LOCK-001`, `REQ-DDM-LOCK-001`, `REQ-DDM-LOCK-002` | Unit test, harness fault injection | `SCN-DDM-LOCK-001` |
| HWE-WAL-003 | HWE.2 | Protected H-bridge or relay lock actuator output with 1 ms current sense, stall cutoff within 20 ms after 5 ms threshold exceedance and maximum 350 ms drive (illustrative), plus open-load, short-to-ground and short-to-battery detection. | Prevents motor overheating, excessive battery drain and false LOCKED reports. | QM / P1 | `IF-DDM-LOCK-002`, `IF-DDM-LOCK-003`, `REQ-DDM-LOCK-007`, `REQ-IF-005` | Bench electrical fault injection, thermal test | `SCN-DDM-LOCK-007` |
| HWE-WAL-004 | HWE.2 | BCM SBC and 12 V supply monitor with valid window 9 V to 16 V (illustrative); inhibit actuation outside the window, wake on authenticated RKE, LF or handle input, and meet the parked quiescent-current allocation of `REQ-BODY-DOOR-026` (illustrative 100 uA at 12 V and 23 degC). | Avoids brown-out partial actuation and battery depletion while remaining wake-capable. | QM / P1 | `REQ-012`, `REQ-NF-003`, `REQ-BODY-DOOR-026`, `REQ-DDM-LOCK-016` | Voltage sweep, quiescent-current measurement | `SCN-012-A2`, `SCN-DDM-LOCK-010` |
| HWE-WAL-005 | HWE.3 | Hardware safety mechanisms: hardware-disable gate for the lock H-bridge under undervoltage or watchdog fault, EMC robustness aligned with ISO 11452-2 and ISO 7637-2 (assumption), and hardware-backed secure element or HSM for immobilizer and key material. | Independent electrical safeguard and secure key storage against extraction. | QM / P1 | `REQ-BODY-SYS-027`, `REQ-BODY-ACC-010`, `REQ-NF-002` | Bench EMC, undervoltage injection, inspection | `SCN-012-A2`, `SCN-014-A1` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-WAL-001 | SYS.1 | The BCM shall lock all doors within 2 s (illustrative project target) after all key fobs leave the interior detection zone and all doors are closed; ASIL QM; verified by HIL, vehicle and key-fob range tests. | Vehicle-level function from the canonical requirement. | QM / P1 | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003`, `SCN-BODY-DOOR-021` | HIL test, vehicle test, key-fob range test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| SYS1-WAL-002 | SYS.1 | The system shall inhibit walk-away locking while any closure is not fully latched, any authenticated credential is inside or an occupant is detected, and shall keep independent mechanical unlocking available in every state. | Anti-lock-in and safe-state policy at vehicle level. | QM / P1 | `REQ-BODY-DOOR-015`, `REQ-NF-004` | HIL, vehicle inspection | `SCN-BODY-DOOR-022` |
| SYS2-WAL-001 | SYS.2 | Allocate to elements: `ECU-BODY-BCM` (`SWC-BCM-DOOR`, `SYS-001`..`SYS-004`, `ARCH-001`..`ARCH-003`, `MOD-001`..`MOD-004`) decides and arbitrates; keyless subsystem (LF antennas, RKE, BLE/UWB as fitted) provides authenticated zone over CAN FD; `ECU-BODY-DDM` (`SWC-DDM-LOCK`, `SYS-005`, `ARCH-004`, `MOD-005`, `MOD-006`) executes local veto and drive over LIN. | Explicit ECU, network, hardware and software allocation. | QM / P1 | `REQ-BODY-DOOR-014`, `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `IF-BCM-DOOR-001`, `IF-DDM-LOCK-004` | HIL integration test, inspection | `SCN-BCM-DOOR-002`, `SCN-DDM-LOCK-006` |
| SYS2-WAL-002 | SYS.2 | System timing budget: <= 500 ms localization, debounce and decision; <= 1.5 s LIN command, DDM drive (<= 500 ms illustrative per `REQ-DDM-LOCK-011`) and feedback confirmation; P100 <= 2 s (illustrative decomposition). | Allocates the 2 s target across ECUs and buses. | QM / P1 | `REQ-NF-001`, `REQ-CN-001`, `REQ-DDM-LOCK-011` | Timing analysis, HIL measurement | `SCN-BODY-DOOR-021` |
| SYS2-WAL-003 | SYS.2 | Safe degradation: fob localization timeout > 500 ms (illustrative) sets position UNKNOWN, DTC B1A00 (illustrative) and recovery after three valid cycles; CAN or LIN timeout 300 ms (illustrative) stops new lock commands, DTC U1A00 or U1A01 (illustrative), lock state UNKNOWN; DDM command timeout 100 ms (illustrative) starts no new drive. | Missing data must never be treated as closed or absent. | QM / P1 | `REQ-009`, `REQ-010`, `REQ-BODY-DOOR-020`, `REQ-DDM-LOCK-014` | HIL fault injection and recovery test | `SCN-009-A1`, `SCN-010-A1`, `SCN-DDM-LOCK-009` |
| SYS2-WAL-004 | SYS.3 | Architecture decomposition: `SYS-001`..`SYS-010` -> `ARCH-001`..`ARCH-010` -> `MOD-001`..`MOD-013`, with BCM state coordination, fob zone aggregation, lock arbitration, DDM driver, diagnostic supervisor, secure ranging adapter, calibration store, power and sleep adapter, platform wrapper and security event logger. | ASPICE 4.1 SYS.3 allocation and bidirectional traceability. | QM / P1 | `SYS-003`, `ARCH-001`, `ARCH-004`, `MOD-001`, `MOD-005`, `REQ-BODY-DOOR-014` | Traceability inspection, integration test | `SCN-002-A1`, `SCN-DDM-LOCK-006` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-WAL-001 | SWE.1 | BCM software shall implement arming, zone debounce and hysteresis, multi-fob consensus, timeout handling, calibration CRC-32 and range check with default fallback, and authenticated UDS 0x22/0x2E calibration access. | Completes the software requirement set for normal and calibration paths. | QM / P1 | `REQ-001`, `REQ-004`, `REQ-005`, `REQ-009`, `REQ-015`, `REQ-CN-004` | SIL test, inspection | `SCN-004-A1`, `SCN-015-A1` |
| SWE1-WAL-002 | SWE.1 | Software shall enforce E2E alive counter and CRC on all lock commands and status frames, latch plausibility, bounded retry, Dem event reporting, and no success indication without valid feedback. | Protects against corruption and false confirmation. | QM / P1 | `REQ-010`, `REQ-011`, `REQ-DDM-LOCK-004`, `REQ-BODY-SYS-021` | SIL test, E2E fault injection | `SCN-010-A1`, `SCN-011-A1` |
| SWE2-WAL-001 | SWE.2 | AUTOSAR Classic partitioning: `SWC-BCM-DOOR` runnables on RTE/VFB with BSW Com, E2E, Dem, Dcm, NvM, EcuM, WdgM and IoHwAb; `SWC-DDM-LOCK` ports `P-LatchRaw`, `P-LockCurrent`, `P-LockCmd`, `P-LockDrive`, `P-DoorStatus`, `P-FaultEvent` and `P-Wake`. | Maps software to ECU platforms and communication stacks. | QM / P1 | `ARCH-001`, `ARCH-004`, `IF-DDM-LOCK-001`, `IF-DDM-LOCK-004`, `IF-DDM-LOCK-005`, `SWC-BCM-DOOR` | Integration test, inspection | `SCN-DDM-LOCK-006` |
| SWE3-WAL-001 | SWE.3 | Module design shall realize `MOD-001` state machine, `MOD-002` zone debouncer, `MOD-003` multi-fob consensus, `MOD-004` command arbiter and feedback monitor, `MOD-005` DDM actuator sequencer and `MOD-006` latch debouncer and plausibility detector. | Assigns algorithms to detailed software modules. | QM / P1 | `MOD-001`, `MOD-002`, `MOD-003`, `MOD-004`, `MOD-005`, `MOD-006`, `REQ-006` | Unit test | `SCN-004-A1`, `SCN-DDM-LOCK-006` |
| SWE3-WAL-002 | SWE.3 | Module contract shall define static `FobZoneSample[4]` and `DoorStatus[4]` arrays (illustrative capacity), 20 ms BCM runnable period, bounded loops, and return codes `WA_OK`, `WA_INHIBITED_AJAR`, `WA_CANCELLED_OVERRIDE`, `WA_FAULT_DETECTED`, `WA_ERR_INVALID_STATE`. | Deterministic interfaces and error handling for unit verification. | QM / P1 | `MOD-001`, `MOD-004`, `REQ-NF-005`, `REQ-006` | Unit test, WCET analysis | `SCN-003-A1` |
| SWE4-WAL-001 | SWE.4 | Code shall follow MISRA C:2025 and CERT C: static allocation only, no dynamic memory, explicit initialization, bounded loops, dual-inverted lock eligibility storage, E2E and voltage plausibility checks before drive, and Dem event reporting on faults. | Code-level realization of safety and quality constraints. | QM / P1 | `REQ-NF-005`, `REQ-010`, `REQ-DDM-LOCK-013`, `REQ-DDM-LOCK-016` | Static analysis, unit test | `SCN-010-A1`, `SCN-DDM-LOCK-010` |
| SWE4-WAL-002 | SWE.4 | Security auth code guard shall reject unauthenticated, stale or relay-flagged fob samples before consensus, log a security event, and inhibit any lock decision based on such data. | Prevents spoofed exit or range reduction from driving actuation. | QM / P1 | `REQ-014`, `REQ-BODY-ACC-003`, `REQ-BODY-DOOR-021`, `MOD-009` | Unit test, penetration-test support | `SCN-014-A1` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-WAL-001 | SYS.2 / SWE.1 | Only authenticated, fresh challenge-response fob ranging results shall drive lock decisions; replayed, stale or relay-indicator frames shall be rejected, no lock decision shall be based on unauthenticated data, and a security event shall be logged. | Mitigates relay, replay and spoofing attacks on keyless access. | QM / P1 | `REQ-014`, `REQ-BODY-ACC-003`, `REQ-CN-003` | HIL replay and relay injection, penetration test | `SCN-014-A1`, `SCN-014-A2` |
| SEC-WAL-002 | SYS.2 / SWE.1 | TARA and UN R155 CSMS coverage shall address relay, replay, spoofing, jamming and diagnostic abuse; RKE rolling counter forward window (illustrative 100 codes), resynchronisation after two valid presses (illustrative), lockout after ten failures (illustrative) and failure rate limiting shall apply. | UN R155 requires manufacturer CSMS and Annex 5 threat coverage; a feature is not independently R155 certified. | QM / P1 | `REQ-CN-003`, `REQ-BODY-DOOR-011`, `REQ-BODY-DOOR-012`, `REQ-BODY-DOOR-021` | TARA review, audit, bench capture-replay test | `SCN-CN-003-A1` |
| SEC-WAL-003 | SWE.1 / SWE.2 | Immobilizer secrets, pairing data and digital key credentials shall reside only in a hardware-backed secure element or HSM; secret key material shall not be readable by software; cryptographic modules shall follow consensus standards (illustrative AES-128 or stronger and SHA-256). | Secure storage prevents key extraction and credential cloning. | QM / P1 | `REQ-BODY-ACC-010`, `REQ-014` | Key-management review, extraction attempt | `SCN-CN-003-A2` |
| SEC-WAL-004 | SYS.2 / SWE.2 | Calibration writes via UDS 0x2E shall be allowed only in a non-default session after SecurityAccess 0x27 (or Authentication 0x29), with standstill and valid supply preconditions; out-of-range values shall be rejected; CRC-32 and range checks shall run at startup and before use. | Protects timing and zone thresholds from unauthorized or corrupt changes. | QM / P2 | `REQ-015`, `REQ-CN-004`, `REQ-IF-003`, `REQ-BODY-DOOR-025` | UDS authorization and corruption test | `SCN-015-A1`, `SCN-015-A2` |
| SEC-WAL-005 | SWE.1 / SWE.4 | The tamper-evident security event log shall carry a monotonic counter and integrity tag, retain at least 32 events (illustrative), be readable only in an authorized UDS session, and avoid storing owner location history. | Forensics and incident response with privacy preservation. | QM / P1 | `REQ-NF-006`, `REQ-BODY-DOOR-021` | HIL injection, log integrity verification | `SCN-014-A1`, `SCN-NF-004-A1` |

## Level chains

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-001-010 | Functional and algorithmic chain record for walk-away locking, DOM -> SWE.4 | `REQ-BODY-DOOR-014`, `REQ-DDM-LOCK-011..013`, `REQ-001..015` | Bidirectional trace review |
| SYS.1 | SYS1-WAL-001 | BCM locks all doors within 2 s (illustrative project target) after all key fobs leave interior zone and all doors closed; ASIL QM. | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003` | HIL, vehicle, key-fob range test |
| SYS.2 | SYS2-WAL-001 | Allocate arming and arbitration to `ECU-BODY-BCM` / `SWC-BCM-DOOR`, local veto and drive to `ECU-BODY-DDM` / `SWC-DDM-LOCK`, authenticated zone to keyless over CAN FD, commands and status over LIN. | `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `IF-BCM-DOOR-001` | HIL integration test |
| SWE.1 | SWE1-WAL-001 | Arming within 200 ms, 500 ms exit debounce and 100 mm hysteresis, multi-fob consensus, 1.5 s feedback verification with one retry and manual override cancellation. | `REQ-001`, `REQ-004`, `REQ-005`, `REQ-006`, `REQ-007` | SIL test |
| SWE.3 | SWE3-WAL-001 | `MOD-001` state machine, `MOD-002` debouncer, `MOD-003` consensus, `MOD-004` arbiter, `MOD-005` DDM sequencer and `MOD-006` latch veto with `VETO_AJAR` or `VETO_HANDLE`. | `MOD-001`, `MOD-002`, `MOD-003`, `MOD-004`, `REQ-DDM-LOCK-012` | Unit test, HIL fault injection |
| SWE.4 | SWE4-WAL-001 | Static C implementation with bounded debounce loop, latch plausibility, E2E check, dual-inverted confirmation, Dem reporting and single retry. | `REQ-NF-005`, `REQ-DDM-LOCK-013`, `REQ-011` | Static analysis, unit test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-SPEC-001-011 | ISO 26262 safety chain record, Safety Goal -> code-level guard | `REQ-BODY-DOOR-014`, `REQ-NF-004`, `REQ-CN-002` | HARA review, bidirectional trace review |
| SYS.1 | SF-WAL-001 | Safety Goal: QM walk-away locking with independent mechanical unlocking preserved in all states; no relay or lock-in hazard accepted by software alone. | QM; FTTI <= 2 s (illustrative project target) | `REQ-BODY-DOOR-014`, `REQ-NF-004`, `REQ-CN-002` | HARA review, vehicle mechanical unlock test |
| SYS.2 | SF-WAL-002 | TSR: BCM inhibit on ajar, in-cabin fob or occupant; DDM local veto on not `FULLY_LATCHED` or handle pull regardless of command. | QM; FTTI <= 2 s (illustrative) | `REQ-003`, `REQ-BODY-DOOR-015`, `REQ-DDM-LOCK-012` | HIL fault injection |
| SWE.1 | SF-WAL-003 | SSR: E2E CRC and alive counter, plausibility, UNKNOWN on missing data, Dem event reporting, no false lock success. | QM; detection <= 300 ms (illustrative) | `REQ-010`, `REQ-DDM-LOCK-004`, `REQ-BODY-SYS-021` | SIL test, E2E fault injection |
| SWE.3 | SF-WAL-004 | Dual-inverted lock eligibility confirmation, latch switch truth table with fail-safe ajar, bounded single retry. | QM; <= 1 retry | `REQ-011`, `REQ-DDM-LOCK-002`, `REQ-DDM-LOCK-013` | Unit test, fault injection |
| SWE.4 | SF-WAL-005 | Defensive C guard: fail-safe drivers off, voltage and E2E plausibility before drive, Dem_SetEventStatus on faults, no dynamic allocation. | QM; WCET <= 5 ms (illustrative) | `REQ-NF-005`, `REQ-012`, `REQ-DDM-LOCK-016` | MISRA C:2025 / CERT C analysis, unit test |

### Non-Functional / Interface Chain

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-001-012 | Non-functional and interface chain record, timing and bus budgets -> code guards | `REQ-NF-001`, `REQ-IF-001..005`, `REQ-NF-005` | Timing analysis, HIL, bidirectional trace review |
| SYS.1 | NFR-WAL-001 | P100 end-to-end <= 2 s from last fob exit to all doors LOCKED across voltage and temperature range; 2 s threshold not relaxable without upstream update. | `REQ-BODY-DOOR-014`, `REQ-NF-001`, `REQ-CN-001` | HIL timing measurement, vehicle test |
| SYS.2 | NFR-WAL-003 | Low-power contribution <= 5 mA (illustrative), wake <= 100 ms (illustrative), sleep <= 500 ms (illustrative); LIN 100 ms schedule and 300 ms timeout illustrative. | `REQ-NF-003`, `REQ-IF-001`, `REQ-BODY-DOOR-026` | HIL sleep/wake, bus timing test |
| SWE.1 | IF-WAL-002 | CAN FD authenticated fob zone and power-mode inputs, 20 ms per-fob sample with 300 ms staleness limit, 50 ms lock state publication with CRC and alive counter, UDS gating. | `REQ-IF-002`, `REQ-IF-004`, `REQ-IF-003` | SIL and HIL interface test |
| SWE.3 | NFR-WAL-002 | BCM 20 ms cyclic runnable with WCET <= 5 ms (illustrative); DDM 10 ms runnable 200 us, 10 ms E2E 300 us, 1 ms current monitor 50 us (illustrative); static allocation. | `REQ-NF-005`, `REQ-IF-005`, `SWC-DDM-LOCK` | WCET analysis, static analysis |
| SWE.4 | SWE4-WAL-002 | Bounded loops, no malloc, static buffers, security auth and E2E checks before consensus and drive, explicit return codes. | `REQ-NF-005`, `REQ-014`, `REQ-BODY-ACC-003` | Static analysis, unit test |

### Hardware and Domain Chain

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-SPEC-001-013 | Hardware and domain chain record, OEM intent -> hardware safety mechanisms | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003`, `REQ-IF-005` | Inspection, bench test, bidirectional trace review |
| DOM | DOM-WAL-001 | OEM walk-away locking intent: lock all doors within 2 s (illustrative project target) after all fobs leave interior zone and all doors closed; ASIL QM. | `REQ-BODY-DOOR-014`, `StR-BODY-ACCESS-003` | Inspection, vehicle test |
| SYS.1 | SYS1-WAL-001 | Vehicle function and QM safety allocation with HIL, vehicle and key-fob range verification. | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021` | HIL, vehicle test |
| SYS.2 | SYS2-WAL-001 | Allocation across BCM, keyless interface, CAN FD, LIN, door modules, latch sensors and H-bridge actuators. | `REQ-BCM-DOOR-002`, `REQ-DDM-LOCK-011`, `IF-DDM-LOCK-004` | HIL integration test |
| HWE.1 | HWE-WAL-001 | Seven to nine 125 kHz LF antennas and RKE receiver (vendor claim), per-door latch switch triplet with 10 ms sampling and 20 ms stable debounce (illustrative). | `REQ-BODY-DOOR-026`, `IF-DDM-LOCK-001`, `REQ-DDM-LOCK-001` | Bench RF and switch bounce test |
| HWE.2 | HWE-WAL-003 | Protected H-bridge or relay drive with 1 ms current sense, 350 ms max drive, stall cutoff and open/short diagnosis (illustrative). | `IF-DDM-LOCK-002`, `REQ-DDM-LOCK-007`, `REQ-IF-005` | Bench electrical fault injection |
| HWE.3 | HWE-WAL-005 | Hardware-disable gate under undervoltage or watchdog fault, BCM SBC wake and supply monitor, EMC alignment with ISO 11452-2 and ISO 7637-2 (assumption), secure element or HSM. | `REQ-BODY-SYS-027`, `REQ-BODY-ACC-010`, `REQ-NF-002` | EMC test, undervoltage injection, inspection |

## Vehicle-to-Stack Context Diagram

`CH-SPEC-001-002`: unbroken DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4 context for `REQ-BODY-DOOR-014` and `REQ-DDM-LOCK-011..013`.

```mermaid
flowchart TD
    V["Vehicle and Driver: park, close doors, walk away"] --> DOM["DOM-WAL-001: 2 s lock target QM"]
    DOM --> S1["SYS1-WAL-001: BCM locks all doors"]
    S1 --> S2["SYS2-WAL-001: BCM decision and DDM execution"]
    S2 --> HW["HWE-WAL-001..005: LF antennas, RKE, latch switches, H-bridge, SBC"]
    S2 --> SW1["SWE1-WAL-001..002: debounce, consensus, E2E, Dem"]
    HW --> SWC["SWC-BCM-DOOR and SWC-DDM-LOCK via AUTOSAR RTE"]
    SW1 --> SWC
    SWC --> MOD["MOD-001..006: state machine, debouncer, consensus, arbiter, sequencer"]
    MOD --> CODE["SWE4-WAL-001..002: MISRA C:2025 guards, auth, dual-inverted storage"]
    CODE --> ACT["All doors LOCKED and one confirmation flash"]
    ACT -.->|"mechanical release independent"| V
```

## System Architecture Diagram

`CH-SPEC-001-003`: system architecture covering the BCM, keyless interface with LF antennas and RKE, CAN FD and LIN networks, door modules, power and the independent safe-state path (`REQ-IF-001`, `REQ-IF-002`, `HWE-WAL-001..005`).

```mermaid
flowchart LR
    FOB["Key fob or phone credential"] -->|"125 kHz LF wake and UHF or UWB response"| ANT["LF antennas and RKE receiver"]
    ANT --> KL["Keyless and immobilizer function"]
    KL -->|"CAN FD authenticated fob zone"| BCM["ECU-BODY-BCM / SWC-BCM-DOOR"]
    PWR["12 V battery and SBC"] --> BCM
    BCM -->|"UDS 0x19 0x14 0x22 0x2E 0x27"| DIAG["Diagnostic tester and Dem"]
    BCM -->|"LIN 2.2A DDM_LockCmd E2E"| DDM1["ECU-BODY-DDM FL / SWC-DDM-LOCK"]
    BCM -->|"LIN 2.2A DDM_LockCmd E2E"| DDM2["ECU-BODY-DDM FR RL RR"]
    DDM1 -->|"H-bridge protected drive"| ACT["Door lock actuators"]
    DDM1 -->|"latch triplets and current sense"| ACT
    DDM1 -->|"DDM_DoorStatus E2E"| BCM
    DDM2 -->|"DDM_DoorStatus E2E"| BCM
    BCM -->|"P-LockFeedback"| LIGHT["Exterior light confirmation"]
    ACT -.->|"safe state: mechanical key and interior release"| SAFE["Independent mechanical unlock"]
```

## Functional and Algorithmic Flow Diagram

`CH-SPEC-001-004`: functional flow with interior-zone hysteresis, debounce, plausibility, local veto, retry and safe-state branch (`ALG-WAL-001..005`, `REQ-004`, `REQ-006`, `REQ-DDM-LOCK-012`).

```mermaid
flowchart TD
    A["Per-fob sample 20 ms: ID zone auth freshness relay"] --> B{"E2E CRC counter and auth OK?"}
    B -->|"no"| DEG["DEGRADED: inhibit lock, log security event, Dem DTC"]
    B -->|"yes"| HYST{"Exit hysteresis 100 mm crossed?"}
    HYST -->|"no"| MON["MONITORING: stay unlocked"]
    HYST -->|"yes"| DB{"Outside stable for 500 ms?"}
    DB -->|"no"| MON
    DB -->|"yes"| CONS{"Every learned fob outside?"}
    CONS -->|"no"| MON
    CONS -->|"yes"| ELIG{"All closures latched and no occupant?"}
    ELIG -->|"no"| INH["INHIBITED: cancel timer, warn driver"]
    ELIG -->|"yes"| PEND["PENDING_LOCK: 2 s budget"]
    PEND --> OVR{"Manual override or fob re-entry?"}
    OVR -->|"yes"| MON
    OVR -->|"no"| CMD["Send WalkAwayLockReq E2E to all door modules"]
    CMD --> VETO{"DDM FULLY_LATCHED and handle released?"}
    VETO -->|"no"| REJ["Report VETO_AJAR or VETO_HANDLE: no confirmation"]
    VETO -->|"yes"| DRV["Drive actuator <= 500 ms with current protection"]
    DRV --> FB{"Two consecutive DDM_DoorStatus LOCKED?"}
    FB -->|"yes"| OK["All doors LOCKED: one flash and alarm set"]
    FB -->|"no"| RT{"Retry used?"}
    RT -->|"no"| CMD
    RT -->|"yes"| FLT["Door FAULTED: DTC B1A10, no false success"]
```

## Interaction Sequence Diagram

`CH-SPEC-001-005`: sequence with key-fob range, sleep/wake and fault-injection recovery (`REQ-001..006`, `REQ-009`, `REQ-010`, `REQ-IF-001`, `REQ-IF-004`).

```mermaid
sequenceDiagram
    autonumber
    participant FOB as Key fob asleep then awake
    participant ANT as LF antennas and RKE receiver
    participant KEY as Keyless zone aggregator
    participant BCM as BCM SWC-BCM-DOOR
    participant RTE as RTE and Dem
    participant DDM as Door module SWC-DDM-LOCK
    participant TST as Diagnostic tester
    Note over FOB,ANT: Vehicle asleep fob asleep RKE and LF wake alive
    ANT->>FOB: LF wake and fresh challenge
    FOB-->>ANT: UHF challenge response and ranging
    ANT->>KEY: Ranging and zone sample
    KEY->>BCM: P-KeyZone INTERIOR auth OK counter
    BCM->>BCM: Arm MONITORING power OFF all latched
    Note over FOB,BCM: Driver walks away with last fob
    ANT->>FOB: Periodic LF range check
    FOB-->>ANT: Range crosses 100 mm hysteresis illustrative
    KEY->>BCM: P-KeyZone EXTERIOR auth OK counter
    BCM->>BCM: 500 ms exit debounce and multi-fob consensus
    BCM->>DDM: IF-DDM-LOCK-004 WalkAwayLockReq E2E
    DDM->>DDM: Check FULLY_LATCHED and handle released
    DDM->>DDM: Drive H-bridge max 350 ms illustrative
    DDM-->>BCM: IF-DDM-LOCK-005 LOCKED OK two frames E2E
    BCM->>RTE: P-LockFeedback one confirmation flash and alarm set
    Note over BCM,DDM: Fault injection: LIN status lost for 300 ms illustrative
    DDM--xBCM: DDM_DoorStatus missing
    BCM->>RTE: Dem_SetEventStatus U1A01 state UNKNOWN
    BCM->>TST: UDS 0x19 DTC read after recovery
    TST->>BCM: UDS 0x27 SecurityAccess then 0x2E calibration write
```

## SWC and Software Architecture Diagram

`CH-SPEC-001-006`: AUTOSAR Classic SWC layering, RTE/VFB ports, runnables, BSW services and MCAL (`SWE2-WAL-001`, `ARCH-001..010`, `MOD-001..013`).

```mermaid
flowchart TD
    subgraph ASW["AUTOSAR Application Layer"]
        BCM_SW["SWC-BCM-DOOR"]
        R1["Wa_20ms_Main MOD-001"]
        R2["Wa_Consensus_20ms MOD-002 003"]
        R3["Wa_Arbiter_20ms MOD-004"]
        DDM_SW["SWC-DDM-LOCK"]
        R4["Ddm_Latch_10ms MOD-006"]
        R5["Ddm_Drive_1ms MOD-005"]
    end
    subgraph RTE["RTE and VFB"]
        P1["P-KeyZone and P-DoorStatus"]
        P2["P-LockCmd and WalkAwayLockReq"]
        P3["P-LockFeedback and P-FaultEvent"]
    end
    subgraph BSW["BSW Services"]
        COM["Com and E2E Profile 1"]
        DEM["Dem and Dcm"]
        NVM["NvM and EcuM and WdgM"]
        IO["IoHwAb"]
    end
    subgraph MCAL["MCAL and Drivers"]
        CAN["CAN FD Driver ISO 11898"]
        LIN["LIN 2.2A Master Slave Driver"]
        ADC["ADC and DIO and PWM H-bridge"]
    end
    BCM_SW --> R1
    BCM_SW --> R2
    BCM_SW --> R3
    DDM_SW --> R4
    DDM_SW --> R5
    R1 --> P1
    R3 --> P2
    R3 --> P3
    R4 --> P1
    R5 --> P2
    P1 --> COM
    P2 --> COM
    P3 --> DEM
    COM --> CAN
    COM --> LIN
    DEM --> NVM
    IO --> ADC
    IO --> LIN
```

## State Flow and State Machine

`CH-SPEC-001-007`: BCM walk-away state machine derived from the canonical state flow in `access-and-security.md` and `MOD-001` (`REQ-001`, `REQ-003`, `REQ-007`, `REQ-009`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`).

```mermaid
stateDiagram-v2
    [*] --> INHIBITED
    INHIBITED --> MONITORING: power off and fob inside and all closures latched
    MONITORING --> INHIBITED: closure ajar or occupant or fob inside
    MONITORING --> PENDING_LOCK: all fobs outside after debounce and hysteresis
    PENDING_LOCK --> INHIBITED: closure opens or fob re-enters
    PENDING_LOCK --> MONITORING: manual override cancels timer
    PENDING_LOCK --> LOCKED: all doors report LOCKED with valid feedback
    PENDING_LOCK --> DEGRADED: fob timeout or bus timeout or E2E error
    MONITORING --> DEGRADED: fob timeout or bus timeout or E2E error
    LOCKED --> INHIBITED: authenticated unlock or mechanical release
    LOCKED --> DEGRADED: communication loss or supply invalid
    DEGRADED --> INHIBITED: valid feedback and three valid cycles and supply valid
```

`CH-SPEC-001-008`: door-lock state machine on `SWC-DDM-LOCK` including local anti-lock-in veto and faulted safe state (`REQ-DDM-LOCK-011..013`, `REQ-DDM-LOCK-016`).

```mermaid
stateDiagram-v2
    [*] --> UNLOCKED
    UNLOCKED --> FULLY_LATCHED: primary and secondary latch stable 20 ms
    UNLOCKED --> VETO_AJAR: WalkAwayLockReq while latch not fully latched
    FULLY_LATCHED --> DRIVING_LOCK: valid fresh WalkAwayLockReq and handle released
    FULLY_LATCHED --> VETO_HANDLE: handle pull detected
    VETO_AJAR --> UNLOCKED: latch fully latched and new valid request
    VETO_HANDLE --> FULLY_LATCHED: handle released and no lock request
    DRIVING_LOCK --> LOCKED: end of travel and latch feedback two frames
    DRIVING_LOCK --> FAULTED: stall or open load or short or overcurrent
    LOCKED --> UNLOCKED: valid unlock request and no child lock block
    FAULTED --> UNLOCKED: fault cleared and new valid request
    DRIVING_LOCK --> UNLOCKED: mechanical handle release aborts drive
```

## Module Design and Code-Level Design

`CH-SPEC-001-009`: SWE.3 module contract for `MOD-001` Walk-Away State Coordinator / `MOD-004` Lock Command Arbiter on `SWC-BCM-DOOR`, with DDM execution delegated to `MOD-005` and `MOD-006` on `SWC-DDM-LOCK` (`SWE3-WAL-001`, `SWE3-WAL-002`, `MOD-001`, `MOD-004`, `REQ-006`, `REQ-NF-005`).

**SWE.3 module contract (illustrative budgets):**

| Item | Contract |
|---|---|
| Runnable and task | `Wa_20ms_Main` and `Wa_Arbiter_20ms`, 20 ms cyclic on BCM AUTOSAR Classic task; WCET <= 5 ms, RAM <= 512 bytes, stack static (illustrative) |
| Input ports | `Rte_Read_P_KeyZone_FobZoneSample` (fob ID, zone, authStatus, freshnessCnt, ageMs, relayFlag); `Rte_Read_P_DoorStatus_DoorClosedMask`; `Rte_Read_P_OccupantDetected`; `Rte_Read_P_SupplyVoltage_Mv` |
| Output ports | `Rte_Write_P_LockCmd_WalkAwayLockReq` (E2E Profile 1 CRC and alive counter); `Rte_Write_P_LockFeedback_ConfirmFlash`; `Dem_SetEventStatus` |
| Internal data | `static Wa_FobSampleType wa_fobSample[4]`, `static uint16 wa_exitStableMs`, `static uint8 wa_allOutsideConfirm`, `static uint8 wa_allOutsideConfirmInv`, `static uint8 wa_retryCount` (capacity 4 illustrative) |
| Error handling and return codes | `WA_OK`, `WA_INHIBITED_AJAR`, `WA_CANCELLED_OVERRIDE`, `WA_FAULT_DETECTED`, `WA_ERR_INVALID_STATE`; Dem events for supply/input invalid, auth reject and inhibited ajar |
| Safe state | All lock commands suppressed, state DEGRADED or INHIBITED, doors hold last confirmed state; independent mechanical unlock unaffected |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative):**

```c
/* CH-SPEC-001-009 / SWE4-WAL-001 and SWE4-WAL-002: static allocation only. */
/* No malloc, bounded loops, explicit init, dual-inverted storage, Dem guards. */
#include "Wa_Types.h"
#include "Dem.h"

#define WA_FOB_MAX          4U
#define WA_EXIT_DEBOUNCE_MS 500U
#define WA_TASK_PERIOD_MS   20U
#define WA_SAMPLE_TIMEOUT_MS 300U
#define WA_VOLT_MIN_MV      9000U
#define WA_VOLT_MAX_MV      16000U
#define WA_DOOR_CLOSED_MASK 0x0FU

typedef struct {
    uint8  authStatus;
    uint16 freshnessCnt;
    uint8  zone;
    uint16 ageMs;
    uint8  relayFlag;
} Wa_FobSampleType;

static uint16 wa_exitStableMs;
static uint8  wa_allOutsideConfirm;
static uint8  wa_allOutsideConfirmInv;

static Std_ReturnType Wa_EvaluateWalkAway(const Wa_FobSampleType *samples,
                                          uint8 sampleCount,
                                          uint16 supplyMv,
                                          uint8 doorClosedMask,
                                          uint8 occupantDetected)
{
    Std_ReturnType ret = E_NOT_OK;
    uint8 idx;
    uint8 allOutside = 1U;
    uint8 dataValid = 1U;

    if ((samples != NULL_PTR) && (sampleCount <= WA_FOB_MAX) &&
        (supplyMv >= WA_VOLT_MIN_MV) && (supplyMv <= WA_VOLT_MAX_MV))
    {
        for (idx = 0U; (idx < sampleCount) && (dataValid == 1U); ++idx)
        {
            /* Security auth: reject unauthenticated, stale or relay-flagged data */
            if ((samples[idx].authStatus != WA_AUTH_OK) ||
                (samples[idx].ageMs > WA_SAMPLE_TIMEOUT_MS) ||
                (samples[idx].relayFlag != 0U))
            {
                dataValid = 0U;
                (void)Dem_SetEventStatus(WA_DEM_AUTH_REJECT,
                                         DEM_EVENT_STATUS_FAILED);
            }
            else if (samples[idx].zone == WA_ZONE_INTERIOR)
            {
                allOutside = 0U;
            }
            else
            {
                /* Exterior or boundary: consensus still requires all outside */
            }
        }

        if (dataValid == 0U)
        {
            wa_allOutsideConfirm = 0U;
            wa_allOutsideConfirmInv = 0xFFU;
            wa_exitStableMs = 0U;
        }
        else
        {
            if (allOutside == 1U)
            {
                if (wa_exitStableMs < WA_EXIT_DEBOUNCE_MS)
                {
                    wa_exitStableMs += WA_TASK_PERIOD_MS;
                }
            }
            else
            {
                wa_exitStableMs = 0U;
            }

            /* Plausibility: no lock with ajar closure or occupant */
            if ((allOutside == 1U) &&
                (wa_exitStableMs >= WA_EXIT_DEBOUNCE_MS) &&
                (doorClosedMask == WA_DOOR_CLOSED_MASK) &&
                (occupantDetected == 0U) &&
                ((wa_allOutsideConfirm ^ wa_allOutsideConfirmInv) == 0xFFU))
            {
                wa_allOutsideConfirm = 0xA5U;
                wa_allOutsideConfirmInv = (uint8)(~wa_allOutsideConfirm);
                ret = E_OK;
            }
            else
            {
                wa_allOutsideConfirm = 0U;
                wa_allOutsideConfirmInv = 0xFFU;
                (void)Dem_SetEventStatus(WA_DEM_INHIBITED_AJAR,
                                         DEM_EVENT_STATUS_FAILED);
            }
        }
    }
    else
    {
        wa_exitStableMs = 0U;
        (void)Dem_SetEventStatus(WA_DEM_SUPPLY_OR_INPUT,
                                 DEM_EVENT_STATUS_FAILED);
    }

    return ret;
}
```

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| Walk-away locking within 2 s, ASIL QM, `StR-BODY-ACCESS-003`, `SCN-BODY-DOOR-021`/`022` | Task.md (`../../Task.md`, local-only), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md), [requirements.md](./v-model/requirements.md) | Verified / (illustrative) - OEM project target, not a regulation |
| QM allocation and ISO 26262:2018 concept and software development context | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25 | Standard / Verified; ASIL labels pending project HARA |
| Production PEPS wakes a sleeping fob via 125 kHz LF antennas, typically seven to nine antennas, UHF response | [Microchip/Atmel LF driver article](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ProductDocuments/SupportingCollateral/article_ac9_how-to-define-the-lf-drivers-key.pdf) - accessed 2026-12-25 | Vendor claim |
| Relay attacks on passive keyless entry demonstrated on ten vehicles from eight manufacturers up to 50 m non-line-of-sight | [Francillon, Danev, Capkun, IACR ePrint 2010/332](https://eprint.iacr.org/2010/332.pdf) - accessed 2026-12-25 | Verified (Reference) |
| ISO/SAE 21434 TARA lifecycle and UN R155 CSMS approval with Annex 5 threat coverage | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 PDF](https://unece.org/sites/default/files/2021-03/R155e.pdf), [VCA cyber security guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25 | Standard / Verified - R155 applies to manufacturer CSMS, not a single ECU |
| UDS application services 0x19, 0x14, 0x22, 0x27, 0x2E and AUTOSAR DCM/DEM DTC handling | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [AUTOSAR CP SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 | Standard / Verified |
| LIN 2.2A frames with checksum and counter; CAN FD standardised as ISO 11898-1:2015 | [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [Bosch CAN FD](https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/) - accessed 2026-12-25 | Standard / Vendor claim |
| AUTOSAR Classic SWC, RTE, VFB and BSW layering | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25 | Standard / Verified |
| ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6 and HWE.1-HWE.4 process mapping; repository SWE.3/SWE.4 documentation convention | [Automotive SPICE](https://www.automotivespice.com/), [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 | Standard / Verified |
| CAN FD vs LIN door bus and 5 mA vs 100 uA low-power budget differences across handbook and spec pages | [Reality check report](../../docs/reality-check/REALITY_CHECK_REPORT.md), [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md), [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md) - accessed 2026-12-25 | Verified - flagged for calibration reconciliation; all values illustrative |
| 500 ms debounce, 100 mm hysteresis, 300 ms timeouts, 20 ms task, 5 ms WCET, 9 V to 16 V, -40 degC to +85 degC, DTC identifiers, 32-event log | [v-model/requirements.md](./v-model/requirements.md) Assumptions - accessed 2026-12-26 | (illustrative) / (assumption) - not mandated by any cited regulation |

## References

1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Level-Chain Template](../../templates/level-chain-template.md), Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26 (Standard / Repository process).
2. [Source Register](../../docs/reality-check/SOURCES.md) and [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-25/26 (Verified corpus).
3. Task.md (`../../Task.md`, local-only), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md), [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md), [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md) - accessed 2026-12-26 (Verified canonical IDs).
4. [spec.md](./spec.md), [v-model/requirements.md](./v-model/requirements.md), [v-model/system-design.md](./v-model/system-design.md), [v-model/architecture-design.md](./v-model/architecture-design.md), [v-model/module-design.md](./v-model/module-design.md) - accessed 2026-12-26 (Verified V-Model baseline).
5. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25 (Standard).
6. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html) - accessed 2026-12-25 (Standard).
7. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [UN R155 PDF](https://unece.org/sites/default/files/2021-03/R155e.pdf), [UN R116 Rev.1 PDF](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) - accessed 2026-12-25 (Standard / Normative).
8. [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25 (Standard / Normative).
9. [Microchip/Atmel LF driver article](https://ww1.microchip.com/downloads/aemDocuments/documents/OTH/ProductDocuments/SupportingCollateral/article_ac9_how-to-define-the-lf-drivers-key.pdf), [Francillon et al. ePrint 2010/332](https://eprint.iacr.org/2010/332.pdf), [CCC Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/) - accessed 2026-12-25 (Vendor claim / Reference).
10. MISRA C:2025 and CERT C coding rules referenced as code-level quality basis per [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26 (Standard; code snippet is illustrative and not a certified implementation).

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [Template](../../templates/level-chain-template.md)*
