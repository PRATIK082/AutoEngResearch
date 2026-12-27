# Front Matter: How to Read the Handbook

This folder is the entry point to the domain-first AutoEngResearch handbook under `book/`. It explains how the handbook is organised, which reading path fits your role, and how the narrative chapters connect to the ECU catalogue, the legacy research corpus, and the Spec Kit + V-Model feature specs.

## Purpose

AutoEngResearch is an evidence-based reference for automotive software engineering. The handbook follows one chain of reasoning:

`Vehicle feature -> System function -> Logical architecture -> ECU/Hardware/Software allocation -> Requirement -> Scenario -> Verification`

It does not replace a standard or a supplier specification. It shows how to turn a vehicle function into traceable requirements, scenarios, architectures and verification evidence, with public sources attached to engineering claims.

## Audience

- **Systems engineers** who define vehicle functions, interfaces and requirements.
- **Software and E/E architects** who allocate functions to ECUs, SWCs and networks.
- **Safety and security engineers** who need ASIL context, hazard and failure-mode analysis, and cybersecurity considerations.
- **Students and newcomers** who want a structured, domain-first view of automotive software engineering.
- **Reviewers and researchers** who check IDs, links, diagrams and evidence.

## Reading paths by role

### Systems engineer

| Step | Read | Why |
|---|---|---|
| 1 | [Notation and conventions](notation-and-conventions.md) | IDs, requirement and scenario record formats, evidence labels. |
| 2 | [01-vehicle-ee-architecture](../01-vehicle-ee-architecture/) | Domain, zonal and central-HPC topology, networks and power modes. |
| 3 | [02-domains](../02-domains/) - start with [body](../02-domains/body/) | How a domain decomposes into functions, requirements and scenarios. |
| 4 | [04-requirements](../04-requirements/) and [05-scenarios](../05-scenarios/) | Traceability matrix and the scenario library. |
| 5 | [08-standards](../08-standards/) | Standards map and compliance notes. |

### Software architect

| Step | Read | Why |
|---|---|---|
| 1 | [Notation and conventions](notation-and-conventions.md) | ID and diagram conventions before touching ECU/SWC pages. |
| 2 | [01-vehicle-ee-architecture](../01-vehicle-ee-architecture/) | Topology choices that drive software allocation. |
| 3 | [03-platform](../03-platform/) | Classic and Adaptive AUTOSAR, middleware, OS and hypervisor, HPC, diagnostics, OTA. |
| 4 | [06-design](../06-design/) | V-model, SWC design and working-concept method. |
| 5 | [ecus/](../../ecus/) and [specs/](../../specs/) | ECU -> SWC -> use-case design pages and feature-level V-Model artifacts. |
| 6 | [07-problem-patterns](../07-problem-patterns/) | Recurring design problems and proven responses. |

### Safety engineer

| Step | Read | Why |
|---|---|---|
| 1 | [Notation and conventions](notation-and-conventions.md) | ASIL/QM notation and evidence labels. |
| 2 | [02-domains/body/07-diagnostics](../02-domains/body/07-diagnostics/) and [08-failure-modes](../02-domains/body/08-failure-modes/) | Diagnostics, degradation and failure-mode examples. |
| 3 | [08-standards](../08-standards/) | ISO 26262, ISO 21448 (SOTIF), ISO/SAE 21434 and related standards. |
| 4 | [07-problem-patterns](../07-problem-patterns/) | Patterns with root cause, detection, prevention and verification. |
| 5 | [specs/](../../specs/) | Hazard analysis, safety requirements and verification pairing in feature specs. |

### Student or newcomer

| Step | Read | Why |
|---|---|---|
| 1 | This page and the [glossary](glossary.md) | Shared vocabulary for the rest of the handbook. |
| 2 | [01-vehicle-ee-architecture](../01-vehicle-ee-architecture/) | How a modern vehicle's E/E system is put together. |
| 3 | [02-domains/body](../02-domains/body/) | A complete worked domain: functions, requirements, scenarios, interfaces, diagnostics, diagrams. |
| 4 | [06-design](../06-design/) | How the V-model ties requirements to verification. |
| 5 | [research/README.md](../../research/README.md) | The legacy research corpus for wider background reading. |

## Map of the book

