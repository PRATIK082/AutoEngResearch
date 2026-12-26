# Web Research Findings - AutoEngResearch Reality Check

Research wave: Wave C web-reality research. **All sources were accessed on 2026-12-25.** Source IDs in this file (`SRC-nnn`) resolve to full URLs, publishers, trust tiers and fetch status in [SOURCES.md](SOURCES.md). Evidence tiers: **Normative requirement** (regulation/standard/specification), **Vendor feature/claim** (datasheet, reference design, marketing), **Industry protocol** (e.g., Euro NCAP), **Reference** (guidance, academic, tool docs, repair info), and **Engineering rule of thumb/assumption**.

**Verification limits.** Live pages/PDFs were fetched and PDF text extracted. `iso.org`, `unece.org`, `webstore.ansi.org` and some vendor pages returned 403/404/connection-reset, so canonical URLs were verified via Internet Archive captures of the same URL (noted in SOURCES.md). No general search engine worked (HTTP 429/CAPTCHA); no URL was invented. Unverified URLs are listed at the end and are not used as evidence.

## 1. Body domain ECUs and architecture

**Verified**
- TI's BCM solution page: BCM designs combine LDOs, CAN/LIN networking, high-side switches and limp-home functionality; stated design needs include cross-domain communication, open-load/short-circuit detection, relay/fuse replacement, thermal and battery-transient/EMI optimisation. `SRC-001` (Vendor, live).
- TI TIDA034: open-load diagnosis for lamps/wiper motors; reference design detects bulb currents above 10 A and LED currents above 5 mA, and notes "most HSSs cannot detect current accurately below 300 mA"; limp-home is a hardware signal path usable without the MCU. `SRC-002` (Vendor, PDF extracted).
- TI SLYA089: Hall-effect switches/encoders and magnetic sensors are used for position and end-of-travel feedback in door, sliding-door, window, mirror and seat motor modules. No anti-pinch algorithm is described. `SRC-003` (Vendor, PDF extracted).
- LIN Specification Package Rev. 2.2A, dated 2010-12-31, LIN Consortium, 194 pages `SRC-004` (Normative consensus spec). AUTOSAR Classic: BSW layers (services, ECU abstraction, microcontroller abstraction), RTE and ARXML-configured SWCs `SRC-005`; AUTOSAR Foundation holds shared protocols/common specs and is for interoperability between platforms `SRC-006`. Both live, Normative.
- Bosch: CAN FD is standardized as ISO 11898-1:2015, switches bit rate inside a frame with new data-length coding, and controllers also support Classical CAN `SRC-007`; ISO catalogue title for ISO 11898-1:2015 confirmed `SRC-008`; TI TCAN1042-Q1 meets ISO 11898-2:2016, supports classic CAN and 2 Mbps CAN FD (5 Mbps on G options) `SRC-009`.
- Vector Zonal SDK: pre-integrated development package for Zone Controller Units (ZCU) `SRC-010`; Elektrobit EB zoneo: in-vehicle network product line for Ethernet switches, gateways and CAN/LIN/FlexRay/Ethernet modules `SRC-011` (Vendor).

**Reality-check corrections / practical notes**
- "The BCM owns all body functions" is architecture-dependent. Door, window, seat and lighting modules can own local sensing/actuation (`SRC-003`, `SRC-010`, `SRC-011`); treat centralised BCM vs zonal/domain distribution as an OEM architectural choice, not a requirement.
- LIN vs CAN assignment is a design choice, not a fixed rule. The fetched sources show LIN as a consensus bus spec (`SRC-004`) and BCM/zone products bridging CAN, LIN and Ethernet (`SRC-001`, `SRC-011`); no source mandates LIN for every body actuator.
- CAN FD is data-link/physical-layer technology, not a diagnostic application protocol; UDS sits above DoCAN or DoIP (`SRC-007`, `SRC-008`, `SRC-027`).
- Zonal controllers are a commercial trend (`SRC-010`, `SRC-011`), not one normative topology.

## 2. Auto light control and lighting

**Verified**
- U.S. FMVSS No. 108 (49 CFR 571.108) is the federal standard for lamps, reflective devices and associated equipment; section confirmed through eCFR API XML `SRC-012` (Normative).
- UNECE R48 is "Installation of lighting and light-signalling devices" (08 series, Rev.14 lineage on the archived UNECE page) `SRC-013`. The addenda page confirms R148 "Light Signalling Devices (LSD)", R149 "Road Illumination Devices (RID)" and R150 "Retro-Reflective Devices (RRD)" `SRC-014` (Normative; Internet Archive snapshots).
- TI OPT3001-Q1 is an automotive digital ambient light sensor product/datasheet page `SRC-015` (Vendor).
- ON Semi NCV7755: 8 high-side channels, 2.3 A peak, bulb in-rush start pulses, two internal PWM generators for LEDs, open-load detection ON/OFF, overload/overtemperature diagnostics and SPI fault reporting, limp-home with auto-retry `SRC-016` (Vendor datasheet).
- TI SLVAG33: DRV89xx-Q1 OLD guide covers LED/motor loads, OLD false alarms from active freewheeling under PWM, sleep-wake OLD state, and low-current open-load detection (LOLD) `SRC-017` (Vendor app note).

