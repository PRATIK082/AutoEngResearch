# Feature Specification: Walk-Away Locking

**Feature Branch**: `001-walk-away-locking`

**Created**: 2026-12-25

**Status**: Approved

**Input**: User description: "Walk-away locking for the body domain, derived from upstream REQ-BODY-DOOR-014 and SCN-BODY-DOOR-021 / SCN-BODY-DOOR-022. BCM (SWC-BCM-DOOR) and door modules (SWC-DDM-LOCK) lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed; ASIL QM; source StR-BODY-ACCESS-003; verification HIL/vehicle/key-fob range test."

## User Scenarios & Testing *(mandatory)*

This feature is derived from stakeholder need `StR-BODY-ACCESS-003` and the canonical body requirement `REQ-BODY-DOOR-014` (Walk-away locking, ASIL QM, source `StR-BODY-ACCESS-003`, verification HIL test, vehicle test, key-fob range test). The upstream scenarios are `SCN-BODY-DOOR-021` (normal walk-away locking after the last key fob leaves the vehicle) and `SCN-BODY-DOOR-022` (walk-away locking inhibited while a door is ajar, with recovery when the door is closed). The canonical records are indexed in [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [stakeholder-needs.md](../../book/02-domains/body/04-requirements/stakeholder-needs.md) and [traceability.md](../../book/02-domains/body/04-requirements/traceability.md). Related body handbook pages that exist are [door-control.md](../../book/02-domains/body/03-functions/door-control.md) and the [door and access deep dive](../../book/02-domains/body/deep-dives/door-and-access.md); the access-and-security function page is planned at `book/02-domains/body/03-functions/access-and-security.md`. ECU context pages that exist are the [BCM README](../../ecus/bcm/README.md), [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md), the [door-module README](../../ecus/door-module/README.md) and [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md).

### User Story 1 - Automatic walk-away locking for all key fobs (Priority: P1)

The driver parks the vehicle with all doors closed and the key fob inside. When the last key fob leaves the interior detection zone, the BCM and door modules lock every door within 2 s and give one confirmation flash, without requiring any button press.

**Why this priority**: This is the core customer value of the feature and directly realizes `REQ-BODY-DOOR-014` and upstream scenario `SCN-BODY-DOOR-021`.

**Independent Test**: On a HIL bench and a vehicle with all doors closed, arm monitoring with a fob inside, walk the fob out of the interior zone, and measure that all four doors report LOCKED within 2 s (key-fob range test plus HIL timestamping). V-Model coverage: REQ-001 to REQ-006, REQ-014, REQ-015, REQ-NF-001 and paired tests in [acceptance-plan.md](./v-model/acceptance-plan.md).

**Acceptance Scenarios**:

1. **Given** the power mode is OFF, all doors are closed and fob F1 is inside the interior detection zone, **When** fob F1 leaves the interior zone and remains outside for the debounce period, **Then** the BCM locks all doors and every door reports LOCKED within 2 s (upstream `SCN-BODY-DOOR-021`; v-model `SCN-002-A1`).
2. **Given** two learned fobs F1 and F2 are inside and F1 leaves first, **When** F2 later leaves the interior zone, **Then** locking starts only after F2 leaves and completes within 2 s of that last exit (`SCN-005-A2`).
3. **Given** a walk-away lock decision, **When** all door modules report LOCKED with latch-switch feedback, **Then** the BCM issues exactly one exterior light confirmation flash (`SCN-006-A1`).
4. **Given** replayed or relay-flagged fob ranging frames, **When** the security adapter evaluates them, **Then** no walk-away lock decision is based on unauthenticated data and a security event is logged (`SCN-014-A1`, `SCN-014-A2`).

---

### User Story 2 - Safe inhibition, mis-lock prevention and driver override (Priority: P2)

While walking away, a door may be ajar, the fob may hover at the zone boundary, a passenger or second fob may remain inside, or the driver may unlock the car again during the pending lock window. The feature must never trap a person or fob, must not lock with a door open, and must yield to manual commands.

**Why this priority**: This is the safety and anti-lock-in counterpart to User Story 1 and directly covers upstream scenario `SCN-BODY-DOOR-022`. It can be tested independently by injecting door-ajar, boundary, occupant and override conditions.

**Independent Test**: On a HIL bench, walk the fob out with a door ajar, at the zone boundary, with an occupant or second fob inside, and with an unlock request during the pending timer; verify no lock command while inhibited, and locking within 2 s after all conditions clear. V-Model coverage: REQ-003, REQ-004, REQ-005, REQ-007, REQ-008, REQ-011, REQ-012, REQ-NF-003 and paired tests.

**Acceptance Scenarios**:

1. **Given** monitoring is armed and the rear-left door is ajar when the last fob exits, **When** the lock timer would expire, **Then** walk-away locking is inhibited and no lock command is issued; once the door is closed and latched, all doors lock within 2 s (upstream `SCN-BODY-DOOR-022`; v-model `SCN-003-A1`, `SCN-003-A2`).
2. **Given** the fob enters the boundary zone for 400 ms and returns inside, **When** the exit debounce has not completed, **Then** no lock timer starts and the vehicle stays unlocked (`SCN-004-A1`).
3. **Given** occupant detection reports an occupant or any fob remains inside, **When** lock eligibility is evaluated, **Then** no walk-away lock command is issued (`SCN-008-A1`).
4. **Given** the lock timer is pending, **When** an exterior unlock request or manual lock command arrives, **Then** the manual request takes priority and the walk-away timer is cancelled (`SCN-007-A1`, `SCN-007-A2`).
5. **Given** the supply voltage is below 9 V (illustrative), **When** a lock decision is due, **Then** lock actuation is inhibited, DTC B1A20 (illustrative) is stored and manual locking recovers after voltage returns (`SCN-012-A2`).

---

### User Story 3 - Fault handling, diagnostics, security assurance and calibration (Priority: P3)

A service technician or test engineer needs the feature to behave predictably when the fob localization signal times out, CAN or LIN communication is lost, a latch switch is stuck or an actuator fails, and needs to read or configure calibration and security evidence through UDS and LIN diagnostics.

**Why this priority**: Degraded behavior, diagnostics, security logging and calibration are required for series production and auditability, and they build on the core lock flow and inhibition logic. They can be tested independently on a bench or HIL with fault injection and a diagnostic tester.

**Independent Test**: Inject fob detection timeout, CAN/LIN loss, latch-switch stuck, low voltage and replay/relay frames; verify DTC storage via UDS 0x19, read-out and clearing via 0x22/0x14, security event retention, and calibration write gating through UDS 0x2E with security access 0x27. V-Model coverage: REQ-009, REQ-010, REQ-013, REQ-014, REQ-015, REQ-NF-002, REQ-NF-004, REQ-NF-005, REQ-NF-006, REQ-IF-001 to REQ-IF-005, REQ-CN-001 to REQ-CN-004 and paired tests.

**Acceptance Scenarios**:

1. **Given** the fob localization signal is missing for longer than 500 ms (illustrative), **When** the timeout is detected, **Then** fob position is unknown, walk-away locking is inhibited, DTC B1A00 (illustrative) is stored and the function recovers after three valid cycles (`SCN-009-A1`, `SCN-009-A2`).
2. **Given** a LIN status frame from a door module stops arriving during a lock operation, **When** the 300 ms timeout (illustrative) expires, **Then** the BCM stops new lock commands, stores DTC U1A01 (illustrative), reports lock state UNKNOWN and never reports success without valid feedback (`SCN-010-A1`).
3. **Given** a latch switch is stuck OPEN while the door module reports LOCKED, **When** the plausibility check runs, **Then** DTC B1A10 (illustrative) is stored and only that door is reported FAULTED (`SCN-011-A1`).
4. **Given** the tester has security access and writes a valid calibration value, **When** the value is persisted with CRC-32 and read back, **Then** the calibrated lock timer is used for the next walk-away lock; an unauthorized or out-of-range write is rejected (`SCN-015-A1`, `SCN-015-A2`).
5. **Given** the QM process evidence package and TARA, **When** audited, **Then** ASIL QM allocation, independent mechanical unlock, ISO/SAE 21434 TARA and UNECE R155 CSMS coverage are evidenced (`SCN-NF-004-A1`, `SCN-CN-003-A1`, `SCN-CN-003-A2`).

---

### Edge Cases

- Fob near the interior/exterior boundary: debounce (500 ms default, illustrative) and hysteresis (100 mm default, illustrative) prevent chatter; a fob re-entering before lock confirmation cancels the pending lock (REQ-004, SCN-004-A1 to SCN-004-A3).
- Door ajar, hood or liftgate open: lock inhibited and timer cancelled; locking resumes within 2 s of all closures being closed and latched (REQ-003, upstream `SCN-BODY-DOOR-022`).
- Multiple fobs: locking starts only when every learned fob is outside the interior zone; a fob remaining inside inhibits locking (REQ-005).
- Occupant detected inside or fob detected inside after a lock command: no lock, or unlock recovery with a diagnostic event if a mis-lock is confirmed (REQ-008).
- Fob detection timeout or invalid/stale localization: position unknown, inhibited, DTC B1A00, auto-recovery after three valid cycles (REQ-009).
- CAN or LIN loss, invalid alive counter or checksum: stop new commands, single retry after recovery, DTC U1A00 or U1A01, lock state UNKNOWN, no false success (REQ-010).
- Latch switch stuck or actuator open-load/short circuit: per-door FAULTED status, single retry, DTC B1A10, healthy doors unaffected (REQ-011).
- Low battery or supply below 9 V (illustrative): inhibit actuation, DTC B1A20, manual locking after recovery (REQ-012).
- Replay, relay or spoofed fob ranging: reject unauthenticated or stale data, inhibit lock decision, log security event, evaluate under ISO/SAE 21434 and UNECE R155 (REQ-014, REQ-NF-006).
- Corrupted or missing calibration: CRC-32 check, range check, default fallback with DTC (REQ-015, REQ-CN-004).
- Sleep/wake race: a fob exit event at the sleep boundary must not be lost; wake evaluation within 100 ms (illustrative) (REQ-NF-003).
- Manual override: exterior unlock, key-present unlock or manual lock/unlock request takes priority over the walk-away timer (REQ-007).

## Requirements *(mandatory)*

The detailed, testable requirements are maintained in [v-model/requirements.md](./v-model/requirements.md) (30 requirements: 15 functional `REQ-001` to `REQ-015`, 6 non-functional `REQ-NF-001` to `REQ-NF-006`, 5 interface `REQ-IF-001` to `REQ-IF-005`, 4 constraint `REQ-CN-001` to `REQ-CN-004`). The summary below uses Spec Kit FR identifiers mapped to those V-Model requirement IDs.

### Functional Requirements

- **FR-001** (REQ-001): The BCM MUST arm walk-away monitoring and enter MONITORING within 200 ms (illustrative) when power mode is OFF or ACC, all closures are closed and latched, and at least one authenticated fob is inside the interior zone.
- **FR-002** (REQ-002, upstream `REQ-BODY-DOOR-014`): When monitoring is armed and the last authenticated fob leaves the interior zone with all doors closed, the BCM MUST command all door modules to lock all doors so that every door reports locked within 2 s (threshold from `REQ-BODY-DOOR-014`, illustrative).
- **FR-003** (REQ-003, upstream `SCN-BODY-DOOR-022`): The BCM MUST inhibit locking and cancel the timer while any door, hood or liftgate is ajar, and MUST complete locking within 2 s after all closures are closed with the last fob outside.
- **FR-004** (REQ-004): The BCM MUST accept an outside classification only after the exit debounce and hysteresis boundary (defaults 500 ms and 100 mm, illustrative) and MUST cancel a pending lock if the fob re-enters before confirmation.
- **FR-005** (REQ-005): The BCM MUST track all learned fobs and MUST start locking only when every learned fob is outside the interior zone.
- **FR-006** (REQ-006): The BCM MUST distribute lock commands, verify LOCKED latch-switch feedback within 1.5 s (illustrative), retry once on a missing or failed report, and issue one confirmation flash only on complete success.
- **FR-007** (REQ-007): Manual lock or unlock requests and fob re-entry MUST cancel or pre-empt the pending walk-away lock.
- **FR-008** (REQ-008): The BCM MUST NOT lock when an occupant is detected or a fob is inside, and MUST unlock affected doors and record a diagnostic event if a mis-lock is confirmed after a lock command.
- **FR-009** (REQ-009): A fob localization timeout longer than 500 ms (illustrative) MUST set position unknown, inhibit locking, store DTC B1A00 (illustrative) and recover after three valid cycles.
- **FR-010** (REQ-010): CAN or LIN timeout (300 ms, illustrative) or invalid alive counter/checksum MUST stop new lock commands, allow one retry after recovery, store DTC U1A00 or U1A01 (illustrative), report lock state UNKNOWN and never report success without valid feedback.
- **FR-011** (REQ-011): Latch switch stuck or actuator failure MUST be detected per door after one retry, store DTC B1A10 (illustrative), report that door FAULTED and keep other doors accurate.
- **FR-012** (REQ-012): Locking MUST operate from 9 V to 16 V (illustrative) and MUST be inhibited below 9 V with DTC B1A20 (illustrative) and recovery when voltage returns.
- **FR-013** (REQ-013): DTCs and walk-away status MUST be accessible through UDS services 0x19, 0x14 and 0x22, and door-module faults MUST be reported over LIN diagnostic frames.
- **FR-014** (REQ-014): Only authenticated, fresh challenge-response fob ranging results MUST drive lock decisions; replay and relay-indicator inputs MUST be rejected and logged, following ISO/SAE 21434 and UNECE R155.
- **FR-015** (REQ-015): Calibration parameters MUST be stored with CRC and range checks, readable with UDS 0x22, writable with UDS 0x2E only in a non-default session after security access, with out-of-range values rejected.

### Non-Functional Requirements

- **FR-NF-001** (REQ-NF-001): End-to-end latency from last fob exit to all doors LOCKED MUST be 2 s or less at the 100th percentile, with a 500 ms decision budget and 1.5 s actuation budget (illustrative).
- **FR-NF-002** (REQ-NF-002): The feature MUST function across -40 degC to +85 degC and 9 V to 16 V (illustrative) and meet the OEM EMC plan aligned with ISO 11452-2 and ISO 7637-2 (engineering assumption).
- **FR-NF-003** (REQ-NF-003): Low-power monitoring MUST contribute 5 mA or less (illustrative), wake within 100 ms and enter sleep within 500 ms (illustrative).
- **FR-NF-004** (REQ-NF-004, REQ-CN-002): The feature is ASIL QM per Task.md, follows ISO 26262-6 quality processes and MUST NOT prevent independent mechanical unlocking.
- **FR-NF-005** (REQ-NF-005): BCM software MUST run as AUTOSAR Classic runnables on a 20 ms cyclic task (illustrative), with 5 ms or less WCET (illustrative), no dynamic allocation after initialization and E2E protection on safety-relevant signals.
- **FR-NF-006** (REQ-NF-006): Security events MUST be recorded in a non-volatile tamper-evident log retaining at least the last 32 events (illustrative) with authorized UDS read-out.

### Interface Requirements

- **FR-IF-001** (REQ-IF-001): BCM LIN master to door-module LIN slaves per LIN 2.2A, 100 ms schedule (illustrative), message counter and checksum, 300 ms timeout.
- **FR-IF-002** (REQ-IF-002): CAN FD interface with authenticated fob zone and power-mode inputs, 50 ms lock state publication with alive counter and CRC, 300 ms timeout (illustrative).
- **FR-IF-003** (REQ-IF-003): UDS services 0x19, 0x14, 0x22, 0x2E and 0x27 with session and security gating, plus LIN diagnostic frames.
- **FR-IF-004** (REQ-IF-004): Per-fob localization sample every 20 ms (illustrative) with fob ID, zone, auth status, freshness counter and timestamp; samples older than 300 ms invalid.
- **FR-IF-005** (REQ-IF-005): Door-module protected H-bridge actuator drive, 10 ms latch switch debounce (illustrative) and open-load, short-circuit and plausibility fault reporting.

### Constraints

- **FR-CN-001** (REQ-CN-001): The 2 s threshold from `REQ-BODY-DOOR-014` MUST NOT be relaxed without updating the upstream requirement and `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022`.
- **FR-CN-002** (REQ-CN-002): ASIL QM allocation and ISO 26262-6 quality process, with an independent mechanical unlock path.
- **FR-CN-003** (REQ-CN-003): TARA and cybersecurity verification per ISO/SAE 21434 and UNECE R155 CSMS, covering relay, replay and spoofing threats.
- **FR-CN-004** (REQ-CN-004): Calibration data MUST use CRC-32 and range checks at startup and before use, falling back to documented defaults and setting a DTC.

### Key Entities

- **FobZoneSample**: Per-fob localization input (fob ID, zone INTERIOR/BOUNDARY/EXTERIOR, authentication status, freshness counter, timestamp, relay indicator).
- **WalkAwayState**: BCM state of the feature (INHIBITED, MONITORING, PENDING_LOCK, LOCKED, DEGRADED), active fob mask, remaining lock timer and fault flags.
- **DoorLockCommand / DoorLockStatus**: LIN frames carrying lock/unlock command and per-door lock state, latch switch state, fault flags, counter and checksum.
- **CalibrationRecord**: Non-volatile parameters (interior zone threshold, hysteresis, exit debounce, lock timer, retry count) with CRC-32.
- **DtcRecord**: Stored diagnostic trouble code with status bits and occurrence counter.
- **SecurityEventLog**: Tamper-evident rotated log entry with monotonic counter and integrity tag.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All four doors report LOCKED within 2 s of the last key fob leaving the interior detection zone in 100% of at least 100 HIL cycles and in vehicle key-fob range tests across the specified voltage and temperature corners (illustrative test volume).
- **SC-002**: Zero lock commands are issued when any door is ajar, an occupant or fob is detected inside, or a manual override is active across all acceptance and system fault-injection scenarios.
- **SC-003**: 100% of the 30 V-Model requirements are traced to at least one acceptance test case and scenario, and every SYS, ARCH and MOD design element is traced to verification evidence (matrix coverage 100%).
- **SC-004**: Every injected fault (fob timeout, CAN/LIN loss, latch switch stuck, actuator open-load, low voltage, replay/relay frame, corrupted calibration) is detected and results in the specified DTC, degraded mode or security event with no false lock confirmation.
- **SC-005**: Every security event in the test campaign is retained in the security log in order with a monotonic counter and passes integrity verification, and unauthorized reads or writes are rejected.
- **SC-006**: Mechanical unlocking remains functional with the walk-away software disabled or unpowered, demonstrated on vehicle.
- **SC-007**: All Mermaid diagrams and the V-Model validators pass with 100% traceability coverage and zero orphaned or uncovered items.

## Assumptions

- Walk-away locking is ASIL QM per the Task.md example; `REQ-BODY-DOOR-014` is owned by the body access-and-security function page and is not re-scoped here.
- The 2 s lock threshold, 500 ms debounce, 100 mm hysteresis, timeouts, task periods, voltage and temperature ranges, current limits, security log capacity and DTC numbers are illustrative engineering assumptions to be confirmed with the owning ECU teams and vehicle timing analysis. Where ECU-layer pages use a different illustrative update period (for example the 100 ms key-zone frame cycle in [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md)), the value in that ECU page is the owner baseline and this package's period is to be reconciled there.
- The BCM is the LIN master for the door modules and receives authenticated fob localization data from a keyless entry/ranging subsystem over CAN FD (or an equivalent gateway path).
- The access-and-security function page `book/02-domains/body/03-functions/access-and-security.md` is still planned by the body handbook workstream and is referenced as a plain path until it exists; [door-control.md](../../book/02-domains/body/03-functions/door-control.md) and the [door and access deep dive](../../book/02-domains/body/deep-dives/door-and-access.md) exist and are linked.
- ECU context pages under `ecus/bcm/` and `ecus/door-module/` exist and are linked; implementation source files do not exist yet, so the source paths in `plan.md`, `tasks.md` and `module-design.md` remain planned locations.
- Standards citations use public landing pages accessed 2026-12-25; no clause numbers are asserted beyond standard names.

## References

- Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
- Task.md (`../../Task.md`, local-only)
- [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)
- [Body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md)
- [Body requirements traceability](../../book/02-domains/body/04-requirements/traceability.md)
- [Book traceability matrix](../../book/04-requirements/traceability-matrix.md)
- [Scenario conventions](../../book/05-scenarios/scenario-conventions.md)
- [Door control function page](../../book/02-domains/body/03-functions/door-control.md)
- [Door and access deep dive](../../book/02-domains/body/deep-dives/door-and-access.md)
- [BCM README](../../ecus/bcm/README.md) and [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md)
- [Door module README](../../ecus/door-module/README.md) and [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md)
- [ISO 26262](https://www.iso.org/standard/68383.html) (accessed 2026-12-25)
- [ISO/SAE 21434](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
- [UNECE R155](https://unece.org/transport/vehicle-regulations/un-r155-cybersecurity-and-csms) (accessed 2026-12-25)
- [ISO 14229-1 UDS](https://www.iso.org/standard/72439.html) (accessed 2026-12-25)
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
- [LIN Consortium](https://www.lin-cia.org/) (accessed 2026-12-25)

## V-Model Artifacts

- [requirements.md](./v-model/requirements.md)
- [acceptance-plan.md](./v-model/acceptance-plan.md)
- [system-design.md](./v-model/system-design.md)
- [system-test.md](./v-model/system-test.md)
- [architecture-design.md](./v-model/architecture-design.md)
- [integration-test.md](./v-model/integration-test.md)
- [module-design.md](./v-model/module-design.md)
- [unit-test.md](./v-model/unit-test.md)
- [hazard-analysis.md](./v-model/hazard-analysis.md)
- [traceability-matrix.md](./v-model/traceability-matrix.md)
