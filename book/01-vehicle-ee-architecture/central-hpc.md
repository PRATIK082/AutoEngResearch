# Central Compute and High-Performance Computers (HPC)

**Section:** `book/01-vehicle-ee-architecture/` | **Status:** Draft research baseline, 2026-12-25.  
**Related pages:** [Section index](README.md) - [Domain vs zonal](domain-vs-zonal.md) - [Gateways and networks](gateways-and-networks.md) - [Power modes](power-modes.md).

A central high-performance computer (HPC) - also called a vehicle computer, vehicle server, or superbrain - consolidates functions that were previously spread across many ECUs onto one or a few powerful nodes. This page covers the HPC's role, consolidation patterns, mixed-criticality hypervisors, safety islands, public vehicle compute examples, and the thermal, power, and OTA consequences that follow from putting more software on fewer, hotter, more connected computers.

## 1. What a Central HPC Does

- **Function consolidation:** combines cockpit, ADAS, body/comfort, gateway, or vehicle-control functions on shared SoC hardware. Bosch describes a few powerful vehicle computers replacing "a great many individual control units". Volkswagen's ID.4 training describes ICAS modules as central computers/servers that bring together basic services and vehicle functions so computing tasks can be centralized.
- **Hardware/software decoupling:** functions are allocated to computers by capability and safety level rather than being tied to one ECU; software can be updated independently of many small controllers (Audi E3 1.2; McKinsey).
- **Data and network hub:** HPCs terminate high-speed Ethernet, host service-oriented middleware, aggregate sensor data, and act as the vehicle's update and diagnostics master.
- **Mixed-criticality host:** a single HPC may run QM infotainment software next to ASIL-rated driving or cluster functions, which makes isolation architecture a first-order design concern.

| Consolidation pattern | Description | Public example |
|---|---|---|
| Domain-centralized | One high-performance controller per domain (or per major function group) | Audi E3 1.2 with five HCPs; VW ID.4 ICAS1/ICAS3 |
| Cross-domain / multi-domain SoC | One SoC hosts cockpit and ADAS (or other domains) as isolated virtual machines | Qualcomm Snapdragon Ride Flex; NVIDIA DRIVE Thor positioning |
| Vehicle-centralized with zones | A few central computers plus zone controllers that aggregate I/O and power | Bosch target architecture; Continental HPC + ZCU platform; BMW Neue Klasse |

## 2. Public Vehicle Compute Examples

| Program / platform | Compute element(s) | Scope | Notable facts | Source |
|---|---|---|---|---|
| VW ID.4 (MEB, E3 1.1) | ICAS1 (J533) and ICAS3 (J794) | ICAS1: gateway, diagnostics, body/comfort/vehicle functions; ICAS3: infotainment and cockpit | ICAS1 has a processor split into four diagnostic partitions, seven LIN interfaces, multiple CAN/CAN FD buses, and an Ethernet switch; ICAS3 has two partitions and an Ethernet bridge; 100 Mbit/s and 1 Gbit/s Ethernet links | VW ID.4 SSP 871213 (NHTSA) |
| Audi Q6 e-tron / PPE (E3 1.2) | Five HCPs (HCP1-HCP5) | HCP1 drive and suspension plus longitudinal/lateral dynamics; HCP2 driver assistance; HCP3 infotainment; HCP4 comfort (light, air conditioning, seat adjustment); HCP5 internal networking and external connectivity | Gigabit Ethernet; designed for OTA; developed with CARIAD; domain-oriented allocation | Audi media release, 2024 |
| BMW Neue Klasse | Four "superbrains" | Infotainment; automated driving; driving dynamics; basic functions such as vehicle access, climate, and comfort | More than 20x the compute of the previous generation (vendor claim); paired with zone controllers and a zonal harness divided into front, body, rear, and roof zones | BMW press release, 2025 |
| Continental / Infineon ZCU platform | HPCs plus zone control units based on Infineon AURIX TC4x | Server level (HPC), zone level (ZCU), base level (sensors and actuators) | Continental states it delivered an HPC for VW ID.3 and ID.4; ZCUs bundle local control, data, and communication and connect to HPCs via secured Ethernet | Infineon press release, 2023 |
| NVIDIA DRIVE AGX Thor (developer platform) | Thor-X SoC with Blackwell GPU and Arm Neoverse V3AE CPU, plus a Renesas U2A16 safety MCU | Automated driving and robotics, generative AI; positioned for central compute | Up to 1,000 INT8 TOPS (2,000 FP4 TFLOPS); developer kit system power 350 W; 9-16 V static, 7-32 V transient supply | NVIDIA DRIVE AGX Thor developer platform PDF, 2025 |
| Qualcomm Snapdragon Ride Flex | Single SoC with CPU, GPU, NPU, and integrated ASIL D MCU | Integrates cockpit IVI and ADAS on one SoC; can also act as a secondary path in multi-domain systems | Virtualization and freedom-from-interference features; designed to remove the need for an external safety MCU in some configurations | Qualcomm Snapdragon Ride whitepaper, 2025 |

