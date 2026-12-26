---
description: "Task list for Power Window Anti-Pinch and One-Touch Control"
---

# Tasks: Power Window Anti-Pinch and One-Touch Control

<!-- v-model:traces
  requirements: [REQ-001..REQ-015, REQ-NF-001..REQ-NF-004, REQ-IF-001..REQ-IF-005, REQ-CN-001..REQ-CN-004]
  system:       [SYS-001..SYS-011]
  architecture: [ARCH-001..ARCH-013]
  modules:      [MOD-001..MOD-017]
  hazards:      [HAZ-001..HAZ-017]
  version:      v0.7.0
-->

**Input**: Design documents from `/specs/003-anti-pinch-window/`
**Prerequisites**: plan.md (required), spec.md (required), v-model/requirements.md, v-model/system-design.md, v-model/architecture-design.md, v-model/module-design.md, v-model/hazard-analysis.md, v-model/acceptance-plan.md, v-model/system-test.md, v-model/integration-test.md, v-model/unit-test.md
**Status**: Approved

**Tests**: This feature is TDD-ordered and safety-related; every module, integration, system, and acceptance test listed below is REQUIRED and must be written before the corresponding implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Implementation is allocated to planned paths under `ecus/door-module/swcs/<swc>/src/` and `tests/{unit,integration,system,acceptance}/` (see `plan.md`); the `ecus/door-module/` handbook pages and [SWC-DDM-WIN.md](../../ecus/door-module/swcs/SWC-DDM-WIN.md) exist at validation time, but no source or test code exists yet for this feature.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact planned file paths in descriptions and a `traces-to` comment with at least one V-Model ID on every task line.
- Implementation tasks include an `Implements:` directive citing the parent `MOD-NNN`, `ARCH-NNN`, and `REQ-NNN` chain.

## Path Conventions

- Feature specification package: `specs/003-anti-pinch-window/` and `specs/003-anti-pinch-window/v-model/`
- Planned implementation: `ecus/door-module/swcs/<swc>/src/<File>.c` and `ecus/door-module/swcs/<swc>/include/<File>.h` (planned; the `ecus/door-module/` handbook folder exists at validation time)
- Planned tests: `tests/unit/`, `tests/integration/`, `tests/system/`, `tests/acceptance/`
- Validation scripts: `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`, `.specify/extensions/v-model/scripts/powershell/*.ps1`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize planned project structure, tooling, and validation configuration.

- [ ] T001 Create the planned source and test directory structure under `ecus/door-module/swcs/`, `ecus/door-module/config/`, and `tests/{unit,integration,system,acceptance}/` per plan.md <!-- traces-to: ARCH-013 -> SYS-010 -> REQ-CN-003 -->
- [ ] T002 [P] Configure the Classic AUTOSAR build skeleton, compiler flags, fixed-point types, linker map generation, and static analysis/MISRA check configuration for the door module <!-- traces-to: ARCH-013 -> SYS-010 -> REQ-CN-003, REQ-NF-002 -->
- [ ] T003 [P] Configure unit test harness, coverage instrumentation, SIL/HIL test stubs, and validation script entry points (Mermaid, V-Model inner validators, core schema, matrix build) <!-- traces-to: ARCH-013 -> SYS-010 -> REQ-NF-002, REQ-CN-003 -->

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared persistence, runtime, fault, and diagnostic foundation used by all stories.

**CRITICAL**: No user story implementation can begin until this phase is complete.

- [ ] T004 [P] Write unit tests `UTP-015-A` (`UTS-015-A1`, `UTS-015-A2`) and `UTP-015-B` (`UTS-015-B1`, `UTS-015-B2`) for `MOD-015` NvmBlockStore in `tests/unit/test_nvm_block_store.c` and confirm they FAIL <!-- traces-to: MOD-015 -> ARCH-011 -> SYS-011 -> REQ-CN-004, REQ-006, REQ-013, UTP-015-A, UTS-015-A1 -->
- [ ] T005 [P] Write unit tests `UTP-017-A` (`UTS-017-A1`, `UTS-017-A2`) for `MOD-017` RuntimePlatform in `tests/unit/test_runtime_platform.c` and confirm they FAIL <!-- traces-to: MOD-017 -> ARCH-013 -> SYS-010 -> REQ-NF-002, REQ-CN-003, UTP-017-A, UTS-017-A1 -->
- [ ] T006 Implement `MOD-015` NvmBlockStore in `ecus/door-module/swcs/nvm/src/NvmBlockStore.c` for ARCH-011, SYS-011, REQ-CN-004, REQ-006, REQ-013. Implements: MOD-015, ARCH-011, REQ-CN-004, REQ-006, REQ-013 <!-- traces-to: MOD-015 -> ARCH-011 -> SYS-011 -> REQ-CN-004 -->
- [ ] T007 [P] Implement `MOD-017` RuntimePlatform in `ecus/door-module/swcs/runtime/src/RuntimePlatform.c` for ARCH-013, SYS-010, REQ-NF-002, REQ-CN-003. Implements: MOD-017, ARCH-013, REQ-NF-002, REQ-CN-003 <!-- traces-to: MOD-017 -> ARCH-013 -> SYS-010 -> REQ-NF-002, REQ-CN-003 -->
- [ ] T008 [P] Write unit tests `UTP-008-A` (`UTS-008-A1`, `UTS-008-A2`) for `MOD-008` FaultManager in `tests/unit/test_fault_manager.c` and confirm they FAIL <!-- traces-to: MOD-008 -> ARCH-005 -> SYS-005 -> REQ-010, REQ-NF-004, UTP-008-A, UTS-008-A1 -->
- [ ] T009 [P] Write unit tests `UTP-016-A` (`UTS-016-A1`, `UTS-016-A2`, `UTS-016-A3`) for `MOD-016` DiagServiceRouter in `tests/unit/test_diag_service_router.c` and confirm they FAIL <!-- traces-to: MOD-016 -> ARCH-012 -> SYS-005, SYS-007 -> REQ-IF-004, REQ-NF-004, UTP-016-A, UTS-016-A1 -->
- [ ] T010 Implement `MOD-008` FaultManager in `ecus/door-module/swcs/fault-manager/src/FaultManager.c` for ARCH-005, SYS-005, REQ-010, REQ-NF-004. Implements: MOD-008, ARCH-005, REQ-010, REQ-NF-004 <!-- traces-to: MOD-008 -> ARCH-005 -> SYS-005 -> REQ-010 -->
- [ ] T011 [P] Implement `MOD-016` DiagServiceRouter in `ecus/door-module/swcs/diag-service/src/DiagServiceRouter.c` for ARCH-012, SYS-005, SYS-007, REQ-IF-004, REQ-NF-004. Implements: MOD-016, ARCH-012, REQ-IF-004, REQ-NF-004 <!-- traces-to: MOD-016 -> ARCH-012 -> SYS-007 -> REQ-IF-004 -->
- [ ] T012 Run foundational unit tests T004-T011 and confirm `UTP-015-A/B`, `UTP-017-A`, `UTP-008-A`, `UTP-016-A` pass with coverage evidence <!-- traces-to: UTP-015-A, UTP-017-A, UTP-008-A, UTP-016-A, SYS-011, SYS-010, SYS-005 -->

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel.

