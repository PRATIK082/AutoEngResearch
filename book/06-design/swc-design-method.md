# SWC Design Method: From ECU to Software Components and Working Concepts

This page is the method guide for turning an ECU allocation into software components (SWCs), specifying their behaviour and internals, describing the ECU's working concept, and mapping all of it to V-Model artifacts. The reusable page shapes are [templates/ecu-template.md](../../templates/ecu-template.md), [templates/swc-template.md](../../templates/swc-template.md) and [templates/use-case-template.md](../../templates/use-case-template.md); the validator-checked shapes are the V-Model templates (`../../.specify/extensions/v-model/templates/`, local-only).

Terms: an **ECU** is an electronic control unit (for example `ECU-BODY-BCM`); an **SWC** is a software component (`SWC-<ECU>-<NAME>`, for example `SWC-BCM-LIGHT`); a **runnable** is an AUTOSAR code entity invoked by the Runtime Environment (RTE); a **working concept** is this repository's label for the ECU-level description of power, pins/interfaces, startup/shutdown, diagnostics and safety behaviour (not an ISO 26262 or ASPICE work-product name); a **V-Model artifact** is a file under `specs/NNN-feature/v-model/`.

## 1. Scope and inputs

| | Content | Where it lives |
|---|---|---|
| Inputs | Domain functions, requirement records, scenarios, interfaces | [book/02-domains/](../02-domains/), first deep dive [body](../02-domains/body/) (functions, [requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md), [scenarios](../05-scenarios/README.md)) |
| Inputs | Platform constraints: Classic vs Adaptive AUTOSAR, OS/hypervisor, diagnostics, OTA | [book/03-platform/](../03-platform/) (for example [diagnostics](../03-platform/diagnostics/README.md)) |
| Inputs | ECU candidates and boundaries | [ecus/](../../ecus/) (for example `ecus/bcm/`, `ecus/door-module/`, `ecus/zone-controller/`) |
| Outputs (handbook layer) | `ecus/<ecu>/README.md`, `architecture.md`, `swcs/<name>.md`, `requirements-trace.md`, and for deep-dive ECUs `design.md` and `working-concept.md` | playbook section 7 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) |
| Outputs (V-model layer) | `system-design.md` (`SYS`), `architecture-design.md` (`ARCH`), `module-design.md` (`MOD`), `hazard-analysis.md` (`HAZ`) and paired test artifacts | [v-model-and-spec-kit.md](v-model-and-spec-kit.md) |

The method in one sentence: allocate each requirement to an ECU, then to cohesive SWCs; give every SWC explicit ports, states and failure behaviour; refine each module into four design views; and describe how the ECU actually behaves in the vehicle (power, pins, startup/shutdown, diagnostics, safety). Everything is then traceable through IDs to paired tests.

```mermaid
flowchart TD
    FEAT["Vehicle feature<br/>example: walk-away locking"] --> FUNC["Domain function page<br/>book/02-domains/body/"]
    FUNC --> BREQ["Handbook requirement<br/>REQ-BODY-DOOR-014"]
    BREQ --> ALLOC["ECU allocation<br/>ECU-BODY-BCM"]
    ALLOC --> SWC["SWC allocation<br/>SWC-BCM-NAME"]
    SWC --> SWREQ["SWC requirement and use case<br/>REQ-ECU-SWC-NNN, UC-ECU-SWC-NNN"]
    SWREQ --> VDES["V-model design<br/>SYS-NNN, ARCH-NNN, MOD-NNN"]
    SWREQ --> VTEST["V-model tests<br/>ATP, STP, ITP, UTP with paired scenarios"]
    VDES --> TRACE["traceability-matrix.md"]
    VTEST --> TRACE
```

## 2. Allocation: From Functions to ECUs and SWCs

Allocation is an engineering decision that must be recorded with its rationale, because it fixes ASIL context, interfaces, timing and supplier boundaries. The steps are:

1. **Start from a requirement, not a component name.** Take a handbook requirement (for example `REQ-BODY-DOOR-014`, walk-away locking, ASIL QM, source `StR-BODY-ACCESS-003`) and its scenarios. A function page that belongs to the body domain must be traceable to at least one `REQ-BODY-*` and one `SCN-BODY-*` (playbook section 7 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).
2. **Identify the sensing, decision and actuation chain** (switch/sensor -> decision owner -> actuator, plus network peers).
3. **Allocate to an ECU using explicit criteria** (table below). Record the chosen ECU and the rejected alternatives with the reason.
4. **Decompose the ECU into SWCs** using the cohesion and ownership rules in this section and section 3.
5. **Derive SWC requirements and use cases** (`REQ-<ECU>-<SWC>-NNN`, `UC-<ECU>-<SWC>-NNN`, `SCN-<ECU>-<SWC>-NNN`, `IF-<ECU>-<SWC>-NNN`) and link them upward to the `REQ-BODY-*` IDs and downward to verification.
6. **Formalize the feature** in `specs/NNN-feature/v-model/` when a validated Layer 2 baseline is needed, keeping the numbering independent and recording the source handbook IDs.

| Allocation criterion | Question to answer | Evidence expected |
|---|---|---|
| I/O proximity | Are the switches, sensors and loads wired to this ECU directly or over a private/network link? | Pin list, bus matrix, network signal list |
| Timing and determinism | Can the ECU meet the required latency, jitter and cycle time? | Timing requirement with source; task/runnable period; WCET analysis plan |
| Safety integrity | What ASIL do the allocated requirements carry, and does the ECU support the required safety mechanisms and FFI? | ASIL from HARA/hazard analysis; safe state; FFI argument |
| Network impact | Does allocation change bus load, signal latency or E2E protection? | Network/signal requirements (`REQ-IF-*`), timeouts, E2E coverage |
| Power modes | Does the function need to run in permanent supply (KL30), switched ignition (KL15), sleep or wake? | Power-mode table, wake sources, quiescent-current considerations |
| Reuse and variants | Is there an existing ECU/SWC to reuse or a variant/coding impact? | Variant coding requirement, reuse rationale |
| Security | Is the ECU externally reachable, and what access control or secure diagnostics are required? | TARA/security requirement reference (ISO/SAE 21434, UNECE R155) |
| Supplier and change ownership | Does allocation cross a supplier boundary, and who changes on a requirement change? | Architecture decision, ADR or open question |

