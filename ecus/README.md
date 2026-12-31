# ECU and Software-Component Catalogue

The ECU catalogue decomposes allocated vehicle functions into compute nodes, hardware, platform software, application components, interfaces, requirements and verification evidence.

## Current packages on `main`

The current repository tree contains **8 ECU packages and 33 SWC design records**. These counts describe files currently present in this branch, not a complete production vehicle bill of software.

| ECU package | Domain / role | Current SWC records |
|---|---|---:|
| [BCM](bcm/README.md) | Body controller | 5 |
| [Door module](door-module/README.md) | Body door module | 4 |
| [Seat module](seat-module/README.md) | Body seat and comfort functions | 4 |
| [Lighting driver](lighting-driver/README.md) | Lighting control | 4 |
| [Zone controller](zone-controller/README.md) | Zonal I/O, gateway and power functions | 4 |
| [ADAS domain controller](adas-domain-controller/README.md) | ADAS perception/decision functions | 4 |
| [Vehicle control unit](vehicle-control-unit/README.md) | Vehicle control and energy functions | 4 |
| [Cockpit domain controller](cockpit-domain-controller/README.md) | Cockpit and HMI functions | 4 |
| **Total present** | **8 ECU packages** | **33 SWC records** |

## Previously identified expansion candidates

The repository strategy has identified these four additional packages as future expansion work. They are not counted as present until their records are committed:
- Headlamp driver
- HVAC panel
- Rain/light sensor
- Latch/window driver

The planned target in the strategy is 12 ECU packages / 43 SWCs. Treat this as a roadmap target, not current branch coverage.

## ECU package contract

Each ECU package should explain:
1. ECU identity, purpose, domain, variants and ownership.
2. System context, allocated functions, external ECUs and interfaces.
3. Hardware: MCU/SoC, cores, memory, I/O, transceivers, power, clocks and constraints.
4. Software platform: OS/RTOS, AUTOSAR or non-AUTOSAR stack, BSW, middleware and diagnostics.
5. Actual SWC/application/service inventory under `swcs/`.
6. Provided/required ports, APIs, signals, service interfaces and network mapping.
7. Startup/shutdown, execution model, timing/resources, watchdog and recovery.
8. Requirements allocation and bidirectional traceability.
9. Safety/security assumptions, diagnostics, fault handling and degradation.
10. Verification cases, configurations, reports and actual evidence.

See [the ECU/SWC engineering model](../docs/ECU-SOFTWARE-COMPONENT-MODEL.md) and the [ECU template](../templates/ecu-template.md) / [SWC template](../templates/swc-template.md).

## Key rules

- No fixed number of SWCs per ECU. Inventory the components actually allocated.
- Do not treat AUTOSAR SWCs, Adaptive applications, Linux services and proprietary modules as identical entities.
- Each SWC must link to parent requirements, interfaces and verification evidence.
- Mark illustrative architectures, assumed timing and unverified platform choices explicitly.
- A test plan is not a test result. Never mark evidence as passed without an actual execution record.
