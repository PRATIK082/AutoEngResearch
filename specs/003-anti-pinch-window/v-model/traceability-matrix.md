# Traceability Matrix

**Feature Branch**: `003-anti-pinch-window`
**Generated**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/`

## Matrix A — Validation (User View)

| Requirement ID | Requirement Description | Test Case ID (ATP) | Validation Condition | Scenario ID (SCN) | Status |
|----------------|------------------------|--------------------|----------------------|--------------------|--------|
| **REQ-001** | The door module SHALL drive the window motor in the requested direction while a qualified local switch or LIN manual command is asserted, SHALL stop the motor within 50 ms *(illustrative)* of release or end-stop detection, and SHALL debounce switch inputs for 10-30 ms *(illustrative)* to reject contact bounce. | ATP-001-A | Manual Up and Down Tracking with Stop on Release | SCN-001-A1 | ⬜ Untested |
| | | ATP-001-A | Manual Up and Down Tracking with Stop on Release | SCN-001-A2 | ⬜ Untested |
| | | ATP-001-B | Switch Debounce and Stuck-Switch Rejection | SCN-001-B1 | ⬜ Untested |
| **REQ-002** | The door module SHALL provide one-touch auto-up after a qualified short switch pulse or LIN auto-up command, driving continuously toward the closed end stop with anti-pinch supervision active, and SHALL inhibit auto-up whenever position normalization is invalid, a blocking fault is active, or supply voltage is outside the operating range. | ATP-002-A | One-Touch Auto-Up to Fully Closed with Anti-Pinch Active | SCN-002-A1 | ⬜ Untested |
| | | ATP-002-B | Auto-Up Inhibited When Normalization Invalid | SCN-002-B1 | ⬜ Untested |
| **REQ-003** | The door module SHALL provide one-touch auto-down after a qualified short switch pulse or LIN auto-down command, stop at the fully open end stop, and stop auto-down on a second switch actuation or any opposing command. | ATP-003-A | Auto-Down Completion and Interruption | SCN-003-A1 | ⬜ Untested |
| | | ATP-003-A | Auto-Down Completion and Interruption | SCN-003-A2 | ⬜ Untested |
| | | ATP-003-B | Auto-Down with Invalid Normalization Available | SCN-003-B1 | ⬜ Untested |
| **REQ-004** | While the window is closing in auto-up, manual up, or global close, the door module SHALL detect an obstruction from Hall-sensor speed deceleration and motor-current ripple evidence *(illustrative detection concept)*, stop the motor and initiate reversal within 50 ms of qualified detection *(illustrative)*, and open the window to a release position that satisfies the applicable regulatory reopening requirement; the closing force SHALL remain below 100 N *(illustrative regulatory target - verify FMVSS No. 118 S5.1/S5.2 and UNECE R21 paragraph 5.8)*. | ATP-004-A | Obstacle Reversal Within Force and Timing Limits | SCN-004-A1 | ⬜ Untested |
| | | ATP-004-A | Obstacle Reversal Within Force and Timing Limits | SCN-004-A2 | ⬜ Untested |
| | | ATP-004-B | No False Reversal at Cold Seal and Low Supply Boundary | SCN-004-B1 | ⬜ Untested |
| **REQ-005** | The door module SHALL evaluate anti-pinch only within the calibrated pinch zone and SHALL apply bounded start-up and end-stop blanking windows (illustrative: pinch zone from 4 mm to 200 mm below the closed end stop; 100 ms start-up blanking), where the parameters SHALL be validated by the regulatory obstacle test so that blanking never suppresses detection at a regulated test-rod location. | ATP-005-A | Pinch Zone Boundaries and Start-Up Blanking | SCN-005-A1 | ⬜ Untested |
| | | ATP-005-B | Rejection of Out-of-Bounds Calibration | SCN-005-B1 | ⬜ Untested |
| **REQ-006** | The door module SHALL track window position by counting qualified Hall pulses, normalize position against the upper and lower end stops, persist position, learned parameters, and calibration data in non-volatile memory with a validity flag and CRC, and SHALL disable auto-up whenever normalization is invalid, lost after power loss, or corrupted. | ATP-006-A | End-Stop Learning and NVM Persistence | SCN-006-A1 | ⬜ Untested |
| | | ATP-006-B | Power Loss and Corrupted Normalization Disable Auto-Up | SCN-006-B1 | ⬜ Untested |
| **REQ-007** | The door module SHALL estimate motor thermal load (illustrative: accumulated I-squared-t energy) and SHALL derate or inhibit motor drive at warning and limit thresholds, store a thermal-protection DTC, and automatically restore operation after the motor cools below the recovery threshold with hysteresis. | ATP-007-A | Thermal Derating, Inhibit, and Hysteresis Recovery | SCN-007-A1 | ⬜ Untested |
| **REQ-008** | The door module SHALL honor the child-lock state received from the BCM over LIN (and a local child-lock input where fitted), SHALL ignore rear local window-switch inputs while child lock is active, SHALL report child-lock status, and SHALL keep front-window switches and authorized BCM global-close requests available. | ATP-008-A | Child Lock Inhibits Rear Local Switches | SCN-008-A1 | ⬜ Untested |
| **REQ-009** | The door module SHALL detect motor stall when drive is active and qualified Hall edges are absent or motor current exceeds the stall threshold for 100 ms *(illustrative)*, SHALL de-energize the motor within 50 ms of stall qualification, SHALL store a stall DTC, and SHALL enter degraded mode. | ATP-009-A | Stall Detection and Safe Shutdown | SCN-009-A1 | ⬜ Untested |
| **REQ-010** | The door module SHALL detect, debounce, and store DTCs for Hall-sensor loss, motor stall, LIN communication loss, supply voltage drop or overvoltage, and MOSFET/H-bridge short; SHALL enter the defined degradation for each fault (motor de-energized for H-bridge short and Hall loss, auto-up and global close inhibited whenever anti-pinch cannot be guaranteed, controlled manual closing only under continuous switch actuation where permitted); and SHALL report fault status over LIN and UDS. | ATP-010-A | Hall Sensor Loss Degraded Behavior and DTC | SCN-010-A1 | ⬜ Untested |
| | | ATP-010-B | Fault Matrix: LIN Loss, Voltage Drop, and MOSFET Short | SCN-010-B1 | ⬜ Untested |
| **REQ-011** | The door module SHALL operate as a LIN 2.2A responder to the BCM, accept window, child-lock, and global-close commands, publish position, motion state, and fault status, ignore frames with invalid checksum or protected identifier, and on loss of communication for 300 ms *(illustrative)* SHALL stop active LIN-commanded motion safely (motor de-energized, auto-up inhibited) while retaining local switch control. | ATP-011-A | LIN Command/Status Exchange | SCN-011-A1 | ⬜ Untested |
| | | ATP-011-B | LIN Timeout Safe Stop | SCN-011-B1 | ⬜ Untested |
| **REQ-012** | The door module SHALL monitor supply voltage, SHALL inhibit automatic closing and motor drive outside 9-16 V *(illustrative operating window based on 12 V ISO 16750-2 Code C)*, SHALL survive and recover from lower brownout and higher overvoltage conditions without uncontrolled motor drive, SHALL store under-voltage and over-voltage DTCs, and SHALL require position re-normalization after a brownout reset. | ATP-012-A | Undervoltage Inhibit and Hysteresis Recovery | SCN-012-A1 | ⬜ Untested |
| | | ATP-012-B | Overvoltage and Brownout Re-Initialization | SCN-012-B1 | ⬜ Untested |
| **REQ-013** | The door module SHALL enter a low-power sleep state when the LIN bus is idle and no switch is active for 5 s *(illustrative)*, wake on LIN wake-up or local switch activity, retain learned position, calibration, and DTC data in non-volatile memory across power cycles, and restore a safe state after wake. | ATP-013-A | Low-Power Sleep, Wake, and Retention | SCN-013-A1 | ⬜ Untested |
| **REQ-014** | The door module SHALL execute a BCM global-close request with the same anti-pinch supervision, pinch-zone gating, and reversal behavior as auto-up, SHALL abort and reverse on obstacle detection or abort safely on bus loss, and SHALL report completion or failure status. | ATP-014-A | Global Close Completes or Reverses on Obstacle | SCN-014-A1 | ⬜ Untested |
| **REQ-015** | The door module SHALL arbitrate local switch, LIN, and diagnostic actuator commands using the priority local stop over local switch over global close over other LIN commands, SHALL ignore conflicting simultaneous up/down requests, and SHALL enforce a direction-reversal dead time of 50 ms *(illustrative)* before energizing the H-bridge in the opposite direction. | ATP-015-A | Priority Arbitration of Conflicting Commands | SCN-015-A1 | ⬜ Untested |
| | | ATP-015-B | H-Bridge Reversal Dead Time | SCN-015-B1 | ⬜ Untested |
| **REQ-CN-001** | The door module SHALL operate from a 12 V nominal automotive supply over 9-16 V continuous operation *(illustrative ISO 16750-2 Code C range - verify OEM electrical specification)*, tolerate automotive transients and reverse-polarity protection per the OEM hardware requirements, and remain in a defined safe state during supply out-of-range conditions. | ATP-CN-001-A | Operation Across 9-16 V Supply Window | SCN-CN-001-A1 | ⬜ Untested |
| **REQ-CN-002** | The closing force and reopening behavior SHALL be designed and validated to stop and reverse before contacting a test rod or before 100 N squeezing force and to reopen to the required position per FMVSS No. 118 S5.1/S5.2 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118), accessed 2026-12-25) and UNECE R21 paragraph 5.8 ([UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25); the 100 N figure is the regulatory threshold and design thresholds SHALL be lower with margin *(illustrative)* and verified with the exact regulatory test rods and procedures by homologation. | ATP-CN-002-A | Regulatory Obstacle Test Verification | SCN-CN-002-A1 | ⬜ Untested |
| **REQ-CN-003** | The software SHALL be implemented on the Classic AUTOSAR platform ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), accessed 2026-12-25), follow MISRA C:2012/C:2025 coding guidelines ([MISRA C](https://misra.org.uk/misra-c/), accessed 2026-12-25), use fixed-point arithmetic with no dynamic memory allocation after initialization, and follow the ISO 26262 ASIL B *(illustrative)* development process with documented safety case evidence. | ATP-CN-003-A | Implementation and Process Compliance Inspection | SCN-CN-003-A1 | ⬜ Untested |
| **REQ-CN-004** | The door module SHALL store calibration parameters, learned end stops, anti-pinch thresholds, and diagnostic freeze-frame data in non-volatile memory using at least CRC-16 integrity protection and redundant copies; on detected corruption it SHALL fall back to fail-safe defaults (auto-up disabled, normalization invalid), store a calibration-corruption DTC, and allow calibration writes only through security-protected UDS services. | ATP-CN-004-A | CRC Corruption Fallback and Protected Calibration Write | SCN-CN-004-A1 | ⬜ Untested |
| **REQ-IF-001** | The door module SHALL implement a LIN 2.2A responder interface to the BCM (illustrative schedule: 10 ms master command frame carrying manual/auto up/down, child-lock, and global-close requests; 20 ms status response frame carrying window position, state, and fault flags; protected identifier and checksum validated per LIN 2.2A / ISO 17987-3:2025), ignore frames with invalid checksum, and report a timeout after 300 ms without a valid command frame. | ATP-IF-001-A | LIN Frame Contract and Checksum Validation | SCN-IF-001-A1 | ⬜ Untested |
| **REQ-IF-002** | The door module SHALL interface to a two-channel Hall sensor (illustrative: quadrature pulses, 5 V open-drain or push-pull, edge separation within the calibrated speed band), capture both edges with glitch filtering, and detect sensor open, short, and stuck-at conditions by plausibility checks. | ATP-IF-002-A | Hall Edge Capture and Sensor Fault Detection | SCN-IF-002-A1 | ⬜ Untested |
| **REQ-IF-003** | The door module SHALL drive the window motor through an H-bridge (illustrative: 20 kHz PWM, dead-time insertion, forward/reverse/brake/coast modes) with analog current-sense feedback and an H-bridge fault/diagnostic input; the HAL SHALL reject out-of-range PWM duty and report driver faults to the fault manager. | ATP-IF-003-A | PWM Drive, Dead Time, Current Sense, and Fault Input | SCN-IF-003-A1 | ⬜ Untested |
| **REQ-IF-004** | The door module SHALL expose UDS services over LIN (UDSonLIN, ISO 14229-1:2026 and ISO 14229-7:2022) including 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier (position, state, supply voltage, calibration status, pinch-event snapshot), 0x14 ClearDiagnosticInformation, 0x31 RoutineControl for window normalization, and 0x2F InputOutputControlByIdentifier for service actuator tests, with security access enforced for write/routine/actuator services. | ATP-IF-004-A | UDS Services, Security, and Normalization Routine | SCN-IF-004-A1 | ⬜ Untested |
| **REQ-IF-005** | The door module SHALL accept active-low local window switch inputs (driver and passenger front and rear switches, child-lock switch where fitted), apply 10-30 ms *(illustrative)* debounce, detect stuck-closed and open-circuit faults by plausibility against LIN/BCM state, and expose debounced switch states to the command arbitrator. | ATP-IF-005-A | Switch Debounce, Priority, and Wiring Fault Detection | SCN-IF-005-A1 | ⬜ Untested |
| **REQ-NF-001** | The door module SHALL meet the following timing budgets *(illustrative; confirmed by timing analysis and HIL measurement)*: command-to-motion latency at most 100 ms, switch release to motor de-energized at most 50 ms, obstacle qualification to reverse drive at most 50 ms, and window-position update rate at least 100 Hz. | ATP-NF-001-A | End-to-End Timing Budget Verification | SCN-NF-001-A1 | ⬜ Untested |
| **REQ-NF-002** | The anti-pinch function SHALL be developed to ISO 26262 ASIL B *(illustrative)* with the safe state "motor de-energized and auto-up inhibited", and the design SHALL provide freedom from interference between ASIL B supervision functions and QM convenience functions through memory partitioning, execution-time monitoring, and independent plausibility checks. | ATP-NF-002-A | FFI Analysis and Fault-Injection Verification | SCN-NF-002-A1 | ⬜ Untested |
| **REQ-NF-003** | The door module SHALL meet automotive environmental and EMC validation requirements for a door-mounted ECU across -40 C to +85 C operating temperature, thermal shock, vibration, humidity, and supply transients per the OEM validation plan referencing ISO 16750-1:2023 *(illustrative target ranges)* without false anti-pinch reversal, missed obstacle detection, or loss of learned data. | ATP-NF-003-A | Climatic, Vibration, and EMC Robustness | SCN-NF-003-A1 | ⬜ Untested |
| **REQ-NF-004** | The door module SHALL store DTCs with freeze-frame context in non-volatile memory and SHALL support UDS ReadDTCInformation (0x19), ReadDataByIdentifier (0x22), and ClearDiagnosticInformation (0x14) with a response within the ISO 14229-1 default P2Server_max of 50 ms *(illustrative default; confirm OEM timing)* across reset. | ATP-NF-004-A | UDS DTC/DID Read, Clear, and Persistence | SCN-NF-004-A1 | ⬜ Untested |

### Matrix A Coverage

| Metric | Value |
|--------|-------|
| **Total Requirements** | 28 |
| **Total Test Cases (ATP)** | 38 |
| **Total Scenarios (SCN)** | 41 |
| **REQ -> ATP Coverage** | 28/28 (100%) |
| **ATP -> SCN Coverage** | 38/38 (100%) |

## Matrix B — Verification (Architectural View)

| Requirement ID | System Component (SYS) | Component Name | Test Case ID (STP) | Technique | Scenario ID (STS) | Status |
|----------------|------------------------|----------------|--------------------|-----------|--------------------|--------|
| **REQ-001** | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B2 | ⬜ Untested |
| **REQ-002** | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B2 | ⬜ Untested |
| **REQ-003** | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B2 | ⬜ Untested |
| **REQ-004** | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B2 | ⬜ Untested |
| **REQ-005** | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B2 | ⬜ Untested |
| **REQ-006** | SYS-003 | Position and Calibration Manager | STP-003-A | Equivalence Partitioning | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Position and Calibration Manager | STP-003-A | Equivalence Partitioning | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Position and Calibration Manager | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| | SYS-003 | Position and Calibration Manager | STP-003-B | Fault Injection | STS-003-B2 | ⬜ Untested |
| **REQ-007** | SYS-004 | Motor Protection Monitor | STP-004-A | Boundary Value Analysis | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-A | Boundary Value Analysis | STS-004-A2 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-B | Fault Injection | STS-004-B2 | ⬜ Untested |
| **REQ-008** | SYS-006 | Child Lock and Access Control | STP-006-A | Equivalence Partitioning | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Child Lock and Access Control | STP-006-A | Equivalence Partitioning | STS-006-A2 | ⬜ Untested |
| **REQ-009** | SYS-004 | Motor Protection Monitor | STP-004-A | Boundary Value Analysis | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-A | Boundary Value Analysis | STS-004-A2 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| | SYS-004 | Motor Protection Monitor | STP-004-B | Fault Injection | STS-004-B2 | ⬜ Untested |
| **REQ-010** | SYS-005 | Fault Manager and Diagnostics | STP-005-A | Equivalence Partitioning | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Fault Manager and Diagnostics | STP-005-A | Equivalence Partitioning | STS-005-A2 | ⬜ Untested |
| | SYS-005 | Fault Manager and Diagnostics | STP-005-B | Interface Contract Testing | STS-005-B1 | ⬜ Untested |
| **REQ-011** | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A2 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-012** | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A2 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B2 | ⬜ Untested |
| **REQ-013** | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A2 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B2 | ⬜ Untested |
| **REQ-014** | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B2 | ⬜ Untested |
| **REQ-015** | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-A | Interface Contract Testing | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B1 | ⬜ Untested |
| | SYS-001 | Window Motion Controller | STP-001-B | Equivalence Partitioning | STS-001-B2 | ⬜ Untested |
| **REQ-CN-001** | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-A | Boundary Value Analysis | STS-008-A2 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B1 | ⬜ Untested |
| | SYS-008 | Power Mode and Voltage Supervisor | STP-008-B | Fault Injection | STS-008-B2 | ⬜ Untested |
| **REQ-CN-002** | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B2 | ⬜ Untested |
| **REQ-CN-003** | SYS-010 | Safety Supervision and FFI Manager | STP-010-A | Interface Contract Testing | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Safety Supervision and FFI Manager | STP-010-A | Interface Contract Testing | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Safety Supervision and FFI Manager | STP-010-B | Fault Injection | STS-010-B1 | ⬜ Untested |
| **REQ-CN-004** | SYS-011 | Calibration and NVM Store | STP-011-A | Fault Injection | STS-011-A1 | ⬜ Untested |
| | SYS-011 | Calibration and NVM Store | STP-011-A | Fault Injection | STS-011-A2 | ⬜ Untested |
| **REQ-IF-001** | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A2 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-IF-002** | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A1 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A2 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-B | Fault Injection | STS-009-B1 | ⬜ Untested |
| **REQ-IF-003** | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A1 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A2 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-B | Fault Injection | STS-009-B1 | ⬜ Untested |
| **REQ-IF-004** | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A1 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-A | Interface Contract Testing | STS-007-A2 | ⬜ Untested |
| | SYS-007 | LIN Communication Handler | STP-007-B | Fault Injection | STS-007-B1 | ⬜ Untested |
| **REQ-IF-005** | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A1 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A2 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-B | Fault Injection | STS-009-B1 | ⬜ Untested |
| **REQ-NF-001** | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Anti-Pinch Detector | STP-002-B | Fault Injection | STS-002-B2 | ⬜ Untested |
| **REQ-NF-002** | SYS-010 | Safety Supervision and FFI Manager | STP-010-A | Interface Contract Testing | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Safety Supervision and FFI Manager | STP-010-A | Interface Contract Testing | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Safety Supervision and FFI Manager | STP-010-B | Fault Injection | STS-010-B1 | ⬜ Untested |
| **REQ-NF-003** | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A1 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-A | Interface Contract Testing | STS-009-A2 | ⬜ Untested |
| | SYS-009 | Motor and Hall Hardware Abstraction Layer | STP-009-B | Fault Injection | STS-009-B1 | ⬜ Untested |
| **REQ-NF-004** | SYS-005 | Fault Manager and Diagnostics | STP-005-A | Equivalence Partitioning | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Fault Manager and Diagnostics | STP-005-A | Equivalence Partitioning | STS-005-A2 | ⬜ Untested |
| | SYS-005 | Fault Manager and Diagnostics | STP-005-B | Interface Contract Testing | STS-005-B1 | ⬜ Untested |

### Matrix B Coverage

| Metric | Value |
|--------|-------|
| **Total System Components (SYS)** | 11 |
| **Total System Test Cases (STP)** | 20 |
| **Total System Scenarios (STS)** | 36 |
| **REQ -> SYS Coverage** | 28/28 (100%) |
| **SYS -> STP Coverage** | 11/11 (100%) |

## Matrix C — Integration Verification (Module Boundary View)

| System Component (SYS) | Parent REQs | Architecture Module (ARCH) | Module Name | Test Case ID (ITP) | Technique | Scenario ID (ITS) | Status |
|------------------------|-------------|---------------------------|-------------|--------------------|-----------|--------------------|--------|
| SYS-001 (REQ-001, REQ-002, REQ-003, REQ-014, REQ-015) | REQ-001, REQ-002, REQ-003, REQ-014, REQ-015 | ARCH-001 | WindowMotionSWC | ITP-001-A | Interface Contract Testing | ITS-001-A1 | ⬜ Untested |
| SYS-001 (REQ-001, REQ-002, REQ-003, REQ-014, REQ-015) | REQ-001, REQ-002, REQ-003, REQ-014, REQ-015 | ARCH-001 | WindowMotionSWC | ITP-001-A | Interface Contract Testing | ITS-001-A2 | ⬜ Untested |
| SYS-001 (REQ-001, REQ-002, REQ-003, REQ-014, REQ-015) | REQ-001, REQ-002, REQ-003, REQ-014, REQ-015 | ARCH-001 | WindowMotionSWC | ITP-001-B | Data Flow Testing | ITS-001-B1 | ⬜ Untested |
| SYS-002 (REQ-004, REQ-005, REQ-NF-001, REQ-CN-002) | REQ-004, REQ-005, REQ-NF-001, REQ-CN-002 | ARCH-002 | AntiPinchSWC | ITP-002-A | Data Flow Testing | ITS-002-A1 | ⬜ Untested |
| SYS-002 (REQ-004, REQ-005, REQ-NF-001, REQ-CN-002) | REQ-004, REQ-005, REQ-NF-001, REQ-CN-002 | ARCH-002 | AntiPinchSWC | ITP-002-B | Interface Fault Injection | ITS-002-B1 | ⬜ Untested |
| SYS-003 (REQ-006) | REQ-006 | ARCH-003 | PositionManagerSWC | ITP-003-A | Data Flow Testing | ITS-003-A1 | ⬜ Untested |
| SYS-004 (REQ-007, REQ-009) | REQ-007, REQ-009 | ARCH-004 | MotorProtectionSWC | ITP-004-A | Interface Contract Testing | ITS-004-A1 | ⬜ Untested |
| SYS-004 (REQ-007, REQ-009) | REQ-007, REQ-009 | ARCH-004 | MotorProtectionSWC | ITP-004-B | Interface Fault Injection | ITS-004-B1 | ⬜ Untested |
| SYS-005 (REQ-010, REQ-NF-004) | REQ-010, REQ-NF-004 | ARCH-005 | FaultDiagnosticsSWC | ITP-005-A | Interface Contract Testing | ITS-005-A1 | ⬜ Untested |
| SYS-005 (REQ-010, REQ-NF-004) | REQ-010, REQ-NF-004 | ARCH-005 | FaultDiagnosticsSWC | ITP-005-A | Interface Contract Testing | ITS-005-A2 | ⬜ Untested |
| SYS-005 (REQ-010, REQ-NF-004) | REQ-010, REQ-NF-004 | ARCH-012 | DiagServiceSWC | ITP-012-A | Interface Contract Testing | ITS-012-A1 | ⬜ Untested |
| SYS-005 (REQ-010, REQ-NF-004) | REQ-010, REQ-NF-004 | ARCH-012 | DiagServiceSWC | ITP-012-A | Interface Contract Testing | ITS-012-A2 | ⬜ Untested |
| SYS-006 (REQ-008) | REQ-008 | ARCH-006 | ChildLockSWC | ITP-006-A | Interface Contract Testing | ITS-006-A1 | ⬜ Untested |
| SYS-006 (REQ-008) | REQ-008 | ARCH-006 | ChildLockSWC | ITP-006-A | Interface Contract Testing | ITS-006-A2 | ⬜ Untested |
| SYS-007 (REQ-011, REQ-IF-001, REQ-IF-004) | REQ-011, REQ-IF-001, REQ-IF-004 | ARCH-007 | LinCommSWC | ITP-007-A | Interface Contract Testing | ITS-007-A1 | ⬜ Untested |
| SYS-007 (REQ-011, REQ-IF-001, REQ-IF-004) | REQ-011, REQ-IF-001, REQ-IF-004 | ARCH-007 | LinCommSWC | ITP-007-A | Interface Contract Testing | ITS-007-A2 | ⬜ Untested |
| SYS-007 (REQ-011, REQ-IF-001, REQ-IF-004) | REQ-011, REQ-IF-001, REQ-IF-004 | ARCH-007 | LinCommSWC | ITP-007-B | Interface Fault Injection | ITS-007-B1 | ⬜ Untested |
| SYS-007 (REQ-011, REQ-IF-001, REQ-IF-004) | REQ-011, REQ-IF-001, REQ-IF-004 | ARCH-012 | DiagServiceSWC | ITP-012-A | Interface Contract Testing | ITS-012-A1 | ⬜ Untested |
| SYS-007 (REQ-011, REQ-IF-001, REQ-IF-004) | REQ-011, REQ-IF-001, REQ-IF-004 | ARCH-012 | DiagServiceSWC | ITP-012-A | Interface Contract Testing | ITS-012-A2 | ⬜ Untested |
| SYS-008 (REQ-012, REQ-013, REQ-CN-001) | REQ-012, REQ-013, REQ-CN-001 | ARCH-008 | PowerModeSWC | ITP-008-A | Interface Contract Testing | ITS-008-A1 | ⬜ Untested |
| SYS-008 (REQ-012, REQ-013, REQ-CN-001) | REQ-012, REQ-013, REQ-CN-001 | ARCH-008 | PowerModeSWC | ITP-008-A | Interface Contract Testing | ITS-008-A2 | ⬜ Untested |
| SYS-009 (REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003) | REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003 | ARCH-009 | MotorHalSWC | ITP-009-A | Data Flow Testing | ITS-009-A1 | ⬜ Untested |
| SYS-009 (REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003) | REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003 | ARCH-009 | MotorHalSWC | ITP-009-B | Interface Fault Injection | ITS-009-B1 | ⬜ Untested |
| SYS-010 (REQ-NF-002, REQ-CN-003) | REQ-NF-002, REQ-CN-003 | ARCH-010 | SafetySupervisorSWC | ITP-010-A | Interface Contract Testing | ITS-010-A1 | ⬜ Untested |
| SYS-010 (REQ-NF-002, REQ-CN-003) | REQ-NF-002, REQ-CN-003 | ARCH-010 | SafetySupervisorSWC | ITP-010-A | Interface Contract Testing | ITS-010-A2 | ⬜ Untested |
| SYS-010 (REQ-NF-002, REQ-CN-003) | REQ-NF-002, REQ-CN-003 | ARCH-010 | SafetySupervisorSWC | ITP-010-B | Interface Fault Injection | ITS-010-B1 | ⬜ Untested |
| SYS-011 (REQ-CN-004) | REQ-CN-004 | ARCH-011 | NvmCalibrationSWC | ITP-011-A | Data Flow Testing | ITS-011-A1 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-013 | RuntimePlatformSWC | ITP-013-A | Interface Contract Testing | ITS-013-A1 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-013 | RuntimePlatformSWC | ITP-013-B | Concurrency & Race Condition Testing | ITS-013-B1 | ⬜ Untested |

### Matrix C Coverage

| Metric | Value |
|--------|-------|
| **Total Architecture Modules (ARCH)** | 13 |
| **Total Cross-Cutting Modules** | 1 |
| **Total Integration Test Cases (ITP)** | 20 |
| **Total Integration Scenarios (ITS)** | 27 |
| **SYS → ARCH Coverage** | 11/11 (100%) |
| **ARCH → ITP Coverage** | 13/13 (100%) |

## Gap Analysis

### Uncovered Requirements (REQ without ATP)

None — full coverage.

### Orphaned Test Cases (ATP without valid REQ)

None — all tests trace to requirements.

### Uncovered Requirements — System Level (REQ without SYS)

None — full coverage.

### Orphaned System Test Cases (STP without valid SYS)

None — all system tests trace to components.

### Uncovered System Components — Architecture Level (SYS without ARCH)

None — full coverage.

### Orphaned Integration Test Cases (ITP without valid ARCH)

None — all integration tests trace to modules.

## Matrix D — Implementation Verification (Module View)

| Architecture Module (ARCH) | Parent System | Module Design (MOD) | Module Name | Test Case ID (UTP) | Technique | Scenario ID (UTS) | Status |
|---------------------------|---------------|---------------------|-------------|--------------------|-----------|--------------------|--------|
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | MotionStateMachine | UTP-001-A | State Transition Testing | UTS-001-A1 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | MotionStateMachine | UTP-001-A | State Transition Testing | UTS-001-A2 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | MotionStateMachine | UTP-001-A | State Transition Testing | UTS-001-A3 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | MotionStateMachine | UTP-001-B | Statement & Branch Coverage | UTS-001-B1 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-001 | MotionStateMachine | UTP-001-B | Statement & Branch Coverage | UTS-001-B2 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-002 | CommandArbitrator | UTP-002-A | Equivalence Partitioning | UTS-002-A1 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-002 | CommandArbitrator | UTP-002-A | Equivalence Partitioning | UTS-002-A2 | ⬜ Untested |
| ARCH-001 (SYS-001) | SYS-001 | MOD-002 | CommandArbitrator | UTP-002-A | Equivalence Partitioning | UTS-002-A3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-A | Statement & Branch Coverage | UTS-003-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-A | Statement & Branch Coverage | UTS-003-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-B | Boundary Value Analysis | UTS-003-B1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-B | Boundary Value Analysis | UTS-003-B2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-B | Boundary Value Analysis | UTS-003-B3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-B | Boundary Value Analysis | UTS-003-B4 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | PinchDetector | UTP-003-B | Boundary Value Analysis | UTS-003-B5 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-004 | ZoneGate | UTP-004-A | Boundary Value Analysis | UTS-004-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-004 | ZoneGate | UTP-004-A | Boundary Value Analysis | UTS-004-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-004 | ZoneGate | UTP-004-A | Boundary Value Analysis | UTS-004-A3 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-005 | PositionTracker | UTP-005-A | State Transition Testing | UTS-005-A1 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-005 | PositionTracker | UTP-005-A | State Transition Testing | UTS-005-A2 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-005 | PositionTracker | UTP-005-A | State Transition Testing | UTS-005-A3 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-005 | PositionTracker | UTP-005-B | Boundary Value Analysis | UTS-005-B1 | ⬜ Untested |
| ARCH-003 (SYS-003) | SYS-003 | MOD-005 | PositionTracker | UTP-005-B | Boundary Value Analysis | UTS-005-B2 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-006 | ThermalProtection | UTP-006-A | State Transition Testing | UTS-006-A1 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-006 | ThermalProtection | UTP-006-A | State Transition Testing | UTS-006-A2 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-007 | StallDetector | UTP-007-A | Statement & Branch Coverage | UTS-007-A1 | ⬜ Untested |
| ARCH-004 (SYS-004) | SYS-004 | MOD-007 | StallDetector | UTP-007-A | Statement & Branch Coverage | UTS-007-A2 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-008 | FaultManager | UTP-008-A | State Transition Testing | UTS-008-A1 | ⬜ Untested |
| ARCH-005 (SYS-005) | SYS-005 | MOD-008 | FaultManager | UTP-008-A | State Transition Testing | UTS-008-A2 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-009 | ChildLockPolicy | UTP-009-A | Equivalence Partitioning | UTS-009-A1 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-009 | ChildLockPolicy | UTP-009-A | Equivalence Partitioning | UTS-009-A2 | ⬜ Untested |
| ARCH-006 (SYS-006) | SYS-006 | MOD-009 | ChildLockPolicy | UTP-009-A | Equivalence Partitioning | UTS-009-A3 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-010 | LinCommAdapter | UTP-010-A | State Transition Testing | UTS-010-A1 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-010 | LinCommAdapter | UTP-010-A | State Transition Testing | UTS-010-A2 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-010 | LinCommAdapter | UTP-010-B | Boundary Value Analysis | UTS-010-B1 | ⬜ Untested |
| ARCH-007 (SYS-007) | SYS-007 | MOD-010 | LinCommAdapter | UTP-010-B | Boundary Value Analysis | UTS-010-B2 | ⬜ Untested |
| ARCH-008 (SYS-008) | SYS-008 | MOD-011 | PowerVoltageManager | UTP-011-A | Boundary Value Analysis | UTS-011-A1 | ⬜ Untested |
| ARCH-008 (SYS-008) | SYS-008 | MOD-011 | PowerVoltageManager | UTP-011-A | Boundary Value Analysis | UTS-011-A2 | ⬜ Untested |
| ARCH-008 (SYS-008) | SYS-008 | MOD-011 | PowerVoltageManager | UTP-011-A | Boundary Value Analysis | UTS-011-A3 | ⬜ Untested |
| ARCH-008 (SYS-008) | SYS-008 | MOD-011 | PowerVoltageManager | UTP-011-B | State Transition Testing | UTS-011-B1 | ⬜ Untested |
| ARCH-008 (SYS-008) | SYS-008 | MOD-011 | PowerVoltageManager | UTP-011-B | State Transition Testing | UTS-011-B2 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-012 | MotorHallHal | UTP-012-A | State Transition Testing | UTS-012-A1 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-012 | MotorHallHal | UTP-012-A | State Transition Testing | UTS-012-A2 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-012 | MotorHallHal | UTP-012-B | Statement & Branch Coverage | UTS-012-B1 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-012 | MotorHallHal | UTP-012-B | Statement & Branch Coverage | UTS-012-B2 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-013 | SwitchInputFilter | UTP-013-A | Boundary Value Analysis | UTS-013-A1 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-013 | SwitchInputFilter | UTP-013-A | Boundary Value Analysis | UTS-013-A2 | ⬜ Untested |
| ARCH-009 (SYS-009) | SYS-009 | MOD-013 | SwitchInputFilter | UTP-013-A | Boundary Value Analysis | UTS-013-A3 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-A | State Transition Testing | UTS-014-A1 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-A | State Transition Testing | UTS-014-A2 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-B | Statement & Branch Coverage | UTS-014-B1 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-B | Statement & Branch Coverage | UTS-014-B2 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-B | Statement & Branch Coverage | UTS-014-B3 | ⬜ Untested |
| ARCH-010 (SYS-010) | SYS-010 | MOD-014 | SafetySupervisor | UTP-014-B | Statement & Branch Coverage | UTS-014-B4 | ⬜ Untested |
| ARCH-011 (SYS-011) | SYS-011 | MOD-015 | NvmBlockStore | UTP-015-A | Statement & Branch Coverage | UTS-015-A1 | ⬜ Untested |
| ARCH-011 (SYS-011) | SYS-011 | MOD-015 | NvmBlockStore | UTP-015-A | Statement & Branch Coverage | UTS-015-A2 | ⬜ Untested |
| ARCH-011 (SYS-011) | SYS-011 | MOD-015 | NvmBlockStore | UTP-015-B | Boundary Value Analysis | UTS-015-B1 | ⬜ Untested |
| ARCH-011 (SYS-011) | SYS-011 | MOD-015 | NvmBlockStore | UTP-015-B | Boundary Value Analysis | UTS-015-B2 | ⬜ Untested |
| ARCH-012 (SYS-005, SYS-007) | SYS-005, SYS-007 | MOD-016 | DiagServiceRouter | UTP-016-A | Equivalence Partitioning | UTS-016-A1 | ⬜ Untested |
| ARCH-012 (SYS-005, SYS-007) | SYS-005, SYS-007 | MOD-016 | DiagServiceRouter | UTP-016-A | Equivalence Partitioning | UTS-016-A2 | ⬜ Untested |
| ARCH-012 (SYS-005, SYS-007) | SYS-005, SYS-007 | MOD-016 | DiagServiceRouter | UTP-016-A | Equivalence Partitioning | UTS-016-A3 | ⬜ Untested |
| ARCH-013 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-017 | RuntimePlatform | UTP-017-A | Statement & Branch Coverage | UTS-017-A1 | ⬜ Untested |
| ARCH-013 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-017 | RuntimePlatform | UTP-017-A | Statement & Branch Coverage | UTS-017-A2 | ⬜ Untested |

### Matrix D Coverage

| Metric | Value |
|--------|-------|
| **Total Module Designs (MOD)** | 17 |
| **External Modules** | 0 |
| **Testable Modules** | 17 |
| **Total Unit Test Cases (UTP)** | 25 |
| **Total Unit Scenarios (UTS)** | 63 |
| **ARCH → MOD Coverage** | 13/13 (100%) |
| **MOD → UTP Coverage** | 17/17 (100%) |


## Matrix H — Hazard Traceability

| HAZ ID | Mitigation | Verification | Status |
|--------|-----------|-------------|--------|
| HAZ-001 | REQ-001 | ATP-001-A ATP-001-B | ⬜ Pending |
| | REQ-002 | ATP-002-A ATP-002-B | ⬜ Pending |
| | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | REQ-015 | ATP-015-A ATP-015-B | ⬜ Pending |
| | SYS-001 | STP-001-A STP-001-B | ⬜ Pending |
| HAZ-002 | REQ-001 | ATP-001-A ATP-001-B | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | SYS-001 | STP-001-A STP-001-B | ⬜ Pending |
| HAZ-003 | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | REQ-005 | ATP-005-A ATP-005-B | ⬜ Pending |
| | REQ-CN-002 | ATP-CN-002-A | ⬜ Pending |
| | SYS-002 | STP-002-A STP-002-B | ⬜ Pending |
| | SYS-010 | STP-010-A STP-010-B | ⬜ Pending |
| HAZ-004 | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | REQ-005 | ATP-005-A ATP-005-B | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| | SYS-002 | STP-002-A STP-002-B | ⬜ Pending |
| HAZ-005 | REQ-005 | ATP-005-A ATP-005-B | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |
| | SYS-003 | STP-003-A STP-003-B | ⬜ Pending |
| HAZ-006 | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | SYS-003 | STP-003-A STP-003-B | ⬜ Pending |
| HAZ-007 | REQ-007 | ATP-007-A | ⬜ Pending |
| | SYS-004 | STP-004-A STP-004-B | ⬜ Pending |
| HAZ-008 | REQ-007 | ATP-007-A | ⬜ Pending |
| | REQ-009 | ATP-009-A | ⬜ Pending |
| | SYS-004 | STP-004-A STP-004-B | ⬜ Pending |
| HAZ-009 | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-NF-004 | ATP-NF-004-A | ⬜ Pending |
| | SYS-005 | STP-005-A STP-005-B | ⬜ Pending |
| HAZ-010 | REQ-008 | ATP-008-A | ⬜ Pending |
| | REQ-004 | ATP-004-A ATP-004-B | ⬜ Pending |
| | SYS-006 | STP-006-A | ⬜ Pending |
| HAZ-011 | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-011 | ATP-011-A ATP-011-B | ⬜ Pending |
| | REQ-IF-001 | ATP-IF-001-A | ⬜ Pending |
| | SYS-007 | STP-007-A STP-007-B | ⬜ Pending |
| HAZ-012 | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-012 | ATP-012-A ATP-012-B | ⬜ Pending |
| | REQ-CN-001 | ATP-CN-001-A | ⬜ Pending |
| | SYS-008 | STP-008-A STP-008-B | ⬜ Pending |
| HAZ-013 | REQ-009 | ATP-009-A | ⬜ Pending |
| | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-IF-002 | ATP-IF-002-A | ⬜ Pending |
| | REQ-IF-003 | ATP-IF-003-A | ⬜ Pending |
| | SYS-009 | STP-009-A STP-009-B | ⬜ Pending |
| HAZ-014 | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| | REQ-CN-003 | ATP-CN-003-A | ⬜ Pending |
| | SYS-010 | STP-010-A STP-010-B | ⬜ Pending |
| HAZ-015 | REQ-010 | ATP-010-A ATP-010-B | ⬜ Pending |
| | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| | SYS-010 | STP-010-A STP-010-B | ⬜ Pending |
| | SYS-009 | STP-009-A STP-009-B | ⬜ Pending |
| HAZ-016 | REQ-006 | ATP-006-A ATP-006-B | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |
| | SYS-011 | STP-011-A | ⬜ Pending |
| HAZ-017 | REQ-013 | ATP-013-A | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |
| | SYS-011 | STP-011-A | ⬜ Pending |

### Matrix H Coverage

| Metric | Value |
|--------|-------|
| **Total Hazards (HAZ)** | 17 |
| **HAZ with Verification** | 17/17 (100%) |

## Audit Notes

- **Matrix generated by**: `build-matrix.ps1` (deterministic regex parser)
- **Source documents**: `requirements.md`, `acceptance-plan.md`, `system-design.md`, `system-test.md`, `architecture-design.md`, `integration-test.md`, `module-design.md`, `unit-test.md`, `hazard-analysis.md`
- **Last validated**: 2026-12-25
