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
last_reviewed: "2026-12-15"
---
# Task.md coverage checklist

Maps Task.md sections to research artifacts.

- 3.A Vehicle domains: G2 (39 problem records: G2-001..G2-032 + wave-2 G2-033..G2-039)
- 3.B Semiconductor/hardware: G1 (44 problem records: G1-001..G1-035 + wave-2 G1-036..G1-044) plus G8 chip-level (15 new full records + 9 view entries, research/G8_semiconductor_chip.md)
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
- 11 Root-cause: problem records (412 standalone records carry all 24 Task.md section 11 fields — all 397 W1-G5 records field-completed 2026-12-15 (audit incomplete = 0; the 266 previously incomplete legacy records completed), plus 15 G8-new records; many inserted fields carry TODO(author) where quantification is absent, so field presence != evidence completeness; 93 view/restated IDs (G6 45, G7 10, G8-view 9, G9 6, G10 15, G11 8) materialized as mapping/view files with canonical evidence in W6/W7/G1/G5)
- 12 Hidden problems: CROSS_CHECK; book/part6_ch38_unsolved_underserved.md §38.9 (seven sourced hidden problems, added 2026-12-15)
- 13 Methodology: DATA_VERIFY
- 14 Book structure: 45 chapters (book INDEX verified, Phase 5.3)
- 15 Artefacts: all 14 present (13 in artefacts/ plus DOMAIN_MAP.md); structural defects in #2/#9/#11/#12 addressed 2026-12-14/15 (blocks replaced with KNOWLEDGE_INDEX pointers), #13 glossary is a pointer stub to canonical _meta/glossary.md, #14 bibliography rebuilt 2026-12-14; mojibake in #2/#5 diagrams repaired 2026-12-15 (reversible cp1252 double-encoding)
- 16 Quality rules: reviewed (see QUALITY_REVIEW.md, Phase 5.4)

Remaining gaps (2026-12-15, wave-4 completion): TODO(author) quantification inside field-completed records (frequency/time-cost and several dimension fields are explicitly unquantified in-record; field present != evidence complete); 93 view/restated IDs remain restatements by design (materialized mapping files G6/G7/G8-view/G9/G10/G11 with canonical evidence in W6/W7/G1/G5); several ISO/vendor direct fetches blocked (HTTP 403) flagged TODO(author) in-file; ai_governance TODO(author) items remain; DATA_VERIFY corrections propagated 2026-12-14/15; front matter present on all content files (123 files incl. 6 new G-files in 2026-12-15 link check, 0 problems); company names in prose replaced by OEM/Tier-1/Tier-2 roles (2026-12-15; product names, URLs and standards bodies kept); book chapters 7, 9, 12, 28, 29, 31, 33, 35 deepened 2026-12-15 — all 45 chapters now marked complete in book INDEX.
- G4 energy/thermal: research/G4_energy_thermal.md (32 problem records, [G4-001](G4_energy_thermal.md#g4-001)..[G4-032](G4_energy_thermal.md#g4-032)).
- W6 bootloader/flash: research/W6_bootloader_flash.md (30 problem records, W6-001..W6-030).
- W7 ASIL/mixed-criticality/multicore: research/W7_asil_mixed_criticality_multicore.md (30 problem records, W7-001..W7-030).
- G5 vehicle domain deep-dive: research/G5_domain_deep_dive.md (32 problem records, G5-001..G5-032).
- G6 — CDI Waves: 45 problem records ([G6-001](G6_cdi_bootloader.md#g6-001)..[G6-045](G6_cdi_bootloader.md#g6-045)), materialized 2026-12-15 in research/G6_cdi_bootloader.md as mapping/view file; canonical evidence in W6-001..W6-030.
- G7 — CDI Waves: 10 problem records ([G7-001](G7_asil_mixed_criticality.md#g7-001)..[G7-010](G7_asil_mixed_criticality.md#g7-010)), materialized 2026-12-15 in research/G7_asil_mixed_criticality.md as view file; canonical evidence in W7-001..W7-010.
- G8 — Chip-level semiconductor: 24 problem records ([G8-001](G8_semiconductor_chip.md#g8-001)..[G8-024](G8_semiconductor_chip.md#g8-024)) in research/G8_semiconductor_chip.md — 15 new full records (006, 007, 008, 009, 010, 013, 014, 015, 016, 017, 018, 019, 022, 023, 024) + 9 view entries (canonical G1 evidence).
- G9 — Domain views: 6 problem records ([G9-001](G9_domain_views.md#g9-001)..[G9-006](G9_domain_views.md#g9-006)), materialized 2026-12-15 in research/G9_domain_views.md; canonical evidence in G5-005..G5-010.
- G10 — Domain views: 15 problem records ([G10-001](G10_domain_views.md#g10-001)..[G10-015](G10_domain_views.md#g10-015)), materialized 2026-12-15 in research/G10_domain_views.md; canonical evidence in G5-001..G5-015.
- G11 — Domain views: 8 problem records ([G11-001](G11_domain_views.md#g11-001)..[G11-008](G11_domain_views.md#g11-008)), materialized 2026-12-15 in research/G11_domain_views.md; canonical evidence in G5-001..G5-010 subset.

Note (2026-12-14): G6–G11 standalone source files cited by earlier revisions are not present in the repository; `KNOWLEDGE_INDEX.md` is the surviving listing. The G9–G11 labels used in earlier revisions (chassis/domain, toolchain/stds, skills/AI) do not match the G9–G11 domain lines in `KNOWLEDGE_INDEX.md` (G9 chassis/domain deep-dive with Body/Powertrain records; G10 middleware, body, powertrain, AD/ADAS; G11 middleware, body, powertrain) — to be reconciled.
Reconciliation (2026-12-15): mappings verified title-by-title in the new G-files — G9 = Body/Powertrain subset of G5 (G5-005..010), G10 = G5-001..015, G11 = G5-001..010 subset; G6 = W6 restatements, G7 = W7-001..010 view, G8 = 15 new chip-level records + 9 G1 views. The earlier chassis/toolchain/skills labels are superseded.

Correction note (2026-12-14): the section 10, 11 and 15 lines above were updated from an evidence audit of the current tree. Artefact defects found: lifecycle_map.md (#2) carries a truncated G6–G11 appendix after its footer; bottleneck_catalogue.md (#9) has a duplicated post-footer block and stale summary statistics; problem_to_root_cause_matrix.md (#11) opens with a duplicated G6–G11 block and repeats it after its footer; solution_vs_gap_matrix.md (#12) has a truncated post-footer G6–G11 block; artefacts/glossary.md (#13) is a truncated legacy copy (canonical glossary: `_meta/glossary.md`); bibliography.md (#14) is a bare-URL inventory whose cited-workstream coverage does not match its stated scope.

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

