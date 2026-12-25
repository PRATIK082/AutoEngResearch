---
id: DE_DOMAIN_PROFILES
title: "Vehicle Domain Engineering Profiles"
type: reference
summary: "Domain-by-domain profiles of functions, controllers, scenarios and integration boundaries."
layer: system-engineering
tags: [domain/adas, domain/chassis, domain/powertrain, domain/body-comfort, domain/infotainment, architecture/sdv]
platform: [AUTOSAR Classic, AUTOSAR Adaptive, Automotive Linux]
status: draft
confidence: engineering-reference
related: [DOMAIN_MAP, G2_vehicle_domains, G5_domain_deep_dive]
last_reviewed: "2026-12-22"
---

# Vehicle Domain Engineering Profiles

A domain label does not determine ECU count, platform, ASIL, bus or software architecture. Treat each profile as a starting point for a vehicle-specific feature record.

## 1. Body electronics, comfort and access
**Mission:** manage convenience, access, illumination, closures, occupant comfort and distributed electrical loads.

**Subsystems:** BCM, door modules, window lifters, mirrors, seat controls, roof/tailgate, wiper/washer, passive entry, immobiliser interfaces and smart actuators.

**Software:** switch interpretation, mode/state management, arbitration, motor/relay/LED control, debounce, position estimation, load monitoring, network management, sleep/wake, variants and diagnostics.

**Scenarios:** welcome, unlock/lock, door ajar, child lock, express window, obstruction, mirror fold at lock, reverse dip, seat memory, massage timeout, low battery, thermal derating, wake source and sleep-current measurement.

**Concerns:** BCM feature creep, local vs central control, LIN subnets, shared power, trim coding, wake-up storms and actuator service. See [Body engineering](body/README.md).

## 2. Chassis and vehicle dynamics
**Mission:** control motion, directional stability, braking, steering and ride/handling.

**Subsystems:** EPS, steer-by-wire, ESC/ABS, brake-by-wire, suspension/damping, ride height, torque vectoring and vehicle-motion coordination.

**Controllers:** steering/brake ECUs, ESC/VDC, suspension ECU, motion coordinator and actuator electronics.

**Software:** sensor plausibility, state estimation, control loops, actuator commands, redundancy monitoring, torque/deceleration coordination, fault reaction and calibration.

**Scenarios:** startup self-test, split friction, wheel-speed fault, steering sensor disagreement, actuator degradation, thermal limits, network timeout, degraded mode, AEB interaction and regenerative-brake blending.

**Concerns:** deterministic timing, redundancy, common-cause failures, plausibility, calibration and HIL plant fidelity. Fail-safe vs fail-operational is decided by the vehicle safety concept.

## 3. Powertrain — ICE, hybrid and transmission
**Mission:** deliver requested propulsion torque while controlling engine/motor operation, driveline, efficiency, emissions and protection.

**Subsystems:** engine management, fuel/air/ignition, aftertreatment, transmission, clutch, shift-by-wire, hybrid supervisory control and torque coordination.

**Controllers:** ECM/EMS, TCM, hybrid controller, aftertreatment and local actuators.

**Software:** torque arbitration, engine control, shift scheduling, clutch pressure/position, torque handover, limp-home, calibration and OBD monitoring.

**Scenarios:** cold/hot start, stall, gear selection, shift under load, torque interruption, hill start, towing, sensor disagreement, emissions fault, limp-home and calibration update/recovery.

**Concerns:** ownership of driver/ADAS/stability torque requests; TCM/ECM coordination; shift quality; calibration provenance; OBD monitor conditions and variant/homologation control. Torque must be an explicit contract: request, limit, actual/estimated value, validity, source, arbitration and acknowledgement.

## 4. Electrification, battery, charging and HV
**Mission:** manage electrical energy, traction torque, charge/discharge limits and high-voltage system safety.

**Subsystems:** traction motor/inverter, BMS, cell monitors, contactors, pre-charge, HVIL, isolation monitoring, OBC, DC/DC, charge inlet and thermal loops.

**Controllers:** inverter MCU, BMS master/cell monitors, VCU, OBC, DC/DC, HV junction and thermal controller.

**Software:** torque/current control, SOC/SOH estimation, cell monitoring, balancing, contactor sequencing, charge state machine, power limits and thermal protection.

**Scenarios:** key-on/pre-charge, contactor weld, HVIL open, plug insertion/removal, charge negotiation, cell limit, sensor plausibility, isolation fault, cold/hot battery, regenerative limit and emergency shutdown.

**Concerns:** HV/LV boundaries, measurement accuracy, estimation drift, contactor failure, thermal propagation, charge interoperability and secure update.

## 5. ADAS and automated driving
**Mission:** assist or automate selected driving tasks within defined operational and environmental limits.

**Subsystems:** camera/radar/lidar/ultrasonic, perception, tracking, localisation, fusion, planning, control, DMS, parking and safety supervision.

**Controllers:** sensor modules, ADAS domain controller, HPC, safety monitor and gateway.

**Software:** sensor diagnostics/calibration, timestamping, inference, object fusion, ODD monitoring, planning, actuator requests, driver warnings and event recording.

**Scenarios:** rain/fog/glare, occlusion, cut-in, roadworks, sensor contamination, calibration drift, map mismatch, GNSS loss, compute overload, stale data, ODD exit, takeover, actuator unavailable and model update.

