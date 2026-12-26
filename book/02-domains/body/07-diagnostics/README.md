# Body Domain Diagnostics

Body-domain diagnostics is the body-specific application of Unified Diagnostic Services (UDS): how a workshop tester or end-of-line tool reaches the BCM, door modules, seat module, lighting drivers, zone controller and LIN responders; how body ECUs store and report faults; and how diagnostic access is fenced off from safety and security mechanisms. This folder holds three linked pages:

- **This page** - diagnostic architecture, service overview, sessions, DTC lifecycle, aging and healing, freeze frames and extended data, readiness, DTC categories, OTA interaction, safety and security.
- [DTC Catalogue (Illustrative)](dtc-catalogue.md) - the illustrative body DTC table with detected-by ECU, fault type, status-byte behaviour, trigger, healing, freeze frame/extended data, linked function page and REQ/SCN, and safety/ASIL relevance.
- [Diagnostic Services and Transports](diagnostic-services.md) - the twelve-service body UDS inventory with request/response formats, sessions, security constraints, typical NRCs and body usage, plus LIN diagnostic frames 0x3C/0x3D and DoIP gateway routing.

Platform-level detail lives in [Diagnostics Platform](../../../03-platform/diagnostics/README.md), [UDS Services and Diagnostic Transports](../../../03-platform/diagnostics/uds-services.md) and [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md). Those pages define the generic protocol; this page applies it to the body domain and links every requirement and DTC back to the body function pages.

## 1. Purpose and Scope

**In scope**

