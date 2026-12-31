# SWC-SEAT-POS: Seat Position Control

**ECU:** ECU-BODY-SEAT  
**SWC ID:** SWC-SEAT-POS  
**Folder:** `ecus/seat-module/swcs/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

**Related pages:** [ECU-BODY-SEAT README](../README.md), [Software Architecture](../architecture.md), [Working Concept](../working-concept.md), [Requirements Traceability](../requirements-trace.md), [SWC-SEAT-MEM](SWC-SEAT-MEM.md), [SWC-SEAT-HVAC](SWC-SEAT-HVAC.md), [SWC-SEAT-OCC](SWC-SEAT-OCC.md), [Seat Position, Memory and Comfort Control](../../../book/02-domains/body/03-functions/seat-comfort.md), [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md).

## 1. Purpose and Responsibilities

`SWC-SEAT-POS` executes all powered seat movement on ECU-BODY-SEAT. It scans and debounces local seat switches, validates manual jog and automatic target requests received through the BCM over LIN, arbitrates requests, drives one 12 V H-bridge per adjustment axis with PWM current control, counts Hall pulses for position, learns end stops, detects stall/over-current and obstacle conditions, and enforces anti-pinch reversal during automatic motion. It is the single software authority for motor output and reports axis position/fault state to `SWC-SEAT-MEM` and the BCM. It runs on an AUTOSAR Classic LIN-slave seat module ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25) and implements the motion requirements `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-003`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-011`, `REQ-BODY-SEAT-015`, `REQ-BODY-SEAT-016`, `REQ-BODY-SEAT-022` and `REQ-BODY-SEAT-025`.

**In scope**

- Local seat/memory/comfort switch input ownership for adjustment switches (8-bit direction vector: fore/aft, height, recline, cushion tilt, lumbar inflate/deflate and spare), hardware debounce and stuck-switch detection.
- Command validation and arbitration: manual local switch and LIN jog have defined precedence; automatic target motion is accepted only from `SWC-SEAT-MEM` (`IF-SEAT-MEM-005`) when inhibit flags are clear.
- H-bridge PWM/direction/enable control, soft start/stop, dead-time insertion, per-axis current sensing, adaptive current limits (supply-voltage and motor thermal-state dependent), hardware over-current/thermal shutdown supervision.
- Hall pulse capture and signed position counting; end-stop detection and learned soft/hard limits; stall/no-pulse and implausible-pulse detection; anti-pinch stop and reversal during automatic motion; lumbar drive with 15 s timeout (illustrative).
- Safe-state control: all outputs off on sleep, reset, watchdog, supply out of range or fault; diagnostic actuator override interlock and DTC event reporting.

**Out of scope**

- Memory slot storage, recall sequencing, easy-entry/exit orchestration, NVM CRC/A-B persistence and vehicle-state/recall inhibit logic (`SWC-SEAT-MEM`).
- Heater, ventilation fan and massage control (`SWC-SEAT-HVAC`); occupant classification (`SWC-SEAT-OCC`); LIN master scheduling, body CAN FD and power-mode derivation (BCM).
- Restraint decisions and certified occupant classification.

**Safety relevance (illustrative).** Unintended, runaway or obstructed seat motion can entrap occupants or displace the driver. The motion path is provisionally ASIL B for anti-pinch, position feedback/stall and safety stop; ASIL A for automatic target execution, LIN-loss safe stop and supply supervision; QM for switch debounce, lumbar and diagnostic override handling, pending the seat HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25). Safe state is all H-bridges de-energised and automatic motion inhibited.

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-POS-001` | `SeatSw`: per-axis direction switch vector (8 bits) | Local seat switch panel via DIO/IoHwAb | 5 ms scan, debounce 20-50 ms (illustrative) | Active-low with pull-up; debounce in software; stuck input > 30 s ignored (illustrative) |
| `IF-SEAT-POS-002` | `SeatPosCmd`: LIN Rx frame with message counter, checksum, source, axis/direction or target mode, enable/inhibit bits | BCM (LIN master) via LinIf/Com | Event or 50 ms cyclic (illustrative) | 200 ms timeout; stale/duplicate/invalid counter rejected; out-of-range/conflicting axis request rejected |
| `IF-SEAT-POS-004` | `HallPulse`: per-axis Hall pulse edge | Motor-mounted Hall sensors via timer/GPIO capture (CDD) | Edge interrupt, pulse-loss window 200 ms; stop within 100 ms after detection (illustrative) | One pulse train per axis; direction inferred from H-bridge polarity; pulse-rate plausibility checked |
| `IF-SEAT-POS-005` | `MotorCurrent`: per-axis H-bridge current-sense ADC | H-bridge drivers via ADC/IoHwAb | 10 ms control loop | Filtered; compared with adaptive current limit; open-load/stall evaluation |
| `IF-SEAT-POS-006` | `SupplyMon`: filtered KL30 voltage and board temperature | SBC/ADC via IoHwAb | 10 ms | Operating window 9-16 V ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25); stop below about 9 V, recover above 9.5 V (illustrative) |
| `IF-SEAT-MEM-005` | `TargetMoveReq`: target vector (signed counts per axis), move profile, request ID, abort | SWC-SEAT-MEM over RTE | Event; acknowledge via `IF-SEAT-POS-007`; 50 ms ack expectation (illustrative) | Accepted only when idle, no manual request active, vehicle-state inhibit clear and target within learned limits |
| `IF-SEAT-POS-009` | `DiagActuatorReq`: UDS 0x2F/0x31 request with session, security-access and stationary flags | Dcm over RTE | Event; time-limited 5 s (illustrative) | Only in extended session with SecurityAccess 0x27/0x29; all motion limits/anti-pinch remain active; abort on session drop |
| Hardware fault input | `DriverFault`: H-bridge over-current/thermal/desaturation flag | H-bridge drivers via DIO | Event/10 ms poll | Active fault disables affected axis within one control cycle and sets DTC |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `IF-SEAT-POS-005` | `MotorDrive`: per-axis PWM duty/direction/enable and hardware brake/enable | H-bridge drivers via Pwm/Dio | 10 ms control; PWM 20-25 kHz (illustrative) | Safe default: all enables off, PWM 0; dead time inserted on direction change |
| `IF-SEAT-POS-007` | `AxisStateFeedback`: per-axis signed position counts, moving/idle/blocked, target-reached, limit-learned, fault flags | SWC-SEAT-MEM over RTE | 10 ms and event | Stale if not refreshed for 100 ms (illustrative); sequence counter for consistency |
| `IF-SEAT-POS-003` | `SeatPosStatus`: LIN Tx frame with per-axis position, motion state, normalisation flags, active fault index, supply state, message counter | BCM via Com/LinIf | 50 ms or on change (illustrative) | First frame within 100 ms after wake target; stale default reported before validation |
| `IF-SEAT-POS-008` | `MotionDtcEvent`: DTC ID, enable condition, snapshot data | Dem over RTE | Event | DTCs `B1B01`-`B1B05` (illustrative); snapshot at fault; healing per Dem configuration |
| Safe-state control | `SafeState`: all driver enables off | CDD/IoHwAb | On sleep, reset, watchdog, supply/fault event | Hardware pull-downs keep outputs off even if MCU hangs; asserted before sleep/reset |

## 3. Internal Behaviour and State Machine

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Idle: self-test pass and limits loaded
    Init --> Fault: self-test fail or NVM limits invalid
    Idle --> Learning: normalisation request or end-stop hold
    Learning --> Idle: limits stored
    Learning --> Fault: timeout or Hall fault
    Idle --> ManualMove: debounced switch or valid jog
    Idle --> AutoMove: TargetMoveReq and inhibit clear
    ManualMove --> Idle: switch released or request timeout
    ManualMove --> Fault: stall or overcurrent or Hall loss
    AutoMove --> Idle: target reached within tolerance
    AutoMove --> Reversing: obstacle or stall detected
    Reversing --> Blocked: reversal complete
    Blocked --> Idle: manual released or new explicit request
    AutoMove --> Idle: abort or inhibit condition
    AutoMove --> Fault: Hall loss or movement timeout
    Idle --> Fault: supply out of range or driver fault
    Fault --> Init: reset or retest and fault cleared
```

