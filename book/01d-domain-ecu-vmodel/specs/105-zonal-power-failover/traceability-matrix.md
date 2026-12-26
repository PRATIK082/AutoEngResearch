# Bidirectional Traceability Matrix: 105 — Zonal Power-Mode, LV/eFuse and Failover Engineering

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `105-zonal-power-failover`  
**Created**: 2026-12-26  
**Status**: Approved  
**Scope**: 38 `REQ-ZPF-*` · 38 `ATP-ZPF-*` · 24 `STP/ITP/UTP-ZPF-*` · 10 `SYS-ZPF-*` · 10 `ARCH-ZPF-*` · 10 `MOD-ZPF-*` · 7 `SWC-ZPF-*` · 8 `HAZ-ZPF-*`  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [design.md](design.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries) · [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md)

---

## 1. Forward Traceability (`REQ` -> `ATP` / `STP` / `ITP` / `UTP` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID -> Standard Source)

`HWE` and `SWE.2` work products use the `ARCH-ZPF-*` prefix; `SWE.1`/`SWE.3`/`SWE.4` use `MOD-ZPF-*`; SWC names follow [design.md](design.md) §2. Every `REQ-ZPF-*` row below reappears in Section 2 (backward direction).

| REQ ID | ATP | STP / ITP / UTP | SYS / HWE(ARCH) / SWC / MOD | Canonical ECU ID(s) | Standard Source (accessed 2026-12-26) |
|---|---|---|---|---|---|
| `REQ-ZPF-FUN-001` | `ATP-ZPF-FUN-001` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `SWC-ZPF-MODE`, `MOD-ZPF-001`, `MOD-ZPF-004` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-BD-BCM`, `HPC-CENTRAL` | ISO 26262-9 Cl. 7; `VLP-004`; AUTOSAR R26-11 *(attribution assumption)* |
| `REQ-ZPF-FUN-002` | `ATP-ZPF-FUN-002` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `SYS-ZPF-006`, `ARCH-ZPF-005`, `SWC-ZPF-MODE`, `MOD-ZPF-001`, `MOD-ZPF-004` | `ECU-EN-PWR`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | `SYS1-SDV-001`; `VLP-004`; ISO 26262-9 Cl. 7 |
| `REQ-ZPF-FUN-003` | `ATP-ZPF-FUN-003` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-002` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `ARCH-ZPF-005`, `SWC-ZPF-MODE`, `MOD-ZPF-001`, `MOD-ZPF-004` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS` | [LV 124 E-11](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); `VLP-003`, `VLP-026` |
| `REQ-ZPF-FUN-004` | `ATP-ZPF-FUN-004` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-003` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `ARCH-ZPF-006`, `SWC-ZPF-EFUSE`, `MOD-ZPF-002`, `MOD-ZPF-005` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR`, `ECU-SY-SAFE`, `ECU-SY-DEM` | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md); LV 124 E-17/E-22 *(curves illustrative)* |
| `REQ-ZPF-FUN-005` | `ATP-ZPF-FUN-005` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER`, `SWC-ZPF-SUP`, `MOD-ZPF-002`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-006`; [AUTOSAR CP E2E R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) |
| `REQ-ZPF-FUN-006` | `ATP-ZPF-FUN-006` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-005` | `SYS-ZPF-007`, `ARCH-ZPF-006`, `ARCH-ZPF-007`, `SWC-ZPF-EFUSE`, `SWC-ZPF-FAILOVER`, `MOD-ZPF-005`, `MOD-ZPF-006` | `ZCU-RL`, `ZCU-RR`, `ZCU-FL`, `ZCU-FR`, `ECU-EN-EFUSE`, `ECU-BD-BCM`, `ECU-BD-DCM-RL` | `VLP-005`; `ALG-SDV-002`; ISO 26262-9:2018 Cl. 5.4.9 / Table 1 |
| `REQ-ZPF-FUN-007` | `ATP-ZPF-FUN-007` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-004`, `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC`, `MOD-ZPF-003`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-AD-SF`, `ZCU-FL/FR/RL/RR` | [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html); [802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145); [ISO 21448:2022](https://www.iso.org/standard/77490.html); `VLP-009` |
| `REQ-ZPF-FUN-008` | `ATP-ZPF-FUN-008` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-004`, `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH`, `MOD-ZPF-003`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL/FR`, `ECU-CH-BBW`, `ECU-CH-EPS` | [AUTOSAR R26-11 SecOC](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf); `VLP-012` *(tolerance assumption)* |
| `REQ-ZPF-PERF-001` | `ATP-ZPF-PERF-001` | `STP-ZPF-008`, `ITP-ZPF-001`, `UTP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `SWC-ZPF-EFUSE`, `MOD-ZPF-005`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-EN-EFUSE` | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) *(timings illustrative)* |
| `REQ-ZPF-PERF-002` | `ATP-ZPF-PERF-002` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-008`, `ARCH-ZPF-004`, `SWC-ZPF-TSYNC`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW` | IEEE 802.1AS-2025 / 802.1ASdm-2024 *(switchover and holdover illustrative)* |
| `REQ-ZPF-PERF-003` | `ATP-ZPF-PERF-003` | `STP-ZPF-008`, `ITP-ZPF-006`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG`, `MOD-ZPF-010` | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-SAFE`, `ECU-NW-DIAG` | [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) Annex 5; `VLP-022` *(10 ms assumption)* |
| `REQ-ZPF-PERF-004` | `ATP-ZPF-PERF-004` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `SWC-ZPF-SUP`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-027`; 10 s hold-up *(assumption)* |
| `REQ-ZPF-SAFE-001` | `ATP-ZPF-SAFE-001` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | [ISO 26262-9:2018 Cl. 5.4.9 / Table 1 + Cl. 7 DFA](https://www.iso.org/standard/68391.html); `VLP-008`, `VLP-025` |
| `REQ-ZPF-SAFE-002` | `ATP-ZPF-SAFE-002` | `STP-ZPF-003`, `ITP-ZPF-002`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP`, `MOD-ZPF-009` | `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | ISO 26262-9 Cl. 7 DFI; `HWE-SDV-002`; P0-1 |
| `REQ-ZPF-SAFE-003` | `ATP-ZPF-SAFE-003` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-002` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `SWC-ZPF-MODE`, `MOD-ZPF-001` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` | ISO 26262-9 Cl. 7; `VLP-026`; `NFR-SDV-003` |
| `REQ-ZPF-SAFE-004` | `ATP-ZPF-SAFE-004` | `STP-ZPF-001`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `SWC-ZPF-MODE`, `MOD-ZPF-004` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-SY-EDR`, `HPC-CENTRAL` | `VLP-004`; `SYS1-SDV-001`; ISO 26262-6 E2E |
| `REQ-ZPF-SAFE-005` | `ATP-ZPF-SAFE-005` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004`, `UTP-ZPF-005` | `SYS-ZPF-007`, `ARCH-ZPF-006`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER`, `MOD-ZPF-005`, `MOD-ZPF-006`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-005`, `VLP-006`; `ALG-SDV-002` |
| `REQ-ZPF-SAFE-006` | `ATP-ZPF-SAFE-006` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `ARCH-ZPF-007`, `SWC-ZPF-SUP`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW`, `ECU-CH-ESC`, `ECU-PT-VCU` | ISO 26262-9 Cl. 7; `VLP-027`; `SF-SDV-003`, `SF-SDV-004` |
| `REQ-ZPF-SEC-001` | `ATP-ZPF-SEC-001` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-EN-EFUSE`, `ZCU-FL/FR`, `ECU-NW-FW` | AUTOSAR CP/AP R26-11 SecOC/E2E; UN R155 [2025/5] Annex 5 |
| `REQ-ZPF-SEC-002` | `ATP-ZPF-SEC-002` | `STP-ZPF-005`, `ITP-ZPF-004`, `ITP-ZPF-006`, `UTP-ZPF-006` | `SYS-ZPF-004`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-AD-SF`, `ECU-SY-SEC` | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) |
| `REQ-ZPF-SEC-003` | `ATP-ZPF-SEC-003` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH`, `MOD-ZPF-008`, `MOD-ZPF-009` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL/FR` | AUTOSAR R26-11 SecOC AEAD/nonce; `VLP-012`, `VLP-013` |
| `REQ-ZPF-SEC-004` | `ATP-ZPF-SEC-004` | `STP-ZPF-008`, `ITP-ZPF-006`, `UTP-ZPF-008` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG`, `MOD-ZPF-010` | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-NW-DIAG`, `ECU-SY-SAFE` | UN R155 [2025/5] Annex 5; `VLP-021`, `VLP-022` |
| `REQ-ZPF-DIAG-001` | `ATP-ZPF-DIAG-001` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) `0x22`; [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); SOVD R26-11 |
| `REQ-ZPF-DIAG-002` | `ATP-ZPF-DIAG-002` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-VHM` | ISO 14229-1:2026 `0x19`; `VLP-028`; P2-3 |
| `REQ-ZPF-DIAG-003` | `ATP-ZPF-DIAG-003` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-EN-EFUSE`, `ECU-SY-SAFE` | ISO 14229-1:2026 `0x27` + `0x29`; `VLP-020` |
| `REQ-ZPF-DIAG-004` | `ATP-ZPF-DIAG-004` | `STP-ZPF-007`, `ITP-ZPF-007`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-EN-EFUSE`, `ECU-SY-DCM` | ISO 13400-2:2025 (TLS/firewall optional); `0xE0` secured routing activation |
| `REQ-ZPF-CFG-001` | `ATP-ZPF-CFG-001` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | `VLP-028`; AUTOSAR R26-11 *(signed manifest assumption)* |
| `REQ-ZPF-CFG-002` | `ATP-ZPF-CFG-002` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-006` | `SYS-ZPF-004`, `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-010`, `MOD-ZPF-007` | `ECU-EN-EFUSE`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-TSYNC` (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`) | IEEE 802.1AS-2025; LV 124 *(variant allocation assumption)* |
| `REQ-ZPF-CFG-003` | `ATP-ZPF-CFG-003` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `HPC-CENTRAL`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | ISO 26262-9 Cl. 7; ASPICE 4.1 *(calibration assumption)* |
| `REQ-ZPF-CFG-004` | `ATP-ZPF-CFG-004` | `STP-ZPF-007`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `MOD-ZPF-010` | `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-OTA`, `HPC-CENTRAL` | `VLP-028`; UN R156 01 calibration applicability *(assumption)* |
| `REQ-ZPF-IF-001` | `ATP-ZPF-IF-001` | `STP-ZPF-008`, `ITP-ZPF-001`, `UTP-ZPF-001` | `SYS-ZPF-006`, `ARCH-ZPF-005`, `ARCH-ZPF-006`, `SWC-ZPF-MODE`, `SWC-ZPF-EFUSE`, `MOD-ZPF-004` | `ECU-EN-PWR`, `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR`, `ECU-EN-EFUSE` | AUTOSAR R26-11 SOME/IP + S2S; [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) |
| `REQ-ZPF-IF-002` | `ATP-ZPF-IF-002` | `STP-ZPF-004`, `ITP-ZPF-003`, `UTP-ZPF-004` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW` | AUTOSAR CP R26-11 E2E Library; `VLP-006` *(debounce illustrative)* |
| `REQ-ZPF-IF-003` | `ATP-ZPF-IF-003` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006` | `SYS-ZPF-008`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC`, `MOD-ZPF-007` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-BGW`, `ZCU-FL/FR/RL/RR` | IEEE 802.1AS-2025; IEEE 802.1ASdm-2024; AUTOSAR StbM |
| `REQ-ZPF-IF-004` | `ATP-ZPF-IF-004` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH`, `MOD-ZPF-008` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ZCU-FL/FR`, `ECU-CH-BBW`, `ECU-CH-EPS` | AUTOSAR R26-11 SecOC/E2E; ISO 11898-1:2024 |
| `REQ-ZPF-ENV-001` | `ATP-ZPF-ENV-001` | `STP-ZPF-002`, `ITP-ZPF-002`, `UTP-ZPF-003` | `SYS-ZPF-002`, `ARCH-ZPF-003`, `SWC-ZPF-EFUSE`, `MOD-ZPF-005` | `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-DCDC`, `ZCU-FL/FR/RL/RR` | [LV 124 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) |
| `REQ-ZPF-ENV-002` | `ATP-ZPF-ENV-002` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-008` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP`, `MOD-ZPF-009` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` | ISO 26262-9 Cl. 7 DFI; `VLP-025`; P0-1 |
| `REQ-ZPF-ENV-003` | `ATP-ZPF-ENV-003` | `STP-ZPF-008`, `ITP-ZPF-008`, `UTP-ZPF-008` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `ARCH-ZPF-004`, `SWC-ZPF-EFUSE`, `MOD-ZPF-010` | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-TSYNC` | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj); CISPR 25 / ISO 11452; ISO 16750-4 |
| `REQ-ZPF-ENV-004` | `ATP-ZPF-ENV-004` | `STP-ZPF-003`, `STP-ZPF-008`, `ITP-ZPF-002`, `UTP-ZPF-008` | `SYS-ZPF-003`, `SYS-ZPF-010`, `ARCH-ZPF-002`, `SWC-ZPF-SUP`, `MOD-ZPF-006` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-PT-HV-JB`, `ZCU-FL/FR/RL/RR` | LV 124 E-19 *(parked current)*; 10 s hold-up *(assumption)*; P0-1/P0-5 |

---

## 2. Backward Traceability (`ATP` / `STP` / `ITP` / `UTP` -> `REQ` -> `SYS` / `HWE` / `SWC` -> Canonical ECU ID)

### 2.1 Acceptance Criteria -> Requirements (38 rows)

| ATP ID | Upstream REQ ID(s) | SYS / HWE(ARCH) / SWC | Canonical ECU ID(s) |
|---|---|---|---|
| `ATP-ZPF-FUN-001` | `REQ-ZPF-FUN-001` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `SWC-ZPF-MODE` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE` |
| `ATP-ZPF-FUN-002` | `REQ-ZPF-FUN-002` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `SWC-ZPF-MODE` | `ECU-EN-PWR`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-FUN-003` | `REQ-ZPF-FUN-003` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `SWC-ZPF-MODE` | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-FUN-004` | `REQ-ZPF-FUN-004` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `SWC-ZPF-EFUSE` | `ECU-EN-EFUSE`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-FUN-005` | `REQ-ZPF-FUN-005` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-FUN-006` | `REQ-ZPF-FUN-006` | `SYS-ZPF-007`, `ARCH-ZPF-006`, `SWC-ZPF-EFUSE`, `SWC-ZPF-FAILOVER` | `ZCU-RL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-BD-BCM` |
| `ATP-ZPF-FUN-007` | `REQ-ZPF-FUN-007` | `SYS-ZPF-004`, `ARCH-ZPF-004`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC` | `ECU-NW-TSYNC`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW` |
| `ATP-ZPF-FUN-008` | `REQ-ZPF-FUN-008` | `SYS-ZPF-004`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ZCU-FL/FR` |
| `ATP-ZPF-PERF-001` | `REQ-ZPF-PERF-001` | `SYS-ZPF-006`, `ARCH-ZPF-003`, `SWC-ZPF-EFUSE` | `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-PERF-002` | `REQ-ZPF-PERF-002` | `SYS-ZPF-008`, `ARCH-ZPF-004`, `SWC-ZPF-TSYNC` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW` |
| `ATP-ZPF-PERF-003` | `REQ-ZPF-PERF-003` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-DIAG` | `ECU-NW-FW`, `ECU-SY-SAFE`, `ECU-SY-SEC` |
| `ATP-ZPF-PERF-004` | `REQ-ZPF-PERF-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `SWC-ZPF-SUP` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW-RED` |
| `ATP-ZPF-SAFE-001` | `REQ-ZPF-SAFE-001` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-CH-EPS`, `ECU-PT-HV-JB` |
| `ATP-ZPF-SAFE-002` | `REQ-ZPF-SAFE-002` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP` | `ECU-EN-EFUSE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` |
| `ATP-ZPF-SAFE-003` | `REQ-ZPF-SAFE-003` | `SYS-ZPF-002`, `ARCH-ZPF-002`, `SWC-ZPF-MODE` | `ECU-EN-IBS`, `ECU-EN-DCDC`, `ECU-SY-SAFE` |
| `ATP-ZPF-SAFE-004` | `REQ-ZPF-SAFE-004` | `SYS-ZPF-001`, `ARCH-ZPF-005`, `SWC-ZPF-MODE` | `ZCU-FL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-SY-EDR` |
| `ATP-ZPF-SAFE-005` | `REQ-ZPF-SAFE-005` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW` |
| `ATP-ZPF-SAFE-006` | `REQ-ZPF-SAFE-006` | `SYS-ZPF-010`, `ARCH-ZPF-007`, `SWC-ZPF-SUP` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`, `ECU-CH-ESC`, `ECU-PT-VCU` |
| `ATP-ZPF-SEC-001` | `REQ-ZPF-SEC-001` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL/FR` |
| `ATP-ZPF-SEC-002` | `REQ-ZPF-SEC-002` | `SYS-ZPF-004`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-AD-SF` |
| `ATP-ZPF-SEC-003` | `REQ-ZPF-SEC-003` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ZCU-FL/FR` |
| `ATP-ZPF-SEC-004` | `REQ-ZPF-SEC-004` | `SYS-ZPF-009`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-NW-FW`, `ECU-SY-SAFE`, `ECU-NW-DIAG` |
| `ATP-ZPF-DIAG-001` | `REQ-ZPF-DIAG-001` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-EN-EFUSE` |
| `ATP-ZPF-DIAG-002` | `REQ-ZPF-DIAG-002` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-DCM` |
| `ATP-ZPF-DIAG-003` | `REQ-ZPF-DIAG-003` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-SY-SAFE` |
| `ATP-ZPF-DIAG-004` | `REQ-ZPF-DIAG-004` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-DCM` |
| `ATP-ZPF-CFG-001` | `REQ-ZPF-CFG-001` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `HPC-CENTRAL`, `ECU-EN-EFUSE`, `ECU-NW-TSYNC` |
| `ATP-ZPF-CFG-002` | `REQ-ZPF-CFG-002` | `SYS-ZPF-004`, `ARCH-ZPF-004`, `SWC-ZPF-TSYNC` | `ECU-EN-EFUSE`, `HPC-ADAS`, `HPC-COCKPIT` |
| `ATP-ZPF-CFG-003` | `REQ-ZPF-CFG-003` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `HPC-CENTRAL`, `ECU-EN-EFUSE`, `ECU-SY-SAFE` |
| `ATP-ZPF-CFG-004` | `REQ-ZPF-CFG-004` | `SYS-ZPF-005`, `ARCH-ZPF-010`, `SWC-ZPF-DIAG` | `ECU-EN-EFUSE`, `ECU-NW-TSYNC`, `ECU-SY-OTA` |
| `ATP-ZPF-IF-001` | `REQ-ZPF-IF-001` | `SYS-ZPF-006`, `ARCH-ZPF-005`, `SWC-ZPF-MODE` | `ECU-EN-PWR`, `ECU-NW-CGW`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-IF-002` | `REQ-ZPF-IF-002` | `SYS-ZPF-007`, `ARCH-ZPF-007`, `SWC-ZPF-FAILOVER` | `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-IF-003` | `REQ-ZPF-IF-003` | `SYS-ZPF-008`, `ARCH-ZPF-008`, `SWC-ZPF-TSYNC` | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-IF-004` | `REQ-ZPF-IF-004` | `SYS-ZPF-009`, `ARCH-ZPF-009`, `SWC-ZPF-FRESH` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ZCU-FL/FR` |
| `ATP-ZPF-ENV-001` | `REQ-ZPF-ENV-001` | `SYS-ZPF-002`, `ARCH-ZPF-003`, `SWC-ZPF-EFUSE` | `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ZCU-FL/FR/RL/RR` |
| `ATP-ZPF-ENV-002` | `REQ-ZPF-ENV-002` | `SYS-ZPF-003`, `ARCH-ZPF-001`, `SWC-ZPF-SUP` | `ECU-SY-SAFE`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB` |
| `ATP-ZPF-ENV-003` | `REQ-ZPF-ENV-003` | `SYS-ZPF-006`, `ARCH-ZPF-004`, `SWC-ZPF-EFUSE` | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` |
| `ATP-ZPF-ENV-004` | `REQ-ZPF-ENV-004` | `SYS-ZPF-010`, `ARCH-ZPF-002`, `SWC-ZPF-SUP` | `ECU-SY-SAFE`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-PT-HV-JB` |

### 2.2 STP / ITP / UTP -> Requirements (24 rows)

| Test ID | Level | Upstream REQ ID(s) | Paired ATP ID(s) | Work Product |
|---|---|---|---|---|
| `STP-ZPF-001` | System | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` | `ATP-ZPF-FUN-001`, `ATP-ZPF-FUN-002`, `ATP-ZPF-SAFE-004` | `SYS-ZPF-001`, `SYS-ZPF-006` |
| `STP-ZPF-002` | System | `REQ-ZPF-FUN-003`, `REQ-ZPF-FUN-004`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-001` | `ATP-ZPF-FUN-003`, `ATP-ZPF-FUN-004`, `ATP-ZPF-SAFE-003`, `ATP-ZPF-ENV-001` | `SYS-ZPF-002`, `SYS-ZPF-006` |
| `STP-ZPF-003` | System | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-ENV-002`, `REQ-ZPF-ENV-004`, `REQ-ZPF-PERF-004` | `ATP-ZPF-SAFE-001`, `ATP-ZPF-SAFE-002`, `ATP-ZPF-SAFE-006`, `ATP-ZPF-ENV-002`, `ATP-ZPF-ENV-004`, `ATP-ZPF-PERF-004` | `SYS-ZPF-003`, `SYS-ZPF-010` |
| `STP-ZPF-004` | System | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-IF-002` | `ATP-ZPF-FUN-005`, `ATP-ZPF-FUN-006`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-IF-002` | `SYS-ZPF-007` |
| `STP-ZPF-005` | System | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-SEC-002`, `REQ-ZPF-IF-003` | `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002`, `ATP-ZPF-SEC-002`, `ATP-ZPF-IF-003` | `SYS-ZPF-004`, `SYS-ZPF-008` |
| `STP-ZPF-006` | System | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` | `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `SYS-ZPF-004`, `SYS-ZPF-009` |
| `STP-ZPF-007` | System | `REQ-ZPF-DIAG-001`, `REQ-ZPF-DIAG-002`, `REQ-ZPF-DIAG-003`, `REQ-ZPF-DIAG-004`, `REQ-ZPF-CFG-001`..`004` | `ATP-ZPF-DIAG-001`..`004`, `ATP-ZPF-CFG-001`..`004` | `SYS-ZPF-005` |
| `STP-ZPF-008` | System | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `REQ-ZPF-SEC-004`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004`, `REQ-ZPF-IF-001` | `ATP-ZPF-PERF-001`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-004`, `ATP-ZPF-ENV-003`, `ATP-ZPF-ENV-004`, `ATP-ZPF-IF-001` | `SYS-ZPF-001`..`SYS-ZPF-010` |
| `ITP-ZPF-001` | Integration | `REQ-ZPF-IF-001`, `REQ-ZPF-PERF-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` | `ATP-ZPF-IF-001`, `ATP-ZPF-PERF-001`, `ATP-ZPF-FUN-002`, `ATP-ZPF-SAFE-004` | `ARCH-ZPF-005`, `ARCH-ZPF-006` |
| `ITP-ZPF-002` | Integration | `REQ-ZPF-FUN-003`, `REQ-ZPF-FUN-004`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-004` | `ATP-ZPF-FUN-003`, `ATP-ZPF-FUN-004`, `ATP-ZPF-SAFE-003`, `ATP-ZPF-ENV-001`, `ATP-ZPF-ENV-004` | `ARCH-ZPF-002`, `ARCH-ZPF-003` |
| `ITP-ZPF-003` | Integration | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-ENV-002`, `REQ-ZPF-PERF-004` | `ATP-ZPF-FUN-005`, `ATP-ZPF-FUN-006`, `ATP-ZPF-SAFE-001`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-SAFE-006`, `ATP-ZPF-ENV-002`, `ATP-ZPF-PERF-004` | `ARCH-ZPF-007` |
| `ITP-ZPF-004` | Integration | `REQ-ZPF-IF-003`, `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-SEC-002` | `ATP-ZPF-IF-003`, `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002`, `ATP-ZPF-SEC-002` | `ARCH-ZPF-004`, `ARCH-ZPF-008` |
| `ITP-ZPF-005` | Integration | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` | `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `ARCH-ZPF-009` |
| `ITP-ZPF-006` | Integration | `REQ-ZPF-SEC-004`, `REQ-ZPF-PERF-003`, `REQ-ZPF-SEC-002` | `ATP-ZPF-SEC-004`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-002` | `ARCH-ZPF-009`, `ARCH-ZPF-010` |
| `ITP-ZPF-007` | Integration | `REQ-ZPF-DIAG-001`..`004` | `ATP-ZPF-DIAG-001`..`004` | `ARCH-ZPF-010` |
| `ITP-ZPF-008` | Integration | `REQ-ZPF-CFG-001`..`004`, `REQ-ZPF-ENV-003` | `ATP-ZPF-CFG-001`..`004`, `ATP-ZPF-ENV-003` | `ARCH-ZPF-010` |
| `UTP-ZPF-001` | Unit | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004`, `REQ-ZPF-IF-001` | `ATP-ZPF-FUN-001`, `ATP-ZPF-FUN-002`, `ATP-ZPF-SAFE-004`, `ATP-ZPF-IF-001` | `MOD-ZPF-001`, `MOD-ZPF-004` |
| `UTP-ZPF-002` | Unit | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003` | `ATP-ZPF-FUN-003`, `ATP-ZPF-SAFE-003` | `MOD-ZPF-001`, `MOD-ZPF-004`, `MOD-ZPF-009` |
| `UTP-ZPF-003` | Unit | `REQ-ZPF-FUN-004`, `REQ-ZPF-PERF-001`, `REQ-ZPF-ENV-001` | `ATP-ZPF-FUN-004`, `ATP-ZPF-PERF-001`, `ATP-ZPF-ENV-001` | `MOD-ZPF-005`, `MOD-ZPF-009` |
| `UTP-ZPF-004` | Unit | `REQ-ZPF-FUN-005`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-IF-002`, `REQ-ZPF-PERF-004` | `ATP-ZPF-FUN-005`, `ATP-ZPF-SAFE-005`, `ATP-ZPF-SAFE-006`, `ATP-ZPF-IF-002`, `ATP-ZPF-PERF-004` | `MOD-ZPF-006`, `MOD-ZPF-009` |
| `UTP-ZPF-005` | Unit | `REQ-ZPF-FUN-006`, `REQ-ZPF-SEC-001` | `ATP-ZPF-FUN-006`, `ATP-ZPF-SEC-001` | `MOD-ZPF-005`, `MOD-ZPF-006` |
| `UTP-ZPF-006` | Unit | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-SEC-002`, `REQ-ZPF-IF-003`, `REQ-ZPF-CFG-002` | `ATP-ZPF-FUN-007`, `ATP-ZPF-PERF-002`, `ATP-ZPF-SEC-002`, `ATP-ZPF-IF-003`, `ATP-ZPF-CFG-002` | `MOD-ZPF-007` |
| `UTP-ZPF-007` | Unit | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` | `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-001`, `ATP-ZPF-SEC-003`, `ATP-ZPF-IF-004` | `MOD-ZPF-008`, `MOD-ZPF-009` |
| `UTP-ZPF-008` | Unit | `REQ-ZPF-PERF-001`, `REQ-ZPF-PERF-003`, `REQ-ZPF-SEC-004`, `REQ-ZPF-DIAG-001`..`004`, `REQ-ZPF-CFG-001`, `REQ-ZPF-CFG-003`, `REQ-ZPF-CFG-004`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004` | `ATP-ZPF-PERF-001`, `ATP-ZPF-PERF-003`, `ATP-ZPF-SEC-004`, `ATP-ZPF-DIAG-001`..`004`, `ATP-ZPF-CFG-001`, `ATP-ZPF-CFG-003`, `ATP-ZPF-CFG-004`, `ATP-ZPF-ENV-003`, `ATP-ZPF-ENV-004` | `MOD-ZPF-009`, `MOD-ZPF-010` |

---

## 3. Hazard-to-Requirement-to-Verification Cross-Link

| Hazard ID | Audit Anchor | Requirements | Verification | Safe State |
|---|---|---|---|---|
| `HAZ-ZPF-001` | `VLP-008`, `VLP-025`, P0-1 | `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-001`, `REQ-ZPF-ENV-002` | `STP-ZPF-003`, `UTP-ZPF-008`, `ATP-ZPF-SAFE-001`, `ATP-ZPF-SAFE-002` | Independent ASIL-D channel active; no decomposition credit without DFA |
| `HAZ-ZPF-002` | `VLP-026`, SPOF P0 | `REQ-ZPF-FUN-003`, `REQ-ZPF-SAFE-003`, `REQ-ZPF-ENV-003`, `REQ-ZPF-ENV-004` | `STP-ZPF-002`, `ITP-ZPF-002`, `ATP-ZPF-ENV-004` | `PWR-LV-CRITICAL` and 10 s hold-up *(assumption)*; `SAFE_STOP` |
| `HAZ-ZPF-003` | `VLP-004`, `VLP-003` | `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004` | `STP-ZPF-001`, `UTP-ZPF-001`, `ATP-ZPF-SAFE-004` | Rails de-energised; hold `BOOT_VEHICLE`; EDR latch |
| `HAZ-ZPF-004` | `VLP-005`, `VLP-006` | `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-IF-002`, `REQ-ZPF-SAFE-005` | `STP-ZPF-004`, `ITP-ZPF-003`, `ATP-ZPF-FUN-005`, `ATP-ZPF-FUN-006` | `DEGRADED_ZONE`; corner comfort off; no ASIL-D reassignment |
| `HAZ-ZPF-005` | `VLP-027`, SPOF P0 | `REQ-ZPF-SAFE-006`, `REQ-ZPF-PERF-004`, `REQ-ZPF-ENV-004` | `STP-ZPF-003`, `ITP-ZPF-003`, `UTP-ZPF-004`, `ATP-ZPF-SAFE-006` | Actuator-side fail-safe on supervisor silence |
| `HAZ-ZPF-006` | `VLP-009`, P0-2 | `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003`, `REQ-ZPF-SEC-002` | `STP-ZPF-005`, `ITP-ZPF-004`, `UTP-ZPF-006`, `ATP-ZPF-FUN-007` | `DEGRADED_TIME` / `MRM`; invalid-time fusion frames rejected |
| `HAZ-ZPF-007` | `VLP-012`, P0-3 | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` | `STP-ZPF-006`, `ITP-ZPF-005`, `UTP-ZPF-007`, `ATP-ZPF-FUN-008` | Reject-on-expiry to last safe state; authenticated resync required |
| `HAZ-ZPF-008` | `VLP-022`, P0-3 | `REQ-ZPF-SEC-004`, `REQ-ZPF-PERF-003`, `REQ-ZPF-DIAG-004` | `STP-ZPF-008`, `ITP-ZPF-006`, `UTP-ZPF-008`, `ATP-ZPF-PERF-003` | Fail-closed boundary; isolated safety-plane queues |

