<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-FUN-007, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-PERF-005, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004 -->

# Bidirectional Traceability Matrix: HV Battery Thermal-Runaway Feature

**Branch**: `research/domain-ecu-vmodel-deep-research` | **Date**: 2026-12-26  
**Status**: Approved  
**Scope**: 39 `REQ-HV-*`, 39 `ATP-HV-*`, 12 `STP-HV-*`, 6 `ITP-HV-*`, 12 `UTP-HV-*`, 14 `HAZ-HV-*`, 5 `SYS-HV-*`, 3 `ARCH-HV-HW-*`, 2 `ARCH-HV-SW-*`, 2 `ARCH-HV-*`, 6 `MOD-HV-*`.  
**Spec**: [specification.md](./specification.md) · **Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md) · **Design**: [design.md](./design.md) · **Level chain**: [level-chain.md](./level-chain.md)

Canonical ECU IDs follow the [153-ID Master Catalogue](../../../../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md). All numeric DTC/DID identifiers are symbolic placeholders *(illustrative)*.

---

## 1. Direction Convention

- **Forward:** `REQ-HV-*` → acceptance (`ATP-HV-*`), system/integration/unit test (`STP-*`/`ITP-*`/`UTP-*`) → work product (`SYS-*`/`ARCH-*`/`MOD-*`) → canonical ECU ID → research / standard source (Section 2).
- **Backward:** test and work-product IDs → the `REQ-HV-*` they verify (Section 3); canonical ECU ID → the `REQ-HV-*` allocated to it (Section 4); hazard `HAZ-HV-*` → mitigating requirements (Section 5).
- Every one of the 39 `REQ-HV-*` appears in Section 2 (forward) and in Section 3 (backward via its paired `ATP-HV-*`, plus `STP`/`ITP`/`UTP` coverage).

---

## 2. Forward Trace: REQ → ATP / STP / ITP / UTP → Work Product → ECU → Source

