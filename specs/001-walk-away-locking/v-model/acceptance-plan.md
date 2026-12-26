# Acceptance Test Plan: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/requirements.md`

## Overview

This document defines the Acceptance Test Plan for Walk-Away Locking. Every requirement in `requirements.md` has one Test Case (ATP), and every Test Case has one or more executable User Scenarios (SCN) in BDD Given/When/Then format. Acceptance verification is performed by HIL test, vehicle test and key-fob range test where the scenario exercises physical range or door hardware (the verification means recorded on `REQ-BODY-DOOR-014`), with bench or bench-plus-HIL execution for diagnostic, security and calibration scenarios. Scenarios are derived from upstream `SCN-BODY-DOOR-021` (normal walk-away locking) and `SCN-BODY-DOOR-022` (door-ajar inhibition and recovery).

## ID Schema

- **Test Case**: `ATP-{NNN}-{X}` - where NNN matches the parent REQ, X is a letter suffix (A, B, C...)
- **Scenario**: `SCN-{NNN}-{X}{#}` - nested under the parent ATP, with numeric suffix (1, 2, 3...)
- Example: `SCN-001-A1` is Scenario 1 of Test Case A validating REQ-001

## Acceptance Tests

### Requirement Validation: REQ-001 (Arming and monitoring entry)

#### Test Case: ATP-001-A (Arming preconditions and entry latency)

**Description:** Validates that walk-away monitoring arms only when the vehicle is parked with all closures closed and an authenticated fob inside, and enters MONITORING within the 200 ms budget (illustrative).

* **User Scenario: SCN-001-A1**
  * **Given** vehicle power mode OFF, all doors, hood and liftgate closed and latched, and authenticated fob F1 inside the interior detection zone
  * **When** the power-mode signal transitions to OFF
  * **Then** the BCM enters MONITORING and arms walk-away monitoring within 200 ms (illustrative)

* **User Scenario: SCN-001-A2**
  * **Given** vehicle power mode OFF and fob F1 inside, but the driver door is ajar
  * **When** the arming evaluation runs
  * **Then** walk-away monitoring stays inhibited and no lock timer is started

---

### Requirement Validation: REQ-002 (Walk-away lock execution)

#### Test Case: ATP-002-A (Last fob exit locks all doors within 2 s)

**Description:** Validates the canonical `REQ-BODY-DOOR-014` behaviour and upstream `SCN-BODY-DOOR-021` on HIL and vehicle: the last fob leaving the interior zone with all doors closed results in all doors locked within 2 s.

* **User Scenario: SCN-002-A1**
  * **Given** walk-away monitoring is armed, all doors closed and fob F1 inside the interior zone
  * **When** fob F1 leaves the interior detection zone and remains outside for the debounce period (HIL and vehicle key-fob range test)
  * **Then** the BCM commands all door modules to lock and every door reports LOCKED within 2 s of the exit event

* **User Scenario: SCN-002-A2**
  * **Given** walk-away monitoring is armed and the fob exit is first detected 500 ms after the physical exit due to filtering
  * **When** the debounced exit event is accepted
  * **Then** the lock decision and all door lock confirmations still complete before the 2 s budget expires relative to the physical exit timestamp recorded by the test bench

---

### Requirement Validation: REQ-003 (Door-ajar inhibition and resume)

#### Test Case: ATP-003-A (Inhibit while a door is ajar and resume after closure)

**Description:** Validates upstream `SCN-BODY-DOOR-022`: no lock command while any closure is open, and locking completes within 2 s once all closures are closed.

* **User Scenario: SCN-003-A1**
  * **Given** walk-away monitoring is armed, fob F1 exits the interior zone and the rear-left door is ajar
  * **When** the lock timer is due to expire
  * **Then** the BCM inhibits walk-away locking, cancels the pending lock timer and issues no lock command

* **User Scenario: SCN-003-A2**
  * **Given** the inhibited state with the last fob outside the interior zone and the rear-left door then closed and latched
  * **When** the door-closed signal is confirmed
  * **Then** the BCM locks all doors and every door reports LOCKED within 2 s of the closure confirmation

---

### Requirement Validation: REQ-004 (Fob boundary debounce and hysteresis)

#### Test Case: ATP-004-A (Boundary debounce, hysteresis and re-entry cancellation)

