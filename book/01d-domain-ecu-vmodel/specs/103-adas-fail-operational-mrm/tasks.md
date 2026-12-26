# Tasks 103 — ADAS/ADS Perception-to-Actuation Fail-Operational Chain and MRM

**Feature Branch**: `103-adas-fail-operational-mrm`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only installations never linked)  
**Inputs**: [specification.md](./specification.md) · [plan.md](./plan.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

**Task contract:** tasks are ordered by V-Model phase. Every task is checkable (`- [ ]`), maps to at least one `REQ-MRM-*` and one `ATP-MRM-*` (or paired `STP`/`ITP`/`UTP` where the acceptance criteria are reached through lower-level verification), carries an `Implements:` directive naming the parent `MOD-*`, `ARCH-*` or `SYS-*` artefact, and includes a `traces-to` comment. Every phase ends with a `**Status**: Approved` gate. No task may edit files outside `book/01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/`; `research/` is frozen.

---

## Phase 0 — Spec Kit Charter and Boundary Freeze

- [ ] T001 [P0] Freeze feature charter, production L2+ fail-silent boundary versus forward-looking L3/L4 fail-operational boundary; record canonical 153-ID anchors (`ECU-AD-DC`, `ECU-AD-CA`, `ECU-AD-CTRL`, `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ZCU-FL/FR/RL/RR`, `ECU-SY-SAFE`) and note that `ECU-AD-SAFETY-ISLAND` is a role alias, not a census row. Maps to `REQ-MRM-FUN-001`, `REQ-MRM-SAF-005`, `ATP-MRM-001`, `ATP-MRM-007`, `ATP-MRM-015`. Implements: `SYS-MRM-001` <!-- traces-to: SYS-MRM-001 -> REQ-MRM-FUN-001, REQ-MRM-SAF-005 -> ATP-MRM-001, ATP-MRM-007 -->
- [ ] T002 [P0] Freeze the standards anchor register with URLs and access date 2026-12-26: ISO 26262-9:2018 Clause 5 Table 1, ISO 21448:2022, UN R157 Rev.1, UN R152 Supp 6 draft, ISO 23150-1/-2/-20:2026, AUTOSAR AP/FO R24-11, ISO/SAE 21434, UN R155/R156, ISO 14229-1, ISO 13400-2. Maps to `REQ-MRM-IF-001`, `REQ-MRM-SAF-001`, `ATP-MRM-005`, `ATP-MRM-016`. Implements: `SYS-MRM-001`, `SYS-MRM-010` <!-- traces-to: SYS-MRM-001, SYS-MRM-010 -> REQ-MRM-IF-001, REQ-MRM-SAF-001 -> ATP-MRM-005 -->

**Phase 0 gate:** **Status**: Approved.

---

## Phase 1 — SYS.1 Vehicle and System Requirements (HARA, SOTIF, Regulatory)

- [ ] T003 [P0] Prepare item definition, ISO 34503:2023 ODD declaration and stakeholder requirements for the perception-to-actuation chain, separating L2+ fail-silent from L3 ALKS fail-operational. Maps to `REQ-MRM-FUN-001`, `REQ-MRM-CFG-001`, `REQ-MRM-CFG-002`, `ATP-MRM-001`, `ATP-MRM-015`. Implements: `SYS-MRM-001` <!-- traces-to: SYS-MRM-001 -> REQ-MRM-FUN-001, REQ-MRM-CFG-001, REQ-MRM-CFG-002 -> ATP-MRM-001, ATP-MRM-015 -->
- [ ] T004 [P0] Execute HARA and document Safety Goal `SG-MRM-001` with hazards `HAZ-MRM-001`..`HAZ-MRM-010`, ASIL *(illustrative)*, FTTI *(illustrative)* and safe states. Maps to `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `ATP-MRM-005`, `ATP-MRM-008`. Implements: `SYS-MRM-002` <!-- traces-to: SYS-MRM-002 -> REQ-MRM-SAF-001, REQ-MRM-SAF-002 -> ATP-MRM-005, ATP-MRM-008 -->
- [ ] T005 [P0] Execute ISO 21448:2022 SOTIF analysis of functional insufficiencies and triggering conditions (glare, occlusion, weather, dirt, poor reflection, EMI, misalignment, map staleness, fusion limits) and define ODD-exit acceptance criteria per ISO 34505:2025. Maps to `REQ-MRM-SAF-004`, `REQ-MRM-ENV-005`, `ATP-MRM-002`, `ATP-MRM-003`. Implements: `SYS-MRM-008` <!-- traces-to: SYS-MRM-008 -> REQ-MRM-SAF-004, REQ-MRM-ENV-005 -> ATP-MRM-002, ATP-MRM-003 -->
- [ ] T006 [P0] Define end-to-end timing and sensor-supervision budgets, explicitly labelling all non-sourced numbers *(illustrative)* or *(assumption)*; record the capture-skew calibration gap. Maps to `REQ-MRM-PRF-001`, `REQ-MRM-PRF-002`, `REQ-MRM-PRF-003`, `ATP-MRM-001`, `ATP-MRM-002`, `ATP-MRM-004`. Implements: `SYS-MRM-003` <!-- traces-to: SYS-MRM-003 -> REQ-MRM-PRF-001, REQ-MRM-PRF-002, REQ-MRM-PRF-003 -> ATP-MRM-001, ATP-MRM-002, ATP-MRM-004 -->
- [ ] T007 [P0] Select the ISO 26262-9:2018 Table 1 decomposition tuple `ASIL B(D) + ASIL B(D)` *(illustrative, conditional on DFA)*, document clause 5.4.4 self-compliance, 5.4.5 unchanged PMHF and SEooC assumptions of use. Maps to `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `ATP-MRM-005`. Implements: `SYS-MRM-004` <!-- traces-to: SYS-MRM-004 -> REQ-MRM-SAF-001, REQ-MRM-SAF-002 -> ATP-MRM-005 -->
- [ ] T008 [P0] Derive UN R157 Rev.1 transition-demand, driver handover and MRM requirements (4 s escalation, earliest 10 s MRM, immediate severe-failure MRM, <=4.0 m/s² aim, hazard lights, standstill, no move-away, restart lock). Maps to `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `ATP-MRM-006`, `ATP-MRM-007`. Implements: `SYS-MRM-005` <!-- traces-to: SYS-MRM-005 -> REQ-MRM-FUN-003, REQ-MRM-PRF-004, REQ-MRM-SAF-005 -> ATP-MRM-006, ATP-MRM-007 -->
- [ ] T009 [P0] Define redundant actuation and UN R152 Supp 6 draft AEBS/ADS interlock requirements, including the market applicability and entry-into-force note. Maps to `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-006`, `ATP-MRM-008`, `ATP-MRM-009`, `ATP-MRM-010`. Implements: `SYS-MRM-006` <!-- traces-to: SYS-MRM-006 -> REQ-MRM-FUN-004, REQ-MRM-FUN-005, REQ-MRM-SAF-006 -> ATP-MRM-008, ATP-MRM-009, ATP-MRM-010 -->
- [ ] T010 [P0] Define independent safety-plane, diagnostic and TARA concepts with DFA scope for shared power, clock, bus and key material. Maps to `REQ-MRM-SAF-003`, `REQ-MRM-SEC-001`, `REQ-MRM-SEC-004`, `REQ-MRM-DIA-001`, `ATP-MRM-011`, `ATP-MRM-013`, `ATP-MRM-014`. Implements: `SYS-MRM-007`, `SYS-MRM-009`, `SYS-MRM-010` <!-- traces-to: SYS-MRM-007, SYS-MRM-009, SYS-MRM-010 -> REQ-MRM-SAF-003, REQ-MRM-SEC-001, REQ-MRM-DIA-001 -> ATP-MRM-011, ATP-MRM-013, ATP-MRM-014 -->

**Phase 1 gate:** **Status**: Approved.

---

## Phase 2 — SYS.2 System Architecture, TSR and HWE Hardware Requirements

- [ ] T011 [P0] Allocate functions to `HPC-ADAS`, `SAFETY-ISLAND`, `ZCU-FL/FR/RL/RR` and D2 actuators; keep actuation authority in D2. Maps to `REQ-MRM-FUN-001`, `REQ-MRM-FUN-004`, `REQ-MRM-IF-005`, `ATP-MRM-001`, `ATP-MRM-008`. Implements: `SYS2-MRM-001`, `ARCH-MRM-001` <!-- traces-to: SYS2-MRM-001, ARCH-MRM-001 -> REQ-MRM-FUN-001, REQ-MRM-IF-005 -> ATP-MRM-001 -->
- [ ] T012 [P0] Derive `TSR-MRM-001`..`TSR-MRM-006` and the fault-degradation matrix with explicit safe state and FTTI per hazard. Maps to `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SAF-003`, `ATP-MRM-005`, `ATP-MRM-011`. Implements: `SYS2-MRM-002`, `SYS2-MRM-004` <!-- traces-to: SYS2-MRM-002, SYS2-MRM-004 -> REQ-MRM-SAF-001, REQ-MRM-SAF-002, REQ-MRM-SAF-003 -> ATP-MRM-005, ATP-MRM-011 -->
- [ ] T013 [P0] Specify `gPTP`/StbM, Qbv/Qci/FRER, MACsec and zone heartbeat architecture with holdover and freeze behaviour. Maps to `REQ-MRM-PRF-003`, `REQ-MRM-IF-003`, `REQ-MRM-IF-004`, `ATP-MRM-004`. Implements: `SYS2-MRM-003`, `ARCH-MRM-003` <!-- traces-to: SYS2-MRM-003, ARCH-MRM-003 -> REQ-MRM-PRF-003, REQ-MRM-IF-003 -> ATP-MRM-004 -->
- [ ] T014 [P0] Document FFI and dependent-failure argument for shared GPU/NPU/DDR, hypervisor partitions, independent power/clock/CAN FD and security/diagnostic isolation. Maps to `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SEC-004`, `ATP-MRM-005`, `ATP-MRM-013`. Implements: `SYS2-MRM-005`, `ARCH-MRM-008` <!-- traces-to: SYS2-MRM-005, ARCH-MRM-008 -> REQ-MRM-SAF-002, REQ-MRM-SEC-004 -> ATP-MRM-005 -->
- [ ] T015 [P0] Specify `HPC-ADAS` hardware class, lockstep safety MCU interface, HSM and AP SEooC hardware assumptions. Maps to `REQ-MRM-PRF-005`, `REQ-MRM-SEC-002`, `ATP-MRM-016`. Implements: `HWE-MRM-001` <!-- traces-to: HWE-MRM-001 -> REQ-MRM-PRF-005, REQ-MRM-SEC-002 -> ATP-MRM-016 -->
- [ ] T016 [P0] Specify independent unswitched 12 V branch, 10 s hold-up storage *(assumption)*, independent clock and CAN FD transceiver, eFuse separation for `ECU-CH-BBW` and `ECU-CH-BBW-RED`. Maps to `REQ-MRM-ENV-002`, `REQ-MRM-ENV-003`, `ATP-MRM-008`, `ATP-MRM-012`, `ATP-MRM-016`. Implements: `HWE-MRM-002` <!-- traces-to: HWE-MRM-002 -> REQ-MRM-ENV-002, REQ-MRM-ENV-003 -> ATP-MRM-008, ATP-MRM-016 -->
- [ ] T017 [P0] Specify `ECU-SY-SAFE` hardware safe-state gate: dual-inverted safety state, windowed watchdog, lockstep/program-flow monitoring and hard-wired outputs. Maps to `REQ-MRM-SAF-003`, `REQ-MRM-IF-005`, `ATP-MRM-011`. Implements: `HWE-MRM-003`, `ARCH-MRM-007` <!-- traces-to: HWE-MRM-003, ARCH-MRM-007 -> REQ-MRM-SAF-003, REQ-MRM-IF-005 -> ATP-MRM-011 -->
- [ ] T018 [P1] Specify UN R10 EMC, ISO 16750 / LV 124, thermal derate hierarchy and power budgets. Maps to `REQ-MRM-ENV-001`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004`, `ATP-MRM-016`. Implements: `HWE-MRM-004` <!-- traces-to: HWE-MRM-004 -> REQ-MRM-ENV-001, REQ-MRM-ENV-003, REQ-MRM-ENV-004 -> ATP-MRM-016 -->

**Phase 2 gate:** **Status**: Approved.

---

## Phase 3 — SWE.1 Software Requirements and SWE.2 Software Architecture

- [ ] T019 [P0] Specify ISO 23150/ADI ingestion software requirements: `CapabilityVector` check at init, health/performance/calibration aggregation and source quarantine. Maps to `REQ-MRM-FUN-002`, `REQ-MRM-IF-001`, `REQ-MRM-DIA-002`, `ATP-MRM-002`. Implements: `SWE1-MRM-001`, `ARCH-MRM-002` <!-- traces-to: SWE1-MRM-001, ARCH-MRM-002 -> REQ-MRM-FUN-002, REQ-MRM-IF-001 -> ATP-MRM-002 -->
- [ ] T020 [P0] Specify StbM/gPTP status consumption, holdover timer and fusion-freeze software requirements. Maps to `REQ-MRM-PRF-003`, `REQ-MRM-IF-003`, `ATP-MRM-004`. Implements: `SWE1-MRM-002`, `ARCH-MRM-003` <!-- traces-to: SWE1-MRM-002, ARCH-MRM-003 -> REQ-MRM-PRF-003 -> ATP-MRM-004 -->
- [ ] T021 [P0] Specify E2E Profile 5 and SecOC software requirements with consumer-owned timeout and safe-default substitution for every periodic and event-based channel. Maps to `REQ-MRM-IF-002`, `REQ-MRM-SEC-001`, `ATP-MRM-001`, `ATP-MRM-013`. Implements: `SWE1-MRM-003`, `ARCH-MRM-004` <!-- traces-to: SWE1-MRM-003, ARCH-MRM-004 -> REQ-MRM-IF-002, REQ-MRM-SEC-001 -> ATP-MRM-001 -->
- [ ] T022 [P0] Specify MRM arbitrator software requirements: state machine, transition-demand timer, handover, target stop area, hazard lights, restart lock and AEBS/ADS interlock. Maps to `REQ-MRM-FUN-003`, `REQ-MRM-SAF-006`, `ATP-MRM-006`, `ATP-MRM-007`, `ATP-MRM-010`. Implements: `SWE1-MRM-004`, `ARCH-MRM-005` <!-- traces-to: SWE1-MRM-004, ARCH-MRM-005 -> REQ-MRM-FUN-003, REQ-MRM-SAF-006 -> ATP-MRM-007 -->
- [ ] T023 [P0] Specify brake switchover, EPS torque limiter and safety-island watchdog software requirements. Maps to `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-003`, `ATP-MRM-008`, `ATP-MRM-009`, `ATP-MRM-011`. Implements: `SWE1-MRM-005`, `ARCH-MRM-006`, `ARCH-MRM-007` <!-- traces-to: SWE1-MRM-005, ARCH-MRM-006, ARCH-MRM-007 -> REQ-MRM-FUN-004, REQ-MRM-FUN-005 -> ATP-MRM-008 -->
- [ ] T024 [P0] Specify diagnostic, security and variant software requirements: `0x29` auth, DTC/health DID, MRM reason DID, EDR snapshot, signed manifest and OTA deferral. Maps to `REQ-MRM-DIA-001`..`004`, `REQ-MRM-SEC-003`, `REQ-MRM-CFG-004`, `ATP-MRM-013`, `ATP-MRM-014`, `ATP-MRM-015`. Implements: `SWE1-MRM-006`, `ARCH-MRM-010`, `ARCH-MRM-011`, `ARCH-MRM-012` <!-- traces-to: SWE1-MRM-006, ARCH-MRM-011, ARCH-MRM-012 -> REQ-MRM-DIA-001, REQ-MRM-CFG-004 -> ATP-MRM-014 -->
- [ ] T025 [P1] Freeze SOME/IP + SOME/IP-SD service catalogue (`ModeArbitration`, `SensorHealth`, `ODDStatus`, `MRMStatus`) and CP-to-AP Translation SWC interface at `ZCU-*`. Maps to `REQ-MRM-IF-004`, `REQ-MRM-IF-005`, `ATP-MRM-011`. Implements: `ARCH-MRM-009` <!-- traces-to: ARCH-MRM-009 -> REQ-MRM-IF-004, REQ-MRM-IF-005 -> ATP-MRM-011 -->

**Phase 3 gate:** **Status**: Approved.

---

## Phase 4 — SWE.3 Module Detailed Design and SWE.4 Code-Level Design

- [ ] T026 [P0] Design `MOD-MRM-001` `AdiCapabilityInit` and `MOD-MRM-002` `HealthAggregator` in `SWC-MRM-FUSION-HEALTH` with fixed-size source table and saturating debounce. Maps to `REQ-MRM-FUN-002`, `REQ-MRM-IF-001`, `ATP-MRM-002`. Implements: `ARCH-MRM-002`, `MOD-MRM-001`, `MOD-MRM-002` <!-- traces-to: MOD-MRM-001, MOD-MRM-002 -> ARCH-MRM-002 -> REQ-MRM-FUN-002 -> ATP-MRM-002 -->
- [ ] T027 [P0] Design `MOD-MRM-003` `TimebaseGate` and `MOD-MRM-004` `E2eSecocGuard` with explicit return codes and safe-default output. Maps to `REQ-MRM-PRF-003`, `REQ-MRM-IF-002`, `ATP-MRM-004`, `ATP-MRM-013`. Implements: `ARCH-MRM-003`, `ARCH-MRM-004`, `MOD-MRM-003`, `MOD-MRM-004` <!-- traces-to: MOD-MRM-003, MOD-MRM-004 -> ARCH-MRM-003, ARCH-MRM-004 -> REQ-MRM-IF-002 -> ATP-MRM-004 -->
- [ ] T028 [P0] Design `MOD-MRM-005` `MrmStateMachine` and `MOD-MRM-006` `EnvelopeAndDiversityCheck` with guarded transitions and mismatch-to-MRM path. Maps to `REQ-MRM-FUN-003`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `ATP-MRM-005`, `ATP-MRM-007`. Implements: `ARCH-MRM-005`, `MOD-MRM-005`, `MOD-MRM-006` <!-- traces-to: MOD-MRM-005, MOD-MRM-006 -> ARCH-MRM-005 -> REQ-MRM-SAF-002 -> ATP-MRM-007 -->
- [ ] T029 [P0] Design `MOD-MRM-007` `ModeArbiter` and `MOD-MRM-008` `BrakeSwitchover` with driver-override priority, AEBS/ADS interlock and backup brake takeover. Maps to `REQ-MRM-FUN-004`, `REQ-MRM-SAF-006`, `REQ-MRM-PRF-004`, `ATP-MRM-008`, `ATP-MRM-010`. Implements: `ARCH-MRM-005`, `ARCH-MRM-006`, `MOD-MRM-007`, `MOD-MRM-008` <!-- traces-to: MOD-MRM-007, MOD-MRM-008 -> ARCH-MRM-005, ARCH-MRM-006 -> REQ-MRM-FUN-004 -> ATP-MRM-008 -->
- [ ] T030 [P0] Design `MOD-MRM-009` `EpsTorqueLimit` and `MOD-MRM-010` `WatchdogAndDualInvertedState` with bounded steering and hardware gate request. Maps to `REQ-MRM-FUN-005`, `REQ-MRM-SAF-003`, `ATP-MRM-009`, `ATP-MRM-011`. Implements: `ARCH-MRM-006`, `ARCH-MRM-007`, `MOD-MRM-009`, `MOD-MRM-010` <!-- traces-to: MOD-MRM-009, MOD-MRM-010 -> ARCH-MRM-006, ARCH-MRM-007 -> REQ-MRM-FUN-005 -> ATP-MRM-009 -->
- [ ] T031 [P0] Design `MOD-MRM-011` `DiagnosticAndEdrWriter` with DTC maturity, degraded bitmask DID and tamper-evident MRM snapshot. Maps to `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003`, `ATP-MRM-011`, `ATP-MRM-014`. Implements: `ARCH-MRM-011`, `MOD-MRM-011` <!-- traces-to: MOD-MRM-011 -> ARCH-MRM-011 -> REQ-MRM-DIA-003 -> ATP-MRM-014 -->
- [ ] T032 [P0] Implement `MOD-MRM-012` `GuardC` MISRA C:2025 / CERT C-oriented code guard in [design.md](./design.md): static allocation, bounded loops, dual-inverted safety enable, E2E check before actuation and Dem reporting with fail-safe default. Maps to `REQ-MRM-SAF-001`, `REQ-MRM-IF-002`, `REQ-MRM-PRF-005`, `ATP-MRM-005`, `ATP-MRM-013`. Implements: `MOD-MRM-004`, `MOD-MRM-008`, `MOD-MRM-010`, `MOD-MRM-011`, `MOD-MRM-012` <!-- traces-to: MOD-MRM-012 -> MOD-MRM-004, MOD-MRM-008 -> REQ-MRM-IF-002 -> ATP-MRM-005 -->
- [ ] T033 [P0] Complete the working concept 7-step flow and verify every diagram uses only flowchart, sequenceDiagram or stateDiagram-v2 with quoted ASCII labels. Maps to `REQ-MRM-FUN-001`, `ATP-MRM-001`. Implements: `ARCH-MRM-001`, `ARCH-MRM-005` <!-- traces-to: ARCH-MRM-001, ARCH-MRM-005 -> REQ-MRM-FUN-001 -> ATP-MRM-001 -->

**Phase 4 gate:** **Status**: Approved.

---

## Phase 5 — Integration, System and Acceptance Verification

- [ ] T034 [P0] Execute `UTP-MRM-001`..`UTP-MRM-008`: unit boundary/fault vectors, MISRA/CERT static analysis and WCET measurement for all 12 modules. Maps to `REQ-MRM-PRF-005`, `REQ-MRM-IF-002`, `REQ-MRM-SAF-002`, `ATP-MRM-005`. Implements: `MOD-MRM-001`..`MOD-MRM-012` <!-- traces-to: MOD-MRM-001..012 -> UTP-MRM-001..008 -> REQ-MRM-PRF-005 -> ATP-MRM-005 -->
- [ ] T035 [P0] Execute `ITP-MRM-001`..`ITP-MRM-008`: `ara::adi::sensoritf` conformance, health bitmask, StbM/holdover, E2E/SecOC, MRM state transitions, direct safety CAN FD and FFI stress. Maps to `REQ-MRM-IF-001`..`005`, `REQ-MRM-FUN-002`, `REQ-MRM-FUN-003`, `ATP-MRM-001`, `ATP-MRM-002`, `ATP-MRM-004`. Implements: `ARCH-MRM-001`..`ARCH-MRM-008`, `SWE1-MRM-001`..`005` <!-- traces-to: ARCH-MRM-001..008 -> ITP-MRM-001..008 -> REQ-MRM-IF-001 -> ATP-MRM-001 -->
- [ ] T036 [P0] Execute `ITP-MRM-009`..`ITP-MRM-012`: security negative suite, secure boot and anti-rollback, DoIP/UDS conformance, OTA gating and RXSWIN rollback. Maps to `REQ-MRM-SEC-001`..`004`, `REQ-MRM-DIA-001`..`004`, `REQ-MRM-CFG-004`, `ATP-MRM-013`, `ATP-MRM-014`, `ATP-MRM-015`. Implements: `ARCH-MRM-010`, `ARCH-MRM-011`, `ARCH-MRM-012` <!-- traces-to: ARCH-MRM-010..012 -> ITP-MRM-009..012 -> REQ-MRM-SEC-001 -> ATP-MRM-013 -->
- [ ] T037 [P0] Execute `STP-MRM-001`..`STP-MRM-012`: HIL timing, degradation matrix, `gPTP` failover, brake switchover, DVFS/WCET, DFA/FFI, power/clock faults, SOTIF scenarios, security penetration, EMC/environmental and EDR evidence. Maps to `REQ-MRM-PRF-001`..`005`, `REQ-MRM-SAF-001`..`006`, `REQ-MRM-SEC-001`..`004`, `REQ-MRM-ENV-001`..`005`, `ATP-MRM-001`..`ATP-MRM-016`. Implements: `SYS-MRM-002`, `SYS2-MRM-001`..`005`, `HWE-MRM-001`..`004` <!-- traces-to: SYS2-MRM-001..005, HWE-MRM-001..004 -> STP-MRM-001..012 -> REQ-MRM-SAF-001 -> ATP-MRM-005 -->
- [ ] T038 [P0] Execute `ATP-MRM-001`..`ATP-MRM-016` acceptance scenarios on proving ground, scenario replay and HIL, covering all 14 `UC-MRM-*` use cases and the L2+ versus L3 boundary. Maps to all `REQ-MRM-*` and `ATP-MRM-001`..`016`. Implements: `SYS-MRM-001`..`SYS-MRM-010` <!-- traces-to: SYS-MRM-001..010 -> ATP-MRM-001..016 -> REQ-MRM-FUN-001..005 -->

**Phase 5 gate:** **Status**: Approved.

---

## Phase 6 — Traceability, Reality Cross-Check and Sign-Off

- [ ] T039 [P0] Complete [traceability-matrix.md](./traceability-matrix.md) with forward and backward links from every `REQ-MRM-*` to `ATP`/`STP`/`ITP`/`UTP`, `SYS`/`HWE`/`SWC`, canonical ECU ID and standard source. Maps to all `REQ-MRM-*` and `ATP-MRM-001`..`016`. Implements: `SYS-MRM-001`..`SYS-MRM-010`, `ARCH-MRM-001`..`ARCH-MRM-012`, `MOD-MRM-001`..`MOD-MRM-012` <!-- traces-to: REQ-MRM-* -> ATP-MRM-* -> SYS-MRM-* -> ARCH-MRM-* -> MOD-MRM-* -->
- [ ] T040 [P0] Complete [level-chain.md](./level-chain.md) with 9 requirement groups, 4 level chains, 7 view diagrams and the SWE.4 C snippet; run `node scripts/validate-level-chains.mjs` until PASS. Maps to `REQ-MRM-FUN-001`, `REQ-MRM-SAF-001`, `REQ-MRM-IF-001`, `REQ-MRM-ENV-002`, `ATP-MRM-001`, `ATP-MRM-005`, `ATP-MRM-016`. Implements: `SYS-MRM-001`, `SYS2-MRM-001`, `MOD-MRM-012` <!-- traces-to: SYS-MRM-001, SYS2-MRM-001, MOD-MRM-012 -> REQ-MRM-SAF-001 -> ATP-MRM-005 -->
- [ ] T041 [P0] Run `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs`; verify zero broken relative links, zero unsupported Mermaid constructs, zero forbidden proprietary exact-token names and zero local-only links. Maps to `REQ-MRM-DIA-001`, `ATP-MRM-014`. Implements: `ARCH-MRM-001`..`ARCH-MRM-012` <!-- traces-to: ARCH-MRM-001..012 -> REQ-MRM-DIA-001 -> ATP-MRM-014 -->
- [ ] T042 [P1] Record open calibration gaps (ASIL decomposition tuple, capture skew, gPTP holdover, safety-island supply hold-up, UN R152 entry into force, UN R157 ODD speed/road limits, sensor timestamp measurement, OEM HARA/DTC/RXSWIN assignments) in [level-chain.md](./level-chain.md) with named owners and no unsourced numeric assertion. Maps to `REQ-MRM-PRF-003`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-006`, `ATP-MRM-004`, `ATP-MRM-005`, `ATP-MRM-010`. Implements: `SYS-MRM-002`, `SYS-MRM-004`, `SYS-MRM-010` <!-- traces-to: SYS-MRM-002, SYS-MRM-004, SYS-MRM-010 -> REQ-MRM-SAF-001 -> ATP-MRM-005 -->

**Phase 6 gate:** **Status**: Approved.
