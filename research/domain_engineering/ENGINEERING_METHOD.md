---
id: DE_ENGINEERING_METHOD
title: "Feature Engineering Method — Requirements to Release"
type: process
summary: "Repeatable method for turning vehicle needs into verified ECU software features and managing changes."
layer: system-engineering
tags: [process/requirements, process/traceability, process/validation, process/change-control]
platform: []
status: draft
confidence: engineering-reference
related: [requirements_to_release_traceability, part2_ch5_requirements, part2_ch6_system_engineering, part2_ch7_software_design]
last_reviewed: "2026-12-22"
---

# Feature Engineering Method — Requirements to Release

## 1. Core rule
Do not start by asking which ECU should implement a feature. Start with vehicle behaviour and the conditions under which it must work. ECU allocation is an architectural decision after requirements, interfaces, constraints and safety/security considerations are understood.

## 2. Requirement hierarchy

| Level | Meaning | Example for an exterior lamp |
|---|---|---|
| Stakeholder need | Outcome expected by driver, occupant, regulator or service | Driver can select lighting modes and receive visible indication of an unavailable function. |
| System requirement | Vehicle-level behaviour and constraints | Under the selected mode and permitted vehicle conditions, the system commands the applicable lamp outputs. |
| Functional requirement | Decomposed logical behaviour | Lighting controller arbitrates manual, automatic and vehicle-state requests according to the approved priority policy. |
| Software requirement | Implementable, software-observable behaviour | Lighting application rejects an invalid mode request and reports defined status within its allocated response time. |
| Hardware/interface requirement | Electrical, pin, load, sensor or communication contract | Output stage supports the specified load profile and reports defined driver faults. |
| Verification requirement | Objective proof | Test demonstrates mode transitions, invalid inputs, lamp-load faults and relevant variants. |

Examples are illustrative, not production requirements. A real requirement needs a unique ID, source, rationale, applicability, verification method, units, limits and owner.

## 3. Feature engineering workflow

| Step | Activity | Required output / review question |
|---|---|---|
| 1 | Define capability and feature boundary | In scope, out of scope, optional and market-dependent |
| 2 | Identify stakeholders and operating context | Driver, passenger, service, manufacturing, fleet, regulator and peer ECUs |
| 3 | Capture assumptions and constraints | Voltage, power mode, sensors, actuators, environment, platform, timing |
| 4 | Create use cases and scenarios | Normal, boundary, misuse, fault, degraded, startup, shutdown, wake, sleep, diagnostic and update |
| 5 | Derive system functions | Inputs, decisions, outputs, state, modes, arbitration and ownership |
| 6 | Define system requirements | Atomic, unambiguous, feasible, verifiable and traceable |
| 7 | Perform safety and cybersecurity analysis | HARA/TARA as applicable; goals, allocation, controls and independence |
| 8 | Allocate functions to ECUs/compute | Logical partition, physical controller, safety partition, I/O, power, network and resource budget |
| 9 | Define interfaces | Data type, unit, scaling, validity, freshness, timeout, E2E, version and owner |
| 10 | Design software/configuration | SWCs/services, runnables/processes, RTE/IPC, BSW, drivers, calibration, variants and diagnostics |
| 11 | Implement and verify | Static analysis, unit, component, integration, MIL/SIL/vECU, HIL and vehicle |
| 12 | Baseline and release | Source, configuration, calibration, compiler, binary, bootloader, manifest and evidence |
| 13 | Monitor field operation | DTCs, telemetry, warranty signals, update status and incidents |
| 14 | Change and regress | Impacted interfaces, variants, tests, evidence, approval and rollback |

## 4. Minimum scenario coverage

