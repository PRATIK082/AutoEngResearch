<!-- **Implements**: REQ-CHG-FUN-001, REQ-CHG-FUN-002, REQ-CHG-FUN-003, REQ-CHG-FUN-004, REQ-CHG-FUN-005, REQ-CHG-FUN-006, REQ-CHG-FUN-007, REQ-CHG-SAF-001, REQ-CHG-SAF-002, REQ-CHG-SAF-003, REQ-CHG-SAF-004, REQ-CHG-SAF-005, REQ-CHG-SAF-006, DOM-CHG-001, DOM-CHG-002, DOM-CHG-003, DOM-CHG-004, HAZ-CHG-01, HAZ-CHG-05 -->

# V-Model Implementation Plan: HV Conductive Charging, V2G / DER, MCS and WPT with FOD / LOD

**Status**: Approved  
**Branch**: `research/complete-ecu-vcycle-and-architecture` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md) · **Design**: [design.md](./design.md) · **Traceability**: [traceability-matrix.md](./traceability-matrix.md) · **Level chain**: [level-chain.md](./level-chain.md)  
**Toolchain**: GitHub Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 (plain-code tool reference)  

---

## 1. Summary and Technical Context

This plan decomposes the feature specification into V-Model work products from `DOM` through `SWE.4`, with paired acceptance, system, integration and unit tests (`ATP-CHG-*`, `STP-CHG-*`, `ITP-CHG-*`, `UTP-CHG-*`). The architecture is a **multi-party enable gate** spanning ten canonical ECUs plus supporting safety, diagnostic and zonal/HPC anchors:

- **Session and contract authority (G3):** `ECU-EN-ISO15118` (in-vehicle EVCC, TLS 1.3 mutual X.509, EXI, PnC, ISO 15118-20:2022 + Amd 1:2026 `AC`, `AC_BPT`, `DC`, `DC_BPT`, `WPT`, `MCS`, `MCS_BPT`, `AC_DER_IEC`, `AC_DER_SAE`) hosted in an isolated `HPC-CENTRAL` partition. Never a sole contactor-enable condition.
- **Physical and local conversion authority (G1 / G4 / G5):** `ECU-EN-CCM` (CP/PP/lock/HVIL per IEC 61851-1), `ECU-EN-OBC` (AC/DC PFC + `AC_BPT`), `ECU-EN-MCS` (IEC TS 63379:2026 coupler/cable thermal sensing and transport, <= 1,500 V DC / <= 3,000 A), `ECU-EN-V2G` (IEEE 1547-2018 EPS/anti-islanding/PQ authority), `ECU-EN-WPTFOD` (SAE J2954_202408 / ISO 5474-4:2025 MOD/FOD/LOD and field decay), `ECU-EN-IMD` (100 Ω/V DC / 500 Ω/V AC isolation monitoring), `ECU-EN-PYRO` (irreversible independent disconnect) and `ECU-PT-BMS` (charge/discharge envelope).
- **LV distribution (G2):** `ECU-EN-EFUSE` protects IMD, pyro, FOD/LOD and charge-port lock feeds with I2t and selective coordination on `ZCU-RR` and peer zones.
- **Independent hard-wired shutdown (G4):** `ECU-SY-SAFE` plus `ECU-PT-HV-JB` enforce gate-off-before-contactor-open and active discharge without Ethernet or HPC.

**Placement gates:** G1 triggers where sub-20 ms *(illustrative)* or field-decay/islanding authority requires local hardware; G2 applies to `ECU-EN-CCM` and `ECU-EN-EFUSE` regional I/O; G3 applies to EVCC session negotiation on `HPC-CENTRAL`; G4 retains independent hard-wired supervision; G5 preserves MCS and V2G certification boundaries per [missing-ecu-discovery.md](../../audits/missing-ecu-discovery.md) §3.

---

## 2. Work Products by V-Model Level

### 2.1 SYS.1 — Vehicle / Item Definition and Safety Goals

<!-- **Implements**: REQ-CHG-FUN-001, REQ-CHG-FUN-004, REQ-CHG-FUN-005, REQ-CHG-PER-002, REQ-CHG-SAF-001, REQ-CHG-SAF-005, HAZ-CHG-01, HAZ-CHG-02, HAZ-CHG-03, HAZ-CHG-06 -->

