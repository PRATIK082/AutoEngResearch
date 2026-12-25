---
id: DE_BODY_FEATURES
title: "Body Feature Engineering — Lighting, Access, Closures, Mirrors and Seats"
type: feature-reference
summary: "Worked engineering decomposition for common Body domain features and their scenarios, states, ECU allocation and verification."
layer: swc-application
tags: [domain/body-comfort, process/requirements, process/validation]
platform: [AUTOSAR Classic]
status: draft
confidence: engineering-reference
related: [G2_vehicle_domains, G5_domain_deep_dive]
last_reviewed: "2026-12-22"
---

# Body Feature Engineering — Lighting, Access, Closures, Mirrors and Seats

Examples and IDs in this file are engineering illustrations, not OEM requirements or universal vehicle behaviour.

## 1. Lighting and signalling

**Exterior families:** low/high beam, DRL, position/parking, turn, hazard, stop/brake, reverse, front/rear fog, cornering, adaptive/matrix and welcome/goodbye.

**Interior families:** dome/room, map/reading, footwell, vanity, glovebox, luggage, ambient strips, illuminated switches and dimming/fade.

### Logical architecture

~~~mermaid
flowchart TD
    A[Driver switches and stalks] --> D[Lighting request manager]
    B[Vehicle state: ignition, speed, reverse, brake] --> D
    C[Ambient/rain/camera context] --> E[Automatic and adaptive logic]
    E --> D
    D --> F[Mode arbitration and interlocks]
    F --> G[Front lamp controller]
    F --> H[Rear lamp controller]
    F --> I[Interior light controller]
    G --> J[LED drivers and lamp loads]
    H --> K[Rear lamp loads]
    I --> L[Cabin light outputs]
    J --> M[Current/temperature/fault feedback]
    K --> M
    L --> M
    M --> N[Diagnostic manager and vehicle status]
    N --> O[Cluster/service/gateway]
~~~

### Functional decomposition

| Function | Responsibility | Inputs | Outputs/status |
|---|---|---|---|
| Request capture | Read stalk, switch, HMI and authorised remote requests | Switches, vehicle mode | Normalised request |
| Automatic decision | Select permitted automatic mode | Ambient sensor, wiper context, vehicle mode | Auto request and validity |
| Arbitration | Resolve manual, automatic, hazard and vehicle requests | Requests and priority policy | Selected mode |
| Lamp command | Convert mode to per-lamp commands | Mode, variant coding | Lamp output request |
| Lamp driver | Drive passive or smart lamp | Command, load state | Current/enable/PWM |
| Monitoring | Detect electrical/thermal issues | Current, voltage, temperature, driver status | Fault/derated state |
| Status reporting | Separate command from actual/inferred status | Command, feedback, diagnostic state | Cluster/service/gateway status |

### State model

~~~mermaid
stateDiagram-v2
    [*] --> Initialising
    Initialising --> Off: Inputs valid / checks complete
    Initialising --> Degraded: Critical input or driver fault
    Off --> Auto: Auto selected
    Off --> Manual: Manual selected
    Auto --> Manual: Driver override
    Manual --> Auto: Override released / auto enabled
    Auto --> Degraded: Sensor validity lost
    Manual --> Degraded: Output fault
    Auto --> Off: Mode disabled / vehicle state
    Manual --> Off: Mode disabled / vehicle state
    Degraded --> Off: Shutdown policy
~~~

### Illustrative requirements

| ID | Requirement example | Verification |
|---|---|---|
| BODY-LGT-SYS-001 | Lighting request manager converts each supported driver input into a defined logical request and preserves input validity. | Truth-table and invalid-input tests |
| BODY-LGT-SYS-002 | Lighting controller arbitrates simultaneous requests according to the approved priority table for the selected variant. | Pairwise/multi-request tests |
| BODY-LGT-SYS-003 | Automatic lighting uses only valid ambient data and applies configured hysteresis near a mode boundary. | Boundary, noise, sensor dropout |
| BODY-LGT-SYS-004 | Controller distinguishes commanded lamp state from confirmed or inferred status. | Driver feedback and network status |
| BODY-LGT-SYS-005 | On configured lamp-driver fault, diagnostic owner reports mapped event and executes defined degraded response. | Open/short/over-temperature injection |
| BODY-LGT-SYS-006 | Courtesy sequence terminates according to power-management and energy-protection policy. | Timeout, low voltage, sleep-current |

