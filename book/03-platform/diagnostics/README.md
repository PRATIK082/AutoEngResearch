# Diagnostics Platform (UDS, DTC, DEM/DCM)

Vehicle diagnostics is the standardised interface between an external diagnostic tester (a UDS client) and one or more ECUs (UDS servers). It is used in development, end-of-line testing, service workshops and after-sales to read identification and live data, read and clear fault memory, run actuator tests and calibration routines, write coding, and reprogram firmware.

This page is the entry point for the diagnostics platform:

- [UDS Services and Diagnostic Transports](uds-services.md) - service overview (0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x28, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85), sessions and timing, SecurityAccess, ISO-TP, DoIP and UDSonLIN, and how body ECUs use diagnostics.
- [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md) - DTC encoding, the 8-bit DTC status byte, DTC lifecycle, severity, freeze frames and extended data, aging/healing, AUTOSAR Classic Dem/Dcm, Adaptive Diagnostic Management and the OBD-II boundary.
- This page - platform scope, software allocation, requirement and scenario categories, diagrams and open questions.

## 1. Domain Scope and Boundaries

**In scope**

- The UDS application layer per ISO 14229-1 and its transport bindings: UDSonCAN over ISO-TP (ISO 15765-2), DoIP (ISO 13400-2) and UDSonLIN (ISO 14229-7) routed by a LIN commander node ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html)).
- Diagnostic sessions, timing, access control, fault memory, event-related data, routine control, actuator control and firmware transfer as exposed by an ECU diagnostic stack (AUTOSAR Classic Dcm/Dem/FiM, Adaptive Diagnostic Management, or a bootloader).
- How body ECUs (BCM, door, seat, lighting and zone controllers) expose their faults, coding, actuator tests and calibration routines over this channel.
- Security and safety properties of the diagnostic interface, including the limits of SecurityAccess (0x27) and the link to ISO/SAE 21434 and UNECE R155.

**Out of scope (handled elsewhere or by other standards)**

- OTA campaign orchestration, update packaging, A/B partitions and rollback policy (platform OTA concerns); this page covers only the UDS transfer services used by a flashing sequence.
- Measurement and calibration protocols such as XCP, and development trace tools.
- Network management and wake-up design (E/E architecture and power modes); diagnostics consumes wake-up and communication state but does not define it.
- Generic OBD-II emissions compliance testing and certification.
- Functional safety mechanisms themselves; diagnostics must respect them and can be a safety-relevant interface.

**Operating conditions that shape diagnostics**

- Workshop and after-sales access often happens with ignition on or off, cable-connected to the OBD connector or a DoIP Ethernet port, and at low or high battery voltage.
- Non-default diagnostic sessions time out after S3Server without traffic (default 5000 ms per ISO 14229-1), so testers send TesterPresent (0x3E) and ECUs return to the default session when the tester disappears ([py-uds time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html)).
- Coding, actuator tests, routines and programming are typically gated by session, security level and vehicle conditions such as standstill or supply-voltage range; an ECU that cannot satisfy those conditions answers with NRC 0x22 conditionsNotCorrect.
- Body ECUs may be asleep when the vehicle is off; diagnostic traffic through the gateway must wake them and keep them awake for the duration of the session.

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical examples | Interfaces / networks |
|---|---|---|---|
| External diagnostic tester | Test equipment (UDS client) | OEM workshop tester, aftermarket scan tool, end-of-line tester, generic OBD-II scan tool | DoIP over Ethernet; UDSonCAN through the OBD connector or gateway; UDSonLIN routed by a LIN commander |
| Central gateway / DoIP edge node | Gateway ECU | Central gateway, domain controller with Ethernet switch | Ethernet (DoIP; TLS optional), CAN FD, LIN; routes by DoIP logical address or CAN identifier ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2)) |
| Body ECU | UDS server | BCM, door module, seat module, lighting driver, zone controller | CAN FD with ISO-TP; local LIN cluster; firmware download through a bootloader |
| Smart actuator / LIN slave | LIN responder node | Light switch, rain/light sensor, wiper motor, sunroof motor, alarm horn | LIN; signal-based diagnostics handled by the master, or UDSonLIN for class III nodes with an NAD ([ISO 14229-7:2022](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf)) |
| HPC / domain controller | Adaptive AUTOSAR diagnostic server | Central computer running Diagnostic Management (DM) | Ethernet / DoIP; UDS and, in newer releases, SOVD ([AUTOSAR AP SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf)) |
| Diagnostic description | Authoring data, not a bus node | ODX/PDX database or supplier CDD | Consumed by the tester, the Dcm configuration and the diagnostic specification ([Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf)) |

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning component (typical) | Safety / security relevance |
|---|---|---|---|
| Diagnostic session and access control | 0x10 DiagnosticSessionControl, 0x3E TesterPresent, 0x27 SecurityAccess, 0x29 Authentication | Dcm (session layer) and bootloader | High: gates coding, actuator tests, routines and flashing |
| Fault memory and DTC handling | 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, DTC status bits, snapshots, extended data, aging, warning indicator | Dem (Classic) / Diagnostic Management (Adaptive) with Dcm | Medium-high: fault evidence, degradation and driver warning |
| Identification and data access | 0x22 ReadDataByIdentifier, 0x2E WriteDataByIdentifier, standard and OEM DIDs | Dcm with SWCs and NvM | Medium-high: VIN, part numbers, coding and traceability |
| Actuator test and routines | 0x2F InputOutputControlByIdentifier, 0x31 RoutineControl | Dcm with application SWCs | High: commands physical actuators (lamps, locks, windows, seats) |
| Programming and data transfer | 0x34 RequestDownload, 0x35 RequestUpload, 0x36 TransferData, 0x37 RequestTransferExit, 0x31 erase/check, 0x11 ECUReset | Bootloader and Dcm | High: firmware integrity, authenticity and availability |
| Communication and DTC suppression | 0x28 CommunicationControl, 0x85 ControlDTCSetting | Dcm with ComM and Dem | Medium-high: can hide faults or silence bus traffic if misused |
| Transport and routing | ISO-TP, DoIP, LIN transport via a commander node | CanTp, DoIP stack, LIN master, gateway | High: externally reachable attack surface |
| OBD-II emissions interface | SAE J1979 / ISO 15031-5 services $01-$0A; OBDonUDS (SAE J1979-2) mapping onto UDS | Powertrain emissions ECUs behind the gateway, not body ECUs | Regulatory (emissions) |

