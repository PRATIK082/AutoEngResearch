---
id: ai_safety_compliance_matrix
title: "AI safety and compliance matrix"
type: reference
summary: "Requirement → evidence mapping for automotive AI programmes. Requirements are paraphrased summaries of the listed frameworks; the binding source for any programme"
layer: safety
tags: [safety/iso26262, ai/validation, safety/sotif]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# AI safety and compliance matrix

Requirement → evidence mapping for automotive AI programmes. Requirements
are paraphrased summaries of the listed frameworks; the binding source
for any programme is the official/licensed text plus market approval
requirements. Not legal advice.

| Area | Requirement (summary) | Evidence artifact | Relevant framework(s) |
|---|---|---|---|
| Data governance | Govern training/operational data lawfully and representatively for the intended use; control quality, provenance, and changes across the lifecycle | Data-management plan; dataset lineage/provenance records; labelling and curation procedures; representativeness analysis vs. operational design domain; personal-data assessments where applicable | ISO/PAS 8800:2024 (AI data-related systematic errors, as scoped); ISO/IEC 42001:2023 (data-quality-related AIMS processes); EU AI Act data-governance duties where the system is in scope (verify classification); ISO 21448:2022 (scenario/data feedback) |
| Validation | Verify and validate AI functions against safety/security claims, including performance limits and scenario coverage beyond nominal cases | Verification & validation plan and results; scenario catalogue (known/unknown unsafe scenarios); performance-limit/monitoring specifications; independent assessment/checks proportionate to risk | ISO 26262 series (V&V lifecycle); ISO 21448:2022 (SOTIF argument and scenario-based validation); ISO/PAS 8800:2024 (AI verification within safety argument); NIST AI RMF — Measure |
| Explainability / traceability | Keep AI behaviour reconstructable: which model/data/configuration produced which vehicle behaviour, and why, to a degree proportionate to risk and audience | Configuration and model-version records linked to artefacts; decision/event logging where required by the safety concept; traceability matrix from requirements → data/model → tests → release; user/regulator information packs | ISO 26262 series (traceability, safety documentation); ISO/PAS 8800:2024; EU AI Act transparency/record duties where in scope; OECD AI Principles (transparency/explainability principle); UK principle: appropriate transparency and explainability |
| Human oversight | Assign accountable human roles for release, monitoring, and intervention proportionate to autonomy and risk; define override/fallback behaviour | RACI/accountability records; release-approval gates with sign-off; HMI/takeover and fallback concepts; monitoring-review minutes and escalation records | ISO/IEC 42001:2023 (leadership, roles, human-centric AIMS processes); ISO 21448:2022 (foreseeable misuse/driver interaction); EU AI Act human-oversight duties where in scope; NIST AI RMF — Govern/Manage |
| Cybersecurity | Identify threats to AI assets (data, models, pipelines, interfaces, update channel), treat risks, and monitor/respond across the lifecycle | Threat analysis and risk assessments; cybersecurity concept and controls evidence; CSMS documentation where approval requires it; monitoring, vulnerability-handling and incident-response records | ISO/SAE 21434:2021 (cybersecurity engineering); UNECE R155 (CSMS/vehicle approval); ISO/IEC 42001:2023 (security-related AIMS processes); NIST AI RMF (secure/resilient characteristics) |
| Update management | Engineer, validate, identify, release, and monitor software/model updates safely; assess approval impact before deployment | Software-update engineering records; update validation and release notes; software/model identification (incl. RXSWIN where R156 applies); SUMS documentation; rollback criteria and field-monitoring results | ISO 24089:2023 (+Amd 1:2024); UNECE R156 (SUMS/type approval); ISO/SAE 21434:2021 (update security); ISO/PAS 8800:2024 (safety-argument impact of changes) |
| Failure analysis | Analyse how AI insufficiencies, systematic errors, and hardware faults can produce undesired vehicle-level behaviour; define safe states/fallbacks and field feedback | Hazard/risk analysis incl. AI-specific failure modes; FMEA/FTA-type analyses where applied by the safety lifecycle; safety concept with degraded-mode/fallback design; field-monitoring and incident-analysis records feeding corrective action | ISO 26262 series (hazard analysis, safety concept, hardware/systematic fault handling); ISO 21448:2022 (unsafe-scenario analysis); ISO/PAS 8800:2024 (output insufficiencies, systematic and random hardware errors at vehicle level); EU AI Act risk-management/post-market duties where in scope |
| Risk management & governance | Operate a documented, continual risk-management and governance system for AI across organisational and programme levels | AI risk register; risk-treatment plans; management-system audits/reviews; supplier/third-party AI controls; continual-improvement records | ISO/IEC 23894:2023 (AI risk guidance); ISO/IEC 42001:2023 (AI management system); NIST AI RMF (Govern–Map–Measure–Manage); OECD AI Principles (accountability, robustness) |
| Documentation & lifecycle | Maintain lifecycle documentation sufficient for audit, approval, and post-market learning; retain records for the required periods | Technical documentation pack; traceability and change records; audit/assessment reports; post-market monitoring plans and reports where required | ISO 26262 series; ISO/SAE 21434:2021; UNECE R155/R156 (approval documentation); EU AI Act technical-documentation/record duties where in scope — retention periods `TODO(author)` per instrument/market |

## Usage notes

- Treat the Evidence column as the audit test: if an artifact cannot be
  produced, the requirement is not yet met, whichever framework is cited.
- Framework applicability is programme- and market-specific. In
  particular, EU AI Act rows apply only where a system/classification
  analysis places the system in scope; record that analysis as its own
  evidence artifact.
- ISO/PAS 8800:2024 claims must use the PAS designation until the ISO
  8800 International Standard series is published (under development at
  access date; no date evidenced).

## Sources (accessed 2026-12-14)

- ISO, ISO 26262-1:2018: https://www.iso.org/standard/68383.html ; ISO 21448:2022: https://www.iso.org/standard/77490.html ; ISO/PAS 8800:2024: https://www.iso.org/standard/83303.html
- ISO/SAE, ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html
- ISO, ISO 24089:2023: https://www.iso.org/standard/77796.html ; ISO 24089:2023/Amd 1:2024: https://www.iso.org/standard/87522.html
- UNECE, UN Regulation No. 155: https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf ; UN Regulation No. 156: https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf
- ISO, ISO/IEC 42001:2023: https://www.iso.org/standard/81230.html ; ISO/IEC 23894:2023: https://www.iso.org/standard/77304.html
- NIST, AI RMF 1.0 (NIST AI 100-1): https://www.nist.gov/itl/ai-risk-management-framework and https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf
- OECD, AI Principles (revised 3 May 2024): https://www.oecd.org/en/about/news/press-releases/2024/05/oecd-updates-ai-principles-to-stay-abreast-of-rapid-technological-developments.html
- GOV.UK, AI regulation white paper (five principles): https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper
- EUR-Lex, Regulation (EU) 2024/1689: https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng

> Not legal advice. Evidence expectations for approval/audit must be
> confirmed against the licensed standards and the responsible authority.
