# Classic vs Adaptive AUTOSAR: Selection and Decision Table

This page gives an engineering decision procedure for choosing between the AUTOSAR Classic Platform (CP) and the AUTOSAR Adaptive Platform (AP) for a vehicle function or ECU. It is organised around six required criteria: **determinism, ASIL, hardware, update model, communication paradigm, and compute**. The criteria are then extended with practical decision rules, hybrid patterns, requirements, scenarios, and diagrams.

**Release baseline.** Both platforms follow annual November releases, for example R20-11, R21-11, R22-11, R23-11, R24-11, R25-11, and R26-11. The AUTOSAR website lists **R26-11** as the current release for both platforms at the time of writing ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)). Capability statements are "as of the referenced release"; verify the target release before committing a design.

**Evidence notation:** Normative = AUTOSAR/ISO/UNECE/OMG specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)* or *(illustrative)*.

## 1. Scope and Decision Framework

**Scope.** The decision applies to a single function or ECU, not to the vehicle as a whole. Classic and Adaptive are designed to coexist: AUTOSAR states both platforms can operate side by side, and Adaptive provides signal-to-service translation to integrate Classic subsystems ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)). A vehicle therefore usually contains both.

**Three framing rules**

1. **The platform follows the function.** Vector formulates the common rule: closed-loop sensor-to-actuator chains that are tightly and statically coupled remain a task for Classic, while loosely or dynamically coupled applications, external environment or backend communication, are candidates for Adaptive ([Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf)).
2. **Hard real-time and safety-critical control is the Classic stronghold.** KPIT describes reliable ECUs with hard real-time requirements as Classic based and performance ECUs as Adaptive based in zonal and central-computer architectures ([KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)).
3. **Adaptive is not automatically deterministic.** AUTOSAR removed the Execution Management requirements for deterministic execution in R24-11, so real-time behaviour depends on the chosen OS, hypervisor, CPU partitioning, and network design ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive)).

## 2. Decision Table

### 2.1 Core criteria

