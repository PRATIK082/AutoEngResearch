# ECU-BODY-DDM: Requirements Traceability

**ECU:** [ECU-BODY-DDM](README.md) | **Status:** Draft (2026-12-25, Wave C baseline) | **Companion documents:** [architecture.md](architecture.md), [working-concept.md](working-concept.md), [SWC-DDM-LOCK](swcs/SWC-DDM-LOCK.md), [SWC-DDM-WIN](swcs/SWC-DDM-WIN.md), [SWC-DDM-MIR](swcs/SWC-DDM-MIR.md), [SWC-DDM-DIAG](swcs/SWC-DDM-DIAG.md)

## 1. Traceability Model and ID Conventions

This page traces every door-module SWC requirement (`REQ-DDM-LOCK-NNN`, `REQ-DDM-WIN-NNN`, `REQ-DDM-MIR-NNN`, `REQ-DDM-DIAG-NNN`) to its upstream body-domain requirement (`REQ-BODY-*`), body-domain scenario (`SCN-BODY-*`), SWC use case (`UC-DDM-*`), SWC scenario (`SCN-DDM-*`) and planned verification test. It follows the playbook rule that every ECU page references at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario.

- **Upstream sources:** `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010` / `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010` are defined in [door-control.md](../../book/02-domains/body/03-functions/door-control.md), `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` / `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` in [window-control.md](../../book/02-domains/body/03-functions/window-control.md), and `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` / `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` in [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md). `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` / `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030` (and `REQ-BODY-ACC-*`) are owned by [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md); `REQ-BODY-DOOR-014` and its scenarios match the canonical record in the requirements catalogue and the walk-away locking feature spec. Titles and scenario mappings below are aligned to the pages available at finalization.
- **Canonical chain:** `StR-BODY-ACCESS-003` -> `REQ-BODY-DOOR-014` (walk-away locking, ASIL QM) -> `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` -> `REQ-DDM-LOCK-011` to `REQ-DDM-LOCK-013` -> `SCN-DDM-LOCK-006` / `SCN-DDM-LOCK-008` and `SCN-DDM-LOCK-007` -> `ITP-DDM-LOCK-003`, `HIL-DDM-LOCK-006`, `VEH-DDM-LOCK-001`. The BCM side of this chain is owned by the BCM pages and `specs/001-walk-away-locking`.
- **Requirement type coverage:** functional, performance, safety (ASIL A/B illustrative), security (diag access, secure boot), diagnostics (DTC/UDS), configuration (variant coding), interface and environmental requirements are distributed across the four SWCs; environmental/EMC requirements are inherited from `REQ-BODY-SYS-006` to `REQ-BODY-SYS-011` and budgeted in [working-concept.md](working-concept.md).
- **Status:** all SWC requirements are `Draft` in this Wave C baseline; verification tests listed are planned (`UTP` unit test plan, `ITP` integration test plan, `HIL` hardware-in-the-loop test, `VEH` vehicle test, `COMP` regulatory compliance test, `SEC` security test). Tests are not yet executed.

## 2. SWC-DDM-LOCK Traceability

| SWC requirement | Title | Upstream body requirement(s) | Body scenario(s) | SWC scenario | Verification / test |
|---|---|---|---|---|---|
| REQ-DDM-LOCK-001 | Latch switch acquisition and debounce | `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010` | SCN-DDM-LOCK-001 | UTP-DDM-LOCK-001, HIL-DDM-LOCK-001 |
| REQ-DDM-LOCK-002 | Latch state classification and plausibility | `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-009` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010`, `SCN-BODY-DOOR-022` | SCN-DDM-LOCK-001, SCN-DDM-LOCK-009 | UTP-DDM-LOCK-001, HIL-DDM-LOCK-001 |
| REQ-DDM-LOCK-003 | Door and ajar state reporting | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-007`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010`, `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` | SCN-DDM-LOCK-001, SCN-DDM-LOCK-009 | ITP-DDM-LOCK-001, HIL-DDM-LOCK-001, HIL-DDM-LOCK-007 |
| REQ-DDM-LOCK-004 | Lock command validation | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-010`, `REQ-BODY-SYS-021` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-002`, `SCN-BODY-DOOR-010`, `SCN-BODY-DOOR-021` | SCN-DDM-LOCK-002, SCN-DDM-LOCK-009 | UTP-DDM-LOCK-002, ITP-DDM-LOCK-002, HIL-DDM-LOCK-002 |
| REQ-DDM-LOCK-005 | Lock actuation | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-002`, `SCN-BODY-DOOR-003` | SCN-DDM-LOCK-002, SCN-DDM-LOCK-006 | UTP-DDM-LOCK-002, HIL-DDM-LOCK-002, HIL-DDM-LOCK-006 |
| REQ-DDM-LOCK-006 | Unlock actuation | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-002`, `REQ-BODY-DOOR-009`, `REQ-BODY-DOOR-028` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-002`, `SCN-BODY-DOOR-003`, `SCN-BODY-DOOR-009` | SCN-DDM-LOCK-002, SCN-DDM-LOCK-005 | UTP-DDM-LOCK-002, HIL-DDM-LOCK-002, HIL-DDM-LOCK-005 |
| REQ-DDM-LOCK-007 | Lock actuator stall and overcurrent protection | `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-027` | `SCN-BODY-DOOR-006` (analogous actuator stall), `SCN-BODY-DOOR-009`, `SCN-BODY-SYS-027` | SCN-DDM-LOCK-007 | UTP-DDM-LOCK-003, HIL-DDM-LOCK-007 |
| REQ-DDM-LOCK-008 | Deadlock activation preconditions | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-009`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | SCN-DDM-LOCK-003, SCN-DDM-LOCK-008 | UTP-DDM-LOCK-003, HIL-DDM-LOCK-003 |
| REQ-DDM-LOCK-009 | Child lock enforcement | `REQ-BODY-DOOR-003` | `SCN-BODY-DOOR-004`, `SCN-BODY-DOOR-001` | SCN-DDM-LOCK-004 | UTP-DDM-LOCK-004, ITP-DDM-LOCK-004, VEH-DDM-LOCK-002 |
| REQ-DDM-LOCK-010 | Mechanical release detection and non-interference | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-009`, `StR-BODY-DOOR-005` | `SCN-BODY-DOOR-009`, `SCN-BODY-DOOR-010` | SCN-DDM-LOCK-005 | HIL-DDM-LOCK-005, VEH-DDM-LOCK-001 |
| REQ-DDM-LOCK-011 | Walk-away lock execution | `REQ-BODY-DOOR-014` (`StR-BODY-ACCESS-003`) | `SCN-BODY-DOOR-021` | SCN-DDM-LOCK-006 | ITP-DDM-LOCK-003, HIL-DDM-LOCK-006, VEH-DDM-LOCK-001 |
| REQ-DDM-LOCK-012 | Walk-away lock anti-lock-in veto | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-007` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | SCN-DDM-LOCK-008 | ITP-DDM-LOCK-003, HIL-DDM-LOCK-006 |
| REQ-DDM-LOCK-013 | Walk-away lock confirmation | `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | SCN-DDM-LOCK-006, SCN-DDM-LOCK-007 | ITP-DDM-LOCK-003, HIL-DDM-LOCK-006 |
| REQ-DDM-LOCK-014 | Communication loss safe reaction | `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-020`, `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-009`, `SCN-BODY-DOOR-010`, `SCN-BODY-SYS-020` | SCN-DDM-LOCK-009 | UTP-DDM-LOCK-005, HIL-DDM-LOCK-007 |
| REQ-DDM-LOCK-015 | Lock actuator electrical fault detection | `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-013` | `SCN-BODY-DOOR-006` (analogous), `SCN-BODY-SYS-013` | SCN-DDM-LOCK-007 | HIL-DDM-LOCK-007, DTC test through SWC-DDM-DIAG |
| REQ-DDM-LOCK-016 | Low-voltage and reset behaviour | `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | `SCN-BODY-DOOR-009`, `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007` | SCN-DDM-LOCK-010 | HIL-DDM-LOCK-008 |
| REQ-DDM-LOCK-017 | Sleep/wake lock state persistence | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-DOOR-001` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003` | SCN-DDM-LOCK-010 | HIL-DDM-LOCK-008, NVM corruption test |
| REQ-DDM-LOCK-018 | Unintended deadlock prevention | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-009`, `REQ-BODY-SYS-027` | `SCN-BODY-DOOR-001`, `SCN-BODY-DOOR-009`, `SCN-BODY-SYS-027` | SCN-DDM-LOCK-003, SCN-DDM-LOCK-008 | HIL-DDM-LOCK-003 |

