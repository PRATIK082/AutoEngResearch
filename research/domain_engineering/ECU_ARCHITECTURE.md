---
id: DE_ECU_ARCHITECTURE
title: "ECU and Vehicle Compute Architecture — Engineering Reference"
type: reference
summary: "Functional-to-physical allocation, ECU building blocks, controller archetypes, software layers and design review points."
layer: system-architecture
tags: [architecture/zonal, architecture/sdv, autosar/classic, autosar/adaptive, process/requirements]
platform: [AUTOSAR Classic, AUTOSAR Adaptive, Automotive Linux]
status: draft
confidence: engineering-reference
related: [DOMAIN_MAP, G5_domain_deep_dive, NG6_target_architecture]
last_reviewed: "2026-12-22"
---

# ECU and Vehicle Compute Architecture

## 1. Logical function is not the same as ECU
A feature is decomposed into logical functions before allocation to physical controllers. Allocation depends on safety, timing, I/O proximity, compute, power, packaging, network, availability, serviceability and lifecycle.

A mirror feature might have switch input on a door module, motor drivers local to the door, memory in a body controller and status routed through a gateway. One ECU need not contain every part of the feature.

Keep these entities separate:
- Vehicle feature: customer-visible capability.
- System function: logical behaviour and responsibility.
- ECU/compute node: physical execution and electrical boundary.
- Software component/process: deployable or schedulable software.
- I/O endpoint: sensor, actuator, power output or communication endpoint.
- Interface: contract connecting producers and consumers.

## 2. Main ECU archetypes

| Archetype | Typical role | Runtime pattern | Design emphasis |
|---|---|---|---|
| Sensor/actuator ECU | Local measurement or actuation | Bare-metal, RTOS, AUTOSAR Classic or vendor framework | Pin behaviour, diagnostics, low power |
| BCM | Central body feature orchestration | Classic or proprietary MCU platform | I/O count, sleep/wake, variants, load |
| Door/seat/roof controller | Local function group near actuators | MCU + RTOS / Classic / proprietary | Motor control, sensors, thermal/obstacle limits |
| Powertrain/transmission ECU | Fast control and monitoring | Deterministic MCU/RTOS | Control loops, calibration, safety, emissions/torque |
| Brake/steering ECU | Safety-related motion actuation | Redundant MCU and safety mechanisms | Fault containment, timing, redundancy |
| ADAS sensor ECU | Sensing and preprocessing | RTOS, embedded Linux or SoC-specific | Timing, calibration, diagnostics, bandwidth |
| ADAS/domain controller | Perception, fusion, planning | HPC SoC, OS/hypervisor, middleware | Scheduling, freshness, thermal, safety monitor |
| IVI/cockpit head unit | HMI, media, apps and displays | Linux/Android-based or vendor OS | UX, boot, updates, isolation, cybersecurity |
| Gateway ECU | Network routing, diagnostics and security boundary | MCU/SoC mixed platform | Filtering, routing, time sync, security |
| Zonal controller | Physical-zone I/O, power and communication | MCU/SoC real-time and networking software | I/O mapping, mixed criticality, wake/power |
| HPC | Shared compute and high-compute functions | Hypervisor, Adaptive/Linux, service architecture | Isolation, compute budgets, updates |
| Telematics controller | External connectivity and remote interface | Embedded Linux/RTOS | Network isolation, credentials, remote attack surface |

These are archetypes, not a prescribed ECU list. Production platforms often combine roles.

## 3. ECU design decomposition

### Vehicle and functional boundary
- Functions owned and explicitly not owned.
- Primary/secondary modes, availability and degraded behaviour.
- Safety/security responsibilities and vehicle variants.

### Hardware and electrical boundary
- MCU/MPU/SoC, cores and safety island if present.
- Clock, reset, watchdog, boot chain and power supervision.
- RAM, flash, NVM, memory protection and ECC where applicable.
- Sensor inputs: analogue, digital, frequency, SENT, PSI5 or selected interfaces.
- Actuator outputs: low/high-side drivers, H-bridges, PWM, solenoids, relays and smart actuators.
- Power rails, current budget, reverse polarity, transients, thermal constraints.
- Connector, pin, grounding, EMC/EMI, transceivers and network PHYs.

### Software boundary
- Bootloader and secure boot.
- ECU startup/shutdown and state management.
- OS, scheduler, interrupts, priorities and timing budgets.
- Application SWCs/services and ownership.
- RTE / IPC / middleware boundary.
- BSW, MCAL, communication and diagnostics stacks where used.
- Memory, NVM, calibration, variants, E2E and watchdog.
- Update, rollback and recovery.

