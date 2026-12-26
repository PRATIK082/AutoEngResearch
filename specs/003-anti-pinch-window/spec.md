# Feature Specification: Power Window Anti-Pinch and One-Touch Control

**Feature Branch**: `003-anti-pinch-window`

**Created**: 2026-12-25

**Status**: Approved

**Input**: User description: "Power window anti-pinch for the body domain, derived from upstream REQ-BODY-WIN-001..010 (focus on anti-pinch and one-touch auto-up). Front/rear door window motor control with Hall sensor speed monitoring / current ripple detection (illustrative), obstacle detection and reversal within defined force limits (e.g., <100 N per FMVSS 118 / UNECE R21 illustrative; verify against regulations), one-touch auto-up/down, thermal protection, child lock, motor stall detection; fault injection (Hall sensor loss, motor stall, LIN loss, voltage drop, MOSFET short) -> degraded behavior + DTC. ASIL B (illustrative). Include state machine, sequence diagram of obstruction reversal, safety/FFI, hazard analysis, calibration/learning, diagnostics, and cross-reference REQ-BODY-WIN-* IDs."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Occupant Protection During Closing (Priority: P1)

A driver or the BCM commands a window to close (manual hold, one-touch auto-up, or global close). If a child, pet, or object obstructs the window in the pinch zone, the door module detects the load from Hall-sensor speed change and motor-current ripple evidence *(illustrative)*, stops and reverses the motor within the force and timing limits, and reports the reversal. Auto-up and global close remain disabled whenever position normalization, sensor health, or supply voltage cannot guarantee anti-pinch protection.

**Why this priority**: Missed or late reversal is the primary safety hazard (entrapment with closing force above the 100 N regulatory limit). This story is the minimum viable safety slice and must be independently testable on a motor rig before any convenience feature is enabled.

**Independent Test**: On the door-module bench with a motor rig, calibrated compliant obstacle, Hall/current capture, and programmable supply, run auto-up, manual-up, and global-close obstruction tests at warm/cold and 9-16 V corners; verify stop-and-reverse timing, force below the regulatory threshold, reopening position, and auto-up inhibit under invalid normalization/faults. [Acceptance scenarios](../../book/02-domains/body/04-requirements/stakeholder-needs.md) trace to upstream `REQ-BODY-WIN-001..010` and `SCN-BODY-WIN-001..005` on the planned `book/02-domains/body/03-functions/window-control.md` page.

**Acceptance Scenarios**:

1. **Given** the window is closing in auto-up at 12.0 V with valid normalization and an obstacle enters the pinch zone, **When** Hall speed drops and current ripple rises above the qualified threshold for the configured persistence window, **Then** the door module stops the motor and applies reverse drive within 50 ms *(illustrative)* of qualified detection, the squeezing force remains below 100 N *(illustrative regulatory target to verify against FMVSS No. 118 S5.1/S5.2 and UNECE R21 paragraph 5.8)*, and the window opens to the regulatory release position.
2. **Given** the door is soaked at -20 C *(illustrative)* with a new stiff seal and the supply is 9.5 V *(illustrative)*, **When** the window closes with no obstacle present, **Then** the door module does not falsely reverse, completes the closing cycle, and stores no anti-pinch DTC.
3. **Given** the door module has invalid normalization after a battery disconnect or corrupted NVM record, **When** a one-touch auto-up or global-close request is issued, **Then** automatic closing is inhibited and the module reports normalization-required/calibration-fault status while manual closing is restricted to the defined safe behavior.
4. **Given** the Hall sensor is open-circuited during a closing cycle, **When** the loss is detected by plausibility checks, **Then** the motor is de-energized, auto-up and global close are inhibited, a Hall-sensor-loss DTC is stored, and degraded manual behavior follows the defined rule.

---

### User Story 2 - Convenient Manual, One-Touch, and Global Window Operation (Priority: P2)

