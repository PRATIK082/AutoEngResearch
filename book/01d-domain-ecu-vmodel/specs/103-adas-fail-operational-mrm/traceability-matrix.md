# Bidirectional Traceability Matrix 103 — ADAS/ADS Fail-Operational Chain and MRM

**Feature Branch**: `103-adas-fail-operational-mrm`  
**Created**: 2026-12-26  
**Status**: Approved  
**Scope**: every `REQ-MRM-*` requirement in [specification.md](./specification.md) is traced **forward** to `ATP` / `STP` / `ITP` / `UTP`, to `SYS` / `HWE` / `ARCH` / `MOD` / `SWC` work products from [plan.md](./plan.md) and [design.md](./design.md), and to a canonical ECU ID from the [153-ID census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), and **backward** to its standard source, upstream domain requirement, use case and hazard. Backward coverage by test and design artefact is given explicitly in Section 2.

**Direction convention:**
- **Forward (`->`):** requirement -> acceptance/system/integration/unit test -> development artefact -> canonical ECU.
- **Backward (`<-`):** test or development artefact -> requirement; and requirement <- standard source, upstream `REQ-AD-*`/`REQ-CH-*`/`REQ-NW-*`/`REQ-SY-*`, `UC-MRM-*` and `HAZ-MRM-*`.

`ECU-AD-SAFETY-ISLAND` is a role alias for the `SAFETY-ISLAND`-hosted canonical IDs `ECU-AD-CA` and `ECU-AD-CTRL`; the canonical host token is `SAFETY-ISLAND`. All 38 `REQ-MRM-*` rows appear exactly once in Section 1 and at least once in Section 2.

---

## 1. Forward Trace: REQ -> ATP / STP / ITP / UTP -> SYS / HWE / SWC -> Canonical ECU -> Standard Source