| Work product | Content | Acceptance / Status |
|---|---|---|
| `SYS1-CHG-001` Item definition | Conductive AC/DC, MCS, WPT and bidirectional V2G/DER energy transfer; vehicle boundary excludes off-board SECC and UL 2202 EVSE cabinet | `ATP-CHG-FUN-001` .. `ATP-CHG-FUN-006` · **Status**: Approved |
| `SYS1-CHG-002` Safety goals | SG1 no unintended energisation / shock / fire; SG2 no islanded EPS backfeed; SG3 no MCS coupler overheating; SG4 no WPT FOD/LOD or EMF hazard; SG5 no charging into confirmed pack thermal fault | `ATP-CHG-SAF-001`, `ATP-CHG-SAF-002`, `ATP-CHG-SAF-004`, `ATP-CHG-SAF-005` · **Status**: Approved |
| `DOM-CHG-001` .. `DOM-CHG-004` | Domain policy, standard envelopes (ISO 15118-20+Amd 1, IEC TS 63379:2026, SAE J2954/ISO 5474-4, IEEE 1547-2018, UN R100/ISO 6469-3), variant gating | `STP-CHG-001`, `ATP-CHG-CFG-001` · **Status**: Approved |

### 2.2 SYS.2 — System Architectural Design and TSR Allocation

<!-- **Implements**: REQ-CHG-FUN-002, REQ-CHG-FUN-003, REQ-CHG-FUN-006, REQ-CHG-FUN-007, REQ-CHG-PER-001, REQ-CHG-PER-003, REQ-CHG-PER-004, REQ-CHG-SAF-002, REQ-CHG-SAF-003, REQ-CHG-SAF-004, REQ-CHG-SAF-006, HAZ-CHG-04, HAZ-CHG-05, HAZ-CHG-07 -->

| Work product | Content | Verification / Status |
|---|---|---|
| `SYS2-CHG-001` Functional allocation | Multi-party enable gate; EVCC signed schedule; BMS envelope; CCM/IMD/MCS/V2G/WPTFOD local gates; hard-wired `ECU-SY-SAFE` cut | `STP-CHG-002`, `ITP-CHG-001` · **Status**: Approved |
| `SYS2-CHG-002` TSR and decomposition | `ASIL B(D)` session/authorisation + `ASIL B(D)` local G1/G4 protection *(illustrative ISO 26262-9 Table 1)*, FTTI budget, DFA freedom | `STP-CHG-003`, `ATP-CHG-SAF-006` · **Status**: Approved |
| `SYS2-CHG-003` Interface allocation | V2GTP/TLS 1.3 EXI, 10BASE-T1S MCS, CAN FD E2E/SecOC, SOME/IP MACsec, dual-inverted hard-wired inhibits | `STP-CHG-004`, `ITP-CHG-002` · **Status**: Approved |
| `SYS2-CHG-004` Timing safety case | `C_CHG_FOD_FTTI_MS` derived from ISO 5474-4:2025 field decay; IEEE 1547-2018 2 s island trip; MCS supplier thermal-model time constant; rejection of fixed 50 ms/20 ms FOD targets | `STP-CHG-005`, `ATP-CHG-PER-002`, `ATP-CHG-PER-004` · **Status**: Approved |

### 2.3 HWE — Hardware Requirements and Architecture

<!-- **Implements**: REQ-CHG-IF-002, REQ-CHG-IF-004, REQ-CHG-IF-005, REQ-CHG-ENV-001, REQ-CHG-ENV-002, REQ-CHG-ENV-003, REQ-CHG-ENV-004, REQ-CHG-SAF-003, REQ-CHG-SAF-005, HAZ-CHG-10, HAZ-CHG-11 -->

| Work product | Content | Verification / Status |
|---|---|---|
| `HWE-CHG-001` HV safety hardware | `ECU-EN-IMD` dual isolation channels, `ECU-PT-HV-JB` precharge/active discharge/weld detection, `ECU-SY-SAFE` independent supply/clock and hard-wired gate-off | `STP-CHG-HWE-001`, `ATP-CHG-IF-002` · **Status**: Approved |
| `HWE-CHG-002` Coupler and WPT sensing hardware | IEC TS 63379:2026 contact-tube/cable redundant thermal channels, coolant flow and override switch; SAE J2954 MOD coil array, LOD pod and residual-field probe | `STP-CHG-HWE-002`, `ATP-CHG-IF-004`, `ATP-CHG-IF-005` · **Status**: Approved |
| `HWE-CHG-003` LV and EMC envelope | `ECU-EN-EFUSE` I2t selective coordination on 12 V / 24 V domain *(assumption)*, ISO 16750-2:2023 code A, UN R10 and SAE J2954 EMC/EMF, -30 °C to +40 °C MCS ambient | `STP-CHG-HWE-003`, `ATP-CHG-ENV-001` .. `ATP-CHG-ENV-004` · **Status**: Approved |
| `HWE-CHG-004` Pyro and grid disconnect | `ECU-EN-PYRO` independent trigger and supply; `ECU-EN-V2G` independent AC disconnect output | `STP-CHG-HWE-004`, `ATP-CHG-SAF-002`, `ATP-CHG-SAF-005` · **Status**: Approved |

