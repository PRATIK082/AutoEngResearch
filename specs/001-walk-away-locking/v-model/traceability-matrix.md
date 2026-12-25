# Traceability Matrix: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`
**Status**: Approved

**Generated**: 2026-12-25
**Source**: `specs/001-walk-away-locking/v-model/`

## Matrix A — Validation (User View)

| Requirement ID | Requirement Description | Test Case ID (ATP) | Validation Condition | Scenario ID (SCN) | Status |
|----------------|------------------------|--------------------|----------------------|--------------------|--------|
| **REQ-001** | When the vehicle power mode is OFF or ACC, all doors, hood and liftgate are closed and latched, and at least one authenticated key fob is inside the interior detection zone, the BCM SHALL arm walk-away monitoring and enter the MONITORING state within 200 ms (illustrative). | ATP-001-A | Arming preconditions and entry latency | SCN-001-A1 | ⬜ Untested |
| | | ATP-001-A | Arming preconditions and entry latency | SCN-001-A2 | ⬜ Untested |
| **REQ-002** | When walk-away monitoring is armed and the last authenticated key fob leaves the interior detection zone while all doors remain closed, the BCM SHALL command all door modules to lock all doors so that every door reports locked within 2 s of the exit event (2 s threshold inherited from `REQ-BODY-DOOR-014`, illustrative; normal scenario `SCN-BODY-DOOR-021`). | ATP-002-A | Last fob exit locks all doors within 2 s | SCN-002-A1 | ⬜ Untested |
| | | ATP-002-A | Last fob exit locks all doors within 2 s | SCN-002-A2 | ⬜ Untested |
| **REQ-003** | The BCM SHALL inhibit walk-away locking and cancel any pending lock timer while any door, hood or liftgate is ajar or open; when all closures become closed and latched and the last fob is outside the interior zone, the BCM SHALL complete locking within 2 s (boundary/fault scenario `SCN-BODY-DOOR-022`). | ATP-003-A | Inhibit while a door is ajar and resume after closure | SCN-003-A1 | ⬜ Untested |
| | | ATP-003-A | Inhibit while a door is ajar and resume after closure | SCN-003-A2 | ⬜ Untested |
| **REQ-004** | The BCM SHALL classify an authenticated fob as outside the interior zone only after the outside classification persists for the calibrated exit debounce time and the fob crosses the exit hysteresis boundary (defaults 500 ms and 100 mm, illustrative); a fob that re-enters the interior zone before lock confirmation SHALL cancel the pending lock. | ATP-004-A | Boundary debounce, hysteresis and re-entry cancellation | SCN-004-A1 | ⬜ Untested |
| | | ATP-004-A | Boundary debounce, hysteresis and re-entry cancellation | SCN-004-A2 | ⬜ Untested |
| | | ATP-004-A | Boundary debounce, hysteresis and re-entry cancellation | SCN-004-A3 | ⬜ Untested |
| **REQ-005** | The BCM SHALL track all learned key fobs simultaneously and SHALL start walk-away locking only when every learned fob is outside the interior detection zone; any fob remaining inside SHALL inhibit locking. | ATP-005-A | All learned fobs must leave the interior zone | SCN-005-A1 | ⬜ Untested |
| | | ATP-005-A | All learned fobs must leave the interior zone | SCN-005-A2 | ⬜ Untested |
| **REQ-006** | Upon a walk-away lock decision the BCM SHALL send lock commands to all door modules, verify that each door module reports LOCKED within 1.5 s (illustrative) using latch-switch feedback, retry once on a missing or failed report, and issue one exterior light confirmation flash only after complete success. | ATP-006-A | Lock command distribution, feedback check, retry and flash | SCN-006-A1 | ⬜ Untested |
| | | ATP-006-A | Lock command distribution, feedback check, retry and flash | SCN-006-A2 | ⬜ Untested |
| **REQ-007** | Any exterior unlock request, key-present unlock event, or authenticated fob re-entry into the interior zone before all doors report LOCKED SHALL cancel the pending walk-away lock and leave the vehicle unlocked; a manual lock or unlock command from the driver SHALL take priority over the walk-away timer. | ATP-007-A | Driver override takes priority over pending walk-away lock | SCN-007-A1 | ⬜ Untested |
| | | ATP-007-A | Driver override takes priority over pending walk-away lock | SCN-007-A2 | ⬜ Untested |
| **REQ-008** | The BCM SHALL NOT issue a walk-away lock command if any authenticated fob is detected inside the cabin, if occupant detection reports an occupant, or if any closure is open; if a mis-lock condition is confirmed after a lock command, the BCM SHALL unlock the affected doors and record a diagnostic event. | ATP-008-A | Occupant or fob inside prevents lock and triggers unlock recovery | SCN-008-A1 | ⬜ Untested |
| | | ATP-008-A | Occupant or fob inside prevents lock and triggers unlock recovery | SCN-008-A2 | ⬜ Untested |
| **REQ-009** | If the fob localization signal for any learned fob is missing, stale or invalid for longer than 500 ms (illustrative), the BCM SHALL treat fob position as unknown, inhibit walk-away locking, set DTC B1A00 (illustrative), keep manual locking available, and recover automatically when valid localization returns for three consecutive cycles. | ATP-009-A | Timeout inhibits locking, sets DTC and self-recovers | SCN-009-A1 | ⬜ Untested |
| | | ATP-009-A | Timeout inhibits locking, sets DTC and self-recovers | SCN-009-A2 | ⬜ Untested |
| **REQ-010** | On CAN or LIN communication timeout (300 ms, illustrative) or invalid alive counter or checksum with any door module or the keyless interface, the BCM SHALL stop issuing new lock commands, attempt one retry after bus recovery, set DTC U1A00 or U1A01 (illustrative identifiers), report door lock state as UNKNOWN, and never report success without valid feedback. | ATP-010-A | CAN and LIN timeout or invalid frame handling | SCN-010-A1 | ⬜ Untested |
| | | ATP-010-A | CAN and LIN timeout or invalid frame handling | SCN-010-A2 | ⬜ Untested |
| **REQ-011** | If a door module reports LOCKED while its latch switch remains OPEN after debounce, or does not reach the commanded lock state after one retry, the BCM SHALL record DTC B1A10 (illustrative), report that door as FAULTED, stop further lock attempts for that door, and keep the remaining door statuses accurate. | ATP-011-A | Plausibility fault detection per door | SCN-011-A1 | ⬜ Untested |
| | | ATP-011-A | Plausibility fault detection per door | SCN-011-A2 | ⬜ Untested |
| **REQ-012** | The walk-away locking function SHALL operate within the 9 V to 16 V supply range (illustrative; engineering assumption aligned with the body-domain baseline) and SHALL inhibit lock actuation below 9 V (illustrative), record DTC B1A20 (illustrative), and allow manual locking once voltage recovers. | ATP-012-A | Operation at 9 V and inhibition below 9 V | SCN-012-A1 | ⬜ Untested |
| | | ATP-012-A | Operation at 9 V and inhibition below 9 V | SCN-012-A2 | ⬜ Untested |
| **REQ-013** | The BCM SHALL store walk-away locking DTCs in non-volatile memory with status bits, make them readable through UDS ReadDTCInformation (service 0x19) and clearable through ClearDiagnosticInformation (service 0x14), expose lock state, calibration and last walk-away result through UDS Data Identifiers (service 0x22), and door modules SHALL report faults over LIN diagnostic frames. | ATP-013-A | DTC read and clear, DID read-out and LIN diagnostics | SCN-013-A1 | ⬜ Untested |
| | | ATP-013-A | DTC read and clear, DID read-out and LIN diagnostics | SCN-013-A2 | ⬜ Untested |
| **REQ-014** | The BCM SHALL accept fob zone and authentication results only from an authenticated, fresh challenge-response exchange with the keyless interface, SHALL reject replayed or stale ranging frames and relay-attack indicators, SHALL inhibit walk-away lock decisions based on unauthenticated fob data, and SHALL log a security event; security engineering SHALL follow ISO/SAE 21434 and UNECE R155 CSMS requirements. | ATP-014-A | Replay rejection and relay-attack inhibition | SCN-014-A1 | ⬜ Untested |
| | | ATP-014-A | Replay rejection and relay-attack inhibition | SCN-014-A2 | ⬜ Untested |
| **REQ-015** | The interior zone threshold, boundary hysteresis, exit debounce time, lock timer (default 2 s) and retry count SHALL be stored in non-volatile calibration memory with a CRC and default fallback; values SHALL be readable with UDS service 0x22 and writable with UDS service 0x2E only in a non-default diagnostic session after security access, and out-of-range values SHALL be rejected. | ATP-015-A | Authorized calibration and bounds checking | SCN-015-A1 | ⬜ Untested |
| | | ATP-015-A | Authorized calibration and bounds checking | SCN-015-A2 | ⬜ Untested |
| **REQ-CN-001** | All doors SHALL be locked no later than 2 s after the last key fob leaves the interior detection zone with all doors closed; this threshold is inherited from `REQ-BODY-DOOR-014` (illustrative, to be confirmed by timing analysis) and SHALL NOT be relaxed without updating the upstream requirement and scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`. | ATP-CN-001-A | 2 s constraint conformance and upstream traceability | SCN-CN-001-A1 | ⬜ Untested |
| | | ATP-CN-001-A | 2 s constraint conformance and upstream traceability | SCN-CN-001-A2 | ⬜ Untested |
| **REQ-CN-002** | The feature SHALL be developed and verified as ASIL QM software in accordance with the ISO 26262-6 quality process, with the mechanical unlock path remaining independent of walk-away software. | ATP-CN-002-A | ISO 26262-6 quality process and independent unlock path | SCN-CN-002-A1 | ⬜ Untested |
| | | ATP-CN-002-A | ISO 26262-6 quality process and independent unlock path | SCN-CN-002-A2 | ⬜ Untested |
| **REQ-CN-003** | The feature SHALL be subject to a threat analysis and risk assessment (TARA) and cybersecurity verification per ISO/SAE 21434 and the UNECE R155 CSMS; relay, replay and spoofing threats SHALL be assessed before release. | ATP-CN-003-A | TARA and UNECE R155 CSMS evidence | SCN-CN-003-A1 | ⬜ Untested |
| | | ATP-CN-003-A | TARA and UNECE R155 CSMS evidence | SCN-CN-003-A2 | ⬜ Untested |
| **REQ-CN-004** | Calibration parameters SHALL be stored in non-volatile memory with CRC-32 integrity protection and range checks at startup and before use; invalid or missing calibration SHALL fall back to documented defaults (2 s lock timer, 500 ms exit debounce, 100 mm hysteresis, illustrative) and set a DTC. | ATP-CN-004-A | CRC, range checks and default fallback | SCN-CN-004-A1 | ⬜ Untested |
| | | ATP-CN-004-A | CRC, range checks and default fallback | SCN-CN-004-A2 | ⬜ Untested |
| **REQ-IF-001** | The BCM as LIN master and each door module as LIN slave SHALL exchange lock and unlock command frames and lock-state and latch-switch status frames per LIN 2.2A at a 100 ms schedule (illustrative), with message counter and checksum; a missing frame for 300 ms (illustrative) SHALL be treated as a communication fault. | ATP-IF-001-A | LIN frame schedule, counter, checksum and timeout | SCN-IF-001-A1 | ⬜ Untested |
| | | ATP-IF-001-A | LIN frame schedule, counter, checksum and timeout | SCN-IF-001-A2 | ⬜ Untested |
| **REQ-IF-002** | The BCM SHALL receive authenticated fob zone and authentication result signals and vehicle power-mode signals and publish lock state and walk-away result on CAN FD (ISO 11898) with alive counter and CRC, a 50 ms cycle time (illustrative), and a receive timeout of 300 ms (illustrative). | ATP-IF-002-A | CAN FD signal contract, alive counter, CRC and timeout | SCN-IF-002-A1 | ⬜ Untested |
| | | ATP-IF-002-A | CAN FD signal contract, alive counter, CRC and timeout | SCN-IF-002-A2 | ⬜ Untested |
| **REQ-IF-003** | The BCM SHALL support UDS (ISO 14229-1) services 0x19, 0x14, 0x22, 0x2E and 0x27 over the diagnostic transport with session and security-access gating for writes, and SHALL support LIN diagnostic frames for door-module fault read-out. | ATP-IF-003-A | UDS services and diagnostic access gating | SCN-IF-003-A1 | ⬜ Untested |
| | | ATP-IF-003-A | UDS services and diagnostic access gating | SCN-IF-003-A2 | ⬜ Untested |
| **REQ-IF-004** | The keyless interface SHALL provide, for each learned fob, fob ID, zone classification (INTERIOR, BOUNDARY or EXTERIOR), authentication status, freshness counter and timestamp at a 20 ms update period (illustrative); samples older than 300 ms (illustrative) SHALL be marked invalid. | ATP-IF-004-A | Fob sample format, freshness and validity | SCN-IF-004-A1 | ⬜ Untested |
| | | ATP-IF-004-A | Fob sample format, freshness and validity | SCN-IF-004-A2 | ⬜ Untested |
| **REQ-IF-005** | Each door module SHALL drive the lock actuator through a protected H-bridge output, debounce the latch switch for 10 ms (illustrative), and report actuator open-load or short-circuit and switch plausibility faults to the BCM. | ATP-IF-005-A | Actuator drive, switch debounce and fault reporting | SCN-IF-005-A1 | ⬜ Untested |
| | | ATP-IF-005-A | Actuator drive, switch debounce and fault reporting | SCN-IF-005-A2 | ⬜ Untested |
| **REQ-NF-001** | The end-to-end walk-away lock latency from the last fob exit event to all doors reporting LOCKED SHALL be 2 s or less at the 100th percentile across the operating temperature and voltage range; the allocated budget is 500 ms or less for localization, debounce and decision (illustrative) and 1.5 s or less for LIN command, actuation and feedback (illustrative). | ATP-NF-001-A | End-to-end latency measurement | SCN-NF-001-A1 | ⬜ Untested |
| | | ATP-NF-001-A | End-to-end latency measurement | SCN-NF-001-A2 | ⬜ Untested |
| **REQ-NF-002** | Walk-away locking SHALL maintain its specified function across -40 degC to +85 degC (illustrative; engineering assumption aligned with ISO 16750-4) and 9 V to 16 V (illustrative; engineering assumption aligned with ISO 16750-2), and SHALL meet the OEM EMC plan aligned with ISO 11452-2 and ISO 7637-2 (engineering assumption). | ATP-NF-002-A | Temperature, voltage and EMC disturbance | SCN-NF-002-A1 | ⬜ Untested |
| **REQ-NF-003** | Walk-away monitoring SHALL operate in BCM low-power mode with a quiescent-current contribution of 5 mA or less (illustrative), wake to evaluate a fob event within 100 ms (illustrative), and enter sleep within 500 ms after monitoring exits (illustrative). | ATP-NF-003-A | Quiescent current, sleep entry and wake latency | SCN-NF-003-A1 | ⬜ Untested |
| | | ATP-NF-003-A | Quiescent current, sleep entry and wake latency | SCN-NF-003-A2 | ⬜ Untested |
| **REQ-NF-004** | Walk-away locking is allocated ASIL QM per the Task.md example and SHALL be developed with ISO 26262-6 quality processes; no software fault shall prevent mechanical unlocking with the physical key or interior handle, and unintended locking SHALL be treated as a mis-lock prevention concern. | ATP-NF-004-A | QM process evidence and independent mechanical unlock | SCN-NF-004-A1 | ⬜ Untested |
| | | ATP-NF-004-A | QM process evidence and independent mechanical unlock | SCN-NF-004-A2 | ⬜ Untested |
| **REQ-NF-005** | The BCM walk-away software SHALL run as AUTOSAR Classic Platform runnables on a 20 ms cyclic task (illustrative), with bounded worst-case execution time of 5 ms or less per cycle (illustrative), no dynamic memory allocation after initialization, and end-to-end protection (alive counter and CRC) on safety-relevant signals ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25). | ATP-NF-005-A | WCET, no dynamic allocation and end-to-end protection | SCN-NF-005-A1 | ⬜ Untested |
| | | ATP-NF-005-A | WCET, no dynamic allocation and end-to-end protection | SCN-NF-005-A2 | ⬜ Untested |
| **REQ-NF-006** | The BCM SHALL record security events (authentication failure, replay rejection, abnormal ranging or relay indicator, configuration write) in a non-volatile tamper-evident log with monotonic counter and access control, and SHALL retain at least the last 32 events (illustrative) for read-out through UDS in an authorized session. | ATP-NF-006-A | Tamper-evident security event log | SCN-NF-006-A1 | ⬜ Untested |
| | | ATP-NF-006-A | Tamper-evident security event log | SCN-NF-006-A2 | ⬜ Untested |

### Matrix A Coverage

| Metric | Value |
|--------|-------|
| **Total Requirements** | 30 |
| **Total Test Cases (ATP)** | 30 |
| **Total Scenarios (SCN)** | 60 |
| **REQ -> ATP Coverage** | 30/30 (100%) |
| **ATP -> SCN Coverage** | 30/30 (100%) |

## Matrix B — Verification (Architectural View)

| Requirement ID | System Component (SYS) | Component Name | Test Case ID (STP) | Technique | Scenario ID (STS) | Status |
|----------------|------------------------|----------------|--------------------|-----------|--------------------|--------|
| **REQ-001** | SYS-001 | Walk-Away Arming Controller | STP-001-A | Equivalence Partitioning | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Walk-Away Arming Controller | STP-001-A | Equivalence Partitioning | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Walk-Away Arming Controller | STP-001-B | Interface Contract Testing | STS-001-B1 | ⬜ Untested |
| **REQ-002** | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-003** | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-004** | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B2 | ⬜ Untested |
| **REQ-005** | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B2 | ⬜ Untested |
| **REQ-006** | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A2 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A3 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-007** | SYS-001 | Walk-Away Arming Controller | STP-001-A | Equivalence Partitioning | STS-001-A1 | ⬜ Untested |
| | SYS-001 | Walk-Away Arming Controller | STP-001-A | Equivalence Partitioning | STS-001-A2 | ⬜ Untested |
| | SYS-001 | Walk-Away Arming Controller | STP-001-B | Interface Contract Testing | STS-001-B1 | ⬜ Untested |
| **REQ-008** | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-009** | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C2 | ⬜ Untested |
| **REQ-010** | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C2 | ⬜ Untested |
| **REQ-011** | SYS-005 | Door Module Lock Actuator Controller | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-A | Fault Injection | STS-005-A2 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-B | Boundary Value Analysis | STS-005-B2 | ⬜ Untested |
| **REQ-012** | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C2 | ⬜ Untested |
| **REQ-013** | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C2 | ⬜ Untested |
| **REQ-014** | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A2 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-B | Boundary Value Analysis | STS-007-B1 | ⬜ Untested |
| **REQ-015** | SYS-008 | Calibration Store | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-A | Boundary Value Analysis | STS-008-A2 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-B | Interface Contract Testing | STS-008-B1 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-B | Interface Contract Testing | STS-008-B2 | ⬜ Untested |
| **REQ-CN-001** | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-CN-002** | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B2 | ⬜ Untested |
| **REQ-CN-003** | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A2 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-B | Boundary Value Analysis | STS-007-B1 | ⬜ Untested |
| **REQ-CN-004** | SYS-008 | Calibration Store | STP-008-A | Boundary Value Analysis | STS-008-A1 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-A | Boundary Value Analysis | STS-008-A2 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-B | Interface Contract Testing | STS-008-B1 | ⬜ Untested |
| | SYS-008 | Calibration Store | STP-008-B | Interface Contract Testing | STS-008-B2 | ⬜ Untested |
| **REQ-IF-001** | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A2 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A3 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-IF-002** | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A1 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A2 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-A | Interface Contract Testing | STS-004-A3 | ⬜ Untested |
| | SYS-004 | Lock Command Arbiter and Feedback Monitor | STP-004-B | Fault Injection | STS-004-B1 | ⬜ Untested |
| **REQ-IF-003** | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-A | Fault Injection | STS-006-A2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-B | Interface Contract Testing | STS-006-B2 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C1 | ⬜ Untested |
| | SYS-006 | Diagnostic and Fault Manager | STP-006-C | Boundary Value Analysis | STS-006-C2 | ⬜ Untested |
| **REQ-IF-004** | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-A | Boundary Value Analysis | STS-002-A2 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B1 | ⬜ Untested |
| | SYS-002 | Fob Localization Aggregator | STP-002-B | Equivalence Partitioning | STS-002-B2 | ⬜ Untested |
| **REQ-IF-005** | SYS-005 | Door Module Lock Actuator Controller | STP-005-A | Fault Injection | STS-005-A1 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-A | Fault Injection | STS-005-A2 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-B | Boundary Value Analysis | STS-005-B1 | ⬜ Untested |
| | SYS-005 | Door Module Lock Actuator Controller | STP-005-B | Boundary Value Analysis | STS-005-B2 | ⬜ Untested |
| **REQ-NF-001** | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A1 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-A | Boundary Value Analysis | STS-003-A2 | ⬜ Untested |
| | SYS-003 | Lock Decision and Timer Engine | STP-003-B | Fault Injection | STS-003-B1 | ⬜ Untested |
| **REQ-NF-002** | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B2 | ⬜ Untested |
| **REQ-NF-003** | SYS-009 | Power Mode and Sleep Manager | STP-009-A | Boundary Value Analysis | STS-009-A1 | ⬜ Untested |
| | SYS-009 | Power Mode and Sleep Manager | STP-009-A | Boundary Value Analysis | STS-009-A2 | ⬜ Untested |
| **REQ-NF-004** | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B2 | ⬜ Untested |
| **REQ-NF-005** | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-A | Fault Injection | STS-010-A2 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B1 | ⬜ Untested |
| | SYS-010 | Platform Assurance and Runtime Wrapper | STP-010-B | Equivalence Partitioning | STS-010-B2 | ⬜ Untested |
| **REQ-NF-006** | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A1 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-A | Fault Injection | STS-007-A2 | ⬜ Untested |
| | SYS-007 | Secure Ranging and Security Manager | STP-007-B | Boundary Value Analysis | STS-007-B1 | ⬜ Untested |

### Matrix B Coverage

| Metric | Value |
|--------|-------|
| **Total System Components (SYS)** | 10 |
| **Total System Test Cases (STP)** | 20 |
| **Total System Scenarios (STS)** | 37 |
| **REQ -> SYS Coverage** | 30/30 (100%) |
| **SYS -> STP Coverage** | 10/10 (100%) |

## Matrix C — Integration Verification (Module Boundary View)

| System Component (SYS) | Parent REQs | Architecture Module (ARCH) | Module Name | Test Case ID (ITP) | Technique | Scenario ID (ITS) | Status |
|------------------------|-------------|---------------------------|-------------|--------------------|-----------|--------------------|--------|
| SYS-001 (REQ-001, REQ-007) | REQ-001, REQ-007 | ARCH-001 | Walk-Away State Coordinator | ITP-001-A | Interface Contract Testing | ITS-001-A1 | ⬜ Untested |
| SYS-001 (REQ-001, REQ-007) | REQ-001, REQ-007 | ARCH-001 | Walk-Away State Coordinator | ITP-001-A | Interface Contract Testing | ITS-001-A2 | ⬜ Untested |
| SYS-001 (REQ-001, REQ-007) | REQ-001, REQ-007 | ARCH-001 | Walk-Away State Coordinator | ITP-001-B | Interface Fault Injection | ITS-001-B1 | ⬜ Untested |
| SYS-002 (REQ-004, REQ-005, REQ-IF-004) | REQ-004, REQ-005, REQ-IF-004 | ARCH-002 | Fob Zone Aggregator | ITP-002-A | Data Flow Testing | ITS-002-A1 | ⬜ Untested |
| SYS-002 (REQ-004, REQ-005, REQ-IF-004) | REQ-004, REQ-005, REQ-IF-004 | ARCH-002 | Fob Zone Aggregator | ITP-002-A | Data Flow Testing | ITS-002-A2 | ⬜ Untested |
| SYS-002 (REQ-004, REQ-005, REQ-IF-004) | REQ-004, REQ-005, REQ-IF-004 | ARCH-002 | Fob Zone Aggregator | ITP-002-B | Interface Fault Injection | ITS-002-B1 | ⬜ Untested |
| SYS-003 (REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001) | REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001 | ARCH-001 | Walk-Away State Coordinator | ITP-001-A | Interface Contract Testing | ITS-001-A1 | ⬜ Untested |
| SYS-003 (REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001) | REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001 | ARCH-001 | Walk-Away State Coordinator | ITP-001-A | Interface Contract Testing | ITS-001-A2 | ⬜ Untested |
| SYS-003 (REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001) | REQ-002, REQ-003, REQ-008, REQ-NF-001, REQ-CN-001 | ARCH-001 | Walk-Away State Coordinator | ITP-001-B | Interface Fault Injection | ITS-001-B1 | ⬜ Untested |
| SYS-004 (REQ-006, REQ-IF-001, REQ-IF-002) | REQ-006, REQ-IF-001, REQ-IF-002 | ARCH-003 | Lock Request Arbiter | ITP-003-A | Interface Contract Testing | ITS-003-A1 | ⬜ Untested |
| SYS-004 (REQ-006, REQ-IF-001, REQ-IF-002) | REQ-006, REQ-IF-001, REQ-IF-002 | ARCH-003 | Lock Request Arbiter | ITP-003-A | Interface Contract Testing | ITS-003-A2 | ⬜ Untested |
| SYS-004 (REQ-006, REQ-IF-001, REQ-IF-002) | REQ-006, REQ-IF-001, REQ-IF-002 | ARCH-003 | Lock Request Arbiter | ITP-003-A | Interface Contract Testing | ITS-003-A3 | ⬜ Untested |
| SYS-004 (REQ-006, REQ-IF-001, REQ-IF-002) | REQ-006, REQ-IF-001, REQ-IF-002 | ARCH-003 | Lock Request Arbiter | ITP-003-B | Concurrency & Race Condition Testing | ITS-003-B1 | ⬜ Untested |
| SYS-005 (REQ-011, REQ-IF-005) | REQ-011, REQ-IF-005 | ARCH-004 | Door Module Lock Driver | ITP-004-A | Interface Contract Testing | ITS-004-A1 | ⬜ Untested |
| SYS-005 (REQ-011, REQ-IF-005) | REQ-011, REQ-IF-005 | ARCH-004 | Door Module Lock Driver | ITP-004-A | Interface Contract Testing | ITS-004-A2 | ⬜ Untested |
| SYS-005 (REQ-011, REQ-IF-005) | REQ-011, REQ-IF-005 | ARCH-004 | Door Module Lock Driver | ITP-004-B | Interface Fault Injection | ITS-004-B1 | ⬜ Untested |
| SYS-006 (REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003) | REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003 | ARCH-005 | Diagnostic and Fault Supervisor | ITP-005-A | Interface Fault Injection | ITS-005-A1 | ⬜ Untested |
| SYS-006 (REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003) | REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003 | ARCH-005 | Diagnostic and Fault Supervisor | ITP-005-A | Interface Fault Injection | ITS-005-A2 | ⬜ Untested |
| SYS-006 (REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003) | REQ-009, REQ-010, REQ-012, REQ-013, REQ-IF-003 | ARCH-005 | Diagnostic and Fault Supervisor | ITP-005-B | Data Flow Testing | ITS-005-B1 | ⬜ Untested |
| SYS-007 (REQ-014, REQ-NF-006, REQ-CN-003) | REQ-014, REQ-NF-006, REQ-CN-003 | ARCH-006 | Secure Ranging and Security Adapter | ITP-006-A | Interface Fault Injection | ITS-006-A1 | ⬜ Untested |
| SYS-007 (REQ-014, REQ-NF-006, REQ-CN-003) | REQ-014, REQ-NF-006, REQ-CN-003 | ARCH-006 | Secure Ranging and Security Adapter | ITP-006-A | Interface Fault Injection | ITS-006-A2 | ⬜ Untested |
| SYS-007 (REQ-014, REQ-NF-006, REQ-CN-003) | REQ-014, REQ-NF-006, REQ-CN-003 | ARCH-006 | Secure Ranging and Security Adapter | ITP-006-B | Interface Contract Testing | ITS-006-B1 | ⬜ Untested |
| SYS-008 (REQ-015, REQ-CN-004) | REQ-015, REQ-CN-004 | ARCH-007 | Calibration Store | ITP-007-A | Data Flow Testing | ITS-007-A1 | ⬜ Untested |
| SYS-008 (REQ-015, REQ-CN-004) | REQ-015, REQ-CN-004 | ARCH-007 | Calibration Store | ITP-007-A | Data Flow Testing | ITS-007-A2 | ⬜ Untested |
| SYS-008 (REQ-015, REQ-CN-004) | REQ-015, REQ-CN-004 | ARCH-007 | Calibration Store | ITP-007-B | Interface Fault Injection | ITS-007-B1 | ⬜ Untested |
| SYS-009 (REQ-NF-003) | REQ-NF-003 | ARCH-008 | Power Mode and Sleep Adapter | ITP-008-A | Concurrency & Race Condition Testing | ITS-008-A1 | ⬜ Untested |
| SYS-009 (REQ-NF-003) | REQ-NF-003 | ARCH-008 | Power Mode and Sleep Adapter | ITP-008-A | Concurrency & Race Condition Testing | ITS-008-A2 | ⬜ Untested |
| SYS-009 (REQ-NF-003) | REQ-NF-003 | ARCH-008 | Power Mode and Sleep Adapter | ITP-008-B | Interface Contract Testing | ITS-008-B1 | ⬜ Untested |
| SYS-010 (REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002) | REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002 | ARCH-009 | Platform Assurance and Runtime Wrapper | ITP-009-A | Interface Fault Injection | ITS-009-A1 | ⬜ Untested |
| SYS-010 (REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002) | REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-CN-002 | ARCH-009 | Platform Assurance and Runtime Wrapper | ITP-009-A | Interface Fault Injection | ITS-009-A2 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-010 | Security Event Logger | ITP-010-A | Data Flow Testing | ITS-010-A1 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-010 | Security Event Logger | ITP-010-A | Data Flow Testing | ITS-010-A2 | ⬜ Untested |
| N/A (Cross-Cutting) | — | ARCH-010 | Security Event Logger | ITP-010-B | Interface Contract Testing | ITS-010-B1 | ⬜ Untested |

### Matrix C Coverage

| Metric | Value |
|--------|-------|
| **Total Architecture Modules (ARCH)** | 10 |
| **Total Cross-Cutting Modules** | 1 |
| **Total Integration Test Cases (ITP)** | 19 |
| **Total Integration Scenarios (ITS)** | 30 |
| **SYS → ARCH Coverage** | 10/10 (100%) |
| **ARCH → ITP Coverage** | 10/10 (100%) |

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
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-A | State Transition Testing | UTS-001-A1 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-A | State Transition Testing | UTS-001-A2 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-A | State Transition Testing | UTS-001-A3 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-A | State Transition Testing | UTS-001-A4 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-B | Boundary Value Analysis | UTS-001-B1 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-B | Boundary Value Analysis | UTS-001-B2 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-B | Boundary Value Analysis | UTS-001-B3 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-B | Boundary Value Analysis | UTS-001-B4 | ⬜ Untested |
| ARCH-001 (SYS-001, SYS-003) | SYS-001, SYS-003 | MOD-001 | Walk-Away State Machine | UTP-001-B | Boundary Value Analysis | UTS-001-B5 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-A | Boundary Value Analysis | UTS-002-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-A | Boundary Value Analysis | UTS-002-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-A | Boundary Value Analysis | UTS-002-A3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-B | Equivalence Partitioning | UTS-002-B1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-B | Equivalence Partitioning | UTS-002-B2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-002 | Fob Zone Debouncer and Hysteresis Filter | UTP-002-B | Equivalence Partitioning | UTS-002-B3 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Multi-Fob Consensus Aggregator | UTP-003-A | Equivalence Partitioning | UTS-003-A1 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Multi-Fob Consensus Aggregator | UTP-003-A | Equivalence Partitioning | UTS-003-A2 | ⬜ Untested |
| ARCH-002 (SYS-002) | SYS-002 | MOD-003 | Multi-Fob Consensus Aggregator | UTP-003-A | Equivalence Partitioning | UTS-003-A3 | ⬜ Untested |
| ARCH-003 (SYS-004) | SYS-004 | MOD-004 | Lock Command Arbiter and Feedback Monitor | UTP-004-A | Statement & Branch Coverage | UTS-004-A1 | ⬜ Untested |
| ARCH-003 (SYS-004) | SYS-004 | MOD-004 | Lock Command Arbiter and Feedback Monitor | UTP-004-A | Statement & Branch Coverage | UTS-004-A2 | ⬜ Untested |
| ARCH-003 (SYS-004) | SYS-004 | MOD-004 | Lock Command Arbiter and Feedback Monitor | UTP-004-A | Statement & Branch Coverage | UTS-004-A3 | ⬜ Untested |
| ARCH-003 (SYS-004) | SYS-004 | MOD-004 | Lock Command Arbiter and Feedback Monitor | UTP-004-A | Statement & Branch Coverage | UTS-004-A4 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-005 | Door Module Lock Actuator Sequencer | UTP-005-A | State Transition Testing | UTS-005-A1 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-005 | Door Module Lock Actuator Sequencer | UTP-005-A | State Transition Testing | UTS-005-A2 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-005 | Door Module Lock Actuator Sequencer | UTP-005-A | State Transition Testing | UTS-005-A3 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-005 | Door Module Lock Actuator Sequencer | UTP-005-A | State Transition Testing | UTS-005-A4 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-006 | Latch Switch Debouncer and Fault Detector | UTP-006-A | Boundary Value Analysis | UTS-006-A1 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-006 | Latch Switch Debouncer and Fault Detector | UTP-006-A | Boundary Value Analysis | UTS-006-A2 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-006 | Latch Switch Debouncer and Fault Detector | UTP-006-A | Boundary Value Analysis | UTS-006-A3 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-006 | Latch Switch Debouncer and Fault Detector | UTP-006-B | Equivalence Partitioning | UTS-006-B1 | ⬜ Untested |
| ARCH-004 (SYS-005) | SYS-005 | MOD-006 | Latch Switch Debouncer and Fault Detector | UTP-006-B | Equivalence Partitioning | UTS-006-B2 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-007 | Fault and DTC Manager | UTP-007-A | State Transition Testing | UTS-007-A1 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-007 | Fault and DTC Manager | UTP-007-A | State Transition Testing | UTS-007-A2 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-007 | Fault and DTC Manager | UTP-007-A | State Transition Testing | UTS-007-A3 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-007 | Fault and DTC Manager | UTP-007-B | Equivalence Partitioning | UTS-007-B1 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-007 | Fault and DTC Manager | UTP-007-B | Equivalence Partitioning | UTS-007-B2 | ⬜ Untested |
| ARCH-005 (SYS-006) | SYS-006 | MOD-008 | UDS and LIN Diagnostic Stack Adapter [EXTERNAL] | — (integration level) | — | — | ⬜ Bypassed |
| ARCH-006 (SYS-007) | SYS-007 | MOD-009 | Secure Challenge-Response Verifier | UTP-009-A | Statement & Branch Coverage | UTS-009-A1 | ⬜ Untested |
| ARCH-006 (SYS-007) | SYS-007 | MOD-009 | Secure Challenge-Response Verifier | UTP-009-A | Statement & Branch Coverage | UTS-009-A2 | ⬜ Untested |
| ARCH-006 (SYS-007) | SYS-007 | MOD-009 | Secure Challenge-Response Verifier | UTP-009-A | Statement & Branch Coverage | UTS-009-A3 | ⬜ Untested |
| ARCH-006 (SYS-007) | SYS-007 | MOD-009 | Secure Challenge-Response Verifier | UTP-009-A | Statement & Branch Coverage | UTS-009-A4 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-A | Boundary Value Analysis | UTS-010-A1 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-A | Boundary Value Analysis | UTS-010-A2 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-A | Boundary Value Analysis | UTS-010-A3 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-A | Boundary Value Analysis | UTS-010-A4 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-A | Boundary Value Analysis | UTS-010-A5 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-B | Equivalence Partitioning | UTS-010-B1 | ⬜ Untested |
| ARCH-007 (SYS-008) | SYS-008 | MOD-010 | Calibration Parameter Store | UTP-010-B | Equivalence Partitioning | UTS-010-B2 | ⬜ Untested |
| ARCH-008 (SYS-009) | SYS-009 | MOD-011 | Power Mode Sleep and Wake Handler | UTP-011-A | Equivalence Partitioning | UTS-011-A1 | ⬜ Untested |
| ARCH-008 (SYS-009) | SYS-009 | MOD-011 | Power Mode Sleep and Wake Handler | UTP-011-A | Equivalence Partitioning | UTS-011-A2 | ⬜ Untested |
| ARCH-008 (SYS-009) | SYS-009 | MOD-011 | Power Mode Sleep and Wake Handler | UTP-011-A | Equivalence Partitioning | UTS-011-A3 | ⬜ Untested |
| ARCH-009 (SYS-010) | SYS-010 | MOD-012 | Platform Watchdog and Runtime Wrapper | UTP-012-A | Statement & Branch Coverage | UTS-012-A1 | ⬜ Untested |
| ARCH-009 (SYS-010) | SYS-010 | MOD-012 | Platform Watchdog and Runtime Wrapper | UTP-012-A | Statement & Branch Coverage | UTS-012-A2 | ⬜ Untested |
| ARCH-009 (SYS-010) | SYS-010 | MOD-012 | Platform Watchdog and Runtime Wrapper | UTP-012-A | Statement & Branch Coverage | UTS-012-A3 | ⬜ Untested |
| ARCH-009 (SYS-010) | SYS-010 | MOD-012 | Platform Watchdog and Runtime Wrapper | UTP-012-A | Statement & Branch Coverage | UTS-012-A4 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-013 | Tamper-Evident Security Event Logger | UTP-013-A | Boundary Value Analysis | UTS-013-A1 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-013 | Tamper-Evident Security Event Logger | UTP-013-A | Boundary Value Analysis | UTS-013-A2 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-013 | Tamper-Evident Security Event Logger | UTP-013-A | Boundary Value Analysis | UTS-013-A3 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-013 | Tamper-Evident Security Event Logger | UTP-013-B | Equivalence Partitioning | UTS-013-B1 | ⬜ Untested |
| ARCH-010 ([CROSS-CUTTING]) | [CROSS-CUTTING] | MOD-013 | Tamper-Evident Security Event Logger | UTP-013-B | Equivalence Partitioning | UTS-013-B2 | ⬜ Untested |

### Matrix D Coverage

| Metric | Value |
|--------|-------|
| **Total Module Designs (MOD)** | 13 |
| **External Modules** | 1 |
| **Testable Modules** | 12 |
| **Total Unit Test Cases (UTP)** | 18 |
| **Total Unit Scenarios (UTS)** | 59 |
| **ARCH → MOD Coverage** | 10/10 (100%) |
| **MOD → UTP Coverage** | 12/12 (100%) |


## Matrix H — Hazard Traceability

| HAZ ID | Mitigation | Verification | Status |
|--------|-----------|-------------|--------|
| HAZ-001 | REQ-008 | ATP-008-A | ⬜ Pending |
| | REQ-007 | ATP-007-A | ⬜ Pending |
| HAZ-002 | REQ-004 | ATP-004-A | ⬜ Pending |
| | REQ-005 | ATP-005-A | ⬜ Pending |
| | REQ-008 | ATP-008-A | ⬜ Pending |
| HAZ-003 | REQ-004 | ATP-004-A | ⬜ Pending |
| HAZ-004 | REQ-003 | ATP-003-A | ⬜ Pending |
| | REQ-006 | ATP-006-A | ⬜ Pending |
| HAZ-005 | REQ-002 | ATP-002-A | ⬜ Pending |
| | REQ-NF-001 | ATP-NF-001-A | ⬜ Pending |
| HAZ-006 | REQ-006 | ATP-006-A | ⬜ Pending |
| | REQ-010 | ATP-010-A | ⬜ Pending |
| | REQ-IF-001 | ATP-IF-001-A | ⬜ Pending |
| HAZ-007 | REQ-011 | ATP-011-A | ⬜ Pending |
| | REQ-IF-005 | ATP-IF-005-A | ⬜ Pending |
| | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| HAZ-008 | REQ-011 | ATP-011-A | ⬜ Pending |
| | REQ-013 | ATP-013-A | ⬜ Pending |
| HAZ-009 | REQ-009 | ATP-009-A | ⬜ Pending |
| HAZ-010 | REQ-010 | ATP-010-A | ⬜ Pending |
| | REQ-IF-001 | ATP-IF-001-A | ⬜ Pending |
| HAZ-011 | REQ-012 | ATP-012-A | ⬜ Pending |
| | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| HAZ-012 | REQ-014 | ATP-014-A | ⬜ Pending |
| | REQ-IF-004 | ATP-IF-004-A | ⬜ Pending |
| | REQ-CN-003 | ATP-CN-003-A | ⬜ Pending |
| | REQ-NF-006 | ATP-NF-006-A | ⬜ Pending |
| HAZ-013 | REQ-NF-006 | ATP-NF-006-A | ⬜ Pending |
| HAZ-014 | REQ-015 | ATP-015-A | ⬜ Pending |
| | REQ-CN-004 | ATP-CN-004-A | ⬜ Pending |
| HAZ-015 | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| HAZ-016 | REQ-NF-001 | ATP-NF-001-A | ⬜ Pending |
| | REQ-NF-003 | ATP-NF-003-A | ⬜ Pending |
| HAZ-017 | REQ-NF-002 | ATP-NF-002-A | ⬜ Pending |
| | REQ-NF-005 | ATP-NF-005-A | ⬜ Pending |
| | SYS-010 | STP-010-A STP-010-B | ⬜ Pending |
| HAZ-018 | REQ-NF-004 | ATP-NF-004-A | ⬜ Pending |
| | REQ-CN-002 | ATP-CN-002-A | ⬜ Pending |

### Matrix H Coverage

| Metric | Value |
|--------|-------|
| **Total Hazards (HAZ)** | 18 |
| **HAZ with Verification** | 18/18 (100%) |

## Audit Notes

- **Matrix generated by**: `build-matrix.ps1` (deterministic regex parser)
- **Source documents**: `requirements.md`, `acceptance-plan.md`, `system-design.md`, `system-test.md`, `architecture-design.md`, `integration-test.md`, `module-design.md`, `unit-test.md`, `hazard-analysis.md`
- **Last validated**: 2026-12-25
