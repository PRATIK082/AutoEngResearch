# Module Design: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/architecture-design.md`

## Overview

This module design decomposes the ten architecture modules of Automatic Low-Beam Control into eleven implementable low-level modules (MOD-001 to MOD-011) allocated to the BCM software component `SWC-BCM-LIGHT`, the lighting-driver software component `SWC-LIGHT-BEAM` and a shared security logging utility. Each module specifies its algorithmic logic as pseudocode, its state machine where stateful, its internal data structures and its error handling mapped to the architecture interface contracts. Requirements are detailed enough that implementation is a translation exercise without further design decisions.

Source paths are planned implementation locations under the repository root; this repository currently contains the specification package and handbook/ECU documentation, not the C source tree.

## ID Schema

- **Module Design**: `MOD-NNN` - sequential identifier for each module (3-digit zero-padded).
- **Parent Architecture Modules**: comma-separated `ARCH-NNN` list per module (authoritative for traceability).
- **Target Source File(s)**: comma-separated planned file paths mapping to the future codebase.
- Example: `MOD-004` with parent architecture module `ARCH-003` implements the lighting state machine.
- `[CROSS-CUTTING]` modules inherit the cross-cutting tag of their parent architecture module.

## Module Designs

### Module: MOD-001 (Switch Input Parser)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `src/bcm/swc_bcm_light/SwitchInputParser.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION SwitchInputParser_Init() -> void:
    state = SW_INIT
    lastCounter = 0
    lastFrameMs = 0
    invalidCount = 0
    output = {pos: OFF, valid: false, timestamp: 0}

FUNCTION SwitchInputParser_OnFrame(rawFrame, nowMs) -> void:
    IF rawFrame.length != EXPECTED_LEN:
        HandleInvalidFrame(E_LENGTH, nowMs)
        RETURN
    IF E2E_Check(rawFrame.crc, rawFrame.counter, rawFrame.dataId) == FAIL:
        HandleInvalidFrame(E_CRC, nowMs)
        RETURN
    IF rawFrame.counter == lastCounter:
        HandleInvalidFrame(E_COUNTER, nowMs)
        RETURN
    IF rawFrame.position > SW_POSITION_MAX:
        HandleInvalidFrame(E_RANGE, nowMs)
        RETURN
    lastCounter = rawFrame.counter
    lastFrameMs = nowMs
    output.pos = rawFrame.position
    output.timestamp = nowMs
    output.valid = true
    invalidCount = 0
    state = SW_VALID

FUNCTION SwitchInputParser_10ms(nowMs) -> NormalizedSwitchState:
    IF state == SW_VALID AND (nowMs - lastFrameMs) > SWITCH_TIMEOUT_MS:
        state = SW_TIMEOUT
        output.valid = false
        EmitSwitchFaultEvent(E_TIMEOUT, nowMs)
    IF state == SW_TIMEOUT AND (nowMs - lastFrameMs) > SWITCH_TIMEOUT_MS:
        EmitSwitchFaultEvent(E_TIMEOUT, nowMs) only on first timeout transition
    RETURN output

FUNCTION HandleInvalidFrame(reason, nowMs) -> void:
    invalidCount = invalidCount + 1
    state = SW_INVALID
    output.valid = false
    IF invalidCount >= INVALID_CONFIRM_COUNT:
        EmitSwitchFaultEvent(reason, nowMs)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> SW_INIT
    SW_INIT --> SW_VALID : valid_frame
    SW_VALID --> SW_VALID : valid_frame
    SW_VALID --> SW_INVALID : crc_or_counter_or_range_error
    SW_VALID --> SW_TIMEOUT : no_frame_50ms
    SW_INVALID --> SW_VALID : valid_frame
    SW_INVALID --> SW_TIMEOUT : no_frame_50ms
    SW_TIMEOUT --> SW_VALID : valid_frame
    SW_TIMEOUT --> SW_TIMEOUT : no_frame
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `SwitchParserState` | INIT, VALID, INVALID, TIMEOUT | SW_INIT | Parser lifecycle state |
| `lastCounter` | uint8 | 0..255, wraps | 0 | Last accepted E2E rolling counter |
| `lastFrameMs` | uint32 | 0..0xFFFFFFFF ms | 0 | Timestamp of last valid frame |
| `invalidCount` | uint8 | 0..255, saturating | 0 | Consecutive invalid frame counter |
| `output` | struct `NormalizedSwitchState` | pos enum + valid bool + uint32 timestamp | OFF, false, 0 | Published switch state |
| `SWITCH_TIMEOUT_MS` | constant uint16 | 50 ms (illustrative) | compile-time | Reception timeout |
| `INVALID_CONFIRM_COUNT` | constant uint8 | 2 (illustrative) | compile-time | Fault confirmation threshold |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Frame length wrong | `E_LENGTH` | ARCH-001 Input `LightSwitchSts` constraints | Reject frame, increment invalidCount, mark output invalid |
| CRC mismatch | `E_CRC` | ARCH-001 `E_SWITCH_FRAME_INVALID` | Reject frame, mark output invalid, emit fault after confirmation |
| Rolling counter repeated | `E_COUNTER` | ARCH-001 Input constraints | Reject frame, mark output invalid |
| Position enum out of range | `E_RANGE` | ARCH-001 Input constraints | Reject frame, mark output invalid |
| No frame for > 50 ms | `E_TIMEOUT` | ARCH-001 `SwitchFaultEvent` | Mark output invalid, emit timeout fault event once per timeout |

---

### Module: MOD-002 (Ambient Lux Filter and Hysteresis Engine)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `src/bcm/swc_bcm_light/AmbientLightFilter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION AmbientLightFilter_Init(params) -> void:
    state = BRIGHT
    darkness = false
    filteredLux = 0
    darkElapsedMs = 0
    brightElapsedMs = 0
    tunnelElapsedMs = 0
    load(params)

