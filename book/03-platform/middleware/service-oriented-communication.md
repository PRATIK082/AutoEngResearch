# Service-Oriented Communication and Middleware Protocols

This page explains how software components and applications exchange data and call services across an ECU and across the vehicle. It covers the Adaptive `ara::com` communication model, SOME/IP, SOME/IP Service Discovery (SOME/IP-SD), DDS, inter-process communication (IPC), the DoIP overview, and where REST/HTTP is used.

**Release baseline.** Protocol specifications in the AUTOSAR Foundation and in both platforms follow the annual November release train (for example R20-11 to R26-11). This page cites primarily R24-11 and R26-11 Foundation documents and R25-11 Adaptive and Classic documents. Verify the exact protocol document for the target release.

**Evidence notation:** Normative = AUTOSAR, OMG, ISO, or ASAM specification; Vendor/industry = supplier or industry publication; Assumption = engineering estimate of this handbook, labelled *(assumption)* or *(illustrative)*.

## 1. Scope and Boundaries

**In scope**

- Service-oriented communication model: services, service instances, events, methods, fields, proxy and skeleton, service discovery.
- SOME/IP wire protocol and SOME/IP-SD.
- OMG DDS and the AUTOSAR DDS network binding and Classic Dds module.
- Intra-machine IPC and zero-copy shared-memory transport.
- DoIP as the diagnostic transport that shares the vehicle Ethernet backbone.
- REST/HTTP where it appears at diagnostic and off-board edges.

**Out of scope**

- Detailed UDS diagnostic services and DTC management (summarized here; see [execution-and-health-management.md](execution-and-health-management.md) and the companion diagnostics area `book/03-platform/diagnostics/`).
- The AUTOSAR deployment methodology for service interfaces (ARXML, manifests, and `ServiceInterface` modelling) beyond the engineering overview given here.
- Ethernet switching, TSN configuration, and physical-layer details.
- Signal-based network stacks (CAN, LIN, FlexRay) except where they interwork with services.

**Two communication paradigms**

| Paradigm | Unit of information | Coupling | Typical passenger | Typical transport |
|---|---|---|---|---|
| Signal-based | Signal in a PDU or frame | Sender and receiver coupled by a configured signal | Classic SWCs, sensors, actuators | CAN, LIN, FlexRay, SOME/IP via transformer |
| Service-oriented | Service instance with methods, events, and fields | Dynamic discovery, late binding, versioned interfaces | Adaptive applications, service-capable Classic ECUs, HPC services | SOME/IP, DDS, IPC |

Source: [AUTOSAR AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf).

## 2. Components and Protocol Stack

