# SWC-DDM-WIN: Power Window Control and Anti-Pinch

**ECU:** [ECU-BODY-DDM](../README.md) | **Identifier prefix:** `SWC-DDM-WIN` | **Status:** Draft (2026-12-25, Wave C baseline)

## 1. Purpose and Responsibilities

`SWC-DDM-WIN` runs on the LIN body door module `ECU-BODY-DDM` and controls one power window: it handles window commands received over the body LIN bus from the BCM and over the local/private LIN or hardwired switch path, drives the window motor H-bridge, tracks window position from Hall sensor pulses, and implements one-touch auto-up/auto-down with obstacle (anti-pinch) detection, reversal, position learning/normalization, child-lock inhibition, stall and thermal protection. Anti-pinch is the safety-critical part of this SWC (ASIL B illustrative, pending HARA): the detection chain combines motor-current ripple analysis and Hall-speed monitoring and must keep the closing force below the 100 N limit of FMVSS No. 118 S5.1 / UN Regulation No. 21 paragraph 5.8, reversing and reopening as required by FMVSS No. 118 S5.2. The SWC does not authenticate the remote key, decide walk-away locking, fold mirrors, own the diagnostic server or control other doors' windows; it is instantiated once per controlled window.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface ID | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|---|
| P-WinCmd | `IF-DDM-WIN-001` | `DDM_WinCmd` PDU: `WinSelect`, `WinDir` (`UP`/`DOWN`/`STOP`), `AutoMode`, `GlobalClose`, `GlobalOpen`, `VentReq` (LIN frame `0x22`, 4 bytes, illustrative) | BCM over body LIN; local command from door switch panel via private LIN | 20 ms periodic + event | E2E Profile 1 (illustrative), fresh within 300 ms (illustrative, aligned with `REQ-BODY-WIN-009`); stale, conflicting or E2E-invalid commands rejected |
| P-LocalSwitch | `IF-DDM-WIN-002` | `LocalWinSwitch` - `Up`, `Down`, `Auto` digital inputs (debounced 20 ms, illustrative) | Door switch panel / harness | Event (edge interrupt + 10 ms poll) | Rear-door switches gated by `IF-DDM-WIN-007` child lock |
| P-Hall | `IF-DDM-WIN-003` | `HallA`, `HallB` (quadrature edge capture, or single-channel pulse input, variant-dependent) | Window motor Hall sensor | Edge interrupt, 1 us capture resolution (illustrative) | No-edge timeout 100 ms (illustrative) while driving; open/short plausibility |
| P-MotorCurrent | `IF-DDM-WIN-004` | `WinMotorCurrent` - ADC counts scaled to mA with ripple band | Window H-bridge shunt / current-sense amplifier | 1 ms | Used for ripple anti-pinch, stall and overcurrent detection; timeout 5 ms |
| P-Supply | `IF-DDM-WIN-008` | `SupplyVoltage` - ADC counts scaled to mV | SBC / IO | 10 ms | Low-voltage inhibit thresholds 9 V and 16 V (illustrative) |
| P-ChildLock | `IF-DDM-WIN-007` | `ChildLockActive`, `ChildLockValid` (internal signal) | [SWC-DDM-LOCK](SWC-DDM-LOCK.md) / BCM | 20 ms + event | Blocks rear local switch and rear local commands |
| P-DiagOverride | `IF-DDM-DIAG-004` | `RoutineRequest` - actuator test, position learn, Hall calibration routines | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Allowed only when `IF-DDM-DIAG-003` `ActuatorOverrideAllowed` is true and preconditions hold |
| P-Mode | - | `PowerMode` (BSW mode manager) | BSW | 10 ms / event | Sleep/off transition requests an immediate safe stop |

### Provided Ports (outputs)

| Port | Interface ID | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|---|
| P-MotorDrive | `IF-DDM-WIN-005` | `WinMotorDrive` - H-bridge `IN1`, `IN2`, `EN` PWM (20 kHz, illustrative) | Window motor H-bridge | 1 ms control loop | Safe default: both half-bridges off; break-before-make dead time 100 us (illustrative) |
| P-WinStatus | `IF-DDM-WIN-006` | `DDM_WinStatus` PDU: `PosCount`, `PosValid`, `Moving`, `Direction`, `AntiPinchEvent`, `ThermalDerate`, `WinFault` (LIN frame `0x23`, 6 bytes, illustrative) | BCM over body LIN | 20 ms periodic + event on change | E2E Profile 1 (illustrative), alive counter; position resolution 1 count per Hall edge |
| P-FaultEvent | `IF-DDM-DIAG-002` | `FaultEvent` - DTC candidate (motor open/short, overcurrent, Hall fault, thermal, NVM/position), freeze-frame data | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Debounced (100 ms, illustrative) before confirmed DTC event |
| P-RoutineStatus | `IF-DDM-DIAG-005` | `RoutineStatus` - routine state, result data (position counts, learned stops, pass/fail) | [SWC-DDM-DIAG](SWC-DDM-DIAG.md) | Event | Used by EOL and service routines |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> SelfTest: wake or reset
    SelfTest --> Idle: sensing self-test passed
    SelfTest --> Degraded: sensing self-test failed
    Idle --> ManualUp: valid manual up command
    Idle --> ManualDown: valid manual down command
    Idle --> AutoDown: one-touch down request
    Idle --> AutoUp: auto-up request and position valid
    ManualUp --> Idle: switch released or upper stop reached
    ManualDown --> Idle: switch released or lower stop reached
    AutoDown --> Idle: lower stop reached
    AutoUp --> Idle: upper stop reached
    AutoUp --> Reversing: pinch hazard detected
    Reversing --> Idle: reversal travel complete or lower stop reached
    ManualUp --> Reversing: obstacle detected where closing protection is required
    Idle --> Learning: learn routine and preconditions valid
    Learning --> Idle: upper and lower stops learned
    Learning --> Fault: timeout or Hall fault
    ManualUp --> Fault: Hall fault or overcurrent
    AutoUp --> Fault: sensing fault or overcurrent
    AutoUp --> Idle: stop command or release
    ManualUp --> Idle: stop command
    ManualDown --> Idle: stop command
    Idle --> Fault: stall timeout
    Degraded --> Idle: fault healed
    Fault --> Idle: fault healed and self-test passed
