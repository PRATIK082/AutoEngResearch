# Unit Test Plan: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/module-design.md`

## Overview

This document defines the Unit Test Plan for Automatic Low-Beam Control. Every module design (`MOD-001` to `MOD-011`) in `module-design.md` has one or more Test Cases (`UTP-NNN-X`), and every Test Case has one or more executable Unit Scenarios (`UTS-NNN-X#`) in white-box Arrange/Act/Assert format. Unit tests verify internal module logic: control flow, data transformations, state transitions, error paths and scalar boundaries. All external dependencies (RTE, NvM, Com, Dem, Dcm, CRC/E2E helpers, OS services) are mocked or stubbed.

## ID Schema

- **Unit Test Case**: `UTP-{NNN}-{X}` - where NNN matches the parent MOD, X is a letter suffix (A, B, C...).
- **Unit Test Scenario**: `UTS-{NNN}-{X}{#}` - nested under the parent UTP, with numeric suffix (1, 2, 3...).
- Example: `UTS-001-A1` is Scenario 1 of Test Case A verifying MOD-001.
- ID lineage: from `UTS-001-A1`, the parent is `UTP-001-A` and the module is `MOD-001`; its ancestor architecture module is found in the Parent Architecture Modules field of `MOD-001` in `module-design.md`.

## ISO 29119-4 White-Box Techniques

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Statement & Branch Coverage** | Algorithmic/Logic View | Every line and every True/False branch outcome |
| **Boundary Value Analysis** | Internal Data Structures | Scalar variable boundaries: min-1, min, mid, max, max+1 |
| **Equivalence Partitioning** | Internal Data Structures | Discrete non-scalar types: Booleans, Enums |
| **Strict Isolation** | Architecture Interface View | Every external dependency mocked/stubbed |
| **State Transition Testing** | State Machine View | Every transition including invalid ones |

## Unit Tests

### Module: MOD-001 (Switch Input Parser)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `src/bcm/swc_bcm_light/SwitchInputParser.c`

#### Test Case: UTP-001-A (Switch parser state transitions and error paths)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises every state transition of the switch parser including CRC/counter/range errors and timeout.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `E2E_Check` | ARCH-001 Interface View / BSW E2E | Stub returning configurable pass/fail | Isolate parser state logic from E2E library |
| `EmitSwitchFaultEvent` | RTE event to ARCH-006 | Spy capturing event code and timestamp | Verify fault emission without RTE |

* **Unit Scenario: UTS-001-A1** (valid frame from init)
  * **Arrange**: Set `state = SW_INIT`, `lastCounter = 0`, E2E stub returns pass; frame has position AUTO, counter 1, valid length and CRC
  * **Act**: Call `SwitchInputParser_OnFrame(frame, 1000)`
  * **Assert**: `state == SW_VALID`, `output.valid == true`, `output.pos == AUTO`, `lastCounter == 1`, no fault event captured

* **Unit Scenario: UTS-001-A2** (CRC error transition)
  * **Arrange**: Set `state = SW_VALID`, `output.valid = true`, `invalidCount = 0`; E2E stub returns fail
  * **Act**: Call `SwitchInputParser_OnFrame(frame, 2000)`
  * **Assert**: `state == SW_INVALID`, `output.valid == false`, `invalidCount == 1`, spy has 0 fault events before confirmation

* **Unit Scenario: UTS-001-A3** (timeout transition)
  * **Arrange**: Set `state = SW_VALID`, `lastFrameMs = 1000`, `output.valid = true`
  * **Act**: Call `SwitchInputParser_10ms(1060)`
  * **Assert**: `state == SW_TIMEOUT`, `output.valid == false`, spy captured exactly one `E_TIMEOUT` event

#### Test Case: UTP-001-B (Switch parser counter and timer boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests timeout boundary (49/50/51 ms), confirmation count boundary and uint8 counter wrap.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `E2E_Check` | ARCH-001 Interface View | Stub returning pass | Provide deterministic valid frames |
| `EmitSwitchFaultEvent` | RTE event | Spy | Count fault events |

* **Unit Scenario: UTS-001-B1** (timeout boundary)
  * **Arrange**: Set `state = SW_VALID`, `lastFrameMs = 1000`
  * **Act**: Call `SwitchInputParser_10ms(1049)` and inspect state; then call `SwitchInputParser_10ms(1050)`
  * **Assert**: At 1049 ms `state == SW_VALID`; at 1050 ms `state == SW_TIMEOUT` and one timeout event is captured

* **Unit Scenario: UTS-001-B2** (invalidCount confirmation boundary)
  * **Arrange**: Set `state = SW_VALID`, `invalidCount = 1`, E2E stub returns fail
  * **Act**: Call `SwitchInputParser_OnFrame(frame, 3000)` with a bad frame
  * **Assert**: `invalidCount == 2` and exactly one fault event is emitted; a further bad frame increments to 3 without overflow

