# Acceptance Test Plan: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/requirements.md`

## Overview

This document defines the Acceptance Test Plan for the Power Window Anti-Pinch and One-Touch Control feature. Every requirement in `requirements.md` has one or more Test Cases (ATP), and every Test Case has one or more executable User Scenarios (SCN) in BDD format (Given/When/Then). Scenarios are written against the door-module bench/HIL setup (motor rig with programmable obstacle, Hall/current capture, LIN master simulator, programmable power supply, and UDS tester) and reference the upstream body scenario block `SCN-BODY-WIN-001..005` where applicable. Numeric pass thresholds are *(illustrative)* and must be confirmed against the OEM specification and the regulatory test procedures for FMVSS No. 118 and UNECE R21.

## ID Schema

- **Test Case**: `ATP-{NNN}-{X}` - where NNN matches the parent REQ base key (for example `001`, `NF-001`, `IF-001`, `CN-001`), X is a letter suffix (A, B, C...)
- **Scenario**: `SCN-{NNN}-{X}{#}` - nested under the parent ATP, with numeric suffix (1, 2, 3...)
- Upstream: `SCN-BODY-WIN-001..005` remain owned by the window-control function page; this plan links to them at requirement level.

## Acceptance Tests

### Requirement Validation: REQ-001 (Manual Window Motion Control)

#### Test Case: ATP-001-A (Manual Up and Down Tracking with Stop on Release)

**Description:** Validates that manual switch or LIN manual commands drive the window in the requested direction, stop within the timing budget on release, and stop at learned end stops.

* **User Scenario: SCN-001-A1**
  * **Given** the door module is in READY state with valid normalization and supply at 12.0 V
  * **When** the driver presses the window-down switch and releases it mid-travel
  * **Then** the window moves down only while the switch is held and the motor de-energizes within 50 ms *(illustrative)* of release

* **User Scenario: SCN-001-A2**
  * **Given** the door module is in READY state at 12.0 V and the window is 20 mm below the fully closed end stop
  * **When** the driver commands manual up and holds the switch
  * **Then** the motor stops at the learned upper end stop, position updates to 100 percent closed, and drive current is removed without stalling the regulator

#### Test Case: ATP-001-B (Switch Debounce and Stuck-Switch Rejection)

**Description:** Validates debounce of short contact bounce and handling of a stuck switch input.

* **User Scenario: SCN-001-B1**
  * **Given** the window switch input is active-low with the door module in READY state
  * **When** a 5 ms contact-bounce glitch occurs on the switch line
  * **Then** the debounce filter rejects the glitch and no motor drive starts

---

### Requirement Validation: REQ-002 (One-Touch Auto-Up)

#### Test Case: ATP-002-A (One-Touch Auto-Up to Fully Closed with Anti-Pinch Active)

**Description:** Validates that a qualified short switch pulse or LIN auto-up command closes the window fully while anti-pinch supervision remains active.

* **User Scenario: SCN-002-A1**
  * **Given** the door module is in READY state, normalization is valid, voltage is 12.5 V, and the window is fully open
  * **When** the driver gives one short up-switch pulse of 80 ms
  * **Then** the window travels upward to the closed end stop without further switch input and anti-pinch monitoring is reported active throughout the closing travel

#### Test Case: ATP-002-B (Auto-Up Inhibited When Normalization Invalid)

**Description:** Validates fail-safe gating of auto-up when position normalization is invalid.

* **User Scenario: SCN-002-B1**
  * **Given** the door module has just woken from a battery disconnect and the normalization-valid flag is false
  * **When** the driver gives a short auto-up switch pulse
  * **Then** auto-up does not start and the module reports normalization-required status while allowing manual up only while the switch is continuously held

---

### Requirement Validation: REQ-003 (One-Touch Auto-Down)

#### Test Case: ATP-003-A (Auto-Down Completion and Interruption)

**Description:** Validates auto-down to the lower end stop and stop-on-second-actuation behavior.

