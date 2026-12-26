# Module Design: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/architecture-design.md`

## Overview

This module design decomposes the ten architecture modules into thirteen implementable low-level modules (twelve in-house modules plus one external diagnostic-stack adapter). Each module specifies its algorithmic or logic view with concrete pseudocode, its state machine view (Mermaid state diagram for stateful modules, stateless bypass for pure functions), its internal data structures and its error handling mapped to the architecture interface contracts. Source file paths are planned locations under `ecus/bcm/` and `ecus/door-module/`; the ECU folders are populated by the ECU-layer workstream. All numeric defaults and limits are illustrative engineering assumptions unless cited. Coding follows MISRA C:2012 aligned rules and AUTOSAR Classic Platform conventions (engineering assumption; [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).

## ID Schema

- **Module Design**: `MOD-NNN` - sequential identifier for each module (3-digit zero-padded)
- **Parent Architecture Modules**: Comma-separated `ARCH-NNN` list per module (many-to-many, authoritative for traceability)
- **Target Source File(s)**: Comma-separated file paths mapping to the planned repository code layout
- Example: `MOD-002` with Parent Architecture Modules `ARCH-002` - module serves that architecture component

## Module Designs

### Module: MOD-001 (Walk-Away State Machine)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `ecus/bcm/swcs/door/src/walkaway_state_machine.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION walkaway_step(event: WaEvent, inputs: WaInputs, config: WaConfig) -> WaResult:
    // Validate configuration and input freshness
    IF config.valid IS FALSE OR inputs.age_ms > config.input_timeout_ms THEN
        fault = WA_FAULT_INPUT_INVALID
        RETURN transition_to(state, DEGRADED, fault)

    // Evaluate preconditions used by several transitions
    ajar_blocks_lock = (inputs.door_ajar_mask != 0) OR inputs.occupant_detected
    all_fobs_outside = inputs.fob_valid_mask == inputs.learned_fob_mask AND
                       inputs.consensus_all_outside IS TRUE

    SWITCH state:
        CASE INHIBITED:
            IF event == EV_ARM AND NOT ajar_blocks_lock AND inputs.fob_inside_mask != 0 THEN
                armed = TRUE
                RETURN transition_to(state, MONITORING, WA_OK)
            RETURN keep_state(state, WA_OK)

        CASE MONITORING:
            IF event == EV_FAULT THEN
                RETURN transition_to(state, DEGRADED, WA_FAULT_DETECTED)
            IF ajar_blocks_lock THEN
                armed = FALSE
                RETURN transition_to(state, INHIBITED, WA_INHIBITED_AJAR)
            IF event == EV_FOB_EXIT_CONFIRMED AND all_fobs_outside THEN
                lock_timer_ms = config.lock_timer_ms   // default 2000 ms, illustrative
                lock_request_ts = inputs.timestamp
                RETURN transition_to(state, PENDING_LOCK, WA_OK)
            RETURN keep_state(state, WA_OK)

        CASE PENDING_LOCK:
            lock_timer_ms = lock_timer_ms - inputs.cycle_ms
            IF lock_timer_ms < 0 THEN lock_timer_ms = 0
            IF event == EV_OVERRIDE OR event == EV_FOB_REENTRY THEN
                armed = FALSE
                RETURN transition_to(state, MONITORING_OR_INHIBITED(event), WA_CANCELLED_OVERRIDE)
            IF ajar_blocks_lock THEN
                lock_timer_ms = 0
                RETURN transition_to(state, INHIBITED, WA_INHIBITED_AJAR)
            IF event == EV_FAULT THEN
                RETURN transition_to(state, DEGRADED, WA_FAULT_DETECTED)
            IF event == EV_LOCK_CONFIRMED THEN
                RETURN transition_to(state, LOCKED, WA_OK)
            IF lock_timer_ms == 0 AND event != EV_LOCK_CONFIRMED THEN
                // Timer expiry without all-door feedback: request single retry via ARCH-003
                RETURN keep_state(state, WA_RETRY_OR_TIMEOUT)
            RETURN keep_state(state, WA_OK)

        CASE LOCKED:
            IF event == EV_UNLOCK THEN
                armed = FALSE
                RETURN transition_to(state, INHIBITED, WA_OK)
            RETURN keep_state(state, WA_OK)

        CASE DEGRADED:
            IF event == EV_FAULT_RECOVERED AND inputs.fault_flags == 0 THEN
                RETURN transition_to(state, INHIBITED, WA_OK)
            RETURN keep_state(state, WA_OK)

        DEFAULT:
            RETURN transition_to(state, INHIBITED, WA_ERR_INVALID_STATE)
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> INHIBITED
    INHIBITED --> MONITORING : arm_conditions_true
    MONITORING --> PENDING_LOCK : fob_exit_confirmed
    PENDING_LOCK --> LOCKED : lock_confirmed
    PENDING_LOCK --> MONITORING : override_or_reentry
    PENDING_LOCK --> INHIBITED : door_ajar_or_occupant
    PENDING_LOCK --> DEGRADED : fault_detected
    MONITORING --> INHIBITED : door_ajar
    MONITORING --> DEGRADED : fault_detected
    LOCKED --> INHIBITED : unlock_requested
    LOCKED --> MONITORING : unlock_and_fob_inside
    DEGRADED --> INHIBITED : fault_recovered
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `state` | WaState enum | INHIBITED, MONITORING, PENDING_LOCK, LOCKED, DEGRADED | INHIBITED | Current operational state |
| `armed` | boolean | TRUE or FALSE | FALSE | Walk-away monitoring armed flag |
| `lock_timer_ms` | uint16 | 0 to 10000 ms | 0 | Remaining lock timer in milliseconds |
| `lock_request_ts` | uint32 | Monotonic timestamp | 0 | Timestamp of last fob exit confirmation |
| `config` | WaConfig struct | Validated calibration record | Defaults | Lock timer, input timeout, debounce inputs |
| `inputs` | WaInputs struct | Freshness-checked input snapshot | Zeroed | Consensus, masks, ajar, occupant, timestamp |
| `fault` | WaFault enum | None, input invalid, fault detected | None | Last fault classification |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Request not allowed in current state | WA_ERR_INVALID_STATE | ARCH-001 Interface View exception | Return keep_state with error; no output emitted |
| Input age exceeds configured timeout | WA_FAULT_INPUT_INVALID | ARCH-001 WalkAwayState fault flag | Enter DEGRADED; request diagnostic event via ARCH-005 |
| Timer expires before lock confirmation | WA_RETRY_OR_TIMEOUT | ARCH-001 LockAllRequest retry semantics | Keep PENDING_LOCK only for single retry window, then DEGRADED |
| Door ajar or occupant during pending lock | WA_INHIBITED_AJAR | ARCH-001 DoorAjarStatus contract | Cancel timer; enter INHIBITED; no lock command |

---

### Module: MOD-002 (Fob Zone Debouncer and Hysteresis Filter)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fob_zone_filter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION filter_fob_zone(prev: ZoneFilterState, sample: FobSample,
                         config: FilterConfig, now_ms: uint32) -> ZoneFilterState:
    result = prev

    // Reject unauthenticated or stale samples without changing filter state
    IF sample.auth_status IS FALSE THEN
        result.error = FOB_ERR_UNAUTHENTICATED
        RETURN result
    IF now_ms - sample.timestamp_ms > config.sample_max_age_ms THEN
        result.error = FOB_ERR_STALE_SAMPLE
        RETURN result

    SWITCH sample.zone:
        CASE INTERIOR:
            result.zone = INTERIOR
            result.outside_timer_ms = 0
            result.error = FOB_OK
        CASE BOUNDARY:
            // Boundary is not outside; keep previous accepted zone but do not advance timer
            IF prev.zone == EXTERIOR THEN
                result.zone = EXTERIOR
            ELSE
                result.zone = BOUNDARY
                result.outside_timer_ms = 0
            result.error = FOB_OK
        CASE EXTERIOR:
            IF prev.zone == INTERIOR AND sample.margin_mm < config.hysteresis_mm THEN
                // Within hysteresis band: not yet accepted as outside
                result.zone = BOUNDARY
                result.outside_timer_ms = 0
            ELSE
                IF prev.zone == EXTERIOR THEN
                    result.outside_timer_ms = prev.outside_timer_ms + config.sample_period_ms
                ELSE
                    result.outside_timer_ms = config.sample_period_ms
                IF result.outside_timer_ms >= config.exit_debounce_ms THEN
                    result.zone = EXTERIOR
                ELSE
                    result.zone = BOUNDARY
            result.error = FOB_OK
        DEFAULT:
            result.error = FOB_ERR_INVALID_ZONE
            RETURN result
    RETURN result
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `prev.zone` | Zone enum | INTERIOR, BOUNDARY, EXTERIOR | INTERIOR | Previously accepted zone |
| `prev.outside_timer_ms` | uint16 | 0 to 5000 ms | 0 | Accumulated outside time for debounce |
| `config.exit_debounce_ms` | uint16 | Default 500 ms; range 100 to 2000 ms | 500 | Debounce time to accept exit |
| `config.hysteresis_mm` | uint16 | Default 100 mm; range 0 to 500 mm | 100 | Hysteresis distance margin |
| `config.sample_max_age_ms` | uint16 | Default 300 ms | 300 | Staleness limit for samples |
| `sample.margin_mm` | uint16 | 0 to 2000 mm | 0 | Estimated distance beyond nominal boundary |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Unauthenticated sample | FOB_ERR_UNAUTHENTICATED | ARCH-002 FobSample auth status | Reject sample; keep previous filter state; no consensus update |
| Sample older than max age | FOB_ERR_STALE_SAMPLE | ARCH-002 Interface View exception | Reject sample; caller triggers localization timeout path |
| Unknown zone enum value | FOB_ERR_INVALID_ZONE | ARCH-002 Input constraints | Reject sample; keep previous state; report input fault |
| Out-of-range filter configuration | FOB_ERR_INVALID_CONFIG | ARCH-002 FilterConfig constraints | Use validated defaults from ARCH-007 |

