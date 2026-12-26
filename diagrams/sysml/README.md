# SysML v2 Textual Models (`diagrams/sysml`)

**Status:** Engineering drafts, 2026-12-25. **Not tool-validated.**  
**Owning layer:** Cross-cutting diagrams (`diagrams/`), body domain (`book/02-domains/body/`) and ECU catalogue (`ecus/`).  
**Related:** [Diagram catalogue](../README.md) - [ADR-005](../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - [Notation and conventions](../../book/00-front-matter/notation-and-conventions.md)

This folder holds formal, normative-style **OMG SysML v2 textual models** for views where Mermaid is not expressive enough: typed part/port/interface structure, ECU to SWC allocation, and body-domain use cases with actor and subject semantics.

> **Draft notice.** Every `.sysml` file in this folder is an **engineering draft**. The models are written in the style of the OMG SysML v2 textual notation so that they can be reviewed as text and parsed by a SysML v2 tool later, but **they have not been parsed or validated by any SysML v2 tool**. Do not treat them as machine-checked, executable, or certification-grade models. GitHub does not render SysML v2; review these files as source text.

## 1. OMG SysML v2 textual notation used here

SysML v2 is the OMG Systems Modeling Language, version 2, published with a standard textual notation in addition to its graphical views ([OMG SysML 2.0 specification](https://www.omg.org/spec/SysML/2.0/), accessed 2026-12-25). The models in this folder follow the textual grammar conventions demonstrated in the public [SysML v2 Release examples](https://github.com/Systems-Modeling/SysML-v2-Release) (accessed 2026-12-25). They are **normative-style** in the sense that the notation and semantics follow the standard's constructs; they are **draft** in the sense that their content, completeness and parse validity have not been tool-checked.

Constructs used in this folder:

| SysML v2 construct | Purpose in these models | Example |
|---|---|---|
| `package Name { ... }` | One model file, one package namespace | `package BodyArchitecture { ... }` |
| `private import ScalarValues::*;` | Brings `String`, `Real`, `Integer`, `Boolean` into scope | Standard library scalar types only |
| `item def` | Typed payload exchanged across interfaces (signal or service message) | `item def LightingCommand` |
| `part def` | Type of an ECU, SWC, actuator, actor or domain composition | `part def Bcm`, `part def Driver` |
| `part name : Type;` | Part usage inside a part definition or package | `part bcm : Bcm;` |
| `port def` / `port` | Typed interface point with `in item` / `out item` features | `port def LightingCommandOutPort` |
| `interface def`, `end`, `flow` | Connected pair of ports and the item flowing between them | `interface def LightingControlInterface` |
| `interface name : InterfaceDef connect ...` | Interface usage connecting two port usages via `::>` | `interface lightingControl : LightingControlInterface connect ...` |
| `connect a.p to b.q;` | Direct connection between compatible ports | Used where a typed flow is not needed |
| `use case def` | Use case with `subject` and `actor` usages | `use case def WalkAwayLock` |
| `actor name : ActorType;` | External actor participating in a use case (actors are referenced through `part def` actor definitions) | `actor driver : Driver;` |
| `metadata def` / `@MetadataName { ... }` | Lightweight annotation, used to attach requirement IDs | `@RequirementTrace { requirementIds = "..."; }` |
| `doc /* ... */` | Human-readable documentation attached to a model element | Requirement trace and scenario context |

## 2. Relationship to Mermaid

Mermaid remains the **primary diagram source** in the handbook and renders natively on GitHub. SysML v2 is restricted to formal cross-cutting views, as decided in [ADR-005](../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

| Concern | Primary notation | Where it lives | Why |
|---|---|---|---|
| State machines, sequence diagrams, page-local flows and context views | Mermaid | Inline fenced `mermaid` blocks in the owning Markdown page | Renders on GitHub without tooling; lightweight to review and validate with `node scripts/validate-mermaid.mjs` |
| Domain/ECU/SWC structure with typed parts, ports, interfaces and flows | SysML v2 | `diagrams/sysml/body-architecture.sysml`, `diagrams/sysml/ecu-swc-structure.sysml` | Typed semantics for structure, interface compatibility and allocation traceability |
| Use cases with actors, subjects and requirement trace metadata | SysML v2 | `diagrams/sysml/use-cases.sysml` | Standard use-case semantics and formal trace links |
| Repository-wide required diagram list and diagram map | Mermaid | [diagrams/README.md](../README.md) | Shareable catalogue readable on GitHub |

Rules that keep the two notations aligned:

- Do not model the same concern twice. Use Mermaid for page-local behaviour (for example a door-control state machine) and SysML v2 for shared structure or use-case views; cross-link instead of duplicating.
- Names and identifiers in the SysML v2 models must match the handbook and ECU catalogue: `REQ-BODY-*`, `SCN-BODY-*`, `SWC-*`, `ECU-BODY-BCM`, and the body component names in `book/02-domains/body/`.
- If a SysML v2 model and a Mermaid diagram conflict, the owning Markdown page and the playbook ID rules take precedence; raise a review comment and fix both.

## 3. Validation approach and current status

**What is validated automatically today**

- **Mermaid blocks** in Markdown are parsed with the real Mermaid parser by `node scripts/validate-mermaid.mjs` (dependencies are installed under `scripts/`). This script does not scan `.sysml` files.
- **Relative links** in Markdown, including links to these `.sysml` files, are checked by `node scripts/check_repo.mjs`.

**What is not validated today**

- The three `.sysml` files are **not parsed by a SysML v2 tool** in this repository. There is no configured SysML v2 parser, API or model-validation gate. They are **engineering drafts, not tool-validated**.
- Syntax and semantics are checked only by manual review against the OMG SysML v2 textual notation and the public SysML v2 Release examples.

**How to validate a model formally when a tool is available**

1. Open or import the `.sysml` file in a SysML v2 textual notation tool (for example the OMG SysML v2 pilot implementation or Eclipse SysON).
2. Resolve the `ScalarValues` standard library from that tool's SysML v2 libraries; no repository-local library is required.
3. Fix all syntax and name-resolution errors before relying on the model for analysis or generation.
4. Record the tool, version and result in the pull request and update the status column below. Until then, the status is **Draft - not tool-validated**.

## 4. Naming and modeling conventions

| Rule | Convention |
|---|---|
| File names | kebab-case, one concern per file, `.sysml` extension |
| Package names | PascalCase, ASCII, matching the concern (`BodyArchitecture`, `EcuSwcStructure`, `BodyUseCases`) |
| Definition names | PascalCase (`Bcm`, `LightingCommand`, `SwcBcmLight`, `WalkAwayLock`) |
| Usage and feature names | lowerCamelCase (`lightingCmdOut`, `vehicleStateIn`, `swcLight`) |
| Port definitions | Paired direction suffixes: `...OutPort` / `...InPort`; service ports `...ClientPort` / `...ServerPort` |
| Interface definitions | `...Interface`; ends named `providerPort` / `consumerPort`, or `senderPort` / `receiverPort`, or `clientPort` / `serverPort` |
| Item definitions | PascalCase signal or payload names (`LightingCommand`, `FaultStatus`, `RteSignal`, `SomeIpRequest`) |
| Identifier traceability | Put handbook or ECU/SWC IDs in `doc /* ... */` comments (and in `@RequirementTrace` for use cases); do not invent IDs not allocated in the playbook |
| Header comment | Every file starts with the draft notice, package name, scope, owning domain or layer, and what it refines |
| ASCII only | Use ASCII hyphens and `->` in comments; no Unicode arrows, smart quotes or non-ASCII punctuation |
| Standard library | Import only `ScalarValues::*`; no vendor or tool-specific libraries |

## 5. Model index

| File | Package | Scope and modeled elements | Refines or supports | Status |
|---|---|---|---|---|
| [body-architecture.sysml](body-architecture.sysml) | `BodyArchitecture` | Body domain logical architecture: `item def` for `LightingCommand`, `DoorCommand`, `WindowCommand`, `SeatCommand`, `ClimateCommand`, `VehicleState`, `FaultStatus` (plus `MirrorCommand` and `RainLightReport`); `port def` and `interface def` for commands, state and fault feedback; `part def` for `Bcm`, `DoorModule`, `SeatModule`, `LightingDriver`, `RainLightSensor`, `HvacPanel`, `ZoneController`, `WindowMotor`, `SeatMotor`, `MirrorMotor`, `LatchSwitch`; `BodyDomain` part usage tree with interface usages and faults | [Body domain overview](../../book/02-domains/body/README.md), [body ECU and component map](../../book/02-domains/body/02-ecus-and-components.md), [diagrams/README.md](../README.md) | Draft - not tool-validated |
| [ecu-swc-structure.sysml](ecu-swc-structure.sysml) | `EcuSwcStructure` | ECU to SWC allocation: BCM (`SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`); door module (`SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG`); seat module (`SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC`); lighting driver (`SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-DIAG`, `SWC-LIGHT-WELCOME`); zone controller (`SWC-ZC-POWER`, `SWC-ZC-GATEWAY`, `SWC-ZC-IO`, `SWC-ZC-UPDATE`); ADAS DC (`SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS`); VCU (`SWC-VCU-TORQUE`, `SWC-VCU-ENERGY`, `SWC-VCU-GEAR`, `SWC-VCU-THERMAL`); cockpit DC (`SWC-CDC-HMI`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV`, `SWC-CDC-VSTATE`). Intra-ECU RTE/VFB connections and cross-ECU SOME/IP-style request/reply services | [ECU catalogue](../../ecus/README.md), [body-architecture.sysml](body-architecture.sysml), [diagrams/README.md](../README.md) | Draft - not tool-validated |
| [use-cases.sysml](use-cases.sysml) | `BodyUseCases` | Actor definitions `Driver`, `Passenger`, `Technician`, `ZoneController`, `DiagnosticTester`; ten use cases: unlock vehicle, walk-away lock, open/close window with anti-pinch, adjust seat with memory recall, activate exterior lighting automatically, climate pre-conditioning, wiper auto mode, alarm arming/disarming, OTA update of door module, body diagnostics. Each use case has a `@RequirementTrace` metadata usage and a `doc` comment naming requirement IDs and scenario context | Body function pages, requirement blocks in the playbook, [diagrams/README.md](../README.md) | Draft - not tool-validated |

## 6. Adding or changing a model

1. Decide that the concern is a typed structure or use-case view, not page-local behaviour that belongs in Mermaid.
2. Create one `.sysml` file under `diagrams/sysml/` with a kebab-case name and a PascalCase package.
3. Start the file with the draft notice and header comment (scope, owner, what it refines, any illustrative assumptions).
4. Reuse identifiers from the playbook and owning pages; never invent requirement, scenario, ECU or SWC IDs.
5. Keep draft values and illustrative interfaces labelled as such in comments.
6. Link the model from at least one owning Markdown page and add or update its row in the [diagram catalogue](../README.md) and the index above.
7. Run `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` from the repository root. If a SysML v2 tool was used, record the tool, version and outcome in the pull request and update the status column.

## 7. References

1. [OMG Systems Modeling Language (SysML) v2.0 specification](https://www.omg.org/spec/SysML/2.0/) - accessed 2026-12-25.
2. [SysML v2 Release repository (textual notation examples)](https://github.com/Systems-Modeling/SysML-v2-Release) - accessed 2026-12-25.
3. [ADR-005: Mermaid and SysML v2 Diagram Standard](../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).
4. Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 3 and 6.
5. [Notation and conventions](../../book/00-front-matter/notation-and-conventions.md) - section 7.
6. [Diagram catalogue](../README.md).
