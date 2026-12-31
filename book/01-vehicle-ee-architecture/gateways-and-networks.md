# Gateways and In-Vehicle Networks

**Section:** `book/01-vehicle-ee-architecture/` | **Status:** Draft research baseline, 2026-12-25.  
**Related pages:** [Section index](README.md) - [Domain vs zonal](domain-vs-zonal.md) - [Central HPC](central-hpc.md) - [Power modes](power-modes.md).

Vehicles do not run on one network. They combine low-cost LIN sub-buses, robust CAN and CAN FD buses, deterministic FlexRay, and an Ethernet backbone that increasingly carries service-oriented communication. Gateways stitch these segments together, enforce routing and security policies, and - in zonal architectures - sit at the vehicle rim as zone gateways that aggregate local I/O and power. This page covers the bus landscape, gateway and zonal network roles, routing, segmentation, SOME/IP, gPTP time synchronization, partial networking, and the wiring-savings claims often attached to zonal designs.

## 1. In-Vehicle Network Landscape

| Technology | Governing standard | Typical rate / payload | Topology and key properties | Typical use |
|---|---|---|---|---|
| LIN | ISO 17987 series (parts 1-3 updated 2025) | Up to 20 kbit/s; 8-byte frames; single wire | Single master, up to 16 slaves; bus length up to 40 m; schedule tables; go-to-sleep and wake-up commands | Body and comfort: switches, lamps, mirrors, seats, sensors, actuators |
| Classical CAN | ISO 11898-1:2015, ISO 11898-2 (physical layer) | Up to 1 Mbit/s; up to 8 bytes | Multi-master arbitration; broadcast bus; error detection; low-power and selective wake-up options in ISO 11898-2 | Body, chassis, powertrain, diagnostics |
| CAN FD | ISO 11898-1:2015, ISO 11898-2 | Payload up to 64 bytes; data phase typically 2 or 5 Mbit/s | Same arbitration principle; longer payload and faster data phase; supports Classical CAN frames | Body, chassis, powertrain, flashing and diagnostics |
| CAN XL | CiA 610-1; standardized within the ISO 11898-1 family per current literature | Payload up to 2048 bytes; up to 20 Mbit/s | Bridges the gap between CAN FD and 100BASE-T1; can tunnel Ethernet frames | Emerging high-payload CAN segments |
| FlexRay | ISO 17458 series | 10 Mbit/s per channel (up to 20 Mbit/s with two channels carrying different data); up to 64 bytes | Time-triggered TDMA with static and dynamic segments; dual-channel redundancy; bus guardian; sleep/wake | Chassis and x-by-wire, deterministic safety functions |
| Automotive Ethernet | IEEE 802.3bw-2015 (100BASE-T1), 802.3bp-2016 (1000BASE-T1), 802.3cg-2019 (10BASE-T1S), 802.3ch-2020 (2.5/5/10GBASE-T1) | 10 Mbit/s to 10 Gbit/s; 802.3cy (25 Gbit/s) and optical 802.3cz in preparation | Single twisted pair (or optical); switched networks; IP-capable; TSN adds synchronization, shaping, and redundancy | Backbone, ADAS sensors, infotainment, diagnostics, zonal links |
| SOME/IP | AUTOSAR SOME/IP Protocol Specification R25-11 | Service messages over UDP or TCP | Remote procedure calls, events, fields; serialization; service discovery via SOME/IP-SD | Service-oriented communication between ECUs and HPCs |
| DoIP / UDS | ISO 13400-2 (DoIP), ISO 14229-1:2026 (UDS) | UDS messages over IP; TCP/UDP port 13400 | External tester to vehicle over Ethernet; DoIP itself has no built-in security | Diagnostics and reprogramming |

Notes:

- **Normative:** LIN is standardized in the ISO 17987 series; CAN data link layer in ISO 11898-1:2015; FlexRay in ISO 17458; UDS application layer in ISO 14229-1 (the 2026 edition is current; the 2020 edition is withdrawn).
- **Rates:** Automotive Ethernet physical layers span 10 Mbit/s (10BASE-T1S), 100 Mbit/s (100BASE-T1), 1 Gbit/s (1000BASE-T1), 2.5/5/10 Gbit/s (802.3ch), with 25 Gbit/s and optical variants in development.
- **TSN:** IEEE Time-Sensitive Networking adds clock synchronization (IEEE 802.1AS), resource reservation, traffic shapers, scheduled traffic, frame preemption, and network management features for deterministic Ethernet.
- **Legacy persistence:** ITU-T X.1381 notes that not every domain (for example body, which needs little bandwidth) will move to Ethernet; mixed networks with CAN and Ethernet are expected.

