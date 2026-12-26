# Connectivity Domain

> **Status:** Draft for review (2026-12-25).
> **Naming:** In this page **TCU** means *telematics control unit* (also called T-Box, connectivity control unit, or CCU). It is not the transmission control unit used in the powertrain domain.
> **Conventions:** **normative** = standard or regulation clause; **vendor** = datasheet or supplier claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. Sources were accessed 2026-12-25.

## 1. Domain Scope and Boundaries

### 1.1 What the domain owns

The connectivity domain owns everything that moves data, voice, and safety messages between the vehicle and the outside world, and the in-vehicle functions that depend on that link:

- **Telematics control unit (TCU / T-Box / CCU):** the in-vehicle connectivity ECU, its power modes, and its vehicle-side software platform.
- **Cellular 4G/5G (Uu):** LTE and 5G NR radio access, network registration, roaming, APN/QoS management, and the 3GPP cellular stack.
- **GNSS:** satellite positioning and time (GPS, Galileo, GLONASS, BeiDou, QZSS), including multi-band receivers and position quality reporting.
- **Wi-Fi and Bluetooth/BLE:** in-vehicle hotspot (AP mode), client mode for service/update offload, hands-free pairing, and local diagnostics.
- **V2X:** direct short-range radio (C-V2X PC5 / LTE-V2X / NR-V2X, or DSRC / ITS-G5) and the V2X message layer (ETSI CAM/DENM, SAE J2735 BSM), including signing and verification.
- **eCall and bCall:** 112-based emergency eCall, private/third-party service (TPS) eCall, breakdown call (bCall), the Minimum Set of Data (MSD), callback handling, and the eCall backup battery.
- **OTA connectivity:** the vehicle's download path to the OEM update backend, and the connectivity-side hand-off to the vehicle update manager (campaign execution is owned by the OTA platform; see [OTA platform](../../03-platform/ota/README.md)).
- **Cloud services connectivity:** secure outbound sessions to OEM/TSP backends for remote services, telemetry, fleet data, remote diagnostics, and certificate lifecycle.
- **eSIM / eUICC:** embedded SIM, profile provisioning and switching, and subscription identity.

### 1.2 What the domain does not own

- **Powertrain transmission control:** the powertrain domain's TCU (transmission control unit) is a different ECU.
- **Infotainment HMI and apps:** cluster, display, navigation UI, media, and phone projection belong to the infotainment domain. The TCU provides connectivity and call audio paths; it does not own the HMI.
- **OTA campaign backend and update policy:** campaign creation, targeting, approval, and rollback policy belong to the OTA platform and OEM backend. The TCU provides transport and vehicle-side connectivity.
- **ADAS actuation and V2X application decisions:** V2X warnings may inform ADAS/HMI, but braking, steering, and driver-assist decisions stay in ADAS/chassis. The connectivity domain transports, validates, and forwards messages.
- **Crash sensing and restraint deployment:** the airbag control unit (ACU) or crash sensor decides that a severe accident occurred and supplies the crash signal; the TCU consumes it to trigger eCall.
- **Vehicle network gateways:** the central gateway, zonal controllers, and HPC own in-vehicle routing; the TCU connects to them as a network node.
- **Off-board infrastructure:** PSAPs, cellular networks, OEM clouds, V2X PKI/SCMS, and eSIM provisioning servers are external systems that define interfaces to the vehicle.

### 1.3 Operating conditions that shape the domain

