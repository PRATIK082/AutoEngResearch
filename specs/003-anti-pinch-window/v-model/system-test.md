# System Test Plan: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/system-design.md`

## Overview

This document defines the System Test Plan for the Power Window Anti-Pinch and One-Touch Control feature. Every system component in `system-design.md` (`SYS-001` to `SYS-011`) has one or more Test Cases (STP), and every Test Case has one or more executable System Scenarios (STS) in technical BDD format (Given/When/Then). System tests verify component-level architectural behavior on the door-module HIL bench with a window motor rig, programmable supply, LIN master simulator, and fault-injection harness; user-journey acceptance remains in `acceptance-plan.md`. All numeric thresholds are *(illustrative)* and must be confirmed against the OEM specification and regulatory test plan. ASIL B is an illustrative classification pending the door-module HARA.

## ID Schema

- **System Test Case**: `STP-{NNN}-{X}` - where NNN matches the parent SYS number, X is a letter suffix (A, B, C...)
- **System Test Scenario**: `STS-{NNN}-{X}{#}` - nested under the parent STP, with numeric suffix (1, 2, 3...)
- Upstream: `SCN-BODY-WIN-001..005` on the planned window-control function page link at requirement level; system scenarios below use technical component language.

## ISO 29119 Test Techniques

Each test case identifies its technique by name:
- **Interface Contract Testing** - Verifies interface contracts from the Interface View
- **Boundary Value Analysis** - Tests data limits from the Data Design View
- **Equivalence Partitioning** - Tests representative data classes
- **Fault Injection** - Tests failure propagation from the Dependency View

## System Tests

### Component Verification: SYS-001 (Window Motion Controller)

**Parent Requirements**: REQ-001, REQ-002, REQ-003, REQ-014, REQ-015

#### Test Case: STP-001-A (Motion State Machine and Drive Request Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies that the window motion controller accepts valid commands, emits checked drive requests with dead-time and mode constraints, and transitions between READY, MOVING_UP, MOVING_DOWN, REVERSING, DEGRADED and FAULT according to the interface contract.

* **System Scenario: STS-001-A1**
  * **Given** SYS-001 is in READY with valid normalization, normal voltage, and no blocking fault flags
  * **When** SYS-001 receives a valid manual-up command snapshot with a fresh sequence counter
  * **Then** SYS-001 transitions to MOVING_UP and emits a motor_request with FORWARD mode, a valid duty within 0-100 percent, and a matching sequence checksum to SYS-009

* **System Scenario: STS-001-A2**
  * **Given** SYS-001 is in READY and receives simultaneous manual-up and manual-down commands from the same source
  * **When** the command snapshot is validated
  * **Then** SYS-001 rejects the conflicting request with E_CONFLICTING_COMMAND, remains in READY, and does not emit a motor_request

#### Test Case: STP-001-B (Command Mode and Global-Close Partition Behavior)

**Technique**: Equivalence Partitioning
**Target View**: Interface View
**Description**: Partitions command modes into manual, auto-up, auto-down, global close, and stop classes and verifies preconditions and priority handling for each class.

* **System Scenario: STS-001-B1**
  * **Given** SYS-001 is in READY with normalization valid and no blocking faults
  * **When** SYS-001 receives a global-close command from SYS-007
  * **Then** SYS-001 enters MOVING_UP with anti-pinch qualification required every 5 ms and marks the active command source as global close

* **System Scenario: STS-001-B2**
  * **Given** SYS-001 is in READY with normalization invalid
  * **When** SYS-001 receives an auto-up command or a global-close command
  * **Then** SYS-001 rejects the request with E_PRECHECK_FAILED, stays in READY, and reports normalization-required status while manual up remains limited to continuous switch actuation

---

### Component Verification: SYS-002 (Anti-Pinch Detector)

**Parent Requirements**: REQ-004, REQ-005, REQ-NF-001, REQ-CN-002

#### Test Case: STP-002-A (Pinch Threshold and Timing Boundary Behavior)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Exercises Hall speed drop, current-ripple delta, pinch-zone boundaries, and start-up blanking values at min-1, min, mid, max, and max+1 to verify the qualified decision and 50 ms reversal timing target *(illustrative)*.