**Description:** Validates the 500 ms exit debounce and 100 mm hysteresis defaults (illustrative) and cancellation when the fob re-enters before lock confirmation.

* **User Scenario: SCN-004-A1**
  * **Given** walk-away monitoring is armed and fob F1 is inside
  * **When** fob F1 enters the boundary zone for 400 ms and then returns to the interior zone
  * **Then** no exit event is accepted, no lock timer starts and no lock command is issued

* **User Scenario: SCN-004-A2**
  * **Given** fob F1 crosses the exit hysteresis boundary (100 mm, illustrative) and stays outside for the full 500 ms exit debounce
  * **When** the debounce time elapses with a fresh authenticated sample
  * **Then** the BCM accepts the exit event and starts the lock timer

* **User Scenario: SCN-004-A3**
  * **Given** the lock timer is pending after fob F1 crossed the exit boundary
  * **When** fob F1 re-enters the interior zone before all doors report LOCKED
  * **Then** the pending walk-away lock is cancelled and the vehicle remains unlocked

---

### Requirement Validation: REQ-005 (Multiple fob monitoring)

#### Test Case: ATP-005-A (All learned fobs must leave the interior zone)

**Description:** Validates simultaneous tracking of multiple fobs and that locking starts only after the last fob exits.

* **User Scenario: SCN-005-A1**
  * **Given** walk-away monitoring is armed with learned fobs F1 and F2 inside the interior zone, and F1 leaves the interior zone
  * **When** F1 is outside while F2 remains inside the interior zone
  * **Then** walk-away locking is inhibited and no lock command is issued

* **User Scenario: SCN-005-A2**
  * **Given** F1 is already outside and F2 is the last fob inside
  * **When** F2 leaves the interior zone and the exit debounce completes
  * **Then** the BCM locks all doors within 2 s measured from F2 leaving the interior zone

---

### Requirement Validation: REQ-006 (Lock actuation, feedback, retry and confirmation)

#### Test Case: ATP-006-A (Lock command distribution, feedback check, retry and flash)

**Description:** Validates lock command distribution to all door modules, latch-switch feedback verification, one retry on missing feedback and one confirmation flash on success.

* **User Scenario: SCN-006-A1**
  * **Given** a walk-away lock decision has been made and all four door modules are reachable on LIN
  * **When** the BCM sends the lock commands and all door modules report LOCKED with latch-switch confirmation within 1.5 s (illustrative)
  * **Then** the BCM reports success and issues one exterior light confirmation flash

* **User Scenario: SCN-006-A2**
  * **Given** a walk-away lock decision has been made and the front-right door module does not report LOCKED within 1.5 s on the first attempt
  * **When** the BCM performs its single retry and the front-right door module then reports LOCKED with valid latch-switch feedback
  * **Then** the BCM reports all doors LOCKED within the 2 s budget and issues one confirmation flash

---

### Requirement Validation: REQ-007 (Manual override and re-entry cancel)

#### Test Case: ATP-007-A (Driver override takes priority over pending walk-away lock)

**Description:** Validates that unlock requests and manual lock or unlock commands cancel or pre-empt the pending walk-away timer.

* **User Scenario: SCN-007-A1**
  * **Given** the walk-away lock timer is pending after the last fob exit
  * **When** an exterior unlock request is received before all doors report LOCKED
  * **Then** the pending walk-away lock is cancelled and no walk-away lock command is sent

* **User Scenario: SCN-007-A2**
  * **Given** the walk-away lock timer is pending
  * **When** the driver issues a manual lock command over the central locking switch
  * **Then** the manual lock command executes immediately with priority and the walk-away timer is closed out without a duplicate command

---

### Requirement Validation: REQ-008 (Mis-lock prevention)

#### Test Case: ATP-008-A (Occupant or fob inside prevents lock and triggers unlock recovery)

**Description:** Validates anti-lock-in behaviour for occupant detection and fob presence, including unlock recovery and diagnostic recording after a confirmed mis-lock.

* **User Scenario: SCN-008-A1**
  * **Given** walk-away monitoring is armed and fob F1 leaves the interior zone, but occupant detection reports an occupant on a seat or fob F2 is detected inside
  * **When** the lock decision is evaluated
  * **Then** the BCM issues no walk-away lock command and stays inhibited

