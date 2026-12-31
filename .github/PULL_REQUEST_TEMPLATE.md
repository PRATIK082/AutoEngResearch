<!--
  PR template for AutoEngResearch. See CONTRIBUTING.md for the full rules.
  Keep one logical change per PR. Do not include secrets or personal data.
-->

## Summary

<!-- What changed and why? Link related issues. -->

## Type of change

- [ ] `feat` - new domain, function, ECU/SWC content, or Spec Kit feature
- [ ] `fix` - correction to content, link, ID, diagram, or validation failure
- [ ] `docs` - documentation, templates, playbook, or contributing guides
- [ ] `test` - validation scripts, CI checks, or fixtures
- [ ] `refactor` - restructuring without changing meaning or IDs
- [ ] `chore` - tooling, workflows, repository hygiene
- [ ] `research` - sources, reality-check notes, or evaluations

## Scope and IDs

- Files or folders changed:
- Added or changed IDs (`REQ`, `SCN`, `StR`, `SYS`, `ARCH`, `MOD`, `HAZ`, `ATP`, `STP`, `ITP`, `UTP`, `ADR`, `PP`, `ECU`, `SWC`, `IF`):
- Related issues:

## Validation

- [ ] `node scripts/check_repo.mjs` passes (links resolve, no duplicate handbook IDs)
- [ ] `node scripts/validate-mermaid.mjs` passes (every Mermaid block parses)
- [ ] For every touched `specs/*/v-model`: all six V-Model validators exit 0 (`validate-artifact-status`, `validate-requirement-coverage`, `validate-system-coverage`, `validate-architecture-coverage`, `validate-module-coverage`, `validate-hazard-coverage`)
- [ ] For every touched `specs/*/v-model`: `build-matrix.ps1` regenerated `traceability-matrix.md` and the result is included
- [ ] N/A: no `specs/` files were touched, so V-Model checks do not apply (state the reason if any touched feature is exempt)

```text
Paste the validation command summaries or a CI run link here.
```

## Author checklist

- [ ] Branch follows CONTRIBUTING.md naming and was created from an up-to-date `main`
- [ ] One logical change per PR; commits follow Conventional Commits with relevant IDs cited in the body
- [ ] Existing content is preserved (extended or corrected, not deleted without rationale)
- [ ] Relative links resolve and point to files that exist or are added in this PR
- [ ] IDs are unique, follow docs/SPEC_KIT_V_MODEL_PLAYBOOK.md, and no existing ID was renumbered, reused, or deleted
- [ ] Requirement records contain all nine fields; scenario records contain all eight fields
- [ ] Factual claims are cited with public https URLs and accessed dates, or labelled normative / vendor / assumption; no invented clause numbers or measurements
- [ ] Illustrative numbers are marked *(illustrative)*; major pages include a `## Reality cross-check` table with at least two independent public sources
- [ ] Mermaid diagrams follow the diagram rules and have captions; SysML v2 models are under `diagrams/sysml/` and consistent with linked views
- [ ] `CHANGELOG.md` is updated under `[Unreleased]` for user-visible changes
- [ ] No secrets, tokens, credentials, personal data, or `scripts/node_modules/` are included
- [ ] No files outside the task's ownership scope were modified (explain below if they were)

## Reviewer checklist (for maintainers)

- [ ] Technical accuracy and citations verified; normative / vendor / assumption labels are correct
- [ ] Safety and security reviewed (ASIL/QM rationale, safe state, degradation, ISO/SAE 21434 and UNECE R155/R156 where relevant)
- [ ] Traceability is complete and consistent across handbook and V-Model artifacts
- [ ] Requirement/scenario schema, ID format, uniqueness, and immutability respected
- [ ] Mermaid and SysML v2 diagrams are valid, readable, and consistent
- [ ] Scope is appropriate, existing content is preserved, and changelog/docs are updated
- [ ] All blocking review comments are resolved

## Notes for reviewers

<!-- Assumptions, open questions, known pre-existing validation failures, or follow-up work. -->
