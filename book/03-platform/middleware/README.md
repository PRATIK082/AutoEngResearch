# Platform Middleware: Classic and Adaptive AUTOSAR

This folder is the middleware section of the platform layer (`book/03-platform/`). It explains how automotive software is executed, how software components and services communicate, how faults and updates are managed, and how Classic AUTOSAR and Adaptive AUTOSAR coexist in zonal and central-HPC vehicle architectures.

**Evidence notation used across this folder**

- **Normative** - an AUTOSAR specification, ISO standard, UNECE regulation, or OMG/ASAM specification statement.
- **Vendor/industry** - a vendor, supplier, or industry publication describing practice.
- **Assumption** - an engineering estimate by this handbook, always labelled *(assumption)* or *(illustrative)* for example values.

Every page was checked against public sources on **2026-12-25**.

## 1. Scope

**In scope**

- The two AUTOSAR software platforms for ECUs: the Classic Platform (CP) on microcontrollers and the Adaptive Platform (AP) on microprocessor-based machines ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- The middleware building blocks between the vehicle E/E architecture and application functions: runtime environments, communication middleware, execution and state management, health supervision, diagnostics, and update management.
- Engineering selection guidance, failure behaviour, and the integration patterns used when both platforms share one vehicle.

**Out of scope (owned by companion areas in `book/03-platform/`)**

- Operating system kernels and hypervisor products in depth (`book/03-platform/os-and-hypervisor/`).
- ECU hardware selection and HPC board design (`book/03-platform/hpc/`).
- Diagnostic protocol details beyond the middleware view (`book/03-platform/diagnostics/`).
- OTA backend and campaign operations in depth (`book/03-platform/ota/`).
- Domain functions such as body, chassis, or ADAS behaviour (`book/02-domains/`).

**Release baseline.** AUTOSAR publishes annual November releases. The AUTOSAR website lists **R26-11** as the current release for both Classic and Adaptive at the time of writing ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)). This folder references documents from the **R20-11, R21-11, R22-11, R23-11, R24-11, R25-11, and R26-11** release series and states the referenced release for every release-specific claim. Where a statement is tied to one release, treat it as "as of the referenced release" and re-check the specification of the project's target release.

## 2. Components

The platform layer can be read as seven middleware concerns. Each concern has a Classic answer, an Adaptive answer, and an owning page in this folder.

