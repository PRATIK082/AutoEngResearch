# Hazard Analysis (FMEA): Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/003-anti-pinch-window/v-model/system-design.md`
**Standard**: General-Purpose FMEA with ISO 26262-3 HARA-style classification (illustrative; ASIL B is an engineering assumption pending the door-module HARA per [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25)

## Overview

This document presents the Failure Mode and Effects Analysis (FMEA) for the Power Window Anti-Pinch and One-Touch Control feature. Every system component (`SYS-001` to `SYS-011`) from `system-design.md` is assessed for potential failure modes across the operational states defined in the system design. Each hazard receives a unique `HAZ-NNN` identifier and is linked to risk control measures (`REQ-NNN` / `SYS-NNN`), enabling the traceability chain: Hazard to Mitigation to Requirement to Test Case (Matrix H in `traceability-matrix.md`).

The regulatory context is FMVSS No. 118 S5.1/S5.2 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118), accessed 2026-12-25) and UNECE R21 paragraph 5.8 ([UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25); the 100 N closing-force limit is normative in those regulations, while the design margins, debounce times, and diagnostic thresholds referenced by mitigation requirements are *(illustrative)*. Field lessons from [PP-BODY-003](../../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) (false reversal from cold seals, stale normalization, and low voltage) are treated as hazards in this analysis.

## ID Schema

- **Hazard ID**: `HAZ-{NNN}` - 3-digit zero-padded, sequential (HAZ-001, HAZ-002, ...)
- **ID Lineage**: From `HAZ-001`, read the Mitigation column to find `REQ-NNN` / `SYS-NNN`. Consult `traceability-matrix.md` (Matrix H) for the full chain to verification test cases.
- **Operational State**: uppercase state name from the Operational States table in `system-design.md`, or `ALL` when the failure mode is state-independent.

## Risk Matrix Definition

### Severity Scale

| Level | Definition |
|-------|-----------|
| Catastrophic | Death or permanent injury; complete system destruction |
| Critical | Severe injury or major system damage; immediate intervention required |
| Serious | Moderate injury or significant degradation; medical attention needed |
| Minor | Slight injury or minor degradation; first aid sufficient |
| Negligible | No injury; cosmetic or inconvenience-level impact |

### Likelihood Scale

| Level | Definition |
|-------|-----------|
| Frequent | Likely to occur often; continuously experienced |
| Probable | Will occur several times; expected to occur |
| Occasional | Likely to occur sometime; can reasonably be expected |
| Remote | Unlikely but possible; could occur in the life of the system |
| Improbable | So unlikely it can be assumed it will not occur |

### Risk Matrix (Severity x Likelihood)

| | Frequent | Probable | Occasional | Remote | Improbable |
|---|---|---|---|---|---|
| **Catastrophic** | Unacceptable | Unacceptable | Unacceptable | Undesirable | Undesirable |
| **Critical** | Unacceptable | Unacceptable | Undesirable | Undesirable | Tolerable |
| **Serious** | Unacceptable | Undesirable | Undesirable | Tolerable | Tolerable |
| **Minor** | Undesirable | Tolerable | Tolerable | Acceptable | Acceptable |
| **Negligible** | Tolerable | Acceptable | Acceptable | Acceptable | Acceptable |

## Operational States Reference

| State | Description | Source |
|-------|-------------|--------|
| OFF | Supply removed or below reset threshold; motor de-energized; NVM retained | system-design.md §Operational States |
| STANDBY | Low-power awake-idle state; motor de-energized; wake sources armed | system-design.md §Operational States |
| READY | Initialized and idle; commands accepted with preconditions enforced | system-design.md §Operational States |
| MOVING_UP | Motor driving upward; anti-pinch supervision active | system-design.md §Operational States |
| MOVING_DOWN | Motor driving downward; stall and end-stop supervision active | system-design.md §Operational States |
| REVERSING | Obstacle qualified; motor reversing to release position | system-design.md §Operational States |
| DEGRADED | Limited operation with auto-up and global close inhibited | system-design.md §Operational States |
| FAULT | Critical fault; motor de-energized and service recovery required | system-design.md §Operational States |

## Hazard Register (FMEA)

| HAZ ID | Component | Failure Mode | Operational State | Effect | Severity | Likelihood | Risk Level | Mitigation | Residual Risk |
|--------|-----------|-------------|-------------------|--------|----------|-----------|------------|------------|---------------|
| HAZ-001 | SYS-001 | Unintended closing motion due to stuck switch, spurious LIN command, or state-machine fault | MOVING_UP | Window closes on an occupant without a valid request | Critical | Occasional | Undesirable | REQ-001, REQ-002, REQ-004, REQ-015, SYS-001 | Tolerable - command debounce, priority arbitration, and anti-pinch supervision reduce severity; validation by ATP-001-A, ATP-004-A, ATP-015-A |
| HAZ-002 | SYS-001 | Failure to stop at the learned end stop causing motor overrun or regulator overstress | MOVING_UP | Mechanical damage and unexpected motion at end of travel | Minor | Occasional | Tolerable | REQ-001, REQ-006, SYS-001 | Acceptable - end-stop detection and stall protection limit overrun; validation by ATP-001-A, ATP-006-A |
| HAZ-003 | SYS-002 | Anti-pinch fails to detect an obstacle during closing (missed reversal) | MOVING_UP | Occupant entrapment with closing force above 100 N and failure to reopen | Critical | Occasional | Undesirable | REQ-004, REQ-005, REQ-CN-002, SYS-002, SYS-010 | Tolerable - dual Hall/current detection, plausibility supervision, and regulatory testing; validation by ATP-004-A, ATP-CN-002-A, STP-002-A |
| HAZ-004 | SYS-002 | False reversal during normal closing with no obstacle (cold seal, low voltage, Hall glitch) | MOVING_UP | Window unexpectedly reopens, impairing visibility and driver distraction | Serious | Occasional | Undesirable | REQ-004, REQ-005, REQ-006, REQ-NF-003, SYS-002 | Tolerable - temperature/voltage compensation, event qualification, and pinch-zone validation; validation by ATP-004-B, ATP-NF-003-A, STP-002-B |
| HAZ-005 | SYS-003 | Position drift or invalid normalization enables auto-up with misaligned pinch zone | READY | Anti-pinch blanking or zone boundaries are wrong, allowing missed detection | Critical | Occasional | Undesirable | REQ-005, REQ-006, REQ-CN-004, SYS-003 | Tolerable - normalization-valid gating and CRC-protected learned data; validation by ATP-006-A, ATP-006-B, ATP-CN-004-A |
| HAZ-006 | SYS-003 | Incorrect pinch-zone boundary or pulse count due to Hall pulse loss or miscount | MOVING_UP | Missed reversal near the upper seal or false reversal during normal travel | Critical | Remote | Undesirable | REQ-004, REQ-006, REQ-010, SYS-003 | Tolerable - Hall plausibility, normalization checks, and downgrade to manual-only; validation by ATP-010-A, STP-003-A, STP-003-B |
| HAZ-007 | SYS-004 | Thermal protection fails to derate or inhibit, leading to motor overheating | MOVING_UP | Winding insulation damage, smoke, or fire risk | Serious | Remote | Tolerable | REQ-007, SYS-004 | Tolerable - thermal model, independent current limit, and thermal DTC; validation by ATP-007-A, STP-004-A |
| HAZ-008 | SYS-004 | Stall not detected during a blocked window, causing continuous locked-rotor current | MOVING_UP | Overheating of motor, wiring, and H-bridge; possible fire | Serious | Occasional | Undesirable | REQ-007, REQ-009, SYS-004 | Tolerable - stall timeout, current threshold, and thermal backup; validation by ATP-009-A, STP-004-B |
| HAZ-009 | SYS-005 | Fault is not stored or degraded mode is not entered after Hall or driver fault | MOVING_UP | Anti-pinch sensing is unavailable while auto-up remains enabled without warning | Critical | Occasional | Undesirable | REQ-010, REQ-NF-004, SYS-005 | Tolerable - fault debounce, DTC storage, and cross-check by safety supervisor; validation by ATP-010-A, ATP-010-B, STP-005-A |
| HAZ-010 | SYS-006 | Child-lock state is ignored or stale, allowing a rear local switch to move the window | READY | Child can operate rear window and become entrapped or injured | Serious | Occasional | Undesirable | REQ-008, REQ-004, SYS-006 | Tolerable - fails-locked default, LIN freshness check, and anti-pinch still active; validation by ATP-008-A, STP-006-A |
| HAZ-011 | SYS-007 | LIN frame corruption or communication loss causes unintended motion or fails to stop a command | MOVING_UP | Uncommanded or unstoppable window motion until timeout | Serious | Occasional | Undesirable | REQ-010, REQ-011, REQ-IF-001, SYS-007 | Tolerable - checksum/PID validation, sequence validity, and 300 ms timeout safe stop; validation by ATP-011-A, ATP-011-B, STP-007-B |
| HAZ-012 | SYS-008 | Supply drop or brownout resets MCU during motor drive or corrupts state | MOVING_UP | Uncontrolled H-bridge output or loss of calibration/position | Serious | Occasional | Undesirable | REQ-006, REQ-012, REQ-CN-001, SYS-008 | Tolerable - H-bridge reset-safe outputs, UVLO inhibit, and normalization invalidation; validation by ATP-012-A, ATP-012-B, STP-008-B |
| HAZ-013 | SYS-009 | Hall-sensor loss or H-bridge MOSFET short causes loss of feedback or continuous motor drive | MOVING_UP | Loss of position/current feedback or uncontrolled motor energization | Critical | Occasional | Undesirable | REQ-009, REQ-010, REQ-IF-002, REQ-IF-003, SYS-009 | Tolerable - H-bridge fault input, independent gate shutdown, and Hall plausibility; validation by ATP-010-A, ATP-IF-002-A, ATP-IF-003-A, STP-009-B |
| HAZ-014 | SYS-010 | FFI failure: QM task overrun or memory corruption disturbs anti-pinch timing or state | MOVING_UP | Delayed reversal and closing force above the regulated limit | Critical | Remote | Undesirable | REQ-NF-002, REQ-CN-003, SYS-010 | Tolerable - MPU partitioning, timing monitor, and independent watchdog; validation by ATP-NF-002-A, STP-010-B |
| HAZ-015 | SYS-010 | Watchdog failure or safe-state override path fails so motor stays energized after a fault | ALL | Motor remains energized after a critical fault, causing overheating or motion | Serious | Remote | Tolerable | REQ-010, REQ-NF-002, SYS-010, SYS-009 | Tolerable - independent watchdog, safe-state path verification, and reset-safe actuator stage; validation by STP-010-A, ATP-NF-002-A |
| HAZ-016 | SYS-011 | NVM corruption of calibration or learned end stops silently changes thresholds or validity | READY | Auto-up may run with invalid thresholds or be silently unavailable | Serious | Occasional | Undesirable | REQ-006, REQ-CN-004, SYS-011 | Tolerable - CRC-16, redundant copies, bounds checks, and fail-safe defaults; validation by ATP-CN-004-A, STP-011-A |
| HAZ-017 | SYS-011 | NVM write failure loses learned position or DTC data across sleep or power cycle | STANDBY | Auto-up unavailable after wake or diagnostics history lost | Minor | Occasional | Tolerable | REQ-013, REQ-CN-004, SYS-011 | Acceptable - safe default requires relearning and DTC write failure is reported; validation by ATP-013-A, STP-011-A |

## Progressive Deepening (Architecture-Level)

Architecture-level hazards are appended to the register above. `HAZ-014` captures the architecture-level freedom-from-interference failure between the ASIL B supervision partition (`ARCH-010`) and QM convenience functions; `HAZ-015` captures the architecture-level watchdog and safe-state override path failure spanning `ARCH-010`, `ARCH-013`, and `ARCH-009`. Both reference `SYS-010` as the parent system component in the register so coverage remains anchored at system level, with the architecture module names recorded in the failure mode text.

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 11 (11 active, 0 deprecated) |
| Components with >=1 HAZ | 11 / 11 (100%) (active items only) |
| Total Hazards (HAZ) | 17 |
| System-level hazards | 15 |
| Architecture-level hazards | 2 (progressive deepening) |

### Severity Distribution

| Severity | Count | Percentage |
|----------|-------|------------|
| Catastrophic | 0 | 0% |
| Critical | 7 | 41% |
| Serious | 8 | 47% |
| Minor | 2 | 12% |
| Negligible | 0 | 0% |

### Risk Level Distribution

| Risk Level | Count | Percentage |
|------------|-------|------------|
| Unacceptable | 0 | 0% |
| Undesirable | 13 | 76% |
| Tolerable | 4 | 24% |
| Acceptable | 0 | 0% |

### Operational State Distribution

| State | Hazard Count |
|-------|-------------|
| MOVING_UP | 12 |
| READY | 3 |
| STANDBY | 1 |
| ALL | 1 |
| OFF | 0 |
| MOVING_DOWN | 0 |
| REVERSING | 0 |
| DEGRADED | 0 |
| FAULT | 0 |

## Uncovered Components

None - full coverage achieved.
