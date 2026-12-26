<!-- **Implements**: REQ-CHG-FUN-001 .. REQ-CHG-FUN-007, REQ-CHG-PER-001 .. REQ-CHG-PER-005, REQ-CHG-SAF-001 .. REQ-CHG-SAF-006, REQ-CHG-SEC-001 .. REQ-CHG-SEC-004, REQ-CHG-DIA-001 .. REQ-CHG-DIA-005, REQ-CHG-CFG-001 .. REQ-CHG-CFG-004, REQ-CHG-IF-001 .. REQ-CHG-IF-005, REQ-CHG-ENV-001 .. REQ-CHG-ENV-004, ATP-CHG-*, STP-CHG-*, ITP-CHG-*, UTP-CHG-* -->

# Tasks: HV Conductive Charging, V2G / DER, MCS and WPT with FOD / LOD

**Status**: Approved  
**Branch**: `research/complete-ecu-vcycle-and-architecture` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Plan**: [plan.md](./plan.md) · **Design**: [design.md](./design.md) · **Traceability**: [traceability-matrix.md](./traceability-matrix.md) · **Level chain**: [level-chain.md](./level-chain.md)  

Each task is ordered by V-Model phase, checkable, and carries explicit `**Implements**:` directives naming upstream `REQ-CHG-*`, `DOM-CHG-*`, `SYS-CHG-*`, `ARCH-CHG-*`, `MOD-CHG-*` and paired `ATP-CHG-*` / `STP-CHG-*` / `ITP-CHG-*` / `UTP-CHG-*` IDs. Checked boxes denote approved specification artefacts; unchecked boxes denote implementation and verification work released under these approved gates.

---

## Phase 0 — SYS.1 Item Definition and Safety Goals

**Status**: Approved

- [x] `T-CHG-SYS1-01` Define vehicle boundary for AC/DC conductive charging, MCS, WPT and V2G/DER export; place off-board SECC and UL 2202 EVSE cabinet outside vehicle scope. **Implements**: `DOM-CHG-001`, `SYS1-CHG-001`, `REQ-CHG-FUN-001`, `REQ-CHG-FUN-004`, `REQ-CHG-FUN-005`, `HAZ-CHG-01` · `STP-CHG-001`, `ATP-CHG-FUN-001`
- [x] `T-CHG-SYS1-02` Register Safety Goals SG1–SG5 and hazards `HAZ-CHG-01..12` across shock, fire, islanding, MCS thermal, WPT FOD/LOD and battery runaway. **Implements**: `REQ-CHG-SAF-001`, `REQ-CHG-SAF-002`, `REQ-CHG-SAF-003`, `REQ-CHG-SAF-004`, `REQ-CHG-SAF-005`, `HAZ-CHG-01` .. `HAZ-CHG-12` · `ATP-CHG-SAF-001`, `ATP-CHG-SAF-005`, `STP-CHG-001`
- [x] `T-CHG-SYS1-03` Bind primary standards baselines and variant applicability (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, `VAR-HDV-MCS-001`, `VAR-HDV-MCS-002`). **Implements**: `DOM-CHG-002`, `DOM-CHG-003`, `DOM-CHG-004`, `REQ-CHG-CFG-001`, `UC-CHG-14` · `ATP-CHG-CFG-001`, `STP-CHG-001`

---

## Phase 1 — SYS.2 System Architecture and TSR Allocation

**Status**: Approved

