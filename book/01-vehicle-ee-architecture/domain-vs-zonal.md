# Domain, Zonal, and Central-HPC E/E Architectures

**Section:** `book/01-vehicle-ee-architecture/` | **Status:** Draft research baseline, 2026-12-25.  
**Related pages:** [Section index](README.md) - [Central HPC](central-hpc.md) - [Gateways and networks](gateways-and-networks.md) - [Power modes](power-modes.md).

This page compares the three architecture patterns used in current automotive E/E discussions: **domain-based** (functions grouped by system type), **zonal** (I/O and power grouped by physical vehicle location), and **central-HPC** (a small number of powerful vehicle computers, with or without zone controllers). It explains why body, chassis, and powertrain functions map well to zonal consolidation while ADAS and infotainment need high compute, and it summarizes the trade-offs in wiring, latency, software deployment, safety isolation, security, and cost.

## 1. Architecture Archetypes

| Archetype | Grouping principle | Compute placement | Typical production status (2026) |
|---|---|---|---|
| Distributed | One ECU per function or small function cluster | Many small ECUs across the vehicle | Still the largest installed base; older or cost-optimized platforms |
| Domain-based / domain-centralized | By function: body, chassis, powertrain, ADAS, infotainment | A few domain controllers (DCUs), with sub-ECUs on sensor/actuator buses | Mainstream in 2020-2026 launches |
| Cross-domain | Compute shared across two or more domains | Cross-domain controllers or cockpit+ADAS SoCs | Emerging in 2023-2026 |
| Zonal | By physical location: front-left, front-right, rear, roof, etc. | Zone controllers aggregate power and I/O; functions run in central HPCs | Early production programs; forecast to grow |
| Central-HPC | Vehicle-level compute consolidation | One or a few high-performance computers, optionally paired with zone controllers | Cockpit, ADAS, and vehicle compute flagship programs |

Bosch describes the target as a "vehicle-centralized, zone-oriented E/E architecture": a few powerful vehicle computers connected to embedded ECUs, sensors, and actuators via zone ECUs. McKinsey describes fifth-generation architectures with zonal controllers and central compute units. The transition is iterative; Bosch notes that cross-domain vehicle computers are first integrated into existing domain-oriented architectures.

## 2. Comparison Table

| Dimension | Distributed | Domain-based | Zonal | Central-HPC |
|---|---|---|---|---|
| Grouping | Per function | Per function domain | Per physical zone | Per vehicle-level compute role |
| Compute location | Everywhere | Domain controllers by function | Zone ECUs aggregate I/O and power; compute moves central | Central vehicle computer(s) |
| Typical compute | Low-power MCUs per ECU | Mid-to-high MCUs/SoCs per domain (e.g., VW ICAS1/ICAS3, Audi HCP1-5) | Real-time-safe zone MCUs (e.g., Infineon AURIX TC4x class) plus central SoCs | High-end SoCs with GPU/NPU/CPU (e.g., NVIDIA Thor, Qualcomm Snapdragon Ride Flex class) |
| Primary network | CAN/LIN per function group; gateway between groups | CAN FD, LIN, FlexRay in-domain; Ethernet between domain controllers | Legacy LIN/CAN/CAN FD at the zone edge; Ethernet backbone between zones and HPC | Ethernet backbone and switches; legacy buses behind zone controllers or smart actuators |
| Wiring harness | Long, complex, many point-to-point runs | Improved by domain bundling; still many cross-vehicle runs | Reduced by local aggregation at the vehicle rim | Similar to zonal when paired with zones; fewer nodes overall |
| Software deployment | Per-ECU; update complexity scales with ECU count | Per-domain controller; some cross-domain coupling | Centralized software in HPC, hardware abstracted by zones; OTA simplified | Most centralized software deployment, but highest per-node update and validation complexity |
| End-to-end latency | Low for local loops; gateway hops between domains | Gateway hops between domain controllers | Extra zone hops; delay grows with zone count in simulations | Low internal latency; Ethernet/TSN scheduling matters for sensor-to-actuator paths |
| Safety isolation | Physical separation by ECU | Physical separation between domain ECUs | Mixed ASIL traffic passes through zone controllers; isolation must be designed | Mixed-criticality consolidation requires hypervisor, safety island, and freedom-from-interference evidence |
| Cybersecurity | Many small attack surfaces; per-ECU hardening | Domain gateways and central gateway enforce rules | Zone controllers add gateway and firewall roles | Fewer external nodes, but higher-value targets; strong isolation and secure boot needed |
| Cost / scalability | Low per ECU, high total integration cost | Reusable per domain; platform scaling limited by domain boundaries | Harness and ECU savings possible, but extra zone ECUs may not pay off in budget vehicles | High silicon cost and thermal design effort; scales across vehicle lines |
| Examples (public) | Legacy platforms, many body sub-ECUs | VW ID.4 (ICAS1, ICAS3), Audi E3 1.2 (five HCPs) | BMW Neue Klasse (four superbrains plus zone controllers, zonal harness) | NVIDIA DRIVE Thor, Qualcomm Snapdragon Ride Flex, Continental HPC + ZCU platform |