---

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**Story**: Occupant protection during closing (anti-pinch detection and reversal, normalization gating, position learning, drive/Hall HAL, power/motor/safety supervision). Trace: `REQ-004`, `REQ-005`, `REQ-006`, `REQ-009`, `REQ-010`, `REQ-012`, `REQ-NF-001`, `REQ-NF-002`, `REQ-CN-001`, `REQ-CN-002`, `REQ-CN-004`, `REQ-IF-002`, `REQ-IF-003`; upstream `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`.

**Goal**: Deliver a testable anti-pinch safety slice that stops/reverses below the regulated force limit, disables auto-up when normalization or sensing is invalid, and handles faults safely.

**Independent Test**: Bench motor rig with obstacle, Hall/current capture, programmable supply; run `ATP-004-A/B`, `ATP-005-A/B`, `ATP-006-A/B`, `ATP-009-A`, `ATP-010-A/B`, `ATP-NF-001-A`, `ATP-NF-002-A`, `ATP-CN-001-A`, `ATP-CN-002-A`, `ATP-CN-004-A`, `ATP-IF-002-A`, `ATP-IF-003-A`.

### TDD transition markers and tasks

- **Write unit tests** (RED) - one task per unit under test; cite at least one UTP/UTS.

- [ ] T013 [P] [US1] Write unit tests `UTP-001-A` (`UTS-001-A1`, `UTS-001-A2`, `UTS-001-A3`), `UTP-001-B` (`UTS-001-B1`, `UTS-001-B2`), `UTP-002-A` (`UTS-002-A1`, `UTS-002-A2`, `UTS-002-A3`) for `MOD-001` MotionStateMachine and `MOD-002` CommandArbitrator in `tests/unit/test_motion_state_machine.c` and `tests/unit/test_command_arbitrator.c`; confirm they FAIL <!-- traces-to: MOD-001, MOD-002 -> ARCH-001 -> SYS-001 -> REQ-001, REQ-002, REQ-003, REQ-014, REQ-015, UTP-001-A, UTS-001-A1 -->
- [ ] T014 [P] [US1] Write unit tests `UTP-003-A` (`UTS-003-A1`, `UTS-003-A2`), `UTP-003-B` (`UTS-003-B1`, `UTS-003-B2`, `UTS-003-B3`), `UTP-004-A` (`UTS-004-A1`, `UTS-004-A2`, `UTS-004-A3`) for `MOD-003` PinchDetector and `MOD-004` ZoneGate; confirm they FAIL <!-- traces-to: MOD-003, MOD-004 -> ARCH-002 -> SYS-002 -> REQ-004, REQ-005, REQ-NF-001, REQ-CN-002, UTP-003-A, UTS-003-A1 -->
- [ ] T015 [P] [US1] Write unit tests `UTP-005-A` (`UTS-005-A1`, `UTS-005-A2`, `UTS-005-A3`), `UTP-005-B` (`UTS-005-B1`, `UTS-005-B2`) for `MOD-005` PositionTracker; confirm they FAIL <!-- traces-to: MOD-005 -> ARCH-003 -> SYS-003 -> REQ-006, UTP-005-A, UTS-005-A1 -->
- [ ] T016 [P] [US1] Write unit tests `UTP-006-A` (`UTS-006-A1`, `UTS-006-A2`), `UTP-007-A` (`UTS-007-A1`, `UTS-007-A2`) for `MOD-006` ThermalProtection and `MOD-007` StallDetector; confirm they FAIL <!-- traces-to: MOD-006, MOD-007 -> ARCH-004 -> SYS-004 -> REQ-007, REQ-009, UTP-006-A, UTS-006-A1 -->
- [ ] T017 [P] [US1] Write unit tests `UTP-011-A` (`UTS-011-A1`, `UTS-011-A2`, `UTS-011-A3`), `UTP-011-B` (`UTS-011-B1`, `UTS-011-B2`) for `MOD-011` PowerVoltageManager; confirm they FAIL <!-- traces-to: MOD-011 -> ARCH-008 -> SYS-008 -> REQ-012, REQ-013, REQ-CN-001, UTP-011-A, UTS-011-A1 -->
- [ ] T018 [P] [US1] Write unit tests `UTP-012-A` (`UTS-012-A1`, `UTS-012-A2`), `UTP-012-B` (`UTS-012-B1`, `UTS-012-B2`), `UTP-013-A` (`UTS-013-A1`, `UTS-013-A2`, `UTS-013-A3`) for `MOD-012` MotorHallHal and `MOD-013` SwitchInputFilter; confirm they FAIL <!-- traces-to: MOD-012, MOD-013 -> ARCH-009 -> SYS-009 -> REQ-IF-002, REQ-IF-003, REQ-IF-005, REQ-NF-003, UTP-012-A, UTS-012-A1 -->
- [ ] T019 [P] [US1] Write unit tests `UTP-014-A` (`UTS-014-A1`, `UTS-014-A2`), `UTP-014-B` (`UTS-014-B1`, `UTS-014-B2`) for `MOD-014` SafetySupervisor; confirm they FAIL <!-- traces-to: MOD-014 -> ARCH-010 -> SYS-010 -> REQ-NF-002, REQ-CN-003, UTP-014-A, UTS-014-A1 -->