## 3. SWC-DDM-WIN Traceability

| SWC requirement | Title | Upstream body requirement(s) | Body scenario(s) | SWC scenario | Verification / test |
|---|---|---|---|---|---|
| REQ-DDM-WIN-001 | Window command validation | `REQ-BODY-WIN-009`, `REQ-BODY-WIN-001`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-003`, `SCN-BODY-WIN-004`, `SCN-BODY-SYS-020` | SCN-DDM-WIN-001, SCN-DDM-WIN-011 | UTP-DDM-WIN-002, ITP-DDM-WIN-002, HIL-DDM-WIN-002 |
| REQ-DDM-WIN-002 | Manual hold-to-run operation | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-009` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-004` | SCN-DDM-WIN-001 | UTP-DDM-WIN-002, HIL-DDM-WIN-002 |
| REQ-DDM-WIN-003 | One-touch auto-down | `REQ-BODY-WIN-001` | `SCN-BODY-WIN-001` | SCN-DDM-WIN-002 | UTP-DDM-WIN-002, ITP-DDM-WIN-002 |
| REQ-DDM-WIN-004 | Auto-up arming conditions | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-010`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-005` | SCN-DDM-WIN-003 | UTP-DDM-WIN-001, ITP-DDM-WIN-001, HIL-DDM-WIN-003 |
| REQ-DDM-WIN-005 | Anti-pinch hazard detection | `REQ-BODY-WIN-002` (`StR-BODY-WIN-001`) | `SCN-BODY-WIN-002` | SCN-DDM-WIN-004, SCN-DDM-WIN-005 | UTP-DDM-WIN-001, HIL-DDM-WIN-004, COMP-DDM-WIN-001 |
| REQ-DDM-WIN-006 | Obstacle stop and reversal | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003` | `SCN-BODY-WIN-002` | SCN-DDM-WIN-004, SCN-DDM-WIN-012 | HIL-DDM-WIN-004, COMP-DDM-WIN-001 |
| REQ-DDM-WIN-007 | Pinch force limit | `REQ-BODY-WIN-002` | `SCN-BODY-WIN-002` | SCN-DDM-WIN-005 | COMP-DDM-WIN-001 |
| REQ-DDM-WIN-008 | Hall sensor plausibility monitoring | `REQ-BODY-WIN-007` | `SCN-BODY-WIN-004` | SCN-DDM-WIN-006 | UTP-DDM-WIN-001, HIL-DDM-WIN-006 |
| REQ-DDM-WIN-009 | Position tracking and end-stop learning | `REQ-BODY-WIN-010`, `REQ-BODY-WIN-001`, `REQ-BODY-SYS-013` | `SCN-BODY-WIN-005`, `SCN-BODY-WIN-001` | SCN-DDM-WIN-007 | UTP-DDM-WIN-003, HIL-DDM-WIN-007 |
| REQ-DDM-WIN-010 | Auto-up inhibit when position invalid | `REQ-BODY-WIN-010`, `REQ-BODY-WIN-002` | `SCN-BODY-WIN-005` | SCN-DDM-WIN-006, SCN-DDM-WIN-007 | UTP-DDM-WIN-003, HIL-DDM-WIN-007 |
| REQ-DDM-WIN-011 | Stall protection | `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007` | `SCN-BODY-WIN-005`, `SCN-BODY-WIN-004` | SCN-DDM-WIN-008 | HIL-DDM-WIN-008, thermal chamber test |
| REQ-DDM-WIN-012 | Thermal protection | `REQ-BODY-WIN-006`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-005`, `SCN-BODY-SYS-027` | SCN-DDM-WIN-008 | HIL-DDM-WIN-008, thermal chamber test |
| REQ-DDM-WIN-013 | Child lock / rear window inhibit | `REQ-BODY-WIN-005` (`StR-BODY-WIN-003`) | `SCN-BODY-WIN-003` | SCN-DDM-WIN-009 | ITP-DDM-WIN-004, VEH-DDM-WIN-002 |
| REQ-DDM-WIN-014 | Sleep and power-mode safe stop | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-WIN-010` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003`, `SCN-BODY-WIN-005` | SCN-DDM-WIN-010 | HIL-DDM-WIN-010 |
| REQ-DDM-WIN-015 | Low-voltage inhibit | `REQ-BODY-WIN-010`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | `SCN-BODY-WIN-005`, `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007` | SCN-DDM-WIN-010 | HIL-DDM-WIN-010, voltage sweep test |
| REQ-DDM-WIN-016 | Command timeout / lost communication | `REQ-BODY-WIN-009`, `REQ-BODY-SYS-020` | `SCN-BODY-WIN-004`, `SCN-BODY-SYS-020` | SCN-DDM-WIN-011 | HIL-DDM-WIN-011 |
| REQ-DDM-WIN-017 | Motor drive electrical fault detection | `REQ-BODY-WIN-007`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-004`, `SCN-BODY-SYS-013`, `SCN-BODY-SYS-027` | SCN-DDM-WIN-006, SCN-DDM-WIN-008 | HIL-DDM-WIN-006, DTC test |
| REQ-DDM-WIN-018 | Anti-pinch degraded mode | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-004`, `SCN-BODY-SYS-027` | SCN-DDM-WIN-006 | HIL-DDM-WIN-006, regulatory review |
| REQ-DDM-WIN-019 | Global and comfort close with anti-pinch | `REQ-BODY-WIN-003`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-001` | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` | SCN-DDM-WIN-012 | ITP-DDM-WIN-003, HIL-DDM-WIN-012 |
| REQ-DDM-WIN-020 | Anti-pinch self-test at init and wake | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-BODY-SYS-021` | `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` | SCN-DDM-WIN-003, SCN-DDM-WIN-006 | UTP-DDM-WIN-001, HIL-DDM-WIN-003 |
| REQ-DDM-WIN-021 | Pinch zone and blanking windows | `REQ-BODY-WIN-002` (FMVSS No. 118 S5.1/S5.2; UNECE R21 5.8.3.1.1 to 5.8.3.1.3) | `SCN-BODY-WIN-002` | SCN-DDM-WIN-004, SCN-DDM-WIN-005 | COMP-DDM-WIN-001, calibration review |
| REQ-DDM-WIN-022 | Command arbitration and priority | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-003`, `REQ-BODY-WIN-009` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-003` | SCN-DDM-WIN-001, SCN-DDM-WIN-012 | UTP-DDM-WIN-002, HIL-DDM-WIN-002 |
| REQ-DDM-WIN-023 | Ventilation and partial-open position | `REQ-BODY-WIN-004` | `SCN-BODY-WIN-001` | SCN-DDM-WIN-013 | UTP-DDM-WIN-002, HIL-DDM-WIN-002, VEH-DDM-WIN-001 |

