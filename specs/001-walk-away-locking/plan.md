# Implementation Plan: Walk-Away Locking

**Branch**: `001-walk-away-locking` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Note**: This plan is synthesized from the V-Model artifact set with Spec Kit plan template headings preserved for schema compatibility.

## Summary

Walk-away locking is a body-domain access and security feature derived from stakeholder need `StR-BODY-ACCESS-003`, body requirement `REQ-BODY-DOOR-014` and body scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`. The BCM (SWC `SWC-BCM-DOOR`) and the door modules (SWC `SWC-DDM-LOCK`) lock all doors within 2 s after all key fobs leave the interior detection zone and all doors are closed. The feature package comprises 30 requirements, an acceptance plan, a ten-component system design with system tests, a ten-module architecture with integration tests, thirteen module designs (one external adapter) with unit tests, an 18-entry hazard FMEA, and a generated traceability matrix. The technical approach uses an AUTOSAR Classic Platform BCM as LIN master for the door modules and CAN FD peer of the keyless interface, with authenticated challenge-response fob ranging, debounced boundary handling, door-ajar and occupant inhibition, per-door latch-switch feedback with single retry, UDS/LIN diagnostics, CRC-protected calibration, and a tamper-evident security event log. This repository currently holds the specification and verification package; planned C source locations are under `ecus/bcm/swcs/door/src/` and `ecus/door-module/swcs/lock/src/`.

## Technical Context

**Language/Version**: C (C99, MISRA C:2012 aligned, engineering assumption) for the planned AUTOSAR Classic BCM and door-module SWCs; specification and V-Model artifacts are Markdown in this repository.

**Primary Dependencies**: AUTOSAR Classic Platform (RTE, COM, DCM, DEM, NvM, OS), LIN 2.2A master/slave stack, CAN FD stack, ISO 14229-1 UDS diagnostic stack, keyless entry/ranging subsystem providing authenticated fob localization, exterior lighting confirmation service, vehicle power-mode service ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/); [LIN Consortium](https://www.lin-cia.org/); [ISO 14229-1](https://www.iso.org/standard/72439.html), accessed 2026-12-25).

**Storage**: BCM non-volatile memory for calibration (CRC-32 protected) and DTC event memory; non-volatile tamper-evident security event log (at least 32 entries, illustrative); volatile in-memory state, timer and feedback tables.

**Testing**: Host-compiled unit tests with mocked dependencies (SIL), module-boundary integration tests (SIL/HIL), system tests on a BCM HIL bench with LIN door-module simulation and CAN restbus, acceptance tests on HIL and vehicle including key-fob range tests. V-Model test plans are in `v-model/acceptance-plan.md`, `system-test.md`, `integration-test.md` and `unit-test.md`.

**Target Platform**: BCM hosting SWC `SWC-BCM-DOOR` and up to four door modules hosting SWC `SWC-DDM-LOCK`; planned ECU folders `ecus/bcm/` and `ecus/door-module/`.

**Project Type**: Embedded automotive feature specification package (Spec Kit plus spec-kit-v-model) with planned C implementation; no executable source baseline exists in this repository yet.

**Performance Goals**: All doors report LOCKED within 2 s of the last fob exit at the 100th percentile; decision budget 500 ms or less and actuation budget 1.5 s or less (illustrative); wake evaluation within 100 ms (illustrative); sleep entry within 500 ms (illustrative).

**Constraints**: ASIL QM per Task.md and ISO 26262-6 quality process; independent mechanical unlock path; no dynamic memory allocation after initialization; 20 ms cyclic task with 5 ms or less WCET (illustrative); supply range 9 V to 16 V and temperature range -40 degC to +85 degC (illustrative engineering assumptions); OEM EMC plan aligned with ISO 11452-2 and ISO 7637-2 (engineering assumption); ISO/SAE 21434 TARA and UNECE R155 CSMS scope.

**Scale/Scope**: 30 requirements (15 functional, 6 non-functional, 5 interface, 4 constraint), 10 system components, 10 architecture modules, 13 module designs (1 external), 20 system test cases, 19 integration test cases, 18 unit test cases, 18 hazards, 1 BCM and up to 4 door modules.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate Result | Evidence |
|-----------|-------------|----------|
| I. Evidence Before Assertion | PASS | Every numeric limit, timeout and DTC identifier is marked illustrative or engineering assumption; standards link to public URLs accessed 2026-12-25. |
| II. Safety and Security by Design | PASS | ASIL QM allocation recorded with independent mechanical unlock; mis-lock prevention, fob timeout and latch fault handling; ISO/SAE 21434 and UNECE R155 requirements and security event log. |
| III. Traceability and V-Model Pairing | PASS | Paired artifacts cover REQ to ATP/SCN, SYS to STP/STS, ARCH to ITP/ITS, MOD to UTP/UTS; hazard mitigations reference REQ and SYS; traceability matrix is built by deterministic script. |
| IV. Domain-First, ECU-Aware Decomposition | PASS | Feature derived from upstream `REQ-BODY-DOOR-014` and `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022`; allocation to SWC-BCM-DOOR and SWC-DDM-LOCK with planned ECU paths. |
| V. GitHub-Renderable Diagrams | PASS | State machine, block and sequence diagrams use GitHub-safe Mermaid and are validated with `scripts/validate-mermaid.mjs`. |
| VI. Small Steps, Reviewable Contributions | PASS | Only files under `specs/001-walk-away-locking/` are authored; nothing is committed; validators run individually with Windows PowerShell 5.1. |

**GATE: PASS** - no constitution violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-walk-away-locking/
├── spec.md
├── plan.md
├── tasks.md
└── v-model/
    ├── requirements.md
    ├── acceptance-plan.md
    ├── system-design.md
    ├── system-test.md
    ├── hazard-analysis.md
    ├── architecture-design.md
    ├── integration-test.md
    ├── module-design.md
    ├── unit-test.md
    └── traceability-matrix.md
```

