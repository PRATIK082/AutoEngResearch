# Communication and Diagnostic Standards

**Accessed:** 2026-12-25. **Issuing bodies:** ISO, IEEE SA, AUTOSAR, UNECE, SAE International, IEC and MISRA, as noted per standard.

This page covers the protocol, diagnostic, environmental and coding standards behind the repository's communication and diagnostics content: CAN, UDS, DoCAN, DoIP, LIN, FlexRay, Automotive Ethernet and TSN, AUTOSAR SOME/IP, cybersecurity and software-update instruments, eCall, driving-automation levels, environmental and transient testing, IEC 61508, and MISRA/AUTOSAR coding guidelines.

> **Reading note.** **Normative** statements are drawn from official abstracts, scope statements, regulation text and issuing-body pages. **Assumption** marks repository conventions. Clause numbers are deliberately not quoted. Edition status was checked on the issuing bodies' pages on 2026-12-25; several editions were replaced in 2024-2026, so update older citations.

## 1. Stack view: where each standard sits

**Normative (layer placement):** the layer assignments below follow the standards' own abstracts. ISO 14229-2:2021 names the transport protocols it is independent of: ISO 13400-2 (DoIP), ISO 15765-2 (DoCAN), ISO 10681-2 (FlexRay), ISO 14230-2 (DoK-Line) and ISO 20794-3 (CXPI) ([ISO 14229-2:2021](https://www.iso.org/standard/77322.html), accessed 2026-12-25).

| OSI layer | In-vehicle networking | Diagnostic path | Key standards |
|---|---|---|---|
| 7 Application | SOME/IP remote procedure calls, events and fields; OEM signal semantics | Unified diagnostic services (UDS); OEM-specific diagnostic data | ISO 14229-1:2026; ISO 14229-3/4/5/6/7/8 profiles; AUTOSAR SOME/IP (Foundation) |
| 6 Presentation | Serialization (SOME/IP), OEM-specific | OEM-specific for enhanced diagnostics | OEM-specific |
| 5 Session | - | Diagnostic session and timing primitives | ISO 14229-2:2021 |
| 4 Transport | TCP/UDP for SOME/IP; ISO-TP for CAN; LIN transport; FlexRay transport | ISO-TP, DoIP transport, LIN transport layer | ISO 15765-2:2024; ISO 13400-2:2025; ISO 17987-2:2025; ISO 10681-2 (FlexRay); ISO 20794-3 (CXPI) |
| 3 Network | IP (IPv4/IPv6), CAN identifiers, LIN NAD, FlexRay slot-based | DoIP routing, diagnostic addressing | ISO 13400-2:2025; ISO 15765-2:2024 |
| 2 Data link | CAN CC / CAN FD / CAN XL; LIN frames; FlexRay; Ethernet MAC and bridging | CAN, Ethernet, LIN, FlexRay frames | ISO 11898-1:2024; ISO 17987-3:2025; ISO 17458-2:2013; IEEE 802.3-2022; IEEE 802.1Q-2022 |
| 1 Physical | CAN transceivers; LIN single wire; FlexRay dual wire; automotive Ethernet PHYs | Diagnostic connector and vehicle interface | ISO 11898-2:2026; ISO 17987-4:2025; ISO 17458-4:2013; IEEE 802.3 PHYs; ISO 13400-3:2016; ISO 13400-4:2016 |

## 2. CAN and CAN FD: ISO 11898

**Normative.** CAN (Controller Area Network) is specified in the ISO 11898 series, maintained by ISO/TC 22/SC 31, *Data communication*.