- **Implement modules** (GREEN) - one task per MOD named in module-design.md; cite the MOD plus its parent ARCH.

- [ ] T020 [US1] Implement `MOD-001` MotionStateMachine in `ecus/door-module/swcs/window-motion/src/MotionStateMachine.c` for ARCH-001, SYS-001, REQ-001, REQ-002, REQ-003, REQ-004, REQ-014, REQ-015. Implements: MOD-001, ARCH-001, REQ-001, REQ-002, REQ-003, REQ-004, REQ-014, REQ-015 <!-- traces-to: MOD-001 -> ARCH-001 -> SYS-001 -> REQ-001, REQ-002, REQ-004 -->
- [ ] T021 [P] [US1] Implement `MOD-002` CommandArbitrator in `ecus/door-module/swcs/window-motion/src/CommandArbitrator.c` for ARCH-001, SYS-001, REQ-001, REQ-014, REQ-015. Implements: MOD-002, ARCH-001, REQ-001, REQ-014, REQ-015 <!-- traces-to: MOD-002 -> ARCH-001 -> SYS-001 -> REQ-015 -->
- [ ] T022 [P] [US1] Implement `MOD-003` PinchDetector in `ecus/door-module/swcs/anti-pinch/src/PinchDetector.c` for ARCH-002, SYS-002, REQ-004, REQ-005, REQ-NF-001, REQ-CN-002. Implements: MOD-003, ARCH-002, REQ-004, REQ-005, REQ-NF-001, REQ-CN-002 <!-- traces-to: MOD-003 -> ARCH-002 -> SYS-002 -> REQ-004, REQ-005 -->
- [ ] T023 [P] [US1] Implement `MOD-004` ZoneGate in `ecus/door-module/swcs/anti-pinch/src/ZoneGate.c` for ARCH-002, SYS-002, REQ-005. Implements: MOD-004, ARCH-002, REQ-005 <!-- traces-to: MOD-004 -> ARCH-002 -> SYS-002 -> REQ-005 -->
- [ ] T024 [US1] Implement `MOD-005` PositionTracker in `ecus/door-module/swcs/position/src/PositionTracker.c` for ARCH-003, SYS-003, REQ-006. Implements: MOD-005, ARCH-003, REQ-006 <!-- traces-to: MOD-005 -> ARCH-003 -> SYS-003 -> REQ-006 -->
- [ ] T025 [P] [US1] Implement `MOD-012` MotorHallHal in `ecus/door-module/swcs/motor-hal/src/MotorHallHal.c` for ARCH-009, SYS-009, REQ-IF-002, REQ-IF-003, REQ-NF-003. Implements: MOD-012, ARCH-009, REQ-IF-002, REQ-IF-003, REQ-NF-003 <!-- traces-to: MOD-012 -> ARCH-009 -> SYS-009 -> REQ-IF-002, REQ-IF-003 -->
- [ ] T026 [P] [US1] Implement `MOD-013` SwitchInputFilter in `ecus/door-module/swcs/motor-hal/src/SwitchInputFilter.c` for ARCH-009, SYS-009, REQ-IF-005. Implements: MOD-013, ARCH-009, REQ-IF-005 <!-- traces-to: MOD-013 -> ARCH-009 -> SYS-009 -> REQ-IF-005 -->
- [ ] T027 [P] [US1] Implement `MOD-006` ThermalProtection in `ecus/door-module/swcs/motor-protection/src/ThermalProtection.c` for ARCH-004, SYS-004, REQ-007. Implements: MOD-006, ARCH-004, REQ-007 <!-- traces-to: MOD-006 -> ARCH-004 -> SYS-004 -> REQ-007 -->
- [ ] T028 [P] [US1] Implement `MOD-007` StallDetector in `ecus/door-module/swcs/motor-protection/src/StallDetector.c` for ARCH-004, SYS-004, REQ-009. Implements: MOD-007, ARCH-004, REQ-009 <!-- traces-to: MOD-007 -> ARCH-004 -> SYS-004 -> REQ-009 -->
- [ ] T029 [US1] Implement `MOD-014` SafetySupervisor in `ecus/door-module/swcs/safety-supervisor/src/SafetySupervisor.c` for ARCH-010, SYS-010, REQ-NF-002, REQ-CN-003. Implements: MOD-014, ARCH-010, REQ-NF-002, REQ-CN-003 <!-- traces-to: MOD-014 -> ARCH-010 -> SYS-010 -> REQ-NF-002 -->
- [ ] T030 [US1] Implement `MOD-011` PowerVoltageManager in `ecus/door-module/swcs/power-mode/src/PowerVoltageManager.c` for ARCH-008, SYS-008, REQ-012, REQ-013, REQ-CN-001. Implements: MOD-011, ARCH-008, REQ-012, REQ-013, REQ-CN-001 <!-- traces-to: MOD-011 -> ARCH-008 -> SYS-008 -> REQ-012, REQ-013 -->

- **Run unit tests** - gate task; cite the UTP set.

- [ ] T031 [US1] Run US1 unit test suite (`UTP-001-A/B`, `UTP-002-A`, `UTP-003-A/B`, `UTP-004-A`, `UTP-005-A/B`, `UTP-006-A`, `UTP-007-A`, `UTP-011-A/B`, `UTP-012-A/B`, `UTP-013-A`, `UTP-014-A/B`) on target/SIL and record coverage and failure log <!-- traces-to: UTP-001-A, UTP-003-A, UTP-005-A, UTP-012-A, UTP-014-A, SYS-001, SYS-002, SYS-003, SYS-009, SYS-010 -->

