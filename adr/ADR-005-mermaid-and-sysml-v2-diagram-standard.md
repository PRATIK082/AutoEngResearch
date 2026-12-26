# ADR-005: Mermaid and SysML v2 Diagram Standard

- **Status:** Accepted
- **Date:** 2026-12-25
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Domain authors, ECU authors, architecture reviewers, research agents
- **Supersedes:** none

## Context

The handbook and feature specs rely on diagrams for state machines, sequences, functional flows, context and block views, formal structure, and use cases. The repository is text-first and Git-versioned: diagrams must be reviewable in pull requests, editable by contributors and AI agents, renderable in familiar viewers, and checkable by scripts. Binary or GUI-only diagram files defeat those goals because they cannot be diffed meaningfully, merge poorly, and are invisible to text tooling.

Two complementary needs exist:

- Most page-level diagrams (state machines, sequences, flows, C4 context) should sit directly beside the narrative, render on GitHub without a build step, and stay lightweight to author.
- Architecture and use-case views need typed structure (parts, ports, interfaces, use cases) and an open, formal, tool-neutral notation suitable for model-based systems engineering and traceability into requirements and design artifacts.

Mermaid is the de facto text diagram syntax rendered natively by GitHub Markdown and many editors, but it is a drawing syntax, not a formal system model. OMG SysML v2 is a standard textual modeling language with formal semantics for structure, behavior, requirements, and use cases; however, GitHub does not render SysML v2 natively and its tooling ecosystem is still maturing. The repository needs a clear primary format and a bounded role for the formal language, plus rules that keep the two from duplicating or contradicting each other.

## Decision

1. **Mermaid fenced blocks are the primary diagram source** embedded in Markdown pages. They carry page-local behavior and flow views: state machines, sequences, flowcharts, context views, and relationship sketches.
2. **SysML v2 textual models under `diagrams/sysml/`** cover formal cross-cutting structure and use-case views where typed semantics and standards-based modeling add value.
3. **Text is the only source of truth.** Rendered images are outputs or previews, never authoritative artifacts.

### Mermaid rules

- Use fenced `mermaid` code blocks inside the owning Markdown page.
- Allowed diagram types: `flowchart` (`LR` or `TD`), `stateDiagram-v2`, `sequenceDiagram`, and `C4Context` where appropriate; `erDiagram` rarely.
- Quote labels that contain spaces or punctuation: `A["BCM (Body Controller)"]`; `<br/>` is allowed inside quoted labels for line breaks.
- Use short ASCII node IDs (`BCM`, `LAMP_L`); do not use `end` as a node ID.
- One diagram per concern; keep diagrams small enough to review.
- Inside `stateDiagram-v2`, avoid parentheses and colons in transition labels; use plain words.
- Do not use `%%{init: ...}%%` directives, HTML blocks, or custom fonts.
- Validate every Mermaid block with `node scripts/validate-mermaid.mjs` once that script exists, or by extracting blocks and parsing them with the Mermaid parser (`npx -y @mermaid-js/parser` or `mmdc`). Syntax errors block merge.

### SysML v2 rules

- Store SysML v2 models under `diagrams/sysml/`, one model per concern, using `.sysml` files with kebab-case names.
- Use SysML v2 for formal structure and use-case views: domain, ECU, and SWC decomposition, interface and port definitions, use-case models, and other typed architecture views shared across pages or feature specs.
- Each model is referenced from at least one owning Markdown page (relative link) that names its scope and the view or views it supports; record the owning domain or feature and the modeled elements in the file header comment.
- Check grammar against the OMG SysML v2 specification and parse with a SysML v2 tool when one is available in the contributor's environment. SysML v2 files are not rendered on GitHub and are reviewed as text.
- Do not model the same concern twice: use Mermaid for page-local behavior, flows, and state; use SysML v2 when typed structure, ports and interfaces, or use-case semantics are required. Cross-link instead of duplicating.

### Formats not used as sources of truth

- `.drawio`, `.vsdx`, `.puml`, and raster exports are not authoritative diagram sources. They may be used for scratch sketching or generated previews only if the committed text source is the Mermaid block or SysML v2 file.
- `assets/` remains for branding and is not a diagram archive. Generated images, if any, must be reproducible from committed text.

## Consequences

### Positive