* **User Scenario: SCN-003-A1**
  * **Given** the door module is in READY state and the window is fully closed
  * **When** the driver gives one short down-switch pulse of 80 ms
  * **Then** the window drives down to the fully open end stop and stops without holding the switch

* **User Scenario: SCN-003-A2**
  * **Given** auto-down is in progress from the closed position
  * **When** the driver presses the down switch again at 40 percent open
  * **Then** the motor de-energizes within 50 ms *(illustrative)* and the window remains stopped at the current position

#### Test Case: ATP-003-B (Auto-Down with Invalid Normalization Available)

**Description:** Validates that auto-down remains available when the window position is not normalized, while auto-up stays inhibited.

* **User Scenario: SCN-003-B1**
  * **Given** the door module is in READY state with normalization invalid
  * **When** the driver gives a short auto-down pulse
  * **Then** the window moves down to the lower end stop, learns the lower reference for normalization progress, and auto-up remains inhibited until a full learn cycle completes

---

### Requirement Validation: REQ-004 (Obstacle Detection and Reversal)

#### Test Case: ATP-004-A (Obstacle Reversal Within Force and Timing Limits)

**Description:** Validates obstruction detection and reversal during auto-up, manual up, and global close within the illustrated force and timing limits.

* **User Scenario: SCN-004-A1**
  * **Given** the window is closing in auto-up at 12.0 V with anti-pinch active and a calibrated compliant obstacle is placed in the pinch zone
  * **When** the obstacle resists window travel so that Hall speed drops and current ripple rises above the qualified threshold
  * **Then** the door module stops the motor and applies reverse drive within 50 ms *(illustrative)* of qualified detection, the squeezing force stays below 100 N *(illustrative regulatory target)*, and the window opens to the regulatory release position

* **User Scenario: SCN-004-A2**
  * **Given** the window is closing under a BCM global-close request and a soft obstacle is placed at mid-travel
  * **When** the obstacle is encountered during closing
  * **Then** the door module reverses the window and reports the global-close failure status over LIN

#### Test Case: ATP-004-B (No False Reversal at Cold Seal and Low Supply Boundary)

**Description:** Validates that a normal cold/stiff seal and low supply voltage within the operating range do not trigger false reversal.

* **User Scenario: SCN-004-B1**
  * **Given** the door is soaked at -20 C *(illustrative)* with a new stiff seal and supply is 9.5 V *(illustrative)*
  * **When** the door module runs an auto-up closing cycle with no obstacle present
  * **Then** the window closes fully without reversal, no anti-pinch DTC is stored, and the measured peak current stays within the temperature/voltage-compensated learned envelope

---

### Requirement Validation: REQ-005 (Pinch Zone and Blanking)

#### Test Case: ATP-005-A (Pinch Zone Boundaries and Start-Up Blanking)

**Description:** Validates that anti-pinch is active inside the calibrated pinch zone, masked in the bounded start-up blanking window, and that blanking does not suppress regulated test-rod detection.

* **User Scenario: SCN-005-A1**
  * **Given** normalized travel is 0-400 mm *(illustrative)* with the closed end stop at 400 mm and the pinch zone configured from 4 mm to 200 mm below the closed end stop
  * **When** the window closes with an obstacle at 100 mm below closed and at a regulated test-rod position near the top seal
  * **Then** the obstacle is detected and reversed in both cases, and no reversal is triggered by the mechanical end-stop signature in the last 4 mm when no obstacle is present

#### Test Case: ATP-005-B (Rejection of Out-of-Bounds Calibration)

**Description:** Validates that pinch-zone parameters outside the validated envelope are rejected at initialization.

* **User Scenario: SCN-005-B1**
  * **Given** the stored calibration record has a pinch-zone lower boundary greater than the upper boundary
  * **When** the door module initializes
  * **Then** the calibration is rejected as invalid, auto-up is disabled, and a calibration-corruption DTC is stored

---

### Requirement Validation: REQ-006 (Position Tracking, Normalization, and Persistence)

#### Test Case: ATP-006-A (End-Stop Learning and NVM Persistence)

