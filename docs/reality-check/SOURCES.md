# Source Register: Automotive Engineering Reality-Check

All sources below were accessed on **2026-12-25** for the AutoEngResearch web-reality research wave. Each source appears once, grouped under its primary topic; the **Topics** column lists all topics it supports.

## Evidence tiers and verification legend

- **Normative** - regulation, standard, or consensus specification that states requirements (e.g., FMVSS, UNECE regulations, ISO standards, AUTOSAR specifications, OMG specifications, LIN Consortium specification).
- **Vendor** - manufacturer or supplier product, datasheet, application note, or reference-design page. Statements are vendor claims or vendor-specific implementation facts, not regulatory requirements.
- **Industry** - industry body test protocol or rating scheme (e.g., Euro NCAP protocols).
- **Reference** - regulator guidance, open-source project documentation, tool documentation, academic paper, or repair-information site. Useful evidence, but not a requirement source.

**Fetch status:** "live" means the page was fetched during this research. "Internet Archive snapshot" means the cited URL was blocked (Cloudflare/403) to direct fetching, and its content was verified from an Internet Archive Wayback Machine capture of the same URL. "PDF extracted" means text was extracted from the downloaded PDF and checked against the cited claim. Where a page is JavaScript-only, only the page title/product name was verified.

## Topic key

| Topic | Short name |
|---|---|
| T1 | Body domain ECUs and architecture |
| T2 | Auto light control and lighting |
| T3 | Anti-pinch power windows |
| T4 | Access, keyless entry, walk-away locking, cybersecurity, software update |
| T5 | Diagnostics (UDS, DoCAN, DoIP, DTCs, AUTOSAR DCM/DEM) |
| T6 | AUTOSAR Classic vs Adaptive, middleware, OTA/UCM |
| T7 | ISO 26262 ASIL, mixed-criticality, hypervisors, SOTIF, zonal/HPC |
| T8 | ADAS domain controller |
| T9 | VCU and powertrain |
| T10 | Cockpit domain controller |
| T11 | SysML v2 and Mermaid / GitHub rendering |
| T12 | Git repository facts (Spec Kit, spec-kit-v-model) |