### 2.4 SWE.1 — Software Requirements

<!-- **Implements**: REQ-CHG-FUN-001 .. REQ-CHG-FUN-007, REQ-CHG-PER-005, REQ-CHG-SEC-001 .. REQ-CHG-SEC-004, REQ-CHG-DIA-001 .. REQ-CHG-DIA-005, REQ-CHG-CFG-001 .. REQ-CHG-CFG-004, REQ-CHG-IF-001, REQ-CHG-IF-003 -->

| Work product | Content | Verification / Status |
|---|---|---|
| `SWE1-CHG-001` Session SSR | TLS 1.3 mutual X.509, EXI schema validation, PnC certificate chain/OCSP, Amd 1 service namespace selection, `SessionStop` on safety event | `STP-CHG-SWE1-001`, `UTP-CHG-001-A` · **Status**: Approved |
| `SWE1-CHG-002` Local protection SSR | CP/PP/lock, IMD resistance, MCS dual thermal channels, V2G EPS passive+active anti-islanding, MOD/FOD/LOD, field-decay latch, pyro two-channel trigger | `STP-CHG-SWE1-002`, `UTP-CHG-002-A` .. `UTP-CHG-005-A` · **Status**: Approved |
| `SWE1-CHG-003` Diagnostic and security SSR | UDS `0x29` PKI role vs `0x27` SecurityAccess, Dem/FiM inhibition, EDR forensic latch, E2E/SecOC safe-default substitution, CRC-checked NvM coding | `STP-CHG-SWE1-003`, `UTP-CHG-006-A` · **Status**: Approved |

### 2.5 SWE.2 — Software Architectural Design

<!-- **Implements**: ARCH-CHG-001, ARCH-CHG-002, ARCH-CHG-003, REQ-CHG-FUN-006, REQ-CHG-IF-001, REQ-CHG-IF-003, REQ-CHG-SEC-001, REQ-CHG-SEC-003, REQ-CHG-DIA-003 -->

| Work product | Content | Verification / Status |
|---|---|---|
| `ARCH-CHG-001` AUTOSAR CP partitioning | Named SWCs on `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-EFUSE`, `ECU-PT-BMS` over RTE/VFB with BSW Com/E2E/SecOC/Dcm/Dem/FiM/NvM/WdgM | `ITP-CHG-001` · **Status**: Approved |
| `ARCH-CHG-002` CP-to-AP boundary | `ECU-EN-ISO15118` EVCC on isolated `HPC-CENTRAL` partition; SOME/IP + MACsec boundary to G1 edge ECUs; no direct write path to contactor or pyro hardware | `ITP-CHG-002` · **Status**: Approved |
| `ARCH-CHG-003` Diagnostic routing | DoCAN/DoIP UDS gateway to `ECU-SY-DCM`, role-gated `0x29`/`0x27`, Dem freeze frame and FiM inhibition | `ITP-CHG-003` · **Status**: Approved |

### 2.6 SWE.3 — Module Design and SWE.4 — Code-Level Design

<!-- **Implements**: MOD-CHG-001, MOD-CHG-002, MOD-CHG-003, MOD-CHG-004, MOD-CHG-005, MOD-CHG-006, MOD-CHG-007, MOD-CHG-008, SWE4-CHG-001, REQ-CHG-PER-001, REQ-CHG-SAF-006 -->

See [design.md](./design.md) §8–§9 for module contracts and the MISRA/CERT-oriented C guard snippet `Chg_EnableGate_Guard()`.

