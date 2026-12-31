# SWC-SEAT-MEM: Seat Memory and Recall

**ECU:** ECU-BODY-SEAT  
**SWC ID:** SWC-SEAT-MEM  
**Folder:** `ecus/seat-module/swcs/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](../README.md), [Software Architecture](../architecture.md), [Working Concept](../working-concept.md), [Requirements Traceability](../requirements-trace.md), [SWC-SEAT-POS](SWC-SEAT-POS.md), [SWC-SEAT-HVAC](SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](SWC-SEAT-OCC.md), [Seat Position, Memory and Comfort Control](../../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 1. Purpose and Responsibilities

`SWC-SEAT-MEM` owns seat presets and all automatic seat-position orchestration on ECU-BODY-SEAT. It captures and stores current axis positions per memory slot in NVM with CRC and redundant copies, validates stored records, checks recall/easy-entry preconditions (Park, zero speed, valid gear/vehicle state, driver-door/ignition state), sequences recall moves through `SWC-SEAT-POS` (`IF-SEAT-MEM-005`), cancels on manual input or inhibit, performs the illustrative anti-clash/safe-position check, orchestrates easy entry/exit, and protects memory/configuration writes against unauthenticated diagnostic modification. It does not drive motors, read occupant sensors or control comfort loads itself. It implements `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-012` to `REQ-BODY-SEAT-014`, `REQ-BODY-SEAT-017`, `REQ-BODY-SEAT-023` and `REQ-BODY-SEAT-025`.

**In scope**

- Memory set handshake: `M`/set followed by slot 1-3 within a configurable 5 s window (illustrative); ignore slot without preceding set; reject store while moving or position untrusted.
- Record construction and validation: 3 slots x N axes 16-bit pulse counts (illustrative), current positions, learned limits, variant code, sequence number and CRC-32; range/plausibility checks.
- NVM persistence: A/B redundant copies; write inactive copy, verify read-back/CRC; interrupted-write safety; current position/limits persistence and wear-aware write timing; DTCs on NVM faults.
- Recall execution: precondition/inhibit checks, slot read/CRC validation, target vector handoff to `SWC-SEAT-POS`, sequencing/prioritisation, timeout monitoring, abort/cancellation on manual input/obstruction/state loss, completion result reporting.
- Easy entry/exit orchestration: record exit position, rearward move in Park on ignition OFF or driver-door opening, restore on ignition ON/ACC, cancel on manual/memory/mirror input; clamp within learned limits.
- Illustrative anti-clash/safe-position check: target vector in limits; optional rear-seat occupancy/child-seat signal use to limit/reject rearward easy-entry travel; conservative limit if signals unavailable.
- Diagnostic protection: reject 0x2E/0x31/0x2F writes/routines affecting memory/calibration/easy-entry config unless extended session + SecurityAccess 0x27/0x29, stationary interlock where applicable; log rejected attempts.

**Out of scope**

- Motor PWM/Hall counting/anti-pinch hardware reaction (`SWC-SEAT-POS`); comfort loads (`SWC-SEAT-HVAC`); occupant classification (`SWC-SEAT-OCC`); LIN master scheduling and body CAN FD routing (BCM).
- Reverse engineering of OEM key/personality linking beyond a BCM-forwarded recall request (`MemCmd`).
- Certified occupant restraint OCS decisions.

**Safety relevance (illustrative).** Recall/easy-entry can move the seat automatically and can displace or trap an occupant if executed while driving or through a corrupted profile. Preliminary ASIL targets: ASIL A for recall execution, inhibit, easy-entry, NVM persistence and recovery; QM for status reporting, diagnostic write protection and DTC logging, pending the seat HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25; aligned with the [deep dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md)). Safe state is no automatic motion, targets out of limits rejected, and valid NVM data retained.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-MEM-001` | `MemSw`: set/M and slot 1/2/3 momentary switch states | Local memory switch pack via DIO (resistor ladder optional) | 5 ms scan, 20-50 ms debounce (illustrative) | Accepted only while seat is stationary and no motion is active; switch inputs are optional when BCM sends `MemCmd` |
| `IF-SEAT-MEM-002` | `VehState`: LIN Rx frame with speed, gear/Park, IGN/ACC, driver-door open/ajar, easy-entry enable, optional rear-occupancy/child-seat flags, counter/checksum | BCM via LinIf/Com | 50-100 ms cyclic (illustrative) | 500 ms timeout; missing/invalid speed/gear treated as not stationary; optional rear-occupancy absent -> conservative limit |
| `IF-SEAT-MEM-003` | `MemCmd`: LIN Rx frame with recall slot, store slot, personality recall, abort, counter/checksum | BCM via LinIf/Com | Event or 100 ms cyclic (illustrative) | 500 ms timeout; stale/counter-mismatched/duplicate requests rejected |
| `IF-SEAT-POS-007` | `AxisStateFeedback`: per-axis signed counts, moving/idle/blocked, target-reached, limit-learned, fault flags | SWC-SEAT-POS over RTE | 10 ms/event | Stale if not refreshed for 100 ms (illustrative); used to capture store position and monitor recall |
| `IF-SEAT-MEM-006` | NVM read/verify result and job status | NvM/EEPROM driver over RTE | Boot/event | Boot read target <= 50 ms (illustrative); CRC/sequence/variant reported per copy |
| `IF-SEAT-MEM-007` | Diagnostic memory/configuration service request (0x22/0x2E/0x31, session, security, stationary flags) | Dcm over RTE | Event | Writes/routines rejected unless protected conditions are met; read allowed per DID access level |
| ECU power-mode service | Current mode (SLEEP/STANDBY/RUN/SAFE) and shutdown indication | EcuM/RTE | Event | Used to finalize or abort NVM jobs and inhibit recall in non-RUN modes |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-MEM-005` | `TargetMoveReq`: target position vector, move profile, request ID, abort/inhibit flag | SWC-SEAT-POS over RTE | Event; expected ack through `IF-SEAT-POS-007` within 50 ms (illustrative) | Safe default: no request / abort; target range and profile checked in both SWCs |
| `IF-SEAT-MEM-004` | `MemStatus`: LIN Tx frame with active/last slot, store/recall/easy-entry state, result/reason, NVM health, message counter | BCM via Com/LinIf | 100 ms or on change (illustrative) | First frame within 100 ms after wake; status stale-default reported before NVM validation completes |
| `IF-SEAT-MEM-006` | NVM read/write request (block ID, offset, data, CRC, verify read-back) | NvM/EEPROM driver over RTE | Event/background | Only writer of seat-memory, config and current-position records; never blocks motor control |
| `IF-SEAT-MEM-008` | Memory DTC events: `B1B10`-`B1B12` with NVM block, CRC, sequence, copy A/B, voltage snapshot | Dem over RTE | Event | DTC storage/healing per Dem configuration; snapshots stored separately from seat-memory records |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> Normal: NVM valid copy found
    Boot --> Recovery: both copies invalid or config missing
    Recovery --> Normal: secured restore and normalisation complete
    Normal --> AwaitSlot: set request accepted
    AwaitSlot --> Normal: slot stored or 5 s window elapsed
    Normal --> Reading: valid recall or easy-entry request
    Reading --> Inhibited: preconditions fail or record invalid
    Reading --> AutoMoving: target valid and TargetMoveReq accepted
    AutoMoving --> Normal: target reached
    AutoMoving --> Normal: manual input or inhibit cancels
    AutoMoving --> Fault: POS fault or recall timeout
    Normal --> EasyMoving: easy-entry trigger in Park
    EasyMoving --> Returning: entry trigger or restore requested
    Returning --> Normal: position restored or cancelled
    EasyMoving --> Normal: cancel or exit move complete
    EasyMoving --> Fault: POS fault or obstructed
    Inhibited --> Normal: request removed and state valid
    Fault --> Normal: fault healed and normalisation complete
```

