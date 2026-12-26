<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-FUN-007, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004, ATP-HV-FUN-001, ATP-HV-SAF-001, HAZ-HV-01, SYS-HV-001, SYS-HV-002, ARCH-HV-001, ARCH-HV-002, MOD-HV-001, MOD-HV-002, MOD-HV-003, MOD-HV-004, MOD-HV-005, MOD-HV-006 -->

# Tasks: HV Battery Thermal-Runaway Detection, Isolation and Controlled Propulsion Derate

**Branch**: `research/domain-ecu-vmodel-deep-research` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Status**: Approved  
**Plan**: [plan.md](./plan.md) · **Design**: [design.md](./design.md) · **Traceability**: [traceability-matrix.md](./traceability-matrix.md) · **Level chain**: [level-chain.md](./level-chain.md)

Each task is ordered by V-Model phase, checkable, and carries explicit `Implements:` directives naming the upstream `REQ-HV-*`, `SYS-*`, `ARCH-*`, `MOD-*` and paired `ATP-HV-*` / `STP-HV-*` / `ITP-HV-*` / `UTP-HV-*` IDs. Checked boxes denote approved specification artefacts; unchecked boxes denote implementation and verification work released under these approved gates.

---

## Phase 0 — SYS.1 Item Definition and Safety Goals

**Gate**: **Status**: Approved

- [x] `T-HV-SYS1-01` Define item boundary, ODD and operating states across `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-CH-BBW`, `ZCU-FL/FR/RL/RR` and `HPC-CENTRAL`. `Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, SYS-HV-001, UC-HV-01, UC-HV-02, UC-HV-03` · `ATP-HV-FUN-001, ATP-HV-FUN-002, ATP-HV-FUN-003`
- [x] `T-HV-SYS1-02` Complete HARA and derive Safety Goals SG1–SG4 with ASIL D *(illustrative pending OEM HARA)*, FTTI budget *(illustrative: <= 20 ms)* and safe-state definition; document the ISO 26262-3 scope boundary versus ISO 6469-3 / UN R100. `Implements: REQ-HV-SAF-001, REQ-HV-SAF-005, SYS-HV-002, HAZ-HV-01, HAZ-HV-05, HAZ-HV-06, HAZ-HV-07` · `ATP-HV-SAF-001, ATP-HV-SAF-005, ATP-HV-PERF-003`
- [x] `T-HV-SYS1-03` Document warning-trigger parameters (temperature, voltage, current, rise rate) and warning-system description for type approval per UN R100 paragraph 6.15.1.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26. `Implements: REQ-HV-CFG-003, REQ-HV-SAF-005, SYS-HV-001` · `ATP-HV-CFG-003, ATP-HV-SAF-005`
- [x] `T-HV-SYS1-04` Define acceptance criteria `ATP-HV-FUN-001`..`ATP-HV-ENV-004` and paired system test scope `STP-HV-001`..`STP-HV-005`. `Implements: REQ-HV-FUN-001 .. REQ-HV-ENV-004, SYS-HV-001, SYS-HV-002` · `ATP-HV-FUN-001 .. ATP-HV-ENV-004`

---

## Phase 1 — SYS.2 System Architecture and TSR Allocation

**Gate**: **Status**: Approved

- [x] `T-HV-SYS2-01` Allocate detection, graded derate, contactor sequencing, cooling arbitration, friction fill, warning and diagnostics to canonical IDs and verify G1/G2/G3/G4 placement: no G1 safe-state loop depends on `HPC-CENTRAL` or `ZCU-*`. `Implements: REQ-HV-FUN-004, REQ-HV-FUN-007, REQ-HV-SAF-003, REQ-HV-SAF-006, SYS-HV-003, HAZ-HV-03, HAZ-HV-08` · `ATP-HV-SAF-003, ATP-HV-SAF-006, STP-HV-003`
- [x] `T-HV-SYS2-02` Specify ASIL decomposition `ASIL B(D) + ASIL B(D)` *(illustrative ISO 26262-9 Table 1)* between `ECU-PT-BMS` and `ECU-SY-SAFE` + `ECU-PT-HV-JB`, with DFA independence evidence plan and hardware metrics retained at parent ASIL D. `Implements: REQ-HV-SAF-002, REQ-HV-SAF-003, SYS-HV-003, HAZ-HV-08` · `ATP-HV-SAF-002, STP-HV-002`
- [x] `T-HV-SYS2-03` Allocate end-to-end timing: precursor-to-zero-torque FTTI, hard-wired cut, gate-off/contactor guard interval and UDS P2 timing *(all illustrative except ISO 14229-2 P2 values)*. `Implements: REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, SYS-HV-004` · `ATP-HV-PERF-001 .. ATP-HV-PERF-005, STP-HV-004`
- [x] `T-HV-SYS2-04` Perform TARA for diagnostic, DoIP, OTA and charging interfaces; define SecOC/E2E, MACsec, `0x29`/`0x27` roles, EVCC TLS 1.3 abort and EDR security logging. `Implements: REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, SYS-HV-005, HAZ-HV-11, HAZ-HV-12` · `ATP-HV-SEC-001 .. ATP-HV-SEC-004, STP-HV-005`