## 3. Zonal Versus Domain Architecture Comparison

**Figure - Zonal versus domain architecture comparison.** The domain view groups controllers by function and bridges them through a central gateway. The zonal view places zone controllers at the vehicle rim; they collect local sensor/actuator I/O and power and forward data over an Ethernet backbone to central compute.

```mermaid
flowchart TB
    subgraph DOMAIN["Domain-based architecture - grouped by function"]
        D_CGW["Central gateway"]
        D_PT["Powertrain domain ECU"] --> D_CGW
        D_CH["Chassis domain ECU"] --> D_CGW
        D_BODY["Body domain ECU"] --> D_CGW
        D_ADAS["ADAS domain ECU"] --> D_CGW
        D_IVI["Infotainment domain ECU"] --> D_CGW
        D_CGW --> D_BUS["CAN, CAN FD, LIN sub-buses"]
    end
    subgraph ZONAL["Zonal architecture - grouped by physical location"]
        Z_IO["Sensors and actuators at the vehicle rim"]
        Z_FL["Front-left zone ECU"]
        Z_FR["Front-right zone ECU"]
        Z_RR["Rear zone ECU"]
        Z_ETH["Ethernet backbone and switches"]
        Z_HPC["Central HPC - ADAS, cockpit, vehicle compute"]
        Z_IO --> Z_FL
        Z_IO --> Z_FR
        Z_IO --> Z_RR
        Z_FL --> Z_ETH
        Z_FR --> Z_ETH
        Z_RR --> Z_ETH
        Z_ETH --> Z_HPC
    end
```

In the domain view, an ECU is selected by what it controls. In the zonal view, a zone controller is selected by where it sits; it bundles lower-speed communication channels and power distribution and connects them to a larger central backbone. Bosch notes that zone controllers can also be "largely independent geometrically oriented extended body domain controllers", so the boundary between "zone" and "body domain controller" is pragmatic rather than pure.

## 4. Which Functions Fit Which Model