| Concern | Classic AUTOSAR (microcontroller) | Adaptive AUTOSAR (POSIX machine) | Owning page |
|---|---|---|---|
| Software structure | Application SWCs on the Runtime Environment (RTE) above Basic Software (BSW) layers ([AUTOSAR CP](https://www.autosar.org/standards/classic-platform)) | Adaptive Applications in C++ above functional clusters and a POSIX OS ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)) | [classic-autosar.md](classic-autosar.md), [adaptive-autosar.md](adaptive-autosar.md) |
| Communication | RTE ports, COM signals and PDUs; SOME/IP, DDS, and DoIP over Ethernet; CAN, LIN, FlexRay | `ara::com` with SOME/IP, DDS, IPC, and signal-based network bindings | [service-oriented-communication.md](service-oriented-communication.md) |
| Execution and state | AUTOSAR OS, RTE, ECU State Manager (EcuM), Basic Software Mode Manager (BswM) | Execution Management (`ara::exec`), State Management (`ara::sm`), Function Groups | [execution-and-health-management.md](execution-and-health-management.md) |
| Health supervision | Watchdog Manager (WdgM) with WdgIf and watchdog driver | Platform Health Management (`ara::phm`) and hardware watchdog | [execution-and-health-management.md](execution-and-health-management.md) |
| Diagnostics | Dcm, Dem, FiM, DoIP; UDS over CAN, LIN, and Ethernet | Diagnostic Management (`ara::diag`) with UDS and SOVD, one diagnostic server per Software Cluster | [service-oriented-communication.md](service-oriented-communication.md), [execution-and-health-management.md](execution-and-health-management.md) |
| Update | UDS flash programming through a bootloader; OTA is OEM-integrative | UCM (`ara::ucm`) and V-UCM (`ara::vucm`) for software clusters, activation, and rollback | [execution-and-health-management.md](execution-and-health-management.md) |
| Cross-platform integration | Gateways, signal-to-service translation, SOME/IP, gPTP time sync, DoIP routing | Signal-based network bindings, `ara::tsync`, SOVD Gateway and DoIP routing | [coexistence-in-zonal.md](coexistence-in-zonal.md) |

**Page index**

| Page | Question it answers |
|---|---|
| [classic-autosar.md](classic-autosar.md) | How does a Classic AUTOSAR ECU boot, schedule runnables, communicate, supervise itself, and get reflashed? |
| [adaptive-autosar.md](adaptive-autosar.md) | What are the Adaptive functional clusters, manifests, lifecycle, and safety mechanisms? |
| [classic-vs-adaptive.md](classic-vs-adaptive.md) | Which platform should own a function, using determinism, ASIL, hardware, update, communication, and compute criteria? |
| [service-oriented-communication.md](service-oriented-communication.md) | How do SOME/IP, SOME/IP-SD, DDS, IPC, DoIP, and REST/HTTP work and when are they used? |
| [execution-and-health-management.md](execution-and-health-management.md) | How do execution, state, health, watchdog supervision, and UCM/OTA work together? |
| [coexistence-in-zonal.md](coexistence-in-zonal.md) | How do Classic and Adaptive share a zonal or central-HPC vehicle through gateways, S2S mapping, time sync, and diagnostics? |

## 3. Platform Choices

Three background facts drive nearly every platform decision:

1. **Classic AUTOSAR targets deeply embedded, hard real-time ECUs on microcontrollers.** AUTOSAR introduced it in 2003; it provides a static, layered architecture with an OSEK-based OS, RTE, and BSW ([arXiv 2506.05822](https://arxiv.org/html/2506.05822), [AUTOSAR CP](https://www.autosar.org/standards/classic-platform)).
2. **Adaptive AUTOSAR targets microprocessor-based ECUs with high performance and flexible software configuration.** AUTOSAR introduced it in 2017 for use cases such as highly automated driving and high-speed on- and off-board communication; it is not intended to replace Classic ([AUTOSAR AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [arXiv 2506.05822](https://arxiv.org/html/2506.05822)).
3. **The platforms are designed to coexist.** The Adaptive Platform provides signal-to-service translation for integrating Classic subsystems, and AUTOSAR states that both platforms can operate side by side ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR AP EXP Platform Design R19-11](https://www.autosar.org/fileadmin/standards/R19-11/AP/AUTOSAR_EXP_PlatformDesign.pdf)).

| Choice axis | Classic AUTOSAR | Adaptive AUTOSAR |
|---|---|---|
| Target hardware | Microcontroller-based ECU | Microprocessor-based ECU, multi-core SoC, virtualized machine |
| Operating environment | AUTOSAR OS (OSEK/VDX lineage) with static configuration | POSIX OS, PSE51 recommended for safety-relevant real-time systems; Linux, QNX, or other POSIX variants |
| Language | C | C++ (C++14 in earlier releases, minimum C++17 as of R25-11) |
| Communication model | Signal-based RTE/COM, with SOME/IP and DDS options | Service-oriented `ara::com`, with signal-based bindings for Classic interworking |
| Update model | UDS-based reprogramming through a bootloader | Software Cluster updates through UCM, orchestrated by V-UCM for a vehicle campaign |
| Typical ownership | Hard real-time control, I/O, safety-critical actuation | ADAS/AD, domain and central HPC, connectivity, vehicle APIs, OTA orchestration |

Sources: [AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AP RS General R21-11](https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_RS_General.pdf). The detailed decision procedure is in [classic-vs-adaptive.md](classic-vs-adaptive.md).

**R26-11 direction.** The AUTOSAR R26-11 Release Event presents the AUTOSAR Common Adaptive Platform Implementation (CAPI) as one common implementation of the Adaptive Platform. AUTOSAR states that CAPI does not connect Classic and Adaptive directly; SOME/IP, gPTP, UDS/SOVD, and E2E still rely on the existing standards ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)). Treat CAPI as an implementation and integration initiative, not as a replacement for middleware standards.

## 4. Safety and Security

**Safety**

- **Classic**: the AUTOSAR OS protects applications through memory protection and timing protection, and the Watchdog Manager inherits at least the highest ASIL of the software components it supervises ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)). AUTOSAR itself does not assign ASIL ratings to its requirements; certification depends on the implemented platform, hardware, and the OEM safety case.
- **Adaptive**: AUTOSAR requires the OS to isolate processes, requires Execution Management to be developed at least at the highest safety integrity level of any process it supports, and provides Platform Health Management for alive, deadline, and logical supervision ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [AP EXP SW Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- **Mixed criticality**: QM and ASIL software on one SoC needs isolation through memory partitioning, scheduling and timing protection, and often a safety-certified hypervisor. Industry publications report certified hypervisors (for example PikeOS, INTEGRITY) and QM/ASIL co-existence on Adaptive HPCs ([Vector and SYSGO press release](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html)). A 2025 SAE paper still lists freedom-from-interference gaps in real Adaptive projects, especially around shared memory hierarchy and timing ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)).

**Security**

- SecOC and Crypto stacks exist on both platforms. On Adaptive, AUTOSAR specifies MACsec, IPsec, DDS Security, and `ara::crypto` ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- Classic Ethernet can be protected with Secure Onboard Communication (SecOC), which moved to the Foundation standard in R25-11 ([CP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf)).
- The Adaptive functional cluster for Identity and Access Management (`iam`) was removed in R23-11, so identity and access management must be designed per project or vendor ([AP List of Functional Clusters R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_FunctionalClusterList.pdf)).
- Regulatory context: UNECE R155 requires a Cyber Security Management System, and UNECE R156 requires a Software Update Management System ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)). ISO/SAE 21434 is the engineering process standard commonly used to satisfy R155.

