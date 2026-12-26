# System Design: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/requirements.md`

## Overview

This system design decomposes the walk-away locking feature across the BCM (SWC `SWC-BCM-DOOR`) and the door modules (SWC `SWC-DDM-LOCK`). The decomposition separates arming and mode control, fob localization aggregation, lock decision and timing, lock command arbitration and feedback monitoring, electrical lock actuation inside the door module, diagnostics and fault management, security verification, calibration storage, power-mode handling and platform assurance services. Each component is allocated to a SWC and is traceable to the feature requirements derived from `REQ-BODY-DOOR-014`.

The system is designed for AUTOSAR Classic Platform ECUs connected by a LIN 2.2A sub-bus between the BCM master and the door-module slaves, and a CAN FD vehicle network to the keyless interface and gateway ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). Timing and calibration values are illustrative engineering assumptions unless cited.

## ID Schema

- **System Component**: `SYS-NNN` - sequential identifier for each component
- **Parent Requirements**: Comma-separated `REQ-NNN` list per component (many-to-many)
- Example: `SYS-003` with Parent Requirements `REQ-002, REQ-003` - component satisfies both requirements

## Decomposition View (IEEE 1016 §5.1)

| SYS ID | Name | Description | Parent Requirements | Type |
|--------|------|-------------|---------------------|------|
| SYS-001 | Walk-Away Arming Controller | Evaluates arming preconditions, owns the feature state machine, handles manual override and fob re-entry cancellation, and requests state transitions to MONITORING and PENDING_LOCK. | REQ-001, REQ-007 | Subsystem |
| SYS-002 | Fob Localization Aggregator | Collects per-fob zone samples, applies the exit debounce and hysteresis filter, rejects stale samples, and computes the all-fobs-outside consensus. | REQ-004, REQ-005, REQ-IF-004 | Subsystem |
| SYS-003 | Lock Decision and Timer Engine | Evaluates door-ajar and occupant eligibility, runs the 2 s lock timer, produces the lock-all decision, and enforces the timing budget. | REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001 | Subsystem |
| SYS-004 | Lock Command Arbiter and Feedback Monitor | Distributes lock and unlock commands over the LIN and CAN interfaces, monitors lock-state feedback, performs the single retry and issues the confirmation flash. | REQ-006, REQ-IF-001, REQ-IF-002 | Subsystem |
| SYS-005 | Door Module Lock Actuator Controller | Executes the lock and unlock actuator drive in each door module, debounces the latch switch, detects actuator faults, and reports lock state to the BCM. | REQ-011, REQ-IF-005 | Subsystem |
| SYS-006 | Diagnostic and Fault Manager | Performs timeout and fault detection, stores DTCs, manages low-voltage inhibition and recovery, and exposes UDS and LIN diagnostic services. | REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003 | Service |
| SYS-007 | Secure Ranging and Security Manager | Verifies authenticated challenge-response fob ranging, rejects replayed or relay-flagged inputs, and emits security events for logging. | REQ-014, REQ-NF-006, REQ-CN-003 | Service |
| SYS-008 | Calibration Store | Stores calibration parameters with CRC and range checks, serves validated parameters to consumers, and provides documented defaults on corruption. | REQ-015, REQ-CN-004 | Service |
| SYS-009 | Power Mode and Sleep Manager | Coordinates low-power walk-away monitoring, sleep entry, and wake-up time budget. | REQ-NF-003 | Service |
| SYS-010 | Platform Assurance and Runtime Wrapper | Provides the AUTOSAR Classic runtime context, deterministic cyclic scheduling, watchdog supervision, E2E protection hooks, environmental and EMC robustness provisions, and the boundary to the independent mechanical unlock path. | REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002 | Subsystem |

## Dependency View (IEEE 1016 §5.2)

