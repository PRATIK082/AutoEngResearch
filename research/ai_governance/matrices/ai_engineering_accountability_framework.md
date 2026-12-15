---
id: ai_engineering_accountability_framework
title: "AI engineering accountability framework"
type: reference
summary: "This matrix assigns a named human owner, an independent reviewer, an approval rule, and retained evidence for each engineering artefact that AI"
layer: process-tooling
tags: [ai/governance, ai/automation, process/toolchain]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# AI engineering accountability framework

This matrix assigns a named human owner, an independent reviewer, an approval rule, and retained evidence for each engineering artefact that AI assistance may create or modify in an automotive development context. It reflects the governance pattern common to ISO/IEC 42001 (organisation-level AI management system with assigned roles, documented information, lifecycle controls and third-party oversight) and the NIST AI RMF (Govern accountability structures, Map context, Measure evaluation, Manage prioritised responses). Where an artefact feeds a safety-related work product, ISO 26262 concepts for safety lifecycle work products and confidence in software tools apply in addition; where a vehicle type-approval artefact is affected, UNECE Regulations No. 155 and No. 156 evidence duties may also apply. This is a research summary, not legal advice.

| Artefact | Owner | Reviewer | Approval | Evidence retained |
|---|---|---|---|---|
| Requirements specification (including AI-drafted or AI-revised requirements) | Requirements engineer / product owner | Systems engineer + safety engineer | Required before baselining; safety-related requirements also need safety confirmation | Approved requirement version, review record, trace links to source stakeholder needs and safety goals, change rationale |
| System / software architecture and design decisions | Architect | Peer architect + safety / cybersecurity reviewers as applicable | Required for safety-relevant or cross-ECU decisions | Architecture version, decision record, alternatives considered, impact analysis |
| AI-generated or AI-modified source code | Implementing engineer (accountable author) | Independent peer reviewer; safety reviewer for ASIL elements | Required; no auto-merge to safety-relevant branches | Pull/merge record naming human author and reviewer, AI tool and version used, static-analysis and unit-test results, coding-guideline check |
| AUTOSAR configuration (ECUC values, system description inputs) | Configuration owner / integrator | Integration engineer + function owner | Required before integration build | Configuration baseline, validation report, parameter change history, compatibility check against target ECU configuration |
| ARXML files and generated-code inputs | Toolchain / integration owner | AUTOSAR-aware peer reviewer | Required; generated output treated as unverified until checked | ARXML version and generator tool/version, generation log, diff versus previous baseline, validation results |
| Calibration datasets and parameters | Calibration engineer | Function owner + safety reviewer where parameters affect safety mechanisms | Required for released calibrations | Calibration dataset ID/version, dataset used for validation, approval associated with software release |
| Test cases (including AI-generated tests) | Test engineer | QA / verification lead independent of author where practicable | Required before use as verification evidence | Test specification version, trace to requirements, coverage rationale, statement of how AI-generated cases were reviewed |
| Test execution results and defect reports | Test engineer / V&V lead | Engineering owner of item under test | Required for release and safety-fix closure | Raw results, environment/configuration IDs, defect lifecycle records, pass/fail criteria applied |
| Safety documentation (hazard analysis, safety concept, safety case excerpts) | Safety engineer | Independent safety reviewer / assessor | Required; independent confirmation per safety plan | Safety work products, review/confirmation records, assumptions and residual-risk statements |
| Traceability records | Systems / V&V engineer | QA auditor | Required at each baselined milestone | Trace matrix/version, orphan-requirement report, tool-generated trace audit |
| Engineering decision records (ADR) and trade-off analyses | Decision owner named in record | Affected discipline leads | Required for decisions recorded as binding | Decision record with context, options, rationale, dissent, and AI assistance disclosed |
| AI agent output logs (prompts, retrieved sources, model/tool version, outputs) | Engineer invoking the agent | Reviewer of the resulting artefact | Required where output enters a controlled baseline | Prompt/session log, tool and model version, data sources consulted, human edits made after generation |
| Release package and release notes | Release manager | Quality / safety / cybersecurity approvers as applicable | Required; formal sign-off before release | Release manifest with software/configuration IDs, known-issue list, approvals, rollback/update information |
| Supplier / third-party deliverable incorporating AI assistance | Internal supplier manager | Receiving engineering + quality reviewer | Required before acceptance into baseline | Supplier declaration of AI use and tool identity, licence/IP check, incoming inspection and test evidence; TODO(author): confirm contractual AI-disclosure clause wording |
| Incident, field-return and post-release change records | Problem owner | Safety / cybersecurity triage | Required for safety- or security-relevant changes | Incident record, root-cause analysis, change request, regression evidence, updated risk assessment |

Notes: "Owner" means the accountable human, not the AI tool. ISO/IEC 42001 expects roles and responsibilities for the AI management system to be assigned and communicated; NIST AI RMF Govern 2 expects accountability structures with empowered, responsible, trained teams. The specific role titles above are project mappings, not quotations from either framework — TODO(author): map to actual project RACI before adoption.

## Sources (accessed 2026-12-14)

- NIST, *AI Risk Management Framework (AI RMF 1.0)*, AI RMF Core (GOVERN/MAP/MEASURE/MANAGE): https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- ISO, *ISO/IEC 42001:2023 — AI management systems* (standard landing page): https://www.iso.org/standard/42001
- ISO, *ISO 26262-8:2018 — Road vehicles — Functional safety — Part 8: Supporting processes* (standard landing page): https://www.iso.org/standard/68390.html
- UNECE, *UN Regulation No. 155 — Cyber security and cyber security management system*: https://unece.org/sites/default/files/2023-02/R155e%20(2).pdf
- UNECE, *UN Regulation No. 156 — Software update and software update management system*: https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf
