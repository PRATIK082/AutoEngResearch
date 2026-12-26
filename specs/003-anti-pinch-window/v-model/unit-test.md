# Unit Test Plan: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/module-design.md`

## Overview

This document defines the Unit Test Plan for the Power Window Anti-Pinch and One-Touch Control feature. Every module design in `module-design.md` (`MOD-001` to `MOD-017`) has one or more Test Cases (`UTP-NNN-X`), and every Test Case has one or more executable Unit Scenarios (`UTS-NNN-X#`) in white-box Arrange/Act/Assert format. Unit tests verify internal module logic - control flow, data transformations, state transitions, and variable boundaries - with all external dependencies isolated through the mock/stub strategy registered per test case. Integration seams, system behavior, and user journeys are covered in `integration-test.md`, `system-test.md`, and `acceptance-plan.md`. All numeric test values are *(illustrative)* and must be aligned with the calibrated target values; the test harness shall use representable fixed-point types.

## ID Schema

- **Unit Test Case**: `UTP-{NNN}-{X}` - where NNN matches the parent MOD number, X is a letter suffix (A, B, C...)
- **Unit Test Scenario**: `UTS-{NNN}-{X}{#}` - nested under the parent UTP, with numeric suffix (1, 2, 3...)
- ID lineage: from `UTS-001-A1`, the parent `UTP-001-A` and `MOD-001` are derived; the `ARCH-NNN` ancestor is read from the Parent Architecture Modules field in `module-design.md`.

## ISO 29119-4 White-Box Techniques

Each test case identifies its technique by name and anchors it to a specific module design view:

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Statement & Branch Coverage** | Algorithmic/Logic View | Every line and every True/False branch outcome |
| **Boundary Value Analysis** | Internal Data Structures | Scalar variable boundaries: min-1, min, mid, max, max+1 |
| **Equivalence Partitioning** | Internal Data Structures | Discrete non-scalar types: Booleans, Enums |
| **Strict Isolation** | Architecture Interface View | Every external dependency mocked/stubbed |
| **State Transition Testing** | State Machine View | Every transition including invalid ones |
| **MC/DC Coverage** | Algorithmic/Logic View | Each condition independently affects decision outcome |
| **Variable-Level Fault Injection** | Internal Data Structures | Local variables forced into corrupted states |

## Unit Tests

### Module: MOD-001 (MotionStateMachine)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/door-module/swcs/window-motion/src/MotionStateMachine.c`

#### Test Case: UTP-001-A (Motion State Transitions Including Invalid Events)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises valid transitions READY to MOVING_UP, MOVING_UP to REVERSING, REVERSING to READY, and invalid transition requests, checking next state and motor_mode outputs.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Pinch decision provider | ARCH-002 Interface View | Stub returns scripted NONE, QUALIFIED, FAULT values | Deterministic state-machine transition control |
| Protection monitor | ARCH-004 Interface View | Stub returns scripted stall/thermal flags | Isolates protection effects from timing |
| Fault flags | ARCH-005 Interface View | Stub bitmask set per scenario | Controls blocking/critical fault branches |

* **Unit Scenario: UTS-001-A1** (valid transition)
  * **Arrange**: Set `state` to `READY`, `cmd.up_request = TRUE`, `cmd.mode = AUTO`, `preconditions.voltage_ok = TRUE`, `fault_flags.blocking_auto_up = FALSE`
  * **Act**: Call `MotionStateMachine_Step(state, cmd, preconditions, NONE, no_protection, fault_flags)`
  * **Assert**: `state` equals `MOVING_UP`, `motor_mode` equals `FORWARD`, and `duty_pct` equals the requested auto-up duty

* **Unit Scenario: UTS-001-A2** (valid pinch reversal transition)
  * **Arrange**: Set `state` to `MOVING_UP`, `pinch_decision` to `QUALIFIED`, `fault_flags.critical = FALSE`, `protection.stall = FALSE`
  * **Act**: Call `MotionStateMachine_Step` with the pinch decision
  * **Assert**: `state` equals `REVERSING`, `motor_mode` equals `REVERSE`, and `reversal_timer_ms` is reset from 0 to the reversal timeout value

* **Unit Scenario: UTS-001-A3** (invalid transition ignored)
  * **Arrange**: Set `state` to `OFF`, `cmd.up_request = TRUE`, and `fault_flags.critical = FALSE`
  * **Act**: Call `MotionStateMachine_Step`
  * **Assert**: `state` remains `OFF`, `motor_mode` equals `OFF`, and no driver request is produced

#### Test Case: UTP-001-B (Decision Branches for Faults, Release, and End Stop)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers the critical-fault guard, pinch-qualified branch, manual-release branch, and end-stop branch of the motion step logic.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Pinch decision provider | ARCH-002 Interface View | Stub with scripted values | Branch selection without sensor stack |
| Protection monitor | ARCH-004 Interface View | Stub with scripted flags | Branch selection without timer dependency |

* **Unit Scenario: UTS-001-B1** (critical fault branch)
  * **Arrange**: Set `state` to `MOVING_UP`, `fault_flags.critical = TRUE`, `fault_flags.hall = TRUE`
  * **Act**: Call `MotionStateMachine_Step`
  * **Assert**: `state` equals `FAULT`, `motor_mode` equals `OFF`, and `duty_pct` equals 0

* **Unit Scenario: UTS-001-B2** (manual release and end-stop branches)
  * **Arrange**: Set `state` to `MOVING_UP`, `cmd.mode = MANUAL`, `cmd.released = TRUE`, `end_stop_reached = FALSE`
  * **Act**: Call `MotionStateMachine_Step`
  * **Assert**: `state` equals `READY` and `motor_mode` equals `OFF`; repeat with `cmd.released = FALSE`, `end_stop_reached = TRUE` and assert `state` equals `READY` and `motor_mode` equals `OFF`

