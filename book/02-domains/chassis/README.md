# Chassis Domain

Domain overview for the AutoEngResearch handbook (Layer 1). The chassis domain covers everything that makes the vehicle **steer, stop, hold, and stay stable and comfortable on the road**: steering, braking, suspension, vehicle stability, and the actuation interface used by ADAS and central motion computers. This page owns the domain taxonomy, the boundary contracts to neighbouring domains, the requirement and scenario ID blocks, and the overview diagrams. Detailed function, ECU, SWC, and V-model artifacts belong in the linked pages.

**Source and label conventions used on this page**

- **Normative** - a regulation or standard clause, paraphrased. Always check the official text for compliance work.
- **Vendor** - a supplier or OEM published claim; not independently verified here.
- **Assumption** - an engineering estimate by the authors that a project must replace with its own HARA, DFA, FMEDA, and timing analysis.
- Numbers marked *(illustrative)* are teaching estimates, not measured values.
- Vendor timings keep the vendor's own wording (for example "within milliseconds" or "in the order of milliseconds").
- All web sources accessed **2026-12-25**; full URLs are in [References](#references).
- ID conventions follow the Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only): `REQ-CHASSIS-<FUNC>-NNN`, `SCN-CHASSIS-<FUNC>-NNN`, `StR-CHASSIS-<AREA>-NNN`. This overview page reserves blocks `001..010` for each function code and `SYS-001..008`; chassis function pages should use separate sub-blocks (for example `011+`).

---

## 1. Domain Scope and Boundaries

### 1.1 What the chassis domain owns

| Area | In scope | Typical examples |
|---|---|---|
| Steering | Steering torque assist, steer-by-wire, driver-intent sensing, steering-angle sensing, steering fault reaction | Electric power steering (EPS), steer-by-wire (SbW) handwheel and roadwheel actuators, steering-angle sensor |
| Braking | Service brake actuation, ABS, TCS, ESC, brake boosting, brake-by-wire, parking brake | ESC/ESP, iBooster, integrated electro-hydraulic brake (one-box), brake-by-wire, electric parking brake (EPB) |
| Suspension | Damping and ride-height control | Continuous Damping Control (CDC), adaptive air suspension, electronically controlled air suspension (ECAS) |
| Stability and motion | Yaw stability, torque vectoring, arbitration of motion actuators, vehicle motion state estimation | ABS/ESC wheel-individual braking, brake-based torque vectoring, sport differential, eLSD, Vehicle Motion Management |
| ADAS/chassis interaction | Executing and limiting longitudinal and lateral requests from ADAS/AD and central motion computers, reporting actuator status and motion state | AEB/ACC brake requests, LKA/APA steering requests, handshake, override, degradation |

### 1.2 What the chassis domain does not own

- **Powertrain**: torque generation, inverter/motor control, transmission, and regenerative braking torque. The chassis domain *requests* torque reduction or recuperation blending; the powertrain domain executes it. Bosch ESP, for example, reduces engine torque and brakes individual wheels to stabilise the vehicle ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/)).
- **ADAS/AD**: perception, sensor fusion, trajectory planning, and driver monitoring. ADAS sends motion requests; chassis arbitrates and executes them within vehicle limits.
- **Body/cockpit**: brake lamps, telltale rendering hardware, EPB switch design and illumination, steering-wheel switches, and HMI. Chassis ECUs provide the *signals and warnings* (for example the ESC malfunction tell-tale requirement).
- **Occupant protection / passive safety**: airbags, belt pretensioners, and crash sensing (usually a separate restraint domain). The chassis domain may consume crash or rollover signals.
- **Wheels, tyres, and foundation brake mechanics**: friction pair, caliper and disc sizing are mechanical design inputs, but brake *control* (pressure/torque modulation, clamping) is in scope.

### 1.3 Boundary and interface contracts

| Capability | Chassis role | Adjacent owner | Interface / contract |
|---|---|---|---|
| Steering assist and steer-by-wire | Closed-loop steering control, plausibility, redundancy, safe state | ADAS (steering requests), Body/HMI (tell-tale, switches) | E2E-protected steering request/status over CAN FD or Ethernet; private handwheel-to-roadwheel link for SbW |
| Service braking, ABS, ESC | Pressure/torque modulation, yaw stabilisation, driver warning | Powertrain (torque reduction, recuperation), ADAS (AEB/ACC deceleration requests) | Brake request and status; torque-reduction request; brake torque arbitration |
| Parking brake (EPB) | Clamp/release, static hold, dynamic emergency braking, drive-away release | Body/HMI (switch), Powertrain (park lock, drive torque), ADAS (parking/valet) | EPB request/status; wheel speed, gear, driver-door and seat-belt status |
| Damping and ride height | Damper current, air-spring pressure, level control and inhibits | ADAS/Powertrain (drive-mode requests), Body (doors, latches, load) | CAN FD mode requests; speed, door and latch status for level inhibit |
| Cross-domain motion | Arbitration of steering, brake, torque, and suspension actuators; state estimation | Central HPC/vehicle motion computer, ADAS, Powertrain | Signal or service-oriented interface via gateway; safety handshake and request limits |
| Motion state signals | Source of wheel speeds, yaw rate, acceleration, steering angle | All motion-related domains, chassis-adjacent ECUs | E2E-protected CAN FD or Ethernet signals |

### 1.4 Operating conditions that shape the domain

- **Speed range**: standstill (EPB, steering zero-point learning, parking manoeuvres) to maximum design speed. UNECE R79 requires safe handling "up to its maximum design speed" for steering equipment (**Normative**, [UNECE R79, 5.1.1](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng)). ESC must be operational across the speed range except when disabled by the driver, below 20 km/h, during start-up self-test (not more than 2 minutes under test conditions), or in reverse (**Normative**, [UNECE R13-H Annex 9](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf) and [FMVSS 126 S5.1.2](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126)).
- **Power modes**: sleep/off, wake, accessory, run/ready, and low-voltage dips (for example during engine cranking or a depleted 12 V battery). Fail-safe EPS keeps a mechanical steering path; fail-operational steering and braking must bridge a defined emergency operation duration after a fault (**Vendor/standard interpretation**, [TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf), citing ISO 26262-3:2018 Clause 7 and ISO 26262-5:2018 Clause 9.2).
- **Vehicle categories**: UNECE R13-H covers braking of M1 and N1 vehicles; UNECE R13 covers the heavier categories (M2, M3, N, and O) as cross-referenced in R79 Annex 3; UNECE R79 covers steering of M, N, and O; FMVSS No. 126 applies to light vehicles up to 4,536 kg GVWR. See Section 5.
- **Environment**: ECU ambient temperature down to -40 °C and up to +125 °C (with +150 °C variants in the AURIX TC39x family, **Vendor**, [Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx)); high brake thermal loads, ice/snow/water, µ-split surfaces, vibration, and automotive EMC. Air-suspension compressor performance at low temperature and damper oil viscosity are additional environmental sensitivities (*assumption*).
- **Safety classification**: steering and braking control functions are typically rated ASIL D. Infineon states the EPS hazard "unwanted steering" is ASIL D ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)); a 2026 Springer chapter on electronic brake systems states that the state of the art for driver assistance up to SAE Level 2 is ASIL D for brake and steering controls ([Springer, Electronic Brake Systems](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)). Comfort-oriented suspension functions are lower (QM to ASIL B) - *assumption*.

---

## 2. Typical ECUs, Sensors, Actuators, and Network Interfaces

