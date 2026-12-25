# Classic AUTOSAR Platform

The AUTOSAR Classic Platform (CP) is the standardized software platform for deeply embedded, microcontroller-based ECUs with hard real-time and safety requirements. This page explains its architecture, runtime behaviour, communication options, safety and security mechanisms, diagnostics, and update model, and links those mechanisms to the companion pages of the middleware section.

**Release baseline.** AUTOSAR CP follows annual November releases, for example R20-11, R21-11, R22-11, R23-11, R24-11, R25-11, and R26-11. The AUTOSAR website lists **R26-11** as the current release at the time of writing ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [CP Release Overview R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf)). Claims tied to a specific release are marked "as of the referenced release"; always re-check the release overview and SWS of the project's target release.

**Evidence notation:** Normative = AUTOSAR/ISO/UNECE specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)*. Example values are marked *(illustrative)*.

## 1. Scope and Boundaries

**What the Classic Platform owns**

- A hardware-independent application layer of AUTOSAR Software Components (SWCs) executed on a microcontroller (uC), connected through a generated Runtime Environment (RTE) to Basic Software (BSW) ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)).
- Hard real-time control and I/O access: periodic and event-driven runnables with statically configured priorities, direct sensor and actuator access through MCAL and ECU abstraction, and deterministic startup and shutdown.
- Safety-related execution: an AUTOSAR OS with memory and timing protection, a Watchdog Manager, and freedom-from-interference mechanisms ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Vehicle network stacks: CAN, CAN FD, LIN, FlexRay, and Ethernet, including SOME/IP, DDS (since R22-11), and DoIP.

**What the Classic Platform does not own**