---

### Module: MOD-002 (CommandArbitrator)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/door-module/swcs/window-motion/src/CommandArbitrator.c`

#### Test Case: UTP-002-A (Command Priority and Conflict Partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Partitions arbitration inputs into local stop, local switch, global close, LIN command, diagnostic actuator, conflict, and dead-time-rejected classes.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Local switch snapshot | ARCH-009 Interface View | Plain struct populated per scenario | Pure input partition testing |
| LIN command snapshot | ARCH-007 Interface View | Plain struct populated per scenario | Pure input partition testing |

* **Unit Scenario: UTS-002-A1** (local priority partition)
  * **Arrange**: Set `local_switch.up = TRUE`, `local_switch.down = FALSE`, `local_switch.stop = FALSE`, `lin_cmd.valid = TRUE`, `lin_cmd.down = TRUE`
  * **Act**: Call `CommandArbitrator_Select(local_switch, lin_cmd, no_diag, FALSE)`
  * **Assert**: accepted command `source` equals `LOCAL`, `direction` equals `UP`, and `mode` equals `MANUAL`

* **Unit Scenario: UTS-002-A2** (conflict partition)
  * **Arrange**: Set `local_switch.up = TRUE` and `local_switch.down = TRUE`
  * **Act**: Call `CommandArbitrator_Select`
  * **Assert**: result equals `Rejected` with error code `E_CONFLICTING_COMMAND` and no command is accepted

* **Unit Scenario: UTS-002-A3** (global close partition with active reversal dead time)
  * **Arrange**: Set local switches idle, `lin_cmd.valid = TRUE`, `lin_cmd.global_close = TRUE`, `reversal_deadtime_active = FALSE`
  * **Act**: Call `CommandArbitrator_Select`
  * **Assert**: accepted command `source` equals `BCM_GLOBAL`, `direction` equals `UP`, `mode` equals `AUTO_GLOBAL`; then repeat with local up and `reversal_deadtime_active = TRUE` and assert `E_REVERSAL_DEADTIME`

---

### Module: MOD-003 (PinchDetector)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/door-module/swcs/anti-pinch/src/PinchDetector.c`

#### Test Case: UTP-003-A (Qualification Logic Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers the invalid-window guard, zone gate false branch, signature detection true/false branches, qualification counter increment/reset, and TRIPPED transition.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| ZoneGate module | ARCH-002 internal | Stub returning scripted TRUE/FALSE | Isolates zone gating from pinch math |
| TempVoltCompensation helper | ARCH-002 internal | Stub returning 10000 (1.00 factor) | Deterministic threshold comparison |

* **Unit Scenario: UTS-003-A1** (signature detected branch sequence)
  * **Arrange**: Set `monitor_state = MONITORING`, `qualify_count = 0`, sensor window with `speed_drop_pct` above threshold and `ripple_est` above threshold, profile `qualify_samples = 2`, `ZoneGate_IsActive` stub returns TRUE
  * **Act**: Call `PinchDetector_Evaluate` twice with identical qualifying inputs
  * **Assert**: first call yields `NONE` with `monitor_state = QUALIFYING` and `qualify_count = 1`; second call yields `QUALIFIED` with `monitor_state = TRIPPED`

* **Unit Scenario: UTS-003-A2** (invalid profile branch)
  * **Arrange**: Set profile `crc_valid = FALSE`, `monitor_state = MONITORING`
  * **Act**: Call `PinchDetector_Evaluate`
  * **Assert**: decision equals `FAULT` with error code `E_SENSOR_WINDOW_STALE` or `E_PROFILE_INVALID`, and `monitor_state` remains unchanged

#### Test Case: UTP-003-B (Threshold and Window Boundary Values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests `qualify_count` at min-1, min, max values and `speed_drop_pct`/ripple threshold edges at boundary and one step beyond.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| ZoneGate module | ARCH-002 internal | Stub returns TRUE | Forces evaluation into threshold comparison |

* **Unit Scenario: UTS-003-B1** (threshold min-1)
  * **Arrange**: Set `speed_drop_pct` equal to threshold minus 1 and `ripple_est` above threshold, `qualify_count = 0`
  * **Act**: Call `PinchDetector_Evaluate`
  * **Assert**: decision equals `NONE`, `qualify_count` equals 0, and `monitor_state` equals `MONITORING`

* **Unit Scenario: UTS-003-B2** (threshold min)
  * **Arrange**: Set `speed_drop_pct` equal to threshold and `ripple_est` equal to threshold
  * **Act**: Call `PinchDetector_Evaluate` with `qualify_samples = 1`
  * **Assert**: decision equals `QUALIFIED`, `monitor_state` equals `TRIPPED`, and `pinch_metrics` is populated

* **Unit Scenario: UTS-003-B3** (window age max and max+1)
  * **Arrange**: Set `window.age_ms = 20` and `window.seq` valid; then set `window.age_ms = 21`
  * **Act**: Call `PinchDetector_Evaluate` for each case
  * **Assert**: age 20 yields `NONE` (monitoring) and age 21 yields `FAULT` with `E_SENSOR_WINDOW_STALE`

---

### Module: MOD-004 (ZoneGate)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/door-module/swcs/anti-pinch/src/ZoneGate.c`

#### Test Case: UTP-004-A (Pinch Zone and Voltage Boundary Values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests zone low boundary min-1/low, zone high/max+1, blanking flag, direction, validity, and voltage limits.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| None | - | None - module is self-contained | Pure function of context values |

