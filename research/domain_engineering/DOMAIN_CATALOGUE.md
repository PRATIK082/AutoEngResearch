---
id: DE_DOMAIN_CATALOGUE
title: "Automotive Software Domain and Feature Catalogue"
type: reference
summary: "Taxonomy of vehicle domains, subdomains, feature families, typical controllers and cross-domain dependencies."
layer: system-engineering
tags: [domain/body-comfort, domain/chassis, domain/powertrain, domain/adas, domain/infotainment, architecture/zonal]
platform: []
status: draft
confidence: engineering-reference
related: [DOMAIN_MAP, G2_vehicle_domains, G5_domain_deep_dive]
last_reviewed: "2026-12-22"
---

# Automotive Software Domain and Feature Catalogue

## 1. Terms
A **domain** groups related vehicle capabilities; a **subdomain** groups systems with related physics and ownership; a **feature** is a customer-visible or vehicle-level capability; a **function** is a logical behaviour implementing part of a feature. ECU allocation is separate from this logical taxonomy.

## 2. Vehicle domain catalogue

| Domain | Subdomains / systems | Example features | Typical compute/controller patterns | Interfaces |
|---|---|---|---|---|
| Body electronics | BCM, front/rear body, door, roof, lighting, wiper, access, power distribution | Welcome lighting, central locking, one-touch window, mirror fold, tailgate | BCM, door ECU, roof ECU, lighting ECU, zonal I/O, smart actuator | LIN, CAN/CAN FD, discrete I/O, PWM, Ethernet gateway |
| Chassis and dynamics | Steering, braking, ESC, suspension, wheel control, vehicle motion | EPS assist, steer-by-wire, brake blending, ESC, active damping | Dedicated safety MCU ECUs, redundant controllers, chassis domain controller | CAN FD, legacy FlexRay, Automotive Ethernet, sensor/actuator links |
| Powertrain — ICE/hybrid | Engine management, fuel, air path, ignition, emissions, torque coordination | Start/stop, torque request, engine protection, emissions control | EMS/ECM, TCM, hybrid controller, aftertreatment ECU | CAN/CAN FD, sensor buses, actuator drivers, calibration interfaces |
| Transmission and driveline | Automatic/manual/DCT/CVT, clutch, shift-by-wire, axle and differential | Gear selection, shift scheduling, clutch control, torque handover | TCU/TCM, transmission mechatronics, driveline controller | CAN/CAN FD, local sensor/solenoid I/O |
| Electrification | Traction motor, inverter, BMS, OBC, DC/DC, HV distribution, charging | Torque control, cell balancing, charge scheduling, isolation monitoring | Inverter MCU, BMS master/slaves, VCU, OBC, DC/DC, HV junction controller | CAN/CAN FD, Ethernet, isolated measurement links, charge interfaces |
| ADAS and ADS | Camera, radar, lidar, ultrasonic, perception, fusion, localisation, planning, control, DMS | AEB, ACC, lane support, parking, blind-spot warning, traffic-sign recognition | Sensor ECUs, ADAS domain controller, central compute, safety monitor | Automotive Ethernet, CAN FD, sensor SerDes, time sync, actuator buses |
| Passive safety | Airbag/RCM, crash sensing, occupant classification, restraints | Restraint deployment, belt pretensioner control, occupant state | Dedicated safety controller and distributed sensing/actuation | Dedicated sensor links, CAN/CAN FD, discrete safety signals |
| Cockpit / cluster | Cluster, HUD, telltales, driver information, cockpit HMI | Speed display, warning telltales, turn indicators, ADAS status | Cluster ECU, cockpit controller, central compute | Ethernet, CAN/CAN FD, display and audio interfaces |
| Infotainment / audio | Head unit, media, navigation, voice, phone projection, amplifier, rear-seat entertainment | Media, navigation, voice assistant, connected services | IVI head unit, audio DSP/amplifier, cockpit HPC | Ethernet, USB, Wi-Fi/Bluetooth, audio buses, SOME/IP or vendor services |
| Thermal / climate | HVAC, compressor, heat pump, coolant loops, battery/motor cooling | Auto climate, defrost, preconditioning, thermal protection | HVAC ECU, thermal controller, BMS/VCU coordination, smart actuators | LIN, CAN/CAN FD, Ethernet, temperature/pressure sensors |
| Connectivity / telematics | TCU, GNSS, cellular, Wi-Fi, Bluetooth, V2X, eCall, remote services | Remote lock, vehicle status, emergency call, V2X | TCU, gateway, central compute | Cellular, GNSS, Ethernet, CAN/CAN FD, secure services |
| E/E architecture / compute | Gateway, domain controller, zonal controller, HPC, power management, network management | Central diagnostics, service orchestration, compute lifecycle, wake/sleep | Gateway ECU, zone controllers, HPC, safety islands, PMICs | CAN, LIN, Ethernet/TSN, time sync, power-state and wake lines |
| Middleware / platform | AUTOSAR CP/AP, OS, hypervisor, middleware, communication stacks | SWC scheduling, service discovery, signal-to-service mapping, supervision | MCU BSW platform, Adaptive platform, POSIX/Linux, hypervisor | RTE, COM, SOME/IP, DDS where selected, DoIP, UDS, IPC |
| Diagnostics / security / lifecycle | DTC, event management, UDS, DoIP, secure boot, keys, OTA, software inventory | Read DTC, routine control, reprogramming, secure update, rollback | ECU diagnostics, central gateway, backend campaign services | UDS, DoIP, Ethernet, CAN, SecOC where applicable |
| Fleet / cloud / data | Backend, digital twin, telemetry, fleet operations, analytics, OTA | Predictive maintenance, fleet campaign, remote configuration | Cloud, TCU/gateway, HPC | Cellular, HTTPS/MQTT or OEM protocol, authenticated APIs |
| Commercial / off-highway | PTO, hydraulics, implements, trailer, auxiliary power | Implement control, PTO interlock, trailer stability | VCU, body controller, implement ECU, gateway | CAN/J1939, CANopen where applicable, Ethernet, discrete I/O |