* **Unit Scenario: UTS-001-B3** (counter wrap and repeat rejection)
  * **Arrange**: Set `state = SW_VALID`, `lastCounter = 255`, E2E stub returns pass
  * **Act**: Call `SwitchInputParser_OnFrame(frameCounter0, 4000)`, then call with the same counter 0 again
  * **Assert**: First call accepted with `lastCounter == 0`; second call rejected with `state == SW_INVALID` and no new valid output

---

### Module: MOD-002 (Ambient Lux Filter and Hysteresis Engine)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `src/bcm/swc_bcm_light/AmbientLightFilter.c`

#### Test Case: UTP-002-A (Lux, debounce and delay boundary values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests thresholds 1000/7000 lux, debounce 100 ms, tunnel 2 s and off-delay 5..300 s boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Calibration parameters | ARCH-002 Input `CalibrationParams` | Fixed test fixture with on=1000, off=7000, debounce=100, tunnel=2000, offDelay=5000 | Deterministic timing |
| `nowMs` time base | ARCH-009 Timing | Injected parameter | Control elapsed time exactly |

* **Unit Scenario: UTS-002-A1** (1000 lux ON debounce boundary)
  * **Arrange**: State BRIGHT, parameters above, valid sample with lux 1000
  * **Act**: Call `AmbientLightFilter_10ms` for 9 cycles (90 ms) then for 1 more cycle (100 ms)
  * **Assert**: After 90 ms `state == BRIGHT`, `darkness == false`; after 100 ms `state == DARK`, `darkness == true`

* **Unit Scenario: UTS-002-A2** (threshold boundaries 1001 and 7000/7001)
  * **Arrange**: State BRIGHT with valid sample lux 1001; then state DARK with valid sample lux 7000; then lux 7001
  * **Act**: Call `AmbientLightFilter_10ms` once per sample
  * **Assert**: 1001 lux keeps `state == BRIGHT` and `darkElapsedMs == 0`; 7000 lux keeps `state == DARK`; 7001 lux transitions to `state == TUNNEL_HOLD`

* **Unit Scenario: UTS-002-A3** (OFF delay boundary)
  * **Arrange**: State OFF_DELAY with `brightElapsedMs = 4980`, valid sample lux 20000, params offDelay 5000
  * **Act**: Call `AmbientLightFilter_10ms` once (elapsed 4990 ms) and then once more (elapsed 5000 ms)
  * **Assert**: After the first call `state == OFF_DELAY` with darkness true; after the second call `state == BRIGHT` with darkness false

#### Test Case: UTP-002-B (Filter state transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises tunnel hold, off-delay and invalid-sample reset transitions.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Calibration parameters | ARCH-002 | Fixture on=1000, off=7000, debounce=100, tunnel=2000, offDelay=5000 | Deterministic timing |
| Time base | ARCH-009 | Injected | Control elapsed time |

* **Unit Scenario: UTS-002-B1** (tunnel return to dark)
  * **Arrange**: State DARK, darkness true, valid sample 20000 lux; tunnelMs 2000
  * **Act**: Call `AmbientLightFilter_10ms` for 150 cycles (1500 ms) with 20000 lux, then call with 900 lux
  * **Assert**: After 1500 ms `state == TUNNEL_HOLD` and darkness true; after 900 lux `state == DARK` and darkness remains true

* **Unit Scenario: UTS-002-B2** (tunnel to off-delay to bright)
  * **Arrange**: State DARK, tunnelMs 2000, offDelayMs 5000, valid sample 20000 lux
  * **Act**: Call `AmbientLightFilter_10ms` for 200 cycles (2000 ms) to enter OFF_DELAY, then for 500 more cycles (5000 ms)
  * **Assert**: At 2000 ms `state == OFF_DELAY`, darkness true; at 7000 ms total `state == BRIGHT`, darkness false

* **Unit Scenario: UTS-002-B3** (invalid sample reset)
  * **Arrange**: State DARK with `darkElapsedMs = 50`, `brightElapsedMs = 50`, `tunnelElapsedMs = 50`; sample valid false
  * **Act**: Call `AmbientLightFilter_10ms` once
  * **Assert**: `state == BRIGHT`, `darkness == false`, all three elapsed counters equal 0

---

### Module: MOD-003 (Sensor Fault Classifier)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `src/bcm/swc_bcm_light/SensorFaultClassifier.c`

#### Test Case: UTP-003-A (Classifier fault and heal transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Covers VALID to SUSPECT to FAULT, hard faults and heal-time recovery.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `E2E_Check` | ARCH-002 / E2E library | Stub pass/fail | Provide CRC/counter outcomes |
| `EmitSensorFaultEvent` | RTE event to ARCH-006 | Spy | Capture fault emission |
| Time base | ARCH-009 | Injected `nowMs` | Control heal and stuck timers |

* **Unit Scenario: UTS-003-A1** (soft implausible to FAULT)
  * **Arrange**: State VALID, `lastRaw = 5000`, `suspectCount = 1`, E2E pass; raw frame lux 120000 (step 115000 > 100000)
  * **Act**: Call `SensorFaultClassifier_OnFrame(raw, 10000)`
  * **Assert**: `suspectCount` becomes 2, the call returns Fault with `E_IMPLAUSIBLE_STEP` and `state == FAULT`