**Description:** Validates Hall-pulse position tracking, end-stop normalization, and NVM persistence across power cycles.

* **User Scenario: SCN-006-A1**
  * **Given** the door module has invalid normalization and the window is between end stops
  * **When** the driver performs a full manual close to the upper end stop followed by a full manual open to the lower end stop within the learning timeout
  * **Then** the module learns both end stops, sets normalization valid, stores the CRC-protected record in NVM, and enables auto-up

#### Test Case: ATP-006-B (Power Loss and Corrupted Normalization Disable Auto-Up)

**Description:** Validates fail-safe behavior after power loss or NVM corruption.

* **User Scenario: SCN-006-B1**
  * **Given** the module had valid normalization and the battery is disconnected for 1 minute, then reconnected
  * **When** the door module boots and a short auto-up pulse is given
  * **Then** the module reads the persisted record, validates its CRC and validity flag, and if valid resumes READY with position restored; if the record is corrupted it marks normalization invalid, disables auto-up, and stores a calibration-corruption DTC

---

### Requirement Validation: REQ-007 (Thermal Protection)

#### Test Case: ATP-007-A (Thermal Derating, Inhibit, and Hysteresis Recovery)

**Description:** Validates thermal-model accumulation, drive inhibit at the limit threshold, DTC storage, and automatic recovery after cooling.

* **User Scenario: SCN-007-A1**
  * **Given** the door module is at 25 C ambient *(illustrative)* and the thermal model starts at zero energy
  * **When** repeated stall/close cycles drive the thermal model above the warning threshold and then above the limit threshold
  * **Then** the module derates drive at the warning threshold, inhibits motor drive at the limit threshold, stores a thermal-protection DTC, and restores operation only after the thermal model falls below the recovery threshold with hysteresis

---

### Requirement Validation: REQ-008 (Child Lock)

#### Test Case: ATP-008-A (Child Lock Inhibits Rear Local Switches)

**Description:** Validates child-lock state handling for rear local switches while preserving front and authorized global-close operation.

* **User Scenario: SCN-008-A1**
  * **Given** the BCM has set child lock active for the rear door modules over LIN and the door module is in READY state
  * **When** a rear passenger presses the rear local up or down switch
  * **Then** the window does not move, the status frame reports child lock active, and a subsequent front-window switch or authorized BCM global-close request still operates with anti-pinch active

---

### Requirement Validation: REQ-009 (Motor Stall Detection)

#### Test Case: ATP-009-A (Stall Detection and Safe Shutdown)

**Description:** Validates detection of a stalled motor and shutdown within the timing budget with DTC and degraded mode.

* **User Scenario: SCN-009-A1**
  * **Given** the window is closing in auto-up and the regulator is mechanically blocked so the motor cannot turn
  * **When** drive current remains above the stall threshold and no qualified Hall edges occur for 100 ms *(illustrative)*
  * **Then** the door module de-energizes the motor within 50 ms *(illustrative)* of stall qualification, stores a motor-stall DTC, and reports DEGRADED with auto-up inhibited

---

### Requirement Validation: REQ-010 (Fault Detection, Degraded Mode, and DTCs)

#### Test Case: ATP-010-A (Hall Sensor Loss Degraded Behavior and DTC)

**Description:** Validates Hall-sensor loss detection, safe degraded behavior, and DTC storage.

* **User Scenario: SCN-010-A1**
  * **Given** the door module is in READY state with valid normalization
  * **When** the Hall sensor signal is open-circuited during a closing cycle
  * **Then** the module de-energizes the motor, inhibits auto-up and global close, stores a Hall-sensor-loss DTC, and permits manual closing only while the switch is continuously held under the defined degraded rule

#### Test Case: ATP-010-B (Fault Matrix: LIN Loss, Voltage Drop, and MOSFET Short)

**Description:** Validates detection, degradation, and DTC mapping for LIN loss, supply voltage drop, and MOSFET/H-bridge short fault injection.

