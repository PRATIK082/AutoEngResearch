# Tasks: Walk-Away Locking

**Input**: Design documents from `/specs/001-walk-away-locking/`

**Prerequisites**: plan.md, spec.md, v-model/requirements.md, v-model/acceptance-plan.md, v-model/system-design.md, v-model/system-test.md, v-model/hazard-analysis.md, v-model/architecture-design.md, v-model/integration-test.md, v-model/module-design.md, v-model/unit-test.md

**Tests**: Required. This is a TDD-ordered V-Model feature package; tests are written first at every level (unit, integration, system, acceptance) and must fail before implementation.

**Organization**: Tasks are grouped by user story (US1 P1, US2 P2, US3 P3) with V-Model traceability comments and per-hazard verification tasks.

<!-- v-model:traces requirements=REQ-001..REQ-015,REQ-NF-001..REQ-NF-006,REQ-IF-001..REQ-IF-005,REQ-CN-001..REQ-CN-004 system=SYS-001..SYS-010 architecture=ARCH-001..ARCH-010 modules=MOD-001..MOD-013 hazards=HAZ-001..HAZ-018 version=v0.7.0 -->

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- **[HAZARD-ELEVATED]**: Priority elevated because the task addresses a module or interface implicated by a high-risk hazard in `v-model/hazard-analysis.md`
- Every task cites at least one V-Model identifier in a `<!-- traces-to: ... -->` comment on the same line.
- Implementation tasks carry an `Implements <IDs>` directive naming canonical V-Model IDs.
- Include exact planned file paths in descriptions; source paths under `ecus/` are planned until the ECU-layer workstream lands them.

## Path Conventions

- **Feature documentation (this package)**: `specs/001-walk-away-locking/` with paired V-Model artifacts in `specs/001-walk-away-locking/v-model/`.
- **Planned BCM source (SWC-BCM-DOOR)**: `ecus/bcm/swcs/door/src/`; planned BCM tests: `ecus/bcm/swcs/door/tests/{unit,integration,system}/`.
- **Planned door-module source (SWC-DDM-LOCK)**: `ecus/door-module/swcs/lock/src/`; planned door-module tests: `ecus/door-module/swcs/lock/tests/{unit,integration}/`.
- This task list is authored in a documentation-only repository state; only `specs/001-walk-away-locking/` is modified by the current workstream. Source and test tasks are specified for the implementation workstream that owns `ecus/`.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify the feature specification baseline and configure the planned AUTOSAR Classic, SIL/HIL and diagnostic test infrastructure.

- [ ] T001 Verify V-Model artifact status and coverage baseline with the Windows PowerShell 5.1 validators in `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` section 8.1 before implementation starts <!-- traces-to: REQ-CN-001, SYS-010, ARCH-009 -->
- [ ] T002 [P] Create planned source and test directory layout for `SWC-BCM-DOOR` and `SWC-DDM-LOCK` under `ecus/bcm/swcs/door/` and `ecus/door-module/swcs/lock/` <!-- traces-to: SYS-001, SYS-005, ARCH-001, ARCH-004, MOD-001, MOD-005 -->
- [ ] T003 [P] Configure the planned AUTOSAR Classic build (RTE, 20 ms cyclic task, NvM blocks for calibration and DTCs, watchdog supervision) per `plan.md` Technical Context <!-- traces-to: REQ-NF-005, SYS-010, ARCH-009, MOD-012 -->
- [ ] T004 [P] Set up the HIL/SIL harness and diagnostic tester configuration (CAN FD restbus, LIN door-module simulation, UDS client for services 0x14, 0x19, 0x22, 0x27, 0x2E) <!-- traces-to: REQ-IF-001, REQ-IF-002, REQ-IF-003, SYS-004, SYS-006 -->
- [ ] T005 [P] Define shared RTE signal and data types from the Data Design View (fob sample, consensus, lock command, lock status, calibration record, DTC record, security event) <!-- traces-to: REQ-015, REQ-013, REQ-NF-006, SYS-006, SYS-008 -->

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement and unit-test the shared calibration, power-mode and platform-assurance modules that every user story depends on.

**CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T006 [P] **Write unit tests** (RED) for MOD-010 Calibration Parameter Store (UTP-010-A, UTP-010-B; UTS-010-A1, UTS-010-A2, UTS-010-B1) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-010, ARCH-007, SYS-008, REQ-015, REQ-CN-004 -->
- [ ] T007 [P] **Write unit tests** (RED) for MOD-011 Power Mode Sleep and Wake Handler (UTP-011-A) and MOD-012 Platform Watchdog and Runtime Wrapper (UTP-012-A) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-011, MOD-012, ARCH-008, ARCH-009, SYS-009, SYS-010, REQ-NF-003, REQ-NF-005 -->
- [ ] T008 **Implement modules** (GREEN) MOD-010 Calibration Parameter Store in `ecus/bcm/swcs/door/src/calibration_store.c`. Implements REQ-015, REQ-CN-004, SYS-008, ARCH-007, MOD-010. <!-- traces-to: MOD-010 -> ARCH-007 -> SYS-008 -> REQ-015, REQ-CN-004, HAZ-014 -->
- [ ] T009 **[HAZARD-ELEVATED]** **Implement modules** (GREEN) MOD-012 Platform Watchdog and Runtime Wrapper in `ecus/bcm/swcs/door/src/platform_runtime_wrapper.c`. Implements REQ-NF-005, SYS-010, ARCH-009, MOD-012. <!-- traces-to: MOD-012 -> ARCH-009 -> SYS-010 -> REQ-NF-005, HAZ-017 -->
- [ ] T010 **Implement modules** (GREEN) MOD-011 Power Mode Sleep and Wake Handler in `ecus/bcm/swcs/door/src/power_mode_handler.c`. Implements REQ-NF-003, SYS-009, ARCH-008, MOD-011. <!-- traces-to: MOD-011 -> ARCH-008 -> SYS-009 -> REQ-NF-003, HAZ-015, HAZ-016 -->
- [ ] T011 [P] Establish shared NvM and DTC memory layout, DID definitions and security event log storage interface per the Data Design View <!-- traces-to: REQ-013, REQ-015, REQ-NF-006, SYS-006, SYS-007, ARCH-010 -->

**Checkpoint**: Calibration, power-mode, platform wrapper and shared data layout are ready; user story implementation can begin.

---

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**Story**: US1 - Automatic walk-away locking for all key fobs (P1).

**Goal**: Deliver the normal and multi-fob walk-away lock path with boundary debounce, authenticated fob input, per-door lock feedback, single retry and confirmation flash within 2 s.

**Independent Test**: On the HIL bench and vehicle with all doors closed, arm monitoring with a fob inside, walk the fob out of the interior zone, and verify all doors report LOCKED within 2 s; repeat with boundary dwell and with two fobs exiting one after the other.

### Tests for User Story 1 (RED)

- [ ] T012 [P] [US1] **Write unit tests** (RED) for MOD-001 Walk-Away State Machine (UTP-001-A, UTP-001-B; UTS-001-A1 to UTS-001-A4, UTS-001-B1 to UTS-001-B5) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-001, ARCH-001, SYS-001, SYS-003, REQ-001, REQ-002, REQ-007 -->
- [ ] T013 [P] [US1] **Write unit tests** (RED) for MOD-002 Fob Zone Debouncer and Hysteresis Filter (UTP-002-A, UTP-002-B) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-002, ARCH-002, SYS-002, REQ-004, REQ-005 -->
- [ ] T014 [P] [US1] **Write unit tests** (RED) for MOD-003 Multi-Fob Consensus Aggregator (UTP-003-A) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-003, ARCH-002, SYS-002, REQ-005 -->
- [ ] T015 [P] [US1] **Write unit tests** (RED) for MOD-004 Lock Command Arbiter and Feedback Monitor (UTP-004-A) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-004, ARCH-003, SYS-004, REQ-006, REQ-IF-001 -->
- [ ] T016 [P] [US1] **Write unit tests** (RED) for MOD-005 Door Module Lock Actuator Sequencer (UTP-005-A) in `ecus/door-module/swcs/lock/tests/unit/` <!-- traces-to: MOD-005, ARCH-004, SYS-005, REQ-006, REQ-011, REQ-IF-005 -->
- [ ] T017 [P] [US1] **Write unit tests** (RED) for MOD-006 Latch Switch Debouncer and Fault Detector (UTP-006-A, UTP-006-B) in `ecus/door-module/swcs/lock/tests/unit/` <!-- traces-to: MOD-006, ARCH-004, SYS-005, REQ-011, REQ-IF-005 -->
- [ ] T018 [P] [US1] **Write unit tests** (RED) for MOD-009 Secure Challenge-Response Verifier (UTP-009-A) in `ecus/bcm/swcs/door/tests/unit/` <!-- traces-to: MOD-009, ARCH-006, SYS-007, REQ-014, REQ-IF-004 -->

### Implementation for User Story 1 (GREEN)

