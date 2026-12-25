# Classic-Adaptive Coexistence in Zonal and Central-HPC Architectures

Modern vehicle E/E architectures combine both AUTOSAR platforms: Adaptive AUTOSAR on central high-performance computers (HPCs) and domain controllers, and Classic AUTOSAR on zonal controllers, smart sensors, and actuators. This page explains the topology, the gateway and signal-to-service (S2S) mapping mechanisms, time synchronization, diagnostics, network and security coordination, and update orchestration across the two platforms.

**Release baseline.** This page cites AUTOSAR Foundation, Classic, and Adaptive documents from R24-11 through R26-11, plus the R26-11 Release Event. Claims about a specific feature are tied to the referenced release.

**Evidence notation:** Normative = AUTOSAR/ISO/UNECE/OMG specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)* or *(illustrative)*.

## 1. Scope and Boundaries

**In scope**

- Typical role split between Classic and Adaptive in zonal and central-HPC architectures.
- Gateways between Classic signal-based communication and Adaptive service-oriented communication.
- Signal-to-service translation (S2S) with AUTOSAR bindings and manifests.
- Cross-platform time synchronization using gPTP-based AUTOSAR Time Synchronization.
- Diagnostics across platforms: DoIP routing, Adaptive Diagnostic Management, and SOVD with SOVD-to-UDS translation.
- Network management, security boundaries, and update orchestration across a mixed-platform vehicle.

**Out of scope**

- Detailed structure and benefits of zonal E/E architectures (`book/01-vehicle-ee-architecture/`).
- Specific HPC hardware and SoC selection (`book/03-platform/hpc/`).
- Hypervisor internals (`book/03-platform/os-and-hypervisor/`).
- Diagnostic database content (ODX) and OEM test specifications (`book/03-platform/diagnostics/`).
- Backend and OTA service design (`book/03-platform/ota/`).

**Why coexistence is the design baseline**

- AUTOSAR states that Adaptive was added because Classic cannot fulfil the needs of computing-intensive and frequently updateable software, and that Classic and Adaptive can operate side by side ([AP EXP Software Architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- Most vehicle signals and control values are still supplied and processed by Classic ECUs, so Adaptive provides signal-to-service translation to connect and integrate those subsystems ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)).
- Vector describes combined architectures in which Classic and Adaptive ECUs connect over Ethernet, usually using SOME/IP for service-oriented exchange ([Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf)).
- The AUTOSAR R26-11 Release Event confirms that the boundary protocols remain SOME/IP for communication, gPTP for time sync, UDS/SOVD for diagnostics, and E2E for safety; the CAPI common implementation does not connect Classic and Adaptive by itself ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).

## 2. Components and Topology

### 2.1 Typical role split

