# Unit Test Plan: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/module-design.md`

## Overview

This document defines the Unit Test Plan for Walk-Away Locking. Every non-external module design (`MOD-NNN`) in `module-design.md` has one or more Test Cases (`UTP-NNN-X`), and every Test Case has one or more executable Unit Scenarios (`UTS-NNN-X#`) in white-box Arrange/Act/Assert format. Unit tests verify internal module logic: control flow, data transformations, state transitions and variable boundaries. They isolate the module from other modules using the dependency and mock registry listed under each test case. MOD-008 is `[EXTERNAL]` and is bypassed at this level; its wrapper configuration is verified in integration testing. All numeric values are illustrative engineering assumptions unless cited.

## ID Schema

- **Unit Test Case**: `UTP-{NNN}-{X}` - where NNN matches the parent MOD, X is a letter suffix (A, B, C...)
- **Unit Test Scenario**: `UTS-{NNN}-{X}{#}` - nested under the parent UTP, with numeric suffix (1, 2, 3...)
- Example: `UTS-001-A1` is Scenario 1 of Test Case A verifying MOD-001

## ISO 29119-4 White-Box Techniques

Each test case identifies its technique by name and anchors to a specific module design view:

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Statement & Branch Coverage** | Algorithmic/Logic View | Every line and every True/False branch outcome |
| **Boundary Value Analysis** | Internal Data Structures | Scalar variable boundaries: min-1, min, mid, max, max+1 |
| **Equivalence Partitioning** | Internal Data Structures | Discrete non-scalar types: Booleans, Enums |
| **Strict Isolation** | Architecture Interface View | Every external dependency mocked or stubbed |
| **State Transition Testing** | State Machine View | Every transition including invalid ones |

## Unit Tests

### Module: MOD-001 (Walk-Away State Machine)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/bcm/swcs/door/src/walkaway_state_machine.c`

#### Test Case: UTP-001-A (State transitions for arming, exit, confirmation and invalid events)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Verifies valid transitions and one invalid transition of the walk-away state machine.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-001-A1** (INHIBITED to MONITORING)
  * **Arrange**: Set `state = INHIBITED`, `inputs.age_ms = 10`, `config.valid = TRUE`, `inputs.door_ajar_mask = 0`, `inputs.occupant_detected = FALSE`, `inputs.fob_valid_mask = 1`, `inputs.learned_fob_mask = 1`, `inputs.fob_inside_mask = 1`
  * **Act**: Call `walkaway_step(EV_ARM, inputs, config)`
  * **Assert**: `state` equals `MONITORING`; `armed` equals `TRUE`; `error` equals `WA_OK`

* **Unit Scenario: UTS-001-A2** (MONITORING to PENDING_LOCK)
  * **Arrange**: Set `state = MONITORING`, `armed = TRUE`, `inputs.consensus_all_outside = TRUE`, `inputs.fob_valid_mask = 1`, `inputs.learned_fob_mask = 1`, `inputs.fob_inside_mask = 0`, `inputs.door_ajar_mask = 0`, `config.lock_timer_ms = 2000`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)`
  * **Assert**: `state` equals `PENDING_LOCK`; `lock_timer_ms` equals `2000`; `error` equals `WA_OK`

* **Unit Scenario: UTS-001-A3** (Invalid transition from PENDING_LOCK)
  * **Arrange**: Set `state = PENDING_LOCK`, `lock_timer_ms = 1500`, `inputs.door_ajar_mask = 0`
  * **Act**: Call `walkaway_step(EV_ARM, inputs, config)`
  * **Assert**: `state` remains `PENDING_LOCK`; `lock_timer_ms` equals `1500`; `error` equals `WA_OK`

* **Unit Scenario: UTS-001-A4** (PENDING_LOCK to LOCKED)
  * **Arrange**: Set `state = PENDING_LOCK`, `lock_timer_ms = 1000`, `inputs.door_ajar_mask = 0`
  * **Act**: Call `walkaway_step(EV_LOCK_CONFIRMED, inputs, config)`
  * **Assert**: `state` equals `LOCKED`; `armed` remains `TRUE`; `error` equals `WA_OK`

#### Test Case: UTP-001-B (Lock timer scalar boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Verifies the `lock_timer_ms` variable boundary handling across the configured calibration range 500 to 5000 ms (illustrative) and the timer decrement floor.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-001-B1** (min-1)
  * **Arrange**: Set `config.lock_timer_ms = 499`, `config.valid = TRUE`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)` from `MONITORING`
  * **Assert**: `state` equals `DEGRADED`; `error` equals `WA_FAULT_INPUT_INVALID`