- **Write integration tests** - cite at least one ITP/ITS.

- [ ] T032 [P] [US1] Write integration tests `ITP-001-A` (`ITS-001-A1`, `ITS-001-A2`), `ITP-001-B` (`ITS-001-B1`), `ITP-002-A` (`ITS-002-A1`), `ITP-002-B` (`ITS-002-B1`), `ITP-003-A` (`ITS-003-A1`) in `tests/integration/` for ARCH-001/ARCH-002/ARCH-003 seams <!-- traces-to: ITP-001-A, ITP-001-B, ITP-002-A, ITP-002-B, ITP-003-A -> ARCH-001, ARCH-002, ARCH-003 -> SYS-001, SYS-002, SYS-003 -->
- [ ] T033 [P] [US1] Write integration tests `ITP-004-A` (`ITS-004-A1`), `ITP-004-B` (`ITS-004-B1`), `ITP-009-A` (`ITS-009-A1`), `ITP-009-B` (`ITS-009-B1`), `ITP-010-A` (`ITS-010-A1`, `ITS-010-A2`), `ITP-010-B` (`ITS-010-B1`) for ARCH-004/ARCH-009/ARCH-010 seams <!-- traces-to: ITP-004-A, ITP-004-B, ITP-009-A, ITP-009-B, ITP-010-A, ITP-010-B -> ARCH-004, ARCH-009, ARCH-010 -> SYS-004, SYS-009, SYS-010 -->
- [ ] T034 [P] [US1] Write integration tests `ITP-008-A` (`ITS-008-A1`, `ITS-008-A2`), `ITP-011-A` (`ITS-011-A1`), `ITP-013-A` (`ITS-013-A1`), `ITP-013-B` (`ITS-013-B1`) for ARCH-008/ARCH-011/ARCH-013 seams <!-- traces-to: ITP-008-A, ITP-011-A, ITP-013-A, ITP-013-B -> ARCH-008, ARCH-011, ARCH-013 -> SYS-008, SYS-011, SYS-010 -->

- **Run integration tests** - gate task.

- [ ] T035 [US1] Run US1 integration tests T032-T034 on SIL/target and record results against ITS pass criteria <!-- traces-to: ITP-001-A, ITP-002-A, ITP-004-A, ITP-009-A, ITP-010-A, ITP-013-B, SYS-001, SYS-002, SYS-009, SYS-010 -->

- **Write system tests** - cite at least one STP/STS.

- [ ] T036 [P] [US1] Write system tests `STP-001-A` (`STS-001-A1`, `STS-001-A2`), `STP-002-A` (`STS-002-A1`, `STS-002-A2`), `STP-002-B` (`STS-002-B1`, `STS-002-B2`), `STP-003-A` (`STS-003-A1`, `STS-003-A2`), `STP-003-B` (`STS-003-B1`, `STS-003-B2`) on HIL test cases <!-- traces-to: STP-001-A, STP-002-A, STP-002-B, STP-003-A, STP-003-B -> SYS-001, SYS-002, SYS-003 -->
- [ ] T037 [P] [US1] Write system tests `STP-004-A` (`STS-004-A1`, `STS-004-A2`), `STP-004-B` (`STS-004-B1`, `STS-004-B2`), `STP-009-A` (`STS-009-A1`, `STS-009-A2`), `STP-009-B` (`STS-009-B1`), `STP-010-A` (`STS-010-A1`, `STS-010-A2`), `STP-010-B` (`STS-010-B1`) on HIL test cases <!-- traces-to: STP-004-A, STP-004-B, STP-009-A, STP-009-B, STP-010-A, STP-010-B -> SYS-004, SYS-009, SYS-010 -->

- **Run system tests** - gate task.

- [ ] T038 [US1] Run US1 system tests T036-T037 on the HIL bench with motor rig, fault panel, and trace capture; record timing and force evidence <!-- traces-to: STP-001-A, STP-002-A, STP-004-B, STP-009-B, STP-010-B, SYS-001, SYS-002, SYS-004, SYS-009, SYS-010 -->

- **Write acceptance tests** - cite at least one ATP/SCN.

- [ ] T039 [P] [US1] Write acceptance tests `ATP-004-A` (`SCN-004-A1`, `SCN-004-A2`), `ATP-004-B` (`SCN-004-B1`), `ATP-005-A` (`SCN-005-A1`), `ATP-005-B` (`SCN-005-B1`) <!-- traces-to: ATP-004-A, ATP-004-B, ATP-005-A, ATP-005-B -> REQ-004, REQ-005 -->
- [ ] T040 [P] [US1] Write acceptance tests `ATP-006-A` (`SCN-006-A1`), `ATP-006-B` (`SCN-006-B1`), `ATP-009-A` (`SCN-009-A1`), `ATP-010-A` (`SCN-010-A1`), `ATP-010-B` (`SCN-010-B1`), `ATP-002-B` (`SCN-002-B1`) <!-- traces-to: ATP-006-A, ATP-006-B, ATP-009-A, ATP-010-A, ATP-010-B, ATP-002-B -> REQ-006, REQ-009, REQ-010, REQ-002 -->
- [ ] T041 [P] [US1] Write acceptance tests `ATP-NF-001-A` (`SCN-NF-001-A1`), `ATP-NF-002-A` (`SCN-NF-002-A1`), `ATP-CN-001-A` (`SCN-CN-001-A1`), `ATP-CN-002-A` (`SCN-CN-002-A1`), `ATP-CN-004-A` (`SCN-CN-004-A1`), `ATP-IF-002-A` (`SCN-IF-002-A1`), `ATP-IF-003-A` (`SCN-IF-003-A1`) <!-- traces-to: ATP-NF-001-A, ATP-NF-002-A, ATP-CN-001-A, ATP-CN-002-A, ATP-CN-004-A, ATP-IF-002-A, ATP-IF-003-A -> REQ-NF-001, REQ-NF-002, REQ-CN-001, REQ-CN-002, REQ-CN-004, REQ-IF-002, REQ-IF-003 -->
- [ ] T042 [US1] Execute US1 acceptance and regulatory obstacle tests on the bench/rig and record force, reopening position, timing, and degraded-mode evidence <!-- traces-to: ATP-004-A, ATP-004-B, ATP-CN-002-A, ATP-NF-002-A, ATP-CN-004-A, REQ-004, REQ-CN-002 -->

