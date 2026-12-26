# D7 Web Evidence — Zonal Gateways, HPC & Networking Reality Cross-Check

**Layer:** `01d` — web-researched reality cross-check  
**Domain:** D7 — Zonal Gateways, Central HPC & Networking (14 canonical IDs)  
**Date:** 2026-12-26 · **Branch:** `research/domain-ecu-vmodel-deep-research`  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Catalogue baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · **Architecture baseline:** [07-zonal-gateways-and-hpc.md](../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md)  
**Evidence rule:** standard-defined or vendor-published numbers carry a URL; every other number is marked *(illustrative)* or *(assumption)*. All URLs were accessed 2026-12-26.

---

## 1. Scope and method

This page cross-checks the 14 canonical D7 entries against primary standards (IEEE, ISO, AUTOSAR, ITU-T), OEM and Tier-1 public documentation, and 2025–2026 production deployment reports. It does **not** replace the 01c architecture page: it separates (a) what is normatively specified, (b) what is shipping in series vehicles, and (c) what remains an architecture selection *(assumption)* for variant calibration.

| Canonical ID | 01c placement | Reality anchor checked here |
|---|---|---|
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Four corner zone controllers / gateways | Aptiv zone-controller portfolio, Audi E3 1.2, 100/1000/2.5GBASE-T1 |
| `HPC-CENTRAL` | Central vehicle / orchestration HPC | Audi HCP5 backbone computer, central compute SoCs, hypervisor consolidation |
| `HPC-ADAS` | ADAS / automated driving HPC | Audi HCP2, zFAS lineage, multi-gig sensor aggregation, liquid cold plate |
| `HPC-COCKPIT` | Cockpit / infotainment HPC | Audi HCP3 Android Automotive, mixed-criticality hypervisor guests |
| `ECU-NW-CGW` | Central gateway ECU | AUTOSAR S2S Translation SWC, SOME/IP + SD, SecOC, DoIP gateway |
| `ECU-NW-FW` | Firewall & security ECU | MACsec PHYs, switch TCAM/ACL, ITU-T X.1381, ISO/SAE 21434 |
| `ECU-NW-SW` | Ethernet / TSN Switch ECU | IEEE 802.1DG-2025, 802.1Qbv/Qci/CB, SJA1110 TSN switch |
| `ECU-NW-BGW` | Backbone / Service Gateway vECU | AUTOSAR R24-11 SOME/IP-SD and DDS service discovery protocols |
| `ECU-NW-TSYNC` | Time Sync / gPTP Grandmaster vECU | IEEE 802.1AS-2025, 802.1ASdm hot standby, multi-domain production gPTP |
| `ECU-NW-DIAG` | Diagnostics / DoIP Router ECU | ISO 13400-2:2025 optional TLS, ISO 14229 UDS, UDS 0x29 Authentication |
| `ECU-ZC-REF` | Baseline SW package on `ZCU-FL` | Migration of legacy BCM I/O and gateway PDU table into zone software |

All 14 canonical D7 IDs are covered: `ZCU-FL/FR/RL/RR` are grouped in the first row and `HPC-CENTRAL`/`HPC-ADAS`/`HPC-COCKPIT` in the next three rows.

---

## 2. Production-reality evidence

### 2.1 Real zonal gateway consolidation

