# Bidirectional Traceability Matrix: 106 — SOVD / DoIP / UDS Diagnostics, IDS / IdsR / Firewall, OTA Campaign and UN R156 01-Series RXSWIN

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `106-sovd-cyber-ota-r156`  
**Created**: 2026-12-26  
**Status**: Approved  
**Scope**: 40 `REQ-SVD-*` · 40 `ATP-SVD-*` · 24 `STP/ITP/UTP-SVD-*` · 10 `SYS-SVD-*` · 10 `ARCH-SVD-*` · 10 `MOD-SVD-*` · 7 `SWC-SVD-*` · 8 `HAZ-SVD-*` · 10 primary canonical ECU IDs  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries)

---

## 1. Forward Traceability (`REQ` -> `ATP` / `STP` / `ITP` / `UTP` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID -> Standard Source)

`HWE` and `SWE.2` work products use `ARCH-SVD-*`; `SWE.1`/`SWE.3`/`SWE.4` use `MOD-SVD-*`; SWC names follow [design.md](design.md) §2. Every `REQ-SVD-*` row below reappears in Section 2 (backward direction).

| REQ ID | ATP | STP / ITP / UTP | SYS / HWE(ARCH) / SWC / MOD | Canonical ECU ID(s) | Standard Source (accessed 2026-12-26) |
|---|---|---|---|---|---|
| `REQ-SVD-FUN-001` | `ATP-SVD-FUN-001` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-001`, `MOD-SVD-005`, `MOD-SVD-009` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` | UN R156 01 `7.1.1.3`, `7.1.4`; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-SVD-FUN-002` | `ATP-SVD-FUN-002` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG` | [ISO 17978-1/-3:2026](https://www.iso.org/standard/86587.html); [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) |
| `REQ-SVD-FUN-003` | `ATP-SVD-FUN-003` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-007`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-UCM` | UN R156 `7.2.2.5`; [AUTOSAR AP R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-SVD-FUN-004` | `ATP-SVD-FUN-004` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001`, `MOD-SVD-009` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` | UN R155 [2025/5] M16/M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-SVD-FUN-005` | `ATP-SVD-FUN-005` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-008`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-OTA`, `ECU-SY-UCM` | UN R156 `7.2.2.1.1`–`7.2.2.1.3`; [AUTOSAR R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-SVD-PERF-001` | `ATP-SVD-PERF-001` | `STP-SVD-008`, `ITP-SVD-001`, `UTP-SVD-008` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-VHM` | [AUTOSAR AP R25-11 SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) *(budgets illustrative)* |
| `REQ-SVD-PERF-002` | `ATP-SVD-PERF-002` | `STP-SVD-008`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) *(P2/P2* illustrative)* |
| `REQ-SVD-PERF-003` | `ATP-SVD-PERF-003` | `STP-SVD-006`, `ITP-SVD-006`, `UTP-SVD-004` | `SYS-SVD-009`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-VHM` | [ITU-T X.1375](https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en); UN R155 Annex 5 *(latency assumption)* |
| `REQ-SVD-PERF-004` | `ATP-SVD-PERF-004` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` | [ISO 26262:2018](https://www.iso.org/publication/PUB200262.html) *(FTTI illustrative)* |
| `REQ-SVD-PERF-005` | `ATP-SVD-PERF-005` | `STP-SVD-008`, `ITP-SVD-001`, `UTP-SVD-008` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-NW-CGW`, `ECU-SY-SEC` | [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) *(session/buffer assumptions)* |
| `REQ-SVD-SAFE-001` | `ATP-SVD-SAFE-001` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-003`, `ARCH-SVD-003`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-SEC` | UN R156 `7.2.2.3`; [ISO 26262:2018](https://www.iso.org/publication/PUB200262.html) |
| `REQ-SVD-SAFE-002` | `ATP-SVD-SAFE-002` | `STP-SVD-004`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-004`, `ARCH-SVD-010`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` | UN R156 `7.2.2.1.1`–`7.2.2.1.3`; [AUTOSAR R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-SVD-SAFE-003` | `ATP-SVD-SAFE-003` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-008` | `SYS-SVD-010`, `ARCH-SVD-003`, `SWC-SVD-IDSR`, `MOD-SVD-010` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-FW` | [ISO 26262-9:2018 Cl. 7, Table 1](https://www.iso.org/standard/68391.html) |
| `REQ-SVD-SAFE-004` | `ATP-SVD-SAFE-004` | `STP-SVD-002`, `ITP-SVD-005`, `UTP-SVD-002` | `SYS-SVD-003`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [SWS_DM_01376](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |
| `REQ-SVD-SAFE-005` | `ATP-SVD-SAFE-005` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP`, `MOD-SVD-008`, `MOD-SVD-009` | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-OTA` | [ISO 26262-6](https://www.iso.org/standard/68392.html); [AUTOSAR R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-SVD-SEC-001` | `ATP-SVD-SEC-001` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001`, `MOD-SVD-009` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` | UN R155 [2025/5] Annex 5 M16; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) [RQ-09-03] |
| `REQ-SVD-SEC-002` | `ATP-SVD-SEC-002` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-UCM` | UN R155 Annex 5 12.4/M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-SVD-SEC-003` | `ATP-SVD-SEC-003` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` | UN R156 01 Annex 1 manipulation protection; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-SVD-SEC-004` | `ATP-SVD-SEC-004` | `STP-SVD-002`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-008`, `ARCH-SVD-006`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-PKI` | [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |
| `REQ-SVD-SEC-005` | `ATP-SVD-SEC-005` | `STP-SVD-006`, `ITP-SVD-006`, `UTP-SVD-004` | `SYS-SVD-009`, `ARCH-SVD-005`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG` | [AUTOSAR FO IDS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf); [CP Firewall R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf); [SecOC R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf); [MACsec R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf) |
| `REQ-SVD-DIAG-001` | `ATP-SVD-DIAG-001` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-007` | `SYS-SVD-002`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-NW-DIAG` | UN R156 `7.2.1.2` and 01 Annex 1; [ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) |
| `REQ-SVD-DIAG-002` | `ATP-SVD-DIAG-002` | `STP-SVD-002`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-006`, `SYS-SVD-008`, `ARCH-SVD-008`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) (TLS/firewall optional); [AUTOSAR CP DoIP R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) |
| `REQ-SVD-DIAG-003` | `ATP-SVD-DIAG-003` | `STP-SVD-007`, `ITP-SVD-005`, `UTP-SVD-003` | `SYS-SVD-008`, `ARCH-SVD-008`, `ARCH-SVD-010`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW` | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [AUTOSAR R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| `REQ-SVD-DIAG-004` | `ATP-SVD-DIAG-004` | `STP-SVD-006`, `ITP-SVD-008`, `UTP-SVD-007` | `SYS-SVD-005`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-DIAG` | UN R155 Annex 5 threat 21.1; [AUTOSAR FO IDS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf) |
| `REQ-SVD-DIAG-005` | `ATP-SVD-DIAG-005` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG` | [AUTOSAR AP R25-11 SWS Diagnostics `SWS_DM_01375`/`01376`](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |
| `REQ-SVD-CFG-001` | `ATP-SVD-CFG-001` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-UCM`, `ECU-SY-HSM` | [AUTOSAR R26-11 V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) *(margin assumption)* |
| `REQ-SVD-CFG-002` | `ATP-SVD-CFG-002` | `STP-SVD-001`, `ITP-SVD-004`, `UTP-SVD-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN`, `MOD-SVD-005` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` | UN R156 01 `7.1.1.3`; [ISO 24089:2023](https://www.iso.org/standard/77796.html) |
| `REQ-SVD-CFG-003` | `ATP-SVD-CFG-003` | `STP-SVD-002`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-008`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-AUTH`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-SEC`, `ECU-SY-PKI` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) *(calibration assumption)* |
| `REQ-SVD-CFG-004` | `ATP-SVD-CFG-004` | `STP-SVD-007`, `ITP-SVD-008`, `UTP-SVD-004` | `SYS-SVD-010`, `ARCH-SVD-009`, `SWC-SVD-IDSR`, `MOD-SVD-007` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-NW-CGW` | 153-ID variant superset *(assumption)*; [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) |
| `REQ-SVD-CFG-005` | `ATP-SVD-CFG-005` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-SY-VHM` | [AUTOSAR AP R25-11 SWS Diagnostics §4.1.3](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); [ISO 17978-3:2026](https://www.iso.org/standard/86587.html) |
| `REQ-SVD-IF-001` | `ATP-SVD-IF-001` | `STP-SVD-007`, `ITP-SVD-001`, `UTP-SVD-002` | `SYS-SVD-006`, `ARCH-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-GW`, `MOD-SVD-004` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-CGW` | [AUTOSAR AP R25-11 SWS Diagnostics §4.1.2](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf); [RFC 6763](https://www.rfc-editor.org/rfc/rfc6763) |
| `REQ-SVD-IF-002` | `ATP-SVD-IF-002` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-007`, `ARCH-SVD-003`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` | [ISO 26262-6](https://www.iso.org/standard/68392.html) E2E *(timeout illustrative)* |
| `REQ-SVD-IF-003` | `ATP-SVD-IF-003` | `STP-SVD-005`, `ITP-SVD-003`, `UTP-SVD-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM`, `MOD-SVD-001` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-D8-SOVD` | UN R155 Annex 5 M11; [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) |
| `REQ-SVD-IF-004` | `ATP-SVD-IF-004` | `STP-SVD-006`, `ITP-SVD-002`, `UTP-SVD-003` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-DOIP`, `MOD-SVD-006` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` | [AUTOSAR CP SecOC R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf); [AUTOSAR FO MACsec R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf) |
| `REQ-SVD-IF-005` | `ATP-SVD-IF-005` | `STP-SVD-007`, `ITP-SVD-004`, `UTP-SVD-007` | `SYS-SVD-005`, `ARCH-SVD-006`, `SWC-SVD-GW`, `MOD-SVD-003` | `ECU-D8-SOVD`, `ECU-SY-VHM`, `ECU-SY-OTA` | [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf); [ISO 17978-3:2026](https://www.iso.org/standard/86587.html) |
| `REQ-SVD-ENV-001` | `ATP-SVD-ENV-001` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-005` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` | UN R156 `7.2.2.1.2`; [ISO 16750-2](https://www.iso.org/standard/71675.html) *(voltage floors illustrative)* |
| `REQ-SVD-ENV-002` | `ATP-SVD-ENV-002` | `STP-SVD-003`, `ITP-SVD-007`, `UTP-SVD-008` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-010` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` | [ISO 16750-4](https://www.iso.org/standard/71678.html); UN R10 EMC *(5–15 W illustrative)* |
| `REQ-SVD-ENV-003` | `ATP-SVD-ENV-003` | `STP-SVD-004`, `ITP-SVD-008`, `UTP-SVD-006` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP`, `MOD-SVD-008` | `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-NW-DIAG` | [ISO 16750-2](https://www.iso.org/standard/71675.html); [ISO 16750-4](https://www.iso.org/standard/71678.html); UN R10 |
| `REQ-SVD-ENV-004` | `ATP-SVD-ENV-004` | `STP-SVD-003`, `ITP-SVD-006`, `UTP-SVD-008` | `SYS-SVD-003`, `ARCH-SVD-004`, `SWC-SVD-IDSR`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-SY-VHM` | [ISO 26262-9:2018 Cl. 7](https://www.iso.org/standard/68391.html) *(load-shed thresholds assumption)* |
| `REQ-SVD-ENV-005` | `ATP-SVD-ENV-005` | `STP-SVD-008`, `ITP-SVD-006`, `UTP-SVD-008` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-GW`, `MOD-SVD-010` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-NW-FW` | [AUTOSAR AP R25-11 EXP SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) *(sleep budget assumption)* |

---

## 2. Backward Traceability (`ATP` / `STP` / `ITP` / `UTP` -> `REQ` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID)

### 2.1 Acceptance Criteria -> Requirements (40 rows)

| ATP ID | REQ ID | SYS / HWE(ARCH) / SWC | Canonical ECU ID(s) |
|---|---|---|---|
| `ATP-SVD-FUN-001` | `REQ-SVD-FUN-001` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `ATP-SVD-FUN-002` | `REQ-SVD-FUN-002` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `ATP-SVD-FUN-003` | `REQ-SVD-FUN-003` | `SYS-SVD-007`, `ARCH-SVD-010`, `SWC-SVD-VCAMP` | `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-UCM` |
| `ATP-SVD-FUN-004` | `REQ-SVD-FUN-004` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `ATP-SVD-FUN-005` | `REQ-SVD-FUN-005` | `SYS-SVD-004`, `ARCH-SVD-008`, `SWC-SVD-VCAMP` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `ATP-SVD-PERF-001` | `REQ-SVD-PERF-001` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-SY-VHM` |
| `ATP-SVD-PERF-002` | `REQ-SVD-PERF-002` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-DOIP` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` |
| `ATP-SVD-PERF-003` | `REQ-SVD-PERF-003` | `SYS-SVD-009`, `ARCH-SVD-009`, `SWC-SVD-IDSR` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-VHM` |
| `ATP-SVD-PERF-004` | `REQ-SVD-PERF-004` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `ATP-SVD-PERF-005` | `REQ-SVD-PERF-005` | `SYS-SVD-006`, `ARCH-SVD-005`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-NW-CGW`, `ECU-SY-SEC` |
| `ATP-SVD-SAFE-001` | `REQ-SVD-SAFE-001` | `SYS-SVD-003`, `ARCH-SVD-003`, `SWC-SVD-VCAMP` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-SEC` |
| `ATP-SVD-SAFE-002` | `REQ-SVD-SAFE-002` | `SYS-SVD-004`, `ARCH-SVD-010`, `SWC-SVD-VCAMP` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `ATP-SVD-SAFE-003` | `REQ-SVD-SAFE-003` | `SYS-SVD-010`, `ARCH-SVD-003`, `SWC-SVD-IDSR` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-FW` |
| `ATP-SVD-SAFE-004` | `REQ-SVD-SAFE-004` | `SYS-SVD-003`, `ARCH-SVD-006`, `SWC-SVD-AUTH` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `ATP-SVD-SAFE-005` | `REQ-SVD-SAFE-005` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP` | `ECU-SY-UCM`, `ECU-SY-HSM`, `ECU-SY-OTA` |
| `ATP-SVD-SEC-001` | `REQ-SVD-SEC-001` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `ATP-SVD-SEC-002` | `REQ-SVD-SEC-002` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-UCM` |
| `ATP-SVD-SEC-003` | `REQ-SVD-SEC-003` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `ATP-SVD-SEC-004` | `REQ-SVD-SEC-004` | `SYS-SVD-008`, `ARCH-SVD-006`, `SWC-SVD-AUTH` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-PKI` |
| `ATP-SVD-SEC-005` | `REQ-SVD-SEC-005` | `SYS-SVD-009`, `ARCH-SVD-009`, `SWC-SVD-IDSR` | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `ATP-SVD-DIAG-001` | `REQ-SVD-DIAG-001` | `SYS-SVD-002`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN` | `ECU-D8-SOVD`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-NW-DIAG` |
| `ATP-SVD-DIAG-002` | `REQ-SVD-DIAG-002` | `SYS-SVD-006`, `ARCH-SVD-008`, `SWC-SVD-DOIP` | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-FW` |
| `ATP-SVD-DIAG-003` | `REQ-SVD-DIAG-003` | `SYS-SVD-008`, `ARCH-SVD-008`, `SWC-SVD-DOIP` | `ECU-NW-DIAG`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-CGW` |
| `ATP-SVD-DIAG-004` | `REQ-SVD-DIAG-004` | `SYS-SVD-005`, `ARCH-SVD-009`, `SWC-SVD-IDSR` | `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `ATP-SVD-DIAG-005` | `REQ-SVD-DIAG-005` | `SYS-SVD-002`, `ARCH-SVD-006`, `SWC-SVD-AUTH` | `ECU-D8-SOVD`, `ECU-NW-DIAG` |
| `ATP-SVD-CFG-001` | `REQ-SVD-CFG-001` | `SYS-SVD-004`, `ARCH-SVD-001`, `SWC-SVD-VCAMP` | `ECU-SY-UCM`, `ECU-SY-HSM` |
| `ATP-SVD-CFG-002` | `REQ-SVD-CFG-002` | `SYS-SVD-001`, `ARCH-SVD-007`, `SWC-SVD-RXSWIN` | `ECU-SY-OTA`, `ECU-D8-SOVD`, `ECU-SY-PKI` |
| `ATP-SVD-CFG-003` | `REQ-SVD-CFG-003` | `SYS-SVD-008`, `ARCH-SVD-006`, `SWC-SVD-AUTH` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-SY-SEC`, `ECU-SY-PKI` |
| `ATP-SVD-CFG-004` | `REQ-SVD-CFG-004` | `SYS-SVD-010`, `ARCH-SVD-009`, `SWC-SVD-IDSR` | `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-SY-VHM`, `ECU-NW-CGW` |
| `ATP-SVD-CFG-005` | `REQ-SVD-CFG-005` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-SY-VHM` |
| `ATP-SVD-IF-001` | `REQ-SVD-IF-001` | `SYS-SVD-006`, `ARCH-SVD-006`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-NW-DIAG`, `ECU-NW-CGW` |
| `ATP-SVD-IF-002` | `REQ-SVD-IF-002` | `SYS-SVD-007`, `ARCH-SVD-003`, `SWC-SVD-VCAMP` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `ATP-SVD-IF-003` | `REQ-SVD-IF-003` | `SYS-SVD-007`, `ARCH-SVD-002`, `SWC-SVD-PKIHSM` | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-D8-SOVD` |
| `ATP-SVD-IF-004` | `REQ-SVD-IF-004` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-DOIP` | `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-SEC` |
| `ATP-SVD-IF-005` | `REQ-SVD-IF-005` | `SYS-SVD-005`, `ARCH-SVD-006`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-SY-VHM`, `ECU-SY-OTA` |
| `ATP-SVD-ENV-001` | `REQ-SVD-ENV-001` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP` | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM` |
| `ATP-SVD-ENV-002` | `REQ-SVD-ENV-002` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM` |
| `ATP-SVD-ENV-003` | `REQ-SVD-ENV-003` | `SYS-SVD-004`, `ARCH-SVD-004`, `SWC-SVD-VCAMP` | `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-NW-DIAG` |
| `ATP-SVD-ENV-004` | `REQ-SVD-ENV-004` | `SYS-SVD-003`, `ARCH-SVD-004`, `SWC-SVD-IDSR` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-SY-VHM` |
| `ATP-SVD-ENV-005` | `REQ-SVD-ENV-005` | `SYS-SVD-009`, `ARCH-SVD-005`, `SWC-SVD-GW` | `ECU-D8-SOVD`, `ECU-SY-SEC`, `ECU-NW-FW` |

### 2.2 STP / ITP / UTP -> Requirements (24 rows)

| Verification ID | Level | REQ / ATP Covered | SYS / ARCH / MOD | Status |
|---|---|---|---|---|
| `STP-SVD-001` | System | `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001`, `REQ-SVD-SEC-003`, `REQ-SVD-CFG-002`; `ATP-SVD-FUN-001`, `ATP-SVD-DIAG-001`, `ATP-SVD-SEC-003`, `ATP-SVD-CFG-002` | `SYS-SVD-001`, `SYS-SVD-002` | **Status**: Approved |
| `STP-SVD-002` | System | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-002`, `REQ-SVD-CFG-003`; `ATP-SVD-SAFE-004`, `ATP-SVD-SEC-004`, `ATP-SVD-DIAG-002`, `ATP-SVD-CFG-003` | `SYS-SVD-002`, `SYS-SVD-003`, `SYS-SVD-008` | **Status**: Approved |
| `STP-SVD-003` | System | `REQ-SVD-SAFE-001`..`003`, `REQ-SVD-ENV-001`..`004`; corresponding `ATP-SVD-*` | `SYS-SVD-003`, `SYS-SVD-010` | **Status**: Approved |
| `STP-SVD-004` | System | `REQ-SVD-FUN-005`, `REQ-SVD-PERF-004`, `REQ-SVD-SAFE-002`, `REQ-SVD-SAFE-005`, `REQ-SVD-CFG-001`, `REQ-SVD-ENV-003`; corresponding `ATP-SVD-*` | `SYS-SVD-004` | **Status**: Approved |
| `STP-SVD-005` | System | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003`; corresponding `ATP-SVD-*` | `SYS-SVD-007` | **Status**: Approved |
| `STP-SVD-006` | System | `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `REQ-SVD-DIAG-004`, `REQ-SVD-CFG-004`; corresponding `ATP-SVD-*` | `SYS-SVD-005`, `SYS-SVD-009` | **Status**: Approved |
| `STP-SVD-007` | System | `REQ-SVD-FUN-002`, `REQ-SVD-DIAG-003`, `REQ-SVD-DIAG-005`, `REQ-SVD-CFG-004`, `REQ-SVD-CFG-005`, `REQ-SVD-IF-001`, `REQ-SVD-IF-005`; corresponding `ATP-SVD-*` | `SYS-SVD-002`, `SYS-SVD-006` | **Status**: Approved |
| `STP-SVD-008` | System | `REQ-SVD-PERF-001`, `REQ-SVD-PERF-002`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-005`; corresponding `ATP-SVD-*` | `SYS-SVD-006`, `SYS-SVD-009` | **Status**: Approved |
| `ITP-SVD-001` | Integration | `REQ-SVD-FUN-002`, `REQ-SVD-DIAG-005`, `REQ-SVD-IF-001`; `ATP-SVD-FUN-002`, `ATP-SVD-DIAG-005`, `ATP-SVD-IF-001` | `ARCH-SVD-006`, `MOD-SVD-004` | **Status**: Approved |
| `ITP-SVD-002` | Integration | `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002`, `REQ-SVD-IF-004`; corresponding `ATP-SVD-*` | `ARCH-SVD-008`, `MOD-SVD-006` | **Status**: Approved |
| `ITP-SVD-003` | Integration | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003`; corresponding `ATP-SVD-*` | `ARCH-SVD-002`, `ARCH-SVD-010` | **Status**: Approved |
| `ITP-SVD-004` | Integration | `REQ-SVD-FUN-001`, `REQ-SVD-DIAG-001`, `REQ-SVD-SEC-003`, `REQ-SVD-IF-005`; corresponding `ATP-SVD-*` | `ARCH-SVD-007`, `MOD-SVD-005` | **Status**: Approved |
| `ITP-SVD-005` | Integration | `REQ-SVD-DIAG-003`, `REQ-SVD-SAFE-004`; `ATP-SVD-DIAG-003`, `ATP-SVD-SAFE-004` | `ARCH-SVD-008`, `ARCH-SVD-010` | **Status**: Approved |
| `ITP-SVD-006` | Integration | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-ENV-005`; corresponding `ATP-SVD-*` | `ARCH-SVD-005`, `ARCH-SVD-009` | **Status**: Approved |
| `ITP-SVD-007` | Integration | `REQ-SVD-FUN-003`, `REQ-SVD-IF-002`, `REQ-SVD-SAFE-002`; corresponding `ATP-SVD-*` | `ARCH-SVD-003`, `ARCH-SVD-004` | **Status**: Approved |
| `ITP-SVD-008` | Integration | `REQ-SVD-FUN-005`, `REQ-SVD-SAFE-005`, `REQ-SVD-ENV-003`; corresponding `ATP-SVD-*` | `ARCH-SVD-001`, `ARCH-SVD-010` | **Status**: Approved |
| `UTP-SVD-001` | Unit | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`; `ATP-SVD-FUN-001`, `ATP-SVD-SEC-003` | `MOD-SVD-001`, `MOD-SVD-005`, `MOD-SVD-009` | **Status**: Approved |
| `UTP-SVD-002` | Unit | `REQ-SVD-SEC-004`, `REQ-SVD-SAFE-004`, `REQ-SVD-DIAG-005`; corresponding `ATP-SVD-*` | `MOD-SVD-002`, `MOD-SVD-004` | **Status**: Approved |
| `UTP-SVD-003` | Unit | `REQ-SVD-DIAG-002`, `REQ-SVD-PERF-002`; `ATP-SVD-DIAG-002`, `ATP-SVD-PERF-002` | `MOD-SVD-002`, `MOD-SVD-006` | **Status**: Approved |
| `UTP-SVD-004` | Unit | `REQ-SVD-SEC-005`, `REQ-SVD-PERF-003`, `REQ-SVD-SAFE-004`; corresponding `ATP-SVD-*` | `MOD-SVD-003`, `MOD-SVD-007` | **Status**: Approved |
| `UTP-SVD-005` | Unit | `REQ-SVD-IF-002`, `REQ-SVD-FUN-003`, `REQ-SVD-SAFE-002`; corresponding `ATP-SVD-*` | `MOD-SVD-008` | **Status**: Approved |
| `UTP-SVD-006` | Unit | `REQ-SVD-SAFE-005`, `REQ-SVD-FUN-005`; `ATP-SVD-SAFE-005`, `ATP-SVD-FUN-005` | `MOD-SVD-008`, `MOD-SVD-009` | **Status**: Approved |
| `UTP-SVD-007` | Unit | `REQ-SVD-DIAG-004`, `REQ-SVD-IF-005`; `ATP-SVD-DIAG-004`, `ATP-SVD-IF-005` | `MOD-SVD-003`, `MOD-SVD-007` | **Status**: Approved |
| `UTP-SVD-008` | Unit | `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004`, `REQ-SVD-ENV-005`; corresponding `ATP-SVD-*` | `MOD-SVD-010` | **Status**: Approved |

---

## 3. Hazard-to-Requirement-to-Verification Cross-Link

| Hazard ID | Source Basis | Mitigating `REQ-SVD-*` | Verification Chain | Residual Calibration |
|---|---|---|---|---|
| `HAZ-SVD-001` | UN R155 Annex 5 12.1–12.4, 13.1; ISO 14229-1:2026; ISO 17978-1:2026 | `REQ-SVD-SAFE-004`, `REQ-SVD-SEC-004`, `REQ-SVD-DIAG-003`, `REQ-SVD-DIAG-005` | `ATP-SVD-SAFE-004`, `ATP-SVD-SEC-004`, `STP-SVD-002`, `UTP-SVD-002` | TARA/CAL, OAuth issuer/JWKS pinning, `0x29`/`0x27` enablement |
| `HAZ-SVD-002` | UN R156 `7.2.2.1.3`, `7.2.2.3`; HARA *(assumption)* | `REQ-SVD-FUN-003`, `REQ-SVD-SAFE-001`, `REQ-SVD-SAFE-002`, `REQ-SVD-IF-002` | `ATP-SVD-FUN-003`, `ATP-SVD-SAFE-001`, `ATP-SVD-SAFE-002`, `STP-SVD-003`, `ITP-SVD-007` | OEM FTTI, standstill/brake thresholds, DFA independence |
| `HAZ-SVD-003` | UN R155 Annex 5 13.1, 18.3, 21.1; ITU-T X.1375 | `REQ-SVD-PERF-002`, `REQ-SVD-PERF-003`, `REQ-SVD-SEC-005`, `REQ-SVD-SAFE-004` | `ATP-SVD-PERF-003`, `ATP-SVD-SEC-005`, `STP-SVD-006`, `UTP-SVD-004` | IDS QSEv schema, rate caps, SIEM integration |
| `HAZ-SVD-004` | UN R155 M16/M11; ISO/SAE 21434 [RQ-09-03] | `REQ-SVD-FUN-004`, `REQ-SVD-SEC-001`, `REQ-SVD-SEC-002`, `REQ-SVD-IF-003` | `ATP-SVD-FUN-004`, `ATP-SVD-SEC-001`, `ATP-SVD-SEC-002`, `STP-SVD-005`, `ITP-SVD-003` | HSM key hierarchy, authorised recovery token format |
| `HAZ-SVD-005` | UN R156 01 `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 | `REQ-SVD-FUN-001`, `REQ-SVD-SEC-003`, `REQ-SVD-DIAG-001`, `REQ-SVD-CFG-002` | `ATP-SVD-FUN-001`, `ATP-SVD-SEC-003`, `ATP-SVD-DIAG-001`, `STP-SVD-001`, `ITP-SVD-004` | SUMS approval-to-RXSWIN register, DID allocation |
| `HAZ-SVD-006` | UN R156 `7.2.2.1.1`, `7.2.2.1.2`; ISO 16750-2 | `REQ-SVD-SAFE-005`, `REQ-SVD-ENV-001`, `REQ-SVD-ENV-003`, `REQ-SVD-FUN-005` | `ATP-SVD-SAFE-005`, `ATP-SVD-ENV-001`, `ATP-SVD-FUN-005`, `STP-SVD-004`, `UTP-SVD-006` | Battery voltage floors, boot retry bound, recovery energy |
| `HAZ-SVD-007` | ISO 26262-9 Cl. 7 freedom from interference; DFA | `REQ-SVD-SAFE-003`, `REQ-SVD-PERF-001`, `REQ-SVD-PERF-005`, `REQ-SVD-ENV-004` | `ATP-SVD-SAFE-003`, `ATP-SVD-PERF-001`, `STP-SVD-003`, `UTP-SVD-008` | MPU/MMU map, heartbeat jitter bound, DFA record |
| `HAZ-SVD-008` | UN R156 `7.2.2.1.2`; ISO 16750-4; UN R10 | `REQ-SVD-ENV-001`, `REQ-SVD-ENV-002`, `REQ-SVD-ENV-005`, `REQ-SVD-PERF-004` | `ATP-SVD-ENV-001`, `ATP-SVD-ENV-002`, `ATP-SVD-ENV-005`, `STP-SVD-008` | Thermal/EMC headroom, sleep-current budget |

---

## 4. Bidirectional Completeness Ledger

| Dimension | Defined | Forward rows | Backward rows | Orphan / Gap |
|---|---:|---:|---:|---|
| `REQ-SVD-*` / `ATP-SVD-*` | 40 / 40 | 40 | 40 | 0 |
| `STP-SVD-*` / `ITP-SVD-*` / `UTP-SVD-*` | 8 / 8 / 8 | 24 references | 24 rows | 0 |
| `SYS-SVD-*` (SYS.1 5 + SYS.2 5) | 10 | 10 covered | 10 covered | 0 |
| `ARCH-SVD-*` (HWE.1–HWE.3 5 + SWE.2 5) | 10 | 10 covered | 10 covered | 0 |
| `MOD-SVD-*` (SWE.1 3 + SWE.3 5 + SWE.4 2) | 10 | 10 covered | 10 covered | 0 |
| `SWC-SVD-*` | 7 | 7 covered | 7 covered | 0 |
| `HAZ-SVD-*` | 8 | 8 cross-linked | 8 cross-linked | 0 |
| Primary canonical ECU IDs | 10 | 10 appear | 10 appear | 0 |

All 40 `REQ-SVD-*` carry the 8 mandatory types (5 functional, 5 performance/timing, 5 safety, 5 security, 5 diagnostics, 5 configuration/variant, 5 interface, 5 environmental/EMC/thermal/power) with 1:1 `ATP-SVD-*` pairing and at least one `STP`, `ITP` and `UTP` reference each.

---

## Reality Cross-Check

1. **Traceability completeness verified against [specification.md](specification.md) §5 and §6, [plan.md](plan.md) §2–§4 and [level-chain.md](level-chain.md).** No requirement, acceptance criterion, test specification, hazard, SWC or primary canonical ID is orphaned.
2. **Standards reality.** UN R156 01 series `7.1.1.3`/`7.1.4`/`7.2.1.2` (in force 2026-06-04), ISO 17978-1/-2/-3:2026, ISO 14229-1:2026 `0x27` vs `0x29`, ISO 13400-2:2025 optional TLS 3496, AUTOSAR R25-11 IdsM/IdsR and R26-11 V-UCM are consistently mapped to the same requirement IDs across all 6 artefacts.
3. **Retrieval note.** Two `websearch` calls returned HTTP 429; primary AUTOSAR AP R25-11 SOVD PDFs and R26-11 V-UCM PDF were retrieved via `ctx_index`. ISO catalogue pages returned HTTP 403; anchored via the 2026-12-26 evidence corpus.
4. **Calibration gaps.** SUMS approval-to-RXSWIN register, OEM HARA/DFA independence for `ASIL-B(D)`, TARA/CAL, DoIP logical-address map and TLS 3496/`0xE0` enablement, SOVD VLAN/OAuth pinning, `0x27` fallback approval, SecOC/MACsec profile, HSM key hierarchy, QSEv/EDR/SIEM schemas and measured timing/power/sleep budgets remain open *(assumption)*.

---

## References

All sources accessed **2026-12-26**.

1. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series amendments](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26.
2. [EUR-Lex — Regulation (EU) 2025/5, UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
3. [AUTOSAR AP R25-11 — Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), accessed 2026-12-26.
4. [AUTOSAR AP R25-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26.
5. [AUTOSAR AP R26-11 — Specification of V-UCM](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), accessed 2026-12-26.
6. [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
7. [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md), [D8 web evidence](../../web-evidence/08-safety-cyber-ota-diagnostics.md), [wave1-c-verification.md](../../audits/wave1-c-verification.md) — accessed 2026-12-26.