* **Unit Scenario: UTS-004-A1** (zone low boundary)
  * **Arrange**: Set `context.direction = UP`, `context.blanking_active = FALSE`, `context.position_valid = TRUE`, `zone_low = 1600`, `zone_high = 78400`, `position_mm_x4 = 1596`, `voltage_mv = 12000`
  * **Act**: Call `ZoneGate_IsActive(context, voltage_mv)`
  * **Assert**: result equals FALSE; repeat with `position_mm_x4 = 1600` and assert result equals TRUE

* **Unit Scenario: UTS-004-A2** (blanking and direction guards)
  * **Arrange**: Set position inside zone, `context.blanking_active = TRUE`, `voltage_mv = 12000`
  * **Act**: Call `ZoneGate_IsActive`
  * **Assert**: result equals FALSE; repeat with `blanking_active = FALSE` and `direction = DOWN` and assert FALSE

* **Unit Scenario: UTS-004-A3** (voltage boundary)
  * **Arrange**: Set valid upward in-zone context with `voltage_mv = 9000`; then repeat with 8999 and 16001
  * **Act**: Call `ZoneGate_IsActive`
  * **Assert**: 9000 yields TRUE; 8999 and 16001 yield FALSE

---

### Module: MOD-005 (PositionTracker)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `ecus/door-module/swcs/position/src/PositionTracker.c`

#### Test Case: UTP-005-A (Learning and Validity State Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises UNINITIALIZED to LEARNING, LEARNING to LEARNED on valid upper/lower end stops, LEARNED to INVALID on Hall fault, and INVALID to LEARNING on relearn.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NVM record builder | ARCH-011 Interface View | Stub returns fixed CRC-valid record and captures write requests | Isolates flash access |

* **Unit Scenario: UTS-005-A1** (learning completes)
  * **Arrange**: Set tracker state `LEARNING`, `upper_raw = 0`, `lower_raw = 0`, `counts_per_mm = 100`, end-stop event with `direction = UP`, `position_raw = 40000`
  * **Act**: Call `PositionTracker_OnEndStop` with UP event then with DOWN event at `position_raw = 0`
  * **Assert**: `state` equals `LEARNED`, `normalized` equals TRUE, `zone_low < zone_high`, and an `nvm_write_request` with generation 1 is produced

* **Unit Scenario: UTS-005-A2** (Hall fault invalidates normalized state)
  * **Arrange**: Set tracker state `LEARNED`, `normalized = TRUE`, `last_seq = 10`
  * **Act**: Call `PositionTracker_OnHall` with a snapshot having `seq = 10` or `stale = TRUE`
  * **Assert**: call yields `E_HALL_INVALID` and tracker state/validity is set to `INVALID` with `normalized = FALSE`

* **Unit Scenario: UTS-005-A3** (invalid transition ignored / relearn)
  * **Arrange**: Set tracker state `UNINITIALIZED`
  * **Act**: Call `PositionTracker_OnEndStop` with a single UP event only
  * **Assert**: `state` remains `LEARNING` (not `LEARNED`), `normalized` equals FALSE, and no write request is produced

#### Test Case: UTP-005-B (Position Raw and Generation Boundary Values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests raw position at negative, zero, maximum, and beyond maximum, and generation counter wraparound.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NVM record builder | ARCH-011 Interface View | Stub capturing CRC/gen arguments | Deterministic record checks |

* **Unit Scenario: UTS-005-B1** (raw position min-1 and max+1)
  * **Arrange**: Set `raw_position = 0`, `last_count = 0`, Hall snapshot edge_count `-1` upward (or downward delta producing `-1`)
  * **Act**: Call `PositionTracker_OnHall`
  * **Assert**: result equals `E_HALL_INVALID`, `normalization_valid` equals FALSE, and raw position is not published as valid

* **Unit Scenario: UTS-005-B2** (raw position max and generation wrap)
  * **Arrange**: Set `raw_max = 100000`, `raw_position = 99999`, upward delta 1, `generation = 65535` with valid end-stop events completed
  * **Act**: Call `PositionTracker_OnHall` and then `PositionTracker_OnEndStop` with valid learn events
  * **Assert**: position equals max valid value 100000, record write uses generation wrap value 0, and `normalized` equals TRUE

---

### Module: MOD-006 (ThermalProtection)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/motor-protection/src/ThermalProtection.c`

#### Test Case: UTP-006-A (Thermal State Transitions and Hysteresis)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Walks NORMAL to WARNING to INHIBITED and back to NORMAL through recovery threshold, plus boundary guarding around thresholds.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Ambient derate provider | ARCH-004 internal | Stub returns 1.0 factor | Isolates thermal energy logic |

* **Unit Scenario: UTS-006-A1** (warning and inhibit transitions)
  * **Arrange**: Set `state = NORMAL`, `energy = 59999` at `warning_threshold = 60000`, `limit_threshold = 90000`, `dt_ms = 1`, `current_ma = 10000`, `ambient_c = 25`
  * **Act**: Call `ThermalProtection_Update` repeatedly until energy reaches 60000 then 90000
  * **Assert**: state becomes `WARNING` when energy reaches warning threshold, returns `ProtectionEvent(THERMAL_INHIBIT)` when energy reaches limit threshold, and state becomes `INHIBITED`

* **Unit Scenario: UTS-006-A2** (recovery hysteresis)
  * **Arrange**: Set `state = INHIBITED`, `energy = 45000`, `recovery_threshold = 45000`, `dt_ms = 1`, `current_ma = 0`
  * **Act**: Call `ThermalProtection_Update` with zero current until energy falls to 44999
  * **Assert**: at energy 45001 state remains `INHIBITED`; at 44999 state becomes `NORMAL` with `derate_pct = 100`

---