* **Unit Scenario: UTS-003-A2** (hard short fault)
  * **Arrange**: State VALID, E2E pass, raw status STATUS_SHORT, rawLux 1000
  * **Act**: Call `SensorFaultClassifier_OnFrame(raw, 11000)`
  * **Assert**: Result is Fault with `E_SHORT`, `state == FAULT`, and one `SensorFaultEvent` captured

* **Unit Scenario: UTS-003-A3** (heal-time boundary)
  * **Arrange**: State FAULT, `validHealMs = 4900`, E2E pass, valid frames with changing lux values
  * **Act**: Call `SensorFaultClassifier_OnFrame` with a valid frame at 20 ms period once (`validHealMs` 4920) then continue to 4999 ms and 5000 ms
  * **Assert**: State remains FAULT at 4999 ms; at 5000 ms `state == VALID` and a healed result is returned

#### Test Case: UTP-003-B (Classifier range, stuck and timeout boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests raw lux range limits, stuck timeout and frame timeout boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `E2E_Check` | ARCH-002 / E2E library | Stub pass | Isolate data range checks |
| Time base | ARCH-009 | Injected | Control timers |

* **Unit Scenario: UTS-003-B1** (range boundary)
  * **Arrange**: State VALID, E2E pass, status OK
  * **Act**: Call `SensorFaultClassifier_OnFrame` with rawLux 0xFFFF, then 200000, then 200001
  * **Assert**: 0xFFFF returns Fault `E_RANGE`; 200000 returns Valid with lux 200000; 200001 returns Fault `E_RANGE`

* **Unit Scenario: UTS-003-B2** (stuck boundary)
  * **Arrange**: State VALID, `lastRaw = 5000`, `stuckElapsedMs = 980`, status OK; frame lux 5000 repeated
  * **Act**: Call `SensorFaultClassifier_OnFrame` once at 20 ms period (stuck elapsed 1000) and compare with elapsed 999 ms using a separate setup
  * **Assert**: At 999 ms result is Valid; at 1000 ms result is Fault `E_IMPLAUSIBLE_STUCK`

* **Unit Scenario: UTS-003-B3** (timeout boundary)
  * **Arrange**: `lastFrameMs = 1000`, `state = VALID`, timeout constant 60 ms
  * **Act**: Call `SensorFaultClassifier_10ms(1059)` then `SensorFaultClassifier_10ms(1060)`
  * **Assert**: At 1059 ms no timeout event; at 1060 ms `state == FAULT` and one `E_TIMEOUT` event captured

---

### Module: MOD-004 (Lighting Mode State Machine)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `src/bcm/swc_bcm_light/LightingModeStateMachine.c`

#### Test Case: UTP-004-A (Lighting state transitions and invalid transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises automatic activation, manual priority, fault override and invalid-transition handling.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Switch input | ARCH-001 interface | Stub struct input | Control switch state |
| Darkness input | ARCH-002 interface | Stub struct input | Control darkness and validity |
| Fault override | ARCH-006 interface | Stub struct input | Control override/fallback |
| Power status | ARCH-009 interface | Stub struct input | Control READY/sleep |
| `LogInvalidTransition` | Diagnostic logging | Spy | Detect invalid transition path |

* **Unit Scenario: UTS-004-A1** (automatic LOW_BEAM activation)
  * **Arrange**: `state = OFF`, input READY true, switch AUTO valid, darkness valid true, no override
  * **Act**: Call `LightingStateMachine_Evaluate(input, 1000)`
  * **Assert**: `state == LOW_BEAM`, returned mode LOW_BEAM, `requestCounter` incremented by 1, no invalid transition log

* **Unit Scenario: UTS-004-A2** (manual priority)
  * **Arrange**: `state = LOW_BEAM`, READY true, darkness false, switch LOW_BEAM valid; then switch OFF valid
  * **Act**: Call `LightingStateMachine_Evaluate` for LOW_BEAM, then for OFF
  * **Assert**: LOW_BEAM returns mode LOW_BEAM with degraded false; OFF returns mode OFF

* **Unit Scenario: UTS-004-A3** (fault override with manual LOW_BEAM)
  * **Arrange**: `state = LOW_BEAM`, READY true, override active with fallback POSITION, switch AUTO; then switch LOW_BEAM
  * **Act**: Call `LightingStateMachine_Evaluate` for each input
  * **Assert**: With AUTO returns mode POSITION and degraded true; with LOW_BEAM returns mode LOW_BEAM (manual precedence)

* **Unit Scenario: UTS-004-A4** (invalid switch and disallowed transition)
  * **Arrange**: `state = DRL`, input READY true, switch valid false; separately stub transition table to return false for next state
  * **Act**: Call `LightingStateMachine_Evaluate` for invalid switch; call `Apply` with a disallowed transition
  * **Assert**: Invalid switch yields `state == FAULT` and degraded fallback POSITION; disallowed transition is logged and forced to OFF