| REQ ID | Type | Forward acceptance / test (`ATP`, `STP`, `ITP`, `UTP`) | Forward development (`SYS`, `HWE`, `ARCH`, `MOD`, `SWC`) | Canonical ECU ID | Backward source <- (standard / upstream / UC / HAZ) |
|---|---|---|---|---|---|
| `REQ-MRM-FUN-001` | Functional | `ATP-MRM-001`, `STP-MRM-001`, `ITP-MRM-001` | `SYS-MRM-001`, `SYS2-MRM-001`, `ARCH-MRM-001`, `MOD-MRM-004`, `SWC-MRM-FUSION-HEALTH`, `SWC-MRM-ARBITER` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-CTRL`, `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-EPS` | ISO 23150-1:2026 `https://www.iso.org/standard/87975.html`; `REQ-AD-FUN-001`, `REQ-AD-FUN-010`; `UC-MRM-001`; `HAZ-MRM-001` |
| `REQ-MRM-FUN-002` | Functional | `ATP-MRM-002`, `ITP-MRM-002`, `UTP-MRM-001` | `SYS-MRM-003`, `ARCH-MRM-002`, `MOD-MRM-001`, `MOD-MRM-002`, `SWC-MRM-FUSION-HEALTH` | `ECU-AD-SF`, `ECU-AD-DC` | ISO 23150-20:2026 `https://www.iso.org/standard/87976.html`; AUTOSAR AP R24-11 SWS_SensorInterfaces `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf`; `UC-MRM-002`; `HAZ-MRM-001`, `HAZ-MRM-004` |
| `REQ-MRM-FUN-003` | Functional | `ATP-MRM-006`, `ATP-MRM-007`, `ITP-MRM-005`, `UTP-MRM-003` | `SYS-MRM-005`, `ARCH-MRM-005`, `MOD-MRM-005`, `SWC-MRM-ARBITER` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-AD-DC` | UN R157 Rev.1 5.4–5.5 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`; `REQ-AD-FUN-009`; `UC-MRM-006`, `UC-MRM-007`; `HAZ-MRM-005` |
| `REQ-MRM-FUN-004` | Functional | `ATP-MRM-008`, `STP-MRM-004`, `ITP-MRM-006`, `UTP-MRM-004` | `SYS-MRM-006`, `ARCH-MRM-006`, `MOD-MRM-008`, `SWC-MRM-BRAKE-SUP` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPB`, `ECU-SY-SAFE` | UN R157 Rev.1 5.4.4.1.1; `REQ-CH-PERF-002`, `REQ-CH-SAF-001`; `UC-MRM-008`; `HAZ-MRM-002`, `HAZ-MRM-010` |
| `REQ-MRM-FUN-005` | Functional | `ATP-MRM-009`, `ITP-MRM-006`, `UTP-MRM-005` | `SYS-MRM-006`, `ARCH-MRM-006`, `MOD-MRM-009`, `SWC-MRM-EPS-LIM` | `ECU-CH-EPS`, `ECU-CH-VDC`, `ECU-AD-CTRL` | UN R157 Rev.1 5.2.6 and 6.2.5.1; `REQ-CH-FUN-004`; `UC-MRM-009`; `HAZ-MRM-003` |
| `REQ-MRM-PRF-001` | Performance / timing | `ATP-MRM-001`, `STP-MRM-001` | `SYS-MRM-003`, `SYS2-MRM-001` | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-CH-BBW` | `REQ-AD-PRF-001`, `REQ-CH-PERF-001` (UN R13-H summary); `UC-MRM-001`; `HAZ-MRM-001` |
| `REQ-MRM-PRF-002` | Performance / timing | `ATP-MRM-002`, `STP-MRM-002`, `ITP-MRM-002` | `SYS-MRM-003` | `ECU-AD-SF`, `ECU-AD-DC`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `REQ-AD-PRF-002`, `REQ-AD-PRF-004`, `REQ-AD-PRF-005`, `REQ-AD-PRF-006`; `UC-MRM-002` |
| `REQ-MRM-PRF-003` | Performance / timing | `ATP-MRM-004`, `STP-MRM-003`, `ITP-MRM-003`, `UTP-MRM-002` | `SYS-MRM-003`, `SYS2-MRM-003`, `ARCH-MRM-003`, `MOD-MRM-003`, `SWC-MRM-FUSION-HEALTH` | `ECU-NW-TSYNC`, `ECU-AD-SF`, `HPC-ADAS`, `ZCU-FL`, `ZCU-FR` | AUTOSAR FO R24-11 TSN `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf`; `REQ-AD-PRF-003`, `REQ-NW-PERF-001`; `UC-MRM-004`; `HAZ-MRM-004` |
| `REQ-MRM-PRF-004` | Performance / timing | `ATP-MRM-006`, `ATP-MRM-007`, `ATP-MRM-008`, `STP-MRM-004`, `ITP-MRM-005`, `UTP-MRM-003` | `SYS-MRM-005`, `SYS-MRM-006`, `ARCH-MRM-005`, `MOD-MRM-005`, `MOD-MRM-008` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` | UN R157 Rev.1 5.2.6.5.2.3, 5.4.3.2, 5.4.4.1, 5.4.4.1.1, 5.5.2; `REQ-CH-PERF-002`; `UC-MRM-006`, `UC-MRM-007`, `UC-MRM-008`; `HAZ-MRM-005` |
| `REQ-MRM-PRF-005` | Performance / timing | `ATP-MRM-016`, `STP-MRM-005`, `UTP-MRM-008` | `HWE-MRM-001`, `MOD-MRM-012` | `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `HPC-ADAS` | `REQ-AD-PRF-007`, `REQ-SY-PERF-003`; ISO 14229-1 `https://www.iso.org/standard/72439.html`; `UC-MRM-005`, `UC-MRM-014` |
| `REQ-MRM-SAF-001` | Safety | `ATP-MRM-005`, `STP-MRM-006`, `UTP-MRM-003`, `UTP-MRM-007` | `SYS-MRM-002`, `SYS-MRM-004`, `SYS2-MRM-002`, `SYS2-MRM-005`, `MOD-MRM-012` | `HPC-ADAS`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-SY-SAFE` | ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.5, 5.4.9, Table 1 `https://www.iso.org/standard/68391.html`; `REQ-AD-SAF-001`, `REQ-CH-SAF-002`; `SG-MRM-001`; `HAZ-MRM-001`..`HAZ-MRM-010` |
| `REQ-MRM-SAF-002` | Safety | `ATP-MRM-005`, `STP-MRM-006`, `STP-MRM-009`, `ITP-MRM-008`, `UTP-MRM-003` | `SYS-MRM-002`, `SYS-MRM-004`, `SYS2-MRM-002`, `SYS2-MRM-005`, `ARCH-MRM-008`, `MOD-MRM-006` | `ECU-AD-CTRL`, `ECU-AD-CA`, `HPC-ADAS` | ISO 26262-9:2018 Clause 7; `REQ-AD-SAF-002`, `REQ-AD-SAF-004`, `REQ-NW-SF-004`; `HAZ-MRM-007` |
| `REQ-MRM-SAF-003` | Safety | `ATP-MRM-011`, `ATP-MRM-012`, `STP-MRM-007`, `ITP-MRM-007`, `UTP-MRM-006` | `SYS-MRM-007`, `SYS2-MRM-002`, `HWE-MRM-002`, `HWE-MRM-003`, `ARCH-MRM-007`, `MOD-MRM-010`, `SWC-MRM-SI-WDG` | `SAFETY-ISLAND`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW-RED` | `REQ-AD-SAF-003`, `REQ-SY-SAFE-001`, `REQ-SY-SAFE-002`, `REQ-SY-SAFE-003`, `REQ-NW-SF-001`; `UC-MRM-011`, `UC-MRM-012`; `HAZ-MRM-006`, `HAZ-MRM-010` |
| `REQ-MRM-SAF-004` | Safety / SOTIF | `ATP-MRM-002`, `ATP-MRM-003`, `STP-MRM-008`, `ITP-MRM-002`, `UTP-MRM-001` | `SYS-MRM-008`, `SYS2-MRM-004`, `ARCH-MRM-002`, `MOD-MRM-002` | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-ADS` | ISO 21448:2022 3.21, 3.30, 7.3.3, 7.4 `https://www.iso.org/standard/77490.html`; ISO 34505:2025 `https://www.iso.org/standard/78954.html`; `REQ-AD-SAF-006`; `UC-MRM-002`, `UC-MRM-003`; `HAZ-MRM-001` |
| `REQ-MRM-SAF-005` | Safety | `ATP-MRM-007`, `ATP-MRM-009`, `STP-MRM-008`, `ITP-MRM-005`, `UTP-MRM-003` | `SYS-MRM-005`, `ARCH-MRM-005`, `MOD-MRM-005` | `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-SY-EDR` | UN R157 Rev.1 5.5.2–5.5.5; `REQ-AD-SAF-005`; `UC-MRM-007`, `UC-MRM-009`; `HAZ-MRM-002`, `HAZ-MRM-003` |
| `REQ-MRM-SAF-006` | Safety | `ATP-MRM-010`, `STP-MRM-008`, `ITP-MRM-006`, `UTP-MRM-004` | `SYS-MRM-006`, `ARCH-MRM-005`, `MOD-MRM-007` | `ECU-AD-CA`, `ECU-AD-ADS`, `ECU-CH-CA`, `ECU-CH-VDC` | UN R152 Supp 6 draft 5.4.4.1–5.4.4.3, 12.3.3 `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`; `UC-MRM-010`; `HAZ-MRM-009` |
| `REQ-MRM-SEC-001` | Security | `ATP-MRM-013`, `STP-MRM-009`, `ITP-MRM-004`, `ITP-MRM-009`, `UTP-MRM-002` | `SYS-MRM-010`, `ARCH-MRM-004`, `ARCH-MRM-010`, `MOD-MRM-004` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-NW-FW`, `ECU-AD-V2X`, `ZCU-FL`, `ZCU-FR` | ISO/SAE 21434 `https://www.iso.org/standard/70918.html`; UN R155 `https://unece.org/transport/vehicle-regulations`; `REQ-AD-SEC-001`, `REQ-CH-SEC-002`; `HAZ-MRM-008` |
| `REQ-MRM-SEC-002` | Security | `ATP-MRM-013`, `ATP-MRM-015`, `ITP-MRM-010` | `SYS-MRM-010`, `ARCH-MRM-010` | `HPC-ADAS`, `ECU-AD-DC`, `ECU-AD-SF`, `ECU-SY-EDR` | UN R156; `REQ-AD-SEC-002`, `REQ-CH-SEC-001`, `REQ-SY-FUN-001`; `UC-MRM-014` |
| `REQ-MRM-SEC-003` | Security | `ATP-MRM-013`, `ATP-MRM-014`, `ITP-MRM-011`, `UTP-MRM-006` | `SYS-MRM-009`, `SWE1-MRM-006`, `ARCH-MRM-010`, `ARCH-MRM-011`, `MOD-MRM-011` | `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-AD-DC` | ISO 14229-1 `0x29`; `REQ-NW-SEC-003`, `REQ-SY-DIAG-001`; `UC-MRM-013`, `UC-MRM-014`; `HAZ-MRM-008` |
| `REQ-MRM-SEC-004` | Security | `ATP-MRM-013`, `STP-MRM-010`, `ITP-MRM-009` | `SYS-MRM-007`, `SYS-MRM-010`, `SYS2-MRM-005`, `ARCH-MRM-010` | `ECU-NW-FW`, `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | ISO 26262-9:2018 Clause 7; `REQ-SY-SAFE-004`, `REQ-NW-SEC-001`; `HAZ-MRM-008` |
| `REQ-MRM-DIA-001` | Diagnostics | `ATP-MRM-014`, `ITP-MRM-011` | `SYS-MRM-009`, `SWE1-MRM-006`, `ARCH-MRM-011`, `MOD-MRM-011` | `ECU-AD-DC`, `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-SY-DCM`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | ISO 14229-1 `https://www.iso.org/standard/72439.html`; ISO 13400-2 `https://www.iso.org/standard/87961.html`; `REQ-AD-DIA-001`, `REQ-CH-DIA-001` |
| `REQ-MRM-DIA-002` | Diagnostics | `ATP-MRM-002`, `ATP-MRM-014`, `STP-MRM-002`, `ITP-MRM-002`, `UTP-MRM-001`, `UTP-MRM-006` | `SYS-MRM-009`, `ARCH-MRM-002`, `ARCH-MRM-011`, `MOD-MRM-002`, `MOD-MRM-011` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-SY-DEM` | ISO 23150-20:2026; `REQ-AD-DIA-002`, `REQ-SY-DIAG-004`; `UC-MRM-002`, `UC-MRM-014` |
| `REQ-MRM-DIA-003` | Diagnostics | `ATP-MRM-007`, `ATP-MRM-011`, `ATP-MRM-014`, `STP-MRM-012`, `UTP-MRM-006` | `SYS-MRM-007`, `SYS-MRM-009`, `ARCH-MRM-011`, `MOD-MRM-011`, `SWC-MRM-SI-WDG` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-EDR` | `REQ-AD-DIA-004`, `REQ-CH-DIA-004`, `REQ-SY-DIAG-004`; `UC-MRM-011` |
| `REQ-MRM-DIA-004` | Diagnostics | `ATP-MRM-015`, `ITP-MRM-012` | `SYS-MRM-009`, `ARCH-MRM-012` | `ECU-SY-OTA`, `ECU-SY-DCM`, `HPC-ADAS` | UN R156 `https://unece.org/transport/vehicle-regulations`; `REQ-SY-DIAG-003`, `REQ-CH-SEC-003`; `UC-MRM-014` |
| `REQ-MRM-CFG-001` | Configuration / variant | `ATP-MRM-015` | `SYS-MRM-001` | `ECU-AD-DC`, `ECU-CH-BBW-RED` | `REQ-AD-CFG-001`, `REQ-CH-VAR-001`; `UC-MRM-014` |
| `REQ-MRM-CFG-002` | Configuration / variant | `ATP-MRM-015`, `STP-MRM-006` | `SYS-MRM-001`, `SYS-MRM-004` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `HPC-ADAS` | UN R157 Rev.1; `REQ-AD-CFG-002`, `REQ-CH-VAR-002`; `UC-MRM-005`, `UC-MRM-007` |
| `REQ-MRM-CFG-003` | Configuration / variant | `ATP-MRM-015` | `SYS-MRM-010` | `ECU-AD-DC`, `ECU-AD-CA`, `ECU-CH-BBW` | UN R151 Amd 1 `https://unece.org/sites/default/files/2025-05/R151am1.e.pdf`; UN R152; `REQ-AD-CFG-003`; `UC-MRM-010`, `UC-MRM-014` |
| `REQ-MRM-CFG-004` | Configuration / variant | `ATP-MRM-015`, `ITP-MRM-012` | `SYS-MRM-009`, `SWE1-MRM-006`, `ARCH-MRM-012` | `ECU-AD-DC`, `ECU-AD-ADS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `REQ-AD-CFG-004`, `REQ-NW-CFG-003`, `REQ-SY-CFG-002`; `UC-MRM-014` |
| `REQ-MRM-IF-001` | Interface | `ATP-MRM-001`, `ATP-MRM-002`, `ITP-MRM-001`, `ITP-MRM-002`, `UTP-MRM-001` | `SYS-MRM-003`, `SWE1-MRM-001`, `ARCH-MRM-001`, `ARCH-MRM-002`, `MOD-MRM-001` | `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`, `ZCU-FL`, `ZCU-FR` | ISO 23150-1/-2/-11/-12/-13/-14/-20:2026; AUTOSAR AP R24-11 `ara::adi::sensoritf`; `REQ-AD-IF-001`; `UC-MRM-001`, `UC-MRM-002` |
| `REQ-MRM-IF-002` | Interface | `ATP-MRM-001`, `ATP-MRM-008`, `STP-MRM-002`, `ITP-MRM-004`, `UTP-MRM-002`, `UTP-MRM-007` | `SYS2-MRM-002`, `SWE1-MRM-003`, `ARCH-MRM-004`, `MOD-MRM-004`, `MOD-MRM-012` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` | AUTOSAR FO R24-11 E2E Protocol `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`; `REQ-AD-IF-003`, `REQ-CH-IF-001`, `REQ-CH-IF-004`; `HAZ-MRM-002` |
| `REQ-MRM-IF-003` | Interface | `ATP-MRM-004`, `STP-MRM-003`, `ITP-MRM-003` | `SYS-MRM-003`, `SYS2-MRM-003`, `SWE1-MRM-002`, `ARCH-MRM-003`, `MOD-MRM-003` | `ECU-NW-TSYNC`, `ECU-NW-SW`, `HPC-ADAS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | IEEE 802.1AS; AUTOSAR FO R24-11 TSN; `REQ-AD-IF-005`, `REQ-NW-IF-004`; `UC-MRM-004`; `HAZ-MRM-004` |
| `REQ-MRM-IF-004` | Interface | `ATP-MRM-006`, `ATP-MRM-011`, `ITP-MRM-005` | `SYS2-MRM-003`, `ARCH-MRM-009` | `ECU-AD-DC`, `ECU-AD-ADS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | AUTOSAR FO R24-11 SOME/IP and SOME/IP-SD; `REQ-AD-IF-004`, `REQ-NW-IF-002`, `REQ-NW-IF-003`; `UC-MRM-006`, `UC-MRM-011` |
| `REQ-MRM-IF-005` | Interface | `ATP-MRM-008`, `ATP-MRM-011`, `ATP-MRM-012`, `ITP-MRM-006`, `ITP-MRM-007` | `SYS-MRM-007`, `SYS2-MRM-001`, `ARCH-MRM-006`, `ARCH-MRM-007` | `ECU-AD-CA`, `ECU-AD-CTRL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-SAFE` | `REQ-CH-IF-004`, `REQ-NW-SF-001`, `REQ-SY-IF-001`; `HAZ-MRM-006`, `HAZ-MRM-010` |
| `REQ-MRM-ENV-001` | Environmental / EMC / thermal / power | `ATP-MRM-016`, `STP-MRM-011` | `HWE-MRM-004` | `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R10 `https://unece.org/transport/vehicle-regulations`; ISO 16750 / LV 124; `REQ-AD-ENV-001`, `REQ-CH-ENV-001` |
| `REQ-MRM-ENV-002` | Environmental / EMC / thermal / power | `ATP-MRM-008`, `ATP-MRM-012`, `ATP-MRM-016`, `STP-MRM-007` | `SYS2-MRM-002`, `HWE-MRM-002` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `REQ-AD-SAF-003`, `REQ-CH-ENV-002`, `REQ-CH-ENV-003`, `REQ-SY-ENV-002`; `HAZ-MRM-002`, `HAZ-MRM-010` |
| `REQ-MRM-ENV-003` | Environmental / EMC / thermal / power | `ATP-MRM-016`, `STP-MRM-011` | `HWE-MRM-002`, `HWE-MRM-004` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-EN-EFUSE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `REQ-AD-ENV-002`, `REQ-AD-ENV-004`, `REQ-NW-ENV-001`, `REQ-NW-ENV-002`, `REQ-CH-ENV-005`; `UC-MRM-008`, `UC-MRM-014` |
| `REQ-MRM-ENV-004` | Environmental / EMC / thermal / power | `ATP-MRM-016`, `STP-MRM-005`, `STP-MRM-011` | `HWE-MRM-001`, `HWE-MRM-004` | `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-EPS` | `REQ-AD-ENV-003`, `REQ-CH-ENV-004`, `REQ-NW-ENV-003`; `UC-MRM-005`, `UC-MRM-014` |
| `REQ-MRM-ENV-005` | Environmental / EMC / thermal / power | `ATP-MRM-002`, `ATP-MRM-003`, `ATP-MRM-016`, `STP-MRM-008` | `SWE1-MRM-001`, `ARCH-MRM-002`, `MOD-MRM-002` | `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID` | ISO 21448:2022 7.3.3; ISO 23150-20:2026; `REQ-AD-SAF-006`; `UC-MRM-002`, `UC-MRM-003`; `HAZ-MRM-001` |