## T1 - Body domain ECUs and architecture

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-001 | Body control module (BCM) design resources - Texas Instruments | https://www.ti.com/solution/body-control-module-bcm | 2026-12-25 | T1 | Vendor | Live; BCM solution overview lists LDOs, CAN/LIN, limp-home functionality, high-side switches, open-load/short-circuit detection and relay/fuse replacement. |
| SRC-002 | TIDA034 - Open Load Detection and Limp Home Function in BCM - Texas Instruments | https://www.ti.com/lit/an/tida034/tida034.pdf | 2026-12-25 | T1, T2, T5 | Vendor | Live PDF extracted; reference design detects bulb currents above 10 A and LED currents above 5 mA, notes most HSS cannot detect below 300 mA, and describes a hardware limp-home signal. |
| SRC-003 | SLYA089 - Position Sensing in Automotive Body Motors - Texas Instruments | https://www.ti.com/lit/pdf/SLYA089 | 2026-12-25 | T1, T3 | Vendor | Live PDF extracted; November 2024 application brief on Hall/magnetic position sensing in door, sliding-door, window, mirror and seat motor modules; no anti-pinch algorithm claim. |
| SRC-004 | LIN Specification Package Revision 2.2A - LIN Consortium | https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf | 2026-12-25 | T1 | Normative | Live PDF extracted; 194 pages, dated 2010-12-31, "LIN Specification Package Revision 2.2A", LIN Consortium industry specification. |
| SRC-005 | AUTOSAR Classic Platform - AUTOSAR | https://www.autosar.org/standards/classic-platform/ | 2026-12-25 | T1, T6 | Normative | Live; describes Classic Platform basic-software layering, RTE, software components and ARXML methodology. |
| SRC-006 | AUTOSAR Foundation - AUTOSAR | https://www.autosar.org/standards/foundation/ | 2026-12-25 | T1, T6 | Normative | Live; Foundation enforces interoperability between AUTOSAR platforms and contains common requirements and protocol specifications; page listed R26-11 as current release on access date. |
| SRC-007 | CAN FD Protocol - Bosch Semiconductors | https://www.bosch-semiconductors.com/products/ip-modules/can-protocols/can-fd/ | 2026-12-25 | T1 | Vendor | Live; states CAN FD is standardized as ISO 11898-1:2015, switches bit rate inside a frame with new data-length coding, and controllers also support Classical CAN. |
| SRC-008 | ISO 11898-1:2015 Road vehicles - CAN - Part 1: Data link layer and physical signalling - ISO | https://www.iso.org/standard/63648.html | 2026-12-25 | T1 | Normative | Internet Archive snapshot; ISO catalogue title confirmed; ISO blocks direct automated access. |
| SRC-009 | TCAN1042-Q1 automotive CAN FD transceiver - Texas Instruments | https://www.ti.com/product/TCAN1042-Q1 | 2026-12-25 | T1 | Vendor | Live; meets ISO 11898-2:2016 and ISO 11898-5:2007, supports classic CAN and 2 Mbps CAN FD, with 5 Mbps on G options. |
| SRC-010 | Zonal SDK - Vector Informatik | https://www.vector.com/en/product/zonal-sdk/ | 2026-12-25 | T1, T7 | Vendor | Live; pre-integrated development kit for Zone Controller Unit (ZCU) development, including embedded software, deployment and remote access. |
| SRC-011 | EB zoneo in-vehicle network solutions - Elektrobit | https://www.elektrobit.com/products/ecu/eb-zoneo/ | 2026-12-25 | T1, T10 | Vendor | Live; product line page for in-vehicle network software (Ethernet switches, gateways, CAN/LIN/FlexRay/Ethernet communication modules). |

## T2 - Auto light control and lighting

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-012 | 49 CFR 571.108 / FMVSS No. 108, Lamps, reflective devices, and associated equipment - U.S. eCFR / NHTSA | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108 | 2026-12-25 | T2 | Normative | Section content confirmed via eCFR Versioner API XML; the official federal lighting-equipment standard. |
| SRC-013 | UNECE 1958 Agreement addenda, Regulations 41-60 (includes UN Regulation No. 48) - UNECE | https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60 | 2026-12-25 | T2 | Normative | Internet Archive snapshot; lists UN R48 Rev.14 (08 series) "Installation of lighting and light-signalling devices"; live UNECE blocked by Cloudflare. |
| SRC-014 | UNECE 1958 Agreement addenda, Regulations 141-160 (R148, R149, R150, R155, R156) - UNECE | https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-141-160 | 2026-12-25 | T2, T4, T6 | Normative | Internet Archive snapshot; page text confirms R148 Light Signalling Devices (LSD), R149 Road Illumination Devices (RID), R150 Retro-Reflective Devices (RRD), R155 cyber security and R156 software update. |
| SRC-015 | OPT3001-Q1 digital ambient light sensor - Texas Instruments | https://www.ti.com/product/OPT3001-Q1 | 2026-12-25 | T2 | Vendor | Live; automotive ambient light sensor product/datasheet page; component-level source for light sensing, not an auto-light-control standard. |
| SRC-016 | NCV7755 octal high-side driver datasheet - onsemi | https://www.onsemi.com/pdf/datasheet/ncv7755-d.pdf | 2026-12-25 | T2, T5 | Vendor | Live PDF extracted; 8 high-side channels, two internal PWM generators for LEDs, bulb in-rush pulses, open-load OFF/ON diagnostics, limp-home mode and SPI fault reporting. |
| SRC-017 | SLVAG33 - DRV89xx-Q1 Open Load Detection (OLD) application guide - Texas Instruments | https://www.ti.com/lit/pdf/slvag33 | 2026-12-25 | T2, T5 | Vendor | Live PDF extracted; documents OLD false alarms under PWM active freewheeling, sleep-wake OLD behaviour and low-current open-load detection on a multi-channel driver. |