**Checkpoint**: US1 anti-pinch safety slice is functional and testable independently.

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**Story**: Convenient manual, one-touch, and global window operation with LIN command/status and command arbitration. Trace: `REQ-001`, `REQ-002`, `REQ-003`, `REQ-011`, `REQ-014`, `REQ-015`, `REQ-IF-001`, `REQ-IF-005`.

**Goal**: Complete LIN command/status handling and convenience motion behavior on the established safety chain.

**Independent Test**: Bench/HIL with local switches and LIN master simulator; run `ATP-001-A/B`, `ATP-002-A`, `ATP-003-A/B`, `ATP-011-A`, `ATP-014-A`, `ATP-015-A/B`, `ATP-IF-001-A`, `ATP-IF-005-A`.

### TDD transition markers and tasks

- **Write unit tests** (RED) - one task per unit under test; cite at least one UTP/UTS.

- [ ] T043 [P] [US2] Write unit tests `UTP-010-A` (`UTS-010-A1`, `UTS-010-A2`) and `UTP-010-B` (`UTS-010-B1`, `UTS-010-B2`) for `MOD-010` LinCommAdapter in `tests/unit/test_lin_comm_adapter.c`; confirm they FAIL <!-- traces-to: MOD-010 -> ARCH-007 -> SYS-007 -> REQ-011, REQ-IF-001, REQ-IF-004, UTP-010-A, UTS-010-A1 -->

- **Implement modules** (GREEN) - one task per MOD named in module-design.md; cite the MOD plus its parent ARCH.

- [ ] T044 [US2] Implement `MOD-010` LinCommAdapter in `ecus/door-module/swcs/lin-comm/src/LinCommAdapter.c` for ARCH-007, SYS-007, REQ-011, REQ-014, REQ-IF-001, REQ-IF-004. Implements: MOD-010, ARCH-007, REQ-011, REQ-014, REQ-IF-001, REQ-IF-004 <!-- traces-to: MOD-010 -> ARCH-007 -> SYS-007 -> REQ-011, REQ-IF-001 -->

- **Run unit tests** - gate task; cite the UTP set.

- [ ] T045 [US2] Run US2 unit tests `UTP-010-A` and `UTP-010-B` and record LIN frame/error-counter evidence <!-- traces-to: UTP-010-A, UTP-010-B, MOD-010, ARCH-007, SYS-007 -->

- **Write integration tests** - cite at least one ITP/ITS.

- [ ] T046 [P] [US2] Write integration tests `ITP-005-A` (`ITS-005-A1`, `ITS-005-A2`), `ITP-007-A` (`ITS-007-A1`, `ITS-007-A2`), `ITP-007-B` (`ITS-007-B1`) for ARCH-005/ARCH-007 seams <!-- traces-to: ITP-005-A, ITP-007-A, ITP-007-B -> ARCH-005, ARCH-007 -> SYS-005, SYS-007 -->

- **Run integration tests** - gate task.

- [ ] T047 [US2] Run US2 integration tests T046 on SIL/HIL with LIN master simulator and fault injection <!-- traces-to: ITP-005-A, ITP-007-A, ITP-007-B, SYS-005, SYS-007 -->

- **Write system tests** - cite at least one STP/STS.

- [ ] T048 [P] [US2] Write system tests `STP-001-B` (`STS-001-B1`, `STS-001-B2`), `STP-007-A` (`STS-007-A1`, `STS-007-A2`), `STP-007-B` (`STS-007-B1`) <!-- traces-to: STP-001-B, STP-007-A, STP-007-B -> SYS-001, SYS-007 -->

- **Run system tests** - gate task.

- [ ] T049 [US2] Run US2 system tests T048 on HIL with LIN analyzer and trace capture <!-- traces-to: STP-001-B, STP-007-A, STP-007-B, SYS-001, SYS-007 -->

- **Write acceptance tests** - cite at least one ATP/SCN.

- [ ] T050 [P] [US2] Write acceptance tests `ATP-001-A` (`SCN-001-A1`, `SCN-001-A2`), `ATP-001-B` (`SCN-001-B1`), `ATP-002-A` (`SCN-002-A1`), `ATP-003-A` (`SCN-003-A1`, `SCN-003-A2`), `ATP-003-B` (`SCN-003-B1`) <!-- traces-to: ATP-001-A, ATP-001-B, ATP-002-A, ATP-003-A, ATP-003-B -> REQ-001, REQ-002, REQ-003 -->
- [ ] T051 [P] [US2] Write acceptance tests `ATP-011-A` (`SCN-011-A1`), `ATP-014-A` (`SCN-014-A1`), `ATP-015-A` (`SCN-015-A1`), `ATP-015-B` (`SCN-015-B1`), `ATP-IF-001-A` (`SCN-IF-001-A1`), `ATP-IF-005-A` (`SCN-IF-005-A1`) <!-- traces-to: ATP-011-A, ATP-014-A, ATP-015-A, ATP-015-B, ATP-IF-001-A, ATP-IF-005-A -> REQ-011, REQ-014, REQ-015, REQ-IF-001, REQ-005 -->
- [ ] T052 [US2] Execute US2 acceptance tests T050-T051 on bench/HIL and record results <!-- traces-to: ATP-001-A, ATP-002-A, ATP-003-A, ATP-014-A, ATP-015-A, ATP-IF-001-A, REQ-001, REQ-002, REQ-014, REQ-015 -->

**Checkpoint**: US1 and US2 work independently and together.

---

