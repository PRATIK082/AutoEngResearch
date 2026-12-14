---
id: TASK_COVERAGE
title: "Task.md coverage checklist"
type: report
summary: "Maps Task.md sections to research artifacts."
layer: process-tooling
tags: [documentation, process/traceability]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---
# Task.md coverage checklist

Maps Task.md sections to research artifacts.

- 3.A Vehicle domains: G2 (32 problem records)
- 3.B Semiconductor/hardware: G1 (35 problem records)
- Cloud/fleet: G3 (28 problem records)
- Energy/thermal: G4 (32 problem records)
- Bootloader/flash programming: W6 (30 problem records, [W6-001](W6_bootloader_flash.md#w6-001)..[W6-030](W6_bootloader_flash.md#w6-030))
- ASIL/mixed-criticality/multicore: W7 (30 problem records, [W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-030](W7_asil_mixed_criticality_multicore.md#w7-030))
- Vehicle domain deep-dives: G5 (32 problem records, [G5-001](G5_domain_deep_dive.md#g5-001)..[G5-032](G5_domain_deep_dive.md#g5-032))
- 3.C Architecture/middleware: W2
- 3.D Lifecycle: W1-W6 (partial)
- 4 Cross-industry: CROSS_CHECK
- 5 Human skills: W5
- 6 Tools: W4
- 7 AI/automation: W5
- 8 Time/cost: W1/W3/W4
- 9 Standards: W4
- 10 Stakeholders: stakeholders.md (all 12 stakeholder sections present; thinnest treatment: ECU manufacturer, automotive startup, EV manufacturer, autonomous driving company)
- 11 Root-cause: problem records (131/397 standalone records carry all 24 Task.md section 11 fields — 84 legacy full records + 47 wave-2 records added 2026-12-14; 266 legacy records incomplete; G6-G11 records are title-only listings in KNOWLEDGE_INDEX.md)
- 12 Hidden problems: CROSS_CHECK; book/part6_ch38_unsolved_underserved.md §38.9 (seven sourced hidden problems, added 2026-12-15)
- 13 Methodology: DATA_VERIFY
- 14 Book structure: 45 chapters (book INDEX verified, Phase 5.3)
- 15 Artefacts: all 14 present (13 in artefacts/ plus DOMAIN_MAP.md); structural defects in #2/#9/#11/#12 addressed 2026-12-14/15 (blocks replaced with KNOWLEDGE_INDEX pointers), #13 glossary is a pointer stub to canonical _meta/glossary.md, #14 bibliography rebuilt 2026-12-14; residual mojibake in #2/#5 diagrams not repaired
- 16 Quality rules: reviewed (see QUALITY_REVIEW.md, Phase 5.4)

Remaining gaps (2026-12-15): standalone full-field source records for G6-G11 (108 title-only records in KNOWLEDGE_INDEX.md; canonical KNOWLEDGE_INDEX semantics applied 2026-12-15, CROSS_QUESTIONS ranges retargeted); section 11 field completeness in 266 legacy standalone records (131/397 full-field); mojibake remnants in lifecycle_map/toolchain_map diagrams; ai_governance section expanded 2026-12-14 from primary official sources (TODO(author) items remain in documents); DATA_VERIFY corrections propagated 2026-12-14/15; front matter present on all 107 content files (rolled out 2026-12-14, bodies unchanged); company names in prose replaced by OEM/Tier-1/Tier-2 roles (2026-12-15; product names, URLs and standards bodies kept).
- G4 energy/thermal: research/G4_energy_thermal.md (32 problem records, [G4-001](G4_energy_thermal.md#g4-001)..[G4-032](G4_energy_thermal.md#g4-032)).
- W6 bootloader/flash: research/W6_bootloader_flash.md (30 problem records, W6-001..W6-030).
- W7 ASIL/mixed-criticality/multicore: research/W7_asil_mixed_criticality_multicore.md (30 problem records, W7-001..W7-030).
- G5 vehicle domain deep-dive: research/G5_domain_deep_dive.md (32 problem records, G5-001..G5-032).
- G6 — CDI Waves: 45 problem records ([G6-001](KNOWLEDGE_INDEX.md#g6-001)..G6-045), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.
- G7 — CDI Waves: 10 problem records ([G7-001](KNOWLEDGE_INDEX.md#g7-001)..G7-010), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.
- G8 — CDI Waves: 24 problem records ([G8-001](KNOWLEDGE_INDEX.md#g8-001)..G8-024), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.
- G9 — CDI Waves: 6 problem records ([G9-001](KNOWLEDGE_INDEX.md#g9-001)..G9-006), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.
- G10 — CDI Waves: 15 problem records ([G10-001](KNOWLEDGE_INDEX.md#g10-001)..G10-015), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.
- G11 — CDI Waves: 8 problem records ([G11-001](KNOWLEDGE_INDEX.md#g11-001)..G11-008), listed in KNOWLEDGE_INDEX.md only; no standalone source file in the repository.

Note (2026-12-14): G6–G11 standalone source files cited by earlier revisions are not present in the repository; `KNOWLEDGE_INDEX.md` is the surviving listing. The G9–G11 labels used in earlier revisions (chassis/domain, toolchain/stds, skills/AI) do not match the G9–G11 domain lines in `KNOWLEDGE_INDEX.md` (G9 chassis/domain deep-dive with Body/Powertrain records; G10 middleware, body, powertrain, AD/ADAS; G11 middleware, body, powertrain) — to be reconciled.

Correction note (2026-12-14): the section 10, 11 and 15 lines above were updated from an evidence audit of the current tree. Artefact defects found: lifecycle_map.md (#2) carries a truncated G6–G11 appendix after its footer; bottleneck_catalogue.md (#9) has a duplicated post-footer block and stale summary statistics; problem_to_root_cause_matrix.md (#11) opens with a duplicated G6–G11 block and repeats it after its footer; solution_vs_gap_matrix.md (#12) has a truncated post-footer G6–G11 block; artefacts/glossary.md (#13) is a truncated legacy copy (canonical glossary: `_meta/glossary.md`); bibliography.md (#14) is a bare-URL inventory whose cited-workstream coverage does not match its stated scope.

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

