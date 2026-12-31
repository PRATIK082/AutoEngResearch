# System Test Plan: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/system-design.md`

## Overview

This document defines the System Test Plan for Walk-Away Locking. Every system component in `system-design.md` has one or more Test Cases (STP), and every Test Case has one or more executable System Scenarios (STS) in technical BDD format (Given/When/Then). System tests verify architectural behaviour of the ten system components, their interfaces and failure propagation paths. Acceptance tests in `acceptance-plan.md` cover user-visible behaviour; system tests here use component-oriented language and are executed on a HIL bench, SIL environment or subsystem test rig. All numeric thresholds are illustrative engineering assumptions unless cited.

## ID Schema

- **System Test Case**: `STP-{NNN}-{X}` - where NNN matches the parent SYS, X is a letter suffix (A, B, C...)
- **System Test Scenario**: `STS-{NNN}-{X}{#}` - nested under the parent STP, with numeric suffix (1, 2, 3...)
- Example: `STS-001-A1` is Scenario 1 of Test Case A verifying SYS-001

## ISO 29119 Test Techniques

Each test case identifies its ISO 29119 technique by name:

- **Interface Contract Testing** - Verifies API contracts from the Interface View
- **Boundary Value Analysis** - Tests data limits from the Data Design View
- **Equivalence Partitioning** - Tests representative data classes
- **Fault Injection** - Tests failure propagation from the Dependency View

## System Tests

### Component Verification: SYS-001 (Walk-Away Arming Controller)

**Parent Requirements**: REQ-001, REQ-007

#### Test Case: STP-001-A (Arming entry and precondition partition)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies that valid arming preconditions drive the controller into MONITORING within 200 ms (illustrative) while invalid preconditions keep it INHIBITED.

* **System Scenario: STS-001-A1**
  * **Given** the BCM software component SYS-001 is powered with power mode OFF, all closures closed and an authenticated fob flagged inside the interior zone
  * **When** the cyclic arming evaluation executes
  * **Then** SYS-001 enters MONITORING and reports the armed state within 200 ms (illustrative)

* **System Scenario: STS-001-A2**
  * **Given** power mode OFF with the driver door signal ajar or no authenticated fob inside the interior zone
  * **When** the cyclic arming evaluation executes
  * **Then** SYS-001 remains INHIBITED and does not emit a lock timer start

#### Test Case: STP-001-B (Manual override cancellation interface)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the manual override contract cancels PENDING_LOCK without issuing a lock request.

* **System Scenario: STS-001-B1**
  * **Given** SYS-001 is in PENDING_LOCK with the lock timer running
  * **When** an exterior unlock request or fob re-entry event is received through the ManualOverride interface
  * **Then** SYS-001 transitions out of PENDING_LOCK, cancels the timer and emits no LockAllRequest

---

### Component Verification: SYS-002 (Fob Localization Aggregator)

**Parent Requirements**: REQ-004, REQ-005, REQ-IF-004

#### Test Case: STP-002-A (Debounce and hysteresis boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the exit debounce and hysteresis boundary values for a single fob.

* **System Scenario: STS-002-A1**
  * **Given** SYS-002 receives authenticated FobZoneSamples for fob F1 at the 20 ms update period (illustrative)
  * **When** the outside classification lasts 499 ms and then returns to INTERIOR
  * **Then** SYS-002 does not raise an exit event and keeps F1 classified as inside

* **System Scenario: STS-002-A2**
  * **Given** fob F1 crosses the exit hysteresis boundary of 100 mm (illustrative) and the outside classification persists for 500 ms
  * **When** the 500 ms exit debounce completes with a fresh valid sample
  * **Then** SYS-002 marks F1 as outside and updates the consensus timestamp

#### Test Case: STP-002-B (Multi-fob consensus equivalence classes)

**Technique**: Equivalence Partitioning
**Target View**: Data Design View
**Description**: Verifies all-fobs-outside consensus for representative fob mask partitions.

* **System Scenario: STS-002-B1**
  * **Given** two learned fobs F1 and F2 are tracked by SYS-002
  * **When** F1 is outside and F2 remains inside the interior zone
  * **Then** SYS-002 reports allOutside false with the validity mask showing F2 inside

* **System Scenario: STS-002-B2**
  * **Given** two learned fobs F1 and F2 are tracked by SYS-002
  * **When** both fobs are classified outside after their individual debounce periods
  * **Then** SYS-002 reports allOutside true and forwards the consensus to SYS-003

