---
id: DE_BODY_INDEX
title: "Body Electronics, Comfort and Access Engineering"
type: index
summary: "Feature map for Body electronics including lighting, closures, windows, mirrors, seats, wipers, roof and body power."
layer: system-engineering
tags: [domain/body-comfort, autosar/classic, architecture/zonal]
platform: [AUTOSAR Classic]
status: draft
confidence: engineering-reference
related: [G2_vehicle_domains, G5_domain_deep_dive, G9_domain_views]
last_reviewed: "2026-12-22"
---

# Body Electronics, Comfort and Access Engineering

## 1. Domain mission
Body electronics manages convenience, access, illumination, closures, occupant comfort and distributed electrical loads. Software coordinates switches, sensors, actuators, power states, network communication, variants and diagnostics.

The Body domain may be implemented across a BCM, door modules, seat/roof/tailgate controllers, smart lamps and zonal I/O nodes. BCM is a functional label, not a guarantee that one ECU owns every function.

## 2. Body function tree
- **Lighting:** headlamps, DRL, position/parking, turn, hazard, stop, reverse, fog, cornering, adaptive/matrix, welcome/goodbye; dome, map, footwell, vanity, luggage and ambient lighting.
- **Access/security:** central locking, passive entry, remote access, handles, child lock, immobiliser interface, alarm/theft deterrence and authorised-start interaction.
- **Doors/closures:** latch/lock, soft-close, sliding door, powered tailgate/liftgate, trunk/frunk and closure status.
- **Windows/roof:** power window, one-touch, anti-pinch, sunroof, panoramic roof, sunshade and rain-close integration.
- **Mirrors:** adjust, fold, unfold, heat, reverse dip, memory, auto-dimming coordination and indicator.
- **Seats/comfort:** position, easy-entry/exit, memory, lumbar, heat, ventilation, massage and occupant/seat-belt interfaces.
- **Wiper/washer:** front/rear, intermittent, rain-sensor automatic mode, washer pump and headlamp washer.
- **Convenience/power:** horn, switch panels, load control, wake/sleep, power budget, rain/light sensing and low-voltage protection.

## 3. Typical controller decomposition

| Controller | Possible responsibilities | Engineering concerns |
|---|---|---|
| BCM | Feature arbitration, vehicle states, central locking, lighting requests, wake/sleep, diagnostics, variants | Feature creep, I/O count, sleep current, load protection, central failure impact |
| Front/rear zonal controller | Local I/O and power distribution for physical zone | Routing, local failure behaviour, physical/logical mapping, mixed loads |
| Door ECU | Window motor, mirror, door switch, lock actuator and diagnostics | Anti-pinch, stall, child lock, water ingress, door harness |
| Seat ECU | Position motors, memory, lumbar, heat/ventilation/massage | Motion limits, obstruction, thermal protection, occupancy, calibration |
| Lighting controller / smart lamp | LED strings, beam control, current/temperature and diagnostics | Thermal limits, load faults, variants, regulatory modes |
| Roof/tailgate ECU | Roof motors, shade or powered closure, position sensing | Anti-trap, obstruction, latch confirmation and recovery |

A feature may be split across several controllers. Use [ECU architecture](../ECU_ARCHITECTURE.md) to record allocation.

## 4. Body feature-to-software map

| Feature | Inputs/triggers | Logical functions | Actuation/feedback | Test ideas |
|---|---|---|---|---|
| Auto headlamp | Ambient sensor, vehicle mode, manual override | Mode selection, hysteresis, arbitration | Lamp driver, cluster status | Threshold, sensor fault, tunnel |
| Hazard | Hazard switch, vehicle event where specified | Request arbitration, flash timing | Turn lamps, status | Bounce, timing, restart, lamp fault |
| Power window | Switch, position, motor current/speed, vehicle mode | Direction, express, obstruction monitor | H-bridge/motor, position | Obstruction, stall, sensor fault, low voltage |
| Central locking | Key/fob/credential, door state, switch | Authorisation interface, lock policy | Latch actuator, feedback | Invalid credential, door ajar, low voltage |
| Mirror fold/adjust | Switch, lock, reverse, memory | Position, fold policy, limit handling | Motors/heater/indicator | Stall, reverse dip, memory restore |
| Seat massage | User selection, seat/power/thermal state | Mode, timed pattern, inhibit/derate | Massage actuator, status | Timeout, thermal limit, low voltage |
| Wiper auto | Rain sensor, stalk, speed/vehicle mode | Mode, intermittent control | Wiper motor, washer | Sensor dropout, wet/dry transition, jam |
| Powered tailgate | User request, latch, obstacle/position | Interlock, motion state machine | Motor/spindle, latch | Obstruction, latch fault, power loss |

## 5. Body design principles
1. Separate command, state and feedback. A lock command is not proof the latch locked.
2. Define output-stage protection for motor, solenoid and LED loads.
3. Treat power states, wake sources, retained memory and quiescent current as functional requirements.
4. Do not collapse safety mechanisms into convenience logic. Anti-pinch and powered-closure obstruction handling need vehicle-specific analysis.
5. Model manual overrides and arbitration between driver, passenger, remote and automatic requests.
6. Control market/trim variants across hardware, software, HMI, diagnostics and tests.
7. Assign a single owner for each diagnostic event and fallback decision.
8. Consider zoning: physical I/O may be local even when logical feature ownership is central.

## 6. Worked feature examples
- [Lighting and signalling, access, doors, closures, mirrors and seats](FEATURES.md)

## 7. Existing research links
- [G2 vehicle-domain problems](../../G2_vehicle_domains.md), especially G2-003.
- [G5 domain deep-dive](../../G5_domain_deep_dive.md), G5-005 through G5-008.
- [G9](../../G9_domain_views.md), [G10](../../G10_domain_views.md), [G11](../../G11_domain_views.md).
- [Vehicle domain map](../../DOMAIN_MAP.md).

---
See [Domain handbook](../README.md) · [Engineering method](../ENGINEERING_METHOD.md)
