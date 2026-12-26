# ECU-IVI-CDC: Cockpit and Infotainment Domain Controller

<!-- Template: templates/ecu-template.md -->

> **Status:** Draft for review (2026-12-25).
> **ECU ID:** `ECU-IVI-CDC`. **Primary domain:** infotainment / cockpit (cross-domain cockpit integration).
> **Companion pages:** [Architecture](architecture.md) - [Working concept](working-concept.md) - [Requirements trace](requirements-trace.md) - SWCs: [HMI](swcs/SWC-CDC-HMI.md), [AUDIO](swcs/SWC-CDC-AUDIO.md), [NAV](swcs/SWC-CDC-NAV.md), [VSTATE](swcs/SWC-CDC-VSTATE.md).
> **Conventions:** **normative** = standard or regulation requirement; **vendor** = public supplier or OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25 unless stated otherwise.

## 1. Role and Scope

`ECU-IVI-CDC` is the cockpit and infotainment domain controller: one high-performance SoC that runs several operating systems under a Type 1 hypervisor next to a safety island, integrates the displays, audio system, navigation stack and vehicle-state services of the cockpit, and connects the cabin to the vehicle network and to the connectivity domain. It is an **illustrative reference ECU**; every product-specific figure on this page (part numbers, memory sizes, latencies, cycle times) is an engineering assumption or marked *(illustrative)*.

| Owns | Does not own |
|---|---|
| Cluster, center display and HUD HMI framework, widgets, notifications, driver input handling and safety telltale presentation (`SWC-CDC-HMI`) | Body actuation, lighting, locking, windows and climate flaps (BCM, zone controllers and body domain; linked requirements in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md)) |
| Audio routing and mixing, amplifier control, chimes, AVAS sound source where allocated, active noise cancellation and microphone privacy (`SWC-CDC-AUDIO`) | Powertrain torque, charging contactor and BMS control (powertrain domain; see [powertrain README](../../book/02-domains/powertrain/README.md)) |
| Navigation services, map rendering, GNSS/IMU fusion, route guidance, EV charging-planner integration and map data updates (`SWC-CDC-NAV`) | ADAS sensor fusion, trajectory planning and actuation (ADAS domain; see [ADAS README](../../book/02-domains/adas/README.md)) |
| Vehicle state manager: signal acquisition, vehicle-state machine, driving restrictions, OTA gating and state publication (`SWC-CDC-VSTATE`) | Cellular modem, eCall/bCall, V2X and OTA download transport (connectivity TCU; see [connectivity README](../../book/02-domains/connectivity/README.md)) |
| Safety-island coordination for telltales, safety chimes, backup-camera path, watchdog and power/reset sequencing | Crash sensing and restraint deployment (airbag ECU), amplifier/display/camera hardware design, map content supply, OTA backend and campaign policy |

**Dependencies and domain context.** The controller consumes vehicle signals and power-mode requests through the central gateway or zonal controllers, receives GNSS/time/update packages from the connectivity TCU, exchanges ADAS warnings with the ADAS domain controller, and exposes cockpit warnings to the body domain through the gateway. The [infotainment and cockpit domain](../../book/02-domains/infotainment/README.md) page describes the same controller class under the illustrative label `ECU-INF-CDC`; the [body domain](../../book/02-domains/body/README.md) page covers the peers that supply telltales and consume cockpit warnings. Architecture context is described in [central HPC](../../book/01-vehicle-ee-architecture/central-hpc.md), [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) and [power modes](../../book/01-vehicle-ee-architecture/power-modes.md).

