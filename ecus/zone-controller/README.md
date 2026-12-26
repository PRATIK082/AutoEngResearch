# ECU-ZONE-ZCU: Zonal Controller (Zone Control Unit)

**ECU ID:** ECU-ZONE-ZCU  
**Domain:** Body / Zone (illustrative)  
**Folder:** `ecus/zone-controller/`  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Role and Scope

ECU-ZONE-ZCU is an illustrative **zonal controller**: a vehicle-rim ECU that consolidates body and comfort power distribution, local hardwired/LIN I/O, CAN FD/LIN/Ethernet gateway functions and zone software update coordination in one physical zone (front-left, front-right, rear, etc.). It sits between the local loads, sensors and legacy buses and the central compute / Ethernet backbone: power switching is local, while body function logic may run either in the zone controller (virtualized or co-located BCM functions) or in a central HPC, depending on the OEM allocation. Bosch describes this target as a vehicle-centralized, zone-oriented E/E architecture in which zone ECUs connect embedded ECUs, sensors and actuators to a few powerful vehicle computers, and McKinsey classifies body, powertrain and chassis as the most suitable domains for zonal controllers ([Bosch - E/E architecture](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/), accessed 2026-12-25; [McKinsey - zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute), accessed 2026-12-25). See [domain vs zonal](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md) for the architecture comparison and [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) for routing and topology context.

**In scope**

- **Zonal power distribution** ([SWC-ZC-POWER](swcs/SWC-ZC-POWER.md)): smart eFuse / load-switch control, current, voltage and temperature monitoring, zone power modes (sleep/wake), load shedding, battery monitoring, zone power budget and ASIL decomposition of safety-relevant feeder protection.
- **Body I/O abstraction** ([SWC-ZC-IO](swcs/SWC-ZC-IO.md)): hardwired digital/analog inputs, PWM outputs, LIN master for body sub-networks, sensor acquisition, debounce and I/O diagnostics, mapped to lighting, door, seat, wiper and HVAC functions.
- **Gateway and connectivity** ([SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md)): CAN FD/LIN/Ethernet routing, SOME/IP service proxy, signal routing, E2E translation, time synchronization (gPTP / IEEE 802.1AS, illustrative), diagnostic routing (DoIP/UDS to CAN FD and LIN), network management and traffic policing.
- **Software update coordination** ([SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md)): A/B banks, AUTOSAR UCM, update campaigns, signature verification via HSM, rollback, power-fail-safe flashing and coordination with the OEM backend and central OTA master.
- **Mixed-criticality platform**: Classic AUTOSAR body/QM partition, Adaptive AUTOSAR partition, security partition and HSM/SHE, as described in [architecture.md](architecture.md).

**Out of scope**

- Vehicle-level power-mode arbitration and energy management strategy (VCU, BCM or central HPC, depending on OEM; the zone controller consumes the power-mode request).
- Battery management system (BMS), charging control and high-voltage power distribution.
- ADAS perception, infotainment/HMI rendering and other compute-heavy functions that remain in central or domain computers.
- Global body function strategy (for example automatic-light decision rules or seat memory policy) where the OEM allocates it to a central HPC or BCM; the zone controller then executes or forwards the requests according to the variant configuration.

**Related handbook pages**

- [Body domain overview](../../book/02-domains/body/README.md), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md), [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md).
- [Power modes, terminals and sleep/wake](../../book/01-vehicle-ee-architecture/power-modes.md); [domain vs zonal](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md); [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md); [central HPC](../../book/01-vehicle-ee-architecture/central-hpc.md).
- [Classic/Adaptive coexistence in zonal architectures](../../book/03-platform/middleware/coexistence-in-zonal.md); [service-oriented communication](../../book/03-platform/middleware/service-oriented-communication.md); [OS and hypervisor landscape](../../book/03-platform/os-and-hypervisor/README.md); [hypervisors and mixed-criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md).
- [Diagnostics platform](../../book/03-platform/diagnostics/README.md); [UDS services and transports](../../book/03-platform/diagnostics/uds-services.md).
- [OTA software update platform](../../book/03-platform/ota/README.md).

**Page map**

