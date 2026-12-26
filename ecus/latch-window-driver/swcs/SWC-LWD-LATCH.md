# SWC-LWD-LATCH: Latch State, Soft Close and Walk-Away Veto

**ECU:** [ECU-BODY-LWD](../README.md) | **Identifier prefix:** `SWC-LWD-LATCH` | **Status:** Draft (2026-12-26)
**Architecture:** [architecture.md](../architecture.md) | **Working concept:** [working-concept.md](../working-concept.md) | **Traceability:** [requirements-trace.md](../requirements-trace.md)

## 1. Purpose and Responsibilities

`SWC-LWD-LATCH` runs on `ECU-BODY-LWD` and owns one powered door latch: it samples primary, secondary, ajar/courtesy and handle release switches, qualifies transitions with dual-channel plausibility, drives the latch H-bridge for soft-close cinch with obstacle reversal, and provides the local safety veto for the canonical walk-away locking requirement `REQ-BODY-DOOR-014`. Key-fob authentication, interior localisation and the 2 s vehicle-level locking policy remain with the BCM (`REQ-BODY-DOOR-014`, scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`; [specs/001-walk-away-locking](../../../specs/001-walk-away-locking/v-model/requirements.md)). The local latch/ajar supervision is ASIL A *(illustrative, pending HARA)*; comfort cinch is QM.

The dominant field-degradation driver is [`PP-BODY-001`](../../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md): a single noisy latch wake pin causes periodic parked wake-ups and battery drain. `SWC-LWD-LATCH` counters this with stability qualification, secondary-channel agreement and persisted wake-reason counters.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-PrimaryLatch | `IF-LWD-LATCH-001` | `PrimaryLatch` - `OPEN` / `HALF` / `FULL` digital contacts | Latch assembly | 10 ms poll *(illustrative)* | Hardware glitch filter plus software stability qualification |
| P-SecondaryLatch | `IF-LWD-LATCH-002` | `SecondaryLatch`, `AjarSwitch` | Latch assembly | 10 ms poll, wake-capable | Dual-channel agreement required for wake and state change |
| P-Handle | `IF-LWD-LATCH-003` | `HandleRelease` | Door handle | 10 ms poll, wake-capable | Pulled handle produces `VETO_HANDLE` |
| P-LatchCurrent | `IF-LWD-LATCH-004` | `LatchMotorCurrent` - ADC counts scaled to mA | Latch shunt / amplifier | 1 ms | Stall, end-of-travel signature and cinch obstacle detection |
| P-LatchCmd | `IF-LWD-BUS-001` | `LWD_LatchCmd` PDU: `WalkAwayLockReq`, `CinchReq`, `UnlockReq`, `Counter`, `CRC` (LIN `0x40`, *(illustrative)*) | BCM or `ECU-BODY-DDM` | 20 ms cyclic + event | E2E Profile 1 *(illustrative)*, 100 ms command timeout *(illustrative)* |
| P-ChildLock | `IF-LWD-LATCH-007` | `ChildLockActive`, `ChildLockValid` | BCM / door lockout | 20 ms | Interlock input for deadlock/child-lock reporting |
| P-DiagOverride | `IF-LWD-DIAG-003` | `RoutineRequest` - cinch actuator test | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event | Allowed only with active extended session and `ActuatorOverrideAllowed` |
| P-SupplyTemp | `IF-LWD-DIAG-006` | `SupplyVoltage`, `BoardTemp` | SBC / ADC | 10 ms | Low-voltage and thermal inhibit |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-LatchDrive | `IF-LWD-LATCH-005` | `LatchMotorDrive` - H-bridge `IN1`, `IN2`, `EN` | Latch H-bridge | 1 ms control loop | Safe default OFF; bounded 1.5 s cinch timeout *(illustrative)* |
| P-LatchStatus | `IF-LWD-LATCH-006` | `LatchStatus` PDU: `LatchState`, `AjarState`, `CinchState`, `VetoReason`, `LockResult`, `Counter`, `CRC` | BCM / `ECU-BODY-DDM` | 20 ms cyclic + event on change | E2E-protected; `LockResult` confirmed in two consecutive frames |
| P-DoorOpen | `IF-LWD-WIN-008` | `DoorOpenState`, `DoorOpenValid` | [SWC-LWD-WIN](SWC-LWD-WIN.md) | 10 ms + event | Aborts global close when door opens |
| P-FaultEvent | `IF-LWD-DIAG-002` | `FaultEvent` - latch plausibility, stall, overcurrent, freeze-frame data | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event | Debounced 100 ms *(illustrative)* before confirmed DTC |
| P-WakeInfo | `IF-LWD-DIAG-004` | `WakeReason`, `WakeReasonCounter`, `UnplannedWakeFlag` | [SWC-LWD-DIAG](SWC-LWD-DIAG.md) | Event on wake | Field evidence for `PP-BODY-001` |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> NORMAL: self test passed
    INIT --> LATCH_FAULT: plausibility failed
    NORMAL --> QUALIFYING: latch input edge
    QUALIFYING --> NORMAL: stability and secondary agreement
    QUALIFYING --> NORMAL: glitch rejected
    QUALIFYING --> LATCH_FAULT: contradiction timer expired
    NORMAL --> CINCHING: valid cinch request and preconditions
    CINCHING --> CINCH_REVERSE: obstacle current signature
    CINCH_REVERSE --> NORMAL: reversal complete
    CINCHING --> NORMAL: full latch reached
    CINCHING --> SAFE_STOP: stall timeout or overcurrent
    NORMAL --> VETO_ACTIVE: walkaway request with ajar or handle pulled
    VETO_ACTIVE --> NORMAL: veto reported
    NORMAL --> SAFE_STOP: command timeout or supply low
    SAFE_STOP --> NORMAL: fault healed and fresh command
    LATCH_FAULT --> NORMAL: fault healed and power cycle
```

- **Debounce and qualification:** latch contacts are polled every 10 ms *(illustrative)*; a transition is accepted only after the primary contact is stable for 80 ms *(illustrative, following `PP-BODY-001`)* and the secondary/ajar channels agree. A contradiction lasting longer than the fault timer sets fail-safe `DoorAjar = true` and reports `LatchPlausFault`; short glitches increment `WakeReasonCounter` without waking the network.
- **Walk-away locking (`REQ-BODY-DOOR-014`):** on an E2E-valid, fresh `WalkAwayLockReq`, the SWC checks `LatchState == FULL_LATCH` and `HandleRelease == false`. If either check fails it reports `VETO_AJAR` or `VETO_HANDLE` for two consecutive status frames so the BCM does not confirm walk-away lock. Otherwise it permits the lock command, executes a bounded cinch where fitted, and confirms `LockResult = OK` within the 2 s *(illustrative)* vehicle budget.
- **Soft-close cinch:** a cinch request is allowed only when the latch is in the half-latch cinch zone, no handle is pulled, supply is within 9 V to 16 V *(illustrative)* and no thermal or stall fault is active. The H-bridge is driven for at most 1.5 s *(illustrative)*; an end-of-travel current drop confirms closure, while a current-rise/stall signature with falling motor speed triggers reversal (`CINCH_REVERSE`) and reporting of `CinchObstacle`.
- **Mechanical escape:** the SWC never energises the latch in a way that removes the mechanical interior release path; deadlock/child-lock interlocks are reported to door-level functions and never decided locally from a single switch.

## 4. Sequence Diagram

Walk-away locking with local ajar veto (aligned with `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`):

```mermaid
sequenceDiagram
    participant BCM as BCM - LIN commander
    participant BUS as Body LIN 2.2A
    participant LATCH as SWC-LWD-LATCH
    participant HW as Latch switches and H-bridge
    participant DIAG as SWC-LWD-DIAG

    BCM->>BCM: authenticate fobs and confirm all doors closed per REQ-BODY-DOOR-014
    BCM->>BUS: LWD_LatchCmd WalkAwayLockReq 1 counter n CRC
    BUS->>LATCH: frame 0x40 at scheduled slot
    LATCH->>LATCH: E2E CRC counter Data ID and freshness check
    LATCH->>HW: read primary secondary ajar and handle
    HW-->>LATCH: HALF_LATCH and ajar true
    LATCH->>BUS: LWD_LatchStatus VETO_AJAR counter n CRC
    BUS->>BCM: frame 0x41 - BCM suppresses walk-away lock confirmation
    Note over LATCH,DIAG: Unqualified latch bounce increments WakeReasonCounter without network wake
    LATCH->>DIAG: report latch plausibility or veto diagnostic data
```

## 5. Use Cases

### UC-LWD-LATCH-001: Walk-away locking with local veto

- **Actors:** BCM (commander), driver, `SWC-LWD-LATCH`, latch assembly.
- **Preconditions:** Vehicle parked, power mode OFF/SLEEP-PREP, latch qualified, E2E parameters configured.
- **Main flow:** BCM confirms all fobs outside interior zone and issues `WalkAwayLockReq`; `SWC-LWD-LATCH` validates E2E and local latch/handle state; if `FULL_LATCH` and handle released, drives bounded cinch and confirms `LockResult = OK`; otherwise reports `VETO_AJAR` or `VETO_HANDLE`.
- **Alternate / fault flow:** Corrupted CRC or stale counter -> ignore command and report E2E fault evidence; command timeout -> safe stop.
- **Linked requirements:** `REQ-LWD-LATCH-001`, `-002`, `-003`, `-004`, `-005`, `-011`, `-012`.

### UC-LWD-LATCH-002: Soft-close cinch with obstacle reversal

- **Actors:** Occupant closing door from half-latch, `SWC-LWD-LATCH`, latch motor H-bridge.
- **Preconditions:** Latch in half-latch cinch zone, supply in range, no handle pull or thermal inhibit.
- **Main flow:** Cinch request accepted; H-bridge drives in close direction with bounded timer; current signature confirms full latch; status reports `FULL_LATCH`.
- **Alternate / fault flow:** Current rise with speed drop indicates striker obstruction -> reverse drive, report `CinchObstacle`, return to `HALF_LATCH`; stall timeout -> `SAFE_STOP` and DTC.
- **Linked requirements:** `REQ-LWD-LATCH-006`, `-007`, `-008`, `-014`, `-016`.

### UC-LWD-LATCH-003: Qualified wake and parked current protection

- **Actors:** Parked vehicle, latch switch, `SWC-LWD-LATCH`, `SWC-LWD-DIAG`.
- **Preconditions:** `SLEEP` mode, latch wake line armed, wake qualification active.
- **Main flow:** Real door opening holds primary stable beyond the qualification window with secondary agreement -> wake accepted and communication started.
- **Alternate / fault flow:** Short bounce or channel contradiction -> wake rejected, `UnplannedWakeFlag` logged, network remains asleep (`PP-BODY-001`).
- **Linked requirements:** `REQ-LWD-LATCH-001`, `-002`, `-013`, `REQ-LWD-DIAG-011`, `-012`.

## 6. Requirements

| ID | Requirement statement | ASIL *(illustrative)* | Source / canonical trace | Verification |
|---|---|---|---|---|
| `REQ-LWD-LATCH-001` | The SWC shall sample primary, secondary, ajar and handle contacts every 10 ms *(illustrative)* with hardware glitch filtering and expose the raw channels to qualification. | ASIL A | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-007`, `PP-BODY-001` | HIL signal injection |
| `REQ-LWD-LATCH-002` | A latch transition shall be accepted only after the primary channel is stable for 80 ms *(illustrative)* and the secondary/ajar channel agrees; shorter glitches shall not wake the network. | ASIL A | `PP-BODY-001`, `REQ-BODY-SYS-003`, `REQ-BODY-DOOR-014` | HIL pulse trains 1-100 ms |
| `REQ-LWD-LATCH-003` | The SWC shall classify `OPEN`, `HALF_LATCH`, `FULL_LATCH` and `LATCH_FAULT`; on contradiction longer than the fault timer *(100 ms illustrative)* it shall report fail-safe `DoorAjar = true`. | ASIL A | `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-014` | Contradiction injection / unit test |
| `REQ-LWD-LATCH-004` | On a valid walk-away lock request, the SWC shall veto with `VETO_AJAR` or `VETO_HANDLE` whenever the latch is not `FULL_LATCH` or the handle is pulled. | ASIL A (veto); policy QM | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-022` | HIL walk-away veto test |
| `REQ-LWD-LATCH-005` | The SWC shall report E2E-protected `LatchStatus` cyclically and confirm `LockResult` in at least two consecutive frames after bounded cinch completes, within the 2 s *(illustrative)* vehicle budget. | QM / ASIL A (status) | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-021` | Bus trace / E2E test |
| `REQ-LWD-LATCH-006` | Soft-close cinch shall be enabled only in the half-latch cinch zone with handle released, supply in 9 V to 16 V *(illustrative)*, no thermal inhibit and valid latch qualification. | QM | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | HIL precondition matrix |
| `REQ-LWD-LATCH-007` | Cinch drive shall be bounded to 1.5 s *(illustrative)* and terminate on an end-of-travel current signature; timeout shall cut the H-bridge and set `LatchMotorStall`. | QM | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | Motor bench / stall test |
| `REQ-LWD-LATCH-008` | The SWC shall detect a cinch obstacle from current rise with falling motor speed, reverse the latch drive and report `CinchObstacle`. | ASIL A *(illustrative)* | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | Bench striker obstruction test |
| `REQ-LWD-LATCH-009` | The SWC shall preserve the mechanical release path and shall not electrically latch the door while an interior release request is active unless a valid deadlock interlock is present. | ASIL A *(illustrative)* | `REQ-BODY-DOOR-010`, `REQ-BODY-DOOR-014` | Vehicle mechanical release test |
| `REQ-LWD-LATCH-010` | The SWC shall report deadlock and child-lock interlock status with validity flags to door-level functions and shall never auto-reapply deadlock on wake without latch requalification. | QM | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-023` | HIL interlock matrix |
| `REQ-LWD-LATCH-011` | The SWC shall verify E2E CRC, counter, Data ID and freshness of `LWD_LatchCmd` before any drive and reject repeated or stale counters. | ASIL A *(illustrative)* | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-021` | E2E corruption injection |
| `REQ-LWD-LATCH-012` | On loss of E2E-valid commands for more than 100 ms *(illustrative)*, the SWC shall stop active cinch, hold the last confirmed latch state and notify the diagnostic SWC. | ASIL A *(illustrative)* | `REQ-BODY-SYS-020`, `REQ-BODY-DOOR-014` | Network-loss HIL |
| `REQ-LWD-LATCH-013` | The SWC shall qualify every local wake reason and expose `WakeReason` and `WakeReasonCounter` for unplanned-wake diagnosis. | QM | `PP-BODY-001`, `REQ-BODY-SYS-002`, `-003` | 24 h parked-current trace |
| `REQ-LWD-LATCH-014` | The SWC shall inhibit cinch drive when supply is outside 9 V to 16 V *(illustrative)* or the board thermal limit is reached. | QM | `REQ-BODY-WIN-010`, `REQ-BODY-SYS-006` | Supply ramp and thermal bench |
| `REQ-LWD-LATCH-015` | After reset, the SWC shall reconstruct the last confirmed latch state from CRC-checked double-buffered NVM, defaulting to `AJAR_UNKNOWN` and fail-safe ajar if invalid. | ASIL A *(illustrative)* | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-029` | Power-cycle and NVM CRC test |
| `REQ-LWD-LATCH-016` | The SWC shall report latch plausibility, stall, overcurrent and cinch-obstacle events with freeze-frame data to `SWC-LWD-DIAG` after 100 ms *(illustrative)* debounce. | QM | `REQ-BODY-SYS-013`, `REQ-BODY-DOOR-007` | Fault injection / UDS `0x19` |

### 6.1 Scenario Records

#### SCN-LWD-LATCH-001 - Normal latch state transitions and NVM reconstruction

- **Given:** Vehicle parked, latch healthy, primary/secondary/ajar contacts consistent, valid NVM CRC.
- **When:** Door opens from `FULL_LATCH` through `OPEN` and returns to `HALF_LATCH` then `FULL_LATCH`; power cycle occurs after closure.
- **Then:** Each transition is qualified and `LatchStatus` reports the correct state; after reset the last confirmed state is restored from NVM.
- **Fault Injection:** Corrupted NVM CRC on reset.
- **Recovery:** State defaults to `AJAR_UNKNOWN` with fail-safe ajar, DTC stored, requalification required.
- **Linked Requirements:** `REQ-LWD-LATCH-001`, `REQ-LWD-LATCH-003`, `REQ-LWD-LATCH-015`.

#### SCN-LWD-LATCH-002 - Bounce rejection and qualified wake (`PP-BODY-001`)

- **Given:** Vehicle asleep, latch wake line armed, parked-current measurement active.
- **When:** HIL injects pulse trains of 1, 5, 10, 20, 40, 60, 80 and 100 ms on the latch input; secondary channel is held closed during a contradiction run.
- **Then:** Pulses below 80 ms *(illustrative)* do not wake the network and increment `WakeReasonCounter`; a stable 80 ms transition with secondary agreement wakes the ECU once; contradiction produces no network wake and sets `LatchPlausFault` after debounce.
- **Fault Injection:** Randomised 1000-bounce sequence plus secondary-channel contradiction.
- **Recovery:** After repair and DTC clear, one accepted transition per real door opening.
- **Linked Requirements:** `REQ-LWD-LATCH-001`, `REQ-LWD-LATCH-002`, `REQ-LWD-LATCH-013`.

#### SCN-LWD-LATCH-003 - Latch plausibility fault and fail-safe ajar

- **Given:** Vehicle ON, latch previously `FULL_LATCH`.
- **When:** Primary indicates `FULL` while secondary and ajar indicate open for longer than 100 ms *(illustrative)*.
- **Then:** `LatchState = LATCH_FAULT`, `AjarState = true`, walk-away lock is vetoed and `LatchPlausFault` is reported.
- **Fault Injection:** Stuck secondary contact, inverted ajar switch.
- **Recovery:** After repair, power cycle and fault-free requalification, DTC heals.
- **Linked Requirements:** `REQ-LWD-LATCH-003`, `REQ-LWD-LATCH-010`, `REQ-LWD-LATCH-016`.

#### SCN-LWD-LATCH-004 - Walk-away lock veto with handle pulled

- **Given:** Vehicle parked, all key fobs outside, BCM issues `WalkAwayLockReq` (`SCN-BODY-DOOR-022`).
- **When:** Latch is `FULL_LATCH` but the interior handle is pulled during command execution.
- **Then:** SWC reports `VETO_HANDLE` in two consecutive E2E-protected status frames; BCM does not confirm walk-away lock; mechanical release remains available.
- **Fault Injection:** Handle bounce during cinch.
- **Recovery:** Once handle is released and a new valid command arrives, lock proceeds.
- **Linked Requirements:** `REQ-LWD-LATCH-004`, `REQ-LWD-LATCH-009`, `REQ-LWD-LATCH-011`.

#### SCN-LWD-LATCH-005 - Soft-close cinch normal and stall timeout

- **Given:** Door at half latch, supply 12.6 V *(illustrative)*, no handle pull or thermal inhibit.
- **When:** `CinchReq` is issued with valid E2E; separately the cinch motor is mechanically stalled.
- **Then:** Normal cinch reaches `FULL_LATCH` within 1.5 s *(illustrative)* and reports `LockResult = OK`; stalled cinch cuts the H-bridge at timeout and stores `LatchMotorStall`.
- **Fault Injection:** Blocked striker, supply drop to 8.5 V *(illustrative)*.
- **Recovery:** DTC clear after repair and successful cinch retry within calibrated retry cap.
- **Linked Requirements:** `REQ-LWD-LATCH-006`, `REQ-LWD-LATCH-007`, `REQ-LWD-LATCH-014`.

#### SCN-LWD-LATCH-006 - Walk-away lock normal confirmation and E2E corruption

- **Given:** Latch `FULL_LATCH`, handle released, BCM issues `WalkAwayLockReq` (`SCN-BODY-DOOR-021`).
- **When:** First run sends valid frames; second run injects CRC error and repeated alive counter.
- **Then:** Valid run confirms `LockResult = OK`; corrupted or repeated frames are ignored without drive and E2E fault evidence is logged.
- **Fault Injection:** CRC bit flip, frozen counter, stale frame age > 100 ms.
- **Recovery:** Next fresh valid command succeeds without residual drive.
- **Linked Requirements:** `REQ-LWD-LATCH-005`, `REQ-LWD-LATCH-011`, `REQ-LWD-LATCH-012`.

#### SCN-LWD-LATCH-007 - Cinch obstacle reversal and low-voltage inhibit

- **Given:** Door at half latch, obstacle at striker; separate run with supply 8.5 V *(illustrative)*.
- **When:** Cinch request is issued in each condition.
- **Then:** Obstacle run detects current rise with falling speed, reverses drive and reports `CinchObstacle`; low-voltage run inhibits cinch and stores a supply-related DTC.
- **Fault Injection:** Added striker resistance, programmable supply ramp.
- **Recovery:** Recovery only after obstacle removal / supply above 9 V *(illustrative)* and fresh request.
- **Linked Requirements:** `REQ-LWD-LATCH-008`, `REQ-LWD-LATCH-014`.

#### SCN-LWD-LATCH-008 - Commander loss during cinch

- **Given:** Active cinch drive with E2E-valid commands.
- **When:** LIN/CAN bus is opened so no valid frame arrives for > 100 ms *(illustrative)*.
- **Then:** Cinch drive stops, last confirmed latch state is held, no new drive is accepted and communication-loss evidence is sent to `SWC-LWD-DIAG`.
- **Fault Injection:** Bus open, bad checksum on all frames.
- **Recovery:** Three consecutive fresh valid frames restore command acceptance; DTC heals after fault-free cycles.
- **Linked Requirements:** `REQ-LWD-LATCH-012`, `REQ-LWD-LATCH-016`.

## 7. Internal Data and Error Handling

Static state record (no heap) holds `LatchState`, `AjarState`, `VetoReason`, `PrimaryStableCount`, `SecondaryAgreeFlag`, `ContradictionTimer`, `CinchTimer`, `LastConfirmedLockResult`, `WakeReason`, `WakeReasonCounter` and `NvmShadow`. Return codes are `LWD_LATCH_E_OK`, `LWD_LATCH_E_E2E`, `LWD_LATCH_E_TIMEOUT`, `LWD_LATCH_E_PLAUS`, `LWD_LATCH_E_STALL`, `LWD_LATCH_E_SUPPLY`. Any plausibility or supervision failure drives the safe-state output (H-bridge OFF, fail-safe ajar, veto) before reporting to `SWC-LWD-DIAG`.

## 8. Scheduling and Resource Notes

`Latch_Main10ms` performs sampling, qualification and state transitions with a 300 us WCET budget *(illustrative)*; `Latch_Ctrl1ms` supervises cinch current and bounded drive timer with a 150 us budget *(illustrative)*; `Com_Main20ms` handles E2E and status PDU. State RAM < 256 bytes *(illustrative)*. ASIL A latch data is partitioned from QM diagnostic work by MPU/timing protection (Ref 6).

## 9. Verification

Unit tests cover debounce boundaries, contradiction fail-safe, E2E rejection, timer bounds and NVM CRC fallback; HIL tests cover `SCN-LWD-LATCH-001`..`008` plus domain scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`; vehicle tests cover 500 open/close/slam cycles with zero unplanned network wakes and mechanical release verification.

## 10. Traceability

`REQ-LWD-LATCH-001`..`016` trace to `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-003`, `-004`, `-007`, `-010`, `-023`, `REQ-BODY-SYS-002`, `-003`, `-006`, `-013`, `-020`, `-021`, `-027`, `-029` and `PP-BODY-001`; the complete matrix is in [requirements-trace.md](../requirements-trace.md) and the vehicle-to-code chain in [level-chain.md](../level-chain.md).

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| `REQ-BODY-DOOR-014` walk-away locking is ASIL QM with 2 s budget and scenarios `SCN-BODY-DOOR-021`/`SCN-BODY-DOOR-022` | [requirements-catalogue.md](../../../book/02-domains/body/04-requirements/requirements-catalogue.md), Ref 1 | Canonical repository baseline; local ASIL A veto *(illustrative)* |
| Repeated latch bounce on a single wake input causes parked wake bursts; dual-channel stability qualification and EcuM wake validation prevent them | [PP-BODY-001](../../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), Ref 4 | Repository problem pattern plus AUTOSAR standard; 80 ms window *(illustrative)* |
| H-bridge stall and overcurrent diagnostics are standard in door modules | Ref 2 (ST AN2334), Ref 3 (ST AN4892) | Vendor application notes; 1.5 s cinch bound *(illustrative)* |
| AUTOSAR E2E CRC, counter and Data ID protect safety-related signals | Ref 5 (AUTOSAR E2E Protocol) | Standard; Profile 1 *(illustrative)* |

## References

1. [49 CFR 571.118 - FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25 (context: body window/door regulatory boundary; not a latch mandate)
2. [ST - Complete car door module application note AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) - accessed 2026-12-25
3. [ST - H-bridge hardware design guide AN4892](https://www.st.com/resource/en/application_note/an4892-vipower-m05-hbridges--hardware-design-guide-stmicroelectronics.pdf) - accessed 2026-12-25
4. [AUTOSAR SWS ECU State Manager (fixed state machine)](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - accessed 2026-12-25
5. [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25
6. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
