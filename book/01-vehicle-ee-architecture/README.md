# Vehicle E/E Architecture

**Section:** `book/01-vehicle-ee-architecture/`  
**Scope:** how a modern vehicle's electrical/electronic (E/E) system is partitioned, networked, powered, and updated before the reader enters the domain chapters.  
**Status:** Draft research baseline, 2026-12-25.

- [Complete vehicle system layout and network layout (172-ID SDV/Zonal)](complete-vehicle-system-layout.md)

## 1. Why This Section Exists

A body-domain requirement such as walk-away locking, an ADAS feature such as automated parking, or a platform concern such as over-the-air (OTA) update safety cannot be engineered in isolation. Each depends on where compute sits in the vehicle, which buses carry the signals, how the network is segmented, and whether the relevant controllers are awake and powered.

This section provides the architectural vocabulary and reality check needed by the domain chapters:

- **Where does compute live?** Distributed ECUs, domain controllers, zonal controllers with central high-performance computers (HPCs), or a mix.
- **How do signals move?** CAN, CAN FD, LIN, FlexRay, Automotive Ethernet, SOME/IP services, and time synchronization.
- **When is a controller awake?** Terminal conventions (KL30/KL15/KL31), sleep and wake sources, quiescent-current budgets, and low-voltage behavior.

The section deliberately explains both domain-based and zonal/central-HPC models rather than treating one as universal. Real production vehicles in 2024-2026 show both: Audi's E3 1.2 uses five domain-oriented high-performance computers, while BMW's Neue Klasse combines four "superbrains" with a zonal harness and zone controllers. Industry analysis expects domain-based, zonal, and distributed architectures to coexist for years (McKinsey estimates roughly 18 percent zonal, 48 percent domain-based, and 34 percent distributed in 2030; that is a forecast estimate, not a measurement).

## 2. Pages in This Section

| Page | Central question | Key concepts |
|---|---|---|
| [domain-vs-zonal.md](domain-vs-zonal.md) | When should functions be grouped by domain, by physical zone, or around central compute? | Comparison table, zonal versus domain Mermaid diagram, body/chassis/powertrain versus ADAS/infotainment mapping, wiring, latency, software deployment, safety isolation |
| [central-hpc.md](central-hpc.md) | What does a central computer do, and how is it built? | Consolidation, mixed-criticality hypervisors, safety islands, vehicle compute examples (Audi E3 1.2, VW ID.4, BMW Neue Klasse, NVIDIA Thor, Qualcomm Ride Flex), thermal, power, OTA |
| [gateways-and-networks.md](gateways-and-networks.md) | How do the buses, backbone, gateways, and services fit together? | CAN/CAN FD/LIN/FlexRay/Ethernet, zonal gateways, routing, segmentation, SOME/IP, gPTP time sync, partial networking, labelled harness-savings claims |
| [power-modes.md](power-modes.md) | How does the vehicle sleep, wake, and survive low voltage? | OFF, STANDBY/SLEEP, ACC, RUN/READY, KL30/KL15/KL31, wake sources, quiescent-current budget, ISO 16750-2 and ISO 7637-2, sleep/wake sequencing, body-domain relevance |

## 3. How the Pages Connect

```mermaid
flowchart TD
    IDX["Section 01 - Vehicle E/E Architecture"] --> DZ["domain-vs-zonal.md<br/>Architecture comparison and trade-offs"]
    IDX --> HPC["central-hpc.md<br/>Central compute, hypervisor, safety island, OTA"]
    IDX --> GW["gateways-and-networks.md<br/>Buses, Ethernet backbone, routing, time sync"]
    IDX --> PM["power-modes.md<br/>Terminals, wake sources, sleep current, low voltage"]
    DZ --> HPC
    DZ --> GW
    GW --> PM
    HPC --> PM
```

- Read [domain-vs-zonal.md](domain-vs-zonal.md) first for the top-level partition decision.
- Read [central-hpc.md](central-hpc.md) and [gateways-and-networks.md](gateways-and-networks.md) next; they describe the compute and communication halves of the same architecture.
- Read [power-modes.md](power-modes.md) with any of the three. Every architectural choice changes who is powered in which vehicle state, and how the vehicle wakes.

## 4. Architecture Evolution in One Paragraph