| Criterion | Classic AUTOSAR (CP) | Adaptive AUTOSAR (AP) | Choose Classic when... | Choose Adaptive when... | Sources |
|---|---|---|---|---|---|
| **Determinism and timing** | Static configuration; AUTOSAR OS with fixed-priority tasks, interrupts, alarms, and schedule tables; timing protection budgets; no dynamic process creation in the standard | POSIX OS with `SCHED_FIFO`, `SCHED_RR`, optional additional policies; processes; deterministic execution requirements obsolete in R23-11 and removed in R24-11; bounded timing depends on OS, hypervisor, and CPU partitioning | The function has hard end-to-end deadlines, jitter limits, or safety-related timing that must be statically analysed and monitored | Deadlines are soft or firm, or can be met with a tuned POSIX OS, real-time scheduling, TSN, and a safety-certified hypervisor; best-effort services are acceptable | [CP SWS OS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf), [AP SWS OSI R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AP SWS EM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive) |
| **ASIL and safety** | ASIL-rated control is the established use; OS memory protection between OS-Applications and timing protection; WdgM inherits the highest ASIL of supervised SWCs; AUTOSAR itself assigns no ASIL | PHM alive, deadline, and logical supervision; EM and SM at the highest integrity level of supported processes; OS process isolation; mixed-criticality requires qualified OS/hypervisor and a safety case; AUTOSAR assigns no ASIL | Safety function is ASIL C or D and the safety architecture relies on tightly supervised cyclic control without a hypervisor | Mixed-criticality SoC with QM and ASIL software separated by a certified hypervisor and OS; supervision via PHM is sufficient for the safety concept | [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074) |
| **Hardware and compute** | Microcontroller ECU with on-chip flash and RAM, integrated peripherals, and lower bill-of-material; closed-loop control and I/O | Multi-core application processor or SoC with MMU, large memory, GPU/NPU acceleration, and HSM; HPC, domain controller, ADAS/AD, connectivity unit | The function needs MCU peripherals (ADC, PWM, CAN, LIN), very fast boot, low power, or a cost-optimised MCU without MMU | The function needs high compute, rich POSIX/C++ libraries, large memory, hardware acceleration, or container/third-party software | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/) |
| **Update model** | UDS reprogramming through a bootloader: programming session, security access, erase, RequestDownload, TransferData, RequestTransferExit, check, ECU reset; routines and boot strategy are OEM-specific; usually whole-ECU or memory-region reflash | UCM per Software Cluster: transfer, resource check, activation, verification, rollback; A/B partitions or another backup strategy; V-UCM coordinates a campaign across ECUs; Software Clusters can be added without reflashing the whole ECU | Updates are infrequent (workshop or programmed service), whole-ECU reflash is acceptable, or bootloader and A/B strategy are already fixed by the OEM | Frequent feature and security updates, per-cluster rather than whole-ECU activation, OTA campaigns, and rollback are required | [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |
| **Communication paradigm** | Signal-based RTE and COM, PDUs, network management; CAN, LIN, FlexRay; Ethernet with SOME/IP and (since R22-11) DDS; static configuration | Service-oriented `ara::com` proxy/skeleton API; SOME/IP, DDS, IPC, and signal-based network bindings; dynamic `FindService` and subscription; runtime service discovery | The interface is periodic signals, local bus I/O, gateway routing, or static SOME/IP; most peers are Classic ECUs | Peers are services with runtime discovery, publish-subscribe, or client-server calls; high-bandwidth Ethernet and cross-ECU or off-board integration dominate | [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf), [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) |
| **Compute profile and software** | Single- or multi-core MCU; C language; static linking and generated configuration; bounded memory; no standard POSIX process model | SoC with MMU; C++ (C++17 minimum as of R25-11); POSIX PSE51 interface; parallel threads; dynamic configuration; C++ libraries | Control algorithms, signal conditioning, actuator drivers, and small state machines dominate | Sensor fusion, perception, planning, AI inference, diagnostics and vehicle APIs, media, and cloud-connected services dominate | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [AP SWS OSI R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) |

### 2.2 Fast selection table

| Question | If yes | If no |
|---|---|---|
| Is there a closed-loop control or safety function with hard deadlines measured in milliseconds or less? | Start with **Classic**; consider Adaptive only for the non-critical part | Continue |
| Does the function need direct MCU peripherals (ADC, PWM, CAN, LIN) or very low power and cost? | **Classic** | Continue |
| Does the function need an SoC with MMU, high compute, GPU/NPU, C++ libraries, or containers? | **Adaptive** | Continue |
| Is the dominant interaction dynamic services, publish-subscribe, or cloud/off-board data? | **Adaptive** | Continue |
| Must individual applications or software clusters be updated and rolled back without reflashing the whole ECU? | **Adaptive** | Continue |
| Is the ECU a mixed-criticality SoC hosting QM and ASIL functions together? | **Hybrid**: certified hypervisor with Adaptive and, where needed, a Classic or RTOS guest | Run the weighted scorecard in Section 4 and confirm the result with safety and timing analysis |

### 2.3 Reality check on the "either/or" framing

- AUTOSAR states the Adaptive Platform was specified because the Classic Platform cannot fulfil the needs of high-performance, frequently updated software; it does not replace Classic ([AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- KPIT describes a central-computer-based zone architecture with Classic for reliable hard real-time ECUs, Adaptive for performance ECUs, and lightweight AUTOSAR for I/O concentrators. It describes a lightweight AUTOSAR ECU with "250 KB" of memory as an example *(vendor claim)* ([KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)).
- Green Hills and SYSGO describe platforms where Adaptive runs alongside Classic or other operating systems under a separation kernel or hypervisor, confirming that the real choice is often a split architecture rather than one platform for the whole vehicle ([Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive)).

## 3. Criterion Deep Dives

### 3.1 Determinism and timing

- **Classic** adapts to deterministic timing through static configuration: tasks, priorities, interrupts, and schedule tables are fixed at build time, and the OS timing protection detects execution-time and arrival-rate violations ([CP SWS OS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf), [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- **Adaptive** runs processes on a POSIX OS. Real-time priorities exist, and implementers may add policies such as `SCHED_DEADLINE`, but the standard no longer requires deterministic execution and the platform shares hardware with other processes, the OS, and possibly other guests ([AP SWS OSI R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- **Engineering rule of thumb** *(assumption)*: if a missed deadline is a safety goal or causes a safety mechanism to activate, put the function on Classic, or give it a dedicated safety-certified RTOS or hypervisor partition on the SoC. If the deadline is a performance target with graceful degradation, Adaptive is viable.

### 3.2 ASIL and safety

- Classic is described as a reliable choice for safety-related applications and provides OS-Application memory protection, timing protection, and WdgM supervision ([Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf), [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Adaptive specifies safety mechanisms (process isolation, PHM supervision, EM and SM at the highest integrity level), but the standard itself carries no ASIL rating ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Certified OS and hypervisor products are available for Adaptive (for example PikeOS-based and INTEGRITY-based combinations), and industry sources describe QM/ASIL co-existence on HPCs ([Vector and SYSGO](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html)).
- A 2025 SAE paper reports that freedom from interference in live Adaptive projects remains challenging for memory, timing, and execution on shared hardware ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)). Treat "ASIL-D on Adaptive" as a platform-and-project claim that needs a safety case, not as a property of the AUTOSAR standard.

### 3.3 Hardware and compute

- Classic is built around a microcontroller with integrated peripherals and on-chip memory; this gives fast boot, deterministic I/O, and cost efficiency ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)).
- Adaptive targets microprocessor-based systems and explicitly aims to support high-performance computing platforms, multi-core processors, and virtualized environments ([AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- Decision rule: an MMU, large memory, and POSIX/C++ ecosystem pull the design to Adaptive; direct MCU peripheral access, low power, and cost pull it to Classic.

### 3.4 Update model

- **Classic**: UDS services 0x34, 0x36, and 0x37 move data into flash, 0x31 routines erase and verify, 0x11 resets the ECU, and 0x27 controls access. The detailed sequence and security are OEM-specific; update granularity is usually the ECU or a memory region ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- **Adaptive**: UCM manages Software Clusters as update units, checks resources, activates or rolls back, and reports versions; V-UCM orchestrates a vehicle campaign with a vehicle check before commit ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- UNECE R156 requires the vehicle to restore the previous version or enter a safe state after a failed or interrupted update and to verify update authenticity and integrity; this pushes both platforms toward signed packages and robust rollback ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

### 3.5 Communication paradigm

- **Classic**: signal-based COM and RTE are the core, with SOME/IP for service-oriented Ethernet and a DDS BSW module since R22-11 ([CP SWS SOME/IP Transformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf), [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)).
- **Adaptive**: `ara::com` is service-oriented from design to runtime, with network bindings for SOME/IP, DDS, IPC, and signal-based communication ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- Because both platforms implement SOME/IP and DDS, protocol choice alone does not decide the platform. The deciding factors are **dynamic discovery and flexible deployment** on one side, and **static, deterministic signal routing** on the other.

### 3.6 Compute and development model

- Classic is C-based, statically configured, and tightly scoped; the RTE and BSW configuration are generated per ECU ([AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- Adaptive is C++ and POSIX based, with functional clusters, manifests, and libraries; applications can use modern C++ and POSIX threading, and hardware acceleration is an explicit design goal ([AP SWS OSI R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- Team skills matter: Classic requires AUTOSAR configuration, MCAL, and embedded C expertise; Adaptive requires POSIX, C++, service design, and often Linux or hypervisor skills *(assumption)*.

## 4. Decision Procedure and Scoring

### 4.1 Step-by-step procedure

1. **Classify the function**: control loop, sensing or actuation, service or data processing, gateway, diagnostics, or update orchestration.
2. **Check hard disqualifiers**:
   - Direct MCU peripherals and no MMU -> Classic.
   - Hard real-time safety loop without a hypervisor or RTOS partition -> Classic.
   - High-compute perception, planning, LLM or AI inference, or container workloads -> Adaptive.
3. **Score the six criteria** with the table in Section 4.2.
4. **Identify data flows** to other ECUs: signal-based and CAN/LIN peers favour Classic or a gateway; service-oriented Ethernet peers favour Adaptive.
5. **Check update and certification** constraints: OTA rollback scope, ASIL decomposition, hypervisor availability, and UNECE R155 and R156 evidence.
6. **Decide the split**: choose Classic, Adaptive, or a hybrid pattern (Section 5), then allocate interfaces and budgets.

### 4.2 Illustrative weighted scorecard

Scores 0-3 per criterion *(the weights and scores are illustrative; derive project-specific weights from safety goals and business needs - assumption)*:

| Criterion | Weight *(illustrative)* | Score guidance |
|---|---|---|
| Determinism and hard timing | 3 | 3 = hard real-time safety-relevant; 0 = best effort |
| ASIL and safety architecture | 3 | 3 = ASIL C/D actuation on MCU; 0 = QM only |
| Hardware and I/O | 2 | 3 = MCU peripherals and low cost; 0 = SoC compute heavy |
| Update model | 2 | 3 = per-cluster OTA with rollback; 0 = whole-ECU workshop reflash |
| Communication paradigm | 2 | 3 = dynamic services and discovery; 0 = static signals |
| Compute profile | 2 | 3 = high compute, C++ and POSIX needed; 0 = simple control |

Total the Classic-leaning and Adaptive-leaning scores separately. A narrow gap (for example less than 20 percent, illustrative) is a signal to evaluate a hybrid pattern rather than forcing one platform.

### 4.3 Common anti-patterns

- **"Adaptive is modern, so use it for everything."** Adaptive has no standardized deterministic execution guarantee and is not a replacement for Classic for hard real-time control ([AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- **"Classic cannot do Ethernet services."** Classic has SOME/IP and DDS support; it can serve SOME/IP services without moving to Adaptive ([CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)).
- **"Add a hypervisor and ASIL is solved."** Shared caches, memory bandwidth, and device assignment still need a freedom-from-interference argument ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)).
- **"Signal mapping is just a gateway setting."** S2S mapping must preserve signal semantics, update rates, timeouts, and E2E protection; it needs an explicit specification and tests ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).

## 5. Hybrid and Split Patterns

| Pattern | Structure | Best for | Main risks |
|---|---|---|---|
| Safety island plus Adaptive HPC | Classic or an RTOS safety island handles hard real-time I/O and actuation; Adaptive on the same SoC or a separate SoC handles services | Central HPC with mixed criticality | Interference on shared hardware, certification of the hypervisor and OS, complex end-to-end timing |
| Central HPC plus Classic zone ECUs | Adaptive on the central computer; Classic zone ECUs bundle CAN/LIN/FlexRay I/O and connect over Ethernet | Zonal E/E architectures | Gateway latency, signal-to-service mapping effort, time synchronization, diagnostic routing |
| Classic gateway plus Adaptive consumer | Classic ECU with SOME/IP and S2S translation exposes signals as services to Adaptive clients | Incremental migration with existing Classic ECUs | SOME/IP configuration complexity, service versioning, discovery timing |
| Hypervisor-hosted combination | One SoC hosts an Adaptive guest (Linux or QNX) and a Classic or RTOS guest under a certified hypervisor | Consolidating ECUs on one high-performance SoC | Hypervisor cost and certification, device pass-through, boot-time coordination |

Sources: [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf), [Vector and SYSGO](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html), [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf).

The coexistence details are in [coexistence-in-zonal.md](coexistence-in-zonal.md).

## 6. Key Requirement Categories

IDs are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Platform choice per function, service interface, state and mode behaviour, gateway mapping | REQ-MW-SEL-001, REQ-MW-SEL-002 |
| Performance and timing | End-to-end latency, jitter, startup time, gateway forwarding time, discovery time | REQ-MW-SEL-010, REQ-MW-SEL-011 |
| Safety | ASIL allocation, freedom from interference, supervision coverage, safe reaction to platform faults | REQ-MW-SEL-020, REQ-MW-SEL-021 |
| Security | Secure boot, signed packages, SecOC or TLS, access control, key management | REQ-MW-SEL-030 |
| Diagnostics and configuration | UDS and SOVD coverage, DTC ownership, manifest configuration, variant handling | REQ-MW-SEL-040 |
| Update | Update granularity, A/B or in-place strategy, rollback, vehicle check before commit | REQ-MW-SEL-050 |
| Interface | Signal-to-service mapping, SOME/IP or DDS binding, service versioning, time base | REQ-MW-SEL-060 |
| Environmental | MCU or SoC thermal and supply constraints, power modes, wakeup behaviour | REQ-MW-SEL-070 |

## 7. Key Scenario Categories

| Scenario class | Example decision scenario | Outcome |
|---|---|---|
| Normal operation | New braking control function with a hard safety deadline | Classic on a safety MCU, or a certified RTOS guest under a hypervisor |
| Normal operation | New parking-spot visualisation service consuming vehicle data from several ECUs | Adaptive on an HPC with `ara::com` over SOME/IP or DDS |
| Boundary | An Adaptive perception pipeline occasionally misses a 30 ms target *(illustrative)* | Acceptable only if the safety concept tolerates degradation and the deadline is not a safety goal |
| Safety failure | QM logging process on the same SoC corrupts memory of an ASIL process | Must be prevented by OS and hypervisor isolation; if not provable, separate the functions onto different ECUs |
| Update failure | OTA update of an Adaptive Software Cluster fails verification | UCM rolls back through State Management; Classic ECUs in the same campaign are restored through UDS reflash or kept unchanged |
| Network loss | Adaptive HPC loses the service offer from a Classic zone ECU | Service handle becomes invalid; application falls back to cached or default values; DTC and degraded mode follow |
| Mixed criticality | One SoC must host both QM infotainment and ASIL AEB | Hypervisor-separated guests with dedicated cores and memory, validated end to end |

## 8. Decision Diagrams

### 8.1 Platform selection flowchart

```mermaid
flowchart TD
    START["New vehicle function or ECU"] --> Q1{"Hard real-time safety loop with MCU peripherals?"}
    Q1 -->|Yes| CP["Classic AUTOSAR candidate"]
    Q1 -->|No| Q2{"Needs SoC compute, MMU, C++ libraries, or containers?"}
    Q2 -->|Yes| AP["Adaptive AUTOSAR candidate"]
    Q2 -->|No| Q3{"Needs dynamic service discovery or per-cluster OTA?"}
    Q3 -->|Yes| AP
    Q3 -->|No| Q4{"Runs on CAN, LIN, or static signals with low cost target?"}
    Q4 -->|Yes| CP
    Q4 -->|No| HYB["Evaluate hybrid pattern"]
    CP --> CHECK["Score six criteria and check certification"]
    AP --> CHECK
    HYB --> CHECK
    CHECK --> DONE["Record platform decision and interfaces"]
```

### 8.2 Hybrid split pattern

```mermaid
flowchart LR
    SENS["Sensors and actuators"] --> ZCU["Classic AUTOSAR zonal ECU: I/O, control, safety supervision"]
    ZCU <-->|"CAN FD and LIN"| SENS
    ZCU <-->|"Ethernet: SOME/IP, DDS, gPTP"| HPC["Adaptive AUTOSAR HPC: services, planning, updates"]
    HPC --> CLOUD["Vehicle backend over HTTPS"]
    HPC --> HMI["HMI and connectivity clients"]
```

## 9. Open Questions and Research Gaps

- **Quantitative crossover point** - at which compute load, deadline tightness, and update frequency does Adaptive become cheaper than adding a Classic ECU, or vice versa? Public cost and timing data are scarce.
- **ASIL-D Adaptive evidence** - certified Adaptive stacks and hypervisors exist, but the project-specific work to prove freedom from interference is not widely published.
- **Signal-to-service cost** - the effort of mapping large Classic signal sets to services, including E2E and timing preservation, is not publicly benchmarked.
- **Update campaign across both platforms** - V-UCM coordinates UCM instances, while Classic ECUs are flashed through UDS; the AUTOSAR documents reviewed here do not define one unified campaign manager for both. How OEMs integrate Classic flashing into an Adaptive campaign is project-specific and should be made explicit in the requirements.
- **Release drift** - requirements and supported bindings change between annual releases (for example C++17 in R25-11 and CAPI in R26-11); a decision made on R24-11 documentation must be re-checked against the target release ([AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Classic AUTOSAR Platform](classic-autosar.md)
- [Adaptive AUTOSAR Platform](adaptive-autosar.md)
- [Service-Oriented Communication](service-oriented-communication.md)
- [Execution, Health Management, and Update](execution-and-health-management.md)
- [Coexistence in Zonal and Central-HPC Architectures](coexistence-in-zonal.md)
- [Spec Kit + V-Model Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Tightly coupled closed-loop control stays on Classic, while loosely coupled and dynamically communicating functions suit Adaptive | [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [AUTOSAR AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) | Independent industry sources align with AUTOSAR positioning; accessed 2026-12-25 |
| Adaptive is not as deterministically capable as Classic out of the box; deterministic execution requirements were obsoleted in R23-11 and removed in R24-11 | [AP SWS EM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive) | Normative change plus vendor statement; accessed 2026-12-25 |
| Neither platform architecture carries an ASIL rating by itself; certification comes from the implemented OS, hypervisor, hardware, and safety case | [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074) | Normative and peer-reviewed problem statement; accessed 2026-12-25 |
| Classic supports SOME/IP and DDS as well as signal-based COM, so Ethernet service support alone does not decide the platform | [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf), [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf) | Normative plus vendor confirmation; accessed 2026-12-25 |
| Adaptive supports per-Software-Cluster update and rollback through UCM and vehicle campaign orchestration through V-UCM | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd/) | Normative; accessed 2026-12-25 |

## References

1. AUTOSAR, *Classic Platform* - https://www.autosar.org/standards/classic-platform (accessed 2026-12-25)
2. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
3. AUTOSAR, *Adaptive Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
4. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
5. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
6. AUTOSAR, *Explanation of Layered Software Architecture R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-25)
7. AUTOSAR, *Specification of Operating System R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf (accessed 2026-12-25)
8. AUTOSAR, *Specification of Watchdog Manager R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf (accessed 2026-12-25)
9. AUTOSAR, *Specification of Operating System Interface R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf (accessed 2026-12-25)
10. AUTOSAR, *Specification of Execution Management R23-11* - https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
11. AUTOSAR, *Specification of Execution Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
12. AUTOSAR, *Specification of Platform Health Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf (accessed 2026-12-25)
13. AUTOSAR, *Specification of Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
15. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
17. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
18. AUTOSAR, *Specification of Service Discovery R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf (accessed 2026-12-25)
19. AUTOSAR, *Specification of SOME/IP Transformer R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf (accessed 2026-12-25)
20. AUTOSAR, *Specification of Data Distribution Service in Classic Platform R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf (accessed 2026-12-25)
21. AUTOSAR, *Safety Requirements for AUTOSAR Adaptive Platform and AUTOSAR Classic Platform R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
22. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
23. Vector Informatik, *SOA Software Architecture: Bridging the Gap Between AUTOSAR Classic and Adaptive Systems* - https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf (accessed 2026-12-25)
24. KPIT, *Design And Configure Systems Where Adaptive & Classic AUTOSAR Co-Exist* - https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/ (accessed 2026-12-25)
25. SYSGO, *Tackling Mixed-Criticality for Automotive* - https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive (accessed 2026-12-25)
26. Vector Informatik and SYSGO, *Joint venture press release for AUTOSAR Adaptive* - https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf (accessed 2026-12-25)
27. Green Hills Software, *Scalable Safe and Secure Support for AUTOSAR Adaptive* - https://ghs.com/news/20201022_autosar_adaptive.html (accessed 2026-12-25)
28. SAE International, *Freedom from Interference Challenges for Adaptive Autosar Based Platform* - https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074 (accessed 2026-12-25)
29. Bosch, *The next step in E/E architectures* - https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf (accessed 2026-12-25)
30. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
31. ASAM, *ASAM SOVD* - https://www.asam.net/standards/detail/sovd/ (accessed 2026-12-25)