**Concerns:** scenario coverage/data provenance, latency, time sync, model traceability, SOTIF and functional-safety interaction, monitor independence and cybersecurity. Confidence, object state and ODD status are distinct interface semantics.

## 6. Cockpit, cluster and infotainment
**Mission:** present vehicle information and provide human interaction, media, navigation, voice and connected applications.

**Subsystems:** cluster, HUD, centre display, IVI, audio, navigation, voice, phone projection, rear-seat entertainment and haptics.

**Controllers:** cluster ECU, head unit, cockpit controller, display controller, amplifier and HPC.

**Software:** HMI rendering, media pipeline, display composition, audio routing, app lifecycle, diagnostics, user profiles and connectivity.

**Scenarios:** cold/warm boot, display restart, degraded GPU, audio focus, reverse camera, ADAS/powertrain warning, stale vehicle data, low voltage, network loss, app crash and update recovery.

**Concerns:** separation of infotainment and safety-related information, display integrity, deadlines, startup time, privacy, mixed-criticality isolation and update cadence. Safety telltales are not ordinary app graphics.

## 7. Middleware, gateway and platform
**Mission:** provide execution, communication, diagnostics, time, update and integration services across heterogeneous ECUs.

**Subsystems:** AUTOSAR Classic BSW/RTE, Adaptive services, OS/RTOS, hypervisor, Automotive Linux, SOME/IP, DDS where selected, CAN/LIN/Ethernet, network management and time sync.

**Scenarios:** startup dependency failure, network loss, service unavailable, mixed-version clients, time-source failover, overload, gateway restart, diagnostic session, partition restart, interrupted update and rollback.

**Concerns:** signal-to-service mapping, interface semantics, timing, API compatibility, shared-resource interference, resource budgets and end-to-end observability. See G5-001 to G5-004.

## 8. E/E architecture, zonal and HPC
**Mission:** host and connect vehicle software while managing power, data, compute, timing, isolation and lifecycle.

**Subsystems:** central gateway, domain controllers, zones, HPC, power distribution, network topology, time service and deployment.

**Scenarios:** power sequencing, zone unavailable, HPC restart, degraded Ethernet, partial update, partition fault, resource exhaustion, time-sync loss, sleep/wake and rollback.

**Concerns:** physical-zone vs logical-domain ownership, central failure blast radius, FFI, wiring vs network complexity, thermal headroom, serviceability and migration. See G5-025 to G5-032.

## 9. Thermal and climate
**Mission:** manage occupant comfort and component temperature within energy and safety constraints.

**Subsystems:** HVAC, compressor, heat pump, refrigerant/coolant loops, pumps, valves, fans, battery/motor/inverter cooling and defrost.

**Scenarios:** hot/cold soak, rapid defrost, cabin preconditioning, charge preconditioning, low energy, compressor unavailable, coolant fault, sensor disagreement and thermal derating.

**Concerns:** coupled loops, energy budget, actuator arbitration, sensor placement, model fidelity and overheating response.

## 10. Connectivity, telematics, fleet and OTA
**Mission:** connect the vehicle to mobile devices, infrastructure, backend services and fleet operations.

**Subsystems:** TCU, cellular/GNSS, Wi-Fi/Bluetooth, V2X, eCall, remote access, telemetry, identity, OTA campaign and inventory.

**Scenarios:** credential expiry, roaming/network loss, remote-command replay, parked wake, update eligibility, interrupted download/install, battery constraint, incompatibility, rollback and campaign pause.

**Concerns:** external trust boundary, privacy/consent, identity/key management, backend/vehicle versions, campaign observability and recovery.

## 11. Diagnostics, manufacturing, service and cybersecurity
**Mission:** make faults observable, serviceable and securely maintainable through the lifecycle.

**Subsystems:** DTC/event handling, UDS, DoIP, gateway, ECU identification, programming, end-of-line, secure boot, access control and software inventory.

**Scenarios:** intermittent fault, brownout during programming, invalid request, security lockout, incompatible dataset, ECU replacement, coding, EOL test and field recovery.

**Concerns:** diagnostic ownership, DTC semantics, session timing, access policy, service documentation and secure traceability.

## 12. Passive safety and occupant protection
**Mission:** detect crash/occupant conditions and control restraint functions according to the vehicle-specific safety concept.

**Subsystems:** airbag control, crash sensors, satellite sensing, pretensioners and occupant classification.

**Scenarios:** startup self-test, sensor-line fault, supply interruption, crash event, post-crash diagnosis, occupant variant, replacement and EOL validation.

**Concerns:** dedicated safety requirements, sensor diversity, deployment timing, high-integrity power and traceability.

## 13. Commercial, off-highway and special vehicles
**Mission:** control work functions and equipment interfaces beyond passenger-car propulsion and body systems.

**Subsystems:** PTO, hydraulic control, implement/body equipment, trailer interfaces, auxiliary power and fleet safety.

**Scenarios:** implement attach/detach, PTO enable, overload, trailer disconnect, operator presence, emergency stop, maintenance and degraded operation.

**Concerns:** supplier boundaries, configuration complexity, harsh environment, functional safety, J1939 or other selected networks and diagnostics.

---
See [Domain catalogue](DOMAIN_CATALOGUE.md) · [Cross-domain scenarios](CROSS_DOMAIN_SCENARIOS.md)
