# Canonical ECU / vECU / ZCU / HPC Master Catalogue (153 entries)

**Level:** DOM / SYS.1 / SYS.2  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Trace:** [User ECU derivation trace](./user-ecu-derivation-trace.md) · [Zonal allocation matrix](./zonal-allocation-matrix.md) · [SoC and compute platforms](./soc-and-compute-platforms.md) · [Protocol and stack matrix](./protocol-and-stack-matrix.md)

---

## 1. ID scheme and column definitions

- `ID`: stable canonical identifier (`ECU-<DOM>-<CODE>`, `ZCU-<POS>`, `HPC-<ROLE>`). Never renumbered.
- `Input`: `USER-01..58` (user-supplied list), `WEB-A##` / `WEB-B##` (two high-end inventories supplied in the same brief), or `DERIVED` (added by engineering derivation with rationale in the trace file).
- `Host`: physical runtime host — `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL/ADAS/COCKPIT`, `EDGE-LOCAL` (dedicated ECU retained), or `SAFETY-ISLAND` (independent local safety ECU).
- `SoC class`: representative public-source compute family, not a mandated part number *(illustrative selection)*.
- `Stack`: primary bus / middleware / OS tags; full detail in [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md).
- `Safety`: target ASIL / safety relevance *(illustrative pending OEM HARA)*; `QM` = quality management, `SIL` = safety integrity level for ADS, `SEC` = cybersecurity / CSMS relevance under ISO/SAE 21434 and UNECE R155 (not a functional-safety ASIL), `ASIL-B / SEC` = both attributes apply.
- `Placement`: `EDGE` (ECU-local), `ZCU` (migrated to zone), `HPC` (centralised/virtualised), `SHARED` (split primary + supervisor/back-up).

## 2. D1 — Powertrain & Propulsion (20 entries)