---

### Module: MOD-003 (Multi-Fob Consensus Aggregator)

**Parent Architecture Modules**: ARCH-002
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fob_consensus.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION compute_fob_consensus(fob_count: uint8, entries: FobEntry[],
                               learned_mask: uint16, now_ms: uint32) -> ConsensusResult:
    IF fob_count > MAX_LEARNED_FOBS THEN
        RETURN ConsensusResult{all_outside: FALSE, valid: FALSE, error: FOB_ERR_TOO_MANY_FOBS}

    valid_mask = 0
    outside_mask = 0
    FOR i FROM 0 TO MAX_LEARNED_FOBS - 1:
        IF (learned_mask AND (1 << i)) != 0 THEN
            IF entries[i].valid IS TRUE AND entries[i].error == FOB_OK THEN
                valid_mask = valid_mask OR (1 << i)
                IF entries[i].zone == EXTERIOR THEN
                    outside_mask = outside_mask OR (1 << i)

    all_valid = (valid_mask == learned_mask)
    all_outside = all_valid AND (outside_mask == learned_mask)
    RETURN ConsensusResult{all_outside: all_outside, valid: all_valid,
                           valid_mask: valid_mask, timestamp_ms: now_ms, error: FOB_OK}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `entries[]` | FobEntry array | MAX_LEARNED_FOBS entries, size 8 (illustrative) | Zeroed | Per-fob filtered zone, validity and error |