| Domain | Data and I/O profile | Fit for zonal consolidation | Preferred compute location | Evidence |
|---|---|---|---|---|
| Body | Many low-speed loads and switches around the rim; LIN and CAN; low bandwidth per node | High: combines many small ECUs into zone controllers | Zone ECU for I/O and power switching; optional central services for cross-domain features | Bosch whitepaper (body-related applications combine many small ECUs); McKinsey |
| Chassis | Safety-critical sensors and actuators (braking, steering, suspension); deterministic loops; high ASIL | High for I/O aggregation, but ASIL isolation and latency must be argued | Zone controller for I/O and power; safety-rated compute in zone or central safety island/domain ECU | McKinsey; Bandur et al. (ISO 26262 ASIL propagation into ZCUs) |
| Powertrain | Real-time torque, inverter, battery, thermal control; deterministic buses | High for consolidation in zones near actuators | Zone/domain real-time MCU; central coordination where needed | McKinsey |
| ADAS/AD | High-bandwidth cameras, radar, lidar; GPU/NPU inference; sensor fusion | Low for heavy compute; zone can multiplex but sensor preprocessing in the zone shows no clear advantage | Central or dedicated ADAS HPC; sensors may connect directly or via multiplexing zones | McKinsey; Bosch whitepaper |
| Infotainment / cockpit | High compute, graphics, displays, audio, app OS | Low; needs GPU/CPU and large memory | Central or dedicated cockpit HPC, optionally shared with ADAS on one SoC | McKinsey; NVIDIA DRIVE Thor; Qualcomm Snapdragon Ride Flex |
| Connectivity | Cellular/V2X, backend, OTA master; external attack surface | Usually kept separate | Dedicated connectivity unit or an HPC partition with strict isolation | McKinsey (separate unit due to cybersecurity and OTA role) |

McKinsey states directly that "the body, the powertrain, and the chassis are most suitable for zonal controllers", while "ADAS/AD and infotainment domains ... require significantly more compute power than zonal controllers can provide" and are likely implemented through a central or dedicated domain compute unit. Connectivity also demands a separate unit, mainly because of cybersecurity requirements and its OTA role.

## 5. Trade-Offs in Detail

### 5.1 Wiring Harness

Zonal architectures shorten the harness because zone controllers sit near the loads, so wires can be shorter, thinner, and lighter; power distribution can also be localized (for example with electronic fuses). Published claims vary widely by vehicle, scope, and baseline:

| Claim | Value | Type | Source |
|---|---|---|---|
| BMW Neue Klasse zonal harness versus previous generation | 600 m fewer cables; 30 percent lighter | Vendor claim | BMW press release, 2025 |
| Bosch zone-oriented versus domain-oriented harness weight | 15-20 percent reduction | Vendor claim reported by an IEEE journal article | Bandur et al., IEEE Transactions on Vehicular Technology, 2021 |
| Simulation of a mid-size vehicle with 36 ECUs | Approximately 24.6 percent reduction in harness length and weight (ZIA versus DIA) | Simulation result | Sensors 2023, PMC9863377 |
| Domain-oriented architectures can carry up to 5 km of wiring | Up to 5 km (estimate attributed to Microchip) | Trade-press estimate | Automotive World, 2021 |
| Wiring harness share of E/E architecture budget | Often about 20 percent | Analyst estimate | McKinsey, 2023 |

These numbers are not directly comparable: baselines differ, some are marketing targets, and one is a simulation. Bosch also cautions that in the cost-optimized budget segment with smaller feature sets, additional zone ECUs for harness simplification "may ultimately not pay off", and that zone ECU scaling is limited by pin count and heat dissipation (especially for power electronics). BMW's weight claim depends on smart eFuses and thinner cables, not on topology alone.

### 5.2 Latency and Determinism

Zonal topologies add hops between a sensor or actuator and the compute that uses it. Simulation studies show the direction of the effect but disagree on magnitude and even sign depending on assumptions:

- One 2024 OMNeT++ simulation found that as the number of zones increased from 2/4/6 to 8/10, average end-to-end delay for the highest-priority command-and-control traffic rose from 23.14 us to 40.74 us (about 76 percent), while total harness length and weight decreased. LiDAR traffic delay was largely unchanged.
- A 2023 OMNeT++ simulation of an autonomous-driving network with 36 ECUs reported that the zone-based architecture reduced end-to-end delay by about 36.7 percent and harness length/weight by about 24.6 percent versus the domain-based architecture it modeled.

Both are simulations, not production measurements. McKinsey notes that latency in safety-critical applications is a potential challenge in zonal designs and that routing and switching are often offloaded to dedicated hardware to obtain deterministic latency. For functions with hard deadlines, the architecture must budget switch hops, Ethernet shapers (TSN), protocol translation, and gateway queueing; see [gateways-and-networks.md](gateways-and-networks.md).

