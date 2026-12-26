# Tasks 107 — ADAS/ADS ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Feature Branch**: `107-adas-odd-dssad-sotif`  
**Created**: 2026-12-26  
**Status**: Approved  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code references; local-only installations never linked)  
**Inputs**: [specification.md](./specification.md) · [plan.md](./plan.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

**Task contract:** tasks are ordered by V-Model phase. Every task is checkable (`- [ ]`), maps to at least one `REQ-ODS-*` and one `ATP-ODS-*` (or paired `STP`/`ITP`/`UTP` where acceptance is reached through lower-level verification), carries an `Implements:` directive naming the parent `MOD-*`, `ARCH-*`, `SYS-*`, `SYS2-*`, `HWE-*` or `DOM-*` artefact, and includes a `traces-to` comment. Every phase ends with a `**Status**: Approved` gate. No task may edit files outside `book/01d-domain-ecu-vmodel/specs/107-adas-odd-dssad-sotif/`; `research/` is frozen.

---

## Phase 0 — Spec Kit Charter and Boundary Freeze

- [ ] T001 [P0] Freeze feature charter, production L2+ fail-silent boundary versus forward-looking L3/L4 fail-operational boundary, and `ECU-AD-ODD` / `ECU-AD-DSSAD` Wave B provenance (rank 7 and 6, P0); confirm `SAFETY-ISLAND` canonical host token and `ECU-AD-SAFETY-ISLAND` role alias. Maps to `REQ-ODS-FUN-005`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002`, `ATP-ODS-005`, `ATP-ODS-014`. Implements: `DOM-ODS-001` <!-- traces-to: DOM-ODS-001 -> REQ-ODS-FUN-005, REQ-ODS-SAF-003, REQ-ODS-CFG-002 -> ATP-ODS-005, ATP-ODS-014 -->
- [ ] T002 [P0] Freeze standards anchor register with primary URLs and access date 2026-12-26: ISO 21448:2022, ISO 34503:2023, ISO 34505:2025, UN R157 Rev.1 clause 8, UN R152 Supp 6, ISO 23150-20:2026, 49 CFR 563.5–563.9, UN R160, ISO 26262-9:2018 Table 1, ISO 14229-1:2026, AUTOSAR CP R24-11 Dcm, UN R155/R156. Maps to `REQ-ODS-IF-001`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-002`, `ATP-ODS-011`, `ATP-ODS-015`. Implements: `DOM-ODS-002`, `DOM-ODS-004` <!-- traces-to: DOM-ODS-002, DOM-ODS-004 -> REQ-ODS-IF-001, REQ-ODS-PRF-003, REQ-ODS-SAF-002 -> ATP-ODS-011, ATP-ODS-015 -->

**Phase 0 gate:** **Status**: Approved.

---

## Phase 1 — DOM / SYS.1 / HAZ (HARA, SOTIF, DSSAD/EDR Regulatory)

- [ ] T003 [P0] Prepare item definition, ISO 34503:2023 ODD taxonomy declaration and stakeholder requirements for `ECU-AD-ODD`, binding signed variant catalogues for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. Maps to `REQ-ODS-FUN-001`, `REQ-ODS-CFG-001`, `ATP-ODS-001`, `ATP-ODS-014`. Implements: `SYS-ODS-001` <!-- traces-to: SYS-ODS-001 -> REQ-ODS-FUN-001, REQ-ODS-CFG-001 -> ATP-ODS-001, ATP-ODS-014 -->
- [ ] T004 [P0] Execute HARA and document Safety Goals `SG-ODS-001` (ASIL-D + SOTIF *(illustrative)*) and `SG-ODS-002` (evidence integrity, ASIL-D / SEC *(illustrative)*) with hazards `HAZ-ODS-001`..`010`, FTTI and safe states. Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-004`, `ATP-ODS-003`, `ATP-ODS-007`, `ATP-ODS-010`. Implements: `SYS-ODS-002`, `HAZ-ODS-001`..`010` <!-- traces-to: SYS-ODS-002, HAZ-ODS-001..010 -> REQ-ODS-SAF-001, REQ-ODS-SAF-004 -> ATP-ODS-003, ATP-ODS-007, ATP-ODS-010 -->
- [ ] T005 [P0] Execute ISO 21448:2022 SOTIF analysis of functional insufficiencies, triggering conditions and unknown-unsafe scenario conservatism; define ISO 34505:2025 scenario acceptance criteria, explicitly excluding ISO 26262 faults and cyber threats. Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-ENV-004`, `ATP-ODS-002`, `ATP-ODS-003`. Implements: `SYS-ODS-002`, `SYS-ODS-008` <!-- traces-to: SYS-ODS-002, SYS-ODS-008 -> REQ-ODS-SAF-001, REQ-ODS-SAF-006, REQ-ODS-ENV-004 -> ATP-ODS-002, ATP-ODS-003 -->
- [ ] T006 [P0] Define ODD evaluation, SOTIF debounce, DSSAD occurrence seal and `gPTP`/StbM timebase budgets; label all non-sourced numbers *(illustrative)* or *(assumption)* and record capture-skew calibration gap. Maps to `REQ-ODS-PRF-001`, `REQ-ODS-PRF-002`, `REQ-ODS-IF-003`, `ATP-ODS-001`, `ATP-ODS-006`, `ATP-ODS-016`. Implements: `SYS-ODS-003` <!-- traces-to: SYS-ODS-003 -> REQ-ODS-PRF-001, REQ-ODS-PRF-002, REQ-ODS-IF-003 -> ATP-ODS-001, ATP-ODS-006, ATP-ODS-016 -->
- [ ] T007 [P0] Select ISO 26262-9:2018 Table 1 decomposition tuple `ASIL B(D) + ASIL B(D)` *(illustrative, conditional on DFA)* and plan dependent-failure analysis for shared `SAFETY-ISLAND` power, clock, NVM and HSM across `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE`. Maps to `REQ-ODS-SAF-002`, `REQ-ODS-ENV-002`, `ATP-ODS-011`. Implements: `SYS-ODS-004` <!-- traces-to: SYS-ODS-004 -> REQ-ODS-SAF-002, REQ-ODS-ENV-002 -> ATP-ODS-011 -->
- [ ] T008 [P0] Derive UN R157 Rev.1 transition-demand, handover, severe-failure MRM, restart-lock and signed L2+/L3 variant-gate requirements. Maps to `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002`, `ATP-ODS-004`, `ATP-ODS-005`. Implements: `SYS-ODS-005` <!-- traces-to: SYS-ODS-005 -> REQ-ODS-FUN-005, REQ-ODS-PRF-004, REQ-ODS-PRF-005, REQ-ODS-SAF-003, REQ-ODS-CFG-002 -> ATP-ODS-004, ATP-ODS-005 -->
- [ ] T009 [P0] Separate DSSAD clause-8 ADS occurrence recording (finite FIFO, sealed chain) from EDR 49 CFR 563 / UN R160 crash recording (write-once lock), with explicit receive-only evidence hooks and no actuator output. Maps to `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-005`, `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008`. Implements: `SYS-ODS-006`, `SYS-ODS-007` <!-- traces-to: SYS-ODS-006, SYS-ODS-007 -> REQ-ODS-FUN-003, REQ-ODS-FUN-004, REQ-ODS-PRF-003, REQ-ODS-SAF-004, REQ-ODS-IF-005 -> ATP-ODS-006, ATP-ODS-007, ATP-ODS-008 -->
- [ ] T010 [P1] Define AEBS/ADS interlock (UN R152 Supp 6 draft, market-gated), driver-availability escalation (DMS one input only, G12), TARA, diagnostics and UN R156 01 series update concept. Maps to `REQ-ODS-SAF-005`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`..`004`, `ATP-ODS-009`, `ATP-ODS-012`, `ATP-ODS-013`, `ATP-ODS-014`. Implements: `SYS-ODS-008`, `SYS-ODS-009`, `SYS-ODS-010` <!-- traces-to: SYS-ODS-008, SYS-ODS-009, SYS-ODS-010 -> REQ-ODS-SAF-005, REQ-ODS-SEC-001..004, REQ-ODS-DIA-001..004 -> ATP-ODS-009, ATP-ODS-012, ATP-ODS-013, ATP-ODS-014 -->

**Phase 1 gate:** **Status**: Approved.

---

## Phase 2 — SYS.2 System Architecture, TSR and HWE Hardware Requirements

- [ ] T011 [P0] Allocate `ECU-AD-ODD` / `ECU-AD-SF` to `HPC-ADAS` (G3), `ECU-SY-SAFE` / `ECU-AD-DSSAD` / `ECU-SY-EDR` to `SAFETY-ISLAND` (G4/G1) and keep brake/steer authority in D2 (`ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`). Maps to `REQ-ODS-FUN-001`, `REQ-ODS-FUN-005`, `REQ-ODS-IF-005`, `ATP-ODS-001`, `ATP-ODS-005`. Implements: `SYS2-ODS-001` <!-- traces-to: SYS2-ODS-001 -> REQ-ODS-FUN-001, REQ-ODS-FUN-005, REQ-ODS-IF-005 -> ATP-ODS-001, ATP-ODS-005 -->
- [ ] T012 [P0] Derive `TSR-ODS-001`..`006` and the fault-degradation matrix with explicit safe state and FTTI for every hazard `HAZ-ODS-001`..`010`. Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-004`, `ATP-ODS-003`, `ATP-ODS-011`. Implements: `SYS2-ODS-002` <!-- traces-to: SYS2-ODS-002 -> REQ-ODS-SAF-001, REQ-ODS-SAF-002, REQ-ODS-SAF-004 -> ATP-ODS-003, ATP-ODS-011 -->
- [ ] T013 [P0] Specify signed variant gate, AEBS/ADS interlock, `gPTP`/StbM holdover, freeze on expiry and per-topic timeout ownership. Maps to `REQ-ODS-PRF-004`, `REQ-ODS-IF-003`, `REQ-ODS-IF-004`, `REQ-ODS-SAF-005`, `ATP-ODS-004`, `ATP-ODS-012`. Implements: `SYS2-ODS-003` <!-- traces-to: SYS2-ODS-003 -> REQ-ODS-PRF-004, REQ-ODS-IF-003, REQ-ODS-IF-004, REQ-ODS-SAF-005 -> ATP-ODS-004, ATP-ODS-012 -->
- [ ] T014 [P0] Document FFI and dependent-failure argument for shared GPU/NPU/DDR, hypervisor partitions, independent power/clock/CAN FD/NVM/HSM and SEooC assumptions of use. Maps to `REQ-ODS-SAF-002`, `REQ-ODS-IF-002`, `REQ-ODS-ENV-002`, `ATP-ODS-011`, `ATP-ODS-013`. Implements: `SYS2-ODS-004` <!-- traces-to: SYS2-ODS-004 -> REQ-ODS-SAF-002, REQ-ODS-IF-002, REQ-ODS-ENV-002 -> ATP-ODS-011, ATP-ODS-013 -->
- [ ] T015 [P0] Specify security and diagnostic architecture: HSM seal key hierarchy, SecOC/MACsec, firewall allow-list, `0x29` preferred / `0x27` legacy fallback, DoIP/UDS and RXSWIN mapping. Maps to `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`..`004`, `ATP-ODS-009`, `ATP-ODS-013`, `ATP-ODS-014`. Implements: `SYS2-ODS-005` <!-- traces-to: SYS2-ODS-005 -> REQ-ODS-SEC-001..004, REQ-ODS-DIA-001..004 -> ATP-ODS-009, ATP-ODS-013, ATP-ODS-014 -->
- [ ] T016 [P0] Specify ISO 34505:2025 scenario acceptance specification for known-unknown and unknown-unsafe residual risk with field-monitoring feedback. Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `ATP-ODS-002`, `ATP-ODS-003`. Implements: `SYS2-ODS-006`, `HAZ-ODS-002` <!-- traces-to: SYS2-ODS-006, HAZ-ODS-002 -> REQ-ODS-SAF-001, REQ-ODS-SAF-006 -> ATP-ODS-002, ATP-ODS-003 -->
- [ ] T017 [P0] Specify separate sealed-NVM partitions and HSM key hierarchy for `ECU-AD-DSSAD` FIFO occurrence region and `ECU-SY-EDR` write-once crash region. Maps to `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008`. Implements: `HWE-ODS-001` <!-- traces-to: HWE-ODS-001 -> REQ-ODS-FUN-003, REQ-ODS-FUN-004, REQ-ODS-PRF-002, REQ-ODS-PRF-003, REQ-ODS-SAF-004 -> ATP-ODS-006, ATP-ODS-007, ATP-ODS-008 -->
- [ ] T018 [P0] Specify independent unswitched KL30 branch, separate eFuse, independent clock, isolated CAN FD transceiver and *(assumption)* 10 s hold-up for island safety and recorder commit. Maps to `REQ-ODS-ENV-002`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-003`, `ATP-ODS-010`, `ATP-ODS-011`. Implements: `HWE-ODS-002` <!-- traces-to: HWE-ODS-002 -> REQ-ODS-ENV-002, REQ-ODS-SAF-002, REQ-ODS-SAF-003 -> ATP-ODS-010, ATP-ODS-011 -->
- [ ] T019 [P0] Specify `ECU-SY-SAFE` hardware safe-state gate: dual-inverted safety state, windowed watchdog, lockstep/program-flow monitoring, direct hard-wired outputs and isolated evidence latch. Maps to `REQ-ODS-SAF-003`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002`, `ATP-ODS-010`. Implements: `HWE-ODS-003` <!-- traces-to: HWE-ODS-003 -> REQ-ODS-SAF-003, REQ-ODS-IF-005, REQ-ODS-DIA-002 -> ATP-ODS-010 -->
- [ ] T020 [P1] Specify `HPC-ADAS` dual-ADAS-SoC partition class, lockstep island interface, ECC memory, UN R10 EMC, ISO 16750 / LV 124 qualification, thermal derate hierarchy and power budgets. Maps to `REQ-ODS-PRF-001`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004`, `ATP-ODS-016`. Implements: `HWE-ODS-004` <!-- traces-to: HWE-ODS-004 -> REQ-ODS-PRF-001, REQ-ODS-ENV-001, REQ-ODS-ENV-003, REQ-ODS-ENV-004 -> ATP-ODS-016 -->

**Phase 2 gate:** **Status**: Approved.

---

## Phase 3 — SWE.1 Software Requirements and SWE.2 Software Architecture

- [ ] T021 [P0] Derive SSR for signed ISO 34503 ODD catalogue evaluation, validity bitmask, hysteresis/debounce and `ODDStatus` publication. Maps to `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-004`, `ATP-ODS-001`. Implements: `SWE1-ODS-001`, `ARCH-ODS-001` <!-- traces-to: SWE1-ODS-001, ARCH-ODS-001 -> REQ-ODS-FUN-001, REQ-ODS-PRF-001, REQ-ODS-CFG-001, REQ-ODS-CFG-004 -> ATP-ODS-001 -->
- [ ] T022 [P0] Derive SSR and SWC contract for ISO 23150 / `ara::adi::sensoritf` health ingestion, source quarantine and `SOTIFTriggerMask` computation. Maps to `REQ-ODS-FUN-002`, `REQ-ODS-SAF-006`, `REQ-ODS-IF-001`, `REQ-ODS-IF-002`, `ATP-ODS-002`, `ATP-ODS-015`. Implements: `SWE1-ODS-002`, `ARCH-ODS-002` <!-- traces-to: SWE1-ODS-002, ARCH-ODS-002 -> REQ-ODS-FUN-002, REQ-ODS-SAF-006, REQ-ODS-IF-001, REQ-ODS-IF-002 -> ATP-ODS-002, ATP-ODS-015 -->
- [ ] T023 [P0] Derive SSR and SWC contract for unknown-unsafe conservatism, L2+ fail-silent cancellation, L3 transition demand / MRM and AEBS/ADS interlock. Maps to `REQ-ODS-FUN-005`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-005`, `REQ-ODS-IF-004`, `ATP-ODS-003`, `ATP-ODS-004`, `ATP-ODS-005`, `ATP-ODS-012`. Implements: `SWE1-ODS-003`, `ARCH-ODS-003` <!-- traces-to: SWE1-ODS-003, ARCH-ODS-003 -> REQ-ODS-FUN-005, REQ-ODS-SAF-001, REQ-ODS-SAF-003, REQ-ODS-SAF-005, REQ-ODS-IF-004 -> ATP-ODS-003, ATP-ODS-004, ATP-ODS-005, ATP-ODS-012 -->
- [ ] T024 [P0] Derive SSR and SWC contract for DSSAD occurrence capture, StbM timestamping, HSM seal chain, FIFO overwrite and fail-closed recording. Maps to `REQ-ODS-FUN-003`, `REQ-ODS-PRF-002`, `REQ-ODS-SAF-004`, `REQ-ODS-DIA-002`, `REQ-ODS-DIA-003`, `ATP-ODS-006`, `ATP-ODS-007`. Implements: `SWE1-ODS-004`, `ARCH-ODS-004` <!-- traces-to: SWE1-ODS-004, ARCH-ODS-004 -> REQ-ODS-FUN-003, REQ-ODS-PRF-002, REQ-ODS-SAF-004, REQ-ODS-DIA-002, REQ-ODS-DIA-003 -> ATP-ODS-006, ATP-ODS-007 -->
- [ ] T025 [P0] Derive SSR and SWC contract for EDR pre-crash circular capture, 49 CFR 563 trigger arbitration, time-zero alignment and write-once latch. Maps to `REQ-ODS-FUN-004`, `REQ-ODS-PRF-003`, `REQ-ODS-DIA-004`, `ATP-ODS-008`. Implements: `SWE1-ODS-005`, `ARCH-ODS-005` <!-- traces-to: SWE1-ODS-005, ARCH-ODS-005 -> REQ-ODS-FUN-004, REQ-ODS-PRF-003, REQ-ODS-DIA-004 -> ATP-ODS-008 -->
- [ ] T026 [P0] Derive SSR and SWC contract for `ECU-SY-SAFE` heartbeat and dual-inverted state, security guards, `0x29` / `0x27` diagnostics, signed manifest and OTA gating. Maps to `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`, `REQ-ODS-CFG-002`, `REQ-ODS-CFG-003`, `ATP-ODS-009`, `ATP-ODS-013`, `ATP-ODS-014`. Implements: `SWE1-ODS-006`, `ARCH-ODS-006`, `ARCH-ODS-009`, `ARCH-ODS-010`, `ARCH-ODS-011`, `ARCH-ODS-012` <!-- traces-to: SWE1-ODS-006, ARCH-ODS-006, ARCH-ODS-009..012 -> REQ-ODS-SEC-001..004, REQ-ODS-DIA-001, REQ-ODS-CFG-002, REQ-ODS-CFG-003 -> ATP-ODS-009, ATP-ODS-013, ATP-ODS-014 -->
- [ ] T027 [P0] Specify E2E Profile 5 / SecOC protection, event-topic timeout ownership, StbM holdover propagation and FFI partition architecture. Maps to `REQ-ODS-IF-002`, `REQ-ODS-IF-003`, `REQ-ODS-ENV-002`, `ATP-ODS-011`, `ATP-ODS-015`. Implements: `ARCH-ODS-007`, `ARCH-ODS-008` <!-- traces-to: ARCH-ODS-007, ARCH-ODS-008 -> REQ-ODS-IF-002, REQ-ODS-IF-003, REQ-ODS-ENV-002 -> ATP-ODS-011, ATP-ODS-015 -->

**Phase 3 gate:** **Status**: Approved.

---

## Phase 4 — SWE.3 Module Detailed Design and SWE.4 Code-Level Design

- [ ] T028 [P0] Implement `MOD-ODS-001`..`004`: signed ODD catalogue init, boundary evaluation, ISO 23150-20 SOTIF trigger aggregation and unknown-unsafe veto with debounce and hysteresis. Maps to `REQ-ODS-FUN-001`, `REQ-ODS-FUN-002`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `UTP-ODS-001`, `UTP-ODS-002`. Implements: `ARCH-ODS-001`, `ARCH-ODS-002`, `MOD-ODS-001`..`004` <!-- traces-to: ARCH-ODS-001, ARCH-ODS-002, MOD-ODS-001..004 -> REQ-ODS-FUN-001, REQ-ODS-FUN-002, REQ-ODS-SAF-001, REQ-ODS-SAF-006 -> UTP-ODS-001, UTP-ODS-002 -->
- [ ] T029 [P0] Implement `MOD-ODS-005`, `MOD-ODS-008`, `MOD-ODS-010`: signed variant fallback arbiter, timebase/E2E guard and dual-inverted safe-state gate. Maps to `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-003`, `REQ-ODS-IF-002`, `UTP-ODS-003`, `UTP-ODS-006`. Implements: `ARCH-ODS-003`, `ARCH-ODS-006`, `ARCH-ODS-007`, `MOD-ODS-005`, `MOD-ODS-008`, `MOD-ODS-010` <!-- traces-to: ARCH-ODS-003, ARCH-ODS-006, ARCH-ODS-007, MOD-ODS-005, MOD-ODS-008, MOD-ODS-010 -> REQ-ODS-FUN-005, REQ-ODS-PRF-004, REQ-ODS-PRF-005, REQ-ODS-SAF-003, REQ-ODS-IF-002 -> UTP-ODS-003, UTP-ODS-006 -->
- [ ] T030 [P0] Implement `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-009`: atomic DSSAD occurrence sealer with FIFO overwrite, EDR write-once capture latch and authentication/retrieval guard. Maps to `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-SEC-002`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004`, `UTP-ODS-004`, `UTP-ODS-005`, `UTP-ODS-006`. Implements: `ARCH-ODS-004`, `ARCH-ODS-005`, `ARCH-ODS-009`, `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-009` <!-- traces-to: ARCH-ODS-004, ARCH-ODS-005, ARCH-ODS-009, MOD-ODS-006, MOD-ODS-007, MOD-ODS-009 -> REQ-ODS-FUN-003, REQ-ODS-FUN-004, REQ-ODS-SAF-004, REQ-ODS-SEC-002 -> UTP-ODS-004, UTP-ODS-005, UTP-ODS-006 -->
- [ ] T031 [P0] Implement `MOD-ODS-011` and `MOD-ODS-012` MISRA C:2025 / CERT C-oriented guards for ODD veto, fallback cancellation, atomic seal commit and write-once lock; verify static analysis and WCET. Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-002`, `UTP-ODS-007`, `UTP-ODS-008`. Implements: `MOD-ODS-004`, `MOD-ODS-005`, `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-008`, `MOD-ODS-010`, `MOD-ODS-011`, `MOD-ODS-012` <!-- traces-to: MOD-ODS-004..012 -> REQ-ODS-SAF-001, REQ-ODS-SAF-003, REQ-ODS-SAF-004, REQ-ODS-IF-002 -> UTP-ODS-007, UTP-ODS-008 -->

**Phase 4 gate:** **Status**: Approved.

---

## Phase 5 — Integration, System and Acceptance Verification

- [ ] T032 [P0] Execute `ITP-ODS-001`..`012` on target/HIL: signed ODD catalogue, ISO 23150 / ADI health, E2E/SecOC, variant arbiter, DSSAD sealing, EDR latch, `0x29` retrieval, FFI stress and UN R156 update gating. Maps to `REQ-ODS-IF-001`..`005`, `REQ-ODS-DIA-001`..`004`, `REQ-ODS-SEC-001`..`004`, `ATP-ODS-015`. Implements: `ARCH-ODS-001`..`012` <!-- traces-to: ARCH-ODS-001..012 -> REQ-ODS-IF-001..005, REQ-ODS-DIA-001..004, REQ-ODS-SEC-001..004 -> ITP-ODS-001..012, ATP-ODS-015 -->
- [ ] T033 [P0] Execute `STP-ODS-001`..`012`: ODD/timing HIL, sensor and timebase fault injection, L2+/L3 fallback and switchover, DSSAD/EDR NVM isolation, SOTIF scenario campaign, DFA/FFI audit, security penetration and environmental qualification. Maps to `REQ-ODS-SAF-001`..`006`, `REQ-ODS-PRF-001`..`005`, `REQ-ODS-ENV-001`..`004`, `ATP-ODS-003`, `ATP-ODS-011`, `ATP-ODS-013`, `ATP-ODS-016`. Implements: `SYS2-ODS-001`..`006`, `HWE-ODS-001`..`004` <!-- traces-to: SYS2-ODS-001..006, HWE-ODS-001..004 -> REQ-ODS-SAF-001..006, REQ-ODS-PRF-001..005, REQ-ODS-ENV-001..004 -> STP-ODS-001..012 -->
- [ ] T034 [P0] Execute `ATP-ODS-001`..`016` vehicle/proving-ground acceptance across all 14 `UC-ODS-*` use cases, including ISO 34505:2025 unknown-unsafe scenario sign-off and UN R157 Rev.1 clause-8 forensic retrieval. Maps to all `REQ-ODS-*` and `HAZ-ODS-001`..`010`. Implements: `SYS-ODS-001`..`010`, `DOM-ODS-001`..`004` <!-- traces-to: DOM-ODS-001..004, SYS-ODS-001..010 -> REQ-ODS-ALL -> ATP-ODS-001..016 -->

**Phase 5 gate:** **Status**: Approved.

---

## Phase 6 — Traceability, Reality Cross-Check and Sign-Off

- [ ] T035 [P0] Complete [traceability-matrix.md](./traceability-matrix.md) forward and backward coverage for all 37 `REQ-ODS-*` requirements, 16 ATPs, 12 STPs, 12 ITPs, 8 UTPs and the 12 canonical anchors; verify zero orphan IDs. Maps to `REQ-ODS-ALL`. Implements: `ATP-ODS-001`..`016` <!-- traces-to: ATP-ODS-001..016 -> REQ-ODS-ALL -> traceability-matrix.md -->
- [ ] T036 [P0] Complete [level-chain.md](./level-chain.md) across `DOM` to `SWE.4` with paired ATP/STP/ITP/UTP, `**Status**: Approved` gates, explicit `**Implements**:` directives and open calibration ledger; sign off [design.md](./design.md) and [plan.md](./plan.md). Maps to `REQ-ODS-SAF-001`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-004`. Implements: `MOD-ODS-011`, `MOD-ODS-012` <!-- traces-to: MOD-ODS-011, MOD-ODS-012 -> REQ-ODS-SAF-001, REQ-ODS-SAF-002, REQ-ODS-SAF-004 -> level-chain.md -->

**Phase 6 gate:** **Status**: Approved.

---

## Reality Cross-Check

- Every numeric threshold not explicitly sourced in [specification.md](./specification.md) §2 is *(illustrative)* or *(assumption)* and is logged as an open calibration gap in [level-chain.md](./level-chain.md).
- `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions, not rows in the frozen 153-ID census; `SAFETY-ISLAND` is the canonical host token.
- Production L2+ fail-silent cancellation is the boundary; no task claims production L3/L4 fail-operational certification.
- Two `websearch` calls failed due to anonymous-keyless access unavailability (HTTP 429 class); `ctx_index` fallback retrieved ISO 21448:2022 and ISO 26262-9:2018 sample PDFs, AUTOSAR CP R24-11 Dcm and eCFR 563.5/563.9 on 2026-12-26.
- No exact-token forbidden proprietary organisation or vendor name appears in this page; `cockpit` is used only as the neutral HMI domain substring where referenced.

## References

1. ISO 21448:2022, ISO 34503:2023, ISO 34505:2025 — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
2. UNECE UN R157 Rev.1 clause 8 and §§5.4–5.5, UN R152 Supp 6 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` · `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
3. 49 CFR 563.5–563.9, UN R160 01 series — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.9` · `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` — accessed 2026-12-26.
4. ISO 26262-9:2018, ISO 14229-1:2026, AUTOSAR CP R24-11 Dcm, ISO/SAE 21434:2021, UN R155/R156 — `https://www.iso.org/standard/68391.html` · `https://www.iso.org/standard/87962.html` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` — accessed 2026-12-26.
5. [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md), [ECU-AD-ODD](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE](../../ecus/ecu-sy-safe.md), [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