## T3 - Anti-pinch power windows

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-018 | 49 CFR 571.118 / FMVSS No. 118, Power-operated window, partition, and roof panel systems - U.S. eCFR / NHTSA | https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118 | 2026-12-25 | T3 | Normative | Official eCFR section; text confirmed via eCFR API XML and cross-checked against live Cornell LII mirror; contains S5.1 100 N / rod-contact and S5.2 reopening options. |
| SRC-019 | UNECE 1958 Agreement addenda, Regulations 21-40 (includes UN Regulation No. 21) - UNECE | https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-21-40 | 2026-12-25 | T3 | Normative | Internet Archive snapshot; lists UN R21 "Interior fittings" Rev.2 with Amendments 1-3. |
| SRC-020 | UN Regulation No. 21 Rev.2 Amendment 2 (in force 31 January 2003) - UNECE | https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r021r2a2e.pdf | 2026-12-25 | T3 | Normative | Internet Archive snapshot PDF extracted; section 5.8 contains power-window auto-reversal requirements (100 N, 200-4 mm band, reopening options, 50 mm option). |

## T4 - Access, keyless entry, walk-away locking, cybersecurity, software update

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-021 | ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering - ISO/SAE | https://www.iso.org/standard/70918.html | 2026-12-25 | T4 | Normative | Internet Archive snapshot plus public preview PDF extracted; first edition 2021-08, clauses 5-15 objectives/provisions/work products, clause 15 TARA, supersedes SAE J3061:2016. |
| SRC-022 | ISO 24089:2023 Road vehicles - Software update engineering - ISO | https://www.iso.org/standard/77796.html | 2026-12-25 | T4, T6 | Normative | Internet Archive snapshot; abstract confirms organizational and project-level software update engineering requirements and recommendations, no prescribed technology. |
| SRC-023 | Cyber Security and Software Updating - UK Vehicle Certification Agency (VCA) | https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/ | 2026-12-25 | T4, T6 | Reference | Live; regulator guidance explaining UN R155/R156 as audit-based management-system approvals, EU application dates, and that only vehicle manufacturers can obtain R155 approval. |
| SRC-024 | UNECE 1958 Agreement addenda, Regulations 101-120 (includes UN Regulation No. 116) - UNECE | https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-101-120 | 2026-12-25 | T4 | Normative | Internet Archive snapshot; page text lists UN R116 "Anti-theft and alarm systems". |
| SRC-025 | Relay Attacks on Passive Keyless Entry and Start Systems in Modern Cars (Francillon, Danev, Capkun; IACR ePrint 2010/332) | https://eprint.iacr.org/2010/332.pdf | 2026-12-25 | T4 | Reference | Internet Archive snapshot PDF extracted; demonstrates wired/wireless physical-layer and UHF relay attacks, tested on 10 car models from 8 manufacturers, up to 50 m non-line-of-sight. |

