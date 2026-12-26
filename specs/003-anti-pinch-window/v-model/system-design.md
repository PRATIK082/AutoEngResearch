# System Design: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/requirements.md`

## Overview

This document decomposes the Power Window Anti-Pinch and One-Touch Control feature into eleven system components (`SYS-001` to `SYS-011`) that together implement the 28 requirements in `requirements.md`. The design is allocated to the door module ([ecus/door-module/README.md](../../../ecus/door-module/README.md) and [SWC-DDM-WIN.md](../../../ecus/door-module/swcs/SWC-DDM-WIN.md); handbook pages present at validation time, source paths under `swcs/<swc>/src/` planned) and is derived from the upstream body window requirement block `REQ-BODY-WIN-001..010` and scenario block `SCN-BODY-WIN-001..005` in [window-control.md](../../../book/02-domains/body/03-functions/window-control.md) (present at validation time; `REQ-BODY-WIN-004` ventilation/partial-open is out of scope for this package).

The decomposition separates the safety-critical closing supervision chain (motion controller, anti-pinch detector, position/calibration manager, motor protection, safety supervisor, and fault manager) from convenience and communication functions (child lock, LIN handler, power mode, diagnostics, and NVM). ASIL B is an illustrative classification pending the door-module HARA per ISO 26262-3:2018 ([ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25). Detection uses Hall-sensor speed and motor-current ripple analysis *(illustrative)*; the regulatory baseline is FMVSS No. 118 S5.1/S5.2 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118), accessed 2026-12-25) and UNECE R21 paragraph 5.8 ([UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25). All numeric limits in this design are *(illustrative)* until confirmed by the HARA, OEM specification, and homologation testing.

## ID Schema

- **System Component**: `SYS-NNN` - sequential identifier for each component in the Decomposition View.
- **Parent Requirements**: comma-separated `REQ-NNN`, `REQ-NF-NNN`, `REQ-IF-NNN`, or `REQ-CN-NNN` list per component (many-to-many).
- **State Identifiers**: uppercase operational-state identifiers used in this document and in `hazard-analysis.md`.
- Example: `SYS-001` has parent requirements `REQ-001, REQ-002, REQ-003, REQ-014, REQ-015`.

## Decomposition View (IEEE 1016 §5.1)

| SYS ID | Name | Description | Parent Requirements | Type |
|--------|------|-------------|---------------------|------|
| SYS-001 | Window Motion Controller | Owns the window operational state machine, executes manual and one-touch motion requests, performs command arbitration, manages global close, and issues H-bridge direction/PWM requests through the motor HAL. | REQ-001, REQ-002, REQ-003, REQ-014, REQ-015 | Subsystem |
| SYS-002 | Anti-Pinch Detector | Evaluates Hall speed, current-ripple signature, calibrated threshold envelope, pinch-zone gating, and blanking windows to qualify an obstruction and command stop-and-reverse within the force and timing limits. | REQ-004, REQ-005, REQ-NF-001, REQ-CN-002 | Subsystem |
| SYS-003 | Position and Calibration Manager | Counts Hall pulses, maintains normalized window position, learns upper/lower end stops, validates calibration records, and exposes position validity to motion and anti-pinch functions. | REQ-006 | Subsystem |
| SYS-004 | Motor Protection Monitor | Runs the motor thermal energy model and stall detector, derates or inhibits drive, and reports thermal and stall events to the fault manager. | REQ-007, REQ-009 | Subsystem |
| SYS-005 | Fault Manager and Diagnostics | Debounces faults, maps fault classes to DTCs and degraded modes, stores freeze-frame data, and serves UDS DTC/DID requests. | REQ-010, REQ-NF-004 | Subsystem |
| SYS-006 | Child Lock and Access Control | Receives child-lock state from LIN or hardwire, authorizes or inhibits rear local switch commands, and exposes child-lock status. | REQ-008 | Module |
| SYS-007 | LIN Communication Handler | Implements the LIN 2.2A responder interface to the BCM, decodes commands, publishes status, detects invalid frames and communication timeout, and routes UDSonLIN requests. | REQ-011, REQ-IF-001, REQ-IF-004 | Module |
| SYS-008 | Power Mode and Voltage Supervisor | Monitors supply voltage, applies under/over-voltage inhibit and hysteresis, controls sleep/wake transitions, and coordinates brownout-safe restart. | REQ-012, REQ-013, REQ-CN-001 | Subsystem |
| SYS-009 | Motor and Hall Hardware Abstraction Layer | Captures Hall edges, generates H-bridge PWM with dead time, samples motor current, reads H-bridge diagnostic feedback and local switch inputs, and reports hardware faults. | REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003 | Module |
| SYS-010 | Safety Supervision and FFI Manager | Independently monitors task timing, watchdog service, plausibility of motion/sensor state, and memory-partition integrity; enforces the safe state and provides the freedom-from-interference evidence. | REQ-NF-002, REQ-CN-003 | Service |
| SYS-011 | Calibration and NVM Store | Provides CRC-16-protected redundant storage for calibration, learned end stops, pinch thresholds, and freeze-frame records, with fail-safe defaults on corruption. | REQ-CN-004 | Service |

## Dependency View (IEEE 1016 §5.2)

| Source | Target | Relationship | Failure Impact |
|--------|--------|-------------|----------------|
| SYS-001 | SYS-002 | Calls | If anti-pinch evaluation is unavailable or stale, motion controller must stop closing and inhibit auto-up. |
| SYS-001 | SYS-003 | Reads | Invalid or lost position forces auto-up inhibit and degraded closing behavior. |
| SYS-001 | SYS-004 | Reads | Thermal inhibit or stall detection forces motor de-energize and degraded mode. |
| SYS-001 | SYS-009 | Writes | Motor drive request; HAL failure leads to loss of drive and fault reporting. |
| SYS-001 | SYS-005 | Subscribes | Fault flags and degraded-mode requests gate motion command acceptance. |
| SYS-001 | SYS-008 | Reads | Supply out-of-range inhibits motor drive and automatic closing. |
| SYS-002 | SYS-003 | Reads | Position and pinch-zone state; invalid position disables pinch-zone gating safety credit. |
| SYS-002 | SYS-009 | Reads | Hall edge timestamps and current samples; loss of samples triggers Hall/current fault. |
| SYS-002 | SYS-005 | Writes | Qualified pinch events logged; sensor implausibility reported as fault. |
| SYS-004 | SYS-009 | Reads | Current samples and Hall activity; missing feedback triggers stall detection. |
| SYS-004 | SYS-005 | Writes | Thermal/stall fault events and derating status. |
| SYS-005 | SYS-011 | Writes | DTC and freeze-frame persistence; NVM failure limits diagnostics retention. |
| SYS-005 | SYS-007 | Writes | Fault flags published in LIN status frame and UDS responses. |
| SYS-006 | SYS-001 | Writes | Command authorization; child-lock failure may allow unintended rear switch motion. |
| SYS-007 | SYS-001 | Writes | LIN window/global-close commands; timeout triggers safe stop. |
| SYS-007 | SYS-006 | Writes | Child-lock state from BCM; invalid state default keeps rear windows locked. |
| SYS-008 | SYS-001 | Writes | Drive enable and voltage-inhibit flags. |
| SYS-008 | SYS-011 | Reads | Calibration records for brownout recovery; downstream NVM failure defaults to invalid normalization. |
| SYS-009 | SYS-005 | Writes | Hardware fault flags for Hall open/short, over-current, and H-bridge fault. |
| SYS-010 | SYS-001 | Reads | Monitors motion state and drive commands for plausibility and watchdog health. |
| SYS-010 | SYS-009 | Writes | Safe-state override to de-energize H-bridge outputs. |
| SYS-010 | SYS-005 | Writes | Safety supervision fault events and safe-state status. |
| SYS-011 | SYS-003 | Reads | Learned position and normalization record; corruption invalidates normalization. |

### Dependency Diagram

```mermaid
flowchart LR
    BCM["BCM LIN Master"]
    SW["Local Window Switches"]
    DIAG["UDS Tester over LIN"]
    MOTOR["Window Motor and H-Bridge"]
    HALL["Hall Sensor"]
    S7["SYS-007 LIN Communication Handler"]
    S1["SYS-001 Window Motion Controller"]
    S2["SYS-002 Anti-Pinch Detector"]
    S3["SYS-003 Position and Calibration Manager"]
    S4["SYS-004 Motor Protection Monitor"]
    S5["SYS-005 Fault Manager and Diagnostics"]
    S6["SYS-006 Child Lock and Access Control"]
    S8["SYS-008 Power Mode and Voltage Supervisor"]
    S9["SYS-009 Motor and Hall HAL"]
    S10["SYS-010 Safety Supervision and FFI Manager"]
    S11["SYS-011 Calibration and NVM Store"]
    BCM --> S7
    DIAG --> S7
    SW --> S9
    S7 --> S1
    S7 --> S6
    S6 --> S1
    S1 --> S2
    S1 --> S4
    S1 --> S3
    S1 --> S9
    S2 --> S1
    S3 --> S11
    S3 --> S1
    S4 --> S5
    S5 --> S1
    S5 --> S7
    S5 --> S11
    S8 --> S1
    S8 --> S5
    S9 --> MOTOR
    MOTOR --> HALL
    HALL --> S9
    S9 --> S2
    S9 --> S4
    S9 --> S5
    S10 --> S1
    S10 --> S9
    S10 --> S5
```

## Operational States

| State | Description | Entry Conditions | Exit Conditions |
|-------|-------------|------------------|-----------------|
| OFF | Supply removed or below power-on-reset threshold; motor de-energized; NVM retained. | Supply below reset threshold or battery disconnected. | Valid supply applied and initialization complete. |
| STANDBY | Low-power awake-idle state; LIN transceiver sleep allowed; motor de-energized; wake sources armed. | 5 s idle timeout in READY without LIN or switch activity; or initialization complete before first command. | LIN wake-up frame, local switch edge, or diagnostic wake-up. |
| READY | Initialized and idle; commands accepted; auto-up permitted only when normalization is valid and no blocking fault exists. | Wake with valid supply and completed self-test; motion ended; reversal ended; fault cleared. | Motion command, sleep timeout, supply out of range, or fault. |
| MOVING_UP | Motor driving window upward; anti-pinch supervision active; pinch zone and blanking rules enforced. | Accepted manual up, auto-up, or global-close command in READY with valid preconditions. | End stop reached, command release (manual), second actuation stop, obstacle reversal, stall, or fault. |
| MOVING_DOWN | Motor driving window downward; stall and end-stop supervision active. | Accepted manual down or auto-down command in READY. | End stop reached, release, second actuation stop, stall, or fault. |
| REVERSING | Obstacle was qualified; motor stopped and reversed to open the window to the release position; auto-up blocked until next explicit command. | Qualified pinch event during MOVING_UP. | Release position reached or reversal timeout; then READY or DEGRADED. |
| DEGRADED | Limited operation: auto-up and global close inhibited; motor drive allowed only where the fault rule permits controlled manual motion. | Non-critical fault such as invalid normalization, LIN timeout, thermal inhibit, or Hall-loss degraded rule. | Fault cleared and preconditions restored with hysteresis, or transition to FAULT for critical hardware fault. |
| FAULT | Critical fault such as H-bridge MOSFET short or confirmed motor stall; motor de-energized; DTC stored; service recovery required or next power cycle. | Confirmed critical fault from SYS-005 or SYS-010. | Fault cleared through service procedure or qualified power cycle with successful self-test. |

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY : supply_on_reset_release
    STANDBY --> READY : wake_event_and_self_test_pass
    READY --> MOVING_UP : up_command_and_preconditions_ok
    READY --> MOVING_DOWN : down_command
    MOVING_UP --> READY : end_stop_or_manual_release
    MOVING_UP --> REVERSING : pinch_qualified
    REVERSING --> READY : release_position_reached
    MOVING_DOWN --> READY : end_stop_or_manual_release
    MOVING_UP --> DEGRADED : noncritical_fault
    MOVING_DOWN --> DEGRADED : noncritical_fault
    READY --> DEGRADED : fault_detected
    MOVING_UP --> FAULT : critical_fault
    MOVING_DOWN --> FAULT : critical_fault
    REVERSING --> DEGRADED : reversal_fault
    DEGRADED --> READY : fault_cleared_and_conditions_restored
    DEGRADED --> FAULT : critical_fault_confirmed
    FAULT --> STANDBY : service_clear_or_power_cycle
    READY --> STANDBY : idle_timeout
    STANDBY --> OFF : supply_removed
```

## Interface View (IEEE 1016 §5.3)

### External Interfaces

| Component | Interface Name | Protocol | Input | Output | Error Handling |
|-----------|---------------|----------|-------|--------|----------------|
| SYS-007 | BCM LIN command/status | LIN 2.2A responder (ISO 17987-3:2025) | 10 ms command frame with manual/auto up/down, child lock, global close *(illustrative)* | 20 ms status frame with position, state, fault flags *(illustrative)* | Invalid protected identifier/checksum ignored and counted; 300 ms timeout sets LIN-loss fault and safe stop. |
| SYS-007 | UDSonLIN diagnostics | LIN transport with UDS (ISO 14229-1:2026, ISO 14229-7:2022) | 0x19, 0x22, 0x14, 0x31, 0x2F requests | Positive/negative UDS responses | NRC 0x33 for unauthorized write/routine/actuator requests, NRC 0x31 for unknown DID/RID, NRC 0x22 for preconditions not met. |
| SYS-009 | Hall sensor interface | Two-channel digital input capture | Quadrature edges 0-5 V with glitch filter *(illustrative)* | Qualified edge count, direction, edge timestamp, fault flags | Open, short, and stuck-at plausibility fault reported to SYS-005; Hall loss de-energizes motor. |
| SYS-009 | H-bridge drive and current sense | PWM outputs, direction outputs, ADC current sample, fault input | Current-sense voltage, H-bridge fault input | Forward/reverse/brake/coast PWM with dead time | Out-of-range duty rejected; fault input forces outputs inactive and reports H-bridge fault. |
| SYS-009 | Local window switches | Active-low GPIO inputs | Driver/front/rear switch contacts and child-lock input | Debounced switch state to SYS-001 and SYS-006 | 10-30 ms debounce; stuck-closed or open plausibility fault reported as DTC. |
| SYS-008 | Power supply monitor | ADC supply divider and reset supervisor | 12 V nominal supply 9-16 V operating *(illustrative)* | Voltage state, inhibit flags, brownout event | Out-of-range inhibits motor drive; brownout resets state and invalidates normalization. |

### Internal Interfaces

| Source | Target | Interface Name | Protocol | Data Format | Error Handling |
|--------|--------|---------------|----------|-------------|----------------|
| SYS-007 | SYS-001 | Window command service | Internal synchronous call / shared buffer | Command struct: source, direction, mode, timestamp, sequence counter | Stale or invalid-sequence command rejected; timeout event forwarded to SYS-005 and SYS-001. |
| SYS-007 | SYS-006 | Child-lock state update | Internal shared signal | Enum LOCKED/UNLOCKED/INVALID, freshness counter | INVALID or stale defaults to LOCKED; fault reported. |
| SYS-001 | SYS-002 | Pinch evaluation request | Internal periodic call (every 5 ms *(illustrative)*) | Motion context: position, zone, direction, blanking flag, Hall window, current window | Missing evaluation result within 10 ms triggers stop and Degraded; fault logged. |
| SYS-002 | SYS-001 | Pinch decision | Internal return value | Decision enum NONE/QUALIFIED/FAULT with confidence counters | QUALIFIED forces stop-and-reverse; FAULT forces safe stop. |
| SYS-001 | SYS-009 | Motor drive request | Internal call to HAL | Mode enum, duty 0-100 percent, ramp rate, checksum | Invalid mode/duty rejected with error code; HAL fault maps to safe state. |
| SYS-009 | SYS-001 | Hall position feedback | Shared ISR snapshot with sequence counter | Pulse count, direction, edge timestamp, sample sequence | Sequence mismatch or stale snapshot triggers Hall fault. |
| SYS-003 | SYS-001 | Position and normalization status | Internal shared data | Position in 0.25 mm counts *(illustrative)*, normalized flag, zone limits | Invalid/corrupt position forces position-valid false and auto-up inhibit. |
| SYS-003 | SYS-011 | NVM record read/write | Internal service API | Record ID, payload, CRC-16, generation counter | CRC failure uses redundant copy or defaults; write failure DTC stored. |
| SYS-004 | SYS-005 | Protection fault events | Internal event queue | Event ID, severity, timestamp, snapshot | Queue overflow keeps highest-severity event and sets fault flag. |
| SYS-005 | SYS-007 | Fault status for LIN and UDS | Internal shared status / service API | DTC list, fault flags, window status snapshot | Unavailable status reported as INVALID; LIN status frame keeps fault bit asserted. |
| SYS-008 | SYS-001 | Drive enable and voltage state | Internal shared signal | Enum NORMAL/UNDERVOLTAGE/OVERVOLTAGE/BROWNOUT with hysteresis state | Invalid state defaults to drive disabled. |
| SYS-010 | SYS-009 | Safe-state override | Internal direct call / hardware path | Assert/clear safe-state request with counter and CRC | Safe-state request has priority over all other motor requests; failure triggers FAULT. |
| SYS-011 | SYS-003 | Calibration record | Internal NVM service response | Calibration structure with CRC-16 and validity flag | CRC/validity failure returns defaults with normalization invalid and corruption DTC. |

## Data Design View (IEEE 1016 §5.4)

| Entity | Component | Storage | Protection at Rest | Protection in Transit | Retention |
|--------|-----------|---------|-------------------|-----------------------|-----------|
| CalibrationRecord | SYS-011 | NVM redundant block (2 copies) | CRC-16 and validity flag per copy; range checks on load; write only via security-protected UDS | Internal service API with length and CRC parameters; not exposed on bus except through UDS with security access | Retained across power cycles until reprogrammed or cleared by authorized service routine |
| LearnedPositionRecord | SYS-011 | NVM redundant block | CRC-16, normalization-valid flag, generation counter; invalidated on brownout or corruption | Internal service API with CRC and sequence check | Retained across sleep and power cycles; invalidated on battery disconnect if validity cannot be confirmed |
| PinchThresholdProfile | SYS-011 | NVM block | CRC-16; clamped to regulatory-validated upper bound on load; bounds check rejects inverted zone limits | Internal service API; calibration changes require security access and diagnostic session | Retained until calibration update; temperature/voltage compensation applied at runtime from measured values |
| FaultRecord and FreezeFrame | SYS-005 | NVM DTC block | CRC-16; status byte per ISO 14229-1; write-on-change with debounce | LIN status flags and UDS 0x19/0x22 responses | Persistent across reset until cleared by UDS 0x14 or aging policy *(illustrative)* |
| CommandStatusShadow | SYS-007 | RAM with NVM status flags | Sequence counter and checksum on internal copy; validity window timestamp | LIN protected identifier and checksum per LIN 2.2A | Volatile per awake cycle; status re-published every 20 ms *(illustrative)* |
| PinchEventRecord | SYS-002 | RAM ring buffer; snapshot copied to NVM by SYS-005 | Timestamp, position, current samples, Hall window, supply voltage, normalization flag; bounds-checked before snapshot | Internal queue with event ID and severity | Last event snapshot retained in freeze frame; ring buffer volatile |
| VoltageState | SYS-008 | RAM | Filtered ADC with range check and hysteresis state | Internal shared signal with validity flag | Volatile; brownout event persisted as DTC by SYS-005 |

## Freedom from Interference

| Component | Safety Integrity Level | Isolation Mechanism | Verification Method |
|-----------|----------------------|--------------------|--------------------|
| SYS-001 | ASIL B (illustrative) | Dedicated safety OS-Application/partition with MPU memory protection; bounded task timing; checked command inputs | STP-010-B memory and timing fault injection; STP-001-A/B interface contract tests |
| SYS-002 | ASIL B (illustrative) | Separate safety partition; fixed-point bounded execution; double-buffered sensor snapshots with sequence counter | STP-002-A/B; STP-010-B; ITP-002-B malformed data injection |
| SYS-003 | ASIL B (illustrative) | Trusted safety partition; CRC-checked NVM data; position range checks before use | STP-003-A/B; ITP-003-A data flow test |
| SYS-004 | ASIL B (illustrative) | Safety partition; independent timing supervision; current sample range checks | STP-004-A/B; STP-010-B |
| SYS-005 | Mixed: ASIL B for safety fault reporting path, QM for convenience diagnostics (illustrative) | Partitioned diagnostics; safety fault flags written through checked interface; DTC storage failure cannot mask safe state | STP-005-A/B; STP-010-B; ITP-012-A |
| SYS-006 | QM | Read-only child-lock status consumed by motion controller; no write access to safety partition memory | STP-006-A; ITP-006-A |
| SYS-007 | QM with ASIL B timeout flag path (illustrative) | Communication partition; E2E-style sequence counter and command validity window; timeout signal checked by safety partition | STP-007-A/B; ITP-007-B |
| SYS-008 | ASIL B for voltage inhibit path, QM for sleep bookkeeping (illustrative) | Independent voltage monitor path; out-of-range default disables drive; partition-protected shared signals | STP-008-A/B; STP-010-B |
| SYS-009 | ASIL B (illustrative) | HAL in safety partition; protected peripheral registers; independent H-bridge fault input can force outputs inactive | STP-009-A/B; ITP-009-B; STP-010-B |
| SYS-010 | ASIL B (illustrative) | Highest-priority supervisor partition with independent watchdog and timing checks; safe-state override path has priority over application drive requests | STP-010-A/B; ATP-NF-002-A |
| SYS-011 | ASIL B for calibration integrity, QM for non-safety logging (illustrative) | CRC-16 plus redundant copies; bounds checks; corrupted data never enables auto-up | STP-011-A; ATP-CN-004-A |

## Restricted Complexity

| Component | Complexity Metric | Value | Threshold | Status |
|-----------|------------------|-------|-----------|--------|
| SYS-001 | Cyclomatic complexity per function | Planned <= 10 | 10 | Planned - verified by static analysis and UTP-001-A/B |
| SYS-002 | Cyclomatic complexity per function | Planned <= 10 | 10 | Planned - verified by static analysis and UTP-003-A/B |
| SYS-003 | Nesting depth | Planned <= 4 | 4 | Planned - verified by static analysis and UTP-005-A/B |
| SYS-004 | Cyclomatic complexity per function | Planned <= 10 | 10 | Planned - verified by static analysis and UTP-006-A/UTP-007-A |
| SYS-010 | Nesting depth | Planned <= 3 | 4 | Planned - verified by static analysis and UTP-014-A/B |

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 11 (11 active, 0 deprecated, 0 suspect) |
| Total Parent Requirements Covered | 28 / 28 (100%) (active items only) |
| Components per Type | Subsystem: 6 \| Module: 3 \| Service: 2 \| Library: 0 |
| **Forward Coverage (REQ to SYS)** | **100%** |

## Derived Requirements

None - all eleven components trace to existing requirements in `requirements.md`. Engineering parameters that are not yet fixed (pinch thresholds, blanking windows, timing budgets, LIN schedule, thermal thresholds, voltage limits) are marked *(illustrative)* and tracked as calibration parameters in the Data Design View and `module-design.md`; they do not create new requirement IDs. Row-by-row linkage between this feature's requirements and the upstream `REQ-BODY-WIN-001..010` block SHALL be confirmed in the handbook window-control page (planned `book/02-domains/body/03-functions/window-control.md`).

## Glossary

| Term | Definition |
|------|-----------|
| HAL | Hardware Abstraction Layer: software interface to Hall capture, H-bridge PWM, current sense, and switch inputs. |
| FFI | Freedom from interference: absence of cascading failures between software elements of different safety integrity. |
| Normalization | Learned mapping between Hall pulse count and physical upper and lower end stops. |
| Pinch zone | Calibrated travel range where closing anti-pinch supervision is active. |
| Blanking window | Start-up or end-stop interval where obstacle detection is masked within regulatory-validated bounds. |
| Safe state | Motor de-energized (H-bridge outputs inactive) and automatic closing inhibited. |
| DTC | Diagnostic Trouble Code stored by the fault manager. |
| Global close | BCM-requested closing of the window with anti-pinch supervision active. |
| UDSonLIN | Unified Diagnostic Services transported over LIN (ISO 14229-7:2022). |
| E2E-style | End-to-end protection style using sequence counter and validity window for internal/bus data integrity *(illustrative implementation)*. |