**Behavioural rules**

1. **Switch scan and debounce:** local adjustment inputs are sampled every 5 ms and accepted only after 20-50 ms stable state (illustrative); a held input longer than 30 s (illustrative) is treated as stuck and ignored until released. Conflicting directions on the same axis are rejected; at most the configured number of axes (default 2, configurable 1-3, illustrative) move simultaneously.
2. **Arbitration and precedence:** a valid manual switch or LIN jog request has priority over automatic motion and immediately aborts `AutoMove`; `TargetMoveReq` is accepted only from `SWC-SEAT-MEM` when `Idle`, no manual input is active and the MEM-provided inhibit/vehicle-state check is clear. Manual release or command timeout stops the relevant axis; LIN command loss stops all motion within 100 ms (illustrative).
3. **Current control:** each axis starts with a soft-start duty ramp limited by the adaptive current limit; the limit is scaled by supply voltage (9-16 V) and a motor thermal `I^2t` state (illustrative parameters) to bound inrush and stall torque. Current is sampled in the 10 ms loop; over-current above the limit for 100 ms (illustrative), driver fault, or short detection forces the H-bridge off within 50 ms (illustrative).
4. **Hall position and end stops:** each pulse edge increments/decrements a signed count per axis according to commanded direction. The axis stops at a learned soft limit or when a hard-stop signature (current rise plus pulse-rate drop) is detected; limits are reported to `SWC-SEAT-MEM` for NVM storage. Missing pulses while enabled for 200-300 ms or an implausible pulse rate stops the axis and sets `B1B02-31`/`B1B02-29`.
5. **Stall and anti-pinch:** during automatic movement, a joint criterion of current rise and Hall pulse slowdown triggers `Reversing`: stop within 100 ms, reverse up to 20 mm or 2 s (illustrative, aligned with `REQ-BODY-SEAT-016`), then `Blocked` until a new explicit request. Manual held-switch obstruction stops the affected axis on stall/over-current without automatic reversal by default (configurable; `REQ-BODY-SEAT-010`).
6. **Target tolerance and timeout:** automatic moves stop when within +/-5 Hall counts (illustrative) of target; a per-axis timeout (15 s illustrative, configurable) or abort from MEM stops all moving axes; target outside learned limits is rejected before motion.
7. **Safe state:** on sleep, reset, watchdog, supply outside 9-16 V (stop below about 9 V, recover above 9.5 V illustrative), any `Fault` state, or diagnostic session drop, all motor enables are de-asserted, PWM duty is 0 and direction pins are parked in the hardware-safe combination; a new explicit valid request is required to move again.

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    actor DRV as Driver
    participant SW as Local switch panel
    participant POS as SWC-SEAT-POS
    participant HBR as H-bridge and motor
    participant HALL as Hall sensor
    participant MEM as SWC-SEAT-MEM
    participant BCM as BCM LIN master

    DRV->>SW: Hold fore-aft switch
    SW->>POS: Debounced switch state via IF-SEAT-POS-001
    POS->>POS: Arbitrate request and validate supply
    POS->>HBR: Enable PWM direction and current limit
    HBR-->>HALL: Motor rotation produces pulses
    HALL-->>POS: Pulse edges via IF-SEAT-POS-004
    POS->>POS: Update signed position and monitor current
    POS->>MEM: AxisStateFeedback via IF-SEAT-POS-007
    POS->>BCM: SeatPosStatus frame via IF-SEAT-POS-003
    DRV->>SW: Release switch
    SW->>POS: Switch released
    POS->>HBR: Disable output within 100 ms
    POS->>BCM: Stopped status

    alt Stall or Hall loss while enabled
        POS->>HBR: Disable output and latch fault
        POS->>BCM: Fault status and DTC B1B01 or B1B02
        POS->>MEM: Fault and inhibit automatic recall
    else Obstacle during automatic target move
        POS->>HBR: Stop and reverse up to 20 mm or 2 s
        POS->>MEM: Abort recall and block direction
        POS->>BCM: Obstacle reported
    end
