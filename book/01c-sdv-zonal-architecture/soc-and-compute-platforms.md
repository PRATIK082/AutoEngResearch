# SoC and Compute Platforms — SDV Zonal Backbone

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.2  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Related:** [SDV architecture overview](./sdv-architecture-overview.md) · [Canonical ECU master catalogue](./ecu-master-catalogue.md) · [Zonal allocation matrix](./zonal-allocation-matrix.md) · [Protocol and stack matrix](./protocol-and-stack-matrix.md) · [Vehicle flows and sequence diagrams](./vehicle-flows-and-sequence-diagrams.md) · [D1 powertrain](./domains/01-powertrain-propulsion.md) · [D2 chassis](./domains/02-chassis-braking-dynamics.md) · [Domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md) · [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Status:** Public-source family survey and host recommendation matrix. SoC family names are representative public-source classes, **not mandated part numbers** *(illustrative selection)*. Every numeric compute, memory, TOPS, latency, FTTI, bus-load, power, current and temperature value in this document is *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard or public datasheet; final silicon selection requires an OEM safety case, supply agreement, thermal measurement and security review.

---

## 1. Selection principles

Compute placement in this architecture follows the five ordered gates G1–G5 of the [SDV architecture overview](./sdv-architecture-overview.md):

| Gate | Criterion | Silicon consequence |
|---|---|---|
| G1 | ASIL-D / FTTI < 20 ms / fail-safe actuator loop *(illustrative)* | Dedicated ASIL-D real-time MCU with lockstep, hardware watchdog, independent power/clock; no shared HPC scheduling dependency |
| G2 | Regional I/O, LIN/CAN FD aggregation, eFuse/power distribution | Zone MCU with high pin count, CAN FD/LIN, smart-power interfaces, ASIL-B capability or hardware-isolated ASIL-D island |
| G3 | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign | Application processor / HPC SoC with virtualisation, high memory bandwidth, TSN networking |
| G4 | Safety redundancy or OEM variant portability | Primary + supervisor on separate silicon (or a certified safety island with FFI evidence) and independent supply |
| G5 | Certified supplier black-box algorithm | Retain dedicated ECU; integrate via secured CAN FD / Ethernet gateway to avoid recertification |

Two structural constraints dominate silicon choice. First, **ASIL propagation into a ZCU**: attaching an ASIL-D sensor or actuator to a zone controller can force the shared device to the highest attached ASIL unless an ASIL-rated freedom-from-interference (FFI) boundary is proven ([domain-vs-zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md) §5.4; Bandur et al., IEEE TVT 2021). Second, **mixed-criticality consolidation on HPC SoCs**: a single die may host ASIL-D safety island, ASIL-B/D real-time control, and QM Linux/cockpit guests only with hardware memory protection, CPU/time partitioning, bus firewalls and an independently supervised safety path.

---

## 2. Compute tier taxonomy

| Tier | Typical FTTI / latency *(illustrative)* | Primary OS / stack | Representative silicon classes | Hosts in this architecture |
|---|---|---|---|---|
| T0 — Safety MCU | 1–20 ms *(illustrative)* | AUTOSAR CP / bare-metal safety RTOS | AURIX TC3x/TC4x, Stellar, S32K3 lockstep variants | `SAFETY-ISLAND` ECUs, `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-PT-ECM` |
| T1 — Zone real-time MCU | 10–100 ms *(illustrative)* | AUTOSAR CP with zone I/O SWCs | S32K3, AURIX TC3x (high-ASIL zone option), Stellar | `ZCU-FL/FR/RL/RR` primary real-time core |
| T2 — Gateway / service processor | 5–50 ms *(illustrative)* | AUTOSAR CP + AP (or Linux QM) | S32G, R-Car / Jacinto gateway-class, TSN switch silicon | `HPC-CENTRAL` gateway and `ZCU-*` Ethernet aggregation |
| T3 — Cross-domain real-time processor | 5–20 ms *(illustrative)* | AUTOSAR AP + CP guest, Type-1 hypervisor | S32E/S32Z, AURIX TC4x + R-Car pairing | `HPC-CENTRAL` safety/energy supervisor, zone consolidation |
| T4 — ADAS / ADS HPC | 20–100 ms planning; sensor-to-actuator budget < 100 ms *(illustrative)* | QNX / Linux + hypervisor, ROS 2 / DDS / Adaptive AUTOSAR | NVIDIA DRIVE Orin/Thor, TI Jacinto, Qualcomm Snapdragon Ride, Renesas R-Car V4H | `HPC-ADAS` (`ECU-CH-CA`, D3 functions) |
| T5 — Cockpit / IVI HPC | 100–1000 ms UI *(illustrative)* | QNX / Linux with hypervisor, Android/qnx guest *(assumption)* | Qualcomm Snapdragon Ride Flex / cockpit-class, Renesas R-Car H3/M3, NVIDIA DRIVE Thor shared partition | `HPC-COCKPIT` (D5 functions) |
| T6 — Companion / analog / RF | Sensor- and actuator-local | Firmware / SPI / I2C / IsoSPI / PSI5 | Battery AFE, audio DSP, radar MMIC, TSN switch/PHY | Distributed across all hosts |

---

## 3. Representative public-source SoC families

All compute and memory figures are *(illustrative)* envelope summaries for architecture estimation, not guaranteed part specifications; consult the cited public datasheets for exact ordering options, temperature grades and safety manuals.

| Family | Public-source class | Compute / memory envelope *(illustrative)* | Safety mechanisms | Security / HSM | Typical OS / stack | Typical hosts |
|---|---|---|---|---|---|---|
| **Infineon AURIX TC3x** | TriCore multi-core 32-bit safety MCU | 2–6 cores, ~100–300 kDMIPS aggregate, few MB Flash/SRAM *(illustrative)* | Dual-core lockstep, MMU/MPU, hardware safety monitor, ECC on memories, CAN FD | HSM with secure boot and key storage | AUTOSAR CP | `SAFETY-ISLAND`, `ECU-PT-ECM`, `TCM`, `FIC`, `BMS`, `ABS`, `SRS`, `PED` |
| **Infineon AURIX TC4x** | Next-gen TriCore safety MCU with accelerator fabric | Increased core count plus parallel processing unit / DSP-style acceleration, larger SRAM *(illustrative)* | Lockstep, safety island style monitoring, E2E accelerators, ECC, independent watchdog | Enhanced HSM, secure boot, secure debug | AUTOSAR CP + E2E offload | `ECU-PT-VCU`, `MCU`, `PCM`, `EAXLE`; `ECU-CH-ESC`, `BBW`, `EPS`, `VDC`, `EBCM` |
| **NXP S32K3** | Arm Cortex-M7 based scalable automotive MCU | 1–4 lockstep-capable cores, ~100–250 kDMIPS, on-chip Flash/SRAM *(illustrative)* | Lockstep pairs, memory protection, ECC, CAN FD with E2E support | HSM, secure boot, secure debug | AUTOSAR CP / FreeRTOS-class RTOS | `ZCU-*` I/O core, `ECU-PT-TC/EGR/SCR/AEX/FUEL/HV-JB`, `ECU-CH-EPB/ASUS/SCM/CDC/ARS/CAMB/TPMS/PED-PROT` |
| **NXP S32G** | Service-oriented automotive gateway processor | Multi-core Arm Cortex-A53 + Cortex-M7, Ethernet TSN / CAN FD interfaces, external DDR *(illustrative)* | Safety island / lockstep M core, hardware firewall, TSN shaping | HSM, secure boot, MACsec offload options | AUTOSAR CP/AP, Linux QM guest | `HPC-CENTRAL` gateway partition, `ECU-PT-TMS`, central diagnostics/OTA staging |
| **NXP S32E / S32Z** | Real-time processor for zonal/central consolidation | Multi-core Arm Cortex-R52 clusters, large on-chip SRAM, deterministic interconnect *(illustrative)* | Lockstep R52 pairs, hardware isolation/FFI units, memory firewall | HSM, secure boot, secure debug | AUTOSAR CP/AP, Type-1 partitioning hypervisor | High-integration ZCU, mixed-criticality real-time zone/central supervisor |
| **Renesas R-Car** (H3/M3/V3H/V4H class) | Automotive SoC family spanning gateway, cockpit, ADAS | Multi-core Arm Cortex-A57/A53 or A76 class, GPU / ISP / vision accelerators, external LPDDR *(illustrative)* | Safety island / lockstep options on selected derivatives, ECC, hardware firewalls | HSM / secure boot, trusted execution environment | QNX, Linux, AUTOSAR AP; hypervisor | `HPC-COCKPIT`, `HPC-ADAS` perception variants, central gateway variants |
| **TI Jacinto** (TDA4 / J7 class) | Heterogeneous ADAS / gateway SoC | Cortex-A72/A53 + R5F clusters, DSP, vision accelerator, GPU options *(illustrative)* | Dual-lockstep R5F islands, hardware firewalls, ECC | HSM, secure boot, secure debug | QNX / Linux + AUTOSAR CP/AP on R5F, ROS 2 / DDS | `HPC-ADAS` sensor fusion, `HPC-CENTRAL` gateway compute |
| **NVIDIA DRIVE Orin / Thor** | High-performance ADAS / central compute SoC | Multi-core Arm CPU + GPU + DLA/NPU accelerators, high-bandwidth memory; Orin-generation and Thor-generation classes scale from hundreds to thousands of TOPS *(illustrative)* | Safety island / lockstep CPU cluster, functional-safety libraries, ECC, hardware partition | Root-of-trust, secure boot, secure updates, isolation | Linux / QNX with Type-1 hypervisor, CUDA / DDS / AUTOSAR AP | `HPC-ADAS`, and consolidated `HPC-COCKPIT` + `HPC-ADAS` in high-end derivatives |
| **Qualcomm Snapdragon Ride / Ride Flex** | Scalable ADAS and mixed cockpit/ADS SoC family | Heterogeneous CPU/GPU/NPU/ISP with configurable safety island and display/audio pipelines *(illustrative)* | Safety island, lockstep and FFI mechanisms, ECC | Hardware root-of-trust, secure boot, trusted execution | QNX / Linux / hypervisor, DDS / SOME/IP / AUTOSAR AP | `HPC-ADAS`, `HPC-COCKPIT`, consolidated cockpit-ADAS derivative |
| **ST Stellar** (G / E / P class) | Arm Cortex-R52 based ASIL-D MCU family | Multi-core R52 clusters, lockstep pairs, high I/O and Ethernet/CAN FD *(illustrative)* | Lockstep, hardware isolation, error collection and safety monitor | HSM, secure boot | AUTOSAR CP, AUTOSAR AP on selected variants | High-ASIL ZCU safety partition, `SAFETY-ISLAND`, powertrain/chassis edge |
| **Battery monitor AFE** | Multi-cell analog front-end with IsoSPI / daisy-chain | 6–18 channels per device, mV-class cell voltage ADC, NTC inputs, balancing FETs *(illustrative)* | Independent comparator window, cell-open/short detection, CRC on link | Device-level calibration lock and authenticated diagnostics | Firmware state machine supervised by `ECU-PT-BMS` | `ECU-PT-CMU` slaves; `BMS` master |
| **Automotive audio DSP / smart amplifier** | Low-power DSP + class-D amplifier companion | Multi-channel audio processing, audio RAM in kilobyte-to-megabyte class *(illustrative)* | Amplifier thermal/short protection, watchdog | Signed DSP firmware load | Firmware / driver managed by cockpit HPC | `HPC-COCKPIT` audio partition, AVAS by `ECU-CH-PED-PROT` |
| **Radar MMIC** | 24 GHz / 77 GHz radar transceiver and processor companion | Multi-channel TX/RX with integrated ADC, FFT/Chirp accelerator *(illustrative)* | Chirp/CRC plausibility, temperature and supply monitor | Secure calibration data load | Firmware managed by `HPC-ADAS` / smart sensor | D3 radar front ends feeding `ECU-CH-CA` and fusion |
| **TSN switch / PHY silicon** | Automotive Ethernet switch and 100/1000BASE-T1 / 10GBASE-T1 PHY | Multi-port cut-through/store-forward switch, IEEE 802.1AS/Qbv/Qci/Qcb offload *(illustrative)* | Frame CRC, per-queue policing and watchdog | MACsec-capable variants, secure management plane | Managed by ZCU / `HPC-CENTRAL` | Backbone ring, `ZCU-*` access ports, redundant BbW channel |

### 3.1 Companion-silicon integration rules

- **Battery AFE:** `ECU-PT-CMU` slaves feed `ECU-PT-BMS` over a galvanically isolated daisy-chain; the master checks the sum of cell voltages against pack voltage and independently trips contactors on overvoltage/overtemperature. AFE measurement tolerance and balancing current are *(illustrative)* calibration items in [D1 powertrain](./domains/01-powertrain-propulsion.md).
- **Audio DSP:** cockpit DSP and smart-amplifier firmware are loaded only from the signed `HPC-COCKPIT` image set; AVAS pedestrian acoustics are generated by `ECU-CH-PED-PROT` with an independent acoustic driver so that a QM infotainment reboot cannot silence a legally required warning sound *(assumption)*.
- **Radar MMIC:** raw or pre-processed object lists reach `HPC-ADAS` over 100/1000BASE-T1 with E2E/counter protection; MMIC calibration and chirp configuration are part of the signed ADAS package under UNECE R156.
- **TSN switch / PHY:** gPTP grandmaster is hosted on `HPC-CENTRAL` with backup in a ZCU; 802.1Qbv gate schedules isolate brake/steer control traffic from bulk OTA and diagnostics, and 802.1Qci policing bounds faulty ECUs from starving safety streams *(illustrative configuration)*.

---

## 4. Hypervisors and OS partitions

| Environment | Safety / criticality role *(illustrative)* | Scheduling and isolation properties | Typical partition mapping | Hosts |
|---|---|---|---|---|
| **AUTOSAR Classic Platform (CP)** | ASIL-D deterministic control | Fixed-priority preemptive OS, static task/runnable mapping, RTE/VFB, E2E and Dem/WdgM, no dynamic memory allocation in safety SWCs | Torque arbitration, braking, steering, airbag, HV control | T0/T1 safety MCUs and ZCU real-time core |
| **AUTOSAR Adaptive Platform (AP)** | ASIL-B to ASIL-D service-oriented compute *(illustrative)* | POSIX-based, SOME/IP, UCM, ara::com/ara::log, Execution Management with deterministic startup and resource groups | Energy policy, thermal strategy, vehicle state, OTA orchestration | `HPC-CENTRAL`, selected ZCU application cores |
| **QNX** | Safety-certifiable microkernel for ASIL-D/C partitions *(illustrative)* | Microkernel with memory-protected processes, adaptive partitioning scheduling, fast restart | ADAS planning, cluster/HMI safety-critical graphics, instrument cluster | `HPC-ADAS`, `HPC-COCKPIT` |
| **Linux** | QM or bounded ASIL-B with safety supervisor *(illustrative)* | PREEMPT_RT / RT patch options, cgroups, namespaces, IOMMU; requires hypervisor or safety-island supervision for mixed criticality | Navigation, media, connectivity, cloud client, developer services | `HPC-COCKPIT`, `HPC-CENTRAL` QM partition |
| **Zephyr RTOS** | Small-footprint MCU RTOS, QM / safety-evaluable configurations *(illustrative)* | Static/dynamic thread options, MPU/MMU isolation, device-tree hardware description, POSIX subset | Sensor pre-processing, low-cost LIN/CAN sub-nodes, smart actuator firmware | ZCU auxiliary cores, smart sensors |
| **FreeRTOS** | QM MCU RTOS; safety-certified derivative variants exist *(illustrative)* | Priority scheduling, static allocation optional, MPU support on ports, tickless low-power | Simple auxiliary controllers, TPMS receiver helpers, bootloaders | Zone auxiliaries, companion silicon |
| **Type-1 hypervisor / partitioning kernel** (public examples: QNX Hypervisor, PikeOS, seL4) | FFI enforcement for mixed criticality | Hardware virtualisation, CPU pinning, cache/memory/IOMMU partitioning, deterministic scheduling and budget enforcement | ASIL-D guest + ASIL-B guest + QM Linux guest on one HPC SoC | `HPC-ADAS`, `HPC-COCKPIT`, consolidated HPC |

**Partitioning rule.** A QM guest must never share an unchecked DMA path with a safety guest: IOMMU and bus firewall configuration, cache-colouring or cache-bypass strategy, and worst-case interference analysis are mandatory evidence for ISO 26262 Part 1/8 freedom-from-interference claims *(assumption)*.

---

## 5. ASIL isolation, lockstep and safety island

```mermaid
flowchart TD
  subgraph SOC["Mixed-criticality HPC or ZCU SoC"]
    HW["Hardware root of trust and secure boot"]
    ISO["Bus firewalls MMU IOMMU and memory protection"]
    LOCK["Lockstep CPU pair and comparator"]
    ISLAND["Independent ASIL-D safety island with own clock and watchdog"]
    PART_A["ASIL-D partition braking torque or HV control"]
    PART_B["ASIL-B partition energy thermal or body"]
    PART_Q["QM partition Linux HMI OTA and telemetry"]
    SHM["Partitioned shared memory with E2E protected queues"]
  end
  subgraph EXT["External safety supervision"]
    PWR["Independent 12 V eFuse rail and supply monitor"]
    EXTW["External window watchdog and reset line"]
    CH["CAN FD and redundant Ethernet E2E channels"]
    EDGE["Dedicated edge safety ECU backup"]
  end
  HW --> ISO
  ISO --> PART_A
  ISO --> PART_B
  ISO --> PART_Q
  LOCK --> PART_A
  ISLAND --> PART_A
  PART_A <--> SHM
  PART_B <--> SHM
  PART_Q --> SHM
  SHM -- "Firewalled read-only status" --> PART_Q
  PWR --> ISLAND
  EXTW --> ISLAND
  EXTW --> PART_A
  PART_A -- "E2E protected command" --> CH
  CH --> EDGE
  PART_Q -- "No direct actuator authority" --> CH
```

Design requirements derived from ISO 26262 and public MCU/SoC safety documentation:

1. **Lockstep and diverse monitoring:** dual-core lockstep in T0 MCUs detects transient and permanent core faults; lockstep comparator errors drive a defined hardware error pin to the safety rail and external watchdog *(illustrative implementation)*.
2. **Safety island:** an independent CPU cluster/state machine with its own clock, power domain and watchdog executes the minimum safe-state action (torque zero, brake hold, contactor open, fail-silent bus) even if the application CPU cluster or hypervisor faults.
3. **Freedom from interference:** spatial isolation via MMU/MPU/IOMMU and bus firewalls; temporal isolation via fixed budget scheduling and 802.1Qbv TSN gates; E2E CRC/counter on all cross-partition and cross-ECU safety signals.
4. **Independent supply and clock:** `SAFETY-ISLAND` ECUs and `ECU-CH-BBW-RED` use a separate eFuse/power feed and independent oscillator so that a single PMIC or clock failure cannot take down both primary and backup paths *(assumption)*.
5. **Diagnostic coverage:** ECC on RAM/Flash/cache, MBIST/LBIST at boot, looped sensor and actuator paths, and continuous end-to-end monitoring of safety mechanisms; target diagnostic coverage values are *(illustrative)* pending ISO 26262 Part 5/8 safety case.

---

## 6. HSM, secure boot and OTA trust chain

```mermaid
sequenceDiagram
  participant ROM as Boot ROM and eFuse root of trust
  participant HSM as HSM and key store
  participant HYV as Hypervisor and partition manager
  participant ASIL as ASIL-D safety partition
  participant QM as QM Linux cockpit partition
  participant UCM as UCM OTA orchestrator
  participant GW as Gateway SecOC MACsec
  ROM->>HSM: Verify first-stage bootloader signature against fused public key
  HSM-->>ROM: Verification OK or permanent lockout
  ROM->>HYV: Launch verified hypervisor with measured config
  HYV->>ASIL: Start signed AUTOSAR CP image with lockstep and watchdog enabled
  HYV->>QM: Start signed Linux guest with IOMMU and firewall policy
  ASIL->>HSM: Request SecOC and MACsec session keys for safety channels
  QM->>UCM: Submit signed A/B update package with manifest and rollback slot
  UCM->>HSM: Verify package signature and anti-rollback counter
  UCM->>HYV: Stage inactive slot and request atomic switch at safe power state
  HYV->>ASIL: Confirm no active braking steering or propulsion mode
  ASIL-->>HYV: Safe-to-update confirmation
  HYV->>GW: Rotate session keys and re-establish authenticated channels
  Note over UCM,HYV: Boot failure in new slot triggers automatic rollback to golden image
```

Security controls *(assumption)*: HSM-backed key generation/storage with no exportable private keys; signed boot chain from ROM through hypervisor, guest kernels and safety SWC calibration; UDS `0x27` and `0x29` authentication for service access; SecOC on CAN FD, MACsec on Ethernet, TLS 1.3 to backend; key rotation and certificate handling aligned with ISO/SAE 21434 and UNECE R155; OTA authenticity, integrity, power sufficiency and rollback aligned with UNECE R156 and ISO 24089.

---

## 7. Resource and thermal envelopes

Envelopes are *(illustrative)* design budgets for architecture sizing; actual silicon power, memory and junction temperatures vary strongly by derivative, clock, I/O count and cooling solution.

| Host class | CPU / accelerator budget *(illustrative)* | RAM / non-volatile *(illustrative)* | Board power typical / peak *(illustrative)* | Cooling | Max junction / ambient *(illustrative)* |
|---|---|---|---|---|---|
| Safety-island ASIL-D ECU | 100–300 kDMIPS, lockstep | 1–8 MB SRAM/Flash + calibration EEPROM/emulated EEPROM | 3–12 W / 20–40 W | Conduction / natural convection | 125 C junction, under-hood ambient class |
| ZCU (T1 + T2/T3 options) | 200–800 kDMIPS + TSN offload | 4–32 MB RAM, 8–64 MB Flash | 8–25 W / 45–80 W | Heatsink / liquid cold plate | 105 C board ambient *(illustrative)* |
| `HPC-CENTRAL` | 2–10 kDMIPS + 1–5 TOPS class *(illustrative)* | 1–8 GB LPDDR, 64–512 MB Flash/UFS | 25–60 W / 100–150 W | Forced air / liquid | 95–105 C junction |
| `HPC-ADAS` | 10–50 kDMIPS + 100–1000+ TOPS class *(illustrative)* | 8–32 GB LPDDR, 256 GB–1 TB UFS | 80–250 W / 300–500 W | Liquid cold plate mandatory | 85–105 C junction with derate |
| `HPC-COCKPIT` | 10–40 kDMIPS + GPU + NPU/DSP | 4–16 GB LPDDR, 128–512 GB UFS | 40–120 W / 150–250 W | Heat pipe / liquid | 85–105 C junction with derate |
| Battery AFE / CMU | < 10 kDMIPS *(illustrative)* | kilobytegrade registers/OTP *(illustrative)* | < 1 W per slave *(illustrative)* | Pack conduction | Cell-adjacent temperature range |

**Thermal design rule.** HPC power budgets must be allocated per hypervisor partition with a hardware thermal watchdog that first sheds QM GPU/NPU load, then reduces ADAS non-safety functions, and **never** throttles the ASIL-D safety island or braking/steering channels *(assumption)*. OTA installation and calibration flashing are blocked when the predicted thermal headroom is below the calibrated safe margin *(illustrative)*.

---

## 8. Host-to-SoC recommendation matrix

Primary and companion choices are *(illustrative)* reference designs, not exclusive part approvals. Domain IDs cross-link to [D1 powertrain](./domains/01-powertrain-propulsion.md), [D2 chassis](./domains/02-chassis-braking-dynamics.md), [master catalogue](./ecu-master-catalogue.md) and [zonal allocation matrix](./zonal-allocation-matrix.md).

| Host | Primary SoC family *(illustrative)* | Companion silicon | OS / partitions | Safety and isolation | Power budget *(illustrative)* | Rationale and hosted canonical roles |
|---|---|---|---|---|---|---|
| `ZCU-FL` | NXP S32K3 or S32E class (ASIL-B/D option) | TSN 100/1000BASE-T1 PHY + switch port, eFuse array, LIN transceivers, pyro safing companion | AUTOSAR CP real-time; optional QM AP/Linux helper | Hardware-isolated ASIL-D partition for `ECU-CH-PED-PROT` pyro channel; eFuse segregation | 10–25 W typical / 45–80 W peak | Front-left I/O, lighting, door/seat body loads (D4) plus pedestrian protection pyro and AVAS; pyro gating independent of QM body tasks |
| `ZCU-FR` | NXP S32K3 / ST Stellar class | TSN PHY, LIN/CAN FD transceivers, eFuse, sensor interface ICs | AUTOSAR CP + E2E gateway | ASIL-B zone core; ASIL-D sensor feeds routed to safety island rather than QM tasks | 10–25 W typical / 45–80 W peak | Front-right steering/suspension sensor aggregation, `ECU-PT-TC`, `ECU-PT-EGR`, front camera/radar preprocessing link |
| `ZCU-RL` | NXP S32K3 / S32E class | TSN PHY, EPB motor H-bridges, CDC/valve drivers, eFuse | AUTOSAR CP + isolated ASIL-D EPB partition | Lockstep or hardware-isolated ASIL-D partition for `ECU-CH-EPB`; independent 12 V hold | 12–30 W typical / 60–100 W peak | Rear-left I/O, `ECU-CH-EPB`, `ECU-CH-ASUS`, `ECU-CH-SCM`, `ECU-CH-CDC`, `ECU-PT-FUEL` |
| `ZCU-RR` | NXP S32K3 / ST Stellar class | TSN PHY, 433 MHz RF receiver, ARS/CAMB drivers, LIN | AUTOSAR CP + QM helper | ASIL-B zone core; ASIL-B/D requests bounded by `VDC` over E2E CAN FD | 10–28 W typical / 60–100 W peak | Rear-right I/O, `ECU-CH-ARS`, `ECU-CH-TPMS`, `ECU-CH-CAMB`, `ECU-PT-SCR`, `ECU-PT-AEX` |
| `HPC-CENTRAL` | NXP S32G + S32E/Z real-time companion (or Jacinto gateway-class) | TSN switch silicon, 10GBASE-T1/1000BASE-T1 PHY, HSM, eFuse controller | AUTOSAR CP/AP + QM Linux; gPTP grandmaster | Safety island for gateway arbitration and `ECU-PT-TMS` ASIL-B partition; MACsec and firewall per VLAN | 25–60 W typical / 100–150 W peak | Vehicle orchestration, central gateway, energy policy, `ECU-PT-TMS`, OTA/UCM staging, VHM and diagnostics coordination |
| `HPC-ADAS` | NVIDIA DRIVE Orin/Thor, TI Jacinto, Qualcomm Snapdragon Ride, Renesas R-Car V4H class | Radar MMIC links, camera deserialisers, TSN switch, external UFS, independent safety MCU | QNX / Linux + Type-1 hypervisor + DDS / AUTOSAR AP | Hardware safety island executing `ECU-CH-CA` final safety gate with direct ASIL-D channel to `BBW`/`EPS`; thermal shedding never disables island | 80–250 W typical / 300–500 W peak | Perception, fusion, planning, `ECU-CH-CA` and D3 ADAS/ADS vECUs; fail-operational MRM supervision |
| `HPC-COCKPIT` | Qualcomm Snapdragon Ride Flex, Renesas R-Car H3/M3, or consolidated DRIVE Thor partition | Audio DSP / smart amplifier, display/link bridges, tuner/telematics companion | QNX for cluster/safety HMI + Linux/Android QM guest *(assumption)* | Hypervisor-enforced separation between cluster/safety warnings and QM media; isolated audio/AVAS path | 40–120 W typical / 150–250 W peak | Cluster, HUD, IVI, displays, audio, D5 cockpit/connectivity vECUs |
| `SAFETY-ISLAND` and D1/D2 edge ECUs | Infineon AURIX TC3x/TC4x, ST Stellar, NXP S32K3 lockstep | Battery AFE (`ECU-PT-CMU`), SiC/IGBT gate drivers, PSI5 transceivers, external watchdog, PMIC | AUTOSAR CP (static allocation, E2E, Dem, WdgM) | Dual-core lockstep, independent eFuse rail/clock, HSM, fail-silent outputs, independent `BBW-RED` | 3–25 W typical / 20–120 W peak per ECU | All ASIL-D powertrain and chassis ECUs in [D1](./domains/01-powertrain-propulsion.md) and [D2](./domains/02-chassis-braking-dynamics.md); never dependent on ZCU or HPC availability |

**Consolidation guidance.** High-end derivatives may consolidate `HPC-ADAS` and `HPC-COCKPIT` onto a single Thor-class or Ride Flex-class device with strict hypervisor partitions; the direct safety channel from the ADAS safety island to `ECU-CH-BBW` and `ECU-CH-EPS` must remain physically and temporally independent of cockpit guests. Budget-tier derivatives may merge `ZCU-FL`/`ZCU-FR` functions into one front zone controller or keep discrete `ECM`/`TCM` instead of `PCM`, with the same canonical IDs preserved for traceability.

---

## 9. Open platform calibration and verification items

1. **FFI evidence package** for every mixed-criticality ZCU and HPC: bus-firewall matrix, IOMMU policy, cache partitioning, WCET and interference budget *(assumption)*.
2. **Lockstep and safety-island diagnostic coverage** targets per ISO 26262 Part 5/8 for each selected silicon derivative; confirm safety manual assumptions.
3. **TSN schedule** (802.1Qbv gates, 802.1Qci policers, 802.1CB redundant paths, gPTP grandmaster and backup) against worst-case braking/steering and OTA burst traffic *(illustrative)*.
4. **Thermal characterization** of HPC liquid cold plates and ZCU heatsinks at maximum ambient, including hidden power capping by silicon and derate curves.
5. **Memory and storage layout** for A/B slots, golden image, calibration data and security-event logs; verify UNECE R156 rollback within startup time budget *(illustrative)*.
6. **HSM key hierarchy and lifecycle**: provisioning, rotation, decommissioning, secure debug unlock policy and SecOC/MACsec freshness counters.
7. **Supply independence proof** for `SAFETY-ISLAND`, `ECU-CH-BBW-RED` and `ECU-CH-EPB` hold rails under single eFuse and crank-dip scenarios.
8. **Quiescent current and wake strategy** per ZCU and HPC sleep state against whole-vehicle stand-time target *(assumption)*.
9. **Toolchain and safety qualification** for compilers, hypervisor configuration and timing analysis on each selected family.

### 9.1 Cross-domain platform handoffs

All timing, power and temperature values below are *(illustrative)* or *(assumption)* pending silicon safety-manual review, thermal measurement and vehicle HIL validation. The platform layer does not own vehicle functions, but it must expose deterministic handoffs for signal, power, thermal, protocol and lifecycle services across `SAFETY-ISLAND`, `EDGE-LOCAL`, `ZCU-*` and `HPC-*`.

| Handoff class | Source → target | Interface and platform mechanism | Protection / safe default | Calibration link |
|---|---|---|---|---|
| Signal and time | `ECU-NW-TSYNC` / `HPC-CENTRAL` → `HPC-ADAS`, `ZCU-*`, sensor front-ends | gPTP 802.1AS grandmaster with ZCU backup, hardware capture timestamps, 802.1Qbv gate schedules | Holdover *(assumption: 100 ms)*; loss freezes fusion time alignment and inhibits L3 | Item 3 |
| Deterministic safety signal | `SAFETY-ISLAND` ↔ `ZCU-*` / `HPC-*` safety partitions | Dedicated CAN FD, E2E Profile 5, dual-inverted safety enable, hardware error pin to external watchdog | No QM guest has direct actuator authority; independent clock and supply | Items 1, 2, 7 |
| Power sequencing and eFuse | `ECU-EN-PWR` / `ECU-EN-EFUSE` / `ECU-EN-IBS` → all host classes | Unswitched `PWR-LV-CRITICAL` for safety island, switched `PWR-ZCU-*` and `PWR-LV-HPC`, signed `shed_level` | QM HPC partitions shed first; safety island and `BBW-RED` survive single eFuse trip and crank dip | Item 7, 8 |
| Thermal derate | Board thermal monitors → hypervisor and `ECU-EN-TSUP` | Partition CPU/GPU/NPU budget caps, DVFS, cold-plate flow request, hardware thermal watchdog | Shed QM GPU/NPU then ADAS non-safety load; never throttle ASIL-D safety island or brake/steer channels | Item 4 |
| Protocol translation | `ZCU-*` Classic signal world ↔ `HPC-*` Adaptive SOA | AUTOSAR CP Com/PduR to ara::com SOME/IP / DDS bridge, MACsec on 10GBASE-T1, SecOC on CAN FD | Preserve signal-group atomicity, append E2E on conversion; gateway firewall per VLAN | Item 3 |
| OTA, diagnostics and security | `ECU-SY-OTA`/`ECU-SY-UCM`/`ECU-SY-DCM`/`ECU-SY-HSM` → all hosts | Signed A/B + golden slots, anti-rollback counters, UDS `0x29` secure diagnostic access, authenticated secure boot | Atomic switch only in certified safe power state; boot failure rolls back; key compromise locks HSM debug | Items 5, 6, 9 |

### 9.2 Cold-start, low-voltage recovery and lifecycle use cases

```mermaid
flowchart TD
  CRANK["Crank dip or low-voltage event"] --> CRIT["PWR-LV-CRITICAL holds safety island and BMS"]
  CRIT --> SHED["ECU-EN-PWR sheds QM HPC and comfort ZCU loads"]
  SHED --> RAIL{"12 V rail recovered above boot threshold"}
  RAIL -- "No" --> HOLD["Hold safe state: torque zero brake hold HV contactors open"]
  HOLD --> CRANK
  RAIL -- "Yes" --> ROM["ROM secure boot and HSM key verification"]
  ROM --> ISLAND["Safety island lockstep and watchdog self-test"]
  ISLAND --> ZCU["ZCU LIN CAN FD and eFuse enumeration"]
  ZCU --> HPC["HPC hypervisor starts ASIL-D then ASIL-B then QM guests"]
  HPC --> SYNC["gPTP lock and E2E counter resync"]
  SYNC --> SAFE{"All safety channels healthy"}
  SAFE -- "No" --> HOLD
  SAFE -- "Yes" --> READY["Host ready for vehicle power mode"]
```

| Lifecycle use case | Platform sequence | Safe fallback / calibration item |
|---|---|---|
| Cold start and crank dip | Critical rail powered first; QM HPC and comfort loads shed; ROM → HSM → hypervisor → ASIL partitions → QM guests → gPTP lock | Hold safe state until undervoltage clears; confirm hold-up sizing (items 7–8) |
| Low-voltage recovery after jump-start | Re-run secure boot, lockstep/BIST, ZCU eFuse enumeration and HVIL/IMD check; resync E2E counters and freshness values | Reject stale SOME/IP/DDS service offers and roll back unverified calibration slots (items 2, 5–6) |
| Fail-silent / limp-home | Safety island error pin drives external watchdog and defined fail-silent outputs; backup ECU assumes minimum function | No QM guest can keep an actuator enabled after lockstep or watchdog trip (item 2) |
| Zone failover | Adjacent ZCU mirrors state over heartbeat; HPC-CENTRAL re-routes service endpoints via SOME/IP-SD | Safety-relevant rim loads keep hardware-isolated partitions; QM loads shed (items 3, 7) |
| OTA rollback | HSM verifies A/B manifest and anti-rollback counter; atomic switch at safe power state; failed boot reverts to golden image | Update blocked under thermal/power headroom or active safety modes (item 5) |
| Cyber incident | MACsec/SecOC authentication failure or IDS alert triggers key rotation, VLAN quarantine and secure debug lockout | Safety channel stays on independent E2E path; security event logged to `ECU-SY-DEM` (item 6) |
| Diagnostics routing | DoIP gateway allow-list and UDS `0x29` gating isolate bench traffic from TSN safety queues | 802.1Qci policer caps diagnostic bursts; Dem/NVM retains freeze frames (items 3, 5) |
| Thermal derate and energy arbitration | Hardware thermal watchdog sheds QM GPU/NPU and comfort eFuse loads; ASIL-D island and simulator power reserve intact | Confirm partition budgets and cold-plate derate curves (items 4, 8) |

---

## Reality Cross-Check

- This page is a **public-source family survey**, not a parts approval or single-vendor endorsement. Public vendor documentation confirms lockstep cores, hardware security modules and safety islands across the listed MCU/SoC families, but exact core counts, TOPS, memory sizes, temperature grades and ASIL capabilities differ by derivative and must be read from the specific datasheet and safety manual before design freeze.
- Mixed-criticality consolidation follows published guidance that ASIL propagation into a ZCU can raise the required development integrity of the shared device, and that ISO 26262 freedom from interference must be demonstrated when QM and safety-related workloads share silicon ([Bandur et al., IEEE TVT 2021](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures), accessed 2026-12-26; [IEEE VTC 2021 Spring](https://doi.org/10.1109/vtc2021-spring51267.2021.9448672), accessed 2026-12-26).
- Zonal E/E analyses support the split used here: body/powertrain/chassis I/O consolidation in zones, and high-compute ADAS/cockpit in a small number of HPCs ([McKinsey](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute), accessed 2026-12-26; [Bosch zonal E/E whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf), accessed 2026-12-26). Production examples such as domain-centralized E3 1.2 and ID.4 central computers illustrate transition practice rather than a claim of identical zonal implementation ([Audi E3 1.2](https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925), [VW ID.4 SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf), both accessed 2026-12-26).
- Every numeric envelope, FTTI, latency, power, current, bus-load and memory value in this document is *(illustrative)* or *(assumption)*; no performance claim is made for an unnamed derivative.

## References

1. ISO 26262:2018 (Road vehicles — Functional safety, Parts 1, 3, 4, 5, 8), ISO 21448:2022 (SOTIF), ISO/SAE 21434:2021, ISO 24089 (software update engineering) — [iso.org](https://www.iso.org/standard/68383.html), [iso.org 21434](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
2. UNECE R155 (cybersecurity and CSMS) and UNECE R156 (software updates and SUMS, [PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf)) — accessed 2026-12-26.
3. AUTOSAR Classic Platform, Adaptive Platform, E2E, SecOC and UCM specifications — [autosar.org](https://www.autosar.org/standards/) — accessed 2026-12-26.
4. IEEE 802.1AS, 802.1Qbv, 802.1Qci, 802.1CB (TSN), IEEE 802.1AE (MACsec), ISO 11898-1 (CAN FD/CAN XL), ISO 17987 (LIN), ISO 14229-1 (UDS), ISO 13400 (DoIP) — accessed 2026-12-26.
5. Infineon AURIX TC3x / TC4x public product and safety documentation — [infineon.com](https://www.infineon.com/cms/en/product/microcontroller/32-bit-tricore-microcontroller/) — accessed 2026-12-26.
6. NXP S32E / S32Z / S32G / S32K3 automotive platform documentation — [nxp.com](https://www.nxp.com/products/processors-and-microcontrollers/arm-microcontrollers/s32-automotive-platform) — accessed 2026-12-26.
7. Renesas R-Car automotive SoC documentation — [renesas.com](https://www.renesas.com/en/products/automotive-products/automotive-system-chips-socs) — accessed 2026-12-26.
8. Texas Instruments Jacinto / TDA4 automotive processors and AWR/IWR radar MMIC documentation — [ti.com](https://www.ti.com/automotive/ADAS.html) — accessed 2026-12-26.
9. NVIDIA DRIVE AGX Orin / Thor developer platform documentation ([PDF](https://developer.download.nvidia.com/drive/docs/nvidia-drive-agx-thor-platform-for-developers.pdf)) — accessed 2026-12-26.
10. Qualcomm Snapdragon Ride / Ride Flex whitepaper ([PDF](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf)) — accessed 2026-12-26.
11. STMicroelectronics Stellar automotive MCU family documentation — [st.com](https://www.st.com/en/microcontrollers-microprocessors/stellar-automotive-mcus.html) — accessed 2026-12-26.
12. Public battery monitor AFE, automotive audio DSP, radar MMIC and TSN switch/PHY datasheets (e.g. multi-cell battery monitor AFE, class-D audio DSP, 77 GHz radar transceiver, 100/1000BASE-T1 PHY and TSN switch families) — accessed 2026-12-26.
13. Bandur et al. — Making the Case for Centralized Automotive E/E Architectures, IEEE TVT 2021 — [researchgate.net](https://www.researchgate.net/publication/348825146_Making_the_Case_for_Centralized_Automotive_EE_Architectures); IEEE VTC 2021 Spring isolation study — [doi.org](https://doi.org/10.1109/vtc2021-spring51267.2021.9448672) — accessed 2026-12-26.
14. McKinsey zonal compute article; Bosch zonal E/E whitepaper (PDF); Audi E3 1.2 media release; VW ID.4 SSP 871213 (NHTSA) — accessed 2026-12-26.
15. [SDV architecture overview](./sdv-architecture-overview.md), [master catalogue](./ecu-master-catalogue.md), [zonal allocation matrix](./zonal-allocation-matrix.md), [protocol and stack matrix](./protocol-and-stack-matrix.md), [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — accessed 2026-12-26.