| Source | Target | Relationship | Failure Impact |
|--------|--------|-------------|----------------|
| SYS-001 | SYS-002 | Subscribes | Without fob zone consensus the arming controller cannot start a walk-away lock and remains in or returns to a safe inhibited state. |
| SYS-001 | SYS-003 | Calls | Without lock decision eligibility the state machine cannot leave PENDING_LOCK; the pending lock is cancelled and no lock command is issued. |
| SYS-003 | SYS-002 | Reads | Stale or invalid consensus data inhibits the lock decision and triggers degraded handling. |
| SYS-003 | SYS-004 | Calls | A lock-all decision that cannot reach the arbiter is not confirmed; the feature reports failure and stores a diagnostic event. |
| SYS-004 | SYS-005 | Calls | Loss of a door module or LIN frame makes that door lock state UNKNOWN and prevents success confirmation. |
| SYS-004 | SYS-007 | Reads | Unauthenticated fob data is rejected; the walk-away decision cannot use untrusted input. |
| SYS-005 | SYS-006 | Subscribes | Local actuator or latch faults are reported to the diagnostic manager for DTC storage. |
| SYS-006 | SYS-008 | Reads | Missing calibration triggers defaults and a DTC; fault handling remains available. |
| SYS-007 | SYS-008 | Reads | Calibration for freshness and relay plausibility falls back to secure defaults when unavailable. |
| SYS-009 | SYS-004 | Calls | Wake-up latency beyond budget delays the lock command and is reported as a timing fault. |
| SYS-010 | SYS-001 | Calls | A platform reset or task overrun forces the walk-away state machine to a safe state without unintended locking. |

### Dependency Diagram

```mermaid
flowchart LR
    S7["SYS-007 Security Manager"] --> S2["SYS-002 Fob Localization Aggregator"]
    S2 --> S3["SYS-003 Lock Decision and Timer Engine"]
    S1["SYS-001 Walk-Away Arming Controller"] --> S2
    S1 --> S3
    S3 --> S4["SYS-004 Lock Command Arbiter"]
    S4 --> S5["SYS-005 Door Module Actuator Controller"]
    S5 --> S6["SYS-006 Diagnostic and Fault Manager"]
    S8["SYS-008 Calibration Store"] --> S6
    S8 --> S7
    S9["SYS-009 Power Mode and Sleep Manager"] --> S4
    S10["SYS-010 Platform Assurance Wrapper"] --> S1
    S7 --> S4
```

## Interface View (IEEE 1016 §5.3)

### External Interfaces

| Component | Interface Name | Protocol | Input | Output | Error Handling |
|-----------|---------------|----------|-------|--------|----------------|
| SYS-004 | Door Module Lock Bus | LIN 2.2A | Lock and unlock commands from BCM master; status frames from door modules | Lock command frames; lock-state and latch-switch status frames | Missing frame for 300 ms, invalid counter or checksum raises a communication fault and prevents false lock success |
| SYS-004 | Vehicle Keyless Bus | CAN FD | Authenticated fob zone result, vehicle power-mode signal and unlock request | Lock state and walk-away result with alive counter and CRC | Receive timeout of 300 ms or E2E failure marks input invalid and inhibits locking |
| SYS-006 | Diagnostic Interface | UDS over diagnostic transport and LIN diagnostic frames | UDS requests 0x19, 0x14, 0x22, 0x2E, 0x27 and LIN diagnostic polls | UDS positive or negative responses and LIN fault reports | Session and security-access checks return negative response without state change |
| SYS-005 | Door Lock Hardware Interface | H-bridge drive and latch switch input | Lock and unlock drive requests, latch switch state | Protected actuator drive, debounced switch state and fault flags | Open-load, short-circuit and plausibility faults are latched locally and reported |
| SYS-007 | Fob Security Interface | Authenticated keyless message channel | Fob challenge-response result, freshness counter, zone and relay indicator | Authenticated status, verified zone result and security event | Replay, stale, unauthenticated or relay-flagged data is rejected and logged |

