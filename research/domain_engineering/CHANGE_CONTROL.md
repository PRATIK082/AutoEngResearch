---
id: DE_CHANGE_CONTROL
title: "Domain Engineering Knowledge Change Control"
type: process
summary: "Governance for adding, updating, reviewing and tracing automotive domain knowledge without duplicating canonical research."
layer: process-tooling
tags: [process/traceability, process/change-control, documentation]
platform: []
status: draft
confidence: engineering-reference
related: [KNOWLEDGE_INDEX, CROSS_REFERENCE_INDEX, requirements_to_release_traceability]
last_reviewed: "2026-12-22"
---

# Domain Engineering Knowledge Change Control

## 1. Objective
This repository is a growing research and engineering knowledge base. Updates must preserve provenance, avoid duplicate canonical records and make change impact visible. A technically plausible statement is not automatically verified evidence.

## 2. Canonical ownership

| Content type | Canonical location / convention |
|---|---|
| Industry-level domain inventory | [research/DOMAIN_MAP.md](../DOMAIN_MAP.md) |
| Existing domain problem records | G2 and G5 canonical records |
| G9/G10/G11 domain subsets | Views linking back to G5; not separate evidence |
| Book chapters | research/book/ and its index |
| Next-generation open platform research | research/next_generation/ |
| Practical feature/system/ECU patterns | research/domain_engineering/ |
| Vehicle-specific project facts | Separate project records, with permission and source controls |
| Standards/regulatory requirements | Cite official edition and jurisdiction; do not paste protected text |

Before adding a record, search KNOWLEDGE_INDEX, G2, G5, domain views and this handbook. Extend the canonical record when appropriate; create a new record only for a genuinely new subject or engineering question.

## 3. Record identity and status
Suggested stable ID convention:
- DE-DOM-xxx — domain architecture records.
- DE-FEAT-xxx — feature records.
- DE-ECU-xxx — ECU profiles.
- DE-IF-xxx — interface contracts.
- DE-SCEN-xxx — cross-domain scenarios.

Worked example IDs such as BODY-LGT-SYS-001 are illustrative, not programme IDs.

Suggested metadata:
- status: draft, in-review, accepted-reference, superseded, retired.
- confidence: verified-source, multi-source, engineering-reference, illustrative, assumption, open-question.
- source date: date of the source, not when copied.
- last reviewed: date the record was checked.
- applicability: vehicle/platform/market/version.
- owner: person/team responsible.
- related: parent/child records, problem IDs and dependencies.

A record may be accepted-reference as an engineering pattern without being a vehicle specification.

## 4. Source and evidence rules
1. Prefer official standards bodies, regulatory publications, AUTOSAR documents, silicon/vendor datasheets, OEM-authorised material, peer-reviewed papers and reproducible test results.
2. Record exact document title, issuer, revision/version and publication/access date.
3. Separate normative requirement, implementation detail, vendor claim, engineering inference and recommendation.
4. Link primary sources close to the claim.
5. If a source cannot be checked, mark the claim assumption or open-question.
6. Never invent ASIL, timing, diagnostic thresholds, voltage limits, market behaviour or production topology.
7. Do not reproduce copyrighted standards text; cite and summarise in original language.
8. Do not add confidential OEM/Tier-1 data, customer material, proprietary source code or restricted calibration without rights.

## 5. Change request workflow
**Discover → classify → impact-analyse → edit → cross-check → verify → review → merge → baseline.**

### Discover
Identify the statement, scenario, interface or decision being changed. Search canonical records and backlinks. Classify as correction, evidence update, new feature, architecture change, new problem or editorial clarification.

### Impact analyse
Check parent/child requirements; domains/features; ECU/hardware allocation; signals/services/network databases/gateway routes; software/configuration/calibration/boot/update; diagnostics/service; safety/security; tests/data/coverage/evidence; variants/markets/release baselines; book chapters, diagrams, indexes and cross-references.

### Edit
- Keep one canonical record for each fact or problem.
- Update cross-links instead of copying whole records.
- Preserve source attribution and explain what changed.
- Mark assumptions and open questions.
- Keep diagrams consistent with text.
- Use feature and ECU templates for new records.

### Review and merge
- Use a focused branch named by topic.
- Keep unrelated domain changes out of one PR.
- Review changed files, links, diagrams, terminology and evidence status.
- Do not merge a PR dependent on another open PR without managing the dependency.
- Do not rewrite branches under review unless intentional and coordinated.
- After merges, refresh from the new base and resolve overlap before further editing.

## 6. Versioning policy
Retain stable record ID, Git history/PR, source revision/date, applicability, last review date, supersedes links and change summary. Do not change an ID solely because the title changes. If meaning changes materially, create a new record and link the old one as superseded. Correct factual errors in place while preserving Git history and explaining the correction.

## 7. Repository-specific branch and PR guidance
At topic creation, PRs #8–#11 formed a stacked diagram sequence. This feature-architecture branch was intentionally created from main to avoid depending on those unmerged changes.

When those PRs merge:
1. Fetch the updated main.
2. Compare this branch against the new main.
3. If there is no overlap, use a normal merge/rebase workflow from a local clone or open a PR against main.
4. If indexes or diagrams overlap, reconcile links and duplicate edits manually.
5. Inspect diff and CI before merging; do not merge a stale branch just because it was created earlier.

## 8. PR checklist
- [ ] Scope is one feature/domain topic.
- [ ] No duplicate canonical problem record.
- [ ] Requirements and scenarios are testable or marked illustrative.
- [ ] ECU ownership and interfaces are not universalised.
- [ ] ASIL/safety statements are analysis-driven and qualified.
- [ ] Variants, power states, faults and diagnostics are considered.
- [ ] Sources and confidence labels are present.
- [ ] Links and Mermaid diagrams render.
- [ ] Existing open PRs/dependencies were checked.
- [ ] Change impact and open questions are documented.

## 9. Definition of done
A new record is ready for review when a reader can identify feature boundary, operating context, requirements, scenarios, functional decomposition, candidate ECU allocation, inputs/outputs, state transitions, network/service contracts, fault/diagnostic behaviour, safety/security questions, verification plan, applicability, sources, related records and open questions.

---
See [Engineering method](ENGINEERING_METHOD.md) · [Feature template](templates/FEATURE_RECORD_TEMPLATE.md) · [ECU template](templates/ECU_PROFILE_TEMPLATE.md)
