# Integration Test Plan: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/architecture-design.md`

## Overview

This document defines the Integration Test Plan for the Power Window Anti-Pinch and One-Touch Control feature. Every architecture module in `architecture-design.md` (`ARCH-001` to `ARCH-013`, including cross-cutting `ARCH-013`) has one or more Test Cases (ITP), and every Test Case has one or more executable Integration Scenarios (ITS) in module-boundary BDD format (Given/When/Then). Integration tests verify the seams, handshakes, data-format compliance, and fault propagation between Classic AUTOSAR software components on the door-module target or SIL environment; internal logic and user journeys are covered at unit and acceptance levels. All numeric thresholds are *(illustrative)* and must be confirmed by the OEM specification and safety plan.

## ID Schema

- **Integration Test Case**: `ITP-{NNN}-{X}` - where NNN matches the parent ARCH number, X is a letter suffix (A, B, C...)
- **Integration Test Scenario**: `ITS-{NNN}-{X}{#}` - nested under the parent ITP, with numeric suffix (1, 2, 3...)

## ISO 29119-4 Integration Test Techniques

Each test case identifies its technique by name and anchors it to a specific architecture view:

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Interface Contract Testing** | Interface View | Module API contracts, data format compliance, error responses |
| **Data Flow Testing** | Data Flow View | End-to-end data transformation chain validation |
| **Interface Fault Injection** | Interface View + Process View | Malformed payloads, timeouts, graceful failure |
| **Concurrency & Race Condition Testing** | Process View | Simultaneous access, lock handling, queue ordering |

## Integration Tests

### Module Verification: ARCH-001 (WindowMotionSWC)

**Parent System Components**: SYS-001

#### Test Case: ITP-001-A (Drive Request and Acknowledge Handshake Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the request/acknowledge contract between ARCH-001 and ARCH-009, including sequence/checksum validation and rejection of invalid requests.

* **Integration Scenario: ITS-001-A1**
  * **Given** ARCH-001 is in MOVING_UP and ARCH-009 is ready to accept drive requests
  * **When** ARCH-001 sends a motor_request with FORWARD mode, valid duty, sequence counter, and checksum to ARCH-009
  * **Then** ARCH-009 acknowledges the request, applies the PWM/direction outputs, and echoes the applied request back to ARCH-001 within the 5 ms control cycle *(illustrative)*

* **Integration Scenario: ITS-001-A2**
  * **Given** ARCH-001 is in MOVING_UP and ARCH-009 has reported a prior H-bridge fault
  * **When** ARCH-001 sends a new motor_request before the fault is cleared
  * **Then** ARCH-009 rejects the request with E_HBRIDGE_FAULT, keeps outputs inactive, and ARCH-001 transitions to DEGRADED without retrying the drive request

#### Test Case: ITP-001-B (Command to Reversal Decision Data Flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the data transformation chain from LIN/switch command through position and pinch evaluation to reversal drive request across ARCH-001, ARCH-002, ARCH-003, and ARCH-009.

* **Integration Scenario: ITS-001-B1**
  * **Given** ARCH-007 sends a valid auto-up command to ARCH-001 while ARCH-003 reports valid normalization at 150 mm below closed and ARCH-009 publishes Hall/current windows showing an obstruction
  * **When** ARCH-001 invokes ARCH-002 with the motion context and receives pinch_decision QUALIFIED
  * **Then** ARCH-001 sends a REVERSE motor_request to ARCH-009 within the 50 ms detection-to-reverse budget *(illustrative)*, records the reversal position with ARCH-003, and reports the reversal event to ARCH-005

---

### Module Verification: ARCH-002 (AntiPinchSWC)

**Parent System Components**: SYS-002

#### Test Case: ITP-002-A (Sensor Window and Position to Pinch Decision Flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Validates the complete data chain from ARCH-009 Hall/current snapshot through ARCH-003 position/zone mapping to ARCH-002 decision output.

* **Integration Scenario: ITS-002-A1**
  * **Given** ARCH-009 publishes a sensor window with sequence counter N and speed/ripple values above the compensated threshold, and ARCH-003 reports position inside the active pinch zone with valid zone bounds
  * **When** ARCH-001 calls ARCH-002 with the motion context containing the zone bounds, blanking flag false, and supply voltage
  * **Then** ARCH-002 returns pinch_decision QUALIFIED with metrics and the same sequence reference, and the decision reaches ARCH-001 before the next 5 ms cycle

