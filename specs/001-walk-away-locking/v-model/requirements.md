# V-Model Requirements Specification: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Created**: 2026-12-25
**Status**: Approved
**Source**: `specs/001-walk-away-locking/spec.md`

## Overview

Walk-away locking is a body-domain access and security feature. The Body Control Module (BCM, SWC `SWC-BCM-DOOR`) and the door modules (SWC `SWC-DDM-LOCK`) lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed.

This feature package is derived from the upstream handbook records:

- Stakeholder need `StR-BODY-ACCESS-003` (walk-away locking and anti-lock-in).
- Body function requirement `REQ-BODY-DOOR-014` (Walk-away locking, ASIL QM, verification: HIL test, vehicle test, key-fob range test).
- Body scenarios `SCN-BODY-DOOR-021` (normal walk-away locking after the last key fob leaves the vehicle) and `SCN-BODY-DOOR-022` (walk-away locking inhibited while a door is ajar, including boundary/fault handling).

The 2 s locking threshold is inherited from `REQ-BODY-DOOR-014` and is marked (illustrative) in the handbook; it is not a regulatory limit. All numeric calibration defaults, timeouts and DTC identifiers in this document are engineering assumptions marked (illustrative) unless a source is cited. Functional safety follows the Task.md allocation of ASIL QM ([ISO 26262](https://www.iso.org/standard/68383.html), accessed 2026-12-25); cybersecurity follows [ISO/SAE 21434](https://www.iso.org/standard/70918.html) and [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms) (accessed 2026-12-25).

Existing handbook and ECU context pages: [door control function page](../../../book/02-domains/body/03-functions/door-control.md), [door and access deep dive](../../../book/02-domains/body/deep-dives/door-and-access.md), [BCM README](../../../ecus/bcm/README.md), [SWC-BCM-DOOR](../../../ecus/bcm/swcs/SWC-BCM-DOOR.md), [door module README](../../../ecus/door-module/README.md) and [SWC-DDM-LOCK](../../../ecus/door-module/swcs/SWC-DDM-LOCK.md). The access-and-security function page is still planned at `book/02-domains/body/03-functions/access-and-security.md`.

## Requirements

### Functional Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-001 | When the vehicle power mode is OFF or ACC, all doors, hood and liftgate are closed and latched, and at least one authenticated key fob is inside the interior detection zone, the BCM SHALL arm walk-away monitoring and enter the MONITORING state within 200 ms (illustrative). | P1 | Establishes the precondition for walk-away locking so that the vehicle does not lock before a fob is present inside and the driver has finished the trip (derived from `REQ-BODY-DOOR-014`). | Test |
| REQ-002 | When walk-away monitoring is armed and the last authenticated key fob leaves the interior detection zone while all doors remain closed, the BCM SHALL command all door modules to lock all doors so that every door reports locked within 2 s of the exit event (2 s threshold inherited from `REQ-BODY-DOOR-014`, illustrative; normal scenario `SCN-BODY-DOOR-021`). | P1 | Core walk-away locking behaviour that prevents theft when the owner walks away from the vehicle. | Test |
| REQ-003 | The BCM SHALL inhibit walk-away locking and cancel any pending lock timer while any door, hood or liftgate is ajar or open; when all closures become closed and latched and the last fob is outside the interior zone, the BCM SHALL complete locking within 2 s (boundary/fault scenario `SCN-BODY-DOOR-022`). | P1 | Prevents partial locking, latch damage and lock-out while a door is open; directly implements the inhibited-lock scenario `SCN-BODY-DOOR-022`. | Test |
| REQ-004 | The BCM SHALL classify an authenticated fob as outside the interior zone only after the outside classification persists for the calibrated exit debounce time and the fob crosses the exit hysteresis boundary (defaults 500 ms and 100 mm, illustrative); a fob that re-enters the interior zone before lock confirmation SHALL cancel the pending lock. | P1 | Filters boundary chatter and prevents premature or missing lock decisions when the fob is near the interior zone edge. | Test |
| REQ-005 | The BCM SHALL track all learned key fobs simultaneously and SHALL start walk-away locking only when every learned fob is outside the interior detection zone; any fob remaining inside SHALL inhibit locking. | P1 | Prevents lock-in of a second fob or occupant key while another fob leaves the vehicle. | Test |
| REQ-006 | Upon a walk-away lock decision the BCM SHALL send lock commands to all door modules, verify that each door module reports LOCKED within 1.5 s (illustrative) using latch-switch feedback, retry once on a missing or failed report, and issue one exterior light confirmation flash only after complete success. | P1 | Ensures actuation actually happened, recovers from a single transient failure and gives the driver observable confirmation. | Test |
| REQ-007 | Any exterior unlock request, key-present unlock event, or authenticated fob re-entry into the interior zone before all doors report LOCKED SHALL cancel the pending walk-away lock and leave the vehicle unlocked; a manual lock or unlock command from the driver SHALL take priority over the walk-away timer. | P1 | Prevents fighting the driver and prevents locking a fob back inside the vehicle during the pending-lock window. | Test |
| REQ-008 | The BCM SHALL NOT issue a walk-away lock command if any authenticated fob is detected inside the cabin, if occupant detection reports an occupant, or if any closure is open; if a mis-lock condition is confirmed after a lock command, the BCM SHALL unlock the affected doors and record a diagnostic event. | P1 | Anti-lock-in and mis-lock prevention for people and fobs inside the vehicle. | Test |
| REQ-009 | If the fob localization signal for any learned fob is missing, stale or invalid for longer than 500 ms (illustrative), the BCM SHALL treat fob position as unknown, inhibit walk-away locking, set DTC B1A00 (illustrative), keep manual locking available, and recover automatically when valid localization returns for three consecutive cycles. | P1 | Prevents a timeout from being interpreted as a fob exit and keeps the vehicle usable in a degraded mode. | Test |
| REQ-010 | On CAN or LIN communication timeout (300 ms, illustrative) or invalid alive counter or checksum with any door module or the keyless interface, the BCM SHALL stop issuing new lock commands, attempt one retry after bus recovery, set DTC U1A00 or U1A01 (illustrative identifiers), report door lock state as UNKNOWN, and never report success without valid feedback. | P1 | Prevents false lock confirmation and uncontrolled retries when the network is disturbed. | Test |
| REQ-011 | If a door module reports LOCKED while its latch switch remains OPEN after debounce, or does not reach the commanded lock state after one retry, the BCM SHALL record DTC B1A10 (illustrative), report that door as FAULTED, stop further lock attempts for that door, and keep the remaining door statuses accurate. | P2 | Detects latch switch stuck and actuator failures per door without corrupting the status of healthy doors. | Test |
| REQ-012 | The walk-away locking function SHALL operate within the 9 V to 16 V supply range (illustrative; engineering assumption aligned with the body-domain baseline) and SHALL inhibit lock actuation below 9 V (illustrative), record DTC B1A20 (illustrative), and allow manual locking once voltage recovers. | P2 | Avoids half-locked doors and excessive battery drain under low-voltage conditions. | Test |
| REQ-013 | The BCM SHALL store walk-away locking DTCs in non-volatile memory with status bits, make them readable through UDS ReadDTCInformation (service 0x19) and clearable through ClearDiagnosticInformation (service 0x14), expose lock state, calibration and last walk-away result through UDS Data Identifiers (service 0x22), and door modules SHALL report faults over LIN diagnostic frames. | P2 | Serviceability and auditability of the feature through the standard diagnostic interface ([ISO 14229-1](https://www.iso.org/standard/72439.html), accessed 2026-12-25). | Test |
| REQ-014 | The BCM SHALL accept fob zone and authentication results only from an authenticated, fresh challenge-response exchange with the keyless interface, SHALL reject replayed or stale ranging frames and relay-attack indicators, SHALL inhibit walk-away lock decisions based on unauthenticated fob data, and SHALL log a security event; security engineering SHALL follow ISO/SAE 21434 and UNECE R155 CSMS requirements. | P1 | Mitigates relay, replay and spoofing attacks on keyless access that could leave the vehicle unlocked or allow theft. | Test |
| REQ-015 | The interior zone threshold, boundary hysteresis, exit debounce time, lock timer (default 2 s) and retry count SHALL be stored in non-volatile calibration memory with a CRC and default fallback; values SHALL be readable with UDS service 0x22 and writable with UDS service 0x2E only in a non-default diagnostic session after security access, and out-of-range values SHALL be rejected. | P2 | Allows vehicle-line calibration while protecting safety- and security-relevant parameters from unauthorized or corrupt changes. | Test |

### Non-Functional Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-NF-001 | The end-to-end walk-away lock latency from the last fob exit event to all doors reporting LOCKED SHALL be 2 s or less at the 100th percentile across the operating temperature and voltage range; the allocated budget is 500 ms or less for localization, debounce and decision (illustrative) and 1.5 s or less for LIN command, actuation and feedback (illustrative). | P1 | Makes the 2 s constraint of `REQ-BODY-DOOR-014` verifiable with an explicit timing budget. | Test |
| REQ-NF-002 | Walk-away locking SHALL maintain its specified function across -40 degC to +85 degC (illustrative; engineering assumption aligned with ISO 16750-4) and 9 V to 16 V (illustrative; engineering assumption aligned with ISO 16750-2), and SHALL meet the OEM EMC plan aligned with ISO 11452-2 and ISO 7637-2 (engineering assumption). | P1 | Body electronics must work across the vehicle cabin and door environment and survive conducted and radiated disturbances. | Test |
| REQ-NF-003 | Walk-away monitoring SHALL operate in BCM low-power mode with a quiescent-current contribution of 5 mA or less (illustrative), wake to evaluate a fob event within 100 ms (illustrative), and enter sleep within 500 ms after monitoring exits (illustrative). | P2 | Limits key-off battery drain while keeping wake-up fast enough for the 2 s locking budget. | Test |
| REQ-NF-004 | Walk-away locking is allocated ASIL QM per the Task.md example and SHALL be developed with ISO 26262-6 quality processes; no software fault shall prevent mechanical unlocking with the physical key or interior handle, and unintended locking SHALL be treated as a mis-lock prevention concern. | P1 | Records the QM allocation, the quality process and the independent mechanical safe state. | Inspection |
| REQ-NF-005 | The BCM walk-away software SHALL run as AUTOSAR Classic Platform runnables on a 20 ms cyclic task (illustrative), with bounded worst-case execution time of 5 ms or less per cycle (illustrative), no dynamic memory allocation after initialization, and end-to-end protection (alive counter and CRC) on safety-relevant signals ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). | P1 | Deterministic scheduling and protected signals are required for a predictable body ECU software platform. | Analysis |
| REQ-NF-006 | The BCM SHALL record security events (authentication failure, replay rejection, abnormal ranging or relay indicator, configuration write) in a non-volatile tamper-evident log with monotonic counter and access control, and SHALL retain at least the last 32 events (illustrative) for read-out through UDS in an authorized session. | P1 | Provides post-incident evidence for the cybersecurity monitoring required by ISO/SAE 21434 and UNECE R155. | Test |

### Interface Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-IF-001 | The BCM as LIN master and each door module as LIN slave SHALL exchange lock and unlock command frames and lock-state and latch-switch status frames per LIN 2.2A at a 100 ms schedule (illustrative), with message counter and checksum; a missing frame for 300 ms (illustrative) SHALL be treated as a communication fault. | P1 | Defines the BCM-to-door-module LIN contract used to execute and verify lock commands ([LIN specifications](https://www.lin-cia.org/), accessed 2026-12-25). | Test |
| REQ-IF-002 | The BCM SHALL receive authenticated fob zone and authentication result signals and vehicle power-mode signals and publish lock state and walk-away result on CAN FD (ISO 11898) with alive counter and CRC, a 50 ms cycle time (illustrative), and a receive timeout of 300 ms (illustrative). | P1 | Defines the vehicle-network contract to the keyless interface and gateway. | Test |
| REQ-IF-003 | The BCM SHALL support UDS (ISO 14229-1) services 0x19, 0x14, 0x22, 0x2E and 0x27 over the diagnostic transport with session and security-access gating for writes, and SHALL support LIN diagnostic frames for door-module fault read-out. | P1 | Standardized diagnostics are required for service, end-of-line test and fault read-out. | Test |
| REQ-IF-004 | The keyless interface SHALL provide, for each learned fob, fob ID, zone classification (INTERIOR, BOUNDARY or EXTERIOR), authentication status, freshness counter and timestamp at a 20 ms update period (illustrative); samples older than 300 ms (illustrative) SHALL be marked invalid. | P1 | Defines the fob localization data contract consumed by the debounce and consensus logic. | Test |
| REQ-IF-005 | Each door module SHALL drive the lock actuator through a protected H-bridge output, debounce the latch switch for 10 ms (illustrative), and report actuator open-load or short-circuit and switch plausibility faults to the BCM. | P2 | Defines the door-module hardware/software boundary and the local fault signals used for diagnostics. | Test |

### Constraint Requirements

| ID | Description | Priority | Rationale | Verification Method |
|----|-------------|----------|-----------|---------------------|
| REQ-CN-001 | All doors SHALL be locked no later than 2 s after the last key fob leaves the interior detection zone with all doors closed; this threshold is inherited from `REQ-BODY-DOOR-014` (illustrative, to be confirmed by timing analysis) and SHALL NOT be relaxed without updating the upstream requirement and scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`. | P1 | Preserves the canonical upstream threshold and traceability to the body handbook. | Inspection |
| REQ-CN-002 | The feature SHALL be developed and verified as ASIL QM software in accordance with the ISO 26262-6 quality process, with the mechanical unlock path remaining independent of walk-away software. | P1 | Records the safety allocation from Task.md and the independent mechanical safe state. | Inspection |
| REQ-CN-003 | The feature SHALL be subject to a threat analysis and risk assessment (TARA) and cybersecurity verification per ISO/SAE 21434 and the UNECE R155 CSMS; relay, replay and spoofing threats SHALL be assessed before release. | P1 | Access and security functions are exposed to wireless attack surfaces and require a cybersecurity case. | Inspection |
| REQ-CN-004 | Calibration parameters SHALL be stored in non-volatile memory with CRC-32 integrity protection and range checks at startup and before use; invalid or missing calibration SHALL fall back to documented defaults (2 s lock timer, 500 ms exit debounce, 100 mm hysteresis, illustrative) and set a DTC. | P2 | Prevents corrupt calibration from causing mis-lock or missed lock. | Inspection |

## Assumptions

- The 2 s lock threshold, 500 ms exit debounce, 100 mm hysteresis, 300 ms communication timeouts, 20 ms task period, 5 ms WCET, 9 V to 16 V range, -40 degC to +85 degC range, current limits and all DTC identifiers used above are illustrative engineering assumptions unless a public source is cited; they must be confirmed by the owning ECU teams and the vehicle timing analysis.
- The BCM is the LIN master for the door modules and receives authenticated fob localization results from a keyless entry/ranging subsystem over CAN FD (or an equivalent gateway path); the exact network topology is an engineering assumption for this baseline.
- `REQ-BODY-DOOR-014` is ASIL QM per the Task.md example and is owned by the body access-and-security function page (planned path `book/02-domains/body/03-functions/access-and-security.md`); this feature does not re-open the upstream ASIL allocation.
- The mechanical unlock path (physical key and interior door handle) is independent of the walk-away software and remains available in all degraded states.
- The numeric security-event capacity, calibration ranges and DTC identifiers are baseline values for specification and HIL test design, not production values.

## Dependencies

- Upstream stakeholder need `StR-BODY-ACCESS-003` and body requirement `REQ-BODY-DOOR-014` with scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`.
- SWC `SWC-BCM-DOOR` on the BCM and SWC `SWC-DDM-LOCK` on each door module (planned ECU paths `ecus/bcm/` and `ecus/door-module/`).
- Keyless entry and fob localization subsystem providing authenticated zone results.
- Vehicle power-mode management, occupant detection and exterior lighting confirmation function.
- Diagnostic stack supporting ISO 14229-1 UDS services 0x14, 0x19, 0x22, 0x27 and 0x2E, and LIN diagnostic frames.

## References

| Source | URL | Accessed |
|---|---|---|
| ISO 26262 (road vehicles functional safety) | https://www.iso.org/standard/68383.html | 2026-12-25 |
| ISO/SAE 21434 (road vehicles cybersecurity engineering) | https://www.iso.org/standard/70918.html | 2026-12-25 |
| UNECE Regulation No. 155 (cybersecurity and CSMS) | https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms | 2026-12-25 |
| ISO 14229-1 (UDS) | https://www.iso.org/standard/72439.html | 2026-12-25 |
| AUTOSAR Classic Platform | https://www.autosar.org/standards/classic-platform/ | 2026-12-25 |
| LIN Consortium specifications (LIN 2.2A) | https://www.lin-cia.org/ | 2026-12-25 |

## Glossary

| Term | Definition |
|------|-----------|
| Walk-away locking | Automatic locking of all doors after the last authenticated fob leaves the interior zone and all doors are closed. |
| Interior detection zone | Calibrated cabin region in which a fob is classified as inside the vehicle. |
| Boundary zone | Hysteresis band between the interior and exterior zones used to debounce zone transitions. |
| Mis-lock | Locking that traps a fob or occupant inside the vehicle or locks with a closure open. |
| BCM | Body Control Module hosting SWC-BCM-DOOR. |
| Door module | Door ECU hosting SWC-DDM-LOCK. |
| DTC | Diagnostic Trouble Code stored in non-volatile memory. |
| NVM | Non-volatile memory used for calibration and diagnostic data. |

---

**Total Requirements**: 30 (30 active, 0 deprecated)
**By Priority**: P1: 24 | P2: 6 | P3: 0
**By Verification Method**: Test: 24 | Inspection: 5 | Analysis: 1 | Demonstration: 0