With the safety supervision chain established, occupants operate windows through local switches and the BCM through LIN: manual hold-to-move stops on release, one-touch auto-up/down moves to the end stop, a second actuation stops auto motion, and global close executes with the same anti-pinch supervision. Commands are arbitrated by defined priority and H-bridge direction reversals observe dead time.

**Why this priority**: Delivers the everyday convenience expected from power windows while reusing the P1 safety chain. It can be demonstrated independently once the safety slice is stable.

**Independent Test**: On the bench/HIL with LIN master simulator and local switches, verify manual tracking and debounce, one-touch auto-up/down completion and interruption, global close completion/failure status, arbitration priority under conflicting commands, and reversal dead time.

**Acceptance Scenarios**:

1. **Given** the module is READY with valid normalization, **When** the driver releases the manual switch mid-travel, **Then** the motor de-energizes within 50 ms *(illustrative)* and the window stops at the current position.
2. **Given** the window is fully open and normalization is valid, **When** the driver gives one short auto-up pulse, **Then** the window closes fully under active anti-pinch supervision without further switch input.
3. **Given** auto-down is active, **When** the driver presses the switch a second time, **Then** motion stops at the current position.
4. **Given** a global-close request arrives from the BCM and a local down switch is pressed, **When** both commands are present, **Then** the local switch takes priority according to the arbitration rules and conflicting simultaneous up/down requests are ignored.

---

### User Story 3 - Protection, Child Lock, Diagnostics, and Degraded Operation (Priority: P3)

The door module protects the motor against thermal overload and stalls, enforces rear child lock, manages sleep/wake and supply-voltage excursions, and provides UDS diagnostics and DTCs for Hall loss, stall, LIN loss, voltage drop/overvoltage, MOSFET/H-bridge short, and calibration corruption. Every fault maps to a defined degradation and testable diagnostic record.

**Why this priority**: Completes production readiness and workshop diagnosability. It can be developed and tested in parallel after the P1/P2 interfaces are stable.

**Independent Test**: On HIL with fault injection and a UDS tester, exercise thermal accumulation/inhibit/recovery, stall shutdown, child-lock rear-switch inhibit, LIN timeout safe stop, supply under/over-voltage and brownout, MOSFET-short fault input, sleep/wake with NVM retention, and UDS 0x19/0x22/0x14/0x31 service responses.

**Acceptance Scenarios**:

1. **Given** the rear child lock is LOCKED from the BCM, **When** a rear passenger presses the rear local switch, **Then** the window does not move, child-lock status is reported, and front/global-close operation remains available with anti-pinch active.
2. **Given** the motor is blocked with high current and no Hall edges for 100 ms *(illustrative)*, **When** stall is qualified, **Then** the motor de-energizes within 50 ms *(illustrative)*, a stall DTC is stored, and the system enters DEGRADED.
3. **Given** valid LIN command frames cease during a LIN-commanded global close, **When** 300 ms *(illustrative)* elapses without a valid frame, **Then** the motor de-energizes, auto-up/global close is inhibited, a LIN-loss DTC is stored, and local manual control remains available.
4. **Given** a stall DTC and freeze frame are stored, **When** a UDS tester reads DTCs/DIDs and clears DTCs across a reset, **Then** responses arrive within the P2Server_max target *(illustrative 50 ms)*, data persists across reset, and clearing updates status bits.

---

### Edge Cases

