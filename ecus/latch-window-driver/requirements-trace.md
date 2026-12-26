# ECU-BODY-LWD: Requirements Traceability

**ECU:** [ECU-BODY-LWD](README.md) | **Status:** Draft (2026-12-26) | **Suffix convention:** `REQ-LWD-<SWC>-NNN`, `SCN-LWD-<SWC>-NNN`, `UC-LWD-<SWC>-NNN`
**Canonical sources:** `REQ-BODY-DOOR-014`, `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010`, `REQ-BODY-SYS-*`, `PP-BODY-001`, `PP-BODY-003`, [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md), [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md)

## 1. Traceability Model

The body domain ([door-control.md](../../book/02-domains/body/03-functions/door-control.md), [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md)) owns canonical `REQ-BODY-*` and `SCN-BODY-*` records; problem patterns [`PP-BODY-001`](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) and [`PP-BODY-003`](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) own field-degradation evidence. `ECU-BODY-LWD` adds **local actuator requirements** `REQ-LWD-LATCH-*`, `REQ-LWD-WIN-*` and `REQ-LWD-DIAG-*` without renumbering domain IDs. Every `REQ-LWD-*` record traces to at least one canonical body requirement, problem pattern or feature-spec requirement, and to a verification method. The vehicle-to-code chain is in [level-chain.md](level-chain.md).

| Domain owner | ECU allocator | SWC design page |
|---|---|---|
| BCM: key-fob authentication, walk-away policy, global-close arbitration | `REQ-LWD-LATCH-004`, `-005`, `-011`, `-013` | [SWC-LWD-LATCH](swcs/SWC-LWD-LATCH.md) |
| Body window-control function | `REQ-LWD-WIN-001`..`020` | [SWC-LWD-WIN](swcs/SWC-LWD-WIN.md) |
| Body diagnostics and power modes | `REQ-LWD-DIAG-001`..`016` | [SWC-LWD-DIAG](swcs/SWC-LWD-DIAG.md) |

## 2. Canonical Anchor: `REQ-BODY-DOOR-014` (Walk-Away Locking)

