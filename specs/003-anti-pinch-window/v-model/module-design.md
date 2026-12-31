# Module Design: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/architecture-design.md`

## Overview

This document decomposes the thirteen architecture modules of the Power Window Anti-Pinch and One-Touch Control feature into seventeen low-level module designs (`MOD-001` to `MOD-017`). Each module design is detailed enough for coding to be a translation exercise: it defines the algorithmic/logic view in pseudocode, the state machine view (or an explicit stateless bypass), internal data structures, and error-handling/return codes mapped to the architecture interface contracts. Target source files are planned paths under `ecus/door-module/swcs/` (the `ecus/door-module/` handbook folder and [SWC-DDM-WIN.md](../../../ecus/door-module/swcs/SWC-DDM-WIN.md) exist at validation time; source files under `swcs/<swc>/src/` are planned implementation targets). All numeric limits, timings, and thresholds are *(illustrative)* engineering assumptions to be confirmed by the safety plan, OEM specification, and calibration validation. ASIL B allocation is illustrative pending the door-module HARA.

## ID Schema

- **Module Design**: `MOD-NNN` - sequential identifier for each module (3-digit zero-padded)
- **Parent Architecture Modules**: comma-separated `ARCH-NNN` list per module (many-to-many, authoritative for traceability)
- **Target Source File(s)**: comma-separated planned file paths mapping to the repository codebase
- Example: `MOD-001` has Parent Architecture Modules `ARCH-001`.

## Module Designs

### Module: MOD-001 (MotionStateMachine)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/door-module/swcs/window-motion/src/MotionStateMachine.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION MotionStateMachine_Step(state, cmd, preconditions, pinch_decision, protection, fault_flags):
    // Validate mandatory inputs
    IF state IS NULL OR cmd IS NULL OR preconditions IS NULL:
        RETURN Error(E_BAD_REQUEST)

    // Critical faults always force FAULT
    IF fault_flags.critical = TRUE:
        RETURN Transition(FAULT, motor_mode = OFF)

    // Degraded conditions gate automatic closing
    IF state = READY AND fault_flags.blocking_auto_up = TRUE:
        reject_auto_up = TRUE

    CASE state OF
        MOVING_UP:
            IF pinch_decision = QUALIFIED:
                RETURN Transition(REVERSING, motor_mode = REVERSE, duty = REVERSAL_DUTY)
            IF pinch_decision = FAULT OR protection.stall = TRUE OR protection.thermal = INHIBITED:
                RETURN Transition(DEGRADED, motor_mode = OFF)
            IF cmd.released AND cmd.mode = MANUAL:
                RETURN Transition(READY, motor_mode = OFF)
            IF cmd.stop_requested OR end_stop_reached = TRUE:
                RETURN Transition(READY, motor_mode = OFF)
            RETURN Stay(MOVING_UP, motor_mode = FORWARD, duty = cmd.duty)

        MOVING_DOWN:
            IF protection.stall = TRUE OR protection.thermal = INHIBITED:
                RETURN Transition(DEGRADED, motor_mode = OFF)
            IF cmd.released AND cmd.mode = MANUAL:
                RETURN Transition(READY, motor_mode = OFF)
            IF cmd.stop_requested OR end_stop_reached = TRUE:
                RETURN Transition(READY, motor_mode = OFF)
            RETURN Stay(MOVING_DOWN, motor_mode = REVERSE, duty = cmd.duty)

        REVERSING:
            IF release_position_reached = TRUE OR reversal_timer_expired = TRUE:
                RETURN Transition(READY, motor_mode = OFF)
            RETURN Stay(REVERSING, motor_mode = REVERSE, duty = REVERSAL_DUTY)

        READY:
            IF cmd.up_request AND NOT (cmd.mode = AUTO AND reject_auto_up):
                target = MOVING_UP
            ELSE IF cmd.down_request:
                target = MOVING_DOWN
            ELSE:
                RETURN Stay(READY, motor_mode = OFF)
            IF preconditions.voltage_ok = FALSE:
                RETURN Stay(READY, motor_mode = OFF)
            RETURN Transition(target, motor_mode = cmd.mode = UP ? FORWARD : REVERSE)

        DEFAULT:
            RETURN Stay(state, motor_mode = OFF)
    END CASE
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY : supply_ok
    STANDBY --> READY : wake_and_self_test
    READY --> MOVING_UP : up_preconditions_ok
    READY --> MOVING_DOWN : down_cmd
    MOVING_UP --> REVERSING : pinch_qualified
    MOVING_UP --> READY : end_stop_or_release
    MOVING_UP --> DEGRADED : protection_or_pinch_fault
    MOVING_DOWN --> READY : end_stop_or_release
    MOVING_DOWN --> DEGRADED : protection_fault
    REVERSING --> READY : release_position_reached
    READY --> DEGRADED : noncritical_fault
    MOVING_UP --> FAULT : critical_fault
    DEGRADED --> READY : fault_cleared
    DEGRADED --> FAULT : critical_fault_confirmed
    FAULT --> STANDBY : service_clear
    READY --> STANDBY : idle_timeout
    STANDBY --> OFF : supply_off
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| state | enum MotionState | 8 states, 1 byte | OFF | Current operational state. |
| motor_mode | enum DriveMode | OFF, FORWARD, REVERSE, BRAKE | OFF | Requested H-bridge mode. |
| duty_pct | uint8 | 0-100; clamped with hysteresis | 0 | Requested PWM duty. |
| reversal_timer_ms | uint16 | 0-5000 ms; reset on entry to REVERSING | 0 | Bounds reversal duration. |
| command_seq | uint16 | monotonic wrap | 0 | Sequence of last accepted command. |
| end_stop_reached | bool | derived from position status | FALSE | Set at normalized end stop. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Simultaneous up/down or invalid command | E_CONFLICTING_COMMAND | ARCH-001 Interface View exception | Reject command, remain in current state, keep motor off on conflict |
| Auto-up/global close with invalid normalization or blocking fault | E_PRECHECK_FAILED | ARCH-001 Interface View exception | Stay in READY, report reason, allow manual mode only under defined rule |
| Missing pinch decision while MOVING_UP | E_PINCH_UNAVAILABLE | ARCH-001 to ARCH-002 contract | Transition to DEGRADED with motor OFF and report fault |
| Invalid state enum or null context | E_BAD_REQUEST | ARCH-001 Interface View | Fail safe: motor OFF, report supervisor event |

---