#### Test Case: ITP-002-B (Stale or Malformed Sensor Window Injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Injects sequence mismatch, truncated sample arrays, and out-of-range voltage into the ARCH-009 to ARCH-002 boundary.

* **Integration Scenario: ITS-002-B1**
  * **Given** ARCH-001 is in MOVING_UP and ARCH-002 has a valid threshold profile
  * **When** ARCH-009's snapshot reaches ARCH-002 with a sequence mismatch and a sample age beyond 20 ms *(illustrative)*
  * **Then** ARCH-002 rejects the window with E_SENSOR_WINDOW_STALE and returns FAULT to ARCH-001, and ARCH-001 stops closing and requests motor de-energize from ARCH-009

---

### Module Verification: ARCH-003 (PositionManagerSWC)

**Parent System Components**: SYS-003

#### Test Case: ITP-003-A (Hall Pulses and NVM Record to Position Status Flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation from ARCH-009 Hall snapshots and ARCH-011 NVM records into the ARCH-001/ARCH-002 position status contract.

* **Integration Scenario: ITS-003-A1**
  * **Given** ARCH-011 returns a CRC-valid learned position record and ARCH-009 publishes Hall edges consistent with upward motion
  * **When** ARCH-003 processes the Hall snapshots and end-stop event across the module boundary
  * **Then** ARCH-003 publishes position_status with normalized=true, position within 2 mm of the expected travel *(illustrative)*, valid zone bounds, and a fresh sequence counter consumed by ARCH-001 and ARCH-002

---

### Module Verification: ARCH-004 (MotorProtectionSWC)

**Parent System Components**: SYS-004

#### Test Case: ITP-004-A (Current and Hall Activity to Protection Event Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the input contract from ARCH-009 (current samples, Hall activity, drive echo) and the output contract to ARCH-005 (protection events) and ARCH-001 (thermal state).

* **Integration Scenario: ITS-004-A1**
  * **Given** ARCH-009 publishes current samples and Hall activity at 1 kHz *(illustrative)* and echoes the active drive request to ARCH-004
  * **When** the current samples exceed the stall threshold with no Hall edges for 100 ms *(illustrative)*
  * **Then** ARCH-004 emits a stall protection_event with severity and timestamp to ARCH-005 and publishes thermal/protection inhibit status consumed by ARCH-001 within one 5 ms cycle

#### Test Case: ITP-004-B (Missing Feedback and Event Queue Overflow Injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Injects missing current samples and protection event queue overflow at the ARCH-009/ARCH-005 boundaries.

* **Integration Scenario: ITS-004-B1**
  * **Given** ARCH-001 is driving the motor upward and ARCH-004 expects periodic current samples from ARCH-009
  * **When** ARCH-009 stops publishing current samples for longer than the sample timeout and ARCH-005's event queue is full
  * **Then** ARCH-004 emits E_SAMPLE_OUT_OF_RANGE with a sensor-fault event, ARCH-005 retains the highest-severity event without dropping the stall event, and ARCH-001 stops the motor and enters DEGRADED

---

### Module Verification: ARCH-005 (FaultDiagnosticsSWC)

**Parent System Components**: SYS-005, SYS-007

#### Test Case: ITP-005-A (Fault Event to DTC and Shared Flag Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies fault event intake from ARCH-009/ARCH-002/ARCH-004/ARCH-007/ARCH-008 and the fault_flags/degraded_mode contract to ARCH-001 and ARCH-010.

* **Integration Scenario: ITS-005-A1**
  * **Given** ARCH-005 is in normal operation with an empty fault queue
  * **When** ARCH-009 sends a debounced MOSFET-short hal_fault_event and ARCH-007 sends a LIN timeout event in the same 20 ms cycle
  * **Then** ARCH-005 stores two distinct DTC records with freeze frames, sets both fault flags in the shared status consumed by ARCH-001 and ARCH-010, and grants degraded_mode SAFE_STOP priority over INHIBIT_AUTO_UP

* **Integration Scenario: ITS-005-A2**
  * **Given** ARCH-005 has a confirmed stall DTC and ARCH-012 sends a 0x14 clear request
  * **When** ARCH-005 clears the DTC and notifies ARCH-001/ARCH-010 through the shared flag interface
  * **Then** the DTC status is cleared, the fault flag is updated consistently for all consumers, and no consumer observes a half-updated flag set

