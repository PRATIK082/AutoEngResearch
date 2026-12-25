# Adaptive AUTOSAR Platform

The AUTOSAR Adaptive Platform (AP) is the standardized runtime environment for microprocessor-based ECUs, such as domain controllers, central high-performance computers (HPCs), ADAS/AD computers, and connectivity units. It provides a service-oriented runtime named **ARA** (AUTOSAR Runtime for Adaptive Applications), built on a POSIX operating system and C++ ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).

**Release baseline.** AUTOSAR AP is published in annual November releases, for example R20-11, R21-11, R22-11, R23-11, R24-11, R25-11, and R26-11. The AUTOSAR website lists **R26-11** as the current release at the time of writing ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)). Per-release statements are marked "as of the referenced release". As of R25-11 the minimum C++ version is C++17; earlier releases used C++14 as the baseline ([AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AP RS General R21-11](https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_RS_General.pdf)).

**Evidence notation:** Normative = AUTOSAR/ISO/OMG/ASAM/UNECE specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)* or *(illustrative)*.

## 1. Scope and Boundaries

**What the Adaptive Platform owns**

- Standardized functional-cluster APIs, services, and configuration for applications that need high computing power, dynamic communication, flexible deployment, and software updates ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- A service-oriented communication model (`ara::com`) with SOME/IP, DDS, IPC, and signal-based network bindings, so Adaptive applications can interact with each other and with Classic ECUs ([AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- Runtime lifecycle and platform services: execution, state, health, diagnostics, persistency, cryptography, time synchronization, network management, logging, update, and vehicle-level update orchestration ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- Dynamic discovery and creation of communication paths at runtime, in addition to design-time and startup-time configuration ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).

**What the Adaptive Platform does not own**

- Direct sensor and actuator access and hard real-time closed-loop control at microcontroller level. These stay with Classic AUTOSAR or vendor-specific I/O layers ([AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- The POSIX operating system kernel itself. AUTOSAR AP specifies the Operating System Interface (POSIX PSE51 and C++ library), not a new OS kernel ([AP SWS Operating System Interface R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf)).
- The certification of an ASIL-rated product. AUTOSAR provides architecture and requirements, not ASIL-rated implementations; certification is done by platform suppliers and OEMs with their chosen OS, hypervisor, and hardware ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Identity and Access Management: the `iam` functional cluster was removed from the standard in R23-11, so this capability is project- or vendor-specific as of R23-11 and later ([AP List of Functional Clusters R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_FunctionalClusterList.pdf)).

**Boundaries with Classic and the vehicle**

- Adaptive does not replace Classic. AUTOSAR states that the Classic Platform cannot fulfil the needs of computing-intensive, frequently updated software, so Adaptive was added as a second platform ([AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- Where Adaptive applications need Classic signals, the Communication Management signal-based network bindings translate between signal-based and service-oriented communication ([AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)); see [coexistence-in-zonal.md](coexistence-in-zonal.md).

## 2. Architecture and Functional Clusters

The Adaptive Platform is organized into **functional clusters** rather than the vertical layers of Classic AUTOSAR. Functionally, the clusters sit between the operating system and the application; they are grouped logically but do not form layers among themselves ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)). Each cluster exposes a C++ namespace such as `ara::com` and is described in ARXML manifests and manifests (machine, execution, service instance) ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

| Group | Functional cluster | Namespace | Main role | Source |
|---|---|---|---|---|
| Foundation | Core | `ara::core` | Error codes, `Result`, `Future`, `InstanceSpecifier`, library fundamentals | [AP SWS Core R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Core.pdf) |
| Foundation | Communication Management | `ara::com` | Service-oriented communication, proxy/skeleton API, network bindings | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) |
| Foundation | Execution Management | `ara::exec` | Platform initialization, process startup and shutdown, resource configuration | [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf) |
| Foundation | Diagnostic Management | `ara::diag` | UDS and SOVD diagnostic server per Software Cluster | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |
| Foundation | Platform Health Management | `ara::phm` | Alive, deadline, and logical supervision; watchdog control | [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) |
| Foundation | Persistency | `ara::per` | Key-value and file storage in non-volatile memory | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) |
| Foundation | Cryptography | `ara::crypto` | Keys, certificates, encryption, decryption, authentication | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) |
| Foundation | Time Synchronization | `ara::tsync` | Synchronized time bases for distributed applications | [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) |
| Foundation | Network Management | `ara::nm` | Network and partial-network state coordination | [AP SWS Core R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Core.pdf) |
| Foundation | Log and Trace | `ara::log` | Logging and tracing with DLT-compatible context IDs | [AP Functional Cluster Shortnames R22-11](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_TR_FunctionalClusterShortnames.pdf) |
| Foundation | Raw Data Stream | `ara::rds` | Streaming of raw data, for example camera data | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) |
| Foundation | Firewall | `ara::fw` | Network firewall configuration and control | [AP SWS Core R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Core.pdf) |
| Foundation | Intrusion Detection System Manager | `ara::idsm` | Vehicle intrusion detection and reporting | [AP SWS Core R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Core.pdf) |
| Services | State Management | `ara::sm` | Decides and requests Function Group and Machine states | [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) |
| Services | Update and Configuration Management | `ara::ucm` | Software package transfer, processing, activation, rollback | [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) |
| Vehicle services | Vehicle Update and Configuration Management | `ara::vucm` | Coordinates a vehicle-wide update campaign across UCM instances | [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) |
| Vehicle services | Automotive API Gateway | `ara::aag` | Maps vehicle data to VSS and exposes a VISS server to external clients (R24-11) | [AP SWS Automotive API Gateway R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf) |
| Interface | Operating System Interface | none | POSIX PSE51 and C++ standard library interface for applications | [AP SWS Operating System Interface R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf) |