### Lighting scenario matrix

| Scenario | Design questions |
|---|---|
| Manual low/high beam | Debounce, priority, high-beam eligibility and telltale |
| Automatic light threshold | Hysteresis, filtering, validity and transition delay |
| Tunnel / rapid light change | Prevent mode chatter; define stability and delay |
| Hazard with turn request | Priority, synchronisation and feedback |
| Brake and turn simultaneous | Correct lamp-segment arbitration for topology and market |
| Reverse selected | Reverse-state validity and lamp status |
| Lamp open/short | Fault qualification, DTC/event, fallback and service |
| LED over-temperature | Derating, partial function, status and recovery |
| Ambient sensor invalid | Defined fallback; no assumed darkness/daylight |
| Low battery / sleep | Courtesy time limit and wake-up budget |
| ECU reset / update | Safe output default and no spurious flashes |
| Lamp absent in variant | No false DTC or invalid output command |

### Candidate allocation

Stalk/switch acquisition may be in BCM or steering-column electronics; vehicle states may come from powertrain/chassis; automatic sensing may be local or fused; arbitration may be BCM, lighting ECU or zonal controller; lamp driver diagnostics should be close to the electrical driver; cluster indication is through an owned interface. These are alternatives, not a fixed topology.

### Diagnostics and verification

Where supported by hardware, distinguish open-load, short-circuit, over-current, over-temperature, supply fault, smart-lamp communication loss, sensor invalidity and command/status mismatch. Verify requirements, variant/configuration, unit logic, SIL/vECU, HIL I/O and supply, network failures, thermal/current limits and vehicle/regulatory performance. Do not assume a driver can detect every physical lamp failure.

## 2. Access and central locking

**Functional chain:** credential / remote / interior switch / passive-entry request → authentication and vehicle-state checks → lock policy/arbitration → actuator command → latch feedback → vehicle status / alarm / diagnostic event.

Possible subsystems: RF receiver or smart key, door-handle sensors, immobiliser/start authorisation, central locking controller, latch actuators, door-ajar switches and theft deterrence.

**Scenarios:** valid/invalid/expired key; lock request while door/hood/tailgate open; repeated requests; vehicle moving/parked/charging/service; child-lock operation; latch command without confirmation; low supply; actuator stall; network loss; ECU restart; remote request while asleep; alarm arming/disarming and service override.

Authentication, lock policy, actuator drive and physical latch confirmation are separate responsibilities. Do not report “locked” solely because a command was sent.

## 3. Power windows and anti-pinch

**Functional chain:** switch interpretation → movement request → inhibit checks → motor command → position/speed/current observation → obstruction strategy → validated stop/reverse/degraded action → status and diagnostics.

Scenarios: manual and express up/down; switch bounce/stuck switch; obstruction during close; position initialisation lost; motor stall; driver over-temperature; supply dip; reset during motion; child-lock inhibit; remote/rain close; feature absent in a variant.

Anti-pinch is safety-relevant in many contexts. Use the vehicle's risk assessment, applicable regulations and validated sensing/response concept. This example is not a production algorithm.

## 4. Doors and powered closures

| Feature | Logical functions | Sensors / feedback | Actuators | Key scenarios |
|---|---|---|---|---|
| Door latch/lock | Request arbitration, lock policy, latch status | Door-ajar, latch position | Lock actuator | Open door, low voltage, latch mismatch |
| Soft-close | Latch stage, pull-in control, timeout | Latch/striker/motor feedback | Pull-in motor | Obstruction, partial latch, overcurrent |
| Power sliding door | Interlock, motion state machine, obstruction | Position, edge, obstacle, speed | Motor/clutch | Obstruction, incline, override, power loss |
| Tailgate/liftgate | Release, movement, height memory, obstruction | Latch, position, hands-free sensor | Spindle/motor/latch | Low ceiling, obstacle, latch fault, low battery |
| Powered frunk/bonnet where fitted | Access policy and interlocks | Latch/position | Release or powered actuator | Vehicle mode, service, closure confirmation |

