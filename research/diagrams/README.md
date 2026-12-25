---
id: DIAGRAMS_INDEX
title: "Research Diagrams — Flows, Workflows, Conditions and Solution Paths"
type: index
summary: "Mermaid diagrams that visualise the book's lifecycle, integration, architecture, OTA, toolchain, compliance and solution flows."
layer: cross-domain
tags: [documentation, process/integration, process/toolchain, architecture/sdv]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---
# Research Diagrams — Flows, Workflows, Conditions and Solution Paths

This folder turns the research book's knowledge into **viewable diagrams** (Mermaid). The diagrams are grounded in the existing chapters and artefacts; they summarise flows and decision conditions but do **not** introduce new evidence, statistics, or certification claims.

**How to view:** GitHub renders Mermaid fenced blocks (` ```mermaid `) directly in Markdown. VS Code renders them with a Mermaid/Markdown preview extension. Any Mermaid-compatible viewer also works.

## Diagram index

| ID | Diagram | Source grounding | What it shows |
|---|---|---|---|
| D1 | [Lifecycle and V-model flow](./D1_lifecycle_vmodel.md) | `artefacts/lifecycle_map.md`, Part II chapters | End-to-end automotive software lifecycle, feedback loops, and V-model verification/validation gates. |
| D2 | [Integration, validation and XiL flow](./D2_integration_validation_xil.md) | `artefacts/integration_validation_workflow.md`, Ch10-12 | I1–I5 integration levels, MIL/SIL/PIL/HIL/vehicle progression, entry/exit conditions and failure loops. |
| D3 | [AUTOSAR / SDV architecture flow](./D3_autosar_architecture.md) | Ch7-9, Ch28-29, W2/G5 records | Classic/Adaptive split, signal-to-service gateway, mixed-criticality partitioning, SDV/zonal control flow. |
| D4 | [Bootloader, OTA and update flow](./D4_ota_bootloader_update.md) | W6 records, Ch13, NG9 UC-6/7 | Secure boot, flash/update states, A/B rollback, OTA campaign and verification conditions. |
| D5 | [Toolchain and traceability flow](./D5_toolchain_traceability.md) | `artefacts/toolchain_map.md`, `requirements_to_release_traceability.md`, Ch18/23 | Artefact/tool handoffs, trace links, CI/build/release evidence flow and break conditions. |
| D6 | [Safety, cybersecurity and compliance flow](./D6_safety_cyber_compliance.md) | Ch22, Ch26, ai_governance/, W4-011..017 | ISO 26262/SOTIF/ISO 21434/UNECE R155/R156 evidence and approval gates (human approval preserved). |
| D7 | [Problem → root-cause → solution decision flow](./D7_problem_solution_decision.md) | `problem_to_root_cause_matrix.md`, `solution_vs_gap_matrix.md`, Ch36-42 | How a problem record becomes a root-cause hypothesis, solution option, gap, and research action. |
| D8 | [Next-generation open software stack flow](./D8_nextgen_open_stack.md) | `next_generation/NG1-10` | OpenBSW/S-CORE/AutoLinux/Adaptive AUTOSAR layering and the NG6 feature use-case data/control flows. |
| D9 | [Part I foundations](./D9_part1_foundations.md) | Book Part I (Ch1–Ch4) | Evolution, domain/platform stack, and semiconductor-to-vehicle dependency flow. |
| D10 | [Part II engineering lifecycle](./D10_part2_lifecycle.md) | Book Part II (Ch5–Ch13) | Ch5–Ch13 lifecycle and config/calibration/variant data flow into build/test/release. |
| D11 | [Part III problem investigation](./D11_part3_problem_investigation.md) | Book Part III (Ch14–Ch22) | Problem-category taxonomy and propagation into quality/safety/cyber risk. |
| D12 | [Part IV solutions and limitations](./D12_part4_solutions.md) | Book Part IV (Ch23–Ch27) | Solution landscape and limitation/gap-to-residual-risk decision flow. |
| D13 | [Part V future directions](./D13_part5_future_directions.md) | Book Part V (Ch28–Ch34) | SDV/zonal/AI-native evolution and human+AI approval-gated workflow. |
| D14 | [Part VI problem catalogue / root cause](./D14_part6_problem_catalogue.md) | Book Part VI (Ch35–Ch40) | Catalogue-to-root-cause-to-findings flow and backlog feedback. |
| D15 | [Part VII conclusions / research questions](./D15_part7_conclusions.md) | Book Part VII (Ch41–Ch45) | Gaps/opportunities flow and grouped open research questions. |
| D16 | [W1 requirements/system](./D16_w1_requirements_system.md) | `../W1_requirements_system.md` | Requirements/system-engineering problem flow and condition/solution path. |
| D17 | [W2 AUTOSAR/middleware](./D17_w2_autosar_middleware.md) | `../W2_autosar_middleware.md` | AUTOSAR/middleware/config problem flow and solution/condition path. |
| D18 | [W3 testing/validation](./D18_w3_testing_validation.md) | `../W3_testing_validation.md` | XiL testing/validation problem flow and condition/solution path. |
| D19 | [W4 toolchain/standards](./D19_w4_toolchain_standards.md) | `../W4_toolchain_standards.md` | Toolchain/standards gap flow and condition/solution path. |
| D20 | [W5 skills/AI](./D20_w5_skills_ai.md) | `../W5_skills_ai.md` | Skills/AI adoption flow with human-approval gates. |
| D21 | [W6 bootloader/flash](./D21_w6_bootloader_flash.md) | `../W6_bootloader_flash.md` | Bootloader/flash/OTA failure-recovery flow. |
| D22 | [W7 ASIL/multicore](./D22_w7_asil_multicore.md) | `../W7_asil_mixed_criticality_multicore.md` | Mixed-criticality partitioning and ASIL decomposition/verification decision flow. |
| D23 | [G1 semiconductor/hardware](./D23_g1_semiconductor_hardware.md) | `../G1_semiconductor_hardware.md` | Semiconductor/hardware problem flow and condition/solution path. |
| D24 | [G2 vehicle domains](./D24_g2_vehicle_domains.md) | `../G2_vehicle_domains.md` | Vehicle-domain problem flow and condition/solution path. |
| D25 | [G3 cloud/fleet](./D25_g3_cloud_fleet.md) | `../G3_cloud_fleet.md` | Cloud/fleet problem flow and condition/solution path. |
| D26 | [G4 energy/thermal](./D26_g4_energy_thermal.md) | `../G4_energy_thermal.md` | Energy/thermal problem flow and condition/solution path. |
| D27 | [G5 domain deep-dive](./D27_g5_domain_deep_dive.md) | `../G5_domain_deep_dive.md` | Cross-domain deep-dive problem flow and condition/solution path. |
| D28 | [G6 bootloader/CDI views](./D28_g6_bootloader_cdi_views.md) | `../G6_cdi_bootloader.md` | G6 view/mapping coverage flow to canonical W6 records. |
| D29 | [G7 ASIL/multicore views](./D29_g7_asil_multicore_views.md) | `../G7_asil_mixed_criticality.md` | G7 view/mapping coverage flow to canonical W7 records. |
| D30 | [G8 semiconductor chip](./D30_g8_semiconductor_chip.md) | `../G8_semiconductor_chip.md` | G8 chip-level record flow and condition/solution path. |
| D31 | [G9 domain views](./D31_g9_domain_views.md) | `../G9_domain_views.md` | G9 view/mapping coverage flow to canonical G5 records. |
| D32 | [G10 domain views](./D32_g10_domain_views.md) | `../G10_domain_views.md` | G10 view/mapping coverage flow to canonical G5 records. |
| D33 | [G11 domain views](./D33_g11_domain_views.md) | `../G11_domain_views.md` | G11 view/mapping coverage flow to canonical G5 records. |

## Reading rule

- A box/edge is a **summary of an existing record or chapter**, not a new claim.
- Conditions shown as diamonds/gates reflect conditions stated in the sources (e.g. “evidence complete?”, “ASIL boundary?”); where the source is qualitative, the diagram stays qualitative.
- `TODO(author)` remains in the source material where evidence is missing; diagrams do not fill those gaps.

---
*End of diagram index.* See also: [Book index](../book/INDEX.md) | [Research master index](../README.md) | [Artefacts](../artefacts/)