**Manifests and Software Clusters**

- The **Machine Manifest** configures machine-level properties, including network, crypto, and platform modules. **Execution Manifests** describe each modelled process: executable, startup parameters, dependencies, resource limits, and the Function Group States in which it runs ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- A **Software Cluster** is the unit of software installation and update in UCM. Since the platform can be extended with new packages without reflashing the whole ECU, each Software Cluster can have its own diagnostic address and diagnostic server instance ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).

## 3. Core Functions and Mechanisms

### 3.1 Operating system interface and language

- Adaptive applications are C++ programs running as processes with separate address spaces under a POSIX OS. AUTOSAR recommends the **POSIX PSE51** profile for safety-relevant real-time embedded systems and requires the scheduling policies `SCHED_OTHER`, `SCHED_FIFO`, and `SCHED_RR`; implementations may add policies such as `SCHED_DEADLINE` for specific real-time needs ([AP SWS Operating System Interface R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- Common POSIX OS choices are Linux, QNX, and safety-certified commercial RTOS products; AUTOSAR does not mandate one OS ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform)).
- As of R25-11, the minimum C++ version is C++17; R21-11 required C++14 compatibility. The R25-11 overview notes the move was aligned with MISRA C++:2023 and OS supplier support ([AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AP RS General R21-11](https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_RS_General.pdf)).

### 3.2 Execution Management (`ara::exec`)

- Execution Management is the first process launched by the OS. It performs platform initialization and starts, configures, and stops modelled processes according to the manifests, working together with the operating system to schedule and monitor them ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Execution Management includes the **Execution Manager**, the **ExecutionClient** library (used by applications to report successful start, for example `ExecutionState::Running`), and the **StateClient** library used by State Management to trigger Function Group transitions and retrieve errors ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- Processes are grouped into **Function Groups**. A Function Group State defines which processes of the group run and with which configuration. The special Function Group **MachineFG** carries the mandatory machine states `Off`, `Verify`, `Startup`, `Shutdown`, and `Restart` ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- Execution Management applies configured startup dependencies, startup timeouts, environment variables, argument lists, signal masks, and resource limits for each process ([AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)).
- **Determinism caveat:** the Execution Management specification made the requirements for deterministic execution obsolete in R23-11 and removed them in R24-11 ([AP SWS Execution Management R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS Execution Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf)). Bounded timing on Adaptive must therefore come from the OS configuration, CPU partitioning, and application design, not from a standardized deterministic execution guarantee.