**Reality-check corrections / practical notes**
- **300 ms is not a regulatory value.** None of the fetched lighting standards/regulations (FMVSS 108, UN R48, R148/R149/R150) sets a universal "low beam on within 300 ms" auto-light response. Mark 300 ms `(illustrative)` or tie it to a named OEM requirement until calibrated. `SRC-012`, `SRC-013`, `SRC-014`.
- AUTO light control is an OEM feature built from a switch, ambient light sensor and control logic; no fetched regulation mandates it. Sensor thresholds, hysteresis and fallback are engineering requirements. `SRC-015`.
- Regulation mapping: FMVSS 108 is U.S.; UN R48 = installation; R148 = light-signalling devices; R149 = road illumination devices; R150 = retro-reflectors. Do not merge them into one rule table. `SRC-012`, `SRC-013`, `SRC-014`.
- LED open-load thresholds are device/topology-specific. The 300 mA limitation, 5 mA/10 A range are TI TIDA034 reference-design facts (`SRC-002`); NCV7755 values are datasheet parameters (`SRC-016`); PWM can cause OLD false alarms (`SRC-017`). Avoid generic "LED open load below X mA" statements.

## 3. Anti-pinch power windows

**Verified**
- **FMVSS No. 118 (49 CFR 571.118)** `SRC-018` (Normative; official text via eCFR API, cross-checked against live Cornell LII mirror). S2 scope: passenger cars, MPVs and trucks with GVWR 4,536 kg or less. **S5.1**: while closing, stop and reverse either "before contacting a test rod" (S8.2/S8.3) or "before exerting a squeezing force of 100 newtons (N) or more on a semi-rigid cylindrical test rod" (S8.1), at any location per S7. **S5.2** reopening options: at least the starting position, not less than 125 mm more open than at reversal, or a position allowing a 200 mm rod at the same location. S4 lists allowed closing circumstances (ignition on; continuous exterior/remote activation; remote within 6 m or 11 m with opaque surface; after ignition off until a front door opens; static opening <=4 mm). S6 includes actuation-device direction/force requirements (20 mm radius sphere, <=135 N).
- **UNECE R21 "Interior fittings"** `SRC-019`; Rev.2 Amendment 2 (in force 31 January 2003) section 5.8 `SRC-020` (Normative; archived PDF extracted). **5.8.3.1.1**: auto-reversal before pinch force exceeds 100 N within the opening 200 mm to 4 mm above the top edge (and equivalent roof leading/trailing edge). **5.8.3.1.2** reopening options: allow a 200 mm diameter rod at the same contact point(s); at least the initial position before closing; at least 50 mm more open than when reversing was initiated; or maximum angular opening for a tilting roof. **5.8.2** closing conditions include start opening <=4 mm and remote continuous closing within 6 m (or 11 m with direct line of sight); **5.8.2.9** allows one-touch closing only for the driver's door window and roof panel under stated conditions; 5.8.4 covers switches/continuous actuation; 5.8.5 protection-device reset without resumed closing; 5.8.6 handbook warnings.

**Reality-check corrections / practical notes**
- Both regimes use 100 N, but the tests and reopening rules differ. FMVSS 118: 100 N / rod-contact alternative at any location, reopening options 125 mm or start/200 mm rod. UNECE R21: 100 N in the 200-4 mm band, reopening options 50 mm or start/200 mm rod/angular. Do not cite "125 mm" as an R21 requirement or "200-4 mm band" as FMVSS 118 S5.1. `SRC-018`, `SRC-020`.
- The 100 N figure is a compliance limit under specified test rods, not a calibration target. Design margin for seal stiffness, temperature, voltage, ageing and measurement tolerance. `SRC-018`, `SRC-020`.
- UNECE R21 amendment status: the 2020 Amendment 3 document fetched was 2 pages with no "window"/"5.8" text; the quoted 5.8 text is Rev.2 Amend.2 (2003). Confirm the current consolidated R21 text with the approval authority before homologation claims. `SRC-019`, `SRC-020`.
- Anti-pinch is a performance requirement on the power-window system, not a mandated BCM allocation; it can live in a door/window module or BCM. Hall sensors provide position feedback (`SRC-003`), not pinch detection by themselves. The Microchip doc7559 claim is unverified here (403 live, no archive capture).