### Module: MOD-007 (StallDetector)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/motor-protection/src/StallDetector.c`

#### Test Case: UTP-007-A (Stall Qualification Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers drive-off reset, Hall-edge reset, high-current accumulation, low-current reset, and stall confirmation branches.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| None | - | None - module is self-contained | Pure state update with scalar inputs |

* **Unit Scenario: UTS-007-A1** (Hall edge resets timer)
  * **Arrange**: Set `state = MONITORING`, `stall_time_ms = 90`, `drive_active = TRUE`, `current_ma = 15000`, `hall_edge_count = 10`, `last_edge_count = 10`, `dt_ms = 5`
  * **Act**: Call `StallDetector_Update` first with `hall_edge_count = 11` then with `hall_edge_count = 11` and `current_ma = 10000`
  * **Assert**: first call resets `stall_time_ms` to 0 and returns NoStall; second call keeps stall timer 0 and returns NoStall

* **Unit Scenario: UTS-007-A2** (stall confirmed branch)
  * **Arrange**: Set `state = MONITORING`, `stall_time_ms = 95`, `drive_active = TRUE`, `current_ma = 15000`, `hall_edge_count = 10`, `last_edge_count = 10`, `dt_ms = 5`
  * **Act**: Call `StallDetector_Update`
  * **Assert**: `state` equals `STALL_CONFIRMED`, result is StallConfirmed with `E_STALL`, and `stall_time_ms` equals 100

---

### Module: MOD-008 (FaultManager)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/door-module/swcs/fault-manager/src/FaultManager.c`

#### Test Case: UTP-008-A (Fault Debounce and Confirmation State Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises NORMAL to DEBOUNCING, DEBOUNCING to CONFIRMED, CONFIRMED to SAFE_STOP on critical fault, and CLEARED transition with security.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| NVM DTC store | ARCH-011 Interface View | Stub queue captures QueueDtcStore calls | No flash dependency |
| Freeze-frame builder | ARCH-005 internal | Real implementation with fixed snapshot fixture | Verifies context fields |

* **Unit Scenario: UTS-008-A1** (debounce and confirm)
  * **Arrange**: Set `state = NORMAL`, fault table empty, non-critical Hall fault event with debounce step 1 and `CONFIRM_LIMIT = 3`
  * **Act**: Call `FaultManager_Report` three times with the same fault code
  * **Assert**: after first call entry status is `DEBOUNCING` and flag clear; after third call entry status is `CONFIRMED`, flag set, freeze frame populated, and DTC store queued

* **Unit Scenario: UTS-008-A2** (critical fault to safe stop and clear)
  * **Arrange**: Set `state = NORMAL`, critical MOSFET-short event with `security_ok = FALSE` for clear
  * **Act**: Call `FaultManager_Report` with critical event, then call `FaultManager_ClearDtc` with matching mask and `security_ok = FALSE`, then repeat clear with `security_ok = TRUE`
  * **Assert**: critical event immediately sets `CONFIRMED` and `SAFE_STOP`; unsecured clear returns `E_SECURITY_DENIED` and leaves flags set; secured clear moves entry to `CLEARED` and recomputes degraded mode

---

### Module: MOD-009 (ChildLockPolicy)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `ecus/door-module/swcs/child-lock/src/ChildLockPolicy.c`

#### Test Case: UTP-009-A (Child-Lock Authorization Partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Partitions child-lock inputs into locked, unlocked, invalid, stale, local-hardwire-active, front switch, and rear switch classes.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| None | - | None - module is self-contained | Pure authorization policy |

* **Unit Scenario: UTS-009-A1** (rear switch when locked)
  * **Arrange**: Set `request.source = REAR_LOCAL`, `lin_child_lock = LOCKED`, `local_child_lock = INACTIVE`, `freshness_ms = 100`
  * **Act**: Call `ChildLockPolicy_Authorize`
  * **Assert**: `authorized` equals FALSE and `status` equals `LOCKED`

* **Unit Scenario: UTS-009-A2** (front switch when locked)
  * **Arrange**: Set `request.source = FRONT_LOCAL`, `lin_child_lock = LOCKED`, `freshness_ms = 100`
  * **Act**: Call `ChildLockPolicy_Authorize`
  * **Assert**: `authorized` equals TRUE and `status` equals `LOCKED`

* **Unit Scenario: UTS-009-A3** (invalid and stale inputs)
  * **Arrange**: Set `request.source = REAR_LOCAL`, `lin_child_lock = INVALID`, `freshness_ms = 100`
  * **Act**: Call `ChildLockPolicy_Authorize`; repeat with `lin_child_lock = UNLOCKED`, `freshness_ms = 1001`
  * **Assert**: both calls return `authorized = FALSE` and `status = FAULT` (fail-locked)

---

### Module: MOD-010 (LinCommAdapter)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `ecus/door-module/swcs/lin-comm/src/LinCommAdapter.c`

#### Test Case: UTP-010-A (LIN Bus Timeout and Recovery Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises BUS_IDLE to ACTIVE on valid frame, ACTIVE timeout to TIMEOUT after 300 ms, TIMEOUT recovery on valid frame, and sleep-command transitions.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Command/child-lock emitters | ARCH-007 internal | Spy captures emitted commands and timeout events | Verifies output without bus hardware |
| Clock | `now_ms` parameter | Deterministic integer timestamps | Avoids wall-clock dependence |

* **Unit Scenario: UTS-010-A1** (valid frame activates and times out)
  * **Arrange**: Set `state = BUS_IDLE`, `last_valid_frame_ms = 0`, `timeout_ms = 300`, valid command frame PID with correct checksum at `now_ms = 1000`
  * **Act**: Call `LinCommAdapter_OnFrame` with valid frame, then call `LinCommAdapter_Tick` at 1299 ms, then at 1300 ms
  * **Assert**: after frame `state = ACTIVE` and command emitted; tick at 1299 returns Ok; tick at 1300 sets `state = TIMEOUT` and emits `E_LIN_TIMEOUT`