FUNCTION AmbientLightFilter_10ms(sample, nowMs, params) -> AmbientLightCondition:
    IF sample.valid == false:
        ResetTimers()
        IF state != BRIGHT:
            state = BRIGHT
        darkness = false
        RETURN {0, false, 0, state}
    filteredLux = RoundedAverage(filteredLux, sample.lux, FILTER_ALPHA)
    CASE state OF:
        BRIGHT:
            IF filteredLux <= params.onThresholdLux:
                darkElapsedMs = darkElapsedMs + TASK_PERIOD_MS
                IF darkElapsedMs >= params.onDebounceMs:
                    state = DARK
                    darkness = true
            ELSE:
                darkElapsedMs = 0
            brightElapsedMs = 0
            tunnelElapsedMs = 0
        DARK:
            darkElapsedMs = 0
            IF filteredLux > params.offThresholdLux:
                state = TUNNEL_HOLD
                tunnelElapsedMs = 0
                brightElapsedMs = 0
            ELSE:
                darkness = true
        TUNNEL_HOLD:
            IF filteredLux <= params.onThresholdLux:
                state = DARK
                darkness = true
                tunnelElapsedMs = 0
                brightElapsedMs = 0
            ELSE IF filteredLux > params.offThresholdLux:
                tunnelElapsedMs = tunnelElapsedMs + TASK_PERIOD_MS
                IF tunnelElapsedMs >= params.tunnelMs:
                    state = OFF_DELAY
                    brightElapsedMs = 0
            ELSE:
                IF filteredLux <= params.offThresholdLux:
                    state = DARK
                    darkness = true
                tunnelElapsedMs = 0
        OFF_DELAY:
            IF filteredLux <= params.onThresholdLux:
                darkElapsedMs = darkElapsedMs + TASK_PERIOD_MS
                IF darkElapsedMs >= params.onDebounceMs:
                    state = DARK
                    darkness = true
                    brightElapsedMs = 0
            ELSE IF filteredLux > params.offThresholdLux:
                darkElapsedMs = 0
                brightElapsedMs = brightElapsedMs + TASK_PERIOD_MS
                IF brightElapsedMs >= params.offDelayMs:
                    state = BRIGHT
                    darkness = false
            ELSE:
                darkElapsedMs = 0
    RETURN {filteredLux, darkness, ComputeConfidence(sample), state}

FUNCTION ResetTimers() -> void:
    darkElapsedMs = 0
    brightElapsedMs = 0
    tunnelElapsedMs = 0
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> BRIGHT
    BRIGHT --> DARK : lux_le_1000_for_debounce
    BRIGHT --> BRIGHT : lux_between_thresholds
    DARK --> DARK : lux_between_thresholds
    DARK --> TUNNEL_HOLD : lux_gt_7000
    TUNNEL_HOLD --> DARK : lux_le_1000
    TUNNEL_HOLD --> DARK : lux_between_thresholds
    TUNNEL_HOLD --> OFF_DELAY : bright_persists_past_tunnel
    OFF_DELAY --> DARK : lux_le_1000_for_debounce
    OFF_DELAY --> OFF_DELAY : lux_between_thresholds
    OFF_DELAY --> BRIGHT : off_delay_expired
    DARK --> BRIGHT : invalid_sample_reset
    TUNNEL_HOLD --> BRIGHT : invalid_sample_reset
    OFF_DELAY --> BRIGHT : invalid_sample_reset
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `FilterState` | BRIGHT, DARK, TUNNEL_HOLD, OFF_DELAY | BRIGHT | Hysteresis/tunnel state |
| `filteredLux` | uint32 | 0..200000 lux | 0 | Low-pass filtered illuminance |
| `darkness` | bool | true/false | false | Debounced darkness decision |
| `darkElapsedMs` | uint32 | 0..600000 ms, saturating | 0 | Time below ON threshold |
| `brightElapsedMs` | uint32 | 0..600000 ms, saturating | 0 | Time above OFF threshold |
| `tunnelElapsedMs` | uint32 | 0..600000 ms, saturating | 0 | Time above OFF threshold in tunnel hold |
| `params` | struct `CalibrationParams` | on <= 1000 lux, off >= 7000 lux, offDelay 5000..300000 ms | validated calibration | Thresholds and timers |
| `TASK_PERIOD_MS` | constant uint8 | 10 ms (illustrative) | compile-time | Evaluation period |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Sample marked invalid | `E_SAMPLE_INVALID` | ARCH-002 Input `RlsAmbientLight` validity | Reset timers and state to BRIGHT, darkness false |
| Filtered lux exceeds range | `E_FILTER_RANGE` | ARCH-002 Output constraints | Clamp to 200000 lux, confidence zero |
| Calibration thresholds inconsistent | `E_PARAM_INVALID` | ARCH-002 Input `CalibrationParams` | Reject update and keep last valid parameters |

---

### Module: MOD-003 (Sensor Fault Classifier)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `src/bcm/swc_bcm_light/SensorFaultClassifier.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION SensorFaultClassifier_Init() -> void:
    state = VALID
    lastRaw = 0
    lastCounter = 0
    stuckElapsedMs = 0
    suspectCount = 0
    validHealMs = 0

FUNCTION SensorFaultClassifier_OnFrame(raw, nowMs) -> SampleResult:
    IF raw.length != EXPECTED_LEN: RETURN Fault(E_LENGTH, raw)
    IF E2E_Check(raw.crc, raw.counter, raw.dataId) == FAIL: RETURN Fault(E_CRC, raw)
    IF raw.counter == lastCounter: RETURN Fault(E_COUNTER, raw)
    IF raw.status == STATUS_SHORT: RETURN Fault(E_SHORT, raw)
    IF raw.status == STATUS_OPEN: RETURN Fault(E_OPEN, raw)
    IF raw.status == STATUS_INVALID: RETURN Fault(E_INVALID, raw)
    IF raw.rawLux == 0xFFFF OR raw.rawLux > MAX_RAW_LUX: RETURN Fault(E_RANGE, raw)
    lux = raw.rawLux * 1
    IF lastRaw != 0 AND ABS(lux - lastRaw) > MAX_STEP_LUX:
        suspectCount = suspectCount + 1
        IF suspectCount >= STEP_CONFIRM_COUNT:
            RETURN Fault(E_IMPLAUSIBLE_STEP, raw)
        RETURN Suspect(raw)
    IF lux == lastRaw:
        stuckElapsedMs = stuckElapsedMs + FRAME_PERIOD_MS
        IF stuckElapsedMs >= STUCK_TIMEOUT_MS:
            RETURN Fault(E_IMPLAUSIBLE_STUCK, raw)
    ELSE:
        stuckElapsedMs = 0
    lastRaw = lux
    lastCounter = raw.counter
    IF state == FAULT:
        validHealMs = validHealMs + FRAME_PERIOD_MS
        IF validHealMs >= SENSOR_HEAL_MS:
            state = VALID
            EmitHealed()
    ELSE:
        state = VALID
        suspectCount = 0
    RETURN Valid(lux)