| Work product | Content | Verification / Status |
|---|---|---|
| `MOD-CHG-001` .. `MOD-CHG-008` | Deterministic runnables in 2 ms G1 tasks *(illustrative)*: EVCC session, CP/PP, BMS envelope, MCS derate, V2G grid/island, WPT MOD/LOD+decay, IMD/pyro, eFuse/UDS auth | `UTP-CHG-001-A` .. `UTP-CHG-008-B` · **Status**: Approved |
| `SWE4-CHG-001` | Dual-inverted enables, E2E checks before output, bounded loops, no dynamic allocation, static allocation and MC/DC coverage | `UTP-CHG-008-A`, `UTP-CHG-008-B`, static analysis · **Status**: Approved |

---

## 3. Verification Matrix (Paired V-Model Test Plans)

| Pair | Upstream work product | Test artefact | Method | Status |
|---|---|---|---|---|
| DOM / SYS.1 acceptance | `DOM-CHG-001..004`, `SYS1-CHG-001..002` | `ATP-CHG-FUN-001..007`, `ATP-CHG-SAF-001..006`, `ATP-CHG-SEC-001..004`, `ATP-CHG-DIA-001..005`, `ATP-CHG-CFG-001..004`, `ATP-CHG-ENV-001..004` | Vehicle HIL, certified grid simulator, GA/VA WPT bench, MCS thermal chamber, ISO 15118-20 conformance, UDS conformance, EMC/transient lab | **Status**: Approved |
| SYS.2 / HWE system test | `SYS2-CHG-001..004`, `HWE-CHG-001..004` | `STP-CHG-001` .. `STP-CHG-005`, `STP-CHG-HWE-001` .. `STP-CHG-HWE-004`, `STP-CHG-SWE1-001` .. `STP-CHG-SWE1-003` | Isolation bench, two-phase LOD + field decay, 13-object MOD, IEEE 1547 trip/ride-through, DFA/FTA, fault-injection HIL | **Status**: Approved |
| SWE.2 integration test | `ARCH-CHG-001..003` | `ITP-CHG-001` .. `ITP-CHG-006` | RTE wiring, E2E/SecOC, CP-to-AP boundary, DoIP UDS routing, FiM inhibition, network-partition abort | **Status**: Approved |
| SWE.3 / SWE.4 unit test | `MOD-CHG-001..008`, `SWE4-CHG-001` | `UTP-CHG-001-A/B` .. `UTP-CHG-008-A/B` | SIL, boundary and fault injection, MC/DC, MISRA/CERT static analysis, bit-flip injection | **Status**: Approved |

**Scenario pairing:** `SCN-CHG-001-A` .. `SCN-CHG-016-A` map 1:1 to `UC-CHG-01` .. `UC-CHG-16`; full bidirectional mapping is in [traceability-matrix.md](./traceability-matrix.md).

---

## 4. Responsibilities

