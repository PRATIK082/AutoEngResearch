# AutoEngResearch Engineering Atlas

**Purpose:** define the information architecture that connects a vehicle-level feature to domains, functions, architectures, ECUs, hardware, software components, requirements, interfaces, implementation and verification evidence.

AutoEngResearch is a research-backed engineering handbook and structured catalogue. It is not a vehicle product, an AUTOSAR implementation, a compliance certification or an OEM-approved reference architecture.

## 1. One connected engineering model

The canonical decomposition is:

`Vehicle / Product Variant → E/E Architecture → Domain / Zone / Compute Node → ECU / SoC → Hardware + Platform → Software Components → Interfaces / Signals → Requirements → Design → Implementation → Verification`

This is a navigation and traceability model, not a rigid physical hierarchy. A function may span multiple ECUs; an ECU may host multiple functions; a software component may consume or provide several interfaces; a service may cross domain boundaries. The catalogue must capture these many-to-many relationships explicitly.

![Vehicle-to-software decomposition](../assets/vehicle-to-software-decomposition.svg)

## 2. Architecture dimensions

| Dimension | Typical decomposition | What must be recorded |
|---|---|---|
| Vehicle | Product family, variant, model year, market, powertrain | Configuration identity, constraints, feature set, applicability |
| E/E architecture | Domain, zonal, central/HPC, hybrid | Topology, compute placement, power modes, network zones, gateways |
| Domain | Body, chassis, powertrain, ADAS/AD, cockpit, connectivity, energy | Responsibility, functions, sensors, actuators, safety/security context |
| Compute node | MCU ECU, domain controller, zonal controller, HPC, smart sensor/actuator | Processor/SoC, memory, accelerators, timing, boot, power, thermal, safety mechanisms |
| Hardware | MCU/SoC, PMIC, transceiver, memory, sensors, actuators, peripherals | Datasheet source, pin map, resource budgets, electrical interfaces |
| Platform | AUTOSAR Classic/Adaptive, RTOS, Linux, hypervisor, middleware, custom BSW | Version, license, vendor/community, deployment model, supported hardware, constraints |
| Software | Application, SWC, service, daemon, driver, BSW module, library | Responsibility, execution context, dependencies, configuration, lifecycle |
| Interface | Port, API, service, signal, message, bus, diagnostic DID/routine | Producer/consumer, schema, unit, timing, quality, security, compatibility |
| Engineering evidence | Requirement, design, code, test, result, review, release | Stable IDs, links, status, provenance, owner, version and evidence |

## 3. ECU decomposition: no fixed component count

An ECU package should state its actual software component inventory. There is no universal number of SWCs per ECU. The number depends on allocated functions, architectural style, hardware resources, platform, reuse strategy and safety/security partitioning.

Each ECU record should contain:
- Identity: ECU ID, name, domain, vehicle variants, lifecycle status and source.
- Function allocation: system functions, use cases, sensors, actuators and cross-ECU dependencies.
- Hardware: MCU/SoC, cores, memory, accelerators, power, clock, peripherals, transceivers and board constraints.
- Runtime: boot chain, OS/RTOS, hypervisor/guest OS where relevant, scheduling, tasks, partitioning and health monitoring.
- Software platform: BSW, MCAL, OS services, communication stack, diagnostics, cybersecurity, OTA and application framework.
- SWC catalogue: one record per actual SWC/service/driver/module, with stable identity and links.
- Interfaces: ports, APIs, signals, service contracts, bus mapping, timing and error semantics.
- Engineering chain: requirements, architecture, detailed design, implementation references, tests, hazards, anomalies and release versions.

## 4. SWC / software-component decomposition

A software component record should include:

| Area | Required content |
|---|---|
| Identity | SWC ID, name, purpose, owner, status, variant applicability |
| Allocation | ECU/node, domain, function/use case, safety/security partition |
| Requirements | Parent system requirement IDs and child software requirement IDs |
| Architecture | Responsibility, internal structure, dependencies and deployment |
| Execution | Runnables/tasks/threads/process, trigger, priority, timing and resource budget |
| Interfaces | Provided/required ports, APIs, services, signals, data types and units |
| State and behaviour | State machine, sequence/activity, guards, timeouts and error paths |
| Diagnostics | DTCs, DIDs, routines, event reporting, degradation and recovery |
| Security | Authentication, authorization, integrity, confidentiality, key/certificate dependencies |
| Verification | Unit/component/integration/system tests, coverage targets and objective results |
| Change trace | Source revision, generated artefacts, configuration, review and release links |