FUNCTION SensorFaultClassifier_10ms(nowMs) -> void:
    IF lastFrameMs != 0 AND (nowMs - lastFrameMs) > SENSOR_TIMEOUT_MS:
        state = FAULT
        EmitSensorFaultEvent(E_TIMEOUT, nowMs)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> VALID
    VALID --> SUSPECT : soft_implausible_event
    SUSPECT --> VALID : valid_frame
    SUSPECT --> FAULT : plausibility_confirm_count
    VALID --> FAULT : hard_fault
    FAULT --> FAULT : fault_persists
    FAULT --> VALID : heal_time_valid_frames
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `ClassifierState` | VALID, SUSPECT, FAULT | VALID | Classifier state |
| `lastRaw` | uint16 | 0..65535 | 0 | Previous raw lux value |
| `lastCounter` | uint8 | 0..255 | 0 | Previous rolling counter |
| `stuckElapsedMs` | uint32 | 0..STUCK_TIMEOUT_MS | 0 | Unchanged value duration |
| `suspectCount` | uint8 | 0..255 | 0 | Consecutive step violations |
| `validHealMs` | uint32 | 0..SENSOR_HEAL_MS | 0 | Valid frame time during fault |
| `MAX_RAW_LUX` | constant uint16 | 200000 lux, 0xFFFF invalid | compile-time | Raw range limit |
| `MAX_STEP_LUX` | constant uint16 | 100000 lux (illustrative) | compile-time | Step plausibility limit |
| `STUCK_TIMEOUT_MS` | constant uint16 | 1000 ms (illustrative) | compile-time | Stuck value timeout |
| `SENSOR_HEAL_MS` | constant uint16 | 5000 ms (illustrative) | compile-time | Heal duration |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| CRC or counter error | `E_CRC`, `E_COUNTER` | ARCH-002 `E_SENSOR_INVALID` | Reject band, emit `SensorFaultEvent` invalid |
| Electrical short/open status | `E_SHORT`, `E_OPEN` | ARCH-002 `SensorFaultEvent` | Reject frame, emit fault, keep darkness false |
| Out-of-range or 0xFFFF | `E_RANGE` | ARCH-002 `E_SENSOR_INVALID` | Reject frame, emit fault |
| Step or stuck implausibility | `E_IMPLAUSIBLE_STEP`, `E_IMPLAUSIBLE_STUCK` | ARCH-002 `E_SENSOR_IMPLAUSIBLE` | Confirm after counters, emit fault, darkness false |
| Frame gap > 60 ms | `E_TIMEOUT` | ARCH-002 `E_SENSOR_TIMEOUT` | Emit timeout fault once, invalidate sample |

---

### Module: MOD-004 (Lighting Mode State Machine)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `src/bcm/swc_bcm_light/LightingModeStateMachine.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION LightingStateMachine_Init() -> void:
    state = OFF
    lastMode = OFF
    requestCounter = 0

FUNCTION LightingStateMachine_Evaluate(input, nowMs) -> LampModeRequest:
    // Priority 1: power mode and manual OFF
    IF input.powerReady == false OR input.switch.valid == false:
        IF input.switch.valid == false:
            next = FAULT
        ELSE IF input.switch.pos == OFF:
            next = OFF
        ELSE IF state == FAULT:
            next = FAULT
        ELSE:
            next = OFF
        RETURN Apply(next, FALLBACK_POSITION_IF_FAULT)
    // Priority 2: active fault override (manual override still respected)
    IF input.faultOverride.active == true:
        IF input.switch.pos == LOW_BEAM:
            next = LOW_BEAM
        ELSE IF input.switch.pos == POSITION OR input.switch.pos == AUTO:
            next = POSITION
        ELSE:
            next = OFF
        RETURN Apply(next, input.faultOverride.active)
    // Priority 3: manual switch positions
    IF input.switch.pos == LOW_BEAM:
        RETURN Apply(LOW_BEAM, false)
    IF input.switch.pos == POSITION:
        RETURN Apply(POSITION, false)
    IF input.switch.pos == OFF:
        RETURN Apply(OFF, false)
    // AUTO position
    IF input.switch.pos == AUTO:
        IF input.darkness.valid == false:
            RETURN Apply(FAULT, true)
        IF input.darkness.dark == true:
            RETURN Apply(LOW_BEAM, false)
        RETURN Apply(DRL, false)
    RETURN Apply(OFF, true)

FUNCTION Apply(newState, degraded) -> LampModeRequest:
    IF IsAllowedTransition(state, newState) == false:
        LogInvalidTransition(state, newState)
        newState = OFF
    state = newState
    requestCounter = requestCounter + 1
    RETURN MapStateToRequest(state, degraded, requestCounter)