## 4. Access, keyless entry, walk-away locking, cybersecurity and software update

**Verified**
- **ISO/SAE 21434:2021** first edition 2021-08: cybersecurity engineering for road-vehicle E/E systems; clauses 5-15 contain objectives/provisions/work products; clause 15 covers TARA methods; supersedes SAE J3061:2016 `SRC-021` (Normative; archive + preview PDF extracted).
- **ISO 24089:2023**: requirements/recommendations for software update engineering at organizational and project level; applies to vehicles, systems, ECUs, infrastructure and assembly/deployment of update packages after initial development; technology-neutral `SRC-022` (Normative).
- **UNECE R155** ("Cyber security and cyber security management system") and **R156** ("Software update and software update management system") titles confirmed `SRC-014` (Normative). VCA guidance: both are audit-based management-system approvals; manufacturers submit management systems for assessment/interviews; EU dates include 6 July 2022 for new whole-vehicle type approvals and 7 July 2024 for existing approvals; only vehicle manufacturers can obtain R155 approval, with supply-chain risk evidence required `SRC-023` (Reference/regulator guidance).
- **UNECE R116** is "Anti-theft and alarm systems" `SRC-024` (Normative).
- Relay attack study (Francillon, Danev, Capkun, IACR ePrint 2010/332): wired/wireless physical-layer and UHF relays on passive keyless entry/start (PKES); independent of modulation/protocol/strong auth/encryption; tested on 10 car models from 8 manufacturers; true key-car distance up to 50 m non-line-of-sight; key excited from up to 8 m. `SRC-025` (Reference/academic, PDF extracted).

**Reality-check corrections / practical notes**
- **"Walk-away locking within 2 s"** is an engineering/OEM requirement, not a requirement in R155, R156 or ISO/SAE 21434. Keep it illustrative or tie it to an OEM spec. `SRC-021`, `SRC-022`, `SRC-023`, `SRC-014`.
- R155/R156 are type-approval regulations about manufacturer management systems (CSMS/SUMS), not feature-specific specs; only manufacturers obtain R155 approval. A phone-as-key feature is not "R155 certified" by itself. `SRC-023`, `SRC-014`.
- ISO/SAE 21434 (engineering process), R155 (cyber/CSMS approval) and ISO 24089 (software update engineering, complementing R156 SUMS) are distinct. None mandates a particular relay countermeasure (e.g., UWB or motion sensing). `SRC-021`, `SRC-022`, `SRC-023`.
- The relay attack paper is from 2010 and predates R155/21434; use it for threat motivation/TARA scenarios, not as a universal current vulnerability rate. `SRC-025`.
- UN R116 covers anti-theft/alarm systems; no fetched source supports ISO 14443 as the vehicle immobilizer standard. `SRC-024`.

## 5. Diagnostics: UDS, DoCAN, DoIP, DTCs, AUTOSAR DCM/DEM

**Verified**
- ISO titles confirmed: ISO 14229-1:2020 UDS application layer `SRC-026`; ISO 15765-2:2016 DoCAN transport/network layer `SRC-027`; ISO 13400-2:2019 DoIP transport/network layer `SRC-028` (Normative; archive snapshots).
- AUTOSAR Classic DCM R23-11 table 7.3 (SWS_Dcm_01641) includes the repository services: **0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x14 ClearDiagnosticInformation, 0x19 ReadDTCInformation, 0x22 ReadDataByIdentifier, 0x27 SecurityAccess, 0x2E WriteDataByIdentifier, 0x31 RoutineControl, 0x3E TesterPresent, 0x85 ControlDTCSetting** (0x85 On/Off); 0x83/0x84 return NRC ServiceNotSupported. DCM calls DEM to clear/query/read DTC status/data; DEM owns the UDS status availability mask. `SRC-029` (Normative, PDF extracted).
- AUTOSAR DEM R23-11: event/DTC storage, UDS status byte bits (testFailed, testNotCompletedSinceLastClear, testFailedSinceLastClear, testNotCompletedThisOperationCycle, warningIndicatorRequested), DTC groups (e.g., all DTCs 0xFFFFFF), clear via Dem_ClearDTC, ControlDTCSetting via Dem_EnableDTCSetting; change history separates SAE J2012_4 DTCs and UDS DTCs. `SRC-030` (Normative, PDF extracted).
- Vector UDS overview: ISO 14229 diagnostics for fault-memory read/delete and ECU flashing; cites ISO 14229-1:2006/2013 editions (older than 2020) `SRC-031` (Vendor). Vector OBD overview: emission OBD, SAE J1979 and SAE J2012 Digital Annexes, OBDonUDS (SAE J1979-2), ZEVonUDS (SAE J1979-3) `SRC-032` (Vendor).
- OBD-Codes U0140 page: title "U0140 Lost Communication With Body Control Module"; generic powertrain code for 1996-newer vehicles; BCM background/troubleshooting varies by model `SRC-033` (Reference, archive snapshot).