### Module: MOD-002 (CommandArbitrator)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/door-module/swcs/window-motion/src/CommandArbitrator.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION CommandArbitrator_Select(local_switch, lin_cmd, diag_cmd, reversal_deadtime_active):
    // Priority: local stop > local switch > global close > other LIN > diagnostic actuator
    IF local_switch.stop = TRUE:
        RETURN Accepted(source = LOCAL, mode = STOP)
    IF local_switch.up = TRUE AND local_switch.down = TRUE:
        RETURN Rejected(E_CONFLICTING_COMMAND)
    IF local_switch.up = TRUE OR local_switch.down = TRUE:
        IF reversal_deadtime_active = TRUE:
            RETURN Rejected(E_REVERSAL_DEADTIME)
        RETURN Accepted(source = LOCAL, direction = local_switch.up ? UP : DOWN, mode = local_switch.one_touch ? AUTO : MANUAL)
    IF lin_cmd.valid = TRUE:
        IF lin_cmd.global_close = TRUE:
            RETURN Accepted(source = BCM_GLOBAL, direction = UP, mode = AUTO_GLOBAL)
        IF lin_cmd.up = TRUE AND lin_cmd.down = TRUE:
            RETURN Rejected(E_CONFLICTING_COMMAND)
        IF lin_cmd.up = TRUE OR lin_cmd.down = TRUE:
            RETURN Accepted(source = LIN, direction = lin_cmd.up ? UP : DOWN, mode = lin_cmd.one_touch ? AUTO : MANUAL)
    IF diag_cmd.active = TRUE AND diag_cmd.preconditions_ok = TRUE:
        RETURN Accepted(source = DIAG, direction = diag_cmd.direction, mode = MANUAL_LIMITED)
    RETURN None()
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| priority_table | const uint8[5] | fixed priority order | compile time | LOCAL_STOP=0, LOCAL=1, GLOBAL_CLOSE=2, LIN=3, DIAG=4. |
| conflict_flag | bool | derived per invocation | FALSE | Set when simultaneous up/down observed. |
| selected_cmd | struct Command | 12 bytes | zeroed | Output command snapshot with source, direction, mode, sequence. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Conflicting up and down in one source | E_CONFLICTING_COMMAND | ARCH-001 Interface View | Reject both, return no command |
| Request during direction-reversal dead time | E_REVERSAL_DEADTIME | ARCH-001 to ARCH-009 contract | Reject opposing command until dead time expires |
| Stale LIN command snapshot | E_STALE_COMMAND | ARCH-007 Interface View | Ignore stale source, fall through to lower priority valid source |

---

### Module: MOD-003 (PinchDetector)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/door-module/swcs/anti-pinch/src/PinchDetector.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION PinchDetector_Evaluate(monitor_state, window, context, profile, voltage_mv):
    IF window.seq INVALID OR window.age_ms > 20 OR profile.crc_valid = FALSE:
        RETURN Decision(FAULT, E_SENSOR_WINDOW_STALE)
    IF context.zone_low >= context.zone_high:
        RETURN Decision(FAULT, E_PROFILE_INVALID)
    IF ZoneGate_IsActive(context, voltage_mv) = FALSE:
        monitor_state = IDLE
        RETURN Decision(NONE)

    // Compute speed and ripple metrics from the fixed window
    speed_est = MEDIAN_SMOOTH(window.hall_period_us, 8)
    ripple_est = SUM_ABS_DELTA(window.current_ma, 32)
    speed_drop_pct = (profile.nominal_speed - speed_est) * 100 / profile.nominal_speed
    comp_factor = TempVoltCompensation(profile, voltage_mv)
    speed_threshold = profile.speed_drop_pct * comp_factor / 100
    ripple_threshold = profile.ripple_delta * comp_factor / 100

    IF speed_drop_pct > speed_threshold AND ripple_est > ripple_threshold:
        qualify_count = qualify_count + 1
        IF qualify_count >= profile.qualify_samples:
            monitor_state = TRIPPED
            RETURN Decision(QUALIFIED, metrics = pack(speed_est, ripple_est, margin))
    ELSE:
        qualify_count = 0
        monitor_state = MONITORING
    IF qualify_count > 0 AND qualify_count < profile.qualify_samples:
        monitor_state = QUALIFYING
    RETURN Decision(NONE)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> MONITORING : closing_in_pinch_zone
    MONITORING --> QUALIFYING : signature_above_threshold
    QUALIFYING --> QUALIFYING : next_sample_qualifies
    QUALIFYING --> MONITORING : sample_below_threshold
    QUALIFYING --> TRIPPED : qualify_count_reached
    TRIPPED --> IDLE : reversal_complete_or_reset
    MONITORING --> IDLE : out_of_zone_or_blanking
    MONITORING --> IDLE : direction_not_closing
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| monitor_state | enum | IDLE, MONITORING, QUALIFYING, TRIPPED | IDLE | Qualification state. |
| qualify_count | uint8 | 0-15; saturating | 0 | Consecutive qualifying samples. |
| speed_est | uint16 | 100-50000 us | 0 | Median-filtered Hall period. |
| ripple_est | uint16 | 0-65535 mA-units | 0 | Windowed current-delta sum. |
| comp_factor_x100 | uint16 | 80-150 percent (illustrative clamp) | 10000 | Temperature/voltage compensation factor. |
| last_decision | enum | NONE, QUALIFIED, FAULT | NONE | Last published decision. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Stale sensor window or sequence mismatch | E_SENSOR_WINDOW_STALE | ARCH-002 Interface View exception | Return FAULT; motion controller stops closing |
| Profile CRC invalid or zone bounds inverted | E_PROFILE_INVALID | ARCH-002 Interface View exception | Return FAULT; inhibit auto-up and report calibration fault |
| Voltage outside calibration range | E_VOLTAGE_INVALID | ARCH-002 to ARCH-008 contract | Return FAULT; motion controller inhibits drive |

---

### Module: MOD-004 (ZoneGate)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/door-module/swcs/anti-pinch/src/ZoneGate.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION ZoneGate_IsActive(context, voltage_mv):
    IF context.direction != UP:
        RETURN FALSE
    IF context.blanking_active = TRUE:
        RETURN FALSE
    IF context.position_valid = FALSE:
        RETURN FALSE
    IF context.position_mm_x4 < context.zone_low OR context.position_mm_x4 > context.zone_high:
        RETURN FALSE
    IF voltage_mv < 9000 OR voltage_mv > 16000:
        RETURN FALSE
    RETURN TRUE
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| zone_low | uint16 | 0-1600 mm_x4 | calibration | Lower end of active pinch zone. |
| zone_high | uint16 | 0-1600 mm_x4 | calibration | Upper end of active pinch zone. |
| blanking_active | bool | computed by ARCH-001 | FALSE | Start-up/end-stop blanking flag. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Inverted zone bounds | E_PROFILE_INVALID | ARCH-002 Interface View | Return FALSE and raise profile fault to caller |
| Position invalid or unavailable | E_POSITION_INVALID | ARCH-003 to ARCH-002 contract | Return FALSE; caller must not enable auto-up |

