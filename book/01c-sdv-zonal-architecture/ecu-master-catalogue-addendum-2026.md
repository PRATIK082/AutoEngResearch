# Canonical ECU / vECU / ZCU / HPC Master Catalogue — 2026 Addendum (19 DERIVED entries; 172 total)

**Layer:** `book/01c-sdv-zonal-architecture/`  
**Status:** Addendum baseline, `accessed 2026-12-26` on every cited primary/public URL  
**Extends:** [153-entry canonical master catalogue](./ecu-master-catalogue.md) (`146 ECU-*` + `4 ZCU-*` + `3 HPC-*`), [user ECU derivation trace](./user-ecu-derivation-trace.md)  
**Related:** [SDV architecture overview and G1-G5 placement gates](./sdv-architecture-overview.md) · [Zonal allocation matrix](./zonal-allocation-matrix.md) · [SoC and compute platforms](./soc-and-compute-platforms.md) · [Protocol and stack matrix](./protocol-and-stack-matrix.md) · [Variant matrix](../01b-vehicle-variants/variant-matrix.md) · [Missing ECU discovery §2-§4](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) · [V-cycle coverage manifest](../01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) · [Deep-research protocol](../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

**Scope:** This addendum integrates the 19 ranked `DERIVED` canonical IDs from [missing-ecu-discovery.md](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) §2 (`P0` 8, `P1` 7, `P2` 4) into the master catalogue namespace without editing the existing 153-entry table or the [variant matrix](../01b-vehicle-variants/variant-matrix.md). The 172 entries are a **functional / controller-boundary superset**, not a claim that one vehicle ships 172 metal ECUs.

---

## 1. Column definitions and evidence discipline

| Column | Meaning |
|---|---|
| `ID` | Stable canonical identifier in the existing `ECU-<DOM>-<CODE>` scheme; zero collisions against the 153 verified in discovery §1.4 / §2.1. |
| `Canonical name` | Authoritative name from discovery §2, aligned with the authored V-cycle dossier where present. |
| `Provenance` | `DERIVED` (engineering derivation with a distinct hardware or certification boundary) plus the primary-standard / regulation anchor(s) that pass the discovery §1.2 anchor test; all URLs `accessed 2026-12-26`. |
| `Host` | Physical runtime host token from the master catalogue §1: `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL/ADAS/COCKPIT`, `SAFETY-ISLAND`, `EDGE-LOCAL`. Where a distributed rim anchor or external master exists, the primary host token is listed first. |
| `SoC class` | Representative public-source compute class *(illustrative selection; no part-number commitment)*. |
| `Protocol stack` | Primary bus / middleware / OS / diagnostic tags; full detail in [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) and [book/03b-networks/topology-addenda-2026.md](../03b-networks/topology-addenda-2026.md). |
| `Safety ASIL` | Target ASIL / SIL / SEC relevance *(illustrative pending OEM HARA, TARA and SOTIF)*; `SEC` is ISO/SAE 21434 / UN R155 cybersecurity relevance, not a functional-safety ASIL. |
| `Placement gate` | Governing `G1`-`G5` gate(s) from [sdv-architecture-overview.md](./sdv-architecture-overview.md) §4: `G1` ASIL-D short-FTTI local edge/island loop, `G2` zone-local edge I/O, `G3` central HPC fusion / orchestration / external protocols, `G4` shared primary plus independent island supervisor, `G5` retained certified supplier black box behind a secured gateway. |
| `Variant mapping` | Applicability across `VAR-CEV-001` (compact EV), `VAR-PSUV-001` (premium SUV) and `VAR-CVAN-001` (commercial van) from [variant-matrix.md](../01b-vehicle-variants/variant-matrix.md) and the authored dossiers *(assumption where not in the variant matrix baseline)*. |
| `Dossier` | `book/01d-domain-ecu-vmodel/ecus/<id-lowercase>.md`, marked **authored** (file present on this branch) or **planned** (Queue-B launch pending; no link to a non-existent file). |

Every numeric threshold not quoted verbatim from a cited primary document is *(illustrative)* or *(assumption)*; see [calibration checklist](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) §6 and `## Reality Cross-Check` below.

---

## 2. Census table (153 + 19 = 172)

| Domain | Baseline 153 | New DERIVED IDs | Addendum total | New IDs |
|---|---:|---:|---:|---|
| D1 Powertrain & Propulsion | 20 | 2 | 22 | `ECU-D1-OBM`, `ECU-PT-FCU` |
| D2 Chassis, Braking & Dynamics | 22 | 2 | 24 | `ECU-CH-HYDF`, `ECU-CH-SBW` |
| D3 ADAS & Autonomous Driving | 22 | 3 | 25 | `ECU-AD-DSSAD`, `ECU-AD-ODD`, `ECU-AD-GNSS` |
| D4 Body, Comfort & Lighting | 29 | 1 | 30 | `ECU-BD-AGS` |
| D5 Infotainment, Connectivity & HMI | 18 | 1 | 19 | `ECU-IF-UWB` |
| D6 Energy, Charging & Thermal | 16 | 6 | 22 | `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-48VDC` |
| D7 Zonal Gateways, HPC & Networking | 14 | 3 | 17 | `ECU-NW-10T1S`, `ECU-NW-CANXL`, `ECU-NW-HCPM` |
| D8 Safety, Cyber, OTA, Diagnostics | 12 | 1 | 13 | `ECU-D8-SOVD` |
| **Total canonical entries** | **153** | **19** | **172** | `P0` 8 · `P1` 7 · `P2` 4 |

**Namespace decomposition:** `165 ECU-*` (`146` baseline + `19` DERIVED) + `4 ZCU-*` (`ZCU-FL/FR/RL/RR`) + `3 HPC-*` (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`) = **172 canonical rows**. All 19 new IDs follow the `ECU-<DOM>-<CODE>` convention and use `DERIVED` input provenance with a primary-standard anchor.

**Dossier state at 2026-12-27:** all 19 of the 19 dossiers are authored under [book/01d-domain-ecu-vmodel/ecus/](../01d-domain-ecu-vmodel/ecus/).

---

## 3. P0 additions (8 canonical IDs — launch Wave B immediately)

| ID | Canonical name | Provenance (DERIVED / primary anchor) | Host | SoC class *(illustrative)* | Protocol stack | Safety ASIL *(illustrative)* | Placement gate | Variant mapping *(assumption)* | Dossier |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-D1-OBM` | On-Board Monitoring (OBM), IUPR & Environmental Vehicle Passport Supervisor vECU | `DERIVED` · [UN R180 OBM/EVP](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), [UN R83 Annex 11 IUPR](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | `HPC-CENTRAL` | HPC safety MCU + HSM + tamper-evident NVM | CAN FD E2E/SecOC from `ECU-PT-ECM`/`PCM`/`SCR`; UDS / OBDonUDS `0x22`/`0x2E`/`0x29`; DoIP via `ECU-SY-DCM`; SOVD via `ECU-D8-SOVD` | QM (legislated type-approval owner) *(illustrative)* | `G3` (+ `G1` start-prevention interface through `ECU-PT-ECM`; `G2` raw-evidence relay only) | `VAR-CEV-001`: EVP battery/energy objects only, NOx/PM and IUPR disabled; `VAR-PSUV-001` / `VAR-CVAN-001`: full NOx/PM OBM, IUPR and 2,400 km warning/inducement ladder | [book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md](../01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md) — **authored** |
| `ECU-EN-MCS` | Megawatt Charging System (MCS) Controller | `DERIVED` · [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975), [CharIN MCS](https://www.charin.global/technology/mcs/), [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), accessed 2026-12-26 | `EDGE-LOCAL` | ASIL-D lockstep safety MCU + HV measurement AFE + HSM | ISO 15118-20 MCS service over Ethernet/TLS; ISO/IEC 15118-20 EVCC; CAN FD HVIL and coolant interlock to `ZCU-RR`; hardwired contactor inhibit | ASIL-D / SEC *(illustrative; 1,250 V / 3,000 A DC class from CharIN)* | `G1` (+ `G2` port/coolant I/O via `ZCU-RR`; `G3` session via `HPC-CENTRAL`) | `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`: not equipped in baseline archetypes; Class 6-8 HDV MCS programme-gated outside the three baseline variants | [book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md](../01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md) — **authored** |
| `ECU-EN-V2G` | AC V2G / DER Bidirectional Grid Controller | `DERIVED` · [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26 | `EDGE-LOCAL` | ASIL-D safety MCU + grid-synchronised measurement AFE + HSM | ISO 15118-20 AC DER service over PLC/Ethernet TLS; IEEE 1547-2018 anti-islanding; E2E/SecOC CAN FD to `ECU-EN-CCM` on `ZCU-RR` and `HPC-CENTRAL` | ASIL-D (anti-islanding trip) / SEC *(illustrative)* | `G1` (+ `G2` port sensing via `ECU-EN-CCM`; `G3` EVCC/backend session) | `VAR-CEV-001`: disabled; `VAR-PSUV-001`: programme-gated with certified bidirectional EVSE; `VAR-CVAN-001`: depot/market-gated grid export | [book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md](../01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md) — **authored** |
| `ECU-EN-WPTFOD` | WPT Foreign-Object / Living-Object Detection (FOD/LOD) Safety Controller | `DERIVED` · [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), [ISO 19363:2020](https://www.iso.org/standard/73547.html), [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059), [ISO 5474-4:2025 preview](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf), accessed 2026-12-26 | `EDGE-LOCAL` | Dual-core lockstep safety MCU + analog/LVDS MOD/LOD front end + HSM | Dual hardwired inverter inhibit lines; safety CAN FD to `ECU-EN-WPT`; status over `ZCU-RR` | ASIL-D *(illustrative; < 50 ms field-decay trip in D6 ledger is not normative)* | `G1` (+ `G4` independent comparator path; `G2` migration rejected) | `VAR-CEV-001` / `VAR-CVAN-001`: disabled by default; `VAR-PSUV-001`: optional, programme-gated on WPT power class and pad ecosystem | [book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md](../01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md) — **authored** |
| `ECU-CH-HYDF` | Hydraulic Fallback / ETBS Energy-Reserve Controller | `DERIVED` · [UN R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [GRVA-19-25e EMS definition](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf), accessed 2026-12-26 | `SAFETY-ISLAND` | AURIX TC3x-class lockstep safety MCU with independent clock/reset + HSM | Dedicated CAN FD safety bus; hardwired hydraulic isolation valve and reserve monitor; E2E/SecOC to `ECU-CH-EBCM` | ASIL-D *(illustrative)* | `G1` (+ `G4` supervisor coordination; `G2` rejected by supply independence) | `VAR-CEV-001`: hydraulic-fallback BBW + full ETBS EMS ladder; `VAR-PSUV-001`: mass-scaled reserve; `VAR-CVAN-001`: HDV reserve and warning ladder | [book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md](../01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md) — **authored** |
| `ECU-AD-DSSAD` | Data Storage System for Automated Driving (DSSAD) vECU | `DERIVED` · [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), [UN R157 clause 8 DSSAD draft](https://wiki.unece.org/download/attachments/140711890/UNR157-12-08-Rev1.pdf?api=v2), accessed 2026-12-26 | `SAFETY-ISLAND` | ASIL-D lockstep safety MCU + HSM + monotonic counter and write-once / append-only NVM | gPTP-synchronised ADS event ingest over CAN FD / SOME/IP; authenticated readout via `ECU-D8-SOVD`/`ECU-SY-DCM`; partition separate from `ECU-SY-EDR` | ASIL-D / SEC *(illustrative)* | `G4` (+ `G1` safe-state interaction via `ECU-AD-CA`/`ECU-AD-CTRL`) | `VAR-CEV-001`: ALKS L3 motorway occurrence set; `VAR-PSUV-001`: extended driver-availability and dual-channel disagreement data; `VAR-CVAN-001`: market-specific occurrence and retention list | [book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md](../01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md) — **authored** |
| `ECU-AD-ODD` | ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU | `DERIVED` · [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO 34503:2023](https://www.iso.org/standard/78952.html), [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26 | `HPC-ADAS` (independent mirror on `SAFETY-ISLAND`) | ADAS SoC ASIL-D island partition + HSM | SOME/IP over 1000/10GBASE-T1; ISO 23150 sensor health; IEEE 802.1AS/gPTP; direct safety CAN FD to `SAFETY-ISLAND` | ASIL-D / SIL-3 *(illustrative)* | `G3` + `G4` + `G1` (sensor and HMI boundaries at `G2` + `G5`) | `VAR-CEV-001`: L2+ degradation flags only, MRM/AEBS interlock inhibited; `VAR-PSUV-001`: full UN R157 ALKS ODD + MRM supervision; `VAR-CVAN-001`: market/fleet ODD subset | [book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md](../01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md) — **authored** |
| `ECU-D8-SOVD` | Service-Oriented Vehicle Diagnostics (SOVD) Server vECU | `DERIVED` · [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 17978-2:2026](https://www.iso.org/standard/86586.html), [ISO 17978-3:2026](https://www.iso.org/standard/86587.html), [AUTOSAR AP SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd), accessed 2026-12-26 | `HPC-CENTRAL` | HPC AP partition with HSM/TLS accelerator and secure NVM | HTTP/TLS; DNS-SD/mDNS; ISO 17978 API; UDS `0x22`/`0x2E`/`0x29` and DoIP translation via `ECU-SY-DCM` | QM / SEC *(illustrative)* | `G3` (+ `G4` trust services, `G5` external-boundary controls) | `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`: AP vECU partition on `HPC-CENTRAL`; legacy ECU translation and remote backend access gated per variant | [book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md](../01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md) — **authored** |

---

## 4. P1 additions (7 canonical IDs — after P0 catalogue gate)

| ID | Canonical name | Provenance (DERIVED / primary anchor) | Host | SoC class *(illustrative)* | Protocol stack | Safety ASIL *(illustrative)* | Placement gate | Variant mapping *(assumption)* | Dossier |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-NW-10T1S` | 10BASE-T1S Multidrop Rim Bridge / Sensor-Ring Gateway | `DERIVED` · [IEEE 802.3cg-2019](https://standards.ieee.org/ieee/802.3cg/7308/), [IEEE 802.3da-2026](https://standards.ieee.org/ieee/802.3da/10282/), [IEEE 10BASE-T1S and IEEE 1722 OEM EE-Architecture presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf), accessed 2026-12-26 | `ZCU-FL` (PLCA coordinator; rim nodes behind `ZCU-FL/FR/RL/RR`) | Zone MCU + 10BASE-T1S PLCA PHY + PoDL power switch | IEEE 802.3cg/da 10BASE-T1S PLCA + PoDL; IPv4/UDP; SOME/IP and CP Translation; IEEE 1722 S2S option; 100/1000BASE-T1 uplink | ASIL-B(D) / QM *(illustrative; never a safety trip path)* | `G2` (+ `G3` IEEE 1722 option; no `G1` loop) | `VAR-CEV-001` / `VAR-CVAN-001`: cost-down body/comfort sensor ring; `VAR-PSUV-001`: optional dual-PLCA comfort rim | [book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md](../01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md) — **authored** |
| `ECU-NW-CANXL` | CAN XL Backbone / Diagnostic-Flash Bridge | `DERIVED` · [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf), [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event), accessed 2026-12-26 | `HPC-CENTRAL` | HPC gateway/MCU partition with SIC XL PHY + HSM | CAN XL (2,048-byte data field, up to 20 Mbit/s); CANsec (`CiA 613-2`); ISO-TP/UDS/DoIP flash uplink; CAN FD rim | ASIL-B(D) / SEC *(illustrative)* | `G3` + `G4` (`SHARED`, programme-gated; strict `G1` boundary) | `VAR-CEV-001`: programme-gated option; `VAR-PSUV-001`: full option + legacy powertrain ISO-TP translation; `VAR-CVAN-001`: fleet diagnostic/flash trunk | [book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md](../01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md) — **authored** |
| `ECU-IF-UWB` | UWB Anchor Cluster / Secure-Ranging Controller | `DERIVED` · [CCC Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/), [CCC UWB spectrum regulatory position](https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf), [UN R116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), accessed 2026-12-26 | `ZCU-FL` (ranging master; distributed anchors on `ZCU-FL/FR/RL/RR`) | Low-power UWB anchor MCU + secure element + HSM | UWB CIR/STS secure ranging; BLE assist via `ECU-IF-DKEY`; CAN FD/LIN to `ECU-BD-PEPS`; SOME/IP status | QM radio + ASIL-B *(illustrative)* / SEC | `G2` (+ `G4` drive-permission inhibit via `ECU-IF-DKEY`/`ECU-BD-PEPS`; `G3` cloud key services) | `VAR-CEV-001`: 4-anchor geometry; `VAR-PSUV-001`: 6-8 anchors with trunk/cabin zones; `VAR-CVAN-001`: fleet access geometry | [book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md](../01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md) — **authored** |
| `ECU-AD-GNSS` | Multi-Band GNSS / RTK Positioning Controller | `DERIVED` · [ISO 23150-1:2026](https://www.iso.org/standard/87975.html), [ISO 23150-20:2026](https://www.iso.org/standard/87976.html), [RTCM publications (10403.3)](https://www.rtcm.org/publications), [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515), accessed 2026-12-26 | `HPC-ADAS` (roof antenna/LNA at rim, RF digitisation in nearest zone) | ADAS SoC multi-band GNSS baseband or external safety GNSS receiver IC + HSM + lockstep MCU | RTCM 10403.3 corrections; ISO 23150-1/-20 sensor health; IEEE 802.1AS/gPTP; SOME/IP PVT output | ASIL-B(D decomposition) / SEC *(illustrative)* | `G3` (+ `G4` localisation-sufficiency check on `SAFETY-ISLAND`; `G1` actuation excluded) | `VAR-CEV-001`: dual-band single antenna + dead-reckoning/map assist; `VAR-PSUV-001`: dual-antenna multi-band RTK + tightly coupled INS; `VAR-CVAN-001`: multi-constellation + V2X corrections and HDV lever-arm compensation | [book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md](../01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md) — **authored** |
| `ECU-EN-IMD` | On-Board HV Isolation Resistance Monitoring Device (IMD) | `DERIVED` · [UN R100 Rev.3 / on-board isolation monitoring](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), [EUR-Lex UN R100 isolation limits](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ:L:2011:057:0054:0085:EN:PDF), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | `EDGE-LOCAL` | ASIL-D lockstep safety MCU + HV isolation measurement front end + HSM | Hardwired HVIL/inhibit to `ECU-PT-HV-JB`; safety CAN FD to `ECU-PT-BMS`; UDS fault memory via `ECU-SY-DCM` | ASIL-D / SEC *(illustrative; 100 ohm/V DC and 500 ohm/V AC class B2 from UN R100 / ISO 6469-3)* | `G1` (+ `G4` independent electric-shock supervisor path) | `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`: continuous bus-to-chassis IMD with variant `U_max`; `VAR-PSUV-001` adds AC-coupled V2L/V2G supervision | [book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md](../01d-domain-ecu-vmodel/ecus/ecu-en-imd.md) — **authored** |
| `ECU-PT-FCU` | Hydrogen Fuel-Cell System Controller (FCU) | `DERIVED` · [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf), [EUR-Lex UN R134](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng), accessed 2026-12-26 | `EDGE-LOCAL` | ASIL-D lockstep safety MCU + H2/pressure sensor AFE + HSM | Safety CAN FD to `ECU-PT-VCU`/`ECU-PT-HV-JB`; PSI5 H2 sensors; hardwired stack contactor and vent inhibit | ASIL-D / SEC *(illustrative)* | `G1` (+ `G4` via `ECU-SY-SAFE`; `G2` rejected) | `VAR-CEV-001`: not equipped (BEV); `VAR-PSUV-001`: optional FCEV range-extender derivative; `VAR-CVAN-001`: FCEV commercial derivative | [book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md](../01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md) — **authored** |
| `ECU-CH-SBW` | Steer-by-Wire Actuator / Redundant Road-Wheel Controller | `DERIVED` · [UN R79 04 series (EUR-Lex 2025/3)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [UN R79 03 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf), accessed 2026-12-26 | `SAFETY-ISLAND` (`EDGE-LOCAL` class, dual road-wheel channels) | Dual lockstep ASIL-D MCU + dual-winding inverter drivers + independent supply | Dedicated redundant safety CAN FD / hardwired steering channels with E2E/SecOC; no Ethernet in road-wheel angle loop | ASIL-D *(illustrative)* | `G1` (+ `G4` clutched-column fallback via `ECU-CH-EPS`; `G2`/`G3` orchestration only) | `VAR-CEV-001`: single-winding fail-silent SBW; `VAR-PSUV-001`: dual-winding fail-operational + ASIL-D ADAS steer channel; `VAR-CVAN-001`: higher rack load and crosswind map | [book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md](../01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md) — **authored** |

---

## 5. P2 additions (4 canonical IDs — optional variant / architecture-superset dossiers)

| ID | Canonical name | Provenance (DERIVED / primary anchor) | Host | SoC class *(illustrative)* | Protocol stack | Safety ASIL *(illustrative)* | Placement gate | Variant mapping *(assumption)* | Dossier |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-NW-HCPM` | Central Compute / HCP Hypervisor FFI & Safety-Island Supervisor | `DERIVED` · [AUTOSAR R26-11 release](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [AUTOSAR AP EXP Platform Design R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | `HPC-CENTRAL` (supervises `HPC-CENTRAL/ADAS/COCKPIT`) | Type-1 hypervisor on HPC SoC with IOMMU/S2TT + independent safety MCU | Hypervisor FFI/IOMMU partition manifests; TSN Ethernet; SOME/IP; signed guest launch; safety-island arbitration | ASIL-D(D) / SEC *(illustrative; hypervisor alone never claims ASIL-D)* | `G3` + `G4` (+ `G1` bounded safe-state assertion only; no direct actuation) | `VAR-CEV-001`: single physical central HCP; `VAR-PSUV-001`: three physical HCPs federated via `ECU-SY-SAFE`; `VAR-CVAN-001`: fleet partition manifest | [book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md](../01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md) — **authored** |
| `ECU-EN-PYRO` | HV Pyrotechnic Fuse / Cell-Contact Disconnect Controller | `DERIVED` · [UN R100 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | `EDGE-LOCAL` (`SAFETY-ISLAND` class adjacent to HV pack junction) | Dual-µC lockstep main + independent safing MCU, capacitor-backed firing loop, HSM | Hardwired crash-signal AND gate from `ECU-CH-SRS`/`SAFETY-ISLAND`; squib diagnostics; CAN FD status to `ECU-PT-BMS` | ASIL-D / SEC *(illustrative)* | `G1` (+ `G4` post-crash isolation cross-check via `ECU-EN-IMD`) | `VAR-CEV-001`: 400 V single pyrofuse; `VAR-PSUV-001`: 800 V dual pyro / cell-contact channel; `VAR-CVAN-001`: 400 V / 48 V option with pyrofuse omitted | [book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md](../01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md) — **authored** |
| `ECU-EN-48VDC` | 48 V / 12 V Bidirectional DC-DC & Power-Net Supervisor | `DERIVED` · [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-26 | `EDGE-LOCAL` | ASIL-D lockstep MCU + bidirectional buck-boost power stage + eFuse drivers | E2E/SecOC CAN FD power arbitration; hardwired comparator overcurrent/PWM inhibit; LIN/SPI eFuse interface | ASIL-B(D) / SEC *(illustrative)* | `G1` (+ `G4` independent power-net cross-check, `G2`/`G3` arbitration inputs) | `VAR-CEV-001`: optional 48 V mild-hybrid/active chassis pack; `VAR-PSUV-001`: full bidirectional with 48 V BSG + active roll/chassis; `VAR-CVAN-001`: fleet LV load budget option | [book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md](../01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md) — **authored** |
| `ECU-BD-AGS` | Active Grille Shutter / Active Aerodynamics Controller | `DERIVED` · [UN R154 (light-vehicle emissions / energy efficiency)](https://eur-lex.europa.eu/eli/reg/2026/1130/oj), [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | `EDGE-LOCAL` (front-fascia smart edge node, fail-open default) | QM/ASIL-B automotive MCU + LIN/CAN FD transceiver + motor driver *(illustrative)* | LIN 2.2A / CAN FD to `ZCU-FL`; UDS via `ZCU-FL` gateway *(illustrative / assumption)* | QM / ASIL-A *(illustrative; no safety actuator loop)* | `G2` (+ `G5` certified supplier actuator module where packaged; fail-open default) | `VAR-CEV-001`: optional aero shutter; `VAR-PSUV-001`: active grille + air-flap; `VAR-CVAN-001`: commercial aero package *(assumption)* | [ecu-bd-ags.md](../01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md) |

---

## 6. Boundary rationale and intentional non-splits (discovery §2.2, §3)

| Proposed ID | Nearest existing 153 ID | Why a separate canonical boundary is required |
|---|---|---|
| `ECU-D1-OBM` | `ECU-PT-ECM` / `ECU-PT-PCM` / `ECU-PT-SCR` | UN R180 OBM/EVP status, NOx/PM monitoring, driver warning and harmonised inducement are approval-level obligations tracing across ECM, aftertreatment and the OBD port; ZCU-hosted actuator drivers cannot own type-approved OBM diagnostics (D1 G-03). |
| `ECU-CH-HYDF` | `ECU-CH-BBW` / `ECU-CH-BBW-RED` | UN R13-H 02 ETBS/EMS energy reserve, 8+1 brake applications and 60 s emergency deceleration are a distinct hydraulic/energy hardware and homologation chain from the primary booster and clamp backup. |
| `ECU-AD-DSSAD` | `ECU-SY-EDR` | EDR is crash/event data; DSSAD under UN R157 Rev.1 clause 8 is an ADS-specific regulatory recorder with distinct data elements, access control and sealing. |
| `ECU-AD-ODD` | `ECU-AD-ADS` / `ECU-AD-MAP` / `ECU-AD-DMS` | ODD boundary and SOTIF trigger-condition monitoring are a system-level supervisor spanning map, sensors, DMS and AEBS/ADS arbitration; no single existing vECU owns the ISO 21448:2022 + ISO 34503:2023 + UN R157 evidence chain. |
| `ECU-D8-SOVD` | `ECU-SY-DCM` / `ECU-NW-DIAG` | UDS/DoIP vs SOVD differ in transport, discovery (DNS-SD/mDNS), API semantics (ISO 17978) and TLS security context; AUTOSAR AP makes the Diagnostic Manager an SOVD Server. |
| `ECU-EN-MCS` / `ECU-EN-V2G` | `ECU-EN-OBC` / `ECU-EN-CCM` / `ECU-EN-V2L` | IEC TS 63379 coupler/cable safety and IEEE 1547 DER grid interconnection require certification artefacts distinct from AC onboard charging and V2L appliance output. |
| `ECU-EN-IMD` | `ECU-PT-BMS` / `ECU-PT-HV-JB` | UN R100 explicitly defines an on-board isolation resistance monitoring system; IMD calibration is distinct from HVIL window comparators and contactor weld detection. |

**Evaluated and intentionally NOT split (discovery §2.2):**
- **Cell-contact / thermal valve actuators:** cell-contact opening is assigned to `ECU-EN-PYRO` and the `ECU-PT-HV-JB` contactor path; pump and multi-port valve actuation remain with `ECU-EN-COOLP` and `ECU-EN-TSUP` (no `ECU-EN-MPV`).
- **Off-board SECC / charge-station controller:** `ECU-EN-ISO15118` is the in-vehicle EVCC role; SECC is outside the vehicle boundary.
- **Additional physical HPC nodes:** covered parametrically by `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` plus `ECU-NW-HCPM`; no per-HPC duplicate IDs.

---

## 7. Namespace-collision and alias notes

| Token pair / alias | Collision risk | Canonical resolution |
|---|---|---|
| `ECU-CH-CA` vs `ECU-AD-CA` | Both 153-entry rows denote "Collision Avoidance"; discovery §4 recommends MERGE into one canonical function with HPC planning + safety-island evaluator decomposition (ISO 26262-9). | **Both rows remain in the 172 census** until a future coordinated retirement; treat as a functional duplication, not two independent safety functions. `ECU-AD-ODD` cross-links both without adding another CA ID. |
| `ECU-ZC-REF` vs `ZCU-FL/FR/RL/RR` | Legacy zone-controller reference package duplicates the four canonical ZCU IDs; discovery §4 recommends MERGE into `ZCU-FL`..`ZCU-RR`. | `ECU-ZC-REF` is a **software baseline on `ZCU-FL` (`G2` only)** with no independent `G1`/`G4` path, not a second hardware controller; see [ecu-zc-ref.md](../01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md) §1.2. |
| `ECU-AD-SAFETY-ISLAND` | Longer token appears in [103-adas-fail-operational-mrm](../01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/specification.md) feature artefacts and audits. | **Role alias, not a census row.** Canonical host token is `SAFETY-ISLAND`; the D3 functions hosted there are `ECU-AD-CA` and `ECU-AD-CTRL`. No 173rd ID is introduced. |
| `ECU-SY-DCM` / `ECU-NW-DIAG` / `ECU-D8-SOVD` | UDS/DoIP router and DCM overlap; SOVD is a distinct endpoint role. | MERGE UDS/DoIP ownership into `ECU-SY-DCM`; route SOVD to `ECU-D8-SOVD`; `0x27`/`0x29` and TLS coexistence policy is open (discovery §7.2). |
| `ECU-EN-V2L` / `ECU-EN-V2G` | Pre-existing `V2L` ID bundled grid export. | SPLIT: `ECU-EN-V2L` narrowed to appliance output before `ECU-EN-V2G` sign-off (discovery §7.2); both remain distinct rows. |
| `ECU-SY-EDR` / `ECU-AD-DSSAD` | Tamper-evident storage and event retention overlap. | KEEP-V both with distinct storage/retention contracts; ALKS/DSSAD evidence belongs to `ECU-AD-DSSAD`. |
| `ECU-CH-SRS` / `ECU-CH-CRASH` / `ECU-CH-PED-PROT` / `ECU-EN-PYRO` | Occupant squibs, crash sensing, hood pyro and HV pyrofuse loops are distinct firing chains. | REPARENT crash sensor interface and hood pyro firing channel into `ECU-CH-SRS` / `SAFETY-ISLAND`; `ECU-EN-PYRO` owns only the HV pyrofuse / cell-contact loop. |

---

## 8. Production-reality summary from discovery §4 (KEEP-V / MERGE / REPARENT / VARIANT)

Codes: **KEEP-V** = canonical vECU / function anchor, never a separate metal BOM count; **MERGE** = consolidate into the named production owner; **REPARENT** = move host / safety / regulatory boundary to the named island, owner or new ID; **VARIANT** = packaging / derivative label only, not a standalone default ECU. **SPLIT** is listed explicitly where discovery §4 calls for a boundary split.

| Code | Existing 153 IDs | Production / architectural treatment | New-ID hook |
|---|---|---|---|
| **KEEP-V** | `ECU-PT-PCM`, `ECU-PT-HCU`, `ECU-PT-SSS`, `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-PT-FUEL` | Merged packaging variant for `PCM`; `HCU`/`SSS` declared as software functions on `VCU`/`ECM`; actuator drivers retained as vECUs under ZCU hosting while homologated emissions diagnostics stay with `ECM`/`PCM` | `ECU-D1-OBM` (regulatory diagnostics owner) |
| **KEEP-V** | `ECU-CH-EBCM`, `ECU-CH-PED`, `ECU-CH-BBW-RED`, `ECU-CH-ASUS`, `ECU-CH-SCM`, `ECU-CH-CDC`, `ECU-CH-ARS`, `ECU-CH-CAMB`, `ECU-CH-TPMS` | `EBCM` is sole production metal for merged ABS/TCS/ESC/HSA; pedal simulator and BBW backup are packaging variants; chassis platform controllers re-run OEM HARA; TPMS warning supervision split from QM RF sensing | `ECU-CH-HYDF`, `ECU-CH-SBW` |
| **KEEP-V** | `ECU-AD-LKA`, `ECU-AD-ACC`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-NV`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-RC`, `ECU-AD-FR`, `ECU-AD-SVC`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-USS`, `ECU-AD-MAP`, `ECU-AD-DC` | Functional/virtual allocations on ~5-7 physical perception/fusion/parking groups, not 22 metal ECUs; sensor hardware retained, derived views merged into `ECU-AD-SF` where combined; `ADS` kept as L3/L4 functional superset | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-AD-GNSS` |
| **KEEP-V** | `ECU-BD-LCM`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-CLIM-Z`, `ECU-BD-HVAC`, `ECU-BD-SRF`, `ECU-BD-SUNSH` | Lighting supervisor with edge matrix drivers; `CLIM-Z` multi-zone control owner and `HVAC` air-handling unit; roof glass vs sunshade actuator differentiation | `ECU-BD-AGS` |
| **KEEP-V** | `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-MFM`, `ECU-IF-ECL`, `ECU-IF-TEL`, `ECU-IF-WIFI`, `ECU-IF-DKEY`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MIC`, `ECU-IF-AMP`, `ECU-IF-ANC` | Hosted as vECUs/VMs on `HPC-COCKPIT`; TCU integrates 5G/GNSS/Wi-Fi/BT; eCall AECS standalone only where packaged; front-end sensors kept separate from DSP functions | `ECU-IF-UWB` |
| **KEEP-V** | `ECU-EN-V2L`, `ECU-EN-REGEN`, `ECU-EN-ISO15118`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-TSUP`, `ECU-EN-CCM`, `ECU-PT-HV-JB`, `ECU-EN-WPT`, `ECU-EN-SOLAR` | `TSUP` sole thermal arbitrator; shared HVIL/precharge ownership contract between `CCM` and `HV-JB`; `ISO15118` in-vehicle EVCC with TLS 1.2 (-2) / TLS 1.3 (-20) split; `WPT`/`SOLAR` variant-gated | `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-EN-IMD`, `ECU-EN-PYRO`, `ECU-EN-48VDC` |
| **KEEP-V** | `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` | KEEP-V service partitions on `HPC-CENTRAL`; `TSYNC` corrected for dual-domain hot standby, IWF and static external port config; HPCs as virtual domain anchors with per-variant physical mapping | `ECU-NW-10T1S`, `ECU-NW-CANXL`, `ECU-NW-HCPM` |
| **KEEP-V** | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-VHM`, `ECU-SY-EDR` | Hardware primitives and AUTOSAR BSW vECUs distributed across HPC/ZCU hosts; V-UCM vs UCM traceability with `kCancelling`; distinct VHM/EDR storage and retention contracts | `ECU-D8-SOVD`, `ECU-AD-DSSAD` |
| **MERGE** | `ECU-PT-FIC`; `ECU-PT-TMS`; `ECU-CH-ABS`, `ECU-CH-ESC`, `ECU-CH-TCS`, `ECU-CH-HSA`, `ECU-CH-VDC`; `ECU-CH-CA` + `ECU-AD-CA`; `ECU-BD-DOOR`; `ECU-BD-SEAT`; `ECU-BD-HVAC` control logic; `ECU-BD-BCM`; `ECU-IF-VR`/`GEST`/`MIC`/`AMP`/`AUD`/`ANC` DSP; `ECU-ZC-REF`; `ECU-NW-DIAG` UDS/DoIP; `ECU-SY-SEC` + `ECU-SY-SOC` correlation | Into `ECU-PT-ECM`/`PCM`, `ECU-EN-TSUP`, `ECU-CH-EBCM`/`SAFETY-ISLAND`, one canonical CA function, per-corner `ECU-BD-DCM-FL/FR/RL/RR`, per-seat `ECU-BD-SCM-D/P/R`, `ECU-BD-CLIM-Z`, `ZCU-FL`, `ECU-IF-ICU`/`AMP`, `ZCU-FL`..`ZCU-RR`, `ECU-SY-DCM`, and a single correlator unless a distinct SIEM gateway is packaged | `ECU-D8-SOVD`, `ECU-AD-ODD` |
| **REPARENT** | `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-PT-FUEL`; `ECU-CH-CRASH`, `ECU-CH-PED-PROT`; `ECU-BD-RLS`; `ECU-AD-MAP` GNSS/RTK integrity; `ECU-IF-TEL`/`WIFI`/`DKEY` UWB anchor cluster; `ECU-EN-WPT` FOD/LOD; `ECU-NW-TSYNC` GNSS/RTK; `ECU-SY-VHM`/`EDR` DSSAD | Regulatory diagnostics to `ECU-PT-ECM`/`PCM` + `ECU-D1-OBM`; crash sensors and hood pyro firing to `ECU-CH-SRS`/`SAFETY-ISLAND`; `RLS` integrity to decision/actuation path with QM/ASIL-A sensor downgrade; positioning integrity to `ECU-AD-GNSS`; anchor cluster to `ECU-IF-UWB`; FOD/LOD to `ECU-EN-WPTFOD`; DSSAD to `ECU-AD-DSSAD` | `ECU-D1-OBM`, `ECU-AD-GNSS`, `ECU-IF-UWB`, `ECU-EN-WPTFOD`, `ECU-AD-DSSAD` |
| **VARIANT / SPLIT** | `ECU-PT-FIC`, `ECU-PT-PCM`, `ECU-PT-TCM`, `ECU-PT-EAXLE`, `ECU-PT-ISG`, `ECU-CH-PED`, `ECU-CH-BBW-RED`, `ECU-IF-ECL`, `ECU-EN-WPT`, `ECU-EN-SOLAR`; `ECU-EN-V2L` (SPLIT) | Packaging/derivative labels rather than standalone default ECUs: mechatronic `TCM`, integrated `eAxle`, 48 V BSG vs HV ISG, standalone AECS, variant-gated WPT/solar; `V2L` narrowed to appliance output while grid export moves to `ECU-EN-V2G` | `ECU-EN-V2G`, `ECU-EN-48VDC`, `ECU-CH-HYDF`, `ECU-CH-SBW`, `ECU-EN-MCS`, `ECU-NW-HCPM`, `ECU-EN-PYRO`, `ECU-BD-AGS` |

---

## 9. Placement and dossier-gate diagrams

**Figure 1 — 19 DERIVED additions mapped onto the canonical host fabric (gate primary in label).**

```mermaid
flowchart LR
  subgraph HOSTS_G1["SAFETY ISLAND AND EDGE LOCAL G1 G4"]
    HYDF["ECU-CH-HYDF - G1 hydraulic fallback"]
    SBW["ECU-CH-SBW - G1 steer by wire"]
    DSSAD["ECU-AD-DSSAD - G4 sealed recorder"]
    MCS["ECU-EN-MCS - G1 MCS charge edge"]
    V2G["ECU-EN-V2G - G1 AC V2G DER"]
    FOD["ECU-EN-WPTFOD - G1 FOD LOD"]
    IMD["ECU-EN-IMD - G1 isolation monitor"]
    FCU["ECU-PT-FCU - G1 fuel cell system"]
    PYRO["ECU-EN-PYRO - G1 HV pyrofuse"]
    DCDC48["ECU-EN-48VDC - G1 48 V power net"]
    AGS["ECU-BD-AGS - G2 active aero edge"]
  end
  subgraph ZONES["ZCU FL FR RL RR G2"]
    T1S["ECU-NW-10T1S - G2 PLCA rim bridge"]
    UWB["ECU-IF-UWB - G2 UWB anchor cluster"]
  end
  subgraph HPCS["HPC CENTRAL ADAS COCKPIT G3 G4"]
    OBM["ECU-D1-OBM - G3 OBM IUPR EVP"]
    ODD["ECU-AD-ODD - G3 G4 ODD SOTIF MRM"]
    SOVD["ECU-D8-SOVD - G3 SOVD server"]
    CANXL["ECU-NW-CANXL - G3 G4 CAN XL bridge"]
    HCPM["ECU-NW-HCPM - G3 G4 hypervisor FFI"]
    GNSS["ECU-AD-GNSS - G3 multi band RTK"]
  end
  HYDF --> ODD
  SBW --> ODD
  ODD --> DSSAD
  OBM --> SOVD
  MCS --> IMD
  V2G --> IMD
  FOD --> MCS
  PYRO --> DSSAD
  DCDC48 --> T1S
  T1S --> HCPM
  UWB --> HCPM
  CANXL --> HCPM
  SOVD --> HCPM
  GNSS --> ODD
```

**Figure 2 — Wave B dossier gate progression and planning state.**

```mermaid
stateDiagram-v2
  state "CATALOGUE GAP DETECTED" as GAP
  state "PRIMARY STANDARD ANCHOR VERIFIED" as ANCHOR
  state "DISTINCT BOUNDARY PASS" as BOUNDARY
  state "P0 AUTHORED 8" as P0A
  state "P1 AUTHORED 7" as P1A
  state "P2 AUTHORED 3" as P2A
  state "P2 AUTHORED 1 ECU-BD-AGS" as P2P
  state "MERGED INTO EXISTING ID" as MERGED
  [*] --> GAP
  GAP --> ANCHOR: "Primary UNECE ISO IEC IEEE AUTOSAR URL checked"
  ANCHOR --> MERGED: "Existing 172 ID owns the function"
  ANCHOR --> BOUNDARY: "Separate hardware or certification chain"
  BOUNDARY --> P0A: "Regulatory or safety blocker"
  BOUNDARY --> P1A: "Series adoption or architecture gap"
  BOUNDARY --> P2A: "Variant or forward looking superset authored"
  BOUNDARY --> P2P: "Variant gated dossier not yet authored"
  P0A --> [*]
  P1A --> [*]
  P2A --> [*]
  P2P --> [*]
  MERGED --> [*]
```

---

## Reality Cross-Check

| Claim | Source | Engineering note |
|---|---|---|
| 19 canonical IDs are missing from the 153 baseline under the absence, boundary and anchor tests | [Missing ECU discovery §1-§2](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md), [153-entry master catalogue](./ecu-master-catalogue.md), [coverage manifest](../01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) | Census becomes `153 + 19 = 172` (`165 ECU-*`, `4 ZCU-*`, `3 HPC-*`); all 19 of 19 Wave B dossiers authored on 2026-12-27. |
| UN R180 OBM/EVP, IUPR, WP.29/2026/157 and 2,400 km no-repair start prevention create a distinct emissions-supervisor boundary | [UN R180 OBM/EVP](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), accessed 2026-12-26; [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), accessed 2026-12-26; [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | `ECU-D1-OBM` owns type-approved diagnostic status; exact market applicability and grandfathering remain approval-authority decisions *(assumption)*. |
| UN R13-H 02 ETBS/EMS, UN R157 Rev.1 DSSAD, ISO 17978 SOVD, IEC TS 63379 MCS and IEEE 1547 DER require distinct approval or interface artefacts | [UN R13-H 02](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), accessed 2026-12-26; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26; [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), accessed 2026-12-26; [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975), accessed 2026-12-26; [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), accessed 2026-12-26 | Justifies `ECU-CH-HYDF`, `ECU-AD-DSSAD`, `ECU-D8-SOVD`, `ECU-EN-MCS` and `ECU-EN-V2G`; no vehicle-level HARA/TARA or grid-code matrix is asserted here. |
| G1-G5 placement gates bind safety-relevant loops local and keep central HPC for fusion, orchestration and external protocols | [SDV architecture overview §4](./sdv-architecture-overview.md), [D7 domain derivation §1](../01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md), [D8 domain derivation §4](../01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md) | `G1`/`G4` hosts `HYDF`, `SBW`, `DSSAD`, `MCS`, `V2G`, `WPTFOD`, `IMD`, `FCU`, `PYRO`, `48VDC`; `G2` hosts `10T1S`, `UWB`, `AGS`; `G3` hosts `OBM`, `ODD`, `SOVD`, `CANXL`, `HCPM`, `GNSS`. |
| Variant applicability is a superset mapping, not a production BOM assertion | [Variant matrix](../01b-vehicle-variants/variant-matrix.md), [discovery §7.3](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` rows are *(assumption)* where the baseline variant matrix predates these IDs; `ECU-EN-MCS` targets a Class 6-8 HDV programme outside those three archetypes. |
| The 172-entry census retains virtual, merged and variant rows by design | [Discovery §4](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md), [ECU-ZC-REF dossier §1.2](../01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md), [103 MRM specification](../01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/specification.md) | `ECU-CH-CA`/`ECU-AD-CA`, `ECU-ZC-REF`, `ECU-SY-SEC`/`ECU-SY-SOC`, `ECU-NW-DIAG`/`ECU-SY-DCM` and `ECU-PT-FIC`/`ECU-PT-TMS` remain KEEP-V/MERGE candidates; `ECU-AD-SAFETY-ISLAND` is a role alias and adds no row. |

---

## References

1. [UN R180 OBM/EVP press release](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution) — accessed 2026-12-26.
2. [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf) — accessed 2026-12-26.
3. [UN R83 Revision 5 Amendment 17 (Annex 11 IUPR)](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) — accessed 2026-12-26.
4. [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) — accessed 2026-12-26.
5. [CharIN Megawatt Charging System](https://www.charin.global/technology/mcs/) — accessed 2026-12-26.
6. [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) — accessed 2026-12-26.
7. [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) — accessed 2026-12-26.
8. [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/) — accessed 2026-12-26.
9. [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) — accessed 2026-12-26.
10. [ISO 19363:2020](https://www.iso.org/standard/73547.html) — accessed 2026-12-26.
11. [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059) — accessed 2026-12-26.
12. [ISO 5474-4:2025 preview](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf) — accessed 2026-12-26.
13. [UN R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf) — accessed 2026-12-26.
14. [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) — accessed 2026-12-26.
15. [GRVA-19-25e EMS definition](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf) — accessed 2026-12-26.
16. [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf) — accessed 2026-12-26.
17. [UN R157 clause 8 DSSAD draft](https://wiki.unece.org/download/attachments/140711890/UNR157-12-08-Rev1.pdf?api=v2) — accessed 2026-12-26.
18. [ISO 21448:2022](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
19. [ISO 34503:2023](https://www.iso.org/standard/78952.html) — accessed 2026-12-26.
20. [ISO 17978-1:2026](https://www.iso.org/standard/85133.html) — accessed 2026-12-26.
21. [ISO 17978-2:2026](https://www.iso.org/standard/86586.html) — accessed 2026-12-26.
22. [ISO 17978-3:2026](https://www.iso.org/standard/86587.html) — accessed 2026-12-26.
23. [AUTOSAR AP SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) — accessed 2026-12-26.
24. [ASAM SOVD](https://www.asam.net/standards/detail/sovd) — accessed 2026-12-26.
25. [IEEE 802.3cg-2019](https://standards.ieee.org/ieee/802.3cg/7308/) — accessed 2026-12-26.
26. [IEEE 802.3da-2026](https://standards.ieee.org/ieee/802.3da/10282/) — accessed 2026-12-26.
27. [IEEE 10BASE-T1S and IEEE 1722 OEM EE-Architecture presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf) — accessed 2026-12-26.
28. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) — accessed 2026-12-26.
29. [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) — accessed 2026-12-26.
30. [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event) — accessed 2026-12-26.
31. [CCC Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/) — accessed 2026-12-26.
32. [CCC UWB spectrum regulatory position](https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf) — accessed 2026-12-26.
33. [UN R116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) — accessed 2026-12-26.
34. [ISO 23150-1:2026](https://www.iso.org/standard/87975.html) — accessed 2026-12-26.
35. [ISO 23150-20:2026](https://www.iso.org/standard/87976.html) — accessed 2026-12-26.
36. [RTCM publications (10403.3)](https://www.rtcm.org/publications) — accessed 2026-12-26.
37. [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515) — accessed 2026-12-26.
38. [UN R100 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf) — accessed 2026-12-26.
39. [EUR-Lex UN R100 isolation limits](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ:L:2011:057:0054:0085:EN:PDF) — accessed 2026-12-26.
40. [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) — accessed 2026-12-26.
41. [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf) — accessed 2026-12-26.
42. [EUR-Lex UN R134](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng) — accessed 2026-12-26.
43. [UN R79 04 series (EUR-Lex 2025/3)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) — accessed 2026-12-26.
44. [UN R79 03 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf) — accessed 2026-12-26.
45. [AUTOSAR R26-11 release](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) — accessed 2026-12-26.
46. [AUTOSAR AP EXP Platform Design R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26.
47. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
48. [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) — accessed 2026-12-26.
49. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26.
50. [UN R154 (EUR-Lex 2025/1871)](https://eur-lex.europa.eu/eli/reg/2025/1871/oj) — accessed 2026-12-26.

**Repository baseline (accessed 2026-12-26):** [153-entry master catalogue](./ecu-master-catalogue.md) · [SDV architecture overview](./sdv-architecture-overview.md) · [Variant matrix](../01b-vehicle-variants/variant-matrix.md) · [Missing ECU discovery](../01d-domain-ecu-vmodel/audits/missing-ecu-discovery.md) · [Coverage manifest](../01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md) · [Deep-research protocol](../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [103-adas-fail-operational-mrm specification](../01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/specification.md).