### 3.3 State Management (`ara::sm`)

- State Management decides the desired target state of the Adaptive Machine and requests the corresponding state changes from Execution Management. It handles **Machine States**, **Function Group States**, and **NetworkHandle** states ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- The application of State Management is project- and integrator-specific. It evaluates vehicle-wide events and requests, arbitrates between them, and can be implemented as one or more configurable state machines ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- As of R24-11, the optional StateMachine approach can trigger configured actions when a state is entered: request Function Group States, set partial networks to FullCom or NoCom, and start or stop other state machines ([AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf)).
- State Management also serves UCM through the `UpdateRequest` service interface, with methods to prepare, verify, and roll back Function Group states during updates ([AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).

### 3.4 Platform Health Management (`ara::phm`)

- Platform Health Management is a daemon-based, safety-category functional cluster. It supervises processes and other functional clusters for **alive supervision**, **deadline supervision**, and **logical supervision**, and reports detected failures to State Management, which selects the recovery action ([AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf)).
- Supervised software reports **checkpoints** through `ara::phm::SupervisedEntity::ReportCheckpoint`. The supervision configuration is modelled in manifests ([AP EXP Interfaces Guidelines R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf)).
- PHM controls the watchdog, and PHM itself is supervised through that watchdog. A failure in Execution Management, State Management, or PHM typically leads to the watchdog no longer being triggered ([AUTOSAR FO EXP Adaptive and Classic Platform Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf)).
- The full supervision chain and recovery behaviour are described in [execution-and-health-management.md](execution-and-health-management.md).

### 3.5 Communication Management (`ara::com`)

- Communication Management uses the **proxy/skeleton** pattern. A service implementation derives from a generated skeleton and calls `OfferService`; a consumer uses a generated proxy, calls `FindService`, and subscribes to events or calls methods ([AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- Standardized network bindings are SOME/IP, DDS, IPC, and signal-based bindings (Signal-Based SOME/IP, Signal-Based Static, Signal-Based IEEE1722 ACF). The applications see one protocol-agnostic API while manifests bind service ports to a transport ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- The API supports zero-copy transfer via `SampleAllocateePtr`, event buffering in the binding, and dynamic discovery. Protocols are covered in [service-oriented-communication.md](service-oriented-communication.md).

### 3.6 Diagnostics, Persistency, Cryptography, Time, Networking, Logging

| Cluster | Key engineering behaviour | Source |
|---|---|---|
| Diagnostic Management (`ara::diag`) | One diagnostic server instance per Software Cluster with its own diagnostic address and diagnostic server. UDS over DoIP or a custom transport, SOVD over HTTP/REST with TLS. Configuration input is the Diagnostic Extract Template (DEXT). Application interaction through `ara::diag` classes. | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) |
| Persistency (`ara::per`) | Standardized non-volatile key-value and file storage for applications and clusters; data survives boot and ignition cycles. Usually a library inside the process. | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) |
| Cryptography (`ara::crypto`) | Symmetric and public-key operations, key management, certificate handling, and brokering to hardware security modules. | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform) |
| Time Synchronization (`ara::tsync`) | Provides synchronized time bases through provider and consumer interfaces built around the Classic StbM concept, with the AUTOSAR Time Synchronization protocol derived from IEEE 802.1AS. | [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) |
| Network Management (`ara::nm`) | Requests network states such as FullCom or NoCom for network handles under State Management control. | [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) |
| Log and Trace (`ara::log`) | Logging and tracing; AUTOSAR log context IDs are limited to four ASCII characters for DLT v1 compatibility. | [AP Functional Cluster Shortnames R22-11](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_TR_FunctionalClusterShortnames.pdf) |
| Automotive API Gateway (`ara::aag`) | Vehicle service cluster introduced in R24-11. Offers a VISS server using the COVESA VSS catalog, maps VSS leaves to `ara::com` fields and methods, uses HTTP, WebSocket, and MQTT as VISS transports, mandates TLS 1.2, and requires access control. First release focuses on off-board clients. | [AP SWS Automotive API Gateway R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf), [AP EXP Automotive API R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf) |