| `learned_mask` | uint16 | At least one bit set at runtime | Configured | Bitmask of learned fobs |
| `valid_mask` | uint16 | Subset of learned mask | 0 | Fobs with valid fresh samples |
| `outside_mask` | uint16 | Subset of learned mask | 0 | Fobs classified EXTERIOR after debounce |
| `all_outside` | boolean | TRUE only when all learned fobs outside and valid | FALSE | Input to lock decision |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Fob count exceeds capacity | FOB_ERR_TOO_MANY_FOBS | ARCH-002 FobZoneConsensus validity | Return all_outside false; flag input fault |
| Any learned fob invalid | FOB_ERR_STALE_SAMPLE propagated | ARCH-002 FobZoneConsensus validity | Set consensus valid false; arming controller inhibits lock |
| Learned mask empty | FOB_ERR_NO_FOB | ARCH-002 Interface View | Return all_outside false; no lock decision |

---

### Module: MOD-004 (Lock Command Arbiter and Feedback Monitor)

**Parent Architecture Modules**: ARCH-003
**Target Source File(s)**: `ecus/bcm/swcs/door/src/lock_arbiter.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION arbitrate_lock(request: LockAllRequest, status: DoorStatus[MAX_DOORS],
                        attempt: uint8, override_active: boolean,
                        config: ArbiterConfig) -> ArbiterAction:
    IF override_active IS TRUE THEN
        RETURN ArbiterAction{action: CANCEL_LOCK, error: LOCK_OK}

    IF request.sequence == last_sequence THEN
        RETURN ArbiterAction{action: IGNORE_DUPLICATE, error: LOCK_ERR_DUPLICATE}
    last_sequence = request.sequence

    confirmed = 0
    failed = 0
    commands = EMPTY
    FOR d FROM 0 TO MAX_DOORS - 1:
        IF status[d].timeout IS TRUE OR status[d].crc_valid IS FALSE THEN
            failed = failed + 1
        ELSE IF status[d].lock_state == FAULTED OR status[d].plausibility_fault IS TRUE THEN
            failed = failed + 1
        ELSE IF status[d].lock_state == LOCKED AND status[d].latch_state == CLOSED THEN
            confirmed = confirmed + 1
        ELSE
            failed = failed + 1
        IF confirmed < MAX_DOORS AND attempt == 0 AND request.retry_allowed THEN
            commands = APPEND(commands, LOCK_COMMAND(d))

    IF confirmed == MAX_DOORS THEN
        RETURN ArbiterAction{action: SUCCESS, flash_count: 1, error: LOCK_OK}
    IF attempt < config.retry_count AND failed > 0 THEN
        RETURN ArbiterAction{action: RETRY, commands: commands,
                             error: LOCK_ERR_RETRY_NEEDED}
    RETURN ArbiterAction{action: FAULTED, door_mask: failed_mask,
                         error: LOCK_ERR_TIMEOUT}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `request.sequence` | uint8 | Rolling sequence number | 0 | Detects duplicate lock requests |
| `status[]` | DoorStatus array | MAX_DOORS entries, 4 doors (illustrative) | Unknown | Per-door lock state, latch state, fault flags |
| `attempt` | uint8 | 0 to retry_count | 0 | Current attempt index |
| `config.retry_count` | uint8 | Default 1; range 0 to 3 | 1 | Maximum retries per lock decision |
| `flash_count` | uint8 | 0 or 1 | 0 | Confirmation flash requests on success |
| `last_sequence` | uint8 | 0 to 255 | 0 | Last accepted request sequence |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Duplicate sequence number | LOCK_ERR_DUPLICATE | ARCH-003 Interface View | Ignore request; keep current state |
| Missing or invalid status frame | LOCK_ERR_TIMEOUT | ARCH-003 Output exception contract | Return RETRY on first attempt, FAULTED after retry |
| Latch switch or actuator fault reported | LOCK_ERR_DOOR_FAULT | ARCH-003 Interface View | Mark door FAULTED; no further retries for that door |
| Override active during arbitration | CANCEL_LOCK with LOCK_OK | ARCH-001 ManualOverride priority | Send no commands; return cancelled result |

---

### Module: MOD-005 (Door Module Lock Actuator Sequencer)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/lock/src/lock_actuator_sequencer.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION actuator_step(command: DoorCommand, hw: HwFeedback,
                       state: ActState, timer_ms: uint16, config: ActConfig) -> ActResult:
    SWITCH state:
        CASE IDLE:
            IF command == LOCK AND hw.supply_ok THEN
                hw.enable_drive(LOCK_DIRECTION)
                timer_ms = config.movement_timeout_ms
                RETURN ActResult{state: DRIVING_LOCK, command_active: TRUE}
            IF command == UNLOCK AND hw.supply_ok THEN
                hw.enable_drive(UNLOCK_DIRECTION)
                timer_ms = config.movement_timeout_ms
                RETURN ActResult{state: DRIVING_UNLOCK, command_active: TRUE}
            RETURN ActResult{state: IDLE, error: DOOR_OK}

        CASE DRIVING_LOCK, DRIVING_UNLOCK:
            IF hw.open_load OR hw.short_circuit THEN
                hw.disable_drive()
                RETURN ActResult{state: FAULT, error: DOOR_ERR_ACTUATOR_FAULT}
            timer_ms = timer_ms - config.cycle_ms
            IF hw.latch_state == COMMAND_TARGET(command) THEN
                hw.disable_drive()
                RETURN ActResult{state: SETTLING, error: DOOR_OK}
            IF timer_ms == 0 THEN
                hw.disable_drive()
                RETURN ActResult{state: FAULT, error: DOOR_ERR_MOVEMENT_TIMEOUT}
            RETURN ActResult{state: state, error: DOOR_OK}

        CASE SETTLING:
            IF hw.latch_state == COMMAND_TARGET(command) THEN
                RETURN ActResult{state: IDLE, error: DOOR_OK}
            RETURN ActResult{state: FAULT, error: DOOR_ERR_LATCH_PLAUSIBILITY}

        CASE FAULT:
            hw.disable_drive()
            IF command == CLEAR_FAULT THEN
                RETURN ActResult{state: IDLE, error: DOOR_OK}
            RETURN ActResult{state: FAULT, error: DOOR_ERR_ACTUATOR_FAULT}

        DEFAULT:
            hw.disable_drive()
            RETURN ActResult{state: FAULT, error: DOOR_ERR_INTERNAL}
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> DRIVING_LOCK : lock_command
    IDLE --> DRIVING_UNLOCK : unlock_command
    DRIVING_LOCK --> SETTLING : latch_reached
    DRIVING_UNLOCK --> SETTLING : latch_reached
    DRIVING_LOCK --> FAULT : open_load_or_timeout
    DRIVING_UNLOCK --> FAULT : open_load_or_timeout
    SETTLING --> IDLE : latch_stable
    SETTLING --> FAULT : plausibility_failure
    FAULT --> IDLE : clear_fault
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `state` | ActState enum | IDLE, DRIVING_LOCK, DRIVING_UNLOCK, SETTLING, FAULT | IDLE | Actuator sequencer state |
| `timer_ms` | uint16 | 0 to 5000 ms | 0 | Movement timeout countdown |
| `config.movement_timeout_ms` | uint16 | Default 1500 ms; range 500 to 3000 ms | 1500 | Maximum drive time before timeout |
| `config.cycle_ms` | uint8 | 10 ms on door module (illustrative) | 10 | Cyclic task period |
| `hw.open_load` | boolean | Latched diagnostics flag | FALSE | Actuator open-load detection |
| `hw.short_circuit` | boolean | Latched diagnostics flag | FALSE | Actuator short-circuit detection |
| `hw.latch_state` | LatchState enum | OPEN, CLOSED, UNKNOWN | UNKNOWN | Debounced latch switch state |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| H-bridge open-load or short circuit | DOOR_ERR_ACTUATOR_FAULT | ARCH-004 ActuatorDrive protection | Disable drive; enter FAULT; report fault flag in status frame |
| Movement timeout before latch reaches target | DOOR_ERR_MOVEMENT_TIMEOUT | ARCH-004 ActuatorDrive constraints | Disable drive; enter FAULT; report fault flag |
| Latch state implausible after settling | DOOR_ERR_LATCH_PLAUSIBILITY | ARCH-004 LatchSwitchRaw contract | Enter FAULT; report plausibility fault |
| Supply not OK at command | DOOR_ERR_SUPPLY_LOW | ARCH-004 Input constraints | Stay IDLE; report fault flag; no drive output |

---

### Module: MOD-006 (Latch Switch Debouncer and Fault Detector)

**Parent Architecture Modules**: ARCH-004
**Target Source File(s)**: `ecus/door-module/swcs/lock/src/latch_debounce.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION evaluate_latch(raw_level: Level, prev: LatchFilter, reported_state: LockState,
                        config: LatchConfig) -> LatchFilter:
    result = prev
    IF raw_level == prev.last_raw THEN
        IF prev.stable_ms < config.debounce_ms THEN
            result.stable_ms = prev.stable_ms + config.cycle_ms
        IF result.stable_ms >= config.debounce_ms THEN
            result.debounced_level = raw_level
    ELSE
        result.last_raw = raw_level
        result.stable_ms = 0

    // Plausibility: LOCKED report requires debounced latch CLOSED
    IF reported_state == LOCKED AND result.debounced_level != CLOSED THEN
        result.plausibility_fault = TRUE
    ELSE IF reported_state == UNLOCKED AND result.debounced_level != OPEN THEN
        result.plausibility_fault = TRUE
    ELSE
        result.plausibility_fault = prev.plausibility_fault
    RETURN result
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `last_raw` | Level enum | OPEN or CLOSED | OPEN | Previous raw switch sample |
| `stable_ms` | uint8 | 0 to 255 ms | 0 | Time the raw level has been stable |
| `debounced_level` | Level enum | OPEN or CLOSED | OPEN | Accepted debounced switch level |
| `config.debounce_ms` | uint8 | Default 10 ms; range 5 to 50 ms | 10 | Latch switch debounce time |
| `plausibility_fault` | boolean | TRUE or FALSE | FALSE | Set when reported state contradicts switch |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Bounce shorter than debounce time | None — filtered | ARCH-004 LatchSwitchRaw constraints | Keep previous debounced level |
| Reported state contradicts switch | DOOR_ERR_LATCH_PLAUSIBILITY | ARCH-004 status fault flags | Set plausibility_fault and report in next status frame |
| Unknown enum input | DOOR_ERR_INTERNAL | ARCH-004 Input constraints | Keep previous state and flag internal fault |