| Vehicle element | Typical platform | Main responsibilities | Evidence |
|---|---|---|---|
| Central HPC or domain controller | Adaptive AUTOSAR on POSIX OS (Linux, QNX, or certified RTOS), optionally as a hypervisor guest | ADAS and planning services, sensor fusion, vehicle API, diagnostics edge, UCM and V-UCM, update master, connectivity | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event), [HPC Full Stack presentation](https://www.autosar.org/fileadmin/user_upload/Events_News/2024/Hubs/NA/HPC_Full_Stack-GM-VECTOR-BMW.pdf) |
| Zonal controller | Classic AUTOSAR on microcontroller; lightweight or Classic stack; in some designs an Adaptive or hypervisor-hosted controller on a high-performance SoC | Local CAN/LIN/FlexRay I/O, sensor and actuator control, body functions (lighting, closure, seats, climate), gateway to the Ethernet backbone | [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) |
| Smart sensor or actuator | Classic AUTOSAR or vendor-specific MCU | Local measurement and actuation; CAN, LIN, or Ethernet interface | [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) |
| Ethernet backbone switches | Non-AUTOSAR network equipment with TSN and gPTP support | Forward SOME/IP, DDS, DoIP, and gPTP traffic between zones and HPCs | [AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf), [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/) |
| Safety island or mixed-criticality SoC | Classic or AUTOSAR-compliant RTOS, and Adaptive as a separate guest under a certified hypervisor | Hard real-time control and safe state management alongside QM or ASIL services | [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html) |

### 2.2 What zonalization changes

- Bosch describes zone ECUs as bundling lower-speed communication channels and connecting them to a central backbone, which simplifies the wiring harness and supports granular power distribution such as electronic fuses ([Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf)).
- Bosch also notes scaling limits: zone ECUs are constrained by pin count and heat dissipation, and using powerful SoCs or large memories in zone ECUs needs more expensive cooling; functions with high compute demand tend to centralize in HPCs ([Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf)).
- KPIT describes a central-computer-based zone architecture with a domain-independent central computer, zone ECUs, and Gigabit Ethernet networks; reliable ECUs with hard real-time requirements remain Classic, performance ECUs use Adaptive, and I/O concentrators can use a lightweight AUTOSAR stack ([KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)).
- Bosch sees the zone ECU as a potential diagnostic gateway, while central data telemetry and an update master function are better placed at the central compute layer ([Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf)).

### 2.3 Interfaces across the platform boundary

| Interface | Classic side | Adaptive side | Notes |
|---|---|---|---|
| Service communication | SOME/IP Transformer, Sd, SomeIpTp, SoAd; Dds BSW module | `ara::com` SOME/IP binding, DDS binding, signal-based bindings | SOME/IP is the common baseline; DDS is available on both |
| Signal exposure | RTE and COM signals; S2S translator SWC on a Classic gateway ECU | Adaptive application performing translation, or signal-based network binding | Translation may happen on either side ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)) |
| Time | StbM with EthTSyn, CanTSyn, or FrTSyn providers | `ara::tsync` time base provider and consumer | Both use the AUTOSAR Time Synchronization protocol derived from IEEE 802.1AS |
| Diagnostics | Dcm, Dem, DoIP over SoAd and PduR | DM with DoIP and SOVD, SOVD Gateway | UDS over DoIP is the shared baseline; SOVD adds HTTP/REST |
| Network management | ComM, CanNm, UdpNm, and related NM modules | `ara::nm` network handles controlled by State Management | Network sleep and wake coordination crosses platforms |
| Security | SecOC, Crypto stack, HSM, secure boot | SecOC, `ara::crypto`, TLS, MACsec, IPsec, DDS Security, firewall, IDSM | End-to-end security spans both platforms |
| Update | UDS programming through Dcm and bootloader | UCM and V-UCM | V-UCM orchestrates UCMs; Classic ECUs are programmed through UDS |

## 3. Core Functions and Mechanisms

### 3.1 Gateways and signal-to-service mapping

**Where translation happens**

AUTOSAR states that conversion between signal-based and service-oriented communication may be performed by a software component on a Classic gateway ECU or by an Adaptive application on an Adaptive Machine ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)). KPIT describes an adapter that translates from Classic signalling to service-oriented communication in a mixed deployment model ([KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/)).

**Adaptive signal-based network bindings (as of R25-11)**

| Binding | How it works | Discovery | Typical use |
|---|---|---|---|
| Signal-Based SOME/IP | SOME/IP transport and SOME/IP-SD; payload uses either Classic COM signal-based serialization or SOME/IP serialization, selected by the event deployment serializer attribute | SOME/IP-SD | Mixed service of SOME/IP-serialized and signal-based events; reuse of SOME/IP infrastructure |
| Signal-Based Static | Static UDP or TCP connection to configured remote peers; optional arbitrary message header (32-bit Message ID and 32-bit Message Length); no methods, only field notifier | No service discovery; statically configured | Fixed signal streams where discovery is not wanted |
| Signal-Based IEEE1722 ACF | CAN and LIN frames inside IEEE 1722 ACF streams over Ethernet; payload always signal-based serialization | No service discovery; static channel | Transporting whole bus frames to an Adaptive application, for example a zonal gateway use case |

