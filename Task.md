## Recommended repo direction

Keep your existing `book/` content, but make the repository domain-first rather than topic-first. Add a repeatable structure for every automotive domain, with requirements, scenarios, interfaces, diagrams, failure modes, and traceability.

```text
AutoEngResearch/
├── README.md
├── ROADMAP.md
├── CONTRIBUTING.md
├── book/
│   ├── 00-front-matter/
│   ├── 01-vehicle-ee-architecture/
│   │   ├── domain-vs-zonal.md
│   │   ├── central-hpc.md
│   │   ├── gateways-and-networks.md
│   │   └── power-modes.md
│   ├── 02-domains/
│   │   ├── adas/
│   │   ├── body/
│   │   ├── chassis/
│   │   ├── powertrain/
│   │   ├── infotainment/
│   │   └── connectivity/
│   ├── 03-platform/
│   │   ├── middleware/
│   │   ├── os-and-hypervisor/
│   │   ├── hpc/
│   │   ├── diagnostics/
│   │   └── ota/
│   ├── 04-requirements/
│   ├── 05-scenarios/
│   ├── 06-design/
│   ├── 07-problem-patterns/
│   └── 08-standards/
├── diagrams/
├── templates/
├── adr/
└── .github/
```

Domain-based architecture groups functions by system type, such as body, chassis, powertrain, ADAS, and infotainment. Modern vehicles are moving toward zonal and central-HPC designs, but body, chassis, and powertrain still map well to zonal controllers, while ADAS and infotainment need higher compute. Your research repo should explain both models rather than treating one as universal. [promwad](https://promwad.com/news/zonal-architecture-vehicle-electronics)

## Domain coverage

| Domain | Core scope | Typical ECUs and components | Software focus |
|---|---|---|---|
| ADAS/AD | Perception, sensor fusion, planning, parking, driver monitoring | Camera, radar, lidar, ultrasonic, ADAS domain controller | High compute, Adaptive AUTOSAR or RTOS, SOTIF |
| Body | Lighting, access, doors, windows, mirrors, seats, climate, wipers | BCM, door modules, seat modules, lighting drivers | Classic AUTOSAR, LIN/CAN, low-power modes |
| Chassis | Steering, braking, suspension, stability control | EPS, ESC, EPB, air suspension, steer-by-wire | ASIL-D, deterministic control, fault degradation |
| Powertrain | Engine, transmission, e-motor, inverter, battery, thermal | ECM, TCU, VCU, MCU, BMS, thermal controller | Real-time control, torque coordination, diagnostics |
| Infotainment | Cluster, HMI, audio, navigation, phone, media, rear-seat screens | Cockpit domain controller, display ECU, audio amplifier | Adaptive AUTOSAR, Linux, Android Automotive, QNX |
| Middleware | Service discovery, IPC, execution management, diagnostics, update | Central compute, domain controllers | SOME/IP, DDS, UCM, health management |
| E/E and HPC | Network topology, gateways, zonal controllers, central compute | Gateway, zone controller, HPC | Ethernet, CAN, LIN, time synchronization |

## Body domain deep dive

Body is the best first domain because it has many visible functions, clear inputs and outputs, and rich fault scenarios. A body control module commonly handles lighting, locking, wipers, mirrors, windows, seats, and climate-related convenience functions. [st](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html)

```text
book/02-domains/body/
├── README.md
├── 01-scope.md
├── 02-ecus-and-components.md
├── 03-functions/
│   ├── exterior-lighting.md
│   ├── interior-lighting.md
│   ├── door-control.md
│   ├── window-control.md
│   ├── mirror-control.md
│   ├── seat-comfort.md
│   ├── climate-control.md
│   ├── wiper-and-washer.md
│   └── access-and-security.md
├── 04-requirements/
├── 05-scenarios/
├── 06-interfaces/
├── 07-diagnostics/
├── 08-failure-modes/
└── diagrams/
```

Body functions to document:

- **Exterior lighting:** Low beam, high beam, DRL, position lamp, turn indicator, brake lamp, reverse lamp, rear fog lamp, hazard, welcome and goodbye lighting.
- **Interior lighting:** Dome lamp, reading lamp, ambient lighting, footwell lighting, dimming, theater and sleep modes.
- **Doors:** Central locking, remote locking, keyless entry, child lock, soft close, power sliding door, obstacle detection, door ajar detection.
- **Windows and sunroof:** One-touch up/down, anti-pinch, global close, ventilation mode, child lock, thermal protection.
- **Mirrors:** Power adjust, fold, heat, auto-dimming, memory position, reverse tilt, turn indicator, camera mirror.
- **Seats:** Position adjustment, memory, heating, ventilation, massage, lumbar support, easy-entry, occupant detection.
- **Climate:** HVAC control, automatic mode, defrost, rear zone, air quality, remote preconditioning.
- **Wipers and washers:** Intermittent, rain sensor, washer pump, headlamp washer, service position, winter mode.
- **Access and security:** Immobilizer, alarm, intrusion detection, walk-away lock, phone-as-a-key.

Each function page should follow the same template:

```markdown
# Door Control

## Purpose
## Actors and Components
## Preconditions
## Inputs and Outputs
## State Machine
## Normal Flow
## Alternative Flow
## Fault Flow
## Requirements
## Scenarios
## Diagnostics
## Safety and Security
## Interfaces
## Open Questions
```

## How ECUs and requirements fit together

Use a top-down chain so the repo stays useful as it grows:

1. **Vehicle feature:** What the customer experiences, such as “walk-away locking.”
2. **System function:** What the vehicle must do, such as “lock all doors when the key leaves the detection zone.”
3. **Logical architecture:** Which functions run in the BCM, door modules, or zone controller.
4. **Hardware/software allocation:** Which ECU owns the function, which sensor provides input, and which actuator executes it.
5. **Requirements:** Functional, performance, safety, security, diagnostics, and configuration requirements.
6. **Scenarios:** Normal, alternative, degraded, fault, and misuse cases.
7. **Verification:** HIL, bench, vehicle, fault injection, and regression tests.

A good requirement record should look like this:

```text
ID: REQ-BODY-DOOR-014
Title: Walk-away locking
Requirement: The BCM shall lock all doors within 2 seconds after all key fobs leave the interior detection zone and all doors are closed.
Rationale: Prevent accidental lock-in and theft.
ASIL: QM
Source: StR-BODY-ACCESS-003
Verification: HIL test, vehicle test, key-fob range test
Scenarios: SCN-BODY-DOOR-021, SCN-BODY-DOOR-022
Status: Draft
```

Traceability from system requirements through validation is central to ASPICE, ISO 26262, and ISO/SAE 21434 practice. Add a `traceability.md` or CSV matrix per domain so every requirement links upward to a stakeholder need and downward to a scenario and test. [ar5iv.labs.arxiv](https://ar5iv.labs.arxiv.org/html/2107.05374)

## Scenario format

Use a consistent Given/When/Then format so scenarios are testable:

```text
Scenario ID: SCN-BODY-EXT-012
Title: Low beam activation with automatic light control
Preconditions: Vehicle in READY, light switch in AUTO, ambient light below threshold
Trigger: Rain and light sensor reports darkness
Expected: Low beam on within 300 ms, telltale on, DRL transitions to position mode
Fault Injection: Light sensor invalid value
Recovery: Default to manual switch state and set DTC
```

Every function should cover normal operation, boundary conditions, sensor failure, actuator failure, network loss, low-voltage, sleep/wake, and diagnostics.

## Middleware and HPC section

Explain the platform layers separately from the vehicle domains:

- **Classic AUTOSAR:** Deeply embedded, static configuration, real-time control, suitable for body, chassis, and powertrain ECUs. [es.mathworks](https://es.mathworks.com/help///autosar/ug/autosar-platform-comparison.html)
- **Adaptive AUTOSAR:** Service-oriented, high-performance, dynamic communication, suitable for ADAS and infotainment. [es.mathworks](https://es.mathworks.com/help///autosar/ug/autosar-platform-comparison.html)
- **Hypervisor:** Runs mixed-criticality operating systems on one HPC.
- **Middleware services:** Service discovery, IPC, execution management, health monitoring, update management, diagnostics.
- **HPC:** Central compute for ADAS, cockpit, vehicle motion, and cross-domain functions.

A useful comparison page is “Classic vs Adaptive AUTOSAR,” followed by “Where each platform is used” and “How both coexist in a zonal architecture.”

## Problem-solving knowledge base

Your existing “problem → solution” content should become a structured pattern library, not scattered notes. Use one record per problem:

```markdown
# Problem Pattern: Door module wakes repeatedly

## Domain
Body / Door Control

## Symptoms
Battery drain, repeated CAN wake-ups, DTC U0140

## Context
Vehicle parked, all doors closed, key far from vehicle

## Root Cause
Door module misinterprets latch switch bounce as a new open event

## Detection
Current draw test, wake-up counter, latch signal oscilloscope capture

## Solution
Debounce configuration updated from 20 ms to 80 ms; latch switch plausibility check added

## Verification
72-hour sleep current test, 500-cycle latch test

## Prevention
Add signal-quality requirement and wake-up regression scenario

## Affected Versions
SW 2.1.0 to 2.3.4
```

This gives you a growing engineering memory that survives software updates.

## Branch and first PR plan

Use one branch per research theme:

```bash
git checkout -b research/domain-taxonomy-and-body
```

Then split the work into small PRs:

- PR 1: Add domain taxonomy and top-level navigation.
- PR 2: Add body domain overview, ECU map, and function index.
- PR 3: Add exterior lighting, door, mirror, and seat function pages.
- PR 4: Add requirements and scenario templates.
- PR 5: Add Mermaid diagrams and traceability matrix.
- PR 6: Add problem-pattern template and migrate existing notes.

## Full AI research prompt

Paste this into your AI coding assistant after opening the repository:

```text
You are working in the GitHub repository PRATIK082/AutoEngResearch. This is an automotive engineering research knowledge base. Your task is to extend it into a domain-based automotive software research book while preserving all existing content.

Create a new branch named:
research/domain-taxonomy-and-body

Do not delete or rewrite existing chapters. If a file already exists, extend it carefully and keep its original intent. If a new folder is needed, create it.

Primary objective:
Add a complete domain-based structure for automotive software engineering, with a deep first pass on the Body domain. The repository must remain useful as a living document that is updated with new problems, solutions, requirements, scenarios, diagrams, and architecture decisions.

Create or update the following top-level structure under book/:

book/00-front-matter/
book/01-vehicle-ee-architecture/
book/02-domains/adas/
book/02-domains/body/
book/02-domains/chassis/
book/02-domains/powertrain/
book/02-domains/infotainment/
book/02-domains/connectivity/
book/03-platform/middleware/
book/03-platform/os-and-hypervisor/
book/03-platform/hpc/
book/03-platform/diagnostics/
book/03-platform/ota/
book/04-requirements/
book/05-scenarios/
book/06-design/
book/07-problem-patterns/
book/08-standards/

Also create:
templates/domain-template.md
templates/function-template.md
templates/requirement-template.md
templates/scenario-template.md
templates/problem-pattern-template.md
templates/adr-template.md
adr/
diagrams/

For every domain folder, create a README.md covering:
1. Domain scope and boundaries.
2. Typical ECUs, sensors, actuators, and network interfaces.
3. Core functions and subfunctions.
4. Software platform choices, including Classic AUTOSAR, Adaptive AUTOSAR, RTOS, Linux, Android Automotive, or QNX where relevant.
5. Safety, security, diagnostics, and update concerns.
6. Key requirements categories.
7. Key scenario categories.
8. Domain-level diagrams.
9. Open questions and research gaps.
10. Links to related domains.

Build the Body domain in detail. Create these function pages:
book/02-domains/body/03-functions/exterior-lighting.md
book/02-domains/body/03-functions/interior-lighting.md
book/02-domains/body/03-functions/door-control.md
book/02-domains/body/03-functions/window-control.md
book/02-domains/body/03-functions/mirror-control.md
book/02-domains/body/03-functions/seat-comfort.md
book/02-domains/body/03-functions/climate-control.md
book/02-domains/body/03-functions/wiper-and-washer.md
book/02-domains/body/03-functions/access-and-security.md

Each body function page must include:
- Purpose and customer-visible behavior.
- Actors, ECUs, sensors, actuators, and switches.
- Preconditions and operating modes.
- Inputs, outputs, and network signals.
- A state machine in Mermaid.
- Normal flow, alternative flow, and fault flow.
- At least 5 functional requirements with unique IDs.
- At least 3 scenarios in Given/When/Then format.
- Diagnostics and DTC considerations.
- Safety and security considerations.
- Failure modes and degradation strategy.
- Open questions.

Add a body ECU and component map covering BCM, door module, seat module, lighting driver, rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel, and zone controller.

Add an exterior lighting deep dive covering low beam, high beam, DRL, position lamp, turn indicator, brake lamp, reverse lamp, rear fog lamp, hazard, welcome lighting, and goodbye lighting. Include automatic light control, bulb or LED failure detection, limp-home behavior, and telltale requirements.

Add a seat and comfort deep dive covering position adjustment, memory, heating, ventilation, massage, lumbar support, easy entry, occupant detection, and anti-pinch where applicable.

Add a door and access deep dive covering central locking, remote locking, keyless entry, walk-away locking, child lock, soft close, power sliding door, obstacle detection, door ajar detection, and theft alarm.

For each requirement, use this format:
ID, Title, Requirement, Rationale, ASIL, Source, Verification, Linked Scenarios, Status.

For each scenario, use this format:
Scenario ID, Title, Preconditions, Trigger, Expected Behavior, Fault Injection, Recovery, Linked Requirements.

Create a traceability matrix at book/04-requirements/traceability-matrix.md that links stakeholder needs, system requirements, software requirements, scenarios, and verification methods.

Create an architecture section explaining domain-based, zonal, and central-HPC architectures. Include a comparison table and Mermaid diagrams. Explain that body, chassis, and powertrain are strong candidates for zonal consolidation, while ADAS and infotainment require higher compute.

Create a middleware section explaining Classic AUTOSAR, Adaptive AUTOSAR, service-oriented communication, SOME/IP, DDS, execution management, health management, diagnostics, and OTA. Include a decision table for when to use Classic versus Adaptive.

Create a problem-pattern library at book/07-problem-patterns/README.md and add at least 5 body-domain examples using this structure:
Problem ID, Domain, Symptoms, Context, Root Cause, Detection, Solution, Verification, Prevention, Affected Versions.

Create an ADR folder with at least 3 architecture decision records:
ADR-001 Domain-based repository taxonomy.
ADR-002 Separate requirements, scenarios, and design artifacts.
ADR-003 Body domain as the first deep-dive domain.

Use Mermaid for diagrams so GitHub renders them. Include:
- Domain context diagram.
- Body system context diagram.
- Door control state machine.
- Exterior lighting state machine.
- Seat memory sequence diagram.
- Zonal versus domain architecture comparison.

Update the root README.md with:
- Project purpose.
- Repository map.
- How to navigate the book.
- How to contribute a new domain.
- How to add a requirement, scenario, or problem pattern.
- Branch and PR workflow.
- Definition of done for a domain chapter.

Create CONTRIBUTING.md with:
- Branch naming.
- Commit message style.
- PR checklist.
- Review checklist.
- Requirement ID rules.
- Diagram rules.
- Changelog expectations.

Definition of done for this task:
- All new folders and files exist.
- Every domain has a README.
- Body has at least 9 detailed function pages.
- Each body function page has requirements, scenarios, a state machine, diagnostics, and failure modes.
- The traceability matrix exists and contains example links.
- At least 5 problem patterns exist.
- At least 3 ADRs exist.
- Mermaid diagrams render without syntax errors.
- Root README and CONTRIBUTING are updated.
- No existing content is deleted.
- All changes are committed on the branch research/domain-taxonomy-and-body.

Before writing, inspect the existing repository structure and reuse existing naming conventions where possible. After writing, produce a summary of files created, files modified, assumptions made, and recommended next steps.
```

If you connect GitHub through the Connectors page, I can inspect the actual repository and turn this into a concrete branch and PR plan.