---
id: DE_CROSS_DOMAIN_SCENARIOS
title: "Cross-Domain Automotive Scenarios and Interface Contracts"
type: reference
summary: "Scenario catalogue for vehicle behaviours spanning multiple domains, controllers, power states and software platforms."
layer: system-architecture
tags: [architecture/sdv, architecture/zonal, process/validation, process/traceability]
platform: [AUTOSAR Classic, AUTOSAR Adaptive, Automotive Linux]
status: draft
confidence: engineering-reference
related: [G2_vehicle_domains, G5_domain_deep_dive, requirements_to_release_traceability]
last_reviewed: "2026-12-22"
---

# Cross-Domain Automotive Scenarios and Interface Contracts

## 1. Why this matters
A feature can pass local ECU tests and still fail at vehicle level because another domain owns a prerequisite, shared actuator, power state, display, gateway, diagnostic policy or update boundary. Treat vehicle-level scenarios as first-class requirements and tests.

## 2. Scenario catalogue

| Scenario | Domains | Trigger / condition | Engineering questions |
|---|---|---|---|
| Automatic emergency braking | ADAS, braking, powertrain, chassis, cluster | Risk threshold within ODD | Request authority, brake availability, torque coordination, latency, warning and degraded response |
| Regenerative braking blend | EV/powertrain, braking, BMS, motion, cluster | Deceleration request and changing charge limits | Deceleration continuity, friction handover, battery limit and fault fallback |
| Adaptive lighting | Body lighting, ADAS camera, chassis, cluster | Adaptive mode enabled and sensor valid | Freshness, legal mode constraints, fallback and driver indication |
| Remote climate start | Telematics, security, BCM, HVAC, powertrain/EV, BMS | Authenticated remote command while parked | Credential, energy, readiness, thermal limits, wake budget and feedback |
| Approach/welcome | TCU/keyless, BCM, lighting, mirrors, doors, cluster | Authorised key approaches or unlock request | Trust boundary, false wake, timing, load priority, sleep return |
| Driver warning | Source ECU, gateway, cluster/HUD, audio/HMI | Domain fault or safety event | Authority, severity, freshness, priority, acknowledgement and display failure |
| Gear/drive-mode interaction | Powertrain, transmission, chassis, body, cluster | Driver selects mode or gear | Allowed state, torque limits, shift timing and invalid transition |
| Vehicle sleep/wake | BCM, TCU, gateway, zones, sensors, HPC | Park, unlock, charge or scheduled event | Wake owner, wake storms, staged power, retained state and current |
| OTA campaign | Cloud, TCU/gateway, bootloaders, target ECUs, power | Vehicle selected for campaign | Eligibility, energy, variant compatibility, dependencies, atomicity, rollback |
| Diagnostic session | Tester, gateway, ECU, security service, network | Service access request | Routing, timing, authentication, access policy and recovery |
| ADAS sensor fault | Sensor ECU, ADAS compute, chassis/braking, cluster | Sensor validity lost | Feature availability, ODD restriction, fallback, warning, takeover |
| Central compute restart | HPC, zones, gateway, safety ECUs, power | Watchdog/reset/partition failure | Which functions remain local? How is state restored and degraded mode defined? |
| Crash/post-crash | Restraints, Body, HV, telematics, cluster | Crash event | Authority, HV isolation, access, emergency communication, evidence |
| Low-voltage load shedding | Energy, BCM, HVAC, IVI, seat/comfort | Supply/reserve threshold crossed | Load priority, derating, user notification, hysteresis and no unintended actuation |
| Network time loss | Gateway, ADAS, cockpit, motion, logging | Time source unavailable/inconsistent | Time quality, timestamp validity, fallback, stale data and safety impact |

These are design questions, not universal vehicle behaviours. Crash unlock, HV isolation and post-crash communications must come from the vehicle-specific safety/regulatory concept.

## 3. Cross-domain contract fields
For every interaction define:
- Sender/receiver, logical owner and physical ECU.
- Request, state, acknowledgement and feedback semantics.
- Units, range, scaling, validity, quality and freshness.
- Timestamp/time base and allowed skew where applicable.
- Cycle/event, latency, jitter and timeout.
- Arbitration authority and conflict resolution.
- Startup default, shutdown, wake and sleep behaviour.
- Failure, degraded and recovery behaviour.
- Safety/cybersecurity classification and controls.
- Variant and software/interface compatibility.
- Diagnostic event ownership and service visibility.
- Requirement, implementation and test traceability.

## 4. Example: ADAS requests braking

~~~mermaid
sequenceDiagram
    participant S as Sensors
    participant A as ADAS Controller
    participant V as Vehicle Motion Coordinator
    participant B as Brake ECU
    participant P as Powertrain
    participant C as Cluster
    S->>A: Timestamped sensor data and validity
    A->>A: Perception, risk and ODD checks
    A->>V: Deceleration request, validity and limits
    V->>B: Validated brake request
    V->>P: Torque coordination request
    B-->>V: Brake availability / achieved status
    P-->>V: Torque status / limit
    V-->>A: Accepted / degraded status
    V->>C: Driver warning / feature status
~~~

The coordinator and brake ECU roles are illustrative. Production architecture must define authority, safety mechanisms, timing budget, acknowledgement and failure response.

## 5. Cross-domain regression
When a shared interface changes, test:
1. Source component behaviour.
2. Encoding, timing, validity and version compatibility.
3. Gateway routing and network load.
4. Consumer behaviour and fallback.
5. Concurrent requests and arbitration.
6. Startup, shutdown, sleep/wake and reset.
7. Diagnostics and driver/service feedback.
8. Vehicle-level operation and variants.
9. Update compatibility and recovery where deployed fleet interfaces change.

---
See [Engineering method](ENGINEERING_METHOD.md) · [Domain profiles](DOMAIN_PROFILES.md) · [Change control](CHANGE_CONTROL.md)
