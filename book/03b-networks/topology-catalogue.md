# In-Vehicle Network Topology Catalogue

**Layer:** `book/03b-networks/`  
**Status:** Draft baseline, 2026-12-26  
**Scope:** reusable bus, protocol, topology, and end-to-end path definitions (`NET-TOPO-*`) for the variant topologies in [variant-topologies/README.md](variant-topologies/README.md).  
**Related:** [Network layer overview](README.md), [Gateways and Networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md)

## 1. Purpose and ID Scheme

This catalogue separates **technology facts** (fixed by published standards) from **architecture choices** (marked *(illustrative)* or *(assumption)*). Each row has a stable `NET-TOPO-NNN` ID that per-variant pages reference rather than redefine:

- `NET-TOPO-001` to `NET-TOPO-010`: physical buses, synchronization, service protocols, diagnostics, and gateway pattern.
- `NET-TOPO-011` to `NET-TOPO-013`: topology patterns (zonal, redundant backbone, distributed).
- `NET-TOPO-014` to `NET-TOPO-016`: end-to-end paths for diagnostics, OTA, and coordinated sleep/wake.

Standard limits quoted below are taken from the editions cited in [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md). All rates chosen for a specific segment, all bus-load targets, and all latency budgets are engineering assumptions.

## 2. Bus and Protocol Comparison

| ID | Technology | Normative reference | Physical layout | Nominal rate | Frame / payload limit | Typical role and key constraints |
|---|---|---|---|---|---|---|
| `NET-TOPO-001` | CAN FD | ISO 11898-1:2024, ISO 11898-2:2026 | Differential two-wire bus, linear or stubbed trunk, multi-master arbitration | Arbitration phase up to 1 Mbit/s; data phase 2 Mbit/s or 5 Mbit/s typical *(illustrative)* | Up to 64 bytes data field (ISO 11898-1:2024); Classical CAN frames also supported | Body, chassis, and powertrain command and status; deterministic arbitration; selective wake via transceiver partial networking; E2E protection for safety-related signals per `REQ-BODY-SYS-021` |
| `NET-TOPO-002` | LIN | ISO 17987-1:2025, ISO 17987-3:2025, ISO 17987-4:2025 | Single wire, one commander and up to 16 responders (ISO 17987), linear topology | Up to 20 kbit/s (ISO 17987-4:2025) | 8 bytes per frame nominal *(illustrative of standard LIN frame capacity)* | Rim actuators and sensors (lamp drivers, seat panels, wiper, rain/light sensor, switches); schedule-table driven; low cost; sleep and wake frames; UDSonLIN per ISO 14229-7 |
| `NET-TOPO-003` | 100BASE-T1 Automotive Ethernet | IEEE 802.3bw-2015 | Single balanced twisted pair, point-to-point full duplex | 100 Mbit/s (IEEE 802.3bw-2015) | Standard Ethernet frame, 1500-byte MTU typical *(assumption)* | Zone-to-central links, sensor links, diagnostic access; switched full duplex; no shared-medium arbitration; TC10 sleep/wake optional *(assumption)* |
| `NET-TOPO-004` | 1000BASE-T1 Automotive Ethernet | IEEE 802.3bp-2016 | Single balanced twisted pair, point-to-point full duplex | 1 Gbit/s (IEEE 802.3bp-2016) | Standard Ethernet frame, jumbo frames only if end-to-end supported *(assumption)* | Backbone between central gateway, high-performance computer (HPC), and domain controllers; supports TSN traffic shaping and SOME/IP aggregation |
| `NET-TOPO-005` | Multi-gigabit Automotive Ethernet | IEEE 802.3ch-2020 | Single balanced twisted pair, point-to-point full duplex | 2.5, 5, or 10 Gbit/s (IEEE 802.3ch-2020) | Standard Ethernet frame | High-bandwidth HPC and sensor consolidation; 2.5 Gbit/s chosen for premium redundancy *(illustrative)*; thermal and wake-current cost higher than 100BASE-T1 *(assumption)* |
| `NET-TOPO-006` | TSN and gPTP | IEEE 802.1AS-2025, IEEE 802.1Q-2022, IEEE 802.1DG-2025 | End-to-end across switched Ethernet bridges | Link rate from `NET-TOPO-003` to `NET-TOPO-005` | Time-synchronized stream scheduling and frame preemption | gPTP time base for sensor fusion and coordinated actuation; 802.1Qbv scheduled traffic, 802.1Qbu preemption, and 802.1CB FRER where redundancy is required *(assumption)*; automotive profile IEEE 802.1DG-2025 |
| `NET-TOPO-007` | SOME/IP and SOME/IP-SD | AUTOSAR FO PRS SOME/IP R25-11; AUTOSAR FO PRS SOME/IP-SD R25-11 | UDP or TCP over Ethernet; SD over UDP port 30490 | Carried on `NET-TOPO-003` to `NET-TOPO-005` | 16-byte header; UDP payload recommendation 1400 bytes (AUTOSAR); SOME/IP-TP for larger payloads | Service-oriented methods, events, fields, and publish/subscribe; service discovery with TTL semantics; E2E header optional; not an ISO standard |
| `NET-TOPO-008` | DoIP | ISO 13400-2:2025, ISO 13400-3:2016, ISO 13400-4:2016 | UDP discovery and TCP routing activation on port 13400; wired vehicle interface per ISO 13400-3 | Carried on `NET-TOPO-003` or `NET-TOPO-004` | 8-byte DoIP generic header plus UDS payload | External diagnostic transport to the central gateway; routing activation and logical addressing; TLS and entity firewall are optional in ISO 13400-2:2025 and must be explicitly enabled *(assumption)* |
| `NET-TOPO-009` | UDS over IP / CAN / LIN | ISO 14229-1:2026, ISO 14229-3:2022, ISO 14229-5:2022, ISO 14229-7:2022; ISO 15765-2:2024 for CAN transport | Application layer independent of bus; ISO-TP segmentation on CAN; DoIP on Ethernet | Transport dependent | Session and service timing per ISO 14229-2:2021 | Diagnostic sessions, `0x22` read data, `0x2E` write data, `0x19` DTC read, `0x27`/`0x29` access control, `0x31` routine control, `0x34` transfer data; traces to `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` |
| `NET-TOPO-010` | Central and zonal gateway pattern | ISO/SAE 21434:2021; AUTOSAR Classic and Adaptive Platform | Central gateway on Ethernet backbone; zone gateways at physical vehicle corners | Backbone `NET-TOPO-004`; zone uplink `NET-TOPO-003` | Translation and filtering table sized per variant *(assumption)* | Bus bridging, signal-to-service translation, diagnostic routing, firewall, network management coordination, OTA relay; `ECU-ZONE-ZCU` hosts `SWC-ZC-GATEWAY` |