| Scenario family | Questions |
|---|---|
| Normal | Expected end-to-end behaviour and feedback |
| Mode transition | What changes across OFF, accessory, ignition, ready, drive, reverse, charging, service and transport modes? Use actual vehicle modes. |
| Startup | What happens before sensors, network, memory, calibration and actuators are ready? |
| Shutdown / sleep / wake | What remains powered, what sleeps, what wakes the ECU, and how is quiescent current controlled? |
| Boundary | Voltage, temperature, speed, load, position, timing and sensor-quality limits |
| Fault / degraded | Missing, implausible, stale, stuck, contradictory or out-of-range input; safe or reduced function |
| Network failure | Late, lost, repeated, corrupted, unavailable or incompatible message |
| Power / reset | Brownout, watchdog, partial power loss or reset during operation |
| User interaction | Conflicting, repeated, held or late commands |
| Cross-domain | Which function has authority? How are torque, braking, access, displays and energy limits arbitrated? |
| Diagnostics / service | DTC/event, snapshot, routine, security access and repair action |
| OTA / programming | Prerequisites, inhibit conditions, compatibility, recovery and rollback |
| Variants | Trim, region, hardware, sensors, software package and vehicle line |
| Environment / durability | Vibration, water, dust, EMI, ageing, thermal stress and component degradation |

Mark a scenario not applicable with a reason rather than silently omitting it.

## 5. Requirement quality checklist
Every requirement should identify:
- Responsible system, ECU, component or interface.
- Trigger, conditions, operating mode and preconditions.
- Required action and observable result.
- Timing, latency, cycle, timeout, debounce or deadline when relevant.
- Limits, units, tolerances, hysteresis and calibration range.
- Fault detection, reporting, inhibit, degrade and recovery behaviour.
- Variant and market applicability.
- Verification method, test level and acceptance criteria.
- Parent, design allocation, interface, implementation and test links.

Avoid vague words such as quickly, smoothly, intelligently or normally unless the requirement defines measurable meaning.

## 6. Interface contract

| Field | Description |
|---|---|
| Identity | Stable interface ID and readable name |
| Ownership | Producer, all consumers, logical owner and physical ECU |
| Semantics | Physical or business meaning; avoid overloaded names |
| Encoding | Type, unit, range, scaling, invalid value and resolution |
| Update | Cycle/event, expected latency, timeout and freshness |
| Validity | Quality, plausibility, default and recovery |
| Transport | CAN/CAN FD, LIN, Ethernet, SOME/IP, DDS, discrete I/O, PWM or local bus |
| Protection | E2E, authentication, SecOC, CRC or counter where required |
| Compatibility | Version, optionality and mixed-version behaviour |
| Diagnostics | Event/DTC and service implications |
| Traceability | Requirements, software and verification links |

## 7. Change-impact method
When a requirement, signal, ECU, software component, calibration, pin, variant, standard baseline or supplier interface changes:

1. Identify the changed item and why; preserve the previous baseline.
2. Find producers and consumers, not just matching text.
3. Traverse requirements, functions, states, ECUs, interfaces, source/configuration, calibration, tests, diagnostics and safety/security analyses.
4. Identify affected variants and hardware/software combinations.
5. Decide which analyses and tests must repeat; justify exclusions.
6. Review safety, cybersecurity, power, timing, memory, network load and boot/update implications.
7. Update the canonical record and cross-references; do not create duplicates.
8. Review, approve, baseline and publish with evidence.

A change is not complete merely because source code compiles.

## 8. Worked micro-example: one-touch window
- Stakeholder need: driver can command window movement without continuously holding the switch.
- Functions: interpret switch intent; check vehicle-state inhibit; command motor; estimate position/speed; monitor obstruction; invoke the validated response; report status/fault.
- Candidate allocation: door ECU or zonal/body controller with local motor driver and position/current sensing.
- Interfaces: switch input, motor command, position estimate, supply state, window status, lock/child-lock state and diagnostic event.
- Scenarios: one-touch up/down, manual movement, switch bounce, obstruction, sensor loss, low supply, thermal protection, wake, reset while moving, network timeout and absent-feature variant.
- Verification: input/debounce, state transition, load, approved anti-pinch, fault injection, power-state and vehicle tests.

This is a decomposition aid, not an anti-pinch algorithm or substitute for the vehicle safety concept.

---
See [Feature template](templates/FEATURE_RECORD_TEMPLATE.md) · [ECU template](templates/ECU_PROFILE_TEMPLATE.md) · [Change control](CHANGE_CONTROL.md)