* **Unit Scenario: UTS-001-B2** (min)
  * **Arrange**: Set `config.lock_timer_ms = 500`, `config.valid = TRUE`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)` from `MONITORING`
  * **Assert**: `state` equals `PENDING_LOCK`; `lock_timer_ms` equals `500`

* **Unit Scenario: UTS-001-B3** (mid)
  * **Arrange**: Set `config.lock_timer_ms = 2000`, `config.valid = TRUE`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)` from `MONITORING`
  * **Assert**: `state` equals `PENDING_LOCK`; `lock_timer_ms` equals `2000`

* **Unit Scenario: UTS-001-B4** (max)
  * **Arrange**: Set `config.lock_timer_ms = 5000`, `config.valid = TRUE`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)` from `MONITORING`
  * **Assert**: `state` equals `PENDING_LOCK`; `lock_timer_ms` equals `5000`

* **Unit Scenario: UTS-001-B5** (max+1)
  * **Arrange**: Set `config.lock_timer_ms = 5001`, `config.valid = FALSE`
  * **Act**: Call `walkaway_step(EV_FOB_EXIT_CONFIRMED, inputs, config)` from `MONITORING`
  * **Assert**: `state` equals `DEGRADED`; `error` equals `WA_FAULT_INPUT_INVALID`

---

### Module: MOD-002 (Fob Zone Debouncer and Hysteresis Filter)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fob_zone_filter.c`

#### Test Case: UTP-002-A (Exit debounce timer boundary)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Verifies the `outside_timer_ms` threshold against `config.exit_debounce_ms = 500` ms.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-002-A1** (max-1 below acceptance)
  * **Arrange**: Set `prev.zone = BOUNDARY`, `prev.outside_timer_ms = 480`, `config.sample_period_ms = 20`, `config.exit_debounce_ms = 500`, `sample.zone = EXTERIOR`, `sample.auth_status = TRUE`, `sample.margin_mm = 150`, `now_ms = 1000`, `sample.timestamp_ms = 990`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `BOUNDARY`; `result.outside_timer_ms` equals `500`; `result.zone` is not yet promoted until the next evaluation threshold check

* **Unit Scenario: UTS-002-A2** (at acceptance threshold)
  * **Arrange**: Set `prev.zone = BOUNDARY`, `prev.outside_timer_ms = 500`, `config.sample_period_ms = 20`, `config.exit_debounce_ms = 500`, `sample.zone = EXTERIOR`, `sample.auth_status = TRUE`, `sample.margin_mm = 150`, `now_ms = 1000`, `sample.timestamp_ms = 990`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `EXTERIOR`; `result.outside_timer_ms` equals `520`; `result.error` equals `FOB_OK`

* **Unit Scenario: UTS-002-A3** (above acceptance threshold)
  * **Arrange**: Set `prev.zone = EXTERIOR`, `prev.outside_timer_ms = 520`, `now_ms = 1000`, `sample.timestamp_ms = 990`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `EXTERIOR`; `result.outside_timer_ms` equals `540`; `result.error` equals `FOB_OK`

#### Test Case: UTP-002-B (Sample authentication and zone enum partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies representative partitions of `sample.auth_status` and `sample.zone`.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-002-B1** (unauthenticated partition)
  * **Arrange**: Set `sample.auth_status = FALSE`, `sample.zone = EXTERIOR`, `prev.zone = INTERIOR`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `prev.zone`; `result.error` equals `FOB_ERR_UNAUTHENTICATED`

* **Unit Scenario: UTS-002-B2** (valid INTERIOR partition)
  * **Arrange**: Set `sample.auth_status = TRUE`, `sample.zone = INTERIOR`, `prev.zone = EXTERIOR`, `prev.outside_timer_ms = 500`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `INTERIOR`; `result.outside_timer_ms` equals `0`; `result.error` equals `FOB_OK`

