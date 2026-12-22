---
id: README
title: "Automotive Software Research (multi-agent)"
type: index
summary: "Orchestration mode: deep-agents-orchestration (subagents + todos + HITL)."
layer: process-tooling
tags: [documentation, process/traceability, process/supplier]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# Automotive Software Research (multi-agent)

Orchestration mode: deep-agents-orchestration (subagents + todos + HITL).

Master index for the research book *The State of Automotive Software Engineering* and its supporting problem corpus.

Author: Pratik Patil — pratik.patil082@gmail.com  
Copyright (c) 2026 Pratik Patil. All rights reserved. Permission required to use or reproduce.

## Research methodology

The research brief requires inspecting `SKILL.md` and selecting the most suitable research skill. The repository-root `SKILL.md` is a `find-skills` helper for discovering and installing agent skills; it is not a research methodology and is not used for the investigation itself. No dedicated deep-research skill is installed in this workspace, so the research follows the evidence-based, multi-workstream workflow already established in this repository:

1. **Parallel domain workstreams** (W1–W7, G1–G5) each write an independent problem report with structured problem records.
2. **Cross-checking** ([CROSS_CHECK.md](./CROSS_CHECK.md)) tests claims between workstreams and records contradictions.
3. **Data verification** ([DATA_VERIFY.md](./DATA_VERIFY.md)) rechecks quantitative claims and flags unverified statistics.
4. **Cross-domain questions** ([CROSS_QUESTIONS.md](./CROSS_QUESTIONS.md)) lists open questions (CQ series) that cut across workstreams.
5. **Quality review and coverage tracking** ([QUALITY_REVIEW.md](./QUALITY_REVIEW.md), [TASK_COVERAGE.md](./TASK_COVERAGE.md)) record checks against the brief and remaining gaps.
6. **Book synthesis**: the 45-chapter book and artefacts consolidate findings without inventing sources or numbers.

## Workstreams

### Cross-cutting workstreams (W)

| ID | Scope | Report |
|---|---|---|
| W1 | Requirements and system engineering | [W1_requirements_system.md](./W1_requirements_system.md) |
| W2 | AUTOSAR and middleware | [W2_autosar_middleware.md](./W2_autosar_middleware.md) |
| W3 | Testing and validation | [W3_testing_validation.md](./W3_testing_validation.md) |
| W4 | Toolchain and standards | [W4_toolchain_standards.md](./W4_toolchain_standards.md) |
| W5 | Human skills and AI | [W5_skills_ai.md](./W5_skills_ai.md) |
| W6 | Bootloader, flash and OTA | [W6_bootloader_flash.md](./W6_bootloader_flash.md) |
| W7 | ASIL, mixed-criticality and multicore | [W7_asil_mixed_criticality_multicore.md](./W7_asil_mixed_criticality_multicore.md) |

### Domain workstreams (G)

| ID | Scope | Report |
|---|---|---|
| G1 | Semiconductor and hardware | [G1_semiconductor_hardware.md](./G1_semiconductor_hardware.md) |
| G2 | Vehicle domains | [G2_vehicle_domains.md](./G2_vehicle_domains.md) |
| G3 | Cloud and fleet | [G3_cloud_fleet.md](./G3_cloud_fleet.md) |
| G4 | Energy and thermal | [G4_energy_thermal.md](./G4_energy_thermal.md) |
| G5 | Domain deep-dive | [G5_domain_deep_dive.md](./G5_domain_deep_dive.md) |
| G6 | CDI/bootloader waves — mapping/view file -> W6 canonical records | [G6_cdi_bootloader.md](./G6_cdi_bootloader.md) |
| G7 | ASIL/mixed-criticality views -> W7 canonical records | [G7_asil_mixed_criticality.md](./G7_asil_mixed_criticality.md) |
| G8 | Chip-level semiconductor problems (15 new full records + 9 view entries -> G1) | [G8_semiconductor_chip.md](./G8_semiconductor_chip.md) |
| G9–G11 | Domain views -> G5 canonical records (Body/Powertrain, Middleware/Body/Powertrain/AD-ADAS subsets) | [G9_domain_views.md](./G9_domain_views.md), [G10_domain_views.md](./G10_domain_views.md), [G11_domain_views.md](./G11_domain_views.md) |

## Research book

- [Book index](./book/INDEX.md) — all 45 chapters, grouped into Parts I–VII.
- Book title: *The State of Automotive Software Engineering — A Comprehensive Investigation of Industry Problems, Engineering Bottlenecks, Technology Gaps, Human Limitations and the Future of AI-Driven Automotive Development*.

## Research artefacts

Required artefacts live in [artefacts/](./artefacts/) (13 files) plus the industry domain map at the research root:

| Required artefact | File |
|---|---|
| Automotive industry domain map | [DOMAIN_MAP.md](./DOMAIN_MAP.md) |
| End-to-end software lifecycle map | [lifecycle_map.md](./artefacts/lifecycle_map.md) |
| Semiconductor-to-software-to-vehicle dependency map | [semiconductor_to_vehicle_dependency.md](./artefacts/semiconductor_to_vehicle_dependency.md) |
| OEM–Tier-1–Tier-2 engineering interaction map | [oem_tier_interaction.md](./artefacts/oem_tier_interaction.md) |
| Automotive engineering toolchain map | [toolchain_map.md](./artefacts/toolchain_map.md) |
| Requirements-to-release traceability map | [requirements_to_release_traceability.md](./artefacts/requirements_to_release_traceability.md) |
| Integration and validation workflow map | [integration_validation_workflow.md](./artefacts/integration_validation_workflow.md) |
| Human skills and competency gap matrix | [skills_competency_gap_matrix.md](./artefacts/skills_competency_gap_matrix.md) |
| Engineering bottleneck catalogue | [bottleneck_catalogue.md](./artefacts/bottleneck_catalogue.md) |
| AI and automation opportunity map | [ai_automation_opportunity_map.md](./artefacts/ai_automation_opportunity_map.md) |
| Problem-to-root-cause matrix | [problem_to_root_cause_matrix.md](./artefacts/problem_to_root_cause_matrix.md) |
| Existing solution versus unresolved gap matrix | [solution_vs_gap_matrix.md](./artefacts/solution_vs_gap_matrix.md) |
| Glossary of automotive engineering terminology | [\_meta/glossary.md](./_meta/glossary.md) (canonical); [artefacts/glossary.md](./artefacts/glossary.md) (legacy copy) |
| Comprehensive reference bibliography | [bibliography.md](./artefacts/bibliography.md) |

## Next-generation open automotive software (new topic, 2026-12-20)

- [next_generation/README.md](./next_generation/README.md) — new research topic: how to build a new generation of automotive software from open-source platforms (Eclipse OpenBSW, Eclipse S-CORE), AUTOSAR Classic/Adaptive, Automotive Linux and a complete open toolchain. Linked to the existing book via [NG0 scope and method](./next_generation/NG0_scope_method.md).

## AI governance, regulations and compliance

- [ai_governance/README.md](./ai_governance/README.md) — research section covering global AI governance, automotive AI regulation, AI engineering accountability, copyright/IP compliance, regulatory research methodology and 10 compliance matrices (expanded 2026-12-14 from primary official sources; each document carries a Sources section and TODO(author) items).
- [ai_governance.md](./ai_governance.md) — standalone AI governance research note.

## Indexes, metadata and tracking

- [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) — problem records and cross-domain questions.
- [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) — workstream-to-chapter and artefact cross-references.
- [CROSS_CHECK.md](./CROSS_CHECK.md), [DATA_VERIFY.md](./DATA_VERIFY.md), [CROSS_QUESTIONS.md](./CROSS_QUESTIONS.md) — validation and open questions.
- [QUALITY_REVIEW.md](./QUALITY_REVIEW.md), [TASK_COVERAGE.md](./TASK_COVERAGE.md), [ISSUE_TRACKER.md](./ISSUE_TRACKER.md), [INTEGRATION_PLAN.md](./INTEGRATION_PLAN.md) — review history, coverage and planning.
- [stakeholders.md](./stakeholders.md) — stakeholder analysis.
- [\_meta/front_matter.md](./_meta/front_matter.md), [\_meta/tags.md](./_meta/tags.md), [\_meta/glossary.md](./_meta/glossary.md) — metadata schema, controlled tag list and canonical glossary.
- [diagrams/README.md](./diagrams/README.md) — Mermaid diagrams for lifecycle, XiL/integration, AUTOSAR/SDV, OTA/bootloader, toolchain/traceability, safety/cyber compliance, problem-to-solution decisions, and next-generation open stack flows.
- [OVERLAP_ANALYSIS_W6.md](./OVERLAP_ANALYSIS_W6.md), [OVERLAP_ANALYSIS_W7_G5.md](./OVERLAP_ANALYSIS_W7_G5.md), [SOLUTIONS_BOOTLOADER_FLASH.md](./SOLUTIONS_BOOTLOADER_FLASH.md) — supporting analyses.
- [REPO_MIGRATION_PLAN.md](./REPO_MIGRATION_PLAN.md) — repository organisation notes.
- Workstream prompts: [PROMPT_W6_CDI_F.md](./PROMPT_W6_CDI_F.md), [PROMPT_W7_G5_ASIL_DOMAINS.md](./PROMPT_W7_G5_ASIL_DOMAINS.md).

## Current status and known gaps

- **Book**: all 45 chapters are complete, including chapters 8, 15, 16 and 22 (verified 2026-12-14) and chapters 7, 9, 12, 28, 29, 31, 33 and 35 deepened to full narrative chapters 2026-12-15; per-chapter TODO(author) evidence gaps still apply.
- **Records**: 412 standalone full 24-field records (397 W1–G5 field-completed 2026-12-15, audit incomplete = 0, plus 15 G8-new) and 93 view/restated IDs (G6/G7/G8-view/G9/G10/G11 materialized as mapping files linked from [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md); canonical evidence in W6/W7/G1/G5); 505 distinct IDs overall.
- **Glossary**: `artefacts/glossary.md` is an older truncated copy; [\_meta/glossary.md](./_meta/glossary.md) is the canonical glossary.
- **Historical records**: [TASK_COVERAGE.md](./TASK_COVERAGE.md) and [QUALITY_REVIEW.md](./QUALITY_REVIEW.md) capture earlier review snapshots and cite some files that are no longer present; treat them as review history, not current inventory.
- **Open items**: TODO(author) quantification gaps remain inside field-completed records (frequency/time-cost and several dimension fields explicitly unquantified in-record) and in the ai_governance docs; see [TASK_COVERAGE.md](./TASK_COVERAGE.md) and [DATA_VERIFY.md](./DATA_VERIFY.md).

---

See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md) | [book/INDEX.md](./book/INDEX.md)