Source: [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [AP RS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf).

**Key configuration mechanisms**

- **ServiceInstanceToSignalMapping** in the manifest maps a provided or required service instance to Classic signals; the serialization technology is defined by `SomeipEventDeployment.serializer` (`someip` or `signalBased`) ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- A **mixed service** can contain SOME/IP-serialized and signal-based events, and both can share the same UDP or TCP socket when the PDU header option is enabled on the sender side ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- **Migration tolerance:** deserialization ignores signals that are not part of the mapping, which allows a Classic signal layout to grow (or a service to migrate) without breaking the receiver ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- The Adaptive methodology requires a **Signal to Service Translation Description** when the two sides use different port interfaces, to document the translation of signals to services ([AP TR Methodology R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_Methodology.pdf)).

**Engineering guidance** *(assumption unless cited)*

- Keep translation close to the signal source when timing and safety are critical: a Classic gateway SWC can convert signal changes deterministically at the point where the signals already exist.
- Use an Adaptive gateway application when the mapping needs flexible business logic, multiple service versions, logging, or access to Adaptive services.
- Map **update rates, timeouts, and quality flags** along with values. A cyclic Classic signal becomes a service event or field; consumers need to know its expected period to detect staleness.
- Preserve E2E protection intent: an E2E-protected Classic PDU that is translated into a service event should not silently lose its sequence counter or CRC meaning; decide whether E2E ends at the translator or is continued on the service path *(assumption; the S2S binding specification does not by itself define one end-to-end safety argument)*.
- Treat unmapped-signal handling as an interface contract: ignoring new signals helps compatibility, but it can also hide a wiring or configuration error if not monitored.

### 3.2 Time synchronization

**Shared basis**

- AUTOSAR specifies a Time Synchronization Protocol that is an automotive profile and extension of IEEE 802.1AS (gPTP, itself a profile of IEEE 1588) ([AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf)).
- Because the automotive network is static, the AUTOSAR protocol does not support the Best Master Clock Algorithm (BMCA) and does not require Announce and Signaling messages; cyclic link-delay measurement can also be omitted in static topologies ([AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf), [CP SWS Time Synchronization over Ethernet R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf)).
- The R26-11 Release Event lists gPTP time synchronization as a shared standard that remains unchanged by the CAPI implementation initiative ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).
- The Time Synchronization specifications are shared between Classic and Adaptive in the Foundation, while each platform provides its own consuming API: StbM on Classic and `ara::tsync` on Adaptive ([AUTOSAR FO RS Time Synchronization R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_TimeSync.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

**Classic: StbM and time sync providers**

- The Synchronized Time-Base Manager (StbM) acts as a broker for synchronised time bases. It does not synchronize the node itself; bus-specific time synchronization providers (for example Time Synchronization over Ethernet, CAN, or FlexRay) take the provider role ([CP SWS Synchronized Time-Base Manager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SynchronizedTimeBaseManager.pdf)).
- StbM distinguishes triggered, active, and notification customers and maintains time bases with rate correction, offset, and status information ([CP SWS Synchronized Time-Base Manager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SynchronizedTimeBaseManager.pdf)).
- Time Synchronization over Ethernet uses gPTP Sync and Follow_Up messages plus Pdelay_Req, Pdelay_Resp, and Pdelay_Resp_Follow_Up for link delay measurement, with AUTOSAR extensions for addressing and message format ([AUTOSAR FO RS Time Synchronization R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_TimeSync.pdf), [CP SWS Time Synchronization over Ethernet R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf)).

**Adaptive: `ara::tsync`**

- The Adaptive Time Synchronization functional cluster exposes SynchronizedTimeBaseProvider and SynchronizedTimeBaseConsumer interfaces. Consumers obtain time with status, rate deviation, and can register notifiers for time leaps and synchronization state changes; providers can set time, rate correction, and user data ([AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)).
- As in Classic StbM, an Adaptive time base is either a synchronised master or a synchronised slave time base ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).
- The Adaptive cluster is designed around the StbM concept but with a `std::chrono`-style C++ API ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

**Engineering guidance** *(assumption)*

- Configure the gPTP grandmaster statically: typically the central HPC or a backbone switch with stable clock quality. Because BMCA is not used, changing the grandmaster requires a configuration change rather than runtime election.
- Carry time-base status into applications. A timestamp without synchronization status can be misinterpreted after a time leap or temporary loss of sync.
- Use time sync for event correlation and logging across Classic and Adaptive, and for time-triggered behaviour where the platform and application support it, not as a substitute for locally guaranteed scheduling budgets.
- Budget the accuracy and convergence of the time base as a system property; AUTOSAR specifies the protocol, not a numeric accuracy for a given vehicle.

### 3.3 Diagnostics across Classic and Adaptive

**Transport and protocol roles**

- **Classic**: Dcm is the UDS server and Dem stores events; DoIP over SoAd, PduR, and the Ethernet stack carries diagnostics over IP. ISO 13400-2:2025 includes vehicle gateway requirements for routing data to and from vehicle subcomponents ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).
- **Adaptive**: Diagnostic Management provides one diagnostic server per Software Cluster, each with its own diagnostic address, sharing one transport layer such as DoIP on TCP port 13400. It processes UDS (ISO 14229-1) and SOVD (ASAM) requests ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).
- **In-vehicle testers**: AUTOSAR diagnostic requirements state that the DoIP module shall support vehicle-internal testers, not only external testers ([AUTOSAR FO RS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf)).
- **SOVD edge node**: AUTOSAR's SOVD reference architecture has an SOVD Gateway that acts as an HTTP reverse proxy and routes requests by entity in the URI, a Diagnostic Manager acting as SOVD server, an SOVD-to-UDS translation block acting as an on-board test client towards UDS ECUs, and optional backend connectivity. Internal SOVD endpoints can be statically configured or discovered via mDNS ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).
- **Authorization**: SOVD uses OAuth tokens for authorization and a proximity challenge for operations that require proof of proximity; Diagnostic Management secures SOVD connections with TLS ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)).