## 3. Topology Patterns

| ID | Pattern | Structure | When chosen *(assumption)* | Traceability |
|---|---|---|---|---|
| `NET-TOPO-011` | Zonal star with central gateway | Two to four zone controllers each linked by 100BASE-T1 to a central gateway and HPC; CAN FD and LIN fans out from zones | Compact and mid-range vehicles consolidating I/O and harness length; `VAR-CEV-001` | `ECU-ZONE-ZCU`, `CH-EEA-001`, `REQ-BODY-SYS-023` |
| `NET-TOPO-012` | Redundant dual-star backbone | Two Ethernet switches or gateways with independent power domains, linked by redundant 1000BASE-T1 or 2.5GBASE-T1 paths; FRER on critical streams | High-content vehicles with fail-operational or redundancy claims; `VAR-PSUV-001` | `REQ-BODY-SYS-022`, `REQ-BODY-SYS-026`, `ISO 26262` freedom-from-interference argument |
| `NET-TOPO-013` | Distributed CAN FD and LIN trunks | Body and powertrain CAN FD trunks with LIN sub-buses behind a single gateway; minimal Ethernet | Cost-sensitive commercial or legacy platforms where zonal rewiring is not justified; `VAR-CVAN-001` | `ECU-BODY-BCM`, `REQ-BODY-SYS-004`, `StR-BODY-PWR-001` |

## 4. End-to-End Paths

| ID | Path | Sequence | Security and safety controls |
|---|---|---|---|
| `NET-TOPO-014` | External diagnostic path | Workshop tester -> OBD diagnostic connector -> central gateway (DoIP routing activation, `NET-TOPO-008`) -> zone gateways or direct CAN FD (`NET-TOPO-001`) -> target ECU UDS (`NET-TOPO-009`) | Routing activation policy, `0x27`/`0x29` authentication, diagnostic session timeout, gateway firewall; `REQ-BODY-SYS-014`, `StR-BODY-ACCESS-005` |
| `NET-TOPO-015` | OTA distribution path | Backend -> telematics unit -> central gateway -> HPC and zone controllers -> CAN FD/LIN target ECUs; staged with rollback | UNECE R156 and ISO 24089 campaign control, authenticated packages, power and rollback preconditions, `REQ-BODY-SYS-030`; `CH-PLAT-OTA-001` |
| `NET-TOPO-016` | Coordinated sleep and wake path | AUTOSAR NM and partial networking (`PNC` vector) on CAN FD -> zone gateway -> TC10 sleep/wake or Ethernet NM -> central gateway -> wake-source retention for body functions | Selective wake per `REQ-BODY-SYS-004`, quiescent-current budget per `REQ-BODY-SYS-005`, `StR-BODY-PWR-001`, `StR-BODY-PWR-003` |

