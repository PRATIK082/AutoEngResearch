# Integration Test Plan: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/architecture-design.md`

## Overview

This document defines the Integration Test Plan for Automatic Low-Beam Control. Every architecture module (`ARCH-001` to `ARCH-010`) in `architecture-design.md` has one or more Test Cases (ITP), and every Test Case has one or more executable Integration Scenarios (ITS) in module-boundary BDD format (Given/When/Then). Integration tests verify seams, handshakes, data transformation chains, error contracts and concurrency behavior between modules; internal logic is verified by the unit test plan and vehicle-level behavior by the acceptance plan.

## ID Schema

- **Integration Test Case**: `ITP-{NNN}-{X}` - where NNN matches the parent ARCH, X is a letter suffix (A, B, C...).
- **Integration Test Scenario**: `ITS-{NNN}-{X}{#}` - nested under the parent ITP, with numeric suffix (1, 2, 3...).
- Example: `ITS-001-A1` is Scenario 1 of Test Case A verifying ARCH-001.

## ISO 29119-4 Integration Test Techniques

| Technique | Source View | What It Tests |
|-----------|------------|---------------|
| **Interface Contract Testing** | Interface View | Module API contracts, data format compliance, error responses |
| **Data Flow Testing** | Data Flow View | End-to-end data transformation chain validation |
| **Interface Fault Injection** | Interface View + Process View | Malformed payloads, timeouts, graceful failure |
| **Concurrency & Race Condition Testing** | Process View | Simultaneous access, lock handling, queue ordering |

## Integration Tests

### Module Verification: ARCH-001 (Switch Signal Adapter)

**Parent System Components**: SYS-001

#### Test Case: ITP-001-A (Switch frame boundary contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the contract between the switch input frame provider, ARCH-001 and its downstream consumers ARCH-003 and ARCH-006.

* **Integration Scenario: ITS-001-A1**
  * **Given** Module ARCH-001 is initialized and the bus/RTE input path is active
  * **When** a valid `LightSwitchSts` frame carrying AUTO arrives at the ARCH-001 boundary
  * **Then** Module ARCH-001 sends `NormalizedSwitchState` with AUTO, validity true and a fresh timestamp to Module ARCH-003 within one 10 ms task cycle

* **Integration Scenario: ITS-001-A2**
  * **Given** Module ARCH-001 has received valid switch frames and Module ARCH-006 is listening for fault events
  * **When** a malformed frame with a bad CRC or an out-of-range position crosses the boundary into Module ARCH-001
  * **Then** Module ARCH-001 rejects the payload, marks `NormalizedSwitchState` invalid and sends a `SwitchFaultEvent` with reason to Module ARCH-006

#### Test Case: ITP-001-B (Switch input fault injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies timeout and counter-repeat handling at the switch input boundary.

* **Integration Scenario: ITS-001-B1**
  * **Given** Module ARCH-001 is receiving valid frames every 20 ms (illustrative) and Module ARCH-003 holds the previous switch state
  * **When** the input provider stops sending frames for 60 ms (illustrative; timeout 50 ms) or repeats the same rolling counter
  * **Then** Module ARCH-001 rejects the stale/repeated input, sends `SwitchFaultEvent` to Module ARCH-006 within the timeout window, and Module ARCH-003 receives validity false instead of the stale position

### Module Verification: ARCH-002 (Ambient Light Conditioner)

**Parent System Components**: SYS-002

#### Test Case: ITP-002-A (Ambient light data flow to state arbiter)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation from LIN sensor frame through validation, filter and hysteresis to the condition consumed by ARCH-003.

* **Integration Scenario: ITS-002-A1**
  * **Given** Module ARCH-002 receives valid `RlsAmbientLight` frames and Module ARCH-003 is ready to receive `AmbientLightCondition`
  * **When** a sequence of frames enters at ARCH-002 with 5000 lux (bright), 900 lux for 120 ms (dark debounce elapsed), then 20000 lux for 1.5 s (tunnel spike)
  * **Then** Module ARCH-002 sends darkness false for the bright frames, sends darkness true after the debounce, keeps darkness true across the 1.5 s spike through the tunnel bridge, and the output format received by Module ARCH-003 matches `AmbientLightCondition` fields without loss

#### Test Case: ITP-002-B (Sensor frame fault injection at ARCH-002 boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies rejection and fault reporting for malformed, out-of-range, stuck and stale sensor frames crossing the LIN boundary.

