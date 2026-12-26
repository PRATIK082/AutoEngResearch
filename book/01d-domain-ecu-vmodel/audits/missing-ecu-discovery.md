# Missing ECU / vECU Discovery — Beyond the 153-Entry Canonical Catalogue

**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Owner:** A30 (exclusive file ownership: this report only)  
**Evidence date:** `accessed 2026-12-26` on every cited primary/public URL  
**Baseline:** [153-entry ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (146 `ECU-*` + 4 `ZCU-*` + 3 `HPC-*`), [D1-D8 web-evidence README](../web-evidence/README.md) and all 8 `web-evidence/0*.md` gap ledgers, [deep-research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [audit index](./README.md).

---

## 1. Scope, method and evidence provenance

### 1.1 Objective

Identify real automotive / SDV ECUs, vECUs, domain controllers and compute nodes that are **absent** from the 153 canonical IDs, rank them for Wave B dossier creation, and separate genuine missing controllers from IDs in the 153 that are virtual, redundant or merged in production.

### 1.2 Method

1. Enumerated all 153 canonical IDs and their D1-D8 domain assignment from the master catalogue.
2. Read all 8 domain gap ledgers (`../web-evidence/01-powertrain-propulsion.md` through `08-safety-cyber-ota-diagnostics.md`) and extracted every omission, regulatory-mismatch and packaging-consolidation finding.
3. Performed **>=8 websearch calls** plus direct primary-source retrieval against UNECE / EUR-Lex, ISO, IEC, IEEE SA, AUTOSAR, ASAM, SAE, CCC, CharIN and RTCM. All cited URLs were reached and checked on 2026-12-26; no local-only path is linked.
4. Applied a three-part inclusion test before proposing an ID:
   - **Absence test:** no existing ID in the 153 owns the function, safety case or regulatory artefact.
   - **Boundary test:** the function has a distinct hardware boundary, certification owner or safety/regulatory evidence chain that cannot be closed by merely amending a neighbouring dossier.
   - **Anchor test:** at least one real, accessible primary standard or regulation defines the interface, behaviour or approval basis.

### 1.3 Status and priority legend

| Field | Values |
|---|---|
| Status | `Production` (series vehicles / type approval in force); `Production-emerging` (series introduction or type approval active in 2026, volume programme-gated); `Forward-looking` (standard-complete or specification-stage, low-volume / commercial-vehicle / programme-gated) |
| Priority | `P0` = launch Wave B dossier immediately; `P1` = launch after P0 catalogue gate; `P2` = optional variant / architecture-superset dossier |
| Host group | `D1` Powertrain, `D2` Chassis, `D3` ADAS, `D4` Body, `D5` Infotainment, `D6` Energy/Charging/Thermal, `D7` Zonal/HPC/Networking, `D8` Safety/Cyber/OTA/Diagnostics |
| Thresholds | All numeric limits not explicitly quoted from a cited document are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF and timing/electrical evidence |

### 1.4 Guardrails

Proposed IDs are **provisional** until the main agent approves and integrates them into the canonical catalogue. All proposed IDs follow the existing `ECU-<DOM>-<CODE>` convention and have been checked for zero collisions against the 153. Dossier authors must keep Mermaid labels in quoted ASCII, avoid forbidden exact-token proprietary organisation names, and mark all unverified numeric thresholds *(illustrative)* / *(assumption)*.

---

## 2. Ranked discovery table (19 proposed canonical IDs)

Sorted by priority then rank. Every URL carries `accessed 2026-12-26`.

| Rank | Proposed ID | Canonical name | Norm / standard anchor (real URL, accessed 2026-12-26) | Status | Host group | Rationale vs 153 | Priority | Web evidence |
|---:|---|---|---|---|---|---|---|---|
| 1 | `ECU-D1-OBM` | On-Board Monitoring (OBM), IUPR & Environmental Vehicle Passport Supervisor vECU | [UN R180 OBM/EVP](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), accessed 2026-12-26; [ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), accessed 2026-12-26; [UN R83 Annex 11 IUPR](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | Production-emerging | D1 | D1 gap G-12: OBM status, NOx/PM time-resolved signals, IUPR counters, driver warnings and 2,400 km use-limit inducement have no regulatory owner; ZCU-hosted emissions actuators cannot own type-approved OBD/OBM diagnostics ([G-03](../web-evidence/01-powertrain-propulsion.md)) | P0 | UNECE 2026-03-11 press release defines OBM + EVP and 2,400 km no-repair start prevention; WP.29/2026/157 §7.3 OBM NOx/PM status, Annex 5 warnings/inducement; UN R83 Annex 11 IUPR 0.1 floor |
| 2 | `ECU-EN-MCS` | Megawatt Charging System (MCS) Controller | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975), accessed 2026-12-26; [CharIN MCS](https://www.charin.global/technology/mcs/), accessed 2026-12-26; [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), accessed 2026-12-26 | Forward-looking | D6 | No 153 ID covers >1 MW DC conductive charging; `ECU-EN-OBC` is 3.7-11 kW AC and `ECU-EN-CCM` is CCS charge-port control; MCS needs its own coupler, thermal-managed cable, isolation and 1,250 V / 3,000 A class safety case | P0 | CharIN MCS page: 1,250 V / 3,000 A DC, Ethernet + ISO/IEC 15118-20, V2X bidirectional, Class 6-8 HDV; IEC TS 63379:2026 couplers/cable assemblies; ISO Amd 1 adds MCS service |
| 3 | `ECU-EN-V2G` | AC V2G / DER Bidirectional Grid Controller | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), accessed 2026-12-26; [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), accessed 2026-12-26; [ISO 15118-20:2022](https://www.iso.org/standard/77845.html), accessed 2026-12-26 | Forward-looking | D6 | D6 gap G-D6-04: `ECU-EN-V2L` bundles V2L and V2G although AC grid export needs DER interconnection, anti-islanding and utility settings that ISO 15118-20 alone does not provide ([G-D6-04](../web-evidence/06-energy-charging-thermal.md)) | P0 | ISO 15118-20:2022/Amd 1:2026 formal title adds "AC DER service"; IEEE 1547-2018 specifies DER-to-EPS interconnection and interoperability; D6 verdict lists V2G grid services as standards-complete but ecosystem-gated |
| 4 | `ECU-EN-WPTFOD` | WPT Foreign-Object / Living-Object Detection (FOD/LOD) Safety Controller | [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), accessed 2026-12-26; [ISO 19363:2020](https://www.iso.org/standard/73547.html), accessed 2026-12-26; [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059), accessed 2026-12-26; [ISO 5474-4:2025 preview](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf), accessed 2026-12-26 | Forward-looking | D6 | D6 gap G-D6-02: `ECU-EN-WPT` describes the power-transfer ECU, but FOD/LOD trip is a separate safety-case-driven sensor/actuator chain (field-decay, metal and living-object classification) with its own independence argument | P0 | SAE J2954_202408 sets WPT safety/EMF/interoperability criteria; ISO 19363:2020 and IEC 61980-3:2022 cover MF-WPT safety and supply equipment; ISO 5474-4:2025 covers functional and safety requirements for WPT |
| 5 | `ECU-CH-HYDF` | Hydraulic Fallback / ETBS Energy-Reserve Controller | [UN R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), accessed 2026-12-26; [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26; [GRVA-19-25e EMS definition](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf), accessed 2026-12-26 | Production | D2 | D2 gaps G2/G3: `ECU-CH-BBW-RED` models only an independent clamp path, while first-generation BBW uses hydraulic fallback and UN R13-H 02 ETBS mandates a monitored Electrical Energy Management System, 8+1 applications, warning ladder and 60 s emergency function ([G2/G3](../web-evidence/02-chassis-braking-dynamics.md)) | P0 | UN R13-H 02 series Annex 4 Part B and para 2.33 define ETBS and EMS; EUR-Lex 42026X0502 publishes the 02-series type-approval gate; GRVA-19-25e defines EMS as part of/used by ETBS |
| 6 | `ECU-AD-DSSAD` | Data Storage System for Automated Driving (DSSAD) vECU | [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26; [UN R157 clause 8 DSSAD draft](https://wiki.unece.org/download/attachments/140711890/UNR157-12-08-Rev1.pdf?api=v2), accessed 2026-12-26 | Production | D3 | No 153 ID owns the regulator-mandated automated-driving data recorder. `ECU-SY-EDR` records crash/EDR data, not ALKS activation, transition demand, takeover and minimum-risk-manoeuvre evidence; DSSAD has distinct retention, access and sealing rules | P0 | UN R157 Rev.1 clause 8 requires every ALKS vehicle to be fitted with a DSSAD; DSSAD records ADS status, transition demands and MRM events for post-incident authority readout |
| 7 | `ECU-AD-ODD` | ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU | [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26; [ISO 34503:2023](https://www.iso.org/standard/78952.html), accessed 2026-12-26; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26 | Production-emerging | D3 | D3 gaps G6/G7/G8/G12: no ID owns ODD boundary evaluation, trigger-condition/SOTIF monitoring, AEBS-vs-ADS arbitration or driver-availability escalation as a system-level supervisor; `ECU-AD-MAP` covers map staleness only and `ECU-AD-DMS` is not an ASIL-D fallback proof ([G6-G12](../web-evidence/03-adas-autonomous-driving.md)) | P0 | ISO 21448:2022 SOTIF argument framework; ISO 34503:2023 ODD taxonomy and definition format; UN R157 Rev.1 transition-demand/MRM and driver-availability requirements; UN R152 Supp. 6 AEBS deactivation while ADS active |
| 8 | `ECU-D8-SOVD` | Service-Oriented Vehicle Diagnostics (SOVD) Server vECU | [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), accessed 2026-12-26; [ISO 17978-2:2026](https://www.iso.org/standard/86586.html), accessed 2026-12-26; [ISO 17978-3:2026](https://www.iso.org/standard/86587.html), accessed 2026-12-26; [AUTOSAR AP SWS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26; [ASAM SOVD](https://www.asam.net/standards/detail/sovd), accessed 2026-12-26 | Production-emerging | D8 | `ECU-SY-DCM` and `ECU-NW-DIAG` own UDS `0x22`/`0x2E`/`0x29` and DoIP routing only; no ID owns the HTTP/TLS, DNS-SD/mDNS, self-describing SOVD endpoint for HPC and legacy ECUs demanded by D5 GAP-D5-13 and D8 G-D8-05 | P0 | ISO 17978-1/-2/-3:2026 define ExVe-aligned SOVD principles, use cases and API; AUTOSAR SWS_DM_01370..01373 mandate Diagnostic Manager as SOVD Server with DNS-SD/mDNS and TLS; ASAM SOVD defines unified HPC/ECU diagnostic API |
| 9 | `ECU-NW-10T1S` | 10BASE-T1S Multidrop Rim Bridge / Sensor-Ring Gateway | [IEEE 802.3cg-2019](https://standards.ieee.org/ieee/802.3cg/7308/), accessed 2026-12-26; [IEEE 802.3da-2026](https://standards.ieee.org/ieee/802.3da/10282/), accessed 2026-12-26; [IEEE 10BASE-T1S and IEEE 1722 OEM EE-Architecture presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf), accessed 2026-12-26 | Production-emerging | D7 | D7 gap G11: all 153 rim links are 100/1000BASE-T1 plus CAN FD/LIN; no multidrop 10 Mb/s PLCA bridge ID exists for the cost-down sensor/actuator ring with PoDL and IEEE 1722 S2S | P1 | IEEE 802.3cg-2019 defines 10 Mb/s single-pair PHY and multidrop operation; IEEE 802.3da-2026 enhances shared-medium multidrop mode; 2026 IEEE OEM presentation documents 10BASE-T1S and IEEE 1722 adoption |
| 10 | `ECU-NW-CANXL` | CAN XL Backbone / Diagnostic-Flash Bridge | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26; [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf), accessed 2026-12-26; [AUTOSAR R26-11 release event (CANsec on CAN XL)](https://www.autosar.org/news-events/release-event), accessed 2026-12-26 | Forward-looking | D7 | D7 gap G4: CAN XL is absent from D7 stack and BOM; volume rim stays CAN FD, but diagnostic/flash and future zonal trunks need a 2,048-byte, up-to-20 Mbit/s bridge with CANsec (`CiA 613-2`) rather than retrofitting `ECU-NW-CGW` | P1 | ISO 11898-1:2024 defines CAN XL data fields up to 2,048 byte; AUTOSAR CP SWS CAN XL Driver standardises the driver; R26-11 release event confirms CANsec on CAN XL support |
| 11 | `ECU-IF-UWB` | UWB Anchor Cluster / Secure-Ranging Controller | [CCC Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/), accessed 2026-12-26; [CCC UWB spectrum regulatory position](https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf), accessed 2026-12-26; [UN R116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), accessed 2026-12-26 | Production | D5 | D5 GAP-D5-03/11 and D4 G-06: `ECU-IF-WIFI` and `ECU-IF-DKEY` do not model distributed UWB anchors, CIR/STS integrity checks or distance-reduction attack mitigation; immobiliser type approval is a separate boundary from secure ranging | P1 | CCC Release 3.0 specifies BLE authentication plus UWB secure distance measurement with cryptographic parameters in secure elements; D5/D4 ledgers document physical-layer relay attacks and UN R116/R162 immobiliser scope |
| 12 | `ECU-AD-GNSS` | Multi-Band GNSS / RTK Positioning Controller | [ISO 23150-1:2026](https://www.iso.org/standard/87975.html), accessed 2026-12-26; [ISO 23150-20:2026](https://www.iso.org/standard/87976.html), accessed 2026-12-26; [RTCM publications (10403.4)](https://www.rtcm.org/publications), accessed 2026-12-26; [IEC 61108-1:2003](https://webstore.iec.ch/en/publication/4515), accessed 2026-12-26 | Production-emerging | D3 | `ECU-AD-MAP` bundles HD map with localisation and `ECU-NW-TSYNC` uses GNSS for the gPTP grandmaster; neither owns multi-band GNSS/RTK receiver integrity, correction-message authentication or spoofing/jamming supervision for ADS localisation | P1 | ISO 23150-1/-20:2026 define logical sensor-to-fusion and supportive sensor interfaces; RTCM 10403.4 defines differential GNSS correction messages; IEC 61108-1 defines GNSS receiver minimum performance; D3 G10 and D7 G3 expose the timing/localisation gap |
| 13 | `ECU-EN-IMD` | On-Board HV Isolation Resistance Monitoring Device (IMD) | [UN R100 Rev.3 / on-board isolation monitoring](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), accessed 2026-12-26; [EUR-Lex UN R100 isolation limits](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ:L:2011:057:0054:0085:EN:PDF), accessed 2026-12-26; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | Production | D6 | D1 calibration row 6 explicitly names "IMD calibration"; D1 G-09 and D6 G-D6-09 note that HVIL, contactor weld detection and isolation-resistance measurement are distinct functions, yet no 153 ID owns the on-board isolation resistance monitoring device defined by UN R100 | P1 | UN R100 defines "on-board isolation resistance monitoring system" between HV buses and electrical chassis; EUR-Lex R100 and ISO 6469-3:2021 fix 100 Ω/V DC and 500 Ω/V AC minimums; D6 ledgers confirm 100 Ω/V DC / 500 Ω/V AC class B2 limits |
| 14 | `ECU-PT-FCU` | Hydrogen Fuel-Cell System Controller (FCU) | [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf), accessed 2026-12-26; [EUR-Lex UN R134](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng), accessed 2026-12-26 | Forward-looking | D1 | D1's 20 IDs cover ICE, HEV and BEV only; no ID covers FCEV stack air/hydrogen recirculation, purge, humidification and fault response mandated by UN R134 hydrogen-fuel safety | P1 | UN R134 Rev.1 governs safety-related performance of hydrogen-fuelled vehicles and hydrogen storage systems; EUR-Lex 2019/795 publishes the regulation |
| 15 | `ECU-CH-SBW` | Steer-by-Wire Actuator / Redundant Road-Wheel Controller | [UN R79 04 series (EUR-Lex 2025/3)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; [UN R79 03 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf), accessed 2026-12-26 | Production-emerging | D2 | `ECU-CH-EPS` covers hydraulic/electric power steering assist with mechanical column; no 153 ID owns mechanical-decoupled steer-by-wheel and road-wheel actuator redundancy, fail-operational steering fallback or R79 steering-control approval | P1 | UN R79 04 series (EUR-Lex 2025/3, Supplement 6 in force 2025-10) and 03 series define steering equipment approval including complex/advanced steering systems; D2 G1/G11 require per-goal FTTI and packaging-independence analysis |
| 16 | `ECU-NW-HCPM` | Central Compute / HCP Hypervisor FFI & Safety-Island Supervisor | [AUTOSAR R26-11 release](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), accessed 2026-12-26; [AUTOSAR AP EXP Platform Design R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), accessed 2026-12-26; [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | Forward-looking | D7 | D7 gaps G8/G9 and D5 GAP-D5-16: `HPC-CENTRAL`/`HPC-ADAS`/`HPC-COCKPIT` are virtual domains while production E/E uses multiple physical HCPs; no ID owns cross-VM CPU/GPU/DMA/IOMMU budget enforcement, shared-cache FFI evidence or safety-island arbitration | P2 | AUTOSAR R26-11 and AP Platform Design document mixed-criticality partitioning; ISO 26262-9:2018 Clause 5.4.9 Table 1 and Clause 7 constrain requirement decomposition and dependent-failure analysis; D7 G9 forbids claiming ASIL-D from hypervisor alone |
| 17 | `ECU-EN-PYRO` | HV Pyrotechnic Fuse / Cell-Contact Disconnect Controller | [UN R100 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), accessed 2026-12-26; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | Production | D6 | D2 G12 and D1 G-09 expose post-crash HV de-energisation and cell-contact opening; `ECU-CH-SRS` controls occupant squibs and `ECU-PT-HV-JB` controls contactors, but no ID owns the pyrotechnic HV disconnect firing loop, its squib diagnostics and crash-signal independence | P2 | UN R100 Rev.3 sets post-crash electrical safety and isolation requirements; ISO 6469-3:2021 covers voltage class B electrical safety; D2 G12 requires explicit `SRS` / `ECU-EN-PWR` / D1 HV disconnect interface |
| 18 | `ECU-EN-48VDC` | 48 V / 12 V Bidirectional DC-DC & Power-Net Supervisor | [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), accessed 2026-12-26; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-26 | Production | D6 | `ECU-EN-DCDC` is HV-to-12 V only; D1 G-06 identifies 48 V BSG low-voltage MOS power stages and D2 G13 identifies 48 V active chassis actuators drawing >1.5 kW peak per axle, with no 48 V bus regulation/protection owner | P2 | UN R10 07-series EMC (in force 2025-06-12) and ISO 16750-2:2023 electrical loads bound the 48 V / 12 V interface; D1 G-06 and D2 G13 supply the packaging/supply evidence |
| 19 | `ECU-BD-AGS` | Active Grille Shutter / Active Aerodynamics Controller | [UN R154 (light-vehicle emissions / energy efficiency, EU 2026/1130)](https://eur-lex.europa.eu/eli/reg/2026/1130/oj), accessed 2026-12-26; [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | Production | D4 | D4 G-02 confirms persistent smart edge ECUs alongside ZCUs, but none of the 29 `ECU-BD-*` IDs or D1 IDs owns active grille shutter, air-flap or ride-height aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default | P2 | UN R154 / R83 set the CO2 and emissions test basis that motivates shutter control; D4 G-02 documents smart edge actuator nodes persisting under zonal consolidation |

### 2.1 Exact proposed ID list for Wave B dossier launch

```text
P0 (8): ECU-D1-OBM, ECU-EN-MCS, ECU-EN-V2G, ECU-EN-WPTFOD,
        ECU-CH-HYDF, ECU-AD-DSSAD, ECU-AD-ODD, ECU-D8-SOVD
P1 (7): ECU-NW-10T1S, ECU-NW-CANXL, ECU-IF-UWB, ECU-AD-GNSS,
        ECU-EN-IMD, ECU-PT-FCU, ECU-CH-SBW
P2 (4): ECU-NW-HCPM, ECU-EN-PYRO, ECU-EN-48VDC, ECU-BD-AGS
```

### 2.2 Candidate areas evaluated and intentionally NOT split

- **Battery cell-contact / thermal valve actuators:** cell-contact opening is assigned to `ECU-EN-PYRO` (and existing `ECU-PT-HV-JB` contactor path); coolant pump / multi-port valve actuation is already owned by `ECU-EN-COOLP` and `ECU-EN-TSUP`, so no new `ECU-EN-MPV` is proposed.
- **Off-board SECC / charge-station controller:** `ECU-EN-ISO15118` is explicitly the in-vehicle EVCC role (D6 G-D6-01); SECC is outside the vehicle boundary and therefore outside this catalogue.
- **Additional HPC physical compute nodes:** covered parametrically by `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` plus the proposed `ECU-NW-HCPM` supervisor; a separate ID per physical HCP would duplicate the three HPC anchors.

---

## 3. Boundary rationale for the highest-risk additions

| Proposed ID | Nearest existing 153 ID | Why a separate dossier is required |
|---|---|---|
| `ECU-D1-OBM` | `ECU-PT-ECM` / `ECU-PT-PCM` / `ECU-PT-SCR` | UN R180 OBM/EVP status, NOx/PM monitoring status, driver warning and harmonised inducement are approval-level obligations tracing across ECM, aftertreatment and the OBD port; D1 G-03 forbids moving ownership to ZCU actuator drivers |
| `ECU-CH-HYDF` | `ECU-CH-BBW` / `ECU-CH-BBW-RED` | UN R13-H 02 ETBS/EMS energy reserve, 8+1 braking applications and 60 s emergency deceleration are a distinct hydraulic/energy hardware and homologation chain from the primary electro-hydraulic booster and clamp backup |
| `ECU-AD-DSSAD` | `ECU-SY-EDR` | EDR is crash/event data; DSSAD under UN R157 Rev.1 clause 8 is an ADS-specific regulatory recorder with its own data elements, access control and sealing; conflating them leaves ALKS type approval without evidence |
| `ECU-AD-ODD` | `ECU-AD-ADS` / `ECU-AD-MAP` / `ECU-AD-DMS` | ODD boundary and SOTIF trigger-condition monitoring are a system-level supervisor spanning map, sensors, DMS and AEBS/ADS mode arbitration; no single existing vECU owns the ISO 21448:2022 + ISO 34503:2023 + UN R157 evidence chain |
| `ECU-D8-SOVD` | `ECU-SY-DCM` / `ECU-NW-DIAG` | UDS/DoIP vs SOVD are different transports, discovery models (DNS-SD/mDNS), API semantics (ISO 17978) and security contexts (TLS); AUTOSAR AP makes the Diagnostic Manager an SOVD Server, which is a distinct diagnostic endpoint role |
| `ECU-EN-MCS` / `ECU-EN-V2G` | `ECU-EN-OBC` / `ECU-EN-CCM` / `ECU-EN-V2L` | IEC TS 63379 coupler/cable safety and IEEE 1547 DER grid interconnection require different certification artefacts from AC onboard charging and V2L appliance output |
| `ECU-EN-IMD` | `ECU-PT-BMS` / `ECU-PT-HV-JB` | UN R100 explicitly defines an on-board isolation resistance monitoring system; D1 calibration row 6 names IMD calibration as an open owner distinct from HVIL window comparators and contactor weld detection |

---

## 4. Explicit list of 153 IDs that are virtual, redundant or merged in production

Recommendation codes: **KEEP-V** = retain as canonical vECU/function anchor, never count as separate metal BOM; **MERGE** = consolidate into the named production owner; **REPARENT** = move host/safety boundary to the named island or edge ECU; **VARIANT** = keep only as a packaging/derivative variant, not a standalone default ECU. All IDs below exist verbatim in the 153-entry catalogue.

| Domain | Existing ID(s) | Production / architectural reality | Recommendation |
|---|---|---|---|
| D1 | `ECU-PT-FIC` | Injector/ignition pre-drivers integrated in ECM; standalone only in motorsport/aftermarket (D1 G-02) | MERGE into `ECU-PT-ECM` / `ECU-PT-PCM`; retain only as variant |
| D1 | `ECU-PT-PCM` | Explicit catalogue merge of `ECU-PT-ECM` + `ECU-PT-TCM` | KEEP-V as merged packaging variant; do not instantiate alongside `ECM` + `TCM` |
| D1 | `ECU-PT-TCM` | Mechatronically integrated into transmission valve body (D1 G-08) | VARIANT (mechatronic packaging); keep TCU function in `PCM` traces |
| D1 | `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-PT-FUEL` | ZCU may host actuator drivers / LIN slaves, but OBD/OBM diagnostic ownership, MIL logic and IUPR stay with homologated emissions ECU (D1 G-03) | REPARENT regulatory diagnostics to `ECU-PT-ECM`/`PCM` + proposed `ECU-D1-OBM`; KEEP-V actuator drivers |
| D1 | `ECU-PT-TMS` | Duplicates `ECU-EN-TSUP` and D6 thermal loop owners (D1 G-04) | MERGE into `ECU-EN-TSUP`; retain D1 cross-domain thermal derate interface only |
| D1 | `ECU-PT-EAXLE` | Production eAxle integrates motor, inverter, reducer and ECU; dual-motor split lives in VCU or paired MCUs (D1 G-05) | VARIANT / next-generation supervisor; do not claim production metal |
| D1 | `ECU-PT-ISG` | 48 V BSG uses LV MOS stages, not HV SiC (D1 G-06) | VARIANT split: 48 V BSG vs HV ISG; overlaps proposed `ECU-EN-48VDC` |
| D1 | `ECU-PT-HCU`, `ECU-PT-SSS` | HEV power arbitration and start-stop are commonly functions of `ECU-PT-VCU`/`ECM` in series calibrations | KEEP-V; declare as software functions on `VCU`/`ECM` per variant |
| D2 | `ECU-CH-ABS`, `ECU-CH-ESC`, `ECU-CH-TCS`, `ECU-CH-HSA`, `ECU-CH-VDC` | Production consolidates ABS/TCS/ESC/HSA into `ECU-CH-EBCM`; VDC is an ESC-derived dynamics function (D2 G1) | MERGE into `ECU-CH-EBCM` / `SAFETY-ISLAND`; keep as functional vECU anchors |
| D2 | `ECU-CH-EBCM` | Physical merged brake control module, sole production metal identity for the above | KEEP-V as production owner; explicit ABS+ESC merge |
| D2 | `ECU-CH-CA` and `ECU-AD-CA` | Direct duplicate "Collision Avoidance" identities in D2 and D3, with a redundant channel in `SAFETY-ISLAND` | MERGE into one canonical function with HPC planning + safety-island evaluator decomposition (ISO 26262-9) |
| D2 | `ECU-CH-CRASH`, `ECU-CH-PED-PROT` | Production ACU is one dual-µC safety island with internal + PSI5 satellite sensors, safing gate and firing caps; pyro loops must not live in a body ZCU (D2 G4/G7) | REPARENT sensor interface and hood pyro firing channel into `ECU-CH-SRS` / `SAFETY-ISLAND` |
| D2 | `ECU-CH-PED`, `ECU-CH-BBW-RED` | Pedal simulator is often integrated into booster/BBW; backup is actuator-dependent (hydraulic fallback, independent booster, dual centre units) (D2 G2/G3) | KEEP-V with explicit packaging variant; hydraulic fallback owned by proposed `ECU-CH-HYDF` |
| D2 | `ECU-CH-ASUS`, `ECU-CH-SCM`, `ECU-CH-CDC`, `ECU-CH-ARS`, `ECU-CH-CAMB`, `ECU-CH-TPMS` | Central chassis platform plus axle-local controllers; TPMS is QM with regulated warning lamp (D2 G1/G6) | KEEP-V; re-run OEM HARA per actuator, split TPMS warning supervision from QM RF sensing |
| D3 | `ECU-AD-LKA`, `ECU-AD-ACC`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-NV`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL` | 22 D3 IDs are functional/virtual allocations on ~5-7 physical perception/fusion/parking groups, not 22 metal ECUs (D3 G1/G3) | KEEP-V; add per-platform instantiation table *(assumption)* and SEooC/FFI evidence |
| D3 | `ECU-AD-RC`, `ECU-AD-FR`, `ECU-AD-SVC`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-USS` | Sensor modules and derived view/fusion functions overlap (surround view from cameras; radar/camera fusion) | KEEP-V sensor hardware; MERGE derived view functions into `ECU-AD-SF` where platform combines them |
| D3 | `ECU-AD-DC`, `ECU-AD-ADS` | Both denote centralised ADAS/ADS compute on `HPC-ADAS`; L3/L4 dual-SoC diversity is forward-looking (D3 G2) | MERGE packaging into `HPC-ADAS`; keep `ADS` as L3/L4 functional superset with homologation caveat |
| D3 | `ECU-AD-MAP` | Bundles HD map with localisation; map staleness and positioning controller are distinct (D3 G8) | KEEP-V for map; transfer GNSS/RTK receiver integrity to proposed `ECU-AD-GNSS` |
| D4 | `ECU-BD-DOOR` vs `ECU-BD-DCM-FL/FR/RL/RR`; `ECU-BD-SEAT` vs `ECU-BD-SCM-D/P/R` | Aggregate "entry" IDs directly duplicate per-corner/per-seat metal modules (D4 G-02) | MERGE aggregates into per-node IDs; keep `DOOR`/`SEAT` only as functional group labels |
| D4 | `ECU-BD-HVAC` vs `ECU-BD-CLIM-Z` | Production splits climate control logic from air-handling power electronics and rear LIN blower modules (D4 G-08) | MERGE duplicated control logic; keep `CLIM-Z` as multi-zone control owner and `HVAC` as air-handling unit |
| D4 | `ECU-BD-LCM`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `ECU-BD-IL`, `ECU-BD-AMB` | Lighting control module overlaps dedicated matrix headlamp and interior/ambient drivers (D4 G-05) | KEEP-V lighting supervisor; declare headlamp matrix drivers as edge metal |
| D4 | `ECU-BD-SRF` vs `ECU-BD-SUNSH`; `ECU-BD-BCM` vs `ZCU-FL` | Roof/sunshade functions overlap; BCM is absorbed into the front zonal controller in zonal E/E (D4 G-02) | MERGE `BCM` into `ZCU-FL`; differentiate roof glass vs sunshade actuator |
| D4 | `ECU-BD-RLS` | Production RLS is a LIN sensor to BCM/wiper controller; wiper/lighting decisions live in the master (D4 G-07) | REPARENT safety integrity to decision/actuation path; downgrade RLS to QM/ASIL-A sensor |
| D5 | `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-MFM` | Cockpit domain controller and head unit host navigation, audio and media-flow as vECUs/VMs (D5 GAP-D5-08/16) | KEEP-V on `HPC-COCKPIT`; never count as separate head units |
| D5 | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-WIFI`, `ECU-IF-DKEY` | Production TCU integrates 5G/GNSS/Wi-Fi/BT; eCall AECS may be integrated; digital key uses distributed UWB anchors (D5 GAP-D5-04/11) | KEEP-V `ECL` only where standalone AECS is packaged; move UWB anchor cluster to proposed `ECU-IF-UWB` |
| D5 | `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-MIC`, `ECU-IF-AMP`, `ECU-IF-AUD`, `ECU-IF-ANC` | Mic array is a front-end sensor; A2B is a single-main daisy-chain (not a ring) feeding DSP/amplifier/ANC (D5 GAP-D5-05) | MERGE speech/audio DSP functions into `ECU-IF-ICU`/`AMP`; KEEP-V front-end sensors |
| D6 | `ECU-EN-V2L` | Bundles V2L and V2G despite different certification/anti-islanding chains (D6 G-D6-04) | SPLIT: keep `V2L` for appliance output; move grid export to proposed `ECU-EN-V2G` |
| D6 | `ECU-EN-REGEN` | Regen blending is coordinated by brake control/ESC and motor inverter, not a standalone metal ECU (D6 G-D6-05) | KEEP-V arbitration function; bind to `ECU-PT-VCU` + `ECU-CH-EBCM` + `ECU-PT-MCU` safety case |
| D6 | `ECU-EN-ISO15118` | In-vehicle EVCC comms vECU hosted in `HPC-CENTRAL`/`ECU-EN-CCM`, not a standalone ECU or off-board SECC (D6 G-D6-01) | KEEP-V; split TLS 1.2 (-2) / TLS 1.3 (-20) and EVCC/SECC boundary |
| D6 | `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-TSUP`, `ECU-EN-COOLP` | Three thermal supervisors plus pump/valve actuator overlap with `ECU-BD-HVAC`/`CLIM-Z` and retired `ECU-PT-TMS` (D6 G-D6-07) | KEEP-V `TSUP` as sole arbitrator; declare `COOLP` as edge actuator; align `CTHERM` with `CLIM-Z` |
| D6 | `ECU-EN-CCM` vs `ECU-PT-HV-JB` | Charge port and HV junction share HVIL/precharge/isolation enforcement at the HV edge (D6 G-D6-09) | KEEP-V both; add explicit shared HVIL/precharge ownership contract and proposed `ECU-EN-IMD` |
| D6 | `ECU-EN-WPT`, `ECU-EN-SOLAR` | Standards-complete but low-volume / programme-gated; WPT FOD/LOD needs an independent safety chain (D6 G-D6-02/03) | KEEP-V as variant; move FOD/LOD to proposed `ECU-EN-WPTFOD` |
| D7 | `ECU-ZC-REF` vs `ZCU-FL/FR/RL/RR` | Legacy zone-controller baseline package duplicates the four canonical ZCU IDs | MERGE `ECU-ZC-REF` into `ZCU-FL`..`ZCU-RR` as reference implementation only |
| D7 | `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-NW-FW`, `ECU-NW-SW` | Production silicon integrates switch, MACsec PHY, TCAM/ACL, HSM and IDS taps in central networking hardware (D7 G7) | KEEP-V service partitions on `HPC-CENTRAL`; decide physical firewall appliance vs virtual partition per variant |
| D7 | `ECU-NW-DIAG` vs `ECU-SY-DCM` | Diagnostics DoIP router and DCM vECU overlap, and both predate SOVD | MERGE UDS/DoIP ownership into `ECU-SY-DCM`; route SOVD endpoint to proposed `ECU-D8-SOVD` |
| D7 | `ECU-NW-TSYNC` | Single GNSS GM + BMCA contradicted by dual-domain hot standby and static external port config (D7 G3) | KEEP-V with dual-domain/IWF/time-integrity correction; split GNSS/RTK to proposed `ECU-AD-GNSS` |
| D7 | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` | Three virtual domains vs multiple physical HCP nodes in production E/E (D7 G8) | KEEP-V as domain anchors; add per-variant physical HCP mapping + proposed `ECU-NW-HCPM` |
| D8 | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-DCM`, `ECU-SY-DEM` | Hardware primitive and AUTOSAR BSW/platform vECUs distributed across HPC and ZCU hosts, not standalone metal ECUs (D8 G-D8-06/08) | KEEP-V; declare host allocation and HSM/BSW partition explicitly in every dossier |
| D8 | `ECU-SY-OTA` vs `ECU-SY-UCM` | AUTOSAR R23-11+ splits V-UCM (vehicle campaign) from per-host UCM (D8 G-D8-04) | KEEP-V both with strict V-UCM vs UCM traceability and `kCancelling` path |
| D8 | `ECU-SY-SEC` vs `ECU-SY-SOC` vs `ECU-NW-FW` | Distributed IDS sensors -> IdsM -> Sem/Dem -> SOC/SIEM overlaps central correlator and firewall roles (D8 G-D8-06/07) | MERGE `SEC`/`SOC` correlation roles unless a distinct SIEM gateway is packaged; assign sensors to `ECU-NW-FW`, ZCUs and `ECU-SY-DCM` |
| D8 | `ECU-SY-VHM` vs `ECU-SY-EDR` | Vehicle health monitoring and event data recording overlap on tamper-evident storage and event retention (D8 G-D8-09) | KEEP-V both with distinct storage/retention contracts; DSSAD goes to proposed `ECU-AD-DSSAD` |

---

## 5. Placement view (proposed additions in the D1-D8 host fabric)

```mermaid
flowchart LR
  subgraph D1["D1 POWERTRAIN PROPULSION"]
    OBM["ECU-D1-OBM"]
    FCU["ECU-PT-FCU"]
  end
  subgraph D2["D2 CHASSIS BRAKING DYNAMICS"]
    HYDF["ECU-CH-HYDF"]
    SBW["ECU-CH-SBW"]
  end
  subgraph D3["D3 ADAS AUTONOMOUS DRIVING"]
    ODD["ECU-AD-ODD"]
    DSSAD["ECU-AD-DSSAD"]
    GNSS["ECU-AD-GNSS"]
  end
  subgraph D5["D5 INFOTAINMENT CONNECTIVITY HMI"]
    UWB["ECU-IF-UWB"]
  end
  subgraph D6["D6 ENERGY CHARGING THERMAL"]
    MCS["ECU-EN-MCS"]
    V2G["ECU-EN-V2G"]
    FOD["ECU-EN-WPTFOD"]
    IMD["ECU-EN-IMD"]
    PYRO["ECU-EN-PYRO"]
    DCDC48["ECU-EN-48VDC"]
  end
  subgraph D7["D7 ZONAL GATEWAYS HPC NETWORKING"]
    T1S["ECU-NW-10T1S"]
    CANXL["ECU-NW-CANXL"]
    HCPM["ECU-NW-HCPM"]
  end
  subgraph D8["D8 SAFETY CYBER OTA DIAGNOSTICS"]
    SOVD["ECU-D8-SOVD"]
  end
  OBM --> HCPM
  FCU --> OBM
  HYDF --> DSSAD
  SBW --> ODD
  GNSS --> ODD
  GNSS --> DSSAD
  ODD --> DSSAD
  UWB --> HCPM
  IMD --> OBM
  PYRO --> DSSAD
  MCS --> IMD
  V2G --> IMD
  FOD --> MCS
  DCDC48 --> T1S
  T1S --> HCPM
  CANXL --> HCPM
  SOVD --> HCPM
```

```mermaid
stateDiagram-v2
  state "CATALOGUE GAP DETECTED" as GAP
  state "PRIMARY ANCHOR VERIFIED" as ANCHOR
  state "BOUNDARY CHECK PASS" as BOUNDARY
  state "P0 WAVE B DOSSIER" as P0
  state "P1 WAVE B DOSSIER" as P1
  state "P2 OPTIONAL VARIANT" as P2
  state "MERGED INTO EXISTING ID" as MERGED
  [*] --> GAP
  GAP --> ANCHOR: "Real UNECE ISO IEC IEEE AUTOSAR URL checked"
  ANCHOR --> MERGED: "Existing 153 ID owns function"
  ANCHOR --> BOUNDARY: "Distinct hardware or certification boundary"
  BOUNDARY --> P0: "Regulatory or safety blocker"
  BOUNDARY --> P1: "Series adoption or architecture gap"
  BOUNDARY --> P2: "Variant or forward-looking superset"
  P0 --> [*]
  P1 --> [*]
  P2 --> [*]
  MERGED --> [*]
```

---

## 6. Calibration checklist for Wave B dossiers

Every new dossier must carry a `## Reality Cross-Check` ledger and mark every numeric value not directly quoted from a primary standard as *(illustrative)* or *(assumption)*. Owners are engineering authorities, not tool outputs.

| # | Calibration item | Proposed / affected IDs | Primary evidence anchor | Owner evidence needed | Status |
|---:|---|---|---|---|---|
| 1 | OBM NOx/PM monitoring status, IUPR numerator/denominator, EVP data object set, warning timing and 2,400 km inducement ladder | `ECU-D1-OBM`, `ECU-PT-ECM` / `PCM` | [UN R180 OBM/EVP](https://unece.org/environment/press/new-un-regulation-will-ensure-lifetime-monitoring-vehicle-pollution), [WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf), [UN R83 Annex 11](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | Type-approval OBM functional description, IUPR statistical demonstration plan, UDS/OBDonUDS data-object table, MIL and inducement calibration | Open |
| 2 | MCS connector/cable thermal limits, 1,250 V / 3,000 A class envelope, isolation supervision, coolant interlock and ISO 15118-20 MCS service TLS profile | `ECU-EN-MCS`, `ECU-EN-CCM`, `ECU-EN-IMD` | [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975), [CharIN MCS](https://www.charin.global/technology/mcs/), [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), accessed 2026-12-26 | Cable assembly thermal model, contact-tube temperature derate, EVSE/EVCC conformance log, UL/touch-safe certification basis | Open |
| 3 | AC V2G DER grid-code parameter set (anti-islanding, voltage/frequency ride-through, reactive capability), EVCC AC DER service mapping and utility settings ownership | `ECU-EN-V2G`, `ECU-EN-V2L`, `ECU-EN-ISO15118` | [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html), [IEEE 1547-2018](https://standards.ieee.org/ieee/1547/5915/), accessed 2026-12-26 | Grid-code matrix per market, EVSE settings-transfer evidence, certified bidirectional inverter and anti-islanding test report | Open |
| 4 | WPT FOD/LOD detection threshold, field-decay trip time *(illustrative < 50 ms in D6 baseline; not normative)*, sensor independence and EMF exposure limits | `ECU-EN-WPTFOD`, `ECU-EN-WPT` | [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology), [ISO 19363:2020](https://www.iso.org/standard/73547.html), [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059), accessed 2026-12-26 | FOD/LOD detection probability and false-trip rate across debris/living-object classes, EMF measurement report, HARA/FTTI derivation | Open |
| 5 | ETBS EMS reserve sizing, 8+1 brake applications, low-energy warning ladder and 60 s emergency deceleration <= 20 km/h; hydraulic fallback pressure and independent supply | `ECU-CH-HYDF`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` | [UN R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), [GRVA-19-25e](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf), accessed 2026-12-26 | EMS energy budget, accumulator hydraulic characterization, 8+1 and low-energy test protocols, ISO 26262-9 Clause 7 DFA | Open |
| 6 | DSSAD recorded-data element list, pre-crash circular window *(illustrative)*, tamper-evident storage, authority readout and retention | `ECU-AD-DSSAD`, `ECU-SY-EDR` | [UN R157 Rev.1 clause 8](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26 | Type-approval DSSAD data dictionary, sealing/key-custody evidence, read-out tool conformance, separation from EDR storage | Open |
| 7 | ODD boundary attributes, ISO 21448:2022 trigger conditions, AEBS/ADS arbitration interlock, driver-availability evidence and MRM FTTI | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-DMS`, `ECU-AD-CA` | [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO 34503:2023](https://www.iso.org/standard/78952.html), [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26 | ODD taxonomy instance, SOTIF trigger-condition and scenario coverage report, HARA-derived FTTI, UN R152 Supp. 6 arbitration test | Open |
| 8 | SOVD endpoint capability description, DNS-SD/mDNS discovery, TLS/certificate authentication, entity mapping to UDS classic ECUs and rollback of diagnostic sessions | `ECU-D8-SOVD`, `ECU-SY-DCM`, `ECU-NW-DIAG` | [ISO 17978-1:2026](https://www.iso.org/standard/85133.html), [ISO 17978-2:2026](https://www.iso.org/standard/86586.html), [ISO 17978-3:2026](https://www.iso.org/standard/86587.html), [AUTOSAR AP SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), accessed 2026-12-26 | SOVD capability-description file, TLS PKI and `0x29`/SOVD auth coexistence policy, tester and backend conformance logs | Open |
| 9 | 10BASE-T1S PLCA ring node count, PoDL budget, cable length, IEEE 1722 S2S mapping and TSN coexistence | `ECU-NW-10T1S`, `ZCU-*` | [IEEE 802.3cg-2019](https://standards.ieee.org/ieee/802.3cg/7308/), [IEEE 802.3da-2026](https://standards.ieee.org/ieee/802.3da/10282/), [IEEE 10BASE-T1S presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf), accessed 2026-12-26 | PLCA scheduling timing, PHY/PoDL thermal and wire-gauge budget, S2S conformance evidence | Open |
| 10 | CAN XL physical layer, 2,048-byte frame segmentation, CANsec key management and diagnostic/flash throughput | `ECU-NW-CANXL`, `ECU-NW-CGW` | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [AUTOSAR CP SWS CAN XL Driver](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf), [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event), accessed 2026-12-26 | SIC XL PHY transceiver qualification, CANsec (`CiA 613-2`) key/counter policy, bus-load and flash-time measurement | Open |
| 11 | UWB anchor geometry, CIR/STS integrity checks, distance-reduction relay tests, µA-class parked-current budget and R116/R162 immobiliser split | `ECU-IF-UWB`, `ECU-IF-DKEY`, `ECU-BD-PEPS` | [CCC Digital Key Release 3.0](https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/), [CCC UWB spectrum position](https://carconnectivity.org/wp-content/uploads/2022/12/UWB-Spectrum-Regulatory-Position.pdf), [UN R116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), accessed 2026-12-26 | Anchor placement and RF band statement, relay-attack TARA, LV 124 E-19 sleep measurement, immobiliser type-approval evidence | Open |
| 12 | Multi-band GNSS/RTK correction authentication, spoofing/jamming detection, time-to-first-fix and localisation integrity vs ISO 23150 sensor health | `ECU-AD-GNSS`, `ECU-AD-MAP`, `ECU-NW-TSYNC` | [ISO 23150-1:2026](https://www.iso.org/standard/87975.html), [ISO 23150-20:2026](https://www.iso.org/standard/87976.html), [RTCM publications](https://www.rtcm.org/publications), accessed 2026-12-26 | Multi-constellation/tri-band RF qualification, RTCM authentication policy, SOTIF localisation-insufficiency thresholds, gPTP time-integrity skew budget | Open |
| 13 | On-board isolation resistance monitoring threshold (100 Ω/V DC, 500 Ω/V AC), measurement method, warning/de-energisation FTTI and IMD/IMD-master independence | `ECU-EN-IMD`, `ECU-PT-BMS`, `ECU-PT-HV-JB` | [UN R100 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | Annex 5A isolation measurement report, isolation-fault injection HIL, HV shock safety-goal FTTI *(illustrative <= 30 ms in D1 ledger)* | Open |
| 14 | FCEV stack pressure, hydrogen leak detection, purge and UN R134 post-crash fuel-system integrity | `ECU-PT-FCU`, `ECU-PT-HV-JB` | [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf), accessed 2026-12-26 | Fuel-system type approval, H2 sensor calibration, stack degradation and purge strategy evidence | Open |
| 15 | SBW road-wheel redundancy, steering-angle plausibility, mechanical-decoupled fallback and R79 complex-systems safety assessment | `ECU-CH-SBW`, `ECU-CH-EPS`, `ECU-CH-ESC` | [UN R79 04 series](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | Dual-channel actuator independence, FTTI/FDTI/FRTI allocation, R79 failure-test protocol | Open |
| 16 | HCP hypervisor IOMMU/S2TT, shared-cache WCET interference, CPU/GPU/DMA budget and safety-island arbitration | `ECU-NW-HCPM`, `HPC-*`, `ECU-SY-SAFE` | [AUTOSAR AP EXP Platform Design](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | FFI and dependent-failure analysis, hypervisor interference measurement, decomposed parent safety requirements | Open |
| 17 | Pyrofuse firing loop, cell-contact opening time, squib diagnostics and post-crash HV isolation interaction with `ECU-CH-SRS` | `ECU-EN-PYRO`, `ECU-PT-BMS`, `ECU-CH-SRS` | [UN R100 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R100r1e.pdf), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26 | Pyro firing current/waveform qualification, crash-signal independence, post-crash isolation verification | Open |
| 18 | 48 V bus window, 48 V/12 V bidirectional conversion, eFuse selectivity and active-chassis peak-load supply FMEA | `ECU-EN-48VDC`, `ECU-EN-EFUSE`, `ECU-PT-ISG` | [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-26 | 48 V transient and crank-dip profile, >1.5 kW/axle peak-load measurement, shared 12 V eFuse common-cause FMEA | Open |
| 19 | Active grille shutter fail-open default, pinch/obstruction detection, drag/fuel-benefit validation and LIN/CAN edge node packaging | `ECU-BD-AGS`, `ZCU-FL` | [UN R154 / EUR-Lex 2026/1130](https://eur-lex.europa.eu/eli/reg/2026/1130/oj), [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26 | Shutter actuator torque/pinch calibration, thermal derate, aerodynamic and CO2 test correlation | Open |

---

## 7. Wave B dossier launch manifest and residual risk

### 7.1 Launch order

1. **P0 batch (8 dossiers):** `ECU-D1-OBM`, `ECU-EN-MCS`, `ECU-EN-V2G`, `ECU-EN-WPTFOD`, `ECU-CH-HYDF`, `ECU-AD-DSSAD`, `ECU-AD-ODD`, `ECU-D8-SOVD`. Each must follow the authoritative `book/01d-domain-ecu-vmodel/ecus/` dossier contract (>=200 lines, >=3 named SWCs, >=5 Mermaid diagrams, all 8 requirement types, full `DOM`..`SWE.4` + `ATP`/`STP`/`ITP`/`UTP` chain, concrete UDS/DTC rows, `**Status**: Approved` / `**Implements**:` gates, `## Reality Cross-Check` and `## References` with `accessed 2026-12-26`).
2. **P1 batch (7 dossiers):** `ECU-NW-10T1S`, `ECU-NW-CANXL`, `ECU-IF-UWB`, `ECU-AD-GNSS`, `ECU-EN-IMD`, `ECU-PT-FCU`, `ECU-CH-SBW`.
3. **P2 batch (4 dossiers, variant-gated):** `ECU-NW-HCPM`, `ECU-EN-PYRO`, `ECU-EN-48VDC`, `ECU-BD-AGS`.

### 7.2 Dependency notes for the main agent

- `ECU-EN-V2G` requires `ECU-EN-V2L` to be narrowed to V2L appliance output in the catalogue before dossier sign-off (D6 G-D6-04).
- `ECU-CH-HYDF` must be cross-linked to `ECU-CH-BBW` and `ECU-CH-BBW-RED` redundancy/DFA evidence (D2 G2/G3).
- `ECU-AD-DSSAD` must be cross-linked to `ECU-SY-EDR` with explicit regulatory data-element separation.
- `ECU-AD-ODD` must be cross-linked to `ECU-AD-DMS`, `ECU-AD-MAP` and `ECU-AD-CA` / `ECU-CH-CA` decomposition.
- `ECU-D8-SOVD` must be cross-linked to `ECU-SY-DCM` and `ECU-NW-DIAG` with `0x27`/`0x29` coexistence and TLS policy (D8 G-D8-01/05).
- `ECU-EN-IMD` and `ECU-EN-PYRO` must be cross-linked to `ECU-PT-BMS`, `ECU-PT-HV-JB` and `ECU-CH-SRS` for post-crash HV isolation (D2 G12).

### 7.3 Residual risks and non-claims

- **No production BOM assertion:** 19 proposed IDs are canonical *functional or controller boundaries*, not a claim that every vehicle variant ships 19 additional metal boxes; packaging variants must be declared per platform.
- **Regulatory timing:** UN R180 OBM/EVP and UN R13-H 02 ETBS are in force or entering force on 2026-12-26; exact market applicability and grandfathering remain type-approval-authority and OEM programme decisions.
- **Forward-looking maturity:** MCS, AC V2G/DER, WPT FOD/LOD, CAN XL, 10BASE-T1S, FCU, SBW and HCPM are standard-complete or emerging; none is asserted as volume passenger-car production without programme evidence.
- **Unverified numerics:** every threshold not quoted verbatim from a primary source above is *(illustrative)* or *(assumption)* and must be resolved through OEM HARA, TARA, SOTIF, DFA, EMC and timing/electrical validation before any dossier claims compliance.

---

**Traceability:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D1](../web-evidence/01-powertrain-propulsion.md) · [D2](../web-evidence/02-chassis-braking-dynamics.md) · [D3](../web-evidence/03-adas-autonomous-driving.md) · [D4](../web-evidence/04-body-comfort-lighting.md) · [D5](../web-evidence/05-infotainment-connectivity-hmi.md) · [D6](../web-evidence/06-energy-charging-thermal.md) · [D7](../web-evidence/07-zonal-gateways-and-hpc.md) · [D8](../web-evidence/08-safety-cyber-ota-diagnostics.md) · [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
