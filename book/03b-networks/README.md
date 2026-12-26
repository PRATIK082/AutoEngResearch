# Network Topology and In-Vehicle Communication Layer

**Layer:** `book/03b-networks/`  
**Status:** Baseline with 2026 P0 corrections and addenda index, 2026-12-26  
**Related:** [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), [Gateways and Networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Platform Layer](../03-platform/), [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md), [2026 topology addenda](topology-addenda-2026.md), [Network topology gap analysis](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md)

## 1. Purpose and Scope

This layer consolidates the in-vehicle network view that is otherwise spread across architecture, platform, and domain pages. It answers three questions for a specific vehicle variant:

1. **Which physical buses and links exist?** CAN CC / CAN FD / CAN XL / CAN FD light (ISO 11898-1:2024), LIN (16 nodes total, 1 commander + up to 15 responders), 100BASE-T1, 1000BASE-T1, multi-gigabit automotive Ethernet, and their standard limits; 2026 addenda cover 10BASE-T1S PLCA, CAN XL trunks, A2B, SerDes, FlexRay, and external RF/PLC paths.
2. **Which logical protocols run on them?** Selective 802.1DG-2025 TSN and dual-domain gPTP hot standby (no single-GM BMCA), AUTOSAR SOME/IP and SOME/IP-SD service communication, DoIP with optional TLS on TCP 3496 and UDS `0x29` Authentication, SOVD, UDSonIP, UDSonCAN, and UDSonLIN.
3. **How do signals, diagnostics, and OTA packages cross gateway boundaries?** Including CP Translation SWC + SOME/IP signal-to-service translation (IEEE 1722 ACF DRAFT-gated), segmentation, security zones, the 3 Gbit/s gateway forwarding ceiling, wake and sleep propagation, and fallback behaviour.

The topology catalogue defines reusable technology and path IDs (`NET-TOPO-001` to `NET-TOPO-016`); the [2026 addenda](topology-addenda-2026.md) define `NET-TOPO-018` to `NET-TOPO-031`. The per-variant pages instantiate those IDs as concrete bus segments, gateway placements, ECU nodes, and diagnostic or update routes. This layer is an **illustrative reference architecture**, not a measurement of any production vehicle; every numeric timing, load, or topology choice is marked *(illustrative)* or *(assumption)*, while standard-defined limits cite their published edition.

The authoritative general treatment of buses, gateway roles, routing, partial networking, and time synchronization remains [gateways-and-networks.md](../01-vehicle-ee-architecture/gateways-and-networks.md). This layer does not rewrite it; it adds a variant-indexed topology and traceability view on top of it.

## 2. Page Index

| Page | Role | Key IDs |
|---|---|---|
| [README.md](README.md) | Network layer overview, navigation, and notation | none |
| [topology-catalogue.md](topology-catalogue.md) | Bus and protocol comparison with 2026 P0 corrections, gateway routing, signal-to-service mapping, timing budgets, diagnostic and OTA paths, security zones | `NET-TOPO-001` to `NET-TOPO-016`; `NET-TOPO-017` reserved / retired |
| [topology-addenda-2026.md](topology-addenda-2026.md) | 2026 production and standards addenda: 10BASE-T1S, CAN XL, 25GBASE-T1, selective TSN, dual-domain gPTP hot standby, S2S maturity boundary, A2B, SerDes, secured diagnostics, V2X, GNSS, LIN 2.2A/ISO 17987, FlexRay, charging PLC | `NET-TOPO-018` to `NET-TOPO-031` |
| [variant-topologies/README.md](variant-topologies/README.md) | Index and comparison of per-variant topology pages | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` |
| [variant-topologies/compact-ev.md](variant-topologies/compact-ev.md) | Compact EV: zonal gateway plus central gateway, CAN FD and LIN rim buses | `VAR-CEV-001` |
| [variant-topologies/premium-suv.md](variant-topologies/premium-suv.md) | Premium SUV: HPC, zone controllers, domain controllers, redundant Ethernet backbone | `VAR-PSUV-001` |
| [variant-topologies/commercial-van.md](variant-topologies/commercial-van.md) | Commercial van: CAN FD and LIN heavy architecture, fleet telematics and diagnostics | `VAR-CVAN-001` |

## 3. Layer Map

```mermaid
flowchart TD
    IDX["book/03b-networks/README.md"] --> CAT["topology-catalogue.md - NET-TOPO-001 to 016 with P0 corrections"]
    IDX --> ADD["topology-addenda-2026.md - NET-TOPO-018 to 031"]
    ADD --> CAT
    IDX --> IDXVAR["variant-topologies/README.md"]
    IDXVAR --> CEV["compact-ev.md - VAR-CEV-001"]
    IDXVAR --> PSUV["premium-suv.md - VAR-PSUV-001"]
    IDXVAR --> CVAN["commercial-van.md - VAR-CVAN-001"]
    CAT --> EEA["Gateways and Networks - book/01-vehicle-ee-architecture"]
    CAT --> PLAT["Platform Layer - middleware diagnostics OTA"]
    CEV --> CAT
    PSUV --> CAT
    CVAN --> CAT