**Behavioural rules**

1. **Boot and record selection:** read both `SeatMemRecord` copies and verify magic, version, variant, sequence, CRC and axis-range plausibility. Select the valid copy with the highest sequence number; if one copy is invalid, use the other and set `B1B11-49`; if both are invalid, enter `Recovery`, set the applicable DTC and disable automatic recall/easy entry until a secured restore/normalisation routine succeeds (`REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-013`).
2. **Set handshake and capture:** a valid set request enters `AwaitSlot`; a slot request (local switch or `MemCmd`) within 5 s (illustrative, configurable; OEM examples use 5 s or 7 s in the [deep dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md)) captures all tracked axis positions and limits, validates ranges, builds a record with CRC-32 and sequence number, writes the inactive copy, verifies read-back, and reports store result. A slot without a preceding set is ignored; set window expiry returns to `Normal`.
3. **Recall preconditions:** recall/easy-entry is permitted only when `VehState` is fresh and valid, speed is 0 km/h, gear is Park, and no manual adjustment is active. One-touch recall applies when the driver door is open or ignition is OFF; otherwise the recall button must be held continuously (illustrative, modelled on BMW E46 practice in the deep dive). Missing/invalid speed or gear is treated as not stationary (`REQ-SEAT-MEM-005`).
4. **Target validation and anti-clash/safe-position check:** the selected slot record is CRC-checked and every axis target must lie inside learned soft limits and plausible range. Before motion, MEM also runs an illustrative anti-clash check: if optional rear-seat occupancy or child-seat signals indicate a rear occupant/child seat, rearward easy-entry travel is limited or inhibited per calibration; if those signals are missing, a conservative configured limit applies (engineering assumption, to be calibrated with the OEM). A failed check rejects the request, leaves the seat unmoved, and may set `B1B11-49`/`B1B12-54` as applicable.
5. **Recall sequencing and cancel:** MEM sends `TargetMoveReq` with target vector/profile and moves recline/fore-aft first (driver-critical axes, illustrative) within the configured simultaneous-axis limit; it monitors `AxisStateFeedback`, timeout (15 s illustrative per move) and cancellation inputs. Any manual switch, recall-button release in press-and-hold mode, speed/gear invalid, LIN state loss, obstacle event or diagnostic abort causes MEM to send abort and `SWC-SEAT-POS` stops within 100 ms (illustrative); MEM reports cancelled/obstructed.
6. **Easy entry/exit:** when enabled and stationary in Park, exiting records the current driver position and requests rearward travel by the configured amount (OEM examples 50.8 mm, 55 mm, 40/80/150 mm in the deep dive; illustrative values) on ignition OFF or driver-door opening; entry requests restore the recorded position on ignition ON/ACC. Any manual seat/memory/mirror input cancels motion; restore also clamps to learned limits and uses the same anti-clash check.
7. **Position persistence and wear:** current positions and learned limits are saved at move end, after end-stop learning, and at shutdown if changed; usage counters are saved in coarse increments. Writes use the A/B inactive-copy protocol and are rejected below about 9 V (illustrative).
8. **Diagnostic write protection:** `IF-SEAT-MEM-007` writes/routines are rejected unless extended session + SecurityAccess 0x27 or 0x29 and stationary conditions hold; rejected attempts return a negative response, change no record, and record a security/diagnostic event (`REQ-SEAT-MEM-012`; `REQ-BODY-SEAT-025`).

## 4. Sequence Diagram

The memory-recall sequence below is the LIN-slave variant of the seat-memory sequence required by `Task.md`; the full body-level sequence is in the [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md).

```mermaid
sequenceDiagram
    actor DRV as Driver
    participant BCM as BCM LIN master
    participant MEM as SWC-SEAT-MEM
    participant NVM as EEPROM and NvM
    participant POS as SWC-SEAT-POS
    participant MOT as H-bridge motor and Hall

    DRV->>BCM: Press recall slot 1 on door or local memory switch
    BCM->>MEM: VehState and MemCmd recall slot 1 over LIN
    MEM->>MEM: Check Park speed zero gear valid and one-touch rule
    alt Not stationary in Park or state invalid
        MEM->>BCM: MemStatus inhibited and no motion
    else Recall permitted
        MEM->>NVM: Read slot 1 record and CRC
        NVM-->>MEM: Target counts validity and CRC result
        MEM->>MEM: Validate CRC range limits and anti-clash position
        alt Record invalid or target unsafe
            MEM->>BCM: MemStatus rejected and DTC B1B11
        else Target valid
            MEM->>POS: TargetMoveReq target vector and profile
            loop Until target reached or abort
                POS->>MOT: Enable H-bridge toward target
                MOT-->>POS: Hall pulses and motor current
                POS-->>MEM: AxisStateFeedback position and moving
                MEM->>MEM: Monitor timeout and cancel inputs
            end
            alt Manual switch or inhibit or obstacle
                MEM->>POS: Abort TargetMoveReq
                POS->>MOT: Stop or reverse per anti-pinch
                MEM->>BCM: MemStatus cancelled or obstructed
            else Target reached
                POS->>MOT: Disable H-bridge at target
                MEM->>BCM: MemStatus recall complete
            end
        end
    end
```

## 5. Use Cases

