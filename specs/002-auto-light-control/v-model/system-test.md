# System Test Plan: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/system-design.md`

## Overview

This document defines the System Test Plan for Automatic Low-Beam Control. Every system component (`SYS-001` to `SYS-008`) in `system-design.md` has one or more Test Cases (STP), and every Test Case has one or more executable System Scenarios (STS) in technical BDD format (Given/When/Then). System tests verify component behavior, interfaces and failure propagation at the system boundary using HIL or a SIL plant model with simulated LIN sensor, light switch, lighting driver, lamp loads and body CAN bus.

## ID Schema

- **System Test Case**: `STP-{NNN}-{X}` - where NNN matches the parent SYS, X is a letter suffix (A, B, C...).
- **System Test Scenario**: `STS-{NNN}-{X}{#}` - nested under the parent STP, with numeric suffix (1, 2, 3...).
- Example: `STS-001-A1` is Scenario 1 of Test Case A verifying SYS-001.

## ISO 29119 Test Techniques

Each test case identifies its technique by name:
- **Interface Contract Testing** - Verifies API contracts from the Interface View.
- **Boundary Value Analysis** - Tests data limits from the Data Design View.
- **Equivalence Partitioning** - Tests representative data classes.
- **Fault Injection** - Tests failure propagation from the Dependency View.

## System Tests

### Component Verification: SYS-001 (Switch Input and Plausibility Monitor)

**Parent Requirements**: REQ-IF-001, REQ-009, REQ-CN-002

#### Test Case: STP-001-A (Switch frame decoding and validity contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies that SYS-001 decodes valid `LightSwitchSts` frames and raises a switch fault event on CRC, counter, range or timeout violations.

* **System Scenario: STS-001-A1**
  * **Given** the BCM input adapter is running and SYS-001 receives valid `LightSwitchSts` frames every 20 ms (illustrative) on the body LIN/CAN path
  * **When** the test harness sends frames for OFF, AUTO, POSITION and LOW_BEAM positions in sequence
  * **Then** SYS-001 publishes `NormalizedSwitchState` with the matching position, validity true and a timestamp within one 10 ms task cycle for each frame

* **System Scenario: STS-001-A2**
  * **Given** SYS-001 is receiving valid AUTO frames
  * **When** the harness injects a CRC error, repeats the previous rolling counter, sends an undefined position code, and then stops frames for 60 ms (illustrative; timeout is 50 ms)
  * **Then** SYS-001 rejects each invalid frame, publishes validity false and emits a switch fault event to SYS-006 within the timeout window, and no stale position is presented as valid

#### Test Case: STP-001-B (Switch position equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies each switch position class and its manual/auto semantics at the SYS-001 output.

* **System Scenario: STS-001-B1**
  * **Given** SYS-001 is initialized and valid frames are supplied
  * **When** the harness cycles through each valid switch position class (OFF, AUTO, POSITION, LOW_BEAM, and HIGH_BEAM/FLASH passthrough)
  * **Then** SYS-001 publishes the correct canonical enum for each class, marks HIGH_BEAM/FLASH as passthrough to the high-beam function, and marks OFF/AUTO/POSITION/LOW_BEAM as valid manual/auto inputs for SYS-003

### Component Verification: SYS-002 (Ambient Light Conditioner and Sensor Fault Detector)

**Parent Requirements**: REQ-001, REQ-004, REQ-005, REQ-IF-002

#### Test Case: STP-002-A (Ambient light boundaries, debounce, hysteresis and tunnel)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies illuminance thresholds, debounce time, hysteresis and tunnel bridge behavior at the SYS-002 outputs.

* **System Scenario: STS-002-A1**
  * **Given** SYS-002 is receiving valid `RlsAmbientLight` frames every 20 ms (illustrative) in the DRL (bright) condition
  * **When** the harness applies illuminance values 1001 lux, 1000 lux, 999 lux and 7001 lux with the ON debounce timing at 99 ms and 101 ms, then holds 999 lux beyond 100 ms
  * **Then** `AmbientLightCondition.darkness` asserts only after the sustained <= 1000 lux condition for the debounce time, and stays false at 1001 lux or at 99 ms of dark input

* **System Scenario: STS-002-A2**
  * **Given** `AmbientLightCondition.darkness` is true with low beam active and the configured OFF delay is 10 s (illustrative)
  * **When** the harness applies a 1.5 s bright spike of 20000 lux followed by darkness, and then a sustained 20000 lux condition with measurements between 1000 lux and 7000 lux
  * **Then** the 1.5 s spike does not clear darkness through the tunnel bridge, the sustained bright condition clears darkness only after the configured 5 s to 300 s OFF delay, and values between 1000 lux and 7000 lux hold the previous darkness state

#### Test Case: STP-002-B (Sensor invalid, short, open and implausible fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies that SYS-002 rejects invalid sensor data, handles electrical fault indications and raises `SensorFaultEvent` with the correct reason.