**Allocation record template** (use on the ECU architecture page or in the feature's design notes):

| Function / requirement | ECU | SWC | ASIL | Rationale and alternatives considered | Network / I/O |
|---|---|---|---|---|---|
| `REQ-BODY-...` | `ECU-...` | `SWC-...` | QM / A-D | Why this ECU, why not another | Bus or pin |

**Granularity heuristics for SWC decomposition**

- One SWC has one cohesive reason to change; if a description needs "and" to state its purpose, consider splitting it.
- Keep decision/arbitration logic separate from low-level I/O or actuator driving where that improves reuse or testability. Drivers supplied by the basic software (BSW) or complex device drivers stay outside application SWCs.
- Give each output signal or actuator **one writer**; shared control is coordinated through ports, not by two SWCs driving the same output.
- Isolate functions with different safety integrity: memory or time partitioning and communication protection are easier when ASIL and QM code are not interleaved in one SWC (freedom from interference; ISO 26262-6 discusses FFI at the architectural level). Do not assume a mixed-ASIL SWC automatically meets FFI; record the argument.
- A safety mechanism (monitoring, plausibility check, watchdog supervision) should be architecturally independent of the function it monitors where the safety concept requires independence.
- Reuse favours SWCs aligned to a platform or supplier deliverable; latency favours fewer hops. Record the trade-off as an assumption or ADR.
- Do not split one state machine horizontally across SWCs without assigning clear ownership of the state (the classic "two masters of one state" defect).

**AUTOSAR facts behind the method.** In AUTOSAR Classic Platform, a software component communicates only through its ports, which are typed by port interfaces; `PPortPrototype` provides and `RPortPrototype` requires an interface. Sender-receiver interfaces pass data elements; client-server interfaces invoke operations. An atomic software component cannot be divided further and is mapped to a single ECU; its implementation consists of runnables that the RTE invokes cyclically or on events, and the RTE handles intra-ECU, inter-partition and inter-ECU communication ([AUTOSAR SWS RTE](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [AUTOSAR EXP VFB](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf), accessed 2026-12-25). For non-AUTOSAR ECUs (bare-metal, RTOS, Adaptive AUTOSAR applications), keep the same explicit port contract discipline even if the syntax differs.

## 3. SWC Responsibilities and Boundaries

Each SWC page follows the 11 sections of [templates/swc-template.md](../../templates/swc-template.md). Section 1 must state what the SWC does, which ECU it runs on, and - explicitly - what it does **not** do.

| Responsibility field | Content | Example (illustrative boundary) |
|---|---|---|
| Purpose | One paragraph: function and owner | Provide exterior lamp request arbitration for the BCM |
| Owns | Decisions, outputs and state for which this SWC is the single writer | Lamp request priority, low-beam/DRL state, lamp output commands |
| Does not own | Neighbouring responsibilities, to prevent overlap | Bulb/LED open-load detection hardware, wiper control, seat control |
| Inputs | Ports consumed, with validity and timeout handling | Light switch position, rain/light sensor status, vehicle speed validity |
| Outputs | Ports provided, with safe default | Lamp command with request state and validity |
| Modes and states | Mode dependencies (sleep, wake, low voltage) and safety state | Off, Standby, Active, Degraded, Fault |
| ASIL context | Highest ASIL of allocated requirements, or QM with rationale; FFI notes | QM for `REQ-BODY-DOOR-014` (confirm from hazard analysis for safety-related functions) |
| Upstream links | `REQ-BODY-*` IDs and `SCN-BODY-*` IDs from the handbook | At least one of each for a body-domain function |
| Derived requirements and use cases | `REQ-<ECU>-<SWC>-NNN`, `UC-<ECU>-<SWC>-NNN` | SWC requirement rows with ASIL, verification and scenarios |

**Bad vs good responsibility statements**

| Weak | Problem | Better |
|---|---|---|
| "The lighting SWC handles all lighting and body functions." | Unbounded, multiple reasons to change, ambiguous ownership | "The SWC arbitrates exterior lamp requests from switch, sensor and network inputs and provides lamp commands; it does not drive LEDs directly." |
| "The door SWC locks the doors." | Missing boundary: which inputs, which actuator, which fault behaviour | "The SWC evaluates lock/unlock requests and vehicle-speed/gear constraints and sends a lock command; the motor drive SWC owns latch motor current and stall detection." |
| "ASIL D door control." | ASIL is assigned to requirements/safety goals, not to a component name | State each requirement's ASIL from the hazard analysis, then note the SWC's highest allocated ASIL and FFI measures. |

## 4. Ports, Interfaces and Data Contracts

The SWC template defines two port tables: **Required Ports (inputs)** and **Provided Ports (outputs)**, each with columns `Port | Interface / Data Type | Provider (Consumer) | Period / Event | Notes`. Every port needs a typed contract.

| Contract element | Rule | Why it matters for verification |
|---|---|---|
| Name and ID | Stable port name; handbook interface record uses `IF-<ECU>-<SWC>-NNN` | Traceability to `REQ-IF-*` and interface tests |
| Direction and kind | Required vs provided; sender-receiver (data) or client-server (operation); event or cyclic | Maps to AUTOSAR RPort/PPort and RTE semantics |
| Data type and range | Type, width, signedness, unit, resolution, offset, valid range, sentinel values | Boundary value analysis and equivalence partitioning |
| Timing | Period or event trigger; sender deadline; receiver timeout | Timeout tests and fault reaction timing |
| Validity and quality | Valid flag, aging counter, sequence counter; behaviour on invalid/stale data | Fault injection scenarios |
| Initial and safe value | Value before first valid update and in fault/sleep | Startup tests and safe-state checks |
| Protection | End-to-end protection where the signal is safety-related (CRC, alive counter, timeout); authentication where the security concept requires it | E2E fault injection (corruption, repetition, loss, delay) |
| Calibration/configuration | Parameter or variant coding that changes the contract | Configuration and variant tests |

**AUTOSAR mapping.** A provided port is a `PPortPrototype`; a required port is an `RPortPrototype`; the port is typed by a port interface that defines sender-receiver data elements or client-server operations. The RTE implements the communication and scheduling contract, so the port table is the human-readable counterpart of the SWC's port and internal-behaviour description ([AUTOSAR SWS RTE](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), accessed 2026-12-25).

**Illustrative port row (placeholder names; values illustrative)**

| Port | Interface / Data Type | Provider / Consumer | Period / Event | Notes |
|---|---|---|---|---|
| `P-LAMP_REQ` (required) | `srLampRequest_t` (enum request, validity flag) | `SWC-BCM-MODE` / this SWC | Cyclic 20 ms (illustrative) | Invalid or stale after 3 cycles -> safe default Off (illustrative) |
| `P-LAMP_CMD` (provided) | `srLampCmd_t` (enum mode, validity flag, alive counter) | This SWC / lamp output SWC | On change, max age 60 ms (illustrative) | Safe default Off; missing alive-counter increment ignored |

**Interface review checklist**

- Every input has a provider and every output has at least one consumer; no port is unconnected without a stated reason.
- Each safety-related signal either carries E2E protection or has a documented argument why the interface cannot corrupt it; ring the hazard or requirement ID.
- Timeouts, debounce and invalid-value behaviour are stated in the contract, not only in code.
- Units and ranges are explicit; no raw magic values.
- Ports match the ECU's network/pin constraints; the interface is listed on both sides (provider and consumer pages).

## 5. Behaviour: State Machines and Sequences

Behaviour is specified at two levels: the SWC state machine (what modes exist and what triggers transitions) and sequence diagrams (how a request flows across participants, including the RTE or bus and the actuator).

### 5.1 State machine method

1. List states as nouns or adjectives (`Init`, `Standby`, `Active`, `Degraded`, `Fault`); define the initial state and any terminal/reset behaviour.
2. For each state record outputs, entry/exit actions and invariants (what must be true, including safe output values).
3. Define events and guards; state explicitly which events are ignored in which state and where they are logged or counted.
4. Define fault transitions and the **safe state**; tie the fault reaction time to a requirement with a source or mark it *(illustrative)*.
5. Define recovery: automatic healing, latch-until-reset, or requiring a power cycle; tie to diagnostic healing.
6. Keep the Mermaid diagram consistent with the state table in the SWC/module design; every state in the diagram must exist in the design text and vice versa.

```mermaid
stateDiagram-v2
    [*] --> Init
    Init --> Standby: init complete
    Standby --> Active: request valid
    Active --> Degraded: recoverable fault
    Degraded --> Active: fault healed
    Active --> Fault: critical fault
    Degraded --> Fault: critical fault
    Fault --> Init: reset
```

| State | Outputs / safe values | Key transitions | Notes |
|---|---|---|---|
| `Init` | Outputs at safe default | To `Standby` after self-test and first valid inputs | Fail to safe state on failed self-test |
| `Standby` | Outputs off or standby values | To `Active` on valid request and prerequisites | Wake/sleep handling |
| `Active` | Commanded outputs | To `Degraded` on recoverable fault; to `Fault` on critical fault | Normal operation |
| `Degraded` | Restricted outputs (limp-home) | Back to `Active` on healing; to `Fault` on escalation | Degradation must be specified per requirement |
| `Fault` | Safe values, outputs disabled or limp-home per safety concept | To `Init` only on reset or qualified recovery | DTC stored; see section 7.4 |

### 5.2 Sequence diagram method

Use a sequence diagram for each critical interaction (request to actuation, startup handshake, diagnostic routine, fault reaction). Show timeouts and invalid responses as messages or notes; keep participants to the SWCs, RTE/bus and hardware actually involved.

```mermaid
sequenceDiagram
    participant IN as Switch or sensor
    participant SWC as SWC
    participant RTE as RTE or bus
    participant ACT as Actuator
    IN->>SWC: request event
    SWC->>SWC: validate input and state
    SWC->>RTE: command with validity
    RTE->>ACT: drive output
    ACT-->>RTE: feedback status
    RTE-->>SWC: feedback status
    SWC->>SWC: update state and diagnostics
```

Diagram rules for this repository: quote labels that contain spaces or punctuation; do not use `%%{init: ...}%%`, custom fonts or HTML blocks; inside `stateDiagram-v2` avoid parentheses and colons in transition labels; keep flowcharts to roughly 25 nodes or fewer; validate every diagram ([notation and conventions](../00-front-matter/notation-and-conventions.md)).

## 6. Module Design Views

In the V-Model, **module design** (`module-design.md`, `MOD-NNN`) is the lowest design level and is paired with unit tests (`unit-test.md`, `UTP`/`UTS`). Each `MOD-NNN` decomposes one or more `ARCH-NNN` architecture elements and has four mandatory views (module-design-template.md (`../../.specify/extensions/v-model/templates/module-design-template.md`, local-only), v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only)).

| View | Required content | Quality test | Typical failure |
|---|---|---|---|
| **Algorithmic / Logic View** | Pseudocode in a fenced code block tagged `pseudocode`: typed parameters and return type, explicit branches, loops, guards and return values. For `[EXTERNAL]` modules, wrapper configuration logic only. | Can a developer implement it line by line without guessing? Does every branch map to a test case? | Prose instead of pseudocode; hidden else branch; vague "handle error" step |
| **State Machine View** | `stateDiagram-v2` with all states and transitions for stateful modules; stateless modules use the explicit bypass phrase `N/A - Stateless` | Every transition has a trigger and a test; no unreachable state | Diagram contradicts the state table or omits fault transitions |
| **Internal Data Structures** | Typed structs, enums, constants, units, ranges, initialization, invariants, buffer sizes and memory budget | Range and unit checks; boundary values are derivable | Untyped variables, missing units, no initialization policy |
| **Error Handling & Return Codes** | Table of error condition, return code/exception, referenced interface contract, reaction (safe state, retry, degrade, log/DTC) | Every failure mode has a defined reaction traceable to a requirement | Silent failure, generic error code with no reaction, contract mismatch |

**Skeleton of a module entry** (from the template; remove template comments and fill every view):

```markdown
### Module: MOD-001 (LampRequestArbiter)

**Parent Architecture Modules**: ARCH-001
**Target Source File(s)**: `src/lighting/LampRequestArbiter.c`

#### Algorithmic / Logic View
(pseudocode block)

#### State Machine View
(stateDiagram-v2 or "N/A - Stateless")

#### Internal Data Structures
(structs, enums, constants, ranges)

#### Error Handling & Return Codes
(condition | code | contract reference | reaction)
```

**Special tags and derived modules** (from the template and coverage validator)

- `[EXTERNAL]` modules are wrappers for third-party or hardware-facing code: document wrapper configuration only and they are bypassed for unit-test coverage checks.
- `[CROSS-CUTTING]` architecture parents (logging, diagnostics, configuration) are validated across dependent modules and are tested normally.
- Modules not traceable to an `ARCH-NNN` must be marked `[DERIVED MODULE: description]` with a justification; derived modules still follow the four views.
- Stateless modules bypass the state-diagram requirement with a phrase matchable by `(?i)N/?A.*Stateless` (for example `N/A - Stateless`).

**ISO 26262 overlay for module design.** With `domain: iso_26262` the extension adds ASIL-dependent complexity limits and MISRA C:2012 / MISRA C++:2023 compliance with deviation records, memory management constraints (for example dynamic allocation forbidden after initialization at ASIL C/D), provable loop bounds, and single-entry/single-exit rules for ASIL C/D (see [v-model-and-spec-kit.md](v-model-and-spec-kit.md)). These overlay values are tool policy; the normative requirements come from the project's ISO 26262-6 safety plan.

## 7. Working Concept Design

A deep-dive ECU adds `design.md` and/or `working-concept.md` next to its `README.md` and `architecture.md` (playbook section 7 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)). The working concept answers: **how does this ECU and its SWCs actually operate in the vehicle, and what evidence will prove it?** If an ECU does not have separate files, keep the content in `architecture.md` and the SWC pages rather than omitting it.

