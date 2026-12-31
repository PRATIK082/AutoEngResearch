# Integration Test Plan: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/architecture-design.md`

## Overview

This document defines the Integration Test Plan for Walk-Away Locking. Every architecture module in `architecture-design.md` has one or more Test Cases (ITP), and every Test Case has one or more executable Integration Scenarios (ITS) in module-boundary BDD format (Given/When/Then). Integration tests verify seams, contracts, data transformation chains and failure propagation between the ten architecture modules, including the cross-cutting security event logger. Language is module-boundary oriented. All thresholds are illustrative engineering assumptions unless cited.

## ID Schema

- **Integration Test Case**: `ITP-{NNN}-{X}` - where NNN matches the parent ARCH, X is a letter suffix (A, B, C...)
- **Integration Scenario**: `ITS-{NNN}-{X}{#}` - nested under the parent ITP, with numeric suffix (1, 2, 3...)
- Example: `ITS-001-A1` is Scenario 1 of Test Case A verifying ARCH-001

## ISO 29119-4 Integration Test Techniques

Each test case identifies its technique by name and anchors to a specific architecture view:

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Interface Contract Testing** | Interface View | Module API contracts, data format compliance, error responses |
| **Data Flow Testing** | Data Flow View | End-to-end data transformation chain validation |
| **Interface Fault Injection** | Interface View + Process View | Malformed payloads, timeouts, graceful failure |
| **Concurrency & Race Condition Testing** | Process View | Simultaneous access, lock handling, queue ordering |

## Integration Tests

### Module Verification: ARCH-001 (Walk-Away State Coordinator)

**Parent System Components**: SYS-001, SYS-003

#### Test Case: ITP-001-A (Lock request and decision contract with ARCH-003)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the LockAllRequest contract and state signals exchanged between ARCH-001 and ARCH-003.

* **Integration Scenario: ITS-001-A1**
  * **Given** Module ARCH-001 is in PENDING_LOCK with the 2 s timer running
  * **When** Module ARCH-001 sends a lockAllRequest with sequence number 42 to Module ARCH-003
  * **Then** Module ARCH-003 accepts the request, and the handshake between ARCH-001 and ARCH-003 completes within the cyclic task period with the sequence number preserved

* **Integration Scenario: ITS-001-A2**
  * **Given** Module ARCH-003 has already confirmed lockAllRequest sequence number 42
  * **When** Module ARCH-001 receives a duplicate lockAllConfirmed or an out-of-order sequence number from Module ARCH-003
  * **Then** Module ARCH-001 rejects the stale confirmation and does not emit a duplicate lock command or flash request

#### Test Case: ITP-001-B (Loss of zone updates during pending lock)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies failure behavior at the ARCH-002 to ARCH-001 boundary when zone consensus updates stop.

* **Integration Scenario: ITS-001-B1**
  * **Given** Module ARCH-001 is in PENDING_LOCK and depends on FobZoneConsensus updates from Module ARCH-002 every 20 ms
  * **When** Module ARCH-002 stops sending updates or sends a malformed consensus message with an invalid validity mask
  * **Then** Module ARCH-001 cancels the pending lock within 300 ms (illustrative) and reports the degraded state to Module ARCH-005

---

### Module Verification: ARCH-002 (Fob Zone Aggregator)

**Parent System Components**: SYS-002

#### Test Case: ITP-002-A (Authenticated sample to consensus data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation from authenticated fob samples received from ARCH-006 to the debounced consensus sent to ARCH-001.

* **Integration Scenario: ITS-002-A1**
  * **Given** Module ARCH-006 sends an authenticated fob sample for fob F1 classified EXTERIOR with a fresh timestamp to Module ARCH-002
  * **When** the sample passes through the debounce and hysteresis stage of Module ARCH-002 and the 500 ms exit debounce completes
  * **Then** Module ARCH-002 outputs FobZoneConsensus with allOutside true and a validity mask showing F1 outside to Module ARCH-001

* **Integration Scenario: ITS-002-A2**
  * **Given** Module ARCH-006 sends a fob sample for F2 with authentication status false to Module ARCH-002
  * **When** Module ARCH-002 evaluates the sample at its input boundary
  * **Then** Module ARCH-002 rejects the unauthenticated sample and does not change the consensus or start a lock timer

#### Test Case: ITP-002-B (Duplicate and out-of-order sample handling)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies handling of duplicated, out-of-order and stale samples at the ARCH-006 to ARCH-002 boundary.