**Reality-check corrections / practical notes**
- **U0140** means lost communication with the BCM as detected by other modules (a receiving node records it), not proof of a defective BCM. Wording is from a non-normative repair site; official SAE J2012/ISO 15031-6 text was not fetched. `SRC-033`, `SRC-032`, `SRC-030`.
- U0140 is a generic SAE-style U-code; AUTOSAR DEM separates SAE J2012_4 DTCs and UDS DTCs. Do not call U0140 a UDS DTC without explaining format mapping. `SRC-030`.
- Do not conflate service IDs: 0x14 clears DTCs, 0x19 reads DTC info, 0x85 sets DTC recording On/Off, 0x3E is TesterPresent keep-alive (e.g., 3E 80 suppresses response per DCM). `SRC-029`.
- DCM handles UDS protocol/session/security/service dispatch; DEM stores events/DTC status/freeze frames. "DCM stores the DTC" is inaccurate for AUTOSAR Classic. `SRC-029`, `SRC-030`.
- UDS is the application layer; DoCAN and DoIP are transports underneath. Cite ISO 14229-1:2020 rather than the older editions shown on Vector's page. `SRC-026`, `SRC-027`, `SRC-028`, `SRC-031`.
- AUTOSAR specs cited are R23-11; R26-11 is listed as current on AUTOSAR platform pages at access. Name the release when citing clauses. `SRC-029`, `SRC-030`, `SRC-006`.

## 6. AUTOSAR Classic vs Adaptive, middleware, UCM and OTA

**Verified**
- AUTOSAR Classic: layered BSW, RTE, hardware-independent SWCs, ARXML methodology `SRC-005`. AUTOSAR Foundation: common requirements/protocols shared across platforms; R26-11 listed as current `SRC-006`.
- AUTOSAR Adaptive: Adaptive Applications run on ARA functional-cluster interfaces; designed for compute-intensive, high-bandwidth, service-oriented software with strict integrity/security and backend integration `SRC-034` (Normative, live).
- AP R24-11 specs: Execution Management (doc ID 721) manages process/Function Group execution and reports process state to Platform Health Management `SRC-035`; Platform Health Management (doc ID 851) defines Alive/Deadline/Logical supervision, hardware watchdog handling and notification to State Management `SRC-036`; UCM (doc ID 888) handles package update/rollback via ara::com services, uses State Management UpdateRequest, can update the POSIX OS/kernel and the Adaptive Platform itself; Rollback supports A/B partitions or backups; R23-11 split UCM Master into Vehicle UCM `SRC-037`; State Management (doc ID 908) handles Machine/Function Group states and UpdateRequest to UCM `SRC-038`.
- Vector MICROSAR Classic/Adaptive: production AUTOSAR stacks with OTA/update, SOME/IP and Signal2Service, POSIX OS support, hypervisor compatibility, vendor ASIL D claims `SRC-039`, `SRC-040` (Vendor).
- AUTOSAR SOME/IP Protocol Specification R22-11 (Foundation, doc ID 696): format, message sequences, semantics; RPC, event notifications, serialization `SRC-041`. OMG DDS 1.4: Data-Centric Publish-Subscribe (DCPS) model for distributed application communication `SRC-042` (Normative).
- Vector MICROSAR Connect Update Manager: vehicle-wide embedded update campaign software, covers zonal/HPC networks, supports distributed HPC updates, compatible with AUTOSAR protocols; separate from UCM `SRC-043` (Vendor). VCA/UNECE: R156 is software update/SUMS `SRC-014`, `SRC-023`; ISO 24089 is software update engineering `SRC-022`.