---

### Module Verification: ARCH-006 (ChildLockSWC)

**Parent System Components**: SYS-006

#### Test Case: ITP-006-A (Child-Lock Signal to Authorized Command Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies child-lock input contract from ARCH-007 and ARCH-009 and authorized command output contract to ARCH-001.

* **Integration Scenario: ITS-006-A1**
  * **Given** ARCH-007 publishes child-lock LOCKED with a fresh freshness counter to ARCH-006
  * **When** ARCH-009 forwards a rear local switch request to ARCH-006
  * **Then** ARCH-006 emits authorized_command with authorized=false to ARCH-001, publishes child_lock_status LOCKED to ARCH-007, and ARCH-001 does not issue a motor_request

* **Integration Scenario: ITS-006-A2**
  * **Given** ARCH-007's child-lock signal becomes stale or INVALID and ARCH-009's local child-lock switch input reports a wiring fault
  * **When** ARCH-006 evaluates a rear local switch request across the boundary
  * **Then** ARCH-006 fails locked, sends authorized=false to ARCH-001, and emits E_CHILD_LOCK_STALE to ARCH-005 for DTC handling

---

### Module Verification: ARCH-007 (LinCommSWC)

**Parent System Components**: SYS-007

#### Test Case: ITP-007-A (LIN Frame and UDS Routing Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies LIN frame decode/encode contract with BCM and UDS request/response routing contract with ARCH-012.

* **Integration Scenario: ITS-007-A1**
  * **Given** ARCH-007 is awake and receives a valid LIN command frame with child-lock and auto-up fields and a UDS 0x22 request over the same transport
  * **When** ARCH-007 decodes the frames and routes them to ARCH-001, ARCH-006, and ARCH-012
  * **Then** each consumer receives a well-formed command snapshot or UDS request with sequence/session context, and ARCH-007 publishes the status frame and UDS response with expected field layout within the 10/20 ms schedule *(illustrative)*

* **Integration Scenario: ITS-007-A2**
  * **Given** ARCH-007 receives a LIN frame with a corrupted checksum and a UDS request with invalid length
  * **When** ARCH-007 validates both at the module boundary
  * **Then** ARCH-007 discards the LIN frame without emitting a command, returns E_LIN_INVALID_FRAME internally, increments the error counter, and routes the malformed UDS request to ARCH-012 only with a rejected status so a negative response NRC 0x13 is produced

#### Test Case: ITP-007-B (LIN Timeout Propagation Fault Injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Removes valid LIN frames during global close and verifies timeout event propagation to ARCH-001 and ARCH-005 and safe-state consistency with ARCH-010.

* **Integration Scenario: ITS-007-B1**
  * **Given** ARCH-001 is in MOVING_UP for a global-close command and ARCH-007 receives valid frames every 10 ms *(illustrative)*
  * **When** ARCH-007 observes no valid command frame for 300 ms *(illustrative)*
  * **Then** ARCH-007 emits E_LIN_TIMEOUT to ARCH-001 and ARCH-005, ARCH-001 sends motor de-energize to ARCH-009, ARCH-005 sets the LIN fault flag, and ARCH-010 observes the safe state within its supervision cycle

---

### Module Verification: ARCH-008 (PowerModeSWC)

**Parent System Components**: SYS-008

#### Test Case: ITP-008-A (Voltage State to Drive Enable and Fault Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies supply-voltage state publication to ARCH-001/ARCH-005 and brownout notification contract with ARCH-003/ARCH-005.

* **Integration Scenario: ITS-008-A1**
  * **Given** ARCH-008 filters supply ADC samples and publishes voltage_state NORMAL at 12.0 V
  * **When** the supply falls to 8.5 V *(illustrative)* and then recovers to 10.0 V after the hysteresis interval
  * **Then** ARCH-008 publishes UNDERVOLTAGE with drive_enable=false to ARCH-001, emits the under-voltage fault event to ARCH-005, and later publishes NORMAL with drive_enable=true only after the recovery threshold is met

* **Integration Scenario: ITS-008-A2**
  * **Given** ARCH-008 detects a brownout reset and boots into STANDBY
  * **When** ARCH-008 transitions to READY and publishes the brownout event to ARCH-003 and ARCH-005
  * **Then** ARCH-003 marks normalization invalid before ARCH-001 accepts any auto-up request, and ARCH-005 stores the brownout/voltage DTC

