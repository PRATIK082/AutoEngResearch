# ECU-IVI-CDC Architecture

> **Status:** Draft for review (2026-12-25).
> **Scope:** Architecture of the illustrative cockpit and infotainment domain controller `ECU-IVI-CDC`: hypervisor guests, safety island, display/audio/Ethernet topology, SWC allocation and interfaces, scheduling, boot/shutdown, the VSTATE state machine and the HMI-to-audio chime sequence.
> **Companions:** [ECU README](README.md) - [Working concept](working-concept.md) - [Requirements trace](requirements-trace.md) - [HMI](swcs/SWC-CDC-HMI.md), [AUDIO](swcs/SWC-CDC-AUDIO.md), [NAV](swcs/SWC-CDC-NAV.md), [VSTATE](swcs/SWC-CDC-VSTATE.md).
> **Conventions:** **normative** = standard or regulation; **vendor** = supplier/OEM claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. All URLs accessed 2026-12-25. Every numeric budget below is an engineering assumption unless a standard is cited.

## 1. Architectural Overview and Design Principles

`ECU-IVI-CDC` consolidates mixed-criticality cockpit functions onto one high-performance SoC plus a safety island. The architecture follows five rules:

1. **Safety by separation.** Safety-relevant telltales, safety chimes, the backup-camera path and independent vehicle-signal monitoring are executed by the safety island and by the safety layer in `VM-SAFE`; QM infotainment runs in `VM-IVI` and QM audio in `VM-AUDIO`. Safety functions never depend on the QM guest being alive. Mixed-criticality consolidation under a Type 1 hypervisor with a safety island is a publicly documented pattern ([Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); see also the repository page [hypervisors and mixed criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)).
2. **One trusted vehicle state.** `SWC-CDC-VSTATE` is the only publisher of cockpit vehicle state; it runs in `VM-SAFE` and is cross-checked by the safety island. QM guests consume state read-only and cannot publish or alter it.
3. **Independent output paths.** The safety island owns a hardware overlay / camera bypass path to the displays and a dedicated trigger into the safety chime path, so a broken QM compositor, audio mixer or hypervisor guest cannot remove them.
4. **Service-oriented communication with explicit validity.** Cross-guest and vehicle-facing communication uses SOME/IP services with validity, timestamps and heartbeats; the AUTOSAR Adaptive Platform provides the service middleware on `VM-SAFE` ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), [AUTOSAR AP software architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf)). Safety-relevant signals carry E2E protection or MACs per ISO 26262-6 and AUTOSAR E2E practice ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html)).
5. **Secure, updatable platform.** A hardware root of trust anchors boot; hypervisor and guest images are verified; updates are signed, installed to an inactive slot and rolled back on failure, consistent with UN R155/R156 and ISO/SAE 21434 ([UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).

## 2. Partitioning and Guest Allocation

| Partition / block | Hardware | OS / runtime | Criticality | Hosted SWCs and services | Main resources |
|---|---|---|---|---|---|
| Safety island | Lockstep safety cores or companion safety MCU, HSM, CAN FD and display/audio control peripherals | AUTOSAR Classic Platform (or safety RTOS) | ASIL B target; platform capable of higher ASIL | Safety supervision and watchdog, telltale overlay and camera bypass, safety chime trigger, independent vehicle-signal monitor, power/reset sequencing | Dedicated CAN FD, display overlay/mux, audio chime trigger, HSM |
| `VM-SAFE` | Reserved application cores | QNX OS for Safety or Linux with safety hardening, plus AUTOSAR Adaptive Platform | ASIL B | `SWC-CDC-HMI` safety layer, `SWC-CDC-VSTATE`, platform services (State Management, Execution Management, update client, diagnostic routing) | Reserved CPU share, protected memory, no direct device access except through hypervisor |
| `VM-AUDIO` | Application core and/or audio DSP | Linux with real-time scheduling or QNX | QM (safety chime mirrored by safety island) | `SWC-CDC-AUDIO`: routing/mixing, amplifier and A2B control, ANC, AVAS source, phone/voice routing | Low-latency thread, A2B/TDM and audio DSP |
| `VM-IVI` | Remaining application cores and GPU | Android Automotive OS or Linux/AGL | QM | `SWC-CDC-HMI` UI, `SWC-CDC-NAV`, media, phone projection and third-party apps | GPU, display composition, large memory share, network stack |
| Hypervisor | SoC | Type 1 hypervisor (for example QNX Hypervisor for Safety or OpenSynergy COQOS) | Safety-related platform component | Spatial and temporal partitioning, virtual devices, inter-partition channels, interrupt routing, watchdog exposure | SoC CPU, memory, IOMMU/MPU, virtual display and audio devices |
| Security subsystem (HSM) | SoC security core or companion secure element | Security firmware | Security | Root of trust, secure boot, key storage, crypto services, debug locking | Isolated key store and crypto engine |

Public evidence for this class of platform: QNX states that QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D and supports Linux, Android and QNX guests ([QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), accessed 2026-12-25); OpenSynergy's COQOS was used in a production multi-display cockpit and assessed up to ASIL B ([Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf), accessed 2026-12-25); Qualcomm describes an ASIL-D safety island hosting AUTOSAR Classic alongside QM and ASIL-B workloads ([Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality), accessed 2026-12-25). These are vendor claims about their products, not certification of this reference design.

```mermaid
flowchart TB
    subgraph EXT["Vehicle and cabin"]
        GW["Gateway and zonal controllers"]
        TCU["Connectivity TCU"]
        ADAS["ADAS domain controller"]
        CAM["Rear camera"]
        MIC["Microphones and ANC sensors"]
        DISP["Cluster, center display, HUD"]
        AMP["Audio amplifier"]
        GNSS["GNSS and IMU"]
    end
    subgraph CDC["ECU-IVI-CDC"]
        subgraph SI["Safety island - AUTOSAR Classic - ASIL B target"]
            SI_SUP["Safety supervision and watchdog"]
            SI_CAM["Camera bypass and display overlay"]
            SI_CHIME["Safety chime trigger"]
            SI_VEH["Independent vehicle signal monitor"]
        end
        subgraph SOC["Application SoC - Type 1 hypervisor"]
            HW["CPU, GPU, display and audio hardware"]
            HSM["HSM and root of trust"]
            HYPER["Type 1 hypervisor"]
            VSAFE["VM-SAFE - QNX OS for Safety or Linux<br/>SWC-CDC-HMI safety layer<br/>SWC-CDC-VSTATE"]
            VAUD["VM-AUDIO - Linux RT or QNX<br/>SWC-CDC-AUDIO"]
            VIVI["VM-IVI - Android Automotive or Linux<br/>SWC-CDC-HMI UI<br/>SWC-CDC-NAV and apps"]
            HSM --> HYPER
            HYPER --> VSAFE
            HYPER --> VAUD
            HYPER --> VIVI
            HYPER --> HW
        end
    end
    GW <-->|"CAN FD and Ethernet"| SI_VEH
    GW <-->|"Ethernet SOME/IP"| VSAFE
    TCU <-->|"Ethernet"| VSAFE
    TCU -->|"GNSS, map packages, OTA"| VIVI
    ADAS <-->|"Ethernet"| VSAFE
    GNSS -->|"GNSS and IMU"| VIVI
    CAM -->|"video"| SI_CAM
    MIC <-->|"A2B"| VAUD
    SI_SUP -->|"watchdog, reset, power"| HYPER
    SI_VEH <-->|"cross-check and status"| VSAFE
    VSAFE <-->|"vehicle state and services"| VAUD
    VSAFE <-->|"vehicle state and services"| VIVI
    VIVI <-->|"chime and focus requests"| VAUD
    VAUD -->|"audio stream"| AMP
    SI_CHIME -->|"dedicated safety chime"| AMP
    SI_CAM -->|"overlay and camera"| DISP
    VSAFE -->|"cluster safety content"| DISP
    VIVI -->|"center and HUD content"| DISP
```

## 3. Safety Island and Freedom from Interference

**Safety-island responsibilities**

- **Supervision:** heartbeat monitoring of the hypervisor and `VM-SAFE`, watchdog service, reset control and power/reset sequencing of the SoC; independent cross-check of speed, gear, standstill and reverse state using its own CAN FD path.
- **Telltale overlay:** drives the safety telltale layer above the QM composition, renders required warnings and lamp-check content, and reports overlay health. Regulatory context: UN R121 and UN R48 ([UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles), accessed 2026-12-25).
- **Backup-camera bypass:** selects the rear-camera input on the display unit and drives the camera-unavailable indication when video is missing, independent of `VM-IVI`; regulatory context: UN R46, UN R158 and US FMVSS 111 ([UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility), [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111), accessed 2026-12-25).
- **Safety chime trigger:** on a safety warning or on a missed QM chime acknowledgement, triggers the chime directly into the amplifier/DSP safety path within the FTTI *(illustrative: 100 ms from warning trigger)*.
- **Power-mode fallback:** keeps the wake domain alive, starts the SoC on wake, and forces a safe shutdown on guest or hypervisor failure.

**Freedom-from-interference (FFI) mechanisms**

| Mechanism | What it protects | Implementation in this architecture |
|---|---|---|
| Spatial isolation | Memory and devices of safety software vs QM guests | Hypervisor second-stage translation, per-VM memory, IOMMU/MPU, device assignment; QM guests cannot map safety memory, overlay registers or safety-island peripherals |
| Temporal isolation | Bounded latency for safety tasks | Hypervisor time partitioning with reserved CPU time for `VM-SAFE`, dedicated safety-island cores, explicit budgets for QM guests (see section 8) |
| Inter-partition communication | Integrity and authenticity of shared data | VM-to-VM channels controlled by the hypervisor; SOME/IP services with allow-listed service IDs and instances; E2E or MAC on safety-relevant data; `VM-IVI` is read-only consumer of `VehicleState` |
| Independent output paths | Availability of telltales, camera and chimes | Hardware overlay and camera mux controlled by the safety island; dedicated chime trigger into the amplifier/DSP; display and audio path supervision |
| Monitoring and reset | Detection of hung or faulty components | Safety-island heartbeat/watchdog, `VM-SAFE` guest heartbeat supervision, hypervisor restart of individual QM guests, DTC and security-event logging |
| Verification evidence | Confidence in the isolation argument | ISO 26262-6 and -9 FFI analysis at system and software level, resource and timing analysis, fault injection; shared caches, memory bandwidth and time synchronisation are included ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html)) |