- [ ] T019 [US1] **[HAZARD-ELEVATED]** **Implement modules** (GREEN) MOD-001 Walk-Away State Machine in `ecus/bcm/swcs/door/src/walkaway_state_machine.c`. Implements REQ-001, REQ-002, REQ-007, SYS-001, SYS-003, ARCH-001, MOD-001. <!-- traces-to: MOD-001 -> ARCH-001 -> SYS-001, SYS-003 -> REQ-001, REQ-002, REQ-007, HAZ-001, HAZ-002, HAZ-009 -->
- [ ] T020 [US1] **Implement modules** (GREEN) MOD-002 Fob Zone Debouncer and Hysteresis Filter in `ecus/bcm/swcs/door/src/fob_zone_filter.c`. Implements REQ-004, REQ-005, SYS-002, ARCH-002, MOD-002. <!-- traces-to: MOD-002 -> ARCH-002 -> SYS-002 -> REQ-004, REQ-005, HAZ-002, HAZ-003 -->
- [ ] T021 [P] [US1] **Implement modules** (GREEN) MOD-003 Multi-Fob Consensus Aggregator in `ecus/bcm/swcs/door/src/fob_consensus.c`. Implements REQ-005, SYS-002, ARCH-002, MOD-003. <!-- traces-to: MOD-003 -> ARCH-002 -> SYS-002 -> REQ-005, HAZ-002 -->
- [ ] T022 [US1] **[HAZARD-ELEVATED]** **Implement modules** (GREEN) MOD-004 Lock Command Arbiter and Feedback Monitor in `ecus/bcm/swcs/door/src/lock_arbiter.c`. Implements REQ-006, REQ-007, SYS-004, ARCH-003, MOD-004. <!-- traces-to: MOD-004 -> ARCH-003 -> SYS-004 -> REQ-006, REQ-007, HAZ-006, HAZ-009 -->
- [ ] T023 [US1] **Implement modules** (GREEN) MOD-005 Door Module Lock Actuator Sequencer in `ecus/door-module/swcs/lock/src/lock_actuator_sequencer.c`. Implements REQ-006, REQ-011, SYS-005, ARCH-004, MOD-005. <!-- traces-to: MOD-005 -> ARCH-004 -> SYS-005 -> REQ-006, REQ-011, HAZ-007 -->
- [ ] T024 [P] [US1] **Implement modules** (GREEN) MOD-006 Latch Switch Debouncer and Fault Detector in `ecus/door-module/swcs/lock/src/latch_debounce.c`. Implements REQ-011, SYS-005, ARCH-004, MOD-006. <!-- traces-to: MOD-006 -> ARCH-004 -> SYS-005 -> REQ-011, HAZ-008 -->
- [ ] T025 [US1] **Implement modules** (GREEN) MOD-009 Secure Challenge-Response Verifier in `ecus/bcm/swcs/door/src/secure_ranging_verifier.c`. Implements REQ-014, SYS-007, ARCH-006, MOD-009. <!-- traces-to: MOD-009 -> ARCH-006 -> SYS-007 -> REQ-014, HAZ-012 -->

### Run Unit Tests for User Story 1

- [ ] T026 [US1] **Run unit tests** for US1 modules and confirm UTP-001-A, UTP-001-B, UTP-002-A, UTP-002-B, UTP-003-A, UTP-004-A, UTP-005-A, UTP-006-A, UTP-006-B, UTP-009-A pass in SIL with mocked dependencies <!-- traces-to: UTP-001-A, UTP-001-B, UTP-002-A, UTP-002-B, UTP-003-A, UTP-004-A, UTP-005-A, UTP-006-A, UTP-006-B, UTP-009-A -->

### Write and Run Integration Tests for User Story 1

- [ ] T027 [P] [US1] **Write integration tests** for US1 module boundaries covering ITP-001-A, ITP-001-B, ITP-002-A, ITP-002-B, ITP-003-A, ITP-003-B, ITP-004-A, ITP-004-B, ITP-006-A, ITP-006-B, ITP-009-A in `ecus/bcm/swcs/door/tests/integration/` and `ecus/door-module/swcs/lock/tests/integration/` <!-- traces-to: ITP-001-A, ITP-001-B, ITP-002-A, ITP-002-B, ITP-003-A, ITP-003-B, ITP-004-A, ITP-004-B, ITP-006-A, ITP-006-B, ITP-009-A -->
- [ ] T028 [US1] **Run integration tests** for US1 seams and capture evidence for ITS-001-A1, ITS-002-A1, ITS-003-A1, ITS-003-A2, ITS-004-A1, ITS-004-A2, ITS-006-A1, ITS-009-A1 <!-- traces-to: ITS-001-A1, ITS-002-A1, ITS-003-A1, ITS-003-A2, ITS-004-A1, ITS-004-A2, ITS-006-A1, ITS-009-A1 -->

### Write and Run System Tests for User Story 1

- [ ] T029 [P] [US1] **Write system tests** for SYS-001, SYS-002, SYS-003, SYS-004, SYS-005, SYS-007 and SYS-010 covering STP-001-A, STP-001-B, STP-002-A, STP-002-B, STP-003-A, STP-003-B, STP-004-A, STP-004-B, STP-005-A, STP-005-B, STP-007-A, STP-007-B, STP-010-A, STP-010-B <!-- traces-to: STP-001-A, STP-001-B, STP-002-A, STP-002-B, STP-003-A, STP-003-B, STP-004-A, STP-004-B, STP-005-A, STP-005-B, STP-007-A, STP-007-B, STP-010-A, STP-010-B -->
- [ ] T030 [US1] **Run system tests** on the BCM HIL bench and confirm STS-001-A1, STS-002-A2, STS-003-A1, STS-004-A1, STS-005-A1, STS-007-A1, STS-010-A1 with timestamp traces (illustrative) <!-- traces-to: STS-001-A1, STS-002-A2, STS-003-A1, STS-004-A1, STS-005-A1, STS-007-A1, STS-010-A1 -->

