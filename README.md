# AutoEngResearch

![Overview](assets/overview.svg)

**Automotive Software Engineering Research**  
Author: Pratik Patil · Contact: pratik.patil082@gmail.com  
Copyright (c) 2026 Pratik Patil. All rights reserved.

[![Research](https://img.shields.io/badge/Research-Automotive-blue)](research/)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-red)](COPYRIGHT.md)

## Table of contents

- [Mission](#mission)
- [Project purpose](#project-purpose)
- [Related project ecosystem](#related-project-ecosystem)
- [Engineering atlas at a glance](#engineering-atlas-at-a-glance)
- [ECU and software-component model](#ecu-and-software-component-model)
- [Platform landscape and AI-assisted engineering](#platform-landscape-and-ai-assisted-engineering)
- [Application architecture direction](#application-architecture-direction)
- [Licensing and contribution status](#licensing-and-contribution-status)
- [Foundational pillars](#foundational-pillars)
- [Repository structure](#repository-structure)
- [Repository map](#repository-map)
- [How to navigate the book](#how-to-navigate-the-book)
- [How to contribute a new domain](#how-to-contribute-a-new-domain)
- [How to add a requirement, scenario, or problem pattern](#how-to-add-a-requirement-scenario-or-problem-pattern)
- [Branch and PR workflow](#branch-and-pr-workflow)
- [Definition of done for a domain chapter](#definition-of-done-for-a-domain-chapter)
- [Research navigation](#research-navigation)
- [Copyright](#copyright)

## Mission

Build a structured, evidence-based research corpus for automotive software engineering problems, gaps, and future opportunities.

## Project purpose

AutoEngResearch is a domain-first automotive software engineering handbook, ECU and software-component catalogue, and feature-specification workspace. It follows one chain of reasoning from a customer-visible vehicle feature to verified software behaviour:

`Vehicle feature -> System function -> Logical architecture -> ECU/Hardware/Software allocation -> Requirement -> Scenario -> Verification`

The repository keeps three linked layers so that handbook narrative, ECU design, and regulated specifications stay consistent without duplicating each other:

| Layer | Where | What it owns | Example IDs |
|---|---|---|---|
| Handbook narrative | `book/` | Domain-first story: functions, requirements, scenarios, interfaces, diagnostics, failure modes, design method, problem patterns, standards context | `REQ-BODY-DOOR-014`, `SCN-BODY-EXT-012`, `PP-BODY-001`, `ADR-001` |
| ECU and SWC catalogue | `ecus/` | ECU to SWC to use-case to design: architecture, ports, state machines, traceability, working concepts | `ECU-BODY-BCM`, `SWC-BCM-LIGHT`, `UC-BCM-LIGHT-001`, `IF-BCM-LIGHT-001` |
| Feature specifications | `specs/` | Spec Kit features with paired V-Model artifacts validated by the `spec-kit-v-model` extension | `REQ-001`, `ATP-001-A`, `SYS-001`, `ARCH-001`, `MOD-001`, `HAZ-001` |

What the project is for:

- **Traceable engineering guidance.** Turn a vehicle feature into requirements, scenarios, architecture allocation, ECU/SWC design, and verification evidence, with every artefact linked by stable IDs.
- **Evidence discipline.** Every engineering claim a reader could act on is cited to a public source or explicitly labelled as a vendor claim, engineering assumption, or *(illustrative)* value (Constitution (`.specify/memory/constitution.md`, local-only)).
- **A worked reference, not only a template.** The body domain is built as a complete deep dive first; other domains, platform sections, ECUs, and feature specs grow from the same templates and rules.
- **Reality checks.** Major pages carry a `Reality cross-check` table against public standards, vendor documents, and OEM information so the handbook can be tested against real automotive practice.

It is a research and engineering handbook. It does not replace a published standard, a supplier specification, an item-level HARA/TARA, or a project safety case; the ISO 26262 overlay in the tooling is an engineering aid, not a certified safety case ([ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)).

**Project documents:** [CONTRIBUTING.md](CONTRIBUTING.md) · [ROADMAP.md](ROADMAP.md) · [Engineering Atlas](docs/ENGINEERING-ATLAS.md) · [ECU/SWC model](docs/ECU-SOFTWARE-COMPONENT-MODEL.md) · [Lifecycle and traceability](docs/END-TO-END-LIFECYCLE-AND-TRACEABILITY.md) · [Platform landscape](docs/AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md) · [AI engineering](docs/AI-ASSISTED-ENGINEERING-INTELLIGENCE.md) · [Workbench architecture](docs/AUTOENG-PLATFORM-ARCHITECTURE.md) · [Documentation index](docs/README.md) · [Two-Book Strategy and Improvement Plan](docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md) · Spec Kit + V-Model Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) · [Requirement Decomposition Standard](docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · Constitution (`.specify/memory/constitution.md`, local-only) · [ADR index](adr/README.md) · [CHANGELOG.md](CHANGELOG.md)

## Related project ecosystem

AutoEngResearch is the engineering knowledge and traceability layer. It complements [OpenSDV](https://github.com/PRATIK082/OpenSDV), which maps software platform foundations, and [AIDV](https://github.com/PRATIK082/AIDV_AI-Defined-Vehicle), which explores AI-defined vehicle capabilities and trusted AI-to-vehicle behaviour. Keep the repositories independent and link versioned decisions rather than duplicating catalogues.

See [project ecosystem boundaries](docs/PROJECT-ECOSYSTEM-BOUNDARIES.md) for ownership and cross-repository traceability rules.

## Engineering atlas at a glance

AutoEngResearch connects vehicle-level intent to the physical and software elements that implement it. The model is deliberately many-to-many: a feature can span ECUs, an ECU can host multiple software elements, and every requirement can link to several design and verification artefacts.

![Vehicle-to-software decomposition](assets/vehicle-to-software-decomposition.svg)

**Follow the engineering chain:** vehicle/variant → E/E architecture → domain/function → ECU/SoC → hardware and platform → software component → interface and requirement → design and implementation → test and evidence.

Start with the [Engineering Atlas](docs/ENGINEERING-ATLAS.md), then use the [ECU/SWC model](docs/ECU-SOFTWARE-COMPONENT-MODEL.md) for the expected content of each controller and software-component record.

## ECU and software-component model

An ECU is not a single software block. Each ECU package should connect its hardware, MCU/SoC, boot/runtime, OS/RTOS, BSW or platform services, application SWCs/services, interfaces, diagnostics, resource budgets, requirements, design, tests and release configuration.

![ECU software architecture stack](assets/ecu-software-stack.svg)

The number of software components is **not fixed**. It depends on allocated functions, platform architecture, timing/resource constraints and safety/security partitioning. The [ECU catalogue index](ecus/README.md) records the packages and SWC records actually present on `main`, separately from planned expansion.

## Platform landscape and AI-assisted engineering

The repository compares technology families rather than prescribing one universal stack. Platform choices may include AUTOSAR Classic/Adaptive, embedded Linux, commercial and open RTOSs, hypervisors, middleware, diagnostics, vehicle data models and cloud/edge frameworks. Every candidate must be assessed for target support, version, license, safety/security evidence, maintenance and integration fit.

![Automotive platform landscape](assets/vehicle-platform-landscape.svg)

AI is intended to help parse engineering artefacts, discover relationships, draft requirement/design material, find traceability gaps and support impact analysis. Deterministic parsers and validators plus human review remain the approval authority.

![AI-assisted engineering workflow](assets/ai-engineering-workflow.svg)

Read the [current platform and technology baseline](docs/AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md) and [AI-assisted engineering model](docs/AI-ASSISTED-ENGINEERING-INTELLIGENCE.md).

## Application architecture direction

The current repository is the canonical research and engineering content base; it is not yet a complete interactive application. A future local-first Engineering Intelligence Workbench is described in the [product architecture](docs/AUTOENG-PLATFORM-ARCHITECTURE.md). It proposes architecture, ECU/SWC, requirements, traceability, V-Model, evidence and AI workspaces over the same versioned source records.

![Proposed application architecture](assets/application-architecture.svg)

The planned application should read and validate the canonical repository first, then add graph exploration and reviewable authoring. It should not create a competing source of truth.

## Licensing and contribution status

The repository currently carries an **All Rights Reserved** notice in [COPYRIGHT.md](COPYRIGHT.md); it does not currently grant a general open-source license to reuse or redistribute this repository's contents. Referencing an external open-source project does not transfer that project's license to this repository or vice versa.

Issues and proposed changes can help shape the roadmap, but broad community reuse and contribution rights require an explicit licensing decision by the maintainer. Before inviting unrestricted external contributions, choose and publish an appropriate repository license and contribution terms (for example, a DCO or CLA workflow) after reviewing the implications. No license has been changed as part of this update.

## Foundational pillars

1. **Automotive Engineering Intelligence** — discover real problems across the lifecycle.
2. **Technology, AI & Process Research** — investigate tools, automation, AI, and workflows.
3. **Governance, Safety & Compliance** — ensure IP, AI governance, safety, and regulations.

## Repository structure

Legacy and supporting folders (preserved):

- `research/` — primary research content
- `research/book/` — 45-chapter research book
- `research/artefacts/` — 13 supporting artefacts (plus `research/DOMAIN_MAP.md`)
- `research/domain_engineering/` — feature-to-ECU engineering handbook and reusable design templates
- `docs/` — supporting documentation
- `assets/` — branding and diagrams

Domain-first handbook and specification structure (new):

- `book/` — domain-first handbook with sections `00-front-matter/`, `01-vehicle-ee-architecture/`, `02-domains/` (`adas/`, `body/`, `chassis/`, `powertrain/`, `infotainment/`, `connectivity/`), `03-platform/` (`middleware/`, `os-and-hypervisor/`, `hpc/`, `diagnostics/`, `ota/`), `04-requirements/`, `05-scenarios/`, `06-design/`, `07-problem-patterns/`, `08-standards/`
- `ecus/` — current main branch contains 8 ECU packages and 33 SWC records (`bcm/`, `door-module/`, `seat-module/`, `lighting-driver/`, `zone-controller/`, `adas-domain-controller/`, `vehicle-control-unit/`, `cockpit-domain-controller/`); 4 more packages are identified as roadmap candidates in [the ECU index](ecus/README.md)
- `specs/` — Spec Kit features (`specs/NNN-feature/` with `spec.md`, `plan.md`, `tasks.md`, and paired `v-model/` artifacts)
- `templates/` — reusable authoring templates
- `diagrams/` — cross-cutting Mermaid and SysML v2 sources (`diagrams/sysml/`)
- `adr/` — Architecture Decision Records and index
- `.github/` — issue templates, pull request template, and documentation validation workflow
- `scripts/` — repository validation scripts
- `docs/reality-check/` — reality cross-check reports and sources

## Repository map

| Path | What lives here | Start here |
|---|---|---|
| `book/` | Domain-first handbook: narrative, functions, requirements, scenarios, design method, problem patterns, standards | [Front matter](book/00-front-matter/README.md) |
| `book/00-front-matter/` | Reading guide, notation and conventions, glossary, contributing guide for the book | [README](book/00-front-matter/README.md) |
| `book/01-vehicle-ee-architecture/` | Domain-based versus zonal versus central-HPC architecture, central HPC, gateways and networks, power modes | [README](book/01-vehicle-ee-architecture/README.md) |
| `book/01b-vehicle-variants/` | Variant architecture index and authoring contract; detailed variant matrices, records and level chains remain planned | [README](book/01b-vehicle-variants/README.md) |
| `book/02-domains/` | Domain chapters; body is the first deep dive | [Body](book/02-domains/body/README.md), [ADAS](book/02-domains/adas/README.md), [chassis](book/02-domains/chassis/README.md), [powertrain](book/02-domains/powertrain/README.md), [infotainment](book/02-domains/infotainment/README.md), [connectivity](book/02-domains/connectivity/README.md) |
| `book/03-platform/` | Middleware (Classic and Adaptive AUTOSAR, SOME/IP, DDS), OS and hypervisor, HPC, diagnostics, OTA | [Middleware](book/03-platform/middleware/README.md), [OS and hypervisor](book/03-platform/os-and-hypervisor/README.md), [HPC](book/03-platform/hpc/README.md), [diagnostics](book/03-platform/diagnostics/README.md), [OTA](book/03-platform/ota/README.md) |
| `book/03b-networks/` | Network architecture index and authoring contract; topology catalogue, per-variant mappings, load budgets and level chains remain planned | [README](book/03b-networks/README.md) |
| `book/04-requirements/` | Requirement conventions and end-to-end traceability matrix | [README](book/04-requirements/README.md), [traceability matrix](book/04-requirements/traceability-matrix.md) |
| `book/05-scenarios/` | Scenario library and scenario conventions | [README](book/05-scenarios/README.md), [scenario conventions](book/05-scenarios/scenario-conventions.md) |
| `book/06-design/` | Design methodology: V-model, SWC design, working concept | [README](book/06-design/README.md) |
| `book/07-problem-patterns/` | Structured problem-pattern library (one file per known problem) | [README](book/07-problem-patterns/README.md) |
| `book/08-standards/` | Standards map and compliance notes | [README](book/08-standards/README.md) |
| `ecus/` | ECU to SWC to use-case to design catalogue: ECU overview, architecture, `swcs/`, `requirements-trace.md`, `level-chain.md` | [ECU catalogue index](ecus/README.md) (8 packages / 33 SWC records currently present; four expansion candidates are planned) |
| `specs/` | Feature-level Spec Kit and V-Model artifacts: `spec.md`, `plan.md`, `tasks.md`, `v-model/` | [001-walk-away-locking](specs/001-walk-away-locking/spec.md), [002-auto-light-control](specs/002-auto-light-control/spec.md), [003-anti-pinch-window](specs/003-anti-pinch-window/spec.md) |
| `templates/` | Authoring templates for domains, functions, requirements, scenarios, problem patterns, ECUs, SWCs, use cases, level chains, and ADRs | [domain template](templates/domain-template.md), [function template](templates/function-template.md), [requirement template](templates/requirement-template.md), [scenario template](templates/scenario-template.md), [problem-pattern template](templates/problem-pattern-template.md), [ECU template](templates/ecu-template.md), [SWC template](templates/swc-template.md), [use-case template](templates/use-case-template.md), [level-chain template](templates/level-chain-template.md), [ADR template](templates/adr-template.md) |
| `diagrams/` | Cross-cutting diagram sources; formal SysML v2 models live under `diagrams/sysml/` | [diagrams/](diagrams/), `variant-to-network overview`, `UI architecture` |
| Future workbench UI | A local-first interactive explorer is a proposed product increment, not yet a committed `ui/` application on `main` | [Workbench architecture](docs/AUTOENG-PLATFORM-ARCHITECTURE.md) |
| `adr/` | Architecture Decision Records explaining structural, ID, tooling, and diagram decisions | [ADR index](adr/README.md) |
| `.specify/` | Spec Kit templates, repository constitution, V-Model extension templates, and PowerShell validators | Constitution (`.specify/memory/constitution.md`, local-only), V-Model templates (`.specify/extensions/v-model/templates/`, local-only) |
| `.github/` | Pull request template, issue templates, and documentation quality workflow | [docs-quality.yml](.github/workflows/docs-quality.yml) |
| `scripts/` | Repository checks for links, duplicate handbook IDs, Mermaid syntax, and level chains | [check_repo.mjs](scripts/check_repo.mjs), [validate-mermaid.mjs](scripts/validate-mermaid.mjs), [validate-level-chains.mjs](scripts/validate-level-chains.mjs) |
| `docs/` | Playbook, supporting documentation, and reality-check reports under `docs/reality-check/` | Spec Kit + V-Model Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [docs/](docs/) |
| `research/` | Legacy 289-record research corpus, research book, and artefacts; frozen evidence corpus, not rewritten | [research/](research/README.md), [book index](research/book/INDEX.md) |
| `research/book/` | 45-chapter legacy research book (frozen evidence corpus) | [Book index](research/book/INDEX.md) |
| `research/artefacts/` | 13 supporting research artefacts (frozen evidence corpus) | [research/artefacts/](research/artefacts/) |
| `assets/` | Branding and diagrams | `assets/` |
| Root guides | Mission, roadmap, contribution rules, changelog, original task baseline, copyright | [CONTRIBUTING.md](CONTRIBUTING.md), [ROADMAP.md](ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), Task.md (`Task.md`, local-only), [COPYRIGHT.md](COPYRIGHT.md) |

## How to navigate the book

The handbook is written to be read in the order below. The [front matter](book/00-front-matter/README.md) also gives short reading paths for systems engineers, software architects, safety engineers, and newcomers.

1. **Start with the front matter** — [book/00-front-matter/README.md](book/00-front-matter/README.md). Read [Notation and conventions](book/00-front-matter/notation-and-conventions.md) for IDs, requirement and scenario record formats, ASIL/QM notation, evidence labels, and diagram rules; use the [glossary](book/00-front-matter/glossary.md) for vocabulary and [Contributing to the book](book/00-front-matter/contributing-to-the-book.md) for authoring how-tos.
2. **Understand the vehicle E/E architecture** — [book/01-vehicle-ee-architecture/README.md](book/01-vehicle-ee-architecture/README.md). It explains domain-based, zonal, and central-HPC architectures, gateways and networks, and power modes, and why functions are grouped by domain even when they are deployed on zonal controllers or central computers.
3. **Read a domain, starting with Body** — read [book/02-domains/body/README.md](book/02-domains/body/README.md) and then its subfolders: `03-functions/` (nine function pages), `deep-dives/` (exterior lighting, seat and comfort, door and access), `04-requirements/`, `05-scenarios/`, `06-interfaces/`, `07-diagnostics/`, `08-failure-modes/`, and `diagrams/`. The other domain chapters ([ADAS](book/02-domains/adas/README.md), [chassis](book/02-domains/chassis/README.md), [powertrain](book/02-domains/powertrain/README.md), [infotainment](book/02-domains/infotainment/README.md), [connectivity](book/02-domains/connectivity/README.md)) use the same 10-section README structure and connect to the Body reference implementation; see [ROADMAP.md](ROADMAP.md) for the status of deeper domain chapters.
4. **Read the platform sections** — [Middleware](book/03-platform/middleware/README.md), [OS and hypervisor](book/03-platform/os-and-hypervisor/README.md), [HPC](book/03-platform/hpc/README.md), [diagnostics](book/03-platform/diagnostics/README.md), and [OTA](book/03-platform/ota/README.md) explain Classic and Adaptive AUTOSAR, service-oriented communication, SOME/IP, DDS, execution and health management, diagnostics, and over-the-air updates.
5. **Follow requirements and scenarios to design** — [book/04-requirements/README.md](book/04-requirements/README.md) and the [traceability matrix](book/04-requirements/traceability-matrix.md) link stakeholder needs, system requirements, software requirements, scenarios, and verification methods; [book/05-scenarios/README.md](book/05-scenarios/README.md) and [scenario conventions](book/05-scenarios/scenario-conventions.md) define the scenario library; [book/06-design/README.md](book/06-design/README.md) covers the V-model, SWC design, and working-concept method.
6. **Learn from field problems** — [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md) lists the body-domain seed patterns `PP-BODY-001` to `PP-BODY-006` (symptoms, context, root cause, detection, solution, verification, prevention, affected versions).
7. **Check standards and compliance context** — [book/08-standards/README.md](book/08-standards/README.md) maps the relevant standards and regulations (ISO 26262, ISO 21448, ISO/SAE 21434, UNECE R155/R156, AUTOSAR, and related communication and diagnostics standards).
8. **Go deeper into ECUs, feature specs, and decisions** — use [ecus/](ecus/) for ECU to SWC to use-case design and traceability, feature specifications such as [specs/001-walk-away-locking/spec.md](specs/001-walk-away-locking/spec.md) for validator-checked V-Model specifications (Playbook section 8 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)), the [Level-Chain Index](book/06-design/level-chain-index.md) and [Level-Chain Traceability Hub](book/04-requirements/level-chain-traceability.md) for vehicle-to-code SYS.1 to SWE.4 chains (including the ASIL D [Electric Parking Brake exemplar](book/05-scenarios/chains/EPB_electric-parking-brake.md)), and the [ADR index](adr/README.md) for the reasoning behind repository structure, ID rules, tooling, and diagram choices.

## How to contribute a new domain

Detailed rules for branches, commits, review, ID formats, and diagrams live in [CONTRIBUTING.md](CONTRIBUTING.md). The steps below describe how to add a domain chapter.

1. **Read the rules and agree the ID block.** Read the constitution (`.specify/memory/constitution.md`, local-only), the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), and [notation and conventions](book/00-front-matter/notation-and-conventions.md). Agree the domain code and requirement/scenario number blocks in Playbook section 3.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) before authoring so IDs stay unique across `book/`, `ecus/`, and `specs/`. A new top-level content directory or a change to the repository taxonomy needs an ADR ([adr/README.md](adr/README.md)); a new domain folder under `book/02-domains/` follows the existing pattern.
2. **Create the domain folder and README.** Copy [templates/domain-template.md](templates/domain-template.md) to `book/02-domains/<domain>/README.md` and fill every section in order. The 10 required sections are:
   1. Domain Scope and Boundaries
   2. Typical ECUs, Sensors, Actuators, and Network Interfaces
   3. Core Functions and Subfunctions
   4. Software Platform Choices
   5. Safety, Security, Diagnostics, and Update Concerns
   6. Key Requirement Categories
   7. Key Scenario Categories
   8. Domain-Level Diagrams
   9. Open Questions and Research Gaps
   10. Related Domains and Links

   Keep `## Reality Cross-Check` (claim, source, notes; at least two independent public sources) and `## References` after the ten sections. Remove template comments and placeholders.
3. **Use the body domain as the reference implementation.** Mirror the structure of [book/02-domains/body/](book/02-domains/body/): `03-functions/` for function pages, `deep-dives/` for detailed deep dives, and `04-requirements/`, `05-scenarios/`, `06-interfaces/`, `07-diagnostics/`, `08-failure-modes/`, `diagrams/` for domain artefacts. Adapt only what applies to the domain; keep folder names and section headings consistent.
4. **Write the function pages.** Use [templates/function-template.md](templates/function-template.md) for each core function, keeping the template headings in order: Purpose; Actors and Components; Preconditions; Inputs and Outputs; State Machine; Normal Flow; Alternative Flow; Fault Flow; Requirements; Scenarios; Diagnostics; Safety and Security; Failure Modes and Degradation; Interfaces; Open Questions; Reality Cross-Check; References. Each function page needs at least 5 requirements, at least 3 Given/When/Then scenarios with fault injection and recovery fields, at least one Mermaid state machine, diagnostics, safety and security analysis, and failure modes with degradation.
5. **Allocate IDs inside your block.** Handbook IDs are ASCII, hyphenated, immutable, and never reused: requirements `REQ-<DOMAIN>-<FUNC>-NNN`, scenarios `SCN-<DOMAIN>-<FUNC>-NNN`, stakeholder needs `StR-<DOMAIN>-<AREA>-NNN`, system requirements `REQ-<DOMAIN>-SYS-NNN`, problem patterns `PP-<DOMAIN>-NNN`. Body function codes (`EXT`, `INT`, `DOOR`, `WIN`, `MIR`, `SEAT`, `CLI`, `WIP`, `ACC`, `SYS`) and owner blocks are listed in Playbook section 3.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). To retire an entry, mark it `[DEPRECATED]` with its rationale and keep the ID reserved.
6. **Add ECU and SWC pages where the domain has ECUs.** Create `ecus/<ecu>/` with `README.md`, `architecture.md`, `swcs/<name>.md`, and `requirements-trace.md` using [templates/ecu-template.md](templates/ecu-template.md), [templates/swc-template.md](templates/swc-template.md), and [templates/use-case-template.md](templates/use-case-template.md). Follow Playbook section 7 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); body-domain ECU traceability tables must reference at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario.
7. **Link and trace everything.** Point the domain README to its functions, ECUs, platform pages, and related domains; add the domain's worked examples to the [traceability matrix](book/04-requirements/traceability-matrix.md) chain (need to requirement to scenario to verification); add recurring issues to [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md); update [ROADMAP.md](ROADMAP.md) phase status and [CHANGELOG.md](CHANGELOG.md) under `[Unreleased]`.
8. **Validate and open a pull request.** Work on a `domain/<domain-name>` branch, run the checks in [Definition of done for a domain chapter](#definition-of-done-for-a-domain-chapter), complete the PR checklist, and request review.

## How to add a requirement, scenario, or problem pattern

### Requirement

Use [templates/requirement-template.md](templates/requirement-template.md) and record one requirement per ID with all nine fields:

| Field | Rule |
|---|---|
| `ID` | Unique and immutable. Handbook: `REQ-<DOMAIN>-<FUNC>-NNN` (for example `REQ-BODY-DOOR-014`), `REQ-<DOMAIN>-SYS-NNN` for system-level requirements. V-Model specs: `REQ-NNN`, `REQ-NF-NNN`, `REQ-IF-NNN`, `REQ-CN-NNN`. |
| `Title` | Short noun phrase; no full stop. |
| `Requirement` | One observable, testable behaviour. Use **shall** for mandatory and **should** for recommended behaviour; quantify thresholds or cite the source that defines them. |
| `Rationale` | Why the requirement exists: stakeholder need, safety goal, regulation, or architecture decision. |
| `ASIL` | `QM`, `A`, `B`, `C`, or `D` per ISO 26262 HARA; give the rationale where safety relevance could be assumed. |
| `Source` | Stakeholder need ID (`StR-...`), hazard ID, standard clause, or `Assumption`. |
| `Verification` | Verification method (Test, Inspection, Analysis, or Demonstration) plus concrete technique such as HIL, bench, vehicle, SIL, or fault injection. |
| `Linked Scenarios` | At least one scenario ID (`SCN-...`); the template field is labelled `Scenarios:`. |
| `Status` | `Draft`, `In review`, `Approved`, or `Deprecated`. |

Cover the requirement types that apply: functional, performance/timing, safety, security, diagnostics (DTC/UDS), configuration, interface, and environmental/EMC (Playbook section 4 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)). Numeric values must be sourced or marked *(illustrative)*. For end-to-end SYS.1/SYS.2/HWE/SWE.1–SWE.4 decomposition across domain, functional, non-functional, interface, hardware, software, and safety chains, follow the [Requirement Decomposition Standard](docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [level-chain template](templates/level-chain-template.md). Feature specs under `specs/NNN-feature/v-model/` use the paired V-Model ID rules in Playbook sections 3.2 and 8 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and the templates in `.specify/extensions/v-model/templates/`.

### Scenario

Use [templates/scenario-template.md](templates/scenario-template.md). Every scenario has eight fields and is also written in Given/When/Then form:

| Field | Rule |
|---|---|
| `Scenario ID` | `SCN-<DOMAIN>-<FUNC>-NNN` in the handbook (for example `SCN-BODY-EXT-012`); `SCN-NNN-X#` in V-Model feature specs, paired to an `ATP-NNN-X` acceptance test. |
| `Title` | Short scenario title. |
| `Preconditions` | Vehicle state, power mode, switch position, environmental conditions. |
| `Trigger` | Event or signal change that starts the scenario. |
| `Expected Behavior` | Observable, measurable outcome including timing and telltales. |
| `Fault Injection` | `None` for a normal scenario, or the injected fault. |
| `Recovery` | Expected recovery behaviour, DTC, or limp-home state. |
| `Linked Requirements` | At least one requirement ID; the linked requirement's `Scenarios` field names this scenario in return. |

Each function page needs at least 3 scenarios and should cover the applicable categories: normal operation, boundary condition, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics, and misuse/abuse (Playbook section 5 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)). IDs are unique, immutable, and allocated inside the owner block in Playbook section 3.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

### Problem pattern

Copy [templates/problem-pattern-template.md](templates/problem-pattern-template.md) to `book/07-problem-patterns/PP-<DOMAIN>-NNN-<kebab-title>.md` and fill the sections in order: Problem ID, Domain, Symptoms, Context, Root Cause, Detection, Solution, Verification, Prevention, Affected Versions; add `## Sources` after them. Cite public sources with access dates, label illustrative values, and make detection, solution, and verification specific enough for another engineer to reproduce. Add a row to the pattern index in [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md), link the affected requirements, scenarios, and ECUs, and never renumber or delete an existing pattern. The six body-domain seeds `PP-BODY-001` to `PP-BODY-006` are worked examples.

## Branch and PR workflow

The full rules are in [CONTRIBUTING.md](CONTRIBUTING.md); the summary below is the expected workflow.

### Branch naming

Branch from an up-to-date `main`, use lowercase kebab-case after the prefix, and keep one logical change per branch and pull request:

| Prefix | Use for | Example |
|---|---|---|
| `domain/<domain-name>` | New or substantially expanded domain chapter under `book/02-domains/<domain>/` | `domain/chassis` |
| `ecu/<ecu-name>` | ECU, SWC, interface, or working-concept pages under `ecus/` | `ecu/bcm` |
| `feat/<spec-slug>` | Spec Kit and V-Model feature under `specs/NNN-feature/` | `feat/walk-away-locking` |
| `docs/<scope>` | Playbook, templates, contributing guides, ADRs, and other docs-only changes | `docs/v-model-validator-guide` |
| `research/<theme>` | Source gathering, reality-check reports, and exploratory studies | `research/domain-ecu-taxonomy` |
| `pr/<NN>-<scope>` | Sequential, manually merged PR series built on the current handbook update | `pr/01-housekeeping-governance` |

Rebase or merge `main` into your branch before requesting final review, and do not reuse a branch after its pull request is merged. The current 6-PR series is documented in [Two-Book Strategy and Improvement Plan](docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md) and is merged one by one from `pr/01-...` to `pr/06-...`.

### Commit conventions

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) in the form `type(scope): summary`:

- Use the imperative mood, lowercase `type` and `scope`, no trailing period, and keep the subject to 72 characters or fewer.
- Types are `feat` (handbook, ECU, or spec content), `fix` (corrections), `docs`, `test`, `refactor`, `chore`, and `research`.
- Cite the IDs you add or change in the body or footer, for example `Refs: REQ-BODY-DOOR-014, SCN-BODY-DOOR-021` or `Refs: ADR-004, REQ-NF-001`.
- Mark breaking changes with `!` after the type/scope and a `BREAKING CHANGE:` footer stating the migration.
- Never commit secrets, credentials, personal data, `scripts/node_modules/`, build output, or large binaries.

User-visible changes go under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) using Keep a Changelog headings (`Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`); maintainers bump versions at release time.

### PR process

1. **Author:** branch, make the change from the matching template, update indexes and cross-links, and add the `CHANGELOG.md` entry.
2. **Validate locally:** run the [validation commands](#validation-commands) and include the results in the pull request. Any change to `specs/` requires all six V-Model validators to exit 0 and the traceability matrix to be regenerated with `build-matrix.ps1`.
3. **Open the pull request:** use `.github/PULL_REQUEST_TEMPLATE.md`, complete the author checklist, state the scope, list new or changed IDs, and link related issues.
4. **Review:** a reviewer checks technical accuracy and citations, safety and security, traceability, schema and IDs, Mermaid validity, and scope ([CONTRIBUTING.md](CONTRIBUTING.md) review checklist). Safety, security, ASIL, or hazard-analysis content should be reviewed by someone other than its sole author.
5. **Merge:** resolve all comments and pass CI ([docs-quality.yml](.github/workflows/docs-quality.yml) runs the Node checks, all V-Model validators, and the matrix build for every `specs/*/v-model`). Pull requests are squash-merged; delete the branch afterwards. When a roadmap criterion is met, update the status and evidence link in [ROADMAP.md](ROADMAP.md) in the same or a follow-up pull request.
6. **Stop and write an ADR first** when the change adds or renames a top-level content directory, changes ID or artifact structure, changes the scope of a domain deep dive, changes pinned tooling or extensions, or changes diagram standards ([adr/README.md](adr/README.md)).
7. **Never** rewrite `research/**`, hand-edit `.specify/extensions/**` or `.specify/scripts/**`, delete existing content, or commit generated dependency folders.

## Definition of done for a domain chapter

A domain chapter is done when every item below is satisfied and linked in its pull request. For Body, these criteria also appear as the Phase 1 gate in [ROADMAP.md](ROADMAP.md).

**Folders and structure**

- [ ] `book/02-domains/<domain>/README.md` follows [templates/domain-template.md](templates/domain-template.md): one H1, all 10 required H2 sections in order, `## Reality Cross-Check` with at least two independent public sources and access dates, and `## References`. Template comments and placeholders are removed.
- [ ] The domain folder contains the subfolders that apply: `03-functions/`, `04-requirements/`, `05-scenarios/`, `06-interfaces/`, `07-diagnostics/`, `08-failure-modes/`, `deep-dives/`, and `diagrams/`.
- [ ] The required function pages exist (for Body: nine pages under `book/02-domains/body/03-functions/`) and each uses [templates/function-template.md](templates/function-template.md) with the template headings in order.
- [ ] Required deep dives exist (for Body: exterior lighting, seat and comfort, door and access) and cover the scope in Task.md (`Task.md`, local-only).
- [ ] The domain's ECUs and components are mapped in the README chapter (for Body: BCM, door module, seat module, lighting driver, rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel, and zone controller).

**Requirements, scenarios, ECUs, and traceability**

- [ ] Each function page has at least 5 requirements with all nine fields, at least 3 Given/When/Then scenarios with `Fault Injection` and `Recovery`, at least one Mermaid state machine, diagnostics (DTC/UDS), safety and security considerations, and failure modes with degradation.
- [ ] Across the domain, the applicable requirement types are covered (functional, performance, safety, security, diagnostics, configuration, interface, environmental/EMC) and the applicable scenario categories are covered (normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics, misuse/abuse).
- [ ] Every requirement links at least one scenario and every scenario links at least one requirement; IDs follow the playbook formats, stay inside their allocated block, are unique across `book/`, `ecus/`, and `specs/`, and were not renumbered or reused.
- [ ] Every ECU in the domain has `ecus/<ecu>/` with `README.md`, `architecture.md`, `swcs/*.md`, and `requirements-trace.md` (Playbook section 7 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)); body-domain ECU traceability tables reference at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario.
- [ ] Traceability is updated from stakeholder need to system requirement to function/software requirement to scenario to verification method, including [book/04-requirements/traceability-matrix.md](book/04-requirements/traceability-matrix.md).
- [ ] Recurring domain problems are recorded in [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md) and the pattern files, with sources and labelled numbers.
- [ ] Indexes, cross-links, [ROADMAP.md](ROADMAP.md), and [CHANGELOG.md](CHANGELOG.md) are updated; no existing content is deleted.

**Evidence and diagrams**

- [ ] Every engineering claim that a reader could act on cites a public source with an access date, or is labelled as a vendor claim, assumption, or *(illustrative)* value; no clause numbers, measurements, durations, or prices are invented.
- [ ] Mermaid diagrams follow the playbook diagram rules (quoted labels where needed, ASCII hyphens, `flowchart LR/TD` or `stateDiagram-v2`, state machines starting from `[*]` with labelled transitions, readable node counts) and parse with `node scripts/validate-mermaid.mjs`. Formal SysML v2 models live under `diagrams/sysml/`.

### Validation commands

Run these from the repository root. PowerShell 5.1 is the supported shell on Windows; put each command on its own line and do not chain commands with `&&`.

```powershell
node scripts/check_repo.mjs
node scripts/validate-mermaid.mjs
node scripts/validate-level-chains.mjs
```

When the change touches a Spec Kit feature (`specs/NNN-feature/`), also run the V-Model validators for each touched feature, replacing the example feature path:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-artifact-status.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-requirement-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-system-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-architecture-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-module-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/validate-hazard-coverage.ps1 specs/001-walk-away-locking/v-model
powershell -NoProfile -ExecutionPolicy Bypass -File .specify/extensions/v-model/scripts/powershell/build-matrix.ps1 specs/001-walk-away-locking/v-model -Output specs/001-walk-away-locking/v-model/traceability-matrix.md
```

- All six validators must exit 0; regenerate `traceability-matrix.md` with `build-matrix.ps1` and do not hand-edit the generated matrix.
- `validate-artifact-status.ps1` checks that canonical artifacts carry `**Status**: Approved` as their first status line; the five coverage validators check requirement, system, architecture, module, and hazard coverage.
- Do not call `run-v-model-gate.ps1` from Windows PowerShell: it shells out to `pwsh`, which is not installed in this environment. Run the inner validators directly as shown (Playbook section 8.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).
- `validate-domain-profile.ps1` prints `DOMAIN: SKIP` when no repository-root `v-model-config.yml` exists; this is expected. Optional bridge checks for `plan.md` and `tasks.md` use `validate-core-schema.ps1` with `-Plan` or `-Tasks`.
- The [documentation quality workflow](.github/workflows/docs-quality.yml) runs the same checks for pull requests and pushes to `main`.

## Research navigation

- [Domain engineering handbook](research/domain_engineering/README.md)

- [Migration plan](research/REPO_MIGRATION_PLAN.md)
- [Cross-reference index](research/CROSS_REFERENCE_INDEX.md)
- [Knowledge index](research/KNOWLEDGE_INDEX.md)
- [Book index](research/book/INDEX.md)
- [AI governance](research/ai_governance/README.md)

## Copyright

All content is copyright Pratik Patil. Permission required for use or reproduction. See [COPYRIGHT.md](COPYRIGHT.md).
