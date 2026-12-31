# Architecture Design: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/system-design.md`

## Overview

This document decomposes the eleven system components of the Power Window Anti-Pinch and One-Touch Control feature into thirteen software architecture modules (`ARCH-001` to `ARCH-013`) allocated to Classic AUTOSAR software components in the door module (`ecus/door-module`, planned ECU folder). The architecture follows a layered design: application SWCs for motion, anti-pinch, position, protection, fault handling, child lock, power mode, and diagnostics; a motor/Hall HAL SWC at the peripheral boundary; an NVM calibration service; and a cross-cutting runtime platform providing scheduling, watchdog service, and shared CRC routines.

Safety integrity allocation is illustrative: the anti-pinch supervision chain is treated as ASIL B pending the door-module HARA per ISO 26262:2018 ([ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25); convenience and communication modules are QM with clearly bounded safety-relevant interfaces. All timing, threshold, and sizing values are *(illustrative)* engineering assumptions. The block diagram and sequence diagrams below use GitHub-renderable Mermaid.

## ID Schema

- **Architecture Module**: `ARCH-NNN` - sequential identifier for each module
- **Parent System Components**: comma-separated `SYS-NNN` list per module (many-to-many)
- **Cross-Cutting Tag**: `[CROSS-CUTTING]` for infrastructure/utility modules not traceable to a specific SYS
- Example: `ARCH-012` with Parent System Components `SYS-005, SYS-007`; `ARCH-013` is `[CROSS-CUTTING]`.

## Logical View — Component Breakdown (IEEE 42010 / Kruchten 4+1)

| ARCH ID | Name | Description | Parent System Components | Type |
|---------|------|-------------|--------------------------|------|
| ARCH-001 | WindowMotionSWC | Runs the window operational state machine, executes manual/auto/global-close motion, arbitrates commands, and issues drive requests to the HAL. | SYS-001 | Component |
| ARCH-002 | AntiPinchSWC | Evaluates Hall speed and current-ripple windows against the compensated threshold profile, applies pinch-zone gating, and returns a qualified reversal decision. | SYS-002 | Component |
| ARCH-003 | PositionManagerSWC | Integrates Hall pulses, maintains position in travel counts, learns upper/lower end stops, validates normalization, and drives NVM persistence. | SYS-003 | Component |
| ARCH-004 | MotorProtectionSWC | Runs the I-squared-t thermal model and stall detector, outputs derate/inhibit requests, and reports protection events. | SYS-004 | Component |
| ARCH-005 | FaultDiagnosticsSWC | Debounces fault events from all modules, maps fault classes to DTCs and degraded modes, stores freeze frames, and exposes fault state. | SYS-005 | Service |
| ARCH-006 | ChildLockSWC | Evaluates child-lock state and rear switch authorization, publishes child-lock status, and fails locked on stale or invalid input. | SYS-006 | Component |
| ARCH-007 | LinCommSWC | Implements the LIN 2.2A responder frame codec, command/status exchange with BCM, timeout monitoring, and UDSonLIN routing. | SYS-007 | Service |
| ARCH-008 | PowerModeSWC | Monitors supply voltage with hysteresis, controls sleep/wake state, coordinates brownout-safe restart, and publishes drive-enable status. | SYS-008 | Service |
| ARCH-009 | MotorHalSWC | Captures Hall edges, drives H-bridge PWM with dead time, samples current, reads H-bridge fault and local switches, and reports hardware faults. | SYS-009 | Component |
| ARCH-010 | SafetySupervisorSWC | Provides independent timing/memory plausibility monitoring, watchdog supervision, and safe-state override of motor drive. | SYS-010 | Service |
| ARCH-011 | NvmCalibrationSWC | Provides CRC-16-protected redundant NVM blocks for calibration, learned position, and freeze frames with default fallback. | SYS-011 | Service |
| ARCH-012 | DiagServiceSWC | Routes UDS 0x19, 0x22, 0x14 and security-protected 0x31/0x2F requests to the fault manager, position manager, and normalization routine. | SYS-005, SYS-007 | Service |
| ARCH-013 | RuntimePlatformSWC | Provides the OS task schedule, watchdog kick service, shared CRC-16 routine, and stack/timing monitoring used by all SWCs. | [CROSS-CUTTING] — shared OS schedule, watchdog service, and CRC-16 library used by all SWCs; not traceable to a single SYS component | Utility |

```mermaid
flowchart TD
    M["ARCH-001 WindowMotionSWC"]
    AP["ARCH-002 AntiPinchSWC"]
    PM["ARCH-003 PositionManagerSWC"]
    MP["ARCH-004 MotorProtectionSWC"]
    FD["ARCH-005 FaultDiagnosticsSWC"]
    CL["ARCH-006 ChildLockSWC"]
    LC["ARCH-007 LinCommSWC"]
    PW["ARCH-008 PowerModeSWC"]
    HAL["ARCH-009 MotorHalSWC"]
    SS["ARCH-010 SafetySupervisorSWC"]
    NV["ARCH-011 NvmCalibrationSWC"]
    DG["ARCH-012 DiagServiceSWC"]
    RT["ARCH-013 RuntimePlatformSWC"]
    LIN["LIN Bus to BCM"]
    IO["Hall Current Switch H-Bridge"]
    LC --> M
    LC --> CL
    CL --> M
    M --> AP
    M --> PM
    M --> MP
    M --> HAL
    AP --> M
    PM --> NV
    PM --> M
    MP --> FD
    FD --> M
    FD --> LC
    FD --> NV
    PW --> M
    PW --> FD
    HAL --> AP
    HAL --> MP
    HAL --> FD
    HAL --> IO
    IO --> HAL
    SS --> M
    SS --> HAL
    SS --> FD
    RT --> SS
    RT --> HAL
    RT --> LC
    DG --> FD
    DG --> PM
    DG --> LC
    LIN --> LC
    LC --> LIN
```

## Process View — Dynamic Behavior (Kruchten 4+1)

### Interaction: Obstruction Reversal During Auto-Up

```mermaid
sequenceDiagram
    participant HAL as ARCH-009 MotorHalSWC
    participant M as ARCH-001 WindowMotionSWC
    participant AP as ARCH-002 AntiPinchSWC
    participant PM as ARCH-003 PositionManagerSWC
    participant FD as ARCH-005 FaultDiagnosticsSWC
    participant SS as ARCH-010 SafetySupervisorSWC
    HAL->>M: Hall pulse window and current samples every 5 ms
    M->>AP: evaluate pinch with position zone and blanking flag
    AP-->>M: decision QUALIFIED with counters
    M->>HAL: stop and reverse drive request
    HAL-->>M: H-bridge reverse confirmed
    M->>PM: record reversal position
    M->>FD: log pinch event snapshot
    SS-->>M: timing supervision healthy
    Note over M,HAL: detection to reverse drive within 50 ms illustrative
```

### Interaction: LIN Communication Loss and Safe Stop

```mermaid
sequenceDiagram
    participant LC as ARCH-007 LinCommSWC
    participant M as ARCH-001 WindowMotionSWC
    participant FD as ARCH-005 FaultDiagnosticsSWC
    participant HAL as ARCH-009 MotorHalSWC
    participant SS as ARCH-010 SafetySupervisorSWC
    LC->>LC: no valid command frame for 300 ms illustrative
    LC->>M: timeout event and command invalid
    M->>HAL: motor de-energize request
    M->>FD: report LIN loss fault
    FD->>LC: queue LIN loss DTC status
    M-->>LC: local manual control remains authorized
    SS->>HAL: verify safe state when no valid drive request
    Note over LC,SS: DEGRADED state with auto-up inhibited
```

**Concurrency Model**: Classic AUTOSAR fixed-priority tasks on a single-core door-module MCU. A 5 ms task (`TASK_5MS`, illustrative) runs the HAL sample snapshot, anti-pinch evaluation, position update, and motion state machine. A 20 ms task (`TASK_20MS`) runs LIN frame handling, protection, fault debounce, and status publication. A 100 ms background task (`TASK_100MS`) handles NVM write scheduling and diagnostics housekeeping. The safety supervisor task (`TASK_SAFETY`, 10 ms) runs at highest application priority below the watchdog ISR.

**Synchronization Points**: Sensor snapshots are double-buffered with a sequence counter checked by readers (ARCH-002, ARCH-004). Shared status records use short critical sections protected by an OS spinlock or interrupt lock of bounded duration (<= 20 us, illustrative). H-bridge command updates are atomic through a checked request/acknowledge handshake between ARCH-001 and ARCH-009. NVM writes are serialized by ARCH-011 with a job queue; readers receive immutable CRC-checked records.

## Interface View — API Contracts (Kruchten 4+1)

### ARCH-001: WindowMotionSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | switch_command | Command snapshot | struct: source, direction, mode, seq, timestamp | Validated by ARCH-009/ARCH-006; stale or conflicting requests rejected |
| Input | lin_command | Command snapshot | struct: source, mode, direction, seq, timestamp | Sequence counter and validity window checked by ARCH-007 |
| Input | pinch_decision | Return value | enum NONE, QUALIFIED, FAULT | Required every 5 ms while MOVING_UP; missing result forces stop |
| Input | position_status | Shared snapshot | struct: position_mm_x4, normalized, zone_low, zone_high, valid | valid=false disables auto-up |
| Input | fault_flags | Shared status | bitmask: hall, stall, lin, voltage, hbridge, thermal, calibration | Any blocking flag prevents auto-up or drives safe state |
| Input | voltage_state | Enum | NORMAL, UNDERVOLTAGE, OVERVOLTAGE, BROWNOUT | Non-NORMAL inhibits drive |
| Output | motor_request | Request | struct: mode OFF, FORWARD, REVERSE, BRAKE, duty_pct, seq | Duty 0-100; dead time enforced; rejected if checksum invalid |
| Output | motion_state | Enum | OFF, STANDBY, READY, MOVING_UP, MOVING_DOWN, REVERSING, DEGRADED, FAULT | State changes logged with timestamp |
| Output | reversal_event | Event | struct: position, direction, timestamp, snapshot_id | Emitted only after qualified pinch reversal |
| Exception | E_CONFLICTING_COMMAND | Error code | uint8 | Returned when simultaneous up/down requests are rejected; state unchanged |
| Exception | E_PRECHECK_FAILED | Error code | uint8 | Returned when auto-up/global close requested with invalid normalization or blocking fault |

### ARCH-002: AntiPinchSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | sensor_window | Sample window | arrays: hall_period_us[16], current_ma[32], seq | Sequence counter checked; invalid window returns FAULT |
| Input | motion_context | Context struct | direction, position_mm_x4, pinch_zone_low, pinch_zone_high, blanking_active | Zone bounds must be validated; inverted bounds return FAULT |
| Input | threshold_profile | Calibration struct | speed_min, speed_drop_pct, ripple_delta, temp_comp, volt_comp, crc | CRC verified; clamped to regulatory upper bound |
| Input | voltage_mv | uint16 | 0-30000 mV | Used for voltage compensation; out of range returns FAULT |
| Output | pinch_decision | Enum | NONE, QUALIFIED, FAULT | QUALIFIED only after persistence over spatial/temporal window |
| Output | pinch_metrics | Diagnostics struct | speed_est, ripple_est, margin, counters | Recorded in snapshot on QUALIFIED |
| Exception | E_SENSOR_WINDOW_STALE | Error code | uint8 | Returned when sequence mismatch or sample age exceeds 20 ms *(illustrative)* |
| Exception | E_PROFILE_INVALID | Error code | uint8 | Returned when CRC or bounds check fails; motion controller inhibits auto-up |

### ARCH-003: PositionManagerSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | hall_snapshot | Pulse snapshot | struct: edge_count, direction, edge_timestamp, seq | Stale or invalid snapshot returns E_HALL_INVALID |
| Input | end_stop_event | Event | struct: position_raw, direction, timestamp | Must match expected direction; used for learning |
| Input | nvm_position_record | NVM record | struct: position_raw, normalized, zone bounds, crc16, generation | CRC and range checked; invalid record returns defaults |
| Output | position_status | Shared snapshot | struct: position_mm_x4, percent_x10, normalized, pinched_zone_low, pinched_zone_high, valid | 0.25 mm resolution *(illustrative)*; valid false when unnormalized |
| Output | nvm_write_request | Job | struct: record_id, payload, crc16 | Written only when position changed by end-stop event or learning completion |
| Exception | E_HALL_INVALID | Error code | uint8 | Returned on stale/invalid Hall snapshot; normalization invalidated |
| Exception | E_NVM_WRITE_FAILED | Error code | uint8 | Returned when NVM write fails; fault manager stores calibration DTC |

### ARCH-004: MotorProtectionSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | current_sample | ADC sample | uint16 mA at 1 kHz *(illustrative)* | Range checked; invalid sample uses last valid and increments counter |
| Input | hall_activity | Boolean + timestamp | last edge timestamp, edge count | Used for stall detection together with current threshold |
| Input | drive_request | Request echo | mode, duty_pct, timestamp | Compared with current feedback; enables stall timer only when driven |
| Output | thermal_state | Enum + level | NORMAL, WARNING, INHIBITED; energy counter | Hysteresis enforced between inhibit and recovery thresholds |
| Output | protection_event | Event | type, severity, timestamp, snapshot | Sent to ARCH-005; queue overflow keeps highest severity |
| Exception | E_SAMPLE_OUT_OF_RANGE | Error code | uint8 | Current sample outside ADC plausibility range; treated as sensor fault |

### ARCH-005: FaultDiagnosticsSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | fault_event | Event | source_id, fault_code, severity, timestamp, snapshot | Debounced per fault class with counter/time window *(illustrative)* |
| Input | pinch_event | Event | position, metrics, voltage, timestamp | Stored as freeze-frame context without setting a DTC by itself |
| Input | uds_dtc_request | Request | service 0x19/0x14/0x22 subfunction, DID, mask | Routed from ARCH-012; response within P2Server_max target |
| Output | fault_flags | Shared bitmask | hall, stall, lin, voltage, hbridge, thermal, calibration, ffI | Blocking flags consumed by ARCH-001 and ARCH-010 |
| Output | dtc_record | NVM job | code_3byte, status_byte, freeze_frame, crc16 | Persisted through ARCH-011; write failure sets retry flag |
| Output | degraded_mode | Enum | NONE, INHIBIT_AUTO_UP, SAFE_STOP, MOTOR_OFF | SAFE_STOP and MOTOR_OFF have priority over convenience modes |
| Exception | E_DTC_STORAGE_FULL | Error code | uint8 | Oldest non-safety DTC overwritten per aging policy; safety DTCs retained |

### ARCH-006: ChildLockSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | lin_child_lock | Signal | enum LOCKED, UNLOCKED, INVALID with freshness counter | INVALID or stale older than 1 s *(illustrative)* defaults to LOCKED |
| Input | local_child_lock_switch | Debounced boolean | true when child lock active | Debounced by ARCH-009; open/ short plausibility checked |
| Input | rear_switch_request | Command snapshot | source, direction, mode, seq | Authorized only when child lock is UNLOCKED |
| Output | authorized_command | Command snapshot | source, direction, mode, authorized flag | Rear local commands blocked with authorized=false when locked |
| Output | child_lock_status | Enum | LOCKED, UNLOCKED, FAULT | Published by ARCH-007 and readable by UDS 0x22 |
| Exception | E_CHILD_LOCK_STALE | Error code | uint8 | Input freshness expired; fails locked and reports fault |

### ARCH-007: LinCommSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | lin_rx_frame | LIN frame | pid, data[8], checksum_valid | PID and checksum validated per LIN 2.2A; invalid frames discarded and counted |
| Input | status_snapshot | Status struct | position, motion_state, fault_flags, child_lock_status, seq | Published every 20 ms *(illustrative)*; stale snapshot flagged invalid |
| Input | uds_response | Byte stream | sid + payload or NRC | Transported via UDSonLIN per ISO 14229-7:2022 |
| Output | window_command | Command snapshot | manual/auto up/down, global close, seq, timestamp | Sequence counter incremented per accepted frame |
| Output | child_lock_signal | Signal | enum + freshness counter | Forwarded to ARCH-006 |
| Output | lin_error_event | Event | type: checksum, pid, timeout; timestamp | Timeout after 300 ms *(illustrative)* forwarded to ARCH-005 and ARCH-001 |
| Output | uds_request | Byte stream | sid + payload | Forwarded to ARCH-012 with session and security context |
| Exception | E_LIN_INVALID_FRAME | Error code | uint8 | Frame ignored, error counter incremented, no command emitted |
| Exception | E_LIN_TIMEOUT | Error code | uint8 | No valid frame within timeout; emits safe-stop event and DTC request |

### ARCH-008: PowerModeSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | supply_adc | ADC sample | uint16 mV, filtered | Plausibility range checked; out-of-range treated as undervoltage |
| Input | wake_event | Event | LIN wake, switch wake, diagnostic wake | Edge or frame based; debounced |
| Output | voltage_state | Enum | NORMAL, UNDERVOLTAGE, OVERVOLTAGE, BROWNOUT | Hysteresis thresholds *(illustrative)*: 9.0 V inhibit, 9.5 V recover, 16.0 V inhibit, 15.5 V recover |
| Output | drive_enable | Boolean + reason | true only in NORMAL with no brownout pending | Default false on invalid state |
| Output | power_mode | Enum | OFF, STANDBY, READY | Drives OS sleep preparation and NVM flush request |
| Exception | E_SUPPLY_OUT_OF_RANGE | Error code | uint8 | Supply outside 6-18 V survival band *(illustrative)*; safe state enforced |

### ARCH-009: MotorHalSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | motor_request | Request | mode, duty_pct, seq, checksum | Checksum and sequence checked; invalid request forces outputs inactive |
| Input | hall_a_raw, hall_b_raw | Edge captures | timestamp_us, level | Glitch filter rejects pulses shorter than 50 us *(illustrative)*; open/short plausibility |
| Input | current_adc_raw | ADC count | uint16 | Converted to mA with calibration offset/gain; range checked |
| Input | hbridge_fault_n | Digital input | active low | Assertion forces H-bridge outputs inactive within hardware response time |
| Input | switch_inputs_raw | Digital inputs | active low levels | Debounced 10-30 ms *(illustrative)*; stuck/open plausibility flagged |
| Output | hall_snapshot | Snapshot | edge_count, direction, timestamp, seq | Double-buffered snapshot; sequence counter checked by consumers |
| Output | pwm_outputs | PWM + direction | duty 0-100 percent at 20 kHz *(illustrative)*, dead time >= 50 ms direction-change rule | Dead-time insertion enforced; both directions never active together |
| Output | current_sample | Sample | uint16 mA at 1 kHz *(illustrative)* | Range checked before publication |
| Output | hal_fault_event | Event | type: hall_open, hall_short, hbridge_fault, overcurrent, switch_stuck; timestamp | Forwarded to ARCH-005 and safe state to ARCH-010 |
| Exception | E_BAD_REQUEST | Error code | uint8 | Invalid mode/duty/checksum rejected; outputs stay inactive |
| Exception | E_HBRIDGE_FAULT | Error code | uint8 | Fault input asserted; outputs forced inactive |

### ARCH-010: SafetySupervisorSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | task_heartbeats | Heartbeat array | task_id, counter, expected_window | Missing heartbeat triggers safe-state escalation |
| Input | motor_request_echo | Request echo | mode, duty, seq, crc | Plausibility checked against state machine and sensor data |
| Input | hall_snapshot | Snapshot | edge_count, timestamp, seq | Cross-checked against position delta; disagreement beyond bound flags fault |
| Input | fault_flags | Shared bitmask | all fault classes | Any critical fault forces safe state |
| Output | safe_state_request | Override | assert/clear, counter, crc | Direct path to ARCH-009 with priority over all motor requests |
| Output | supervisor_event | Event | type: heartbeat_miss, plausibility, memory_violation, watchdog; timestamp | Stored as safety fault and logged |
| Exception | E_PLAUSIBILITY_FAILED | Error code | uint8 | Cross-check failure forces safe state and fault report |

### ARCH-011: NvmCalibrationSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | read_record | Request | record_id | Returns active redundant copy with CRC verification |
| Input | write_record | Request | record_id, payload, length, crc16 | Length and record_id validated; atomic double-copy update with generation counter |
| Input | clear_record | Request | record_id, security_context | Requires authorized UDS security context for calibration records |
| Output | record_data | Response | payload, length, crc_ok, source: primary, redundant, defaults | Never exposes corrupted payload without marking invalid |
| Output | nvm_error_event | Event | type: crc_fail, write_fail, both_copies_bad; record_id | Forwarded to ARCH-005 as calibration DTC |
| Exception | E_NVM_CRC_FAIL | Error code | uint8 | Primary CRC failed; caller receives redundant copy or defaults with invalid flag |
| Exception | E_NVM_WRITE_FAIL | Error code | uint8 | Write verification failed; previous valid record preserved |

### ARCH-012: DiagServiceSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | uds_request | Byte stream | sid, subfunction, DID/RID, payload, session, security | Session and security access validated; S3 timeout handled by ARCH-007/OS |
| Input | dtc_snapshot | Snapshot | DTC list, status bytes, freeze frames | Read from ARCH-005; consistent snapshot with sequence number |
| Input | normalization_status | Status | routine state, progress, result | Read from ARCH-003 normalization routine |
| Output | uds_response | Byte stream | positive response or NRC | Response within P2Server_max target 50 ms *(illustrative)* |
| Output | routine_command | Request | RID, start/stop/requestResults, options | 0x31 normalization routine requires security access and standstill precondition *(illustrative)* |
| Output | actuator_command | Request | DID, control option, value | 0x2F only in extended session with security and safe-state interlock |
| Exception | E_SECURITY_DENIED | NRC 0x33 | uint8 | Protected service requested without valid security access |
| Exception | E_REQUEST_OUT_OF_RANGE | NRC 0x31 | uint8 | Unknown DID/RID or out-of-range parameter |
| Exception | E_CONDITIONS_NOT_CORRECT | NRC 0x22 | uint8 | Service requested while vehicle/motion preconditions are not met |

### ARCH-013: RuntimePlatformSWC

| Direction | Name | Type | Format | Constraints |
|-----------|------|------|--------|-------------|
| Input | task_tick | OS alarm/event | tick counter, task activation | Fixed schedule 5 ms / 10 ms / 20 ms / 100 ms *(illustrative)* |
| Input | crc_request | Request | data pointer, length, seed | Bounded length <= 256 bytes; no dynamic allocation |
| Input | watchdog_service_request | Request | task_id, sequence | Must arrive within window or watchdog triggers reset |
| Output | crc16_result | uint16 | CRC-16/CCITT-style result | Deterministic, verified against known test vector |
| Output | watchdog_kick | Hardware service | sequence magic value | Only on complete healthy task cycle; independent of QM task |
| Output | stack_status | Status | per-task stack high-water mark, timing budget status | Monitored by ARCH-010; violation escalates to safe state |

## Data Flow View — Data Transformation Chains (Kruchten 4+1)

### Data Flow: Hall Edge to Reversal Decision

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-009 | GPIO Hall edge timestamps, current ADC counts | Glitch filter, direction decode, pulse count, mA conversion | Sensor window: pulse intervals [us], current [mA], sequence counter |
| 2 | ARCH-003 | Hall pulse count and direction | Position integration using calibrated counts/mm, zone mapping | Position status: position_mm_x4, normalized flag, zone bounds |
| 3 | ARCH-002 | Sensor window, position status, threshold profile, voltage | Speed and ripple metrics, temperature/voltage compensation, persistence check | Decision enum NONE/QUALIFIED/FAULT plus pinch metrics |
| 4 | ARCH-001 | Decision, motion context, state | Stop-and-reverse transition, reversal event creation, drive request | H-bridge reverse request, reversal event, motion state REVERSING |
| 5 | ARCH-005 | Reversal event and snapshot | Freeze-frame assembly, bounds check | Stored pinch snapshot and diagnostics record |

### Data Flow: LIN Command to Motor Drive

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-007 | LIN frame PID, data[8], checksum | PID/checksum validation, sequence increment, timeout timer reset | Command snapshot |
| 2 | ARCH-006 | Child-lock state, rear switch command | Authorization decision, fail-locked default | Authorized command snapshot |
| 3 | ARCH-001 | Authorized command, position/fault/voltage status | Priority arbitration, precondition checks, state transition | Motor request with duty and sequence |
| 4 | ARCH-009 | Motor request with checksum | Request validation, dead-time insertion, PWM and direction generation | H-bridge PWM outputs and applied-drive echo |

### Data Flow: Fault Detection to DTC and Degraded Mode

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-009 | Hall raw levels, H-bridge fault pin, current ADC | Plausibility checks, range checks, debounce counters | HAL fault event with type and timestamp |
| 2 | ARCH-005 | Fault events from HAL, LIN, power, protection, supervisor | Debounce by fault class, map to DTC and degraded mode | Fault flags bitmask, DTC record with freeze frame |
| 3 | ARCH-011 | DTC record with CRC | Redundant NVM write with generation counter | Persisted DTC record or write-failure event |
| 4 | ARCH-007 | Fault flags and DTC status | Status frame packing, UDS 0x19/0x22 response assembly | LIN status frame, UDS response |
| 5 | ARCH-001 | Fault flags and degraded mode | Gate auto-up/global close, force motor off for critical flags | Safe motion state or DEGRADED state |

### Data Flow: Normalization Learning to NVM

| Stage | Module | Input Format | Transformation | Output Format |
|-------|--------|-------------|----------------|---------------|
| 1 | ARCH-009 | Hall pulses and end-stop current signature | Qualified pulse count, end-stop event | Hall snapshot and end-stop event |
| 2 | ARCH-003 | Raw pulse count, end-stop events, existing normalization | Learn upper/lower end stops, compute zone bounds, validate monotonicity | Learned position record with validity flag |
| 3 | ARCH-011 | Learned position record with CRC-16 | Write primary and redundant copies with generation counter | NVM read confirmation or error event |
| 4 | ARCH-005 | NVM error or CRC fail event | Map to calibration-corruption DTC and fail-safe flag | DTC record and fault flag |

## Safety Integrity Decomposition

| Parent Component | Parent Level | Child Module | Child Level | Independence Argument |
|-----------------|-------------|-------------|------------|----------------------|
| SYS-001 | ASIL B (illustrative) | ARCH-001 WindowMotionSWC | ASIL B (illustrative) | Application SWC in safety partition with checked interfaces; command preconditions enforced before drive request. |
| SYS-002 | ASIL B (illustrative) | ARCH-002 AntiPinchSWC | ASIL B (illustrative) | Separate safety partition; fixed-point bounded loop; threshold profile CRC-checked and clamped to regulatory bound. |
| SYS-003 | ASIL B (illustrative) | ARCH-003 PositionManagerSWC | ASIL B (illustrative) | Safety partition; CRC-protected NVM record; invalid normalization cannot enable auto-up. |
| SYS-004 | ASIL B (illustrative) | ARCH-004 MotorProtectionSWC | ASIL B (illustrative) | Safety partition; independent current/Hall plausibility; protection events routed to fault manager and supervisor. |
| SYS-005 | Mixed ASIL B safety path / QM convenience (illustrative) | ARCH-005 FaultDiagnosticsSWC | Mixed | Safety fault flags pass through checked interface; QM DTC logging failure cannot mask safe-state output; supervisor monitors critical flags. |
| SYS-005, SYS-007 | Mixed | ARCH-012 DiagServiceSWC | QM with ASIL B gating (illustrative) | Diagnostic services are QM but actuator/routine requests pass through safety interlock and security access; cannot bypass motion preconditions. |
| SYS-006 | QM | ARCH-006 ChildLockSWC | QM | Read-only status consumed by motion controller; fail-locked default prevents degraded child-lock state from enabling rear motion. |
| SYS-007 | QM with ASIL B timeout path (illustrative) | ARCH-007 LinCommSWC | QM with ASIL B timeout flag | Communication partition separated from safety partition; timeout flag is validated and acted on by safety partition. |
| SYS-008 | ASIL B voltage path / QM bookkeeping (illustrative) | ARCH-008 PowerModeSWC | Mixed | Voltage inhibit has independent range checks and drives default-disabled output; sleep bookkeeping has no safety credit. |
| SYS-009 | ASIL B (illustrative) | ARCH-009 MotorHalSWC | ASIL B (illustrative) | Peripheral HAL in safety partition; H-bridge fault pin provides hardware shutdown independent of software request. |
| SYS-010 | ASIL B (illustrative) | ARCH-010 SafetySupervisorSWC | ASIL B (illustrative) | Highest-priority supervisor partition; independent watchdog; safe-state override path has priority over all motor requests. |
| SYS-011 | ASIL B calibration integrity / QM logging (illustrative) | ARCH-011 NvmCalibrationSWC | Mixed | CRC-16 and redundant copies with bounds checks; corruption returns fail-safe defaults and invalid normalization. |
| SYS-010 (cross-cutting support) | ASIL B (illustrative) | ARCH-013 RuntimePlatformSWC | ASIL B support (illustrative) | Provides deterministic scheduler, shared CRC routine, and watchdog service under memory protection; verified by supervisor timing checks. |

## Defensive Programming

| Module | Invalid Input | Detection Method | Recovery Action |
|--------|--------------|-----------------|-----------------|
| ARCH-001 | Stale or malformed LIN/switch command | Sequence counter, timestamp validity window, range checks | Reject command, keep state, report E_PRECHECK_FAILED or E_CONFLICTING_COMMAND |
| ARCH-002 | Stale sensor window or invalid threshold profile | Sequence counter, sample age check, CRC and bounds check | Return FAULT; motion controller stops closing and inhibits auto-up |
| ARCH-003 | Hall snapshot sequence mismatch or NVM CRC failure | Sequence check, CRC-16, monotonicity check | Return E_HALL_INVALID or fallback defaults with normalization invalid |
| ARCH-004 | Out-of-range current ADC sample | ADC range plausibility and stuck-at check | Use last valid sample for bounded interval, then report E_SAMPLE_OUT_OF_RANGE |
| ARCH-005 | Unknown fault code or full DTC queue | Enum validation, queue bounds, priority comparison | Map to generic internal fault, keep highest severity, set fault flag |
| ARCH-006 | Stale or invalid child-lock input | Freshness counter and enum validation | Fail locked, ignore rear switch, report E_CHILD_LOCK_STALE |
| ARCH-007 | Invalid LIN checksum or PID | LIN 2.2A checksum and PID validation | Ignore frame, increment error counter, no command emitted |
| ARCH-008 | Supply ADC out of range | Range check and plausibility filter | Treat as undervoltage, drive_enable=false, report fault |
| ARCH-009 | Invalid motor request or H-bridge fault | Checksum, mode/duty validation, fault pin check | Outputs inactive, return E_BAD_REQUEST or E_HBRIDGE_FAULT |
| ARCH-010 | Heartbeat miss or plausibility mismatch | Window counter check, cross-sensor comparison | Assert safe-state request and report supervisor_event |
| ARCH-011 | Corrupted NVM copy or failed write | CRC-16 verification, read-back verification | Use redundant copy or defaults, preserve previous valid record, report nvm_error_event |
| ARCH-012 | Unauthorized or malformed UDS request | Session, security access, length and range checks | Return negative response NRC 0x33, 0x31, 0x13 or 0x22 |
| ARCH-013 | CRC length out of bounds or late watchdog kick | Parameter bounds, timing window check | Return error code or trigger watchdog reset / supervisor event |

## Temporal & Execution Constraints

| Module | Constraint Type | Value | Enforcement Mechanism |
|--------|----------------|-------|----------------------|
| ARCH-001 | WCET | <= 1.0 ms per 5 ms task *(illustrative)* | OS timing monitor, ARCH-010 heartbeat, unit/static timing analysis |
| ARCH-002 | WCET | <= 2.0 ms per 5 ms task *(illustrative)* | Fixed-size loops, no dynamic allocation, timing monitor |
| ARCH-002 | Execution Order | After ARCH-009 snapshot, before ARCH-001 drive decision | 5 ms task schedule sequence with barrier/sequence counter |
| ARCH-003 | WCET | <= 0.5 ms per 5 ms task; NVM write in background <= 20 ms *(illustrative)* | 5 ms task budget and 100 ms background job |
| ARCH-005 | Latency | UDS response <= 50 ms P2Server_max *(illustrative)* | Diagnostic task scheduling and response queue bound |
| ARCH-007 | Periodicity | Command frame 10 ms; status frame 20 ms; timeout 300 ms *(illustrative)* | LIN schedule table and timeout timer | 
| ARCH-008 | Sampling | Supply filtered at 1 ms; debounce 50 ms *(illustrative)* | Periodic ADC conversion and hysteresis state machine |
| ARCH-009 | ISR response | Hall edge timestamp resolution <= 10 us; PWM period 50 us *(illustrative)* | Input capture peripheral and timer interrupt |
| ARCH-010 | Periodicity | 10 ms supervision cycle; watchdog window 50 ms *(illustrative)* | Highest-priority task and independent watchdog hardware |
| ARCH-011 | Write timing | Single record write <= 50 ms; no write during power-on self-test *(illustrative)* | Background job scheduler and NVM driver busy flag |
| ARCH-013 | Scheduling | 5 ms control tick jitter <= 200 us *(illustrative)* | OS alarm and schedule table with timing protection |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 13 (13 active, 0 deprecated, 0 suspect) |
| Cross-Cutting Modules | 1 |
| Total Parent System Components Covered | 11 / 11 (100%) (active items only) |
| Modules per Type | Component: 6 \| Service: 6 \| Library: 0 \| Utility: 1 |
| **Forward Coverage (SYS to ARCH)** | **100%** |

## Derived Modules

None - all modules trace to existing system components; `ARCH-013` is declared `[CROSS-CUTTING]` as the shared runtime platform for scheduling, watchdog service, and CRC-16 routines used by the other modules. The normalization routine exposed through UDS 0x31 is allocated to `ARCH-012` with the learning algorithm in `ARCH-003`; it does not add a new system component.
