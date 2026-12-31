---
description: "Task list for Automatic Low-Beam Control (Auto Light Control)"
---

# Tasks: Automatic Low-Beam Control (Auto Light Control)

**Input**: Design documents from `specs/002-auto-light-control/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `v-model/requirements.md`, `v-model/acceptance-plan.md`, `v-model/system-design.md`, `v-model/system-test.md`, `v-model/hazard-analysis.md`, `v-model/architecture-design.md`, `v-model/integration-test.md`, `v-model/module-design.md`, `v-model/unit-test.md`

**Tests**: This feature is TDD-ordered and hazard-aware; tests are mandatory at all four V-Model levels and are written before implementation in every user story phase.

**Organization**: Tasks are grouped by user story phase (Phase 3 = User Story 1, Phase 4 = User Story 2, Phase 5 = User Story 3) and then polished with per-hazard verification tasks. H2 headings are kept byte-identical to the pinned tasks template so the Spec Kit schema check can operate; actual user-story titles are shown below each phase heading.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Every task cites at least one V-Model identifier from the canonical artifact set
- Implement tasks carry an explicit `Implements:` directive listing only canonical IDs

## Path Conventions

- **Feature package (this repository)**: `specs/002-auto-light-control/` with `v-model/` artifacts; planned source tree under `src/` and tests under `tests/` at repository root.
- **Planned implementation paths**: BCM SWC files under `src/bcm/swc_bcm_light/`, lighting-driver SWC files under `src/lighting_driver/swc_light_beam/`, shared security utility under `src/common/security/`.
- **Planned test paths**: `tests/unit/`, `tests/integration/`, `tests/system/`, `tests/acceptance/`.
- **Read-only reference paths**: `book/02-domains/body/03-functions/exterior-lighting.md` (present at finalization), `book/02-domains/body/deep-dives/exterior-lighting.md` (present at finalization), `ecus/lighting-driver/` (existing), `ecus/bcm/` (existing).

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure for the planned C implementation and test harness.

- [ ] T001 [P] Create the planned source/test directory skeleton from `plan.md` (`src/bcm/swc_bcm_light/`, `src/lighting_driver/swc_light_beam/`, `src/common/security/`, `tests/unit/`, `tests/integration/`, `tests/system/`, `tests/acceptance/`) without touching handbook/ECU/extension files (MOD-001, MOD-011, ARCH-001, ARCH-010)
- [ ] T002 [P] Establish AUTOSAR Classic RTE/BSW stubs and mock interfaces for ARCH-001 to ARCH-009 matching `architecture-design.md` (ARCH-001, ARCH-004, ARCH-006, ARCH-009)
- [ ] T003 [P] Configure MISRA C:2012 static analysis and host unit test runner with coverage reporting (REQ-NF-002, MOD-001)
- [ ] T004 [P] Configure HIL/SIL bench mapping for LIN rain/light sensor, light switch, lighting driver, lamp loads, supply voltage and CAN FD capture per `acceptance-plan.md` (REQ-IF-001, REQ-IF-002, REQ-IF-003, REQ-IF-004)
- [ ] T005 [P] Freeze illustrative diagnostic definitions and signal database entries: DTC B1A00, B1A01, B1A02, B1A10 to B1A13, B1A1E, U0100; DIDs 0xF1A0 to 0xF1A2 (REQ-012, REQ-IF-004, ATP-012-A)

**Checkpoint**: Planned layout, build/test tooling, HIL mapping and diagnostic identifiers ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure and shared data contracts that block all user stories.

**CRITICAL**: No user story implementation can begin until this phase is complete.

- [ ] T006 [P] Define shared canonical types and enums for switch state, ambient condition, lighting state, fault class and channel mask in `src/bcm/swc_bcm_light/LightingTypes.h` (SYS-003, MOD-004, REQ-009)
- [ ] T007 [P] Implement and unit-test CRC/E2E wrapper helpers (CRC8, CRC16, E2E check/generate) used across MOD-001 to MOD-011 with mocked library seams (REQ-NF-003, MOD-001, UTP-001-A)
- [ ] T008 Define NvM block layouts for DTC/snapshot memory, calibration block and security event ring buffer with CRC/version fields and startup read-back (MOD-008, MOD-009, MOD-011, REQ-012, REQ-013)
- [ ] T009 [P] Implement RTE event queue and double-buffer plumbing for `SwitchFaultEvent`, `SensorFaultEvent`, `LampFaultEvent` and `FaultOverride` (ARCH-006, SYS-006, REQ-005, REQ-006)
- [ ] T010 [P] Implement 10 ms cyclic scheduler skeleton, deadline hooks and event runnables for MOD-010 (MOD-010, REQ-NF-001, REQ-NF-002)
- [ ] T011 [P] Build reusable test fixtures: RLS LIN frame builder, switch frame builder, driver feedback/fault injector, UDS tester stub, signed calibration fixture and tampered calibration fixtures (ITP-002-A, ITP-004-A, ITP-007-A, ITP-008-A)
- [ ] T012 [P] Add documentation validation job configuration for `node scripts/validate-mermaid.mjs`, `node scripts/check_repo.mjs` and the V-Model inner validators (REQ-CN-003, REQ-NF-002)
- [ ] T013 [P] Freeze factory-default calibration constants (on 1000 lux, off 7000 lux, debounce 100 ms, tunnel 2 s, off-delay 10 s illustrative inside the 5 s to 300 s UN R48 window, channel map) in the ROM default table (MOD-009, REQ-004, REQ-CN-001, ATP-004-B)

**Checkpoint**: Foundation ready - user story implementation can now begin in priority order or in parallel where staffed.

---

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**User Story 1 - Automatic low-beam activation in darkness (Priority: P1)**

**Goal**: Deliver the core READY + AUTO + darkness activation chain from rain/light sensor and light switch to `SWC-BCM-LIGHT` and `SWC-LIGHT-BEAM`, including low-beam telltale and DRL-to-position coordination.

**Independent Test**: On HIL with READY, AUTO and a simulated RLS, drive illuminance from 5000 lux to 500 lux and verify the low-beam command within 300 ms, telltale request and DRL/position transition.

- **Write unit tests (RED)**
  - [ ] T014 [P] [US1] Write failing unit tests for MOD-001 switch parser transitions and counter/timeout boundaries in `tests/unit/test_SwitchInputParser.c` (UTP-001-A, UTP-001-B, UTS-001-A1, UTS-001-B1, MOD-001)
  - [ ] T015 [P] [US1] Write failing unit tests for MOD-002 filter, hysteresis, debounce and tunnel behavior in `tests/unit/test_AmbientLightFilter.c` (UTP-002-A, UTP-002-B, UTS-002-A1, UTS-002-B1, MOD-002)
  - [ ] T016 [P] [US1] Write failing unit tests for MOD-004 lighting state transitions and input classes in `tests/unit/test_LightingModeStateMachine.c` (UTP-004-A, UTP-004-B, UTS-004-A1, UTS-004-B1, MOD-004)
  - [ ] T017 [P] [US1] Write failing unit tests for MOD-005 lamp channel mapping and telltale encoding in `tests/unit/test_LampCommandMapper.c` (UTP-005-A, UTP-005-B, UTS-005-A1, UTS-005-B1, MOD-005)

- **Implement modules (GREEN)**
  - [ ] T018 [P] [US1] Implement MOD-001 Switch Input Parser in `src/bcm/swc_bcm_light/SwitchInputParser.c` (Implements: MOD-001, ARCH-001, SYS-001, REQ-IF-001, REQ-009, UTP-001-A)
  - [ ] T019 [P] [US1] Implement MOD-002 Ambient Lux Filter and Hysteresis Engine in `src/bcm/swc_bcm_light/AmbientLightFilter.c` (Implements: MOD-002, ARCH-002, SYS-002, REQ-001, REQ-004, UTP-002-A)
  - [ ] T020 [P] [US1] Implement MOD-004 Lighting Mode State Machine in `src/bcm/swc_bcm_light/LightingModeStateMachine.c` (Implements: MOD-004, ARCH-003, SYS-003, REQ-001, REQ-003, REQ-009, UTP-004-A)
  - [ ] T021 [P] [US1] Implement MOD-005 Lamp Request Mapper and Telltale Encoder in `src/bcm/swc_bcm_light/LampCommandMapper.c` (Implements: MOD-005, ARCH-004, SYS-004, REQ-002, REQ-003, REQ-IF-003, UTP-005-A)

- **Run unit tests**
  - [ ] T022 [US1] Run host unit tests for MOD-001, MOD-002, MOD-004 and MOD-005; confirm all UTS in UTP-001-A/B, UTP-002-A/B, UTP-004-A/B and UTP-005-A/B pass with coverage record (UTP-001-B, UTP-005-B, MOD-004)

- **Write integration tests**
  - [ ] T023 [P] [US1] Write failing integration tests for switch frame to state arbiter and RLS to state arbiter data flow in `tests/integration/test_lighting_inputs.c` (ITP-001-A, ITP-002-A, ITS-001-A1, ITS-002-A1)
  - [ ] T024 [P] [US1] Write failing integration tests for lighting mode request to lamp and telltale output in `tests/integration/test_lamp_output.c` (ITP-003-A, ITP-004-A, ITS-003-A1, ITS-004-A1)

- **Run integration tests**
  - [ ] T025 [US1] Run integration tests for ITP-001-A, ITP-002-A, ITP-003-A and ITP-004-A and record boundary results (ITS-001-A1, ITS-004-A1, ITP-002-A)

- **Write system tests**
  - [ ] T026 [P] [US1] Write system tests for SYS-001 to SYS-004 activation path on HIL in `tests/system/test_sys_activation` (STP-001-A, STP-001-B, STP-002-A, STP-003-A, STP-004-A, STS-001-A1, STS-002-A1, STS-003-A1, STS-004-A1)

- **Run system tests**
  - [ ] T027 [US1] Run system tests STP-001-A/B, STP-002-A, STP-003-A and STP-004-A and archive evidence (STP-002-A, STS-002-A1, SYS-002)

- **Write acceptance tests**
  - [ ] T028 [P] [US1] Write acceptance tests for REQ-001, REQ-002, REQ-003, REQ-004 and IF-001 to IF-004 activation cases in `tests/acceptance/test_auto_light_activation` (ATP-001-A, ATP-002-A, ATP-003-A, ATP-004-A, ATP-IF-001-A, ATP-IF-002-A, ATP-IF-003-A, ATP-IF-004-A, SCN-001-A1, SCN-003-A1, SCN-004-A1)

**Checkpoint**: User Story 1 delivers the MVP auto low-beam activation chain and is independently testable.

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**User Story 2 - Fault resilience and manual lighting fallback (Priority: P1 in `spec.md`; template heading slot retained byte-identical for schema validation)**

**Goal**: Deliver sensor fault handling, communication loss handling, lighting-driver fault handling, FAULT state and recovery, manual switch priority and lamp-failure detection with DTC/telltale behavior.

**Independent Test**: Inject sensor invalid/short/open/implausible, LIN/CAN loss and lighting-driver faults on HIL and verify manual fallback, telltale fault indication, DTC storage and safe recovery.

- **Write unit tests (RED)**
  - [ ] T029 [P] [US2] Write failing unit tests for MOD-003 sensor fault classifier states and boundaries in `tests/unit/test_SensorFaultClassifier.c` (UTP-003-A, UTP-003-B, UTS-003-A1, UTS-003-B1, MOD-003)
  - [ ] T030 [P] [US2] Write failing unit tests for MOD-006 lamp fault monitor states, retries and cooldown in `tests/unit/test_LampFaultMonitor.c` (UTP-006-A, UTP-006-B, UTS-006-A1, UTS-006-B1, MOD-006)
  - [ ] T031 [P] [US2] Write failing unit tests for MOD-007 fault aggregator states, heal timer and queue overflow in `tests/unit/test_FaultAggregator.c` (UTP-007-A, UTP-007-B, UTS-007-A1, UTS-007-B1, MOD-007)

- **Implement modules (GREEN)**
  - [ ] T032 [P] [US2] Implement MOD-003 Sensor Fault Classifier in `src/bcm/swc_bcm_light/SensorFaultClassifier.c` (Implements: MOD-003, ARCH-002, SYS-002, REQ-005, REQ-IF-002, UTP-003-A)
  - [ ] T033 [P] [US2] Implement MOD-006 Driver Feedback and Lamp Fault Monitor in `src/lighting_driver/swc_light_beam/LampFaultMonitor.c` (Implements: MOD-006, ARCH-005, SYS-005, REQ-007, REQ-011, UTP-006-A)
  - [ ] T034 [P] [US2] Implement MOD-007 Fault Aggregator and Limp-Home Policy in `src/bcm/swc_bcm_light/FaultAggregator.c` (Implements: MOD-007, ARCH-006, SYS-006, REQ-005, REQ-006, REQ-008, UTP-007-A)

- **Run unit tests**
  - [ ] T035 [US2] Run host unit tests for MOD-003, MOD-006 and MOD-007 and confirm boundary/fault branches pass (UTP-003-B, UTP-006-B, UTP-007-B, MOD-006)

- **Write integration tests**
  - [ ] T036 [P] [US2] Write failing integration tests for sensor fault injection and driver feedback/lamp health chains in `tests/integration/test_fault_paths.c` (ITP-002-B, ITP-005-A, ITP-005-B, ITP-006-A, ITP-006-B, ITS-002-B1, ITS-005-A1, ITS-006-A1)
  - [ ] T037 [P] [US2] Write failing integration tests for switch fault injection, driver path fault injection and concurrent input arbitration in `tests/integration/test_arbitration.c` (ITP-001-B, ITP-003-B, ITP-004-B, ITS-001-B1, ITS-003-B1, ITS-004-B1)

- **Run integration tests**
  - [ ] T038 [US2] Run integration tests for fault paths and arbitration and archive failure-injection evidence (ITP-002-B, ITP-005-A, ITP-006-A, ITP-004-B, ITS-006-B1)

- **Write system tests**
  - [ ] T039 [P] [US2] Write system fault-injection tests for SYS-002 to SYS-006 in `tests/system/test_sys_fault_fallback` (STP-002-B, STP-003-B, STP-004-B, STP-005-A, STP-005-B, STP-006-A, STP-006-B, STS-002-B1, STS-005-A1, STS-006-A1)

- **Run system tests**
  - [ ] T040 [US2] Run system fault-injection tests and archive fallback, telltale and DTC evidence (STP-006-A, STP-006-B, STS-006-A1, SYS-006)

- **Write acceptance tests**
  - [ ] T041 [P] [US2] Write acceptance tests for sensor invalid/short/open/implausible, LIN/CAN loss, lighting-driver faults, recovery, manual priority and lamp failures in `tests/acceptance/test_auto_light_faults` (ATP-005-A, ATP-005-B, ATP-006-A, ATP-006-B, ATP-007-A, ATP-007-B, ATP-008-A, ATP-008-B, ATP-009-A, ATP-009-B, ATP-011-A, ATP-011-B, SCN-005-A1, SCN-006-A1, SCN-007-A1, SCN-008-A1, SCN-011-A1)

**Checkpoint**: User Story 2 makes the feature fail-safe and diagnosable under all injected fault classes.

---

## Phase 5: User Story 3 - [Title] (Priority: P3)

**User Story 3 - Stable lighting behavior, diagnostics and secure configuration (Priority: P2 in `spec.md`; template heading slot retained byte-identical for schema validation)**

**Goal**: Deliver debounce/hysteresis/tunnel stability, low-voltage and power-mode robustness, UDS DTC/snapshot handling, integrity-protected configuration/OTA and security audit logging.

**Independent Test**: Run transition sweeps, UDS 0x19/0x14/0x22 tests, low-voltage/sleep-wake cycles and tamper/replay attempts on HIL; verify all fallback and audit behaviors.

- **Write unit tests (RED)**
  - [ ] T042 [P] [US3] Write failing unit tests for MOD-008 DTC lifecycle, aging, slots and UDS access in `tests/unit/test_DtcUdsHandler.c` (UTP-008-A, UTP-008-B, UTS-008-A1, UTS-008-B1, MOD-008)
  - [ ] T043 [P] [US3] Write failing unit tests for MOD-009 calibration validation, ranges and version rules in `tests/unit/test_CalibrationValidator.c` (UTP-009-A, UTP-009-B, UTS-009-A1, UTS-009-B1, MOD-009)
  - [ ] T044 [P] [US3] Write failing unit tests for MOD-010 supervisor power states, voltage and tick boundaries in `tests/unit/test_ExecutionSupervisor.c` (UTP-010-A, UTP-010-B, UTS-010-A1, UTS-010-B1, MOD-010)
  - [ ] T045 [P] [US3] Write failing unit tests for MOD-011 security event encoding, ring rollover and buffer boundaries in `tests/unit/test_SecurityEventLogger.c` (UTP-011-A, UTP-011-B, UTS-011-A1, UTS-011-B1, MOD-011)

- **Implement modules (GREEN)**
  - [ ] T046 [P] [US3] Implement MOD-008 DTC Memory and UDS Handler in `src/bcm/swc_bcm_light/DtcUdsHandler.c` (Implements: MOD-008, ARCH-007, SYS-007, REQ-012, REQ-IF-004, UTP-008-A)
  - [ ] T047 [P] [US3] Implement MOD-009 Calibration Validator and Config Store in `src/bcm/swc_bcm_light/CalibrationValidator.c` (Implements: MOD-009, ARCH-008, SYS-007, REQ-013, REQ-CN-004, UTP-009-A)
  - [ ] T048 [P] [US3] Implement MOD-010 Execution, Power and E2E Supervisor in `src/bcm/swc_bcm_light/ExecutionSupervisor.c` (Implements: MOD-010, ARCH-009, SYS-008, REQ-006, REQ-010, REQ-NF-001, REQ-NF-002, UTP-010-A)
  - [ ] T049 [P] [US3] Implement MOD-011 Security Event Logger in `src/common/security/SecurityEventLogger.c` (Implements: MOD-011, ARCH-010, REQ-NF-004, UTP-011-A)

- **Run unit tests**
  - [ ] T050 [US3] Run full host unit regression for MOD-001 to MOD-011 and confirm UTP-008-B, UTP-011-B and UTP-002-B pass (UTP-008-B, UTP-011-B, MOD-011)

- **Write integration tests**
  - [ ] T051 [P] [US3] Write failing integration tests for UDS/DTC flow, calibration/tamper rejection, power/supervision and audit persistence in `tests/integration/test_diag_config_audit.c` (ITP-007-A, ITP-007-B, ITP-008-A, ITP-008-B, ITP-009-A, ITP-009-B, ITP-010-A, ITP-010-B, ITS-007-A1, ITS-008-A1, ITS-009-A1, ITS-010-A1)

- **Run integration tests**
  - [ ] T052 [US3] Run integration tests ITP-007-A/B, ITP-008-A/B, ITP-009-A/B and ITP-010-A/B and archive records (ITP-008-B, ITP-010-B, ITS-010-B1)

- **Write system tests**
  - [ ] T053 [P] [US3] Write system tests for SYS-007 and SYS-008 diagnostics, configuration, timing and power in `tests/system/test_sys_diag_power` (STP-007-A, STP-007-B, STP-008-A, STP-008-B, STS-007-A1, STS-008-A1)

- **Run system tests**
  - [ ] T054 [US3] Run system tests STP-007-A/B and STP-008-A/B and archive evidence (STP-007-B, STP-008-B, STS-008-B1, SYS-008)

- **Write acceptance tests**
  - [ ] T055 [P] [US3] Write acceptance tests for debounce/tunnel/off-delay, power/low-voltage, diagnostics/config and NF/IF/CN requirements in `tests/acceptance/test_auto_light_system` (ATP-004-B, ATP-010-A, ATP-010-B, ATP-012-A, ATP-012-B, ATP-013-A, ATP-NF-001-A, ATP-NF-002-A, ATP-NF-003-A, ATP-NF-004-A, ATP-CN-001-A, ATP-CN-002-A, ATP-CN-003-A, ATP-CN-004-A, SCN-004-B1, SCN-012-A1, SCN-013-A1)

**Checkpoint**: All user stories are independently functional and the feature package has verification coverage at acceptance/system/integration/unit levels.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Hazard-specific verification, documentation/diagram validation and final V-Model gate evidence.

- [ ] T056 [P] Verify mitigation for HAZ-001 using ATP-IF-001-A, ATP-009-A, STP-001-A, ITP-001-A and UTP-001-A; record result (HAZ-001)
- [ ] T057 [P] Verify mitigation for HAZ-002 using ATP-005-B, ATP-008-A, STP-002-B, ITP-002-B and UTP-003-A; record result (HAZ-002)
- [ ] T058 [P] Verify mitigation for HAZ-003 using ATP-NF-004-A, ATP-IF-002-A, ATP-004-A, STP-002-A, ITP-002-A and UTP-002-A; record result (HAZ-003)
- [ ] T059 [P] Verify mitigation for HAZ-004 using ATP-004-B, ATP-013-A, ATP-CN-001-A, STP-002-A, ITP-002-A and UTP-002-B; record result (HAZ-004)
- [ ] T060 [P] Verify mitigation for HAZ-005 using ATP-001-A, ATP-NF-001-A, STP-003-A, STP-008-A, ITP-003-A, ITP-009-A and UTP-004-A; record result (HAZ-005)
- [ ] T061 [P] Verify mitigation for HAZ-006 using ATP-009-A, ATP-010-A, ATP-003-A, STP-003-A, ITP-003-A and UTP-004-B; record result (HAZ-006)
- [ ] T062 [P] Verify mitigation for HAZ-007 using ATP-IF-003-A, ATP-006-A, ATP-007-A, STP-004-B, ITP-004-B and UTP-006-A; record result (HAZ-007)
- [ ] T063 [P] Verify mitigation for HAZ-008 using ATP-002-B, ATP-IF-004-A, ATP-011-A, STP-004-A, ITP-004-A and UTP-005-B; record result (HAZ-008)
- [ ] T064 [P] Verify mitigation for HAZ-009 using ATP-007-A, ATP-011-A, ATP-IF-003-A, STP-005-A, ITP-005-A and UTP-006-A; record result (HAZ-009)
- [ ] T065 [P] Verify mitigation for HAZ-010 using ATP-007-A, ATP-007-B, ATP-011-A, STP-005-A, ITP-005-A and UTP-006-B; record result (HAZ-010)
- [ ] T066 [P] Verify mitigation for HAZ-011 using ATP-005-A, ATP-006-A, ATP-008-A, STP-006-A, ITP-006-A and UTP-007-A; record result (HAZ-011)
- [ ] T067 [P] Verify mitigation for HAZ-012 using ATP-008-A, ATP-NF-003-A, STP-006-B, ITP-006-B and UTP-007-A; record result (HAZ-012)
- [ ] T068 [P] Verify mitigation for HAZ-013 using ATP-012-A, ATP-IF-004-A, STP-007-A, ITP-007-B and UTP-008-A; record result (HAZ-013)
- [ ] T069 [P] Verify mitigation for HAZ-014 using ATP-013-A, ATP-CN-001-A, ATP-CN-004-A, STP-007-B, ITP-008-B and UTP-009-B; record result (HAZ-014)
- [ ] T070 [P] Verify mitigation for HAZ-015 using ATP-NF-001-A, ATP-NF-002-A, ATP-CN-003-A, STP-008-A, ITP-009-A and UTP-010-A; record result (HAZ-015)
- [ ] T071 [P] Verify mitigation for HAZ-016 using ATP-010-A, ATP-010-B, ATP-CN-002-A, STP-008-B, ITP-009-B and UTP-010-B; record result (HAZ-016)
- [ ] T072 [P] Verify mitigation for HAZ-017 using ATP-NF-004-A, ATP-IF-002-A, ATP-CN-004-A, STP-002-B, ITP-002-B and UTP-003-A; record result (HAZ-017)
- [ ] T073 [P] Run `node scripts/validate-mermaid.mjs` on the feature Mermaid blocks (state machines, sequence diagrams and block diagrams) and fix any syntax error before merge (MOD-004, ARCH-004, SYS-003)
- [ ] T074 [P] Run `node scripts/check_repo.mjs` to confirm relative links resolve and no duplicate handbook ID definitions exist (REQ-001, ATP-001-A)
- [ ] T075 Run all V-Model inner validators (`validate-artifact-status`, `validate-requirement-coverage`, `validate-system-coverage`, `validate-architecture-coverage`, `validate-module-coverage`, `validate-hazard-coverage`) and regenerate `v-model/traceability-matrix.md` with `build-matrix.ps1`; fix any gap before completion (REQ-001, SYS-001, ARCH-001, MOD-001, HAZ-001, ATP-001-A, STP-001-A, ITP-001-A, UTP-001-A)
- [ ] T076 Review and confirm the HARA baseline, ASIL A (illustrative) and QM allocation, SOTIF analysis and TARA evidence with safety/security teams (REQ-CN-003, REQ-CN-004, HAZ-002, HAZ-014)
- [ ] T077 Report cross-reference alignment gaps between this feature package and `book/02-domains/body/03-functions/exterior-lighting.md`, `book/02-domains/body/deep-dives/exterior-lighting.md`, `ecus/bcm/` and `ecus/lighting-driver/` (all present at finalization; read-only outside this package) to their owning Wave C agents (REQ-001, REQ-IF-001)
- [ ] T078 Confirm there are no open clarification markers, review all illustrative values with validation, and regenerate `traceability-matrix.md` after any final artifact edit (REQ-004, REQ-012, REQ-013)

**Checkpoint**: Hazard mitigations verified, diagrams/links/V-Model gates pass and the feature package is ready for review.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational phase. Delivers the P1 MVP activation chain.
- **User Story 2 (Phase 4)**: Depends on Foundational phase and may reuse MOD-001/002/004/005 from US1 for fault paths; can start after Foundational if staffed, but its integration and system tests depend on US1 modules.
- **User Story 3 (Phase 5)**: Depends on Foundational phase and on US1/US2 modules for full regression; diagnostics/config/timing can start after Foundational.
- **Polish (Phase N)**: Depends on all desired user stories and hazard verification tasks.

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies on other stories; MVP.
- **User Story 2 (P1 in spec, Phase 4 slot)**: Integrates with US1 modules for fault override and manual fallback; independently testable via fault injection and HIL.
- **User Story 3 (P2 in spec, Phase 5 slot)**: Integrates with US1/US2 for DTC, calibration and security logging; independently testable via UDS, calibration tamper and timing/power tests.

### Within Each User Story

- Unit tests (RED) MUST be written and fail before implementation.
- Implement modules (GREEN) after failing tests.
- Unit tests run gate before integration tests.
- Integration tests and run gate before system tests.
- System tests and run gate before acceptance tests.
- Acceptance tests written and linked to ATP/SCN IDs.
- HAZ mitigation verification tasks run after all levels exist.

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel.
- All Foundational tasks marked [P] can run in parallel (within Phase 2).
- Once Foundational completes, US1/US2/US3 can start in parallel if staffed (subject to shared fixtures).
- Unit test tasks marked [P] in each story can run in parallel (different test files).
- Module implementation tasks marked [P] touch different source files and can run in parallel per story.
- Integration and system test authoring tasks within a story can run in parallel.
- HAZ verification tasks T056 to T072 and documentation checks T073/T074 can run in parallel.

---

## Parallel Example: User Story 1

```bash
# Launch all failing unit tests for User Story 1 in parallel:
Task: "Write failing unit tests for MOD-001 in tests/unit/test_SwitchInputParser.c (UTP-001-A, UTP-001-B, MOD-001)"
Task: "Write failing unit tests for MOD-002 in tests/unit/test_AmbientLightFilter.c (UTP-002-A, UTP-002-B, MOD-002)"
Task: "Write failing unit tests for MOD-004 in tests/unit/test_LightingModeStateMachine.c (UTP-004-A, UTP-004-B, MOD-004)"
Task: "Write failing unit tests for MOD-005 in tests/unit/test_LampCommandMapper.c (UTP-005-A, UTP-005-B, MOD-005)"