## 2. Gateway Roles and Types

NXP describes the automotive gateway as a central hub that securely interconnects heterogeneous vehicle networks and provides physical isolation and protocol translation between functional domains. Its white paper lists these gateway capabilities:

| Capability | What it does |
|---|---|
| Protocol translation | Converts data and control information between incompatible networks |
| Data routing | Routes data toward its destination, across networks if needed |
| Diagnostic routing | Routes diagnostic messages between external testers and ECUs, including DoIP-to-UDS translation |
| Firewall | Filters inbound and outbound traffic by rules; may include context-aware filtering |
| Message mirroring | Copies received data to another interface for diagnostics or logging |

Public gateway classifications include central gateway (at most one per vehicle, any number of LIN/CAN/FlexRay interfaces, diagnostic interface), local gateway, domain gateway (one domain bus to one or two backbone interfaces), and gateway with integrated Ethernet switch. Modern gateway SoCs such as NXP S32G integrate CAN FD, FlexRay, LIN, Ethernet, PCIe, a Low-Latency Communication Engine (LLCE), a Packet Forwarding Engine (PFE) for stateful firewalling and routing, and a Hardware Security Engine (HSE).

## 3. Zonal Gateways and the Ethernet Backbone

In a zonal architecture the gateway function is distributed to zone controllers:

- **Zone edge:** each zone controller terminates legacy LIN, CAN, CAN FD, and sometimes FlexRay or 10BASE-T1S links and performs protocol conversion at the periphery of the vehicle.
- **Zone-to-core:** zone controllers connect to central compute through an Ethernet backbone; Bosch describes zone ECUs sending data over high-speed Ethernet to vehicle computers, and Continental describes AURIX TC4x-based ZCUs connecting to HPCs over secure Ethernet.
- **Power and I/O:** zone controllers also aggregate local power distribution and I/O, which is why Bosch notes that zone ECUs can take on in-vehicle diagnostic gateway functions, provided this is reconciled with a central telemetry and update master.
- **Backbone rates:** current literature describes zonal Ethernet gateways operating at 10 Mbit/s to 10 Gbit/s, with future inter-zone backbones discussed in the 10-25 Gbit/s range. The multi-gigabit backbone figures are a forward-looking research outlook, not a statement about all 2026 production vehicles.

```mermaid
flowchart TB
    subgraph CORE["Backbone"]
        HPC["Central HPC"]
        CGS["Ethernet backbone switch - 1000BASE-T1 or multi-gigabit"]
        HPC <--> CGS
    end
    subgraph ZF_SUB["Front zone"]
        ZF["Front zone controller - gateway and power distribution"]
        LIN_F["LIN - lighting, rain and light sensor"]
        CAN_F["CAN FD - chassis and body nodes"]
        ZF --> LIN_F
        ZF --> CAN_F
    end
    subgraph ZR_SUB["Rear zone"]
        ZR["Rear zone controller - gateway and power distribution"]
        LIN_R["LIN - seats, door modules, lamps"]
        CAN_R["CAN FD - closure and body nodes"]
        ZR --> LIN_R
        ZR --> CAN_R
    end
    CGS <--> ZF
    CGS <--> ZR
```

## 4. Routing

Routing differs by traffic type and must be budgeted end to end:

1. **Signal and PDU routing (CAN/LIN/FlexRay):** periodic or event-triggered frames are received on one bus and forwarded to another. In AUTOSAR Classic Platform systems, bus-specific interface modules are decoupled from a central PDU router, which is where cross-bus gateway routing is configured.
2. **Protocol translation:** CAN or LIN signals are packed into Ethernet PDUs or SOME/IP services, and vice versa. Every translation adds latency and needs a defined timeout, freshness, and error behavior.
3. **Service routing (SOME/IP):** Ethernet switches and gateways forward service discovery and service traffic; the SOME/IP Service Discovery protocol communicates availability of service instances so clients can find providers and subscribe only to needed events.
4. **IP routing and VLANs:** managed switches and gateways route between IP subnets or bridge VLANs, with VLAN priority fields mapped to TSN traffic classes for prioritization.
5. **Diagnostic routing:** DoIP frames from an external tester are routed to UDS sessions on target ECUs across Ethernet and legacy buses.