## Phase 5: User Story 3 - [Title] (Priority: P3)

**Story**: Protection, child lock, diagnostics, fault degradation, supply/sleep behavior, and UDS services. Trace: `REQ-007`, `REQ-008`, `REQ-011`, `REQ-012`, `REQ-013`, `REQ-IF-004`, `REQ-NF-003`, `REQ-NF-004`, `REQ-CN-003` (plus fault behavior `REQ-010`).

**Goal**: Complete production monitoring, child lock, diagnostics, and fault-injection behavior with DTCs and degraded modes.

**Independent Test**: HIL with fault injection, programmable supply, UDS tester; run `ATP-007-A`, `ATP-008-A`, `ATP-011-B`, `ATP-012-A/B`, `ATP-013-A`, `ATP-IF-004-A`, `ATP-NF-003-A`, `ATP-NF-004-A`, `ATP-CN-003-A`.

### TDD transition markers and tasks

- **Write unit tests** (RED) - one task per unit under test; cite at least one UTP/UTS.

- [ ] T053 [P] [US3] Write unit tests `UTP-009-A` (`UTS-009-A1`, `UTS-009-A2`, `UTS-009-A3`) for `MOD-009` ChildLockPolicy in `tests/unit/test_child_lock_policy.c`; confirm they FAIL <!-- traces-to: MOD-009 -> ARCH-006 -> SYS-006 -> REQ-008, UTP-009-A, UTS-009-A1 -->

- **Implement modules** (GREEN) - one task per MOD named in module-design.md; cite the MOD plus its parent ARCH.

- [ ] T054 [US3] Implement `MOD-009` ChildLockPolicy in `ecus/door-module/swcs/child-lock/src/ChildLockPolicy.c` for ARCH-006, SYS-006, REQ-008. Implements: MOD-009, ARCH-006, REQ-008 <!-- traces-to: MOD-009 -> ARCH-006 -> SYS-006 -> REQ-008 -->

- **Run unit tests** - gate task; cite the UTP set.

- [ ] T055 [US3] Run US3 unit test `UTP-009-A` and record fail-locked partition evidence <!-- traces-to: UTP-009-A, MOD-009, ARCH-006, SYS-006 -->

- **Write integration tests** - cite at least one ITP/ITS.

- [ ] T056 [P] [US3] Write integration tests `ITP-006-A` (`ITS-006-A1`, `ITS-006-A2`), `ITP-012-A` (`ITS-012-A1`, `ITS-012-A2`) for ARCH-006/ARCH-012 seams <!-- traces-to: ITP-006-A, ITP-012-A -> ARCH-006, ARCH-012 -> SYS-006, SYS-005, SYS-007 -->

- **Run integration tests** - gate task.

- [ ] T057 [US3] Run US3 integration tests T056 with UDS tester and child-lock signal injection <!-- traces-to: ITP-006-A, ITP-012-A, SYS-006, SYS-007 -->

- **Write system tests** - cite at least one STP/STS.

- [ ] T058 [P] [US3] Write system tests `STP-005-A` (`STS-005-A1`, `STS-005-A2`), `STP-005-B` (`STS-005-B1`), `STP-006-A` (`STS-006-A1`, `STS-006-A2`), `STP-008-A` (`STS-008-A1`, `STS-008-A2`), `STP-008-B` (`STS-008-B1`, `STS-008-B2`), `STP-011-A` (`STS-011-A1`, `STS-011-A2`) <!-- traces-to: STP-005-A, STP-005-B, STP-006-A, STP-008-A, STP-008-B, STP-011-A -> SYS-005, SYS-006, SYS-008, SYS-011 -->

- **Run system tests** - gate task.

- [ ] T059 [US3] Run US3 system tests T058 on HIL with fault panel, supply sweeps, and UDS tester <!-- traces-to: STP-005-A, STP-006-A, STP-008-B, STP-011-A, SYS-005, SYS-006, SYS-008, SYS-011 -->

- **Write acceptance tests** - cite at least one ATP/SCN.

- [ ] T060 [P] [US3] Write acceptance tests `ATP-007-A` (`SCN-007-A1`), `ATP-008-A` (`SCN-008-A1`), `ATP-011-B` (`SCN-011-B1`), `ATP-012-A` (`SCN-012-A1`), `ATP-012-B` (`SCN-012-B1`), `ATP-013-A` (`SCN-013-A1`) <!-- traces-to: ATP-007-A, ATP-008-A, ATP-011-B, ATP-012-A, ATP-012-B, ATP-013-A -> REQ-007, REQ-008, REQ-011, REQ-012, REQ-013 -->
- [ ] T061 [P] [US3] Write acceptance tests `ATP-IF-004-A` (`SCN-IF-004-A1`), `ATP-NF-003-A` (`SCN-NF-003-A1`), `ATP-NF-004-A` (`SCN-NF-004-A1`), `ATP-CN-003-A` (`SCN-CN-003-A1`) <!-- traces-to: ATP-IF-004-A, ATP-NF-003-A, ATP-NF-004-A, ATP-CN-003-A -> REQ-IF-004, REQ-NF-003, REQ-NF-004, REQ-CN-003 -->
- [ ] T062 [US3] Execute US3 acceptance tests T060-T061 and record fault-injection, DTC, UDS, and environmental/EMC evidence <!-- traces-to: ATP-007-A, ATP-010-B, ATP-012-A, ATP-IF-004-A, ATP-NF-004-A, REQ-010, REQ-IF-004 -->

**Checkpoint**: All three user stories are independently functional and integrated.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Full regression, hazard mitigation verification, documentation reconciliation, and V-Model gate validation.