### 3.7 Update and vehicle campaign

- **UCM (`ara::ucm`)** reports versions, receives and buffers software packages, checks that enough resources exist, performs updates, validates the outcome, and provides rollback ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
- **V-UCM (`ara::vucm`)** coordinates update campaigns in the vehicle: it authenticates the vehicle package, checks cluster dependencies, asks UCMs to activate software, verifies the vehicle check, and calls Finish to commit or Rollback to revert ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- Details, state machines, and diagrams are in [execution-and-health-management.md](execution-and-health-management.md).

## 4. Platform Choices and Ecosystem

| Choice | Realistic options | Evidence |
|---|---|---|
| POSIX OS | Linux (often with real-time tuning), QNX, safety-certified RTOS; the standard requires POSIX PSE51 for applications and recommends it for safety-relevant systems | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AP SWS OSI R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf) |
| Hypervisor | Run Adaptive on a certified hypervisor or as a guest alongside other OS instances; PikeOS and INTEGRITY are documented examples in combination with AUTOSAR Adaptive | [Vector and SYSGO](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html) |
| Hardware | Multi-core application processors and SoCs with MMU, often with GPU/NPU and HSM; HPCs and domain controllers | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [HPC Full Stack presentation](https://www.autosar.org/fileadmin/user_upload/Events_News/2024/Hubs/NA/HPC_Full_Stack-GM-VECTOR-BMW.pdf) |
| Platform product | Commercial Adaptive stacks (for example Vector MICROSAR Adaptive) and the AUTOSAR CAPI common implementation initiative | [Vector and SYSGO](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event) |
| Middleware binding | SOME/IP as the default vehicle service protocol; DDS where a data-centric or DDS ecosystem integration is needed; IPC for intra-machine traffic; signal-based bindings for Classic interworking | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) |
| Container and third-party middleware | Containers and third-party middleware can run alongside ARA on the HPC, but they are outside the standardized ARA interfaces | [HPC Full Stack presentation](https://www.autosar.org/fileadmin/user_upload/Events_News/2024/Hubs/NA/HPC_Full_Stack-GM-VECTOR-BMW.pdf) |

**R26-11 note - CAPI.** The R26-11 Release Event presents CAPI (AUTOSAR Common Adaptive Platform Implementation) as one common implementation of the Adaptive Platform, with applications using the same CAPI APIs on any POSIX-based OS and silicon-specific details remaining in vendor drivers. AUTOSAR explicitly states that CAPI does not connect Classic and Adaptive directly ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)). Treat CAPI as an implementation and portability initiative; deployment maturity must be assessed per project.

## 5. Safety, Security, Diagnostics, and Update Concerns

**Safety**

- AUTOSAR does not add ASIL ratings to its Adaptive Platform requirements because the consortium provides architecture, functional blocks, and a proof-of-concept, not a certified product ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- The standard does require safety-supporting behaviour: the OS must let processes run isolated so that one process cannot corrupt another's memory, and Execution Management must be implemented at least at the highest safety integrity level of any process it supports, because it starts and stops all processes ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- PHM, State Management, and Execution Management form the safe-execution backbone; PHM reports supervision failures to State Management, which chooses a recovery action, up to a machine reset as a last resort ([AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf)).
- Mixed-criticality practice places QM and ASIL applications on one SoC under a certified hypervisor or separation kernel; industry sources describe ASIL-D-capable hypervisors and POSIX RTOS products, while a 2025 SAE paper still identifies freedom-from-interference challenges in live projects ([SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html), [SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)).

**Security**

- `ara::crypto` provides the cryptographic API; AUTOSAR also specifies MACsec, IPsec, DDS Security, and Secure Onboard Communication for `ara::com` with freshness value management ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).
- Adaptive provides `ara::fw` (firewall) and `ara::idsm` (intrusion detection system manager). Identity and access management is not a standardized functional cluster since R23-11 ([AP List of Functional Clusters R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_FunctionalClusterList.pdf)).
- Secure boot, key provisioning, HSM use, and debug protection are platform-supplier and OEM responsibilities that sit below or beside the standardized APIs.
- UNECE R155 requires a certified Cyber Security Management System for vehicle type approval; ISO/SAE 21434 is the typical engineering process ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)).