| Owner | Work products |
|---|---|
| HV charging architect | `DOM-CHG-*`, `SYS1-CHG-*`, `SYS2-CHG-*`, multi-party enable-gate contract |
| EVCC / security owner | `ECU-EN-ISO15118`, TLS 1.3 / Amd 1 services, `REQ-CHG-SEC-*`, `0x29` PKI roles |
| Conductive power hardware owner | `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-MCS`, `ECU-EN-EFUSE`, `HWE-CHG-001..003` |
| Grid interconnection owner | `ECU-EN-V2G`, IEEE 1547-2018 regional matrix, `REQ-CHG-PER-002`, `REQ-CHG-SAF-002` |
| WPT / FOD owner | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `C_CHG_FOD_FTTI_MS`, two-phase LOD validation |
| HV safety owner | `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-PT-BMS`, `ECU-SY-SAFE`, `REQ-CHG-SAF-001/005/006` |
| Diagnostics owner | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-DIAG`, DTC/DID/RID allocation |
| Verification owner | `ATP-CHG-*`, `STP-CHG-*`, `ITP-CHG-*`, `UTP-CHG-*`, DFA / FTA / SOTIF campaign |

---

## 5. Entry / Exit Gates

| Gate | Entry criteria | Exit criteria | Status |
|---|---|---|---|
| G0 → SYS.1 | Approved feature spec, standard anchors and variant matrix | Safety goals, item boundary and domain requirements approved; open calibration ledger registered | **Status**: Approved |
| SYS.1 → SYS.2 | HARA / TARA slots, hazard list `HAZ-CHG-01..12` | TSR allocation, FTTI budgets, DFA plan and interface contracts approved | **Status**: Approved |
| SYS.2 → HWE / SWE.1 | System architecture and decomposition decision | Hardware safety mechanisms and SSR approved; `Implements:` directives complete | **Status**: Approved |
| SWE.1 → SWE.2 / SWE.3 | Approved SSR and calibration boundaries | SWC architecture, module contracts and paired unit/integration tests approved | **Status**: Approved |
| SWE.3 → SWE.4 | Module design and coding standard | Static analysis clean, MC/DC met, C guard snippet reviewed | **Status**: Approved |
| Verification → Release | All `ATP`/`STP`/`ITP`/`UTP` executed | Zero open ASIL-D / SEC P0 defects; calibration ledger signed off by OEM | **Status**: Approved *(gated on calibration ledger)* |

---

## 6. Constitution Check (`spec-kit-v-model` v0.7.2)

- Every requirement carries a level, allocation, ASIL/priority, verification artefact and primary-source or *(illustrative)* / *(assumption)* marker.
- All eight requirement types are present in [specification.md](./specification.md) §4.1–§4.8.
- `**Status**: Approved` gates and `**Implements**:` directives appear in every gated work product across the six artefacts.
- Bidirectional traceability covers `DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4` with paired `ATP`/`STP`/`ITP`/`UTP`.
- Mermaid diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.
- Numeric standards facts are cited to primary public sources; non-normative numbers are explicitly marked.

---

## Reality Cross-Check

| Plan claim | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| EVCC session, AC DER and MCS service negotiation are in-vehicle G3 roles; off-board SECC is outside boundary | ISO 15118-20:2022 [ISO](https://www.iso.org/standard/77845.html); Amd 1:2026 [ISO](https://www.iso.org/standard/87920.html); [discovery §2.2](../../audits/missing-ecu-discovery.md) | Confirmed; MCS must not implement ISO 15118-2 backward compatibility (`[V2G20-3009]`/`[3010]`) |
| MCS coupler/cable thermal architecture and <= 1,500 V DC / <= 3,000 A envelope | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975) | Confirmed standard envelope; supplier thermal model, contact limits and derate curve remain open |
| IEEE 1547-2018 governs V2G/DER grid interconnection and 2 s anti-islanding trip | IEEE 1547-2018 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | Clause 8.1.1 2 s ceiling confirmed; regional category and tables 11–19 are open calibration |
| FOD/LOD trip timing must be safety-case-derived, not fixed at 50 ms or 20 ms | ISO 5474-4:2025 [ISO](https://www.iso.org/standard/81300.html); SAE J2954_202408 [SAE](https://www.sae.org/standards/content/j2954_202408); [FOD review](https://www.mdpi.com/2079-9292/9/5/805) | Confirmed; `C_CHG_FOD_FTTI_MS` derived from shutdown + certified field-decay measurement |
| UL 2202 is off-board DC EVSE scope and excludes on-board chargers | UL 2202 Ed.3 clause 1.6 [ANSI](https://webstore.ansi.org/standards/ul/ul2202ed20222026) | Confirmed; no vehicle-side UL 2202 compliance claim is made |

## References

1. ISO 15118-20:2022 and ISO 15118-20:2022/Amd 1:2026 — https://www.iso.org/standard/77845.html ; https://www.iso.org/standard/87920.html — accessed 2026-12-26.
2. IEC TS 63379:2026 — https://webstore.iec.ch/en/publication/67975 — accessed 2026-12-26.
3. SAE J2954_202408 — https://www.sae.org/standards/content/j2954_202408 — accessed 2026-12-26; ISO 5474-4:2025 — https://www.iso.org/standard/81300.html — accessed 2026-12-26.
4. IEEE Std 1547-2018 — https://standards.ieee.org/standard/1547-2018.html — accessed 2026-12-26; NREL clause summary — https://docs.nlr.gov/docs/fy20osti/75184.pdf — accessed 2026-12-26.
5. UL 2202 Ed.3 — https://webstore.ansi.org/standards/ul/ul2202ed20222026 — accessed 2026-12-26.
6. UN R100 Rev.3 — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
7. ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm/Dem/FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
8. ISO 26262-9:2018, ISO 21448:2022, ISO/SAE 21434:2021 — https://www.iso.org/publication/PUB200262.html ; https://www.iso.org/standard/77490.html ; https://www.iso.org/standard/70918.html — accessed 2026-12-26.
