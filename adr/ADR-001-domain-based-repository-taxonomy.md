# ADR-001: Domain-Based Repository Taxonomy

- **Status:** Accepted
- **Date:** 2026-12-25
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Research contributors, domain authors, reviewers, research agents
- **Supersedes:** none

## Context

AutoEngResearch started as a topic-first research corpus under `research/`: a 289-record collection organized by workstream (`W1`-`W7`), theme (`G1`-`G11`), next-generation topic (`NG0`-`NG10`), and a `book/` of chapters arranged by lifecycle part. That layout suits literature collection and evidence tracing, but it scatters one automotive domain across many folders. Answering a question such as "how does body exterior lighting behave from requirement to ECU?" requires visiting several unrelated workstream and theme files.

Task.md (`../Task.md`, local-only) sets a different direction: keep the existing `book/` content, but make the repository **domain-first** rather than topic-first, with a repeatable structure for every automotive domain covering requirements, scenarios, interfaces, diagrams, failure modes, and traceability. The Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) extends that structure with an ECU catalogue and a feature-spec layer.

Forcing functions and constraints:

- **Growth and ownership.** New handbook pages, ECU pages, feature specs, templates, and decisions need predictable paths so reviewers and delegated agents can be given non-overlapping file ownership.
- **Two working layers.** The handbook layer (`book/`, `ecus/`) must stay linked to the regulated feature layer (`specs/`), while cross-cutting diagrams and decisions need a single home.
- **Architecture transition.** Vehicles are moving toward zonal controllers and central HPC, but functions are still grouped by vehicle domain. The taxonomy must explain both models without forcing one topology onto the content.
- **Evidence preservation.** The legacy `research/` corpus is already referenced and valuable; a big-bang rewrite or move would break links and consume effort without improving evidence quality.
- **Tooling.** GitHub Markdown rendering, pull-request review, validators, and text-first authoring favor a small, flat set of top-level content directories.

## Decision

Adopt a **domain-first repository taxonomy** with top-level `book/`, `ecus/`, `specs/`, `diagrams/`, `templates/`, and `adr/` directories, while preserving `research/` unchanged as a frozen evidence corpus.

### Top-level layout

| Path | Purpose | Placement rule |
|---|---|---|
| `book/` | Domain-first handbook: narrative, functions, requirements, scenarios, design method, problem patterns, standards | Numbered sections from the playbook: `00-front-matter/`, `01-vehicle-ee-architecture/`, `02-domains/<domain>/`, `03-platform/`, `04-requirements/`, `05-scenarios/`, `06-design/`, `07-problem-patterns/`, `08-standards/`. |
| `ecus/` | ECU and SWC catalogue | One folder per ECU, such as `ecus/bcm/`, with README, architecture, `swcs/`, and `requirements-trace.md`. |
| `specs/` | Feature-level Spec Kit + V-Model work | `specs/NNN-kebab-name/` with `spec.md`, `plan.md`, `tasks.md`, and `v-model/`. |
| `diagrams/` | Cross-cutting diagram sources | Page-local Mermaid stays in its page; formal SysML v2 models live in `diagrams/sysml/`. |
| `templates/` | Reusable authoring templates | One template per artifact type, including `templates/adr-template.md`. |
| `adr/` | Architecture Decision Records | One file per decision plus the index; see [adr/README.md](README.md). |
| `research/` | Legacy topic-first research corpus | Frozen evidence: cite it, do not rewrite, move, or add new content inside it. |

Supporting locations stay outside the handbook taxonomy: `docs/` (playbook, reality-check reports), `.specify/` and `.opencode/` (Spec Kit and agent tooling), `.github/` (PR/issue templates and workflows), `engineering/` (tooling code), `scripts/` (repository checks), and `assets/` (branding).

### Rules

1. **Subject first, artifact type second.** A domain is the primary navigation unit under `book/02-domains/<domain>/`; inside it, artifact types have stable subfolders (functions, requirements, scenarios, interfaces, diagnostics, failure modes, deep dives, diagrams).
2. **The initial domain set** is `adas`, `body`, `chassis`, `powertrain`, `infotainment`, and `connectivity` (Task.md "Domain coverage"). Platform topics (middleware, OS and hypervisor, HPC, diagnostics, OTA) live under `book/03-platform/` rather than under a vehicle domain.
3. **Domain grouping is functional, not topological.** A function belongs to its vehicle domain (for example, exterior lighting is Body) even when it is deployed on a zonal controller or central HPC. Domain versus zonal trade-offs and central-HPC concerns are explained in `book/01-vehicle-ee-architecture/` and `book/03-platform/`.
4. **`research/` is preserved, not migrated.** New synthesis goes into `book/`, `ecus/`, `specs/`, `diagrams/`, or `adr/` and cites `research/` records where they provide evidence. Existing `research/` files and links remain valid.
5. **One decision log.** Cross-cutting structural choices are recorded in `adr/` and indexed in [adr/README.md](README.md); adding, removing, or renaming a top-level content directory requires a new or superseding ADR.
6. **No new top-level content directory** outside the table above without an ADR that supersedes or extends this one.