* **User Scenario: SCN-010-B1**
  * **Given** the door module is operating with valid normalization and a LIN master simulator is connected
  * **When** each fault is injected in turn: LIN frames stop for 300 ms *(illustrative)*, supply drops to 6 V *(illustrative)*, and the H-bridge MOSFET-short diagnostic input is asserted
  * **Then** each fault is debounced and stored as its own DTC, the motor is de-energized for the MOSFET short and supply drop, auto-up is inhibited, and the LIN status frame reports the corresponding fault flag whenever LIN is available

---

### Requirement Validation: REQ-011 (LIN Communication and Timeout)

#### Test Case: ATP-011-A (LIN Command/Status Exchange)

**Description:** Validates LIN command decoding, status publishing, and invalid-frame rejection.

* **User Scenario: SCN-011-A1**
  * **Given** the door module is awake and the BCM LIN master simulator schedules a 10 ms command frame and 20 ms window status frame *(illustrative)*
  * **When** the BCM sends a valid auto-up command and then a frame with an invalid checksum
  * **Then** the module accepts the valid command, publishes position/state/fault flags in the status frame, and ignores the invalid-checksum frame without state change

#### Test Case: ATP-011-B (LIN Timeout Safe Stop)

**Description:** Validates safe stop and timeout fault reporting when LIN communication is lost during active motion.

* **User Scenario: SCN-011-B1**
  * **Given** a LIN-commanded global close is in progress
  * **When** valid LIN command/status frames cease for 300 ms *(illustrative)*
  * **Then** the door module de-energizes the motor, inhibits LIN auto-up and global close, stores a LIN-communication-loss DTC, and continues to allow local switch manual control

---

### Requirement Validation: REQ-012 (Supply Voltage Monitoring)

#### Test Case: ATP-012-A (Undervoltage Inhibit and Hysteresis Recovery)

**Description:** Validates undervoltage detection, automatic-closing inhibit, DTC storage, and hysteresis recovery.

* **User Scenario: SCN-012-A1**
  * **Given** the door module is in READY state at 12.0 V
  * **When** the supply falls to 8.5 V *(illustrative below the 9 V operating minimum)* and later recovers to 10.0 V
  * **Then** motor drive and automatic closing are inhibited while below the threshold, an under-voltage DTC is stored, and operation resumes only after recovery above the hysteresis threshold with normalization still valid

#### Test Case: ATP-012-B (Overvoltage and Brownout Re-Initialization)

**Description:** Validates overvoltage inhibit and brownout reset behavior requiring re-normalization.

* **User Scenario: SCN-012-B1**
  * **Given** the door module is awake with an active window motion and valid normalization
  * **When** the supply rises to 17.5 V *(illustrative above the 16 V operating maximum)* and a separate test applies a brownout reset below the MCU reset threshold during motor drive
  * **Then** the overvoltage case inhibits drive and stores an over-voltage DTC, and the brownout case leaves the H-bridge de-energized, invalidates normalization, and disables auto-up until re-learned

---

### Requirement Validation: REQ-013 (Sleep, Wake, and NVM Retention)

#### Test Case: ATP-013-A (Low-Power Sleep, Wake, and Retention)

**Description:** Validates sleep entry after inactivity, wake sources, and retention of position/calibration/DTC data.

* **User Scenario: SCN-013-A1**
  * **Given** the door module is in READY state with no switch activity and LIN bus idle
  * **When** 5 s *(illustrative)* elapse with no LIN or switch activity, followed by a LIN wake-up frame and then a local switch press after a second sleep
  * **Then** the module enters STANDBY, meets the quoted low-power current target *(illustrative)*, wakes within the specified wake time on each source, restores position and calibration from NVM, and keeps DTC memory intact

---

### Requirement Validation: REQ-014 (Global Close with Anti-Pinch)

#### Test Case: ATP-014-A (Global Close Completes or Reverses on Obstacle)

**Description:** Validates BCM-requested global close under normal and obstacle conditions.

