---
id: DE_INDEX
title: "Automotive Domain Engineering Handbook"
type: index
summary: "Practical feature-level engineering reference linking vehicle domains, requirements, scenarios, ECU allocation, software architecture, networks, diagnostics and verification."
layer: system-engineering
tags: [domain/body-comfort, domain/chassis, domain/powertrain, domain/adas, domain/infotainment, architecture/zonal, architecture/sdv]
platform: []
status: draft
confidence: engineering-reference
related: [DOMAIN_MAP, G2_vehicle_domains, G5_domain_deep_dive, requirements_to_release_traceability]
last_reviewed: "2026-12-22"
---

# Automotive Domain Engineering Handbook

## Purpose
This handbook adds the practical engineering decomposition that complements the repository's research book and problem catalogues. It explains how a vehicle function becomes a feature, how the feature is decomposed into requirements and scenarios, how functions are allocated to ECUs or central compute, and how software, networks, diagnostics, safety, verification and updates fit together.

The knowledge chain is:

**Vehicle capability → domain → system function → feature → stakeholder/system/software requirements → scenarios and state machines → functional architecture → ECU/compute allocation → SWCs/services/BSW → network and I/O contracts → diagnostics and fault handling → verification evidence → release and field feedback.**

## How this extends existing research

| Existing source of truth | Already provides | This handbook adds |
|---|---|---|
| [Automotive industry domain map](../DOMAIN_MAP.md) | Domains, ECU types, networks and standards | Feature and subsystem decomposition |
| [G2 vehicle-domain report](../G2_vehicle_domains.md) | Domain problem discovery and root causes | Practical feature engineering flow |
| [G5 domain deep-dive](../G5_domain_deep_dive.md) | Middleware, Body, Powertrain, ADAS, IVI, Cockpit, Zonal and HPC problem records | Functional allocation, interfaces and scenarios |
| [Requirements-to-release traceability](../artefacts/requirements_to_release_traceability.md) | Lifecycle traceability levels | Feature-level trace records and change impact |
| [Next-generation feature use cases](../next_generation/NG9_feature_use_cases.md) | Open-stack use cases and platform patterns | Cross-platform domain engineering reference |

G2/G5 remain the canonical problem records. This handbook uses DE for engineering reference records and illustrative identifiers in examples. Do not create a duplicate problem record when a G2/G5 record already describes the issue; link to it.

## Domain coverage

| Domain family | Example systems / capabilities |
|---|---|
| Body electronics and comfort | Lighting, doors, locks, windows, mirrors, seats, wipers, roof, tailgate, ambient lighting |
| Chassis and vehicle dynamics | Steering, braking, ESC, suspension, vehicle motion, torque vectoring |
| Powertrain and driveline | Engine, transmission, clutch, gear control, torque management, aftertreatment |
| Electrification and energy | E-motor, inverter, BMS, charging, HV distribution, DC/DC, regenerative braking |
| ADAS and ADS | Sensors, perception, fusion, localisation, planning, control, DMS, parking |
| Cockpit, cluster and IVI | Instrument cluster, HUD, displays, audio, navigation, HMI, driver monitoring |
| E/E architecture and compute | Distributed ECUs, gateways, domain controllers, zonal controllers, HPC |
| Middleware and platform | AUTOSAR Classic/Adaptive, OS, hypervisor, service middleware, communication |
| Connectivity and lifecycle | Telematics, UDS, DoIP, cybersecurity, OTA, manufacturing and service |
| Thermal and climate | HVAC, coolant loops, battery/motor/inverter cooling, power modes |
| Passive safety | Restraints, airbag control, occupant classification, crash sensing |
| Commercial/off-highway | PTO, hydraulics, implements, trailer interfaces and fleet functions |

## Reading path
1. [Domain catalogue](DOMAIN_CATALOGUE.md)
2. [Engineering method](ENGINEERING_METHOD.md)
3. [ECU architecture](ECU_ARCHITECTURE.md)
4. [Domain profiles](DOMAIN_PROFILES.md)
5. [Body engineering](body/README.md)
6. [Body feature examples](body/FEATURES.md)
7. [Cross-domain scenarios](CROSS_DOMAIN_SCENARIOS.md)
8. [Change control](CHANGE_CONTROL.md) and templates

## Core principles
- Function-first, not ECU-first: define vehicle behaviour before selecting a controller.
- Separate logical and physical architecture: a logical feature may span several ECUs, zones and smart actuators.
- Requirements are testable contracts: include conditions, response, timing, limits, failure behaviour and verification.
- Scenarios are first-class: normal, boundary, degraded, startup, shutdown, wake, diagnostic, update and variant cases.
- Safety allocation is analysis-driven. Never assign ASIL from a domain label alone.
- Interfaces are owned artefacts: define semantics, units, scaling, freshness, timeout, validity, producer, consumer, transport, security and version.
- Variants are explicit: market, trim, hardware, powertrain, region and software baseline.
- Evidence has provenance: distinguish verified facts, engineering patterns, examples, assumptions and open questions.

## Evidence maturity labels
Use verified-source, multi-source, engineering-reference, illustrative, assumption and open-question. A draft or needs-verification document is not a validated production recipe.

## Scope limitations
ECU names, bus choices, scheduling, diagnostics, safety classification, fail-operational requirements, timing budgets and regulatory behaviour vary by platform, vehicle, market and supplier. The examples identify design questions and common patterns; they do not prescribe universal values. Do not add confidential OEM/Tier-1 data, licensed standards text or restricted work product without permission.

---
See [Research master index](../README.md) · [Book index](../book/INDEX.md) · [Industry domain map](../DOMAIN_MAP.md)
