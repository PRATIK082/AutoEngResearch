# Architecture Decision Records (ADRs)

This directory is the decision log for AutoEngResearch. Each Architecture Decision Record (ADR) captures one significant, hard-to-reverse decision: the context that forced it, the option chosen, the trade-offs accepted, and how the decision is enforced.

ADRs explain **why** the repository, its taxonomy, and its tooling are shaped the way they are. The operational rules live in Task.md (`../Task.md`, local-only), the Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), and the templates under `templates/`.

## Index

| ID | Title | Status | Date | Summary |
|---|---|---|---|---|
| [ADR-001](ADR-001-domain-based-repository-taxonomy.md) | Domain-Based Repository Taxonomy | Accepted | 2026-12-25 | Adopts the domain-first top-level layout (`book/`, `ecus/`, `specs/`, `diagrams/`, `templates/`, `adr/`) and keeps the topic-first `research/` corpus frozen as evidence. |
| [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) | Separate Requirements, Scenarios, and Design Artifacts | Accepted | 2026-12-25 | Requirements, scenarios, design artifacts, and traceability are separate ID-linked files in both the handbook layer (`REQ-BODY-*`, `SCN-BODY-*`) and the Spec Kit V-Model layer (`specs/NNN/v-model/`). |
| [ADR-003](ADR-003-body-domain-as-first-deep-dive.md) | Body Domain as First Deep Dive | Accepted | 2026-12-25 | Body is the first complete domain: 9 function pages, 3 deep dives, requirement and scenario catalogues, and an ECU map. |
| [ADR-004](ADR-004-adopt-spec-kit-and-v-model-extension.md) | Adopt GitHub Spec Kit and the V-Model Extension | Accepted | 2026-12-25 | Pins Spec Kit 1.5.1 with the spec-kit-v-model 0.7.2 extension, OpenCode integration, the ISO 26262 domain overlay, and PowerShell 5.1 validator invocation. |
| [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md) | Mermaid and SysML v2 Diagram Standard | Accepted | 2026-12-25 | Mermaid fenced blocks are the primary diagram source in Markdown; SysML v2 textual models under `diagrams/sysml/` cover formal structure and use-case views. |
| [ADR-006](ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) | Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers | Accepted | 2026-12-26 | Extends the existing top-level `book/` with vehicle variants, per-variant network topologies, additional small-ECU packages, and a static visual explorer while keeping `research/` frozen. |

## Status values

| Status | Meaning |
|---|---|
| Proposed | Under review; not yet binding. |
| Accepted | Binding for new work from its acceptance date. |
| Superseded | Replaced by a later ADR; kept unchanged for history with a link to the successor. |
| Deprecated | No longer relevant and not replaced. |

Accepted ADRs are not rewritten when a decision changes. Create a new ADR, mark the old one Superseded or Deprecated, and cross-link both.

## When an ADR is required

Write an ADR before merging a change that:

- adds, removes, or renames a top-level content directory or changes the repository taxonomy;
- changes how requirements, scenarios, design artifacts, traceability, or IDs are structured across domains;
- changes the order, scope, or definition of domain deep dives;
- adds, removes, or pins a tool or extension used for authoring or validation (Spec Kit, V-Model extension, diagram tooling);
- changes diagram notation standards or validation gates.

Typical fixes (typos, wording, adding a page inside the existing structure and ID block) do not need an ADR.

## Process for adding an ADR

1. **Check the index** for an existing or overlapping decision. If an accepted decision changes, plan a new ADR that supersedes it rather than editing the old text.
2. **Allocate the next number** `ADR-NNN` (zero-padded, sequential, never reused or renumbered) and choose a kebab-case filename: `adr/ADR-NNN-kebab-title.md`.
3. **Copy [the ADR template](../templates/adr-template.md)** and fill every field: `Status`, `Date`, `Deciders`, `Consulted`, `Supersedes`, `Context`, `Decision`, `Consequences` (`Positive`, `Negative / Trade-offs`, `Neutral`), `Alternatives Considered`, `Compliance and Enforcement`, and `Related Decisions and References`. Keep the template heading order and one H1 per file.
4. **Make it reviewable**: state at least two real alternatives and why each was rejected; make enforcement concrete (templates, scripts, CI checks, review rules); cite sources with real URLs and an `accessed YYYY-MM-DD` date; use relative links for repository files and backticks for paths that do not exist yet; use ASCII hyphens and `->`, not Unicode arrows.
5. **Open a pull request** with `Status: Proposed`. Maintainers and affected domain owners review; on agreement maintainers set `Status: Accepted` and record the acceptance date (ISO `YYYY-MM-DD`) when merging.
6. **Update the index** in the same pull request: add the row to the table above (and update the old row if it was superseded or deprecated).
7. **Update enforcement artifacts** named in `Compliance and Enforcement` (templates, validators, playbook) and add `Related Decisions` links in both directions. Check that every relative link resolves.

## Review checklist

- [ ] One H1, titled `ADR-NNN: <Decision Title>`, matching the filename and index row.
- [ ] Template metadata and all required headings present in order.
- [ ] Context states the forcing function and constraints, not just the preference.
- [ ] Decision is specific enough to apply without asking the author.
- [ ] At least two alternatives with reasons for rejection.
- [ ] Consequences cover positive, negative/trade-offs, and neutral effects.
- [ ] Compliance and Enforcement names concrete files, scripts, checks, or review steps.
- [ ] References use real URLs with `accessed YYYY-MM-DD` and valid relative links.
- [ ] Index table updated in the same change.

## Related documents

- [ADR template](../templates/adr-template.md)
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
- Task.md (`../Task.md`, local-only) - repository direction and domain scope