---

### Module: MOD-005 (PositionTracker)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `ecus/door-module/swcs/position/src/PositionTracker.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION PositionTracker_OnHall(state, snapshot, counts_per_mm):
    IF snapshot.seq = last_seq OR snapshot.stale = TRUE:
        RETURN Error(E_HALL_INVALID)
    delta = snapshot.edge_count - last_count
    IF snapshot.direction = UP:
        raw_position = raw_position + delta
    ELSE IF snapshot.direction = DOWN:
        raw_position = raw_position - delta
    ELSE:
        RETURN Error(E_HALL_INVALID)
    IF raw_position < 0 OR raw_position > raw_max:
        normalization_valid = FALSE
        RETURN Error(E_HALL_INVALID)
    position_mm_x4 = raw_position * 4 / counts_per_mm
    RETURN Ok(position_status)

FUNCTION PositionTracker_OnEndStop(state, end_stop_event):
    IF end_stop_event.direction = UP:
        upper_raw = end_stop_event.position_raw
        learned = learned OR upper_raw > lower_raw
    ELSE IF end_stop_event.direction = DOWN:
        lower_raw = end_stop_event.position_raw
        learned = learned OR upper_raw > lower_raw
    IF learned AND upper_raw > lower_raw + MIN_TRAVEL_COUNTS:
        normalized = TRUE
        zone_high = upper_raw - ZONE_TOP_MARGIN_COUNTS
        zone_low = upper_raw - ZONE_BOTTOM_MARGIN_COUNTS
        generation = generation + 1
        nvm_write_request = BuildRecord(upper_raw, lower_raw, zone_low, zone_high, generation, CRC16)
        RETURN Transition(LEARNED)
    RETURN Stay(LEARNING)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> UNINITIALIZED
    UNINITIALIZED --> LEARNING : valid_learned_record_missing
    LEARNING --> LEARNED : both_end_stops_valid
    LEARNED --> INVALID : hall_or_nvm_fault
    LEARNED --> LEARNING : recalibration_requested
    INVALID --> LEARNING : relearn_started
    LEARNED --> LEARNED : hall_pulse_update
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| raw_position | int32 | -10000 to 100000 counts | 0 | Integrated Hall count. |
| upper_raw, lower_raw | int32 | monotonic; upper > lower + min travel | 0 | Learned end-stop counts. |
| normalized | bool | false until both end stops learned and NVM verified | FALSE | Auto-up enable precondition. |
| zone_low, zone_high | uint16 | 0-1600 mm_x4; low < high | defaults | Active pinch zone bounds. |
| generation | uint16 | wraps; increases on each learned record | 0 | NVM record freshness counter. |
| counts_per_mm | uint16 | calibration; > 0 | calibration | Hall counts per millimetre. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Stale or mismatched Hall snapshot | E_HALL_INVALID | ARCH-003 Interface View | Invalidate normalization, report Hall fault |
| End-stop travel below minimum or non-monotonic | E_LEARN_FAILED | ARCH-003 to ARCH-001 contract | Remain unnormalized, reject auto-up |
| NVM record CRC failure in both copies | E_NVM_CRC_FAIL | ARCH-011 Interface View | Load fail-safe defaults with normalized=false |
| NVM write failure | E_NVM_WRITE_FAILED | ARCH-003 Interface View | Keep RAM state for current cycle, report calibration-write DTC |

---

### Module: MOD-006 (ThermalProtection)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/motor-protection/src/ThermalProtection.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION ThermalProtection_Update(state, current_ma, dt_ms, ambient_c):
    IF current_ma < 0 OR current_ma > 30000:
        RETURN Error(E_SAMPLE_OUT_OF_RANGE)
    temp_factor = AmbientDerateFactor(ambient_c)   // 0.7 cold to 1.0 nominal (illustrative)
    normalized_current = current_ma / NOMINAL_CURRENT_MA
    energy = energy + normalized_current * normalized_current * dt_ms
    IF energy > ENERGY_LIMIT * temp_factor:
        energy = ENERGY_LIMIT * temp_factor
    IF state = NORMAL AND energy >= WARNING_THRESHOLD:
        state = WARNING
    IF state != INHIBITED AND energy >= LIMIT_THRESHOLD:
        state = INHIBITED
        RETURN ProtectionEvent(THERMAL_INHIBIT, severity = HIGH)
    IF state = INHIBITED AND energy <= RECOVERY_THRESHOLD:
        state = NORMAL
    cooling = COOL_RATE_PER_MS * dt_ms
    energy = energy > cooling ? energy - cooling : 0
    RETURN Ok(state, energy, derate_pct)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> WARNING : energy_at_warning_threshold
    WARNING --> INHIBITED : energy_at_limit_threshold
    WARNING --> NORMAL : energy_below_recovery_and_no_load
    INHIBITED --> NORMAL : energy_below_recovery_threshold
    INHIBITED --> INHIBITED : cooling_in_progress
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| energy | uint32 | 0-ENERGY_LIMIT; saturated | 0 | Accumulated normalized I-squared-t energy. |
| state | enum | NORMAL, WARNING, INHIBITED | NORMAL | Thermal protection state. |
| warning_threshold | uint32 | calibration | 60000 *(illustrative)* | Derate threshold. |
| limit_threshold | uint32 | calibration; > warning | 90000 *(illustrative)* | Inhibit threshold. |
| recovery_threshold | uint32 | calibration; < limit with hysteresis | 45000 *(illustrative)* | Recovery threshold. |
| derate_pct | uint8 | 0-100 | 100 | Allowed duty after derating. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Current sample out of plausibility range | E_SAMPLE_OUT_OF_RANGE | ARCH-004 Interface View | Do not accumulate invalid sample, report sensor fault |
| Thermal threshold reached | ProtectionEvent THERMAL_INHIBIT | ARCH-004 Interface View | Inhibit drive, emit event for DTC |
| Ambient sensor unavailable | E_AMBIENT_INVALID | ARCH-004 internal | Use nominal temp factor and flag degraded calibration |

---