- [x] `T-CHG-SYS2-01` Allocate multi-party enable gate across `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-EFUSE`, `ECU-SY-SAFE` and `ECU-PT-HV-JB`. **Implements**: `SYS2-CHG-001`, `REQ-CHG-FUN-002`, `REQ-CHG-FUN-003`, `REQ-CHG-FUN-006`, `REQ-CHG-FUN-007`, `HAZ-CHG-07` · `STP-CHG-002`, `ITP-CHG-001`
- [x] `T-CHG-SYS2-02` Decide `ASIL B(D) + ASIL B(D)` decomposition *(illustrative)*, FTTI budgets, DFA independence and `C_CHG_FOD_FTTI_MS` derivation method; reject `< 50 ms` / `< 20 ms` FOD targets as non-normative. **Implements**: `SYS2-CHG-002`, `SYS2-CHG-004`, `REQ-CHG-SAF-006`, `REQ-CHG-PER-001`, `REQ-CHG-PER-004`, `HAZ-CHG-07` · `STP-CHG-003`, `STP-CHG-005`, `ATP-CHG-SAF-006`
- [x] `T-CHG-SYS2-03` Specify EVCC ↔ SECC, CAN FD, SOME/IP, 10BASE-T1S and hard-wired inhibit interface contracts. **Implements**: `SYS2-CHG-003`, `REQ-CHG-IF-001` .. `REQ-CHG-IF-005`, `REQ-CHG-SEC-001`, `REQ-CHG-SEC-003` · `STP-CHG-004`, `ATP-CHG-IF-001` .. `ATP-CHG-IF-005`

---

## Phase 2 — HWE Hardware Requirements and Architecture

**Status**: Approved

- [x] `T-CHG-HWE-01` Specify `ECU-EN-IMD` dual isolation channels (100 Ω/V DC / 500 Ω/V AC), `ECU-PT-HV-JB` precharge/active discharge/weld detection and `ECU-SY-SAFE` independent supply and hard-wired cut. **Implements**: `HWE-CHG-001`, `REQ-CHG-IF-002`, `REQ-CHG-SAF-001`, `REQ-CHG-SAF-005`, `HAZ-CHG-02` · `STP-CHG-HWE-001`, `ATP-CHG-IF-002`, `ATP-CHG-SAF-001`
- [x] `T-CHG-HWE-02` Specify IEC TS 63379:2026 redundant contact-tube/cable thermal channels and SAE J2954 MOD coil array, LOD pod, residual-field probe. **Implements**: `HWE-CHG-002`, `REQ-CHG-IF-004`, `REQ-CHG-IF-005`, `REQ-CHG-SAF-003`, `REQ-CHG-SAF-004`, `HAZ-CHG-04`, `HAZ-CHG-05` · `STP-CHG-HWE-002`, `ATP-CHG-IF-004`, `ATP-CHG-IF-005`
- [x] `T-CHG-HWE-03` Specify `ECU-EN-EFUSE` I2t selective coordination, ISO 16750-2:2023 code A, UN R10, SAE J2954 EMC/EMF and -30 °C to +40 °C MCS ambient. **Implements**: `HWE-CHG-003`, `REQ-CHG-ENV-001` .. `REQ-CHG-ENV-004`, `REQ-CHG-FUN-007`, `HAZ-CHG-10`, `HAZ-CHG-11` · `STP-CHG-HWE-003`, `ATP-CHG-ENV-001` .. `ATP-CHG-ENV-004`
- [ ] `T-CHG-HWE-04` Qualify `ECU-EN-PYRO` independent trigger path and `ECU-EN-V2G` AC disconnect output on independent supply/clock. **Implements**: `HWE-CHG-004`, `REQ-CHG-SAF-002`, `REQ-CHG-SAF-005`, `HAZ-CHG-03`, `HAZ-CHG-06` · `STP-CHG-HWE-004`, `ATP-CHG-SAF-002`, `ATP-CHG-SAF-005`

---

## Phase 3 — SWE.1 Software Requirements

**Status**: Approved

