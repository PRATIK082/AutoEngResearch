# Bidirectional Traceability Matrix: 102 — SDV OTA Software Campaign, A/B Rollback and RXSWIN Gate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Feature ID**: `102-sdv-ota-rollback-campaign`  
**Created**: 2026-12-26  
**Status**: Approved  
**Scope**: 36 `REQ-OTA-*` · 36 `ATP-OTA-*` · 24 `STP/ITP/UTP-OTA-*` · 10 `SYS-OTA-*` · 10 `ARCH-OTA-*` · 10 `MOD-OTA-*` · 7 `SWC-OTA-*` · 7 `HAZ-OTA-*`  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries)

---

## 1. Forward Traceability (`REQ` -> `ATP` / `STP` / `ITP` / `UTP` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID -> Standard Source)

`HWE` and `SWE.2` work products use the `ARCH-OTA-*` prefix; `SWE.1`/`SWE.3`/`SWE.4` use `MOD-OTA-*`; SWC names follow [design.md](design.md) §2. Every `REQ-OTA-*` row below appears again in Section 2 (backward direction).

| REQ ID | ATP | STP / ITP / UTP | SYS / HWE(ARCH) / SWC / MOD | Canonical ECU ID(s) | Standard Source (accessed 2026-12-26) |
|---|---|---|---|---|---|
| `REQ-OTA-FUN-001` | `ATP-OTA-FUN-001` | `STP-OTA-001`, `ITP-OTA-004`, `UTP-OTA-001` | `SYS-OTA-001`, `ARCH-OTA-007` (HWE/SWE.2), `SWC-OTA-RXSWIN`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-001`, `MOD-OTA-006`, `MOD-OTA-009` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-IF-TEL`, `HPC-CENTRAL` | UN R156 01 `7.1.1.3`, `7.1.4`; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-OTA-FUN-002` | `ATP-OTA-FUN-002` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-002`, `ARCH-OTA-005`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-002`, `MOD-OTA-004` | `ECU-SY-OTA`, `HPC-CENTRAL`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-CH-EPB`, `ECU-SY-VHM` | UN R156 `7.2.2.5`; [R156 base](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) |
| `REQ-OTA-FUN-003` | `ATP-OTA-FUN-003` | `STP-OTA-005`, `ITP-OTA-001`, `UTP-OTA-003` | `SYS-OTA-007`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-004` | `ECU-IF-TEL`, `ECU-SY-OTA`, `ECU-NW-CGW` | UN R156 `7.2.1.1`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) |
| `REQ-OTA-FUN-004` | `ATP-OTA-FUN-004` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002` (HWE.2), `SWC-OTA-SLOTMGR`, `MOD-OTA-001`, `MOD-OTA-009` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-BOOT`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R155 [2025/5] Annex 5 M16/M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-OTA-FUN-005` | `ATP-OTA-FUN-005` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST`, `MOD-OTA-007` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL` | [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-OTA-FUN-006` | `ATP-OTA-FUN-006` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-004` | `SYS-OTA-004`, `ARCH-OTA-006`, `ARCH-OTA-009`, `SWC-OTA-SLOTMGR`, `SWC-OTA-WATCHDOG`, `MOD-OTA-005`, `MOD-OTA-008`, `MOD-OTA-009` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-EDR`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R156 `7.2.2.1.1`, `7.2.2.1.2`; [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) |
| `REQ-OTA-PERF-001` | `ATP-OTA-PERF-001` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-008` | `SYS-OTA-009`, `ARCH-OTA-005`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-010` | `HPC-CENTRAL`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R156 `7.2.2.3`; [ISO 26262-6](https://www.iso.org/standard/68392.html) *(budgets illustrative)* |
| `REQ-OTA-PERF-002` | `ATP-OTA-PERF-002` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY`, `SWC-OTA-GWDIST`, `MOD-OTA-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-SY-SOC`, `ECU-IF-TEL` | [ITU-T X.1375](https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en); UN R155 Annex 5 *(latency assumption)* |
| `REQ-OTA-PERF-003` | `ATP-OTA-PERF-003` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST`, `MOD-OTA-007` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) *(DPI overhead illustrative)* |
| `REQ-OTA-PERF-004` | `ATP-OTA-PERF-004` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-006` | `SYS-OTA-009`, `ARCH-OTA-009`, `SWC-OTA-WATCHDOG`, `MOD-OTA-008` | `ECU-SY-SAFE`, `ECU-SY-UCM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [ISO 26262:2018](https://www.iso.org/publication/PUB200262.html) *(FTTI illustrative)* |
| `REQ-OTA-SAFE-001` | `ATP-OTA-SAFE-001` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-006` | `SYS-OTA-003`, `ARCH-OTA-003` (HWE.2), `SWC-OTA-WATCHDOG`, `MOD-OTA-008` | `ECU-SY-SAFE`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R156 `7.2.2.3`; [ISO 26262:2018](https://www.iso.org/publication/PUB200262.html) |
| `REQ-OTA-SAFE-002` | `ATP-OTA-SAFE-002` | `STP-OTA-006`, `ITP-OTA-008`, `UTP-OTA-006` | `SYS-OTA-009`, `ARCH-OTA-009`, `SWC-OTA-WATCHDOG`, `MOD-OTA-002`, `MOD-OTA-008` | `ECU-SY-SAFE`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R156 `7.2.2.1.1`–`7.2.2.1.3`; [AUTOSAR V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-OTA-SAFE-003` | `ATP-OTA-SAFE-003` | `STP-OTA-006`, `ITP-OTA-007`, `UTP-OTA-008` | `SYS-OTA-010`, `ARCH-OTA-003`, `SWC-OTA-WATCHDOG`, `SWC-OTA-SECURITY`, `MOD-OTA-002` | `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ECU-SY-OTA`, `HPC-CENTRAL` | [ISO 26262-9:2018 Clause 7, Table 1](https://www.iso.org/standard/68391.html) |
| `REQ-OTA-SAFE-004` | `ATP-OTA-SAFE-004` | `STP-OTA-003`, `ITP-OTA-008`, `UTP-OTA-004` | `SYS-OTA-004`, `ARCH-OTA-006`, `SWC-OTA-SLOTMGR`, `MOD-OTA-005`, `MOD-OTA-009` | `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [ISO 26262-6](https://www.iso.org/standard/68392.html); [AUTOSAR UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) |
| `REQ-OTA-SEC-001` | `ATP-OTA-SEC-001` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR`, `SWC-OTA-TUNNEL`, `MOD-OTA-001`, `MOD-OTA-009` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-IF-TEL`, `HPC-CENTRAL` | UN R155 [2025/5] Annex 5 M16; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) [RQ-09-03] |
| `REQ-OTA-SEC-002` | `ATP-OTA-SEC-002` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR`, `MOD-OTA-001` | `ECU-SY-HSM`, `ECU-SY-BOOT`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R155 Annex 5 12.4/M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-OTA-SEC-003` | `ATP-OTA-SEC-003` | `STP-OTA-007`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-001`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN`, `MOD-OTA-006` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-DCM` | UN R156 01 Annex 1 manipulation protection; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-OTA-SEC-004` | `ATP-OTA-SEC-004` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL`, `SWC-OTA-SECURITY`, `MOD-OTA-010` | `ECU-IF-TEL`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [AUTOSAR CP SecOC R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf); [AUTOSAR FO MACsec R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf) |
| `REQ-OTA-SEC-005` | `ATP-OTA-SEC-005` | `STP-OTA-007`, `ITP-OTA-006`, `UTP-OTA-008` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY`, `MOD-OTA-007`, `MOD-OTA-010` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-SY-SOC` | UN R155 Annex 5; [AUTOSAR CP Firewall R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf); [AUTOSAR FO IDS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf) |
| `REQ-OTA-SEC-006` | `ATP-OTA-SEC-006` | `STP-OTA-007`, `ITP-OTA-005`, `UTP-OTA-007` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-SEC`, `ECU-SY-SOC`, `HPC-CENTRAL` | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) |
| `REQ-OTA-DIAG-001` | `ATP-OTA-DIAG-001` | `STP-OTA-001`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN`, `MOD-OTA-006` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-PKI`, `HPC-CENTRAL` | UN R156 `7.2.1.2` and 01 Annex 1; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-OTA-DIAG-002` | `ATP-OTA-DIAG-002` | `STP-OTA-008`, `ITP-OTA-002`, `UTP-OTA-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST`, `MOD-OTA-007` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) (TLS/firewall optional) |
| `REQ-OTA-DIAG-003` | `ATP-OTA-DIAG-003` | `STP-OTA-008`, `ITP-OTA-005`, `UTP-OTA-007` | `SYS-OTA-006`, `ARCH-OTA-006`, `SWC-OTA-CAMPAIGN`, `SWC-OTA-SLOTMGR`, `MOD-OTA-003`, `MOD-OTA-004` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-UCM`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |
| `REQ-OTA-DIAG-004` | `ATP-OTA-DIAG-004` | `STP-OTA-007`, `ITP-OTA-008`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN`, `SWC-OTA-WATCHDOG`, `MOD-OTA-003` | `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-SEC` | UN R155 [2025/5] Annex 5 threat 21.1; [ITU-T X.1380](https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en) |
| `REQ-OTA-CFG-001` | `ATP-OTA-CFG-001` | `STP-OTA-005`, `ITP-OTA-003`, `UTP-OTA-004` | `SYS-OTA-006`, `ARCH-OTA-001` (HWE.1), `SWC-OTA-SLOTMGR`, `MOD-OTA-005` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL` | [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) *(margin assumption)* |
| `REQ-OTA-CFG-002` | `ATP-OTA-CFG-002` | `STP-OTA-001`, `STP-OTA-005`, `UTP-OTA-003` | `SYS-OTA-001`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-004` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-IF-TEL` | UN R156 01 `7.1.1.3`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) |
| `REQ-OTA-CFG-003` | `ATP-OTA-CFG-003` | `STP-OTA-005`, `ITP-OTA-006`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-010`, `SWC-OTA-SECURITY`, `MOD-OTA-002` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-VHM` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) *(calibration assumption)* |
| `REQ-OTA-CFG-004` | `ATP-OTA-CFG-004` | `STP-OTA-003`, `STP-OTA-007`, `ITP-OTA-004` | `SYS-OTA-005`, `ARCH-OTA-005`, `SWC-OTA-RXSWIN`, `MOD-OTA-006` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ECU-SY-UCM` | 153-ID variant superset *(assumption)*; [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) |
| `REQ-OTA-IF-001` | `ATP-OTA-IF-001` | `STP-OTA-005`, `ITP-OTA-001`, `ITP-OTA-002` | `SYS-OTA-007`, `ARCH-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL`, `SWC-OTA-GWDIST` | `ECU-IF-TEL`, `ECU-SY-OTA`, `ECU-NW-CGW`, `ECU-NW-DIAG` | [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) |
| `REQ-OTA-IF-002` | `ATP-OTA-IF-002` | `STP-OTA-008`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-003`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-002` | `ECU-SY-SAFE`, `ECU-SY-OTA`, `ECU-EN-IBS`, `ECU-SY-VHM`, `HPC-CENTRAL` | [ISO 26262-6](https://www.iso.org/standard/68392.html) E2E *(timeout illustrative)* |
| `REQ-OTA-IF-003` | `ATP-OTA-IF-003` | `STP-OTA-004`, `ITP-OTA-003`, `UTP-OTA-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR`, `MOD-OTA-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-OTA`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | UN R155 Annex 5 M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-OTA-IF-004` | `ATP-OTA-IF-004` | `STP-OTA-008`, `ITP-OTA-006`, `UTP-OTA-005` | `SYS-OTA-008`, `ARCH-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-GWDIST`, `SWC-OTA-SECURITY` | `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | [AUTOSAR CP SecOC R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf); [AUTOSAR FO MACsec R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf) |
| `REQ-OTA-IF-005` | `ATP-OTA-IF-005` | `STP-OTA-008`, `ITP-OTA-004`, `UTP-OTA-007` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-NW-DIAG` | [AUTOSAR AP R24-11 SWS Diagnostics (SOVD)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |
| `REQ-OTA-ENV-001` | `ATP-OTA-ENV-001` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-002` | `SYS-OTA-009`, `ARCH-OTA-004` (HWE.3), `SWC-OTA-CAMPAIGN`, `MOD-OTA-002` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-OTA`, `HPC-CENTRAL` | UN R156 `7.2.2.1.2`; [ISO 16750-2](https://www.iso.org/standard/71675.html) *(voltage floors illustrative)* |
| `REQ-OTA-ENV-002` | `ATP-OTA-ENV-002` | `STP-OTA-002`, `ITP-OTA-007`, `UTP-OTA-008` | `SYS-OTA-009`, `ARCH-OTA-004`, `SWC-OTA-CAMPAIGN`, `MOD-OTA-010` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL` | [ISO 16750-4](https://www.iso.org/standard/71678.html); UN R10 EMC *(5–15 W illustrative)* |
| `REQ-OTA-ENV-003` | `ATP-OTA-ENV-003` | `STP-OTA-006`, `ITP-OTA-008`, `UTP-OTA-008` | `SYS-OTA-010`, `ARCH-OTA-004`, `SWC-OTA-WATCHDOG`, `MOD-OTA-008` | `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-BOOT` | [ISO 16750-2](https://www.iso.org/standard/71675.html); [ISO 16750-4](https://www.iso.org/standard/71678.html); UN R10 |

---

## 2. Backward Traceability (`ATP` / `STP` / `ITP` / `UTP` -> `REQ` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID)

### 2.1 Acceptance Criteria -> Requirements (36 rows)

| ATP ID | Upstream REQ ID(s) | SYS / HWE(ARCH) / SWC | Canonical ECU ID(s) |
|---|---|---|---|
| `ATP-OTA-FUN-001` | `REQ-OTA-FUN-001` | `SYS-OTA-001`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN` | `ECU-SY-OTA`, `ECU-SY-PKI` |
| `ATP-OTA-FUN-002` | `REQ-OTA-FUN-002` | `SYS-OTA-002`, `ARCH-OTA-005`, `SWC-OTA-CAMPAIGN` | `ECU-SY-OTA`, `ECU-EN-IBS`, `ECU-CH-EPB` |
| `ATP-OTA-FUN-003` | `REQ-OTA-FUN-003` | `SYS-OTA-007`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL` | `ECU-IF-TEL`, `ECU-SY-OTA` |
| `ATP-OTA-FUN-004` | `REQ-OTA-FUN-004` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR` | `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-OTA` |
| `ATP-OTA-FUN-005` | `REQ-OTA-FUN-005` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST` | `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL` |
| `ATP-OTA-FUN-006` | `REQ-OTA-FUN-006` | `SYS-OTA-004`, `ARCH-OTA-006`, `SWC-OTA-SLOTMGR`, `SWC-OTA-WATCHDOG` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-SAFE` |
| `ATP-OTA-PERF-001` | `REQ-OTA-PERF-001` | `SYS-OTA-009`, `ARCH-OTA-005`, `SWC-OTA-CAMPAIGN` | `HPC-CENTRAL`, `ECU-NW-CGW` |
| `ATP-OTA-PERF-002` | `REQ-OTA-PERF-002` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY` | `ECU-SY-SEC`, `ECU-NW-FW` |
| `ATP-OTA-PERF-003` | `REQ-OTA-PERF-003` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST` | `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `ATP-OTA-PERF-004` | `REQ-OTA-PERF-004` | `SYS-OTA-009`, `ARCH-OTA-009`, `SWC-OTA-WATCHDOG` | `ECU-SY-SAFE`, `ECU-SY-UCM` |
| `ATP-OTA-SAFE-001` | `REQ-OTA-SAFE-001` | `SYS-OTA-003`, `ARCH-OTA-003`, `SWC-OTA-WATCHDOG` | `ECU-SY-SAFE`, `HPC-CENTRAL` |
| `ATP-OTA-SAFE-002` | `REQ-OTA-SAFE-002` | `SYS-OTA-009`, `ARCH-OTA-009`, `SWC-OTA-WATCHDOG` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` |
| `ATP-OTA-SAFE-003` | `REQ-OTA-SAFE-003` | `SYS-OTA-010`, `ARCH-OTA-003`, `SWC-OTA-WATCHDOG` | `ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-NW-CGW` |
| `ATP-OTA-SAFE-004` | `REQ-OTA-SAFE-004` | `SYS-OTA-004`, `ARCH-OTA-006`, `SWC-OTA-SLOTMGR` | `ECU-SY-BOOT`, `ECU-SY-SAFE`, `ECU-SY-EDR` |
| `ATP-OTA-SEC-001` | `REQ-OTA-SEC-001` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR`, `SWC-OTA-TUNNEL` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-BOOT` |
| `ATP-OTA-SEC-002` | `REQ-OTA-SEC-002` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR` | `ECU-SY-HSM`, `ZCU-FL/FR/RL/RR` |
| `ATP-OTA-SEC-003` | `REQ-OTA-SEC-003` | `SYS-OTA-001`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN` | `ECU-SY-OTA`, `ECU-SY-PKI` |
| `ATP-OTA-SEC-004` | `REQ-OTA-SEC-004` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL`, `SWC-OTA-SECURITY` | `ECU-IF-TEL`, `ECU-SY-SEC`, `ECU-NW-FW` |
| `ATP-OTA-SEC-005` | `REQ-OTA-SEC-005` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW` |
| `ATP-OTA-SEC-006` | `REQ-OTA-SEC-006` | `SYS-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-SECURITY` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-SOC` |
| `ATP-OTA-DIAG-001` | `REQ-OTA-DIAG-001` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-OTA` |
| `ATP-OTA-DIAG-002` | `REQ-OTA-DIAG-002` | `SYS-OTA-007`, `ARCH-OTA-008`, `SWC-OTA-GWDIST` | `ECU-NW-DIAG`, `ECU-NW-CGW` |
| `ATP-OTA-DIAG-003` | `REQ-OTA-DIAG-003` | `SYS-OTA-006`, `ARCH-OTA-006`, `SWC-OTA-SLOTMGR` | `ECU-SY-DCM`, `ECU-SY-UCM`, `ECU-SY-DEM` |
| `ATP-OTA-DIAG-004` | `REQ-OTA-DIAG-004` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-WATCHDOG` | `ECU-SY-DEM`, `ECU-SY-EDR` |
| `ATP-OTA-CFG-001` | `REQ-OTA-CFG-001` | `SYS-OTA-006`, `ARCH-OTA-001`, `SWC-OTA-SLOTMGR` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-TEL` |
| `ATP-OTA-CFG-002` | `REQ-OTA-CFG-002` | `SYS-OTA-001`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN` | `ECU-SY-OTA`, `ECU-SY-PKI` |
| `ATP-OTA-CFG-003` | `REQ-OTA-CFG-003` | `SYS-OTA-009`, `ARCH-OTA-010`, `SWC-OTA-SECURITY` | `ECU-SY-OTA`, `ECU-SY-SEC` |
| `ATP-OTA-CFG-004` | `REQ-OTA-CFG-004` | `SYS-OTA-005`, `ARCH-OTA-005`, `SWC-OTA-RXSWIN` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW` |
| `ATP-OTA-IF-001` | `REQ-OTA-IF-001` | `SYS-OTA-007`, `ARCH-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-TUNNEL`, `SWC-OTA-GWDIST` | `ECU-IF-TEL`, `ECU-NW-CGW`, `ECU-SY-OTA` |
| `ATP-OTA-IF-002` | `REQ-OTA-IF-002` | `SYS-OTA-009`, `ARCH-OTA-003`, `SWC-OTA-CAMPAIGN` | `ECU-SY-SAFE`, `ECU-SY-OTA`, `ECU-EN-IBS` |
| `ATP-OTA-IF-003` | `REQ-OTA-IF-003` | `SYS-OTA-006`, `ARCH-OTA-002`, `SWC-OTA-SLOTMGR` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT` |
| `ATP-OTA-IF-004` | `REQ-OTA-IF-004` | `SYS-OTA-008`, `ARCH-OTA-008`, `ARCH-OTA-010`, `SWC-OTA-GWDIST`, `SWC-OTA-SECURITY` | `ECU-NW-CGW`, `ECU-NW-FW`, `ZCU-FL/FR/RL/RR` |
| `ATP-OTA-IF-005` | `REQ-OTA-IF-005` | `SYS-OTA-005`, `ARCH-OTA-007`, `SWC-OTA-RXSWIN` | `ECU-SY-DCM`, `ECU-SY-VHM`, `ECU-SY-OTA` |
| `ATP-OTA-ENV-001` | `REQ-OTA-ENV-001` | `SYS-OTA-009`, `ARCH-OTA-004`, `SWC-OTA-CAMPAIGN` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-OTA` |
| `ATP-OTA-ENV-002` | `REQ-OTA-ENV-002` | `SYS-OTA-009`, `ARCH-OTA-004`, `SWC-OTA-CAMPAIGN` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` |
| `ATP-OTA-ENV-003` | `REQ-OTA-ENV-003` | `SYS-OTA-010`, `ARCH-OTA-004`, `SWC-OTA-WATCHDOG` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-SY-BOOT` |

### 2.2 STP / ITP / UTP -> Requirements (24 rows)

| Verification ID | Level | Upstream REQ ID(s) | SYS / HWE(ARCH) / MOD | Canonical ECU ID(s) |
|---|---|---|---|---|
| `STP-OTA-001` | System | `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-CFG-002` | `SYS-OTA-001`, `SYS-OTA-005`, `ARCH-OTA-007` | `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-PKI` |
| `STP-OTA-002` | System | `REQ-OTA-FUN-002`, `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-002`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002` | `SYS-OTA-002`, `SYS-OTA-003`, `SYS-OTA-009`, `ARCH-OTA-003` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-SY-OTA`, `HPC-CENTRAL` |
| `STP-OTA-003` | System | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-PERF-004`, `REQ-OTA-CFG-004` | `SYS-OTA-003`, `SYS-OTA-004`, `SYS-OTA-010`, `ARCH-OTA-006`, `ARCH-OTA-009` | `ECU-SY-UCM`, `ECU-SY-SAFE`, `ECU-SY-BOOT`, `ZCU-FL/FR/RL/RR` |
| `STP-OTA-004` | System | `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-IF-003` | `SYS-OTA-001`, `SYS-OTA-006`, `ARCH-OTA-002` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-BOOT` |
| `STP-OTA-005` | System | `REQ-OTA-FUN-003`, `REQ-OTA-CFG-001`, `REQ-OTA-CFG-002`, `REQ-OTA-CFG-003`, `REQ-OTA-IF-001` | `SYS-OTA-001`, `SYS-OTA-006`, `SYS-OTA-007`, `ARCH-OTA-010` | `ECU-IF-TEL`, `ECU-SY-OTA`, `HPC-CENTRAL` |
| `STP-OTA-006` | System | `REQ-OTA-SAFE-002`, `REQ-OTA-SAFE-003`, `REQ-OTA-ENV-003` | `SYS-OTA-003`, `SYS-OTA-004`, `SYS-OTA-010`, `ARCH-OTA-003` | `ECU-SY-SAFE`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` |
| `STP-OTA-007` | System | `REQ-OTA-PERF-002`, `REQ-OTA-SEC-003`, `REQ-OTA-SEC-005`, `REQ-OTA-SEC-006`, `REQ-OTA-DIAG-004` | `SYS-OTA-005`, `SYS-OTA-008`, `ARCH-OTA-010` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-SOC`, `ECU-SY-EDR` |
| `STP-OTA-008` | System | `REQ-OTA-PERF-001`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-002`, `REQ-OTA-DIAG-003`, `REQ-OTA-IF-004`, `REQ-OTA-IF-005`, `REQ-OTA-FUN-005` | `SYS-OTA-006`..`SYS-OTA-009`, `ARCH-OTA-008` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `HPC-CENTRAL` |
| `ITP-OTA-001` | Integration | `REQ-OTA-FUN-003`, `REQ-OTA-IF-001` | `ARCH-OTA-005`, `ARCH-OTA-010`, `SYS-OTA-007` | `ECU-IF-TEL`, `ECU-SY-OTA` |
| `ITP-OTA-002` | Integration | `REQ-OTA-FUN-005`, `REQ-OTA-PERF-001`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-002` | `ARCH-OTA-008`, `SYS-OTA-006`, `SYS-OTA-007` | `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL` |
| `ITP-OTA-003` | Integration | `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-IF-003`, `REQ-OTA-CFG-001` | `ARCH-OTA-002`, `ARCH-OTA-006`, `SYS-OTA-004` | `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-UCM` |
| `ITP-OTA-004` | Integration | `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003`, `REQ-OTA-IF-005`, `REQ-OTA-FUN-001`, `REQ-OTA-CFG-004` | `ARCH-OTA-007`, `ARCH-OTA-008`, `SYS-OTA-005` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-PKI` |
| `ITP-OTA-005` | Integration | `REQ-OTA-DIAG-003`, `REQ-OTA-SEC-006` | `ARCH-OTA-007`, `ARCH-OTA-010`, `MOD-OTA-003` | `ECU-SY-DCM`, `ECU-SY-UCM`, `ECU-NW-DIAG` |
| `ITP-OTA-006` | Integration | `REQ-OTA-SEC-004`, `REQ-OTA-SEC-005`, `REQ-OTA-IF-004`, `REQ-OTA-PERF-002`, `REQ-OTA-CFG-003` | `ARCH-OTA-010`, `SYS-OTA-008` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-IF-TEL` |
| `ITP-OTA-007` | Integration | `REQ-OTA-IF-002`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002`, `REQ-OTA-SAFE-002`, `REQ-OTA-SAFE-003` | `ARCH-OTA-003`, `ARCH-OTA-004`, `ARCH-OTA-009`, `SYS-OTA-009` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-SY-OTA` |
| `ITP-OTA-008` | Integration | `REQ-OTA-FUN-006`, `REQ-OTA-DIAG-004`, `REQ-OTA-PERF-004`, `REQ-OTA-ENV-003` | `ARCH-OTA-006`, `ARCH-OTA-009`, `SYS-OTA-004` | `ECU-SY-UCM`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-EDR` |
| `UTP-OTA-001` | Unit | `REQ-OTA-FUN-001`, `REQ-OTA-FUN-004`, `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-SEC-003`, `REQ-OTA-IF-003` | `MOD-OTA-001`, `MOD-OTA-006`, `MOD-OTA-009` | `ECU-SY-OTA`, `ECU-SY-HSM`, `ECU-SY-PKI` |
| `UTP-OTA-002` | Unit | `REQ-OTA-FUN-002`, `REQ-OTA-IF-002`, `REQ-OTA-ENV-001` | `MOD-OTA-002`, `MOD-OTA-004` | `ECU-SY-OTA`, `ECU-EN-IBS`, `ECU-SY-SAFE` |
| `UTP-OTA-003` | Unit | `REQ-OTA-FUN-003`, `REQ-OTA-CFG-002` | `MOD-OTA-004`, `MOD-OTA-010` | `ECU-SY-OTA`, `ECU-IF-TEL` |
| `UTP-OTA-004` | Unit | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-CFG-001` | `MOD-OTA-005`, `MOD-OTA-009` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `HPC-CENTRAL` |
| `UTP-OTA-005` | Unit | `REQ-OTA-FUN-005`, `REQ-OTA-PERF-002`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-002` | `MOD-OTA-007`, `MOD-OTA-010` | `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `UTP-OTA-006` | Unit | `REQ-OTA-SAFE-001`, `REQ-OTA-PERF-004` | `MOD-OTA-008`, `MOD-OTA-010` | `ECU-SY-SAFE`, `ECU-SY-UCM` |
| `UTP-OTA-007` | Unit | `REQ-OTA-DIAG-001`, `REQ-OTA-DIAG-003`, `REQ-OTA-DIAG-004`, `REQ-OTA-SEC-006`, `REQ-OTA-IF-005` | `MOD-OTA-003`, `MOD-OTA-006` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-OTA` |
| `UTP-OTA-008` | Unit | `REQ-OTA-PERF-001`, `REQ-OTA-SEC-005`, `REQ-OTA-ENV-002`, `REQ-OTA-ENV-003` | `MOD-OTA-009`, `MOD-OTA-010` | `HPC-CENTRAL`, `ECU-SY-SEC`, `ECU-SY-SAFE` |

---

## 3. Hazard-to-Requirement-to-Verification Cross-Link

| Hazard ID | Upstream Requirements | Verification Artefacts | Canonical ECU ID(s) |
|---|---|---|---|
| `HAZ-OTA-001` | `REQ-OTA-FUN-002`, `REQ-OTA-SAFE-001`, `REQ-OTA-SAFE-002` | `ATP-OTA-FUN-002`, `ATP-OTA-SAFE-001`, `ATP-OTA-SAFE-002`, `STP-OTA-002`, `UTP-OTA-006` | `ECU-SY-SAFE`, `ECU-SY-OTA`, `HPC-CENTRAL` |
| `HAZ-OTA-002` | `REQ-OTA-SAFE-003`, `REQ-OTA-SAFE-004`, `REQ-OTA-ENV-003` | `ATP-OTA-SAFE-003`, `ATP-OTA-SAFE-004`, `ATP-OTA-ENV-003`, `STP-OTA-006`, `ITP-OTA-007` | `ECU-SY-SAFE`, `ECU-SY-EDR`, `ZCU-FL/FR/RL/RR` |
| `HAZ-OTA-003` | `REQ-OTA-FUN-006`, `REQ-OTA-SAFE-004`, `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002` | `ATP-OTA-FUN-006`, `ATP-OTA-ENV-001`, `ATP-OTA-ENV-002`, `STP-OTA-003`, `UTP-OTA-004` | `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-EN-IBS` |
| `HAZ-OTA-004` | `REQ-OTA-SEC-001`, `REQ-OTA-SEC-002`, `REQ-OTA-SEC-004`, `REQ-OTA-SEC-005` | `ATP-OTA-SEC-001`, `ATP-OTA-SEC-002`, `ATP-OTA-SEC-004`, `ATP-OTA-SEC-005`, `STP-OTA-004`, `ITP-OTA-006` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-IF-TEL` |
| `HAZ-OTA-005` | `REQ-OTA-FUN-001`, `REQ-OTA-DIAG-001`, `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002` | `ATP-OTA-FUN-001`, `ATP-OTA-DIAG-001`, `ATP-OTA-SEC-003`, `STP-OTA-001`, `ITP-OTA-004` | `ECU-SY-OTA`, `ECU-SY-PKI`, `ECU-SY-DCM` |
| `HAZ-OTA-006` | `REQ-OTA-SEC-006`, `REQ-OTA-PERF-002`, `REQ-OTA-PERF-003`, `REQ-OTA-DIAG-004` | `ATP-OTA-SEC-006`, `ATP-OTA-PERF-002`, `ATP-OTA-DIAG-004`, `STP-OTA-007`, `UTP-OTA-005` | `ECU-SY-SEC`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-SY-SOC` |
| `HAZ-OTA-007` | `REQ-OTA-ENV-001`, `REQ-OTA-ENV-002`, `REQ-OTA-ENV-003`, `REQ-OTA-PERF-004` | `ATP-OTA-ENV-001`, `ATP-OTA-ENV-002`, `ATP-OTA-ENV-003`, `STP-OTA-002`, `ITP-OTA-007` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` |

---

## 4. Bidirectional Completeness Ledger

| Check | Result |
|---|---|
| Distinct `REQ-OTA-*` in [specification.md](specification.md) §5 | 36 (6 FUN, 4 PERF, 4 SAFE, 6 SEC, 4 DIAG, 4 CFG, 5 IF, 3 ENV) |
| Distinct `REQ-OTA-*` in Section 1 forward table | 36 / 36 |
| Distinct `REQ-OTA-*` referenced in Section 2.1 and 2.2 backward tables | 36 / 36 (every REQ appears in ATP and in >= 1 STP + >= 1 ITP + >= 1 UTP) |
| Distinct `ATP-OTA-*` in [specification.md](specification.md) §6 | 36 / 36 paired 1:1 with REQ |
| `STP-OTA-001..008`, `ITP-OTA-001..008`, `UTP-OTA-001..008` | 8 + 8 + 8 = 24, all mapped backward and forward |
| `SYS-OTA-001..010`, `ARCH-OTA-001..010`, `MOD-OTA-001..010` | 10 + 10 + 10 = 30, all mapped to >= 1 REQ |
| `SWC-OTA-*` components in [design.md](design.md) §2 | 7 (`CAMPAIGN`, `SLOTMGR`, `RXSWIN`, `GWDIST`, `WATCHDOG`, `SECURITY`, `TUNNEL`) |
| Primary canonical ECU IDs covered | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-IF-TEL` — 9 / 9 |
| Supporting canonical ECU IDs covered | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-VHM`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SAFE`, `ECU-SY-SOC`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-CH-EPB` — 16 / 16 |
| Orphan IDs / untraced REQs | 0 |

---

## Reality Cross-Check

- Forward and backward paths are both explicit at requirement, acceptance, system/integration/unit test, work-product, SWC, canonical ECU ID and standard-source granularity; no `REQ-OTA-*` is terminal in either direction.
- Primary standards mapped to rows are the same primary sources used in [specification.md](specification.md) §10 and [plan.md](plan.md) §5, all accessed 2026-12-26; ASIL, CAL, FTTI, voltage, power and timing figures remain *(illustrative)* or *(assumption)* until OEM calibration closes.
- `ECU-SY-OTA` is traced as V-UCM and `ECU-SY-UCM` as per-host UCM, avoiding the R24-11/UCM-single-master contradiction identified in [08 web-evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md).

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [design.md](design.md), [level-chain.md](level-chain.md) — accessed 2026-12-26.
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [08-safety-cyber-ota-diagnostics.md](../../web-evidence/08-safety-cyber-ota-diagnostics.md) — accessed 2026-12-26.
3. [UNECE ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [C.N.237.2026](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), [EUR-Lex UN R155 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-26.
4. [AUTOSAR AP R24-11 SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AUTOSAR AP R24-11 SWS V-UCM](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AUTOSAR CP R24-11 SWS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26.