- **Key-off / parked:** the TCU sleeps to protect the 12 V battery and wakes on network paging, SMS, a timer, or an in-vehicle event. Quiescent-current targets are OEM-specific and not published as a single industry number **(assumption)**.
- **Driving:** remote services and diagnostics must not distract the driver or disturb safety functions; invasive diagnostic routines and software installation must be gated by vehicle state.
- **Post-crash:** main power may be lost or the antenna may be damaged. The eCall chain must survive a severe deceleration and run from a backup battery; EU type-approval tests the backup power supply after a high-severity deceleration test ([Delegated Regulation (EU) 2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), Annex X; amended by [(EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng)).
- **Network environment:** coverage gaps, cross-border roaming, and the planned phase-out of 2G/3G networks in the EU between 2025 and 2030 ([Delegated Regulation (EU) 2024/1180](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng)).
- **Regional radio and V2X context:** 5.9 GHz V2X deployment differs by market. In the EU, Implementing Decision (EU) 2020/1426 harmonises the 5.875-5.935 GHz ITS band for road and urban rail ITS (road ITS has priority below 5.915 GHz; 5.915-5.925 GHz is limited to infrastructure-to-vehicle) and the approach is technology-neutral, with ITS-G5 deployed under C-Roads and ETSI specifications for C-V2X direct communication ([Decision (EU) 2020/1426](https://eur-lex.europa.eu/eli/dec_impl/2020/1426/oj/eng); [C-Roads roadmap](https://www.c-roads.eu/fileadmin/user_upload/www-c-roads-eu/07_Public_documents/2024/C-ROADS_C-ITS_Roadmap_v1.0.pdf)). A 2019 EU C-ITS delegated regulation did not enter into force after a Council objection ([European Commission CCAM page](https://transport.ec.europa.eu/transport-themes/smart-mobility/cooperative-connected-and-automated-mobility-ccam_en)). In the US, the FCC is transitioning 5.9 GHz ITS from DSRC to C-V2X. See the Reality Cross-Check.
- **Thermal and EMC:** the TCU typically sits in the cabin, under a seat, in the boot, or in a dedicated telematics bay; antennas are exposed to weather and crash damage. EMC compliance is a type-approval matter (UNECE R10 EMC is the usual reference) **(normative reference)**.

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical Examples | Interfaces / Networks |
|---|---|---|---|
| Telematics control unit (TCU / T-Box / CCU) | ECU | Bosch CCU / Connectivity Hub, Ficosa TCU, OEM-integrated TCU; 4G LTE Cat 4/6 or 5G NR, optional C-V2X ([Bosch CMS brochure](https://www.bosch-softwaretechnologies.com/media/documents/downloads/cms_brochure.pdf); [Ficosa TCU](https://www.ficosa.com/products/advanced-communication-systems/communication-modules-tcu/)) **(vendor)** | Cellular Uu, GNSS RF, V2X PC5, Wi-Fi/BT RF, CAN FD, LIN, Automotive Ethernet 100BASE-T1 / 1000BASE-T1, audio (I2S or analog), private links to modem/audio codec |
| Cellular modem / network access device | Component / software stack | LTE or 5G NR modem, integrated modem + application processor or discrete modem; eCall-capable cellular module | 3GPP Uu (LTE/5G NR), SIM/eUICC interface, PCIe/USB/serial to host, IMS/SIP for NG-eCall |
| eUICC / eSIM (MFF2) and optional removable SIM | Secure element / identity | Soldered eUICC, consumer or M2M/IoT profile; GSMA SGP.02 (M2M), SGP.22 (consumer), SGP.32 (IoT) ([GSMA eSIM specs](https://www.gsma.com/solutions-and-impact/technologies/esim/esim-specification)) **(normative family)** | ISO/IEC 7816-style SIM interface to modem, over-the-air profile management through SM-DP+/SM-DS, SM-SR (SGP.02), or eIM + IPA (SGP.32) |
| GNSS receiver | Receiver / sensor | Multi-constellation, multi-band receiver (GPS, Galileo, GLONASS, BeiDou, QZSS); EU 112 eCall receivers must be compatible with Galileo and EGNOS ([Regulation (EU) 2015/758](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng)) **(normative)** | GNSS RF from antenna (active antenna with LNA), UART or SPI to TCU, optional PPS/time pulse; RF diagnostics for open/short/antenna disconnection |
| V2X module / on-board unit (OBU) | ECU submodule or companion ECU | LTE-V2X PC5 (3GPP Release 14/15), NR-V2X (Release 16+), or ITS-G5 / DSRC (IEEE 802.11p-based); V2X HSM for signing | PC5 sidelink at 5.9 GHz, Uu for certificate provisioning, Ethernet/SOME/IP to ADAS and TCU, GNSS input, 2x V2X antenna (typically) |
| Antenna system | Component | Cellular primary + diversity/MIMO antennas, GNSS antenna, V2X antennas, Wi-Fi/BT antennas, combined shark-fin or glass-mounted modules; FAKRA or mini-coax connectors | Coaxial RF to TCU/modem, GNSS LNA bias, optional antenna diagnostics; antenna disconnection is monitored by eCall self-test ([2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), Annex I) **(normative)** |
| Vehicle Ethernet gateway / central gateway / HPC | ECU | Central gateway, zonal controller, or HPC acting as DoIP edge node and service router | Automotive Ethernet (100BASE-T1, 1000BASE-T1), CAN FD / LIN downstream, SOME/IP service discovery, DoIP (ISO 13400-2) |
| Backup battery | Component | NiMH or lithium-ion backup cell for eCall, separate or shared with other loads ([Ficosa TCU](https://www.ficosa.com/products/advanced-communication-systems/communication-modules-tcu/)) **(vendor)** | Charging and monitoring by TCU, power switch to modem/audio; self-test and state-of-charge monitoring; EU Annex X performance test **(normative)** |
| HSM / secure element | Security component | On-chip SHE, EVITA Light/Medium/Full HSM, external secure element for TLS keys; eUICC as secure element | Internal bus to host CPU, key slots, secure boot, crypto services; V2X HSM must handle signing at message rate |
| SOS button and eCall telltale | Switch / indicator | Dedicated overhead or console SOS button with guard; eCall failure warning lamp/message | Hardwired discrete input to TCU, status output to instrument cluster/HMI |
| Crash signal source (ACU / crash sensor) | Sensor / ECU | Airbag control unit crash and severity signal, or dedicated crash sensor | CAN signal plus a dedicated hardwire path is used on some TCUs ([Ficosa TCU](https://www.ficosa.com/products/advanced-communication-systems/communication-modules-tcu/)) **(vendor)** |
| Microphone and speaker path | Input / output | Hands-free microphone, front speakers, eCall audio path with echo cancellation and gain control | Analog or I2S/audio bus; TCU mixing/priority logic; acoustic test in EU verification ([2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng)) **(normative)** |
| Off-board backends | External systems | Cellular operators, OEM cloud / TSP, PSAP (112 or private), V2X PKI/SCMS, eSIM provisioning (SM-DP+, eIM), OTA backend | Cellular Uu and internet; SIP/IMS, HTTPS/TLS, MQTT, DoIP/HTTP-based remote diagnostics, SCMS enrollment and certificate requests |

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning ECU (typical) | Safety relevance |
|---|---|---|---|
| Remote services | Remote lock/unlock, remote status readout (doors, windows, tyre pressure, EV state of charge), remote climate/pre-conditioning, vehicle finder (horn/lights), remote start where permitted, geofence and stolen-vehicle tracking, remote service authorisation | TCU with BCM, VCU/BMS, and gateway via vehicle network | QM for most convenience services; remote lock/unlock and immobiliser-related functions are security-critical. ASIL is assigned by the OEM HARA **(assumption)** |
| Emergency call (eCall / bCall / iCall) | Crash-triggered automatic 112 eCall, manual SOS eCall, third-party service eCall (TPS eCall), bCall/roadside assistance, MSD generation and transmission, eCall callback window, eCall self-test and occupant warning, backup-power operation, audio path | TCU (eCall application); ACU supplies crash signal; PSAP terminates the call | High: life-safety emergency function. ASIL by OEM HARA; the eCall chain is commonly treated as safety-related and often managed in the QM to ASIL B range **(assumption)**. Compliance is regulatory, not only ISO 26262 |
| Diagnostics over IP and remote diagnostics | DoIP edge/routing, UDS transport over IP, remote DTC readout, remote data logging, remote routine execution, log upload, SOVD API access | Gateway/HPC as DoIP edge node; TCU as remote access path; target ECUs as UDS servers | QM **(assumption)**; must be gated so diagnostic routines do not interfere with safety functions while driving |
| OTA download and vehicle-side distribution | Connect to OTA backend, authenticate vehicle package, download/resume, integrity verification, hand-off to UCM/V-UCM or flashing adapter, progress and result reporting, RXSWIN update reporting | TCU or HPC/OTA master; AUTOSAR Adaptive UCM/V-UCM or platform update manager | QM for the download transport; the update campaign can affect safety-related ECUs, so R156 safety conditions and rollback are mandatory **(normative)** |
| Vehicle-to-cloud data | Telemetry collection and batching, usage and fleet data, predictive-maintenance data, crash notification to private service, eCall-adjacent data with consent rules, certificate and health reporting | TCU, with gateway/HPC for vehicle data collection | QM **(assumption)**; privacy and data-protection relevance |
| V2X safety messaging | Broadcast own position/speed/event (CAM, BSM), receive and validate other stations (CAM, DENM, BSM, SPAT/MAP), sign/verify with IEEE 1609.2 or ETSI security, forward warnings to ADAS/HMI, misbehaviour reporting | V2X module/OBU; TCU may host or integrate it; ADAS consumes warnings | QM as an advisory warning source; higher if a driving function depends on V2X **(assumption, set by ADAS HARA)** |
| Hotspot and local connectivity | Wi-Fi access point for passengers, Wi-Fi client for updates/offload, Bluetooth hands-free and BLE, client/connection management, data-cap enforcement ([Bosch CTP3 TCU manual](https://manuals.plus/bosch/ctp3na-telematic-control-unit-manual)) **(vendor)** | TCU (connectivity); head unit for user interface | QM **(assumption)** |
| Network and eSIM management | PLMN selection, roaming steering, fallback across RATs, connectivity monitoring, APN/QoS, eSIM profile enable/disable/switch, emergency call network selection | TCU modem stack and eSIM client | Supports eCall reliability; QM on its own **(assumption)** |
| Time and position services | GNSS position, velocity, and time; time distribution to vehicle; position quality and fallback (dead reckoning or last valid fix) | GNSS receiver / TCU | QM; position accuracy matters for eCall MSD and V2X |

## 4. Software Platform Choices

Real TCUs combine a rich application processor with a real-time vehicle-network path. A common pattern is Linux or Android Automotive for connectivity services, containers for OEM/TSP applications, Classic or Adaptive AUTOSAR for vehicle-network and update services, and a safety-certified RTOS or hypervisor partition for the eCall path **(assumption based on published vendor architectures)**.

| Platform / component | Typical use in connectivity | Why it is chosen | Notes and sources |
|---|---|---|---|
| Linux (Yocto-based or vendor distribution) | Main TCU application OS: modem management, eSIM client, cloud agents (TLS, MQTT, HTTPS), OTA downloader, container runtime, diagnostics | Rich networking and TLS/crypto ecosystem, container reuse, fast feature delivery | Bosch CMS TCUs are described as "Linux + AUTOSAR" with containerised architecture ([Bosch CMS brochure](https://www.bosch-softwaretechnologies.com/media/documents/downloads/cms_brochure.pdf)) **(vendor)** |
| Adaptive AUTOSAR | Service-oriented middleware (SOME/IP, E2E protection), diagnostics, state management, Update and Configuration Management (UCM / V-UCM) on the HPC or TCU | POSIX-based, supports OTA, SOME/IP, and dynamic service communication in software-defined vehicles | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [UCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) **(normative)** |
| Classic AUTOSAR | Vehicle-network co-processor or gateway MCU: CAN/CAN FD stack, partial networking, network management, UDS on CAN, signal gatewaying to the application CPU | Deterministic real-time signalling, mature CAN stack, low-power wake handling | Bosch TCU2 uses a co-processor for vehicle communication ([Bosch C-Hub TCU2 user guide](https://manuals.plus/m/8041c7d0d5038ee31da674215b4dff2761213ef02303889b34fb046ec9d1da65_optim.pdf)) **(vendor)** |
| QNX OS for Safety / QNX Hypervisor for Safety | Safety-critical eCall partition, audio/emergency call management, mixed-criticality consolidation with a Linux or Android guest | Real-time microkernel, domain isolation, pre-certified safety variants | QNX states ISO 26262 ASIL D pre-certification for QNX OS for Safety and QNX Hypervisor for Safety ([QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety); [QNX automotive](https://qnx.software/en/industries/automotive)) **(vendor)** |
| Android Automotive OS | Head-unit or cockpit guest; hotspot UI, phone integration, map/voice UI consuming TCU connectivity | Large app ecosystem and HMI framework | Normally not the eCall safety path; typically isolated from the emergency call partition **(assumption)** |
| Hypervisor | Partitioning the TCU or HPC SoC into an eCall/safety VM and a Linux/Android rich VM | Fault and timing isolation on shared hardware; lets eCall survive a rich-OS crash or reboot | QNX Hypervisor for Safety supports Linux/Android/QNX guests ([QNX product brief](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf)) **(vendor)** |
| SHE / EVITA HSM / secure element | Secure boot, key storage, TLS and V2X crypto acceleration, eUICC | Root of trust in hardware, protects keys from software attacks | [AUTOSAR SHE TR](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecureHardwareExtensions.pdf) (secure boot, key protection, but not tamper-resistant); [EVITA](https://evita-project.org/Publications/AEHR10.pdf) Light/Medium/Full HSM classes |
| eUICC and remote SIM provisioning | Headless profile provisioning and switching for vehicles | No physical SIM swap; fleet management of subscriptions across markets | SGP.02 (M2M, server push via SM-SR), SGP.22 (consumer, user-driven), SGP.32 (IoT: eIM + IPA, designed for headless devices) ([GSMA eSIM](https://www.gsma.com/esim/about)) **(normative family)** |

Related platform pages: [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [Middleware](../../03-platform/middleware/README.md), [HPC](../../03-platform/hpc/README.md), [Diagnostics](../../03-platform/diagnostics/README.md), and [OTA](../../03-platform/ota/README.md).

## 5. Safety, Security, Diagnostics, and Update Concerns

### 5.1 Safety

- **UNECE R144 (Accident Emergency Call Systems, AECS):** covers Accident Emergency Call Components (AECC), Accident Emergency Call Devices (AECD) for M1 and N1 vehicles, and vehicles with an AECS. It entered into force on 19 July 2018 and was described by UNECE as the first UN regulation dealing with vehicle connectivity ([UNECE R144 text](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf); [UN Treaty status](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf); [UNECE press](https://unece.org/transport/press/new-un-regulation-automatic-emergency-call-system-road-traffic-accidents-will)) **(normative)**.
- **EU 112 eCall type-approval:** Regulation [(EU) 2015/758](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng) requires 112-based eCall for new types of M1 and N1 vehicles from 31 March 2018. Manufacturers must demonstrate automatic triggering in a severe accident detected by vehicle sensors or processors, a manual trigger designed to avoid mishandling, occupant warning on a critical failure that disables eCall, permanently installed equipment, and GNSS receivers compatible with Galileo and EGNOS. TPS eCall is permitted in addition, subject to EN 16102:2011 **(normative)**.
- **Detailed technical requirements:** Delegated Regulation [(EU) 2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng) sets test procedures for crash durability, audio, GNSS, self-test/monitoring, privacy, and backup power **(normative)**.
- **Next-generation eCall over packet-switched networks (4G/5G):** Delegated Regulation [(EU) 2024/1180](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng) amends 2015/758 because operators plan to phase out 2G/3G between 2025 and 2030. It references EN 16072:2022 (a 2025 edition has since been published), EN 16062:2023 until 31 December 2025 and CEN/TS 17184:2022 (IMS packet-switched HLAP) from 1 January 2026, EN 16454:2023 until 31 December 2025 and CEN/TS 17240:2018 from 1 January 2026, and EN 15722:2020 for the MSD. It also states that from 1 January 2027 certificates of conformity for new vehicles approved after 31 March 2018 are not valid unless those vehicles comply with the packet-switched eCall specifications **(normative)**.
- **Emergency call reliability and monitoring:** Annex I of 2017/79 lists the items monitored by the eCall self-test: eCall ECU hardware and logic, external mobile network antenna connected, mobile network device working, external GNSS antenna connected, GNSS receiver working, crash control unit connected, no bus communication failures, SIM present (where a removable SIM is used), and power source connected with sufficient charge ([2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), Annex I) **(normative)**.
- **Battery backup:** Annex X of 2017/79 requires the eCall system or STU to be operable for at least 5 minutes in voice communication, followed by 60 minutes in call-back mode (idle, registered in the network), followed by at least another 5 minutes in voice communication, after the main power source is disconnected and after a high-severity deceleration test ([2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng), Annex X). From 1 January 2027, national authorities must refuse new type approvals where the back-up power supply does not meet Annex X ([2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng)) **(normative)**.
- **Call data and timing:** The pan-European MSD is defined in EN 15722:2020 using ASN.1 and unaligned PER encoding ([EN 15722:2020](https://standards.iteh.ai/catalog/standards/cen/97c4077a-afec-4978-b5af-8b159a97d296/en-15722-2020)) **(normative)**. In circuit-switched eCall, the MSD is sent through the 3GPP in-band modem over the voice channel; it must not exceed 140 bytes and should typically reach the PSAP within 4 seconds of end-to-end connection ([3GPP TS 26.267](https://www.etsi.org/deliver/etsi_ts/126200_126299/126267/17.00.00_60/ts_126267v170000p.pdf)) **(normative)**. In NG-eCall over IMS, the MSD is carried as a MIME body in the SIP INVITE, acknowledged by the PSAP, and can be updated mid-call through a SIP INFO request ([RFC 8147](https://www.rfc-editor.org/rfc/rfc8147.html)) **(normative)**. EN 16072:2025 defines pan-European eCall operating requirements, including handling when voice connection is not possible ([CEN-CENELEC](https://www.cencenelec.eu/news-events/news/2025/eninthespotlight/2025-04-28-en-16072-2025-on-pan-european-ecall-system)) **(normative)**.
- **Other markets:** China published mandatory standard GB 45672-2025 for an on-board accident emergency call system on 25 April 2025, effective 1 July 2027 ([SAMR standard page](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=30D2F4EB80147EE58252FDC80357BE9F)); M1 new vehicle types are reported as mandatory from 1 July 2027, N1 new types from 1 February 2028, with later dates for all new vehicles ([InterRegs summary](https://www.interregs.com/articles/spotlight/319/new-chinese-standard-on-onboard-accident-emergency-call-systems-published)) **(industry summary of a normative standard)**.
- **ISO 26262 context:** eCall is an emergency function, but ISO 26262 ASIL is not assigned by a connectivity standard; the vehicle HARA must assign the ASIL for the loss or malfunction of the emergency call path, for false triggers, and for remote functions that act on the vehicle **(assumption)**. Functional safety design typically uses independence from the infotainment guest, a dedicated audio path, a backup battery, watchdog supervision, and an end-to-end-protected crash signal **(assumption/practice)**.
- **SOTIF:** interfaces with ADAS are the main SOTIF relevance: V2X warnings and GNSS position are advisory inputs whose performance limitations (occlusion, spoofing, message loss) must be handled by the consuming ADAS function **(assumption)**.
- **Degradation and safe state:** if the modem, eSIM, antenna, or backup battery fails, the eCall system warns the occupant, stores a DTC, and keeps the remaining chains available; if cellular registration fails, the eCall application retries call setup across available networks while the backup battery permits. Remote services and OTA are shed first under low voltage to protect eCall readiness **(assumption/practice)**.

### 5.2 Security

- **ISO/SAE 21434:2021** specifies engineering requirements for cybersecurity risk management over the concept, development, production, operation, maintenance, and decommissioning of road-vehicle E/E systems, including components and interfaces. It defines processes and a common language, does not prescribe specific technologies, and the standard's own scope notes that systems external to the vehicle (for example back-end servers) can be considered but are not in its scope ([ISO](https://www.iso.org/standard/70918.html); [SAE](https://www.sae.org/standards/content/isosae21434); [ISO/SAE 21434 preview](https://cdn.standards.iteh.ai/samples/70918/9c85ee86ba1945fe845ac38711773665/ISO-SAE-21434-2021.pdf)) **(normative)**.
- **UNECE R155** requires a Cybersecurity Management System (CSMS) covering development, production, and post-production, and a vehicle-type risk assessment considering the threats in Annex 5. R155 entered into force on 22 January 2021; in the EU it has been mandatory for new vehicle types from 6 July 2022 and for all new vehicles from 7 July 2024 ([UNECE press](https://unece.org/media/transport/Vehicle-Regulations/press/352397); [RDW cybersecurity summary](https://www.rdw.nl/en/about-us/development-files/vehicle-digitalisation/cybersecurity); [R155 OJ text](https://eur-lex.europa.eu/eli/reg/2021/387/oj)) **(normative)**.
- **TCU as attack surface:** R155 Annex 5 Part A explicitly lists threats to communication channels including spoofing of V2X cooperative awareness messages and GNSS messages, Sybil attacks, code injection or data manipulation through communication channels, man-in-the-middle and session hijacking, replay attacks (for example downgrade of ECU software through a gateway), eavesdropping, denial of service and black-hole attacks, privilege escalation, and malicious V2X (CAM/DENM) or diagnostic messages ([R155 consolidated Annex 5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005)) **(normative)**. Annex 5 Part B lists corresponding mitigations, including verifying authenticity and integrity of received messages, hardware security modules for key storage, access control, confidentiality protection for transmitted data, and denial-of-service detection and recovery **(normative)**.
- **Practical TCU attack surface** **(assumption/practice):** cellular internet-facing services (Uu), Wi-Fi hotspot and client mode, Bluetooth/BLE, V2X PC5 broadcast from untrusted peers, GNSS radio, OTA channel and signing infrastructure, remote diagnostic APIs, DoIP/UDS diagnostic access, eSIM profile management, USB/debug ports, and cloud backends. Each entry point needs authentication, input validation, rate limiting, and logging.
- **Secure boot and key storage:** AUTOSAR SHE provides a hardware key store, AES engine, and secure boot that verifies a bootloader before control is handed to application code, with defined sanctions when verification fails; the specification explicitly does not claim tamper resistance and is not a replacement for a TPM or smart card ([AUTOSAR SHE](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecureHardwareExtensions.pdf)) **(normative)**. EVITA defines Light, Medium, and Full HSM classes; the Full HSM adds asymmetric hardware for V2X signature creation and verification ([EVITA](https://evita-project.org/Publications/AEHR10.pdf)) **(normative/design)**. A realistic TCU chain is immutable boot ROM -> HSM-verified bootloader -> verified OS/containers, with eCall keys and V2X signing keys usable only after successful boot **(assumption/practice)**.
- **Certificate management:** cloud sessions use TLS with mutual authentication and per-vehicle certificates; OTA packages are signed and verified with offline/online key separation (see Uptane below); eSIM profiles are protected by GSMA eUICC certification and provisioning security; V2X uses IEEE 1609.2 certificates. In the North American SCMS, devices receive batches of short-lived pseudonym certificates, rotate them frequently, and misbehaviour detection can revoke message privileges ([SCMS overview](https://rosap.ntl.bts.gov/view/dot/65758/dot_65758_DS1.pdf); [IEEE 1609.2-2022](https://standards.ieee.org/ieee/1609.2/10258)) **(normative/design)**. Certificate renewal, expiry monitoring, revocation handling, and a trusted time source (GNSS time with RTC fallback) are core TCU services **(assumption/practice)**.
- **Diagnostic security:** ISO 13400-2:2025 covers both secured and unsecured diagnostic communication ([ISO 13400-2](https://www.iso.org/standard/13400-2)); in practice, remote diagnostic paths must authenticate the tester and backend, enforce role-based authorisation, gate routines by vehicle state, and keep an audit trail **(assumption/practice)**.
- **Privacy and data protection:** eCall privacy is regulated in detail by Annex VIII of 2017/79: an eCall IVS must not be traceable in normal operation (it must not be available, or must not automatically answer, after the eCall timer T9 of 1 hour expires), eCall log files must be deleted within 13 hours of initiating an eCall, at most the last three vehicle locations may be stored, there must be no exchange of personal data between the 112 eCall system and TPS/added-value services, and no 112 eCall log may be recorded in the TPS system ([2017/79 Annex VIII](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng)) **(normative)**. Telemetry and connected services must separately satisfy the GDPR ([Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj)) and regional data-protection rules, with purpose limitation, data minimisation, consent or other legal basis, retention limits, and transparency **(normative)**.

### 5.3 Diagnostics

- **UDS on IP:** ISO 14229-1 defines unified diagnostic services (session control, data read/write, DTC read/clear, routine control, download/upload, authentication/security access); ISO 14229-5:2022 specifies UDSonIP for diagnostic communication over IP ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 14229-5:2022](https://www.iso.org/standard/76882.html)) **(normative)**.
- **DoIP:** ISO 13400-2:2025 defines secured and unsecured diagnostic communication between a DoIP client and vehicle DoIP servers over TCP/UDP, including vehicle discovery, vehicle announcement, IP address assignment, and gateway requirements ([ISO 13400-2](https://www.iso.org/standard/13400-2)) **(normative)**. The external OBD-II Ethernet interface is defined in ISO 13400-3:2016 based on 100BASE-TX, including interface discovery and activation/deactivation ([ISO 13400-3](https://www.iso.org/standard/68424.html)) **(normative)**. The DoIP activation line is used by the tester to signal connection to the DoIP edge node ([Vector application note](https://cdn.vector.com/cms/content/know-how/_application-notes/AN-IND-1-026_DoIP_in_CANoe.pdf)) **(industry application note)**.
- **Service-oriented diagnostics:** ASAM SOVD (v1.0 released 2022) defines an HTTP/REST, JSON, and OAuth-based API for diagnosing HPCs, applications, and classic ECUs in remote, proximity, and in-vehicle scenarios, and for software updates; it was published as ISO 17978-3:2026, with ISO 17978-1:2026 covering general principles ([ASAM SOVD](https://www.asam.net/standards/detail/sovd); [ISO 17978-1](https://www.iso.org/standard/85133.html); [ISO 17978-3](https://www.iso.org/standard/86587.html)) **(normative/standard)**.
- **TCU diagnostic scope** **(assumption/practice):** the TCU is a UDS server on the vehicle network, and a DoIP-routable node where an Ethernet interface is present. Typical services used are 0x10 session control, 0x11 ECU reset, 0x22 read data by identifier, 0x27 security access and/or 0x29 authentication, 0x19 read DTC information, 0x14 clear DTC information, 0x2E write data by identifier, 0x31 routine control, 0x34/0x36/0x37 download and 0x85/0x28 DTC and communication control. The exact service set is OEM-specific.
- **DTC strategy and logs:** typical TCU DTC groups are eCall self-test failures (modem, mobile antenna, GNSS antenna, GNSS receiver, crash-control-unit link loss, power source, backup battery degraded), cellular registration/SIM/eUICC faults, GNSS signal or antenna faults, V2X certificate or signing faults, OTA download/verification faults, and configuration errors. Freeze-frame data typically captures network registration state, supply voltage, GNSS fix state, and last eCall attempt result **(assumption/practice)**; specific DTC numbers and snapshot contents are OEM-specific.
- **Periodic verification through the vehicle interface:** 2025/1871 adds verification, via an electronic vehicle interface, of MSD accuracy, eCall component and backup-battery condition, software integrity (version information, hash values, system configurations against reference data), and voice communication function using an audio echo and speaker test ([2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng)) **(normative)**.

### 5.4 Update

- **R156 and software update management:** UNECE R156 requires a Software Update Management System (SUMS) covering the auditable recording of software versions and integrity data, a unique RXSWIN (RX Software Identification Number) for type-approval-relevant software that is updated when that software changes and is easily readable in a standardised way via an electronic communication interface, at least through the OBD port, protection of update authenticity and integrity, verification that an OTA update conducted during driving does not impact safety, and confirmation of target vehicle compatibility and safe execution conditions ([R156 OJ text](https://eur-lex.europa.eu/eli/reg/2021/388/oj)) **(normative)**. R156 entered into force on 22 January 2021 ([UNECE press](https://unece.org/media/transport/Vehicle-Regulations/press/352397)) **(normative)**.
- **ISO 24089:2023** specifies software update engineering requirements and recommendations at organisational and project level for vehicles, systems, ECUs, infrastructure, update packages, and update campaigns; it is technology-neutral ([ISO 24089](https://www.iso.org/standard/77796.html)) **(normative support to R156)**.
- **Vehicle-side update architecture:** AUTOSAR Adaptive UCM installs, updates, removes, and reports software clusters on an Adaptive machine, verifies resources, validates the outcome, and provides rollback; V-UCM coordinates a campaign within the vehicle, interacts with the backend, authenticates the vehicle package, checks dependencies, informs the vehicle state manager of required safety conditions, dispatches packages to UCM or flashing adapters, and orchestrates activation and rollback ([UCM SWS](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf); [V-UCM SWS](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf)) **(normative)**.
- **A/B partitions and rollback:** A/B slot updates keep the running slot untouched while the inactive slot is written, so a failed boot or update can roll back to the previous slot ([Android A/B updates](https://source.android.com/docs/core/ota/ab)) **(vendor documentation)**. This is common for TCU/HPC operating systems; smaller vehicle ECUs may use a single bank with a recovery image **(assumption/practice)**.
- **Update security and rollback protection:** Uptane models an Image repository (offline keys) and a Director repository (online keys), requires full verification on primary ECUs and at least partial verification on secondaries, and by default rejects older metadata or images to prevent rollback attacks; deliberate rollback must be designed explicitly ([Uptane standard](https://uptane.org/docs/latest/standard/uptane-standard.html); [Uptane best practices](https://uptane.org/docs/latest/deployment/best-practices)) **(normative framework)**.
- **OTA connectivity constraints** **(assumption/practice):** download resumption over cellular, roaming data-cost control, park/ignition state and battery state-of-charge gating before installation, user notification/consent, timeouts, and a post-update eCall self-test. OTA of eCall-critical software must be fail-safe: an interrupted update must leave a working eCall system. The download path must not starve eCall or V2X traffic.

## 6. Key Requirement Categories

The ID examples below are **illustrative patterns only**; a `REQ-CONN-*` / `SCN-CONN-*` block is not yet allocated in the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), so no requirement records are defined in this README.

| Category | What belongs here | Example IDs (illustrative) |
|---|---|---|
| Functional | Remote services, automatic and manual eCall, MSD content and update, bCall/TPS eCall, callback handling, V2X transmit/receive, hotspot, eSIM profile switching, cloud data reporting | `REQ-CONN-REMOTE-001`, `REQ-CONN-ECALL-001`, `REQ-CONN-V2X-001` |
| Performance / timing | eCall call setup and MSD delivery, retry interval and retry duration, GNSS time-to-first-fix, cellular attach/registration time, remote command end-to-end latency, V2X message generation rate, OTA download resumption and throughput | `REQ-CONN-PERF-001` .. `REQ-CONN-PERF-0NN` |
| Safety | eCall availability after crash, backup-power runtime, self-test coverage and occupant warning, crash-signal integrity (E2E protection), independence from infotainment guest, safe-state behaviour, update inhibit conditions | `REQ-CONN-SAFE-001` .. `REQ-CONN-SAFE-0NN` |
| Security | Secure boot chain, HSM key storage and access policy, TLS/mTLS to cloud, update package signature verification, certificate lifecycle and revocation, V2X certificate rotation, debug-port lockout, intrusion detection and logging | `REQ-CONN-SEC-001` .. `REQ-CONN-SEC-0NN` |
| Privacy | Purpose limitation, consent/legal basis, data minimisation for telemetry and location, retention and deletion, eCall privacy rules (T9, 13 h logs, at most three locations, separation from TPS), anonymisation/pseudonymisation | `REQ-CONN-PRIV-001` .. `REQ-CONN-PRIV-0NN` |
| Diagnostics / configuration | UDS services and access control, DoIP configuration, DTCs and freeze frames, logging and log upload, remote diagnostic session rules, variant coding per market, RXSWIN reporting, eUICC state reporting | `REQ-CONN-DIAG-001` .. `REQ-CONN-DIAG-0NN` |
| Interface | CAN FD signals (crash, ignition, vehicle state), Ethernet/SOME/IP services, audio path priorities, antenna diagnostics, power-mode handshake, eSIM/modem interface | `REQ-CONN-IF-001` .. `REQ-CONN-IF-0NN` |
| Environmental / EMC | Temperature range, vibration, IP rating, EMC (for example UNECE R10), antenna performance, backup-battery ageing and cold-temperature margin, quiescent current | `REQ-CONN-ENV-001` .. `REQ-CONN-ENV-0NN` |

## 7. Key Scenario Categories

Each row below is a scenario category to be expanded into Given/When/Then scenario records following the playbook. Scenario IDs are illustrative patterns.

| Scenario (illustrative ID) | Trigger / preconditions | Expected behavior | Degradation / recovery |
|---|---|---|---|
| No network (`SCN-CONN-NET-001`) | Vehicle in an area with no registered PLMN for the home or partner networks | TCU reports "no service"; remote services remain pending or are rejected with a clear status; eCall remains armed and attempts emergency call setup when any PLMN becomes available | Retry with backoff while in use; no repeated wake storms when parked; eCall readiness is not disabled |
| eCall trigger (`SCN-CONN-ECALL-001`) | Airbag/ACU sends a severe-crash signal via CAN and hardwire; main power may be cut; or occupant presses SOS | eCall places an automatic or manual emergency call (with AIeC/MIeC indication), transmits the MSD, opens the voice path, and accepts a PSAP callback during the T9 window | Backup battery supplies at least the Annex X sequence; if registration fails, retry; if self-test fails, warn the occupant and store a DTC; when crash data is unavailable, transmit the MSD with the defined unavailable values |
| eCall manual trigger and misuse (`SCN-CONN-ECALL-002`) | Occupant presses the SOS button, including accidental presses while driving | Manual eCall is triggered with a validated press pattern or guard; AIeC/MIeC is signalled; voice path and MSD are sent | If cancelled before setup, return to armed and log; if the call is already set up, PSAP controls call clear-down |
| eCall self-test failure (`SCN-CONN-ECALL-003`) | GNSS antenna disconnected, modem fault, crash-control-unit link lost, or backup-battery degraded at wake-up | Occupant warning is presented; DTC and freeze frame are stored; eCall logs follow the retention rules | eCall uses remaining available functions; fault clears on next successful self-test and DTC history is retained |
| Roaming (`SCN-CONN-ROAM-001`) | Vehicle crosses a border; visited network available, home network not | TCU selects a visited PLMN; eCall uses emergency call handling with the eCall discriminator/URN appropriate to the network; data services follow roaming policy | Remote services may be limited by roaming agreements; data roaming is disabled or capped by policy; after return, re-select home PLMN |
| GNSS loss (`SCN-CONN-GNSS-001`) | Tunnel, urban canyon, jamming, or antenna failure removes the GNSS fix | TCU flags position as invalid/stale; eCall MSD uses the last known or dead-reckoned position with appropriate confidence/age; V2X uses the best available position | DTC set for persistent GNSS fault; GNSS time falls back to RTC/NTP; navigation warning shown in the consuming apps |
| V2X message handling (`SCN-CONN-V2X-001`) | Vehicle receives CAM/DENM/BSM traffic, including invalid signatures, expired certificates, duplicates, replayed messages, or a message flood | Only authentic, valid, non-expired messages are accepted; valid hazard events are rate-limited and forwarded to ADAS/HMI; own station broadcasts CAM/BSM at the configured rate and signs with a valid certificate | Misbehaviour evidence is logged or reported per SCMS policy; invalid messages are dropped without affecting eCall or other functions; flood conditions trigger rate limiting |
| Certificate expiry (`SCN-CONN-CERT-001`) | TLS client certificate, OTA verification certificate, or V2X pseudonym certificate expires or is revoked | Expired credentials are not used; cloud and V2X functions fail closed with a clear DTC; certificate renewal is requested over an available trusted channel | V2X stops signing new messages when no valid certificate remains; renewal is retried with exponential backoff; bootstrap provisioning restores service |
| eSIM profile failure or switch (`SCN-CONN-ESIM-001`) | No enabled profile, failed profile download, or an operator-initiated profile switch | TCU reports eSIM state; profile download retries; the previous working profile is retained where policy allows; emergency call readiness is preserved | Fallback profile or recovery APN; DTC and dealer service indication; no loss of the regulatory eCall configuration |
| Low voltage / key-off wake (`SCN-CONN-PWR-001`) | Battery voltage drops while parked or during cranking; remote wake request arrives while TCU sleeps | TCU wakes, serves the remote request within the timing budget, and returns to sleep; low-voltage conditions shed remote services and OTA first and preserve eCall backup charge | Wake debounce prevents repeated wake cycles; low-voltage DTC; after voltage recovery, services resume |
| OTA interrupted (`SCN-CONN-OTA-001`) | Network loss or power loss during download or installation; vehicle starts moving or battery state of charge falls below the threshold | Download resumes; installation does not start unless safety and power conditions are met; A/B slot keeps the previous software bootable | Bootloader rolls back on failed verification; the campaign reports failure to the backend; a post-update eCall self-test confirms readiness |
| Remote diagnostics session (`SCN-CONN-DIAG-001`) | Backend requests a remote diagnostic session while the vehicle is moving or an eCall is active | Session is rejected or restricted to read-only services; invasive routines and writes are blocked; the attempt is logged | After the vehicle is safely parked, the queued read-only job may run with authorisation and audit trail |
| Hotspot abuse (`SCN-CONN-HOT-001`) | Maximum Wi-Fi clients reached or unexpected traffic volume on the passenger hotspot | New clients are rejected; data cap policy applies; cellular bandwidth is reserved so that eCall and V2X are not starved | User notification via head unit; hotspot can be disabled without affecting telematics |

## 8. Domain-Level Diagrams

### 8.1 TCU context

```mermaid
flowchart LR
    subgraph OFF["Off-board"]
        NET["Cellular network 4G/5G"]
        CLOUD["OEM cloud and TSP services"]
        PSAP["PSAP 112 or private call centre"]
        PKI["V2X PKI / SCMS"]
        ESIM["eSIM provisioning SM-DP+ / eIM"]
        GNSS["GNSS constellations"]
        V2XPEER["Other vehicles and roadside units"]
    end

    subgraph VEH["Vehicle"]
        ANT["Antenna system"]
        TCU["TCU telematics control unit"]
        GW["Ethernet gateway / HPC"]
        ADAS["ADAS controller"]
        BODY["BCM body controller"]
        POWER["VCU / BMS powertrain"]
        HMI["Infotainment head unit"]
        ACU["Airbag control unit / crash sensor"]
        SOS["SOS button"]
        AUD["Microphone and speaker"]
        BAT["Backup battery"]
    end

    GNSS -->|"RF"| ANT
    NET <-->|"Uu"| ANT
    ANT <-->|"RF"| TCU
    TCU <-->|"SIP / IMS eCall"| PSAP
    TCU <-->|"TLS, HTTPS, MQTT"| CLOUD
    CLOUD <-->|"diagnostics and OTA"| TCU
    TCU -->|"certificate requests"| PKI
    ESIM -->|"profile management"| TCU
    TCU <-->|"PC5 V2X 5.9 GHz"| V2XPEER
    TCU <-->|"Automotive Ethernet"| GW
    GW <-->|"CAN FD / Ethernet"| BODY
    GW <-->|"CAN FD / Ethernet"| POWER
    GW <-->|"Ethernet / SOME/IP"| ADAS
    GW <-->|"Ethernet / audio"| HMI
    TCU -->|"validated V2X warnings"| ADAS
    ACU -->|"crash signal CAN and hardwire"| TCU
    SOS -->|"trigger"| TCU
    AUD <-->|"audio"| TCU
    BAT -->|"backup power"| TCU
```

### 8.2 Remote diagnostics path

```mermaid
sequenceDiagram
    autonumber
    participant T as Remote tester or backend
    participant C as OEM cloud diagnostic service
    participant U as TCU
    participant G as Central gateway DoIP edge
    participant E as Target ECU
    T->>C: Request remote diagnostic session for a VIN
    C->>C: Authorise role and purpose, check consent, start audit trail
    C->>U: Outbound TLS session with diagnostic job
    U->>U: Check vehicle state and eCall idle
    U->>G: DoIP routing activation over Automotive Ethernet
    G-->>U: Routing activation response
    U->>G: DoIP diagnostic message carrying a UDS request
    G->>E: Routed UDS request over CAN FD or Ethernet
    E-->>G: UDS positive response with data
    G-->>U: DoIP diagnostic message with response
    U-->>C: Result, DTC snapshot and log reference
    C-->>T: Diagnostic result
    Note over U,G: Moving vehicle, low voltage or active eCall blocks invasive routines
```

### 8.3 eCall state machine

```mermaid
stateDiagram-v2
    [*] --> STANDBY
    STANDBY --> SELF_TEST: ignition on or periodic wake
    SELF_TEST --> ARMED: all monitoring checks pass
    SELF_TEST --> DEGRADED: critical fault detected
    DEGRADED --> SELF_TEST: fault cleared or next wake
    ARMED --> ECALL_TRIGGERED: crash signal or SOS button
    ECALL_TRIGGERED --> MSD_SENT: call established and MSD delivered
    ECALL_TRIGGERED --> RETRY_WAIT: registration or call setup fails
    RETRY_WAIT --> ECALL_TRIGGERED: retry timer elapsed and power available
    MSD_SENT --> VOICE_CALL: voice channel active
    VOICE_CALL --> CALLBACK_WINDOW: call cleared down
    CALLBACK_WINDOW --> STANDBY: T9 timer one hour elapsed
```

### 8.4 OTA download and update path

```mermaid
flowchart TD
    BE["OEM OTA backend"] -->|"vehicle package and metadata"| TCU["TCU connected downloader"]
    TCU -->|"TLS, resumable download"| STORE["Local update storage"]
    STORE -->|"signature and dependency check"| UCM["UCM / V-UCM update manager"]
    UCM -->|"vehicle state and safety conditions"| VSM["Vehicle state manager"]
    VSM -->|"install permitted"| TARGET["Target ECU or HPC slot A/B"]
    TARGET -->|"result, version, RXSWIN"| UCM
    UCM -->|"campaign report"| BE
    TARGET -->|"boot failure"| ROLLBACK["Rollback to previous slot"]
    ROLLBACK -->|"restore and report failure"| UCM
```

## 9. Open Questions and Research Gaps

- **ID block:** which ID prefixes and number ranges should the playbook allocate for connectivity requirements and scenarios (`REQ-CONN-*`, `SCN-CONN-*`, or a different `<FUNC>` code set)? This blocks traceable requirement records and the traceability matrix.
- **NG-eCall transition:** which already-approved vehicles need hardware changes versus a software update to support IMS-based packet-switched eCall, and how do the 2024/1180 and 2025/1871 transitional provisions interact in each member state? The consolidated legal text and approval-authority guidance should be re-checked before using dates in a compliance plan.
- **GB 45672-2025 content:** this README relies on secondary summaries for the Chinese standard's network, retry, positioning, and platform requirements; the full standard text needs review before product requirements are derived.
- **UN R144 versus EU 2015/758:** the relationship between UN R144 approvals and EU type-approval in practice, and which markets accept R144 alone, needs confirmation from approval authorities.
- **V2X technology and PKI ownership:** how EU deployments will mix ITS-G5 and C-V2X, who operates the trust lists/SCMS for each OEM, and how certificate revocation is handled when a vehicle is offline for long periods.
- **eSIM control and compliance:** how emergency connectivity is guaranteed when eSIM profiles are managed by a third party, and whether SGP.32 becomes the automotive default over SGP.02 for new programmes.
- **ASIL allocation:** no public HARA data exists for the eCall chain, V2X warning path, or remote functions; each OEM must assign ASIL and safety goals. This handbook can only state the assumption.
- **Power budget:** quiescent current, wake latency, and backup-battery ageing/cold-temperature margins are not published as industry-wide targets; supplier data is needed to set verification limits.
- **Remote diagnostics and SOVD over cellular:** there is no single public standard for the cloud-to-vehicle remote session; authorisation model, consent, and logging practice remain OEM-specific.
- **GNSS spoofing/jamming detection:** R155 identifies GNSS spoofing as a threat, but no harmonised receiver-level detection performance requirement was identified.
- **Roaming and OTA cost:** OTA data-volume policy over roaming networks and the safety assessment for OTA during driving are OEM decisions; public evidence of accepted practice is thin.

## 10. Related Domains and Links

- [ADAS domain](../adas/README.md) - V2X warning consumers, GNSS position and time, ADAS domain controller Ethernet services.
- [Body domain](../body/README.md) - remote lock/unlock, lighting and climate requests, door/window status, sleep and wake coordination.
- [Powertrain domain](../powertrain/README.md) - remote start, EV state of charge and charging data via VCU/BMS; note the separate transmission control unit naming.
- [Chassis domain](../chassis/README.md) - vehicle motion state used to gate remote functions and diagnostics.
- [Infotainment domain](../infotainment/README.md) - head unit, hotspot UI, call audio, navigation and OTA user interaction.
- [Middleware platform](../../03-platform/middleware/README.md) - SOME/IP, DDS, service discovery, E2E protection.
- [OS and hypervisor platform](../../03-platform/os-and-hypervisor/README.md) - Linux, QNX, Adaptive AUTOSAR, hypervisor partitioning.
- [HPC platform](../../03-platform/hpc/README.md) - central compute hosting OTA master, remote diagnostics and V2X applications.
- [Diagnostics platform](../../03-platform/diagnostics/README.md) - UDS, DoIP, SOVD, diagnostic architecture.
- [OTA platform](../../03-platform/ota/README.md) - update campaigns, A/B slots, rollback, RXSWIN and R156.
- Spec Kit + V-Model playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and [domain template](../../../templates/domain-template.md).

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| 112 eCall is mandatory for new EU M1/N1 vehicle types from 31 March 2018, with automatic and manual triggering and Galileo/EGNOS-compatible receivers | [Regulation (EU) 2015/758](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng); [European Commission eCall page](https://transport.ec.europa.eu/transport-themes/smart-mobility/road/its-directive-and-action-plan/interoperable-eu-wide-ecall_en) | Normative; covers type-approval of new types, not retrofit of used cars. accessed 2026-12-25 |
| UN R144 entered into force on 19 July 2018 and covers AECC, AECD, and AECS; it is not the same instrument as EU 2015/758 | [UNECE R144](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf); [UN Treaty status](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf); [UNECE press release](https://unece.org/transport/press/new-un-regulation-automatic-emergency-call-system-road-traffic-accidents-will) | Normative; 57 parties listed in UN Treaty status. accessed 2026-12-25 |
| EU eCall must move to packet-switched 4G/5G (IMS) as 2G/3G networks are phased out between 2025 and 2030; from 1 January 2027 certificates of conformity for new vehicles approved after 31 March 2018 are not valid unless those vehicles comply with the packet-switched eCall specifications | [Delegated Regulation (EU) 2024/1180](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng); [RFC 8147](https://www.rfc-editor.org/rfc/rfc8147.html) | Normative EU regulation; RFC 8147 describes the SIP/IMS MSD transport. accessed 2026-12-25 |
| eCall backup power must support 5 minutes of voice, 60 minutes of call-back idle mode, and another 5 minutes of voice; new type approvals must meet Annex X from 1 January 2027 | [Delegated Regulation (EU) 2017/79](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng); [Delegated Regulation (EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) | Normative; test is performed after the high-severity deceleration test. accessed 2026-12-25 |
| eCall privacy rules prohibit auto-answer after T9 (1 hour), require eCall log deletion within 13 hours, limit stored locations to the last three, and forbid personal-data exchange with TPS services | [Commission Delegated Regulation (EU) 2017/79, Annex VIII](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng); [UK legislation mirror of Annex VIII](https://www.legislation.gov.uk/eur/2017/79/annex/VIII/2016-09-12/data.xht) | Normative. accessed 2026-12-25 |
| UNECE R155 and R156 entered into force on 22 January 2021; EU application started 6 July 2022 for new types and 7 July 2024 for all new vehicles | [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397); [RDW cybersecurity summary](https://www.rdw.nl/en/about-us/development-files/vehicle-digitalisation/cybersecurity); [R155 OJ text](https://eur-lex.europa.eu/eli/reg/2021/387/oj); [R156 OJ text](https://eur-lex.europa.eu/eli/reg/2021/388/oj) | Normative; both regulations are implemented in the EU through the type-approval framework. accessed 2026-12-25 |
| ISO/SAE 21434:2021 is a technology-agnostic cybersecurity risk-management standard for series-production road-vehicle E/E systems; back-end servers are outside its scope | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [SAE ISO/SAE 21434](https://www.sae.org/standards/content/isosae21434); [ISO/SAE 21434 preview](https://cdn.standards.iteh.ai/samples/70918/9c85ee86ba1945fe845ac38711773665/ISO-SAE-21434-2021.pdf) | Normative standard; scope wording checked in the published preview. accessed 2026-12-25 |
| R155 Annex 5 explicitly lists V2X/GNSS spoofing, man-in-the-middle, replay/downgrade, DoS, and malicious CAM/DENM or diagnostic messages as vehicle communication threats | [R155 consolidated text, Annex 5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005); [R155 OJ text](https://eur-lex.europa.eu/eli/reg/2021/387/oj) | Normative. accessed 2026-12-25 |
| US 5.9 GHz ITS transitions from DSRC to C-V2X (final rules effective 11 February 2025), while the EU harmonises the 5.875-5.935 GHz ITS band with a technology-neutral approach (road ITS priority below 5.915 GHz; 5.915-5.925 GHz limited to infrastructure-to-vehicle) and ITS-G5 deployments in C-Roads | [FCC 5.9 GHz Second Report and Order](https://www.federalregister.gov/documents/2024/12/13/2024-28980/use-of-the-5850-5925-ghz-band); [5GAA 5.9 GHz FAQ](https://5gaa.org/content/uploads/2025/02/faq-5.9-ghz.pdf); [Commission Implementing Decision (EU) 2020/1426](https://eur-lex.europa.eu/eli/dec_impl/2020/1426/oj/eng); [C-Roads roadmap](https://www.c-roads.eu/fileadmin/user_upload/www-c-roads-eu/07_Public_documents/2024/C-ROADS_C-ITS_Roadmap_v1.0.pdf) | Regulatory and industry sources; regional divergence confirmed. accessed 2026-12-25 |
| LTE-V2X PC5 chipsets, modules, OBUs, and RSUs have been commercially available since 2018; 5G-V2X Uu is based on 3GPP Release 15 | [5GAA C-V2X in action](https://5gaa.org/c-v2x-in-action) | Industry association claim (vendor/industry). accessed 2026-12-25 |
| DoIP (ISO 13400-2:2025) specifies both secured and unsecured diagnostic communication, and SOVD provides an HTTP/REST/JSON/OAuth diagnostic API published as ISO 17978-3:2026 | [ISO 13400-2](https://www.iso.org/standard/13400-2); [ASAM SOVD](https://www.asam.net/standards/detail/sovd); [ISO 17978-3](https://www.iso.org/standard/86587.html) | Normative standards. accessed 2026-12-25 |
| China's GB 45672-2025 on-board accident emergency call standard was published 25 April 2025 and takes effect 1 July 2027; M1 new types are reported mandatory from 1 July 2027 | [SAMR standard page](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=30D2F4EB80147EE58252FDC80357BE9F); [InterRegs summary](https://www.interregs.com/articles/spotlight/319/new-chinese-standard-on-onboard-accident-emergency-call-systems-published) | Publication/effective date from SAMR; model-category phase-in dates from an industry summary and still need the full standard text. accessed 2026-12-25 |
| GSMA defines separate eSIM remote provisioning architectures for M2M (SGP.02), consumer devices (SGP.22), and IoT devices (SGP.32 with eIM and IPA) | [GSMA eSIM specifications](https://www.gsma.com/solutions-and-impact/technologies/esim/esim-specification); [GSMA eSIM overview](https://www.gsma.com/esim/about) | Normative GSMA specifications. accessed 2026-12-25 |

## References

1. [UNECE Regulation No. 144 - Uniform provisions concerning the Accident Emergency Call Systems (AECS)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf) (accessed 2026-12-25)
2. [UN Treaty Collection - UN Regulation No. 144 status](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-144.en.pdf) (accessed 2026-12-25)
3. [UNECE press release - New UN regulation on automatic emergency call system for road traffic accidents](https://unece.org/transport/press/new-un-regulation-automatic-emergency-call-system-road-traffic-accidents-will) (accessed 2026-12-25)
4. [Regulation (EU) 2015/758 - eCall in-vehicle system type-approval](https://eur-lex.europa.eu/eli/reg/2015/758/2018-03-31/eng) (accessed 2026-12-25)
5. [Commission Delegated Regulation (EU) 2017/79 - detailed 112 eCall technical requirements and tests](https://eur-lex.europa.eu/eli/reg_del/2017/79/oj/eng) (accessed 2026-12-25)
6. [Commission Delegated Regulation (EU) 2024/1180 - packet-switched eCall standards](https://eur-lex.europa.eu/eli/reg_del/2024/1180/oj/eng) (accessed 2026-12-25)
7. [Commission Delegated Regulation (EU) 2025/1871 - eCall standards and back-up power requirements](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) (accessed 2026-12-25)
8. [European Commission - The interoperable EU-wide eCall](https://transport.ec.europa.eu/transport-themes/smart-mobility/road/its-directive-and-action-plan/interoperable-eu-wide-ecall_en) (accessed 2026-12-25)
9. [EN 15722:2020 - eCall minimum set of data (MSD)](https://standards.iteh.ai/catalog/standards/cen/97c4077a-afec-4978-b5af-8b159a97d296/en-15722-2020) (accessed 2026-12-25)
10. [CEN-CENELEC - EN 16072:2025 Pan-European eCall operating requirements](https://www.cencenelec.eu/news-events/news/2025/eninthespotlight/2025-04-28-en-16072-2025-on-pan-european-ecall-system) (accessed 2026-12-25)
11. [3GPP TS 26.267 - eCall in-band modem general description](https://www.etsi.org/deliver/etsi_ts/126200_126299/126267/17.00.00_60/ts_126267v170000p.pdf) (accessed 2026-12-25)
12. [RFC 8147 - Next-Generation Pan-European eCall](https://www.rfc-editor.org/rfc/rfc8147.html) (accessed 2026-12-25)
13. [SAMR - GB 45672-2025 On-board accident emergency call system](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=30D2F4EB80147EE58252FDC80357BE9F) (accessed 2026-12-25)
14. [InterRegs - New Chinese Standard on Onboard Accident Emergency Call Systems Published](https://www.interregs.com/articles/spotlight/319/new-chinese-standard-on-onboard-accident-emergency-call-systems-published) (accessed 2026-12-25)
15. [UN Regulation No. 155 (OJ 2021/387)](https://eur-lex.europa.eu/eli/reg/2021/387/oj) and [consolidated R155 text with Annex 5 (OJ L 2025/5)](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005) (accessed 2026-12-25)
16. [UN Regulation No. 156 (OJ 2021/388)](https://eur-lex.europa.eu/eli/reg/2021/388/oj) (accessed 2026-12-25)
17. [UNECE press release - Three landmark UN vehicle regulations enter into force](https://unece.org/media/transport/Vehicle-Regulations/press/352397) (accessed 2026-12-25)
18. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
19. [SAE International - ISO/SAE 21434](https://www.sae.org/standards/content/isosae21434) (accessed 2026-12-25)
20. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
21. [ETSI EN 302 637-2 - Cooperative Awareness Basic Service (CAM)](https://www.etsi.org/deliver/etsi_en/302600_302699/30263702/01.04.01_60/en_30263702v010401p.pdf) (accessed 2026-12-25)
22. [ETSI EN 302 637-3 - Decentralized Environmental Notification Basic Service (DENM)](https://www.etsi.org/deliver/etsi_en/302600_302699/30263703/01.03.01_60/en_30263703v010301p.pdf) (accessed 2026-12-25)
23. [IEEE 1609.2-2022 - Wireless Access in Vehicular Environments - Security Services](https://standards.ieee.org/ieee/1609.2/10258) (accessed 2026-12-25)
24. [USDOT - Security Credential Management System (SCMS) overview](https://rosap.ntl.bts.gov/view/dot/65758/dot_65758_DS1.pdf) (accessed 2026-12-25)
25. [USDOT - SCMS Technical Primer](https://rosap.ntl.bts.gov/view/dot/43635/dot_43635_DS1.pdf) (accessed 2026-12-25)
26. [FCC - Use of the 5.850-5.925 GHz Band, Second Report and Order](https://www.federalregister.gov/documents/2024/12/13/2024-28980/use-of-the-5850-5925-ghz-band) (accessed 2026-12-25)
27. [5GAA - 5.9 GHz Second Report and Order FAQ](https://5gaa.org/content/uploads/2025/02/faq-5.9-ghz.pdf) (accessed 2026-12-25)
28. [5GAA - C-V2X in action](https://5gaa.org/c-v2x-in-action) (accessed 2026-12-25)
29. [Commission Implementing Decision (EU) 2020/1426 - harmonised 5.9 GHz spectrum use for ITS](https://eur-lex.europa.eu/eli/dec_impl/2020/1426/oj/eng) (accessed 2026-12-25)
30. [European Commission - Cooperative, connected and automated mobility (CCAM)](https://transport.ec.europa.eu/transport-themes/smart-mobility/cooperative-connected-and-automated-mobility-ccam_en) (accessed 2026-12-25)
31. [C-Roads - C-ITS Roadmap v1.0](https://www.c-roads.eu/fileadmin/user_upload/www-c-roads-eu/07_Public_documents/2024/C-ROADS_C-ITS_Roadmap_v1.0.pdf) (accessed 2026-12-25)
32. [GSMA - eSIM Consumer and IoT Specifications](https://www.gsma.com/solutions-and-impact/technologies/esim/esim-specification) (accessed 2026-12-25)
33. [GSMA - What is eSIM for Consumer and IoT](https://www.gsma.com/esim/about) (accessed 2026-12-25)
34. [GSMA - SGP.02 Remote Provisioning Architecture for Embedded UICC v4.3](https://www.gsma.com/solutions-and-impact/technologies/esim/gsma_resources/sgp-02-remote-provisioning-architecture-for-embedded-uicc-technical-specification-v4-3) (accessed 2026-12-25)
35. [GSMA - SGP.32 eSIM IoT Technical Specification v1.3](https://www.gsma.com/solutions-and-impact/technologies/esim/gsma_resources/sgp-32-v1-3) (accessed 2026-12-25)
36. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) (accessed 2026-12-25)
37. [ISO 13400-3:2016 - DoIP wired vehicle interface based on IEEE 802.3](https://www.iso.org/standard/68424.html) (accessed 2026-12-25)
38. [ISO 14229-1:2026 - UDS application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
39. [ISO 14229-5:2022 - UDS on IP implementation](https://www.iso.org/standard/76882.html) (accessed 2026-12-25)
40. [Vector - DoIP in CANoe application note](https://cdn.vector.com/cms/content/know-how/_application-notes/AN-IND-1-026_DoIP_in_CANoe.pdf) (accessed 2026-12-25)
41. [ASAM - SOVD standard page](https://www.asam.net/standards/detail/sovd) (accessed 2026-12-25)
42. [ISO 17978-1:2026 - SOVD general information and basic principles](https://www.iso.org/standard/85133.html) (accessed 2026-12-25)
43. [ISO 17978-3:2026 - SOVD API](https://www.iso.org/standard/86587.html) (accessed 2026-12-25)
44. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
45. [AUTOSAR Adaptive Platform - Specification of Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) (accessed 2026-12-25)
46. [AUTOSAR Adaptive Platform - Specification of Vehicle Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) (accessed 2026-12-25)
47. [AUTOSAR - Specification of Secure Hardware Extensions](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecureHardwareExtensions.pdf) (accessed 2026-12-25)
48. [EVITA - Secure Automotive On-Board Electronics Network Architecture](https://evita-project.org/Publications/AEHR10.pdf) (accessed 2026-12-25)
49. [Uptane Standard 2.1.0](https://uptane.org/docs/latest/standard/uptane-standard.html) (accessed 2026-12-25)
50. [Uptane Best Practices - rolling back software](https://uptane.org/docs/latest/deployment/best-practices) (accessed 2026-12-25)
51. [Android - A/B seamless system updates](https://source.android.com/docs/core/ota/ab) (accessed 2026-12-25)
52. [QNX - QNX Hypervisor and Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) (accessed 2026-12-25)
53. [QNX - Automotive industries](https://qnx.software/en/industries/automotive) (accessed 2026-12-25)
54. [QNX - Hypervisor for Safety 8.0 product brief](https://qnx.software/content/dam/qnx-xwalk/pdf/product-briefs/qnx-hypervisor-for-safety-8-product-brief.pdf) (accessed 2026-12-25)
55. [Bosch - Connected Mobility Solutions brochure](https://www.bosch-softwaretechnologies.com/media/documents/downloads/cms_brochure.pdf) (accessed 2026-12-25)
56. [Bosch - Automotive connectivity hub](https://www.bosch-mobility.com/en/solutions/connectivity/automotive-connectivity-hub/) (accessed 2026-12-25)
57. [Bosch - C-Hub TCU2 user guide](https://manuals.plus/m/8041c7d0d5038ee31da674215b4dff2761213ef02303889b34fb046ec9d1da65_optim.pdf) (accessed 2026-12-25)
58. [Bosch - CTP3NA Telematic Control Unit manual](https://manuals.plus/bosch/ctp3na-telematic-control-unit-manual) (accessed 2026-12-25)
59. [Ficosa - TCU Telematic Control Unit](https://www.ficosa.com/products/advanced-communication-systems/communication-modules-tcu/) (accessed 2026-12-25)
60. [Regulation (EU) 2016/679 - General Data Protection Regulation](https://eur-lex.europa.eu/eli/reg/2016/679/oj) (accessed 2026-12-25)
61. [RDW - Cybersecurity and UN R155/R156 dates in Europe](https://www.rdw.nl/en/about-us/development-files/vehicle-digitalisation/cybersecurity) (accessed 2026-12-25)
62. [ISO/SAE 21434:2021 preview - scope and introduction](https://cdn.standards.iteh.ai/samples/70918/9c85ee86ba1945fe845ac38711773665/ISO-SAE-21434-2021.pdf) (accessed 2026-12-25)