- [x] `T-CHG-SWE1-01` Specify EVCC SSR: TLS 1.3 mutual X.509, EXI schema validation, PnC certificate chain/OCSP, Amd 1 `AC_DER_IEC` / `AC_DER_SAE` / `MCS` / `MCS_BPT` namespace selection, `SessionStop` on safety event. **Implements**: `SWE1-CHG-001`, `REQ-CHG-SEC-001`, `REQ-CHG-IF-001`, `REQ-CHG-FUN-006`, `ARCH-CHG-002` · `STP-CHG-SWE1-001`, `UTP-CHG-001-A`
- [x] `T-CHG-SWE1-02` Specify local protection SSR for CP/PP, IMD, MCS dual thermal derate, V2G passive+active anti-islanding, MOD/FOD/LOD, field-decay latch and pyro two-channel trigger. **Implements**: `SWE1-CHG-002`, `REQ-CHG-FUN-001` .. `REQ-CHG-FUN-005`, `REQ-CHG-SAF-002` .. `REQ-CHG-SAF-005`, `ARCH-CHG-001` · `STP-CHG-SWE1-002`, `UTP-CHG-002-A` .. `UTP-CHG-005-B`
- [x] `T-CHG-SWE1-03` Specify diagnostic and security SSR: UDS `0x29` PKI role authentication coexisting with legacy `0x27` SecurityAccess, Dem freeze frames, FiM inhibition, E2E/SecOC safe-default substitution and CRC-checked NvM coding. **Implements**: `SWE1-CHG-003`, `REQ-CHG-DIA-001` .. `REQ-CHG-DIA-005`, `REQ-CHG-SEC-002` .. `REQ-CHG-SEC-004`, `REQ-CHG-CFG-002` .. `REQ-CHG-CFG-004`, `ARCH-CHG-003` · `STP-CHG-SWE1-003`, `UTP-CHG-006-A`, `UTP-CHG-008-B`

---

## Phase 4 — SWE.2 Software Architecture and Integration Tests

**Status**: Approved

- [ ] `T-CHG-SWE2-01` Partition AUTOSAR CP SWCs `SWC-CHG-CCM-PILOT`, `SWC-CHG-OBC-PFC`, `SWC-CHG-MCS-COUPL`, `SWC-CHG-V2G-GRID`, `SWC-CHG-WPTFOD-MOD`, `SWC-CHG-WPTFOD-LOD`, `SWC-CHG-IMD-MON`, `SWC-CHG-PYRO-DIS`, `SWC-CHG-EFUSE-PROT`, `SWC-CHG-BMS-LIM` over RTE/VFB with Com/E2E/SecOC/Dcm/Dem/FiM/NvM/WdgM. **Implements**: `ARCH-CHG-001`, `REQ-CHG-FUN-001` .. `REQ-CHG-FUN-007`, `REQ-CHG-IF-003` · `ITP-CHG-001`
- [ ] `T-CHG-SWE2-02` Configure CP-to-AP boundary at isolated `HPC-CENTRAL` partition for `ECU-EN-ISO15118` EVCC with SOME/IP + MACsec and no direct contactor/pyro write path. **Implements**: `ARCH-CHG-002`, `REQ-CHG-SEC-001`, `REQ-CHG-SEC-003`, `REQ-CHG-IF-001`, `REQ-CHG-IF-003` · `ITP-CHG-002`
- [ ] `T-CHG-SWE2-03` Execute integration tests `ITP-CHG-001` .. `ITP-CHG-006`: RTE wiring, EVCC session abort, V2G island trip, MCS thermal derate, WPT MOD/LOD field decay, DoIP UDS routing and FiM inhibition. **Implements**: `ARCH-CHG-001`, `ARCH-CHG-002`, `ARCH-CHG-003`, `MOD-CHG-001` .. `MOD-CHG-008` · `ITP-CHG-001` .. `ITP-CHG-006`

---

## Phase 5 — SWE.3 Module Design and Unit Tests

**Status**: Approved

- [ ] `T-CHG-SWE3-01` Implement `MOD-CHG-001` (`ChgEvcc_SessionManage`) and `MOD-CHG-002` (`ChgCcm_PilotValidate`) with TLS/EXI and CP/PP plausibility. **Implements**: `REQ-CHG-FUN-001`, `REQ-CHG-SEC-001`, `REQ-CHG-IF-001`, `MOD-CHG-001`, `MOD-CHG-002` · `UTP-CHG-001-A`, `UTP-CHG-002-A`, `UTP-CHG-002-B`
- [ ] `T-CHG-SWE3-02` Implement `MOD-CHG-003` (`ChgBms_EnvelopeMin`), `MOD-CHG-004` (`ChgMcs_ThermalDerate`) and `MOD-CHG-005` (`ChgV2G_GridPermit`) with monotonic minima and diverse islanding detection. **Implements**: `REQ-CHG-FUN-002` .. `REQ-CHG-FUN-004`, `REQ-CHG-PER-002`, `REQ-CHG-PER-003`, `REQ-CHG-SAF-002`, `REQ-CHG-SAF-003`, `MOD-CHG-003` .. `MOD-CHG-005` · `UTP-CHG-003-A`, `UTP-CHG-004-A`, `UTP-CHG-005-A`, `UTP-CHG-005-B`
- [ ] `T-CHG-SWE3-03` Implement `MOD-CHG-006` (`ChgFod_TripAndDecay`), `MOD-CHG-007` (`ChgImdPyro_Supervise`) and `MOD-CHG-008` (`ChgEfuseDiag_Arbitrate`) with dual-inverted inhibits and forensic latching. **Implements**: `REQ-CHG-PER-004`, `REQ-CHG-SAF-001`, `REQ-CHG-SAF-004`, `REQ-CHG-SAF-005`, `REQ-CHG-DIA-004`, `REQ-CHG-ENV-004`, `MOD-CHG-006` .. `MOD-CHG-008` · `UTP-CHG-006-A`, `UTP-CHG-006-B`, `UTP-CHG-007-A`, `UTP-CHG-008-A`

