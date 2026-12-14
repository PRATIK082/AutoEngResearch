---
id: copyright_ip_compliance
title: "Copyright and intellectual property for automotive software engineering research"
type: concept
summary: "- Copyright, software licensing, open-source compliance, and dataset licensing for automotive software research. - AI-generated content, LLM-generated code, provenance, and training-data risk."
layer: process-tooling
tags: [ip/copyright, ip/licensing, ai/governance]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Copyright and intellectual property for automotive software engineering research

> **Disclaimer — research summary, not legal advice.** This document summarises official-source material for research governance. It does not interpret any specific licence, contract, dataset, standard, or jurisdiction. Items flagged “professional legal interpretation required” or “unresolved” must be reviewed by a qualified lawyer before reliance.

## Scope

- Copyright, software licensing, open-source compliance, and dataset licensing for automotive software research.
- AI-generated content, LLM-generated code, provenance, and training-data risk.
- Proprietary automotive standards, commercial tool documentation, third-party figures, trademarks, patents, and trade secrets.
- This document covers research handling and publication. It is not a freedom-to-operate opinion.

## STRICT POLICY — research references are citations, never permission to reproduce

- A bibliographic reference, hyperlink, quotation context, classroom/research purpose, or attribution credit is **never** permission to reproduce protected material.
- Do not copy, upload, redistribute, or adapt standards text, tables, figures, tool documentation, screenshots, or paper figures unless the rights holder’s licence or written permission expressly allows that exact use.
- Summarise in original language, cite official sources, and record access dates for every legal or standards claim.
- Prefer paraphrase of technical ideas and independently created diagrams over copied wording, extracted tables, traced drawings, or screenshots.
- If the licence, ownership chain, or permitted use is unclear, stop and escalate. “Unresolved” must never be treated as “permitted”.
- Do not place confidential engineering data, proprietary standards, or licensed tool material into public repositories, shared drives, or external AI tools unless classification, contract, and licence checks allow it.
- Keep a source register: title, publisher/rights holder, identifier or DOI/URL, version/edition, access date, licence/permission basis, and reviewer decision.

## 1. Copyright ownership basics