### Module: MOD-007 (StallDetector)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/motor-protection/src/StallDetector.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION StallDetector_Update(state, drive_active, current_ma, hall_edge_count, dt_ms):
    IF drive_active = FALSE:
        stall_time_ms = 0
        state = IDLE
        RETURN NoStall()
    edges = hall_edge_count - last_edge_count
    last_edge_count = hall_edge_count
    IF edges > 0:
        stall_time_ms = 0
        state = MONITORING
        RETURN NoStall()
    IF current_ma >= STALL_CURRENT_MA:
        stall_time_ms = stall_time_ms + dt_ms
        state = MONITORING
        IF stall_time_ms >= STALL_TIME_LIMIT_MS:
            state = STALL_CONFIRMED
            RETURN StallConfirmed(E_STALL)
    ELSE:
        stall_time_ms = 0
    RETURN NoStall()
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> MONITORING : drive_active
    MONITORING --> MONITORING : no_edge_high_current_below_limit
    MONITORING --> IDLE : edges_detected_or_drive_off
    MONITORING --> STALL_CONFIRMED : stall_time_reached
    STALL_CONFIRMED --> IDLE : fault_cleared_or_drive_off
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| stall_time_ms | uint16 | 0-1000 ms; reset on Hall edge | 0 | Time with drive active, high current, no Hall edges. |
| last_edge_count | uint32 | snapshot edge count | 0 | Previous Hall edge count. |
| stall_limit_ms | uint16 | calibration | 100 *(illustrative)* | Qualification time. |
| stall_current_ma | uint16 | calibration | 12000 *(illustrative)* | Current threshold. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Stall confirmed | StallConfirmed E_STALL | ARCH-004 Interface View | Emit stall protection event, motion de-energizes motor |
| Hall feedback frozen | E_HALL_STUCK | ARCH-004 to ARCH-009 contract | Treat as no edges; stall path or Hall fault path triggers |

---

### Module: MOD-008 (FaultManager)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/door-module/swcs/fault-manager/src/FaultManager.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION FaultManager_Report(state, event):
    IF event.source_id INVALID OR event.fault_code UNKNOWN:
        event = MapToInternalFault(event.timestamp)
    entry = FindOrCreateFaultEntry(event.fault_code)
    IF event.severity = CRITICAL:
        entry.status = CONFIRMED
        entry.freeze_frame = BuildFreezeFrame(event)
        SetFaultFlag(entry.flag, TRUE)
        degraded_mode = SelectDegradedMode(entry.fault_code)
        QueueDtcStore(entry)
        RETURN Ok(DEGRADED_OR_SAFE)
    entry.debounce_counter = Min(entry.debounce_counter + event.step, CONFIRM_LIMIT)
    IF entry.debounce_counter >= CONFIRM_LIMIT:
        entry.status = CONFIRMED
        entry.freeze_frame = BuildFreezeFrame(event)
        SetFaultFlag(entry.flag, TRUE)
        degraded_mode = SelectDegradedMode(event.fault_code)
        QueueDtcStore(entry)
    ELSE:
        entry.status = DEBOUNCING
    RETURN Ok(state_view)

FUNCTION FaultManager_ClearDtc(dtc_mask, security_ok):
    IF security_ok = FALSE:
        RETURN Error(E_SECURITY_DENIED)
    FOR each entry matching dtc_mask:
        entry.status = CLEARED
        SetFaultFlag(entry.flag, FALSE)
        QueueDtcClear(entry)
    RecomputeDegradedMode()
    RETURN Ok(CLEARED)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> DEBOUNCING : fault_event_received
    DEBOUNCING --> DEBOUNCING : additional_fault_step
    DEBOUNCING --> NORMAL : pass_step_or_timeout_reset
    DEBOUNCING --> CONFIRMED : debounce_limit_reached
    CONFIRMED --> CLEARED : clear_dtc_with_security
    CONFIRMED --> SAFE_STOP : critical_fault_active
    SAFE_STOP --> CONFIRMED : safe_state_acknowledged
    CLEARED --> NORMAL : flags_recomputed
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| fault_table | array FaultEntry[16] | 16 entries; bounds checked | zeroed | Per-DTC debounce, status, flags, freeze frame. |
| fault_flags | bitmask uint16 | defined bits only | 0 | Shared flags consumed by motion and supervisor. |
| degraded_mode | enum | NONE, INHIBIT_AUTO_UP, SAFE_STOP, MOTOR_OFF | NONE | Highest-priority active degradation. |
| freeze_frame | struct | timestamp, state, position, voltage, hall/current snapshot | zeroed | Diagnostic context captured on confirmation. |
| nvm_retry_count | uint8 | 0-3 | 0 | Retry counter for failed DTC persistence. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Unknown fault code or source | E_UNKNOWN_FAULT | ARCH-005 internal | Map to internal fault, retain highest severity, set flag |
| DTC storage full | E_DTC_STORAGE_FULL | ARCH-005 Interface View | Overwrite oldest non-safety DTC; retain safety DTCs |
| Clear without security access | E_SECURITY_DENIED | ARCH-012 Interface View | Return NRC 0x33 and leave DTCs unchanged |
| Persistence write failure | E_NVM_WRITE_FAIL | ARCH-011 Interface View | Increment retry count, keep flag asserted, emit warning |

---

### Module: MOD-009 (ChildLockPolicy)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `ecus/door-module/swcs/child-lock/src/ChildLockPolicy.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION ChildLockPolicy_Authorize(request, lin_child_lock, local_child_lock, freshness_ms):
    IF lin_child_lock IS INVALID OR freshness_ms > 1000:
        effective_lock = LOCKED
        status = FAULT
    ELSE IF local_child_lock = ACTIVE:
        effective_lock = LOCKED
        status = LOCKED
    ELSE:
        effective_lock = lin_child_lock
        status = lin_child_lock
    IF request.source = REAR_LOCAL AND effective_lock = LOCKED:
        RETURN Authorization(authorized = FALSE, status = status)
    RETURN Authorization(authorized = TRUE, status = status)
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| effective_lock | enum | LOCKED, UNLOCKED | LOCKED | Resolved child-lock state after fail-locked defaults. |
| freshness_ms | uint16 | 0-65535 ms; compare to 1000 ms *(illustrative)* | 65535 | Age of LIN child-lock signal. |
| status | enum | LOCKED, UNLOCKED, FAULT | FAULT | Published child-lock status. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Stale LIN child-lock signal | E_CHILD_LOCK_STALE | ARCH-006 Interface View | Fail locked, report fault event to ARCH-005 |
| Invalid enum or missing input | E_BAD_REQUEST | ARCH-006 Interface View | Fail locked, authorized=false |
| Conflicting local and LIN child-lock state | none - deterministic priority | ARCH-006 Interface View | Locked if either source requests locked; report status |

---

