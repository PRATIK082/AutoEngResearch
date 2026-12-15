---
id: human_approval_oversight_model
title: "Human approval and oversight model"
type: reference
summary: "This model states, for each lifecycle stage, what the AI may do, what a human must do before work proceeds, and the"
layer: safety
tags: [ai/governance, safety/asil, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Human approval and oversight model

This model states, for each lifecycle stage, what the AI may do, what a human must do before work proceeds, and the artefact that proves approval. It differentiates quality-managed (QM) work from ASIL safety-relevant work: for QM outputs, proportionate peer review and recorded approval are normally sufficient; for ASIL outputs, independence of review/confirmation, safety-plan-defined confirmation measures and traceable safety work products raise the bar. This reflects ISO 26262's safety-lifecycle and confirmation-measure structure (Part 2) and supporting-process/tool-confidence expectations (Part 8), NIST AI RMF Govern/Map/Measure/Manage accountability and human-oversight documentation, and ISO/IEC 42001 roles-and-responsibilities expectations. EU AI Act Article 14-style oversight (understand limits, detect anomalies, refuse/override output, intervene) is applied by analogy to high-risk *product* AI in use; it does not itself prescribe this engineering-stage model. This is a research summary, not legal advice.

| Lifecycle stage | AI role | Human role — QM outputs | Human role — ASIL safety-relevant outputs | Approval artefact |
|---|---|---|---|---|
| Concept and AI-use planning | Propose use cases, survey options | Project lead confirms scope, data and tools are appropriate | Safety manager confirms AI use is reflected in safety plan, incl. tool-confidence approach | Approved plan / safety plan excerpt naming permitted AI uses and gates |
| Requirements elicitation and specification | Draft, structure, find inconsistencies | Requirements owner reviews and approves; stakeholders confirm intent | Safety engineer reviews safety requirements; independent confirmation at the rigour required by the safety plan | Baselined requirements with review record and trace to stakeholder/safety goals |
| Hazard analysis and risk assessment / safety concept | Suggest hazards, failure modes, mitigations | Responsible engineer reviews completeness | Safety team owns HARA; independent review/confirmation of safety goals and ASIL allocation | HARA and safety concept with confirmation records |
| Architecture and design | Propose alternatives, draft interfaces | Architect selects and records rationale | Safety architect verifies safety mechanisms, freedom from interference and ASIL decomposition if claimed | Architecture baseline + decision record (incl. decomposition rationale where applicable) |
| Detailed design and implementation (code, config, ARXML) | Generate candidate artefacts | Author engineer verifies, edits and owns the result; peer review | Author plus independent reviewer; verification measures scaled to ASIL; tool-confidence evidence for generators relied on without output verification | Reviewed commits/config baselines with tool/version record and analysis results |
| Integration | Generate integration scripts, resolve conflicts | Integration engineer validates build and interfaces | Integration verified against safety requirements; regressions assessed for safety impact | Integration report with configuration IDs and interface-check results |
| Verification (unit, software/architecture, integration tests) | Generate tests, analyse results | Test engineer owns test design and pass/fail judgement | Verification planned and confirmed per safety plan; independence and coverage measures per ASIL | Test specifications/results with traceability and coverage records |
| Validation and safety assessment | Draft summaries, scenario analyses | Product owner validates against intended use | Safety case assembled by safety engineers; assessor independent of development as required by plan | Validation report / safety case with assessment findings closed or accepted |
| Release and type-approval evidence | Draft release notes, assemble evidence lists | Release manager approves content | Safety and quality release approvals; R155/R156 evidence where cybersecurity/software-update duties apply | Release approval record; evidence package index (CSMS/SUMS items where applicable) |
| Operation, monitoring and field feedback | Triage signals, draft problem reports | Problem owner validates and dispositions | Safety-relevant field issues trigger safety analysis; cybersecurity monitoring per CSMS where applicable | Incident/problem records with disposition and link to change requests |
| Software update (OTA / workshop) | Draft update description, impact assessment | Release owner confirms scope and user information | Safety/security impact assessment reviewed; R156 records completed before issue where applicable | Update record: purpose, affected systems, compatibility, approvals, user information |
| Decommission / phase-out of AI-assisted artefacts | List dependencies and retained records | Owner confirms archive and access | Safety records retained per safety plan/legal duties; residual-risk communication | Archive/decommission record; TODO(author): confirm retention periods per contract and jurisdiction |

Notes: The QM/ASIL split is a governance heuristic: many programmes additionally impose customer-specific confirmation measures, and ASIL decomposition or mixed-criticality constraints can move a QM-looking artefact into safety scope. TODO(author): replace generic independence wording with the project's safety-plan confirmation measures table, and confirm ASIL-scaled rigour from the licensed ISO 26262 text rather than this summary.

## Sources (accessed 2026-12-14)

- NIST, *AI Risk Management Framework (AI RMF 1.0)*, AI RMF Core: https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- ISO, *ISO/IEC 42001:2023 — AI management systems* (standard landing page): https://www.iso.org/standard/42001
- ISO, *ISO 26262-8:2018 — Supporting processes* (standard landing page): https://www.iso.org/standard/68390.html
- European Union, *Regulation (EU) 2024/1689 (Artificial Intelligence Act)*, Official Journal text (Article 14 human oversight, applied conditionally/by analogy only): https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401689
- UNECE, *UN Regulation No. 155 — Cyber security and cyber security management system*: https://unece.org/sites/default/files/2023-02/R155e%20(2).pdf
- UNECE, *UN Regulation No. 156 — Software update and software update management system*: https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