* **User Scenario: SCN-014-A1**
  * **Given** the door module is in READY state, normalization is valid, and the BCM sends a global-close request over LIN
  * **When** the window closes unobstructed in one case and encounters an obstacle in the pinch zone in a second case
  * **Then** the unobstructed case closes fully and reports completion, while the obstructed case reverses under anti-pinch supervision and reports failure status

---

### Requirement Validation: REQ-015 (Command Arbitration and Reversal Dead Time)

#### Test Case: ATP-015-A (Priority Arbitration of Conflicting Commands)

**Description:** Validates command priority and rejection of conflicting simultaneous up/down requests.

* **User Scenario: SCN-015-A1**
  * **Given** the door module is executing a LIN auto-up command
  * **When** the driver presses the local down switch and simultaneously a second LIN command requests up
  * **Then** the local switch takes priority over the LIN command, the window stops or reverses according to the local request, and conflicting simultaneous up/down requests from one source are ignored

#### Test Case: ATP-015-B (H-Bridge Reversal Dead Time)

**Description:** Validates the direction-reversal dead time and absence of simultaneous opposing H-bridge drive.

* **User Scenario: SCN-015-B1**
  * **Given** the window is moving down at full command and the driver requests up
  * **When** the command direction reverses
  * **Then** the H-bridge de-energizes both directions for at least 50 ms *(illustrative)* before applying reverse drive and never asserts both high-side and low-side devices of the same half-bridge simultaneously

---

### Requirement Validation: REQ-NF-001 (Timing Budgets)

#### Test Case: ATP-NF-001-A (End-to-End Timing Budget Verification)

**Description:** Validates command, stop, reversal, and position-update timing budgets using trace timestamps and logic analyzer captures.

* **User Scenario: SCN-NF-001-A1**
  * **Given** the door module is instrumented with trace timestamps on switch/LIN input, H-bridge PWM enable, and position updates at 12.0 V
  * **When** manual commands, releases, and obstacle reversals are exercised in at least 20 repetitions each
  * **Then** command-to-motion is at most 100 ms, release-to-stop at most 50 ms, obstacle-qualification-to-reverse at most 50 ms, and the position update rate is at least 100 Hz *(all illustrative)* in every repetition

---

### Requirement Validation: REQ-NF-002 (ASIL B and Freedom from Interference)

#### Test Case: ATP-NF-002-A (FFI Analysis and Fault-Injection Verification)

**Description:** Validates the freedom-from-interference argument between ASIL B anti-pinch supervision and QM convenience functions through analysis review and fault injection.

* **User Scenario: SCN-NF-002-A1**
  * **Given** the memory partition and timing-monitor configuration for the ASIL B safety partition and the QM convenience partition is loaded
  * **When** a QM task is forced into an infinite loop and a QM data structure is corrupted in a controlled fault injection
  * **Then** the safety supervisor detects the timing/memory violation and forces the safe state (motor de-energized, auto-up inhibited) while the safety partition's data remains uncorrupted, and the FFI analysis records reconciliation with the implementation

---

### Requirement Validation: REQ-NF-003 (Environmental and EMC Robustness)

#### Test Case: ATP-NF-003-A (Climatic, Vibration, and EMC Robustness)

**Description:** Validates anti-pinch, position, and NVM behavior over the environmental and EMC qualification envelope.

* **User Scenario: SCN-NF-003-A1**
  * **Given** the door module is installed on a window rig in a climate chamber and EMC test setup per the OEM validation plan referencing ISO 16750-1:2023
  * **When** the environmental profile from -40 C to +85 C, humidity, vibration, and supply transient tests are run while auto-up and obstacle cycles are exercised
  * **Then** no false reversal, missed obstacle reversal, unintended motion, or loss of learned position occurs, and any diagnostic event observed is explained and dispositioned

---

### Requirement Validation: REQ-NF-004 (Diagnostics Persistence and Latency)

#### Test Case: ATP-NF-004-A (UDS DTC/DID Read, Clear, and Persistence)

**Description:** Validates UDS diagnostic storage, response latency, and persistence across reset.