* **Unit Scenario: UTS-002-B3** (invalid zone partition)
  * **Arrange**: Set `sample.auth_status = TRUE`, `sample.zone = 99`, `prev.zone = INTERIOR`
  * **Act**: Call `filter_fob_zone(prev, sample, config, now_ms)`
  * **Assert**: `result.zone` equals `INTERIOR`; `result.error` equals `FOB_ERR_INVALID_ZONE`

---

### Module: MOD-003 (Multi-Fob Consensus Aggregator)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fob_consensus.c`

#### Test Case: UTP-003-A (Consensus partition by fob mask)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies all-fobs-outside consensus over representative fob validity and zone partitions.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-003-A1** (all fobs outside partition)
  * **Arrange**: Set `fob_count = 2`, `learned_mask = 0b11`, `entries[0].valid = TRUE`, `entries[0].zone = EXTERIOR`, `entries[1].valid = TRUE`, `entries[1].zone = EXTERIOR`
  * **Act**: Call `compute_fob_consensus(fob_count, entries, learned_mask, 1000)`
  * **Assert**: `all_outside` equals `TRUE`; `valid_mask` equals `0b11`; `error` equals `FOB_OK`

* **Unit Scenario: UTS-003-A2** (one fob inside partition)
  * **Arrange**: Set `fob_count = 2`, `learned_mask = 0b11`, `entries[0].valid = TRUE`, `entries[0].zone = EXTERIOR`, `entries[1].valid = TRUE`, `entries[1].zone = INTERIOR`
  * **Act**: Call `compute_fob_consensus(fob_count, entries, learned_mask, 1000)`
  * **Assert**: `all_outside` equals `FALSE`; `valid_mask` equals `0b11`; `error` equals `FOB_OK`

* **Unit Scenario: UTS-003-A3** (invalid sample partition)
  * **Arrange**: Set `fob_count = 2`, `learned_mask = 0b11`, `entries[0].valid = TRUE`, `entries[0].zone = EXTERIOR`, `entries[1].valid = FALSE`, `entries[1].error = FOB_ERR_STALE_SAMPLE`
  * **Act**: Call `compute_fob_consensus(fob_count, entries, learned_mask, 1000)`
  * **Assert**: `all_outside` equals `FALSE`; `valid_mask` equals `0b01`; `valid` equals `FALSE`

---

### Module: MOD-004 (Lock Command Arbiter and Feedback Monitor)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `ecus/bcm/swcs/door/src/lock_arbiter.c`

#### Test Case: UTP-004-A (Arbitration branches for success, retry, fault and duplicate)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Exercises every decision branch of `arbitrate_lock` for success, retry, fault and duplicate request handling.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-004-A1** (all doors confirmed branch)
  * **Arrange**: Set `request.sequence = 7`, `last_sequence = 6`, `attempt = 0`, `override_active = FALSE`, every `status[d].crc_valid = TRUE`, `timeout = FALSE`, `lock_state = LOCKED`, `latch_state = CLOSED`, `plausibility_fault = FALSE`
  * **Act**: Call `arbitrate_lock(request, status, attempt, override_active, config)`
  * **Assert**: `result.action` equals `SUCCESS`; `result.flash_count` equals `1`; `error` equals `LOCK_OK`

* **Unit Scenario: UTS-004-A2** (one door failed on first attempt branch)
  * **Arrange**: Set `request.sequence = 8`, `last_sequence = 7`, `attempt = 0`, `status[2].lock_state = UNLOCKED`, the other doors LOCKED with valid latch, `config.retry_count = 1`
  * **Act**: Call `arbitrate_lock(request, status, attempt, override_active, config)`
  * **Assert**: `result.action` equals `RETRY`; `result.error` equals `LOCK_ERR_RETRY_NEEDED`; `result.commands` includes door 3 only

* **Unit Scenario: UTS-004-A3** (retry exhausted branch)
  * **Arrange**: Set `request.sequence = 9`, `last_sequence = 8`, `attempt = 1`, `status[2].lock_state = UNLOCKED`, `config.retry_count = 1`
  * **Act**: Call `arbitrate_lock(request, status, attempt, override_active, config)`
  * **Assert**: `result.action` equals `FAULTED`; `result.error` equals `LOCK_ERR_TIMEOUT`; `result.door_mask` has bit 2 set

* **Unit Scenario: UTS-004-A4** (duplicate sequence and override branches)
  * **Arrange**: Set `request.sequence = 9`, `last_sequence = 9`, `override_active = FALSE`
  * **Act**: Call `arbitrate_lock(request, status, attempt, override_active, config)`
  * **Assert**: `result.action` equals `IGNORE_DUPLICATE`; `error` equals `LOCK_ERR_DUPLICATE`