| Page | Content |
|---|---|
| [architecture.md](architecture.md) | Hardware/software block diagram, hypervisor and mixed-criticality partition allocation, SWC interfaces, timing and freedom-from-interference notes, startup/shutdown sequences |
| [working-concept.md](working-concept.md) | Power distribution concept, power budget, pin/interface allocation, wake/startup timing, diagnostics concept, degradation and limp-home |
| [requirements-trace.md](requirements-trace.md) | SWC requirement -> body requirement -> scenario -> test traceability and coverage gaps |
| [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) | Zonal power distribution, eFuse control, power modes, load shedding, battery monitoring, ASIL decomposition |
| [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) | CAN FD/LIN/Ethernet gateway, SOME/IP proxy, E2E translation, time sync, diagnostic routing, network management |
| [SWC-ZC-IO](swcs/SWC-ZC-IO.md) | Zonal body I/O abstraction, PWM/ADC, LIN master, debounce, I/O diagnostics |
| [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md) | OTA/update coordinator, A/B banks, UCM, signature verification, rollback, power-fail-safe flashing |

## 2. Variants and Hardware Baseline

| Variant | Microcontroller / SoC | Memory (illustrative) | Safety (illustrative) | Typical Use |
|---|---|---|---|---|
| ZCU-L (lean zone controller) | Lockstep real-time safety MCU (Infineon AURIX TC4x class) | 8 MB Flash, 1 MB RAM | ASIL B body functions, ASIL D capable safety island | Body zone: I/O, eFuse switching, CAN FD/LIN gateway; no Adaptive partition |
| ZCU-H (hypervisor zone controller) | Safety MCU / safety island plus multi-core application SoC with Type 1 hypervisor | 32 MB Flash, 8 MB RAM on safety MCU; 16-32 GB flash, 4-8 GB RAM on SoC (illustrative) | ASIL B/D mixed-criticality with FFI (ISO 26262-6/-9) | Consolidates body I/O, power, gateway, OTA coordinator and Adaptive services on one ECU |
| ZCU-P (power-optimised zone controller) | Lockstep MCU plus external smart eFuse / high-side switch array | 4-8 MB Flash, 512 KB-1 MB RAM | ASIL B | High channel-count power distribution with minimal gateway/SOME/IP scope |