---

### Module Verification: ARCH-009 (MotorHalSWC)

**Parent System Components**: SYS-009

#### Test Case: ITP-009-A (Drive Request to PWM, Current, and Hall Snapshot Flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the end-to-end transformation from ARCH-001 motor_request through H-bridge outputs to current samples and Hall snapshots consumed by ARCH-002/ARCH-004.

* **Integration Scenario: ITS-009-A1**
  * **Given** ARCH-009 receives a valid FORWARD motor_request from ARCH-001 and the motor load is connected
  * **When** ARCH-009 executes the drive request and the motor produces Hall quadrature edges and current-sense feedback
  * **Then** ARCH-009 publishes PWM/direction outputs with dead time, a double-buffered hall_snapshot with matching direction/count, and current_sample values in the expected mA range within the 1 kHz sample period *(illustrative)*

#### Test Case: ITP-009-B (H-Bridge Fault Pin and Hall Open Injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Asserts the H-bridge fault input and opens Hall sensor A during active drive to verify HAL event contract and propagation to ARCH-005/ARCH-010.

* **Integration Scenario: ITS-009-B1**
  * **Given** ARCH-009 is driving the motor and publishing valid Hall/current samples
  * **When** the H-bridge fault pin is asserted and Hall channel A is opened at the module boundary
  * **Then** ARCH-009 forces PWM outputs inactive within the hardware response time, emits E_HBRIDGE_FAULT and hall_open hal_fault_events to ARCH-005 and ARCH-010, and headers in its published snapshot carry stale/invalid markers so ARCH-002/ARCH-004 reject them

---

### Module Verification: ARCH-010 (SafetySupervisorSWC)

**Parent System Components**: SYS-010

#### Test Case: ITP-010-A (Safe-State Override and Heartbeat Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies heartbeat input contract from timed tasks, plausibility inputs, and the priority safe-state override contract to ARCH-009 and ARCH-001/ARCH-005.

* **Integration Scenario: ITS-010-A1**
  * **Given** ARCH-010 is in supervision NORMAL state and receives fresh heartbeats from ARCH-001, ARCH-002, ARCH-003, ARCH-004, ARCH-007, ARCH-009, and ARCH-013
  * **When** ARCH-001 issues a valid motor_request and the Hall position delta agrees with the requested direction
  * **Then** ARCH-010 keeps safe_state_request cleared and reports healthy supervision status to ARCH-005 without blocking the drive request

* **Integration Scenario: ITS-010-A2**
  * **Given** ARCH-001 has an active motor_request and ARCH-010 detects a Hall-position plausibility mismatch or a missing ARCH-009 heartbeat
  * **When** ARCH-010 asserts safe_state_request to ARCH-009
  * **Then** ARCH-009 acknowledges the override, PWM outputs become inactive even while ARCH-001 still requests drive, and ARCH-010 emits supervisor_event to ARCH-005 for safe-state DTC storage

#### Test Case: ITP-010-B (FFI Violation and Watchdog Timeout Injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Injects a QM partition timing violation and a missing watchdog service request to verify isolated safe-state escalation.

* **Integration Scenario: ITS-010-B1**
  * **Given** the memory-protected QM convenience partition and ASIL B supervision partition are running with ARCH-013 servicing the watchdog
  * **When** the QM partition overruns its time budget and ARCH-013 watchdog service request misses the timing window
  * **Then** ARCH-010 detects the timing/memory violation and missed service, asserts safe_state_request to ARCH-009, reports supervisor_event to ARCH-005, and the safe partition data remains intact

---

### Module Verification: ARCH-011 (NvmCalibrationSWC)

**Parent System Components**: SYS-011

#### Test Case: ITP-011-A (Position/Fault to NVM Record Flow and CRC Error Handling)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the record write/read transformation chain between ARCH-003/ARCH-005 and ARCH-011 including generation counters and CRC errors.

* **Integration Scenario: ITS-011-A1**
  * **Given** ARCH-003 writes a learned position record and ARCH-005 writes a stall DTC freeze frame through ARCH-011
  * **When** ARCH-011 verifies CRC and read-back for both records and later a corrupted primary copy is requested by ARCH-003
  * **Then** ARCH-011 returns valid data from the redundant copy for the corruption case, preserves generation ordering, and emits nvm_error_event to ARCH-005 when CRC fails on the requested record so fail-safe defaults and DTC handling follow