* **Integration Scenario: ITS-002-B1**
  * **Given** Module ARCH-002 has processed a sample with freshness counter 100 for fob F1
  * **When** Module ARCH-006 delivers a duplicated sample with freshness counter 100 or a sample older than 300 ms (illustrative)
  * **Then** Module ARCH-002 rejects the duplicate or stale sample and keeps the previous debounce timer value without restarting or advancing the exit decision

---

### Module Verification: ARCH-003 (Lock Request Arbiter)

**Parent System Components**: SYS-004

#### Test Case: ITP-003-A (Command and feedback contract with ARCH-004)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies lock command dispatch, LOCKED feedback collection, one retry and FAULTED propagation between ARCH-003 and ARCH-004.

* **Integration Scenario: ITS-003-A1**
  * **Given** Module ARCH-003 receives a lockAllRequest from Module ARCH-001 and sends lock commands to all four instances of Module ARCH-004
  * **When** every Module ARCH-004 returns a LOCKED status frame with valid counter, checksum and latch-switch state within 1.5 s (illustrative)
  * **Then** Module ARCH-003 reports walkAwayResult success to Module ARCH-001 and requests one confirmation flash

* **Integration Scenario: ITS-003-A2**
  * **Given** Module ARCH-003 receives a lockAllRequest and one Module ARCH-004 returns a non-acknowledgement or omits its status frame on the first attempt
  * **When** Module ARCH-003 sends a single retry command to that Module ARCH-004 and receives a valid LOCKED status frame
  * **Then** the handshake between ARCH-003 and ARCH-004 completes within the remaining 2 s budget and Module ARCH-003 reports success

* **Integration Scenario: ITS-003-A3**
  * **Given** Module ARCH-004 returns a FAULTED status for the front-left door after the single retry
  * **When** Module ARCH-003 aggregates per-door status
  * **Then** Module ARCH-003 reports walkAwayResult failed with the front-left door marked FAULTED while the other three doors remain reported as LOCKED

#### Test Case: ITP-003-B (Concurrent manual unlock and walk-away lock request)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Verifies arbitration when a manual unlock request and a walk-away lock request arrive in the same cyclic window.

* **Integration Scenario: ITS-003-B1**
  * **Given** Module ARCH-003 receives a lockAllRequest from Module ARCH-001 in the same 20 ms cyclic window (illustrative) as a manual unlock request from Module ARCH-001
  * **When** Module ARCH-003 arbitrates both requests
  * **Then** Module ARCH-003 gives priority to the manual unlock request, sends no lock commands to Module ARCH-004 and returns a cancelled result to Module ARCH-001

---

### Module Verification: ARCH-004 (Door Module Lock Driver)

**Parent System Components**: SYS-005

#### Test Case: ITP-004-A (LIN command to status response contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the LIN frame contract between ARCH-003 and ARCH-004, including lock execution and fault reporting.

* **Integration Scenario: ITS-004-A1**
  * **Given** Module ARCH-003 sends a valid lock command frame addressed to Module ARCH-004 on the LIN bus
  * **When** Module ARCH-004 executes the actuator drive and the latch switch closes for the 10 ms debounce period (illustrative)
  * **Then** Module ARCH-004 responds with a DoorLockStatus frame carrying LOCKED, debounced latch closed and a valid counter and checksum

* **Integration Scenario: ITS-004-A2**
  * **Given** Module ARCH-004 detects an actuator open-load fault while executing a lock command from Module ARCH-003
  * **When** Module ARCH-004 builds its status response
  * **Then** Module ARCH-004 reports FAULTED with the actuator fault flag and disables its H-bridge output, and Module ARCH-003 rejects the door as not confirmed

#### Test Case: ITP-004-B (Malformed LIN frames at the module boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies ARCH-004 response to malformed, truncated or wrong-counter LIN frames from ARCH-003.

* **Integration Scenario: ITS-004-B1**
  * **Given** Module ARCH-004 is idle and expects a lock command frame on the LIN bus
  * **When** Module ARCH-004 receives a malformed frame with an invalid checksum or an out-of-range door identifier from Module ARCH-003
  * **Then** Module ARCH-004 rejects the payload, returns DOOR_ERR_ACTUATOR_FAULT in its diagnostic status and does not drive the actuator

---

### Module Verification: ARCH-005 (Diagnostic and Fault Supervisor)

**Parent System Components**: SYS-006