| Use Case | Name | Trigger | Postcondition |
|---|---|---|---|
| `UC-SEAT-MEM-001` | Store seat position to memory slot | Driver presses set/M then a slot button within 5 s (illustrative) or BCM sends store request | Current axis positions stored in A/B NVM record with CRC and result reported |
| `UC-SEAT-MEM-002` | Recall stored seat position | Driver presses recall slot or BCM sends recall request while stationary in Park | Seat moves to stored target or is safely inhibited/cancelled; result reported |
| `UC-SEAT-MEM-003` | Easy entry and exit | Vehicle stationary in Park, easy-entry enabled, ignition OFF/ON or driver door opens/closes | Seat moves rearward on exit and restores recorded position on entry; cancel/restore reported |
| `UC-SEAT-MEM-004` | NVM recovery and normalisation | Both NVM copies invalid/missing config or service technician runs restore routine | Valid record restored or recall disabled with DTC until secured routine completes |

### UC-SEAT-MEM-001: Store seat position to memory slot

- **Actor(s):** Driver (primary); local memory switches, BCM/LIN, NVM, SWC-SEAT-POS (supporting).
- **Goal:** Save the current seat position and limits into a selected slot without corrupting existing presets.
- **Preconditions:** ECU in RUN, seat stationary (no axis moving), positions valid/normalised, supply 9-16 V, no calibration write in progress.
- **Trigger:** Valid set/M press then slot 1/2/3 within 5 s (illustrative), or valid `MemCmd` store request from BCM.
- **Main Success Scenario:** 1. MEM accepts set request and starts slot window. 2. Driver selects slot. 3. MEM captures axis positions/limits from `IF-SEAT-POS-007`. 4. MEM validates ranges, builds record, increments sequence, writes inactive copy via NVM, verifies read-back/CRC. 5. MEM reports store success on `MemStatus`; no seat movement occurs.
- **Alternative Scenarios:** **A1 - Store from BCM request:** `MemCmd` supplies slot directly (no local set window) when the request is authentic/valid and vehicle stationary. **A2 - Slot without set:** ignored, no NVM write, existing slot untouched.
- **Fault Scenarios:** **F1 - 5 s window expires:** return to Normal, no write. **F2 - NVM write/verify fails:** keep previously valid copy active, set `B1B10-49`, report store failed. **F3 - Vehicle starts moving or axis is moving:** reject store, no write.
- **Postconditions:** Success - selected slot updated in inactive copy, active record verified, status success. Failure - previous valid slot unchanged, status/DTC as applicable.
- **Linked requirements and scenarios:** `REQ-SEAT-MEM-001`, `-002`, `-003`, `-009`, `-011`, `-014`; `SCN-SEAT-MEM-001`, `SCN-SEAT-MEM-006`; body `REQ-BODY-SEAT-012`, `-017`; `SCN-BODY-SEAT-012`.
- **Notes:** OEM set windows vary (5 s/7 s in deep-dive sources); make configurable. Memory positions are personal data - protect NVM reads/writes (privacy open question).

### UC-SEAT-MEM-002: Recall stored seat position

- **Actor(s):** Driver (primary); BCM LIN master, door memory switch pack, HMI/cluster (supporting), NVM, SWC-SEAT-POS.
- **Goal:** Move the seat to a stored slot position with correct one-touch/press-and-hold behaviour and interruption safety.
- **Preconditions:** ECU in RUN, valid Park/zero-speed/gear state from BCM, slot record valid or recoverable, target within learned limits, no manual switch active.
- **Trigger:** Local recall slot press or `MemCmd` recall request (door switch pack/personality) forwarded by BCM.
- **Main Success Scenario:** 1. MEM validates vehicle state and recall mode. 2. MEM reads/validates slot record and anti-clash check. 3. MEM sends `TargetMoveReq` to POS. 4. POS moves axes, feedback updates to MEM. 5. Target reached; MEM reports complete via `MemStatus`; HMI/chime may indicate completion.
- **Alternative Scenarios:** **A1 - Press-and-hold mode:** when one-touch conditions are not met, motion continues only while recall button/command is held; release stops within 100 ms (illustrative). **A2 - Personality recall:** BCM triggers stored slot via key/personality request in permitted state.
- **Fault Scenarios:** **F1 - Moving/not Park or invalid state:** request rejected, no movement, status inhibited. **F2 - CRC/range/anti-clash failure:** no movement, DTC as applicable, status rejected. **F3 - Manual switch/obstacle/inhibit during recall:** abort sent, POS stops/reverses within 100 ms, status cancelled/obstructed. **F4 - POS fault/timeout:** abort, fault reported, DTC via POS.
- **Postconditions:** Success - seat at stored target within tolerance; status complete. Failure/degraded - seat stopped safely, recall inhibited where required, reason reported.
- **Linked requirements and scenarios:** `REQ-SEAT-MEM-005`, `-006`, `-007`, `-008`, `-010`, `-011`, `-014`; `SCN-SEAT-MEM-002` to `-005`, `-008`, `-009`; body `REQ-BODY-SEAT-013`, `-014`, `-005`; `SCN-BODY-SEAT-011`, `-015`, `-016`.
- **Notes:** One-touch thresholds and driver-critical axis order are calibration/variant data; anti-pinch remains in POS.

### UC-SEAT-MEM-003: Easy entry and exit

- **Actor(s):** Driver (primary); BCM/LIN providing door/ignition/speed, SWC-SEAT-POS, optional rear-occupancy signal provider.
- **Goal:** Move the driver seat rearward when exiting and restore the recorded driving position on entry without trapping occupants or conflicting with manual control.
- **Preconditions:** Easy entry/exit enabled, vehicle stationary in Park, valid position/normalisation, configured travel amount available; no active recall.
- **Trigger:** Ignition OFF or driver door opening (exit); ignition ON/ACC (entry), per configured trigger.
- **Main Success Scenario:** 1. On exit trigger, MEM records current position and valid limits. 2. MEM checks anti-clash/rear-occupancy condition and sends rearward `TargetMoveReq` limited to configured travel within learned limits. 3. POS moves; MEM reports easy-entry state. 4. On entry trigger, MEM requests return to recorded position. 5. Position restored; MEM reports complete and retains record until next cycle.
- **Alternative Scenarios:** **A1 - Partial travel:** rear occupancy/child seat or configured amount limits rearward travel; restore still returns to recorded position. **A2 - Trigger ignored:** vehicle not in Park or speed/gear invalid -> no movement, status inhibited.
- **Fault Scenarios:** **F1 - Manual/memory/mirror input during motion:** cancel request, POS stops within 100 ms, status cancelled. **F2 - Obstacle:** POS anti-pinch stops/reverses, MEM cancels sequence, reports obstructed. **F3 - Restore target invalid/NVM fault:** motion rejected, DTC, occupant manually adjusts.
- **Postconditions:** Success - exit position saved, seat rearward/restored, status reported. Failure/degraded - motion stopped safely, recorded position retained for next valid attempt.
- **Linked requirements and scenarios:** `REQ-SEAT-MEM-001`, `-005`, `-006`, `-007`, `-008`, `-010`, `-011`, `-014`; `SCN-SEAT-MEM-007`, `SCN-SEAT-MEM-008`; body `REQ-BODY-SEAT-023`, `-005`, `-014`; `SCN-BODY-SEAT-015`, `-019`.
- **Notes:** OEM examples use 40/80/150 mm or 50.8/55 mm travel (deep dive); trigger conditions and rear-occupancy handling are open questions.

