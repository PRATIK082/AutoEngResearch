---
id: regulatory_research_methodology
title: "Regulatory research methodology"
type: reference
summary: "This document sets out how regulatory and standards research in this repository is recorded, checked, and kept current. It applies to laws,"
layer: process-tooling
tags: [documentation, ai/governance, ip/copyright]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Regulatory research methodology

## Purpose and scope

This document sets out how regulatory and standards research in this
repository is recorded, checked, and kept current. It applies to laws,
regulations, technical regulations, standards, voluntary frameworks, and
official guidance that may affect artificial intelligence (AI) in road
vehicles and automotive software engineering.

It is a research method, not legal advice. Summaries here are paraphrased
in original language for research purposes. Anyone relying on a rule for a
product, certification, or market decision must read the official text and
take qualified legal advice.

## The 17-point per-regulation record

Create one record per regulation, law, standard, or framework document.
Do not collapse several instruments into one record. Split amendments,
corrigenda, and revised editions into their own dated entries.

| # | Field | What to record |
|---|---|---|
| 1 | Official title and identifier | Exact official title, citation/identifier (e.g. regulation number, standard number and year, CETS number), edition or version |
| 2 | Issuing authority | Legislature, regulator, standards committee, or treaty body that issued it; co-issuers if joint |
| 3 | Jurisdiction | Where it applies legally or by adoption: country/region, UNECE contracting parties, or voluntary worldwide use |
| 4 | Publication and revision dates | Date of adoption/signature, official publication date, and every revision/amendment date evidenced officially |
| 5 | Current status | In force, adopted but not yet applied, published standard, under development (with stage), withdrawn, or repealed — as stated by the issuer |
| 6 | Application dates and transitions | Entry into force vs. date(s) of application, phased obligations, transitional/existing-system rules, and any later amending instrument |
| 7 | Affected stakeholders | Providers, deployers/users, manufacturers, approval authorities, importers, suppliers, auditors, individuals affected |
| 8 | Applicability to automotive software | Whether and how it reaches vehicle software, safety-related systems, type approval, or only adjacent corporate/IT use |
| 9 | Applicability to AI systems | Definition of AI/system used, whether AI-specific or technology-neutral, and which AI roles/uses are in or out of scope |
| 10 | Technical requirements | Substantive duties summarised in original words: risk management, data, testing, security, monitoring, change control |
| 11 | Documentation requirements | Technical files, records, declarations, user/regulator information, retention and traceability duties |
| 12 | Validation and audit requirements | Conformity assessment, self-assessment, third-party audit/certification, type approval, market surveillance, review cycles |
| 13 | Enforcement mechanisms | Who enforces, powers, and consequences evidenced officially (approval refusal, corrective action, penalties); state "not evidenced" if unknown |
| 14 | Compliance challenges | Interpretive ambiguities, overlap with other regimes, evidence gaps, SME/supplier burden — labelled as analysis, not fact |
| 15 | Industry impact | Plausible effects on design, process, supply chain, and markets, labelled as analysis with reasoning |
| 16 | Official source references | Primary official URLs plus document identifiers; access date; see "Sources" discipline below |
| 17 | Confidence and unresolved questions | Confidence (high/medium/low) per section 6 below, plus explicit `TODO(author)` items that must be resolved before reliance |

### Field guidance

- **Fields 1–6 are factual.** Copy identifiers exactly; never upgrade a
  draft designation into a published one (e.g. a PAS or AWI draft is not an
  International Standard).
- **Fields 8–9 require reasoning.** State the scope clause relied on, and
  mark any scoping conclusion as the author's interpretation.
- **Fields 14–15 are analysis.** Keep them visibly separate from fields
  10–13 so paraphrase of obligations is not confused with opinion.
- **Field 17 is mandatory.** A record without confidence and open
  questions is incomplete, even if the other 16 fields are filled.

## Distinguishing instrument types

Never describe an instrument more strongly than its legal character allows.
Classify every record into exactly one primary type:

| Type | Hallmarks | Correct description | Typical examples in this repository |
|---|---|---|---|
| Binding law (legislation) | Adopted by a legislature; directly applicable or transposed; breach has legal consequences | "Binding law/regulation in jurisdiction X from date Y" | EU AI Act (Regulation (EU) 2024/1689) |
| Regulation under a treaty/agreement | Annexed to an international agreement; applies via contracting-party type approval | "UN regulation under the 1958 Agreement; binding where applied for approval" | UNECE Regulations No. 155 and No. 156 |
| Departmental/sectoral regulation | Issued by a competent authority under statutory powers; binding in that jurisdiction | "Binding regulation, in force from [evidenced date]" | China Interim Measures for Generative AI Services (2023) |
| Standard | Consensus document of a standards body; voluntary unless referenced by law, regulation, or contract | "Published/voluntary standard; becomes mandatory only where referenced" | ISO 26262 series, ISO/IEC 42001:2023, ISO/PAS 8800:2024 |
| Voluntary framework | Government-issued risk/governance framework offered for voluntary adoption | "Voluntary framework/guidance; not itself a legal duty" | NIST AI Risk Management Framework 1.0 |
| Intergovernmental principles/recommendation | Adopted by an international organisation; political commitment, not directly enforceable by itself | "Non-binding principles/recommendation; may be implemented nationally" | OECD AI Principles; UNESCO Recommendation on the Ethics of AI |
| Guidance / policy statement | Explains how a regulator will use existing powers; does not itself create new law | "Policy/guidance position; underlying duties sit in sector law" | UK pro-innovation AI regulation white paper and regulator guidance |
| Proposed legislation / draft | Bill, consultation draft, or standards stage before publication | "Proposed/under development; no obligations yet — do not plan as if final" | ISO/AWI 8800 series drafts |