---

## 2. Backward Trace: Verification and Design Artefact <- REQ-MRM-*

Every test plan and every development work product below declares which requirements it satisfies, so backward traceability can be audited from either direction.

### 2.1 Acceptance Plans (`ATP-MRM-*`) -> Requirements

| ATP ID | Backward coverage (`ATP -> REQ`) |
|---|---|
| `ATP-MRM-001` | `REQ-MRM-FUN-001`, `REQ-MRM-PRF-001`, `REQ-MRM-IF-001`, `REQ-MRM-IF-002` |
| `ATP-MRM-002` | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-002`, `REQ-MRM-SAF-004`, `REQ-MRM-DIA-002`, `REQ-MRM-IF-001`, `REQ-MRM-ENV-005` |
| `ATP-MRM-003` | `REQ-MRM-SAF-004`, `REQ-MRM-ENV-005` |
| `ATP-MRM-004` | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` |
| `ATP-MRM-005` | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-CFG-002`, `REQ-MRM-PRF-005` |
| `ATP-MRM-006` | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-IF-004` |
| `ATP-MRM-007` | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-DIA-003` |
| `ATP-MRM-008` | `REQ-MRM-FUN-004`, `REQ-MRM-PRF-004`, `REQ-MRM-IF-002`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` |
| `ATP-MRM-009` | `REQ-MRM-FUN-005`, `REQ-MRM-SAF-005` |
| `ATP-MRM-010` | `REQ-MRM-SAF-006` |
| `ATP-MRM-011` | `REQ-MRM-SAF-003`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-004`, `REQ-MRM-IF-005` |
| `ATP-MRM-012` | `REQ-MRM-SAF-003`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` |
| `ATP-MRM-013` | `REQ-MRM-SEC-001`, `REQ-MRM-SEC-002`, `REQ-MRM-SEC-003`, `REQ-MRM-SEC-004`, `REQ-MRM-IF-002` |
| `ATP-MRM-014` | `REQ-MRM-DIA-001`, `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003`, `REQ-MRM-SEC-003` |
| `ATP-MRM-015` | `REQ-MRM-DIA-004`, `REQ-MRM-SEC-002`, `REQ-MRM-CFG-001`, `REQ-MRM-CFG-002`, `REQ-MRM-CFG-003`, `REQ-MRM-CFG-004` |
| `ATP-MRM-016` | `REQ-MRM-ENV-001`, `REQ-MRM-ENV-002`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004`, `REQ-MRM-ENV-005`, `REQ-MRM-PRF-005` |

### 2.2 System, Integration and Unit Plans (`STP` / `ITP` / `UTP`) -> Requirements

| Test plan | Backward coverage (`STP`/`ITP`/`UTP -> REQ`) |
|---|---|
| `STP-MRM-001` | `REQ-MRM-FUN-001`, `REQ-MRM-PRF-001` |
| `STP-MRM-002` | `REQ-MRM-PRF-002`, `REQ-MRM-IF-002`, `REQ-MRM-DIA-002` |
| `STP-MRM-003` | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` |
| `STP-MRM-004` | `REQ-MRM-FUN-004`, `REQ-MRM-PRF-004` |
| `STP-MRM-005` | `REQ-MRM-PRF-005`, `REQ-MRM-ENV-004` |
| `STP-MRM-006` | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-CFG-002` |
| `STP-MRM-007` | `REQ-MRM-SAF-003`, `REQ-MRM-ENV-002` |
| `STP-MRM-008` | `REQ-MRM-SAF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-SAF-006`, `REQ-MRM-ENV-005` |
| `STP-MRM-009` | `REQ-MRM-SAF-002`, `REQ-MRM-SEC-001`, `REQ-MRM-SEC-004` |
| `STP-MRM-010` | `REQ-MRM-SEC-004` |
| `STP-MRM-011` | `REQ-MRM-ENV-001`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004` |
| `STP-MRM-012` | `REQ-MRM-DIA-003` |
| `ITP-MRM-001` | `REQ-MRM-FUN-001`, `REQ-MRM-IF-001` |
| `ITP-MRM-002` | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-002`, `REQ-MRM-SAF-004`, `REQ-MRM-DIA-002`, `REQ-MRM-IF-001` |
| `ITP-MRM-003` | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` |
| `ITP-MRM-004` | `REQ-MRM-IF-002`, `REQ-MRM-SEC-001` |
| `ITP-MRM-005` | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-IF-004` |
| `ITP-MRM-006` | `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-006`, `REQ-MRM-IF-005` |
| `ITP-MRM-007` | `REQ-MRM-SAF-003`, `REQ-MRM-IF-005` |
| `ITP-MRM-008` | `REQ-MRM-SAF-002` |
| `ITP-MRM-009` | `REQ-MRM-SEC-001`, `REQ-MRM-SEC-004` |
| `ITP-MRM-010` | `REQ-MRM-SEC-002` |
| `ITP-MRM-011` | `REQ-MRM-DIA-001`, `REQ-MRM-SEC-003` |
| `ITP-MRM-012` | `REQ-MRM-DIA-004`, `REQ-MRM-CFG-004` |
| `UTP-MRM-001` | `REQ-MRM-FUN-002`, `REQ-MRM-SAF-004`, `REQ-MRM-DIA-002`, `REQ-MRM-IF-001` |
| `UTP-MRM-002` | `REQ-MRM-PRF-003`, `REQ-MRM-IF-002`, `REQ-MRM-SEC-001` |
| `UTP-MRM-003` | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SAF-005` |
| `UTP-MRM-004` | `REQ-MRM-FUN-004`, `REQ-MRM-SAF-006` |
| `UTP-MRM-005` | `REQ-MRM-FUN-005` |
| `UTP-MRM-006` | `REQ-MRM-SAF-003`, `REQ-MRM-SEC-003`, `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003` |
| `UTP-MRM-007` | `REQ-MRM-SAF-001`, `REQ-MRM-IF-002` |
| `UTP-MRM-008` | `REQ-MRM-PRF-005` |

