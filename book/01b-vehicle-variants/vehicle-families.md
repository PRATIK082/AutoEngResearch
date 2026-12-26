# Vehicle Families and Platform Archetypes

**Layer:** `book/01b-vehicle-variants/`  
**Scope:** family-level definitions, platform and E/E architecture differences, and sourced production anchors for the three illustrative variants.  
**Status:** Draft baseline, 2026-12-26.  
**Related:** [Layer overview](README.md) - [Variant matrix](variant-matrix.md) - [Variant-to-ECU allocation](variant-to-ecu-allocation.md) - [Vehicle E/E architecture](../01-vehicle-ee-architecture/README.md) - [Domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md).

The three families below are **illustrative engineering archetypes** created for traceability exercises, not specific OEM vehicles or production configurations. Every numeric figure that is not backed by a cited standard or document is marked *(illustrative)* or *(assumption)*. Production programs are cited only as architecture anchors for the patterns they exemplify, following the evidence labels in [book/01-vehicle-ee-architecture/README.md](../01-vehicle-ee-architecture/README.md).

## 1. Family Definitions

| Variant ID | Family | Architecture archetype | Powertrain and duty cycle | Body content emphasis | Network backbone *(illustrative)* | Key packaging constraint |
|---|---|---|---|---|---|---|
| `VAR-CEV-001` | Compact EV | Entry zonal posture: central HPC and front/rear zone gateways, with `ECU-BODY-BCM` as body logic master | Battery-electric, urban and suburban commute, high-volume cost pressure | Essential lighting, access, windows, mirrors, climate, wipers; selective convenience features | CAN FD body backbone via zones plus dedicated LIN sub-buses; 100BASE-T1 / 1000BASE-T1 Ethernet to central HPC *(assumption)* | Cost and harness length; parked quiescent-current budget; limited thermal headroom |
| `VAR-PSUV-001` | Premium SUV | High-integration zonal plus HPC with mixed-criticality compute and domain controllers | Battery-electric or hybrid, long-range and towing, high-feature trim | Soft-close doors, power sliding doors, memory seats, multi-zone climate, matrix/ADB lighting, phone-as-a-key | Redundant 100/1000BASE-T1 Ethernet backbone with TSN and SOME/IP; CAN FD and LIN behind zones | Feature scalability, safety isolation between mixed-criticality workloads, thermal/power budget for HPC |
| `VAR-CVAN-001` | Commercial van | Domain-centralized with central gateway, serviceability-first segregation, optional single zone node | ICE, hybrid or electric, commercial fleet duty, high payload and uptime | Robust latch/ajar sensing, simplified rear climate, fleet diagnostics, load-mode power management | Body CAN FD plus legacy CAN and LIN branches; diagnostic Ethernet link to central gateway | Serviceability, field-replaceable small ECUs, uptime, cold-crank and low-voltage resilience |

**Evidence note:** the domain-centralized pattern has a public training-document anchor in the VW ID.4 electrical and communication systems (ICAS1 / ICAS3 with Ethernet and CAN FD, [NHTSA SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf)) **(vendor)**; the five-HCP domain-oriented pattern is described by [Audi E3 1.2](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) **(vendor)**; the central-HPC + zonal-harness pattern is described for BMW Neue Klasse in [BMW press material](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) **(vendor)**. These anchors illustrate patterns and are not mapped to the fictional IDs above as OEM claims. Companion variant profiles are in [variants/README.md](variants/README.md) and [variant-requirements.md](variant-requirements.md).

## 2. Platform and Architecture Differences