### UC-SEAT-MEM-004: NVM recovery and normalisation

- **Actor(s):** Service technician/driver (primary); tester via BCM, Dcm, NvM, SWC-SEAT-POS.
- **Goal:** Restore usable memory data or safely disable automatic motion when both NVM copies are invalid and re-normalise seat position.
- **Preconditions:** Both NVM copies invalid/CRC failed, configuration missing, or after service replacement; vehicle stationary in Park; tester has extended session and security access.
- **Trigger:** Boot integrity failure (`Recovery` state) or secured 0x31 restore/normalisation routine.
- **Main Success Scenario:** 1. Boot detects invalid copies, enters Recovery, disables recall/easy-entry, reports `MemStatus` fault and stores DTC. 2. Technician runs secured restore/defaults routine and normalisation via POS. 3. MEM writes valid default record/configuration to both copies and verifies CRC. 4. Recovery completes, DTC healing recorded after clean cycles; manual adjustment available throughout if positions/limits permit.
- **Alternative Scenarios:** **A1 - One copy valid:** use valid copy, repair invalid copy in background, set `B1B11-49`, automatic motion continues only if position trusted. **A2 - Routine rejected:** missing security/session or vehicle moving -> negative response, no write, attempt logged.
- **Fault Scenarios:** **F1 - NVM device failure:** read/write job fails repeatedly -> automatic motion stays disabled, `B1B10-49` active; manual adjustment with stall limits remains. **F2 - Power loss during restore:** A/B scheme keeps old valid copy or leaves both invalid; recovery restarts.
- **Postconditions:** Success - valid data restored, recall enabled after normalisation. Failure - degraded no-recall mode, DTC active, service required.
- **Linked requirements and scenarios:** `REQ-SEAT-MEM-002`, `-003`, `-004`, `-007`, `-012`, `-013`, `-014`; `SCN-SEAT-MEM-005`, `SCN-SEAT-MEM-006`, `SCN-SEAT-MEM-009`; body `REQ-BODY-SEAT-004`, `-017`, `-025`; `SCN-BODY-SEAT-002`, `-012`, `-020`.
- **Notes:** Module replacement may require programmable module installation (Lincoln example in deep dive).

### Scenarios

#### SCN-SEAT-MEM-001: Normal - memory store and read-back verification

- **Preconditions:** ECU in RUN, seat idle and normalised, NVM both copies valid, supply 9-16 V.
- **Trigger:** Driver presses and releases set/M then slot 1 within 5 s (illustrative); alternatively BCM sends valid store request.
- **Expected Behavior:** MEM captures current axis positions/limits, builds record with incrementing sequence and CRC-32, writes inactive copy, verifies read-back, reports store success on `MemStatus` within 200 ms (illustrative); no motor motion occurs; active record pointer updates only after verification.
- **Fault Injection:** None (normal flow).
- **Recovery:** N/A; if read-back mismatch, previous active copy stays valid, DTC `B1B10-49`.
- **Linked Requirements:** `REQ-SEAT-MEM-001`, `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-009`, `REQ-SEAT-MEM-011`.
- **Given/When/Then:** Given the seat is stationary at a known position, when the driver presses set and then slot 1 within 5 s, then the slot record is written and verified in NVM without moving the seat.

#### SCN-SEAT-MEM-002: Normal - one-touch recall in Park

- **Preconditions:** Vehicle stationary in Park with valid speed/gear, driver door open or ignition OFF (one-touch condition illustrative), slot 1 valid, no manual adjustment.
- **Trigger:** Driver presses recall slot 1 (local switch or door switch pack via BCM/LIN).
- **Expected Behavior:** MEM checks state, reads and validates slot 1, runs anti-clash check, sends `TargetMoveReq`; POS moves axes to target within tolerance; MEM reports recall state and completion via `MemStatus` within the sequence timing; no seat motion before validation completes.
- **Fault Injection:** None (normal flow).
- **Recovery:** N/A.
- **Linked Requirements:** `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-006`, `REQ-SEAT-MEM-010`, `REQ-SEAT-MEM-011`.
- **Given/When/Then:** Given the vehicle is stationary in Park and the one-touch condition is true, when the driver presses recall slot 1, then the seat moves to slot 1 target and status reports complete.

#### SCN-SEAT-MEM-003: Inhibit - moving, not Park or invalid vehicle state

- **Preconditions:** Slot 1 valid; one or more of: vehicle speed > 0 km/h, gear not Park, speed/gear signal missing, stale or invalid, or `VehState` timeout.
- **Trigger:** Driver or BCM sends recall slot 1 or easy-entry request.
- **Expected Behavior:** MEM rejects the request without sending `TargetMoveReq`; no motor moves; `MemStatus` reports inhibited/not stationary; if state data was invalid/missing, fault status is flagged and `VehState` timeout is handled; recall available again only after valid stationary state and a new request.
- **Fault Injection:** Speed/gear set invalid, gear in Drive, or LIN `VehState` frame stopped for > 500 ms (illustrative).
- **Recovery:** No motion; when valid Park/zero-speed resumes and a new request is received, normal recall works; `B1B04-87` corrected via POS/BSW if LIN was lost.
- **Linked Requirements:** `REQ-SEAT-MEM-005`, `REQ-SEAT-MEM-010`, `REQ-SEAT-MEM-011`.
- **Given/When/Then:** Given the vehicle is moving or gear state is invalid, when a recall request is received, then the request is rejected and the seat does not move.

#### SCN-SEAT-MEM-004: Press-and-hold recall and cancellation

- **Preconditions:** Vehicle stationary in Park, ignition ON and driver door closed (press-and-hold conditions illustrative), slot 2 valid.
- **Trigger:** Driver holds recall slot 2; during movement releases the button or operates a manual seat switch.
- **Expected Behavior:** Seat moves only while recall request remains continuously active; on release/manual switch/inhibit MEM sends abort, POS stops moving axes within 100 ms (illustrative), MEM reports cancelled; partial position retained and later position save updated.
- **Fault Injection:** LIN recall command stops mid-move or manual switch is pressed; optional Hall fault handled by POS.
- **Recovery:** Motion stops; a new continuous recall or manual request required; no automatic resume.
- **Linked Requirements:** `REQ-SEAT-MEM-006`, `REQ-SEAT-MEM-007`, `REQ-SEAT-MEM-010`, `REQ-SEAT-MEM-011`.
- **Given/When/Then:** Given a press-and-hold recall is moving the seat, when the recall input is released or a manual switch is operated, then the seat stops within 100 ms and the recall is reported cancelled.

