---
id: automotive_ai_regulatory_landscape
title: "Automotive AI regulatory landscape"
type: reference
summary: "Vehicle-domain standards and regulations most often mapped to automotive AI. Summaries are paraphrased; consult the official texts. Designations and statuses below were"
layer: safety
tags: [safety/iso26262, cybersecurity/unece-r155, standards/iso8800]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Automotive AI regulatory landscape

Vehicle-domain standards and regulations most often mapped to automotive
AI. Summaries are paraphrased; consult the official texts. Designations
and statuses below were verified at iso.org / unece.org on the access date
in Sources.

| Standard / Regulation | Issuing body | Domain | Status / key dates (evidenced) | Relevance to AI in vehicles | Caveat |
|---|---|---|---|---|---|
| ISO 26262 series (e.g. ISO 26262-1:2018) — Road vehicles: Functional safety | ISO/TC 22/SC 32 | Functional safety of E/E systems in series-production road vehicles (excl. mopeds) | Second edition published 2018 (part 1); later revisions under development per ISO catalogue | Lifecycle safety engineering for safety-related vehicle systems whose behaviour includes AI elements: hazard/risk analysis, ASIL-based processes, verification/validation, safety case evidence | Not AI-specific; AI insufficiencies must be mapped into its concepts or supplemented (see ISO/PAS 8800) |
| ISO 21448:2022 — Road vehicles: Safety of the intended functionality (SOTIF) | ISO/TC 22/SC 32 | Safety of intended functionality (functional insufficiencies, foreseeable misuse) | Edition 1 published 2022-06; supersedes ISO/PAS 21448:2019 (withdrawn) | Known/unknown unsafe scenarios from perception limits, including ML-based perception and decision functions; scenario-based verification argument | Complements ISO 26262; does not by itself define AI development process requirements |
| ISO/SAE 21434:2021 — Road vehicles: Cybersecurity engineering | ISO + SAE (joint) | Cybersecurity across E/E lifecycle: concept to decommissioning | Published 2021; ISO catalogue stage 90.92 (confirmed, under systematic review) at access date | Threat analysis and cybersecurity controls for AI pipelines: data/model supply chain, interfaces, update paths, monitoring/response | Cybersecurity standard, not a safety/AI standard; referenced in practice by UNECE R155 approvals |
| ISO 24089:2023 — Road vehicles: Software update engineering | ISO/TC 22/SC 32 | Software update engineering at organisational and project level | Edition 1 published 2023-02; Amendment 1 published 2024-07 | Process requirements for preparing, validating, releasing, and monitoring vehicle software updates — the channel through which model/parameter updates usually ship | Process standard; pairs with UNECE R156 where type approval applies (see mapping file) |
| UNECE Regulation No. 155 — Cyber security and cyber security management system | UNECE WP.29 (1958 Agreement) | Vehicle type approval: cybersecurity management system (CSMS) + vehicle-level risk mitigation | Entry into force as annex to 1958 Agreement: 22 Jan 2021 | OEM-level CSMS certificate and vehicle-type cybersecurity requirements; AI systems expand attack/provenance surface that CSMS processes must cover | Binding only via contracting-party approval regimes; national implementation dates differ by market |
| UNECE Regulation No. 156 — Software update and software update management system (SUMS) | UNECE WP.29 (1958 Agreement) | Vehicle type approval: software updates and SUMS | Entry into force as annex to 1958 Agreement: 22 Jan 2021 | SUMS approval, safe update execution, software identification (RXSWIN concept); directly governs OTA delivery of type-relevant software including AI model updates | Applies to vehicles permitting software updates; extent of re-approval for an update depends on its effect on type-approved characteristics |
| ISO/PAS 8800:2024 — Road vehicles: Safety and artificial intelligence | ISO/TC 22/SC 32 | AI safety for safety-related systems using AI in series-production road vehicles (excl. mopeds) | Published 2024 (ISO stage 60.60); exact month `TODO(author)` at iso.org | First ISO automotive-AI safety specification: addresses undesired safety-related behaviour at vehicle level from AI output insufficiencies, systematic errors, and random hardware errors, incl. interactions with external AI elements affecting vehicle safety | **PAS, not yet a full International Standard** — cite as "ISO/PAS 8800:2024", never "ISO 8800:2024". Development of off-vehicle AI elements is outside its scope |
| ISO 8800 series (ISO/AWI 8800-1, ISO/AWI 8800-2, etc.) — Road vehicles: AI safety | ISO/TC 22/SC 32 | Successor series to the PAS: definitions/concepts, general requirements, further parts | Under development at access date (AWI stage 20.00 for Parts 1–2); **no publication date evidenced — planned only** | Expected to convert PAS guidance into a full International Standard series; track for normative references in future programmes | Do not cite as published, do not assign dates. Accompanying work (e.g. application/metrics technical reports) is likewise under development |
| Regulation (EU) 2024/1689 (EU AI Act) — vehicle relevance | European Parliament / Council of the EU | Horizontal AI regulation (EU) | Entered into force 1 Aug 2024; phased application; amended by Regulation (EU) 2026/1744 — exact revised high-risk dates `TODO(author)` | May reach automotive AI where a system is a regulated product/safety component or otherwise high-risk; overlaps with, but does not replace, UNECE/ISO vehicle regimes | Classification is system-specific legal analysis; do not assume all vehicle AI is (or is not) high-risk under the AI Act |