# After RED is verified, launch independent module implementations in parallel:
Task: "Implement MOD-001 in src/bcm/swc_bcm_light/SwitchInputParser.c (Implements: MOD-001, ARCH-001, SYS-001, REQ-IF-001, REQ-009)"
Task: "Implement MOD-002 in src/bcm/swc_bcm_light/AmbientLightFilter.c (Implements: MOD-002, ARCH-002, SYS-002, REQ-001, REQ-004)"
Task: "Implement MOD-004 in src/bcm/swc_bcm_light/LightingModeStateMachine.c (Implements: MOD-004, ARCH-003, SYS-003, REQ-001, REQ-003, REQ-009)"
Task: "Implement MOD-005 in src/bcm/swc_bcm_light/LampCommandMapper.c (Implements: MOD-005, ARCH-004, SYS-004, REQ-002, REQ-003, REQ-IF-003)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (blocks all stories).
3. Complete Phase 3: User Story 1 activation chain.
4. STOP and VALIDATE: Run unit, integration, system and acceptance tests for REQ-001, REQ-002, REQ-003, REQ-004 and interface checks.
5. Demo the READY + AUTO + darkness to low-beam activation behavior (within 300 ms illustrative target).

### Incremental Delivery

1. Setup + Foundational -> foundation ready.
2. Add User Story 1 -> verify activation, telltale and DRL-to-position -> MVP.
3. Add User Story 2 -> verify fault injection, manual fallback, DTC/telltale and recovery.
4. Add User Story 3 -> verify tunnel/off-delay, diagnostics/config/security and low-voltage behavior.
5. Phase N -> verify all HAZ mitigations, Mermaid, links and V-Model gates; regenerate traceability matrix.