#### SCN-SEAT-MEM-005: Fault - NVM CRC error and recovery

- **Preconditions:** Seat memory records exist in A/B copies; boot or recall reads records.
- **Trigger:** One copy CRC fails; later sub-case both copies CRC/sequence fail.
- **Expected Behavior:** One copy bad: MEM selects the valid copy, reports `B1B11-49`, repairs the invalid copy in the background, and recall proceeds only if target/limits valid. Both bad: MEM enters Recovery, disables recall/easy-entry, reports `MemStatus` fault and DTC `B1B11-49`/`B1B10-49`, manual adjustment remains available with stall protection if limits/position trustworthy; secured restore/normalisation restores Normal.
- **Fault Injection:** NVM bit-flip/CRC corruption in one copy, then both copies.
- **Recovery:** Use valid copy or remain in Recovery; after secured restore routine and normalisation, DTC heals after 3 good cycles.
- **Linked Requirements:** `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-013`, `REQ-SEAT-MEM-014`.
- **Given/When/Then:** Given both seat memory copies have invalid CRC, when the ECU boots, then automatic recall/easy-entry is disabled and a DTC is stored until service restores valid data.

#### SCN-SEAT-MEM-006: Boundary - NVM write interrupted by power loss

- **Preconditions:** Valid active memory record in one copy; store to a slot is in progress.
- **Trigger:** KL30 is removed or drops below operating threshold during erase/write or before sequence commit.
- **Expected Behavior:** On next power-up, the previously active valid copy is selected, the last committed slot data is retained, no false success is reported, and no memory record is corrupted. A write-failed status may be recorded; usage of the partially written inactive copy is rejected and it is repaired on a later write.
- **Fault Injection:** Power cut at multiple points (erase, program, verify, before/after commit).
- **Recovery:** Boot CRC/sequence selection restores previous valid record; DTC only if no valid copy or NVM device error (`B1B10-49`), not for expected interrupted write.
- **Linked Requirements:** `REQ-SEAT-MEM-003`, `REQ-SEAT-MEM-009`, `REQ-SEAT-MEM-014`.
- **Given/When/Then:** Given a memory store is interrupted by power loss before commit, when the ECU powers up, then the previous valid slot and position are still available.

#### SCN-SEAT-MEM-007: Normal and boundary - easy entry/exit with cancel and restore

- **Preconditions:** Easy entry/exit enabled and configured, vehicle stationary in Park, driver position normalised, supply valid; optional rear-occupancy signal status known or absent.
- **Trigger:** Ignition OFF or driver door opens (exit); later ignition ON/ACC (entry); a manual/memory/mirror input may occur during motion.
- **Expected Behavior:** On exit, MEM records current position and moves seat rearward by configured travel clamped to limits and anti-clash restriction; on entry, seat restores the recorded position. Any manual seat/memory/mirror input cancels movement within 100 ms and reports cancelled; if not Park or state invalid, no movement.
- **Fault Injection:** Rear-occupancy/child-seat flag asserted -> travel limited/inhibited; vehicle state invalid or recall/mirror input during move -> cancel.
- **Recovery:** On cancel, current position retained and updated; recorded exit position remains available for restore until overwritten; no auto retry.
- **Linked Requirements:** `REQ-SEAT-MEM-007`, `REQ-SEAT-MEM-008`, `REQ-SEAT-MEM-010`, `REQ-SEAT-MEM-011`.
- **Given/When/Then:** Given easy entry is enabled and the vehicle is in Park, when the driver opens the door to exit, then the seat moves rearward within the configured limit, and when ignition is switched ON, the seat returns to the recorded position.

#### SCN-SEAT-MEM-008: Boundary - corrupted or out-of-range target and anti-clash check

- **Preconditions:** Slot record CRC valid but an axis target is outside learned limits/plausible range, or anti-clash condition prevents rearward easy-entry travel; vehicle stationary in Park.
- **Trigger:** Recall slot or easy-entry/restore request is issued.
- **Expected Behavior:** MEM rejects the unsafe target before sending `TargetMoveReq` (or clamps easy-entry travel to the permitted limit), no unsafe axis motion occurs, `MemStatus` reports rejected/limited; out-of-range record sets DTC `B1B11-49` or `B1B12-54` and requires recreation/normalisation; optional missing rear-occupancy signals apply conservative configured travel limit.
- **Fault Injection:** Out-of-range target counts injected in record; rear-occupancy/child-seat flag asserted or signal absent.
- **Recovery:** No motion for rejected target; safe clamping/restore possible after re-learn/re-store; DTC heals after valid record/3 cycles.
- **Linked Requirements:** `REQ-SEAT-MEM-002`, `REQ-SEAT-MEM-004`, `REQ-SEAT-MEM-007`, `REQ-SEAT-MEM-010`.
- **Given/When/Then:** Given a stored slot contains a target beyond the learned seat limits, when recall is requested, then the request is rejected without motion and a memory integrity DTC is stored.

#### SCN-SEAT-MEM-009: Diagnostics - protected memory/configuration write