### 7.1 Power Budget and Power Modes

Describe every power mode and its consumers; all numeric values need a datasheet/OEM source or an explicit *(illustrative)* marker (constitution Principle I (`../../.specify/memory/constitution.md`, local-only)).

| Element | What to specify | Evidence / verification |
|---|---|---|
| Power modes | Off, sleep/standby, run, and any retained or wake state; entry/exit conditions | Mode state machine on `architecture.md`; power-mode test |
| Supply terminals | Permanent supply and switched ignition (the ECU template uses KL30/KL15 terminology); reverse-polarity and jump-start conditions from the OEM spec | Pin list; electrical test |
| Quiescent current | Sleep current budget and main contributors; wake sources allowed to draw current | Bench measurement; analysis |
| Operating load budget | Per-rail and per-load current (valves, motors, lamps, transceivers), peak/inrush and average | Datasheet arithmetic and bench measurement |
| Thermal and low-voltage | Thermal limits; cold-crank / brown-out behaviour and safe output states | Analysis; voltage sweep test |
| Safe defaults | Output state during reset, undervoltage, sleep and fault | Fault-injection test |

Template table: `| Rail or load | Mode | Budget | Source or (illustrative) | Verification |`.

### 7.2 Pins, Interfaces and Hardware-Software Interface