### 5.3 Software Deployment and OTA

- **Fewer targets:** Consolidation reduces the number of ECUs and software images that must be updated and validated. McKinsey lists secure OTA facilitation and rollback as a primary benefit of zonal consolidation, alongside hardware/software decoupling.
- **Decoupling:** Software can be developed against vehicle APIs rather than individual ECU hardware, which supports faster re-engineering and supplier independence (McKinsey; Bosch).
- **New concentration risk:** A central HPC concentrates many functions and update dependencies into one node. Regulatory requirements do not disappear: UNECE R156 requires a Software Update Management System, protection of update authenticity and integrity, restoration or safe state on failure, and sufficient power to complete an update including recovery. AUTOSAR Adaptive Platform's Update and Configuration Management (UCM) provides package handling, validation, and rollback, but OEMs still own the definition of an updatable vehicle state.
- **Zone controllers as update gateways:** Bosch notes that zone ECUs can take on in-vehicle diagnostic gateway functions, but this must be reconciled with a central telemetry and update master at the central compute layer.

### 5.4 Safety Isolation

ISO 26262 requires freedom from interference between functions of different ASILs when they share hardware. In a distributed architecture, physical separation is the default argument. In a zonal or central architecture, that separation disappears:

- **ASIL propagation into zone controllers:** Bandur et al. explain that if a high-ASIL sensor is connected to a zone controller instead of directly to the central server, the zone controller must accommodate the highest ASIL among its attached functions, increasing development cost. Their example contrasts this with connecting high-bandwidth, high-ASIL sensors directly to the server.
- **Mixed-criticality consolidation:** When ECUs are merged onto one powerful ECU, functions must either both be developed to the highest ASIL or a mechanism developed to that ASIL must guarantee freedom from interference (Bandur et al., summarizing ISO 26262). This is the role of hypervisors, memory protection, IOMMU/SMMU, and safety islands described in [central-hpc.md](central-hpc.md).
- **No universal answer:** An IEEE VTC 2021 paper models domain versus zone topology and physical separation versus hypervisor virtualization using cost, failure probability, functional/communication load, and cable length; it shows the trade-offs are system-specific rather than declaring one isolation strategy best.

### 5.5 Cybersecurity

Consolidation reduces the number of externally reachable nodes and can centralize monitoring, but it also concentrates valuable functions. ITU-T X.1381 describes in-vehicle network segmentation through gateways, firewalls, and VLANs, and warns that CAN is broadcast by nature, so traffic separation between safety and infotainment/comfort depends on gateway policy enforcement. McKinsey's analysis recommends a separate connectivity unit because of cybersecurity requirements and its OTA role. UNECE R155 requires a certified Cyber Security Management System covering development, production, and post-production phases; ISO/SAE 21434 defines the engineering process.

### 5.6 Cost and Scalability

- **Vendor claims:** Bosch states that modern E/E architectures enable "up to 20 percent fewer embedded control units" and "up to 10 percent lower costs through material and hardware savings".
- **Analyst estimates:** McKinsey estimates average selling prices for zone controllers in the USD 50-70 range and forecasts roughly 18 percent of global vehicles with zonal architecture in 2030 (48 percent domain-based, 34 percent distributed).
- **Caveats:** Zone controllers add ECU cost, power switches, and cooling constraints. Bosch warns that budget vehicles with fewer features may not amortize extra zone controllers, and that high-performance zone ECUs need costlier cooling. Total cost of ownership depends on harness savings, ECU count reduction, software reuse, and production automation.

## 6. Decision Guidance (Engineering Heuristic, Assumption)

The following questions help select an architecture. They are engineering guidance, not a normative standard:

1. **Where are the loads?** If most functions are many small, low-bandwidth loads spread around the body (lighting, doors, seats, closures), zonal consolidation has a strong case.
2. **What is the compute profile?** If the domain needs GPU/NPU inference or a rich OS (ADAS, cockpit), keep that compute central or in a dedicated high-performance controller; a zone controller is an I/O and power aggregator, not an inference engine.
3. **What are the ASIL and latency budgets?** If high-ASIL sensors must feed a central computer, compare direct connections, zone multiplexing with a capable safety-rated zone MCU, and centralized safety islands.
4. **What is the vehicle volume and feature set?** Reusable zone controllers need scale; low-feature budget vehicles may keep a simpler domain or distributed layout.
5. **How will software be updated?** Prefer architectures that reduce update targets and support A/B or rollback, while defining which controller is the update master.
6. **How will the vehicle sleep?** Zonal power distribution changes quiescent-current and wake paths; see [power-modes.md](power-modes.md).

## 7. Body-Domain Relevance

Body functions are the clearest near-term win for zonal consolidation. They consist of many small ECUs, switches, lamps, motors, and LIN slaves distributed around the vehicle rim with low per-node bandwidth. Bosch notes that zone ECUs can consolidate many small body ECUs; McKinsey classifies body with powertrain and chassis as most suitable for zonal controllers. Production evidence: BMW's Neue Klasse zonal harness divides wiring into front, body, rear, and roof zones, and uses Smart eFuses for selective power distribution. At the same time, body-related cross-domain services (access, climate, comfort) remain candidates for central HPC software, as in BMW's fourth "superbrain" for basic functions such as vehicle access, climate, and comfort, and Audi's HCP4 for comfort functions such as light control, air conditioning, and seat adjustment.

## 8. Open Questions