### Module: MOD-010 (LinCommAdapter)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `ecus/door-module/swcs/lin-comm/src/LinCommAdapter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION LinCommAdapter_OnFrame(state, pid, data, checksum_valid, now_ms):
    process_command = FALSE
    process_status = FALSE
    IF checksum_valid = FALSE OR PidKnown(pid) = FALSE:
        error_count = error_count + 1
        RETURN Error(E_LIN_INVALID_FRAME)
    IF pid = CMD_FRAME_PID:
        cmd.source = LIN
        cmd.up = data[0].bit0
        cmd.down = data[0].bit1
        cmd.auto = data[0].bit2
        cmd.global_close = data[0].bit3
        cmd.child_lock = DecodeChildLock(data[1])
        cmd.seq = data[2]
        cmd.timestamp = now_ms
        last_valid_frame_ms = now_ms
        state = ACTIVE
        EmitCommand(cmd)
        EmitChildLock(cmd.child_lock)
    ELSE IF pid = UDS_RX_PID:
        EmitUdsRequest(data, now_ms)
    RETURN Ok()

FUNCTION LinCommAdapter_Tick(state, now_ms):
    IF state != TIMEOUT AND (now_ms - last_valid_frame_ms) >= 500:
        state = TIMEOUT
        EmitTimeout(E_LIN_TIMEOUT)
        RETURN Error(E_LIN_TIMEOUT)
    IF state = TIMEOUT AND last_valid_frame_ms updated:
        state = ACTIVE
    RETURN Ok()

FUNCTION LinCommAdapter_BuildStatus(now_ms, snapshot):
    IF snapshot.stale = TRUE:
        frame.flags = INVALID
    frame.position = snapshot.position
    frame.motion_state = snapshot.motion_state
    frame.fault_flags = snapshot.fault_flags
    frame.child_lock = snapshot.child_lock
    frame.seq = next_status_seq()
    RETURN frame
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> BUS_IDLE
    BUS_IDLE --> ACTIVE : valid_command_frame
    ACTIVE --> ACTIVE : valid_frame_received
    ACTIVE --> TIMEOUT : no_valid_frame_500ms
    TIMEOUT --> ACTIVE : valid_frame_received
    ACTIVE --> BUS_IDLE : sleep_command
    TIMEOUT --> BUS_IDLE : sleep_command
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| last_valid_frame_ms | uint32 | monotonic ms counter | 0 | Timestamp of last valid command/status frame. |
| error_count | uint16 | saturating | 0 | Count of checksum/PID errors. |
| rx_command | struct Command | 10 bytes | zeroed | Decoded LIN command snapshot. |
| timeout_ms | uint16 | calibration | 500 *(illustrative)* | Communication timeout. |
| cmd_frame_pid, uds_rx_pid | uint8 | configured 6-bit PID | config | LIN protected identifiers. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Invalid checksum or PID | E_LIN_INVALID_FRAME | ARCH-007 Interface View | Ignore frame, increment error count, no command emitted |
| No valid frame for timeout | E_LIN_TIMEOUT | ARCH-007 Interface View | Emit timeout event, safe stop requested, DTC queued |
| Malformed UDS payload | E_UDS_MALFORMED | ARCH-007 to ARCH-012 contract | Forward to diagnostic router with reject status for NRC 0x13 |

---

### Module: MOD-011 (PowerVoltageManager)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `ecus/door-module/swcs/power-mode/src/PowerVoltageManager.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION PowerVoltageManager_Update(state, adc_mv, now_ms):
    IF adc_mv < 0 OR adc_mv > 30000:
        voltage_state = UNDERVOLTAGE
        drive_enable = FALSE
        RETURN Error(E_SUPPLY_OUT_OF_RANGE)
    filtered_mv = IIR_FILTER(adc_mv, filtered_mv, 1/8)
    CASE state OF
        NORMAL:
            IF filtered_mv < 9000:
                state = UNDERVOLTAGE
            ELSE IF filtered_mv > 16000:
                state = OVERVOLTAGE
        UNDERVOLTAGE:
            IF filtered_mv >= 9500:
                state = NORMAL
        OVERVOLTAGE:
            IF filtered_mv <= 15500:
                state = NORMAL
    END CASE
    drive_enable = (state = NORMAL)
    EmitVoltageState(state, drive_enable, filtered_mv)

FUNCTION PowerVoltageManager_OnBrownout(state):
    state = BROWNOUT
    drive_enable = FALSE
    EmitBrownoutEvent()
    RETURN Ok()

FUNCTION PowerVoltageManager_TickIdle(state, idle_ms, timeout_ms):
    IF state = READY AND idle_ms >= timeout_ms:
        power_mode = STANDBY
    RETURN Ok()
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> UNDERVOLTAGE : filtered_below_9v
    NORMAL --> OVERVOLTAGE : filtered_above_16v
    NORMAL --> BROWNOUT : reset_brownout
    UNDERVOLTAGE --> NORMAL : filtered_at_least_9_5v
    OVERVOLTAGE --> NORMAL : filtered_at_most_15_5v
    BROWNOUT --> NORMAL : self_test_pass
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| filtered_mv | uint16 | 0-30000 mV | 0 | IIR-filtered supply voltage. |
| voltage_state | enum | NORMAL, UNDERVOLTAGE, OVERVOLTAGE, BROWNOUT | NORMAL | Debounced supply state. |
| drive_enable | bool | true only in NORMAL | FALSE | Drive enable output to motion controller. |
| under_threshold_mv | uint16 | calibration | 9000 *(illustrative)* | Undervoltage threshold. |
| over_threshold_mv | uint16 | calibration | 16000 *(illustrative)* | Overvoltage threshold. |
| hysteresis_mv | uint16 | calibration | 500 *(illustrative)* | Recovery hysteresis. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| ADC sample out of range | E_SUPPLY_OUT_OF_RANGE | ARCH-008 Interface View | Force UNDERVOLTAGE, drive_enable false, report fault |
| Brownout reset detected | BROWNOUT event | ARCH-008 to ARCH-005 contract | Invalidate normalization, store DTC, wait for self-test |
| Invalid filtered state or enum | E_BAD_REQUEST | ARCH-008 internal | Default drive_enable false and enter UNDERVOLTAGE |

---