- Battery disconnect or corrupted NVM calibration record: normalization invalid, auto-up/global close inhibited, fail-safe defaults loaded, calibration-corruption DTC stored.
- Supply voltage at 9.0 V / 16.0 V boundaries and brownout reset during motor drive: drive inhibited outside range, H-bridge reset-safe, normalization invalidated after brownout, DTC stored.
- Cold stiff seal (-20 C illustrative) and low supply (9.5 V illustrative) with no obstacle: no false reversal, closing completes.
- Single Hall glitch or single-sample current spike: rejected by qualification/persistence logic; no reversal and no DTC.
- Hall sensor open/short/stuck, MOSFET/H-bridge short, motor stall, LIN checksum/PID errors and LIN timeout: defined degradation and DTC for each class.
- Second switch actuation or opposing direction command during auto motion: motion stops and direction reversal respects dead time without simultaneous opposing H-bridge drive.
- Rear switch pressed while child lock LOCKED or child-lock signal stale/invalid: fails locked, no rear window motion.
- Thermal model at warning/limit/recovery boundaries: derate then inhibit then recover with hysteresis.
- UDS service request without security access for calibration/routine/actuator test: rejected with NRC 0x33; unknown DID/RID rejected with NRC 0x31.
- Sunroof, door-lock, and lighting functions are outside this feature's scope.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (`REQ-001`): The door module MUST provide manual up/down window motion from qualified local switches or LIN commands, stop within 50 ms *(illustrative)* of release/end-stop detection, and debounce switch inputs for 10-30 ms *(illustrative)*.
- **FR-002** (`REQ-002`): The door module MUST provide one-touch auto-up to the closed end stop with anti-pinch supervision active, and MUST inhibit auto-up whenever normalization is invalid, a blocking fault is present, or supply voltage is out of range.
- **FR-003** (`REQ-003`): The door module MUST provide one-touch auto-down to the fully open end stop and stop on second actuation or opposing command.
- **FR-004** (`REQ-004`): The door module MUST detect an obstruction during closing from Hall-sensor speed and motor-current ripple evidence *(illustrative)*, stop and reverse within 50 ms *(illustrative)* of qualified detection, keep closing force below 100 N *(illustrative regulatory target; verify FMVSS No. 118 S5.1/S5.2 and UNECE R21 paragraph 5.8)*, and reopen to the required release position.
- **FR-005** (`REQ-005`): The door module MUST evaluate anti-pinch only within the calibrated pinch zone with bounded start-up/end-stop blanking windows that never suppress detection at a regulated test-rod location.
- **FR-006** (`REQ-006`): The door module MUST track position using qualified Hall pulses, normalize against upper/lower end stops, persist learned data with a validity flag and CRC, and disable auto-up whenever normalization is invalid, lost, or corrupted.
- **FR-007** (`REQ-007`): The door module MUST estimate motor thermal load, derate/inhibit drive at warning/limit thresholds, store a thermal DTC, and recover with hysteresis.
- **FR-008** (`REQ-008`): The door module MUST honor child-lock state, ignore rear local switch inputs while locked, report child-lock status, and keep front switches and authorized global close available.
- **FR-009** (`REQ-009`): The door module MUST detect motor stall (no Hall edges and/or current above stall threshold for 100 ms illustrative), de-energize within 50 ms *(illustrative)*, store a stall DTC, and enter degraded mode.
- **FR-010** (`REQ-010`): The door module MUST detect, debounce, and store DTCs for Hall-sensor loss, motor stall, LIN loss, supply voltage drop/overvoltage, and MOSFET/H-bridge short, and MUST enter the defined degradation for each fault.
- **FR-011** (`REQ-011`): The door module MUST act as a LIN 2.2A responder to the BCM, accept commands, publish status, reject invalid frames, and on 300 ms *(illustrative)* communication loss stop LIN-commanded motion safely while retaining local switch control.
- **FR-012** (`REQ-012`): The door module MUST monitor supply voltage, inhibit automatic closing and motor drive outside 9-16 V *(illustrative)*, handle overvoltage and brownout safely, store voltage DTCs, and require re-normalization after brownout reset.
- **FR-013** (`REQ-013`): The door module MUST sleep after LIN/switch inactivity, wake on LIN or local switch, and retain learned position, calibration, and DTC data in NVM across power cycles.
- **FR-014** (`REQ-014`): The door module MUST execute BCM global-close requests with anti-pinch supervision active, abort/reverse on obstacle or abort safely on bus loss, and report completion/failure status.
- **FR-015** (`REQ-015`): The door module MUST arbitrate commands by priority (local stop over local switch over global close over other LIN commands), ignore conflicting simultaneous up/down requests, and enforce a 50 ms *(illustrative)* direction-reversal dead time.

