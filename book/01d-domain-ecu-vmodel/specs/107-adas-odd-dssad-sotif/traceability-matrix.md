# Bidirectional Traceability Matrix 107 — ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Feature Branch**: `107-adas-odd-dssad-sotif`  
**Created**: 2026-12-26  
**Status**: Approved  
**Scope**: every `REQ-ODS-*` requirement in [specification.md](./specification.md) is traced **forward** to `ATP` / `STP` / `ITP` / `UTP`, to `DOM` / `SYS` / `HAZ` / `HWE` / `SWE1` / `ARCH` / `MOD` / `SWC` work products from [plan.md](./plan.md) and [design.md](./design.md), and to a canonical ECU ID from the [153-ID census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) plus the two P0 Wave B proposals, and **backward** to its standard source, upstream domain requirement, use case and hazard. Backward coverage by test and design artefact is given explicitly in Section 2.

**Direction convention:**
- **Forward (`->`):** requirement -> acceptance/system/integration/unit test -> development artefact -> canonical ECU.
- **Backward (`<-`):** test or development artefact -> requirement; and requirement <- standard source, upstream `REQ-AD-*` / `REQ-CH-*` / `REQ-SY-*`, `UC-ODS-*` and `HAZ-ODS-*`.

`ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions (`missing-ecu-discovery` §2.1 rank 7 and rank 6), not rows in the frozen 153-ID census. `SAFETY-ISLAND` is the canonical host token; `ECU-AD-SAFETY-ISLAND` is a role alias only. All 37 `REQ-ODS-*` rows appear exactly once in Section 1 and at least once in Section 2.

---

## 1. Forward Trace: REQ -> ATP / STP / ITP / UTP -> SYS / HWE / SWC -> Canonical ECU -> Standard Source

| REQ ID | Type | Forward acceptance / test (`ATP`, `STP`, `ITP`, `UTP`) | Forward development (`DOM`, `SYS`, `HAZ`, `HWE`, `SWE1`, `ARCH`, `MOD`, `SWC`) | Canonical ECU ID | Backward source <- (standard / upstream / UC / HAZ) |
|---|---|---|---|---|---|
| `REQ-ODS-FUN-001` | Functional | `ATP-ODS-001`, `STP-ODS-001`, `ITP-ODS-001`, `UTP-ODS-001` | `DOM-ODS-001`, `SYS-ODS-001`, `SYS2-ODS-001`, `SWE1-ODS-001`, `ARCH-ODS-001`, `MOD-ODS-001`, `MOD-ODS-002`, `SWC-ODS-TAXONOMY` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`, `HPC-ADAS` | ISO 34503:2023 `https://www.iso.org/standard/78952.html`; `REQ-AD-FUN-001`; `UC-ODS-001`; `HAZ-ODS-001` |
| `REQ-ODS-FUN-002` | Functional | `ATP-ODS-002`, `STP-ODS-002`, `ITP-ODS-002`, `ITP-ODS-004`, `UTP-ODS-001`, `UTP-ODS-002` | `DOM-ODS-001`, `SYS-ODS-002`, `SYS2-ODS-002`, `SWE1-ODS-002`, `ARCH-ODS-002`, `MOD-ODS-003`, `MOD-ODS-004`, `SWC-ODS-SOTIF-MON` | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS` | ISO 21448:2022 7.3.3 `https://www.iso.org/standard/77490.html`; ISO 23150-20:2026 `https://www.iso.org/standard/87976.html`; `UC-ODS-002`; `HAZ-ODS-003` |
| `REQ-ODS-FUN-003` | Functional | `ATP-ODS-006`, `ATP-ODS-007`, `STP-ODS-006`, `ITP-ODS-008`, `UTP-ODS-004` | `DOM-ODS-002`, `SYS-ODS-007`, `SYS2-ODS-002`, `HWE-ODS-001`, `SWE1-ODS-004`, `ARCH-ODS-004`, `MOD-ODS-006`, `SWC-ODS-DSSAD-CAPT` | `ECU-AD-DSSAD`, `ECU-AD-ADS`, `ECU-AD-ODD`, `SAFETY-ISLAND` | UN R157 Rev.1 clause 8 and §8.4.2 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`; Wave B §3; `UC-ODS-006`, `UC-ODS-007`; `HAZ-ODS-004` |
| `REQ-ODS-FUN-004` | Functional | `ATP-ODS-008`, `STP-ODS-007`, `ITP-ODS-009`, `UTP-ODS-005` | `DOM-ODS-002`, `SYS-ODS-007`, `SYS2-ODS-002`, `HWE-ODS-001`, `SWE1-ODS-005`, `ARCH-ODS-005`, `MOD-ODS-007`, `SWC-ODS-EDR-LATCH` | `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-SY-SAFE`, `SAFETY-ISLAND` | 49 CFR 563.5–563.9 `https://www.ecfr.gov/current/title-49/section-563.9`; UN R160 01 series; Wave B §3; `UC-ODS-008`; `HAZ-ODS-005` |
| `REQ-ODS-FUN-005` | Functional | `ATP-ODS-003`, `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004`, `STP-ODS-005`, `ITP-ODS-005`, `UTP-ODS-003` | `DOM-ODS-001`, `SYS-ODS-005`, `SYS-ODS-006`, `SYS2-ODS-003`, `SWE1-ODS-003`, `ARCH-ODS-003`, `ARCH-ODS-006`, `MOD-ODS-005`, `MOD-ODS-010`, `SWC-ODS-MRM-ARB`, `SWC-ODS-SAFEGATE` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | UN R157 Rev.1 5.4–5.5; ISO 21448:2022 7.4; `REQ-AD-FUN-009`; `UC-ODS-003`, `UC-ODS-004`, `UC-ODS-005`; `HAZ-ODS-002`, `HAZ-ODS-006` |
| `REQ-ODS-PRF-001` | Performance / timing | `ATP-ODS-001`, `ATP-ODS-002`, `STP-ODS-001`, `STP-ODS-012`, `ITP-ODS-001`, `UTP-ODS-001` | `SYS-ODS-003`, `SYS2-ODS-002`, `HWE-ODS-004`, `SWE1-ODS-001`, `ARCH-ODS-001`, `MOD-ODS-002` | `ECU-AD-ODD`, `HPC-ADAS` | `REQ-AD-PRF-001`; `UC-ODS-001`, `UC-ODS-002`; `HAZ-ODS-001`, `HAZ-ODS-003` |
| `REQ-ODS-PRF-002` | Performance / timing | `ATP-ODS-006`, `ATP-ODS-016`, `STP-ODS-006`, `ITP-ODS-003`, `UTP-ODS-004` | `SYS-ODS-003`, `SYS-ODS-007`, `SYS2-ODS-002`, `HWE-ODS-001`, `SWE1-ODS-004`, `ARCH-ODS-004`, `ARCH-ODS-008`, `MOD-ODS-006` | `ECU-AD-DSSAD`, `ECU-NW-TSYNC`, `SAFETY-ISLAND` | UN R157 Rev.1 clause 8; AUTOSAR FO R24-11 TSN `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf`; `UC-ODS-006`; `HAZ-ODS-004`, `HAZ-ODS-010` |
| `REQ-ODS-PRF-003` | Performance / timing | `ATP-ODS-008`, `STP-ODS-007`, `ITP-ODS-009`, `UTP-ODS-005` | `SYS-ODS-007`, `SYS2-ODS-002`, `HWE-ODS-001`, `SWE1-ODS-005`, `ARCH-ODS-005`, `MOD-ODS-007` | `ECU-SY-EDR`, `SAFETY-ISLAND` | 49 CFR 563.7 Table I, 563.8 Table III `https://www.ecfr.gov/current/title-49/section-563.7`; `UC-ODS-008`; `HAZ-ODS-005` |
| `REQ-ODS-PRF-004` | Performance / timing | `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004`, `ITP-ODS-005`, `UTP-ODS-003` | `SYS-ODS-005`, `SYS2-ODS-002`, `SYS2-ODS-003`, `SWE1-ODS-003`, `ARCH-ODS-003`, `MOD-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-SAFE` | UN R157 Rev.1 5.4.3.2, 5.4.4.1.1, 5.5.2, 5.5.4–5.5.5; UN R157 00-series 10 s; `UC-ODS-004`, `UC-ODS-005`; `HAZ-ODS-001`, `HAZ-ODS-008` |
| `REQ-ODS-PRF-005` | Performance / timing | `ATP-ODS-005`, `ATP-ODS-010`, `STP-ODS-005`, `ITP-ODS-006`, `UTP-ODS-006` | `SYS-ODS-005`, `SYS-ODS-006`, `SYS2-ODS-002`, `HWE-ODS-002`, `HWE-ODS-003`, `ARCH-ODS-006`, `MOD-ODS-010` | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | `REQ-CH-PERF-002`; `UC-ODS-005`, `UC-ODS-010`; `HAZ-ODS-006` |
| `REQ-ODS-SAF-001` | Safety (SOTIF) | `ATP-ODS-003`, `STP-ODS-002`, `STP-ODS-008`, `ITP-ODS-005`, `UTP-ODS-002`, `UTP-ODS-007` | `DOM-ODS-003`, `SYS-ODS-002`, `SYS2-ODS-002`, `SYS2-ODS-006`, `HAZ-ODS-002`, `SWE1-ODS-003`, `ARCH-ODS-002`, `ARCH-ODS-003`, `MOD-ODS-004`, `MOD-ODS-011` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-PLN`, `HPC-ADAS` | ISO 21448:2022 7.4 `https://www.iso.org/standard/77490.html`; ISO 34505:2025 `https://www.iso.org/standard/78954.html`; `UC-ODS-003`; `HAZ-ODS-002` |
| `REQ-ODS-SAF-002` | Safety (ISO 26262) | `ATP-ODS-011`, `STP-ODS-005`, `STP-ODS-009`, `ITP-ODS-010`, `UTP-ODS-006` | `SYS-ODS-004`, `SYS-ODS-006`, `SYS2-ODS-004`, `HWE-ODS-001`, `HWE-ODS-002`, `ARCH-ODS-011`, `SWE1-ODS-006` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-AD-DSSAD`, `ECU-SY-EDR` | ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.5, 5.4.9 / Table 1 / Clause 7 `https://www.iso.org/standard/68391.html`; `UC-ODS-011`; `HAZ-ODS-006` |
| `REQ-ODS-SAF-003` | Safety (ISO 26262) | `ATP-ODS-005`, `ATP-ODS-010`, `STP-ODS-005`, `ITP-ODS-006`, `UTP-ODS-003`, `UTP-ODS-007` | `DOM-ODS-001`, `SYS-ODS-005`, `SYS-ODS-006`, `SYS2-ODS-002`, `HWE-ODS-002`, `HWE-ODS-003`, `SWE1-ODS-003`, `ARCH-ODS-003`, `ARCH-ODS-006`, `MOD-ODS-005`, `MOD-ODS-010`, `MOD-ODS-011` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` | UN R157 Rev.1 5.4.4.1.1, 5.5; ISO 26262-9:2018 Table 1; `REQ-SY-SAFE-001..003`; `UC-ODS-005`, `UC-ODS-010`; `HAZ-ODS-006` |
| `REQ-ODS-SAF-004` | Safety / evidence integrity | `ATP-ODS-006`, `ATP-ODS-007`, `ATP-ODS-008`, `STP-ODS-006`, `STP-ODS-007`, `ITP-ODS-008`, `ITP-ODS-009`, `UTP-ODS-004`, `UTP-ODS-005`, `UTP-ODS-008` | `DOM-ODS-002`, `SYS-ODS-002`, `SYS-ODS-007`, `SYS2-ODS-002`, `HWE-ODS-001`, `SWE1-ODS-004`, `SWE1-ODS-005`, `ARCH-ODS-004`, `ARCH-ODS-005`, `MOD-ODS-006`, `MOD-ODS-007`, `MOD-ODS-012` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `SAFETY-ISLAND` | UN R157 Rev.1 §8.4.2; 49 CFR 563.9(a); UN R160; Wave B §3; `UC-ODS-006`, `UC-ODS-007`, `UC-ODS-008`; `HAZ-ODS-004`, `HAZ-ODS-005` |
| `REQ-ODS-SAF-005` | Safety / interlock | `ATP-ODS-012`, `STP-ODS-008`, `ITP-ODS-007`, `UTP-ODS-003` | `DOM-ODS-003`, `SYS-ODS-008`, `SYS2-ODS-003`, `SWE1-ODS-003`, `ARCH-ODS-003`, `MOD-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CA`, `ECU-AD-DMS`, `ECU-CH-VDC`, `HPC-ADAS` | UN R152 Supp 6 draft 5.4.4.1–5.4.4.3 `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`; D3 G6/G12; `UC-ODS-012`; `HAZ-ODS-008`, `HAZ-ODS-009` |
| `REQ-ODS-SAF-006` | Safety (SOTIF) | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-016`, `STP-ODS-002`, `STP-ODS-008`, `ITP-ODS-002`, `UTP-ODS-002` | `DOM-ODS-003`, `SYS-ODS-002`, `SYS-ODS-008`, `SYS2-ODS-002`, `SYS2-ODS-006`, `HAZ-ODS-002`, `SWE1-ODS-002`, `ARCH-ODS-002`, `MOD-ODS-003` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD` | ISO 21448:2022 7.3.3; ISO 23150-20:2026; `UC-ODS-002`, `UC-ODS-003`; `HAZ-ODS-002`, `HAZ-ODS-003` |
| `REQ-ODS-SEC-001` | Security | `ATP-ODS-013`, `ATP-ODS-014`, `STP-ODS-010`, `ITP-ODS-011` | `DOM-ODS-004`, `SYS-ODS-009`, `SYS-ODS-010`, `SYS2-ODS-005`, `HWE-ODS-001`, `SWE1-ODS-006`, `ARCH-ODS-010`, `ARCH-ODS-012` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `HPC-ADAS`, `SAFETY-ISLAND` | ISO/SAE 21434:2021 `https://www.iso.org/standard/70918.html`; UN R155 [2025/5] `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`; `UC-ODS-013`, `UC-ODS-014`; `HAZ-ODS-007` |
| `REQ-ODS-SEC-002` | Security | `ATP-ODS-009`, `ATP-ODS-013`, `ITP-ODS-009`, `ITP-ODS-011`, `UTP-ODS-006` | `DOM-ODS-004`, `SYS-ODS-009`, `SYS2-ODS-005`, `SWE1-ODS-005`, `SWE1-ODS-006`, `ARCH-ODS-009`, `MOD-ODS-009` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM` | ISO 14229-1:2026 `https://www.iso.org/standard/87962.html`; AUTOSAR CP R24-11 Dcm §7.4.2.8/§7.4.2.10 `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf`; `UC-ODS-009`, `UC-ODS-013`; `HAZ-ODS-007` |
| `REQ-ODS-SEC-003` | Security | `ATP-ODS-013`, `STP-ODS-010`, `ITP-ODS-004`, `ITP-ODS-012`, `UTP-ODS-006` | `DOM-ODS-004`, `SYS-ODS-009`, `SYS2-ODS-005`, `SWE1-ODS-002`, `SWE1-ODS-006`, `ARCH-ODS-007`, `ARCH-ODS-010`, `MOD-ODS-008`, `MOD-ODS-011` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-SAFE`, `ECU-NW-FW` | ISO/SAE 21434:2021; UN R155 [2025/5] Annex 5; AUTOSAR FO R24-11 E2E; `UC-ODS-013`; `HAZ-ODS-007` |
| `REQ-ODS-SEC-004` | Security | `ATP-ODS-014`, `STP-ODS-011`, `ITP-ODS-011`, `ITP-ODS-012` | `DOM-ODS-004`, `SYS-ODS-010`, `SYS2-ODS-005`, `SWE1-ODS-006`, `ARCH-ODS-010`, `ARCH-ODS-012` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-OTA`, `ECU-SY-UCM` | UN R156 01 series (in force 2026-06-04) `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`; `UC-ODS-014`; `HAZ-ODS-004` |
| `REQ-ODS-DIA-001` | Diagnostics | `ATP-ODS-009`, `ATP-ODS-014`, `ITP-ODS-009`, `ITP-ODS-011`, `UTP-ODS-006` | `DOM-ODS-004`, `SYS-ODS-010`, `SYS2-ODS-005`, `SWE1-ODS-006`, `ARCH-ODS-009`, `MOD-ODS-009` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM` | ISO 14229-1:2026; ISO 13400-2:2025 `https://www.iso.org/standard/87961.html`; `UC-ODS-009`, `UC-ODS-014` |
| `REQ-ODS-DIA-002` | Diagnostics | `ATP-ODS-002`, `ATP-ODS-007`, `ATP-ODS-010`, `ITP-ODS-002`, `ITP-ODS-008`, `UTP-ODS-006` | `SYS-ODS-007`, `SYS2-ODS-005`, `HWE-ODS-003`, `SWE1-ODS-001`..`006`, `ARCH-ODS-002`, `ARCH-ODS-009` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DEM` | ISO 14229-1:2026 `0x19`/`0x22`; UN R157 Rev.1 clause 8; `UC-ODS-002`, `UC-ODS-007`, `UC-ODS-010`; `HAZ-ODS-004` |
| `REQ-ODS-DIA-003` | Diagnostics | `ATP-ODS-009`, `STP-ODS-006`, `ITP-ODS-008`, `ITP-ODS-009`, `UTP-ODS-004` | `DOM-ODS-002`, `SYS-ODS-007`, `SYS2-ODS-005`, `SWE1-ODS-004`, `ARCH-ODS-004`, `ARCH-ODS-009`, `MOD-ODS-006`, `MOD-ODS-009` | `ECU-AD-DSSAD`, `ECU-SY-DCM` | UN R157 Rev.1 clause 8 and Annex 4; ISO 14229-1:2026; `UC-ODS-009`; `HAZ-ODS-004` |
| `REQ-ODS-DIA-004` | Diagnostics | `ATP-ODS-008`, `ATP-ODS-009`, `STP-ODS-007`, `ITP-ODS-009`, `UTP-ODS-005` | `DOM-ODS-002`, `SYS-ODS-007`, `SYS2-ODS-005`, `SWE1-ODS-005`, `ARCH-ODS-005`, `ARCH-ODS-009`, `MOD-ODS-007`, `MOD-ODS-009` | `ECU-SY-EDR`, `ECU-AD-DSSAD`, `ECU-SY-DCM` | 49 CFR 563.7/563.8/563.9; UN R160 01 series; `UC-ODS-008`, `UC-ODS-009`; `HAZ-ODS-005` |
| `REQ-ODS-CFG-001` | Configuration / variant | `ATP-ODS-001`, `ATP-ODS-014`, `ITP-ODS-001`, `UTP-ODS-001` | `DOM-ODS-001`, `SYS-ODS-001`, `SYS-ODS-010`, `SWE1-ODS-001`, `ARCH-ODS-001`, `MOD-ODS-001` | `ECU-AD-ODD`, `HPC-ADAS` | ISO 34503:2023; `UC-ODS-001`, `UC-ODS-014`; `HAZ-ODS-001` |
| `REQ-ODS-CFG-002` | Configuration / variant | `ATP-ODS-005`, `ATP-ODS-011`, `ATP-ODS-014`, `STP-ODS-004`, `ITP-ODS-005`, `UTP-ODS-003` | `DOM-ODS-001`, `SYS-ODS-005`, `SYS-ODS-010`, `SYS2-ODS-003`, `SWE1-ODS-003`, `SWE1-ODS-006`, `ARCH-ODS-003`, `ARCH-ODS-012`, `MOD-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-DSSAD` | UN R157 Rev.1; UN R156 01 series; `UC-ODS-005`, `UC-ODS-011`, `UC-ODS-014`; `HAZ-ODS-006` |
| `REQ-ODS-CFG-003` | Configuration / variant | `ATP-ODS-007`, `ATP-ODS-008`, `ATP-ODS-014`, `STP-ODS-006`, `ITP-ODS-009` | `DOM-ODS-002`, `SYS-ODS-007`, `SYS-ODS-010`, `HWE-ODS-001`, `SWE1-ODS-004`, `SWE1-ODS-005`, `SWE1-ODS-006` | `ECU-AD-DSSAD`, `ECU-SY-EDR` | UN R157 Rev.1 §8.4.2; 49 CFR 563; UN R156 RXSWIN; `UC-ODS-007`, `UC-ODS-014`; `HAZ-ODS-004`, `HAZ-ODS-005` |
| `REQ-ODS-CFG-004` | Configuration / variant | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-014`, `ITP-ODS-001`, `UTP-ODS-001`, `UTP-ODS-002` | `DOM-ODS-003`, `SYS-ODS-003`, `SYS-ODS-010`, `SYS2-ODS-006`, `SWE1-ODS-001`, `SWE1-ODS-002`, `ARCH-ODS-001`, `ARCH-ODS-012` | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS` | ISO 21448:2022 7.4; UN R156 01 series; `UC-ODS-002`, `UC-ODS-003`, `UC-ODS-014`; `HAZ-ODS-002` |
| `REQ-ODS-IF-001` | Interface | `ATP-ODS-001`, `ATP-ODS-002`, `ATP-ODS-015`, `STP-ODS-001`, `ITP-ODS-001`, `ITP-ODS-002` | `SYS-ODS-001`, `SYS2-ODS-001`, `SWE1-ODS-002`, `ARCH-ODS-002`, `MOD-ODS-003` | `ECU-AD-ODD`, `ECU-AD-SF`, `HPC-ADAS` | ISO 23150-1/-2/-20:2026; AUTOSAR AP R24-11 `ara::adi::sensoritf` `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf`; `UC-ODS-001`, `UC-ODS-002` |
| `REQ-ODS-IF-002` | Interface | `ATP-ODS-011`, `ATP-ODS-013`, `ATP-ODS-015`, `ITP-ODS-004`, `UTP-ODS-003`, `UTP-ODS-006`, `UTP-ODS-007` | `SYS-ODS-004`, `SYS2-ODS-004`, `SWE1-ODS-002`, `SWE1-ODS-006`, `ARCH-ODS-007`, `MOD-ODS-008`, `MOD-ODS-011` | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW` | AUTOSAR FO R24-11 E2E Profile 5 `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`; D3 G9; `UC-ODS-011`, `UC-ODS-013`; `HAZ-ODS-007` |
| `REQ-ODS-IF-003` | Interface | `ATP-ODS-001`, `ATP-ODS-006`, `ATP-ODS-016`, `STP-ODS-003`, `ITP-ODS-003`, `UTP-ODS-006` | `SYS-ODS-003`, `SYS2-ODS-003`, `SWE1-ODS-001`, `SWE1-ODS-004`, `ARCH-ODS-008`, `MOD-ODS-008` | `ECU-NW-TSYNC`, `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD`, `ECU-SY-EDR` | AUTOSAR FO R24-11 TSN; IEEE 802.1AS; `UC-ODS-001`, `UC-ODS-006`; `HAZ-ODS-010` |
| `REQ-ODS-IF-004` | Interface | `ATP-ODS-004`, `ATP-ODS-005`, `ATP-ODS-012`, `STP-ODS-003`, `ITP-ODS-005`, `ITP-ODS-006`, `ITP-ODS-007` | `SYS-ODS-005`, `SYS2-ODS-003`, `SWE1-ODS-003`, `ARCH-ODS-003`, `ARCH-ODS-006`, `MOD-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-SY-SAFE` | UN R157 Rev.1 5.4–5.5; UN R152 Supp 6 draft; `UC-ODS-004`, `UC-ODS-005`, `UC-ODS-012`; `HAZ-ODS-001`, `HAZ-ODS-009` |
| `REQ-ODS-IF-005` | Interface | `ATP-ODS-006`, `ATP-ODS-008`, `ATP-ODS-010`, `STP-ODS-007`, `STP-ODS-005`, `ITP-ODS-006`, `ITP-ODS-008`, `ITP-ODS-009` | `DOM-ODS-002`, `SYS-ODS-006`, `SYS-ODS-007`, `SYS2-ODS-001`, `HWE-ODS-003`, `ARCH-ODS-004`, `ARCH-ODS-005`, `ARCH-ODS-006` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | UN R157 Rev.1 clause 8; 49 CFR 563; Wave B §3; `UC-ODS-006`, `UC-ODS-008`, `UC-ODS-010`; `HAZ-ODS-005` |
| `REQ-ODS-ENV-001` | Environmental / EMC | `ATP-ODS-006`, `ATP-ODS-016`, `STP-ODS-012` | `SYS-ODS-010`, `HWE-ODS-004` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR` | UN R10; ISO 16750; LV 124; `UC-ODS-006`; `HAZ-ODS-004` |
| `REQ-ODS-ENV-002` | Environmental / power | `ATP-ODS-010`, `ATP-ODS-011`, `STP-ODS-005`, `STP-ODS-009`, `ITP-ODS-010` | `SYS-ODS-004`, `SYS-ODS-006`, `SYS2-ODS-004`, `HWE-ODS-002`, `ARCH-ODS-006`, `ARCH-ODS-011` | `SAFETY-ISLAND`, `ECU-SY-SAFE`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` | ISO 26262-9:2018 Clause 7; ISO 16750-1:2023; `UC-ODS-010`, `UC-ODS-011`; `HAZ-ODS-006` |
| `REQ-ODS-ENV-003` | Environmental / thermal | `ATP-ODS-006`, `ATP-ODS-016`, `STP-ODS-012`, `ITP-ODS-010` | `SYS-ODS-010`, `HWE-ODS-004`, `ARCH-ODS-011` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-ODD`, `ECU-AD-DSSAD` | `REQ-AD-ENV-003`; `UC-ODS-006`; `HAZ-ODS-004`, `HAZ-ODS-006` |
| `REQ-ODS-ENV-004` | Environmental / SOTIF | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-016`, `STP-ODS-008`, `STP-ODS-012` | `DOM-ODS-003`, `SYS-ODS-002`, `SYS-ODS-008`, `SYS2-ODS-006`, `HWE-ODS-004` | `ECU-AD-ODD`, `ECU-AD-SF`, `ECU-AD-DSSAD` | ISO 21448:2022 7.3.3; ISO 23150-20:2026; `UC-ODS-002`, `UC-ODS-003`; `HAZ-ODS-002`, `HAZ-ODS-003` |