## 5. Communication Stack Overview

```mermaid
flowchart LR
    RIM["Rim sensors and actuators - LIN NET-TOPO-002"] --> ZGW["Zone gateway - ECU-ZONE-ZCU"]
    CAN["CAN FD body and chassis segments - NET-TOPO-001"] --> ZGW
    ZGW --> UPLINK["100BASE-T1 zone uplink - NET-TOPO-003"]
    UPLINK --> CGW["Central gateway and Ethernet switch - NET-TOPO-010"]
    CGW --> BACKBONE["1000BASE-T1 backbone - NET-TOPO-004"]
    BACKBONE --> HPC["HPC and domain controllers - ECU-ADAS-DC ECU-IVI-CDC"]
    CGW --> SOMEIP["SOME/IP and SOME/IP-SD - NET-TOPO-007"]
    CGW --> TSN["TSN and gPTP - NET-TOPO-006"]
    CGW --> DOIP["DoIP and UDSonIP - NET-TOPO-008 NET-TOPO-009"]
    DOIP --> TESTER["External diagnostic tester or OTA relay"]
```

## 6. Diagnostic Routing Sequence

```mermaid
sequenceDiagram
    participant T as Tester
    participant CG as CentralGateway
    participant ZG as ZoneGateway
    participant EC as BodyECU
    T->>CG: DoIP vehicle announcement and routing activation
    CG->>T: Routing activation response
    T->>CG: DoIP payload with UDS 0x22 read request
    CG->>ZG: Routed UDS request over 100BASE-T1
    ZG->>EC: UDSonCAN over ISO-TP
    EC->>ZG: UDS 0x22 response with data record
    ZG->>CG: Routed UDS response
    CG->>T: DoIP UDS response
    Note over CG,ZG: Gateway denies unmapped logical addresses and inactive diagnostic sessions
```

## 7. OTA and Fallback Flow

```mermaid
flowchart TD
    START["Campaign start - NET-TOPO-015"] --> PRE["Preconditions: ignition state battery state parking state"]
    PRE --> DIST["Backend to telematics to central gateway"]
    DIST --> STAGE["Stage images in HPC and zone controllers"]
    STAGE --> FLASH["Flash target ECU over CAN FD or LIN"]
    FLASH --> VERIFY["Integrity check and rollback timer"]
    VERIFY -->|"pass"| ACT["Activate new image and report evidence"]
    VERIFY -->|"fail"| ROLL["Roll back to previous image and log DTC"]
    ROLL --> REPORT["Report failure to backend"]
```

## 8. Signal-to-Service Translation Rules

A gateway translates periodic signals from legacy buses into service events, and service requests back into frame commands. The mapping below is **illustrative**; production signal identifiers are variant-specific and not published here.

| Signal or command *(illustrative)* | Source bus | Gateway translation | Target service or frame *(illustrative)* | Protection |
|---|---|---|---|---|
| `DoorLockCmd` | Ethernet SOME/IP service from body feature owner | Central gateway to zone gateway to CAN FD | `BodyCmdFrame` on zone CAN FD | E2E profile and timeout monitoring per `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| `LampCommand` | CAN FD from `ECU-BODY-BCM` | Zone gateway CAN FD to LIN schedule slot | `LampDriveFrame` to `ECU-BODY-LIGHT` | Command counter and LIN response error monitoring |
| `VehicleSpeed` | CAN FD from `ECU-PTW-VCU` | Central gateway publish as SOME/IP event | `VehicleStateService.VehicleSpeed` | Freshness counter; gPTP timestamp if used by ADAS fusion |
| `PowerModeRequest` | SOME/IP method or CAN FD signal | Central gateway policy check, then NM coordination | `PowerModeFrame` to `ECU-BODY-BCM` and zone gateways | Authenticated diagnostic override only; `REQ-BODY-SYS-001`, `REQ-BODY-SYS-014` |
| `DiagnosticReadData` | DoIP UDS `0x22` (`NET-TOPO-008`) | Central gateway logical address routing | UDSonCAN or UDSonLIN at target ECU | Session and security access per `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014` |

**Routing principles** *(assumption)*:

1. Default-deny on gateway forwarding tables; only explicitly listed signal IDs and service instances cross a security zone boundary.
2. No direct path from the external diagnostic connector to rim LIN buses without gateway translation and session authorization.
3. Safety-related signals carry an end-to-end protection counter and timeout supervision; a lost or stale signal drives a documented safe state (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`).
4. Service discovery traffic is confined to its VLAN or segment so multicast load does not grow unbounded with node count.