## T5 - Diagnostics (UDS, DoCAN, DoIP, DTCs, AUTOSAR DCM/DEM)

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-026 | ISO 14229-1:2020 Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer - ISO | https://www.iso.org/standard/72439.html | 2026-12-25 | T5 | Normative | Internet Archive snapshot; ISO catalogue title and edition confirmed. |
| SRC-027 | ISO 15765-2:2016 Road vehicles - Diagnostic communication over CAN (DoCAN) - Part 2: Transport protocol and network layer services - ISO | https://www.iso.org/standard/66574.html | 2026-12-25 | T5 | Normative | Internet Archive snapshot; ISO catalogue title confirmed. |
| SRC-028 | ISO 13400-2:2019 Road vehicles - Diagnostic communication over Internet Protocol (DoIP) - Part 2: Transport protocol and network layer services - ISO | https://www.iso.org/standard/74785.html | 2026-12-25 | T5 | Normative | Internet Archive snapshot (ISO id 74785 confirmed); ISO catalogue title and edition confirmed. |
| SRC-029 | AUTOSAR CP SWS Diagnostic Communication Manager (DCM), R23-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf | 2026-12-25 | T5 | Normative | Live PDF extracted; 709 pages, document ID 18; Table 7.3 SWS_Dcm_01641 lists supported UDS services and Dcm-Dem interaction. |
| SRC-030 | AUTOSAR CP SWS Diagnostic Event Manager (DEM), R23-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf | 2026-12-25 | T5 | Normative | Live PDF extracted; 515 pages, document ID 19; DTC storage, UDS status byte bits, DTC groups, J2012_4/UDS DTC separation. |
| SRC-031 | UDS - Unified Diagnostic Services - ISO 14229 - Vector Informatik | https://www.vector.com/en/business-unit/testing-validation-diagnostics/diagnostics/standards-knowhow/uds/ | 2026-12-25 | T5 | Vendor | Live; vendor overview of UDS purpose, fault-memory read/delete and ECU flashing; cites ISO 14229-1:2006/2013 editions (older than ISO 14229-1:2020). |
| SRC-032 | OBD - On-Board Diagnostics - Vector Informatik | https://www.vector.com/en/business-unit/testing-validation-diagnostics/diagnostics/standards-knowhow/obd/ | 2026-12-25 | T5 | Vendor | Live; OBD overview naming SAE J1979 and SAE J2012 Digital Annexes and newer SAE J1979-2 / J1979-3. |
| SRC-033 | U0140 Lost Communication With Body Control Module DTC - OBD-Codes.com | https://www.obd-codes.com/u0140 | 2026-12-25 | T5 | Reference | Internet Archive snapshot; repair-information site stating U0140 is a generic powertrain code "Lost Communication With Body Control Module"; non-normative but consistent with generic SAE DTC naming. |

## T6 - AUTOSAR Classic vs Adaptive, middleware, OTA/UCM

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-034 | AUTOSAR Adaptive Platform - AUTOSAR | https://www.autosar.org/standards/adaptive-platform/ | 2026-12-25 | T6 | Normative | Live; describes Adaptive Applications running on ARA functional clusters for compute-intensive, high-bandwidth, service-oriented systems. |
| SRC-035 | AUTOSAR AP SWS Execution Management, R24-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_ExecutionManagement.pdf | 2026-12-25 | T6 | Normative | Live PDF extracted; 180 pages, document ID 721; process/Function Group execution and reporting of process execution state to Platform Health Management. |
| SRC-036 | AUTOSAR AP SWS Platform Health Management, R24-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf | 2026-12-25 | T6 | Normative | Live PDF extracted; 101 pages, document ID 851; Alive/Deadline/Logical supervision, hardware watchdog handling, notification to State Management. |
| SRC-037 | AUTOSAR AP SWS Update and Configuration Management, R24-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf | 2026-12-25 | T6 | Normative | Live PDF extracted; 180 pages, document ID 888; software package update/rollback via State Management, A/B partitions or backups, can update POSIX OS/kernel; R23-11 split UCM Master into Vehicle UCM. |
| SRC-038 | AUTOSAR AP SWS State Management, R24-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf | 2026-12-25 | T6 | Normative | Live PDF extracted; 129 pages, document ID 908; Machine/Function Group state handling and StateManagement-UCM UpdateRequest interface. |
| SRC-039 | MICROSAR Classic - Vector Informatik | https://www.vector.com/en/product/microsar-classic/ | 2026-12-25 | T6 | Vendor | Live; vendor AUTOSAR Classic basic-software stack page, including OTA/update, state management, ISO 26262 up to ASIL D claim and MICROSAR Hypervisor combination. |
| SRC-040 | MICROSAR Adaptive - Vector Informatik | https://www.vector.com/en/product/microsar-adaptive/ | 2026-12-25 | T6 | Vendor | Live; vendor Adaptive platform page for high-performance ECUs, POSIX OS support, SOME/IP and Signal2Service, OTA updates, ASIL D claim. |
| SRC-041 | AUTOSAR FO SOME/IP Protocol Specification, R22-11 - AUTOSAR | https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_SOMEIPProtocol.pdf | 2026-12-25 | T6 | Normative | Live PDF extracted; 71 pages, document ID 696; specifies SOME/IP format, message sequences and semantics, RPC/event notifications/serialization. |
| SRC-042 | Data Distribution Service (DDS) Specification Version 1.4 - Object Management Group | https://www.omg.org/spec/DDS/1.4/ | 2026-12-25 | T6 | Normative | Live; DDS specification page describing a Data-Centric Publish-Subscribe (DCPS) model for distributed application communication and integration. |
| SRC-043 | MICROSAR Connect Update Manager - Vector Informatik | https://www.vector.com/en/product/microsar-connect/update-manager/ | 2026-12-25 | T6 | Vendor | Live; vehicle-wide embedded update-manager product page with HPC distributed update support, separate from the AUTOSAR UCM functional cluster. |