### Module: MOD-012 (MotorHallHal)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/door-module/swcs/motor-hal/src/MotorHallHal.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION MotorHallHal_ApplyRequest(state, request):
    IF request.crc_valid = FALSE OR request.duty > 100 OR request.mode INVALID:
        outputs = OFF
        RETURN Error(E_BAD_REQUEST)
    IF request.seq <= last_applied_seq:
        RETURN Error(E_BAD_REQUEST)
    IF hbridge_fault_n = LOW:
        outputs = OFF
        state = FAULT
        RETURN Error(E_HBRIDGE_FAULT)
    IF request.mode != state.mode AND state.mode IN {FORWARD, REVERSE}:
        outputs = OFF
        deadtime_timer = DEADTIME_MS
        state = BRAKE
        RETURN Pending()
    CASE request.mode OF
        FORWARD: SetHalfBridges(high_side_A, low_side_B, duty = request.duty)
        REVERSE: SetHalfBridges(high_side_B, low_side_A, duty = request.duty)
        BRAKE:   SetLowSidesOn()
        COAST, OFF: SetAllOff()
    END CASE
    last_applied_seq = request.seq
    state = request.mode
    RETURN Ok()

FUNCTION MotorHallHal_OnHallEdge(channel, timestamp_us):
    IF (timestamp_us - last_edge_us) < 50:
        glitch_count = glitch_count + 1
        RETURN
    last_edge_us = timestamp_us
    UpdateQuadratureCount(channel)
    PublishSnapshotBuffered()

FUNCTION MotorHallHal_ReadCurrent(adc_counts):
    current_ma = (adc_counts - offset_counts) * scale_ma_per_count
    IF current_ma < 0 OR current_ma > 30000:
        RETURN Error(E_SAMPLE_OUT_OF_RANGE)
    PublishCurrentSample(current_ma)
    RETURN Ok(current_ma)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> FORWARD : forward_request
    IDLE --> REVERSE : reverse_request
    FORWARD --> BRAKE : reverse_request_or_stop
    REVERSE --> BRAKE : forward_request_or_stop
    BRAKE --> FORWARD : deadtime_elapsed_forward
    BRAKE --> REVERSE : deadtime_elapsed_reverse
    BRAKE --> IDLE : stop_request
    FORWARD --> FAULT : hbridge_fault_or_safe_override
    REVERSE --> FAULT : hbridge_fault_or_safe_override
    FAULT --> IDLE : fault_cleared_and_self_test
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| hbridge_state | enum | IDLE, FORWARD, REVERSE, BRAKE, FAULT | IDLE | Applied drive state. |
| last_applied_seq | uint16 | wraps; rejects stale repeats | 0 | Sequence of last accepted request. |
| deadtime_timer | uint16 | 0-100 ms | 0 | Remaining dead time before opposing drive. |
| hall_edge_count | int32 | increment/decrement by quadrature | 0 | Raw edge count. |
| last_edge_us | uint32 | 0-4294967295 us | 0 | Last accepted edge timestamp. |
| current_ma | uint16 | 0-30000 mA; range checked | 0 | Converted motor current. |
| snapshot_seq | uint16 | incremented on each publish | 0 | Double-buffer sequence counter. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Invalid mode/duty/CRC or stale sequence | E_BAD_REQUEST | ARCH-009 Interface View | Reject request, keep outputs OFF |
| H-bridge fault input asserted | E_HBRIDGE_FAULT | ARCH-009 Interface View | Force outputs OFF, state FAULT, emit fault event |
| Current sample out of range | E_SAMPLE_OUT_OF_RANGE | ARCH-009 Interface View | Do not publish invalid sample as valid; emit fault event |
| Hall open/short or stuck | E_HALL_FAULT | ARCH-009 Interface View | Mark snapshot invalid, emit Hall fault event |

---

### Module: MOD-013 (SwitchInputFilter)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/door-module/swcs/motor-hal/src/SwitchInputFilter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION SwitchInputFilter_Debounce(samples, sample_count, threshold, active_level):
    IF samples IS NULL OR sample_count = 0 OR threshold = 0:
        RETURN Error(E_BAD_REQUEST)
    active = 0
    FOR i = 0 TO Min(sample_count, 32) - 1:
        IF samples[i] = active_level:
            active = active + 1
    IF active >= threshold:
        RETURN Debounced(TRUE)
    RETURN Debounced(FALSE)
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| samples | const uint8[32] | each 0 or 1 | caller provided | Raw switch samples. |
| sample_count | uint8 | 1-32 | caller provided | Number of valid samples. |
| threshold | uint8 | 1-sample_count | calibration (10-30 ms equivalent) | Required active sample count. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Null samples or zero count/threshold | E_BAD_REQUEST | ARCH-009 Interface View | Return debounced false; do not drive motor |
| Sample count above buffer maximum | E_BAD_REQUEST | ARCH-009 internal | Clamp to 32 and report parameter error |

---

### Module: MOD-014 (SafetySupervisor)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `ecus/door-module/swcs/safety-supervisor/src/SafetySupervisor.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION SafetySupervisor_Cycle(state, heartbeats, motor_echo, hall_snapshot, position_delta, fault_flags):
    // Heartbeat window check
    FOR each required_task IN heartbeats:
        IF heartbeats[required_task].age_ms > HEARTBEAT_TIMEOUT_MS:
            EmitSupervisorEvent(HEARTBEAT_MISS, required_task)
            state = SAFE_STATE
    // Plausibility checks
    IF motor_echo.mode = FORWARD AND position_delta_direction = DOWN AND hall_snapshot.valid:
        EmitSupervisorEvent(PLAUSIBILITY_FAIL)
        state = SAFE_STATE
    IF motor_echo.mode != OFF AND fault_flags.critical = TRUE:
        EmitSupervisorEvent(CRITICAL_FAULT_DRIVE)
        state = SAFE_STATE
    IF state = SAFE_STATE:
        safe_state_request = ASSERTED
        EmitSafeStateOverride()
    ELSE IF state = WARN:
        safe_state_request = CLEARED
    RETURN state

