# ECU and Software-Component Engineering Model

This guide defines the structure expected for a deep ECU and software-component record. ECU examples in the repository are worked references, not universal production designs.

## 1. ECU system context

An ECU is a system element allocated one or more vehicle functions. It includes physical hardware, low-level software, runtime/platform services, application software, configuration, diagnostics and external interfaces. Its exact decomposition depends on the chosen architecture and platform.

![Illustrative ECU software stack](../assets/ecu-software-stack.svg)

## 2. ECU package structure

Recommended contents for every ECU folder:

| Artefact | Purpose |
|---|---|
| `README.md` | ECU purpose, scope, variants, status and navigation |
| `architecture.md` | Context, logical/physical views, deployment and dependencies |
| `hardware.md` | MCU/SoC, memory, I/O, transceivers, clocks, power and constraints |
| `software-platform.md` | OS/RTOS, AUTOSAR or alternative stack, middleware and BSW |
| `swcs/` | One design record per actual software component |
| `requirements-trace.md` | Parent/child requirement allocation and reverse impact |
| `interfaces/` | Service, signal, port, API and network contracts |
| `diagnostics.md` | DTC/DID/routine/event and diagnostic session behaviour |
| `safety-security.md` | Safety mechanisms, partitioning, threat controls and assumptions |
| `working-concept.md` | Startup/shutdown, power, pins, scheduling, timing, watchdog, recovery |
| `level-chain.md` | Bidirectional lifecycle trace from need to evidence |
| `verification/` | Test strategy, cases, configurations, reports and coverage evidence |
| `references.md` | Datasheets, standards, vendor documents, source and license notes |

Use existing repository templates where available. Do not create duplicate sources of truth; index and link the canonical artefacts.

## 3. ECU-level architecture views

An ECU package should explain:
- Context view: vehicle functions, external ECUs, sensors/actuators, power and networks.
- Hardware view: compute, memory, peripherals, transceivers, safety/security hardware and electrical constraints.
- Software view: drivers, abstraction, OS/runtime, middleware/BSW and applications.
- Deployment view: which component runs on which core, partition, task, process or container.
- Communication view: sender/receiver, service/event/method, signal/message, transport and gateway path.
- Behaviour view: sequence/state/activity, startup, shutdown, normal operation, degraded operation and recovery.
- Resource view: CPU, RAM, flash, network load, timing, power and thermal budgets.
- Safety/security view: boundaries, freedom-from-interference assumptions, safety mechanisms, secure boot, identity and update trust.

## 4. Component inventory

The ECU's `swcs/` directory is an inventory, not a target number. Include every in-scope application SWC, Adaptive application/service, BSW module, driver, daemon or other relevant unit under the repository's chosen classification. Clearly distinguish:
- Application software components.
- Platform services and middleware.
- Basic software, drivers and hardware abstraction.
- Bootloader and update agents.
- Safety/security monitors and supervisory components.
- Diagnostic/calibration and measurement services.

Do not force every platform into an AUTOSAR layered model. Use platform-specific terms and provide a mapping view when comparing architectures.

## 5. Software component design record

Each component page must document:

1. Identity and purpose.
2. Stakeholder/system/software requirements.
3. Function and use-case allocation.
4. ECU/core/partition/process/task deployment.
5. Internal decomposition, operations/runnables and state machine.
6. Provided/required ports or APIs.
7. Signals, service contracts, data types, units and timing.
8. Dependencies and initialization order.
9. Scheduling, WCET/budget assumptions and resource constraints where applicable.
10. Error handling, timeout, degraded mode and recovery.
11. Diagnostics and event reporting.
12. Safety/security mechanisms and assumptions.
13. Unit/component/integration test cases and actual evidence.
14. Version, configuration, change history and references.

## 6. Interface and protocol taxonomy

Avoid putting every technology under a generic "protocol" field. Classify by layer and purpose:

| Layer / purpose | Example technology families | Engineering record |
|---|---|---|
| MCU/peripheral | GPIO, SPI, I²C, UART, ADC, PWM, SENT, PSI5, PCIe, USB | Electrical/interface requirements, driver, timing, fault behaviour |
| In-vehicle network | CAN, CAN FD, LIN, Automotive Ethernet; FlexRay where relevant | Topology, frame/signal, bandwidth, arbitration, gateway and variant |
| Service communication | SOME/IP, DDS, ara::com, uProtocol and platform-specific IPC | Service/interface contract, discovery, QoS, lifecycle, security |
| Diagnostics | UDS (ISO 14229), DoIP (ISO 13400), OBD/OBD-II, SOVD, DTC/DID/routines | Diagnostic matrix, addressing, session/security access, timing |
| Measurement/calibration | XCP, CCP where applicable, ASAM MCD-2 MC/A2L, MDF | Calibration description, data acquisition, access and trace |
| Vehicle data model | COVESA VSS and project-specific signal catalogues | Signal semantic, unit, path, source, version and mapping |
| Backend/cloud/API | HTTPS/TLS, HTTP/REST, MQTT, WebSocket, gRPC, event streams | API schema, identity, authorization, privacy, availability |
| Security | SecOC, TLS, IPsec, secure boot, HSM/key management | Threat model, key lifecycle, freshness, integrity and access rules |
| Time and synchronization | PTP / gPTP, clock synchronization, timestamping | Clock domain, accuracy, time source, drift and failure response |

These are examples, not recommendations for every project. Verify current editions, compatibility, licensing and vehicle-program constraints before selection.

## 7. ECU-specific traceability

An ECU trace should be bidirectional:

- Upstream: stakeholder need → feature/function → system requirement → architecture allocation → ECU.
- Within ECU: system requirement → ECU requirement → SWC requirement → design element → implementation/configuration.
- Downstream: implementation/configuration → unit test → integration test → ECU/system test → vehicle validation and release evidence.
- Cross-cutting: requirement/design/test → hazard, cybersecurity threat, diagnostic event, variant, interface and change request.

When a requirement is allocated to multiple ECUs or SWCs, record each allocation and the responsibility split. A requirement can be satisfied by collaboration, but ownership and verification responsibilities must remain clear.

## 8. ECU readiness checklist

- [ ] ECU identity, variant scope and purpose are clear.
- [ ] Hardware and resource assumptions have authoritative references.
- [ ] Platform choice and version are recorded.
- [ ] Every relevant software component has an inventory entry.
- [ ] Interfaces have producers, consumers, semantics, units and timing.
- [ ] Requirements trace up and down with allocation rationale.
- [ ] State, fault, diagnostic and recovery behaviour is specified.
- [ ] Safety/security boundaries and open assumptions are reviewed.
- [ ] Verification plans and actual evidence are distinguished.
- [ ] Change and release baselines are reproducible.
