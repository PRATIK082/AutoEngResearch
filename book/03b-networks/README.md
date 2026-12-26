# Network Topology and In-Vehicle Communication Layer

**Layer:** `book/03b-networks/`  
**Status:** Draft baseline, 2026-12-26  
**Related:** [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), [Gateways and Networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Platform Layer](../03-platform/), [Communication and Diagnostic Standards](../08-standards/communication-and-diagnostic-standards.md)

## 1. Purpose and Scope

This layer consolidates the in-vehicle network view that is otherwise spread across architecture, platform, and domain pages. It answers three questions for a specific vehicle variant:

1. **Which physical buses and links exist?** CAN FD, LIN, 100BASE-T1, 1000BASE-T1, multi-gigabit automotive Ethernet, and their standard limits.
2. **Which logical protocols run on them?** TSN and gPTP synchronization, AUTOSAR SOME/IP and SOME/IP-SD service communication, DoIP, UDSonIP, UDSonCAN, and UDSonLIN.
3. **How do signals, diagnostics, and OTA packages cross gateway boundaries?** Including segmentation, security zones, wake and sleep propagation, and fallback behaviour.

The topology catalogue defines reusable technology and path IDs (`NET-TOPO-*`). The per-variant pages instantiate those IDs as concrete bus segments, gateway placements, ECU nodes, and diagnostic or update routes. This layer is an **illustrative reference architecture**, not a measurement of any production vehicle; every numeric timing, load, or topology choice is marked *(illustrative)* or *(assumption)*.

The authoritative general treatment of buses, gateway roles, routing, partial networking, and time synchronization remains [gateways-and-networks.md](../01-vehicle-ee-architecture/gateways-and-networks.md). This layer does not rewrite it; it adds a variant-indexed topology and traceability view on top of it.

## 2. Page Index

| Page | Role | Key IDs |
|---|---|---|
| [README.md](README.md) | Network layer overview, navigation, and notation | none |
| [topology-catalogue.md](topology-catalogue.md) | Bus and protocol comparison, gateway routing, signal-to-service mapping, timing budgets, diagnostic and OTA paths, security zones | `NET-TOPO-001` to `NET-TOPO-016` |
| [variant-topologies/README.md](variant-topologies/README.md) | Index and comparison of per-variant topology pages | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` |
| [variant-topologies/compact-ev.md](variant-topologies/compact-ev.md) | Compact EV: zonal gateway plus central gateway, CAN FD and LIN rim buses | `VAR-CEV-001` |
| [variant-topologies/premium-suv.md](variant-topologies/premium-suv.md) | Premium SUV: HPC, zone controllers, domain controllers, redundant Ethernet backbone | `VAR-PSUV-001` |
| [variant-topologies/commercial-van.md](variant-topologies/commercial-van.md) | Commercial van: CAN FD and LIN heavy architecture, fleet telematics and diagnostics | `VAR-CVAN-001` |

## 3. Layer Map

```mermaid
flowchart TD
    IDX["book/03b-networks/README.md"] --> CAT["topology-catalogue.md - NET-TOPO bus and path catalogue"]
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

- `NET-TOPO-NNN`: a bus technology, protocol, routing pattern, or end-to-end path defined in [topology-catalogue.md](topology-catalogue.md). IDs are immutable once published.
- `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`: illustrative network topology variants. These are architecture reference variants, not OEM model designations.
- Existing canonical IDs (`REQ-BODY-*`, `SCN-BODY-*`, `ECU-*`, `SWC-*`, `CH-*`, `StR-*`) are cited as-is and are never redefined in this layer.

## 6. Evidence and Notation Rules

- Standard-defined values (for example 64-byte CAN FD data field or 20 kbit/s LIN nominal bit rate) cite the published standard.
- Engineering choices not fixed by a standard (bus load, hop latency, cable length, node count, gateway buffer size, ASIL allocation) are explicitly marked *(illustrative)* or *(assumption)*.
- Mermaid diagrams use `flowchart`, `stateDiagram-v2`, or `sequenceDiagram` with quoted labels and ASCII-only text so that they render on GitHub.
- Every external URL used in this layer is listed in the References section of the page where it appears, with its access date.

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

## References

1. [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - repository document, 2026-12-26.
2. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
3. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-26.
4. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-26.
5. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-26.
6. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-26.