**Typical routing patterns**

| Pattern | Path | Notes |
|---|---|---|
| External tester to Classic ECU through Adaptive HPC | Tester -> DoIP -> Adaptive HPC diagnostic routing or Classic gateway -> CAN/LIN -> Classic ECU | HPC may act as a central DoIP or SOVD edge node |
| SOVD client to Classic ECU | SOVD client -> SOVD Gateway -> SOVD-to-UDS translation -> DoIP or CAN -> Classic ECU | Translation uses ODX-defined mapping per ASAM; the translation block behaves like an on-board tester |
| SOVD client to Adaptive application | SOVD client -> SOVD Gateway -> Diagnostic Manager on the target Software Cluster -> application | Native SOVD in Adaptive DM |
| UDS tester to Adaptive Software Cluster | Tester -> DoIP 0x8001 -> Diagnostic Management transport -> diagnostic server for the addressed cluster | Target address selects the Software Cluster diagnostic address |
| Vehicle-internal diagnostics | On-board tester or logging service -> local DoIP/SOVD endpoint | Supported by the DoIP internal-tester capability and SOVD in-vehicle use case |

Sources: [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AUTOSAR FO RS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf), [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf).

### 3.4 Network management and security boundaries

- **Network management**: Classic uses communication and network management modules (ComM, CanNm, UdpNm, and related state managers) to coordinate network sleep and wakeup; Adaptive uses `ara::nm` network handles under State Management control, which can request FullCom or NoCom for partial networks ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- **Security**: Classic uses SecOC for authenticated bus messages; Adaptive specifies SecOC for `ara::com`, plus MACsec, IPsec, DDS Security, `ara::crypto`, a firewall cluster (`ara::fw`), and an intrusion detection system manager (`ara::idsm`) ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event), [CP Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf)).
- **Cross-platform security architecture** *(assumption)*: the HPC is the natural place for a vehicle-wide IDS manager, firewall policy, and SOVD or backend gateway, while Classic zone ECUs enforce SecOC and secure boot at the edge. Network segmentation should separate the external/telematics interface, the HPC service network, and the safety-critical control network.
- **Regulatory driver**: UNECE R155 requires a Cyber Security Management System for the vehicle type; attachment points such as telematics, diagnostic gateways, and OTA paths are in scope ([UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)).

### 3.5 Update orchestration in a mixed vehicle

- **Adaptive side**: V-UCM orchestrates a vehicle campaign over UCM instances: authenticates the vehicle package, checks dependencies between Software Clusters, obtains packages from the backend, dispatches them to ECUs, activates through UCMs, runs a vehicle check, commits with Finish, or cancels with Rollback and RevertProcessedSwPackages ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Classic side**: Classic ECUs are reprogrammed through UDS services handled by Dcm and a bootloader: programming session, SecurityAccess, erase routine, RequestDownload, TransferData, RequestTransferExit, integrity and dependency check, ECU reset ([CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf)).
- **Integration reality** *(observation/assumption)*: V-UCM coordinates UCM instances. Flashing Classic ECUs through UDS in the same campaign needs an OEM or supplier update master or gateway function; the AUTOSAR documents reviewed do not standardize one unified campaign manager spanning UCM and Classic UDS flashing. A typical arrangement places the campaign trigger and vehicle state checks on the Adaptive HPC, and a Classic or Adaptive diagnostic gateway forwards UDS programming traffic to Classic ECUs.
- **Safety and power**: UNECE R156 requires the vehicle to be able to restore the previous version or enter a safe state after a failed update, sufficient power to complete the update, and that updates affecting safety are executed only in a safe vehicle state ([UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)). These conditions must be evaluated at vehicle level, typically through State Management and a vehicle state manager that coordinates both platforms ([AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf)).
- **Summary of the campaign flow**: packages are obtained and distributed; affected Function Groups and Classic ECUs are stopped or prepared; update is applied; verification and vehicle check decide between commit and rollback. In a mixed campaign, a failure on a Classic ECU can trigger rollback of already activated Adaptive clusters if the campaign logic requires atomic vehicle-level success; V-UCM's Rollback and RevertProcessedSwPackages support this for the UCM-managed part ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf)).

### 3.6 Domain level interactions: an end-to-end signal path

A typical body-domain interaction shows how all mechanisms fit together *(illustrative)*:

