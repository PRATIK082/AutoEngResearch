# Glossary

Terms used across the handbook, in alphabetical order. Definitions are concise working definitions for automotive software engineering; standards are named where a term is formally defined, and source links are collected under [References](#references). For identifier syntax, see [Notation and conventions](notation-and-conventions.md).

| Term | Definition | Reference |
|---|---|---|
| Adaptive AUTOSAR (AP) | AUTOSAR platform for high-performance, dynamically linked ECUs; it provides service-oriented communication (`ara::com`), a POSIX-based operating system interface and adaptive applications. | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform/) |
| ADAS | Advanced Driver Assistance Systems: features that assist or automate parts of driving, such as automatic emergency braking, lane keeping and adaptive cruise control. | General industry usage |
| ASIL | Automotive Safety Integrity Level per ISO 26262: `QM` or one of `A` to `D`, derived from a HARA's severity, exposure and controllability ratings, with `D` the highest integrity. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| AUTOSAR | AUTomotive Open System ARchitecture: a partnership standardising automotive software architecture, interfaces and methodology across Classic and Adaptive platforms. | [AUTOSAR](https://www.autosar.org/) |
| AUTOSAR Classic Platform (CP) | Statically configured AUTOSAR platform built on an AUTOSAR OS, RTE, BSW and SWCs for hard real-time ECUs. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| BCM | Body Control Module: an ECU hosting body functions such as exterior and interior lighting, locking, wipers and comfort loads, typically on CAN/LIN. | General industry usage |
| BSW | Basic Software: the AUTOSAR Classic layer of standardised system services, communication, diagnostics, memory and I/O drivers below the RTE. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| CAN | Controller Area Network (ISO 11898): a multi-drop, broadcast serial bus with bitwise arbitration for real-time in-vehicle communication. | General industry usage |
| CAN FD | CAN with Flexible Data-Rate: retains CAN arbitration while allowing payloads up to 64 bytes and a higher data-phase bit rate than Classical CAN. | General industry usage |
| CDD | Complex Device Driver: an AUTOSAR BSW module with direct hardware access for functionality that standard MCAL drivers do not cover, often used for timing-critical or safety-related I/O. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| DCM | Diagnostic Communication Manager: the AUTOSAR BSW module that handles diagnostic sessions, services (for example UDS) and security access on behalf of the ECU. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| DDS | Data Distribution Service: OMG publish-subscribe middleware with configurable quality of service for real-time, data-centric communication in distributed and Adaptive AUTOSAR/HPC systems. | [OMG DDS](https://www.omg.org/spec/DDS/) |
| DEM | Diagnostic Event Manager: the AUTOSAR BSW module that processes diagnostic events, debounces faults and manages DTC status and event memory. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| DoIP | Diagnostics over Internet Protocol (ISO 13400): transport of UDS diagnostic messages over IP/Ethernet. | General industry usage |
| DTC | Diagnostic Trouble Code: a coded identifier for a fault or diagnostic event, stored with status information and readable or clearable via UDS. | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| E2E protection | End-to-End protection: communication safety mechanisms, typically a CRC, sequence counter and data ID, that let receivers detect corruption, loss, repetition, insertion or delay of safety-related signals. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| E/E architecture | Electrical/Electronic architecture: the set of ECUs, sensors, actuators, power distribution and networks that implement vehicle functions. | General industry usage |
| ECU | Electronic Control Unit: an embedded controller with MCU/SoC, memory, I/O, network transceivers and software that implements one or more vehicle functions. | General industry usage |
| eFuse | Electronic fuse: a solid-state power switch that replaces a fuse or relay and offers programmable current limiting, switching and fault diagnostics to a controller. | General industry usage |
| Fault injection | Deliberate introduction of a fault (signal corruption, open/short, invalid value, message loss) during verification to test detection, reaction and recovery. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| FFI | Freedom From Interference: the ISO 26262 property that failures of one element do not violate the safety requirements of another, supported by spatial and temporal isolation and communication protection. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| FMEA | Failure Mode and Effects Analysis: a systematic review of component failure modes and their effects; the `HAZ` tables in V-model specs follow an FMEA-style layout. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| Gateway | An ECU or software function that routes and translates signals or services between buses and domains, optionally enforcing firewalls or intrusion detection. | General industry usage |
| gPTP | generalized Precision Time Protocol (IEEE 802.1AS): the Ethernet/TSN time-synchronisation profile used to give distributed ECUs a common time base. | [IEEE 802.1AS](https://standards.ieee.org/ieee/802.1AS/7104/) |
| HARA | Hazard Analysis and Risk Assessment (ISO 26262-3): identifies hazardous events, rates severity, exposure and controllability, and derives safety goals with ASILs. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| HIL | Hardware-in-the-Loop: a verification setup in which real ECU hardware is connected to a real-time simulation of the vehicle or plant for functional, fault-injection and timing tests. | General industry usage |
| HPC | High-Performance Computer: a central compute ECU, typically an SoC running a hypervisor with a rich OS or Adaptive AUTOSAR, hosting ADAS, infotainment or cross-domain functions. | General industry usage |
| HS-CAN | High-Speed CAN (ISO 11898-2): the differential CAN physical layer used for real-time vehicle networks such as powertrain, chassis and body backbones. | General industry usage |
| HSM | Hardware Security Module: an isolated on-chip security subsystem that stores keys, accelerates cryptography and supports secure boot and secure communication. | General industry usage |
| ISO 26262 | The road-vehicles functional safety standard (parts 1 to 12); it defines the safety lifecycle, HARA, ASILs and requirements for development, verification, production and operation. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| ISO 21448 (SOTIF) | Road-vehicles Safety of the Intended Functionality standard; it addresses unreasonable risk from functional insufficiencies and foreseeable misuse when no malfunction is present. | [ISO 21448](https://www.iso.org/standard/77490.html) |
| ISO/SAE 21434 | Road-vehicles cybersecurity engineering standard; it defines a lifecycle risk-management framework from concept through decommissioning and is aligned with UNECE R155/R156. | [ISO/SAE 21434](https://www.iso.org/standard/70918.html) |
| Limp-home mode | A degraded operating mode that preserves a safe minimum level of function after a fault, often with reduced performance and a telltale or DTC. | General industry usage |
| LIN | Local Interconnect Network: a low-cost single-wire master-slave bus (up to 20 kbit/s) for switches, sensors and small actuators in body and comfort subsystems. | General industry usage |
| MCAL | Microcontroller Abstraction Layer: the AUTOSAR BSW drivers that isolate upper software layers from MCU-specific peripherals such as ADC, PWM, SPI, CAN and flash. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| MCU | Microcontroller Unit: a single-chip controller with CPU core(s), embedded memory and peripherals used for real-time ECU functions. | General industry usage |
| OBD | On-Board Diagnostics: legislated diagnostic monitoring and reporting (for example OBD-II) for emissions-related systems and fault codes, distinct from OEM UDS diagnostics. | General industry usage |
| OTA | Over-the-Air update: remote delivery, installation and activation of vehicle software over wireless connectivity, typically staged through a gateway and update master with rollback and security controls. | General industry usage |
| PMIC | Power Management IC: a companion device that provides regulated voltage rails, supply sequencing and voltage or temperature monitoring for an MCU, SoC or sensor. | General industry usage |
| QM | Quality Management: the ISO 26262 classification for items or requirements with no assigned safety goal or ASIL; quality processes still apply. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| RTE | Runtime Environment: the AUTOSAR Classic middleware that implements communication between SWCs, and between SWCs and BSW, according to the configured mapping. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| Safe state | A state of an item or function, defined for a safety goal, in which risk is acceptable when a fault occurs. | [ISO 26262-1](https://www.iso.org/standard/68383.html) |
| SBC | System Basis Chip: an ECU companion IC combining power supplies, bus transceiver(s), watchdog and wake/sleep control. | General industry usage |
| Secure boot | A boot process that verifies the authenticity and integrity of firmware, typically using a hardware root of trust, before execution is allowed. | [ISO/SAE 21434](https://www.iso.org/standard/70918.html) |
| SecOC | Secure Onboard Communication: an AUTOSAR mechanism that adds message authentication codes and freshness values to bus messages to protect authenticity and integrity against spoofing and replay. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| SIL | Software-in-the-Loop: verification in which ECU application software runs in a host simulation without real ECU hardware. | General industry usage |
| SOME/IP | Scalable service-Oriented MiddlewarE over IP: an AUTOSAR service-oriented protocol for remote procedure calls, events and fields over IP, with SOME/IP-SD handling service discovery. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| SOTIF | Safety Of The Intended Functionality: the absence of unreasonable risk due to hazards caused by functional insufficiencies or foreseeable misuse of the intended functionality. | [ISO 21448](https://www.iso.org/standard/77490.html) |
| SWC | Software Component: an AUTOSAR application unit with defined ports and behaviour; handbook pages use IDs like `SWC-BCM-LIGHT` and cover responsibilities, ports, state machines, requirements and tests. | [AUTOSAR CP](https://www.autosar.org/standards/classic-platform/) |
| SysML v2 | OMG Systems Modeling Language, version 2: a standard with a textual notation and API for modelling structure, behaviour, requirements and verification; formal models live under `diagrams/sysml/`. | [OMG SysML 2.0](https://www.omg.org/spec/SysML/2.0/) |
| T-Box | Telematics Box or Telematics Control Unit: an ECU with cellular connectivity for emergency call, remote services, data and OTA transport; an externally reachable, cybersecurity-relevant interface. | General industry usage |
| UCM | Update and Configuration Master: the Adaptive AUTOSAR functional cluster that receives update packages and orchestrates installation, activation, rollback and configuration, with a UCM Master coordinating UCM instances across the vehicle. | [AUTOSAR AP](https://www.autosar.org/standards/adaptive-platform/) |
| UDS | Unified Diagnostic Services (ISO 14229): the application-layer diagnostic protocol used by testers to control ECUs, read and clear DTCs, access data, run routines, unlock security access and reprogram firmware. | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| VCU | Vehicle Control Unit: the supervisory ECU in electrified vehicles that arbitrates torque requests, charging and operating states across powertrain and battery components. | General industry usage |
| Zonal architecture | An E/E architecture that groups ECUs by physical vehicle zone; zone controllers aggregate local I/O and connect to a central backbone and/or HPC instead of using one ECU per function. | General industry usage |
| ZCU | Zone Controller Unit: an ECU located in a vehicle zone that connects local sensors and actuators (via LIN, CAN or private links) and bridges them to the central Ethernet backbone; it may host body or chassis functions. | General industry usage |

## References

All links accessed 2026-12-25.

| Source | URL |
|---|---|
| ISO 26262-1:2018, Road vehicles - Functional safety | https://www.iso.org/standard/68383.html |
| ISO 21448:2022, Road vehicles - Safety of the intended functionality | https://www.iso.org/standard/77490.html |
| ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering | https://www.iso.org/standard/70918.html |
| ISO 14229-1:2020, Unified diagnostic services (UDS), Part 1 | https://www.iso.org/standard/72439.html |
| AUTOSAR Classic Platform | https://www.autosar.org/standards/classic-platform/ |
| AUTOSAR Adaptive Platform | https://www.autosar.org/standards/adaptive-platform/ |
| OMG Data Distribution Service (DDS) | https://www.omg.org/spec/DDS/ |
| OMG Systems Modeling Language (SysML) v2.0 | https://www.omg.org/spec/SysML/2.0/ |
| IEEE 802.1AS (gPTP) | https://standards.ieee.org/ieee/802.1AS/7104/ |
