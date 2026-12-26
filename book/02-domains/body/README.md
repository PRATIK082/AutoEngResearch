# Body Domain

> **Status:** Draft for review (2026-12-25).
> **Scope of this page:** Domain overview for the body domain under `book/02-domains/body/`.
> **Conventions:** **normative** = standard or regulation clause; **vendor** = datasheet or supplier claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. Sources were accessed 2026-12-25.
> **Companion pages:** [01-scope.md](01-scope.md) - [02-ecus-and-components.md](02-ecus-and-components.md) - [03-functions/](03-functions/) - [04-requirements/README.md](04-requirements/README.md) - [05-scenarios/README.md](05-scenarios/README.md) - [06-interfaces/README.md](06-interfaces/README.md) - [07-diagnostics/README.md](07-diagnostics/README.md) - [08-failure-modes/README.md](08-failure-modes/README.md) - [diagrams/README.md](diagrams/README.md).

## 1. Domain Scope and Boundaries

### 1.1 What the domain owns

The body domain owns the vehicle functions that make the cabin usable, visible, comfortable, and secure while parked or driving:

- **Exterior lighting:** low beam, high beam, daytime running lamps (DRL), position lamps, turn indicators, brake lamps, reversing lamps, rear fog lamps, hazard warning, welcome and goodbye lighting, automatic light control, lamp/LED failure detection, and telltales.
- **Interior lighting:** dome and reading lamps, ambient and footwell lighting, dimming, theatre and sleep modes.
- **Doors and closures:** central locking, remote and keyless locking/unlocking, child locks, soft close, powered sliding doors, obstacle detection, door-ajar and latch status.
- **Windows and sunroof:** one-touch up/down, anti-pinch reversal, global close, ventilation mode, child lockout, stall and thermal protection.
- **Mirrors:** power adjust, fold, heating, auto-dimming, memory, reverse kerb tilt, and mirror-mounted indicators/cameras interface.
- **Seats and comfort:** multi-axis position adjustment, memory, easy entry/exit, heating, ventilation, massage, lumbar support, occupant detection/classification, and anti-pinch where applicable.
- **Cabin climate:** HVAC automatic and manual control, defrost/demist, rear zone, air quality, recirculation, and remote preconditioning requests.
- **Wipers and washers:** intermittent, low/high speed, rain-sensing, washer pump, headlamp washer, service position, snow-load/stall protection and winter mode.
- **Access and security:** immobilizer interface, alarm and intrusion detection, walk-away locking, phone-as-key, and authorised remote lock/unlock execution.
- **Cross-cutting body power and lifecycle:** body power-mode coordination, sleep/wake, partial networking, quiescent-current behaviour, UDS diagnostics, variant coding, and OTA participation of body ECUs.

Detailed in-scope and out-of-scope items are listed in [01-scope.md](01-scope.md).

### 1.2 What the domain does not own

- **Powertrain:** traction motor, engine, transmission, high-voltage battery, charging and thermal management of the battery/e-drive. Body receives power-mode, speed, gear/reverse, state-of-charge and charging status signals.
- **Chassis:** steering, braking, stability control, suspension and steering-angle sensing. Body consumes wheel-speed, brake, reverse and stability-state signals; brake lamps and EPB status display sit at the boundary.
- **ADAS:** perception, sensor fusion, planning and automated parking decisions. Body executes lamp, wiper, closure, mirror and seat requests from ADAS and applies occupant-protection interlocks.
- **Infotainment:** display, audio, applications, navigation and HMI rendering. Infotainment shows body status and collects user input; the body function logic and panel interfaces stay in the body domain.
- **Connectivity:** cellular/5G, GNSS, V2X, eCall, cloud sessions and OTA download transport. Remote lock/unlock, phone-as-key and OTA requests arrive through the connectivity TCU and gateway; body authenticates or executes them according to its own requirements.
- **E/E architecture and platforms:** gateway routing, vehicle power-distribution policy, central HPC and OTA campaign execution are owned by the E/E architecture and platform chapters. The **zone controller** is a shared boundary component: it terminates body CAN FD/LIN segments, distributes local power, and routes traffic toward the Ethernet backbone and HPC.

### 1.3 Operating conditions that shape the domain