| Element | Type | Typical Examples | Interfaces / Networks | Safety relevance and notes |
|---|---|---|---|---|
| EPS ECU | ECU | Column or rack EPS driving a 3-, 6- or 12-phase BLDC motor; torque control, monitoring, and fail-safe cut-off ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)) | Private inverter/motor links; CAN FD, optional FlexRay; sensor links (SENT/analog/SPI) | ASIL D; fail-safe standard, fail-operational for heavy vehicles and ADAS (**Vendor**) |
| Steer-by-wire ECUs | ECU | Handwheel Actuator (HWA) and Roadwheel Actuator (RWA) units; dual controllers, dual power supplies, multiple links, dual actuation paths ([Nexteer 2026](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production)); Infiniti Q50 used three ECUs plus a mechanical backup clutch ([Infiniti 2013](https://usa.infinitinews.com/en-US/releases/release-9c7a8f959931406a86aae9b254736d07-steering-a-safer-path)) | Private HWA-RWA links; redundant CAN FD and/or automotive Ethernet | ASIL D, fail-operational; approved under UNECE R79 Annex 6 |
| ESC / ESP ECU | ECU | Hydraulic modulator with integrated ECU; ABS, TCS, ESC, hill hold, rollover mitigation; yaw sensor integrated into the ECU since about 2008 (Continental, [Just Auto 2007](https://www.just-auto.com/features/research-analysis-review-of-abs-and-esp-braking-systems/)) | CAN FD (classic high-speed CAN historically); private valve/pump drive and sensor links | ASIL D; ESC is mandatory under UNECE R13-H Annex 9 and FMVSS 126 |
| Brake-by-wire / booster ECU | ECU | Bosch iBooster Gen 2 + ESP; Bosch wet brake-by-wire (BWA + ESP, 2-box); Continental MK C1 one-box (production since 2016) + MK 100 Hydraulic Brake Extension; MK C2 with two independent partitions ([Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf), [Continental MK C2](https://cdn.continental.com/fileadmin/__imported/sites/corporate/_international/english/hubpages/10_20press/01_press_releases/03_20ams_20_28chassis_26safety_29/2021/20211116_pr_continental_mkc2_en.pdf)) | CAN FD, FlexRay or Ethernet; private motor control; hydraulic fallback circuit | ASIL D; typically decomposed (for example ASIL B(D) + ASIL B(D), [Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)) |
| EPB actuator drive / ECU | ECU or software inside ESC ECU | Motor-on-caliper (EPB-Ci) or drum (EPB-Si, e.g. Continental EPB-Si on VW ID. models); Parking Brake Controller (PBC) library often runs in the ESC ECU per VDA 305-100 ([SAE 2021-36-0414](https://www.sae.org/papers/vehicle-system-integration-electric-parking-brake-2021-36-0414), [Continental](https://www.continental-automotive.com/en/solutions/brake-system/electric-parking-brake-with-lightweight-drum.html)) | CAN FD to ESC/vehicle; motor power stage; switch input hardwired or bus | Static park hold ASIL B (*assumption*); higher when used for dynamic braking or ADAS fallback (ZF cites "AD redundancy", [ZF EPB](https://www.zf.com/products/en/cars/products_64237.html)) |
| Suspension ECU | ECU | CDC ECU with 4 or 8 channel power stages, CAN FD, AUTOSAR software concept ([ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html)); Audi electronic chassis platform (ECP) as central suspension controller ([Audi](https://www.audi.com/en/audi-technology-lexicon-7180/suspension-16936)); ZF ECAS smart pneumatic actuator with application software on a domain controller ([ZF ECAS](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf)) | CAN FD; LIN (remote control unit, height sensors); private valve/compressor drive | QM to ASIL B (*assumption*); stability contribution when coordinated with ESC |
| Vehicle motion / chassis domain controller | ECU | Bosch Motion integration platform as a vehicle computer for powertrain, chassis and steering; Vehicle Motion Management deployed on distributed ECUs or a central computer ([Bosch platform](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/), [Bosch VMM](https://www.bosch-mobility.com/en/solutions/software/vehicle-motion-management/)) | Automotive Ethernet backbone, CAN FD | ASIL D arbitration with partitioning and freedom from interference (**Vendor**) |
| Wheel-speed sensors | Sensor | Four active wheel-speed sensors; detect speed, direction of rotation and standstill ([Bosch sensors](https://www.boschaftermarket.com/xrm/media/images/country_specific/gb/parts_1/parts_pdfs/abs_esp_sensors_2pp_aug_2017_lr.pdf), [Continental/ATE](https://www.ate-na.com/media/4411/ate_wheelspeed_21.pdf)) | Two-wire current or PWM to ESC ECU | ASIL D signal path; input to ABS, ESC, TCS, EPB, and vehicle speed |
| Steering-angle sensor | Sensor | Contactless measurement of steering angle and steering-angle velocity ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/)) | CAN FD or private sensor link | ASIL D for driver-intent path (*assumption*) |
| Yaw-rate, acceleration and inertial sensors | Sensor | ESC yaw-rate and lateral-acceleration sensor cluster; 6-DoF inertial sensor for vehicle dynamics estimation ([Bosch Engineering VDM](https://www.bosch-engineering.com/stories/vdm/)); integrated in the ESC ECU since about 2008 (Continental, [Just Auto 2007](https://www.just-auto.com/features/research-analysis-review-of-abs-and-esp-braking-systems/)) | CAN FD or private link; body-mounted sensor cluster | ASIL D plausibility path; failure degrades ESC (see `SCN-CHASSIS-SYS-002`) |
| Steering torque and motor sensors | Sensor | Redundant torque sensors; motor position sensor (resolver or inductive); phase-current shunts with multiple redundant ADC channels ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)) | SENT, SPI, or analog; internal to ECU | ASIL D |
| Brake pedal and pressure sensors | Sensor | Pedal travel sensor, pedal-cylinder pressure sensor, rotor angle sensor of the electro-hydraulic actuator, differential-path sensor in iBooster Gen 2 ([Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)) | Internal / private | ASIL D |
| Height / level sensors | Sensor | Air-spring height sensors, up to two per actuator and axle in ZF ECAS ([ZF ECAS](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf)) | Direct to smart actuator or LIN | QM (*assumption*) |
| EPS motor | Actuator | 3-, 6- or 12-phase BLDC; dual-winding or dual-stator designs for fail-operational steering ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), [TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf)) | Inverter PWM; private | ASIL D |
| Steering actuator (RWA) and handwheel actuator (HWA) | Actuator | Rack actuator for road-wheel angle; HWA with force-feedback motor emulating road feel ([Nexteer](https://www.nexteer.com/electric-power-steering/steer-by-wire)) | Private redundant links | ASIL D, fail-operational |
| Hydraulic modulator / brake actuator | Actuator | Valves, pump and accumulator in ESC; electro-hydraulic actuator with pedal-feel simulator in MK C1; central by-wire brake actuator (BWA) in wet brake-by-wire ([Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf)) | Hydraulic plus electrical; hydraulic fallback | ASIL D |
| EPB motor gear unit | Actuator | Caliper-integrated motor gear unit; 13.5-25 kN clamp force, >100,000 duty cycles ([ZF EPB](https://www.zf.com/products/en/cars/products_64237.html)) | DC motor power stage; self-locking spindle | Holds via purely mechanical device (UNECE R13-H 5.1.2.3) |
| CDC damper valves | Actuator | Proportional solenoid valves, one per damper, 4 or 8 channels per ECU ([ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html)) | PWM current drive | QM to ASIL B (*assumption*) |
| Air suspension compressor and valves | Actuator | Compressor, pressure reservoir and solenoid valves (Audi Q5 layout, [Audi Technology Portal](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-q5-adaptive-air-suspensiopn-with-damper-control)); integrated smart pneumatic actuator ([ZF ECAS](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf)) | CAN FD, LIN, or private | QM (*assumption*) |
| Torque-vectoring actuators | Actuator | Electro-hydraulic sport differential (up to 1,800 Nm torque difference, [Audi](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/sport-differential)); twin-clutch torque splitter with one control unit per clutch ([Audi RS 3](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/audi-rs-3-torque-splitter-en)); eLSD with CAN FD link to brake control ([ZF eLSD](https://press.zf.com/press/en/releases/release_2996.html)) | Private or CAN FD | ASIL B(D) to ASIL D depending on yaw authority (*assumption*) |
| Networks | Network | CAN FD as primary chassis/vehicle bus; optional FlexRay (steer-by-wire commands, legacy chassis); automotive Ethernet 100BASE-T1/1000BASE-T1 on the backbone and to HPC; private point-to-point links; LIN for sensors/actuators; hardwired safety paths | - | Safety-related signals need end-to-end protection (AUTOSAR E2E) |

**Network notes**

- AUTOSAR specifies E2E profiles for CAN, CAN FD, LIN, FlexRay, and Ethernet; typical profile use cases are an 8-bit CRC for CAN/CAN FD, 16-bit CRC for long FlexRay signals, and 32/64-bit CRC for Ethernet ([AUTOSAR RS E2E, RS_E2E_08528](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf)). The AUTOSAR document explicitly names "communication between main chassis ECU SW-C and power steering ECU SW-C" as an E2E use case.
- Chassis signal cycles of 10 ms on CAN FD and E2E timeouts of 30-100 ms are typical teaching values *(illustrative)* and must be derived from the FTTI budget and bus load analysis; Bosch's published ESC comparison rate is 25 times per second, i.e. 40 ms ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/), vendor).

---

## 3. Core Functions and Subfunctions

| Function | Subfunctions | Owning ECU (typical) | Safety relevance |
|---|---|---|---|
| Electric power steering (EPS) | Sensor-based torque assist, speed-dependent boost, return-to-centre, damping and friction compensation, driver-torque estimation, over-torque and unwanted-torque monitoring, fail-safe motor cut-off | EPS ECU | ASIL D. Main hazards: "unwanted steering", self-steering and steering lock ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), [JTEKT 1013E](http://eb-cat.ds-navi.co.jp/enu/jtekt/tech/ej/img/no1013e/1013e_03.pdf)) |
| Steer-by-wire (SbW) | Handwheel feel emulation (HWA), roadwheel angle control (RWA), variable steering ratio, redundancy management and channel switchover, limp-home, steer-by-brake software backup ([Nexteer](https://www.nexteer.com/electric-power-steering/steer-by-wire)) | HWA and RWA ECUs (or combined SbW ECU) | ASIL D, fail-operational |
| Service braking, boosting, brake-by-wire | Pedal interpretation, pedal-feel simulation, pressure build-up, recuperation blending, hydraulic fallback, redundant actuator take-over (BWA + ESP, MK C1 + HBE) | Brake-by-wire / ESC ECU | ASIL D; often decomposed into ASIL B(D) + ASIL B(D) channels ([Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)) |
| Anti-lock braking (ABS) | Wheel-slip and vehicle-speed estimation, individual wheel pressure modulation, electronic brake distribution (EBD) | ESC ECU | ASIL D |
| Traction control (TCS/ASR) | Drive-slip detection, brake intervention, powertrain torque-reduction request | ESC ECU | ASIL D (part of ESC system) |
| Electronic stability control (ESC/ESP) | Desired vs. actual yaw comparison, understeer/oversteer correction, rollover mitigation, brake-based torque vectoring, driver warning tell-tale, "ESC off" handling | ESC ECU | ASIL D; 25 comparisons per second published by Bosch ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/), vendor) |
| Electric parking brake (EPB) | Static apply/release, dynamic emergency braking, auto-hold / hill hold, drive-away release, re-clamp, thermal and motor protection, service and calibration mode | ESC ECU (PBC library) or separate EPB ECU | ASIL B for static hold (*assumption*); higher with dynamic/ADAS use; mechanical retention is normative |
| Adaptive damping (CDC) | Skyhook and ride control, load, end-of-travel and preview software packages, wheel-individual damper current, limp/fixed damping on fault ([ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html)) | Suspension ECU | QM to ASIL B (*assumption*) |
| Air suspension / level control | Ride height by speed and drive mode, load compensation, off-road/lift levels, loading-level lowering, leak detection, compressor protection | Suspension ECU or smart actuator | QM (*assumption*) |
| Torque vectoring | Brake-based vectoring (inside ABS/ESC), differential-based vectoring (sport differential, torque splitter, eLSD), turn-in and stability assistance, arbitration with ESC | ESC ECU, differential ECU, motion coordinator | ASIL B(D) to ASIL D (*assumption*) |
| Vehicle motion management | Central arbitration of steering, brake, torque, and suspension actuators; vehicle state estimation (6-DoF); limits and override of ADAS requests; hardware-agnostic deployment | Motion coordinator on HPC, domain controller, or ESC | ASIL D for safety arbitration (*assumption*; Bosch platform claims ASIL D freedom from interference) |
| Monitoring, redundancy and degradation (cross-cutting) | Dual-channel cross-check, sensor plausibility, E2E monitoring, watchdog supervision, fault reaction within FTTI, fail-safe vs. fail-operational switchover, driver warning | All safety ECUs and coordinator | ASIL D |

**How the subfunctions interact (examples)**

- ESC combines ABS and TCS with yaw stabilisation: it compares the driver's steering request with actual vehicle motion and first reduces powertrain torque, then brakes individual wheels if that is not sufficient ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/), vendor).
- Brake-based torque vectoring in the ABS/ESP module brakes inside wheels before critical slip occurs, moving drive torque to the outside wheels; Audi notes it is not activated on very low-friction surfaces ([Audi torque vectoring training material](https://content.datarunners.net/content/SSP/950143.pdf), vendor). Differential-based systems (sport differential, torque splitter) act on torque distribution directly and are coordinated by a higher-level vehicle dynamics controller ([Audi RS 3](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/audi-rs-3-torque-splitter-en)).
- Cross-domain motion management can blend steering and braking: Bosch describes a winter test where software limited wheel steering angle to 2 degrees instead of the requested 8 degrees because that was the safe limit under the conditions ([Bosch "Ahead of the curve"](https://www.bosch.com/stories/ahead-of-the-curve/), vendor).
- Bosch Engineering's Vehicle Dynamics Management integrates brake-slip control, traction control and 6-DoF-based state estimation in one controller that can run in an ESP unit or on a central computer ([Bosch Engineering VDM](https://www.bosch-engineering.com/stories/vdm/), vendor).

---

## 4. Software Platform Choices

### 4.1 Realistic platform split

| Platform | Typical chassis use | Why it fits | Evidence |
|---|---|---|---|
| Classic AUTOSAR on a safety MCU | EPS, ESC, brake-by-wire, EPB, CDC, air-suspension ECUs | Static real-time scheduling, direct MCAL access to PWM/ADC/SPI/SENT, AUTOSAR BSW services for diagnostics, NVRAM, watchdog supervision and E2E; multi-core safety MCUs support ASIL D | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform), [AUTOSAR Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [Infineon AN0001](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449) |
| Bare-metal loops, small RTOS, AUTOSAR Complex Drivers | Motor current control, safety monitors, startup self-test, legacy motor-control code | Deterministic low latency where the AUTOSAR stack overhead or abstraction is not desired; Complex Drivers are the AUTOSAR extension point for non-standard functionality | [AUTOSAR Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) |
| Adaptive AUTOSAR, POSIX/Linux on HPC | Vehicle motion management, cross-domain coordination, ADAS request handling, logging, OTA management | High compute, service-oriented communication, hardware-agnostic deployment of motion features | [Bosch VMM](https://www.bosch-mobility.com/en/solutions/software/vehicle-motion-management/), [Bosch Motion integration platform](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/) |
| Hypervisor / mixed-criticality partitioning | Central vehicle computer hosting an ASIL D motion partition next to QM functions | Freedom from interference between safety motion software and QM/OS functions on shared hardware | Bosch states its motion integration platform supports partitioning and different ASIL levels with ASIL D FFI ([Bosch](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/)) |
| Android Automotive / QNX | Cockpit and HMI only (telltale display, drive-mode UI, service apps) | User experience and app ecosystem; not on the safety actuator path | See [platform HPC](../../03-platform/hpc/README.md) and [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md) |

**Why actuator ECUs stay on Classic AUTOSAR**: steering and braking ECUs close current, torque, and pressure loops with hard deadlines, read sensors directly, and drive power stages; they must start and pass self-tests on a lockstep safety core before enabling assist or actuation. AUTOSAR describes the Classic Platform as intended for "embedded systems with hard real-time and safety constraints" ([AUTOSAR Classic Platform Release Overview](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_TR_ClassicPlatformReleaseOverview.pdf)). Central motion software can move to Adaptive AUTOSAR or a partitioned HPC, but the safety-critical control loops and safe-state logic remain deterministic and certified.

### 4.2 Classic AUTOSAR stack for a chassis ECU

- **OS and RTE**: AUTOSAR OS with statically configured tasks and priorities; application software components (SWCs) communicate only through the Runtime Environment (RTE) ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform)).
- **Basic software (BSW)**: Services layer (OS, communication management, memory/NvM services, diagnostic communication and error memory, ECU state and mode management, watchdog manager), ECU abstraction, microcontroller abstraction layer (MCAL), and Complex Drivers ([AUTOSAR Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- **Safety MCU**: Infineon AURIX TC3xx offers up to four lockstep CPUs within up to six cores; lockstep monitoring compares master and checker-core outputs and signals faults to the Safety Management Unit, allowing execution of ASIL D or SIL 3 applications without cyclic software self-tests for the CPU ([Infineon AN0001](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449)). Infineon states TC3xx was the first embedded safety controller certified ASIL D according to ISO 26262:2018 ([Infineon press release, 2020-02-25](https://www.infineon.com/cms/en/about-infineon/press/press-releases/2020/INFATV202002-032.html)). TC39x adds up to 400 MHz cores, ECC flash/RAM, an EVITA Full HSM and A/B swap OTA support ([Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx)).
- **Watchdog supervision**: AUTOSAR Watchdog Manager (WdgM) links hardware watchdog triggering to software execution supervision, checking temporal and logical constraints on supervised entities, for example alive supervision of periodic entities ([AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf)).
- **E2E protection**: AUTOSAR E2E Library protects safety-related data elements with control data (CRC, sequence counter, Data ID, timeout) and indicates faulty received data to the receiving SWC; it is adequate for communication requirements up to ASIL D. Profile 1 and 2 use an 8-bit CRC for short PDUs (up to 30 or 42 bytes); Profile 4 uses a 16-bit counter and 32-bit CRC for long data ([AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf), [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf)). Crucially, AUTOSAR states that using the E2E Library alone is not sufficient for ASIL D communication; the integrator must demonstrate that the selected profile gives adequate error detection for the specific network (hardware failure rates, bit error rate, node count, repetition rate, gateways) ([AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf)).
- **Partitioning and freedom from interference**: ASIL and non-ASIL SWCs are separated into OS applications and BSW partitions; for example the watchdog stack can sit in its own ASIL partition ([AUTOSAR Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- **Diagnostics stack**: DCM and DEM modules from the AUTOSAR services layer provide UDS transport and event memory; NvM stores fault and calibration data. See [platform diagnostics](../../03-platform/diagnostics/README.md).

### 4.3 Illustrative timing and scheduling budget

All values in this table are *(illustrative)* engineering estimates for discussion unless marked vendor; replace them with project FTTI analysis and worst-case execution time measurements.

| Activity | Illustrative target | Basis / note |
|---|---|---|
| Steering fault detection and reaction | 20-50 ms budget | Vendor says "in the order of milliseconds" for EPS FTTI ([Infineon](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)); budget is illustrative |
| Steer-by-wire channel switchover | 10-50 ms budget | Vendor says backup path takes over "within milliseconds" ([Nexteer](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production)) |
| EPS motor current control | 20-50 microseconds loop | Illustrative; PWM-synchronous current control |
| EPS torque / angle control | 1-2 ms | Illustrative |
| ESC yaw comparison and intervention | 40 ms (25 Hz) | Vendor-published comparison rate ([Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/)); control cycle 10 ms illustrative |
| Brake pressure build-up (0 to 100 bar) | 150-250 ms | Illustrative |
| EPB clamp or release | 0.3-1 s | Illustrative; depends on caliper, temperature and voltage |
| CDC damper update | 10 ms (100 Hz) | ZF cites 100 times per second for CV CDC and "within milliseconds" for car damping ([ZF CDC CV](https://www.zf.com/products/en/cv/products_64273.html), [ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html)); 10 ms cycle illustrative |
| CAN FD chassis signal cycle / E2E timeout | 10 ms / 30-100 ms | Illustrative |

---

## 5. Safety, Security, Diagnostics, and Update Concerns

### 5.1 Safety

**Standard context**

- **ISO 26262:2018** (Road vehicles - Functional safety, Parts 1-12): HARA, ASIL A-D and QM, safety goals, functional safety requirements, hardware and software safety requirements, verification, and confirmation measures ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html)). ASIL D is the most stringent level.
- **ISO 21448:2022** (SOTIF): general argument framework and guidance for absence of unreasonable risk due to hazards caused by functional insufficiencies (specification insufficiency, or specification/performance insufficiencies in E/E elements) - with no E/E fault required ([ISO 21448:2022](https://www.iso.org/standard/77490.html)). It complements ISO 26262 and explicitly covers all levels of driving automation.
- **Regulatory functional safety**: UNECE R79 Annex 6 requires documentation, fault strategy, and verification for electronic steering control systems, including steer-by-wire; UNECE R13-H Annex 9 and FMVSS 126 require ESC function, performance, and malfunction tell-tales; UNECE R13-H and FMVSS 135 require mechanical parking-brake retention.

**Typical safety goals** (*assumption*, derived from HARA practice and the cited vendor sources)

| Goal | Hazard addressed | Typical ASIL | Evidence anchor |
|---|---|---|---|
| SG-STR-1 | Avoid unintended steering torque or angle (unwanted steering, self-steering, steering lock) | ASIL D | Infineon AN1100 calls "unwanted steering" ASIL D; JTEKT lists self-steering and steering lock as critical EPS failure modes ([JTEKT 1013E](http://eb-cat.ds-navi.co.jp/enu/jtekt/tech/ej/img/no1013e/1013e_03.pdf)) |
| SG-STR-2 | Maintain required steering capability for the operating state (fail-operational for SbW and automated driving) | ASIL D | Infineon notes fail-operational may be required for heavy vehicles and automated driving; TI describes the fail-safe to fail-operational transition |
| SG-BRK-1 | Provide demanded deceleration within required performance and stability | ASIL D | Springer: state of the art ASIL D for brake and steering controls up to SAE L2 |
| SG-BRK-2 | Avoid unintended braking or yaw instability from ABS/ESC malfunction | ASIL D | R13-H Annex 9 malfunction tell-tale; Bosch ESP function description |
| SG-BRK-3 | Hold the parked vehicle stationary | ASIL B (*assumption*) | R13-H parking-brake requirements (mechanical retention, gradients) |
| SG-SUS-1 | Avoid unstable body motion or ride height at speed | QM to ASIL B (*assumption*) | Audi speed-dependent level limits (vendor) |
| SG-SYS-1 | Warn the driver and degrade safely after a fault | ASIL B(D) to ASIL D (*assumption*) | R13-H Annex 9 malfunction tell-tale; R79 driver warning |

**ASIL decomposition and redundancy**

- ISO 26262 allows an ASIL D requirement to be decomposed, for example into ASIL A(D) + ASIL C(D) or ASIL B(D) + ASIL B(D); the "(D)" means the development processes, tools, and tests must still meet ASIL D when the elements are integrated ([Springer, Electronic Brake Systems](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)). The same source states that modern braking systems use two channels so the driver's braking command can still be executed, and that for SAE Level 3 and above each redundant channel gets ASIL B(D) for availability.
- Redundancy only reduces risk if the channels are truly independent. Dependent failure analysis (DFA) and freedom from interference are required; shared power supplies, shared connectors, common-cause software, and shared communication links are typical weak points.
- **EPS fail-safe**: safe state cuts current flow to the motor and lets it freewheel (phase cut-off or active freewheeling); with the mechanical steering linkage retained, the driver can steer manually without interference from the EPS ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), vendor).
- **EPS / SbW fail-operational**: two EPS systems operating in parallel or hot standby allow one channel to stop on a detected error while the other takes over ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)). JTEKT's fail-operational levels range from assist stop (QM) to full redundancy with 50-100% assistance after a failure (ASIL D, incident rate target below 10 FIT, [JTEKT 1013E](http://eb-cat.ds-navi.co.jp/enu/jtekt/tech/ej/img/no1013e/1013e_03.pdf)); its JFOPS4 production MCU duplicates the motor drive circuit, torque sensor, motor position sensor, microcontroller, power supply and CAN ([JTEKT 1019E](https://www.jtekt.co.jp/e/engineering-journal/assets/1019/1019e_08.pdf)). Nexteer's series-production steer-by-wire uses dual controllers, dual power supplies, multiple communication links and dual actuation paths ([Nexteer 2026](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production), vendor claim). TI adds dual-winding/dual-stator motors, separate energy sources, separate communication channels, and independent 12 V/48 V or 12 V/600 V power nets as techniques to approach 1 FIT residual risk ([TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf), vendor).
- **Brake-by-wire redundancy**: Bosch's wet brake-by-wire uses a 2-box design where the by-wire brake actuator (BWA) and ESP are two independent hydraulic actuators; after a single-point electrical or mechatronic failure of one, the other builds pressure on all four wheels with full service-brake performance (about 1.0 g at about 160 N driver pedal force, vendor claim) ([Bosch whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf)). Bosch's iBooster Gen 2 plus ESP similarly provides redundancy for automated driving ([Bosch press kit](https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_124544_en.pdf)). Continental pairs MK C1 with the MK 100 Hydraulic Brake Extension (HBE): the HBE runs frequent self-tests and, if MK C1 fails, brakes the front wheels with ABS; in a cooperative mode it feeds pressure into still-functional MK C1 valves to also brake the rear axle ([Automotive World, 2017](https://www.automotiveworld.com/news/continentals-cutting-edge-brake-technology-mk-c1-enables-next-step-highly-automated-driving/), vendor). MK C2 moves to a multi-logic architecture with two independent partitions and a redundant fallback level ([Continental, 2021](https://cdn.continental.com/fileadmin/__imported/sites/corporate/_international/english/hubpages/10_20press/01_press_releases/03_20ams_20_28chassis_26safety_29/2021/20211116_pr_continental_mkc2_en.pdf)). In electro-hydraulic systems such as MK C1, normal braking is actuator-powered and the hydraulic fallback transmits driver muscle force to the wheel brakes; Springer notes this mechanical fallback remains a third level in MK C1 + HBE architectures ([Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)).

**FTTI, safe state, and degradation**

- **Fault tolerant time interval (FTTI)**: the time from fault occurrence to a possible hazardous event; safety mechanisms must detect and react within it. Public supplier sources only say "in the order of milliseconds" for EPS unwanted steering ([Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)); concrete FTTI budgets are project-specific and not public.
- **Emergency operation**: ISO 26262-3:2018 Clause 7 and ISO 26262-5:2018 Clause 9.2 cover safe states and emergency operation duration after transition; TI highlights driver warning, allowable degradation after first fault, and ASIL for transitions as key fail-operational design questions ([TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf)).

| Function | Fail-safe state | Fail-operational / degraded state | Evidence |
|---|---|---|---|
| EPS | Motor current cut off, freewheeling, driver steers manually | Second channel or second EPS maintains 50-100% assist (heavy vehicles, ADAS) | [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982), [JTEKT 1013E](http://eb-cat.ds-navi.co.jp/enu/jtekt/tech/ej/img/no1013e/1013e_03.pdf) |
| Steer-by-wire | Mechanical backup clutch (Infiniti Q50) or defined limp-home | Redundant channel takes over; second fault leads to safe-stop strategy; steer-by-brake software backup possible | [Infiniti](https://usa.infinitinews.com/en-US/releases/release-9c7a8f959931406a86aae9b254736d07-steering-a-safer-path), [Nexteer](https://www.nexteer.com/electric-power-steering/steer-by-wire) |
| Brake-by-wire / booster | Hydraulic fallback by driver pedal force | Secondary actuator (ESP, HBE, second partition) provides full or reduced ABS-controlled deceleration | [Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25), [Bosch whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf) |
| ESC / ABS | Base hydraulic brake without ABS/ESC; ESC off; tell-tale on | Degraded ESC (for example no yaw intervention if yaw sensor invalid), ABS retained | [Bosch sensors](https://www.boschaftermarket.com/xrm/media/images/country_specific/gb/parts_1/parts_pdfs/abs_esp_sensors_2pp_aug_2017_lr.pdf), scenario `SCN-CHASSIS-SYS-002` |
| EPB | Mechanically locked parking brake | Auto-apply when stationary or apply via driver control on 8% gradient after control/wiring failure | UNECE R13-H 5.1.2.3 and 5.2.19.2 ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng)) |
| Suspension | Fixed/safe damper current, air level held; changes inhibited | Reduced damping modes or limited level adjustment; driver warning | ZF CDC fail modes ([ZF CDC CV](https://www.zf.com/products/en/cv/products_64273.html)), Audi Q5 speed limits (vendor) |

**SOTIF interactions**

- ADAS and automated driving create steering and braking requests (AEB, ACC, LKA, parking, valet). Even with no E/E fault, functional insufficiencies can create hazard: limited friction estimation on ice or µ-split, sensor performance limits in spray or darkness, driver override or misuse, and aggressive or misjudged ESC/torque-vectoring interventions. ISO 21448:2022 addresses precisely these hazards caused by functional insufficiencies of the intended functionality or its E/E implementation ([ISO 21448:2022](https://www.iso.org/standard/77490.html)).
- Chassis engineering contributes actuator authority limits, arbitration rules, clear driver-override behaviour, and validated degradation; SOTIF validation uses proving-ground tests (low-µ, µ-split, sine-with-dwell), simulation, and HIL covering triggering conditions. UNECE R79 requires advanced driver assistance steering functions not to deteriorate basic steering performance and to be overridable by deliberate driver action (**Normative**, R79 5.1.6).

**Regulatory safety anchors**

- **UNECE R79 (steering)**: 04 series of amendments, incorporating Supplement 6 in force 10 January 2025 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng)). Applies to steering equipment of M, N, and O vehicles. Steer-by-wire approval as "Full Power Steering" has been possible since R79.01 Supplement 3 (2003), and steer-by-wire falls under Annex 6 electronic control system safety requirements ([VCA, 2025-02-13](https://www.vehicle-certification-agency.gov.uk/blog/assessing-the-compliance-of-steer-by-wire-systems-for-individual-vehicle-approval)). Corrective steering functions (CSF) must display an optical warning immediately for at least 1 s or as long as the intervention; an ESC flashing tell-tale may substitute when the intervention is ESC-controlled (R79 5.1.6.1.1). If steering and braking share an energy source and it fails, steering has priority while braking must still meet prescribed performance (R79 5.3.1.4 and 5.3.1.5). Autonomous steering systems and ACSF categories B2, D, and E are currently excluded until specific provisions exist (R79 1.2). Note: R79 is a type-approval regulation; it does not replace ISO 26262 HARA work.
- **UNECE R13 and R13-H (braking)**: R13-H applies to M1 and N1 vehicles (design speed above 25 km/h, [R13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf)); R13 applies to the heavier categories. ESC requirements appear in R13-H Annex 9: individual braking torque at all four wheels, yaw-rate and side-slip estimation, steering-input monitoring, propulsion-torque modification, and malfunction tell-tale ([R13-H ESC annex](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf)). Performance tests use sine-with-dwell: yaw rate at T0+1 s at most 35% and at T0+1.75 s at most 20% of the first peak, and lateral displacement of at least 1.83 m (vehicles up to 3,500 kg) at 1.07 s after beginning of steer.
- **FMVSS No. 126 (US ESC)**: applies to light vehicles up to 4,536 kg GVWR, with the same stability and responsiveness criteria; all covered light vehicles had to comply by September 1, 2011 (MY 2012) ([49 CFR 571.126](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126), [Federal Register 2007](https://www.federalregister.gov/documents/2007/04/06/07-1649/federal-motor-vehicle-safety-standards-electronic-stability-control-systems-controls-and-displays)).
- **Parking brake**: R13-H requires purely mechanical retention, hold on a 20% up/down gradient (12% with trailer), and after an electrical failure in the EPB control or wiring it must remain possible to apply the parking brake on an 8% gradient from the driver's seat or to apply it automatically when stationary (R13-H 5.1.2.3 and Annex 3; 5.2.19.2 in the 2026 amended text, [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng)). In the US, NHTSA's 2001 interpretation confirms an EPB with purely mechanical retention is acceptable under FMVSS No. 135 ([NHTSA interpretation 22597](https://www.nhtsa.gov/interpretations/22597)).

### 5.2 Security

- **Standards and regulation**: ISO/SAE 21434:2021 (often abbreviated ISO 21434) defines engineering requirements for cybersecurity risk management across the lifecycle of road-vehicle E/E systems ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)). UNECE R155 requires a certified Cyber Security Management System covering development, production, and post-production, including risk identification, assessment, treatment, testing, monitoring, and response, and management of supplier dependencies ([WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf)). UNECE R155 was amended in March 2025 to apply to vehicles of categories L, M, N, and O fitted with at least one ECU ([R155 amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf)).
- **Attack surface specific to chassis**:

| Entry path | Example threat | Chassis impact | Typical mitigation |
|---|---|---|---|
| CAN FD / Ethernet vehicle bus | Spoofed steering or brake requests from a compromised node, gateway, or HPC; flooding/denial of service | Unintended steering or braking; loss of assist | E2E protection (CRC, counter, Data ID), SecOC/authentication on vehicle bus, gateway filtering and segmentation, intrusion detection, rate limits |
| Sensor signals and private links | Spoofed wheel speed, yaw rate, steering angle, or torque sensor values | Wrong ABS/ESC intervention; degraded stability | Sensor plausibility and cross-checks, protected private links, E2E on bus signals |
| Diagnostic interface (OBD / UDS) | Unauthorised actuator tests, calibration tampering, firmware read/write | Unsafe vehicle movement in service or workshop | SecurityAccess 0x27 or Authentication 0x29, session timeouts, vehicle-speed-zero and safe-state interlocks for routines, signed bootloader |
| OTA and flashing | Malicious or corrupted firmware, downgrade, interrupted update | Loss of braking or steering function | Secure boot with HSM (for example AURIX EVITA Full), signed images, A/B swap with rollback, power-sufficiency check |
| ADAS / HPC / telematics path | Compromised ADAS or telematics sending arbitrary motion commands | Unauthorised manoeuvres | Domain segmentation, authentication at boundaries, safety arbitration and envelope limits inside chassis ECUs |
| EPB switch, remote parking, keyless | Unauthorised EPB release or remote parking command | Roll-away or unexpected hold | Authentication of remote commands, state interlocks, mechanical retention |

- **Secure boot and hardware root of trust**: AURIX TC3x integrates an HSM with asymmetric cryptography accelerators and Full EVITA support for secure boot and in-vehicle network authentication ([Infineon TC3x](http://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx), vendor). AUTOSAR's crypto stack (Crypto Service Manager, Crypto Interface, Crypto drivers and hardware abstraction) is part of the layered architecture ([AUTOSAR Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf)).
- **Organisational**: R155 monitoring and incident response must continue through the post-production phase ([WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf)); suppliers such as ZF advertise OTA-capable chassis ECUs with cyber-security protection ([ZF eLSD](https://press.zf.com/press/en/releases/release_2996.html)).

### 5.3 Diagnostics

- **UDS services (ISO 14229-1)** typically used by chassis ECUs:

| Service | SID | Typical chassis use |
|---|---|---|
| DiagnosticSessionControl | 0x10 | Switch between default, extended (calibration, routines), and programming sessions |
| ECUReset | 0x11 | Reset ECU after programming or fault recovery |
| ClearDiagnosticInformation | 0x14 | Clear DTCs; group 0xFFFFD0 targets the safety-system group, 0xFFFFFF all groups ([py-uds](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)) |
| ReadDTCInformation | 0x19 | Read DTC status, snapshot (freeze-frame) records 0x04, extended data records 0x05/0x06 ([py-uds](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html)) |
| ReadDataByIdentifier / WriteDataByIdentifier | 0x22 / 0x2E | Read sensor/actuator data, software fingerprints; write configuration or fingerprint |
| SecurityAccess | 0x27 | Seed-and-key unlock for restricted services; ISO 14229-1 states SecurityAccess is mandatory for emissions-related and safety systems ([ISO 14229-1:2013](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf)) |
| Authentication | 0x29 | Certificate-based authentication added in ISO 14229-1:2020 ([Diadrom](https://diadrom.com/insights/uds-iso-14229-explained/)) |
| CommunicationControl / ControlDTCSetting | 0x28 / 0x85 | Disable normal communication or DTC setting during flashing or tests |
| InputOutputControlByIdentifier | 0x2F | Controlled actuator tests (for example damper or valve tests) under safe-state interlocks |
| RoutineControl | 0x31 | Start/stop/request results of self-tests, memory erase, checksum validation, steering-angle zero-point calibration, EPB caliper calibration or service mode |
| RequestDownload / TransferData / RequestTransferExit | 0x34 / 0x36 / 0x37 | Flash programming sequence after entering programming session and passing SecurityAccess |
| TesterPresent | 0x3E | Keep non-default sessions alive |

- **DTC and tell-tale strategy**: safety-related faults (watchdog, E2E, sensor plausibility, low voltage, actuator driver) set DTCs with status bits, snapshot/freeze-frame data, and extended data; the relevant warning tell-tale is lit. For ESC, a malfunction tell-tale is required by UNECE R13-H Annex 9 (3.4) and FMVSS 126. DTC storage, debounce, healing, and aging follow AUTOSAR DEM configuration. Clearing safety DTCs with 0x14 should not bypass healing rules in a way that hides an active fault.
- **Service routines and calibration** (*assumption/engineering practice*): steering-angle zero-point calibration after steering gear or sensor work; EPB pad-change/service mode (caliper release) and clamp-force calibration; height-sensor and damper calibration; yaw-rate sensor offset check. Routines must be rejected unless the vehicle is stationary and in a safe state.
- **Programming sequence**: enter programming session, pass SecurityAccess (0x27), optionally write fingerprint (0x2E), erase memory and check (0x31), RequestDownload (0x34), TransferData (0x36), RequestTransferExit (0x37), validate memory/software (0x31), reset (0x11); details are vehicle-manufacturer specific ([ISO 14229-1:2013](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf)).

### 5.4 Update constraints

- **Regulation**: UNECE R156 requires a Software Update Management System (SUMS). For over-the-air updates the vehicle must restore the previous version or reach a safe state after a failed or interrupted update, execute updates only with enough power to complete the process including recovery, protect authenticity and integrity, and inform the user before and after execution ([WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf), [VCA](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating)). The closest software-update engineering standard is ISO 24089 ([VCA](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating)). Readiness for R156 means managing the RXSWIN (software identification), update compatibility, and auditable software registers ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)).
- **Chassis-specific constraints** (*assumption/engineering practice*):
  - Update steering, braking, and EPB ECUs only while the vehicle is stationary and secured (parked, transmission in Park, EPB clamped); never allow a safety-actuator update during driving.
  - Verify power availability (battery state of charge or external supply) so the update plus rollback can complete; abort before erase/flash if power is insufficient.
  - Use A/B swap partitions or a bootloader fallback to restore the previous valid software or enter a safe state; AURIX TC39x supports A/B swap OTA ([Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx)).
  - Verify signatures in the bootloader (secure boot) and reject unsigned, corrupted, or incompatible variant images.
  - Preserve or re-learn calibration data (steering zero point, yaw offset, EPB clamp calibration, height offsets) across updates; an update must not leave a vehicle with invalid safety calibration.
  - Keep a fallback wired diagnostic flash path (UDS over CAN FD or diagnostics over IP) for recovery.

---

## 6. Key Requirement Categories

### 6.1 Stakeholder needs (domain-level)

| Need ID | Need | Primary drivers |
|---|---|---|
| StR-CHASSIS-SAFE-001 | Driver and vehicle retain directional and braking control after any single E/E fault; automated driving keeps actuation for a defined emergency operation | ISO 26262, UNECE R79, UNECE R13-H, FMVSS 126 |
| StR-CHASSIS-SAFE-002 | Chassis systems comply with type-approval steering and braking regulations | UNECE R79, R13, R13-H, FMVSS 126, FMVSS 135 |
| StR-CHASSIS-PERF-001 | Predictable steering feel, braking response, ride comfort, and parking hold across operating conditions | OEM targets, customer expectations, vendor claims |
| StR-CHASSIS-SEC-001 | Unauthorised parties cannot trigger or alter chassis actuation or software | ISO/SAE 21434, UNECE R155, UNECE R156 |
| StR-CHASSIS-SVC-001 | Service network can diagnose, calibrate, and reprogram chassis ECUs safely | ISO 14229-1, UNECE R156 |

### 6.2 Requirement categories

| Category | What belongs here | Example IDs |
|---|---|---|
| Functional | Steering assist and steer-by-wire, ABS/ESC, brake-by-wire, EPB, damping and level control, torque vectoring, motion arbitration | `REQ-CHASSIS-STR-001`, `REQ-CHASSIS-BRK-001`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-BRK-004`, `REQ-CHASSIS-SUS-001`, `REQ-CHASSIS-SUS-002`, `REQ-CHASSIS-STAB-001` |
| Performance / timing | FTTI reaction time, control-loop rates, pressure build-up, channel switchover, damping response, level-control thresholds | `REQ-CHASSIS-STR-002`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-SUS-001` |
| Safety (ASIL) | Safety goals, fail-safe and fail-operational states, redundancy, ASIL decomposition, driver warning, SOTIF limits | `REQ-CHASSIS-STR-003`, `REQ-CHASSIS-BRK-003`, `REQ-CHASSIS-BRK-002`, `REQ-CHASSIS-SYS-002` |
| Security | Secure boot, authenticated diagnostics, hardened interfaces, security event logging, key management | `REQ-CHASSIS-SYS-004`, `REQ-CHASSIS-SYS-001` |
| Diagnostics / configuration | UDS services, DTCs, freeze frames, tell-tales, calibration persistence, variant coding | `REQ-CHASSIS-SYS-005`, `REQ-CHASSIS-SYS-006` |
| Interface / communication | E2E-protected signals, ADAS/HPC handshakes, request rejection on timeout, private links | `REQ-CHASSIS-SYS-001`, `REQ-CHASSIS-STAB-001` |
| Update | OTA preconditions, rollback or safe state, calibration retention, power sufficiency, signature checks | `REQ-CHASSIS-SYS-007` |
| Environmental / EMC | Temperature, supply voltage and transients, vibration, ice/water, EMC immunity | `REQ-CHASSIS-SYS-008` |

**ID block reservation for this domain** (used on this page): `REQ-CHASSIS-STR-001..010`, `REQ-CHASSIS-BRK-001..010`, `REQ-CHASSIS-SUS-001..010`, `REQ-CHASSIS-STAB-001..010`, `REQ-CHASSIS-SYS-001..010`, and the matching `SCN-CHASSIS-*` blocks.

### 6.3 Representative requirement records

**REQ-CHASSIS-STR-001 - Unintended steering torque inhibition**
- **Requirement:** The EPS shall detect faults that could produce unintended steering torque and shall inhibit or ramp down motor torque assist within the FTTI so that the driver can steer manually without interference from the EPS.
- **Rationale:** Unintended steering is the dominant ASIL D hazard for EPS and the precondition for the fail-safe state.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001; [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)
- **Verification:** HARA/FMEA review, fault injection on HIL (torque sensor, inverter, position sensor), track tests
- **Scenarios:** `SCN-CHASSIS-STR-001`
- **Status:** Draft

**REQ-CHASSIS-STR-002 - Steering fault reaction within FTTI**
- **Requirement:** The steering ECU shall complete fault detection and the reaction into the fail-safe or fail-operational state within the steering FTTI budget. Vendor order of magnitude is "in the order of milliseconds"; a project budget of 20-50 ms is *(illustrative)*.
- **Rationale:** A late reaction can turn a controllable fault into loss of directional control.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001; [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982)
- **Verification:** Timing analysis, worst-case execution time measurement, fault-injection timing measurement on HIL
- **Scenarios:** `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SYS-001`
- **Status:** Draft

**REQ-CHASSIS-STR-003 - Steer-by-wire fail-operational takeover**
- **Requirement:** A steer-by-wire system without a mechanical fallback shall, on any single fault in one channel (controller, power supply, sensor set, communication link, inverter or winding), transfer actuation to the healthy channel and maintain steering control for the defined emergency operation duration, with driver warning.
- **Rationale:** Without a mechanical linkage, loss of the only actuation channel removes steering control.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001; [Nexteer](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production), [JTEKT 1019E](https://www.jtekt.co.jp/e/engineering-journal/assets/1019/1019e_08.pdf)
- **Verification:** Single-fault injection per channel on HIL, dependent failure analysis, vehicle tests, R79 Annex 6 documentation review
- **Scenarios:** `SCN-CHASSIS-STR-002`
- **Status:** Draft

**REQ-CHASSIS-BRK-001 - ABS wheel-slip control**
- **Requirement:** The braking ECU shall estimate wheel slip and vehicle speed and shall modulate brake pressure at each wheel to prevent wheel lock while preserving steering ability on dry, wet, icy, and µ-split surfaces.
- **Rationale:** Locked wheels extend stopping distance and remove steering control; ABS is the foundation of ESC.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001, StR-CHASSIS-PERF-001; [Bosch ABS/ESP sensors](https://www.boschaftermarket.com/xrm/media/images/country_specific/gb/parts_1/parts_pdfs/abs_esp_sensors_2pp_aug_2017_lr.pdf)
- **Verification:** HIL with hydraulic plant model, dry/icy/µ-split vehicle tests, fault injection on wheel-speed sensors
- **Scenarios:** `SCN-CHASSIS-BRK-001`, `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-BRK-003`
- **Status:** Draft

**REQ-CHASSIS-BRK-002 - ESC yaw-stability intervention**
- **Requirement:** The ESC shall compare driver-intended motion (steering angle, speed, pedal inputs) with actual motion (yaw rate, lateral acceleration, wheel speeds) and shall apply wheel-individual brake pressure and/or request powertrain torque reduction to limit oversteer and understeer, meeting UNECE R13-H Annex 9 and FMVSS 126 stability and responsiveness criteria.
- **Rationale:** Yaw stability is a regulated safety function in major markets.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001, StR-CHASSIS-SAFE-002; [UNECE R13-H Annex 9](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf), [49 CFR 571.126](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126)
- **Verification:** Sine-with-dwell tests, µ-split braking tests, HIL tests, sensor fault injection
- **Scenarios:** `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-BRK-003`, `SCN-CHASSIS-SYS-002`
- **Status:** Draft

**REQ-CHASSIS-BRK-003 - Brake-by-wire single-fault redundancy**
- **Requirement:** On any single electrical or mechatronic fault in the primary brake-by-wire actuator, the braking system shall provide braking through the independent secondary path or hydraulic fallback, warn the driver, and keep deceleration at or above the applicable regulatory floor (for example 2.44 m/s² secondary performance for M1 per R79 Annex 3; vendor full-service deceleration where the architecture supports it). Allocation target: ASIL B(D) + ASIL B(D) channels *(assumption)*.
- **Rationale:** A by-wire brake without energy assistance must still stop the vehicle; automated driving may have no driver available to press hard.
- **ASIL:** ASIL D (decomposed)
- **Source:** StR-CHASSIS-SAFE-001; [Bosch whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf), [Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25)
- **Verification:** Single-fault injection on HIL and vehicle, hydraulic bench tests, DFA, deceleration measurements
- **Scenarios:** `SCN-CHASSIS-BRK-005`, `SCN-CHASSIS-SYS-001`
- **Status:** Draft

**REQ-CHASSIS-BRK-004 - EPB hold and electrical-failure fallback**
- **Requirement:** The EPB shall hold the laden vehicle stationary on a 20% up or down gradient by a purely mechanical locking device and, after an electrical failure in the EPB control or wiring (excluding the energy supply), shall remain applicable from the driver's seat or apply automatically when stationary, holding on an 8% gradient.
- **Rationale:** Statutory parking-brake performance and safe behaviour after control failure.
- **ASIL:** ASIL B *(assumption; higher if used for dynamic braking or ADAS fallback)*
- **Source:** StR-CHASSIS-SAFE-002; UNECE R13-H 5.1.2.3, Annex 3, 5.2.19.2 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng))
- **Verification:** Gradient tests, electrical fault injection, endurance tests (>100,000 cycles vendor benchmark), FMVSS 135 review
- **Scenarios:** `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-SYS-004`, `SCN-CHASSIS-SYS-005`
- **Status:** Draft

**REQ-CHASSIS-SUS-001 - CDC damping control and limp mode**
- **Requirement:** The suspension ECU shall compute and apply wheel-individual damper currents at the configured control rate (vendor: damping adjusted "within milliseconds", 100 times per second for CV CDC) and shall enter a safe fixed-damping mode on valve, sensor, or supply fault.
- **Rationale:** Damper faults must not produce unexpected body motion or loss of wheel contact; safe limp behaviour keeps the vehicle controllable.
- **ASIL:** QM to ASIL B *(assumption)*
- **Source:** StR-CHASSIS-PERF-001; [ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html), [ZF CDC CV](https://www.zf.com/products/en/cv/products_64273.html)
- **Verification:** Damper HIL rig, valve open/short fault injection, ride and handling vehicle tests
- **Scenarios:** `SCN-CHASSIS-SUS-001`
- **Status:** Draft

**REQ-CHASSIS-SUS-002 - Air suspension level control limits and leak handling**
- **Requirement:** The air suspension shall regulate ride height according to drive mode and speed (example Audi Q5: lift/offroad +45 mm up to 35 km/h, allroad +25 mm up to 80 km/h, dynamic -15 mm, automatic lowering from about 120 km/h), shall inhibit or abort height changes outside allowed speed windows, detect leaks and compressor faults, and hold a safe level on fault.
- **Rationale:** Ride-height changes at speed affect stability; compressor or leak faults must not leave the vehicle at an unsafe attitude.
- **ASIL:** QM *(assumption)*
- **Source:** StR-CHASSIS-PERF-001; [Audi Q5 adaptive air suspension](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-q5-adaptive-air-suspensiopn-with-damper-control), [ZF ECAS](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf)
- **Verification:** Height/leak test bench, HIL speed threshold tests, cold-chamber tests, vehicle driving tests
- **Scenarios:** `SCN-CHASSIS-SUS-001`, `SCN-CHASSIS-SYS-004`
- **Status:** Draft

**REQ-CHASSIS-STAB-001 - Motion arbitration and ADAS request handling**
- **Requirement:** The motion coordinator shall arbitrate requests from driver, ABS/ESC, torque vectoring, and ADAS/HPC with deterministic priority, enforce vehicle-state and stability limits, reject stale, invalid, or E2E-failed requests within the timeout, and report the active motion state to ADAS/HPC.
- **Rationale:** Multiple actuators acting independently can fight each other; Bosch describes earlier "peaceful coexistence" heuristics that could make actuators work against each other.
- **ASIL:** ASIL D for arbitration *(assumption)*
- **Source:** StR-CHASSIS-SAFE-001; [Bosch Engineering VDM](https://www.bosch-engineering.com/stories/vdm/), [Bosch Motion integration platform](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/)
- **Verification:** HIL arbitration and priority tests, timeout/E2E fault injection, timing analysis, vehicle manoeuvre tests
- **Scenarios:** `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-BRK-003`, `SCN-CHASSIS-SYS-003`
- **Status:** Draft

**REQ-CHASSIS-SYS-001 - E2E protection of safety-critical chassis signals**
- **Requirement:** All safety-related chassis signals (steering requests and angle, brake requests and pressure, wheel speeds, yaw rate, acceleration) shall be protected end-to-end using AUTOSAR E2E profiles appropriate to the bus (for example 8-bit CRC for CAN/CAN FD, 32/64-bit CRC for Ethernet), and receivers shall discard invalid, repeated, or timed-out data within the configured timeout.
- **Rationale:** Communication faults (corruption, repetition, loss, delay, masquerading) can otherwise reach safety functions.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR RS E2E](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf)
- **Verification:** Bus fault injection (corruption, repetition, loss, delay, masquerade), profile error-detection analysis, HIL tests
- **Scenarios:** `SCN-CHASSIS-SYS-003`, `SCN-CHASSIS-BRK-001`
- **Status:** Draft

**REQ-CHASSIS-SYS-002 - Watchdog and program-flow supervision**
- **Requirement:** Each ASIL D chassis ECU shall supervise safety-related software using a hardware watchdog with alive, deadline, and logical program-flow monitoring (AUTOSAR WdgM) and shall force the safe state if supervision fails.
- **Rationale:** Software timing and flow faults must be detected independently of the control application.
- **ASIL:** ASIL D
- **Source:** StR-CHASSIS-SAFE-001; [AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf)
- **Verification:** Watchdog fault injection (stuck task, deadline miss, skipped checkpoint), timing analysis
- **Scenarios:** `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002`, `SCN-CHASSIS-BRK-005`
- **Status:** Draft

**REQ-CHASSIS-SYS-003 - Low-voltage behaviour**
- **Requirement:** On supply-voltage dips within the defined operating envelope (for example cold-crank dips; thresholds *illustrative*), chassis ECUs shall maintain steering and braking safety functions where stored energy allows, or transition to the defined safe or degraded state, store a DTC, and warn the driver.
- **Rationale:** Voltage sags are frequent and coincide with high actuator loads; uncontrolled behaviour can cause unintended assist loss or reset.
- **ASIL:** ASIL D for steering and brake path *(assumption)*
- **Source:** StR-CHASSIS-SAFE-001; [Springer](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25), [TI SLYY183A](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf)
- **Verification:** Programmable supply dips on bench/HIL, cold-crank vehicle tests, brown-out recovery tests
- **Scenarios:** `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-BRK-005`
- **Status:** Draft

**REQ-CHASSIS-SYS-004 - Secure boot and authenticated diagnostic access**
- **Requirement:** Chassis ECUs shall verify the authenticity and integrity of boot and application software before execution using an HSM-based secure boot, and shall protect actuation, calibration-write, and programming services with SecurityAccess (0x27) or Authentication (0x29), session timeouts, safe-state interlocks, and lockout after repeated failures.
- **Rationale:** The diagnostic and update paths can actuate brakes and steering; they are a direct attack surface under ISO/SAE 21434 and UNECE R155/R156.
- **ASIL:** Security (QM process with safety interface)
- **Source:** StR-CHASSIS-SEC-001; ISO/SAE 21434, UNECE R155/R156 ([WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf))
- **Verification:** Penetration testing, boot-integrity tests, UDS fuzzing, key-management review, security audit
- **Scenarios:** `SCN-CHASSIS-SYS-005`, `SCN-CHASSIS-SYS-006`
- **Status:** Draft

**REQ-CHASSIS-SYS-005 - Fault memory, DTC, and driver tell-tale**
- **Requirement:** On detecting a safety-related fault, the ECU shall store a DTC with freeze-frame and extended data, illuminate the applicable warning tell-tale (for example the ESC malfunction tell-tale per UNECE R13-H Annex 9 and FMVSS 126), and expose status through UDS ReadDTCInformation (0x19); clearing with 0x14 shall follow healing rules.
- **Rationale:** The driver must be warned and the workshop must be able to diagnose the fault.
- **ASIL:** ASIL B(D) *(assumption; warning-path integrity may inherit higher ASIL)*
- **Source:** StR-CHASSIS-SVC-001, StR-CHASSIS-SAFE-002; [ISO 14229-1](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf)
- **Verification:** UDS conformance tests, fault-to-DTC-to-tell-tale traceability tests, HIL fault injection
- **Scenarios:** `SCN-CHASSIS-SYS-005`, `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-SYS-002`, `SCN-CHASSIS-BRK-004`
- **Status:** Draft

**REQ-CHASSIS-SYS-006 - Calibration and variant coding persistence**
- **Requirement:** Steering zero-point, yaw-sensor offset, EPB clamp calibration, damper and height calibration, and vehicle coding shall be stored in non-volatile memory, checked for plausibility at startup, preserved across reset and software update, and re-learnable through UDS routines.
- **Rationale:** Lost or wrong calibration silently degrades steering, stability, and parking functions.
- **ASIL:** QM, ASIL B for safety-relevant offsets *(assumption)*
- **Source:** StR-CHASSIS-SVC-001; ISO 14229-1 RoutineControl (0x31)
- **Verification:** Power-cycle and NvM tests, reflash retention tests, calibration routine tests, corrupted-NvM recovery tests
- **Scenarios:** `SCN-CHASSIS-SYS-005`, `SCN-CHASSIS-SYS-004`
- **Status:** Draft

**REQ-CHASSIS-SYS-007 - OTA and update constraints**
- **Requirement:** Software updates to chassis ECUs shall be allowed only in a defined stationary safe state (parked, EPB applied or transmission in Park) with sufficient power for update and recovery, verified signatures, A/B partition or rollback to the previous version or a safe state after failure, and retention of calibration data.
- **Rationale:** UNECE R156 requires safe recovery and power sufficiency for OTA updates; a failed brake or steering ECU flash must never leave an unsafe vehicle.
- **ASIL:** Security/update (QM with safety constraints)
- **Source:** StR-CHASSIS-SEC-001, StR-CHASSIS-SVC-001; [WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf)
- **Verification:** Interrupted-update and power-cut tests, rollback tests, low-voltage abort tests, invalid-signature rejection tests
- **Scenarios:** `SCN-CHASSIS-SYS-006`
- **Status:** Draft

**REQ-CHASSIS-SYS-008 - Environmental and EMC envelope**
- **Requirement:** Chassis ECUs shall operate within the vehicle environmental envelope (for example ambient temperature -40 °C to +125 °C with +150 °C grade MCUs, supply-voltage range with load-dump and cranking transients, vibration, ice/water, and automotive EMC immunity such as ISO 11452 and CISPR 25 test levels) without violating safety goals.
- **Rationale:** Environmental stress is a root cause of sensor and actuator faults; temperature and voltage extremes coincide with demanding driving conditions.
- **ASIL:** ASIL D or QM depending on function *(assumption)*
- **Source:** StR-CHASSIS-SAFE-001; [Infineon TC39x](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx)
- **Verification:** Environmental chamber, EMC chamber, vibration table, proving-ground winter and heat tests
- **Scenarios:** `SCN-CHASSIS-SYS-001`, `SCN-CHASSIS-BRK-002`
- **Status:** Draft

---

## 7. Key Scenario Categories

### 7.1 Scenario categories

| Category | Scenario IDs | What it exercises |
|---|---|---|
| Normal braking operation | `SCN-CHASSIS-BRK-001` | ABS activation on dry road, wheel-speed sensor drop-out recovery |
| Boundary conditions (low µ, high speed, mode thresholds) | `SCN-CHASSIS-BRK-002`, `SCN-CHASSIS-STAB-001`, `SCN-CHASSIS-SUS-001` | Ice/low-µ braking, high-speed ESC manoeuvre, speed-dependent level limits |
| Domain-specific: µ-split braking | `SCN-CHASSIS-BRK-003` | Split-friction braking with yaw stabilisation by ESC |
| ESC intervention | `SCN-CHASSIS-STAB-001` | Oversteer correction, sine-with-dwell criteria, sensor fault |
| Steering failure / unwanted steering | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-STR-002` | EPS fail-safe cut-off; steer-by-wire single-channel fail-operational takeover |
| Sensor failure | `SCN-CHASSIS-SYS-002` | Yaw-rate, lateral-acceleration, E2E corruption |
| Actuator failure | `SCN-CHASSIS-STR-001`, `SCN-CHASSIS-BRK-004`, `SCN-CHASSIS-BRK-005`, `SCN-CHASSIS-SUS-001` | EPS inverter, EPB wiring/motor, brake-by-wire primary actuator, damper valve and compressor |
| Network loss / E2E failure | `SCN-CHASSIS-SYS-003` | Lost, delayed, corrupted, or replayed motion requests |
| Low voltage | `SCN-CHASSIS-SYS-001` | Supply dip during steering manoeuvre |
| Sleep / wake | `SCN-CHASSIS-SYS-004` | EPB clamped and suspension level held across sleep/wake |
| Diagnostics / service | `SCN-CHASSIS-SYS-005` | UDS sessions, DTC read/clear, EPB service mode, calibration |
| Update interruption | `SCN-CHASSIS-SYS-006` | Power/network loss during OTA, rollback, invalid signature |

### 7.2 Scenario records

Scenario ID: SCN-CHASSIS-BRK-001
Title: Dry-road ABS emergency braking
Preconditions: Vehicle travelling straight at 100 km/h on dry asphalt, ESC/ABS enabled, no DTC stored
Trigger: Driver applies full brake pedal pressure
Expected Behavior: Given ABS is enabled and wheel slip exceeds the control threshold, when the pedal is applied fully, then brake pressure at locking wheels is modulated, the vehicle decelerates as expected, directional stability is retained, and the ABS warning behaves per specification
Fault Injection: Wheel-speed sensor signal drop-out on one wheel
Recovery: ABS estimates vehicle speed from remaining wheels, sets DTC, keeps foundation braking, illuminates tell-tale
Linked Requirements: REQ-CHASSIS-BRK-001, REQ-CHASSIS-SYS-001

Scenario ID: SCN-CHASSIS-BRK-002
Title: Icy / low-µ braking
Preconditions: Vehicle at 50 km/h on packed snow or ice (low friction, illustrative µ 0.1-0.3), winter tyres, ESC/ABS enabled
Trigger: Full brake application or ADAS automatic emergency braking request
Expected Behavior: Given low tyre-road friction, when braking is requested, then ABS limits slip, yaw stays within the stability corridor, ESC applies individual wheel brakes, and the vehicle stops without wheel lock or loss of control; stopping distance matches what physics allows
Fault Injection: Yaw-rate sensor reports implausible high value; one front wheel-speed sensor invalid
Recovery: ESC degrades gracefully (ABS retained, ESC intervention limited), tell-tale on, DTC stored, driver informed
Linked Requirements: REQ-CHASSIS-BRK-001, REQ-CHASSIS-BRK-002, REQ-CHASSIS-SYS-008

Scenario ID: SCN-CHASSIS-BRK-003
Title: µ-split braking with yaw stabilisation
Preconditions: Vehicle at 80 km/h (illustrative) with left wheels on dry asphalt and right wheels on ice (µ-split), ESC/ABS enabled
Trigger: Full brake pedal application
Expected Behavior: Given split friction, when braking fully, then ABS modulates high-µ and low-µ wheels separately, ESC generates a stabilising yaw moment through brake pressure and powertrain torque so the vehicle stays straight, steering pull stays manageable for the driver, and the ESC flashing tell-tale may indicate the intervention as allowed for ESC-controlled corrective steering (UNECE R79 5.1.6.1.1)
Fault Injection: One rear wheel-speed sensor stuck at its previous value; yaw-rate sensor offset
Recovery: Plausibility check detects the inconsistent wheel-speed signal, ESC reduces intervention or enters degraded mode, DTC and tell-tale set, driver warned to reduce speed
Linked Requirements: REQ-CHASSIS-BRK-002, REQ-CHASSIS-BRK-001, REQ-CHASSIS-STAB-001

Scenario ID: SCN-CHASSIS-BRK-004
Title: EPB apply/release on gradient and electrical-failure fallback
Preconditions: Laden vehicle stopped on a 20% gradient, EPB released, ignition on
Trigger: EPB switch pressed to apply; then repeat with an injected electrical failure in the EPB control wiring
Expected Behavior: Given the vehicle is stationary on a 20% gradient, when EPB apply is requested, then the motor gear unit clamps the caliper and hold is achieved and indicated; when control or wiring fails, then the EPB still applies from the driver's seat or automatically when stationary and holds on an 8% gradient (UNECE R13-H 5.2.19.2); mechanical retention keeps the vehicle held without electrical energy
Fault Injection: Open circuit in EPB switch-to-ESC wiring; EPB motor stall; low battery voltage
Recovery: Automatic actuation when stationary, DTC stored, EPB stays clamped through sleep and wake; drive-away release only under valid interlock conditions
Linked Requirements: REQ-CHASSIS-BRK-004, REQ-CHASSIS-SYS-005

Scenario ID: SCN-CHASSIS-BRK-005
Title: Brake-by-wire single actuator failure with redundant braking
Preconditions: Vehicle at 100 km/h (illustrative), brake-by-wire system intact (for example BWA + ESP or MK C1 + HBE), no faults present
Trigger: Driver pedal application or ADAS emergency braking request while a single electrical or mechatronic fault is injected in the primary actuator
Expected Behavior: Given a single fault in the primary brake actuator, when braking is requested, then the secondary actuator builds pressure and decelerates the vehicle (full service deceleration where the architecture supports it, or at least the regulatory secondary performance floor of 2.44 m/s² for M1), the driver is warned, and there is no unexpected pedal movement or pedal trap
Fault Injection: Primary actuator motor drive fault; pressure sensor open circuit; loss of power feed channel A
Recovery: Switch to secondary path, store DTC, illuminate tell-tale, decelerate to a safe stop, request service; after repair, self-test passes and the primary path is re-enabled
Linked Requirements: REQ-CHASSIS-BRK-003, REQ-CHASSIS-SYS-002, REQ-CHASSIS-SYS-003

Scenario ID: SCN-CHASSIS-STAB-001
Title: ESC intervention during oversteer (sine-with-dwell style manoeuvre)
Preconditions: Vehicle at 80 km/h (illustrative) on a high-friction surface, ESC enabled
Trigger: Rapid steering manoeuvre (sine-with-dwell style) that induces oversteer
Expected Behavior: Given an oversteer tendency is detected, when yaw rate deviates from the desired value, then ESC brakes individual wheels and requests powertrain torque reduction, keeping yaw rate at T0+1 s at or below 35% and at T0+1.75 s at or below 20% of the first peak, with lateral displacement of at least 1.83 m at 1.07 s for vehicles up to 3,500 kg (UNECE R13-H Annex 9 and FMVSS 126); the ESC tell-tale flashes during intervention
Fault Injection: Steering-angle sensor offset; ESC hydraulic valve failure
Recovery: Plausibility check detects the steering-angle offset and ESC uses a fallback driver-intent model or inhibits intervention, DTC and tell-tale set; valve failure limits ESC while base braking remains and the driver is warned
Linked Requirements: REQ-CHASSIS-BRK-002, REQ-CHASSIS-STAB-001

Scenario ID: SCN-CHASSIS-STR-001
Title: EPS unintended torque fault leading to fail-safe state
Preconditions: Vehicle at 60 km/h (illustrative) with EPS assisting, mechanical steering column intact
Trigger: Injected torque-sensor fault or inverter fault that produces unwanted motor torque
Expected Behavior: Given a fault that could cause unintended steering torque, when it is detected, then EPS cuts or ramps down motor current within the FTTI (vendor "order of milliseconds", illustrative budget 20-50 ms), the motor freewheels, the driver steers manually without motor interference, tell-tale is on, and DTC is stored
Fault Injection: Torque sensor signal skew; inverter short; motor position sensor invalid; watchdog deadline miss
Recovery: Fail-safe state is held until power cycle; after restart the self-test passes and assist is re-enabled or degraded according to fault status; DTC history is retained
Linked Requirements: REQ-CHASSIS-STR-001, REQ-CHASSIS-STR-002, REQ-CHASSIS-SYS-002, REQ-CHASSIS-SYS-005

Scenario ID: SCN-CHASSIS-STR-002
Title: Steer-by-wire single-channel failure with fail-operational takeover
Preconditions: Vehicle at 80 km/h (illustrative) with steer-by-wire (HWA + RWA), both channels healthy
Trigger: Single fault in controller A, supply A, sensor set A, communication link, or inverter/winding A during a steering manoeuvre
Expected Behavior: Given a single fault in one channel, when it is detected, then the healthy channel takes over actuation (full or defined reduced assist per JTEKT levels, 50-100% depending on design), road-wheel angle follows the handwheel, the driver is warned, and no unintended steering angle change occurs
Fault Injection: Loss of channel A power; controller A watchdog trip; sensor set A disagreement; private HWA-RWA link loss
Recovery: Continue on channel B in limp-home, store DTC and set tell-tale, advise service; a second fault triggers the defined safe-stop strategy (for example emergency stop with steer-by-brake software backup where available)
Linked Requirements: REQ-CHASSIS-STR-003, REQ-CHASSIS-SYS-002

Scenario ID: SCN-CHASSIS-SUS-001
Title: Air suspension speed-dependent lowering with compressor and damper faults
Preconditions: Vehicle at normal ride height in allroad mode at 70 km/h, air suspension and CDC healthy
Trigger: Vehicle accelerates past 80 km/h; separately, compressor failure and damper valve open circuit are injected
Expected Behavior: Given speed exceeds the allroad limit of 80 km/h, when the threshold is reached, then level control lowers the body toward normal height, and above about 120 km/h automatic lowering starts (Audi Q5 example); a damper valve open circuit forces safe fixed damping and sets a DTC; compressor failure holds the current level and prevents further lift, and the driver is informed
Fault Injection: Damper solenoid open circuit; compressor relay failure; implausible height sensor; air-spring leak
Recovery: Level control is inhibited at speed when the target height cannot be achieved, the vehicle stays safe at the current level, DTC and tell-tale are set, and service recalibrates the system
Linked Requirements: REQ-CHASSIS-SUS-001, REQ-CHASSIS-SUS-002

Scenario ID: SCN-CHASSIS-SYS-001
Title: Low-voltage dip during steering manoeuvre
Preconditions: Vehicle manoeuvring at low speed (illustrative 20 km/h), 12 V supply nominal
Trigger: Supply voltage drops during a steering manoeuvre (for example cranking or battery sag to an illustrative 8-9 V)
Expected Behavior: Given the voltage falls below the operating threshold, when the dip occurs, then steering and brake ECUs either maintain safety functions from available energy or enter the defined safe or degraded state (assist reduced or ramped down) without unintended torque or braking, set a DTC, and warn the driver; behaviour recovers when voltage is restored
Fault Injection: Programmable supply dip to 6-9 V for 100-500 ms (illustrative); degraded battery
Recovery: Automatic recovery after voltage stabilizes and self-test passes, with hysteresis to avoid oscillation; DTC healed or stored per debounce rules
Linked Requirements: REQ-CHASSIS-SYS-003, REQ-CHASSIS-STR-002, REQ-CHASSIS-BRK-003, REQ-CHASSIS-SYS-008

Scenario ID: SCN-CHASSIS-SYS-002
Title: Yaw-rate sensor failure
Preconditions: Vehicle at 70 km/h (illustrative), ESC enabled
Trigger: Yaw-rate sensor signal stuck at zero, offset, or invalid on CAN (E2E counter or CRC failure)
Expected Behavior: Given the yaw-rate value implausibly disagrees with steering angle, speed, and lateral acceleration, when the fault is detected, then ESC transitions to degraded mode (ABS and base brake retained, ESC intervention limited or disabled), the tell-tale is on, and a DTC with snapshot is stored
Fault Injection: Yaw-rate CAN signal stuck; lateral-acceleration sensor offset; E2E CRC error
Recovery: ESC stays degraded for the ignition cycle, self-test runs after restart, DTC status is updated, and the driver is informed
Linked Requirements: REQ-CHASSIS-BRK-002, REQ-CHASSIS-SYS-005

Scenario ID: SCN-CHASSIS-SYS-003
Title: Loss of ADAS/chassis motion request and E2E failure
Preconditions: Vehicle at 100 km/h (illustrative) with ACC/AEB active, ADAS sends brake and steering requests through HPC or gateway
Trigger: Motion request frames are lost, delayed, repeated, or corrupted (E2E failure), or the gateway drops requests
Expected Behavior: Given a motion request is missing or E2E-invalid, when the timeout expires (illustrative 30-100 ms), then the chassis ECU rejects the request, falls back to driver-prioritized or defined behaviour (no automated braking or steering, driver braking retained), reports status to ADAS, and warns the driver; no unintended actuation occurs
Fault Injection: Bus-off, frame corruption, replay of an old steering request, gateway latency injection
Recovery: Graceful request handshake resumes when communication is restored, ESC and steering remain functional, network DTC is stored in the affected ECU
Linked Requirements: REQ-CHASSIS-SYS-001, REQ-CHASSIS-STAB-001

Scenario ID: SCN-CHASSIS-SYS-004
Title: Sleep/wake with EPB clamped and suspension level hold
Preconditions: Vehicle parked, EPB clamped, air suspension at normal level, all ECUs asleep after the sleep timeout
Trigger: Wake event (door open, ignition, remote command); later sleep again without driving
Expected Behavior: Given the vehicle is parked and asleep, when woken, then the EPB stays clamped, suspension re-checks height and holds level without unexpected lowering or raising, steering and brake self-tests pass; when sleep conditions are met, ECUs power down without releasing the EPB
Fault Injection: Spurious wake on CAN noise; battery disconnect during sleep; height change due to load or leak
Recovery: Wake debounce prevents pointless wakeups; after battery reconnect the EPB state is recovered from NVM and verified; a leak triggers re-levelling or a warning
Linked Requirements: REQ-CHASSIS-BRK-004, REQ-CHASSIS-SUS-002, REQ-CHASSIS-SYS-006

Scenario ID: SCN-CHASSIS-SYS-005
Title: Service bay diagnostics, EPB service mode, and calibration
Preconditions: Vehicle stopped in a workshop, ignition on, diagnostic tester connected over CAN or diagnostics over IP
Trigger: Tester reads DTCs, enters extended session, runs EPB service mode (caliper release for pad change), performs steering-angle zero-point calibration, then clears DTCs
Expected Behavior: Given the vehicle is stationary, when session control (0x10), security access (0x27 or 0x29), and routines (0x31) are executed, then routines run only under vehicle-speed-zero and safe-state interlocks and report results; 0x19 returns DTCs with snapshot data; 0x14 clears only per healing rules; after calibration the values are plausible and persisted
Fault Injection: Routine requested while vehicle speed is above zero (must be rejected); wrong security key (lockout); power loss during calibration write
Recovery: Routine aborts safely, EPB remains in a safe state, last valid calibration is retained, DTC is set, tester guidance is shown
Linked Requirements: REQ-CHASSIS-SYS-004, REQ-CHASSIS-SYS-005, REQ-CHASSIS-SYS-006, REQ-CHASSIS-BRK-004

Scenario ID: SCN-CHASSIS-SYS-006
Title: Interrupted OTA update while parked
Preconditions: Vehicle parked, EPB clamped, battery state of charge sufficient, signed OTA package available for a chassis ECU
Trigger: OTA transfer interrupted by power loss or network loss during flash erase or write; separately, an invalid signature is supplied
Expected Behavior: Given the update is interrupted, when power or network returns, then the ECU boots the previous valid software or enters a safe state, the EPB stays clamped, the vehicle is not drivable in an inconsistent software state, and the user is informed of the failure; an invalid signature is rejected before programming
Fault Injection: Power cut during flash erase/write; corrupted package; downgrade attempt; low battery below threshold
Recovery: A/B swap rollback or bootloader recovery, update retried when preconditions are met, calibration data preserved, DTC or log entry for the failed update
Linked Requirements: REQ-CHASSIS-SYS-007, REQ-CHASSIS-SYS-004

---

## 8. Domain-Level Diagrams

### 8.1 System context

```mermaid
flowchart LR
    DRV["Driver<br/>steering wheel, brake pedal, EPB switch"]
    SENS["Chassis sensors<br/>wheel speed, steering angle,<br/>yaw rate, acceleration, height"]
    ADAS["ADAS / AD<br/>perception and planning"]
    HPC["Vehicle motion computer / HPC<br/>domain controller"]
    PT["Powertrain<br/>torque and recuperation"]
    BODY["Body and HMI<br/>telltales, brake light, switches"]

    subgraph CH["Chassis domain"]
      EPS["EPS ECU"]
      SBW["Steer-by-wire ECU<br/>HWA + RWA"]
      ESC["ESC / brake-by-wire ECU"]
      EPB["EPB control<br/>in ESC ECU or stand-alone"]
      SUS["Suspension ECU<br/>CDC + air suspension"]
      TV["Torque vectoring /<br/>motion coordinator"]
    end

    ACT["Chassis actuators<br/>steering motor, brake hydraulics,<br/>EPB motors, dampers, valves"]

    DRV --> SENS
    SENS --> EPS
    SENS --> ESC
    SENS --> SUS
    ADAS --> HPC
    HPC -->|"steering and brake requests"| EPS
    HPC --> ESC
    HPC --> TV
    ESC <-->|"torque request and status"| PT
    TV --> ESC
    EPS --> ACT
    SBW --> ACT
    ESC --> ACT
    EPB --> ACT
    SUS --> ACT
    ESC -->|"status and warning"| BODY
    EPS -->|"status and warning"| BODY
    SUS -->|"status"| BODY
    ESC -->|"motion state"| HPC
    EPS -->|"steering status"| HPC
```

*Reading note*: sensors feed the chassis ECUs directly (private or E2E-protected bus signals). ADAS does not command actuators directly; requests pass through the HPC/motion layer or are arbitrated inside the chassis ECUs. ESC and powertrain exchange torque requests; body/cockpit only receives status and warning information in this simplified view. The EPB block may be a software function inside the ESC ECU (VDA 305-100 PBC library) rather than a separate unit.

### 8.2 Redundancy and fault-tolerant architecture block

```mermaid
flowchart TD
    subgraph PWR["Redundant energy supply"]
      B1["Energy channel A<br/>battery or DC-DC"]
      B2["Energy channel B<br/>battery or DC-DC"]
    end

    subgraph STR["Steering channel set - ASIL D"]
      S1["Sensor set A<br/>torque, angle, motor position"]
      S2["Sensor set B<br/>torque, angle, motor position"]
      C1["Controller A<br/>lockstep safety MCU"]
      C2["Controller B<br/>lockstep safety MCU"]
      M1["Actuation path A<br/>inverter + winding 1"]
      M2["Actuation path B<br/>inverter + winding 2"]
      XCHK["Cross-check and fault manager<br/>E2E, plausibility, watchdog"]
    end

    subgraph BRK["Braking channel set - ASIL D"]
      BR1["Primary brake actuator<br/>by-wire BWA or one-box"]
      BR2["Secondary brake actuator<br/>ESP or hydraulic extension"]
      MECH["Mechanical hydraulic fallback<br/>driver pedal force"]
    end

    B1 --> C1
    B2 --> C2
    B1 --> BR1
    B2 --> BR2
    S1 --> C1
    S2 --> C2
    C1 --> M1
    C2 --> M2
    C1 --- XCHK
    C2 --- XCHK
    XCHK -->|"switch over or degrade"| C2
    C1 -->|"brake request"| BR1
    C2 -->|"brake request"| BR2
    BR1 -.->|"single actuator fault"| BR2
    BR1 -.-> MECH
    BR2 -.-> MECH
```

*Reading note*: steering and braking are drawn as separate channel sets for clarity; in a full drive-by-wire vehicle they share a cross-domain coordinator and must be analysed together for dependent failures (shared power, shared harness, shared gateway, common software). Dotted arrows mark fallback paths activated after a fault. The figure reflects published redundancy concepts (dual controllers, dual supplies, multiple links, dual actuation paths, second hydraulic actuator, hydraulic fallback) from Nexteer, Bosch, Continental, JTEKT and Infineon; the exact partitioning is an OEM/supplier decision.

### 8.3 Degraded-mode state machine

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> FULL_PERF: self-test passed
    INIT --> DEGRADED: fault present at startup
    FULL_PERF --> DEGRADED: single non-critical fault
    FULL_PERF --> FAIL_SAFE: critical steering or brake fault
    DEGRADED --> FULL_PERF: fault healed after restart
    DEGRADED --> LIMP_HOME: redundant channel active
    DEGRADED --> FAIL_SAFE: second fault or FTTI exceeded
    LIMP_HOME --> SAFE_STOP: degraded capability or low voltage
    FAIL_SAFE --> SAFE_STOP: driver stops vehicle
    SAFE_STOP --> SERVICE: service session or power cycle
    SERVICE --> INIT: calibration valid and DTC cleared
```

*Reading note*: `FULL_PERF` is normal assist and stability control; `DEGRADED` keeps the driver in control with reduced or inhibited comfort/stability functions; `LIMP_HOME` represents fail-operational operation on the redundant channel; `FAIL_SAFE` is the fail-safe state (for example EPS motor freewheeling with manual steering, or base hydraulic brakes with driver pedal force); `SAFE_STOP` is a stable stationary state with EPB clamped where applicable. Transitions are illustrative and must map to project-specific fault reactions.

---

## 9. Open Questions and Research Gaps

- **Production share of full steer-by-wire (no mechanical fallback)**: Nexteer announced series production of steer-by-wire for a Chinese NEV in April 2026 and calls it the first production passenger vehicle with a full drive-by-wire chassis; Toyota bZ4X/Lexus RZ offered a steer-by-wire yoke in some markets, and the Infiniti Q50 retained a mechanical backup clutch. Independent sales and take-rate figures are missing, so market maturity claims remain vendor-driven.
- **Real FTTI budgets in production steering and braking ECUs**: public sources say only "in the order of milliseconds". Safety manuals and FMEDA/DFA data are under NDA, so any FTTI number in this handbook is (illustrative).
- **ASIL allocation and decomposition patterns actually certified**: the literature describes monolithic ASIL D and ASIL B(D)+B(D) channels, but public evidence on which pattern OEMs use for SbW and brake-by-wire, and how they argue independence for shared power and communication, is thin.
- **Fail-operational energy supply**: TI mentions independent 12 V/48 V or 12 V/600 V nets to reach 1 FIT residual risk. Actual adoption rates, energy reserve sizing (for example backup capacitor or second battery) and emergency-operation durations are not publicly documented.
- **Consolidation into HPC/domain controllers**: Bosch, Continental and others advertise central motion coordination, but it is unclear how much ASIL D control migrates from actuator ECUs to central computers, and how partitioning, scheduling latency, and safety certification are handled in practice.
- **SecOC and authentication on chassis buses**: E2E protection detects corruption and some masquerading but is not cryptographic authentication. The latency, bus-load, and key-management cost of adding SecOC or MACs to steering/brake frames is not well documented publicly.
- **Cybersecurity incident evidence for chassis**: attack demonstrations exist (bus injection, sensor spoofing), but public data on real-world attacks against steering or braking ECUs and on the effectiveness of R155 monitoring for safety actuators is limited.
- **SOTIF acceptance criteria for chassis functions**: ISO 21448 gives a framework, not numeric acceptance criteria for low-µ braking, µ-split yaw stability, or ESC/torque-vectoring intervention limits; validation scenarios and acceptance thresholds are OEM-specific.
- **EPB regulation differences**: UNECE R13-H and FMVSS 135 both require mechanical retention, but the electrical-failure fallback wording (8% gradient or automatic apply) appears in the 2026 R13-H amendment text; whether and how US rules and future steer/brake-by-wire amendments converge is unresolved.
- **UNECE R79 coverage of fully automated steering**: autonomous steering systems and ACSF categories B2, D, and E are excluded from R79 until specific provisions exist; the regulatory route for L3+ steer-by-wire systems is still developing.
- **OTA for safety actuators**: A/B swap is available on modern safety MCUs (for example AURIX TC39x), but field data on update success rates, rollback frequency, calibration loss, and service implications for chassis ECUs is not public.
- **Standard naming accuracy**: the standard is ISO/SAE 21434:2021 (often shortened to ISO 21434), and ESC is marketed under many names (ESP, DSC, VSC, VSA, VDC). Repository pages should use the standard designation and note commercial aliases to avoid confusion.

---

## 10. Related Domains and Links

**Related domains**

- [ADAS domain](../adas/README.md) - requests AEB, ACC, LKA, parking, and automated driving steering/braking; provides perception and planning inputs.
- [Powertrain domain](../powertrain/README.md) - torque generation, recuperation, torque-reduction and park-lock interaction with ESC and EPB.
- [Body domain](../body/README.md) - brake lamps, tell-tale display, EPB switch, door/latch status for suspension inhibits, HMI.
- [Vehicle E/E architecture: domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) - where chassis ECUs remain distributed versus consolidating into zonal controllers or central HPC.

**Platform pages**

- [Platform middleware](../../03-platform/middleware/README.md) - Classic vs Adaptive AUTOSAR, RTE, service-oriented communication.
- [OS and hypervisor](../../03-platform/os-and-hypervisor/README.md) - AUTOSAR OS, mixed-criticality partitioning, hypervisors.
- [HPC](../../03-platform/hpc/README.md) - central compute for vehicle motion coordination and ASIL D freedom from interference.
- [Diagnostics](../../03-platform/diagnostics/README.md) - UDS, DCM/DEM, DTC strategy.
- [OTA](../../03-platform/ota/README.md) - update management, A/B partitions, rollback.

**Requirements, scenarios, and conventions**

- [Requirements traceability matrix](../../04-requirements/traceability-matrix.md) - links stakeholder needs, system requirements, scenarios, and verification.
- [Scenario library conventions](../../05-scenarios/README.md) - handbook scenario format used in Section 7.
- Spec Kit + V-Model Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - authoring rules, ID patterns, V-model workflow.

---

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| EPS unintended steering is ASIL D and must be detected within a fault-tolerant time interval in the order of milliseconds; EPS safe state cuts motor current and lets the motor freewheel. | [Infineon AN1100, EPS FuSa in a Nutshell](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982) (vendor) | Exact FTTI values are not published; only "order of milliseconds" is stated. accessed 2026-12-25. |
| Fail-operational steering needs redundant controllers, power, communication, and actuation paths; the backup takes over "within milliseconds". | [Nexteer series-production SbW release, 2026-04-28](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production); [JTEKT JFOPS4, Engineering Journal 1019E](https://www.jtekt.co.jp/e/engineering-journal/assets/1019/1019e_08.pdf); [Infineon AN1100](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982) | Vendor claims; switchover timing not independently measured. JFOPS4 duplicates motor drive, torque sensor, motor position sensor, MCU, power supply, and CAN. accessed 2026-12-25. |
| Steer-by-wire was first produced in the Infiniti Q50 (2013) with three ECUs and a mechanical backup clutch. | [Infiniti news, 2013-07-10](https://usa.infinitinews.com/en-US/releases/release-9c7a8f959931406a86aae9b254736d07-steering-a-safer-path); [NHTSA DOT HS 812 576, 2018](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) | A clutch re-engages the conventional mechanical steering linkage as final fallback. The 2018 NHTSA report notes only one production vehicle offered SbW at that time. accessed 2026-12-25. |
| Toyota bZ4X / Lexus RZ offer steer-by-wire "One Motion Grip" without a mechanical link. | [CarExpert, 2022-07-16](https://www.carexpert.com.au/car-news/reinventing-the-wheel-steer-by-wire-and-yokes-explained); [BusinessWire, 2024-02-27](https://www.businesswire.com/news/home/20240227815835/en/Global-and-China-Passenger-Car-Intelligent-Steering-Industry-Report-2023-Suppliers-and-OEMs-Quicken-their-Pace-of-Deploying-Steer-by-Wire-with-More-Production-Models---ResearchAndMarkets.com); [Toyota 2024 bZ4X eBrochure](https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/bZ4X_ebrochure.pdf) | Market-dependent: the US 2024 bZ4X brochure lists electric power steering, while steer-by-wire (JTEKT, about 150 degrees lock-to-lock) was reported for bZ4X in 2022 and Lexus RZ in 2024 in other markets. accessed 2026-12-25. |
| Brake-by-wire uses a redundant 2-box design where BWA and ESP each build full pressure on all four wheels after a single electrical or mechatronic fault. | [Bosch brake-by-wire whitepaper](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf) (vendor) | Vendor claim: about 1.0 g deceleration at about 160 N pedal force, without changing pedal feel. accessed 2026-12-25. |
| Continental MK C1 + MK 100 HBE and MK C2 provide redundant braking for automated driving. | [Automotive World, 2017-08-02](https://www.automotiveworld.com/news/continentals-cutting-edge-brake-technology-mk-c1-enables-next-step-highly-automated-driving/); [Continental MK C2, 2021-11-16](https://cdn.continental.com/fileadmin/__imported/sites/corporate/_international/english/hubpages/10_20press/01_press_releases/03_20ams_20_28chassis_26safety_29/2021/20211116_pr_continental_mkc2_en.pdf); [Springer, Electronic Brake Systems, 2026](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25) | MK C1 fallback uses driver muscle force; HBE adds front-axle ABS and can feed pressure into MK C1 valves for rear braking; networking two suppliers' EBS units is described as complex. MK C2 adds two independent partitions. accessed 2026-12-25. |
| Braking systems have two channels, ASIL D can decompose to ASIL B(D)/B(D) or A(D)/C(D), and SAE L3+ raises the whole-system ASIL. | [Springer, Electronic Brake Systems, 2026](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25) | Textbook chapter: ASIL D state of the art for brake and steering controls up to SAE L2; L3+ whole-system ASIL D with ASIL B(D) per redundant channel for availability; mechanical fallback remains a third level in MK C1 + HBE. accessed 2026-12-25. |
| Fail-operational actuators use dual-winding motors, independent supplies and communication channels; ISO 26262-3 Clause 7 and ISO 26262-5 Clause 9.2 govern safe states and emergency operation. | [TI SLYY183A, January 2020](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf) (vendor) | White paper citing ISO 26262:2018 clauses; frame is engineering guidance, not a certified safety manual. accessed 2026-12-25. |
| ESC is mandatory in the US from MY2012 and under UNECE R13-H Annex 9; Bosch ESP compares actual and desired motion 25 times per second. | [49 CFR 571.126](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126); [UNECE R13-H ESC annex](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf); [Bosch ESP](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/) | FMVSS 126 phase-in completed September 1, 2011 (MY2012); both regulations use sine-with-dwell thresholds 35% at 1 s and 20% at 1.75 s and lateral displacement of 1.83 m (up to 3,500 kg). 25 Hz is Bosch's published figure. accessed 2026-12-25. |
| Steer-by-wire must satisfy UNECE R79 Annex 6; R79 has permitted full power steering since 2003; steering has priority over braking if a shared energy source fails. | [UNECE R79, EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng); [VCA blog, 2025-02-13](https://www.vehicle-certification-agency.gov.uk/blog/assessing-the-compliance-of-steer-by-wire-systems-for-individual-vehicle-approval) | R79 04 series (2025); steer-by-wire approved as "Full Power Steering" since R79.01 Supplement 3 (2003); autonomous steering systems and ACSF B2/D/E excluded pending provisions. R79 Annex 3: M1 service braking 6.43 m/s² and secondary braking 2.44 m/s². accessed 2026-12-25. |
| EPB must hold on a 20% gradient via purely mechanical retention; after electrical failure in control or wiring it must still apply on an 8% gradient or apply automatically when stationary. | [UNECE R13-H Rev 2](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf); [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng); [NHTSA interpretation 22597](https://www.nhtsa.gov/interpretations/22597) | The 8% fallback wording appears in the 2026 amended R13-H text (5.2.19.2). NHTSA's 2001 interpretation confirms an EPB with purely mechanical retention is acceptable under FMVSS No. 135. accessed 2026-12-25. |
| EPB control software commonly runs in the ESC ECU, and EPB calipers deliver 13.5-25 kN clamp force. | [SAE 2021-36-0414](https://www.sae.org/papers/vehicle-system-integration-electric-parking-brake-2021-36-0414); [ZF EPB](https://www.zf.com/products/en/cars/products_64237.html) | SAE paper describes the VDA 305-100 Parking Brake Controller library in the ESC software; ZF figures are vendor portfolio specs (>100,000 duty cycles, >250 million calipers, AD redundancy). accessed 2026-12-25. |
| Chassis ECUs run Classic AUTOSAR on lockstep safety MCUs with E2E protection up to ASIL D and watchdog supervision. | [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform); [AUTOSAR E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf); [Infineon AN0001](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449); [Infineon press release, 2020-02-25](https://www.infineon.com/cms/en/about-infineon/press/press-releases/2020/INFATV202002-032.html) | AUTOSAR states the user must still demonstrate that the selected E2E profile gives sufficient error detection for the network. AURIX TC3xx offers up to four lockstep CPUs and was certified ASIL D per ISO 26262:2018. accessed 2026-12-25. |
| Central vehicle motion software coordinates steering, braking, powertrain, and suspension and can run on a central computer with ASIL D freedom from interference. | [Bosch Motion integration platform](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/); [Bosch Vehicle Motion Management](https://www.bosch-mobility.com/en/solutions/software/vehicle-motion-management/) | Vendor material. Bosch claims about 20% more lateral potential and yaw response compared with the deactivated function in the same vehicle; that is test-specific and not a general figure. accessed 2026-12-25. |
| Damping is adjusted within milliseconds, and air-suspension application software can move into a domain controller. | [ZF CDC ECU](https://www.zf.com/products/en/cars/products_69696.html); [ZF CDC CV](https://www.zf.com/products/en/cv/products_64273.html); [ZF ECAS fact sheet](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf); [Audi Q5 adaptive air suspension](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-q5-adaptive-air-suspensiopn-with-damper-control) | Vendor claims: CDC "within milliseconds", 100 times per second (CV), 4 or 8 channel power stages with CAN FD and AUTOSAR; ZF ECAS integrates ECU, valves and pressure sensors into a smart actuator and places application software on a domain controller. Audi Q5 height values are model-specific. accessed 2026-12-25. |
| Torque vectoring is both brake-based inside ABS/ESP and differential-based with millisecond-class actuation. | [Audi sport differential](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/sport-differential); [Audi RS 3 torque splitter](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/audi-rs-3-torque-splitter-en); [ZF eLSD](https://press.zf.com/press/en/releases/release_2996.html); [Audi training material](https://content.datarunners.net/content/SSP/950143.pdf) | Vendor claims: sport differential up to 1,800 Nm torque difference and reaction "within a few hundredths of a second"; torque splitter up to 1,750 Nm to one wheel with one control unit per clutch; ZF eLSD up to 3,000 Nm locking torque with CAN FD link to brake control and µ-split braking support. accessed 2026-12-25. |
| ISO/SAE 21434, UNECE R155, and UNECE R156 apply to chassis ECUs; OTA updates must restore the previous version or safe state and run only with sufficient power. | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155 amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf); [WP.29 2022/60](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf); [VCA](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating) | R155 scope extended to L, M, N, O vehicles with at least one ECU (amendment 3, March 2025). R156 OTA clauses 7.2.2.1-7.2.2.4 are summarised in WP.29 2022/60; VCA points to ISO 24089 as the closest software-update engineering standard. accessed 2026-12-25. |
| SOTIF (ISO 21448:2022) covers hazards without E/E faults caused by functional insufficiencies. | [ISO 21448:2022](https://www.iso.org/standard/77490.html) | Complements ISO 26262; relevant to ADAS-requested steering/braking, low-µ estimation, and ESC/torque-vectoring intervention limits. accessed 2026-12-25. |
| UDS services for chassis diagnostics and flashing are specified in ISO 14229-1; SecurityAccess is mandatory for safety systems. | [ISO 14229-1:2013 sample](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf); [py-uds documentation](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html); [Diadrom UDS explained](https://diadrom.com/insights/uds-iso-14229-explained/) | ISO 14229-1 states SecurityAccess (0x27) is mandatory for emissions-related and safety systems; Authentication (0x29) was added in ISO 14229-1:2020. py-uds lists DTC snapshot record 0x04 and safety-system DTC group 0xFFFFD0. accessed 2026-12-25. |

---

## References

### Standards and regulations

1. [ISO 26262-1:2018 - Road vehicles - Functional safety - Part 1: Vocabulary (ISO 26262 series)](https://www.iso.org/standard/68383.html) - accessed 2026-12-25.
2. [ISO 21448:2022 - Road vehicles - Safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) - accessed 2026-12-25.
3. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
4. [UN Regulation No. 79 - Steering equipment, 04 series incorporating Supplement 6 (EUR-Lex 2025/3)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) - accessed 2026-12-25.
5. [UN Regulation No. 79 Revision 5 (UNECE R079r5e.pdf)](https://unece.org/sites/default/files/2024-04/R079r5e.pdf) - accessed 2026-12-25.
6. [UN Regulation No. 13-H Revision 2 - Brakes of M and N vehicles](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf) - accessed 2026-12-25.
7. [UN Regulation No. 13-H - Electronic Stability Control annex](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r013hr1a2e.pdf) - accessed 2026-12-25.
8. [UN Regulation No. 13-H amendments (EUR-Lex 42026X0502, 2026)](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) - accessed 2026-12-25.
9. [49 CFR 571.126 - FMVSS No. 126, Electronic stability control systems for light vehicles (eCFR)](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.126) - accessed 2026-12-25.
10. [Federal Register - FMVSS No. 126 final rule, 2007-04-06](https://www.federalregister.gov/documents/2007/04/06/07-1649/federal-motor-vehicle-safety-standards-electronic-stability-control-systems-controls-and-displays) - accessed 2026-12-25.
11. [NHTSA Interpretation 22597 - electric parking brake under FMVSS No. 135, 2001-04-19](https://www.nhtsa.gov/interpretations/22597) - accessed 2026-12-25.
12. [UN Regulation No. 155 amendment 3 (UNECE, March 2025)](https://unece.org/sites/default/files/2025-04/R155am3e.pdf) - accessed 2026-12-25.
13. [UNECE WP.29 ECE/TRANS/WP.29/2022/60 - R155 and R156 interpretation document](https://unece.org/sites/default/files/2022-05/ECE_TRANS_WP.29_2022_60E.pdf) - accessed 2026-12-25.
14. [UNECE - UN Regulation No. 156: Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
15. [VCA - Cyber Security and Software Updating (UN R155, UN R156, ISO 24089)](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating) - accessed 2026-12-25.
16. [VCA - Assessing the compliance of Steer-by-Wire systems for Individual Vehicle Approval, 2025-02-13](https://www.vehicle-certification-agency.gov.uk/blog/assessing-the-compliance-of-steer-by-wire-systems-for-individual-vehicle-approval) - accessed 2026-12-25.
17. [ISO 14229-1:2013 - Unified diagnostic services, sample PDF](https://cdn.standards.iteh.ai/samples/55283/fe6f5aa0c13f45048501fd86060853e3/ISO-14229-1-2013.pdf) - accessed 2026-12-25.

### Steering, braking, and safety suppliers/OEMs

18. [Infineon AN1100 - FuSa in a Nutshell: Electric Power Steering application (AURIX TC3xx)](https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982) - accessed 2026-12-25.
19. [Infineon AN0001 - AURIX TC3xx functional safety in a nutshell](https://documentation.infineon.com/aurixtc3xx/docs/owq1745576218449) - accessed 2026-12-25.
20. [Infineon press release - AURIX TC3xx first embedded safety controller certified ASIL D per ISO 26262:2018, 2020-02-25](https://www.infineon.com/cms/en/about-infineon/press/press-releases/2020/INFATV202002-032.html) - accessed 2026-12-25.
21. [Infineon - AURIX TC39x product page](https://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx/tc39xxx) - accessed 2026-12-25.
22. [Infineon - AURIX TC3x product page](http://www.infineon.com/products/microcontroller/32-bit-tricore/aurix-tc3xx) - accessed 2026-12-25.
23. [TI SLYY183A - Actuator Design Trends for Functional Safety Systems in Electric and Autonomous Vehicles, Rev. A, January 2020](https://www.ti.com/lit/fs/slyy183a/slyy183a.pdf) - accessed 2026-12-25.
24. [JTEKT Engineering Journal No. 1013E - EPS and automated driving safety (2016)](http://eb-cat.ds-navi.co.jp/enu/jtekt/tech/ej/img/no1013e/1013e_03.pdf) - accessed 2026-12-25.
25. [JTEKT Engineering Journal No. 1019E - MCU with JFOPS4 for Electric Power Steering](https://www.jtekt.co.jp/e/engineering-journal/assets/1019/1019e_08.pdf) - accessed 2026-12-25.
26. [Springer - Electronic Brake Systems (chapter, 2026)](https://link.springer.com/chapter/10.1007/978-3-658-45276-6_25) - accessed 2026-12-25.
27. [Bosch Mobility - Electronic stability program (ESP)](https://www.bosch-mobility.com/en/solutions/braking-systems/electronic-stability-program/) - accessed 2026-12-25.
28. [Bosch - ABS/ESP Sensors brochure, August 2017](https://www.boschaftermarket.com/xrm/media/images/country_specific/gb/parts_1/parts_pdfs/abs_esp_sensors_2pp_aug_2017_lr.pdf) - accessed 2026-12-25.
29. [Bosch Mobility - Brake-by-wire whitepaper: A dual-path approach](https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-by-wire/whitepaper/bosch_whitepaper_brake-by-wire.pdf) - accessed 2026-12-25.
30. [Bosch press kit - iBooster second generation and ESP redundancy](https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_124544_en.pdf) - accessed 2026-12-25.
31. [Bosch Mobility - Vehicle Motion Management](https://www.bosch-mobility.com/en/solutions/software/vehicle-motion-management/) - accessed 2026-12-25.
32. [Bosch Mobility - Motion integration platform](https://www.bosch-mobility.com/en/solutions/vehicle-computer/motion-integration-platform/) - accessed 2026-12-25.
33. [Bosch Engineering - Vehicle dynamics management (VDM) story](https://www.bosch-engineering.com/stories/vdm/) - accessed 2026-12-25.
34. [Bosch - Ahead of the curve (Vehicle Motion Management winter test), 2023-09-27](https://www.bosch.com/stories/ahead-of-the-curve/) - accessed 2026-12-25.
35. [Bosch press information - Vehicle Motion division (2024)](https://www.bosch-presse.de/pressportal/de/media/dam_images/pi11824_en.pdf) - accessed 2026-12-25.
36. [Continental - MK C2 press release, 2021-11-16](https://cdn.continental.com/fileadmin/__imported/sites/corporate/_international/english/hubpages/10_20press/01_press_releases/03_20ams_20_28chassis_26safety_29/2021/20211116_pr_continental_mkc2_en.pdf) - accessed 2026-12-25.
37. [Automotive World - Continental MK C1 for highly automated driving, 2017-08-02](https://www.automotiveworld.com/news/continentals-cutting-edge-brake-technology-mk-c1-enables-next-step-highly-automated-driving/) - accessed 2026-12-25.
38. [Continental - Electric Parking Brake with lightweight drum](https://www.continental-automotive.com/en/solutions/brake-system/electric-parking-brake-with-lightweight-drum.html) - accessed 2026-12-25.
39. [ATE / Continental - OEM wheel speed sensors (PDF)](https://www.ate-na.com/media/4411/ate_wheelspeed_21.pdf) - accessed 2026-12-25.
40. [Just Auto - Review of ABS and ESP braking systems, 2007-11-21](https://www.just-auto.com/features/research-analysis-review-of-abs-and-esp-braking-systems/) - accessed 2026-12-25.
41. [Nexteer - Nexteer Puts Steer-by-Wire into Series Production, 2026-04-28](https://www.nexteer.com/release/nexteer-puts-steer-by-wire-into-series-production) - accessed 2026-12-25.
42. [Nexteer - Steer-by-Wire product page](https://www.nexteer.com/electric-power-steering/steer-by-wire) - accessed 2026-12-25.
43. [Infiniti - Steering a Safer Path (Direct Adaptive Steering), 2013-07-10](https://usa.infinitinews.com/en-US/releases/release-9c7a8f959931406a86aae9b254736d07-steering-a-safer-path) - accessed 2026-12-25.
44. [NHTSA DOT HS 812 576 - Functional Safety Assessment of a Generic Steer-by-Wire Steering System, 2018](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) - accessed 2026-12-25.
45. [CarExpert - Reinventing the wheel? Steer-by-wire and yokes explained, 2022-07-16](https://www.carexpert.com.au/car-news/reinventing-the-wheel-steer-by-wire-and-yokes-explained) - accessed 2026-12-25.
46. [BusinessWire / ResearchAndMarkets - Passenger Car Intelligent Steering Industry Report 2023, 2024-02-27](https://www.businesswire.com/news/home/20240227815835/en/Global-and-China-Passenger-Car-Intelligent-Steering-Industry-Report-2023-Suppliers-and-OEMs-Quicken-their-Pace-of-Deploying-Steer-by-Wire-with-More-Production-Models---ResearchAndMarkets.com) - accessed 2026-12-25.
47. [Toyota - 2024 bZ4X eBrochure](https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/bZ4X_ebrochure.pdf) - accessed 2026-12-25.
48. [ZF - Continuous Damping Control (CDC) ECU](https://www.zf.com/products/en/cars/products_69696.html) - accessed 2026-12-25.
49. [ZF - Continuous Damping Control (CDC), commercial vehicles](https://www.zf.com/products/en/cv/products_64273.html) - accessed 2026-12-25.
50. [ZF - Electronically Controlled Air Suspension (ECAS) OptiRide fact sheet](https://www.zf.com/public/org/NewGenerationOptiRideECASTruckFactSheet_71577.pdf) - accessed 2026-12-25.
51. [ZF - Electric Park Brake (EPB)](https://www.zf.com/products/en/cars/products_64237.html) - accessed 2026-12-25.
52. [ZF - Networked eLSD rear axle transmission press release, 2018-10-17](https://press.zf.com/press/en/releases/release_2996.html) - accessed 2026-12-25.
53. [Audi Technology Portal - Q5 adaptive air suspension with damper control](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-q5-adaptive-air-suspensiopn-with-damper-control) - accessed 2026-12-25.
54. [Audi Technology Lexicon - Suspension (electronic chassis platform, adaptive air suspension)](https://www.audi.com/en/audi-technology-lexicon-7180/suspension-16936) - accessed 2026-12-25.
55. [Audi Technology Portal - Sport differential](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/sport-differential) - accessed 2026-12-25.
56. [Audi Technology Portal - Audi RS 3 Torque Splitter](https://www.audi-technology-portal.de/en/drivetrain/quattro_en/audi-rs-3-torque-splitter-en) - accessed 2026-12-25.
57. [Audi Service Training SSP 950143 - Torque vectoring and sport differential](https://content.datarunners.net/content/SSP/950143.pdf) - accessed 2026-12-25.
58. [SAE 2021-36-0414 - Vehicle System Integration (Electric Parking Brake)](https://www.sae.org/papers/vehicle-system-integration-electric-parking-brake-2021-36-0414) - accessed 2026-12-25.

### Software platforms and diagnostics

59. [AUTOSAR - Classic Platform](https://www.autosar.org/standards/classic-platform) - accessed 2026-12-25.
60. [AUTOSAR CP R26-11 - Specification of SW-C End-to-End Communication Protection Library (AUTOSAR_CP_SWS_E2ELibrary)](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) - accessed 2026-12-25.
61. [AUTOSAR FO R26-11 - Requirements on E2E (AUTOSAR_FO_RS_E2E)](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_RS_E2E.pdf) - accessed 2026-12-25.
62. [AUTOSAR CP R26-11 - Overview of Functional Safety Measures in AUTOSAR](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf) - accessed 2026-12-25.
63. [AUTOSAR CP R24-11 - Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-25.
64. [AUTOSAR R22-11 - Classic Platform Release Overview](https://www.autosar.org/fileadmin/standards/R22-11/CP/AUTOSAR_TR_ClassicPlatformReleaseOverview.pdf) - accessed 2026-12-25.
65. [py-uds documentation - Diagnostic services (ISO 14229-1)](https://uds.readthedocs.io/en/stable/pages/knowledge_base/service.html) - accessed 2026-12-25.
66. [Diadrom - UDS protocol (ISO 14229) explained: services, stack and flashing](https://diadrom.com/insights/uds-iso-14229-explained/) - accessed 2026-12-25.