## Consequences

### Positive

- Readers and agents find a domain's narrative, requirements, scenarios, ECU pages, and diagrams from one folder and its ECU traceability links.
- Stable, predictable paths let CI, validators, templates, and delegated agents work against explicit ownership boundaries.
- Preserves the investment in the 289-record research corpus and all existing links while enabling a clean structure for new content.
- Scales incrementally: a new domain is a new `book/02-domains/<domain>/` folder plus ECU entries and traceability, without restructuring existing domains.
- Separates artifact types (`book/`, `ecus/`, `specs/`, `diagrams/`, `adr/`) so each can have its own templates and validation rules.

### Negative / Trade-offs

- Two organizing principles coexist: legacy topic-first `research/` and new domain-first content. Contributors must know which one is authoritative for what (new content in the new tree; evidence in `research/`).
- The same subject can appear in both layers (handbook function page, ECU page, feature spec), creating link-maintenance work and a risk of divergence if IDs are not linked.
- Many folders start empty or thin, so navigation depends on index pages and consistent READMEs in each folder.
- Domain grouping can obscure cross-domain concerns (power modes, networks, OTA, thermal); these need explicit cross-links to `book/01-vehicle-ee-architecture/` and `book/03-platform/`.

### Neutral

- `research/` remains topic-first by design; its historical layout is not a precedent for new content.
- The top-level folder names describe artifact types, while domain names describe subject matter; both axes are intentional.
- Existing support folders (`docs/`, `engineering/`, `scripts/`, `.github/`, `.specify/`, `.opencode/`, `assets/`) are unaffected.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| Keep the topic-first layout (extend `research/` with more workstream/theme chapters) | Preserves the status quo but keeps domain content scattered across topic buckets; every new domain page would depend on tribal knowledge of the file layout, and reviewers/agents cannot be given clean path ownership. |
| Flat wiki-style page namespace | Simple to browse in a wiki UI, but loses the repository's text-first review flow and CI validation, has weak ownership boundaries, and mixes handbook narrative, specs, and evidence without structural guarantees. |
| Only `research/` (no new top-level directories) | Avoids new structure but forces handbook pages, ECU catalogues, feature specs, and ADRs into the frozen evidence corpus; breaks the freeze on `research/`, conflates evidence with authored guidance, and gives the V-Model tooling no natural home. |

## Compliance and Enforcement

- The repository map in playbook section 1 is the normative layout for new content; this ADR records the reasoning behind it.
- Authoring templates are mandatory for templated pages: `templates/domain-template.md`, `templates/function-template.md`, `templates/requirement-template.md`, `templates/scenario-template.md`, `templates/ecu-template.md`, `templates/swc-template.md`, `templates/use-case-template.md`, `templates/problem-pattern-template.md`, and `templates/adr-template.md`.
- ID namespaces and record formats in playbook section 3 anchor every record to its domain and type.
- Pull-request review checks: files placed in the correct top-level folder and domain subfolder; `research/**` unmodified; one H1 per file; relative links resolve; Mermaid diagrams valid; V-Model validators pass for `specs/` changes.
- Delegated work is assigned by path; agents must not write outside their assigned files.
- Any new top-level content directory or domain requires a new or superseding ADR and an index update in [adr/README.md](README.md).
- Future validators (for example `scripts/validate-mermaid.mjs` when present) enforce the mechanical subset of these rules.

## Related Decisions and References

- [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) - artifact separation and ID-linked traceability inside this taxonomy
- [ADR-003](ADR-003-body-domain-as-first-deep-dive.md) - first domain populated under `book/02-domains/body/`
- [ADR-004](ADR-004-adopt-spec-kit-and-v-model-extension.md) - tooling for the `specs/` layer
- [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - diagram formats for `diagrams/` and page-local diagrams
- Task.md (`../Task.md`, local-only) - "Recommended repo direction", "Domain coverage", and "Body domain deep dive"
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 1-3 (repository map, authoring rules, ID rules)
- [Zonal architecture overview, Promwad](https://promwad.com/news/zonal-architecture-vehicle-electronics) (accessed 2026-12-25)
- [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) (accessed 2026-12-25)
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