* **System Scenario: STS-002-A1**
  * **Given** SYS-002 receives a sensor window with decreasing Hall period and rising ripple delta inside the active pinch zone while SYS-001 requests MOTOR REVERSE within the 5 ms evaluation cycle
  * **When** the detection signature persists for the configured spatial and temporal qualification window
  * **Then** SYS-002 returns pinch_decision QUALIFIED within 20 ms of qualification *(illustrative)* and SYS-001 transitions to REVERSING within the 50 ms detection-to-reverse target

* **System Scenario: STS-002-A2**
  * **Given** SYS-002 receives a sensor window at the pinch-zone lower boundary minus 4 mm or within the validated end-stop blanking window with no obstruction present
  * **When** the zone gate evaluates the motion context
  * **Then** SYS-002 returns pinch_decision NONE and no reversal is requested

#### Test Case: STP-002-B (Sensor Noise and Cold/Low-Voltage Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects Hall glitches, a single-sample current spike, a cold-stiff-seal profile at -20 C, and a 9.5 V supply to verify event qualification rejects false pinch signatures and that a stale sensor window produces FAULT.

* **System Scenario: STS-002-B1**
  * **Given** SYS-002 is monitoring an unobstructed auto-up cycle at -20 C *(illustrative)* and 9.5 V with the temperature/voltage-compensated threshold profile loaded
  * **When** a single Hall glitch and a single current spike are injected into the sensor window
  * **Then** SYS-002 does not qualify a pinch (decision remains NONE), the motion controller continues closing, and no anti-pinch DTC is stored

* **System Scenario: STS-002-B2**
  * **Given** SYS-002 is monitoring auto-up closing and the sensor snapshot stops updating or reports a sequence mismatch
  * **When** the 5 ms evaluation cycle reads the stale window beyond 20 ms *(illustrative)*
  * **Then** SYS-002 returns pinch_decision FAULT with E_SENSOR_WINDOW_STALE, SYS-001 transitions to DEGRADED, and the motor is de-energized

---

### Component Verification: SYS-003 (Position and Calibration Manager)

**Parent Requirements**: REQ-006

#### Test Case: STP-003-A (Position Counting, Learning, and Validity Classes)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies Hall pulse integration, end-stop learning, normalized-position output, and equivalence classes of valid, unnormalized, and corrupted learned records.

* **System Scenario: STS-003-A1**
  * **Given** SYS-003 starts with normalization invalid and a raw Hall count between end stops
  * **When** SYS-003 receives a full close end-stop event followed by a full open end-stop event within the learning timeout
  * **Then** SYS-003 computes upper and lower end-stop references, sets normalized=true, publishes valid zone bounds, and emits an nvm_write_request with CRC-16

* **System Scenario: STS-003-A2**
  * **Given** SYS-003 has read a learned position record whose CRC-16 fails in both redundant copies
  * **When** SYS-003 initializes
  * **Then** SYS-003 sets position_status.valid=false, publishes default fail-safe zone limits, and emits E_NVM_CRC_FAIL to SYS-005 for a calibration DTC

#### Test Case: STP-003-B (Hall Snapshot Loss and NVM Persistence Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects stale Hall snapshots, direction disagreement, and NVM write failure to verify normalization invalidation and safe defaults.

* **System Scenario: STS-003-B1**
  * **Given** SYS-003 has valid normalized position and is integrating Hall pulses during closing
  * **When** SYS-003 receives two consecutive Hall snapshots with mismatched sequence counters and a position delta that conflicts with the reported direction
  * **Then** SYS-003 returns E_HALL_INVALID, marks normalization invalid, and SYS-001 inhibits auto-up and enters DEGRADED

* **System Scenario: STS-003-B2**
  * **Given** SYS-003 has learned valid end stops and is persisting the normalized record
  * **When** SYS-011 reports E_NVM_WRITE_FAIL for the position record
  * **Then** SYS-003 keeps the previously valid record in RAM for the current cycle only if its CRC still validates, marks persistence degraded, and SYS-005 stores a calibration-write DTC

---

### Component Verification: SYS-004 (Motor Protection Monitor)