1. A door switch connected to a Classic zone ECU changes a signal sampled by a Classic SWC.
2. The Classic area exposes the door state as a service event through an S2S translator (on the zone ECU or an Adaptive gateway) using Signal-Based SOME/IP or a mapped service field.
3. An Adaptive application on the central HPC consumes the event through `ara::com` and uses it in a welcome-light or walk-away-lock service.
4. The Adaptive application calls a command service; the zone ECU or gateway translates the command back into a Classic signal that drives the lock actuator.
5. The whole interaction is timestamped against a common gPTP time base, visible to diagnostics, and updateable through a coordinated campaign.

## 4. Platform Choices

| Design question | Practical options | Trade-offs |
|---|---|---|
| Zone ECU platform | Classic on MCU; lightweight Classic; Adaptive on SoC; hypervisor with both | Classic: determinism, cost, direct I/O, AUTOSAR OS and CAN/LIN stacks. Adaptive: flexible services and updates, but higher hardware cost and power. Mixed: best capability but adds hypervisor cost and certification effort |
| Where S2S translation runs | Classic gateway SWC; Adaptive gateway application; both for different signals | Classic is closer to signals and can be deterministic; Adaptive is easier to update and integrate with services |
| Time master | Central HPC; backbone switch; zone ECU | Central HPC simplifies vehicle-wide time for services and logs; keep time sync available during partial-network sleep *(assumption)* |
| Diagnostics edge | Adaptive HPC as central DoIP/SOVD edge; Classic gateway as DoIP gateway; both | Central edge simplifies SOVD and backend access, but adds dependency on HPC availability; local gateway keeps diagnostics working when HPC sleeps |
| Update master | V-UCM on HPC plus OEM update master for Classic; Classic gateway as passive target | Central campaign is easier to operate; Classic reflash still needs a robust UDS path and power guarantee |
| Mixed-criticality SoC | Certified hypervisor with Adaptive guest and Classic/RTOS guest | Consolidation saves ECUs but adds interference and certification complexity ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074)) |

Sources: [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf), [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf), [SYSGO](https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive), [Green Hills](https://ghs.com/news/20201022_autosar_adaptive.html).

## 5. Safety, Security, Diagnostics, and Update Concerns

**Safety**

- In a zonal architecture, safety-critical actuation usually stays on Classic ECUs, while the HPC hosts QM or mixed-criticality services. The safety concept must prove freedom from interference where functions of different ASIL share hardware or a network ([SAE 2025-01-8074](https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074), [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf)).
- Cross-platform communication is part of the safety argument when safety-related data crosses the gateway: end-to-end protection, timeouts, plausibility checks, and defined behaviour on loss of service or time sync are needed *(assumption; E2E mechanisms available on SOME/IP and DDS are cited in [service-oriented-communication.md](service-oriented-communication.md))*.
- If the HPC is unavailable, Classic zone ECUs must remain able to provide their safety and basic functions; avoid making safety-critical local control depend on an HPC service unless the safety concept explicitly covers that dependency *(assumption)*.

**Security**

- Attack surface grows with connectivity: telematics or backend links, SOVD/DoIP diagnostic access, service discovery, and update channels. Use VLAN segmentation, firewalls, TLS or MACsec/IPsec where required, SecOC for in-vehicle bus messages, authenticated and encrypted update packages, and IDS monitoring ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)).
- SOVD introduces HTTP/REST and OAuth-based authorization; the SOVD Gateway and proximity challenge must be configured and tested so that remote access does not bypass vehicle access rules ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).
- DoIP TLS is optional in ISO 13400-2:2025; where diagnostics cross untrusted networks, enable TLS or terminate at a security gateway ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).

**Diagnostics and update**

- A central diagnostic edge simplifies external access but becomes a single point of failure for diagnostics; ensure a fallback path or keep Classic DoIP gateways reachable when the HPC is asleep or failed *(assumption)*.
- Update campaigns must handle partial failures: an Adaptive cluster may have activated while a Classic ECU fails verification. Decide at campaign design time whether the vehicle-level transaction rolls back all clusters (supported by V-UCM rollback) or leaves the vehicle in a defined mixed-version state ([AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)).

## 6. Key Requirement Categories