* **Unit Scenario: UTS-010-A2** (recovery and sleep transition)
  * **Arrange**: Set `state = TIMEOUT` and a valid frame arrives at `now_ms = 2000`
  * **Act**: Call `LinCommAdapter_OnFrame` then a sleep command frame
  * **Assert**: state returns to `ACTIVE` on valid frame and transitions to `BUS_IDLE` on sleep command

#### Test Case: UTP-010-B (Checksum, PID, and Length Boundary Conditions)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests checksum valid/invalid, unknown PID, error counter saturation, and frame field boundary values.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Error counter | Internal state | Inspected directly | White-box check of saturation behavior |

* **Unit Scenario: UTS-010-B1** (invalid checksum and PID)
  * **Arrange**: Set `state = ACTIVE`, `error_count = 0`, `data` with valid length 8 and PID `CMD_FRAME_PID`
  * **Act**: Call `LinCommAdapter_OnFrame` with `checksum_valid = FALSE`; then call with `pid = UNKNOWN_PID` and `checksum_valid = TRUE`
  * **Assert**: both calls return `E_LIN_INVALID_FRAME`, `error_count` equals 2, and no command is emitted

* **Unit Scenario: UTS-010-B2** (error counter saturation)
  * **Arrange**: Set `error_count = 65535`, `checksum_valid = FALSE`
  * **Act**: Call `LinCommAdapter_OnFrame`
  * **Assert**: result equals `E_LIN_INVALID_FRAME` and `error_count` saturates at 65535 without wrapping to 0

---

### Module: MOD-011 (PowerVoltageManager)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `ecus/door-module/swcs/power-mode/src/PowerVoltageManager.c`

#### Test Case: UTP-011-A (Supply Voltage Boundary Values and Hysteresis)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests filtered supply at 8999, 9000, 9500, 16000, 16001, 15500 mV for undervoltage and overvoltage with recovery hysteresis.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Voltage state emitter | ARCH-008 internal | Spy captures emitted voltage state and drive enable | Verifies output values deterministically |

* **Unit Scenario: UTS-011-A1** (undervoltage min-1 and recovery min)
  * **Arrange**: Set `state = NORMAL`, `filtered_mv = 8999`, thresholds `9000/9500`
  * **Act**: Call `PowerVoltageManager_Update` with steady ADC samples producing filtered value 8999
  * **Assert**: `voltage_state` equals `UNDERVOLTAGE`, `drive_enable` equals FALSE; then set filtered value to 9500 and assert state returns to `NORMAL` with `drive_enable` TRUE

* **Unit Scenario: UTS-011-A2** (overvoltage max and recovery max)
  * **Arrange**: Set `state = NORMAL`, `filtered_mv = 16001`
  * **Act**: Call `PowerVoltageManager_Update`
  * **Assert**: `voltage_state` equals `OVERVOLTAGE`, `drive_enable` equals FALSE; repeat with `filtered_mv = 16000` and assert stays `NORMAL`; repeat recovery with 15500 and assert returns `NORMAL`

* **Unit Scenario: UTS-011-A3** (out-of-range ADC sample)
  * **Arrange**: Set `state = NORMAL`, ADC sample `-1`
  * **Act**: Call `PowerVoltageManager_Update`
  * **Assert**: result equals `E_SUPPLY_OUT_OF_RANGE`, `voltage_state` equals `UNDERVOLTAGE`, and `drive_enable` equals FALSE

#### Test Case: UTP-011-B (Brownout and Sleep/Wake State Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises NORMAL to BROWNOUT, BROWNOUT to NORMAL after self-test, and READY-to-STANDBY idle timeout transition.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Voltage/brownout emitter | ARCH-008 internal | Spy captures brownout event | Verifies notification behavior |

* **Unit Scenario: UTS-011-B1** (brownout transition)
  * **Arrange**: Set `state = NORMAL`, `drive_enable = TRUE`
  * **Act**: Call `PowerVoltageManager_OnBrownout(state)`
  * **Assert**: state equals `BROWNOUT`, `drive_enable` equals FALSE, and brownout event emitted once

* **Unit Scenario: UTS-011-B2** (idle sleep transition)
  * **Arrange**: Set power mode `READY`, `idle_ms = 4999`, `timeout_ms = 5000`
  * **Act**: Call `PowerVoltageManager_TickIdle` at 4999 ms then at 5000 ms
  * **Assert**: at 4999 power mode remains `READY`; at 5000 power mode equals `STANDBY`

---

### Module: MOD-012 (MotorHallHal)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/door-module/swcs/motor-hal/src/MotorHallHal.c`

#### Test Case: UTP-012-A (H-Bridge Drive State Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises IDLE to FORWARD, FORWARD to BRAKE on reversal request, BRAKE to REVERSE after dead time, and FORWARD to FAULT on fault input.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| H-bridge output register | HAL register interface | Mock register model with mode/duty capture | Isolates hardware registers |
| Fault pin input | GPIO interface | Stub returns LOW/HIGH per scenario | Fault transition control |

* **Unit Scenario: UTS-012-A1** (forward then reverse request with dead time)
  * **Arrange**: Set `hbridge_state = IDLE`, `last_applied_seq = 0`, request `mode = FORWARD`, `duty = 60`, valid CRC, `seq = 1`, fault pin HIGH
  * **Act**: Call `MotorHallHal_ApplyRequest` with forward request, then call with reverse request `seq = 2` before dead time expires
  * **Assert**: forward request sets state `FORWARD` and outputs forward PWM duty 60; reverse request sets outputs OFF, `deadtime_timer = DEADTIME_MS`, and state `BRAKE` (reverse not yet applied)