---

## Phase 6 — SWE.4 Code Implementation and Static Verification

**Status**: Approved

- [ ] `T-CHG-SWE4-01` Implement `SWE4-CHG-001` `Chg_EnableGate_Guard()` per [design.md](./design.md) §9 with dual-inverted enables, E2E checks, IMD/HVIL/FOD/grid gating, bounded loops and no dynamic allocation. **Implements**: `REQ-CHG-PER-001`, `REQ-CHG-SAF-001`, `REQ-CHG-SAF-006`, `REQ-CHG-IF-002`, `REQ-CHG-IF-005`, `SWE4-CHG-001` · `UTP-CHG-008-A`, `UTP-CHG-008-B`, MISRA C / CERT C static analysis
- [ ] `T-CHG-SWE4-02` Achieve MC/DC on ASIL-D protection branches and execute bit-flip injection on enable words and inhibit comparators. **Implements**: `REQ-CHG-SAF-006`, `REQ-CHG-SEC-003`, `SWE4-CHG-001` · `UTP-CHG-008-B`, `ITP-CHG-006`

---

## Phase 7 — System and Acceptance Verification

**Status**: Approved

- [ ] `T-CHG-VER-01` Execute `ATP-CHG-FUN-001` .. `ATP-CHG-FUN-007`, `ATP-CHG-PER-001` .. `ATP-CHG-PER-005` on HIL, grid simulator, GA/VA WPT bench and MCS thermal chamber. **Implements**: `REQ-CHG-FUN-001` .. `REQ-CHG-FUN-007`, `REQ-CHG-PER-001` .. `REQ-CHG-PER-005`, `UC-CHG-01` .. `UC-CHG-12` · `ATP-CHG-FUN-001` .. `ATP-CHG-PER-005`
- [ ] `T-CHG-VER-02` Execute `ATP-CHG-SAF-001` .. `ATP-CHG-SAF-006`, `ATP-CHG-SEC-001` .. `ATP-CHG-SEC-004`, `ATP-CHG-DIA-001` .. `ATP-CHG-DIA-005`, `ATP-CHG-CFG-001` .. `ATP-CHG-CFG-004`, `ATP-CHG-ENV-001` .. `ATP-CHG-ENV-004`, including DFA/FTA, ISO 15118-20 conformance, UDS `0x29`/`0x27` matrix and EMC/transient lab. **Implements**: `REQ-CHG-SAF-001` .. `REQ-CHG-ENV-004`, `HAZ-CHG-01` .. `HAZ-CHG-12` · `ATP-CHG-SAF-001` .. `ATP-CHG-ENV-004`
- [ ] `T-CHG-VER-03` Close calibration ledger: OEM HARA/TARA, ISO 15118-20 Amd 1 product baseline, IEC TS 63379:2026 supplier thermal model, IEEE 1547-2018 regional matrix, `C_CHG_FOD_FTTI_MS`, numeric DTC/DID/RID and SOTIF trigger-condition matrix. **Implements**: `REQ-CHG-CFG-001` .. `REQ-CHG-CFG-004`, `REQ-CHG-PER-004`, `REQ-CHG-DIA-002`, `HAZ-CHG-12` · `ATP-CHG-PER-004`, `ATP-CHG-CFG-001` .. `ATP-CHG-CFG-004`