**Caveat.** A certified hypervisor or OS alone does not prove freedom from interference for the whole ECU: shared memory bandwidth, caches, display/audio fabric and timing behaviour need a system-level argument. Renesas has publicly argued that software-only measures are insufficient and hardware measures are needed (vendor position, cited in [HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md)); see also the repository [hypervisor page](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md). The ASIL values in this document are an illustrative baseline for an OEM HARA.

## 4. Display Topology

```mermaid
flowchart LR
    subgraph SRC["Content sources"]
        SAFE["VM-SAFE - cluster safety content"]
        QMUI["VM-IVI - center, HUD and QM widgets"]
        SI_OV["Safety island - telltale overlay"]
        CAM["Rear camera"]
    end
    subgraph PIPE["Display pipeline"]
        COMP["Trusted composition and safety overlay"]
        CAMMUX["Camera input mux"]
        SER["Display serializer links"]
    end
    subgraph OUT["Displays"]
        CLSTR["Instrument cluster"]
        CTR["Center display"]
        HUD["Head-up display"]
        PASS["Optional passenger display"]
    end
    SAFE --> COMP
    QMUI --> COMP
    SI_OV --> COMP
    CAM --> CAMMUX
    CAMMUX --> COMP
    COMP --> SER
    SER --> CLSTR
    SER --> CTR
    SER --> HUD
    SER --> PASS
```