---

### Module: MOD-007 (Fault and DTC Manager)

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/bcm/swcs/door/src/fault_dtc_manager.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION process_fault_event(event: FaultEvent, entry: DtcEntry,
                             config: FaultConfig) -> DtcEntry:
    result = entry
    IF event.type == FAULT_CLEAR THEN
        IF entry.state == PENDING THEN
            result.state = FAULT_FREE
        ELSE IF entry.state == CONFIRMED THEN
            result.state = HEALING
            result.healing_cycles = 0
        RETURN result

    result.last_fault_ms = event.timestamp_ms
    SWITCH entry.state:
        CASE FAULT_FREE:
            result.state = PENDING
            result.pending_since_ms = event.timestamp_ms
        CASE PENDING:
            IF event.timestamp_ms - entry.pending_since_ms >= config.confirmation_ms THEN
                result.state = CONFIRMED
                result.occurrence_count = entry.occurrence_count + 1
                result.dtc_status = set_status_bits(entry.dtc_status, TEST_FAILED, CONFIRMED_DTC)
        CASE CONFIRMED:
            result.occurrence_count = min(entry.occurrence_count + 1, 255)
        CASE HEALING:
            result.state = CONFIRMED
        DEFAULT:
            result.state = PENDING
    result.dtc_code = map_fault_to_dtc(event.type)   // B1A00, U1A01, B1A10, B1A20 illustrative
    RETURN result