```

Transition table (evaluated by `IsAllowedTransition`): any state may go to OFF or FAULT; FAULT may go to OFF, POSITION, DRL, LOW_BEAM; POSITION to DRL, LOW_BEAM, OFF, FAULT; DRL to LOW_BEAM, POSITION, OFF, FAULT; LOW_BEAM to DRL, POSITION, OFF, FAULT; OFF to POSITION, DRL, LOW_BEAM, FAULT.

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> POSITION : switch_position
    OFF --> DRL : ready_auto_bright
    OFF --> LOW_BEAM : ready_auto_dark
    OFF --> FAULT : switch_invalid_or_auto_unavailable
    POSITION --> DRL : ready_auto_bright
    POSITION --> LOW_BEAM : ready_auto_dark
    POSITION --> OFF : switch_off_or_not_ready
    POSITION --> FAULT : active_fault
    DRL --> LOW_BEAM : ready_auto_darkness
    DRL --> POSITION : auto_fault_fallback
    DRL --> OFF : switch_off_or_not_ready
    DRL --> FAULT : active_fault
    LOW_BEAM --> DRL : bright_after_off_delay
    LOW_BEAM --> POSITION : auto_fault_fallback
    LOW_BEAM --> OFF : switch_off_or_not_ready
    LOW_BEAM --> FAULT : active_fault
    FAULT --> POSITION : fault_active_auto_fallback
    FAULT --> LOW_BEAM : healed_ready_dark_or_manual
    FAULT --> DRL : healed_ready_bright
    FAULT --> OFF : switch_off_or_not_ready
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `LightingState` | OFF, POSITION, DRL, LOW_BEAM, FAULT | OFF | Current lighting state |
| `lastMode` | enum `LightingState` | 0..4 | OFF | Previous state for transition validation |
| `requestCounter` | uint8 | 0..255, wraps | 0 | E2E request counter sent to ARCH-004 |
| `transitionTable` | constant bool[5][5] | 25 entries | compile-time | Allowed transition matrix |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Disallowed transition requested | `E_INVALID_TRANSITION` | ARCH-003 Exception contract | Keep OFF, log event, increment error counter |
| Invalid switch state | `E_SWITCH_INVALID` | ARCH-003 Input constraint | Enter FAULT with POSITION fallback |
| Missing darkness validity in AUTO | `E_DARKNESS_INVALID` | ARCH-003 Input constraint | Enter FAULT with POSITION fallback |
| Stale power status | `E_POWER_STALE` | ARCH-003 Input freshness | Fail to OFF until timing status is fresh |

---

### Module: MOD-005 (Lamp Request Mapper and Telltale Encoder)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `src/bcm/swc_bcm_light/LampCommandMapper.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION MapModeToChannels(mode, degraded) -> uint16:
    mask = 0
    CASE mode OF:
        OFF:
            mask = 0
        POSITION:
            mask = CH_POSITION_LEFT | CH_POSITION_RIGHT | CH_POSITION_TAIL
        DRL:
            mask = CH_POSITION_LEFT | CH_POSITION_RIGHT | CH_DRL_LEFT | CH_DRL_RIGHT
        LOW_BEAM:
            mask = CH_POSITION_LEFT | CH_POSITION_RIGHT | CH_POSITION_TAIL | CH_LOW_BEAM_LEFT | CH_LOW_BEAM_RIGHT
        FAULT:
            mask = CH_POSITION_LEFT | CH_POSITION_RIGHT | CH_POSITION_TAIL
    IF degraded == true AND (mask & CH_LOW_BEAM_MASK) != 0:
        mask = mask & ~CH_LOW_BEAM_MASK
    RETURN mask

FUNCTION EncodeTelltale(mode, lampReport, faultRequest) -> TelltaleFrame:
    frame = { lowBeamOn: false, fault: false, counter: nextCounter(), crc: 0 }
    IF faultRequest.telltaleFault == true:
        frame.fault = true
    IF mode == LOW_BEAM AND lampReport.lowBeamApplied == true:
        frame.lowBeamOn = true
    ELSE IF mode == LOW_BEAM AND lampReport.lowBeamApplied == false AND faultRequest.dtcActive == true:
        frame.fault = true
    frame.crc = Crc8(frame.payload)
    RETURN frame
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `CH_*` | constant uint16 masks | 6 channels + tail mask | compile-time | Channel bit definitions |
| `telltaleCounter` | uint8 | 0..255, wraps | 0 | Body CAN telltale frame counter |
| `frame` | struct `TelltaleFrame` | 8 bytes | zeroed | Encoded telltale/status payload |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Unknown mode enum | `E_MODE_RANGE` | ARCH-004 Input `LampModeRequest` | Return OFF mask with zero channels |
| Channel mask out of range | `E_MASK_RANGE` | ARCH-004 Output constraints | Clamp to valid 6-channel mask |
| CRC computation failure | `E_CRC_CALC` | ARCH-004 Output E2E constraints | Force telltale fault bit and return error |

---

### Module: MOD-006 (Driver Feedback and Lamp Fault Monitor)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `src/lighting_driver/swc_light_beam/LampFaultMonitor.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION LampFaultMonitor_Init() -> void:
    FOR each channel IN channels:
        channelState = CH_OFF
        retryCount = 0
        cooldownMs = 0
        faultClass = NONE

FUNCTION LampFaultMonitor_OnFeedback(ch, fb, nowMs) -> void:
    IF fb.e2eValid == false OR fb.stale == true:
        MarkChannelUnknown(ch)
        EmitLampFaultEvent(ch, E_FEEDBACK_STALE, nowMs)
        RETURN
    IF fb.current > CH_OVERCURRENT_LIMIT:
        faultClass = OVERCURRENT
    ELSE IF fb.openLoad == true:
        faultClass = OPEN_LOAD
    ELSE IF fb.shortToGround == true OR fb.shortToBattery == true:
        faultClass = SHORT
    ELSE IF fb.temperature > TEMP_SHUTDOWN_C:
        faultClass = OVERTEMP
    ELSE IF fb.internalFault == true:
        faultClass = INTERNAL
    ELSE:
        faultClass = NONE
    IF faultClass != NONE:
        HandleChannelFault(ch, faultClass, nowMs)
    ELSE IF channelState == CH_FAULT:
        HealChannelIfStable(ch, nowMs)

FUNCTION HandleChannelFault(ch, faultClass, nowMs) -> void:
    IF faultClass == OVERTEMP OR faultClass == INTERNAL:
        channelState = CH_COOLDOWN
        EmitLampFaultEvent(ch, faultClass, nowMs)
        RETURN
    IF retryCount < MAX_RETRIES:
        IF channelState != CH_RETRY_WAIT:
            channelState = CH_RETRY_WAIT
            cooldownMs = COOLDOWN_MS
        ELSE IF cooldownMs == 0:
            retryCount = retryCount + 1
            channelState = CH_ON
            EmitRetryRequest(ch)
    ELSE:
        channelState = CH_FAULT
        EmitLampFaultEvent(ch, faultClass, nowMs)