* **User Scenario: SCN-008-A2**
  * **Given** a walk-away lock command was issued and a mis-lock condition (occupant or fob inside) is confirmed afterwards
  * **When** the BCM completes its post-lock plausibility check
  * **Then** the BCM unlocks the affected doors, reports the mis-lock recovery and records a diagnostic event

---

### Requirement Validation: REQ-009 (Fob detection timeout handling)

#### Test Case: ATP-009-A (Timeout inhibits locking, sets DTC and self-recovers)

**Description:** Validates fault injection of stale or missing localization data, DTC B1A00 storage and automatic recovery after three valid cycles.

* **User Scenario: SCN-009-A1**
  * **Given** walk-away monitoring is armed and the keyless interface stops delivering valid localization samples for the fob
  * **When** the localization timeout exceeds 500 ms (illustrative)
  * **Then** the BCM treats fob position as unknown, inhibits walk-away locking, sets DTC B1A00 (illustrative) and leaves manual locking operational

* **User Scenario: SCN-009-A2**
  * **Given** DTC B1A00 is stored and walk-away locking is inhibited due to the timeout
  * **When** valid localization samples return for three consecutive 20 ms cycles (illustrative)
  * **Then** the function leaves degraded mode and can arm again on the next valid precondition, while DTC B1A00 remains in history

---

### Requirement Validation: REQ-010 (Communication loss handling)

#### Test Case: ATP-010-A (CAN and LIN timeout or invalid frame handling)

**Description:** Validates fault injection of LIN timeout, CAN timeout, invalid alive counter and checksum; no false lock success is reported.

* **User Scenario: SCN-010-A1**
  * **Given** a walk-away lock command is in progress and LIN status frames from the front-left door module stop arriving
  * **When** the LIN receive timeout of 300 ms (illustrative) expires
  * **Then** the BCM stops issuing new lock commands, records DTC U1A01 (illustrative), reports that door lock state as UNKNOWN and does not report walk-away success

* **User Scenario: SCN-010-A2**
  * **Given** the door module resumes transmitting after the LIN timeout
  * **When** the BCM performs its single retry after bus recovery and receives a valid status frame with correct alive counter and checksum
  * **Then** the BCM accepts the frame, updates lock state and does not report success until latch-switch feedback confirms LOCKED

---

### Requirement Validation: REQ-011 (Latch switch stuck and actuator fault)

#### Test Case: ATP-011-A (Plausibility fault detection per door)

**Description:** Validates detection of a latch switch stuck OPEN while LOCKED is reported and detection of an actuator open-load or short circuit, with per-door isolation.

* **User Scenario: SCN-011-A1**
  * **Given** the front-left door module reports LOCKED while its latch switch remains OPEN after the 10 ms debounce (illustrative)
  * **When** the BCM validates the feedback
  * **Then** the BCM records DTC B1A10 (illustrative), reports only that door as FAULTED and keeps the other three doors reported as LOCKED

* **User Scenario: SCN-011-A2**
  * **Given** the rear-right door actuator reports an open-load fault when commanded to lock
  * **When** the BCM retries the lock command once and the open-load fault persists
  * **Then** the BCM records DTC B1A10 (illustrative), reports the rear-right door as FAULTED and stops further walk-away lock attempts for that door

---

### Requirement Validation: REQ-012 (Low-voltage behavior)

#### Test Case: ATP-012-A (Operation at 9 V and inhibition below 9 V)

**Description:** Validates operation at the minimum specified voltage, inhibition below the 9 V threshold (illustrative), DTC B1A20 and recovery after voltage restoration.

* **User Scenario: SCN-012-A1**
  * **Given** walk-away monitoring is armed with a bench supply set to 9 V (illustrative minimum)
  * **When** the last fob leaves the interior zone with all doors closed
  * **Then** all doors lock and report LOCKED within 2 s

* **User Scenario: SCN-012-A2**
  * **Given** the bench supply is reduced to 7.5 V (below the 9 V threshold, illustrative)
  * **When** a walk-away lock decision is due
  * **Then** the BCM inhibits lock actuation, records DTC B1A20 (illustrative), and manual locking is accepted after the supply returns to 9 V or above

---

### Requirement Validation: REQ-013 (Diagnostics)

#### Test Case: ATP-013-A (DTC read and clear, DID read-out and LIN diagnostics)