FUNCTION clear_dtc(request: UdsClearRequest, store: DtcStore) -> ClearResult:
    IF request.service != 0x14 THEN
        RETURN ClearResult{ok: FALSE, error: DIAG_ERR_INVALID_SERVICE}
    FOR each entry IN store:
        entry.dtc_status = clear_status_bits(entry.dtc_status)
        entry.occurrence_count = 0
    RETURN ClearResult{ok: TRUE, error: DIAG_OK}
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> FAULT_FREE
    FAULT_FREE --> PENDING : fault_detected
    PENDING --> CONFIRMED : confirmation_time_elapsed
    PENDING --> FAULT_FREE : fault_cleared
    CONFIRMED --> HEALING : recovery_requested
    HEALING --> FAULT_FREE : healing_complete
    HEALING --> CONFIRMED : fault_recurred
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `dtc_code` | uint32 | Illustrative IDs B1A00, U1A01, B1A10, B1A20 | 0 | Diagnostic trouble code mapped from fault type |
| `dtc_status` | uint8 | ISO 14229-1 status byte bits | 0 | DTC status bits including test failed and confirmed |
| `state` | FaultState enum | FAULT_FREE, PENDING, CONFIRMED, HEALING | FAULT_FREE | Fault lifecycle state |
| `pending_since_ms` | uint32 | Monotonic timestamp | 0 | Time first fault observed |
| `occurrence_count` | uint8 | 0 to 255 | 0 | Saturating occurrence counter |
| `config.confirmation_ms` | uint16 | Default 500 ms (illustrative) | 500 | Time to confirm pending fault |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Invalid UDS clear service | DIAG_ERR_INVALID_SERVICE | ARCH-005 UdsRequest constraints | Return negative response; leave DTC store unchanged |
| Non-volatile write failure | DIAG_ERR_NVM_WRITE | ARCH-005 DtcRecord NVM contract | Retry on next cycle once; report diagnostic fault |
| Unmapped fault type | DIAG_ERR_UNKNOWN_FAULT | ARCH-005 FaultEvent contract | Map to general walk-away DTC and flag for review |

---

### Module: MOD-008 (UDS and LIN Diagnostic Stack Adapter) [EXTERNAL]

**Parent Architecture Modules**: ARCH-005
**Target Source File(s)**: `ecus/bcm/swcs/door/src/uds_lin_adapter_config.c`

#### Algorithmic / Logic View

```pseudocode
// External wrapper configuration only; stack internals are out of scope
CONFIGURE uds_diagnostic_stack:
    DID_TABLE = [walkaway_status_did, walkaway_calibration_did, security_log_access_did]
    DTC_TABLE = [B1A00, U1A01, B1A10, B1A20]
    SESSION_GATE(0x2E) = extended_session_required
    SECURITY_GATE(0x2E, 0x27) = level_required
    REQUIRE_RESPONSE_PENDING(0x2E) = TRUE

CONFIGURE lin_diagnostic_stack:
    SCHEDULE = 100 ms (illustrative)
    POLL_FAULTS = [actuator_open_load, short_circuit, latch_plausibility]
    MAP_TO_BCM = BCM_fault_event_interface
```

#### State Machine View