**Diagnostics**

- Diagnostic Management offers UDS per ISO 14229-1 over DoIP or a custom UDS transport protocol, and SOVD per ASAM SOVD over HTTP/REST with TLS ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).
- Because each Software Cluster has its own diagnostic server, an Adaptive ECU can be updated per cluster without reflashing everything, and diagnostics addresses the specific cluster. A single transport layer, such as DoIP on TCP port 13400, is shared by the diagnostic server instances ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).
- SOVD adds authorization with OAuth tokens, a proximity challenge mechanism, and HTTP error semantics for SOVD clients ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).

**Update**

- UCM supports local tester-based updates and remote OTA updates, including A/B partitions or other backup solutions for rollback. Rollback calls State Management `PrepareRollback` for each affected Function Group and can require a machine reset ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)).
- V-UCM orchestrates a multi-ECU campaign, including vehicle checks before commit and campaign cancellation with rollback ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).
- UNECE R156 requires restoring the previous version or a safe state after a failed update, sufficient power for the update, and protection of update authenticity and integrity ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

## 6. Key Requirement Categories

IDs are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Cluster behaviour: EM start and stop, SM state transitions, PHM supervision, UCM activation, `ara::com` service offer and find | REQ-MW-AP-001, REQ-MW-AP-002 |
| Performance and timing | Process start time, Function Group transition time, service discovery latency, supervision cycle, update time budget *(illustrative values per project)* | REQ-MW-AP-010, REQ-MW-AP-011 |
| Safety | Process isolation, supervision of safety-critical processes, recovery action on failure, watchdog servicing, EM at highest integrity level | REQ-MW-AP-020, REQ-MW-AP-021 |
| Security | Package signature and encryption, TLS or MACsec on service traffic, SOVD authorization, key handling in `ara::crypto` | REQ-MW-AP-030, REQ-MW-AP-031 |
| Diagnostics and configuration | Per-cluster diagnostic address, DEXT configuration, DTC memory, log and trace context | REQ-MW-AP-040 |
| Interface | Service interface versioning, network binding selection, manifest parameterization, signal-based binding mapping | REQ-MW-AP-050 |
| Update | Update session with SM, resource check, atomic activation, rollback after failed boot, version reporting | REQ-MW-AP-060 |
| Environmental | Power and thermal limits of the SoC, storage endurance for update and logging, temperature-dependent throttling | REQ-MW-AP-070 |

## 7. Key Scenario Categories

| Scenario class | Example | Expected Adaptive behaviour |
|---|---|---|
| Normal startup | Machine powers on and enters the driving Function Group State | EM starts first, SM requests state changes, applications report Running, PHM supervision active |
| Service discovery | Client proxy calls `FindService` and subscribes to events | Offer received or FindService answered, subscription acknowledged, events delivered |
| Boundary | Process start exceeds the configured startup timeout | EM reports startup failure to SM; SM selects a recovery transition |
| Application failure | Supervised process misses checkpoints | PHM marks supervision failed and reports to SM; process restart or Function Group switch follows |
| Watchdog failure | SM or EM hangs | PHM or EM stops servicing the watchdog; hardware watchdog resets the machine |
| Update success | Tester or V-UCM transfers a software package | UCM transfers, verifies, activates, SM verifies, Finish commits |
| Update failure | New software fails verification or fails to start | Rollback restores the previous Software Cluster version; vehicle returns to known state |
| Diagnostics | SOVD client or UDS tester addresses one Software Cluster | DM dispatches to the matching diagnostic server instance; response routed back over HTTP or DoIP |
| Network loss | SOME/IP offers cease or DDS participant disappears | Service handles become invalid or events stop; application and SM degrade or retry |

## 8. Platform-Level Diagrams