Define manual override, emergency release, motion inhibit, obstacle response, end-stop, diagnostic event and reset recovery for each powered closure.

## 5. Mirrors

Feature set: power horizontal/vertical adjust, fold/unfold, heating/defogging, reverse dip/restoration, memory, indicator/repeater, puddle light, auto-dimming coordination and blind-spot warning indicator integration.

**Scenarios:** driver adjusts while reverse dip is requested; fold request while moving; motor end-stop/stall; memory invalid after power loss; heater request under energy limits; blind-spot warning active while indicator fails; mirror absent in a variant.

Keep blind-spot detection separate from the mirror's display/indicator function. Include data validity and fault status.

## 6. Seats: position, memory, lumbar, heating, ventilation and massage

**Functional decomposition:** user/profile request → vehicle-state and relevant permission checks → comfort-mode arbitration → motors/lumbar → thermal control → massage pattern and bounded runtime → position/temperature/current monitoring → status/diagnostics and memory.

### Massage scenario set
- Driver selects a pattern/intensity from HMI or seat switch.
- User changes pattern while active.
- Vehicle mode changes to drive, sleep or shutdown.
- Session timer expires.
- Actuator/pressure element fails.
- Seat temperature exceeds validated limit.
- Low supply triggers energy load reduction.
- Seat memory recall occurs while massage is active.
- Seat ECU is replaced or variant coding changes.
- Communication is lost.

Massage is a comfort function; do not make therapeutic/medical claims. Define patterns, intensity bounds, timeout, thermal supervision, power policy, feedback and fault response.

### Conceptual seat-comfort state machine

~~~mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Requested: User selects mode
    Requested --> Active: Permissions valid / actuator ready
    Requested --> Inhibited: Permission or supply unavailable
    Active --> Active: Pattern or intensity change
    Active --> Completed: Session timer expires
    Active --> Derated: Thermal or energy limit
    Active --> Fault: Actuator or sensor fault
    Derated --> Active: Recovery criteria met
    Derated --> Completed: Session ends
    Inhibited --> Idle: Request removed
    Fault --> Idle: Fault cleared / restart permitted
    Completed --> Idle
~~~

Seat motion, occupancy and restraint interaction require a separate vehicle-specific safety analysis.

## 7. Cross-feature arbitration

| Conflict | Design question |
|---|---|
| Mirror reverse dip vs manual adjustment | Does driver input override dip? How is prior position restored? |
| Seat memory vs manual movement | What cancels recall? Is partial position stored? |
| Massage vs low battery | Which comfort loads reduce first and how is user informed? |
| Express close vs anti-pinch | What is validated obstruction strategy and command precedence? |
| Remote lock vs door ajar | Does request fail, partially execute or return distinct status? |
| Powered tailgate vs obstacle | Which sensors are authoritative and how is manual recovery handled? |

## 8. Suggested ECU ownership

| Function | Candidate owner | Notes |
|---|---|---|
| Global vehicle state/access policy | BCM | Only if assigned by architecture |
| Door-local window/latch | Door ECU | Local motor and latch feedback |
| Mirror motor/heater | Door ECU / mirror electronics | ADAS warning source remains separate |
| Seat position/comfort | Seat ECU | Local motors and retained position data |
| Tailgate/roof motion | Dedicated ECU / zonal node | Local sensing and motion protection |
| HMI/profile request | Cockpit/profile service | Request source, not necessarily actuator authority |
| Diagnostics | Local ECU + gateway routing | Define one event owner and service path |

## 9. Verification
State transition and arbitration; switch/sensor debounce and boundaries; HIL motor load/stall/supply; approved anti-pinch validation; wake/sleep/current; network loss/reset; thermal derating; variant coding; service replacement; diagnostic and cross-domain regression.

---
See [Body index](README.md) · [Engineering method](../ENGINEERING_METHOD.md) · [Cross-domain scenarios](../CROSS_DOMAIN_SCENARIOS.md)