---

### Module: MOD-005 (Door Module Lock Actuator Sequencer)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/lock/src/lock_actuator_sequencer.c`

#### Test Case: UTP-005-A (Actuator state transitions and fault branches)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Verifies valid actuator transitions and fault entry from the state machine.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| H-bridge drive and feedback `hw` | ARCH-004 Interface View | Recording hardware abstraction mock | Verifies drive enable and disable calls deterministically |

* **Unit Scenario: UTS-005-A1** (IDLE to DRIVING_LOCK)
  * **Arrange**: Set `state = IDLE`, `command = LOCK`, `hw.supply_ok = TRUE`, `config.movement_timeout_ms = 1500`
  * **Act**: Call `actuator_step(command, hw, state, timer_ms, config)`
  * **Assert**: `result.state` equals `DRIVING_LOCK`; `hw.enable_drive_called` equals `TRUE`; `hw.drive_direction` equals `LOCK_DIRECTION`

* **Unit Scenario: UTS-005-A2** (DRIVING_LOCK to FAULT on open load)
  * **Arrange**: Set `state = DRIVING_LOCK`, `timer_ms = 1000`, `hw.open_load = TRUE`, `hw.latch_state = OPEN`
  * **Act**: Call `actuator_step(command, hw, state, timer_ms, config)`
  * **Assert**: `result.state` equals `FAULT`; `hw.disable_drive_called` equals `TRUE`; `error` equals `DOOR_ERR_ACTUATOR_FAULT`

* **Unit Scenario: UTS-005-A3** (DRIVING_LOCK to SETTLING on latch reached)
  * **Arrange**: Set `state = DRIVING_LOCK`, `command = LOCK`, `timer_ms = 1000`, `hw.open_load = FALSE`, `hw.short_circuit = FALSE`, `hw.latch_state = CLOSED`
  * **Act**: Call `actuator_step(command, hw, state, timer_ms, config)`
  * **Assert**: `result.state` equals `SETTLING`; `hw.disable_drive_called` equals `TRUE`; `error` equals `DOOR_OK`

* **Unit Scenario: UTS-005-A4** (Invalid CLEAR_FAULT while DRIVING_LOCK)
  * **Arrange**: Set `state = DRIVING_LOCK`, `command = CLEAR_FAULT`, `timer_ms = 900`, `hw.latch_state = OPEN`
  * **Act**: Call `actuator_step(command, hw, state, timer_ms, config)`
  * **Assert**: `result.state` equals `DRIVING_LOCK`; `timer_ms` decremented to `890`; no drive reconfiguration

---

### Module: MOD-006 (Latch Switch Debouncer and Fault Detector)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/lock/src/latch_debounce.c`

#### Test Case: UTP-006-A (Latch debounce time boundary)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Verifies `stable_ms` against the debounce threshold with 9 ms, 10 ms and 11 ms stable samples.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-006-A1** (below debounce threshold)
  * **Arrange**: Set `prev.last_raw = CLOSED`, `prev.stable_ms = 0`, `config.debounce_ms = 10`, `config.cycle_ms = 1`, `raw_level = CLOSED`, `reported_state = UNLOCKED`
  * **Act**: Call `evaluate_latch(raw_level, prev, reported_state, config)` nine times
  * **Assert**: `result.debounced_level` equals `OPEN`; `result.stable_ms` equals `9`

* **Unit Scenario: UTS-006-A2** (at debounce threshold)
  * **Arrange**: Set `prev.last_raw = CLOSED`, `prev.stable_ms = 9`, `prev.debounced_level = OPEN`, `config.debounce_ms = 10`, `config.cycle_ms = 1`, `raw_level = CLOSED`, `reported_state = LOCKED`
  * **Act**: Call `evaluate_latch(raw_level, prev, reported_state, config)`
  * **Assert**: `result.debounced_level` equals `CLOSED`; `result.stable_ms` equals `10`; `result.plausibility_fault` equals `FALSE`