The pin/interface plan connects hardware knowledge to software ports; it is also an ISO 26262 input, because the hardware-software interface (HSI) specification is a prerequisite for software unit design and verification (ISO 26262-6:2018 references the refined HSI specification in Clause 6.5.2 and Clause 9.3.1) ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-25).

| Pin / channel | Direction | Electrical type | Signal or SWC port | Interface ID | Safe state | Notes |
|---|---|---|---|---|---|---|
| `...` | In / Out | Digital input, high-side/low-side driver, PWM, ADC, wake input, CAN FD/LIN/Ethernet, private link | `P-...` or `IF-...` | `REQ-IF-*` if applicable | Off / high-Z / pull-down | Debounce, diagnosis, clamping |

Cover: sensor supply and measurement (ADC reference, tolerance), actuator drive type and diagnostics (open load/short detection where supported by hardware), wake inputs, bus transceivers, private links (for example to a smart actuator), debug/programming access (protect in production), and grounding/shielding notes. Each pin/interface entry should agree with the SWC port tables and the network signal matrix.

### 7.3 Startup and Shutdown

Describe the ordered sequence and the requirements that bound it; any timing target must be sourced from an OEM requirement or marked *(illustrative)*.

| Phase | Typical steps to specify | Requirement and verification |
|---|---|---|
| Power-on / reset | Reset cause capture; ensure outputs are safe before software takes control; self-tests (RAM/ROM, watchdog, supply check) | Safe-state test at reset; self-test coverage analysis |
| Basic software start | Startup of OS, BSW, RTE and communication stack; bus wake/sleep synchronisation | Startup timing measurement (source threshold) |
| SWC initialisation | `Init` state, first valid input acquisition, plausibility of initial values, ready indication | Startup scenario; first-frame validity test |
| Wake | Wake sources, wake debounce, wake reason recording, fast-path vs full startup if required | Wake latency measurement; quiescent-current measurement |
| Shutdown / sleep | Finish actuation into safe state, persist non-volatile data, stop communication, enter low-power mode | Shutdown sequence test; NVM integrity check |
| Undervoltage / brown-out | Thresholds, reset behaviour, output disable, recovery hysteresis | Voltage sweep and brown-out test |
| Update / rollback | OTA or diagnostic flash path, why programming is blocked while driving, rollback on failed update | Update interruption and rollback test |

