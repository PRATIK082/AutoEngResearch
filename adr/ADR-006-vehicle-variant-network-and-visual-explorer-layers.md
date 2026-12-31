# ADR-006: Vehicle-Variant, Network, Small-ECU and Visual Explorer Layers

- **Status:** Accepted
- **Date:** 2026-12-26
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Domain authors, ECU authors, V-Model feature authors, diagram reviewers
- **Supersedes:** none
- **Related:** [ADR-001](ADR-001-domain-based-repository-taxonomy.md), [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md), [ADR-003](ADR-003-body-domain-as-first-deep-dive.md), [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

## Context

The repository currently has two clearly separated layers: the frozen `research/` evidence corpus (289 problem records, 45 book chapters, artefacts) and the living top-level engineering handbook (`book/`, `ecus/`, `specs/`, `diagrams/`, `ui/`, `adr/`, `templates/`, `scripts/`). The handbook already covers vehicle E/E architecture, six domains, nine body function pages, platform middleware and OTA, 33 software components across eight ECUs, three validator-checked V-Model features, and 31 vehicle-to-code level chains.

Four gaps prevent a complete vehicle-level view:

1. **No vehicle-variant layer.** Architecture and requirements are described generically, so a reader cannot trace a specific vehicle family or variant to its ECU set, feature content, network topology, and ASIL allocation.
2. **No explicit network topology catalogue.** CAN FD, LIN, Ethernet/TSN, gateway routing, signal/service maps, timing budgets, and security zones are scattered across domain and platform pages rather than consolidated per variant.
3. **Incomplete small-ECU coverage.** Domain-level functions are well described, but the small ECUs that implement headlamp driving, HVAC panels, rain/light sensing, and latch/window motor driving have no dedicated ECU/SWC packages.
4. **No rendered visual view.** Mermaid renders on GitHub, but there is no single visual explorer that lets a reader switch between vehicle variant, domain, ECU, use case, and network and see the associated diagrams and traceability chains.

Creating a second book outside `research/` would duplicate the source of truth and break traceability; `research/` must remain frozen and `book/` is already the primary living book.

## Decision

Extend the existing top-level handbook with four additive layers while keeping `research/` frozen and unrewritten (except evidenced corrections):

1. **`book/01b-vehicle-variants/`** — vehicle families, variant matrix, variant-to-use-case and variant-to-ECU allocation, per-variant pages, variant-level `SYS.1` requirements, and a validator-conformant `level-chain.md`.
2. **`book/03b-networks/`** — topology catalogue, per-variant topologies, gateway routing and signal-to-service translation, signal/service catalogue, timing and bus-load budgets, security zones, network diagnostics, and a validator-conformant `level-chain.md`.
3. **Additional small-ECU packages under `ecus/`** — `headlamp-driver`, `hvac-panel`, `rain-light-sensor`, `latch-window-driver`, each with `README.md`, `architecture.md`, `working-concept.md`, `requirements-trace.md`, `level-chain.md`, and SWC design pages following the established ECU/SWC conventions.
4. **`ui/`** — a static, GitHub Pages-ready visual explorer driven by a generated `ui/data/catalogue.json`, with Mermaid rendering, variant/domain/ECU/use-case/network switchers, search, and traceability filters. Text sources stay authoritative; the UI is a read-only view generated from committed Markdown and JSON.

All four layers follow [ADR-001](ADR-001-domain-based-repository-taxonomy.md) (domain-first taxonomy), [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) (separate requirement, scenario, and design artifacts), [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (Mermaid inline, SysML v2 in `diagrams/sysml/`), and [the Requirement Decomposition Standard](../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (DOM, SYS.1, SYS.2, HWE, SWE.1–SWE.4; nine requirement groups; four chains; seven views).

### Non-goals

- Do not create a second parallel book or move the frozen `research/` corpus.
- Do not introduce proprietary vendor/organisation names in repository content; use neutral, publicly verifiable standards and vendor-neutral engineering language.
- Do not make the UI a second authoring surface: all content is committed as Markdown, Mermaid, SysML v2, and generated JSON.

## Consequences

### Positive

- A reader can start from a concrete vehicle variant and follow a continuous chain to domains, use cases, ECUs, SWCs, requirements, networks, diagrams, and verification.
- Per-variant network topology and gateway routing become reviewable artifacts with explicit timing, load, and security assumptions.
- Small ECU gaps are closed with the same template, ID, and level-chain discipline as the eight existing ECUs.
- The static UI provides visible system diagrams without adding a backend or duplicating source-of-truth content.

### Negative / Trade-offs

- More files and generated catalogue data must stay synchronized with the Markdown source; `ui/scripts/generate-catalogue.mjs` and `ui/tests/validate-ui.mjs` are added to keep them consistent.
- Variant and network timing, load, and ASIL figures are largely illustrative until OEM-specific HARA, TARA, and bus-load measurements exist; every such value must be labelled *(illustrative)* or *(assumption)*.
- The UI uses Mermaid rendering in the browser; offline viewing requires a local Mermaid bundle or GitHub rendering of the underlying Markdown.

### Neutral

- `scripts/validate-level-chains.mjs` now includes `book/01b-vehicle-variants` and `book/03b-networks` in its level-chain discovery.
- Existing domain, ECU, and spec files are linked to the new layers rather than rewritten.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| Create a second book alongside `book/` | Splits the source of truth, duplicates navigation and templates, and breaks links and level-chain traceability. |
| Move `research/book/` into the new structure | Violates the frozen-evidence-corpus rule and invalidates 289-record cross-reference IDs. |
| Put network topology only inside domain READMEs | Hides cross-domain bus loads, gateway routing, and security zones; prevents per-variant comparison. |
| Author diagrams in a GUI tool and commit images | Conflicts with ADR-005 (text-first, diffable, GitHub-renderable sources). |