The MCU/SoC classes, memory sizes and ASIL range are **engineering assumptions (illustrative)**; they depend on the number of eFuse channels, LIN clusters and whether an Adaptive partition is required. Public device-class examples include the Infineon AURIX TC4x real-time safety MCU family ([Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x), accessed 2026-12-25), hypervisors such as QNX Hypervisor for Safety ([QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety), accessed 2026-12-25), OpenSynergy COQOS ([OpenSynergy COQOS](https://opensynergy.com/coqos-virtual-platform), accessed 2026-12-25) and Green Hills INTEGRITY Multivisor ([Green Hills INTEGRITY virtualization](https://www.ghs.com/products/rtos/integrity_virtualization.html), accessed 2026-12-25). Bosch and Infineon/Continental describe zone controllers combining power distribution, I/O and gateway functions ([Infineon/Continental zone control press release](https://www.infineon.com/press-release/2023/infatv202303-080), accessed 2026-12-25; [Aptiv zone controller whitepaper](https://www.aptiv.com/docs/default-source/white-papers/2026_aptiv_whitepaper_zonecontroller.pdf), accessed 2026-12-25). BMW's Neue Klasse press material describes four zone controllers with **Smart eFuses** and a claimed 30 percent harness weight reduction versus the previous generation (vendor claim, [BMW press release, German](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf), accessed 2026-12-25).

**Power supply and wake sources**

- **KL30 (permanent battery supply):** feeds the eFuse / power-stage array, the standby rail of the SBC/PMIC and the wake-capable transceivers, so hazard, alarm, welcome and keep-alive functions can operate with ignition off. Supply behaviour follows the body requirements `REQ-BODY-SYS-006` to `REQ-BODY-SYS-009`: nominal 12 V, 9-16 V operating range (ISO 16750-2:2023 code C, as recorded in [REQ-BODY-SYS-006](../../book/02-domains/body/04-requirements/requirements-catalogue.md)), defined reset at voltage drop, cold-crank behaviour and load-dump/reverse-polarity immunity ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), accessed 2026-12-25).
- **KL15 / logical ignition:** run enable, used directly or derived from the vehicle power mode received over the network (`REQ-BODY-SYS-001`).
- **Wake sources (illustrative):** CAN FD wake-up frame / partial networking ([AUTOSAR CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf), accessed 2026-12-25), LIN wake-up, Ethernet wake event, local hardwired wake inputs (door/latch switch, hazard switch), RTC/scheduled wake (remote preconditioning) and charger/plug-in wake.
- **Transceivers:** CAN FD transceivers (ISO 11898-2 physical layer, [ISO 11898-2:2016](https://www.iso.org/standard/67244.html), accessed 2026-12-25), LIN transceivers (ISO 17987 / LIN 2.x, [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25), and automotive Ethernet PHYs (100BASE-T1 / 1000BASE-T1) for the backbone ([gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md)).
- **Low-power modes:** RUN, STANDBY (wake-capable; eFuse groups off except configured keep-alive channels), SLEEP (lowest current; wake on CAN/LIN/Ethernet/local input), CRANK (transient; comfort loads shed) and a service/UPDATE mode. Details and budgets are in [working-concept.md](working-concept.md).

## 3. Inputs, Outputs, and Network Interfaces

| Interface | Type | Signals / Services | Counterpart | Notes |
|---|---|---|---|---|
| CAN FD zone/body bus | Bus (ISO 11898-2) | Body function requests and status (lighting, door, seat, wiper, HVAC), power-mode requests, E2E-protected safety signals, UDS over ISO-TP | Other body ECUs, BCM, central HPC via gateway | 2-4 channels (illustrative); cycle 10-20 ms, timeout 100-300 ms (illustrative); partial networking where configured |
| LIN body sub-networks | Sub-bus (ISO 17987 / LIN 2.x) | Rain/light sensor, seat switch panel, mirror, HVAC panel, ambient lighting, smart sensors | LIN slaves in the zone | 2-6 LIN master channels (illustrative); schedule 10-50 ms (illustrative); diagnostics via master or UDSonLIN ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html), accessed 2026-12-25) |
| Automotive Ethernet backbone | Point-to-point / switch (100BASE-T1, 1000BASE-T1 illustrative) | SOME/IP services, DoIP diagnostic traffic, gPTP time sync, update campaigns, network management | Central HPC, other zone controllers, OTA master | IPv4/IPv6; SOME/IP per AUTOSAR FO PRS SOME/IP Protocol R25-11; DoIP per [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-25 |
| Smart eFuse / high-side switch array | SPI control plus analog sense / fault flags | Channel enable, PWM, current limit, current/voltage/temperature feedback, fault flags | Zone loads: lamps, wiper motor, washer pump, seat heaters, HVAC blower, accessory outlets | 8-24 channels, up to tens of amps per channel (illustrative); protection trips independently of software |
| Hardwired digital inputs | GPIO / DIN with wetting current | Door and latch switches, hazard switch, seat switches (where hardwired), wake inputs | Local switches and sensors | Sampled every 10 ms and debounced (illustrative) |
| Analog inputs | ADC | NTC temperatures, potentiometer positions, KL30/KL15 voltage sense | Local sensors, voltage dividers | Filtered; range and plausibility checked |
| PWM outputs | Timer / PWM driver | Motor and blower speed commands, dimming where not handled by a local smart driver | Motor drivers, valves, local power stages | Ramping and current feedback supervision |
| Debug / production | Secured JTAG/SWD, secured UART log | Programming, calibration, end-of-line trace | Production tester | Debug access locked in series life per the security concept |

## 4. Software Architecture Overview

- **Runtime:** Classic AUTOSAR for body/QM functions and the safety protection path (AUTOSAR Classic Platform, [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25), plus Adaptive AUTOSAR for service-oriented gateway and update management (AUTOSAR Adaptive Platform, [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform), accessed 2026-12-25), on a Type 1 hypervisor (ZCU-H) or as a dual-domain safety-MCU + application-SoC split (ZCU-L / ZCU-P have no Adaptive partition). Background: [Classic/Adaptive coexistence in zonal architectures](../../book/03-platform/middleware/coexistence-in-zonal.md) and [hypervisors and mixed-criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md).
- **Application SWCs:**
  - [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) - zonal power distribution, eFuse/load-switch control, monitoring, zone power modes, load shedding, battery monitoring, power budget, ASIL decomposition.
  - [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) - CAN FD/LIN/Ethernet gateway, SOME/IP service proxy, signal routing, E2E translation, time sync, diagnostic routing, network management.
  - [SWC-ZC-IO](swcs/SWC-ZC-IO.md) - zonal body I/O abstraction, hardwired inputs/outputs, PWM/ADC, LIN master, sensor acquisition, debounce, I/O diagnostics.
  - [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md) - OTA update coordinator, A/B banks, UCM, campaigns, signature verification, rollback, power-fail-safe flashing.
- **Basic software and platform services:** Classic AUTOSAR RTE, Com, CanIf/CanTp/CanSM, LinIf/LinSM/LinTp, EthIf/EthTSyn, Dcm, Dem, FiM, NvM, WdgM, EcuM, BswM, IoHwAb, Adc, Pwm, Dio, Spi, Gpt, OS; Adaptive AUTOSAR ara::com, Update and Configuration Management (UCM), State Management, Diagnostics, Execution Management, platform health management; HSM firmware and crypto driver; bootloader with A/B flash support.
- **Scheduling (summary):** 10 ms fast I/O and power-monitoring tasks, 20 ms signal routing and eFuse control tasks, 20-50 ms LIN schedule handling, 100 ms power-mode/NM/battery tasks, event-driven diagnostic and update handling; the safety protection element runs in a dedicated time window on the safety partition. The full allocation is in [architecture.md](architecture.md#6-timing-scheduling-and-freedom-from-interference).

```mermaid
flowchart LR
    subgraph ZONE["Vehicle zone loads and sensors"]
        LOADS["Body loads: lamps, wiper, washer, seat, HVAC blower"]
        SENS["Switches and sensors: door, latch, seat, ambient"]
        LIN["LIN body sub-network slaves"]
        CAN["CAN FD body bus nodes"]
    end
    subgraph ZCU["ECU-ZONE-ZCU"]
        EF["Smart eFuse and load switch array"]
        IO["SWC-ZC-IO"]
        POWER["SWC-ZC-POWER"]
        GW["SWC-ZC-GATEWAY"]
        UPD["SWC-ZC-UPDATE"]
    end
    subgraph CORE["Central compute and other zones"]
        HPC["Central HPC and OTA master"]
        OTH["Other zone controllers"]
    end
    LOADS --- EF
    SENS --> IO
    LIN <--> IO
    CAN <--> GW
    EF <--> POWER
    POWER --> IO
    IO <--> GW
    GW <-->|"Automotive Ethernet"| HPC
    GW <-->|"Automotive Ethernet"| OTH
    UPD <-->|"Ethernet update path"| HPC
```

## 5. Power Modes, Startup, and Shutdown

Power-mode names follow the industry-common model in [power modes](../../book/01-vehicle-ee-architecture/power-modes.md) (OFF, STANDBY/SLEEP, ACC, RUN/READY, CRANK, service/update); the exact OEM state machine varies.

| Phase | Behaviour | Illustrative timing target |
|---|---|---|
| Wake | A valid wake event wakes the SBC/PMIC and the safety MCU; the wake source is validated and debounced (20 ms illustrative); the Classic partition boots first, the Adaptive partition follows | Zone ready to accept network commands within 100 ms (`REQ-BODY-SYS-003`); Adaptive services within 2 s (illustrative) |
| Run | `SWC-ZC-POWER` enables eFuse groups in sequence with soft-start; `SWC-ZC-IO` drives local loads; `SWC-ZC-GATEWAY` routes traffic; `SWC-ZC-UPDATE` remains idle | Power-mode transition applied within 200 ms (`REQ-BODY-SYS-001`) |
| Sleep preparation | On OFF and no wake source, loads are shed in reverse priority order, motors are parked and states stored in NvM, NM stops routing, update veto is checked | Sleep entry within 1 s after 5 s of NM no-communication (both illustrative, `REQ-BODY-SYS-002`) |
| Sleep | Only wake-capable blocks and configured keep-alive channels remain powered; eFuse groups off | Zone controller within its allocated quiescent-current budget (baseline `REQ-BODY-SYS-005`: 100 uA per ECU illustrative; ZCU allocation to be confirmed) |
| Shutdown | EcuM stops partitions in reverse order (Adaptive, Classic QM, safety partition after safe state), SBC removes rails | Complete before supply removal (illustrative 200 ms) |

The zone power-mode state machine, wake path and shutdown sequence are detailed in [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md#3-internal-behaviour-and-state-machine), [architecture.md](architecture.md#7-startup-and-shutdown-sequences) and [working-concept.md](working-concept.md#5-startup-shutdown-and-wake-timing-budget).

## 6. Safety and Security

**Safety (illustrative baseline, to be confirmed by HARA per ISO 26262-3)**

- **ASIL context:** body functions are mostly QM to ASIL B; anti-pinch window control and some lighting functions are treated as ASIL B illustrative, and safety-relevant zone feeders (lighting, wiper, safety ECU supply) can carry ASIL B to ASIL D depending on what is attached ([body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), `REQ-BODY-SYS-024` to `REQ-BODY-SYS-027`). The ZCU is therefore a mixed-criticality ECU: an ASIL B/D safety protection element shares the device with QM body software.
- **Safe state:** faulted eFuse channel off and latched; safety-relevant feeders kept available through the redundant channel or limp-home path where one exists; all local outputs in a defined off state; no unintended actuation on reset, undervoltage or wake; driver notified via lamp-out/telltale requests (`REQ-BODY-SYS-027`, `REQ-BODY-SYS-028`).
- **Watchdog, lockstep and monitoring:** lockstep safety cores, clock and voltage monitors, RAM/Flash BIST at startup, AUTOSAR WdgM with an external window watchdog in the SBC/PMIC ([AUTOSAR WdgM](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf), accessed 2026-12-25), and independent hardware current limit in the eFuse array as the second ASIL-decomposition element.
- **Freedom from interference:** QM body software must not be able to violate a safety requirement of the protection element; isolation is via hypervisor memory partitioning (stage-2 MMU/SMMU), AUTOSAR OS memory protection (MPU), static time windows, and E2E-protected communication (`REQ-BODY-SYS-026`; ISO 26262-6:2018 and ISO 26262-9:2018, [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).
- **Fault reaction times (illustrative):** hardware eFuse trip in well under 1 ms, software confirmation and DTC within 20 ms, zone power-mode transition within 200 ms, safe output shutdown within 100 ms. These are engineering assumptions to be replaced by the OEM safety and timing requirements.

**Security (ISO/SAE 21434 and UNECE R155 context)**

- **Secure boot and HSM/SHE:** a hardware root of trust in the HSM/SHE verifies the bootloader, hypervisor, Classic/Adaptive partitions and safety element before execution; anti-rollback counters protect against downgrade; keys and security counters stay inside the HSM (`REQ-BODY-SYS-018`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-25; [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25; [EVITA HSM](https://evita-project.org/Publications/WG11.pdf), accessed 2026-12-25).
- **Secure diagnostics and access control:** UDS SecurityAccess (0x27) and Authentication (0x29) gate writes, actuator tests and routines; diagnostics routed through the gateway are filtered by address; debug access is locked in series life (`REQ-BODY-SYS-014`, [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-25).
- **Network hardening:** firewall and rate limiting between Ethernet, DoIP, CAN FD and LIN; malformed and unauthorized traffic is dropped and logged to the security partition; E2E protects safety signals; secure on-board communication (SecOC) is applied where configured (`REQ-BODY-SYS-017`, `REQ-BODY-SYS-021`).
- **Update security:** signed packages, authenticated update channel, A/B banks, rollback and audit log (`REQ-BODY-SYS-030`; UNECE R156 and ISO 24089:2023, [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25; [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 7. Diagnostics and Update

- **UDS services (ISO 14229-1):** DiagnosticSessionControl (0x10), ECUReset (0x11), ClearDiagnosticInformation (0x14), ReadDTCInformation (0x19), ReadDataByIdentifier (0x22), SecurityAccess (0x27), CommunicationControl (0x28), Authentication (0x29), WriteDataByIdentifier (0x2E), InputOutputControlByIdentifier (0x2F), RoutineControl (0x31), RequestDownload/TransferData/RequestTransferExit (0x34-0x37), TesterPresent (0x3E) and ControlDTCSetting (0x85); service semantics in [UDS services and transports](../../book/03-platform/diagnostics/uds-services.md) and the [diagnostics platform](../../book/03-platform/diagnostics/README.md).
- **Transports:** DoIP at the ZCU Ethernet edge ([ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-25), ISO-TP over CAN FD ([ISO 15765-2:2024](https://www.iso.org/standard/84211.html), accessed 2026-12-25) and UDSonLIN to LIN slaves ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html), accessed 2026-12-25). The gateway routes tester requests and enforces address/session rules; timing follows `REQ-BODY-SYS-015`.
- **DTC classes (symbolic, project-defined names; numeric DTCs from the OEM diagnostic specification):** eFuse overcurrent/open-load/overtemperature, I/O open/short/stuck, LIN frame timeout, CAN bus-off, network-management timeout, battery undervoltage, update verification/activation/rollback failure, security event, configuration CRC error. Dem stores snapshot/extended data, aging and healing per `REQ-BODY-SYS-013`.
- **Actuator tests and routines (0x2F/0x31):** only after successful 0x27/0x29 authentication, at standstill (speed below 5 km/h illustrative), time-limited (30 s illustrative), logged (`REQ-BODY-SYS-014`).
- **Flash and OTA update path:** A/B banks with a swap marker, AUTOSAR UCM (Adaptive) and a Classic flash bootloader, signature verification in the HSM, trial boot with automatic rollback, power-fail-safe writes to the inactive bank only, and campaign reporting to the central OTA master/backend (`REQ-BODY-SYS-030`). Details in [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md); platform context in the [OTA software update platform](../../book/03-platform/ota/README.md) and [HPC software stack - update and configuration management](../../book/03-platform/hpc/hpc-software-stack.md).
- **Subordinate ECUs:** the ZCU distributes update data to LIN/CAN FD sub-ECUs through the gateway and tracks per-target results (`REQ-ZC-UPDATE-008`).

## 8. SWC Inventory and Traceability

| SWC | Responsibility | Key Requirements | Linked Body Requirements |
|---|---|---|---|
| [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) | Zonal eFuse/load-switch control, current/voltage/temperature monitoring, zone power modes, load shedding, battery monitoring, power budget, ASIL decomposition | REQ-ZC-POWER-001 to REQ-ZC-POWER-009 | `REQ-BODY-SYS-001`, `-002`, `-003`, `-005`, `-006`, `-007`, `-008`, `-009`, `-011`, `-012`, `-013`, `-014`, `-026`, `-027` |
| [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) | CAN FD/LIN/Ethernet routing, SOME/IP service proxy, signal routing, E2E translation, time sync, diagnostic routing, network management, traffic policing | REQ-ZC-GATEWAY-001 to REQ-ZC-GATEWAY-009 | `REQ-BODY-SYS-002`, `-004`, `-012`, `-014`, `-015`, `-016`, `-017`, `-020`, `-021`, `-022`, `-023`, `-029` |
| [SWC-ZC-IO](swcs/SWC-ZC-IO.md) | Body I/O abstraction, hardwired inputs/outputs, PWM/ADC, LIN master, sensor acquisition, debounce, I/O diagnostics, body function mapping | REQ-ZC-IO-001 to REQ-ZC-IO-009 | `REQ-BODY-SYS-002`, `-003`, `-007`, `-013`, `-014`, `-020`, `-021`, `-023`, `-027`; `REQ-BODY-EXT-011`, `REQ-BODY-WIN-001`, `REQ-BODY-SEAT-001`, `REQ-BODY-WIP-004`, `REQ-BODY-DOOR-014` |
| [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md) | OTA update coordinator, A/B banks, UCM, campaign handling, signature verification, rollback, power-fail-safe flashing, sub-ECU update orchestration | REQ-ZC-UPDATE-001 to REQ-ZC-UPDATE-009 | `REQ-BODY-SYS-001`, `-016`, `-018`, `-030` |

Full row-level traceability (requirement -> body requirement -> scenario -> test) is in [requirements-trace.md](requirements-trace.md).

## 9. Open Questions

- **Body function split:** which body functions run in the zone controller (co-located/virtualized BCM functions) versus the central HPC, and how this changes per OEM and model year. The behaviour must be equivalent for either allocation (`REQ-ZC-IO-006`).
- **Safety concept:** which zone feeders and attached loads carry ASIL D and therefore require the ASIL B(D)+B(D) decomposition with an independent hardware protection path; whether one SoC with hypervisor or a dual-domain safety-MCU + application-SoC split is used.
- **Quiescent current:** the `REQ-BODY-SYS-005` baseline of 100 uA per ECU (illustrative) is tight for a zone controller with Ethernet wake and keep-alive eFuse channels; a dedicated OEM allocation and measured budget are needed.
- **Time synchronization:** location of the gPTP grandmaster and the required accuracy for logging, diagnostics and time-sensitive Ethernet traffic.
- **Update ownership:** division of responsibility between central OTA master, zone update coordinator and OEM backend; how LIN slaves without a flash bootloader are updated (master-mediated flashing or replacement).
- **HSM/SHE choice and key provisioning lifecycle**, including who owns campaign signing keys and anti-rollback counters.
- **Thermal and connector constraints:** eFuse array heat dissipation, pin count and connector sealing for the chosen zone location.
- **Supplier mapping** (Tier-1 zone controller products and semiconductor choices) is not yet sourced and is not claimed here.

## 10. References and Reality Cross-Check

### Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Zone controllers consolidate body loads and legacy buses and connect them to an Ethernet backbone | [Bosch - E/E architecture](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/); [McKinsey - zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute); [Infineon/Continental zone control press release](https://www.infineon.com/press-release/2023/infatv202303-080) | accessed 2026-12-25; Bosch/McKinsey are industry/analyst sources, Infineon/Continental is a vendor claim |
| Body, powertrain and chassis are the strongest candidates for zonal consolidation; ADAS and infotainment need central or dedicated compute | [McKinsey - zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | accessed 2026-12-25; analyst view, not a normative requirement |
| Four zone controllers with Smart eFuses; 600 m less cable and 30 percent less harness weight versus the previous BMW generation | [BMW press release (PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; vendor claim, relative to prior generation, not independently measured |
| Zone controllers limit scaling by pin count and heat dissipation; budget vehicles may not amortize extra zone ECUs | [Bosch zonal E/E whitepaper (PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | accessed 2026-12-25; vendor whitepaper |
| Mixed-criticality consolidation requires freedom from interference (memory, timing, information exchange) and hypervisor/MPU/MMU isolation | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [hypervisors and mixed-criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md); [ISO 26262 Academy - FFI](https://iso26262.academy/features/concepts/freedom-from-interference) | accessed 2026-12-25; normative standard plus explanatory sources |
| Safety-related functions can be decomposed into independent elements (ASIL decomposition) | [ISO 26262 package](https://www.iso.org/publication/PUB200262.html) (ISO 26262-9:2018 clause 5, as cited by `REQ-BODY-SYS-025`) | accessed 2026-12-25; the specific B(D)+B(D) allocation on the ZCU is an engineering assumption pending HARA/DFA |
| A/B banks, UCM and signed packages support power-fail-safe updates with rollback | [AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [AUTOSAR CP FOTA explanation R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | accessed 2026-12-25; normative standards and AUTOSAR specifications |
| Cybersecurity lifecycle obligations apply to the zone controller (TARA, secure boot, secure diagnostics, incident response) | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) | accessed 2026-12-25; normative |
| Zonal gateways use SOME/IP, gPTP (IEEE 802.1AS) and DoIP for Ethernet backbone communication | [AUTOSAR SOME/IP PRS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf); [IEEE 802.1AS-2020](https://standards.ieee.org/ieee/802.1AS/7134/); [ISO 13400-2:2025](https://www.iso.org/standard/13400-2); [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md) | accessed 2026-12-25 |
| Infineon AURIX TC4x and Type 1 hypervisors (QNX, COQOS, INTEGRITY) are public device-class examples for mixed-criticality zone controllers | [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x); [QNX Hypervisor](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [OpenSynergy COQOS](https://opensynergy.com/coqos-virtual-platform); [Green Hills INTEGRITY](https://www.ghs.com/products/rtos/integrity_virtualization.html) | accessed 2026-12-25; vendor product information, not a selection decision |
| Values such as memory size, channel counts, task periods, eFuse trip times, 100 ms wake and 200 ms power-mode transition are illustrative | Body requirements catalogue (`REQ-BODY-SYS-001`, `-003`, `-005`) and engineering assumptions in this page | Not measured production values; replace with OEM requirements and vendor datasheets |

### References

1. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-25.
2. [Bosch - The next step in E/E architectures (whitepaper PDF)](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) - accessed 2026-12-25.
3. [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) - accessed 2026-12-25.
4. [Infineon - Continental and Infineon zone control press release (2023)](https://www.infineon.com/press-release/2023/infatv202303-080) - accessed 2026-12-25.
5. [Aptiv - Zone controller whitepaper (PDF)](https://www.aptiv.com/docs/default-source/white-papers/2026_aptiv_whitepaper_zonecontroller.pdf) - accessed 2026-12-25.
6. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
7. [Infineon AURIX TC4x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc4x) - accessed 2026-12-25.
8. [QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) - accessed 2026-12-25.
9. [OpenSynergy COQOS Virtual Platform](https://opensynergy.com/coqos-virtual-platform) - accessed 2026-12-25.
10. [Green Hills INTEGRITY Virtualization](https://www.ghs.com/products/rtos/integrity_virtualization.html) - accessed 2026-12-25.
11. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
12. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25.
13. [AUTOSAR CP R25-11 - Specification of CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25.
14. [AUTOSAR CP R25-11 - Specification of CAN State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) - accessed 2026-12-25.
15. [AUTOSAR CP R25-11 - Specification of Watchdog Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25.
16. [AUTOSAR CP R25-11 - Specification of ECU State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) - accessed 2026-12-25.
17. [AUTOSAR CP R25-11 - Specification of LIN Driver](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_LINDriver.pdf) - accessed 2026-12-25.
18. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25.
19. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-25.
20. [AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf) - accessed 2026-12-25.
21. [AUTOSAR FO PRS E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) - accessed 2026-12-25.
22. [AUTOSAR FO Explanation of Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) - accessed 2026-12-25.
23. [AUTOSAR AP R25-11 - Specification of Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
24. [AUTOSAR AP R26-11 - Specification of Vehicle Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
25. [AUTOSAR AP R25-11 - Specification of State Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) - accessed 2026-12-25.
26. [AUTOSAR CP R25-11 - Explanation of Firmware Over-The-Air](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) - accessed 2026-12-25.
27. [ISO 26262 package (all parts)](https://www.iso.org/publication/PUB200262.html); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
28. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
29. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
30. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html); [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/13400-2); [ISO 15765-2:2024 - DoCAN transport protocol](https://www.iso.org/standard/84211.html) - accessed 2026-12-25.
31. [ISO 11898-2:2016 - CAN physical layer](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html); [ISO 16750-2:2023 - Electrical loads](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
32. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
33. [IEEE 802.1AS-2020 - Timing and Synchronization](https://standards.ieee.org/ieee/802.1AS/7134/) - accessed 2026-12-25.
34. [EVITA project - Vehicular Hardware Security Module (2011)](https://evita-project.org/Publications/WG11.pdf) - accessed 2026-12-25.
35. [ISO 26262 Academy - Freedom from Interference](https://iso26262.academy/features/concepts/freedom-from-interference) - accessed 2026-12-25.