* **Integration Scenario: ITS-002-B1**
  * **Given** Module ARCH-002 is processing valid frames and Module ARCH-006 is monitoring `SensorFaultEvent`
  * **When** Module ARCH-002 receives a CRC-corrupted frame, a 0xFFFF value, a 250000 lux value, a frozen value beyond the stuck threshold, and a frame gap longer than 60 ms (illustrative)
  * **Then** Module ARCH-002 rejects each payload, sends `AmbientLightCondition` with darkness false and confidence zero to Module ARCH-003, and sends a `SensorFaultEvent` with the matching reason to Module ARCH-006

### Module Verification: ARCH-003 (Lighting Mode State Machine)

**Parent System Components**: SYS-003

#### Test Case: ITP-003-A (Mode request and override contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies ARCH-003 input and output contracts with ARCH-001, ARCH-002, ARCH-006, ARCH-008 and ARCH-004.

* **Integration Scenario: ITS-003-A1**
  * **Given** Module ARCH-003 is in OFF and receives valid READY from ARCH-009 and valid modes from ARCH-001/ARCH-002
  * **When** Module ARCH-001 delivers AUTO, Module ARCH-002 delivers darkness true and later Module ARCH-006 asserts `FaultOverride` with fallback POSITION
  * **Then** Module ARCH-003 sends `LampModeRequest` LOW_BEAM to Module ARCH-004 after the darkness input, then sends FAULT/POSITION fallback within one 10 ms cycle after the override, with channel masks matching the interface contract

#### Test Case: ITP-003-B (Concurrent input arbitration)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Verifies deterministic priority when manual switch, darkness and fault override events occur in the same task cycle.

* **Integration Scenario: ITS-003-B1**
  * **Given** Module ARCH-003 is in LOW_BEAM under AUTO control and events are queued for the same 10 ms cycle
  * **When** a manual OFF switch frame, a fault override and a brightness drop event arrive simultaneously at the ARCH-003 runnable
  * **Then** the handshake between ARCH-001, ARCH-006 and ARCH-003 completes with a deterministic priority (fault override then manual switch then AUTO), no torn state is observed, and the resulting `LampModeRequest` is either FAULT/OFF as prioritized with a consistent channel mask

### Module Verification: ARCH-004 (Lamp and Telltale Command Mapper)

**Parent System Components**: SYS-004

#### Test Case: ITP-004-A (Lamp and telltale command contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the boundary from ARCH-003 mode request and ARCH-007 fault indication into E2E-protected driver commands and body CAN telltale frames.

* **Integration Scenario: ITS-004-A1**
  * **Given** Module ARCH-004 receives `LampModeRequest` from Module ARCH-003 and the driver feedback path is healthy
  * **When** Module ARCH-003 sends LOW_BEAM, POSITION and FAULT modes in successive cycles and Module ARCH-007 asserts `FaultIndicationRequest`
  * **Then** Module ARCH-004 sends `BcmLampModeReq` with LOW_BEAM plus POSITION channels and valid E2E fields to SWC-LIGHT-BEAM, publishes `LowBeamTelltaleSts` on body CAN with matching telltale and fault flags, and sends `LampCommandMirror` to Module ARCH-005

#### Test Case: ITP-004-B (Driver path failure across ARCH-004 boundary)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies behavior when the driver command/feedback contract fails.

* **Integration Scenario: ITS-004-B1**
  * **Given** Module ARCH-004 is commanding LOW_BEAM and has received valid feedback from Module ARCH-005
  * **When** the E2E CRC on incoming `LampStateReport` is corrupted, feedback stops for 120 ms (illustrative; timeout 100 ms), or the telltale acknowledgement is missing for 250 ms (illustrative; threshold 200 ms)
  * **Then** Module ARCH-004 discards corrupted feedback, sends a driver-path fault event to Module ARCH-006 after the timeout, does not mark LOW_BEAM as confirmed, and requests fault indication on the telltale frame

### Module Verification: ARCH-005 (Driver Feedback and Lamp Health Monitor)

**Parent System Components**: SYS-005

#### Test Case: ITP-005-A (Driver feedback to health data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation of driver feedback and state reports into lamp health and fault events for ARCH-006.