## T7 - ISO 26262 ASIL, mixed-criticality, hypervisors, SOTIF, zonal/HPC

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-044 | ISO 26262-1:2018 Road vehicles - Functional safety - Part 1: Vocabulary - ISO | https://www.iso.org/standard/68383.html | 2026-12-25 | T7 | Normative | Internet Archive snapshot; Edition 2 (2018-12), catalogue title and series scope confirmed. |
| SRC-045 | ISO 26262-3:2018 Road vehicles - Functional safety - Part 3: Concept phase - ISO | https://www.iso.org/standard/68385.html | 2026-12-25 | T7 | Normative | Internet Archive snapshot; catalogue title confirmed (concept phase where HARA is performed). |
| SRC-046 | ISO 26262-6:2018 Road vehicles - Functional safety - Part 6: Product development at the software level - ISO | https://www.iso.org/standard/68388.html | 2026-12-25 | T7 | Normative | Internet Archive snapshot; catalogue title confirmed. |
| SRC-047 | ISO 26262-9:2018 Road vehicles - Functional safety - Part 9: ASIL-oriented and safety-oriented analyses - ISO | https://www.iso.org/standard/68391.html | 2026-12-25 | T7 | Normative | Internet Archive snapshot; catalogue title confirmed. |
| SRC-048 | ISO 21448:2022 Road vehicles - Safety of the intended functionality (SOTIF) - ISO | https://www.iso.org/standard/77490.html | 2026-12-25 | T7, T8 | Normative | Internet Archive snapshot; abstract defines SOTIF as absence of unreasonable risk due to functional insufficiencies and covers complex sensor/algorithm-driven functions and driving automation levels 1-5. |
| SRC-049 | QNX OS and OS for Safety - BlackBerry QNX | https://qnx.software/en/software/products-and-solutions/qnx-os-and-os-for-safety | 2026-12-25 | T7, T10 | Vendor | Live; vendor states QNX OS for Safety 8.0 is certified by TUV Rheinland to ISO 26262 ASIL D, IEC 61508 SIL3, IEC 62304 Class C and ISO/SAE 21434, with FS for Safety at ASIL B. |
| SRC-050 | QNX Hypervisor and Hypervisor for Safety - BlackBerry QNX | https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety | 2026-12-25 | T7, T10 | Vendor | Live; vendor states QNX Hypervisor for Safety 8.0 is pre-certified to ISO 26262 ASIL D, IEC 61508 SIL3 and IEC 62304 Class C, with VM isolation and safe-state transitions. |
| SRC-051 | QNX Hypervisor 8.0: Safety-Certified Virtualization (press release) - BlackBerry QNX | https://qnx.software/en/press-release/2026/qnx-hypervisor-8-0-for-safety-powers-the-industry-shift-toward-physical-ai-through-deterministic-safety-certified-virtualization | 2026-12-25 | T7 | Vendor | Live; GA dated 10 March 2026; states ISO 26262 ASIL D, IEC 61508 SIL 4 and IEC 62304 Class C (SIL 4 differs from the product page's SIL3; verify certificate scope). |
| SRC-052 | MICROSAR Hypervisor - Vector Informatik | https://www.vector.com/en/product/microsar-hypervisor/ | 2026-12-25 | T7 | Vendor | Live; standalone Type 1 hypervisor for microcontrollers with hardware virtualization, spatial/temporal isolation and ISO 26262 up to ASIL D claim. |
| SRC-053 | EB corbos Hypervisor (Adaptive AUTOSAR hypervisor) - Elektrobit | https://www.elektrobit.com/products/ecu/eb-corbos/hypervisor/ | 2026-12-25 | T7, T10 | Vendor | Live; product page title verified ("Adaptive AUTOSAR Hypervisor: EB corbos Hypervisor"); detailed body content not separately extracted. |

