# Implementation Plan: Power Window Anti-Pinch and One-Touch Control

<!-- v-model:traces
  requirements: [REQ-001..REQ-015, REQ-NF-001..REQ-NF-004, REQ-IF-001..REQ-IF-005, REQ-CN-001..REQ-CN-004]
  system:       [SYS-001..SYS-011]
  architecture: [ARCH-001..ARCH-013]
  modules:      [MOD-001..MOD-017]
  hazards:      [HAZ-001..HAZ-017]
  version:      v0.7.0
-->

**Branch**: `003-anti-pinch-window` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)
**Status**: Approved

**Note**: This plan is the Spec Kit bridge projection of the approved V-Model artifact set under `specs/003-anti-pinch-window/v-model/`. The V-Model artifacts remain the source of truth for requirements, design, hazards, and verification; this plan summarizes the technical approach and implementation structure.

## Summary

Implement power window anti-pinch and one-touch control for the body-domain door module (`ecus/door-module`, planned ECU folder) derived from the upstream body requirement block `REQ-BODY-WIN-001..010` and scenario block `SCN-BODY-WIN-001..005` on the planned `book/02-domains/body/03-functions/window-control.md` page. The feature covers front/rear door window motor control through an H-bridge with Hall-sensor speed monitoring and motor-current ripple detection *(illustrative sensing concept)*, obstacle detection and reversal below the 100 N regulatory threshold ([FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118), [UNECE R21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf), accessed 2026-12-25), one-touch auto-up/down, position learning with CRC-protected NVM persistence, thermal protection, child lock, stall detection, LIN 2.2A communication, supply-voltage supervision, UDS diagnostics, and defined fault degradation for Hall loss, stall, LIN loss, voltage drop/overvoltage, and MOSFET/H-bridge short. ASIL B is an illustrative classification pending the door-module HARA per [ISO 26262](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-25). No code exists yet; all source and test paths below are planned implementation targets.

## Technical Context

**Language/Version**: C (C99/C11-style embedded C; MISRA C:2012/C:2025 compliance target) on Classic AUTOSAR ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), accessed 2026-12-25); fixed-point arithmetic; no dynamic memory allocation after initialization.