Industry descriptions converge on a progression: many isolated ECUs, then domain-centralized controllers (body, chassis, powertrain, ADAS, infotainment), then cross-domain and vehicle-centralized architectures with a few powerful vehicle computers connected through zone controllers that aggregate power and I/O near the vehicle's physical rim. Bosch calls the target "vehicle-centralized, zone-oriented E/E architecture". McKinsey describes fifth-generation zonal controllers plus central compute. The transition is iterative: Bosch notes that cross-domain computers are first integrated into existing domain-oriented architectures, and several 2024-2026 production programs are domain-centralized platforms with zonal wiring or zonal plans rather than pure zonal designs.

## 5. Cross-Cutting Questions to Carry into Domain Chapters

1. **Safety:** Which functions are safety-related (ISO 26262 ASIL), and does consolidation preserve freedom from interference between mixed-criticality workloads?
2. **Security:** Which controllers form the external attack surface, and how are segments separated (ISO/SAE 21434, UNECE R155)?
3. **Update:** Can the architecture update software safely, with rollback and sufficient power (UNECE R156, ISO 24089, AUTOSAR UCM)?
4. **Power:** What stays powered while parked, what wakes the vehicle, and what is the quiescent-current contribution of each domain?
5. **Service communication:** Which signals remain periodic CAN/LIN frames, and which become SOME/IP services on Ethernet?
6. **Timing:** Which functions need synchronized time (gPTP) or deterministic Ethernet (TSN), and which tolerate ordinary event traffic?

## 6. Evidence and Notation Conventions

- **Normative** statements refer to a published standard or regulation clause and link to the publisher's page or public specification.
- **Vendor** statements are OEM, Tier-1, semiconductor, or software-vendor claims (press releases, whitepapers, product briefs, service bulletins) and are labelled as such.
- **Assumption** statements are engineering estimates or illustrative numbers; they are marked *(illustrative)* or *(assumption)*.
- Inline Mermaid diagrams are ASCII-only. `->` is used instead of Unicode arrows; `uA` and `us` are used for microamps and microseconds.
- All web sources were accessed 2026-12-25.

## 7. Open Questions

- What is the measured end-to-end latency penalty of adding zone hops in production zonal vehicles, as opposed to simulation results? Public production measurements are scarce.
- How do OEMs allocate ASIL for a zone controller that aggregates both ASIL-rated and QM sensors? The ISO 26262 argument is system-specific and rarely published.
- Which body functions remain on LIN at the vehicle rim in 2030, and which migrate to 10BASE-T1S or private links?
- How are OTA updates coordinated across heterogeneous Classic AUTOSAR, Adaptive AUTOSAR, Linux, and Android guests on one HPC without violating R156 power and rollback requirements?
- What is the real-world quiescent-current cost of an always-connected central HPC and Ethernet backbone compared with today's distributed sleep architecture?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| OEMs are moving from domain-specific E/E architectures toward a few vehicle computers connected via zone ECUs | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-25; vendor position paper |
| Body, powertrain, and chassis are most suitable for zonal controllers; ADAS/AD and infotainment need central or dedicated compute | [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-25; analyst estimate, includes 2030 market-share forecast |
| Production 2024-2026 architectures are mixed: Audi E3 1.2 uses five domain-oriented HCPs; BMW Neue Klasse pairs four superbrains with a zonal harness | [Audi E3 1.2 media release](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925), [BMW press release PDF](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; both are OEM vendor claims; BMW figures are relative to its previous generation |
| Domain-centralized platforms include VW ID.4 ICAS1 and ICAS3 with Ethernet and CAN FD | [VW ID.4 SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) | accessed 2026-12-25; OEM training document hosted by NHTSA |
| Transition is iterative rather than a single clean cut-over | [Bosch zonal E/E whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | accessed 2026-12-25; vendor whitepaper |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
2. [Bosch - The next step in E/E architectures (whitepaper PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) - accessed 2026-12-25.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
4. [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) - accessed 2026-12-25.
5. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
6. [Volkswagen - The ID.4 Electrical and Communication Systems, SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) - accessed 2026-12-25.
7. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
8. [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
9. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
10. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
11. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
12. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
13. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25.
14. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) - accessed 2026-12-25.