* **Integration Scenario: ITS-005-A1**
  * **Given** Module ARCH-005 is receiving `LampCommandMirror` from Module ARCH-004 and matching `LampChFeedback` frames from the lighting driver
  * **When** a left low-beam open-load flag and then a right DRL short flag appear in the feedback payload
  * **Then** Module ARCH-005 sends `LampHealthStatus` with the left low-beam and right DRL channels marked faulty and unaffected channels healthy, and sends `LampFaultEvent` records with channel and fault class to Module ARCH-006 within 500 ms (illustrative)

#### Test Case: ITP-005-B (Feedback path fault injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies isolation behavior for stale, malformed and contradictory feedback payloads.

* **Integration Scenario: ITS-005-B1**
  * **Given** Module ARCH-005 holds healthy lamp health for all channels and Module ARCH-006 is subscribed to fault events
  * **When** feedback arrives with a channel ID outside the configured mask, an unknown fault class, a stale timestamp, and current values inconsistent with an applied LOW_BEAM command
  * **Then** Module ARCH-005 rejects the malformed payload, marks the affected channel unknown, sends a `LampFaultEvent` to Module ARCH-006 without corrupting healthy channels, and recovers the channel only after fresh valid feedback

### Module Verification: ARCH-006 (Fault Handler and Limp-Home Coordinator)

**Parent System Components**: SYS-006

#### Test Case: ITP-006-A (Fault aggregation and override contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies that fault events from ARCH-001/002/004/005 map to a consistent override for ARCH-003 and records for ARCH-007.

* **Integration Scenario: ITS-006-A1**
  * **Given** Module ARCH-006 is healthy with no active fault and Module ARCH-003 is in LOW_BEAM
  * **When** Module ARCH-002 sends a `SensorFaultEvent` and later Module ARCH-005 sends a `LampFaultEvent`, then only the sensor fault clears
  * **Then** Module ARCH-006 sends `FaultOverride` active with POSITION fallback to Module ARCH-003, sends a `FaultRecord` for each fault to Module ARCH-007, keeps the override active while any source remains, and releases it only after all sources clear and the heal time elapses

#### Test Case: ITP-006-B (Simultaneous fault and recovery ordering)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Verifies deterministic handling when multiple fault and recovery events race in the same cycle.

* **Integration Scenario: ITS-006-B1**
  * **Given** Module ARCH-006 has a fault queue containing a sensor fault and a driver fault from different producers
  * **When** the sensor fault clears in the same 10 ms cycle in which a new switch fault arrives and the driver fault is retried
  * **Then** the handshake between ARCH-002, ARCH-005, ARCH-001 and ARCH-006 preserves all events without loss, `FaultOverride` remains active because at least one source is active, `FaultRecord` order follows event timestamps, and the heal timer does not start while any source remains active

### Module Verification: ARCH-007 (DTC and UDS Diagnostic Server)

**Parent System Components**: SYS-007

#### Test Case: ITP-007-A (UDS DTC and DID contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the Dcm-to-ARCH-007 request and response contract for UDS services 0x19, 0x14 and 0x22.

* **Integration Scenario: ITS-007-A1**
  * **Given** Module ARCH-007 has stored a confirmed sensor DTC with snapshot data and is connected to the Dcm diagnostic interface
  * **When** the Dcm forwards UDS ReadDTCInformation 0x19 and ReadDataByIdentifier 0x22 requests, then a ClearDiagnosticInformation 0x14 request without security access, then the same clear request with authorized access
  * **Then** Module ARCH-007 returns positive 0x19 and 0x22 responses with the DTC, status byte, snapshot and DID data, rejects the unauthorized 0x14 with a negative response and audit event, and clears the DTC after the authorized request with NvM persistence

#### Test Case: ITP-007-B (Fault record to DTC and UDS response data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the end-to-end data transformation from FaultRecord and snapshot to stored DTC and UDS response.

* **Integration Scenario: ITS-007-B1**
  * **Given** Module ARCH-007 receives `FaultRecord` and `LightingStatusSnapshot` from Module ARCH-006 and Module ARCH-003
  * **When** the fault is confirmed by debounce and later read with UDS 0x19 after a power cycle
  * **Then** the fault record is transformed into a DTC entry with status byte, freeze-frame fields (ambient lux, switch state, power mode, active channel, fault reason) and aging counter, persisted in NvM, and the UDS response returned to the tester matches the stored data