### Write Acceptance Tests for User Story 1

- [ ] T031 [US1] **Write acceptance tests** for normal and multi-fob walk-away locking covering ATP-001-A, ATP-002-A, ATP-003-A, ATP-004-A, ATP-005-A, ATP-006-A, ATP-014-A, ATP-015-A and ATP-NF-001-A, including SCN-002-A1, SCN-004-A2, SCN-005-A2, SCN-006-A1, SCN-014-A1, SCN-015-A1 and SCN-NF-001-A1 <!-- traces-to: ATP-001-A, ATP-002-A, ATP-003-A, ATP-004-A, ATP-005-A, ATP-006-A, ATP-014-A, ATP-015-A, ATP-NF-001-A, SCN-002-A1, SCN-004-A2, SCN-005-A2, SCN-006-A1, SCN-014-A1, SCN-015-A1, SCN-NF-001-A1, REQ-002, REQ-005, REQ-006, REQ-014 -->

**Checkpoint**: US1 is functional on SIL and HIL; the normal and multi-fob walk-away lock path delivers the MVP.

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**Story**: US2 - Safe inhibition, mis-lock prevention and driver override (P2).

**Goal**: Prevent lock-in and partial locking by inhibiting on door ajar, occupant or fob inside, boundary chatter, manual override, low voltage, localization timeout, CAN/LIN loss and latch or actuator faults.

**Independent Test**: Inject door-ajar, boundary, occupant, second-fob, override, low-voltage, localization-timeout, bus-loss and latch-stuck conditions on the HIL bench; verify no lock command while inhibited, correct DTCs and recovery to lock within 2 s after the condition clears.

### Tests for User Story 2 (RED)

- [ ] T032 [P] [US2] **Write unit tests** (RED) for MOD-007 Fault and DTC Manager (UTP-007-A, UTP-007-B) and add inhibition boundary regression cases to UTP-001-A, UTP-002-A and UTP-006-A <!-- traces-to: MOD-007, ARCH-005, SYS-006, REQ-009, REQ-010, REQ-013, UTP-007-A, UTP-007-B -->

### Implementation for User Story 2 (GREEN)

- [ ] T033 [US2] **Implement modules** (GREEN) MOD-007 Fault and DTC Manager in `ecus/bcm/swcs/door/src/fault_dtc_manager.c`. Implements REQ-009, REQ-010, REQ-012, REQ-013, SYS-006, ARCH-005, MOD-007. <!-- traces-to: MOD-007 -> ARCH-005 -> SYS-006 -> REQ-009, REQ-010, REQ-012, REQ-013, HAZ-009, HAZ-010, HAZ-011 -->
- [ ] T034 [US2] **Implement modules** (GREEN) door-ajar, occupant, boundary, override and low-voltage inhibition wiring across MOD-001, MOD-002, MOD-003, MOD-004 and MOD-006. Implements REQ-003, REQ-004, REQ-007, REQ-008, REQ-012, SYS-001, SYS-003, ARCH-001, ARCH-003, MOD-001, MOD-002, MOD-004. <!-- traces-to: MOD-001, MOD-002, MOD-004, ARCH-001, ARCH-003, SYS-001, SYS-003, REQ-003, REQ-004, REQ-007, REQ-008, REQ-012, HAZ-001, HAZ-004, HAZ-005, HAZ-011 -->

### Run Unit Tests for User Story 2

- [ ] T035 [US2] **Run unit tests** for MOD-007 and regression of MOD-001, MOD-002, MOD-003, MOD-004, MOD-006 and MOD-010; confirm UTP-007-A, UTP-007-B and updated inhibition cases pass <!-- traces-to: UTP-007-A, UTP-007-B, UTP-001-A, UTP-002-A, UTP-003-A, UTP-004-A, UTP-006-A, UTP-010-A -->

### Write and Run Integration Tests for User Story 2

- [ ] T036 [P] [US2] **Write integration tests** for fault, override and sleep-race boundaries covering ITP-001-B, ITP-002-B, ITP-003-B, ITP-004-B, ITP-005-A, ITP-005-B, ITP-007-B, ITP-008-A, ITP-008-B <!-- traces-to: ITP-001-B, ITP-002-B, ITP-003-B, ITP-004-B, ITP-005-A, ITP-005-B, ITP-007-B, ITP-008-A, ITP-008-B -->
- [ ] T037 [US2] **Run integration tests** for US2 fault and override seams and capture evidence for ITS-001-B1, ITS-003-B1, ITS-004-B1, ITS-005-A1, ITS-007-B1, ITS-008-A1, ITS-008-A2 <!-- traces-to: ITS-001-B1, ITS-003-B1, ITS-004-B1, ITS-005-A1, ITS-007-B1, ITS-008-A1, ITS-008-A2 -->

### Write and Run System Tests for User Story 2