---

### Component Verification: SYS-003 (Lock Decision and Timer Engine)

**Parent Requirements**: REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001

#### Test Case: STP-003-A (2 s timer and closure eligibility boundary)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the lock timer expiry boundary under valid closure conditions and cancellation when a closure is ajar.

* **System Scenario: STS-003-A1**
  * **Given** SYS-003 receives allOutside true and all closures closed and no occupant detected
  * **When** the lock timer reaches its 2000 ms expiry
  * **Then** SYS-003 issues the lock-all decision before the 2000 ms deadline with measured decision latency within the allocated 500 ms budget (illustrative)

* **System Scenario: STS-003-A2**
  * **Given** SYS-003 is running the lock timer with 1999 ms elapsed
  * **When** a door-ajar signal becomes true before expiry
  * **Then** SYS-003 cancels the timer, remains inhibited and emits no lock-all decision

#### Test Case: STP-003-B (Fault injection of occupant and fob re-entry during pending lock)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies that occupant detection or fob re-entry during PENDING_LOCK aborts the decision.

* **System Scenario: STS-003-B1**
  * **Given** SYS-003 is in PENDING_LOCK with 1000 ms remaining
  * **When** the occupant detection signal becomes true or fob re-entry is reported
  * **Then** SYS-003 cancels the pending lock and reports the mis-lock prevention state to SYS-001

---

### Component Verification: SYS-004 (Lock Command Arbiter and Feedback Monitor)

**Parent Requirements**: REQ-006, REQ-IF-001, REQ-IF-002

#### Test Case: STP-004-A (Lock command and feedback interface contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies command distribution, feedback confirmation, single retry and rejection of invalid E2E frames.

* **System Scenario: STS-004-A1**
  * **Given** SYS-004 receives a LockAllRequest and all four door-module slaves are reachable on LIN
  * **When** every door module returns a LOCKED status frame with valid counter and checksum within 1.5 s (illustrative)
  * **Then** SYS-004 reports lock success to SYS-001 and requests one confirmation flash

* **System Scenario: STS-004-A2**
  * **Given** SYS-004 receives a LockAllRequest and one door module omits its LOCKED status frame on the first attempt
  * **When** SYS-004 performs its single retry and the door module returns a valid LOCKED status frame
  * **Then** SYS-004 reports success for all doors within the 2 s budget

* **System Scenario: STS-004-A3**
  * **Given** SYS-004 receives a LIN status frame whose checksum or message counter is invalid
  * **When** the frame is evaluated during a lock operation
  * **Then** SYS-004 rejects the frame, does not mark that door as confirmed and continues waiting until timeout or a valid frame

#### Test Case: STP-004-B (LIN and CAN timeout fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies failure propagation when the LIN bus or CAN keyless input is lost.

* **System Scenario: STS-004-B1**
  * **Given** SYS-004 is waiting for door-module feedback during a walk-away lock
  * **When** the LIN status frames stop arriving for 300 ms (illustrative)
  * **Then** SYS-004 stops issuing new lock commands, reports the affected door as UNKNOWN, requests DTC U1A01 (illustrative) from SYS-006 and never reports success

---

### Component Verification: SYS-005 (Door Module Lock Actuator Controller)

**Parent Requirements**: REQ-011, REQ-IF-005

#### Test Case: STP-005-A (Latch switch and actuator fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies detection of a stuck latch switch and an actuator open-load or short-circuit fault.

* **System Scenario: STS-005-A1**
  * **Given** SYS-005 reports LOCKED while the debounced latch switch remains OPEN
  * **When** the plausibility check runs
  * **Then** SYS-005 reports FAULTED for that door to SYS-004 and flags latch-switch plausibility failure for DTC B1A10 (illustrative)

* **System Scenario: STS-005-A2**
  * **Given** the door actuator output has an open-load condition during a lock drive
  * **When** SYS-005 attempts the lock drive and the single retry
  * **Then** SYS-005 disables the H-bridge output, reports the actuator fault and stops further drive attempts for that door

#### Test Case: STP-005-B (Latch switch debounce boundary)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the 10 ms latch switch debounce boundary and rejection of shorter bounces.

* **System Scenario: STS-005-B1**
  * **Given** the raw latch switch transitions from OPEN to CLOSED for 9 ms and then returns to OPEN
  * **When** SYS-005 samples the debounced switch state
  * **Then** SYS-005 keeps the debounced state OPEN

