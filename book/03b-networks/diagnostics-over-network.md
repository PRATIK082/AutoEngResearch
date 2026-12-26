# Diagnostics over Network (DoIP, UDSonCAN, UDSonLIN, Gateway Routing)

**Layer:** `book/03b-networks/` | **Status:** Draft baseline, 2026-12-26  
**Owner:** Network architecture and diagnostics engineering  
**Related pages:** [Diagnostics platform](../03-platform/diagnostics/README.md) | [UDS services and diagnostic transports](../03-platform/diagnostics/uds-services.md) | [DTC and AUTOSAR DEM/DCM](../03-platform/diagnostics/dtc-and-dem.md) | [Body domain diagnostics](../02-domains/body/07-diagnostics/README.md) | [Body diagnostic services and transports](../02-domains/body/07-diagnostics/diagnostic-services.md) | [Body DTC catalogue](../02-domains/body/07-diagnostics/dtc-catalogue.md) | [OTA platform](../03-platform/ota/README.md) | [Network security zones](network-security-zones.md) | [Network level chain](level-chain.md)  
**Canonical anchors:** `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-030`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-007`, `REQ-ZC-GATEWAY-008`, `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `SWC-ZC-GATEWAY`, `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-012`, `SCN-BODY-SYS-022`, `SCN-BODY-DOOR-039`, `PP-BODY-001`  
**Normative basis:** ISO 14229-1:2026, ISO 14229-2, ISO 14229-3:2022, ISO 14229-7:2022, ISO 15765-2:2024, ISO 13400-2:2025, ISO 17987, ISO 24089:2023, UNECE R156, AUTOSAR Classic and Adaptive Platform R25-11

This page specifies how a diagnostic request crosses vehicle network segments from an external tester to an end ECU, how gateway routing preserves UDS timing and security policy, how receiver-side lost-communication DTC `U0140-87` interacts with gateway supervision, and how OTA diagnostic sessions temporarily alter routing and DTC suppression. Generic UDS service semantics live in [Diagnostics platform](../03-platform/diagnostics/README.md) and its child pages; body-specific service profiles and DTC rows live in [Body domain diagnostics](../02-domains/body/07-diagnostics/README.md). The security policy applied at each boundary is defined in [Network security zones](network-security-zones.md). Unspecified identifiers and timing margins are *(illustrative)* or *(assumption)*.

## 1. Diagnostic Transport Stack and Addressing

| Binding | Standard and transport | Framing / addressing | Typical segment | Gateway role |
|---|---|---|---|---|
| DoIP / UDSonIP | ISO 13400-2:2025 over TCP/UDP port 13400; optional TLS on 3496 | Vehicle discovery `0x0001`-`0x0004`, routing activation `0x0005`/`0x0006`, diagnostic message `0x8001` with source/target 16-bit logical addresses; alive check `0x0007`/`0x0008` | Tester to gateway DoIP edge over automotive Ethernet | Terminate IP session, enforce `SEC-NET-006`/`SEC-NET-007`, translate to ISO-TP or LIN transport |
| UDSonCAN / DoCAN | ISO 14229-3:2022 over ISO-TP ISO 15765-2:2024 on CAN/CAN FD | ISO-TP SF/FF/CF/FC with N_As, N_Ar, N_Bs, N_Cr; 11-bit physical and functional request identifiers; CAN FD up to 64 data bytes | OBD connector channel, CAN FD body/chassis/powertrain buses | Route by physical/functional identifier mapping and logical-address table; supervise P2/P2* |
| UDSonLIN | ISO 14229-7:2022 over ISO 17987 LIN | LIN diagnostic frames `0x3C` (commander request) and `0x3D` (responder response) carrying NAD + PCI + UDS payload; class I/II signal-based, class III independent UDS server | LIN clusters behind BCM or zone controller | Commander node (BCM or zone controller `SWC-ZC-IO`) routes by NAD; stores signal-based LIN responder faults |
| Adaptive / SOVD boundary | AUTOSAR AP Diagnostic Management; SOVD explanation R24-11 | UDS over DoIP to per-VM logical ECU addresses; SOVD service authorization *(assumption where deployed)* | HPC and domain controllers | Reverse proxy and authorization check at border gateway |

**Default UDS timing** from ISO 14229-1/2: P2Server_max = 50 ms, P2*Server_max = 5000 ms, S3Server = 5000 ms; NRC `0x78` (requestCorrectlyReceived-ResponsePending) extends the wait within P2*. Gateway transit and ISO-TP segmentation consume part of the tester's P2 budget, so the routing overhead budget is at most 10 ms per direction *(illustrative)*, traceable to `REQ-ZC-GATEWAY-004` and `REQ-BODY-SYS-015`.