- What measured latency do production zonal vehicles exhibit for safety-relevant signal paths, and how does it compare with simulation predictions?
- How do OEMs allocate ASILs and develop zone controllers that attach QM body loads and ASIL-rated sensors to the same device?
- How much of the BMW 30 percent harness weight saving is attributable to zoning versus smart eFuses and thinner conductors?
- Will "zone controllers" converge with body controllers (Bosch's "extended body domain controller") or remain general-purpose gateway/power nodes?
- How are mixed-criticality HPCs partitioned across lifecycle updates when Linux/Android and safety RTOS guests share one SoC?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Vehicle-centralized, zone-oriented architecture uses a few vehicle computers connected via zone ECUs; shorter harness and fewer ECUs are the main drivers | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-25; vendor; claims of up to 20 percent fewer ECUs and up to 10 percent lower cost are Bosch projections |
| Body, powertrain, and chassis fit zonal controllers; ADAS/AD and infotainment need central or dedicated compute; connectivity stays separate | [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-25; analyst article with estimates (2030 share, USD 50-70 zone controller price) |
| Zone ECU use is limited by pin count and heat dissipation; budget vehicles may not amortize extra zone ECUs; ADAS sensor preprocessing in the zone shows no clear advantage | [Bosch zonal E/E whitepaper (PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | accessed 2026-12-25; vendor whitepaper |
| Zonal wiring cuts 600 m of cable and 30 percent harness weight versus the previous BMW generation, using four zones and Smart eFuses | [BMW press release (PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; vendor claim, not independently measured; relative to prior generation |
| Audi E3 1.2 uses five HCPs allocated by domain (drive/suspension, ADAS, infotainment, comfort, networking) and Gigabit Ethernet; it is domain-centralized, not zonal | [Audi E3 1.2 media release](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) | accessed 2026-12-25; OEM vendor release; CARIAD glossary states E3 1.2 is a domain architecture and zonal is the next basis |
| VW ID.4 central computers ICAS1 (J533) and ICAS3 (J794) consolidate gateway, body, infotainment, and diagnostic partitions over 100 Mbit/s and 1 Gbit/s Ethernet and CAN FD | [VW ID.4 SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) | accessed 2026-12-25; OEM training document; shows domain-centralized production practice |
| Bosch reported 15-20 percent harness weight reduction for zone versus domain architecture; attaching a high-ASIL sensor to a ZCU can force the ZCU to the highest attached ASIL | [Bandur et al., Making the Case for Centralized Automotive E/E Architectures, IEEE TVT](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) | accessed 2026-12-25; peer-reviewed article; summarizes ISO 26262 freedom-from-interference obligations |
| Simulation: increasing zones from 2/4/6 to 8/10 raised priority command-and-control E2E delay from 23.14 us to 40.74 us while harness length/weight decreased | [Sensors 2024, Analysis of E2E Delay and Wiring Harness in In-Vehicle Network with Zonal Architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC11125951/) | accessed 2026-12-25; OMNeT++ simulation and asymptotic analysis, not vehicle measurement |
| Simulation: zone-based architecture reduced harness length/weight by about 24.6 percent and E2E delay by about 36.7 percent versus domain-based for a 36-ECU autonomous-driving model | [Sensors 2023, Performance Evaluation of Zone-Based In-Vehicle Network Architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC9863377/) | accessed 2026-12-25; simulation result; differs in direction from the 2024 study, showing sensitivity to topology and traffic assumptions |
| Mixed-criticality consolidation requires either developing both functions to the highest ASIL or an ASIL-rated freedom-from-interference mechanism; physical separation versus virtualization trade-offs are system-specific | [IEEE VTC 2021, Isolation of redundant and mixed-critical automotive applications](https://doi.org/10.1109/vtc2021-spring51267.2021.9448672) | accessed 2026-12-25; abstract-level evidence; full quantitative results are paywalled |
| UNECE R156 requires software update authenticity/integrity protection, restoration or safe state on failure, sufficient power, and a certified SUMS | [UNECE R156 regulation PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) | accessed 2026-12-25; normative regulation (7.1.3, 7.2.2.1) |
| Connectivity is often a separate unit for cybersecurity and OTA; routing/switching is offloaded to dedicated hardware for deterministic latency | [McKinsey zonal compute article](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-25; analyst interpretation |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
2. [Bosch - The next step in E/E architectures (whitepaper PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) - accessed 2026-12-25.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
4. [Bandur et al. - Making the Case for Centralized Automotive E/E Architectures (IEEE Transactions on Vehicular Technology, 2021)](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) - accessed 2026-12-25.
5. [Sensors 2024 - Analysis of E2E Delay and Wiring Harness in In-Vehicle Network with Zonal Architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC11125951/) - accessed 2026-12-25.
6. [Sensors 2023 - Performance Evaluation of Zone-Based In-Vehicle Network Architecture for Autonomous Vehicles](https://pmc.ncbi.nlm.nih.gov/articles/PMC9863377/) - accessed 2026-12-25.
7. [IEEE VTC 2021 - Isolation of redundant and mixed-critical automotive applications: effects on the system architecture](https://doi.org/10.1109/vtc2021-spring51267.2021.9448672) - accessed 2026-12-25.
8. [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) - accessed 2026-12-25.
9. [CARIAD - Book of Tech Words (E3 1.2 and zonal architecture)](https://cariad.technology/de/en/company/tech-glossary.html) - accessed 2026-12-25.
10. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
11. [Volkswagen - The ID.4 Electrical and Communication Systems, SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) - accessed 2026-12-25.
12. [Automotive World - Zonal E/E architectures, the cornerstone of future mobility development](https://www.automotiveworld.com/analysis/zonal-e-e-architectures-the-cornerstone-of-future-mobility-development/) - accessed 2026-12-25.
13. [Infineon - Continental and Infineon collaborate on zone control units (press release, 2023)](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
14. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
15. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
16. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-25.
17. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
18. [UNECE R156 - Software update and software update management system (PDF)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-25.
19. [NVIDIA - DRIVE AGX Thor Development Platform (PDF)](https://developer.download.nvidia.com/drive/docs/nvidia-drive-agx-thor-platform-for-developers.pdf) - accessed 2026-12-25.
20. [Qualcomm - Snapdragon Ride whitepaper (PDF)](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf) - accessed 2026-12-25.