Rules of thumb:

- A white paper, press release, or summit communiqué is **not** a law.
- A voluntary standard can become effectively mandatory for vehicle
  approval only when a regulation or approval authority references it.
- "Shall" inside a voluntary standard is a requirement for claiming
  conformity to that standard, not a statutory duty by itself.
- If legal force is not evidenced by a primary source, write
  `TODO(author)` — do not infer it from commentary.

## Source hierarchy

Use sources in this order; stop at the highest tier available and cite it:

1. **Primary official text** — Official Journal / EUR-Lex, national gazette
   or regulator (e.g. CAC), treaty office (Council of Europe), UNECE
   regulation texts, NIST publications, ISO standard pages.
2. **Official issuer communications** — regulator/ministry press notices,
   forewords, and implementation guidance from the issuing authority.
3. **Official summaries** — EUR-Lex summaries, committee catalogues,
   ISO stage/status pages. Useful for status and dates, not a substitute
   for the text.
4. **TODO(author) / unresolved** — anything available only from secondary
   commentary, or where official sources conflict. Blogs, journalism, and
   vendor material are never evidence for a date, duty, or status claim.

Every factual claim in the matrices must trace to tier 1–3. Where tiers
conflict (for example, an original application date later amended), record
**both**: the original instrument, the amending instrument, and a
`TODO(author)` to verify the consolidated position before publication.

## Recheck-before-publication rule

No file in `research/ai_governance/` may be published or relied on until,
on the day of publication:

1. Every URL in its Sources section has been re-opened and still resolves
   to the cited official page.
2. Status fields (in force / published / under development) have been
   re-checked against the issuer's current page (ISO stage, EUR-Lex
   consolidation, treaty signature chart, regulator page).
3. Application/transitional dates have been re-checked for amendments
   adopted since the previous check (the EU AI Act, originally
   Regulation (EU) 2024/1689, was already amended in 2026 — see timeline).
4. The access date in the Sources heading is updated to the recheck date.

If a recheck cannot be completed, add `TODO(author): recheck before
publication` at the top of the affected section rather than publishing
stale dates as current.

## Dated change-log discipline

Every substantive change to a matrix or record adds one row to that
file's change log (or to this methodology's log for method changes):

| Date (ISO) | File / instrument | Change made | Primary source for the change | Checked by |
|---|---|---|---|---|
| 2026-12-14 | All ai_governance matrices | Initial expansion from stubs; statuses/dates verified against primary official sources listed per file | See each file's Sources section | author |

- Dates use ISO format (`YYYY-MM-DD`); never back-date a check.
- A change log entry records *what evidence changed*, not just that text
  changed. "Updated dates" without a source is not an acceptable entry.
- Deletions of claims need an entry too, especially if a source was
  withdrawn or superseded.

## No-domestic-copying-of-standards rule

- Summarise every obligation in your own words. Do not reproduce standards
  text, annexes, or long verbatim extracts in this repository.
- Short identifiers (standard numbers, official titles, dates, clause
  numbers used as pointers) are factual metadata and may be recorded.
- Do not upload PDFs of paywalled standards or attempt to reconstruct
  their content from memory. Where detail matters, cite the standard's
  official catalogue page and record a `TODO(author)` for licensed access.
- The same rule applies to legislation digests: paraphrase duties; link
  to the official text instead of mirroring it.

## Confidence ratings

- **High** — confirmed in primary official text (tier 1) with dates.
- **Medium** — confirmed in official issuer communications/summaries
  (tiers 2–3), or primary text read without full consolidation check.
- **Low** — partially evidenced, conflicting official snippets, or
  jurisdiction coverage incomplete. Always pair Low with `TODO(author)`
  items naming exactly what must be verified (e.g. "exact post-amendment
  application dates in consolidated Regulation (EU) 2024/1689").

## Sources (accessed 2026-12-14)

Worked examples of tier 1–3 sources used across the ai_governance files:

- EUR-Lex, Regulation (EU) 2024/1689 (EU AI Act), official text and ELI page: https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng
- EUR-Lex, Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689: https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng
- NIST, AI Risk Management Framework pages and NIST AI 100-1: https://www.nist.gov/itl/ai-risk-management-framework and https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.100-1.pdf
- ISO, standard catalogue pages (e.g. ISO/IEC 42001:2023; ISO/PAS 8800:2024): https://www.iso.org/standard/81230.html and https://www.iso.org/standard/83303.html
- UNECE, UN Regulations No. 155 and No. 156 texts: https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf and https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf
- OECD, AI Principles revision news (3 May 2024): https://www.oecd.org/en/about/news/press-releases/2024/05/oecd-updates-ai-principles-to-stay-abreast-of-rapid-technological-developments.html
- GOV.UK, "A pro-innovation approach to AI regulation" white paper: https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper

> Not legal advice. Verify all dates, statuses, and duties in the official
> texts before relying on any record created under this methodology.