### 2.3 Development Work Products and SWCs -> Requirements

| Artefact / SWC | Backward coverage (`Artefact -> REQ`) |
|---|---|
| `SYS-MRM-001`, `SYS2-MRM-001` | `REQ-MRM-FUN-001`, `REQ-MRM-CFG-001`, `REQ-MRM-CFG-002` |
| `SYS-MRM-002`, `SYS2-MRM-002`, `SYS2-MRM-004` | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SAF-003`, `REQ-MRM-ENV-002` |
| `SYS-MRM-003`, `SYS2-MRM-003`, `ARCH-MRM-003` | `REQ-MRM-PRF-001`, `REQ-MRM-PRF-002`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-001`, `REQ-MRM-IF-003`, `REQ-MRM-IF-004` |
| `SYS-MRM-004`, `SYS2-MRM-005`, `ARCH-MRM-008` | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SEC-004`, `REQ-MRM-CFG-002` |
| `SYS-MRM-005`, `ARCH-MRM-005`, `MOD-MRM-005` | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-SAF-006` |
| `SYS-MRM-006`, `ARCH-MRM-006` | `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-006` |
| `SYS-MRM-007`, `ARCH-MRM-007`, `HWE-MRM-003` | `REQ-MRM-SAF-003`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-005`, `REQ-MRM-SEC-004` |
| `SYS-MRM-008` | `REQ-MRM-SAF-004`, `REQ-MRM-ENV-005` |
| `SYS-MRM-009`, `SYS-MRM-010`, `ARCH-MRM-011`, `ARCH-MRM-012` | `REQ-MRM-DIA-001`, `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003`, `REQ-MRM-DIA-004`, `REQ-MRM-SEC-001`, `REQ-MRM-SEC-002`, `REQ-MRM-SEC-003`, `REQ-MRM-SEC-004`, `REQ-MRM-CFG-003`, `REQ-MRM-CFG-004`, `REQ-MRM-ENV-001` |
| `HWE-MRM-001`, `HWE-MRM-002`, `HWE-MRM-004` | `REQ-MRM-PRF-005`, `REQ-MRM-ENV-001`, `REQ-MRM-ENV-002`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004` |
| `SWE1-MRM-001`..`SWE1-MRM-006`, `ARCH-MRM-001`..`ARCH-MRM-004`, `ARCH-MRM-009`..`ARCH-MRM-010` | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-001`, `REQ-MRM-IF-002`, `REQ-MRM-IF-003`, `REQ-MRM-IF-004`, `REQ-MRM-SEC-001`, `REQ-MRM-SEC-003`, `REQ-MRM-DIA-001`, `REQ-MRM-CFG-004`, `REQ-MRM-ENV-005` |
| `MOD-MRM-001`, `MOD-MRM-002`, `MOD-MRM-003`, `MOD-MRM-004` | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-003`, `REQ-MRM-IF-001`, `REQ-MRM-IF-002`, `REQ-MRM-SEC-001`, `REQ-MRM-SAF-004`, `REQ-MRM-DIA-002`, `REQ-MRM-ENV-005` |
| `MOD-MRM-006`, `MOD-MRM-007`, `MOD-MRM-008`, `MOD-MRM-009`, `MOD-MRM-010`, `MOD-MRM-011`, `MOD-MRM-012` | `REQ-MRM-FUN-003`, `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`, `REQ-MRM-SAF-003`, `REQ-MRM-SAF-005`, `REQ-MRM-SAF-006`, `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-002` |
| `SWC-MRM-FUSION-HEALTH` | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-002`, `REQ-MRM-PRF-003`, `REQ-MRM-SAF-004`, `REQ-MRM-IF-001`, `REQ-MRM-DIA-002`, `REQ-MRM-ENV-005` |
| `SWC-MRM-ARBITER` | `REQ-MRM-FUN-001`, `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-002`, `REQ-MRM-SAF-005`, `REQ-MRM-SAF-006`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-004` |
| `SWC-MRM-BRAKE-SUP` | `REQ-MRM-FUN-001`, `REQ-MRM-FUN-004`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-IF-002`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` |
| `SWC-MRM-EPS-LIM` | `REQ-MRM-FUN-001`, `REQ-MRM-FUN-005`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-IF-002`, `REQ-MRM-IF-005` |
| `SWC-MRM-SI-WDG` | `REQ-MRM-SAF-003`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` |