- [ ] T038 [P] [US2] **Write system tests** for SYS-006, SYS-008 and SYS-009 covering STP-006-A, STP-006-B, STP-006-C, STP-008-A, STP-008-B and STP-009-A <!-- traces-to: STP-006-A, STP-006-B, STP-006-C, STP-008-A, STP-008-B, STP-009-A -->
- [ ] T039 [US2] **Run system tests** for inhibition, fault and low-voltage scenarios and confirm STS-003-A2, STS-005-A1, STS-006-A1, STS-006-A2, STS-006-C2, STS-008-A2 and STS-009-A1 <!-- traces-to: STS-003-A2, STS-005-A1, STS-006-A1, STS-006-A2, STS-006-C2, STS-008-A2, STS-009-A1 -->

### Write Acceptance Tests for User Story 2

- [ ] T040 [US2] **Write acceptance tests** for door-ajar, override, mis-lock, timeout, latch-fault, low-voltage and sleep cases covering ATP-003-A, ATP-007-A, ATP-008-A, ATP-009-A, ATP-011-A, ATP-012-A and ATP-NF-003-A, including SCN-003-A1, SCN-003-A2, SCN-007-A1, SCN-008-A1, SCN-008-A2, SCN-009-A1, SCN-011-A1, SCN-012-A2 and SCN-NF-003-A1 <!-- traces-to: ATP-003-A, ATP-007-A, ATP-008-A, ATP-009-A, ATP-011-A, ATP-012-A, ATP-NF-003-A, SCN-003-A1, SCN-003-A2, SCN-007-A1, SCN-008-A1, SCN-008-A2, SCN-009-A1, SCN-011-A1, SCN-012-A2, SCN-NF-003-A1, REQ-003, REQ-007, REQ-008, REQ-009, REQ-011, REQ-012 -->

**Checkpoint**: US2 inhibition, mis-lock prevention, override and degraded behaviors work independently while US1 remains green.

---

## Phase 5: User Story 3 - [Title] (Priority: P3)

**Story**: US3 - Fault handling, diagnostics, security assurance and calibration (P3).

**Goal**: Complete the security event logger, diagnostic stack integration, UDS/LIN diagnostic services, calibration access gating and cybersecurity/safety assurance evidence.

**Independent Test**: On a bench or HIL with a diagnostic tester, verify security event retention and access control, UDS 0x19/0x14/0x22/0x2E/0x27 behavior, LIN diagnostic fault read-out, and evidence of the TARA, R155 CSMS mapping and ASIL QM process package.

### Tests for User Story 3 (RED)

- [ ] T041 [P] [US3] **Write unit tests** (RED) for MOD-013 Tamper-Evident Security Event Logger (UTP-013-A, UTP-013-B) and regression assertions for UTP-009-A and UTP-010-B <!-- traces-to: MOD-013, ARCH-010, SYS-007, REQ-NF-006, UTP-013-A, UTP-013-B, UTP-009-A, UTP-010-B -->

### Implementation for User Story 3 (GREEN)

- [ ] T042 [US3] **Implement modules** (GREEN) MOD-013 Tamper-Evident Security Event Logger in `ecus/bcm/swcs/door/src/security_event_logger.c` and configure the external MOD-008 UDS/LIN stack adapter in `ecus/bcm/swcs/door/src/uds_lin_adapter_config.c`. Implements REQ-013, REQ-IF-003, REQ-NF-006, SYS-007, ARCH-010, MOD-013, MOD-008. <!-- traces-to: MOD-013, MOD-008 -> ARCH-010, ARCH-005 -> SYS-007, SYS-006 -> REQ-013, REQ-IF-003, REQ-NF-006, HAZ-012, HAZ-013 -->

### Run Unit Tests for User Story 3

- [ ] T043 [US3] **Run unit tests** for MOD-013 and regression of MOD-009 and MOD-010; confirm UTP-013-A, UTP-013-B, UTP-009-A, UTP-010-A and UTP-010-B pass <!-- traces-to: UTP-013-A, UTP-013-B, UTP-009-A, UTP-010-A, UTP-010-B -->

### Write and Run Integration Tests for User Story 3

- [ ] T044 [P] [US3] **Write integration tests** for diagnostic, security and calibration seams covering ITP-006-B, ITP-007-A, ITP-007-B, ITP-010-A and ITP-010-B <!-- traces-to: ITP-006-B, ITP-007-A, ITP-007-B, ITP-010-A, ITP-010-B -->
- [ ] T045 [US3] **Run integration tests** for US3 seams and capture evidence for ITS-006-A2, ITS-006-B1, ITS-007-A1, ITS-007-A2, ITS-010-A1 and ITS-010-B1 <!-- traces-to: ITS-006-A2, ITS-006-B1, ITS-007-A1, ITS-007-A2, ITS-010-A1, ITS-010-B1 -->

### Write and Run System Tests for User Story 3

- [ ] T046 [P] [US3] **Write system tests** for diagnostic and security components covering STP-007-A, STP-007-B, STP-008-A and STP-008-B <!-- traces-to: STP-007-A, STP-007-B, STP-008-A, STP-008-B -->
- [ ] T047 [US3] **Run system tests** for security, calibration and E2E scenarios and confirm STS-007-A1, STS-007-B1, STS-008-A1, STS-008-B2 and STS-010-A2 <!-- traces-to: STS-007-A1, STS-007-B1, STS-008-A1, STS-008-B2, STS-010-A2 -->

