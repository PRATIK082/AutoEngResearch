# AutoEngResearch Constitution

**Version:** 1.0.0  
**Ratified:** 2026-12-25  
**Last amended:** 2026-12-25  
**Scope:** `book/`, `ecus/`, `specs/`, `templates/`, `diagrams/`, `adr/`, and contributing guides. The legacy `research/` corpus remains governed by `research/QUALITY_REVIEW.md`.

## Core Principles

### I. Evidence Before Assertion (NON-NEGOTIABLE)

Every engineering claim that a reader could act on must be traceable to a source: a public standard (ISO, SAE, AUTOSAR, UNECE), an OEM/Tier-1/semiconductor public document, a peer-reviewed paper, or a named engineering convention. Cite sources inline with URLs and an access date. Distinguish **normative facts** (clause/standard), **vendor claims**, and **engineering assumptions**. Never present an illustrative timeout, current draw, or latency as a measured production value unless a source says so. When a value is illustrative, mark it *(illustrative)*.

### II. Safety and Security by Design

Requirements carry an ASIL (QM, A, B, C, D) or an explicit rationale for QM. Hazard analysis follows ISO 26262-3 (HARA) and ISO 21448 (SOTIF) where applicable. Cybersecurity requirements reference ISO/SAE 21434 and UNECE R155/R156 where relevant. A page that touches a safety goal must identify the safe state and degradation path. Security controls (authentication, secure boot, fresh nonces, access control) must be considered for any externally reachable interface.

### III. Traceability and V-Model Pairing (NON-NEGOTIABLE)

Specifications under `specs/<feature>/` use the `spec-kit-v-model` paired-artefact discipline:

| Left side (specification) | Right side (verification) | ID pairing |
|---|---|---|
| `v-model/requirements.md` | `v-model/acceptance-plan.md` | `REQ-NNN` ↔ `ATP-NNN-X` ↔ `SCN-NNN-X#` |
| `v-model/system-design.md` | `v-model/system-test.md` | `SYS-NNN` ↔ `STP-NNN-X` ↔ `STS-NNN-X#` |
| `v-model/architecture-design.md` | `v-model/integration-test.md` | `ARCH-NNN` ↔ `ITP-NNN-X` ↔ `ITS-NNN-X#` |
| `v-model/module-design.md` | `v-model/unit-test.md` | `MOD-NNN` ↔ `UTP-NNN-X` ↔ `UTS-NNN-X#` |
| `v-model/hazard-analysis.md` | mitigations in requirements/design | `HAZ-NNN` ↔ mitigation refs |

Every requirement is decomposed into at least one design element; every design element has at least one test case; every test case has at least one scenario. IDs are immutable: never renumber or reuse an ID. Deprecate with `[DEPRECATED]` instead.

### IV. Domain-First, ECU-Aware Decomposition

The handbook decomposes the vehicle top-down:

`Vehicle feature → System function → Logical architecture → ECU/Hardware/Software allocation → Requirement → Scenario → Verification`

`book/` owns the domain-first narrative. `ecus/` owns the ECU and software-component (SWC) architecture, use cases, interfaces, and working-concept design. Every ECU page lists its SWCs; every SWC page defines ports, behaviours, requirements, and tests. Cross-links bind the two layers.

### V. GitHub-Renderable Diagrams

Diagrams use Mermaid fenced blocks that render on GitHub, with SysML v2 textual models where a formal architecture view is more precise. Diagrams are kept small enough to read (≤ ~25 nodes per flowchart), use quoted labels where punctuation appears, and never rely on renderer-specific extensions. Every diagram is validated before merge.

### VI. Small Steps, Reviewable Contributions

Work happens on a `research/<theme>` or `feature/<theme>` branch and lands through pull requests. A change is done only when: templates and indexes are updated, IDs are unique, links resolve, Mermaid parses, the V-Model gate passes for any touched `specs/` feature, and the Definition of Done in `Task.md` is met. Existing content is extended, not deleted.

## Technology and Content Constraints

- Markdown only for prose; no proprietary diagram formats as the source of truth.
- Mermaid for flows, state machines, sequences, and architecture comparisons; SysML v2 `.sysml` files under `diagrams/sysml/` for formal structure/use-case models.
- Requirement and scenario IDs follow `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`.
- `research/**` is a frozen historical corpus: do not rewrite it. New domain-first content lives at repository root.
- Standards references must name the exact standard and, where used, the part or clause family.

## Workflow and Quality Gates

1. **Research** – gather public sources and record them under `docs/reality-check/` or on the page.
2. **Author** – create or extend content from `templates/` and follow the playbook.
3. **Validate** – link check, ID uniqueness check, Mermaid parse check, and for `specs/` run the V-Model validators in `.specify/extensions/v-model/scripts/powershell/`.
4. **Reality cross-check** – a reviewer verifies the content against real automotive practice and records any gap in `docs/reality-check/`.
5. **Review and merge** – complete the PR checklist in `CONTRIBUTING.md`.

## Governance

Amendments require a pull request that states the motivation, the affected principles, and migration impact. The constitution supersedes conflicting guidance in individual templates; `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` is the operational detail for this version.

**Version**: 1.0.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-25