* **User Scenario: SCN-NF-004-A1**
  * **Given** a stall DTC and a pinch-event freeze frame are stored in the door module
  * **When** a UDS tester sends 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier for window status DIDs, then an ECU reset, then 0x14 ClearDiagnosticInformation
  * **Then** each response arrives within the default P2Server_max target of 50 ms *(illustrative)*, the DTC and freeze frame persist across the reset, and the DTC is cleared by 0x14 with status bits updated

---

### Requirement Validation: REQ-IF-001 (LIN 2.2A Responder Interface)

#### Test Case: ATP-IF-001-A (LIN Frame Contract and Checksum Validation)

**Description:** Validates LIN command/status frame layout, protected identifier checks, checksum handling, and timeout reporting.

* **User Scenario: SCN-IF-001-A1**
  * **Given** a LIN master simulator configured with the illustrative 10 ms command frame and 20 ms status response frame schedule
  * **When** the master sends valid frames with correct checksum, then a frame with a corrupted checksum and wrong protected identifier
  * **Then** the module consumes the valid commands, publishes the defined status fields, ignores the corrupted/wrong-identifier frames, and increments the LIN error counter without changing window state

---

### Requirement Validation: REQ-IF-002 (Hall Sensor Interface)

#### Test Case: ATP-IF-002-A (Hall Edge Capture and Sensor Fault Detection)

**Description:** Validates quadrature Hall pulse capture, direction resolution, glitch filtering, and open/short/stuck detection.

* **User Scenario: SCN-IF-002-A1**
  * **Given** a Hall signal generator connected to the two-channel Hall input with edges within the calibrated frequency band
  * **When** quadrature edges are generated in both directions and then the sensor input is opened and shorted to ground in separate runs
  * **Then** the module counts pulses with correct direction and applies glitch filtering, and it reports Hall-sensor-open and short plausibility faults within the debounce time *(illustrative)*

---

### Requirement Validation: REQ-IF-003 (H-Bridge and Current-Sense Interface)

#### Test Case: ATP-IF-003-A (PWM Drive, Dead Time, Current Sense, and Fault Input)

**Description:** Validates H-bridge drive modes, PWM duty limits, dead-time insertion, current-sense sampling, and fault-pin handling.

* **User Scenario: SCN-IF-003-A1**
  * **Given** the H-bridge driver and motor load are connected to the door module with a current-sense probe and logic analyzer
  * **When** the module commands forward, brake, and reverse modes, a duty outside the allowed range, and the H-bridge fault input is asserted
  * **Then** the correct H-bridge states and dead time are observed, out-of-range duty is rejected with a diagnostic error, current samples match the probe within tolerance *(illustrative)*, and the fault input de-energizes the motor and is reported to the fault manager

---

### Requirement Validation: REQ-IF-004 (UDS Diagnostic Interface over LIN)

#### Test Case: ATP-IF-004-A (UDS Services, Security, and Normalization Routine)

**Description:** Validates UDSonLIN service support, security access gating, normalization routine control, and negative responses.

* **User Scenario: SCN-IF-004-A1**
  * **Given** a UDS tester is connected over LIN with the door module in default session
  * **When** the tester requests 0x22 window status DIDs, attempts 0x31 RoutineControl for normalization without security access, unlocks security access, starts the normalization routine, and requests an unsupported DID
  * **Then** 0x22 returns valid data, the unauthorized routine request receives NRC 0x33 securityAccessDenied, the authorized routine executes and returns status, and the unsupported DID receives NRC 0x31 requestOutOfRange

---

### Requirement Validation: REQ-IF-005 (Local Switch Inputs)

#### Test Case: ATP-IF-005-A (Switch Debounce, Priority, and Wiring Fault Detection)

**Description:** Validates local switch debounce, exposed debounced states, and stuck/open plausibility detection.