FUNCTION LampFaultMonitor_10ms(nowMs) -> LampHealthStatus:
    FOR each channel:
        IF channelState == CH_RETRY_WAIT AND cooldownMs > 0:
            cooldownMs = cooldownMs - TASK_PERIOD_MS
    RETURN BuildLampHealthStatus()
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> CH_OFF
    CH_OFF --> CH_ON : command_on_ok
    CH_ON --> CH_OFF : command_off
    CH_ON --> CH_RETRY_WAIT : load_fault_retry_left
    CH_RETRY_WAIT --> CH_ON : cooldown_elapsed
    CH_ON --> CH_FAULT : retry_limit_reached
    CH_ON --> CH_COOLDOWN : overtemp_or_internal_fault
    CH_COOLDOWN --> CH_FAULT : fault_persists
    CH_COOLDOWN --> CH_OFF : fault_cleared_command_off
    CH_FAULT --> CH_OFF : fault_cleared_and_command_off
    CH_FAULT --> CH_ON : fault_cleared_and_command_on
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `channel[6]` | struct `ChannelMonitor` | 6 channels | CH_OFF, retry 0 | Per-channel state and counters |
| `retryCount` | uint8 | 0..3 | 0 | Failed retry attempts |
| `cooldownMs` | uint32 | 0..1000 ms | 0 | Retry/thermal cooldown timer |
| `faultClass` | enum | NONE..INTERNAL | NONE | Last confirmed fault class |
| `MAX_RETRIES` | constant uint8 | 3 (illustrative) | compile-time | Retry limit |
| `COOLDOWN_MS` | constant uint16 | 1000 ms (illustrative) | compile-time | Cooldown period |
| `TEMP_SHUTDOWN_C` | constant int16 | per driver hardware spec (illustrative) | compile-time | Overtemperature threshold |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Stale or invalid feedback | `E_FEEDBACK_STALE` | ARCH-005 Exception contract | Mark channel unknown, emit fault event |
| Open load / short / overcurrent | `E_CHANNEL_FAULT` | ARCH-005 `LampFaultEvent` | Retry up to limit then de-energize, emit fault |
| Overtemperature / internal fault | `E_DRIVER_FAULT` | ARCH-005 `LampFaultEvent` | Enter cooldown/fault without retry while hot |
| Retry limit reached | `E_RETRY_EXHAUSTED` | ARCH-005 Output `LampHealthStatus` | Set channel to CH_FAULT, report unhealthy |

---

### Module: MOD-007 (Fault Aggregator and Limp-Home Policy)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `src/bcm/swc_bcm_light/FaultAggregator.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION FaultAggregator_Init() -> void:
    state = NORMAL
    activeMask = 0
    faultQueue = empty bounded queue
    healElapsedMs = 0

FUNCTION FaultAggregator_OnFault(event, nowMs) -> void:
    IF IsKnownFaultCode(event.code) == false:
        activeMask = activeMask | FAULT_UNKNOWN
        LogUnknownFault(event)
    ELSE:
        activeMask = activeMask | FaultBit(event.code)
    PushFaultRecord(event) to ARCH-007 queue
    IF IsBlockingFault(event.code) == true:
        state = FAULT_ACTIVE
    ELSE IF state == NORMAL:
        state = DEGRADED
    healElapsedMs = 0

FUNCTION FaultAggregator_10ms(nowMs, driverHealthy, sensorValid, commValid, switchValid) -> FaultOverride:
    IF sensorValid AND driverHealthy AND commValid AND switchValid:
        IF state == FAULT_ACTIVE OR state == DEGRADED:
            state = RECOVERY_PENDING
            healElapsedMs = healElapsedMs + TASK_PERIOD_MS
            IF healElapsedMs >= HEAL_TIME_MS:
                activeMask = 0
                state = NORMAL
                EmitFaultOverride(false, NONE)
    ELSE:
        IF AnyBlockingSourceActive():
            state = FAULT_ACTIVE
        ELSE IF activeMask != 0:
            state = DEGRADED
        healElapsedMs = 0
    fallback = POSITION if switchLastValid == AUTO or switchLastValid == POSITION else OFF
    overrideActive = (state == FAULT_ACTIVE) OR (activeMask & BLOCKING_MASK) != 0
    RETURN {overrideActive, fallback, reasonFromMask(activeMask)}
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> DEGRADED : non_blocking_fault
    NORMAL --> FAULT_ACTIVE : blocking_fault
    DEGRADED --> DEGRADED : non_blocking_fault
    DEGRADED --> FAULT_ACTIVE : blocking_fault
    DEGRADED --> RECOVERY_PENDING : all_sources_absent
    FAULT_ACTIVE --> FAULT_ACTIVE : fault_persists_or_adds
    FAULT_ACTIVE --> RECOVERY_PENDING : all_sources_absent
    RECOVERY_PENDING --> FAULT_ACTIVE : fault_reappears
    RECOVERY_PENDING --> DEGRADED : non_blocking_fault_reappears
    RECOVERY_PENDING --> NORMAL : heal_time_elapsed_driver_ok
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `FaultState` | NORMAL, DEGRADED, FAULT_ACTIVE, RECOVERY_PENDING | NORMAL | Aggregated fault state |
| `activeMask` | uint16 | bit per fault code, 10 bits used | 0 | Active fault source bitmap |
| `faultQueue` | ring buffer | 8 records (illustrative) | empty | Pending FaultRecord queue |
| `healElapsedMs` | uint32 | 0..5000 ms | 0 | Continuous fault-free timer |
| `HEAL_TIME_MS` | constant uint16 | 5000 ms (illustrative) | compile-time | Recovery heal time |
| `BLOCKING_MASK` | constant uint16 | sensor/comm/driver/switch bits | compile-time | Faults requiring FAULT state |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Fault queue full | `E_FAULT_QUEUE_OVERFLOW` | ARCH-006 Exception contract | Keep override active, increment overflow count, log |
| Unknown fault code | `E_FAULT_UNKNOWN` | ARCH-006 Input constraints | Treat as blocking, log, safe POSITION fallback |
| Stale driver health input | `E_HEALTH_STALE` | ARCH-006 Input freshness | Do not heal; keep FAULT_ACTIVE |
| Heal interrupted | `E_HEAL_INTERRUPTED` | ARCH-006 Input | Reset healElapsedMs and stay in recovery/fault |

---

### Module: MOD-008 (DTC Memory and UDS Handler)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `src/bcm/swc_bcm_light/DtcUdsHandler.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION DtcUdsHandler_Init() -> void:
    LoadDtcBlockFromNvM()
    IF Crc(DtcBlock) != storedCrc:
        ResetDtcBlockToEmpty()
        SetNvmFault(E_NVM_CRC)
    Initialize UDS DID image