#### Test Case: UTP-004-B (Input equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Covers representative power, switch, darkness and fault-override input classes.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Input struct providers | ARCH-001/002/006/009 interfaces | Stubbed structs | Isolate classification of input classes |

* **Unit Scenario: UTS-004-B1** (not READY class)
  * **Arrange**: `state = LOW_BEAM`, input READY false, switch AUTO valid, darkness true
  * **Act**: Call `LightingStateMachine_Evaluate(input, 2000)`
  * **Assert**: Returns mode OFF, `state == OFF`

* **Unit Scenario: UTS-004-B2** (AUTO with invalid darkness class)
  * **Arrange**: `state = OFF`, READY true, switch AUTO valid, darkness.valid false, no override
  * **Act**: Call `LightingStateMachine_Evaluate(input, 3000)`
  * **Assert**: `state == FAULT`, returned mode POSITION, degraded true

* **Unit Scenario: UTS-004-B3** (manual POSITION and OFF classes)
  * **Arrange**: `state = DRL`, READY true, darkness true, switch POSITION valid; then switch OFF valid
  * **Act**: Call `LightingStateMachine_Evaluate` for each switch class
  * **Assert**: POSITION input returns mode POSITION and `state == POSITION`; OFF input returns mode OFF and `state == OFF`

---

### Module: MOD-005 (Lamp Request Mapper and Telltale Encoder)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `src/bcm/swc_bcm_light/LampCommandMapper.c`

#### Test Case: UTP-005-A (Lamp mask mapping branches)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers every CASE branch of `MapModeToChannels` and the degraded-mode mask stripping branch.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Channel mask constants | Module-local constants | Compile-time fixture | Deterministic expected masks |

* **Unit Scenario: UTS-005-A1** (OFF and POSITION branches)
  * **Arrange**: Set mode OFF, degraded false
  * **Act**: Call `MapModeToChannels(OFF, false)` then `MapModeToChannels(POSITION, false)`
  * **Assert**: OFF returns mask 0; POSITION returns `CH_POSITION_LEFT | CH_POSITION_RIGHT | CH_POSITION_TAIL`

* **Unit Scenario: UTS-005-A2** (LOW_BEAM and degraded branch)
  * **Arrange**: Set mode LOW_BEAM, degraded false then degraded true
  * **Act**: Call `MapModeToChannels(LOW_BEAM, false)` then `MapModeToChannels(LOW_BEAM, true)`
  * **Assert**: First returns position + tail + both low-beam bits; second returns the same mask with both low-beam bits cleared

* **Unit Scenario: UTS-005-A3** (DRL and FAULT branches)
  * **Arrange**: Set mode DRL then FAULT, degraded false
  * **Act**: Call `MapModeToChannels` for both modes
  * **Assert**: DRL returns position + both DRL bits with no low-beam bits; FAULT returns position + tail bits with no DRL or low-beam bits

#### Test Case: UTP-005-B (Telltale encoding equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Covers telltale states for applied, failed and unknown-mode inputs.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `Crc8` | BSW CRC helper | Stub returning deterministic 0x5A | Isolate telltale bit logic from CRC implementation |

* **Unit Scenario: UTS-005-B1** (applied LOW_BEAM class)
  * **Arrange**: `telltaleCounter = 7`, mode LOW_BEAM, `lampReport.lowBeamApplied = true`, `faultRequest.telltaleFault = false`
  * **Act**: Call `EncodeTelltale(mode, lampReport, faultRequest)`
  * **Assert**: `frame.lowBeamOn == true`, `frame.fault == false`, `telltaleCounter == 8`, `frame.crc == 0x5A`

* **Unit Scenario: UTS-005-B2** (failed LOW_BEAM with DTC class)
  * **Arrange**: mode LOW_BEAM, `lampReport.lowBeamApplied = false`, `faultRequest.dtcActive = true`, `faultRequest.telltaleFault = false`
  * **Act**: Call `EncodeTelltale`
  * **Assert**: `frame.lowBeamOn == false`, `frame.fault == true`

* **Unit Scenario: UTS-005-B3** (unknown mode class)
  * **Arrange**: mode value 99 (out of range), degraded false
  * **Act**: Call `MapModeToChannels(99, false)`
  * **Assert**: Returns 0 and sets internal error status `E_MODE_RANGE` in the module diagnostic counter

---

### Module: MOD-006 (Driver Feedback and Lamp Fault Monitor)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `src/lighting_driver/swc_light_beam/LampFaultMonitor.c`

#### Test Case: UTP-006-A (Lamp channel state transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises CH_OFF, CH_ON, CH_RETRY_WAIT, CH_COOLDOWN and CH_FAULT transitions.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Feedback struct input | ARCH-005 interface | Stub struct per channel | Control fault flags |
| `EmitLampFaultEvent` | RTE event | Spy | Capture fault events |
| `EmitRetryRequest` | Driver command path | Spy | Count retry requests |