### Non-Functional, Interface, and Constraint Requirements

- **Non-functional** (`REQ-NF-001..004`): timing budgets (latency, stop, reversal, position update), ASIL B and freedom from interference *(illustrative pending HARA)*, environmental/EMC robustness per OEM validation plan referencing ISO 16750-1:2023, and UDS DTC/DID persistence with response within P2Server_max *(illustrative 50 ms)*. See [v-model/requirements.md](./v-model/requirements.md).
- **Interface** (`REQ-IF-001..005`): LIN 2.2A command/status frames, two-channel Hall sensor interface with open/short detection, H-bridge PWM/current-sense/fault interface, UDSonLIN diagnostics (ISO 14229-1:2026, ISO 14229-7:2022), and local switch inputs with debounce and wiring plausibility.
- **Constraint** (`REQ-CN-001..004`): 9-16 V operating supply *(illustrative)* with transient tolerance, regulatory force/reopening validation per FMVSS No. 118 and UNECE R21, Classic AUTOSAR + MISRA C + fixed-point/no-dynamic-allocation + ISO 26262 ASIL B process *(illustrative)*, and CRC-16 redundant NVM with security-protected calibration writes.

### Key Entities *(include if feature involves data)*

- **CalibrationRecord**: CRC-16-protected parameters for pinch thresholds, compensation, blanking, timing, and LIN schedule; range-checked and only writable through security-protected UDS services.
- **LearnedPositionRecord**: Learned upper/lower end-stop references, normalization-valid flag, generation counter, and CRC-16 stored in NVM.
- **PinchEventRecord / FreezeFrame**: Snapshot of position, Hall/current window, supply voltage, timestamps, and normalization validity captured on pinch or fault confirmation.
- **Command and Status Snapshots**: LIN/switch command with source, direction, mode, sequence counter, and timestamp; status snapshot with position, motion state, fault flags, and child-lock status.
- **FaultRecord**: DTC code, ISO 14229-1 status byte, severity/degraded mode mapping, and freeze-frame context persisted in NVM.
- **Operational State**: OFF, STANDBY, READY, MOVING_UP, MOVING_DOWN, REVERSING, DEGRADED, FAULT as defined in [v-model/system-design.md](./v-model/system-design.md) with a Mermaid state machine.

### Upstream Body Trace