## 2. Gateway Routing Architecture

The topology below traces `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-007`, `REQ-BODY-SYS-012`, and `SCN-ZC-GATEWAY-004`. It combines the DoIP edge path from [Diagnostics platform](../03-platform/diagnostics/README.md) with the body LIN commander path from [Body domain diagnostics](../02-domains/body/07-diagnostics/README.md).

```mermaid
flowchart LR
    T["External Tester: DoIP or OBD CAN FD"] -->|"DoIP 0x0005 / 0x8001"| GW["Central Gateway / Zone Controller<br/>DoIP Edge and Diagnostic Router"]
    T -->|"UDSonCAN over OBD"| GW
    GW -->|"Allowed by SEC-NET-006 / 007"| DCM["Dcm DSL / DSD / DSP<br/>Session and Security Gate"]
    GW -->|"CAN FD ISO-TP"| BCM["BCM UDS Server<br/>and LIN Commander"]
    GW -->|"CAN FD ISO-TP"| DDM["Door / Seat / Lighting ECU"]
    GW -->|"DoIP"| HPC["HPC Adaptive Diagnostic Management"]
    BCM -->|"LIN 0x3C / 0x3D via NAD"| LIN["LIN Responders<br/>Sensor, Switch, Lamp, Panel"]
    DCM --> DEM["Dem: Event Memory and Snapshots"]
    DEM --> NVM["NvM: CRC DTC Storage"]
    DCM --> APP["Application SWCs and FiM"]
    GW --> WK["Wake / ComM Coordination"]
    GW --> LOG["Security Event Collector"]
```

**Routing rules enforced by `SWC-ZC-GATEWAY` (`REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008`):**

1. **Address translation.** Map DoIP target logical address to a CAN FD physical ISO-TP identifier pair or to the BCM/zone LIN commander for NAD-based forwarding. Functional requests are translated only where permitted by the diagnostic matrix.
2. **Session and security propagation.** The UDS session state and security level are owned by the target ECU's Dcm; the gateway enforces address/session allowlists (`SEC-NET-007`) and blocks high-privilege services without `0x27`/`0x29` unlock (`SEC-NET-008`). DoIP routing activation is not an authentication mechanism.
3. **Sleeping ECU wake.** A diagnostic request to a sleeping body ECU triggers a wake-capable CAN FD transceiver or NM wake frame; Dcm signals active diagnostic communication to ComM so the ECU stays awake until S3Server expires (`REQ-BODY-SYS-023`, `REQ-ZC-GATEWAY-006`).
4. **Timing supervision.** Gateway forwarding preserves P2/P2* budgets and tracks request/response pairing; a lost response sets a gateway diagnostic timeout event instead of silently retrying indefinite sequences.
5. **Degraded routing.** On bus-off or channel failure the gateway stops transmitting on the failed channel, marks its signals invalid, keeps other channels operational, and initiates CanSM recovery (`REQ-ZC-GATEWAY-007`, `REQ-BODY-SYS-022`).
6. **Wake-rate protection.** Repeated diagnostic wake attempts or latch-bounce-induced wake bursts are rate-limited (`SEC-NET-012`) to prevent parked battery drain as documented in [PP-BODY-001](../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md).

## 3. Receiver-Side Lost-Communication DTC `U0140`

`U0140` "Lost Communication With Body Control Module" is a generic SAE J2012 receiver-side lost-communication code: it is logged by **receiving** ECUs (gateway, door modules, cluster, lighting nodes) when expected BCM frames are missing. It is **not** a BCM self-fault. AUTOSAR Dem separates SAE J2012_4 DTC format from UDS DTC format; `U0140-87` uses failure-type byte `0x87` (missing message), and any UDS `0x19` presentation must state the configured DTC format mapping. Repository baseline: [Body DTC catalogue](../02-domains/body/07-diagnostics/dtc-catalogue.md), [DTC and AUTOSAR DEM/DCM](../03-platform/diagnostics/dtc-and-dem.md), [PP-BODY-001](../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md).