```mermaid
flowchart LR
    subgraph EXT["Vehicle and off-board peers"]
        GW["Central gateway / zonal controllers"]
        TCU["Connectivity TCU"]
        ADAS["ADAS domain controller"]
        BODY["Body / powertrain ECUs"]
    end
    subgraph CDC["ECU-IVI-CDC"]
        SOC["Application SoC with hypervisor"]
        SI["Safety island"]
    end
    DISP["Cluster, center display, HUD"]
    AMP["Audio amplifier and speakers"]
    CAM["Rear camera"]
    MIC["Microphones / ANC sensors"]
    GNSS["GNSS antenna and IMU"]

    GW <-->|"CAN FD / Ethernet"| SOC
    GW <-->|"CAN FD / Ethernet"| SI
    TCU <-->|"Ethernet: GNSS, time, updates"| SOC
    ADAS <-->|"Ethernet: warnings, object data"| SOC
    BODY <-->|"CAN FD via gateway"| GW
    SOC -->|"display links"| DISP
    SI -->|"safety overlay / camera bypass"| DISP
    CAM -->|"video link"| SI
    SOC <-->|"A2B / audio links"| AMP
    SI -->|"safety chime path"| AMP
    MIC --> SOC
    GNSS --> SOC
```

## 2. Variants and Hardware Baseline

Two illustrative hardware variants cover the usual market split. Memory, compute and safety-island classes are engineering assumptions; public product examples are cited only as evidence that the class exists.

| Variant | Application SoC class *(illustrative)* | Memory / storage *(illustrative)* | Safety island | Typical use |
|---|---|---|---|---|
| `CDC-Lite` | 4-8 Arm Cortex-A55/A76-class cores, entry GPU, 1 display pipeline, no dedicated NPU | 8 GB LPDDR4x, 64 GB eMMC/UFS | External companion safety MCU or integrated lockstep core, ASIL B target | One cluster + one center display, 6-8 speakers, no HUD, no ANC |
| `CDC-High` | 8-12 Arm Cortex-A78AE-class cores, mid-range GPU, 3-4 display pipelines, optional NPU | 16-32 GB LPDDR5, 128-256 GB UFS | Integrated lockstep safety island or companion safety MCU, ASIL B target, platform capable of ASIL D | Cluster + center + HUD + passenger display, 12-20 speakers, ANC, multi-zone audio |
| `CDC-High` with digital-cockpit consolidation | Same SoC class, safety island pre-certified at high ASIL | As above | ASIL D-capable safety island with AUTOSAR Classic | OEMs that place safety-relevant telltales, chimes and backup camera under one safety case |

**Public evidence for the platform class (vendor claims, not product datasheets of this ECU):**

- Qualcomm describes Snapdragon Ride Flex as a central-compute SoC with QM, ASIL-B and ASIL-D workloads running under a hypervisor with Linux, Android and QNX, and an integrated ASIL-D safety island hosting AUTOSAR Classic safety functions ([Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), accessed 2026-12-25).
- QNX states that QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D ([QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), accessed 2026-12-25). OpenSynergy's COQOS Hypervisor was assessed for ISO 26262 up to ASIL B and used in a production multi-display cockpit ([Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf), accessed 2026-12-25).
- Audi's E3 1.2 architecture uses Android Automotive OS for infotainment ([Audi](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954), accessed 2026-12-25). See also the repository pages on [hypervisors and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) and the [HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md).

**Power supply, wake sources and low-power modes.**

