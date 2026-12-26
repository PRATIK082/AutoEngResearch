# Contributing to the Book

This is a short pointer for adding content to the handbook. The full rules live in [CONTRIBUTING.md](../../CONTRIBUTING.md) (branch naming, commit style, PR and review checklists, changelog) and the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (authoring detail, ID blocks, validator layouts). The constitution (`../../.specify/memory/constitution.md`, local-only) lists the principles every page must satisfy. Identifier syntax and record formats are defined in [Notation and conventions](notation-and-conventions.md).

## Add a domain

1. Copy [templates/domain-template.md](../../templates/domain-template.md) to `book/02-domains/<domain>/README.md`.
2. Keep the ten required sections in order, from "Domain Scope and Boundaries" to "Related Domains and Links", followed by "Reality Cross-Check" and "References". See [book/02-domains/body/](../02-domains/body/) as the worked example.
3. Claim requirement and scenario ID blocks from the playbook before writing; do not exceed a block. Add the new domain to the map on the [front matter](README.md) page and to any index that lists domains.
4. Add supporting folders as needed: `03-functions/`, `04-requirements/`, `05-scenarios/`, `06-interfaces/`, `07-diagnostics/`, `08-failure-modes/`, `deep-dives/`, `diagrams/`.

## Add a function page

1. Copy [templates/function-template.md](../../templates/function-template.md) to `book/02-domains/<domain>/03-functions/<function>.md`.
2. Fill every section: purpose, actors and components, preconditions, inputs and outputs, state machine, normal/alternative/fault flows, requirements, scenarios, diagnostics, safety and security, failure modes and degradation, interfaces, open questions, reality cross-check and references.
3. Include at least five requirements with all nine fields and at least three Given/When/Then scenarios; cover normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake and diagnostics across the page. Add at least one Mermaid state machine.
4. Add a `## Reality cross-check` table with at least two independent public sources and cite every non-obvious claim. Link requirements and scenarios to the traceability matrix in [book/04-requirements/](../04-requirements/).

## Add an ECU or SWC page

1. Create `ecus/<domain>/<ecu>/README.md` from [templates/ecu-template.md](../../templates/ecu-template.md) with role, variants, I/O, network interfaces, power modes, safety/security, diagnostics, SWC inventory and open questions.
2. Add `architecture.md` (Mermaid block diagram, SWC list, interface table, scheduling/memory, startup/shutdown) and `requirements-trace.md` (SWC requirement -> body requirement -> scenario -> test).
3. Create each software component under `swcs/<name>.md` from [templates/swc-template.md](../../templates/swc-template.md), using [templates/use-case-template.md](../../templates/use-case-template.md) for use cases.
4. Reference the interfaces and IDs defined in the matching handbook page. Every body-domain ECU traceability table must reference at least one `REQ-BODY-*` requirement and one `SCN-BODY-*` scenario.

## Add other artifacts

| Artifact | Location | Start from |
|---|---|---|
| Requirement | Domain `04-requirements/` or function page | [requirement-template.md](../../templates/requirement-template.md) |
| Scenario | Domain `05-scenarios/` or function page | [scenario-template.md](../../templates/scenario-template.md) |
| Problem pattern | [book/07-problem-patterns/](../07-problem-patterns/) | [problem-pattern-template.md](../../templates/problem-pattern-template.md) |
| Architecture decision | [adr/](../../adr/) | [adr-template.md](../../templates/adr-template.md) |
| Feature specification | [specs/](../../specs/) `NNN-feature/v-model/` | playbook section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) and V-Model templates (`../../.specify/extensions/v-model/templates/`, local-only) |

## Definition of done (summary)

- [ ] All allocated files exist at their assigned paths; one H1 per file; required headings present and in order.
- [ ] Every domain has a README with its ten sections; body has at least nine detailed function pages.
- [ ] Each function page has at least five requirements, at least three Given/When/Then scenarios, a Mermaid state machine, diagnostics, safety/security, failure modes and reality cross-check.
- [ ] IDs follow [Notation and conventions](notation-and-conventions.md) and the playbook blocks; IDs are unique and are never renumbered or reused.
- [ ] Requirement and scenario records contain all nine and eight fields respectively.
- [ ] Claims carry sources with URLs; evidence labels are used; illustrative numbers are marked *(illustrative)*; no invented measurements, durations or prices.
- [ ] Relative links resolve, Mermaid diagrams parse, SysML v2 files are valid, and ASCII `->` is used where validators parse text.
- [ ] ECU pages list their SWCs and trace to `REQ-BODY-*` / `SCN-BODY-*`; the traceability matrix in [book/04-requirements/](../04-requirements/) is updated.
- [ ] For any touched `specs/` feature, the V-Model validators pass (see playbook section 8).
- [ ] Nothing outside your ownership was modified, and the PR checklist in [CONTRIBUTING.md](../../CONTRIBUTING.md) is complete.

## Full rules

- [CONTRIBUTING.md](../../CONTRIBUTING.md) - branch naming, commit message style, PR and review checklists, ID and diagram rules, changelog expectations.
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - repository map, authoring rules, ID blocks, validator layouts and commands.
- Constitution (`../../.specify/memory/constitution.md`, local-only) - evidence, safety/security, traceability, decomposition and diagram principles.