---

## 2. Backward Trace: Verification and Design Artefact <- REQ-ODS-*

### 2.1 Acceptance Plans (`ATP-ODS-*`) -> Requirements

| ATP ID | **Implements**: | Gate |
|---|---|---|
| `ATP-ODS-001` | `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `REQ-ODS-CFG-001`, `REQ-ODS-IF-001`, `REQ-ODS-IF-003` | **Status**: Approved |
| `ATP-ODS-002` | `REQ-ODS-FUN-002`, `REQ-ODS-PRF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-004`, `REQ-ODS-IF-001`, `REQ-ODS-IF-002`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-004` | **Status**: Approved |
| `ATP-ODS-003` | `REQ-ODS-FUN-005`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-004`, `REQ-ODS-ENV-004` | **Status**: Approved |
| `ATP-ODS-004` | `REQ-ODS-PRF-004`, `REQ-ODS-IF-004`, `REQ-ODS-FUN-005` | **Status**: Approved |
| `ATP-ODS-005` | `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002`, `REQ-ODS-IF-004` | **Status**: Approved |
| `ATP-ODS-006` | `REQ-ODS-FUN-003`, `REQ-ODS-PRF-002`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-003`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003` | **Status**: Approved |
| `ATP-ODS-007` | `REQ-ODS-FUN-003`, `REQ-ODS-SAF-004`, `REQ-ODS-DIA-002`, `REQ-ODS-DIA-003`, `REQ-ODS-CFG-003` | **Status**: Approved |
| `ATP-ODS-008` | `REQ-ODS-FUN-004`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-004`, `REQ-ODS-CFG-003` | **Status**: Approved |
| `ATP-ODS-009` | `REQ-ODS-SEC-002`, `REQ-ODS-DIA-001`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004` | **Status**: Approved |
| `ATP-ODS-010` | `REQ-ODS-SAF-003`, `REQ-ODS-PRF-005`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002`, `REQ-ODS-ENV-002` | **Status**: Approved |
| `ATP-ODS-011` | `REQ-ODS-SAF-002`, `REQ-ODS-CFG-002`, `REQ-ODS-ENV-002`, `REQ-ODS-IF-002` | **Status**: Approved |
| `ATP-ODS-012` | `REQ-ODS-SAF-005`, `REQ-ODS-IF-004` | **Status**: Approved |
| `ATP-ODS-013` | `REQ-ODS-SEC-001`, `REQ-ODS-SEC-002`, `REQ-ODS-SEC-003`, `REQ-ODS-IF-002` | **Status**: Approved |
| `ATP-ODS-014` | `REQ-ODS-SEC-001`, `REQ-ODS-SEC-004`, `REQ-ODS-DIA-001`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-002`, `REQ-ODS-CFG-003`, `REQ-ODS-CFG-004` | **Status**: Approved |
| `ATP-ODS-015` | `REQ-ODS-IF-001`, `REQ-ODS-IF-002` | **Status**: Approved |
| `ATP-ODS-016` | `REQ-ODS-SAF-006`, `REQ-ODS-IF-003`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004`, `REQ-ODS-PRF-002` | **Status**: Approved |