### Module Verification: ARCH-008 (Configuration and Update Authenticator)

**Parent System Components**: SYS-007

#### Test Case: ITP-008-A (Calibration validation contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the candidate calibration, validation result and active calibration contract between ARCH-007, ARCH-008 and ARCH-002/ARCH-003.

* **Integration Scenario: ITS-008-A1**
  * **Given** Module ARCH-008 holds a factory default calibration and Module ARCH-007 delivers a candidate calibration from an authorized update session
  * **When** the candidate has a valid CRC, valid signature, monotonic version and thresholds within the legal window (on <= 1000 lux, off >= 7000 lux, off-delay 5..300 s)
  * **Then** Module ARCH-008 sends `ConfigValidationResult` accepted to Module ARCH-007, sends `ActiveCalibration` to Module ARCH-002 and ARCH-003 via the RTE, and sends a `SecurityAuditEvent` to Module ARCH-010

#### Test Case: ITP-008-B (Tampered calibration fault injection)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies that malformed or malicious candidate calibrations cannot cross into active behavior.

* **Integration Scenario: ITS-008-B1**
  * **Given** Module ARCH-008 has an active valid calibration and Module ARCH-010 is listening for audit events
  * **When** Module ARCH-007 forwards a candidate with a bad CRC, a bad signature, a non-monotonic version, an on-threshold of 1500 lux, and a candidate payload with truncated length
  * **Then** Module ARCH-008 rejects each candidate, sends `ConfigValidationResult` rejected with the reason to Module ARCH-007, keeps `ActiveCalibration` unchanged for Module ARCH-002/ARCH-003, and sends a `SecurityAuditEvent` to Module ARCH-010 for each rejection

### Module Verification: ARCH-009 (Execution and Power Mode Supervisor)

**Parent System Components**: SYS-008

#### Test Case: ITP-009-A (Cyclic scheduling and concurrency with control modules)

**Technique**: Concurrency & Race Condition Testing
**Target View**: Process View
**Description**: Verifies 10 ms cyclic execution ordering and deadline supervision across ARCH-001, ARCH-002, ARCH-003, ARCH-004 and ARCH-009.

* **Integration Scenario: ITS-009-A1**
  * **Given** Module ARCH-009 schedules the 10 ms cyclic runnables for ARCH-001, ARCH-002, ARCH-003 and ARCH-004 under a 70% CPU load (illustrative)
  * **When** the OS tick fires repeatedly and a worst-case branch set executes while the deadline monitor and watchdog are enabled
  * **Then** each runnable completes in the defined order within its WCET budget, the handshake between ARCH-009 and the control modules meets the 10 ms activation period with no deadline miss, and watchdog refresh occurs only after all monitored runnables report completion

#### Test Case: ITP-009-B (Power and voltage fault injection across module boundaries)

**Technique**: Interface Fault Injection
**Target View**: Interface View + Process View
**Description**: Verifies power-mode and supply-voltage events from ARCH-009 to ARCH-003, ARCH-006 and ARCH-007.

* **Integration Scenario: ITS-009-B1**
  * **Given** Module ARCH-009 reports READY at 12 V and Module ARCH-003 is in LOW_BEAM
  * **When** supply drops to 8.5 V for 200 ms (illustrative under-voltage threshold 9 V), then power mode changes to sleep, then wakes to READY with dark ambient and AUTO switch
  * **Then** Module ARCH-009 sends `TimingPowerStatus` with under-voltage/reset and then not READY/sleep to Module ARCH-003 and a supervisory fault event to Module ARCH-006, Module ARCH-003 requests safe POSITION/OFF outputs without flash, and after wake the ready flag returns within 300 ms (illustrative) with all filters reset

### Module Verification: ARCH-010 (Security Event and Diagnostic Logger)

**Parent System Components**: [CROSS-CUTTING]

#### Test Case: ITP-010-A (Audit event ingestion contract)

**Technique**: Interface Contract Testing
**Target View**: Interface View
**Description**: Verifies the shared audit event contract from ARCH-006/007/008/009 into ARCH-010.

* **Integration Scenario: ITS-010-A1**
  * **Given** Module ARCH-010 is running with an empty bounded event queue and Modules ARCH-006, ARCH-007, ARCH-008 and ARCH-009 are connected
  * **When** each producer sends a `SecurityAuditEvent` with eventId, source, reason, timestamp and severity
  * **Then** Module ARCH-010 accepts each event within one task cycle (illustrative), returns updated `LogStatus` with entriesUsed and lastWriteResult, and does not block the producer when the queue is full (overflow counted instead)