---

## Phase 2 — HWE Hardware Requirements and Architecture

**Gate**: **Status**: Approved

- [ ] `T-HV-HWE-01` Implement independent supply, clock and hard-wired shutdown channel in `ECU-SY-SAFE` to `ECU-PT-HV-JB` and `ECU-PT-MCU` with dual-inverted enable/disable *(illustrative)*. `Implements: REQ-HV-SAF-003, REQ-HV-IF-003, REQ-HV-FUN-007, ARCH-HV-HW-001` · `ATP-HV-SAF-003, ATP-HV-IF-003, STP-HV-HWE-001`
- [ ] `T-HV-HWE-02` Design cell-monitor daisy-chain acquisition, isolation measurement (100 Ω/V DC / 500 Ω/V AC limit detection), HVIL loop, precharge 5τ and active-discharge path per ISO 6469-3:2021 [ISO](https://www.iso.org/standard/81746.html), accessed 2026-12-26. `Implements: REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-PERF-004, ARCH-HV-HW-002` · `ATP-HV-IF-002, ATP-HV-IF-003, ATP-HV-PERF-004, STP-HV-HWE-002`
- [ ] `T-HV-HWE-03` Qualify 12 V critical-rail architecture (`ECU-EN-DCDC` + zonal eFuse selective shedding) to ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min and load dump [preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), accessed 2026-12-26. `Implements: REQ-HV-ENV-001, REQ-HV-ENV-004, ARCH-HV-HW-003` · `ATP-HV-ENV-001, ATP-HV-ENV-004, STP-HV-HWE-003`
- [ ] `T-HV-HWE-04` Qualify UN R10 07-series immunity without spurious contactor opening or missed precursor detection [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26. `Implements: REQ-HV-ENV-002, ARCH-HV-HW-002` · `ATP-HV-ENV-002, STP-HV-HWE-002`

---

## Phase 3 — SWE.1 Software Requirements

**Gate**: **Status**: Approved

- [x] `T-HV-SWE1-01` Specify SSR for CRC, E2E/SecOC, timeout, plausibility, two-channel corroboration and safe-default substitution before any actuation. `Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-IF-001, REQ-HV-IF-002, ARCH-HV-SW-001` · `ATP-HV-IF-001, ATP-HV-IF-002, STP-HV-SWE1-001`
- [x] `T-HV-SWE1-02` Specify SSR for zero-torque ceiling propagation, regen inhibit and friction-fill contract to `ECU-CH-BBW`. `Implements: REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-SAF-004, ARCH-HV-SW-001` · `ATP-HV-FUN-004, ATP-HV-SAF-004, STP-HV-SWE1-001`
- [x] `T-HV-SWE1-03` Specify diagnostic SSR: `0x29` PKI role authentication coexisting with `0x27`, Dem freeze-frame fields, FiM inhibition and CRC-checked variant loading. `Implements: REQ-HV-DIA-001 .. REQ-HV-DIA-005, REQ-HV-CFG-001 .. REQ-HV-CFG-003, REQ-HV-SEC-002, ARCH-HV-SW-002` · `ATP-HV-DIA-001 .. ATP-HV-DIA-005, ATP-HV-CFG-001 .. ATP-HV-CFG-003, STP-HV-SWE1-002`

---

## Phase 4 — SWE.2 Software Architecture and Integration Tests

**Gate**: **Status**: Approved

- [ ] `T-HV-SWE2-01` Partition AUTOSAR Classic SWCs `SWC-HV-PRECURSOR`, `SWC-HV-DERATE`, `SWC-HV-CONTACTOR-SEQ`, `SWC-HV-THM-ARB`, `SWC-HV-BRAKE-FILL`, `SWC-HV-DIAG-AUTH` over RTE/VFB with BSW Com/E2E/SecOC/Dcm/Dem/FiM/NvM/WdgM. `Implements: REQ-HV-FUN-004, REQ-HV-FUN-007, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-DIA-003, ARCH-HV-001` · `ATP-HV-DIA-003, ITP-HV-001`
- [ ] `T-HV-SWE2-02` Configure Classic-to-Adaptive boundary at `HPC-CENTRAL` / `ZCU-*` for SOME/IP thermal arbitration, warning coordination and DoIP UDS gateway, preserving local ASIL-D authority. `Implements: REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-003, REQ-HV-IF-004, ARCH-HV-002` · `ATP-HV-SAF-006, ATP-HV-SEC-001, ITP-HV-002`
- [ ] `T-HV-SWE2-03` Execute integration tests `ITP-HV-001`..`ITP-HV-006`: RTE wiring, bus protection, Dem/FiM inhibition, zone/HPC fallback, HV gate-off and active-discharge sequencing, EVCC abort and UDS routing. `Implements: ARCH-HV-001, ARCH-HV-002, MOD-HV-001, MOD-HV-002, MOD-HV-003, MOD-HV-004, MOD-HV-005, MOD-HV-006` · `ITP-HV-001 .. ITP-HV-006`

---

## Phase 5 — SWE.3 Module Design and Unit Tests

**Gate**: **Status**: Approved

- [ ] `T-HV-SWE3-01` Implement `MOD-HV-001` (`HvPrecursor_Evaluate`) with debounce, rise-rate filter, two-channel corroboration and ISO 6469-3 / UN R100 isolation comparison. `Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-IF-002, REQ-HV-CFG-003, MOD-HV-001` · `ATP-HV-FUN-001 .. ATP-HV-FUN-003, UTP-HV-001-A, UTP-HV-001-B`
- [ ] `T-HV-SWE3-02` Implement `MOD-HV-002` (`HvDerate_Step`) with monotonic torque ceiling, regen inhibit and E2E/SecOC freshness checks. `Implements: REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-PERF-001, REQ-HV-SEC-001, MOD-HV-002` · `ATP-HV-FUN-004, ATP-HV-PERF-001, UTP-HV-002-A, UTP-HV-002-B`
- [ ] `T-HV-SWE3-03` Implement `MOD-HV-003` (`HvContactor_Sequence`) with gate-off-before-open guard, active discharge, dual-inverted enables and dual-channel feedback agreement. `Implements: REQ-HV-FUN-007, REQ-HV-PERF-002, REQ-HV-PERF-004, REQ-HV-IF-003, REQ-HV-SAF-003, MOD-HV-003` · `ATP-HV-FUN-007, ATP-HV-PERF-002, ATP-HV-PERF-004, UTP-HV-003-A, UTP-HV-003-B, UTP-HV-003-C`
- [ ] `T-HV-SWE3-04` Implement `MOD-HV-004` (`HvThermal_Arbitrate`) with battery-loop priority, coolant flow window and `ECU-EN-CTHERM` PTC shedding. `Implements: REQ-HV-FUN-006, REQ-HV-ENV-003, REQ-HV-CFG-001, REQ-HV-CFG-002, MOD-HV-004` · `ATP-HV-FUN-006, ATP-HV-ENV-003, ATP-HV-CFG-001, ATP-HV-CFG-002, UTP-HV-004-A, UTP-HV-004-B`
- [ ] `T-HV-SWE3-05` Implement `MOD-HV-005` (`HvBrakeFill_Run`) friction-fill compensation on regen inhibit with E2E validation. `Implements: REQ-HV-FUN-005, REQ-HV-SAF-004, MOD-HV-005` · `ATP-HV-SAF-004, UTP-HV-005-A`
- [ ] `T-HV-SWE3-06` Implement `MOD-HV-006` (`HvDiagAuth_Dispatch`) with `0x29` PKI role auth, `0x27` legacy coexistence, NRC generation, FiM inhibition and EDR lockout release. `Implements: REQ-HV-SEC-002, REQ-HV-SEC-004, REQ-HV-DIA-001 .. REQ-HV-DIA-005, MOD-HV-006` · `ATP-HV-SEC-002, ATP-HV-SEC-004, ATP-HV-DIA-003, ATP-HV-DIA-005, UTP-HV-006-A, UTP-HV-006-B`

---

## Phase 6 — SWE.4 Code Implementation and Static Verification

**Gate**: **Status**: Approved

- [ ] `T-HV-SWE4-01` Implement C99 safety guards per [design.md](./design.md) §9: static allocation, bounded loops, explicit initialisation, dual-inverted enables, E2E check before actuation and Dem report on fault. `Implements: REQ-HV-FUN-007, REQ-HV-SAF-003, REQ-HV-IF-003, MOD-HV-003` · `UTP-HV-003-A, UTP-HV-003-B, UTP-HV-003-C`
- [ ] `T-HV-SWE4-02` Run MISRA C:2012 / CERT C static analysis, MC/DC unit coverage, bit-flip and stuck-at fault injection, and linker-map check for absence of dynamic allocation. `Implements: REQ-HV-SAF-002, REQ-HV-IF-002, REQ-HV-IF-003, MOD-HV-001, MOD-HV-002, MOD-HV-003, MOD-HV-004, MOD-HV-005, MOD-HV-006` · `UTP-HV-001-A .. UTP-HV-006-B`
- [ ] `T-HV-SWE4-03` Verify signed, CRC-checked variant calibration load for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, including mismatch inhibition. `Implements: REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, MOD-HV-001, MOD-HV-004` · `ATP-HV-CFG-001, ATP-HV-CFG-002, ATP-HV-CFG-003, UTP-HV-004-B`

---

## Phase 7 — System and Acceptance Verification

**Gate**: **Status**: Approved

- [ ] `T-HV-VER-01` Execute `STP-HV-001`..`STP-HV-005` on full-vehicle HIL including zone power-cut, HPC power-cut, independent-supply cut, SecOC/MACsec fuzzing and UDS auth matrix. `Implements: SYS-HV-001 .. SYS-HV-005, ARCH-HV-HW-001 .. ARCH-HV-SW-002` · `ATP-HV-PERF-002, ATP-HV-SAF-002, ATP-HV-SAF-003, ATP-HV-SAF-006, ATP-HV-SEC-001 .. ATP-HV-SEC-004`
- [ ] `T-HV-VER-02` Validate warning timing and type-approval evidence against UN R100 05 series 6.15.1, 6.15.1.1, 6.15.3.4 (5-minute egress margin) and tell-tale lamp check per 5.2.3 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26. `Implements: REQ-HV-PERF-003, REQ-HV-SAF-005, SYS-HV-002` · `ATP-HV-PERF-003, ATP-HV-SAF-005`
- [ ] `T-HV-VER-03` Validate ISO 15118-20 charging abort over TLS 1.3 mutual X.509 with EVCC as TLS client [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26, and rejection of `-20` over TLS 1.2. `Implements: REQ-HV-SEC-003, REQ-HV-FUN-006, SYS-HV-005` · `ATP-HV-SEC-003, ATP-HV-FUN-006`
- [ ] `T-HV-VER-04` Run UDS conformance suite for `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x84`, `0x85`, including P2 timing, NRC `0x33`/`0x35`/`0x36`/`0x37`, generic auth NRC and Dem/FiM inhibition. `Implements: REQ-HV-DIA-001 .. REQ-HV-DIA-005, REQ-HV-SEC-002, REQ-HV-SEC-004, MOD-HV-006` · `ATP-HV-DIA-001 .. ATP-HV-DIA-005, ATP-HV-SEC-002`
- [ ] `T-HV-VER-05` Execute HIL thermal and electrical tests for ISO 16750-2 code A, UN R10 07-series immunity, coolant flow window and 12 V critical-rail preservation. `Implements: REQ-HV-ENV-001 .. REQ-HV-ENV-004, ARCH-HV-HW-002, ARCH-HV-HW-003` · `ATP-HV-ENV-001 .. ATP-HV-ENV-004`
- [ ] `T-HV-VER-06` Close calibration ledger in [specification.md](./specification.md) §8 and record all waived or open items in [traceability-matrix.md](./traceability-matrix.md). `Implements: REQ-HV-CFG-003, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-PERF-001 .. REQ-HV-PERF-004, HAZ-HV-01 .. HAZ-HV-14` · `ATP-HV-SAF-001, ATP-HV-SAF-002, ATP-HV-PERF-001 .. ATP-HV-PERF-004`

---

## Task-to-Artifact Summary

| Phase | Tasks | Primary work product | Gate |
|---|---|---|---|
| SYS.1 | `T-HV-SYS1-01`..`04` | `SYS-HV-001`, `SYS-HV-002` | **Status**: Approved |
| SYS.2 | `T-HV-SYS2-01`..`04` | `SYS-HV-003`..`005` | **Status**: Approved |
| HWE | `T-HV-HWE-01`..`04` | `ARCH-HV-HW-001`..`003` | **Status**: Approved |
| SWE.1 | `T-HV-SWE1-01`..`03` | `ARCH-HV-SW-001`, `ARCH-HV-SW-002` | **Status**: Approved |
| SWE.2 | `T-HV-SWE2-01`..`03` | `ARCH-HV-001`, `ARCH-HV-002`, `ITP-HV-001`..`006` | **Status**: Approved |
| SWE.3 | `T-HV-SWE3-01`..`06` | `MOD-HV-001`..`006`, `UTP-HV-001-A`..`006-B` | **Status**: Approved |
| SWE.4 | `T-HV-SWE4-01`..`03` | C guards, static analysis, variant CRC | **Status**: Approved |
| Verification | `T-HV-VER-01`..`06` | `STP-HV-*`, `ATP-HV-*`, calibration closure | **Status**: Approved |
