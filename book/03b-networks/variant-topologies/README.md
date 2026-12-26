# Per-Variant Network Topologies

**Layer:** `book/03b-networks/variant-topologies/`  
**Status:** Draft baseline, 2026-12-26  
**Parent:** [Network Topology and In-Vehicle Communication Layer](../README.md)  
**Catalogue:** [NET-TOPO bus and path catalogue](../topology-catalogue.md)

## 1. Purpose

Each page in this folder instantiates the reusable `NET-TOPO-*` definitions from [topology-catalogue.md](../topology-catalogue.md) into a concrete, **illustrative** vehicle electrical architecture. Variants are reference configurations rather than OEM model names; node counts, bus rates, and timing budgets are *(illustrative)* or *(assumption)* unless fixed by a cited standard.

All three variants reuse the same canonical ECU IDs from `ecus/README.md` (`ECU-BODY-BCM`, `ECU-BODY-DDM`, `ECU-BODY-LIGHT`, `ECU-BODY-SEAT`, `ECU-ZONE-ZCU`, `ECU-ADAS-DC`, `ECU-PTW-VCU`, `ECU-IVI-CDC`) and the same body requirement IDs from `REQ-BODY-SYS-*`.

## 2. Variant Index

| Variant ID | Page | Architecture pattern | Ethernet backbone | Rim buses | Diagnostic and OTA emphasis |
|---|---|---|---|---|---|
| `VAR-CEV-001` | [compact-ev.md](compact-ev.md) | Zonal with two zone controllers plus central gateway (`NET-TOPO-011`) | 100BASE-T1 zone uplinks, 1000BASE-T1 central segment *(illustrative)* | CAN FD body and chassis, LIN lighting and sensors | DoIP to central gateway, UDSonCAN to BCM and zone nodes, staged OTA via zone relay |
| `VAR-PSUV-001` | [premium-suv.md](premium-suv.md) | HPC plus zone controllers plus domain controllers, redundant backbone (`NET-TOPO-012`) | Dual 1000BASE-T1 or 2.5GBASE-T1 redundant paths, TSN and gPTP *(illustrative)* | CAN FD and LIN per zone, sensor Ethernet links | Redundant DoIP path, authenticated diagnostic access, multi-ECU OTA orchestration |
| `VAR-CVAN-001` | [commercial-van.md](commercial-van.md) | CAN FD and LIN heavy with central gateway (`NET-TOPO-013`) | 100BASE-T1 gateway-to-telematics uplink only *(illustrative)* | Multiple CAN FD trunks, extensive LIN sub-buses | Fleet telematics ingress, ISO 13400 service-tool access, workshop and fleet OTA campaigns |

## 3. Comparison Map

```mermaid
flowchart TD
    IDX["variant-topologies/README.md"] --> CEV["VAR-CEV-001 - compact-ev.md"]
    IDX --> PSUV["VAR-PSUV-001 - premium-suv.md"]
    IDX --> CVAN["VAR-CVAN-001 - commercial-van.md"]
    CEV --> P11["NET-TOPO-011 - zonal star"]
    PSUV --> P12["NET-TOPO-012 - redundant dual-star"]
    CVAN --> P13["NET-TOPO-013 - distributed trunks"]
    P11 --> CAT["topology-catalogue.md"]
    P12 --> CAT
    P13 --> CAT
```

## 4. Shared Assumptions Across Variants

- Gateway default-deny forwarding and explicit diagnostic routing activation apply in every variant *(assumption)*, supporting `REQ-BODY-SYS-014` and `REQ-BODY-SYS-016`.
- CAN FD partial networking and coordinated AUTOSAR network management are required in every variant to meet `REQ-BODY-SYS-004` and `REQ-BODY-SYS-023` *(assumption)*.
- End-to-end protection and timeout supervision for safety-related body signals follow `REQ-BODY-SYS-020` and `REQ-BODY-SYS-021` regardless of whether the transport is CAN FD or SOME/IP.
- The variants differ in **where compute and gateways sit** and **which backbone is affordable**, not in the normative protocols used; all cite the same ISO, IEEE, and AUTOSAR editions listed in [Communication and Diagnostic Standards](../../08-standards/communication-and-diagnostic-standards.md).
- Selection between [domain and zonal partitions](../../01-vehicle-ee-architecture/domain-vs-zonal.md) is an architecture trade-off, not a standard requirement.

## 5. Open Items

- Variant-to-market mapping belongs to the vehicle variant layer described in [ADR-006](../../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md); these topology IDs are defined here so that layer can link to stable network pages.
- Production bus-load traces, cable lengths, and measured wake times are not public; every numeric value in the variant pages is a reviewable engineering starting point rather than a validated design limit.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Zonal, domain, and distributed E/E partitions coexist in current industry practice | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/), [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-26; vendor position paper and analyst forecast, not production measurements |
| Ethernet backbone with legacy IVN buses and central gateway policy enforcement | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; public ITU-T recommendation |
| Automotive TSN profile and gPTP provide bounded-latency and synchronized Ethernet | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968) | accessed 2026-12-26; IEEE SA standard pages |
| ADR-006 calls for per-variant topologies under `book/03b-networks/` | [ADR-006](../../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | repository decision, 2026-12-26; no external URL |

## References

1. [ADR-006 - Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers](../../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) - repository document, 2026-12-26.
2. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-26.
4. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
5. [IEEE 802.1DG-2025 - TSN Profile for Automotive In-Vehicle Ethernet Communications](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26.
6. [IEEE 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications (gPTP)](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