| Aspect | Specification in this network layer | Trace |
|---|---|---|
| Detection | Receiver supervises BCM frame age, alive counter, and E2E status; timeout 200 ms on CAN FD and 100 ms on LIN *(illustrative, function-page baseline)*, or repeated E2E failure, starts debounce | `REQ-BODY-SYS-020`, `REQ-DDM-DIAG-017`, `ALG-DIAG-004` |
| Attribution | Logging ECU is the receiver; gateway marks BCM source signals invalid and substitutes configured safe defaults; BCM does not store `U0140` for its own silence | `REQ-BCM-DIAG-007`, `REQ-DDM-DIAG-017`, `SCN-BODY-DOOR-039` |
| Evidence | Dem reports `PREFAILED` then `FAILED` with snapshot (message age, last alive counter, bus-off count, supply voltage, local latch state) and extended data; StbM/gPTP timestamp marks synchronization status | `REQ-BODY-SYS-013`, `REQ-ZC-GATEWAY-005` |
| Safe reaction | Door/lighting receivers hold local state, de-energise motors, reject new remote lock/cinch commands; local mechanical operation remains available; no permissive "confirmed closed" or "stationary" default | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`, `SCN-BODY-DOOR-039` |
| Healing and clear | Valid frames plus configured fault-free cycles heal `U0140-87`; aging clears event memory; `0x14` ClearDiagnosticInformation removes the record and its snapshot | `REQ-BODY-SYS-013`, `SCN-BODY-SYS-013` |
| Diagnostic suppression | During programming sessions, `0x85 02` ControlDTCSetting suspends DTC setting and `0x28` CommunicationControl silences normal/NM traffic; restore with `0x85 01` and `0x28 01` after flashing | `REQ-BODY-SYS-015`, `REQ-BODY-SYS-030` |
| Field-pattern link | Repeated latch bounce waking the network can leave `U0140` as passive/history in other ECUs; 80 ms latch debounce plus plausibility prevents the wake storm | `PP-BODY-001`, `REQ-BODY-DOOR-037` |

**Gateway-specific caveat:** a gateway bus-off on a segment can make all downstream ECUs lose BCM frames and log `U0140` even though the BCM itself is healthy. Diagnostic triage must read gateway and receiver snapshots (message age, bus-off counter) before attributing the root cause to the BCM.

## 4. OTA Diagnostic Session and Gateway Coordination

OTA campaign orchestration (A/B slots, campaign state, rollback) belongs to [OTA platform](../03-platform/ota/README.md) and UNECE R156 / ISO 24089; this section covers only the diagnostic transport and gateway routing interactions, traceable to `REQ-BODY-SYS-030`, `REQ-ZC-GATEWAY-004`, and `SCN-BODY-SYS-030`.

| Phase | Diagnostic traffic through gateway | Gateway and ECU gating | Recovery / safety constraint |
|---|---|---|---|
| Precondition check | `0x22` read supply voltage, RXSWIN/software version, standstill, park/charging state; `0x19` read DTCs | `SEC-NET-006`/`007` address filter; session default or extended | Abort programming if voltage or standstill precondition fails (NRC `0x22`) |
| Session and unlock | `0x10 0x02` programming session; `0x27` SecurityAccess or `0x29` Authentication | Re-lock on session change, S3Server timeout, or reset; HSM-backed seed or certificate check | No `0x34`-`0x37` without unlock (`SEC-NET-008`) |
| Quiesce | `0x28` CommunicationControl and `0x85 02` ControlDTCSetting on affected segments | Gateway suppresses induced `U0140`/lost-communication DTCs during intentional silence; holds sleep veto for campaign | Mandatory `0x85 01` and `0x28 01` restore after flash or abort |
| Transfer | `0x31` erase/check routines, `0x34` RequestDownload, `0x36` TransferData, `0x37` RequestTransferExit | Route by logical address; preserve P2/P2* with `0x78` response pending; signature and anti-rollback verified at OTA master and target (`SEC-NET-010`) | Wrong block sequence counter NRC `0x73`; low voltage NRC `0x92`/`0x93`; abort without activating image |
| Activation and reset | `0x11` ECUReset; bootloader jump and A/B slot swap | Gateway keeps diagnostic route alive through reset within configured window *(illustrative)* | Rollback on failed verification or power loss; restore DTC/communication settings |

## 5. Diagnostic Routing Sequence with U0140 and OTA Gating

The sequence below traces `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-DDM-DIAG-017`, `SCN-ZC-GATEWAY-004`, and `SCN-BODY-SYS-030`. DoIP activation messages, UDS SIDs, and NRCs are normative; DIDs, RIDs, and timing margins are *(illustrative)*.

```mermaid
sequenceDiagram
    participant T as External Tester / OTA Master
    participant GW as Gateway DoIP Edge
    participant DCM as Target ECU Dcm
    participant DEM as Target ECU Dem
    participant DDM as Receiver Door Module

    T->>GW: DoIP VehicleDiscovery 0x0001 and Announcement 0x0004
    T->>GW: DoIP RoutingActivationRequest 0x0005
    GW-->>T: 0x0006 positive after SEC-NET-006
    T->>GW: 0x8001 UDS 0x10 0x03 ExtendedSession
    GW->>DCM: Forward over CAN FD ISO-TP within 10 ms illustrative
    DCM-->>T: 0x50 0x03 P2 50 ms P2star 5000 ms
    Note over GW,DDM: BCM frames absent beyond 200 ms illustrative
    DDM->>DEM: Dem_SetEventStatus EVENT_U0140 PREFAILED then FAILED
    DEM-->>DCM: U0140-87 status and snapshot readable via 0x19
    T->>DCM: 0x19 0x02 ReadDTCByStatusMask
    DCM-->>T: 0x59 DTC list including U0140-87 receiver-side record
    T->>GW: 0x8001 UDS 0x10 0x02 ProgrammingSession for OTA
    GW->>DCM: Forward and hold diagnostic wake
    T->>DCM: 0x27 0x01 requestSeed then 0x27 0x02 sendKey
    DCM-->>T: 0x67 positive after HSM key check
    T->>DCM: 0x85 02 ControlDTCSetting off, 0x28 CommunicationControl
    Note over DDM,DEM: Induced U0140 suppressed while OTA silence active
    T->>DCM: 0x34 RequestDownload and 0x36 TransferData blocks
    DCM-->>T: 0x74 / 0x76 with 0x78 response pending where needed
    T->>DCM: 0x37 RequestTransferExit and 0x31 checkRoutine
    T->>DCM: 0x85 01 restore DTC setting and 0x28 01 restore comm
    T->>DCM: 0x11 ECUReset
    DCM-->>T: 0x51 positive and new application verifies signature