**Reality-check corrections / practical notes**
- Classic vs Adaptive is not "old vs new" or one-domain-per-platform. Both share Foundation specs and can coexist on one vehicle; Classic suits statically configured real-time ECUs, Adaptive suits POSIX/high-performance service-oriented ECUs. `SRC-005`, `SRC-006`, `SRC-034`, `SRC-039`, `SRC-040`.
- **UCM is not the OTA system.** UCM is an Adaptive Platform functional cluster for package transfer/activation/rollback within a machine; OTA includes backend campaigns, vehicle update orchestration (e.g., Vector's Update Manager, vehicle-level UCM split), connectivity/security, and R156/ISO 24089 management-system evidence. Do not equate "uses UCM" with "R156 compliant". `SRC-037`, `SRC-043`, `SRC-014`, `SRC-022`, `SRC-023`.
- Platform Health Management supervises and notifies State Management; it does not replace FFI evidence or ISO 26262 analysis. `SRC-036`, `SRC-035`.
- SOME/IP and DDS are distinct standards (AUTOSAR Foundation protocol vs OMG DCPS). The fetched pages do not establish DDS as mandatory in AUTOSAR Adaptive; verify the binding/implementation before claiming DDS support. `SRC-041`, `SRC-042`, `SRC-040`.
- Release drift: AP PDFs cited here are R24-11, CP DCM/DEM are R23-11, while R26-11 is listed as current. Vendor ASIL D claims are not item certification. `SRC-035`-`SRC-040`.

## 7. ISO 26262 ASIL, mixed-criticality, hypervisors, SOTIF, zonal/HPC

**Verified**
- ISO 26262 catalogue titles confirmed: Part 1 Vocabulary (Ed.2, 2018-12; scope E/E systems in series-production road vehicles, excluding mopeds) `SRC-044`; Part 3 Concept phase (HARA) `SRC-045`; Part 6 software-level product development `SRC-046`; Part 9 ASIL-oriented and safety-oriented analyses `SRC-047` (Normative; archive snapshots).
- ISO 21448:2022 SOTIF: absence of unreasonable risk due to functional insufficiencies (specification of intended functionality or E/E specification/performance); guidance on design, V&V and operation; applies where situational awareness depends on complex sensors/algorithms, emergency intervention systems and driving automation levels 1-5; foreseeable misuse in scope `SRC-048` (Normative, archive snapshot).
- QNX OS for Safety 8.0: vendor states TUV Rheinland certification to ISO 26262 ASIL D, IEC 61508 SIL3, IEC 62304 Class C and ISO/SAE 21434; QNX Filesystem for Safety certified ASIL B; SEooC positioning `SRC-049`. QNX Hypervisor 8.0 / Hypervisor for Safety 8.0: vendor states pre-certified ISO 26262 ASIL D, IEC 61508 SIL3, IEC 62304 Class C, VM isolation and safe-state transitions; Android/Linux guests can coexist with safety guests `SRC-050`. QNX press release (GA 10 March 2026) claims IEC 61508 **SIL 4** and ISO 26262 ASIL D `SRC-051` - a discrepancy with the product page's SIL3; check certificate scope.
- Vector MICROSAR Hypervisor: standalone Type 1 MCU hypervisor with hardware virtualization, spatial/temporal isolation, mixed-criticality consolidation, vendor "developed in accordance with ISO 26262 up to ASIL D" `SRC-052`. Elektrobit EB corbos Hypervisor: product page title confirms a commercial Adaptive AUTOSAR hypervisor `SRC-053` (Vendor). Vector Zonal SDK / EB zoneo document commercial ZCU and network products `SRC-010`, `SRC-011`.

**Reality-check corrections / practical notes**
- ASIL is determined by HARA (Part 3) and flows to safety requirements; QM is quality-managed, ASIL A-D increase rigor (D highest). Never assign ASIL from a feature name (e.g., "anti-pinch = ASIL B" or "VCU = ASIL D"); use project HARA output or mark illustrative. ASIL decomposition/coexistence requires Part 9 analyses plus software evidence. `SRC-044`-`SRC-047`.
- "Pre-certified ASIL D" for an OS/hypervisor is an SEooC/product-scope statement, not certification of the reader's ECU/system. Integrator still owns HARA, configuration, assumptions of use, dependent failure analysis and safety case. The QNX SIL3/SIL4 discrepancy shows why the certificate itself matters. `SRC-049`, `SRC-050`, `SRC-051`.
- Hypervisor isolation enables mixed-criticality but does not by itself prove freedom from interference; FFI needs memory/timing/execution/communication evidence and shared-resource/dependent-failure analysis. `SRC-050`, `SRC-052`.
- SOTIF (ISO 21448) is not an ASIL and does not replace ISO 26262; use both for ADAS/perception. `SRC-048`.
- Zonal/central-HPC is an industry/vendor direction (Vector, Elektrobit, QNX), not one normative architecture standard; qualify body/chassis/powertrain consolidation vs ADAS/cockpit compute as engineering practice. `SRC-010`, `SRC-011`, `SRC-062`.

## 8. ADAS domain controller

**Verified**
- TI ADAS domain controller page: modern designs need high-power/efficient video and object-data processing, safety diagnostics included or added, and high/low-speed sensor interfaces; navigation lists camera, radar and in-cabin sensing (not lidar/ultrasonic). `SRC-054` (Vendor).
- TI TDA4VM: dual Cortex-A72, C7x DSP, GPU, 8 TOPS; functional safety compliant on select part numbers; systematic capability up to ASIL D/SC 3; hardware integrity up to ASIL D/SIL 3 in the MCU Domain and ASIL B/SIL 2 in the Main Domain; TUV SUD ISO 26262 certification up to ASIL D; supports Linux, FreeRTOS, QNX, INTEGRITY, SafeRTOS, VxWorks, u-velOSity; security features "designed to meet ISO 21434 standard". `SRC-055` (Vendor).
- Euro NCAP protocol hub lists 2026-2028 and 2025 car safety protocols `SRC-056`; Safety Assist page lists Safe Driving v10.4, Collision Avoidance v10.4.1, AEB Car-to-Car v4.3.1, LSS v4.3, SAS v2.0 `SRC-057` (Industry). ISO 21448:2022 covers sensor/algorithm-driven situational awareness, emergency intervention and driving automation L1-L5 `SRC-048`.
- QNX automotive page: pre-certified ISO 26262 ASIL-D variants and use across infotainment, ADAS and domain controllers `SRC-062` (Vendor).

**Reality-check corrections / practical notes**
- Sensor sets vary by platform: the fetched TI page names camera, radar and in-cabin sensing; do not assert lidar/ultrasonic for a specific controller without a specific source. `SRC-054`.
- Do not call a heterogeneous ADAS SoC uniformly "ASIL D": TDA4VM distinguishes MCU Domain ASIL D/SIL3 from Main Domain ASIL B/SIL2, select part numbers only, with systematic capability ASIL D/SC3. This is the safety-island/mixed-criticality pattern. `SRC-055`.
- "Designed to meet ISO 21434" is vendor wording, not ISO/SAE 21434 certification; ISO/SAE 21434 is a process standard. `SRC-055`, `SRC-021`.
- AEB, LKA, ACC and DMS are not interchangeable: Euro NCAP Safety Assist lists AEB C2C, LSS, SAS and Safe Driving/Collision Avoidance; ACC is a comfort function and not listed; DMS is not a separate listed Safety Assist protocol on the fetched page. Euro NCAP protocols are consumer rating tests (versions/year-bound), not UN/FMVSS regulations. `SRC-056`, `SRC-057`.
- OS choice is not fixed: TDA4VM lists Linux, FreeRTOS, QNX, INTEGRITY, SafeRTOS, VxWorks and u-velOSity; QNX markets certified variants. State the chosen OS/hypervisor and certificate scope. `SRC-055`, `SRC-062`.

## 9. VCU and powertrain

**Verified**
- TI VCU page: ICs/reference designs for VCU enabling control of electrified powertrains; requirements include reliable high-speed communication with powertrain controllers, robust EV/HEV driving-mode coordination, and "state-of-the-art architecture regarding system redundancy in order to allow implementation of the system on the highest safety level". `SRC-059` (Vendor).
- TI HEV/EV powertrain page: BMS (battery management unit, cell monitor, junction box, HV/LV battery), traction inverter and motor control, VCU, OBC/DC-DC, thermal management; references an "ASIL D safety concept-assessed high-speed traction reference design" and ISO 26262 resources. `SRC-058` (Vendor).
- ISO 26262-1/-3/-9 provide the HARA/ASIL and analyses context `SRC-044`, `SRC-045`, `SRC-047`.

**Reality-check corrections / practical notes**
- "VCU is ASIL D" is an overgeneralization. TI redundancy and ASIL D reference-design wording are vendor claims for specific solutions (`SRC-058`, `SRC-059`); VCU requirements/ASIL come from vehicle HARA (`SRC-045`). Expect a mix of QM and ASIL-rated functions.
- Torque arbitration is an OEM/system engineering function, not an algorithm defined in the fetched ISO 26262 or AUTOSAR sources. Describe it as a design pattern (monitoring/arbitrating accelerator, ADAS, stability, inverter and BMS torque requests) with safety requirements from the safety concept. `SRC-058`, `SRC-059`, `SRC-044`, `SRC-045`.
- BMS, inverter/MCU, OBC/DC-DC and thermal management are separate subsystems per TI's own breakdown (`SRC-058`); do not fold them into VCU software by default. VCU coordinates via communication interfaces (`SRC-059`).
- Gear shift-by-wire / transmission control is a research gap: no verified TI/NXP/Infineon/Vector/SAE source was obtained in this wave. Do not assert a specific ASIL/architecture for it.
- TI's traction/thermal material supports an EV energy-efficiency rationale, not a specific coolant-valve/heat-pump standard. `SRC-058`.

## 10. Cockpit domain controller

**Verified**
- AAOS docs cover In-Vehicle Infotainment (IVI), Vehicle HAL (VHAL), Display Safety and Software-Defined Vehicles (SDV). SDV docs mention Android 17 dual-VM, IVI VMs and VSIDL/SOME/IP. Unified Digital Cockpit combines Android IVI with SDV Media, high availability renderer (HAR), safety monitor and DriverUI for instrument clusters/camera views. `SRC-060` (Reference).
- Automotive Grade Linux is a collaborative open-source project for a fully open connected-car software stack; AGL SoDeV reference platform decouples software from hardware requirements. `SRC-061` (Reference).
- QNX automotive: QNX SDP 8.0 and Hypervisor offered in pre-certified ISO 26262 ASIL-D variants; used across infotainment, ADAS and domain controllers; QNX Sound/Cabin for digital cockpits. `SRC-062`. QNX OS for Safety 8.0 certification claims and QNX Hypervisor for Safety 8.0 mixed-guest isolation/safe-state claims are in `SRC-049`, `SRC-050`; press release SIL4 vs product page SIL3 discrepancy `SRC-051` (Vendor).
- Elektrobit EB corbos Hypervisor is an Adaptive AUTOSAR hypervisor product `SRC-053`; EB zoneo covers in-vehicle network switches/gateways `SRC-011`. AUTOSAR State Management manages Machine/Function Group states and UCM update sessions `SRC-038`.

**Reality-check corrections / practical notes**
- A cockpit domain controller is not one OS: the fetched evidence supports mixed-criticality designs (Android IVI + separate safety monitor/HAR/DriverUI; QNX RTOS/hypervisor for safety; AGL Linux; Adaptive/hypervisor). Avoid "the cockpit runs Android" or "runs QNX" as a complete statement. `SRC-060`, `SRC-049`, `SRC-050`, `SRC-061`, `SRC-062`.
- AAOS is not positioned by Google as an ASIL-D RTOS; safety display paths use separate safety elements. QNX certification claims apply to specific product versions as SEooC, not automatically to the whole cockpit ECU. `SRC-060`, `SRC-049`, `SRC-050`.
- "Vehicle state manager" needs qualification: AUTOSAR State Management is the Machine/Function Group state functional cluster (`SRC-038`); vehicle-level state orchestration is OEM-specific. Do not conflate them.
- A2B is a research gap: no verified Analog Devices Automotive Audio Bus source could be fetched (connection reset live, Wayback 404). Do not include A2B bandwidth/topology/device-count claims until a source is obtained.

## 11. SysML v2 and Mermaid on GitHub

**Verified**
- OMG SysML 2.0 page: general-purpose MBSE modeling language; lists normative machine-readable documents including MOF XMI for SysML v2 Abstract Syntax and UML XMI for SysML v1-to-v2 transformation, plus KerML artifacts. `SRC-063` (Normative, live).
- Mermaid docs (site shows v13.0.0 on fetch): flowchart supports `flowchart`/`graph`, quoted labels for troublesome characters (`id1["This is the (text) in the box"]`), entity codes/HTML character names, named shapes since v11.3.0 `SRC-064`; state diagrams accept `stateDiagram-v2` as a backwards-compatible alias for `stateDiagram`, document composite/parallel states and note classDef limitations `SRC-065`; current block diagram page uses `block columns N` and contains no `block-beta` token `SRC-066`.
- GitHub Docs "Creating diagrams": Mermaid renders in Issues, Discussions, PRs, wikis and Markdown files via a `mermaid` fenced block; warns third-party Mermaid plugins may cause errors; advises checking the deployed Mermaid version with a `mermaid info` block. `SRC-067` (Reference).
- Mermaid latest release at access was `mermaid@13.0.0`, published 2026-12-16. `SRC-068`.

**Reality-check corrections / practical notes**
- SysML v2 is not SysML v1.6; it is built on KerML with v1-to-v2 transformation artifacts. Do not label Mermaid or informal block diagrams as SysML v2. `SRC-063`.
- GitHub does not state a pinned Mermaid version in these docs; it tells you to check `mermaid info`. Upstream is v13.0.0 while GitHub may lag, so avoid newest syntax by default. `SRC-067`, `SRC-068`.
- The repository convention mentioning `block-beta` is version-sensitive: the current Mermaid v13 block docs use `block columns N` and do not contain `block-beta`. Use `flowchart`, `stateDiagram-v2` and `sequenceDiagram` as the safe baseline; use `block-beta`/C4 only after confirming rendering on the target GitHub version. `SRC-066`, `SRC-067`.
- Quote labels with parentheses/brackets (`id["..."]`) per Mermaid docs. Keep `<br/>` only as a simple line break (repository convention; verify render), avoid HTML/CSS-variable styling. State diagram classDef has limitations (e.g., not on start/end states). `SRC-064`, `SRC-065`.

## 12. Git repository facts: Spec Kit and spec-kit-v-model

**Verified**
- `github/spec-kit`: "Toolkit to help you get started with SDD or any other process!"; MIT; 156,934 stars at access; latest release **v1.5.1**, published 2026-12-15. README: open-source toolkit giving AI coding agents structured processes, templates and outcomes; SDD ships in core, bug fixing and idea assessment are bundled extensions; capabilities include extensions, hooks, presets, workflows, workflow overlays/steps, bundles, catalogs, auth and offline/local sources. `SRC-069` (Reference, GitHub API + README).
- `leocamello/spec-kit-v-model`: V-Model Extension Pack for Spec Kit enforcing paired development/test specs with traceability; MIT; 44 stars; created 2026-02-19; latest tag/release **v0.7.2** published 2026-05-21. README claims 17 commands across 4 V-Model levels, 5 traceability matrices (A-D + H), 8-stage validation gate, 4 lifecycle hooks, compliance gating. Domain config in `v-model-config.yml`: `domain: iec_62304`, `iso_26262`, or `do_178c`, mapped to IEC 62304 classes A/B/C, ISO 26262 ASIL A-D and DO-178C DAL A-E. `SRC-070` (Reference, GitHub API + README at main/v0.7.2).
- `SRC-071`: CHANGELOG at tag v0.7.2 (dated 2026-05-17; GitHub release metadata 2026-05-21) states "No new commands. No new features. No new functionality." It fixes README install-URL drift, adds `.extensionignore` (install footprint ~700 -> ~165 files), adds handoff-graph docs, and resolves template-overlay mismatch: instructions referencing non-existent `templates/overlays/{domain}/*-template.md` were removed; empty dirs remain placeholders; `commands/overlays/{domain}/<command>.md` works. README describes compliant mode (gates, `**Status**: Approved` required since v0.7.0) vs hybrid mode (prototyping only; bypasses gates/hallucination guard/trace post-hook; not compliance evidence); `compliance_mode: strict` is planned for v0.8.0. `SRC-070`, `SRC-071`.

**Reality-check corrections / practical notes**
- Spec Kit and spec-kit-v-model are different projects: GitHub's toolkit at v1.5.1 (`SRC-069`) vs a separate MIT community V-Model extension at v0.7.2 (`SRC-070`). This research did not verify the extension as an official GitHub extension; call it third-party/community unless separately sourced.
- "ISO 26262 support" in spec-kit-v-model is a workflow/domain profile (`domain: iso_26262`, ASIL-oriented artifacts and compliance gating), not ISO 26262 certification, HARA, safety case or tool qualification. `SRC-070`.
- v0.7.2 is a packaging/hygiene/documentation release, not a feature release; do not attribute new commands/features to it. Gate/Approved-status behavior is tied to v0.7.0 per README/CHANGELOG. Domain overlay templates were empty placeholders at v0.7.2, so do not claim per-domain artifact templates exist solely because a domain is selected. `SRC-070`, `SRC-071`.
- Hybrid mode is not compliance evidence; if the repository cites generated specs as compliant, record the mode and gates actually executed. Stars/release data are pinned to 2026-12-25; v0.8.0 strict mode was planned, not verified as released.

## Sources not verified in this wave (do not cite as evidence)

- ST BCM page from `Task.md` (https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html): connection reset/timeout; not used.
- NXP MC09XS3400 datasheet URL (https://www.nxp.com/docs/en/data-sheet/MC09XS3400.pdf): 404; the repository's OLLED/MC09XS3400 claim is unverified, as are guessed NXP application pages (404).
- Microchip doc7559 (https://www.microchip.com/content/dam/mchp/documents/OTH/ApplicationNotes/ApplicationNotes/doc7559.pdf): 403 live, no Wayback capture; anti-pinch algorithm claims attributed to it remain unverified.
- Analog Devices A2B pages (https://www.analog.com/en/technology/automotive-audio-bus.html and product-category page): connection reset live, Wayback 404; A2B details unverified.
- ISO 15031-6:2015 and SAE J2012 official pages: not fetched (ISO/Cloudflare blocked; SAE returned empty 202; guessed ISO IDs for ISO 15031-6 did not match). DTC/OBD claims here rely on `SRC-030`, `SRC-032` and `SRC-033`; fetch the standards for normative DTC-format requirements.
- ISO live pages: `www.iso.org` returned 403 to the HTTP client; all ISO titles/abstracts above were verified via Internet Archive captures of the exact canonical URLs (and the ISO/SAE 21434 preview PDF). Recheck live pages before formal publication.
- UNECE live pages/PDFs: `unece.org` returned 403 (Cloudflare); addenda pages and R21 PDF were verified via Internet Archive captures. Direct UN R155/R156/R48 PDF text was not extracted; titles/scope were verified via the addenda pages and VCA guidance.
- Qualcomm Snapdragon Cockpit/Ride pages: JavaScript-only shells; only titles available, so not used as technical evidence.
- OpenSynergy COQOS, Green Hills INTEGRITY and other hypervisor vendor claims: not independently fetched here.
- Search-engine confirmation: search calls returned HTTP 429 or CAPTCHA; every URL in SOURCES.md was fetched directly or via an Internet Archive capture of that URL, with verification method noted.