### Internal Interfaces

| Source | Target | Interface Name | Protocol | Data Format | Error Handling |
|--------|--------|---------------|----------|-------------|----------------|
| SYS-002 | SYS-003 | FobZoneConsensus | Shared RTE signal | Boolean allOutside plus per-fob validity bitmask and timestamp | Invalid or stale consensus is rejected; SYS-003 stays inhibited |
| SYS-003 | SYS-004 | LockAllRequest | RTE client-server call | Request with reason code, timestamp and sequence number | Rejected request returns failure and no lock success is reported |
| SYS-004 | SYS-005 | DoorLockCommand | LIN frame | Door identifier, command, counter and checksum | Negative acknowledgement or timeout triggers single retry then fault |
| SYS-005 | SYS-004 | DoorLockStatus | LIN frame | Door identifier, lock state, latch switch state, fault flags, counter and checksum | Missing or implausible status is treated as UNKNOWN or FAULTED |
| SYS-001 | SYS-003 | WalkAwayState | Shared RTE signal | State enum, active fob mask, timer value and fault flags | Inconsistent state is replaced by INHIBITED safe state |
| SYS-006 | SYS-004 | FaultNotification | RTE sender-receiver signal | Fault code, source component and status | Unmapped fault is stored as general walk-away diagnostic event |
| SYS-008 | SYS-001 | CalibrationSet | RTE sender-receiver signal | Validated parameter record with CRC status | CRC or range failure returns default record and fault flag |

## Data Design View (IEEE 1016 §5.4)

| Entity | Component | Storage | Protection at Rest | Protection in Transit | Retention |
|--------|-----------|---------|-------------------|-----------------------|-----------|
| FobZoneSample | SYS-002 | In-memory | Volatile; overwritten every update period | E2E protected CAN FD frame with alive counter and CRC | Latest sample only; stale samples discarded after 300 ms |
| WalkAwayState | SYS-001 | In-memory | Volatile state held in trusted software partition | RTE copy through protected task boundary | Lifetime of the drive cycle; reinitialized to INHIBITED at startup |
| LockAllRequest | SYS-004 | In-memory | Volatile request with sequence number | RTE call and LIN frame counter plus checksum | Until confirmed, cancelled or timed out in 2 s |
| LockStatusFeedback | SYS-004 | In-memory | Volatile status table per door | LIN frame counter plus checksum and latch-switch plausibility | Latest status per door; faulted state retained for the drive cycle |
| CalibrationRecord | SYS-008 | Non-volatile memory | CRC-32 integrity protection, range checks and diagnostic write gating | UDS write requires non-default session and security access | Persistent until overwritten by authorized calibration or defaults restored |
| DtcRecord | SYS-006 | Non-volatile memory | Stored in diagnostic event memory with status bits | UDS read-out with session checks for clear and write | Persistent until cleared by UDS service 0x14 or diagnostic memory management |
| SecurityEventLog | SYS-007 | Non-volatile memory | Tamper-evident entry chain with monotonic counter and access control | Authorized UDS read-out only | Retains at least the last 32 events in a rotating log |
| PowerModeState | SYS-009 | In-memory | Volatile; initialized from vehicle power-mode signal | CAN FD E2E protected signal | Lifetime of the ECU power cycle |

## Operational States

The walk-away locking function uses the following operational states in `SYS-001` and `SYS-003`. State transitions are debounced by the calibration and filtering rules in `SYS-002` and are guarded by the 300 ms communication and localization timeouts owned by `SYS-006`.