* **Unit Scenario: UTS-006-A3** (raw level change resets timer)
  * **Arrange**: Set `prev.last_raw = OPEN`, `prev.stable_ms = 9`, `raw_level = CLOSED`
  * **Act**: Call `evaluate_latch(raw_level, prev, reported_state, config)`
  * **Assert**: `result.last_raw` equals `CLOSED`; `result.stable_ms` equals `0`; `result.debounced_level` equals `OPEN`

#### Test Case: UTP-006-B (Reported state and switch plausibility partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies plausibility fault partitions for reported lock state against debounced switch state.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-006-B1** (LOCKED with OPEN switch)
  * **Arrange**: Set `prev.debounced_level = OPEN`, `prev.plausibility_fault = FALSE`, `raw_level = OPEN`, `reported_state = LOCKED`
  * **Act**: Call `evaluate_latch(raw_level, prev, reported_state, config)`
  * **Assert**: `result.plausibility_fault` equals `TRUE`

* **Unit Scenario: UTS-006-B2** (UNLOCKED with CLOSED switch)
  * **Arrange**: Set `prev.last_raw = CLOSED`, `prev.stable_ms = 10`, `raw_level = CLOSED`, `prev.debounced_level = OPEN`, `reported_state = UNLOCKED`
  * **Act**: Call `evaluate_latch(raw_level, prev, reported_state, config)`
  * **Assert**: `result.debounced_level` equals `CLOSED`; `result.plausibility_fault` equals `TRUE`

---

### Module: MOD-007 (Fault and DTC Manager)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fault_dtc_manager.c`

#### Test Case: UTP-007-A (Fault lifecycle state transitions)

**Technique**: State Transition Testing
**Target View**: State Machine View
**Description**: Verifies transitions across FAULT_FREE, PENDING, CONFIRMED and HEALING.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-007-A1** (FAULT_FREE to CONFIRMED over confirmation time)
  * **Arrange**: Set `entry.state = FAULT_FREE`, `entry.occurrence_count = 0`, `config.confirmation_ms = 500`, `event.type = FAULT_LOCALIZATION_TIMEOUT`, `event.timestamp_ms = 1000`
  * **Act**: Call `process_fault_event(event, entry, config)` at timestamp 1000 and then a fault event at 1500
  * **Assert**: `result.state` equals `CONFIRMED`; `result.occurrence_count` equals `1`; `result.dtc_code` equals `B1A00`

* **Unit Scenario: UTS-007-A2** (PENDING to FAULT_FREE on clear)
  * **Arrange**: Set `entry.state = PENDING`, `entry.pending_since_ms = 1100`, `event.type = FAULT_CLEAR`
  * **Act**: Call `process_fault_event(event, entry, config)`
  * **Assert**: `result.state` equals `FAULT_FREE`; `occurrence_count` unchanged at `0`

* **Unit Scenario: UTS-007-A3** (HEALING to CONFIRMED when fault recurs)
  * **Arrange**: Set `entry.state = HEALING`, `entry.healing_cycles = 1`, `event.type = FAULT_LIN_TIMEOUT`, `event.timestamp_ms = 2000`
  * **Act**: Call `process_fault_event(event, entry, config)`
  * **Assert**: `result.state` equals `CONFIRMED`; `result.dtc_code` equals `U1A01`

#### Test Case: UTP-007-B (DTC mapping and clear request partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies fault-to-DTC mapping and clear request handling partitions.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-007-B1** (latch fault mapping)
  * **Arrange**: Set `entry.state = PENDING`, `entry.pending_since_ms = 1000`, `config.confirmation_ms = 500`, `event.type = FAULT_LATCH_STUCK`, `event.timestamp_ms = 1600`
  * **Act**: Call `process_fault_event(event, entry, config)`
  * **Assert**: `result.dtc_code` equals `B1A10`; `result.state` equals `CONFIRMED`

* **Unit Scenario: UTS-007-B2** (valid and invalid clear service partitions)
  * **Arrange**: Set `store` with one CONFIRMED DTC, `request.service = 0x14`
  * **Act**: Call `clear_dtc(request, store)`
  * **Assert**: `result.ok` equals `TRUE`; `entry.occurrence_count` equals `0`; DTC status bits cleared

---