```

- **Debounce and edge qualification:** local switch inputs are debounced for 20 ms (illustrative). A short press below 300 ms (illustrative) requests one-touch operation only when the switch is released inside the one-touch window and the relevant enable conditions hold; holding the switch longer is treated as manual hold-to-run.
- **Anti-pinch arming:** auto-up is allowed only when `PosValid = true` (window normalized), the anti-pinch self-test passed at init/wake, no Hall/current sensing fault is active, the child lock does not block the command source, and supply voltage is in range. Position is tracked as Hall pulse counts; end stops are learned by driving to each stop at reduced torque and storing the count in NVM.
- **Pinch detection:** the 1 ms control loop computes motor speed from Hall pulse periods and a ripple energy metric from the current signal (motor-current ripple counting/characterisation is a standard anti-pinch approach, see [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf)). A pinch hazard is declared when the speed drop and ripple signature exceed the calibrated threshold for the current position/temperature/voltage operating point; thresholds are adapted within calibrated limits so the 100 N limit is never exceeded (see `PP-BODY-003`).
- **Reversal:** on hazard detection during auto-up, the H-bridge is switched to reverse, the window opens at least to the position required by FMVSS No. 118 S5.2 (fully open, at least 125 mm more open than at reversal, or far enough for the 200 mm test rod; `REQ-DDM-WIN-006`) and the event is reported to the BCM; reverse drive is limited by position and stall detection so the regulator is not damaged at the lower stop.
- **Thermal model:** junction and winding temperature are estimated with an I^2t model from measured motor current. Above the warning threshold the duty cycle is reduced (`ThermalDerate`); above the inhibit threshold auto-up is blocked and only short manual strokes are permitted until cool-down (all thresholds illustrative).
- **Global close:** `GlobalClose` from the BCM is treated as an auto-up request for the addressed window with the same anti-pinch supervision; there is no "no-pinch" closing path (`REQ-DDM-WIN-019`).

## 4. Sequence Diagram

Window anti-pinch stop and reversal sequence (auto-up, obstacle in the closing path):

```mermaid
sequenceDiagram
    participant SRC as BCM or switch
    participant WIN as SWC-DDM-WIN
    participant HALL as Hall sensor
    participant ADC as Current sense
    participant HB as H-bridge and motor

    SRC->>WIN: DDM_WinCmd AutoUp for window, counter n, CRC
    WIN->>WIN: validate E2E, PosValid true, self-test passed, supply in range
    WIN->>HB: enable PWM drive up
    loop every 1 ms while moving
        ADC-->>WIN: motor current sample
        HALL-->>WIN: pulse period and position count
        WIN->>WIN: update speed and ripple metric, compare with learned profile
    end
    Note over WIN: pinch hazard detected by speed drop and ripple signature
    WIN->>HB: switch off and reverse drive down
    WIN->>WIN: count reversal travel toward required open position
    WIN->>SRC: DDM_WinStatus AntiPinchEvent = 1, PosCount, Moving down, counter n
    HB-->>WIN: lower stop or reversal distance reached
    WIN->>HB: all outputs off
    WIN->>SRC: DDM_WinStatus Moving = 0, AntiPinchEvent = 1, counter n
    Note over WIN,HB: squeeze force stays below 100 N and reopening meets FMVSS 118 S5.2
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-DDM-WIN-001 | One-touch auto-up command from local switch, BCM or global close | Validate enable conditions, drive up with 1 ms anti-pinch supervision, reverse on hazard, report result | Window closed, or stopped and reopened after pinch |
| UC-DDM-WIN-002 | Manual up/down command | Validate command, drive while held, stop on release, limit or fault | Window moved under hold-to-run control |
| UC-DDM-WIN-003 | Learn routine, replaced motor/regulator or battery disconnect | Drive to upper and lower stops, learn counts, store position in NVM | `PosValid = true`, auto-up enabled |
| UC-DDM-WIN-004 | Stall or thermal threshold reached | Stop drive, update thermal model, inhibit operation until cool-down | Motor protected, DTC event if persistent |
| UC-DDM-WIN-005 | Child lock active or global close requested | Gate rear local commands, execute global close with anti-pinch | Command executed safely or ignored per child-lock state |
| UC-DDM-WIN-006 | Ventilation or partial-open request | Validate request and enable conditions, move window to calibrated partial-open target with anti-pinch/thermal active, report position | Window held at partial-open position |

### UC-DDM-WIN-001: One-touch auto-up with anti-pinch supervision

**Actor(s):** Primary: driver/occupant (local switch), key-fob holder via BCM global close, or BCM. Supporting: `SWC-DDM-DIAG` (fault recording), window motor/Hall/current sensing chain.

**Goal:** Close the window fully from a short command while guaranteeing that any obstacle is detected and the window reopens before the closing force reaches the regulatory limit.

**Preconditions:**
- `PosValid = true` (window normalized, end stops learned) and anti-pinch self-test passed after init/wake.
- No active Hall, current-sense or H-bridge fault; supply voltage between 9 V and 16 V (illustrative).
- Child lock does not inhibit the command source; command passes E2E and freshness checks.
- Window is not already at the upper stop.

**Trigger:** A fresh `AutoMode = 1`, `WinDir = UP` command from the local switch (one-touch press) or an E2E-valid `DDM_WinCmd` with `AutoMode = 1` / `GlobalClose = 1`.

**Main Success Scenario:**
1. `SWC-DDM-WIN` validates E2E, freshness, variant, child lock and enable conditions.
2. It starts the H-bridge in the up direction with soft-start PWM and enters `AutoUp`.
3. Every 1 ms it samples motor current, captures Hall edges and updates position, speed and ripple metrics against the learned profile for the current position, voltage and temperature.
4. No hazard is detected; the window reaches the upper stop, which is confirmed by Hall no-edge plus current rise with reduced torque for 150 ms (illustrative).
5. The SWC switches the H-bridge off, sets `PosCount` to the learned upper stop, `Moving = 0`, and publishes `DDM_WinStatus`.

**Alternative Scenarios:**
- **A1 - Window already at upper stop**: No drive starts; state remains closed and the command completes with no motion.
- **A2 - Stop command or opposite direction command**: Drive stops (or reverses for a down command) within 50 ms (illustrative) and the state returns to `Idle` or `ManualDown`.
- **A3 - Command below the one-touch window**: Switch held longer than 300 ms (illustrative) is executed as manual hold-to-run and stops on release.