See [UDS Services and Diagnostic Transports](uds-services.md) for service semantics and [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md) for fault-memory behaviour.

## 4. Software Platform Choices

- **Classic AUTOSAR (body ECUs, lighting, door, seat, zone controllers).** The diagnostic software is split across Dcm (Diagnostic Communication Manager), Dem (Diagnostic Event Manager) and FiM (Function Inhibition Manager). Dcm implements UDS communication, session/timing/security handling and service dispatch; Dem owns event processing, debouncing, event memory, snapshots, extended data, aging and healing; FiM uses Dem event status to inhibit functions. The transport path is CanTp or DoIP into PduR, then Dcm; Dcm talks to ComM/BswM for communication modes and to SWCs through the RTE ([AUTOSAR CP SWS Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf)).
- **Bootloader plus application.** Programming services (0x34-0x37) are usually served by a bootloader image; the application jumps to it when the programming session is requested (0x10 0x02). Flashing depends on the bootloader, flash driver, signature checks and reset behaviour, not only on the application Dcm.
- **Adaptive AUTOSAR (HPC and domain controllers).** Diagnostics is a functional cluster: Diagnostic Management (DM) implements UDS services according to ISO 14229-1 and newer releases also act as an SOVD server, routing to subcomponents and reusing the same port instances as UDS for equivalent use cases ([AUTOSAR AP SWS Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [AUTOSAR AP EXP SOVD](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf)).
- **Bare-metal/RTOS body ECUs and LIN slaves.** A small diagnostic stack can implement only the required UDS subset; LIN slaves either rely on signal-based diagnostics in the LIN master (classes I/II) or act as independent UDS servers (class III) reached through the master using their NAD ([ISO 14229-7:2022](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf)).
- **Central gateway.** Acts as DoIP edge node and router: vehicle discovery and announcement, routing activation, diagnostic message routing to subcomponents, connection monitoring and optional TLS/firewall ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)).

## 5. Safety, Security, Diagnostics, and Update Concerns

- **Safety.** Body functions are often QM, but diagnostics can move real actuators through 0x2F and 0x31 (lamps, locks, windows, sunroof, seats). Engineering guidance: gate actuator tests on vehicle standstill, session, security level and a timeout; return control to the ECU on session end or reset; never bypass anti-pinch or obstruction protection during a test. Marking: **assumption/design guidance** unless an OEM specification says otherwise.
- **Security.** The diagnostic channel is externally reachable and can write coding, move actuators, clear fault memory and flash firmware. SecurityAccess (0x27) alone is weak: it is a one-off, unidirectional seed/key unlock with a shared secret algorithm, often deployed with static or low-entropy seeds and no attempt counter or delay. Use 0x29 Authentication where available (ISO 14229-1:2020 and later), TLS on DoIP where supported, gateway firewalling, secure boot, and a threat analysis and risk assessment per ISO/SAE 21434 and UNECE R155 ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), [Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel)).
- **Diagnostics.** Sessions start in default (0x01), time out back to default when S3Server expires, and re-lock security on session change, timeout or reset. Fault memory records status bits, snapshots and extended data; clearing via 0x14 deletes related data and resets status bits, so read before clearing. 0x85 ControlDTCSetting and 0x28 CommunicationControl are typically used during programming and must be restored afterwards.
- **Update.** A typical flashing sequence uses 0x10 0x02 (programming session), 0x27 SecurityAccess, 0x34/0x36/0x37 transfer, 0x31 check/erase routines and 0x11 reset, with 0x28 and 0x85 used around pre-programming. Exact sequences, addresses and checks are OEM-specific. Firmware rollback and A/B slots belong to the OTA platform.