- Body-domain diagnostic architecture: DCM and DEM in Classic AUTOSAR body ECUs, UDS over CAN FD (ISO-TP) and DoIP through the zone controller or central gateway, and LIN diagnostics through the BCM as LIN commander using diagnostic frames 0x3C/0x3D ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-3:2022](https://www.iso.org/standard/77323.html); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html), accessed 2026-12-25).
- The body-ECU service profile, sessions, timing, security access, negative response behaviour and the LIN/DoIP transport path ([Diagnostic Services and Transports](diagnostic-services.md)).
- DTC lifecycle, status byte, confirmation, healing, aging, persistence, freeze frames (snapshots), extended data, readiness/test completion and DTC categories ([DTC Catalogue](dtc-catalogue.md)).
- Safety and cybersecurity constraints on diagnostic access and actuator control, including OTA interaction.

**Out of scope (covered elsewhere)**

- Generic UDS semantics, ISO-TP segmentation, DoIP message format and AUTOSAR Dem/Dcm architecture - see the [Diagnostics Platform](../../../03-platform/diagnostics/README.md) pages.
- OTA campaign orchestration, update packaging, A/B partitions and rollback policy - see the [OTA platform](../../../03-platform/ota/README.md) and UNECE R156 / ISO 24089.
- Function-specific monitors, thresholds and degradation behaviour - owned by the body function pages and [08-failure-modes](../08-failure-modes/README.md).
- Generic OBD-II/EOBD emissions diagnostics - a powertrain and emissions concern, not a body-ECU profile ([ISO 15765-4:2021](https://www.iso.org/standard/78384.html), accessed 2026-12-25; [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 7).

**Requirements and scenarios this folder covers** (from the [body requirements catalogue](../04-requirements/requirements-catalogue.md) and [body scenarios](../05-scenarios/README.md); authoritative text stays on the owner pages):

| ID | Title | Covered here / in child pages |
|---|---|---|
| `REQ-BODY-SYS-012` | UDS service support | Service inventory and formats in [Diagnostic Services](diagnostic-services.md); section 3 below |
| `REQ-BODY-SYS-013` | DTC storage, snapshot and healing | Sections 5-7 below; [DTC Catalogue](dtc-catalogue.md) |
| `REQ-BODY-SYS-014` | Diagnostic access control and actuator override | Sections 4 and 10; security constraints in [Diagnostic Services](diagnostic-services.md) |
| `REQ-BODY-SYS-015` | Diagnostic timing and session behaviour | Section 4; sessions and timing in [Diagnostic Services](diagnostic-services.md) |
| `REQ-BODY-SYS-022` | Bus-off and network degradation recovery | Network DTC rows (U-codes, LIN) in [DTC Catalogue](dtc-catalogue.md) |
| `REQ-BODY-SYS-029` | Variant coding and configuration integrity | 0x2E/0x22/0x11 notes in [Diagnostic Services](diagnostic-services.md); section 10 |
| `REQ-BODY-SYS-030` | OTA software update coordination | Section 9 and [OTA platform](../../../03-platform/ota/README.md) |
| `SCN-BODY-SYS-012`..`SCN-BODY-SYS-015`, `SCN-BODY-SYS-022`, `SCN-BODY-SYS-029`, `SCN-BODY-SYS-030` | Diagnostic, network-loss, coding and OTA scenarios | Linked from sections 3-10 and the DTC catalogue |

Function-level diagnostic requirements that depend on this page include `REQ-BODY-DOOR-008`, `REQ-BODY-DOOR-010`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-045`, `REQ-BODY-EXT-022`, `REQ-BODY-EXT-028`, `REQ-BODY-INT-010`, `REQ-BODY-WIN-008`, `REQ-BODY-SEAT-010`, `REQ-BODY-SEAT-025`, `REQ-BODY-WIP-010`, `REQ-BODY-MIR-001`..`REQ-BODY-MIR-010`, `REQ-BODY-CLI-001`..`REQ-BODY-CLI-010`, and the planned `REQ-BODY-ACC-*` records.

## 2. Diagnostic Architecture in the Body Domain

A body diagnostic session spans four layers: the external tester, the DoIP edge/gateway at the zone controller, the CAN FD body backbone, and the LIN clusters behind the BCM or zone controller. In a Classic AUTOSAR body ECU, **Dcm** (Diagnostic Communication Manager) terminates UDS - its DSL handles session state, timing, security level and communication mode; its DSD checks whether the service and sub-function are allowed in the active session and whether the security level is unlocked; its DSP executes services or delegates them. **Dem** (Diagnostic Event Manager) owns the event model: debouncing, DTC status bits, operation cycles, event memory, freeze frames, extended data, aging, healing and warning indicators. **FiM** (Function Inhibition Manager) consumes Dem event status to inhibit dependent functions. Event memory, status bits, aging counters and event-related data are persisted through **NvM**, and programming services run in a separate **bootloader** after a programming-session jump ([AUTOSAR CP SWS Dcm, R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [AUTOSAR CP SWS Dem, R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25).

```mermaid
flowchart LR
    TESTER["Diagnostic tester<br/>UDS client"] -->|"DoIP over Ethernet"| GW["Central gateway or zone controller<br/>DoIP edge and router"]
    GW -->|"CAN FD / ISO-TP"| BCM["BCM<br/>UDS server and LIN commander"]
    GW -->|"CAN FD / ISO-TP"| DOOR["Door / seat / lighting ECU<br/>UDS server"]
    BCM -->|"LIN 0x3C / 0x3D via NAD"| LIN["LIN responders<br/>rain/light sensor, wiper motor,<br/>seat switches, mirror, HVAC panel"]
    BCM --> DCM["Dcm<br/>session, security, service dispatch"]
    DCM --> DEM["Dem<br/>event memory, status, snapshot,<br/>extended data, aging, healing"]
    DEM --> NVM["NvM fault memory"]
    DCM --> APP["Application SWCs and FiM<br/>monitors and actuators"]
    DOOR --> DDOOR["Local Dcm and Dem"]
```

| Element | Role in body diagnostics | Interface / standard |
|---|---|---|
| External tester | UDS client; workshop tester, end-of-line tester or aftermarket tool; sends UDS requests and keeps non-default sessions alive with 0x3E | DoIP over Ethernet, or UDSonCAN through the OBD connector/gateway; ISO 14229-1, ISO 13400-2 |
| Central gateway / zone controller | DoIP edge node and router: vehicle discovery and announcement, routing activation, diagnostic message routing by logical address, optional TLS and firewall; wakes sleeping body ECUs; in zonal E/E may host a body partition | DoIP (ISO 13400-2), CAN FD with ISO-TP (ISO 15765-2), LIN |
| BCM | UDS server and LIN commander for its clusters; routes LIN diagnostics using the responder's NAD; stores DTCs of signal-based LIN responders; central-locking, lighting, wiper, access and alarm coordinator | CAN FD / ISO-TP; LIN 0x3C/0x3D; ISO 14229-7 |
| Door / seat / lighting ECUs | UDS servers for their own functions; window/door, seat comfort and lighting driver fault memories; some are LIN responders or gateways to sub-nodes | CAN FD / ISO-TP, LIN, private actuator links |
| LIN responders | Rain/light sensor, wiper motor, seat switches/module, mirror, HVAC panel, ambient lighting nodes, alarm sensors; class I/II signal-based (faults stored in the commander) or class III UDS servers reached via NAD | LIN 2.x / ISO 17987; UDSonLIN ISO 14229-7 |
| Dcm, Dem, FiM, NvM | Classic AUTOSAR diagnostic software stack inside each body ECU; Dcm serves UDS, Dem owns event memory and event-related data, FiM inhibits functions, NvM persists fault memory | AUTOSAR Classic Platform R25-11 |
| Bootloader | Serves programming-session services (0x34-0x37, erase/check routines, reset) after `10 02`; protects firmware integrity and recovery | ISO 14229-1; OEM flashing specification |

**Transport notes.**

- **CAN FD (body backbone):** UDSonCAN (ISO 14229-3:2022) over ISO-TP (ISO 15765-2:2024) on CAN FD/Classical CAN. CAN FD carries up to 64 data bytes, reducing segmentation; ISO-TP still provides Single Frame, First Frame, Consecutive Frame and Flow Control with separate transport timers (N_As, N_Ar, N_Bs, N_Cr) ([ISO 15765-2:2024](https://www.iso.org/standard/84211.html); [Linux Kernel ISO 15765-2 documentation](https://docs.kernel.org/networking/iso15765-2.html), accessed 2026-12-25).
- **Ethernet / DoIP:** the tester discovers the vehicle (0x0001-0x0004), activates routing (0x0005/0x0006) on TCP port 13400, and sends diagnostic messages (payload type 0x8001) addressed by 16-bit logical addresses. The gateway forwards them to the target body ECU's CAN FD identifiers/ISO-TP channel or to the BCM for LIN routing; optional TLS runs on TCP port 3496 and TLS/firewall are optional ISO 13400-2:2025 features ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-25; details in [Diagnostic Services](diagnostic-services.md), section 6).
- **LIN:** LIN diagnostic frames 0x3C (commander request) and 0x3D (responder response) carry NAD + PCI + UDS payload; class I/II responders are signal-based with DTCs stored in the LIN commander, while class III responders are independent UDS servers addressed by their NAD ([ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf); [py-uds Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html), accessed 2026-12-25; details in [Diagnostic Services](diagnostic-services.md), section 5).
- **Not the body profile:** ISO 15765-4:2021 specifies the emissions-related OBD-on-CAN diagnostic link, not manufacturer-enhanced body diagnostics; body ECUs are diagnosed with UDS 0x19/0x14/0x22/0x2E/0x31 through an OEM tester and ODX description ([ISO 15765-4:2021](https://www.iso.org/standard/78384.html), accessed 2026-12-25; [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 7.2).
- **Power and wake-up:** body ECUs are often battery-fed and may be asleep when the vehicle is off. Diagnostic traffic routed by the gateway must wake the target ECU; AUTOSAR Dcm signals active diagnostic communication to ComM so the ECU stays awake for the session, and after S3Server expires the session falls back to default and the ECU may sleep again ([AUTOSAR CP SWS Dcm](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), section 7.2.4.1, accessed 2026-12-25; [Power Modes](../../../01-vehicle-ee-architecture/power-modes.md)).

## 3. Service Overview

Body ECUs support the UDS services applicable to their variant and return a negative response code for unsupported services or identifiers (`REQ-BODY-SYS-012`). The body-domain baseline is summarised here; request/response formats, session tables, security rules, NRCs and LIN/DoIP details are in [Diagnostic Services and Transports](diagnostic-services.md).

| SID | Service | Typical body-ECU use | Typical access (illustrative) |
|---|---|---|---|
| 0x10 | DiagnosticSessionControl | Enter extended session for coding/tests, programming session for bootloader | Any session; 0x3E keep-alive |
| 0x11 | ECUReset | Reboot after coding or calibration; rapid power-down for battery-fed ECUs | Default/extended/programming (OEM-defined) |
| 0x14 | ClearDiagnosticInformation | Erase body DTC memory after repair; deletes snapshot and extended data | Extended, conditions apply |
| 0x19 | ReadDTCInformation | Read DTC status, snapshots, extended data, FDC and severity | Default and extended |
| 0x22 | ReadDataByIdentifier | VIN, software version, supply voltage, latch/window/seat states, frame age | Default, extended |
| 0x23 | ReadMemoryByAddress (optional) | Raw memory read for bootloader/end-of-line verification; high risk | Extended/programming, security-protected or disabled |
| 0x27 | SecurityAccess | Seed/key unlock before coding, actuator tests, routines and flashing | Extended/programming; re-locks on session change/timeout/reset |
| 0x28 | CommunicationControl | Silence normal/NM traffic during programming | Extended/programming; restore afterwards |
| 0x2E | WriteDataByIdentifier | Variant coding (lamp type, one-touch window, easy-entry, heater levels) | Extended + security + conditions |
| 0x31 | RoutineControl | Window normalisation, seat calibration, latch/PSD self-test, wiper park learn, lamp test, erase/check | Extended/security or programming |
| 0x3E | TesterPresent | Keep non-default session alive; accepted concurrently during long requests | Any session |
| 0x85 | ControlDTCSetting | Suppress DTC setting while an ECU is intentionally offline during flashing | Extended/programming; restore `85 01` |

Complementary services used in body diagnosis: 0x29 Authentication (ISO 14229-1:2020 and later; optional), 0x2F InputOutputControlByIdentifier (lamp, lock, window, seat, mirror and wiper actuator tests, gated by security and standstill), 0x34-0x37 programming services in the bootloader, and optional 0x38 RequestFileTransfer ([UDS Services and Diagnostic Transports](../../../03-platform/diagnostics/uds-services.md), accessed 2026-12-25). Actuator tests and routines never bypass anti-pinch, obstruction or lock-safety logic (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-027`).

## 4. Diagnostic Sessions, Timing and Security Access

**Sessions.** A UDS server is always in exactly one diagnostic session; after reset it is in the default session (0x01). DiagnosticSessionControl (0x10) switches session, and each session enables a different set of services, identifiers and timing parameters ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [py-uds Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), accessed 2026-12-25).

| Session | Sub-function | Body-domain purpose | Exit / timeout |
|---|---|---|---|
| default | 0x01 | Read DTCs and identification data; answer functional requests | Re-entered on `10 01`, ECU reset, or S3Server timeout from any non-default session |
| extendedDiagnosticSession | 0x03 | Variant coding, actuator tests, routines, snapshot reads, DTC clearing | Returns to default on `10 01`, S3Server timeout or reset; security re-locks |
| programmingSession | 0x02 | Bootloader firmware download, erase/check routines, reset | Reset, `10 01` or S3 timeout exits; security re-locks |
| safetySystemDiagnosticSession | 0x04 | OEM/supplier-specific; rarely relevant to ordinary body functions | OEM-defined |

**Timing.** P2Server_max = 50 ms, P2*Server_max = 5000 ms and S3Server = 5000 ms are the default values in ISO 14229-1/ISO 14229-2; the ECU's actual values are returned in the `50 <session>` positive response, and the tester adds margin for gateway and transport latency ([py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), accessed 2026-12-25; `REQ-BODY-SYS-015`). NRC 0x78 (requestCorrectlyReceived-ResponsePending) is not a failure: it tells the tester to wait within P2*Server_max while a routine, NVM write or DTC-record read completes. Testers send TesterPresent (`3E 00`, or `3E 80` to suppress the response) periodically - commonly every 2 s - to keep a non-default session alive; any diagnostic request refreshes S3Server.

**Security access.** Unlocking a security level (0x27) or authenticating (0x29) is bound to the active session: a session change, S3Server timeout or ECU reset re-locks security, and the tester must repeat the seed/key exchange. 0x27 is a one-off, unidirectional seed/key unlock with known weaknesses (static or low-entropy seeds, simple or shared key derivation, missing attempt counters); harden it with fresh random seeds, attempt counters and delay timers (NRC 0x36/0x37), per-ECU keys and protected key storage, and prefer 0x29 Authentication where the ECU supports it ([ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184); [Diadrom: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel), accessed 2026-12-25). `REQ-BODY-SYS-014` requires 0x27 or 0x29 before diagnostic writes, coding, protected data access or output actuation, and rejects actuator control while vehicle speed exceeds 5 km/h (illustrative) except in manufacturer-approved test modes.

**Illustrative UDS session sequence.** The diagram shows a tester reaching the BCM and a door module through the zone controller/gateway. Discovery, routing activation, sessions, SIDs and NRC semantics are normative; DIDs, RIDs, seed/key values and the specific DTC are illustrative.

```mermaid
sequenceDiagram
    autonumber
    participant T as Diagnostic tester
    participant G as Gateway or zone controller
    participant B as BCM (UDS server and LIN commander)
    participant D as Door module (UDS server)
    participant M as BCM Dem fault memory

    Note over T,G: DoIP discovery and routing activation
    T->>G: 0x0001 VehicleIdentificationRequest over UDP 13400
    G-->>T: 0x0004 VehicleAnnouncement with VIN and logical address
    T->>G: TCP connect 13400 and 0x0005 RoutingActivationRequest
    G-->>T: 0x0006 RoutingActivationResponse code 0x10
    Note over T,B: UDS session targeted at the BCM
    T->>G: 0x8001 DiagnosticMessage target BCM, UDS 10 03
    G->>B: Wake BCM and forward 10 03 over CAN FD ISO-TP
    B-->>G: 50 03 00 32 13 88
    G-->>T: 0x8001 DiagnosticMessage with 50 03 00 32 13 88
    T->>G: 0x8001 27 01 requestSeed level 1
    G->>B: 27 01 over CAN FD
    B-->>G: 67 01 seed bytes
    G-->>T: 67 01 seed bytes
    T->>G: 0x8001 27 02 sendKey and key bytes
    G->>B: 27 02 key bytes
    B-->>G: 67 02 unlocked
    G-->>T: 67 02 unlocked
    T->>G: 0x8001 19 02 08 read confirmed DTCs
    G->>B: 19 02 08
    B->>M: Read event memory and status
    M-->>B: DTC records with status and snapshot
    B-->>G: 59 02 availability mask and DTC records
    G-->>T: 59 02 availability mask and DTC records
    T->>G: 0x8001 19 04 DTC record 01 read snapshot
    G->>B: 19 04 DTC record 01
    B-->>G: 59 04 snapshot data
    G-->>T: 59 04 snapshot data
    Note over T,D: Second target, door module
    T->>G: 0x8001 22 DID read window position, target door module
    G->>D: Forward 22 DID over CAN FD ISO-TP
    D-->>G: 62 DID window position and Hall counts
    G-->>T: 62 DID window position and Hall counts
    Note over T,B: Routine control and clear
    T->>G: 0x8001 31 01 RID start window normalization
    G->>B: 31 01 RID
    B-->>G: 71 01 RID routine status
    G-->>T: 71 01 RID routine status
    T->>G: 0x8001 14 FF FF FF clear all DTCs
    G->>B: 14 FF FF FF
    B->>M: Reset status bits and delete records
    B-->>G: 54
    G-->>T: 54
    T->>G: 0x8001 10 01 return to default session
    G->>B: 10 01
    B-->>G: 50 01 00 32 13 88
    G-->>T: 50 01 00 32 13 88
    Note over T,B: Tester sends 3E 00 TesterPresent every 2 s during the session
    Note over T,B: After S3Server 5 s of silence the BCM returns to default and re-locks security
```

Reading the sequence: routing activation (0x0005/0x0006) must succeed before the gateway forwards diagnostic messages; the gateway wakes the sleeping BCM and forwards UDS over CAN FD ISO-TP; the extended-session response advertises P2/P2*; security is unlocked for that session only; DTC reads are served from Dem through Dcm; DIDs and routines are executed by the target ECU (application SWCs, not Dcm alone); clearing with 0x14 resets status and deletes snapshot/extended data; returning to default ends the protected context. In a real run the tester also sends TesterPresent periodically between requests, and a door-module request is routed by its logical address to the CAN FD identifier/ISO-TP channel of that module. The equivalent LIN-routed exchange (0x3C/0x3D) is shown in [Diagnostic Services](diagnostic-services.md), section 5.

## 5. DTC Lifecycle, Aging and Healing

A body ECU's application SWCs run monitors (for example lamp current out of range, window Hall edges missing, LIN frame missing, NTC over-temperature, latch switch combination implausible) and report passed/failed results to Dem (`Dem_SetEventStatus`). Dem debounces the monitor (time- or counter-based), updates the fault detection counter (FDC) and derives the ISO 14229-1 status bits; when confirmation criteria are met it allocates an event memory entry, captures snapshot and extended data on the configured trigger, activates configured indicators and schedules NvM storage ([AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25; [ISO 14229-1:2026](https://www.iso.org/standard/87962.html)).

**DTC status byte (ISO 14229-1 Annex D.2; bit masks):**

| Bit | Mask | Name | Meaning for body DTCs |
|---|---|---|---|
| 0 | 0x01 | testFailed | Most recent test result: 1 = failing now (for example latch switch combination still implausible, BCM frames still missing) |
| 1 | 0x02 | testFailedThisOperationCycle | Test failed at least once in the current operation cycle; reset at the start of a new operation cycle or by 0x14 |
| 2 | 0x04 | pendingDTC | Failed in the current or last completed operation cycle; clears after a completed clean cycle |
| 3 | 0x08 | confirmedDTC | Stored in long-term fault memory; does not mean the fault is present now |
| 4 | 0x10 | testNotCompletedSinceLastClear | No test has completed since the last 0x14 clear |
| 5 | 0x20 | testFailedSinceLastClear | Test failed at least once since the last 0x14 clear |
| 6 | 0x40 | testNotCompletedThisOperationCycle | Test has not completed during the current operation cycle |
| 7 | 0x80 | warningIndicatorRequested | ECU requests an indicator (bulb-out tell-tale, cluster message, airbag lamp, status LED) |

Bit definitions are normative in ISO 14229-1 Annex D.2; a server reports its supported bits in the DTCStatusAvailabilityMask returned with 0x19 responses, and unsupported bits read 0 ([DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 2, accessed 2026-12-25). Worked examples: status 0x09 = testFailed + confirmedDTC (failing stored fault); 0x08 = confirmed fault whose latest test passed; 0x2F = failing, pending, confirmed and failed since clear; 0x50 = just cleared, no test completed yet; 0x89 = failing and stored with warning indicator requested.

```mermaid
stateDiagram-v2
    [*] --> NotTested
    NotTested --> Passed: monitor completes and passes
    NotTested --> Pending: monitor fails and debounce completes
    Passed --> NotTested: next operation cycle
    Pending --> Passed: clean completed operation cycle
    Pending --> Confirmed: confirmation criteria met
    Confirmed --> Confirmed: fault recurs
    Confirmed --> IndicatorHealing: warning indicator configured
    IndicatorHealing --> Aging: healing cycles passed
    Confirmed --> Aging: no indicator configured
    Aging --> Aged: aging threshold reached
    Aging --> NotTested: new operation cycle
    Aged --> [*]
    Confirmed --> Cleared: service clear 0x14
    IndicatorHealing --> Cleared: service clear 0x14
    Aging --> Cleared: service clear 0x14
    Cleared --> [*]
```

**Aging and healing - normative AUTOSAR Dem concepts.** In AUTOSAR Dem terminology, **healing** is the deactivation of the warning indicator after the configured number of tested-and-passed operation cycles; the aging counter starts when healing is complete (if no indicator is configured, there is no indicator healing to wait for). **Aging** then removes the event from event memory when its fault conditions have not been fulfilled for the configured number of aging cycles (`DemAgingCycleCounterThreshold`): `confirmedDTC` is set to 0 and the snapshot and extended data records are deleted; a reoccurrence of an aged event is handled like a new event. If any configured indicator is still on, aging does not start. Configuration switches such as `DemAgingRequiresTestedCycle` and `DemAgingRequiresNotFailedCycle` restrict which cycles count ([AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), sections 7.7.8-7.7.9, accessed 2026-12-25). Confirmation criteria, operation-cycle definitions, healing cycle counts and aging thresholds are OEM-defined: "40 warm-up cycles" is a commonly cited example (ISO 14229-1:2013 Annex D and py-uds), not a default: `REQ-BODY-SYS-013` explicitly uses "illustrative: 40 warm-up cycles" and requires the configured number to be tested.

**Clear versus aging:**

| Aspect | ClearDiagnosticInformation (0x14) | Aging (self-healing) |
|---|---|---|
| Trigger | Tester request in an allowed session/conditions | Configured number of operation cycles without a failure, starting after indicator healing |
| Status bits | Reset immediately; typical result 0x50 (TNCSLC and TNCTOC set) | confirmedDTC cleared to 0; other bits depend on configuration |
| Snapshot / extended data | Deleted | Deleted with the aged entry |
| Pending / indicator | Cleared with the fault memory | pendingDTC clears earlier; warning indicator heals before aging starts |
| Use in service | After repair and successful re-test; read snapshots first | Automatic unlearning over clean operation cycles |

**Operation cycles in body ECUs.** Body ECUs may see many short operation cycles (ignition on/off without driving) and long parked periods. The OEM must define which cycle counts as an operation cycle for pending, confirmation, healing and aging, so that a fault does not age out prematurely while parked or stay stored forever because the ECU never completes a full cycle. Event memory, status bits, aging counters and snapshot data live in NvM; low-voltage or interrupted writes must not corrupt the fault memory ([DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 8, accessed 2026-12-25). Fault memory is finite: when full, new events may displace older entries under OEM retention/priority rules, and confirmedDTC can be reset when the record is overwritten due to memory overflow.

## 6. Freeze Frames and Extended Data

ISO 14229-1 separates two event-related data types: **DTCSnapshotRecord** (commonly called freeze frame or snapshot) captures a set of data values at the moment of fault detection or confirmation, and **DTCExtDataRecord** (extended data) holds additional event-specific records such as counters and timestamps ([ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf); [py-uds Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), accessed 2026-12-25).

| Data type | Content (illustrative; OEM-defined) | Read with 0x19 report type | Body-domain value |
|---|---|---|---|
| Snapshot / freeze frame | Supply voltage, ambient or component temperature, vehicle speed, motor/lamp current, actuator position, odometer, timestamp | 0x03 snapshot identification; 0x04 snapshot record by DTC number; 0x05 stored data by record number | Distinguishes low-voltage or cold-temperature effects from mechanical binding, LED retrofit or missing frames without reproducing the fault |
| Extended data | Occurrence counter, aging counter, fault detection counter, failed-cycle counter, first/last occurrence time or mileage | 0x06 extended data by DTC number; 0x16 by record number; 0x1A supported extended data records (ISO 14229-1:2020) | Supports service triage, intermittent-fault detection, warranty analysis and validation of healing/aging counters |

**Typical body-ECU snapshot content (illustrative; final DIDs come from the ECU diagnostic specification):**

| Function | Snapshot data worth capturing | Extended data | Example DTC rows |
|---|---|---|---|
| Exterior / interior lighting | Supply voltage, output/LED current, PWM duty, lamp state, driver or ambient temperature, tell-tale state | Occurrence counter, failed-sample count, driver thermal event count | `B1105`, `B1A00-13`, `B1150`, `B1C01-11` |
| Window / sunroof / PSD | Position, direction, motor current, Hall edge count, PWM duty, supply voltage, temperature, normalization state, reversal count | Reversal/event counter, normalization attempts, stall counter | `B0A10`, `B0C10`, `B0F01`, `B0B02`, `B1A40-00` |
| Door latch / lock / access | Latch and ajar switch bitmap, lock state, vehicle speed, supply voltage, door temperature | Contradiction duration, occurrence counter, wake counter | `B1A11-62`, `B1A10-11`, `B1A00-11` |
| Seat comfort | Axis position, motor current, Hall count, NTC temperatures, heater PWM duty, occupant classification, belt state, supply voltage, ambient temperature | Stall counter, thermal event count, failed-authentication or invalid-classification counter | `B1D01`, `B1A11`, `B1E50` |
| Network / LIN | Message age, bus-off counter, LIN error counters, slave NAD, last received frame, supply voltage | Missed-frame counter, occurrence counter, last RX timestamp | `U0140-87`, `U1C01-87`, `B1F01`, `B1C20-11` |
| Supply | Supply voltage min/max, power mode, active outputs, reset cause, temperature | Occurrence counter, low-voltage/over-voltage duration | `P0562-00`, `B1701-17` |
| Security / alarm | Arming state, sensor self-test result, key ID hash (never secret material), attempt count, signal level, timestamp | Failed-authentication counter, alarm trigger log | `B1A62-62`, `B1A51-11`, `B1A60-00` |

**AUTOSAR Dem implementation notes.** Single-occurrence freeze frames can be event-specific, addressed by relative record numbers; emission-related freeze frames are configured globally per ECU (single freeze frame class with record 0x00); Dem supports storing one or several DIDs per freeze frame record and pre-storing freeze frames before confirmation via `Dem_PrestoreFreezeFrame`/`Dem_ClearPrestoredFreezeFrame`. Extended data capture is triggered by configuration (for example when the FDC threshold is reached) and does not necessarily represent different points in time. Dem is not responsible for the validity or time consistency of the supplied data. When Dcm reads a snapshot or extended record it locks event-memory updates (`Dem_DisableDTCRecordUpdate`/`Dem_EnableDTCRecordUpdate`) so the tester gets a consistent record; event memory, counters and records are persisted through NvM ([AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), section 7.7.7, accessed 2026-12-25). Snapshot record number 0x00 is reserved for legislated purposes, 0x01-0xFE select a record and 0xFF requests all records; a confirmed DTC does not guarantee that snapshot or extended data exists. Project-specific snapshot DIDs are not specified in this handbook and must not be promised until the ECU diagnostic specification is available.

## 7. Readiness and Monitor Completion

"Readiness" in UDS terms is carried by the test-completion bits of the status byte: **testNotCompletedSinceLastClear (0x10)**, **testNotCompletedThisOperationCycle (0x40)**, **testFailedThisOperationCycle (0x02)**, **testFailedSinceLastClear (0x20)** and pendingDTC (0x04). After `ClearDiagnosticInformation` (0x14) the status bits reset to roughly 0x50 (both test-not-completed bits set) and snapshot/extended data are deleted, so a "no DTC" reading right after a clear only means "no test has run yet". A tester must read the DTCStatusAvailabilityMask to know which bits the server supports, then read status masks or explicit report types (0x01, 0x02, 0x0A, 0x14) to distinguish "not tested", "passed" and "failed" ([py-uds Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html); [DBC Utility: UDS DTC 0x19 status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/), accessed 2026-12-25).

**Body domain versus OBD-II readiness.** Legislated OBD readiness monitors (MIL status and monitor completion in OBD mode $01 PID 01, ISO 15031-5 / SAE J1979) belong to emissions-related powertrain ECUs; body ECUs are not emissions ECUs and are not required to implement OBD readiness monitors ([ISO 15031-5:2015](https://www.iso.org/standard/66368.html); [ISO 15765-4:2021](https://www.iso.org/standard/78384.html); [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 7, accessed 2026-12-25). In the body domain, "readiness" is the diagnostic-monitor readiness of each body function: the monitor must have completed at least once (for example after a battery disconnect, repair or 0x14 clear) before the absence of a DTC is meaningful and before a vehicle is released from end-of-line or service.

| Body monitor | Monitor completes when... | What the tester checks | Linked requirement / scenario |
|---|---|---|---|
| Exterior lamp open/short | The lamp channel is commanded on (hot diagnosis) and the current sample is in range; some ECUs also run a cold check at key-on | Status 0x19 with testNotCompletedSinceLastClear = 0 after activating the lamp, or FDC via report type 0x14 | `REQ-BODY-EXT-022`, `REQ-BODY-EXT-028`; `SCN-BODY-EXT-023`, `SCN-BODY-EXT-027` |
| Window Hall / motor | The window is driven through a monitored movement and normalization is valid | Status bits after a full up/down drive; position validity and normalization state via 0x22 | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-008`; `SCN-BODY-WIN-003` |
| Door latch plausibility | All latch/ajar switches are scanned and plausible for the debounce time; a full lock/unlock or open/close cycle exercises them | Status bits after a door cycle; switch bitmap via 0x22 | `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-008`; `SCN-BODY-DOOR-032`, `SCN-BODY-DOOR-037` |
| Seat heater / motor / occupant sensor | Heater is enabled and NTC in range, axis moves with valid Hall feedback, occupant sensor self-test passes | Status bits after an activation cycle; temperatures/currents via 0x22 | `REQ-BODY-SEAT-007`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010`; `SCN-BODY-SEAT-004`, `SCN-BODY-SEAT-005` |
| LIN responder supervision | At least one valid LIN frame is received from the responder (or a supervision timeout completes) | Frame age via 0x22; DTC status after valid frames for the configured cycles | `REQ-BODY-WIP-006`, `REQ-BODY-INT-007`, `REQ-BODY-SEAT-010`; `SCN-BODY-WIP-003`, `SCN-BODY-SEAT-005` |
| Supply voltage monitor | Supply is inside the valid window for the debounce time (monitors may be masked during crank profiles) | Supply voltage DID; status after voltage recovery | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`; `SCN-BODY-SYS-007`, `SCN-BODY-SYS-013` |
| Wiper stall / park | A wiper sweep and park sequence completes without stall and with plausible park/Hall transitions | Status bits and FDC after a sweep; park/Hall state via 0x22 | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`; `SCN-BODY-WIP-004` |

`SCN-BODY-SYS-013` (`REQ-BODY-SYS-013`) is the cross-cutting scenario for DTC set, freeze frame, clear and aging; a service check after a repair should confirm that the monitor completed, the DTC does not return, and any induced network DTCs (for example `U0140-87` from a disconnected BCM) are cleared or aged out.

## 8. DTC Categories in the Body Domain

**Encoding.** A UDS DTC is a 24-bit value sent as three bytes (DTCHighByte, DTCMiddleByte, DTCLowByte); the server also reports a DTCFormatIdentifier that tells the tester how to decode it. `DTCFormatIdentifier` 0x00 (SAE J2012-DA / ISO 15031-6 decoding) packs the two-byte base code and a Failure Type Byte (FTB): the first two bits of the first byte select P (00), C (01), B (10) or U (11); the next digit (0-3) distinguishes standard-defined from manufacturer-defined codes; the third byte is the failure mode ([SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions); [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), accessed 2026-12-25). Body-domain DTCs are mostly **B** (body, manufacturer-defined such as B1xxx/B2xxx) and **U** (network/communication, ISO/SAE-defined such as U0xxx plus OEM U1Cxx); body modules occasionally store P-codes for system voltage (for example `P0562-00`, "System Voltage Low", illustrative in the door page).

| Category | Examples in the [DTC Catalogue](dtc-catalogue.md) | Typical detecting ECUs | Safety / security notes |
|---|---|---|---|
| Network and communication | `U0140-87` (lost BCM), `U0100-87` (lost ECM/PCM), `U0121-87` (lost ABS/ESC), `U0164-87` (lost HVAC), `U0199-87`/`U0200-87` (lost door module), `U1C01-87` (rain/light sensor LIN), `U1C02-87` (wiper motor LIN), `B1F01` (seat LIN timeout), `B1C20-11/-12/-13` (LIN bus short/open) | Receiving ECUs (door module, gateway, cluster, BCM, seat module) | Generic U-codes are stored by receivers, not by the silent module; multiple slaves can log faults for one shorted LIN wire; safe defaults and warning indicators per function |
| Lighting load, LED and driver faults | `B1105` (low beam open/short), `B1A00-13` (LED string open), `B1150` (driver overtemperature/communication), `B1C01-11` (interior lamp), `B1A03-98` (driver thermal derating) | BCM, lighting driver, LED driver, LIN lamp nodes | Dipped-beam and turn-indicator/stop-lamp faults carry ASIL B/A baseline (`REQ-BODY-EXT-013`, `REQ-BODY-EXT-016`, `REQ-BODY-EXT-019`); false open-load with LED retrofit is PP-BODY-002 |
| Door, window, mirror and PSD switches and actuators | `B1A11-62` (latch compare), `B1A10-11` (latch circuit), `B1A00-11` (lock motor), `B1A40-00`/`B1A41-11` (PSD obstacle/anti-pinch strip), `B0A10` (window Hall), `B0C10` (normalization required), `B0F01` (anti-pinch/reversal limit), `B0B02` (window motor short/overcurrent), `B1A00`/`B1A01`/`B1A02` (mirror motor and fold stall) | Door module, BCM, PSD controller, mirror controller | Latch/ajar and anti-pinch faults are ASIL A/B baseline (door ajar warning, anti-pinch FMVSS 118 / UN R21 context); manual fallback and safe stop remain; PP-BODY-001 and PP-BODY-003 |
| Seat comfort and occupant detection | `B1D01` (seat heater over-temperature), `B1A11` (seat motor stall/over-current), `B1E50` (occupant detection circuit fault) | Seat module, occupant detection module | Heater over-temperature ASIL B; occupant classification affects restraint/airbag strategy (`REQ-BODY-SEAT-009`, ASIL B); NVM checksum links PP-BODY-004 |
| Wiper, washer and rain sensor | `B2A13-96` (wiper stall), `B2A10-11/-12/-13` (wiper motor circuit), `B2A20-62` (park/Hall compare) | BCM, wiper motor LIN slave | Stall and park faults degrade forward visibility; `REQ-BODY-WIP-005` is ASIL A; fallback to manual modes and park control; PP-BODY-005 |
| Access, security and alarm | `B1A50-13` (alarm siren/horn open), `B1A51-11` (intrusion/ultrasonic sensor fault), `B1A62-62` (immobilizer authentication failure), `B1A60-00` (keyless LF/UWB/auth performance fault), `B1A63-13` (PEPS ultrasonic sensor) | BCM, access/PEPS function, immobilizer, alarm controller | Security-relevant: UN R116 theft protection, UN R155 and ISO/SAE 21434; freeze frames must not expose key secrets; active immobilizer fault blocks start; PEPS sensor loss degrades passive entry, not lockout |
| Supply voltage and electrical robustness | `P0562-00` (system voltage low), `B1701-17` (reverse-battery / over-voltage event) | All body ECUs with a supply monitor; BCM or zone controller for the event log | Voltage robustness per ISO 16750-2 and `REQ-BODY-SYS-006`/`REQ-BODY-SYS-009`; under-voltage de-energises motors and blocks protected services with NRC 0x93; reverse battery is mainly hardware protection |
| Internal ECU / memory / thermal | `B1150`, `B0E01` (window thermal protection), `B2A30-49` (wiper control internal/thermal), `B1C40-96` (interior lighting controller internal) | BCM, lighting driver, seat module, wiper controller | Thermal protection and internal-fault reactions avoid fire/damage and force safe outputs; NVM checksum faults fall back to safe default coding or profiles |

The full tables, including FTBs, trigger conditions, healing criteria and freeze-frame content per DTC, are in [DTC Catalogue (Illustrative)](dtc-catalogue.md). Generic U-code definitions (U0140 etc.) are receiver-side SAE J2012 network codes; project-specific DTC numbers and FTBs remain illustrative until assigned in the OEM diagnostic specification.

## 9. OTA Interaction

Over-the-air updates of body ECUs reuse the UDS programming path: the OTA master or gateway coordinates a programming session on each target ECU, transfers firmware through the bootloader, verifies and activates it, and restores the network afterwards. The diagnostic interactions that matter for body DTCs are:

| OTA phase | Diagnostic actions (illustrative) | Body DTC handling | Requirements / sources |
|---|---|---|---|
| Pre-update checks | Gateway/OTA master reads vehicle state, supply voltage and software versions via 0x22; confirms standstill and sufficient voltage; reads/records existing DTCs | Pre-existing DTCs are preserved or recorded before the update; low-voltage or motion preconditions return NRC 0x22/0x92/0x93 | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-012`; UNECE R156 |
| Quiesce the bus | Optional functional `28 03 01` (disable normal traffic) and `85 02` (DTC setting off) on ECUs that would otherwise log missing-message faults | Prevents false `U0140-87`/`U1C01-87`-type DTCs in neighbours while the target ECU is silent or the bus is quiet | [Diagnostic Services](diagnostic-services.md), sections 2 and 7 |
| Programming | `10 02` programming session (application jumps to bootloader), `27` security unlock, `31` erase/check routines, `34` RequestDownload, repeated `36` TransferData, `37` RequestTransferExit, `31` signature/checksum check | Target ECU's application is offline; its monitors and DTC setting are stopped by design; a failed update must leave the bootloader recoverable | `REQ-BODY-SYS-030`; [UDS Services and Diagnostic Transports](../../../03-platform/diagnostics/uds-services.md), section 4.4 |
| Activation and restart | `11 01` hard reset (or `11 03` soft reset per OEM); ECU boots new software; gateway verifies version via 0x22 | NVM event memory must survive activation; interrupted NVM writes must not corrupt fault memory; a power loss during activation may trigger `P0562-00`-type supply DTCs | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` |
| Restore network | `28 00 01` enable normal communication and `85 01` DTC setting on (or functional restore); clear induced network DTCs only after verification | Restore DTC setting on every ECU that had it disabled; induced DTCs are cleared with 0x14 only after confirming the network is healthy | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-030` |
| Post-update re-learn | Run 0x31 routines as needed: window normalization, seat end-stop/memory calibration, PSD position learn, sunroof learn, steering/wiper park calibration where applicable; verify adaptive values | Window normalization or seat calibration loss can leave `B0C10`-type or `B1B10`-type DTCs stored; re-learn clears them after successful routine | [Diagnostic Services](diagnostic-services.md); `SCN-BODY-SYS-030`, `SCN-BODY-SYS-013` |
| Rollback / failure recovery | A/B slot switch or bootloader recovery session; version read-back; diagnostic log of the failed attempt | After rollback, verify DTC memory and coding integrity; failed update attempts may leave communication DTCs in the gateway or other ECUs | `REQ-BODY-SYS-030`; [OTA platform](../../../03-platform/ota/README.md) |

UNECE R156 requires a certified Software Update Management System (SUMS) covering the update process, and ISO 24089:2023 specifies software update engineering requirements including the interaction with vehicle diagnostics and safety ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25). ISO 14229-1 defines the transfer and routine services, not the OTA campaign policy. The OTA platform owns update packaging, A/B partitions, rollback policy and campaign orchestration; this folder owns only how body diagnostics behave during and after the UDS programming sequence (`REQ-BODY-SYS-030`, `SCN-BODY-SYS-030`; [OTA platform](../../../03-platform/ota/README.md)).

## 10. Safety and Security Considerations

**Safety (ISO 26262 context).**

- Most body diagnostic services and DTCs are QM, but several body functions carry ASIL A or B baselines in the function pages: dipped beam (`REQ-BODY-EXT-013`, ASIL B), turn indicator (`REQ-BODY-EXT-016`, ASIL B), stop lamp (`REQ-BODY-EXT-019`, ASIL A), lighting driver communication loss/limp-home (`REQ-BODY-EXT-023`, ASIL A), window anti-pinch/global close (`REQ-BODY-WIN-001`..`003`, ASIL B), window Hall/motor fault reaction (`REQ-BODY-WIN-007`, ASIL B), window low-voltage/normalization (`REQ-BODY-WIN-010`, ASIL A), child lock (`REQ-BODY-WIN-005`, ASIL A), door latch plausibility/ajar (`REQ-BODY-DOOR-037`/`038`, ASIL A), PSD obstacle reversal (`REQ-BODY-DOOR-006`/`041`, ASIL B baseline, confirm in HARA), seat anti-pinch (`REQ-BODY-SEAT-003`, ASIL B), seat heater over-temperature (`REQ-BODY-SEAT-007`, ASIL B), occupant classification (`REQ-BODY-SEAT-009`, ASIL B), and wiper park/stall/visibility (`REQ-BODY-WIP-001`..`003`, `005`, ASIL A). ASILs are assigned per ISO 26262-3 HARA and confirmed in the project HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25; [Requirements catalogue](../04-requirements/requirements-catalogue.md)).
- Diagnostics must never bypass a safety mechanism. Actuator tests (0x2F) and routines (0x31) must keep anti-pinch, obstruction reversal, over-current and lock-safety logic active, be gated by standstill, session, security and supply voltage, be time-limited, and return control to the ECU on session end, tester loss or reset (`REQ-BODY-SYS-014`, `REQ-BODY-SYS-027`; [Diagnostic Services](diagnostic-services.md), section 7). An ECU that cannot satisfy preconditions answers NRC 0x22 conditionsNotCorrect.
- Safe state on a detected actuator/sensor fault: `REQ-BODY-SYS-027` requires body ECUs to move the affected window, sunroof, seat, mirror, door or wiper output to its defined safe state within 100 ms (illustrative), inhibit unsafe motion and set a DTC. FiM uses Dem event status to inhibit functions that depend on the failed event - for example disabling one-touch auto-close and global close while Hall feedback or normalization is unreliable (`B0A10`, `B0C10`), while keeping manual hold-to-close available ([AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-25).
- DTC suppression and clearing (0x85, 0x14) can hide real faults: restrict 0x85 to programming/standstill contexts, restore `85 01`, and require the configured fault-free operation cycles for aging rather than relying on clearing (`REQ-BODY-SYS-013`). Freeze frames must capture supply voltage and temperature so a low-voltage event (for example `P0562-00`) can be distinguished from a mechanical or sensor fault.
- Supply-voltage drops (ISO 16750-2 profiles, `REQ-BODY-SYS-006`..`009`) must not cause unintended lock/unlock, window, seat, wiper or lighting actuation; under-voltage de-energises motor outputs and blocks protected services with NRC 0x93 until recovery ([Requirements catalogue](../04-requirements/requirements-catalogue.md); [PP-BODY-004](../../../07-problem-patterns/PP-BODY-004-seat-memory-loss-undervoltage.md)).

**Security (ISO/SAE 21434 and UNECE R155 context).**

- The diagnostic channel is an externally reachable attack surface. It can write coding, move lamps, locks, windows and seats through 0x2F/0x31, read memory through 0x23, silence communication through 0x28, suppress DTCs through 0x85 and flash firmware through 0x34-0x37. ISO/SAE 21434:2021 requires cybersecurity risk management across the lifecycle, and UNECE R155 requires a certified Cyber Security Management System for vehicle type approval ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), accessed 2026-12-25).
- 0x27 alone is weak: it is a one-off seed/key unlock with no tester or ECU authentication and common deployment weaknesses. Use 0x29 Authentication where available, fresh random seeds, attempt counters and delay timers (NRC 0x36/0x37), per-ECU diversified keys, stored-key protection, session-bound rights and re-lock on session change/timeout/reset (`REQ-BODY-SYS-014`; [ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), accessed 2026-12-25).
- Gateway hardening: DoIP routing activation is the first checkpoint; use the optional TLS/firewall features of ISO 13400-2:2025 where the OEM specification requires them, restrict the gateway routing table, limit tester connections and enforce alive checks ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [AUTOSAR CP SWS DoIP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), accessed 2026-12-25).
- Protected memory read (0x23) and debug access: disable in production or combine with read-out protection, memory protection and debug lock; coding writes (0x2E) require checksum and fallback to safe default coding (`REQ-BODY-SYS-029`).
- Security event logging: failed SecurityAccess attempts, immobilizer authentication failures (`B1A62-62`), alarm sensor faults (`B1A51-11`) and keyless anomalies are security-relevant events; store them without exposing secrets (use key ID hashes, attempt counters and timestamps, never raw keys or seeds), and feed them to the vehicle security event log per the OEM's ISO/SAE 21434 threat analysis and risk assessment (TARA) ([door-and-access.md](../deep-dives/door-and-access.md); `REQ-BODY-DOOR-045`).

| Threat (illustrative TARA excerpt) | Body diagnostic example | Mitigation | Linked requirement |
|---|---|---|---|
| Unauthorised coding write | Tester or compromised tool sends 0x2E to change lamp type, one-touch window or alarm settings | 0x27/0x29 gate, standstill/voltage preconditions, variant validation, checksum, fallback default, security logging | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029`, `REQ-BODY-DOOR-010` |
| Unsafe actuator override | 0x2F test moves a window or seat while driving, or disables anti-pinch | Standstill gate (illustrative 5 km/h), security, time limit, safety logic preserved, return control on timeout | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-027` |
| Diagnostic access to keys or firmware | 0x23 reads memory or bootloader dumps flash without authorisation | Disable 0x23 in production or secure it; read-out protection, MPU, debug lock, secure boot | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-018` |
| Fault hiding | 0x14/0x85 used to clear or suppress DTCs before sale or to mask a safety fault | Restrict sessions/conditions, restore 0x85 after programming, log security events, audit | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014` |
| Network DoS via diagnostics | 0x28 disables normal traffic during driving; flooding functional requests | Gateway firewall/routing rules, session/standstill/security gates, bounded tester connections, alive check | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-030` |
| Bus or gateway spoofing | Forged diagnostic responses or routing activation from an unauthorised tester address | DoIP TLS where supported, routing activation checks, optional OEM authentication callback, SecOC/E2E where configured | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016` |

## 11. Related Pages and Traceability

**Body domain pages**

- [Body Domain README](../README.md) - domain context, ECUs, function index and section 5.3 Diagnostics.
- [01-scope.md](../01-scope.md), [02-ecus-and-components.md](../02-ecus-and-components.md), [05-scenarios](../05-scenarios/README.md), [06-interfaces](../06-interfaces/README.md), [08-failure-modes](../08-failure-modes/README.md), [diagrams](../diagrams/README.md).
- Function pages: [exterior-lighting.md](../03-functions/exterior-lighting.md), [interior-lighting.md](../03-functions/interior-lighting.md), [door-control.md](../03-functions/door-control.md), [window-control.md](../03-functions/window-control.md), [mirror-control.md](../03-functions/mirror-control.md), [climate-control.md](../03-functions/climate-control.md), [seat-comfort.md](../03-functions/seat-comfort.md), [wiper-and-washer.md](../03-functions/wiper-and-washer.md), [access-and-security.md](../03-functions/access-and-security.md).
- Deep dives: [exterior-lighting.md](../deep-dives/exterior-lighting.md), [seat-and-comfort.md](../deep-dives/seat-and-comfort.md), [door-and-access.md](../deep-dives/door-and-access.md).
- Requirements: [requirements-catalogue.md](../04-requirements/requirements-catalogue.md), [stakeholder-needs.md](../04-requirements/stakeholder-needs.md), [traceability.md](../04-requirements/traceability.md).

**Platform, standards, patterns and ECUs**

- [Diagnostics Platform](../../../03-platform/diagnostics/README.md), [UDS Services and Diagnostic Transports](../../../03-platform/diagnostics/uds-services.md), [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md).
- [OTA platform](../../../03-platform/ota/README.md), [Classic AUTOSAR](../../../03-platform/middleware/classic-autosar.md), [Power Modes](../../../01-vehicle-ee-architecture/power-modes.md), [Gateways and In-Vehicle Networks](../../../01-vehicle-ee-architecture/gateways-and-networks.md).
- [Communication and Diagnostic Standards](../../../08-standards/communication-and-diagnostic-standards.md), [Standards map](../../../08-standards/README.md), [ISO 26262 roadmap](../../../08-standards/iso-26262-roadmap.md).
- [Problem pattern library](../../../07-problem-patterns/README.md): [PP-BODY-001](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [PP-BODY-002](../../../07-problem-patterns/PP-BODY-002-exterior-led-open-load-false-dtc.md), [PP-BODY-003](../../../07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md), [PP-BODY-004](../../../07-problem-patterns/PP-BODY-004-seat-memory-loss-undervoltage.md), [PP-BODY-005](../../../07-problem-patterns/PP-BODY-005-wiper-lin-stall-unexpected-stop.md), [PP-BODY-006](../../../07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md).
- ECU pages: [ECU catalogue](../../../../ecus/README.md), [BCM](../../../../ecus/bcm/README.md), [Lighting driver](../../../../ecus/lighting-driver/README.md).

**Traceability map**

| Requirement | Where it is covered | Primary scenarios |
|---|---|---|
| `REQ-BODY-SYS-012` | Service inventory in [Diagnostic Services](diagnostic-services.md), section 2; section 3 above | `SCN-BODY-SYS-012` |
| `REQ-BODY-SYS-013` | Sections 5-7; [DTC Catalogue](dtc-catalogue.md), sections 1, 3 and 7 | `SCN-BODY-SYS-013` |
| `REQ-BODY-SYS-014` | Sections 4 and 10; [Diagnostic Services](diagnostic-services.md), section 7 | `SCN-BODY-SYS-014` |
| `REQ-BODY-SYS-015` | Section 4; [Diagnostic Services](diagnostic-services.md), sections 2-3 | `SCN-BODY-SYS-015` |
| `REQ-BODY-SYS-022` | Network DTC rows in [DTC Catalogue](dtc-catalogue.md), section 3 | `SCN-BODY-SYS-022` |
| `REQ-BODY-SYS-029` | 0x2E/0x22/0x11 in [Diagnostic Services](diagnostic-services.md), sections 2 and 7; section 9 | `SCN-BODY-SYS-029` |
| `REQ-BODY-SYS-030` | Section 9; [OTA platform](../../../03-platform/ota/README.md) | `SCN-BODY-SYS-030` |
| Function diagnostics (`REQ-BODY-DOOR-008`, `-010`, `-037`, `-045`; `EXT-022`, `-028`; `INT-010`; `WIN-008`; `SEAT-010`, `-025`; `WIP-010`) | [DTC Catalogue](dtc-catalogue.md), sections 3-4; [Diagnostic Services](diagnostic-services.md), sections 2 and 8 | `SCN-BODY-DOOR-037`, `SCN-BODY-EXT-027`, `SCN-BODY-INT-005`, `SCN-BODY-WIN-003`, `SCN-BODY-SEAT-015`, `SCN-BODY-WIP-005` |

## 12. Open Questions and Research Gaps

- **OEM data not available in this wave:** DIDs, RIDs, DTC numbers, FTBs, snapshot DIDs, security levels, NADs, logical addresses and ODX/PDX versions are illustrative or absent; the ECU diagnostic specification and ODX data are needed to replace them.
- **Operation-cycle and aging definitions:** which cycle counts for body ECUs (ignition cycle vs warm-up vs drive cycle), and the real confirmation/healing/aging thresholds (the 40-cycle value is an illustrative example, not a default).
- **LIN diagnostic class split:** are body LIN responders class I/II (signal-based, BCM stores the DTCs and snapshots) or class III UDS servers with their own Dem? This decides who stores freeze frames and who must be cleared after repair.
- **Network DTC ownership:** does the gateway or each receiving ECU store the missing-message DTC for a silent body ECU, and is the FTB appended (for example `U0140-87`) or only the 2-byte base code? Both forms appear in the linked pages.
- **Single consolidated body diagnostic spec vs per-ECU specs:** this folder is a handbook-level synthesis; production projects typically have a diagnostic specification and ODX database per ECU or platform.
- **TLS and 0x29 deployment:** whether the target gateway and body ECUs use DoIP TLS, 0x29 Authentication or only legacy 0x27 changes the ISO/SAE 21434 risk treatment and test plan.
- **Tester-loss behaviour:** what a body ECU does when the tester disappears mid-actuator-test or mid-routine (timeout, safe state, return of control) needs supplier confirmation; assumed here to return to ECU control on session timeout/reset.
- **Reverse battery visibility:** reverse polarity is mainly handled by hardware protection (ISO 16750-2 clause 4.7); whether software can log a distinct DTC or only an over-voltage event/reset cause is an engineering assumption to confirm.
- **OEM DTC allocation for `B1E50`:** the seat occupant-detection example uses a valid illustrative hex base code; the production code must be assigned from the OEM DTC list in review.
- **OBD boundary:** body ECUs are assumed not to implement OBD-II readiness monitors; confirm whether any body ECU variant is required to expose emissions-related DIDs/DTCs in a specific market.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| UDS services are defined in ISO 14229-1:2026; positive responses use SID + 0x40 and negative responses use `7F SID NRC`; sessions, S3Server, P2/P2* and NRCs (0x12, 0x13, 0x22, 0x31, 0x33, 0x7F and others) are standard | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [py-uds Diagnostic Services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html), [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) | accessed 2026-12-25; default timings 50 ms / 5000 ms / 5000 ms may be changed by the ECU and returned in `50 <session>` |
| UDSonCAN is ISO 14229-3:2022 over ISO-TP (ISO 15765-2:2024) on CAN/CAN FD; ISO 15765-4:2021 covers emissions-related OBD-on-CAN, not manufacturer body diagnostics | [ISO 14229-3:2022](https://www.iso.org/standard/77323.html), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 15765-4:2021](https://www.iso.org/standard/78384.html), [Linux Kernel ISO 15765-2](https://docs.kernel.org/networking/iso15765-2.html) | accessed 2026-12-25; ISO-TP has no application-level acknowledgement |
| DoIP (ISO 13400-2:2025) provides vehicle discovery/announcement, routing activation, diagnostic message routing, optional TLS on port 3496 and optional firewall; UDP/TCP port 13400; logical addresses are 16-bit | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [AUTOSAR CP SWS Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf), [python-doipclient](https://python-doipclient.readthedocs.io/en/latest/) | accessed 2026-12-25; routing activation must succeed before diagnostic messages are forwarded |
| LIN diagnostics use frames 0x3C/0x3D with NAD and LIN transport segmentation; UDSonLIN is ISO 14229-7:2022; class I/II responders are signal-based with DTCs stored by the commander, class III are independent UDS servers | [ISO 14229-7:2022](https://www.iso.org/standard/81381.html), [ISO 14229-7:2022 sample](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf), [py-uds Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html), [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) | accessed 2026-12-25 |
| Classic AUTOSAR diagnostics splits Dcm (session/timing/security/dispatch/services) and Dem (event processing, debounce, event memory, snapshot/extended data, indicators, aging, healing) with FiM for function inhibition; Dcm signals diagnostic-active state to ComM | [AUTOSAR CP SWS Dcm R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25; Dem aging starts after indicator healing completes |
| DTCs are 3-byte values with an 8-bit status byte; SAE J2012-DA adds a Failure Type Byte; pending/confirmed/permanent, freeze frame, extended data and readiness-style test-not-completed bits are standard concepts; 40 operation cycles is an example, not a default | [SAE J2012-DA](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions), [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf), [py-uds DTC](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html), [AUTOSAR CP SWS Dem](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | accessed 2026-12-25; body ECUs are non-emissions and do not use OBD readiness monitors, though ISO 14229-1 status bits carry equivalent test-completion information |
| SecurityAccess 0x27 is a seed/key unlock with documented weaknesses; 0x29 Authentication was introduced in ISO 14229-1:2020; UNECE R155 and ISO/SAE 21434 govern diagnostic cybersecurity; UNECE R156 and ISO 24089 govern software updates | [ACM: Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184), [Diadrom: UDS 0x29 authentication](https://diadrom.com/insights/securing-the-diagnostic-channel), [UNECE R155](https://unece.org/sites/default/files/2021-03/R155e.pdf), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-25; whether TLS or 0x29 are deployed on target body ECUs is project-specific |
| Body electrical and actuator faults produce service DTCs with fallback behaviour; U0140 is a generic receiver-side network DTC; LIN faults can affect every responder on a branch | [RepairPal U0140](https://repairpal.com/OBD-II-Code-U0140), [VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module), [PP-BODY-001](../../../07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [DTC and AUTOSAR DEM/DCM](../../../03-platform/diagnostics/dtc-and-dem.md), section 8 | accessed 2026-12-25; field-practice sources |
| Manufacturer-specific DTC codes and thresholds are illustrative; function-page ASIL baselines come from ISO 26262 HARA inputs | [Requirements catalogue](../04-requirements/requirements-catalogue.md), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), function pages | accessed 2026-12-25; ASIL values are baselines to confirm in HARA |

## References

1. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
2. [ISO 14229-1:2020 sample](https://cdn.standards.iteh.ai/samples/72439/d6db7450800d4ccf859284e1a57bb23d/ISO-14229-1-2020.pdf) - accessed 2026-12-25.
3. [ISO 14229-2:2021 - Road vehicles - Unified diagnostic services (UDS) - Part 2: Session layer services](https://www.iso.org/standard/77322.html) - accessed 2026-12-25.
4. [ISO 14229-3:2022 - Road vehicles - Unified diagnostic services (UDS) - Part 3: Unified diagnostic services on CAN implementation (UDSonCAN)](https://www.iso.org/standard/77323.html) - accessed 2026-12-25.
5. [ISO 14229-7:2022 - Road vehicles - Unified diagnostic services (UDS) - Part 7: UDS on local interconnect network (UDSonLIN)](https://www.iso.org/standard/81381.html) - accessed 2026-12-25.
6. [ISO 14229-7:2022 sample (UDSonLIN)](https://cdn.standards.iteh.ai/samples/81381/2ff0bb813f9747e5a9ad1c4847b50615/ISO-14229-7-2022.pdf) - accessed 2026-12-25.
7. [ISO 15765-2:2024 - Road vehicles - Diagnostic communication over Controller Area Network (DoCAN) - Part 2: Transport protocol and network layer services](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
8. [ISO 15765-4:2021 - Road vehicles - Diagnostic communication over Controller Area Network (DoCAN) - Part 4: Requirements for emissions-related systems](https://www.iso.org/standard/78384.html) - accessed 2026-12-25.
9. [ISO 13400-2:2025 - Road vehicles - Diagnostic communication over Internet Protocol (DoIP) - Part 2: Transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-25.
10. [ISO 17987-2:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 2: Transport protocol and network layer services](https://www.iso.org/standard/85126.html) - accessed 2026-12-25.
11. [ISO 17987-3:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 3: Protocol specification](https://www.iso.org/standard/85127.html) - accessed 2026-12-25.
12. [ISO 17987-4:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 4: Electrical physical layer (EPL) specification 12 V/24 V](https://www.iso.org/standard/85128.html) - accessed 2026-12-25.
13. [ISO 15031-5:2015 - Road vehicles - Communication between vehicle and external equipment for emissions-related diagnostics - Part 5: Emissions-related diagnostic services](https://www.iso.org/standard/66368.html) - accessed 2026-12-25.
14. [ISO 16750-2:2023 - Road vehicles - Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
15. [AUTOSAR CP R25-11 - Specification of Diagnostic Communication Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) - accessed 2026-12-25.
16. [AUTOSAR CP R25-11 - Specification of Diagnostic Event Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25.
17. [AUTOSAR CP R25-11 - Specification of Diagnostic over IP](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) - accessed 2026-12-25.
18. [ISO 26262-3:2018 - Road vehicles - Functional safety - Part 3: Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
19. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
20. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
21. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25.
22. [UNECE Regulation No. 156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
23. [SAE J2012-DA - Digital Annex of Diagnostic Trouble Code Definitions and Failure Type Byte Definitions](https://www.sae.org/standards/j2012da_202607-digital-annex-diagnostic-trouble-code-definitions-failure-type-byte-definitions) - accessed 2026-12-25.
24. [RepairPal - OBD-II Code U0140 Lost Communication With Body Control Module](https://repairpal.com/OBD-II-Code-U0140) - accessed 2026-12-25.
25. [VW J519 Body Control Module faults](https://ocsaly.com/vw-j519-body-control-module) - accessed 2026-12-25.
26. [py-uds documentation - Diagnostic services](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) - accessed 2026-12-25.
27. [py-uds documentation - Time parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25.
28. [py-uds documentation - Diagnostic Trouble Code](https://uds.readthedocs.io/en/stable/pages/knowledge_base/dtc.html) - accessed 2026-12-25.
29. [py-uds documentation - Diagnostics over LIN](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) - accessed 2026-12-25.
30. [Linux Kernel documentation - ISO 15765-2 (ISO-TP)](https://docs.kernel.org/networking/iso15765-2.html) - accessed 2026-12-25.
31. [python-doipclient documentation](https://python-doipclient.readthedocs.io/en/latest/) - accessed 2026-12-25.
32. [ACM - Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) - accessed 2026-12-25.
33. [Diadrom - Securing the diagnostic channel: UDS 0x29 authentication and ISO 21434](https://diadrom.com/insights/securing-the-diagnostic-channel) - accessed 2026-12-25.
34. [DBC Utility - UDS DTC 0x19 status byte](https://dbcutility.com/blog/uds-dtc-0x19-status-byte/) - accessed 2026-12-25.
35. [Diagnostics Platform (platform page)](../../../03-platform/diagnostics/README.md) - accessed 2026-12-25.
36. [UDS Services and Diagnostic Transports (platform page)](../../../03-platform/diagnostics/uds-services.md) - accessed 2026-12-25.
37. [DTC and AUTOSAR DEM/DCM (platform page)](../../../03-platform/diagnostics/dtc-and-dem.md) - accessed 2026-12-25.
38. [Communication and Diagnostic Standards](../../../08-standards/communication-and-diagnostic-standards.md) - accessed 2026-12-25.