**Caution on headline performance numbers:** TOPS and TFLOPS figures depend on numerical precision and sparsity. NVIDIA's own materials quote 1,000 INT8 TOPS and 2,000 FP4 TFLOPS for Thor; comparing an FP4 figure with an INT8 figure overstates relative throughput. Developer-kit power (350 W for the AGX Thor kit) is not the same as production ECU power, which varies by OEM configuration and workload.

## 3. Mixed-Criticality Consolidation and Hypervisors

### 3.1 The Isolation Problem

ISO 26262 assigns ASILs to functions (QM, A, B, C, D) and requires freedom from interference (FFI) when software of different criticality shares hardware. In a distributed vehicle, physical separation does most of the work. In an HPC, infotainment (QM), instrument cluster (typically ASIL B), and ADAS or vehicle control (ASIL B to D) can share one SoC. Without isolation, a memory corruption, runaway DMA, or CPU starvation in one guest could delay or corrupt a safety function.

ISO 26262 consolidation options, as summarized by Bandur et al.: develop both functions to the highest ASIL, or use a mechanism developed to the required ASIL that guarantees freedom from interference. A hypervisor is one such mechanism; it is not automatically sufficient without hardware protection, safety software, and a system safety case.

### 3.2 Hypervisor Mechanisms

- **Type-1 (bare-metal) hypervisors** run directly on hardware and statically partition CPUs, memory, interrupts, and devices. A 2025 systematic literature review on mixed-criticality HPC platforms identifies type-1 hypervisors, core pinning, hardware partitioning, and paravirtualization as the main building blocks, with type-1 offering stronger FFI than type-2.
- **Spatial isolation:** MMU/IOMMU/SMMU restrict memory and DMA access per virtual machine.
- **Temporal isolation:** CPU core pinning, static or time-triggered scheduling, watchdogs, and bounded interrupt latency.
- **Device and communication isolation:** device assignment or passthrough, controlled inter-VM communication, and bandwidth limits on shared memory and interconnects.

| Product / project | Claimed scope | Evidence type |
|---|---|---|
| QNX Hypervisor for Safety 8.0 | Pre-certified to ISO 26262 ASIL D, IEC 61508 SIL 3, IEC 62304 Class C; runs Android, Linux, and QNX guests on one SoC with memory, CPU, interrupt, and device isolation; SMMU manager confines DMA; ARMv8/v9 EL2 host support | Vendor product brief |
| OpenSynergy COQOS Hypervisor SDK | Low-complexity embedded hypervisor for mixed-criticality convergence (QM, ASIL A/B); guests include Linux, Android, AUTOSAR, and other OSes; typical use is a safe cockpit controller running cluster and infotainment on one processor | Vendor case study (Arm) |
| Xen Project | Open-source type-1 hypervisor; static partitioning, CPU pinning, device passthrough, dom0less boot; project states the source code is not itself safety certified and certification depends on the complete system and evidence | Project safety page; conference abstract on a safety monitor alongside Linux up to ASIL B (2025) |

### 3.3 HPC Mixed-Criticality Diagram