### 7.4 Diagnostics

Diagnostics is part of the working concept because it defines how failures are detected, stored, healed and reported. The service set is defined by ISO 14229-1 (UDS application layer); this repository's platform pages detail the services and the DTC lifecycle ([book/03-platform/diagnostics/uds-services.md](../03-platform/diagnostics/uds-services.md)).

| Service ID | Service name | Typical use in an ECU |
|---|---|---|
| `0x10` | DiagnosticSessionControl | Enter default, programming or extended session |
| `0x11` | ECUReset | Hard/soft reset; test reset handling and safe outputs |
| `0x14` | ClearDiagnosticInformation | Clear DTC group and associated snapshot data |
| `0x19` | ReadDTCInformation | Read DTC status and snapshots |
| `0x22` | ReadDataByIdentifier | Read identification, live data, DTC status |
| `0x27` | SecurityAccess | Unlock protected services (know its limitations; `0x29` Authentication was added in ISO 14229-1:2020) |
| `0x28` | CommunicationControl | Enable/disable normal and network reception/transmission |
| `0x2E` | WriteDataByIdentifier | Write configuration or coding data |
| `0x2F` | InputOutputControlByIdentifier | Actuator test / substitute values |
| `0x31` | RoutineControl | Start/stop self-tests, erase memory, calibration routines |
| `0x34`-`0x37` | RequestDownload, RequestUpload, TransferData, RequestTransferExit | Flash programming data transfer sequence |
| `0x3E` | TesterPresent | Keep non-default session active |
| `0x85` | ControlDTCSetting | Enable/disable DTC storage during development or test |

**DTC record template** (at SWC or ECU level): `| DTC ID (example, J2012-aligned) | Title | Detection condition and debounce | Enabling conditions | Healing conditions | Freeze frame / extended data | UDS services | Linked requirement and scenario |`.

Rules for diagnostics design:

- Define each DTC's **set condition, debounce (counter/time), enabling conditions (voltage, power mode, session), healing/aging and storage priorities**, using illustrative marker for thresholds without a source.
- Link each DTC to at least one requirement (`REQ-*`) and scenario (`SCN-*`) that includes the diagnostic service and fault injection.
- State how faults interact with safe state: a diagnostic entry alone is not a safety mechanism; the fault reaction must be specified separately.
- The service table above is the common subset used in this repository; confirm the exact supported services and security rules in the diagnostic specification and platform pages ([uds-services.md](../03-platform/diagnostics/uds-services.md)).

### 7.5 Safety Mechanisms, Freedom from Interference and Degradation

- **Safety mechanisms** are Detection (for example plausibility check, CRC/E2E check, watchdog/alive supervision, RAM/ROM test), Prevention (input range check, write protection, redundant shutdown path) or Mitigation (degraded/limp-home mode, safe-state transition) (ISO 26262 overlay requirements.md (`../../.specify/extensions/v-model/commands/overlays/iso_26262/requirements.md`, local-only)). Each safety requirement is tagged `[MECHANISM: Detection]`, `[MECHANISM: Prevention]` or `[MECHANISM: Mitigation]` and inherits ASIL from the hazard analysis unless ASIL decomposition is applied with an independence argument.
- **Fault reaction time** from fault detection to safe state is a requirement attribute; state its source or mark it *(illustrative)*. The diagnostic coverage claim must be justified by analysis, not asserted.
- **Freedom from interference** covers spatial interference (memory partitioning, MPU/MMU), temporal interference (time-slicing, watchdog, execution budgets) and communication interference (message authentication/CRC, sequence counters) (ISO 26262 overlay system-design.md (`../../.specify/extensions/v-model/commands/overlays/iso_26262/system-design.md`, local-only)). Record each mixed-ASIL boundary and its isolation mechanism.
- **Safe state and degradation path.** A page that touches a safety goal must state the safe state and degradation path (constitution Principle II (`../../.specify/memory/constitution.md`, local-only)). Specify which outputs are forced to which value, what still works (limp-home), what is disabled and how the driver is informed (telltale, chime, message).
- **ASIL decomposition** (ISO 26262-9:2018 Clause 5) requires sufficient independence; record the decomposition (for example ASIL B(D) + ASIL B(D) for an ASIL D requirement) and the independence argument in `architecture-design.md` or the hazard analysis notes ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25).
- **Security.** For externally reachable ECUs, state the security controls that protect safety functions: authenticated diagnostics (`0x27`/`0x29`, access control), secure boot and secure update, message authentication where required, tamper/attack logging (ISO/SAE 21434, UNECE R155). Do not rely on SecurityAccess alone as a security boundary ([diagnostics platform page](../03-platform/diagnostics/README.md)).