**Description:** Validates UDS services 0x19, 0x14 and 0x22 for walk-away DTCs, status and calibration data, and LIN diagnostic fault reporting from a door module.

* **User Scenario: SCN-013-A1**
  * **Given** DTC B1A00 (illustrative) is stored in BCM non-volatile memory
  * **When** the tester sends UDS ReadDTCInformation (0x19) and then ClearDiagnosticInformation (0x14), and reads the walk-away status DID with 0x22
  * **Then** the DTC is returned with status bits, the clear succeeds, and the DID returns lock state, calibration values and last walk-away result

* **User Scenario: SCN-013-A2**
  * **Given** a door module has an actuator open-load fault and the BCM is the LIN master
  * **When** the BCM polls LIN diagnostic frames from the door module
  * **Then** the fault is reported to the BCM diagnostic layer and is visible as DTC B1A10 (illustrative) through UDS 0x19 on the BCM

---

### Requirement Validation: REQ-014 (Security authenticated ranging and relay-attack mitigation)

#### Test Case: ATP-014-A (Replay rejection and relay-attack inhibition)

**Description:** Validates that only authenticated and fresh fob ranging data can drive walk-away decisions, that replayed frames and relay indicators are rejected, and that a security event is logged.

* **User Scenario: SCN-014-A1**
  * **Given** walk-away monitoring is armed and the security adapter captures a valid fob exit frame
  * **When** that exact frame is replayed later with a stale freshness counter
  * **Then** the BCM rejects the frame, does not start or advance the lock timer, and logs a replay-rejection security event

* **User Scenario: SCN-014-A2**
  * **Given** walk-away monitoring is armed and the keyless interface reports a ranging result whose distance and timing are inconsistent with relay-attack plausibility checks
  * **When** the security adapter evaluates the result
  * **Then** the BCM treats the fob as unauthenticated, inhibits the walk-away lock decision and logs a relay-indicator security event

---

### Requirement Validation: REQ-015 (Configuration and calibration)

#### Test Case: ATP-015-A (Authorized calibration and bounds checking)

**Description:** Validates parameter read and write through UDS 0x22 and 0x2E with session and security-access gating, parameter persistence with CRC, and rejection of out-of-range values.

* **User Scenario: SCN-015-A1**
  * **Given** the tester has entered a non-default diagnostic session and passed security access (UDS 0x27)
  * **When** the tester writes a valid lock timer calibration value with UDS 0x2E and then reads it back with 0x22 after a power cycle
  * **Then** the value is stored with a valid CRC and read back unchanged, and the lock timer uses the calibrated value for the next walk-away lock

* **User Scenario: SCN-015-A2**
  * **Given** the tester is in the default diagnostic session without security access, or supplies an out-of-range calibration value (for example a 0 s or 10 s lock timer)
  * **When** the tester attempts a UDS 0x2E write
  * **Then** the BCM rejects the request with a negative response and keeps the previous valid calibration active

---

### Requirement Validation: REQ-NF-001 (Timing budget)

#### Test Case: ATP-NF-001-A (End-to-end latency measurement)

**Description:** Validates the 2 s end-to-end latency budget across repeated cycles and a worst-case corner, with timing instrumented from physical fob exit to all-door locked feedback.

* **User Scenario: SCN-NF-001-A1**
  * **Given** walk-away monitoring is armed on the HIL bench with all four door modules connected and a timestamped fob-exit stimulus
  * **When** 100 walk-away lock cycles are executed at nominal voltage and room temperature
  * **Then** every cycle completes with all doors reporting LOCKED in 2 s or less and the measured maximum wake-up, decision and actuation budget stays within the allocated 500 ms and 1.5 s splits (illustrative)

* **User Scenario: SCN-NF-001-A2**
  * **Given** the HIL bench is set to the worst-case operating corner of 9 V and +85 degC (illustrative)
  * **When** the walk-away lock cycle is repeated at that corner
  * **Then** all doors still report LOCKED within 2 s of the fob exit event

---

### Requirement Validation: REQ-NF-002 (Environmental and EMC robustness)

#### Test Case: ATP-NF-002-A (Temperature, voltage and EMC disturbance)

**Description:** Validates functional status across the specified temperature and voltage range and under the OEM EMC test plan (ISO 11452-2 and ISO 7637-2 aligned, engineering assumption).