FUNCTION DtcUdsHandler_OnFaultRecord(record, snapshot) -> void:
    entry = FindOrAllocateDtc(record.code)
    IF entry == NULL: LogStorageFull(); RETURN
    IF record.occurrence == FIRST:
        entry.snapshot = snapshot
    entry.status.testFailed = true
    entry.status.pending = true
    entry.agingCounter = 0
    scheduleNvMWrite()

FUNCTION DtcUdsHandler_10ms(operationCycleComplete, faultFreeCycle) -> void:
    FOR each entry:
        IF entry.status.testFailed == true AND faultFreeCycle == true:
            entry.status.testFailed = false
            entry.status.healed = true
        IF operationCycleComplete:
            IF entry.status.healed == true:
                entry.agingCounter = entry.agingCounter + 1
                IF entry.agingCounter >= AGING_LIMIT:
                    entry.status = AGED
            IF entry.status.pending == true AND entry.status.testFailed == false:
                entry.status.pending = false
    PersistIfDirty()

FUNCTION DtcUdsHandler_UdsReadDtc(subFunction, format, outBuffer) -> UdsResult:
    // service 0x19
    IF ValidateSessionAndFormat() == FAIL: RETURN NegativeResponse(0x13)
    CopyMatchingDtcEntries(subFunction, outBuffer)
    RETURN PositiveResponse

FUNCTION DtcUdsHandler_UdsClearDtc() -> UdsResult:
    // service 0x14
    IF SecurityAccessGranted() == false: RETURN NegativeResponse(0x33)
    ClearAllDtcEntries()
    PersistNow()
    RETURN PositiveResponse

FUNCTION DtcUdsHandler_UdsReadDid(didId, outBuffer) -> UdsResult:
    // service 0x22
    CASE didId OF:
        DID_AUTO_LIGHT_STATUS: Copy(snapshotAndLiveState)
        DID_LIGHTING_CONFIG: Copy(activeCalibrationVersionAndThresholds)
        DID_SECURITY_LOG_STATUS: Copy(logStatus)
    DEFAULT: RETURN NegativeResponse(0x31)
    RETURN PositiveResponse
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> DTC_EMPTY
    DTC_EMPTY --> DTC_PENDING : fault_occurrence
    DTC_PENDING --> DTC_CONFIRMED : fault_confirmed
    DTC_PENDING --> DTC_HEALED : passes_before_confirm
    DTC_PENDING --> DTC_EMPTY : uds_clear_authorized
    DTC_CONFIRMED --> DTC_HEALED : fault_free_cycle
    DTC_CONFIRMED --> DTC_EMPTY : uds_clear_authorized
    DTC_HEALED --> DTC_CONFIRMED : fault_recurrence
    DTC_HEALED --> DTC_AGED : aging_cycles_complete
    DTC_HEALED --> DTC_EMPTY : uds_clear_authorized
    DTC_AGED --> DTC_CONFIRMED : fault_recurrence
    DTC_AGED --> DTC_EMPTY : uds_clear_authorized
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `dtcEntry[8]` | struct array | 8 slots (illustrative), code/status/snapshot/aging | empty | DTC memory |
| `dtcBlock` | struct `DtcNvMBlock` | 8 entries + CRC | loaded from NvM | Persistent diagnostic block |
| `snapshot` | struct `FreezeFrame` | lux, switch, powerMode, channel, reason | zeroed | Snapshot captured at first occurrence |
| `agingCounter` | uint8 | 0..AGING_LIMIT | 0 | Fault-free cycle counter |
| `AGING_LIMIT` | constant uint8 | 40 cycles (illustrative) | compile-time | Aging threshold |
| `DID_*` | constants uint16 | 0xF1A0, 0xF1A1, 0xF1A2 (illustrative) | compile-time | Status/config/log DIDs |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| NvM CRC mismatch at init | `E_NVM_CRC` | ARCH-007 `DtcNvMBlock` integrity | Reset DTC block, store audit event, keep last valid |
| NvM write failure | `E_NVM_WRITE_FAIL` | ARCH-007 Exception contract | Retry bounded times, mark dirty, report in LogStatus |
| DTC slots full | `E_DTC_FULL` | ARCH-007 storage constraint | Reject new entry, log overflow, keep existing DTCs |
| Unauthorized clear/write | `E_UDS_ACCESS_DENIED` | ARCH-007 UDS contract | Return negative response, send security audit event |
| Unknown DID or sub-function | `E_UDS_REQUEST_OUT_OF_RANGE` | ISO 14229-1 service contract | Return negative response code, no state change |

---

### Module: MOD-009 (Calibration Validator and Config Store)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `src/bcm/swc_bcm_light/CalibrationValidator.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION CalibrationValidator_Init() -> void:
    state = UNINITIALIZED
    active = ROM_DEFAULT_CALIBRATION
    candidate = empty
    IF NvM_Read(calibrationBlock) == OK AND Verify(calibrationBlock) == OK:
        active = calibrationBlock
        state = VALIDATED_ACTIVE
    ELSE:
        state = DEFAULT_ACTIVE

FUNCTION CalibrationValidator_Verify(cand, currentVersion) -> ValidationResult:
    IF cand.length != EXPECTED_LEN: RETURN Reject(E_LENGTH)
    IF Crc32(cand.payload) != cand.crc: RETURN Reject(E_CRC)
    IF VerifySignature(cand.payload, cand.signature, PUBLIC_KEY) == FAIL: RETURN Reject(E_SIGNATURE)
    IF cand.version <= currentVersion AND currentVersion != ROM_VERSION: RETURN Reject(E_VERSION)
    IF cand.onThresholdLux > 1000: RETURN Reject(E_RANGE_ON)
    IF cand.offThresholdLux < 7000: RETURN Reject(E_RANGE_OFF)
    IF cand.onThresholdLux >= cand.offThresholdLux: RETURN Reject(E_RANGE_ORDER)
    IF cand.debounceMs < 10 OR cand.debounceMs > 500: RETURN Reject(E_RANGE_DEBOUNCE)
    IF cand.tunnelMs > 2000: RETURN Reject(E_RANGE_TUNNEL)
    IF cand.offDelayMs < 5000 OR cand.offDelayMs > 300000: RETURN Reject(E_RANGE_OFFDELAY)
    IF IsValidChannelMap(cand.channelMap) == false: RETURN Reject(E_RANGE_MAP)
    RETURN Accept(cand)

