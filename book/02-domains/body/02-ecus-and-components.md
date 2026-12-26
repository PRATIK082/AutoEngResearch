# Body Domain ECUs and Components

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** Component and ECU map for the body domain: roles, hardware/actuators, network interfaces, software platform, representative ASIL and implementation links.  
**Status:** Draft (working baseline for review, 2026-12-25).  
**Conventions:** **normative** = standard or regulation clause; **vendor** = datasheet or supplier claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. Sources were accessed 2026-12-25.

## Purpose

This page is the body-domain component map required by `Task.md`. It covers the 11 body ECUs/components:

1. BCM (body control module)
2. Door module
3. Seat module
4. Lighting driver
5. Rain and light sensor
6. Latch switch
7. Window motor
8. Mirror motor
9. Seat motor
10. HVAC panel
11. Zone controller

For domain scope and boundaries see [01-scope.md](01-scope.md) and [README.md](README.md). Function behaviour is owned by the nine pages under [03-functions/](03-functions/); implementation detail is owned by the ECU catalogue under `ecus/`.

## 1. Component and ECU map

The ASIL column gives the **draft baseline** only; ISO 26262 assigns ASIL from a HARA ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html)) **(normative)**. Supplier/hardware examples are illustrative unless cited.

| Component / ECU | Role | Typical hardware / actuator | Network interface | Typical software platform | Representative ASIL (draft) | ECU folder |
|---|---|---|---|---|---|---|
| **BCM (body control module)** | Central body logic: exterior and interior lighting, access/locking coordination, wipers, power-mode and sleep/wake coordination, LIN master for body sub-buses, gateway client toward CAN FD | Automotive real-time MCU, CAN FD and LIN transceivers, high-side/low-side drivers, PWM outputs, data flash/EEPROM, supply and watchdog circuitry *(illustrative hardware)*; ST describes a BCM as handling lighting, locking, wipers, mirrors, windows, seats and climate-related convenience functions ([ST BCM overview](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html)) **(vendor)** | CAN FD backbone, LIN master sub-buses, private LIN, discrete hardwire inputs, PWM/low-side/high-side outputs | Classic AUTOSAR on AUTOSAR OS: RTE, COM, CanIf, LinIf, NvM, Dem/Dcm, EcuM, BswM, WdgM ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)) **(normative)** | QM baseline; ASIL B where protected signal paths or anti-pinch coordination are allocated *(illustrative)* | [ecus/bcm](../../../ecus/bcm/README.md) |
| **Door module** | Per-door controller: lock/unlock actuator drive, window and mirror control, latch/ajar input, ambient lighting, anti-pinch and obstacle reaction; LIN slave or CAN FD node | Door-local MCU or smart actuator ASIC, H-bridge motor drivers with current sensing, Hall inputs, LIN/CAN transceiver, local switches *(illustrative)* | Body LIN sub-bus and/or CAN FD backbone, private LIN, local hardwire | Classic AUTOSAR or small RTOS/LIN slave stack; UDSonLIN or UDSonCAN diagnostics ([ISO 14229-7:2022](https://www.iso.org/standard/81381.html)) **(normative)** | QM baseline; ASIL A/B if anti-pinch or powered-door obstruction protection is allocated *(illustrative)* | [ecus/door-module](../../../ecus/door-module/README.md) |
| **Seat module** | Seat position, memory, heating, ventilation, massage, lumbar control; occupant detection/classification interface; anti-pinch and thermal protection | Seat-local MCU, multi-channel H-bridge motor drivers (for example [TI DRV89xx-Q1](https://www.ti.com/lit/pdf/SLVAG33) **(vendor)**), high-side heater switches, NTC and Hall inputs, LIN/CAN transceiver *(illustrative)* | CAN FD or body LIN sub-bus, private LIN for occupant detection/seat sensors, local H-bridge and PWM outputs | Classic AUTOSAR or RTOS with NvM for memory profiles; UDS diagnostics | QM baseline; ASIL A/B candidate for anti-pinch and unintended motion *(illustrative)* | [ecus/seat-module](../../../ecus/seat-module/README.md) |
| **Lighting driver** | Power switching and dimming for exterior/interior lamps and LED modules; open-load/short detection, thermal protection, diagnostic feedback to BCM | Smart high-side/low-side switches and LED driver ICs (for example [ON Semiconductor NCV7755](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf) **(vendor)**), local MCU/LIN slave where intelligent | Body LIN sub-bus or CAN FD; local PWM and diagnostic feedback | LIN slave or bare-metal driver firmware; Classic AUTOSAR where integrated into an ECU | QM (lamp-out telltale is regulatory) *(assumption)* | [ecus/lighting-driver](../../../ecus/lighting-driver/README.md) |
| **Rain and light sensor** | Measures ambient illuminance and windshield moisture for automatic light control and rain-sensing wipers; reports sensor validity/diagnostics | Optical sensor with photodiode and infrared emitter, lens, ASIC or small MCU, LIN transceiver *(illustrative)* | Dedicated LIN sub-bus as slave of the BCM | Sensor firmware with LIN slave stack, filtering, plausibility and diagnostic reporting; no full Classic AUTOSAR stack required *(assumption)* | QM; SOTIF-relevant for sensing performance *(assumption)* | No dedicated folder; described on this page |
| **Latch switch** | Detects door/bonnet/boot latch fully latched, ajar, or open state for warning, locking logic and sleep/wake | Microswitch or Hall-effect sensor; optional smart-latch electronics with local LIN interface *(illustrative)* | Discrete hardwire to door module/BCM; LIN in a smart latch | None for a passive switch; small LIN slave stack for a smart latch *(assumption)* | QM to ASIL B depending on door-ajar warning HARA *(illustrative)* | No dedicated folder; described on this page |
| **Window motor** | Bi-directional window or sunroof motion with position feedback and current-based anti-pinch; stall and thermal protection | Brushed DC or brushless motor, Hall sensor/encoder, H-bridge driver with current sense, gear and regulator *(illustrative)*; anti-pinch motor control requires current and position sensing ([Microchip anti-pinch application note](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [TI SLYA089](https://www.ti.com/lit/pdf/SLYA089)) **(vendor)** | Driven locally by H-bridge/PWM and current-sense feedback from the door module; optional integrated LIN smart motor | None inside the motor, or small LIN slave firmware where the motor electronics are integrated | Contributes to ASIL A/B anti-pinch function *(illustrative)* | No dedicated folder; described on this page |
| **Mirror motor** | Mirror glass adjust, power fold, heater control, position feedback | DC or stepper motors, potentiometer or Hall position sensor, heater element, H-bridge drive *(illustrative)* | Local H-bridge/PWM from door module or LIN smart mirror | None or small LIN slave firmware *(assumption)* | QM *(assumption)* | No dedicated folder; described on this page |
| **Seat motor** | Seat axis, lumbar, massage and fan movement with position feedback and stall detection | Brushed DC motors, Hall sensors/encoders, H-bridge driver, gearbox *(illustrative)*; body motor position sensing covered in [TI SLYA089](https://www.ti.com/lit/pdf/SLYA089) **(vendor)** | Local H-bridge/PWM from seat module; optional integrated LIN node | None inside the motor or small integrated driver firmware *(assumption)* | Contributes to ASIL A/B anti-pinch and unintended-motion protection where allocated *(illustrative)* | No dedicated folder; described on this page |
| **HVAC panel** | Climate control panel: temperature setpoint, blower, mode, defrost, recirculation requests; displays climate state | Panel MCU or LIN slave controller, buttons/touch controls, illumination, LIN/CAN transceiver *(illustrative)* | HVAC LIN sub-bus to HVAC control/BCM; CAN FD in some architectures | LIN slave/bare-metal firmware or Classic AUTOSAR if integrated into a body ECU *(assumption)* | QM *(assumption)* | No dedicated folder; described on this page |
| **Zone controller** | Shared zonal gateway and power node: terminates body CAN FD and LIN segments, routes to the Ethernet backbone/HPC, distributes local power and coordinates sleep/wake and OTA distribution | Automotive gateway MCU/SoC, CAN FD and LIN transceivers, Automotive Ethernet PHY (for example [NXP TJA1101B](https://www.nxp.com/docs/en/data-sheet/TJA1101B.pdf) **(vendor)**), eFuses/smart power switches *(illustrative)*; zone controllers aggregate body loads and gateways ([Infineon/Continental zone control units](https://www.infineon.com/press-release/2023/infatv202303-080)) **(vendor)** | CAN FD, LIN, Automotive Ethernet (100BASE-T1 / 1000BASE-T1), local power outputs | Classic AUTOSAR gateway plus CAN/LIN network management; Adaptive AUTOSAR/POSIX on higher-integration zone controllers where Ethernet services, OTA or vehicle-state coordination are hosted ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)) **(normative; split is assumption)** | QM baseline; ASIL B for safety-related routing/signals if allocated *(illustrative)* | [ecus/zone-controller](../../../ecus/zone-controller/README.md) |

## 2. Component block diagram

The diagram shows how the 11 components attach to the CAN FD backbone, LIN sub-buses and the shared Ethernet backbone. Only body-owned links are shown; other domains attach through the central gateway/HPC.

```mermaid
flowchart TB
    subgraph CORE["Backbone and shared nodes"]
        HPC["Central gateway or HPC"]
        ZC["Zone controller - gateway and power"]
        BCM["BCM - body control module"]
    end

    subgraph NODES["Body CAN FD and LIN nodes"]
        DM["Door modules - FL FR RL RR"]
        SM["Seat modules - driver and passenger"]
        LD["Lighting drivers front and rear"]
        HVACP["HVAC panel"]
        RLS["Rain and light sensor"]
    end

    subgraph ACT["Sensors and actuators"]
        LATCH["Latch switch"]
        WM["Window motor"]
        MM["Mirror motor"]
        SEAT["Seat motor"]
        LAMPS["Lamps and lighting loads"]
        HVACLOAD["HVAC blower and damper actuators"]
    end

    HPC <-->|"Automotive Ethernet"| ZC
    ZC <-->|"CAN FD backbone"| BCM
    ZC <-->|"CAN FD backbone"| DM
    ZC <-->|"CAN FD backbone"| SM
    BCM <-->|"LIN sub-bus"| DM
    BCM <-->|"LIN sub-bus"| LD
    BCM <-->|"LIN sub-bus"| RLS
    BCM <-->|"LIN sub-bus"| HVACP
    DM <-->|"private LIN or hardwire"| LATCH
    DM -->|"H-bridge drive"| WM
    DM -->|"H-bridge drive"| MM
    SM -->|"H-bridge drive"| SEAT
    LD -->|"PWM and diagnostics"| LAMPS
    HVACP -->|"LIN or local"| HVACLOAD
```

The diagram is indexed with the other body diagrams in [diagrams/README.md](diagrams/README.md).

## 3. Network and interface summary

| Network / interface | Governing standard or specification | Typical body nodes | Engineering notes |
|---|---|---|---|
| CAN FD backbone | ISO 11898-1 data link layer and ISO 11898-2 high-speed physical layer ([ISO 11898-2 catalogue page](https://www.iso.org/standard/67244.html)) **(normative)** | BCM, door modules, seat modules, zone controller | Body frames carry lighting, lock, seat, climate and status signals; timeout and plausibility handling per `REQ-BODY-SYS-020`; bus-off recovery per `REQ-BODY-SYS-022`; partial networking for parked sleep |
| Body LIN sub-buses | ISO 17987 series, successor to the LIN 2.x / LIN 2.2A consortium specification ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html)) **(normative)** | Lighting drivers, rain/light sensor, HVAC panel, switch panels, door/seat LIN slaves | Single master (typically BCM), up to 20 kbit/s and 8-byte frames; LIN go-to-sleep and wake-up; physical-layer guidance in [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf) **(vendor)** |
| Private LIN and local links | ISO 17987 series / local hardwire ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html)) | Occupant detection, latch switches, smart motors, seat sensors | Local sensor/actuator clusters isolate low-level signals from the backbone; hardwire for wake and safety-critical feedback |
| HVAC LIN | ISO 17987 series ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html)) | HVAC panel, blower, damper actuators, cabin temperature sensors | Keeps climate HMI and actuators on a low-cost sub-bus; climate control logic may sit in BCM or a climate ECU *(assumption)* |
| Discrete hardwire and PWM | Vehicle electrical practice; ISO 16750-2 supply/electrical loads ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html)) | Latch switches, motor H-bridges, lamp drivers, wake lines, ignition/terminal signals | H-bridge PWM, current sense and wake lines stay local to the controlling module; protected against supply transients |
| Diagnostic transport | UDS ISO 14229-1 on CAN (ISO 15765-2), LIN (ISO 14229-7) and IP (ISO 13400-2) ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html); [ISO 13400-2](https://www.iso.org/standard/13400-2)) **(normative)** | External tester to zone controller, then CAN FD and LIN nodes | DoIP terminates at gateway/zone controller; UDSonLIN is routed through the LIN commander; diagnostic security applies to writes and routines |
| Automotive Ethernet | 100BASE-T1 / 1000BASE-T1 physical layers (IEEE 802.3bw/802.3bp); AUTOSAR SOME/IP and DoIP on higher layers ([AUTOSAR SOME/IP](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf)) **(normative)** | Zone controller to central gateway/HPC | Carries service-oriented traffic, OTA packages and diagnostic sessions; not a body LIN/CAN replacement at the edge |

## 4. ECU implementation folders

The ECU catalogue under `ecus/` owns the detailed ECU architecture, software components (SWCs), interfaces, use cases, requirements and traceability. Body ECUs with a dedicated folder:

| ECU folder | Scope | Entry link |
|---|---|---|
| `ecus/bcm/` | BCM architecture, lighting/access/wiper/body-state SWCs, interfaces and requirements trace | [BCM README](../../../ecus/bcm/README.md) |
| `ecus/door-module/` | Door module architecture, lock/window/mirror SWCs and anti-pinch handling | [Door module README](../../../ecus/door-module/README.md) |
| `ecus/lighting-driver/` | Lighting driver architecture, lamp switching, PWM dimming and load diagnostics | [Lighting driver README](../../../ecus/lighting-driver/README.md) |
| `ecus/seat-module/` | Seat module architecture, memory, heating/ventilation/massage, occupant detection and anti-pinch | [Seat module README](../../../ecus/seat-module/README.md) |
| `ecus/zone-controller/` | Zonal gateway and power node architecture, network routing, sleep/wake coordination | [Zone controller README](../../../ecus/zone-controller/README.md) |

The remaining six components (rain/light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel) are sensors, actuators or HMI panels without a dedicated ECU folder in this baseline. They are specified on this page and on the owning function pages; if one becomes a smart LIN node with its own firmware, add an ECU folder using the same template.

## 5. Reality cross-check

| Claim | Source | Notes |
|---|---|---|
| A body control module commonly integrates lighting, locking, wipers, mirrors, windows, seats and climate-related functions with multiple bus interfaces | [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) | Vendor application overview; accessed 2026-12-25 |
| Smart high-side and motor driver ICs provide load switching, current sensing and diagnostic feedback for lamps and body motors | [ON Semiconductor NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf); [TI DRV89xx-Q1 family](https://www.ti.com/lit/pdf/SLVAG33); [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089) | Vendor datasheets and application notes; accessed 2026-12-25 |
| Anti-pinch window control relies on motor current and position sensing to detect obstruction and reverse the motor | [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf); [TI SLYA089](https://www.ti.com/lit/pdf/SLYA089) | Vendor application notes; accessed 2026-12-25 |
| LIN sub-buses are single-master, low-cost networks for body sensors and actuators; UDSonLIN routes diagnostics through the LIN commander | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html); [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf); [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) | Normative standards plus vendor application note; accessed 2026-12-25 |
| Zone controllers act as gateway and power-distribution nodes that aggregate body loads and connect to higher-level compute | [Infineon and Continental zone control units press release](https://www.infineon.com/press-release/2023/infatv202303-080); [Bosch - The next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | Vendor/industry claims; accessed 2026-12-25 |
| Classic AUTOSAR and Adaptive AUTOSAR serve different body platform roles: deterministic CAN/LIN ECUs versus service-oriented zone/HPC nodes | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform); [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) | Normative platform specifications; role split is an engineering assumption; accessed 2026-12-25 |

## 6. Open questions

- Which body ECUs become pure LIN smart actuators versus CAN FD nodes in the target vehicle, and how does that change diagnostic coverage (UDSonLIN class III versus signal-based diagnostics)?
- How much body software moves from the BCM into the zone controller or central HPC, and which operating-system/hypervisor partition then hosts it?
- What is the required ASIL for powered door and seat motion, and which components are developed as ASIL-capable versus QM with hardware protection?
- Is a dedicated ECU folder needed for a smart HVAC panel, occupant-detection module or rain/light sensor in a later wave?
- Which supplier-specific motor and lamp driver devices are preferred, and what diagnostic thresholds and debounce times do their datasheets require?

See also the domain-level open questions in [README.md](README.md) and the scope assumptions in [01-scope.md](01-scope.md).

## References

1. [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) (accessed 2026-12-25)
2. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform); [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
3. [ISO 11898-2:2016 - CAN high-speed medium access unit](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html) (accessed 2026-12-25)
4. [ISO 14229-1:2026 - UDS Part 1](https://www.iso.org/standard/87962.html); [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html); [ISO 13400-2 - DoIP](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
5. [AUTOSAR SOME/IP Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) (accessed 2026-12-25)
6. [ON Semiconductor NCV7755 datasheet](https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf); [NXP TJA1101B 100BASE-T1 PHY datasheet](https://www.nxp.com/docs/en/data-sheet/TJA1101B.pdf) (accessed 2026-12-25)
7. [TI DRV89xx-Q1 family](https://www.ti.com/lit/pdf/SLVAG33); [TI SLYA089 - Position Sensing in Automotive Body Motors](https://www.ti.com/lit/pdf/SLYA089); [TI SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) (accessed 2026-12-25)
8. [Microchip application note doc7559](https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf) (accessed 2026-12-25)
9. [Infineon - Continental and Infineon collaborate on zone control units](https://www.infineon.com/press-release/2023/infatv202303-080); [Bosch - The next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) (accessed 2026-12-25)
10. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) (accessed 2026-12-25)
11. AutoEngResearch - [Body domain README](README.md), [scope and boundaries](01-scope.md), [body diagrams](diagrams/README.md)