### 8.1 Adaptive architecture and functional clusters

```mermaid
flowchart TB
    APP["Adaptive Applications in C++ (processes)"]
    subgraph ARA["ARA runtime"]
        FND["Foundation: ara::com, ara::exec, ara::phm, ara::diag, ara::per, ara::crypto, ara::tsync, ara::nm, ara::log, ara::core, ara::fw, ara::idsm, ara::rds"]
        SVC["Services: ara::sm, ara::ucm"]
        VEH["Vehicle services: ara::vucm, ara::aag"]
    end
    OSI["Operating System Interface: POSIX PSE51 and C++ standard library"]
    OS["POSIX OS: Linux, QNX, or certified RTOS"]
    HW["Multi-core SoC with MMU, GPU or NPU, HSM"]
    APP --> FND
    APP --> SVC
    APP --> VEH
    FND --> OSI
    SVC --> OSI
    VEH --> OSI
    OSI --> OS
    OS --> HW
```

### 8.2 Machine and process startup sequence

```mermaid
sequenceDiagram
    participant OS as Operating System
    participant EM as Execution Management
    participant SM as State Management
    participant PHM as Platform Health Management
    participant APP as Adaptive Application
    OS->>EM: Start Execution Manager as first process
    EM->>EM: Read Machine Manifest and verify machine setup
    EM-->>SM: Report Machine State Startup
    SM->>EM: Request Function Group State change
    EM->>PHM: Apply supervision for the target state
    EM->>APP: Spawn process with arguments and resource limits
    APP->>APP: Initialize and enter main
    APP->>EM: ExecutionClient reports Running
    EM-->>SM: Report transition complete
    APP->>PHM: ReportCheckpoint at supervised points
```

### 8.3 Modelled process lifecycle

```mermaid
stateDiagram-v2
    [*] --> Starting: EM spawns process
    Starting --> Running: ExecutionClient reports Running
    Starting --> Terminated: startup timeout or exec failure
    Running --> Terminating: Function Group State change or fatal error
    Terminating --> Terminated: process exits
    Terminated --> [*]
```

## 9. Open Questions and Research Gaps

- **Determinism without standardized deterministic execution** - since R24-11 removed deterministic execution requirements, the achievable latency bounds depend on OS tuning, CPU partitioning, and middleware implementation. Public, comparable measurements are scarce.
- **Mixed-criticality certification** - how to prove freedom from interference on shared caches, memory bandwidth, and interconnect for ASIL and QM processes on the same SoC remains an active research and project topic ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)).
- **CAPI adoption** - CAPI is new in the R26-11 timeframe; evidence on its ecosystem support, certification paths, and portability claims is still limited ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).
- **Signal-based network binding maturity** - the S2S bindings are specified, but the tooling effort and runtime cost for mapping large Classic signal sets are not publicly benchmarked.
- **Access management after `iam` removal** - since R23-11 there is no standardized identity and access management cluster, so cross-vendor interoperability of access control is project-specific.
- **Automotive API Gateway scope** - the R24-11 Automotive API Gateway focuses on off-board clients and does not standardize how non-AUTOSAR in-vehicle data reaches the gateway ([AP EXP Automotive API R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf)).

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Classic AUTOSAR Platform](classic-autosar.md)
- [Classic vs Adaptive AUTOSAR](classic-vs-adaptive.md)
- [Service-Oriented Communication](service-oriented-communication.md)
- [Execution, Health Management, and Update](execution-and-health-management.md)
- [Coexistence in Zonal and Central-HPC Architectures](coexistence-in-zonal.md)
- [Spec Kit + V-Model Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Adaptive AUTOSAR runs on POSIX OS variants with C++ and organizes services into functional clusters rather than layers | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AP SWS Operating System Interface R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf), [AP EXP SW Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) | Normative; accessed 2026-12-25 |
| Adaptive is not meant to replace Classic; it targets high-performance and updateable functions and coexists with Classic | [AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf) | Normative plus independent industry sources; accessed 2026-12-25 |
| Execution, State, and Platform Health Management form the safe-execution backbone; PHM supervises EM and SM and controls the watchdog | [AUTOSAR FO EXP Software Architectural Decisions R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) | Normative; accessed 2026-12-25 |
| Adaptive supports both UDS and SOVD via Diagnostic Management, with one diagnostic server per Software Cluster | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd/) | Normative plus independent standard body; accessed 2026-12-25 |
| Adaptive can run mixed-criticality workloads with hypervisors, but implementation-specific isolation gaps remain | [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html), [SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074) | Vendor claims and peer-reviewed problem statement; accessed 2026-12-25 |
| The minimum C++ version moved to C++17 in R25-11, and deterministic execution requirements were removed by R24-11 | [AP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf), [AP SWS EM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf), [AP SWS EM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf) | Normative; confirms release-specific changes; accessed 2026-12-25 |