#### Test Case: ITP-005-A (Fault notification and DTC storage boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies fault events from ARCH-001 and ARCH-003 are converted into stored DTCs and recovery notifications.

* **Integration Scenario: ITS-005-A1**
  * **Given** Module ARCH-005 is ready to receive FaultEvent signals from Module ARCH-001
  * **When** Module ARCH-001 sends a localizationTimeout fault event to Module ARCH-005
  * **Then** Module ARCH-005 stores DTC B1A00 (illustrative), exposes it through the diagnostic DID and returns a degraded-state acknowledgement to Module ARCH-001

* **Integration Scenario: ITS-005-A2**
  * **Given** Module ARCH-005 has stored DTC B1A00 and marked the fault active
  * **When** Module ARCH-001 sends a recovery notification after three valid localization cycles
  * **Then** Module ARCH-005 clears the active inhibit status and confirms the recovery to Module ARCH-001 while retaining the DTC in history

#### Test Case: ITP-005-B (Fault to diagnostic response data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the complete chain from fault event to UDS 0x19/0x22 response and LIN diagnostic read-out.

* **Integration Scenario: ITS-005-B1**
  * **Given** Module ARCH-004 reports a latch-switch plausibility fault over LIN diagnostic frames to Module ARCH-005
  * **When** the fault passes from the LIN diagnostic stage through DTC mapping and status storage in Module ARCH-005
  * **Then** a UDS 0x19 request receives DTC B1A10 (illustrative) with status bits and a UDS 0x22 read of the walk-away status DID reflects the faulted door

---

### Module Verification: ARCH-006 (Secure Ranging and Security Adapter)

**Parent System Components**: SYS-007

#### Test Case: ITP-006-A (Replay and relay fault injection at security adapter boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies rejection of replayed, stale or relay-flagged ranging frames and emission of security events to ARCH-010.

* **Integration Scenario: ITS-006-A1**
  * **Given** Module ARCH-006 receives a valid ranging frame from the keyless interface and forwards an authenticated sample to Module ARCH-002
  * **When** Module ARCH-006 receives a replayed frame with the same freshness counter from the keyless interface
  * **Then** Module ARCH-006 rejects the payload with SEC_ERR_REPLAY, forwards no sample to Module ARCH-002 and sends a replay security event to Module ARCH-010

* **Integration Scenario: ITS-006-A2**
  * **Given** Module ARCH-006 receives a ranging frame with the relay indicator set
  * **When** Module ARCH-006 evaluates the frame
  * **Then** Module ARCH-006 rejects the result with SEC_ERR_RELAY_SUSPECT, sends a relay security event to Module ARCH-010 and delivers no authenticated zone result to Module ARCH-002

#### Test Case: ITP-006-B (Authentication response contract with ARCH-002 and ARCH-010)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the authenticated fob sample format and security event format crossing the ARCH-006 boundaries.

* **Integration Scenario: ITS-006-B1**
  * **Given** Module ARCH-006 has completed a fresh challenge-response exchange with the keyless interface
  * **When** Module ARCH-006 sends an authenticated sample to Module ARCH-002 and a security event to Module ARCH-010
  * **Then** Module ARCH-002 accepts the sample only with a valid fob ID, verified zone, auth status true and timestamp, and Module ARCH-010 confirms storage of the security event

---

### Module Verification: ARCH-007 (Calibration Store)

**Parent System Components**: SYS-008

#### Test Case: ITP-007-A (Calibration write to consumer data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation chain from a UDS calibration write through CRC validation and non-volatile storage to consumers ARCH-001 and ARCH-002.

* **Integration Scenario: ITS-007-A1**
  * **Given** Module ARCH-005 forwards an authorized CalibrationWrite for the lock timer value 2500 ms to Module ARCH-007
  * **When** the value is range-checked, stored with CRC-32 and published as CalibrationSet
  * **Then** Module ARCH-001 reads the new 2500 ms timer value on its next cycle and Module ARCH-002 retains its validated filter parameters

* **Integration Scenario: ITS-007-A2**
  * **Given** the stored calibration record in Module ARCH-007 fails CRC-32 verification at startup
  * **When** Module ARCH-007 loads the calibration record
  * **Then** Module ARCH-007 publishes the documented default CalibrationSet with a CRC fault flag to Module ARCH-001 and sends a fault event to Module ARCH-005

