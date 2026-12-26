# Architecture Design: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/system-design.md`

## Overview

This architecture design decomposes the ten walk-away locking system components into software modules allocated to the BCM application (SWC `SWC-BCM-DOOR`), the BCM platform services and the door-module application (SWC `SWC-DDM-LOCK`). The architecture follows an AUTOSAR Classic thinking model: application modules exchange signals and client-server requests through the RTE, platform services provide scheduling, watchdog and diagnostics, and a shared tamper-evident event logger serves both the diagnostic and security concerns. The architecture views follow IEEE 42010 / Kruchten 4+1 (logical, process, interface contracts and data flow). All timing and memory values are illustrative engineering assumptions unless cited.

## ID Schema

- **Architecture Module**: `ARCH-NNN` - sequential identifier for each module
- **Parent System Components**: Comma-separated `SYS-NNN` list per module (many-to-many)
- **Cross-Cutting Tag**: `[CROSS-CUTTING]` for infrastructure or utility modules not traceable to a specific SYS
- Example: `ARCH-001` with Parent System Components `SYS-001, SYS-003` - module serves both components

## Logical View — Component Breakdown (IEEE 42010 / Kruchten 4+1)

| ARCH ID | Name | Description | Parent System Components | Type |
|---------|------|-------------|--------------------------|------|
| ARCH-001 | Walk-Away State Coordinator | Owns the walk-away state machine, arming evaluation, override handling and the lock decision timer; on the BCM. | SYS-001, SYS-003 | Component |
| ARCH-002 | Fob Zone Aggregator | Filters per-fob zone samples with debounce and hysteresis, validates freshness and authentication flags, and computes all-fobs-outside consensus; on the BCM. | SYS-002 | Component |
| ARCH-003 | Lock Request Arbiter | Arbitrates lock and unlock requests, sends lock commands, monitors per-door feedback, performs one retry and reports confirmation; on the BCM. | SYS-004 | Component |
| ARCH-004 | Door Module Lock Driver | Drives the lock actuator H-bridge, debounces the latch switch, detects actuator and switch faults and returns status frames; on each door module. | SYS-005 | Component |
| ARCH-005 | Diagnostic and Fault Supervisor | Detects and classifies faults, maps them to DTC entries, enforces low-voltage inhibition and serves UDS and LIN diagnostic requests; on the BCM. | SYS-006 | Component |
| ARCH-006 | Secure Ranging and Security Adapter | Verifies challenge-response freshness and integrity, applies relay plausibility checks and forwards only authenticated zone results; on the BCM. | SYS-007 | Component |
| ARCH-007 | Calibration Store | Stores calibration records with CRC and range checks, serves validated parameters and defaults, and handles UDS parameter access; on the BCM. | SYS-008 | Component |
| ARCH-008 | Power Mode and Sleep Adapter | Tracks vehicle power mode, controls low-power monitoring sleep entry and enforces wake-up latency budget; on the BCM. | SYS-009 | Component |
| ARCH-009 | Platform Assurance and Runtime Wrapper | Wraps AUTOSAR Classic OS and RTE scheduling, watchdog supervision, E2E protection checks and the independent mechanical unlock boundary; on the BCM. | SYS-010 | Utility |
| ARCH-010 | Security Event Logger | Stores security events in a tamper-evident rotating log with monotonic counter and access-controlled read-out; shared by the diagnostic, security and state-coordination modules. | [CROSS-CUTTING] — shared tamper-evident logging service consumed by ARCH-001, ARCH-005 and ARCH-006 with no single SYS parent | Utility |

## Process View — Dynamic Behavior (Kruchten 4+1)

### Interaction: Normal Walk-Away Lock