The Adaptive communication stack has a protocol-agnostic API above network bindings that select the wire protocol and serialization. Applications use the same proxy/skeleton API for local IPC, SOME/IP, DDS, and signal-based bindings ([AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).

| Component | Platform | Role | Source |
|---|---|---|---|
| `ara::com` proxy and skeleton API | Adaptive | Type-safe service consumption and provision; `FindService`, `OfferService`, `Subscribe`, `Send`, method call, field getter/setter | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) |
| C++ language binding | Adaptive | Generated proxy and skeleton classes from the service interface | [AP EXP Platform Design R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) |
| SOME/IP network binding | Adaptive | Serializes and binds services over SOME/IP and SOME/IP-SD | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) |
| DDS network binding | Adaptive | Maps service interfaces to DDS topics and DDS-RPC services with DDS QoS | [RTI, Integrating DDS Into the AUTOSAR Adaptive Platform](https://www.rti.com/blog/integrating-dds-into-the-autosar-adaptive-platform) |
| IPC network binding | Adaptive | Local intra-machine transport, optionally zero-copy shared memory | [AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf) |
| Signal-based network bindings | Adaptive | Signal-Based SOME/IP, Signal-Based Static, Signal-Based IEEE1722 ACF for Classic interworking | [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf) |
| RTE and COM | Classic | Signal-based communication inside and across Classic ECUs | [CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) |
| Sd, SomeIpXf, SomeIpTp, SoAd | Classic | Service discovery, SOME/IP serialization transformer, SOME/IP transport segmentation, socket adaptor | [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS SOME/IP Transformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf), [CP SWS SOME/IP Transport Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransportProtocol.pdf) |
| Dds BSW module | Classic | DDS middleware over DDSI-RTPS for Classic ECUs, available since R22-11 | [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf) |
| DoIP, SoAd, PduR, Dcm | Classic | UDS diagnostics over IP | [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) |
| Diagnostic Management (`ara::diag`) | Adaptive | UDS over DoIP or custom transport, SOVD over HTTP/REST | [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) |

## 3. Core Functions and Mechanisms

### 3.1 Service model and discovery

- A **service interface** defines methods (request/response), events (one-way notifications), and fields (value with getter, setter, and change notification). A **service instance** is identified by service ID, instance ID, major version, and minor version ([SOME/IP-SD protocol description](https://someipy.readthedocs.io/en/latest/service_discovery.html), [FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf)).
- A provider offers an instance; a consumer finds instances and subscribes to events or eventgroups. Offer and subscription entries carry a **TTL** (time to live), so discovery state expires without explicit teardown ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [SOME/IP-SD explained with packet bytes](https://dbcutility.com/blog/some-ip-sd-explained)).
- `ara::com` hides the binding: the same service implementation can be deployed over SOME/IP, DDS, IPC, or a signal-based binding by changing manifests, not application source ([AP EXP ARACom API R22-11](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_EXP_ARAComAPI.pdf), [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- `ara::com` also supports **multi-binding**: one service port can be offered or consumed over several bindings, for example DDS to native DDS participants and SOME/IP to Classic ECUs ([AP EXP ARACom API R22-11](https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_EXP_ARAComAPI.pdf), [RTI](https://www.rti.com/blog/integrating-dds-into-the-autosar-adaptive-platform)).

### 3.2 SOME/IP protocol

SOME/IP (Scalable service-Oriented MiddlewarE over IP) is the baseline service protocol of AUTOSAR Adaptive and of the Classic Ethernet service stack ([some-ip.com](https://www.someip.com/details.shtml), [FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).

**Header format (16 bytes, big-endian)**

| Field | Size | Meaning |
|---|---|---|
| Message ID | 32 bit | Service ID (16 bit) plus Method ID (16 bit) |
| Length | 32 bit | Number of bytes starting from the Request ID field to the end of the message (8 bytes plus payload) |
| Request ID | 32 bit | Client ID (16 bit) plus Session ID (16 bit) |
| Protocol Version | 8 bit | SOME/IP header version, 0x01 |
| Interface Version | 8 bit | Major version of the service interface |
| Message Type | 8 bit | Request, notification, response, error, or TP variants |
| Return Code | 8 bit | Result code in response and error messages; 0x00 in all other messages |
| Payload | variable | Serialized parameters or event data |

Source: [FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf). When end-to-end protection is applied, the E2E header is placed after the Return Code, by default at a 64-bit offset between Return Code and payload ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).

**Message types**

| Value | Message type | Semantics |
|---|---|---|
| 0x00 | REQUEST | Request expecting a response, even if void |
| 0x01 | REQUEST_NO_RETURN | Fire-and-forget request, no response and no error message |
| 0x02 | NOTIFICATION | Event notification, no response |
| 0x20, 0x21, 0x22 | TP_REQUEST, TP_REQUEST_NO_RETURN, TP_NOTIFICATION | Segmented TP variants of the above |
| 0x80 | RESPONSE | Response to a request |
| 0x81 | ERROR | Explicit error response with additional error data |
| 0xa0, 0xa1 | TP_RESPONSE, TP_ERROR | Segmented TP variants of response and error |

Source: [FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [some-ip.com](https://www.someip.com/details.shtml).

**Transport and size handling**

- SOME/IP runs over UDP and TCP. The AUTOSAR specification recommends UDP for as many messages as possible and uses TCP as a fallback for messages that need larger size or reliability ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Open SOME/IP Specification 26-11](https://some-ip.com/open-someip-specification/open_someip_specification_2026-11.pdf)).
- With UDP, the recommended payload size is 0 to 1400 bytes. Larger messages should use TCP or SOME/IP-TP segmentation over UDP ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).
- SOME/IP-TP sets the TP flag (0x20) in the message type and adds a TP header after the SOME/IP header with an offset, a more-segments flag, and reserved bits ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).
- Method IDs and event IDs share the 16-bit Method ID space; it is common practice and recommended to put methods in 0x0000-0x7FFF and events in 0x8000 and above ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).
- Error handling uses either the Return Code in a RESPONSE (0x80) or an explicit ERROR (0x81) message carrying serialized error information ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).

**SOME/IP in Classic and Adaptive**

- On Adaptive, the SOME/IP network binding implements the protocol and SOME/IP-SD and serializes service data according to the SOME/IP serialization rules ([AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- On Classic, the SOME/IP Transformer (SomeIpXf) converts RTE data into SOME/IP messages, Sd implements service discovery, SomeIpTp handles large UDP messages, and SoAd provides socket access ([CP SWS SOME/IP Transformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf), [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf), [CP SWS SOME/IP Transport Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransportProtocol.pdf)).

### 3.3 SOME/IP-SD (Service Discovery)

SOME/IP-SD is itself a SOME/IP message: it uses UDP, the fixed Message ID **0xFFFF8100**, Protocol Version 0x01, Interface Version 0x01, Message Type 0x02 (NOTIFICATION), Return Code 0x00, and default port **30490** (the SD_PORT, configurable) with a configurable multicast address ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf)).

**Entry types**

| Entry | Type value | Meaning |
|---|---|---|
| FindService | 0x00 | Client searches for service instances; TTL is ignored and set for backward compatibility |
| OfferService | 0x01 | Server announces a service instance with service ID, instance ID, major and minor version, endpoint option, and TTL |
| StopOfferService | 0x01 with TTL 0 | Server withdraws the offer |
| SubscribeEventgroup | 0x06 | Client subscribes to an eventgroup and provides a client endpoint or multicast option and a TTL |
| StopSubscribeEventgroup | 0x06 with TTL 0 | Client stops the subscription |
| SubscribeEventgroupAck | 0x07 | Server accepts a subscription, with a TTL |
| SubscribeEventgroupNack | 0x07 | Server rejects a subscription |

Source: [FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [SOME/IP-SD entry reference](https://autoas.github.io/as/doc/EN/SOMEIP-SD.html), [SOME/IP-SD explained with packet bytes](https://dbcutility.com/blog/some-ip-sd-explained).

**TTL rules**

- TTL is a 24-bit value in seconds: the entry is valid until the TTL expires. TTL 0 marks a stop entry, and 0xFFFFFF marks the entry as valid until the next reboot ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [SOME/IP-SD explained](https://dbcutility.com/blog/some-ip-sd-explained)).
- OfferService entries carry an endpoint option so clients know where to send requests and subscriptions ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf)).

**Common options**

| Option | Type | Purpose |
|---|---|---|
| Configuration Option | 0x01 | Additional attributes of the entry, for example a name |
| IPv4 Endpoint Option | 0x04 | IP address, L4 protocol (UDP or TCP), and port for methods and events |
| IPv4 Multicast Option | 0x14 | Multicast address, L4 protocol, and port for eventgroup transmission |
| IPv4 SD Endpoint Option | 0x24 | Endpoint of the SD instance itself (address, protocol, port 30490 by default) |

Sources: [FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [SOME/IP-SD reference](https://autoas.github.io/as/doc/EN/SOMEIP-SD.html), [Open SOME/IP Specification 26-11](https://some-ip.com/open-someip-specification/open_someip_specification_2026-11.pdf).

**Phases and timing**

- AUTOSAR CP Sd describes an **Initial Wait Phase**, a **Repetition Phase**, and a **Main Phase** for server services, and a **Down Phase** for client services and consumed eventgroups ([CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf)).
- In the Main Phase, the server sends cyclic OfferService messages at the configured `CYCLIC_OFFER_DELAY`. The TTL should be at least the cyclic offer delay so that an offer does not expire between two offers ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf)).
- A client that has not seen an offer can send FindService; a server answers with OfferService. Once an offer is known, the client subscribes to eventgroups and the server acknowledges or rejects the subscription ([SOME/IP-SD explained](https://dbcutility.com/blog/some-ip-sd-explained), [SOME/IP-SD entry reference](https://autoas.github.io/as/doc/EN/SOMEIP-SD.html)).
- If an offer expires (TTL elapsed) or a StopOfferService arrives, clients must treat the service instance as unavailable. The same applies to subscriptions that are not refreshed ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf)).

Engineering consequence *(assumption)*: discovery timings (initial wait, repetitions, cyclic offer delay, TTL) must be co-designed with startup time and failure-detection requirements. A TTL that is too short creates false service loss under load; a TTL that is too long delays detection of a dead provider.

### 3.4 DDS

DDS (Data Distribution Service) is an OMG standard for **data-centric publish-subscribe** communication. The AUTOSAR Foundation and both platforms reference OMG DDS, the DDS Interoperability Wire Protocol (DDSI-RTPS), and DDS-XTypes ([FO PRS DDS Communication Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSCommunicationProtocol.pdf), [OMG DDSI-RTPS 2.5](https://www.omg.org/spec/DDSI-RTPS/2.5/), [OMG DDS](https://www.omg.org/spec/DDS/)).

- **Wire protocol:** DDSI-RTPS 2.5 is the formal OMG Real-Time Publish-Subscribe wire protocol (April 2022), and AUTOSAR DDS components must comply with the DDS Minimum Profile, DDSI-RTPS, and DDS-XTypes profiles ([OMG DDSI-RTPS 2.5](https://www.omg.org/spec/DDSI-RTPS/2.5/), [FO RS Data Distribution Service R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_DataDistributionService.pdf)).
- **QoS:** DDS attaches Quality of Service policies to topics, data readers, and data writers, for example reliability, durability, history, deadline, latency budget, partition, and ownership. These policies let the middleware match timing and delivery behaviour to the data, rather than only moving bytes ([OMG DDS](https://www.omg.org/spec/DDS/), [RTI status of DDS in AUTOSAR](https://www.rti.com/blog/status-of-dds-in-autosar)).
- **Adaptive binding:** the AUTOSAR DDS Network Binding expresses service interfaces in DDS-IDL. Events map to DDS topics, methods use DDS-RPC, and service instance coupling uses DDS partitions named after the service ID so that a proxy receives data from its bound instance. Native DDS applications can participate on the same data bus ([RTI, Integrating DDS Into the AUTOSAR Adaptive Platform](https://www.rti.com/blog/integrating-dds-into-the-autosar-adaptive-platform), [RTI, Implementing AUTOSAR's DDS Network Binding](https://www.rti.com/blog/implementing-autosars-dds-network-binding), [OMG DDS-RPC](https://www.omg.org/spec/DDS-RPC/)).
- **Classic module:** the Classic Dds BSW module (introduced in R22-11) implements entity management, QoS, DDSI-RTPS, serialization, data filtering and reordering, persistency, retransmission, security, E2E protection, and PduR interaction ([CP SWS Data Distribution Service R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)).
- **Security:** DDS Security covers authentication, access control, and cryptographic protection of DDS participants and data; AUTOSAR R23-11/R26-11 documentation includes DDS security integration ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [FO PRS DDS Communication Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSCommunicationProtocol.pdf)).

**When DDS is the better fit than SOME/IP** *(assumption based on protocol properties)*:

- The system already uses DDS tools, types, or ROS 2-style ecosystems, or needs a data-centric model with rich per-topic QoS.
- Many-to-many data distribution with configurable durability, history, and deadline policies dominates over strict client/server RPC.
- The project wants ONE data bus for AUTOSAR and non-AUTOSAR participants.

**When SOME/IP is the better fit** *(assumption)*:

- Native AUTOSAR Classic and Adaptive interworking is the priority, for example a Classic zone ECU exposing services to an Adaptive HPC.
- The service model is RPC- and event-centric with SOME/IP-SD and simple UDP/TCP endpoints.
- The project wants the smallest protocol surface shared by both AUTOSAR platforms.

### 3.5 IPC and zero-copy

- Adaptive applications are separate processes with separate address spaces. Intra-machine communication therefore needs an IPC mechanism; AUTOSAR `ara::com` leaves the internal IPC implementation open and allows network bindings such as a dedicated IPC binding ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf), [AP SWS Communication Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- Typical IPC options are **Unix domain sockets** and **shared memory**. Unix domain sockets are simple and portable; shared memory avoids the copy between processes if the data layout is shared ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf), [Eclipse iceoryx](https://www.eclipse.org/community/eclipse_newsletter/2019/december/4.php)).
- The `ara::com` event API supports zero-copy through `SampleAllocateePtr`: the application allocates a sample through the binding, writes directly into shared memory, and hands ownership to `Send`; the binding and receivers work with pointers instead of copying the payload into the application heap ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf)).
- Event data can be buffered in kernel space (pipes, sockets), in shared memory, or in an IPC daemon process. Each option has different overhead and protection properties ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf)).
- **Eclipse iceoryx** is an open-source shared-memory publish-subscribe IPC used in automotive SOA stacks. It is based on shared memory with lock-free queues and reference-counted memory chunks, and it supports Linux and QNX. iceoryx traces back to Bosch's zero-copy DADDY work contributed to `ara::com` ([Eclipse iceoryx](https://www.eclipse.org/community/eclipse_newsletter/2019/december/4.php), [Eclipse iceoryx GitHub](https://github.com/eclipse-iceoryx/iceoryx), [iceoryx AUTOSAR SOA example](https://github.com/eclipse-iceoryx/iceoryx-automotive-soa)).
- Zero-copy requires compatible memory layout on both sides. If the two processes use different serialization rules, a serialization or deserialization step reintroduces copies, and complex data with pointers or heap containers cannot simply be shared across processes ([Eclipse iceoryx](https://www.eclipse.org/community/eclipse_newsletter/2019/december/4.php), [AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf)).

**Engineering warning:** shared memory is a deliberate shared region between processes and therefore a controlled break in process isolation. It needs access control, lifecycle management for both participants, and careful synchronization *(assumption; consistent with the process isolation requirement in [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf))*.

### 3.6 DoIP overview

DoIP (Diagnostics over Internet Protocol, ISO 13400-2) is not a service-oriented middleware protocol; it is the diagnostic transport that shares the Ethernet backbone with SOME/IP and DDS.

- DoIP carries UDS diagnostic messages in ISO 13400-2 payloads over TCP and UDP, typically on port **13400**. Mandatory ISO 13400-2 features include vehicle network integration, vehicle announcement and discovery, basic status retrieval, connection establishment and maintenance, data routing to and from vehicle subcomponents, and error handling. Entity status, TLS, and firewall capabilities are optional ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)).
- A DoIP message starts with an 8-byte generic header: protocol version, inverse protocol version, 2-byte payload type, and 4-byte payload length. Protocol version 0x02 is used in the referenced ISO 13400-2:2019 generation and the CP SWS lists 0x02 as the example value ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)).
- Key payload types include 0x0001 vehicle identification request, 0x0004 vehicle announcement or identification response, 0x0005 routing activation request, 0x0006 routing activation response, 0x0007 alive check request, 0x0008 alive check response, 0x4001/0x4002 entity status request and response, 0x4003/0x4004 power mode request and response, 0x8001 diagnostic message, 0x8002 diagnostic message positive acknowledgement, and 0x8003 diagnostic message negative acknowledgement ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)).
- UDP is used for vehicle discovery, announcements, and status; TCP is used for routing activation and diagnostic messages. Before diagnostic messages flow, the tester activates routing by sending a routing activation request and receiving a response with the activation code ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [DoIP protocol reference](https://autoas.github.io/as/doc/EN/DoIP.html)).

### 3.7 REST/HTTP where it is used

REST/HTTP is used at diagnostic, vehicle-data, and off-board edges. It is not a replacement for SOME/IP or DDS inside hard real-time control paths *(engineering statement consistent with the referenced specifications)*.

| Use | Protocol and data model | Where specified | Notes |
|---|---|---|---|
| Service-Oriented Vehicle Diagnostics (SOVD) | HTTP/REST with JSON, OpenAPI definition, TLS; UDS is a subset; no ODX needed on the client side | [ASAM SOVD](https://www.asam.net/standards/detail/sovd/), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) | Remote, proximity, and in-vehicle diagnostics of HPCs and Classic ECUs; ASAM SOVD 1.0.0 was released 30 June 2022 |
| Automotive API Gateway | VISS server over HTTP, WebSocket, and MQTT; data model is the COVESA VSS catalog; TLS 1.2 mandatory; access control required | [AP EXP Automotive API R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf), [AP SWS Automotive API Gateway R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf) | Vehicle service cluster introduced in R24-11; first release focuses on off-board clients; maps VSS leaves to `ara::com` fields and methods |
| OTA backend and campaign | HTTPS for package download and campaign control is the typical industry pattern; AUTOSAR requires authentication of the vehicle package and backend interaction | [AP RS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) | The HTTPS endpoint, API, and user notification are OEM-specific *(assumption for the transport)*; AUTOSAR standardizes the in-vehicle V-UCM and UCM behaviour |

**SOVD reference architecture.** AUTOSAR describes an SOVD edge node with an SOVD Gateway (HTTP reverse proxy such as an mDNS-discoverable endpoint), a Diagnostic Manager acting as SOVD server, and an SOVD-to-UDS translation block that behaves like an on-board test client towards Classic ECUs. Access uses OAuth tokens and a proximity challenge mechanism ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)). Details are in [coexistence-in-zonal.md](coexistence-in-zonal.md).

## 4. Platform Choices and Protocol Selection

| Requirement | First choice | Alternative | Reason |
|---|---|---|---|
| AUTOSAR Classic to Adaptive service calls and events on Ethernet | SOME/IP with SOME/IP-SD | DDS on both sides | SOME/IP is the native service protocol shared by both platforms and has a Classic stack ([AP SWS CM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf), [CP SWS SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf)) |
| Data-centric distribution with per-topic QoS or DDS ecosystem interop | DDS | SOME/IP pub-sub | DDS has standardized QoS and DDSI-RTPS interoperability ([FO PRS DDS R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSCommunicationProtocol.pdf), [RTI](https://www.rti.com/blog/status-of-dds-in-autosar)) |
| High-throughput communication between processes on one Adaptive machine | IPC, with shared memory if payloads are large | SOME/IP over loopback | Avoids network stack and copies; zero-copy is possible only with compatible memory layout ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf)) |
| Many small periodic signals on CAN, LIN, or FlexRay | Classic COM signals | SOME/IP signal-based binding | Static signal routing is the Classic baseline; conversion to services costs configuration and latency ([CP EXP Layered Software Architecture R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)) |
| Adaptive application needs Classic signals | Signal-based network binding (Signal-Based SOME/IP or Signal-Based Static) or a gateway S2S translator | SOME/IP service on the Classic gateway | AUTOSAR specifies signal-based bindings and ServiceInstanceToSignalMapping ([AP SWS CM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)) |
| UDS diagnostics over Ethernet | DoIP | OEM-specific UDS transport via Diagnostic Management transport API | ISO 13400-2 is the standard Ethernet diagnostic transport ([CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)) |
| Self-describing diagnostics for HPCs and Classic ECUs | SOVD over HTTP/REST with SOVD-to-UDS translation | UDS over DoIP for Classic | SOVD is designed for HPC and modern diagnostic applications ([ASAM SOVD](https://www.asam.net/standards/detail/sovd/)) |
| Cloud or mobile clients reading vehicle data | Automotive API Gateway (VISS/VSS over HTTP, WebSocket, or MQTT) | OEM-specific REST API or backend | Standardized Vehicle API cluster since R24-11 ([AP EXP Automotive API R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf)) |

**Choice cautions**

- **Do not mix serialization assumptions.** SOME/IP serialization, DDS-IDL, and Classic COM signal layout are different. Signal-based SOME/IP supports both Classic signal serialization and SOME/IP serialization, and the serializer is selected per event deployment; a mixed service must be configured deliberately ([AP SWS CM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf)).
- **Discovery scope matters.** SOME/IP-SD is UDP multicast and/or unicast based; DDS has its own discovery (SPDP and SEDP over DDSI-RTPS). Both produce background traffic that grows with the number of participants *(assumption)*; segment networks and plan discovery parameters ([FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [OMG DDSI-RTPS 2.5](https://www.omg.org/spec/DDSI-RTPS/2.5/)).

## 5. Safety, Security, Diagnostics, and Update Concerns

**Safety and end-to-end protection**

- SOME/IP allows an E2E header between Return Code and payload when E2E protection is applied; the exact offset is configurable ([FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)).
- The Classic Dds module includes E2E protection in its functional scope ([CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf)).
- Safety-related end-to-end communication must also defend against message loss, duplication, delay, and corruption using E2E profiles or equivalent mechanisms selected in the safety concept; CRC and counter-based checks are typical *(assumption consistent with AUTOSAR E2E and safety requirements in [AUTOSAR FO RS Safety R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf))*.

**Security**

- SOME/IP-SD and SOME/IP are plain UDP/TCP protocols. AUTOSAR separately specifies SecOC for `ara::com` with freshness value management and AEAD nonces; network-level mechanisms include TLS/DTLS, IPsec, MACsec, and DDS Security ([AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Release Event](https://www.autosar.org/news-events/release-event)).
- DoIP security: ISO 13400-2:2025 lists TLS as an optional feature and firewall capabilities as optional; DO NOT assume DoIP is secured unless TLS or network segmentation is configured ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).
- SOVD uses HTTP over TLS in the AUTOSAR Diagnostic Management and adds OAuth-token-based authorization and a proximity challenge ([AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).
- Engineering consequence *(assumption)*: service discovery should run only on trusted, segmented in-vehicle VLANs, and remote or off-board access should terminate at a gateway or firewall (`ara::fw`, SOVD Gateway, or OEM security gateway), not directly on the service network.

**Diagnostics and update interaction**

- Diagnostics uses the same Ethernet backbone as services: DoIP and SOVD share the physical network with SOME/IP-SD and DDS discovery traffic. During diagnostics or update, the network may be busy or partially shut down; `CommunicationControl` and `ControlDTCSetting` services are used to manage this, and the Classic network management and AP network management clusters coordinate communication states ([AUTOSAR CP SWS Dcm R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AP SWS State Management R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf)).
- Update packages are transferred to UCM separately from diagnostic messaging; UCM uses its own transfer, verification, activation, and rollback sequence, while V-UCM coordinates the campaign in the vehicle ([AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), [AP SWS V-UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)).

## 6. Key Requirement Categories

IDs are proposed handbook IDs local to this middleware section; they are not AUTOSAR requirement identifiers.

| Category | What belongs here | Example proposed IDs |
|---|---|---|
| Functional | Service offer, find, subscribe, method call, field access, event delivery, eventgroup grouping, DoIP routing, SOVD resource mapping | REQ-MW-SOA-001, REQ-MW-SOA-002 |
| Performance and timing | Method response time, event latency and jitter, subscription time, TTL and offer delay, UDP versus TCP thresholds, zero-copy requirements | REQ-MW-SOA-010, REQ-MW-SOA-011 |
| Safety | E2E protection profile, CRC and sequence counter, supervision of service availability, behaviour on lost events | REQ-MW-SOA-020 |
| Security | TLS or MACsec for service traffic, DDS Security, SecOC freshness, SOVD authorization, discovery isolation | REQ-MW-SOA-030, REQ-MW-SOA-031 |
| Diagnostics and configuration | DoIP payload types and routing activation, SOVD endpoints, DEXT data, SD timing parameters | REQ-MW-SOA-040 |
| Interface | Service ID, instance ID, major and minor version, method and event IDs, field semantics, serialization layout, IDL or ARXML definitions | REQ-MW-SOA-050, REQ-MW-SOA-051 |
| Update | Compatibility of service versions during UCM activation, handling of service unavailability during update, rollback of service configuration | REQ-MW-SOA-060 |

## 7. Key Scenario Categories

| Scenario class | Example | Expected middleware behaviour |
|---|---|---|
| Normal operation | Adaptive HPC client calls a method on a Classic zone ECU service | Offer received, request sent over SOME/IP, response correlated by Request ID, return code checked |
| Normal operation | Many subscribers consume a camera or radar topic over DDS | DDS discovery matches readers and writers with compatible QoS; topics delivered per QoS |
| Boundary | Payload grows beyond the UDP payload recommendation | SOME/IP uses TCP or SOME/IP-TP segmentation; receiver reassembles segments |
| Boundary | TTL for a service offer expires because the provider stops sending offers | Clients mark the instance unavailable and may send FindService |
| Network loss | Eventgroup subscription stops receiving notifications | Application treats events as stale after its own deadline; client re-subscribes or discovers again |
| Network loss | DDS participant crashes | DDS discovery detects liveliness loss; readers see the instance as not alive |
| Failure | Malformed SOME/IP message or wrong length | Receiver discards and reports a malformed error; no corrupted data reaches the application |
| Diagnostics | Tester discovers vehicle, activates routing, and sends UDS over DoIP | UDP discovery response, TCP routing activation, 0x8001 diagnostic message, ACK 0x8002 |
| Diagnostics | SOVD client reads DTCs from a Classic ECU through an Adaptive HPC | SOVD Gateway routes to SOVD-to-UDS translation; UDS response is mapped back to SOVD JSON |
| Security | Unauthorized host sends OfferService on the service VLAN | Firewall or switch ACL drops traffic; discovery does not accept the rogue offer |

## 8. Protocol Diagrams

### 8.1 Communication stack and protocol roles

```mermaid
flowchart TB
    SKEL["Server skeleton: service implementation"]
    PROXY["Client proxy: service consumer"]
    LB["ara::com C++ language binding"]
    NB["Network binding: SOME/IP, DDS, IPC, signal-based"]
    IPC["IPC transport: shared memory or Unix domain sockets"]
    SOMEIP["SOME/IP and SOME/IP-SD over UDP and TCP"]
    DDSM["DDS over DDSI-RTPS with QoS"]
    ETH["Automotive Ethernet backbone and gateways"]
    DIAG["DoIP carrying UDS over TCP and UDP"]
    EDGE["REST and HTTP at edges: SOVD, VISS, OTA"]
    SKEL --> LB
    PROXY --> LB
    LB --> NB
    NB --> IPC
    NB --> SOMEIP
    NB --> DDSM
    SOMEIP --> ETH
    DDSM --> ETH
    DIAG --> ETH
    EDGE --> ETH
```

### 8.2 SOME/IP-SD offer and subscribe sequence

```mermaid
sequenceDiagram
    participant CSD as Client SOME/IP-SD
    participant SSD as Server SOME/IP-SD
    participant S as Server skeleton
    CSD->>SSD: FindService over UDP port 30490
    SSD-->>CSD: OfferService with service and instance IDs, endpoint, TTL
    CSD->>CSD: Store endpoint and start TTL timer
    CSD->>SSD: SubscribeEventgroup with client endpoint and TTL
    SSD->>S: Register client for eventgroup
    SSD-->>CSD: SubscribeEventgroupAck with TTL
    S-->>CSD: SOME/IP NOTIFICATION event messages
    SSD-->>CSD: Cyclic OfferService before TTL expiry
    Note over CSD,SSD: StopOfferService or TTL zero ends availability
```

### 8.3 Zero-copy IPC path

```mermaid
flowchart LR
    PUB["Publisher process"] -->|"Allocate and write sample"| SHM["Shared memory pool"]
    SHM -->|"Read loaned sample"| SUB["Subscriber process"]
    PUB -.->|"Control message"| UDS["Unix domain socket"]
    SUB -.-> UDS
    REG["Local service registry"] -.-> PUB
    REG -.-> SUB
```

### 8.4 DoIP discovery, routing activation, and diagnostic exchange

```mermaid
sequenceDiagram
    participant T as Diagnostic tester
    participant D as DoIP entity or gateway
    participant ECU as Target ECU
    T->>D: UDP vehicle identification request on port 13400
    D-->>T: Vehicle announcement with VIN, EID, logical address
    T->>D: TCP connect to port 13400
    T->>D: Routing activation request 0x0005
    D-->>T: Routing activation response 0x0006 with code 0x10
    T->>D: Diagnostic message 0x8001 carrying UDS request
    D-->>T: Diagnostic message positive ack 0x8002
    D->>ECU: Route UDS request to target
    ECU-->>D: UDS response
    D-->>T: Diagnostic message 0x8001 carrying UDS response
```

## 9. Open Questions and Research Gaps

- **SOME/IP-SD versus DDS discovery at vehicle scale** - public measurements of discovery traffic, convergence time, and CPU cost on a zonal Ethernet backbone are scarce.
- **DDS implementation maturity on Classic MCUs** - the DDS BSW module is standardized since R22-11, but footprint and performance on mid-range MCUs need project-specific evaluation.
- **Zero-copy standardization boundary** - `ara::com` exposes zero-copy capability, but the shared-memory transport, memory allocator, and layout compatibility rules are implementation-specific; portability between Adaptive stacks is not guaranteed ([AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf)).
- **Security of discovery** - SOME/IP-SD is unauthenticated plain UDP in the base specification; how OEMs protect discovery at scale, beyond VLAN and firewall separation, is not publicly standardized.
- **SOVD over DoIP and TLS in production** - SOVD and AUTOSAR DM are specified, but deployment evidence on Classic ECUs (via translation) and on TLS-enabled DoIP is still maturing ([AP EXP SOVD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2)).
- **iceoryx classic versus iceoryx2** - the iceoryx project marks iceoryx classic as maintenance mode with security fixes only and focuses on iceoryx2; which versions are deployed in production Adaptive stacks is not publicly tracked ([Eclipse iceoryx GitHub](https://github.com/eclipse-iceoryx/iceoryx)).
- **REST/HTTP APIs beyond SOVD and VISS** - AUTOSAR standardizes SOVD and the Automotive API Gateway, but the OTA backend API and many vehicle cloud APIs remain OEM-specific.

## 10. Related Pages and Links

- [Middleware overview](README.md)
- [Classic AUTOSAR Platform](classic-autosar.md)
- [Adaptive AUTOSAR Platform](adaptive-autosar.md)
- [Classic vs Adaptive AUTOSAR](classic-vs-adaptive.md)
- [Execution, Health Management, and Update](execution-and-health-management.md)
- [Coexistence in Zonal and Central-HPC Architectures](coexistence-in-zonal.md)
- Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| SOME/IP uses a 16-byte big-endian header with Message ID, Length, Request ID, Protocol Version, Interface Version, Message Type, and Return Code; UDP payload recommendation is 1400 bytes, with TCP or SOME/IP-TP for larger messages | [FO PRS SOME/IP Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [Open SOME/IP Specification 26-11](https://some-ip.com/open-someip-specification/open_someip_specification_2026-11.pdf), [SOME/IP protocol reference](https://autoas.github.io/as/doc/EN/SOMEIP-SD.html) | AUTOSAR specification plus the independent Open SOME/IP specification; accessed 2026-12-25 |
| SOME/IP-SD uses UDP, Message ID 0xFFFF8100, default port 30490, and entries with TTL semantics (0 stop, 0xFFFFFF reboot-valid) | [FO PRS SOME/IP-SD R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [SOME/IP-SD explained](https://dbcutility.com/blog/some-ip-sd-explained), [CP SWS Service Discovery R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf) | Normative plus independent packet-level references; accessed 2026-12-25 |
| DDS is an OMG data-centric publish-subscribe standard; AUTOSAR AP has a DDS network binding and CP has a Dds BSW module since R22-11; both use DDSI-RTPS | [OMG DDSI-RTPS 2.5](https://www.omg.org/spec/DDSI-RTPS/2.5/), [FO PRS DDS R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSCommunicationProtocol.pdf), [CP SWS DDS R22-11](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf), [RTI](https://www.rti.com/blog/integrating-dds-into-the-autosar-adaptive-platform) | Normative and vendor confirmation; accessed 2026-12-25 |
| `ara::com` supports zero-copy event transfer through shared memory while the binding and allocator are implementation-specific | [AP EXP ARACom API R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf), [Eclipse iceoryx](https://www.eclipse.org/community/eclipse_newsletter/2019/december/4.php), [iceoryx GitHub](https://github.com/eclipse-iceoryx/iceoryx) | Normative plus open-source implementation; accessed 2026-12-25 |
| DoIP (ISO 13400-2) uses UDP discovery and TCP routing activation plus diagnostic messages on port 13400; TLS is optional in the 2025 edition | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [DoIP payload type reference](https://autoas.github.io/as/doc/EN/DoIP.html) | ISO standard plus AUTOSAR specification; accessed 2026-12-25 |
| SOVD is an ASAM 1.0.0 HTTP/REST diagnostic API; AUTOSAR AP DM supports UDS and SOVD; Automotive API Gateway uses VISS over HTTP, WebSocket, and MQTT with VSS | [ASAM SOVD](https://www.asam.net/standards/detail/sovd/), [AP SWS Diagnostics R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AP EXP Automotive API R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf) | Normative from two standards bodies; accessed 2026-12-25 |

## References

1. AUTOSAR, *Explanation of Adaptive Platform Design R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf (accessed 2026-12-25)
2. AUTOSAR, *Specification of Communication Management R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf (accessed 2026-12-25)
3. AUTOSAR, *Explanation of ara::com API R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_EXP_ARAComAPI.pdf (accessed 2026-12-25)
4. AUTOSAR, *Explanation of ara::com API R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/AP/AUTOSAR_EXP_ARAComAPI.pdf (accessed 2026-12-25)
5. AUTOSAR, *SOME/IP Protocol Specification R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf (accessed 2026-12-25)
6. AUTOSAR, *SOME/IP Service Discovery Protocol Specification R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf (accessed 2026-12-25)
7. AUTOSAR, *Specification of Service Discovery R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_ServiceDiscovery.pdf (accessed 2026-12-25)
8. AUTOSAR, *Specification of SOME/IP Transformer R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransformer.pdf (accessed 2026-12-25)
9. AUTOSAR, *Specification of SOME/IP Transport Protocol R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SOMEIPTransportProtocol.pdf (accessed 2026-12-25)
10. AUTOSAR, *DDS Communication Protocol Specification R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSCommunicationProtocol.pdf (accessed 2026-12-25)
11. AUTOSAR, *Requirements on Data Distribution Service R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_DataDistributionService.pdf (accessed 2026-12-25)
12. AUTOSAR, *Specification of Data Distribution Service in Classic Platform R22-11* - https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_SWS_ClassicPlatformDataDistributionService.pdf (accessed 2026-12-25)
13. AUTOSAR, *Specification of Diagnostic over IP R25-11* - https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf (accessed 2026-12-25)
14. AUTOSAR, *Specification of Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf (accessed 2026-12-25)
15. AUTOSAR, *Explanation of Service-Oriented Vehicle Diagnostics R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf (accessed 2026-12-25)
16. AUTOSAR, *Specification of Automotive API Gateway R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_AutomotiveAPIGateway.pdf (accessed 2026-12-25)
17. AUTOSAR, *Explanation of Automotive API R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_AutomotiveAPI.pdf (accessed 2026-12-25)
18. AUTOSAR, *Specification of Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
19. AUTOSAR, *Specification of Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
20. AUTOSAR, *Requirements on Vehicle Update and Configuration Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_VehicleUpdateAndConfigurationManagement.pdf (accessed 2026-12-25)
21. AUTOSAR, *Specification of State Management R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf (accessed 2026-12-25)
22. AUTOSAR, *Specification of Diagnostic Communication Manager R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-25)
23. AUTOSAR, *Layered Software Architecture R26-11* - https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-25)
24. AUTOSAR, *Safety Requirements R24-11* - https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-25)
25. AUTOSAR, *Adaptive Platform* - https://www.autosar.org/standards/adaptive-platform (accessed 2026-12-25)
26. AUTOSAR, *Release Event and R26-11 Q&A* - https://www.autosar.org/news-events/release-event (accessed 2026-12-25)
27. OMG, *DDS Interoperability Wire Protocol (DDSI-RTPS) 2.5* - https://www.omg.org/spec/DDSI-RTPS/2.5/ (accessed 2026-12-25)
28. OMG, *Data Distribution Service (DDS)* - https://www.omg.org/spec/DDS/ (accessed 2026-12-25)
29. OMG, *DDS-RPC* - https://www.omg.org/spec/DDS-RPC/ (accessed 2026-12-25)
30. ISO, *ISO 13400-2:2025 DoIP* - https://www.iso.org/standard/13400-2 (accessed 2026-12-25)
31. ASAM, *ASAM SOVD* - https://www.asam.net/standards/detail/sovd/ (accessed 2026-12-25)
32. SOME/IP, *SOME/IP details* - https://www.someip.com/details.shtml (accessed 2026-12-25)
33. SOME/IP, *Open SOME/IP Specification 26-11* - https://some-ip.com/open-someip-specification/open_someip_specification_2026-11.pdf (accessed 2026-12-25)
34. RTI, *Integrating DDS Into the AUTOSAR Adaptive Platform* - https://www.rti.com/blog/integrating-dds-into-the-autosar-adaptive-platform (accessed 2026-12-25)
35. RTI, *Connectivity at the Core: The Status of DDS in AUTOSAR* - https://www.rti.com/blog/status-of-dds-in-autosar (accessed 2026-12-25)
36. RTI, *Implementing AUTOSAR's DDS Network Binding* - https://www.rti.com/blog/implementing-autosars-dds-network-binding (accessed 2026-12-25)
37. Eclipse Foundation, *Eclipse iceoryx* - https://www.eclipse.org/community/eclipse_newsletter/2019/december/4.php (accessed 2026-12-25)
38. Eclipse iceoryx, *GitHub repository* - https://github.com/eclipse-iceoryx/iceoryx (accessed 2026-12-25)
39. Eclipse iceoryx, *iceoryx AUTOSAR SOA example* - https://github.com/eclipse-iceoryx/iceoryx-automotive-soa (accessed 2026-12-25)
40. Apex.AI, *Eclipse iceoryx Blueberry Speeds Up AUTOSAR and ROS 2* - https://www.apex.ai/post/eclipse-iceoryx-blueberry-speeds-up-autosar-and-ros-2 (accessed 2026-12-25)
41. DBC Utility, *SOME/IP and SOME/IP-SD explained with real packet bytes* - https://dbcutility.com/blog/some-ip-sd-explained (accessed 2026-12-25)
42. someipy, *Service Discovery Parameters* - https://someipy.readthedocs.io/en/latest/service_discovery.html (accessed 2026-12-25)
43. autoas, *AUTOSAR SOME/IP and SOME/IP-SD* - https://autoas.github.io/as/doc/EN/SOMEIP-SD.html (accessed 2026-12-25)
44. autoas, *AUTOSAR DoIP* - https://autoas.github.io/as/doc/EN/DoIP.html (accessed 2026-12-25)