- [ ] T063 [P] Run the complete unit test suite (all 25 UTP, 63 UTS), record target coverage and static-analysis/MISRA reports <!-- traces-to: UTP-001-A, UTP-005-A, UTP-008-A, UTP-014-A, UTP-017-A, REQ-CN-003 -->
- [ ] T064 [P] Run the complete integration, system, and acceptance regression suite and archive evidence against all ITS/STS/SCN pass criteria <!-- traces-to: ITP-001-A, STP-002-A, ATP-004-A, ATP-CN-002-A, SYS-002, SYS-010 -->
- [ ] T065 [P] Verify mitigation for HAZ-001: review `ATP-001-A`, `ATP-004-A`, `ATP-015-A` evidence and residual risk for unintended closing motion <!-- traces-to: HAZ-001 -> SYS-001 -> REQ-001, REQ-002, REQ-004, REQ-015 -->
- [ ] T066 [P] Verify mitigation for HAZ-002: review `ATP-001-A`, `ATP-006-A` end-stop evidence and residual risk for motor overrun <!-- traces-to: HAZ-002 -> SYS-001 -> REQ-001, REQ-006 -->
- [ ] T067 [P] Verify mitigation for HAZ-003: review `ATP-004-A`, `ATP-CN-002-A`, `STP-002-A` missed-reversal evidence and residual risk <!-- traces-to: HAZ-003 -> SYS-002 -> REQ-004, REQ-005, REQ-CN-002, SYS-010 -->
- [ ] T068 [P] Verify mitigation for HAZ-004: review `ATP-004-B`, `ATP-NF-003-A`, `STP-002-B` false-reversal evidence and residual risk <!-- traces-to: HAZ-004 -> SYS-002 -> REQ-004, REQ-005, REQ-006, REQ-NF-003 -->
- [ ] T069 [P] Verify mitigation for HAZ-005: review `ATP-006-A`, `ATP-006-B`, `ATP-CN-004-A` normalization-gating evidence and residual risk <!-- traces-to: HAZ-005 -> SYS-003 -> REQ-005, REQ-006, REQ-CN-004 -->
- [ ] T070 [P] Verify mitigation for HAZ-006: review `ATP-010-A`, `STP-003-A`, `STP-003-B` Hall/zone evidence and residual risk <!-- traces-to: HAZ-006 -> SYS-003 -> REQ-004, REQ-006, REQ-010 -->
- [ ] T071 [P] Verify mitigation for HAZ-007: review `ATP-007-A`, `STP-004-A` thermal-protection evidence and residual risk <!-- traces-to: HAZ-007 -> SYS-004 -> REQ-007 -->
- [ ] T072 [P] Verify mitigation for HAZ-008: review `ATP-009-A`, `STP-004-B` stall-shutdown evidence and residual risk <!-- traces-to: HAZ-008 -> SYS-004 -> REQ-007, REQ-009 -->
- [ ] T073 [P] Verify mitigation for HAZ-009: review `ATP-010-A`, `ATP-010-B`, `STP-005-A` fault/degraded-mode evidence and residual risk <!-- traces-to: HAZ-009 -> SYS-005 -> REQ-010, REQ-NF-004 -->
- [ ] T074 [P] Verify mitigation for HAZ-010: review `ATP-008-A`, `STP-006-A` child-lock evidence and residual risk <!-- traces-to: HAZ-010 -> SYS-006 -> REQ-008, REQ-004 -->
- [ ] T075 [P] Verify mitigation for HAZ-011: review `ATP-011-A`, `ATP-011-B`, `STP-007-B` LIN-loss evidence and residual risk <!-- traces-to: HAZ-011 -> SYS-007 -> REQ-010, REQ-011, REQ-IF-001 -->
- [ ] T076 [P] Verify mitigation for HAZ-012: review `ATP-012-A`, `ATP-012-B`, `STP-008-B` brownout/voltage evidence and residual risk <!-- traces-to: HAZ-012 -> SYS-008 -> REQ-006, REQ-012, REQ-CN-001 -->
- [ ] T077 [P] Verify mitigation for HAZ-013: review `ATP-010-A`, `ATP-IF-002-A`, `ATP-IF-003-A`, `STP-009-B` Hall/H-bridge fault evidence and residual risk <!-- traces-to: HAZ-013 -> SYS-009 -> REQ-009, REQ-010, REQ-IF-002, REQ-IF-003 -->
- [ ] T078 [P] Verify mitigation for HAZ-014: review `ATP-NF-002-A`, `STP-010-B` FFI timing/memory evidence and residual risk <!-- traces-to: HAZ-014 -> SYS-010 -> REQ-NF-002, REQ-CN-003 -->
- [ ] T079 [P] Verify mitigation for HAZ-015: review `STP-010-A`, `ATP-NF-002-A` watchdog/safe-state evidence and residual risk <!-- traces-to: HAZ-015 -> SYS-010, SYS-009 -> REQ-010, REQ-NF-002 -->
- [ ] T080 [P] Verify mitigation for HAZ-016: review `ATP-CN-004-A`, `STP-011-A` NVM corruption evidence and residual risk <!-- traces-to: HAZ-016 -> SYS-011 -> REQ-006, REQ-CN-004 -->
- [ ] T081 [P] Verify mitigation for HAZ-017: review `ATP-013-A`, `STP-011-A` NVM retention evidence and residual risk <!-- traces-to: HAZ-017 -> SYS-011 -> REQ-013, REQ-CN-004 -->
- [ ] T082 Run `node scripts/validate-mermaid.mjs` and `node scripts/check_repo.mjs`; record parse status and link/ID checks <!-- traces-to: REQ-NF-002, SYS-010, ARCH-013, MOD-017, HAZ-017 -->
- [ ] T083 Run all V-Model inner validators (`validate-artifact-status`, `validate-requirement-coverage`, `validate-system-coverage`, `validate-architecture-coverage`, `validate-module-coverage`, `validate-hazard-coverage`) and `build-matrix.ps1` to regenerate `v-model/traceability-matrix.md` with 100% coverage <!-- traces-to: REQ-NF-002, SYS-010, ARCH-013, MOD-017, HAZ-017, ATP-NF-004-A -->
- [ ] T084 Reconcile upstream handbook cross-references (`REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`, `StR-BODY-WIN-001`) and planned `book/02-domains/body/03-functions/window-control.md` / `ecus/door-module/` links when owner pages land; update `spec.md` and `v-model/requirements.md` narrative if needed <!-- traces-to: REQ-001, REQ-004, SYS-001, SYS-002, HAZ-003, ATP-004-A -->
- [ ] T085 Review and disposition open safety/regulatory items with the safety manager and homologation authority: illustrative ASIL B, numeric thresholds, FMVSS No. 118 / UNECE R21 test plan and rod locations <!-- traces-to: REQ-NF-002, REQ-CN-002, REQ-CN-003, HAZ-003, HAZ-014, ATP-CN-002-A -->
- [ ] T086 Final cleanup of owned feature package: remove placeholders/TODOs, verify schema and traceability consistency, and leave all changes uncommitted for review <!-- traces-to: REQ-001, SYS-001, ARCH-001, MOD-001, UTP-001-A -->

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories (NVM, runtime, fault manager, diagnostic router).
- **User Stories (Phase 3-5)**: All depend on Foundational completion; US1 establishes the safety chain, US2 and US3 depend on US1 module interfaces.
- **Polish (Phase N)**: Depends on all user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - no dependency on US2/US3; delivers the MVP safety slice.
- **User Story 2 (P2)**: Can start after Foundational; integrates with US1 motion/position/anti-pinch interfaces and LIN adapter; independently testable with LIN master simulator.
- **User Story 3 (P3)**: Can start after Foundational; integrates with US1 fault/safety/power interfaces and US2 LIN/diagnostics; independently testable with fault injection and UDS tester.

