# Acceptance Test Plan: Automatic Low-Beam Control (Auto Light Control)

**Feature Branch**: `002-auto-light-control`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/002-auto-light-control/v-model/requirements.md`

## Overview

This document defines the Acceptance Test Plan for Automatic Low-Beam Control. Every requirement in `requirements.md` has one or more Test Cases (ATP), and every Test Case has one or more executable User Scenarios (SCN) in BDD format (Given/When/Then). Tests are written for HIL or vehicle-level execution with the rain/light sensor, light switch, lighting driver, lamp loads and body CAN bus either real or simulated.

## ID Schema

- **Test Case**: `ATP-{NNN}-{X}` - where NNN matches the parent REQ, X is a letter suffix (A, B, C...)
- **Scenario**: `SCN-{NNN}-{X}{#}` - nested under the parent ATP, with numeric suffix (1, 2, 3...)
- Example: `SCN-001-A1` is Scenario 1 of Test Case A validating REQ-001.
- Category prefixes follow the requirement: `REQ-NF-NNN` maps to `ATP-NF-NNN-X` and `SCN-NF-NNN-X#`; `REQ-IF-NNN` maps to `ATP-IF-NNN-X` and `SCN-IF-NNN-X#`; `REQ-CN-NNN` maps to `ATP-CN-NNN-X` and `SCN-CN-NNN-X#`.

## Acceptance Tests

### Requirement Validation: REQ-001 (Automatic low-beam activation)

#### Test Case: ATP-001-A (Darkness activation in READY and AUTO within 300 ms)

**Description:** Verifies that a valid dark ambient-light report in READY with the light switch in AUTO commands low beam ON within the 300 ms illustrative target, including the lower threshold boundary.

* **User Scenario: SCN-001-A1**
  * **Given** the vehicle is in READY, the light switch is in AUTO, the rain/light sensor reports a valid ambient illuminance of 500 lux and the 100 ms ON debounce has elapsed
  * **When** the BCM receives the valid darkness condition and no fault is active
  * **Then** the BCM sends `BcmLampModeReq` with LOW_BEAM and POSITION requested to `SWC-LIGHT-BEAM` within 300 ms, DRL transitions to position mode, and the low-beam telltale is requested ON

* **User Scenario: SCN-001-A2**
  * **Given** the vehicle is in READY, the light switch is in AUTO and the last valid ambient illuminance is 1100 lux (bright state)
  * **When** the sensor reports 999 lux (at the darkness threshold boundary) continuously for 100 ms
  * **Then** the BCM treats the condition as darkness and commands LOW_BEAM within 300 ms of debounce completion

#### Test Case: ATP-001-B (No automatic activation outside READY or AUTO)

**Description:** Verifies that automatic activation is blocked when the vehicle is not READY or the switch is not in AUTO.

* **User Scenario: SCN-001-B1**
  * **Given** the light switch is in AUTO but the vehicle power mode is ACC (not READY), or the vehicle is READY with the light switch in OFF or POSITION
  * **When** the rain/light sensor reports a valid ambient illuminance of 100 lux for 1 s
  * **Then** the BCM does not issue an automatic LOW_BEAM request and the lamp outputs remain in the state defined by the power mode and manual switch position

### Requirement Validation: REQ-002 (Low-beam telltale indication)

#### Test Case: ATP-002-A (Telltale follows low-beam state)

**Description:** Verifies that the low-beam telltale request follows the commanded and confirmed low-beam state.

* **User Scenario: SCN-002-A1**
  * **Given** the vehicle is in READY and the lighting function is healthy
  * **When** low beam is commanded ON and `LampStateReport` confirms LOW_BEAM applied, then low beam is commanded OFF
  * **Then** the body CAN telltale frame requests the low-beam telltale ON within 300 ms of the ON command and OFF within 300 ms of the OFF command

#### Test Case: ATP-002-B (Telltale fault indication on lamp activation failure)

**Description:** Verifies that a requested-but-not-applied low beam causes fault indication instead of a false steady telltale.

* **User Scenario: SCN-002-B1**
  * **Given** the vehicle is in READY, AUTO and darkness, and low beam is commanded ON
  * **When** `SWC-LIGHT-BEAM` reports the low-beam channel as faulty and not applied
  * **Then** the telltale frame indicates a low-beam fault (flashing or fault state as defined by the variant) within 500 ms and the DTC is stored

### Requirement Validation: REQ-003 (DRL to position transition)

#### Test Case: ATP-003-A (DRL to POSITION transition and restore)

**Description:** Verifies coordinated DRL, position and low-beam output transitions.

* **User Scenario: SCN-003-A1**
  * **Given** the vehicle is in READY, the switch is in AUTO and the lamps are in DRL mode at 5000 lux ambient
  * **When** the ambient illuminance falls to 500 lux and low beam becomes active
  * **Then** DRL is switched off or dimmed per variant coding, position and tail lamps are commanded ON and LOW_BEAM is commanded ON within the same control cycle

* **User Scenario: SCN-003-A2**
  * **Given** the lamps are in LOW_BEAM plus POSITION mode and the vehicle remains in READY
  * **When** ambient illuminance rises to 20000 lux and the OFF delay expires
  * **Then** LOW_BEAM is switched OFF, position lamps remain ON while the switch is in AUTO and DRL is restored as the active exterior lighting mode

### Requirement Validation: REQ-004 (Debounce, hysteresis and tunnel logic)

#### Test Case: ATP-004-A (ON debounce and hysteresis)

**Description:** Verifies 100 ms ON debounce and hysteresis between 1000 lux and 7000 lux.

* **User Scenario: SCN-004-A1**
  * **Given** the vehicle is in READY, the switch is in AUTO and the lighting state is DRL
  * **When** ambient illuminance drops to 900 lux for only 60 ms and then returns to 1500 lux, and later drops to 900 lux continuously for more than 100 ms
  * **Then** the 60 ms drop does not activate low beam, the sustained drop activates low beam after the 100 ms debounce, and a subsequent rise to 5000 lux (between thresholds) leaves low beam ON

#### Test Case: ATP-004-B (OFF delay, tunnel bridging and threshold hold)

**Description:** Verifies tunnel bridge behavior and the UN R48 Annex 13 OFF delay window.

* **User Scenario: SCN-004-B1**
  * **Given** low beam is active and the vehicle is in READY with the switch in AUTO
  * **When** ambient illuminance spikes to 20000 lux for 1.5 s (tunnel exit lighting) and then falls back below 1000 lux
  * **Then** the tunnel bridge holds the LOW_BEAM state and no OFF command is issued during the spike

* **User Scenario: SCN-004-B2**
  * **Given** low beam is active with the configured OFF delay set to 10 s (illustrative, inside the 5 s to 300 s UN R48 window)
  * **When** ambient illuminance rises to 20000 lux and stays bright
  * **Then** low beam remains ON before the delayed OFF point, is switched OFF no earlier than 5 s and no later than 300 s after the brightness condition, and no OFF command is issued while the measured illuminance later falls back between 1000 lux and 7000 lux

### Requirement Validation: REQ-005 (Ambient light sensor fault handling)

#### Test Case: ATP-005-A (Invalid, short or open sensor signal)

**Description:** Verifies degraded manual fallback and DTC storage for an invalid, shorted or open ambient-light sensor.

* **User Scenario: SCN-005-A1**
  * **Given** the vehicle is in READY, the switch is in AUTO and low beam is active
  * **When** the rain/light sensor LIN frame reports an invalid status, range error or 0xFFFF sentinel, or the BCM detects an electrical short/open of the sensor line
  * **Then** within 500 ms the lighting state enters FAULT, LOW_BEAM is switched OFF, POSITION lamps remain ON, the telltale fault indication is requested and DTC B1A00 (illustrative) is stored

#### Test Case: ATP-005-B (Implausible stuck or stepping sensor value)

**Description:** Verifies plausibility-based detection of frozen or jumping ambient light values.

* **User Scenario: SCN-005-B1**
  * **Given** the vehicle is in READY, the switch is in AUTO and the ambient light signal has been valid
  * **When** the reported illuminance stays exactly unchanged for longer than the configured stuck threshold while other light-dependent signals change, or steps by more than 100000 lux between two 20 ms frames (illustrative)
  * **Then** the signal is classified as implausible, the function enters FAULT with manual fallback (POSITION only), and DTC B1A00 (illustrative) is stored

### Requirement Validation: REQ-006 (Communication loss handling)

#### Test Case: ATP-006-A (Sensor, driver or body CAN communication loss)

**Description:** Verifies timeout detection and manual fallback for each communication path.

* **User Scenario: SCN-006-A1**
  * **Given** the vehicle is in READY, the switch is in AUTO and low beam is active
  * **When** rain/light sensor LIN frames stop for more than 60 ms, or `LampStateReport` / lamp command frames are lost for more than 100 ms, or switch frames are lost for more than 50 ms (all illustrative)
  * **Then** the BCM detects the loss within the configured timeout, enters FAULT, defaults to manual lighting (LOW_BEAM OFF and POSITION ON while the switch remains in AUTO), and stores the corresponding DTC B1A01, B1A02 or U0100 (illustrative)

#### Test Case: ATP-006-B (Manual LOW_BEAM remains available on path loss)

**Description:** Verifies that manual low beam stays available when the automatic channel is degraded and the switch is moved to LOW_BEAM.

* **User Scenario: SCN-006-B1**
  * **Given** the rain/light sensor LIN path has failed and the lighting state is FAULT with the switch in AUTO
  * **When** the driver moves the light switch to LOW_BEAM while the BCM-to-driver command path remains operational
  * **Then** the BCM commands LOW_BEAM through the manual path within 300 ms and the telltale turns ON, while the sensor DTC remains stored

### Requirement Validation: REQ-007 (Lighting driver fault handling)

#### Test Case: ATP-007-A (Open-load/overcurrent retry limit and de-energize)

**Description:** Verifies bounded retries and channel shutdown on driver load faults.

* **User Scenario: SCN-007-A1**
  * **Given** low beam is active and the left low-beam channel is powered
  * **When** `SWC-LIGHT-BEAM` reports an open load or overcurrent fault on the left low-beam channel
  * **Then** the BCM retries the channel at most 3 times with a 1 s cooldown (illustrative), de-energizes the left low-beam channel after the final failed retry, stores DTC B1A10 (illustrative), requests telltale fault indication and keeps the right low-beam and position channels operating

#### Test Case: ATP-007-B (Overtemperature or internal driver fault with limp-home)

**Description:** Verifies limp-home and thermal protection on driver faults.

* **User Scenario: SCN-007-B1**
  * **Given** low beam is active and the lighting driver temperature rises above its derating/shutdown threshold, or the driver reports an internal fault
  * **When** `SWC-LIGHT-BEAM` reports overtemperature or internal driver fault and shuts down the affected output
  * **Then** the BCM stores DTC B1A1E (illustrative), requests telltale fault indication, does not retry while overtemperature persists, and keeps unaffected position and DRL functions available per limp-home rules

### Requirement Validation: REQ-008 (Fault state and recovery)

#### Test Case: ATP-008-A (FAULT entry, heal time and recovery)

**Description:** Verifies that recovery to automatic operation requires a stable fault-free heal period.

* **User Scenario: SCN-008-A1**
  * **Given** the lighting state is FAULT due to a sensor invalid condition
  * **When** valid sensor frames are received again for 5 s (illustrative) and the lighting driver reports no active fault
  * **Then** the state machine leaves FAULT, resumes automatic evaluation with reset debounce timers, and does not recover when valid frames are present for only 4 s

#### Test Case: ATP-008-B (DTC latched across power cycle)

**Description:** Verifies DTC persistence and latched behavior.

* **User Scenario: SCN-008-B1**
  * **Given** a sensor DTC has been stored with an active or previously active status byte
  * **When** the vehicle power is cycled (KL15 OFF then ON) and the fault is no longer present
  * **Then** the DTC remains readable with UDS service 0x19 after the power cycle and is only removed by an authorized UDS service 0x14 clear or by the configured aging policy

### Requirement Validation: REQ-009 (Manual switch priority and semantics)

#### Test Case: ATP-009-A (Manual switch priority over AUTO)

**Description:** Verifies manual command precedence.

* **User Scenario: SCN-009-A1**
  * **Given** the vehicle is in READY, the switch is in AUTO and low beam is active due to darkness
  * **When** the driver moves the switch to OFF, then to POSITION, then to LOW_BEAM, and finally to AUTO while ambient light is bright
  * **Then** each manual position takes effect within 300 ms, OFF extinguishes low beam and position lamps, LOW_BEAM keeps low beam ON independently of ambient light, and returning to AUTO with bright ambient light switches low beam OFF

#### Test Case: ATP-009-B (AUTO fallback position-only and high-beam independence)

**Description:** Verifies fallback semantics and non-interference with high beam.

* **User Scenario: SCN-009-B1**
  * **Given** the vehicle is in READY, the switch is in AUTO and an active auto-light fault keeps the lighting state in FAULT
  * **When** the driver issues a high-beam/flash request and later returns the switch to AUTO after fault healing
  * **Then** the high-beam function is not blocked by the auto-light FAULT state, the outputs remain POSITION only until the fault heals, and automatic low beam resumes after healing

### Requirement Validation: REQ-010 (Power mode and low-voltage behavior)

#### Test Case: ATP-010-A (Power mode transitions and sleep/wake)

**Description:** Verifies timer reset, no unintended flash and ready time across power modes.

* **User Scenario: SCN-010-A1**
  * **Given** automatic low beam is active in READY
  * **When** the power mode changes to ACC/OFF and back to READY with the switch still in AUTO and darkness present
  * **Then** lamp outputs turn OFF in the non-READY mode, no low-beam flash occurs during the transition, the debounce/hysteresis/tunnel timers restart from zero, and low beam is commanded again within 300 ms of READY plus the debounce time when darkness is valid

#### Test Case: ATP-010-B (Supply voltage below 9 V)

**Description:** Verifies low-voltage behavior at the ISO 16750-2 code C lower boundary.

* **User Scenario: SCN-010-B1**
  * **Given** the vehicle is in READY, AUTO and low beam is active at 12 V supply
  * **When** supply voltage drops to 8.5 V for 200 ms and returns to 12 V
  * **Then** the function performs an orderly output off/reset without lamp flicker or spurious activation, does not store a false sensor or driver DTC, and recovers to normal automatic evaluation after voltage returns above 9 V and timers elapse

### Requirement Validation: REQ-011 (Lamp failure detection and telltale)

#### Test Case: ATP-011-A (Low-beam lamp failure detection, DTC and limp-home)

**Description:** Verifies detection and reporting of low-beam bulb/LED failure.

* **User Scenario: SCN-011-A1**
  * **Given** the vehicle is in READY, AUTO and darkness with low beam commanded ON
  * **When** the left low-beam LED string fails open (or a bulb fails) while the position and right low-beam channels remain healthy
  * **Then** `SWC-LIGHT-BEAM` reports the channel failure within 500 ms (illustrative), the BCM stores DTC B1A10 (illustrative), tells the driver via the telltale fault indication, and keeps the right low beam and position lamps operating

#### Test Case: ATP-011-B (DRL and position channel failure)

**Description:** Verifies failure detection on the other exterior lighting channels.

* **User Scenario: SCN-011-B1**
  * **Given** the vehicle is in READY with position lamps and DRL active
  * **When** the DRL or position channel fails open or shorted
  * **Then** the driver reports the faulty channel within 500 ms (illustrative), the BCM stores the corresponding DTC (B1A12 or B1A13, illustrative), activates telltale fault indication and keeps the low-beam function available

### Requirement Validation: REQ-012 (UDS DTC storage and lifecycle)

#### Test Case: ATP-012-A (DTC snapshot, persistence and UDS access)

**Description:** Verifies DTC data, freeze-frame, persistence and UDS services 0x19, 0x14 and 0x22.

* **User Scenario: SCN-012-A1**
  * **Given** a lighting fault has occurred with known ambient lux, switch state, power mode and channel data
  * **When** a diagnostic tester reads DTCs with UDS 0x19, reads the lighting status DID with UDS 0x22, clears DTCs with UDS 0x14 in the required session/security level, and the BCM is power-cycled before and after clearing
  * **Then** the DTC, status byte and freeze-frame are returned correctly, persist across a power cycle, clear only after an authorized 0x14 request, and the 0x22 DID returns the live auto-light status fields

#### Test Case: ATP-012-B (DTC aging and healing counters)

**Description:** Verifies status-byte transitions for healing and aging.

* **User Scenario: SCN-012-B1**
  * **Given** a stored lighting DTC is passive and the fault has not recurred
  * **When** the configured number of fault-free operation cycles is completed
  * **Then** the DTC status byte transitions from healed/pending to aged as configured, the DTC remains readable with history status until cleared, and an active fault resets the aging counter

### Requirement Validation: REQ-013 (Configuration, calibration and OTA integrity)

#### Test Case: ATP-013-A (Signed calibration validation and tamper fallback)

**Description:** Verifies integrity validation, default fallback and audit logging for calibration/OTA data.

* **User Scenario: SCN-013-A1**
  * **Given** the BCM holds a valid signed calibration (thresholds, tunnel time, debounce, channel map) and a tester or OTA client provides a modified calibration block
  * **When** the calibration block has a valid signature and passes CRC, and separately when a tampered block (bad CRC or signature, or threshold outside the legal window) is supplied
  * **Then** the valid block is activated and versioned, the tampered block is rejected, the factory default calibration remains active, a security/audit event is logged, and no threshold outside the UN R48 Annex 13 limits can become active

### Requirement Validation: REQ-NF-001 (End-to-end latency budget)

#### Test Case: ATP-NF-001-A (Latency at p99 under load)

**Description:** Verifies the 300 ms end-to-end latency budget under defined CPU load.

* **User Scenario: SCN-NF-001-A1**
  * **Given** the BCM is running at 70% CPU load with background tasks active, the vehicle is in READY, the switch is in AUTO and the lighting driver is healthy
  * **When** 200 darkness transitions are injected with random phase relative to the 10 ms task and 20 ms LIN frames
  * **Then** the 99th percentile ambient-light-to-low-beam-command latency is <= 300 ms, the OFF command is issued <= 100 ms after the OFF delay expires, and no activation exceeds the UN R48 2 s limit

### Requirement Validation: REQ-NF-002 (Determinism and resource bounds)

#### Test Case: ATP-NF-002-A (WCET, stack and allocation analysis)

**Description:** Verifies execution-time, stack and memory-allocation constraints.

* **User Scenario: SCN-NF-002-A1**
  * **Given** the release build of the lighting software is instrumented on the target BCM microcontroller
  * **When** the worst-case branches of the 10 ms cyclic lighting task are executed for 10000 cycles and the map/stack analysis reports are reviewed
  * **Then** measured WCET is <= 5 ms, stack usage is <= 4 KiB, no dynamic allocation occurs after initialization, CPU contribution is <= 30% and static analysis confirms MISRA C:2012 compliance or approved deviations

### Requirement Validation: REQ-NF-003 (Safety mechanisms and freedom from interference)

#### Test Case: ATP-NF-003-A (Safety mechanism fault injection)

**Description:** Verifies E2E, watchdog, integrity checks and partitioning under fault injection.

* **User Scenario: SCN-NF-003-A1**
  * **Given** the BCM software with the lighting task, watchdog and E2E supervision enabled
  * **When** corrupted E2E counters/CRCs are injected on sensor and lamp frames, a program-flow stall is induced in the lighting task, and a QM task is made to corrupt adjacent RAM in a fault-injection test build
  * **Then** corrupted frames are rejected, the watchdog or program-flow monitor resets or safely degrades the lighting output, and a QM memory fault does not change the low-beam command outside the safe fallback state

### Requirement Validation: REQ-NF-004 (Cybersecurity controls)

#### Test Case: ATP-NF-004-A (Spoofed or replayed frames and unauthorized diagnostics)

**Description:** Verifies E2E freshness, plausibility and diagnostic access control.

* **User Scenario: SCN-NF-004-A1**
  * **Given** an attacker can transmit on the LIN sensor bus or body CAN bus and can send UDS requests
  * **When** replayed sensor frames with old counters are injected, a spoofed frame claims darkness while plausibility and freshness fail, and an unauthenticated tester attempts a calibration write or DTC clear
  * **Then** replayed/spoofed frames are rejected, no unintended low beam activation persists beyond the plausibility hold time, the diagnostic write/clear is rejected with a negative response, and a security event is logged

### Requirement Validation: REQ-IF-001 (Light switch interface)

#### Test Case: ATP-IF-001-A (Switch frame decoding, validity and timeout)

**Description:** Verifies the switch input contract.

* **User Scenario: SCN-IF-001-A1**
  * **Given** the BCM is in READY and receives `LightSwitchSts` frames on the body bus with 20 ms period (illustrative)
  * **When** valid frames cycle through OFF, AUTO, POSITION and LOW_BEAM, and then frames are stopped for more than 50 ms (illustrative) or a CRC/counter error is injected
  * **Then** each valid position is decoded and published within 20 ms, and missing/corrupt frames trigger the switch fault path and DTC handling

### Requirement Validation: REQ-IF-002 (Rain/light sensor interface)

#### Test Case: ATP-IF-002-A (Sensor frame fields, range, CRC and timeout)

**Description:** Verifies the RLS LIN interface contract.

* **User Scenario: SCN-IF-002-A1**
  * **Given** the BCM receives LIN frames from the rain/light sensor at 20 ms period (illustrative)
  * **When** valid frames report 0 lux, 1000 lux, 7000 lux and 200000 lux, followed by a CRC error, a 0xFFFF invalid sentinel, a rolling-counter repeat and a 60 ms frame gap (illustrative)
  * **Then** valid values are accepted with 1 lux resolution, CRC/counter/range/status violations are rejected with a sensor fault input, and the 60 ms timeout triggers DTC B1A01 (illustrative)

### Requirement Validation: REQ-IF-003 (BCM-to-lighting-driver interface)

#### Test Case: ATP-IF-003-A (Lamp mode request, feedback and E2E timeout)

**Description:** Verifies the SWC-BCM-LIGHT to SWC-LIGHT-BEAM interface contract.

* **User Scenario: SCN-IF-003-A1**
  * **Given** the BCM and lighting driver are running with E2E protection enabled on `BcmLampModeReq`, `BcmAutoLightReq`, `LampStateReport` and `LampChFeedback`
  * **When** the BCM requests LOW_BEAM plus POSITION, the driver applies the outputs and returns feedback, and then corrupted E2E frames or a 100 ms feedback gap are injected
  * **Then** valid requests are applied and feedback arrives within 20 ms cycles, corrupted frames are discarded by E2E, and the 100 ms timeout causes the driver to fail safe (lights off/hold per state machine) and the BCM to store DTC B1A02 (illustrative)

### Requirement Validation: REQ-IF-004 (Body CAN and diagnostic interface)

#### Test Case: ATP-IF-004-A (Telltale frame, UDS DTC/DID and signal definitions)

**Description:** Verifies the body CAN FD telltale/status frame and UDS diagnostic contract.

* **User Scenario: SCN-IF-004-A1**
  * **Given** the BCM is on the body CAN FD bus with a diagnostic tester connected
  * **When** low beam is toggled and the telltale/status frame is observed, the tester reads the lighting DTC and status DID with UDS 0x19 and 0x22, and the cluster acknowledgement is suppressed for 200 ms (illustrative)
  * **Then** the telltale/status frame updates within 20 ms cycles, UDS responses use ISO 14229-1 services with the expected DID/DTC data, the missing acknowledgement is detected within 200 ms and logged, and DBC/ARXML/ODX definitions match the observed signals

### Requirement Validation: REQ-CN-001 (Regulatory conformity)

#### Test Case: ATP-CN-001-A (UN R48 Annex 13, UN R121 and UN R10 conformity)

**Description:** Verifies regulatory timing, telltale and EMC conformity by test and inspection.

* **User Scenario: SCN-CN-001-A1**
  * **Given** a vehicle or HIL configuration with the production lighting software and calibrated parameters
  * **When** ambient illuminance is lowered below 1000 lux and raised above 7000 lux while the dipped-beam timing, telltale behavior and EMC test results are recorded
  * **Then** low beam switches ON within 2 s (and within the 300 ms internal target), switches OFF between 5 s and 300 s after exceeding 7000 lux, the telltale complies with UN R121, and EMC results comply with UN R10

### Requirement Validation: REQ-CN-002 (Platform and environmental envelope)

#### Test Case: ATP-CN-002-A (Platform, network, voltage, temperature and EMC envelope)

**Description:** Verifies the AUTOSAR Classic, network, electrical, climatic and EMC constraints by inspection and test evidence.

* **User Scenario: SCN-CN-002-A1**
  * **Given** the software architecture description, network database and environmental qualification test reports
  * **When** the architecture is inspected against the AUTOSAR Classic SWC allocation and the ECU is tested over 9 V to 16 V, -40 degC to +85 degC (illustrative class) and UN R10 EMC
  * **Then** `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM` are allocated as specified, LIN 2.2A and CAN FD interfaces match the network database, all supply and temperature tests pass with functional status recorded, and EMC results comply

### Requirement Validation: REQ-CN-003 (Functional-safety process allocation)

#### Test Case: ATP-CN-003-A (ISO 26262 ASIL A and SOTIF evidence)

**Description:** Verifies safety-plan, HARA, safety-case and SOTIF evidence by inspection.

* **User Scenario: SCN-CN-003-A1**
  * **Given** the feature safety plan, HARA extract, safety goals, technical safety concept and SOTIF analysis
  * **When** the assessor reviews the ASIL A (illustrative) / QM allocation, safety mechanisms and verification evidence
  * **Then** the safety goals and ASIL allocation are traceable to HAZ-001 to HAZ-017 and their mitigations, the safety mechanisms are verified per ISO 26262-6/-9, and SOTIF limitations (tunnel, glare, sensor degradation) have defined handling and validation evidence

### Requirement Validation: REQ-CN-004 (Security and software-update lifecycle)

#### Test Case: ATP-CN-004-A (ISO/SAE 21434, UN R155 and R156 evidence)

**Description:** Verifies cybersecurity and software-update lifecycle evidence by inspection.

* **User Scenario: SCN-CN-004-A1**
  * **Given** the TARA, cybersecurity requirements, secure update process description and post-development monitoring plan
  * **When** the assessor reviews the evidence against ISO/SAE 21434, UN R155 and UN R156 / ISO 24089
  * **Then** the attack surface and threats are analyzed, cybersecurity controls trace to test evidence, calibration/OTA packages are signed and rollback-protected, security events are logged and monitored, and no open item violates a safety goal

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Requirements (REQ) | 25 (25 active, 0 deprecated) |
| Total Test Cases (ATP) | 36 (36 active, 0 deprecated, 0 suspect) |
| Total Scenarios (SCN) | 39 |
| Active Requirements with ≥1 ATP | 25 / 25 (100%) |
| Test Cases with ≥1 SCN | 36 / 36 (100%) |
| **Overall Coverage** | **100%** (active items only) |

## Uncovered Requirements

None - full coverage achieved.
