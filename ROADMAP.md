# AutoEngResearch Roadmap

**Version:** 1.0.0 (2026-12-25)  
**Status:** Living plan - Phase 0 complete, Phase 1 in progress  
**Owner:** AutoEngResearch maintainer (Pratik Patil)  
**Companion documents:** Spec Kit + V-Model Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), Constitution (`.specify/memory/constitution.md`, local-only), Task.md (`Task.md`, local-only), [ADR index](adr/README.md), [CONTRIBUTING.md](CONTRIBUTING.md), [Problem patterns](book/07-problem-patterns/README.md)

This roadmap turns the repository direction in Task.md (`Task.md`, local-only) and the Spec Kit + V-Model Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) into phased, reviewable delivery. It covers both working layers described in the playbook: the domain and ECU handbook (`book/`, `ecus/`) and the Spec Kit / V-Model feature specs (`specs/`).

The phase sequence, target dates and role assignments are an engineering plan (**assumption**), not an external standard. Facts the plan depends on - standards, tool versions, domain scope - are cited inline and listed in [Sources and references](#13-sources-and-references).

## Table of contents

- [1. Purpose and how to read this roadmap](#1-purpose-and-how-to-read-this-roadmap)
- [2. Phase overview](#2-phase-overview)
- [3. Phase 0 - Foundation (Done)](#3-phase-0---foundation-done)
- [4. Phase 1 - Body domain deep dive and flagship V-Model specs (In progress)](#4-phase-1---body-domain-deep-dive-and-flagship-v-model-specs-in-progress)
- [5. Phase 2 - Remaining domains and platform (Planned)](#5-phase-2---remaining-domains-and-platform-planned)
- [6. Phase 3 - Zone controller and ECU catalogue expansion (Planned)](#6-phase-3---zone-controller-and-ecu-catalogue-expansion-planned)
- [7. Phase 4 - Reality cross-check, validation automation, and community review (Planned)](#7-phase-4---reality-cross-check-validation-automation-and-community-review-planned)
- [8. Phase 5 - Full traceability and release (Planned)](#8-phase-5---full-traceability-and-release-planned)
- [9. Roles and ownership](#9-roles-and-ownership)
- [10. Dependencies](#10-dependencies)
- [11. Risks and mitigations](#11-risks-and-mitigations)
- [12. Progress tracking and review cadence](#12-progress-tracking-and-review-cadence)
- [13. Sources and references](#13-sources-and-references)
- [14. Engineering atlas and interactive workbench direction](#14-engineering-atlas-and-interactive-workbench-direction)

## 1. Purpose and how to read this roadmap

Each phase states its objective, deliverables, success criteria, lead roles and dependencies. A phase is complete only when its success criteria are evidenced by links to merged files or validation output in the repository.

Every factual claim in this repository must be traceable to a source, and safety, security and traceability are non-negotiable principles (Constitution (`.specify/memory/constitution.md`, local-only)). The roadmap follows the same evidence rules: values such as phase durations or team sizes are deliberately omitted rather than guessed.

### Status markers

| Marker | Meaning |
|---|---|
| `Done` | Deliverables exist in the repository, pass the validation commands, and have been reviewed/merged. |
| `In progress` | Work is under way in the current wave or branch; files may exist as drafts and are not yet reviewed or merged. |
| `Planned` | Scope is agreed here; work has not started. Some folders or index pages may exist as empty scaffolds or seeds. |
| `Blocked` | Work cannot proceed. The blocker, owner and next review point are recorded in this file. |

## 2. Phase overview

| Phase | Theme | Status | Lead roles | Primary outcome |
|---|---|---|---|---|
| 0 | Foundation | `Done` | SW Architect, Requirements Engineer, SWE | Domain-first taxonomy, constitution, templates, playbook, Spec Kit + V-Model tooling, validation scripts. |
| 1 | Body deep dive and flagship V-Model specs | `In progress` | Domain Architect, Requirements Engineer, Safety Engineer, Security Engineer, SW Architect, SWE, Verification Engineer | Complete body domain chapter, ECU/SWC catalogue seeds, problem patterns, and three validator-checked feature specs. |
| 2 | Remaining domains and platform | `Planned` | Domain Architects, SW Architects, Safety Engineer, Security Engineer, Requirements Engineer | README-driven chapters for ADAS/AD, chassis, powertrain, infotainment, connectivity and the platform sections. |
| 3 | Zone controller and ECU catalogue expansion | `Planned` | SW Architect, SWE, Domain Architects, Verification Engineer | Deep zone-controller working concept and ECU/SWC coverage across domains. |
| 4 | Reality cross-check, validation automation, community review | `Planned` | Verification Engineer, Safety Engineer, Security Engineer, SWE, Domain Architects | Source-backed reality-check reports, CI validation gates, external review cycle. |
| 5 | Full traceability and release | `Planned` | Requirements Engineer, Verification Engineer, SW Architect, maintainer | End-to-end traceability for all domains, complete V-Model coverage, versioned release. |

## 3. Phase 0 - Foundation (Done)

**Objective:** make the repository domain-first while preserving the frozen research corpus, and install the templates, rules and tooling every later phase depends on.

| Area | Delivered | Evidence | Status |
|---|---|---|---|
| Repository taxonomy | Domain-first top-level layout (`book/`, `ecus/`, `specs/`, `diagrams/`, `templates/`, `adr/`) with `research/` kept frozen as an evidence corpus | [ADR-001](adr/ADR-001-domain-based-repository-taxonomy.md), Playbook section 1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | `Done` |
| Decision log | ADR-001 to ADR-005 accepted and indexed | [ADR index](adr/README.md) | `Done` |
| Constitution | Version 1.0.0: evidence before assertion, safety and security by design, traceability and V-Model pairing, domain-first decomposition, GitHub-renderable diagrams, small reviewable contributions | Constitution (`.specify/memory/constitution.md`, local-only) | `Done` |
| Handbook templates | 9 reusable templates: domain, function, requirement, scenario, problem-pattern, ADR, ECU, SWC, use-case | [templates/](templates/) (for example [domain-template.md](templates/domain-template.md)) | `Done` |
| Operational playbook | Version 1.0.0: repository map, authoring rules, ID rules for both layers, requirement and scenario formats, Mermaid rules, ECU/SWC conventions, V-Model order and validator commands | Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | `Done` |
| Spec Kit + V-Model tooling | GitHub Spec Kit 1.5.1, `spec-kit-v-model` 0.7.2, OpenCode integration, ISO 26262 domain overlay, paired artifact templates under `.specify/extensions/v-model/templates/` | [ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md), V-Model config (`.specify/extensions/v-model/v-model-config.yml`, local-only) | `Done` |
| Repository validation | `scripts/check_repo.mjs` (relative links, duplicate handbook IDs, counts) and `scripts/validate-mermaid.mjs` (parses every Mermaid block with the Mermaid parser) | [check_repo.mjs](scripts/check_repo.mjs), [validate-mermaid.mjs](scripts/validate-mermaid.mjs) | `Done` |

**Success criteria (met):**

- [x] `research/` content is preserved; new synthesis lives in the domain-first folders.
- [x] Every templated artifact type has a template and a documented record format.
- [x] V-Model validators are pinned and runnable with Windows PowerShell 5.1; the `pwsh` dependency of `run-v-model-gate.ps1` is documented as a known limitation ([ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)).
- [x] Link and Mermaid checks are available as repository scripts.

**Dependencies:** none remaining. Tool upgrades (Spec Kit, the V-Model extension, Mermaid) require a new or superseding ADR per [adr/README.md](adr/README.md).

## 4. Phase 1 - Body domain deep dive and flagship V-Model specs (In progress)

**Objective:** prove the full method on one domain. Body is the first deep-dive domain because it has many customer-visible functions, clear inputs and outputs, and rich fault scenarios; a body control module commonly handles lighting, locking, wipers, mirrors, windows, seats and convenience functions (Task.md (`Task.md`, local-only); [STMicroelectronics BCM overview](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html), accessed 2026-12-25). The decision is recorded in [ADR-003](adr/ADR-003-body-domain-as-first-deep-dive.md).

### Deliverables

| Workstream | Deliverables | Where | Status |
|---|---|---|---|
| Front matter and notation | Reading guide, notation and conventions, glossary, contributing guide for the book | [book/00-front-matter/README.md](book/00-front-matter/README.md), [notation-and-conventions.md](book/00-front-matter/notation-and-conventions.md), [glossary.md](book/00-front-matter/glossary.md) | `In progress` |
| Vehicle E/E architecture | Domain versus zonal comparison, central HPC, gateways and networks, power modes | [book/01-vehicle-ee-architecture/README.md](book/01-vehicle-ee-architecture/README.md) | `In progress` |
| Body domain chapter | Domain README with the 10 template sections; scope and ECU/component map covering BCM, door module, seat module, lighting driver, rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel and zone controller | [book/02-domains/body/README.md](book/02-domains/body/README.md), `01-scope.md`, `02-ecus-and-components.md` | `In progress` |
| Nine body function pages | `exterior-lighting.md`, `interior-lighting.md`, `door-control.md`, `window-control.md`, `mirror-control.md`, `seat-comfort.md`, `climate-control.md`, `wiper-and-washer.md`, `access-and-security.md` | `book/02-domains/body/03-functions/` | `In progress` |
| Three deep dives | Exterior lighting; seat and comfort; door and access | `book/02-domains/body/deep-dives/` | `In progress` |
| Requirements, scenarios and cross-cutting body pages | Stakeholder needs, requirement catalogue, scenarios, interfaces, diagnostics, failure modes, diagrams | `book/02-domains/body/04-requirements/` to `08-failure-modes/`, `diagrams/`; [body requirements README](book/02-domains/body/04-requirements/README.md) | `In progress` |
| Cross-domain requirement and scenario surfaces | Traceability matrix with worked examples; scenario library and conventions | [traceability-matrix.md](book/04-requirements/traceability-matrix.md), [traceability README](book/04-requirements/README.md), [scenario README](book/05-scenarios/README.md), [scenario conventions](book/05-scenarios/scenario-conventions.md) | `In progress` |
| Problem-pattern library | Library README plus at least five body-domain patterns; six seed patterns (`PP-BODY-001` to `PP-BODY-006`) are drafted | [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md) | `In progress` |
| ECU and SWC catalogue seeds | BCM, door module, seat module, lighting driver; seed entries for zone controller, ADAS domain controller, cockpit domain controller and vehicle control unit | `ecus/bcm/`, `ecus/door-module/`, `ecus/seat-module/`, `ecus/lighting-driver/`, `ecus/zone-controller/`, `ecus/adas-domain-controller/`, `ecus/cockpit-domain-controller/`, `ecus/vehicle-control-unit/` | `In progress` |
| Flagship V-Model feature specs | `001-walk-away-locking` (walk-away locking, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`), `002-auto-light-control` (`SCN-BODY-EXT-012`), `003-anti-pinch-window` (`SCN-BODY-WIN-001`) | [specs/001-walk-away-locking/](specs/001-walk-away-locking/), [specs/002-auto-light-control/](specs/002-auto-light-control/), [specs/003-anti-pinch-window/](specs/003-anti-pinch-window/) | `In progress` |
| Vehicle-to-code level chains | Requirement decomposition standard, template, 35 chain documents across EPB exemplar, specs, body functions/deep dives, ECUs, domains and platform, plus SWE.4 code-level safety patterns | [Requirement Decomposition Standard](docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Level-Chain Index](book/06-design/level-chain-index.md), [Level-Chain Traceability Hub](book/04-requirements/level-chain-traceability.md) | `In progress` |

### Phase 1 success criteria

- [ ] `book/02-domains/body/README.md` contains all 10 sections of [templates/domain-template.md](templates/domain-template.md) in order, plus Reality cross-check and References.
- [ ] Each of the 9 function pages has at least 5 requirements with the nine handbook fields (`ID`, `Title`, `Requirement`, `Rationale`, `ASIL`, `Source`, `Verification`, `Linked Scenarios`, `Status`), at least 3 Given/When/Then scenarios with `Fault Injection` and `Recovery` fields, at least one Mermaid state machine, diagnostics (DTC/UDS), safety and security considerations, and failure modes with degradation.
- [ ] Deep dives cover the Task.md (`Task.md`, local-only) feature lists:
  - exterior lighting: low beam, high beam, DRL, position lamp, turn indicator, brake lamp, reverse lamp, rear fog lamp, hazard, welcome and goodbye lighting, automatic light control, bulb/LED failure detection, limp-home behaviour, telltales;
  - seat and comfort: position adjustment, memory, heating, ventilation, massage, lumbar support, easy entry, occupant detection, anti-pinch where applicable;
  - door and access: central locking, remote locking, keyless entry, walk-away locking, child lock, soft close, power sliding door, obstacle detection, door ajar detection, theft alarm.
- [ ] All body IDs are unique across `book/`, `ecus/` and `specs/`, stay inside the owner blocks in Playbook section 3.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), and the mandatory examples (`REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-EXT-012`) exist.
- [ ] [book/04-requirements/traceability-matrix.md](book/04-requirements/traceability-matrix.md) links stakeholder needs, system requirements, software requirements, scenarios and verification methods with worked examples.
- [ ] The body ECU map covers all 11 elements (BCM, door module, seat module, lighting driver, rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel, zone controller); each body ECU traceability table references at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario (Playbook section 7 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).
- [ ] At least 5 problem patterns use the [problem-pattern template](templates/problem-pattern-template.md), cite sources, and label illustrative numbers.
- [ ] Each flagship spec passes `validate-artifact-status.ps1` and the five coverage validators (`validate-requirement-coverage.ps1`, `validate-system-coverage.ps1`, `validate-architecture-coverage.ps1`, `validate-module-coverage.ps1`, `validate-hazard-coverage.ps1`) with exit code 0 for all five coverage checks, and its `traceability-matrix.md` is regenerated with `build-matrix.ps1`.
- [ ] `node scripts/check_repo.mjs`, `node scripts/validate-mermaid.mjs`, and `node scripts/validate-level-chains.mjs` pass from the repository root.
- [ ] `research/` is untouched; vendored `.specify/` PowerShell scripts were patched only for Windows PowerShell 5.1 compatibility (UTF-8 BOM, removal of PS7 `??`, core-schema project root fix) and remain otherwise unmodified.

**Lead roles:** Domain Architect (chapter structure, ECUs, functions), Requirements Engineer (needs, requirements, ID blocks, traceability), Safety Engineer (ASIL context, hazards, degradation), Security Engineer (access/security function, R155/R156 considerations), SW Architect (ECU/SWC allocation, platform choices), SWE (SWC pages, diagnostics, implementations of design choices), Verification Engineer (scenarios, test pairing, validator runs).

**Dependencies:** Phase 0 templates, playbook and validators; public standards and vendor sources (see [section 13](#13-sources-and-references)); review capacity of all seven roles before merging.

**Exit gate:** all criteria above are checked with links in the pull request that closes Phase 1; the status markers in this file and in the README map are updated in the same change.

## 5. Phase 2 - Remaining domains and platform (Planned)

**Objective:** repeat the Phase 1 method for the remaining domains and complete the platform sections, using the body chapter as the reference implementation. The initial domain set is `adas`, `body`, `chassis`, `powertrain`, `infotainment` and `connectivity` ([ADR-001](adr/ADR-001-domain-based-repository-taxonomy.md), rule 2); platform topics live under `book/03-platform/` rather than under a vehicle domain.

Some domain READMEs (`adas`, `chassis`, `powertrain`, `connectivity`) and platform pages (`diagnostics`, `hpc`, `middleware`, `os-and-hypervisor`) are being seeded during the Phase 1 wave. Those seeds count as starts; Phase 2 completes them and adds the remaining chapters.

### Deliverables

| Area | Scope to cover (from Task.md and playbook) | Planned deliverables | Status |
|---|---|---|---|
| ADAS/AD | Perception, sensor fusion, planning, parking, driver monitoring; cameras, radar, lidar, ultrasonic sensors, ADAS domain controller; high compute, Adaptive AUTOSAR or RTOS, SOTIF | Domain README (10 sections), function pages, requirements and scenarios, ECU entries, reality cross-check | `Planned` |
| Chassis | Steering, braking, suspension, stability control; EPS, ESC, EPB, air suspension, steer-by-wire; ASIL-D deterministic control and fault degradation | Domain README, function pages, hazard-oriented requirements and degradation scenarios | `Planned` |
| Powertrain | Engine, transmission, e-motor, inverter, battery, thermal management; ECM, TCU, VCU, MCU, BMS, thermal controller; real-time control, torque coordination, diagnostics | Domain README, function pages, requirements and scenarios, ECU entries | `Planned` |
| Infotainment | Cluster, HMI, audio, navigation, phone, media, rear-seat screens; cockpit domain controller, display ECU, audio amplifier; Adaptive AUTOSAR, Linux, Android Automotive, QNX | Domain README, function pages, platform decision notes, reality cross-check | `Planned` |
| Connectivity | Telematics and connectivity boundary, external communication interfaces, security and update touchpoints, coordination with middleware and OTA | Domain README, interface and security-focused requirements and scenarios | `Planned` |
| Platform: middleware | Classic AUTOSAR, Adaptive AUTOSAR, service-oriented communication, SOME/IP, DDS, execution management, health management, diagnostics, OTA; decision table for Classic versus Adaptive | Middleware README and pages | `Planned` |
| Platform: OS and hypervisor | Hypervisor and mixed-criticality isolation, safe and non-safe guests, boot and scheduling concerns | OS and hypervisor README and pages | `Planned` |
| Platform: HPC | Central and domain high-performance computers, software stacks, consolidation and thermal/power constraints | HPC README and pages | `Planned` |
| Platform: diagnostics | UDS services (ISO 14229), DTC handling, diagnostics architecture | Diagnostics README and pages | `Planned` |
| Platform: OTA | Software update architecture, A/B partitions, rollback, update management | OTA README and pages | `Planned` |

### Phase 2 success criteria

- [ ] `adas`, `chassis`, `powertrain`, `infotainment` and `connectivity` each have a README with all 10 sections of the domain template, a Reality cross-check table, and at least two independent public sources.
- [ ] Each domain has at least one detailed function or feature deep dive with requirements, Given/When/Then scenarios, a Mermaid state machine, diagnostics, and failure modes, following the Phase 1 body pattern.
- [ ] Domain ID prefixes and number blocks are agreed in Playbook section 3.1 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) before authoring starts, so IDs stay unique across `book/`, `ecus/` and `specs/`.
- [ ] The platform section covers every middleware topic listed in Task.md (`Task.md`, local-only) and includes an explicit Classic versus Adaptive AUTOSAR decision table; AUTOSAR Classic and Adaptive are described from public AUTOSAR sources ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/), accessed 2026-12-25).
- [ ] ADAS/AD content includes SOTIF considerations referencing ISO 21448; chassis content states ASIL-D deterministic-control and fault-degradation concerns; powertrain content covers torque coordination and diagnostics (Task.md (`Task.md`, local-only); [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), accessed 2026-12-25).
- [ ] Each new domain page links up to the E/E architecture section and out to ECUs and platform pages; `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` pass.

**Lead roles:** Domain Architects for each domain, SW Architects for platform chapters, Requirements Engineer, Safety Engineer (chassis/powertrain/ADAS), Security Engineer (connectivity/infotainment), Verification Engineer.

**Dependencies:** Phase 1 reference pattern and ID conventions; the E/E architecture section (`book/01-vehicle-ee-architecture/`); external sources for AUTOSAR and standards; review capacity.

## 6. Phase 3 - Zone controller and ECU catalogue expansion (Planned)

**Objective:** deepen the ECU / SWC layer and investigate zone controllers as a concrete architecture option. Body, chassis and powertrain are the strongest candidates for zonal consolidation, while ADAS and infotainment require higher compute (Task.md (`Task.md`, local-only); [McKinsey zonal compute analysis](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute), [Bosch E/E architecture](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/), accessed 2026-12-25). The taxonomy itself treats domain grouping as functional rather than topological ([ADR-001](adr/ADR-001-domain-based-repository-taxonomy.md), rule 3).

### Deliverables

| Workstream | Deliverables | Status |
|---|---|---|
| Zone controller deep dive | Complete `ecus/zone-controller/` entry: README, architecture, SWCs, requirements trace, `design.md` and `working-concept.md` (power budget, pin/interface list, startup/shutdown timing, diagnostics, degradation) per Playbook section 7 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | `Planned` |
| Body component coverage | Every element of the body ECU/component map is documented: ECUs as ECU folders (BCM, door module, seat module, lighting driver, zone controller) and non-ECU components (rain and light sensor, latch switch, window motor, mirror motor, seat motor, HVAC panel) as component or interface sections linked from the body ECU map | `Planned` |
| Cross-domain ECU catalogue | Representative ECUs for each Phase 2 domain (for example camera/radar/lidar/ultrasonic sensors and ADAS domain controller; EPS, ESC, EPB; ECM, TCU, MCU, BMS, thermal controller; cockpit domain controller, display ECU, audio amplifier; telematics unit), starting from the `ecus/` seeds | `Planned` |
| SWC detail | SWC pages with purpose, ports, data types, state machines, sequence diagrams, use cases, requirements, scenarios and error handling; `requirements-trace.md` per ECU linking SWC requirements to body or domain requirements and scenarios | `Planned` |
| Zonal feature spec | One Spec Kit / V-Model feature under `specs/` for a cross-domain zonal function once the zone controller architecture baseline is reviewed | `Planned` |

### Phase 3 success criteria

- [ ] `ecus/zone-controller/` contains the full ECU page set including `design.md` and `working-concept.md`, with labelled illustrative values and a Reality cross-check.
- [ ] All 11 body map elements are traceable from `book/02-domains/body/02-ecus-and-components.md` to an ECU folder or component/interface section.
- [ ] Every ECU page in `ecus/` has README, architecture, SWC pages and `requirements-trace.md`; every page links to at least one requirement and one scenario in its owning domain.
- [ ] Every SWC page has named ports, requirements, use cases and at least one sequence or state diagram that passes `node scripts/validate-mermaid.mjs`.
- [ ] At least one zonal feature spec passes all V-Model validators, or the phase records a documented decision not to add one yet.

**Lead roles:** SW Architect (zone controller and ECU/SWC allocation), SWE (ECU/SWC pages, working concepts, diagnostics), Domain Architects (component coverage), Safety Engineer (zone controller isolation and degradation), Verification Engineer (traceability).

**Dependencies:** Phase 2 domain chapters and ECU seeds; body ECU map from Phase 1; [ADR-005](adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) diagram standard; architecture baseline in `book/01-vehicle-ee-architecture/`.

## 7. Phase 4 - Reality cross-check, validation automation, and community review (Planned)

**Objective:** test the handbook against real automotive practice and make the validation gates reliable. Reality cross-checks are already required on major pages (Playbook section 2 (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)); this phase turns that into a tracked programme, hardens the baseline CI workflow, and opens the repository to structured external review.

### Deliverables

| Workstream | Deliverables | Status |
|---|---|---|
| Reality cross-check reports | Reports under `docs/reality-check/` for each domain, ECU and platform area: Claim, Reality / source, Notes, at least two independent public sources per domain/ECU/function page, and labelled gaps | `Planned` |
| Evidence audit | Sample audit that every numeric limit, timeout, current or latency is either sourced or labelled `(illustrative)` / assumption; stale or changed standards editions flagged for update | `Planned` |
| CI validation gates | Baseline `.github/workflows/docs-quality.yml` (created with the contributing guide) runs `node scripts/check_repo.mjs`, `node scripts/validate-mermaid.mjs`, the six V-Model validators and `build-matrix.ps1` for every `specs/*/v-model` on pull requests and pushes to `main`; Phase 4 hardens it with required status checks and fixes any gaps found | `In progress` |
| Tooling hardening | Optional one-command validator wrapper that works without `pwsh`; repository-wide ID uniqueness check across `book/`, `ecus/` and `specs/`; optional template-heading check | `Planned` |
| Community review | Issue and PR templates under `.github/` used for intake; an external review round per domain; findings triaged with disposition (accepted, deferred with open question, rejected with reason) | `Planned` |

### Phase 4 success criteria

- [ ] `docs/reality-check/` holds at least one report per domain and per platform area, each citing two or more independent public sources with access dates.
- [ ] Every domain, ECU and function page carries a Reality cross-check table that matches the report or page sources.
- [ ] CI runs the link, Mermaid and V-Model gates on every pull request; required checks are documented in `CONTRIBUTING.md`; the workflow is verified on a pull request that includes at least one V-Model feature.
- [ ] The repository-wide ID uniqueness check and the no-`pwsh` validator wrapper (if built) are documented and referenced from the playbook.
- [ ] At least one external review round per completed domain is recorded, with all high-severity findings resolved or tracked as open questions.

**Lead roles:** Verification Engineer (source review, CI gates), Safety Engineer and Security Engineer (safety/security evidence review), SWE (automation and ID checks), Domain Architects and SW Architects (responding to findings), maintainer (community process).

**Dependencies:** Phase 1 to Phase 3 content to review; a CI runner with Windows PowerShell 5.1 or `pwsh`; external reviewers; access to public standards pages and vendor documentation (paywalled standards are cited through public catalogue pages and previews, as done in the body pages).

## 8. Phase 5 - Full traceability and release (Planned)

**Objective:** close the loop from stakeholder need to verification for every domain, and publish a versioned handbook release.

### Deliverables

| Workstream | Deliverables | Status |
|---|---|---|
| End-to-end traceability | Every handbook requirement traces to a stakeholder need or system requirement and to at least one scenario and verification method; domain traceability pages and the [traceability matrix](book/04-requirements/traceability-matrix.md) are complete | `Planned` |
| Feature-spec coverage | Each domain has at least one Spec Kit / V-Model feature spec under `specs/`; each spec passes the validators with 100% requirement, system, architecture, module and hazard coverage, and its matrix is built with `build-matrix.ps1` | `Planned` |
| Release package | Versioned release notes and changelog, dated validation evidence, open-gap register (unresolved questions and deferred findings), and updated README/ROADMAP status | `Planned` |
| Publication and maintenance | Git tag for the release, archived validation log, and an agreed cadence for re-checking standards editions and vendor claims | `Planned` |

### Phase 5 success criteria

- [ ] No handbook requirement is without a scenario and verification method; no scenario is without a requirement ([scenario template](templates/scenario-template.md) rules).
- [ ] Every domain has at least one validator-passing feature spec; all five coverage validators exit 0 for each spec.
- [ ] `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` pass on the release commit, and the CI workflow from Phase 4 is green.
- [ ] The release notes list versions, validation evidence, known limitations and open questions.
- [ ] The copyright and attribution in the repository are preserved ([COPYRIGHT.md](COPYRIGHT.md)).

**Lead roles:** Requirements Engineer (traceability completeness), Verification Engineer (coverage and validation evidence), SW Architect (architecture and feature-spec alignment), maintainer (release, changelog, tags).

**Dependencies:** Phases 1 to 4 complete; stable ID allocation and templates; CI automation.

## 9. Roles and ownership

One contributor may hold several roles on a small team. To keep safety and security evidence honest, the reviewer of a hazard analysis, security requirement or ASIL assignment should not be its sole author. Role definitions follow the artifact responsibilities in the playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and constitution (`.specify/memory/constitution.md`, local-only).

| Role | Accountability | Key artefacts | Phase focus |
|---|---|---|---|
| Domain Architect | Domain scope and boundaries, function decomposition, ECU/component map, domain-level diagrams | Domain README, scope, ECU map, function page structure, deep-dive scope, new ADR proposals | Phase 1, Phase 2, Phase 3 |
| Safety Engineer | Functional safety content: ASIL context from HARA, safe states, degradation, hazard analysis | ASIL/QM fields and rationale, failure modes, `hazard-analysis.md` and `HAZ-*` rows, SOTIF notes where applicable | Phase 1, Phase 2, Phase 4, Phase 5 |
| Security Engineer | Cybersecurity content: threat analysis and risk assessment input, security requirements, update/security boundaries | Security requirements, access/security and connectivity content, R155/R156 considerations, secure update notes | Phase 1, Phase 2, Phase 3, Phase 4 |
| Requirements Engineer | Requirement quality, stakeholder needs, ID allocation, bidirectional traceability | `StR-*`, `REQ-BODY-*`/domain requirements, traceability matrices, ID blocks in the playbook | Phase 1, Phase 2, Phase 5 |
| SW Architect | Allocation to ECUs and SWCs, interfaces and ports, platform choices, architecture decisions | ECU architecture pages, SWC lists, interface tables, `architecture-design.md`, Classic versus Adaptive decisions, ADRs | Phase 1, Phase 2, Phase 3, Phase 5 |
| SWE | Detailed software design, diagnostics, working concepts, implementation-ready behaviour | SWC pages, `module-design.md`, DTC/UDS details, working concepts, tooling scripts | Phase 1, Phase 3, Phase 4 |
| Verification Engineer | Scenarios, test procedures, coverage validators, traceability checks, CI gates | `SCN-*`, `ATP-*`, `STP-*`, `ITP-*`, `UTP-*`, traceability matrices, validation evidence, reality-check reports | Phase 1, Phase 3, Phase 4, Phase 5 |

## 10. Dependencies

| Dependency | Needed by | Type | Status / notes |
|---|---|---|---|
| Templates, playbook, constitution, validation scripts | All phases | Internal | `Done` in Phase 0. |
| Pinned Spec Kit 1.5.1 and `spec-kit-v-model` 0.7.2 toolchain; Windows PowerShell 5.1 invocation (no `pwsh`) | V-Model feature specs, Phase 4 CI | Tooling constraint | Active. Upgrades need a new ADR ([ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)); `run-v-model-gate.ps1` is not usable while `pwsh` is absent. |
| Architecture baseline in `book/01-vehicle-ee-architecture/` | Phase 2 domains, Phase 3 zone controller | Internal content | `In progress`. |
| Body chapter, ECU map and flagship specs | Phase 2 reference pattern, Phase 3 body component coverage, Phase 5 | Internal content | `In progress`. |
| Remaining domains and platform chapters | Phase 3 representative ECUs, Phase 5 traceability | Internal content | `Planned`. |
| Zone controller working concept | Phase 5 coverage of zonal functions | Internal content | `Planned`. |
| Public standards, regulations and vendor sources (ISO 26262, ISO 21448, ISO/SAE 21434, UNECE R155/R156, ISO 24089, AUTOSAR) | Evidence tables, ASIL/security content, reality cross-checks | External | Ongoing. Standards are paywalled; cite public catalogue pages, previews and official regulators where possible. |
| Reviewer capacity across safety, security and verification roles | Every phase gate | People | Ongoing risk (see [section 11](#11-risks-and-mitigations)). |
| CI runner with `pwsh` or Windows PowerShell 5.1 | Phase 4 automation | Infrastructure | Baseline workflow exists at `.github/workflows/docs-quality.yml`; required checks and hardening are `Planned`. |

## 11. Risks and mitigations

Impacts, likelihoods and mitigations below are engineering assessments (**assumption**) for planning, not empirical data.

| Risk | Impact | Likelihood | Mitigation | Owner |
|---|---|---|---|---|
| Breadth outruns review depth as six domains and platform chapters open up | High | Medium | Finish the body chapter and three flagship specs as the reviewed reference before scaling Phase 2; one domain per PR series; phase gates | Domain Architect, maintainer |
| Requirement, scenario or pattern ID drift across parallel authors | High | Medium | Allocate ID blocks in playbook section 3.1; never reuse or renumber IDs; `check_repo.mjs` duplicate check; add cross-layer uniqueness check in Phase 4 | Requirements Engineer |
| Unsourced numeric limits, stale standard editions or vendor claims presented as facts | High | Medium | Evidence labels (`normative`, `vendor`, `assumption`, `(illustrative)`); Reality cross-check on major pages; Phase 4 evidence audit; cite clause families only when verified | Safety Engineer, Verification Engineer |
| Broken relative links or stale index pages as files move | Medium | Medium | `check_repo.mjs` on every change; index updates in the same PR; CI enforcement in Phase 4 | SWE |
| Mermaid syntax regressions or unreadable diagrams | Medium | Medium | `validate-mermaid.mjs`; diagram rules (quoted labels, ASCII hyphens, small diagrams); SysML v2 for formal views per [ADR-005](adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) | Verification Engineer |
| Validator friction: no `pwsh`, seven manual V-Model commands, verbose artifacts with placeholders | Medium | High | Follow playbook section 8.1 to run inner validators individually; keep versions pinned; optional wrapper and CI in Phase 4 | SWE, maintainer |
| Scope creep into frozen `research/` or vendored `.specify/` files | Medium | Low | Constitution and ADR rules; path ownership in pull requests; reject out-of-scope diffs | Maintainer |
| Safety or security overclaim (ASIL assignment or compliance implied without item-level HARA/TARA and sign-off) | High | Medium | Treat ASILs as context unless derived from a documented HARA; the ISO 26262 overlay is not a safety case ([ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)); Safety and Security Engineer review | Safety Engineer, Security Engineer |
| Maintainer and reviewer bottleneck | Medium | Medium | Small PRs, templates and clear definition of done; delegate roles; external review rounds in Phase 4 | Maintainer |
| Fast-moving E/E architecture facts (zonal, central HPC) become dated | Medium | Medium | Prefer public sources with access dates, label vendor claims, re-check in Phase 4 | SW Architect |
| Feature specs drift from handbook requirements | Medium | Medium | Explicit ID links between layers; traceability matrices built with `build-matrix.ps1`; Phase 5 end-to-end traceability audit | Requirements Engineer, Verification Engineer |

## 12. Progress tracking and review cadence

- **Status changes are evidence-backed.** Change a marker to `Done` only in a PR that links the merged files and validation results satisfying the phase criteria.
- **Blockers are recorded.** If a deliverable cannot proceed, mark the affected row `Blocked`, name the blocker, owner and next review point.
- **Phase gate review.** Before a phase is marked `Done`, a reviewer confirms every success-criteria checkbox with evidence; unchecked criteria are either completed, deferred with a reason, or moved to a later phase.
- **Roadmap changes are reviewed like content.** Phase scope changes, new phases and reordering update this file in the same PR that changes the related content, with an ADR when a structural decision changes ([adr/README.md](adr/README.md)).
- **Versioning.** Increment this document's version when phases or scope change; note the date in the header.

## 13. Sources and references

All web sources were accessed 2026-12-25. Standards are paywalled; links point to public catalogue or regulator pages used elsewhere in this repository.

### Internal repository sources

| Source | Used for |
|---|---|
| Task.md (`Task.md`, local-only) | Repository direction, domain coverage table, body deep-dive scope, middleware and architecture scope, problem-pattern knowledge base, definition of done. |
| Spec Kit + V-Model Playbook (`docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | Repository map, authoring rules, ID rules, ECU/SWC conventions, V-Model artifact order and validator commands. |
| Constitution (`.specify/memory/constitution.md`, local-only) | Non-negotiable principles and quality gates. |
| [ADR index](adr/README.md), [ADR-001](adr/ADR-001-domain-based-repository-taxonomy.md), [ADR-003](adr/ADR-003-body-domain-as-first-deep-dive.md), [ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md), [ADR-005](adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) | Taxonomy, body-first decision, pinned tooling and validator invocation, diagram standards. |
| [ADR-002](adr/ADR-002-separate-requirements-scenarios-and-design-artifacts.md) | Separation and pairing of requirements, scenarios, design and test artifacts. |
| [check_repo.mjs](scripts/check_repo.mjs), [validate-mermaid.mjs](scripts/validate-mermaid.mjs) | Repository validation gates. |
| [book/01-vehicle-ee-architecture/README.md](book/01-vehicle-ee-architecture/README.md) | Architecture transition context and zonal/domain/HPC evidence. |
| [book/04-requirements/traceability-matrix.md](book/04-requirements/traceability-matrix.md) | Existing traceability baseline. |
| [book/05-scenarios/README.md](book/05-scenarios/README.md) | Flagship feature examples (`001-walk-away-locking`, `002-auto-light-control`, `003-anti-pinch-window`). |
| [book/07-problem-patterns/README.md](book/07-problem-patterns/README.md) | Problem-pattern library conventions and seed patterns. |

### External standards, regulations and public sources

| Source | Relevance to the roadmap |
|---|---|
| [ISO 26262-1:2018 - Road vehicles - Functional safety](https://www.iso.org/standard/68383.html) | ASIL/QM terminology, functional safety context for Phases 1-5; ISO 26262-3 HARA referenced through the safety roles and hazard analysis. |
| [ISO 21448:2022 - Safety of the intended functionality](https://www.iso.org/standard/77490.html) | SOTIF considerations for ADAS/AD in Phase 2 and relevant body functions. |
| [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) | Cybersecurity engineering context for security requirements and Phase 4 review. |
| [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) | Cybersecurity management context for access, connectivity and update content. |
| [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | Software update context for OTA and update-related requirements. |
| [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) | Software update engineering context for platform OTA content in Phase 2. |
| [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) | Classic AUTOSAR references for body, chassis, powertrain and platform middleware content. |
| [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform/) | Adaptive AUTOSAR references for ADAS, infotainment and platform middleware content. |
| [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | Vendor view of the transition toward vehicle computers and zone controllers (vendor claim). |
| [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) | Analyst view on zonal suitability of body, chassis and powertrain versus compute-heavy ADAS and infotainment (analyst estimate). |
| [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) | Vendor overview of typical BCM functions used to justify the body-first deep dive. |
| [GitHub Spec Kit](https://github.com/github/spec-kit), [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) | Tooling pinned in Phase 0 through [ADR-004](adr/ADR-004-adopt-spec-kit-and-v-model-extension.md). |

## 14. Engineering atlas and interactive workbench direction

**Status:** Architecture direction documented; interactive application remains proposed, not implemented.

The repository now provides a connected engineering-atlas information model in [docs/ENGINEERING-ATLAS.md](docs/ENGINEERING-ATLAS.md), an ECU/SWC record contract in [docs/ECU-SOFTWARE-COMPONENT-MODEL.md](docs/ECU-SOFTWARE-COMPONENT-MODEL.md), lifecycle and traceability guidance in [docs/END-TO-END-LIFECYCLE-AND-TRACEABILITY.md](docs/END-TO-END-LIFECYCLE-AND-TRACEABILITY.md), a source-backed technology baseline in [docs/AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md](docs/AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md), and bounded AI engineering guidance in [docs/AI-ASSISTED-ENGINEERING-INTELLIGENCE.md](docs/AI-ASSISTED-ENGINEERING-INTELLIGENCE.md).

The longer-term application direction is defined in [docs/AUTOENG-PLATFORM-ARCHITECTURE.md](docs/AUTOENG-PLATFORM-ARCHITECTURE.md). It proposes a local-first workbench for vehicle architecture exploration, ECU/SWC inspection, requirements authoring, traceability graph traversal, V-Model evidence and source-grounded AI assistance. The repository remains the canonical source until a reviewed synchronization architecture is adopted.

### Proposed product increments

| Increment | Outcome | Exit evidence |
|---|---|---|
| P0 | Stabilize IDs, schemas, templates and content status | Deterministic link, ID, schema and diagram validation |
| P1 | Read-only static architecture explorer | Source-linked vehicle/domain/ECU/SWC navigation and accessibility review |
| P2 | Generated catalogue and index | Reproducible parsing, provenance and validation report |
| P3 | Typed traceability graph | Ancestor/descendant and change-impact queries with test coverage |
| P4 | ARXML and network-description ingestion | Parser fixtures, schema handling and preservation of source element paths |
| P5 | Reviewable authoring | Draft patch, validation, Git diff and human PR approval |
| P6 | Evidence-grounded AI assistance | Evaluation set, citation/provenance metrics, privacy controls and human review |

These are proposed increments, not completed deliverables. Build a small vertical slice and record ADRs before committing to frontend, backend, database, graph or model technology choices.

### Baseline accuracy note

The current `main` tree has eight ECU package directories and 33 SWC records. Four additional ECU packages and ten SWC records are an expansion target, not current inventory. The vehicle-variant and network architecture directories currently contain their new index/authoring-contract pages; the full matrices and topology catalogues remain planned. See [the live ECU catalogue index](ecus/README.md) and [the two-layer improvement plan](docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md).
