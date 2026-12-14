---
id: CROSS_REFERENCE_INDEX
title: "Cross-reference index"
type: index
summary: "Maps topics, problem IDs, book chapters, and artefacts."
layer: process-tooling
tags: [documentation, process/traceability]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Cross-reference index

Maps topics, problem IDs, book chapters, and artefacts.

## Problem IDs to chapters

- W1 (requirements/system): Part II ch5–ch6, Part III ch14–ch22
- W2 (AUTOSAR/middleware): Part II ch8, Part III ch15–ch18
- W3 (testing/validation): Part II ch10–ch12, Part III ch17
- W4 (toolchain/standards): Part II ch9, Part III ch18, Part IV ch23–ch27
- W5 (skills/AI): Part III ch19, Part V ch30–ch34
- G1 (semiconductor/hardware): Part I ch4, Part III ch14
- G2 (vehicle domains): Part I ch3, Part III ch14
- G3 (cloud/fleet): Part III ch15/ch16/ch18, Part V ch28–ch29
- G4 (energy/thermal): Part III ch14/ch21
- W6 (bootloader/flash): Part II ch13, Part III ch14/ch15/ch18
- W7 (ASIL/mixed-criticality/multicore): Part II ch8, Part III ch14/ch22
- G6 (semiconductor CDD hardware): Part II ch8, Part III ch14/ch22
- G7 (vehicle domain deep-dive): Part I ch3, Part III ch14
- G5 (domain deep-dive): Part I ch3, Part III ch14

## Wave cross-references (W7/G5)

- [W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](W7_asil_mixed_criticality_multicore.md#w7-030) ↔ [G5-001](G5_domain_deep_dive.md#g5-001)..[G5-004](G5_domain_deep_dive.md#g5-004) (Middleware/COM separation and isolation)
- [W7-013](W7_asil_mixed_criticality_multicore.md#w7-013)/[W7-015](W7_asil_mixed_criticality_multicore.md#w7-015)/[W7-021](W7_asil_mixed_criticality_multicore.md#w7-021) ↔ G2 domain survey (partitioning, watchdogs)
- [W7-004](W7_asil_mixed_criticality_multicore.md#w7-004)/[W7-005](W7_asil_mixed_criticality_multicore.md#w7-005)/[W7-012](W7_asil_mixed_criticality_multicore.md#w7-012) ↔ [W6-009](W6_bootloader_flash.md#w6-009)/[W6-024](W6_bootloader_flash.md#w6-024) (secure boot, HSM)
- [W7-022](W7_asil_mixed_criticality_multicore.md#w7-022)/[W7-028](W7_asil_mixed_criticality_multicore.md#w7-028) ↔ [W6-011](W6_bootloader_flash.md#w6-011) (OTA/flashing safety)
- [G5-009](G5_domain_deep_dive.md#g5-009)..[G5-012](G5_domain_deep_dive.md#g5-012) (Powertrain) ↔ G1 (semiconductor/hardware)
- [G5-013](G5_domain_deep_dive.md#g5-013)..[G5-016](G5_domain_deep_dive.md#g5-016) (AD/ADAS) ↔ G3/G4 (cloud/fleet, energy/thermal)
- [G5-017](G5_domain_deep_dive.md#g5-017)..[G5-020](G5_domain_deep_dive.md#g5-020) (IVI) ↔ W5 (skills/AI)
- [G5-029](G5_domain_deep_dive.md#g5-029)..[G5-032](G5_domain_deep_dive.md#g5-032) (HPC) ↔ W2/W3 (middleware, testing/validation)

## Wave cross-references (G6–G11)

- [G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-008 ↔ [G5-001](G5_domain_deep_dive.md#g5-001)..[G5-004](G5_domain_deep_dive.md#g5-004) (Middleware/COM separation/isolation)
- G6-009..G6-012 ↔ [W6-009](W6_bootloader_flash.md#w6-009)/[W6-024](W6_bootloader_flash.md#w6-024) (secure boot, HSM)
- G6-013..G6-015 ↔ [G2-001](G2_vehicle_domains.md#g2-001) (partitioning, watchdogs)
- G6-016..G6-022 ↔ [W2-002](W2_autosar_middleware.md#w2-002)/007/008/010 (semiconductor/hardware binding constraints)
- G6-023..G6-030 ↔ [W3-015](W3_testing_validation.md#w3-015)/029 (testing/validation evidence)
- G6-031..G6-045 ↔ [W4-015](W4_toolchain_standards.md#w4-015)/030 (toolchain/standards)
- [G7-001](KNOWLEDGE_INDEX.md#g7-001)..G7-003 ↔ [G2-016](G2_vehicle_domains.md#g2-016) (SWC partitioning, multicore scheduling)
- G7-004..G7-006 ↔ [W5-001](W5_skills_ai.md#w5-001)..[W5-011](W5_skills_ai.md#w5-011) (human skills, AI/automation)
- G7-007..G7-010 ↔ [W4-001](W4_toolchain_standards.md#w4-001)..[W4-014](W4_toolchain_standards.md#w4-014) (toolchain/standards, coding standards)
- [G8-001](KNOWLEDGE_INDEX.md#g8-001)..G8-006 ↔ [G1-001](G1_semiconductor_hardware.md#g1-001)..[G1-006](G1_semiconductor_hardware.md#g1-006) (semiconductor/hardware)
- [G9-001](KNOWLEDGE_INDEX.md#g9-001)..G9-004 ↔ [W2-009](W2_autosar_middleware.md#w2-009) (middleware)
- [G10-001](KNOWLEDGE_INDEX.md#g10-001)..G10-005 ↔ [W3-001](W3_testing_validation.md#w3-001)..[W3-005](W3_testing_validation.md#w3-005) (testing/validation)
- [G11-001](KNOWLEDGE_INDEX.md#g11-001)..G11-008 ↔ [W5-015](W5_skills_ai.md#w5-015)..[W5-024](W5_skills_ai.md#w5-024) (skills/AI, human approval)

## Artefacts

- research/artefacts/lifecycle_map.md
- research/artefacts/semiconductor_to_vehicle_dependency.md
- research/artefacts/oem_tier_interaction.md
- research/artefacts/toolchain_map.md
- research/artefacts/requirements_to_release_traceability.md
- research/artefacts/integration_validation_workflow.md
- research/artefacts/bottleneck_catalogue.md
- research/artefacts/ai_automation_opportunity_map.md
- research/artefacts/problem_to_root_cause_matrix.md
- research/artefacts/solution_vs_gap_matrix.md
- research/artefacts/skills_competency_gap_matrix.md
- research/artefacts/glossary.md (legacy truncated copy; canonical glossary is research/_meta/glossary.md)
- research/artefacts/bibliography.md

## Book index

- research/book/INDEX.md

## Integration & tracking

- research/INTEGRATION_PLAN.md
- research/ISSUE_TRACKER.md
- research/OVERLAP_ANALYSIS_W6.md
- research/QUALITY_REVIEW.md
- research/SOLUTIONS_BOOTLOADER_FLASH.md

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