* **Unit Scenario: UTS-006-A1** (off to on and back)
  * **Arrange**: `channel[CH_LOW_LEFT].channelState = CH_OFF`, feedback E2E valid, no faults
  * **Act**: Call `LampFaultMonitor_OnFeedback` with applied LOW_BEAM command state, then with command OFF
  * **Assert**: First call results in `CH_ON`; second transitions to `CH_OFF`

* **Unit Scenario: UTS-006-A2** (retry and retry exhaustion)
  * **Arrange**: `channelState = CH_ON`, `retryCount = 0`, feedback reports open load; then simulate three cooldown completions with fault persisting
  * **Act**: Call `LampFaultMonitor_OnFeedback`, then repeatedly decrement cooldown via `LampFaultMonitor_10ms` and call feedback
  * **Assert**: First fault moves to CH_RETRY_WAIT; each cooldown triggers one retry; after retryCount 3 state becomes CH_FAULT and spy shows exactly 3 retry requests

* **Unit Scenario: UTS-006-A3** (overtemperature and heal)
  * **Arrange**: `channelState = CH_ON`, feedback `temperature > TEMP_SHUTDOWN_C`; later feedback fault-free and command on
  * **Act**: Call `LampFaultMonitor_OnFeedback` for overtemperature, then fault-free
  * **Assert**: Overtemperature moves to CH_COOLDOWN and emits one fault event; healed state returns to CH_ON only after stable fault-free feedback

#### Test Case: UTP-006-B (Retry, cooldown and fault limit boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests cooldown 999/1000 ms, retry count 2/3, overcurrent and temperature boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Feedback struct input | ARCH-005 interface | Stub struct | Set exact boundary values |
| `EmitRetryRequest` | Driver command path | Spy | Observe retry timing |

* **Unit Scenario: UTS-006-B1** (cooldown boundary)
  * **Arrange**: `channelState = CH_RETRY_WAIT`, `cooldownMs = 1000`, fault persists
  * **Act**: Call `LampFaultMonitor_10ms` for 99 cycles (10 ms remaining) then 1 cycle (cooldownMs reaches 0), then call `LampFaultMonitor_OnFeedback` with the fault still present
  * **Assert**: At 999 ms no retry request is emitted; after the 100th cycle cooldownMs equals 0 and the next feedback call emits one retry request with retryCount incremented

* **Unit Scenario: UTS-006-B2** (retry count boundary)
  * **Arrange**: `retryCount = 2`, `channelState = CH_ON`, load fault present; then `retryCount = 3`
  * **Act**: Call `LampFaultMonitor_OnFeedback` for each setup
  * **Assert**: At retryCount 2, one retry is scheduled and retryCount becomes 3; at retryCount 3 no retry is scheduled and state becomes CH_FAULT

* **Unit Scenario: UTS-006-B3** (overcurrent and temperature boundary)
  * **Arrange**: `channelState = CH_ON`, feedback current = limit and temperature = threshold; then current = limit + 1 and temperature = threshold + 1
  * **Act**: Call `LampFaultMonitor_OnFeedback` for each boundary
  * **Assert**: Equal-to-limit values produce no fault; values above limit produce OVERCURRENT/OVERTEMP with fault event emitted

---

### Module: MOD-007 (Fault Aggregator and Limp-Home Policy)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `src/bcm/swc_bcm_light/FaultAggregator.c`

#### Test Case: UTP-007-A (Aggregator fault and recovery states)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises blocking/non-blocking faults and heal-time recovery.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Fault event inputs | ARCH-001/002/005 interfaces | Direct function calls with synthetic events | Control fault sources |
| `PushFaultRecord` | ARCH-007 interface | Spy | Verify records queued |
| Time base | ARCH-009 | Injected `nowMs` | Control heal timer |

* **Unit Scenario: UTS-007-A1** (blocking fault enters FAULT_ACTIVE)
  * **Arrange**: `state = NORMAL`, `activeMask = 0`, `switchLastValid = AUTO`
  * **Act**: Call `FaultAggregator_OnFault(sensorInvalidEvent, 1000)` then `FaultAggregator_10ms`
  * **Assert**: `state == FAULT_ACTIVE`, returned override active true with fallback POSITION, one FaultRecord queued

* **Unit Scenario: UTS-007-A2** (non-blocking fault to degraded)
  * **Arrange**: `state = NORMAL`, event code `E_TELLTALE_ACK_TIMEOUT` (non-blocking), all sources healthy flags true
  * **Act**: Call `FaultAggregator_OnFault(event, 2000)`
  * **Assert**: `state == DEGRADED` and override inactive; adding a blocking driver fault moves state to FAULT_ACTIVE

* **Unit Scenario: UTS-007-A3** (heal timer and interruption)
  * **Arrange**: `state = FAULT_ACTIVE`, all source-valid flags true, heal time 5000 ms
  * **Act**: Call `FaultAggregator_10ms` for 490 cycles (4900 ms), inject a blocking fault, then run 500 continuous valid cycles
  * **Assert**: State reaches RECOVERY_PENDING at first heal period, returns to FAULT_ACTIVE on re-fault with healElapsedMs 0, and reaches NORMAL after 5000 uninterrupted ms