* **User Scenario: SCN-NF-002-A1**
  * **Given** the BCM and a door module are mounted in a climatic chamber and powered through a programmable supply
  * **When** the temperature is soaked at -40 degC and +85 degC (illustrative) and the supply is swept across 9 V to 16 V (illustrative) while walk-away cycles are executed
  * **Then** walk-away locking meets the 2 s locking requirement at every corner and no unintended lock or unlock occurs

---

### Requirement Validation: REQ-NF-003 (Power and sleep)

#### Test Case: ATP-NF-003-A (Quiescent current, sleep entry and wake latency)

**Description:** Validates the low-power monitoring current, sleep entry timing and wake evaluation latency.

* **User Scenario: SCN-NF-003-A1**
  * **Given** walk-away monitoring has exited and all exit conditions are met under key-off power mode
  * **When** 500 ms (illustrative) elapse without a fob or door event
  * **Then** the BCM enters low-power sleep and the walk-away function current contribution is 5 mA or less (illustrative)

* **User Scenario: SCN-NF-003-A2**
  * **Given** the BCM is in low-power monitoring sleep with a fob inside
  * **When** a fob event arrives as the key-off state is active
  * **Then** the BCM wakes and evaluates the event within 100 ms (illustrative) and the event is included in the next walk-away decision cycle

---

### Requirement Validation: REQ-NF-004 (Functional safety and fail-safe)

#### Test Case: ATP-NF-004-A (QM process evidence and independent mechanical unlock)

**Description:** Validates the ASIL QM process evidence and demonstrates that mechanical unlocking remains possible without walk-away software.

* **User Scenario: SCN-NF-004-A1**
  * **Given** the QM development evidence package (requirements, design, test traceability, review records) is available for audit
  * **When** the reviewer inspects the package against the ISO 26262-6 quality process checklist
  * **Then** the allocation is ASIL QM consistent with Task.md and every walk-away requirement is traced to verification evidence

* **User Scenario: SCN-NF-004-A2**
  * **Given** a locked vehicle with the BCM walk-away software disabled or unpowered
  * **When** the driver uses the physical key or the interior door handle
  * **Then** the affected door unlocks mechanically without any dependency on walk-away software

---

### Requirement Validation: REQ-NF-005 (Determinism and AUTOSAR Classic constraints)

#### Test Case: ATP-NF-005-A (WCET, no dynamic allocation and end-to-end protection)

**Description:** Validates deterministic cyclic execution, bounded execution time, absence of dynamic memory allocation after initialization and E2E protection integrity.

* **User Scenario: SCN-NF-005-A1**
  * **Given** the BCM software is built with instrumentation on the 20 ms cyclic task (illustrative) and instrumented allocation hooks
  * **When** worst-case walk-away execution paths are exercised in SIL and on target
  * **Then** the measured WCET is 5 ms or less per cycle (illustrative) and no dynamic memory allocation occurs after initialization

* **User Scenario: SCN-NF-005-A2**
  * **Given** a LIN or CAN safety-relevant signal is protected with an alive counter and CRC
  * **When** fault injection corrupts the alive counter or CRC on one frame
  * **Then** the receiver rejects the frame and does not update the walk-away state or lock output from corrupted data

---

### Requirement Validation: REQ-NF-006 (Security logging and auditability)

#### Test Case: ATP-NF-006-A (Tamper-evident security event log)

**Description:** Validates retention of the last 32 security events (illustrative), monotonic counter integrity and access-controlled read-out.

* **User Scenario: SCN-NF-006-A1**
  * **Given** the security event log is initialized and 33 security events are generated by fault injection
  * **When** the log is read out through the authorized UDS diagnostic session
  * **Then** the most recent 32 events are present, each carries a monotonic counter value and integrity check passes for the retained log entries

* **User Scenario: SCN-NF-006-A2**
  * **Given** the security event log contains recorded authentication failures
  * **When** a tester in the default diagnostic session attempts to read or clear the log without the required security access
  * **Then** the request is rejected and the log contents remain unchanged

---

### Requirement Validation: REQ-IF-001 (LIN BCM-door module interface)

#### Test Case: ATP-IF-001-A (LIN frame schedule, counter, checksum and timeout)

**Description:** Validates the LIN 2.2A lock command and status contract, message counter and checksum handling, and the 300 ms communication timeout.