Controller types are representative, not prescriptive. A function may live in a dedicated ECU, shared controller, zonal node, smart actuator or HPC.

## 3. Body feature families

| Family | Example features |
|---|---|
| Exterior lighting | Low/high beam, DRL, position/parking, turn, hazard, stop, reverse, rear/front fog, cornering, adaptive/matrix, welcome/goodbye |
| Interior lighting | Dome, map/reading, footwell, vanity, glovebox, luggage, ambient, dimming/fade |
| Doors and access | Central locking, keyless/passive entry, handles, child lock, deadlock, alarm interface, soft-close |
| Windows and roof | One-touch up/down, anti-pinch, express, rain close, sunroof, panoramic roof, shade |
| Mirrors | Power adjust, fold/unfold, heat, reverse dip, memory, auto-dimming coordination, indicator |
| Seats and comfort | Position, memory, lumbar, heat, ventilation, massage, easy-entry/exit |
| Wiper and wash | Front/rear wipe, intermittent, rain-sensor auto, washer, headlamp washer |
| Access and closure | Tailgate/liftgate, trunk, sliding door, powered frunk, hands-free access |
| Convenience / security | Horn, theft deterrence, immobiliser interface, welcome sequence, wake/sleep |
| Body power / sensing | Load switching, current/temperature monitoring, low-voltage protection, switch panels, rain/light sensor |

## 4. Cross-domain dependencies

| Feature | Participating domains | Interface concern |
|---|---|---|
| AEB | ADAS, braking, powertrain, chassis, cluster | Brake request, torque reduction, timing, feedback and degraded mode |
| Regenerative braking | EV/powertrain, braking, BMS, vehicle motion | Deceleration blending, battery limit and friction-brake fallback |
| Adaptive headlights | Body lighting, ADAS camera, chassis | Sensor status, speed/yaw inputs and permitted beam modes |
| Remote climate start | Connectivity, body, thermal, powertrain/EV, security | Authentication, energy availability, wake strategy |
| Driver warning | Cluster, source domain, gateway, safety architecture | Authority, priority, freshness and telltale integrity |
| OTA update | Cloud, TCU/gateway, bootloaders, power management | Compatibility, prerequisites, atomicity and rollback |

## 5. Taxonomy rules
- Keep domain, feature, function, ECU, software component and network as separate entities.
- Do not infer ECU ownership from a feature name.
- Model smart actuator electronics separately when they have local control, diagnostics or update identity.
- Record both logical interfaces and physical transport.
- Prefer links to canonical G2/G5 problem records over copied descriptions.

---
See [Domain handbook](README.md) · [ECU architecture](ECU_ARCHITECTURE.md) · [Body engineering](body/README.md)