#### Test Case: UTP-007-B (Isolated fault source and queue overflow)

**Technique**: Strict Isolation
**Target View**: Architecture Interface View
**Description**: Replaces all fault producers with controllable stubs and verifies unknown codes and bounded queue behavior.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Sensor/switch/driver fault producers | ARCH-001/002/005 interfaces | Stub injectors with fixed events | Isolate aggregator from producers |
| `PushFaultRecord` / NvM queue | ARCH-007 interface | Bounded fake queue of 8 records | Observe overflow behavior |

* **Unit Scenario: UTS-007-B1** (unknown fault code)
  * **Arrange**: Queue empty, event code 0xEE (not in known table)
  * **Act**: Call `FaultAggregator_OnFault(unknownEvent, 3000)`
  * **Assert**: `activeMask` includes FAULT_UNKNOWN bit, state becomes FAULT_ACTIVE, queue contains one record with reason unknown

* **Unit Scenario: UTS-007-B2** (queue overflow)
  * **Arrange**: Queue already holds 8 records, event is valid blocking fault
  * **Act**: Call `FaultAggregator_OnFault(event, 4000)`
  * **Assert**: Queue size remains 8 with no overwrite, overflow counter increments to 1, `activeMask` includes new fault bit and override remains active

---

### Module: MOD-008 (DTC Memory and UDS Handler)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `src/bcm/swc_bcm_light/DtcUdsHandler.c`

#### Test Case: UTP-008-A (DTC lifecycle and UDS access states)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises DTC pending, confirmed, healed, aged and cleared states with authorized/unauthorized UDS clear.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NvM block read/write | BSW NvM | In-memory fake block | Verify persistence calls without hardware |
| Security access check | Dcm/ARCH-007 | Stub returning granted/denied | Test unauthorized clear |
| Freeze-frame snapshot | ARCH-003 interface | Stub struct | Provide snapshot values |

* **Unit Scenario: UTS-008-A1** (empty to confirmed)
  * **Arrange**: DTC block empty, snapshot lux 500, switch AUTO, power READY
  * **Act**: Call `DtcUdsHandler_OnFaultRecord(sensorFault, snapshot)` then `DtcUdsHandler_10ms(false, false)` then `DtcUdsHandler_10ms(false, true)` after confirmation setup
  * **Assert**: Entry moves EMPTY -> PENDING -> CONFIRMED, snapshot stored once, NvM write scheduled once

* **Unit Scenario: UTS-008-A2** (heal and recurrence)
  * **Arrange**: Entry in CONFIRMED, `agingCounter = 0`
  * **Act**: Call `DtcUdsHandler_10ms(false, true)` then `DtcUdsHandler_OnFaultRecord` again
  * **Assert**: Entry moves to HEALED then back to CONFIRMED; `agingCounter` reset to 0

* **Unit Scenario: UTS-008-A3** (aging and authorized/unauthorized clear)
  * **Arrange**: Entry in HEALED, aging limit 40, security stub denied then granted
  * **Act**: Complete 40 fault-free operation cycles, then call `DtcUdsHandler_UdsClearDtc()` twice with different security results
  * **Assert**: Entry becomes AGED at cycle 40; first clear returns negative response and audit event; second clear returns positive response and entry becomes EMPTY with NvM write

#### Test Case: UTP-008-B (DTC slot, aging and snapshot boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests 8-slot DTC storage, aging counter 39/40 and snapshot field extremes.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NvM block | BSW NvM | In-memory fake with CRC stub | Deterministic storage |
| UDS service inputs | Dcm | Direct function calls | Test request validation |

* **Unit Scenario: UTS-008-B1** (DTC storage boundary)
  * **Arrange**: 8 slots populated with distinct fault codes
  * **Act**: Call `DtcUdsHandler_OnFaultRecord` with a 9th distinct code
  * **Assert**: Returns `E_DTC_FULL`, existing 8 entries unchanged, NvM dirty flag unchanged

* **Unit Scenario: UTS-008-B2** (aging counter boundary)
  * **Arrange**: Entry HEALED with `agingCounter = 39`, AGING_LIMIT 40
  * **Act**: Complete one operation cycle then another fault-free cycle
  * **Assert**: After first cycle `agingCounter == 40` and entry becomes AGED; another cycle keeps 40 without overflow

* **Unit Scenario: UTS-008-B3** (snapshot field and UDS read boundary)
  * **Arrange**: Snapshot lux 200000, channel mask 0xFFFF, DTC block with 8 entries
  * **Act**: Call `DtcUdsHandler_UdsReadDtc` with invalid format then valid format
  * **Assert**: Invalid format returns negative response `0x13` without modifying buffer; valid read fills buffer with all 8 entries including extreme snapshot values

---

### Module: MOD-009 (Calibration Validator and Config Store)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `src/bcm/swc_bcm_light/CalibrationValidator.c`

#### Test Case: UTP-009-A (Config lifecycle states)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises uninitialized, default, validated, candidate, rejected and tamper-fallback states.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NvM calibration block | BSW NvM | Fake block with configurable CRC/validity | Control startup outcomes |
| `VerifySignature` | Crypto service | Stub returning configurable result | Isolate signature logic |
| `EmitAudit` | ARCH-010 interface | Spy | Verify audit events |