---

## 4. Bidirectional Completeness Ledger

| Check | Count | Result |
|---|---|---|
| `REQ-ZPF-*` defined in [specification.md](specification.md) §5 | 38 | All 8 requirement types covered (FUN 8, PERF 4, SAFE 6, SEC 4, DIAG 4, CFG 4, IF 4, ENV 4) |
| `ATP-ZPF-*` 1:1 paired in §6 and Section 2.1 | 38 | Exact 1:1 pairing, no orphans |
| `STP-ZPF-*` / `ITP-ZPF-*` / `UTP-ZPF-*` | 8 / 8 / 8 | Every verification ID resolves to REQ and ATP in Section 2.2 |
| `SYS-ZPF-*` / `ARCH-ZPF-*` / `MOD-ZPF-*` | 10 / 10 / 10 | All referenced by forward and backward rows |
| `SWC-ZPF-*` | 7 | All seven named in [design.md](design.md) §2 and Section 1 |
| `HAZ-ZPF-*` | 8 | All mapped to audit anchors, requirements and safe states in Section 3 |
| Primary canonical entries | 12 | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-BD-BCM`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-FW` |

---

## Reality Cross-Check

- All 38 `REQ-ZPF-*` rows appear in both forward (Section 1) and backward (Section 2.1) directions; all 24 `STP`/`ITP`/`UTP` rows resolve to upstream requirements and paired `ATP` rows in Section 2.2.
- No `**Implements**:` directive in [plan.md](plan.md) or [tasks.md](tasks.md) targets an ID absent from this matrix; all canonical IDs resolve to [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).
- Primary-source URLs are limited to public standards, regulations and repository documents actually retrieved or cited in the 2026-12-26 evidence corpus; no local-only tooling paths are linked.
- Every unsourced numeric threshold, including the **10 s safety supply hold-up**, is marked *(illustrative)* or *(assumption)* pending OEM calibration.

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [design.md](design.md), [level-chain.md](level-chain.md), accessed 2026-12-26.
2. [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md), accessed 2026-12-26.
3. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26.
4. [LV 124:2013 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26.