FUNCTION CalibrationValidator_OnUpdate(candidateBlock, currentVersion) -> ConfigValidationResult:
    candidate = candidateBlock
    state = CANDIDATE_RECEIVED
    result = Verify(candidate, currentVersion)
    IF result.accepted == true:
        active = candidate
        state = VALIDATED_ACTIVE
        NvM_Write(active)
        EmitAudit(E_CONFIG_ACCEPTED, active.version)
    ELSE:
        state = REJECTED
        EmitAudit(E_CONFIG_REJECTED, result.reason)
        if active == invalid then active = ROM_DEFAULT_CALIBRATION
        state = DEFAULT_ACTIVE if active == ROM_DEFAULT_CALIBRATION else VALIDATED_ACTIVE
    RETURN result
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> UNINITIALIZED
    UNINITIALIZED --> VALIDATED_ACTIVE : nvm_valid_and_verified
    UNINITIALIZED --> DEFAULT_ACTIVE : nvm_missing_or_invalid
    DEFAULT_ACTIVE --> CANDIDATE_RECEIVED : update_request
    VALIDATED_ACTIVE --> CANDIDATE_RECEIVED : update_request
    CANDIDATE_RECEIVED --> VALIDATED_ACTIVE : validation_pass
    CANDIDATE_RECEIVED --> REJECTED : validation_fail
    REJECTED --> DEFAULT_ACTIVE : fallback_default
    REJECTED --> VALIDATED_ACTIVE : keep_previous_valid
    VALIDATED_ACTIVE --> DEFAULT_ACTIVE : runtime_tamper_detected
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `ConfigState` | UNINITIALIZED..REJECTED | UNINITIALIZED | Config lifecycle state |
| `active` | struct `CalibrationParams` | thresholds, timers, map, version, CRC | ROM defaults | Active calibration |
| `candidate` | struct `CalibrationCandidate` | parameters + CRC + signature | zeroed | Received candidate |
| `ROM_DEFAULT_CALIBRATION` | constant struct | factory thresholds and timers | compile-time | Fallback calibration |
| `PUBLIC_KEY` | constant byte array | provisioned key (illustrative) | compile-time | Signature verification key |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Payload length/CRC mismatch | `E_LENGTH`, `E_CRC` | ARCH-008 `E_CRC_MISMATCH` | Reject candidate, keep active/default, audit |
| Signature invalid or missing | `E_SIGNATURE` | ARCH-008 `E_SIGNATURE_INVALID` | Reject candidate, keep active/default, audit |
| Threshold/range/order violation | `E_RANGE_*` | ARCH-008 `E_PARAM_OUT_OF_RANGE` | Reject candidate, keep active/default, audit |
| Version rollback | `E_VERSION` | ARCH-008 version monotonic constraint | Reject candidate, audit |
| Runtime tamper detected | `E_TAMPER` | ARCH-008 contract to ARCH-010 | Switch to default calibration, audit |

---

### Module: MOD-010 (Execution, Power and E2E Supervisor)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `src/bcm/swc_bcm_light/ExecutionSupervisor.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION ExecutionSupervisor_Init() -> void:
    state = SLEEP
    tickCount = 0
    voltageMv = 0
    resetCause = NONE
    e2eStatus = OK

FUNCTION ExecutionSupervisor_OnWake(powerMode, voltageMv) -> void:
    IF state == SLEEP AND powerMode == KL15_ON:
        state = INIT
        resetTimers()

FUNCTION ExecutionSupervisor_10ms(adcVoltageMv, powerMode, taskDeadlinesOk, e2eStatusIn) -> TimingPowerStatus:
    tickCount = tickCount + 1
    voltageMv = FilterAdc(adcVoltageMv)
    IF state == INIT AND InitComplete() == true:
        IF NvmReadOk() == true:
            state = READY
        ELSE:
            state = DEGRADED_READY
    IF voltageMv < UNDER_VOLTAGE_MV OR voltageMv > OVER_VOLTAGE_MV:
        EmitSupervisoryFaultEvent(E_VOLTAGE_RANGE)
        e2eStatus = FAIL
        IF state == READY:
            state = DEGRADED_READY
            ResetLightingOutputs()
    IF e2eStatusIn == FAIL:
        EmitSupervisoryFaultEvent(E_E2E_FAIL)
        e2eStatus = FAIL
    IF taskDeadlinesOk == false:
        EmitSupervisoryFaultEvent(E_TASK_OVERRUN)
        state = RESET_PENDING
        TriggerSafeOutputs()
    IF powerMode == KL15_OFF OR powerMode == SLEEP:
        state = SLEEP
        ResetAllTimers()
    IF state == RESET_PENDING:
        RequestControlledReset()
    RETURN {tickCount, ready=(state == READY OR state == DEGRADED_READY),
            sleep=(state == SLEEP), voltageMv, resetCause, e2eStatus}
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> INIT : wake_kl15_on
    INIT --> READY : init_complete_nvm_ok
    INIT --> DEGRADED_READY : init_complete_nvm_fallback
    READY --> DEGRADED_READY : undervoltage_or_e2e_fault
    DEGRADED_READY --> READY : voltage_ok_and_heal
    READY --> SLEEP : kl15_off_sleep
    DEGRADED_READY --> SLEEP : kl15_off_sleep
    READY --> RESET_PENDING : deadline_miss_or_watchdog_warn
    DEGRADED_READY --> RESET_PENDING : persistent_supervisory_fault
    RESET_PENDING --> SLEEP : controlled_reset
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `state` | enum `ExecState` | SLEEP, INIT, READY, DEGRADED_READY, RESET_PENDING | SLEEP | Execution/power state |
| `tickCount` | uint32 | 0..0xFFFFFFFF | 0 | 10 ms tick counter |
| `voltageMv` | uint16 | 0..20000 mV | 0 | Filtered supply voltage |
| `resetCause` | enum `ResetReason` | NONE..WATCHDOG | NONE | Last reset reason |
| `UNDER_VOLTAGE_MV` | constant uint16 | 9000 mV (ISO 16750-2 code C lower bound) | compile-time | Under-voltage threshold |
| `OVER_VOLTAGE_MV` | constant uint16 | 16000 mV (upper bound of code C) | compile-time | Over-voltage threshold |
| `READY_DEADLINE_MS` | constant uint16 | 300 ms (illustrative) | compile-time | Wake-to-ready target |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Supply below 9 V or above 16 V | `E_VOLTAGE_RANGE` | ARCH-009 `SupervisoryFaultEvent` | Degrade to safe state, reset lighting outputs, report fault |
| E2E supervision failure | `E_E2E_FAIL` | ARCH-009 `SupervisoryFaultEvent` | Mark input invalid, report fault to ARCH-006 |
| Task deadline miss | `E_TASK_OVERRUN` | ARCH-009 `TimingPowerStatus` | Trigger safe outputs and controlled reset |
| Watchdog warning | `E_WATCHDOG_WARN` | WdgM/ARCH-009 contract | Controlled reset, record reset cause |
| NvM init fallback | `E_NVM_INIT_FALLBACK` | ARCH-009 `TimingPowerStatus` | Enter DEGRADED_READY with default calibration |