### Module: MOD-008 (UDS and LIN Diagnostic Stack Adapter) [EXTERNAL]

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/bcm/swcs/door/src/uds_lin_adapter_config.c`

### External Module Bypass: MOD-008 (UDS and LIN Diagnostic Stack Adapter)

> Module MOD-008 is [EXTERNAL] - wrapper behavior is verified at integration level (ITP-005-B, ITP-010-B) and not unit-tested directly.

---

### Module: MOD-009 (Secure Challenge-Response Verifier)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `ecus/bcm/swcs/door/src/secure_ranging_verifier.c`

#### Test Case: UTP-009-A (Verification decision branches)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Exercises the MAC, replay, unknown-fob and relay branches of `verify_ranging_frame`.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `verify_mac` cryptographic primitive | ARCH-006 Interface View | Stub returning configured TRUE or FALSE | Isolates verifier logic from cryptographic library implementation |

* **Unit Scenario: UTS-009-A1** (authenticated branch)
  * **Arrange**: Set `frame.crc_valid = TRUE`, `frame.fob_id = 1` in `challenge.learned_fob_ids`, `challenge.nonce_active = TRUE`, `frame.challenge_nonce = challenge.active_nonce`, `frame.freshness_counter = 11` greater than `challenge.last_counter[1] = 10`, `frame.distance_m = 10`, `frame.relay_indicator = FALSE`, `frame.round_trip_us = 200`, `verify_mac` stub `TRUE`
  * **Act**: Call `verify_ranging_frame(frame, challenge, config)`
  * **Assert**: `result.status` equals `AUTHENTICATED`; `challenge.last_counter[1]` equals `11`; `error` equals `SEC_OK`

* **Unit Scenario: UTS-009-A2** (replay branch)
  * **Arrange**: Set `frame.crc_valid = TRUE`, `frame.freshness_counter = 10`, `challenge.last_counter[1] = 10`, nonce matches
  * **Act**: Call `verify_ranging_frame(frame, challenge, config)`
  * **Assert**: `result.status` equals `REPLAY_REJECTED`; `error` equals `SEC_ERR_REPLAY`

* **Unit Scenario: UTS-009-A3** (relay branch)
  * **Arrange**: Set valid frame with fresh counter 12, `frame.relay_indicator = TRUE`
  * **Act**: Call `verify_ranging_frame(frame, challenge, config)`
  * **Assert**: `result.status` equals `RELAY_REJECTED`; `error` equals `SEC_ERR_RELAY_SUSPECT`

* **Unit Scenario: UTS-009-A4** (bad MAC branch)
  * **Arrange**: Set valid frame with fresh counter 13, `verify_mac` stub `FALSE`
  * **Act**: Call `verify_ranging_frame(frame, challenge, config)`
  * **Assert**: `result.status` equals `MAC_INVALID`; `error` equals `SEC_ERR_MAC`

---

### Module: MOD-010 (Calibration Parameter Store)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `ecus/bcm/swcs/door/src/calibration_store.c`

#### Test Case: UTP-010-A (Lock timer calibration boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Verifies `lock_timer_ms` boundaries against the valid calibration range 500 to 5000 ms.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-010-A1** (min-1)
  * **Arrange**: Build `raw.payload` decoding to `lock_timer_ms = 499` with valid `stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.error` equals `CAL_ERR_RANGE`; `result.record.lock_timer_ms` equals `2000`

* **Unit Scenario: UTS-010-A2** (min)
  * **Arrange**: Build `raw.payload` decoding to `lock_timer_ms = 500` with valid `stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.error` equals `CAL_OK`; `result.record.lock_timer_ms` equals `500`

* **Unit Scenario: UTS-010-A3** (mid)
  * **Arrange**: Build `raw.payload` decoding to `lock_timer_ms = 2000` with valid `stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.error` equals `CAL_OK`; `result.record.lock_timer_ms` equals `2000`

* **Unit Scenario: UTS-010-A4** (max)
  * **Arrange**: Build `raw.payload` decoding to `lock_timer_ms = 5000` with valid `stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.error` equals `CAL_OK`; `result.record.lock_timer_ms` equals `5000`

* **Unit Scenario: UTS-010-A5** (max+1)
  * **Arrange**: Build `raw.payload` decoding to `lock_timer_ms = 5001` with valid `stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.error` equals `CAL_ERR_RANGE`; `result.record.lock_timer_ms` equals `2000`

#### Test Case: UTP-010-B (CRC integrity partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies valid and invalid CRC-32 partitions for calibration records.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-010-B1** (CRC mismatch)
  * **Arrange**: Build `raw` from valid parameters but flip one bit of `raw.stored_crc`
  * **Act**: Call `validate_calibration(raw)`
  * **Assert**: `result.crc_ok` equals `FALSE`; `error` equals `CAL_ERR_CRC`; `result.record` equals `DEFAULT_CALIBRATION`

* **Unit Scenario: UTS-010-B2** (encode and validate round trip)
  * **Arrange**: Set `value.lock_timer_ms = 2500`, `value.exit_debounce_ms = 600`, `value.hysteresis_mm = 120`, `value.retry_count = 1`
  * **Act**: Call `encode_calibration(value)` then `validate_calibration(raw)`
  * **Assert**: `result.crc_ok` equals `TRUE`; `result.record.lock_timer_ms` equals `2500`; `error` equals `CAL_OK`

---

### Module: MOD-011 (Power Mode Sleep and Wake Handler)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `ecus/bcm/swcs/door/src/power_mode_handler.c`

#### Test Case: UTP-011-A (Power mode and wake partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies sleep, stay-awake, deferred sleep and wake-timeout partitions.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-011-A1** (OFF idle sleep partition)
  * **Arrange**: Set `mode = OFF`, `fob_event = FALSE`, `pending_lock = FALSE`, `idle_ms = 500`, `config.sleep_delay_ms = 500`
  * **Act**: Call `evaluate_power_action(mode, fob_event, idle_ms, wake_elapsed_ms, pending_lock, config)`
  * **Assert**: `result.action` equals `REQUEST_SLEEP`; `error` equals `PWR_OK`

* **Unit Scenario: UTS-011-A2** (ON stay-awake partition)
  * **Arrange**: Set `mode = ON`, `fob_event = FALSE`, `pending_lock = FALSE`, `idle_ms = 1000`
  * **Act**: Call `evaluate_power_action(mode, fob_event, idle_ms, wake_elapsed_ms, pending_lock, config)`
  * **Assert**: `result.action` equals `STAY_AWAKE`; `error` equals `PWR_OK`

* **Unit Scenario: UTS-011-A3** (wake timeout partition)
  * **Arrange**: Set `mode = OFF`, `fob_event = TRUE`, `wake_elapsed_ms = 101`, `config.wake_budget_ms = 100`
  * **Act**: Call `evaluate_power_action(mode, fob_event, idle_ms, wake_elapsed_ms, pending_lock, config)`
  * **Assert**: `result.action` equals `STAY_AWAKE`; `error` equals `PWR_ERR_WAKE_TIMEOUT`

---

### Module: MOD-012 (Platform Watchdog and Runtime Wrapper)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/bcm/swcs/door/src/platform_runtime_wrapper.c`