`REQ-BODY-DOOR-014` (ASIL QM, source `StR-BODY-ACCESS-003`, scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`) states that the BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed. `ECU-BODY-LWD` executes the local latch confirmation and anti-lock-in veto; it does not authenticate fobs or decide walk-away locking.

| Canonical ID | Local allocation | Role of `ECU-BODY-LWD` | Verification | Scenarios |
|---|---|---|---|---|
| `REQ-BODY-DOOR-014` (with `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`; [specs/001-walk-away-locking](../../specs/001-walk-away-locking/v-model/requirements.md) `REQ-001`..`REQ-015`, `REQ-IF-001`..`005`) | `REQ-LWD-LATCH-001`, `-002`, `-003`, `-004`, `-005`, `-011`, `-012`, `-013`, `-015`, `-016` | Qualify primary/secondary/ajar latch; veto `VETO_AJAR` or `VETO_HANDLE`; execute bounded cinch on valid command; report E2E-protected `LockResult` confirmation inside the 2 s *(illustrative)* vehicle budget | HIL walk-away sequence, latch bounce/veto injection, E2E corruption test, vehicle test | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`; `SCN-LWD-LATCH-001`, `-003`, `-004`, `-006`, `-007` |

## 3. Canonical Allocation: `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`

| Canonical body requirement | Title (abridged) | `REQ-LWD-*` allocation | Verification | Scenarios |
|---|---|---|---|---|
| `REQ-BODY-WIN-001` | One-touch up and down | `REQ-LWD-WIN-001`, `-002`, `-003`, `-005`, `-006` | HIL and vehicle one-touch timing, stop and position tests | `SCN-BODY-WIN-001`; `SCN-LWD-WIN-001`, `-002`, `-004` |
| `REQ-BODY-WIN-002` | Anti-pinch force limit and reversal (100 N, 4-200 mm, 125 mm / 50 mm) | `REQ-LWD-WIN-007`, `-008`, `-009`, `-010`, `-019`, `-020` | Bench pinch-force rod test warm and cold, HIL obstacle injection, compliance test | `SCN-BODY-WIN-002`; `SCN-LWD-WIN-005`, `-006`, `-007` |
| `REQ-BODY-WIN-003` | Global close with anti-pinch and authenticated request | `REQ-LWD-WIN-011`, `-017`, `-019`, `-020` (BCM retains authentication and remote range) | HIL global-close injection, door-open abort, security negative test | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003`; `SCN-LWD-WIN-008` |
| `REQ-BODY-WIN-004` | Ventilation and partial-open position | `REQ-LWD-WIN-012`, `-003`, `-005` | HIL position accuracy and closing-from-vent test | `SCN-BODY-WIN-001`; `SCN-LWD-WIN-003` |
| `REQ-BODY-WIN-005` | Child lock (window lockout) | `REQ-LWD-WIN-013`, `-003` | HIL child-lock inhibit and anti-pinch override test | `SCN-BODY-WIN-003`; `SCN-LWD-WIN-009` |
| `REQ-BODY-WIN-006` | Thermal protection | `REQ-LWD-WIN-014`, `REQ-LWD-DIAG-001`, `-002` | Stall and repeated-reversal heating test, thermal chamber | `SCN-BODY-WIN-005`; `SCN-LWD-WIN-010`, `SCN-LWD-DIAG-002` |
| `REQ-BODY-WIN-007` | Hall and motor circuit fault reaction | `REQ-LWD-WIN-015`, `-016`, `-018`, `REQ-LWD-DIAG-002`, `-003`, `-004` | HIL Hall stuck, open load, short to ground, LIN cut fault injection | `SCN-BODY-WIN-004`; `SCN-LWD-WIN-009`, `SCN-LWD-DIAG-001`, `-003` |
| `REQ-BODY-WIN-008` | Diagnostics via UDS and DTC storage | `REQ-LWD-DIAG-003`, `-004`, `-005`, `-006`, `-007`, `-008`, `-009`, `-010`, `-014`, `-015` | UDS conformance test, DTC read/clear, power-loss NVM test | `SCN-BODY-WIN-004`, `SCN-BODY-WIN-005`; `SCN-LWD-DIAG-004`, `-005`, `-006` |
| `REQ-BODY-WIN-009` | LIN switch and CAN coordination | `REQ-LWD-WIN-017`, `-018`, `-020`, `REQ-LWD-DIAG-010` | LIN schedule/timeout injection, CAN FD gateway test | `SCN-BODY-WIN-004`; `SCN-LWD-WIN-008`, `SCN-LWD-DIAG-003` |
| `REQ-BODY-WIN-010` | Low-voltage behaviour and normalization | `REQ-LWD-WIN-005`, `-006`, `-016`, `REQ-LWD-LATCH-014` | Programmable supply ramp, battery-disconnect and normalization test | `SCN-BODY-WIN-005`; `SCN-LWD-WIN-004`, `-010` |

Feature-spec alignment for all ten window requirements is published in [specs/003-anti-pinch-window](../../specs/003-anti-pinch-window/v-model/requirements.md) (`REQ-001`..`REQ-015`, `REQ-NF-001`..`004`, `REQ-IF-001`..`005`, `REQ-CN-001`..`004`).

## 4. Problem-Pattern Mitigation Trace

| Problem pattern | Field symptom | Root cause in pattern | `REQ-LWD-*` mitigation | Verification |
|---|---|---|---|---|
| [`PP-BODY-001`](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) (door module wakes repeatedly) | Parked battery drain from periodic wake bursts; unconfirmed latch bounce wakes the bus | Single-channel latch wake with no stability/agreement check and no wake-reason qualification | `REQ-LWD-LATCH-001`, `-002`, `-003`, `-013`; `REQ-LWD-DIAG-011`, `-012`, `-013` | HIL pulse trains 1-100 ms, secondary-channel contradiction test, 24 h parked-current trace, UDS wake-counter read |
| [`PP-BODY-003`](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) (false anti-pinch reversal) | Window reverses on normal closing in cold seal or low-voltage conditions | Fixed current threshold without temperature/voltage compensation, ripple and Hall speed not combined, stored position drift | `REQ-LWD-WIN-005`, `-006`, `-007`, `-008`, `-009`, `-010`, `-019`; `REQ-LWD-DIAG-004` | Cold-chamber and low-voltage close tests with 25 mm and 4 mm test rods, false-reversal regression, freeze-frame review |

## 5. Reverse Trace: `REQ-LWD-*` to Canonical Sources and Verification

### 5.1 `REQ-LWD-LATCH-001` to `REQ-LWD-LATCH-016`

| SWC requirement | Scope | Canonical trace | Verification | Scenario |
|---|---|---|---|---|
| `REQ-LWD-LATCH-001` | Primary/secondary/ajar and handle sampling at 10 ms *(illustrative)* | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-007`, `PP-BODY-001` | HIL signal injection | `SCN-LWD-LATCH-001` |
| `REQ-LWD-LATCH-002` | Stability qualification and secondary-channel agreement; wake rejection of short bounce | `PP-BODY-001`, `REQ-BODY-SYS-003`, `REQ-BODY-DOOR-014` | HIL bounce pulse train | `SCN-LWD-LATCH-002` |
| `REQ-LWD-LATCH-003` | Latch state table and fail-safe `DoorAjar = true` on implausibility | `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-014`, `PP-BODY-001` | Contradiction injection / unit test | `SCN-LWD-LATCH-003` |
| `REQ-LWD-LATCH-004` | Local `VETO_AJAR` and `VETO_HANDLE` against walk-away lock command | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-022` | HIL walk-away veto test | `SCN-BODY-DOOR-022`, `SCN-LWD-LATCH-004` |
| `REQ-LWD-LATCH-005` | E2E-protected latch status and two-frame `LockResult` confirmation | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-021` | LIN trace / E2E fault injection | `SCN-LWD-LATCH-006` |
| `REQ-LWD-LATCH-006` | Soft-close cinch request gating (latch full/ready, supply, no handle, speed) | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | HIL precondition matrix | `SCN-LWD-LATCH-005` |
| `REQ-LWD-LATCH-007` | Bounded cinch drive timer and end-of-travel current signature | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | Motor bench / stall test | `SCN-LWD-LATCH-005` |
| `REQ-LWD-LATCH-008` | Cinch obstacle detection and reversal | `REQ-BODY-DOOR-004`, `REQ-BODY-SYS-027` | Bench pinch/striker test | `SCN-LWD-LATCH-007` |
| `REQ-LWD-LATCH-009` | Mechanical release path preserved; electrical latch never traps occupant | `REQ-BODY-DOOR-010`, `REQ-BODY-DOOR-014` | Vehicle mechanical release test | `SCN-LWD-LATCH-004` |
| `REQ-LWD-LATCH-010` | Deadlock/child-lock interlock reporting to door-level functions | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-023` | HIL interlock matrix | `SCN-LWD-LATCH-003` |
| `REQ-LWD-LATCH-011` | E2E CRC, counter, Data ID and freshness gate on `LWD_LatchCmd` | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-021` | E2E corruption injection | `SCN-LWD-LATCH-006` |
| `REQ-LWD-LATCH-012` | Command timeout safe stop (100 ms *(illustrative)*) and last confirmed state hold | `REQ-BODY-SYS-020`, `REQ-BODY-DOOR-014` | Network-loss HIL | `SCN-LWD-LATCH-008` |
| `REQ-LWD-LATCH-013` | Wake-reason qualification and persisted unplanned-wake counter | `PP-BODY-001`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003` | 24 h parked-current and wake-counter test | `SCN-LWD-LATCH-002` |
| `REQ-LWD-LATCH-014` | Low-voltage and thermal inhibit of cinch drive | `REQ-BODY-WIN-010`, `REQ-BODY-SYS-006` | Supply ramp and thermal bench | `SCN-LWD-LATCH-007` |
| `REQ-LWD-LATCH-015` | NVM latch state reconstruction after reset with CRC validation | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-029` | Power-cycle and NVM corruption test | `SCN-LWD-LATCH-001` |
| `REQ-LWD-LATCH-016` | Latch plausibility, stall and overcurrent fault events to diagnostic SWC | `REQ-BODY-SYS-013`, `REQ-BODY-DOOR-007` | Fault injection / UDS `0x19` | `SCN-LWD-DIAG-001` |

### 5.2 `REQ-LWD-WIN-001` to `REQ-LWD-WIN-020`

| SWC requirement | Scope | Canonical trace | Verification | Scenario |
|---|---|---|---|---|
| `REQ-LWD-WIN-001` | Local switch debounce, manual up/down and stop-on-release | `REQ-BODY-WIN-001` | HIL switch timing | `SCN-LWD-WIN-001` |
| `REQ-LWD-WIN-002` | One-touch auto-up/auto-down arming preconditions | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002` | HIL one-touch test | `SCN-LWD-WIN-002` |
| `REQ-LWD-WIN-003` | Command arbitration; stop overrides local switch and global close; reversal never cancelled | `REQ-BODY-WIN-003`, `REQ-BODY-WIN-005` | HIL priority matrix | `SCN-LWD-WIN-008`, `SCN-LWD-WIN-009` |
| `REQ-LWD-WIN-004` | Hall position tracking and count resolution | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010` | Hall edge injection | `SCN-LWD-WIN-004` |
| `REQ-LWD-WIN-005` | Travel learning of upper and lower soft stops at reduced torque | `REQ-BODY-WIN-010`, `REQ-BODY-WIN-001` | Learn routine bench test | `SCN-LWD-WIN-004` |
| `REQ-LWD-WIN-006` | `PosValid` gate and CRC-protected double-buffered stop storage | `REQ-BODY-WIN-010`, `PP-BODY-003` | Battery-disconnect / NVM CRC test | `SCN-LWD-WIN-004` |
| `REQ-LWD-WIN-007` | Anti-pinch arming and 1 ms current/Hall sampling in 4-200 mm zone | `REQ-BODY-WIN-002`, `PP-BODY-003` | Test-rod bench and HIL | `SCN-LWD-WIN-005` |
| `REQ-LWD-WIN-008` | Current-ripple and Hall-speed detection with temperature/voltage compensation | `REQ-BODY-WIN-002`, `PP-BODY-003` | Cold-chamber and low-voltage test | `SCN-LWD-WIN-006` |
| `REQ-LWD-WIN-009` | Detection-to-reverse command within 100 ms *(illustrative)* | `REQ-BODY-WIN-002` | Timing measurement in HIL | `SCN-LWD-WIN-005` |
| `REQ-LWD-WIN-010` | Reopening >= 125 mm (FMVSS 118 S5.2) or >= 50 mm (UN R21 5.8.3.1.2) | `REQ-BODY-WIN-002` | Compliance rod test | `SCN-LWD-WIN-006`, `SCN-LWD-WIN-007` |
| `REQ-LWD-WIN-011` | Global close execution with local anti-pinch and door-open abort | `REQ-BODY-WIN-003` | HIL global-close test | `SCN-LWD-WIN-008` |
| `REQ-LWD-WIN-012` | Ventilation / partial-open target 20-50 mm *(illustrative)* with closing protection | `REQ-BODY-WIN-004` | HIL position test | `SCN-LWD-WIN-003` |
| `REQ-LWD-WIN-013` | Child-lock inhibit of rear local switches; anti-pinch never overridden | `REQ-BODY-WIN-005` | HIL child-lock test | `SCN-LWD-WIN-009` |
| `REQ-LWD-WIN-014` | Thermal I2t derate, inhibit and cool-down; other windows unaffected | `REQ-BODY-WIN-006` | Thermal and stall cycle test | `SCN-LWD-WIN-010` |
| `REQ-LWD-WIN-015` | Hall fault and motor open/short/overcurrent detection with 100 ms stop *(illustrative)* | `REQ-BODY-WIN-007` | HIL fault injection | `SCN-LWD-WIN-009` |
| `REQ-LWD-WIN-016` | Low-voltage auto-up inhibit, motor park off, no motion after recovery without new request | `REQ-BODY-WIN-010` | Supply ramp test | `SCN-LWD-WIN-010` |
| `REQ-LWD-WIN-017` | E2E validation and 300 ms commander supervision | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020`, `-021` | LIN/CAN timeout injection | `SCN-LWD-WIN-008` |
| `REQ-LWD-WIN-018` | Local manual operation with local anti-pinch on commander loss | `REQ-BODY-WIN-009` | Network-loss HIL | `SCN-LWD-WIN-008` |
| `REQ-LWD-WIN-019` | No anti-pinch bypass path, including diagnostic actuator control | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003` | Security/diagnostic negative test | `SCN-LWD-WIN-007` |
| `REQ-LWD-WIN-020` | Cyclic `WinStatus` reporting and anti-pinch event freeze frame | `REQ-BODY-WIN-008`, `REQ-BODY-WIN-009` | Bus trace and UDS `0x19`/`0x22` | `SCN-LWD-WIN-005` |

### 5.3 `REQ-LWD-DIAG-001` to `REQ-LWD-DIAG-016`

| SWC requirement | Scope | Canonical trace | Verification | Scenario |
|---|---|---|---|---|
| `REQ-LWD-DIAG-001` | Latch motor stall and overcurrent detection | `REQ-BODY-SYS-013`, `REQ-BODY-DOOR-004` | Bench current injection | `SCN-LWD-DIAG-001` |
| `REQ-LWD-DIAG-002` | Window motor stall, open load and short-circuit detection | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-006` | HIL harness fault injection | `SCN-LWD-DIAG-002` |
| `REQ-LWD-DIAG-003` | Hall and position fault debounce with communication-loss detection | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020` | HIL sensor and bus loss | `SCN-LWD-DIAG-003` |
| `REQ-LWD-DIAG-004` | DTC status, occurrence counters, freeze frames and CRC-protected NVM | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-013` | UDS `0x19`/`0x14` test | `SCN-LWD-DIAG-004` |
| `REQ-LWD-DIAG-005` | UDS services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x2E`, `0x31`, `0x3E` and default timings | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-012`, `-015` | UDS conformance test | `SCN-LWD-DIAG-004` |
| `REQ-LWD-DIAG-006` | SecurityAccess, failed-attempt counter and lockout | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016` | Security negative test | `SCN-LWD-DIAG-005` |
| `REQ-LWD-DIAG-007` | Bounded EOL and actuator-test routines with precondition abort | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-029` | EOL routine HIL test | `SCN-LWD-DIAG-005` |
| `REQ-LWD-DIAG-008` | Normalization routine `0x31` coordination with `SWC-LWD-WIN` | `REQ-BODY-WIN-008`, `REQ-BODY-WIN-010` | UDS routine and learn test | `SCN-LWD-DIAG-006` |
| `REQ-LWD-DIAG-009` | Double-buffered NVM and power-loss integrity | `REQ-BODY-SYS-029`, `PP-BODY-003` | Power-cycle interruption test | `SCN-LWD-DIAG-004` |
| `REQ-LWD-DIAG-010` | Lost-commander DTC (`U0140`-class *(illustrative)*) | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020` | Network-loss HIL | `SCN-LWD-DIAG-003` |
| `REQ-LWD-DIAG-011` | Quiescent current budget supervision and safe sleep entry | `REQ-BODY-SYS-002`, `-003`, `-005` | Sleep-current measurement | `SCN-LWD-DIAG-006` |
| `REQ-LWD-DIAG-012` | Wake-reason counters and unplanned wake detection | `PP-BODY-001`, `REQ-BODY-SYS-003` | 24 h parked-current log | `SCN-LWD-DIAG-006` |
| `REQ-LWD-DIAG-013` | LIN Go-to-Sleep / CAN NM bus-sleep supervision and dominant timeout | `REQ-BODY-SYS-002`, `PP-BODY-006` | Bus-sleep trace | `SCN-LWD-DIAG-006` |
| `REQ-LWD-DIAG-014` | DTC healing after configurable fault-free operation cycles *(illustrative)* | `REQ-BODY-WIN-008`, `REQ-BODY-SYS-013` | Repair and heal cycle test | `SCN-LWD-DIAG-004` |
| `REQ-LWD-DIAG-015` | Dem event status reporting to BSW | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-027` | Fault-injection / Dem trace | `SCN-LWD-DIAG-001` |
| `REQ-LWD-DIAG-016` | Diagnostic FFI gate: 100 ms task cannot delay 1 ms anti-pinch loop | `REQ-BODY-SYS-026`, `REQ-BODY-WIN-002` | WCET / timing analysis | `SCN-LWD-DIAG-005` |

## 6. Domain Scenario to ECU Scenario Mapping

| Domain scenario | ECU scenarios | Key fault-injection coverage |
|---|---|---|
| `SCN-BODY-DOOR-021` (walk-away lock normal) | `SCN-LWD-LATCH-001`, `SCN-LWD-LATCH-006` | E2E counter corruption, end-of-travel current signature missing |
| `SCN-BODY-DOOR-022` (walk-away lock veto / ajar) | `SCN-LWD-LATCH-003`, `SCN-LWD-LATCH-004` | Latch contradiction, handle pulled, bounce storm |
| `SCN-BODY-WIN-001` (one-touch and ventilation) | `SCN-LWD-WIN-001`, `-002`, `-003`, `-004` | Switch bounce, NVM CRC failure, stop command during auto-motion |
| `SCN-BODY-WIN-002` (anti-pinch obstacle) | `SCN-LWD-WIN-005`, `-006`, `-007`, `SCN-LWD-DIAG-004` | 25 mm and 4 mm rods, cold seal, low voltage, Hall edge loss during reversal |
| `SCN-BODY-WIN-003` (child lock and global close) | `SCN-LWD-WIN-008`, `-009` | Stale LIN frame, door open during global close, child-lock override attempt |
| `SCN-BODY-WIN-004` (Hall, motor and LIN faults) | `SCN-LWD-WIN-009`, `SCN-LWD-DIAG-001`, `-002`, `-003` | Hall stuck low, open load, short to ground, commander loss |
| `SCN-BODY-WIN-005` (low voltage and thermal) | `SCN-LWD-WIN-010`, `SCN-LWD-DIAG-002` | Supply ramp 12.5 V -> 8.0 V, repeated stall heating, H-bridge thermal flag |

## 7. Open Items and Assumptions

- The 100 ms latch-frame timeout *(illustrative)* and 300 ms window one-touch/global-close timeout (`REQ-BODY-WIN-009`) must be reconciled with the final LIN/CAN FD topology and with `specs/001-walk-away-locking` interface requirements.
- Latch debounce/qualification of 80 ms *(illustrative, from `PP-BODY-001`)* and anti-pinch current/ripple thresholds are calibration items requiring warm/cold and low-voltage bench data.
- DTC numbers (`U0140`-class is illustrative), NAD assignment, frame IDs and UDS DID/RID allocations are OEM-specific.
- ASIL B (window anti-pinch) and ASIL A (latch veto) are *(illustrative)* pending the OEM HARA and `REQ-BODY-SYS-024`/`-025`.

## Reality Cross-Check

| Claim / value | Reality / source | Status |
|---|---|---|
| `REQ-BODY-DOOR-014` is ASIL QM, 2 s budget, scenarios `SCN-BODY-DOOR-021`/`SCN-BODY-DOOR-022`, source `StR-BODY-ACCESS-003` | [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) | Canonical repository baseline |
| `REQ-BODY-WIN-001`..`010` define one-touch, 100 N anti-pinch, global close, ventilation, child lock, thermal, Hall/motor faults, UDS/DTC, LIN/CAN and low voltage | [window-control.md](../../book/02-domains/body/03-functions/window-control.md), Ref 1, Ref 2, Ref 9 | Canonical repository baseline plus normative standards |
| `PP-BODY-001` repeated wake root cause and dual-channel qualification | [PP-BODY-001](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), Ref 6 | Repository problem pattern plus AUTOSAR standard |
| `PP-BODY-003` false reversal root cause and temperature/voltage compensation | [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md), Ref 3 | Repository problem pattern plus vendor note |
| UDS services and default timing | Ref 8, Ref 9 | Normative standard |

## References

1. [49 CFR 571.118 - FMVSS No. 118 Power-operated window systems](https://www.law.cornell.edu/cfr/text/49/571.118) - accessed 2026-12-25
2. [UN Regulation No. 21 - Safety glazing and window systems](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - accessed 2026-12-25
3. [Microchip - Power window anti-pinch using motor current ripple](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - accessed 2026-12-25
4. [ST - Complete car door module application note AN2334](https://www.st.com/resource/en/application_note/an2334-complete-car-door-module-stmicroelectronics.pdf) - accessed 2026-12-25
5. [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25
6. [AUTOSAR SWS ECU State Manager (fixed state machine)](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) - accessed 2026-12-25
7. [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-25
8. [ISO 14229-7:2022 - UDS on LIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-25
9. [ISO 14229-1:2026 - UDS unified diagnostic services](https://www.iso.org/standard/87962.html) - accessed 2026-12-25
10. [ISO 26262:2018 - Road vehicles functional safety](https://www.iso.org/standard/68383.html) - accessed 2026-12-25