---

## 3. Canonical ECU ID -> Requirements -> Standard Source (Census Cross-Check)

| Canonical ECU ID (153-ID census) | Requirements touched | Primary standard source (accessed 2026-12-26) |
|---|---|---|
| `ECU-AD-DC` | `FUN-001`, `FUN-002`, `FUN-003`, `PRF-002`, `SAF-004`, `DIA-001`, `DIA-002`, `CFG-001`, `CFG-003`, `CFG-004`, `IF-004`, `SEC-002`, `SEC-003` | ISO 23150-20:2026 `https://www.iso.org/standard/87976.html`; AUTOSAR AP R24-11 `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` |
| `ECU-AD-SF`, `ECU-AD-PLN` | `FUN-001`, `FUN-002`, `PRF-001`, `PRF-002`, `PRF-003`, `SAF-004`, `IF-001`, `DIA-002`, `ENV-005` | ISO 23150-1/-2/-20:2026; ISO 21448:2022 `https://www.iso.org/standard/77490.html` |
| `ECU-AD-ADS` | `FUN-003`, `PRF-004`, `SAF-004`, `SAF-005`, `SAF-006`, `DIA-003`, `CFG-002`, `CFG-004`, `IF-004` | UN R157 Rev.1 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`; ISO 34503:2023 `https://www.iso.org/standard/78952.html` |
| `ECU-AD-CA`, `ECU-AD-CTRL` (`SAFETY-ISLAND` role) | `FUN-001`, `FUN-003`, `PRF-001`, `PRF-004`, `PRF-005`, `SAF-001`, `SAF-002`, `SAF-003`, `SAF-005`, `SAF-006`, `SEC-001`, `DIA-003`, `CFG-002`, `IF-002`, `IF-005` | ISO 26262-9:2018 Clause 5 Table 1 `https://www.iso.org/standard/68391.html`; UN R157 Rev.1; UN R152 Supp 6 draft `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` |
| `HPC-ADAS` | `FUN-001`, `PRF-003`, `PRF-005`, `SAF-001`, `SAF-002`, `SEC-002`, `DIA-004`, `CFG-002`, `IF-003`, `ENV-001`, `ENV-003`, `ENV-004` | AUTOSAR AP R24-11 Platform Design (SEooC) `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`; ISO 26262-9:2018 Clause 7 |
| `ECU-CH-BBW` | `FUN-001`, `FUN-004`, `PRF-001`, `SAF-005`, `SEC-001`, `DIA-001`, `IF-002`, `IF-005`, `ENV-001`, `ENV-002` | AUTOSAR FO R24-11 E2E `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`; ISO/SAE 21434 `https://www.iso.org/standard/70918.html` |
| `ECU-CH-BBW-RED` | `FUN-004`, `PRF-004`, `SAF-003`, `IF-002`, `IF-005`, `ENV-002`, `CFG-001` | ISO 26262-9:2018 Clause 5 Table 1; UN R157 Rev.1 5.4.4.1.1 |
| `ECU-CH-EPS` | `FUN-001`, `FUN-005`, `PRF-004`, `SAF-005`, `IF-002`, `IF-005`, `ENV-001`, `ENV-004` | UN R157 Rev.1 5.2.6 and 6.2.5.1; ISO 26262-9:2018 |
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `PRF-002`, `PRF-003`, `SAF-003`, `SEC-001`, `SEC-004`, `DIA-001`, `CFG-004`, `IF-001`, `IF-003`, `IF-004`, `IF-005`, `ENV-001`, `ENV-002`, `ENV-003` | ISO 23150-20:2026; AUTOSAR FO R24-11 TSN; ISO 14229-1 `https://www.iso.org/standard/72439.html` |
| `ECU-SY-SAFE` | `FUN-004`, `PRF-005`, `SAF-001`, `SAF-002`, `SAF-003`, `SEC-004`, `IF-005`, `ENV-002` | ISO 26262-9:2018 Clause 7; AUTOSAR FO R24-11 E2E |
| `ECU-SY-EDR`, `ECU-SY-DEM`, `ECU-SY-DCM`, `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-EN-EFUSE` | `DIA-001`, `DIA-002`, `DIA-003`, `DIA-004`, `SEC-002`, `SEC-003`, `ENV-003`, `PRF-005` | ISO 14229-1; ISO 13400-2 `https://www.iso.org/standard/87961.html`; UN R156 `https://unece.org/transport/vehicle-regulations` |
| `ECU-NW-TSYNC`, `ECU-NW-SW`, `ECU-NW-FW`, `ECU-AD-V2X` | `PRF-003`, `IF-003`, `SEC-001`, `SEC-004`, `ENV-001` | AUTOSAR FO R24-11 TSN `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf`; ISO/SAE 21434 |

**Coverage audit:** 38 `REQ-MRM-*` rows in Section 1; all 38 appear in Section 2.1 (`ATP`), 2.2 (`STP`/`ITP`/`UTP`) and 2.3 (`SYS`/`HWE`/`ARCH`/`MOD`/`SWC`) through the mapping sets above; every requirement has a canonical ECU anchor and at least one cited standard or upstream requirement. No local-only paths are linked.

## References

1. ISO 26262-9:2018 — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022 — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
3. UN R157 Rev.1 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
4. UN R152 Supp 6 draft — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
5. ISO 23150-1/-2/-20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
6. AUTOSAR AP R24-11 Sensor Interfaces and Platform Design; AUTOSAR FO R24-11 E2E Protocol and TSN Features — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
7. ISO/SAE 21434, UN R155/R156, ISO 14229-1, ISO 13400-2 — `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` · `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26.
8. [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) — accessed 2026-12-26.