### Write Acceptance Tests for User Story 3

- [ ] T048 [US3] **Write acceptance tests** for diagnostics, security logging, calibration integrity, environment, QM process, determinism, interfaces and constraints covering ATP-010-A, ATP-013-A, ATP-015-A, ATP-NF-002-A, ATP-NF-004-A, ATP-NF-005-A, ATP-NF-006-A, ATP-IF-001-A, ATP-IF-002-A, ATP-IF-003-A, ATP-IF-004-A, ATP-IF-005-A, ATP-CN-001-A, ATP-CN-002-A, ATP-CN-003-A and ATP-CN-004-A <!-- traces-to: ATP-010-A, ATP-013-A, ATP-015-A, ATP-NF-002-A, ATP-NF-004-A, ATP-NF-005-A, ATP-NF-006-A, ATP-IF-001-A, ATP-IF-002-A, ATP-IF-003-A, ATP-IF-004-A, ATP-IF-005-A, ATP-CN-001-A, ATP-CN-002-A, ATP-CN-003-A, ATP-CN-004-A, REQ-013, REQ-015, REQ-IF-001, REQ-IF-002, REQ-IF-003, REQ-IF-004, REQ-IF-005, REQ-CN-001, REQ-CN-002, REQ-CN-003, REQ-CN-004 -->

**Checkpoint**: All three user stories are complete and independently testable.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Per-hazard mitigation verification, acceptance campaign, traceability generation and compliance checks.