---

### Module Verification: ARCH-012 (DiagServiceSWC)

**Parent System Components**: SYS-005, SYS-007

#### Test Case: ITP-012-A (UDS Request to Fault/Normalization Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies UDS request routing to ARCH-005 (0x19/0x22 DTC DIDs) and ARCH-003/ARCH-001 (0x31 normalization routine and 0x2F actuator control) with security/session gating.

* **Integration Scenario: ITS-012-A1**
  * **Given** ARCH-007 routes a UDS 0x19 request and a security-locked 0x31 normalization routine request to ARCH-012
  * **When** ARCH-012 validates session/security and forwards the requests to ARCH-005 and the normalization handler
  * **Then** ARCH-005 returns the DTC snapshot within 50 ms *(illustrative)*, the locked routine request returns E_SECURITY_DENIED NRC 0x33 without touching the normalization routine, and after security unlock the routine request reaches ARCH-003 with a well-formed RID/option payload

* **Integration Scenario: ITS-012-A2**
  * **Given** ARCH-012 receives an unknown DID 0x22 request and a 0x2F actuator request while the vehicle precondition check reports window motion active
  * **When** ARCH-012 routes and validates the requests
  * **Then** the unknown DID receives E_REQUEST_OUT_OF_RANGE NRC 0x31, the actuator request receives E_CONDITIONS_NOT_CORRECT NRC 0x22, and no actuator command crosses to ARCH-001 or ARCH-009

---

### Module Verification: ARCH-013 (RuntimePlatformSWC)

**Parent System Components**: [CROSS-CUTTING]

#### Test Case: ITP-013-A (CRC Service and Watchdog Service Contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the shared CRC-16 service output contract and watchdog service request/kick protocol used by safety modules.

* **Integration Scenario: ITS-013-A1**
  * **Given** ARCH-013 has initialized the OS schedule and CRC-16 routine
  * **When** ARCH-011 and ARCH-002 submit bounded data buffers to the CRC service and the safety tasks submit their watchdog service requests inside the window
  * **Then** ARCH-013 returns deterministic CRC-16 results matching the known test vector, issues a watchdog_kick only after all required healthy task heartbeats are observed, and reports stack/timing status without dynamic allocation

#### Test Case: ITP-013-B (Concurrent Scheduler Tick and Motor ISR Boundary Race)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Exercises simultaneous scheduler tick, Hall capture ISR, and H-bridge request processing to verify lock and double-buffer consistency at module boundaries.

* **Integration Scenario: ITS-013-B1**
  * **Given** the 5 ms control task, 10 ms safety task, and Hall capture ISR are running concurrently
  * **When** ARCH-009 updates the hall_snapshot double buffer at the same time ARCH-002 reads the snapshot and ARCH-001 updates the motor_request during the 5 ms tick
  * **Then** the sequence counter never tears a snapshot read, ARCH-002 never observes partial Hall/current arrays, ARCH-001/ARCH-009 handshake applies exactly one request per tick, and the watchdog kick occurs only after all healthy heartbeats are observed

---

## Test Harness & Mocking Strategy