#### Test Case: ITP-007-B (Out-of-range and unauthorized write rejection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies rejection of out-of-range writes and writes lacking security access.

* **Integration Scenario: ITS-007-B1**
  * **Given** Module ARCH-007 holds a valid calibration record
  * **When** Module ARCH-005 forwards a CalibrationWrite with a lock timer of 5001 ms or without an authorized security context
  * **Then** Module ARCH-007 rejects the payload with CAL_ERR_RANGE or DIAG_ERR_SECURITY_ACCESS and returns the previous valid calibration record to consumers

---

### Module Verification: ARCH-008 (Power Mode and Sleep Adapter)

**Parent System Components**: SYS-009

#### Test Case: ITP-008-A (Sleep entry concurrent with fob exit event)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Verifies that sleep entry cannot race with a fob exit event or pending lock timer in a way that loses the walk-away decision.

* **Integration Scenario: ITS-008-A1**
  * **Given** Module ARCH-008 is about to request sleep after 500 ms (illustrative) without events
  * **When** a fob exit event arrives at Module ARCH-008 in the same cyclic window as the sleep request
  * **Then** Module ARCH-008 prioritizes the wake path, reports WakeStatus to Module ARCH-001 within 100 ms (illustrative) and does not drop the exit event

* **Integration Scenario: ITS-008-A2**
  * **Given** Module ARCH-001 is in PENDING_LOCK with the lock timer running
  * **When** Module ARCH-008 receives a power-mode transition message from the vehicle interface
  * **Then** Module ARCH-008 defers sleep until the pending lock completes or is cancelled and preserves the walk-away state across the transition

#### Test Case: ITP-008-B (Wake latency contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the wake status and timing budget signal contract between ARCH-008 and ARCH-001.

* **Integration Scenario: ITS-008-B1**
  * **Given** Module ARCH-008 detects a fob wake event while in low-power monitoring
  * **When** Module ARCH-008 sends WakeStatus to Module ARCH-001
  * **Then** the handshake between ARCH-008 and ARCH-001 completes within the 100 ms wake budget (illustrative) and the measured latency is reported for the 2 s timing budget

---

### Module Verification: ARCH-009 (Platform Assurance and Runtime Wrapper)

**Parent System Components**: SYS-010

#### Test Case: ITP-009-A (Watchdog, WCET and E2E fault injection across platform boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies platform notifications for task overrun and rejection of corrupted E2E frames at module boundaries.

* **Integration Scenario: ITS-009-A1**
  * **Given** Module ARCH-009 supervises the 20 ms cyclic task hosting Module ARCH-001 with a 5 ms WCET budget (illustrative)
  * **When** Module ARCH-009 receives a TaskTimingSample showing execution beyond 5 ms
  * **Then** Module ARCH-009 raises PLAT_ERR_WCET_EXCEEDED to Module ARCH-005, requests the safe state from Module ARCH-001 and no lock output is emitted from the overrun cycle

* **Integration Scenario: ITS-009-A2**
  * **Given** Module ARCH-003 exchanges E2E-protected frames with Module ARCH-004
  * **When** Module ARCH-009 receives an E2eCheckResult reporting a CRC or alive-counter mismatch for one frame
  * **Then** Module ARCH-009 rejects the corrupted frame, notifies Module ARCH-005 and the honest peer module keeps its previous valid lock or status state

---

### Module Verification: ARCH-010 (Security Event Logger)

**Parent System Components**: [CROSS-CUTTING]

#### Test Case: ITP-010-A (Security event logging data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the chain from security event emission in ARCH-006 and ARCH-005 to tamper-evident storage and authorized read-out in ARCH-010.

* **Integration Scenario: ITS-010-A1**
  * **Given** Module ARCH-010 already stores 32 security events (illustrative capacity)
  * **When** Module ARCH-006 sends a relay-indicator security event to Module ARCH-010
  * **Then** Module ARCH-010 replaces the oldest entry, increments the monotonic counter and the retained 32 entries maintain valid integrity tags

* **Integration Scenario: ITS-010-A2**
  * **Given** the non-volatile log storage beneath Module ARCH-010 reports a write failure
  * **When** Module ARCH-006 sends a security event to Module ARCH-010
  * **Then** Module ARCH-010 returns LOG_ERR_FULL_WRITE to Module ARCH-006 and Module ARCH-006 raises a fault event to Module ARCH-005 rather than dropping the event silently