- Mermaid renders natively on GitHub and in VS Code and OpenCode previews, so handbook pages and pull requests show diagrams with no build step.
- Text diagrams diff, blame, and review cleanly; contributors and AI agents can author and edit them in the same workflow as prose.
- Automated validation of Mermaid syntax fits the repository's text-first, Git-versioned authoring principles.
- SysML v2 provides a standards-based, tool-neutral, textual notation for rigorous structure and use-case views, aligning architecture content with MBSE practice and future traceability tooling.
- Clear ownership rules (inline Mermaid versus `diagrams/sysml/`) reduce scattered artifacts and binary lock-in.

### Negative / Trade-offs

- Mermaid is a drawing syntax, not a formal model: semantics, type checking, and consistency guarantees are limited; complex diagrams become hard to read and must be split.
- Rendering can differ across GitHub, editors, and Mermaid versions; syntax edge cases and parser changes require validation.
- SysML v2 has a steeper learning curve, limited editor support, and no native GitHub rendering, so it is kept to formal cross-cutting views rather than every diagram.
- The boundary between Mermaid and SysML v2 requires reviewer judgment; contributors may be tempted to duplicate views in both notations.
- Validation coverage for SysML v2 depends on external tooling availability and remains partly manual.

### Neutral

- Page-local diagram sources live inline in Markdown; shared formal models live under `diagrams/` (SysML v2 under `diagrams/sysml/`).
- External GUI tools remain usable for exploration, but their outputs must be converted to committed text sources before merge.
- The standard does not prohibit new Mermaid diagram types if GitHub renders them and the playbook rules are updated through review; ADR-005 can be superseded if a new primary notation is adopted.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| PlantUML | Mature UML coverage, but requires a Java/PlantUML renderer or server, is not rendered natively by GitHub Markdown, and usually leads to committed PNG/SVG artifacts that go stale. The extra toolchain and loss of in-diff source outweigh the richer UML support. |
| draw.io or Visio binary and XML diagrams | Good GUI ergonomics, but files are hard to diff or merge, not reviewable as text in pull requests, cannot be reliably validated or edited by agents, and create source-of-truth drift with exported images; conflicts with the text-first repository strategy. |
| Pure SysML v2 for all diagrams | Formal and machine-checkable, but GitHub does not render it, tooling is still maturing, and the syntax is heavyweight for simple state, sequence, and flow views; it would slow handbook authoring and hurt readability for the primary audience. |

## Compliance and Enforcement

- The Mermaid rules in playbook section 6 are binding for all Markdown pages under `book/`, `ecus/`, `specs/`, `docs/`, and `adr/`.
- Every Mermaid block must parse before merge: run `node scripts/validate-mermaid.mjs` when present; otherwise extract blocks and validate with `npx -y @mermaid-js/parser` or `mmdc`. Report syntax failures as blocking review comments.
- Reviewers reject unsupported directives (`%%{init: ...}%%`), HTML blocks, custom fonts, `end` as a node ID, unquoted labels with punctuation, and state-diagram transition labels containing parentheses or colons.
- SysML v2 models live only under `diagrams/sysml/` (unless superseded by a new ADR), one concern per file, referenced from at least one Markdown page, and checked against OMG SysML v2 grammar; parse with a SysML v2 tool when available and note the tool and version in the pull request.
- No binary or GUI-only diagram format may be committed as a source of truth; pull-request review checks that diagram sources are Mermaid fenced blocks or `.sysml` files.
- A new diagram notation or rendering pipeline requires a new ADR superseding this one.

## Related Decisions and References

- [ADR-001](ADR-001-domain-based-repository-taxonomy.md) - `diagrams/` placement and domain-first taxonomy
- [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) - design artifacts that embed or reference diagrams
- [ADR-003](ADR-003-body-domain-as-first-deep-dive.md) - first domain applying the state-machine and diagram rules
- [ADR-004](ADR-004-adopt-spec-kit-and-v-model-extension.md) - V-Model artifacts that reference diagram sources
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - section 6 (Mermaid rules)
- [Single truth solution](../docs/single-truth-solution.md) - text-first, diff-friendly, Git-versioned authoring principles
- [Mermaid documentation](https://mermaid.js.org/) (accessed 2026-12-25)
- [OMG Systems Modeling Language (SysML) v2.0](https://www.omg.org/spec/SysML/2.0/) (accessed 2026-12-25)