| Upstream ID | Source (verified with `Test-Path` at validation time) | Feature coverage |
|-------------|-------------------------------------------------------|------------------|
| `StR-BODY-WIN-001` | [book/02-domains/body/04-requirements/stakeholder-needs.md](../../book/02-domains/body/04-requirements/stakeholder-needs.md) | Anti-pinch occupant protection goal, safe-state and force-limit requirements (`REQ-004`, `REQ-005`, `REQ-CN-002`, `REQ-NF-002`) |
| `REQ-BODY-WIN-001` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - one-touch up and down | `REQ-001`, `REQ-002`, `REQ-003`; acceptance `ATP-001-A/B`, `ATP-002-A/B`, `ATP-003-A/B` |
| `REQ-BODY-WIN-002` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - anti-pinch force limit and reversal | `REQ-004`, `REQ-005`, `REQ-NF-001`, `REQ-CN-002`; acceptance `ATP-004-A/B`, `ATP-005-A/B`, `ATP-CN-002-A` |
| `REQ-BODY-WIN-003` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - global close with anti-pinch and authenticated request | `REQ-014` for door-module execution and anti-pinch; BCM owns remote authentication/range; acceptance `ATP-014-A` |
| `REQ-BODY-WIN-004` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - ventilation and partial-open position | Out of scope for this feature package (upstream-only; documented assumption) |
| `REQ-BODY-WIN-005` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - child lock | `REQ-008`; acceptance `ATP-008-A`, system `STP-006-A` |
| `REQ-BODY-WIN-006` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - thermal protection | `REQ-007`; acceptance `ATP-007-A`, system `STP-004-A` |
| `REQ-BODY-WIN-007` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - Hall and motor circuit fault reaction | `REQ-009`, `REQ-010`, `REQ-011`, `REQ-012`; acceptance `ATP-009-A`, `ATP-010-A/B`, `ATP-011-B`, `ATP-012-A/B` |
| `REQ-BODY-WIN-008` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - diagnostics via UDS and DTC storage | `REQ-010`, `REQ-IF-004`, `REQ-NF-004`; acceptance `ATP-IF-004-A`, `ATP-NF-004-A` |
| `REQ-BODY-WIN-009` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - LIN switch and CAN coordination | `REQ-011`, `REQ-012`, `REQ-IF-001` (timeout aligned at 300 ms illustrative); acceptance `ATP-011-A/B`, `ATP-IF-001-A`; CAN FD coordination remains in BCM/vehicle scope |
| `REQ-BODY-WIN-010` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - low-voltage behaviour and normalization | `REQ-006`, `REQ-012`, `REQ-CN-001`; acceptance `ATP-006-A/B`, `ATP-012-A/B`, `ATP-CN-001-A` |
| `SCN-BODY-WIN-001..005` | [window-control.md](../../book/02-domains/body/03-functions/window-control.md) - normal one-touch/ventilation; obstacle anti-pinch; child lock; Hall/motor/LIN timeout; low voltage and thermal protection | Feature acceptance scenarios (`ATP`/`SCN` in [v-model/acceptance-plan.md](./v-model/acceptance-plan.md)) are derived from and complement the upstream scenario block |
| `PP-BODY-003` | [PP-BODY-003-window-anti-pinch-false-reversal.md](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) | Normalization validity, temperature/voltage compensation, event qualification, and degraded-mode requirements (`REQ-004`, `REQ-005`, `REQ-006`, `REQ-010`, `REQ-012`) |

The door-module ECU handbook pages exist at validation time ([ecus/door-module/README.md](../../ecus/door-module/README.md), [architecture.md](../../ecus/door-module/architecture.md), [working-concept.md](../../ecus/door-module/working-concept.md), and [SWC-DDM-WIN.md](../../ecus/door-module/swcs/SWC-DDM-WIN.md)); implementation source paths under `ecus/door-module/swcs/<swc>/src/` and `tests/` remain planned paths owned by later implementation phases. Upstream `REQ-BODY-WIN-002` uses an illustrative 100 ms detection-to-reversal command and 300 ms release-travel budget; this feature adopts a tighter 50 ms internal target *(illustrative)*. Upstream allocates ASIL B to anti-pinch/global close/one-touch auto-up/fault reaction, ASIL A to child lock and low-voltage behaviour, and QM to comfort/thermal/diagnostics/interfaces; pending the door-module HARA, this package conservatively marks safety-related requirements ASIL B *(illustrative)*.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of closing-mode obstruction tests (auto-up, manual up, global close) at regulatory rod locations and warm/cold supply corners stop and reverse with squeezing force below 100 N and within the defined reversal timing budget *(illustrative target; verified by ATP-004-A, ATP-CN-002-A)*.
- **SC-002**: 0 false reversals and 0 missed reversals across the false-reversal matrix (-20 C to +60 C illustrative x 9/12/13.5/16 V x new/aged seal) and across Hall glitch injection *(verified by ATP-004-B, STP-002-B, ATP-NF-003-A)*.
- **SC-003**: 100% of requirements (`REQ-001..015`, `REQ-NF-001..004`, `REQ-IF-001..005`, `REQ-CN-001..004`) are covered by acceptance test cases and scenarios; all system components, architecture modules, and testable module designs have paired tests (V-Model validators exit 0, traceability matrix generated).
- **SC-004**: Every injected fault class (Hall sensor loss, motor stall, LIN loss, supply drop/overvoltage, MOSFET/H-bridge short, calibration corruption) produces the defined degraded/safe behavior and a corresponding DTC readable over UDS with response within P2Server_max *(illustrative 50 ms)* and persistence across reset.
- **SC-005**: Child lock active blocks 100% of rear local switch attempts and fails locked on stale/invalid child-lock input; front and authorized global-close behavior remains with anti-pinch active.
- **SC-006**: Command-to-motion, release-to-stop, detection-to-reverse, and position-update timing budgets are met in 100% of repeated measurements, and 100% of module branch/decision test targets are exercised by the unit test plan *(illustrative targets confirmed by HIL timing and coverage evidence)*.

