# Powertrain Domain

**Status:** Draft research baseline (2026-12-25). Covers internal-combustion (ICE), hybrid-electric (HEV/PHEV) and battery-electric (BEV) propulsion; fuel-cell hybrid is noted only where it changes the picture.

**Evidence labels used on this page:** **Normative** = requirement or definition from a standard, regulation or official specification; **Vendor** = supplier/OEM/silicon-vendor claim; **Assumption** = engineering estimate or design decision to be verified; **Illustrative** = example number marked *(illustrative)* that is not sourced or measured. Numbered citations `[n]` resolve in [References](#references); all sources accessed 2026-12-25.

**Proposed identifier prefix:** `PWT` (`ECU-PWT-*`, `REQ-PWT-*`, `SCN-PWT-*`, `SWC-PWT-*`) - **Assumption:** the playbook currently allocates `<FUNC>` codes only for the body domain. The prefix is proposed here and tracked in section 9; no requirement, scenario or ECU record is defined on this page.

## 1. Domain Scope and Boundaries

**Normative anchor.** The AUTOSAR powertrain domain model places a Powertrain Coordinator (PTC) at the top of the domain: it manages powertrain operating modes (combustion engine, clutches, transmission, electric motors), torque coordination, torque prioritisation and distribution, speed coordination and ratio coordination. It receives wheel-torque requests from the driver request, longitudinal control (for example ADAS) and ESC, and sends torque, speed and ratio requests to the engine, transmission and electric drive systems [3]. This handbook page uses the same cut: the powertrain domain owns everything between the driver/vehicle torque request and torque delivery at the road wheels, together with the energy storage, charging, thermal and emissions functions that make that delivery possible.

| Area | Powertrain domain owns | Boundary exchange / other owner |
|---|---|---|
| Propulsion torque | Driver demand interpretation, torque arbitration and distribution across engine, e-motor(s), clutch and transmission; available torque limits; creep, launch, regenerative torque request, limp-home | Chassis/ESC supplies stability torque interventions, brake status and wheel speeds; ADAS supplies longitudinal torque requests; delivered wheel torque is the physical boundary [3] |
| Transmission and driveline | Ratio selection and shift execution, clutch/converter control, transmission protection, shift torque interventions | Differential/transfer-case/torque-vectoring torque distribution sits on the chassis/powertrain boundary [3]; friction brake blending is chassis |
| Energy and high voltage | Battery monitoring and protection, SOC/SOH and power limits, contactor/precharge sequencing, isolation monitoring, HV-to-LV DC-DC | Battery pack and BDU are part of the battery system; crash signal arrives from the body/restraint domain [6][16] |
| Charging | AC charging (OBC), DC charge session coordination, charge limits, contactor control, charge fault handling | Off-board EVSE or DC charger is external; charging link uses CP/PP and power-line communication per IEC 61851 and ISO 15118 [19] |
| Thermal | Engine, e-drive, battery and charging thermal control; derating requests; preconditioning | Cabin HVAC shares compressor, refrigerant and coolant circuits with the body/climate domain [6] |
| Emissions and OBD (ICE/hybrid) | Combustion and aftertreatment control; OBD monitors, MIL request, readiness [28][29] | Type-approval process; instrument cluster displays the MIL |
| Diagnostics and updates | UDS server, DTC storage, E2E protection, flashing/OTA readiness on powertrain ECUs [12] | OTA campaign orchestration via connectivity/update master; vehicle-manufacturer SUMS under UN R156 [10] |
| Driver interface | Reads accelerator pedal, brake status, gear selector and drive mode | Pedal and selector hardware, cluster and HMI belong to chassis/body/infotainment |

**Explicitly out of scope:** friction braking and brake actuation, steering, suspension and damping (chassis); perception and trajectory planning (ADAS); exterior/interior lighting, locking and comfort climate (body); cabin infotainment, telematics back end (infotainment/connectivity); passive restraints. The domain consumes signals from these owners (wheel speeds, brake request, crash status, power mode, target torque) but does not own their requirements.

**Operating conditions that shape the domain:**

- **Operating states:** Off, standby/accessory, Ready/Drive, Charging (AC or DC), sleep/wake and service/flashing. Traction torque is inhibited while charging or in service - **Assumption:** typical EV design; verify per OEM specification.
- **Torque envelope:** standstill and creep, launch, driving, regenerative deceleration, engine start-stop and hybrid mode transitions, derated/limp-home operation. Hybrid mode transitions change torque sources while the driver demand stays constant [21][22].
- **High-voltage bus:** voltage class B circuits are covered by ISO 6469-3 [13]. The VCU sequences precharge before closing main contactors and shuts the HV bus down on a crash signal or fault [6]. The BDU can disconnect the battery from the supply as a protection layer [16].
- **Temperature:** cold-soak start, reduced low-temperature charge acceptance, high-temperature derating of battery, inverter and motor. **Assumption:** a planning envelope of roughly -40 °C to +85 °C ambient for powertrain electronics is common *(illustrative)*; confirm from component datasheets and OEM requirement specs.
- **Low-voltage supply:** the 12 V rail powers ECUs, sensors and contactor coils; loss of LV or of the DC-DC output is a defined fault case (section 7).

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical examples | Interfaces / networks |
|---|---|---|---|
| ECM (engine control module, engine ECU) | ECU | Petrol, diesel, CNG and hybrid engine control: fuel injection, ignition, air path, aftertreatment [6] | CAN FD / classic CAN to VCU and TCU; LIN for some actuators and sensors; analog/SENT/private sensor links |
| VCU / HCU (vehicle or hybrid control unit) | ECU | Supervisor of electrified powertrain. Vendor-summarised duties: torque coordination, operating strategies, high-voltage coordination, charging control, thermal management, on-board diagnosis [6] | CAN FD, automotive Ethernet to HPC/gateway [6]; discrete wake/HVIL signals |
| TCU (transmission control unit) | ECU | Shift execution, clutch/converter control, transmission protection, ratio setpoint realisation [3] | CAN FD to VCU/ECM; LIN; solenoid/valve drivers; private speed and position sensor links |
| MCU / traction inverter | ECU + power electronics | Motor control unit and inverter: switches battery DC to multi-phase AC, current/torque control, rotor position, inverter diagnostics [3][6] | CAN FD (or Ethernet) to VCU; resolver/Hall inputs; HV DC bus and phase outputs; gate-driver diagnostics |
| BMS (battery management system) | ECU system | Pack controller plus cell monitoring units: cell voltage, temperature and current, SOC/SOH, balancing, charge/discharge limits, contactor/BDU control, isolation supervision [6][16] | CAN FD to VCU and OBC [19]; private cell-monitoring link to CMUs; contactor drive and feedback; LV supply |
| OBC (on-board charger) | ECU + power electronics | AC/DC charger: power factor correction followed by isolated DC-DC conversion to the battery [18] | AC inlet and CP/PP, HV DC to battery, CAN FD to BMS and VCU, charging communication link [19] |
| SECC / charge communication controller | ECU (often integrated) | EV-EVSE communication: CP/PP signalling per IEC 61851 and power-line communication per ISO 15118 [19] | CP/PP, PLC modem, CAN FD / Ethernet to VCU, OBC and BMS |
| DC-DC converter | ECU + power electronics | HV-to-LV converter feeding the 12 V (or 48 V) rail; replaces the alternator function in EVs [32] | HV bus input, LV output, CAN FD status and load control |
| Thermal controller (thermal management ECU) | ECU | Coolant pump, multi-way valve, fan, chiller and heater control; battery and e-drive preconditioning. May be a dedicated ECU or a function inside the VCU [6] | LIN and PWM to pumps/valves/fans, CAN FD to VCU, analog temperature and pressure sensors |
| HV PDU / BDU / contactor assembly | Power distribution | Main contactors, precharge relay and resistor, fuses, service disconnect, battery disconnect unit [6][16] | Contactor control and feedback to BMS/VCU, HVIL loop, HV power cables |
| Accelerator pedal position sensors | Sensor | Two (sometimes more) independent position channels for plausibility; electronic throttle systems typically use duplicate pedal sensors and additional throttle sensors [6][24] | SENT, analog or PWM to ECM/VCU |
| Brake pedal switch / brake pressure | Sensor | Brake applied status used for brake override and regen blending; brake override cut motor torque when both pedals were pressed in reviewed SUA cases [23] | Discrete or CAN from chassis/ESC |
| Gear selector and drive-mode switch | Sensor/input | P/R/N/D/S and drive-mode selection (for example Eco/Normal/Sport) [6] | LIN, CAN or discrete to VCU |
| HV current sensor, cell monitoring AFE | Sensor | Pack current shunt/Hall sensor; cell voltage and temperature acquisition via NTC thermistors [16][17] | Analog/SPI to BMS; private daisy-chain between CMUs |
| Insulation monitoring device (IMD) | Sensor/function | Monitors isolation resistance between HV bus and chassis and warns the driver when below threshold [14] | Integrated in BMS or separate unit; CAN/discrete warning |
| HVIL loop | Sensor loop | Low-voltage interlock loop through HV connectors and covers to detect a broken HV path before contactor closure or during operation | Discrete loop into VCU/BMS/inverter |
| Engine sensors | Sensor | Crank and cam position, throttle position, lambda/O2, NOx/PM, MAF/MAP, knock, coolant temperature [3][24] | Analog/SENT/private to ECM; LIN/CAN for smart sensors |
| E-drive sensors | Sensor | Resolver/rotor position, motor winding temperature, inverter temperature, DC-link voltage/current | Resolver/Hall and analog/SPI to MCU |
| Transmission sensors | Sensor | Input/output speed, clutch position, gear position, oil temperature [3] | Private/LIN/CAN to TCU |
| Thermal sensors | Sensor | Coolant temperature and flow, refrigerant pressure, ambient temperature, charge inlet temperature | Analog/LIN/CAN to thermal controller, VCU or OBC |
| Engine actuators | Actuator | Electronic throttle body, injectors, ignition coils, fuel pump, VVT/VGT, EGR valve, glow plugs, SCR dosing [24] | Low-side/high-side drivers, PWM, H-bridge from ECM |
| Transmission actuators | Actuator | Clutches, shift solenoids/valves, shift motors, parking lock [3] | Solenoid/valve current drivers, PWM, motor drivers from TCU |
| Inverter power switches | Actuator | SiC or IGBT half-bridges with gate drivers | PWM gate signals from MCU; HV phase outputs to e-motor |
| Contactors and precharge | Actuator | Main positive/negative contactors, precharge relay, BDU disconnect [6][16] | Economiser coil drivers and auxiliary contact feedback to BMS/VCU |
| Thermal actuators | Actuator | Coolant pump, multi-way valve, radiator fan, chiller expansion valve, PTC coolant heater, electric A/C compressor [6] | LIN/PWM/discrete from thermal controller or VCU |
| OBC / DC-DC power stages and charge interface | Actuator / external interface | PFC and isolated DC-DC switches, LV output stage; off-board DC charger and EVSE as external energy source [18][19] | Gate drivers, CAN FD, CP/PP and PLC |

**Networks and buses.** The powertrain backbone is CAN FD (or classic CAN on older or cost-sensitive vehicles), carrying E2E-protected torque requests and status frames; automotive Ethernet is increasingly used for high-bandwidth links and HPC/domain-controller connections [6][7]. LIN and PWM serve low-bandwidth thermal valves, pumps and sensors. Private links cover cell monitoring, resolver feedback, HVIL and contactor drive. Charging adds CP/PP and power-line communication to the EVSE, with CAN FD inside the vehicle between OBC, BMS and VCU [19]. Externally reachable paths (charging inlet, telematics/OTA, OBD connector) are the main cybersecurity boundaries (section 5).

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning ECU (typical) | Safety relevance |
|---|---|---|---|
| Torque coordination and arbitration | Driver demand map (pedal, drive mode), arbitration of driver/ADAS/ESC/cruise/internal requests, min/max available torque calculation, wheel-to-clutch-to-crankshaft torque conversion, torque reserve, driveability filtering, safe torque-off and limp-home [3][6] | VCU/HCU on electrified vehicles; PTC/VCU with ECM on ICE [3][6] | Safety-related: unintended acceleration or loss of propulsion. Torque-safety functions can reach ASIL C/D (vendors state VCU support up to ASIL D [6]; inverter software spans ASIL A-D [20]); E-Gas monitoring path for ICE [8] |
| Hybrid energy and mode management | Mode selection and transitions (EV/HEV/engine), engine start-stop, clutch slip/engagement coordination, torque split engine/e-motor, SOC/energy planning, power limits, range estimation, auxiliary load management [6][21][22] | VCU/HCU | HARA-dependent; mode-transition torque error and stall risk; power-limit fallback is safety-relevant - **Assumption**, derive from HARA |
| Engine torque management (ICE/hybrid) | Engine torque mode management, air path (throttle, turbo), fuel injection, ignition, idle speed control, engine speed/position, start-stop, engine protection, aftertreatment [3][24] | ECM | Torque monitoring is safety-relevant (E-Gas Level 1 function; the E-Gas v6.0 reference item rates unintended acceleration ASIL B [8]). Emissions functions are regulated through OBD [28][29] |
| Transmission and gear shifting | Shift scheduling, ratio setpoint execution, shift-in-progress torque intervention, clutch/converter control, gear actuator control, transmission protection (torque limit, oil temperature), parking lock [3] | TCU, or integrated in VCU/transmission | HARA-dependent: unexpected gear/neutral engagement or loss of drive. **Assumption:** often lower ASIL than the torque path unless the function is part of a safety goal; verify per HARA |
| Electric drive and inverter control | Torque and speed control, current/torque limiting, derating (temperature, voltage, speed, current), regeneration, active short-circuit/free-wheel safe state, rotor position, inverter protection [3][6][20] | MCU / traction inverter | High: unintended torque, torque ripple, loss of propulsion. Inverter software is mixed-ASIL (A-D) on multi-core MCUs [20]; torque-off safe state and E2E-protected torque input [4][5] |
| Battery management | Cell voltage/temperature/current measurement, SOC/SOH/SOP estimation, cell balancing, charge/discharge limits, contactor/BDU control, isolation monitoring, overcharge/over-discharge/overtemperature protection, thermal-event detection [6][14][16][17] | BMS with CMUs | High: overcharge, overtemperature and thermal runaway. BDU disconnect is a protection layer [16]; thermal event alarm is required by GB 38031-2025 in China [17]. **Assumption:** overcharge and thermal protection are commonly assigned high ASIL; confirm by HARA |
| HV power distribution and state machine | Precharge, main contactor sequencing, HVIL supervision, HV enable/disable, crash shutdown, service disconnect logic [6][13][14] | VCU/HCU and BMS | High: electric shock, arc, unintended HV energisation; ISO 6469-3 voltage class B safety [13][14] |
| Charging (AC and DC) | AC charge control (OBC PFC and DC-DC), DC charge session control, BMS charge limits to OBC/charger, CP/PP and PLC communication, preconditioning, contactor control, charge fault handling [18][19] | VCU/HCU, BMS, OBC, SECC | HV and fire safety; unintended charging start; ASIL/SOTIF per HARA. External communication adds cybersecurity exposure (section 5) |
| Thermal management | Coolant pump/valve/fan control, chiller and heat-pump coordination, battery heating/cooling and fast-charge preconditioning, e-drive and engine cooling, derating requests on overtemperature [6] | Thermal controller or VCU/HCU | Supports battery and e-drive safety; loss of cooling leads to derating. HARA-dependent |
| Emissions control and OBD (ICE/hybrid) | Catalyst heating, lambda control, SCR/DPF regeneration, misfire, catalyst, oxygen-sensor, fuel-system and EGR monitoring, readiness, MIL, freeze frames, in-use monitor performance [28][29][31] | ECM | Not an ISO 26262 safety goal in itself; statutory compliance. Emissions defeat is also a security and regulatory concern [10] |
| Diagnostics, communication and update | UDS server, DTC storage and freeze frames, E2E protection and checking, network management, variant coding, calibration access, software flashing and OTA handover [4][5][7][12] | All powertrain ECUs | Communication faults on the torque path are covered by E2E safety mechanisms [4][5][7]; QM to ASIL depending on the protected function |

## 4. Software Platform Choices

**Dominant choice: Classic AUTOSAR on safety microcontrollers.** The safety-relevant torque path is normally implemented on microcontrollers with hardware safety mechanisms, using the AUTOSAR Classic Platform or an equivalent deterministic RTOS. Classic Platform separates application software components, the runtime environment (RTE) and basic software (services, ECU abstraction, microcontroller abstraction and complex drivers) [1]. Static configuration and hard real-time scheduling fit cyclic torque control, angle-synchronous engine tasks, inverter current control and battery cell polling. **Vendor** (as reported by E-Mobility Academy): Bosch states its VCU supports safety levels up to ASIL D and describes multicore microcontrollers with safety monitoring, redundant pedal sensors and plausibility checks, with software commonly built on AUTOSAR and model-based tools such as MATLAB/Simulink [6]. Inverter control software has been described as mixed-criticality ASIL A-D on multi-core TriCore-class hardware [20]. BMS designs rely on safety MCU features plus an independent disconnect path through the BDU [16].

| Platform | Where it fits in powertrain | Why / constraints |
|---|---|---|
| Classic AUTOSAR (AUTOSAR OS, RTE, BSW: communication stack, DCM/DEM, NvM, MCAL, complex drivers) | ECM, TCU, VCU/HCU, inverter MCU, BMS, OBC controller, thermal ECU | Hard real-time, static configuration, E2E Library/E2E Transformer [4], UDS diagnostic stack [1][12]. Deeply embedded and resource-constrained relative to Adaptive HPCs |
| AUTOSAR Adaptive (POSIX PSE51 profile, C++ STL, service-oriented communication, UCM/V-UCM) | HPC, domain or zonal controller: energy analytics, connectivity-facing services, logging, OTA orchestration | High compute, dynamic deployment and update services [2]; not the inner torque control loop in current practice - **Assumption** pending public production evidence |
| Classic plus Adaptive split (or hypervisor with a safety island) | Classic MCU closes the torque loop; HPC/Adaptive computes supervisory setpoints, diagnostics and OTA | **Assumption:** typical domain/zonal split. Latency, availability and freedom-from-interference across the boundary must be proven under ISO 26262 |
| Bare-metal / small RTOS / DSP | Inner OBC/DC-DC power-conversion loops, smart thermal valves and pumps, simple LIN nodes | Fast control loops and low cost. **Assumption:** vendors often implement fast loops in complex drivers or separate controllers [1]; device-specific |
| Linux / QNX / Android Automotive | Cockpit, instrument cluster graphics, telematics, HPC application cores | General practice, not used for the safety torque path; QNX/Linux on HPC application cores and Android Automotive for infotainment are architectural assumptions to verify per program |

**Determinism and timing.** Torque requests, E2E checks and monitoring reactions must fit inside the fault-tolerant time interval (FTTI) derived from the safety goals. Sampling periods are design and calibration data; typical orders of magnitude *(illustrative)* are: inverter current/torque loop tens to hundreds of microseconds, VCU torque coordination 1-10 ms, BMS cell measurement 10-100 ms, thermal control loop 100 ms to 1 s. These values are examples only - derive real budgets from HARA, the functional safety concept and supplier specifications.

**AUTOSAR's role and its limit.** AUTOSAR standardises powertrain interfaces (powertrain coordinator, engine, transmission, electric powertrain coordinator for fuel cell, storage and motor drive) [3] and specifies E2E communication protection through the E2E Library and E2E Transformer [4][5]. **Normative caution:** AUTOSAR states that it does not provide a safety concept for powertrain systems; the RTE provides reliable low-level communication, but diagnostics and safety concepts for safety-relevant powertrain signals must be applied at the functional level and defined per project [3].

Platform details: [Middleware](../../03-platform/middleware/README.md), [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [HPC](../../03-platform/hpc/README.md).

## 5. Safety, Security, Diagnostics, and Update Concerns

### Safety

- **ISO 26262 and ASIL context.** ASILs come from a vehicle-level HARA (ISO 26262-3) and are properties of the item, not of a component category. Torque-related hazards - unintended acceleration, unintended deceleration, loss of propulsion - drive the torque monitoring concept. **Vendor:** Bosch states its VCU supports up to ASIL D [6]; a multi-core electric powertrain controller has mixed ASIL A-D software [20]. Public BEV/hybrid HARA outcomes are rarely disclosed, so this handbook must not present "ASIL D" as a universal requirement; **Assumption** for planning: torque-safety functions land at ASIL C or D unless a project HARA shows otherwise.
- **E-Gas three-level monitoring concept (ICE torque path).** The E-Gas guideline (current version 6.0) defines Level 1 (function: computes torque request from pedal signals), Level 2 (independent function monitoring: recalculates permissible torque and can trigger a reaction) and Level 3 (controller monitoring through a separate hardware module and a question-and-answer exchange) [8]. In the E-Gas v6.0 reference analysis, unintended acceleration is classified ASIL B for that reference item (a passenger car with one combustion engine and a directly coupled powertrain); other acceleration/deceleration goals are QM, and a real project needs its own item definition and HARA [8]. Level 3 exists to catch failures of the processor running Levels 1 and 2; its independence (clock, supply, communication, shutdown path) must be shown by the architecture and a dependent failure analysis [8]. The pattern is widely reused for other powertrain functions [8], including e-drive torque monitoring - **Assumption** for BEV implementations.
- **Safe states and degradation.** Typical reactions are torque cut or limiting, active short circuit or gate-off in the inverter, limp-home with reduced power, charge/discharge current limit, and opening the HV contactors where the hazard analysis permits. Reaction time budgets (FTTI) and safe states must be traced from the safety goals. **Illustrative:** a torque-path reaction on the order of 10-100 ms is a common planning figure *(illustrative)*; it is not a sourced requirement.
- **Pedal plausibility, unintended acceleration and SOTIF.** Electronic throttle systems use redundant pedal sensors with plausibility checks [8][24]. NHTSA's review of unintended-acceleration complaints found that, where event data existed, crashes were caused by pedal misapplication and that brake override cut motor torque when accelerator and brake were applied together [23]; a separate NHTSA investigation found no electronic throttle mechanism that disables the brakes, while noting pedal entrapment and sticking pedals as mechanical causes [24]. ISO 21448:2022 addresses hazards from functional insufficiencies and reasonably foreseeable misuse (SOTIF), separate from ISO 26262 malfunction faults and from cybersecurity threats [25]. Mitigation patterns include brake override, pedal-misapplication detection and torque limiting; UNECE has published an Acceleration Control for Pedal Error (ACPE) regulation text (R175, 2026) [26], and ISO/PAS 19486:2025 specifies ACPE performance requirements and test procedures [27]. Status, applicability and dates of the UNECE text must be verified against the official UNECE site.
- **Communication safety (AUTOSAR E2E).** AUTOSAR E2E protection appends a CRC, an alive counter and a data ID (implicit or explicit, depending on profile) so the receiver can detect corruption, loss, repetition, delay and masquerade faults; profiles trade CRC width and counter length against frame size, and a receiver state machine tolerates a configured number of errors before declaring data invalid [4][5][7]. E2E is a standard measure in ISO 26262 safety concepts [7]. It detects random faults; it does **not** protect against a deliberate attacker who knows the CRC and data ID, which needs cryptographic authentication [7].
- **High-voltage and battery safety.** ISO 6469-3:2021 specifies electrical safety requirements for voltage class B circuits of electric propulsion systems and conductively connected auxiliary circuits [13]; HV cables and harnesses outside enclosures are marked orange (ISO/DIS 6469-3 preview) [15]. A secondary source reports minimum isolation resistance values (100 ohm/V for DC, 500 ohm/V for AC systems) and an isolation monitoring system that warns the driver when isolation falls below the threshold [14]; these numbers should be confirmed against the purchased ISO 6469-3:2021 text. In the BMS, cell thermal runaway can be triggered by overvoltage, undervoltage, overcurrent or overtemperature, and a BDU can disconnect the battery from the supply [16]. **Normative (China):** GB 38031-2025 requires that after a cell thermal runaway is triggered, the battery pack/system or vehicle does not fire or explode and provides a thermal event alarm signal no later than 5 minutes after the trigger (in force 2026-07-01, replacing GB 38031-2020) [17]. GB 38031-2020 used different wording (warning signal 5 minutes before thermal propagation causes danger in the passenger compartment) [17].
- **Mixed-criticality and freedom from interference.** Multi-core safety MCUs host software of different ASILs (A-D) on one device [20]; spatial and temporal isolation (memory protection, timing protection, independent monitoring) is required so that QM or lower-ASIL software cannot corrupt the torque-safety path - **Assumption/standard ISO 26262 practice**; verify with the project's freedom-from-interference argument.

### Security

- **ISO/SAE 21434:2021** defines engineering requirements for cybersecurity risk management across the lifecycle (concept, product development, production, operation, maintenance and decommissioning) of road-vehicle E/E systems, including components and interfaces [9].
- **UNECE R155 (cybersecurity) and R156 (software updates)** apply to vehicle type approval in UNECE contracting parties: the manufacturer runs a certified Cyber Security Management System (CSMS) and Software Update Management System (SUMS), each certificate valid for at most three years; it manages supplier risk, monitors attacks and reports to the approval authority at least once a year, and must mitigate threats within a reasonable time [10]. R156 requires a readable, protected RXSWIN (software identification), protection of updates against manipulation, informing the user before an over-the-air update and recovery from a failed update [10]. These details are taken from a public cheatsheet that cites regulation paragraphs; confirm against the official UNECE regulation texts. Regional regimes outside the 1958 Agreement (for example China and the US) exist or are evolving - **Assumption/open question**, verify per market.
- **Attack surface in powertrain:** charging inlet and charging communication (CP/PP, PLC, ISO 15118), OBC and DC-DC firmware, telematics-fed OTA path, diagnostic access through UDS (including SecurityAccess 0x27 and flashing), CAN/Ethernet bus access through gateways or OBD connectors, calibration/tuning tampering and emissions defeat, spoofed battery limits or SOC, and spoofed sensor/torque messages [7][10][12][19].
- **Countermeasures:** secure boot and hardware security modules (HSM) with a hardware root of trust, authenticated/signed software updates, authenticated diagnostics and access control, AUTOSAR SecOC or equivalent MAC for authenticity of safety/security-critical bus messages (complementing E2E), key management over the vehicle lifecycle, network segmentation and intrusion detection/monitoring, and logging for forensic analysis - **Assumption/general practice** mapped to ISO/SAE 21434 and R155 [9][10]. E2E remains required for random-fault detection and is not a substitute for crypto authentication [7].

### Diagnostics

- **UDS (ISO 14229-1)** is the data-link-independent diagnostic service set used by testers to control ECUs [11]. Commonly used services include DiagnosticSessionControl (0x10), ECUReset (0x11), ClearDiagnosticInformation (0x14), ReadDTCInformation (0x19), ReadDataByIdentifier (0x22), SecurityAccess (0x27), WriteDataByIdentifier (0x2E), RoutineControl (0x31) and TesterPresent (0x3E) [12]. In Classic AUTOSAR these are handled through the DCM/DEM basic-software modules.
- **DTC strategy:** each powertrain ECU stores DTCs with status, enable conditions, debounce and healing, freeze-frame/environment data and extended data. Typical powertrain fault families (illustrative topics, not an exhaustive DTC list): BMS cell overvoltage/undervoltage/overtemperature, isolation resistance low, contactor welded/open, thermal event, SOC/SOH plausibility, inverter overcurrent/desaturation, resolver loss, phase open, DC-link overvoltage, accelerator pedal plausibility, brake/accelerator conflict, E2E counter/CRC errors, torque monitoring fault, charge communication loss, OBC overtemperature or ground fault, transmission actuator or speed-sensor faults. Fault reactions include derating, limp-home, HV shutdown and MIL/telltale requests.
- **OBD (ICE and hybrid):** legislated on-board diagnostics for emissions-related systems, separate from OEM UDS diagnostics. US OBD-II rules (CARB and EPA) require monitoring of emission-related components and reporting of faults; typical monitors include catalyst efficiency, oxygen-sensor response/heater, fuel system and misfire, evaporative emissions and EGR [28][29]. The OBD communication link is commonly ISO 15765-4 (diagnostics on CAN) with SAE J1979 services [30][31]. Monitors publish readiness status; confirmed faults illuminate the MIL and store DTCs and freeze-frame data. For battery-electric vehicles there is no tailpipe OBD in the same sense; OEM UDS diagnostics plus any market-specific remote monitoring requirements apply.
- **AUTOSAR diagnostic and communication modules** (DCM, DEM, NvM, COM stack) are typical BSW components; security access and authenticated diagnostics protect safety/security-relevant routines such as flashing, variant coding and actuator tests [12].

### Update

- **Regulatory frame:** R156 SUMS requires software identification (RXSWIN), tamper-protected updates, user notification before an OTA update, safe execution and recovery from a failed update; updates affecting type-approved systems must be assessed [10]. ISO/SAE 21434 treats update capability as part of the cybersecurity lifecycle [9].
- **AUTOSAR:** Adaptive Platform provides the Update and Configuration Management functional cluster (`ara::ucm`, with V-UCM coordinating update campaigns) and is designed for tester-based or remote updates [2]. Classic ECUs are programmed through diagnostic services (programming session, data download, routine-based integrity check) triggered by a tester or by the vehicle update master.
- **Update constraints:** perform updates only in a safe vehicle state (for example parked, charging stopped, traction disabled, sufficient LV/energy reserve - thresholds *(illustrative)* and OEM-specific); verify signatures and software compatibility across VCU, BMS, inverter, ECM, TCU and OBC; keep A/B partitions or a rollback image and a fail-safe fallback so a failed update cannot leave the torque path unsafe or brick a safety ECU; preserve calibration data or re-apply variant coding; record software versions for RXSWIN and service diagnostics [10][2].
- **Powertrain specifics:** coordinated updates across torque-path ECUs (VCU, inverter, ECM, TCU) are harder than single-ECU updates because E2E layouts and torque-interface versions must remain compatible; emissions-relevant engine software changes can interact with type approval and in-use compliance monitoring - **Assumption/open question**, verify with the SUMS/type-approval process.

## 6. Key Requirement Categories

The identifiers below are **illustrative ID shapes** using the proposed `PWT` prefix; they are not approved requirement records. Requirement records follow the nine-field format in the playbook (ID, Title, Requirement, Rationale, ASIL, Source, Verification, Scenarios, Status).

| Category | What belongs here | Example IDs (proposed, illustrative) |
|---|---|---|
| Functional | Torque request and arbitration, drive modes, hybrid mode transitions, shift execution, charging session control, charge/discharge limits, thermal coordination, regen torque, HV precharge/contactor sequencing, OBD monitors | `REQ-PWT-TRQ-001`, `REQ-PWT-TRQ-002`, `REQ-PWT-CHG-001`, `REQ-PWT-THM-001`, `REQ-PWT-SHF-001` |
| Performance / timing | Torque response and accuracy, torque ripple limits, shift time, control-loop periods, derating onset and recovery, precharge time, charging power ramp, FTTI-compatible fault reaction time | `REQ-PWT-TRQ-010`, `REQ-PWT-INV-010`, `REQ-PWT-CHG-010`, `REQ-PWT-SAF-010` |
| Safety | Torque plausibility and monitoring, independent monitoring path, safe torque-off state, pedal plausibility/brake override, E2E protection of torque frames, HVIL and isolation supervision, contactor weld detection, battery overcharge/overtemperature protection, thermal-event alarm | `REQ-PWT-SAF-001`, `REQ-PWT-SAF-002`, `REQ-PWT-SAF-003`, `REQ-PWT-BMS-001` |
| Security | Secure boot, signed software images, authenticated diagnostic access, SecOC/MAC on critical frames, charging-link authentication and certificate handling, attack logging and access control | `REQ-PWT-SEC-001`, `REQ-PWT-SEC-002`, `REQ-PWT-CHG-020` |
| Diagnostics / configuration | UDS service support, DTC definitions and freeze frames, readiness monitors, MIL/telltale requests, variant coding, calibration access, RXSWIN/software version reporting | `REQ-PWT-DIAG-001`, `REQ-PWT-DIAG-002`, `REQ-PWT-OBD-001` |
| Interface | Signal and frame definitions (CAN FD/Ethernet), E2E profile and data ID layout, timing and timeout behaviour, HVIL/CP/PP/PLC interfaces, HV and LV discrete interfaces | `REQ-PWT-IF-001`, `REQ-PWT-IF-002`, `REQ-PWT-IF-003` |
| Environmental / EMC | Ambient temperature range, vibration, ingress protection, HV creepage/clearance and dielectric strength, EMC emissions and immunity for power electronics, LV brownout behaviour | `REQ-PWT-ENV-001`, `REQ-PWT-ENV-002`, `REQ-PWT-EMC-001` |

## 7. Key Scenario Categories

Scenario outlines below are categories for the scenario library; identifiers are proposed (`SCN-PWT-*`) and illustrative. Each scenario must be written as a full record with Given/When/Then, fault injection, recovery, DTC and linked requirements using the handbook scenario template and [scenario library](../../05-scenarios/).

| Scenario category | Outline (Given / When / Then, with faults) | Example ID (proposed) |
|---|---|---|
| Torque request (normal) | Given READY and gear D, When the driver presses the accelerator, Then the VCU sends an E2E-protected torque request within the control cycle and actual torque tracks request within tolerance; on release, regeneration blends in smoothly | `SCN-PWT-TRQ-001` |
| Torque request arbitration and limits | Given conflicting requests from driver, ADAS and ESC or a low available-torque limit, When requests are arbitrated, Then priority rules apply, total torque stays inside min/max limits and the driver is informed of derating | `SCN-PWT-TRQ-002` |
| Hybrid mode transition / engine start-stop | Given EV mode at constant pedal demand, When demand or SOC triggers engine start, Then clutch/e-motor torque fill compensates engine drag so wheel torque stays within tolerance; fault injection: clutch slip or engine no-start | `SCN-PWT-HYB-001` |
| Pedal plausibility | Given dual accelerator sensors disagree or accelerator and brake are pressed together, When plausibility or conflict is detected, Then torque is cut or limited, brake override has priority, a DTC is stored and recovery occurs only after the fault clears | `SCN-PWT-PED-001` |
| E-motor derating | Given high inverter or motor temperature, high current or lost coolant flow, When thresholds are exceeded, Then torque/current limits ramp in progressively, a warning is shown and recovery uses hysteresis; fault injection: coolant pump failure, resolver loss | `SCN-PWT-INV-001` |
| BMS overtemp / overvoltage | Given charging or regenerative operation, When a cell exceeds its voltage or temperature limit, Then charge/discharge current is limited, at severe thresholds contactors open, a DTC and freeze frame are stored and the driver is warned; recovery follows the defined hysteresis | `SCN-PWT-BMS-001` |
| Charging fault | Given an AC or DC charge session, When CP/PP or PLC communication is lost, the charge port or OBC reports overtemperature, or a contactor fails, Then power transfer stops, contactors open safely, a DTC is stored and the session recovers only after re-plug or reset; fault injection: charger stop, insulation fault | `SCN-PWT-CHG-001` |
| Low voltage | Given vehicle driving or starting, When the 12 V rail dips or DC-DC output is lost, Then no unintended torque occurs, ECUs stay in a defined reset/safe state, a controlled derating or shutdown follows and a DTC is stored after recovery | `SCN-PWT-LV-001` |
| Thermal runaway detection | Given a cell internal short or overheating, When temperature rise rate, absolute temperature and/or voltage drop meet thermal-event criteria, Then the BMS raises a thermal event alarm, isolates the HV bus where required, warns occupants and stores a DTC; in China the alarm must be issued no later than 5 minutes after the cell thermal runaway trigger [17]; fault injection: temperature-sensor loss | `SCN-PWT-BMS-002` |
| Network loss / E2E fault | Given live torque frames, When a frame is lost, repeated, delayed, corrupted or masqueraded so the E2E check fails, Then the receiver invalidates the signal within the configured error window, applies the defined torque reaction, stores a DTC and recovers after valid frames return [4][5][7] | `SCN-PWT-COM-001` |
| Sensor or actuator failure | Given resolver loss, current-sensor offset, throttle sticking, inverter gate-driver fault or contactor weld, When the fault is detected, Then the affected torque source is disabled or limited, the HV state is controlled safely and the driver receives a warning; recovery requires service or defined reset | `SCN-PWT-ACT-001` |
| HV safety / isolation fault | Given HV operation or precharge, When HVIL opens, isolation resistance falls below threshold or precharge times out, Then contactors do not close or open safely, the driver is warned and a DTC is stored [6][13][14] | `SCN-PWT-HV-001` |
| Sleep / wake and power-up | Given vehicle asleep, When a wake event occurs and start is requested, Then ECUs wake, self-tests pass, precharge completes and READY is indicated; fault injection: wake while charging, aborted start, sleep entry with data retention | `SCN-PWT-PWR-001` |
| Crash signal | Given driving or charging, When a crash signal is received, Then traction torque is disabled, the HV bus is shut down as specified and the event is recorded; **Assumption:** signal source is the body/restraint domain | `SCN-PWT-SAF-001` |
| Diagnostics and OBD | Given a service tester or scan tool, When it opens a UDS session, reads or clears DTCs, runs a routine or requests SecurityAccess, Then services respond per ISO 14229-1; for ICE/hybrid, an emissions-relevant fault stores a DTC, sets readiness/monitor status and requests the MIL [12][28][29] | `SCN-PWT-DIAG-001` |

## 8. Domain-Level Diagrams

The diagrams below are architectural simplifications for orientation. They show both electrified and combustion paths on one canvas; a real vehicle implements one or a hybrid subset.

### Context and torque/energy architecture

```mermaid
flowchart LR
    PED["Pedal sensors"] --> VCU["VCU / HCU torque coordinator"]
    SEL["Gear selector and drive mode"] --> VCU
    CHS["Chassis / ESC / ADAS torque requests"] --> VCU
    VCU -->|"torque request"| INV["MCU / traction inverter"]
    INV --> EM["E-motor / generator"]
    VCU -->|"torque and speed request"| ECM["ECM"]
    ECM --> ENG["Combustion engine"]
    VCU -->|"ratio and shift request"| TCU["TCU"]
    TCU --> TR["Transmission and clutches"]
    VCU -->|"thermal requests"| THM["Thermal controller"]
    THM --> ACT["Pumps, valves, fans, chiller"]
    BMS["BMS"] -->|"SOC, power limits, faults"| VCU
    BMS -->|"contactor control"| BAT["Traction battery and BDU"]
    BMS -->|"charge current and voltage limits"| OBC["OBC / DC-DC"]
    CHG["Charge inlet / EVSE"] --> OBC
    OBC -->|"HV DC charging"| BAT
    VCU -.->|"CAN FD / Ethernet"| NET["Vehicle network backbone"]
```

### Torque request and monitoring sequence

```mermaid
sequenceDiagram
    actor D as Driver
    participant P as Pedal sensors
    participant V as VCU
    participant B as BMS
    participant I as MCU / inverter
    participant M as E-motor
    D->>P: Depress accelerator
    P->>V: Accelerator position channel A and B
    V->>V: Plausibility check and torque map
    B->>V: Charge and discharge power limits
    V->>I: E2E-protected torque request
    I->>I: E2E check and current limit
    I->>M: Three-phase currents
    M-->>I: Rotor speed and estimated torque
    I-->>V: Actual torque and status
    V->>V: Torque monitoring and limit arbitration
```

### Simplified high-voltage and traction state machine

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY: wake event
    STANDBY --> PRECHARGE: start request
    PRECHARGE --> READY: bus voltage in range
    PRECHARGE --> FAULT: precharge timeout or fault
    READY --> DRIVE: gear engaged and torque enabled
    DRIVE --> DERATED: power or thermal limit active
    DERATED --> DRIVE: limits cleared
    STANDBY --> CHARGING: charger connected and vehicle stationary
    CHARGING --> STANDBY: charging complete
    CHARGING --> FAULT: charging fault
    DRIVE --> FAULT: critical fault or crash
    DERATED --> FAULT: critical fault
    READY --> OFF: power down
    FAULT --> OFF: shutdown complete and fault cleared
    OFF --> [*]
```

## 9. Open Questions and Research Gaps

- **Identifier allocation:** which prefix (`PWT` proposed) and numeric blocks are assigned to powertrain requirements, scenarios and ECUs? Without an allocation in the playbook, IDs used here remain placeholders.
- **ECU catalogue scope:** which powertrain ECUs get `ecus/` folders and SWC pages first? Proposed: `ECU-PWT-VCU`, `ECU-PWT-INV`, `ECU-PWT-BMS`, `ECU-PWT-ECM`, `ECU-PWT-TCU`, `ECU-PWT-OBC`, `ECU-PWT-THM`. This needs an owner decision.
- **ASIL baseline for BEV/hybrid torque safety:** the E-Gas v6.0 reference analysis gives ASIL B for unintended acceleration on a combustion reference item [8], while vendors claim up to ASIL D VCU support [6] and inverter software spans ASIL A-D [20]. Public, citable HARA outcomes for BEV/hybrid torque-safety items are missing; evidence needed before the handbook states any default ASIL.
- **Centralisation and zonal architecture:** how much supervisory, energy-management and even torque-coordination software will move from dedicated VCUs to HPC/zone controllers, and which safety-island or Classic-MCU split will be used? Public production evidence is thin.
- **Adaptive AUTOSAR in the powertrain:** which powertrain functions are production-proven on Adaptive Platform versus Classic? Needed to separate realistic platform choices from vendor demonstrations [2][20].
- **E2E versus SecOC in the torque path:** where is cryptographic authentication applied on safety-relevant powertrain frames, and how are latency, key management and availability balanced against random-fault detection [7]?
- **Thermal runaway detection performance:** sensor type and coverage (temperature, voltage, gas/pressure, smoke), detection latency versus false-alarm rate, awake monitoring during parking, and how detection relates to the 5-minute alarm requirement in GB 38031-2025 [17] and other markets' rules. Primary regulatory texts for EU/US (for example UNECE R100-type EV safety rules) were not reviewed in this pass - add them.
- **ISO 6469-3 numeric limits:** isolation-resistance thresholds and test methods need confirmation from the purchased ISO 6469-3:2021 text; the 100/500 ohm/V values come from a secondary summary [14].
- **High-voltage trends:** 800 V-class and higher buses, SiC inverters, integrated "X-in-1" e-axles combining inverter, motor, reducer, OBC and DC-DC [19][32] change thermal, EMC, isolation and service-safety requirements; public requirement-level detail is limited.
- **Bidirectional charging (V2L/V2H/V2G):** grid-interactive charging and discharge add standards (ISO 15118 extensions), metering, isolation and cybersecurity requirements not yet mapped in this handbook [19].
- **ACPE and pedal misapplication rules:** final status, applicability and test procedures of the UNECE ACPE regulation text (R175, 2026) [26], ISO/PAS 19486:2025 [27] and their interaction with brake override and pedal-plausibility requirements.
- **OTA and type approval:** how R156 SUMS interacts with emissions/type-approval rules and RXSWIN for powertrain software and calibrations; evidence from approval authorities is needed [10].
- **Hybrid and fuel-cell specifics:** shift and clutch coordination during engine start-stop, dedicated hybrid transmissions and mode transitions [21][22]; hydrogen/fuel-cell safety and balance-of-plant controls referenced by the AUTOSAR electric powertrain model [3] are not yet covered.
- **Regeneration and brake blending:** torque coordination between regen and friction brakes across chassis and powertrain boundaries; stability and pedal-feel requirements need cross-domain research.
- **OBD in electrified powertrains:** which OBD monitors apply to hybrids/PHEVs in each market (US CARB/EPA, EU, China), and how OBD evolves on UDS/Ethernet diagnostics; primary rule texts are not yet reviewed beyond US sources [28][29][30][31].

## 10. Related Domains and Links

- [ADAS domain](../adas/README.md) - longitudinal torque requests, cruise and automated driving.
- [Body domain](../body/README.md) - power modes, crash signal, charge flap and locking, lighting/telltales.
- [Chassis domain](../chassis/README.md) - ESC/stability torque interventions, brake blending, wheel speeds.
- [Connectivity domain](../connectivity/README.md) - telematics, OTA transport, remote charging services.
- [Infotainment domain](../infotainment/README.md) - cluster/HMI for range, power and warning display.
- Platform: [Middleware](../../03-platform/middleware/README.md), [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [HPC](../../03-platform/hpc/README.md), [Diagnostics](../../03-platform/diagnostics/README.md), [OTA](../../03-platform/ota/README.md).
- [Requirements traceability](../../04-requirements/traceability-matrix.md), [scenario library](../../05-scenarios/), [standards map](../../08-standards/), [E/E architecture](../../01-vehicle-ee-architecture/), [ECU catalogue](../../../ecus/).
- Handbook conventions: [Notation and conventions](../../00-front-matter/notation-and-conventions.md), [Glossary](../../00-front-matter/glossary.md).

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| "Powertrain ECUs run Classic AUTOSAR for hard real-time torque control." | AUTOSAR Classic Platform is a layered architecture (application, RTE, BSW) running on a microcontroller [1]; VCU software is commonly built on AUTOSAR with model-based tools [6]; AUTOSAR-based inverter software runs on multi-core mixed-criticality hardware [20] | Consistent. Classic dominates the safety MCU torque path; Adaptive appears on HPC/update side [2]. Specific ECU software choices remain vendor-specific. accessed 2026-12-25 |
| "Torque safety is ASIL D." | ASIL comes from the item HARA. E-Gas v6.0 reference analysis assigns ASIL B to unintended acceleration for its single-combustion-engine reference item [8]; Bosch states its VCU supports up to ASIL D [6]; inverter software spans ASIL A-D [20] | Handbook must not state a fixed ASIL. Phrase as "up to ASIL D depending on HARA". Public BEV/HARA evidence is missing. accessed 2026-12-25 |
| "E-Gas defines three monitoring levels: function, function monitoring, controller monitoring." | E-Gas guideline v6.0: Level 1 computes torque request, Level 2 independently monitors Level 1 and can trigger a reaction, Level 3 monitors the controller via a separate hardware module and question-and-answer exchange [8] | Verified as an industry guideline, not an ISO standard. Independence must be shown by architecture and dependent failure analysis. accessed 2026-12-25 |
| "Pedal plausibility and brake override prevent unintended acceleration." | NHTSA's review of unintended-acceleration complaints attributed reviewed crashes to pedal misapplication; brake override cut motor torque when both pedals were pressed [23]. NHTSA found no electronic throttle mechanism that disables brakes but identified floor-mat entrapment and sticking pedals [24]. ISO 21448 handles functional insufficiencies/misuse [25]; UNECE ACPE text (R175, 2026) [26] and ISO/PAS 19486:2025 [27] target pedal misapplication | Partly true: electronics faults are addressed by ISO 26262 (E-Gas, plausibility), while many real events are misuse addressed by SOTIF/ACPE. Distinguish the two. Status of R175 to verify. accessed 2026-12-25 |
| "E2E protects the torque request on CAN." | AUTOSAR SRS E2E requires an E2E Library and E2E Transformer [4]; the E2E Protocol Specification defines profiles with CRC, counter and data ID [5]; E2E detects corruption, loss, repetition, delay and masquerade, and is not cryptographic security [7]. AUTOSAR states it provides no powertrain safety concept; functional-level safety concepts and diagnostics are project-specific [3] | Consistent, with limits: E2E is a safety mechanism for random faults, not an anti-attack measure, and alone is not a safety concept. accessed 2026-12-25 |
| "AUTOSAR defines powertrain torque coordination, engine, transmission and electric powertrain interfaces." | AUTOSAR CP Explanation of Application Interfaces of the Powertrain Engine Domain (R23-11) describes the Powertrain Coordinator (mode management, torque prioritisation/distribution, speed and ratio coordination), Transmission System, Combustion Engine torque mode management, and an Electric Powertrain Coordinator for fuel cell, storage and motor drive [3] | Verified as interface model, not a mandatory software design; the PTC is a composition, not an atomic SWC [3]. accessed 2026-12-25 |
| "Cybersecurity and software updates follow ISO/SAE 21434 and UNECE R155/R156." | ISO/SAE 21434:2021 defines lifecycle cybersecurity risk-management requirements for road-vehicle E/E systems, including components and interfaces [9]. R155 requires a certified CSMS, R156 a certified SUMS, each valid at most 3 years; R156 requires RXSWIN, tamper-protected updates, user information before OTA and recovery from failed updates [10] | Verified via ISO/SAE page and a public cheatsheet citing UNECE paragraphs; confirm exact text on the official UNECE site. Regional applicability varies. accessed 2026-12-25 |
| "HV safety follows ISO 6469-3, and the BMS disconnects the battery on cell faults." | ISO 6469-3:2021 specifies electrical safety for voltage class B circuits [13]; a secondary summary reports 100 ohm/V DC and 500 ohm/V AC isolation limits, IMD warning and orange HV cable marking [14][15]. Infineon notes thermal runaway can be triggered by overvoltage, undervoltage, overcurrent or overtemperature and that a BDU can disconnect the battery [16] | Isolation numbers are from secondary/preview sources; primary ISO text is paywalled (direct fetch failed). Treat numbers as unverified until checked against the purchased standard. accessed 2026-12-25 |
| "BMS thermal-runaway detection must alarm within 5 minutes." | GB 38031-2025 (China, issued 2025-03-28, implemented 2026-07-01) requires no fire/explosion and a thermal event alarm no later than 5 minutes after the cell thermal runaway is triggered; GB 38031-2020 wording required a warning 5 minutes before thermal propagation endangers the passenger compartment [17] | True for China's national standard; the timing basis changed between editions. Not verified for EU/US rules. accessed 2026-12-25 |
| "OBC is PFC plus isolated DC-DC and exchanges limits with the BMS over CAN; charging uses ISO 15118/IEC 61851." | Microchip describes the OBC as PFC followed by DC-DC conversion [18]. A 2025 review reports OBC-BMS exchange of current/voltage limits, diagnostics and derating over CAN/CAN FD, EV-EVSE communication via ISO 15118 and IEC 61851 CP/PP, and typical traction pack voltages of 320-1000 V (indicative) [19] | Consistent; architecture varies (integrated X-in-1, 400 V vs 800 V-class). accessed 2026-12-25 |
| "UDS services and OBD-II cover diagnostics." | ISO 14229-1 specifies UDS [11]; Softing lists SIDs 0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x2E, 0x31, 0x3E [12]. OBD-II monitors emission-related components (catalyst, oxygen sensor, fuel system, EGR) [28][29]; EU regulation references ISO 15765-4 for the OBD link [30]; SAE J1979 covers OBD services [31] | Two distinct diagnostic regimes: OEM UDS and legislated OBD. Keep them separate in requirements. accessed 2026-12-25 |
| "Hybrid torque coordination manages mode transitions and engine start-stop." | SAE 2023-01-0549 describes common supervisory/domain torque management with powertrain-state optimisation, engine and motor torque optimisation, engine start-stop management and hybrid shift execution [21]; academic work addresses coordinated motor, clutch and engine torque during mode transitions [22] | OEM/academic evidence, not normative. Supports the hybrid functions and scenarios in this page. accessed 2026-12-25 |
| "E-Gas covers EV traction too." | E-Gas is a combustion-engine-rooted guideline [8] that has been "widely reused for other powertrain functions" [8]; inverter software has mixed ASIL A-D [20] | Reuse for e-drive torque monitoring is an industry pattern, not a normative requirement. BEV/hybrid torque safety needs its own HARA and FSC. accessed 2026-12-25 |

## References

All URLs accessed 2026-12-25.

1. AUTOSAR - Classic Platform (overview, layered architecture). https://www.autosar.org/standards/classic-platform/
2. AUTOSAR - Adaptive Platform (POSIX OS, PSE51, UCM/V-UCM, applications). https://www.autosar.org/standards/adaptive-platform/
3. AUTOSAR CP - Explanation of Application Interfaces of the Powertrain Engine Domain, R23-11 (PTC/PtCoorr, Transmission System, Combustion Engine, Electric Powertrain Domain Model, functional safety note). https://autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf
4. AUTOSAR CP - Requirements on E2E Communication Protection, R4.3.1 (E2E Library, E2E Transformer). https://www.autosar.org/fileadmin/standards/R4.3.1/CP/AUTOSAR_SRS_E2E.pdf
5. AUTOSAR FO - E2E Protocol Specification, R22-11 (profiles, CRC, counter, data ID). https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf
6. E-Mobility Academy - Vehicle Control Unit (VCU): functions, VCU vs ECU/BMS/MCU, safety and software (reports Bosch VCU duties and ASIL D support). https://emobility.academy/article/vehicle-control-unit
7. E-Mobility Academy - AUTOSAR End-to-End (E2E) Protection for Safety-Relevant Signals. https://emobility.academy/ev-projects/autosar-e2e-protection
8. iso26262.academy - E-Gas Electronic Throttle Concept (E-Gas v6.0, three monitoring levels, reference ASIL analysis). https://iso26262.academy/features/concepts/e-gas
9. ISO - ISO/SAE 21434:2021 Road vehicles - Cybersecurity engineering. https://www.iso.org/standard/70918.html ; SAE Mobilus overview: https://saemobilus.sae.org/standards/isosae21434-road-vehicles-cybersecurity-engineering
10. Learn Meerkat - UN R155 and R156 cheatsheet: vehicle cybersecurity and software updates (secondary, cites regulation paragraphs). https://learn.meerkat.dk/unece
11. ISO - ISO 14229-1:2020 Unified diagnostic services (UDS), Part 1. https://www.iso.org/standard/72439.html
12. Softing - UDS explained: vehicle diagnostics based on ISO 14229 (service table with SIDs). https://automotive.softing.com/service/automotive-blog/uds-explained-vehicle-diagnostics-based-on-iso-14229.html
13. ISO - ISO 6469-3:2021 Electrically propelled road vehicles - Safety specifications - Part 3: Electrical safety. https://www.iso.org/standard/81746.html
14. Battery Design - ISO 6469-3 overview (isolation resistance and IMD summary; secondary source). https://batterydesign.net/legislation-rules-and-regulations/iso-6469-3/
15. iTeh Standards - ISO/DIS 6469-3 preview (orange marking of voltage class B cables; public preview). https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-dis-6469-3
16. Infineon - FuSa in a Nutshell: BMS application with AURIX TC4xx (application note; thermal runaway triggers, BDU disconnect). https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf
17. GB 38031-2025 Electric vehicles traction battery safety requirements (English preview page and PDF preview). https://www.chinesestandard.net/PDF.aspx/GB38031-2025 ; https://chinastandards.org/preview/gb-38031-2025.pdf?v=1695455
18. Microchip - On-Board Charger (OBC) solution page (PFC then DC-DC). https://www.microchip.com/en-us/solutions/automotive-and-transportation/ev-hev-powertrain/on-board-charger
19. MDPI Batteries 11(9):341 (2025) - System-Level Compact Review of On-Board Charging Technologies for Electrified Vehicles (OBC-BMS CAN/CAN FD exchange, ISO 15118, IEC 61851, indicative pack voltages). https://www.mdpi.com/2313-0105/11/9/341
20. MDPI Modelling 2(4):38 (2021) - Software Architecture Modeling of AUTOSAR-Based Multi-Core Mixed-Critical Electric Powertrain Controller. https://www.mdpi.com/2673-3951/2/4/38
21. SAE International 2023-01-0549 - Architecture & Design of Common Hybrid Torque Controls within a Powertrain Domain Controller (abstract). https://doi.org/10.4271/2023-01-0549
22. MDPI Electronics 8(6):712 (2019) - Torque Coordination Control of Hybrid Electric Vehicles. https://www.mdpi.com/2079-9292/8/6/712
23. NHTSA ODI Resume DP20-001 - Unintended acceleration complaint review (pedal misapplication, brake override cut motor torque); hosted in NTSB docket. https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=pdf&FileName=Investigation+Report+Attachment+-+NHTSA+ODI+Resume+DP20-001_Redacted-Rel.pdf&ID=12833996
24. NHTSA - Unintended Acceleration investigation report INRP-DP14003 (electronic throttle control, pedal and mechanical causes). https://static.nhtsa.gov/odi/inv/2014/INRP-DP14003-61487.pdf
25. ISO - ISO 21448:2022 Road vehicles - Safety of the intended functionality (SOTIF). https://www.iso.org/standard/77490.html
26. UNECE - Uniform provisions concerning the approval of motor vehicles with regard to the Acceleration Control for Pedal Error (ACPE), R175 text (2026). https://unece.org/sites/default/files/2026-09/R.175e.pdf
27. ISO - ISO/PAS 19486:2025 Intelligent transport systems - Acceleration control for pedal error (ACPE) - Performance requirements and test procedures. https://www.iso.org/standard/85900.html
28. California Air Resources Board - OBD II regulation (2021). https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2021/obd2021/fro-obdii.pdf
29. US EPA - On-Board Diagnostic (OBD) regulations and requirements (emission-related monitors). https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P100LW9G.TXT
30. UK legislation (retained EU law) - Commission Regulation (EU) 2017/1151, Annex 40: ISO 15765-4 as OBD communication link. http://legislation.gov.uk/eur/2017/1151/annex/40/adopted
31. SAE Mobilus - On-board diagnostics (OBD) topic page: SAE J1979 regulated OBD services. https://saemobilus.sae.org/topics/electrical-electronics-and-avionics/on-board-diagnostics-obd
32. Nexperia - On-Board Charger (OBC) + DC-DC Converter Techbook (power conversion between grid, HV battery and LV system). https://www.nexperia.com/dam/jcr:445b12dc-e4a4-4bf2-a397-ccb9347039d1/OBC+DCDC_Techbook_final.pdf