* **User Scenario: SCN-IF-005-A1**
  * **Given** local active-low switches connected to the door module with a signal generator emulating bounce and a stuck-closed condition
  * **When** a 20 ms contact bounce sequence is applied, a stable press is applied, and the switch line is stuck low beyond the plausibility timeout without a corresponding LIN/BCM state
  * **Then** only the stable press is accepted after the debounce time, the debounced state is exposed to the command arbitrator, and the stuck switch is flagged as a plausibility fault with a DTC

---

### Requirement Validation: REQ-CN-001 (Supply Voltage Operating Range)

#### Test Case: ATP-CN-001-A (Operation Across 9-16 V Supply Window)

**Description:** Validates window operation and safe-state behavior across the continuous supply voltage window and out-of-range excursions.

* **User Scenario: SCN-CN-001-A1**
  * **Given** a programmable supply set to 9.0 V, 12.0 V, 13.5 V, and 16.0 V *(illustrative operating points)* and then ramped below 9 V and above 16 V
  * **When** auto-up, obstacle reversal, and stall shutdown are exercised at each in-range point and the supply is ramped out of range
  * **Then** the module operates with compliant reversal and timing at all in-range points, and at out-of-range supply it inhibits drive and enters the defined safe state without uncontrolled H-bridge output

---

### Requirement Validation: REQ-CN-002 (Regulatory Force and Reopening Compliance)

#### Test Case: ATP-CN-002-A (Regulatory Obstacle Test Verification)

**Description:** Validates closing force and reopening behavior against FMVSS No. 118 S5.1/S5.2 and UNECE R21 paragraph 5.8 test procedures at all required rod positions and environmental corners.

* **User Scenario: SCN-CN-002-A1**
  * **Given** the window rig is equipped with the regulatory test rods and force measurement per FMVSS No. 118 and UNECE R21 test procedures
  * **When** the closing window is tested at each required rod location, warm and cold, at the minimum and maximum operating supply
  * **Then** the window stops and reverses before rod contact or before the 100 N squeezing force, and reopens to at least the position required by the applicable regulation; all results are recorded in the homologation evidence

---

### Requirement Validation: REQ-CN-003 (AUTOSAR, MISRA, and Process Constraints)

#### Test Case: ATP-CN-003-A (Implementation and Process Compliance Inspection)

**Description:** Validates the fixed-point/no-dynamic-allocation, MISRA compliance, AUTOSAR mapping, and ISO 26262 evidence through document and static-analysis inspection.

* **User Scenario: SCN-CN-003-A1**
  * **Given** the module-design and unit-test artifacts plus static analysis, compiler map, and AUTOSAR configuration reports are available for review
  * **When** an assessor inspects the evidence against REQ-CN-003
  * **Then** no dynamic allocation after initialization is found, the fixed-point representation is documented, MISRA deviations are justified and approved, the AUTOSAR SWC mapping is consistent, and the ISO 26262 ASIL B process evidence is present and traceable

---

### Requirement Validation: REQ-CN-004 (NVM Integrity and Secure Calibration)

#### Test Case: ATP-CN-004-A (CRC Corruption Fallback and Protected Calibration Write)

**Description:** Validates fail-safe fallback on corrupted NVM data and security protection of calibration writes.

* **User Scenario: SCN-CN-004-A1**
  * **Given** the door module has valid calibration stored in NVM with CRC-16 protection and a redundant copy
  * **When** a fault injector corrupts one copy and then both copies, and a tester attempts a calibration write without security access
  * **Then** the module recovers from the intact redundant copy in the first case, falls back to fail-safe defaults (auto-up disabled, calibration-corruption DTC) in the second case, and rejects the unauthenticated calibration write with NRC 0x33

---

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total Requirements (REQ) | 28 (28 active, 0 deprecated) |
| Total Test Cases (ATP) | 38 (38 active, 0 deprecated, 0 suspect) |
| Total Scenarios (SCN) | 41 |
| Active Requirements with >=1 ATP | 28 / 28 (100%) |
| Test Cases with >=1 SCN | 38 / 38 (100%) |
| **Overall Coverage** | **100%** (active items only) |

## Uncovered Requirements

None - full coverage achieved.