```

Note: Mermaid labels are quoted and ASCII-only; no HTML blocks or line-break tags are used.

## 4. Relations to Adjacent Layers

| Neighbour | Direction of dependency | What is reused |
|---|---|---|
| [Gateways and Networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | Conceptual baseline | Bus roles, routing models, segmentation, gPTP and TSN overview, partial networking |
| [Domain vs Zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md) | Architecture vocabulary | Domain, zonal, and central-compute partition choices |
| [Platform Layer](../03-platform/) | Protocol and lifecycle implementation | [Service-oriented communication](../03-platform/middleware/service-oriented-communication.md), [UDS services](../03-platform/diagnostics/uds-services.md), [OTA lifecycle](../03-platform/ota/update-lifecycle.md) |
| [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md) | Normative citations | Current editions of ISO 11898, ISO 17987, ISO 13400, ISO 14229, IEEE 802.3, IEEE 802.1, AUTOSAR Foundation |
| `ecus/` | Node inventory | `ECU-BODY-BCM`, `ECU-BODY-DDM`, `ECU-BODY-LIGHT`, `ECU-BODY-SEAT`, `ECU-ZONE-ZCU`, `ECU-ADAS-DC`, `ECU-PTW-VCU`, `ECU-IVI-CDC` |
| `book/02-domains/body/` | Requirements and scenarios | `REQ-BODY-SYS-004`, `REQ-BODY-SYS-012` to `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`, `StR-BODY-PWR-001`, `StR-BODY-PWR-004`, `StR-BODY-ACCESS-005` |

The [variant layer](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) (ADR-006 decision 1) owns vehicle family and feature allocation; this layer owns the network realization of those variants. Variant IDs are introduced here as stable labels for network pages and are intended to be referenced by the variant layer without renumbering.

## 5. ID Conventions

- `NET-TOPO-NNN`: a bus technology, protocol, routing pattern, or end-to-end path defined in [topology-catalogue.md](topology-catalogue.md) (`001` to `016`) or [topology-addenda-2026.md](topology-addenda-2026.md) (`018` to `031`). IDs are immutable once published.
- `NET-TOPO-017`: **explicitly reserved / retired and unallocated** (`GAP-26` in [network-topology-gap-analysis.md](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md)). The brief enumerates `001..017`, but no definition was ever published for `017`; do not silently backfill it or renumber the addenda. All 2026 additions therefore start at `NET-TOPO-018`.
- `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`: illustrative network topology variants. These are architecture reference variants, not OEM model designations.
- Existing canonical IDs (`REQ-BODY-*`, `SCN-BODY-*`, `ECU-*`, `SWC-*`, `CH-*`, `StR-*`) are cited as-is and are never redefined in this layer.

## 6. Evidence and Notation Rules

- Standard-defined values (for example 64-byte CAN FD data field or 20 kbit/s LIN nominal bit rate) cite the published standard.
- Engineering choices not fixed by a standard (bus load, hop latency, cable length, node count, gateway buffer size, ASIL allocation) are explicitly marked *(illustrative)* or *(assumption)*.
- Mermaid diagrams use `flowchart`, `stateDiagram-v2`, or `sequenceDiagram` with quoted labels and ASCII-only text so that they render on GitHub.
- Every external URL used in this layer is listed in the References section of the page where it appears, with its access date (`accessed 2026-12-26`).
- Sourced silicon ceilings and field measurements (for example 3 Gbit/s gateway forwarding at 64-byte frames and 180 ms gPTP hot-standby recovery) are distinguished from engineering assumptions such as a 50 ms recovery target; safety claims require hardware measurement on the selected silicon.

## 7. Open Questions

- Measured end-to-end latency across production zonal gateways versus bench estimates.
- Production allocation of security zones and DoIP routing activation policies, which are OEM-specific and rarely public.
- How mixed Classic AUTOSAR, Adaptive AUTOSAR, and hypervisor guests coordinate OTA flashing across a redundant backbone without violating [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) power and rollback conditions.
- Quiescent-current cost of keeping multi-gigabit Ethernet PHYs and a central gateway awake for always-connected services.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| ADR-006 extends the handbook with a network topology catalogue and per-variant topologies under `book/03b-networks/` | [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | repository decision, 2026-12-26; no external URL |
| Legacy in-vehicle buses and automotive Ethernet coexist behind central and zonal gateways | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; public ITU-T recommendation PDF |
| Cybersecurity engineering and software update engineering for road vehicles are governed by ISO/SAE 21434, UNECE R155/R156, and ISO 24089 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-26; normative references |
| ISO 11898-1:2024 covers CAN CC, CAN FD, CAN XL (2048-byte data field, up to 20 Mbit/s CAN SIC XL) and CAN FD light; the canonical ISO 13400-2:2025 DoIP catalogue page is 87961, with optional TLS on TCP 3496 | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) | accessed 2026-12-26; standard catalogue pages |
| The 2026 addenda define `NET-TOPO-018..031` while `NET-TOPO-017` is reserved / retired (unallocated); P0 corrections apply to `NET-TOPO-001`, `002`, `006`, `008`, `009`, `010`, `012` and `014` | [2026 topology addenda](topology-addenda-2026.md), [Network topology gap analysis](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md), [topology catalogue](topology-catalogue.md) | repository documents, accessed 2026-12-26; no external URL |

## References

1. [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - repository document, 2026-12-26.
2. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
3. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-26.
4. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-26.
5. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-26.
6. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-26.
7. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
8. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/87961.html) - accessed 2026-12-26.
9. [2026 Network Topology Addenda (`NET-TOPO-018` to `NET-TOPO-031`)](topology-addenda-2026.md) - repository document, accessed 2026-12-26.
10. [Network Topology Gap Analysis (`GAP-01..26`, `FP-01..12`)](../01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md) - repository document, accessed 2026-12-26.