```mermaid
flowchart LR
    subgraph SOC["Central HPC SoC - mixed criticality"]
        HV["Type-1 hypervisor - spatial and temporal isolation"]
        VM_IVI["IVI VM - Linux or Android - QM"]
        VM_ADAS["ADAS VM - QNX or Adaptive AUTOSAR - high ASIL"]
        VM_SAFE["Safety VM - Classic AUTOSAR or RTOS"]
        SI["Safety island MCU - lockstep - ASIL D"]
        HV --> VM_IVI
        HV --> VM_ADAS
        HV --> VM_SAFE
        VM_ADAS --> SI
        VM_SAFE --> SI
    end
    SOC <--> SW["Ethernet switch"]
    SW <--> ZCU["Zonal controllers and gateways"]
    ZCU <--> IO["LIN, CAN FD, 10BASE-T1S sensors and actuators"]
    SI --> OUT["Fail-safe control outputs"]
```

## 4. Safety Island

A **safety island** is an independent real-time subsystem - usually a lockstep safety MCU or a dedicated safety channel - that monitors the high-performance SoC and retains authority over safety-critical outputs when the main processor, its software, or its power/clock supply misbehaves. Typical duties include power and reset supervision, watchdog and heartbeat monitoring of the application SoC, check/arbitration of actuator commands, and execution of a safe state.

| Device / platform | Safety island evidence | Source |
|---|---|---|
| Infineon AURIX TC4x | Developed as an ISO 26262 SEooC up to ASIL D; TriCore v1.8 cores up to 500 MHz in lockstep; Safety Management Unit (SMU) handles alarms and safe alarm reactions; PPU rated ASIL D; hardware virtualization supports up to eight VMs per core; SOTA A/B swap | Infineon product page, safety concept training, TC4x overview |
| NXP S32G vehicle network processors | Dual-core lockstep Arm Cortex-M7 real-time cores with ISO 26262 ASIL D; Cortex-A53 clusters with optional cluster lockstep; HSE security engine; positioned as central gateway, domain controller, and safety co-processor for vehicle computers | NXP S32G product page and fact sheet |
| NVIDIA DRIVE AGX Thor developer platform | Pairs the Thor SoC with a Renesas U2A16 safety MCU on the platform | NVIDIA developer platform PDF |
| Qualcomm Snapdragon Ride Flex | Integrated ASIL D MCU on the SoC, allowing elimination of an external MCU in some configurations | Qualcomm whitepaper |

Architectural patterns vary: the safety island can be a companion MCU on the board (AURIX or S32G next to an application SoC), a hardened subsystem inside the SoC, or a separate zone/domain safety controller on the Ethernet backbone. ISO 26262 ASIL decomposition can distribute a safety goal across independent redundant paths, but the decomposition must satisfy the independence requirements of the standard.

## 5. Thermal, Power, and OTA Implications

### 5.1 Thermal and Electrical Load

- **Power draw:** high-end compute is power-hungry. NVIDIA's DRIVE AGX Thor developer kit lists 350 W system power, and 0-35 degC (SKU10) or 0-45 degC (SKU12) operating temperature. That is a **developer kit** figure; production ECUs use OEM-specific power and cooling designs, but it shows the order of magnitude compared with a few-watt body ECU.
- **Thermal density:** Bosch notes that zone ECU scaling is limited by pin count and heat dissipation, and that higher-performance zone ECUs require more comprehensive and costly cooling while centralization toward actively cooled central computers is generally more favorable.
- **Voltage environment:** the AGX Thor in-vehicle developer kit accepts 9-16 V static and 7-32 V transient supply. Production ECUs must meet the OEM's ISO 16750-2 supply profile and ISO 7637-2 transient requirements; see [power-modes.md](power-modes.md).
- **Efficiency:** every watt consumed by an HPC comes from the battery. McKinsey and Bosch both list reduced ECU count and energy efficiency as benefits of consolidation, but an HPC left awake while parked can dominate the quiescent budget. BMW's Neue Klasse press release explicitly links zonal power distribution and selective smart eFuse shutdown to an approximately 20 percent energy-efficiency improvement and to dedicated power modes including driving, parking, charging, and updating.

### 5.2 Power Modes for an HPC

Central HPCs are normally off or in a deep low-power state when the vehicle is parked, with wake-capable circuits (CAN/LIN transceivers, Ethernet PHY, system basis chip, or a small always-on controller) watching for local and network wake events. Some functions - remote wake, scheduled charging, preconditioning, telematics, and OTA - require the HPC or a subset of it to wake while the vehicle is parked. Design consequences:

- Keep wake logic outside the main SoC so the vehicle can wake if the HPC is unpowered.
- Partition power domains so that IVI, ADAS, and safety guests can be powered or reset independently where needed.
- Budget the parked energy cost of periodic wake-ups and OTA sessions.
- Coordinate shutdown with network management so the HPC does not keep the Ethernet or CAN network awake after its work is done.

### 5.3 OTA Implications

Regulatory and platform requirements shape HPC update design:

| Topic | Requirement or mechanism | Source |
|---|---|---|
| Software update management | UNECE R156 requires a certified Software Update Management System (SUMS certificate valid for a maximum of three years) covering the update process across development, production, and post-production | UNECE R156 |
| Authenticity and integrity | Software updates must be protected against manipulation and invalid updates | UNECE R156 7.1.3, 7.2.1.1 |
| Rollback / safe state | The vehicle must be able to restore the previous version after a failed or interrupted update, or be placed in a safe state | UNECE R156 7.2.2.1.1 |
| Power sufficiency | Updates may only execute when the vehicle has enough power to complete the update, including recovery or moving to a safe state | UNECE R156 7.2.2.1.2 |
| Safe execution | Updates that could affect safety must run only in a state where that is safe; the user must be informed before execution | UNECE R156 7.2.2.1.3, 7.2.2.2 |
| Engineering guidance | ISO 24089:2023 specifies software update engineering requirements and recommendations at organizational and project level | ISO 24089 |
| Adaptive platform UCM | AUTOSAR Adaptive Platform Update and Configuration Management reports versions, receives and buffers packages, checks resources, performs install/update/remove, validates outcomes, and provides rollback; exposes service interfaces via ara::com | AUTOSAR AP UCM specification R25-11 |
| Update session | UCM requests an update session through State Management; the OEM defines the updatable state and which applications must stop | AUTOSAR AP UCM and State Management specifications |
| Security caveat | The UCM specification states UCM does not enforce authentication/access control itself and assumes the platform protects integrity of exchanged parameters | AUTOSAR AP UCM specification R25-11 |
| MCU over-the-air updates | Infineon AURIX TC4x supports SOTA with extended A/B swap functionality | Infineon AURIX TC4x documentation |

A typical central update flow is shown below. It is an **illustrative sequence** consistent with AUTOSAR UCM and R156; actual OEM implementations vary.

```mermaid
sequenceDiagram
    participant BE as OEM backend
    participant CON as Connectivity unit
    participant HPC as Central HPC UCM
    participant SM as State Management
    participant ZCU as Zonal controller
    BE->>CON: Signed software package
    CON->>HPC: Transfer package over Ethernet
    HPC->>HPC: Verify authenticity and check resources
    HPC->>SM: Request update session
    SM-->>HPC: Updatable state accepted
    HPC->>HPC: Install to inactive partition
    HPC->>SM: Activate new software cluster
    HPC->>ZCU: Distribute sub-ECU update if required
    HPC->>BE: Report result and history
    Note over HPC,ZCU: Rollback to previous version on failed activation
```

## 6. Body-Domain Relevance

Body functions are split across the architecture rather than all moving to the HPC:

- **Real-time I/O and power stay local.** Lamps, door modules, windows, seats, and wipers need deterministic local control and power switching. Zone controllers or body controllers are a better fit than a central SoC, especially for LIN slaves and high-current loads (see [domain-vs-zonal.md](domain-vs-zonal.md)).
- **Cross-domain body services move to the HPC.** BMW allocates vehicle access, climate, and comfort to its fourth superbrain; Audi allocates comfort functions such as light control, air conditioning, and seat adjustment to HCP4. These are often QM or low-ASIL functions and run alongside higher-criticality guests, so hypervisor and safety-island isolation matter.
- **Availability when the HPC is asleep or failed.** Entry, welcome lighting, hazard, and alarm functions must still work when the HPC is off. Zone or body controllers need autonomous local behavior and wake authority.
- **OTA and power coupling.** Body controllers often own power distribution and wake logic, so an HPC update depends on the body/power layer to keep the right rails alive and to enforce the updatable state (see [power-modes.md](power-modes.md)).