- **12 V supply:** body ECUs are designed to a 9 V to 16 V DC baseline with cold-crank, load-dump, overvoltage and reverse-polarity survival, harmonised through ISO 16750-2 test profiles ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html)) **(normative)**. Actual functional-status class is per ECU **(assumption)**.
- **Climate:** distributed locations (doors, seats, under-dash, boot) span the ISO 16750-4 temperature codes; for example code C is -40 to +65 degC and code E is -40 to +75 degC ([ISO 16750-4:2023](https://www.iso.org/standard/77580.html)) **(normative)**.
- **Parked life:** quiescent current is an OEM-specific budget, not a single industry number **(assumption)**. Body nodes (BCM, door and seat modules, sensors) sleep on LIN go-to-sleep and CAN network-management timeouts and wake selectively through partial networking and discrete wake lines.
- **Driving:** all comfort and visibility functions may run while driving. Motion-enabling functions are gated by vehicle speed, brake/gear state, door-ajar state and occupant protection (anti-pinch, obstacle detection, lock-in prevention).
- **Crash and post-crash:** crash signals from the restraint system (airbag control unit / crash sensor) can request hazard lighting and unlock; body must maintain safe actuator behaviour if supply or bus is lost **(assumption)**.
- **EMC and type approval:** lighting, telltales, wipers, mirrors and door latches are subject to UNECE lighting, telltale, latch and theft-protection regulations listed under [References](#references), and EMC is covered by UNECE R10 ([UN Regulation No. 10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng)) **(normative)**.

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical examples | Interfaces / networks |
|---|---|---|---|
| Body control module (BCM) | ECU | Central body controller integrating lighting, access/locking, wipers, power-mode and LIN-master functions ([STMicroelectronics BCM overview](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html)) **(vendor)** | CAN FD backbone, LIN master sub-buses, discrete inputs, PWM/low-side/high-side outputs, private LIN |
| Door module | ECU | Per-door controller for lock, window, mirror and ambient lighting; often a LIN slave or CAN FD node | CAN FD and/or body LIN sub-bus, private LIN, local hardwire |
| Seat module | ECU | Seat position, memory, heating, ventilation, massage and occupant-detection interface | CAN FD, body LIN sub-bus or private LIN, local motor/heater outputs |
| Lighting driver | ECU / smart actuator | LED/light driver or smart high-side/low-side switch module with PWM dimming and open/short diagnostics (for example high-side switch devices cited in the [ON Semiconductor NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf)) **(vendor)** | Body LIN sub-bus or CAN FD; local PWM and diagnostic feedback |
| Rain and light sensor | Sensor | Optical rain/light sensor on the windshield, typically a LIN slave of the BCM | LIN sub-bus (dedicated sensor LIN) |
| Latch switch | Sensor / switch | Door, bonnet and boot latch or ajar microswitch/Hall sensor | Discrete hardwire or LIN slave (smart latch) |
| Window motor | Actuator | Brushed DC or brushless motor with Hall/encoder feedback and H-bridge drive; anti-pinch sensing by current and position | Driven by door module through H-bridge/PWM and current sense |
| Mirror motor | Actuator | Mirror adjust/fold motors, heater, potentiometer or Hall position feedback | Driven by door module through H-bridge/PWM and local feedback |
| Seat motor | Actuator | Seat axis motors, lumbar pump/valves, heater mats, fans and massage motors (motor-driver examples in the [TI DRV89xx-Q1 family](https://www.ti.com/lit/pdf/SLVAG33)) **(vendor)** | Driven by seat module through H-bridge/PWM, NTC and position feedback |
| HVAC panel | ECU / HMI panel | Climate control panel sending temperature, blower, mode, defrost and recirculation requests | HVAC LIN sub-bus or CAN FD |
| Zone controller | ECU (shared with E/E architecture) | Zonal gateway and power-distribution node aggregating local LIN/CAN FD segments toward the Ethernet backbone ([Infineon/Continental zone-control press release](https://www.infineon.com/press-release/2023/infatv202303-080)) **(vendor)** | CAN FD, LIN, Automotive Ethernet (100BASE-T1 / 1000BASE-T1), local power outputs |
| Switch panels and stalks | Input | Steering-column light/wiper stalks, door window switch panels, seat switches, hazard switch | LIN sub-bus or hardwire to BCM/door/seat modules |

A complete component map with hardware, software platform, representative ASIL and ECU-folder links is in [02-ecus-and-components.md](02-ecus-and-components.md).

## 3. Core Functions and Subfunctions

Each function page follows the same [function template](../../../templates/function-template.md) structure (purpose, actors, preconditions, inputs/outputs, state machine, normal/alternative/fault flow, requirements, scenarios, diagnostics, safety/security, failure modes, interfaces, open questions).

| # | Function page | Subfunctions | Typical owning ECU | Safety relevance |
|---|---|---|---|---|
| 1 | [Exterior lighting](03-functions/exterior-lighting.md) | Low/high beam, DRL, position lamp, turn indicator, brake/reverse/rear fog lamp, hazard, welcome/goodbye, automatic light control, lamp failure detection | BCM with lighting drivers | QM baseline; regulatory (UN R48/R148/R149, UN R121); ASIL only if HARA derives a goal |
| 2 | [Interior lighting](03-functions/interior-lighting.md) | Dome, reading, ambient and footwell lamps, dimming, theatre and sleep modes | BCM with door modules and LIN lighting drivers | QM |
| 3 | [Door control](03-functions/door-control.md) | Central locking, remote locking, keyless entry, child lock, soft close, power sliding door, obstacle detection, ajar detection | BCM and door modules | QM; powered-door obstruction protection may be ASIL A/B if HARA assigns *(illustrative)* |
| 4 | [Window control](03-functions/window-control.md) | One-touch up/down, anti-pinch, global close, ventilation mode, child lock, thermal protection, sunroof | Door modules with BCM coordination | Anti-pinch ASIL A/B candidate *(illustrative)*; UN R21 and FMVSS No. 118 100 N closing-force limit |
| 5 | [Mirror control](03-functions/mirror-control.md) | Power adjust, fold, heat, auto-dim, memory, reverse tilt, turn indicator and camera interface | Door modules | QM (rearward visibility is regulatory) |
| 6 | [Seat comfort](03-functions/seat-comfort.md) | Position adjustment, memory, heating, ventilation, massage, lumbar, easy entry, occupant detection, anti-pinch | Seat modules | QM; anti-pinch and unintended motion may be ASIL A/B if HARA assigns *(illustrative)* |
| 7 | [Climate control](03-functions/climate-control.md) | HVAC control, automatic mode, defrost/demist, rear zone, air quality, remote preconditioning | HVAC control (BCM, climate ECU or zone controller) with HVAC panel | QM; visibility (defrost/demist) is regulatory |
| 8 | [Wiper and washer](03-functions/wiper-and-washer.md) | Intermittent/low/high, rain sensor, washer pump, headlamp washer, service position, winter mode | BCM with wiper motor and rain/light sensor | QM; visibility-critical degradation |
| 9 | [Access and security](03-functions/access-and-security.md) | Immobilizer, alarm, intrusion detection, walk-away lock, phone-as-key | BCM, connectivity TCU and gateway | QM for safety; security-critical under ISO/SAE 21434, UN R155 and UN R116 |

Deep dives extend the function pages with additional requirement and scenario blocks:

| Deep dive | Scope | Requirement block | Scenario block |
|---|---|---|---|
| [Exterior lighting deep dive](deep-dives/exterior-lighting.md) | Low beam, high beam, DRL, position, turn, brake, reverse, rear fog, hazard, welcome/goodbye, automatic light control, lamp failure, limp-home and telltales | `REQ-BODY-EXT-031` to `REQ-BODY-EXT-045` | `SCN-BODY-EXT-021` to `SCN-BODY-EXT-030` |
| [Seat and comfort deep dive](deep-dives/seat-and-comfort.md) | Position adjustment, memory, heating, ventilation, massage, lumbar, easy entry, occupant detection, anti-pinch | `REQ-BODY-SEAT-011` to `REQ-BODY-SEAT-025` | `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020` |
| [Door and access deep dive](deep-dives/door-and-access.md) | Central/remote/keyless locking, walk-away locking, child lock, soft close, power sliding door, obstacle detection, ajar, theft alarm | `REQ-BODY-DOOR-031` to `REQ-BODY-DOOR-045` | `SCN-BODY-DOOR-031` to `SCN-BODY-DOOR-040` |

## 4. Software Platform Choices

Body ECUs are dominated by hard real-time, low-power, cost-sensitive nodes on CAN FD and LIN, so **Classic AUTOSAR** is the default platform for the BCM, door modules, seat modules, lighting drivers and the body partition of a zone controller ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)) **(normative)**. Small LIN slaves (smart sensors, motor-control modules, panel switches) may use a minimal RTOS or bare-metal stack when no AUTOSAR RTE is justified **(assumption)**. **Adaptive AUTOSAR** is only justified where a zone controller or central HPC integrates body functions with service-oriented Ethernet, SOME/IP, vehicle-state coordination and OTA management ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AUTOSAR UCM](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf)) **(normative)**.

| Platform / component | Typical use in the body domain | Why it is chosen | Notes and sources |
|---|---|---|---|
| Classic AUTOSAR | BCM, door modules, seat modules, lighting drivers, zone-controller body partition: RTE, COM, CanIf/CanTp, LinIf/LinTp, NvM, Dem/Dcm, EcuM, BswM, WdgM | Mature static configuration, deterministic CAN/LIN scheduling, standard UDS diagnostics, defined startup/shutdown and sleep/wake | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-25) |
| AUTOSAR OS | Task scheduling, alarms, interrupts, startup/shutdown, timing protection on Classic ECUs | OSEK/VDX-derived real-time OS with AUTOSAR OS extensions and ASIL-aware development | [AUTOSAR SWS OS R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf) (accessed 2026-12-25) |
| Classic AUTOSAR ECU state, communication and NVRAM | EcuM startup/shutdown and wake validation, CAN network management, COMM-based partial networking, NvM memory handling | Standard mechanisms for low-power modes, coordinated network sleep and persistent seat/mirror/lighting configuration | [EcuM SWS](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf); [CanNm SWS](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf); [COMManager SWS](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf); [NvM SWS](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) (accessed 2026-12-25) |
| Adaptive AUTOSAR | Only where a zone controller or HPC hosts service-oriented body integration, vehicle-state management or update coordination | POSIX-based, SOME/IP service communication, UCM/V-UCM update management and flexible deployment | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [UCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [V-UCM SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) (accessed 2026-12-25) |
| Minimal RTOS or bare-metal firmware | Small LIN slave sensors/actuators (rain/light sensor, smart latch, mirror motor, HVAC panel) | Lowest cost and footprint; simple cyclic control and LIN slave state machine; no RTE needed | Engineering **assumption**; LIN physical/link background in [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf) (accessed 2026-12-25) |
| Linux, Android Automotive, QNX or hypervisor | Not typical inside body ECUs; relevant only on a zone controller/HPC that also hosts infotainment or mixed-criticality workloads | Mixed-criticality consolidation and isolation on shared SoCs | [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md); [hypervisor and mixed criticality](../../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) |

Related platform and architecture pages: [Middleware platform](../../03-platform/middleware/README.md), [OS and hypervisor platform](../../03-platform/os-and-hypervisor/README.md), [HPC platform](../../03-platform/hpc/README.md), [Diagnostics platform](../../03-platform/diagnostics/README.md), [OTA platform](../../03-platform/ota/README.md), [Gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [Power modes](../../01-vehicle-ee-architecture/power-modes.md).

## 5. Safety, Security, Diagnostics, and Update Concerns

### 5.1 Safety

- **ISO 26262 HARA assigns ASIL:** the body domain baseline treats lighting, interior comfort, locking, climate, wipers and sleep/wake as QM unless a hazard analysis and risk assessment (HARA) per ISO 26262-3 derives a safety goal ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html)) **(normative)**. Anti-pinch windows/sunroofs and unintended motion of powered doors or seats are the main ASIL A/B candidates *(illustrative; confirm in HARA)*.
- **Regulatory anchors:** window and sunroof anti-pinch closing force is limited to 100 N with automatic reversal under FMVSS No. 118 and UN Regulation No. 21 ([FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf)) **(normative)**. Lighting and telltales are governed by UN R48, R148, R149 and R121; door latches by UN R11 and FMVSS No. 206; theft protection by UN R116.
- **Safe state and degradation:** detected actuator faults de-energise the affected motor/heater output while independent functions continue; lamps fall back to the legal minimum or manual switch path and telltales report the fault; safe-state and telltale requirements are `REQ-BODY-SYS-027` and `REQ-BODY-SYS-028`.
- **Communication protection:** safety-related body signals on shared CAN/LIN buses need end-to-end (E2E) protection per AUTOSAR E2E and freedom from interference in mixed-criticality ECUs (`REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`) ([AUTOSAR PRS E2E](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html)) **(normative)**.
- **SOTIF:** sensor-dependent body features (automatic light control, rain-sensing wipers, occupancy classification, obstacle detection) have performance limitations and foreseeable misuse that should be analysed under ISO 21448 ([ISO 21448:2022](https://www.iso.org/standard/77490.html)) **(normative)**.

### 5.2 Security

- **ISO/SAE 21434 and UNECE R155:** body ECUs that expose lock/unlock, immobilizer, keyless entry, phone-as-key, alarm and diagnostic access are in scope of cybersecurity risk management and the UNECE R155 Cybersecurity Management System (CSMS) ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [R155 OJ text](https://eur-lex.europa.eu/eli/reg/2021/387/oj)) **(normative)**. UNECE R155 and R156 entered into force on 22 January 2021 ([UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397)) **(normative)**.
- **Attack surface:** RF key fob, BLE/UWB phone-as-key, LIN/CAN diagnostic access, OTA gateway, service-tool routines (0x2F/0x31) and variant coding. Controls include authenticated commands (`REQ-BODY-SYS-017`), secure boot and key storage (`REQ-BODY-SYS-018`, SHE/HSM support per [AUTOSAR SHE TR](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecureHardwareExtensions.pdf)) **(normative)**, key lifecycle and revocation (`REQ-BODY-SYS-019`), diagnostic access control (`REQ-BODY-SYS-014`) and theft-protection requirements of UN R116 ([UN Regulation No. 116](https://unece.org/sites/default/files/2023-09/R116r1e.pdf)) **(normative)**.
- **Misuse and abuse:** relay, replay and jamming attacks on keyless entry are treated as misuse/abuse scenarios and are traced to `StR-BODY-ACCESS-005`.

### 5.3 Diagnostics

- **UDS on CAN and LIN:** body ECUs are UDS servers per ISO 14229-1 carrying services such as 0x10 session control, 0x11 ECU reset, 0x14 clear DTC, 0x19 read DTC, 0x22 read data by identifier, 0x27 security access / 0x29 authentication, 0x28 communication control, 0x2E write data, 0x2F IO control, 0x31 routine control, 0x3E tester present and 0x85 control DTC setting ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-2:2021](https://www.iso.org/standard/77322.html)) **(normative)**. UDSonCAN uses ISO-TP (ISO 15765-2) transport ([Linux kernel ISO 15765-2 documentation](https://docs.kernel.org/networking/iso15765-2.html)) and LIN slaves use UDSonLIN via a LIN commander node ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html)) **(normative)**.
- **AUTOSAR diagnostic stack:** Dcm routes diagnostic services, Dem manages event memory, DTC status, debounce and healing, and FiM reports function inhibition where fitted ([AUTOSAR Dcm SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [AUTOSAR Dem SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf)) **(normative)**.
- **DTC strategy:** lamp/LED open and short, motor stall/over-current, sensor invalid/stuck, LIN/CAN timeout, undervoltage and over-temperature faults are stored with freeze-frame data and heal after configured criteria; examples live in [07-diagnostics/README.md](07-diagnostics/README.md), [exterior-lighting.md](03-functions/exterior-lighting.md) and [seat-comfort.md](03-functions/seat-comfort.md).
- **External tester path:** an external tester reaches body ECUs through DoIP (ISO 13400-2) at the zone controller/gateway, which routes UDS to CAN FD and LIN segments ([ISO 13400-2](https://www.iso.org/standard/13400-2); [AUTOSAR DoIP SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf)) **(normative)**. See the [Diagnostics platform](../../03-platform/diagnostics/README.md).

### 5.4 Update

- **UNECE R156 and ISO 24089:** body ECUs are software update targets inside the OEM Software Update Management System (SUMS); updates must preserve safety, be authentic and roll back or fail safe on failure ([UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [R156 OJ text](https://eur-lex.europa.eu/eli/reg/2021/388/oj); [ISO 24089:2023](https://www.iso.org/standard/77796.html)) **(normative)**.
- **OTA path:** the connectivity TCU downloads packages, the zone controller/gateway or HPC coordinates distribution, and body ECUs update only in a safe standstill state with sufficient supply voltage (`REQ-BODY-SYS-030`). Larger ECUs (BCM, zone controller) can use A/B slots or a recovery image; smaller LIN nodes update through their LIN master or gateway flashing path **(assumption)**.
- **Update coordination:** AUTOSAR UCM/V-UCM provide install, activation, verification and rollback on Adaptive nodes and vehicle-level coordination ([UCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [V-UCM SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)) **(normative)**. See the [OTA platform](../../03-platform/ota/README.md).

## 6. Key Requirement Categories

The body requirement chain is `StR-BODY-<AREA>-NNN` -> `REQ-BODY-SYS-NNN` or `REQ-BODY-<FUNC>-NNN` -> `SCN-BODY-<FUNC>-NNN` -> verification. All records follow the nine-field format in [templates/requirement-template.md](../../../templates/requirement-template.md) and the ID rules in the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

| Category | What belongs here | Example IDs |
|---|---|---|
| Functional | Lighting, locking, windows, mirrors, seats, climate, wipers, access and security behaviour | `REQ-BODY-DOOR-014` (walk-away locking), `REQ-BODY-EXT-011` (automatic low-beam activation), `REQ-BODY-SEAT-001` |
| Performance / timing | Wake response, lamp response time, anti-pinch reversal time, seat recall time, signal timeouts | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-020` |
| Safety | HARA/ASIL, safe state, E2E, freedom from interference, actuator fault reaction | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` |
| Security | TARA/CSMS, command authentication, secure boot, key lifecycle and revocation | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-019` |
| Diagnostics | UDS services, session/timing, DTC storage/healing, access control | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` |
| Configuration | Variant coding, calibration integrity, safe defaults, OTA coordination | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` |
| Interface | Signal timeouts, bus-off recovery, network management, E2E protection | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023` |
| Environmental / EMC | Supply voltage, cold crank, load dump, temperature, EMC | `REQ-BODY-SYS-006` to `REQ-BODY-SYS-011` |

Where the requirements live: [Body requirements overview](04-requirements/README.md), [stakeholder needs](04-requirements/stakeholder-needs.md), [requirements catalogue](04-requirements/requirements-catalogue.md), [body traceability overview](04-requirements/traceability.md), and the [central traceability matrix](../../04-requirements/traceability-matrix.md).

## 7. Key Scenario Categories

The full scenario index, ID blocks and category expectations are in [05-scenarios/README.md](05-scenarios/README.md). Scenario titles, Given/When/Then steps, fault injection and recovery text are authoritative on the owner page; IDs below are examples inside the allocated blocks.

| Category | What it exercises in the body domain | Example scenario IDs | Owner pages |
|---|---|---|---|
| Normal operation | Lamp activation, locking, window motion, seat adjustment, climate, wipers, access | `SCN-BODY-EXT-012`, `SCN-BODY-DOOR-021`, `SCN-BODY-SEAT-001`, `SCN-BODY-WIN-001` | [exterior lighting](03-functions/exterior-lighting.md), [access and security](03-functions/access-and-security.md), [seat comfort](03-functions/seat-comfort.md), [window control](03-functions/window-control.md) |
| Boundary condition | Light threshold crossing, anti-pinch force limit, rapid requests, end stops | `SCN-BODY-EXT-011`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-001`, `SCN-BODY-SEAT-002` | [exterior lighting](03-functions/exterior-lighting.md), [access and security](03-functions/access-and-security.md), [window control](03-functions/window-control.md), [seat comfort](03-functions/seat-comfort.md) |
| Sensor failure | Rain/light sensor invalid value, Hall sensor stuck, NTC open, latch switch fault | `SCN-BODY-EXT-012` (fault injection: light sensor invalid value), `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004` | [exterior lighting](03-functions/exterior-lighting.md), [seat comfort](03-functions/seat-comfort.md) |
| Actuator failure | Lamp/LED open or short, motor stall, latch or actuator failure | `SCN-BODY-EXT-021`, `SCN-BODY-DOOR-031`, `SCN-BODY-SEAT-012` | [exterior lighting deep dive](deep-dives/exterior-lighting.md), [door and access deep dive](deep-dives/door-and-access.md), [seat and comfort deep dive](deep-dives/seat-and-comfort.md) |
| Network loss | LIN timeout, CAN FD bus-off, lost gateway frame, partial networking wake | `SCN-BODY-SEAT-005` (LIN timeout), `SCN-BODY-DOOR-032`, `SCN-BODY-EXT-022` | [seat comfort](03-functions/seat-comfort.md), [door and access deep dive](deep-dives/door-and-access.md), [exterior lighting deep dive](deep-dives/exterior-lighting.md) |
| Low voltage | Cold crank, brown-out, overvoltage and load dump | `SCN-BODY-SEAT-005` (low-voltage shutdown), `SCN-BODY-CLI-002`, `SCN-BODY-WIP-004` | [seat comfort](03-functions/seat-comfort.md), [climate control](03-functions/climate-control.md), [wiper and washer](03-functions/wiper-and-washer.md) |
| Sleep / wake | Wake source, LIN/CAN wake, sleep entry, quiescent current | `SCN-BODY-SEAT-005` (sleep/wake), `SCN-BODY-DOOR-033`, `SCN-BODY-INT-004` | [seat comfort](03-functions/seat-comfort.md), [door and access deep dive](deep-dives/door-and-access.md), [interior lighting](03-functions/interior-lighting.md) |
| Diagnostics | DTC set/heal, snapshot, UDS 0x22/0x2F/0x31 behaviour | `SCN-BODY-EXT-023`, `SCN-BODY-DOOR-034`, `SCN-BODY-SEAT-013` | [exterior lighting deep dive](deep-dives/exterior-lighting.md), [door and access deep dive](deep-dives/door-and-access.md), [seat and comfort deep dive](deep-dives/seat-and-comfort.md) |
| Misuse / abuse | Relay/replay, forced lock, tamper and keyless attacks | `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-035` | [access and security](03-functions/access-and-security.md), [door and access deep dive](deep-dives/door-and-access.md) |

## 8. Domain-Level Diagrams

### 8.1 Body system context

The diagram shows the body ECUs, sensors, actuators, the CAN FD backbone and LIN sub-buses, and the shared zone controller that links the body domain to the rest of the vehicle.

```mermaid
flowchart LR
    subgraph INPUTS["Switches and sensors"]
        STALK["Lighting and wiper stalk"]
        SW_DOOR["Door and window switches"]
        SW_SEAT["Seat and memory switches"]
        HVAC_P["HVAC panel"]
        RLS["Rain and light sensor"]
        LATCH["Latch and ajar switches"]
        OCC["Occupant detection"]
        HALL["Position Hall sensors"]
        FOB["Key fob and phone-as-key"]
    end

    subgraph ECUS["Body ECUs"]
        ZC["Zone controller - gateway and power"]
        BCM["BCM - body control module"]
        DM["Door modules FL FR RL RR"]
        SM["Seat modules driver and passenger"]
        LD["Lighting drivers front and rear"]
        HVAC["HVAC control"]
    end

    subgraph ACTS["Actuators and loads"]
        LAMPS["Exterior and interior lamps"]
        LOCKS["Door lock actuators"]
        WIN["Window and sunroof motors"]
        MIR["Mirror motors and heaters"]
        SEAT["Seat motors heaters and fans"]
        WIPE["Wiper and washer motors"]
        HVAC_A["Blower dampers and defrost"]
    end

    subgraph OTHER["Other domains on the backbone"]
        GW["Central gateway or HPC"]
        TCU["Connectivity TCU"]
        PT["Powertrain VCU"]
        CH["Chassis ESP and EPS"]
        INF["Infotainment HMI"]
        ADAS["ADAS controller"]
    end

    STALK -->|"hardwire or LIN"| BCM
    SW_DOOR -->|"hardwire or LIN"| DM
    SW_SEAT -->|"hardwire or LIN"| SM
    HVAC_P -->|"HVAC LIN"| HVAC
    RLS -->|"LIN"| BCM
    LATCH -->|"hardwire or LIN"| DM
    OCC -->|"private LIN or local"| SM
    HALL -->|"local feedback"| DM
    HALL -->|"local feedback"| SM
    FOB -->|"RF or BLE/UWB"| TCU

    ZC <-->|"CAN FD backbone"| BCM
    ZC <-->|"CAN FD backbone"| DM
    ZC <-->|"CAN FD backbone"| SM
    ZC <-->|"LIN sub-bus"| LD
    ZC <-->|"LIN sub-bus"| HVAC
    BCM <-->|"LIN sub-bus"| DM
    BCM <-->|"LIN sub-bus"| LD
    BCM <-->|"LIN sub-bus"| HVAC
    BCM <-->|"private LIN"| SM

    BCM -->|"PWM and high-side drive"| LAMPS
    BCM -->|"wiper drive"| WIPE
    LD -->|"LED PWM and diagnostics"| LAMPS
    DM -->|"motor drive"| LOCKS
    DM -->|"motor drive"| WIN
    DM -->|"motor drive"| MIR
    SM -->|"motor and heater drive"| SEAT
    HVAC -->|"LIN slaves"| HVAC_A

    ZC <-->|"Automotive Ethernet"| GW
    GW <-->|"Ethernet or CAN FD"| TCU
    GW <-->|"CAN FD"| PT
    GW <-->|"CAN FD"| CH
    GW <-->|"Ethernet"| INF
    GW <-->|"Ethernet"| ADAS
```

### 8.2 Diagram index

All body diagrams, their canonical locations and ownership are listed in [diagrams/README.md](diagrams/README.md). Key links:

- [02-ecus-and-components.md](02-ecus-and-components.md) - body component block diagram of the 11 ECUs/components and network interfaces.
- [door-control.md](03-functions/door-control.md) and [door-and-access.md](deep-dives/door-and-access.md) - door control state machine and sequences.
- [exterior-lighting.md](03-functions/exterior-lighting.md) and [exterior-lighting.md](deep-dives/exterior-lighting.md) - exterior lighting state machine and lamp-failure flows.
- [seat-comfort.md](03-functions/seat-comfort.md) and [seat-and-comfort.md](deep-dives/seat-and-comfort.md) - seat state machine and memory sequence.
- [05-scenarios/README.md](05-scenarios/README.md) - representative sleep/wake sequence.
- [Power modes](../../01-vehicle-ee-architecture/power-modes.md) - power-mode and sleep/wake model.
- [Domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) - zonal versus domain architecture comparison; [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md) - body-relevant network topology.

## 9. Open Questions and Research Gaps

- **ASIL allocation:** no public HARA data exists for body functions. The QM baseline and ASIL A/B candidates for anti-pinch and powered closures need OEM HARA confirmation. Why it matters: it drives software partitioning, E2E protection and verification rigour.
- **BCM versus zone controller versus HPC split:** which body functions migrate into a zone controller or central HPC, and at what model year, is OEM-specific. Why it matters: it changes the requirement allocation, network load and OTA architecture.
- **BUS choice for seat and door modules:** LIN versus CAN FD depends on supplier and vehicle class; cycle time, diagnostic coverage and wake latency data are missing.
- **Walk-away locking and phone-as-key timing:** the 2 s lock delay is an illustrative target; real detection-zone accuracy and relay-attack resistance data for BLE/UWB phone-as-key need sourcing.
- **Quiescent current and wake latency:** targets are OEM-specific and not published as a single industry number; measured vehicle data is needed to set verification limits.
- **Climate function boundary:** whether HVAC control logic resides in the BCM, a dedicated climate ECU or a zone controller, and how it interfaces with powertrain heat-pump/thermal control.
- **Sensor-based feature performance (SOTIF):** automatic light control and rain-sensing wiper thresholds and failure detection performance across camera-based and dedicated rain/light sensors.
- **OTA of small LIN nodes:** flashing LIN slaves through the master, flash-over-LIN feasibility and safe-state behaviour during programming.
- **UDSonLIN coverage:** which body LIN slaves implement class III UDS services versus signal-based diagnostics only, and how diagnostic security (0x27/0x29) is applied.
- **Requirements/scenario ownership:** function pages and deep dives are authored in parallel in this wave; `SCN-BODY-SYS-*` records referenced by the requirements catalogue still need their full scenario records in the body scenario catalogue.

## 10. Related Domains and Links

**Related domains**

- [ADAS domain](../adas/README.md) - parking sensors, automated parking requests, crash/collision signals, high-beam assistance requests.
- [Chassis domain](../chassis/README.md) - wheel speeds, steering angle, brake and stability state; brake lamp and EPB boundary.
- [Powertrain domain](../powertrain/README.md) - power mode/terminal state, vehicle speed, gear/reverse state, HV battery SoC and charging status for climate and load-shed gating.
- [Infotainment domain](../infotainment/README.md) - HMI rendering, climate status display, audio, phone integration; body owns the function logic and panels.
- [Connectivity domain](../connectivity/README.md) - remote lock/unlock requests, phone-as-key, OTA download path, eCall and crash notification boundary.

**Architecture, platform and traceability**

- [Vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md) - [domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md), [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md), [central HPC](../../01-vehicle-ee-architecture/central-hpc.md).
- [Platform middleware](../../03-platform/middleware/README.md), [Diagnostics platform](../../03-platform/diagnostics/README.md), [OTA platform](../../03-platform/ota/README.md), [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [HPC platform](../../03-platform/hpc/README.md).
- [Central traceability matrix](../../04-requirements/traceability-matrix.md), [requirements engineering](../../04-requirements/README.md), [scenario library](../../05-scenarios/README.md).
- Spec Kit + V-Model playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [domain template](../../../templates/domain-template.md), [ADR-001](../../../adr/ADR-001-domain-based-repository-taxonomy.md), [ADR-003](../../../adr/ADR-003-body-domain-as-first-deep-dive.md), [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

**Body chapter and implementations**

- Function pages: [exterior-lighting.md](03-functions/exterior-lighting.md), [interior-lighting.md](03-functions/interior-lighting.md), [door-control.md](03-functions/door-control.md), [window-control.md](03-functions/window-control.md), [mirror-control.md](03-functions/mirror-control.md), [seat-comfort.md](03-functions/seat-comfort.md), [climate-control.md](03-functions/climate-control.md), [wiper-and-washer.md](03-functions/wiper-and-washer.md), [access-and-security.md](03-functions/access-and-security.md).
- Deep dives: [exterior-lighting.md](deep-dives/exterior-lighting.md), [seat-and-comfort.md](deep-dives/seat-and-comfort.md), [door-and-access.md](deep-dives/door-and-access.md).
- Requirements: [04-requirements/README.md](04-requirements/README.md), [stakeholder-needs.md](04-requirements/stakeholder-needs.md), [requirements-catalogue.md](04-requirements/requirements-catalogue.md), [traceability.md](04-requirements/traceability.md).
- Scenarios: [05-scenarios/README.md](05-scenarios/README.md); interfaces: [06-interfaces/README.md](06-interfaces/README.md); diagnostics: [07-diagnostics/README.md](07-diagnostics/README.md); failure modes: [08-failure-modes/README.md](08-failure-modes/README.md); diagrams: [diagrams/README.md](diagrams/README.md).
- ECU implementations: [BCM](../../../ecus/bcm/README.md), [door module](../../../ecus/door-module/README.md), [lighting driver](../../../ecus/lighting-driver/README.md), [seat module](../../../ecus/seat-module/README.md), [zone controller](../../../ecus/zone-controller/README.md).
- Domain detail pages: [scope and boundaries](01-scope.md), [ECUs and components](02-ecus-and-components.md).

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| A body control module commonly handles lighting, locking, wipers, mirrors, windows, seats and climate-related convenience functions | [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) | Vendor application overview; accessed 2026-12-25 |
| LIN is a single-master, low-cost sub-bus used for body sensors and actuators; body ECUs commonly combine CAN FD and LIN | [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html); [TI SLLA383A - LIN physical layer](https://www.ti.com/lit/an/slla383a/slla383a.pdf) | Normative plus vendor application note; accessed 2026-12-25 |
| CAN data link layer and CAN FD physical layer follow ISO 11898; body networks use CAN FD alongside LIN | [ISO 11898-2:2016 catalogue page](https://www.iso.org/standard/67244.html); [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) | Normative; accessed 2026-12-25 |
| Automatic dipped-beam control must switch on within 2 s below 1000 lux and off after more than 5 s and no more than 300 s above 7000 lux, with the range between left to the manufacturer | [UN Regulation No. 48 (09 series, consolidated 2026)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | Normative; body function pages use stricter illustrative targets such as 300 ms; accessed 2026-12-25 |
| Window and sunroof anti-pinch must stop and reverse before 100 N closing force | [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN Regulation No. 21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) | Normative; test rods and scopes differ by market; accessed 2026-12-25 |
| Functional safety ASIL (QM to D) is assigned by a HARA and is not fixed by the domain | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | Normative; ASIL labels in this handbook are working assumptions until an OEM HARA exists; accessed 2026-12-25 |
| Cybersecurity and software-update management systems are mandatory in the EU through UNECE R155 and R156, in force since 22 January 2021 | [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397); [UN Regulation No. 155](https://eur-lex.europa.eu/eli/reg/2021/387/oj); [UN Regulation No. 156](https://eur-lex.europa.eu/eli/reg/2021/388/oj); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Normative; accessed 2026-12-25 |
| Zone controllers aggregate body loads and legacy buses and connect them to an Ethernet backbone | [Infineon - Continental and Infineon zone control units](https://www.infineon.com/press-release/2023/infatv202303-080); [Bosch - next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | Vendor/industry claims; accessed 2026-12-25 |

## References

1. [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) (accessed 2026-12-25).
2. [ISO 17987-1:2025 - Road vehicles - Local Interconnect Network (LIN) - Part 1](https://www.iso.org/standard/85125.html) (accessed 2026-12-25).
3. [TI SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) (accessed 2026-12-25).
4. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html) (accessed 2026-12-25).
5. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-25).
6. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25).
7. [AUTOSAR SWS OS R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_OS.pdf) (accessed 2026-12-25).
8. [AUTOSAR SWS ECU State Manager R4.3.1](https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SWS_ECUStateManagerFixed.pdf) (accessed 2026-12-25).
9. [AUTOSAR SWS CAN Network Management R20-11](https://www.autosar.org/fileadmin/standards/R20-11/CP/AUTOSAR_SWS_CANNetworkManagement.pdf) (accessed 2026-12-25).
10. [AUTOSAR SWS Communication Manager R21-11](https://www.autosar.org/fileadmin/standards/R21-11/CP/AUTOSAR_SWS_COMManager.pdf) (accessed 2026-12-25).
11. [AUTOSAR SWS NVRAM Manager R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_NVRAMManager.pdf) (accessed 2026-12-25).
12. [AUTOSAR SWS Diagnostic Communication Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-25).
13. [AUTOSAR SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-25).
14. [AUTOSAR SWS Diagnostic over IP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf) (accessed 2026-12-25).
15. [AUTOSAR PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-25).
16. [AUTOSAR SWS Update and Configuration Management R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) (accessed 2026-12-25).
17. [AUTOSAR SWS Vehicle Update and Configuration Management R26-11](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) (accessed 2026-12-25).
18. [AUTOSAR TR Secure Hardware Extensions R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecureHardwareExtensions.pdf) (accessed 2026-12-25).
19. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-8:2018](https://www.iso.org/standard/68390.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262 package](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-25).
20. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) and [ISO 21448:2022](https://www.iso.org/standard/77490.html) (accessed 2026-12-25).
21. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html), [ISO 13400-2](https://www.iso.org/standard/13400-2) (accessed 2026-12-25).
22. [Linux kernel documentation - ISO 15765-2 (ISO-TP)](https://docs.kernel.org/networking/iso15765-2.html) (accessed 2026-12-25).
23. [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25).
24. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) (accessed 2026-12-25).
25. [UN Regulation No. 48 (09 series, consolidated 2026)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UN Regulation No. 148](https://unece.org/transport/documents/2021/05/standards/un-regulation-no-148-light-signalling-devices-lsd); [UN Regulation No. 149](https://unece.org/transport/documents/2021/05/standards/un-regulation-no-149-road-illumination-devices-rid); [UN Regulation No. 121 addenda](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140) (accessed 2026-12-25).
26. [UN Regulation No. 11](https://eur-lex.europa.eu/eli/reg/2019/1354); [UN Regulation No. 21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf); [UN Regulation No. 116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf); [UN Regulation No. 10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng) (accessed 2026-12-25).
27. [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [FMVSS No. 206](https://www.ecfr.gov/current/title-49/section-571.206) (accessed 2026-12-25).
28. [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [consolidated R155 text with Annex 5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005); [UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397) (accessed 2026-12-25).
29. [Infineon - Continental and Infineon collaborate on zone control units](https://www.infineon.com/press-release/2023/infatv202303-080); [Bosch - The next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) (accessed 2026-12-25).
30. AutoEngResearch - Spec Kit + V-Model playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and [domain template](../../../templates/domain-template.md).