- Copyright protects original works of authorship fixed in a tangible form; computer programs are a recognised category of protected work in the U.S. overview and in EU and WIPO materials cited below ([What is Copyright?](https://www.copyright.gov/what-is-copyright/), [Copyright Protection of Computer Software](https://www.wipo.int/en/web/copyright/activities/software), [Directive 2009/24/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32009L0024)).
- Copyright protects expression, not ideas, procedures, methods, systems, processes, concepts, principles, or discoveries as such ([What is Copyright?](https://www.copyright.gov/what-is-copyright/), [Copyright Protection of Computer Software](https://www.wipo.int/en/web/copyright/activities/software)).
- In the EU, Directive 2009/24/EC requires Member States to protect computer programs by copyright as literary works within the meaning of the Berne Convention ([Directive 2009/24/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32009L0024)).
- The creator is generally the first owner once an original work is fixed, but ownership can also arise through “work made for hire”, assignments, contracts, wills, and other transfers; employee scope-of-employment status is fact-specific ([What is Copyright?](https://www.copyright.gov/what-is-copyright/)).
- Contractor, university, sponsored-research, and supplier-contributed work create ownership risk: do not assume the person who pressed “save”, the funder, or the repository owner holds publication rights — **professional legal interpretation required** before external release.
- U.S. copyright owners hold exclusive rights including reproduction, preparation of derivative works, distribution, and, for applicable work types, public performance or display; other jurisdictions structure rights differently ([What is Copyright?](https://www.copyright.gov/what-is-copyright/)).
- Duration is jurisdiction- and work-specific. As a U.S. example only, the Copyright Office states life-plus-70 years for works created on or after 1 January 1978 and 95 years from publication or 120 years from creation (whichever is shorter) for works made for hire ([What is Copyright?](https://www.copyright.gov/what-is-copyright/)).
- Do not infer public-domain status from age, missing © notices, free download, or “research use”. Verify term, territory, and rights status for the specific asset.
- Exceptions and limitations exist — for example, U.S. fair use and EU text-and-data-mining provisions — but their conditions are fact- and jurisdiction-specific; do not rely on an exception without documented legal review ([What is Copyright?](https://www.copyright.gov/what-is-copyright/), [Directive (EU) 2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng)).

## 2. Software licensing and open-source compliance

- A software licence is permission to use copyrighted code on stated conditions; “free of charge”, “downloadable”, and “public repository” do not mean unconditional or ownerless.
- Open-source licences, in the OSI summary, comply with the Open Source Definition and allow software to be freely used, modified, and shared, subject to the licence review and approval process ([OSI Approved Licenses](https://opensource.org/licenses)).
- Licences differ on notice retention, source disclosure, redistribution, modification, patent terms, attribution, and termination. Read the controlling licence text and version for each component; do not summarise obligations from a licence nickname.
- Use SPDX identifiers for machine-readable licence communication: the SPDX License List provides a standardized short identifier, full name, licence text, and canonical permanent URL for each licence and exception ([SPDX License List](https://spdx.org/licenses/)).
- The SPDX specification is an international open standard identified as ISO/IEC 5962:2021 ([Specifications](https://spdx.org/specifications/)).
- Minimum research workflow: inventory every code, binary, model, dataset, font, and documentation component; record SPDX ID/expression and licence version; preserve notices; check compatibility before combining or redistributing; record the decision-maker and date.
- Licence scanners and SBOM generators are identification aids, not legal clearance. A scanner match, “no licence found” result, or clean scan does not prove ownership, compatibility, or permission to publish.
- Unknown, custom, copyleft-sensitive, or “no licence stated” components require escalation before publication, integration into a safety-related artefact, or commercial transfer — **professional legal interpretation required**.
- Keep third-party notices with the artefact. Removing headers, copyright lines, or licence files to “clean up” a repository can destroy compliance evidence.

## 3. Dataset licensing and databases

- A dataset can carry several rights layers at once: rights in individual items (code, text, images, logs), rights in the selection or arrangement of a database, contractual terms, and — in the EU — a sui generis database right protecting substantial investment in obtaining, verification, or presentation of contents ([Directive 96/9/EC](https://eur-lex.europa.eu/eli/dir/1996/9/oj/eng)).
- Directive 96/9/EC distinguishes copyright protection for a database by its structure from protection of its contents against unauthorised extraction or re-utilisation ([Directive 96/9/EC](https://eur-lex.europa.eu/eli/dir/1996/9/oj/eng)).
- Access is not reuse permission. A download, API key, benchmark leaderboard entry, or view-only page does not by itself grant rights to redistribute, retrain models, publish extracts, or use the data commercially.
- Record provenance for every dataset: source and publisher, version or snapshot date, access date, licence identifier or terms URL, upstream restrictions, permitted uses, attribution text, and whether derived datasets or models may be released.
- Check upstream rights, not only the immediate host page. A dataset may aggregate code, maps, images, vehicle signals, or text whose original licences are narrower than the host’s summary.
- Automotive data needs separate classification before research use: calibration and source-linked logs may be confidential, vehicle or driver data may be personal, and supplier data may be contract-bound. Copyright clearance does not clear those regimes — **professional legal interpretation required**.
- Synthetic data is not automatically rights-free: generation inputs, templates, seeded assets, and copied structure can carry upstream restrictions. Document generation assumptions and inputs at the same standard as real data.

## 4. AI-generated content and LLM-generated code

### 4.1 What official U.S. guidance says — and its limits

- The U.S. Copyright Office states that generative-AI outputs can be protected only where a human author determined sufficient expressive elements, including perceptible human-authored material or human creative arrangement/modification, but not the mere provision of prompts ([NewsNet Issue 1060](https://www.copyright.gov/newsnet/2025/1060.html)).
- The Copyright Office also states that using AI to assist creation, or including AI-generated material in a larger human-generated work, does not by itself bar copyrightability ([NewsNet Issue 1060](https://www.copyright.gov/newsnet/2025/1060.html)).
- This is U.S. registration and copyrightability guidance, not a worldwide ownership rule. Ownership, authorship, employee/contractor status, and protectability in the EU, UK, Japan, China, and other jurisdictions require jurisdiction-specific review — **unresolved for this document**.
- The Copyright Office initiative page lists Part 1 (digital replicas, 31 July 2024), Part 2 (copyrightability, 29 January 2025), and a pre-publication Part 3 on generative-AI training (9 May 2025), noting a final Part 3 was still to be published on that page ([Copyright and Artificial Intelligence](https://www.copyright.gov/ai/)).
- Training-law questions are therefore **unresolved** here: do not present the pre-publication training analysis, fair-use arguments, or licensing models as settled law for a specific corpus, model, or output.

### 4.2 EU transparency duties that affect evidence gathering

- Regulation (EU) 2024/1689 (AI Act), Article 53, requires providers of general-purpose AI models to put in place a policy to comply with Union copyright law and to make publicly available a sufficiently detailed summary of content used for training, while protecting trade secrets and confidential information ([Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng)).
- Article 53 duties fall on general-purpose AI model providers. Whether a downstream automotive researcher, integrator, or deployer has related documentation duties in a given case is a separate, fact-specific question — **unresolved / professional legal interpretation required**.
- EU Directive 2019/790 provides text-and-data-mining exceptions in defined cases; conditions, lawful-access requirements, rights-holder reservations, and national transpositions vary, so a research corpus must not be built or redistributed on an assumed exception ([Directive (EU) 2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng)).

### 4.3 Research risks and controls for LLM-generated code

- **Training-data contamination:** an LLM output may reproduce expressive fragments from training material. Similarity is evidence to investigate, not proof of copying; absence of a similarity hit is not proof of a clean provenance.
- **Licence incompatibility:** if an output fragment carries a third-party licence, unknown provenance makes it impossible to confirm notice, source-disclosure, or redistribution duties from the prompt alone.
- **Provenance opacity:** model, version, system prompt, retrieval sources, and training corpus are often undisclosed. Provider summaries under the EU AI Act help evidence gathering but do not certify a specific output.
- **Confidentiality leakage:** prompts, pasted code, retrieved documents, and logs can expose trade secrets or licensed standards to a provider or into retained transcripts. Apply the classification in Section 9 before any external AI tool is used.
- **Unresolved liability allocation:** as between model provider, tool vendor, deploying organisation, and individual user, responsibility for training inputs and for infringing outputs is unsettled and contract-dependent — do not allocate it by assumption.
- Controls: use approved tools under contract; log tool, model/version if available, date, input class (public / internal / licensed / confidential — without storing confidential prompt text in the research repo), reviewer, scan result, and human edits.
- Require human review and substantive human authoring for publishable code and text; record who determined the expressive elements (structure, selection, modification) rather than claiming authorship from prompts alone.
- Scan generated code for licence-text and code-similarity matches, replace suspect fragments with independently written code, and retain the review note. Scanner clearance is not a legal opinion.
- Never submit proprietary standards text, licensed tool documentation, or confidential engineering content as retrieval context or fine-tuning material without written permission covering that processing.

## 5. Proprietary automotive standards and commercial tool documentation

- ISO states that any use, including reproduction, of its copyrighted material requires written permission, with requests addressed to copyright@iso.org ([Copyright](https://www.iso.org/copyright.html)).
- AUTOSAR specification materials state that the material is protected by copyright and other intellectual property rights and that commercial exploitation requires a licence to those rights ([AUTOSAR Terms of Use](https://autosar.org/fileadmin/user_upload/Documents/AUTOSAR_Terms_Of_Use.pdf)).
- Lawful access for reading, implementation, or conformance assessment is not a licence to republish normative text, tables, state machines, interface definitions, or diagrams in a repository, paper, training set, or AI prompt corpus.
- This applies to ISO/IEC and SAE standards, AUTOSAR specifications, OEM/supplier specifications, and commercial tool documentation (compilers, code generators, test and HIL tools, diagnostic tools), each under its own purchase, membership, or EULA terms.
- Before sharing a standards document: confirm who may access it, whether copies may be stored in shared systems, whether excerpts may be quoted, and whether derived training corpora or AI retrieval indexes are permitted. If silent, assume no.
- Research writing about a standard must be paraphrase plus citation: identify the document by title, identifier, and edition; state the requirement your work addresses in your own words; and create original diagrams from your own analysis.
- Do not upload standards PDFs to public or consortium repositories, attach them to issues, or paste long excerpts into tickets, prompts, or generated documentation.
- A short quotation for scholarly criticism may be lawful in some jurisdictions, but the threshold and conditions vary — **professional legal interpretation required** before any verbatim excerpt beyond a document identifier is used.

## 6. Third-party diagrams, illustrations, and research papers

- Diagrams, screenshots, photographs, video frames, and illustrations are protected expression even when the underlying facts are not. Redrawing from memory of the idea is different from tracing or closely copying layout, artwork, and annotation.
- Before reusing a figure: identify the rights holder and the exact licence for that figure (paper-level licences often differ from figure-level permissions), confirm attribution and modification terms, and archive the permission basis with the asset.
- Attribution is a scholarly credit and often a licence condition; it is **not** a substitute for permission where permission is required.
- Research papers: check whether the version used is the author manuscript, publisher version of record, or openly licensed version, and whether figures may be reused. Link and cite rather than embed figures where reuse terms are unclear.
- Screenshots of tools or vehicle HMIs can contain vendor trademarks, licensed UI assets, personal data, and confidential values. Crop or recreate only after rights and confidentiality checks.
- Student theses, conference slides, supplier decks, and images found by search are third-party works by default. “Found online” is not a licence.

## 7. Trademarks and branding, including AUTOSAR marks

- A trademark is a sign capable of distinguishing the goods or services of one enterprise from those of another, and registration generally confers an exclusive right of use on the owner ([Trademarks](https://www.wipo.int/en/web/trademarks)).
- AUTOSAR materials state that the word AUTOSAR and the AUTOSAR logo are registered trademarks ([AUTOSAR Terms of Use](https://autosar.org/fileadmin/user_upload/Documents/AUTOSAR_Terms_Of_Use.pdf)).
- Project control: refer to standards descriptively where necessary to identify the subject matter (for example, in a citation), but do not use AUTOSAR, ISO, SAE, or vendor logos in project branding, benchmarks, marketing, or product claims.
- Do not state or imply endorsement, certification, conformance, or compliance (“AUTOSAR-compliant”, “ISO-certified”) unless the relevant programme rules and authorisation have been verified — TODO(author): confirm current AUTOSAR branding/conformance-claim rules and the equivalent ISO/SAE rules before any such claim.
- Trademark risk is separate from copyright risk: a lawfully paraphrased summary can still misuse a logo or create a false endorsement claim.

## 8. Patents

- A patent is an exclusive, territorial right granted for a disclosed invention; the owner can generally exclude others from commercially making, using, distributing, importing, or selling the invention without consent ([Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents)).
- Patent protection is generally granted for 20 years from filing, and key conditions commonly include novelty, inventive step, industrial applicability, patentable subject matter, and sufficiently clear disclosure ([Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents)).
- Software patentability is not harmonised: WIPO notes that laws and practices differ, technical-character requirements apply in some systems, and copyright may be an alternative for program expression ([Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents), [Copyright Protection of Computer Software](https://www.wipo.int/en/web/copyright/activities/software)).
- Copyright clearance is not freedom-to-operate. Implementing a feature described in an open-source project, standard, or paper can still practise a third-party patent claim — a search and opinion are required before commercial deployment.
- Publication timing matters: WIPO advises filing before public disclosure because prior disclosure can defeat novelty, while grace periods and prior-art definitions vary by country ([Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents)).
- If disclosure to an investor, partner, or reviewer before filing is unavoidable, WIPO advises a confidentiality or non-disclosure agreement ([Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents)).
- Reading patent documents is a legitimate research source, but the disclosure in a patent is not permission to practise the claimed invention commercially.

## 9. Trade secrets and confidential engineering data

- WIPO summarises trade-secret protection as covering information that is secret, commercially valuable because it is secret, and protected by reasonable steps to keep it secret, including confidentiality agreements ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs)).
- WIPO lists software algorithms, source code, experimental/research data, manufacturing processes, and combinations of elements as examples of information that may be trade-secret protected ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs)).
- There is no registration formality for trade secrets, protection can last indefinitely while secret, and it ends when the information becomes public or is lawfully acquired and disclosed ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs)).
- Trade-secret protection does not stop independent development or lawful reverse engineering from reaching the same information, but contract terms, confidentiality duties, and other laws may still restrict automotive reverse engineering — **professional legal interpretation required** for the specific case ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs)).
- Automotive assets to classify before research use include source code, calibration data, ECU inventories, unreleased architectures, fault and vehicle logs, supplier deliverables, test vectors, and pre-release validation results. Classification decides handling; it does not by itself prove legal qualification as a trade secret.
- Reasonable-steps controls: need-to-know access, marking, access-controlled storage, confidentiality agreements with employees, contractors, suppliers, and reviewers, and training on handling ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs)).
- Publication, public repositories, conferences, and external AI tools can each destroy secrecy. Obtain written clearance from the data owner before any external disclosure, and keep confidential material out of research notes, prompts, tickets, and generated artefacts.
- Employee and contractor duties can survive departure and are contract- and jurisdiction-specific; invention-ownership terms should be settled in writing before collaborative research begins ([Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs), [Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents)).

## 10. Practical controls

| Asset type | Main IP risk | Control |
|---|---|---|
| Own code and documents | Unclear employee/contractor/funder ownership | Written ownership and licence terms before release; record authors and contributions |
| Third-party open-source code | Licence breach, incompatible combination, missing notices | SPDX inventory, preserve notices, compatibility review, escalate unknowns |
| Datasets and benchmarks | Layered copyright/database/contract rights; unlawful redistribution | Provenance record, licence per layer, no assumed reuse or training right |
| AI-generated code or text | Contaminated fragments, weak human-authorship record, secret leakage | Approved tools, input classification, human authoring record, similarity and licence scans |
| ISO/IEC/SAE standards | Unlicensed reproduction or corpus building | Paraphrase and cite by identifier/edition; written permission for any reproduction |
| AUTOSAR specifications and diagrams | Copyright/IP licence limits; trademark misuse | Licence check, original diagrams, no logo or compliance claims without authorisation |
| Commercial tool documentation and screenshots | EULA breach, embedded vendor IP and marks | Check EULA, recreate explanations, avoid screenshots unless permitted |
| Research papers and figures | Publisher/author rights differ per version and figure | Cite and link; verify figure-level licence before embedding |
| Third-party photos, diagrams, video | Copyright plus personal/confidential content | Identify rights holder and licence; create original alternatives by default |
| Standards-body and vendor marks | False endorsement or certification claim | Descriptive citation only; no logos or compliance wording without verified rules |
| Patent documents and new inventions | Practising claims; loss of novelty by early publication | Patent search before deployment; internal invention disclosure before publication |
| Confidential engineering and vehicle data | Loss of secrecy, contract and privacy breach | Classification, need-to-know access, NDAs, owner clearance before disclosure |

## 11. Unresolved items and TODO(author)

- TODO(author): confirm the final status of U.S. Copyright Office Part 3 on generative-AI training after the May 2025 pre-publication version, and any litigation affecting training or output liability ([Copyright and Artificial Intelligence](https://www.copyright.gov/ai/)).
- TODO(author): if EU text-and-data-mining is to be relied on, verify the specific Member State transposition, lawful-access basis, and any rights-holder reservation for the intended corpus ([Directive (EU) 2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng)).
- TODO(author): verify current AUTOSAR branding and conformance-claim rules, and ISO/SAE mark-use rules, before any logo use or “compliant/certified” wording ([AUTOSAR Terms of Use](https://autosar.org/fileadmin/user_upload/Documents/AUTOSAR_Terms_Of_Use.pdf), [Copyright](https://www.iso.org/copyright.html)).
- TODO(author): record project-specific dataset licences, OEM/supplier data terms, and vehicle-data rights for each automotive dataset actually used; none are cleared by this document.
- TODO(author): confirm whether any target publication venue or funder imposes AI-use disclosure beyond U.S. copyright-registration guidance described in Section 4.
- TODO(author): obtain professional legal interpretation before relying on fair use, fair dealing, a text-and-data-mining exception, or a short-quotation practice in any specific publication.

## Sources (accessed 2026-12-14)

- [What is Copyright?](https://www.copyright.gov/what-is-copyright/) — U.S. Copyright Office.
- [Copyright and Artificial Intelligence](https://www.copyright.gov/ai/) — U.S. Copyright Office initiative page (Parts 1–3 status).
- [NewsNet Issue 1060](https://www.copyright.gov/newsnet/2025/1060.html) — U.S. Copyright Office, Part 2 copyrightability summary, 29 January 2025.
- [Copyright Protection of Computer Software](https://www.wipo.int/en/web/copyright/activities/software) — WIPO.
- [Directive 2009/24/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32009L0024) — EUR-Lex.
- [Directive (EU) 2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng) — EUR-Lex.
- [Directive 96/9/EC](https://eur-lex.europa.eu/eli/dir/1996/9/oj/eng) — EUR-Lex.
- [Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) — EUR-Lex, Article 53.
- [OSI Approved Licenses](https://opensource.org/licenses) — Open Source Initiative.
- [SPDX License List](https://spdx.org/licenses/) — SPDX.
- [Specifications](https://spdx.org/specifications/) — SPDX (ISO/IEC 5962:2021).
- [Copyright](https://www.iso.org/copyright.html) — ISO.
- [AUTOSAR Terms of Use](https://autosar.org/fileadmin/user_upload/Documents/AUTOSAR_Terms_Of_Use.pdf) — AUTOSAR.
- [Frequently Asked Questions: Patents](https://www.wipo.int/en/web/patents/faq_patents) — WIPO.
- [Frequently Asked Questions: Trade Secrets](https://www.wipo.int/en/web/trade-secrets/tradesecrets_faqs) — WIPO.
- [Trademarks](https://www.wipo.int/en/web/trademarks) — WIPO.