* **System Scenario: STS-002-B1**
  * **Given** SYS-002 is receiving valid sensor frames with an active dark condition
  * **When** the harness injects, one at a time, status invalid, value 0xFFFF, range above 200000 lux, CRC error, a frozen value exceeding the stuck threshold, and a step change above 100000 lux between consecutive frames (illustrative)
  * **Then** SYS-002 sets darkness false, publishes a `SensorFaultEvent` with reason invalid/short/open/implausible to SYS-006, and keeps the output in the safe non-dark state until valid frames pass the plausibility checks

### Component Verification: SYS-003 (Lighting State Arbiter)

**Parent Requirements**: REQ-001, REQ-003, REQ-004, REQ-008, REQ-009, REQ-010

#### Test Case: STP-003-A (Lighting state transitions and priority)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies OFF, POSITION, DRL, LOW_BEAM and FAULT transitions across switch, power-mode, light-condition and fault-override inputs.

* **System Scenario: STS-003-A1**
  * **Given** SYS-003 is initialized in OFF with SYS-008 reporting not READY
  * **When** the harness drives READY with AUTO and bright ambient, then dark ambient after debounce, then a manual LOW_BEAM/OFF/POSITION switch sequence, then not READY
  * **Then** SYS-003 transitions OFF -> DRL -> LOW_BEAM for the automatic path, honors manual switch priority over AUTO, returns to OFF on not READY, and requests POSITION only when AUTO is selected while a fault override is active

#### Test Case: STP-003-B (Fault override and recovery gating)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies that SYS-006 fault overrides force FAULT and that recovery requires stable healthy inputs for the heal period.

* **System Scenario: STS-003-B1**
  * **Given** SYS-003 is in LOW_BEAM with READY and AUTO active
  * **When** SYS-006 asserts `FaultOverride` and later removes it after 2 s, then after 5 s (illustrative) of valid inputs and driver health
  * **Then** SYS-003 enters FAULT within one task cycle, outputs POSITION-only fallback while the override is active, stays in FAULT when the override was only removed for a short invalid period, and re-enters automatic evaluation after the heal time with timers reset

### Component Verification: SYS-004 (Lamp Command and Telltale Output)

**Parent Requirements**: REQ-001, REQ-002, REQ-003, REQ-IF-003, REQ-IF-004, REQ-CN-001

#### Test Case: STP-004-A (Lamp command mapping and telltale contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies lamp channel mapping, DRL-to-position coordination and telltale frame content at the SYS-004 boundary.

* **System Scenario: STS-004-A1**
  * **Given** SYS-004 receives `LampModeRequest` states from SYS-003 and the lighting driver is healthy
  * **When** SYS-003 requests DRL, LOW_BEAM and manual POSITION modes in sequence
  * **Then** SYS-004 emits `BcmLampModeReq` with LOW_BEAM plus POSITION channels for LOW_BEAM, DRL off or dimmed and position on, updates the `LowBeamTelltaleSts` body CAN frame within 20 ms cycles (illustrative), and asserts the low-beam telltale request only when low beam is requested or confirmed

#### Test Case: STP-004-B (Output path fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies SYS-004 behavior when the lighting driver command/feedback path or telltale acknowledgement fails.

* **System Scenario: STS-004-B1**
  * **Given** SYS-004 is commanding LOW_BEAM and POSITION with valid E2E frames to the driver
  * **When** the harness corrupts the E2E CRC on `BcmLampModeReq`, drops `LampStateReport` for 120 ms (illustrative; timeout 100 ms), and suppresses the cluster acknowledgement for 250 ms (illustrative; threshold 200 ms)
  * **Then** SYS-004 retransmits with fresh E2E counters, raises a driver-path fault to SYS-006 after the timeout, requests fault indication on the telltale, logs the missing acknowledgement, and never reports LOW_BEAM as confirmed when feedback is absent

### Component Verification: SYS-005 (Lighting Driver Monitor and Lamp Diagnostics)

**Parent Requirements**: REQ-007, REQ-011, REQ-IF-003, REQ-CN-002

#### Test Case: STP-005-A (Driver fault detection and lamp health reporting)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies that SYS-005 maps driver feedback faults to lamp health and fault events.

* **System Scenario: STS-005-A1**
  * **Given** SYS-005 receives `LampChFeedback` and `LampStateReport` with all channels healthy
  * **When** the harness injects left low-beam open load, a right DRL short-to-ground, an overcurrent flag, an overtemperature flag and an internal driver fault on separate channels
  * **Then** SYS-005 reports the matching fault flags in `LampHealthStatus` to SYS-006 within 500 ms (illustrative), keeps unaffected channels healthy, and triggers DTC events for B1A10, B1A12, B1A13 and B1A1E (illustrative)

#### Test Case: STP-005-B (Retry limit and cooldown boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the retry counter and cooldown timing boundaries for repeatable lamp faults.

* **System Scenario: STS-005-B1**
  * **Given** SYS-005 has detected a repeatable overcurrent fault on the left low-beam channel and retry count is 0
  * **When** the harness allows retries at 0.9 s and 1.1 s cooldown boundaries (illustrative 1 s cooldown) and keeps the fault present through 2, 3 and 4 attempts
  * **Then** retries are blocked before 1 s, allowed at or after 1 s, the channel is de-energized after the 3rd failed retry (retry count = 3), no 4th retry is issued, and lamp health reports the channel as failed until the fault clears