| State | Description | Entry Conditions |
|-------|-------------|------------------|
| INHIBITED | Walk-away monitoring is not active or locking is suppressed by a precondition or override. | Default after startup, door ajar, no authenticated fob inside, manual override, or fault recovery reset. |
| MONITORING | Vehicle parked with all closures closed and at least one authenticated fob inside; walk-away monitoring is armed. | Power mode OFF or ACC, all closures closed and latched, fob inside interior zone, no active fault. |
| PENDING_LOCK | Last fob exit has been confirmed; the 2 s lock timer is running and lock eligibility is being verified. | All learned fobs classified outside after debounce while all closures remain closed. |
| LOCKED | All door modules reported LOCKED with valid latch-switch feedback and confirmation flash was issued. | Successful lock confirmation from every door module within the timing budget. |
| DEGRADED | A communication, localization, actuator or low-voltage fault prevents reliable walk-away locking; manual locking remains available. | Timeout, invalid E2E frame, latch fault, actuator fault or low-voltage inhibition. |

### Walk-Away Lock State Machine

```mermaid
stateDiagram-v2
    [*] --> INHIBITED
    INHIBITED --> MONITORING : arm conditions true
    MONITORING --> PENDING_LOCK : last fob exit confirmed after 500 ms debounce
    PENDING_LOCK --> LOCKED : all doors report locked within 2 s
    PENDING_LOCK --> MONITORING : fob re-enters or manual override
    PENDING_LOCK --> INHIBITED : door ajar or occupant detected
    PENDING_LOCK --> DEGRADED : localization or bus fault
    MONITORING --> INHIBITED : door ajar or fob invalid
    MONITORING --> DEGRADED : localization timeout or bus fault
    LOCKED --> MONITORING : unlock and fob inside
    LOCKED --> INHIBITED : unlock requested
    DEGRADED --> INHIBITED : fault recovered
```

State machine notes: the exit transition from MONITORING uses the 500 ms exit debounce and 100 mm hysteresis (illustrative defaults); the lock timer in PENDING_LOCK is 2 s (inherited from `REQ-BODY-DOOR-014`, illustrative); a door-ajar or occupant signal cancels PENDING_LOCK immediately; communication or localization timeouts of 300 ms and 500 ms (illustrative) move the function to DEGRADED.

## Safety, Security and Platform Considerations

- **Functional safety**: walk-away locking is allocated ASIL QM per the Task.md example and is developed with ISO 26262-6 quality processes ([ISO 26262](https://www.iso.org/standard/68383.html), accessed 2026-12-25). The mechanical unlock path is independent of SYS-001 through SYS-010 and is not gated by walk-away software.
- **Cybersecurity**: fob authentication, replay rejection and relay-attack mitigation are owned by SYS-007 and SYS-002, with security event logging in SYS-007. The feature is in scope of the ISO/SAE 21434 TARA and UNECE R155 CSMS evidence ([ISO/SAE 21434](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms), accessed 2026-12-25).
- **AUTOSAR Classic allocation**: SYS-001 through SYS-004, SYS-006 through SYS-010 execute on the BCM; SYS-005 executes on each door module. Signals crossing LIN or CAN use E2E protection and timeout supervision as specified in the interface view. All timeouts and budget values are illustrative engineering assumptions.

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 10 (10 active, 0 deprecated, 0 suspect) |
| Total Parent Requirements Covered | 30 / 30 (100%) (active items only) |
| Components per Type | Subsystem: 6 \| Module: 0 \| Service: 4 \| Library: 0 |
| **Forward Coverage (REQ→SYS)** | **100%** |

## Derived Requirements

None - all components trace to existing requirements.

## Glossary

| Term | Definition |
|------|-----------|
| Fob consensus | Boolean result that every learned fob is classified outside the interior zone after debounce. |
| Lock timer | 2 s timer started when the last fob exit is confirmed with all doors closed. |
| Debounce | Time a zone or switch classification must persist before being accepted. |
| Hysteresis | Distance or signal margin between the enter and exit classification boundaries. |
| E2E protection | End-to-end communication protection using alive counter and CRC. |
| DTC | Diagnostic Trouble Code. |
| NVM | Non-volatile memory. |
| CSMS | Cyber Security Management System required by UNECE R155. |
