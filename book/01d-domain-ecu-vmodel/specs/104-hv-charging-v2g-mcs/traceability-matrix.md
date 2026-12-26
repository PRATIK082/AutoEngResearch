<!-- **Implements**: DOM-CHG-001, DOM-CHG-002, DOM-CHG-003, DOM-CHG-004, SYS1-CHG-001, SYS2-CHG-001, HWE-CHG-001, SWE1-CHG-001, ARCH-CHG-001, MOD-CHG-001, MOD-CHG-008, SWE4-CHG-001, REQ-CHG-FUN-001, REQ-CHG-PER-001, REQ-CHG-SAF-001, REQ-CHG-SEC-001, REQ-CHG-DIA-001, REQ-CHG-CFG-001, REQ-CHG-IF-001, REQ-CHG-ENV-001, HAZ-CHG-01, HAZ-CHG-12 -->

# Bidirectional Traceability Matrix: HV Charging, V2G / DER, MCS and WPT / FOD Feature

**Status**: Approved  
**Branch**: `research/complete-ecu-vcycle-and-architecture` | **Date**: 2026-12-26 | **Spec**: [specification.md](./specification.md)  
**Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md) · **Design**: [design.md](./design.md) · **Level chain**: [level-chain.md](./level-chain.md)  

---

## 1. Direction Convention

- **Forward trace:** `DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1` → `SWE.2` → `SWE.3` → `SWE.4`, with paired `ATP-CHG-*` (acceptance), `STP-CHG-*` (system), `ITP-CHG-*` (integration) and `UTP-CHG-*` (unit) verification artefacts.
- **Backward trace:** each test artefact and each canonical ECU ID maps to every requirement it verifies or implements; each `HAZ-CHG-*` maps to its mitigating requirements and primary standard.
- **Source discipline:** standard-quoted values cite primary sources accessed 2026-12-26; all other numeric values are *(illustrative)* or *(assumption)* in [specification.md](./specification.md).

---

## 2. Forward Trace: REQ → ATP / STP / ITP / UTP → Work Product → ECU → Source