FUNCTION SafetySupervisor_OnWatchdogService(state, task_id, seq):
    IF seq = expected_seq AND state != SAFE_STATE:
        last_good_service_ms = now_ms()
        RETURN Ok()
    state = SAFE_STATE
    EmitSupervisorEvent(WATCHDOG_VIOLATION)
    RETURN Error(E_PLAUSIBILITY_FAILED)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> WARN : heartbeat_late_or_plausibility_warning
    WARN --> NORMAL : window_clean_and_service_ok
    WARN --> SAFE_STATE : violation_confirmed
    NORMAL --> SAFE_STATE : heartbeat_miss_or_critical_fault
    SAFE_STATE --> SAFE_STATE : safe_state_asserted
    SAFE_STATE --> NORMAL : qualified_reset_and_self_test
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| state | enum | NORMAL, WARN, SAFE_STATE | NORMAL | Supervisor state. |
| safe_state_request | struct Override | assert/clear, counter, CRC | CLEARED | Override command to ARCH-009. |
| expected_seq | uint16 | increments per service | 0 | Watchdog service sequence. |
| heartbeat_timeout_ms | uint16 | calibration | 20 *(illustrative)* | Allowed heartbeat age. |
| plausibility_bound_mm_x4 | uint16 | calibration | 8 *(illustrative)* | Allowed position/drive mismatch. |
| supervisor_event_log | ring buffer [8] | bounded | empty | Recent supervisor events for freeze frame. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Heartbeat miss or plausibility mismatch | E_PLAUSIBILITY_FAILED | ARCH-010 Interface View | Assert safe-state override, enter SAFE_STATE, emit event |
| Watchdog sequence mismatch | E_WATCHDOG_VIOLATION | ARCH-010/ARCH-013 contract | Enter SAFE_STATE, request reset via watchdog policy |
| Safe-state acknowledge missing from HAL | E_SAFE_STATE_ACK_MISSING | ARCH-010 to ARCH-009 contract | Escalate to FAULT, keep override asserted, log event |

---

### Module: MOD-015 (NvmBlockStore)

**Parent Architecture Modules**: ARCH-011
**Target Source File(s)**: `ecus/door-module/swcs/nvm/src/NvmBlockStore.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION NvmBlockStore_Read(state, record_id):
    IF record_id INVALID:
        RETURN Error(E_BAD_REQUEST)
    primary = ReadPhysicalBlock(record_id, PRIMARY)
    IF Crc16(primary.payload) = primary.crc AND BoundsValid(primary) = TRUE:
        RETURN Ok(primary.payload, crc_ok = TRUE, source = PRIMARY)
    secondary = ReadPhysicalBlock(record_id, REDUNDANT)
    IF Crc16(secondary.payload) = secondary.crc AND BoundsValid(secondary) = TRUE:
        EmitNvmError(CRC_FAIL, record_id)
        RETURN Ok(secondary.payload, crc_ok = TRUE, source = REDUNDANT)
    EmitNvmError(BOTH_COPIES_BAD, record_id)
    RETURN Defaults(record_id, crc_ok = FALSE)

FUNCTION NvmBlockStore_Write(state, record_id, payload, length):
    IF length > MAX_RECORD_LEN OR record_id INVALID:
        RETURN Error(E_BAD_REQUEST)
    crc = Crc16(payload, length)
    generation = ReadGeneration(record_id) + 1
    WritePhysicalBlock(record_id, REDUNDANT, payload, crc, generation)
    IF VerifyReadback(record_id, REDUNDANT, payload, crc) = FALSE:
        EmitNvmError(WRITE_FAIL, record_id)
        RETURN Error(E_NVM_WRITE_FAIL)
    WritePhysicalBlock(record_id, PRIMARY, payload, crc, generation)
    IF VerifyReadback(record_id, PRIMARY, payload, crc) = FALSE:
        EmitNvmError(WRITE_FAIL, record_id)
        RETURN Error(E_NVM_WRITE_FAIL)
    RETURN Ok(written = TRUE)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> READING : read_request
    IDLE --> WRITING : write_request
    READING --> VERIFYING : primary_loaded
    VERIFYING --> IDLE : crc_ok_or_redundant_ok
    VERIFYING --> ERROR : both_copies_bad
    WRITING --> VERIFYING : write_complete
    ERROR --> IDLE : defaults_returned_and_event_emitted
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| record_id | enum | CALIBRATION, POSITION, DTC | CALIBRATION | Logical NVM record selector. |
| max_record_len | const uint16 | 64 bytes *(illustrative)* | compile time | Maximum record payload. |
| crc16 | uint16 | computed over record header and payload | 0 | Integrity check value. |
| generation | uint16 | monotonic; wraps with valid bit | 0 | Freshness/ordering counter. |
| primary_ok, redundant_ok | bool | per read | FALSE | Verification status of each copy. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Primary CRC fail, redundant valid | E_NVM_CRC_FAIL warning | ARCH-011 Interface View | Return redundant data, emit error event for logging |
| Both copies fail | E_NVM_CRC_FAIL | ARCH-011 Interface View | Return fail-safe defaults with crc_ok=false, emit calibration DTC |
| Write or read-back failure | E_NVM_WRITE_FAIL | ARCH-011 Interface View | Preserve previous valid copy, emit write-fail event |
| Invalid record id or length | E_BAD_REQUEST | ARCH-011 Interface View | Reject request, no memory access |

---

### Module: MOD-016 (DiagServiceRouter)

**Parent Architecture Modules**: ARCH-012
**Target Source File(s)**: `ecus/door-module/swcs/diag-service/src/DiagServiceRouter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION DiagServiceRouter_Handle(state, req):
    IF req.length INVALID OR req.sid UNKNOWN:
        RETURN Negative(req.sid, NRC_0x13_OR_0x11)
    SWITCH req.sid OF
        SID_0x19:
            snapshot = FaultDiagnostics_GetDtcSnapshot(req.subfunction, req.mask)
            RETURN Positive(0x59, snapshot)
        SID_0x22:
            DID = req.did
            IF DID = DID_WINDOW_STATUS OR DID_POSITION OR DID_SUPPLY OR DID_CAL_STATUS:
                data = RouteDidRead(DID)
                RETURN Positive(0x62, DID, data)
            RETURN Negative(0x22, NRC_0x31)
        SID_0x14:
            IF security_access_valid = FALSE:
                RETURN Negative(0x14, NRC_0x33)
            result = FaultManager_ClearDtc(req.group_of_dtc, security_access_valid)
            RETURN Positive(0x54, result)
        SID_0x31:
            IF security_access_valid = FALSE:
                RETURN Negative(0x31, NRC_0x33)
            IF req.rid != RID_NORMALIZATION OR preconditions_ok = FALSE:
                RETURN Negative(0x31, NRC_0x22)
            result = PositionManager_StartNormalizationRoutine(req.control_type)
            state = ROUTINE_ACTIVE
            RETURN Positive(0x71, RID_NORMALIZATION, result)
        SID_0x2F:
            IF security_access_valid = FALSE OR session != EXTENDED:
                RETURN Negative(0x2F, NRC_0x33)
            IF motion_active = TRUE:
                RETURN Negative(0x2F, NRC_0x22)
            RETURN Positive(0x6F, ActuatorControl(req))
        DEFAULT:
            RETURN Negative(req.sid, NRC_0x11)
    END SWITCH
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PROCESSING : uds_request_received
    PROCESSING --> IDLE : positive_or_negative_response
    PROCESSING --> ROUTINE_ACTIVE : normalization_start_accepted
    ROUTINE_ACTIVE --> PROCESSING : routine_stop_or_results_request
    ROUTINE_ACTIVE --> IDLE : routine_complete_or_timeout
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| session | enum | DEFAULT, EXTENDED, PROGRAMMING | DEFAULT | Current diagnostic session. |
| security_access_valid | bool | false until seed/key unlocked | FALSE | Security state for protected services. |
| routine_state | enum | IDLE, RUNNING, COMPLETE, FAILED | IDLE | Normalization routine state. |
| response_buffer | uint8[64] | bounded by transport | empty | Positive/negative response payload. |
| p2_timer_ms | uint16 | 0-5000 ms | 0 | Response latency budget tracker. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| Unknown SID | NRC 0x11 serviceNotSupported | ARCH-012 Interface View | Negative response, no state change |
| Unknown DID/RID | E_REQUEST_OUT_OF_RANGE | NRC 0x31 | Negative response, no state change |
| Security not unlocked | E_SECURITY_DENIED | NRC 0x33 | Negative response, no action performed |
| Preconditions not met for routine/actuator | E_CONDITIONS_NOT_CORRECT | NRC 0x22 | Negative response, no action performed |