IDs are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Service exposure of Classic signals, S2S mapping rules, gateway routing, time base availability, SOVD-to-UDS translation | REQ-MW-COEX-001, REQ-MW-COEX-002 |
| Performance and timing | Gateway latency, event update rate, time sync accuracy, diagnostic response time through gateway, service discovery across subnets | REQ-MW-COEX-010, REQ-MW-COEX-011 |
| Safety | End-to-end protection across S2S, behaviour on HPC loss, supervision of gateway translation, safety data ownership | REQ-MW-COEX-020 |
| Security | Gateway firewall rules, SecOC at zone edge, TLS or MACsec on backbone, SOVD authorization, update package authentication | REQ-MW-COEX-030 |
| Diagnostics and configuration | DoIP or SOVD routing rules, diagnostic addresses, DEXT and ODX mapping, internal tester access, DTC ownership across platforms | REQ-MW-COEX-040 |
| Interface | Signal-to-service mapping versioning, service interface version compatibility, unmapped signal policy, time base identifiers | REQ-MW-COEX-050 |
| Update | Vehicle-level campaign ordering, rollback policy for mixed campaigns, power precondition, safe vehicle state during update | REQ-MW-COEX-060 |
| Network management | Coordinated partial networking and wakeup across Classic NM and Adaptive network handles | REQ-MW-COEX-070 |

## 7. Key Scenario Categories

| Scenario class | Example | Expected behaviour |
|---|---|---|
| Normal coexistence | Adaptive HPC offers a welcome-light service that reads door signals from a Classic zone ECU | S2S translator maps Classic signals to service events; service discovery via SOME/IP-SD; event delivery within budget |
| Normal coexistence | Classic zone ECU wakes from sleep and starts offering services | Network management coordinates wakeup; offer is discovered; HPC binds proxy |
| Boundary | Signal update rate changes or a new signal is added to the Classic PDU | New signal is ignored until mapped; rate changes are checked against service contract |
| Network loss | gPTP sync is lost on a backbone link | Time bases lose sync status; applications treat timestamps as unsynchronized; recovery when gPTP resumes |
| HPC failure | Central HPC resets while zone ECUs are operating | Zone ECUs continue local control; services unavailable; diagnostics may fall back to local DoIP gateway |
| Diagnostics | SOVD client reads a DTC from a Classic ECU via the Adaptive HPC | SOVD Gateway routes to SOVD-to-UDS translation; UDS request sent to Classic ECU; response mapped back |
| Diagnostics | External DoIP tester addresses a Classic ECU behind a zone gateway | Routing activation and diagnostic message are forwarded over CAN or LIN with protocol translation |
| Update | V-UCM campaign updates an Adaptive Software Cluster and reflashes a Classic zone ECU | Adaptive cluster activates and verifies; Classic ECU is programmed via UDS; vehicle check commits or rolls back |
| Update failure | Classic ECU fails verification after Adaptive cluster activation | Campaign rollback triggers UCM rollback; vehicle returns to consistent state or defined safe state |
| Security | Rogue host injects SOVD or SOME/IP traffic on backbone | Firewall and access control reject requests; IDS reports the event; no control action occurs |

## 8. Coexistence Diagrams

### 8.1 Zonal and central-HPC topology

```mermaid
flowchart TB
    subgraph HPC["Central HPC running Adaptive AUTOSAR"]
        AA1["ADAS and planning services"]
        AA2["Vehicle API, UCM, V-UCM, SOVD edge"]
        GW["SOME/IP gateway and signal-to-service adapter"]
        AA1 --> GW
        AA2 --> GW
    end
    subgraph ZF["Front zone ECU running Classic AUTOSAR"]
        ZC1["Body, lighting, and sensor I/O SWCs"]
        CPGW1["COM, S2S translation, SOME/IP, DoIP gateway"]
        ZC1 --> CPGW1
    end
    subgraph ZR["Rear zone ECU running Classic AUTOSAR"]
        ZC2["Closure, seat, and lighting SWCs"]
        CPGW2["COM, S2S translation, SOME/IP, DoIP gateway"]
        ZC2 --> CPGW2
    end
    CANF["CAN FD and LIN sensors and actuators"]
    CANR["CAN FD and LIN sensors and actuators"]
    ETH["Automotive Ethernet backbone with TSN and gPTP"]
    CANF --> ZC1
    CANR --> ZC2
    CPGW1 <-->|"SOME/IP and DoIP"| ETH
    CPGW2 <-->|"SOME/IP and DoIP"| ETH
    ETH <-->|"SOME/IP and DoIP"| GW
```

### 8.2 Signal-to-service and service-to-signal translation

```mermaid
sequenceDiagram
    participant SWC as Classic SWC
    participant RTE as Classic RTE and Com
    participant GW as S2S translator on gateway or Adaptive app
    participant HPC as Adaptive Application
    SWC->>RTE: Write signal in cyclic runnable
    RTE->>GW: Signal PDU or signal-based SOME/IP event
    GW->>GW: Map ISignal to service field or event
    GW-->>HPC: ara::com event or field notification
    HPC->>GW: Method call or field setter
    GW->>RTE: Convert to signal PDU or signal-based SOME/IP
    RTE->>SWC: Receive signal and trigger runnable
```