```mermaid
sequenceDiagram
    participant Z as ARCH-002 Fob Zone Aggregator
    participant C as ARCH-001 Walk-Away State Coordinator
    participant A as ARCH-003 Lock Request Arbiter
    participant D as ARCH-004 Door Module Lock Driver
    participant F as ARCH-005 Diagnostic and Fault Supervisor
    Z->>C: consensus allFobsOutside true
    C->>C: evaluate ajar occupant and lock timer
    C->>A: lockAllRequest seq 42
    A->>D: lock command doors 1 to 4
    D-->>A: LOCKED feedback with latch switch
    A-->>C: lockAllConfirmed
    C->>F: walkAwayResult LOCKED
    F-->>C: result recorded
```

**Concurrency Model**: Cyclic 20 ms AUTOSAR Classic task on the BCM (illustrative) hosts ARCH-001, ARCH-002, ARCH-003, ARCH-005, ARCH-006, ARCH-007, ARCH-008 and ARCH-009. ARCH-004 runs in a 10 ms cyclic task on each door module (illustrative). LIN and CAN communication is interrupt driven with receive callbacks posting signals to the cyclic task. ARCH-010 is a re-entrant utility called from the BCM cyclic task and diagnostic context.

**Synchronization Points**: A single-writer ownership rule keeps each state table owned by one task. Cross-task hand-off between the BCM software component and the platform wrapper uses the RTE with critical sections shorter than 100 us (illustrative). Security event log writes are serialized by a critical section guarding the ring buffer and monotonic counter. Door feedback status is latched by the arbiter at the end of the lock window before confirmation is reported.

### Interaction: Fault-Degraded Walk-Away Lock

```mermaid
sequenceDiagram
    participant Z as ARCH-002 Fob Zone Aggregator
    participant C as ARCH-001 Walk-Away State Coordinator
    participant A as ARCH-003 Lock Request Arbiter
    participant F as ARCH-005 Diagnostic and Fault Supervisor
    participant L as ARCH-010 Security Event Logger
    Z->>C: fobSample invalid stale
    C->>A: cancelPendingLock
    C->>F: reportFault localizationTimeout
    F->>F: store DTC B1A00
    F->>L: appendEvent localizationTimeout
    L-->>F: logEntryStored
    F-->>C: degradedStateActive
```

**Concurrency Model**: Fault notifications from communication callbacks and cyclic detection run in the BCM cyclic task context; event log append is serialized and never blocks the cyclic task for more than its allocated 1 ms slice (illustrative).

**Synchronization Points**: DTC storage is performed through the AUTOSAR diagnostic event manager interface; the pending lock cancel signal is processed before the next timer tick so that a fault cannot race with a lock command.

## Interface View — API Contracts (Kruchten 4+1)

### ARCH-001: Walk-Away State Coordinator

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | FobZoneConsensus | Signal | Boolean allOutside, fob validity mask, timestamp | Required every 20 ms; stale after 300 ms is rejected |
| Input | DoorAjarStatus | Signal | Bitmask of closures plus occupant flag | Required; any open closure inhibits locking |
| Input | ManualOverride | Event | Override source and request type | Required; cancels PENDING_LOCK immediately |
| Output | LockAllRequest | Client-server call | Reason code, timestamp, sequence number | Only emitted in PENDING_LOCK with eligibility true |
| Output | WalkAwayState | Signal | State enum, fob mask, timer value, fault flags | State follows the operational state machine |
| Exception | WA_ERR_INVALID_STATE | Error code | Enum | Returned when a request is not allowed from the current state |

### ARCH-002: Fob Zone Aggregator

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | FobSample | Signal | Fob ID, zone, auth status, freshness counter, timestamp | Per learned fob; required every 20 ms; invalid after 300 ms |
| Input | FilterConfig | Signal | Exit debounce ms and hysteresis mm | Default 500 ms and 100 mm; validated range |
| Output | FobZoneConsensus | Signal | Boolean allOutside, fob validity mask, timestamp | Updated every 20 ms; allOutside only when every learned fob is outside |
| Exception | FOB_ERR_STALE_SAMPLE | Error code | Enum | Returned when sample age exceeds 300 ms |