| REQ-HV | ATP-HV | STP / ITP / UTP | SYS / HWE / SWC work product | Canonical ECU ID | Research / standard source (accessed 2026-12-26) |
|---|---|---|---|---|---|
| `REQ-HV-FUN-001` | `ATP-HV-FUN-001` | `STP-HV-001`, `ITP-HV-001`, `UTP-HV-001-A` | `SYS-HV-001`, `ARCH-HV-SW-001`, `MOD-HV-001` / `SWC-HV-PRECURSOR` | `ECU-PT-BMS`, `ECU-PT-CMU` | UN R100 6.15.1.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng); [D1 domain](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md) |
| `REQ-HV-FUN-002` | `ATP-HV-FUN-002` | `STP-HV-001`, `ITP-HV-001`, `UTP-HV-001-A`, `UTP-HV-001-B` | `SYS-HV-001`, `ARCH-HV-SW-001`, `MOD-HV-001` / `SWC-HV-PRECURSOR` | `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-EN-BTHERM` | UN R100 6.15.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng); [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-FUN-003` | `ATP-HV-FUN-003` | `STP-HV-002`, `ITP-HV-001`, `UTP-HV-001-B` | `SYS-HV-002`, `ARCH-HV-HW-002`, `MOD-HV-001` / `SWC-HV-PRECURSOR` | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | ISO 6469-3:2021 6.3.2.2 [ISO](https://www.iso.org/standard/81746.html); UN R100 6.15.1.1 |
| `REQ-HV-FUN-004` | `ATP-HV-FUN-004` | `STP-HV-003`, `ITP-HV-001`, `UTP-HV-002-A` | `SYS-HV-003`, `ARCH-HV-001`, `MOD-HV-002` / `SWC-HV-DERATE` | `ECU-PT-BMS`, `ECU-PT-VCU`, `ECU-PT-MCU`, `ZCU-FL/FR/RL/RR` | ISO 26262-4:2018 [package](https://www.iso.org/publication/PUB200262.html); [D1 domain](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md) |
| `REQ-HV-FUN-005` | `ATP-HV-FUN-005` | `STP-HV-003`, `ITP-HV-001`, `UTP-HV-002-B`, `UTP-HV-005-A` | `SYS-HV-003`, `ARCH-HV-001`, `MOD-HV-002`, `MOD-HV-005` / `SWC-HV-BRAKE-FILL` | `ECU-CH-BBW`, `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-EN-TSUP` | [D6 web evidence §2.5](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); UN R13-H / ECE 13H brake-blend literature |
| `REQ-HV-FUN-006` | `ATP-HV-FUN-006` | `STP-HV-003`, `ITP-HV-002`, `UTP-HV-004-A` | `SYS-HV-003`, `ARCH-HV-001`, `MOD-HV-004` / `SWC-HV-THM-ARB` | `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-CTHERM`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ZCU-FL/FR/RR` | [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955) |
| `REQ-HV-FUN-007` | `ATP-HV-FUN-007` | `STP-HV-HWE-001`, `ITP-HV-001`, `ITP-HV-005`, `UTP-HV-003-A`, `UTP-HV-003-B` | `SYS-HV-003`, `ARCH-HV-HW-001`, `MOD-HV-003` / `SWC-HV-CONTACTOR-SEQ` | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-SY-SAFE` | ISO 6469-3:2021 6.3.4 [clause text](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021); ISO 26262-9:2018 Table 1 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) |
| `REQ-HV-PERF-001` | `ATP-HV-PERF-001` | `STP-HV-004`, `ITP-HV-001`, `UTP-HV-002-A` | `SYS-HV-004`, `MOD-HV-002` / `SWC-HV-DERATE` | `ECU-PT-BMS`, `ECU-PT-MCU`, `ZCU-FL/FR/RL/RR` | [D6 domain §3.2](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md); OEM HARA FTTI *(illustrative)* |
| `REQ-HV-PERF-002` | `ATP-HV-PERF-002` | `STP-HV-004`, `STP-HV-HWE-001`, `ITP-HV-003`, `UTP-HV-003-A` | `SYS-HV-004`, `ARCH-HV-HW-001`, `MOD-HV-003` | `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `HPC-CENTRAL` | G1/G4 placement gates [protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); ISO 26262-9 5.4.3 |
| `REQ-HV-PERF-003` | `ATP-HV-PERF-003` | `STP-HV-001`, `STP-HV-002`, `ITP-HV-002`, `UTP-HV-001-B` | `SYS-HV-002`, `SYS-HV-004`, `ARCH-HV-002` | `ECU-PT-BMS`, `HPC-CENTRAL`, `ZCU-FL/FR/RL/RR`, `ECU-IF-IC` | UN R100 05 series 6.15.1, 6.15.3.4, 5.2.3 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) |
| `REQ-HV-PERF-004` | `ATP-HV-PERF-004` | `STP-HV-004`, `STP-HV-HWE-002`, `ITP-HV-001`, `ITP-HV-005`, `UTP-HV-003-B` | `SYS-HV-004`, `ARCH-HV-HW-002`, `MOD-HV-003` | `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC` | ISO 6469-3:2021 6.3.4 [ISO](https://www.iso.org/standard/81746.html); 5τ precharge [design note](https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf) |
| `REQ-HV-PERF-005` | `ATP-HV-PERF-005` | `STP-HV-004`, `ITP-HV-006`, `UTP-HV-006-A` | `SYS-HV-004`, `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-NW-DIAG`, `ECU-PT-BMS` | ISO 14229-2 P2 / P2* timing; ISO 14229-1:2020 [ISO](https://www.iso.org/standard/72439.html) |
| `REQ-HV-SAF-001` | `ATP-HV-SAF-001` | `STP-HV-002`, `ITP-HV-001`, `UTP-HV-003-C` | `SYS-HV-002`, `ARCH-HV-HW-001`, `MOD-HV-003` | `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-SY-SAFE` | ISO 26262-3:2018 [package](https://www.iso.org/publication/PUB200262.html); ISO 6469-3; UN R100 6.15 |
| `REQ-HV-SAF-002` | `ATP-HV-SAF-002` | `STP-HV-002`, `STP-HV-HWE-001`, `ITP-HV-003`, `UTP-HV-003-C` | `SYS-HV-003`, `ARCH-HV-HW-001`, `MOD-HV-003` | `ECU-PT-BMS`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | ISO 26262-9:2018 clause 5.4.3, 5.4.5, 5.4.9 Table 1 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) |
| `REQ-HV-SAF-003` | `ATP-HV-SAF-003` | `STP-HV-HWE-001`, `STP-HV-003`, `ITP-HV-003`, `UTP-HV-003-A` | `SYS-HV-003`, `ARCH-HV-HW-001`, `MOD-HV-003` | `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-EN-DCDC` | G1/G4 placement [protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md); [D6 web evidence §2.3](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-SAF-004` | `ATP-HV-SAF-004` | `STP-HV-002`, `ITP-HV-001`, `UTP-HV-005-A` | `SYS-HV-002`, `ARCH-HV-SW-001`, `MOD-HV-005` / `SWC-HV-BRAKE-FILL` | `ECU-CH-BBW`, `ECU-PT-MCU`, `ECU-EN-TSUP` | [D6 web evidence §2.5](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); UN R13-H blend |
| `REQ-HV-SAF-005` | `ATP-HV-SAF-005` | `STP-HV-001`, `STP-HV-SWE1-001`, `ITP-HV-002`, `UTP-HV-001-B` | `SYS-HV-002`, `ARCH-HV-SW-001`, `MOD-HV-001` | `ECU-PT-BMS`, `HPC-CENTRAL`, `ECU-IF-IC`, `ZCU-FL/FR/RL/RR` | UN R100 05 series 5.2.3, 6.15.1.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) |
| `REQ-HV-SAF-006` | `ATP-HV-SAF-006` | `STP-HV-003`, `ITP-HV-002`, `ITP-HV-003`, `UTP-HV-003-C` | `SYS-HV-003`, `ARCH-HV-002`, `MOD-HV-003` | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-PT-BMS` | [D7 domain §5](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md); G1/G4 |
| `REQ-HV-SEC-001` | `ATP-HV-SEC-001` | `STP-HV-005`, `ITP-HV-002`, `UTP-HV-002-B` | `SYS-HV-005`, `ARCH-HV-002`, `MOD-HV-002` | `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-CH-BBW`, `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL` | ISO/SAE 21434:2021 [ISO](https://www.iso.org/standard/70918.html); [D7 domain §3.4](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) |
| `REQ-HV-SEC-002` | `ATP-HV-SEC-002` | `STP-HV-005`, `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-A` | `SYS-HV-005`, `ARCH-HV-SW-002`, `MOD-HV-006` / `SWC-HV-DIAG-AUTH` | `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-NW-DIAG`, `ECU-PT-BMS` | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`, `SWS_Dcm_01522`, `SWS_Dcm_01560` [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); ISO 14229-1:2020 |
| `REQ-HV-SEC-003` | `ATP-HV-SEC-003` | `STP-HV-005`, `ITP-HV-002`, `ITP-HV-006`, `UTP-HV-006-B` | `SYS-HV-005`, `ARCH-HV-002`, `MOD-HV-006` | `ECU-EN-ISO15118`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-PT-BMS` | ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf); CharIN TLS guide [PDF](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) |
| `REQ-HV-SEC-004` | `ATP-HV-SEC-004` | `STP-HV-005`, `ITP-HV-006`, `UTP-HV-006-B` | `SYS-HV-005`, `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-SAFE`, `ECU-PT-BMS`, `ECU-SY-EDR`, `ECU-SY-DCM` | UN R155 CSMS; [D8 domain §3.4](../../../../book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) |
| `REQ-HV-DIA-001` | `ATP-HV-DIA-001` | `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-A` | `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-DCM`, `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-PT-BMS` | ISO 14229-1:2020 [ISO](https://www.iso.org/standard/72439.html); [D8 domain](../../../../book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) |
| `REQ-HV-DIA-002` | `ATP-HV-DIA-002` | `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-A` | `ARCH-HV-SW-002`, `MOD-HV-001`, `MOD-HV-003` | `ECU-SY-DEM`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | AUTOSAR CP R24-11 Dem; UN R100 6.15.1.1 documentation duty |
| `REQ-HV-DIA-003` | `ATP-HV-DIA-003` | `STP-HV-SWE1-002`, `ITP-HV-001`, `ITP-HV-006`, `UTP-HV-006-B` | `ARCH-HV-001`, `MOD-HV-006` | `ECU-SY-DEM`, `ECU-PT-BMS`, `ECU-EN-CTHERM` | AUTOSAR CP R24-11 Dem `SWS_Dem_00029`, `SWS_Dem_01325`; FiM `SWS_Fim_00100` [Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf); [FiM](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf) |
| `REQ-HV-DIA-004` | `ATP-HV-DIA-004` | `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-A` | `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-DCM`, `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-COOLP` | ISO 14229-1:2020 DID/RID; [D6 domain §3.5](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) |
| `REQ-HV-DIA-005` | `ATP-HV-DIA-005` | `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-B` | `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-PT-BMS`, `ECU-SY-HSM` | UN R155 / UN R156 evidence lifecycle; ISO 14229-1 `0x29` |
| `REQ-HV-CFG-001` | `ATP-HV-CFG-001` | `STP-HV-SWE1-002`, `ITP-HV-001`, `UTP-HV-004-A`, `UTP-HV-004-B` | `SYS-HV-001`, `MOD-HV-004`, `MOD-HV-001` | `ECU-PT-BMS`, `ECU-EN-TSUP`, `HPC-CENTRAL` | [Variant matrix](../../../../book/01b-vehicle-variants/variant-matrix.md); [D6 domain §3.6](../../../../book/01d-domain-ecu-vmodel/domains/06-energy-charging-thermal.md) |
| `REQ-HV-CFG-002` | `ATP-HV-CFG-002` | `STP-HV-SWE1-002`, `ITP-HV-001`, `UTP-HV-004-B` | `ARCH-HV-SW-002`, `MOD-HV-004`, `MOD-HV-001` | `ECU-PT-BMS`, `ECU-EN-TSUP` | ISO 26262-6:2018 configuration integrity *(illustrative CRC-32)* |
| `REQ-HV-CFG-003` | `ATP-HV-CFG-003` | `STP-HV-001`, `STP-HV-SWE1-002`, `UTP-HV-001-B` | `SYS-HV-001`, `ARCH-HV-SW-001`, `MOD-HV-001` | `ECU-PT-BMS`, `ECU-SY-HSM` | UN R100 05 series 6.15.1.1 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) |
| `REQ-HV-IF-001` | `ATP-HV-IF-001` | `STP-HV-SWE1-001`, `ITP-HV-001`, `ITP-HV-002`, `UTP-HV-002-A` | `SYS-HV-003`, `ARCH-HV-001`, `ARCH-HV-002` | All in-scope ECUs and `ZCU-*` / `HPC-CENTRAL` | [Protocol and stack matrix](../../../../book/01c-sdv-zonal-architecture/protocol-and-stack-matrix.md); AUTOSAR E2E / SecOC |
| `REQ-HV-IF-002` | `ATP-HV-IF-002` | `STP-HV-HWE-002`, `ITP-HV-001`, `UTP-HV-001-A`, `UTP-HV-001-B` | `ARCH-HV-HW-002`, `ARCH-HV-SW-001`, `MOD-HV-001` | `ECU-PT-CMU`, `ECU-PT-BMS` | [D1 domain](../../../../book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md); ISO 26262-6 interface safety |
| `REQ-HV-IF-003` | `ATP-HV-IF-003` | `STP-HV-HWE-001`, `STP-HV-HWE-002`, `ITP-HV-001`, `UTP-HV-003-B` | `ARCH-HV-HW-001`, `ARCH-HV-HW-002`, `MOD-HV-003` | `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-SY-SAFE` | ISO 6469-3:2021 6.3.2.1 [ISO](https://www.iso.org/standard/81746.html); UN R100 5.1.3.1 |
| `REQ-HV-IF-004` | `ATP-HV-IF-004` | `STP-HV-003`, `ITP-HV-002`, `ITP-HV-003`, `UTP-HV-003-C` | `SYS-HV-003`, `ARCH-HV-002`, `MOD-HV-003` | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `ECU-SY-SAFE` | [D7 domain §3.1](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) |
| `REQ-HV-IF-005` | `ATP-HV-IF-005` | `STP-HV-SWE1-002`, `ITP-HV-006`, `UTP-HV-006-A` | `ARCH-HV-001`, `ARCH-HV-SW-002`, `MOD-HV-006` | `ECU-SY-DEM`, `ECU-NW-TSYNC`, `ECU-SY-DCM` | IEEE 802.1AS gPTP timebase *(topology assumption)*; [D7 domain](../../../../book/01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md) |
| `REQ-HV-ENV-001` | `ATP-HV-ENV-001` | `STP-HV-HWE-003`, `ITP-HV-003`, `UTP-HV-003-C` | `SYS-HV-003`, `ARCH-HV-HW-003` | All in-scope ECUs | ISO 16750-2:2023 code A [preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) |
| `REQ-HV-ENV-002` | `ATP-HV-ENV-002` | `STP-HV-HWE-002`, `STP-HV-HWE-003`, `ITP-HV-003` | `ARCH-HV-HW-002`, `ARCH-HV-HW-003` | `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ZCU-*` | UN R10 07 series [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj); [D6 web evidence §4](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-ENV-003` | `ATP-HV-ENV-003` | `STP-HV-HWE-003`, `ITP-HV-004`, `UTP-HV-004-A` | `ARCH-HV-SW-001`, `MOD-HV-004` / `SWC-HV-THM-ARB` | `ECU-EN-COOLP`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM` | [R290 BTMS flow study](https://www.sciencedirect.com/science/article/pii/S0017931024009955); [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md) |
| `REQ-HV-ENV-004` | `ATP-HV-ENV-004` | `STP-HV-HWE-003`, `ITP-HV-003`, `ITP-HV-004`, `UTP-HV-004-B` | `SYS-HV-003`, `ARCH-HV-HW-003`, `MOD-HV-004` | `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-EN-CTHERM`, `ZCU-FL/FR/RL/RR`, `ECU-CH-BBW` | [D6 web evidence §2.2, §2.4](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); ISO 16750-2 |

---

## 3. Backward Trace: ATP / STP / ITP / UTP → REQ

Every `REQ-HV-*` is verified by its paired `ATP-HV-*`; system, integration and unit plans add lower-level coverage.

| Test ID | Level | Verifies REQ-HV | Status |
|---|---|---|---|
| `ATP-HV-FUN-001` | Acceptance | `REQ-HV-FUN-001` | **Status**: Approved |
| `ATP-HV-FUN-002` | Acceptance | `REQ-HV-FUN-002` | **Status**: Approved |
| `ATP-HV-FUN-003` | Acceptance | `REQ-HV-FUN-003` | **Status**: Approved |
| `ATP-HV-FUN-004` | Acceptance | `REQ-HV-FUN-004` | **Status**: Approved |
| `ATP-HV-FUN-005` | Acceptance | `REQ-HV-FUN-005` | **Status**: Approved |
| `ATP-HV-FUN-006` | Acceptance | `REQ-HV-FUN-006` | **Status**: Approved |
| `ATP-HV-FUN-007` | Acceptance | `REQ-HV-FUN-007` | **Status**: Approved |
| `ATP-HV-PERF-001` | Acceptance | `REQ-HV-PERF-001` | **Status**: Approved |
| `ATP-HV-PERF-002` | Acceptance | `REQ-HV-PERF-002` | **Status**: Approved |
| `ATP-HV-PERF-003` | Acceptance | `REQ-HV-PERF-003` | **Status**: Approved |
| `ATP-HV-PERF-004` | Acceptance | `REQ-HV-PERF-004` | **Status**: Approved |
| `ATP-HV-PERF-005` | Acceptance | `REQ-HV-PERF-005` | **Status**: Approved |
| `ATP-HV-SAF-001` | Acceptance | `REQ-HV-SAF-001` | **Status**: Approved |
| `ATP-HV-SAF-002` | Acceptance | `REQ-HV-SAF-002` | **Status**: Approved |
| `ATP-HV-SAF-003` | Acceptance | `REQ-HV-SAF-003` | **Status**: Approved |
| `ATP-HV-SAF-004` | Acceptance | `REQ-HV-SAF-004` | **Status**: Approved |
| `ATP-HV-SAF-005` | Acceptance | `REQ-HV-SAF-005` | **Status**: Approved |
| `ATP-HV-SAF-006` | Acceptance | `REQ-HV-SAF-006` | **Status**: Approved |
| `ATP-HV-SEC-001` | Acceptance | `REQ-HV-SEC-001` | **Status**: Approved |
| `ATP-HV-SEC-002` | Acceptance | `REQ-HV-SEC-002` | **Status**: Approved |
| `ATP-HV-SEC-003` | Acceptance | `REQ-HV-SEC-003` | **Status**: Approved |
| `ATP-HV-SEC-004` | Acceptance | `REQ-HV-SEC-004` | **Status**: Approved |
| `ATP-HV-DIA-001` | Acceptance | `REQ-HV-DIA-001` | **Status**: Approved |
| `ATP-HV-DIA-002` | Acceptance | `REQ-HV-DIA-002` | **Status**: Approved |
| `ATP-HV-DIA-003` | Acceptance | `REQ-HV-DIA-003` | **Status**: Approved |
| `ATP-HV-DIA-004` | Acceptance | `REQ-HV-DIA-004` | **Status**: Approved |
| `ATP-HV-DIA-005` | Acceptance | `REQ-HV-DIA-005` | **Status**: Approved |
| `ATP-HV-CFG-001` | Acceptance | `REQ-HV-CFG-001` | **Status**: Approved |
| `ATP-HV-CFG-002` | Acceptance | `REQ-HV-CFG-002` | **Status**: Approved |
| `ATP-HV-CFG-003` | Acceptance | `REQ-HV-CFG-003` | **Status**: Approved |
| `ATP-HV-IF-001` | Acceptance | `REQ-HV-IF-001` | **Status**: Approved |
| `ATP-HV-IF-002` | Acceptance | `REQ-HV-IF-002` | **Status**: Approved |
| `ATP-HV-IF-003` | Acceptance | `REQ-HV-IF-003` | **Status**: Approved |
| `ATP-HV-IF-004` | Acceptance | `REQ-HV-IF-004` | **Status**: Approved |
| `ATP-HV-IF-005` | Acceptance | `REQ-HV-IF-005` | **Status**: Approved |
| `ATP-HV-ENV-001` | Acceptance | `REQ-HV-ENV-001` | **Status**: Approved |
| `ATP-HV-ENV-002` | Acceptance | `REQ-HV-ENV-002` | **Status**: Approved |
| `ATP-HV-ENV-003` | Acceptance | `REQ-HV-ENV-003` | **Status**: Approved |
| `ATP-HV-ENV-004` | Acceptance | `REQ-HV-ENV-004` | **Status**: Approved |
| `STP-HV-001` | System | `REQ-HV-FUN-001`, `REQ-HV-FUN-002`, `REQ-HV-PERF-003`, `REQ-HV-SAF-005`, `REQ-HV-CFG-003` | **Status**: Approved |
| `STP-HV-002` | System | `REQ-HV-FUN-003`, `REQ-HV-PERF-003`, `REQ-HV-SAF-001`, `REQ-HV-SAF-002`, `REQ-HV-SAF-004` | **Status**: Approved |
| `STP-HV-003` | System | `REQ-HV-FUN-004`, `REQ-HV-FUN-005`, `REQ-HV-FUN-006`, `REQ-HV-SAF-003`, `REQ-HV-SAF-006`, `REQ-HV-IF-004` | **Status**: Approved |
| `STP-HV-004` | System | `REQ-HV-PERF-001`, `REQ-HV-PERF-002`, `REQ-HV-PERF-004`, `REQ-HV-PERF-005` | **Status**: Approved |
| `STP-HV-005` | System | `REQ-HV-SEC-001`, `REQ-HV-SEC-002`, `REQ-HV-SEC-003`, `REQ-HV-SEC-004` | **Status**: Approved |
| `STP-HV-HWE-001` | System / HWE | `REQ-HV-FUN-007`, `REQ-HV-PERF-002`, `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, `REQ-HV-IF-003` | **Status**: Approved |
| `STP-HV-HWE-002` | System / HWE | `REQ-HV-PERF-004`, `REQ-HV-IF-002`, `REQ-HV-IF-003`, `REQ-HV-ENV-002` | **Status**: Approved |
| `STP-HV-HWE-003` | System / HWE | `REQ-HV-ENV-001`, `REQ-HV-ENV-002`, `REQ-HV-ENV-003`, `REQ-HV-ENV-004` | **Status**: Approved |
| `STP-HV-SWE1-001` | System / SWE.1 | `REQ-HV-FUN-001`..`003`, `REQ-HV-IF-001`, `REQ-HV-IF-002`, `REQ-HV-SAF-005` | **Status**: Approved |
| `STP-HV-SWE1-002` | System / SWE.1 | `REQ-HV-SEC-002`, `REQ-HV-DIA-001`..`005`, `REQ-HV-CFG-001`..`003`, `REQ-HV-IF-005` | **Status**: Approved |
| `ITP-HV-001` | Integration | `REQ-HV-FUN-001`..`005`, `REQ-HV-FUN-007`, `REQ-HV-SAF-004`, `REQ-HV-DIA-003`, `REQ-HV-IF-001`..`003`, `REQ-HV-CFG-001`, `REQ-HV-CFG-002` | **Status**: Approved |
| `ITP-HV-002` | Integration | `REQ-HV-FUN-006`, `REQ-HV-PERF-003`, `REQ-HV-SAF-005`, `REQ-HV-SAF-006`, `REQ-HV-SEC-001`, `REQ-HV-SEC-003`, `REQ-HV-IF-001`, `REQ-HV-IF-004` | **Status**: Approved |
| `ITP-HV-003` | Integration | `REQ-HV-PERF-002`, `REQ-HV-SAF-002`, `REQ-HV-SAF-003`, `REQ-HV-SAF-006`, `REQ-HV-IF-004`, `REQ-HV-ENV-001`, `REQ-HV-ENV-002`, `REQ-HV-ENV-004` | **Status**: Approved |
| `ITP-HV-004` | Integration | `REQ-HV-ENV-003`, `REQ-HV-ENV-004` | **Status**: Approved |
| `ITP-HV-005` | Integration | `REQ-HV-PERF-004`, `REQ-HV-FUN-007` (HV bench gate-off and discharge sequence) | **Status**: Approved |
| `ITP-HV-006` | Integration | `REQ-HV-PERF-005`, `REQ-HV-SEC-002`, `REQ-HV-SEC-003`, `REQ-HV-SEC-004`, `REQ-HV-DIA-001`..`005`, `REQ-HV-IF-005` | **Status**: Approved |
| `UTP-HV-001-A` | Unit | `REQ-HV-FUN-001`, `REQ-HV-FUN-002`, `REQ-HV-IF-002` | **Status**: Approved |
| `UTP-HV-001-B` | Unit | `REQ-HV-FUN-002`, `REQ-HV-FUN-003`, `REQ-HV-PERF-003`, `REQ-HV-SAF-005`, `REQ-HV-IF-002`, `REQ-HV-CFG-003` | **Status**: Approved |
| `UTP-HV-002-A` | Unit | `REQ-HV-FUN-004`, `REQ-HV-PERF-001`, `REQ-HV-IF-001` | **Status**: Approved |
| `UTP-HV-002-B` | Unit | `REQ-HV-FUN-005`, `REQ-HV-SEC-001` | **Status**: Approved |
| `UTP-HV-003-A` | Unit | `REQ-HV-FUN-007`, `REQ-HV-PERF-002`, `REQ-HV-SAF-003`, `REQ-HV-IF-003` | **Status**: Approved |
| `UTP-HV-003-B` | Unit | `REQ-HV-FUN-007`, `REQ-HV-PERF-004`, `REQ-HV-IF-003` | **Status**: Approved |
| `UTP-HV-003-C` | Unit | `REQ-HV-SAF-001`, `REQ-HV-SAF-002`, `REQ-HV-SAF-006`, `REQ-HV-IF-004`, `REQ-HV-ENV-001` | **Status**: Approved |
| `UTP-HV-004-A` | Unit | `REQ-HV-FUN-006`, `REQ-HV-ENV-003`, `REQ-HV-CFG-001` | **Status**: Approved |
| `UTP-HV-004-B` | Unit | `REQ-HV-CFG-001`, `REQ-HV-CFG-002`, `REQ-HV-ENV-004` | **Status**: Approved |
| `UTP-HV-005-A` | Unit | `REQ-HV-FUN-005`, `REQ-HV-SAF-004` | **Status**: Approved |
| `UTP-HV-006-A` | Unit | `REQ-HV-PERF-005`, `REQ-HV-SEC-002`, `REQ-HV-DIA-001`, `REQ-HV-DIA-002`, `REQ-HV-DIA-004`, `REQ-HV-IF-005` | **Status**: Approved |
| `UTP-HV-006-B` | Unit | `REQ-HV-SEC-003`, `REQ-HV-SEC-004`, `REQ-HV-DIA-003`, `REQ-HV-DIA-005` | **Status**: Approved |

---

## 4. Backward Trace: Canonical ECU ID → Allocated REQ-HV

| Canonical ECU / vECU / ZCU / HPC ID | Allocated REQ-HV (excerpt; full set in Section 2) | Catalogue ASIL *(illustrative)* |
|---|---|---|
| `ECU-PT-BMS` | `FUN-001`..`007`, `PERF-001`,`003`,`005`, `SAF-001`..`006`, `SEC-001`..`004`, `DIA-001`..`005`, `CFG-001`..`003`, `IF-001`..`003` | ASIL-D |
| `ECU-PT-CMU` | `FUN-001`,`002`, `IF-002`, `ENV-002` | ASIL-D |
| `ECU-PT-HV-JB` | `FUN-003`,`007`, `PERF-002`,`004`, `SAF-001`..`003`, `IF-003`, `DIA-002`,`004`, `ENV-002` | ASIL-D |
| `ECU-PT-MCU` | `FUN-004`,`005`,`007`, `PERF-001`,`004`, `SAF-001`,`003`,`004`, `SEC-001`, `ENV-002` | ASIL-D |
| `ECU-PT-VCU` | `FUN-004` | ASIL-D |
| `ECU-EN-DCDC` | `FUN-007`, `PERF-004`, `SAF-003`, `ENV-001`,`004` | ASIL-D |
| `ECU-EN-BTHERM` | `FUN-002`,`006`, `ENV-003` | ASIL-D |
| `ECU-EN-CTHERM` | `FUN-006`, `DIA-003`, `ENV-003`,`004` | ASIL-B |
| `ECU-EN-COOLP` | `FUN-006`, `DIA-004`, `ENV-003` | ASIL-B |
| `ECU-EN-TSUP` | `FUN-004`,`005`,`006`, `SAF-004`, `CFG-001`,`002` | ASIL-B |
| `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-ISO15118` | `FUN-006`, `SEC-003` | ASIL-D / ASIL-B |
| `ECU-EN-EFUSE` | `ENV-004` | ASIL-B |
| `ECU-CH-BBW` | `FUN-005`, `SAF-004`, `SEC-001`, `ENV-004` | ASIL-D |
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `FUN-004`,`006`, `PERF-001`,`003`, `SAF-005`,`006`, `SEC-001`, `IF-001`,`004`, `ENV-002`,`004` | ASIL-D |
| `HPC-CENTRAL` | `FUN-006`, `PERF-002`,`003`, `SAF-005`,`006`, `SEC-001`, `CFG-001`, `IF-001`,`004` | ASIL-D supervisor |
| `ECU-SY-SAFE` | `FUN-003`,`007`, `PERF-002`, `SAF-001`..`003`,`006`, `IF-003`,`004`, `SEC-004`, `ENV-002` | ASIL-D |
| `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-SY-EDR` | `PERF-005`, `SEC-002`,`004`, `DIA-001`..`005`, `IF-005`, `CFG-003` | ASIL-B / SEC; EDR ASIL-D / SEC |
| `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-NW-TSYNC` | `PERF-005`, `SEC-002`, `DIA-001`, `IF-005` | ASIL-B / SEC; TSYNC ASIL-D |
| `ECU-IF-IC` | `PERF-003`, `SAF-005` | ASIL-B |

---

## 5. Hazard → Requirement Backward Trace

| Hazard | Mitigating REQ-HV | Hazard | Mitigating REQ-HV |
|---|---|---|---|
| `HAZ-HV-01` | `FUN-001`, `FUN-002`, `IF-002`, `CFG-003` | `HAZ-HV-08` | `SAF-002`, `SAF-003`, `IF-003` |
| `HAZ-HV-02` | `FUN-004`, `PERF-001`, `SEC-001` | `HAZ-HV-09` | `FUN-006`, `ENV-003` |
| `HAZ-HV-03` | `FUN-007`, `IF-003`, `SAF-003` | `HAZ-HV-10` | `ENV-001`, `ENV-004` |
| `HAZ-HV-04` | `IF-003`, `SAF-006` | `HAZ-HV-11` | `SEC-002`, `SEC-004`, `DIA-005` |
| `HAZ-HV-05` | `FUN-005`, `SAF-004` | `HAZ-HV-12` | `FUN-006`, `SEC-003` |
| `HAZ-HV-06` | `PERF-003`, `SAF-005`, `SAF-006` | `HAZ-HV-13` | `CFG-001`, `CFG-002` |
| `HAZ-HV-07` | `IF-003`, `ENV-002` | `HAZ-HV-14` | `ENV-002` |

---

## 6. Trace Completeness Statement and Open Calibration Gaps

- **Forward completeness:** all 39 `REQ-HV-*` rows appear in Section 2 with paired `ATP-HV-*`, at least one `STP`/`ITP`/`UTP`, work product, canonical ECU ID and standard/research link.
- **Backward completeness:** all 39 `ATP-HV-*` rows plus 12 `STP`, 6 `ITP` and 12 `UTP` rows appear in Section 3; every `REQ-HV-*` is named in at least one backward row. All 14 `HAZ-HV-*` appear in Section 5.
- **Open calibration gaps:** OEM HARA and FTTI; DFA evidence for `ASIL B(D) + ASIL B(D)`; UN R100 paragraph 6.15.1.1 warning-trigger parameters and Annex 9K thermal-propagation verification; numeric DTC/DID allocation; `0x29` role bitmap and `0x27` legacy retention; DoIP TLS enablement; HV voltage class, DC-link capacitance, precharge resistor and contactor timing; coolant capacity curve and 12 V critical-rail shed order. All unsourced numbers remain *(illustrative)* or *(assumption)*.