### Component Verification: SYS-006 (Fault Manager and Degradation Controller)

**Parent Requirements**: REQ-005, REQ-006, REQ-007, REQ-008, REQ-NF-003, REQ-CN-003

#### Test Case: STP-006-A (Fault aggregation and manual fallback)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies aggregation of sensor, switch, communication and driver faults into a single FAULT override and fallback policy.

* **System Scenario: STS-006-A1**
  * **Given** SYS-006 is healthy with no active fault events and SYS-003 is in LOW_BEAM
  * **When** the harness injects a sensor invalid event, then a simultaneous driver open-load event, then clears only one of the two fault sources
  * **Then** SYS-006 asserts `FaultOverride` for the first fault, keeps it asserted while any fault source remains active (including the simultaneous case), requests POSITION-only fallback, stores the corresponding DTC events, and clears the override only after all sources are absent and the heal criteria are met

#### Test Case: STP-006-B (Recovery gating equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies recovery acceptance and rejection classes for fault heal time and frame validity.

* **System Scenario: STS-006-B1**
  * **Given** SYS-006 is in the fault-active state with an active sensor fault
  * **When** the harness supplies valid frames for 4 s, valid frames for 5 s with one CRC error at 4.5 s, and valid frames for 5 s without errors (illustrative heal time 5 s)
  * **Then** recovery is rejected for 4 s and for the interrupted sequence (heal timer restarts), and accepted only after an uninterrupted 5 s of valid frames with no active driver fault, which releases `FaultOverride`

### Component Verification: SYS-007 (Diagnostics, DTC and Configuration Manager)

**Parent Requirements**: REQ-012, REQ-013, REQ-IF-004, REQ-CN-004

#### Test Case: STP-007-A (DTC storage, snapshot and UDS contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies DTC persistence, freeze-frame snapshot and UDS service behavior exposed by SYS-007.

* **System Scenario: STS-007-A1**
  * **Given** SYS-007 owns an empty DTC memory and a diagnostic tester is connected over UDS on CAN
  * **When** SYS-006 reports a confirmed sensor fault with snapshot fields, the BCM is power-cycled, the tester reads DTCs with service 0x19, reads the status DID with service 0x22, and clears DTCs with service 0x14 in an authorized session
  * **Then** the DTC is stored in NvM with status byte and snapshot, survives the power cycle, is returned correctly by 0x19 and 0x22, requires session/security access for 0x14 clear, and disappears only after the authorized clear

#### Test Case: STP-007-B (Configuration tamper fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies rejection of tampered calibration/OTA blocks and fallback to factory defaults.

* **System Scenario: STS-007-B1**
  * **Given** SYS-007 holds a valid signed calibration block (thresholds 1000 lux and 7000 lux, tunnel 2 s, debounce 100 ms, channel map) and a factory default block in ROM
  * **When** the harness submits a calibration block with a corrupted CRC, a block with an invalid signature, and a correctly signed block with a brightness threshold above the UN R48 window
  * **Then** all three blocks are rejected, the previously active valid or default calibration remains in use, a security/audit event is recorded with timestamp and reason, and the active calibration version is unchanged

### Component Verification: SYS-008 (Execution, Timing and Power Supervisor)

**Parent Requirements**: REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, REQ-NF-004

#### Test Case: STP-008-A (Timing budget and WCET boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the 10 ms cyclic execution, WCET boundary and end-to-end latency budget under load.

* **System Scenario: STS-008-A1**
  * **Given** SYS-008 schedules the lighting task at 10 ms and the BCM is loaded to 70% CPU (illustrative)
  * **When** the harness injects darkness transitions with random phase over 200 iterations and exercises the worst-case branch set of the lighting task
  * **Then** task WCET is <= 5 ms, no activation latency exceeds the 300 ms p99 target, the supervisory deadline monitor never reports a missed 10 ms activation, and the SYS-008 timing status remains valid

#### Test Case: STP-008-B (Low voltage, sleep and wake fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies power-mode and supply-voltage supervision outputs and their effect on lighting state.

* **System Scenario: STS-008-B1**
  * **Given** SYS-008 reports READY with 12 V supply and SYS-003 is in LOW_BEAM
  * **When** the harness drops supply to 8.5 V for 200 ms, restores 12 V, transitions power mode to sleep, and wakes back to READY with the switch still in AUTO and dark ambient
  * **Then** SYS-008 publishes a voltage-class change and reset within one task cycle, SYS-003 goes to OFF/POSITION safe state with no flash, the sleep state disables lamp outputs and resets timers, and after wake the lighting task is ready within 300 ms and requests LOW_BEAM only after debounce

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 8 (8 active, 0 deprecated) |
| Total Test Cases (STP) | 16 |
| Total Scenarios (STS) | 18 |
| Components with >=1 STP | 8 / 8 (100%) (active items only) |
| Test Cases with >=1 STS | 16 / 16 (100%) |
| **Overall Coverage (SYS->STP)** | **100%** |

## Uncovered Components

None - full coverage achieved.
