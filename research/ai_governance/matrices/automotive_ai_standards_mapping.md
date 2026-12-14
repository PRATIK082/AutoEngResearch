---
id: automotive_ai_standards_mapping
title: "Automotive AI standards mapping"
type: reference
summary: "Mapping from AI use cases to the standards/regulations that a programme typically must address. \"Primary\" = directly governs the engineering or approval"
layer: safety
tags: [safety/iso26262, standards/iso8800, cybersecurity/iso21434]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Automotive AI standards mapping

Mapping from AI use cases to the standards/regulations that a programme
typically must address. "Primary" = directly governs the engineering or
approval activity; "supporting" = governance/method overlay. Paraphrased
research summary — not legal advice.

| AI use case | Primary standards / regulations | Supporting frameworks | Evidence focus for the mapping | Caveats |
|---|---|---|---|---|
| Perception (object/pedestrian/lane/scene detection, sensor fusion inputs) | ISO 26262 series (functional safety); ISO 21448:2022 (SOTIF — intended-functionality insufficiencies, unknown unsafe scenarios); ISO/PAS 8800:2024 (AI output insufficiencies, systematic errors) | ISO/IEC 23894 (AI risk); NIST AI RMF (Measure/Manage) | Hazard analysis incl. perception limits; scenario coverage for known/unknown unsafe conditions; dataset/model verification evidence; performance monitoring in operation | ISO/PAS 8800 is a PAS, not yet a full International Standard; SOTIF argument must cover ML-specific failure modes explicitly |
| Planning / decision-making (path/behaviour selection, prediction of other road users) | ISO 26262 series; ISO 21448:2022; ISO/PAS 8800:2024 | EU AI Act (where classified high-risk — verify); ISO/IEC 42001 (governance) | Behavioural safety argument at vehicle level; decision-logic verification; interaction effects between perception, prediction, and planning elements; human-oversight/takeover concept where applicable | Classification under horizontal AI law is system-specific; vehicle standards remain primary for safety engineering |
| Vehicle control (steering, braking, propulsion actuation from AI functions) | ISO 26262 series (safety-related E/E control path); ISO/PAS 8800:2024 where AI element influences control | ISO 21448:2022 (functional insufficiency at control level) | ASIL-oriented lifecycle for the control path incl. AI element interfaces; freedom-from-interference/segregation arguments; fallback/degraded-mode evidence | AI element inside a safety-related item inherits the item's safety lifecycle; do not treat the model as out-of-scope "software detail" |
| OTA / model updates (retraining, parameter/model replacement, feature activation) | ISO 24089:2023 (+Amd 1:2024) software update engineering; UNECE R156 (SUMS, type approval for software updates) | ISO/SAE 21434 (update-path security); ISO/PAS 8800 (change impact on AI safety argument) | Update validation and release process; software/model identification and configuration records; assessment of whether update changes type-relevant characteristics; rollback and in-field monitoring | R156 applies in accepting markets/regimes; per-update approval impact assessment is mandatory research step — outcome is update-specific |
| Cybersecurity (model/data supply chain, interfaces, connectivity, update channel) | ISO/SAE 21434:2021 (cybersecurity engineering); UNECE R155 (CSMS + vehicle cybersecurity for approval) | ISO/IEC 42001 (AIMS incl. security processes); NIST AI RMF (security/resilience characteristics) | Threat analysis covering data provenance, model artefacts, tooling, and interfaces; CSMS processes (monitoring, risk assessment, response) evidenced for approval where R155 is applied | R155 binds via market approval regimes; ISO/SAE 21434 is the engineering method commonly used to satisfy it — confirm with approval authority |
| Engineering tooling (training pipelines, simulation, labelling, code/data generation, test automation) | ISO 26262 series tool-confidence concepts (assess tool impact on safety-related outputs); ISO/SAE 21434 for tool/supply-chain security aspects | ISO/IEC 42001 (third-party/supplier and lifecycle processes); NIST AI RMF GenAI Profile where generative tooling is used | Tool impact/confidence evaluation proportionate to whether tool output enters safety/security evidence; provenance and review of AI-generated artefacts; supplier controls | Part-level tool requirements must be read in the licensed ISO 26262 text — `TODO(author)` for exact clause mapping per programme; generative-tool outputs need human review evidence |
| Data & training lifecycle (collection, labelling, curation, drift/field monitoring) | ISO/PAS 8800:2024 (AI elements, data-related systematic errors — as scoped there); ISO 21448:2022 (operational scenarios/feedback) | ISO/IEC 42001 (data quality processes); EU AI Act data-governance duties where applicable; India DPDP Act 2023 / GDPR-type duties for personal data (jurisdiction-specific) | Dataset governance and lineage; representativeness vs. operational design domain; drift and field-performance monitoring; personal-data compliance per market | Personal-data and AI-act duties are jurisdiction/system-specific legal analyses; the PAS scope excludes development of off-vehicle AI elements — cover them contractually and in the AIMS |

## Cross-cutting notes

- Every row above ultimately produces **traceable safety/security
  evidence** (analyses, scenario catalogues, test results, configuration
  records). The compliance matrix file turns these into auditable
  requirement → evidence pairs.
- Organisational frameworks (ISO/IEC 42001, NIST AI RMF, OECD principles)
  support governance but never substitute for ISO 26262/21448/21434
  engineering or UNECE approval duties.
- Cite ISO/PAS 8800:2024 exactly; the ISO 8800 International Standard
  series is under development with no evidenced publication date.

## Sources (accessed 2026-12-14)

- ISO, ISO 26262-1:2018: https://www.iso.org/standard/68383.html ; ISO 21448:2022: https://www.iso.org/standard/77490.html ; ISO/PAS 8800:2024: https://www.iso.org/standard/83303.html ; ISO/AWI 8800-1 (under development): https://www.iso.org/standard/94070.html
- ISO/SAE, ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html
- ISO, ISO 24089:2023: https://www.iso.org/standard/77796.html ; ISO 24089:2023/Amd 1:2024: https://www.iso.org/standard/87522.html
- UNECE, UN Regulation No. 155: https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf ; UN Regulation No. 156: https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf
- ISO, ISO/IEC 42001:2023: https://www.iso.org/standard/81230.html ; ISO/IEC 23894:2023: https://www.iso.org/standard/77304.html
- NIST, AI RMF 1.0: https://www.nist.gov/itl/ai-risk-management-framework and https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf ; Generative AI Profile (NIST AI 600-1): https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- EUR-Lex, Regulation (EU) 2024/1689 (EU AI Act): https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng
- India Code, Digital Personal Data Protection Act, 2023: https://indiacode.nic.in/handle/123456789/22037

> Not legal advice. Confirm applicability, exact editions, and approval
> expectations with the responsible authority for each market/programme.