---

### Module: MOD-017 (RuntimePlatform)

**Parent Architecture Modules**: ARCH-013
**Target Source File(s)**: `ecus/door-module/swcs/runtime/src/RuntimePlatform.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION RuntimePlatform_Init():
    ConfigureOsSchedule(ticks = {5, 10, 20, 100} ms)   // illustrative periods
    InitializeTaskHeartbeats()
    InitializeCrcTable()
    watchdog_window_ms = 50
    state = RUN
    RETURN Ok()

FUNCTION RuntimePlatform_Crc16(data, length, seed):
    IF data IS NULL OR length > 256:
        RETURN Error(E_BAD_REQUEST)
    crc = seed XOR 0xFFFF
    FOR each byte IN data[0..length-1]:
        crc = crc XOR (byte << 8)
        FOR bit = 1 TO 8:
            IF (crc AND 0x8000) != 0:
                crc = (crc << 1) XOR 0x1021
            ELSE:
                crc = crc << 1
            crc = crc AND 0xFFFF
    RETURN Ok(crc XOR 0xFFFF)

FUNCTION RuntimePlatform_ServiceWatchdog(task_id, seq, heartbeat_mask):
    IF seq != expected_watchdog_seq OR heartbeat_mask != REQUIRED_TASKS:
        EmitWatchdogViolation(task_id)
        RETURN Error(E_WATCHDOG_VIOLATION)
    expected_watchdog_seq = expected_watchdog_seq + 1
    KickHardwareWatchdog(WATCHDOG_MAGIC)
    RETURN Ok()
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> STARTUP
    STARTUP --> RUN : init_and_self_test_ok
    RUN --> RUN : schedule_tick_and_crc_service
    RUN --> SAFE_STATE : watchdog_or_timing_violation
    SAFE_STATE --> STARTUP : reset_after_fault
    RUN --> STANDBY_SCHEDULE : sleep_request
    STANDBY_SCHEDULE --> RUN : wake_request
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| state | enum | STARTUP, RUN, SAFE_STATE | STARTUP | Runtime platform state. |
| expected_watchdog_seq | uint16 | monotonic wrap | 0 | Expected watchdog service sequence. |
| heartbeat_mask | uint16 | one bit per required task | 0 | Healthy heartbeat bitmap. |
| crc_table | const uint16[256] | 512 bytes ROM | compile time | CRC-16 lookup table. |
| stack_watermarks | uint16[TASKS] | bytes; monitored | 0 | Per-task stack high-water marks. |
| timing_budget_ms | uint16[TASKS] | calibration | 5/10/20/100 | Task period budgets. |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|-----------------|----------------------|----------------------|----------|
| CRC input null or length above 256 | E_BAD_REQUEST | ARCH-013 Interface View | Reject request, no table access |
| Watchdog sequence mismatch or late kick | E_WATCHDOG_VIOLATION | ARCH-013 Interface View | Emit supervisor event, enter SAFE_STATE, reset via watchdog |
| Task deadline miss | E_TIMING_VIOLATION | ARCH-013 to ARCH-010 contract | Notify supervisor, trigger safe-state escalation |
| Stack watermark exceeds budget | E_STACK_OVERFLOW | ARCH-013 Interface View | Notify supervisor, force safe state and reset |

---

## Complexity Constraints (MISRA C/C++ / CERT-C)

| MOD ID | Cyclomatic Complexity Limit | MISRA/CERT-C Rules | Deviations |
|--------|----------------------------|-------------------|------------|
| MOD-001 to MOD-017 | <= 10 per function (illustrative) | MISRA C:2012/C:2025 applicable rules; no dynamic allocation; fixed-size loops; explicit switch defaults | None planned; any deviation requires safety-manager approval and static-analysis record |

## Memory Management (DO-178C / ISO 26262)

| MOD ID | Dynamic Allocation | Unbounded Loops | Max Stack Depth |
|--------|-------------------|----------------|-----------------|
| MOD-001 to MOD-017 | None after initialization | None; all loops bounded by constants (sensor window 16/32, fault table 16, CRC length 256) | <= 4 KB per task *(illustrative; verified by linker map and OS stack monitor)* |

## Single Entry/Exit (DO-178C Level A)

| MOD ID | Entry Points | Exit Points | Guard Clause Strategy |
|--------|-------------|------------|----------------------|
| MOD-001 to MOD-017 | 1 public entry per function | 1 return per function where practical *(illustrative)* | Early guard returns for invalid input mapped to explicit error codes; complex functions may use single-exit restructuring per coding guideline |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Module Designs (MOD) | 17 (17 active, 0 deprecated, 0 suspect) |
| External Modules (`[EXTERNAL]`) | 0 |
| Cross-Cutting Modules (`[CROSS-CUTTING]`) | 1 (MOD-017 under ARCH-013) |
| Stateful Modules | 13 |
| Stateless Modules | 4 |
| Total Parent Architecture Modules Covered | 13 / 13 (100%) (active items only) |
| Modules with Pseudocode | 17 / 17 (100%) |
| **Forward Coverage (ARCH to MOD)** | **100%** |

## Derived Modules

None - all modules trace to existing architecture modules. `MOD-017` inherits the `[CROSS-CUTTING]` nature of `ARCH-013` and provides the shared scheduler, CRC-16 routine, and watchdog service. Learning, anti-pinch qualification, and calibration records are allocated to existing modules (`MOD-003`, `MOD-005`, `MOD-015`, `MOD-016`) without introducing new architecture modules.