N/A — External wrapper; stack behavior verified at integration level (ITP-005-B, ITP-010-B).

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `DID_TABLE` | Config table | 3 entries (illustrative) | Static | Maps diagnostic identifiers to BCM status and calibration signals |
| `DTC_TABLE` | Config table | 4 DTC mappings (illustrative) | Static | Maps fault types to DTC numbers and event memory |
| `SESSION_GATE` | Config | Extended session required | Static | Restricts calibration writes to non-default session |
| `SECURITY_GATE` | Config | Security access level required | Static | Restricts 0x2E and security log access |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Unsupported diagnostic service | DIAG_ERR_INVALID_SERVICE | ARCH-005 UdsRequest contract | Stack returns negative response; no state change |
| LIN diagnostic poll timeout | DIAG_ERR_LIN_TIMEOUT | ARCH-005 LIN diagnostic contract | Report communication fault for affected door |

---

### Module: MOD-009 (Secure Challenge-Response Verifier)

**Parent Architecture Modules**: ARCH-006
**Target Source File(s)**: `ecus/bcm/swcs/door/src/secure_ranging_verifier.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION verify_ranging_frame(frame: RangingFrame, challenge: ChallengeState,
                              config: SecConfig) -> SecResult:
    IF frame.crc_valid IS FALSE THEN
        RETURN SecResult{status: MAC_INVALID, error: SEC_ERR_MAC}
    IF frame.fob_id NOT IN challenge.learned_fob_ids THEN
        RETURN SecResult{status: UNAUTHENTICATED, error: SEC_ERR_UNKNOWN_FOB}
    IF challenge.nonce_active IS FALSE OR frame.challenge_nonce != challenge.active_nonce THEN
        RETURN SecResult{status: REPLAY_REJECTED, error: SEC_ERR_REPLAY}
    IF frame.freshness_counter <= challenge.last_counter[frame.fob_id] THEN
        RETURN SecResult{status: REPLAY_REJECTED, error: SEC_ERR_REPLAY}
    IF verify_mac(frame.payload, challenge.active_nonce, frame.mac) IS FALSE THEN
        RETURN SecResult{status: MAC_INVALID, error: SEC_ERR_MAC}
    IF frame.distance_m > config.max_range_m OR
       frame.relay_indicator IS TRUE OR
       frame.round_trip_us > config.max_round_trip_us THEN
        RETURN SecResult{status: RELAY_REJECTED, error: SEC_ERR_RELAY_SUSPECT}
    challenge.last_counter[frame.fob_id] = frame.freshness_counter
    RETURN SecResult{status: AUTHENTICATED, zone: frame.zone, error: SEC_OK}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `challenge.active_nonce` | uint64 | Fresh per authentication round | 0 | Active challenge nonce |
| `challenge.last_counter[]` | uint32 array | One per learned fob | 0 | Last accepted freshness counter |
| `config.max_range_m` | uint16 | Default 50 m (illustrative) | 50 | Maximum plausible fob distance |
| `config.max_round_trip_us` | uint16 | Default 1000 us (illustrative) | 1000 | Maximum plausible round-trip time |
| `frame.mac` | uint8 array | 8 bytes (illustrative) | Zeroed | Message authentication code over payload |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Malformed or bad CRC frame | SEC_ERR_MAC | ARCH-006 RangingFrame constraints | Reject frame; emit MAC failure security event |
| Stale nonce or counter not increasing | SEC_ERR_REPLAY | ARCH-006 exception contract | Reject frame; emit replay security event |
| Relay indicator or range or timing implausible | SEC_ERR_RELAY_SUSPECT | ARCH-006 exception contract | Reject frame; emit relay security event; no zone output |
| Unknown fob identifier | SEC_ERR_UNKNOWN_FOB | ARCH-006 ChallengeState learned list | Reject frame; increment authentication failure counter |

---

### Module: MOD-010 (Calibration Parameter Store)

**Parent Architecture Modules**: ARCH-007
**Target Source File(s)**: `ecus/bcm/swcs/door/src/calibration_store.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION validate_calibration(raw: RawCalibrationRecord) -> CalibrationResult:
    IF crc32(raw.payload) != raw.stored_crc THEN
        RETURN CalibrationResult{record: DEFAULT_CALIBRATION, crc_ok: FALSE,
                                 error: CAL_ERR_CRC}
    record = decode(raw.payload)
    IF record.lock_timer_ms < 500 OR record.lock_timer_ms > 5000 THEN
        RETURN CalibrationResult{record: DEFAULT_CALIBRATION, crc_ok: TRUE,
                                 error: CAL_ERR_RANGE}
    IF record.exit_debounce_ms < 100 OR record.exit_debounce_ms > 2000 THEN
        RETURN CalibrationResult{record: DEFAULT_CALIBRATION, crc_ok: TRUE,
                                 error: CAL_ERR_RANGE}
    IF record.hysteresis_mm > 500 OR record.retry_count > 3 THEN
        RETURN CalibrationResult{record: DEFAULT_CALIBRATION, crc_ok: TRUE,
                                 error: CAL_ERR_RANGE}
    RETURN CalibrationResult{record: record, crc_ok: TRUE, error: CAL_OK}

FUNCTION encode_calibration(value: CalibrationParams) -> RawCalibrationRecord:
    payload = encode(value)
    RETURN RawCalibrationRecord{payload: payload, stored_crc: crc32(payload)}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `DEFAULT_CALIBRATION` | CalibrationParams | 2000 ms, 500 ms, 100 mm, 1 retry (illustrative) | Constant | Documented fallback defaults |