| Failure / hazard | Safety mechanism | Type | Implements requirement | Fault reaction time (source or illustrative) | Verification |
|---|---|---|---|---|---|
| `HAZ-...` / failure mode | Mechanism name | Detection / Prevention / Mitigation | `REQ-...` | `... ms` *(illustrative)* unless sourced | Fault injection, HIL test, analysis |

### 7.6 Mapping ECU Pages to V-model Artifacts

The `ecus/` pages (handbook layer) and `specs/NNN-feature/v-model/` artifacts (feature layer) are two views of the same design at different precision. The table shows which page section feeds which artifact; identifiers never cross-walk by number, so record the source page/ID when formalizing a feature.

| `ecus/` page or section | Content | Primary V-model artifact | ID prefix | Notes |
|---|---|---|---|---|
| `ecus/<ecu>/README.md` sections 1-3 (role, variants, I/O and network) | ECU boundary, hardware classes, interfaces, power supply and wake sources | `system-design.md` (Decomposition, Interface, Data Design Views) | `SYS`, `REQ-IF-*` | Constraints (operating voltage, temperature, variants) become `REQ-CN-*` where relevant |
| `ecus/<ecu>/README.md` sections 4-7 (software architecture, power modes, safety/security, diagnostics) | Architecture overview, modes, safety/security, UDS services and DTC classes | `architecture-design.md` (Process/Interface Views), `hazard-analysis.md`, `requirements.md` | `ARCH`, `HAZ`, `REQ-*` | Safety mechanisms and FFI arguments belong here and in hazard analysis |
| `ecus/<ecu>/architecture.md` | SWC list and diagram, interface table, scheduling/memory, startup/shutdown | `architecture-design.md` (Logical, Process, Interface, Data Flow Views) and `system-design.md` (Interface View) | `ARCH`, `SYS` | Logical View rows need `Parent System Components`; Process View carries concurrency and startup/shutdown timing |
| `ecus/<ecu>/swcs/<name>.md` section 1-2 (purpose, responsibilities, ports) | SWC responsibility and port tables | `architecture-design.md` Interface View and `module-design.md` module boundary | `ARCH`, `MOD`, `REQ-IF-*` | Port contracts become interface test assertions (`ITP`) |
| `swcs/<name>.md` sections 3-4 (state machine, sequence) | Dynamic behaviour and interactions | `architecture-design.md` Process View; `module-design.md` State Machine View | `ARCH`, `MOD` | Synchronise state names with hazard-analysis operational states where relevant |
| `swcs/<name>.md` sections 5-6 (use cases, requirements) | `UC-<ECU>-<SWC>-NNN`, `REQ-<ECU>-<SWC>-NNN` | `requirements.md` (`REQ-*`), `acceptance-plan.md` (`ATP`/`SCN`) | `REQ`, `ATP`, `SCN` | Record the handbook SWC requirement ID as the source of the feature requirement |
| `swcs/<name>.md` section 7 (internal data and error handling) | State variables, counters, error detection/reaction table | `module-design.md` Internal Data Structures and Error Handling & Return Codes views | `MOD` | Every error row needs a reaction and a test in `unit-test.md` |
| `swcs/<name>.md` section 8 (scheduling and resources) | Task period, WCET budget, stack/heap, reentrancy | `architecture-design.md` Temporal and Execution Constraints; `system-test.md` resource usage tables | `ARCH`, `SYS` | Mark unsourced budgets *(illustrative)*; verify with analysis/measurement |
| `swcs/<name>.md` sections 9-10 (verification, traceability) | Unit/integration/HIL tests and upstream links | `unit-test.md`, `integration-test.md`, `system-test.md`; `traceability-matrix.md` | `UTP`, `ITP`, `STP` | Test procedures must trace to `MOD`/`ARCH`/`SYS` |
| `ecus/<ecu>/design.md`, `working-concept.md` | Power budget, pins/HSI, startup/shutdown, diagnostics, safety mechanisms, degradation | `system-design.md` Interface/Data Design Views; `architecture-design.md` Interface/Process Views; `hazard-analysis.md`; `requirements.md` constraints and safety requirements | `SYS`, `ARCH`, `HAZ`, `REQ-CN-*`, `REQ-IF-*` | Content that cannot be traced to a design element or requirement is a gap |
| `ecus/<ecu>/requirements-trace.md` | SWC requirement -> body requirement -> scenario -> test | `traceability-matrix.md` (feature) plus [handbook traceability matrix](../04-requirements/traceability-matrix.md) | all | The two matrices have different scope; see [traceability matrix](../04-requirements/traceability-matrix.md) |

```mermaid
flowchart LR
    NEED["StR-BODY-ACCESS-003"] --> BREQ["REQ-BODY-DOOR-014"]
    BREQ --> SWREQ["SWC requirement<br/>REQ-ECU-SWC-NNN"]
    SWREQ --> SPEC["Feature requirements.md<br/>REQ-001"]
    SPEC --> ATP["ATP-001-A and SCN-001-A1"]
    SPEC --> SYS["SYS-001"]
    SYS --> ARCH["ARCH-001"]
    ARCH --> MOD["MOD-001"]
    MOD --> UTP["UTP-001-A and UTS-001-A1"]
    ATP --> MATRIX["traceability-matrix.md"]
    UTP --> MATRIX
```

The `SPEC --> SYS`, `SYS --> ARCH` and `ARCH --> MOD` links are schematic: they are recorded through the parent fields (`Parent Requirements`, `Parent System Components`, `Parent Architecture Modules`), not through matching numbers. The worked body-domain trace is maintained in [book/04-requirements/traceability-matrix.md](../04-requirements/traceability-matrix.md).

