# 2026 Network Topology Addenda (`NET-TOPO-018` to `NET-TOPO-031`)

**Layer:** `book/03b-networks/`  
**Status:** Addendum baseline, 2026-12-26  
**Extends:** [NET-TOPO topology catalogue](topology-catalogue.md) (`NET-TOPO-001` to `NET-TOPO-016`), [network layer overview](README.md), [variant topology index](variant-topologies/README.md)  
**Related:** [D7 web evidence](../01d-domain-ecu-vmodel/web-evidence/07-zonal-gateways-and-hpc.md), [D7 domain requirements](../01d-domain-ecu-vmodel/domains/07-zonal-gateways-and-hpc.md), [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md), [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md)  
**Scope:** Cross-check of the 17 existing topologies (`NET-TOPO-001` to `NET-TOPO-016`) against 2026 production and upcoming software-defined-vehicle (SDV) network design. New/extended technology, topology, and end-to-end path IDs are defined here for adoption by the per-variant pages without renumbering existing IDs.  
**Evidence notation:** Standard-defined facts cite a published edition; all bus loads, hop latencies, node counts, cable lengths, safety allocations, and FTTI figures are engineering budgets marked *(illustrative)* or *(assumption)* and require measurement on the selected variant BOM, OEM HARA/TARA, and traffic matrix.

---

## 1. Index and Variant Applicability

| ID | Technology / path | Applies to variants *(assumption)* | Relation to `NET-TOPO-001..017` | 2026 status |
|---|---|---|---|---|
| `NET-TOPO-018` | 10BASE-T1S multidrop edge segment with PLCA | `VAR-CEV-001`, `VAR-CVAN-001`; optional on `VAR-PSUV-001` | Cost-down extension of `NET-TOPO-003`, alternative to `NET-TOPO-001`/`002` edge rim | Widely adopted in 2026 body/chassis/powertrain edge segments; latency/jitter under active standardisation |
| `NET-TOPO-019` | CAN XL zonal trunk and high-payload diagnostic/flash path | `VAR-PSUV-001` (ADS premium), `VAR-CVAN-001` (fleet service); not volume rim | Extends `NET-TOPO-001`; complements `NET-TOPO-014`/`015` | Standard and tool/IP ready; evaluation/early-adoption, not series rim-bus replacement |
| `NET-TOPO-020` | Multi-gigabit 2.5/5/10GBASE-T1 and 25GBASE-T1 sensor aggregation | `VAR-PSUV-001`, ADS/robaxi-class extensions | Extends `NET-TOPO-005` with 25 Gbit/s and channel constraints | Production sensor aggregation at 2.5/5/10 Gbit/s; 25 Gbit/s next generation |
| `NET-TOPO-021` | IEEE 802.1DG-2025 bounded-latency TSN profile | `VAR-PSUV-001` (selective per port), optional on `VAR-CEV-001` | Refines `NET-TOPO-006`, `NET-TOPO-012` | Published 2025-06-06; selective feature activation, not universal full TSN |
| `NET-TOPO-022` | Dual-domain gPTP hot standby and time-integrity path | `VAR-PSUV-001` (fail-operational ADS), optional `VAR-CEV-001` | Replaces single-GM BMCA assumption in `NET-TOPO-006`/`012` | Consolidated into IEEE 802.1AS-2025; production two-domain deployments |
| `NET-TOPO-023` | Signal-to-service translation (`S2S`): SOME/IP baseline and IEEE 1722 ACF option | All three variants | Refines `NET-TOPO-007`, `NET-TOPO-010` | CP Translation SWC + SOME/IP production-ready; IEEE 1722 S2S requirements DRAFT in R24-11 |
| `NET-TOPO-024` | A2B daisy-chain audio and rim-sensor bus | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` | New rim-bus technology beside `NET-TOPO-002` LIN | Production in audio/cabin sensing; daisy-chain, not redundant ring |
| `NET-TOPO-025` | GMSL2 / FPD-Link III camera and display SerDes links | `VAR-PSUV-001`, ADAS variants of `VAR-CEV-001` | New sensor/display link beside `NET-TOPO-003`/`005` | High-volume production for camera and display |
| `NET-TOPO-026` | Authenticated external diagnostics: DoIP + TLS + `0x29` + SOVD | All three variants | Extends `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-014` | ISO 13400-2:2025 + AUTOSAR SOVD; TLS and firewall optional, must be enabled explicitly |
| `NET-TOPO-027` | C-V2X PC5 / NR-V2X direct RF path | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` (region-gated) | New external RF path feeding `NET-TOPO-010`/`015` | Production in regions with PC5 spectrum allocation |
| `NET-TOPO-028` | GNSS RF ingress to vehicle time and position authority | All three variants | Supplies grandmaster reference for `NET-TOPO-006`, `NET-TOPO-022` | Production with spoof/jam plausibility and dead-reckoning holdover |
| `NET-TOPO-029` | LIN 2.2A / ISO 17987-2025 mixed rim segment | All three variants | Clarifies `NET-TOPO-002` edition and frame-capacity claim | LIN 2.2A installed base; ISO 17987:2025 parts 1-4 current |
| `NET-TOPO-030` | FlexRay legacy time-triggered chassis backbone | `VAR-CVAN-001` legacy fleet, older platforms only | Migration path from legacy to `NET-TOPO-001`/`006` | ISO 17458:2013 confirmed; no new edition, niche/legacy |
| `NET-TOPO-031` | ISO 15118-20 PLC charging communication path | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` | New external EVSE path into gateway security zone | ISO 15118-20:2022 + Amd 1:2026, TLS/V2G PKI; gateway isolation mandatory |

---

## 2. `NET-TOPO-018` — 10BASE-T1S Multidrop Edge Segment with PLCA

- **Variant applicability:** `VAR-CEV-001` and `VAR-CVAN-001` rim sensor/actuator cluster behind `ECU-ZONE-ZCU`; optional on `VAR-PSUV-001` for non-safety comfort rim. *(assumption)*
- **Bandwidth / load budget:** 10 Mbit/s shared half-duplex mixing segment (IEEE 802.3cg-2019 Clause 147; enhanced by IEEE 802.3da-2026); objective at least 8 PHYs over at least 25 m trunk with stubs <= 10 cm per OPEN Alliance interoperability suite; steady-state target <= 40 percent of 10 Mbit/s aggregated, including PLCA round empty cycles, SOME/IP-SD and gPTP event traffic *(illustrative)*. Must enable Physical Layer Collision Avoidance (PLCA, Clause 148) for bounded access; plain CSMA/CD is not deterministic.
- **Latency:** PLCA worst-case access delay scales with station count, maximum burst size and per-node transmit opportunity; 2026 IEEE 802.3 PLCA Call For Interest documents that this bound and its jitter are too large for tightly bounded control loops (for example wheel-spin-to-brake actuation). Use only where application loop times are >= 10 ms *(assumption)*; tight loops stay on CAN FD (`NET-TOPO-001`) or TSN scheduled Ethernet (`NET-TOPO-021`).
- **Redundancy:** Single shared mixing segment; no link-level FRER. Segment split into two PLCA buses or fallback to dedicated 100BASE-T1 links for safety-relevant branches *(assumption)*; node power-fault isolation via zone eFuse.
- **Safety / cyber zone:** Body/comfort rim zone behind `ECU-ZONE-ZCU`; default-deny gateway forwarding per catalogue section 8; safety-related signals carry E2E counter and timeout supervision (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`). Do not allocate ASIL-D actuation to a single PLCA mixing segment without a measured worst-case latency proof and independent safe-state path *(assumption)*.
- **Protocol stack:** IEEE 802.3cg-2019 / 802.3da-2026 10BASE-T1S PHY + PLCA RS -> IEEE 802.3 MAC -> IPv4/UDP -> AUTOSAR SOME/IP or SOME/IP-SD (UDP 30490 confined to VLAN) / DoIP only via gateway; gPTP timestamping support in 802.3da multidrop PHY; UDSonIP at the edge node where supported.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    ZCU["Zone gateway - ECU-ZONE-ZCU PLCA coordinator node 0"] --> SEG["10BASE-T1S mixing segment NET-TOPO-018"]
    SEG --> S1["Sensor node 1 - PLCA TO 1"]
    SEG --> S2["Sensor node 2 - PLCA TO 2"]
    SEG --> S3["Actor node 3 - PLCA TO 3"]
    SEG --> S4["Switch node 4 - PLCA TO 4"]
    ZCU --> UP["100BASE-T1 or 1000BASE-T1 zone uplink NET-TOPO-003 NET-TOPO-004"]
    UP --> CG["Central gateway NET-TOPO-010"]