Public Tier-1 documentation confirms the core 01c premise that a zone controller aggregates regional I/O, power distribution and protocol translation rather than hosting a separate ECU per function. Aptiv's zone-controller portfolio specifies **up to 20 CAN and 28 LIN channels, up to 2.5 Gbit/s Ethernet over up to 7 ports, 200+ configurable I/O, low-latency gateway, smart fusing, hardware hypervisor on high-end variants, and ISO 26262 up to ASIL-D** (<https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers>, accessed 2026-12-26). That is a close production match for `ZCU-FL/FR/RL/RR` and `ECU-ZC-REF`: CAN FD/LIN rim buses plus one Ethernet uplink, high-side/eFuse power control and a local safety island. The 01c assumption of **1000BASE-T1** as the universal zone uplink is conservative relative to Aptiv's 2.5 Gbit/s upper bound; 100BASE-T1 remains a viable lower-tier link (<https://www.peak-system.com/know-how/blog/100base-t1-and-1000base-t1-what-engineers-need-to-know>, accessed 2026-12-26).

Audi's E3 1.2 architecture, in series production on the Q6 e-tron from 2024, uses **five high-performance computers (HCP1–HCP5)** with Gigabit Ethernet networking, where HCP1 covers drive/suspension/dynamics, HCP2 driver assistance, HCP3 infotainment, HCP4 comfort, and **HCP5 central internal networking plus backend connectivity** (<https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925>, accessed 2026-12-26). This validates the 01c split between domain HPCs (`HPC-ADAS`, `HPC-COCKPIT`) and a central orchestration/networking node (`HPC-CENTRAL`), while showing that production consolidation may place central gateway and backbone switching in a dedicated HCP rather than distributing six virtual ECUs across one compute host.

The earlier series-production precedent is the 2017 Audi A8 zFAS domain controller developed with TTTech, explicitly described as an L3-capable central platform integrating mixed-criticality functions (<https://tttech.com/press/scalable-safe-ecu-platform-for-autonomous-driving-is-going-into-series-production-and-is-now-available-worldwide-as-a-modular-technology-kit>, accessed 2026-12-26). Production domain consolidation is therefore a decade-old reality, but **four-corner zonal + three-HPC** remains a derived superset rather than a single published vehicle BOM.

### 2.2 Central and domain HPC with hypervisor use

Mixed-criticality consolidation on an HPC relies on Type-1 virtualization. Public QNX automotive documentation describes **QNX OS 8.0 plus QNX Hypervisor 8** consolidating QNX, Linux and Android guests on one SoC using hardware virtualization extensions (AArch64, x86-64) and VirtIO, with ISO 26262 ASIL-D certification context for the safety OS and ISO/SAE 21434 process assurance (<https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf>, accessed 2026-12-26). Audi E3 1.2 HCP3 runs an Android Automotive-based infotainment stack (<https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954>, accessed 2026-12-26). Together these support `HPC-COCKPIT` QM/ASIL-B VM separation and `HPC-CENTRAL` AUTOSAR Adaptive plus Linux guests *(assumption)*, **provided** that IOMMU ownership, DMA isolation and shared GPU/NPU bandwidth budgets are analysed for freedom from interference. A hypervisor alone is not a safety argument; 01c's independent safety island and hard-wired safe-state path remain necessary.

On the sensor side, a 2026 IEEE Ethernet & IP Automotive Technology Day presentation on production autonomous vehicles reports **sensor aggregation reducing STP cables, 2.5/5/10G+ link utilisation, and zones and HPCs designed with internal redundancy** (<https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf>, accessed 2026-12-26). This is direct production evidence for `HPC-ADAS` receiving aggregated multi-gigabit zone/HPC links rather than one dedicated cable per sensor.

### 2.3 Automotive Ethernet TSN deployment status

The normative baseline has now converged: **IEEE Std 802.1DG-2025** ("Time-Sensitive Networking Profile for Automotive In-Vehicle Ethernet Communications") was approved 2025-05-28 and published 2025-06-06, with amendment `P802.1DGei` on automotive time synchronisation in progress (<https://standards.ieee.org/ieee/802.1DG/7480/>, accessed 2026-12-26; <https://1.ieee802.org/publication-ieee-802-1dg-2025/>, accessed 2026-12-26). IEEE SA states that the profile selects bounded-latency features from the broad 802.1 toolbox and that 802.1AS-based timing can reach **sub-microsecond** accuracy (<https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications>, accessed 2026-12-26). The profile's published table of contents covers ATS, CBS, scheduled traffic (Bus Mode, Phased Mode, CQF), frame preemption, per-stream filtering/policing, MACsec and stream identification — i.e. a **selected, configured subset**, not a mandate to enable every TSN feature on every port.

AUTOSAR mirrored this with R24-11 "Deterministic Communication with TSN": Classic Platform R23-11/R24-11 specifies the `IEEE1722Tp` module (AVTP streams, AVTP presentation time, CAN/LIN frame encapsulation via ACF), and Adaptive Platform R24-11 adds an IEEE 1722 signal-to-service network binding plus MACsec protection (<https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf>, accessed 2026-12-26; <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf>, accessed 2026-12-26). Silicon availability exists: the SJA1110 is documented as a multi-gigabit safe and secure TSN Ethernet switch with integrated 100BASE-T1 PHYs, non-blocking switch core, TCAM, OPEN TC10 wake and production-grade AVB/802.1AS middleware (<https://www.nxp.com/docs/en/fact-sheet/SJA1110AUTESFS.pdf>, accessed 2026-12-26).

Deployment reality is **selective, not universal full TSN**. Field engineering reports describe production zonal backbones failing when 802.1Qbv gate control lists are built from synthetic traffic models instead of measured burst profiles, and gPTP recovery measured at **180 ms against a 50 ms budget assumption** (<https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production>, accessed 2026-12-26; secondary engineering report). A market analysis likewise identifies TSN conformance-test capacity as a production release bottleneck (<https://markwideresearch.com/automotive-ethernet-switches-market>, accessed 2026-12-26; secondary). Therefore `ECU-NW-SW` with two full Qbv+Qci+CB planes across all four ZCUs must be treated as a premium/ADS-grade variant selection, not a volume default.

### 2.4 Signal-to-service translation (`S2S`) reality

AUTOSAR R24-11 defines S2S in both platforms. On Classic Platform the conversion is implemented in a **Translation Software Component** with signal ports and service-event ports, sitting between the COM stack and the SOME/IP serializer, with E2E and COM-based transformers on the respective sides; the architecture documentation explicitly notes different byte ordering between the SOME/IP-serialized payload (`a, b, c, d`) and the Com PDU (`a, d, c, b`) (<https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf>, accessed 2026-12-26). On Adaptive Platform, `RS_CM_00004` requires translation between signal-based and service-oriented communication in the protocol binding, and `RS_CM_00006` requires IEEE 1722 ACF messages of subtype NTSCF/TSCF (encapsulated CAN/LIN bus frames) to be available via S2S; **both requirements are labelled DRAFT in the published R24-11 requirements document** (<https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf>, accessed 2026-12-26). `ECU-NW-CGW` should therefore be realised today as a SOME/IP-based Translation SWC with E2E/SecOC supervision, while IEEE 1722 ACF tunneling is a forward-looking option.

Security is standard-adjacent rather than automatic: AUTOSAR FO `SecOcProtocol` R24-11 explicitly lists `UC_001` SecOC SOME/IP and `UC_002` SecOC SignalBased for AP-to-CP communication via S2S (<https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf>, accessed 2026-12-26). `ECU-NW-BGW`'s SOME/IP↔DDS bridge has no corresponding standard-defined bridge service: R24-11 separately standardises **SOME/IP-SD** and **DDS Service Discovery Protocol** (<https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf>, accessed 2026-12-26; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf>, accessed 2026-12-26), so any cross-protocol gateway is an OEM/Tier-1 integration *(assumption)* requiring conformance and latency verification.

### 2.5 gPTP grandmaster redundancy

`ECU-NW-TSYNC` in 01c assumes a single GNSS-disciplined grandmaster with holdover and BMCA re-election. Primary standards now offer a stronger production pattern: **IEEE 802.1ASdm-2024 (Hot Standby and Clock Drift Error Reduction)** specifies two independent gPTP domains, a hot-standby state machine, interworking function (IWF) between domains, and a drift-tracking TLV enabling **1 us synchronisation accuracy over 100 network hops** (<https://ieeexplore.ieee.org/document/10707145>, accessed 2026-12-26; <https://1.ieee802.org/tsn/802-1asdm>, accessed 2026-12-26). This was consolidated into **IEEE 802.1AS-2025**, published 2025-12-17, which supersedes 802.1ASdm-2024 and specifies time-transmitter selection plus indication of phase/frequency discontinuities (<https://ieeexplore.ieee.org/document/11302966/amendments>, accessed 2026-12-26; <https://standards.ieee.org/standard/802_1AS-2025.html>, accessed 2026-12-26). Automotive profile work targets static/external port configuration with two domains on bridges and no BMCA/Announce dependency (<https://www.ieee802.org/1/files/public/docs2022/dg-turner-ModuleProfiles-0422-v02.pdf>, accessed 2026-12-26).

Production practice confirms the direction: the 2026 Zoox presentation describes **two interfaces carrying two gPTP domains** (primary GM clockwise, secondary domain created by the HPC counter-clockwise), bridges forwarding 2+ domains to all devices, and end stations selecting between equally valid time sources, supported by time-integrity checks that reject high-skew updates (<https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf>, accessed 2026-12-26). A measured academic automotive evaluation on NXP switch hardware reported synchronisation offsets **under ±100 ns in a 3-hop network against a ±500 ns automotive gPTP requirement** (<https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf>, accessed 2026-12-26). The 01c single-GM + BMCA-only failover model therefore understates current production redundancy design.

### 2.6 Diagnostics, security and CAN XL reality

ISO 13400-2:2025 (published 2025-06) mandates vehicle announcement/discovery, vehicle status retrieval, connection establishment and maintenance, data routing and error handling, while explicitly listing **TLS, DoIP entity status monitoring and DoIP firewall capabilities as optional**; TLS uses port 3496 and complements UDS `0x29` Authentication (<https://www.iso.org/fr/standard/13400-2?browse=ics>, accessed 2026-12-26; <https://diadrom.com/insights/doip-iso-13400>, accessed 2026-12-26). This validates `ECU-NW-DIAG`'s "optional TLS 3496 *(assumption)*" rather than treating secured DoIP as guaranteed. ITU-T X.1381 provides security guidelines for Ethernet-based in-vehicle networks (<https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items>, accessed 2026-12-26), and MACsec-capable PHYs such as the TJA1104 (100BASE-T1) and TJA1121 (1000BASE-T1) are listed in zone/central compute reference designs (<https://www.nxp.com/applications/CENTRAL-COMPUTE?tid=vancentral-compute>, accessed 2026-12-26).

CAN XL is standardised in **ISO 11898-1:2024** with up to **2048 byte** data field and **20 Mbit/s** net data rate, supported by CAN SIC XL transceivers per ISO 11898-2:2024 / CiA 610-3 and reflected in AUTOSAR R24-11 `CanXlProps` manifest elements (<https://www.bosch-semiconductors.com/products/ip-modules/can-ip-modules/can-xl.html>, accessed 2026-12-26; <http://www.can-cia.com/can-knowledge/can-xl>, accessed 2026-12-26; <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf>, accessed 2026-12-26). However, public tool and IP-module evidence is still evaluation-board/FPGA-stage (<https://www.peak-system.com/de/produkte/hardware/externe-pc-interfaces/pcan-xl-starter-bundle>, accessed 2026-12-26), so CAN XL is **not** a near-term replacement for CAN FD on D7 rim buses.

---

## 3. Normative standards mapping table

| Standard / release | Normative scope | D7 canonical IDs | Evidence |
|---|---|---|---|
| IEEE 802.3bw-2015, 802.3bp-2016, 802.3cg-2019 | 100BASE-T1, 1000BASE-T1, 10BASE-T1S/T1L single-pair PHYs | `ZCU-*`, `HPC-*`, `ECU-NW-SW`, `ECU-ZC-REF` | <https://www.peak-system.com/know-how/blog/100base-t1-and-1000base-t1-what-engineers-need-to-know>, accessed 2026-12-26 |
| IEEE 802.3ch-2020, 802.3cy | 2.5/5/10GBASE-T1; 25/50GBASE-T1 emerging | `HPC-ADAS`, `ECU-NW-SW`, `ECU-NW-FW` | <https://www.aptiv.com/docs/default-source/white-papers/wp_the-future-of-automotive-data-connectivity-chinese_25_7_22.pdf?sfvrsn=343df53d_24>, accessed 2026-12-26 |
| IEEE 802.1AS-2025 (+ 802.1ASdm-2024 hot standby) | gPTP timebase, time-transmitter selection, dual-domain hot standby, drift TLV | `ECU-NW-TSYNC`, `HPC-ADAS`, `ZCU-*` | <https://standards.ieee.org/standard/802_1AS-2025.html>, accessed 2026-12-26 |
| IEEE 802.1DG-2025 (+ `P802.1DGei`) | Automotive TSN profile: bounded latency, feature selection, time-sync options | `ECU-NW-SW`, `ECU-NW-TSYNC`, `ZCU-*`, `HPC-CENTRAL` | <https://standards.ieee.org/ieee/802.1DG/7480/>, accessed 2026-12-26 |
| IEEE 802.1Qbv-2015 / 802.1Qci-2017 / 802.1Q-2022 | Time-aware shaper, per-stream filtering and policing, bridges | `ECU-NW-SW`, `ECU-NW-FW` | <https://standards.ieee.org/ieee/802.1Qbv/6068>, <https://standards.ieee.org/ieee/802.1Q/10323>, accessed 2026-12-26 |
| IEEE 802.1CB-2017 / 802.1CBdb-2021 | Frame replication and elimination (FRER), extended stream identification | `ECU-NW-SW`, `ZCU-*`, `HPC-CENTRAL` | <https://standards.ieee.org/ieee/802.1CB/5703>, accessed 2026-12-26 |
| IEEE 802.1AE (MACsec) | Layer-2 cryptographic protection; referenced by 802.1DG and AUTOSAR AP | `ECU-NW-FW`, `ZCU-*`, `HPC-CENTRAL` | <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf>, accessed 2026-12-26 |
| IEEE 1722-2016 (AVTP) | Presentation-time transport, ACF bus-frame encapsulation, CRF/AAF/RVF/TSCF/NTSCF | `ECU-NW-CGW`, `ECU-NW-BGW`, `ZCU-*` | <https://ieeexplore.ieee.org/document/7782716>, accessed 2026-12-26 |
| AUTOSAR AP/CP/FO R24-11 | SOME/IP + SD, DDS protocols, S2S, `IEEE1722Tp`, SecOC, E2E, UCM, StbM/ethTSyn | All 14 D7 IDs | <https://www.autosar.org/standards/adaptive-platform>, accessed 2026-12-26 |
| ISO 13400-2:2025 / ISO 14229-1 / -3 / ISO 15765-2:2024 | DoIP transport (TLS optional), UDS application/session, UDSonCAN, ISO-TP | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-ZC-REF` | <https://www.iso.org/fr/standard/13400-2?browse=ics>, accessed 2026-12-26 |
| ISO 11898-1:2024 / ISO 11898-2:2024 / ISO 17987 | CAN CC/FD/XL data link, SIC transceivers, LIN | `ZCU-*`, `ECU-NW-CGW`, `ECU-ZC-REF` | <https://www.iso.org/standard/86384.html>, accessed 2026-12-26 |
| ISO 26262:2018, ISO/SAE 21434:2021, UN R155/R156, ITU-T X.1381 | Functional safety, CSMS/TARA/SUMS, Ethernet in-vehicle security | All 14 D7 IDs | <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items>, accessed 2026-12-26 |

---

## 4. Quantitative envelope table

| Parameter | Sourced production / standard value | 01c working envelope | Status for calibration |
|---|---|---|---|
| Zone uplink PHY rate | 100 Mbit/s (802.3bw), 1000 Mbit/s (802.3bp), 2.5/5/10 Gbit/s (802.3ch); Aptiv zone up to 2.5 Gbit/s over 7 ports | 1000BASE-T1 per `ZCU-*` | Sourced upper bound 2.5 Gbit/s; 10GBASE-T1 zone uplink *(assumption)* |
| Backbone / HPC PHY rate | 1/2.5 Gbit/s PFE ports on S32G3; 2.5/5/10G+ sensor aggregation in production AV; 25 Gbit/s under 802.3cy | 10GBASE-T1 on `HPC-ADAS`, dual 1000BASE-T1 on `HPC-CENTRAL` | Multi-gig sourced; 10G on `HPC-ADAS` *(assumption)* pending variant BOM |
| Physical reach | 15 m typical single-pair automotive link; up to 4 inline connectors for multi-gig | 4 zone looms plus backbone | Sourced; exact harness length *(assumption)* |
| CAN FD / LIN rim rate | S32G3 LLCE: 5 Mbit/s CAN FD on all 16 interfaces; CAN FD 64-byte payload; LIN per ISO 17987 | CAN FD <= 2 Mbit/s body bus *(assumption)*, LIN | Sourced capability; operating rate *(assumption)* |
| CAN XL envelope | Up to 2048 byte payload, 20 Mbit/s net data rate with SIC XL | Not used in 01c D7 | Sourced standard; production series use *(assumption)* |
| gPTP steady-state accuracy | < 1 us over <= 7 hops (802.1AS); ±500 ns automotive target; < ±100 ns measured at 3 hops; 1 us over 100 hops with 802.1ASdm drift TLV | <= 1 us *(illustrative)* in 01c §5 | Sourced; end-to-end vehicle budget 1 us *(assumption)* |
| gPTP recovery / holdover | Field report: 180 ms measured recovery vs 50 ms assumed budget; 802.1AS-2025 indicates phase/frequency discontinuities | 30 s holdover *(illustrative)*, BMCA re-elect | Measured 180 ms secondary evidence; holdover duration *(assumption)* |
| TSN bounded latency / jitter | IEEE 802.1DG-2025 specifies profiles for bounded latency; no single universal latency number; IEEE SA cites sub-microsecond time sync | Class A protected window, FTTI <= 20 ms *(illustrative)* | Latency target <= 10 ms for camera streams *(illustrative)*; gate cycle <= 1 ms *(assumption)* |
| Gateway routing throughput | S32G3 PFE2: **3 Gbps at 64-byte fast-path forwarding**, 3 x 2.5 Gbps Ethernet ports, 20 MB SRAM; S32G2 2 Gbps at 64 B | `ECU-NW-CGW` static route table on S32G3 | Sourced silicon ceiling; lane-aggregated throughput *(assumption)* |
| TSN switch throughput | SJA1110 non-blocking multigig switch core with integrated 100BASE-T1 PHYs, TCAM, 802.1AS middleware | 2 switch planes ring A/B | Sourced architecture; per-plane Gbps rating *(assumption)* |
| Diagnostics throughput | DoIP over TCP/UDP 13400; TLS port 3496 optional | `ECU-NW-DIAG` on S32G3 | Sourced; flash sector throughput *(assumption)* |
| HPC power / cooling | Multi-SoC L4 compute thermal literature assumes **200 W per SoC** and liquid cooling for high-density ADAS ECUs; Delta AD/ADAS cold plate for multi-source heat | `HPC-CENTRAL` 25–45 W, `HPC-ADAS` 60–110 W, `HPC-COCKPIT` 35–70 W *(illustrative)* | 01c figures *(illustrative)*; 200 W/SoC literature example *(assumption)*; cold-plate duty cycle *(assumption)* |
| Vehicle quiescent current | No public OEM figure; 01c <= 30 mA total vehicle | <= 30 mA *(illustrative)*, <= 5 mA per ZCU *(illustrative)* | *(illustrative)* pending measured sleep rails and TC10/PNC calibration |

---

## 5. Production-reality architecture views

### 5.1 Signal-to-service, TSN switch and dual-domain time flow

```mermaid
flowchart LR
  subgraph RIM["Regional I/O and rim buses"]
    ZCU["ZCU-FL FR RL RR CP gateway and Translation SWC"]
    CAN["CAN FD and LIN rim I O"]
  end
  subgraph BACKBONE["Deterministic backbone"]
    SW["ECU-NW-SW TSN switch 802.1Qbv Qci CB"]
    FW["ECU-NW-FW MACsec and VLAN trust zones"]
    CGW["ECU-NW-CGW SOME/IP and DoIP gateway"]
    GM1["ECU-NW-TSYNC primary grandmaster"]
    GM2["Secondary gPTP domain at HPC"]
  end
  subgraph COMPUTE["High performance compute"]
    CENTRAL["HPC-CENTRAL orchestration and diagnostics"]
    ADAS["HPC-ADAS DDS fusion and safety island"]
    CP["HPC-COCKPIT hypervisor QM and warning VM"]
  end
  CAN -- "Sourced Aptiv class up to 20 CAN and 28 LIN" --> ZCU
  ZCU -- "100 or 1000BASE-T1 SOME/IP or IEEE1722 ACF" --> SW
  SW -- "802.1Qci policing and 802.1Qbv gates" --> FW
  FW -- "MACsec protected VLANs" --> CGW
  CGW -- "Service discovery and S2S" --> CENTRAL
  FW -- "Multigig sensor aggregation" --> ADAS
  FW -- "Cluster and HMI services" --> CP
  GM1 -- "Primary gPTP domain" --> SW
  GM2 -- "Secondary gPTP domain 802.1ASdm" --> SW
  SW -- "Dual domain time to end stations" --> ZCU
```

### 5.2 Dual-domain gPTP grandmaster failover sequence

```mermaid
sequenceDiagram
  participant GM1 as "Primary grandmaster ECU-NW-TSYNC"
  participant GM2 as "Secondary grandmaster domain at HPC"
  participant BR as "ECU-NW-SW time aware bridges"
  participant ES as "HPC-ADAS end station"
  participant SAFE as "Safety supervisor"
  GM1->>BR: "Primary domain Sync Follow_Up and pDelay"
  GM2->>BR: "Secondary domain Sync Follow_Up"
  BR->>ES: "Forward both domains with residence correction"
  ES->>ES: "Select primary time and validate skew"
  GM1--xBR: "Primary GM or GNSS 1PPS lost"
  BR->>ES: "Indicate timing impairment and hot standby quality"
  ES->>GM2: "Select secondary domain time via interworking function"
  ES->>SAFE: "Report sync source and jitter status"
  SAFE->>SAFE: "Reject unsynchronised sensor frames if out of budget"
  GM1->>BR: "1PPS restored and drift tracking TLV valid"
  BR->>ES: "Primary domain requalifies"
  ES->>SAFE: "Restore primary time source"
```

### 5.3 Grandmaster and timebase state machine

```mermaid
stateDiagram-v2
  state "FREE RUN" as FREE_RUN
  state "PRIMARY LOCK" as PRIMARY_LOCK
  state "DUAL DOMAIN" as DUAL_DOMAIN
  state "HOT STANDBY" as HOT_STANDBY
  state "HOLDOVER" as HOLDOVER
  state "TIME INVALID" as TIME_INVALID
  [*] --> FREE_RUN
  FREE_RUN --> PRIMARY_LOCK: "1PPS valid and quality accepted"
  PRIMARY_LOCK --> DUAL_DOMAIN: "Secondary domain active"
  DUAL_DOMAIN --> HOT_STANDBY: "Primary GM lost"
  HOT_STANDBY --> DUAL_DOMAIN: "Primary GM requalified"
  HOT_STANDBY --> HOLDOVER: "Secondary domain invalid"
  HOLDOVER --> DUAL_DOMAIN: "Oscillator holdover inside budget"
  HOLDOVER --> TIME_INVALID: "Holdover timer expired"
  PRIMARY_LOCK --> TIME_INVALID: "Clock fault or skew violation"
  TIME_INVALID --> FREE_RUN: "Recovery and reinit"
  TIME_INVALID --> [*]
```

### 5.4 Technology maturity gate for variant selection

```mermaid
flowchart TD
  START["Candidate D7 technology"] --> STD{"Standard published and stable"}
  STD -- "No" --> DEFER["Defer to research backlog"]
  STD -- "Yes" --> SIL{"Automotive silicon and TSN conformance available"}
  SIL -- "No" --> OPTION["Premium or ADS variant option only"]
  SIL -- "Yes" --> FIELD{"Measured vehicle traffic and thermal evidence"}
  FIELD -- "No" --> CAL["Calibrate gate control lists and power budget"]
  FIELD -- "Yes" --> RELEASE["Approve for series variant BOM"]
  CAL --> RELEASE
  OPTION --> RELEASE
```

---

## 6. Reality-gap ledger versus 01c catalogue

| # | 01c claim / selection | Web-evidence reality | Gap and recommended 01d calibration |
|---|---|---|---|
| G1 | `HPC-ADAS` and `ECU-NW-SW` use **10GBASE-T1**; `ECU-NW-SW` has 10G PHYs | 802.3ch-2020 defines 2.5/5/10GBASE-T1 with shielded 15 m links; OPEN Alliance TC9 channel specs exist; 2026 production AV presentation cites 2.5/5/10G+ aggregation, but no volume passenger-car BOM publishes 10GBASE-T1 on all zone uplinks | Mark 10GBASE-T1 as premium/ADS *(assumption)*; default volume HPC-ADAS to 1/2.5/5GBASE-T1, reserve 10G for sensor aggregation and 802.3cy 25G for next generation |
| G2 | Two full TSN planes with 802.1Qbv/Qci/CB on all four ZCUs | IEEE 802.1DG-2025 was only published 2025-06; feature support varies by switch silicon; field reports show Qbv schedule and gPTP recovery overruns; certification test capacity is constrained | Calibrate TSN feature set per variant and silicon; make Qci/CB dual-plane mandatory only where ADS fail-operational is active; measure gPTP recovery on target hardware |
| G3 | `ECU-NW-TSYNC` single GNSS GM + holdover + BMCA re-election | 802.1ASdm-2024 / 802.1AS-2025 hot standby, two gPTP domains, IWF and drift TLV; automotive profile favours static external port configuration without BMCA; 2026 production AV uses primary + HPC-created secondary domain | Replace BMCA-only redundancy state model with dual-domain hot standby plus IWF and time-integrity skew rejection |
| G4 | No CAN XL in D7 stack or BOM; CAN FD at 2 Mbit/s *(assumption)* | CAN XL standardised in ISO 11898-1:2024 (2048 B, 20 Mbit/s) with SIC XL PHYs and R24-11 `CanXlProps`; public tool/IP evidence is still FPGA/evaluation-stage | Keep CAN FD on volume rim buses; reserve CAN XL for diagnostic/flash and future zonal trunks, not ASIL-D rim actuation |
| G5 | `ECU-NW-CGW` "signal-to-service Translation SWC" | CP R24-11 Translation SWC over SOME/IP is production-ready; AP RS_CM_00004/00006 IEEE 1722 S2S requirements are marked DRAFT in R24-11 and CP `IEEE1722Tp` has CDD-only limitations (no RTE) | Use SOME/IP + E2E + SecOC S2S as baseline; treat IEEE 1722 ACF tunneling as forward-compatible option requiring OEM conformance evidence |
| G6 | `ECU-NW-BGW` SOME/IP↔DDS bridge | R24-11 standardises SOME/IP-SD and DDS Service Discovery separately; no standard cross-protocol bridge service | Keep as OEM integration vECU *(assumption)*; verify latency, QoS mapping and security boundary before committing |
| G7 | `ECU-NW-FW` as separate vECU on `HPC-CENTRAL` | Production silicon integrates MACsec PHYs, switch TCAM/ACL, HSM and IDS taps across S32G3/SJA1110; central networking HCP5 in E3 1.2 is a physical node | Decide physical inline firewall appliance versus virtual partition per variant; align with ISO/SAE 21434 TARA and UN R155 CSMS |
| G8 | Three HPCs + four ZCUs topology | Audi E3 1.2 production uses five HCPs with Gigabit Ethernet; Aptiv offers 2/3/4-zone scalable options | Treat 4+3 as superset reference architecture, not a single OEM BOM; map `ECU-NW-*` vECUs to physical HCP/switch partitions per variant |
| G9 | `HPC-COCKPIT` hypervisor QM/ASIL-B VM split and D7 `ASIL-B(D)` requirements | Type-1 hypervisor consolidation is real (QNX OS/Hypervisor 8, Linux/Android guests), but shared GPU/NPU/DMA interference needs explicit IOMMU and bandwidth analysis; ISO 26262-9 Clause 5 Table 1 decomposes safety requirements only (hardware metrics stay at parent ASIL), with Clause 7 dependent failure analysis required | Require freedom-from-interference and HARA/DFA independence evidence plus an independent safety island; do not claim ASIL-D from hypervisor alone or use `ASIL-B(D)` without a decomposed parent requirement |
| G10 | `ECU-NW-DIAG` optional TLS 3496 *(assumption)* | ISO 13400-2:2025 lists TLS as optional and DoIP firewall as optional; UDS `0x29` Authentication complements channel protection | Keep TLS optional per CSMS/TARA; document authenticated diagnostic activation policy for workshop and OTA flows |
| G11 | 100/1000BASE-T1 plus CAN FD/LIN at the rim; no 10BASE-T1S | IEEE 802.3cg 10BASE-T1S multidrop and IEEE 1722-based OEM edge architectures are being adopted (<https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf>, accessed 2026-12-26) | Add optional 10BASE-T1S sensor ring to `VAR-CEV-001` / `VAR-CVAN-001` superset as cost-down path |
| G12 | `HPC-ADAS` 60–110 W active, `HPC-CENTRAL` 25–45 W *(illustrative)* | Literature example assumes up to 200 W per L4 ADAS SoC with liquid cold plate; public OEM HPC power figures are not published | Replace *(illustrative)* budgets with measured SoC + PHY + switch power at worst-case ambient and coolant temperature |

---

## 7. Open calibration checklist

1. **Zone uplink rate:** select 100BASE-T1 / 1000BASE-T1 / 2.5GBASE-T1 per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` from measured per-zone traffic; keep 10GBASE-T1 as ADS-premium option *(assumption)*.
2. **TSN feature activation:** choose 802.1Qbv gate control lists, 802.1Qci stream filters, 802.1CB FRER paths and 802.1Qav/ATS/CQF modes against IEEE 802.1DG-2025 and the selected switch silicon; build schedules from measured burst profiles, not synthetic traffic models.
3. **Time redundancy:** confirm dual-domain gPTP grandmaster layout (primary GM plus HPC secondary domain), IWF placement, drift-tracking TLV use, per-hop asymmetry compensation, GNSS spoof plausibility and holdover budget against IEEE 802.1AS-2025 and `P802.1DGei`.
4. **Timing budgets:** measure end-station gPTP recovery time, E2E latency and jitter on target silicon; replace the 01c 30 s holdover and <= 20 ms FTTI *(illustrative)* values with measured worst-case values tied to OEM HARA.
5. **S2S realisation:** fix which signals cross via CP Translation SWC + SOME/IP, whether IEEE 1722 ACF TSCF/NTSCF is enabled, byte-order and E2E/SecOC protection, and the AUTOSAR release conformance status of any DRAFT requirements used.
6. **Middleware boundary:** define whether `ECU-NW-BGW` bridges SOME/IP and DDS, with QoS mapping, service authentication and liveness supervision; otherwise run separate service domains.
7. **Firewall placement:** decide MACsec termination (PHY/MAC), VLAN trust-zone map, switch TCAM rules, IDS mirror port and deny-by-default policy location between `ECU-NW-FW` and `ECU-NW-SW`.
8. **Diagnostics security:** set DoIP TLS 3496 enablement, routing-activation types, UDS `0x29` Authentication and `0x27` security levels, logical-address allowlist and diagnostic gateway rules per UN R155 CSMS.
9. **CAN XL roadmap:** decide whether R24-11 `CanXlProps` configuration is carried in the manifest while retaining CAN FD transceivers for series rim buses.
10. **Power and thermal:** measure active, peak and quiescent draw of selected SoCs, 100/1000/2.5GBASE-T1 PHYs and switch devices; size liquid cold plate and coolant loop for worst-case ambient; validate <= 30 mA parked target *(illustrative)*.
11. **Hypervisor separation and decomposition evidence:** document CPU pinning, memory/device partitioning, IOMMU ownership, DMA/GPU/NPU bandwidth budgets and independent safety-island supervision for `HPC-CENTRAL`, `HPC-ADAS` and `HPC-COCKPIT`; record HARA/DFA parent safety requirement, independence argument and retained hardware metric targets for every `ASIL-B(D)` requirement.
12. **Physical vs virtual partitioning:** map the six `ECU-NW-*` vECUs and `ECU-ZC-REF` baseline package onto physical HCP, switch and ZCU modules for each variant, including redundant supply and clock domains.

---

## Reality Cross-Check

The 01c D7 architecture is **directionally consistent with production reality** in four respects: regional I/O and power consolidation into zone controllers (Aptiv portfolio), multi-HCP central/domain compute with Gigabit Ethernet (Audi E3 1.2), S2S translation between Classic signal-based and Adaptive service-based ECUs (AUTOSAR R24-11), and AES/SecOC/MACsec plus authenticated diagnostics on the backbone. Three areas require explicit downgrade or upgrade before 01d requirements freeze: **10GBASE-T1** and **full four-zone dual-plane TSN** are not volume-proven defaults; **gPTP grandmaster redundancy** has moved beyond single-GM BMCA to dual-domain hot standby; and **CAN XL** is standard- and tool-ready but not yet a series rim bus. All numeric envelopes not backed by a cited source are explicitly *(illustrative)* or *(assumption)* and must be measured on the selected variant BOM.

---

## References

1. AUTOSAR Adaptive Platform overview and Signal-to-Service Translation — <https://www.autosar.org/standards/adaptive-platform> — accessed 2026-12-26.
2. AUTOSAR AP R24-11 Explanation of Adaptive Platform Software Architecture (S2S, SOME/IP, MACsec, `CanXlProps`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf> — accessed 2026-12-26.
3. AUTOSAR AP R24-11 Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006`) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
4. AUTOSAR AP R24-11 Release Overview (Deterministic Communication with TSN, DDS, E2E) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf> — accessed 2026-12-26.
5. AUTOSAR CP R24-11 Specification of IEEE1722 Transport Protocol Module — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
6. AUTOSAR CP R24-11 Layered Software Architecture (Translation Software Component) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
7. AUTOSAR FO R24-11 SOME/IP Service Discovery, DDS Service Discovery and SecOC protocols — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf>, <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf> — accessed 2026-12-26.
8. IEEE Std 802.1DG-2025 Automotive TSN Profile and IEEE SA TSN overview — <https://standards.ieee.org/ieee/802.1DG/7480/>, <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26.
9. IEEE Std 802.1AS-2025 (gPTP) and IEEE 802.1ASdm-2024 Hot Standby — <https://standards.ieee.org/standard/802_1AS-2025.html>, <https://ieeexplore.ieee.org/document/10707145> — accessed 2026-12-26.
10. IEEE 802.1Qbv-2015, 802.1Q-2022, 802.1CB-2017 and 802.1DG time-sync profile contribution — <https://standards.ieee.org/ieee/802.1Qbv/6068>, <https://standards.ieee.org/ieee/802.1Q/10323>, <https://standards.ieee.org/ieee/802.1CB/5703>, <https://www.ieee802.org/1/files/public/docs2022/dg-turner-ModuleProfiles-0422-v02.pdf> — accessed 2026-12-26.
11. IEEE Std 1722-2016 AVTP Transport Protocol — <https://ieeexplore.ieee.org/document/7782716> — accessed 2026-12-26.
12. IEEE E&IP@ATD 2026 production gPTP deployment and OEM 10BASE-T1S/IEEE 1722 talks — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf>, <https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf> — accessed 2026-12-26.
13. Aptiv Zone Controllers, Smart Vehicle Architecture and white paper — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers>, <https://www.aptiv.com/docs/default-source/white-papers/2023_aptiv_whitepaper_zonecontroller.pdf?sfvrsn=c1f9163d_29> — accessed 2026-12-26.
14. Audi E3 1.2 five-HCP production architecture and PPE media release — <https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925>, <https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954> — accessed 2026-12-26.
15. NXP S32G3 production launch, engineering bulletin and SJA1110 TSN switch fact sheet — <https://www.nxp.com/company/blog/accelerating-software-defined-vehicles-and-safety-processing-with-nxp-s32g3-processors:BL-NXP-S32G3-PROCESSORS>, <https://www.nxp.com/docs/en/engineering-bulletin/EB00922.pdf>, <https://www.nxp.com/docs/en/fact-sheet/SJA1110AUTESFS.pdf> — accessed 2026-12-26.
16. NXP central compute reference portfolio (MACsec PHYs and zone processors) — <https://www.nxp.com/applications/CENTRAL-COMPUTE?tid=vancentral-compute> — accessed 2026-12-26.
17. QNX for Automotive hypervisor and mixed-criticality consolidation brief — <https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf> — accessed 2026-12-26.
18. TTTech zFAS series-production modular ECU platform — <https://tttech.com/press/scalable-safe-ecu-platform-for-autonomous-driving-is-going-into-series-production-and-is-now-available-worldwide-as-a-modular-technology-kit> — accessed 2026-12-26.
19. ISO 13400-2:2025 DoIP (optional TLS and firewall) — <https://www.iso.org/fr/standard/13400-2?browse=ics> — accessed 2026-12-26.
20. ISO 11898-1:2024 / 11898-2:2024 CAN XL (Bosch IP module status; CiA CAN XL; PEAK-System CAN XL tool chain) — <https://www.bosch-semiconductors.com/products/ip-modules/can-ip-modules/can-xl.html>, <http://www.can-cia.com/can-knowledge/can-xl>, <https://www.peak-system.com/de/produkte/hardware/externe-pc-interfaces/pcan-xl-starter-bundle> — accessed 2026-12-26.
21. 100BASE-T1 and 1000BASE-T1 PHY engineering overview; Aptiv automotive data connectivity white paper (802.3ch rates) — <https://www.peak-system.com/know-how/blog/100base-t1-and-1000base-t1-what-engineers-need-to-know>, <https://www.aptiv.com/docs/default-source/white-papers/wp_the-future-of-automotive-data-connectivity-chinese_25_7_22.pdf?sfvrsn=343df53d_24> — accessed 2026-12-26.
22. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
23. Delta AD/ADAS ECU liquid cold plate; ASME thermal paper on 200 W ADAS SoC budget — <https://www.deltaww.com/en-US/products/fans-and-thermal-management_automotive-thermal/AD-ADAS-ECU-Cold-Plate>, <https://asmedigitalcollection.asme.org/HT/proceedings/HT2022/85796/V001T16A001/1146563> — accessed 2026-12-26.
24. ITU-T X.1381 security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
25. Secondary field and market reports on zonal TSN deployment limits — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production>, <https://markwideresearch.com/automotive-ethernet-switches-market>, <https://diadrom.com/insights/doip-iso-13400> — accessed 2026-12-26.