| `lock_timer_ms` | uint16 | 500 to 5000 ms | 2000 | Walk-away lock timer calibration |
| `exit_debounce_ms` | uint16 | 100 to 2000 ms | 500 | Exit debounce calibration |
| `hysteresis_mm` | uint16 | 0 to 500 mm | 100 | Hysteresis distance calibration |
| `retry_count` | uint8 | 0 to 3 | 1 | Lock command retry calibration |
| `stored_crc` | uint32 | CRC-32 over payload | 0 | Integrity value of the calibration record |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| CRC-32 mismatch | CAL_ERR_CRC | ARCH-007 CalibrationSet CRC status | Return default record with fault flag; request DTC |
| Value outside range | CAL_ERR_RANGE | ARCH-007 exception contract | Reject write; retain previous valid record |
| Unauthorized write context | DIAG_ERR_SECURITY_ACCESS | ARCH-007 CalibrationWrite constraints | Reject request with negative response |

---

### Module: MOD-011 (Power Mode Sleep and Wake Handler)

**Parent Architecture Modules**: ARCH-008
**Target Source File(s)**: `ecus/bcm/swcs/door/src/power_mode_handler.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION evaluate_power_action(mode: PowerMode, fob_event: boolean,
                               idle_ms: uint16, wake_elapsed_ms: uint16,
                               pending_lock: boolean, config: PowerConfig) -> PowerResult:
    IF fob_event IS TRUE THEN
        IF wake_elapsed_ms > config.wake_budget_ms THEN
            RETURN PowerResult{action: STAY_AWAKE, error: PWR_ERR_WAKE_TIMEOUT}
        RETURN PowerResult{action: WAKE_AND_EVALUATE, error: PWR_OK}

    IF pending_lock IS TRUE THEN
        RETURN PowerResult{action: DEFER_SLEEP, error: PWR_OK}

    IF mode == OFF OR mode == ACC THEN
        IF idle_ms >= config.sleep_delay_ms THEN
            RETURN PowerResult{action: REQUEST_SLEEP, error: PWR_OK}
    ELSE
        RETURN PowerResult{action: STAY_AWAKE, error: PWR_OK}

    low_power_ok = (config.sleep_delay_ms <= 500)
    IF NOT low_power_ok THEN
        RETURN PowerResult{action: STAY_AWAKE, error: PWR_ERR_CONFIG}
    RETURN PowerResult{action: STAY_AWAKE, error: PWR_OK}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `idle_ms` | uint16 | 0 to 60000 ms | 0 | Time since last fob or closure activity |
| `config.sleep_delay_ms` | uint16 | Default 500 ms (illustrative) | 500 | Delay before sleep request |
| `config.wake_budget_ms` | uint16 | Default 100 ms (illustrative) | 100 | Maximum wake evaluation latency |
| `pending_lock` | boolean | TRUE or FALSE | FALSE | Pending walk-away lock flag from ARCH-001 |
| `mode` | PowerMode enum | OFF, ACC, ON, CRANK | OFF | Vehicle power mode |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Wake latency exceeds budget | PWR_ERR_WAKE_TIMEOUT | ARCH-008 WakeStatus contract | Stay awake; report timing fault to ARCH-005 |
| Sleep delay configuration invalid | PWR_ERR_CONFIG | ARCH-008 SleepRequest constraints | Use default 500 ms and flag calibration fault |
| Invalid power mode enum | PWR_ERR_INVALID_MODE | ARCH-008 PowerMode constraints | Treat as ON (stay awake) and report input fault |

---

### Module: MOD-012 (Platform Watchdog and Runtime Wrapper)

**Parent Architecture Modules**: ARCH-009
**Target Source File(s)**: `ecus/bcm/swcs/door/src/platform_runtime_wrapper.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION runtime_supervise(task: TaskTimingSample, e2e: E2eCheckResult,
                           config: RuntimeConfig) -> RuntimeResult:
    IF e2e.valid IS FALSE THEN
        RETURN RuntimeResult{action: REJECT_FRAME, error: PLAT_ERR_E2E_MISMATCH}
    IF task.execution_us > config.wcet_budget_us THEN
        RETURN RuntimeResult{action: REQUEST_SAFE_STATE, error: PLAT_ERR_WCET_EXCEEDED}
    IF task.deadline_missed IS TRUE THEN
        RETURN RuntimeResult{action: REQUEST_SAFE_STATE, error: PLAT_ERR_DEADLINE_MISSED}
    IF config.alloc_after_init_count > 0 THEN
        RETURN RuntimeResult{action: REQUEST_SAFE_STATE, error: PLAT_ERR_ALLOCATION}
    trigger_watchdog()
    RETURN RuntimeResult{action: TRIGGER_OK, error: PLAT_OK}