## T8 - ADAS domain controller

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-054 | ADAS domain controller design resources - Texas Instruments | https://www.ti.com/solution/adas-domain-controller | 2026-12-25 | T8 | Vendor | Live; lists safety diagnostics, high-power video/object processing and high/low-speed interfaces to sensor modules with or without processing; navigation covers camera, radar and in-cabin sensing. |
| SRC-055 | TDA4VM automotive processor - Texas Instruments | https://www.ti.com/product/TDA4VM | 2026-12-25 | T8 | Vendor | Live; dual Cortex-A72/C7x DSP/GPU SoC; functional safety compliant on select part numbers; MCU domain ASIL D/SIL3 vs main domain ASIL B/SIL2; TUV SUD ISO 26262 up to ASIL D; supports Linux, FreeRTOS, QNX, INTEGRITY, SafeRTOS, VxWorks, u-velOSity. |
| SRC-056 | Protocols - Euro NCAP | https://www.euroncap.com/protocols/ | 2026-12-25 | T8 | Industry | Live; Euro NCAP protocol hub lists Car safety protocols 2026-2028, 2025 and truck/van protocols. |
| SRC-057 | Safety Assist protocols - Euro NCAP | https://www.euroncap.com/safety-assist/ | 2026-12-25 | T8 | Industry | Live; lists current Safety Assist protocols: Safe Driving v10.4, Collision Avoidance v10.4.1, AEB Car-to-Car Test Protocol v4.3.1, LSS Test Protocol v4.3, SAS Test Protocol v2.0. |

## T9 - VCU and powertrain

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-058 | Hybrid, electric and powertrain systems - Texas Instruments | https://www.ti.com/en-us/applications/automotive/hev-ev-powertrain | 2026-12-25 | T1, T9 | Vendor | Live; covers BMS, traction inverter and motor control, VCU, OBC/DC-DC and thermal management; references an ASIL D safety-concept-assessed traction reference design (vendor claim). |
| SRC-059 | Vehicle control unit (VCU) design resources - Texas Instruments | https://www.ti.com/solution/vehicle-control-unit-vcu | 2026-12-25 | T9 | Vendor | Live; VCU overview and design requirements: high-speed communication with powertrain controllers, EV/HEV driving-mode coordination, and system redundancy for safety. |