## 4. SWC-DDM-MIR Traceability

| SWC requirement | Title | Upstream body requirement(s) | Body scenario(s) | SWC scenario | Verification / test |
|---|---|---|---|---|---|
| REQ-DDM-MIR-001 | Mirror command validation | `REQ-BODY-MIR-009`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005`, `SCN-BODY-SYS-020` | SCN-DDM-MIR-001, SCN-DDM-MIR-007 | UTP-DDM-MIR-001, ITP-DDM-MIR-001, HIL-DDM-MIR-007 |
| REQ-DDM-MIR-002 | Mirror X/Y adjustment | `REQ-BODY-MIR-001` | `SCN-BODY-MIR-001` | SCN-DDM-MIR-001 | UTP-DDM-MIR-001, HIL-DDM-MIR-001, VEH-DDM-MIR-001 |
| REQ-DDM-MIR-003 | Mirror position feedback | `REQ-BODY-MIR-001`, `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007` | `SCN-BODY-MIR-001`, `SCN-BODY-MIR-005` | SCN-DDM-MIR-001, SCN-DDM-MIR-006, SCN-DDM-MIR-008 | ITP-DDM-MIR-001, HIL-DDM-MIR-006 |
| REQ-DDM-MIR-004 | Manual fold and unfold | `REQ-BODY-MIR-002` (`StR-BODY-MIR-002`) | `SCN-BODY-MIR-002`, `SCN-BODY-MIR-003` | SCN-DDM-MIR-002 | UTP-DDM-MIR-002, HIL-DDM-MIR-002 |
| REQ-DDM-MIR-005 | Auto-fold on lock | `REQ-BODY-MIR-002`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` (lock state), `REQ-BODY-DOOR-014` | `SCN-BODY-MIR-002`, `SCN-BODY-DOOR-021` | SCN-DDM-MIR-003 | ITP-DDM-MIR-002, HIL-DDM-MIR-003, VEH-DDM-MIR-001 |
| REQ-DDM-MIR-006 | Auto-unfold on unlock | `REQ-BODY-MIR-002` | `SCN-BODY-MIR-002` | SCN-DDM-MIR-003 | ITP-DDM-MIR-002, HIL-DDM-MIR-003 |
| REQ-DDM-MIR-007 | Mirror heater activation and timed shutoff | `REQ-BODY-MIR-004` (`StR-BODY-MIR-003`) | `SCN-BODY-MIR-004` | SCN-DDM-MIR-004 | ITP-DDM-MIR-003, HIL-DDM-MIR-004, cold-chamber test |
| REQ-DDM-MIR-008 | Heater load and thermal protection | `REQ-BODY-MIR-004`, `REQ-BODY-MIR-009`, `REQ-BODY-SYS-027` | `SCN-BODY-MIR-004`, `SCN-BODY-SYS-027` | SCN-DDM-MIR-004 | HIL-DDM-MIR-004, thermal chamber test, DTC test |
| REQ-DDM-MIR-009 | Adjust and fold motor stall protection | `REQ-BODY-MIR-002`, `REQ-BODY-MIR-003`, `REQ-BODY-MIR-009`, `REQ-BODY-SYS-027` | `SCN-BODY-MIR-002`, `SCN-BODY-MIR-003`, `SCN-BODY-SYS-027` | SCN-DDM-MIR-002, SCN-DDM-MIR-005 | UTP-DDM-MIR-002, HIL-DDM-MIR-005 |
| REQ-DDM-MIR-010 | Fail-safe mirror position | `REQ-BODY-MIR-001`, `REQ-BODY-MIR-009` | `SCN-BODY-MIR-001`, `SCN-BODY-MIR-003`, `SCN-BODY-MIR-005` | SCN-DDM-MIR-006 | ITP-DDM-MIR-005, HIL-DDM-MIR-006 |
| REQ-DDM-MIR-011 | Mirror motor open and short detection | `REQ-BODY-MIR-009`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-027` | `SCN-BODY-MIR-003`, `SCN-BODY-MIR-005`, `SCN-BODY-SYS-013`, `SCN-BODY-SYS-027` | SCN-DDM-MIR-006 | HIL-DDM-MIR-006, DTC readout test |
| REQ-DDM-MIR-012 | Communication loss reaction | `REQ-BODY-MIR-009`, `REQ-BODY-SYS-020` | `SCN-BODY-MIR-003`, `SCN-BODY-SYS-020` | SCN-DDM-MIR-007 | HIL-DDM-MIR-007 |
| REQ-DDM-MIR-013 | Low-voltage and power-mode behaviour | `REQ-BODY-MIR-009`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007` | `SCN-BODY-MIR-003`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007` | SCN-DDM-MIR-007 | HIL-DDM-MIR-007, voltage sweep test |
| REQ-DDM-MIR-014 | Memory recall and reverse kerb view | `REQ-BODY-MIR-006`, `REQ-BODY-MIR-007` (`StR-BODY-MIR-004`) | `SCN-BODY-MIR-005` | SCN-DDM-MIR-008 | ITP-DDM-MIR-004, HIL-DDM-MIR-008 |
| REQ-DDM-MIR-015 | Fold state persistence | `REQ-BODY-MIR-006`, `REQ-BODY-MIR-009`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003` | `SCN-BODY-MIR-003`, `SCN-BODY-MIR-005`, `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003` | SCN-DDM-MIR-007 | HIL-DDM-MIR-007, NVM corruption test |

## 5. SWC-DDM-DIAG Traceability