### Source Code (repository root)

```text
ecus/bcm/swcs/door/src/                 # planned: SWC-BCM-DOOR application modules
├── walkaway_state_machine.c            # MOD-001
├── fob_zone_filter.c                   # MOD-002
├── fob_consensus.c                     # MOD-003
├── lock_arbiter.c                      # MOD-004
├── fault_dtc_manager.c                 # MOD-007
├── uds_lin_adapter_config.c            # MOD-008 (external adapter config)
├── secure_ranging_verifier.c           # MOD-009
├── calibration_store.c                 # MOD-010
├── power_mode_handler.c                # MOD-011
├── platform_runtime_wrapper.c          # MOD-012
└── security_event_logger.c             # MOD-013

ecus/bcm/swcs/door/tests/               # planned: unit, integration and system test harnesses
├── unit/
├── integration/
└── system/

ecus/door-module/swcs/lock/src/         # planned: SWC-DDM-LOCK application modules
├── lock_actuator_sequencer.c           # MOD-005
└── latch_debounce.c                    # MOD-006

ecus/door-module/swcs/lock/tests/       # planned: unit and integration test harnesses
├── unit/
└── integration/
```

**Structure Decision**: The feature is a documentation and verification package under `specs/001-walk-away-locking/` following the Spec Kit plus spec-kit-v-model layout. Planned implementation source files are allocated to `ecus/bcm/swcs/door/src/` (SWC-BCM-DOOR) and `ecus/door-module/swcs/lock/src/` (SWC-DDM-LOCK); those ECU folders are owned by the ECU-layer workstream and currently contain documentation context pages (for example [SWC-BCM-DOOR](../../ecus/bcm/swcs/SWC-BCM-DOOR.md) and [SWC-DDM-LOCK](../../ecus/door-module/swcs/SWC-DDM-LOCK.md)) but no implementation source files, so the paths above are planned locations rather than existing code. Related body pages that exist are [door-control.md](../../book/02-domains/body/03-functions/door-control.md) and the [door and access deep dive](../../book/02-domains/body/deep-dives/door-and-access.md); the access-and-security function page remains planned at `book/02-domains/body/03-functions/access-and-security.md`.

## Complexity Tracking

No Constitution Check violations. No complexity exceptions are required.

## V-Model Trace Summary

| Level | Design Artifact | Verification Artifact | Counts | Coverage |
|-------|-----------------|-----------------------|--------|----------|
| L1 Acceptance | `v-model/requirements.md` | `v-model/acceptance-plan.md` | 30 REQ, 30 ATP, 60 SCN | REQ to ATP 100%, ATP to SCN 100% |
| L2 System | `v-model/system-design.md` | `v-model/system-test.md` | 10 SYS, 20 STP, 37 STS | REQ to SYS 100%, SYS to STP 100% |
| L3 Architecture | `v-model/architecture-design.md` | `v-model/integration-test.md` | 10 ARCH, 19 ITP, 30 ITS | SYS to ARCH 100%, ARCH to ITP 100% |
| L4 Module | `v-model/module-design.md` | `v-model/unit-test.md` | 13 MOD (1 external), 18 UTP, 59 UTS | ARCH to MOD 100%, MOD to UTP 100% |
| Hazards | `v-model/hazard-analysis.md` | mitigation refs in requirements and design | 18 HAZ | SYS to HAZ 100%, HAZ mitigation refs 100% |

Generated matrix: [v-model/traceability-matrix.md](./v-model/traceability-matrix.md). Task breakdown: [tasks.md](./tasks.md).