```

- **Reality cross-check:** IEEE 802.3da-2026 (enhancement of 10 Mb/s multidrop, published 2026-03-11) and the 2026 IEEE 802.3 PLCA CFI confirm wide adoption in body/chassis/powertrain edge networks, while explicitly flagging PLCA latency/jitter and scalability limits for control loops; the 2026 OEM IEEE Ethernet & IP Automotive Technology Day presentation reports OEMs adopting 10BASE-T1S and IEEE 1722. Claim in existing `NET-TOPO-002`/`011` that rim buses are only CAN FD/LIN is therefore incomplete.
- **Primary references:** [IEEE 802.3da-2026](https://standards.ieee.org/ieee/802.3da/10282) - accessed 2026-12-26; [IEEE 802.3cg-2019](https://standards.ieee.org/ieee/802.3cg/7308) - accessed 2026-12-26; [IEEE 802.3 July 2026 PLCA CFI](https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf) - accessed 2026-12-26; [OPEN Alliance 10BASE-T1S Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf) - accessed 2026-12-26; [IEEE E&IP@ATD 2026 OEM 10BASE-T1S / IEEE 1722 presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf) - accessed 2026-12-26.

---

## 3. `NET-TOPO-019` — CAN XL Zonal Trunk and High-Payload Flash Path

- **Variant applicability:** `VAR-PSUV-001` zonal trunk/ADS data path and `VAR-CVAN-001` fleet high-payload service path *(assumption)*; explicitly **not** a volume replacement for CAN FD rim buses in `VAR-CEV-001`.
- **Bandwidth / load budget:** Arbitration phase 0 to 1 Mbit/s; data phase up to 20 Mbit/s with CAN SIC XL transceivers (CiA 610-3 FAST mode), up to 8 Mbit/s with CAN SIC (CiA 601-4), up to 2 Mbit/s with CAN FD transceivers; variable payload 1 to 2048 byte in 1-byte steps (ISO 11898-1:2024); 11-bit priority ID plus 32-bit acceptance field, VCID virtual networks, SDT payload-type indication. Steady-state target <= 45 percent at configured data rate *(illustrative)*; retain burst headroom for 2048-byte diagnostic/flash frames and gateway OTA relay.
- **Latency:** Arbitration remains priority-based and bounded by the 1 Mbit/s arbitration phase; a 2048-byte frame at 20 Mbit/s occupies roughly 0.82 ms on the wire plus transceiver mode-switch and PWM decoding overhead *(illustrative calculation)*; therefore large XL frames must not share a tight control-loop priority class with short CAN FD frames. CAN XL CANsec (authenticated/encrypted) adds processing delay *(assumption)*.
- **Redundancy:** Dual CAN XL trunks behind independent zone supply/transceiver channels for ADS-grade variants *(assumption)*; CAN XL nodes are backward-compatible with CAN CC/FD frames on the same bus, enabling phased migration. CAN SIC XL selective wake is not available (CiA CAN Newsletter 3/2024), so partial networking (`NET-TOPO-016`) must remain on a separate CAN FD/LIN rim segment.
- **Safety / cyber zone:** Powertrain/chassis safety zone or zonal aggregation zone behind `ECU-NW-CGW`; E2E protection (`REQ-BODY-SYS-021`) plus CANsec where TARA requires authenticity. Because CAN SIC XL FAST mode disables error signaling, do not rely on CAN XL FAST mode alone for ASIL-D rim actuation without an independent supervision channel *(assumption)*.
- **Protocol stack:** ISO 11898-1:2024 CAN XL DLL/PCS -> ISO 11898-2:2026 / CAN SIC XL PMA -> CAN XL driver (AUTOSAR CP R24-11 `CanXlProps`, `CanXLDriver`) -> CANsec (optional) -> ISO-TP / ISO 14229-1:2026 UDS on CAN XL for diagnostic and flash; Ethernet-frame tunnelling / service-oriented payloads via SDT/VCID.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    ZGW["Zone gateway - ECU-ZONE-ZCU CAN XL controller"] --> XL["CAN XL trunk NET-TOPO-019"]
    XL --> N1["CAN XL node - up to 2048 byte frame"]
    XL --> N2["CAN FD node - 64 byte frame coexisting"]
    XL --> N3["Legacy CAN CC node - 8 byte frame"]
    ZGW --> PN["Separate CAN FD rim with partial networking NET-TOPO-001 NET-TOPO-016"]
    ZGW --> ETH["2.5GBASE-T1 uplink NET-TOPO-020"]
    ETH --> CG["Central gateway - S2S and OTA relay NET-TOPO-010 NET-TOPO-023"]
```