### 8.3 Time synchronization across Classic and Adaptive

```mermaid
sequenceDiagram
    participant GM as gPTP grandmaster on HPC
    participant SW as Ethernet switch with TSN
    participant ZCU as Classic zone ECU with StbM
    participant AP as Adaptive tsync time base
    GM->>SW: Sync
    GM->>SW: Follow_Up with precise origin timestamp
    SW->>ZCU: Forwarded Sync and Follow_Up
    SW->>AP: Forwarded Sync and Follow_Up
    ZCU-->>ZCU: Update StbM global time base
    AP-->>AP: Update ara::tsync time base
    ZCU->>SW: Pdelay_Req for link delay
    SW-->>ZCU: Pdelay_Resp and Pdelay_Resp_Follow_Up
    AP->>SW: Pdelay_Req for link delay
    SW-->>AP: Pdelay_Resp and Pdelay_Resp_Follow_Up
    Note over ZCU,AP: Pdelay exchange can be omitted in static network configurations per AUTOSAR Time Sync Protocol
```

### 8.4 Diagnostics through the Adaptive HPC edge

```mermaid
sequenceDiagram
    participant T as External tester or SOVD client
    participant HPC as Adaptive HPC with SOVD gateway and DM
    participant ZCU as Classic zone ECU with DoIP and Dcm
    participant ECU as CAN ECU with Dcm
    T->>HPC: UDS over DoIP or SOVD over HTTP
    alt SOVD request targets a Classic ECU
        HPC->>HPC: Translate SOVD to UDS using ODX mapping
    end
    HPC->>ZCU: DoIP diagnostic message over Ethernet
    ZCU->>ECU: ISO-TP request over CAN
    ECU-->>ZCU: UDS response
    ZCU-->>HPC: DoIP response
    HPC-->>T: UDS or SOVD response
```

## 9. Open Questions and Research Gaps