### Interface boundary
- Signal/service catalogue and data dictionary.
- Producer, consumer, transport and routing.
- Cycle/event timing, latency, jitter and timeout.
- Validity, quality, plausibility and fallback.
- Network management, wake/sleep, diagnostics and security.
- Interface version and compatibility.

## 4. Allocation decision
1. Derive function-level timing and safety constraints.
2. Identify sensor/actuator location and electrical drive needs.
3. Establish fault-containment and independence needs.
4. Estimate CPU, memory, network, storage and thermal budgets.
5. Identify power-state, wake-up and availability requirements.
6. Check network latency, bandwidth, determinism and failure behaviour.
7. Evaluate variants, service replacement and update granularity.
8. Assess supplier ownership, reuse and maintenance.
9. Compare distributed, domain, zonal and centralised options.
10. Record decision, alternatives, trade-offs and unresolved risks.

Do not move a safety-related function to shared compute only to reduce ECU count. Demonstrate required independence, interference control, fault response and evidence.

## 5. Architecture patterns

| Pattern | Strengths | Engineering costs / risks |
|---|---|---|
| Distributed ECU | Local ownership, containment, short actuator paths | ECU count, wiring, duplicated compute, integration boundaries |
| Domain controller | Domain coordination, reduced duplication | Large software boundary, supplier integration, shared resources |
| Zonal controller | Physical wiring reduction, I/O aggregation, regional power | Logical/physical split, network and partition complexity |
| Central HPC | Shared compute, services, data-centric architecture | Mixed-criticality isolation, timing, central blast radius, thermal/availability |
| Hybrid | Keeps hard real-time/local control while centralising selected services | Gateways, version compatibility, ownership complexity |

The right architecture follows feature constraints and lifecycle economics, not a target diagram alone.

## 6. Software platform selection

| Platform | Typical fit | Selection questions |
|---|---|---|
| AUTOSAR Classic | MCU-based statically configured real-time ECUs | Timing, memory, BSW/RTE, diagnostics and toolchain constraints |
| AUTOSAR Adaptive | Service-oriented applications on HPC | Execution, communication, update, security and safety support |
| Automotive Linux / Android-based | IVI, connectivity and selected non-hard-real-time services | Boot, update, isolation, latency and cybersecurity |
| RTOS / proprietary | Specialised sensor, actuator or control ECUs | Assurance, portability, supplier and maintenance |
| Hypervisor / mixed platform | Shared compute with different OS and criticality | FFI across CPU, memory, I/O, network and timing |

The platform is selected per function and assurance need, not by domain name alone.

## 7. Example: Body Lighting allocation

| Function | Possible physical owner | Inputs | Outputs |
|---|---|---|---|
| Driver light-mode interpretation | BCM or cockpit/body controller | Stalk, switch, vehicle mode | Requested mode |
| Automatic-light decision | BCM / lighting controller | Ambient sensor, wiper, vehicle mode | Auto request |
| Lamp arbitration | Lighting ECU / BCM / zone | Manual, auto, hazard, brake, reverse state | Lamp commands |
| Electrical load drive | Lamp ECU / smart driver / zonal I/O | Command, supply and diagnostics | LED current/PWM or enable |
| Fault monitoring | Local driver and diagnostic owner | Current/voltage/temperature | Fault and degraded state |
| Cluster telltale | Cluster ECU | Validated lamp status | Driver indication |

This allocation is a candidate only. Final ownership depends on electrical architecture, lamp intelligence, variants, safety/regulatory requirements and supplier boundaries.

## 8. ECU review checklist
- Are responsibilities and exclusions unambiguous?
- Is every physical I/O allocated to a pin, bus or local actuator interface?
- Are electrical, thermal and power-mode constraints captured?
- Are boot, reset, watchdog, startup and shutdown defined?
- Are timing budgets end-to-end?
- Are fault containment and degraded modes defined?
- Are safety and cybersecurity responsibilities traceable?
- Are signals/services versioned and validity-protected?
- Are diagnostics, manufacturing, service and update included?
- Are variants and replacement compatibility controlled?
- Can the baseline be reproduced and tested at ECU/HIL/vehicle level?

---
See [Engineering method](ENGINEERING_METHOD.md) · [Feature template](templates/FEATURE_RECORD_TEMPLATE.md)