- **Preconditions:** Tester connected via BCM/gateway; default session or extended session with/without SecurityAccess; vehicle stationary or moving sub-case.
- **Trigger:** UDS 0x2E WriteDataByIdentifier or 0x31 RoutineControl request to modify seat memory, variant coding, calibration or restore defaults (`IF-SEAT-MEM-007`).
- **Expected Behavior:** Without extended session + valid SecurityAccess 0x27/0x29, or with vehicle moving where stationary is required, the write/routine is rejected with negative response, no memory/NVM change occurs, and the rejected attempt is logged; with proper session, security and stationary interlock, the write/routine is accepted, record is CRC-protected and verified, and result returned.
- **Fault Injection:** Wrong security key, default session, moving vehicle, replayed/stale diagnostic request, security timeout.
- **Recovery:** No state change on rejection; session timeout returns to default and releases protection; accepted write verified; failed verify keeps previous record and sets DTC.
- **Linked Requirements:** `REQ-SEAT-MEM-012`, `REQ-SEAT-MEM-013`, `REQ-SEAT-MEM-014`.
- **Given/When/Then:** Given the tester is in the default session, when it attempts a 0x2E write to the seat-memory block, then the request is rejected, no data changes and the rejected attempt is recorded.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-SEAT-MEM-001 | Memory set handshake and slot window | The SWC shall accept a store only when a valid set request is followed by a slot request within a configurable window (5 s illustrative) or a valid BCM store request is received while the seat is stationary and positions/normalisation are valid; it shall ignore slot requests without a preceding set request and reject store while any axis is moving. | Prevents accidental overwrite of stored driver profiles and captures only trustworthy positions. | A | REQ-BODY-SEAT-012; REQ-BODY-SEAT-004; StR-BODY-SEAT-002 | Test - SIL handshake/timer tests, HIL set+slot timing test, bench test | SCN-SEAT-MEM-001 | Draft |
| REQ-SEAT-MEM-002 | Memory profile record with CRC and range checks | The SWC shall build each slot record from all tracked axis pulse counts, validity and learned limits, with magic/version, variant code, sequence number and CRC-32, and shall reject any record or target with bad CRC, wrong variant, or axis value outside learned/plausible range on write or read. | Guards against corruption, wrong-seat data and unsafe recall targets; supports integrity of memory presets. | A | REQ-BODY-SEAT-004; REQ-BODY-SEAT-017; StR-BODY-SEAT-002; Assumption (CRC-32 + sequence) | Test - SIL record encode/decode, bit-flip and out-of-range injection tests | SCN-SEAT-MEM-005, SCN-SEAT-MEM-008 | Draft |
| REQ-SEAT-MEM-003 | NVM A/B redundancy and interrupted-write safety | The SWC shall keep two redundant copies (A/B) of seat memory/position records with sequence numbers, write only the inactive copy, verify read-back and CRC before switching the active pointer, and ensure a power loss during write leaves the previously valid copy usable. | Retains valid seat data across KL30 loss and interrupted writes, as required by `REQ-BODY-SEAT-017`. | A | REQ-BODY-SEAT-017; StR-BODY-SEAT-002; deep dive NVM persistence ([seat-and-comfort.md](../../../book/02-domains/body/deep-dives/seat-and-comfort.md)); Assumption (A/B update scheme) | Test - bench power-cut at multiple write phases, NVM fault injection, SIL sequence tests | SCN-SEAT-MEM-005, SCN-SEAT-MEM-006 | Draft |
| REQ-SEAT-MEM-004 | Boot/read NVM integrity validation and fallback | At boot and before each recall, the SWC shall validate both seat-memory copies (magic, version, variant, sequence, CRC, axis range), select the valid copy with the highest sequence number, use a single valid copy with DTC `B1B11-49` and background repair, and if neither copy is valid disable recall/easy-entry and set applicable DTCs until restoration/normalisation. | Prevents untrusted or corrupted memory data from causing wrong or unexpected seat motion. | A | REQ-BODY-SEAT-004; REQ-BODY-SEAT-017; ISO 26262-3:2018 HARA assumption | Test - HIL/bench boot with corrupted A/B/both copies; UDS 0x19 DTC verification | SCN-SEAT-MEM-005 | Draft |
| REQ-SEAT-MEM-005 | Recall and easy-entry precondition inhibit | The SWC shall reject memory recall and easy-entry/restore requests without sending motion when vehicle speed is greater than 0 km/h, gear is not Park, speed/gear data is missing/stale/invalid, `VehState` timeout exceeds 500 ms (illustrative), or any manual seat switch is active; one-touch recall is allowed only when driver door is open or ignition is OFF (illustrative), otherwise continuous button press is required. | Prevents automatic seat motion while driving, without valid stationary state, or unintended one-touch motion; implements `REQ-BODY-SEAT-014`. | A | REQ-BODY-SEAT-013; REQ-BODY-SEAT-014; StR-BODY-SEAT-003; ISO 26262-3:2018 | Test - HIL state-injection matrix, SIL inhibit tests, vehicle test | SCN-SEAT-MEM-003, SCN-SEAT-MEM-008 | Draft |
| REQ-SEAT-MEM-006 | Recall sequencing and target handoff | When preconditions pass, the SWC shall validate the target vector, send `TargetMoveReq` with target counts/profile/ID to SWC-SEAT-POS, sequence axes with driver-critical axes (recline/fore-aft) prioritised (illustrative), respect the simultaneous-axis limit, monitor feedback and timeout (15 s illustrative per move), and report completion only when POS reports target reached. | Ensures repeatable recall execution and bounded motion through the single motion authority. | A | REQ-BODY-SEAT-013; REQ-BODY-SEAT-005; Assumption (driver-critical axis ordering) | Test - HIL recall sequence test, SIL sequencing/timeout tests, bench repeatability test | SCN-SEAT-MEM-002, SCN-SEAT-MEM-004 | Draft |
| REQ-SEAT-MEM-007 | Recall cancellation and anti-clash/safe-position check | Before automatic motion the SWC shall verify the target lies within learned limits and shall apply the configured anti-clash rule using available rear-occupancy/child-seat signals (limit or reject rearward travel; conservative limit if signals absent, illustrative); during motion it shall abort within 100 ms (illustrative) on any manual switch, recall release in press-and-hold mode, invalid speed/gear, obstacle/POS fault or diagnostic abort, and report cancelled/rejected/obstructed. | Prevents entrapment/clash and gives the occupant immediate override, supporting `REQ-BODY-SEAT-003`, `-014`, `-016`, `-023`. | A | REQ-BODY-SEAT-013; REQ-BODY-SEAT-014; REQ-BODY-SEAT-023; Assumption (anti-clash uses optional rear-occupancy signals); StR-BODY-SEAT-003 | Test - HIL cancel-injection tests, SIL anti-clash matrix, bench/vehicle test | SCN-SEAT-MEM-004, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | Draft |
| REQ-SEAT-MEM-008 | Easy entry/exit orchestration | When easy entry/exit is enabled and the vehicle is stationary in Park, the SWC shall record the driver position and request rearward travel by the configured amount (OEM examples 50.8 mm, 55 mm, 40/80/150 mm; calibratable) on ignition OFF or driver-door opening, restore the recorded position on ignition ON/ACC (clamped to learned limits), and cancel on any manual seat, memory or mirror input. | Implements convenient entry/exit while preserving the driver's preferred position and allowing override. | A | REQ-BODY-SEAT-023; REQ-BODY-SEAT-005; StR-BODY-SEAT-002; deep dive examples | Test - HIL easy-entry sequence test, vehicle/bench test, cancel and Park-inhibit tests | SCN-SEAT-MEM-007 | Draft |
| REQ-SEAT-MEM-009 | Position, limit and counter persistence with wear control | The SWC shall persist current axis positions, learned limits and usage counters to NVM using the A/B protocol at move end, end-stop learning, and shutdown when changed; it shall update counters in coarse increments to limit EEPROM wear and reject NVM writes below about 9 V (illustrative); pending jobs shall finish or abort safely at sleep. | Restores positions after power loss without excessive EEPROM wear or corrupted records. | A | REQ-BODY-SEAT-017; REQ-BODY-SEAT-004; deep dive NVM persistence; Assumption (write timing/wear policy) | Test - bench power-cycle position retention, EEPROM write-count/wear analysis, HIL sleep test | SCN-SEAT-MEM-001, SCN-SEAT-MEM-006 | Draft |
| REQ-SEAT-MEM-010 | Vehicle-state and LIN supervision for automatic motion | The SWC shall supervise `VehState`, `MemCmd` and POS feedback/acknowledgement, treat missing, stale, invalid or counter-mismatched data as not permitted, send abort for any active automatic motion within one task cycle and verify POS stops within 100 ms (illustrative); automatic motion shall not resume automatically after timeout recovery. | Prevents loss of vehicle-state integrity or communication from allowing unsafe automatic motion. | A | REQ-BODY-SEAT-010; REQ-BODY-SEAT-014; REQ-BODY-SYS-020 | Test - HIL LIN timeout/checksum/counter fault injection, SIL supervision tests | SCN-SEAT-MEM-003, SCN-SEAT-MEM-004, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | Draft |
| REQ-SEAT-MEM-011 | Memory recall and easy-entry status reporting | The SWC shall publish `MemStatus` with active/last slot, store/recall/easy-entry state, result/reason, NVM health and message counter every 100 ms or on change (illustrative), and before NVM validation completes shall report an indeterminate/not-ready state rather than success. | Gives HMI/BCM accurate feedback and avoids falsely reporting successful recall/store. | QM | REQ-BODY-SEAT-013; REQ-BODY-SEAT-012; REQ-BODY-SEAT-023; Req 012/QM classification per deep dive | Test - SIL status encoding, HIL status timing and stale/error reporting tests | SCN-SEAT-MEM-001, SCN-SEAT-MEM-002, SCN-SEAT-MEM-007 | Draft |
| REQ-SEAT-MEM-012 | Diagnostic memory/configuration write protection | The SWC shall reject UDS 0x2E writes, 0x31 routines and 0x2F/override requests affecting seat memory, variant coding, position calibration or easy-entry configuration unless an extended diagnostic session with valid SecurityAccess 0x27 or Authentication 0x29 is active, shall require vehicle-stationary conditions where motion could result, shall leave data unchanged on rejection, and shall record rejected attempts. | Memory presets and calibration are safety/security-relevant assets reachable through diagnostics; implements `REQ-BODY-SEAT-025` and ISO/SAE 21434 controls. | QM | REQ-BODY-SEAT-025; REQ-BODY-SYS-014; ISO/SAE 21434 TARA (Assumption) | Test - HIL security/session/stationary matrix, penetration test; Inspection - access-control design | SCN-SEAT-MEM-009 | Draft |
| REQ-SEAT-MEM-013 | NVM recovery and re-initialisation service | In Recovery (both copies invalid, configuration missing or NVM device fault), the SWC shall disable memory recall and easy entry, report fault status, retain manual seat adjustment with stall protection where safe, and provide a secured 0x31 routine to restore defaults/re-initialise and then require end-stop normalisation before recall is re-enabled. | Enables right-first-time service and safe degraded operation without corrupting data or allowing untrusted recall. | A | REQ-BODY-SEAT-017; REQ-BODY-SEAT-004; REQ-BODY-SEAT-025; deep dive recovery practice | Test - HIL recovery routine test, bench service scenario, UDS 0x31 conformance | SCN-SEAT-MEM-005, SCN-SEAT-MEM-009 | Draft |
| REQ-SEAT-MEM-014 | Memory DTC storage, snapshot and healing | The SWC shall report `B1B10-49`, `B1B11-49` and `B1B12-54` faults to Dem with enable conditions, debounce and snapshot/extended data (NVM block, A/B copy, sequence, CRC result, supply voltage, board temperature, position summary) and shall heal only after configured fault-free cycles and verified valid record/restoration. | Enables diagnosis of NVM/configuration faults and prevents premature clearing of memory-integrity faults. | QM | REQ-BODY-SEAT-010; REQ-BODY-SYS-012; REQ-BODY-SYS-013; deep dive diagnostics | Test - HIL/bench fault injection with UDS 0x19/0x14 read/clear and healing test | SCN-SEAT-MEM-005, SCN-SEAT-MEM-006, SCN-SEAT-MEM-009 | Draft |