- **Vehicle-level integration ownership** - AUTOSAR states that CAPI is focused on a common Adaptive Platform implementation, not on a reference integration architecture covering Classic, Adaptive, and vehicle networks; vehicle-level integration remains with OEMs and integrators ([AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)). Public reference architectures for mixed-platform integration are therefore scarce.
- **S2S at scale** - how many Classic signals can be translated per gateway ECU, with what latency, CPU load, and configuration effort, is not publicly benchmarked.
- **Time sync resilience** - behaviour of gPTP-based time bases during partial-network sleep, grandmaster failure, and HPC restart in zonal architectures needs project evidence.
- **Diagnostics availability when the HPC is down** - central SOVD edge nodes can become a diagnostic single point of failure; fallback strategies are OEM-specific.
- **Unified update campaign** - integration of Classic UDS reprogramming into an Adaptive V-UCM campaign is not standardized in the reviewed documents.
- **Security of discovery and diagnostics** - SOME/IP-SD has no built-in authentication, and DoIP TLS is optional; public guidance on defense-in-depth architectures for zonal networks is still evolving.

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Classic AUTOSAR Platform](classic-autosar.md)
- [Adaptive AUTOSAR Platform](adaptive-autosar.md)
- [Classic vs Adaptive AUTOSAR](classic-vs-adaptive.md)
- [Service-Oriented Communication](service-oriented-communication.md)
- [Execution, Health Management, and Update](execution-and-health-management.md)
- [Spec Kit + V-Model Playbook](../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| In zonal and central-HPC architectures, Classic typically handles hard real-time I/O and zone control, while Adaptive handles high-performance and updateable services on HPCs | [KPIT](https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf), [Vector technical article](https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf) | Three independent industry sources agree; accessed 2026-12-25 |
| Signal-to-service translation can run on a Classic gateway ECU or an Adaptive application; Adaptive defines Signal-Based SOME/IP, Signal-Based Static, and Signal-Based IEEE1722 ACF bindings with signal or SOME/IP serialization | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [AP TR Methodology R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_Methodology.pdf), [AP RS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) | Normative; accessed 2026-12-25 |
| Both platforms use the AUTOSAR Time Synchronization protocol derived from IEEE 802.1AS (gPTP), without BMCA and with optional omission of cyclic link-delay measurement in static networks | [FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf), [CP SWS Time Synchronization over Ethernet R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf), [AP EXP Software Architecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event) | Normative plus release confirmation that gPTP remains the shared standard; accessed 2026-12-25 |
| Adaptive diagnostics supports UDS over DoIP and SOVD over HTTP/REST, with one diagnostic server per Software Cluster; SOVD adds an edge gateway and SOVD-to-UDS translation for Classic ECUs | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [ASAM SOVD](https://www.asam.net/standards/detail/sovd/) | Normative plus independent SOVD standard; accessed 2026-12-25 |
| DoIP (ISO 13400-2:2025) defines vehicle gateway requirements and optional TLS and firewall features; AUTOSAR requires DoIP support for vehicle-internal testers | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR FO RS Diagnostics R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf), [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) | Normative; accessed 2026-12-25 |
| V-UCM orchestrates UCM campaigns in the vehicle, while Classic ECUs are reprogrammed through UDS; AUTOSAR does not define one unified campaign manager for both in the reviewed documents | [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf), [CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event) | Normative documents plus the R26-11 statement that vehicle-level integration remains with OEMs and integrators; accessed 2026-12-25 |

## References

1. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
2. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
3. AUTOSAR, *Specification of Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
4. AUTOSAR, *Requirements on Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-25)
5. AUTOSAR, *Methodology for Adaptive Platform R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_TR_Methodology.pdf (accessed 2026-12-25)
6. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
7. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
8. AUTOSAR, *Explanation of Adaptive Platform Software Architecture R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf (accessed 2026-12-25)
9. AUTOSAR, *Specification of Communication Management R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
10. AUTOSAR, *Specification of Time Synchronization over Ethernet R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf (accessed 2026-12-25)
11. AUTOSAR, *Specification of Synchronized Time-Base Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SynchronizedTimeBaseManager.pdf (accessed 2026-12-25)
12. AUTOSAR, *Time Synchronization Protocol Specification R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf (accessed 2026-12-25)
13. AUTOSAR, *Requirements on Time Synchronization R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_TimeSync.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
15. AUTOSAR, *Explanation of Service-Oriented Vehicle Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Diagnostic over IP R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf (accessed 2026-12-25)
17. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
18. AUTOSAR, *Requirements on Diagnostics R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf (accessed 2026-12-25)
19. AUTOSAR, *Specification of State Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf (accessed 2026-12-25)
20. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
21. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
22. AUTOSAR, *Requirements on Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
23. AUTOSAR, *Classic Platform Release Overview R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf (accessed 2026-12-25)
24. AUTOSAR, *Safety Requirements R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
25. AUTOSAR, *HPC Full Stack presentation* - https://www.autosar.org/fileadmin/user_upload/Events_News/2024/Hubs/NA/HPC_Full_Stack-GM-VECTOR-BMW.pdf (accessed 2026-12-25)
26. ISO, *ISO 13400-2:2025 DoIP* - https://www.iso.org/standard/13400-2 (accessed 2026-12-25)
27. ASAM, *ASAM SOVD* - https://www.asam.net/standards/detail/sovd/ (accessed 2026-12-25)
28. UNECE, *UN Regulation No. 155* - https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security (accessed 2026-12-25)
29. UNECE, *R156 revision text* - https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf (accessed 2026-12-25)
30. KPIT, *Design And Configure Systems Where Adaptive & Classic AUTOSAR Co-Exist* - https://www.kpit.com/insights/design-and-configure-systems-where-adaptive-and-classic-autosar-co-exist/ (accessed 2026-12-25)
31. Bosch, *The next step in E/E architectures* - https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf (accessed 2026-12-25)
32. Vector Informatik, *SOA Software Architecture: Bridging the Gap Between AUTOSAR Classic and Adaptive Systems* - https://cdn.vector.com/cms/content/know-how/_technical-articles/PREEvision/PREEvision_AUTOSAR_Integration_SOA_ElektronikAutomotive_PressArticle_201911_EN.pdf (accessed 2026-12-25)
33. SYSGO, *Tackling Mixed-Criticality for Automotive* - https://www.sysgo.com/blog/article/tackling-mixed-criticality-for-automotive (accessed 2026-12-25)
34. Green Hills Software, *Scalable Safe and Secure Support for AUTOSAR Adaptive* - https://ghs.com/news/20201022_autosar_adaptive.html (accessed 2026-12-25)
35. SAE International, *Freedom from Interference Challenges for Adaptive Autosar Based Platform* - https://www.sae.org/papers/freedom-interference-challenges-adaptive-autosar-based-platform-2025-01-8074 (accessed 2026-12-25)
36. arXiv, *Towards Mixed-Criticality Software Architectures for Centralized HPC Platforms in Software-Defined Vehicles* - https://arxiv.org/html/2506.05822 (accessed 2026-12-25)