* **Unit Scenario: UTS-012-A2** (fault input transition)
  * **Arrange**: Set `hbridge_state = FORWARD`, fault pin LOW
  * **Act**: Call `MotorHallHal_ApplyRequest` with a new valid forward request `seq = 5`
  * **Assert**: result equals `E_HBRIDGE_FAULT`, `hbridge_state` equals `FAULT`, and all outputs are OFF

#### Test Case: UTP-012-B (Current Range and Hall Glitch Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers current conversion valid/out-of-range branches and Hall edge glitch rejection/acceptance branches.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Current ADC register | ADC interface | Stub returns scripted ADC counts | Deterministic conversion checks |
| Snapshot publisher | Internal double buffer | Spy captures published snapshots | Verifies sequence increment |

* **Unit Scenario: UTS-012-B1** (current range branches)
  * **Arrange**: Set `offset_counts = 500`, `scale_ma_per_count = 10`, ADC count 600
  * **Act**: Call `MotorHallHal_ReadCurrent(600)`, then call with a count producing `-10 mA`, then with a count producing `30001 mA`
  * **Assert**: count 600 yields `1000 mA`; negative and 30001 mA calls yield `E_SAMPLE_OUT_OF_RANGE` and do not publish a valid sample

* **Unit Scenario: UTS-012-B2** (Hall glitch branch)
  * **Arrange**: Set `last_edge_us = 1000`, `hall_edge_count = 0`
  * **Act**: Call `MotorHallHal_OnHallEdge(channel A, 1030)` then with timestamp 1100
  * **Assert**: edge at 1030 increments `glitch_count` without changing `hall_edge_count`; edge at 1100 updates `hall_edge_count` by 1 and publishes snapshot with incremented `snapshot_seq`

---

### Module: MOD-013 (SwitchInputFilter)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/door-module/swcs/motor-hal/src/SwitchInputFilter.c`

#### Test Case: UTP-013-A (Debounce Count Boundary Values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests active sample count at threshold-1, threshold, threshold+1 and invalid parameter boundaries.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| None | - | None - module is self-contained | Pure count filter |

* **Unit Scenario: UTS-013-A1** (threshold minus one)
  * **Arrange**: Set `samples` with 9 active-low samples and 1 inactive, `sample_count = 10`, `threshold = 10`, `active_level = 0`
  * **Act**: Call `SwitchInputFilter_Debounce`
  * **Assert**: debounced result equals FALSE

* **Unit Scenario: UTS-013-A2** (threshold exact)
  * **Arrange**: Set `samples` with all 10 samples active-low, `sample_count = 10`, `threshold = 10`, `active_level = 0`
  * **Act**: Call `SwitchInputFilter_Debounce`
  * **Assert**: debounced result equals TRUE

* **Unit Scenario: UTS-013-A3** (invalid threshold and sample count)
  * **Arrange**: Set `samples` valid pointer, `sample_count = 0`, `threshold = 10`
  * **Act**: Call `SwitchInputFilter_Debounce`; repeat with `sample_count = 40` above buffer size
  * **Assert**: both calls yield `E_BAD_REQUEST` and debounced result FALSE

---

### Module: MOD-014 (SafetySupervisor)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `ecus/door-module/swcs/safety-supervisor/src/SafetySupervisor.c`

#### Test Case: UTP-014-A (Supervisor and Watchdog State Transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Exercises NORMAL to WARN, WARN to SAFE_STATE, NORMAL to SAFE_STATE on heartbeat miss, and safe-state persistence until qualified reset.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Safe-state override emitter | ARCH-009 Interface View | Spy captures override assert/clear with counter/CRC | Verifies override contract |
| Heartbeat table | Internal array | Fixture sets per-task age values | Deterministic window checks |

* **Unit Scenario: UTS-014-A1** (normal to safe state on heartbeat miss)
  * **Arrange**: Set `state = NORMAL`, all heartbeats age 5 ms, `HEARTBEAT_TIMEOUT_MS = 20`, motor echo valid, fault flags clear
  * **Act**: Call `SafetySupervisor_Cycle`; then set one required heartbeat age to 21 ms and call again
  * **Assert**: first call keeps `state = NORMAL`; second call sets `state = SAFE_STATE`, `safe_state_request` asserted, and emits HEARTBEAT_MISS event

* **Unit Scenario: UTS-014-A2** (safe-state persistence and reset)
  * **Arrange**: Set `state = SAFE_STATE`, safe_state_request asserted
  * **Act**: Call `SafetySupervisor_Cycle` with valid heartbeats but `qualified_reset = FALSE`; then call with `qualified_reset = TRUE` and self-test passed
  * **Assert**: first call keeps `SAFE_STATE` asserted; second call returns `state = NORMAL` with `safe_state_request` cleared

#### Test Case: UTP-014-B (Plausibility and Watchdog Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers direction plausibility mismatch, critical fault during drive, watchdog sequence valid/invalid branches, and missing HAL acknowledge branch.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Safe-state override emitter | ARCH-009 Interface View | Spy captures calls | Verifies branch outcomes |

* **Unit Scenario: UTS-014-B1** (plausibility mismatch branch)
  * **Arrange**: Set `state = NORMAL`, heartbeats healthy, `motor_echo.mode = FORWARD`, `position_delta_direction = DOWN`, `hall_snapshot.valid = TRUE`
  * **Act**: Call `SafetySupervisor_Cycle`
  * **Assert**: `state` equals `SAFE_STATE`, event PLAUSIBILITY_FAIL emitted, and `safe_state_request` asserted