| Display channel | Normal content | Safety path | Notes |
|---|---|---|---|
| Instrument cluster | Speed, gear, ADAS state, navigation/phone/media summaries rendered by `VM-SAFE` safety layer and QM widgets; safety-island overlay for mandatory telltales | Safety-island overlay and `VM-SAFE` content remain if `VM-IVI` fails | Independent first-frame target within 2 s *(illustrative)*; lamp check at power-on |
| Center display | QM HMI (home, apps, navigation map, media, settings) | Safety-island camera input when reverse is engaged; top-layer warnings/overlay | Video lockout while driving is enforced by the HMI safety layer |
| Head-up display | Speed, ADAS cues, navigation cues from HMI (`HudContent`) | No safety function allocated; loss sets DTC and never affects cluster | Separate scope and brightness limits; HUD link fault is degraded, not safety-critical |
| Passenger display (optional) | QM content, independent audio zone | None | Must not distract the driver; passenger audio routing separate from driver safety chimes |

Display links use serialized video (for example LVDS/eDP, GMSL or FPD-Link; see the [infotainment domain README](../../book/02-domains/infotainment/README.md) for examples). The safety island's overlay and camera mux are controlled through a path that QM software cannot write. Display budgets are **illustrative**: cluster 60 fps, center 60 fps, HUD 30-60 fps; safety overlay updates at 20-60 Hz with first presentation within 200 ms of a telltale change.

## 5. Audio Topology

```mermaid
flowchart LR
    subgraph ASRC["Audio sources"]
        HMI["SWC-CDC-HMI chime request"]
        SICH["Safety island safety chime"]
        TCU["TCU voice and eCall"]
        APPS["Media and navigation apps"]
        AVAS["AVAS trigger from VSTATE"]
        MICS["A2B microphones and ANC sensors"]
    end
    subgraph MIX["VM-AUDIO - SWC-CDC-AUDIO"]
        ROUTE["Focus arbitration and priority mixing"]
        A2B["A2B control and TDM routing"]
        ANC["ANC loop and AVAS source"]
    end
    AMP["Audio amplifier and DSP"]
    SPK["Speakers and AVAS speaker"]
    HMI --> ROUTE
    TCU --> ROUTE
    APPS --> ROUTE
    AVAS --> ANC
    MICS --> ANC
    ANC --> ROUTE
    ROUTE --> A2B
    A2B --> AMP
    SICH -->|"dedicated safety chime channel"| AMP
    AMP --> SPK
```

| Source | Normal path | Priority | Safety / fallback note |
|---|---|---|---|
| Safety chime | `SWC-CDC-AUDIO` mixer when healthy; safety-island direct trigger otherwise | Highest | Safety-island trigger within 100 ms *(illustrative)* even if `VM-AUDIO` is down |
| Emergency call (eCall) | TCU <-> `VM-AUDIO` <-> amplifier | Second | Mutes media and prompts; below safety chime only |
| Warning/prompt chimes and navigation prompts | HMI/NAV -> `VM-AUDIO` -> amplifier | Third | Ducking of lower priority sources |
| Phone/voice | TCU <-> `VM-AUDIO` -> amplifier and microphones | Fourth | Echo cancellation; microphone privacy gating |
| Media | `VM-IVI` apps -> `VM-AUDIO` -> amplifier | Fifth | Pauses or ducks on higher priority |
| ANC and AVAS | `VM-AUDIO` audio DSP -> amplifier | Comfort / regulatory | ANC fails silent; AVAS output supervised where allocated |

Audio uses the Automotive Audio Bus (A2B) as the illustrative primary link between the SoC/amplifier, microphones, ANC sensors and speaker channels; A2B is a vendor bus technology from Analog Devices, and Ethernet AVB/TSN or I2S/TDM are valid alternatives ([ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html), accessed 2026-12-25). The amplifier keeps the safety chime path alive even when the QM audio service is unavailable. Audio latency budgets are **illustrative**: media path under 50 ms, chime from request to sound under 100 ms, safety fallback under 100 ms, ANC loop within the audio frame budget.

## 6. Ethernet and Vehicle Network Topology

```mermaid
flowchart LR
    subgraph VNET["Vehicle network"]
        GW["Central gateway / Ethernet switch"]
        ZCU["Zonal controllers"]
        TCU["Connectivity TCU"]
        ADAS["ADAS domain controller"]
        OBD["Diagnostic access via DoIP"]
    end
    subgraph CDC["ECU-IVI-CDC network"]
        SW["SoC Ethernet switch and virtual switch"]
        VSAFE["VM-SAFE - SOME/IP services and diagnostics"]
        VIVI["VM-IVI - apps and navigation data"]
        SI["Safety island - CAN FD monitor and gateway"]
        CAN["CAN FD transceiver"]
    end
    GW <-->|"1000BASE-T1 / TSN"| SW
    ZCU <-->|"100BASE-T1 / CAN FD"| GW
    TCU <-->|"1000BASE-T1"| SW
    ADAS <-->|"1000BASE-T1"| SW
    OBD <-->|"DoIP"| SW
    SW <--> VSAFE
    SW <--> VIVI
    SW <--> SI
    SI <--> CAN
    CAN <-->|"CAN FD"| GW
```