- Large, dynamically scheduled service applications on high-performance computers; these belong to the Adaptive Platform ([adaptive-autosar.md](adaptive-autosar.md)).
- A standardized full OTA backend or vehicle update campaign manager; the Classic flash sequence is standardized at the UDS service level, but the bootloader, routines, and campaign logic are OEM- and supplier-specific ([AUTOSAR CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- Cloud and off-board APIs; these are outside AUTOSAR CP and are addressed by Adaptive vehicle services or OEM-specific connectivity.

**Boundaries with other platforms**

- Classic and Adaptive machines typically connect through Automotive Ethernet. Signal-based Classic communication reaches Adaptive applications through signal-to-service translation (S2S) or gateways ([AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)); see [coexistence-in-zonal.md](coexistence-in-zonal.md).
- Both platforms can use SOME/IP, DDS, DoIP, and the AUTOSAR time synchronization protocol, which makes them interoperable on the same Ethernet backbone ([AUTOSAR AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

## 2. Architecture and Components

Classic AUTOSAR distinguishes three software layers above the microcontroller: **Application**, **Runtime Environment (RTE)**, and **Basic Software (BSW)**. The BSW is further divided into **Services**, **ECU Abstraction**, **Microcontroller Abstraction (MCAL)**, and **Complex Drivers** ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).

| Layer or module group | Core modules and role | Hardware dependence |
|---|---|---|
| Application SWCs | Application, sensor/actuator, and service software components with ports and runnables | Hardware independent |
| Runtime Environment (RTE) | Generated per ECU; maps SWC ports and runnables to BSW, OS tasks, and other SWCs; implements the Virtual Functional Bus (VFB) | ECU and application specific |
| Services layer | System: AUTOSAR OS, EcuM, BswM, WdgM, Det, NvM, Crypto. Communication: Com, ComM, PduR, CanNm, Dcm, Dem, FiM, DoIP, Sd, SomeIpXf, SomeIpTp, Dds. Diagnostics and time: Dcm, Dem, StbM | Mostly uC and ECU independent |
| ECU Abstraction | I/O hardware abstraction, external device drivers, communication hardware abstraction (CanIf, EthIf), memory abstraction (MemIf, Fee, Ea) | ECU hardware dependent, uC independent |
| Microcontroller Abstraction (MCAL) | Internal drivers with direct uC access: Can, Lin, FlexRay, Eth, Adc, Pwm, Dio, Gpt, Wdg, Fls, Spi, Crypto | uC dependent |
| Complex Drivers | Special-purpose migration or high-timing functions spanning from hardware to RTE | Application and hardware dependent |

Sources: [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform).

**RTE and software components**

- SWCs are the unit of application composition. They interact through ports typed by sender-receiver, client-server, mode, non-volatile data, or parameter interfaces ([CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- Runnable entities inside an SWC are triggered by RTE events such as timing events, data-received events, operation-invoked events, mode-switch events, or initialization events. The RTE generator binds runnables to OS tasks at configuration time.
- The VFB decouples SWCs from the network and ECU mapping: the same component design can be reallocated to another ECU as long as the RTE configuration is regenerated ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)).

**AUTOSAR Operating System**

- The AUTOSAR OS is derived from the OSEK/VDX operating system standard and is statically configured ([CP SWS OS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf)).
- It provides tasks with fixed priorities (preemptive and non-preemptive), interrupt service routines, counters, alarms, schedule tables, events, and multi-core support.
- For mixed-criticality operation, the OS supports OS-Applications as protection boundaries, memory protection, and timing protection. Timing protection covers execution-time budgets, blocking-time budgets, and arrival-rate limits ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).

**Mode and lifecycle modules**

| Module | Responsibility | Source |
|---|---|---|
| EcuM (ECU State Manager) | Starts and shuts down the ECU: initialization, STARTUP, SHUTDOWN, SLEEP, and wakeup sequences | [CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) |
| BswM (Basic Software Mode Manager) | Arbitrates mode requests using configured rules and executes mode-dependent actions | [CP SWS BswM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf) |
| WdgM (Watchdog Manager) | Supervises entities with alive, deadline, and logical supervision and controls the watchdog through WdgIf and the watchdog driver | [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) |
| ComM (Communication Manager) | Coordinates communication modes of the buses and channels | [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) |

**Communication stacks in the Classic Platform**

| Stack | Modules | What it enables | Source |
|---|---|---|---|
| CAN and LIN | Com, PduR, CanIf, CanTp, CanNm, CanTrcv, LinIf, LinTp | Signal-based body, chassis, and powertrain communication | [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) |
| Ethernet | Eth, EthIf, EthTrcv, TcpIp, SoAd | IP-based communication for diagnostics and service traffic | [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) |
| SOME/IP | Sd, SomeIpXf, SomeIpTp, SoAd | Service discovery, serialization of signal or service data into SOME/IP, segmentation for large UDP messages | [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS SOME/IP Transformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf), [CP SWS SOME/IP Transport Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransportProtocol.pdf) |
| DDS | Dds (Basic Software module) | OMG DDS publish-subscribe on Classic ECUs, with DDSI-RTPS, quality of service, E2E protection, and PduR interaction | [CP SWS Data Distribution Service R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf) |
| DoIP | DoIP, SoAd, PduR, Dcm | UDS diagnostics over IP with vehicle discovery and routing activation | [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) |

## 3. Core Functions and Mechanisms

**Static configuration and code generation**

An AUTOSAR CP ECU is assembled from ARXML descriptions and generated configuration code. The RTE, OS configuration, BSW configuration, and task mapping are fixed at build time and shipped as one software image ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)). There is no runtime process spawning or dynamic loading as part of the standard.

**Scheduling and runnable execution**

- The RTE maps runnable entities onto statically configured OS tasks. A periodic control loop usually runs in a time-triggered task; for example, a 10 ms control task period *(illustrative)*.
- Data-received events trigger runnables when a signal update arrives through the COM stack, so the COM callback and the RTE dispatch chain add to the end-to-end latency budget.
- Priorities are assigned to tasks and interrupts at design time. On a single core, higher-priority tasks preempt lower-priority tasks; on multi-core ECUs, tasks and ISRs are bound to cores and inter-core communication uses configured mechanisms ([CP SWS OS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf)).
- The exact latency and jitter are properties of the concrete configuration, compiler, and hardware, not of the AUTOSAR standard; they must be measured or analysed for each project *(assumption)*.

**Startup**

1. EcuM runs the startup sequence, initializes drivers and BSW modules, and starts the AUTOSAR OS ([CP SWS EcuM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf)).
2. BswM evaluates mode rules and requests mode changes after initialization ([CP SWS BswM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf)).
3. The RTE starts scheduling init runnables and cyclic tasks. Communication is brought up through ComM and the network management modules.
4. Shutdown follows the reverse path: application and communication shutdown, BswM de-initialization, EcuM shutdown, and finally sleep or power off.