## References

1. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
2. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
3. AUTOSAR, *Adaptive Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
4. AUTOSAR, *Adaptive Platform Release Overview R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
5. AUTOSAR, *Requirements on General Adaptive Platform R21-11* - https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_RS_General.pdf (accessed 2026-12-25)
6. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
7. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
8. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
9. AUTOSAR, *Specification of Operating System Interface R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_OperatingSystemInterface.pdf (accessed 2026-12-25)
10. AUTOSAR, *Specification of Core R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Core.pdf (accessed 2026-12-25)
11. AUTOSAR, *Specification of Execution Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
12. AUTOSAR, *Specification of Execution Management R23-11* - https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf (accessed 2026-12-25)
13. AUTOSAR, *Specification of State Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Platform Health Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf (accessed 2026-12-25)
15. AUTOSAR, *Specification of Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
17. AUTOSAR, *Explanation of Service-Oriented Vehicle Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf (accessed 2026-12-25)
18. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
19. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
20. AUTOSAR, *Specification of Automotive API Gateway R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf (accessed 2026-12-25)
21. AUTOSAR, *Explanation of Automotive API R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf (accessed 2026-12-25)
22. AUTOSAR, *List of Adaptive Platform Functional Clusters R23-11* - https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_TR_FunctionalClusterList.pdf (accessed 2026-12-25)
23. AUTOSAR, *List of Functional Cluster Shortnames R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_TR_FunctionalClusterShortnames.pdf (accessed 2026-12-25)
24. AUTOSAR, *Guidelines for using Adaptive Platform Interfaces R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_InterfacesGuidelines.pdf (accessed 2026-12-25)
25. AUTOSAR, *Safety Requirements for AUTOSAR Adaptive Platform and AUTOSAR Classic Platform R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
26. AUTOSAR, *Explanation of Adaptive and Classic Platform Software Architectural Decisions R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SWArchitecturalDecisions.pdf (accessed 2026-12-25)
27. ASAM, *ASAM SOVD* - https://www.asam.net/standards/detail/sovd/ (accessed 2026-12-25)
28. UNECE, *UN Regulation No. 155* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
29. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
30. Vector Informatik and SYSGO, *Joint venture press release for AUTOSAR Adaptive* - https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf (accessed 2026-12-25)
31. SYSGO, *Tackling Mixed-Criticality for Automotive* - https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive (accessed 2026-12-25)
32. Green Hills Software, *Scalable Safe and Secure Support for AUTOSAR Adaptive* - https://ghs.com/news/20201022_autosar_adaptive.html (accessed 2026-12-25)
33. SAE International, *Freedom from Interference Challenges for Adaptive Autosar Based Platform* - https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074 (accessed 2026-12-25)
34. AUTOSAR, *HPC Full Stack presentation* - https://www.autosar.org/fileadmin/user_upload/Events_News/2024/Hubs/NA/HPC_Full_Stack-GM-VECTOR-BMW.pdf (accessed 2026-12-25)
35. KPIT, *Design And Configure Systems Where Adaptive & Classic AUTOSAR Co-Exist* - https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/ (accessed 2026-12-25)
36. Vector Informatik, *SOA Software Architecture: Bridging the Gap Between AUTOSAR Classic and Adaptive Systems* - https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf (accessed 2026-12-25)