Do not treat AUTOSAR SWCs, Adaptive applications, POSIX processes, Linux services, ROS 2 nodes and proprietary software modules as interchangeable terms. Map each to the correct platform-specific concept and describe the abstraction used.

## 5. Stable ID model

The existing repository ID conventions remain authoritative. New catalogue records should use unique, immutable IDs and avoid reusing a number for another meaning.

Suggested entity families (allocate exact patterns in the notation/ID register before use):
- Vehicle/variant: `VEH-`, `VAR-`
- Domain/function/use case: `DOM-`, `FUNC-`, `UC-`
- ECU/compute/hardware: `ECU-`, `NODE-`, `HW-`
- Software component/interface/signal: `SWC-`, `IF-`, `SIG-`, `SRV-`
- Requirements: stakeholder/system/software/hardware/interface/non-functional namespaces as already defined in the handbook
- Architecture/design/decision: `ARCH-`, `DES-`, `ADR-`
- Scenario/test/evidence: `SCN-`, `TEST-`, `EV-`
- Hazard/threat/problem: `HAZ-`, `THR-`, `PP-`

These prefixes are recommendations, not permission to silently alter current ID blocks. Record mappings from external standards, supplier IDs and legacy identifiers instead of overwriting their identity.

## 6. Traceability is a graph, not only a spreadsheet

The central traceability model is a directed, typed graph:
- `decomposes_to`: vehicle need to function, system, ECU and SWC requirements.
- `allocated_to`: requirement/function to domain, ECU, hardware and software component.
- `satisfies`: design element or implementation item addresses a requirement.
- `interfaces_with`: component provides/consumes interface or signal.
- `verified_by`: requirement/design item covered by test case and result.
- `mitigated_by`: hazard/threat addressed by safety/security control.
- `derived_from`: requirement or decision justified by source, regulation, issue or assumption.
- `variant_applies_to`: entity is valid for vehicle/ECU/software variant.
- `supersedes`: controlled change to an earlier record.

Every edge should record source ID, target ID, relationship type, direction, rationale, status, applicable variant/configuration, and provenance. Link existence alone does not prove consistency: reviews must verify meaning, units, timing, version compatibility and verification adequacy.

## 7. Quality gates

1. Every published record has a stable ID, owner/status, scope and source/evidence classification.
2. Every requirement is singular, unambiguous, feasible, measurable and verifiable.
3. Every allocated requirement identifies the implementing system/ECU/SWC or records why allocation is open.
4. Every interface defines producer, consumer, data semantics, units, timing, validity and failure behaviour.
5. Every safety/security claim identifies the applicable analysis, assumptions, controls and approval owner.
6. Every verification claim links a test procedure, configuration, result and evidence. Never infer a pass from a test-plan placeholder.
7. Every platform/software choice records version, license, maintenance status, target and source date.
8. Every change supports impact analysis in both upstream and downstream directions.
9. Every release records baseline configuration, source commit, known gaps and approvals.

## 8. Relationship to external methods

Use the current, applicable edition of Automotive SPICE, ISO 26262, ISO/SAE 21434, ISO 21448, ISO/IEC/IEEE 29148, ASPICE extensions and AUTOSAR specifications as reference frameworks when appropriate. They are not all applicable to every ECU or feature, and repository content does not establish process or product conformity. Record edition, scope, tailoring and authoritative source for every standards-based claim.

See also:
- [ECU and software-component model](ECU-SOFTWARE-COMPONENT-MODEL.md)
- [Lifecycle and traceability](END-TO-END-LIFECYCLE-AND-TRACEABILITY.md)
- [Platform and technology landscape](AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md)
- [AI-assisted engineering](AI-ASSISTED-ENGINEERING-INTELLIGENCE.md)