```

## 6. Gateway Diagnostic Router State Machine

The state machine below traces `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-007`, `REQ-BODY-SYS-014`, and `REQ-BODY-SYS-015`. Transition labels use plain words for GitHub Mermaid compatibility.

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> WAKE_PENDING: DoIP routing activation or CAN FD diagnostic request
    WAKE_PENDING --> ACTIVE_LOCKED: target ECU awake and session confirmed
    WAKE_PENDING --> IDLE: wake timeout or address denied
    ACTIVE_LOCKED --> ACTIVE_AUTH: 0x27 seed key or 0x29 authentication positive
    ACTIVE_LOCKED --> ACTIVE_LOCKED: read only 0x19 or 0x22 request
    ACTIVE_AUTH --> ACTIVE_LOCKED: session change or S3Server expiry
    ACTIVE_AUTH --> OTA_SUSPENDED: 0x10 0x02 and 0x85 02 and 0x28
    OTA_SUSPENDED --> ACTIVE_LOCKED: 0x85 01 and 0x28 01 restored
    OTA_SUSPENDED --> DEGRADED: bus off or power loss during transfer
    ACTIVE_AUTH --> DEGRADED: bus off or target timeout
    DEGRADED --> IDLE: CanSM recovery and P2 response restored
    ACTIVE_LOCKED --> IDLE: default session or S3Server expiry
```

## 7. Verification Matrix and Open Items

| Check | Method | Linked canonical IDs |
|---|---|---|
| DoIP discovery, routing activation, 0x8001 addressing, alive check | DoIP conformance tester on HIL | `REQ-ZC-GATEWAY-004`, `SCN-ZC-GATEWAY-004` |
| UDSonCAN ISO-TP segmentation and P2/P2* routing overhead | Bus trace and timing measurement | `REQ-BODY-SYS-015`, `REQ-ZC-GATEWAY-004` |
| UDSonLIN NAD routing and class I/II versus class III behaviour | LIN commander HIL negative test | `REQ-BODY-SYS-012`, `REQ-ZC-GATEWAY-004` |
| `U0140-87` receiver attribution, snapshot, healing, 0x14 clear | CAN FD frame-loss injection and UDS read | `REQ-DDM-DIAG-017`, `REQ-BODY-SYS-013`, `SCN-BODY-DOOR-039` |
| OTA diagnostic suppression and mandatory `0x85 01` restore | Multi-ECU OTA HIL campaign | `REQ-BODY-SYS-030`, `SCN-BODY-SYS-030` |
| Diagnostic firewall negative tests | Fuzz/penetration test, NRC verification | `REQ-ZC-GATEWAY-008`, `SCN-ZC-GATEWAY-006` |