## 5. Diagnostics and Update

**Diagnostics**

- **UDS (ISO 14229-1)** is the baseline diagnostic service layer on both platforms. On Classic, the Diagnostic Communication Manager (Dcm) is network-independent and works through the PDU Router; the Diagnostic Event Manager (Dem) stores events and DTCs ([AUTOSAR CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Dem R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf)).
- **DoIP (ISO 13400-2)** carries UDS over Ethernet, typically on TCP and UDP port 13400, with vehicle discovery and routing activation before diagnostic messages ([AUTOSAR CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).
- **Adaptive Diagnostic Management** supports UDS and ASAM SOVD 1.0.0, with DoIP or a custom transport for UDS and HTTP/REST for SOVD. It instantiates one diagnostic server per Software Cluster, each with its own diagnostic address, and uses the Diagnostic Extract Template (DEXT) as configuration input ([AUTOSAR AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd/)).
- **SOVD** is a self-describing HTTP/REST API for remote, proximity, and in-vehicle diagnostics of HPCs and Classic ECUs; UDS is a subset and ODX is not required on the client side ([ASAM SOVD](https://www.asam.net/standards/detail/sovd/), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).

**Update**

- **Classic**: software is reflashed through UDS programming services (session control, security access, erase routine, RequestDownload, TransferData, RequestTransferExit, integrity check, ECU reset). The exact sequence and routines are OEM-specific ([AUTOSAR CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- **Adaptive**: UCM receives and buffers update packages, validates resources, activates or rolls back Software Clusters, and reports versions; V-UCM coordinates an update campaign across UCMs in the vehicle ([AUTOSAR AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AUTOSAR AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Regulatory expectation**: UNECE R156 requires the vehicle to restore the previous version or enter a safe state after a failed or interrupted update, to have sufficient power for the update, and to protect update authenticity and integrity ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

## 6. Requirements Categories

The platform requirements below use proposed handbook IDs `REQ-MW-*` that are local to this middleware section and are not normative AUTOSAR requirement IDs.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Platform services required by the function: startup, service discovery, diagnostics, update | REQ-MW-CP-001, REQ-MW-AP-001, REQ-MW-SOA-001 |
| Performance and timing | Task periods, end-to-end latency, jitter, service discovery timing, update duration budget | REQ-MW-CP-010, REQ-MW-SOA-010, REQ-MW-EHM-010 |
| Safety | Freedom from interference, supervision of checkpoints, safe reaction to watchdog or supervision failure | REQ-MW-CP-020, REQ-MW-AP-020, REQ-MW-EHM-020 |
| Security | Secure boot, SecOC, TLS, access control, signed and encrypted update packages | REQ-MW-AP-030, REQ-MW-SOA-030, REQ-MW-EHM-030 |
| Diagnostics and configuration | UDS services, DTC storage, DoIP routing, SOVD resources, manifest and variant configuration | REQ-MW-CP-040, REQ-MW-AP-040, REQ-MW-COEX-040 |
| Update | Package authentication, activation, rollback, version reporting, power preconditions | REQ-MW-EHM-050, REQ-MW-COEX-050 |
| Interface | Signal-to-service mapping, service interface versioning, cross-platform gateway behaviour | REQ-MW-COEX-060, REQ-MW-SOA-060 |
| Environmental and EMC | Temperature and supply ranges for the ECU; not a software middleware requirement but a constraint on update and startup behaviour | REQ-MW-CP-070 |

## 7. Scenarios

| Scenario class | Example platform scenario | Where it is covered |
|---|---|---|
| Normal operation | Classic ECU boots, starts runnables through the RTE, and serves a SOME/IP service | [classic-autosar.md](classic-autosar.md) |
| Normal operation | Adaptive Machine starts Execution Manager, State Management activates a Function Group, and service discovery connects a client | [adaptive-autosar.md](adaptive-autosar.md), [execution-and-health-management.md](execution-and-health-management.md) |
| Boundary and timing | A cyclic task overruns its budget or a service offer expires at TTL zero | [classic-autosar.md](classic-autosar.md), [service-oriented-communication.md](service-oriented-communication.md) |
| Health failure | A supervised application misses checkpoints; PHM reports to State Management; recovery or watchdog reset follows | [execution-and-health-management.md](execution-and-health-management.md) |
| Network loss | SOME/IP-SD stops receiving offers; DDS discovery loses a participant; gPTP sync is lost | [service-oriented-communication.md](service-oriented-communication.md), [coexistence-in-zonal.md](coexistence-in-zonal.md) |
| Diagnostics | External tester discovers the vehicle over DoIP, activates routing, and reaches a CAN ECU through a zonal gateway | [coexistence-in-zonal.md](coexistence-in-zonal.md), [service-oriented-communication.md](service-oriented-communication.md) |
| Update | OTA campaign transfers packages, activates them, fails verification on one ECU, and rolls back | [execution-and-health-management.md](execution-and-health-management.md) |
| Coexistence | Adaptive HPC consumes a body signal from a Classic zone ECU through signal-to-service translation | [coexistence-in-zonal.md](coexistence-in-zonal.md) |

## 8. Diagrams

The diagram below is the reading map for the whole platform layer. It shows the Classic stack on a microcontroller and the Adaptive stack on a POSIX machine, joined by the vehicle Ethernet backbone.

```mermaid
flowchart LR
    subgraph CP["Classic AUTOSAR ECU on a microcontroller"]
        SWC["Application SWCs"]
        RTE["Runtime Environment"]
        BSW["Basic Software: OS, COM, DCM, DEM, WdgM, NvM, EcuM, BswM"]
        MCAL["ECU abstraction, MCAL, and drivers"]
        SWC --> RTE --> BSW --> MCAL
    end
    subgraph AP["Adaptive AUTOSAR ECU on a POSIX machine"]
        AA["Adaptive Applications in C++"]
        FC["Functional Clusters: ara::com, exec, sm, phm, diag, ucm, per"]
        OSI["Operating System Interface and POSIX OS"]
        AA --> FC --> OSI
    end
    ETH["Automotive Ethernet backbone with gateways"]
    CAN["CAN, LIN, and sensor and actuator I/O"]
    MCAL --> CAN
    BSW <-->|"SOME/IP, DDS, DoIP, gPTP"| ETH
    FC <-->|"SOME/IP, DDS, DoIP, gPTP"| ETH
```

Reading notes:

- The Classic arrow chain is layered; the Adaptive functional clusters sit between the application and the OS without forming layers among themselves ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- The Ethernet link carries both service-oriented traffic (SOME/IP, DDS) and diagnostic traffic (DoIP), plus time synchronization (gPTP).
- A domain or zonal architecture places these ECUs on an Ethernet backbone with local CAN/LIN subnets; see [coexistence-in-zonal.md](coexistence-in-zonal.md).

Each page in this folder contains at least one further Mermaid block or sequence diagram for its own mechanisms.

## 9. Open Questions

- **CAPI scope and maturity** - AUTOSAR positions CAPI (R26-11) as one common Adaptive Platform implementation, but states it does not itself connect Classic and Adaptive; how much integration work CAPI removes for a mixed-platform OEM project is still project evidence to collect ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).
- **Determinism of Adaptive in real projects** - AUTOSAR removed the deterministic execution requirements from Execution Management in R24-11; how projects achieve bounded latency with Linux, QNX, TSN, and hypervisors needs measured evidence ([AP SWS EM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- **SOVD adoption on Classic ECUs** - SOVD is native in the Adaptive Diagnostic Management, while Classic ECUs use UDS and require SOVD-to-UDS translation; how far that translation is standardized and deployed is open ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).
- **DDS versus SOME/IP at vehicle scale** - both are standardized, but public quantitative comparisons of latency, discovery load, and QoS behaviour on zonal backbones are scarce.
- **Mixed-criticality certification evidence** - hypervisors and OS vendors publish ASIL capabilities, but project-specific freedom-from-interference evidence for shared caches, memory bandwidth, and time synchronization remains hard ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)).
- **Signal-to-service mapping scale** - the signal-based network bindings and S2S translation are specified, but tool support and the effort of mapping thousands of signals are not publicly benchmarked.

## 10. Related Links

**Pages in this folder**

- [classic-autosar.md](classic-autosar.md) - Classic AUTOSAR architecture, OS, RTE, BSW, boot and flash, SOME/IP and DDS support.
- [adaptive-autosar.md](adaptive-autosar.md) - Adaptive AUTOSAR functional clusters, POSIX and C++, manifests, lifecycle, and safety.
- [classic-vs-adaptive.md](classic-vs-adaptive.md) - decision table and decision procedure with determinism, ASIL, hardware, update model, communication paradigm, and compute criteria.
- [service-oriented-communication.md](service-oriented-communication.md) - SOME/IP, SOME/IP-SD, DDS, IPC, DoIP overview, REST/HTTP, and protocol selection.
- [execution-and-health-management.md](execution-and-health-management.md) - execution and state management, PHM, watchdog supervision, UCM/V-UCM, and OTA.
- [coexistence-in-zonal.md](coexistence-in-zonal.md) - zonal and central-HPC coexistence, gateways, signal-to-service mapping, time sync, and diagnostics.

**Companion platform areas (paths for orientation)**

- `book/03-platform/os-and-hypervisor/` - OS kernels, hypervisors, and mixed-criticality partitioning.
- `book/03-platform/hpc/` - high-performance computer hardware and SoC selection.
- `book/03-platform/diagnostics/` - UDS, DoIP, ODX, and SOVD in depth.
- `book/03-platform/ota/` - OTA backend, campaigns, and vehicle update operations.
- `book/01-vehicle-ee-architecture/` - domain, zonal, and central-HPC E/E architecture context.

**Handbook process and external entry points**

- [Spec Kit + V-Model Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md)
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)
- [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)
- [AUTOSAR Release Event and R26-11 Q&A](https://www.autosar.org/news-events/release-event)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Classic AUTOSAR runs on microcontrollers with application, RTE, and BSW layers; Adaptive runs on POSIX microprocessors with functional clusters | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AP EXP SW Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) | Normative platform descriptions; accessed 2026-12-25 |
| R26-11 is the current release for both platforms | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event) | Verified on the official pages; earlier releases R20-11 to R25-11 are documented in their release overviews; accessed 2026-12-25 |
| Adaptive supports UDS and SOVD, while Classic UDS uses Dcm/Dem and DoIP | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd/) | Cross-checked with an independent standard body for SOVD; accessed 2026-12-25 |
| Adaptive is not a replacement for Classic; the platforms coexist and exchange data through Ethernet protocols and translation mechanisms | [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) | Vendor/industry sources agree with AUTOSAR; accessed 2026-12-25 |
| Update rollback and update authenticity are regulatory expectations, not only design preferences | [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf), [AUTOSAR AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) | Normative regulation plus AUTOSAR specification; accessed 2026-12-25 |

## References

1. AUTOSAR, *Classic Platform* - https://www.autosar.org/standards/classic-platform (accessed 2026-12-25)
2. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
3. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
4. AUTOSAR, *Classic Platform Release Overview R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_TR_ClassicPlatformReleaseOverview.pdf (accessed 2026-12-25)
5. AUTOSAR, *Classic Platform Release Overview R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
6. AUTOSAR, *Classic Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
7. AUTOSAR, *Classic Platform Release Overview R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
8. AUTOSAR, *Adaptive Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
9. AUTOSAR, *Adaptive Platform Release Overview R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
10. AUTOSAR, *Explanation of Adaptive Platform Design R19-11* - https://www.autosar.org/fileadmin/standards/R19-11/AP/AUTOSAR_EXP_PlatformDesign.pdf (accessed 2026-12-25)
11. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
12. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
13. AUTOSAR, *Safety Requirements for AUTOSAR Adaptive Platform and AUTOSAR Classic Platform R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
14. AUTOSAR, *List of Adaptive Platform Functional Clusters R23-11* - https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_FunctionalClusterList.pdf (accessed 2026-12-25)
15. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Diagnostic Event Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-25)
17. AUTOSAR, *Specification of Diagnostic over IP R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf (accessed 2026-12-25)
18. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
19. AUTOSAR, *Explanation of Service-Oriented Vehicle Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf (accessed 2026-12-25)
20. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
21. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
22. AUTOSAR, *Requirements on Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-25)
23. ASAM, *ASAM SOVD - Service-Oriented Vehicle Diagnostics* - https://www.asam.net/standards/detail/sovd/ (accessed 2026-12-25)
24. ISO, *ISO 13400-2:2025 Road vehicles - Diagnostic communication over Internet Protocol (DoIP)* - https://www.iso.org/standard/13400-2 (accessed 2026-12-25)
25. UNECE, *UN Regulation No. 155 - Cyber security and cyber security management system* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
26. UNECE, *UN Regulation No. 156 - Software update and software update management system* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update (accessed 2026-12-25)
27. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
28. Vector Informatik, *SOA Software Architecture: Bridging the Gap Between AUTOSAR Classic and Adaptive Systems* - https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf (accessed 2026-12-25)
29. KPIT, *Design And Configure Systems Where Adaptive & Classic AUTOSAR Co-Exist* - https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/ (accessed 2026-12-25)
30. arXiv, *Towards Mixed-Criticality Software Architectures for Centralized HPC Platforms in Software-Defined Vehicles: A Systematic Literature Review* - https://arxiv.org/html/2506.05822 (accessed 2026-12-25)
31. SAE International, *Freedom from Interference Challenges for Adaptive Autosar Based Platform* - https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074 (accessed 2026-12-25)
32. Vector Informatik and SYSGO, *Joint venture press release for AUTOSAR Adaptive* - https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf (accessed 2026-12-25)
33. Green Hills Software, *Green Hills Software Delivers Scalable Safe and Secure Support for AUTOSAR Adaptive* - https://ghs.com/news/20201022_autosar_adaptive.html (accessed 2026-12-25)
34. AUTOSAR, *Requirements on General Adaptive Platform R21-11* - https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_RS_General.pdf (accessed 2026-12-25)