#### Test Case: UTP-012-A (Supervision decision branches)

**Technique**: Statement & Branch Coverage
**Target View**: Algorithmic/Logic View
**Description**: Exercises the E2E reject, WCET exceeded, allocation violation and healthy watchdog branches.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| `trigger_watchdog` service | ARCH-009 Interface View | Spy stub recording call count | Verifies watchdog trigger only on healthy cycle |

* **Unit Scenario: UTS-012-A1** (healthy branch)
  * **Arrange**: Set `e2e.valid = TRUE`, `task.execution_us = 5000`, `task.deadline_missed = FALSE`, `config.wcet_budget_us = 5000`, `config.alloc_after_init_count = 0`
  * **Act**: Call `runtime_supervise(task, e2e, config)`
  * **Assert**: `result.action` equals `TRIGGER_OK`; `error` equals `PLAT_OK`; watchdog spy call count equals `1`

* **Unit Scenario: UTS-012-A2** (WCET exceeded branch)
  * **Arrange**: Set `e2e.valid = TRUE`, `task.execution_us = 5001`, `config.wcet_budget_us = 5000`
  * **Act**: Call `runtime_supervise(task, e2e, config)`
  * **Assert**: `result.action` equals `REQUEST_SAFE_STATE`; `error` equals `PLAT_ERR_WCET_EXCEEDED`; watchdog spy call count equals `0`

* **Unit Scenario: UTS-012-A3** (E2E mismatch branch)
  * **Arrange**: Set `e2e.valid = FALSE`, `task.execution_us = 1000`
  * **Act**: Call `runtime_supervise(task, e2e, config)`
  * **Assert**: `result.action` equals `REJECT_FRAME`; `error` equals `PLAT_ERR_E2E_MISMATCH`