## 6. Key Requirement Categories

| Category | What belongs here | Example IDs |
|---|---|---|
| Functional | Supported UDS service set per ECU, sessions, DIDs, RIDs, DTC list, coding parameters | Candidate pattern REQ-DIAG-SESSION-NNN (to be allocated in `book/04-requirements/`; no platform IDs are allocated on this page) |
| Performance / timing | P2ServerMax, P2*ServerMax, S3Server, ISO-TP STmin/block size, DoIP response and alive-check timeouts | Candidate pattern REQ-DIAG-TIMING-NNN |
| Safety | Actuator-test interlocks, reset preconditions, behaviour on loss of tester, safe return of control, fail-safe degradation | Candidate pattern REQ-DIAG-SAFE-NNN |
| Security | Access control for 0x2E/0x2F/0x31/0x34-0x37, 0x27 hardening or 0x29, TLS, gateway firewall, audit logging, secure boot | Candidate pattern REQ-DIAG-SEC-NNN |
| Diagnostics / configuration | DTC definitions, status masks, snapshot DIDs, aging/confirmation thresholds, indicators, coding, ODX version | Candidate pattern REQ-DIAG-CONF-NNN |

The ID patterns are proposals for the requirements owner; they are not requirements and must not be cited as existing IDs.

## 7. Key Scenario Categories

- **Normal diagnostic session:** tester discovers the vehicle, activates routing (DoIP) or opens an ISO-TP channel, enters extended session, unlocks security, reads DTCs, reads identification data, runs an actuator test or routine, returns to default session.
- **Boundary:** S3Server expiry mid-session, TesterPresent suppression, P2*/NRC 0x78 response pending, maximum DID length spanning multiple ISO-TP frames, DoIP concurrent tester connections and alive check.
- **Security failure:** wrong key (NRC 0x35), attempt limit reached (0x36), delay timer active (0x37), locked service requested (0x33), session change or reset re-locks.
- **Fault memory:** detect -> pending -> confirmed with snapshot, warning indicator on, healing, aging, manual clear via 0x14, event memory overflow.
- **Actuator / routine:** window normalisation, seat calibration, lamp test; precondition not met (NRC 0x22); tester disappears mid-routine; session ends and control returns to the ECU.
- **Programming:** interrupted 0x36 transfer, wrong block sequence counter (NRC 0x73), low voltage (NRC 0x92/0x93), reset after download, recovery via bootloader.
- **Network / power:** sleeping body ECU woken by diagnostic request, LIN slave missing (no-communication DTC in the master), gateway routing failure, loss of bus during session.

## 8. Domain-Level Diagrams

```mermaid
flowchart LR
    TESTER["External tester<br/>UDS client"] -->|"DoIP / Ethernet"| GW["Central gateway<br/>DoIP edge and router"]
    GW -->|"Ethernet / DoIP"| HPC["HPC diagnostic stack<br/>Adaptive Diagnostic Management"]
    GW -->|"CAN FD / ISO-TP"| BCM["Body ECU<br/>Classic AUTOSAR Dcm + Dem"]
    GW -->|"CAN / ISO-TP"| DOOR["Door, seat or lighting ECU"]
    BCM -->|"LIN 0x3C / 0x3D via NAD"| LIN["LIN slave<br/>signal-based or class III UDS"]
    BCM --> DEM["DEM event memory in NvM"]
    BCM --> SWC["Application SWCs<br/>monitors and actuators"]
    HPC --> ETH["Vehicle Ethernet ECUs"]
```

The tester-to-ECU session sequence is in [UDS Services and Diagnostic Transports](uds-services.md); the DTC lifecycle diagram is in [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md).

## 9. Open Questions and Research Gaps

- Which DID, RID, DTC and routine identifiers are standardised for this repository's body ECUs? The ECU diagnostic specifications and ODX/PDX data are not available in this wave; do not invent them.
- What are the OEM-specific confirmation, healing and aging thresholds and operation-cycle definitions for body ECUs? Public standards leave these to the OEM or regulation; the commonly cited 40-cycle value is an example, not a default.
- Is TLS on DoIP and 0x29 Authentication deployed on the target gateway/body ECUs, or is access control limited to 0x27? This changes the ISO/SAE 21434 risk treatment.
- Do the target LIN slaves implement class III UDS with an NAD, or only signal-based diagnostics stored by the LIN master?
- What is the ECU behaviour on loss of tester during an actuator test (timeout, return to default, output state)? Needs supplier confirmation.
- When should SOVD replace or complement UDS on the Adaptive platform, and how is routing between SOVD and UDS managed?