**Signal-based versus service-oriented communication**

- The Classic baseline is signal-based: SWCs read and write signals through the RTE; COM packs signals into PDUs; PduR routes PDUs to bus interfaces ([CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- For Ethernet services, the SOME/IP Transformer converts RTE data into SOME/IP messages, while Sd implements SOME/IP service discovery and SomeIpTp segments large UDP payloads ([CP SWS SOME/IP Transformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf), [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf)). Details are in [service-oriented-communication.md](service-oriented-communication.md).
- Since R22-11, the Classic Platform also specifies a DDS Basic Software module with DDSI-RTPS, serialization, filtering, retransmission, security, E2E protection, and PduR interaction ([CP SWS Data Distribution Service R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)).

**Memory and non-volatile storage**

- NvM provides block-based non-volatile data management above memory abstraction modules (MemIf, Fee, Ea) and flash or EEPROM drivers ([CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- NvM is the normal place to persist DTC memory, learned values, and configuration that must survive reset.

## 4. Platform Choices and Ecosystem

| Choice | Options and practical notes | Evidence |
|---|---|---|
| Microcontroller | 32-bit automotive MCUs such as Arm Cortex-M/R, Infineon AURIX, NXP S32K/S32G, Renesas RH850 families are common targets | Silicon is selected per project; AUTOSAR CP itself is microcontroller-oriented ([AUTOSAR CP](https://www.autosar.org/standards/classic-platform)) |
| Compiler and toolchain | C compilers qualified for the project; MISRA C coding guidelines are commonly required | AUTOSAR CP applications are written in C ([AUTOSAR CP](https://www.autosar.org/standards/classic-platform)) |
| Basic Software stack | Commercial stacks (for example Vector MICROSAR) or silicon-vendor and open-source stacks, integrated with ARXML configuration tools | Suppliers list AUTOSAR Classic stacks and tools ([Vector and SYSGO](https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)) |
| Operating system | AUTOSAR OS; on some platforms AUTOSAR-compliant OS implementations run on a hypervisor or as a guest alongside other operating systems | ERIKA and PikeOS example ([SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive)) |
| Communication | CAN FD and LIN remain the default local buses; Ethernet with SOME/IP, DDS, or DoIP for backbone or diagnostic access | ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [CP SWS Data Distribution Service R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)) |
| Role in a zonal architecture | Zone ECU handling local I/O, CAN/LIN subnets, and gateway or S2S translation; hard real-time control remains on Classic | ([KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Vector](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf)) |

## 5. Safety, Security, Diagnostics, and Update Concerns

**Safety**

- AUTOSAR CP is the conventional platform for ASIL-rated control functions, but AUTOSAR does not attach ASIL ratings to its requirements; the safety case is built by the supplier and OEM from the implemented platform, hardware, and software ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Freedom from interference relies on OS memory protection between OS-Applications and timing protection against execution-time, blocking-time, and arrival-rate faults ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- WdgM inherits at least the highest ASIL of any supervised software component. It performs alive supervision (correct execution frequency), deadline supervision (timing between two checkpoints), and logical supervision (control-flow order), and drives the watchdog through WdgIf ([AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).
- WdgM operates in configured modes (for example normal, debug, or calibration modes); a supervision failure changes the local or global supervision status and eventually triggers the watchdog reaction configured for the mode ([CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf)).

**Security**

- SecOC provides message authentication and freshness protection for bus communication; in R25-11 the SecOC requirements moved to the Foundation standard ([CP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf)).
- The Crypto stack (Csm, CryIf, Crypto driver) and HSM or SHE hardware provide key storage and cryptographic services. Secure boot, debug locking, and secure communication are platform and OEM responsibilities.
- A Classic ECU sits inside the attack surface of the vehicle. UNECE R155 requires a certified Cyber Security Management System; ISO/SAE 21434 is the usual engineering process standard ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)).

**Diagnostics**

- Dcm is the network-independent UDS server (ISO 14229-1). It receives requests through PduR, manages diagnostic sessions and security states, and dispatches services to the application or to Dem ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- Dem stores diagnostic events and DTCs, applies debouncing and event memory management, and exposes fault information to Dcm. FiM inhibits functions based on event status ([CP SWS Dem R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf)).
- Dcm supports the UDS services listed in the SWS, including 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x27 SecurityAccess, 0x28 CommunicationControl, 0x2E WriteDataByIdentifier, 0x31 RoutineControl, 0x34 RequestDownload, 0x36 TransferData, 0x37 RequestTransferExit, 0x3E TesterPresent, and 0x85 ControlDTCSetting ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- DoIP carries UDS over Ethernet. The CP DoIP module supports vehicle identification and announcement, routing activation, alive checks, and diagnostic message acknowledgement through payload types such as 0x0001, 0x0004, 0x0005, 0x0006, 0x0008, 0x8001, 0x8002, and 0x8003 ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)).

**Update**

- A Classic ECU is typically reprogrammed by a diagnostic tester through a flash bootloader using UDS: programming session, security access, erase routine, RequestDownload, TransferData blocks, RequestTransferExit, integrity and dependency check, and ECU reset ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- The bootloader, routine identifiers, memory layout, and signature scheme are OEM- or supplier-specific. There is no single standardized Classic A/B slot scheme; dual-bank flash is a project decision.
- UNECE R156 expects a failed or interrupted update to leave the vehicle able to restore the previous version or enter a safe state, and requires sufficient power during the update ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)). For a Classic ECU this usually means voltage checks in the programming preconditions and a bootloader that validates the image before switching to it *(assumption)*.

## 6. Key Requirement Categories

The IDs below are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | SWC runnables, RTE mappings, COM signals, ACK and timeout behaviour, boot and shutdown | REQ-MW-CP-001, REQ-MW-CP-002 |
| Performance and timing | Task periods, runnable execution time, interrupt latency, COM and RTE latency, startup time | REQ-MW-CP-010, REQ-MW-CP-011 |
| Safety | Memory and timing protection, WdgM supervision, safe reaction to supervision failure, freedom from interference | REQ-MW-CP-020, REQ-MW-CP-021 |
| Security | SecOC freshness and authentication, secure boot, key handling, diagnostic SecurityAccess lockout | REQ-MW-CP-030, REQ-MW-CP-031 |
| Diagnostics and configuration | Session and security behaviour, DTC memory and debounce, DoIP routing, NvM block integrity | REQ-MW-CP-040, REQ-MW-CP-041 |
| Interface | Signal and PDU layout, SOME/IP service interface binding, E2E profile configuration | REQ-MW-CP-050 |
| Update | Programming preconditions, flash write protection, image verification, rollback or recovery behaviour | REQ-MW-CP-060 |
| Environmental and EMC | Supply voltage window for flash programming, temperature range, brown-out behaviour | REQ-MW-CP-070 |

## 7. Key Scenario Categories

| Scenario class | Example | Expected platform behaviour |
|---|---|---|
| Normal operation | Periodic control runnable reads signals from COM and writes actuator outputs | RTE dispatch runs on the configured OS task; WdgM checkpoints report normal execution |
| Boundary | A 10 ms task overruns its execution budget *(illustrative)* | OS timing protection or WdgM deadline supervision detects the fault; configured error reaction follows |
| Sensor failure | An SWC receives an invalid signal from another ECU or a plausibility check fails | Application substitutes a default or degraded value; Dem records an event and FiM may inhibit functions |
| Actuator failure | Output driver reports open load or short circuit | Application moves to safe output state; DTC stored | 
| Network loss | CAN or Ethernet messages stop arriving | COM signal timeout or E2E counter error triggers timeout handling; DTC stored |
| Low voltage | Supply drops during initialization or flash programming | ECU resets or refuses programming according to voltage preconditions; NvM write protection avoids corruption |
| Sleep and wake | ECU sleeps and is woken by a bus or wakeup pin | EcuM runs wakeup validation and startup; BswM restores communication modes |
| Diagnostics | Tester requests DTCs or a routine over UDS or DoIP | Dcm processes the request; Dem returns fault memory; session and security rules are enforced |
| Update | Tester reprograms application flash | Bootloader erases, downloads, verifies, and resets the ECU; a failed verification keeps the old image or boot mode |

## 8. Platform-Level Diagrams

### 8.1 Layered Classic AUTOSAR architecture

```mermaid
flowchart TB
    subgraph APP["Application layer"]
        SWC1["SWC: control function"]
        SWC2["SWC: mode and diagnostics"]
    end
    RTE["Runtime Environment (RTE)"]
    subgraph BSW["Basic Software (BSW)"]
        SRV["Services: OS, Com, Dcm, Dem, NvM, WdgM, EcuM, BswM"]
        ECUAL["ECU Abstraction: IoHwAb, CanIf, EthIf, MemIf"]
        MCAL["MCAL: Can, Eth, Adc, Pwm, Wdg, Fls, Spi"]
        CDD["Complex Drivers"]
    end
    MCU["Microcontroller and on-chip peripherals"]
    SWC1 --> RTE
    SWC2 --> RTE
    RTE --> SRV
    RTE --> ECUAL
    SRV --> ECUAL
    ECUAL --> MCAL
    CDD --> RTE
    CDD --> MCAL
    MCAL --> MCU
```

### 8.2 Startup sequence

```mermaid
sequenceDiagram
    participant ECUM as EcuM
    participant BSW as BSW modules
    participant OS as AUTOSAR OS
    participant RTE as RTE
    participant SWC as SWCs
    ECUM->>BSW: Initialize drivers and basic software
    ECUM->>OS: Start operating system
    BSW->>RTE: Start RTE and enable task scheduling
    RTE->>SWC: Run initialization runnables
    SWC-->>RTE: Initialization complete
    BSW->>BSW: BswM evaluates mode rules and brings up communication
    Note over RTE,SWC: Cyclic and event-triggered runnables execute on statically mapped tasks
```

### 8.3 UDS-based reprogramming sequence

```mermaid
sequenceDiagram
    participant T as Diagnostic tester
    participant B as Bootloader and Dcm callouts
    participant F as Flash and HSM
    T->>B: 10 02 Enter programming session
    B-->>T: 50 02 Positive response
    T->>B: 27 01 and 27 02 SecurityAccess seed and key
    B-->>T: 67 Positive response
    T->>B: 31 01 Erase memory routine
    B->>F: Erase target flash area
    F-->>B: Erase complete
    B-->>T: 71 01 Positive response
    T->>B: 34 RequestDownload with address and size
    B-->>T: 74 Positive response with max block length
    loop Each firmware block
        T->>B: 36 TransferData with block sequence counter
        B->>F: Write block and check CRC
        F-->>B: Write OK
        B-->>T: 76 Positive response
    end
    T->>B: 37 RequestTransferExit
    B-->>T: 77 Positive response
    T->>B: 31 01 Check programming dependencies
    B->>F: Verify CRC and signature
    F-->>B: Image valid
    B-->>T: 71 01 Positive response
    T->>B: 11 01 ECUReset
    B-->>T: 51 01 Positive response
```

The service sequence follows ISO 14229-1 services implemented by Dcm and typical bootloader flows; routine identifiers, security algorithms, and verification details are OEM-specific ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [UDS flashing sequence reference](https://dbcutility.com/blog/uds-ecu-flashing-sequence/)).

## 9. Open Questions and Research Gaps

- **Measured timing evidence** - public sources rarely publish task latency, RTE dispatch overhead, or COM end-to-end latency for specific MCU and BSW combinations; projects must measure them.
- **SOME/IP and DDS on Classic** - both are specified, but public evidence on CPU and RAM cost on a mid-range MCU is limited. Tool-chain support and maturity differ between BSW suppliers.
- **OTA for Classic ECUs** - how A/B flash and rollback are implemented in Classic ECUs, and how an OTA master coordinates them with Adaptive UCM/V-UCM, is largely OEM-specific.
- **Security architecture** - SecOC freshness strategies, key provisioning, and HSM partitioning are project-specific and rarely documented publicly.
- **R26-11 and later changes** - the R26-11 Release Event focuses on topics such as CAPI, ACN classes, a workflow example, DMA driver, and communication; their practical impact on Classic projects needs release-specific study ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Adaptive AUTOSAR Platform](adaptive-autosar.md)
- [Classic vs Adaptive AUTOSAR](classic-vs-adaptive.md)
- [Service-Oriented Communication](service-oriented-communication.md)
- [Execution, Health Management, and Update](execution-and-health-management.md)
- [Coexistence in Zonal and Central-HPC Architectures](coexistence-in-zonal.md)
- [Spec Kit + V-Model Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Classic AUTOSAR has application, RTE, and BSW layers, with BSW split into Services, ECU Abstraction, MCAL, and Complex Drivers | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [CP EXP Layered Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) | Normative; consistent across releases; accessed 2026-12-25 |
| Classic AUTOSAR uses a static configuration and supports hard real-time control on microcontrollers; Adaptive does not replace it | [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | Independent industry sources agree; accessed 2026-12-25 |
| WdgM performs alive, deadline, and logical supervision and inherits the highest ASIL of the supervised software | [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf), [CP SWS WdgM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), [CP SWS WdgM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) | Normative; accessed 2026-12-25 |
| Classic ECUs can use SOME/IP, DDS, and DoIP over Ethernet alongside CAN and LIN | [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS Data Distribution Service R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf), [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) | Normative; DDS BSW module is available from R22-11; accessed 2026-12-25 |
| UDS reprogramming uses a bootloader with erase, download, transfer exit, integrity check, and reset; routines and security are OEM-specific | [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [UDS flashing sequence reference](https://dbcutility.com/blog/uds-ecu-flashing-sequence/), [Diadrom ECU flash programming](https://diadrom.com/insights/ecu-flash-programming-uds/) | AUTOSAR specifies UDS services; industry sources confirm OEM variation; accessed 2026-12-25 |

## References

1. AUTOSAR, *Classic Platform* - https://www.autosar.org/standards/classic-platform (accessed 2026-12-25)
2. AUTOSAR, *Explanation of Layered Software Architecture R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-25)
3. AUTOSAR, *Explanation of Layered Software Architecture R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-25)
4. AUTOSAR, *Classic Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
5. AUTOSAR, *Classic Platform Release Overview R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
6. AUTOSAR, *Specification of Operating System R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_OS.pdf (accessed 2026-12-25)
7. AUTOSAR, *Specification of ECU State Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf (accessed 2026-12-25)
8. AUTOSAR, *Specification of Basic Software Mode Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_BSWModeManager.pdf (accessed 2026-12-25)
9. AUTOSAR, *Specification of Watchdog Manager R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf (accessed 2026-12-25)
10. AUTOSAR, *Specification of Watchdog Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf (accessed 2026-12-25)
11. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
12. AUTOSAR, *Specification of Diagnostic Event Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-25)
13. AUTOSAR, *Specification of Diagnostic over IP R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Service Discovery R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf (accessed 2026-12-25)
15. AUTOSAR, *Specification of SOME/IP Transformer R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of SOME/IP Transport Protocol R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransportProtocol.pdf (accessed 2026-12-25)
17. AUTOSAR, *Specification of Data Distribution Service in Classic Platform R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf (accessed 2026-12-25)
18. AUTOSAR, *Safety Requirements for AUTOSAR Adaptive Platform and AUTOSAR Classic Platform R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
19. UNECE, *UN Regulation No. 155* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
20. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
21. Vector Informatik, *SOA Software Architecture: Bridging the Gap Between AUTOSAR Classic and Adaptive Systems* - https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf (accessed 2026-12-25)
22. KPIT, *Design And Configure Systems Where Adaptive & Classic AUTOSAR Co-Exist* - https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/ (accessed 2026-12-25)
23. Bosch, *The next step in E/E architectures* - https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf (accessed 2026-12-25)
24. SYSGO, *Tackling Mixed-Criticality for Automotive* - https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive (accessed 2026-12-25)
25. Vector Informatik and SYSGO, *Joint venture press release* - https://cdn.vector.com/cms/content/know-how/_press-releases/Vector_SYSGO_PressRelease_201712_EN.pdf (accessed 2026-12-25)
26. DBC Utility, *How ECU flashing works over UDS* - https://dbcutility.com/blog/uds-ecu-flashing-sequence/ (accessed 2026-12-25)
27. Diadrom, *ECU flash programming and the flash bootloader over UDS* - https://diadrom.com/insights/ecu-flash-programming-uds/ (accessed 2026-12-25)
28. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
29. AUTOSAR, *Adaptive Platform SWS Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
30. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