## 7. Internal Data and Error Handling

**Key state variables (illustrative):**

- Active NVM copy pointer, sequence counter, record CRC, configuration validity, calibration-valid flag, NVM job state/busy/timeout, pending repair flag.
- Recall state (`Normal`, `AwaitSlot`, `Reading`, `Inhibited`, `AutoMoving`, `EasyMoving`, `Returning`, `Fault`, `Recovery`), active slot, active target vector, request source, recall timeout timer, cancel/inhibit flags, button state for press-and-hold, one-touch permission.
- Last good `VehState` snapshot with age counter, LIN message counter/checksum error counters, easy-entry enable/travel config, recorded exit position and restore-pending flag, optional rear-occupancy/child-seat flags.
- Set-window timer and captured-position snapshot, store/restore result and reason code; DTC snapshot buffers.

**Error detection and reaction:**

| Error / condition | Detection | Reaction | DTC / recovery |
|---|---|---|---|
| Slot request without set or set window expired | Handshake timer/state | Ignore slot, no NVM write, report normal | None |
| Recall while moving / not Park / state invalid | `VehState` validation | Reject request, no `TargetMoveReq`, report inhibited | None unless state message fault |
| `VehState`/`MemCmd` timeout, counter or checksum error | LIN supervision | Treat not stationary, abort active automatic motion, inhibit recall | Via POS/LIN `B1B04-87` if bus loss; valid frames 500 ms + new request |
| Slot record CRC/sequence/variant/range invalid | Record validation | Use other valid copy; if none valid -> Recovery, disable recall/easy-entry | `B1B11-49`/`B1B12-54`; secured restore + normalisation |
| NVM device read/write/verify failure | NvM job status/read-back | Keep previous active copy; abort switch; report store failed | `B1B10-49`; verified write success + ignition cycle |
| Power loss during NVM write | Boot sequence/CRC | Select previous valid copy; repair inactive copy | No DTC for expected interruption; `B1B11-49` only if corrupt both |
| Target outside learned limits / anti-clash violation | Target check | Reject request before motion; report rejected/limited | `B1B11-49`/`B1B12-54` if record bad; heal after valid re-store |
| Manual switch, recall release, obstacle, POS fault during recall | Cancel inputs/feedback/timeout | Send abort; POS stops within 100 ms; report cancelled/obstructed | POS motion DTC as applicable (`B1B02`, `B1B01`, `B1B03`) |
| Low supply voltage (< about 9 V illustrative) | Supply/MM/PM service | Reject NVM writes, abort automatic motion, inhibit recall | `B1B41-16` from platform; recover after hysteresis + new request |
| Unauthorized diagnostic write/routine | Dcm session/security/flags | Reject with negative response, no change, log attempt | Security event count; optional DTC per OEM |
| Both copies invalid / config missing at boot | Boot validation | Enter Recovery, disable recall/easy-entry, report fault, allow manual adjustment where safe | `B1B10-49`, `B1B11-49`, `B1B12-54`; secured restore routine |