Detail: [domains/01-powertrain-propulsion.md](./domains/01-powertrain-propulsion.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-PT-ECM | Engine Control Module | USER-01 | EDGE-LOCAL | AURIX TC3x/TC4x | CAN FD, AUTOSAR CP, UDS | ASIL-D | EDGE |
| ECU-PT-TCM | Transmission Control Module | USER-02 | EDGE-LOCAL | AURIX TC3x | CAN FD, AUTOSAR CP | ASIL-D | EDGE |
| ECU-PT-PCM | Powertrain Control Module (ECM+TCM merge) | WEB-A3 | EDGE-LOCAL | AURIX TC4x | CAN FD, AUTOSAR CP | ASIL-D | EDGE |
| ECU-PT-BMS | Battery Management System (master) | USER-03 | EDGE-LOCAL | AURIX / S32K3 | CAN FD, ISO 15118 gate, UDS | ASIL-D | EDGE |
| ECU-PT-HCU | Hybrid Control Unit | USER-04 | EDGE-LOCAL | AURIX TC3x | CAN FD, AUTOSAR CP | ASIL-D | EDGE |
| ECU-PT-MCU | Motor Control Unit / Traction Inverter | USER-05 | EDGE-LOCAL | AURIX TC4x + gate driver | CAN FD, ISO 26262 safety path | ASIL-D | EDGE |
| ECU-PT-TC | Turbocharger Control ECU | USER-06 | ZCU-FR | S32K3 | LIN / CAN FD | ASIL-B | ZCU |
| ECU-PT-FIC | Fuel Injection Control ECU | USER-07 | EDGE-LOCAL | AURIX TC3x | CAN FD, injector drivers | ASIL-D | EDGE |
| ECU-PT-EGR | Exhaust Gas Recirculation ECU | USER-08 | ZCU-FR | S32K3 | LIN / CAN FD | ASIL-B | ZCU |
| ECU-PT-TMS | Thermal Management ECU | USER-09 | HPC-CENTRAL | S32G / HPC partition | SOME/IP, CAN FD gateway | ASIL-B | HPC |
| ECU-PT-SSS | Start-Stop System ECU | USER-10 | EDGE-LOCAL | AURIX TC3x | CAN FD | ASIL-D | EDGE |
| ECU-PT-VCU | Vehicle Control Unit (torque & energy arbitration) | WEB-B VCU | EDGE-LOCAL | AURIX TC4x | CAN FD, SOME/IP | ASIL-D | SHARED |
| ECU-PT-SCR | Exhaust Aftertreatment / SCR Controller | WEB-B | ZCU-RR | S32K3 | CAN FD / LIN | ASIL-B | ZCU |
| ECU-PT-AEX | Active Exhaust Valve Controller | WEB-B | ZCU-RR | S32K3 | LIN | QM / ASIL-A | ZCU |
| ECU-PT-AWD | AWD / Torque Vectoring Differential Controller | WEB-B | EDGE-LOCAL | AURIX TC3x | CAN FD | ASIL-D | EDGE |
| ECU-PT-ISG | Integrated Starter Generator Controller | DERIVED | EDGE-LOCAL | AURIX TC3x + SiC inverter | CAN FD | ASIL-D | EDGE |
| ECU-PT-CMU | Battery Cell Monitoring Unit (slave, n-pack) | DERIVED | EDGE-LOCAL | Battery monitor AFE | IsoSPI / daisy-chain CAN | ASIL-D | EDGE |
| ECU-PT-HV-JB | High-Voltage Junction Box / PDU Controller | DERIVED | EDGE-LOCAL | S32K3 + HV contactor driver | CAN FD, HVIL | ASIL-D | EDGE |
| ECU-PT-FUEL | Fuel Pump / Supply Module Controller | DERIVED | ZCU-RL | S32K3 | LIN / PWM | ASIL-B | ZCU |
| ECU-PT-EAXLE | Dual-Motor / eAxle Coordinator | DERIVED | EDGE-LOCAL | AURIX TC4x | CAN FD, E2E | ASIL-D | EDGE |

## 3. D2 — Chassis, Braking & Dynamics (22 entries)

Detail: [domains/02-chassis-braking-dynamics.md](./domains/02-chassis-braking-dynamics.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-CH-ABS | ABS Control Module | USER-11 | SAFETY-ISLAND | AURIX TC3x | CAN FD, wheel-speed I/F | ASIL-D | EDGE |
| ECU-CH-ESC | Electronic Stability Control ECU | USER-12 | SAFETY-ISLAND | AURIX TC4x | CAN FD, E2E | ASIL-D | EDGE |
| ECU-CH-TCS | Traction Control ECU | USER-13 | SAFETY-ISLAND | AURIX TC3x | CAN FD | ASIL-D | EDGE |
| ECU-CH-SRS | Airbag Control Module / ACM / SRS | USER-14 | SAFETY-ISLAND | AURIX TC3x | CAN FD, PSI5 | ASIL-D | EDGE |
| ECU-CH-BBW | Brake-by-Wire ECU | USER-15 | SAFETY-ISLAND | AURIX TC4x dual-core lockstep | CAN FD + redundant Ethernet | ASIL-D | EDGE |
| ECU-CH-ASUS | Adaptive Suspension ECU | USER-16 | ZCU-RL/RR | S32K3 | CAN FD, LIN | ASIL-B | ZCU |
| ECU-CH-EPS | Electric Power Steering ECU | USER-17 | SAFETY-ISLAND | AURIX TC4x | CAN FD, direct ADAS channel | ASIL-D | EDGE |
| ECU-CH-CA | Collision Avoidance ECU | USER-18 | HPC-ADAS | ADAS SoC + safety island | DDS / SOME/IP, CAN FD | ASIL-D | SHARED |
| ECU-CH-HSA | Hill Start Assist ECU | USER-19 | EDGE-LOCAL | AURIX TC3x | CAN FD | ASIL-D | EDGE |
| ECU-CH-EPB | Electronic Parking Brake ECU | USER-20 | ZCU-RL | S32K3 | CAN FD, LIN | ASIL-D | ZCU (hardware-isolated ASIL-D partition, G2+G4) |
| ECU-CH-RWS | Rear-Wheel Steering Controller | WEB-B | EDGE-LOCAL | AURIX TC3x | CAN FD | ASIL-D | EDGE |
| ECU-CH-ARS | Active Roll Stabilization Controller | WEB-B | ZCU-RR | S32K3 | CAN FD | ASIL-B | ZCU |
| ECU-CH-TPMS | Tire Pressure Monitoring ECU | WEB-A16 | ZCU-RR | S32K3 + RF | LIN / RF 433 MHz | ASIL-B | ZCU |
| ECU-CH-VDC | Vehicle Dynamics Control ECU | WEB-A20 | SAFETY-ISLAND | AURIX TC4x | CAN FD, Ethernet | ASIL-D | EDGE |
| ECU-CH-SCM | Suspension Control Module (ride-height variant) | WEB-A6 | ZCU-RL | S32K3 | CAN FD / LIN | ASIL-B | ZCU |
| ECU-CH-EBCM | Brake Control Module / EBCM (ABS+ESC merge) | WEB-A4 | SAFETY-ISLAND | AURIX TC4x | CAN FD | ASIL-D | EDGE |
| ECU-CH-PED | Pedal Simulator / Pedal Feel ECU | DERIVED | SAFETY-ISLAND | AURIX TC3x | CAN FD, redundant pedal sensors | ASIL-D | EDGE |
| ECU-CH-BBW-RED | Brake-by-Wire Redundancy / Backup ECU | DERIVED | SAFETY-ISLAND | AURIX TC3x (independent supply) | CAN FD, direct battery feed | ASIL-D | EDGE |
| ECU-CH-CAMB | Active Camber / Toe Actuator ECU | DERIVED | ZCU-RR | S32K3 | CAN FD / LIN | ASIL-B | ZCU |
| ECU-CH-CDC | Continuous Damping Control ECU | DERIVED | ZCU-RL | S32K3 | LIN / CAN FD | ASIL-B | ZCU |
| ECU-CH-CRASH | Crash / Restraint Sensor Interface ECU | DERIVED | SAFETY-ISLAND | AURIX TC3x | PSI5, CAN FD | ASIL-D | EDGE |
| ECU-CH-PED-PROT | Pedestrian Protection / Active Hood & AVAS | WEB-B | ZCU-FL | S32K3 | CAN FD, pyro / acoustic driver | ASIL-D (pyro) | ZCU |

## 4. D3 — ADAS & Autonomous Driving (22 entries)

Detail: [domains/03-adas-autonomous-driving.md](./domains/03-adas-autonomous-driving.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-AD-RC | Radar & Camera ECU | USER-40 | HPC-ADAS | ADAS SoC + safety MCU | DDS, SOME/IP, CAN FD | ASIL-D | SHARED |
| ECU-AD-LKA | Lane-Keeping Assist ECU | USER-41 | HPC-ADAS | ADAS SoC partition | DDS, EPS gateway | ASIL-D | HPC |
| ECU-AD-ACC | Adaptive Cruise Control ECU | USER-42 | HPC-ADAS | ADAS SoC partition | DDS, SOME/IP | ASIL-D | HPC |
| ECU-AD-BSM | Blind Spot Monitoring ECU | USER-43 | HPC-ADAS | ADAS SoC + corner radar | DDS, CAN FD | ASIL-B | HPC |
| ECU-AD-PA | Parking Assist ECU | USER-44 | HPC-ADAS | ADAS SoC partition | DDS, USS gateway | ASIL-B/D | HPC |
| ECU-AD-DMS | Driver Monitoring System ECU | USER-45 | HPC-COCKPIT | Vision SoC / HPC partition | SOME/IP, DDS | ASIL-B | HPC |
| ECU-AD-LID | LiDAR ECU | USER-46 | HPC-ADAS | FPGA / ADAS SoC | 1000BASE-T1, PTP | ASIL-B | SHARED |
| ECU-AD-V2X | V2X Communication ECU | USER-47 | ZCU-FL | V2X SoC (C-V2X / PC5) | 100BASE-T1, SOME/IP | ASIL-B | ZCU |
| ECU-AD-SVC | Surround View Camera ECU | USER-48 | HPC-COCKPIT / HPC-ADAS | Vision SoC | GMSL/FPD-Link, SOME/IP | ASIL-B | HPC |
| ECU-AD-TSR | Traffic Sign Recognition ECU | USER-49 | HPC-ADAS | Vision SoC partition | DDS | ASIL-B | HPC |
| ECU-AD-CA | Collision Avoidance (redundant channel to ECU-CH-CA) | USER-18 | HPC-ADAS + SAFETY-ISLAND | Safety MCU | CAN FD, direct brake/EPS | ASIL-D | SHARED |
| ECU-AD-DC | Central ADAS Domain Controller | WEB-B | HPC-ADAS | High-end ADAS SoC | DDS, TSN, SOME/IP | ASIL-D | HPC |
| ECU-AD-FR | Front / Corner Radar ECU (multi-instance) | WEB-B | ZCU-FL / ZCU-FR | Radar MMIC + MCU | CAN FD / 100BASE-T1 | ASIL-B | SHARED |
| ECU-AD-NV | Night Vision ECU | WEB-B | HPC-ADAS | Thermal inference SoC | 1000BASE-T1, DDS | ASIL-B | HPC |
| ECU-AD-ADS | Automated Driving HPC (L3/L4 fail-operational) | DERIVED | HPC-ADAS | Dual ADAS SoC + safety island | DDS, TSN, SOME/IP | SIL-3 / ASIL-D | HPC |
| ECU-AD-SF | Sensor Fusion vECU | DERIVED | HPC-ADAS | ADAS SoC partition | DDS, gPTP | ASIL-D | HPC |
| ECU-AD-PLN | Motion Planning / Behaviour vECU | DERIVED | HPC-ADAS | ADAS SoC partition | DDS | ASIL-D | HPC |
| ECU-AD-CTRL | ADS Vehicle Control / Fail-Operational vECU | DERIVED | HPC-ADAS + SAFETY-ISLAND | Safety MCU | CAN FD, DDS | ASIL-D | SHARED |
| ECU-AD-CAM-F | Front Camera Module ECU | DERIVED | ZCU-FL | Vision SoC | GMSL2, 100BASE-T1 | ASIL-B | SHARED |
| ECU-AD-CAM-R | Rear / Side Camera ECU (multi-instance) | DERIVED | ZCU-RL / ZCU-RR | Vision SoC | GMSL2, 100BASE-T1 | ASIL-B | SHARED |
| ECU-AD-USS | Ultrasonic / Parking Sensor ECU | DERIVED | ZCU-FL/FR/RL/RR | Sensor MCU | LIN / CAN FD | ASIL-B | ZCU |
| ECU-AD-MAP | HD Map / Localisation vECU | DERIVED | HPC-ADAS | ADAS SoC + GNSS/IMU | SOME/IP, DDS | ASIL-B | HPC |

## 5. D4 — Body, Comfort & Lighting (29 entries)

Detail: [domains/04-body-comfort-lighting.md](./domains/04-body-comfort-lighting.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-BD-BCM | Body Control Module | USER-21 | ZCU-FL / ZCU-RL | S32K3 | CAN FD, LIN, AUTOSAR CP | ASIL-B | ZCU |
| ECU-BD-HVAC | HVAC Control ECU | USER-22 | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-PEPS | Smart Key & Immobilizer / PEPS | USER-23 | ZCU-FL | S32K3 + UWB/BLE | LIN, CAN FD, SecOC | ASIL-B | ZCU |
| ECU-BD-SEAT | Seat Control ECU (driver/passenger/rear) | USER-24 | ZCU-FL/FR/RL/RR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-SRF | Sunroof Control Unit | USER-25 | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-PTG | Power Tailgate ECU | USER-26 | ZCU-RR | S32K3 | LIN, CAN FD, anti-pinch | ASIL-B | ZCU |
| ECU-BD-SG | Smart Glass / Electrochromic ECU | USER-27 | ZCU-FL | S32K3 | LIN | QM | ZCU |
| ECU-BD-IL | Interior Lighting Control ECU | USER-28 | ZCU-FL/RL | S32K3 | LIN, CAN FD | QM | ZCU |
| ECU-BD-DOOR | Door Control ECU (aggregate entry) | USER-29 | ZCU-FL/FR/RL/RR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-WIPER | Wiper Control ECU | USER-30 | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-LCM | Lighting Control Module | WEB-A17 | ZCU-FL / ZCU-RR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-DCM-FL | Door Control Module — Front Left | WEB-B | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-DCM-FR | Door Control Module — Front Right | WEB-B | ZCU-FR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-DCM-RL | Door Control Module — Rear Left | WEB-B | ZCU-RL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-DCM-RR | Door Control Module — Rear Right | WEB-B | ZCU-RR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-SCM-D | Seat Control Module — Driver (memory/massage) | WEB-B | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-SCM-P | Seat Control Module — Passenger | WEB-B | ZCU-FR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-SCM-R | Seat Control Module — Rear | WEB-B | ZCU-RL / ZCU-RR | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-AMB | Ambient Lighting Controller | WEB-B | ZCU-FL | S32K3 | LIN | QM | ZCU |
| ECU-BD-HLD-L | Adaptive Matrix Headlight ECU — Left | WEB-B | ZCU-FL | S32K3 + LED matrix driver | CAN FD, LIN | ASIL-B | ZCU |
| ECU-BD-HLD-R | Adaptive Matrix Headlight ECU — Right | WEB-B | ZCU-FR | S32K3 + LED matrix driver | CAN FD, LIN | ASIL-B | ZCU |
| ECU-BD-CLIM-Z | Multi-Zone Climate Control ECU | WEB-B | ZCU-FL | S32K3 | LIN, CAN FD, SOME/IP | ASIL-B | ZCU |
| ECU-BD-RLS | Rain / Light Sensor ECU | DERIVED (existing `ecus/rain-light-sensor`) | ZCU-FL | S32K3 | LIN | ASIL-B | ZCU |
| ECU-BD-MIRROR | Mirror Fold / Dimming / Camera ECU | DERIVED | ZCU-FL / ZCU-FR | S32K3 | LIN, CAN FD | QM / ASIL-B | ZCU |
| ECU-BD-HORN | Horn & Alert Actuator ECU | DERIVED | ZCU-FL | S32K3 | LIN, PWM | ASIL-B | ZCU |
| ECU-BD-AQ | Air Quality / Fragrance / Ioniser ECU | DERIVED | ZCU-FL | S32K3 | LIN, SOME/IP | QM | ZCU |
| ECU-BD-COL | Steering Column / Wheel Controls ECU | DERIVED | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-BD-KICK | Kick Sensor / Power Trunk Access ECU | DERIVED | ZCU-RR | S32K3 | LIN | QM | ZCU |
| ECU-BD-SUNSH | Power Sunshade / Panoramic Roof ECU | DERIVED | ZCU-FL | S32K3 | LIN | QM | ZCU |

*D4 derived count: 29 entries (incl. multi-instance variants).*

## 6. D5 — Infotainment, Connectivity & HMI (18 entries)

Detail: [domains/05-infotainment-connectivity-hmi.md](./domains/05-infotainment-connectivity-hmi.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-IF-ICU | Infotainment Control Unit / IVI Head Unit | USER-31 | HPC-COCKPIT | Cockpit SoC + hypervisor | SOME/IP, Android/QNX, TLS | ASIL-B (warning display) | HPC |
| ECU-IF-TEL | Telematics Control Unit | USER-32 | ZCU-FL / HPC-CENTRAL | 5G/LTE modem SoC | SOME/IP, TLS 1.3, DoIP | ASIL-B | SHARED |
| ECU-IF-NAV | Navigation ECU / vECU | USER-33 | HPC-COCKPIT | Cockpit SoC partition | SOME/IP, GNSS | QM / ASIL-B | HPC |
| ECU-IF-AUD | Audio System ECU | USER-34 | HPC-COCKPIT | Audio DSP / SoC | SOME/IP, A2B / MOST legacy | QM | HPC |
| ECU-IF-HUD | Head-Up Display ECU | USER-35 | HPC-COCKPIT | Graphics SoC | SOME/IP, GMSL | ASIL-B (AR overlay) | HPC |
| ECU-IF-IC | Digital Instrument Cluster ECU | USER-36 | HPC-COCKPIT | Cockpit SoC + safety island | SOME/IP, CAN FD | ASIL-B (tell-tales) | HPC |
| ECU-IF-GEST | Gesture Control ECU | USER-37 | HPC-COCKPIT | Vision SoC partition | SOME/IP, DDS | QM | HPC |
| ECU-IF-VR | Voice Recognition ECU | USER-38 | HPC-COCKPIT | NPU / cockpit SoC | SOME/IP, cloud TLS | QM | HPC |
| ECU-IF-RSE | Rear Seat Entertainment ECU | USER-39 | HPC-COCKPIT | Cockpit SoC partition | SOME/IP, HDMI/Wi-Fi | QM | HPC |
| ECU-IF-AMP | Premium Audio Amplifier / DSP ECU | WEB-B | ZCU-RR | Audio DSP | A2B, CAN FD | QM | ZCU |
| ECU-IF-CDC | Cockpit / Cluster Domain Controller | DERIVED (existing `ecus/cockpit-domain-controller`) | HPC-COCKPIT | Cockpit SoC | SOME/IP, AUTOSAR AP | ASIL-B | HPC |
| ECU-IF-ANC | Active Noise Cancellation vECU | DERIVED | HPC-COCKPIT | Audio DSP | A2B, CAN FD | QM | HPC |
| ECU-IF-DKEY | Smartphone / Digital Key vECU | DERIVED | ZCU-FL | Secure element + UWB/BLE | SecOC, SOME/IP | ASIL-B | ZCU |
| ECU-IF-ECL | eCall / Emergency Services Module | DERIVED | ZCU-FL | Modem + GNSS | TLS, UDS, SOME/IP | ASIL-B | ZCU |
| ECU-IF-WIFI | Wi-Fi / BT / UWB Connectivity Module | DERIVED | ZCU-FL | Combo wireless SoC | SOME/IP, TLS | QM | ZCU |
| ECU-IF-DISP | Display / Graphics Compositor vECU | DERIVED | HPC-COCKPIT | GPU partition / hypervisor | Wayland/QNX, SOME/IP | ASIL-B | HPC |
| ECU-IF-MIC | Cabin Mic Array / Voice Front-End ECU | DERIVED | ZCU-FL | Audio MCU | A2B / LIN | QM | ZCU |
| ECU-IF-MFM | Media & Flow Manager vECU | DERIVED | HPC-COCKPIT | Cockpit SoC partition | SOME/IP, DDS | QM | HPC |

## 7. D6 — Energy, Charging & Thermal (16 entries)

Detail: [domains/06-energy-charging-thermal.md](./domains/06-energy-charging-thermal.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-EN-OBC | Onboard Charger ECU | USER-50 | EDGE-LOCAL | MCU + SiC power stage | CAN FD, ISO 15118 | ASIL-D (HV safety) | EDGE |
| ECU-EN-DCDC | DC-DC Converter ECU | USER-51 | EDGE-LOCAL | MCU + power stage | CAN FD | ASIL-D | EDGE |
| ECU-EN-REGEN | Regenerative Braking ECU | USER-52 | EDGE-LOCAL / VCU | AURIX TC3x | CAN FD, E2E | ASIL-D | EDGE |
| ECU-EN-WPT | Wireless Charging ECU | USER-53 | EDGE-LOCAL | MCU + resonant inverter | CAN FD, ISO 15118 | ASIL-B/D | EDGE |
| ECU-EN-SOLAR | Solar Panel Management ECU | USER-54 | ZCU-FL | MPPT MCU | LIN / CAN FD | QM | ZCU |
| ECU-EN-CCM | Charging Control Module / Charge Port | WEB-A19 | ZCU-RR | S32K3 | CAN FD, ISO 15118, SecOC | ASIL-D | ZCU |
| ECU-EN-HEAT | Heat Pump / Refrigerant Compressor ECU | DERIVED | ZCU-FR | S32K3 + inverter | CAN FD, LIN | ASIL-B | ZCU |
| ECU-EN-BTHERM | Battery Thermal Loop ECU | DERIVED | EDGE-LOCAL | S32K3 | CAN FD | ASIL-D | EDGE |
| ECU-EN-CTHERM | Cabin Thermal / PTC Heater ECU | DERIVED | ZCU-FL | S32K3 | LIN, CAN FD | ASIL-B | ZCU |
| ECU-EN-PWR | Power Mode / Quiescent Current Manager vECU | DERIVED | HPC-CENTRAL | S32G / HPC partition | SOME/IP, CAN FD | ASIL-B | SHARED |
| ECU-EN-V2L | V2L / V2G Bidirectional Power ECU | DERIVED | EDGE-LOCAL | MCU + bidirectional inverter | CAN FD, ISO 15118-20 | ASIL-D | EDGE |
| ECU-EN-IBS | 12V Battery / Intelligent Battery Sensor ECU | DERIVED | ZCU-RR | Sensor MCU | LIN, CAN FD | ASIL-B | ZCU |
| ECU-EN-EFUSE | Power Distribution / eFuse Controller | DERIVED | ZCU-FL/FR/RL/RR | S32K3 + smart power switches | CAN FD, local SPI | ASIL-B | ZCU |
| ECU-EN-COOLP | Coolant Pump / Valve Actuator ECU | DERIVED | ZCU-FR / ZCU-RR | S32K3 | LIN / PWM | ASIL-B | ZCU |
| ECU-EN-ISO15118 | EVCC / ISO 15118 Comms vECU (in-vehicle) | DERIVED | HPC-CENTRAL | HPC partition | TLS 1.2 (-2) / TLS 1.3 (-20), SOME/IP | ASIL-B | HPC |
| ECU-EN-TSUP | Thermal Supervisor / Loop Arbitration vECU | DERIVED | HPC-CENTRAL | HPC partition | SOME/IP, CAN FD | ASIL-B | HPC |

## 8. D7 — Zonal Gateways, Central HPC & Networking (14 entries)

Detail: [domains/07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ZCU-FL | Front-Left Zonal Controller / Gateway | DERIVED (SDV core) | ZCU-FL | S32G / S32Z + AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN | ASIL-D | ZCU |
| ZCU-FR | Front-Right Zonal Controller / Gateway | DERIVED (SDV core) | ZCU-FR | S32G / S32Z + AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN | ASIL-D | ZCU |
| ZCU-RL | Rear-Left Zonal Controller / Gateway | DERIVED (SDV core) | ZCU-RL | S32G / S32Z + AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN | ASIL-D | ZCU |
| ZCU-RR | Rear-Right Zonal Controller / Gateway | DERIVED (SDV core) | ZCU-RR | S32G / S32Z + AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN | ASIL-D | ZCU |
| HPC-CENTRAL | Central Vehicle / Orchestration HPC (middle) | DERIVED (SDV core) | HPC-CENTRAL | Dual high-perf SoC + safety MCU | AUTOSAR AP, SOME/IP, TSN | ASIL-D (supervisor) | HPC |
| HPC-ADAS | ADAS / Automated Driving HPC (upper) | DERIVED (SDV core) | HPC-ADAS | Dual ADAS SoC + safety island | DDS, AUTOSAR AP, TSN | ASIL-D / SIL | HPC |
| HPC-COCKPIT | Cockpit / Infotainment HPC (upper) | DERIVED (SDV core) | HPC-COCKPIT | Cockpit SoC + hypervisor | SOME/IP, AUTOSAR AP, QNX/Linux | ASIL-B | HPC |
| ECU-NW-CGW | Central Gateway ECU | USER-55 | HPC-CENTRAL | S32G3 | CAN FD, LIN, Ethernet, DoIP | ASIL-D | SHARED |
| ECU-NW-FW | Firewall & Security ECU | USER-56 | HPC-CENTRAL | S32G3 + HSM | MACsec, IPsec, SecOC, IDS | ASIL-B / SEC | HPC |
| ECU-NW-SW | Ethernet / TSN Switch ECU | DERIVED | HPC-CENTRAL | TSN switch silicon | 802.1Qbv/Qci/CB, gPTP | ASIL-B | HPC |
| ECU-NW-BGW | Backbone / Service Gateway vECU | DERIVED | HPC-CENTRAL | HPC partition | SOME/IP-SD, DDS bridge | ASIL-B | HPC |
| ECU-NW-TSYNC | Time Sync / gPTP Grandmaster vECU | DERIVED | HPC-CENTRAL | HPC partition + GNSS | IEEE 802.1AS, CAN time sync | ASIL-D (fusion timebase) | HPC |
| ECU-NW-DIAG | Diagnostics / DoIP Router ECU | DERIVED | HPC-CENTRAL | S32G3 | DoIP ISO 13400, UDS | ASIL-B | HPC |
| ECU-ZC-REF | Zone Controller (baseline package `ecus/zone-controller`) | DERIVED (existing) | ZCU-FL | S32G / S32K3 | CAN FD, LIN, Ethernet | ASIL-B | ZCU |

## 9. D8 — Safety, Cybersecurity, OTA, Diagnostics & Health (12 entries)

Detail: [domains/08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md)

| ID | Canonical name | Input | Host | SoC class | Stack | Safety | Placement |
|---|---|---|---|---|---|---|---|
| ECU-SY-OTA | OTA Update ECU / Campaign Orchestrator | USER-57 | HPC-CENTRAL | HPC partition + HSM | UCM, A/B, TLS 1.3, DoIP | ASIL-B / SEC | HPC |
| ECU-SY-VHM | Vehicle Health Monitoring ECU | USER-58 | HPC-CENTRAL | HPC partition | SOME/IP, DDS, cloud TLS | QM / ASIL-B | HPC |
| ECU-SY-SEC | Security / TARA & Intrusion Detection ECU | DERIVED | HPC-CENTRAL | S32G3 + HSM | IDS/IPS, SecOC, MACsec | SEC | HPC |
| ECU-SY-HSM | Hardware Security Module / Key Management ECU | DERIVED | HPC-CENTRAL + ZCU-* | HSM / Secure Element | PKCS#11-like, Secure Boot | SEC | SHARED |
| ECU-SY-SAFE | Safety Supervisor / Watchdog & Fail-Safe ECU | DERIVED | SAFETY-ISLAND | AURIX TC4x | CAN FD, direct safe-state I/O | ASIL-D | EDGE |
| ECU-SY-DCM | Diagnostics Communication Manager vECU | DERIVED | HPC-CENTRAL + ZCU-* | AUTOSAR CP/AP | UDS ISO 14229, DoIP | ASIL-B | SHARED |
| ECU-SY-DEM | Diagnostic Event Manager vECU | DERIVED | ZCU-* / HPC-* | AUTOSAR CP/AP | Dem / DTC / DFC | ASIL-B | SHARED |
| ECU-SY-EDR | Vehicle Data Recorder / Event Data Recorder | DERIVED | SAFETY-ISLAND | AURIX + tamper-proof flash | CAN FD, secured storage | ASIL-D / SEC | EDGE |
| ECU-SY-SOC | Security Operations Centre Interface vECU | DERIVED | HPC-CENTRAL | HPC partition | TLS, SIEM upload, IDS | SEC | HPC |
| ECU-SY-PKI | Certificate / PKI Provisioning vECU | DERIVED | HPC-CENTRAL | HSM-backed | X.509, UN R155/R156 | SEC | HPC |
| ECU-SY-BOOT | Firmware / Bootloader Orchestrator vECU | DERIVED | HPC-* + ZCU-* | Secure bootloader | Signed A/B, rollback | ASIL-B / SEC | SHARED |
| ECU-SY-UCM | Update & Configuration Manager (AUTOSAR AP UCM) | DERIVED | HPC-CENTRAL | AUTOSAR AP | UCM, manifest, signed packages | ASIL-B / SEC | HPC |

---

## 10. Summary census

| Domain | Entries | Detail page |
|---|---:|---|
| D1 Powertrain & Propulsion | 20 | [01-powertrain-propulsion.md](./domains/01-powertrain-propulsion.md) |
| D2 Chassis, Braking & Dynamics | 22 | [02-chassis-braking-dynamics.md](./domains/02-chassis-braking-dynamics.md) |
| D3 ADAS & Autonomous Driving | 22 | [03-adas-autonomous-driving.md](./domains/03-adas-autonomous-driving.md) |
| D4 Body, Comfort & Lighting | 29 | [04-body-comfort-lighting.md](./domains/04-body-comfort-lighting.md) |
| D5 Infotainment, Connectivity & HMI | 18 | [05-infotainment-connectivity-hmi.md](./domains/05-infotainment-connectivity-hmi.md) |
| D6 Energy, Charging & Thermal | 16 | [06-energy-charging-thermal.md](./domains/06-energy-charging-thermal.md) |
| D7 Zonal Gateways, HPC & Networking | 14 | [07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) |
| D8 Safety, Cyber, OTA, Diagnostics | 12 | [08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) |
| **Total canonical entries** | **153** | ~2.64× the 58-item user baseline |

**Reality cross-check:** Counts are an engineering superset for ICE / HEV / BEV / SDV architectures; a single production vehicle implements a subset according to variant `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` ([book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md)). Every SoC class, ASIL and timing figure is *(illustrative)* pending OEM HARA/TARA and timing analysis.