| Test Case | External Dependency | Mock/Stub Strategy | Rationale |
|-----------|--------------------|--------------------|-----------|
| ITP-001-A, ITP-001-B | Real motor/Hall load vs simulator | Fake ARCH-009 runtime harness with controllable Hall/current/request-ack | Isolates ARCH-001 contracts and reversal data flow deterministically |
| ITP-002-A, ITP-002-B | Hall/current sensor source | Stub snapshot generator with injectable sequence/age/sample corruption | Reproduces sensor window boundaries and malformed payloads |
| ITP-003-A | NVM driver | In-memory NVM fake with CRC and corruption hooks | Tests persistence/learning flow without wearing flash |
| ITP-004-A, ITP-004-B | Current/Hall feedback source | Fault-injectable sample provider and event queue spy | Verifies protection events and queue overflow handling |
| ITP-005-A | DTC storage | Fake NVM job sink with delayed/failed write response | Tests DTC mapping independently of NVM timing |
| ITP-006-A | Child-lock source (LIN/local) | Stub LIN child-lock signal and local switch input with freshness control | Exercises fail-locked partitions |
| ITP-007-A, ITP-007-B | LIN bus master | LIN master simulator with frame scheduling, checksum/PID corruption, and stop-transmission mode | Realistic bus-level contract and timeout injection |
| ITP-008-A | Supply voltage source | Programmable power supply with ADC fault hook | Reproduces voltage boundary/hysteresis cases |
| ITP-009-A, ITP-009-B | H-bridge driver and Hall sensor | HIL power stage with Hall generator and fault-injection relays; SIL stub for early integration | Verifies PWM/current/Hall transformations and fault-pin response |
| ITP-010-A, ITP-010-B | Timed tasks and watchdog | Task heartbeat stub and MPU/timing fault-injection test app | Verifies supervisor override and FFI isolation |
| ITP-011-A | NVM flash | RAM-backed NVM emulator with double-copy corruption and write-verify fail | Tests CRC and redundant-record behavior safely |
| ITP-012-A | UDS transport | UDS request injector stub via ARCH-007 | Exercises service routing, session/security gating |
| ITP-013-A, ITP-013-B | OS schedule and ISR timing | Target OS with trace hooks; SIL scheduler model with deliberate phase shifts | Verifies CRC/watchdog contract and race-free double buffering |

## SIL/HIL Compatibility

| Test Case | SIL/HIL Target | Environment | Adaptation Notes |
|-----------|---------------|-------------|------------------|
| ITP-001-A through ITP-006-A, ITP-008-A, ITP-010-A, ITP-011-A, ITP-012-A, ITP-013-A | SIL and HIL | Classic AUTOSAR SIL with virtual CAN/LIN; door-module HIL with motor rig | Mock HAL and LIN master in SIL; use real Hall/h-bridge rig in HIL |
| ITP-001-B, ITP-002-A, ITP-003-A, ITP-004-A, ITP-009-A | SIL and HIL | SIL data-flow harness; HIL with current probe and logic analyzer | Compare SIL output format to HIL captured signals within tolerance *(illustrative)* |
| ITP-002-B, ITP-004-B, ITP-007-B, ITP-009-B, ITP-010-B, ITP-013-B | HIL and target fault-injection bench | HIL fault panel with Hall open/short relays, H-bridge fault relay, LIN break, MPU test app | Fault injection requires hardware modifications and safety guard on motor rig |
| ITP-007-A, ITP-009-A, ITP-010-A, ITP-013-B | HIL with target OS | Door-module target board with LIN analyzer and trace | Verify real OS timing, ISR latency, and watchdog window |

## Resource Contention

| Test Case | Shared Resource | Contention Scenario | Expected Behavior |
|-----------|----------------|--------------------|-------------------|
| ITP-001-A | 5 ms task CPU and motor request channel | ARCH-001 and ARCH-002/ARCH-004 execute in the same 5 ms tick | Fixed execution order and bounded WCET ensure request is applied within one tick; no missed deadline |
| ITP-002-B | Sensor snapshot buffer | ISR updates snapshot while ARCH-002 reads | Sequence counter detects tear; reader uses previous valid snapshot or returns FAULT |
| ITP-007-A, ITP-007-B | LIN bus and diagnostic transport | Normal status frames share LIN schedule with UDS requests | Schedule priority keeps status frames; UDS response queued within P2Server_max *(illustrative)* |
| ITP-010-B | Watchdog and safety task | QM task overrun delays lower-priority task | Safety supervisor and watchdog remain serviced by independent schedule; QM overrun triggers safe state |
| ITP-013-B | Hall snapshot buffer and motor_request | Hall ISR and 5 ms tick update/read concurrently | Double buffer with atomic index swap and sequence counter prevents torn reads; one request per tick applied |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 13 (13 active, 0 deprecated) |
| Total Test Cases (ITP) | 20 |
| Total Scenarios (ITS) | 27 |
| Modules with >=1 ITP | 13 / 13 (100%) (active items only) |
| Test Cases with >=1 ITS | 20 / 20 (100%) |
| **Overall Coverage (ARCH to ITP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Interface Contract Testing | 9 | 45% |
| Data Flow Testing | 5 | 25% |
| Interface Fault Injection | 5 | 25% |
| Concurrency & Race Condition Testing | 1 | 5% |

## Uncovered Modules

None - full coverage achieved.