Routing is also a latency source. McKinsey notes latency challenges in zonal architectures and states that routing and switching are often offloaded to dedicated hardware (network accelerators or switches) to obtain deterministic latency.

## 5. Network Segmentation and Security

Segmentation limits fault and attack propagation. Key practices and evidence:

- **Physical segmentation by bus:** CAN is a broadcast medium; every participant can read all traffic on that bus. ITU-T X.1381 notes that bus-based network domains separate safety-related traffic from infotainment or comfort traffic, and that communication between network domains is only possible via a central gateway that enforces policy rules to prevent flooding attacks and preserve availability.
- **Logical segmentation by VLAN:** VLANs isolate Ethernet traffic logically and allow prioritization; ITU-T X.1381 describes VLANs as a well-established practice for in-vehicle traffic separation and prioritization (with the caveat that security considerations of hierarchical VLANs are outside its scope).
- **Firewalls and security gateways:** ITU-T X.1381 recommends monitoring and controlling traffic between logical network domains with firewalls or security gateways at junctions, including the vehicle border gateway. NXP lists firewall and message mirroring among gateway capabilities.
- **Diagnostics are not implicitly secure:** ITU-T X.1381 notes that DoIP itself does not include authentication or encryption; when designing DoIP services, security architects should consider security at other layers.
- **Regulatory frame:** UNECE R155 requires a certified Cyber Security Management System covering development, production, and post-production; ISO/SAE 21434 specifies cybersecurity engineering. Segmentation is an implementation measure that supports the vehicle type's risk treatment, not a compliance checkbox by itself.

## 6. SOME/IP Service Communication

AUTOSAR's SOME/IP (Scalable service-Oriented MiddlewarE over IP) specification R25-11 defines an automotive/embedded protocol for remote procedure calls, event notifications, and serialization. It supports UDP and TCP transport, is scalable from tiny to large platforms, and was introduced with minimal changes to the AUTOSAR Classic Platform while remaining compatible at wire-format level. A service consists of any combination of:

- **Methods:** remote procedure calls executed on the provider side.
- **Events:** data sent cyclically or on change from provider to subscriber.
- **Fields:** properties with getter/setter/notifier semantics.

The companion SOME/IP Service Discovery (SD) protocol communicates the availability of service instances in the in-vehicle network, enabling clients to find providers and subscribe to events and event groups. The sequence below is a simplified **illustrative** flow; real systems add offer/stop-offer timers, TTL handling, and event-group configuration.

```mermaid
sequenceDiagram
    participant CL as Client application
    participant SD as SOME/IP-SD
    participant PR as Provider service
    CL->>SD: FindService
    PR->>SD: OfferService
    SD-->>CL: Service instance available
    CL->>PR: Method request or event subscription
    PR-->>CL: Response
    PR-->>CL: Event notification - cyclic or on change
```

## 7. Time Synchronization (gPTP)

Automotive Ethernet time synchronization builds on IEEE 1588 and its automotive profile IEEE 802.1AS, known as generalized Precision Time Protocol (gPTP). AUTOSAR's Time Synchronization over Ethernet Protocol Specification R25-11 adapts these mechanisms for automotive constraints:

- **Static topology:** ECUs, switches, cable lengths, and roles are known a priori. Therefore dynamic grandmaster selection (Best Master Clock Algorithm) is not required, and Announce/Signaling messages are not supported. Cyclic link-delay measurement can be omitted for static links.
- **Stack mapping:** on the Classic Platform, the EthTSyn module implements the time synchronization protocol and works with the Synchronized Time-Base Manager (StbM), which interpolates a local synchronized time base between received Sync messages and provides the time service to applications.
- **Purpose:** the protocol targets time-critical and safety-related applications such as airbag and braking systems, as well as security-critical uses such as certificate validity checks and secure logging. It does not by itself claim to satisfy all requirements of those safety functions.
- **Accuracy:** accuracy depends on oscillator accuracy, number of bridges in the path, configuration, and other factors; the protocol specification refers readers to configuration guidance for maximum accuracy.
- **TSN context:** IEEE 802.1AS is the timing component of the TSN toolset that also provides scheduling, shaping, and redundancy for deterministic Ethernet.