#### Test Case: ITP-010-B (Audit event persistence data flow)

**Technique**: Data Flow Testing
**Target View**: Data Flow View
**Description**: Verifies the transformation from audit event to NvM ring-buffer record and status data.

* **Integration Scenario: ITS-010-B1**
  * **Given** Module ARCH-010 receives eight sequential audit events with distinct timestamps from Module ARCH-008
  * **When** the ring buffer is filled to capacity and two additional events arrive
  * **Then** Module ARCH-010 assigns increasing sequence numbers, computes CRC per record, overwrites the oldest records, reports overflowCount 2 in `LogStatus`, and each surviving NvM record returns the matching eventId, source, reason and timestamp on read-back

## Test Harness & Mocking Strategy

| Test Case | External Dependency | Mock/Stub Strategy | Rationale |
|-----------|--------------------|--------------------|-----------|
| ITP-001-A | Light switch LIN/CAN source | Stubbed Com/RTE frame generator | Deterministic frame timing and payload control |
| ITP-001-B | Light switch frame source | Fault-injecting stub with timeout and counter control | Reproduce timeouts and counter repeats deterministically |
| ITP-002-A | Rain/light sensor LIN frames | Scripted LIN frame replay stub | Exact illuminance sequences and timings |
| ITP-002-B | Rain/light sensor LIN frames | Fault-injecting LIN stub | Inject CRC, range, stuck and gap faults on demand |
| ITP-003-A | Switch, RLS, fault override, power status providers | RTE stub with controlled signal updates | Isolate state-machine input contracts |
| ITP-003-B | Concurrent event producers | Barrier-synchronized stub events in one cycle | Force deterministic race conditions |
| ITP-004-A | Lighting driver and cluster | CAN FD test stub plus E2E monitor | Verify command and telltale frames without hardware |
| ITP-004-B | Lighting driver and cluster | Fault-injecting CAN FD stub | Drop/corrupt feedback and acknowledgement |
| ITP-005-A | Lighting driver feedback | Scripted feedback frame stub | Control per-channel fault flags |
| ITP-005-B | Lighting driver feedback | Malformed-payload stub | Inject bad channel IDs, classes and stale timestamps |
| ITP-006-A | Fault event producers | Event injection stubs with timestamps | Verify aggregation and override contract |
| ITP-006-B | Fault event producers | Concurrent event scheduler stub | Force same-cycle races and ordering |
| ITP-007-A | Diagnostic tester and Dcm | UDS request/response stub harness | Control sessions and security access state |
| ITP-007-B | NvM and Dcm | In-memory NvM fake with CRC model | Verify data flow and persistence semantics |
| ITP-008-A | Calibration update source | Signed test certificate/package fixture | Provide valid signed calibration |
| ITP-008-B | Calibration update source | Tamper fixture generator | Produce bad CRC, signature, version and range cases |
| ITP-009-A | OS scheduler and watchdog | Target OS simulator plus instrumented task hooks | Measure ordering, WCET and watchdog refresh |
| ITP-009-B | Power supply and power-mode source | Programmable supply model and power-mode stub | Reproduce voltage steps and sleep/wake timing |
| ITP-010-A | Audit event producers | RTE event injection stub | Verify ingestion contract and non-blocking behavior |
| ITP-010-B | NvM ring buffer | In-memory NvM ring fake with CRC/read-back | Verify persistence transformation and overflow |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Architecture Modules (ARCH) | 10 (10 active, 0 deprecated) |
| Total Test Cases (ITP) | 20 |
| Total Scenarios (ITS) | 21 |
| Modules with >=1 ITP | 10 / 10 (100%) (active items only) |
| Test Cases with >=1 ITS | 20 / 20 (100%) |
| **Overall Coverage (ARCH->ITP)** | **100%** |

### Technique Distribution

| Technique | Test Cases | Percentage |
|-----------|-----------|------------|
| Interface Contract Testing | 7 | 35% |
| Data Flow Testing | 4 | 20% |
| Interface Fault Injection | 6 | 30% |
| Concurrency & Race Condition Testing | 3 | 15% |

## Uncovered Modules

None - full coverage achieved.