| Requirement | Level / V-Model chain | Test artefacts (ATP / STP / ITP / UTP) | Work product | Allocated canonical ECUs | Source / Trace |
|---|---|---|---|---|---|
| `REQ-CHG-FUN-001` | `DOM-CHG-001` → `SYS1-CHG-001` → `SYS2-CHG-001` → `SWE1-CHG-002` → `MOD-CHG-002` | `ATP-CHG-FUN-001`, `STP-CHG-001`, `ITP-CHG-001`, `UTP-CHG-002-A` | `SWC-CHG-CCM-PILOT` | `ECU-EN-CCM`, `ECU-EN-OBC` | IEC 61851-1:2017 [IEC](https://webstore.iec.ch/en/publication/33644), accessed 2026-12-26; `UC-CHG-01` |
| `REQ-CHG-FUN-002` | `DOM-CHG-001` → `SYS1-CHG-001` → `SYS2-CHG-001` → `HWE-CHG-001` → `SWE1-CHG-002` | `ATP-CHG-FUN-002`, `STP-CHG-HWE-001`, `ITP-CHG-001`, `UTP-CHG-007-A` | `SWC-CHG-IMD-MON`, `MOD-CHG-007` | `ECU-EN-IMD`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | UN R100 Rev.3 5.1.3.1; ISO 6469-3:2021 6.3.2, accessed 2026-12-26; `UC-CHG-02` |
| `REQ-CHG-FUN-003` | `DOM-CHG-002` → `SYS1-CHG-001` → `SYS2-CHG-001` → `SWE1-CHG-002` → `MOD-CHG-005` | `ATP-CHG-FUN-003`, `STP-CHG-002`, `ITP-CHG-001`, `UTP-CHG-005-A` | `SWC-CHG-V2G-GRID`, `MOD-CHG-003` | `ECU-EN-V2G`, `ECU-EN-ISO15118`, `ECU-EN-OBC`, `ECU-PT-BMS` | ISO 15118-20:2022/Amd 1:2026; IEEE 1547-2018, accessed 2026-12-26; `UC-CHG-03` |
| `REQ-CHG-FUN-004` | `DOM-CHG-001` → `SYS1-CHG-001` → `SYS2-CHG-001` → `HWE-CHG-002` → `MOD-CHG-004` | `ATP-CHG-FUN-004`, `STP-CHG-HWE-002`, `ITP-CHG-001`, `UTP-CHG-004-A` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS`, `ECU-PT-BMS`, `ECU-EN-ISO15118` | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975), accessed 2026-12-26; `UC-CHG-05` |
| `REQ-CHG-FUN-005` | `DOM-CHG-002` → `SYS1-CHG-001` → `SYS2-CHG-001` → `HWE-CHG-002` → `MOD-CHG-006` | `ATP-CHG-FUN-005`, `STP-CHG-HWE-002`, `ITP-CHG-001`, `UTP-CHG-006-A` | `SWC-CHG-WPTFOD-MOD`, `SWC-CHG-WPTFOD-LOD` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-EN-ISO15118` | SAE J2954_202408; ISO 5474-4:2025, accessed 2026-12-26; `UC-CHG-07` |
| `REQ-CHG-FUN-006` | `DOM-CHG-001` → `SYS2-CHG-001` → `ARCH-CHG-002` → `MOD-CHG-001` | `ATP-CHG-FUN-006`, `STP-CHG-002`, `ITP-CHG-002`, `UTP-CHG-001-A` | `SWC-CHG-EVCC-SESSION` | `ECU-EN-ISO15118`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-HV-JB` | ISO 15118-20:2022, accessed 2026-12-26; `UC-CHG-11` |
| `REQ-CHG-FUN-007` | `DOM-CHG-003` → `SYS2-CHG-001` → `HWE-CHG-003` → `MOD-CHG-008` | `ATP-CHG-FUN-007`, `STP-CHG-HWE-003`, `ITP-CHG-001`, `UTP-CHG-008-A` | `SWC-CHG-EFUSE-PROT` | `ECU-EN-EFUSE`, `ECU-EN-CCM`, `ECU-EN-IMD`, `ECU-EN-WPTFOD` | [D6 web evidence](../../web-evidence/06-energy-charging-thermal.md); `UC-CHG-12` |
| `REQ-CHG-PER-001` | `SYS2-CHG-004` → `HWE-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-PER-001`, `STP-CHG-003`, `ITP-CHG-006`, `UTP-CHG-008-B` | `SWE4-CHG-001` | `ECU-EN-OBC`, `ECU-EN-MCS`, `ECU-SY-SAFE`, `ECU-EN-EFUSE` | OEM HARA *(assumption)*; [D6 domain](../../domains/06-energy-charging-thermal.md) |
| `REQ-CHG-PER-002` | `SYS1-CHG-002` → `SYS2-CHG-004` → `MOD-CHG-005` | `ATP-CHG-PER-002`, `STP-CHG-005`, `ITP-CHG-001`, `UTP-CHG-005-A` | `SWC-CHG-V2G-GRID` | `ECU-EN-V2G`, `ECU-EN-OBC`, `ECU-SY-SAFE` | IEEE 1547-2018 clauses 6.4, 6.5, 8.1.1 [IEEE](https://standards.ieee.org/standard/1547-2018.html), accessed 2026-12-26 |
| `REQ-CHG-PER-003` | `SYS2-CHG-004` → `HWE-CHG-002` → `MOD-CHG-004` | `ATP-CHG-PER-003`, `STP-CHG-005`, `ITP-CHG-001`, `UTP-CHG-004-B` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS`, `ECU-PT-HV-JB` | IEC TS 63379:2026 4.100, accessed 2026-12-26; supplier model open |
| `REQ-CHG-PER-004` | `SYS2-CHG-004` → `HWE-CHG-002` → `MOD-CHG-006` | `ATP-CHG-PER-004`, `STP-CHG-005`, `ITP-CHG-001`, `UTP-CHG-006-B` | `SWC-CHG-WPTFOD-LOD` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE` | ISO 5474-4:2025; SAE J2954_202408; [FOD review](https://www.mdpi.com/2079-9292/9/5/805), accessed 2026-12-26 |
| `REQ-CHG-PER-005` | `SWE1-CHG-003` → `ARCH-CHG-003` → `MOD-CHG-008` | `ATP-CHG-PER-005`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-A` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-DCM`, `ECU-EN-ISO15118`, `ECU-EN-MCS` | ISO 14229-2; ISO 15118-20:2022, accessed 2026-12-26 |
| `REQ-CHG-SAF-001` | `HAZ-CHG-01`, `HAZ-CHG-02` → `SYS1-CHG-002` → `HWE-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-SAF-001`, `STP-CHG-HWE-001`, `ITP-CHG-006`, `UTP-CHG-008-A` | `SWE4-CHG-001` | `ECU-EN-OBC`, `ECU-EN-MCS`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | ISO 26262-3:2018; ISO 6469-3:2021 6.3.4; UN R100 Rev.3, accessed 2026-12-26 |
| `REQ-CHG-SAF-002` | `HAZ-CHG-03` → `SYS1-CHG-002` → `SYS2-CHG-002` → `HWE-CHG-004` → `MOD-CHG-005` | `ATP-CHG-SAF-002`, `STP-CHG-HWE-004`, `ITP-CHG-001`, `UTP-CHG-005-B` | `SWC-CHG-V2G-GRID` | `ECU-EN-V2G`, `ECU-EN-OBC`, `ECU-SY-SAFE` | IEEE 1547-2018 8.1.1; ISO 26262-9:2018 clause 7, accessed 2026-12-26 |
| `REQ-CHG-SAF-003` | `HAZ-CHG-04` → `SYS1-CHG-002` → `SYS2-CHG-002` → `HWE-CHG-002` → `MOD-CHG-004` | `ATP-CHG-SAF-003`, `STP-CHG-HWE-002`, `ITP-CHG-001`, `UTP-CHG-004-A` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS`, `ECU-PT-HV-JB` | IEC TS 63379:2026; CharIN MCS, accessed 2026-12-26 |
| `REQ-CHG-SAF-004` | `HAZ-CHG-05` → `SYS1-CHG-002` → `SYS2-CHG-002` → `HWE-CHG-002` → `MOD-CHG-006` | `ATP-CHG-SAF-004`, `STP-CHG-HWE-002`, `ITP-CHG-006`, `UTP-CHG-006-A` | `SWC-CHG-WPTFOD-MOD` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE` | ISO 5474-4:2025; SAE J2954_202408, accessed 2026-12-26 |
| `REQ-CHG-SAF-005` | `HAZ-CHG-06` → `SYS1-CHG-002` → `SYS2-CHG-002` → `HWE-CHG-004` → `MOD-CHG-007` | `ATP-CHG-SAF-005`, `STP-CHG-HWE-004`, `ITP-CHG-006`, `UTP-CHG-007-B` | `SWC-CHG-PYRO-DIS` | `ECU-EN-PYRO`, `ECU-PT-BMS`, `ECU-EN-IMD`, `ECU-EN-ISO15118` | UN R100 Rev.3 6.15; [discovery §2.1](../../audits/missing-ecu-discovery.md), accessed 2026-12-26 |
| `REQ-CHG-SAF-006` | `HAZ-CHG-07` → `SYS2-CHG-002` → `HWE-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-SAF-006`, `STP-CHG-003`, `ITP-CHG-006`, `UTP-CHG-008-B` | `SWE4-CHG-001` | `ECU-EN-ISO15118`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-SY-SAFE` | ISO 26262-9:2018 5.4.9 Table 1 / 5.4.3 / 5.4.5, accessed 2026-12-26 |
| `REQ-CHG-SEC-001` | `DOM-CHG-004` → `SYS2-CHG-003` → `ARCH-CHG-002` → `MOD-CHG-001` | `ATP-CHG-SEC-001`, `STP-CHG-SWE1-001`, `ITP-CHG-002`, `UTP-CHG-001-A` | `SWC-CHG-EVCC-SESSION` | `ECU-EN-ISO15118`, `ECU-SY-HSM`, `ECU-EN-OBC` | ISO 15118-20:2022 + Amd 1:2026, accessed 2026-12-26 |
| `REQ-CHG-SEC-002` | `DOM-CHG-004` → `SYS2-CHG-003` → `ARCH-CHG-003` → `MOD-CHG-008` | `ATP-CHG-SEC-002`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-B` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-NW-DIAG` | ISO 14229-1:2026; AUTOSAR CP R24-11 Dcm, accessed 2026-12-26 |
| `REQ-CHG-SEC-003` | `DOM-CHG-004` → `SYS2-CHG-003` → `ARCH-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-SEC-003`, `STP-CHG-004`, `ITP-CHG-001`, `UTP-CHG-008-A` | `SWE4-CHG-001` | All in-scope charging ECUs | ISO/SAE 21434:2021; UN R155 [2025/5], accessed 2026-12-26 |
| `REQ-CHG-SEC-004` | `HAZ-CHG-08` → `SYS2-CHG-002` → `ARCH-CHG-003` → `MOD-CHG-008` | `ATP-CHG-SEC-004`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-B` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-SAFE`, `ECU-EN-PYRO`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-SY-EDR` | ISO/SAE 21434:2021; UN R155 [2025/5], accessed 2026-12-26 |
| `REQ-CHG-DIA-001` | `DOM-CHG-004` → `ARCH-CHG-003` → `MOD-CHG-008` | `ATP-CHG-DIA-001`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-A` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-DCM`, `ECU-NW-DIAG`, all charging ECUs | ISO 14229-1:2026, accessed 2026-12-26 |
| `REQ-CHG-DIA-002` | `DOM-CHG-004` → `ARCH-CHG-003` → `MOD-CHG-008` | `ATP-CHG-DIA-002`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-A` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-DEM`, `ECU-EN-CCM`, `ECU-EN-IMD`, `ECU-EN-MCS`, `ECU-EN-WPTFOD`, `ECU-EN-V2G`, `ECU-EN-ISO15118` | AUTOSAR Dem `SWS_Dem_00029`, accessed 2026-12-26; numeric DTC hex open |
| `REQ-CHG-DIA-003` | `SYS2-CHG-003` → `ARCH-CHG-003` → `MOD-CHG-001` | `ATP-CHG-DIA-003`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-A` | `SWC-CHG-EVCC-SESSION`, `SWC-CHG-DIAG-AUTH` | `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-EN-ISO15118` | AUTOSAR FiM `SWS_Fim_00100`; ISO 15118-20/Amd 1:2026, accessed 2026-12-26 |
| `REQ-CHG-DIA-004` | `HAZ-CHG-06` → `ARCH-CHG-003` → `MOD-CHG-006` | `ATP-CHG-DIA-004`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-006-B` | `SWC-CHG-DIAG-AUTH` | `ECU-SY-EDR`, `ECU-EN-PYRO`, `ECU-SY-DCM`, `ECU-EN-WPTFOD` | ISO 14229-1:2026 `0x31`; UN R156 01 series, accessed 2026-12-26 |
| `REQ-CHG-DIA-005` | `DOM-CHG-004` → `SWE1-CHG-003` → `MOD-CHG-008` | `ATP-CHG-DIA-005`, `STP-CHG-SWE1-003`, `ITP-CHG-003`, `UTP-CHG-008-A` | `SWC-CHG-DIAG-AUTH` | `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-ISO15118`, `ECU-SY-DCM` | ISO 14229-1:2026 `0x22`, accessed 2026-12-26 |
| `REQ-CHG-CFG-001` | `DOM-CHG-003` → `SYS2-CHG-001` → `SWE1-CHG-003` | `ATP-CHG-CFG-001`, `STP-CHG-001`, `ITP-CHG-001`, `UTP-CHG-008-B` | `SWE1-CHG-003` | `ECU-EN-ISO15118`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD` | [vehicle variants](../../../01c-sdv-zonal-architecture/README.md); [D6 web evidence](../../web-evidence/06-energy-charging-thermal.md) |
| `REQ-CHG-CFG-002` | `DOM-CHG-003` → `SYS2-CHG-002` → `MOD-CHG-004` | `ATP-CHG-CFG-002`, `STP-CHG-002`, `ITP-CHG-001`, `UTP-CHG-004-B` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS`, `ECU-SY-HSM` | IEC TS 63379:2026 4.100, accessed 2026-12-26 |
| `REQ-CHG-CFG-003` | `DOM-CHG-003` → `SYS2-CHG-002` → `MOD-CHG-005` | `ATP-CHG-CFG-003`, `STP-CHG-002`, `ITP-CHG-001`, `UTP-CHG-005-B` | `SWC-CHG-V2G-GRID` | `ECU-EN-V2G`, `ECU-SY-HSM` | IEEE 1547-2018 clauses 6.4, 6.5, accessed 2026-12-26 |
| `REQ-CHG-CFG-004` | `DOM-CHG-003` → `SYS2-CHG-004` → `MOD-CHG-006` | `ATP-CHG-CFG-004`, `STP-CHG-005`, `ITP-CHG-001`, `UTP-CHG-006-B` | `SWC-CHG-WPTFOD-MOD` | `ECU-EN-WPTFOD`, `ECU-EN-WPT` | SAE J2954_202408; ISO 5474-4:2025, accessed 2026-12-26 |
| `REQ-CHG-IF-001` | `SYS2-CHG-003` → `ARCH-CHG-002` → `MOD-CHG-001` | `ATP-CHG-IF-001`, `STP-CHG-004`, `ITP-CHG-002`, `UTP-CHG-001-B` | `SWC-CHG-EVCC-SESSION` | `ECU-EN-ISO15118`, `ECU-EN-MCS` | ISO 15118-20:2022/Amd 1:2026 clause 7.10.1 Annex K, accessed 2026-12-26 |
| `REQ-CHG-IF-002` | `HAZ-CHG-02` → `HWE-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-IF-002`, `STP-CHG-HWE-001`, `ITP-CHG-006`, `UTP-CHG-007-A` | `SWE4-CHG-001` | `ECU-EN-IMD`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-PT-BMS` | UN R100 Rev.3 5.1.3.1; ISO 6469-3:2021 6.3.2, accessed 2026-12-26 |
| `REQ-CHG-IF-003` | `SYS2-CHG-003` → `ARCH-CHG-001` → `SWE4-CHG-001` | `ATP-CHG-IF-003`, `STP-CHG-004`, `ITP-CHG-001`, `UTP-CHG-008-A` | `SWE4-CHG-001` | All in-scope charging ECUs | [protocol and stack matrix](../../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md); AUTOSAR E2E/SecOC |
| `REQ-CHG-IF-004` | `HAZ-CHG-04` → `HWE-CHG-002` → `MOD-CHG-004` | `ATP-CHG-IF-004`, `STP-CHG-HWE-002`, `ITP-CHG-001`, `UTP-CHG-004-A` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS` | IEC TS 63379:2026, accessed 2026-12-26 |
| `REQ-CHG-IF-005` | `HAZ-CHG-05` → `HWE-CHG-002` → `MOD-CHG-006` | `ATP-CHG-IF-005`, `STP-CHG-HWE-002`, `ITP-CHG-006`, `UTP-CHG-006-A` | `SWC-CHG-WPTFOD-LOD` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-SY-SAFE` | ISO 5474-4:2025; IEC 61980-3:2022, accessed 2026-12-26 |
| `REQ-CHG-ENV-001` | `HAZ-CHG-11` → `HWE-CHG-003` → `MOD-CHG-006` | `ATP-CHG-ENV-001`, `STP-CHG-HWE-003`, `ITP-CHG-006`, `UTP-CHG-006-B` | `HWE-CHG-003` | `ECU-EN-WPTFOD`, `ECU-EN-WPT`, `ECU-EN-OBC`, `ECU-EN-MCS` | UN R10 07 series [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj); SAE J2954_202408 |
| `REQ-CHG-ENV-002` | `HAZ-CHG-04` → `HWE-CHG-002` → `MOD-CHG-004` | `ATP-CHG-ENV-002`, `STP-CHG-HWE-002`, `ITP-CHG-001`, `UTP-CHG-004-B` | `SWC-CHG-MCS-COUPL` | `ECU-EN-MCS` | IEC TS 63379:2026 preview, accessed 2026-12-26; supplier PDS open |
| `REQ-CHG-ENV-003` | `HAZ-CHG-10` → `HWE-CHG-003` → `MOD-CHG-007` | `ATP-CHG-ENV-003`, `STP-CHG-HWE-003`, `ITP-CHG-006`, `UTP-CHG-007-A` | `HWE-CHG-003` | `ECU-EN-EFUSE`, `ECU-EN-IMD`, `ECU-EN-WPTFOD`, `ECU-EN-CCM` | ISO 16750-2:2023 preview, accessed 2026-12-26 |
| `REQ-CHG-ENV-004` | `HAZ-CHG-10` → `HWE-CHG-003` → `MOD-CHG-008` | `ATP-CHG-ENV-004`, `STP-CHG-HWE-003`, `ITP-CHG-001`, `UTP-CHG-008-A` | `SWC-CHG-EFUSE-PROT` | `ECU-EN-EFUSE`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-WPTFOD` | [D6 web evidence](../../web-evidence/06-energy-charging-thermal.md); `UC-CHG-12` |

---

## 3. Backward Trace: ATP / STP / ITP / UTP → REQ

| Test artefact group | Verification object | Backward trace to requirements | Status |
|---|---|---|---|
| `ATP-CHG-FUN-001` .. `ATP-CHG-FUN-007` | CP/PP, isolation/precharge, AC DER export, MCS thermal derate, WPT MOD/LOD, abort and eFuse selectivity | `REQ-CHG-FUN-001` .. `REQ-CHG-FUN-007`, `REQ-CHG-IF-002`, `REQ-CHG-PER-001` | **Status**: Approved |
| `ATP-CHG-PER-001` .. `ATP-CHG-PER-005` | G1 FTTI, IEEE 1547-2018 2 s trip, MCS thermal decay, field-decay FTTI, UDS timing | `REQ-CHG-PER-001` .. `REQ-CHG-PER-005`, `REQ-CHG-SAF-002`, `REQ-CHG-SAF-004` | **Status**: Approved |
| `ATP-CHG-SAF-001` .. `ATP-CHG-SAF-006` | De-energization, anti-islanding diversity, MCS channel faults, MOD/LOD inhibit, pyro, decomposition | `REQ-CHG-SAF-001` .. `REQ-CHG-SAF-006`, `REQ-CHG-ENV-003` | **Status**: Approved |
| `ATP-CHG-SEC-001` .. `ATP-CHG-SEC-004` | Mutual TLS 1.3, `0x29`/`0x27` auth matrix, E2E replay, no trip clear | `REQ-CHG-SEC-001` .. `REQ-CHG-SEC-004`, `REQ-CHG-IF-001`, `REQ-CHG-IF-003`, `REQ-CHG-DIA-001` | **Status**: Approved |
| `ATP-CHG-DIA-001` .. `ATP-CHG-DIA-005` | UDS routing, 6 symbolic DTCs, FiM, forensic latch, DID baseline | `REQ-CHG-DIA-001` .. `REQ-CHG-DIA-005` | **Status**: Approved |
| `ATP-CHG-CFG-001` .. `ATP-CHG-CFG-004` | Variant, MCS, grid-code and WPT coding integrity | `REQ-CHG-CFG-001` .. `REQ-CHG-CFG-004` | **Status**: Approved |
| `ATP-CHG-ENV-001` .. `ATP-CHG-ENV-004` | UN R10, MCS ambient, ISO 16750-2, eFuse selectivity | `REQ-CHG-ENV-001` .. `REQ-CHG-ENV-004`, `REQ-CHG-FUN-007` | **Status**: Approved |
| `STP-CHG-001` .. `STP-CHG-005`, `STP-CHG-HWE-001` .. `004`, `STP-CHG-SWE1-001` .. `003` | System/HWE/SSR verification on bench, HIL, DFA and conformance rigs | All `REQ-CHG-*` | **Status**: Approved |
| `ITP-CHG-001` .. `ITP-CHG-006` | RTE wiring, CP-to-AP boundary, UDS/FiM, abort, islanding, MOD/LOD and pyro integration | `ARCH-CHG-001` .. `ARCH-CHG-003`, `MOD-CHG-001` .. `MOD-CHG-008` | **Status**: Approved |
| `UTP-CHG-001-A/B` .. `UTP-CHG-008-A/B` | Unit, SIL, MC/DC, bit-flip and static-analysis verification | `MOD-CHG-001` .. `MOD-CHG-008`, `SWE4-CHG-001` | **Status**: Approved |

---

## 4. Backward Trace: Canonical ECU ID → Allocated REQ-CHG

| Canonical ECU ID | Allocated requirements | Primary dossier |
|---|---|---|
| `ECU-EN-OBC` | `REQ-CHG-FUN-001`, `003`, `006`, `REQ-CHG-PER-001`, `002`, `REQ-CHG-SAF-001`, `002`, `REQ-CHG-SEC-001`, `003`, `REQ-CHG-IF-003`, `REQ-CHG-ENV-001` | [ecu-en-obc.md](../../ecus/ecu-en-obc.md) |
| `ECU-EN-CCM` | `REQ-CHG-FUN-001`, `006`, `007`, `REQ-CHG-PER-005`, `REQ-CHG-SEC-003`, `REQ-CHG-DIA-002`, `REQ-CHG-IF-003`, `REQ-CHG-ENV-003` | [ecu-en-ccm.md](../../ecus/ecu-en-ccm.md) |
| `ECU-EN-ISO15118` | `REQ-CHG-FUN-003`, `004`, `005`, `006`, `REQ-CHG-PER-005`, `REQ-CHG-SEC-001`, `REQ-CHG-DIA-002`, `003`, `005`, `REQ-CHG-CFG-001`, `REQ-CHG-IF-001`, `003`, `REQ-CHG-SAF-006` | [ecu-en-iso15118.md](../../ecus/ecu-en-iso15118.md) |
| `ECU-EN-MCS` | `REQ-CHG-FUN-004`, `REQ-CHG-PER-003`, `005`, `REQ-CHG-SAF-003`, `006`, `REQ-CHG-DIA-001`, `002`, `005`, `REQ-CHG-CFG-001`, `002`, `REQ-CHG-IF-001`, `003`, `004`, `REQ-CHG-ENV-001`, `002` | [ecu-en-mcs.md](../../ecus/ecu-en-mcs.md) |
| `ECU-EN-V2G` | `REQ-CHG-FUN-003`, `REQ-CHG-PER-002`, `REQ-CHG-SAF-002`, `006`, `REQ-CHG-DIA-002`, `005`, `REQ-CHG-CFG-001`, `003`, `REQ-CHG-SEC-004`, `REQ-CHG-IF-003` | [ecu-en-v2g.md](../../ecus/ecu-en-v2g.md) |
| `ECU-EN-WPTFOD` | `REQ-CHG-FUN-005`, `007`, `REQ-CHG-PER-004`, `REQ-CHG-SAF-004`, `006`, `REQ-CHG-DIA-002`, `004`, `REQ-CHG-CFG-001`, `004`, `REQ-CHG-IF-003`, `005`, `REQ-CHG-ENV-001`, `003`, `004`, `REQ-CHG-SEC-004` | [ecu-en-wptfod.md](../../ecus/ecu-en-wptfod.md) |
| `ECU-EN-IMD` | `REQ-CHG-FUN-002`, `007`, `REQ-CHG-SAF-001`, `005`, `REQ-CHG-DIA-002`, `REQ-CHG-IF-002`, `003`, `REQ-CHG-ENV-003`, `004` | Wave B addition `DERIVED` *(dossier under parallel authoring)* |
| `ECU-EN-PYRO` | `REQ-CHG-SAF-005`, `REQ-CHG-DIA-004`, `REQ-CHG-ENV-004` | Wave B addition `DERIVED` *(dossier under parallel authoring)* |
| `ECU-PT-BMS` | `REQ-CHG-FUN-002`, `003`, `004`, `005`, `REQ-CHG-SAF-001`, `005`, `REQ-CHG-IF-002`, `003` | [ecu-pt-bms.md](../../ecus/ecu-pt-bms.md) |
| `ECU-EN-EFUSE` | `REQ-CHG-FUN-007`, `REQ-CHG-PER-001`, `REQ-CHG-IF-003`, `REQ-CHG-ENV-003`, `004` | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) |

---

## 5. Hazard → Requirement Backward Trace

| Hazard | Mitigating requirements | Standard basis | Verification |
|---|---|---|---|
| `HAZ-CHG-01` Unintended energisation / shock / arc | `REQ-CHG-FUN-001`, `REQ-CHG-FUN-006`, `REQ-CHG-SAF-001`, `REQ-CHG-IF-002` | UN R100, ISO 6469-3, IEC 61851-1 | CP/PP + welded-contact HIL |
| `HAZ-CHG-02` Isolation collapse | `REQ-CHG-FUN-002`, `REQ-CHG-SAF-001`, `REQ-CHG-IF-002`, `REQ-CHG-SAF-005` | UN R100 5.1.3.1, ISO 6469-3 6.3.2 | Isolation bench + fault injection |
| `HAZ-CHG-03` Uncontrolled backfeed / islanding | `REQ-CHG-FUN-003`, `REQ-CHG-PER-002`, `REQ-CHG-SAF-002` | IEEE 1547-2018 clause 8.1.1 | Grid-simulator islanding HIL |
| `HAZ-CHG-04` MCS coupler/cable overheating | `REQ-CHG-FUN-004`, `REQ-CHG-PER-003`, `REQ-CHG-SAF-003`, `REQ-CHG-ENV-002`, `REQ-CHG-IF-004` | IEC TS 63379:2026 | Thermal chamber + sensor faults |
| `HAZ-CHG-05` WPT metal heating / EMF exposure | `REQ-CHG-FUN-005`, `REQ-CHG-PER-004`, `REQ-CHG-SAF-004`, `REQ-CHG-IF-005` | ISO 5474-4:2025, SAE J2954_202408 | 13-object MOD + two-phase LOD |
| `HAZ-CHG-06` Charging into thermal runaway | `REQ-CHG-FUN-006`, `REQ-CHG-SAF-005`, `REQ-CHG-DIA-004` | UN R100 6.15 | Dual-channel pyro + EVCC abort HIL |
| `HAZ-CHG-07` Common-cause decomposition violation | `REQ-CHG-SAF-006`, `REQ-CHG-SEC-003`, `REQ-CHG-ENV-003` | ISO 26262-9 5.4.3 / Table 1 | DFA/FTA + independent power-cut |
| `HAZ-CHG-08` Rogue SECC / diagnostic escalation | `REQ-CHG-SEC-001` .. `REQ-CHG-SEC-004`, `REQ-CHG-DIA-001`, `REQ-CHG-DIA-004` | ISO 15118-20+Amd 1, ISO 14229-1:2026, UN R155 | Penetration + negative TLS/UDS |
| `HAZ-CHG-09` Wrong variant / calibration | `REQ-CHG-CFG-001` .. `REQ-CHG-CFG-004` | IEC TS 63379:2026, IEEE 1547-2018, SAE J2954 | NvM corruption + variant sweep |
| `HAZ-CHG-10` LV collapse | `REQ-CHG-FUN-007`, `REQ-CHG-ENV-003`, `REQ-CHG-ENV-004` | ISO 16750-2:2023 | Supply-dip + selectivity bench |
| `HAZ-CHG-11` EMC-induced false or masked signal | `REQ-CHG-ENV-001`, `REQ-CHG-SEC-003` | UN R10 07 series, SAE J2954 | EMC chamber + live-field injection |
| `HAZ-CHG-12` SOTIF intended-function insufficiency | `REQ-CHG-FUN-001`, `REQ-CHG-FUN-005`, `REQ-CHG-PER-004`, `REQ-CHG-CFG-004` | ISO 21448:2022 | SOTIF trigger-condition matrix |

---

## 6. Trace Completeness Statement and Open Calibration Gaps

**Completeness statement:** every `REQ-CHG-*` requirement in [specification.md](./specification.md) §4.1–§4.8 has at least one `ATP-CHG-*`, `STP-CHG-*`, `ITP-CHG-*` or `UTP-CHG-*` verification artefact, an explicit V-Model level chain in [level-chain.md](./level-chain.md), an allocated canonical ECU ID, and a primary-source or explicitly marked *(illustrative)* / *(assumption)* basis. All 40 requirements, 16 use cases, 12 hazards, 8 modules and 10 canonical ECUs are covered bidirectionally.

**Open calibration gaps:**
1. OEM HARA/TARA to fix ASIL allocations, `<= 20 ms` G1 FTTI *(illustrative)* and `ASIL B(D) + ASIL B(D)` DFA evidence.
2. ISO 15118-20:2022/Amd 1:2026 per-variant service baseline (`AC_DER_IEC`, `AC_DER_SAE`, `MCS`, `MCS_BPT`) and certificate/OCSP trust-anchor operations.
3. IEC TS 63379:2026 supplier PDS thermal model, contact-tube temperature limit, coolant flow/pressure and thermal-transport-loss withstand; secondary-source 100 °C / 50 °C / 60 °C / 5 s figures require primary confirmation.
4. IEEE 1547-2018 regional grid-code category and must-trip / ride-through tables 11–19; only the clause 8.1.1 2 s islanding ceiling is asserted as standard-quoted.
5. `C_CHG_FOD_FTTI_MS` from ISO 5474-4:2025 / SAE J2954_202408 two-phase LOD shutdown and field-decay safety case; `< 50 ms` / `< 20 ms` planning figures are rejected as normative.
6. Numeric DTC/DID/RID hex allocation, `0x29` role bitmaps, `0x27` legacy level retention and DoIP TLS enablement *(assumption)*.
7. LV supply domain (12 V vs 24 V HDV), eFuse I2t curves and selective-coordination order.
8. SOTIF trigger-condition matrix for ambiguous CP duty, small metal objects and undetected EPS drift; ISO 21448:2022 analysis pending OEM.

---

## Reality Cross-Check

| Trace claim | Primary evidence (accessed 2026-12-26) | Verdict and limitation |
|---|---|---|
| ISO 15118-20 Amd 1 defines AC DER and MCS services and an improved security concept | ISO 15118-20:2022/Amd 1:2026 [ISO](https://www.iso.org/standard/87920.html) | Confirmed; 2022-only EVCC stacks do not automatically implement Amendment 1 |
| IEC TS 63379:2026 covers <= 1,500 V DC / <= 3,000 A with thermal sensing or thermal transport | IEC TS 63379:2026 [IEC](https://webstore.iec.ch/en/publication/67975) | Confirmed; numeric derate limits require supplier PDS |
| IEEE 1547-2018 clause 8.1.1 requires island detection and trip within 2 s | IEEE 1547-2018 [IEEE](https://standards.ieee.org/standard/1547-2018.html); [NREL summary](https://docs.nlr.gov/docs/fy20osti/75184.pdf) | Confirmed; regional trip/ride-through tables remain open |
| UL 2202 excludes on-board chargers (clause 1.6) | UL 2202 Ed.3 [ANSI](https://webstore.ansi.org/standards/ul/ul2202ed20222026) | Confirmed; EVSE-side artefacts are not attributed to vehicle ECUs |
| UDS `0x29` PKI Authentication coexists with `0x27` SecurityAccess | ISO 14229-1:2026; AUTOSAR CP R24-11 Dcm [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) | Confirmed; `0x29` ACR challenge-response needs a custom callout |

## References

1. ISO 15118-20:2022 — https://www.iso.org/standard/77845.html ; Amd 1:2026 — https://www.iso.org/standard/87920.html — accessed 2026-12-26.
2. IEC TS 63379:2026 — https://webstore.iec.ch/en/publication/67975 — accessed 2026-12-26.
3. SAE J2954_202408 — https://www.sae.org/standards/content/j2954_202408 ; ISO 5474-4:2025 — https://www.iso.org/standard/81300.html — accessed 2026-12-26.
4. IEEE Std 1547-2018 — https://standards.ieee.org/standard/1547-2018.html — accessed 2026-12-26.
5. UL 2202 Ed.3 — https://webstore.ansi.org/standards/ul/ul2202ed20222026 — accessed 2026-12-26.
6. UN R100 Rev.3 — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf ; ISO 6469-3:2021 — https://www.iso.org/standard/81746.html — accessed 2026-12-26.
7. ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm/Dem/FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