### ARCH-003: Lock Request Arbiter

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | LockAllRequest | Client-server call | Reason code, timestamp, sequence number | Only accepted from ARCH-001; one outstanding request |
| Input | DoorLockStatus | LIN signal | Door ID, lock state, latch state, fault flags, counter, checksum | All doors must report within 1.5 s; counter and checksum verified |
| Output | DoorLockCommand | LIN frame | Door ID, command, counter, checksum | Broadcast per schedule; single retry on missing or failed feedback |
| Output | WalkAwayResult | Signal | Result enum, per-door state, timestamp | Success only when every door reports LOCKED with valid latch feedback |
| Exception | LOCK_ERR_TIMEOUT | Error code | Enum | Returned on bus timeout, invalid frame or failed retry |

### ARCH-004: Door Module Lock Driver

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | DoorLockCommand | LIN frame | Door ID, command, counter, checksum | Addressed to this door; counter and checksum validated |
| Input | LatchSwitchRaw | Hardware input | Digital level | Debounced for 10 ms before acceptance |
| Output | DoorLockStatus | LIN frame | Door ID, lock state, latch state, fault flags, counter, checksum | Published on change and at 100 ms schedule |
| Output | ActuatorDrive | Hardware output | H-bridge enable and direction | Protected against open-load and short-circuit |
| Exception | DOOR_ERR_ACTUATOR_FAULT | Error code | Enum | Raised on open-load, short-circuit or movement timeout |

### ARCH-005: Diagnostic and Fault Supervisor

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | FaultEvent | Signal | Source module, fault code, status | Required from ARCH-001, ARCH-003, ARCH-004 and ARCH-008 |
| Input | UdsRequest | Diagnostic request | Service 0x14, 0x19, 0x22, 0x2E, 0x27 payload | Session and security access checked before state change |
| Input | SupplyVoltage | Signal | Millivolts | Low-voltage threshold 9 V, hysteresis 0.2 V (illustrative) |
| Output | DtcRecord | NVM data | DTC number, status byte, occurrence counter | Stored in non-volatile memory and readable by UDS 0x19 |
| Output | UdsResponse | Diagnostic response | Positive or negative response payload | Negative response code on invalid access or range |
| Exception | DIAG_ERR_SECURITY_ACCESS | Error code | Enum | Returned when write is attempted without service 0x27 authorization |

### ARCH-006: Secure Ranging and Security Adapter

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | RangingFrame | CAN FD frame | Fob ID, challenge response, freshness counter, zone, relay indicator, CRC | E2E verified; fresh counter required |
| Input | ChallengeState | Signal | Active nonce, expected counter window | Updated per authentication round |
| Output | AuthenticatedFobSample | Signal | Fob ID, verified zone, auth status, timestamp | Forwarded to ARCH-002 only when authentication succeeds |
| Output | SecurityEvent | Signal | Event type, fob ID, counter, timestamp | Emitted for auth failure, replay or relay indicator |
| Exception | SEC_ERR_REPLAY | Error code | Enum | Returned when freshness counter or nonce is stale or replayed |
| Exception | SEC_ERR_RELAY_SUSPECT | Error code | Enum | Returned when timing and distance plausibility checks fail |

### ARCH-007: Calibration Store

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | CalibrationWrite | Diagnostic request | Parameter ID, value, CRC | Non-default session plus security access; value range checked |
| Input | CalibrationRead | Diagnostic request | Parameter ID | Read allowed in default session |
| Output | CalibrationSet | Signal | Lock timer, debounce, hysteresis, retry count, CRC status | Validated record; defaults returned with fault flag on CRC failure |
| Exception | CAL_ERR_RANGE | Error code | Enum | Returned when value is outside the allowed range |
| Exception | CAL_ERR_CRC | Error code | Enum | Returned when stored record fails CRC-32 verification |