* **Unit Scenario: UTS-014-B2** (watchdog service valid and invalid sequence)
  * **Arrange**: Set `state = NORMAL`, `expected_seq = 7`
  * **Act**: Call `SafetySupervisor_OnWatchdogService(state, task_id, 7)`; then call with sequence 9
  * **Assert**: first call returns Ok and updates last good service time; second call yields `E_PLAUSIBILITY_FAILED`, sets `state = SAFE_STATE`, and emits WATCHDOG_VIOLATION

---

### Module: MOD-015 (NvmBlockStore)

**Parent Architecture Modules**: ARCH-011
**Target Source File(s)**: `ecus/door-module/swcs/nvm/src/NvmBlockStore.c`

#### Test Case: UTP-015-A (CRC Verification and Fallback Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers primary valid, primary invalid/redundant valid, both invalid, and write read-back failure branches.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Physical NVM blocks | HAL flash interface | In-memory fake with per-copy byte corruption | Safe deterministic corruption injection |
| CRC-16 routine | ARCH-013 Interface View | Real implementation with known vector check | Verifies actual integrity computation |

* **Unit Scenario: UTS-015-A1** (primary valid branch)
  * **Arrange**: Load primary and redundant records with matching valid CRC-16 and in-range payload for CALIBRATION
  * **Act**: Call `NvmBlockStore_Read(state, CALIBRATION)`
  * **Assert**: returns primary payload with `crc_ok = TRUE`, `source = PRIMARY`, and no error event

* **Unit Scenario: UTS-015-A2** (primary corrupt, both corrupt, write failure)
  * **Arrange**: Corrupt one byte in primary payload; then corrupt primary and redundant copies; then configure fake write read-back to fail
  * **Act**: Call `NvmBlockStore_Read` for each read case and call `NvmBlockStore_Write` in the write-failure case
  * **Assert**: first read returns redundant payload with `E_NVM_CRC_FAIL` warning event; second read returns defaults with `crc_ok = FALSE` and BOTH_COPIES_BAD event; write returns `E_NVM_WRITE_FAIL` and preserves previous valid record

#### Test Case: UTP-015-B (Record Length and Generation Boundary Values)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Tests payload length at max-1, max, max+1 and generation counter wrap with valid bit behavior.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Physical NVM blocks | HAL flash interface | In-memory fake | Captures writes and verifies ordering |

* **Unit Scenario: UTS-015-B1** (length max and max+1)
  * **Arrange**: Set `MAX_RECORD_LEN = 64`, payload length 64; repeat with length 65
  * **Act**: Call `NvmBlockStore_Write`
  * **Assert**: length 64 returns Ok; length 65 returns `E_BAD_REQUEST` and no physical write occurs

* **Unit Scenario: UTS-015-B2** (generation wrap)
  * **Arrange**: Stored generation 65535 for POSITION record
  * **Act**: Call `NvmBlockStore_Write` with valid 32-byte payload
  * **Assert**: returned Ok and written header generation equals 0 with valid bit set, and redundant copy is written and verified before primary

---

### Module: MOD-016 (DiagServiceRouter)

**Parent Architecture Modules**: ARCH-012
**Target Source File(s)**: `ecus/door-module/swcs/diag-service/src/DiagServiceRouter.c`

#### Test Case: UTP-016-A (UDS Service Routing Partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Partitions UDS requests into 0x19 read DTC, 0x22 known/unknown DID, 0x14 authorized/unauthorized clear, 0x31 protected normalization, 0x2F actuator, and unsupported SID classes.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| FaultDiagnostics | ARCH-005 Interface View | Stub returns fixed DTC snapshot and honors clear mask | Isolates diagnostic service routing |
| PositionManager routine | ARCH-003 Interface View | Stub returns scripted normalization routine state | Isolates routine control |
| Session/security context | Internal fields | Fixture sets session and security flag | Controls access branches |

* **Unit Scenario: UTS-016-A1** (0x22 known and unknown DID)
  * **Arrange**: Set request SID 0x22 with DID_WINDOW_STATUS, then with DID 0xFFFF
  * **Act**: Call `DiagServiceRouter_Handle` for each
  * **Assert**: known DID yields positive response 0x62 with DID data; unknown DID yields negative response with NRC 0x31

* **Unit Scenario: UTS-016-A2** (0x31 unauthorized and authorized routine start)
  * **Arrange**: Set request SID 0x31 with RID_NORMALIZATION, `security_access_valid = FALSE`; then repeat with `security_access_valid = TRUE`, `preconditions_ok = TRUE`
  * **Act**: Call `DiagServiceRouter_Handle` for each
  * **Assert**: unauthorized call yields NRC 0x33; authorized call yields positive 0x71 and sets `state = ROUTINE_ACTIVE`

* **Unit Scenario: UTS-016-A3** (0x14 unauthorized clear and unsupported SID)
  * **Arrange**: Set request SID 0x14 with `security_access_valid = FALSE`; then request SID 0x99
  * **Act**: Call `DiagServiceRouter_Handle` for each
  * **Assert**: 0x14 yields NRC 0x33 and FaultManager clear stub is not called; 0x99 yields negative response with NRC 0x11

---

### Module: MOD-017 (RuntimePlatform)

**Parent Architecture Modules**: ARCH-013
**Target Source File(s)**: `ecus/door-module/swcs/runtime/src/RuntimePlatform.c`

#### Test Case: UTP-017-A (CRC-16 Reference Vector and Watchdog Branch Coverage)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Covers CRC-16 computation with known vectors, invalid input guards, watchdog service valid/invalid sequence branches, and heartbeat mask mismatch branch.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Hardware watchdog | Watchdog HAL interface | Mock captures KickHardwareWatchdog calls and magic values | Verifies kick protocol without hardware |