**Parent Requirements**: REQ-007, REQ-009

#### Test Case: STP-004-A (Thermal Model Warning, Inhibit, and Recovery Boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Drives the thermal energy counter to warning-1, warning, limit-1, limit, and recovery boundaries and verifies derate, inhibit, DTC event, and hysteresis behavior.

* **System Scenario: STS-004-A1**
  * **Given** SYS-004 thermal energy is just below the warning threshold while SYS-001 drives the motor at 60 percent duty
  * **When** current samples accumulate energy to at or above the warning threshold and then to the limit threshold *(illustrative)*
  * **Then** SYS-004 first publishes thermal_state WARNING with a derate request and then INHIBITED at the limit threshold, emitting a protection_event for DTC storage

* **System Scenario: STS-004-A2**
  * **Given** SYS-004 is in thermal INHIBITED state with energy above the limit threshold
  * **When** the thermal energy decays below the recovery threshold with hysteresis and no new drive request is active
  * **Then** SYS-004 returns thermal_state NORMAL and permits SYS-001 to accept new drive requests

#### Test Case: STP-004-B (Stall Detection Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects blocked-motor conditions with absent Hall edges and high current to verify stall qualification and shutdown timing.

* **System Scenario: STS-004-B1**
  * **Given** SYS-001 is in MOVING_UP and SYS-009 reports drive active with no qualified Hall edges
  * **When** SYS-004 observes motor current above the stall threshold for 100 ms *(illustrative)* with no Hall activity
  * **Then** SYS-004 emits a stall protection_event, SYS-001 de-energizes the motor within 50 ms *(illustrative)*, SYS-005 stores a stall DTC, and the system enters DEGRADED

* **System Scenario: STS-004-B2**
  * **Given** SYS-004 is monitoring drive with valid current samples and Hall activity
  * **When** SYS-009 reports E_SAMPLE_OUT_OF_RANGE for current samples beyond the ADC plausibility band
  * **Then** SYS-004 increments the sensor-fault counter, stops using invalid samples for stall qualification after the debounce window, and emits a current-sense fault event

---

### Component Verification: SYS-005 (Fault Manager and Diagnostics)

**Parent Requirements**: REQ-010, REQ-NF-004

#### Test Case: STP-005-A (Fault Class to DTC and Degraded Mode Mapping)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Partitions injected fault classes (Hall loss, stall, LIN loss, voltage drop, MOSFET short, calibration corruption, thermal inhibit) and verifies each maps to the expected DTC, fault flag, and degradation.

* **System Scenario: STS-005-A1**
  * **Given** SYS-005 is in normal operation with empty DTC memory
  * **When** SYS-009 reports a Hall-open event and separately an H-bridge MOSFET-short fault event, each debounced for the configured confirmation time
  * **Then** SYS-005 stores distinct DTCs for Hall-sensor loss and H-bridge short, sets the corresponding fault flags, and SYS-001 enters the defined degraded/safe-stop behavior for each fault class

* **System Scenario: STS-005-A2**
  * **Given** SYS-005 receives a repeated non-critical LIN timeout event while a single transient glitch was already rejected by debounce
  * **When** the debounce counter reaches the confirmation threshold
  * **Then** SYS-005 sets the LIN-loss fault flag and stores the LIN-loss DTC with a freeze frame containing timestamp, state, position, and supply voltage

#### Test Case: STP-005-B (UDS DTC Storage, Read, and Clear Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the fault manager responds to 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, and 0x14 ClearDiagnosticInformation requests within the response time budget and persists records across reset.

* **System Scenario: STS-005-B1**
  * **Given** SYS-005 has a confirmed stall DTC with freeze frame persisted through SYS-011
  * **When** SYS-012 forwards a 0x19 reportDTCByStatusMask request and a 0x14 clear request after an ECU reset
  * **Then** SYS-005 returns the DTC and status byte with the freeze frame within 50 ms *(illustrative)*, the record persists across the reset, and the 0x14 request clears the DTC status and freeze frame

---

### Component Verification: SYS-006 (Child Lock and Access Control)

**Parent Requirements**: REQ-008