| Part | Folder | What it covers |
|---|---|---|
| 00 | [00-front-matter](README.md) | This reading guide, notation and conventions, glossary, and contributing pointer. |
| 01 | [01-vehicle-ee-architecture](../01-vehicle-ee-architecture/) | Domain-based vs zonal vs central-HPC architecture, central HPC, gateways and networks, power modes. |
| 01b | [01b-vehicle-variants](../01b-vehicle-variants/) | Vehicle families, variant matrix and variant-to-ECU/use-case allocation. |
| 01c | [01c-sdv-zonal-architecture](../01c-sdv-zonal-architecture/) | SDV zonal derivation: 153 canonical ECU/vECU entries, 4 zones + HPC hosts, placement gates G1–G5, 8 domain deep dives, 9 modules / 35 applications, protocols, SoCs, flows and audits. |
| 01d | [01d-domain-ecu-vmodel](../01d-domain-ecu-vmodel/) | Web-verified domain- and ECU-based V-Model derivation: web-evidence reports, 8 domain V-Model specs, 24 per-ECU SWC dossiers, 3 flagship spec sets and peer audits. |
| 03b | [03b-networks](../03b-networks/) | Network topology catalogue, gateway routing, timing/load budgets, security zones and diagnostics over network. |
| 02 | [02-domains](../02-domains/) | Domain chapters; the first deep dive is [body](../02-domains/body/) with functions, requirements, scenarios, interfaces, diagnostics, failure modes, diagrams and deep dives. |
| 03 | [03-platform](../03-platform/) | Middleware (Classic/Adaptive AUTOSAR, SOME/IP, DDS), OS and hypervisor, HPC, diagnostics, OTA. |
| 04 | [04-requirements](../04-requirements/) | Traceability matrix and requirement conventions. |
| 05 | [05-scenarios](../05-scenarios/) | Scenario library and conventions. |
| 06 | [06-design](../06-design/) | Design methodology: V-model, SWC design, working concept. |
| 07 | [07-problem-patterns](../07-problem-patterns/) | Problem-pattern library (symptoms, root cause, detection, solution, prevention). |
| 08 | [08-standards](../08-standards/) | Standards map and compliance notes. |

## How `book/`, `ecus/`, and `specs/` relate

The repository separates three linked layers. They cross-reference each other rather than duplicate content.

| Layer | Where | Owns | Example IDs |
|---|---|---|---|
| Handbook narrative | `book/` | Domain-first story: functions, requirements, scenarios, interfaces, diagnostics, failure modes, problem patterns, ADRs. | `REQ-BODY-DOOR-014`, `SCN-BODY-EXT-012`, `PP-BODY-001`, `ADR-001` |
| ECU catalogue | [ecus/](../../ecus/) | ECU -> SWC -> use cases -> design: architecture, ports, state machines, traceability, working concepts. | `ECU-BODY-BCM`, `SWC-BCM-LIGHT`, `UC-BCM-LIGHT-001`, `IF-BCM-LIGHT-001` |
| Feature specs | [specs/](../../specs/) | Spec Kit features with paired V-Model artifacts validated by `spec-kit-v-model`. | `REQ-001`, `ATP-001-A`, `SYS-001`, `ARCH-001`, `MOD-001`, `HAZ-001` |

In practice: start with the vehicle feature in `book/`, allocate it to ECUs and SWCs in `ecus/`, and write formal, validator-checked specifications under `specs/NNN-feature/`. Reusable authoring shapes live in [templates/](../../templates/), cross-cutting Mermaid and SysML v2 sources in [diagrams/](../../diagrams/), and architecture decisions in [adr/](../../adr/). Every hand-written ID is defined in [Notation and conventions](notation-and-conventions.md) and the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

## Where to go next

- [Repository root README](../../README.md) - project purpose, repository map and contribution workflow.
- [SDV Zonal ECU Research Scope](../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) - orchestration, ID contract, placement gates G1–G5, and cross-verification protocol for the `book/01c-sdv-zonal-architecture/` derivation.
- [SDV V-Model Deep Research Protocol](../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) - web-evidence method, Spec Kit + v-model v0.7.2 conformance, deliverable contract, and verification gates for the `book/01d-domain-ecu-vmodel/` derivation.
- [Research-to-Engineering Evidence Bridge](research-evidence-bridge.md) - two-book contract, citation rules, and generated forward/reverse mapping between frozen `research/` IDs and living handbook pages.
- [Research corpus](../../research/README.md) - legacy research corpus, frozen: do not rewrite it. Background reading only.
- [Contributing to the book](contributing-to-the-book.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md) - how to add domains, functions, ECUs, requirements and scenarios.
- [Notation and conventions](notation-and-conventions.md) - IDs, record formats, ASIL/QM, evidence labels, diagram rules.
- [Glossary](glossary.md) - automotive software terms used across the handbook.
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - operational authoring and validation detail.
- Constitution (`../../.specify/memory/constitution.md`, local-only) - the principles that govern every page.
- [Templates](../../templates/) - domain, function, ECU, SWC, use-case, requirement, scenario, problem-pattern and ADR templates.