* **User Scenario: SCN-IF-001-A1**
  * **Given** the BCM LIN master schedule is running with four door-module slaves at the 100 ms schedule (illustrative)
  * **When** a lock command is sent and each door module returns a lock-state and latch-switch status frame
  * **Then** every frame carries a valid message counter and checksum and is accepted by the receiver

* **User Scenario: SCN-IF-001-A2**
  * **Given** a door module stops publishing its LIN status frame
  * **When** the LIN frame is missing for 300 ms (illustrative)
  * **Then** the BCM raises a communication fault for that door module and sets DTC U1A01 (illustrative) if a walk-away lock was in progress

---

### Requirement Validation: REQ-IF-002 (CAN BCM-keyless and vehicle interface)

#### Test Case: ATP-IF-002-A (CAN FD signal contract, alive counter, CRC and timeout)

**Description:** Validates reception of authenticated fob zone results and vehicle power-mode signals and publication of lock state over CAN FD with E2E protection.

* **User Scenario: SCN-IF-002-A1**
  * **Given** the keyless interface publishes authenticated fob zone results with alive counter and CRC every 50 ms (illustrative)
  * **When** the BCM receives the frames and processes a walk-away lock
  * **Then** the BCM publishes lock state and the walk-away result with a valid alive counter and CRC at the 50 ms cycle time (illustrative)

* **User Scenario: SCN-IF-002-A2**
  * **Given** the keyless interface stops publishing fob zone frames
  * **When** the 300 ms receive timeout (illustrative) expires
  * **Then** the BCM marks fob zone input invalid, inhibits walk-away locking and does not act on stale zone data

---

### Requirement Validation: REQ-IF-003 (UDS diagnostic interface)

#### Test Case: ATP-IF-003-A (UDS services and diagnostic access gating)

**Description:** Validates UDS services 0x19, 0x14, 0x22, 0x2E and 0x27 over the diagnostic transport and LIN diagnostic fault read-out.

* **User Scenario: SCN-IF-003-A1**
  * **Given** the BCM has stored walk-away DTCs and calibration values
  * **When** the tester uses UDS 0x19 and 0x22 in the default session and 0x14 to clear a DTC
  * **Then** the BCM responds with the stored data and accepts a valid clear request according to ISO 14229-1 service semantics

* **User Scenario: SCN-IF-003-A2**
  * **Given** the tester is in the default session and has not passed service 0x27 security access
  * **When** the tester attempts a UDS 0x2E write to a walk-away calibration DID
  * **Then** the BCM rejects the write with a negative response and the parameter is unchanged

---

### Requirement Validation: REQ-IF-004 (Key fob localization interface contract)

#### Test Case: ATP-IF-004-A (Fob sample format, freshness and validity)

**Description:** Validates the per-fob localization sample fields, update period and stale-sample invalidation.

* **User Scenario: SCN-IF-004-A1**
  * **Given** the keyless interface emits fob localization samples for each learned fob at the 20 ms update period (illustrative)
  * **When** the BCM security adapter receives a sample containing fob ID, zone, authentication status, freshness counter and timestamp
  * **Then** the sample is accepted as valid input for the zone debouncer when authentication succeeds and the timestamp is fresh

* **User Scenario: SCN-IF-004-A2**
  * **Given** the latest sample for fob F1 has a timestamp older than 300 ms (illustrative)
  * **When** the BCM evaluates fob validity
  * **Then** the sample is marked invalid and the localization timeout handling of REQ-009 is triggered

---

### Requirement Validation: REQ-IF-005 (Door lock actuator and latch switch interface)

#### Test Case: ATP-IF-005-A (Actuator drive, switch debounce and fault reporting)

**Description:** Validates the door-module hardware interface contract for H-bridge actuator control, 10 ms latch switch debounce and local fault reporting.

* **User Scenario: SCN-IF-005-A1**
  * **Given** the door module is powered in its normal operating mode and the latch switch is open
  * **When** the module receives a lock command, drives the H-bridge and the latch switch closes for 10 ms
  * **Then** the module reports LOCKED with the latch switch debounced as closed

* **User Scenario: SCN-IF-005-A2**
  * **Given** the door actuator wiring has an open-load or short-circuit condition
  * **When** the door module attempts to drive the actuator
  * **Then** the module detects the fault, protects the H-bridge output and reports the actuator fault to the BCM