```

#### State Machine View

N/A — Stateless

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `config.wcet_budget_us` | uint16 | Default 5000 us (illustrative) | 5000 | WCET budget for 20 ms cyclic task |
| `config.alloc_after_init_count` | uint8 | Monitor counter | 0 | Counts dynamic allocations after initialization |
| `task.execution_us` | uint16 | 0 to 65535 us | 0 | Measured execution time of the last cycle |
| `task.deadline_missed` | boolean | TRUE or FALSE | FALSE | Cyclic deadline miss indicator |
| `e2e.valid` | boolean | TRUE or FALSE | TRUE | E2E CRC and alive counter result |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| E2E CRC or alive counter mismatch | PLAT_ERR_E2E_MISMATCH | ARCH-009 E2eCheckResult contract | Reject frame; notify ARCH-005; no state update |
| Execution exceeds WCET budget | PLAT_ERR_WCET_EXCEEDED | ARCH-009 TaskTimingSample contract | Request safe state; do not emit lock output |
| Dynamic allocation after initialization | PLAT_ERR_ALLOCATION | ARCH-009 runtime constraints | Request safe state; log diagnostic event |
| Watchdog trigger failure | PLAT_ERR_WATCHDOG | ARCH-009 WatchdogService contract | Force BCM reset; state machine restarts INHIBITED |

---

### Module: MOD-013 (Tamper-Evident Security Event Logger)

**Parent Architecture Modules**: ARCH-010
**Target Source File(s)**: `ecus/bcm/swcs/door/src/security_event_logger.c`

#### Algorithmic / Logic View

```pseudocode
FUNCTION append_security_event(event: SecurityEvent, log: SecurityLog,
                               storage: NvmStorage) -> LogResult:
    IF event.is_valid IS FALSE THEN
        RETURN LogResult{ok: FALSE, error: LOG_ERR_INVALID_EVENT}
    next_counter = log.monotonic_counter + 1
    IF log.count < LOG_CAPACITY THEN
        index = log.write_index
        log.count = log.count + 1
    ELSE
        index = log.write_index   // wraps to oldest entry
    entry = LogEntry{counter: next_counter, type: event.type,
                     source: event.source, fob_id: event.fob_id,
                     timestamp: event.timestamp_ms}
    entry.integrity_tag = compute_tag(log.prev_tag, entry)
    IF storage.write(index, entry) IS FALSE THEN
        RETURN LogResult{ok: FALSE, error: LOG_ERR_FULL_WRITE}
    log.entries[index] = entry
    log.write_index = (index + 1) MOD LOG_CAPACITY
    log.monotonic_counter = next_counter
    log.prev_tag = entry.integrity_tag
    RETURN LogResult{ok: TRUE, counter: next_counter, error: LOG_OK}

FUNCTION read_security_log(request: LogReadRequest, log: SecurityLog,
                           auth: AuthContext) -> LogReadResult:
    IF auth.authorized IS FALSE THEN
        RETURN LogReadResult{ok: FALSE, error: LOG_ERR_ACCESS_DENIED}
    RETURN LogReadResult{ok: TRUE, entries: select(log.entries, request.start, request.count),
                         error: LOG_OK}
```

#### State Machine View

```mermaid
stateDiagram-v2
    [*] --> LOG_EMPTY
    LOG_EMPTY --> LOG_ACTIVE : first_event
    LOG_ACTIVE --> LOG_ACTIVE : append_event
    LOG_ACTIVE --> LOG_FULL : count_reaches_capacity
    LOG_FULL --> LOG_FULL : append_event_rotate
    LOG_ACTIVE --> LOG_SEALED : storage_fault
    LOG_FULL --> LOG_SEALED : storage_fault
    LOG_SEALED --> LOG_ACTIVE : storage_recovered
```

#### Internal Data Structures

| Name | Type | Size/Constraints | Initialization | Description |
|------|------|-----------------|----------------|-------------|
| `entries[]` | LogEntry array | LOG_CAPACITY 32 entries (illustrative) | Zeroed | Rotating security event log |
| `write_index` | uint8 | 0 to 31 | 0 | Next write slot index |
| `count` | uint8 | 0 to 32 | 0 | Number of stored events up to capacity |
| `monotonic_counter` | uint32 | Strictly increasing | 0 | Event sequence counter |
| `prev_tag` | uint32 | Integrity chain tag | 0 | Previous entry tag used to chain entries |
| `auth.authorized` | boolean | Result of session and security check | FALSE | Read authorization context |

#### Error Handling & Return Codes

| Error Condition | Error Code / Exception | Architecture Contract | Recovery |
|----------------|----------------------|----------------------|----------|
| Non-volatile write failure | LOG_ERR_FULL_WRITE | ARCH-010 LogStatus contract | Return failure to caller; raise fault event; never drop silently |
| Unauthorized read request | LOG_ERR_ACCESS_DENIED | ARCH-010 LogReadRequest constraints | Reject request without exposing entries |
| Invalid event payload | LOG_ERR_INVALID_EVENT | ARCH-010 SecurityEvent constraints | Reject event and report caller fault |
| Integrity chain mismatch on read | LOG_ERR_INTEGRITY | ARCH-010 LogEntry integrity tag | Return integrity error and flag security log tamper event |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Module Designs (MOD) | 13 (13 active, 0 deprecated, 0 suspect) |
| External Modules (`[EXTERNAL]`) | 1 |
| Cross-Cutting Modules (`[CROSS-CUTTING]`) | 1 |
| Stateful Modules | 4 |
| Stateless Modules | 8 |
| Total Parent Architecture Modules Covered | 10 / 10 (100%) (active items only) |
| Modules with Pseudocode | 13 / 13 (100%) |
| **Forward Coverage (ARCH→MOD)** | **100%** |

## Derived Modules

None - all modules trace to existing architecture modules.