## 9. Budget and Timing Targets

All values below are **engineering targets**, not measured production results, and are marked *(illustrative)* or *(assumption)*.

| Budget item | Target | Basis and caveat |
|---|---|---|
| CAN FD body bus steady-state load | <= 45 percent at 2 Mbit/s data phase *(illustrative)* | Leaves margin for diagnostic, NM, and peak transient traffic; must be verified by measurement per variant |
| LIN sub-bus steady-state load | <= 60 percent at 20 kbit/s *(illustrative)* | Schedule table must keep spare slots for event frames and sleep/wake frames |
| 100BASE-T1 zone uplink utilization | <= 40 percent of 100 Mbit/s *(illustrative)* | Includes SOME/IP-SD, DoIP, OTA staging, and gPTP event traffic |
| 1000BASE-T1 backbone utilization | <= 50 percent of 1 Gbit/s *(assumption)* | Supports HPC sensor and service aggregation with burst headroom |
| Body command end-to-end latency, SOME/IP to rim actuator | <= 30 ms *(illustrative)* | Includes gateway translation and one CAN FD plus one LIN hop; not a safety timing proof |
| gPTP synchronization accuracy within TSN domain | <= 1 us *(illustrative)* | Depends on bridge count, PHY asymmetry, and automotive profile tuning per IEEE 802.1AS-2025 and IEEE 802.1DG-2025 |
| Diagnostic initial response after routing activation | <= 2 s *(assumption)* | Workshop usability target; UDS P2/P2* timings remain normative per ISO 14229-2:2021 |
| Partial-networking wake propagation, CAN FD to central gateway | <= 250 ms *(illustrative)* | Aligned in magnitude with OPEN Alliance TC10 global wake-up objective; verify per transceiver and PHY selection |

## 10. Security Zones and Network Management

- **Zones** *(assumption)*: external/diagnostic zone, central compute zone, powertrain and chassis safety zone, body and comfort zone, and rim actuator sub-buses. Inter-zone traffic passes through the central gateway firewall; this supports the ISO/SAE 21434 and UNECE R155 security argument and `REQ-BODY-SYS-016`.
- **Diagnostic exposure**: DoIP has no built-in authentication or encryption in its base transport; ISO 13400-2:2025 lists TLS and firewall capabilities as optional, so enabling them is an explicit engineering decision, not an automatic property of DoIP.
- **Sleep and wake**: CAN FD partial networking uses transceiver selective wake with PNC bit vectors (AUTOSAR NM); Ethernet links may use OPEN Alliance TC10 sleep/wake or UdpNm. Zone gateways aggregate wake sources so `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004`, and `REQ-BODY-SYS-005` remain satisfiable in each variant.
- **Degradation**: bus-off recovery, frame preemption, and redundant-path failover per `REQ-BODY-SYS-022`; freedom-from-interference measures for mixed-criticality gateway workloads per `REQ-BODY-SYS-026`.

## 11. Traceability Summary