#### Test Case: STP-006-A (Child-Lock Authorization and Fail-Locked Behavior)

**Technique**: Equivalence Partitioning
**Target View**: Interface View
**Description**: Verifies rear switch authorization in LOCKED, UNLOCKED, INVALID, and stale child-lock input partitions and preservation of front/global-close commands.

* **System Scenario: STS-006-A1**
  * **Given** SYS-006 receives a LIN child-lock state LOCKED with a fresh counter
  * **When** SYS-006 receives a rear local switch request for down
  * **Then** SYS-006 emits authorized_command with authorized=false, the window does not move, child_lock_status reports LOCKED, and a front-window local request remains authorized

* **System Scenario: STS-006-A2**
  * **Given** SYS-006 is in READY and the LIN child-lock signal freshness counter becomes stale beyond 1 s *(illustrative)* or receives enum INVALID
  * **When** SYS-006 evaluates a rear local switch request
  * **Then** SYS-006 fails locked (authorized=false), reports child_lock_status FAULT, and emits E_CHILD_LOCK_STALE to SYS-005

---

### Component Verification: SYS-007 (LIN Communication Handler)

**Parent Requirements**: REQ-011, REQ-IF-001, REQ-IF-004

#### Test Case: STP-007-A (LIN Frame Codec and UDSonLIN Routing Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies PID/checksum validation, command/status frame field mapping, sequence counters, and UDS request/response routing.

* **System Scenario: STS-007-A1**
  * **Given** SYS-007 is awake and a LIN master simulator sends a valid 10 ms command frame with auto-up and child-lock bits *(illustrative)*
  * **When** SYS-007 decodes the frame and publishes the 20 ms status frame
  * **Then** SYS-007 emits a window_command snapshot with incremented sequence counter, updates child-logic inputs, and publishes position, state, fault flags, and child-lock status in the response frame within 20 ms *(illustrative)*

* **System Scenario: STS-007-A2**
  * **Given** SYS-007 is awake and the master sends a frame with a corrupted checksum and a frame with an invalid protected identifier
  * **When** SYS-007 validates both frames
  * **Then** SYS-007 discards both frames, returns E_LIN_INVALID_FRAME internally, increments the LIN error counter, and emits no window_command or child-lock update

#### Test Case: STP-007-B (LIN Loss of Communication Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Removes valid LIN frames during active motion and verifies timeout detection, command invalidation, and interaction with SYS-001 and SYS-005.

* **System Scenario: STS-007-B1**
  * **Given** SYS-001 is executing a LIN-commanded global close and SYS-007 is receiving valid frames
  * **When** the LIN master stops transmitting for 300 ms *(illustrative)*
  * **Then** SYS-007 emits E_LIN_TIMEOUT to SYS-001 and SYS-005, SYS-001 de-energizes the motor and inhibits auto-up/global close, and SYS-005 queues the LIN-loss DTC

---

### Component Verification: SYS-008 (Power Mode and Voltage Supervisor)

**Parent Requirements**: REQ-012, REQ-013, REQ-CN-001

#### Test Case: STP-008-A (Supply Voltage Hysteresis Boundary Conditions)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Sweeps supply voltage across the 9-16 V operating window *(illustrative)* and hysteresis boundaries to verify drive enable/inhibit outputs and DTC events.

* **System Scenario: STS-008-A1**
  * **Given** SYS-008 is in voltage state NORMAL at 12.0 V
  * **When** the supply is lowered to 8.9 V, 9.0 V, raised to 9.5 V, raised to 16.0 V, and 16.1 V *(illustrative boundary points)*
  * **Then** SYS-008 asserts UNDERVOLTAGE inhibit below 9.0 V and recovers at 9.5 V, asserts OVERVOLTAGE inhibit above 16.0 V with recovery at 15.5 V, sets drive_enable false whenever voltage_state is not NORMAL, and emits fault events for DTC storage

* **System Scenario: STS-008-A2**
  * **Given** SYS-008 is at the minimum in-range voltage boundary with a valid supply ADC sample
  * **When** the filtered ADC sample remains within 0.1 V of the boundary for the debounce interval
  * **Then** SYS-008 does not toggle voltage_state (no chatter) and maintains the corresponding drive_enable value

