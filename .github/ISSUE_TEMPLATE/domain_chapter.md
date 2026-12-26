---
name: Domain chapter proposal
about: Propose or claim a new domain chapter under book/02-domains/<domain>/README.md
title: "[Domain]: "
labels: domain
assignees: ""
---

## Domain

- Proposed domain name and folder: `book/02-domains/<domain>/`
- Proposed branch: `domain/<domain-name>`
- Proposed owner(s):
- Related domains:

## Scope and purpose

<!-- What does the domain own, what does it explicitly not own, and which vehicle features does it cover? -->

## Proposed ID blocks

<!-- Claim requirement and scenario ID blocks per docs/SPEC_KIT_V_MODEL_PLAYBOOK.md section 3.1 before writing. Do not edit blocks owned by another contributor. -->

- Planned functional codes:
- Proposed requirement block (`REQ-<DOMAIN>-<FUNC>-NNN`):
- Proposed scenario block (`SCN-<DOMAIN>-<FUNC>-NNN`):

## Sources

<!-- At least two independent public sources for the domain chapter and reality cross-check. -->

- Source 1:
- Source 2:
- Standards context:

## Domain chapter checklist (templates/domain-template.md)

Ready to open the PR when every item is checked. Copy `templates/domain-template.md` to `book/02-domains/<domain>/README.md` and keep the sections in order.

- [ ] 1. Domain Scope and Boundaries
- [ ] 2. Typical ECUs, Sensors, Actuators, and Network Interfaces
- [ ] 3. Core Functions and Subfunctions
- [ ] 4. Software Platform Choices
- [ ] 5. Safety, Security, Diagnostics, and Update Concerns
- [ ] 6. Key Requirement Categories
- [ ] 7. Key Scenario Categories
- [ ] 8. Domain-Level Diagrams (Mermaid and/or SysML v2)
- [ ] 9. Open Questions and Research Gaps
- [ ] 10. Related Domains and Links
- [ ] Reality Cross-Check table with at least two independent public sources
- [ ] References

## Validation checklist

- [ ] `node scripts/check_repo.mjs` passes for the new chapter's relative links
- [ ] `node scripts/validate-mermaid.mjs` passes for all domain diagrams
- [ ] New requirement/scenario IDs are unique, follow the playbook, and were not renumbered or reused
- [ ] Claims are cited with public https URLs and accessed dates, or labelled normative / vendor / assumption
- [ ] Supporting pages (functions, requirements, scenarios, ECU/SWC links) are identified or linked
- [ ] `CHANGELOG.md` is updated under `[Unreleased]`