**Fault Scenarios:**
- **F1 - Obstacle in closing path** (rigid or soft rod, hand, child's arm): Speed drop and ripple signature exceed the threshold; the SWC commands reverse within 100 ms of detection (design target 50 ms, illustrative; release travel starts inside the 300 ms illustrative budget of `REQ-BODY-WIN-002`), opens to at least the position at closing initiation, at least 125 mm more open than at reversal (FMVSS 118 S5.2) or at least 50 mm more open where UN R21 5.8.3.1.2 applies, and reports `AntiPinchEvent = 1` (`SCN-DDM-WIN-004`).
- **F2 - False reversal risk from cold stiff seal** (low temperature, low voltage): Adapted thresholds and learned seal-load profile keep the reversal force below 100 N while avoiding unnecessary reversal where possible; if reversal occurs the event is counted and reported (`SCN-DDM-WIN-005`, `PP-BODY-003`).
- **F3 - Hall sensor fails or current sensing is implausible**: The SWC immediately stops the drive, enters `Fault`/`Degraded`, inhibits auto-up (`REQ-DDM-WIN-018`) and emits a fault event to `SWC-DDM-DIAG` (`SCN-DDM-WIN-006`).
- **F4 - Supply drops below 9 V or vehicle enters sleep**: The SWC stops the motor safely and inhibits auto-up until voltage is valid and the window state is requalified (`SCN-DDM-WIN-010`).
- **F5 - Command timeout during global close**: If no E2E-valid `DDM_WinCmd` is received for 300 ms (illustrative, aligned with `REQ-BODY-WIN-009`), one-touch and remote/global-close motion stops within 50 ms (illustrative), local manual operation with local anti-pinch stays available, and the state is reported (`SCN-DDM-WIN-011`).

**Postconditions:**
- Success: Window at upper stop, `PosCount` equal to the learned stop, `Moving = 0`, no fault event.
- Failure / degraded: Window stopped or reversed to a safe open position, `AntiPinchEvent` or `WinFault` reported, auto-up inhibited when the sensing chain is not trustworthy.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-WIN-004`, `REQ-DDM-WIN-005`, `REQ-DDM-WIN-006`, `REQ-DDM-WIN-007` | `SCN-DDM-WIN-003`, `SCN-DDM-WIN-004`, `SCN-DDM-WIN-005`, `SCN-BODY-WIN-001` | HIL obstacle test, compliance test with test rods, unit test |
| `REQ-DDM-WIN-008`, `REQ-DDM-WIN-018`, `REQ-DDM-WIN-020` | `SCN-DDM-WIN-006` | HIL fault injection, unit test |
| `REQ-DDM-WIN-009`, `REQ-DDM-WIN-010` | `SCN-DDM-WIN-007` | Unit test, HIL position learn test |
| `REQ-DDM-WIN-001`, `REQ-DDM-WIN-016` | `SCN-DDM-WIN-011` | HIL network fault injection |
| `REQ-DDM-WIN-019` | `SCN-DDM-WIN-012` | HIL, vehicle test |

**Notes:** Anti-pinch is a safety function, not a comfort feature; ASIL B is assigned illustratively pending HARA (`REQ-BODY-SYS-024`). The 100 N limit and reopening distances are normative requirements of FMVSS No. 118 S5.1/S5.2 and UN R21 paragraph 5.8 (accessed 2026-12-25). Any change to the anti-pinch threshold or sensing hardware requires re-running the regulatory obstacle test.

### UC-DDM-WIN-003: Window position learning and normalization

**Actor(s):** Primary: vehicle assembly/test technician (EOL routine), or `SWC-DDM-WIN` itself after an automatic normalization request. Supporting: window motor/regulator, Hall sensor, `SWC-DDM-DIAG`.

**Goal:** Establish a valid position reference so that one-touch auto-up and anti-pinch supervision can be enabled after a battery disconnect, regulator replacement or learned-position loss.

**Preconditions:** Ignition/power mode allows motion; door closed; supply voltage 9 V to 16 V (illustrative); no active Hall or H-bridge fault; path clear of obstacles.

**Trigger:** Loss of position validity (`PosValid = false`) at wake-up, an explicit learn routine from `SWC-DDM-DIAG` (0x31 RoutineControl) or a service request.

**Main Success Scenario:**
1. The SWC confirms preconditions and requests a learn mode via `P-RoutineStatus` / local command.
2. It drives gently to the upper stop at reduced PWM and waits for the no-edge plus current-rise signature; records `PosCount = 0` at the reference stop.
3. It drives to the lower stop at reduced PWM and records the total travel count; verifies both end stops within the expected pulse-count window.
4. It stores the learned stops and validity flag in NVM, sets `PosValid = true`, publishes `DDM_WinStatus` and reports routine success.

**Alternative Scenarios:**
- **A1 - Learn triggered by a normal closing cycle**: The SWC may learn end stops automatically only when it can verify both stops unambiguously; otherwise `PosValid` stays false until a full learn routine completes (engineering assumption, confirm with OEM strategy).

**Fault Scenarios:**
- **F1 - Obstacle or stall during learn**: Motor is stopped, learn aborts, `PosValid` stays false and a fault event is raised.
- **F2 - NVM write fails or is interrupted by power loss**: On next wake `PosValid = false`, learn is required again; the NVM block is CRC-protected (`REQ-DDM-WIN-009`).

**Postconditions:**
- Success: `PosValid = true`, learned stops stored in NVM, auto-up enabled if all other conditions hold.
- Failure / degraded: `PosValid = false`, auto-up inhibited, manual movement and diagnostic routines remain available.

**Linked Requirements and Scenarios:**

| Requirement | Scenario | Verification |
|---|---|---|
| `REQ-DDM-WIN-009`, `REQ-DDM-WIN-010` | `SCN-DDM-WIN-007` | Unit test, HIL learn test, DTC test |
| `REQ-DDM-DIAG-014` (EOL calibration routine) | `SCN-DDM-DIAG-008` | HIL EOL routine test |

**Notes:** The learn strategy and reference stop (upper vs. lower) are an OEM engineering assumption; the key safety invariant is that `PosValid = false` always disables auto-up (`REQ-DDM-WIN-010`). Position counts are illustrative and depend on magnet/pole-pair count and gear ratio.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-DDM-WIN-001 | Window command validation | The SWC shall accept up, down, stop, auto and global commands only from E2E-valid, fresh `DDM_WinCmd` frames or debounced local switch inputs, shall reject stale, repeated, conflicting or CRC-invalid commands, and shall count rejections for diagnostics. | Corrupted or replayed commands must not move the window unexpectedly. | QM | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021` | Unit test, HIL E2E fault injection | SCN-DDM-WIN-001, SCN-DDM-WIN-011 | Draft |
| REQ-DDM-WIN-002 | Manual hold-to-run operation | While a valid manual up or down request is active the SWC shall drive the window in the requested direction and shall stop within 50 ms (illustrative) after the request ends or the corresponding end stop is reached. | Manual operation is the basic, predictable fallback when one-touch is unavailable. | QM | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Unit test, HIL, vehicle test | SCN-DDM-WIN-001 | Draft |
| REQ-DDM-WIN-003 | One-touch auto-down | The SWC shall open the window fully on a valid one-touch down request without requiring the switch to be held, stopping at the lower stop or on a stop/opposite command within 50 ms (illustrative). | Comfort feature explicitly expected by `StR-BODY-WIN-002`. | QM | `StR-BODY-WIN-002`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Unit test, HIL, vehicle test | SCN-DDM-WIN-002 | Draft |
| REQ-DDM-WIN-004 | Auto-up arming conditions | The SWC shall enable one-touch auto-up only when `PosValid = true`, the anti-pinch self-test passed after init/wake, no Hall or current-sensing fault is active, the command source is not blocked by child lock and supply voltage is within 9 V to 16 V (illustrative); otherwise auto-up shall be refused and a manual request shall be handled per `REQ-DDM-WIN-002` and regulatory requirements. | Auto-up without a trustworthy position and sensing chain cannot guarantee reversal below the force limit. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-027` | Unit test, HIL, fault injection | SCN-DDM-WIN-003 | Draft |
| REQ-DDM-WIN-005 | Anti-pinch hazard detection | During closing motion under auto-up or global close the SWC shall sample motor current every 1 ms and Hall edges on every edge interrupt, compute window speed and a motor-current ripple metric, and declare a pinch hazard when the calibrated speed-drop and ripple criteria are exceeded for the current position, temperature and supply voltage operating point. | Motor-current ripple plus Hall speed monitoring detects obstacles without a dedicated force sensor and is a standard anti-pinch technique (Microchip doc7559). | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `StR-BODY-WIN-001` | Unit test with recorded signals, HIL obstacle tests, compliance test | SCN-DDM-WIN-004, SCN-DDM-WIN-005 | Draft |
| REQ-DDM-WIN-006 | Obstacle stop and reversal | On pinch hazard detection during closing the SWC shall command the up drive off and the down drive on within 100 ms of detection (design target 50 ms, illustrative; false reversal is verified by compliance test) and reopen the window to at least the position at closing initiation, at least 125 mm more open than the reversal position (FMVSS No. 118 S5.2) or at least 50 mm more open where UNECE R21 5.8.3.1.2 applies, releasing the trapped object within the regulatory test, then report `AntiPinchEvent = 1`. | Normative occupant protection: closing power windows must stop and reverse below the force limit and reopen far enough to release an entrapped occupant (`REQ-BODY-WIN-002`). | B (illustrative, pending HARA) | `REQ-BODY-WIN-002`; `StR-BODY-WIN-001`; FMVSS No. 118 S5.1/S5.2; UNECE R21 5.8.3.1.1/5.8.3.1.2 | Compliance test with test rods per FMVSS 118 S7 / UNECE R21, HIL, unit test | SCN-DDM-WIN-004, SCN-BODY-WIN-002 | Draft |
| REQ-DDM-WIN-007 | Pinch force limit | The SWC and motor-drive calibration shall be designed so that the squeezing force on a test rod never reaches 100 N over the full supply voltage range, ambient temperature range and window-seal ageing conditions, and every software or calibration change that affects the threshold shall be validated against the regulatory obstacle test before release. | The 100 N force limit is a normative requirement (FMVSS No. 118 S5.1; UN R21 paragraph 5.8). | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `StR-BODY-WIN-001`; FMVSS No. 118 S5.1; UN R21 paragraph 5.8 | Compliance test with force measurement, climate-chamber cold-seal tests, simulation | SCN-DDM-WIN-005 | Draft |
| REQ-DDM-WIN-008 | Hall sensor plausibility monitoring | While the window motor is driven the SWC shall detect missing Hall edges for 100 ms (illustrative), implausible speed (above maximum or below minimum) and direction mismatch, stop the motor within 50 ms (illustrative) and declare a Hall fault. | A failed Hall sensor invalidates position and anti-pinch supervision; driving blind is unsafe. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001` | Unit test, HIL signal fault injection, DTC test | SCN-DDM-WIN-006 | Draft |
| REQ-DDM-WIN-009 | Position tracking and end-stop learning | The SWC shall track window position in Hall pulse counts, learn the upper and lower end stops with a reduced-torque procedure, store the counts and a CRC-protected validity flag in NVM, and report `PosCount` and `PosValid` in `DDM_WinStatus`. | Anti-pinch thresholds and reversal distance are position-dependent; a lost position must never silently enable auto-up. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-SYS-013` | Unit test, HIL learn test, NVM corruption test | SCN-DDM-WIN-007 | Draft |
| REQ-DDM-WIN-010 | Auto-up inhibit when position invalid | The SWC shall set `PosValid = false` after battery disconnect, NVM CRC failure, interrupted learning or implausible position, shall refuse one-touch auto-up while `PosValid = false` and shall keep the inhibit until a complete learn routine succeeds. | Prevents auto-up without a valid anti-pinch position reference (see `PP-BODY-003`). | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `StR-BODY-WIN-005` | Unit test, HIL, vehicle test with battery disconnect | SCN-DDM-WIN-007, SCN-DDM-WIN-006 | Draft |
| REQ-DDM-WIN-011 | Stall protection | If Hall edges stop while the motor is driven and current remains above the stall threshold for 100 ms (illustrative, aligned with `specs/003-anti-pinch-window` REQ-009), the SWC shall switch off the motor within 50 ms (illustrative), flag a stall event and set `PosValid = false` if the stall occurred outside a learned end stop. | Prevents regulator and motor damage and avoids an undetected blocked mechanism. | QM | `StR-BODY-WIN-004`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Unit test, HIL stall test, endurance test | SCN-DDM-WIN-008 | Draft |
| REQ-DDM-WIN-012 | Thermal protection | The SWC shall estimate motor and H-bridge temperature with an I^2t model from measured current and ambient estimate, reduce duty cycle above the derate threshold, inhibit further auto-up above the inhibit threshold, and re-enable operation only after the estimated temperature falls below the recovery threshold (thresholds illustrative). | Repeated stall attempts can overheat the motor winding and H-bridge (fire/smoke risk, `StR-BODY-WIN-004`). | QM | `StR-BODY-WIN-004`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`; `REQ-BODY-SYS-027` | Unit test of thermal model, HIL thermal stress test, chamber test | SCN-DDM-WIN-008 | Draft |
| REQ-DDM-WIN-013 | Child lock / rear window inhibit | On rear-window instances the SWC shall ignore local rear switch commands while `ChildLockActive = true` and valid, shall report the blocked command in `DDM_WinStatus` fault/status data and shall not inhibit commands from the driver or global close unless the child-lock variant requires it. | Protects children from operating rear windows while keeping driver control (`StR-BODY-WIN-003`). | QM | `StR-BODY-WIN-003`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Unit test, HIL, vehicle test | SCN-DDM-WIN-009 | Draft |
| REQ-DDM-WIN-014 | Sleep and power-mode safe stop | On a power-mode transition to sleep/off or a reset request the SWC shall stop the window motor within 50 ms (illustrative), record the last valid position if the position flag is valid, and shall not start any motion after wake-up without a new valid command. | Prevents surprise motion and position loss across power-mode changes (`StR-BODY-WIN-005`). | QM | `StR-BODY-WIN-005`; `REQ-BODY-SYS-002`; `REQ-BODY-SYS-003` | HIL sleep/wake test, unit test | SCN-DDM-WIN-010 | Draft |
| REQ-DDM-WIN-015 | Low-voltage inhibit | The SWC shall inhibit one-touch auto-up and any new motor start when supply voltage is below 9 V or above 16 V (illustrative), stop an active drive safely, keep `PosValid` unchanged if the stop is controlled, and resume only after voltage is valid for 200 ms (illustrative). | Low voltage slows the motor and weakens anti-pinch margins; a brown-out must not corrupt the learned position. | QM | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007` | HIL voltage sweep, cold-crank test, unit test | SCN-DDM-WIN-010 | Draft |
| REQ-DDM-WIN-016 | Command timeout / lost communication | If no E2E-valid `DDM_WinCmd` is received for 300 ms (illustrative, aligned with `REQ-BODY-WIN-009`) during a one-touch or global-close motion, the SWC shall stop the drive within 50 ms (illustrative), hold the position, keep local manual operation with local anti-pinch available, notify `SWC-DDM-DIAG` and resume LIN command acceptance only after three consecutive fresh valid frames. | A lost master must not leave a window closing unattended on a stale command, while local manual operation with anti-pinch remains available (`REQ-BODY-WIN-009`). | QM | `REQ-BODY-WIN-009`; `REQ-BODY-SYS-020` | HIL network-loss injection, unit test, DTC test | SCN-DDM-WIN-011 | Draft |
| REQ-DDM-WIN-017 | Motor drive electrical fault detection | The SWC shall detect window motor open load, short to ground and short to battery from H-bridge diagnostic feedback and current measurements, debounce each fault for 100 ms (illustrative), switch the outputs off and emit a `FaultEvent` with freeze-frame data to `SWC-DDM-DIAG`. | Electrical faults must degrade safely and be diagnosable. | QM | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-027` | HIL open/short injection, DTC readout test | SCN-DDM-WIN-006, SCN-DDM-WIN-008 | Draft |
| REQ-DDM-WIN-018 | Anti-pinch degraded mode | When the Hall sensor, current sensing or H-bridge feedback is diagnosed as faulty the SWC shall inhibit one-touch auto-up, stop any closing motion, keep `PosValid` and anti-pinch availability flags false in `DDM_WinStatus`, and allow manual closing only where the applicable regulation permits it (for example hold-to-run with the switch held, or no closing at all), as confirmed by homologation. | Closing without a trustworthy anti-pinch chain may violate the 100 N limit; degraded behaviour must be explicit and lawful. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-SYS-027`; `StR-BODY-WIN-001` | Unit test, HIL fault injection, regulatory review | SCN-DDM-WIN-006 | Draft |
| REQ-DDM-WIN-019 | Global and comfort close with anti-pinch | The SWC shall execute `GlobalClose` requests from the BCM as an auto-up motion under the same anti-pinch supervision and enable conditions as a local one-touch auto-up; there shall be no closing mode that bypasses anti-pinch supervision. | Global close from the key or remote must retain occupant protection (`StR-BODY-WIN-002`, `StR-BODY-WIN-001`). | B (illustrative, pending HARA) | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`; `StR-BODY-WIN-002`; `StR-BODY-WIN-001` | Unit test, HIL, vehicle test | SCN-DDM-WIN-012 | Draft |
| REQ-DDM-WIN-020 | Anti-pinch self-test at init and wake | After reset or wake-up the SWC shall verify the anti-pinch measurement chain (ADC reference and offset, current-sense plausibility at zero drive, Hall sensor idle level and pull-up plausibility) before setting the anti-pinch availability flag; a failed self-test shall keep auto-up inhibited and emit a fault event. | A latent sensing fault would only be discovered during a real pinch event; the self-test moves detection to start-up. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-SYS-021` | Unit test with hardware fault models, HIL self-test fault injection | SCN-DDM-WIN-003, SCN-DDM-WIN-006 | Draft |
| REQ-DDM-WIN-021 | Pinch zone and blanking windows | The SWC shall evaluate anti-pinch reversal within the calibrated pinch zone (for example 4 mm to 200 mm below the closed end stop, illustrative) and apply bounded start-up and end-stop blanking windows so that the squeezing force on a test rod stays below 100 N across the regulated zone and the test rod definition of FMVSS No. 118 S5.1/S8 and UNECE R21 5.8.3.1.1/5.8.3.1.3; detection-to-reversal shall be commanded within 100 ms and release travel started within 300 ms (illustrative timing; the regulations limit force, not time). The calibration shall be justified in the safety case and validated by compliance test. | Anti-pinch detection must be active where entrapment is possible while ignoring normal start-up inrush and end-stop seal load; any exemption must follow the applicable regulation. | B (illustrative, pending HARA) | `REQ-BODY-WIN-002`; FMVSS No. 118 S5.1/S5.2/S7; UNECE R21 5.8.3.1.1 to 5.8.3.1.3; aligned with `specs/003-anti-pinch-window` REQ-005 | Compliance test with test rods at multiple positions, unit test, calibration review | SCN-DDM-WIN-004, SCN-DDM-WIN-005, SCN-BODY-WIN-002 | Draft |
| REQ-DDM-WIN-022 | Command arbitration and priority | When local switch, LIN and diagnostic actuator commands coincide, the SWC shall arbitrate with priority local stop over local switch over global close over other LIN commands, shall ignore conflicting simultaneous up/down commands and shall never let a lower-priority command cancel or bypass an active anti-pinch reversal. | Deterministic arbitration avoids conflicting motion commands and ensures a stop or reversal is never overridden. | B (illustrative, pending HARA) | `REQ-BODY-WIN-001`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`; aligned with `specs/003-anti-pinch-window` REQ-015 | Unit test of the arbitration table, HIL conflicting-command injection | SCN-DDM-WIN-001, SCN-DDM-WIN-012 | Draft |
| REQ-DDM-WIN-023 | Ventilation and partial-open position | On a valid ventilation or partial-open request (dedicated switch, global-open or HMI setting routed by the BCM), the SWC shall move the window to the calibrated partial-open position (for example 20 mm to 50 mm opening, illustrative and calibratable), stop within the position tolerance, keep anti-pinch and thermal protection active during the motion and report the resulting position in `DDM_WinStatus`. | Provides a ventilation/partial-open comfort position (`REQ-BODY-WIN-004`) without weakening anti-pinch or thermal supervision. | QM | `REQ-BODY-WIN-004`; `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Unit test, HIL, vehicle test | SCN-DDM-WIN-013 | Draft |

### 6.1 Scenario Records

#### SCN-DDM-WIN-001: Manual up and down via local switch and BCM request

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-001 |
| Title | Manual up and down via local switch and BCM request |
| Preconditions | Window normalized, `PosValid = true`, no active fault, supply 13.5 V, door closed. |
| Trigger | Occupant holds the local switch up for 500 ms (illustrative), releases; then BCM sends a valid `DDM_WinCmd` down for 200 ms. |
| Expected Behavior | Window moves up while the switch is held and stops within 50 ms (illustrative) after release; the BCM down command moves the window down and stops when the command ends; `DDM_WinStatus` reports position and direction with valid E2E in each 20 ms frame. |
| Fault Injection | BCM sends a down command with a conflicting up bit and a corrupted E2E CRC. |
| Recovery | Both invalid frames are rejected, the window state is unchanged, reject counters increment, and the next valid command is executed normally. |
| Linked Requirements | REQ-DDM-WIN-001, REQ-DDM-WIN-002, REQ-DDM-WIN-022 |

#### SCN-DDM-WIN-002: One-touch auto-down

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-002 |
| Title | One-touch auto-down |
| Preconditions | Window fully closed, `PosValid = true`, no active fault, supply 13.5 V. |
| Trigger | Short press (below 300 ms, illustrative) of the local window down switch or an `AutoMode = 1`, `WinDir = DOWN` command. |
| Expected Behavior | Window opens fully without holding the switch, stops at the learned lower stop within 50 ms (illustrative) of the stop signature, all outputs switch off and `DDM_WinStatus` reports `Moving = 0` and `PosCount = 0` (lower stop reference). |
| Fault Injection | A stop command is received (or the same switch is pressed up) 200 ms before the lower stop. |
| Recovery | The drive stops or reverses within 50 ms (illustrative) of the new valid command and the state follows the new request. |
| Linked Requirements | REQ-DDM-WIN-003 |

#### SCN-DDM-WIN-003: One-touch auto-up nominal

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-003 |
| Title | One-touch auto-up nominal without obstacle |
| Preconditions | Window fully open, `PosValid = true`, anti-pinch self-test passed, supply 13.5 V, ambient 23 degC. |
| Trigger | One-touch up request from the local switch (short press) with the path clear. |
| Expected Behavior | Window closes fully without holding the switch; no pinch hazard is declared; the upper end stop is confirmed by Hall no-edge plus current rise at reduced torque; `DDM_WinStatus` reports `Moving = 0`, `PosValid = true` and the learned upper-stop count. |
| Fault Injection | Anti-pinch self-test fails at wake-up (current-sense offset out of range). |
| Recovery | Auto-up stays inhibited, the first one-touch up request is refused and reported as fault, manual operation remains available, fault event is sent to `SWC-DDM-DIAG`. |
| Linked Requirements | REQ-DDM-WIN-004, REQ-DDM-WIN-020 |

#### SCN-DDM-WIN-004: Anti-pinch obstacle stop and reversal

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-004 |
| Title | Anti-pinch obstacle stop and reversal |
| Preconditions | Window closing under one-touch auto-up (or global close), `PosValid = true`, anti-pinch armed, supply 13.5 V, ambient 23 degC. |
| Trigger | A test rod or obstacle (rigid cylindrical rod 60 mm to 100 mm compliant with FMVSS 118 S7 test procedure, or a soft obstacle) enters the closing path. |
| Expected Behavior | Within 100 ms of hazard detection (design target 50 ms, illustrative; release travel starts inside the 300 ms illustrative budget) the up drive stops and the down drive starts; the window reopens to at least the position at closing initiation, at least 125 mm more open than at reversal (FMVSS 118 S5.2) or at least 50 mm more open where UNECE R21 5.8.3.1.2 applies; `AntiPinchEvent = 1` and the new position are reported in `DDM_WinStatus`; the squeezing force on the test rod stays below 100 N. |
| Fault Injection | Rod is moved from the bottom to near the top of travel and tests are repeated at low supply (9 V, illustrative) and cold ambient (-10 degC, illustrative). |
| Recovery | Every test point must trigger reversal within the force limit; a missed reversal at any point fails the test and blocks release until the threshold/calibration is corrected and the compliance test is repeated. |
| Linked Requirements | REQ-DDM-WIN-005, REQ-DDM-WIN-006, REQ-DDM-WIN-021 |

#### SCN-DDM-WIN-005: Anti-pinch force boundary with cold seal and low voltage

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-005 |
| Title | Anti-pinch force boundary with cold seal and low voltage |
| Preconditions | Window normalized, learned stops valid; cold-soaked vehicle at -10 degC (illustrative) and supply at 9.5 V (illustrative); new or stiff door seal. |
| Trigger | One-touch auto-up with no obstacle (false-reversal check), then the same test with a soft obstacle (force-limit check). |
| Expected Behavior | Without obstacle the window closes normally (or reverses at most at the very top where the seal load is expected) without exceeding 100 N at any point; with the soft obstacle the reversal occurs before the squeezing force reaches 100 N. Threshold adaptation stays inside calibrated limits. |
| Fault Injection | Window seal is aged/soaked with water and ambient temperature is varied between -20 degC and +70 degC (illustrative). |
| Recovery | If the calibration cannot satisfy both no-false-reversal and 100 N limit across the envelope, the auto-up feature is disabled for that operating point (manual only) and the calibration is reworked and re-tested. |
| Linked Requirements | REQ-DDM-WIN-005, REQ-DDM-WIN-007, REQ-DDM-WIN-021 |

#### SCN-DDM-WIN-006: Hall or current sensing fault and degraded mode

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-006 |
| Title | Hall or current sensing fault and degraded mode |
| Preconditions | Window moving up under auto-up, anti-pinch armed. |
| Trigger | Hall sensor signal is lost (open circuit) or the current-sense signal becomes implausible (stuck at rail). |
| Expected Behavior | The SWC stops the motor within 50 ms (illustrative), enters `Fault`/`Degraded`, sets `PosValid` or anti-pinch availability false in `DDM_WinStatus`, inhibits auto-up, sends a fault event to `SWC-DDM-DIAG`, and permits only the degraded closing behaviour confirmed with homologation. |
| Fault Injection | Current-sense offset drifts below the self-test threshold after 2 s of motion; Hall pulses become intermittent. |
| Recovery | Auto-up remains inhibited until the fault is healed (absent for 500 ms, illustrative), the self-test passes again and a complete position learn routine succeeds. |
| Linked Requirements | REQ-DDM-WIN-008, REQ-DDM-WIN-010, REQ-DDM-WIN-017, REQ-DDM-WIN-018, REQ-DDM-WIN-020 |

#### SCN-DDM-WIN-007: Position normalization after battery disconnect

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-007 |
| Title | Position normalization after battery disconnect |
| Preconditions | Battery was disconnected and reconnected; DDM woke up with `PosValid = false`. |
| Trigger | Occupant presses one-touch up at the driver switch. |
| Expected Behavior | Auto-up is refused because `PosValid = false`; the SWC offers or accepts a learn routine (manual drive to both stops under reduced torque or a diagnostic 0x31 routine). After learned stops are stored in NVM, `PosValid = true` is reported and one-touch auto-up works again. |
| Fault Injection | Power is removed during the NVM write of the learned stops. |
| Recovery | On next wake the CRC-protected NVM block is invalid, `PosValid` stays false and the learn routine must be repeated; no auto-up is possible in the meantime. |
| Linked Requirements | REQ-DDM-WIN-009, REQ-DDM-WIN-010 |

#### SCN-DDM-WIN-008: Stall and thermal protection

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-008 |
| Title | Stall and thermal protection |
| Preconditions | Window moving up or down, motor initially at ambient temperature. |
| Trigger | Window is mechanically blocked (ice or jam) so Hall edges stop while current is high; repeated attempts are made within a short time. |
| Expected Behavior | The motor is switched off after the stall condition persists for 100 ms (illustrative); a stall event is flagged; `PosValid` is cleared if the stall is not at a learned end stop; repeated attempts raise the estimated winding/H-bridge temperature, reduce duty (`ThermalDerate = true`) and finally inhibit motion until cool-down. |
| Fault Injection | Current sense reads a falsely low current during a real stall (gain fault) while temperature estimation runs. |
| Recovery | The stall timeout (Hall no-edge) still stops the motor independently of current; the thermal model uses the last valid current and a conservative model, the fault event is reported and the function recovers after cool-down and fault healing. |
| Linked Requirements | REQ-DDM-WIN-011, REQ-DDM-WIN-012, REQ-DDM-WIN-017 |

#### SCN-DDM-WIN-009: Child lock active on rear window

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-009 |
| Title | Child lock active on rear window |
| Preconditions | Rear-window DDM instance, child lock active and valid (`IF-DDM-WIN-007`), vehicle stationary. |
| Trigger | Rear occupant presses or holds the local rear window switch; driver then issues a global close command. |
| Expected Behavior | Rear local switch commands are ignored and the window does not move; the blocked command is reflected in status data. The global close command from the BCM is executed with anti-pinch active (per variant coding). |
| Fault Injection | Child-lock signal becomes invalid (timeout) while the local switch is pressed. |
| Recovery | An invalid child-lock signal is treated as "child lock active" (fail-safe) for rear local switches; the window stays blocked locally until the signal is valid again; driver/global commands are unaffected. |
| Linked Requirements | REQ-DDM-WIN-013 |

#### SCN-DDM-WIN-010: Low voltage or sleep transition during auto-up

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-010 |
| Title | Low voltage or sleep transition during auto-up |
| Preconditions | Window closing under auto-up, `PosValid = true`. |
| Trigger | Supply drops from 13.5 V to 7.5 V (cold crank, illustrative) or the BCM requests sleep while the window is still moving. |
| Expected Behavior | The active drive stops within 50 ms (illustrative), all H-bridge outputs are off, `PosValid` is kept if the stop was controlled with valid Hall edges, and no auto-up is accepted while supply is below 9 V (illustrative). After supply is valid for 200 ms (illustrative) and after wake-up, normal operation resumes only on a new valid command. |
| Fault Injection | Supply drops to 5 V and rises back quickly (brown-out) without a clean reset; Hall state is sampled across the event. |
| Recovery | After reset/wake the SWC reads the NVM position flag and Hall idle state; if the position is not verifiable it sets `PosValid = false` and requires the learn routine. |
| Linked Requirements | REQ-DDM-WIN-014, REQ-DDM-WIN-015 |

#### SCN-DDM-WIN-011: Lost command timeout during global close

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-011 |
| Title | Lost command timeout during global close |
| Preconditions | Global close requested by BCM, window closing under auto-up, anti-pinch armed, LIN schedule active (20 ms frame cycle, illustrative). |
| Trigger | LIN communication from the BCM is interrupted (wire short, gateway reset) while the window is moving; no E2E-valid `DDM_WinCmd` arrives for 300 ms (illustrative, aligned with `REQ-BODY-WIN-009`). |
| Expected Behavior | After 300 ms (illustrative) without an E2E-valid `DDM_WinCmd`, the SWC stops the one-touch/global-close drive within 50 ms (illustrative), holds the window at the current position, reports `Moving = 0` and notifies `SWC-DDM-DIAG`; local manual operation with local anti-pinch remains available. No further LIN motion occurs until a fresh valid command arrives. |
| Fault Injection | A stale `DDM_WinCmd` frame with a repeated alive counter continues to be sent by a faulty node after the timeout. |
| Recovery | The repeated counter is rejected; the window stays stopped; after three consecutive fresh valid frames the BCM can restart the global close. |
| Linked Requirements | REQ-DDM-WIN-001, REQ-DDM-WIN-016 |

#### SCN-DDM-WIN-012: Global close from BCM with anti-pinch active

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-012 |
| Title | Global close from BCM with anti-pinch active |
| Preconditions | Vehicle locked/armed state per BCM policy, key-fob global close request authenticated by the BCM, window normalized, anti-pinch armed. |
| Trigger | BCM sends `DDM_WinCmd` with `GlobalClose = 1`; an obstacle is placed in the window path during closing. |
| Expected Behavior | The window closes under the same anti-pinch supervision as a local auto-up; when the obstacle is detected the window stops and reverses per `REQ-DDM-WIN-006` and `AntiPinchEvent = 1` is reported to the BCM, which stops the global close sequence. |
| Fault Injection | Global close frame arrives while `PosValid = false` (after battery disconnect). |
| Recovery | The request is refused, the window does not close and `DDM_WinStatus` reports `PosValid = false` to the BCM; the BCM shall not report global close success. |
| Linked Requirements | REQ-DDM-WIN-004, REQ-DDM-WIN-006, REQ-DDM-WIN-019, REQ-DDM-WIN-022 |

#### SCN-DDM-WIN-013: Ventilation and partial-open position

| Field | Value |
|---|---|
| Scenario ID | SCN-DDM-WIN-013 |
| Title | Ventilation and partial-open position |
| Preconditions | Window fully closed and normalized, `PosValid = true`, anti-pinch armed, no active fault, supply 13.5 V. |
| Trigger | Driver requests ventilation/partial-open from the local switch, or the BCM routes a global-open/HMI ventilation request while the vehicle is stationary or in a permitted power mode. |
| Expected Behavior | The window moves from the closed position to the calibrated partial-open target (for example 20 mm to 50 mm opening, illustrative) with anti-pinch supervision active during any closing correction, stops within the position tolerance, keeps `PosValid = true` and reports the reached position in `DDM_WinStatus`. |
| Fault Injection | A Hall edge fault occurs during the motion; then a ventilation request is sent while supply is 8 V (illustrative). |
| Recovery | On the Hall fault the motor stops within 50 ms, `PosValid = false` and `WinFault` are reported and auto-up is inhibited; the low-voltage request is refused with no motion until supply is valid for 200 ms and a new request is received. |
| Linked Requirements | REQ-DDM-WIN-001, REQ-DDM-WIN-005, REQ-DDM-WIN-009, REQ-DDM-WIN-022, REQ-DDM-WIN-023 |

## 7. Internal Data and Error Handling

**Key state variables:** `winState` (state machine state), `posCount` (Hall pulse count, `0` at learned lower stop or reference stop - fixed at lower stop for this design), `learnedUpperStop`, `posValid`, `movingDirection`, `lastValidCmdCounter`, `lastValidCmdTimestamp`, `childLockActive`, `hallLastEdgeTime`, `currentFiltered`, `rippleMetric`, `pinchThreshold` (per operating point), `antiPinchEvent`, `antiPinchAvailability`, `thermalEnergy` (I^2t accumulator), `thermalDerate`, `degradedMode`, `nvmPosBlock` (CRC-protected).

**Error detection and reaction table:**

| Fault / condition | Detection | Reaction | Recovery | DTC event |
|---|---|---|---|---|
| Missing Hall edges while driving | No edge for 100 ms (illustrative) | Stop motor within 50 ms, Hall fault, `PosValid = false` | Fault absent 500 ms, self-test and learn | Yes (candidate) |
| Hall speed impossible or direction mismatch | Speed bounds and quadrature check | Stop motor, Hall fault, inhibit auto-up | Self-test and learn | Yes (candidate) |
| Obstacle during closing | Speed drop plus ripple threshold (1 ms cycle) | Stop and reverse within 50 ms, reopen per FMVSS 118 S5.2, `AntiPinchEvent = 1` | Re-enable auto-up after reversal complete and no repeated events | No (event reported, not a fault) |
| Stall without pinch (ice/jam) | Hall no-edge plus high current for 100 ms | Outputs off, stall event, `PosValid = false` if not at learned stop | Cool-down, remove obstruction, learn if needed | Yes (candidate) |
| Motor overcurrent or short/open | Current threshold, H-bridge diagnostic feedback debounced 100 ms | Outputs off, fault event, auto-up inhibited | Fault absent 500 ms and self-test pass | Yes (candidate) |
| Thermal derate / inhibit | I^2t model above thresholds | Reduce duty, block auto-up, allow cool-down | Below recovery threshold | Yes (candidate if repeated) |
| Current sensing implausible | Self-test and running plausibility (rail/stuck/offset) | Stop drive, degraded mode, auto-up inhibited | Self-test pass and fault healed | Yes (candidate) |
| E2E CRC/counter/stale command | Command validation | Discard frame, increment reject counter | Next fresh valid frame | No |
| LIN command timeout 100 ms | `lastValidCmdTimestamp` age | Stop drive within 50 ms, hold position, notify DIAG | Three consecutive valid frames | Yes (U0140-type, via DIAG) |
| Supply < 9 V or > 16 V | ADC supply monitor | Stop drive safely, inhibit new starts, keep position if controlled | Valid supply for 200 ms | Yes (candidate, via DIAG) |
| NVM position block CRC error | NVM read at init/wake | `PosValid = false`, auto-up inhibited | Complete learn routine | Yes (candidate) |
| Anti-pinch self-test failure | ADC zero-drive plausibility, Hall idle level | `antiPinchAvailability = false`, auto-up inhibited, degraded mode | Self-test pass at next wake | Yes (candidate) |

## 8. Scheduling and Resource Notes

- **Task allocation (illustrative, Classic AUTOSAR):** 1 ms motor-control and anti-pinch runnable (PWM update, current sample, Hall edge processing, ripple metric; WCET budget 250 us on a 80 MHz class MCU); 10 ms command/state runnable (WCET budget 200 us); 20 ms communication runnable (`DDM_WinStatus` packing, E2E, WCET budget 300 us); 100 ms thermal/status runnable (WCET budget 100 us); Hall edge capture via input capture interrupt or DMA at each edge (ISR budget 5 us, illustrative). ISR-to-task communication uses lock-free counters.
- **ADC and DSP:** current is sampled at 10 kHz to 20 kHz (illustrative) for ripple detection; a hardware timer/ADC trigger keeps jitter below 1 us. Ripple filtering and speed computation are fixed-point to bound WCET; no floating point in the 1 ms task.
- **Stack/heap:** static allocation; no dynamic memory. Window state and tables are below 512 bytes (illustrative). Hall capture buffer is 16 to 32 entries (illustrative).
- **Memory protection:** anti-pinch tasks, variables and the PWM/ADC peripheral registers are placed in an ASIL B (illustrative) memory-protected partition; QM functions (child-lock gate, comfort auto-down) are isolated per `REQ-BODY-SYS-026`. Watchdog supervision is handled by the BSW watchdog manager with alive supervision of the 1 ms and 10 ms tasks.
- **Timing budget:** command reception on LIN to motor reaction is bounded by the LIN schedule cycle (20 ms illustrative) plus task latency (1 ms), which is within the 100 ms command timeout and the 2 s global-close window.

## 9. Verification

- **Unit tests:** Hall edge counting and speed computation, debounce and one-touch detection, ripple metric with recorded current traces, threshold adaptation limits, state machine transitions, thermal model integration, NVM learn/unlearn logic, E2E command validation, child-lock gating.
- **SIL tests:** replay of recorded real motor-current and Hall signals with injected obstacles, false-reversal scenarios (cold seal, low voltage), fault injection in the sensing chain (stuck current, missing Hall edges), structural coverage per ISO 26262-6 for ASIL B illustrative claims (confirm with the safety plan).
- **HIL tests:** window motor test bench with programmable load, obstacle test rod fixture, force measurement, supply sweep 6 V to 16 V, thermal chamber -20 degC to +70 degC (illustrative), battery disconnect/normalization tests, sleep/wake current and position retention, DTC and routine tests with `SWC-DDM-DIAG`.
- **Compliance tests:** FMVSS No. 118 S5.1/S5.2/S7 obstacle tests with test rods (60 mm to 100 mm as specified by the regulation) at multiple positions, warm and cold, over the supply range; UN R21 paragraph 5.8 equivalent tests for UN markets. Record force, reversal position and reopening distance for every run. Cite: [49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118) and [UN R21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25.
- **Traceability to tests:** see [requirements-trace.md](../requirements-trace.md).

## 10. Traceability

| Upstream requirement | This SWC requirement | Scenario | Test |
|---|---|---|---|
| `REQ-BODY-WIN-001` One-touch up and down | REQ-DDM-WIN-002, REQ-DDM-WIN-003, REQ-DDM-WIN-001, REQ-DDM-WIN-022, REQ-DDM-WIN-023 | SCN-DDM-WIN-001, SCN-DDM-WIN-002, SCN-DDM-WIN-013 | UTP-DDM-WIN-002, ITP-DDM-WIN-002, HIL-DDM-WIN-002 |
| `REQ-BODY-WIN-002` Anti-pinch force limit and reversal (ASIL B) | REQ-DDM-WIN-004, REQ-DDM-WIN-005, REQ-DDM-WIN-006, REQ-DDM-WIN-007, REQ-DDM-WIN-018, REQ-DDM-WIN-019, REQ-DDM-WIN-020, REQ-DDM-WIN-021 | SCN-DDM-WIN-003, SCN-DDM-WIN-004, SCN-DDM-WIN-005, SCN-BODY-WIN-002 | UTP-DDM-WIN-001, ITP-DDM-WIN-001, HIL-DDM-WIN-004, COMP-DDM-WIN-001 |
| `REQ-BODY-WIN-003` Global close with anti-pinch and authenticated request | REQ-DDM-WIN-019, REQ-DDM-WIN-004, REQ-DDM-WIN-016 | SCN-DDM-WIN-012, SCN-DDM-WIN-011 | ITP-DDM-WIN-003, HIL-DDM-WIN-012 |
| `REQ-BODY-WIN-004` Ventilation and partial-open position | REQ-DDM-WIN-023 | SCN-DDM-WIN-013 | UTP-DDM-WIN-002, HIL-DDM-WIN-002, VEH-DDM-WIN-001 |
| `REQ-BODY-WIN-005` Child lock (window lockout) | REQ-DDM-WIN-013 | SCN-DDM-WIN-009 | ITP-DDM-WIN-004, VEH-DDM-WIN-002 |
| `REQ-BODY-WIN-006` Thermal protection | REQ-DDM-WIN-012, REQ-DDM-WIN-011 | SCN-DDM-WIN-008 | HIL-DDM-WIN-008, thermal chamber test |
| `REQ-BODY-WIN-007` Hall and motor circuit fault reaction (ASIL B) | REQ-DDM-WIN-008, REQ-DDM-WIN-010, REQ-DDM-WIN-017, REQ-DDM-WIN-018 | SCN-DDM-WIN-006, SCN-DDM-WIN-008 | HIL-DDM-WIN-006, DTC test through SWC-DDM-DIAG |
| `REQ-BODY-WIN-008` Diagnostics via UDS and DTC storage | REQ-DDM-WIN-017; REQ-DDM-DIAG-005, REQ-DDM-DIAG-015, REQ-DDM-DIAG-016, REQ-DDM-DIAG-017 | SCN-DDM-WIN-006, SCN-DDM-WIN-008, SCN-DDM-DIAG-003, SCN-DDM-DIAG-009 | HIL-DDM-WIN-006, HIL-DDM-DIAG-009 |
| `REQ-BODY-WIN-009` LIN switch and CAN coordination | REQ-DDM-WIN-001, REQ-DDM-WIN-016; REQ-DDM-DIAG-002 | SCN-DDM-WIN-001, SCN-DDM-WIN-011 | ITP-DDM-WIN-002, HIL-DDM-WIN-011 |
| `REQ-BODY-WIN-010` Low-voltage behaviour and normalization (ASIL A) | REQ-DDM-WIN-009, REQ-DDM-WIN-010, REQ-DDM-WIN-015 | SCN-DDM-WIN-007, SCN-DDM-WIN-010 | HIL-DDM-WIN-010, voltage sweep test |
| `StR-BODY-WIN-001`, `StR-BODY-WIN-002`, `StR-BODY-WIN-003`, `StR-BODY-WIN-004`, `StR-BODY-WIN-005` | REQ-DDM-WIN-004 to -012, -013, -014, -019, -023 | SCN-DDM-WIN-001 to SCN-DDM-WIN-013 | See [requirements-trace.md](../requirements-trace.md) |
| `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | REQ-DDM-WIN-001, REQ-DDM-WIN-008, REQ-DDM-WIN-009, REQ-DDM-WIN-014, REQ-DDM-WIN-015, REQ-DDM-WIN-016, REQ-DDM-WIN-017, REQ-DDM-WIN-018 | SCN-DDM-WIN-006, SCN-DDM-WIN-007, SCN-DDM-WIN-010, SCN-DDM-WIN-011 | ITP-DDM-WIN-005, HIL-DDM-WIN-006, HIL-DDM-WIN-010 |
| `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` | All requirements above | SCN-DDM-WIN-001 to SCN-DDM-WIN-013 | See [requirements-trace.md](../requirements-trace.md) |

## 11. References

- [49 CFR 571.118 - FMVSS No. 118, Power-operated window, partition, and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) - S5.1 100 N limit and stop-and-reverse requirement, S5.2 reopening distance, S7 test procedures (normative); accessed 2026-12-25.
- [UN Regulation No. 21 (consolidated, amendment 4)](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - paragraph 5.8 power-window anti-pinch force limit (normative, per body stakeholder needs); accessed 2026-12-25.
- [Microchip application note doc7559 - anti-pinch window control](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) - motor current ripple anti-pinch approach (vendor application note); accessed 2026-12-25.
- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - LIN framing, schedule and diagnostic frames (normative specification); accessed 2026-12-25.
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) and [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - platform and E2E concepts; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - functional safety vocabulary and ASIL context; accessed 2026-12-25.
- [Window control function page](../../../book/02-domains/body/03-functions/window-control.md) - `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` and `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` (authoritative upstream); accessed 2026-12-25.
- [Body requirements catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) and [body traceability overview](../../../book/02-domains/body/04-requirements/traceability.md) - `REQ-BODY-WIN-*` ownership and `SCN-BODY-WIN-*` block; accessed 2026-12-25.
- [Body diagnostics page](../../../book/02-domains/body/07-diagnostics/README.md), [DTC catalogue](../../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) and [body interfaces matrix](../../../book/02-domains/body/06-interfaces/interface-matrix.md) - illustrative DTCs (`B0A10`, `B0C10`, `B0F01`, `B0B02`, `B0E01`) and interface context; accessed 2026-12-25.
- Problem patterns [`PP-BODY-003`](../../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) (anti-pinch false reversal) and [`PP-BODY-006`](../../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md) (LIN sleep current); accessed 2026-12-25.
- Related feature specification: [specs/003-anti-pinch-window/v-model/requirements.md](../../../specs/003-anti-pinch-window/v-model/requirements.md) (anti-pinch feature, V-model artifacts present); accessed 2026-12-25.
- Related body pages: [body interfaces README](../../../book/02-domains/body/06-interfaces/README.md), [body diagnostics README](../../../book/02-domains/body/07-diagnostics/README.md), [access-and-security.md](../../../book/02-domains/body/03-functions/access-and-security.md).