## 7. Open Questions

- What is the production power consumption and cooling method of current flagship HPCs (as opposed to developer kits)?
- How do OEMs allocate and evidence ASIL decomposition between a main SoC and a companion safety MCU, and how much safety software runs on the main SoC?
- How are cache, memory-bandwidth, and interconnect interference bounded on multi-guest automotive SoCs, and what measurement evidence is published?
- Which functions remain local to zone controllers when the HPC is unavailable, and how are their power and network dependencies verified?
- How will OTA orchestration across Classic AUTOSAR ECUs, zone controllers, and multiple HPCs meet R156 power and rollback requirements in the field?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| A few vehicle computers replace many ECUs and connect to embedded controllers via zone ECUs | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-25; vendor |
| VW ID.4 uses ICAS1 (gateway, body, diagnostics) and ICAS3 (infotainment) with 100 Mbit/s and 1 Gbit/s Ethernet, CAN FD, LIN, and multi-partition processors | [VW ID.4 SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) | accessed 2026-12-25; OEM training document |
| Audi E3 1.2 uses five domain-allocated HCPs and Gigabit Ethernet, designed for OTA | [Audi media release](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) | accessed 2026-12-25; vendor; five HCPs, not a single HPC and not zonal |
| BMW Neue Klasse uses four superbrains for infotainment, automated driving, driving dynamics, and basic functions including access, climate, and comfort | [BMW press release PDF (German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; vendor; ">20x compute" is a vendor claim |
| NVIDIA DRIVE AGX Thor developer kit: 1,000 INT8 TOPS, 2,000 FP4 TFLOPS, 350 W system power, Renesas U2A16 safety MCU, 9-16 V static supply | [NVIDIA DRIVE AGX Thor Developer Platform PDF](https://developer.download.nvidia.com/drive/docs/nvidia-drive-agx-thor-platform-for-developers.pdf) | accessed 2026-12-25; vendor developer-kit figures, not production ECU measurements |
| Snapdragon Ride Flex integrates cockpit IVI and ADAS on one SoC with virtualization, FFI features, and an integrated ASIL D MCU | [Qualcomm Snapdragon Ride whitepaper](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf) | accessed 2026-12-25; vendor whitepaper |
| QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL 3, IEC 62304 Class C and supports mixed-criticality guests with SMMU-managed DMA | [QNX Hypervisor for Safety 8 product brief](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf) | accessed 2026-12-25; vendor product brief |
| Xen source code is not itself safety certified; certification depends on the complete system, integration, evidence, and safety case | [Xen Project - Safety-Critical Systems](https://xenproject.org/technology/safety/) | accessed 2026-12-25; project statement |
| Infineon AURIX TC4x is developed as an ISO 26262 SEooC up to ASIL D with lockstep cores, SMU, hardware virtualization, and SOTA A/B swap | [Infineon AURIX TC4x safety concept training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-safety-concept-v1.0.pdf-training-en.pdf), [Infineon AURIX TC4x product page](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x) | accessed 2026-12-25; vendor documents |
| NXP S32G combines dual-core lockstep Cortex-M7 cores at ASIL D with application cores and network acceleration for gateways, domain controllers, and safety co-processors | [NXP S32G fact sheet](https://www.nxp.com/docs/en/fact-sheet/S32G-VEHICLE-NW-FS.pdf) | accessed 2026-12-25; vendor fact sheet |
| UNECE R156 requires update protection, rollback or safe state, sufficient power, user notification, and a SUMS certificate valid at most three years | [UNECE R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) | accessed 2026-12-25; normative regulation |
| AUTOSAR AP UCM reports versions, checks resources, validates and rolls back updates, and relies on State Management for the updatable state; it does not itself enforce authentication | [AUTOSAR AP UCM specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) | accessed 2026-12-25; normative specification |
| Zone ECU scaling is limited by pin count and heat dissipation; actively cooled central computers are generally more favorable for high performance | [Bosch zonal E/E whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | accessed 2026-12-25; vendor whitepaper |
| BMW links smart eFuses and intelligent power modes (driving, parking, charging, upgrading) to about 20 percent improved energy efficiency | [BMW press release PDF (German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; vendor claim |

## References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
2. [Bosch - The next step in E/E architectures (whitepaper PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) - accessed 2026-12-25.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
4. [Volkswagen - The ID.4 Electrical and Communication Systems, SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) - accessed 2026-12-25.
5. [Audi - The new Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925) - accessed 2026-12-25.
6. [CARIAD - Book of Tech Words](https://cariad.technology/de/en/company/tech-glossary.html) - accessed 2026-12-25.
7. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
8. [Infineon - Continental and Infineon collaborate on server-based vehicle architectures (press release, 2023)](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
9. [NVIDIA - DRIVE AGX Thor Development Platform (PDF)](https://developer.download.nvidia.com/drive/docs/nvidia-drive-agx-thor-platform-for-developers.pdf) - accessed 2026-12-25.
10. [NVIDIA - NVIDIA Unveils DRIVE Thor (newsroom, 2022)](https://nvidianews.nvidia.com/news/nvidia-unveils-drive-thor-centralized-car-computer-unifying-cluster-infotainment-automated-driving-and-parking-in-a-single-cost-saving-system) - accessed 2026-12-25.
11. [Qualcomm - Snapdragon Ride whitepaper (PDF)](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf) - accessed 2026-12-25.
12. [Bandur et al. - Making the Case for Centralized Automotive E/E Architectures (IEEE TVT, 2021)](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures) - accessed 2026-12-25.
13. [Frontiers in Future Transportation 2025 - State-of-the-art virtualisation technologies for the centralised automotive E/E architecture](https://www.frontiersin.org/journals/future-transportation/articles/10.3389/ffutr.2025.1519390/full) - accessed 2026-12-25.
14. [arXiv 2506.05822 - Towards Mixed-Criticality Software Architectures for Centralized HPC Platforms in Software-Defined Vehicles: A Systematic Literature Review](https://arxiv.org/html/2506.05822) - accessed 2026-12-25.
15. [QNX Hypervisor for Safety 8.0 product brief (PDF)](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf) - accessed 2026-12-25.
16. [OpenSynergy COQOS Hypervisor case study (Arm, PDF)](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) - accessed 2026-12-25.
17. [Xen Project - Safety-Critical Systems](https://xenproject.org/technology/safety/) - accessed 2026-12-25.
18. [Xen Summit 2025 - Xen Hypervisor for Linux for Safety Applications in Automotive HPC on Arm64 (session abstract)](https://xensummit2025.sched.com/event/27jxA/xen-hypervisor-for-linux-for-safety-applications-in-automotive-high-performance-computing-on-arm64) - accessed 2026-12-25.
19. [Infineon - AURIX TC4x product page](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x) - accessed 2026-12-25.
20. [Infineon - AURIX TC4xx Safety Concept training (PDF)](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-safety-concept-v1.0.pdf-training-en.pdf) - accessed 2026-12-25.
21. [Infineon - AURIX TC4x overview product presentation (PDF)](https://www.infineon.com/assets/row/public/documents/10/156/infineon-tc4x-overview-productpresentation-en.pdf) - accessed 2026-12-25.
22. [Infineon - AURIX TC4xx documentation overview](https://documentation.infineon.com/aurixtc4xx/docs/ukk1718002103459) - accessed 2026-12-25.
23. [NXP - S32G Vehicle Network Processors product page](https://www.nxp.com/products/processors-and-microcontrollers/s32-automotive-platform/s32g-vehicle-network-processors:S32G-PROCESSORS) - accessed 2026-12-25.
24. [NXP - S32G Vehicle Network Processor fact sheet (PDF)](https://www.nxp.com/docs/en/fact-sheet/S32G-VEHICLE-NW-FS.pdf) - accessed 2026-12-25.
25. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
26. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
27. [UNECE R156 - Software update and software update management system (PDF)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) - accessed 2026-12-25.
28. [AUTOSAR AP R25-11 - Specification of Update and Configuration Management (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
29. [AUTOSAR AP R25-11 - Specification of State Management (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) - accessed 2026-12-25.
30. [ISO 16750-2:2023 - Road vehicles - Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