**Open items:** (1) production DoIP TLS and `0x29` Authentication deployment are OEM-specific and unconfirmed in this baseline; (2) class III UDSonLIN responder support per LIN cluster requires supplier data; (3) exact gateway wake hold timeout across an OTA reset is *(illustrative)* and must be measured on target hardware; (4) UDS DTC format mapping between SAE J2012_4 `U0140-87` and OEM UDS DTCs must be confirmed in the ODX/PDX description.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| UDS application layer is ISO 14229-1:2026; DoCAN uses ISO 15765-2:2024 ISO-TP SF/FF/CF/FC; DoIP is ISO 13400-2:2025 on TCP/UDP 13400 with optional TLS 3496; UDSonLIN is ISO 14229-7:2022 via frames 0x3C/0x3D and NAD | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html), [AUTOSAR CP SWS DoIP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) | Standard / Verified |
| P2Server = 50 ms, P2*Server = 5000 ms, S3Server = 5000 ms defaults; NRC 0x78 response pending | [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) | Standard / Verified |
| DoIP provides no built-in authentication or encryption; routing activation and diagnostic message payload 0x8001 are defined by ISO 13400-2 | [ITU-T X.1381 (03/2023) PDF](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | Standard / Verified |
| `U0140` is a generic receiver-side "Lost Communication With Body Control Module" DTC, not a BCM self-fault; AUTOSAR Dem separates SAE J2012_4 and UDS DTC formats; FTB 0x87 denotes missing message | [OBD-Codes U0140](https://www.obd-codes.com/u0140), [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [Repo Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified (repo) / Reference (secondary) |
| UNECE R156 / ISO 24089 require authenticity and integrity of update packages, power and safety preconditions, and user information; programming uses 0x10 0x02, 0x34-0x37, 0x31 and 0x11 | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [Repo OTA platform](../03-platform/ota/README.md) | Standard / Verified |
| Classic AUTOSAR diagnostics splits Dcm, Dem and FiM; Dcm signals ComM during active diagnostic communication | [AUTOSAR CP SWS Dcm R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [Repo Body diagnostics](../02-domains/body/07-diagnostics/README.md) | Standard / Verified |
| Repository anchors for gateway routing, body DTC catalogue, and receiver-side DTC handling | [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), [Body DTC catalogue](../02-domains/body/07-diagnostics/dtc-catalogue.md), [PP-BODY-001](../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md) | Verified (repo baseline) |
| Gateway routing overhead at most 10 ms per direction, 200 ms CAN FD / 100 ms LIN supervision, 5 km/h standstill, 30 s override timeout, OTA reset wake-hold window, ISO-TP timing margins | Engineering assumptions in the repository baseline | (illustrative) / (assumption) |

## References

1. [ISO 14229-1:2026 - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25, Standard.
2. [ISO 14229-7:2022 - UDS on local interconnect network (UDSonLIN)](https://www.iso.org/standard/81381.html) - accessed 2026-12-25, Standard.
3. [ISO 15765-2:2024 - Road vehicles - Diagnostic communication over Controller Area Network (DoCAN)](https://www.iso.org/standard/84211.html) - accessed 2026-12-25, Standard.
4. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol (DoIP)](https://www.iso.org/standard/13400-2) - accessed 2026-12-25, Standard.
5. [ISO 17987-1:2025 - Local Interconnect Network (LIN)](https://www.iso.org/standard/85125.html) - accessed 2026-12-25, Standard.
6. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25, Standard.
7. [UNECE Regulation No. 156 - Software update and software updates management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25, Standard.
8. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-25, Standard.
9. [AUTOSAR CP SWS Diagnostic over IP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25, Standard.
10. [AUTOSAR CP SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25, Standard.
11. [AUTOSAR CP SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25, Standard.
12. [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25, Verified documentation.
13. [OBD-Codes - U0140 Lost Communication With Body Control Module](https://www.obd-codes.com/u0140) - accessed 2026-12-25, Reference (secondary).
14. Repository baseline: [Diagnostics platform](../03-platform/diagnostics/README.md), [UDS services and transports](../03-platform/diagnostics/uds-services.md), [DTC and DEM/DCM](../03-platform/diagnostics/dtc-and-dem.md), [Body diagnostics](../02-domains/body/07-diagnostics/README.md), [Body diagnostic services](../02-domains/body/07-diagnostics/diagnostic-services.md), [Body DTC catalogue](../02-domains/body/07-diagnostics/dtc-catalogue.md), [OTA platform](../03-platform/ota/README.md), [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) - accessed 2026-12-26, Verified repo sources.