#### Test Case: ITP-010-B (Authorized log read contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies access-controlled LogReadRequest and LogEntry response format between ARCH-005 and ARCH-010.

* **Integration Scenario: ITS-010-B1**
  * **Given** Module ARCH-010 holds a non-empty security log
  * **When** Module ARCH-005 forwards an authorized LogReadRequest and then an unauthorized LogReadRequest
  * **Then** Module ARCH-010 returns valid LogEntry records for the authorized request and rejects the unauthorized request with LOG_ERR_ACCESS_DENIED without exposing or changing entries

---

## Test Harness & Mocking Strategy

| Test Case | External Dependency | Mock/Stub Strategy | Rationale |
|-----------|--------------------|--------------------|-----------|
| ITP-001-A | Door modules behind ARCH-003 | Stub ARCH-003 returning deterministic lockAllConfirmed | Isolates coordinator contract timing from LIN jitter |
| ITP-001-B | ARCH-002 consensus source | Fault-injecting stub that stops updates | Exercises timeout cancellation deterministically |
| ITP-002-A | ARCH-006 authenticated sample source | Stub replaying recorded authenticated samples | Reproducible zone sequence for data flow verification |
| ITP-002-B | ARCH-006 sample source | Stub injecting duplicates and stale timestamps | Deterministic boundary and freshness checks |
| ITP-003-A | ARCH-004 door driver instances | Configurable door-module stubs | Tests success, retry and fault paths without physical doors |
| ITP-003-B | Manual unlock source | Stub manual request source synchronized to cyclic tick | Reproduces same-window concurrency race |
| ITP-004-A | Physical actuator and latch switch | Hardware abstraction mock with switch and load feedback | Tests driver contract without wear or hazardous motion |
| ITP-004-B | LIN frame source | Malformed frame injector on LIN abstraction | Tests rejection of corrupted frames |
| ITP-005-A | Fault event source | Fault-injecting stub for localization timeout | Deterministic DTC storage and recovery check |
| ITP-005-B | LIN diagnostic source and UDS transport | Stub diagnostic poller and UDS request injector | Verifies full fault-to-read-out chain |
| ITP-006-A | Keyless ranging source | Replay and relay frame generator | Exercises security rejection and event emission |
| ITP-006-B | Security event sink | Spy on ARCH-010 event appends | Verifies emitted event format and count |
| ITP-007-A | Non-volatile memory | In-memory NVM fake with CRC injection | Allows controlled corruption and persistence checks |
| ITP-007-B | Diagnostic request source | Unauthorized and out-of-range request injector | Verifies rejection semantics |
| ITP-008-A | Vehicle power-mode source | Controllable power-mode stub with tick alignment | Forces sleep-entry race with fob event |
| ITP-008-B | Wake event source | Timestamped wake event generator | Measures wake latency contract |
| ITP-009-A | Timing and E2E monitor | Fault injector for WCET and frame CRC | Verifies platform protection across boundaries |
| ITP-010-A | Non-volatile log storage | Fault-injecting storage fake | Tests capacity rollover and write failure handling |
| ITP-010-B | Diagnostic authorization context | Stub authorization token source | Tests authorized versus unauthorized log read |

## SIL/HIL Compatibility

| Test Case | SIL/HIL Target | Environment | Adaptation Notes |
|-----------|---------------|-------------|-----------------|
| ITP-001-A, ITP-003-A, ITP-005-B | SIL and HIL | BCM SIL harness and BCM HIL bench with LIN door-module simulation | Replace RTE stubs with HIL LIN restbus simulation for HIL execution |
| ITP-004-A, ITP-005-B | HIL | Door-module HIL bench with actuator load box | Use load box to emulate latch switch and actuator faults |
| ITP-006-A, ITP-007-A, ITP-008-A | SIL | BCM SIL with fault-injection bus and NVM fake | Enable trace timestamps for security and timing evidence |

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 10 (10 active, 0 deprecated) |
| Total Test Cases (ITP) | 19 |
| Total Scenarios (ITS) | 30 |
| Modules with >=1 ITP | 10 / 10 (100%) (active items only) |
| Test Cases with >=1 ITS | 19 / 19 (100%) |
| **Overall Coverage (ARCH→ITP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Interface Contract Testing | 6 | 32% |
| Data Flow Testing | 4 | 21% |
| Interface Fault Injection | 7 | 37% |
| Concurrency & Race Condition Testing | 2 | 10% |

## Uncovered Modules

None - full coverage achieved.
