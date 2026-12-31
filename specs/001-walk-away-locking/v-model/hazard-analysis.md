# Hazard Analysis (FMEA): Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/v-model/system-design.md`
**Standard**: General-Purpose FMEA with ISO 26262 safety context (ASIL QM per Task.md)

## Overview

This document presents the Failure Mode and Effects Analysis (FMEA) for Walk-Away Locking. Every system component (`SYS-NNN`) from `system-design.md` is assessed for potential failure modes across the operational states defined in the system design. Each hazard receives a unique `HAZ-NNN` identifier and is linked to risk control measures (`REQ-NNN` or `SYS-NNN`), enabling the traceability chain Hazard to Mitigation to Requirement and Test Case (Matrix H in `traceability-matrix.md`).

Walk-away locking is allocated ASIL QM per the Task.md example; it is a convenience and security function that does not implement a vehicle safety goal, but lock-in of an occupant or lock-out of a key fob is treated as a serious misuse and quality concern. The analysis uses the general-purpose FMEA severity and likelihood scales from the V-Model hazard template ([ISO 26262](https://www.iso.org/standard/68383.html), accessed 2026-12-25). Security-related hazards reference the ISO/SAE 21434 TARA and UNECE R155 CSMS context ([ISO/SAE 21434](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms), accessed 2026-12-25). Thresholds and DTC identifiers referenced by mitigations are illustrative engineering assumptions unless cited.

## ID Schema

- **Hazard ID**: `HAZ-{NNN}` - 3-digit zero-padded, sequential (HAZ-001, HAZ-002, ...)
- **ID Lineage**: From `HAZ-001`, read the Mitigation column to find the referenced REQ or SYS identifier. Consult `traceability-matrix.md` (Matrix H) for the full chain to verification test cases.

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
|-------|------------|--------|
| INHIBITED | Walk-away monitoring is not active or locking is suppressed by a precondition or override. | system-design.md Operational States |
| MONITORING | Vehicle parked with all closures closed and at least one authenticated fob inside; walk-away monitoring is armed. | system-design.md Operational States |
| PENDING_LOCK | Last fob exit confirmed; the 2 s lock timer is running and lock eligibility is being verified. | system-design.md Operational States |
| LOCKED | All door modules reported LOCKED with valid latch-switch feedback and confirmation flash issued. | system-design.md Operational States |
| DEGRADED | A communication, localization, actuator or low-voltage fault prevents reliable walk-away locking; manual locking remains available. | system-design.md Operational States |
| ALL | Any operational state or transition covered by the failure mode. | system-design.md Operational States |

## Hazard Register (FMEA)

| HAZ ID | Component | Failure Mode | Operational State | Effect | Severity | Likelihood | Risk Level | Mitigation | Residual Risk |
|--------|-----------|-------------|-------------------|--------|----------|-----------|------------|------------|---------------|
| HAZ-001 | SYS-001 | Walk-away monitoring arms while an occupant is inside and locks the vehicle | MONITORING | Occupant trapped in cabin with heat or CO2 exposure risk; mis-lock incident | Serious | Occasional | Undesirable | REQ-008, REQ-007 | Tolerable - occupant detection inhibits locking and unlock recovery reverses a confirmed mis-lock |
| HAZ-002 | SYS-002 | Fob inside cabin is falsely classified outside due to localization error | MONITORING | Walk-away locks with key fob inside the vehicle causing lock-out | Serious | Occasional | Undesirable | REQ-004, REQ-005, REQ-008 | Tolerable - multi-fob consensus, debounce and mis-lock recovery reduce likelihood |
| HAZ-003 | SYS-002 | Boundary zone oscillation starts the lock timer while the fob is still at the interior edge | PENDING_LOCK | Early or late locking and inconsistent customer-visible behaviour | Minor | Occasional | Tolerable | REQ-004 | Acceptable - 500 ms debounce and 100 mm hysteresis suppress chatter by design |
| HAZ-004 | SYS-003 | Lock timer expires while a door is ajar and a lock command is still issued | PENDING_LOCK | Partial locking, latch or actuator strain and door left unlocked | Minor | Occasional | Tolerable | REQ-003, REQ-006 | Acceptable - door-ajar condition cancels the timer before any command |
| HAZ-005 | SYS-003 | Last fob exit is not detected and walk-away lock is missed | PENDING_LOCK | Vehicle remains unlocked after the owner walks away, increasing theft risk | Minor | Occasional | Tolerable | REQ-002, REQ-NF-001 | Acceptable - exit debounce and timing budget verified on HIL and vehicle |
| HAZ-006 | SYS-004 | Lock command frame is lost or duplicated on the LIN bus and feedback is inconsistent | PENDING_LOCK | Some doors stay unlocked while the BCM reports an incorrect lock result | Minor | Probable | Tolerable | REQ-006, REQ-010, REQ-IF-001 | Tolerable - message counter, checksum, single retry and latch-switch feedback verify the result |
| HAZ-007 | SYS-005 | Door lock actuator stays driven or jams after a lock command | LOCKED | Actuator overheating, battery drain and latch damage | Minor | Occasional | Tolerable | REQ-011, REQ-IF-005, REQ-NF-002 | Acceptable - movement timeout and open-load protection disable the H-bridge |
| HAZ-008 | SYS-005 | Latch switch is stuck closed while the door is actually open | LOCKED | False locked status hides an open door and enables theft | Serious | Remote | Tolerable | REQ-011, REQ-013 | Tolerable - plausibility check flags FAULTED and stores DTC B1A10 |
| HAZ-009 | SYS-006 | Fob localization timeout is interpreted as a fob exit and triggers locking | PENDING_LOCK | False walk-away lock or missed lock when localization is unavailable | Critical | Occasional | Undesirable | REQ-009 | Tolerable - timeout treats position as unknown, inhibits locking and sets DTC B1A00 |
| HAZ-010 | SYS-006 | CAN or LIN timeout is not detected and the feature reports lock success without valid feedback | DEGRADED | False lock confirmation with a door still unlocked | Minor | Occasional | Tolerable | REQ-010, REQ-IF-001 | Acceptable - timeout forces UNKNOWN state and blocks success until valid latch feedback |
| HAZ-011 | SYS-006 | Low-voltage brown-out during lock actuation leaves doors half-locked and loses diagnostic evidence | DEGRADED | Inconsistent door state and missing DTC after voltage recovery | Minor | Occasional | Tolerable | REQ-012, REQ-NF-003 | Acceptable - lock actuation inhibited below 9 V and DTC B1A20 stored |
| HAZ-012 | SYS-007 | Replay or relay attack spoofs fob exit or unlock and leaves the vehicle unsecured | MONITORING | Unauthorized access, theft or spoofed walk-away confirmation | Serious | Occasional | Undesirable | REQ-014, REQ-IF-004, REQ-CN-003, REQ-NF-006 | Tolerable - challenge-response, freshness counter and relay plausibility checks reject the input |
| HAZ-013 | SYS-007 | Security event log is corrupted or overwritten so attacks cannot be investigated | ALL | Delayed incident response and incomplete R155 CSMS evidence | Minor | Remote | Acceptable | REQ-NF-006 | Acceptable - monotonic counter, integrity chain and access-controlled read-out protect the log |
| HAZ-014 | SYS-008 | Corrupted calibration widens the interior zone or changes the lock timer | MONITORING | Mis-lock or missed lock due to invalid thresholds | Serious | Occasional | Undesirable | REQ-015, REQ-CN-004 | Tolerable - CRC-32, range checks and default fallback prevent use of corrupt calibration |
| HAZ-015 | SYS-009 | Walk-away monitoring stays awake after key-off and drains the battery | ALL | Quiescent current above target and discharged 12 V battery | Minor | Frequent | Undesirable | REQ-NF-003 | Tolerable - sleep entry within 500 ms capped by current budget verification |
| HAZ-016 | SYS-009 | Wake-up latency after sleep exceeds the timing budget | PENDING_LOCK | Lock command delayed beyond the 2 s requirement | Minor | Occasional | Tolerable | REQ-NF-001, REQ-NF-003 | Acceptable - wake latency measured against 100 ms and 2 s budgets in HIL test |
| HAZ-017 | SYS-010 | EMC disturbance or task overrun corrupts signals and delays or blocks the lock decision | ALL | Missed or delayed lock and inconsistent platform state | Minor | Occasional | Tolerable | REQ-NF-002, REQ-NF-005, SYS-010 | Acceptable - E2E protection, watchdog and environmental testing mitigate the failure |
| HAZ-018 | SYS-010 | Platform fault in the walk-away software blocks mechanical unlocking | DEGRADED | Occupant cannot exit the vehicle through the door | Critical | Remote | Undesirable | REQ-NF-004, REQ-CN-002 | Tolerable - mechanical unlock path is independent of walk-away software and verified |

## Progressive Deepening (Architecture-Level)

No additional architecture-level hazards identified. Module-level interface and concurrency risks are covered by the integration test cases ITP-001-B, ITP-003-B, ITP-005-A, ITP-007-B, ITP-008-A and ITP-009-A and by the existing system-level hazard entries above.

## Coverage Summary

| Metric | Count |
|--------|-------|
| Total System Components (SYS) | 10 (10 active, 0 deprecated) |
| Components with >=1 HAZ | 10 / 10 (100%) (active items only) |
| Total Hazards (HAZ) | 18 |
| System-level hazards | 18 |
| Architecture-level hazards | 0 (progressive deepening) |

### Severity Distribution

| Severity | Count | Percentage |
|----------|-------|------------|
| Catastrophic | 0 | 0% |
| Critical | 2 | 11% |
| Serious | 5 | 28% |
| Minor | 11 | 61% |
| Negligible | 0 | 0% |

### Risk Level Distribution

| Risk Level | Count | Percentage |
|------------|-------|------------|
| Unacceptable | 0 | 0% |
| Undesirable | 7 | 39% |
| Tolerable | 10 | 56% |
| Acceptable | 1 | 6% |

### Operational State Distribution

| State | Hazard Count |
|-------|-------------|
| INHIBITED | 0 |
| MONITORING | 4 |
| PENDING_LOCK | 6 |
| LOCKED | 2 |
| DEGRADED | 3 |
| ALL | 3 |

## Uncovered Components

None - full coverage achieved.