- **Reality cross-check:** Existing `NET-TOPO-001` cites ISO 11898-1:2024 but describes only CAN FD 64-byte frames; the 2024 edition actually specifies CAN CC, CAN FD, CAN XL and CAN FD light, with 2048-byte XL data fields and up to 20 Mbit/s via CAN SIC XL. D7 web evidence G4 confirms CAN XL is standard-, IP- and tool-ready but still evaluation/early-adoption stage; the correct 2026 allocation is zonal trunk/diagnostic/flash, not series rim actuation.
- **Primary references:** [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) - accessed 2026-12-26; [CiA CAN XL technical overview](https://www.can-cia.org/can-knowledge/can-xl) - accessed 2026-12-26; [CiA CAN XL key features](https://www.can-cia.org/canxl) - accessed 2026-12-26; [AUTOSAR CP R24-11 CAN XL Driver](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) - accessed 2026-12-26; [CiA CAN XL Overview webinar 2026-11-03](https://www.can-cia.org/fileadmin/canxl/webinars/2026-11-03/2026_11_03_CAN_XL_overview_v3.pdf) - accessed 2026-12-26; [TI Comparison of CAN, CAN FD and CAN XL (SDAA190, 2026)](https://www.ti.com/lit/pdf/SDAA190) - accessed 2026-12-26.

---

## 4. `NET-TOPO-020` — Multi-Gigabit 2.5/5/10GBASE-T1 and 25GBASE-T1 Sensor Aggregation

- **Variant applicability:** `VAR-PSUV-001` HPC-ADAS sensor aggregation and redundant backbone; optional high-content `VAR-CEV-001` ADS package. 25GBASE-T1 is forward-looking *(assumption)*.
- **Bandwidth / load budget:** IEEE 802.3ch-2020 Clause 149 defines 2.5/5/10GBASE-T1 (PAM-4 with PAM-2 training, RS-FEC, full-duplex point-to-point, >= 15 m with up to 4 inline connectors, shielded balanced pair; symbol rates 1.40625 / 2.8125 / 5.625 GBd). IEEE 802.3cy-2023 Clause 165 defines 25GBASE-T1 (14.0625 GBd PAM-4, >= 11 m, up to 2 inline connectors). Campus target <= 50 percent link utilisation for uncompressed camera/radar bursts plus OTA staging *(illustrative)*; at 10 Gbit/s this allows <= 5 Gbit/s sustained aggregated sensor payload per link. RS-FEC adds PHY latency (interleaver delay rises with rate) and power, so 2.5 Gbit/s is preferred for zone uplinks and 5/10 Gbit/s for HPC sensor aggregation *(assumption)*.
- **Latency:** PHY serialization at 10 Gbit/s for a 1500-byte frame is ~1.2 us plus RS-FEC/interleaver and switch queuing *(illustrative)*; 802.1Qbv scheduled windows (`NET-TOPO-021`) dominate worst-case latency. IEEE 802.3cz-2023 optical 2.5/5/10/25/50GBASE-AU is an alternative for EMC-constrained long runs.
- **Redundancy:** Dual independent shielded-pair routes to two switch planes with IEEE 802.1CB FRER (`NET-TOPO-012`, `NET-TOPO-021`); independent power domains. Shielded cable requires connector-count and bend-radius control; up to 4 inline connectors at 2.5/5/10 Gbit/s and only 2 at 25 Gbit/s.
- **Safety / cyber zone:** Central compute / ADS safety zone; MACsec (IEEE 802.1AE) on multi-gig links where TARA requires confidentiality/integrity; QoS isolation prevents best-effort IVI/OTA bursts from starving ADAS streams (`REQ-NW-IF-001`, `REQ-NW-SEC-*`).
- **Protocol stack:** IEEE 802.3ch-2020 / 802.3cy-2023 PHY -> IEEE 802.1AE MACsec (optional) -> IEEE 802.1Q bridge with 802.1Qbv/Qci/CB -> IEEE 802.1AS-2025 gPTP -> IEEE 1722 AVTP (camera/audio streams) and/or AUTOSAR SOME/IP / DDS over UDP -> `HPC-ADAS`.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    CAM["Camera and radar cluster - uncompressed streams"] --> PHY["5GBASE-T1 or 10GBASE-T1 NET-TOPO-020"]
    PHY --> SWA["TSN switch plane A - 802.1Qbv Qci CB"]
    CAM --> PHYB["Independent 5GBASE-T1 link"]
    PHYB --> SWB["TSN switch plane B - FRER duplicate"]
    SWA --> HPC["HPC-ADAS sensor fusion"]
    SWB --> HPC
    SWA --> MAC["MACsec domain boundary NET-TOPO-021"]
    MAC --> CG["Central gateway NET-TOPO-010"]
```

- **Reality cross-check:** Existing `NET-TOPO-005` lists only IEEE 802.3ch-2020 and calls 2.5 Gbit/s a premium redundancy choice; 2026 production AV evidence shows 2.5/5/10G+ sensor aggregation, but D7 gap G1 cautions that 10GBASE-T1 is not a volume passenger-car default for all zone uplinks. 25GBASE-T1 (IEEE 802.3cy-2023) is missing from `NET-TOPO-005` altogether and belongs in the forward-looking ADS budget, not volume BOMs.
- **Primary references:** [IEEE 802.3ch-2020](https://standards.ieee.org/ieee/802.3ch/7058) - accessed 2026-12-26; [IEEE 802.3cy-2023](https://standards.ieee.org/ieee/802.3cy/10280) - accessed 2026-12-26; [IEEE SA Amendments to IEEE Std 802.3-2022](https://standards.ieee.org/beyond-standards/802-3-2022-amendments) - accessed 2026-12-26; [IEEE E&IP@ATD 2026 production gPTP deployment](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) - accessed 2026-12-26.

---

## 5. `NET-TOPO-021` — IEEE 802.1DG-2025 Bounded-Latency TSN Profile

- **Variant applicability:** `VAR-PSUV-001` ADS and safety-relevant chassis/control streams; selective per-port activation on `VAR-CEV-001`/`VAR-CVAN-001` only where a measured latency claim exists *(assumption)*.
- **Bandwidth / load budget:** 802.1DG-2025 selects a subset of IEEE 802.1 tools (ATS / 802.1Qbv, frame preemption 802.1Qbu/802.3br, per-stream filtering and policing 802.1Qci, FRER 802.1CB, CBS/ATS/CQF queue modes, stream identification, MACsec 802.1AE). Reserve scheduled-traffic gate windows from measured burst profiles and cap protected-class utilisation at <= 30 percent of the link rate *(illustrative)*, with best-effort/OTA traffic constrained by 802.1Qci policing so a misbehaving talker cannot consume guarded windows.
- **Latency:** No single universal latency number is specified by 802.1DG-2025; bounded-latency guarantees depend on gate-cycle length, preemption, stream filtering and switch silicon. Field report cited in D7 web evidence measured gPTP recovery at 180 ms against a 50 ms assumption and showed gate-control-list failures when built from synthetic traffic; therefore end-to-end admission must be validated by hardware measurement before claiming FTTI compliance (D7 `REQ-NW-PERF-*`). Target <= 10 ms for camera-to-fusion delivery and gate cycle <= 1 ms *(illustrative)*.
- **Redundancy:** Two disjoint TSN paths with 802.1CB FRER replication/elimination at talker and listener; 802.1Qci per-stream filtering at ingress blocks fault propagation across redundancy planes; MACsec protects inter-zone backbone segments.
- **Safety / cyber zone:** ADS safety zone and central compute zone; IEEE 802.1DG-2025 profiles address secure, highly reliable deterministic transport, but security is only effective when MACsec keys, VLAN trust boundaries and TCAM/ACL rules are explicitly configured per ISO/SAE 21434 TARA and UN R155 CSMS.
- **Protocol stack:** IEEE 802.3 PHY (`NET-TOPO-003`..`005`, `NET-TOPO-020`) -> 802.1AE MACsec -> 802.1Q-2022 bridge with Qbv/Qbu/Qci/CB -> 802.1AS-2025 gPTP / 802.1DG time-sync profile -> AVTP (`NET-TOPO-023`) or SOME/IP / DDS.
- **Mermaid stateDiagram-v2:**

```mermaid
stateDiagram-v2
    state "Profile inactive - best effort" as BE
    state "Measured traffic matrix" as MEAS
    state "GCL and Qci policy loaded" as GCL
    state "Protected streams active" as PROT
    state "Degraded - preemption or FRER only" as DEG
    BE --> MEAS: measurement campaign
    MEAS --> GCL: schedule synthesis
    GCL --> PROT: conformance and latency test pass
    PROT --> DEG: reception overload or sync loss
    DEG --> GCL: policy reload and revalidation
    DEG --> BE: sustained failure and safe state
```

- **Reality cross-check:** `NET-TOPO-006` and `NET-TOPO-012` reference IEEE 802.1DG-2025 but implicitly treat full Qbv+Qci+CB on every port as the default. IEEE 802.1DG-2025 is a **profile** that selects features and suggests optional parameter configurations; D7 gap G2 and production field reports require selective activation driven by measured bursts, not universal enablement. Proposed amendment `P802.1DGei` remains in progress.
- **Primary references:** [IEEE Std 802.1DG-2025](https://ieeexplore.ieee.org/document/11026844) - accessed 2026-12-26; [IEEE SA - TSN for Automotive In-Vehicle Communications](https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications) - accessed 2026-12-26; [IEEE 802.1DG-2025 standard page and P802.1DGei](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26; [IEEE 802.1 publication notice](https://1.ieee802.org/publication-ieee-802-1dg-2025) - accessed 2026-12-26.

---

## 6. `NET-TOPO-022` — Dual-Domain gPTP Hot Standby and Time Integrity

- **Variant applicability:** `VAR-PSUV-001` ADS fail-operational timing; optional upgrade for `VAR-CEV-001` when two independent time sources are justified *(assumption)*.
- **Bandwidth / load budget:** Two gPTP domains (domain 0 primary, domain N hot standby) add duplicate Sync/Follow_Up/Pdelay_Req event frames on each time-aware bridge; budget <= 2 percent of a 100BASE-T1 uplink and <= 0.5 percent of a 1000BASE-T1 backbone *(illustrative)*, plus drift-tracking TLV and management traffic. Each end station runs two PTP instances simultaneously.
- **Latency / accuracy:** IEEE 802.1ASdm-2024 (consolidated into IEEE 802.1AS-2025 Clause 18, 14.8 and Drift_Tracking TLV) specifies hot standby **without BMCA** using static external port configuration, a function transforming the synchronized times of two gPTP domains into one application time, an interworking function (IWF/split), and quality checks to decide whether a domain is fit for hot standby. Drift_Tracking TLV enables 1 us accuracy over 100 hops; academic automotive measurement on switch hardware reported under ±100 ns offset in a 3-hop network against a ±500 ns automotive target; D7 field report measured 180 ms recovery versus a 50 ms assumption, so hot-standby switchover time must be measured on target silicon *(illustrative vs measured)*.
- **Redundancy:** Primary GNSS-disciplined GM (clockwise path) and secondary HPC-created GM (counter-clockwise path) on two physically disjoint paths; `primarySecondaryOffset` monitored against a skew-rejection threshold *(assumption)*; both bridges forward both domains to end stations, which select between equally valid time sources and reject high-skew updates; oscillator holdover bridges GNSS loss.
- **Safety / cyber zone:** Central compute / ADS timing authority; time-integrity checks are a safety mechanism (wrong time can desynchronize sensor fusion), and GNSS RF is untrusted external input (`NET-TOPO-028`) requiring plausibility monitoring per ISO 21448:2022 where SOTIF applies; gPTPAnnounce/Sync authenticity and management-plane access controlled per TARA.
- **Protocol stack:** IEEE 802.1AS-2025 (gPTP over UDP 319/320, Ethernet multicast 01-80-C2-00-00-0E) with Clause 18 hot standby, static externalPortConfigurationEnabled, IWF/split, Drift_Tracking TLV and phase/frequency-discontinuity indication -> AUTOSAR StbM / ethTSyn (CP) or `ara::tsync` (AP) -> sensor timestamps and 802.1Qbv gate reference.
- **Mermaid sequenceDiagram:**

```mermaid
sequenceDiagram
    participant GM1 as PrimaryGM_GNSS
    participant GM2 as StandbyGM_HPC
    participant BR as TSN_Bridges_Domain0_and_DomainN
    participant ES as EndStation_ADAS
    GM1->>BR: gPTP Sync domain 0 with drift TLV
    GM2->>BR: gPTP Sync domain N with drift TLV
    BR->>ES: Forward both domains and quality metrics
    ES->>ES: Compute primarySecondaryOffset and reject high skew
    GM1->>GM1: Loss of GNSS or GM failure
    BR->>ES: Domain 0 quality degraded and hot standby active
    ES->>ES: Select domain N application time without BTCA
    BR->>GM2: IWF split restores synchronized secondary
```

- **Reality cross-check:** Existing `NET-TOPO-006` and `NET-TOPO-012` plus `VAR-PSUV-001` `SYNC-LINK` assume a single GNSS GM with BMCA re-election; this is now an obsolete redundancy model for ADS-grade vehicles. IEEE 802.1ASdm-2024 / 802.1AS-2025 hot standby disables BTCA on standby domains and uses static configuration, and 2026 production autonomous-vehicle presentations show two gPTP domains with primary plus HPC-created secondary time. Amendment IEEE 802.1ASed-2026 further adds fault-tolerant timing and time-integrity selection.
- **Primary references:** [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) - accessed 2026-12-26; [IEEE 802.1 TSN - P802.1ASdm Hot Standby](https://1.ieee802.org/tsn/802-1asdm) - accessed 2026-12-26; [IEEE 802.1AS-2025](https://ieeexplore.ieee.org/document/11302966) - accessed 2026-12-26; [IEEE 802.1AS-2025 standard page](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26; [IEEE 802.1ASed-2026](https://standards.ieee.org/ieee/802.1ASed/11749) - accessed 2026-12-26; [First Analysis of Time Synchronization for TSN Networks with Hot Standby GM](https://deterministic6g.eu/images/publications/First_Analysis_of_Time_Sync_for_TSN_with_HS_GM.pdf) - accessed 2026-12-26; [IEEE E&IP@ATD 2026 production gPTP deployment](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) - accessed 2026-12-26.

---

## 7. `NET-TOPO-023` — Signal-to-Service Translation (`S2S`): SOME/IP Baseline and IEEE 1722 ACF Option

- **Variant applicability:** All three variants at `ECU-NW-CGW` / `ECU-ZONE-ZCU`; IEEE 1722 ACF tunneling only as forward-compatible option for `VAR-PSUV-001` after conformance evidence *(assumption)*.
- **Bandwidth / load budget:** Translation adds no wire overhead on the source CAN/LIN bus but generates one SOME/IP event per translated PDU or aggregated signal group; cap translated SOME/IP event traffic at <= 20 percent of the 100BASE-T1 zone uplink *(illustrative)*. IEEE 1722 ACF TSCF/NTSCF encapsulates CAN/LIN frames into AVTP streams with presentation time; budget AVTP stream bandwidth from measured frame rates, and note 10BASE-T1S + IEEE 1722 OEM edge architectures are converging in 2026.
- **Latency:** Baseline CP Translation SWC + SOME/IP path: one CAN FD/LIN frame period plus gateway translation and one Ethernet hop, target <= 30 ms for body commands (catalogue section 9, *(illustrative)*). E2E/SecOC validation on both sides adds bounded CPU time; must be measured per gateway MCU (for example hardware-accelerated routing throughput ceiling 3 Gbit/s at 64-byte frames on the referenced gateway processor, *(sourced silicon ceiling)*).
- **Redundancy:** Stateless translation tables replicated on primary and standby gateway where `NET-TOPO-012` is active; sequence counters and freshness checks prevent duplicate or replayed events after failover.
- **Safety / cyber zone:** Inter-zone boundary between Classic signal-based body/chassis zone and Adaptive service-based compute zone; default-deny signal/service whitelist, E2E protection on the signal side, SecOC SOME/IP (`UC_001`) and SecOC SignalBased (`UC_002`) across S2S, IEEE 802.1AE MACsec on backbone.
- **Protocol stack:** Baseline: CAN FD/LIN -> AUTOSAR CP COM + E2E/SecOC -> Translation Software Component (R24-11) -> SOME/IP + SOME/IP-SD + E2E/SecOC -> AUTOSAR AP `ara::com`. Option: IEEE 1722-2016 AVTP ACF NTSCF/TSCF -> Signal-Based IEEE 1722 ACF Network Binding (no service discovery, static channels) -> S2S; CP `IEEE1722Tp` currently interacts with CDDs only (no RTE).
- **Mermaid flowchart:**

```mermaid
flowchart LR
    CAN["CAN FD and LIN rim frames NET-TOPO-001 NET-TOPO-002"] --> COM["CP COM PDU and E2E"]
    COM --> TS["CP Translation Software Component S2S"]
    TS --> SI["SOME/IP and SOME/IP-SD with SecOC NET-TOPO-007"]
    SI --> AP["Adaptive AP ara::com consumer HPC-CENTRAL"]
    CAN --> ACF["IEEE 1722 ACF TSCF NTSCF option"]
    ACF --> BIND["AP Signal-Based IEEE 1722 ACF binding - static"]
    BIND --> AP
    TS --> ETH["100BASE-T1 or 1000BASE-T1 uplink"]
    ACF --> ETH
```

- **Reality cross-check:** `NET-TOPO-010` and catalogue section 8 describe signal-to-service translation without noting the interoperability and maturity boundary. AUTOSAR CP R24-11 defines the production-ready Translation SWC and explicitly warns about byte-order differences between SOME/IP-serialized and Com PDU payloads; AP R24-11 `RS_CM_00004` and `RS_CM_00006` (IEEE 1722 ACF S2S) are marked **Status: DRAFT**, and the signal-based IEEE 1722 ACF binding has no service discovery. Therefore SOME/IP + E2E + SecOC is the series baseline and IEEE 1722 ACF is an option requiring OEM conformance evidence (D7 gaps G5, G11).
- **Primary references:** [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-26; [AUTOSAR AP R24-11 Requirements on Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) - accessed 2026-12-26; [AUTOSAR AP R24-11 Specification of Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) - accessed 2026-12-26; [AUTOSAR AP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf) - accessed 2026-12-26; [AUTOSAR CP R24-11 IEEE1722 Transport Protocol Module](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf) - accessed 2026-12-26; [AUTOSAR FO R24-11 Requirements on IEEE1722](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf) - accessed 2026-12-26; [IEEE Std 1722-2016 AVTP](https://ieeexplore.ieee.org/document/7782716) - accessed 2026-12-26; [AUTOSAR FO R24-11 SecOC Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) - accessed 2026-12-26.

---

## 8. `NET-TOPO-024` — A2B Daisy-Chain Audio and Rim-Sensor Bus

- **Variant applicability:** `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` cabin audio and microphone/IMU sensor chains behind `ECU-IVI-CDC` or `ECU-ZONE-ZCU` *(assumption)*.
- **Bandwidth / load budget:** Single unshielded twisted pair carrying power plus symmetric 50 Mbit/s audio/control data over a daisy chain; budget <= 70 percent TDM slot utilisation per A2B chain *(illustrative)*; typical chains of up to a few nodes per branch depend on cable loss and node power draw, so verify against selected transceiver data sheet and harness loss budget.
- **Latency:** Deterministic TDM frame scheduling with fixed slot latency; target audio/mic transport <= 2 ms per chain *(illustrative)*; not suitable for closed-loop ASIL-D actuation without a separate safety channel.
- **Redundancy:** **Daisy-chain, not ring.** A single node or cable cut splits the chain downstream and loses those nodes; there is no automatic bypass. Where fail-operational audio or cabin sensing is claimed, run two independent A2B chains from separate host ports or provide a wired fallback *(assumption)*. Chain break detection and per-node status reporting generate a diagnostic event rather than rerouting frames.
- **Safety / cyber zone:** Body/comfort and infotainment QM zone; acoustic/voice commands that influence safety-related functions must be authenticated at the application layer and never relied on as the sole activation path (`REQ-BODY-SYS-014`, `StR-BODY-ACCESS-005`); gateway firewall isolates A2B host from powertrain/chassis safety zone.
- **Protocol stack:** A2B PHY and TDM link (single UTP, power over line) -> A2B host transceiver / host controller interface (I2S/TDM, I2C/SPI control) -> audio/mic/sensor application; no IP stack on A2B sub-nodes, so diagnostics are host-mediated and tunnelled to UDS/DoIP only via `ECU-ZONE-ZCU` / central gateway.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    HOST["A2B host - ECU-IVI-CDC or zone gateway"] --> N1["A2B node 1 - microphone"]
    N1 --> N2["A2B node 2 - speaker"]
    N2 --> N3["A2B node 3 - cabin sensor"]
    N3 --> N4["A2B node 4 - speaker"]
    HOST --> GW["Gateway firewall NET-TOPO-010"]
    GW --> SAFE["Safety zone - no direct A2B path"]
```

- **Reality cross-check:** Existing `NET-TOPO-002` treats all rim sensors/actuators as LIN, and no `NET-TOPO` ID covers multi-mic/speaker daisy-chain audio or cabin sensor buses. A2B is an established production technology but is **not** a redundant ring; conflating daisy-chain with ring redundancy would create a false availability claim.
- **Primary references:** Primary vendor and technical documentation for the A2B bus specification shall be cited by the variant owner before freezing TDM slot budgets and cable-length limits; the architectural cross-check here is limited to the non-redundant daisy-chain property *(assumption)*.

---

## 9. `NET-TOPO-025` — GMSL2 / FPD-Link III Camera and Display SerDes Links

- **Variant applicability:** `VAR-PSUV-001` ADAS surround cameras and cockpit displays; `VAR-CEV-001` ADS option *(assumption)*.
- **Bandwidth / load budget:** GMSL2 operates at 3 Gbit/s forward and 187.5 Mbit/s reverse (6 Gbit/s forward variant available) over coax or shielded twisted pair; FPD-Link III provides ~3.5 Gbit/s forward with embedded bidirectional control channel over coax or STP. Budget <= 75 percent link payload for uncompressed camera/video frames *(illustrative)*; power over coax (PoC) current and EMC filtering must be included in the zone eFuse budget.
- **Latency:** Near-wire-speed serialized video with deterministic framing; camera-to-HPC transport typically < 1 ms *(illustrative)*, plus ISP/fusion processing not counted here; reverse control channel is lower bandwidth and shares the link.
- **Redundancy:** Point-to-point links; each camera or display has an independent SerDes pair. No ring/FRER protection at the SerDes layer, so fail-operational ADS requires either overlapping camera fields of view or redundant links into separate `HPC-ADAS` inputs *(assumption)*. Link loss, CRC error and unlock indicators must be supervised by the deserializer and reported to the zone/HPC safety supervisor.
- **Safety / cyber zone:** Sensor acquisition front-end feeding ADS safety zone; camera data is authenticated by plausibility/fusion consistency rather than a cryptographic link layer (unless an OEM adds link security), and the reverse control channel must be firewalled at the HPC/zone boundary so it cannot become a write path into vehicle actuators.
- **Protocol stack:** SerDes PHY (GMSL2 / FPD-Link III, PoC) -> deserializer parallel/MIPI CSI-2 or DSI output -> `HPC-ADAS` ISP/camera HAL or display-compositor domain; control channel via I2C/UART tunnel; timestamps derived from `NET-TOPO-022` at the deserializer/HPC, not from the camera alone.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    CAM["Camera sensor module with PoC"] --> SER["GMSL2 or FPD-Link III serializer"]
    SER --> COAX["Single coax or STP link NET-TOPO-025"]
    COAX --> DES["Deserializer with link diagnostics"]
    DES --> HPC["HPC-ADAS ISP and fusion"]
    HPC --> SYNC["Time reference from NET-TOPO-022"]
    CTRL["Control channel I2C or UART"] --> SER
    DES --> ZONE["Zone supervisor link status"]
```

- **Reality cross-check:** `NET-TOPO-003`/`005` assume cameras connect via automotive Ethernet; production ADAS and cockpit designs use dedicated SerDes links for high-resolution uncompressed camera and display, with Ethernet carrying fused/aggregated streams to the HPC. Omitting SerDes from the catalogue leaves a major bandwidth and failure-mode gap in `VAR-PSUV-001`.
- **Primary references:** Primary component data sheets for GMSL2 and FPD-Link III shall be cited by the variant owner for exact rate, PoC and cable-length limits; the topology cross-check and non-redundant point-to-point classification here are *(assumption)* pending BOM selection. Verified baseline: [GMSL2 Hardware Design and Validation Guide](https://www.analog.com/media/en/technical-documentation/user-guides/public-gmsl2-hardware-design-and-validation-guide.pdf) - accessed 2026-12-26; [FPD-Link ADAS Power-Over-Coax Design Guidelines (SNLA224A)](https://www.ti.com/lit/an/snla224a/snla224a.pdf) - accessed 2026-12-26.

---

## 10. `NET-TOPO-026` — Secured External Diagnostics: DoIP, TLS, `0x29` and SOVD

- **Variant applicability:** All three variants at `ECU-NW-DIAG` / central gateway; SOVD is the 2026 HPC-oriented workshop, fleet and remote diagnostic path *(assumption)*.
- **Bandwidth / load budget:** DoIP generic header 8 byte plus UDS payload over UDP discovery (13400) and TCP routed data (13400) or TLS (3496); SOVD REST-style API over HTTP/TLS to HPC diagnostic server and legacy-ECU proxy. Budget <= 10 percent of the 100BASE-T1/1000BASE-T1 diagnostic uplink during flash campaigns and <= 2 percent in idle workshop state *(illustrative)*; OTA and diagnostic flash must not share the same bandwidth class as ADS safety streams (`NET-TOPO-021`).
- **Latency:** Initial diagnostic response after routing activation <= 2 s *(assumption)*; UDS P2/P2* timings remain normative per ISO 14229-2:2021; TLS handshake adds bounded setup delay before data transfer *(assumption)*. SOVD capability discovery and HPC data retrieval are non-real-time service calls and must never sit in an FTTI path.
- **Redundancy:** `VAR-PSUV-001` may terminate DoIP/SOVD on both gateway planes with a single active logical diagnostic session; session state is not mirrored blindly to avoid split-brain reprogramming *(assumption)*.
- **Safety / cyber zone:** External/diagnostic untrusted zone -> gateway authentication and firewall -> central compute zone -> allowlisted CAN FD/LIN targets. DoIP base transport provides **no** encryption or authentication; ISO 13400-2:2025 third edition (2025-06) specifies secured and unsecured diagnostic communication but lists TLS, DoIP entity status monitoring and DoIP firewall as optional capabilities. Enable TLS on port 3496 *(assumption)* plus UDS `0x29` Authentication (ISO 14229-1:2026) and `0x27` SecurityAccess for legacy levels; SOVD follows ISO 17978-1/-2/-3:2026 and ISO 20077 ExVe methodology, with gateway policy enforcement on every method call (`REQ-NW-SEC-003`, `REQ-NW-DIAG-001`, `StR-BODY-ACCESS-005`).
- **Protocol stack:** Workshop/backend -> DoIP ISO 13400-2:2025 (UDP 13400 / TCP 13400 / TLS 3496) and/or SOVD ISO 17978-3:2026 REST-style API over HTTP/TLS -> diagnostic gateway -> UDSonIP ISO 14229-5:2022, UDSonCAN ISO 14229-3:2022 / ISO 15765-2:2024, UDSonLIN ISO 14229-7:2022; AUTOSAR AP SOVD server incorporates UDS within the SOVD API while adding native HPC diagnostic methods.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    TST["Workshop tester or fleet backend"] --> SEC["TLS and authentication boundary NET-TOPO-026"]
    SEC --> DOIP["DoIP ISO 13400-2:2025 port 13400 or TLS 3496"]
    SEC --> SOVD["SOVD ISO 17978-3:2026 REST API"]
    DOIP --> DG["Diagnostic gateway - UDS routing activation"]
    SOVD --> DG
    DG --> UDSIP["UDSonIP to HPC and zone ECUs"]
    DG --> UDSCAN["UDSonCAN over ISO-TP to rim ECUs"]
    DG --> UDSLIN["UDSonLIN to LIN responders"]
    DG --> FW["Default-deny firewall and 0x29 Authentication"]
```

- **Reality cross-check:** Existing `NET-TOPO-008` and `NET-TOPO-014` describe DoIP as plain discovery/routing activation with TLS explicitly optional, but do not cover SOVD, which became an ISO series in 2026 (ISO 17978 parts 1-3, published March to May 2026, REST-style API aligned with ISO 20077 ExVe). Catalogue reference URL `https://www.iso.org/standard/13400-2` in `NET-TOPO-008` is also ambiguous relative to the canonical catalogue page `https://www.iso.org/standard/87961.html`. Production diagnostic security requires making TLS + `0x29` an explicit engineering decision, not a presumed DoIP property (D7 gaps G10).
- **Primary references:** [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) - accessed 2026-12-26; [ISO 13400-2:2025 preview and scope](https://cdn.standards.iteh.ai/samples/iso/iso-13400-2-2025/59e37914b0fb4790984498453830fa1b/iso-13400-2-2025.pdf) - accessed 2026-12-26; [ISO 17978-1:2026 SOVD general information](https://www.iso.org/standard/85133.html) - accessed 2026-12-26; [ISO 17978-2:2026 SOVD use cases](https://www.iso.org/standard/86586.html) - accessed 2026-12-26; [ISO 17978-3:2026 SOVD API](https://www.iso.org/standard/86587.html) - accessed 2026-12-26; [AUTOSAR AP R25-11 Explanation of SOVD](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) - accessed 2026-12-26; [AUTOSAR CP R24-11 Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-26.

---

## 11. `NET-TOPO-027` — C-V2X PC5 / NR-V2X Direct RF Path

- **Variant applicability:** Region-gated on `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` where 5.9 GHz ITS spectrum and V2X PKI are available *(assumption)*.
- **Bandwidth / load budget:** PC5 sidelink operates in 10/20 MHz ITS channels at 5.9 GHz with sensing-based resource selection; shared channel capacity varies with modulation and coding, so budget conservative application-layer goodput of a few Mbit/s and <= 30 percent duty cycle for locally generated V2X messages *(illustrative)*; internal TCU-to-central-gateway 100BASE-T1 uplink <= 5 percent utilisation *(illustrative)*. Uu cellular path is used for non-safety backend data and OTA, not for safety-critical V2X advisories.
- **Latency:** Direct PC5 avoids cellular core and can deliver periodic CAM/BSM/DENM/SPaT/CPM messages within tens to low hundreds of milliseconds under moderate channel load *(illustrative)*; no hard deterministic latency or FTTI guarantee, because channel congestion and autonomous resource selection dominate.
- **Redundancy:** Receive antenna diversity and, where configured, dual-radio or Uu fallback for non-safety services; no link-level duplication for PC5 safety messages. V2X information is advisory only: it may inform driver warning or SOTIF-level risk mitigation but must never command braking/steering without independent onboard sensor confirmation (`ISO 21448:2022`).
- **Safety / cyber zone:** Untrusted external RF zone -> V2X security module (IEEE 1609.2-2022 / ETSI TS 103 097 SCMS signature and certificate validation, 3GPP TS 33.536 V2X security) -> telematics unit -> central gateway allowlist -> HPC fusion advisory interface. Compromised or replayed V2X messages must be rejected before entering any vehicle control path; UN R155 CSMS/TARA covers V2X spoofing threats.
- **Protocol stack:** 3GPP Release 14 LTE-V2X / Release 16 NR-V2X PC5 sidelink (TS 23.287 architecture) -> ITS message layer (CAM/DENM/SPaT/MAP/CPM or BSM) -> IEEE 1609.2 / ETSI TS 103 097 security -> TCU application -> 100BASE-T1 to central gateway (`NET-TOPO-003`) -> SOME/IP advisory service (`NET-TOPO-007`).
- **Mermaid flowchart:**

```mermaid
flowchart LR
    RSU["Roadside unit or remote vehicle"] --> RF["C-V2X PC5 sidelink 5.9 GHz NET-TOPO-027"]
    RF --> TCU["Telematics V2X receiver and SCMS validation"]
    UU["Cellular Uu backend service"] --> TCU
    TCU --> GW["Central gateway V2X allowlist and firewall"]
    GW --> HPC["HPC-ADAS advisory fusion only"]
    HPC --> SAFE["Vehicle control path requires onboard confirmation"]
    GW --> IVI["Driver warning HMI"]
```

- **Reality cross-check:** No `NET-TOPO` ID in the baseline catalogue represents external RF communication; `NET-TOPO-015` OTA distribution assumes a telematics backend link but not PC5 direct V2X. 3GPP Release 16 added NR sidelink PC5 for advanced V2X; IEEE 1609.2-2022 and ETSI TS 103 097 provide message-security baselines, while regional spectrum/PKI deployment makes this a variant-gated feature rather than a universal BOM item.
- **Primary references:** [3GPP TS 33.536 V16.0.0 - Security aspects of 3GPP V2X (ETSI PDF)](https://www.etsi.org/deliver/etsi_ts/133500_133599/133536/16.00.00_60/ts_133536v160000p.pdf) - accessed 2026-12-26; [3GPP TR 26.985 V16.0.0 - V2X media handling (ETSI PDF)](https://www.etsi.org/deliver/etsi_tr/126900_126999/126985/16.00.00_60/tr_126985v160000p.pdf) - accessed 2026-12-26; [IEEE 1609.2-2022 - Security Services for Application and Management Messages](https://standards.ieee.org/ieee/1609.2/10258/) - accessed 2026-12-26; [V2X in 3GPP Standardization: NR Sidelink in Rel-16 and Beyond](https://arxiv.org/pdf/2104.11135) - accessed 2026-12-26; [Cellular V2X overview (PC5 and Uu)](https://en.wikipedia.org/wiki/Cellular_V2X) - accessed 2026-12-26.

---

## 12. `NET-TOPO-028` — GNSS RF Ingress to Vehicle Time and Position Authority

- **Variant applicability:** All three variants; dual-domain time distribution mandatory only where `NET-TOPO-022` is selected *(assumption)*.
- **Bandwidth / load budget:** Analog GNSS RF (L1/L5 and regional bands) over shielded coax to GNSS receiver; digital output 1 pulse per second (1PPS) plus time-of-day/UTC-TAI offset at <= 100 kbit/s and NMEA/position/velocity at <= 1 Mbit/s on a 100BASE-T1 link to central gateway *(illustrative)*; <= 1 percent of uplink utilisation.
- **Latency / accuracy:** 1PPS distribution to gPTP grandmaster phase error <= 100 ns *(assumption)*; GNSS receiver time-to-first-fix and holdover drift are receiver/oscillator dependent and must be measured. Position latency to ADAS fusion <= 100 ms *(illustrative)*, with IMU/wheel-speed dead reckoning bridging short outages.
- **Redundancy:** Multi-constellation/multi-band reception, dual-antenna or shielded coax with open/short detection, local oscillator holdover for time (`NET-TOPO-022`) and inertial dead reckoning for position; GNSS denial triggers degraded-confidence state rather than silent continued trust.
- **Safety / cyber zone:** Untrusted external RF zone. GNSS jamming and spoofing are real threats: AGC/CNO anomaly, pseudorange consistency and `primarySecondaryOffset` skew checks feed a time-integrity state machine (IEEE 802.1AS-2025 phase/frequency-discontinuity indication, IEEE 802.1ASed-2026 fault-tolerant timing and time-integrity selection). Gateway blocks direct GNSS-to-actuation paths; SOTIF analysis per ISO 21448:2022 covers spoofed position causing wrong ODD or lane assumption.
- **Protocol stack:** GNSS RF antenna/LNA -> GNSS receiver -> 1PPS + ToD to `ECU-NW-TSYNC` gPTP grandmaster (IEEE 802.1AS-2025) and position/velocity to `HPC-ADAS` via SOME/IP; integrity flags to safety supervisor.
- **Mermaid sequenceDiagram:**

```mermaid
sequenceDiagram
    participant ANT as GNSS Antenna RF
    participant RX as GNSS Receiver
    participant TSYNC as Time Authority ECU-NW-TSYNC
    participant BR as TSN Bridges NET-TOPO-022
    participant FUS as HPC-ADAS Fusion
    ANT->>RX: Multi-band GNSS RF and 1PPS
    RX->>TSYNC: 1PPS and time-of-day with integrity flags
    RX->>FUS: Position and velocity with confidence
    TSYNC->>BR: gPTP Sync domain 0 and hot standby domain N
    ANT->>RX: Jamming or spoofing event
    RX->>TSYNC: Integrity degraded and holdover active
    TSYNC->>BR: Phase discontinuity indication and skew check
    FUS->>FUS: Reduce confidence and use inertial dead reckoning
```

- **Reality cross-check:** Existing `NET-TOPO-006` assumes a "single GNSS-disciplined grandmaster" without treating the GNSS RF feed as an untrusted, attackable external path, while `NET-TOPO-022` and IEEE 802.1ASed-2026 now tie time integrity and multi-domain selection to fault-tolerant timing. Add an explicit RF-ingress topology and cross-layer integrity state.
- **Primary references:** [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26; [IEEE 802.1ASed-2026 - Fault-Tolerant Timing with Time Integrity](https://standards.ieee.org/ieee/802.1ASed/11749) - accessed 2026-12-26; [IEEE E&IP@ATD 2026 - Deploying gPTP in Production Autonomous Vehicles](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) - accessed 2026-12-26; [FAA GPS and GNSS Interference Resource Guide](https://www.faa.gov/about/office_org/headquarters_offices/avs/offices/afx/afs/afs400/afs410/GNSS/GPS_GNSS_Interference_Resource_Guide.pdf) - accessed 2026-12-26.

---

## 13. `NET-TOPO-029` — LIN 2.2A and ISO 17987-2025 Mixed Rim Segment

- **Variant applicability:** All three variants on rim lighting, switch, wiper, seat and HVAC responder clusters behind `ECU-ZONE-ZCU` or `ECU-BODY-BCM`.
- **Bandwidth / load budget:** Single-wire, up to 20 kbit/s (19.2 kbit/s commonly used in LIN 2.2A installations); 8-byte data field per frame (ISO 17987-3:2025); schedule-table driven with one commander and **up to 15 responders (16 nodes total)**. Steady-state schedule-table utilisation <= 60 percent at 20 kbit/s *(illustrative)*, reserving slots for event-triggered frames, diagnostic frames and sleep/wake frames.
- **Latency:** One schedule-table cycle plus frame transmission time; target <= 100 ms for body comfort commands *(illustrative)*; LIN is not suitable for FTTI-critical chassis actuation without supervision on a higher-criticality bus.
- **Redundancy:** None at link level; commander handles sleep/wake and response-error supervision; a failed responder is reported via DTC and drives a documented limp-home state. Safety-critical rim functions must have an independent path, not LIN-only actuation.
- **Safety / cyber zone:** Body/comfort rim zone; LIN has no link-layer authentication or encryption, so gateway translates commands with counter and timeout supervision (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`), and diagnostic access to LIN responders is routed only through DoIP/UDS gateway authorization (`NET-TOPO-026`).
- **Protocol stack:** ISO 17987-4:2025 LIN PHY -> ISO 17987-3:2025 protocol (LIN 2.2A compatible, commander/responder terminology) -> ISO 17987-2:2025 transport/network layer with ISO 14229-2 service primitives -> UDSonLIN ISO 14229-7:2022; gateway to SOME/IP `NET-TOPO-007` or 10BASE-T1S `NET-TOPO-018`.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    ZGW["LIN commander - ECU-ZONE-ZCU or BCM"] --> LIN["LIN 2.2A or ISO 17987-2025 bus NET-TOPO-029"]
    LIN --> R1["Responder 1 - lamp driver"]
    LIN --> R2["Responder 2 - switch panel"]
    LIN --> R3["Responder 3 - sensor"]
    LIN --> R15["Responder up to 15 - 16 nodes max"]
    ZGW --> GW["Gateway firewall and command supervision NET-TOPO-010"]
    GW --> DIAG["Authorized UDSonLIN path NET-TOPO-026"]
```

- **Reality cross-check:** `NET-TOPO-002` contains two concrete errors: it states "one commander and up to 16 responders", whereas a LIN cluster has **16 nodes total** (1 commander + up to 15 responders), and it labels the 8-byte frame capacity "*(illustrative of standard LIN frame capacity)*", whereas 8 data bytes is fixed by the LIN protocol specification/ISO 17987-3. It also does not mention LIN 2.2A (2010) as the installed-base specification transcribed into ISO 17987 (first published 2016; parts 1-4 updated in 2025), nor the commander/responder terminology introduced by ISO 17987.
- **Primary references:** [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) - accessed 2026-12-26; [ISO 17987-2:2025](https://www.iso.org/standard/85126.html) - accessed 2026-12-26; [ISO 17987-4:2025](https://www.iso.org/standard/85128.html) - accessed 2026-12-26; [CiA LIN standards](https://www.lin-cia.org/standards/) - accessed 2026-12-26; [LIN 2.2A / SAE J2602 transceiver specification (TJA1029)](https://www.nxp.com/products/interfaces/automotive-lin-solutions/lin-2-2a-sae-j2602-transceiver-with-txd-dominant-timeout:TJA1029) - accessed 2026-12-26; [ISO 17987: Local Interconnect Network summary](https://siliconmeetscode.com/iso-17987-lin-summary.pdf) - accessed 2026-12-26.

---

## 14. `NET-TOPO-030` — FlexRay Legacy Time-Triggered Chassis Backbone

- **Variant applicability:** `VAR-CVAN-001` legacy fleet platforms and older chassis/x-by-wire programmes only; no new SDV variant should introduce FlexRay *(assumption)*.
- **Bandwidth / load budget:** Two independent channels, up to 10 Mbit/s per channel; communication cycle divided into static (time-triggered, deterministic slot) and dynamic (event-triggered, priority/ID-based) segments; static-slot utilisation <= 70 percent *(illustrative)* with spare slots for UDSonFR diagnostic and clock synchronisation frames.
- **Latency:** Guaranteed latency and jitter for synchronous/static frames bounded by the configured communication cycle (typically 1 to 5 ms *(assumption)*); dynamic-segment frames are not deterministically bounded.
- **Redundancy:** Dual-channel A/B operation with independent physical media, single or multi-master clock synchronisation and bus guardians for fault containment; gateway bridging to `NET-TOPO-001` CAN FD or `NET-TOPO-021` TSN requires separate timing-domain mapping, not frame-level tunnelling *(assumption)*.
- **Safety / cyber zone:** Legacy powertrain/chassis safety zone; absence of native IPsec/MACsec/SecOC means authentication must be provided by gateway E2E and SecOC wrapping where feasible, or the legacy segment must be physically isolated from external diagnostic/V2X/OTA ingress (`ISO/SAE 21434:2021`, UN R155).
- **Protocol stack:** ISO 17458-4:2013 PHY -> ISO 17458-2:2013 data link (static/dynamic slots, clock sync) -> FlexRay interface/COM -> UDSonFR ISO 14229-4:2012 with DoFR ISO 10681-2 transport -> gateway translation to SOME/IP or CAN FD.
- **Mermaid stateDiagram-v2:**

```mermaid
stateDiagram-v2
    state "Cold start and clock sync" as SYNC
    state "Normal static and dynamic cycle" as NORM
    state "Single channel A or B failed" as CH1
    state "Bus guardian or both channels failed" as FAIL
    state "Gateway safe state and DTC" as SAFE
    SYNC --> NORM: sync frame reception stable
    NORM --> CH1: one channel loss
    CH1 --> NORM: channel recovered and resynchronized
    CH1 --> FAIL: second channel loss or guardian trip
    FAIL --> SAFE: limp home and diagnostic log
    SAFE --> SYNC: power cycle and restart
```

- **Reality cross-check:** Existing `NET-TOPO-001` and `NET-TOPO-013` treat CAN FD plus LIN as the only legacy rim/chassis options, while [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md) §4.2 already documents ISO 17458:2013 and UDSonFR. FlexRay therefore needs an explicit legacy topology ID with migration guidance; all five ISO 17458 parts are 2013 editions confirmed in 2025 with no successor edition, so its role is maintenance/legacy, not new SDV design.
- **Primary references:** [ISO 17458-1:2013](https://www.iso.org/standard/59804.html) - accessed 2026-12-26; [ISO 17458-2:2013](https://www.iso.org/standard/59806.html) - accessed 2026-12-26; [ISO 17458-4:2013](https://www.iso.org/standard/59808.html) - accessed 2026-12-26; [FlexRay ISO 17458 overview](https://semiengineering.com/knowledge_centers/automotive/automotive-standards/flexray/) - accessed 2026-12-26; [Vehicle Diagnostics: FlexRay (ISO 17458)](https://www.ime-actia.de/en/vehicle-diagnostics/flexray/) - accessed 2026-12-26.

---

## 15. `NET-TOPO-031` — ISO 15118-20 PLC Charging Communication Path

- **Variant applicability:** `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` electric and plug-in hybrid variants with ISO 15118-20 EVSE support *(assumption)*.
- **Bandwidth / load budget:** HomePlug Green PHY power-line communication (PLC) over the charging control pilot; nominal PHY up to 10 Mbit/s with OFDM in the 2 to 30 MHz band, application-level throughput typically <= 1 Mbit/s under noisy charging conditions *(assumption)*; EVCC-to-OBC/central-gateway 100BASE-T1 segment <= 20 percent utilisation *(illustrative)*. Must not be used for bulk OTA ingress; OTA stays on cellular/Uu (`NET-TOPO-015`).
- **Latency:** Charging session negotiation, certificate exchange and schedule updates operate on hundreds-of-milliseconds to seconds timescales; TLS handshake <= 1 s *(assumption)*; not a vehicle control-loop bus. Loss of PLC communication terminates the charging session and opens contactors via the local OBC/BMS safety path, not via the gateway.
- **Redundancy:** Link re-training and session re-negotiation on PLC noise; no redundant physical path. ISO 15118-20:2022/Amd 1:2026 adds AC DER service, Megawatt Charging System (MCS) service and an improved security concept, extending the use cases beyond passenger-car DC fast charge.
- **Safety / cyber zone:** Untrusted external EVSE zone. EVCC terminates TLS 1.3 and V2G PKI certificate validation for Plug & Charge; gateway default-deny prevents any EVSE-originated traffic from reaching powertrain, chassis or body safety buses. Charging power limits remain enforced by BMS/OBC safety logic independent of PLC messages (`ISO 26262`, `ISO/SAE 21434:2021`, UN R155).
- **Protocol stack:** EVSE SECC <-> EVCC: ISO 15118-20:2022 + Amd 1:2026 over ISO 15118-3 HomePlug Green PHY PLC (TCP/IP + TLS 1.3 + V2G PKI, EXI encoding) -> EVCC local link (100BASE-T1 or CAN FD) -> OBC / BMS / central gateway -> UDS diagnostic path (`NET-TOPO-026`) strictly for EVCC module servicing.
- **Mermaid flowchart:**

```mermaid
flowchart LR
    SECC["Supply equipment communication controller SECC"] --> PLC["ISO 15118-20 PLC over control pilot NET-TOPO-031"]
    PLC --> EVCC["EVCC with TLS 1.3 and V2G PKI"]
    EVCC --> OBC["Onboard charger and BMS local safety path"]
    EVCC --> GW["Central gateway EVSE allowlist"]
    GW --> DIAG["EVCC UDS diagnostics only NET-TOPO-026"]
    GW --> SAFE["Powertrain and chassis safety zone - no EVSE path"]
```

- **Reality cross-check:** `NET-TOPO-015` covers cellular backend OTA ingress but no charging PLC path, even though ISO 15118-20:2022 is the 2026 baseline for bidirectional V2G and Plug & Charge and Amd 1:2026 added AC DER, MCS and improved security. Treating EVSE as an ordinary diagnostic or OTA endpoint would create an unauthenticated path into the vehicle; the EVCC must be a hard security boundary.
- **Primary references:** [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) - accessed 2026-12-26; [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) - accessed 2026-12-26; [IEC Webstore ISO 15118-20:2022/Amd1:2026](https://webstore.iec.ch/en/publication/102714) - accessed 2026-12-26; [ISO 15118-20 V2G protocol and HomePlug Green PHY overview](https://electrifylogic.com/iso-15118-20-v2g-protocol-bidirectional-ev-home-power-2026/) - accessed 2026-12-26.

---

## 16. Cross-Cutting Budget, Latency, Redundancy and Zone Roll-Up

All numeric targets below are *(illustrative)* or *(assumption)* unless tied to a cited standard value in sections 2 to 15.

| ID | Nominal bandwidth / load budget | Latency envelope | Redundancy | Safety / cyber zone |
|---|---|---|---|---|
| `NET-TOPO-018` | 10 Mbit/s shared PLCA; <= 40 percent load | Bounded by PLCA cycle, not suitable for < 10 ms control loops | none on mixing segment | body/comfort rim; E2E + timeout |
| `NET-TOPO-019` | up to 20 Mbit/s / 2048 byte; <= 45 percent load | ~0.82 ms for 2048 B at 20 Mbit/s + mode switch | dual trunk + CAN FD coexistence; no selective wake | chassis/ADAS trunk; E2E + CANsec |
| `NET-TOPO-020` | 2.5/5/10 Gbit/s (15 m), 25 Gbit/s (11 m); <= 50 percent | PHY + RS-FEC us, dominated by Qbv | dual shielded routes + FRER | ADS safety zone; MACsec |
| `NET-TOPO-021` | selected TSN feature set; <= 30 percent protected class | measured, profile gives no single number; field recovery 180 ms | FRER + Qci filtering | ADS/control; MACsec + TARA |
| `NET-TOPO-022` | two gPTP domains; <= 2 percent of 100BASE-T1 | drift TLV 1 us/100 hops; < ±100 ns 3-hop measured | static hot standby GM + IWF + holdover | timing authority; skew/signity checks |
| `NET-TOPO-023` | SOME/IP or ACF; <= 20 percent of zone uplink | <= 30 ms body command *(illustrative)* | replicated translation tables | CP/AP boundary; E2E + SecOC |
| `NET-TOPO-024` | 50 Mbit/s A2B 1.0, 4x audio bandwidth 2.0; <= 70 percent TDM | 50 us A2B 1.0 fixed latency (vendor specification) | daisy-chain only, no ring bypass | cabin QM; app-layer auth |
| `NET-TOPO-025` | GMSL2 3/6 Gbit/s, FPD-Link III 3/4 Gbit/s; <= 75 percent | < 1 ms link transport *(illustrative)* | independent point-to-point links | sensor front-end; reverse-channel firewall |
| `NET-TOPO-026` | DoIP / SOVD; <= 10 percent during flash | <= 2 s initial response *(assumption)* | dual gateway termination, single session | untrusted external; TLS + `0x29` |
| `NET-TOPO-027` | PC5 5.9 GHz, few Mbit/s goodput; <= 30 percent duty | tens to low hundreds of ms *(illustrative)* | antenna diversity, Uu non-safety fallback | untrusted RF; SCMS + advisory only |
| `NET-TOPO-028` | 1PPS/ToD + NMEA <= 1 Mbit/s | 1PPS <= 100 ns to GM *(assumption)* | multi-band + IMU dead reckoning | untrusted RF; integrity/holdover |
| `NET-TOPO-029` | 20 kbit/s, 8-byte frame, <= 60 percent schedule load | one schedule cycle, <= 100 ms *(illustrative)* | none at link level | body/comfort rim; gateway supervision |
| `NET-TOPO-030` | dual channel up to 10 Mbit/s each; <= 70 percent static | bounded by cycle, 1 to 5 ms *(assumption)* | dual channel + bus guardian | legacy chassis safety; isolated from external |
| `NET-TOPO-031` | PLC nominal up to 10 Mbit/s, <= 1 Mbit/s application | session seconds; not real-time | PLC retraining; contactor open on loss | untrusted EVSE; TLS 1.3 + V2G PKI |

---

## 17. Composition with Baseline `NET-TOPO-001..017`

```mermaid
flowchart LR
    EXT["External zones - DoIP SOVD V2X GNSS EVSE"] --> CG["Central gateway and HPC NET-TOPO-010"]
    CG --> T1["Dual-domain time NET-TOPO-022"]
    CG --> T2["TSN profile NET-TOPO-021"]
    CG --> T3["S2S translation NET-TOPO-023"]
    CG --> T4["Authenticated diagnostics NET-TOPO-026"]
    EXT --> T1
    EXT --> T4
    EXT --> V2X["C-V2X PC5 NET-TOPO-027"]
    EXT --> GNSS["GNSS RF NET-TOPO-028"]
    EXT --> EVSE["Charging PLC NET-TOPO-031"]
    V2X --> CG
    GNSS --> T1
    EVSE --> CG
    CG --> MB["Multi-gig sensor backbone NET-TOPO-020"]
    MB --> HPC["HPC-ADAS camera and fusion"]
    SER["Camera and display SerDes NET-TOPO-025"] --> HPC
    CG --> ZGW["Zone controllers"]
    ZGW --> E18["10BASE-T1S PLCA NET-TOPO-018"]
    ZGW --> E19["CAN XL trunk NET-TOPO-019"]
    ZGW --> E24["A2B daisy chain NET-TOPO-024"]
    ZGW --> E29["LIN 2.2A and ISO 17987 NET-TOPO-029"]
    ZGW --> E30["FlexRay legacy bridge NET-TOPO-030"]
```

---

## Reality Cross-Check

| # | Baseline `NET-TOPO-001..017` claim | 2026 production / standards reality | Resolution in this addendum |
|---|---|---|---|
| A1 | Rim edge is CAN FD (`001`) and LIN (`002`) only; `003` is point-to-point 100BASE-T1 | 10BASE-T1S multidrop with PLCA is widely adopted in 2026 body/chassis/powertrain edge networks; 802.3da-2026 enhances multidrop | `NET-TOPO-018` added with PLCA and control-loop latency caveat |
| A2 | `001` cites ISO 11898-1:2024 but tabulates only 64-byte CAN FD | ISO 11898-1:2024 also specifies CAN XL up to 2048 byte and 20 Mbit/s via CAN SIC XL; AUTOSAR R24-11 has `CANXLDriver`/`CanXlProps` | `NET-TOPO-019` added; retain CAN FD on volume rim and CAN SIC XL selective-wake limitation |
| A3 | `005` covers 2.5/5/10GBASE-T1 only, 2.5 G as premium choice | IEEE 802.3cy-2023 adds 25GBASE-T1 (11 m, 2 inline connectors); production AV uses 2.5/5/10G+ sensor aggregation, 10G not volume default | `NET-TOPO-020` added with rate-tier and channel guidance |
| A4 | `006`/`012` imply broad TSN activation and single-GM BMCA redundancy | 802.1DG-2025 is a selected-profile standard; field gPTP recovery measured 180 ms vs 50 ms assumption; 802.1ASdm-2024/802.1AS-2025 hot standby uses two domains with BTCA disabled | `NET-TOPO-021` (selective, measured) and `NET-TOPO-022` (dual-domain hot standby) |
| A5 | `010`/section 8 describe S2S without standard maturity boundary | CP Translation SWC + SOME/IP is production-ready; AP `RS_CM_00004`/`RS_CM_00006` IEEE 1722 ACF S2S are DRAFT in R24-11, no service discovery on ACF binding | `NET-TOPO-023` separates baseline from forward-compatible option |
| A6 | No audio/cabin sensor daisy-chain or camera/display SerDes topology | A2B 1.0/2.0 daisy-chain (50 Mbit/s, 50 us; 2.0 quadruples bandwidth) and GMSL2/FPD-Link III camera/display links are production reality | `NET-TOPO-024` and `NET-TOPO-025` added; daisy-chain explicitly not ring; SerDes explicitly not redundant |
| A7 | `008`/`014` cover DoIP only, with TLS optional; no SOVD | ISO 13400-2:2025 specifies secured/unsecured DoIP with TLS optional; ISO 17978-1/-2/-3:2026 standardises SOVD with REST-style API and ExVe alignment | `NET-TOPO-026` adds TLS + `0x29` + SOVD as explicit policy |
| A8 | No external RF, GNSS RF ingress, legacy FlexRay or charging PLC topology | C-V2X PC5 Rel-16, GNSS spoof/jam integrity, ISO 17458:2013 FlexRay legacy, ISO 15118-20:2022 + Amd 1:2026 PLC are all 2026 vehicle-network facts | `NET-TOPO-027`, `028`, `030`, `031` added |
| A9 | `002` says "up to 16 responders" and labels 8-byte frame "*(illustrative)*" | LIN cluster has 16 nodes total (1 commander + up to 15 responders); 8-byte data field is standard-defined; LIN 2.2A is the installed base transcribed into ISO 17987 (parts 1-4 updated 2025) | `NET-TOPO-029` corrects node count and standard status |
| A10 | Budget section 9 gives one load/latency figure per legacy bus; no multi-gig, PLCA, CAN XL, SerDes, or RF budgets | Mixed-technology vehicles need per-segment load, latency, redundancy and zone budgets, and hardware-measured timing rather than synthetic estimates | Section 16 roll-up and per-entry budget fields |

---

## References

1. [IEEE 802.3da-2026 - Enhancement of 10 Mb/s Operation over Single Balanced Pair Multidrop Segments](https://standards.ieee.org/ieee/802.3da/10282) - accessed 2026-12-26.
2. [IEEE 802.3cg-2019 - 10BASE-T1S / 10BASE-T1L](https://standards.ieee.org/ieee/802.3cg/7308) - accessed 2026-12-26.
3. [IEEE 802.3 July 2026 PLCA Multidrop Latency, Jitter, and Scalability Enhancements CFI](https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf) - accessed 2026-12-26.
4. [OPEN Alliance 10BASE-T1S Half-Duplex Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf) - accessed 2026-12-26.
5. [IEEE E&IP@ATD 2026 - OEMs' EE Architectures getting closer to adopt 10BASE-T1S and IEEE 1722](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf) - accessed 2026-12-26.
6. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer (CAN CC, FD, XL)](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
7. [CiA - CAN XL (extended data-field length)](https://www.can-cia.org/can-knowledge/can-xl) - accessed 2026-12-26.
8. [CiA - CAN XL key features and transceiver modes](https://www.can-cia.org/canxl) - accessed 2026-12-26.
9. [AUTOSAR CP R24-11 - Specification for CAN XL Driver](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) - accessed 2026-12-26.
10. [CiA CAN XL Overview webinar (2026-11-03)](https://www.can-cia.org/fileadmin/canxl/webinars/2026-11-03/2026_11_03_CAN_XL_overview_v3.pdf) - accessed 2026-12-26.
11. [TI - Comparison of CAN, CAN FD, and CAN XL (SDAA190, 2026)](https://www.ti.com/lit/pdf/SDAA190) - accessed 2026-12-26.
12. [IEEE 802.3ch-2020 - 2.5, 5, and 10 Gb/s Automotive Electrical Ethernet](https://standards.ieee.org/ieee/802.3ch/7058) - accessed 2026-12-26.
13. [IEEE 802.3cy-2023 - 25 Gb/s Electrical Automotive Ethernet](https://standards.ieee.org/ieee/802.3cy/10280) - accessed 2026-12-26.
14. [IEEE SA - Amendments to IEEE Std 802.3-2022 Raise The Speed Bar for Automotive Ethernet](https://standards.ieee.org/beyond-standards/802-3-2022-amendments) - accessed 2026-12-26.
15. [IEEE E&IP@ATD 2026 - Deploying gPTP in Production Autonomous Vehicles](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) - accessed 2026-12-26.
16. [IEEE Std 802.1DG-2025 - TSN Profile for Automotive In-Vehicle Ethernet Communications](https://ieeexplore.ieee.org/document/11026844) - accessed 2026-12-26.
17. [IEEE SA - Time-Sensitive Networking for Automotive In-Vehicle Communications](https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications) - accessed 2026-12-26.
18. [IEEE 802.1DG-2025 standard page and proposed P802.1DGei](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26.
19. [IEEE 802.1 - Publication: IEEE 802.1DG-2025](https://1.ieee802.org/publication-ieee-802-1dg-2025) - accessed 2026-12-26.
20. [IEEE 802.1ASdm-2024 - Hot Standby and Clock Drift Error Reduction](https://ieeexplore.ieee.org/document/10707145) - accessed 2026-12-26.
21. [IEEE 802.1 TSN - P802.1ASdm Hot Standby](https://1.ieee802.org/tsn/802-1asdm) - accessed 2026-12-26.
22. [IEEE Std 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications](https://ieeexplore.ieee.org/document/11302966) - accessed 2026-12-26.
23. [IEEE SA - IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
24. [IEEE SA - IEEE 802.1ASed-2026 - Fault-Tolerant Timing with Time Integrity](https://standards.ieee.org/ieee/802.1ASed/11749) - accessed 2026-12-26.
25. [First Analysis of Time Synchronization for TSN Networks with Hot Standby GM](https://deterministic6g.eu/images/publications/First_Analysis_of_Time_Sync_for_TSN_with_HS_GM.pdf) - accessed 2026-12-26.
26. [AUTOSAR CP R24-11 - Explanations of Layered Software Architecture (Translation Software Component)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-26.
27. [AUTOSAR AP R24-11 - Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006`)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) - accessed 2026-12-26.
28. [AUTOSAR AP R24-11 - Specification of Communication Management (IEEE 1722 ACF binding)](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) - accessed 2026-12-26.
29. [AUTOSAR AP R24-11 - Adaptive Platform Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf) - accessed 2026-12-26.
30. [AUTOSAR CP R24-11 - Specification of IEEE1722 Transport Protocol Module](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf) - accessed 2026-12-26.
31. [AUTOSAR FO R24-11 - Requirements on IEEE1722](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf) - accessed 2026-12-26.
32. [AUTOSAR FO R24-11 - SecOC Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) - accessed 2026-12-26.
33. [IEEE Std 1722-2016 - AVTP Transport Protocol](https://ieeexplore.ieee.org/document/7782716) - accessed 2026-12-26.
34. [Analog Devices - A2B 1.0 Automotive Audio Bus (50 Mbps, 50 us, power over UTP)](https://www.analog.com/en/solutions/a2b-automotive-audio-bus/a2b-audio-bus-solutions.html) - accessed 2026-12-26.
35. [Analog Devices - A2B 2.0 Automotive Audio Bus Solutions](https://www.analog.com/en/solutions/a2b-automotive-audio-bus/a2b-automotive-audio-bus-2-0.html) - accessed 2026-12-26.
36. [Analog Devices - Public GMSL2 Hardware Design and Validation Guide](https://www.analog.com/media/en/technical-documentation/user-guides/public-gmsl2-hardware-design-and-validation-guide.pdf) - accessed 2026-12-26.
37. [Analog Devices - GMSL2 Channel Specification User Guide](https://www.analog.com/media/en/technical-documentation/user-guides/gmsl2-channel-specification-user-guide.pdf) - accessed 2026-12-26.
38. [TI - FPD-Link ADAS Power-Over-Coax Design Guidelines (SNLA224A)](https://www.ti.com/lit/an/snla224a/snla224a.pdf) - accessed 2026-12-26.
39. [TI - Automotive 2-MP Camera Module Reference Design (FPD-Link III 4 Gbps, PoC)](https://www.ti.com.cn/litv/pdf/tidud51a) - accessed 2026-12-26.
40. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/87961.html) - accessed 2026-12-26.
41. [ISO 13400-2:2025 preview (third edition, 2025-06)](https://cdn.standards.iteh.ai/samples/iso/iso-13400-2-2025/59e37914b0fb4790984498453830fa1b/iso-13400-2-2025.pdf) - accessed 2026-12-26.
42. [ISO 17978-1:2026 - SOVD Part 1: General information, definitions, rules and basic principles](https://www.iso.org/standard/85133.html) - accessed 2026-12-26.
43. [ISO 17978-2:2026 - SOVD Part 2: Use cases definition](https://www.iso.org/standard/86586.html) - accessed 2026-12-26.
44. [ISO 17978-3:2026 - SOVD Part 3: Application programming interface (API)](https://www.iso.org/standard/86587.html) - accessed 2026-12-26.
45. [AUTOSAR AP R25-11 - Explanation of Service-Oriented Vehicle Diagnostics](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) - accessed 2026-12-26.
46. [AUTOSAR CP R24-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-26.
47. [3GPP TS 33.536 V16.0.0 - Security aspects of 3GPP V2X (ETSI)](https://www.etsi.org/deliver/etsi_ts/133500_133599/133536/16.00.00_60/ts_133536v160000p.pdf) - accessed 2026-12-26.
48. [3GPP TR 26.985 V16.0.0 - V2X media handling and interaction (ETSI)](https://www.etsi.org/deliver/etsi_tr/126900_126999/126985/16.00.00_60/tr_126985v160000p.pdf) - accessed 2026-12-26.
49. [IEEE 1609.2-2022 - Security Services for Application and Management Messages](https://standards.ieee.org/ieee/1609.2/10258/) - accessed 2026-12-26.
50. [V2X in 3GPP Standardization: NR Sidelink in Rel-16 and Beyond](https://arxiv.org/pdf/2104.11135) - accessed 2026-12-26.
51. [FAA - GPS and GNSS Interference Resource Guide](https://www.faa.gov/about/office_org/headquarters_offices/avs/offices/afx/afs/afs400/afs410/GNSS/GPS_GNSS_Interference_Resource_Guide.pdf) - accessed 2026-12-26.
52. [ISO 17987-1:2025 - LIN general information and use case definition](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
53. [ISO 17987-2:2025 - LIN transport protocol and network layer services](https://www.iso.org/standard/85126.html) - accessed 2026-12-26.
54. [ISO 17987-4:2025 - LIN electrical physical layer specification](https://www.iso.org/standard/85128.html) - accessed 2026-12-26.
55. [CiA - LIN standards and LIN 2.2A transcription into ISO 17987](https://www.lin-cia.org/standards/) - accessed 2026-12-26.
56. [ISO 17987: Local Interconnect Network summary](https://siliconmeetscode.com/iso-17987-lin-summary.pdf) - accessed 2026-12-26.
57. [ISO 17458-1:2013 - FlexRay general information](https://www.iso.org/standard/59804.html) - accessed 2026-12-26.
58. [ISO 17458-2:2013 - FlexRay data link layer specification](https://www.iso.org/standard/59806.html) - accessed 2026-12-26.
59. [ISO 17458-4:2013 - FlexRay electrical physical layer specification](https://www.iso.org/standard/59808.html) - accessed 2026-12-26.
60. [Semiconductor Engineering - FlexRay ISO 17458 overview](https://semiengineering.com/knowledge_centers/automotive/automotive-standards/flexray/) - accessed 2026-12-26.
61. [ISO 15118-20:2022 - Vehicle to grid communication interface, 2nd generation](https://www.iso.org/standard/77845.html) - accessed 2026-12-26.
62. [ISO 15118-20:2022/Amd 1:2026 - AC DER service, MCS service, improved security concept](https://www.iso.org/standard/87920.html) - accessed 2026-12-26.
63. [IEC Webstore - ISO 15118-20:2022/Amd1:2026](https://webstore.iec.ch/en/publication/102714) - accessed 2026-12-26.