#### Test Case: STP-008-B (Brownout Reset and Sleep/Wake Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects a brownout reset during motor drive and exercises sleep/wake transitions to verify safe outputs, normalization invalidation, and NVM retention.

* **System Scenario: STS-008-B1**
  * **Given** SYS-001 is driving the motor in MOVING_UP and SYS-003 has valid normalization
  * **When** the supply drops below the MCU reset threshold and is restored to 12.0 V
  * **Then** the H-bridge outputs remain de-energized through reset, SYS-008 reports BROWNOUT, SYS-003 marks normalization invalid, auto-up is inhibited, and a voltage/brownout DTC is queued

* **System Scenario: STS-008-B2**
  * **Given** SYS-008 is in READY with no LIN or switch activity and the idle timeout is configured to 5 s *(illustrative)*
  * **When** the idle timeout elapses and then a LIN wake-up frame arrives
  * **Then** SYS-008 transitions power_mode READY to STANDBY, suppresses motor drive and enters the low-power state, then returns to READY on wake, while SYS-003 restores the persisted position and DTC records from SYS-011

---

### Component Verification: SYS-009 (Motor and Hall Hardware Abstraction Layer)

**Parent Requirements**: REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003

#### Test Case: STP-009-A (HAL Signal, Drive, and Switch Interface Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies Hall edge capture/direction, PWM mode and dead-time constraints, current-sense scaling, H-bridge fault input behavior, and switch debounce contract.

* **System Scenario: STS-009-A1**
  * **Given** SYS-009 is initialized with the Hall generator and H-bridge load connected and a valid motor_request is available
  * **When** SYS-009 receives FORWARD, BRAKE, and REVERSE requests and quadrature Hall edges are generated in both directions
  * **Then** SYS-009 emits the corresponding PWM and direction outputs with dead time and mode constraints, publishes a hall_snapshot with correct edge count and direction, and publishes current_sample within the calibrated tolerance *(illustrative)*

* **System Scenario: STS-009-A2**
  * **Given** SYS-009 is driving the motor and the H-bridge fault input is asserted or a motor_request with an out-of-range duty arrives
  * **When** SYS-009 processes the fault/request in the 5 ms task
  * **Then** SYS-009 forces PWM outputs inactive, returns E_HBRIDGE_FAULT or E_BAD_REQUEST, and emits a hal_fault_event to SYS-005 and SYS-010

#### Test Case: STP-009-B (Hall Open/Short and Switch Stuck Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects Hall-sensor open/short/stuck conditions, current-sense out-of-range, and stuck-closed switch wiring to verify detection and propagation.

* **System Scenario: STS-009-B1**
  * **Given** SYS-009 is awake with local switches released and valid Hall activity during motion
  * **When** the Hall sensor input is opened, shorted, and the rear switch line is held low beyond the plausibility timeout *(illustrative)*
  * **Then** SYS-009 emits hall_open, hall_short, and switch_stuck hal_fault_event records with timestamps, forces motor outputs inactive for Hall loss, and SYS-005 stores the corresponding DTCs

---

### Component Verification: SYS-010 (Safety Supervision and FFI Manager)

**Parent Requirements**: REQ-NF-002, REQ-CN-003

#### Test Case: STP-010-A (Watchdog, Plausibility, and Safe-State Override Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies heartbeat monitoring, motor-request plausibility checks, safe-state override priority, and watchdog service behavior.

* **System Scenario: STS-010-A1**
  * **Given** SYS-010 is in supervision NORMAL state with all task heartbeats arriving inside their windows and a valid motor_request echo
  * **When** SYS-010 compares the Hall position delta against the motor_request and the fault flags and all checks pass
  * **Then** SYS-010 keeps safe_state_request cleared, continues reporting healthy status, and does not disturb SYS-001 drive requests

* **System Scenario: STS-010-A2**
  * **Given** SYS-001 has an active motor_request and SYS-010 detects a missing heartbeat from a lower-priority task or a Hall-position plausibility mismatch
  * **When** SYS-010 evaluates the supervisor cycle
  * **Then** SYS-010 asserts safe_state_request to SYS-009, SYS-009 forces H-bridge outputs inactive, SYS-010 emits supervisor_event, and SYS-005 stores a safety-supervision DTC