- Supply: KL30 permanent battery, KL15 virtual ignition derived from the vehicle power mode (not a discrete ignition wire in every OEM design), chassis ground; the controller must ride through automotive supply transients per the OEM supply profile (engineering assumption; see [power modes](../../book/01-vehicle-ee-architecture/power-modes.md)).
- Wake sources *(illustrative)*: CAN FD partial networking wake frame, Ethernet wake (for example OPEN Alliance TC10-style sleep/wake), door/hood/hatch switch via body network, hard-key or touch wake, timer wake for charging/OTA/pre-conditioning, connectivity wake forwarded from the TCU.
- Low-power states: `Off` (safety island may remain in standby), `Standby` (safety island only, vehicle-signal monitoring and wake logic), `Suspend` (SoC in suspend-to-RAM, audio/display off), `Active` (all guests running), `Degraded` (one or more QM guests unavailable, safety path active). Detailed power budget and timing are in the [working concept](working-concept.md).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| CAN FD | Vehicle bus via gateway | Vehicle speed, wheel speeds, gear, parking brake, door/lock state, power mode, charger status, warning requests; E2E-protected safety signals | Central gateway / zonal controllers / body / powertrain | ISO 11898-2:2016 ([ISO](https://www.iso.org/standard/67244.html), accessed 2026-12-25); cycle and timeout are OEM-specific *(illustrative: 10-50 ms cycle, 200 ms timeout)* |
| Automotive Ethernet | Backbone | SOME/IP services: vehicle state, GNSS/time, warnings, update control, diagnostics over IP; gPTP time synchronisation | Gateway, TCU, ADAS, safety island | 100BASE-T1 / 1000BASE-T1 and TSN as per OEM network design; optional DoIP per ISO 13400-2 ([ISO](https://www.iso.org/standard/13400-2), accessed 2026-12-25) |
| Audio bus (A2B) | Private audio link | Multi-channel audio to amplifier, microphone and ANC sensor channels, amplifier control and status | External amplifier, A2B microphones and accelerometers | Analog Devices Automotive Audio Bus technology is a vendor example of a daisy-chained audio/control link ([ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html), accessed 2026-12-25) |
| Display links | Point-to-point video | Cluster, center display, HUD and optional passenger display video streams; touch and display status return | Display units | LVDS/eDP, GMSL or FPD-Link are typical serializer families *(assumption based on industry practice)* |
| Camera link | Point-to-point video or Ethernet | Rear camera video, camera status | Rear camera | Safety-island bypass path per UN R46 and UN R158 ([UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility), accessed 2026-12-25) |
| GNSS / IMU | Ethernet or private bus | GNSS position, velocity, time and quality; IMU acceleration and yaw rate | Connectivity TCU or on-board GNSS receiver / IMU | Position source may be TCU-supplied or integrated; time distributed via gPTP |
| Microphones, speakers | Analog / PCM / A2B | Hands-free microphone, cabin microphone, ANC error microphones, speaker channels | Microphones, amplifier | Microphone gating and in-use indication are owned by `SWC-CDC-AUDIO` |
| Hard keys / steering wheel | CAN or discrete | Hard keys, steering-wheel switches, volume, voice push-to-talk | Steering column / center console | Debounced in `SWC-CDC-HMI`; redundant with touch |
| Wireless (via TCU) | Ethernet to TCU | Phone/voice audio, voice assistant, map download, OTA packages, time | Connectivity TCU | Radio modem and antennas are outside `ECU-IVI-CDC` |
| Power and diagnostics | Discrete / Ethernet | KL30, KL15 virtual, wake lines; DoIP/UDS diagnostic link | Power distribution, gateway / OBD | UDS per ISO 14229-1 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25) |

## 4. Software Architecture Overview

- **Runtime:** Type 1 hypervisor on the application SoC; a lockstep **safety island** running AUTOSAR Classic Platform; a safety/vehicle guest (`VM-SAFE`, QNX OS for Safety or Linux with safety hardening plus Adaptive AUTOSAR); an audio guest (`VM-AUDIO`, Linux with real-time scheduling or QNX); and a QM infotainment guest (`VM-IVI`, Android Automotive OS or Linux/AGL). AUTOSAR Adaptive Platform and Classic Platform are the reference middleware families for the service and safety partitions respectively ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- **Application SWCs:** `SWC-CDC-HMI` (safety layer in `VM-SAFE`, UI in `VM-IVI`), `SWC-CDC-AUDIO` (`VM-AUDIO`, with a safety-island chime mirror), `SWC-CDC-NAV` (`VM-IVI`), `SWC-CDC-VSTATE` (`VM-SAFE`). The detailed partitioning is in [architecture.md](architecture.md).
- **Inter-partition communication:** SOME/IP services over Ethernet for vehicle-facing and cross-guest service calls; shared memory with hypervisor-controlled channels for high-bandwidth display/audio buffers; virtio-style virtual devices for storage and networking *(illustrative of common hypervisor designs; see [hypervisors and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md))*.
- **Scheduling:** safety island cyclic tasks (1-10 ms class), `VM-SAFE` real-time threads (10-50 ms class), audio threads with tight buffering (1-10 ms class), QM guests with best-effort CPU but guaranteed minimum display/audio slots under the hypervisor's time partition *(all illustrative)*.

```mermaid
flowchart TB
    subgraph SI["Safety island - AUTOSAR Classic"]
        SAFE["Safety supervision<br/>telltale overlay / camera bypass / chime trigger"]
    end
    subgraph SOC["Application SoC - Type 1 hypervisor"]
        SAFEVM["VM-SAFE - QNX OS for Safety / Linux<br/>SWC-CDC-HMI safety layer, SWC-CDC-VSTATE, Adaptive AUTOSAR"]
        AUDIOVM["VM-AUDIO - Linux / QNX<br/>SWC-CDC-AUDIO"]
        IVIVM["VM-IVI - Android Automotive / Linux<br/>SWC-CDC-HMI UI, SWC-CDC-NAV, media apps"]
        AUDIOVM -->|"audio streams"| IVIVM
        SAFEVM -->|"vehicle state and warnings"| IVIVM
        IVIVM -->|"chime and focus requests"| AUDIOVM
    end
    SI -->|"watchdog, reset, power"| SOC
    SAFEVM <-->|"Ethernet / shared memory"| SI
    AUDIOVM <-->|"A2B / I2S"| AMP["Amplifier, mics"]
    SAFEVM -->|"video"| DISP["Displays"]
    SI -->|"overlay / camera"| DISP
    GW["Gateway / TCU / ADAS"] <-->|"Ethernet, CAN FD"| SOC
    GW <-->|"CAN FD"| SI
```

## 5. Power Modes, Startup, and Shutdown

| Mode | What runs | Entry / exit | Notes |
|---|---|---|---|
| `Off` | Safety island standby domain only (if KL30 present) | Entry after sleep timeout; exit on wake event | Wake logic must stay alive outside the main SoC so the vehicle can wake when guests are down *(assumption, consistent with [HPC power modes](../../book/01-vehicle-ee-architecture/central-hpc.md))* |
| `Standby` | Safety island, CAN/Ethernet wake logic, retention of minimal state | Key-off after guests saved state; exit to `Active` on wake | QM guests unpowered; quiescent current target is OEM-specific *(illustrative: single-digit mA class at KL30 for the whole ECU)* |
| `Suspend` | SoC suspend-to-RAM, safety island active, display/audio off | Short stops, keep-alive of navigation/phone state; resume on wake | Resume target *(illustrative: cluster first frame < 1 s, full infotainment < 5 s)* |
| `Active` | All guests, displays, audio, network | Normal operation | Guests start in a defined order, see [boot sequence](architecture.md#9-boot-sequence) |
| `Degraded` | Safety island plus whichever guests are healthy; safety telltales, chimes and camera path remain | Any guest/hypervisor failure or persistent signal loss | Fallback screens and DTCs are defined in [working-concept.md](working-concept.md) |

**Startup targets *(illustrative)*:** safety-island self-test and default telltales within 500 ms of power-on; first cluster frame from `VM-SAFE` within 2 s; rear-camera view within 2 s of reverse engagement; center-display home screen within 15 s of `VM-IVI` start; navigation map within 30 s of `VM-IVI` start. These are engineering assumptions to be replaced by OEM requirements, not standard values.

**Shutdown:** `SWC-CDC-VSTATE` receives the power-off request, publishes `Parked`/`SleepRequest`, gives HMI/AUDIO/NAV a bounded time to save state, mutes the amplifier and blanks the display, then acknowledges `SleepReady` to the safety island, which powers down the SoC rails and keeps only the wake domain. The detailed sequence and timeouts are in [working-concept.md](working-concept.md).

## 6. Safety and Security

**Safety.**

- **Safety scope:** safety-relevant functions are the cluster telltale overlay (UN R121 and UN R48 context; see [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) and [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles), accessed 2026-12-25), safety-critical chimes, the backup-camera display path (UN R46, UN R158; US FMVSS 111 in [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111), accessed 2026-12-25), and speed/gear/standstill plausibility used to gate driving restrictions and OTA. These are allocated **ASIL B (illustrative baseline)**; media, navigation, comfort HMI and connectivity features are **QM**.
- **ASIL context:** the ASIL values in this handbook are an engineering baseline for the illustrative ECU, not the result of a completed HARA. ISO 26262-3 defines the HARA and ASIL determination process ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25); ISO 26262-6 and -9 cover software-level safety and freedom from interference ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25).
- **Safe state:** mandatory telltales, category-1 telltales and the reverse-camera image stay under safety-island control or on a direct hardware path; if a QM guest, audio service or display compositor fails, the safety island keeps (or regenerates) the required output within the fault-tolerant time interval (engineering assumption *(illustrative: 100-200 ms for chime/telltale reactions, 2 s for camera availability after reverse engagement)*), shows a degraded indication where required and sets a DTC. QM functions may be lost; safety outputs may not.
- **Freedom from interference (FFI):** hypervisor spatial and temporal partitioning, IOMMU/MPU/MMU protection, restricted shared memory, separate display overlay and audio paths for safety content, and watchdog/heartbeat monitoring by the safety island. The repository's platform pages describe the mechanisms in [hypervisors and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) and [HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md).
- **SOTIF:** false or missing warnings, delayed rendering, misleading telltale states and driver overload are treated as SOTIF concerns per ISO 21448 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25); see the failure table in [working-concept.md](working-concept.md).

**Security.**

- **Secure boot and update:** hardware root of trust verifies the bootloader, hypervisor, safety-island firmware and guest images; guest verified boot and read-only system partitions are used where the OS provides them (for example Android verified boot, [Android verified boot](https://source.android.com/docs/security/features/verifiedboot), accessed 2026-12-25). Update packages are signed and verified before activation, installed to an inactive slot and rolled back on failure. UNECE R155 and R156 provide the regulatory context ([UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25); ISO/SAE 21434 is the engineering process reference ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25).
- **Isolation and access control:** QM guest compromise must not reach safety telltales, safety chimes, camera bypass or the safety-island CAN path; cross-guest and vehicle service access is allow-listed by service ID and instance, with authentication (for example SecOC/MAC or E2E-protected SOME/IP services) for safety-relevant signals. Service-oriented communication details are in the [middleware README](../../book/03-platform/middleware/README.md).
- **Diagnostics and privacy:** diagnostic writes, routines and security-relevant configuration require SecurityAccess (0x27) or Authentication (0x29); microphone and location data are gated by active user sessions and consent; debug ports are locked in production. Details and threat scenarios are in [working-concept.md](working-concept.md).

## 7. Diagnostics and Update

- **Transport:** UDS over DoIP (ISO 13400-2) on Ethernet and UDS over CAN (ISO 15765-2, [ISO](https://www.iso.org/standard/84211.html), accessed 2026-12-25) via the gateway; the diagnostic stack is reachable through the safety guest and forwarded to the safety island where required. See the repository [UDS services](../../book/03-platform/diagnostics/uds-services.md) page.
- **Services used *(illustrative set)*:** 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x22 ReadDataByIdentifier, 0x2E WriteDataByIdentifier (secured variant coding), 0x27 SecurityAccess / 0x29 Authentication, 0x31 RoutineControl (self-test, display test, audio test tone, state simulation only at standstill), 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation, 0x34/0x36/0x37 for software download where the OEM flashes directly, and 0x28 CommunicationControl. Service semantics follow ISO 14229-1 ([ISO](https://www.iso.org/standard/87962.html), accessed 2026-12-25).
- **DTC classes:** functional/safety (safety-island heartbeat lost, watchdog reset, telltale path fault, chime path fault, camera path fault), communication (CAN/Ethernet signal timeout, E2E failure, A2B link loss), platform (guest crash, hypervisor fault, storage fault), audio (amplifier fault, speaker open/short), navigation (GNSS fault, map corruption), VSTATE (speed/gear plausibility fault). DTC status and freeze-frame behaviour are owned by the platform diagnostic management; see the [DTC and DEM page](../../book/03-platform/diagnostics/dtc-and-dem.md) and [diagnostics README](../../book/03-platform/diagnostics/README.md).
- **Update:** software is updated through the OEM update manager (UCM/V-UCM or equivalent) coordinated with the connectivity TCU and gated by `SWC-CDC-VSTATE`; A/B slots for hypervisor and guests, signed packages, rollback and version reporting per UN R156 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) and ISO 24089 ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25). Navigation map packages use a separate A/B map store and verification path inside `SWC-CDC-NAV`.

## 8. SWC Inventory and Traceability

| SWC | Runtime partition | Responsibility | Key requirements | Linked upstream / body requirements | Detailed page |
|---|---|---|---|---|---|
| `SWC-CDC-HMI` | `VM-SAFE` (safety layer) + `VM-IVI` (UI) | Cluster/center/HUD rendering, telltale arbitration and overlay, notifications, driver input, display power and dimming, chime requests | `REQ-CDC-HMI-001`..`REQ-CDC-HMI-013` | `REQ-BODY-SYS-028`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-029` | [SWC-CDC-HMI.md](swcs/SWC-CDC-HMI.md) |
| `SWC-CDC-AUDIO` | `VM-AUDIO` + safety-island chime mirror | Audio routing/mixing, amplifier and A2B control, safety chimes, AVAS source where allocated, ANC, phone/voice routing, microphone privacy | `REQ-CDC-AUDIO-001`..`REQ-CDC-AUDIO-013` | `REQ-BODY-SYS-028`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` | [SWC-CDC-AUDIO.md](swcs/SWC-CDC-AUDIO.md) |
| `SWC-CDC-NAV` | `VM-IVI` | GNSS/IMU position and dead reckoning, map store and rendering, route guidance, EV charging planner integration, map updates, location privacy | `REQ-CDC-NAV-001`..`REQ-CDC-NAV-011` | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | [SWC-CDC-NAV.md](swcs/SWC-CDC-NAV.md) |
| `SWC-CDC-VSTATE` | `VM-SAFE` | Vehicle signal acquisition and validity, vehicle-state machine, speed/standstill plausibility, state publication, power/shutdown coordination, OTA gating, diagnostics | `REQ-CDC-VSTATE-001`..`REQ-CDC-VSTATE-013` | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-030` | [SWC-CDC-VSTATE.md](swcs/SWC-CDC-VSTATE.md) |

Full requirement-to-scenario-to-test tracing is in [requirements-trace.md](requirements-trace.md). The controller-level scenario examples `SCN-BODY-SYS-020` (signal timeout) and `SCN-BODY-SYS-028` (telltale management) are referenced from that trace.

## 9. Open Questions

1. **ASIL allocation:** which safety goals (telltales, chimes, backup camera, speed plausibility) are owned by the OEM's HARA and whether ASIL B is confirmed for all market variants; the values here are an illustrative baseline.
2. **AVAS allocation:** is AVAS sound generation in scope for `ECU-IVI-CDC`, or does an external AVAS controller own UN R138 compliance? This page assumes the cockpit generates the sound source only where no dedicated controller exists.
3. **Hypervisor and OS product selection:** QNX Hypervisor for Safety, OpenSynergy COQOS or another Type 1 hypervisor; QNX versus Linux safety guest; Android Automotive OS versus Linux/AGL for the infotainment guest. Public examples show all are viable.
4. **Safety-island ownership of the display overlay and audio chime hardware:** which overlay/mixer hardware is inside the display/amplifier vs. the SoC, and the resulting FTTI and FFI evidence.
5. **Camera path:** direct camera-to-safety-island-to-display bypass versus a second camera path in the display unit; affects latency, cost and the backup-camera safety case.
6. **Diagnostic ownership:** DoIP edge on the CDC versus the central gateway; flashing strategy for hypervisor and guest images (UCM versus direct UDS flashing).
7. **Market-specific telltales:** UN R121/R48 versus national variants (for example FMVSS 101 in the US) change the telltale set and colors; the variant-coding scope must be fixed.
8. **Map data and supplier interface:** NDS-based map store, online vs offline map updates, and charging-planner data ownership between navigation, powertrain and connectivity.
9. **Power budget:** parked quiescent current and suspend/OTA wake policy are OEM-specific and must be allocated across the SoC, safety island and memory.

## 10. References and Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| A cockpit SoC can host QM and ASIL-B workloads under a hypervisor with an ASIL-D safety island and AUTOSAR Classic safety functions | [Qualcomm onQ - Snapdragon Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality); [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | Vendor claims from two independent suppliers; accessed 2026-12-25. Platform capabilities, not this ECU's certification. |
| A production multi-display cockpit can run QNX and Android guests under a COQOS hypervisor assessed up to ASIL B | [Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) | Vendor case study; accessed 2026-12-25. |
| Android Automotive OS is used in production infotainment on a central compute architecture | [Audi E3 1.2 press release](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954); [Android Automotive](https://source.android.com/docs/automotive) | OEM and platform sources; accessed 2026-12-25. |
| Telltales, signals and indicators are regulated in UNECE markets | [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles) | Normative regulation pages; accessed 2026-12-25. |
| Reversing visibility and indirect vision devices are regulated | [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect); [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility); [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) | Normative sources; accessed 2026-12-25. Exact field-of-view and response requirements must be taken from the applicable regulation and OEM specification, not from this page. |
| Adaptive AUTOSAR is designed for POSIX-based high-performance ECUs and coexists with Classic AUTOSAR | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) | Normative platform descriptions; accessed 2026-12-25. |
| A2B is an automotive audio/control bus technology for microphone, sensor and amplifier networks | [Analog Devices A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) | Vendor page; accessed 2026-12-25. Other audio buses (for example Ethernet AVB/TSN or I2S/TDM) remain valid alternatives. |
| Cybersecurity and software update are regulated and have engineering process standards | [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO/SAE 21434](https://www.iso.org/standard/70918.html); [ISO 24089](https://www.iso.org/standard/77796.html) | Normative regulations and standards; accessed 2026-12-25. |
| Functional safety and SOTIF require ASIL allocation, FFI and intended-function analysis | [ISO 26262-6](https://www.iso.org/standard/68388.html); [ISO 26262-9](https://www.iso.org/standard/68391.html); [ISO 21448](https://www.iso.org/standard/77490.html) | Normative standards; accessed 2026-12-25. |

**Numbered references**

1. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
2. [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
3. [Arm/OpenSynergy FuSa case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) (accessed 2026-12-25)
4. [Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954) (accessed 2026-12-25)
5. [Android Automotive OS](https://source.android.com/docs/automotive) (accessed 2026-12-25)
6. [UN Regulation No. 121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf) (accessed 2026-12-25)
7. [UN Regulation No. 48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles) (accessed 2026-12-25)
8. [UN Regulation No. 46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect) (accessed 2026-12-25)
9. [UN Regulation No. 158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility) (accessed 2026-12-25)
10. [49 CFR 571.111 - Rear visibility](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) (accessed 2026-12-25)
11. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
12. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
13. [Analog Devices A2B Automotive Audio Bus](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html) (accessed 2026-12-25)
14. [ISO 11898-2:2016](https://www.iso.org/standard/67244.html) (accessed 2026-12-25)
15. [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
16. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
17. [ISO 15765-2:2024](https://www.iso.org/standard/84211.html) (accessed 2026-12-25)
18. [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25)
19. [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25)
20. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
21. [ISO 21448:2022](https://www.iso.org/standard/77490.html) (accessed 2026-12-25)
22. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
23. [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
24. [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25)
25. [UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
26. [Android verified boot](https://source.android.com/docs/security/features/verifiedboot) (accessed 2026-12-25)