- [ ] T049 [P] Verify mitigation for HAZ-001 - occupant and fob-in-cabin prevention plus override - execute ATP-008-A and STP-003-B; record evidence <!-- traces-to: HAZ-001, REQ-007, REQ-008, SYS-001, SYS-003, ATP-008-A, STP-003-B -->
- [ ] T050 [P] Verify mitigation for HAZ-002 - multi-fob consensus and debounce prevent fob-inside misclassification - execute ATP-004-A, ATP-005-A and STP-002-A <!-- traces-to: HAZ-002, REQ-004, REQ-005, REQ-008, SYS-002, ATP-004-A, ATP-005-A, STP-002-A -->
- [ ] T051 [P] Verify mitigation for HAZ-003 - boundary debounce and hysteresis stop chatter - execute ATP-004-A and STP-002-A <!-- traces-to: HAZ-003, REQ-004, SYS-002, ATP-004-A, STP-002-A -->
- [ ] T052 [P] Verify mitigation for HAZ-004 - door-ajar cancels the lock timer - execute ATP-003-A, STP-003-A and STP-004-A <!-- traces-to: HAZ-004, REQ-003, REQ-006, SYS-003, ATP-003-A, STP-003-A, STP-004-A -->
- [ ] T053 [P] Verify mitigation for HAZ-005 - exit detection and 2 s timing budget - execute ATP-002-A and ATP-NF-001-A <!-- traces-to: HAZ-005, REQ-002, REQ-NF-001, SYS-003, ATP-002-A, ATP-NF-001-A -->
- [ ] T054 [P] Verify mitigation for HAZ-006 - LIN feedback, retry and checksum handling - execute ATP-006-A, ATP-010-A and STP-004-A <!-- traces-to: HAZ-006, REQ-006, REQ-010, REQ-IF-001, SYS-004, ATP-006-A, ATP-010-A, STP-004-A -->
- [ ] T055 [P] Verify mitigation for HAZ-007 - actuator timeout and open-load protection - execute ATP-011-A and STP-005-A <!-- traces-to: HAZ-007, REQ-011, REQ-IF-005, REQ-NF-002, SYS-005, ATP-011-A, STP-005-A -->
- [ ] T056 [P] Verify mitigation for HAZ-008 - latch switch plausibility and DTC read-out - execute ATP-011-A, ATP-013-A and STP-005-A <!-- traces-to: HAZ-008, REQ-011, REQ-013, SYS-005, ATP-011-A, ATP-013-A, STP-005-A -->
- [ ] T057 [P] Verify mitigation for HAZ-009 - localization timeout inhibits locking and sets DTC - execute ATP-009-A and STP-006-A <!-- traces-to: HAZ-009, REQ-009, SYS-006, ATP-009-A, STP-006-A -->
- [ ] T058 [P] Verify mitigation for HAZ-010 - bus timeout blocks false lock success - execute ATP-010-A and STP-004-B <!-- traces-to: HAZ-010, REQ-010, REQ-IF-001, SYS-006, ATP-010-A, STP-004-B -->
- [ ] T059 [P] Verify mitigation for HAZ-011 - low-voltage inhibition and recovery - execute ATP-012-A and STP-006-C <!-- traces-to: HAZ-011, REQ-012, REQ-NF-003, SYS-006, ATP-012-A, STP-006-C -->
- [ ] T060 [P] Verify mitigation for HAZ-012 - authenticated ranging rejects replay and relay frames - execute ATP-014-A and STP-007-A <!-- traces-to: HAZ-012, REQ-014, REQ-IF-004, REQ-CN-003, REQ-NF-006, SYS-007, ATP-014-A, STP-007-A -->
- [ ] T061 [P] Verify mitigation for HAZ-013 - tamper-evident security log integrity - execute ATP-NF-006-A and STP-007-B <!-- traces-to: HAZ-013, REQ-NF-006, SYS-007, ATP-NF-006-A, STP-007-B -->
- [ ] T062 [P] Verify mitigation for HAZ-014 - calibration CRC and range fallback - execute ATP-015-A, ATP-CN-004-A and STP-008-A <!-- traces-to: HAZ-014, REQ-015, REQ-CN-004, SYS-008, ATP-015-A, ATP-CN-004-A, STP-008-A -->
- [ ] T063 [P] Verify mitigation for HAZ-015 - sleep entry and quiescent current budget - execute ATP-NF-003-A and STP-009-A <!-- traces-to: HAZ-015, REQ-NF-003, SYS-009, ATP-NF-003-A, STP-009-A -->
- [ ] T064 [P] Verify mitigation for HAZ-016 - wake latency within timing budget - execute ATP-NF-001-A and STP-009-A <!-- traces-to: HAZ-016, REQ-NF-001, REQ-NF-003, SYS-009, ATP-NF-001-A, STP-009-A -->
- [ ] T065 [P] Verify mitigation for HAZ-017 - E2E protection, watchdog and environmental robustness - execute ATP-NF-002-A, ATP-NF-005-A and STP-010-A <!-- traces-to: HAZ-017, REQ-NF-002, REQ-NF-005, SYS-010, ATP-NF-002-A, ATP-NF-005-A, STP-010-A -->
- [ ] T066 [P] Verify mitigation for HAZ-018 - independent mechanical unlock and QM process evidence - execute ATP-NF-004-A and STP-010-B <!-- traces-to: HAZ-018, REQ-NF-004, REQ-CN-002, SYS-010, ATP-NF-004-A, STP-010-B -->
- [ ] T067 Validate all V-Model artifacts with the Windows PowerShell 5.1 validators and confirm artifact status, requirement, system, architecture, module and hazard coverage exit 0 <!-- traces-to: REQ-CN-001, SYS-010, ARCH-009, MOD-012 -->
- [ ] T068 Build `v-model/traceability-matrix.md` with `build-matrix.ps1`, confirm Matrix A, B, C, D and H show full coverage and preserve the Approved status header <!-- traces-to: REQ-CN-001, SYS-010, ARCH-009 -->
- [ ] T069 [P] Run `node scripts/validate-mermaid.mjs` and `node scripts/check_repo.mjs`; fix any diagram parse failure or unresolved relative link <!-- traces-to: SYS-010, ARCH-009, MOD-012 -->
- [ ] T070 [P] Run the vehicle and key-fob range acceptance campaign for ATP-002-A, ATP-003-A and ATP-014-A and record 2 s timing evidence and security event observations <!-- traces-to: ATP-002-A, ATP-003-A, ATP-014-A, SCN-002-A1, SCN-003-A1, SCN-014-A2, REQ-002, REQ-CN-001 -->
- [ ] T071 [P] Review the TARA, UNECE R155 CSMS mapping, security log evidence and ASIL QM ISO 26262-6 process package; record findings and close gaps (engineering assumption for standards scope) <!-- traces-to: REQ-CN-002, REQ-CN-003, REQ-NF-004, REQ-NF-006, SYS-010, ATP-CN-002-A, ATP-CN-003-A, ATP-NF-004-A -->
- [ ] T072 [P] Reconcile illustrative values and cross-links with ECU pages [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md) and [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md); update the planned link to `book/02-domains/body/03-functions/access-and-security.md` once that page exists <!-- traces-to: REQ-CN-001, SYS-001, SYS-005, REQ-015 -->
- [ ] T073 [P] Validate `plan.md` and `tasks.md` against the pinned core schema and run `validate-implements-ids.ps1`; confirm no fabricated identifiers <!-- traces-to: REQ-CN-001, SYS-010, ARCH-009, MOD-012 -->

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; starts immediately.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational; no dependency on US2 or US3; delivers the MVP.
- **User Story 2 (Phase 4)**: Depends on Foundational and integrates with US1 modules but remains independently testable through inhibition and fault scenarios.
- **User Story 3 (Phase 5)**: Depends on Foundational and US1 security-verifier and calibration modules; independently testable through diagnostics, security log and calibration tests.
- **Polish (Phase N)**: Depends on US1, US2 and US3.

### User Story Dependencies

- **US1 (P1)**: Starts after Phase 2; no dependency on US2 or US3.
- **US2 (P2)**: Starts after Phase 2; exercises US1 modules through added inhibition policy and the fault/DTC manager.
- **US3 (P3)**: Starts after Phase 2; shares calibration and security interfaces with US1 and US2.