---

### Requirement Validation: REQ-CN-001 (Mandatory 2 s lock constraint)

#### Test Case: ATP-CN-001-A (2 s constraint conformance and upstream traceability)

**Description:** Validates that the 2 s threshold is preserved from `REQ-BODY-DOOR-014` and that any relaxation requires an upstream change.

* **User Scenario: SCN-CN-001-A1**
  * **Given** the approved requirement baseline and the acceptance timing results
  * **When** the reviewer checks the trace from `REQ-BODY-DOOR-014` through REQ-002, REQ-CN-001 and ATP-002-A to the HIL timing report
  * **Then** the 2 s threshold is unchanged, marked illustrative per the upstream record and demonstrated by all-door-locked timing evidence

* **User Scenario: SCN-CN-001-A2**
  * **Given** a change request proposes relaxing the lock threshold beyond 2 s
  * **When** the change is evaluated under configuration management
  * **Then** the change is blocked until the upstream requirement `REQ-BODY-DOOR-014` and scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022` are updated and re-approved

---

### Requirement Validation: REQ-CN-002 (ASIL QM and process constraint)

#### Test Case: ATP-CN-002-A (ISO 26262-6 quality process and independent unlock path)

**Description:** Validates the QM process evidence and the independence of the mechanical unlock path.

* **User Scenario: SCN-CN-002-A1**
  * **Given** the feature development plan, verification plan and review records
  * **When** the safety reviewer audits the ASIL QM allocation and ISO 26262-6 quality process evidence
  * **Then** the allocation matches Task.md, QM quality activities are recorded and no safety goal is claimed for the feature

* **User Scenario: SCN-CN-002-A2**
  * **Given** the mechanical unlock design documentation and a vehicle with the walk-away function disabled
  * **When** the reviewer inspects the unlock path and demonstrates mechanical unlocking
  * **Then** mechanical unlocking is shown to be independent of walk-away software and remains available in every degraded state

---

### Requirement Validation: REQ-CN-003 (Cybersecurity process constraint)

#### Test Case: ATP-CN-003-A (TARA and UNECE R155 CSMS evidence)

**Description:** Validates that relay, replay and spoofing threats have been assessed in a TARA and that the feature is covered by the R155 CSMS evidence.

* **User Scenario: SCN-CN-003-A1**
  * **Given** the keyless entry and walk-away locking interface documentation and threat scenarios
  * **When** the cybersecurity reviewer inspects the TARA
  * **Then** relay, replay and spoofing threats are identified, risk-rated and mapped to security controls such as REQ-014 and REQ-NF-006

* **User Scenario: SCN-CN-003-A2**
  * **Given** the organization's UNECE R155 CSMS evidence package
  * **When** the auditor checks coverage of the walk-away locking feature
  * **Then** the feature's security requirements, test evidence and monitoring log provisions are referenced in the CSMS evidence

---

### Requirement Validation: REQ-CN-004 (Calibration data integrity constraint)

#### Test Case: ATP-CN-004-A (CRC, range checks and default fallback)

**Description:** Validates calibration integrity protection, range validation and fallback to defaults with a DTC on corrupt or missing data.

* **User Scenario: SCN-CN-004-A1**
  * **Given** the calibration record in non-volatile memory has a corrupted CRC-32 value
  * **When** the BCM starts up and validates the calibration record
  * **Then** the BCM falls back to defaults (2 s lock timer, 500 ms exit debounce, 100 mm hysteresis, illustrative), sets a DTC and remains functional

* **User Scenario: SCN-CN-004-A2**
  * **Given** a calibration record containing an out-of-range parameter value is presented at startup or at write time
  * **When** the range check runs
  * **Then** the record is rejected, the previous valid calibration or documented default remains active and a diagnostic event is recorded

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Requirements (REQ) | 30 (30 active, 0 deprecated) |
| Total Test Cases (ATP) | 30 (30 active, 0 deprecated, 0 suspect) |
| Total Scenarios (SCN) | 60 |
| Active Requirements with >=1 ATP | 30 / 30 (100%) |
| Test Cases with >=1 SCN | 30 / 30 (100%) |
| **Overall Coverage** | **100%** (active items only) |

## Uncovered Requirements

None - full coverage achieved.