| Dimension | `VAR-CEV-001` *(illustrative)* | `VAR-PSUV-001` *(illustrative)* | `VAR-CVAN-001` *(illustrative)* | Basis / standard anchor |
|---|---|---|---|---|
| Compute placement | Central HPC for vehicle state and OTA plus front/rear zone gateways; BCM retains body logic | Central ADAS/cockpit HPCs plus zonal controllers and domain controllers | BCM plus distributed small ECUs and a central gateway for service access | [Domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md); [Bosch E/E architecture](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) |
| Gateway role | Zone controllers terminate CAN FD/LIN segments toward Ethernet; BCM coordinates body LIN masters | Zone controllers act as CAN/LIN-to-Ethernet gateways with partial networking and OTA relay | Central gateway isolates service/telematics port from body bus; BCM stays body feature owner | [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md); [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) |
| Software platform | Classic AUTOSAR in BCM and door/seat modules; small LIN slave firmware | Classic AUTOSAR in zone/safety nodes; Adaptive AUTOSAR and hypervisor on HPCs | Classic AUTOSAR or AUTOSAR-less small RTOS in field-serviceable nodes | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/); [Classic vs Adaptive](../03-platform/middleware/classic-vs-adaptive.md) |
| Bus mix | 100BASE-T1 / 1000BASE-T1 Ethernet to central HPC, CAN FD body backbone, LIN sub-buses, private LIN | Redundant Automotive Ethernet with TSN and SOME/IP, CAN FD and LIN at the zone rim, sensor links to ADAS HPC | CAN FD and legacy CAN, LIN for panel and sensor nodes, diagnostic Ethernet link to central gateway | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html); [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf); [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) |
| Safety isolation | Physical ECU separation; E2E on CAN FD and LIN | Freedom-from-interference argument in HPC hypervisor and zone safety island *(assumption)* | Physical segregation of safety-relevant body loops from fleet/aftermarket ports *(assumption)* | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [Central HPC](../01-vehicle-ee-architecture/central-hpc.md) |
| Security boundary | Gateway plus authenticated fob ranging and secure diagnostics | Segment firewalls between Ethernet zones, secure boot and signed OTA on HPCs | Strong service-port authentication and tamper-evident fleet log *(assumption)* | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) |
| Power-mode behavior | Body sleep/wake coordinated by BCM with LIN go-to-sleep | TC10 Ethernet sleep plus partial networking; wake aggregation in zones | Deep sleep with fast wake for door/latch events; low-voltage crank survival | [Power modes](../01-vehicle-ee-architecture/power-modes.md); [OPEN Alliance TC10](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) |
| Update strategy | ECU-by-ECU OTA with rollback through gateway | Staged HPC and zone updates coordinated with power/rollback gates | Conservative service-tool and OTA mix with fleet campaign control *(assumption)* | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) |

## 3. Family Architecture Comparison Diagram

**Figure - Architecture comparison for the three illustrative families.** The same body functions are placed on different compute and network partitions; the canonical requirement IDs stay invariant across the variants while the allocation and safety argument change.

```mermaid
flowchart LR
    subgraph CEV["VAR-CEV-001 - Compact EV - entry zonal"]
        CEV_ZCU["ECU-ZONE-ZCU - front and rear zone gateways"]
        CEV_BCM["ECU-BODY-BCM - body logic master"]
        CEV_DDM["ECU-BODY-DDM - door and window"]
        CEV_SMALL["Small ECUs - ECU-BODY-HLD ECU-BODY-RLS ECU-BODY-HVAC ECU-BODY-LWD"]
        CEV_CAN["CAN FD body backbone and LIN sub-buses"]
        CEV_ETH["Ethernet backbone"]
        CEV_HPC["Central HPC - vehicle state and OTA"]
        CEV_VCU["ECU-PTW-VCU - powertrain"]
        CEV_SMALL --> CEV_BCM
        CEV_DDM --> CEV_ZCU
        CEV_BCM --> CEV_ZCU
        CEV_ZCU --> CEV_CAN
        CEV_ZCU --> CEV_ETH
        CEV_ETH --> CEV_HPC
        CEV_ZCU --> CEV_VCU
    end
    subgraph PSUV["VAR-PSUV-001 - Premium SUV - zonal plus HPC"]
        PSUV_ZCU["ECU-ZONE-ZCU - zonal I/O and gateway"]
        PSUV_SMALL["Small ECUs - ECU-BODY-HLD ECU-BODY-HVAC ECU-BODY-RLS ECU-BODY-LWD"]
        PSUV_ETH["Automotive Ethernet backbone"]
        PSUV_HPC["HPC - ECU-ADAS-DC and ECU-IVI-CDC"]
        PSUV_BCM["ECU-BODY-BCM - body feature owner"]
        PSUV_SMALL --> PSUV_ZCU
        PSUV_BCM --> PSUV_ZCU
        PSUV_ZCU --> PSUV_ETH
        PSUV_ETH --> PSUV_HPC
    end
    subgraph CVAN["VAR-CVAN-001 - Commercial van - domain-centralized"]
        CVAN_BCM["ECU-BODY-BCM - body feature owner"]
        CVAN_SMALL["Small ECUs - ECU-BODY-HLD ECU-BODY-HVAC ECU-BODY-RLS ECU-BODY-LWD"]
        CVAN_CAN["CAN FD and legacy CAN branches plus LIN"]
        CVAN_GW["Central gateway - service port isolation"]
        CVAN_SMALL --> CVAN_CAN
        CVAN_BCM --> CVAN_CAN
        CVAN_CAN --> CVAN_GW
    end
    CEV_HPC --> SHARED["Shared canonical IDs - REQ-BODY and SCN-BODY"]
    PSUV_HPC --> SHARED
    CVAN_GW --> SHARED
```

## 4. Sourced Anchors Versus Illustrative Configuration

