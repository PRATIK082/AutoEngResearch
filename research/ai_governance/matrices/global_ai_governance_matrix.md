---
id: global_ai_governance_matrix
title: "Global AI governance matrix"
type: reference
summary: "Summary comparison of major AI governance instruments. Requirements are paraphrased; this is research material, not legal advice. Status and dates were checked"
layer: safety
tags: [ai/governance, regulation/eu-ai-act, ai/validation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Global AI governance matrix

Summary comparison of major AI governance instruments. Requirements are
paraphrased; this is research material, not legal advice. Status and dates
were checked against primary official sources on the access date below —
see `regulatory_research_methodology.md` for the recheck rule.

| Framework (identifier) | Jurisdiction | Type / legal force | Status (evidenced) | Key requirements (summary) | Automotive relevance |
|---|---|---|---|---|---|
| EU AI Act — Regulation (EU) 2024/1689 | EU | Binding regulation | Entered into force 1 Aug 2024; phased application. Amended by Regulation (EU) 2026/1744 (8 Jul 2026) — exact revised application dates `TODO(author)` from consolidated text | Risk-based regime: prohibited practices, high-risk requirements (risk management, data governance, documentation, human oversight, robustness), transparency, post-market monitoring; obligations on providers/deployers | Potentially in scope where vehicle AI is a safety component or falls in listed high-risk/machinery contexts; classification analysis required per system |
| Council of Europe Framework Convention on AI and Human Rights, Democracy and the Rule of Law (CETS No. 225) | Council of Europe / international (open to non-members) | Binding treaty for parties once in force for them | Opened for signature 5 Sep 2024; entry into force follows ratifications (five signatories incl. at least three Council of Europe member States) — current ratification count `TODO(author)` | Lifecycle risk/impact management proportionate to harm, transparency, remedies/contestability, safeguards for public-sector and private-sector uses | Baseline human-rights framing; indirect relevance via national implementation, not vehicle type approval |
| OECD Recommendation on Artificial Intelligence (OECD AI Principles) | OECD adherents (international) | Intergovernmental recommendation; non-binding by itself | Adopted 2019; revised by OECD Council at ministerial level 3 May 2024 | Values-based principles for trustworthy AI (inclusive growth, human-centred values, transparency, robustness, accountability) plus recommendations to governments; 2024 revision addresses generative AI, privacy, IP, safety, information integrity | Research/policy baseline for OEM governance; shapes national rules that may later bind automotive AI |
| UNESCO Recommendation on the Ethics of Artificial Intelligence | Global (UNESCO Member States) | Recommendation (normative framework, implemented nationally) | Adopted by UNESCO General Conference in November 2021 | Human-rights-centred AI ethics: proportionality, safety, privacy, transparency, human oversight, fairness, sustainability, multi-stakeholder governance | Context for public-sector AI and international programmes; low direct automotive effect evidenced |
| NIST AI Risk Management Framework 1.0 (NIST AI 100-1) | United States (voluntary worldwide use) | Voluntary framework/guidance | Released 26 Jan 2023 by NIST | Four core functions — Govern, Map, Measure, Manage — applied across the AI lifecycle; trustworthiness characteristics discussed (valid/reliable, safe, secure/resilient, accountable/transparent, explainable, privacy-enhanced, fair with harmful bias managed) | Engineering risk-management vocabulary for OEMs/suppliers; contract/customer expectations possible, not a vehicle regulation |
| NIST AI RMF Generative AI Profile (NIST AI 600-1) | United States | Voluntary profile of the AI RMF | Published 26 Jul 2024 | Profile applying AI RMF functions/categories to generative AI risks and suggested actions | Relevant to GenAI engineering tooling, copilots, synthetic data/content in automotive development (voluntary) |
| ISO/IEC 42001:2023 — AI management system | International | Voluntary management-system standard (certifiable) | Published Dec 2023 (ISO stage 60.60) | Requirements for establishing/implementing/maintaining/continually improving an AI management system: context, leadership/policy, risk and opportunity processes, lifecycle controls, suppliers/third parties, continual improvement (PDCA) | Organisational governance layer above vehicle standards; useful for OEM/supplier AI governance audits |
| ISO/IEC 23894:2023 — AI risk management guidance | International | Voluntary guidance within ISO/IEC 42001 family | Published 2023 | Guidance for organisations that develop/produce/deploy/use AI products, systems and services to identify, analyse, evaluate, treat, monitor and communicate AI risk, aligned with generic risk-management practice | Method support for AI risk registers and safety/security risk processes in automotive programmes |
| China — Interim Measures for the Management of Generative AI Services | China | Binding departmental regulation (jointly issued; CAC Order No. 15) | Published Jul 2023; effective 15 Aug 2023 | Duties for providers of generative AI services to the public in China: lawful/promoting content governance, training-data legality/quality, user agreement and data protection, labelling of generated content, security assessment and algorithm filing for services with public-opinion/social-mobilisation attributes, complaint channels, cooperation with regulators | Relevant where vehicles/services offered in China expose public generative AI features (assistants, content); in-vehicle safety AI scope needs separate legal analysis — `TODO(author)` |
| United Kingdom — pro-innovation AI regulation approach | United Kingdom | Policy white paper + regulator guidance (non-statutory principles) | White Paper presented to Parliament 29 Mar 2023; government response Feb 2024; regulators' principles guidance Feb 2024 | Five principles for existing regulators to apply within their remits: safety/security/robustness; appropriate transparency and explainability; fairness; accountability and governance; contestability and redress. No new AI statute created by the white paper itself | Sector regulators (incl. vehicle/transport authorities) apply principles under existing law; automotive duties arise from sector rules, not the white paper alone |
| Japan — AI Guidelines for Business (Ver. 1.0) | Japan | Voluntary government guidelines (METI/MIC) | Ver. 1.0 compiled 19 Apr 2024 — later versions exist; current version `TODO(author)` | Unified guiding principles for AI business actors across development/provision/use, with risk examples and countermeasures (appendices) | Governance expectations for Japanese OEMs/suppliers and market conduct; voluntary unless adopted contractually/regulatorily |
| India — no dedicated comprehensive AI Act evidenced; Digital Personal Data Protection Act, 2023 (Act 22 of 2023) | India | DPDP Act is binding data-protection law; AI-specific statute not evidenced in official sources consulted | DPDP Act enactment date 11 Aug 2023 (India Code); commencement provisions by notification — current commencement/rule status `TODO(author)` | DPDP Act governs personal-data processing (consent, rights, breach duties) relevant to AI training/inference data; AI governance otherwise via sector/IT law and policy — do not state an "India AI Act" exists without a primary source | Data-protection duties affect connected-vehicle and AI data processing in India; safety-AI duties would sit in motor-vehicle/industry rules — `TODO(author)` |

## Reading notes

- "Binding" above describes the instrument's own legal character. A
  voluntary standard (ISO/IEC 42001, ISO/IEC 23894) becomes mandatory for a
  given programme only if law, regulation, type-approval practice, or
  contract references it.
- EU application dates: record the original Article 113 phasing from
  Regulation (EU) 2024/1689 (entry into force 1 Aug 2024) **and** the 2026
  amending Regulation (EU) 2026/1744. Do not publish revised high-risk
  dates until checked in the consolidated official text —
  `TODO(author)`.
- China row covers generative AI services to the public; it is not a
  general vehicle-AI approval regime. Automotive applicability must be
  analysed separately.

## Sources (accessed 2026-12-14)

- EUR-Lex, Regulation (EU) 2024/1689 of 13 June 2024 (published OJ 12 Jul 2024; entry into force 1 Aug 2024): https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng and https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401689
- EUR-Lex, Regulation (EU) 2026/1744 of 8 July 2026 amending Regulation (EU) 2024/1689 (Digital Omnibus on AI): https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng
- Council of Europe, Framework Convention on AI (CETS No. 225; opened for signature Vilnius, 5 Sep 2024): https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence and treaty chart https://www.coe.int/en/web/conventions/full-list?module=signatures-by-treaty&treatynum=225
- OECD, press release "OECD updates AI Principles…" (3 May 2024): https://www.oecd.org/en/about/news/press-releases/2024/05/oecd-updates-ai-principles-to-stay-abreast-of-rapid-technological-developments.html ; AI topic page: https://www.oecd.org/en/topics/artificial-intelligence.html
- UNESCO, Recommendation on the Ethics of Artificial Intelligence (adopted Nov 2021): https://www.unesco.org/en/artificial-intelligence/recommendation-ethics and https://unesdoc.unesco.org/ark:/48223/pf0000380455
- NIST, AI Risk Management Framework (AI RMF 1.0 released 26 Jan 2023): https://www.nist.gov/itl/ai-risk-management-framework ; full text https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf ; GenAI Profile (NIST AI 600-1, 26 Jul 2024): https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- ISO, ISO/IEC 42001:2023 catalogue page (published 2023-12): https://www.iso.org/standard/81230.html
- ISO, ISO/IEC 23894:2023 catalogue page: https://www.iso.org/standard/77304.html
- Cyberspace Administration of China (CAC), Interim Measures for the Management of Generative AI Services (effective 15 Aug 2023): https://www.cac.gov.cn/2023-07/13/c_1690898327029107.htm
- GOV.UK, "A pro-innovation approach to AI regulation" white paper (29 Mar 2023): https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper ; regulators' strategic approaches: https://www.gov.uk/government/publications/regulators-strategic-approaches-to-ai/regulators-strategic-approaches-to-ai
- METI (Japan), "AI Guidelines for Business Ver 1.0 Compiled" (19 Apr 2024): https://www.meti.go.jp/english/press/2024/0419_002.html
- India Code, Digital Personal Data Protection Act, 2023 (Act 22 of 2023; enactment date 2023-08-11): https://indiacode.nic.in/handle/123456789/22037 and PDF https://indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf ; MeitY act/policy index: https://meity.gov.in/documents/act-and-policies

> Not legal advice. Classification of any specific vehicle AI system under
> these instruments requires project-specific legal analysis of the
> official texts.