| Standard | Current edition | What it specifies | Official source |
|---|---|---|---|
| ISO 11898-1:2024, *Road vehicles - Controller area network (CAN) - Part 1: Data link layer and physical coding sublayer* | Edition 3, 2024-05 | CAN data link layer (logical link control and medium access control) and physical coding sublayer; CAN classic (CC), CAN FD and CAN XL frame formats; CAN XL data fields up to 2048 byte; five implementation options including CAN FD light responders (Annex A). Replaces ISO 11898-1:2015 (withdrawn 2024-05-24), which introduced the CAN FD frame format alongside classic CAN | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-1:2015 (withdrawn)](https://www.iso.org/standard/63648.html) (accessed 2026-12-25) |
| ISO 11898-2:2026, *Road vehicles - Controller area network (CAN) - Part 2: High-speed physical medium attachment (PMA) sublayer* | Edition 4, 2026-05 | High-speed PMA with and without low-power mode capability, with and without selective wake-up; signal improvement capability (SIC) mode and FAST mode (Annex A); the physical medium dependent sublayer is out of scope. Replaces the 2024 Edition 3 (withdrawn 2026-05-21) and 2016 Edition 2 (withdrawn 2024-03-22) | [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 11898-2:2024 (withdrawn)](https://www.iso.org/standard/85120.html), [ISO 11898-2:2016 (withdrawn)](https://www.iso.org/standard/67244.html) (accessed 2026-12-25) |

Practical notes for the handbook:

- **CAN FD** allows bit rates above 1 Mbit/s and payloads longer than 8 byte per frame; the classic frame format is limited to 1 Mbit/s and 8 byte ([ISO 11898-1:2015 abstract](https://www.iso.org/standard/63648.html), accessed 2026-12-25). The 2024 edition adds the CAN XL frame format with data fields up to 2048 byte ([ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-25).
- **Selective wake-up and partial networking** sit in ISO 11898-2; cite the 2026 edition for new work.
- **Repository usage:** [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md), `ecus/bcm`, `ecus/door-module`, `ecus/seat-module`, `ecus/lighting-driver`, `ecus/zone-controller`, `ecus/vehicle-control-unit`, the body diagnostics pages and [problem pattern PP-BODY-001](../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md).

## 3. Diagnostic standards: UDS, DoCAN and DoIP

### 3.1 ISO 14229 - Unified diagnostic services (UDS)

**Normative.** ISO 14229 is published in separate parts with separate edition years. The application layer is **ISO 14229-1:2026** (Edition 4, 2026-06), which replaced ISO 14229-1:2020 and its Amendment 1:2022 when the 2020 edition was withdrawn on 2026-06-05 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-1:2020 (withdrawn)](https://www.iso.org/standard/72439.html), accessed 2026-12-25).

| Part | Title | Current edition | Role | Official source |
|---|---|---|---|---|
| 1 | Application layer | 2026 (Ed 4, 2026-06) | Data-link-independent diagnostic communication services: read identification and real-time data, read and clear diagnostic information, control actuators, start/stop routines and more; does not specify implementation requirements | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) |
| 2 | Session layer services | 2021 (Ed 2, 2021-10) | Common session-layer services and a common service primitive interface between OSI layer 5 and layer 4; independence from DoIP, DoCAN, FlexRay, K-Line and CXPI transport | [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) |
| 3 | Unified diagnostic services on CAN implementation (UDSonCAN) | 2022 (Ed 2, 2022-03) | CAN application profile with additional requirements and restrictions | [ISO 14229-3:2022](https://www.iso.org/standard/77323.html) |
| 4 | Unified diagnostic services on FlexRay implementation (UDSonFR) | 2012 (Ed 1; stage 90.93 confirmed) | FlexRay application profile | [ISO ICS 43.180 catalogue](https://www.iso.org/ics/43.180/x/) |
| 5 | Unified diagnostic services on Internet Protocol implementation (UDSonIP) | 2022 (Ed 2, 2022-04) | IP/Ethernet application profile | [ISO 14229-5:2022](https://www.iso.org/standard/76882.html) |
| 6 | Unified diagnostic services on K-Line implementation (UDSonK-Line) | 2013 (Ed 1; stage 90.93 confirmed) | K-Line application profile | [ISO ICS 43.180 catalogue](https://www.iso.org/ics/43.180/x/) |
| 7 | UDS on local interconnect network (UDSonLIN) | 2022 (Ed 2, 2022-04) | LIN application profile | [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) |
| 8 | UDS on Clock eXtension Peripheral Interface (UDSonCXPI) | 2020 (Ed 1; confirmed 2025) | CXPI application profile, mainly for HMI systems | [ISO 14229-8:2020](https://www.iso.org/standard/72527.html) |

All official links accessed 2026-12-25. ISO 14229-1:2026 is 427 pages (Edition 4); the 2020 edition was 466 pages (Edition 3).

### 3.2 ISO 15765 - DoCAN (diagnostic communication over CAN)

| Standard | Current edition | What it specifies | Official source |
|---|---|---|---|
| ISO 15765-2:2024, *Road vehicles - Diagnostic communication over Controller Area Network (DoCAN) - Part 2: Transport protocol and network layer services* | Edition 4, 2024-04 | Transport and network layer protocol and services for CAN-based vehicle networks per ISO 11898-1; supports CAN CC and CAN FD; unconfirmed communication; supports enhanced diagnostics, OBD (ISO 15031 / SAE J1979), WWH-OBD (ISO 27145) and end-of-life activation (ISO 26021). Replaced ISO 15765-2:2016 (withdrawn 2024-04-05); stage 90.92 "to be revised" since 2026-04-16 | [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 15765-2:2016 (withdrawn)](https://www.iso.org/standard/66574.html) (accessed 2026-12-25) |
| ISO 15765-4:2021, *Road vehicles - Diagnostic communication over Controller Area Network (DoCAN) - Part 4: Requirements for emissions-related systems* | Edition 4, 2021-07 | Requirements for CAN-based communication between the in-vehicle network and the diagnostic link connector: establish, maintain and terminate communication with external test equipment; does not specify the in-vehicle CAN architecture. Under systematic review (close of review 2026-12-03); a CD Amendment 1 is under development | [ISO 15765-4:2021](https://www.iso.org/standard/78384.html) (accessed 2026-12-25) |

In practice ISO 15765-2 is the transport protocol commonly called **ISO-TP** (segmentation and flow control of diagnostic messages over CAN). ISO 15765-4 is the emissions-related diagnostic-link part and should not be confused with ISO 15765-2.

### 3.3 ISO 13400 - DoIP (diagnostic communication over IP)

| Standard | Current edition | What it specifies | Official source |
|---|---|---|---|
| ISO 13400-2:2025, *Road vehicles - Diagnostic communication over Internet Protocol (DoIP) - Part 2: Transport protocol and network layer services* | Edition 3, 2025-06 | Secured and unsecured diagnostic communication between a client DoIP entity and vehicle server(s) using IP, TCP and UDP. Mandatory features: vehicle network integration (IP address assignment), vehicle announcement and discovery, basic status retrieval, connection establishment and maintenance plus gateway control, data routing to and from subcomponents, error handling. Optional features: DoIP entity status monitoring, TLS, firewall capabilities. Replaced ISO 13400-2:2019 and Amd 1:2023 (withdrawn 2025-06-13); stage 90.92 to be revised; a fourth edition (ISO/CD 13400-2) is under development | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 13400-2:2019 (withdrawn)](https://www.iso.org/standard/74785.html) (accessed 2026-12-25) |
| ISO 13400-3:2016, *Part 3: Wired vehicle interface based on IEEE 802.3* | Edition 2, 2016-11; confirmed 2022 | Physical and data link layer based on IEEE 802.3 100BASE-TX: signal and wiring schematics, discovery/identification of the in-vehicle diagnostic Ethernet interface, activation and deactivation, mechanical and electrical connector requirements, two Ethernet pin assignments | [ISO 13400-3:2016](https://www.iso.org/standard/68424.html) (accessed 2026-12-25) |
| ISO 13400-4:2016, *Part 4: Ethernet-based high-speed data link connector* | Edition 1, 2016-03; confirmed 2026 | Minimum diagnostic Ethernet connector requirements based on ISO 15031-3; two connector layouts and pin-outs (option 1 and option 2); Ethernet activation line | [ISO 13400-4:2016](https://www.iso.org/standard/57317.html) (accessed 2026-12-25) |

### 3.4 Diagnostic protocol mapping used in this repository

| Function | UDS on CAN | UDS on IP | UDS on LIN |
|---|---|---|---|
| Application services | ISO 14229-1:2026 | ISO 14229-1:2026 | ISO 14229-1:2026 |
| Network-specific profile | ISO 14229-3:2022 | ISO 14229-5:2022 | ISO 14229-7:2022 |
| Session layer | ISO 14229-2:2021 | ISO 14229-2:2021 | ISO 14229-2:2021 |
| Transport / network | ISO 15765-2:2024 | ISO 13400-2:2025 | ISO 17987-2:2025 |
| Data link / physical | ISO 11898-1:2024 / ISO 11898-2:2026 | IEEE 802.3-2022 / ISO 13400-3:2016 | ISO 17987-3:2025 / ISO 17987-4:2025 |

**Repository usage:** [diagnostics platform](../03-platform/diagnostics/README.md) and [UDS services and diagnostic transports](../03-platform/diagnostics/uds-services.md); the diagnostics sections of every body function page; the `07-diagnostics` folder in [body/](../02-domains/body/); diagnostic requirements of type `diagnostics (DTC/UDS)` in function pages and `REQ-IF` interface requirements in `specs/*/v-model/requirements.md`; gateway and routing content in [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md). All links accessed 2026-12-25.

## 4. In-vehicle networks beyond CAN

### 4.1 LIN: LIN 2.x and ISO 17987

**Normative.**

- The LIN Consortium published LIN 2.1 on 24 November 2006 and LIN 2.2A on 31 December 2010; LIN 2.2A was the final Consortium release and was widely implemented ([LIN standards](https://lin-cia.org/standards); [ANSI blog, Local Interconnect Network](https://blog.ansi.org/ansi/local-interconnect-network-lin/), accessed 2026-12-25).
- Since 2016 LIN has been standardised internationally as the **ISO 17987** series. In 2025, Parts 1, 2, 3, 4, 6 and 7 were revised; the 2025 editions use inclusive "commander/responder" terminology (instead of master/slave) and add auto-addressing procedures ([LIN standards](https://lin-cia.org/standards); [ISO 17987-3:2025](https://www.iso.org/standard/85127.html), accessed 2026-12-25).

| ISO 17987 part | Current edition | Subject | Official source |
|---|---|---|---|
| Part 1 | 2025 (Ed 2, 2025-05) | General information and use case definition; overview of the series | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) |
| Part 2 | 2025 (Ed 2, 2025-06) | Transport protocol and network layer services | [ISO 17987-2:2025](https://www.iso.org/standard/85126.html) |
| Part 3 | 2025 (Ed 2, 2025-07) | Protocol specification: signal management, frame transfer, schedule tables, task behaviour, status management, commander/responder nodes, node configuration and identification | [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) |
| Part 4 | 2025 (Ed 2, 2025-06) | Electrical physical layer (EPL) specification 12 V/24 V: single-wire signalling, low-cost network, bit rates up to 20 kbit/s | [ISO 17987-4:2025](https://www.iso.org/standard/85128.html) |
| Part 5 | ISO/TR 17987-5:2016 | Application programmers interface (API) | [LIN standards](https://lin-cia.org/standards) |
| Part 6 | 2025 (Ed 2, 2025-05) | Protocol conformance test specification | [ISO 17987-6:2025](https://www.iso.org/standard/85129.html) |
| Part 7 | 2025 (Ed 2, 2025-05) | Electrical physical layer conformance test specification | [ISO 17987-7:2025](https://www.iso.org/standard/85130.html) |
| Part 8 | 2019 | EPL specification: LIN over DC powerline (DC-LIN) | [LIN standards](https://lin-cia.org/standards) |

All links accessed 2026-12-25. Note: the 2016 editions of Parts 1, 2, 3, 4, 6 and 7 were withdrawn in 2025 when the second editions were published.

Further points:

- The LIN protocol is intended for low-cost automotive control applications such as door modules and air conditioning, with signal-based communication, deterministic schedule-table frame transfer, error detection and status management, and bit rates from 1 kbit/s to 20 kbit/s ([ISO 17987-3:2025 introduction](https://www.iso.org/standard/85127.html), accessed 2026-12-25).
- Diagnostics on LIN: **ISO 14229-7:2022** (UDSonLIN) is the UDS profile for LIN.
- **Repository usage:** `ecus/bcm`, `ecus/door-module`, `ecus/seat-module`, `ecus/lighting-driver`, [body domain](../02-domains/body/README.md), [diagnostics platform](../03-platform/diagnostics/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md).

### 4.2 FlexRay: ISO 17458

**Normative.** ISO 17458 consists of five parts, all Edition 1, dated 2013-02 and confirmed in 2025. There has been no newer edition ([ISO 17458-1:2013](https://www.iso.org/standard/59804.html), accessed 2026-12-25).

| Part | Title | Subject | Official source |
|---|---|---|---|
| 1 | General information and use case definition | Overview of the series, partitioning and use cases | [ISO 17458-1:2013](https://www.iso.org/standard/59804.html) |
| 2 | Data link layer specification | FlexRay protocol: synchronous and asynchronous frame transfer, guaranteed latency and jitter for synchronous transfer, prioritisation in asynchronous transfer, single or multi-master clock synchronisation, error detection and signalling, scalable fault tolerance | [ISO 17458-2:2013](https://www.iso.org/standard/59806.html) |
| 3 | Data link layer conformance test specification | Conformance tests for FlexRay communication controllers against Part 2 | [ISO 17458-3:2013](https://www.iso.org/standard/59807.html) |
| 4 | Electrical physical layer specification | Electrical physical layer for time-triggered networks with data rates up to 10 Mbit/s; dual-wire differential signalling; point-to-point, linear passive bus, passive star and active star topologies; bus driver and active star requirements | [ISO 17458-4:2013](https://www.iso.org/standard/59808.html) |
| 5 | Electrical physical layer conformance test specification | Conformance tests for bus drivers and active stars against Part 4 | [ISO 17458-5:2013](https://www.iso.org/standard/59809.html) |

All links accessed 2026-12-25. UDS on FlexRay is **ISO 14229-4:2012** (UDSonFR).

**Assumption (repository use):** the handbook treats FlexRay as a legacy or niche deterministic bus in chassis, powertrain and safety domains, now largely displaced by CAN FD and Ethernet backbones. It remains relevant for older vehicle platforms and safety-critical time-triggered designs; cite the 2013 editions.

**Repository usage:** [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md), `ecus/vehicle-control-unit`, chassis and powertrain domain pages.

### 4.3 Automotive Ethernet and TSN: IEEE 802.3 and IEEE 802.1

**Normative.**

- **IEEE 802.3-2022, IEEE Standard for Ethernet** - active standard; specifies Ethernet operation for selected speeds from 1 Mb/s to 400 Gb/s with common MAC and MIB, CSMA/CD MAC protocol, media-independent interfaces and PHY types; it has Corrigenda 802.3-2022/Cor 1-2024 and Cor 2-2026 ([IEEE 802.3-2022](https://standards.ieee.org/ieee/802.3/10422/), accessed 2026-12-25). Automotive single-pair PHY variants (for example 100BASE-T1 and 1000BASE-T1) are specified in IEEE 802.3 amendments; DoIP's wired diagnostic interface is separately specified in ISO 13400-3:2016.
- **Time-Sensitive Networking (TSN)** is a set of IEEE 802.1 standards that provide deterministic connectivity: guaranteed packet transport with bounded latency, low delay variation and low packet loss ([IEEE 802.1 TSN Task Group](https://1.ieee802.org/tsn/), accessed 2026-12-25).

TSN base standards listed by the IEEE 802.1 TSN Task Group ([IEEE 802.1 TSN Task Group](https://1.ieee802.org/tsn/), accessed 2026-12-25):

| Standard | Title / role |
|---|---|
| IEEE 802.1Q-2022 | Bridges and Bridged Networks (VLANs, bridging, forwarding) |
| IEEE 802.1AS-2025 | Timing and Synchronization for Time-Sensitive Applications (profile of IEEE 1588) |
| IEEE 802.1CB-2017 | Frame Replication and Elimination for Reliability (FRER) |
| IEEE 802.1AB-2016 | Station and Media Access Control Connectivity Discovery (LLDP) |
| IEEE 802.1AX-2020 | Link Aggregation |
| IEEE 802.1CS-2020 | Link-local Registration Protocol |
| IEEE 802.1DG-2025 | Time-Sensitive Networking Profile for Automotive In-Vehicle Ethernet Communications |

TSN tools within the 802.1 family (from the IEEE 802.1 TSN summary, March 2026): credit-based shaper (802.1Qav), frame preemption (802.1Qbu together with IEEE 802.3br), scheduled traffic (802.1Qbv-2015, rolled into IEEE 802.1Q-2018 and later), cyclic queuing and forwarding (802.1Qch), asynchronous traffic shaping (802.1Qcr) and per-stream filtering and policing (802.1Qci) ([IEEE 802.1 TSN summary, 2026-03-09](https://grouper.ieee.org/groups/802/1/files/public/docs2026/admin-tsn-summary-0326-v01.pdf), accessed 2026-12-25).

**Repository usage:** [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [middleware coexistence in zonal architectures](../03-platform/middleware/coexistence-in-zonal.md), [HPC software stack](../03-platform/hpc/hpc-software-stack.md), `ecus/zone-controller`, `ecus/adas-domain-controller`.

### 4.4 AUTOSAR SOME/IP

**Normative.** AUTOSAR publishes three standards: **Classic Platform (CP)**, **Adaptive Platform (AP)** and **Foundation (FO)**. The Foundation standard contains common requirements and technical specifications (for example protocols) shared by both platforms to enforce interoperability ([AUTOSAR Foundation](https://www.autosar.org/standards/foundation); [AUTOSAR Foundation Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf), accessed 2026-12-25).

- **SOME/IP Protocol Specification**, AUTOSAR Foundation, Document Identification No 696, release R25-11 (2025-11-27): specifies the format, message sequences and semantics of "Scalable service-Oriented MiddlewarE over IP (SOME/IP)" - remote procedure calls, event notifications and serialization/wire format. AUTOSAR states that "the only valid abbreviation is SOME/IP" ([AUTOSAR FO PRS SOME/IP Protocol, R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-25).
- **SOME/IP Service Discovery Protocol Specification**, AUTOSAR Foundation, Document Identification No 802, release R25-11: locates service instances, detects when instances are available and implements publish/subscribe handling; SOME/IP-SD messages are sent over UDP ([AUTOSAR FO PRS SOME/IP Service Discovery, R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), accessed 2026-12-25).
- **Release cadence:** the R25-11 release documents are dated 2025-11-27, and the release overview states that R25-11 supersedes R24-11; the AUTOSAR Foundation page lists Foundation release **R26-11** as the current release at access date ([AUTOSAR Foundation Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf); [AUTOSAR Foundation](https://www.autosar.org/standards/foundation), accessed 2026-12-25). Always record the release together with the document ID.
- **Platform fit:** Classic Platform targets embedded systems with hard real-time and safety constraints (body, chassis, powertrain ECUs); Adaptive Platform targets high-performance computing ECUs for use cases such as highly automated driving ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform); [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), accessed 2026-12-25).

**Repository usage:** [middleware coexistence in zonal architectures](../03-platform/middleware/coexistence-in-zonal.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [HPC platform](../03-platform/hpc/README.md), [HPC software stack](../03-platform/hpc/hpc-software-stack.md), `ecus/zone-controller`, `ecus/adas-domain-controller`, `ecus/cockpit-domain-controller`.

## 5. Cybersecurity, software update and eCall

### 5.1 ISO/SAE 21434, UNECE R155/R156 and ISO 24089 at a glance

| Instrument | Type and issuer | Current version | Key obligation | Repository usage | Official source |
|---|---|---|---|---|---|
| ISO/SAE 21434 | International Standard, ISO and SAE International | 2021 (Ed 1, 2021-08); stage 90.92 to be revised; Edition 2 project under development | Engineering requirements for cybersecurity risk management across concept, product development, production, operation, maintenance and decommissioning of vehicle E/E systems | [access and security](../02-domains/body/03-functions/access-and-security.md), [connectivity](../02-domains/connectivity/README.md), [diagnostics](../03-platform/diagnostics/README.md), [HPC](../03-platform/hpc/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [ota/](../03-platform/ota/) | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25) |
| UNECE R155 | UN Regulation, UNECE WP.29 (1958 Agreement) | Adopted 2020-06-24; in force 2021-01-22; Amendment 3 in force 2025-01-10 | Certified Cyber Security Management System (CSMS); risk assessment, proportionate mitigations, monitoring and incident reporting, audited for type approval | [connectivity](../02-domains/connectivity/README.md), [diagnostics](../03-platform/diagnostics/README.md), [HPC](../03-platform/hpc/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25) |
| ISO 24089 | International Standard, ISO | 2023 (Ed 1, 2023-02) + Amd 1:2024 | Requirements and recommendations for software update engineering at organisational and project level, including update packages and campaigns | [ota/](../03-platform/ota/), [HPC](../03-platform/hpc/README.md), [connectivity](../02-domains/connectivity/README.md) | [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25) |
| UNECE R156 | UN Regulation, UNECE WP.29 (1958 Agreement) | Adopted 2020-06-24; in force 2021-01-22 | Software Update Management System (SUMS); protection of update delivery, integrity and authenticity; software identification (RXSWIN); documentation; OTA safeguards | [ota/](../03-platform/ota/), [HPC](../03-platform/hpc/README.md), [connectivity](../02-domains/connectivity/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25) |

Details on these instruments, including R155 scope by vehicle category and the EU application dates, are on the [ISO 26262 roadmap](iso-26262-roadmap.md#55-unece-r155-and-r156).

Communication-specific implications (**Assumption** for repository guidance; **Normative** where a linked standard says so):

- Diagnostic access is an externally reachable channel: ISO 13400-2:2025 lists optional TLS and DoIP entity firewall capabilities, and ISO/SAE 21434 risk treatment applies to the diagnostic and telematics attack surface ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25).
- OTA campaigns traverse connectivity, gateway and HPC update components; R156 requires a SUMS and OTA safeguards, while ISO 24089 defines the engineering processes that can evidence it.
- Gateway segmentation, secure on-board communication and incident monitoring should be recorded as security requirements in the relevant ECU and feature specs, not only as platform notes.

### 5.2 eCall: UNECE R144

**Normative.** UN Regulation No. 144 is the UN harmonised regulation for accident emergency call systems, aligning the EU eCall and ERA-GLONASS systems ([UNECE press release, 2017-11-21](https://unece.org/transport/press/new-un-regulation-automatic-emergency-call-system-road-traffic-accidents-will), accessed 2026-12-25).

- **Full title:** *Uniform provisions concerning: Ia. Accident Emergency Call Components (AECC); Ib. Accident Emergency Call Devices (AECD) which are intended to be fitted to vehicles of categories M1 and N1; II. Vehicles with regard to their Accident Emergency Call Systems (AECS) when equipped with an AECD of an approved type; III. Vehicles with regard to their Accident Emergency Call Systems (AECS) when equipped with an AECD of non approved type* ([UN Treaty Collection record for UN Regulation No. 144](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf), accessed 2026-12-25).
- **Dates:** adopted in Geneva on 15 November 2017; entered into force on 19 July 2018 ([UN Treaty Collection record](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf), accessed 2026-12-25). The 01 series of amendments entered into force on 25 September 2020 ([UNECE R144 Amendment 2](https://unece.org/sites/default/files/2021-04/R144am2e.pdf), accessed 2026-12-25). UNECE publishes the consolidated Rev.1 text ([UNECE R144 Rev.1](https://unece.org/transport/documents/2023/02/standards/un-regulation-no-144-rev1), accessed 2026-12-25).
- **Scope:** approval of accident emergency call components (Part Ia), accident emergency call devices for M1 and N1 vehicles (Part Ib; other categories on request, per the 01 series amendment text), and vehicles with regard to their Accident Emergency Call System (Parts II and III) ([UNECE R144 text](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf); [UNECE R144 Amendment 2](https://unece.org/sites/default/files/2021-04/R144am2e.pdf), accessed 2026-12-25).
- **Technical coverage (from the regulation text):** automatic and manual activation of the emergency call; position determination; transmission of the emergency call and status information; in-vehicle information and warning signals showing whether the call is processing or has failed, and a malfunction warning; a back-up power supply with defined autonomous operating periods; power supply capability after an impact test ([UNECE R144 text](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf), accessed 2026-12-25). **Assumption:** the applicable series of amendments and regional requirements determine which communication technology is used; verify the consolidated text before fixing a design.
- **Repository usage:** [connectivity domain](../02-domains/connectivity/README.md) (telematics and emergency call), connectivity scenarios and requirements, [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) for connectivity interfaces, and security/misuse scenarios referencing UNECE R155.

## 6. Driving automation levels: SAE J3016

**Normative.** SAE J3016, *Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles*, is published by SAE International. The current revision is **J3016_202609** (52 pages; version history date 2026-09-19; DOI 10.4271/J3016_202609); the previous revision was J3016_202104 ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25).

| Level | SAE level name | Summary from the SAE J3016 page |
|---|---|---|
| 0 | No driving automation | No driving automation |
| 1 | Driver assistance | Driver support for steering OR speed; continual driver supervision necessary; driver intervention when needed |
| 2 | Partial driving automation | Driver support for steering AND speed; continual driver supervision necessary; driver intervention when needed |
| 3 | Conditional driving automation | Automated driving under defined conditions; human driving needed following an alert or evident vehicle malfunction |
| 4 | High driving automation | Automated driving under defined conditions; human driving not needed to mitigate risk |
| 5 | Full driving automation | Automated driving under all conditions in which humans can drive; human driving not needed |

Important clarifications from the same SAE page ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25):

- The level applies to the driving automation feature(s) engaged in a given instance of on-road operation; a vehicle may offer features at different levels.
- Active safety systems such as electronic stability control and automatic emergency braking, and warning systems, are outside the taxonomy because they do not perform part or all of the dynamic driving task on a sustained basis.
- SAE states that J3016 "provides a taxonomy and definitions and is not a safety standard" and is not intended to provide guidance for safe vehicle operation.
- The 2026 revision was prepared through a joint working group of the SAE On-Road Automated Driving Committee and ISO TC204/WG14, with new terms and clarifications.

**Repository usage:** [ADAS domain](../02-domains/adas/README.md), `ecus/adas-domain-controller`, ADAS requirement and hazard pages, SOTIF scenarios (ISO 21448) and ODD definitions in [scenarios](../05-scenarios/README.md).

## 7. Environmental and electrical transient standards

### 7.1 ISO 16750 - Environmental conditions and testing for E/E equipment

**Normative.** ISO 16750 is published in five parts by ISO/TC 22/SC 32. **All five parts are 2023 editions**; earlier citations to 2018, 2012 or 2010 editions are superseded ([ISO 16750-1:2023](https://www.iso.org/standard/77578.html), accessed 2026-12-25).

| Part | Title | Edition | Focus | Official source |
|---|---|---|---|---|
| 1 | General | Edition 4, 2023-07 | Terminology and general requirements; applies to E/E systems and components including electric propulsion systems with maximum working voltages according to voltage class B; EMC is not covered; motorcycles and mopeds excluded; stage 90.92 "to be revised" | [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) |
| 2 | Electrical loads | Edition 5, 2023-07 | Electrical loads; stresses vary with wiring-harness and connection impedance | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) |
| 3 | Mechanical loads | Edition 4, 2023-07 | Mechanical loads; stage 90.92 "to be revised" | [ISO 16750-3:2023](https://www.iso.org/standard/77579.html) |
| 4 | Climatic loads | Edition 4, 2023-07 | Climatic loads; stage 90.92 "to be revised" | [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) |
| 5 | Chemical loads | Edition 3, 2023-07 | Chemical loads; stage 90.92 "to be revised" | [ISO 16750-5:2023](https://www.iso.org/standard/77581.html) |

All links accessed 2026-12-25. The parts state that systems and components released for production, or already under development before the publication date of the edition, can be exempted from fulfilling the changes compared with the previous edition ([ISO 16750-1:2023 abstract](https://www.iso.org/standard/77578.html), accessed 2026-12-25).

### 7.2 ISO 7637 - Electrical disturbances from conduction and coupling

| Standard | Current edition | What it covers | Official source |
|---|---|---|---|
| ISO 7637-1:2023, *Part 1: Vocabulary and general considerations* | Edition 4, 2023-12 | Basic terms and general information on the whole ISO 7637 series. Replaces ISO 7637-1:2015 (withdrawn 2023-12-08) | [ISO 7637-1:2023](https://www.iso.org/standard/83230.html) |
| ISO 7637-2:2011, *Part 2: Electrical transient conduction along supply lines only* | Edition 3, 2011-03; confirmed 2025 | Test methods and procedures for conducted electrical transients on supply lines of 12 V and 24 V vehicles, independent of propulsion type; bench tests for transient injection and measurement; function performance status classification (FPSC) for immunity. A draft amendment (DAmd 1) is under development | [ISO 7637-2:2011](https://www.iso.org/standard/50925.html) |
| ISO 7637-3:2016, *Part 3: Electrical transient transmission by capacitive and inductive coupling via lines other than supply lines* | Edition 3, 2016-07; confirmed 2022 | Bench tests for immunity to fast and slow transients coupled to non-supply lines (for example signal lines); capacitive coupling clamp (CCC), direct capacitive coupling (DCC) and inductive coupling clamp (ICC) methods; applies to 12 V and 24 V systems | [ISO 7637-3:2016](https://www.iso.org/standard/59603.html) |
| ISO/TS 7637-4:2020, *Part 4: Electrical transient conduction along shielded high voltage supply lines only* | Technical Specification, 2020; confirmed | Transient conduction on shielded high-voltage supply lines | [ISO ICS 43.040.10 catalogue](https://www.iso.org/ics/43.040.10/x/) |
| ISO/TR 7637-5:2016, *Part 5: Enhanced definitions and verification methods for harmonization of pulse generators according to ISO 7637* | Technical Report, 2016 | Pulse generator harmonisation guidance | [ISO ICS 43.040.10 catalogue](https://www.iso.org/ics/43.040.10/x/) |

All links accessed 2026-12-25.

**Repository usage:** supply-voltage and transient fault scenarios in body function pages (for example low-voltage behaviour of [exterior lighting](../02-domains/body/03-functions/exterior-lighting.md), [window control](../02-domains/body/03-functions/window-control.md) and [wiper and washer](../02-domains/body/03-functions/wiper-and-washer.md)), ECU working-concept and hardware requirement sections, `ecus/bcm`, `ecus/lighting-driver`, `ecus/zone-controller` and power-distribution content in [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md). **Assumption:** environmental requirements are recorded as requirement type `environmental/EMC` per the requirement template and labelled as test requirements, not as functional behaviour.

## 8. Relationship to IEC 61508

**Normative.** IEC 61508, *Functional safety of electrical/electronic/programmable electronic safety-related systems*, is published by IEC (technical committee TC 65/SC 65A, *Safety aspects*). **Edition 2.0 is dated 2010-04-30 and comprises Parts 1-7** ([IEC 61508-1:2010](https://webstore.iec.ch/en/publication/5515); [IEC 61508:2010 commented version, Parts 1-7](https://webstore.iec.ch/en/publication/22273), accessed 2026-12-25):

| Part | Title |
|---|---|
| 1 | General requirements |
| 2 | Requirements for electrical/electronic/programmable electronic safety-related systems |
| 3 | Software requirements |
| 4 | Definitions and abbreviations |
| 5 | Examples of methods for the determination of safety integrity levels |
| 6 | Guidelines on the application of IEC 61508-2 and IEC 61508-3 |
| 7 | Overview of techniques and measures |

Relationship to ISO 26262:

- IEC 61508 is a generic, basic safety publication (IEC Guide 104) whose stated objective is to facilitate the development of product and application-sector international standards; it uses **Safety Integrity Levels (SIL 1-4)** ([IEC 61508-1:2010 abstract](https://webstore.iec.ch/en/publication/5515), accessed 2026-12-25).
- ISO 26262 is the automotive-specific functional-safety standard; it follows the same safety-lifecycle approach and uses **ASIL A-D and QM** rather than SIL ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25). SIL and ASIL are different scales and must not be converted by formula; map them only through a project-specific safety argument.
- **Status watch:** IEC webstore pages for Parts 1, 2 and 7 list Edition 3.0 as under development with forecast publication dates in 2027; Edition 2.0 remains the valid published edition on 2026-12-25 ([IEC 61508-1:2010](https://webstore.iec.ch/en/publication/5515), accessed 2026-12-25).
- **Repository usage:** context for [hypervisor and mixed criticality](../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), safety sections of the ADAS, chassis and powertrain domain pages, and the [ISO 26262 roadmap](iso-26262-roadmap.md).

## 9. Coding guidelines: MISRA and AUTOSAR

| Guideline | Status on 2026-12-25 | Language and scope | Repository usage | Official source |
|---|---|---|---|---|
| MISRA C:2025 | Current; published March 2025; supersedes MISRA C:2023, 2019, 2012, 2004 and 1998 | Guidelines for the use of the C language in critical systems; C11 and C18 (and earlier) | C module design and unit verification evidence in `specs/*/v-model/module-design.md` and `unit-test.md`; implementation notes in `ecus/*/swcs/` | [MISRA C](https://misra.org.uk/misra-c/); [MISRA C:2025](https://misra.org.uk/product/misra-c2025/) (accessed 2026-12-25) |
| MISRA C++:2023 (TC1:2026) | Current C++ edition; published October 2023; product page title includes TC1:2026 | Guidelines for the use of C++17 in critical systems; incorporates technical corrigenda | C++ module design and unit verification evidence; Adaptive AUTOSAR and HPC SWC pages | [MISRA C++:2023](https://misra.org.uk/product/misra-cpp2023/) (accessed 2026-12-25) |
| AUTOSAR C++14 Coding Guidelines (Doc ID 839, *Guidelines for the use of the C++14 language in critical and safety-related systems*) | Obsolete since release 19-03; AUTOSAR states the work has been handed over to MISRA and will no longer be maintained by AUTOSAR | C++14; originally an Adaptive Platform document | Legacy reference only; do not select for new `specs/` work | [AUTOSAR RS_CPP14Guidelines](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf) (accessed 2026-12-25) |

Notes:

- MISRA C++:2023 completed the merge of MISRA C++ and AUTOSAR C++ guideline work into a single C++17 language subset ([LDRA, MISRA overview](https://ldra.com/misra/), accessed 2026-12-25; secondary source).
- **Assumption (repository convention):** a module-design or unit-test artefact that claims a coding guideline should name the guideline and edition (for example "MISRA C:2025") and identify whether compliance is required, advisory or deviated with a recorded justification. The repository does not itself run static analysis.

## 10. Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| ISO-TP is defined in ISO 15765-2:2016 | ISO 15765-2:2024 (Edition 4) is current; the 2016 edition was withdrawn on 2024-04-05 ([ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 15765-2:2016](https://www.iso.org/standard/66574.html), accessed 2026-12-25) | Update citations in diagnostic notes |
| DoIP is defined in ISO 13400-2:2019 | ISO 13400-2:2025 (Edition 3) is current; the 2019 edition and Amd 1:2023 were withdrawn on 2025-06-13 ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 13400-2:2019](https://www.iso.org/standard/74785.html), accessed 2026-12-25) | TLS and firewall are optional features in the 2025 scope |
| UDS application layer is ISO 14229-1:2020 | ISO 14229-1:2026 (Edition 4, 2026-06) is current; the 2020 edition and Amd 1:2022 were withdrawn on 2026-06-05 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), accessed 2026-12-25) | Parts 2-8 have their own edition years |
| CAN FD is the newest CAN frame format in ISO 11898-1 | ISO 11898-1:2024 (Edition 3) covers CAN CC, CAN FD and CAN XL; CAN XL data fields are up to 2048 byte ([ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [CiA news, 2024-05-27](https://www.can-cia.org/news/slider-2), accessed 2026-12-25) | CAN FD light responders are in Annex A |
| ISO 11898-2 high-speed transceiver standard is the 2016 edition | ISO 11898-2:2026 (Edition 4, 2026-05) is current; the 2024 and 2016 editions are withdrawn ([ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 11898-2:2024](https://www.iso.org/standard/85120.html), accessed 2026-12-25) | SIC and FAST modes are listed in both the 2024 and 2026 abstracts |
| LIN is only a Consortium specification | LIN 2.1 and 2.2A were LIN Consortium releases; LIN has been standardised as ISO 17987 since 2016, and Parts 1-4, 6 and 7 were updated in 2025 ([LIN standards](https://lin-cia.org/standards), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html), accessed 2026-12-25) | 2025 editions use commander/responder terminology |
| FlexRay was revised recently | All five ISO 17458 parts are 2013 editions, confirmed in 2025 ([ISO 17458-1:2013](https://www.iso.org/standard/59804.html), [ISO 17458-4:2013](https://www.iso.org/standard/59808.html), accessed 2026-12-25) | No newer edition exists |
| SAE J3016 2021 is the current taxonomy | SAE J3016_202609 (September 2026) is current; J3016_202104 is historical ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25) | Cite the revision suffix |
| AEB and ESC are driving automation functions under SAE J3016 | SAE J3016 excludes momentary intervention active safety systems such as ESC and AEB, and warning systems, from the driving automation taxonomy ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles), accessed 2026-12-25) | Levels 0-5 apply to features that perform the dynamic driving task on a sustained basis |
| AUTOSAR C++14 Coding Guidelines are the maintained C++ guideline | AUTOSAR marks the document obsolete and states the work has been handed to MISRA; MISRA C++:2023 (October 2023) is the current C++ edition ([AUTOSAR RS_CPP14Guidelines](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf), [MISRA C++:2023](https://misra.org.uk/product/misra-cpp2023/), accessed 2026-12-25) | LDRA confirms the merge of MISRA C++ and AUTOSAR C++ work into MISRA C++:2023 |
| ISO 7637-2 was revised in 2023 like Part 1 | ISO 7637-1:2023 replaced the 2015 edition, but Part 2 remains ISO 7637-2:2011 (confirmed 2025) and Part 3 remains ISO 7637-3:2016 (confirmed 2022) ([ISO 7637-1:2023](https://www.iso.org/standard/83230.html), [ISO 7637-2:2011](https://www.iso.org/standard/50925.html), [ISO 7637-3:2016](https://www.iso.org/standard/59603.html), accessed 2026-12-25) | A draft amendment to Part 2 is under development |
| ISO 16750-3:2018 is the current mechanical-loads part | All five ISO 16750 parts are 2023 editions (Part 3 is Edition 4, 2023-07) ([ISO 16750-3:2023](https://www.iso.org/standard/77579.html), [ISO 16750-1:2023](https://www.iso.org/standard/77578.html), accessed 2026-12-25) | Parts 1, 3, 4 and 5 are marked "to be revised" |
| Automotive SPICE 4.0 is current | VDA QMC lists Automotive SPICE 4.1 (August 2026) and the Guidelines 3rd edition (July 2026); 4.0 (2023) is legacy ([VDA QMC publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/), accessed 2026-12-25) | See also the [ISO 26262 roadmap](iso-26262-roadmap.md) |
| SOME/IP is an ISO standard | SOME/IP is specified by AUTOSAR in the Foundation standard (Doc IDs 696 and 802 in release R25-11); it is not an ISO standard ([AUTOSAR SOME/IP PRS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR Foundation](https://www.autosar.org/standards/foundation), accessed 2026-12-25) | ISO 13400-2 and ISO 14229-5 cover diagnostic communication over IP, a different concern |
| LIN master/slave terms are current in the standard | ISO 17987:2025 replaces master/slave with commander/responder ([ISO 17987-3:2025](https://www.iso.org/standard/85127.html), [LIN standards](https://lin-cia.org/standards), accessed 2026-12-25) | LIN 2.2A (2010) and older texts still use master/slave |

## 11. Related pages

- [Standards catalogue](README.md)
- [ISO 26262 roadmap](iso-26262-roadmap.md)
- [Diagnostics platform](../03-platform/diagnostics/README.md)
- [UDS services and diagnostic transports](../03-platform/diagnostics/uds-services.md)
- [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md)
- [Domain vs zonal architecture](../01-vehicle-ee-architecture/domain-vs-zonal.md)
- [Middleware coexistence in zonal architectures](../03-platform/middleware/coexistence-in-zonal.md)
- [HPC platform](../03-platform/hpc/README.md)
- [HPC software stack](../03-platform/hpc/hpc-software-stack.md)
- [Hypervisor and mixed criticality](../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)
- [Body domain](../02-domains/body/README.md)
- [ADAS domain](../02-domains/adas/README.md)
- [Connectivity domain](../02-domains/connectivity/README.md)
- [Scenario catalogue](../05-scenarios/README.md)
- [Traceability matrix](../04-requirements/traceability-matrix.md)
- [ECU catalogue](../../ecus/)
- [Feature specs](../../specs/)
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

## 12. References (official pages, accessed 2026-12-25)

1. ISO. [ISO 11898-1:2024](https://www.iso.org/standard/86384.html); [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [ISO 11898-2:2026](https://www.iso.org/standard/90697.html); [ISO 11898-2:2024](https://www.iso.org/standard/85120.html); [ISO 11898-2:2016](https://www.iso.org/standard/67244.html).
2. ISO. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-1:2020](https://www.iso.org/standard/72439.html); [ISO 14229-2:2021](https://www.iso.org/standard/77322.html); [ISO 14229-3:2022](https://www.iso.org/standard/77323.html); [ISO 14229-5:2022](https://www.iso.org/standard/76882.html); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [ISO 14229-8:2020](https://www.iso.org/standard/72527.html); [ISO ICS 43.180 catalogue](https://www.iso.org/ics/43.180/x/).
3. ISO. [ISO 15765-2:2024](https://www.iso.org/standard/84211.html); [ISO 15765-2:2016](https://www.iso.org/standard/66574.html); [ISO 15765-4:2021](https://www.iso.org/standard/78384.html).
4. ISO. [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [ISO 13400-2:2019](https://www.iso.org/standard/74785.html); [ISO 13400-3:2016](https://www.iso.org/standard/68424.html); [ISO 13400-4:2016](https://www.iso.org/standard/57317.html).
5. LIN-CiA. [LIN standards and specifications](https://lin-cia.org/standards). ANSI. [Local Interconnect Network (LIN)](https://blog.ansi.org/ansi/local-interconnect-network-lin/).
6. ISO. [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [ISO 17987-2:2025](https://www.iso.org/standard/85126.html); [ISO 17987-3:2025](https://www.iso.org/standard/85127.html); [ISO 17987-4:2025](https://www.iso.org/standard/85128.html); [ISO 17987-6:2025](https://www.iso.org/standard/85129.html); [ISO 17987-7:2025](https://www.iso.org/standard/85130.html).
7. ISO. [ISO 17458-1:2013](https://www.iso.org/standard/59804.html); [ISO 17458-2:2013](https://www.iso.org/standard/59806.html); [ISO 17458-3:2013](https://www.iso.org/standard/59807.html); [ISO 17458-4:2013](https://www.iso.org/standard/59808.html); [ISO 17458-5:2013](https://www.iso.org/standard/59809.html).
8. IEEE SA. [IEEE 802.3-2022](https://standards.ieee.org/ieee/802.3/10422/); [IEEE 802.1Q-2022](https://standards.ieee.org/ieee/802.1Q/10323/); IEEE 802.1. [TSN Task Group](https://1.ieee802.org/tsn/); [IEEE 802.1 TSN summary, 2026-03-09](https://grouper.ieee.org/groups/802/1/files/public/docs2026/admin-tsn-summary-0326-v01.pdf).
9. AUTOSAR. [Foundation](https://www.autosar.org/standards/foundation); [Classic Platform](https://www.autosar.org/standards/classic-platform); [Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [Foundation Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf); [SOME/IP Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); [SOME/IP Service Discovery R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf).
10. ISO. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html); [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html). VDA QMC. [Automotive SPICE publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/).
11. UNECE. [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [UN Regulation No. 144 Rev.1](https://unece.org/transport/documents/2023/02/standards/un-regulation-no-144-rev1); [UN Regulation No. 144 text (2018)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf); [UN Regulation No. 144 Amendment 2](https://unece.org/sites/default/files/2021-04/R144am2e.pdf); [UNECE press release on AECS, 2017-11-21](https://unece.org/transport/press/new-un-regulation-automatic-emergency-call-system-road-traffic-accidents-will). UN Treaty Collection. [UN Regulation No. 144 record](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf).
12. SAE International. [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles).
13. ISO. [ISO 16750-1:2023](https://www.iso.org/standard/77578.html); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 16750-3:2023](https://www.iso.org/standard/77579.html); [ISO 16750-4:2023](https://www.iso.org/standard/77580.html); [ISO 16750-5:2023](https://www.iso.org/standard/77581.html).
14. ISO. [ISO 7637-1:2023](https://www.iso.org/standard/83230.html); [ISO 7637-2:2011](https://www.iso.org/standard/50925.html); [ISO 7637-3:2016](https://www.iso.org/standard/59603.html); [ISO ICS 43.040.10 catalogue](https://www.iso.org/ics/43.040.10/x/).
15. IEC. [IEC 61508-1:2010](https://webstore.iec.ch/en/publication/5515); [IEC 61508:2010 commented version, Parts 1-7](https://webstore.iec.ch/en/publication/22273).
16. MISRA. [MISRA C](https://misra.org.uk/misra-c/); [MISRA C:2025](https://misra.org.uk/product/misra-c2025/); [MISRA C++:2023](https://misra.org.uk/product/misra-cpp2023/). AUTOSAR. [Guidelines for the use of the C++14 language in critical and safety-related systems](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_RS_CPP14Guidelines.pdf). LDRA. [MISRA overview](https://ldra.com/misra/).
