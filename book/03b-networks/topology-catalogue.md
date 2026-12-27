# In-Vehicle Network Topology Catalogue

**Layer:** `book/03b-networks/`  
**Status:** Baseline with 2026 P0 standard corrections applied, 2026-12-26  
**Scope:** reusable bus, protocol, topology, and end-to-end path definitions (`NET-TOPO-*`) for the variant topologies in [variant-topologies/README.md](variant-topologies/README.md).  
**Related:** [Network layer overview](README.md), [2026 topology addenda (`NET-TOPO-018..031`)](topology-addenda-2026.md), [Network topology gap analysis](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md), [Gateways and Networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md)

## 1. Purpose and ID Scheme

This catalogue separates **technology facts** (fixed by published standards) from **architecture choices** (marked *(illustrative)* or *(assumption)*). Each row has a stable `NET-TOPO-NNN` ID that per-variant pages reference rather than redefine:

- `NET-TOPO-001` to `NET-TOPO-010`: physical buses, synchronization, service protocols, diagnostics, and gateway pattern.
- `NET-TOPO-011` to `NET-TOPO-013`: topology patterns (zonal, redundant backbone, distributed).
- `NET-TOPO-014` to `NET-TOPO-016`: end-to-end paths for diagnostics, OTA, and coordinated sleep/wake.
- `NET-TOPO-017`: **reserved / retired and unallocated** (`GAP-26`); no baseline or addendum definition uses this ID, and it must not be silently backfilled. New 2026 technologies are defined as `NET-TOPO-018` to `NET-TOPO-031` in [topology-addenda-2026.md](topology-addenda-2026.md).

Standard limits quoted below are taken from the editions cited in [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md) and from the 2026 corrections traced in [network-topology-gap-analysis.md](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md). All rates chosen for a specific segment, all bus-load targets, and all latency budgets are engineering assumptions.

## 2. Bus and Protocol Comparison

