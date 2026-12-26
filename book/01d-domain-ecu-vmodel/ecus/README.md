# Per-ECU Deep Dossiers — 24 Representative ECUs

Each dossier is a standalone engineering design for one canonical ECU/vECU from the [153-entry ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). Dossiers are grouped by the 8 canonical domains and each contains: working concept, G1–G5 placement gates, variant applicability (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`), >=3 concrete SWC components (block architecture, decision flowchart, sequence diagram, state machine, I/O, scheduling/FFI, calibration, failure modes and DTC/UDS), 8 mandatory requirement types, an ASPICE / ISO 26262 / Spec Kit + v-model V-Model chain (`DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`–`SWE.4` with paired `ATP`/`STP`/`ITP`/`UTP`), `## Reality Cross-Check`, and `## References` with access dates.

| Domain | ECU dossiers |
|---|---|
| D1 Powertrain & propulsion | [ECU-PT-ECM](./ecu-pt-ecm.md) · [ECU-PT-BMS](./ecu-pt-bms.md) · [ECU-PT-MCU](./ecu-pt-mcu.md) |
| D2 Chassis, braking & dynamics | [ECU-CH-ESC](./ecu-ch-esc.md) · [ECU-CH-EPS](./ecu-ch-eps.md) · [ECU-CH-BBW](./ecu-ch-bbw.md) |
| D3 ADAS & autonomous driving | [ECU-AD-DC](./ecu-ad-dc.md) · [ECU-AD-DMS](./ecu-ad-dms.md) · [ECU-AD-RC](./ecu-ad-rc.md) |
| D4 Body, comfort & lighting | [ECU-BD-BCM](./ecu-bd-bcm.md) · [ECU-BD-PEPS](./ecu-bd-peps.md) · [ECU-BD-HLD-L](./ecu-bd-hld-l.md) |
| D5 Infotainment, connectivity & HMI | [ECU-IF-ICU](./ecu-if-icu.md) · [ECU-IF-TEL](./ecu-if-tel.md) · [ECU-IF-HUD](./ecu-if-hud.md) |
| D6 Energy, charging & thermal | [ECU-EN-OBC](./ecu-en-obc.md) · [ECU-EN-DCDC](./ecu-en-dcdc.md) · [ECU-EN-CTHERM](./ecu-en-ctherm.md) |
| D7 Zonal gateways & HPC | [ECU-NW-CGW](./ecu-nw-cgw.md) · [ZCU-FL](./zcu-fl.md) · [HPC-CENTRAL](./hpc-central.md) |
| D8 Safety, cyber, OTA & diagnostics | [ECU-SY-OTA](./ecu-sy-ota.md) · [ECU-SY-SEC](./ecu-sy-sec.md) · [ECU-SY-SAFE](./ecu-sy-safe.md) |

## Coverage note

These 24 dossiers are representative deep dives per domain, not 24 additional production ECUs; the full 153-ID canonical inventory and its primary host/SoC/stack/safety/placement assignment live in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and [zonal-allocation-matrix.md](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md). All numeric ASIL/FTTI/WCET/DTC/latency/power values not traced to a cited standard are marked *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF, and timing/electrical validation.

See also: [../domains/README.md](../domains/README.md), [../specs/README.md](../specs/README.md), [../README.md](../README.md), [../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).