---

### Module: MOD-011 (Security Event Logger)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `src/common/security/SecurityEventLogger.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION SecurityEventLogger_Encode(event, ringIndex, sequence, capacity) -> LogEncodeResult:
    IF event.eventId == 0 OR event.source > SOURCE_MAX OR capacity == 0:
        RETURN Error(E_LOG_PARAM)
    IF ringIndex >= capacity:
        ringIndex = 0
    record = {
        eventId: event.eventId,
        source: event.source,
        reason: event.reason,
        timestamp: event.timestamp,
        severity: ClampSeverity(event.severity),
        sequenceNumber: sequence,
        crc: 0
    }
    record.crc = Crc16(record.payload)
    nextIndex = (ringIndex + 1) % capacity
    nextSequence = sequence + 1
    RETURN {OK, record, nextIndex, nextSequence}

FUNCTION SecurityEventLogger_FormatForService(record, outBuffer) -> uint8:
    IF outBuffer.size < RECORD_SIZE: RETURN 0
    Copy fields in big-endian order
    RETURN RECORD_SIZE
```

#### State Machine View

N/A - Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|------------------|----------------|-------------|
| `record` | struct `SecurityEventRecord` | eventId(1), source(1), reason(2), timestamp(4), severity(1), sequence(4), crc(2) | zeroed | Encoded persistent record |
| `capacity` | uint16 | configured ring slots, default 16 (illustrative) | configuration | Ring-buffer size |
| `ringIndex` | uint16 | 0..capacity-1 | 0 | Next write slot |
| `sequence` | uint32 | 0..0xFFFFFFFF, wraps with audit note | 0 | Monotonic record sequence |
| `RECORD_SIZE` | constant uint8 | 16 bytes | compile-time | Serialized record length |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Null/zero eventId or source | `E_LOG_PARAM` | ARCH-010 Input constraints | Return error without writing |
| Ring index out of range | `E_LOG_INDEX_RANGE` | ARCH-010 ring-buffer constraint | Wrap index to 0 and continue |
| Buffer too small for serialization | `E_LOG_BUFFER` | Dcm/output buffer contract | Return 0 bytes, keep record intact |
| Sequence wrap | `E_LOG_SEQ_WRAP` | ARCH-010 sequence constraint | Increment wrap counter, log audit note |

---

### Complexity Constraints (MISRA C:2012)

| MOD ID | Cyclomatic Complexity Limit | MISRA/CERT-C Rules | Deviations |
|--------|----------------------------|--------------------|-----------|
| MOD-001 | <= 10 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-002 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-003 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-004 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-005 | <= 10 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-006 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-007 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-008 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-009 | <= 12 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-010 | <= 10 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |
| MOD-011 | <= 10 per function (illustrative) | MISRA C:2012 mandatory and required rules | None planned |

### Memory Management (ISO 26262)

| MOD ID | Dynamic Allocation | Unbounded Loops | Max Stack Depth |
|--------|-------------------|----------------|-----------------|
| MOD-001 | None after init | None (fixed-size loops over channels/frames) | <= 256 bytes (illustrative) |
| MOD-002 | None after init | None (bounded loops over channels/counters) | <= 320 bytes (illustrative) |
| MOD-003 | None after init | None | <= 256 bytes (illustrative) |
| MOD-004 | None after init | None | <= 192 bytes (illustrative) |
| MOD-005 | None after init | None | <= 192 bytes (illustrative) |
| MOD-006 | None after init | None | <= 320 bytes (illustrative) |
| MOD-007 | None after init | None | <= 384 bytes (illustrative) |
| MOD-008 | None after init | None | <= 512 bytes (illustrative) |
| MOD-009 | None after init | None | <= 384 bytes (illustrative) |
| MOD-010 | None after init | None | <= 256 bytes (illustrative) |
| MOD-011 | None after init | None | <= 192 bytes (illustrative) |

### Single Entry/Exit Strategy

| MOD ID | Entry Points | Exit Points | Guard Clause Strategy |
|--------|--------------|------------|----------------------|
| MOD-001 | 3 public functions | Single return per function | Early return on invalid frame/length/CRC |
| MOD-002 | 2 public functions | Single return value per function | Early invalid-sample reset path |
| MOD-003 | 3 public functions | Single result per function | Fault guard returns result struct |
| MOD-004 | 2 public functions | Single request per call | Priority guards select next state then single Apply |
| MOD-005 | 2 public functions | Single mapped value/frame | Range guard defaults to OFF |
| MOD-006 | 3 public functions | Single status per call | Fault classification guard clears reason |
| MOD-007 | 3 public functions | Single override per call | Health guard selects recovery path |
| MOD-008 | 4 public functions | Single UDS result per call | Session/format/range guards return negative response |
| MOD-009 | 2 public functions | Single validation result | Validation guards return Reject |
| MOD-010 | 3 public functions | Single status per call | Voltage/deadline guards force safe state |
| MOD-011 | 2 public functions | Single result struct | Parameter guard returns error |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Module Designs (MOD) | 11 (11 active, 0 deprecated, 0 suspect) |
| External Modules (`[EXTERNAL]`) | 0 |
| Cross-Cutting Modules (`[CROSS-CUTTING]`) | 1 |
| Stateful Modules | 9 |
| Stateless Modules | 2 |
| Total Parent Architecture Modules Covered | 10 / 10 (100%) (active items only) |
| Modules with Pseudocode | 11 / 11 (100%) |
| **Forward Coverage (ARCH->MOD)** | **100%** |

## Derived Modules

None - all modules trace to existing architecture modules.