* **Unit Scenario: UTS-012-A4** (allocation violation branch)
  * **Arrange**: Set `e2e.valid = TRUE`, `task.execution_us = 1000`, `config.alloc_after_init_count = 1`
  * **Act**: Call `runtime_supervise(task, e2e, config)`
  * **Assert**: `result.action` equals `REQUEST_SAFE_STATE`; `error` equals `PLAT_ERR_ALLOCATION`

---

### Module: MOD-013 (Tamper-Evident Security Event Logger)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `ecus/bcm/swcs/door/src/security_event_logger.c`

#### Test Case: UTP-013-A (Log capacity and monotonic counter boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Internal Data Structures
**Description**: Verifies the 32-entry ring buffer boundaries and monotonic counter increments.

**Dependency & Mock Registry:**

| Dependency | Source | Mock/Stub Strategy | Rationale |
|------------|--------|-------------------|-----------|
| Non-volatile storage | ARCH-010 LogEntry NVM contract | In-memory fake storage with write success flag | Allows deterministic capacity rollover and write failure tests |

* **Unit Scenario: UTS-013-A1** (count below capacity)
  * **Arrange**: Set `log.count = 31`, `log.write_index = 31`, `log.monotonic_counter = 31`, `event.is_valid = TRUE`, storage fake returns `TRUE`
  * **Act**: Call `append_security_event(event, log, storage)`
  * **Assert**: `result.ok` equals `TRUE`; `log.count` equals `32`; `log.monotonic_counter` equals `32`; `log.write_index` equals `0`

* **Unit Scenario: UTS-013-A2** (at capacity rollover)
  * **Arrange**: Set `log.count = 32`, `log.write_index = 0`, `log.monotonic_counter = 32`, `event.is_valid = TRUE`, storage fake returns `TRUE`
  * **Act**: Call `append_security_event(event, log, storage)`
  * **Assert**: `result.ok` equals `TRUE`; `log.count` equals `32`; `log.monotonic_counter` equals `33`; `log.write_index` equals `1`; entry at index 0 replaced

* **Unit Scenario: UTS-013-A3** (storage write failure)
  * **Arrange**: Set `log.count = 10`, `event.is_valid = TRUE`, storage fake returns `FALSE`
  * **Act**: Call `append_security_event(event, log, storage)`
  * **Assert**: `result.ok` equals `FALSE`; `error` equals `LOG_ERR_FULL_WRITE`; `log.monotonic_counter` unchanged at `10`

#### Test Case: UTP-013-B (Read authorization partitions)

**Technique**: Equivalence Partitioning
**Target View**: Internal Data Structures
**Description**: Verifies authorized and unauthorized read-out partitions.

**Dependency & Mock Registry:**

None - module is self-contained

* **Unit Scenario: UTS-013-B1** (authorized read)
  * **Arrange**: Set `log.count = 5`, `auth.authorized = TRUE`, `request.start = 0`, `request.count = 5`
  * **Act**: Call `read_security_log(request, log, auth)`
  * **Assert**: `result.ok` equals `TRUE`; `result.entries` length equals `5`; `error` equals `LOG_OK`

* **Unit Scenario: UTS-013-B2** (unauthorized read)
  * **Arrange**: Set `auth.authorized = FALSE`, `log.count = 5`
  * **Act**: Call `read_security_log(request, log, auth)`
  * **Assert**: `result.ok` equals `FALSE`; `error` equals `LOG_ERR_ACCESS_DENIED`

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Modules (MOD) | 13 (13 active, 0 deprecated) |
| Modules tested | 12 (excludes [EXTERNAL]) |
| Modules bypassed ([EXTERNAL]) | 1 |
| Total Test Cases (UTP) | 18 |
| Total Scenarios (UTS) | 59 |
| Modules with >=1 UTP | 12 / 12 (100%) (active, non-[EXTERNAL] items only) |
| Test Cases with >=1 UTS | 18 / 18 (100%) |
| **Overall Coverage (MOD→UTP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Statement & Branch Coverage | 3 | 17% |
| Boundary Value Analysis | 5 | 28% |
| Equivalence Partitioning | 7 | 38% |
| Strict Isolation | 0 | 0% |
| State Transition Testing | 3 | 17% |

## Uncovered Modules

None - full coverage achieved.