---

## Task-to-Artifact Summary

| Phase | Tasks | Primary artifacts | Test pairs |
|---|---|---|---|
| 0 SYS.1 | `T-CHG-SYS1-01..03` | `DOM-CHG-001..004`, `SYS1-CHG-001..002`, `HAZ-CHG-01..12` | `STP-CHG-001`, `ATP-CHG-FUN-001`, `ATP-CHG-SAF-001`, `ATP-CHG-CFG-001` |
| 1 SYS.2 | `T-CHG-SYS2-01..03` | `SYS2-CHG-001..004` | `STP-CHG-002..005`, `ITP-CHG-001` |
| 2 HWE | `T-CHG-HWE-01..04` | `HWE-CHG-001..004`, `ARCH-CHG-HW-001..004` | `STP-CHG-HWE-001..004`, `ATP-CHG-IF-002`, `ATP-CHG-ENV-001..004` |
| 3 SWE.1 | `T-CHG-SWE1-01..03` | `SWE1-CHG-001..003` | `STP-CHG-SWE1-001..003`, `UTP-CHG-001-A` .. `UTP-CHG-006-A` |
| 4 SWE.2 | `T-CHG-SWE2-01..03` | `ARCH-CHG-001..003` | `ITP-CHG-001..006` |
| 5 SWE.3 | `T-CHG-SWE3-01..03` | `MOD-CHG-001..008`, `SWC-CHG-*` | `UTP-CHG-001-A` .. `UTP-CHG-008-B` |
| 6 SWE.4 | `T-CHG-SWE4-01..02` | `SWE4-CHG-001` C guard | `UTP-CHG-008-A/B`, static analysis |
| 7 Verification | `T-CHG-VER-01..03` | Calibration ledger sign-off | All `ATP-CHG-*` |

---

## Reality Cross-Check

| Claim | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| EVCC session, AC DER and MCS services are in-vehicle G3 roles; SECC is off-board | ISO 15118-20:2022 [ISO](https://www.iso.org/standard/77845.html); Amd 1:2026 [ISO](https://www.iso.org/standard/87920.html); [discovery §2.2](../../audits/missing-ecu-discovery.md) | Confirmed; MCS EVCC/SECC forbids ISO 15118-2 backward compatibility |
| MCS coupler/cable <= 1,500 V DC / <= 3,000 A with thermal sensing or thermal transport | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975) | Confirmed standard envelope; supplier derate model open |
| Anti-islanding trip within 2 s and category-specific voltage/frequency tables | IEEE 1547-2018 clause 8.1.1 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | 2 s ceiling confirmed; regional settings matrix open |
| MOD/FOD and LOD two-phase validation with no universal millisecond limit | ISO 5474-4:2025 [ISO](https://www.iso.org/standard/81300.html); SAE J2954_202408 [SAE](https://www.sae.org/standards/content/j2954_202408); [FOD review](https://www.mdpi.com/2079-9292/9/5/805) | Confirmed; `C_CHG_FOD_FTTI_MS` is safety-case-derived |
| UL 2202 excludes on-board chargers and applies to off-board DC charging equipment | UL 2202 Ed.3 clause 1.6 [ANSI](https://webstore.ansi.org/standards/ul/ul2202ed20222026) | Confirmed; no vehicle-side compliance claim |

## References

1. ISO 15118-20:2022 — https://www.iso.org/standard/77845.html ; Amd 1:2026 — https://www.iso.org/standard/87920.html — accessed 2026-12-26.
2. IEC TS 63379:2026 — https://webstore.iec.ch/en/publication/67975 — accessed 2026-12-26.
3. SAE J2954_202408 — https://www.sae.org/standards/content/j2954_202408 ; ISO 5474-4:2025 — https://www.iso.org/standard/81300.html — accessed 2026-12-26.
4. IEEE Std 1547-2018 — https://standards.ieee.org/standard/1547-2018.html — accessed 2026-12-26.
5. UL 2202 Ed.3 — https://webstore.ansi.org/standards/ul/ul2202ed20222026 — accessed 2026-12-26.
6. UN R100 Rev.3 — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
7. ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