* **Unit Scenario: UTS-009-A1** (valid NvM at startup)
  * **Arrange**: NvM read returns OK, CRC and signature stubs pass
  * **Act**: Call `CalibrationValidator_Init()`
  * **Assert**: `state == VALIDATED_ACTIVE`, `active` equals block values

* **Unit Scenario: UTS-009-A2** (corrupt NvM at startup)
  * **Arrange**: NvM read returns OK, Crc32 stub mismatch
  * **Act**: Call `CalibrationValidator_Init()`
  * **Assert**: `state == DEFAULT_ACTIVE`, `active` equals ROM defaults, audit event `E_CONFIG_REJECTED` captured

* **Unit Scenario: UTS-009-A3** (update reject then runtime tamper)
  * **Arrange**: `state = VALIDATED_ACTIVE`, signature stub fails for candidate; then trigger runtime tamper path
  * **Act**: Call `CalibrationValidator_OnUpdate(candidate, version)` then simulate runtime tamper handling
  * **Assert**: Rejected candidate leaves previous active calibration unchanged and emits audit; runtime tamper switches `active` to ROM default with `state == DEFAULT_ACTIVE`

#### Test Case: UTP-009-B (Calibration parameter boundaries and isolation)

**Technique**: Strict Isolation
**Target View**: Architecture Interface View
**Description**: Uses mocked NvM, crypto and audit services to test all parameter range and version boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `VerifySignature` | Crypto service | Stub pass/fail switch | Test signature outcome |
| `Crc32` | CRC helper | Stub deterministic value | Control CRC check |
| `NvM_Write` | BSW NvM | Spy | Verify persistence on accept |
| `EmitAudit` | ARCH-010 interface | Spy | Count audit events |

* **Unit Scenario: UTS-009-B1** (threshold bounds)
  * **Arrange**: Valid candidate fixture; adjust onThreshold to 1000 then 1001; adjust offThreshold to 7000 then 6999
  * **Act**: Call `CalibrationValidator_Verify` for each case
  * **Assert**: 1000 and 7000 accepted; 1001 returns `E_RANGE_ON`; 6999 returns `E_RANGE_OFF`

* **Unit Scenario: UTS-009-B2** (timing bounds)
  * **Arrange**: Valid candidate; offDelay 4999, 5000, 300000, 300001; tunnel 2000, 2001; debounce 10, 500, 9, 501
  * **Act**: Call `CalibrationValidator_Verify` for each case
  * **Assert**: 4999 and 300001 rejected; 5000 and 300000 accepted; 2000 accepted, 2001 rejected; 10 and 500 accepted, 9 and 501 rejected

* **Unit Scenario: UTS-009-B3** (version and signature boundary)
  * **Arrange**: currentVersion 5, candidate versions 5 and 6; signature stub fail for version 6; invalid channel map bit
  * **Act**: Call `CalibrationValidator_Verify` for each case
  * **Assert**: Version 5 returns `E_VERSION`; version 6 with signature pass accepted; signature fail returns `E_SIGNATURE`; invalid map returns `E_RANGE_MAP`

---

### Module: MOD-010 (Execution, Power and E2E Supervisor)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `src/bcm/swc_bcm_light/ExecutionSupervisor.c`

#### Test Case: UTP-010-A (Supervisor power and reset states)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises SLEEP, INIT, READY, DEGRADED_READY and RESET_PENDING transitions.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| ADC voltage | BSW ADC/IO | Stub voltage input | Control supply value |
| `InitComplete` / `NvmReadOk` | Platform init services | Stub booleans | Control init outcome |
| `RequestControlledReset` | OS/WdgM | Spy | Verify reset request |

* **Unit Scenario: UTS-010-A1** (sleep to ready)
  * **Arrange**: `state = SLEEP`, powerMode KL15_ON, `InitComplete = true`, `NvmReadOk = true`, voltage 12000 mV
  * **Act**: Call `ExecutionSupervisor_OnWake` then `ExecutionSupervisor_10ms`
  * **Assert**: State transitions SLEEP -> INIT -> READY, returned `ready == true`, `sleep == false`

* **Unit Scenario: UTS-010-A2** (readiness and voltage degradation)
  * **Arrange**: `state = READY`, voltage 9000 mV, E2E pass, deadlines ok; then voltage 8999 mV
  * **Act**: Call `ExecutionSupervisor_10ms` for each voltage
  * **Assert**: 9000 mV keeps READY; 8999 mV moves to DEGRADED_READY and emits `E_VOLTAGE_RANGE`

* **Unit Scenario: UTS-010-A3** (deadline miss and reset)
  * **Arrange**: `state = READY`, `taskDeadlinesOk = false`, voltage 12000 mV
  * **Act**: Call `ExecutionSupervisor_10ms` then run the next cycle in RESET_PENDING
  * **Assert**: State becomes RESET_PENDING, supervisory fault event `E_TASK_OVERRUN` captured, reset spy called once, next cycle returns to SLEEP with controlled reset