| ID | Technology | Normative reference | Physical layout | Nominal rate | Frame / payload limit | Typical role and key constraints |
|---|---|---|---|---|---|---|
| `NET-TOPO-001` | CAN family: CAN CC, CAN FD, CAN XL, CAN FD light | ISO 11898-1:2024, ISO 11898-2:2026 | Differential two-wire bus, linear or stubbed trunk, multi-master arbitration | Arbitration phase up to 1 Mbit/s; CAN FD data phase 2 Mbit/s or 5 Mbit/s typical *(illustrative)*; CAN XL data phase up to 20 Mbit/s with CAN SIC XL (CiA 610-3 FAST mode), up to 8 Mbit/s with CAN SIC, up to 2 Mbit/s with CAN FD transceivers (ISO 11898-1:2024) | CAN CC 8 bytes; CAN FD up to 64 bytes; CAN XL 1 to 2048 bytes in 1-byte steps; CAN FD light also specified (all ISO 11898-1:2024, **not** CAN FD only) | CAN FD is the volume rim, body, chassis and powertrain command/status baseline with deterministic arbitration, selective wake via transceiver partial networking, and E2E protection per `REQ-BODY-SYS-021`. CAN XL is a **zonal trunk / high-payload diagnostic and flash path** (`NET-TOPO-019`), not a series rim-actuation replacement: CAN SIC XL has no selective wake and FAST mode disables error signaling, so partial networking stays on CAN FD/LIN (`NET-TOPO-016`). CAN FD light serves cost-optimised simple sensor/actuator sub-buses *(assumption)* |
| `NET-TOPO-002` | LIN | ISO 17987-1:2025, ISO 17987-2:2025, ISO 17987-3:2025, ISO 17987-4:2025; LIN 2.2A installed base | Single wire, **16 nodes total = 1 commander + up to 15 responders** (ISO 17987), linear topology | Up to 20 kbit/s (ISO 17987-4:2025; 19.2 kbit/s common in LIN 2.2A installations) | **8 data bytes per frame (standard-defined by ISO 17987-3:2025 / LIN 2.2A, not illustrative)** | Rim actuators and sensors (lamp drivers, seat panels, wiper, rain/light sensor, switches); schedule-table driven; low cost; sleep and wake frames; UDSonLIN per ISO 14229-7; ISO 17987 uses **commander/responder** terminology. LIN 2.2A (2010) was transcribed into ISO 17987 (first published 2016, parts 1-4 updated 2025); see `NET-TOPO-029` for mixed-edition rim guidance |
| `NET-TOPO-003` | 100BASE-T1 Automotive Ethernet | IEEE 802.3bw-2015 | Single balanced twisted pair, point-to-point full duplex | 100 Mbit/s (IEEE 802.3bw-2015) | Standard Ethernet frame, 1500-byte MTU typical *(assumption)* | Zone-to-central links, sensor links, diagnostic access; switched full duplex; no shared-medium arbitration; TC10 sleep/wake optional *(assumption)* |
| `NET-TOPO-004` | 1000BASE-T1 Automotive Ethernet | IEEE 802.3bp-2016 | Single balanced twisted pair, point-to-point full duplex | 1 Gbit/s (IEEE 802.3bp-2016) | Standard Ethernet frame, jumbo frames only if end-to-end supported *(assumption)* | Backbone between central gateway, high-performance computer (HPC), and domain controllers; supports TSN traffic shaping and SOME/IP aggregation |
| `NET-TOPO-005` | Multi-gigabit Automotive Ethernet | IEEE 802.3ch-2020 | Single balanced twisted pair, point-to-point full duplex | 2.5, 5, or 10 Gbit/s (IEEE 802.3ch-2020) | Standard Ethernet frame | High-bandwidth HPC and sensor consolidation; 2.5 Gbit/s chosen for premium redundancy *(illustrative)*; thermal and wake-current cost higher than 100BASE-T1 *(assumption)* |
| `NET-TOPO-006` | TSN and gPTP | IEEE 802.1AS-2025 (incl. Clause 18 hot standby), IEEE 802.1ASdm-2024, IEEE 802.1ASed-2026, IEEE 802.1Q-2022, IEEE 802.1DG-2025 | End-to-end across switched Ethernet bridges; two disjoint time domains for ADS-grade redundancy | Link rate from `NET-TOPO-003` to `NET-TOPO-005` | Time-synchronized stream scheduling and frame preemption; dual-domain hot standby without BMCA, static external port configuration, IWF/split and Drift_Tracking TLV (1 us over 100 hops) | **Obsolete single-GNSS GM + BMCA re-election is replaced** by dual-domain gPTP hot standby (primary GNSS-disciplined GM plus HPC-created secondary GM, BTCA disabled) with `primarySecondaryOffset` skew checks and oscillator holdover (`NET-TOPO-022`; time-integrity selection per 802.1ASed-2026, untrusted GNSS RF per `NET-TOPO-028`). **IEEE 802.1DG-2025 is a profile selecting features and suggesting optional parameters, not a universal Qbv+Qbu+Qci+CB mandate**: activate TSN tools selectively per port from measured traffic bursts (`NET-TOPO-021`). Field gPTP recovery measured **180 ms versus a 50 ms assumption**, so switchover and GCL compliance require hardware measurement before any FTTI claim |
| `NET-TOPO-007` | SOME/IP and SOME/IP-SD | AUTOSAR FO PRS SOME/IP R25-11; AUTOSAR FO PRS SOME/IP-SD R25-11 | UDP or TCP over Ethernet; SD over UDP port 30490 | Carried on `NET-TOPO-003` to `NET-TOPO-005` | 16-byte header; UDP payload recommendation 1400 bytes (AUTOSAR); SOME/IP-TP for larger payloads | Service-oriented methods, events, fields, and publish/subscribe; service discovery with TTL semantics; E2E header optional; not an ISO standard |
| `NET-TOPO-008` | DoIP | ISO 13400-2:2025 (third edition, 2025-06; [catalogue page](https://www.iso.org/standard/87961.html)), ISO 13400-3:2016, ISO 13400-4:2016 | UDP discovery on port 13400, unsecured TCP routed data on port 13400, **secured communication via TLS on TCP 3496**; wired vehicle interface per ISO 13400-3 | Carried on `NET-TOPO-003` or `NET-TOPO-004` | 8-byte DoIP generic header plus UDS payload | External diagnostic transport to the central gateway; routing activation and logical addressing. TLS, DoIP entity status monitoring and DoIP firewall are **optional** capabilities in ISO 13400-2:2025, so enabling TLS on port 3496 *(assumption)* plus UDS `0x29` Authentication (and `0x27` SecurityAccess for legacy ECUs) is an explicit CSMS/TARA policy decision, not an automatic DoIP property; SOVD extends the diagnostic path per `NET-TOPO-026` |
| `NET-TOPO-009` | UDS over IP / CAN / LIN | ISO 14229-1:2026, ISO 14229-3:2022, ISO 14229-5:2022, ISO 14229-7:2022; ISO 15765-2:2024 for CAN transport | Application layer independent of bus; ISO-TP segmentation on CAN; DoIP on Ethernet | Transport dependent | Session and service timing per ISO 14229-2:2021 | Diagnostic sessions, `0x22` read data, `0x2E` write data, `0x19` DTC read, `0x29` Authentication (ISO 14229-1:2026, certificate-based) for modern ECUs versus `0x27` SecurityAccess (seed/key) retained for legacy ECUs, `0x31` routine control, `0x34` transfer data, `0x85`/`0x28` communication control; traces to `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` |
| `NET-TOPO-010` | Central and zonal gateway pattern | ISO/SAE 21434:2021; AUTOSAR Classic and Adaptive Platform | Central gateway on Ethernet backbone; zone gateways at physical vehicle corners | Backbone `NET-TOPO-004`; zone uplink `NET-TOPO-003`; **hardware-accelerated forwarding ceiling 3 Gbit/s at 64-byte frames** on the referenced S32G3 PFE2 silicon with 3 x 2.5 Gbit/s Ethernet ports *(sourced silicon ceiling)* | Translation and filtering table sized per variant *(assumption)* | Bus bridging, signal-to-service translation, diagnostic routing, firewall, network management coordination, OTA relay; `ECU-ZONE-ZCU` hosts `SWC-ZC-GATEWAY`. S2S series baseline is CP Translation SWC + SOME/IP + E2E/SecOC with explicit byte-order and freshness contract; IEEE 1722 ACF is DRAFT-gated (`NET-TOPO-023`). Verify worst-case aggregate 64-byte frame forwarding against the 3 Gbit/s silicon ceiling per variant and police with 802.1Qci |

## 3. Topology Patterns

| ID | Pattern | Structure | When chosen *(assumption)* | Traceability |
|---|---|---|---|---|
| `NET-TOPO-011` | Zonal star with central gateway | Two to four zone controllers each linked by 100BASE-T1 to a central gateway and HPC; CAN FD and LIN fans out from zones | Compact and mid-range vehicles consolidating I/O and harness length; `VAR-CEV-001` | `ECU-ZONE-ZCU`, `CH-EEA-001`, `REQ-BODY-SYS-023` |
| `NET-TOPO-012` | Redundant dual-star backbone | Two Ethernet switches or gateways with independent power domains, linked by redundant 1000BASE-T1 or 2.5GBASE-T1 paths; **selective** 802.1DG-2025 TSN per port (Qbv/Qci/CB only where measured) and 802.1CB FRER on critical streams; dual-domain gPTP hot standby without BMCA for ADS timing (`NET-TOPO-021`, `NET-TOPO-022`) | High-content vehicles with fail-operational or redundancy claims; `VAR-PSUV-001`; no universal full-TSN default and no single-GM BMCA re-election | `REQ-BODY-SYS-022`, `REQ-BODY-SYS-026`, `ISO 26262` freedom-from-interference argument |
| `NET-TOPO-013` | Distributed CAN FD and LIN trunks | Body and powertrain CAN FD trunks with LIN sub-buses behind a single gateway; minimal Ethernet | Cost-sensitive commercial or legacy platforms where zonal rewiring is not justified; `VAR-CVAN-001` | `ECU-BODY-BCM`, `REQ-BODY-SYS-004`, `StR-BODY-PWR-001` |

## 4. End-to-End Paths

| ID | Path | Sequence | Security and safety controls |
|---|---|---|---|
| `NET-TOPO-014` | External diagnostic path | Workshop tester -> OBD diagnostic connector -> central gateway (DoIP routing activation over TCP 13400 or **TLS 3496**, `NET-TOPO-008`; or SOVD REST over HTTP/TLS, `NET-TOPO-026`) -> zone gateways or direct CAN FD/LIN (`NET-TOPO-001`, `NET-TOPO-002`) -> target ECU UDS (`NET-TOPO-009`) | TLS 3496 *(assumption)* explicitly enabled because DoIP base transport is unauthenticated; UDS `0x29` Authentication for modern ECUs with `0x27` SecurityAccess retained for legacy levels; allowlisted logical-address lifecycle, diagnostic session timeout, default-deny gateway firewall, verified `0x85 01` / `0x28 00` restoration after programming; `REQ-BODY-SYS-014`, `StR-BODY-ACCESS-005` |
| `NET-TOPO-015` | OTA distribution path | Backend -> telematics unit -> central gateway -> HPC and zone controllers -> CAN FD/LIN target ECUs; staged with rollback | UNECE R156 and ISO 24089 campaign control, authenticated packages, power and rollback preconditions, `REQ-BODY-SYS-030`; `CH-PLAT-OTA-001` |
| `NET-TOPO-016` | Coordinated sleep and wake path | AUTOSAR NM and partial networking (`PNC` vector) on CAN FD -> zone gateway -> TC10 sleep/wake or Ethernet NM -> central gateway -> wake-source retention for body functions | Selective wake per `REQ-BODY-SYS-004`, quiescent-current budget per `REQ-BODY-SYS-005`, `StR-BODY-PWR-001`, `StR-BODY-PWR-003` |

## 5. Communication Stack Overview

```mermaid
flowchart LR
    RIM["Rim sensors and actuators - LIN NET-TOPO-002"] --> ZGW["Zone gateway - ECU-ZONE-ZCU"]
    CAN["CAN CC and CAN FD rim segments - NET-TOPO-001"] --> ZGW
    XL["CAN XL zonal trunk and diagnostic flash - NET-TOPO-019"] --> ZGW
    ZGW --> UPLINK["100BASE-T1 zone uplink - NET-TOPO-003"]
    UPLINK --> CGW["Central gateway and Ethernet switch - NET-TOPO-010"]
    CGW --> BACKBONE["1000BASE-T1 backbone - NET-TOPO-004"]
    BACKBONE --> HPC["HPC and domain controllers - ECU-ADAS-DC ECU-IVI-CDC"]
    CGW --> SOMEIP["SOME/IP and SOME/IP-SD - NET-TOPO-007"]
    CGW --> TSN["Selective TSN and dual-domain gPTP - NET-TOPO-006 NET-TOPO-021 NET-TOPO-022"]
    CGW --> DOIP["DoIP TLS 3496 and UDSonIP - NET-TOPO-008 NET-TOPO-009 NET-TOPO-026"]
    DOIP --> TESTER["External diagnostic tester or OTA relay"]
```

## 6. Diagnostic Routing Sequence

```mermaid
sequenceDiagram
    participant T as Tester
    participant CG as CentralGateway
    participant ZG as ZoneGateway
    participant EC as BodyECU
    T->>CG: DoIP vehicle announcement and routing activation over TCP 13400 or TLS 3496
    CG->>T: Routing activation response
    Note over T,CG: TLS 3496 optional in ISO 13400-2:2025 and explicitly enabled - 0x29 Authentication plus 0x27 legacy SecurityAccess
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

**S2S standard maturity boundary (`NET-TOPO-023`, `GAP-16` / `GAP-19`):** the **series baseline** is AUTOSAR CP R24-11 `COM` + E2E/SecOC -> Translation Software Component (`SWC-ZC-GATEWAY`) -> SOME/IP + SOME/IP-SD -> AUTOSAR AP `ara::com`, with an explicit byte-order contract between SOME/IP-serialized payloads and Com PDUs plus freshness-counter and timeout supervision. IEEE 1722 ACF / AVTP S2S is a **forward-compatible option only**: AUTOSAR CP R24-11 `IEEE1722Tp` interacts with CDDs only (no RTE), AP R24-11 `RS_CM_00004` / `RS_CM_00006` are marked **Status: DRAFT**, and the signal-based IEEE 1722 ACF binding has no service discovery. Gate any ACF adoption on OEM conformance evidence; never treat it as a series baseline.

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
5. Translation preserves E2E/SecOC protection or re-establishes it at the boundary with an explicit byte-order and freshness contract; 802.1Qci policing bounds translated and diagnostic bursts.
6. Verify worst-case aggregate 64-byte frame forwarding against the 3 Gbit/s gateway silicon ceiling (`NET-TOPO-010`, *(sourced silicon ceiling)*) before adding zone uplinks, multi-gig sensor aggregation or OTA/flash bursts.

## 9. Budget and Timing Targets

All values below are **engineering targets**, not measured production results, and are marked *(illustrative)* or *(assumption)*.

| Budget item | Target | Basis and caveat |
|---|---|---|
| CAN FD body bus steady-state load | <= 45 percent at 2 Mbit/s data phase *(illustrative)* | Leaves margin for diagnostic, NM, and peak transient traffic; must be verified by measurement per variant. CAN XL zonal trunk/flash budgets (up to 2048-byte frames at up to 20 Mbit/s) are separate per `NET-TOPO-019` and addendum section 16 |
| LIN sub-bus steady-state load | <= 60 percent at 20 kbit/s *(illustrative)* | Schedule table must keep spare slots for event frames and sleep/wake frames |
| 100BASE-T1 zone uplink utilization | <= 40 percent of 100 Mbit/s *(illustrative)* | Includes SOME/IP-SD, DoIP, OTA staging, and gPTP event traffic |
| 1000BASE-T1 backbone utilization | <= 50 percent of 1 Gbit/s *(assumption)* | Supports HPC sensor and service aggregation with burst headroom |
| Body command end-to-end latency, SOME/IP to rim actuator | <= 30 ms *(illustrative)* | Includes gateway translation and one CAN FD plus one LIN hop; not a safety timing proof |
| gPTP synchronization accuracy within TSN domain | <= 1 us *(illustrative)* | Depends on bridge count, PHY asymmetry, Drift_Tracking TLV and selective profile tuning per IEEE 802.1AS-2025 / 802.1ASdm-2024 and IEEE 802.1DG-2025 (`NET-TOPO-021`, `NET-TOPO-022`) |
| Dual-domain gPTP hot-standby switchover | 50 ms *(assumption, not yet demonstrated)* | Field measurement reported **180 ms** recovery versus the 50 ms assumption; measure switchover on target silicon and check against FTTI before claiming fail-operational timing (`FP-05`, `FP-06`) |
| Gateway aggregate 64-byte fast-path forwarding | <= 3 Gbit/s *(sourced silicon ceiling)* | S32G3 PFE2 ceiling with 3 x 2.5 Gbit/s Ethernet ports; verify per-variant worst-case ingress/egress sum including OTA/flash bursts and 802.1Qci policing (`GAP-20`) |
| Diagnostic initial response after routing activation | <= 2 s *(assumption)* | Workshop usability target; UDS P2/P2* timings remain normative per ISO 14229-2:2021 |
| Partial-networking wake propagation, CAN FD to central gateway | <= 250 ms *(illustrative)* | Aligned in magnitude with OPEN Alliance TC10 global wake-up objective; verify per transceiver and PHY selection |

## 10. Security Zones and Network Management

- **Zones** *(assumption)*: external/diagnostic zone, central compute zone, powertrain and chassis safety zone, body and comfort zone, and rim actuator sub-buses. Inter-zone traffic passes through the central gateway firewall; this supports the ISO/SAE 21434 and UNECE R155 security argument and `REQ-BODY-SYS-016`.
- **Diagnostic exposure**: DoIP base transport has no built-in authentication or encryption; ISO 13400-2:2025 lists TLS, DoIP entity status monitoring and DoIP firewall as optional capabilities. Enabling **TLS on TCP 3496** *(assumption)* plus UDS **`0x29` Authentication** (ISO 14229-1:2026) with `0x27` SecurityAccess retained only for legacy ECUs, allowlisted logical addresses and SOVD method policy (`NET-TOPO-026`) is an explicit CSMS/TARA engineering decision, not an automatic property of DoIP.
- **Sleep and wake**: CAN FD partial networking uses transceiver selective wake with PNC bit vectors (AUTOSAR NM); CAN SIC XL has no selective wake and FAST mode disables error signaling, so `NET-TOPO-016` stays on CAN FD/LIN and CAN XL is confined to zonal trunk/diagnostic/flash (`NET-TOPO-019`). Ethernet links may use OPEN Alliance TC10 sleep/wake or UdpNm. Zone gateways aggregate wake sources so `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004`, and `REQ-BODY-SYS-005` remain satisfiable in each variant.
- **Degradation**: bus-off recovery, measured-burst-driven selective TSN activation (`NET-TOPO-021`), dual-domain gPTP hot standby without BMCA (`NET-TOPO-022`), and redundant-path failover per `REQ-BODY-SYS-022`; freedom-from-interference measures for mixed-criticality gateway workloads per `REQ-BODY-SYS-026`.
- **Time authority and zone enforcement**: assign the gPTP interworking/split function and `primarySecondaryOffset` time-integrity supervision to `ECU-NW-TSYNC` / `HPC-CENTRAL` (`GAP-25`, `NET-TOPO-028`); define VLAN trust-zone map, MACsec termination points, switch TCAM/ACL default-deny rules and IDS mirror taps per ISO/SAE 21434 TARA (`GAP-22`).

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
| ISO 11898-1:2024 specifies CAN CC, CAN FD, CAN XL (1 to 2048-byte data field, up to 20 Mbit/s with CAN SIC XL) and CAN FD light, not CAN FD only; CAN XL's 2026 allocation is zonal trunk and high-payload diagnostic/flash, not series rim actuation; ISO 11898-2:2026 is the current high-speed PMA edition | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [CiA CAN XL](https://www.can-cia.org/canxl) | accessed 2026-12-26; standard catalogue pages and CiA technical overview |
| LIN cluster = 16 nodes total (1 commander + up to 15 responders); 8 data bytes is standard-defined in ISO 17987-3 / LIN 2.2A, not illustrative; LIN 2.2A (2010) was transcribed into ISO 17987 (first published 2016, parts 1-4 updated 2025) with commander/responder terminology; single-wire up to 20 kbit/s | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html), [CiA LIN standards](https://www.lin-cia.org/standards/) | accessed 2026-12-26; standard catalogue pages |
| 100BASE-T1, 1000BASE-T1, and 2.5/5/10GBASE-T1 are defined by IEEE 802.3bw-2015, 802.3bp-2016, and 802.3ch-2020 | [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5969), [IEEE 802.3bp-2016](https://standards.ieee.org/ieee/802.3bp/5925), [IEEE 802.3ch-2020](https://standards.ieee.org/ieee/802.3ch/7058) | accessed 2026-12-26; IEEE SA standard pages |
| Dual-domain gPTP hot standby without BMCA is IEEE 802.1ASdm-2024 consolidated into IEEE 802.1AS-2025 Clause 18; field recovery measured 180 ms vs a 50 ms assumption; 802.1ASed-2026 adds time integrity; IEEE 802.1DG-2025 is a selective profile, not a universal full-TSN mandate | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968), [IEEE 802.1ASed-2026](https://standards.ieee.org/ieee/802.1ASed/11749), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), [IEEE 802.1Q-2022](https://standards.ieee.org/ieee/802.1Q/10323/) | accessed 2026-12-26; IEEE SA and Xplore standard pages |
| SOME/IP and SOME/IP-SD are AUTOSAR Foundation specifications, not ISO standards; UDP payload recommendation is 1400 bytes and SD uses UDP port 30490. S2S series baseline is CP R24-11 Translation SWC + SOME/IP + E2E/SecOC; CP `IEEE1722Tp` is CDD-only and AP R24-11 `RS_CM_00004`/`RS_CM_00006` IEEE 1722 ACF S2S are DRAFT | [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR FO PRS SOME/IP Service Discovery R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR CP R24-11 IEEE1722Tp](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf), [AUTOSAR AP R24-11 Requirements on Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) | accessed 2026-12-26; AUTOSAR Foundation, CP and AP documents |
| DoIP canonical catalogue page is ISO 13400-2:2025 with UDP discovery 13400, TCP 13400 and optional TLS on TCP 3496; TLS and firewall capabilities are optional, so UDS `0x29` Authentication (ISO 14229-1:2026) with `0x27` legacy SecurityAccess and SOVD ISO 17978-1/-2/-3:2026 are explicit policy decisions | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html), [ISO 13400-3:2016](https://www.iso.org/standard/68424.html), [ISO 17978-3:2026](https://www.iso.org/standard/86587.html) | accessed 2026-12-26; standard catalogue pages |
| UDS application layer is ISO 14229-1:2026 with bus-specific parts for CAN, IP, and LIN | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-5:2022](https://www.iso.org/standard/76882.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) | accessed 2026-12-26; standard catalogue pages |
| Hardware-accelerated gateway routing throughput ceiling is 3 Gbit/s at 64-byte fast-path forwarding on S32G3 PFE2 with 3 x 2.5 Gbit/s Ethernet ports *(sourced silicon ceiling)* | [NXP S32G3 engineering bulletin EB00922](https://www.nxp.com/docs/en/engineering-bulletin/EB00922.pdf), [D7 web evidence section 4](../01d-domain-ecu-vmodel/web-evidence/07-zonal-gateways-and-hpc.md) | accessed 2026-12-26; vendor silicon documentation and repository evidence |
| Ethernet backbone with legacy buses and gateway policy enforcement is addressed by ITU-T X.1381 | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; public ITU-T recommendation |
| P0 baseline corrections (ISO 11898-1:2024, LIN 16 nodes / 8 data bytes, dual-domain gPTP hot standby, selective 802.1DG-2025, S2S DRAFT boundary, DoIP TLS 3496 / `0x29`, 3 Gbit/s gateway ceiling) and reserved `NET-TOPO-017` trace to the audit and addenda | [Network topology gap analysis](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md), [2026 topology addenda](topology-addenda-2026.md) | repository documents, accessed 2026-12-26; no external URL |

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
14. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/87961.html) - accessed 2026-12-26.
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
25. [CiA CAN XL key features](https://www.can-cia.org/canxl) - accessed 2026-12-26.
26. [ISO 17987-2:2025 - LIN transport protocol and network layer services](https://www.iso.org/standard/85126.html) - accessed 2026-12-26.
27. [CiA LIN standards](https://www.lin-cia.org/standards/) - accessed 2026-12-26.
28. [IEEE 802.1ASdm-2024 - Hot Standby and Clock Drift Error Reduction](https://ieeexplore.ieee.org/document/10707145) - accessed 2026-12-26.
29. [IEEE 802.1ASed-2026 - Fault-Tolerant Timing with Time Integrity](https://standards.ieee.org/ieee/802.1ASed/11749) - accessed 2026-12-26.
30. [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-26.
31. [AUTOSAR CP R24-11 IEEE1722 Transport Protocol Module](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf) - accessed 2026-12-26.
32. [AUTOSAR AP R24-11 Requirements on Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) - accessed 2026-12-26.
33. [ISO 17978-3:2026 - SOVD API](https://www.iso.org/standard/86587.html) - accessed 2026-12-26.
34. [NXP S32G3 engineering bulletin EB00922](https://www.nxp.com/docs/en/engineering-bulletin/EB00922.pdf) - accessed 2026-12-26.
35. [2026 Network Topology Addenda (`NET-TOPO-018` to `NET-TOPO-031`)](topology-addenda-2026.md) - repository document, accessed 2026-12-26.
36. [Network Topology Gap Analysis (`GAP-01..26`, `FP-01..12`)](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md) - repository document, accessed 2026-12-26.
37. [D7 Web Evidence - Zonal Gateways, HPC and Networking Reality Cross-Check](../01d-domain-ecu-vmodel/web-evidence/07-zonal-gateways-and-hpc.md) - repository document, accessed 2026-12-26.