* **System Scenario: STS-005-B2**
  * **Given** the raw latch switch stays CLOSED for 10 ms or longer
  * **When** SYS-005 samples the debounced switch state
  * **Then** SYS-005 accepts the CLOSED state and includes it in the next DoorLockStatus frame

---

### Component Verification: SYS-006 (Diagnostic and Fault Manager)

**Parent Requirements**: REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003

#### Test Case: STP-006-A (Localization timeout and recovery fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies the 500 ms fob localization timeout, DTC storage and three-cycle recovery.

* **System Scenario: STS-006-A1**
  * **Given** SYS-006 receives valid fob localization samples and then the samples become stale
  * **When** the staleness exceeds 500 ms (illustrative)
  * **Then** SYS-006 marks fob position unknown, inhibits walk-away locking, stores DTC B1A00 (illustrative) and keeps manual locking available

* **System Scenario: STS-006-A2**
  * **Given** SYS-006 holds DTC B1A00 and the degraded state
  * **When** three consecutive valid localization cycles arrive
  * **Then** SYS-006 clears the inhibit flag for localization, reports recovery to SYS-001 and keeps the DTC in history

#### Test Case: STP-006-B (UDS diagnostic interface contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies UDS services 0x19, 0x14, 0x22 and session or security gating of 0x2E.

* **System Scenario: STS-006-B1**
  * **Given** SYS-006 has stored DTC B1A00 and holds walk-away status DID values
  * **When** the tester sends UDS 0x19 to read DTCs, 0x22 to read the status DID and 0x14 to clear the DTC
  * **Then** SYS-006 returns the DTC with status bits, returns the DID data and accepts the clear request

* **System Scenario: STS-006-B2**
  * **Given** SYS-006 is in the default diagnostic session and security access has not been granted
  * **When** the tester sends UDS 0x2E to write a walk-away calibration DID
  * **Then** SYS-006 returns a negative response and does not modify the calibration store

#### Test Case: STP-006-C (Low-voltage threshold boundary)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies lock enablement at 9 V and inhibition below the 9 V threshold (illustrative).

* **System Scenario: STS-006-C1**
  * **Given** the BCM supply voltage is 9.0 V (illustrative minimum)
  * **When** a walk-away lock decision is evaluated
  * **Then** SYS-006 permits lock actuation and records no low-voltage DTC

* **System Scenario: STS-006-C2**
  * **Given** the BCM supply voltage is 8.9 V (below the 9 V threshold, illustrative)
  * **When** a walk-away lock decision is evaluated
  * **Then** SYS-006 inhibits lock actuation, stores DTC B1A20 (illustrative) and restores permission after voltage recovers above 9.2 V (illustrative hysteresis)

---

### Component Verification: SYS-007 (Secure Ranging and Security Manager)

**Parent Requirements**: REQ-014, REQ-NF-006, REQ-CN-003

#### Test Case: STP-007-A (Replay and relay-attack fault injection)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies rejection of replayed and relay-flagged ranging inputs and logging of security events.

* **System Scenario: STS-007-A1**
  * **Given** SYS-007 has accepted a fresh authenticated ranging frame for fob F1 with counter value N
  * **When** a frame with the same counter value N is received again
  * **Then** SYS-007 rejects the replay with SEC_ERR_REPLAY, forwards no authenticated sample to SYS-002 and emits a replay-rejection security event

* **System Scenario: STS-007-A2**
  * **Given** the keyless interface reports a ranging result flagged as relay-implausible
  * **When** SYS-007 evaluates the frame
  * **Then** SYS-007 rejects the result with SEC_ERR_RELAY_SUSPECT, inhibits authenticated zone output and emits a relay-indicator security event

#### Test Case: STP-007-B (Security log capacity boundary)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies the 32-entry security log capacity boundary and monotonic counter continuity.

* **System Scenario: STS-007-B1**
  * **Given** the security event log contains 32 events (illustrative capacity)
  * **When** one additional security event is recorded
  * **Then** the oldest event is replaced, the newest 32 events remain readable and the monotonic counter increases without reset

---

### Component Verification: SYS-008 (Calibration Store)

**Parent Requirements**: REQ-015, REQ-CN-004

#### Test Case: STP-008-A (Calibration range and CRC fallback boundary)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies rejection of out-of-range calibration values and default fallback on CRC failure.