### Within Each User Story

- Tests are written and must fail before implementation starts.
- Pure helper modules before their consumers; state coordinator after filter, consensus and security verifier.
- Unit test run gate before integration tests; integration run gate before system tests; system run gate before acceptance tests.
- Every implementation task names its MOD, parent ARCH and SYS lineage.

### Parallel Opportunities

- Phase 1 tasks T002, T003, T004 and T005 run in parallel.
- Phase 2 unit test tasks T006 and T007 run in parallel.
- US1 unit test tasks T012 through T018 run in parallel; implementations T021 and T024 can run after their unit tests are red.
- US2 test tasks T032, T036 and T038 and US3 test tasks T041, T044 and T046 can run in parallel with disjoint files.
- All Phase N per-hazard verification tasks T049 through T066 are parallelizable; T069 through T073 are parallelizable once T067 and T068 finish.

---

## Parallel Example: User Story 1

```bash
# Launch all US1 unit test authoring tasks together (RED phase):
Task: "T012 Write unit tests for MOD-001 Walk-Away State Machine"
Task: "T013 Write unit tests for MOD-002 Fob Zone Debouncer and Hysteresis Filter"
Task: "T014 Write unit tests for MOD-003 Multi-Fob Consensus Aggregator"
Task: "T015 Write unit tests for MOD-004 Lock Command Arbiter and Feedback Monitor"
Task: "T016 Write unit tests for MOD-005 Door Module Lock Actuator Sequencer"
Task: "T017 Write unit tests for MOD-006 Latch Switch Debouncer and Fault Detector"
Task: "T018 Write unit tests for MOD-009 Secure Challenge-Response Verifier"

# After RED tests fail, implement independent helper modules in parallel:
Task: "T021 Implement MOD-003 Multi-Fob Consensus Aggregator"
Task: "T024 Implement MOD-006 Latch Switch Debouncer and Fault Detector"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1) in strict TDD order: unit tests red, implementation green, run unit tests, integration, system, acceptance.
3. Stop and validate US1 independently on HIL and vehicle: all doors lock within 2 s after the last fob exits.
4. Demonstrate the MVP before proceeding to US2 and US3.

### Incremental Delivery

1. Setup plus Foundational yields calibration, power and platform foundations.
2. Add US1: normal and multi-fob walk-away lock, confirmation flash, authenticated ranging and baseline acceptance tests.
3. Add US2: door-ajar inhibition, boundary and override handling, mis-lock prevention, low-voltage and fault degradation.
4. Add US3: security event logger, diagnostics, calibration access gating and assurance evidence.
5. Complete Phase N per-hazard verification and the full V-Model validation gate.

### Parallel Team Strategy

1. Team completes Setup and Foundational together.
2. After Foundational: developer A owns US1 BCM modules, developer B owns US1 door-module modules, developer C prepares US2 fault and inhibition tests.
3. After US1 checkpoint: developer A handles US2, developer B handles US3 diagnostics, developer C runs HIL system and acceptance automation.
4. Each story is completed and validated before moving to the next priority.

---

## Notes

- `[P]` tasks operate on different files or test suites with no shared state.
- `[Story]` labels map tasks to US1, US2 or US3 for traceability.
- Tests must be observed failing before the corresponding implementation completes.
- Every task references canonical V-Model identifiers; no fabricated IDs are permitted.
- Hazard-elevated tasks are prioritized above peers within their phase.
- Do not commit in the documentation workstream; implementation workstream commits follow the repository branch and PR workflow.
- Stop at each checkpoint to validate the story independently.

---

## V-Model Trace Summary

| Artifact | Path | Key IDs |
|----------|------|---------|
| Requirements | `v-model/requirements.md` | REQ-001 to REQ-015, REQ-NF-001 to REQ-NF-006, REQ-IF-001 to REQ-IF-005, REQ-CN-001 to REQ-CN-004 |
| Acceptance Test Plan | `v-model/acceptance-plan.md` | ATP-001-A to ATP-CN-004-A, SCN-001-A1 to SCN-CN-004-A2 |
| System Design | `v-model/system-design.md` | SYS-001 to SYS-010 |
| System Test Plan | `v-model/system-test.md` | STP-001-A to STP-010-B, STS-001-A1 to STS-010-B2 |
| Architecture Design | `v-model/architecture-design.md` | ARCH-001 to ARCH-010 |
| Integration Test Plan | `v-model/integration-test.md` | ITP-001-A to ITP-010-B, ITS-001-A1 to ITS-010-B1 |
| Module Design | `v-model/module-design.md` | MOD-001 to MOD-013 |
| Unit Test Plan | `v-model/unit-test.md` | UTP-001-A to UTP-013-B, UTS-001-A1 to UTS-013-B2 |
| Hazard Analysis | `v-model/hazard-analysis.md` | HAZ-001 to HAZ-018 |
| Traceability Matrix | `v-model/traceability-matrix.md` | Matrix A, B, C, D and H generated by `build-matrix.ps1` |