**Primary Dependencies**: Classic AUTOSAR OS, RTE, COM/LIN stack and NVM/Dem/Dcm services *(illustrative platform mapping)*; door-module H-bridge driver, two-channel Hall sensor, motor current-sense amplifier, NVM/flash, LIN transceiver; BCM as LIN master; UDS tester (ISO 14229-1:2026 / ISO 14229-7:2022, [ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25).

**Storage**: Non-volatile memory blocks with CRC-16 and redundant copies for CalibrationRecord, LearnedPositionRecord, and FaultRecord/FreezeFrame; volatile RAM for command/status snapshots, Hall/current sensor windows, and thermal/protection state.

**Testing**: C unit test harness with statement/branch coverage (25 UTP / 63 UTS), SIL integration tests (20 ITP / 27 ITS), HIL system tests on a window motor rig with LIN master simulator, programmable supply, and fault-injection panel (20 STP / 36 STS), and bench acceptance tests (38 ATP / 41 SCN). Mermaid diagrams and V-Model artifacts are validated with repository scripts (`node scripts/validate-mermaid.mjs`, `.specify/extensions/v-model/scripts/powershell/validate-*.ps1`, `build-matrix.ps1`).

**Target Platform**: Door module ECU, 32-bit automotive MCU *(illustrative)*, 12 V nominal supply 9-16 V operating window *(illustrative ISO 16750-2 Code C; confirm OEM spec)*, LIN 2.2A responder to BCM, ASIL B safety partition and QM convenience partition with MPU/timing protection *(illustrative)*.

**Project Type**: Embedded automotive ECU software feature (single project: C source + unit/integration/system/acceptance tests under planned `ecus/door-module/` and `tests/` paths; documentation/specification package under `specs/003-anti-pinch-window/`).

**Performance Goals**: Command-to-motion latency <= 100 ms; switch release to motor de-energized <= 50 ms; obstacle qualification to reverse drive <= 50 ms; position update rate >= 100 Hz; UDS response within P2Server_max target 50 ms; LIN command/status schedule 10 ms/20 ms; 5 ms control task WCET <= 1 ms and pinch evaluation WCET <= 2 ms *(all illustrative; ATP-NF-001-A, STP-001-A, STP-002-A, STP-010-A)*.

**Constraints**: Closing force below 100 N and reopening per FMVSS No. 118 S5.1/S5.2 and UNECE R21 paragraph 5.8 (regulatory thresholds; design margins and test procedures to be confirmed with homologation); ASIL B illustrative with safe state motor de-energized and auto-up inhibited; auto-up disabled when normalization invalid, Hall sensing unavailable, or supply out of range; bounded memory/time with no dynamic allocation after init; CRC-16 redundant NVM; security access for calibration/routine/actuator UDS services; MISRA C compliance; automotive environmental/EMC qualification referencing ISO 16750-1:2023.

**Scale/Scope**: 28 requirements (15 functional, 4 non-functional, 5 interface, 4 constraint), 11 system components, 13 architecture modules (1 cross-cutting), 17 module designs, 17 hazards, 38 ATP/41 SCN, 20 STP/36 STS, 20 ITP/27 ITS, 25 UTP/63 UTS. Out of scope: sunroof, door locks, lighting, and other body functions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-Design Verdict | Post-Design Verdict |
|-----------|------|--------------------|---------------------|
| I. Evidence Before Assertion | Every normative/vendor/assumption claim labeled; regulatory and standards claims cited with public URLs and access date; numeric thresholds marked illustrative | PASS - `requirements.md` and `spec.md` cite FMVSS No. 118, UNECE R21, ISO 26262, ISO 14229, LIN/ISO 17987, AUTOSAR, MISRA, ISO 16750 and Microchip doc7559; all numeric limits marked *(illustrative)* | PASS - design and test artifacts carry citations/illustrative markers; calibration values flagged for OEM/homologation confirmation |
| II. Safety and Security by Design | ASIL or QM rationale per requirement; HARA/FMEA hazard analysis; safe state and degradation path; security considered for reachable interfaces | PASS - ASIL B illustrative with HARA confirmation dependency; safe state defined; hazards `HAZ-001..017`; diagnostics security access and NVM integrity in `REQ-CN-004`, `REQ-IF-004` | PASS - `hazard-analysis.md` maps 11/11 SYS components; FFI and safe-state path in `system-design.md`, `architecture-design.md`, `module-design.md`; fail-safe defaults and fail-locked child lock defined |
| III. Traceability and V-Model Pairing | REQ-ATP-SCN, SYS-STP-STS, ARCH-ITP-ITS, MOD-UTP-UTS, HAZ mitigations; 100% coverage; immutable IDs | PASS - IDs allocated with distinct feature-local series; paired artifacts planned | PASS - 28/28 REQ to ATP, 38/38 ATP to SCN, 11/11 SYS to STP, 20/20 STP to STS, 13/13 ARCH to ITP, 20/20 ITP to ITS, 17/17 MOD to UTP, 25/25 UTP to UTS; all 11 SYS covered by hazards; matrix generated by `build-matrix.ps1` |
| IV. Domain-First, ECU-Aware Decomposition | Decomposition from vehicle feature to system function, logical architecture, ECU/HW/SW allocation; cross-link handbook and ECU layers | PASS - spec references upstream `REQ-BODY-WIN-001..010`, `SCN-BODY-WIN-001..005`, `StR-BODY-WIN-001` and links [window-control.md](../../book/02-domains/body/03-functions/window-control.md) and [ecus/door-module/README.md](../../ecus/door-module/README.md) (present at validation time after `Test-Path` checks) | PASS - allocation to `ecus/door-module` SWCs ([SWC-DDM-WIN.md](../../ecus/door-module/swcs/SWC-DDM-WIN.md)) and H-bridge/Hall/LIN hardware documented; source/test paths remain planned implementation targets |
| V. GitHub-Renderable Diagrams | Mermaid diagrams render on GitHub and validate via `node scripts/validate-mermaid.mjs`; no unsupported directives | PASS - state machine, block diagram, sequence diagrams, module state diagrams planned with simple GitHub-safe syntax | PASS - diagrams included in `system-design.md`, `architecture-design.md`, and `module-design.md`; validation result recorded in final report |
| VI. Small Steps, Reviewable Contributions | Allocated files only; no commits by delegated agent; validation gates run | PASS - work limited to `specs/003-anti-pinch-window/`; no commit performed | PASS - files left in working tree; validators and matrix build executed; deviations/limitations reported |

**Gate verdict**: PASS (pre-design and post-design). The only open governance item is external to this feature package: confirmation of the illustrative ASIL B classification, numeric thresholds, and regulatory test procedures by the responsible safety manager and homologation authority.

## Project Structure

### Documentation (this feature)

```text
specs/003-anti-pinch-window/
├── spec.md                          # Feature specification (Spec Kit template)
├── plan.md                          # This file (implementation plan bridge)
├── tasks.md                         # TDD-ordered task list (V-Model bridge)
└── v-model/
    ├── requirements.md              # REQ-001..015, REQ-NF-001..004, REQ-IF-001..005, REQ-CN-001..004
    ├── acceptance-plan.md           # ATP-001..CN, SCN
    ├── system-design.md             # SYS-001..011, operational states, interfaces, FFI
    ├── system-test.md               # STP/STS covering SYS-001..011
    ├── hazard-analysis.md           # HAZ-001..017 FMEA with mitigations
    ├── architecture-design.md       # ARCH-001..013, sequence and block diagrams
    ├── integration-test.md          # ITP/ITS covering ARCH-001..013
    ├── module-design.md             # MOD-001..017 with pseudocode and state machines
    ├── unit-test.md                 # UTP/UTS covering MOD-001..017
    └── traceability-matrix.md       # Generated by build-matrix.ps1; augmented with Status
```

### Source Code (repository root)

```text
ecus/door-module/                                  # Handbook folder exists; source paths below are planned
├── README.md                                      # Planned owner-page (other agent)
├── architecture.md                                # Planned owner-page (other agent)
├── swcs/
│   ├── window-motion/src/MotionStateMachine.c     # MOD-001, ARCH-001
│   ├── window-motion/src/CommandArbitrator.c      # MOD-002, ARCH-001
│   ├── anti-pinch/src/PinchDetector.c             # MOD-003, ARCH-002
│   ├── anti-pinch/src/ZoneGate.c                  # MOD-004, ARCH-002
│   ├── position/src/PositionTracker.c             # MOD-005, ARCH-003
│   ├── motor-protection/src/ThermalProtection.c   # MOD-006, ARCH-004
│   ├── motor-protection/src/StallDetector.c       # MOD-007, ARCH-004
│   ├── fault-manager/src/FaultManager.c           # MOD-008, ARCH-005
│   ├── child-lock/src/ChildLockPolicy.c           # MOD-009, ARCH-006
│   ├── lin-comm/src/LinCommAdapter.c              # MOD-010, ARCH-007
│   ├── power-mode/src/PowerVoltageManager.c       # MOD-011, ARCH-008
│   ├── motor-hal/src/MotorHallHal.c               # MOD-012, ARCH-009
│   ├── motor-hal/src/SwitchInputFilter.c          # MOD-013, ARCH-009
│   ├── safety-supervisor/src/SafetySupervisor.c   # MOD-014, ARCH-010
│   ├── nvm/src/NvmBlockStore.c                    # MOD-015, ARCH-011
│   ├── diag-service/src/DiagServiceRouter.c       # MOD-016, ARCH-012
│   └── runtime/src/RuntimePlatform.c              # MOD-017, ARCH-013
└── config/                                        # Planned AUTOSAR/calibration configuration

tests/                                             # Planned test tree (not present at authoring)
├── unit/                                           # UTP/UTS C tests (25 UTP / 63 UTS)
├── integration/                                    # ITP/ITS SIL/HIL tests (20 ITP / 27 ITS)
├── system/                                         # STP/STS HIL tests (20 STP / 36 STS)
└── acceptance/                                     # ATP/SCN bench tests (38 ATP / 41 SCN)
```

**Structure Decision**: Single embedded product structure. Documentation lives under `specs/003-anti-pinch-window/` and the implementation is allocated to the planned door-module ECU tree (`ecus/door-module/swcs/<swc>/src/`) with four test levels mirroring the V-Model. Per the repository's Wave C ground rules, this feature package owns only `specs/003-anti-pinch-window/**`; the `ecus/door-module/` and `book/` handbook pages, and any source/test implementation, are owned by separate agents or later implementation phases and were not modified here. At validation time the handbook pages [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [ecus/door-module/README.md](../../ecus/door-module/README.md), [architecture.md](../../ecus/door-module/architecture.md), and [SWC-DDM-WIN.md](../../ecus/door-module/swcs/SWC-DDM-WIN.md) exist (checked with `Test-Path`), while all source and test paths under `ecus/door-module/swcs/<swc>/src/` and `tests/` remain planned implementation targets.

## Complexity Tracking

No constitution violations or unresolved complexity deviations. The architecture uses one cross-cutting runtime platform module (`ARCH-013` / `MOD-017`) by design for shared OS scheduling, watchdog service, and CRC-16 routines; this is justified in `architecture-design.md` and does not add a new system requirement. The `[CROSS-CUTTING]` declaration is permitted by the architecture template and is tracked in the coverage summaries.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | Not applicable | Not applicable |

## V-Model Trace Summary

| Level | Artifact (left) | Verification artifact (right) | Counts | Coverage |
|-------|-----------------|-------------------------------|--------|----------|
| Acceptance (L1) | `v-model/requirements.md` | `v-model/acceptance-plan.md` | 28 REQ / 38 ATP / 41 SCN | REQ to ATP 28/28 (100%); ATP to SCN 38/38 (100%) |
| System (L2) | `v-model/system-design.md` | `v-model/system-test.md` | 11 SYS / 20 STP / 36 STS | REQ to SYS 28/28 (100%); SYS to STP 11/11 (100%); STP to STS 20/20 (100%) |
| Architecture (L3) | `v-model/architecture-design.md` | `v-model/integration-test.md` | 13 ARCH (1 cross-cutting) / 20 ITP / 27 ITS | SYS to ARCH 11/11 (100%); ARCH to ITP 13/13 (100%); ITP to ITS 20/20 (100%) |
| Module (L4) | `v-model/module-design.md` | `v-model/unit-test.md` | 17 MOD / 25 UTP / 63 UTS | ARCH to MOD 13/13 (100%); MOD to UTP 17/17 (100%); UTP to UTS 25/25 (100%) |
| Hazards | `v-model/hazard-analysis.md` | Mitigations in requirements/design | 17 HAZ | SYS to HAZ 11/11 (100%); HAZ mitigation references 17/17 valid |

Traceability matrix: [v-model/traceability-matrix.md](./v-model/traceability-matrix.md), generated by deterministic `build-matrix.ps1` (with a manually added status header block; see final report). All IDs and counts in this table are derived from the artifact files and must be re-validated after any edit.

## Phase 0 Research and Resolved Decisions

- **Sensing concept**: Hall-sensor speed change plus motor-current ripple analysis *(illustrative; vendor/academic practice referenced in `PP-BODY-003`)*; decision thresholds are temperature/voltage compensated and clamped to a regulatory-validated upper bound.
- **Normalization strategy**: learned end stops and calibration stored in NVM with validity flag, CRC-16, and redundant copies; auto-up disabled whenever invalid, lost after brownout/battery disconnect, or corrupted (`REQ-006`, `REQ-CN-004`, PP-BODY-003).
- **Safe state**: motor de-energized (H-bridge outputs inactive) and automatic closing inhibited; critical faults `HAZ-001..017` map to `DEGRADED` or `FAULT`.
- **Communication**: LIN 2.2A responder to BCM with timeout safe stop after 300 ms *(illustrative)*; UDSonLIN for diagnostics with security access for calibration/routine/actuator services.
- **Child lock**: fails locked on stale/invalid child-lock input; rear local switches ignored while locked; front and authorized global close remain with anti-pinch active.
- **FFI**: ASIL B supervision chain isolated from QM convenience functions via MPU partitions, timing monitoring, and independent watchdog (`ARCH-010`, `ARCH-013`, `MOD-014`, `MOD-017`).
- **Open external decisions**: final ASIL/HARA confirmation, regulatory homologation test plan and exact rod locations/procedures, OEM calibration values, LIN schedule/DID/DTC table, and supplier hardware selection. These are marked *(illustrative)* or listed as assumptions in the V-Model artifacts.

## Phase 1 Design Outputs

- `v-model/requirements.md`: 28 requirements with rationale, priority, verification method, upstream trace narrative, assumptions, dependencies, glossary.
- `v-model/acceptance-plan.md`: 38 ATP and 41 SCN in BDD Given/When/Then form.
- `v-model/system-design.md`: 11 system components, operational states with Mermaid state machine, dependency block diagram, interface and data design, FFI and restricted complexity.
- `v-model/architecture-design.md`: 13 architecture modules, logical block diagram, obstruction-reversal and LIN-timeout sequence diagrams, 13 API contract tables, four data-flow chains, safety decomposition, defensive programming, temporal constraints.
- `v-model/module-design.md`: 17 module designs with pseudocode, 13 state machines and 4 stateless bypasses, data structures, error handling, complexity/memory tables.
- `v-model/hazard-analysis.md`: 17 hazards with severity/likelihood/risk matrix, mitigations, residual risk, distributions.
- `v-model/acceptance-plan.md`, `system-test.md`, `integration-test.md`, `unit-test.md`: paired verification plans at all four levels.
- `v-model/traceability-matrix.md`: deterministic matrix output with `**Status**: Approved` header added.

## Verification Strategy

1. **Unit tests (TDD)**: write C unit tests first for each `UTP/UTS`, confirm they fail, then implement each `MOD` and pass unit tests with statement/branch coverage evidence; verify state transitions and boundary values.
2. **Integration tests**: run `ITP/ITS` on SIL and target/HIL with mocked NVM, LIN master simulator, fault-injectable sensor/driver boundaries.
3. **System tests**: run `STP/STS` on the door-module HIL bench (motor rig, programmable supply, LIN analyzer, fault panel).
4. **Acceptance and regulatory**: run `ATP/SCN` on bench and vehicle; run FMVSS No. 118 / UNECE R21 obstacle tests at required rod locations and environmental/voltage corners with homologation sign-off.
5. **Hazard verification**: execute one `Verify mitigation for HAZ-NNN` task per hazard row in `tasks.md` with trace to the relevant verification artifacts.
6. **Artifact gates**: run Mermaid validation (`node scripts/validate-mermaid.mjs`), V-Model inner validators (`validate-artifact-status`, `validate-requirement-coverage`, `validate-system-coverage`, `validate-architecture-coverage`, `validate-module-coverage`, `validate-hazard-coverage`), task/plan schema checks (`validate-core-schema.ps1`), and `build-matrix.ps1` to regenerate `traceability-matrix.md`.

## Risks and Open Questions

- **ASIL B illustrative**: must be confirmed by the door-module HARA; if the ASIL changes, re-check FFI allocation and coverage targets.
- **Regulatory thresholds/procedures**: 100 N is a regulatory threshold, but design margins, rod locations, warm/cold conditions, and UNECE R21 vs FMVSS No. 118 differences must be confirmed with homologation; the numeric design values here are illustrative.
- **Upstream mapping**: [window-control.md](../../book/02-domains/body/03-functions/window-control.md) and the [ecus/door-module/](../../ecus/door-module/README.md) handbook pages were present at validation time. Upstream `REQ-BODY-WIN-001..010` / `SCN-BODY-WIN-001..005` mapping is recorded in `spec.md` and `v-model/requirements.md`; upstream `REQ-BODY-WIN-002` uses an illustrative 100 ms detection / 300 ms release-travel budget while this package targets 50 ms internally, and `REQ-BODY-WIN-004` (ventilation/partial-open) is out of scope. Re-check downstream `REQ-DDM-WIN-*` IDs in `ecus/door-module/swcs/SWC-DDM-WIN.md` during implementation to keep feature IDs and SWC requirements aligned.
- **Tooling limitation**: Windows PowerShell 5.1 execution of some vendored V-Model scripts may fail on UTF-8/no-BOM encoding or PowerShell 7 syntax; any compatibility workaround used during validation is reported honestly and no `.specify/` files were modified.
- **Implementation not started**: all source and test paths are planned; unit/integration/system/acceptance execution evidence remains future work.