* **System Scenario: STS-008-A1**
  * **Given** SYS-008 has valid calibration with a 2000 ms lock timer
  * **When** a calibration record with a 5001 ms lock timer is presented at write time or startup
  * **Then** SYS-008 rejects the record, retains the previous valid values and records a calibration fault event

* **System Scenario: STS-008-A2**
  * **Given** the stored calibration record has a mismatching CRC-32 value
  * **When** SYS-008 loads calibration at startup
  * **Then** SYS-008 returns the documented defaults (2 s lock timer, 500 ms exit debounce, 100 mm hysteresis, illustrative) with a CRC fault flag and requests a DTC

#### Test Case: STP-008-B (Diagnostic calibration write contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies UDS 0x2E write gating and persistence of valid calibration.

* **System Scenario: STS-008-B1**
  * **Given** SYS-008 receives a CalibrationWrite request with a valid value, CRC and authorized security context from SYS-006
  * **When** SYS-008 validates and commits the record
  * **Then** SYS-008 returns success and the new value is used by the lock timer on the next cycle

* **System Scenario: STS-008-B2**
  * **Given** SYS-008 receives a CalibrationWrite request from a default-session or unauthorized context
  * **When** the request is validated
  * **Then** SYS-008 rejects the request with DIAG_ERR_SECURITY_ACCESS and leaves stored calibration unchanged

---

### Component Verification: SYS-009 (Power Mode and Sleep Manager)

**Parent Requirements**: REQ-NF-003

#### Test Case: STP-009-A (Sleep entry and wake latency boundaries)

**Technique**: Boundary Value Analysis
**Target View**: Data Design View
**Description**: Verifies sleep entry within 500 ms, quiescent current contribution and wake evaluation within 100 ms (illustrative).

* **System Scenario: STS-009-A1**
  * **Given** SYS-009 has no active fob or closure event and exit conditions are met
  * **When** 500 ms (illustrative) elapse
  * **Then** SYS-009 enters sleep mode with a walk-away current contribution of 5 mA or less (illustrative)

* **System Scenario: STS-009-A2**
  * **Given** SYS-009 is in low-power monitoring with a fob inside
  * **When** a fob wake event arrives
  * **Then** SYS-009 wakes, reports WakeStatus and makes the event available to SYS-002 within 100 ms (illustrative)

---

### Component Verification: SYS-010 (Platform Assurance and Runtime Wrapper)

**Parent Requirements**: REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002

#### Test Case: STP-010-A (Task overrun, E2E corruption and watchdog recovery)

**Technique**: Fault Injection
**Target View**: Dependency View
**Description**: Verifies deterministic execution limits, E2E rejection and safe watchdog behavior without unintended locking.

* **System Scenario: STS-010-A1**
  * **Given** SYS-010 monitors the 20 ms cyclic task (illustrative) with a 5 ms WCET budget
  * **When** a fault injection stalls the walk-away runnable beyond 5 ms
  * **Then** SYS-010 raises PLAT_ERR_WCET_EXCEEDED, requests a safe state and no lock command is emitted by the stalled cycle

* **System Scenario: STS-010-A2**
  * **Given** an E2E-protected LIN or CAN frame is corrupted in transit
  * **When** SYS-010 evaluates the frame protection
  * **Then** SYS-010 rejects the frame and keeps the previous valid walk-away state without unintended locking

#### Test Case: STP-010-B (Environmental and voltage corner equivalence)

**Technique**: Equivalence Partitioning
**Target View**: Decomposition View
**Description**: Verifies representative environmental and supply corners and the independent mechanical unlock path.

* **System Scenario: STS-010-B1**
  * **Given** the BCM and a door module are operated at representative corners of -40 degC, +85 degC (illustrative) and 9 V or 16 V (illustrative)
  * **When** a walk-away lock cycle is executed at each corner
  * **Then** SYS-010 reports no platform fault, the lock cycle completes within 2 s and no unintended lock or unlock occurs

* **System Scenario: STS-010-B2**
  * **Given** the BCM walk-away software is held in reset
  * **When** the mechanical unlock path is actuated
  * **Then** the door unlocks independently of SYS-010 software

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 10 (10 active, 0 deprecated) |
| Total Test Cases (STP) | 20 |
| Total Scenarios (STS) | 37 |
| Components with >=1 STP | 10 / 10 (100%) (active items only) |
| Test Cases with >=1 STS | 20 / 20 (100%) |
| **Overall Coverage (SYS→STP)** | **100%** |

## Uncovered Components

None - full coverage achieved.
