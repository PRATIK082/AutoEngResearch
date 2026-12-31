# Diagram Catalogue

**Status:** Draft working catalogue, 2026-12-25.  
**Scope:** Repository-wide map of required diagrams, cross-cutting SysML v2 models, authoring conventions and validation commands.  
**Rules:** [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - Spec Kit + V-Model playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - [Notation and conventions](../book/00-front-matter/notation-and-conventions.md)

This catalogue tracks the diagrams required by Task.md (`../Task.md`, local-only), the formal SysML v2 models stored in [diagrams/sysml/](sysml/README.md), and the conventions that keep every diagram GitHub-safe and reviewable. Page-local Mermaid diagrams stay in the Markdown page that owns their subject; the domain indexes (for example the [body diagram index](../book/02-domains/body/diagrams/README.md)) list the rest of the per-domain diagrams.

## 1. How diagram sources are organised

- **Mermaid is the primary diagram source.** It is written as fenced `mermaid` blocks inside the owning Markdown page and renders natively on GitHub. Use it for state machines, sequence diagrams, flowcharts, context views and architecture comparisons ([Mermaid documentation](https://mermaid.js.org/), accessed 2026-12-25; [GitHub Docs - Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), accessed 2026-12-25).
- **SysML v2 textual models are the formal cross-cutting source.** They live under [diagrams/sysml/](sysml/README.md) and cover typed structure, ports and interfaces, ECU/SWC allocation and use-case views. GitHub does not render SysML v2; those files are reviewed as text.
- **Text is the only source of truth.** Binary or GUI-only diagram files (`.drawio`, `.vsdx`, `.puml`, exported images) are not authoritative sources.
- **One canonical source per concern.** Link to the owning page or model file instead of copying a diagram into a second page.

## 2. Required diagram catalogue (Task.md)

Status legend:

- **Present** - the target page exists and contains the listed diagram type (checked when this catalogue was last updated, 2026-12-25).
- **Planned (owned by another agent)** - the target page did not exist yet; the path is shown as plain code so the catalogue contains no broken relative link.
- **Draft - not tool-validated** - used for the SysML v2 models in section 3.

| # | Required diagram (Task.md) | Type | Location | Purpose | Status |
|---|---|---|---|---|---|
| 1 | Domain context diagram | Mermaid `flowchart` | [domain-vs-zonal.md](../book/01-vehicle-ee-architecture/domain-vs-zonal.md) (sections 1-3) and [book/01-vehicle-ee-architecture/README.md](../book/01-vehicle-ee-architecture/README.md) (How the Pages Connect) | Places the body domain among vehicle domains and shows how domain-based and zonal controllers connect through gateways, buses, Ethernet and central compute | Present |
| 2 | Body system context diagram | Mermaid `flowchart LR` | [book/02-domains/body/README.md](../book/02-domains/body/README.md) (section 8.1) and [body diagram index](../book/02-domains/body/diagrams/README.md) | Shows BCM, door modules, seat modules, lighting drivers, HVAC, sensors, actuators, zone controller, CAN FD backbone and LIN sub-buses at the body domain boundary | Present |
| 3 | Door control state machine | Mermaid `stateDiagram-v2` | [door-control.md](../book/02-domains/body/03-functions/door-control.md) (State Machine) | Locking, unlocking, child lock, ajar, obstruction and sleep/wake transitions; supports `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022` | Present |
| 4 | Exterior lighting state machine | Mermaid `stateDiagram-v2` | `book/02-domains/body/03-functions/exterior-lighting.md` (State Machine) | Off, position, DRL, low beam, high beam, flash-to-pass and fault/limp-home states; supports `REQ-BODY-EXT-011` and `SCN-BODY-EXT-012` | Planned (owned by another agent) |
| 5 | Seat memory sequence diagram | Mermaid `sequenceDiagram` | [seat-and-comfort.md](../book/02-domains/body/deep-dives/seat-and-comfort.md) (Sequence Diagram) | Memory store and recall handshake between driver/HMI, seat module, BCM, NVM and seat motors; supports `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-005` and `SCN-BODY-SEAT-002` | Present |
| 6 | Zonal versus domain architecture comparison | Mermaid `flowchart TB` | [domain-vs-zonal.md](../book/01-vehicle-ee-architecture/domain-vs-zonal.md) (section 3) | Side-by-side domain-based versus zonal topology used to explain why body, chassis and powertrain fit zonal consolidation while ADAS and infotainment need more compute | Present |

## 3. SysML v2 model catalogue

These cross-cutting models are **engineering drafts and not tool-validated**. See [diagrams/sysml/README.md](sysml/README.md) for the notation used, naming rules and the formal-validation procedure.

| Model | Type | Location | Purpose | Status |
|---|---|---|---|---|
| Body architecture | SysML v2 textual | [body-architecture.sysml](sysml/body-architecture.sysml) | Package `BodyArchitecture`: signal item definitions (`LightingCommand`, `DoorCommand`, `WindowCommand`, `SeatCommand`, `ClimateCommand`, `VehicleState`, `FaultStatus`, plus `MirrorCommand` and `RainLightReport`), port and interface definitions, and a body-domain part usage tree for `Bcm`, `DoorModule`, `SeatModule`, `LightingDriver`, `RainLightSensor`, `HvacPanel`, `ZoneController`, `WindowMotor`, `SeatMotor`, `MirrorMotor` and `LatchSwitch` | Draft - not tool-validated |
| ECU and SWC structure | SysML v2 textual | [ecu-swc-structure.sysml](sysml/ecu-swc-structure.sysml) | Package `EcuSwcStructure`: ECU to SWC allocation for BCM, door module, seat module, lighting driver, zone controller, ADAS DC, VCU and cockpit DC, with intra-ECU RTE/VFB connections and cross-ECU SOME/IP-style services | Draft - not tool-validated |
| Body use cases | SysML v2 textual | [use-cases.sysml](sysml/use-cases.sysml) | Package `BodyUseCases`: actor definitions (`Driver`, `Passenger`, `Technician`, `ZoneController`, `DiagnosticTester`) and ten body use cases with `RequirementTrace` metadata and requirement/scenario comments | Draft - not tool-validated |

## 4. Diagram map: book -> domains -> ECUs -> specs

The flowchart shows how the handbook, domain chapters, ECU catalogue, feature specs and the two diagram layers connect. It is the repository-level navigation aid; page-local diagrams remain in their owning pages.

```mermaid
flowchart TD
    BOOK["book/<br/>Domain-first handbook"] --> ARCH["01-vehicle-ee-architecture/<br/>Domain, zonal and central-HPC context"]
    BOOK --> DOM["02-domains/body/<br/>Scope, ECUs, functions and deep dives"]
    BOOK --> REQ["04-requirements/ and 05-scenarios/<br/>Traceability and scenario library"]
    DOM --> FN["03-functions/<br/>9 function pages with state machines"]
    DOM --> DD["deep-dives/<br/>Lighting, seat and door detail"]
    DOM --> BDIAG["body/diagrams/README.md<br/>Body diagram index"]
    ARCH --> DIAG["diagrams/README.md<br/>This catalogue and map"]
    BDIAG --> DIAG
    FN --> ECUS["ecus/<br/>ECU -> SWC -> use cases -> design"]
    DD --> ECUS
    ECUS --> SPECS["specs/NNN-feature/v-model/<br/>Requirements, architecture, tests"]
    REQ --> SPECS
    DIAG --> SYSML["diagrams/sysml/<br/>BodyArchitecture, EcuSwcStructure, BodyUseCases"]
    SYSML --> DOM
    SYSML --> ECUS
    SYSML --> SPECS
```

## 5. Mermaid authoring conventions

These rules mirror [ADR-005](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) and playbook section 6 and are required for every Mermaid block under `book/`, `ecus/`, `specs/`, `diagrams/`, `docs/`, `templates/` and `adr/`.

- **Use GitHub-safe diagram types:** `flowchart LR` or `flowchart TD`, `stateDiagram-v2`, `sequenceDiagram`, and `C4Context` only where confident. Use `erDiagram` rarely. Avoid experimental diagram types and renderer-specific extensions.
- **One diagram per concern.** Keep a diagram small enough to review (flowcharts at roughly 25 nodes or fewer) and split rather than crowd.
- **Quote labels with punctuation or spaces:** `A["BCM (Body Controller)"]`, `S1["Door closed"]`. `<br/>` is allowed inside quoted labels for line breaks.
- **Use short ASCII node IDs** (`BCM`, `LAMP_L`). Do not use `end` as a node or participant ID.
- **State diagrams:** give an explicit initial state (`[*]`) and label transitions. Inside `stateDiagram-v2`, avoid parentheses and colons in transition labels; write plain words instead.
- **No HTML blocks, custom fonts or CSS variables.** Do not use `%%{init: ...}%%` directives or inline `style` with CSS variables.
- **ASCII in identifiers and transition text.** Use `->` rather than Unicode arrows where validators or scripts read text.

## 6. Validation and change workflow

Run from the repository root (Windows PowerShell; use separate commands rather than `&&`):

```powershell
node scripts/validate-mermaid.mjs
node scripts/check_repo.mjs
```

- **`node scripts/validate-mermaid.mjs`** extracts every fenced `mermaid` block from `book/`, `ecus/`, `specs/`, `diagrams/`, `docs/`, `templates/`, `adr/` and the root guides, then parses each block with the Mermaid parser (dependencies are resolved from `scripts/node_modules`; run `npm install --prefix scripts` if they are missing). Exit code `0` means all blocks parse, `1` means parse failures, `2` means dependencies are missing. This script does **not** scan `.sysml` files.
- **`node scripts/check_repo.mjs`** checks that relative Markdown links resolve, reports duplicate handbook requirement/scenario definitions, and prints file/diagram counts. It does not validate SysML v2 grammar.
- **SysML v2 models** are checked manually against the OMG SysML v2 textual notation; parse them with a SysML v2 tool when one is available and record the tool and version in the pull request. See [diagrams/sysml/README.md](sysml/README.md).

When adding or changing a diagram:

1. Put page-local Mermaid in the owning page; put formal structure or use-case models in `diagrams/sysml/`.
2. Update the owning domain index (for example the [body diagram index](../book/02-domains/body/diagrams/README.md)) and this catalogue when a required or cross-cutting diagram changes.
3. Follow the Mermaid conventions above or the [SysML v2 conventions](sysml/README.md).
4. Run both validation scripts; fix all parse and link errors before review. Do not commit broken links for planned pages - use plain code paths and mark the row planned until the owning page exists.

## 7. References

1. Task.md (`../Task.md`, local-only) - required diagrams and body-domain scope.
2. [ADR-005: Mermaid and SysML v2 Diagram Standard](../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).
3. Spec Kit + V-Model playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 6 and 9.
4. [Notation and conventions](../book/00-front-matter/notation-and-conventions.md) - section 7.
5. [Mermaid documentation](https://mermaid.js.org/) - accessed 2026-12-25.
6. [GitHub Docs - Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) - accessed 2026-12-25.
7. [OMG Systems Modeling Language (SysML) v2.0](https://www.omg.org/spec/SysML/2.0/) - accessed 2026-12-25.