| Segment / link | Endpoints | Protocols and services | Examples | Notes |
|---|---|---|---|---|
| Vehicle Ethernet backbone | Central gateway, zonal controllers, TCU, ADAS, CDC | SOME/IP and SOME/IP-SD, DoIP, gPTP, VLAN separation | Vehicle state, GNSS/time, warnings, OTA/map packages, diagnostics | 1000BASE-T1 class link; TSN shaping optional; service access allow-listed |
| Internal virtual switch | `VM-SAFE`, `VM-AUDIO`, `VM-IVI`, safety island | SOME/IP over shared-memory or virtio network, gPTP | Cross-guest services, time base, diagnostics | Hypervisor controls which VM sees which virtual port; QM cannot reach safety-island CAN |
| CAN FD vehicle path | CDC safety island and gateway / body / powertrain | CAN FD frames with E2E protection | Speed, gear, door, power mode, warnings, charger status | Independent safety-island transceiver; ISO 11898-2:2016 ([ISO](https://www.iso.org/standard/67244.html)) |
| Diagnostic access | Gateway/OBD to CDC | UDS over DoIP (ISO 13400-2) and UDS over CAN (ISO 15765-2) | DIDs, DTCs, routines, coding, flashing where applicable | SecurityAccess/Authentication required; diagnostic routing via `VM-SAFE` ([ISO 14229-1](https://www.iso.org/standard/87962.html)) |
| Time synchronisation | gPTP grandmaster to all partitions and safety island | IEEE 802.1AS / AUTOSAR time sync | Event timestamps, sensor alignment | Time-base validity is published with state ([AUTOSAR time sync](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf)) |

Network security: VLANs and firewall rules separate infotainment traffic from vehicle-control services; SOME/IP service discovery is restricted to allow-listed services and instances; safety-relevant signals use E2E protection; diagnostic and update paths use authenticated sessions. Details are in the repository [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) page and the [middleware README](../../book/03-platform/middleware/README.md).

## 7. SWC Allocation and Interfaces

| SWC | Partition | Responsibility | Key requirements | Detailed page |
|---|---|---|---|---|
| `SWC-CDC-HMI` | `VM-SAFE` safety layer + `VM-IVI` UI | Cluster/center/HUD rendering, telltale arbitration and overlay, notifications, driver input, display power and dimming, chime requests, camera view coordination | `REQ-CDC-HMI-001`..`REQ-CDC-HMI-013` | [SWC-CDC-HMI.md](swcs/SWC-CDC-HMI.md) |
| `SWC-CDC-AUDIO` | `VM-AUDIO` + safety-island chime mirror | Audio focus, routing and mixing, amplifier and A2B control, safety chime service and fallback, AVAS source where allocated, ANC, phone/voice routing, microphone privacy | `REQ-CDC-AUDIO-001`..`REQ-CDC-AUDIO-013` | [SWC-CDC-AUDIO.md](swcs/SWC-CDC-AUDIO.md) |
| `SWC-CDC-NAV` | `VM-IVI` | GNSS/dead-reckoning positioning, map store and rendering, route guidance, EV charging planner integration, map updates, location privacy | `REQ-CDC-NAV-001`..`REQ-CDC-NAV-011` | [SWC-CDC-NAV.md](swcs/SWC-CDC-NAV.md) |
| `SWC-CDC-VSTATE` | `VM-SAFE` | Vehicle signal validation, state machine, speed/standstill plausibility, state publication, driving restrictions, power/shutdown coordination, OTA gating, diagnostics | `REQ-CDC-VSTATE-001`..`REQ-CDC-VSTATE-013` | [SWC-CDC-VSTATE.md](swcs/SWC-CDC-VSTATE.md) |

**Cross-SWC service interfaces**

| Service | Provider port | Consumer port(s) | Transport | Period / timeout *(illustrative)* | Criticality |
|---|---|---|---|---|---|
| `VehicleState` | `IF-CDC-VSTATE-003` | `IF-CDC-HMI-001`, AUDIO/NAV consumers | SOME/IP on virtual switch, plus shared-memory mirror for high-rate fields | 20 ms / stale after 200 ms | Safety-tagged fields ASIL B |
| `EnergyState` | `IF-CDC-VSTATE-012` | `IF-CDC-NAV-004` | SOME/IP | 100 ms / stale after 1 s | QM with validity flags |
| `ChimeRequest` / `AudioFeedback` | `IF-CDC-HMI-003` / `IF-CDC-AUDIO-012` | `IF-CDC-AUDIO-001` / `IF-CDC-HMI-011` | SOME/IP | Event / acknowledgement within 50 ms | Safety escalation ASIL B |
| `GuidanceOutput` | `IF-CDC-NAV-003` | `IF-CDC-HMI-007` | SOME/IP | Event and 1 Hz | QM, advisory |
| `MapSurface` | `IF-CDC-NAV-010` | HMI display compositor | Shared-memory surface / GPU buffer | Up to 30 fps | QM |
| `OtaReadiness` | `IF-CDC-VSTATE-004` | OTA manager / UCM | SOME/IP | Event, refresh 1 s | QM (regulatory gating) |
| `ShutdownCommand` | `IF-CDC-VSTATE-011` | `VM-SAFE`, `VM-AUDIO`, `VM-IVI` services | SOME/IP or hypervisor channel | Event / 2 s deadline | QM |
| `SafetyChimeTrigger` | `IF-CDC-AUDIO-002` (from safety island) | `SWC-CDC-AUDIO` and safety chime hardware | Discrete or virtual channel | Event / 100 ms deadline | ASIL B |
| `SafetyIslandStatus` | `IF-CDC-VSTATE-007` (input) | `SWC-CDC-VSTATE` | Internal virtual channel | 20 ms heartbeat | ASIL B |
| `TelltaleStatus` | `IF-CDC-HMI-002` (input) | `SWC-CDC-HMI` safety layer | Safety-island / signal service | 20 ms or event | ASIL B |
| `DisplayControl` | `IF-CDC-HMI-004` | Display pipeline and safety-island overlay controller | SOME/IP or control channel | Event and 100 ms | Mixed; camera/overlay confirmation by safety island |
| `RearCameraStatus` | `IF-CDC-HMI-006` (input) | `SWC-CDC-HMI` | Safety-island status service | Event and 20 ms | ASIL B |
| `AvasTrigger` / `AvasOutput` | `IF-CDC-AUDIO-008` (input) / `IF-CDC-AUDIO-014` | `SWC-CDC-AUDIO` -> AVAS output | SOME/IP / A2B/TDM | 20 ms / continuous | Regulatory where allocated |
| `AudioStreamOutput` / `AudioBusControl` | `IF-CDC-AUDIO-013` / `IF-CDC-AUDIO-004` | Amplifier and A2B nodes | TDM/A2B and I2C/A2B control | Continuous / 1 s supervision | QM + safety chime path |
| `MapPackage` / `OffboardLocation` | `IF-CDC-NAV-005` / `IF-CDC-NAV-012` | `SWC-CDC-NAV` <-> OTA manager / TCU | SOME/IP, HTTPS via TCU | Event | QM (security relevant) |

**Vehicle-facing interfaces**

| Interface | Provider port | Consumer / provider | Transport | Notes |
|---|---|---|---|---|
| `CanVehicleSignals` | `IF-CDC-VSTATE-001` | Gateway -> VSTATE | CAN FD via gateway, E2E | Speed, gear, door, power mode, charger flags, warnings |
| `EthernetVehicleSignals` | `IF-CDC-VSTATE-002` | Gateway/powertrain/BMS -> VSTATE | SOME/IP | Wheel speeds, acceleration, charging data, warning requests |
| `PowerModeRequest` | `IF-CDC-VSTATE-005` | Body power management -> VSTATE | SOME/IP or CAN via gateway | Wake/sleep handshake |
| `ChargingStatus` | `IF-CDC-VSTATE-006` | Powertrain/BMS -> VSTATE | SOME/IP | SOC, power, plug state; stale after 1 s |
| `GnssFix` | `IF-CDC-NAV-001` | TCU/GNSS -> NAV | SOME/IP or internal | Position, heading, accuracy, time |
| `VoiceCallAudio` | `IF-CDC-AUDIO-006` | TCU <-> AUDIO | Audio stream service or TDM | Phone and emergency call audio |
| `TimeSync` | `IF-CDC-VSTATE-009` | gPTP daemon -> VSTATE | SOME/IP / system service | Time-base validity |

Full port definitions and data types are in each SWC page.

## 8. Scheduling and Resource Budgets

All numbers in this section are **engineering assumptions (illustrative)** and must be replaced by measured WCET, scheduling analysis and memory budgeting on the chosen SoC, hypervisor and OS.

**Hypervisor time partition (example on an 8-core SoC class)**

| Partition | Assigned cores / share | Budget | Notes |
|---|---|---|---|
| Safety island | Separate lockstep cores or MCU | Fixed cyclic schedule, 1-10 ms tasks | Not scheduled by the application hypervisor |
| `VM-SAFE` | 2 cores reserved, 40 percent of one additional core | Reserved time slots; max latency per slot 1 ms | Hosts HMI safety layer and VSTATE; must meet all safety deadlines |
| `VM-AUDIO` | 1 core or DSP, 20 percent share | Real-time audio threads with fixed frame deadlines | Prioritised over QM UI for audio and chime deadlines |
| `VM-IVI` | 4 cores and GPU, best effort with guaranteed display slot | Minimum CPU share per frame; no guarantee of best-effort performance | Bursts are allowed only inside its budget |
| Hypervisor and platform | 1 core / housekeeping | Monitor, virtual device and scheduler overhead | Watchdog and health monitoring |

**Task summary (details in each SWC section 8)**

| Task | Period | WCET budget | Partition |
|---|---|---|---|
| VSTATE signal acquisition and validation | 10 ms | 2 ms | `VM-SAFE` |
| VSTATE state machine and plausibility | 20 ms | 3 ms | `VM-SAFE` |
| HMI telltale and overlay supervision | 20 ms | 2 ms | `VM-SAFE` |
| HMI restriction and input safety path | 20 ms or event | 2 ms | `VM-SAFE` |
| AUDIO focus arbitration and chime supervision | 10 ms or event | 2 ms | `VM-AUDIO` |
| AUDIO mixing / ANC / AVAS | Audio frame, 1-10 ms | Within frame budget | `VM-AUDIO` / DSP |
| NAV fusion and guidance publication | 20 ms / 1 Hz | 2 ms / 5 ms | `VM-IVI` |
| NAV map rendering submission | Up to 30 fps | 5 ms CPU per frame | `VM-IVI` GPU queue |
| QM apps and UI composition | 16.7 ms frame target | Best effort inside hypervisor budget | `VM-IVI` |

**Resource budget summary (illustrative)**

| Resource | Budget | Notes |
|---|---|---|
| `VM-SAFE` memory | 256-512 MB class | Includes OS, Adaptive AUTOSAR, HMI safety layer, VSTATE; no QM libraries |
| `VM-AUDIO` memory | 256-512 MB class | Audio buffers pre-allocated; no dynamic allocation in mixing path |
| `VM-IVI` memory | Remaining system memory, typically 8-24 GB class | Sized by infotainment OS and apps |
| Display | 1-4 output pipelines; cluster and center guaranteed, HUD and passenger optional | Safety overlay has reserved hardware layer |
| Audio | A2B/TDM channels for amplifier, microphones, ANC sensors, AVAS | At least 20 percent channel and bandwidth headroom |
| Storage | A/B slots for hypervisor, `VM-SAFE`, `VM-AUDIO`, `VM-IVI`, plus A/B map store | Update and map slots are separate |
| Safety timing | Telltale reaction <= 200 ms, safety chime <= 100 ms from trigger, camera view <= 2 s after reverse engagement | All illustrative; to be confirmed by FTTI analysis |

## 9. Boot Sequence

Boot starts in the safety island. The application SoC is released only after the safety island's self-test and root-of-trust verification pass, so the vehicle-facing safe defaults exist before any guest runs. This ordering is consistent with publicly described boot flows where a security CPU runs the first-stage loader before the application cores are released ([HPC software stack](../../book/03-platform/hpc/hpc-software-stack.md); [Renesas SDK overview](https://www.renesas.com/en/document/mas/sdk-sdk-overview-sdk-v4250), accessed 2026-12-25).

```mermaid
sequenceDiagram
    participant HSM as HSM and boot ROM
    participant SI as Safety island
    participant HYP as Hypervisor
    participant VS as VM-SAFE
    participant VA as VM-AUDIO
    participant VI as VM-IVI
    participant DISP as Displays and amplifier
    HSM->>SI: Verify and start safety-island firmware
    SI->>SI: Self-test RAM, ROM, clock, watchdog and supply
    SI->>DISP: Default telltales on and amplifier muted
    SI->>HSM: Request SoC release after self-test passes
    HSM->>HYP: Verify and start hypervisor image
    HYP->>VS: Verify and start safety guest
    VS->>VS: Start Adaptive services and VSTATE
    VS->>SI: Publish VehicleState Parked and heartbeat
    HYP->>VA: Verify and start audio guest
    VA->>DISP: Init A2B and amplifier, then unmute after clock stable
    HYP->>VI: Verify and start infotainment guest
    VI->>VI: Start Android Automotive or Linux HMI and NAV
    SI->>DISP: Complete lamp check and hand over to live telltales
    VS-->>SI: Heartbeat healthy, safety path active
    Note over SI,VI: If a guest fails verification or heartbeat, the safety island keeps telltales and chime path and records a DTC
```

**Boot targets *(illustrative)*:** safety-island self-test and default telltales within 500 ms; first cluster frame from `VM-SAFE` within 2 s; rear camera view available within 2 s of reverse engagement after boot; audio ready within 3 s; center-display home screen within 15 s of `VM-IVI` start; navigation map within 30 s of `VM-IVI` start. Boot fails visible: a failed guest is restarted or left out while safety functions continue; a failed safety-island self-test keeps the vehicle-facing safe outputs and prevents SoC release.

## 10. Shutdown and Suspend Sequence

Shutdown is initiated by `SWC-CDC-VSTATE` after a power-off request from the body power management. Guests get a bounded window to save state; the safety island removes SoC power when all guests acknowledged or the deadline expired.

```mermaid
sequenceDiagram
    participant BODY as Body power management
    participant VS as SWC-CDC-VSTATE
    participant GUEST as HMI, AUDIO and NAV guests
    participant SI as Safety island
    participant AMP as Amplifier and displays
    BODY->>VS: PowerModeRequest Sleep with deadline
    VS->>VS: Confirm Parked and no OTA or charging active
    VS->>GUEST: ShutdownCommand save state
    GUEST-->>VS: SaveStateAck or timeout
    VS->>AMP: Request display blank and amplifier mute
    VS->>SI: SleepReady with guest status
    SI->>GUEST: Stop guests in defined order
    SI->>SI: Power down SoC rails and keep wake domain
    Note over SI,BODY: Wake event later restarts at the boot sequence
```

Suspend is used for short stops to keep navigation and phone state: `VM-IVI` and `VM-AUDIO` suspend-to-RAM, `VM-SAFE` stays in a reduced state or suspends with the SoC, and the safety island remains active. During suspend the safety island keeps the CAN wake monitoring and the amplifier muted; displays are off. Wake resumes guests and restores navigation checkpoints (`REQ-CDC-NAV-009`).

## 11. Vehicle State Machine (VSTATE)

The state machine is owned by `SWC-CDC-VSTATE` in `VM-SAFE`; the safety island independently cross-checks speed, gear and standstill, and can force `Degraded`/`Fault` reactions by raising an alarm. Full requirements and scenarios are in [SWC-CDC-VSTATE.md](swcs/SWC-CDC-VSTATE.md).

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Parked: self-test passed and wake valid
    Init --> Fault: self-test failed or safety island alarm
    Parked --> Driving: gear D or R and brake released and speed above 5
    Driving --> Parked: standstill debounced and gear P and power off request
    Parked --> Charging: charger connected and charging active
    Charging --> Parked: charging ended or cable removed
    Parked --> OTA: update granted and standstill confirmed
    OTA --> Parked: update closed or aborted
    Parked --> Sleep: guests saved and sleep granted
    Sleep --> Init: wake event
    Driving --> Degraded: critical signal invalid or timeout
    Parked --> Degraded: critical signal invalid or timeout
    Charging --> Degraded: critical signal invalid or timeout
    OTA --> Degraded: critical signal invalid or timeout
    Degraded --> Parked: power cycle and signals valid
    Driving --> Fault: safety island alarm or plausibility fault
    Degraded --> Fault: safety island alarm or fault persists
    Fault --> Parked: fault cleared and power cycle
```

| Transition | Guard / trigger | Debounce or timeout *(illustrative)* | Safety-island role |
|---|---|---|---|
| `Init` -> `Parked` | Self-test passed, wake valid, signals valid, gear `P` | First valid publication within 500 ms | Provides independent self-test status and default telltales |
| `Init` -> `Fault` | Self-test failed or safety-island alarm | Immediate | Raises alarm; keeps safe outputs |
| `Parked` -> `Driving` | Gear `D`/`R`, brake released, speed above 5 km/h | Threshold debounced 100 ms; requires valid speed | Cross-checks gear and speed |
| `Driving` -> `Parked` | Standstill, gear `P`, parking brake, power-off request | Standstill debounced 500 ms | Confirms standstill |
| `Parked` -> `Charging` | Charger connected and charging active | Charging status valid; stale after 1 s | Independent charger flag where wired |
| `Parked` -> `OTA` | OTA request granted; standstill and park brake confirmed; power sufficient | Standstill confirmation 1 s; grant can be withdrawn immediately | Must confirm standstill; any change blocks OTA |
| `Parked` -> `Sleep` | Guests saved state or timeout; sleep granted | Save-state window 2 s | Powers down SoC after `SleepReady` |
| Any active state -> `Degraded` | Critical signal timeout, E2E failure, implausibility, cross-check disagreement | Signal timeout 200 ms; cross-check 20 ms heartbeat | Cross-check mismatch forces conservative restrictions |
| Any active state -> `Fault` | Safety-island alarm or persistent plausibility fault | Immediate on alarm | Keeps telltale/chime/camera paths, resets SoC if needed |
| `Fault` -> `Parked` | Fault cleared and power cycle or secured reset | Power-cycle debounce | Logs reset cause and alarm history |

**Derived restrictions:** `drivingRestrictions.videoLockout`, `settingsLockout` and `keyboardLockout` are asserted in `Driving`, in `Degraded` when speed is invalid, and fail active (treated as moving) whenever validity is lost. `Ign` and `Ready` power modes from the body domain are mapped into `Parked`/`Driving`; `Charging` and `OTA` only exist while stationary.

## 12. HMI-to-Audio Chime Sequence

This sequence covers the normal chime path through `SWC-CDC-AUDIO` and the safety-island fallback. The service path is used when all QM components are healthy; the safety path is triggered by the HMI (or safety island directly) when the QM path misses its deadline.

```mermaid
sequenceDiagram
    participant VS as SWC-CDC-VSTATE
    participant HMI as SWC-CDC-HMI safety layer
    participant AUD as SWC-CDC-AUDIO in VM-AUDIO
    participant AMP as Audio amplifier
    participant SI as Safety island
    participant DISP as Displays
    VS->>HMI: VehicleState with doorAjar true and driving true
    HMI->>HMI: Classify warning and select safety priority chime
    HMI->>DISP: Show warning notification in trusted overlay
    HMI->>AUD: ChimeRequest chimeId priority safety deadline 100 ms
    alt Audio service healthy
        AUD->>AUD: Arbitrate priority and duck media
        AUD-->>HMI: AudioAck accepted
        AUD->>AMP: Mix and route chime to speaker channels
        AMP-->>AUD: Playback status
        AUD-->>HMI: AudioAck played
        HMI->>AUD: ChimeRequest cancel when warning clears
    else No ack within 50 ms or audio heartbeat stale
        HMI->>SI: Escalate safety chime request
        SI->>AMP: Trigger dedicated safety chime within 100 ms
        SI-->>HMI: Safety chime active
        HMI->>HMI: Store DTC and report degraded audio state
    end
```

| Chime priority | Examples *(illustrative)* | Path | Pre-emption behaviour |
|---|---|---|---|
| Safety | Door ajar while driving, seatbelt/ADAS safety warning assigned to a chime | HMI request -> AUDIO; safety-island fallback on timeout | Interrupts all audio; never ducked |
| Emergency call | eCall-related prompt/signal tones where generated by the cockpit | AUDIO | Below safety chime, above all other audio |
| Warning | Low fuel/charge, service reminder, park distance warning tone | AUDIO | Ducks media and prompts |
| Info/navigation | Lane guidance prompt, route recalculation cue | AUDIO | Ducks media; queued behind warnings |
| Media/notification | App notification sounds, media | AUDIO | Paused or ducked by higher priorities |

The 50 ms acknowledgement timeout, 100 ms playback deadline, and all other numbers in the sequence are **illustrative** engineering assumptions to be replaced by the OEM FTTI analysis.

## 13. Cross-Cutting Mechanisms

| Concern | Architecture provision | References and links |
|---|---|---|
| Time synchronisation | gPTP (IEEE 802.1AS) time base distributed to all partitions; VSTATE and NAV mark timestamps with `timeBaseValid`; loss of sync does not change vehicle state | [AUTOSAR time sync](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf); [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) |
| Diagnostics | UDS over DoIP and CAN; diagnostic requests routed through `VM-SAFE`; safety-island diagnostics bridged with access control; DTCs/DIDs from all SWCs aggregated by the diagnostic manager | [UDS services](../../book/03-platform/diagnostics/uds-services.md); [ISO 14229-1](https://www.iso.org/standard/87962.html); [ISO 13400-2](https://www.iso.org/standard/13400-2) |
| Update | Signed packages, A/B slots for hypervisor and guests, UCM/V-UCM coordination, VSTATE gating, rollback and version reporting; map packages have a separate A/B store in NAV | [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089](https://www.iso.org/standard/77796.html); [AUTOSAR UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) |
| Security | Secure boot chain from HSM, verified guest images, hypervisor isolation, service allow-lists and authentication, E2E/MAC on safety-relevant signals, diagnostic SecurityAccess/Authentication, debug lockout, privacy controls for microphone and location | [ISO/SAE 21434](https://www.iso.org/standard/70918.html); [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [working concept](working-concept.md) |
| Safety | ASIL B safety scope, FFI analysis, FTTI-based fallbacks, watchdog and independent output paths, SOTIF analysis of warnings and guidance | [ISO 26262-6](https://www.iso.org/standard/68388.html); [ISO 26262-9](https://www.iso.org/standard/68391.html); [ISO 21448](https://www.iso.org/standard/77490.html) |

## 14. Related Pages and Open Architecture Decisions

- [ECU README](README.md) - role, variants, interfaces, safety/security summary.
- [Working concept](working-concept.md) - startup/driving/parking/OTA concepts, power budget, diagnostics and degradation.
- [Requirements trace](requirements-trace.md) - full requirement-to-scenario-to-test traceability.
- SWC pages: [HMI](swcs/SWC-CDC-HMI.md), [AUDIO](swcs/SWC-CDC-AUDIO.md), [NAV](swcs/SWC-CDC-NAV.md), [VSTATE](swcs/SWC-CDC-VSTATE.md).

Open architecture decisions:

1. **Hypervisor and safety guest product selection** - QNX Hypervisor for Safety + QNX OS for Safety versus COQOS or another Type 1 hypervisor, and Linux versus QNX for `VM-SAFE` and `VM-AUDIO`.
2. **Where does `VM-SAFE` run the HMI cluster renderer?** A GPU virtual function assigned to `VM-SAFE` versus a separate cluster renderer in the safety island or display ECU.
3. **Safety-island overlay hardware ownership** - display-unit overlay versus SoC display controller hardware layer; affects FFI evidence and display-link design.
4. **Camera path** - direct camera-to-safety-island-to-display bypass versus a second camera path through the display ECU; affects response time and cost.
5. **Audio safety chime hardware path** - dedicated amplifier input/TDM slot versus a separate chime generator in the amplifier/DSP; affects FTTI and diagnostic coverage.
6. **Ethernet switch location** - integrated SoC switch versus external automotive switch; affects TSN/gPTP and wake behavior.
7. **Diagnostic edge** - DoIP edge on CDC versus central gateway; affects access control and remote diagnostics design.
8. **AVAS allocation** - cockpit-generated AVAS versus a dedicated external AVAS controller.

Any of these decisions changes the FFI argument, the FTTI budget and the safety case; they must be recorded as ADRs before detailed design.

**Reality cross-check**

| Claim | Reality / source | Notes |
|---|---|---|
| A single SoC can host QM and safety guests under a Type 1 hypervisor with a safety island and AUTOSAR Classic safety functions | [Qualcomm onQ](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality); [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) | Vendor claims; accessed 2026-12-25. |
| Production multi-display cockpits use hypervisors with mixed QM and safety guests | [Arm/OpenSynergy case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf); [Audi E3 1.2](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954) | Vendor/OEM sources; accessed 2026-12-25. |
| Safety-relevant display content needs a separated, trusted rendering path | [Android Automotive Display Safety](https://source.android.com/docs/automotive/sdv/display-safety); [Android Automotive DriverUI](https://source.android.com/docs/automotive/sdv/display-safety/driverui) | Google platform documentation on high-availability rendering; accessed 2026-12-25. |
| Automobile audio buses and display serializers have established automotive variants | [ADI A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html); [ADI GMSL](https://www.analog.com/en/solutions/gigabit-mulitimedia-serial-link.html) | Vendor technology pages; accessed 2026-12-25. |
| Telltales, camera display and updates are regulated | [UN R121](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf); [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect); [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility); [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | Normative; accessed 2026-12-25. |

**Numbered references**

1. [Qualcomm onQ - Snapdragon Ride Flex SoC](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
2. [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
3. [Arm/OpenSynergy FuSa case study](https://armkeil.blob.core.windows.net/developer/Files/pdf/case-study/opensynergy-fusa-case-study.pdf) (accessed 2026-12-25)
4. [Audi E3 1.2 electronic architecture](https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954) (accessed 2026-12-25)
5. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
6. [AUTOSAR AP software architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) (accessed 2026-12-25)
7. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
8. [AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) (accessed 2026-12-25)
9. [AUTOSAR time synchronisation over Ethernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) (accessed 2026-12-25)
10. [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
11. [UN R121 Rev.2 Amend.5](https://unece.org/sites/default/files/2023-01/R121r2a5e.pdf), [UN R48](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-48-uniform-provisions-approval-vehicles), [UN R46](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-46-uniform-provisions-approval-devices-indirect), [UN R158](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-158-reversing-visibility), [49 CFR 571.111](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111) (accessed 2026-12-25)
12. [UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UN R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25)
13. [Analog Devices A2B](https://www.analog.com/en/solutions/a2b-automotive-audio-bus.html), [Analog Devices GMSL](https://www.analog.com/en/solutions/gigabit-mulitimedia-serial-link.html) (accessed 2026-12-25)
14. [Android Automotive Display Safety](https://source.android.com/docs/automotive/sdv/display-safety), [DriverUI](https://source.android.com/docs/automotive/sdv/display-safety/driverui) (accessed 2026-12-25)
15. [ISO 11898-2:2016](https://www.iso.org/standard/67244.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