## Assumptions

- The feature is implemented in the door module (`ecus/door-module` handbook pages exist; source paths are planned); the BCM is the LIN master and source of child-lock state and global-close requests.
- ASIL B is an illustrative classification: upstream allocates ASIL B to anti-pinch/global close/auto-up/fault reaction, ASIL A to child lock and low-voltage behaviour, and QM to comfort/thermal/diagnostics/interfaces; the final safety goals and ASIL must be confirmed by the door-module HARA per ISO 26262-3:2018 ([ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25).
- All numeric values (50 ms internal reversal target under upstream's illustrative 100 ms/300 ms budget, 100 ms stall qualification, 4-200 mm pinch zone, 10-30 ms debounce, 9-16 V supply window, 300 ms LIN timeout aligned with upstream `REQ-BODY-WIN-009`, 5 s sleep timeout, CRC-16, 10/20 ms LIN schedule, thermal thresholds) are *(illustrative)* engineering assumptions pending OEM specification, calibration, and homologation validation.
- Regulatory compliance is verified against the exact test procedures of FMVSS No. 118 ([49 CFR 571.118](https://www.law.cornell.edu/cfr/text/49/571.118), accessed 2026-12-25) and UNECE R21 ([UNECE R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25); the 100 N limit is regulatory, while design margins must be confirmed with the homologation authority.
- The upstream `REQ-BODY-WIN-001..010` and `SCN-BODY-WIN-001..005` blocks in [window-control.md](../../book/02-domains/body/03-functions/window-control.md) are present at validation time; the feature mapping is recorded in the Upstream Body Trace table above. Ventilation/partial-open (`REQ-BODY-WIN-004`) is intentionally out of scope for this feature package.
- `ecus/door-module/` exists as a populated handbook folder at validation time; all source and test paths under it and `tests/` are planned implementation targets, not yet implemented.
- The sensing concept is Hall-sensor speed monitoring plus motor-current ripple analysis *(illustrative; established in vendor/academic practice - [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf), accessed 2026-12-25)*; exact hardware selection is an OEM/Tier-1 decision.
- Sunroof control, door locks, lighting, and the ventilation/partial-open position are out of scope for this feature package; BCM-side remote authentication and range for global close are outside the door-module feature boundary.

## References

- [49 CFR 571.118 / FMVSS No. 118, Power-operated window, partition, and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) (accessed 2026-12-25) - S5.1 stop/reverse before 100 N, S5.2 reopening requirement; verify exact clauses and test procedures with homologation.
- [UNECE Regulation No. 21, Rev.2 Amend.4 (2025)](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-25) - interior fittings; paragraph 5.8 closing-force/automatic-reversal provisions (confirm applicability and test procedure).
- [ISO 26262 package (2018 series)](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-25) - functional safety; ASIL classification is illustrative pending HARA.
- [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) (accessed 2026-12-25) - environmental conditions and testing for automotive E/E equipment.
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) (accessed 2026-12-25) - UDS application layer and UDSonLIN.
- [LIN standards / ISO 17987 series](https://lin-cia.org/standards) and [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) (accessed 2026-12-25) - LIN protocol and conformance.
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-25) and [MISRA C](https://misra.org.uk/misra-c/) (accessed 2026-12-25) - platform and coding constraints.
- [Microchip application note doc7559 - anti-pinch window control](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) (accessed 2026-12-25) - vendor background on current-ripple/Hall anti-pinch sensing *(illustrative concept)*.
- Problem pattern [PP-BODY-003](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md) - window anti-pinch false reversal pattern used to derive normalization validity, compensation, and plausibility requirements.