## T10 - Cockpit domain controller

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-060 | Android Automotive OS (AAOS) documentation - Android Open Source Project / Google | https://source.android.com/docs/automotive | 2026-12-25 | T10 | Reference | Live; documents AAOS IVI, Vehicle HAL, Display Safety, SDV, dual-VM Android 17, VSIDL/SOME/IP, and separate safety monitor/DriverUI for cluster/camera views. |
| SRC-061 | Automotive Grade Linux (AGL) - Linux Foundation project | https://www.automotivelinux.org/ | 2026-12-25 | T10 | Reference | Live; collaborative open-source automotive software stack/connected-car project; AGL SoDeV reference platform for software-defined vehicles decouples software from hardware requirements. |
| SRC-062 | Automotive Embedded Software - QNX | https://qnx.software/en/industries/automotive | 2026-12-25 | T8, T10 | Vendor | Live; vendor states QNX SDP 8.0 and QNX Hypervisor are available in pre-certified ISO 26262 ASIL-D variants and used across infotainment, ADAS and domain controllers. |

## T11 - SysML v2 and Mermaid / GitHub rendering

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-063 | System Modeling Language (SysML) Specification Version 2.0 - Object Management Group | https://www.omg.org/spec/SysML/2.0/ | 2026-12-25 | T11 | Normative | Live; OMG SysML 2.0 specification page, general-purpose MBSE modeling language, normative machine-readable documents and v1-to-v2 transformation model. |
| SRC-064 | Flowchart Syntax - Mermaid documentation | https://mermaid.js.org/syntax/flowchart.html | 2026-12-25 | T11 | Reference | Live; quotes for special-character labels, HTML character entities, named shapes since v11.3.0; current docs shown as v13.0.0. |
| SRC-065 | State diagrams - Mermaid documentation | https://mermaid.js.org/syntax/stateDiagram.html | 2026-12-25 | T11 | Reference | Live; state machine syntax, stateDiagram-v2 accepted as backwards-compatible alias for stateDiagram, classDef limitations. |
| SRC-066 | Block Diagram Syntax - Mermaid documentation | https://mermaid.js.org/syntax/block.html | 2026-12-25 | T11 | Reference | Live; block diagrams with author-controlled layout and columns; current fetched v13 page uses `block columns N` syntax and contains no `block-beta` token. |
| SRC-067 | Creating diagrams - GitHub Docs | https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams | 2026-12-25 | T11 | Reference | Live; Mermaid renders in GitHub Issues, Discussions, PRs, wikis and Markdown files; docs advise checking the deployed Mermaid version with a `mermaid info` block and note third-party Mermaid plugins may produce errors. |
| SRC-068 | mermaid-js/mermaid release mermaid@13.0.0 - GitHub | https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4013.0.0 | 2026-12-25 | T11 | Reference | GitHub API verified; latest Mermaid release at access date was mermaid@13.0.0, published 2026-12-16. |

## T12 - Git repository facts (Spec Kit, spec-kit-v-model)

| Source ID | Title / Publisher | URL | Accessed | Topics | Trust tier | Notes |
|---|---|---|---|---|---|---|
| SRC-069 | github/spec-kit - GitHub | https://github.com/github/spec-kit | 2026-12-25 | T12 | Reference | GitHub API and README fetched; MIT, toolkit for Spec-Driven Development and other processes, extensions/presets/workflows/hooks/bundles/catalogs; latest release v1.5.1 published 2026-12-15. |
| SRC-070 | leocamello/spec-kit-v-model - GitHub | https://github.com/leocamello/spec-kit-v-model | 2026-12-25 | T12 | Reference | GitHub API and README fetched; MIT V-Model extension pack for Spec Kit, latest release/tag v0.7.2 (2026-05-21); 17 commands, 4 V-Model levels, 5 matrices, 8-stage gate; domain config options iec_62304, iso_26262, do_178c; compliant vs hybrid mode warning. |
| SRC-071 | spec-kit-v-model CHANGELOG at tag v0.7.2 - leocamello/spec-kit-v-model | https://raw.githubusercontent.com/leocamello/spec-kit-v-model/v0.7.2/CHANGELOG.md | 2026-12-25 | T12 | Reference | Live raw file at tag; v0.7.2 (dated 2026-05-17 in changelog) states "No new commands. No new features. No new functionality" and covers packaging, .extensionignore, handoff docs and template-overlay cleanup. |