```

## 5. Use Cases

| Use Case | Name | Trigger | Postcondition |
|---|---|---|---|
| `UC-SEAT-POS-001` | Manual multi-axis and lumbar adjustment | Driver operates local seat switch or valid LIN jog request | Selected axis moves under current/stall limits and stops on release, limit or fault |
| `UC-SEAT-POS-002` | End-stop learning and position normalisation | Driver/service holds switch at hard stop or runs normalisation routine | Learned soft/hard limits and position reference stored via SWC-SEAT-MEM |
| `UC-SEAT-POS-003` | Automatic target move with anti-pinch | `SWC-SEAT-MEM` sends `TargetMoveReq` for recall or easy entry | Axis moves to target within tolerance or stops/reverses on obstacle and reports status |
| `UC-SEAT-POS-004` | Secured diagnostic actuator test | Tester requests 0x2F/0x31 in extended session with security access and vehicle stationary | Time-limited motor command or routine executes with all motion safety limits active |

### UC-SEAT-POS-001: Manual multi-axis and lumbar adjustment

- **Actor(s):** Driver (primary); local switch panel, H-bridge drivers, Hall sensors, BCM/HMI (supporting).
- **Goal:** Move the selected seat axis or lumbar support in the requested direction smoothly and stop safely on release or obstruction.
- **Preconditions:** ECU powered in RUN/ACC, self-test passed, limits known, no recall/easy-entry automatic motion active or automatic motion is cancelled.
- **Trigger:** Debounced local switch input (`IF-SEAT-POS-001`) or valid LIN jog request (`IF-SEAT-POS-002`).
- **Main Success Scenario:** 1. POS scans and debounces the input. 2. POS validates supply, axis availability, limits and arbitration. 3. POS enables the requested H-bridge with soft-start and adaptive current limit. 4. Hall pulses update position. 5. On release the axis stops within 100 ms (illustrative), status is reported to MEM/BCM and position is saved via MEM at move end.
- **Alternative Scenarios:** **A1 - Multiple axes requested:** at most the configured simultaneous-axis limit moves; excess requests are rejected or queued per arbitration and reported as constrained. **A2 - Lumbar request:** lumbar output drives until limit, release or 15 s timeout (illustrative), then holds position unpowered.
- **Fault Scenarios:** **F1 - Hall pulse loss:** stop affected axis within 100 ms, DTC `B1B02-31`, report inhibit to MEM. **F2 - Over-current/short:** hardware/software shut-off within 50 ms, DTC `B1B01-11`. **F3 - LIN loss:** local manual motion may continue if switch is held and supply valid; automatic/remote commands inhibited and DTC `B1B04-87`.
- **Postconditions:** Success - axis at requested position, outputs off on release, status current. Failure/degraded - affected axis off and inhibited, DTC stored, other axes usable if valid.
- **Linked requirements and scenarios:** `REQ-SEAT-POS-001`, `-002`, `-003`, `-004`, `-012`, `-015`; `SCN-SEAT-POS-001`, `SCN-SEAT-POS-008`, `SCN-SEAT-POS-009`; body `REQ-BODY-SEAT-001`, `-011`, `-022`; `SCN-BODY-SEAT-001`.
- **Notes:** MANUAL motion is commanded by the driver; anti-pinch reversal applies to automatic motion. Lumbar variant may be pump/valve or motor; both use the same timeout/stall logic.

### UC-SEAT-POS-002: End-stop learning and position normalisation

- **Actor(s):** Driver or service technician (primary); seat module, Hall sensors and H-bridge drivers (supporting).
- **Goal:** Re-establish a trustworthy position reference and learned soft/hard limits after service, NVM loss or normalisation request.
- **Preconditions:** Vehicle stationary in Park, no automatic motion active, supply 9-16 V.
- **Trigger:** Driver holds the axis switch at the hard stop (illustrative ~1 s) or tester runs the secured normalisation routine (`IF-SEAT-POS-009`).
- **Main Success Scenario:** 1. POS moves/observes the axis at low duty toward the hard stop. 2. Current rise plus pulse-rate drop identifies the physical stop. 3. POS records the reference count and soft-stop offset. 4. Limits/reference are sent to MEM for NVM storage. 5. POS returns to Idle and reports normalisation complete.
- **Alternative Scenarios:** **A1 - Soft-stop clamp:** during normal movement the axis stops at the learned soft limit before the hard stop. **A2 - Learning already valid:** normalisation request is ignored or acknowledged without movement when limits are already valid and position is trusted.
- **Fault Scenarios:** **F1 - Learning timeout:** no stop detected within the configured travel/time limit (illustrative 20 s) -> stop, fault, DTC `B1B02-29`. **F2 - NVM write fails:** limits valid in RAM but persistence fails -> DTC `B1B10-49` via MEM, normalisation required after next power cycle.
- **Postconditions:** Success - valid limits/reference stored, automatic recall permitted. Failure/degraded - axis off, normalisation incomplete, automatic motion inhibited.
- **Linked requirements and scenarios:** `REQ-SEAT-POS-004`, `-005`, `-007`, `-008`, `-015`; `SCN-SEAT-POS-002`; body `REQ-BODY-SEAT-002`; `SCN-BODY-SEAT-002`.
- **Notes:** Hard/soft stop practice is documented in BMW and Lincoln service material in the deep dive; thresholds are calibration data.

### UC-SEAT-POS-003: Automatic target move with anti-pinch

- **Actor(s):** Driver (indirect), `SWC-SEAT-MEM` (requesting SWC), seat motors/Hall sensors (supporting).
- **Goal:** Move the seat automatically to a requested memory/easy-entry target, stopping and reversing safely on obstruction.
- **Preconditions:** Vehicle stationary in Park, vehicle-state valid, target within learned limits, no manual request active, no inhibit from MEM/OCC.
- **Trigger:** `TargetMoveReq` on `IF-SEAT-MEM-005`.
- **Main Success Scenario:** 1. POS acknowledges and validates the target/profile. 2. POS drives requested axes in the configured order respecting simultaneous-axis current limit. 3. POS monitors current and Hall feedback. 4. All axes reach target within +/-5 counts (illustrative) and stop; POS reports target reached. 5. MEM completes recall status and POS returns Idle.
- **Alternative Scenarios:** **A1 - Abort/inhibit:** MEM aborts or an inhibit appears (speed/gear invalid, manual switch) -> POS stops moving axes within 100 ms (illustrative), reports aborted. **A2 - Timeout:** axis exceeds 15 s (illustrative) -> stop axis, report fault, DTC `B1B03-49` or `B1B02-29` as applicable.
- **Fault Scenarios:** **F1 - Obstacle/anti-pinch:** current rise plus pulse slowdown -> stop within 100 ms, reverse up to 20 mm or 2 s (illustrative), block direction until explicit request, report to MEM/BCM. **F2 - Hall loss:** stop all moving axes, fault, DTC `B1B02-31`, inhibit recall until normalised.
- **Postconditions:** Success - all targets reached and reported. Failure/degraded - motion stopped/reversed, direction blocked, recall inhibited, DTC as applicable.
- **Linked requirements and scenarios:** `REQ-SEAT-POS-002`, `-003`, `-006`, `-007`, `-009`, `-011`, `-015`; `SCN-SEAT-POS-005`; body `REQ-BODY-SEAT-003`, `-005`, `-013`, `-016`; `SCN-BODY-SEAT-003`, `-016`.
- **Notes:** Anti-pinch reversal parameters must be calibrated against the mechanism; vendor modules advertise proprietary anti-pinch and ASIL B critical motion (deep dive).

### UC-SEAT-POS-004: Secured diagnostic actuator test

- **Actor(s):** Service technician/tester (primary); Dcm, BCM/gateway (supporting).
- **Goal:** Command a seat motor for diagnostics or service with security, session and stationary controls enforced.
- **Preconditions:** Extended diagnostic session active, SecurityAccess 0x27 or 0x29 passed, vehicle stationary in Park, supply 9-16 V, no active motion fault.
- **Trigger:** Valid UDS 0x2F InputOutputControlByIdentifier or 0x31 RoutineControl request on `IF-SEAT-POS-009`.
- **Main Success Scenario:** 1. POS validates session/security/stationary context. 2. POS accepts a time-limited command (5 s illustrative) or routine. 3. Motion executes through the normal H-bridge/current/Hall path with all limits and anti-pinch active. 4. Control returns to ECU software and outputs off at timeout or tester release.
- **Alternative Scenarios:** **A1 - Routine normalisation:** 0x31 starts end-stop learning (see UC-SEAT-POS-002) and returns routine status. **A2 - Rejected request:** missing security, wrong session, vehicle moving or speed/gear invalid -> negative response, no output change, rejected attempt logged.
- **Fault Scenarios:** **F1 - Session/diagnostic timeout:** POS immediately de-energises outputs and returns control. **F2 - Motion safety fault during test:** same stall/anti-pinch/Hall reactions as normal operation, test aborted, DTC stored.
- **Postconditions:** Success - requested test completed, outputs back under ECU control. Failure - no actuation or safe stop, negative response/log entry, DTC as applicable.
- **Linked requirements and scenarios:** `REQ-SEAT-POS-007`, `-009`, `-016`, `-017`; `SCN-SEAT-POS-010`; body `REQ-BODY-SEAT-025`; `SCN-BODY-SEAT-020`.
- **Notes:** Diagnostic protection is QM in the deep dive but is security-relevant under ISO/SAE 21434.

### Scenarios

#### SCN-SEAT-POS-001: Normal manual fore-aft adjustment and release stop

- **Preconditions:** Vehicle stationary or moving with driver in control (manual adjustment permitted), ECU in RUN, self-test passed, limits loaded, no active automatic motion.
- **Trigger:** Driver presses and holds the fore-aft switch in the forward direction.
- **Expected Behavior:** Within 100 ms (illustrative) after debounce the H-bridge enables with soft-start and the axis moves within the learned limit; Hall counts update and status reports moving; on release the output de-energises and the axis stops within 100 ms (illustrative), status reports stopped, position saved at move end.
- **Fault Injection:** None (normal flow); in variants, Hall pulse noise injected for boundary sub-case.
- **Recovery:** N/A for normal flow; if noise causes plausibility stop, fault reaction per `SCN-SEAT-POS-003`.
- **Linked Requirements:** `REQ-SEAT-POS-001`, `REQ-SEAT-POS-002`, `REQ-SEAT-POS-003`, `REQ-SEAT-POS-004`.
- **Given/When/Then:** Given ECU-BODY-SEAT is in RUN and idle with valid limits, when the driver holds the fore-aft switch then releases it, then the seat moves in the requested direction under current limit and stops within 100 ms of release.

#### SCN-SEAT-POS-002: Boundary - end-stop learning and soft-stop clamp

- **Preconditions:** Vehicle stationary in Park, axis not normalised or service routine invoked, supply within 9-16 V, no active fault.
- **Trigger:** Driver holds the axis switch toward the physical end stop for about 1 s (illustrative) or a secured normalisation routine is started.
- **Expected Behavior:** POS detects the hard stop from current rise and pulse slowdown, stops the axis, records reference count and soft-stop offset, reports limits to MEM, and later movement stops at the learned soft stop before the physical end stop; normalisation complete is reported.
- **Fault Injection:** End-stop never detected (pulse train continues artificially beyond plausible range).
- **Recovery:** Stop axis, set DTC `B1B02-29`, report normalisation failed, keep automatic motion inhibited; retry learning after fault clears.
- **Linked Requirements:** `REQ-SEAT-POS-002`, `REQ-SEAT-POS-004`, `REQ-SEAT-POS-005`, `REQ-SEAT-POS-015`.
- **Given/When/Then:** Given an axis without valid learned limits, when the driver holds the switch at the hard stop and the motor stalls, then the module records the stop reference and limits and clamps subsequent travel at the soft stop.

#### SCN-SEAT-POS-003: Fault - Hall sensor loss during motor operation

- **Preconditions:** Manual or automatic axis movement active, motor enabled, supply valid.
- **Trigger:** Hall signal opens (or is disconnected/stuck) while the H-bridge is driving the motor.
- **Expected Behavior:** POS sees no pulses for the configured 200-300 ms window (illustrative), de-energises the motor within 100 ms of detection, stops the axis, sets DTC `B1B02-31`, reports fault/inhibit to MEM and BCM, and blocks automatic recall until normalisation.
- **Fault Injection:** Hall sensor open circuit or stuck-low during movement.
- **Recovery:** Stop affected axis, DTC stored with snapshot (position, current, Hall count, supply); after 3 fault-free diagnostic cycles and successful normalisation, automatic movement is re-enabled.
- **Linked Requirements:** `REQ-SEAT-POS-004`, `REQ-SEAT-POS-006`, `REQ-SEAT-POS-015`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given the seat is moving with valid feedback, when Hall pulses disappear for 300 ms, then the motor is de-energised within 100 ms and DTC `B1B02-31` is stored.

#### SCN-SEAT-POS-004: Fault - motor over-current/short circuit

- **Preconditions:** Axis moving, H-bridge enabled, current sensing active.
- **Trigger:** Motor output shorted to ground/battery or motor stalled such that current exceeds the adaptive limit for 100 ms (illustrative).
- **Expected Behavior:** Hardware current limit and POS shut off the affected H-bridge within 50 ms, set DTC `B1B01-11` or `B1B03-49`, report axis fault and inhibit automatic motion on that axis; other axes remain available if their feedback/supply are valid.
- **Fault Injection:** H-bridge output short to ground or motor stall at end stop with no pulse loss.
- **Recovery:** Hardware and software output off; DTC snapshot includes current, duty, supply and board temperature; 3 good cycles and driver self-test pass required.
- **Linked Requirements:** `REQ-SEAT-POS-003`, `REQ-SEAT-POS-006`, `REQ-SEAT-POS-007`, `REQ-SEAT-POS-008`, `REQ-SEAT-POS-015`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given an axis is driving and current exceeds the calibrated limit, when the condition persists for 100 ms, then the H-bridge is disabled within 50 ms and a motor-circuit DTC is stored.

#### SCN-SEAT-POS-005: Fault and recovery - obstacle during automatic recall

- **Preconditions:** Vehicle stationary in Park, valid `TargetMoveReq` from MEM, automatic motion active.
- **Trigger:** Seat contacts an obstacle (e.g., cargo or limb) during automatic movement; motor current rises and Hall pulse rate falls.
- **Expected Behavior:** POS stops the affected axis within 100 ms (illustrative), reverses up to 20 mm or 2 s (illustrative), cancels automatic motion, reports obstacle to MEM/BCM, blocks motion in that direction until a new explicit request, and leaves other axes under limits; no automatic retry occurs.
- **Fault Injection:** Rigid and soft obstacle fixtures; optional simultaneous Hall pulse degradation.
- **Recovery:** Reverse to safe position, latched direction block cleared only by release and new request; if Hall was lost, DTC and normalisation required; event reported with snapshot.
- **Linked Requirements:** `REQ-SEAT-POS-009`, `REQ-SEAT-POS-011`, `REQ-SEAT-POS-015`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given an automatic memory movement is in progress, when an obstacle causes current rise and pulse slowdown, then the axis stops within 100 ms, reverses by the calibrated distance, and reports the event.

#### SCN-SEAT-POS-006: Low voltage - stop and recovery

- **Preconditions:** Axis moving or lumbar commanded, supply initially in 9-16 V.
- **Trigger:** KL30 falls below about 9 V (illustrative) while motion is active.
- **Expected Behavior:** POS stops all motors and de-energises outputs before driver under-voltage lockout, reports low supply status, inhibits new motion and NVM position writes via MEM; after supply recovers above 9.5 V with hysteresis (illustrative), DTC `B1B41-16` heals after 3 good cycles and motion requires a new request.
- **Fault Injection:** Bench supply ramp 12 V -> 7 V -> 12 V (illustrative profile); reset/brown-out during move.
- **Recovery:** Outputs remain off on reset; position retained from last valid NVM record; new valid switch/LIN request required after recovery.
- **Linked Requirements:** `REQ-SEAT-POS-013`, `REQ-SEAT-POS-016`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given the seat is moving at 12 V, when supply falls below 9 V, then motion stops safely, outputs remain off, and recovery above 9.5 V does not restart motion without a new request.

#### SCN-SEAT-POS-007: Network loss - LIN command timeout during movement

- **Preconditions:** Automatic or LIN-jog motion active; LIN frames from BCM were valid.
- **Trigger:** LIN bus loss or BCM stops sending valid `SeatPosCmd` (and vehicle state) for the configured timeout (200-500 ms illustrative).
- **Expected Behavior:** POS stops all motors within 100 ms after timeout detection, sets DTC `B1B04-87`, reports fault status if bus allows, and keeps automatic motion inhibited; local manual switch motion may remain available if supply and feedback are valid (assumption).
- **Fault Injection:** LIN bus disconnected, checksum error, stale message counter or duplicate frame.
- **Recovery:** After valid LIN frames for 500 ms (illustrative), DTC heals after 3 cycles and new explicit request is required; no auto-resume of previous target.
- **Linked Requirements:** `REQ-SEAT-POS-014`, `REQ-SEAT-POS-015`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given an automatic seat move is active from LIN, when valid LIN commands stop for 200 ms, then all motor outputs are off within 100 ms and DTC `B1B04-87` is stored.

#### SCN-SEAT-POS-008: Boundary - stuck/conflicting switches and manual obstruction

- **Preconditions:** Local switches active, ECU in RUN, axis idle or moving manually.
- **Trigger:** Fore/aft forward and rearward switches are both pressed, or one switch sticks active; separate sub-case: manual motion hits an obstacle.
- **Expected Behavior:** Conflicting directions are rejected without motion; a switch held longer than 30 s (illustrative) is treated as stuck and ignored until release; manual obstruction stops the affected axis on stall/over-current without automatic reversal by default and reports fault; no automatic retry.
- **Fault Injection:** Switch stuck active; conflicting directions; mechanical stall during manual move.
- **Recovery:** Output off; after switch release and fault healing, a new explicit request is required; DTC stored only if current/time thresholds exceeded.
- **Linked Requirements:** `REQ-SEAT-POS-001`, `REQ-SEAT-POS-002`, `REQ-SEAT-POS-003`, `REQ-SEAT-POS-010`.
- **Given/When/Then:** Given the seat is idle, when conflicting directional switches are held, then no motor output is enabled; when one switch is held at an obstacle, then the axis stops on stall without auto-reversal.

#### SCN-SEAT-POS-009: Normal and fault - lumbar adjustment and timeout/stall

- **Preconditions:** ECU in RUN, supply 9-16 V, lumbar actuator available, no active motion fault.
- **Trigger:** Driver presses lumbar inflate/deflate or directional switch; actuator stalls or request stays active beyond 15 s (illustrative).
- **Expected Behavior:** Lumbar output drives in requested direction up to learned limit or 15 s continuous timeout, then de-energises and holds position; stall/over-current triggers output off and DTC `B1B01-11`/`B1B01-13` (axis index in snapshot).
- **Fault Injection:** Lumbar pump/motor stall or open circuit; switch held continuously.
- **Recovery:** Stop output, DTC stored; after 3 good cycles and new request, normal operation resumes; position held unpowered.
- **Linked Requirements:** `REQ-SEAT-POS-006`, `REQ-SEAT-POS-007`, `REQ-SEAT-POS-012`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given the lumbar switch is held continuously, when 15 s elapses or the actuator stalls, then the output is switched off and the position is held.

#### SCN-SEAT-POS-010: Diagnostics - secured actuator override and rejection

- **Preconditions:** Tester connected via BCM/gateway; one sub-case has extended session + SecurityAccess 0x27/0x29 + vehicle stationary/ Park; another lacks security or vehicle is moving.
- **Trigger:** UDS 0x2F or 0x31 request to drive a seat axis or run normalisation (`IF-SEAT-POS-009`).
- **Expected Behavior:** With valid security, session and stationary conditions, motion runs time-limited (5 s illustrative) with all current/Hall/stall/anti-pinch protections active and returns control to ECU at timeout; without security, in default session, or while vehicle moves, the request is rejected with negative response, no output change, and the rejected attempt is logged.
- **Fault Injection:** None / security bypass attempt / moving-vehicle interlock test.
- **Recovery:** Session drop or timeout immediately de-energises output; DTC `B1B40-49` not set for expected rejects; security event counted.
- **Linked Requirements:** `REQ-SEAT-POS-016`, `REQ-SEAT-POS-017`, `REQ-SEAT-POS-018`.
- **Given/When/Then:** Given the vehicle is moving, when a tester requests 0x2F motor actuation without valid stationary interlock, then the request is rejected and no motor output changes.

## 6. Requirements

| ID | Title | Requirement | Rationale | ASIL | Source | Verification | Scenarios | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-SEAT-POS-001 | Local switch scan, debounce and stuck detection | The SWC shall sample the local seat adjustment switch inputs every 5 ms (illustrative), accept a direction change only after 20-50 ms (illustrative) stable input, reject conflicting directions on one axis, and ignore an input held longer than 30 s (illustrative) until it is released. | Prevents chatter, unintended motion and stuck-switch runaway; implements manual adjustment input handling. | QM | REQ-BODY-SEAT-001; REQ-BODY-SEAT-011; StR-BODY-SEAT-001 | Test - SIL unit test, HIL switch-fault injection, bench switch bounce test | SCN-SEAT-POS-001, SCN-SEAT-POS-008 | Draft |
| REQ-SEAT-POS-002 | Motion arbitration and simultaneous-axis limit | The SWC shall arbitrate manual switch, LIN jog and automatic target requests with manual/explicit request taking priority over automatic motion, and shall energize no more than the configured number of axes simultaneously (default 2, configurable 1-3, illustrative), rejecting or deferring conflicting axes. | Bounds peak current and prevents conflicting motor commands; supports travel/current budget. | B | REQ-BODY-SEAT-002; StR-BODY-SEAT-003 | Test - SIL arbitration test, HIL conflict/current-limit test | SCN-SEAT-POS-001, SCN-SEAT-POS-002, SCN-SEAT-POS-008 | Draft |
| REQ-SEAT-POS-003 | H-bridge PWM, soft start/stop and dead time | The SWC shall drive each motor with PWM (20-25 kHz illustrative), direction and enable outputs, apply a soft-start/soft-stop duty ramp, insert dead time on direction changes, and keep all enables off whenever no valid motion request is active. | Reduces inrush, audible whine and shoot-through; ensures a defined off state. | B | REQ-BODY-SEAT-011; REQ-BODY-SEAT-015; TI TIDA-020008 ([source](https://www.ti.com/lit/ug/tidued3/tidued3.pdf)) | Test - bench H-bridge waveform test, SIL state test | SCN-SEAT-POS-001, SCN-SEAT-POS-004 | Draft |
| REQ-SEAT-POS-004 | Hall pulse capture, counting and plausibility | The SWC shall capture one Hall pulse train per axis, update a signed position count using commanded direction, sample/check pulse rate against calibrated min/max limits, and flag missing or implausible feedback within the configured windows (200-300 ms illustrative). | Position feedback is required for memory, end stops, stall and anti-pinch; loss can cause runaway. | B | REQ-BODY-SEAT-015; REQ-BODY-SEAT-002; StR-BODY-SEAT-003; BMW E46 Hall sensor description ([source](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf)) | Test - SIL pulse injection, HIL Hall loss/noise test, bench motor test | SCN-SEAT-POS-002, SCN-SEAT-POS-003 | Draft |
| REQ-SEAT-POS-005 | End-stop detection and learned limit enforcement | The SWC shall detect a hard/soft end stop from current rise and Hall pulse slowdown, stop the axis within 100 ms (illustrative), store the learned limit/reference with SWC-SEAT-MEM, and reject commands that would move beyond learned soft limits in normal operation. | Prevents mechanism damage and gives a repeatable position reference for memory/easy entry. | B | REQ-BODY-SEAT-002; StR-BODY-SEAT-003; Lincoln hard/soft stop description ([source](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html)) | Test - bench end-stop learning test, HIL limit rejection test | SCN-SEAT-POS-002, SCN-SEAT-POS-005 | Draft |
| REQ-SEAT-POS-006 | Stall and missing-pulse detection | The SWC shall stop and de-energise the affected motor within 100 ms (illustrative) when no Hall pulse is detected while enabled for 200-300 ms, when the axis stalls before reaching its target/limit, or when motion exceeds the configured per-axis timeout (15 s illustrative); it shall set DTC `B1B02-31` or `B1B01-13` and inhibit automatic motion on that axis until normalised. | Stalled or unmonitored motors can overheat and leave the seat in an unknown position. | B | REQ-BODY-SEAT-015; StR-BODY-SEAT-003 | Test - HIL stall/fault injection with obstacle fixture, bench motor stall test | SCN-SEAT-POS-003, SCN-SEAT-POS-009 | Draft |
| REQ-SEAT-POS-007 | Over-current and short-circuit detection | The SWC shall monitor per-axis motor current and driver fault flags, and shall de-energise the affected H-bridge within 50 ms (illustrative) when current exceeds the adaptive limit for 100 ms or a hardware short/desaturation fault is reported, setting DTC `B1B01-11` or `B1B03-49`. | Limits torque and protects wiring, H-bridge and motor from short-circuit/stall overheating. | B | REQ-BODY-SEAT-003; REQ-BODY-SEAT-015; StR-BODY-SEAT-003 | Test - HIL short-to-ground/battery fault injection, bench current-limit test | SCN-SEAT-POS-004, SCN-SEAT-POS-009 | Draft |
| REQ-SEAT-POS-008 | Adaptive motor current limits | The SWC shall scale each axis current limit with filtered supply voltage (9-16 V) and a motor thermal `I^2t` state (illustrative), reduce duty/limit before the thermal limit is reached, and stop the axis when the limit remains exceeded; thresholds shall be calibratable per axis. | Keeps torque adequate at low voltage while avoiding H-bridge/motor overheat across temperature and duty cycles. | B | REQ-BODY-SEAT-002; Assumption (adaptive limit model); deep dive ([seat-and-comfort.md](../../../book/02-domains/body/deep-dives/seat-and-comfort.md)) | Test - bench voltage/thermal sweep, SIL parameter test | SCN-SEAT-POS-004 | Draft |
| REQ-SEAT-POS-009 | Anti-pinch detection and reversal in automatic motion | During automatic target movement, the SWC shall detect an obstacle when motor current rise and Hall pulse slowdown agree, stop the affected axis within 100 ms (illustrative), reverse it up to 20 mm or 2 s (illustrative) or to the last safe position, report the event, and block automatic motion in that direction until a new explicit user request is received. | Prevents entrapment/crush during unattended memory/easy-entry motion (ISO 26262 and SOTIF relevant). | B | REQ-BODY-SEAT-003; REQ-BODY-SEAT-016; StR-BODY-SEAT-003; [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Test - HIL obstacle fixture, bench soft/rigid obstacle test, vehicle test | SCN-SEAT-POS-005 | Draft |
| REQ-SEAT-POS-010 | Manual-motion obstruction and stall protection | During manual held-switch movement, the SWC shall stop the affected axis within 100 ms (illustrative) on stall/over-current and shall not automatically reverse unless configured for the variant; it shall require release and a new switch press before moving again. | Protects occupant/cargo and motor during driver-controlled movement without surprising reversal. | B | REQ-BODY-SEAT-003; Assumption (manual reversal normally disabled); deep dive | Test - HIL/bench manual obstacle test | SCN-SEAT-POS-005, SCN-SEAT-POS-008 | Draft |
| REQ-SEAT-POS-011 | Automatic target move execution and tolerance | The SWC shall execute a valid `TargetMoveReq` only when idle, with no inhibit set and target within learned limits, moving axes in the requested profile, stopping each axis within +/-5 Hall counts (illustrative) of target, and stopping all axes within 100 ms (illustrative) on abort, inhibit or per-axis timeout. | Ensures repeatable memory/easy-entry positioning and bounded automatic motion. | A | REQ-BODY-SEAT-005; REQ-BODY-SEAT-013; REQ-BODY-SEAT-016 | Test - HIL target move test, bench position repeatability test | SCN-SEAT-POS-005 | Draft |
| REQ-SEAT-POS-012 | Lumbar actuator drive and timeout | The SWC shall drive the lumbar actuator in response to inflate, deflate or directional requests, stop at the learned travel limit or after 15 s (illustrative) of continuous operation, de-energise the output and hold the adjusted position unpowered. | Lumbar support must adjust predictably without running a pump/motor indefinitely. | QM | REQ-BODY-SEAT-022; StR-BODY-SEAT-001 | Test - bench/HIL lumbar timeout and stall test | SCN-SEAT-POS-009 | Draft |
| REQ-SEAT-POS-013 | Supply monitoring and low-voltage stop | The SWC shall monitor filtered KL30 supply and shall stop all motor outputs and reject new motion below about 9 V (illustrative), keep outputs off through under-voltage/brown-out, and permit normal motion only after supply exceeds about 9.5 V (illustrative hysteresis) and a new valid request occurs. | Prevents erratic low-voltage motion and matches 9-16 V supply behaviour in ISO 16750-2. | A | REQ-BODY-SYS-006; REQ-BODY-SYS-007; REQ-BODY-SEAT-010; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | Test - bench supply ramp/profile test, HIL brown-out test | SCN-SEAT-POS-006 | Draft |
| REQ-SEAT-POS-014 | LIN command supervision and safe stop | The SWC shall validate `SeatPosCmd` checksum/counter/range and shall stop all motors within 100 ms (illustrative) and inhibit automatic motion when no valid command is received for 200 ms or vehicle-state data is invalid/stale for 500 ms (illustrative); it shall set DTC `B1B04-87` and require a new request after recovery. | Lost or corrupted bus commands must not leave motors running or permit unsafe recall. | A | REQ-BODY-SEAT-010; REQ-BODY-SEAT-011; REQ-BODY-SEAT-014; REQ-BODY-SYS-020 | Test - HIL LIN disconnect/checksum/counter fault injection | SCN-SEAT-POS-007 | Draft |
| REQ-SEAT-POS-015 | Axis state and fault feedback | The SWC shall publish per-axis signed position, motion state, target-reached flag, limit-learned flag and fault status to SWC-SEAT-MEM within 10 ms (illustrative) of change, with a consistent sequence counter, and shall mark data stale if not refreshed for 100 ms (illustrative). | SWC-SEAT-MEM and HMI require trustworthy position/fault state to sequence recall and report degradation. | B | REQ-BODY-SEAT-013; REQ-BODY-SEAT-015; REQ-BODY-SEAT-016 | Test - SIL/HIL interface consistency and stale-data injection test | SCN-SEAT-POS-002, SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-005, SCN-SEAT-POS-007 | Draft |
| REQ-SEAT-POS-016 | Safe state on sleep, reset and watchdog | On sleep entry, reset, watchdog violation, supply loss or any unrecoverable motion fault, the SWC shall de-energise all motor outputs immediately, park direction/enable pins in the hardware-safe combination, and not initiate motion after wake or reset until self-test, NVM position/limit validation and a new valid explicit request complete. | Prevents surprise movement after power modes or resets; safe state required for ASIL motion functions. | B | REQ-BODY-SYS-002; REQ-BODY-SYS-003; REQ-BODY-SYS-027; REQ-BODY-SEAT-010; [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | Test - HIL sleep/wake/reset/watchdog fault injection, bench reset output test | SCN-SEAT-POS-006, SCN-SEAT-POS-010 | Draft |
| REQ-SEAT-POS-017 | Diagnostic actuator override interlock | The SWC shall accept diagnostic motor override/routine requests (`IF-SEAT-POS-009`) only in an extended diagnostic session with valid SecurityAccess 0x27 or authenticated 0x29 and vehicle-stationary/Park status, shall time-limit actuator control (5 s illustrative), shall keep all motion limits and anti-pinch protection active, and shall de-energise outputs immediately when the session or tester timeout ends. | Diagnostic services have been abused for unauthorized actuation; security and stationary interlocks protect occupants and service staff. | QM | REQ-BODY-SEAT-025; REQ-BODY-SYS-014; ISO/SAE 21434 TARA assumption | Test - HIL security/session/stationary interlock and penetration test | SCN-SEAT-POS-010 | Draft |
| REQ-SEAT-POS-018 | Motion DTC storage and snapshot | The SWC shall report motion faults to Dem with enable condition, debounce result and snapshot/extension data (positions, Hall count/frequency, motor current, PWM duty, supply voltage, board temperature, vehicle speed/gear, request source) and shall heal only after the configured fault-free cycles and required normalisation. | Enables right-first-time service and diagnostic evidence for safety-related motion faults. | QM | REQ-BODY-SEAT-010; REQ-BODY-SYS-012; REQ-BODY-SYS-013; deep dive diagnostics | Test - HIL fault injection and UDS 0x19/0x14 read/clear test; Inspection - snapshot specification | SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-005, SCN-SEAT-POS-006, SCN-SEAT-POS-007, SCN-SEAT-POS-009, SCN-SEAT-POS-010 | Draft |

## 7. Internal Data and Error Handling

**Key internal state variables (illustrative):**

- Per-axis: signed Hall count, reference/limit counts, learned soft/hard limits, normalisation flag, active direction, target position, `moving`/`targetReached`/`blockedDirection` flags, current filter estimate, `I^2t` thermal state, current limit, stall/anti-pinch timers, fault latch.
- Request state: active source (local switch/LIN jog/MEM target/diagnostic), debounce counters, switch-stuck timer, LIN message counter/checksum state, command timeout timers.
- Supply/status: filtered KL30, valid range flag, low-voltage latch/hysteresis timer, board temperature, DTC snapshot buffers.

**Error detection and reaction:**

| Error / condition | Detection | Reaction | DTC / recovery |
|---|---|---|---|
| Invalid, out-of-range or conflicting command | Range/direction validation, arbitration | Reject request, no output change; report constrained status if applicable | No DTC for malformed single request; repeated invalid frames counted |
| Hall pulse missing/stuck | No edge while enabled for 200-300 ms (illustrative) | Stop axis within 100 ms, inhibit automatic motion, report to MEM/BCM | `B1B02-31`; heal 3 good cycles + normalisation |
| Hall pulse rate implausible/runaway | Pulse frequency/count above calibrated bound or beyond learned range | Stop axis, report position untrusted | `B1B02-29`; heal + normalisation |
| Motor over-current/short | Current above adaptive limit for 100 ms or driver fault flag | H-bridge off within 50 ms, latch axis fault | `B1B01-11` / `B1B03-49`; 3 good cycles + self-test |
| Motor open circuit | No current while PWM commanded above threshold for 300 ms | Axis off, DTC, automatic recall inhibited for that axis | `B1B01-13`; 3 good cycles |
| Stall / per-axis timeout | No target progress or 15 s timeout (illustrative) | Stop axis, report fault/inhibit | `B1B01-13` or `B1B02-29`; normalisation if position untrusted |
| Obstacle in automatic motion | Joint current-rise and Hall-slowdown criterion | Stop within 100 ms, reverse calibrated distance, block direction, cancel recall | Event reported; no DTC unless Hall/current fault threshold exceeded |
| LIN timeout/CRC/counter failure | Message supervision | Stop all motors within 100 ms, inhibit automatic motion; local manual may continue per assumption | `B1B04-87`; valid frames 500 ms + new request |
| Supply below 9 V / above 16 V | Filtered ADC/SBC flag | All outputs off, reject new motion, reject MEM NVM writes | `B1B41-16` / `B1B42-17`; hysteresis recovery + new request |
| Watchdog reset / self-test fail | WdgM reset, RAM/ROM/stack self-test | Hardware outputs off, reset; report reset cause | `B1B40-49`; self-test pass after restart |
| Diagnostic session drop during override | Dcm/session callback | Outputs off immediately, release control to ECU | No DTC; security event logged if rejected attempt |

## 8. Scheduling and Resource Notes

- **Hall capture ISR:** triggered on each Hall edge, < 20 us execution budget (illustrative), increments/decrements pulse counter per axis, records timestamp/rate window and sets implausibility flag; no blocking calls or dynamic memory.
- **Motor control task:** 10 ms period, high priority, <= 1.5 ms WCET budget (illustrative); reads current ADC/filter, updates adaptive current limit and PWM, evaluates stall/anti-pinch/timeout, handles direction/dead-time; all safety stop paths are non-blocking and bounded.
- **Switch scan task:** 5 ms period, <= 0.5 ms WCET (illustrative); debounces switch vector and reports state.
- **Status task:** 50 ms; prepares `IF-SEAT-POS-003/007` data; sequence counter for atomic snapshot.
- **Stack/heap:** static allocation only; stack for motor task <= 1 KB (illustrative) to be confirmed by stack analysis; no dynamic memory allocation.
- **Reentrancy:** motor task owns H-bridge outputs; ISR only updates counters/flags; LIN callbacks copy validated commands into double-buffered request slots with sequence counters.
- **Timing margin:** motor control and Hall ISR must meet deadlines under worst-case LIN load; CPU load target < 70 % (illustrative) verified with WCET analysis and tracing.

## 9. Verification

- **Unit/SIL tests:** requirement-based SIL tests for debounce, arbitration, current model, Hall counting/plausibility, end-stop learning, timeout and state machine; fault-injection tests for Hall loss/noise, current limits, LIN counter/checksum, supply and session drop.
- **Interface tests:** RTE/SIL tests for `IF-SEAT-MEM-005`/`IF-SEAT-POS-007` sequence and stale-data handling, LIN frame timeout/counter, diagnostic request interlock and DTC event reporting.
- **HIL tests:** full seat restbus with LIN master BCM, H-bridge/motor emulation and Hall/current injection for all SWC scenarios `SCN-SEAT-POS-001` to `SCN-SEAT-POS-010`; power-mode/wake/reset/watchdog tests; obstacle fixture HIL and vehicle test for anti-pinch.
- **Bench/vehicle tests:** motor current waveform and soft-start, end-stop learning repeatability, low-voltage profiles per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), Hall sensor loss, short-circuit protection, lumbar timeout, diagnostic security and actuator override.
- **Coverage/structure:** structural coverage targets per [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) to be agreed in the safety plan; ASIL B safety-related decisions target MC/DC (illustrative). No untested requirement or scenario is accepted; trace links below are updated with each change.

## 10. Traceability

| Upstream body requirement | This SWC requirement | SWC scenario | Body scenario | Test / verification |
|---|---|---|---|---|
| REQ-BODY-SEAT-001 | REQ-SEAT-POS-001, -003 | SCN-SEAT-POS-001, SCN-SEAT-POS-008 | SCN-BODY-SEAT-001 | SIL debounce test; bench switch/bounce and waveform test |
| REQ-BODY-SEAT-002 | REQ-SEAT-POS-002, -004, -005, -008 | SCN-SEAT-POS-001, SCN-SEAT-POS-002, SCN-SEAT-POS-008 | SCN-BODY-SEAT-001, -002 | SIL arbitration; bench end-stop learning; HIL current-limit test |
| REQ-BODY-SEAT-003 | REQ-SEAT-POS-007, -009, -010 | SCN-SEAT-POS-004, SCN-SEAT-POS-005, SCN-SEAT-POS-008 | SCN-BODY-SEAT-003, -016 | HIL obstacle fixture; bench stall/short test |
| REQ-BODY-SEAT-005 | REQ-SEAT-POS-011 | SCN-SEAT-POS-005 | SCN-BODY-SEAT-002, -003 | HIL target-move test; bench repeatability |
| REQ-BODY-SEAT-010 | REQ-SEAT-POS-013, -014, -016, -018 | SCN-SEAT-POS-006, SCN-SEAT-POS-007, SCN-SEAT-POS-010 | SCN-BODY-SEAT-005, -019 | HIL LIN/supply/reset fault injection |
| REQ-BODY-SEAT-011 | REQ-SEAT-POS-003, -014 | SCN-SEAT-POS-001, SCN-SEAT-POS-007 | SCN-BODY-SEAT-001, -018 | HIL command timeout; bench output test |
| REQ-BODY-SEAT-013 | REQ-SEAT-POS-011, -015 | SCN-SEAT-POS-005 | SCN-BODY-SEAT-002, -003 | HIL recall sequence with MEM; SIL interface test |
| REQ-BODY-SEAT-015 | REQ-SEAT-POS-004, -006, -015 | SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-009 | SCN-BODY-SEAT-003, -016 | HIL Hall loss/noise; bench motor stall test |
| REQ-BODY-SEAT-016 | REQ-SEAT-POS-009, -011 | SCN-SEAT-POS-005 | SCN-BODY-SEAT-003, -016 | HIL obstacle test; vehicle test |
| REQ-BODY-SEAT-022 | REQ-SEAT-POS-012 | SCN-SEAT-POS-009 | SCN-BODY-SEAT-001 | Bench/HIL lumbar timeout and stall test |
| REQ-BODY-SEAT-025 | REQ-SEAT-POS-017 | SCN-SEAT-POS-010 | SCN-BODY-SEAT-020 | HIL security/session/stationary test; penetration test |
| REQ-BODY-SYS-006, -007, -027 | REQ-SEAT-POS-013, -016 | SCN-SEAT-POS-006 | SCN-BODY-SYS-006, -007, -027 | Bench supply profile; HIL reset/watchdog test |
| REQ-BODY-SYS-012, -013, -020 | REQ-SEAT-POS-014, -018 | SCN-SEAT-POS-003, SCN-SEAT-POS-004, SCN-SEAT-POS-007 | SCN-BODY-SYS-012, -013, -020 | UDS DTC/snapshot test; HIL timeout test |

## 11. References

1. [ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
3. [ISO 21448:2022, Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
4. [ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
5. [ISO 16750-2:2023, Road vehicles - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
6. [ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
8. [TI TIDA-020008 Automotive Power Seat Reference Design](https://www.ti.com/lit/ug/tidued3/tidued3.pdf) - accessed 2026-12-25.
9. [BMW E46 Central Body Electronics (ST034) training material](https://ia600902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST034%20E46%20Complete%20Vehicle/4%20Central%20Body%20Electronics%20Internet.pdf) - accessed 2026-12-25.
10. [Lincoln Aviator Front Seats description and operation](https://www.liaviator2.com/lincoln_aviator_description_and_operation_front_seats_system_operation_and_component_description-3299.html) - accessed 2026-12-25.
11. [Seat and Comfort Deep Dive](../../../book/02-domains/body/deep-dives/seat-and-comfort.md) - accessed 2026-12-25.
12. [Seat Position, Memory and Comfort Control function page](../../../book/02-domains/body/03-functions/seat-comfort.md) - accessed 2026-12-25.
13. [Body Requirements Catalogue](../../../book/02-domains/body/04-requirements/requirements-catalogue.md) - accessed 2026-12-25.