#### Test Case: STP-010-B (FFI Memory/Timing Fault Injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Corrupts a QM convenience task and memory region to verify the ASIL B anti-pinch partition and safe-state path remain intact.

* **System Scenario: STS-010-B1**
  * **Given** the memory protection unit and timing monitor are configured for the safety and QM partitions
  * **When** a QM task is forced into an overrun and a QM data buffer adjacent to a safety data structure is overwritten in a controlled fault injection
  * **Then** the MPU/timing monitor triggers a supervisor event, the safety partition data remains uncorrupted, SYS-010 asserts safe_state_request, and the system enters FAULT with motor de-energized

---

### Component Verification: SYS-011 (Calibration and NVM Store)

**Parent Requirements**: REQ-CN-004

#### Test Case: STP-011-A (NVM CRC Verification and Corruption Fallback)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Injects single-copy corruption, both-copy corruption, and write-verification failure to verify redundant-copy recovery, fail-safe defaults, and error reporting.

* **System Scenario: STS-011-A1**
  * **Given** SYS-011 has a valid calibration record and learned position record in redundant primary and secondary copies with CRC-16
  * **When** the primary copy of the calibration record is corrupted and read back, and in a second run both copies are corrupted
  * **Then** in the first run SYS-011 returns the intact redundant copy with crc_ok=true, and in the second run SYS-011 returns defaults with crc_ok=false, emits E_NVM_CRC_FAIL to SYS-005, and SYS-003 marks normalization invalid

* **System Scenario: STS-011-A2**
  * **Given** SYS-011 is writing a new learned position record with a generation counter
  * **When** read-back verification of the new copy fails
  * **Then** SYS-011 preserves the previous valid record, returns E_NVM_WRITE_FAIL, and SYS-005 queues a calibration-write DTC

---

## Structural Coverage

| Component | Coverage Target | Technique | Rationale |
|-----------|----------------|-----------|-----------|
| SYS-001, SYS-002, SYS-003, SYS-004, SYS-009, SYS-010 | 100% statement and branch coverage of reachable safety paths *(illustrative)* | Statement and branch coverage with MC/DC analysis on anti-pinch/reversal decisions | ASIL B (illustrative) safety-related control and supervision logic; target to be confirmed by safety plan |
| SYS-005, SYS-006, SYS-007, SYS-008, SYS-011 | 100% statement coverage, branch coverage on fault/degradation paths *(illustrative)* | Statement and branch coverage plus interface tests | Mixed ASIL B/QM boundary functions; safety-relevant fault paths require full branch coverage |

## Resource Usage Testing

| Component | Resource | Measurement | Threshold | Verification Method |
|-----------|----------|-------------|-----------|---------------------|
| SYS-001 | WCET | 5 ms task execution time | <= 1.0 ms *(illustrative)* | Trace timestamp on HIL and target profiling |
| SYS-002 | WCET | Pinch evaluation execution time | <= 2.0 ms *(illustrative)* | Trace timestamp and static timing analysis |
| SYS-001 to SYS-011 | Max Stack Depth | Per-task stack high-water mark | <= 4 KB per task *(illustrative)* | OS stack monitoring and linker analysis |
| SYS-001 to SYS-011 | Heap Usage | Dynamic allocation count after init | 0 bytes | Static analysis and linker map inspection |
| SYS-007 | Bus load | LIN frame timing and response latency | 10 ms / 20 ms schedule within tolerance *(illustrative)* | LIN analyzer capture |
| SYS-008 | Wake latency | LIN/switch wake to READY | <= 100 ms *(illustrative)* | Power analyzer and trace timestamps |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 11 (11 active, 0 deprecated) |
| Total Test Cases (STP) | 20 |
| Total Scenarios (STS) | 36 |
| Components with >=1 STP | 11 / 11 (100%) (active items only) |
| Test Cases with >=1 STS | 20 / 20 (100%) |
| **Overall Coverage (SYS to STP)** | **100%** |

## Uncovered Components

None - full coverage achieved.