## 8. Scheduling and Resource Notes

- **Task periods:** memory/vehicle-state supervision 10 ms (high priority with motion feedback), status/reporting 100 ms or on change, NVM background job processing 100 ms slices or event-driven, diagnostic response event-driven (illustrative).
- **WCET budgets (illustrative):** recall supervision <= 0.5 ms per 10 ms cycle; NVM record encode/CRC <= 2 ms per slice; status encoding <= 0.5 ms. NVM erase/write is asynchronous at driver level and must never block the 10 ms motion-control task.
- **Memory:** A/B record buffers (~2 x 600 B), target vector, snapshot buffers and status data in static RAM; no dynamic allocation; reentrancy guards on NVM job and slot record access.
- **Timing:** boot NVM CRC pass <= 50 ms before motion is permitted (illustrative); store write + verify target <= 200 ms (device dependent); cancellation/abort request within one 10 ms task; recall completion depends on POS motion time (15 s illustrative timeout per move).
- **Watchdog:** MEM supervision checkpoints in `WdgM` for active recall/easy-entry; missed checkpoint triggers safe stop/reset via POS/platform.

## 9. Verification

- **Unit/SIL tests:** record encode/decode/CRC/range, A/B sequence selection, set-slot timer, precondition matrix, target/anti-clash validation, recall sequencing/abort, easy-entry state machine, status encoding.
- **Fault-injection/bench tests:** NVM bit-flips in one/both copies, power cut at erase/write/verify/commit phases, EEPROM interface failure/timeouts, low-voltage write rejection, LIN counter/checksum/timeout, security/session/stationary reject matrix.
- **HIL/vehicle tests:** full memory store/recall with BCM LIN master, `SCN-SEAT-MEM-001` to `SCN-SEAT-MEM-009`; moving/not-Park inhibit; obstacle cancellation via POS; easy-entry cancel/restore; UDS 0x19/0x14 snapshot/healing and 0x2E/0x31 protection.
- **Coverage:** structural coverage targets per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) to be agreed in the safety plan; ASIL A safety-relevant decisions target branch/decision coverage, with MC/DC where required by the safety plan (illustrative). All requirements and scenarios traced in Section 10 and [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream body requirement | This SWC requirement | SWC scenario | Body scenario | Test / verification |
|---|---|---|---|---|
| REQ-BODY-SEAT-004 | REQ-SEAT-MEM-002, -004, -013 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-002, -005 | SIL record/CRC test; HIL NVM corruption test |
| REQ-BODY-SEAT-005 | REQ-SEAT-MEM-006, -008 | SCN-SEAT-MEM-002, SCN-SEAT-MEM-007 | SCN-BODY-SEAT-002, -003 | HIL recall/easy-entry sequence tests |
| REQ-BODY-SEAT-010 | REQ-SEAT-MEM-010, -014 | SCN-SEAT-MEM-003, SCN-SEAT-MEM-004, SCN-SEAT-MEM-009 | SCN-BODY-SEAT-005 | HIL LIN/timeout fault injection; UDS DTC test |
| REQ-BODY-SEAT-012 | REQ-SEAT-MEM-001, -002, -011 | SCN-SEAT-MEM-001 | SCN-BODY-SEAT-002, -012 | SIL handshake test; HIL store test |
| REQ-BODY-SEAT-013 | REQ-SEAT-MEM-005, -006, -007, -011 | SCN-SEAT-MEM-002, SCN-SEAT-MEM-004 | SCN-BODY-SEAT-011, -015 | HIL recall/press-hold/cancel tests |
| REQ-BODY-SEAT-014 | REQ-SEAT-MEM-005, -007, -010 | SCN-SEAT-MEM-003, SCN-SEAT-MEM-007, SCN-SEAT-MEM-008 | SCN-BODY-SEAT-015 | HIL moving/not-Park/state-invalid matrix |
| REQ-BODY-SEAT-017 | REQ-SEAT-MEM-002, -003, -004, -009, -013 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-006, SCN-SEAT-MEM-007 | SCN-BODY-SEAT-012, -018 | Bench power-cut/NVM fault injection; SIL A/B tests |
| REQ-BODY-SEAT-023 | REQ-SEAT-MEM-008, -007 | SCN-SEAT-MEM-007 | SCN-BODY-SEAT-015, -019 | HIL/vehicle easy-entry and cancel tests |
| REQ-BODY-SEAT-025 | REQ-SEAT-MEM-012, -013 | SCN-SEAT-MEM-009 | SCN-BODY-SEAT-020 | HIL security/session/stationary test; penetration test |
| REQ-BODY-SYS-002, -003, -006, -007, -020 | REQ-SEAT-MEM-003, -009, -010, -013 | SCN-SEAT-MEM-006, SCN-SEAT-MEM-009 | SCN-BODY-SYS-002, -003, -006, -007, -020 | HIL sleep/wake/supply/LIN tests; bench NVM power cut |
| REQ-BODY-SYS-012, -013, -014 | REQ-SEAT-MEM-012, -014 | SCN-SEAT-MEM-005, SCN-SEAT-MEM-009 | SCN-BODY-SYS-012, -013, -014 | UDS conformance; security/access test; DTC read/clear test |

## 11. References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
4. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
5. [ISO 14229-7, UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
6. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
8. [LIN-CIA specifications](https://www.lin-cia.org/specifications/) - accessed 2026-12-25.
9. [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25; includes memory recall sequence, NVM practice and OEM examples.
10. [Seat Position, Memory and Comfort Control function page](../../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
11. [Body Requirements Catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
12. [BMW E46 Central Body Electronics (ST034) training material](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) - accessed 2026-12-25.
13. [Jaguar XF seat modules description and operation](https://lemon-manuals.org.ua/Land%20Rover/2012/LR2%20Base/Repair%20and%20Diagnosis/External%20Pages/Different%20car/Section%20208%20%28Seating%20--%20XF%2FX260%29/Seating/Description%20And%20Operation%20%28Seats%20-%20Long%20Wheel%20Base%29/Description/Seat%20Modules/) - accessed 2026-12-25.
14. [Land Rover Discovery seating operation](https://www.lrdisc.com/seating_operation-572.html) - accessed 2026-12-25.
15. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
16. [Murvay et al., Designing security for in-vehicle networks: a Body Control Module centered viewpoint](https://www.aut.upt.ro/~pal-stefan.murvay/papers/designing-security-in-vehicle-networks-body-control-module-BCM-viewpoint.pdf) - accessed 2026-12-25.