| Anchor | What is supported by the public source | What remains *(illustrative)* in this layer |
|---|---|---|
| [VW ID.4 SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) **(vendor)** | Domain-centralized ICAS1 / ICAS3 controllers with Ethernet and CAN FD | Mapping to `VAR-CEV-001` / `VAR-CVAN-001` bus mix, ECU counts, baud rates, and feature content |
| [Audi E3 1.2 media release](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) **(vendor)** | Five domain-oriented high-performance computers | Mapping to `VAR-PSUV-001` and specific ECU-to-HCP allocation |
| [BMW Neue Klasse press material](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) **(vendor)** | Four "superbrains" combined with a zonal harness and zone controllers | Exact topology, gateway queues, and timing budgets for `VAR-PSUV-001` |
| [Bosch E/E architecture position](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) and [McKinsey analysis](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) **(vendor / analyst)** | Domain, zonal, and central-HPC patterns coexist; body loads are strong candidates for zonal consolidation | All per-variant safety targets, bus loads, and quiescent-current budgets |
| [Infineon/Continental zone-control release](https://www.infineon.com/press-release/2023/infatv202303-080) **(vendor)** | Zone control units aggregate body loads and act as gateways | Which specific loads sit behind each zone in `VAR-PSUV-001` |

## 5. Family-Level Regulatory and Safety Deltas

- **Lighting:** automatic low-beam timing and telltales apply to passenger cars and vans within their UN R48 / UN R149 or FMVSS No. 108 scope; the underlying body requirements `REQ-BODY-EXT-011` and scenarios `SCN-BODY-EXT-012` apply to all three variants, while lamp-drive topology differs ([UN R48 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60), [FMVSS No. 108](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108)) **(normative)**.
- **Window anti-pinch:** the 100 N closing-force limit is a regulatory test target for powered windows in applicable markets; `REQ-BODY-WIN-002` and `SCN-BODY-WIN-002` are retained on `VAR-CEV-001` and `VAR-PSUV-001`, and marked optional for rear-cargo van body styles *(assumption)* pending vehicle classification.
- **Safety allocation:** ASIL values per variant in [variant-matrix.md](variant-matrix.md) are *(illustrative)* and require a family-specific HARA per [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) **(normative)**; SOTIF considerations for rain/light sensing are referenced from [ISO 21448:2022](https://www.iso.org/standard/77490.html) **(normative)**.
- **Cybersecurity and updates:** all three families are in scope for CSMS and SUMS processes under [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) **(normative)**; the trust boundaries differ by topology.

## 6. Open Questions

- Does `VAR-PSUV-001` retain `ECU-BODY-BCM` as the body feature owner in all trims, or does a zone controller absorb BCM feature logic in the highest trim?
- What measured production bus-load and wake-latency data would replace the illustrative segment budgets?
- Which commercial-van body styles require powered window anti-pinch, and which cargo configurations make it not applicable?
- How should variant coding (`REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`) be partitioned between persistent ECU coding and HPC-side configuration services?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Domain-centralized 2024-2026 programs use Ethernet between controllers and CAN FD/LIN at the edge | [VW ID.4 SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf), [Audi E3 1.2 media release](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) | accessed 2026-12-25; OEM training document and OEM press material; vendor claims |
| Zonal plus central-HPC production architecture pairs central compute with zone controllers | [BMW press material PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf), [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-25; OEM relative claims and vendor position paper |
| CAN FD, LIN 2.2A / ISO 17987, and automotive Ethernet are the relevant in-vehicle bus families | [ISO 11898-1:2015](https://www.iso.org/standard/63648.html), [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) | accessed 2026-12-25; normative / consortium specifications |
| Architectural patterns alone do not determine ASIL; a vehicle-specific HARA is required | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) | accessed 2026-12-25; normative; all ASIL values in this layer are illustrative |

## References

1. [VW - The ID.4 Electrical and Communication Systems, SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) - accessed 2026-12-25.
2. [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) - accessed 2026-12-25.
3. [BMW - Neue Klasse superbrains and zonal harness (press material PDF)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
4. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
5. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
6. [Infineon/Continental - Zone control units press release](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
7. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html) - accessed 2026-12-25.
8. [LIN Specification Package Revision 2.2A - LIN Consortium](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25.
9. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN)](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
10. [OPEN Alliance TC10 - Wake-up and Sleep Specification for Automotive Ethernet](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-25.
11. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
12. [ISO 26262-9:2018 - ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) - accessed 2026-12-25.
13. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
14. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
15. [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
16. [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
17. [ISO 24089:2023 - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
18. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
19. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/) - accessed 2026-12-25.
20. [UNECE 1958 Agreement - Regulations 41-60 including UN R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60) - accessed 2026-12-25.
21. [49 CFR 571.108 / FMVSS No. 108 - Lamps, reflective devices, and associated equipment](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108) - accessed 2026-12-25.