### ARCH-008: Power Mode and Sleep Adapter

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | PowerMode | Signal | Power mode enum and timestamp | Boot and runtime input; E2E verified |
| Input | FobWakeEvent | Event | Wake source and timestamp | Evaluated within 100 ms (illustrative) |
| Output | SleepRequest | Signal | Sleep or stay-awake decision | Issued within 500 ms after exit conditions (illustrative) |
| Output | WakeStatus | Signal | Wake latency measurement and status | Reported to ARCH-001 for timing budget accounting |
| Exception | PWR_ERR_WAKE_TIMEOUT | Error code | Enum | Raised when wake evaluation exceeds 100 ms (illustrative) |

### ARCH-009: Platform Assurance and Runtime Wrapper

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | TaskTimingSample | Signal | Task ID, execution time, cycle count | Sampled every 20 ms cyclic task |
| Input | E2eCheckResult | Signal | Frame ID, counter, CRC status | Required for every E2E-protected frame |
| Output | WatchdogService | Service | Trigger and supervision status | Watchdog triggered only when all checked tasks meet deadline |
| Output | SafeStateRequest | Signal | Safe state request and reason | Requests INHIBITED or reset without unintended lock output |
| Exception | PLAT_ERR_WCET_EXCEEDED | Error code | Enum | Returned when task execution exceeds 5 ms (illustrative) |

### ARCH-010: Security Event Logger

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | SecurityEvent | Signal | Event type, source module, fob ID, counter, timestamp | Appended for every authenticated security event |
| Input | LogReadRequest | Diagnostic request | Start index, count, authorization token | Authorized diagnostic session only |
| Output | LogEntry | NVM data | Monotonic counter, event type, payload, integrity tag | At least the last 32 events retained (illustrative) |
| Output | LogStatus | Signal | Write result and remaining capacity | Write failure is reported to the caller, never silently dropped |
| Exception | LOG_ERR_FULL_WRITE | Error code | Enum | Returned when a write cannot be committed to non-volatile memory |
| Exception | LOG_ERR_ACCESS_DENIED | Error code | Enum | Returned when a read request lacks authorization or security access |

## Data Flow View — Data Transformation Chains (Kruchten 4+1)

### Data Flow: Fob Exit to Door Lock Confirmation

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-006 | CAN FD ranging frame with challenge response, counter and relay indicator | Verify E2E, freshness, challenge response and relay plausibility | Authenticated fob sample with verified zone or rejection event |
| 2 | ARCH-002 | Authenticated per-fob zone samples every 20 ms | Apply 500 ms exit debounce and 100 mm hysteresis per fob; compute all-fobs-outside consensus | FobZoneConsensus signal with validity mask and timestamp |
| 3 | ARCH-001 | FobZoneConsensus, door ajar, occupant, override and timer inputs | Run state machine, check eligibility and 2 s timer; issue lock request | LockAllRequest with reason, timestamp and sequence number |
| 4 | ARCH-003 | LockAllRequest and per-door LIN status frames | Broadcast lock commands, verify feedback, retry once, latch result | WalkAwayResult and confirmation flash request |
| 5 | ARCH-004 | LIN lock command and raw latch switch level | Drive H-bridge, debounce latch switch 10 ms, check actuator plausibility | LIN status frame with lock and latch state plus fault flags |
| 6 | ARCH-005 | WalkAwayResult and fault flags | Map faults to DTCs, store status bits, expose UDS read-out | DTC records and diagnostic DID values |
| 7 | ARCH-010 | Security events from ARCH-006 and ARCH-005 | Serialize event into ring buffer with monotonic counter and integrity tag | Non-volatile security log entries |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 10 (10 active, 0 deprecated, 0 suspect) |
| Cross-Cutting Modules | 1 |
| Total Parent System Components Covered | 10 / 10 (100%) (active items only) |
| Modules per Type | Component: 8 \| Service: 0 \| Library: 0 \| Utility: 2 |
| **Forward Coverage (SYS→ARCH)** | **100%** |

## Derived Modules

None - all modules trace to existing system components or are justified cross-cutting utilities.