| SWC requirement | Title | Upstream body requirement(s) | Body scenario(s) | SWC scenario | Verification / test |
|---|---|---|---|---|---|
| REQ-DDM-DIAG-001 | UDS session management | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-015` | SCN-DDM-DIAG-001 | UTP-DDM-DIAG-001, ITP-DDM-DIAG-001, HIL-DDM-DIAG-001 |
| REQ-DDM-DIAG-002 | UDS transport over LIN via gateway | `REQ-BODY-SYS-012` | `SCN-BODY-SYS-012` | SCN-DDM-DIAG-001 | ITP-DDM-DIAG-001, HIL-DDM-DIAG-001 |
| REQ-DDM-DIAG-003 | TesterPresent and S3 timeout | `REQ-BODY-SYS-015` | `SCN-BODY-SYS-015` | SCN-DDM-DIAG-001 | HIL-DDM-DIAG-001, UDS timing test |
| REQ-DDM-DIAG-004 | ReadDataByIdentifier | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-029` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-029` | SCN-DDM-DIAG-002 | UTP-DDM-DIAG-002, HIL-DDM-DIAG-002 |
| REQ-DDM-DIAG-005 | ReadDTCInformation | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` | SCN-DDM-DIAG-003 | HIL-DDM-DIAG-003 |
| REQ-DDM-DIAG-006 | ClearDiagnosticInformation | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014` | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-014` | SCN-DDM-DIAG-003, SCN-DDM-DIAG-005 | HIL-DDM-DIAG-003, HIL-DDM-DIAG-005 |
| REQ-DDM-DIAG-007 | DTC storage and snapshot integrity | `REQ-BODY-SYS-013` | `SCN-BODY-SYS-013` | SCN-DDM-DIAG-003, SCN-DDM-DIAG-011 | ITP-DDM-DIAG-002, HIL-DDM-DIAG-003, HIL-DDM-DIAG-011 |
| REQ-DDM-DIAG-008 | DTC aging and healing | `REQ-BODY-SYS-013` | `SCN-BODY-SYS-013` | SCN-DDM-DIAG-004 | UTP-DDM-DIAG-002, HIL-DDM-DIAG-004 |
| REQ-DDM-DIAG-009 | SecurityAccess for protected services | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-016`, `SCN-BODY-SYS-018` | SCN-DDM-DIAG-005 | ITP-DDM-DIAG-003, SEC-DDM-DIAG-001 |
| REQ-DDM-DIAG-010 | Security attempt counter and lockout | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-016` | SCN-DDM-DIAG-005 | ITP-DDM-DIAG-003, SEC-DDM-DIAG-001 |
| REQ-DDM-DIAG-011 | Variant coding write | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-014` | `SCN-BODY-SYS-029`, `SCN-BODY-SYS-014` | SCN-DDM-DIAG-006 | HIL-DDM-DIAG-006, power-loss test |
| REQ-DDM-DIAG-012 | RoutineControl framework | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-014` | SCN-DDM-DIAG-007 | UTP-DDM-DIAG-003, HIL-DDM-DIAG-007 |
| REQ-DDM-DIAG-013 | Actuator test routines | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-027` | SCN-DDM-DIAG-007 | HIL-DDM-DIAG-007, safety review |
| REQ-DDM-DIAG-014 | Production EOL routine sequence | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-029` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-029` | SCN-DDM-DIAG-008 | HIL-DDM-DIAG-008, pilot production test |
| REQ-DDM-DIAG-015 | Motor open/short fault monitoring | `REQ-BODY-SYS-013` | `SCN-BODY-SYS-013` | SCN-DDM-DIAG-009 | ITP-DDM-DIAG-002, HIL-DDM-DIAG-009 |
| REQ-DDM-DIAG-016 | Hall and position sensor fault monitoring | `REQ-BODY-SYS-013`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007` | `SCN-BODY-SYS-013`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004` | SCN-DDM-DIAG-009 | HIL-DDM-DIAG-009 |
| REQ-DDM-DIAG-017 | Lost communication DTC (U0140-type) | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-013` | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-013` | SCN-DDM-DIAG-010 | ITP-DDM-DIAG-004, HIL-DDM-DIAG-010 |
| REQ-DDM-DIAG-018 | Diagnostic response timing over LIN | `REQ-BODY-SYS-015` | `SCN-BODY-SYS-015` | SCN-DDM-DIAG-001 | HIL-DDM-DIAG-001, UDS timing test |
| REQ-DDM-DIAG-019 | ECUReset and NVM flush | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` | SCN-DDM-DIAG-011 | HIL-DDM-DIAG-011 |
| REQ-DDM-DIAG-020 | Internal self-test and internal fault DTC | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-018`, `SCN-BODY-SYS-027` | SCN-DDM-DIAG-012 | UTP-DDM-DIAG-004, HIL-DDM-DIAG-012 |

## 6. Body Requirement Coverage Summary

| Body requirement | Title | Covered by | Coverage status / notes |
|---|---|---|---|
| `REQ-BODY-DOOR-001` | Central locking execution and feedback | REQ-DDM-LOCK-004, -005, -006, -010, -017, -018 | Covered; lock state reported within 20 to 40 ms of actuation completion (within the 300 ms illustrative target) |
| `REQ-BODY-DOOR-002` | Remote and passive keyless lock/unlock | REQ-DDM-LOCK-004, -005, -006 | DDM executes after BCM authentication; auth/localisation owned by BCM |
| `REQ-BODY-DOOR-003` | Rear child lock | REQ-DDM-LOCK-009 | Covered on rear variants; interior release blocked, exterior handle still opens when unlocked |
| `REQ-BODY-DOOR-004` | Soft-close cinching | - | Not allocated to this `ECU-BODY-DDM` baseline (no cinch motor); open whether a soft-close variant is required (README section 9) |
| `REQ-BODY-DOOR-005` | Power sliding door permission and inhibit | - | Not allocated (PSD controller is a separate ECU) |
| `REQ-BODY-DOOR-006` | Power sliding door obstacle detection and reversal | - | Not allocated (PSD controller is a separate ECU) |
| `REQ-BODY-DOOR-007` | Door-ajar detection and warning | REQ-DDM-LOCK-001, -002, -003, -012; REQ-DDM-DIAG-015 | DDM detects, debounces and reports; BCM drives telltale within 200 ms illustrative |
| `REQ-BODY-DOOR-008` | Latch, child-lock and cinch diagnostics | REQ-DDM-LOCK-001, -002, -007, -015; REQ-DDM-DIAG-015 | Covered; latch plausibility and motor faults mapped to DTC candidates (`B1A11-62`, `B1A10`, `B1A00` illustrative) |
| `REQ-BODY-DOOR-009` | Safe state on actuator, supply or communication fault | REQ-DDM-LOCK-002, -006, -007, -014, -015, -016, -018; REQ-DDM-WIN-017, -018; REQ-DDM-MIR-009, -011 | Covered; CAN FD 200 ms timeout and LIN 100 ms DDM timeout alignment open item |
| `REQ-BODY-DOOR-010` | Security of door commands and diagnostics | REQ-DDM-LOCK-004; REQ-DDM-DIAG-009, -010 | DDM validates E2E on LIN and gates diagnostics; command authentication owned by BCM |
| `REQ-BODY-DOOR-014` | Walk-away locking | REQ-DDM-LOCK-004, -008, -011, -012, -013, -014 | Covered: local execution, anti-lock-in veto, confirmation and timeout; BCM owns fob detection and policy |
| `REQ-BODY-DOOR-015` | Walk-away inhibit and lock-in prevention | REQ-DDM-LOCK-012, -013 | DDM contributes the local latch/handle veto and never reports LOCKED unless fully latched; BCM owns fob-in-cabin and occupancy inhibit |
| `REQ-BODY-DOOR-019` | Lock and unlock confirmation feedback | REQ-DDM-LOCK-003, -013 | DDM reports latch and lock state; BCM issues feedback only when every door reports latched and locked |
| `REQ-BODY-DOOR-020` | Fob-not-found and network-loss degradation | REQ-DDM-LOCK-014, REQ-DDM-DIAG-017 | DDM holds lock state and raises U0140-87 on LIN loss; BCM inhibits passive entry/walk-away (BCM-side 300 ms timeout) |
| `REQ-BODY-DOOR-023` | Child lock-out and independent interior release | REQ-DDM-LOCK-009, -010 | Child lock blocks interior electrical release; mechanical exterior/interior release path preserved when not deadlocked |
| `REQ-BODY-DOOR-025` | Access and security diagnostic events | REQ-DDM-LOCK-015; REQ-DDM-DIAG-005, -007, -017 | DDM stores actuator/latch/network DTCs with snapshots; BCM owns access/security event logging |
| `REQ-BODY-DOOR-028` | Crash unlock | REQ-DDM-LOCK-004, -005, -006, -016 | BCM requests unlock within 500 ms; DDM executes unlock via `DDM_LockCmd` when supply permits (low-voltage inhibit and crash-unlock priority to confirm with BCM) |
| `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` remaining IDs (011, 012, 013, 016, 017, 018, 021, 022, 024, 026, 027, 029, 030; `REQ-BODY-ACC-001` to `ACC-010`) | - | Not allocated to `ECU-BODY-DDM`: RKE authentication/rolling code, immobilizer, passive-entry localisation, panic alarm, access diagnostics/security event logging and digital-key/UWB functions are BCM/access-system functions |
| `REQ-BODY-WIN-001` | One-touch up and down | REQ-DDM-WIN-001, -002, -003, -022, -023 | Covered |
| `REQ-BODY-WIN-002` | Anti-pinch force limit and reversal | REQ-DDM-WIN-004, -005, -006, -007, -018, -019, -020, -021 | Covered; ASIL B per body page; FMVSS No. 118 / UNECE R21 compliance tests required |
| `REQ-BODY-WIN-003` | Global close with anti-pinch and authenticated request | REQ-DDM-WIN-016, -019, -004 | Covered; DDM executes global close under anti-pinch; authentication owned by BCM |
| `REQ-BODY-WIN-004` | Ventilation and partial-open position | REQ-DDM-WIN-023 | Covered (calibratable 20 to 50 mm target, illustrative) |
| `REQ-BODY-WIN-005` | Child lock (window lockout) | REQ-DDM-WIN-013 | Covered; driver master and anti-pinch unaffected |
| `REQ-BODY-WIN-006` | Thermal protection | REQ-DDM-WIN-011, -012 | Covered (I^2t model, derate/inhibit, DTC `B0E01` illustrative) |
| `REQ-BODY-WIN-007` | Hall and motor circuit fault reaction | REQ-DDM-WIN-008, -010, -017, -018 | Covered; stop within 50 ms design target (body page requires within 100 ms illustrative) |
| `REQ-BODY-WIN-008` | Diagnostics via UDS and DTC storage | REQ-DDM-WIN-017; REQ-DDM-DIAG-004, -005, -015, -016, -017 | Covered (DTCs `B0A10`, `B0C10`, `B0F01`, `B0B02`, `B0E01` illustrative) |
| `REQ-BODY-WIN-009` | LIN switch and CAN coordination | REQ-DDM-WIN-001, -016; REQ-DDM-DIAG-002; architecture section 4 | Covered; 300 ms LIN timeout aligned; local manual with local anti-pinch retained on timeout |
| `REQ-BODY-WIN-010` | Low-voltage behaviour and normalization | REQ-DDM-WIN-009, -010, -015 | Covered; 9 V inhibit, no motion after recovery until new request, normalization required if position invalid |
| `REQ-BODY-MIR-001` | Power mirror adjustment X/Y | REQ-DDM-MIR-001, -002, -003, -010 | Covered |
| `REQ-BODY-MIR-002` | Power fold and auto-fold | REQ-DDM-MIR-004, -005, -006, -009 | Covered; 10 s fold time, auto-fold on lock/unfold on unlock (variant-dependent door-open/close trigger noted as open item) |
| `REQ-BODY-MIR-003` | Fold jam and thermal protection | REQ-DDM-MIR-009, -011 | Covered; stop within 50 ms design target (body page 500 ms end-stop timeout illustrative), at most two retries |
| `REQ-BODY-MIR-004` | Heated mirror glass | REQ-DDM-MIR-007, -008 | Covered; only while rear-window defogger request active, 15 min max continuous on-time |
| `REQ-BODY-MIR-005` | Auto-dimming with reverse override | - | Not allocated to SWC-DDM-MIR (interior mirror / electrochromic controller) |
| `REQ-BODY-MIR-006` | Mirror memory store and recall | REQ-DDM-MIR-003, -014, -015 | Covered; recall only when stationary and no manual adjust active |
| `REQ-BODY-MIR-007` | Reverse kerb tilt | REQ-DDM-MIR-014 | Covered |
| `REQ-BODY-MIR-008` | Turn indicator repeater integration | - | Not allocated to SWC-DDM-MIR (lamp controller) |
| `REQ-BODY-MIR-009` | Diagnostics, safe state and network supervision | REQ-DDM-MIR-001, -007, -008, -010, -011, -012, -013, -015 | Covered; DTCs `B1A01`, `B1A02`, `B1A03`, `B1A04`, `B2CCF-04` illustrative |
| `REQ-BODY-MIR-010` | Camera monitor system readiness and fallback | - | Not allocated to SWC-DDM-MIR (camera-monitor system controller) |
| `REQ-BODY-SYS-002`, `-003`, `-005`, `-006`, `-007`, `-009`, `-010`, `-011` | Sleep/wake, quiescent current, supply, EMC, temperature | REQ-DDM-LOCK-016, -017; REQ-DDM-WIN-014, -015; REQ-DDM-MIR-013, -015; working-concept budgets | Covered at allocation level; EMC, temperature and supply validated at ECU level |
| `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` | UDS service support, DTC storage, diagnostic access, timing | REQ-DDM-DIAG-001 to -014, -018, -019 | Covered |
| `REQ-BODY-SYS-016`, `-018`, `-019` | Cybersecurity, secure boot, key lifecycle | REQ-DDM-DIAG-009, -010, -020; architecture section 8 | DDM contributes secure boot/debug lock and diagnostic security; key lifecycle and TARA owned by BCM/cybersecurity process |
| `REQ-BODY-SYS-020`, `-021` | Signal timeout and E2E protection | REQ-DDM-LOCK-003, -004, -014; REQ-DDM-WIN-001, -016; REQ-DDM-MIR-001, -012; REQ-DDM-DIAG-017; architecture section 5 | Covered (E2E Profile 1; 100 ms lock/mirror and 300 ms window command supervision) |
| `REQ-BODY-SYS-022`, `-023` | Bus-off recovery and network management | Architecture sections 4 and 7; power modes | Network management on CAN terminates at BCM; LIN sleep/wake covered by DDM power-mode design |
| `REQ-BODY-SYS-024`, `-025`, `-026` | HARA/ASIL, decomposition, freedom from interference | README section 6; architecture section 8 | Process requirements; ASIL values illustrative pending HARA; freedom-from-interference concept in place |
| `REQ-BODY-SYS-027` | Safe state on detected body actuator fault | REQ-DDM-LOCK-007, -012, -015, -018; REQ-DDM-WIN-012, -017, -018; REQ-DDM-MIR-008, -009, -011; REQ-DDM-DIAG-013, -020 | Covered |
| `REQ-BODY-SYS-028` | Telltale and driver notification management | - | Telltales/driver notification owned by BCM; DDM supplies status and fault flags over LIN |
| `REQ-BODY-SYS-029` | Variant coding and configuration integrity | REQ-DDM-DIAG-004, -011, -014 | Covered |
| `REQ-BODY-SYS-030` | OTA software update coordination | README section 7; architecture section 8 | Software update orchestrated by BCM/gateway (UN R156); DDM provides version readback and optional LIN bootloader |

**No orphan SWC requirements:** every REQ-DDM-* row in sections 2 to 5 cites at least one `REQ-BODY-*` requirement or `REQ-BODY-SYS-*` requirement. Every SWC scenario (`SCN-DDM-*`) is linked from at least one requirement in the SWC pages.

## 7. Domain Scenario to SWC Scenario Mapping

| Body scenario | DDM coverage / mapped SWC scenario | Notes |
|---|---|---|
| `SCN-BODY-DOOR-001` Central locking from the interior switch | SCN-DDM-LOCK-001, SCN-DDM-LOCK-002 | BCM sends `LockReq`; DDM executes and reports |
| `SCN-BODY-DOOR-002` Remote keyless lock with replay and forged-frame injection | SCN-DDM-LOCK-002 (valid execution), SCN-DDM-LOCK-009 (E2E-invalid/replayed frame rejected) | Authentication rejected at BCM; DDM rejects corrupt/replayed LIN frames |
| `SCN-BODY-DOOR-003` Passive keyless entry via exterior door handle | SCN-DDM-LOCK-002 | Unlock path after BCM authentication |
| `SCN-BODY-DOOR-004` Rear child lock engaged with feedback fault | SCN-DDM-LOCK-004 | Covers child-lock feedback fault reaction |
| `SCN-BODY-DOOR-005` Soft-close cinching from half-latch | Not allocated to DDM baseline | Soft-close variant required? open item |
| `SCN-BODY-DOOR-006` Soft-close latch failure, cinch stall, door remains ajar | Not allocated; analogous motor stall coverage in SCN-DDM-LOCK-007 | Half-latch handling in REQ-DDM-LOCK-002 |
| `SCN-BODY-DOOR-007` Power sliding door obstacle reversal | Not allocated | PSD controller |
| `SCN-BODY-DOOR-008` Power sliding door request inhibited while moving | Not allocated | PSD controller |
| `SCN-BODY-DOOR-009` Low-voltage supply drop during powered sliding-door closing | SCN-DDM-LOCK-010, SCN-DDM-WIN-010, SCN-DDM-MIR-007 | DDM low-voltage inhibit paths |
| `SCN-BODY-DOOR-010` CAN FD network loss during a lock command | SCN-DDM-LOCK-009, SCN-DDM-WIN-011, SCN-DDM-MIR-007, SCN-DDM-DIAG-010 | DDM view is LIN timeout; BCM view is CAN FD loss |
| `SCN-BODY-DOOR-021` Walk-away locking, normal flow (`REQ-BODY-DOOR-014`) | SCN-DDM-LOCK-006, SCN-DDM-MIR-003 | DDM executes lock, confirms to BCM, mirrors auto-fold |
| `SCN-BODY-DOOR-022` Walk-away locking inhibited: fob inside cabin, door ajar or low fob battery | SCN-DDM-LOCK-008 (veto ajar), SCN-DDM-LOCK-007 (actuator failure), SCN-DDM-LOCK-009 (timeout) | Key-fob-inside and low-battery inhibits are BCM-owned; DDM vetoes on local latch/handle |
| `SCN-BODY-DOOR-025` Keyless antenna fault and door-module LIN timeout, fob not found | SCN-DDM-LOCK-009, SCN-DDM-DIAG-010 | DDM LIN timeout/hold state and U0140-87; BCM handles antenna fault and fob-not-found |
| `SCN-BODY-DOOR-026` Child lock-out engaged: interior release blocked and exterior handle effective | SCN-DDM-LOCK-004, SCN-DDM-LOCK-005 | DDM child-lock enforcement and mechanical release non-interference |
| `SCN-BODY-WIN-001` Normal one-touch up/down and ventilation mode | SCN-DDM-WIN-001, SCN-DDM-WIN-002, SCN-DDM-WIN-003, SCN-DDM-WIN-013 | Includes manual, auto-down, auto-up and ventilation position |
| `SCN-BODY-WIN-002` Obstacle anti-pinch during one-touch up and global close | SCN-DDM-WIN-004, SCN-DDM-WIN-005, SCN-DDM-WIN-012 | Force limit, reversal, reopening and global close with anti-pinch |
| `SCN-BODY-WIN-003` Child lock active with driver master and remote global close | SCN-DDM-WIN-009, SCN-DDM-WIN-012 | Rear local blocked, driver/global close kept |
| `SCN-BODY-WIN-004` Hall sensor fault, motor circuit fault and LIN timeout | SCN-DDM-WIN-006, SCN-DDM-WIN-008, SCN-DDM-WIN-011 | Fault detection, degraded mode, 300 ms command timeout |
| `SCN-BODY-WIN-005` Low voltage and thermal protection | SCN-DDM-WIN-008, SCN-DDM-WIN-010 | I^2t inhibit, 9 V inhibit, normalization |
| `SCN-BODY-MIR-001` Power adjustment, travel limit and mirror repeater phase | SCN-DDM-MIR-001 | Repeater phase is lamp-controller owned, not SWC-DDM-MIR |
| `SCN-BODY-MIR-002` Auto-fold on lock, unfold on unlock and manual-fold override | SCN-DDM-MIR-002, SCN-DDM-MIR-003 | Covered |
| `SCN-BODY-MIR-003` Fold stall or jam, repeated-cycle lockout, LIN timeout and low-voltage recovery | SCN-DDM-MIR-005, SCN-DDM-MIR-007 | Covered |
| `SCN-BODY-MIR-004` Heated mirror, auto-dimming, reverse-gear override and heater open-circuit fault | SCN-DDM-MIR-004 | Heater portion covered; auto-dimming/electrochromic portion not in SWC-DDM-MIR |
| `SCN-BODY-MIR-005` Memory recall, reverse kerb tilt and camera-mirror readiness with position-sensor fault | SCN-DDM-MIR-006, SCN-DDM-MIR-008 | Memory/kerb tilt/position fault covered; CMS readiness not in SWC-DDM-MIR |
| `SCN-BODY-SYS-002`, `-003`, `-005` | SCN-DDM-LOCK-010, SCN-DDM-WIN-010, SCN-DDM-MIR-007 | Sleep/wake and quiescent current |
| `SCN-BODY-SYS-006`, `-007`, `-009`, `-011` | SCN-DDM-LOCK-010, SCN-DDM-WIN-010, SCN-DDM-MIR-007 | Supply, reset, environment |
| `SCN-BODY-SYS-012` to `SCN-BODY-SYS-015` | SCN-DDM-DIAG-001, SCN-DDM-DIAG-002, SCN-DDM-DIAG-003, SCN-DDM-DIAG-011 | UDS services and timing |
| `SCN-BODY-SYS-020`, `-021` | SCN-DDM-LOCK-009, SCN-DDM-WIN-011, SCN-DDM-MIR-007, SCN-DDM-DIAG-010 | Timeout and E2E fault injection |
| `SCN-BODY-SYS-027` | SCN-DDM-WIN-006, SCN-DDM-LOCK-007, SCN-DDM-MIR-006 | Safe state on actuator fault |
| `SCN-BODY-SYS-029`, `-030` | SCN-DDM-DIAG-006, SCN-DDM-DIAG-008 | Coding and update/version readback |

## 8. Feature-Spec Alignment Notes

The repository V-model feature specs already describe parts of the door module; they are upstream/parallel references, not owned by this ECU file set.

**`specs/001-walk-away-locking` (BCM + `SWC-DDM-LOCK`):**

| Feature spec requirement (summary) | DDM coverage | Alignment note |
|---|---|---|
| REQ-006 BCM sends lock commands, verifies each door module reports LOCKED within 1.5 s using latch-switch feedback, retry once | REQ-DDM-LOCK-005, -011, -013 | DDM execution is about 0.35 to 0.45 s; fits the 1.5 s verification window |
| REQ-010 communication timeout handling | REQ-DDM-LOCK-014 | Spec uses BCM-side 300 ms timeout; DDM LIN timeout is 100 ms (illustrative) - consistent hierarchy, confirm values |
| REQ-011 LOCKED reported while latch switch remains OPEN after debounce -> fault | REQ-DDM-LOCK-002, -012, -013 | DDM never reports LOCKED unless latch is `FULLY_LATCHED`; reports `VETO_AJAR`/`FAILED` instead |
| REQ-012 supply range 9 V to 16 V, inhibit lock actuation below 9 V | REQ-DDM-LOCK-016 | Aligned |
| REQ-IF-001 LIN 2.2A lock/unlock command and status frames with counter and CRC at 100 ms schedule (illustrative) | Architecture section 4 (`0x20`/`0x21` at 20 ms cycle, E2E Profile 1) | **Discrepancy:** spec says 100 ms schedule, DDM baseline uses 20 ms cycle; reconcile (20 ms meets the 2 s budget with more margin) |
| REQ-IF-005 protected H-bridge lock output, latch switch debounce 10 ms, actuator open/short and switch plausibility faults | REQ-DDM-LOCK-001, -007, -015 | **Discrepancy:** spec says 10 ms debounce, DDM uses 20 ms (within the 20 to 50 ms range in `door-control.md`); align one value |

**`specs/003-anti-pinch-window` (door-module window feature):**

| Feature spec requirement (summary) | DDM coverage | Alignment note |
|---|---|---|
| REQ-001 manual operation and stop on release/end stop | REQ-DDM-WIN-002 | Aligned (50 ms stop) |
| REQ-002 one-touch auto-up with anti-pinch; inhibit when invalid | REQ-DDM-WIN-004, -005, -010 | Aligned |
| REQ-003 one-touch auto-down | REQ-DDM-WIN-003 | Aligned |
| REQ-004 obstacle detection via Hall speed deceleration and current ripple in auto-up, manual up, global close | REQ-DDM-WIN-005, -006, -019, -021 | Aligned; reopening distance now follows FMVSS 118 S5.2 / UNECE R21 5.8.3.1.2 and the page timing budget (detection-to-reversal commanded within 100 ms, release travel within 300 ms, illustrative; design target 50 ms) |
| REQ-005 pinch zone and blanking windows | REQ-DDM-WIN-021 | Aligned (same illustrative 4 to 200 mm zone concept; confirm calibration) |
| REQ-006 position tracking, normalization, NVM persistence | REQ-DDM-WIN-009, -010 | Aligned; spec allows both ends as reference, DDM fixes lower stop as reference |
| REQ-007 thermal model I^2t, derate/inhibit, DTC, auto-recovery | REQ-DDM-WIN-012; REQ-DDM-DIAG-015 | Aligned; thresholds illustrative |
| REQ-008 child lock from BCM/LIN, ignore rear switches, report status | REQ-DDM-WIN-013 | Aligned |
| REQ-009 stall detection 100 ms (illustrative) and de-energize within 50 ms | REQ-DDM-WIN-011 | Aligned: DDM stall threshold 100 ms, motor off within 50 ms, no-edge Hall timeout 100 ms |
| REQ-010 DTCs for Hall loss, stall, LIN loss, supply, H-bridge short; degradation | REQ-DDM-WIN-017, -018; REQ-DDM-DIAG-015, -016, -017 | Aligned |
| REQ-011 LIN 2.2A responder | REQ-DDM-WIN-001, -016; architecture section 4 | Aligned; window control page `REQ-BODY-WIN-009` assumes a 20 ms cyclic schedule (same as DDM); the 10 ms master command frame wording in `specs/003` REQ-IF-001 remains a minor wording difference |
| REQ-012 supply 9 V to 16 V inhibit | REQ-DDM-WIN-015 | Aligned |
| REQ-013 sleep after LIN idle and no switch for 5 s, wake on LIN/switch, retain state | REQ-DDM-WIN-014; architecture section 7 | DDM follows LIN 2.2A 4 to 10 s sleep window; 5 s idle is compatible but confirm one threshold |
| REQ-014 global close with same anti-pinch and safe abort on bus loss | REQ-DDM-WIN-019, -016 | Aligned |
| REQ-015 command priority local stop > local switch > global close > LIN; conflicting commands ignored | REQ-DDM-WIN-022 | Aligned |
| REQ-NF-001 timing budgets (command-to-motion 100 ms, release to off 50 ms, reversal...) | Architecture section 6; working-concept section 6.1 | Aligned (25 to 34 ms command-to-motion, 50 ms release/reversal) |
| REQ-NF-002 ASIL B illustrative, safe state motor de-energized and auto-up inhibited | README section 6; architecture section 8 | Aligned; HARA confirmation pending |
| REQ-NF-003 environmental/EMC | Working-concept section 8 | Aligned at allocation level |
| REQ-NF-004 DTCs with freeze frame, 0x19/0x22/0x14 | REQ-DDM-DIAG-004, -005, -007, -015, -016, -017 | Aligned |
| REQ-IF-001 LIN responder frames, REQ-IF-002 Hall, REQ-IF-003 H-bridge, REQ-IF-004 UDS over LIN, REQ-IF-005 switches | IF-DDM-WIN-001 to -008; IF-DDM-DIAG-001 to -011 | Aligned at interface level; frame IDs/schedule in architecture section 4 are illustrative |
| REQ-CN-001 supply 9 V to 16 V, REQ-CN-002 FMVSS 118 / UN R21, REQ-CN-003 Classic AUTOSAR + MISRA, REQ-CN-004 NVM CRC | REQ-DDM-WIN-006, -007, -015, -021; REQ-DDM-WIN-009; architecture sections 6 and 8 | Aligned |

**Body mirror-control page alignment:** SWC-DDM-MIR covers `REQ-BODY-MIR-001` (power adjust), `REQ-BODY-MIR-002` (power fold and auto-fold, 10 s illustrative), `REQ-BODY-MIR-003` (fold jam and thermal protection, at most two retries), `REQ-BODY-MIR-004` (heated glass only while the rear-window defogger request is active, 15 min max continuous on-time), `REQ-BODY-MIR-006`/`007` (memory store/recall and reverse kerb tilt, recall only when stationary and no manual adjust active) and `REQ-BODY-MIR-009` (diagnostics, safe state and network supervision, drives inhibited below 9 V, fold/recall inhibited above 5 km/h illustrative). `REQ-BODY-MIR-005` (auto-dimming), `REQ-BODY-MIR-008` (turn indicator repeater) and `REQ-BODY-MIR-010` (camera monitor system) are not functions of `SWC-DDM-MIR`. Auto-fold trigger detail (after transmission in P and driver door opened/closed) and unfold trigger detail are variant-coded in the BCM/DDM interface and remain an open alignment item.

## 9. Gaps, Assumptions and Open Items

- **Access and security scope:** [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md) landed at finalization. DDM-mapped IDs are `REQ-BODY-DOOR-014` (walk-away lock execution), `015` (local veto contribution), `019` (lock feedback), `020` (network-loss degradation), `023` (child lock-out and interior release), `025` (diagnostic events) and `028` (crash unlock execution via `DDM_LockCmd`). The remaining access block IDs and `REQ-BODY-ACC-001` to `ACC-010` are BCM/access-system functions (RKE authentication, rolling code, immobilizer, passive entry, digital key/UWB, alarm) and are not allocated to the DDM. Crash-unlock priority at low supply voltage still needs to be confirmed with the BCM (the DDM low-voltage inhibit may otherwise block the unlock drive).
- **Not allocated to this baseline:** `REQ-BODY-DOOR-004` (soft-close cinching), `REQ-BODY-DOOR-005` and `REQ-BODY-DOOR-006` (powered sliding door), `REQ-BODY-MIR-005` (auto-dimming), `REQ-BODY-MIR-008` (turn indicator repeater), `REQ-BODY-MIR-010` (camera monitor system). If a DDM variant or the door-zone controller must cover them, add SWC requirements and scenarios - see README section 9.
- **Discrepancies to reconcile with feature specs and function pages:** LIN schedule period (20 ms DDM baseline vs 100 ms in `specs/001` REQ-IF-001; the 10 ms master command frame wording in `specs/003` REQ-IF-001 is a minor difference while `REQ-BODY-WIN-009` explicitly uses a 20 ms cyclic schedule); latch debounce (20 ms here vs 10 ms in `specs/001` REQ-IF-005; within the 20 to 50 ms range of `door-control.md`); sleep idle threshold (LIN 4 to 10 s sleep window vs 5 s in `specs/003` REQ-013); auto-fold/unfold trigger conditions (door open/close after lock/unlock per `REQ-BODY-MIR-002`). One baseline must be chosen and propagated.
- **Bus allocation:** `door-control.md` uses CAN FD lock/status signals (20 ms cycle, 200 ms timeout) while this ECU baseline is a LIN slave behind the BCM (the body interfaces README also names a "LIN-Door variant"). The DDM LIN timeouts (100 ms lock/mirror, 300 ms window command supervision) and the BCM CAN FD timeout of 200 ms must be reconciled in the system design.
- **Illustrative values:** all frame IDs, NAD (`0x21`), DIDs, RIDs, DTC numbers (`U0140-87`, `B1A00`, `B1A01`, `B1A02`, `B1A03`, `B1A04`, `B1A10`, `B1A11-62`, `B0A10`, `B0C10`, `B0F01`, `B0B02`, `B0E01`, `P0562-00`, and the placeholder `DDM-NVM-01`/`DDM-INT-01`), timeouts, debounce times, current/thermal values, thresholds and test IDs are illustrative or engineering assumptions (detailed in [working-concept.md](working-concept.md) section 10). DTC base-code uniqueness within the DDM DTC space must be confirmed in the OEM diagnostic specification.
- **Verification execution:** all listed tests are planned; none has been run in this documentation wave. Structural coverage targets per ISO 26262-6 for ASIL A/B illustrative claims must be set in the safety plan after HARA.
- **ASIL confirmation:** ASIL A (lock state/latch reporting) and ASIL B (anti-pinch) are illustrative baselines pending HARA (`REQ-BODY-SYS-024`, `REQ-BODY-SYS-025`); `REQ-BODY-DOOR-014` is QM per the canonical record; the door-control, window-control and mirror-control pages carry their own ASIL assignments (for example window `REQ-BODY-WIN-002` ASIL B, `REQ-BODY-WIN-010` ASIL A) that the DDM safety plan must inherit.

## 10. References

- [Body traceability overview](../../book/02-domains/body/04-requirements/traceability.md) - canonical walk-away locking chain and owned ID blocks; accessed 2026-12-25.
- [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) - `REQ-BODY-SYS-001` to `REQ-BODY-SYS-030` and canonical `REQ-BODY-DOOR-014`; accessed 2026-12-25.
- [Body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md) - `StR-BODY-ACCESS-003`, `StR-BODY-DOOR-*`, `StR-BODY-WIN-*`, `StR-BODY-MIR-*`; accessed 2026-12-25.
- [Door control function page](../../book/02-domains/body/03-functions/door-control.md) - `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010` and `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010`; accessed 2026-12-25.
- [Window control function page](../../book/02-domains/body/03-functions/window-control.md) - `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` and `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005`; accessed 2026-12-25.
- [Mirror control function page](../../book/02-domains/body/03-functions/mirror-control.md) - `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` and `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005`; accessed 2026-12-25.
- [Body interfaces README](../../book/02-domains/body/06-interfaces/README.md), [interface matrix](../../book/02-domains/body/06-interfaces/interface-matrix.md), [body diagnostics README](../../book/02-domains/body/07-diagnostics/README.md) and [DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md) - LIN-Door variant context, illustrative DTC codes and healing criteria; accessed 2026-12-25.
- [Repository traceability matrix](../../book/04-requirements/traceability-matrix.md) - cross-layer traceability overview; accessed 2026-12-25.
- [specs/001-walk-away-locking/v-model/requirements.md](../../specs/001-walk-away-locking/v-model/requirements.md) and [specs/003-anti-pinch-window/v-model/requirements.md](../../specs/003-anti-pinch-window/v-model/requirements.md) - parallel feature specifications for the door module; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - ASIL and safety vocabulary context; accessed 2026-12-25.
- [49 CFR 571.118 - FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118) and [UN Regulation No. 21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - anti-pinch force and reversal requirements; accessed 2026-12-25.
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) - UDS and UDSonLIN; accessed 2026-12-25.
- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - LIN transport, schedule and sleep/wake; accessed 2026-12-25.
- [Access and security function page](../../book/02-domains/body/03-functions/access-and-security.md) - `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`, `REQ-BODY-ACC-001` to `REQ-BODY-ACC-010`, `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030`; accessed 2026-12-25.