### Within Each User Story

- Unit tests (`UTP`/`UTS`) MUST be written and FAIL before module implementation.
- Interfaces/data structures before services/controllers.
- Unit tests pass before integration tests are written.
- Integration tests pass before system tests are run.
- System tests pass before acceptance/regulatory tests are executed.
- Story complete and checkpoint validated before moving to next priority.

### Parallel Opportunities

- Setup tasks T001-T003: T002 and T003 can run in parallel after T001.
- Foundational write-test tasks T004, T005, T008, T009 can run in parallel (different files); implementation tasks T006, T007, T010, T011 can run in parallel where interfaces are stable.
- Within US1, unit-test writing tasks T013-T019 and implementation tasks T021-T023, T025-T028 are parallel-safe on different files; integration test writing T032-T034 and system/acceptance test writing T036-T037, T039-T041 are parallel-safe.
- Within US2, T043 executes first, then T044-T052 sequential dependencies per test-first rule; T046/T048/T050/T051 are independent files.
- Within US3, T053-T058 ordered test-first; T060/T061 parallel-safe; T065-T081 hazard verification tasks are parallel-safe review tasks.

## Parallel Example: User Story 1

```bash
# Launch all independent unit-test writing tasks for US1 together:
Task: "T013 Write unit tests UTP-001-A/B and UTP-002-A for MOD-001/MOD-002"
Task: "T014 Write unit tests UTP-003-A/B and UTP-004-A for MOD-003/MOD-004"
Task: "T015 Write unit tests UTP-005-A/B for MOD-005"
Task: "T019 Write unit tests UTP-014-A/B for MOD-014"

# After tests are RED, launch independent implementations together:
Task: "T021 Implement MOD-002 CommandArbitrator"
Task: "T022 Implement MOD-003 PinchDetector"
Task: "T023 Implement MOD-004 ZoneGate"
Task: "T025 Implement MOD-012 MotorHallHal"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (critical - blocks all stories).
3. Complete Phase 3: User Story 1 (anti-pinch safety slice).
4. **STOP and VALIDATE**: Execute US1 unit, integration, system, and acceptance/regulatory tests independently.
5. Demonstrate the safety slice on the motor/HIL bench before adding convenience features.

### Incremental Delivery

1. Setup + Foundational -> foundation ready.
2. Add US1 -> test independently -> safety MVP available.
3. Add US2 -> test independently -> one-touch/LIN/global close available.
4. Add US3 -> test independently -> protection, child lock, diagnostics, fault degradation complete.
5. Polish + hazard verification + V-Model gates -> release candidate package.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. Once Foundational is done:
   - Engineer A: US1 safety chain (motion, anti-pinch, position, HAL, protection, supervision)
   - Engineer B: US2 LIN/command/acceptance convenience path
   - Engineer C: US3 child lock, diagnostics, supply/sleep, fault injection
3. Stories complete and integrate independently; hazard verification tasks T065-T081 can be split across reviewers after test evidence exists.

---

## Notes

- `[P]` tasks = different files, no dependencies; confirm before parallelizing.
- `[Story]` label maps each task to a specific user story for traceability.
- Every task cites at least one V-Model ID; `traces-to` comments trace to parent requirements/components; implementation tasks carry `Implements:` directives citing canonical IDs only.
- Numeric thresholds in tasks and test references are *(illustrative)* pending calibration/OEM/homologation confirmation.
- Tests MUST fail before implementation; record RED evidence for each UTP.
- Do not commit from this delegated task; leave the feature package in the working tree for review.
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break story independence.

---

## V-Model Trace Summary

| Area | Coverage |
|------|----------|
| Requirements -> ATP/SCN | 28 REQ / 38 ATP / 41 SCN (100% active coverage) |
| System -> STP/STS | 11 SYS / 20 STP / 36 STS (100% active coverage) |
| Architecture -> ITP/ITS | 13 ARCH / 20 ITP / 27 ITS (100% active coverage) |
| Module -> UTP/UTS | 17 MOD / 25 UTP / 63 UTS (100% active coverage) |
| Hazards | 17 HAZ rows, one `Verify mitigation for HAZ-NNN` task each (T065-T081), all 11 SYS covered |
| Upstream trace | `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`, `StR-BODY-WIN-001` |

**Total tasks**: 86 (T001-T086), including 17 hazard mitigation verification tasks. Hazard-elevated tasks: 0 (no task subject MOD/ARCH is named in a hazard Mitigation column; mitigations reference REQ/SYS only).