| Canonical ID | Network realization in this catalogue |
|---|---|
| `REQ-BODY-SYS-004` | `NET-TOPO-016` selective wake and partial networking |
| `REQ-BODY-SYS-005` | Sleep-state PHY and gateway quiescent-current targets in `NET-TOPO-010`, `NET-TOPO-016` |
| `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` | `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-014` diagnostic services and timing |
| `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | Signal timeout, freshness, and E2E protection in section 8 |
| `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023` | `NET-TOPO-010`, `NET-TOPO-012`, `NET-TOPO-016` degradation and coordinated sleep |
| `REQ-BODY-SYS-026` | Gateway firewall, VLAN isolation, and mixed-criticality separation in section 10 |
| `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | `NET-TOPO-015` OTA and variant coding integrity |
| `CH-EEA-001` | Architecture-level E/E chain referenced by topology patterns |
| `StR-BODY-PWR-001`, `StR-BODY-PWR-003`, `StR-BODY-PWR-004`, `StR-BODY-ACCESS-005` | Power, wake, diagnostic, and access-control stakeholder needs |
| `ECU-ZONE-ZCU`, `SWC-ZC-GATEWAY` | Gateway node and software owner of translation, routing, and update relay |

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| CAN FD is specified in ISO 11898-1:2024 with up to 64-byte data fields; ISO 11898-2:2026 is the current high-speed PMA edition | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html) | accessed 2026-12-26; standard catalogue pages |
| LIN is standardized in ISO 17987 (2025 parts 1-4), single-wire up to 20 kbit/s with commander and responder roles | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html) | accessed 2026-12-26; standard catalogue pages |
| 100BASE-T1, 1000BASE-T1, and 2.5/5/10GBASE-T1 are defined by IEEE 802.3bw-2015, 802.3bp-2016, and 802.3ch-2020 | [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5969), [IEEE 802.3bp-2016](https://standards.ieee.org/ieee/802.3bp/5925), [IEEE 802.3ch-2020](https://standards.ieee.org/ieee/802.3ch/7058) | accessed 2026-12-26; IEEE SA standard pages |
| gPTP and automotive TSN profiles are IEEE 802.1AS-2025 and IEEE 802.1DG-2025, with bridging in IEEE 802.1Q-2022 | [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), [IEEE 802.1Q-2022](https://standards.ieee.org/ieee/802.1Q/10323/) | accessed 2026-12-26; IEEE SA standard pages |
| SOME/IP and SOME/IP-SD are AUTOSAR Foundation specifications, not ISO standards; UDP payload recommendation is 1400 bytes and SD uses UDP port 30490 | [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR FO PRS SOME/IP Service Discovery R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | accessed 2026-12-26; AUTOSAR Foundation documents |
| DoIP is ISO 13400-2:2025 with UDP discovery and TCP port 13400; TLS and firewall capabilities are optional | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 13400-3:2016](https://www.iso.org/standard/68424.html) | accessed 2026-12-26; standard catalogue pages |
| UDS application layer is ISO 14229-1:2026 with bus-specific parts for CAN, IP, and LIN | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-5:2022](https://www.iso.org/standard/76882.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) | accessed 2026-12-26; standard catalogue pages |
| Ethernet backbone with legacy buses and gateway policy enforcement is addressed by ITU-T X.1381 | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; public ITU-T recommendation |

## References

1. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
2. [ISO 11898-2:2026 - CAN high-speed physical medium attachment sublayer](https://www.iso.org/standard/90697.html) - accessed 2026-12-26.
3. [ISO 17987-1:2025 - LIN general information and use case definition](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
4. [ISO 17987-3:2025 - LIN protocol specification](https://www.iso.org/standard/85127.html) - accessed 2026-12-26.
5. [ISO 17987-4:2025 - LIN electrical physical layer specification](https://www.iso.org/standard/85128.html) - accessed 2026-12-26.
6. [IEEE 802.3bw-2015 - 100BASE-T1](https://standards.ieee.org/ieee/802.3bw/5969) - accessed 2026-12-26.
7. [IEEE 802.3bp-2016 - 1000BASE-T1](https://standards.ieee.org/ieee/802.3bp/5925) - accessed 2026-12-26.
8. [IEEE 802.3ch-2020 - 2.5 Gb/s, 5 Gb/s, and 10 Gb/s Automotive Electrical Ethernet](https://standards.ieee.org/ieee/802.3ch/7058) - accessed 2026-12-26.
9. [IEEE 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications (gPTP)](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
10. [IEEE 802.1DG-2025 - TSN Profile for Automotive In-Vehicle Ethernet Communications](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26.
11. [IEEE 802.1Q-2022 - Bridges and Bridged Networks](https://standards.ieee.org/ieee/802.1Q/10323/) - accessed 2026-12-26.
12. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-26.
13. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-26.
14. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
15. [ISO 13400-3:2016 - DoIP wired vehicle interface based on IEEE 802.3](https://www.iso.org/standard/68424.html) - accessed 2026-12-26.
16. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-26.
17. [ISO 14229-2:2021 - UDS session layer services](https://www.iso.org/standard/77322.html) - accessed 2026-12-26.
18. [ISO 14229-3:2022 - UDSonCAN](https://www.iso.org/standard/77323.html) - accessed 2026-12-26.
19. [ISO 14229-5:2022 - UDSonIP](https://www.iso.org/standard/76882.html) - accessed 2026-12-26.
20. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-26.
21. [ISO 15765-2:2024 - DoCAN transport protocol](https://www.iso.org/standard/84211.html) - accessed 2026-12-26.
22. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-26.
23. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
24. [OPEN Alliance TC10 Sleep/Wake-up Specification](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-26.
