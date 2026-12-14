---
id: copyright_ip_compliance_matrix
title: "Copyright and IP compliance matrix"
type: reference
summary: "This matrix links each class of asset used or produced in AI-assisted engineering to its principal copyright/IP risk, a practical control, and"
layer: process-tooling
tags: [ip/copyright, ip/licensing, ai/governance]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Copyright and IP compliance matrix

This matrix links each class of asset used or produced in AI-assisted engineering to its principal copyright/IP risk, a practical control, and the evidence that shows the control operating. It is consistent with the NIST AI RMF expectation that third-party software, data and related IP-infringement risks be addressed in governance and mapped for components, and with ISO/IEC 42001's organisation-level treatment of third-party and supplier AI components; neither framework, by itself, determines whether a specific use is lawful. Licence terms, contract terms and jurisdiction-specific exceptions must be checked per asset. This is a research summary, not legal advice.

| Asset | Risk | Control | Evidence |
|---|---|---|---|
| Standards text (ISO, AUTOSAR, UNECE regulations, etc.) | Reproducing protected text in deliverables, training data, or prompts beyond licence/citation allowances | Summarise in original language, cite document and clause; obtain licence where reproduction is needed; keep excerpts minimal and attributed | Licence/subscription record, citation list, excerpt review note |
| Tool documentation and help files | Copying proprietary documentation into internal guides or AI knowledge bases contrary to licence | Link or reference rather than copy; follow vendor redistribution terms; summarise procedures in own words | Tool licence terms on file, internal guide review record |
| Third-party diagrams, figures and photographs | Copyright/trademark infringement when reused in reports, training material or product UI | Do not reproduce without permission; redraw independently or use permissively licensed alternatives; attribute where licence requires | Permission record or licence ID, source attribution log |
| Research papers and books | Excessive copying; unclear text-and-data-mining rights; paywall terms | Cite and paraphrase; respect publisher terms for mining/copying; use library/author manuscripts where permitted | Bibliographic record, publisher terms check, paraphrase review |
| Datasets (training, test, calibration, simulation) | Licence incompatibility, personal-data exposure, unclear provenance, restriction on commercial/safety use | Verify dataset licence and intended-use scope before use; record provenance and transformations; segregate restricted datasets | Dataset register entry: source, licence, permitted uses, provenance, restrictions |
| LLM-generated code | Uncertain provenance; possible similarity to licensed code; licence premise of model provider may not apply to all outputs | Human review and authorship; scan for licence/copyright notices and similarity flags; record tool, model version and provider terms; replace flagged passages | Generation/tool log, code-review record, licence-scan report, provider terms version |
| LLM-generated text, requirements and documentation | Unattributed copying, hallucinated citations, disclosure duties for AI-generated content in some contexts | Verify every factual claim and citation; disclose AI assistance where policy or applicable transparency duty requires it | Reviewer verification record, AI-use disclosure note |
| Open-source components and libraries | Copyleft or notice obligations; incompatible licence combination in distributed product | Inventory components with licences; comply with notice/source obligations; legal review for copyleft in shipped code | Software bill of materials (SBOM), licence inventory, notice files in release package |
| Commercial third-party components, models and BSW stacks | Licence scope limits (redistribution, safety use, AI training, sublicensing to OEM/suppliers) | Confirm licence covers intended supply-chain and safety use; negotiate AI-training and disclosure terms in contract | Executed licence/contract, supplier declaration, licence scope note |
| Trademarks, logos and brand assets | Implied endorsement; misuse in AI-generated mock-ups or marketing material | Use only under brand licence; do not generate look-alike marks; nominative use only where accurate | Brand licence or usage approval, marketing review record |
| Confidential OEM/supplier/customer data fed to AI tools | Breach of confidentiality; loss of trade-secret protection; supplier contract violation | Use only approved tools/environments for confidential data; classify data before prompting; apply need-to-know and retention rules | Data-classification record, approved-tool register, access/retention log |
| Personal data in prompts, datasets and logs | Privacy-law exposure; exceeding lawful basis; retention in vendor systems | Minimise and pseudonymise personal data; use contracted processors with retention/deletion terms; assess before transfer | Data-protection assessment where required, processor terms, minimisation note; TODO(author): confirm applicable privacy regime per project |
| Prompts, embeddings and retrieval corpora built from internal documents | Corpora may embed third-party or restricted text and leak it into outputs | Build corpora only from cleared sources; tag source and licence per document; test outputs for leakage of restricted material | Corpus manifest with source/licence per item, leakage test results |
| AI model weights and fine-tuned models | Licence may restrict fine-tuning derivatives, commercial or safety use, or redistribution | Check base-model licence for derivative and deployment rights before fine-tuning or shipping | Model licence record, fine-tuning data provenance, derivative-rights note |
| Generated images, icons and UI assets | Similarity to protected works; unclear rights in AI output; trademark confusion | Prefer licensed stock or internally created assets; review output similarity; record tool/terms relied on | Asset register with tool, date, terms version and reviewer |

Notes: NIST AI RMF Govern 6.1 and Map 4.1 frame third-party IP infringement as a risk to be governed and mapped; they do not clear any specific asset. EU AI Act duties relevant here are narrow: Article 50 transparency can apply to certain AI-generated content made available to the public, but it is not a general copyright clearance mechanism — TODO(author): obtain jurisdiction-specific legal review before relying on this matrix for a release.

## Sources (accessed 2026-12-14)

- NIST, *AI Risk Management Framework (AI RMF 1.0)*, AI RMF Core (Govern 6, Map 4 — third-party and IP-infringement risk): https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- ISO, *ISO/IEC 42001:2023 — AI management systems* (standard landing page): https://www.iso.org/standard/42001
- European Union, *Regulation (EU) 2024/1689 (Artificial Intelligence Act)*, Official Journal text (Article 50 transparency duties noted as conditional only): https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401689