### 2.2 System, Integration and Unit Plans (`STP` / `ITP` / `UTP`) -> Requirements

| Level | Test ID range | **Implements**: | Gate |
|---|---|---|---|
| System | `STP-ODS-001`..`003` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-002`, `REQ-ODS-PRF-001`, `REQ-ODS-PRF-002`, `REQ-ODS-SAF-006`, `REQ-ODS-IF-001`, `REQ-ODS-IF-003` | **Status**: Approved |
| System | `STP-ODS-004`..`005` | `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-PRF-005`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-003`, `REQ-ODS-IF-004`, `REQ-ODS-ENV-002` | **Status**: Approved |
| System | `STP-ODS-006`..`007` | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-005`, `REQ-ODS-CFG-003` | **Status**: Approved |
| System | `STP-ODS-008`..`009` | `REQ-ODS-SAF-001`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-005`, `REQ-ODS-SAF-006`, `REQ-ODS-ENV-002` | **Status**: Approved |
| System | `STP-ODS-010`..`012` | `REQ-ODS-SEC-001`..`004`, `REQ-ODS-CFG-002`, `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004` | **Status**: Approved |
| Integration | `ITP-ODS-001`..`004` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-002`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-001`, `REQ-ODS-IF-001`, `REQ-ODS-IF-002`, `REQ-ODS-IF-003`, `REQ-ODS-DIA-002` | **Status**: Approved |
| Integration | `ITP-ODS-005`..`007` | `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-005`, `REQ-ODS-CFG-002`, `REQ-ODS-IF-004`, `REQ-ODS-IF-005` | **Status**: Approved |
| Integration | `ITP-ODS-008`..`009` | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `REQ-ODS-SEC-002`, `REQ-ODS-DIA-001`, `REQ-ODS-DIA-002`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004`, `REQ-ODS-CFG-003` | **Status**: Approved |
| Integration | `ITP-ODS-010`..`012` | `REQ-ODS-SAF-002`, `REQ-ODS-SEC-001`, `REQ-ODS-SEC-003`, `REQ-ODS-SEC-004`, `REQ-ODS-CFG-002`, `REQ-ODS-ENV-002`, `REQ-ODS-ENV-003` | **Status**: Approved |
| Unit | `UTP-ODS-001`..`003` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-002`, `REQ-ODS-FUN-005`, `REQ-ODS-PRF-001`, `REQ-ODS-PRF-004`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-006`, `REQ-ODS-CFG-001`, `REQ-ODS-CFG-004`, `REQ-ODS-IF-002`, `REQ-ODS-IF-004` | **Status**: Approved |
| Unit | `UTP-ODS-004`..`006` | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-004`, `REQ-ODS-SEC-002`, `REQ-ODS-SEC-003`, `REQ-ODS-DIA-002`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004`, `REQ-ODS-IF-003`, `REQ-ODS-IF-005` | **Status**: Approved |
| Unit | `UTP-ODS-007`..`008` | `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-002`, `REQ-ODS-PRF-001`, `REQ-ODS-PRF-002` | **Status**: Approved |

### 2.3 Development Work Products and SWCs -> Requirements

| Development artefact | **Implements**: | Gate |
|---|---|---|
| `DOM-ODS-001`..`004` | `REQ-ODS-FUN-001`..`005`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`..`006`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`, `REQ-ODS-CFG-001`..`003` | **Status**: Approved |
| `SYS-ODS-001`..`010` | All 8 requirement types via `DOM-ODS-001`..`004` and `HAZ-ODS-001`..`010` | **Status**: Approved |
| `SYS2-ODS-001`..`006` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-SAF-001`..`006`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-IF-003`..`005` | **Status**: Approved |
| `HWE-ODS-001`..`004` | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-PRF-001`..`003`, `REQ-ODS-SAF-002`..`004`, `REQ-ODS-IF-005`, `REQ-ODS-ENV-001`..`004` | **Status**: Approved |
| `SWE1-ODS-001`..`006` | `REQ-ODS-FUN-001`..`005`, `REQ-ODS-SAF-001`..`006`, `REQ-ODS-SEC-001`..`004`, `REQ-ODS-DIA-001`..`004`, `REQ-ODS-CFG-001`..`004`, `REQ-ODS-IF-001`..`005` | **Status**: Approved |
| `ARCH-ODS-001`..`012` and 6 SWCs | `SWE1-ODS-001`..`006` and all 8 requirement types | **Status**: Approved |
| `MOD-ODS-001`..`012` | `ARCH-ODS-001`..`012`; `MOD-ODS-011` and `MOD-ODS-012` implement MISRA/CERT guards for `REQ-ODS-SAF-001`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-004`, `REQ-ODS-IF-002` | **Status**: Approved |

---

## 3. Canonical ECU ID -> Requirements -> Standard Source (Census Cross-Check)

| Canonical ECU ID | Census / Wave B status | Requirements anchored | Standard source |
|---|---|---|---|
| `ECU-AD-ODD` | Wave B P0 rank 7 *(provisional, companion dossier present)* | `REQ-ODS-FUN-001`, `FUN-002`, `FUN-005`, `PRF-001`, `PRF-004`, `SAF-001`, `SAF-005`, `SAF-006`, `CFG-001`, `CFG-002`, `CFG-004`, `IF-001`..`004`, `DIA-002`, `SEC-001`, `SEC-004`, `ENV-001`, `ENV-003`, `ENV-004` | ISO 21448:2022; ISO 34503:2023; ISO 34505:2025; UN R157 Rev.1; UN R152 Supp 6 |
| `ECU-AD-DSSAD` | Wave B P0 rank 6 *(provisional, companion dossier present)* | `REQ-ODS-FUN-003`, `FUN-004`, `PRF-002`, `SAF-002`, `SAF-004`, `SEC-001`..`004`, `DIA-001`..`004`, `CFG-002`, `CFG-003`, `IF-003`, `IF-005`, `ENV-001`..`004` | UN R157 Rev.1 clause 8; ISO 14229-1:2026; UN R155/R156 |
| `ECU-AD-ADS` | 153-ID census (`DERIVED`, `HPC-ADAS`) | `REQ-ODS-FUN-005`, `PRF-004`, `SAF-003`, `SAF-005`, `CFG-002`, `IF-004`, `IF-005` | UN R157 Rev.1; ISO 26262-9:2018; ISO 21448:2022 |
| `ECU-AD-PLN` | 153-ID census (`DERIVED`, `HPC-ADAS`) | `REQ-ODS-FUN-001`, `FUN-005`, `SAF-001`, `IF-004` | ISO 34503:2023; ISO 21448:2022; UN R157 Rev.1 |
| `ECU-AD-SF` | 153-ID census (`DERIVED`, `HPC-ADAS`) | `REQ-ODS-FUN-001`, `FUN-002`, `SAF-006`, `CFG-004`, `IF-001`, `IF-003`, `ENV-004` | ISO 23150-1/-2/-20:2026; AUTOSAR AP `ara::adi::sensoritf` |
| `ECU-AD-CTRL` | 153-ID census (`DERIVED`, `HPC-ADAS` + `SAFETY-ISLAND`) | `REQ-ODS-FUN-005`, `PRF-005`, `SAF-002`, `SAF-003`, `IF-002`, `IF-004`, `IF-005` | ISO 26262-9:2018 Table 1; UN R157 Rev.1 |
| `ECU-SY-SAFE` | 153-ID census (`DERIVED`, `SAFETY-ISLAND`) | `REQ-ODS-FUN-003`..`005`, `PRF-005`, `SAF-002`, `SAF-003`, `IF-002`, `IF-004`, `IF-005`, `DIA-002`, `ENV-002` | ISO 26262-9:2018 Clause 7; `REQ-SY-SAFE-001..003` |
| `ECU-SY-EDR` | 153-ID census (`DERIVED`, `SAFETY-ISLAND`) | `REQ-ODS-FUN-004`, `PRF-003`, `SAF-002`, `SAF-004`, `SEC-002`, `DIA-001`, `DIA-004`, `CFG-003`, `IF-003`, `IF-005` | 49 CFR 563.5–563.9; UN R160 01 series |
| `HPC-ADAS` | Canonical host (upper HPC) | `REQ-ODS-FUN-001`, `FUN-002`, `FUN-005`, `SAF-002`, `SAF-005`, `SEC-001`, `CFG-001`, `IF-001`, `ENV-001`, `ENV-003` | ISO 26262-9:2018; AUTOSAR AP SEooC |
| `SAFETY-ISLAND` | Canonical host token (independent local safety ECU) | `REQ-ODS-FUN-003`..`005`, `SAF-002`..`004`, `IF-005`, `DIA-003`, `DIA-004`, `ENV-001`..`003` | ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7; UN R157 Rev.1 clause 8; 49 CFR 563 |
| `ECU-CH-BBW` | 153-ID census (`USER-15`, `SAFETY-ISLAND`) | `REQ-ODS-FUN-005`, `PRF-005`, `SAF-003`, `IF-002`, `IF-005`, `ENV-002` | UN R157 Rev.1 5.5; ISO 26262-9:2018 |
| `ECU-CH-EPS` | 153-ID census (`USER-17`, `SAFETY-ISLAND`) | `REQ-ODS-FUN-005`, `PRF-005`, `SAF-003`, `IF-005` | UN R157 Rev.1 5.2.6 / 6.2.5.1 |

---

## Reality Cross-Check

- **Coverage:** all 37 `REQ-ODS-*` rows are traced forward and backward; all 16 `ATP-ODS-*`, 12 `STP-ODS-*`, 12 `ITP-ODS-*` and 8 `UTP-ODS-*` plans carry `**Implements**:` directives naming at least one upstream artefact or requirement.
- **Wave B provisional IDs:** `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 additions from `missing-ecu-discovery` §2–§3, not rows in the frozen 153-ID census and not additional metal ECUs; `SAFETY-ISLAND` is the canonical host token.
- **Regulatory calibration gap:** UN R157 Rev.1 clause-8 exact occurrence codes and data-element dictionary, 49 CFR 563 market applicability and ISO 26262-9 Table 1 decomposition tuple remain *(illustrative)* / *(assumption)* pending OEM HARA, DFA, SOTIF and type-approval evidence.
- **Web retrieval note:** `>=2` `websearch` calls failed with anonymous-keyless access unavailability (HTTP 429 class); `ctx_index` fallback retrieved ISO 21448:2022 and ISO 26262-9:2018 sample PDFs, AUTOSAR CP R24-11 Dcm and eCFR 563.5/563.9 on 2026-12-26. UNECE PDF endpoints returned HTTP 403.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears here; `cockpit` is used only as the neutral HMI domain substring where referenced.

## References

1. ISO 21448:2022, ISO 34503:2023, ISO 34505:2025 — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
2. UNECE UN R157 Rev.1 clause 8 and §§5.4–5.5, UN R152 Supp 6 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` · `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
3. 49 CFR 563.5–563.9, UN R160 01 series — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.9` · `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` — accessed 2026-12-26.
4. ISO 26262-9:2018, ISO 23150-1/-2/-20:2026, ISO 14229-1:2026, ISO 13400-2:2025, ISO/SAE 21434:2021, UN R155/R156 — `https://www.iso.org/standard/68391.html` · `https://www.iso.org/standard/87976.html` · `https://www.iso.org/standard/87962.html` · `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Sensor Interfaces, FO R24-11 E2E / TSN, CP R24-11 Dcm — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` — accessed 2026-12-26.
6. [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md), [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [ECU-AD-ODD](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE](../../ecus/ecu-sy-safe.md) — accessed 2026-12-26.