## How the pieces fit (research synthesis)

- **Safety argument:** ISO 26262 (malfunctioning behaviour) + ISO 21448
  (insufficient functionality/scenarios) + ISO/PAS 8800 (AI-specific
  insufficiencies and systematic errors) form the safety-engineering stack.
- **Security argument:** ISO/SAE 21434 supplies the engineering method;
  UNECE R155 makes cybersecurity management a type-approval condition in
  applying markets.
- **Change argument:** ISO 24089 supplies update-engineering process;
  UNECE R156 makes a software-update management system a type-approval
  condition. AI model updates are software updates for this purpose —
  verify per-update whether type-relevant characteristics change.
- **Governance overlay:** ISO/IEC 42001 / NIST AI RMF sit above these
  vehicle standards at organisational level (see global matrix). They do
  not replace vehicle safety, security, or approval requirements.

## Sources (accessed 2026-12-14)

- ISO, ISO 26262-1:2018 catalogue page: https://www.iso.org/standard/68383.html
- ISO, ISO 21448:2022 catalogue page (Edition 1, 2022-06): https://www.iso.org/standard/77490.html
- ISO, ISO/SAE 21434:2021 catalogue page: https://www.iso.org/standard/70918.html
- ISO, ISO 24089:2023 catalogue page (2023-02): https://www.iso.org/standard/77796.html ; Amendment 1:2024 page: https://www.iso.org/standard/87522.html
- ISO, ISO/PAS 8800:2024 catalogue page (stage 60.60, Published): https://www.iso.org/standard/83303.html
- ISO, ISO/AWI 8800-1 page (Under development, stage 20.00): https://www.iso.org/standard/94070.html ; ISO/TC 22/SC 32 catalogue for series status: https://www.iso.org/standard/83303.html#stages
- UNECE, UN Regulation No. 155 text (entry into force 22 Jan 2021): https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf
- UNECE, UN Regulation No. 156 text (entry into force 22 Jan 2021): https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf
- UNECE press release, three landmark UN vehicle regulations in force 22 Jan 2021: https://unece.org/media/Transport/press/352397
- EUR-Lex, Regulation (EU) 2024/1689 and amending Regulation (EU) 2026/1744: https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng and https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng

> Not legal advice, and not a substitute for licensed standards texts.
> Verify current ISO stages before citing any designation in a programme
> document.