* **Unit Scenario: UTS-017-A1** (CRC-16 known vector and invalid input)
  * **Arrange**: Set input data to ASCII `123456789` with length 9 and seed 0xFFFF; separately set length 257
  * **Act**: Call `RuntimePlatform_Crc16` for both
  * **Assert**: 9-byte input yields CRC-16/CCITT-FALSE value `0x29B1`; length 257 yields `E_BAD_REQUEST` and no table access

* **Unit Scenario: UTS-017-A2** (watchdog sequence and heartbeat mask branches)
  * **Arrange**: Set `expected_watchdog_seq = 3`, `REQUIRED_TASKS` mask all bits set, `heartbeat_mask` equal to required mask
  * **Act**: Call `RuntimePlatform_ServiceWatchdog` with sequence 3 and good mask; then with sequence 4 and missing-bit mask; then with sequence 4 and good mask
  * **Assert**: first call returns Ok, increments `expected_watchdog_seq` to 4, and calls KickHardwareWatchdog with `WATCHDOG_MAGIC`; second call yields `E_WATCHDOG_VIOLATION` and emits supervisor event without kick; third call returns Ok and kicks

---

## MC/DC Coverage (DO-178C Level A)

For each complex boolean decision in the Algorithmic/Logic View (illustrative ASIL B decision set; MC/DC evidence to be confirmed against the safety plan):

### MOD-003: Pinch qualification decision `pinch_qualified = speed_above AND ripple_above AND persist_count_met`

| Test | speed_above | ripple_above | persist_count_met | Decision | Independence Proof |
|------|-------------|--------------|-------------------|----------|--------------------|
| 1 | T | T | F | F | persist_count flips: row 1 vs row 2 |
| 2 | T | T | T | T | baseline true |
| 3 | F | T | T | F | speed flips: row 2 vs row 3 |
| 4 | T | F | T | F | ripple flips: row 2 vs row 4 |

* **Unit Scenario: UTS-003-B4**: Arrange speed above threshold, ripple above threshold, persist_count below limit / Act: evaluate / Assert: decision FALSE
* **Unit Scenario: UTS-003-B5**: Arrange speed above threshold, ripple above threshold, persist_count at limit / Act: evaluate / Assert: decision TRUE

### MOD-014: Safe-state decision `safe_state = heartbeat_miss OR plausibility_fail OR critical_fault_drive`

| Test | heartbeat_miss | plausibility_fail | critical_fault_drive | Decision | Independence Proof |
|------|----------------|-------------------|----------------------|----------|--------------------|
| 1 | F | F | F | F | baseline false |
| 2 | T | F | F | T | heartbeat flips: row 1 vs row 2 |
| 3 | F | T | F | T | plausibility flips: row 1 vs row 3 |
| 4 | F | F | T | T | critical fault flips: row 1 vs row 4 |

* **Unit Scenario: UTS-014-B3**: Arrange no heartbeat miss, no plausibility fail, no critical fault / Act: evaluate / Assert: safe_state FALSE
* **Unit Scenario: UTS-014-B4**: Arrange heartbeat miss true only / Act: evaluate / Assert: safe_state TRUE

## Variable-Level Fault Injection (ISO 26262)

| Variable | Module | Corruption | Expected Detection |
|----------|--------|------------|-------------------|
| `state` | MOD-001 | Force to undefined enum value 0xFF | DEFAULT branch transitions to safe motor OFF and reports E_BAD_REQUEST |
| `qualify_count` | MOD-003 | Force to 255 (above 15) | Saturating counter clamp and threshold comparison prevent overflow; no false QUALIFIED |
| `energy` | MOD-006 | Force to 0xFFFFFFFF | Saturation clamp to ENERGY_LIMIT and INHIBITED state; cooling path recovers |
| `raw_position` | MOD-005 | Force to -1 | Bounds check marks normalization invalid and returns E_HALL_INVALID |
| `freshness_ms` | MOD-009 | Force to 0xFFFF | Fail-locked comparison against 1000 ms yields LOCKED and FAULT |
| `error_count` | MOD-010 | Force to 65535 then increment | Saturating add prevents wrap; counter stays 65535 |
| `filtered_mv` | MOD-011 | Force to 65535 | Out-of-range supply handling forces UNDERVOLTAGE with drive_enable FALSE |
| `last_applied_seq` | MOD-012 | Force to request seq | Stale sequence check rejects duplicate request with E_BAD_REQUEST |
| `expected_seq` | MOD-014 | Force to mismatched value | Watchdog violation enters SAFE_STATE with override asserted |
| `crc16` | MOD-015 | Flip one bit in stored CRC | CRC verification fails and falls back to redundant copy or defaults |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Modules (MOD) | 17 (17 active, 0 deprecated) |
| Modules tested | 17 (excludes [EXTERNAL]) |
| Modules bypassed ([EXTERNAL]) | 0 |
| Total Test Cases (UTP) | 25 |
| Total Scenarios (UTS) | 63 |
| Modules with >=1 UTP | 17 / 17 (100%) (active, non-[EXTERNAL] items only) |
| Test Cases with >=1 UTS | 25 / 25 (100%) |
| **Overall Coverage (MOD to UTP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Statement & Branch Coverage | 7 | 28% |
| Boundary Value Analysis | 7 | 28% |
| Equivalence Partitioning | 3 | 12% |
| Strict Isolation | 0 | 0% |
| State Transition Testing | 8 | 32% |

## Uncovered Modules

None - full coverage achieved. No `[EXTERNAL]` modules are present in this feature.