### Parallel Team Strategy

1. Team completes Setup and Foundational together.
2. After Foundational:
   - Developer A: User Story 1 (activation chain, switch/sensor/state/output modules).
   - Developer B: User Story 2 (sensor fault classifier, lamp fault monitor, fault aggregator) once shared types/fixtures exist.
   - Developer C: User Story 3 (DTC/UDS, calibration validator, execution supervisor, security logger).
3. Stories integrate through the canonical interfaces in `architecture-design.md`; tests remain independent per story.
4. Final hazard verification and V-Model validation completed together before review.

---

## Notes

- [P] tasks = different files, no dependencies; [US1]/[US2]/[US3] labels map tasks to spec user stories.
- Tests are mandatory and MUST fail before implementation (TDD order in every phase).
- Implement directives cite canonical V-Model IDs only; all IDs exist in the feature artifacts and pass the implements-ID guard.
- The feature package authoring task makes no commits and edits only `specs/002-auto-light-control/`; downstream implementation follows the repository branch/PR workflow.
- H2 lines in this file intentionally keep the pinned template wording (`[Title]`, P1/P2/P3 slots) for schema compatibility; actual spec titles/priorities are stated in bold directly under each phase heading.
- Avoid editing planned files outside ownership; report alignment gaps to owning Wave C agents.