## 8. Partial Networking

Partial networking keeps non-required nodes asleep while the rest of the network communicates. It is implemented differently on CAN, Ethernet, and in AUTOSAR network management:

| Mechanism | How it works | Key numbers / notes | Source |
|---|---|---|---|
| AUTOSAR network management (generic) | Nodes send periodic NM messages; receiving NM messages keeps a cluster awake; when nodes stop requesting and timers expire, the cluster enters prepare bus-sleep and bus-sleep synchronously | Purpose is synchronous wake-up and shutdown of a group of ECUs | AUTOSAR NM Protocol PRS R25-11 |
| AUTOSAR partial networking (PN) | PNC bit vector in NM messages; each bit represents a partial network; PNI and PNSR bits signal request or release; top-level and intermediate PNC coordinators and leaf nodes manage partial networks | UdpNm supports PN on Ethernet to reduce power of Ethernet communication domains; example use cases include shutting down seat control, park assist, hazard flashers, and EPB functions when not needed | AUTOSAR NM Requirements R25-11 |
| CAN selective wake-up | ISO 11898-2 transceiver decodes frames in low-power state and wakes only on a configured wake-up frame (ID mask, DLC, data mask, CRC and delimiter checks) | Up to 4 frames (8 above 500 kbit/s) may be ignored after bias reaction time; error-counter threshold default 32 forces wake on persistent errors; TI notes a PN node waiting for a wake-up frame consumes about 500 uA versus tens to hundreds of mA for a non-PN node in standby | ISO 11898-2:2016; TI SLLA521B |
| Ethernet sleep/wake (OPEN Alliance TC10) | PHY-level Low Power Sleep (LPS), Wake-Up Request (WUR), and Wake-Up Pulse (WUP); wake forwarding across ports without CPU involvement | Global wake-up objective within 250 ms including link start-up; WUP 1 ms +/- 0.3 ms; local wake pulse >40 us detected, <10 us ignored; PHY front-end sleep current <10 uA and single-PHY quiescence budget <=35 uA; TI DP83TC813 claims <20 uA TC10 sleep current | OPEN Alliance TC10 spec; TI SNLA411; NXP TJA1101B; TI DP83TC813 |

**Caveat on CAN selective wake-up:** ISO's catalogue lists ISO 11898-2:2016 (Edition 2) as withdrawn and notes a new ISO 11898-2:2026 edition. Designs citing "ISO 11898-2:2016 selective wake-up" should confirm the current edition and OEM requirements.

## 9. Wiring Harness Savings Claims (Labelled)

Zonal topologies and Ethernet backbones are frequently promoted with harness-savings figures. They are not interchangeable; each has a different baseline, scope, and evidence type.

| Claim | Value | Label | Notes / source |
|---|---|---|---|
| BMW Neue Klasse zonal harness vs previous generation | 600 m fewer cables; 30 percent weight saving | **Vendor claim** | OEM press release, 2025; depends on four-zone wiring and Smart eFuses |
| BMW Smart eFuses replace fuses | Up to 150 conventional fuses replaced | **Vendor claim** | OEM press release, 2025 |
| Bosch zone-oriented vs domain-oriented harness weight | 15-20 percent reduction | **Vendor claim** (reported in peer-reviewed article) | Bandur et al., IEEE TVT, 2021 |
| Domain-oriented architectures can contain up to 5 km of wiring | Up to 5 km | **Trade-press estimate** attributed to Microchip | Automotive World, 2021; illustrative order of magnitude |
| Simulation of a 36-ECU autonomous-driving network | Approximately 24.6 percent lower harness length and weight (zone vs domain) | **Simulation result** | Sensors 2023; assumptions specific to that model |
| Wiring harness share of E/E architecture budget | About 20 percent | **Analyst estimate** | McKinsey, 2023 |

Do not add these percentages together or present them as universal. Bosch explicitly cautions that extra zone ECUs may not pay off in budget vehicles with smaller feature sets, and harness savings depend on vehicle equipment, routing, and power-distribution choices.

## 10. Body-Domain Relevance

Body and comfort functions dominate the legacy edge of the network:

- **LIN remains the body workhorse:** lamps, mirrors, seats, door modules, and sensors are commonly LIN slaves behind a body or zone controller; LIN's go-to-sleep and wake-up commands matter for parked quiescent current.
- **CAN and CAN FD carry cross-ECU body coordination:** locking, lighting, wiper, climate, and gateway traffic. CAN FD's larger payload helps diagnostics and flashing and can carry more signal data per frame.
- **Partial networking is a body power tool:** AUTOSAR explicitly lists seat control and other comfort functions among PN use cases; CAN selective wake-up lets a BCM or zone controller keep mirror or seat modules asleep until a matching wake-up frame arrives.
- **Zone controllers become body gateways:** a front or rear zone controller that aggregates LIN and CAN body traffic and drives local loads is simultaneously a gateway and a power distributor. Its routing rules must preserve diagnostic access and pass R155/ISO 21434 segmentation requirements.
- **Body services move onto Ethernet selectively:** body traffic generally needs low bandwidth, so ITU-T X.1381 expects much body networking to stay on legacy buses, while cross-domain body services exposed to the HPC use SOME/IP over Ethernet.

## 11. Open Questions

- Which routing and firewall functions are best placed in zone controllers versus a central Ethernet switch or HPC, and how is latency budgeted across those hops?
- What is the production accuracy and failure behavior of AUTOSAR gPTP across multi-switch zonal backbones with legacy CAN/LIN translation?
- How do 10BASE-T1S and CAN XL divide the low-cost edge market currently served by LIN and CAN FD?
- Which partial-networking mechanisms (CAN selective wake, Ethernet TC10, AUTOSAR PN over Ethernet) will dominate parked-vehicle quiescent-current budgets?
- How will DoIP diagnostic security be layered (TLS, gateway authentication, access control) in vehicles that expose Ethernet diagnostics beyond the OBD connector?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| LIN: single-wire, up to 20 kbit/s, one master and up to 16 slaves, bus length up to 40 m, sleep/wake commands; CAN FD payload up to 64 bytes at 2 or 5 Mbit/s; FlexRay 10 Mbit/s TDMA; Ethernet PHYs 100BASE-T1, 1000BASE-T1, 10BASE-T1S, 2.5/5/10GBASE-T1 | [MDPI Applied Sciences 2023 - A Perspective on Ethernet in Automotive Communications](https://www.mdpi.com/2076-3417/13/3/1278), [NXP - Automotive Gateway white paper (PDF)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) | accessed 2026-12-25; peer-reviewed survey and vendor white paper; some figures are typical values, not limits in every OEM specification |
| LIN standardized in ISO 17987 (2025 editions of parts 1-3); UDS application layer current edition ISO 14229-1:2026; ISO 11898-2:2016 listed as withdrawn with a 2026 edition available | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 11898-2 catalogue page](https://www.iso.org/standard/67244.html) | accessed 2026-12-25; ISO catalogue status checked on access date |
| Gateway capabilities include protocol translation, routing, diagnostic routing, firewall, and message mirroring; vehicles can have over 100 ECUs across CAN, LIN, FlexRay, and Ethernet | [NXP Automotive Gateway white paper (PDF)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) | accessed 2026-12-25; vendor white paper |
| Central, local, domain, and integrated-switch gateway types exist | [AVnu Alliance - Automotive Gateways presentation (PDF)](https://avnu.org/wp-content/uploads/2014/05/AVnu-AAA2C_Automotive-Gateways_Bridge-Gateway-from-FlexRayCANLIN-to-AVB-Networks_Razvan-Mihalache.pdf) | accessed 2026-12-25; industry alliance presentation |
| SOME/IP provides RPC, event notifications, and serialization over UDP/TCP; services combine events, methods, and fields; SOME/IP-SD communicates service availability | [AUTOSAR SOME/IP Protocol Specification R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR SOME/IP-SD Specification R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | accessed 2026-12-25; normative AUTOSAR specifications |
| Time sync over Ethernet is based on IEEE 1588 and IEEE 802.1AS gPTP with automotive restrictions (no BMCA, no Announce/Signaling), supports safety- and security-related time uses, uses EthTSyn and StbM in the Classic Platform, and accuracy depends on oscillator, bridges, and configuration | [AUTOSAR Time Synchronization over Ethernet PRS R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), [AUTOSAR CP SWS TimeSyncOverEthernet (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf) | accessed 2026-12-25; normative specifications |
| TSN adds clock synchronization, resource reservation, traffic shapers, scheduled traffic, frame preemption, and network management; Ethernet forms the backbone of zonal architecture | [Fraunhofer IPMS - Zone-based E/E architecture: CAN XL and Automotive Ethernet (PDF)](https://www.ipms.fraunhofer.de/content/dam/ipms/common/documents/2025/whitepaper/Fraunhofer-IPMS_Whitepaper_CAN-XL-and-Automotive-Ethernet_english.pdf) | accessed 2026-12-25; research institute whitepaper |
| AUTOSAR NM synchronizes wake-up and shutdown; partial networking uses a PNC bit vector with PNI/PNSR bits and coordinator/leaf roles; UdpNm supports PN on Ethernet with use cases including seat control, park assist, hazard flashers, and EPB | [AUTOSAR NM Protocol PRS R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_NetworkManagementProtocol.pdf), [AUTOSAR Requirements on NM R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf) | accessed 2026-12-25; normative specifications |
| ISO 11898-2:2016 transceivers can decode wake-up frames in low-power mode with ID/DLC/data masks and CRC checks, ignore up to 4 (or 8 above 500 kbit/s) frames, and wake on error-counter threshold default 32 | [ISO 11898-2:2016 preview (PDF)](https://cdn.standards.iteh.ai/samples/67244/18b0eee04bdc4346be0a57be0b418d8a/ISO-11898-2-2016.pdf), [TI - How Selective Wake Enables Partial Networking (PDF)](https://www.ti.com/lit/an/slla521b/slla521b.pdf) | accessed 2026-12-25; standard preview and vendor application note; confirm 2026 edition status |
| OPEN Alliance TC10: LPS/WUR/WUP, global wake-up objective under 250 ms, WUP 1 ms +/- 0.3 ms, local wake pulse >40 us, PHY front-end sleep current <10 uA, single-PHY quiescence budget <=35 uA; TI DP83TC813 claims <20 uA sleep current | [OPEN Alliance TC10 specification (PDF)](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf), [TI SNLA411 (PDF)](https://www.ti.com/lit/an/snla411/snla411.pdf), [TI DP83TC813-Q1 datasheet (PDF)](https://www.ti.com/lit/ds/symlink/dp83tc813s-q1.pdf) | accessed 2026-12-25; specification is version 2.0 (2017); vendor parts claim compliance |
| ITU-T X.1381: Ethernet top-level backbone in zone-oriented architecture; legacy IVNs remain where bandwidth needs are low; central gateway enforces policy; VLANs isolate and prioritize Ethernet traffic; DoIP has no built-in security | [ITU-T X.1381 (03/2023) PDF](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | accessed 2026-12-25; normative ITU-T Recommendation |
| BMW zonal harness: 600 m fewer cables, 30 percent lighter, up to 150 fuses replaced by Smart eFuses; Bosch reported 15-20 percent harness weight reduction for zone versus domain architecture | [BMW press release PDF (German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf), [Bandur et al., IEEE TVT 2021](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) | accessed 2026-12-25; vendor claims with different baselines, not independent measurements |
| DoIP is ISO 13400-2; UDS messages are carried over TCP/UDP port 13400; DoIP provides no built-in authentication or encryption | [ITU-T X.1381 (03/2023) PDF](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | accessed 2026-12-25; secondary normative summary; ISO 13400-2 itself is paywalled |

## References

1. [MDPI Applied Sciences 2023 - A Perspective on Ethernet in Automotive Communications - Current Status and Future Trends](https://www.mdpi.com/2076-3417/13/3/1278) - accessed 2026-12-25.
2. [NXP - Automotive Gateway for the Secure Connected Car (white paper PDF)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) - accessed 2026-12-25.
3. [AVnu Alliance - Automotive Gateways: Bridge/Gateway from FlexRay/CAN/LIN to AVB Networks (PDF)](https://avnu.org/wp-content/uploads/2014/05/AVnu-AAA2C_Automotive-Gateways_Bridge-Gateway-from-FlexRayCANLIN-to-AVB-Networks_Razvan-Mihalache.pdf) - accessed 2026-12-25.
4. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks (PDF)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-25.
5. [Fraunhofer IPMS - Zone-based E/E architecture: CAN XL and Automotive Ethernet (PDF)](https://www.ipms.fraunhofer.de/content/dam/ipms/common/documents/2025/whitepaper/Fraunhofer-IPMS_Whitepaper_CAN-XL-and-Automotive-Ethernet_english.pdf) - accessed 2026-12-25.
6. [AUTOSAR R25-11 - SOME/IP Protocol Specification (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25.
7. [AUTOSAR R25-11 - SOME/IP Service Discovery Protocol Specification (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-25.
8. [AUTOSAR R25-11 - Time Synchronization over Ethernet Protocol Specification (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) - accessed 2026-12-25.
9. [AUTOSAR R25-11 - Specification of Time Synchronization over Ethernet, Classic Platform (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf) - accessed 2026-12-25.
10. [AUTOSAR R25-11 - Explanation of Time Sensitive Network Features (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf) - accessed 2026-12-25.
11. [AUTOSAR R25-11 - Specification of the AUTOSAR Network Management Protocol (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_NetworkManagementProtocol.pdf) - accessed 2026-12-25.
12. [AUTOSAR R25-11 - Requirements on AUTOSAR Network Management (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf) - accessed 2026-12-25.
13. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) - accessed 2026-12-25.
14. [ISO 11898-2:2016 catalogue page](https://www.iso.org/standard/67244.html) - accessed 2026-12-25.
15. [ISO 11898-2:2016 preview (PDF)](https://cdn.standards.iteh.ai/samples/67244/18b0eee04bdc4346be0a57be0b418d8a/ISO-11898-2-2016.pdf) - accessed 2026-12-25.
16. [TI - How Selective Wake Enables Partial Networking, SLLA521B (PDF)](https://www.ti.com/lit/an/slla521b/slla521b.pdf) - accessed 2026-12-25.
17. [TI - TCAN1145-Q1 and TCAN1146-Q1 datasheet with partial networking (PDF)](https://www.ti.com/lit/ds/symlink/tcan1145-q1.pdf) - accessed 2026-12-25.
18. [OPEN Alliance - TC10 Sleep/Wake-up Specification for Automotive Ethernet v2.0 (PDF)](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-25.
19. [OPEN Alliance - TC10 Automotive Ethernet Sleep/Wake-Up committee page](https://opensig.org/tech-committee/tc10-automotive-ethernet-sleep-wake-up/) - accessed 2026-12-25.
20. [TI - System Implementation of Open Alliance TC10 Sleep/Wake-up, SNLA411 (PDF)](https://www.ti.com/lit/an/snla411/snla411.pdf) - accessed 2026-12-25.
21. [TI - DP83TC813x-Q1 TC-10 compliant 100BASE-T1 PHY datasheet (PDF)](https://www.ti.com/lit/ds/symlink/dp83tc813s-q1.pdf) - accessed 2026-12-25.
22. [NXP - TJA1101B 100BASE-T1 PHY datasheet (PDF)](https://www.nxp.com/docs/en/data-sheet/TJA1101B.pdf) - accessed 2026-12-25.
23. [NXP - S32G Vehicle Network Processors product page](https://www.nxp.com/products/processors-and-microcontrollers/s32-automotive-platform/s32g-vehicle-network-processors:S32G-PROCESSORS) - accessed 2026-12-25.
24. [NXP - S32G Vehicle Network Processor fact sheet (PDF)](https://www.nxp.com/docs/en/fact-sheet/S32G-VEHICLE-NW-FS.pdf) - accessed 2026-12-25.
25. [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
26. [ISO 14229-1:2026 - UDS Part 1](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
27. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
28. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
29. [Bosch - The next step in E/E architectures (whitepaper PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) - accessed 2026-12-25.
30. [Infineon - Continental and Infineon collaborate on zone control units (press release, 2023)](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
31. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
32. [Bandur et al. - Making the Case for Centralized Automotive E/E Architectures (IEEE TVT, 2021)](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) - accessed 2026-12-25.
33. [Automotive World - Zonal E/E architectures, the cornerstone of future mobility development](https://www.automotiveworld.com/analysis/zonal-e-e-architectures-the-cornerstone-of-future-mobility-development/) - accessed 2026-12-25.
34. [Sensors 2023 - Performance Evaluation of Zone-Based In-Vehicle Network Architecture for Autonomous Vehicles](https://pmc.ncbi.nlm.nih.gov/articles/PMC9863377/) - accessed 2026-12-25.
35. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
