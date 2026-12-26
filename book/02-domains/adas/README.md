# ADAS and Automated Driving Domain

> **Status:** Draft for review (2026-12-25).
> **Naming:** In this page **ADAS** covers driver-support features at SAE J3016 Levels 0-2 (for example AEB, ACC, LKA, parking assist and driver monitoring) and **AD** covers automated driving at Levels 3-5 (conditional, high and full automation). The split describes who performs the driving task; it is not a safety or ASIL classification.
> **Conventions:** **normative** = standard or regulation clause; **vendor** = datasheet, OEM, Tier-1 or silicon-vendor claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. Sources were accessed 2026-12-25.

## 1. Domain Scope and Boundaries

### 1.1 What the domain owns

The ADAS/AD domain turns sensor data into a model of the driving environment and then into warnings, motion requests or full execution of the dynamic driving task (DDT) inside an operational design domain (ODD). The SAE J3016 taxonomy defines six levels of driving automation, from Level 0 (no driving automation) to Level 5 (full driving automation), by who performs the DDT and the DDT fallback ([SAE J3016_202104](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2)) **(normative)**. The edition current at the time of writing is **J3016_202609** (published 20 September 2026), which keeps Levels 0-5 and states that its revised plain-language level descriptors are not the definitions of the levels ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles); [CASRAI J3016 guide](https://casrai.org/guides/sae-j3016)) **(normative)**.

| SAE level | Level name (J3016) | Who performs the DDT | Who handles DDT fallback and monitoring | Typical ADAS/AD features |
|---|---|---|---|---|
| 0 | No Driving Automation | Driver | Driver | Forward collision warning, lane departure warning, surround view, momentary active-safety intervention such as AEB |
| 1 | Driver Assistance | Driver plus system, for either lateral or longitudinal control | Driver | ACC (longitudinal only), lane keeping assist (lateral only) |
| 2 | Partial Driving Automation | System for both lateral and longitudinal control; driver supervises | Driver monitors and intervenes | Highway assist (ACC plus lane centring), traffic-jam assist, driver-supervised parking assist |
| 3 | Conditional Driving Automation | Automated driving system (ADS) within its ODD | Fallback-ready user responds to intervention requests | Traffic Jam Pilot (Honda, 2021), DRIVE PILOT (Mercedes-Benz, Germany, up to 95 km/h) |
| 4 | High Driving Automation | ADS within its ODD | ADS performs DDT fallback and reaches a minimal risk condition (MRC) | Driverless robotaxi (Waymo One), geofenced automated valet parking |
| 5 | Full Driving Automation | ADS under all conditions in which humans can drive | ADS | No series-production system identified as of 2026-12-25 |

Levels, fallback roles and the ODD follow J3016_202104 ([SAE J3016_202104](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2)) and the German KBA summary ([KBA Automatisierungsstufen](https://www.kba.de/DE/Themen/Marktueberwachung/Produktpruefungen/Pruefinhalte/AutomatisiertesAutonomesFahren/Automatisierungsstufen/Automatisierungsstufen_node.html)) **(normative/regulator)**. The 2026 J3016 plain-language descriptors read: Level 1 "driver support for steering OR speed" with continual supervision; Level 2 "driver support for steering AND speed" with continual supervision; Level 3 "automated driving under defined conditions, with human driving needed following an alert or evident vehicle malfunction"; Level 4 "automated driving under defined conditions, with human driving not needed to mitigate risk"; Level 5 "automated driving under all conditions in which humans can drive" ([SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles)) **(normative)**. There is no Level 6, and a feature name or marketing term does not determine the level.

The domain owns:

- **Environmental perception:** cameras, radar, LiDAR and ultrasonic sensing; object detection and tracking; lane, road-edge, free-space and drivable-area detection; traffic sign and signal recognition; sensor blockage, contamination and calibration monitoring.
- **Sensor fusion and world model:** time and coordinate alignment, object and free-space fusion, cross-modality plausibility checks, sensor health and degraded-sensor fallback.
- **Localization:** GNSS, IMU, wheel odometry, map matching and HD-map-based positioning. Mercedes-Benz, for example, describes a high-precision positioning system and HD map combined with LiDAR, camera, radar and ultrasonic data for DRIVE PILOT ([Mercedes-Benz DRIVE PILOT](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot.html)) **(vendor)**.
- **ODD monitoring and feature arbitration:** deciding whether a feature may be offered or stays active, based on road type, speed, weather, visibility, sensor availability and driver state ([SAE J3259](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems)) **(normative taxonomy)**.
- **Path and motion planning:** behaviour decisions, trajectory planning, longitudinal and lateral motion requests, and for L3-L5 the complete DDT including fallback.
- **ADAS functions:** AEB, ACC, lane keeping and lane centring, lane-change assist, blind-spot warning, parking assist and automated parking, traffic-jam assist, and driver monitoring warnings.
- **Driver monitoring (DMS) and HMI content:** drowsiness and distraction detection, hands-on and eyes-off state, takeover requests, warning escalation and telltale content.
- **Safety supervision and fallback:** independent plausibility and limit checks on planning outputs, degradation management, minimal risk manoeuvre (MRM) and safe state.
- **Recording, diagnostics and version management:** EDR/DSSAD event support, UDS diagnostics, and version pinning of models, maps, calibration and software together with the platform teams.

### 1.2 What the domain does not own

- **Actuation and vehicle dynamics:** brake hydraulics and ESP/ESC, steering motor drive and steering feel, stability control and torque arbitration belong to the [chassis](../chassis/README.md) and [powertrain](../powertrain/README.md) domains. ADAS/AD issues motion requests; chassis and powertrain arbitrate them against driver input and stability interventions.
- **Power modes, power distribution and cleaning hardware:** 12 V/48 V supply, sleep/wake, sensor washer pumps, heaters and wiper control belong to [body](../body/README.md) and zonal controllers.
- **Displays and cockpit HMI hardware:** cluster, HUD, centre display rendering, audio playback hardware and apps belong to [infotainment](../infotainment/README.md) and body; ADAS/AD supplies warning content, priority and timing.
- **Connectivity and V2X radio:** V2X on-board unit, GNSS receiver hardware, cellular link, V2X PKI and OTA download belong to [connectivity](../connectivity/README.md).
- **Network backbone and gateways:** Ethernet topology, TSN configuration, CAN/LIN gateways, routing and network management belong to the [E/E architecture](../../01-vehicle-ee-architecture/README.md) and zonal controllers.
- **Crash sensing and restraint deployment:** the airbag control unit decides that a crash occurred.
- **Off-board systems:** HD-map backends, fleet data platforms, OTA campaign policy and V2X PKI are external systems even when the OEM operates them.

### 1.3 Interfaces, overlaps and operating conditions

| Interface partner | ADAS/AD provides | ADAS/AD receives |
|---|---|---|
| Chassis (brakes, steering, ESC) | Acceleration/braking requests, steering angle or torque/trajectory requests, actuator enable, arbitration priority | Actuator status, wheel speeds, yaw rate, steering angle, brake pressure, driver brake/steer input, ESC intervention |
| Powertrain (VCU, inverter, transmission) | Torque requests, gear or park requests for parking manoeuvres | Actual torque, gear state, derating and power limits, vehicle speed |
| Body and zonal controllers | Sensor cleaning/heating requests, telltale lamp requests, wake/hold requests | Power mode, lighting/rain/ambient data, cleaning status, wiper state, door/latch state |
| Infotainment and cockpit | Warning content, takeover request, feature status, hands-on/eyes-off state | Driver selections, HMI readiness, DMS state where DMS is hosted in the cockpit |
| Connectivity | Telemetry/diagnostic payloads, map and OTA client requests | GNSS position/time, HD-map tiles, V2X warnings, OTA packages |
| Gateway and network | Service announcements, log uploads, diagnostics | Routed vehicle state signals, time synchronisation, diagnostic requests |
| Platform and OTA | Version, health and install results | Update packages, rollback and configuration commands |

Operating conditions that shape the domain:

- **ODD:** defined by SAE J3016 as environmental, geographical and time-of-day restrictions plus the requisite presence or absence of traffic or roadway characteristics ([SAE J3259](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems); [SAE J3016_202104](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2)) **(normative)**. ODD limits are functional safety limits, not merely marketing descriptions, and must be monitored closely enough to detect ODD exits **(assumption/practice)**.
- **Speed envelope:** set by the ODD and by regulation. UN Regulation No. 157 (Automated Lane Keeping Systems, ALKS) originally allowed up to 60 km/h; the 01 series of amendments, in force 4 January 2023, permits specified maximum speeds up to 130 km/h, conditional on an MRM lane-change capability above 60 km/h ([UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227); [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf)) **(normative)**. Mercedes-Benz DRIVE PILOT was approved in Germany up to 95 km/h in December 2024, from an earlier 60 km/h limit ([Mercedes-Benz](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot-95-kmh.html)) **(vendor/OEM, with KBA approval)**.
- **Weather, lighting and visibility:** fog, rain, spray, snow, low sun, night, tunnels and roadworks degrade sensors and therefore the usable ODD; this is a SOTIF concern (section 5.1).
- **Power modes:** off/sleep, standby/accessory, ready/driving, charging, low-speed manoeuvre and parking; low-voltage or supply loss must trigger defined degradation.
- **Driver state:** for L2, continual supervision; for L3, a fallback-ready user who is receptive to takeover requests; DMS and hands-on sensing inform availability and escalation.
- **Temperature, vibration, EMC and contamination:** domain controllers and sensors must survive engine-bay/roof/bumper environments, and sensor covers must stay clean enough for perception.

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical Examples | Interfaces / Networks |
|---|---|---|---|
| ADAS/AD domain controller (ADCU, AD HPC) | ECU | ZF ProAI; Bosch DASy, Continental ADCU, Visteon DriveCore and Magna MAX4 (named in a 2020 domain-controller market report); NVIDIA DRIVE Hyperion (two DRIVE AGX Thor SoCs on one board); Mobileye SuperVision ECUs with two EyeQ 6 High SoCs ([ZF ProAI](https://www.zf.com/products/en/cars/products_64166.html); [GlobeNewswire market report](https://www.globenewswire.com/en/news-release/2020/09/07/2089518/28124/en/Global-Chinese-Automotive-Domain-Control-Unit-DCU-Market-2019-2020-Globally-Visteon-Continental-Bosch-Aptiv-Dominate-the-Cockpit-DCU-Market.html); [NVIDIA in-vehicle computing](https://www.nvidia.com/en-us/solutions/autonomous-vehicles/in-vehicle-computing); [Mobileye SuperVision](https://www.mobileye.com/products/super-vision/)) **(vendor/market report)** | Automotive Ethernet (1000BASE-T1/multi-GB), CAN FD, PCIe and CSI-2 inside the SoC; SOME/IP, DDS, UDS/DoIP ([TI TDA4VM datasheet](https://www.ti.com/lit/ds/symlink/tda4vm.pdf)) |
| Safety MCU / safety island | Processor and safety supervisor | Infineon AURIX TC3x/TC4x; NXP S32G safety processor; TI Jacinto 7 MCU island (lockstep Cortex-R5F); Qualcomm Snapdragon Ride Flex ASIL-D safety island ([NXP block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf); [TI Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [Qualcomm Snapdragon Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)) **(vendor)** | Internal cross-domain interconnect, CAN FD, Ethernet with TSN, SPI; runs Classic AUTOSAR or a safety RTOS |
| Front ADAS camera (smart camera) | Sensor / ECU | Main and narrow front cameras; Mobileye SuperVision camera set includes a 120° 8 MP main camera and a 28° 8 MP narrow camera ([Mobileye SuperVision](https://www.mobileye.com/products/super-vision/)) **(vendor)** | GMSL/coax or Automotive Ethernet; hardware trigger or gPTP timestamp |
| Surround and parking cameras | Sensor | 4-8 surround cameras, rear camera, mirror cameras (DRIVE PILOT uses cameras in the exterior mirrors and a rear-window camera) ([Mercedes-Benz](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot.html)) **(vendor)** | GMSL/coax or Ethernet to ADCU or parking ECU |
| In-cabin DMS / OMS camera | Sensor | Stereo-infrared driver camera (DRIVE PILOT uses one to assess driver receptivity), IR/RGB DMS cameras ([Mercedes-Benz First Responder Interaction Plan](https://www.mbusa.com/content/dam/mb-nafta/us/owners/drive-pilot/DRIVE_PILOT_First_Responder_Interaction_Plan.pdf)) **(vendor)** | Private link to DMS ECU, cockpit controller or ADCU |
| Radar | Sensor / ECU | 77 GHz front long-range radar plus corner/medium/short-range radars; 4D imaging radar | CAN FD for object data or Ethernet for raw data; synchronisation input |
| LiDAR | Sensor / ECU | 905 nm or 1550 nm, rotating or solid-state, mounted in the grille, roof or fenders | Ethernet 1000BASE-T1, PTP/gPTP time sync; heater and washer |
| Ultrasonic sensors | Sensor | 8-12 bumper-mounted parking sensors | LIN or private bus via parking ECU |
| GNSS, IMU, odometry and HD map | Sensor / localization source | Multi-band GNSS with RTK, IMU, wheel speeds, HD map and map matching | Ethernet or CAN FD; map stored locally and updated via OTA |
| V2X on-board unit (OBU) | ECU (connectivity) | C-V2X PC5 (LTE-V2X Rel-14/15, NR-V2X Rel-16) or ITS-G5/DSRC OBU | 5.9 GHz PC5 sidelink and cellular Uu; Ethernet to ADAS ([5GAA](https://5gaa.org/c-v2x-explained/)) |
| Motion actuators shared with chassis and powertrain | Actuator | Electric power steering or steer-by-wire, ESP/ESC or brake-by-wire, e-motor/inverter torque, transmission | CAN FD or private chassis bus; E2E-protected; ASIL D interfaces are common **(assumption/practice)** |
| HMI outputs | Actuator / HMI | Cluster telltales, warning chimes, HUD, seatbelt vibration, takeover request display | CAN FD or Ethernet to cluster, cockpit and body controllers |
| Sensor cleaning and thermal hardware | Subsystem | Heated camera and LiDAR covers, washer nozzles, blowers | LIN or CAN FD from body/zonal controller |
| Event data recorder (EDR) / DSSAD | ECU / storage | EDR for event data; Data Storage System for Automated Driving (DSSAD) records when the ADS is active and lane changes initiated by the system ([UNECE](https://unece.org/media/transport/Vehicle-Regulations/press/368227)) | Internal storage; readout through UDS or service tools |
| Gateway and zone controllers | ECU | Central gateway, zonal controller, Ethernet switch | CAN FD, LIN and Automotive Ethernet; TSN and gPTP |

The following table compares the main sensing modalities. Ranges and fields of view are **illustrative**, design-specific and not a specification of any product.

| Modality | What it measures | Typical role | Range and coverage *(illustrative)* | Main limitations |
|---|---|---|---|---|
| Camera | Intensity/colour, texture, motion | Object classification, lanes, traffic signs and signals, vulnerable road users; wide (up to 195°) and narrow (about 28-120°) lenses are combined in the Mobileye SuperVision camera set ([Mobileye](https://www.mobileye.com/products/super-vision/)) **(vendor)** | No single range: depends on lens, resolution and target; narrow lenses reach farthest | Glare, low sun, night, fog, spray and dirt; no direct depth; ML perception limitations |
| Radar (77 GHz) | Range, radial velocity, angle | ACC, AEB, blind-spot and cross-traffic functions, free-space and motion measurement | Short-range about 0.2-30 m, mid-range about 30-80 m, long-range about 80->200 m, with vendor claims up to about 250 m ([NXP](https://blog.nxp.com/automotive/radar-camera-and-lidar-for-autonomous-cars); [HELLA](https://www.hella.com/techworld/en/lounge/sensor-types-for-driver-assistance-systems-at-a-glance)) **(vendor/illustrative)** | Lower angular resolution than camera or LiDAR; reflection and static-object ambiguity; occlusion; interference; cannot read signs or colours |
| LiDAR | 3D point cloud, geometry, surface reflectivity | Precise 3D object shape, free-space and localization support; redundant depth confirmation | About 200 m typical for 905 nm in good weather with restricted field of view; 1550 nm designs cited at about 200-300 m ([NXP](https://blog.nxp.com/automotive/radar-camera-and-lidar-for-autonomous-cars); [HELLA](https://www.hella.com/techworld/en/lounge/sensor-types-for-driver-assistance-systems-at-a-glance); [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8400151)) **(vendor/illustrative)** | Fog, rain, spray and contamination reduce range; cost; eye-safety power limits; moving parts in some designs |
| Ultrasonic | Distance to nearest object | Parking, close-range obstacle detection and low-speed manoeuvres | About 15 cm to 5.5 m in mass-market designs ([NRCan review](https://publications.gc.ca/collections/collection_2022/cnrc-nrc/NR16-378-2022-eng.pdf)) **(illustrative)**; short-range specialists for parking and blind-spot functions ([HELLA](https://www.hella.com/techworld/en/lounge/sensor-types-for-driver-assistance-systems-at-a-glance)) | Short range; limited at higher speed; affected by snow and soft or absorbing surfaces |
| GNSS, IMU, wheel odometry and HD map | Absolute position, heading, motion and map context | Localization, lane-level positioning, map-based planning inputs | Centimetre-to-metre accuracy depends on RTK, corrections and map quality **(illustrative)** | Tunnels, urban canyons, multipath, jamming and spoofing; map freshness; no direct obstacle detection |

**Networks and time.** High-bandwidth camera, radar and LiDAR streams typically use point-to-point links (GMSL/coax or 1000BASE-T1 Ethernet) into the domain controller, while vehicle motion signals and actuator requests use CAN FD or a private chassis bus **(assumption/practice)**. Ethernet is time-synchronised with gPTP (IEEE 802.1AS) or PTP so that fusion can align timestamps from different sensors; AUTOSAR Adaptive distributes time through its Time Synchronization functional cluster and uses service-oriented communication such as SOME/IP or DDS ([MathWorks](https://www.mathworks.com/help/autosar/ug/autosar-platform-comparison.html); [glossary](../../00-front-matter/glossary.md)) **(normative platform support)**. TSN, firewalls and ECC-protected memory are used to protect timing and data between mixed-criticality domains ([TI Jacinto 7 safety](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [NXP block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf)) **(vendor)**.

## 3. Core Functions and Subfunctions

The canonical processing chain is: **sense -> time-synchronise -> perceive -> fuse -> localise -> check ODD and sensor health -> predict -> plan -> safety-check -> request motion -> actuate -> feed back to the driver and to logs**. Each stage adds latency and can fail or be performance-limited, so latency, ODD and SOTIF arguments are owned across the whole chain rather than per function **(assumption/practice; consistent with [G5-013/G5-014](../../../research/G5_domain_deep_dive.md))**.

| Function | Subfunctions | Owning ECU (typical) | Safety relevance |
|---|---|---|---|
| Environmental perception | Camera, radar, LiDAR and ultrasonic object detection and tracking; lane, road-edge and free-space detection; traffic sign/signal recognition; blockage, contamination and calibration monitoring | ADCU high-performance SoC and smart sensor ECUs | Set by HARA. Perception outputs are commonly developed to QM-ASIL B while the decision path is ASIL D; NXP notes that ADAS compute may not have ASIL D capability, and TI's Jacinto 7 main domain is ASIL-B while its MCU island is ASIL-D ([NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf); [TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf)) **(vendor/practice)** |
| Sensor fusion and world model | Time/space alignment; object and track fusion; free-space fusion; cross-modality plausibility; degraded-sensor fallback | ADCU | Set by HARA; typically up to ASIL B(D) with decomposition in public AUTOSAR HAD examples (2 x ASIL B(D)) ([AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf)) **(vendor/standard example)** |
| Localization | GNSS/RTK plus IMU and wheel odometry; map matching; landmark/feature localization; HD-map version check | ADCU with connectivity GNSS and map storage | Set by HARA; high integrity for lane-level positioning in L3/L4 **(assumption)** |
| ODD monitoring and feature arbitration | ODD conditions (road type, speed, weather, visibility, sensor availability, driver state); enable/inhibit; availability display; driver override | ADCU, HMI | Set by HARA; ASIL B-D depending on the function's control authority **(assumption)** |
| Path and motion planning | Behaviour decision, trajectory and motion-request generation, comfort/jerk limits, arbitration with driver input through chassis | ADCU to chassis/powertrain | ASIL D decision path is typical; NXP describes path planning and actuation as driving the ASIL D requirement, with the safety processor acting as a redundant evaluator ([NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf)) |
| Longitudinal and lateral driver support (L1/L2) | ACC, lane keeping and lane centring, lane-change assist, traffic-jam assist, blind-spot warning, forward collision warning | ADCU plus chassis/powertrain actuators | Set by HARA; ASIL B-D is common for motion interventions **(assumption; see AEB case study below)** |
| Active safety interventions | AEB for vehicles and vulnerable road users, emergency steering assist, collision avoidance | ADCU plus ESC/EPS | Set by HARA. Public examples span ASIL B for an AEB safety goal in a simulation-based HARA study and ASIL D for a forward-collision-warning example rated S3/E4/C3 ([ScienceDirect](https://www.sciencedirect.com/science/article/pii/S0026271419307954); [Synopsys](https://www.synopsys.com/articles/processor-safety-adas-automotive-systems.html)) |
| Parking and low-speed manoeuvres | Ultrasonic and surround perception, parking path planning, automated parking, remote parking, geofenced automated valet parking | Parking ECU or ADCU with body and chassis | Set by HARA; ASIL B-D depending on speed and control authority **(assumption)** |
| Driver monitoring and HMI | Drowsiness and distraction detection, hands-on/eyes-off detection, takeover readiness, warning escalation, telltales, chimes, HUD | DMS ECU, cockpit, ADCU, body and infotainment | QM-ASIL B **(assumption)**; driver drowsiness and distraction warnings are regulatory requirements in the EU **(normative)**; safety-relevant for L3 handover |
| Fallback and minimal risk manoeuvre | Handover request escalation, driver non-response handling, MRM to a controlled stop, hazard lamps, safe stop | ADCU/safety island to chassis and body | ASIL D typical for L3/L4 fallback **(assumption)**; UN R157 requires the ALKS to manage failures and perform an MRM **(normative)** |
| Safety supervision | Independent plausibility, latency and limit checks on SoC decisions; actuator-command monitoring; watchdog; degraded mode; safe state | Safety MCU / safety island | ASIL D in vendor examples: TI MCU island ASIL-D, NXP safety processor ASIL D ([TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf)) **(vendor)** |
| V2X input | Receive and validate BSM, CAM, DENM, MAP and SPaT messages; forward hazard information to fusion, planning and HMI | V2X OBU (connectivity) to ADCU | QM-ASIL B as an advisory input; higher if a driving function depends on it **(assumption; set by HARA)**; connectivity owns message transport and validation ([connectivity domain](../connectivity/README.md)) |
| Diagnostics, recording and update support | DTCs and freeze frames, sensor calibration routines, EDR/DSSAD events, version pinning of model/map/calibration, OTA installation | ADCU | QM-ASIL B **(assumption)**; UN R156/R157 update and recording obligations apply **(normative)** |

**Timing and detection-range examples.** Requirements for perception range are derived from stopping distance, speed and the ODD, not from sensor datasheets. UN R157 illustrates the link: for ALKS with a deceleration assumption of 5 m/s², the declared minimum forward detection range rises from 46 m at a specified maximum speed of 60 km/h to 150 m at 130 km/h ([UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf)) **(normative)**. An end-to-end sense-to-actuate latency budget is an engineering allocation inside the fault-tolerant time interval; for example, a 150 ms object-to-brake-request budget *(illustrative)* would need to be split across sensor exposure, transport, fusion, planning, safety check, bus latency and actuator response **(assumption)**.

## 4. Software Platform Choices

An ADAS/AD domain controller is a heterogeneous, mixed-criticality computer, not a single software stack. The usual pattern is a high-performance SoC (application CPU cores, GPU, NPU/AI accelerator, ISP, DSP) running perception, fusion and planning on Linux, QNX or Adaptive AUTOSAR, together with a **safety island** or external safety MCU running Classic AUTOSAR or a safety RTOS for monitoring, vehicle interface and fallback **(assumption/practice, based on the vendor architectures cited below)**. A hypervisor isolates safety and rich-OS partitions.

| Platform or component | Typical use in ADAS/AD | Why it is chosen | Notes and sources |
|---|---|---|---|
| Adaptive AUTOSAR (AP) | Adaptive applications on the SoC: perception/planning modules, service-oriented communication (`ara::com` with SOME/IP or DDS), execution management, platform health management, time synchronisation, Update and Configuration Management (UCM) | Service-oriented architecture, POSIX operating system interface (PSE51), C++, parallel and dynamic applications, high-performance and virtualised platforms | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AP software architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf); [MathWorks comparison](https://www.mathworks.com/help/autosar/ug/autosar-platform-comparison.html) **(normative platform)**. AUTOSAR states that the Adaptive Platform is not a complete safe solution by itself and that using it does not imply ISO 26262-10 compliance ([AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf)) |
| Classic AUTOSAR (CP) | Safety MCU or vehicle-interface partition: CAN FD stack, vehicle state acquisition, actuator request/feedback, E2E protection, watchdog integration; radar and smart-sensor ECUs | Hard real-time, OSEK OS, statically configured signal-based communication, deterministic behaviour | [MathWorks comparison](https://www.mathworks.com/help/autosar/ug/autosar-platform-comparison.html); [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) **(normative platform)** |
| QNX OS for Safety and QNX Hypervisor for Safety | Safety partition RTOS and mixed-criticality hypervisor on the SoC | Microkernel real-time OS; vendor states certification to ISO 26262 ASIL D, IEC 61508 SIL 3 and ISO/SAE 21434 for the OS, and ASIL D pre-certification for the hypervisor | [QNX OS for Safety](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety) **(vendor)** |
| Linux (vendor kernel, PREEMPT_RT where used) | Rich OS on application cores for perception/ML runtimes, orchestration, containers, logging and tooling; typically a QM partition under a hypervisor | Large driver and ML ecosystem, fast feature development, container reuse | Qualcomm states that Snapdragon Ride Flex supports Linux, Android and QNX guests under a safe hypervisor ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)) **(vendor)**. Mainline Linux is generally treated as QM in mixed-criticality ADAS architectures **(assumption/practice)** |
| Android Automotive OS | Cockpit/HMI guest: maps display, DMS UI, settings and user interaction | App ecosystem and HMI framework | Not the safety-critical ADAS path; isolated from safety partitions **(assumption/practice)** |
| Hypervisor | Splits the SoC into a safety VM (QNX or RTOS) and performance VMs (Linux, Android, Adaptive AUTOSAR) with CPU, memory and peripheral isolation | Enables mixed-criticality consolidation with freedom from interference | Qualcomm describes QM, ASIL-B and ASIL-D workloads running concurrently under a safe hypervisor on Ride Flex ([Qualcomm](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality)); QNX states ASIL D pre-certification for its hypervisor ([QNX](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety)) **(vendor)** |
| GPU, NPU, AI accelerator and ISP | Camera ISP, CNN/transformer inference, point-cloud processing, occupancy networks, visualisation | High throughput per watt for perception; heterogeneous compute | Vendor compute figures are listed in the table below; they are not comparable benchmarks |
| Safety island and external safety MCU | Independent monitoring of SoC decisions, fallback path, vehicle interface, actuator enable/firewall, safe-state control | Hardware isolation, lockstep cores, independent clock/reset/power domains; deterministic real-time | [TI Jacinto 7](https://www.ti.com/lit/po/sprad57/sprad57.pdf) (main domain ASIL-B, MCU island ASIL-D); [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) (ASIL D safety processor as redundant evaluator); [Infineon](https://community.infineon.com/t5/Blogs/ADAS-AD-Why-an-external-safety-MCU-remains-a-cornerstone-for-safety-alongside/ba-p/1097534) argues an external AURIX safety MCU remains necessary for L2+ despite on-chip safety islands **(vendor)** |
| Development, test and update tooling | SIL/HIL with sensor injection, log replay, scenario simulation, CI regression, OTA/UCM staging | Perception and planning cannot be validated by road testing alone; SOTIF validation needs scenario coverage | [TÜV SÜD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf); [UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) |

**Illustrative compute and vendor examples.** All figures below are vendor claims and are not measured results or comparable across architectures; TOPS depends on numeric precision, sparsity, memory bandwidth and the workload mix **(assumption)**.

| Vendor platform | Positioning claimed by vendor | Illustrative compute figure *(vendor claim)* | Source |
|---|---|---|---|
| NVIDIA DRIVE AGX Orin | Scalable platform from L2+ to autonomous driving; vendor claims ASIL-D compliance and redundancy | 254 TOPS | [NVIDIA in-vehicle computing](https://www.nvidia.com/en-us/solutions/autonomous-vehicles/in-vehicle-computing) |
| NVIDIA DRIVE Thor | Centralised car computer unifying ADAS/AD, parking, DMS and cockpit; follow-on to Orin | Up to 2,000 TFLOPS | [NVIDIA DRIVE Thor announcement](https://nvidianews.nvidia.com/news/nvidia-unveils-drive-thor-centralized-car-computer-unifying-cluster-infotainment-automated-driving-and-parking-in-a-single-cost-saving-system) |
| Mobileye EyeQ 6 High | Premium ADAS to autonomous driving; two EyeQ 6 High SoCs power SuperVision, which still requires the driver's full attention | 34 DL TOPS (int8), 7 nm | [Mobileye EyeQ](https://www.mobileye.com/technology/eyeq-chip/); [Mobileye SuperVision](https://www.mobileye.com/products/super-vision/) |
| Qualcomm Snapdragon Ride and Ride Flex | Snapdragon Ride supports 11 cameras and 7 radars for L2+; Ride Flex runs cockpit, ADAS and AD on one SoC with a dedicated ASIL-D safety island, safe hypervisor and multi-OS support | Not stated as a single TOPS value in the cited sources | [Qualcomm whitepaper](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf); [Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) |
| ZF ProAI | Automotive-grade central computer for ADAS to AD; multi-domain edition can host ADAS/AD, chassis and IVI | Up to 1,500 TOPS; 3-5 TOPS per watt; series production of a high-performance version since end of 2024 | [ZF ProAI](https://www.zf.com/products/en/cars/products_64166.html) |
| NXP S32G | Safety processor for ADAS domain controllers; lockstep Cortex-M7 and Cortex-A53 cores, hardware security engine | Not a TOPS-class AI device; positioned for ASIL D supervision and networking | [NXP block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) |

**Platform decision guide** **(assumption/practice)**:

- Hard real-time vehicle interface, actuator-request supervision and independent fallback belong on an MCU or safety island with Classic AUTOSAR or a certified safety RTOS.
- High-throughput perception, fusion and planning belong on the performance SoC with Adaptive AUTOSAR on QNX or Linux, vendor AI runtimes and a hypervisor where rich OS and safety OS coexist.
- Consolidating cockpit, ADAS and AD on one SoC (for example Snapdragon Ride Flex or a multi-domain ProAI) requires demonstrated spatial and temporal isolation, not only hardware features.
- Dynamic deployment and over-the-air updates of models, maps and calibration require UCM-style update management with A/B slots, rollback and version pinning.

Related platform pages: [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [HPC](../../03-platform/hpc/README.md), [Middleware](../../03-platform/middleware/README.md), [Diagnostics](../../03-platform/diagnostics/README.md) and [OTA](../../03-platform/ota/).

## 5. Safety, Security, Diagnostics, and Update Concerns

### 5.1 Safety

**Functional safety (ISO 26262:2018).** ISO 26262:2018 is the published edition of the road-vehicle functional safety standard; the ISO catalogue lists Part 1 at stage 90.92 "to be revised", with an ISO/DIS 26262-1 draft in development as of 2026-12-25 ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html)) **(normative)**. Hazard analysis and risk assessment (HARA) rates severity, exposure and controllability and assigns each safety goal an ASIL from A to D (or QM where no ASIL is assigned), where ASIL D is the most stringent level ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [glossary](../../00-front-matter/glossary.md)) **(normative)**. ISO 26262-9 covers ASIL decomposition, coexistence of elements, dependent-failure analysis and safety analyses ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html)) **(normative)**. There is **no standard-mandated ASIL per ADAS feature**; the allocation is the result of the item's HARA. The table below summarises public examples of how allocations and safety architectures are done in practice; they illustrate a range, not a rule.

| Scope | Public example or typical practice | Source |
|---|---|---|
| Perception on the high-performance SoC | Commonly developed to QM-ASIL B; TI Jacinto 7 main domain supports ASIL-B while the MCU island supports ASIL-D; NXP notes ADAS compute may not have ASIL D capability | [TI](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) **(vendor)** |
| Decision, path planning and actuation | ASIL D; an independent ASIL D safety processor evaluates the decision of the ADAS compute as a redundant path | [NXP](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) **(vendor)** |
| L3/L4 highly automated driving | AUTOSAR's safety overview analyses a highly automated driving scenario assumed to be ASIL D, including 2 x ASIL B(D) redundancy and QM(D) plus ASIL D(D) partitions | [AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) |
| AEB | A simulation-based HARA study rated the safety goal "AEBS brakes when there are obstacles in front" as ASIL B | [ScienceDirect](https://www.sciencedirect.com/science/article/pii/S0026271419307954) (one study) |
| Forward collision warning | An example rating S3/E4/C3 yields ASIL D; the article notes that moving from warning to active collision avoidance raises the ASIL because controllability shifts from driver to vehicle | [Synopsys](https://www.synopsys.com/articles/processor-safety-adas-automotive-systems.html) **(vendor article)** |
| L3 production system redundancy | Mercedes-Benz DRIVE PILOT designs braking, steering, power supply and parts of the sensor system with physical and functional redundancy; more than 30 sensors are cited | [Mercedes-Benz redundancy](https://group.mercedes-benz.com/innovation/product-innovation/autonomous-driving/redundancy-drive-pilot.html) **(vendor)** |

**Safety of the intended functionality (SOTIF, ISO 21448:2022).** ISO 21448:2022 provides an argument framework and guidance for the absence of unreasonable risk due to hazards caused by functional insufficiencies: insufficient specification of the intended functionality at vehicle level, or insufficient specification or performance of E/E elements ([ISO 21448:2022](https://www.iso.org/standard/77490.html)) **(normative)**. It applies to functions where proper situational awareness is essential and is derived from complex sensors and algorithms, especially emergency intervention systems and driving automation at Levels 1-5; reasonably foreseeable misuse is in scope; faults covered by ISO 26262, cybersecurity threats and hazards directly caused by the technology (for example laser eye damage) are out of scope ([ISO 21448:2022](https://www.iso.org/standard/77490.html)) **(normative)**. SOTIF analysis works with triggering conditions and scenario areas (known safe, known unsafe, unknown unsafe, unknown safe), aiming to shrink the unsafe areas by improving the function, restricting the ODD and validating the residual risk ([TÜV SÜD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf); [PwC Japan SOTIF activities](http://www.pwc.com/jp/ja/knowledge/column/automotive-research-and-development/iso-sotif2.html)) **(normative framework; secondary summaries)**. For AI/ML elements, ISO/PAS 8800:2024 (December 2024) addresses safety-related properties of AI systems, including output insufficiencies, systematic errors and random hardware errors of AI elements ([ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html)) **(normative PAS)**.

**Fail-operational versus fail-safe degradation.** In engineering usage (not a single ISO 26262 definition), **fail-safe** means that after a fault the system transitions to a defined safe state, whereas **fail-operational** means that it continues to perform its safety-related function, possibly in a degraded form, long enough to reach a safe state **(assumption/convention)**. The required behaviour follows from the safety goals, the automation level and the regulation:

- **L0-L2:** the driver is the fallback. On a fault or ODD exit the feature should degrade or disengage without creating a hazardous loss of assist, and the driver must be informed **(assumption/practice)**.
- **L3:** the ADS performs the DDT within its ODD and the fallback-ready user must respond to a request to intervene ([SAE J3016_202104](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2)). UN R157 defines the handover from the ALKS to the driver, requires that the driver can override the system at any time, and requires the capability to come to a stop if the driver does not respond appropriately ([UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf)) **(normative for ALKS)**. Mercedes-Benz states that if the fallback-ready user fails to take over, DRIVE PILOT brings the vehicle to a controlled stop with the hazard lamps on ([Mercedes-Benz DRIVE PILOT VSSA](https://group.mercedes-benz.com/dokumente/innovation/sonstiges/2023-03-06-vssa-mercedes-benz-drive-pilot.pdf)) **(vendor/OEM, regulatory context)**. Redundant steering, braking, power and sensing keep the vehicle manoeuvrable during handover ([Mercedes-Benz redundancy](https://group.mercedes-benz.com/innovation/product-innovation/autonomous-driving/redundancy-drive-pilot.html)) **(vendor)**.
- **L4-L5:** the ADS performs the DDT fallback and must reach an MRC without expecting a human to intervene ([SAE J3016_202104](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2)). WIRED reports that Waymo's driverless robotaxis carry two onboard computers to provide backup if something goes wrong on freeways ([WIRED](https://www.wired.com/story/waymo-robotaxis-can-now-take-highways-freeways/); [Waymo blog](https://waymo.com/blog/2025/11/taking-riders-further-safely-with-freeways/)) **(press/operator)**.

| Condition | Detection | Degraded behaviour **(assumption/practice)** | Safe state / recovery |
|---|---|---|---|
| One non-critical sensor blocked or failed | Sensor health, plausibility and fusion consistency checks | Continue with remaining modalities within a reduced ODD; show degraded status | Request takeover or MRM if the ODD is no longer met; DTC stored |
| Dazzle, low sun, fog, spray or snow | Image quality, contrast, range and fusion performance monitors | Reduce maximum speed and increase headway, or withdraw the feature; UN R157 requires ALKS to adapt speed to infrastructure, environment and sensing capability ([UN R157](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf)) | Handover request or MRM if performance is insufficient |
| SoC overload, thermal throttling or deadline miss | Platform health management, temperature and deadline monitors | Shed non-safety functions (logging, HMI extras, comfort features) and restrict the feature set | Safe stop if safety deadlines are missed |
| Safety MCU detects implausible or late motion request | Independent monitor and comparator | Limit, override or block the request; warn the driver | Fail-operational handover or MRM through the safety path |
| Brake or steering actuator fault | Actuator feedback and plausibility | Use the redundant actuator path where fitted; otherwise stop with the remaining actuator authority | MRC or controlled stop; DTC |
| Loss of primary power supply | Voltage monitors and redundant supply | Redundant supply keeps ADCU, safety island and actuators alive for handover or MRM | Controlled stop and safe hold |
| Network loss, timeout or E2E fault | E2E counters, CRC and timeouts | Do not apply stale commands; degrade or withdraw the feature | Handover request or MRM |
| Low battery voltage | Power management and voltage monitors | Inhibit activation and shed high-power ADAS loads | Park/standby state; DTC stored |

### 5.2 Security

- **ISO/SAE 21434:2021** specifies cybersecurity risk-management requirements across concept, product development, production, operation, maintenance and decommissioning of road-vehicle E/E systems, including components and interfaces ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)) **(normative)**. **UN R155** requires a Cybersecurity Management System (CSMS) for type approval and is closely mapped to ISO/SAE 21434; **UN R156** covers software updates and maps to ISO 24089 ([UK Vehicle Certification Agency](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating)) **(normative)**.
- **Attack surface specific to ADAS/AD** **(assumption/practice, informed by the cited research)**:
  - **Optical projection and physical spoofing of cameras:** "split-second phantom attacks" projected or displayed depthless objects caused a Tesla Model X (HW 2.5/3) Autopilot to brake for a projected pedestrian (from 18 to 14 mph) and to stop for a 500 ms phantom stop sign embedded in a digital advertisement, and caused false notifications on a Mobileye 630 ([ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359); [full text](https://eprint.iacr.org/2020/085.pdf)) **(research demonstration)**. The authors note that cross-checking with depth sensors was not sufficient in that experiment.
  - **Sensor blinding, jamming and spoofing:** low sun or intense light into cameras, radar interference, LiDAR spoofing, and GNSS jamming or spoofing.
  - **V2X and network inputs:** forged CAM/DENM/BSM or SPaT messages, replay, Sybil and denial-of-service attacks; insecure SOME/IP or DDS services; diagnostic abuse over UDS/DoIP (security access 0x27, authentication 0x29).
  - **ML and data:** training-data poisoning, adversarial inputs, model theft and tampered model, map or calibration packages.
  - **Update and supply chain:** compromised OTA server, signing keys, supplier build pipelines, debug ports and test interfaces.
- **Mitigations** **(assumption/practice)**: a secure-boot hardware root of trust and HSM for key storage; signed and encrypted update packages; authenticated diagnostics and vehicle-state gating of routines; sensor-modality cross-checks (camera against radar and LiDAR for depth, velocity and position plausibility) plus temporal consistency; sensor attack and blockage detection; network segmentation, firewalls and TSN; V2X certificate validation and misbehaviour detection (connectivity domain); access control, rate limiting, logging and intrusion detection; privacy-aware data handling; security monitoring and incident response under the CSMS. The Phantom of the ADAS authors propose the GhostBusters visual validation countermeasure, which is a research result rather than a claim of production deployment ([ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359)).

### 5.3 Diagnostics

- **UDS:** ISO 14229-1 is the application-layer Unified Diagnostic Services standard; the current edition is **ISO 14229-1:2026** (published June 2026), which cancels and replaces ISO 14229-1:2020 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html)) **(normative)**. UDS runs over CAN FD or over Ethernet through DoIP (ISO 13400) ([glossary](../../00-front-matter/glossary.md)).
- **Typical UDS services for the ADAS/AD controller** **(assumption/practice, service set is OEM-specific)**:
  - Session and control: 0x10 DiagnosticSessionControl, 0x11 ECUReset, 0x3E TesterPresent, 0x28 CommunicationControl, 0x85 ControlDTCSetting.
  - Data and faults: 0x22 ReadDataByIdentifier, 0x2E WriteDataByIdentifier, 0x19 ReadDTCInformation, 0x14 ClearDiagnosticInformation.
  - Routines and calibration: 0x31 RoutineControl for camera/LiDAR alignment and self-test, blockage counter reset, sensor calibration verification.
  - Security: 0x27 SecurityAccess and/or 0x29 Authentication.
  - Software update: 0x34 RequestDownload, 0x36 TransferData, 0x37 RequestTransferExit (platform/UCM flows typically own full update orchestration).
- **DTC strategy** **(assumption/practice)**: DTC groups typically cover sensor blockage or contamination, calibration not learned or drift, communication timeout or E2E failure, internal SoC/safety-MCU/watchdog faults, thermal or voltage faults, version or configuration mismatch, and DMS occlusion. DTC status bits and freeze-frame data (vehicle speed, supply voltage, temperature, feature state, sensor health, software versions) support workshop diagnosis; specific DTC numbers and snapshot contents are OEM-specific. Functional-safety diagnostics (lockstep, ECC, watchdog, program-flow monitoring, plausibility) are separate from service DTCs even when they result in a stored fault.
- **Logging and recording:** EDR stores event data; for L3 automated driving, DSSAD records when the automated driving system is active and, from the 01 series of UN R157, lane changes initiated by the system ([UNECE](https://unece.org/media/transport/Vehicle-Regulations/press/368227)) **(normative)**. Development and field logs (time-synchronised sensor, fusion, planning and actuator traces) need privacy controls and agreed retention.
- **Service calibration:** after windscreen replacement, bumper repair or a software update, camera and radar alignment routines (0x31) and a calibration-valid flag are used to block feature activation until calibration passes **(assumption/practice)**.

### 5.4 Update

- **UN R156 and SUMS:** manufacturers need a Software Update Management System; for every RXSWIN an auditable register of software versions and integrity data must exist; authenticity and integrity of updates must be protected; after a failed or interrupted update the vehicle must be able to restore the previous version or be placed in a safe state, with enough power and safe execution conditions; the user must be informed ([EUR-Lex UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng); [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf)) **(normative)**. ISO 24089:2023 specifies software update engineering requirements at organisational and project level ([ISO 24089:2023](https://www.iso.org/standard/77796.html)) **(normative support)**. AUTOSAR Adaptive provides Update and Configuration Management (UCM) for package installation, activation and rollback ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform)) **(normative platform)**.
- **ADAS/AD specifics** **(assumption/practice, informed by [G5-015](../../../research/G5_domain_deep_dive.md#g5-015))**:
  - **Pinned model, map and calibration triple:** perception and planning model versions, HD-map versions and sensor calibration sets should be released, validated and rolled back together as one approved combination; a mismatch should block feature activation.
  - **Change classification and re-approval:** changes that alter behaviour of type-approved functions (for example UN R157 ALKS software tracked by RXSWIN, or EU GSR-regulated functions) need regression evidence and a homologation-impact decision.
  - **A/B slots and rollback:** the ADCU keeps a known-good bootable slot; update activation occurs only when the vehicle is safely parked, power is sufficient and the ADS is not active; interrupted updates roll back.
  - **Post-update checks:** software self-test, sensor calibration validation, map integrity check and functional regression on the vehicle or HIL before re-enabling features.
  - **Fleet monitoring:** OTA-staged rollouts with disengagement, intervention, fault and near-miss telemetry to feed SOTIF field monitoring.

## 6. Key Requirement Categories

The ID examples below are **illustrative patterns only**: a `REQ-ADAS-*` / `SCN-ADAS-*` block is not yet allocated in the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), so no requirement records are defined in this README (see section 9).

| Category | What belongs here | Example IDs (illustrative pattern) |
|---|---|---|
| Functional | Feature behaviour inside the ODD, activation and deactivation conditions, driver override, handover, MRM, parking sequence, DMS warnings | `REQ-ADAS-FUNC-001` |
| Performance / timing | End-to-end sense-to-actuate latency budget, sensor timestamp accuracy and sync, control-loop period, detection range and field of view, takeover time budget, startup time | `REQ-ADAS-PERF-001` |
| Safety | Safety goals and ASIL, fault-tolerant time interval, safe states, fail-operational redundancy, E2E protection, FFI, plausibility monitor, watchdog | `REQ-ADAS-SAFE-001` |
| SOTIF | ODD definition and boundaries, triggering conditions, sensor degradation (fog, low sun, spray, contamination), unknown-scenario validation, field monitoring, foreseeable misuse | `REQ-ADAS-SOTIF-001` |
| Security | Secure boot, signed update, sensor spoofing plausibility checks, GNSS/V2X input validation, UDS authentication, intrusion detection, key management, logging | `REQ-ADAS-SEC-001` |
| Diagnostics / configuration | DTCs and freeze frames, UDS services, calibration routines, variant coding, version reporting, logging, RXSWIN reporting | `REQ-ADAS-DIAG-001` |
| Interface | Sensor interfaces and time synchronisation; vehicle signals (speed, yaw rate, steering angle, wheel speeds, brake/acceleration); motion request/feedback and arbitration; HMI signals; power modes | `REQ-ADAS-IF-001` |
| Environmental / EMC | Temperature and thermal, vibration and shock, IP sealing and condensation, EMC, supply-voltage range and transients | `REQ-ADAS-ENV-001` |
| Regulatory | UN R157 ALKS, EU General Safety Regulation features (AEB, lane keeping, ISA, DDAW, ADDW, EDR), UN R155/R156, UNECE R10 EMC | `REQ-ADAS-REG-001` |

Example requirement patterns **(illustrative; not approved requirement records)**:

- **Regulatory-derived (UN R157 01 series, 5.2.3.1):** "An ALKS that declares a specified maximum speed greater than 60 km/h shall be capable of performing a minimal risk manoeuvre lane change." The regulation states that a specified maximum speed above 60 km/h is permitted only if the ALKS can perform an MRM lane change ([UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf)) **(normative)**.
- **SOTIF-derived:** "When validated sensor performance is no longer available in the current ODD, the feature shall reduce speed or withdraw and request driver takeover within the allocated time." This follows from the ODD and triggering-condition analysis required by ISO 21448 **(assumption)**.
- **Security-derived:** "The controller shall verify the authenticity and integrity of every software, model, map and calibration package before activation and shall boot only verified images." This restates UN R156 requirements 7.2.1.1 and the secure update intent of ISO/SAE 21434 ([UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng)) **(normative-derived)**.
- **Diagnostics-derived:** "The controller shall store a DTC with freeze-frame data after a sensor is persistently blocked beyond the debounce time." **(assumption/practice)**.

## 7. Key Scenario Categories

Each row is a scenario category to be expanded into Given/When/Then records following the playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). Scenario IDs are illustrative patterns.

| Category | Example scenario (illustrative ID) | Given / When / Then sketch | Verification focus |
|---|---|---|---|
| Normal operation | `SCN-ADAS-FUNC-001` | Given L2 highway assist is active at 100 km/h with clear markings; when the lead vehicle decelerates moderately; then the ADCU requests smooth deceleration and maintains lane centre. | HIL and vehicle test; comfort and timing |
| Cut-in | `SCN-ADAS-CUTIN-001` | Given ACC is active with a 2 s gap; when a vehicle cuts in at 15 m with a plausible radar and camera track; then the system re-establishes the gap smoothly without harsh braking; a late, unavoidable cut-in escalates to forward collision warning or AEB as specified by HARA. | Fusion, prediction and planning; cut-in test suite *(dimensions illustrative)* |
| Even/odd ODD boundary | `SCN-ADAS-ODD-001` | Given an L3 highway pilot is active on an approved motorway section; when roadworks, a road-type change, a speed limit or weather leaves the ODD; then an escalating transition demand is issued; if the driver does not respond, an MRM brings the vehicle to a controlled stop. | ODD monitor, handover timing, MRM |
| Fog and visibility loss | `SCN-ADAS-FOG-001` | Given the feature is active in clear weather; when fog reduces camera and LiDAR range below the validated threshold; then the system reduces maximum speed or withdraws with warning, avoids reacting to phantom targets, and sets a degradation DTC. | Sensor degradation, SOTIF triggering condition |
| Low sun, glare and night | `SCN-ADAS-GLARE-001` | Given the camera is dazzled by low sun while radar and LiDAR still track the lead vehicle; when fusion confidence remains sufficient; then the feature continues with reduced confidence; when confidence falls below threshold; then it degrades or requests takeover. | Fusion robustness and cross-modality plausibility |
| Sensor failure or contamination | `SCN-ADAS-SENS-001` | Given snow, mud or stone damage blocks the front radar or camera; when blockage is detected; then feature availability is restricted, telltale and DTC are set, and an active feature hands over or performs an MRM; a single sensor loss may instead continue within a reduced ODD. | Sensor health, cleaning and degraded mode |
| Actuator failure | `SCN-ADAS-ACT-001` | Given L3 is active; when the primary steering or brake path reports a fault; then a redundant path maintains control long enough for handover or a controlled stop, and a DTC is stored. | Chassis redundancy, fail-operational behaviour |
| Compute or safety-monitor failure | `SCN-ADAS-FAIL-001` | Given the SoC proposes a motion request beyond limits or misses a deadline; when the safety island detects the mismatch; then the independent path limits or overrides the request, issues a takeover or MRM and logs the cause. | Fault injection, timing supervision |
| Network loss | `SCN-ADAS-NET-001` | Given the feature is active; when a CAN FD or Ethernet message times out, a counter jumps or a CRC fails; then the system does not apply stale commands and degrades or hands over. | E2E protection, timeouts |
| Low voltage or power loss | `SCN-ADAS-PWR-001` | Given the vehicle is ready and the feature is active; when the 12 V supply sags or primary power is lost; then ADAS inhibits activation or performs a safe stop using the redundant supply, and recovers cleanly when power returns. | Power modes and HIL fault injection |
| Driver misuse or takeover failure | `SCN-ADAS-DRV-001` | Given L2 is active and the DMS reports hands off and eyes off; when the driver ignores escalating warnings; then the system escalates and withdraws as specified; for L3, non-response to a takeover request escalates to an MRM. | DMS/hands-on sensing, HMI escalation |
| Driver override and takeover | `SCN-ADAS-DRV-002` | Given the feature is active; when the driver applies steering torque, brakes or cancels; then the feature yields control without fighting the driver and returns to standby. | Arbitration and controllability |
| Parking and low speed | `SCN-ADAS-PARK-001` | Given automated parking is manoeuvring into a tight bay; when a child or cyclist enters the path; then the vehicle stops and waits or aborts; after the path is clear it resumes only on the specified driver action. | Low-speed perception, stop performance |
| Adversarial or security | `SCN-ADAS-SEC-001` | Given a projected phantom pedestrian or sign, a spoofed GNSS position, a tampered V2X message or an unsigned update; when the input arrives; then cross-checks reject or safely handle it, and the event is logged. | Security testing, sensor spoofing |
| Diagnostics and service | `SCN-ADAS-DIAG-001` | Given the windscreen is replaced; when the camera alignment routine (UDS 0x31) is run and passes; then the calibration-valid flag is set and the DTC can be cleared; until then the feature stays unavailable. | Diagnostics, calibration |
| OTA and rollback | `SCN-ADAS-OTA-001` | Given a model, map or calibration update is being installed; when power or network is lost; then the A/B slot rolls back and the previous approved triple remains active; a version mismatch blocks activation. | Update management, R156 restore |
| Post-crash | `SCN-ADAS-CRASH-001` | Given a collision is detected; when the restraint system triggers; then ADAS disengages, EDR/DSSAD data is preserved, and the vehicle reaches its defined post-crash power state. | Recording and power-off behaviour |

Full Given/When/Then examples (illustrative):

- **Cut-in:** *Given* ACC is active at 100 km/h with a 2 s gap to the lead vehicle, *When* a vehicle cuts in at about 15 m with a consistent radar and camera track, *Then* the ADCU re-establishes the gap smoothly, and if the cut-in is late and physically unavoidable, the forward collision warning and AEB chain is triggered as specified by the HARA.
- **Fog:** *Given* an L3 highway pilot is active at 90 km/h, *When* fog reduces the validated LiDAR and camera detection range below the ODD threshold, *Then* the system reduces speed or issues an escalating takeover request, and if the driver does not respond within the validated budget, it performs an MRM to a controlled stop with hazard lamps on.
- **Sensor failure with low voltage:** *Given* the vehicle is at 80 km/h with L2 active and the battery voltage drops while the front radar reports a blockage, *When* both faults persist beyond their debounce times, *Then* the feature is withdrawn with a visual and acoustic warning, a DTC and freeze frame are stored, and further high-power ADAS functions are shed.

## 8. Domain-Level Diagrams

### 8.1 Vehicle context and boundary

```mermaid
flowchart LR
    subgraph SENS["Sensor layer"]
        CAM["Cameras and DMS camera"]
        RAD["Radar sensors 77 GHz"]
        LID["LiDAR sensors"]
        USS["Ultrasonic sensors"]
        POS["GNSS IMU and HD map"]
        V2X["V2X OBU via connectivity"]
    end

    subgraph ADCU["ADAS domain controller"]
        PER["Perception on SoC CPU GPU NPU ISP"]
        FUS["Sensor fusion and world model"]
        PLAN["Prediction and motion planning"]
        SAFE["Safety island ASIL-D MCU"]
        VIO["Vehicle interface and diagnostics"]
    end

    subgraph ACT["Motion and HMI"]
        CHAS["Chassis EPS ESC brakes"]
        PT["Powertrain torque"]
        HMI["Cluster HUD and chimes"]
    end

    subgraph NEIGH["Neighbour domains and off-board"]
        BODY["Body and zones power cleaning"]
        GW["Gateway and Ethernet backbone"]
        CLOUD["Cloud OTA maps fleet data"]
        DRV["Driver"]
    end

    CAM --> PER
    RAD --> PER
    LID --> PER
    USS --> PER
    POS --> FUS
    PER --> FUS
    FUS --> PLAN
    PLAN --> SAFE
    SAFE -->|"E2E protected motion request"| GW
    GW --> CHAS
    GW --> PT
    SAFE --> HMI
    CHAS -->|"wheel speed yaw rate steering angle"| VIO
    VIO --> SAFE
    V2X --> FUS
    DRV <-->|"activation override and takeover"| HMI
    BODY -->|"power mode cleaning status"| VIO
    CLOUD <-->|"OTA models maps calibration"| GW
    SAFE -.->|"independent monitor and fallback path"| CHAS
```

### 8.2 Inside the domain controller: performance partition and safety partition

```mermaid
flowchart TD
    subgraph IN["Sensor inputs"]
        CAM["Camera frames"]
        RAD["Radar detections"]
        LID["LiDAR point clouds"]
        USS["Ultrasonic echoes"]
        POS["GNSS IMU HD map"]
    end

    subgraph HP["High-performance partition QM to ASIL-B application"]
        TS["Time sync and sensor health"]
        DET["2D and 3D detection and tracking"]
        OBJ["Object and free space fusion"]
        LOC["Localization and map matching"]
        PRED["Behaviour prediction"]
        PLN["Trajectory and motion request"]
        ODDM["ODD and degradation manager"]
    end

    subgraph SI["Safety partition ASIL-D safety island"]
        MON["Decision and plausibility monitor"]
        VMM["Vehicle motion manager and arbiter"]
        FBK["Fallback and minimal risk maneuver"]
    end

    ACT["Chassis and powertrain actuators"]
    HMI["HMI takeover request and telltales"]

    CAM --> TS
    RAD --> TS
    LID --> TS
    USS --> TS
    TS --> DET
    DET --> OBJ
    POS --> LOC
    LOC --> PRED
    OBJ --> PRED
    OBJ --> ODDM
    PRED --> PLN
    PLN --> MON
    PLN --> VMM
    MON -->|"approve or correct"| VMM
    MON -->|"mismatch triggers fallback"| FBK
    ODDM -->|"degraded mode or exit request"| FBK
    FBK --> VMM
    VMM -->|"motion requests"| ACT
    ACT -->|"state feedback"| VMM
    FBK --> HMI
    MON --> HMI
```

### 8.3 Feature operating states, degradation and fallback

```mermaid
stateDiagram-v2
    [*] --> OFF
    OFF --> STANDBY: power on and self test pass
    STANDBY --> ACTIVE: activation conditions met
    ACTIVE --> DEGRADED: sensor limitation or ODD edge
    DEGRADED --> ACTIVE: conditions recovered
    DEGRADED --> TAKEOVER: ODD exit or driver required
    ACTIVE --> TAKEOVER: system fault or ODD exit
    TAKEOVER --> STANDBY: driver takes over
    TAKEOVER --> MRM: driver does not respond
    ACTIVE --> MRM: severe fault detected
    MRM --> OFF: vehicle stopped and safe
    ACTIVE --> FAULT: critical fault latched
    FAULT --> OFF: service and power cycle
    STANDBY --> OFF: power down
```

### 8.4 L3 handover and minimal risk manoeuvre sequence

```mermaid
sequenceDiagram
    autonumber
    participant S as Sensors and fusion
    participant P as ADCU planning
    participant M as Safety island
    participant H as HMI
    participant D as Driver
    participant A as Chassis and powertrain
    S->>P: Fused object list and free space with timestamps
    P->>M: Proposed trajectory and motion request
    M->>M: Check plausibility latency and limits
    M->>A: Approved motion request
    A-->>M: Actuator status and vehicle motion
    S-->>P: ODD boundary detected
    P->>M: Request minimal risk maneuver
    M->>H: Escalating takeover request
    H->>D: Visual acoustic and haptic warning
    alt Driver takes over
        D->>A: Steering and pedal inputs
        M->>H: Handover confirmed
    else Driver does not respond
        M->>A: Decelerate to stop and hold
        M->>H: Hazard lamps on
    end
```

## 9. Open Questions and Research Gaps

- **ID block allocation:** which `<FUNC>` codes and number ranges should the playbook allocate for `REQ-ADAS-*` and `SCN-ADAS-*`? This blocks traceable requirement records and the central traceability matrix.
- **ASIL allocation and FFI evidence:** no public HARA data exists for ADAS/AD functions. How do OEMs split ASIL between perception (commonly QM-ASIL B) and planning/actuation (ASIL D), and what freedom-from-interference evidence do assessors accept for mixed-criticality SoCs? Vendor documents show the partitioning pattern but not the safety case.
- **End-to-end latency budgets:** what sense-to-actuate budgets and worst-case execution-time evidence are met under interference on heterogeneous SoCs? Budgets are OEM-specific and not published; TOPS figures are not comparable benchmarks.
- **SOTIF acceptance:** ISO 21448 provides a framework but no quantitative threshold for the unknown-unsafe area. How much simulation, proving-ground and field mileage, and which residual-risk metrics, are accepted? ISO/PAS 8800 is new and adoption practice is not yet public.
- **Fail-operational redundancy and cost:** redundant braking, steering, power supply and sensors are visible in L3 systems such as DRIVE PILOT, but cost, failure-rate and packaging data are not public; how UN R157 MRM requirements should scale to L4 robotaxi architectures is still maturing.
- **OTA, models and homologation:** which ML model, map or calibration deltas trigger re-verification and re-approval for type-approved functions, and how should RXSWIN under UN R156 be managed for continuously evolving perception models? Public guidance is thin.
- **AI/ML assurance:** modular stacks versus end-to-end learned driving models; how to evidence safety of learned perception and planning, how field monitoring feeds the safety case, and how ISO/PAS 8800 will be applied in practice.
- **DMS and takeover readiness:** camera-based DMS versus indirect drowsiness detection; privacy limits; whether DMS outputs can be used for L3 handover readiness without becoming a single point of failure.
- **V2X as a safety input:** how V2X warnings are safety-assured when regional radio technologies differ (C-V2X versus ITS-G5), peers are untrusted, and message loss or spoofing is possible; advisory-only use remains the common assumption.
- **Safety island versus external safety MCU:** Qualcomm and TI integrate ASIL-D islands while Infineon argues an external safety MCU is still needed for L2+. What isolation, real-time and diagnostic evidence decides the architecture?
- **Sensor degradation field data:** blockage rates, calibration drift after service, LiDAR durability and cleaning effectiveness are not published as comparable fleet data; ranges and performance figures in section 2 remain illustrative.
- **Regulatory scope:** UN R157 covers L3 ALKS on motorways; L4 robotaxi approvals remain national or local. How L4 ODD and validation expectations will be harmonised is unresolved.

## 10. Related Domains and Links

- [Chassis domain](../chassis/README.md) - EPS, ESC/brakes, steering and brake arbitration, ASIL-D actuation.
- [Powertrain domain](../powertrain/README.md) - torque requests, derating and park/gear interfaces.
- [Body domain](../body/README.md) - power modes, lighting and telltales, wipers, sensor cleaning and access.
- [Infotainment domain](../infotainment/README.md) - cockpit HMI, cluster and HUD rendering, chimes, DMS integration.
- [Connectivity domain](../connectivity/README.md) - V2X OBU and message validation, GNSS, HD-map delivery, OTA download.
- [Vehicle E/E architecture](../../01-vehicle-ee-architecture/README.md) - domain, zonal and central-HPC topology, gateways and networks.
- [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md), [HPC](../../03-platform/hpc/README.md), [Middleware](../../03-platform/middleware/README.md), [Diagnostics](../../03-platform/diagnostics/README.md), [OTA](../../03-platform/ota/).
- [Requirements traceability](../../04-requirements/traceability-matrix.md) and [Scenario library](../../05-scenarios/README.md).
- [Standards](../../08-standards/), Spec Kit + V-Model playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [domain template](../../../templates/domain-template.md).
- Legacy research corpus (frozen): [G5 domain deep dive](../../../research/G5_domain_deep_dive.md), records G5-013, G5-014, G5-015 and G5-016.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| SAE J3016 defines six driving automation levels 0-5; the edition current at the time of writing is J3016_202609 (published 20 September 2026), superseding J3016_202104, and L3-L5 are automated driving with an ADS performing the DDT inside an ODD | [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles); [SAE J3016_202104 PDF](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2); [CASRAI J3016 guide](https://casrai.org/guides/sae-j3016) | Normative taxonomy. CASRAI reports that the 2026 edition adds plain-language descriptors that are explicitly not the definitions. accessed 2026-12-25 |
| The ODD is defined by environmental, geographical and time-of-day restrictions and traffic or roadway characteristics; SAE J3259 provides an ODD taxonomy | [SAE J3259](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems); [SAE J3016_202104 PDF](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2) | Normative. accessed 2026-12-25 |
| ISO 26262:2018 is the published functional safety edition; ASIL comes from HARA severity, exposure and controllability with ASIL D most stringent; revision drafts are in development | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [glossary](../../00-front-matter/glossary.md) | Normative; the ISO page shows stage 90.92 "to be revised" and an ISO/DIS 26262-1 draft. accessed 2026-12-25 |
| Public examples show ASIL is HARA-specific: an AEB safety goal rated ASIL B in one study, a forward-collision-warning example rated S3/E4/C3 giving ASIL D, and an AUTOSAR HAD reference scenario assumed ASIL D with 2 x ASIL B(D) redundancy | [ScienceDirect HARA study](https://www.sciencedirect.com/science/article/pii/S0026271419307954); [Synopsys](https://www.synopsys.com/articles/processor-safety-adas-automotive-systems.html); [AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) | Public examples, not universal allocations. accessed 2026-12-25 |
| ISO 21448:2022 covers SOTIF hazards from functional insufficiencies and reasonably foreseeable misuse for driving automation Levels 1-5, and excludes ISO 26262 faults and cybersecurity threats | [ISO 21448:2022](https://www.iso.org/standard/77490.html); [TÜV SÜD SOTIF whitepaper](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf); [PwC Japan SOTIF activities](http://www.pwc.com/jp/ja/knowledge/column/automotive-research-and-development/iso-sotif2.html) | Normative standard; the four-area model and clause summary come from secondary summaries. accessed 2026-12-25 |
| ISO/PAS 8800:2024 addresses safety-related behaviour of AI elements in series-production road vehicles | [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) | Published December 2024. accessed 2026-12-25 |
| AUTOSAR Adaptive Platform targets high-performance computing and service-oriented applications on a POSIX OS with C++, supports mixed-criticality execution from QM to ASIL D with freedom from interference, and is not a complete safe solution by itself | [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform); [AP software architecture R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf); [AUTOSAR safety overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) | Standard documents; the safety-limitation statement is AUTOSAR's own. accessed 2026-12-25 |
| QNX OS for Safety 8.0 is certified by TÜV Rheinland to ISO 26262 ASIL D, IEC 61508 SIL 3 and ISO/SAE 21434; QNX Hypervisor for Safety is pre-certified to ISO 26262 ASIL D | [QNX OS for Safety](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety) | Vendor claim with certificate links. accessed 2026-12-25 |
| Mixed-criticality practice in ADAS SoCs: TI Jacinto 7 has an ASIL-B main domain and an ASIL-D MCU island; NXP describes an ASIL D safety processor as a redundant path that evaluates ADAS compute decisions; Infineon argues an external AURIX safety MCU remains necessary for L2+ | [TI Jacinto 7](https://www.ti.com/lit/po/sprad57/sprad57.pdf); [TI TDA4VM datasheet](https://www.ti.com/lit/ds/symlink/tda4vm.pdf); [NXP block diagram](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf); [Infineon](https://community.infineon.com/t5/Blogs/ADAS-AD-Why-an-external-safety-MCU-remains-a-cornerstone-for-safety-alongside/ba-p/1097534) | Vendor documentation and vendor positions. accessed 2026-12-25 |
| Vendor compute and platform claims: NVIDIA DRIVE AGX Orin 254 TOPS and DRIVE Thor up to 2,000 TFLOPS; ZF ProAI up to 1,500 TOPS; Mobileye EyeQ 6 High 34 DL TOPS int8 at 7 nm; Qualcomm Snapdragon Ride Flex has a dedicated ASIL-D safety island and mixed-criticality hypervisor | [NVIDIA](https://www.nvidia.com/en-us/solutions/autonomous-vehicles/in-vehicle-computing); [NVIDIA DRIVE Thor](https://nvidianews.nvidia.com/news/nvidia-unveils-drive-thor-centralized-car-computer-unifying-cluster-infotainment-automated-driving-and-parking-in-a-single-cost-saving-system); [ZF ProAI](https://www.zf.com/products/en/cars/products_64166.html); [Mobileye EyeQ](https://www.mobileye.com/technology/eyeq-chip/); [Qualcomm Ride Flex](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) | Vendor claims, not comparable benchmarks; figures are labelled illustrative in the body. accessed 2026-12-25 |
| Mercedes-Benz DRIVE PILOT is an SAE Level 3 system approved in Germany up to 95 km/h (from an earlier 60 km/h limit) with more than 30 sensors and redundant braking, steering, power supply and parts of the sensor system | [Mercedes-Benz redundancy](https://group.mercedes-benz.com/innovation/product-innovation/autonomous-driving/redundancy-drive-pilot.html); [DRIVE PILOT technology](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot.html); [95 km/h approval](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot-95-kmh.html) | OEM claims with KBA approval and UN R157 context. accessed 2026-12-25 |
| Honda SENSING Elite Traffic Jam Pilot received Japan's first Level 3 type designation (2021) with limited lease sales of 100 Legend cars; Waymo runs a paid driverless robotaxi service without safety drivers and began public freeway rides in November 2025 | [Honda newsroom](https://global.honda/en/newsroom/news/2021/4210304eng-legend.html); [Car and Driver](https://www.caranddriver.com/news/a35729591/honda-legend-level-3-autonomy-leases-japan/); [Waymo](https://waymo.com/blog/2025/11/taking-riders-further-safely-with-freeways/); [CNBC](https://www.cnbc.com/2025/11/12/waymo-robotaxi-starts-freeway-highway-rides.html) | OEM/operator claims and press reports. accessed 2026-12-25 |
| UN R157 is the first binding international regulation for Level 3 ALKS; the 01 series (in force 4 January 2023) allows specified maximum speeds up to 130 km/h only with an MRM lane-change capability, and sets minimum forward detection ranges of 46 m at 60 km/h and 150 m at 130 km/h for 5 m/s² deceleration | [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/368227); [UN R157 01 series](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) | Normative. accessed 2026-12-25 |
| EU General Safety Regulation (EU) 2019/2144 mandates ISA, DDAW, EDR, emergency stop signal, reversing detection, AEB and lane keeping; it applies to new vehicle types from 6 July 2022 and all new vehicles from 7 July 2024; DDAW delegated act (EU) 2021/1341 covers M/N vehicles with maximum design speed above 70 km/h | [European Commission 2022](https://ec.europa.eu/commission/presscorner/detail/en/ip_22_4312); [European Commission 2024](https://single-market-economy.ec.europa.eu/news/mandatory-drivers-assistance-systems-expected-help-save-over-25000-lives-2038-2024-07-05_en); [Regulation (EU) 2021/1341](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:32021R1341) | Normative. accessed 2026-12-25 |
| ISO/SAE 21434:2021 defines cybersecurity engineering requirements; UN R155 covers the cybersecurity management system and UN R156 the software update management system, requiring restoration of the previous version or a safe state after a failed update, sufficient power and an RXSWIN register; ISO 24089:2023 supports software update engineering | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UK VCA R155/R156](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating); [EUR-Lex UN R156](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng); [UNECE R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf); [ISO 24089:2023](https://www.iso.org/standard/77796.html) | Normative. accessed 2026-12-25 |
| The current UDS application-layer edition is ISO 14229-1:2026, published June 2026, superseding ISO 14229-1:2020 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) | Normative. accessed 2026-12-25 |
| Illustrative sensor ranges: ultrasonic about 15 cm-5.5 m in mass-market designs; 77 GHz long-range radar up to about 250 m; LiDAR about 200 m at 905 nm and about 200-300 m at 1550 nm | [NRCan review](https://publications.gc.ca/collections/collection_2022/cnrc-nrc/NR16-378-2022-eng.pdf); [HELLA](https://www.hella.com/techworld/en/lounge/sensor-types-for-driver-assistance-systems-at-a-glance); [NXP](https://blog.nxp.com/automotive/radar-camera-and-lidar-for-autonomous-cars); [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC8400151) | Illustrative and design-specific; not product specifications. accessed 2026-12-25 |
| Split-second phantom attacks: a projected phantom pedestrian caused a Tesla Model X Autopilot to brake from 18 to 14 mph, a 500 ms phantom stop sign embedded in a digital advertisement stopped the car, and a Mobileye 630 issued false notifications | [ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359); [IACR ePrint 2020/085](https://eprint.iacr.org/2020/085.pdf) | Peer-reviewed research demonstration from 2020; vehicles and software have changed since. accessed 2026-12-25 |
| LTE-V2X was completed in 3GPP Release 14 (2017) and 5G-V2X in Release 16 (2020), with direct PC5 and network Uu modes; the US FCC moved the 5.9 GHz ITS band toward C-V2X and set a DSRC sunset | [5GAA C-V2X explained](https://5gaa.org/c-v2x-explained/); [5GAA C-V2X in action](https://5gaa.org/c-v2x-in-action/); [5G Americas](https://www.5gamericas.org/wp-content/uploads/2021/09/Vehicular-Connectivity-C-V2X-and-5G-InDesign-1.pdf) | Industry and standards summary. accessed 2026-12-25 |

## References

1. [SAE J3016_202609 - Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles) (accessed 2026-12-25)
2. [SAE J3016_202104 - Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles (PDF copy hosted by UNECE)](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2) (accessed 2026-12-25)
3. [CASRAI - SAE J3016 Levels of Driving Automation 0-5](https://casrai.org/guides/sae-j3016) (accessed 2026-12-25)
4. [SAE J3259 - Taxonomy and Definitions for Operational Design Domain (ODD) for Driving Automation Systems](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems) (accessed 2026-12-25)
5. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary](https://www.iso.org/standard/68383.html) (accessed 2026-12-25)
6. [ISO 26262-9:2018 - Road vehicles - Functional safety - Part 9: ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
7. [ISO 21448:2022 - Road vehicles - Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-25)
8. [ISO/PAS 8800:2024 - Road vehicles - Safety and artificial intelligence](https://www.iso.org/standard/83303.html) (accessed 2026-12-25)
9. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) (accessed 2026-12-25)
10. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
11. [ISO 14229-1:2026 - Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-25)
12. [UNECE - UN Regulation extends automated driving up to 130 km/h in certain conditions (press release, 22 June 2022)](https://unece.org/media/transport/Vehicle-Regulations/press/368227) (accessed 2026-12-25)
13. [UNECE - Proposal for the 01 series of amendments to UN Regulation No. 157 (Automated Lane Keeping Systems), Rev. 1](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) (accessed 2026-12-25)
14. [European Commission - New Vehicle General Safety Regulation (press release, 6 July 2022)](https://ec.europa.eu/commission/presscorner/detail/en/ip_22_4312) (accessed 2026-12-25)
15. [European Commission - Mandatory drivers assistance systems expected to help save over 25,000 lives by 2038 (5 July 2024)](https://single-market-economy.ec.europa.eu/news/mandatory-drivers-assistance-systems-expected-help-save-over-25000-lives-2038-2024-07-05_en) (accessed 2026-12-25)
16. [Commission Delegated Regulation (EU) 2021/1341 - driver drowsiness and attention warning systems](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:32021R1341) (accessed 2026-12-25)
17. [UNECE - UN Regulation No. 156 (Software Update and Software Update Management System), PDF](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) (accessed 2026-12-25)
18. [EUR-Lex - UN Regulation No. 156 (2021/388)](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng) (accessed 2026-12-25)
19. [UK Vehicle Certification Agency - Cyber Security and Software Updating (UN R155 and R156)](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating) (accessed 2026-12-25)
20. [AUTOSAR - Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) (accessed 2026-12-25)
21. [AUTOSAR - Explanation of Adaptive Platform Software Architecture, R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf) (accessed 2026-12-25)
22. [AUTOSAR - Explanation of Safety Overview, R24-11 (PDF)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-25)
23. [AUTOSAR - Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
24. [MathWorks - Comparison of AUTOSAR Classic and Adaptive Platforms](https://www.mathworks.com/help/autosar/ug/autosar-platform-comparison.html) (accessed 2026-12-25)
25. [QNX - QNX OS for Safety 8.0](https://blackberry.qnx.com/en/products/safety-certified/qnx-os-for-safety) (accessed 2026-12-25)
26. [Qualcomm - Snapdragon Ride Flex SoC: the central compute solution for the software-defined vehicle](https://www.qualcomm.com/news/onq/2023/01/snapdragon-ride-flex-soc-central-compute-solution-bringing-software-defined-vehicle-vision-to-reality) (accessed 2026-12-25)
27. [Qualcomm - Snapdragon Ride: A foundational platform for automakers to scale with the ADAS market (whitepaper, August 2025)](https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf) (accessed 2026-12-25)
28. [NVIDIA - NVIDIA Unveils DRIVE Thor centralized car computer (newsroom, 20 September 2022)](https://nvidianews.nvidia.com/news/nvidia-unveils-drive-thor-centralized-car-computer-unifying-cluster-infotainment-automated-driving-and-parking-in-a-single-cost-saving-system) (accessed 2026-12-25)
29. [NVIDIA - In-Vehicle Computing for Autonomous Vehicles](https://www.nvidia.com/en-us/solutions/autonomous-vehicles/in-vehicle-computing) (accessed 2026-12-25)
30. [Mobileye - The Evolution of EyeQ](https://www.mobileye.com/technology/eyeq-chip/) (accessed 2026-12-25)
31. [Mobileye - Mobileye SuperVision](https://www.mobileye.com/products/super-vision/) (accessed 2026-12-25)
32. [ZF - ProAI](https://www.zf.com/products/en/cars/products_64166.html) (accessed 2026-12-25)
33. [NXP - ADAS Domain Controller Block Diagram, Safety Processor (PDF)](https://www.nxp.com/assets/block-diagram/en/SAFETY-PROCESSOR_BD-SAFETY-CHECKER-01.pdf) (accessed 2026-12-25)
34. [Texas Instruments - Jacinto 7 Safety Product Overview (PDF)](https://www.ti.com/lit/po/sprad57/sprad57.pdf) (accessed 2026-12-25)
35. [Texas Instruments - TDA4VM Processors datasheet (PDF)](https://www.ti.com/lit/ds/symlink/tda4vm.pdf) (accessed 2026-12-25)
36. [Infineon - Why external safety MCUs are key for ADAS/AD system safety (community blog, 24 September 2025)](https://community.infineon.com/t5/Blogs/ADAS-AD-Why-an-external-safety-MCU-remains-a-cornerstone-for-safety-alongside/ba-p/1097534) (accessed 2026-12-25)
37. [Mercedes-Benz Group - Mercedes-Benz backs redundancy for safe conditionally automated driving](https://group.mercedes-benz.com/innovation/product-innovation/autonomous-driving/redundancy-drive-pilot.html) (accessed 2026-12-25)
38. [Mercedes-Benz Group - DRIVE PILOT automated driving technology](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot.html) (accessed 2026-12-25)
39. [Mercedes-Benz Group - Mercedes-Benz increases top speed of its Level 3 automated driving system to 95 km/h](https://group.mercedes-benz.com/technology/autonomous-driving/driving/drive-pilot-95-kmh.html) (accessed 2026-12-25)
40. [Mercedes-Benz - Introducing DRIVE PILOT: An Automated Driving System for the Highway (VSSA paper, PDF)](https://group.mercedes-benz.com/dokumente/innovation/sonstiges/2023-03-06-vssa-mercedes-benz-drive-pilot.pdf) (accessed 2026-12-25)
41. [Mercedes-Benz USA - DRIVE PILOT First Responder Interaction Plan (PDF)](https://www.mbusa.com/content/dam/mb-nafta/us/owners/drive-pilot/DRIVE_PILOT_First_Responder_Interaction_Plan.pdf) (accessed 2026-12-25)
42. [Honda - Honda to Begin Sales of Legend with New Honda SENSING Elite (newsroom, 4 March 2021)](https://global.honda/en/newsroom/news/2021/4210304eng-legend.html) (accessed 2026-12-25)
43. [Car and Driver - Honda Legend Sedan with Level 3 Autonomy Now Available in Japan](https://www.caranddriver.com/news/a35729591/honda-legend-level-3-autonomy-leases-japan/) (accessed 2026-12-25)
44. [Waymo - Taking riders further, safely with freeways (12 November 2025)](https://waymo.com/blog/2025/11/taking-riders-further-safely-with-freeways/) (accessed 2026-12-25)
45. [CNBC - Waymo begins offering freeway robotaxi rides in 3 major markets (12 November 2025)](https://www.cnbc.com/2025/11/12/waymo-robotaxi-starts-freeway-highway-rides.html) (accessed 2026-12-25)
46. [WIRED - Waymo's Robotaxis Can Now Use the Highway, Speeding Up Longer Trips (12 November 2025)](https://www.wired.com/story/waymo-robotaxis-can-now-take-highways-freeways/) (accessed 2026-12-25)
47. [KBA - Automatisierungsstufen](https://www.kba.de/DE/Themen/Marktueberwachung/Produktpruefungen/Pruefinhalte/AutomatisiertesAutonomesFahren/Automatisierungsstufen/Automatisierungsstufen_node.html) (accessed 2026-12-25)
48. [National Research Council Canada - Sensors for Active Safety and Driving Automation Systems: Technology Review (PDF)](https://publications.gc.ca/collections/collection_2022/cnrc-nrc/NR16-378-2022-eng.pdf) (accessed 2026-12-25)
49. [HELLA - Sensor types for driver assistance systems at a glance](https://www.hella.com/techworld/en/lounge/sensor-types-for-driver-assistance-systems-at-a-glance) (accessed 2026-12-25)
50. [NXP - Safe Autonomous Driving Sensors: radar, camera and LiDAR](https://blog.nxp.com/automotive/radar-camera-and-lidar-for-autonomous-cars) (accessed 2026-12-25)
51. [An Overview of Autonomous Vehicles Sensors and Their Vulnerability to Weather Conditions (PMC, 2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8400151) (accessed 2026-12-25)
52. [Nassi et al. - Phantom of the ADAS: Securing Advanced Driver-Assistance Systems from Split-Second Phantom Attacks (ACM CCS 2020)](https://dl.acm.org/doi/10.1145/3372297.3423359) (accessed 2026-12-25)
53. [Nassi et al. - Phantom of the ADAS: Phantom Attacks on Driver-Assistance Systems (IACR ePrint 2020/085, full text)](https://eprint.iacr.org/2020/085.pdf) (accessed 2026-12-25)
54. [5GAA - C-V2X explained](https://5gaa.org/c-v2x-explained/) (accessed 2026-12-25)
55. [5GAA - C-V2X in action](https://5gaa.org/c-v2x-in-action/) (accessed 2026-12-25)
56. [5G Americas - Vehicular Connectivity: C-V2X & 5G (PDF, September 2021)](https://www.5gamericas.org/wp-content/uploads/2021/09/Vehicular-Connectivity-C-V2X-and-5G-InDesign-1.pdf) (accessed 2026-12-25)
57. [A simulation-based methodology for aiding advanced driver assistance systems hazard analysis and risk assessment (ScienceDirect, 2020)](https://www.sciencedirect.com/science/article/pii/S0026271419307954) (accessed 2026-12-25)
58. [Synopsys - Enhancing ADAS Safety with Processor IP](https://www.synopsys.com/articles/processor-safety-adas-automotive-systems.html) (accessed 2026-12-25)
59. [TÜV SÜD - Safety in ADAS/AD: SOTIF, a risk-based approach (whitepaper, PDF)](https://www.tuvsud.com/-/jssmedia/global/pdf-files/whitepaper-report-e-books/tuvsud-sotif.pdf) (accessed 2026-12-25)
60. [PwC Japan - ISO 21448 SOTIF: Activities (2022)](http://www.pwc.com/jp/ja/knowledge/column/automotive-research-and-development/iso-sotif2.html) (accessed 2026-12-25)
61. [GlobeNewswire - Global & Chinese Automotive Domain Control Unit (DCU) Market 2019-2020 (market report summary, 7 September 2020)](https://www.globenewswire.com/en/news-release/2020/09/07/2089518/28124/en/Global-Chinese-Automotive-Domain-Control-Unit-DCU-Market-2019-2020-Globally-Visteon-Continental-Bosch-Aptiv-Dominate-the-Cockpit-DCU-Market.html) (accessed 2026-12-25)
