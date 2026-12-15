---
id: ai_agent_governance_framework
title: "AI agent governance framework"
type: reference
summary: "This matrix governs individual AI-agent capabilities by risk, control and the human gate that must be passed before output is relied on."
layer: build-toolchain
tags: [ai/agentic, ai/governance, ai/automation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# AI agent governance framework

This matrix governs individual AI-agent capabilities by risk, control and the human gate that must be passed before output is relied on. It applies the NIST AI RMF pattern — Govern accountability, Map context and knowledge limits, Measure through test/evaluation/verification/validation, Manage prioritised risks including third-party tools — together with ISO/IEC 42001 expectations for lifecycle controls, transparency and third-party management, and ISO 26262's principle that confidence in a software tool depends on the impact of its errors and the measures that verify its output. The EU AI Act's human-oversight idea (effective oversight by competent persons who can understand limits, refuse output, intervene and override) is used here as a design principle for high-risk *uses*; it is not asserted to apply to every engineering agent. This is a research summary, not legal advice.

| Agent capability | Risk | Control | Human gate |
|---|---|---|---|
| Code generation | Defects, insecure patterns, licence/IP contamination, style and guideline violations | Restricted approved tools for sensitive code; static analysis, linting and tests on every generated change; licence/similarity scan; human authorship and review | Named engineer reviews diff; safety reviewer for ASIL code; no auto-merge to controlled branches |
| Code review and refactoring assistance | Plausible but wrong suggestions; silent behaviour change; over-trust in automated review | Suggestions advisory only; regression tests required; refactoring diffs reviewed like human changes | Author and reviewer approve; behaviour-changing refactors need test-evidence review |
| AUTOSAR / configuration / ARXML generation | Invalid or inconsistent configuration; mismatch with ECU hardware allocation; generator-version drift | Schema and consistency validation; integration-build check; pin generator tool/version; diff against baseline | Configuration owner approves baseline change; integrator validates on target configuration |
| Test generation | Coverage gaps, tautological oracles, tests that encode the implementation's mistakes | Independent oracle from requirements; coverage and mutation-style effectiveness checks where applicable; human test-design review | Test engineer accepts cases into the verification suite; QA audits coverage rationale |
| Requirements and documentation drafting | Ambiguity, hallucinated constraints/citations, loss of stakeholder intent | Source-anchored drafting with citations to elicited needs; ambiguity and consistency checks; stakeholder confirmation | Requirements owner and stakeholders approve; safety requirements need safety review |
| V&V assistance (analysis, log triage, result summarisation) | Misclassified failures; cherry-picked summaries hiding anomalies; incorrect traceability claims | Raw evidence retained and linked; independent re-check of classifications; reproducible analysis scripts/versions | V&V lead signs off conclusions; disputed results re-evaluated by a second engineer |
| Decision support (trade-off, prioritisation, risk ranking) | Automation bias; unexplained scores driving safety or release decisions; hidden assumptions | Show assumptions, uncertainty and alternatives; record rationale independent of the recommendation; prohibit sole reliance for safety decisions | Named decision owner decides and records reasons; safety/release decisions need recorded human approval |
| Cybersecurity analysis assistance (threat modelling, vulnerability triage) | Missed threats; false assurance; sensitive data exposure to external tools | Threat lists checked against R155-style risk process; findings verified by security engineer; approved environments only for sensitive data | Security engineer validates threats/mitigations; OEM CSMS responsibilities remain with manufacturer |
| Simulation / scenario generation for ADAS-AD testing | Scenario distribution mismatch; reward hacking of the generator; uncovered edge cases | Scenario catalogue review against ODD/hazard analysis; coverage metrics per scenario class; seeds and versions recorded | Scenario owner approves catalogue changes; safety reviewer checks coverage vs hazards |
| Dataset curation and labelling assistance | Label noise, leakage between train/test sets, licence/personal-data contamination | Dataset provenance and licence checks; sampling QA of labels; leakage audit | Data owner accepts dataset version; quality sampling sign-off recorded |
| Maintenance and legacy-code explanation | Wrong explanation of undocumented behaviour leading to unsafe change | Explanations treated as hypotheses; confirm against code/tests/history before change | Change author verifies explanation in code; reviewer confirms before modification |
| Autonomous multi-agent operation (chains that plan, code, test and iterate without step-wise human review) | Compounding errors across agents; reviewer exhaustion; loss of accountability; uncontrolled tool/data access | Bounded autonomy envelope: allowed tools, repos and data; mandatory human gates at baseline, safety and release points; full session logging; kill/pause switch; no autonomous merge to safety branches | Human approves each baseline-promoting step; multi-agent run reviewed as a whole by accountable engineer before any output is baselined |

Notes: Map 2.2 of the NIST AI RMF — documenting knowledge limits and how humans oversee output — and Measure's requirement for documented TEVV underpin every row; ISO 26262 tool-confidence thinking (impact of tool error × detection measures) is the local analogue for deciding gate strength. TODO(author): set numeric autonomy limits (e.g. files touched, test-failure tolerance) per project risk assessment rather than adopting generic thresholds.

## Sources (accessed 2026-12-14)

- NIST, *AI Risk Management Framework (AI RMF 1.0)*, AI RMF Core: https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- ISO, *ISO/IEC 42001:2023 — AI management systems* (standard landing page): https://www.iso.org/standard/42001
- ISO, *ISO 26262-8:2018 — Supporting processes* (standard landing page): https://www.iso.org/standard/68390.html
- European Union, *Regulation (EU) 2024/1689 (Artificial Intelligence Act)*, Official Journal text (Article 14 human oversight, applied conditionally/by analogy only): https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401689
- UNECE, *UN Regulation No. 155 — Cyber security and cyber security management system*: https://unece.org/sites/default/files/2023-02/R155e%20(2).pdf