## 8. ASPICE Traceability and ISO 26262 Work Products

The mappings below show where this repository's design pages and V-Model artifacts can serve as evidence. They are **alignment maps**, not a capability-level assessment or a complete safety case; assessors confirm the actual process, competence, tool qualification and independence.

### 8.1 Automotive SPICE 4.0 alignment

Automotive SPICE PAM 4.0 (VDA QMC, released 2023-11-29) defines the software engineering processes SWE.1 Software Requirements Analysis, SWE.2 Software Architectural Design, SWE.3 Software Detailed Design and Unit Construction, SWE.4 Software Unit Verification, SWE.5 Software Component Verification and Integration Verification, and SWE.6 Software Verification ([Automotive SPICE PAM 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf), accessed 2026-12-25).

| Process | Purpose (short) | Repository evidence | Notes |
|---|---|---|---|
| SWE.1 Software Requirements Analysis | Establish structured, analyzed software requirements consistent with system requirements and architecture | [requirements-engineering.md](requirements-engineering.md), `requirements.md`, handbook requirement records, `ecus/<ecu>/swcs/*.md` requirement tables | Bidirectional traceability to system requirements and architecture is an explicit SWE.1 outcome |
| SWE.2 Software Architectural Design | Establish analyzed static and dynamic aspects of the software architecture consistent with requirements | `architecture-design.md` (Logical, Process, Interface, Data Flow Views), `system-design.md`, `ecus/<ecu>/architecture.md`, working concept | SWE.2 base practices separate static aspects (components, interfaces, relationships) and dynamic aspects (behaviour, modes, concurrency) |
| SWE.3 Software Detailed Design and Unit Construction | Detailed design consistent with architecture and construction of units | `module-design.md` (four views), SWC pages sections 7-8, source files | Traceability from code to detailed design and requirements is expected |
| SWE.4 Software Unit Verification | Verify units against the detailed design | `unit-test.md` (`UTP`/`UTS`), SWC section 9 | White-box techniques; strict isolation in unit tests |
| SWE.5 Software Component Verification and Integration Verification | Verify components against architecture and integrated elements against architecture and detailed design | `integration-test.md` (`ITP`/`ITS`), interface tests, HIL/SIL plans | Interface contracts, data flow, fault injection |
| SWE.6 Software Verification | Verify integrated software against software requirements | `system-test.md` (`STP`/`STS`), `acceptance-plan.md` (`ATP`/`SCN`) | End-to-end and requirement-based tests |

### 8.2 ISO 26262 work products (software level)

Clause references are to ISO 26262:2018 editions: Part 3 Clause 6 (HARA), Part 6 Clauses 6-11 (software requirements, architectural design, unit design and implementation, unit verification, software integration and verification, testing of embedded software) and Part 9 Clause 5 (ASIL decomposition), Clause 7 (dependent failures) and Clause 8 (safety analyses) ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25).

| ISO 26262 area | Typical work product | Repository artifact(s) | Gap or caution |
|---|---|---|---|
| Part 3 Clause 6 - HARA | Hazard analysis and risk assessment, safety goals with ASIL | `hazard-analysis.md` (`HAZ`, operational states, mitigations); handbook failure-mode pages | The overlay's "HARA" prompt supports the analysis; the item definition and safety goals also need dedicated review |
| Part 6 Clause 6 - Software safety requirements | Software safety requirements specification including HSI | `requirements.md` with `[ASIL x]`, `[DERIVED]`, `[MECHANISM: ...]` tags; SWC requirement tables | HSI refinements (Clause 6.5.2) appear in the working concept and interface views |
| Part 6 Clause 7 - Software architectural design | Software architecture specification, safety mechanisms, FFI | `system-design.md`, `architecture-design.md` (static/dynamic views, Safety Integrity Decomposition), `ecus/<ecu>/architecture.md` | The overlay adds FFI, Restricted Complexity and safety-mechanism tables |
| Part 6 Clause 8 - Software unit design and implementation | Software unit design specification, implemented units | `module-design.md` (four views, pseudocode), SWC pages, source code | Coding-guideline compliance and deviations need tool evidence |
| Part 6 Clause 9 - Software unit verification | Software unit verification specification and results | `unit-test.md` (`UTP`/`UTS`); MC/DC and fault-injection tables from the overlay | Test results ingestion and audit reports are separate helper scripts; execution evidence must still be recorded |
| Part 6 Clause 10 - Software integration and verification | Integration strategy, integration verification specification and results | `integration-test.md` (`ITP`/`ITS`), Process/Interface Views, SIL/HIL compatibility and resource contention sections | Integration order and target-environment differences need explicit review |
| Part 6 Clause 11 - Testing of the embedded software | Embedded software test specification and results | `system-test.md` (`STP`/`STS`), `acceptance-plan.md` (`ATP`/`SCN`), HIL/vehicle test scenarios | Test environment suitability (target vs emulator/HIL) must be argued |
| Part 9 Clause 5 - ASIL decomposition | Decomposition rationale and independence argument | `architecture-design.md` Safety Integrity Decomposition table; requirement tags | Only valid with sufficient independence; never decompose on paper alone |
| Part 9 Clause 7 - Dependent failures | Dependent failure analysis | No dedicated artifact; record in `hazard-analysis.md` notes and architecture rationale | Treat as a gap until a dedicated DFA page or section exists |
| Part 9 Clause 8 - Safety analyses | FMEA/FTA/FMEDA outputs | `hazard-analysis.md`; handbook failure modes and problem patterns | Tool-qualified analysis and confirmation measures are outside the extension |

## 9. Review Checklist

- [ ] The feature's functions are allocated to ECUs and SWCs with recorded rationale and ASIL source.
- [ ] Each SWC page has the 11 template sections, with purpose, owns/does-not-own and upstream `REQ-BODY-*` / `SCN-BODY-*` links.
- [ ] Every port has direction, type, range/unit, timing, validity, initialization/safe value and protection.
- [ ] State machines and sequence diagrams are consistent with the state tables and Mermaid-valid.
- [ ] Every `MOD-NNN` has all four views; pseudocode is typed and complete; stateless modules use the bypass phrase; error handling maps to interface contracts.
- [ ] The working concept covers power budget, pins/HSI, startup/shutdown, diagnostics, safety mechanisms/FFI and degradation, with every numeric value sourced or marked *(illustrative)*.
- [ ] Every safety goal touched has a safe state and degradation path; hazard mitigations reference valid `REQ`/`SYS` IDs; operational states exist in `system-design.md`.
- [ ] The mapping table (section 7.6) is reflected in the feature's `v-model/` artifacts, and `traceability-matrix.md` is regenerated.
- [ ] Unresolved questions are recorded in the ECU page's Open Questions section, with impact.

## 10. Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| AUTOSAR software components communicate through typed ports (PPort/RPort; sender-receiver or client-server) and runnables invoked by the RTE | [AUTOSAR SWS RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [AUTOSAR EXP VFB R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf) (accessed 2026-12-25) | Normative AUTOSAR specification; the SWC template is a repository abstraction and does not replace ARXML configuration |
| Automotive SPICE 4.0 has SWE.1-SWE.6 as listed, with static and dynamic aspects in SWE.2 | [VDA QMC Automotive SPICE PAM 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) (2023-11-29, accessed 2026-12-25) | The repository mapping to artifacts is an engineering interpretation, not an assessment |
| ISO 26262-6:2018 requires an HSI specification and covers software unit verification (Clause 9) and software integration and verification (Clause 10) | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25); v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only) and compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only) | Full compliance needs safety plan, tool qualification, confirmation measures and assessment - none is provided by this handbook page alone |
| ISO 26262-9:2018 Clause 5 covers ASIL decomposition with independence; Clause 7 covers dependent failures | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25) | Dedicated dependent-failure analysis is not yet an artifact in the extension |
| UDS services (0x10, 0x11, 0x14, 0x19, 0x22, 0x27, 0x2E, 0x2F, 0x31, 0x34-0x37, 0x3E, 0x85) are defined by ISO 14229-1; 0x29 Authentication was added in the 2020 edition | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [diagnostics platform page](../03-platform/diagnostics/README.md) and [UDS services](../03-platform/diagnostics/uds-services.md) (accessed 2026-12-25) | Confirm the edition and supported services for the target vehicle programme |
| The `spec-kit-v-model` overlay adds ASIL, FFI, safety-mechanism, complexity and coverage sections | v-model-config.md (`../../.specify/extensions/v-model/docs/v-model-config.md`, local-only); iso_26262 overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/_domain.yml`, local-only); [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) (accessed 2026-12-25) | Overlay thresholds and clause labels are extension guidance; verify against ISO 26262:2018 and the project safety plan |
| ISO/SAE 21434:2021 and UNECE R155 govern cybersecurity engineering and management | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN Regulation No. 155](https://unece.org/sites/default/files/2021-03/R155e.pdf) (accessed 2026-12-25); [diagnostics platform page](../03-platform/diagnostics/README.md) | Security controls in SWC pages need a TARA-derived requirement, not a generic claim |

## 11. References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), sections 3, 6, 7, 9 - accessed 2026-12-25.
2. AutoEngResearch, Constitution (`../../.specify/memory/constitution.md`, local-only) and [Notation and Conventions](../00-front-matter/notation-and-conventions.md) - accessed 2026-12-25.
3. AutoEngResearch, templates: [ecu-template.md](../../templates/ecu-template.md), [swc-template.md](../../templates/swc-template.md), [use-case-template.md](../../templates/use-case-template.md), [requirement-template.md](../../templates/requirement-template.md), [scenario-template.md](../../templates/scenario-template.md) - accessed 2026-12-25.
4. AutoEngResearch, V-Model templates and docs: module-design-template.md (`../../.specify/extensions/v-model/templates/module-design-template.md`, local-only), architecture-design-template.md (`../../.specify/extensions/v-model/templates/architecture-design-template.md`, local-only), v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only), v-model-config.md (`../../.specify/extensions/v-model/docs/v-model-config.md`, local-only), compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only) - accessed 2026-12-25.
5. AutoEngResearch, ISO 26262 overlays: system-design overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/system-design.md`, local-only), requirements overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/requirements.md`, local-only), module-design overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/module-design.md`, local-only), hazard-analysis overlay (`../../.specify/extensions/v-model/commands/overlays/iso_26262/hazard-analysis.md`, local-only) - accessed 2026-12-25.
6. AutoEngResearch, [book/06-design: v-model-and-spec-kit.md](v-model-and-spec-kit.md), [traceability-matrix.md](../04-requirements/traceability-matrix.md), [diagnostics platform](../03-platform/diagnostics/README.md) - accessed 2026-12-25.
7. VDA QMC, [Automotive SPICE Process Assessment / Reference Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf), 2023-11-29 - accessed 2026-12-25.
8. AUTOSAR, [Specification of RTE Software (R24-11)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [Virtual Functional Bus (R24-11)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf) - accessed 2026-12-25.
9. ISO, [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
10. UNECE, [UN Regulation No. 155 (cyber security and cyber security management system)](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25.
11. leocamello, [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) - accessed 2026-12-25.