#### Test Case: UTP-010-B (Voltage, tick and E2E boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests 8999/9000/16000/16001 mV, tick wrap and E2E status boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| ADC voltage | BSW ADC/IO | Stub voltage input | Exact voltage values |
| `EmitSupervisoryFaultEvent` | RTE event | Spy | Capture fault events |
| OS tick | OS | Injected `tickCount` / call count | Verify counter behavior |

* **Unit Scenario: UTS-010-B1** (voltage boundaries)
  * **Arrange**: `state = READY`, E2E OK, deadlines OK; test voltages 8999, 9000, 16000, 16001 mV
  * **Act**: Call `ExecutionSupervisor_10ms` once per voltage in separate setups
  * **Assert**: 8999 mV and 16001 mV emit `E_VOLTAGE_RANGE` and degrade; 9000 mV and 16000 mV keep READY with no fault

* **Unit Scenario: UTS-010-B2** (tick counter wrap)
  * **Arrange**: `state = READY`, `tickCount = 0xFFFFFFFF`, voltage 12000 mV, deadlines OK
  * **Act**: Call `ExecutionSupervisor_10ms` twice
  * **Assert**: First returned tickCount equals 0 (wrapped), second equals 1, no fault emitted

* **Unit Scenario: UTS-010-B3** (E2E fail and recovery)
  * **Arrange**: `state = READY`, `e2eStatusIn = OK`; then `e2eStatusIn = FAIL`; then `e2eStatusIn = OK` with `voltage` valid
  * **Act**: Call `ExecutionSupervisor_10ms` for each stage
  * **Assert**: E2E fail sets `e2eStatus == FAIL` and emits `E_E2E_FAIL`; valid E2E clears `e2eStatus` to OK while `ready` remains true without reset

---

### Module: MOD-011 (Security Event Logger)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `src/common/security/SecurityEventLogger.c`

#### Test Case: UTP-011-A (Logger encoding branches)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers encode path, ring index rollover, sequence increment and error branches.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `Crc16` | BSW CRC helper | Stub returning deterministic 0xBEEF | Isolate record CRC field |
| Serialization buffer | Caller-provided array | Test-local buffer of 16 bytes | Verify field packing |

* **Unit Scenario: UTS-011-A1** (valid encode)
  * **Arrange**: event eventId=3, source=CONFIG, reason=0x0102, timestamp=123456, severity=2, ringIndex=2, sequence=10, capacity=16
  * **Act**: Call `SecurityEventLogger_Encode(event, 2, 10, 16)`
  * **Assert**: Result OK, record fields equal inputs, `record.crc == 0xBEEF`, `nextIndex == 3`, `nextSequence == 11`

* **Unit Scenario: UTS-011-A2** (rollover and invalid capacity)
  * **Arrange**: ringIndex=15, sequence=0xFFFFFFFF, capacity=16; separately capacity=0
  * **Act**: Call `SecurityEventLogger_Encode` for both
  * **Assert**: First returns `nextIndex == 0`, `nextSequence == 0`; second returns `E_LOG_PARAM`

#### Test Case: UTP-011-B (Logger input equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Tests source/severity classes and buffer-size boundary for serialization.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `Crc16` | BSW CRC helper | Stub fixed value | Isolate formatting |

* **Unit Scenario: UTS-011-B1** (event source and severity classes)
  * **Arrange**: Events with source values SENSOR, SWITCH, DRIVER, FAULT, CONFIG, POWER, each severity 0..3
  * **Act**: Call `SecurityEventLogger_Encode` for each source
  * **Assert**: Each valid source maps unchanged; severity clamps to 0..3; source value 99 returns `E_LOG_PARAM`

* **Unit Scenario: UTS-011-B2** (serialization buffer size boundary)
  * **Arrange**: Valid record, output buffer sizes 15 and 16 bytes; separately eventId 0
  * **Act**: Call `SecurityEventLogger_FormatForService(record, buffer)` for both sizes and encode with eventId 0
  * **Assert**: Buffer 15 returns 0 bytes; buffer 16 returns 16 bytes with big-endian fields; eventId 0 returns `E_LOG_PARAM`

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Modules (MOD) | 11 (11 active, 0 deprecated) |
| Modules tested | 11 (excludes [EXTERNAL]) |
| Modules bypassed ([EXTERNAL]) | 0 |
| Total Test Cases (UTP) | 22 |
| Total Scenarios (UTS) | 64 |
| Modules with >=1 UTP | 11 / 11 (100%) (active, non-[EXTERNAL] items only) |
| Test Cases with >=1 UTS | 22 / 22 (100%) |
| **Overall Coverage (MOD->UTP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Statement & Branch Coverage | 2 | 9% |
| Boundary Value Analysis | 6 | 27% |
| Equivalence Partitioning | 3 | 14% |
| Strict Isolation | 2 | 9% |
| State Transition Testing | 9 | 41% |

## Uncovered Modules

None - full coverage achieved.