## 10. Related Domains and Links

- [UDS Services and Diagnostic Transports](uds-services.md)
- [DTC and AUTOSAR DEM/DCM](dtc-and-dem.md)
- Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
- [Domain template](../../../templates/domain-template.md)
- Sibling platform areas (middleware, OS and hypervisor, HPC, OTA) and the body domain pages are authored separately; no relative links are created here to avoid broken links.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| UDS application services are defined in ISO 14229-1; responses use SID + 0x40 and negative responses use 0x7F, SID, NRC | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) | accessed 2026-12-25 |
| Default/programming/extended/safety-system sessions exist; S3Server 5000 ms, P2Server 50 ms, P2*Server 5000 ms are the default timing values | [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), [AutoST: Diagnostic session](https://auto-st.com/glossary/diagnostic-session) | accessed 2026-12-25; ECU responses may advertise other values |
| DoIP (ISO 13400-2) provides vehicle discovery, routing activation and diagnostic message routing over IP; UDP/TCP port 13400, optional TLS port 3496 | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [python-doipclient](https://python-doipclient.readthedocs.io/en/latest/) | accessed 2026-12-25 |
| ISO-TP (ISO 15765-2) segments UDS over CAN with SF/FF/CF/FC frames and flow control | [Linux Kernel: ISO 15765-2](https://docs.kernel.org/networking/iso15765-2.html), [Wikipedia: ISO 15765-2](https://en.wikipedia.org/wiki/ISO_15765-2) | accessed 2026-12-25 |
| Classic AUTOSAR diagnostics splits Dcm, Dem and FiM; Dcm uses Dem for fault-memory services | [AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [Vector: Diagnostics with AUTOSAR and ODX](https://cdn.vector.com/cms/content/know-how/_technical-articles/diagnostics/Diagnostics_Autosar_ODX_Part1_HanserAutomotive_201110_PressArticle_EN.pdf) | accessed 2026-12-25 |
| UDSonLIN routes UDS through a LIN commander node using NAD and frames 0x3C/0x3D; class I/II slaves rely on signal-based diagnostics, class III are independent diagnostic entities | [ISO 14229-7:2022](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf), [py-uds: Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) | accessed 2026-12-25 |
| SecurityAccess (0x27) is a seed/key unlock with documented weaknesses; 0x29 Authentication was added in ISO 14229-1:2020; ISO/SAE 21434 and UNECE R155 govern cybersecurity engineering/management | [ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf) | accessed 2026-12-25 |
| Body electrical actuator tests (for example window motor control) are performed from a scan tool; LIN faults can produce no-communication entries for multiple slaves in the master | [Snap-on: Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing), [VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module) | accessed 2026-12-25; field-practice sources |

## References

1. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-7:2022 - UDS on local interconnect network (UDSonLIN)](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
3. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol (DoIP) - Part 2](https://www.iso.org/standard/13400-2) - accessed 2026-12-25.
4. [ISO 15031-5:2015 - Emissions-related diagnostic services](https://www.iso.org/standard/66368.html) - accessed 2026-12-25.
5. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
6. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25.
7. [AUTOSAR CP R25-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
8. [AUTOSAR CP R25-11 - Specification of Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25.
9. [AUTOSAR CP R25-11 - Specification of Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25.
10. [AUTOSAR AP R23-11 - Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf) - accessed 2026-12-25.
11. [AUTOSAR AP R24-11 - Explanation of Service-Oriented Vehicle Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SOVD.pdf) - accessed 2026-12-25.
12. [py-uds documentation - Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) - accessed 2026-12-25.
13. [py-uds documentation - Time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25.
14. [Linux Kernel documentation - ISO 15765-2 (ISO-TP)](https://docs.kernel.org/networking/iso15765-2.html) - accessed 2026-12-25.
15. [python-doipclient documentation](https://python-doipclient.readthedocs.io/en/latest/) - accessed 2026-12-25.
16. [Diadrom - UDS 0x29 authentication and ISO 21434: securing diagnostics](https://diadrom.com/insights/securing-the-diagnostic-channel) - accessed 2026-12-25.
17. [Snap-on - Body Electrical Operation and Testing](https://snapon.com/EN/UK/Diagnostics/News-Centre/technical-focus/body-electrical-operation-and-testing) - accessed 2026-12-25.
18. [VW J519 Body Control Module: Faults, Testing and Coding](https://ocsaly.com/vw-j519-body-control-module) - accessed 2026-12-25.
