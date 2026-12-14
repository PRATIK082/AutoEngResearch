---
id: ai_engineering_accountability
title: "AI used in engineering workflows: accountability for AI-generated artefacts"
type: concept
summary: "This document covers AI used inside engineering workflows to produce or modify:"
layer: process-tooling
tags: [ai/governance, ai/automation, process/toolchain]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# AI used in engineering workflows: accountability for AI-generated artefacts

> Status: research synthesis for internal engineering governance. This document is not legal advice and does not replace the licensed texts of ISO 26262, ISO/IEC 42001, or applicable law.

## Scope

This document covers AI used inside engineering workflows to produce or modify:

- source code and generated code;
- AUTOSAR configurations and ARXML artefacts;
- requirements and design descriptions;
- test cases, test implementations, and test results;
- safety documentation, safety analyses, and rationale records;
- engineering decisions and trade-off recommendations;
- code written or changed by autonomous coding agents and multi-agent systems;
- verification and validation (V&V) outputs produced or triaged by AI.

Related documents in this folder: [Global AI governance](global_ai_governance.md),
[Automotive AI regulation and safety](automotive_ai_regulation.md),
[Copyright and intellectual property](copyright_ip_compliance.md), and
[Regulatory research methodology](regulatory_research_methodology.md).

## Governing principle

An AI tool, model, or agent is treated here as a development tool or process step, not as an accountable author.

- A named human adopts, edits, reviews, or rejects every output that enters a controlled baseline.
- Accountability for an artefact cannot be delegated to a model, vendor, agent, or agent consensus.
- The human who proposes an AI-assisted change remains responsible for understanding it well enough to review and defend it.
- Reviewers must be alert to automation bias: fluent, confident output is not evidence of correctness. This mirrors the human-oversight concern in Article 14 of Regulation (EU) 2024/1689 for high-risk systems, and the human-AI configuration outcomes in the NIST AI RMF ([NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/); [Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng)).
- Where an AI system cannot explain its output within the project context, the artefact needs stronger independent evidence, not weaker review.

## What the source frameworks establish — and what they do not

| Framework | What it contributes here | Limit to respect |
| --- | --- | --- |
| ISO/IEC 42001:2023 | Management-system requirements for an organisation providing or using AI: AI policy, roles and authorities, competence, documented information, operational planning and control, AI risk assessment and treatment, and impact assessment in its standard structure ([ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html)) | It governs the management system; it does not by itself prove that any single generated artefact is correct. |
| NIST AI RMF 1.0 | Voluntary functions Govern, Map, Measure, Manage across the lifecycle; documented roles, context and knowledge limits, test/evaluation/verification/validation (TEVV), and mechanisms to supersede or deactivate a system used inconsistently with its intended use ([NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)) | NIST states the framework is voluntary, non-sector-specific, and use-case agnostic ([NIST AI RMF 1.0 publication page](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10)). |
| NIST Generative AI Profile | GenAI-specific risks such as confabulation, data privacy and security, value-chain and component integration, and human-AI configuration ([NIST AI 600-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)) | Profile guidance is risk guidance, not an automotive approval rule. |
| EU AI Act, Regulation (EU) 2024/1689 | For systems classified high-risk: record-keeping (Article 12), transparency to deployers (Article 13), human oversight (Article 14), and deployer duties including competent oversight persons and log retention (Article 26) ([Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng)) | Articles 12–14 and 26 are high-risk obligations. Borrowing them as internal design patterns is legitimate; presenting them as automatically applicable to every internal engineering tool is not. |
| ISO 26262 series | Part 8 covers supporting processes including configuration management, change management, verification, documentation management, and confidence in the use of software tools ([ISO 26262-8:2018](https://www.iso.org/standard/68390.html)). Part 9 covers ASIL-oriented and safety-oriented analyses ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html)). | ISO 26262 addresses safety-related E/E systems in road vehicles; an AI development tool is in scope through the safety lifecycle processes that use its output, not because the tool itself is a vehicle function. |

### EU AI Act applicability caution for internal engineering tools

- Classification as high-risk under Article 6(1) requires both that the AI system is a safety component of an Annex I product (or is itself such a product) and that the product requires third-party conformity assessment under that legislation; Article 6(2) separately lists Annex III uses ([Consolidated Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)).
- "Putting into service" can include first use for own use in the Union for the intended purpose, so "we only use it internally" is not, alone, a legal analysis ([Consolidated Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)).
- Conversely, an internal coding assistant does not become a regulated high-risk product merely because its output later enters a safety-related vehicle programme. The intended purpose of the AI system itself, its Annex I/III status, provider/deployer roles, and placing on the market or putting into service must be assessed.
- TODO(author): obtain a recorded legal/regulatory classification for each sanctioned AI tool and intended engineering use before claiming EU AI Act duties, or claiming they do not apply.
- TODO(author): re-check application dates at each project gate. The amending Regulation (EU) 2026/1744 sets the application of Chapter III, Sections 1–3 to 2 December 2027 for Article 6(2)/Annex III systems and 2 August 2028 for Article 6(1)/Annex I systems ([Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng)).

## Accountability by artefact type

The matrix below is this document's derived organisational model. It is consistent with the role, documentation, and oversight outcomes above, but it is not a quotation from any standard.

- "Author" means the accountable human who adopts the output into the engineering record, after any edits.
- "Approval boundary" means the point beyond which AI output must not pass without the stated human approval.

| Artefact | Accountable owner | Required human review | Validation evidence before approval | Approval boundary |
| --- | --- | --- | --- | --- |
| Requirements | Requirements author | Independent reviewer checks completeness, ambiguity, consistency, and trace to source needs | Review record; trace links; unresolved ambiguity list; stakeholder confirmation where the process requires it | AI-drafted requirements are not baselined until a named author adopts them and a reviewer accepts them |
| Source code | Human author who commits the change | Peer review of logic, interfaces, error handling, coding-rule compliance, and diff provenance | Build results, static analysis where applicable, unit/integration tests, and trace to requirements | No direct agent commit or merge to a controlled branch for safety-related code |
| AUTOSAR configuration / ARXML | Configuration author | Review of parameter values, variant handling, references, and generated-code impact | Schema/consistency validation, generator run record with tool and configuration versions, diff review, and downstream build/test evidence | AI-generated configuration is not released to integration until config review and generation checks pass |
| Test cases and test code | Test author / V&V engineer | Review that tests verify the intended requirement and can fail for the right reason | Requirement-to-test trace, expected-result rationale, execution record, and defect disposition | AI-generated tests do not count as verification evidence until reviewed and executed under configuration control |
| Safety documentation and analyses | Safety engineer authoring or adopting the analysis | Independent safety review; functional-safety-manager concurrence where the project process requires it | Hazard/risk inputs, assumptions, trace to safety goals and requirements, and recorded open issues | AI-drafted safety rationale is never self-approving; a named safety-responsible person signs the adopted text |
| Engineering decisions | Decision owner named in the decision record | Reviewer or board proportionate to impact; dissent recorded | Options considered including a non-AI alternative, assumptions, evidence, residual risk, and revisit triggers | An agent recommendation does not become a project decision until the decision owner approves it |
| AI-based V&V outputs | V&V engineer adopting the result | Independent check of method, coverage claims, false-negative risk, and triage decisions | Test-tool and model/version record, datasets and configuration, raw results, and reproducible reruns where feasible | AI triage cannot silently close findings; suppression or closure needs a human disposition |
| Agent-generated change sets | Human author of the change set | Review of the complete diff, rationale, tests run, and actions taken by the agent | Agent/tool/model/version and permission record, full transcript or action log, test evidence, and rollback path | Agents work in a bounded workspace; promotion to a baseline requires human author and reviewer approval |

Confabulation risk is the central reason for the evidence column: generative systems can present erroneous content confidently, so plausibility, citations generated by the tool, and self-reported coverage are not validation evidence ([NIST AI 600-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)).

## Traceability and provenance of AI-generated artefacts

Every AI-assisted artefact that enters configuration control should carry a provenance record sufficient to reconstruct who adopted what, with which tool, from which inputs, and on what evidence.

Minimum provenance fields (derived model):

1. Artefact identifier and version or hash used by the configuration-management system.
2. Tool name, provider, model and version, and material configuration settings.
3. Operator (human author) and date/time of generation.
4. Input snapshot identifiers: requirements, source files, documents, tickets, or retrieved context used.
5. Prompt or task instruction reference, where retained under project confidentiality rules.
6. Output identifier before human edits, and a link to the post-edit version.
7. Summary of human edits and the rationale for accepting or rejecting tool proposals.
8. Reviewer and approver identities, review outcome, and open comments disposition.
9. Verification activities run, tool versions, and results references.
10. Known limitations, assumptions, and contexts where the output must not be reused.
11. Permission and data-handling basis where project, customer, or personal data entered the tool.
12. Rollback or supersession reference if the artefact is later withdrawn.

Trace chain to maintain:

`source need -> requirement -> AI input snapshot -> generated output -> human-edited artefact -> review -> V&V evidence -> approval -> baseline/release`

If any link cannot be reconstructed, the artefact is treated as unprovenanced: it is either regenerated under control, independently re-verified, or rejected. Provenance is necessary for auditability; it does not replace technical verification.

## Review gates by criticality: QM versus ASIL-bearing artefacts

In this document, "QM" means the artefact or item is classified in the project as having no ASIL assigned. TODO(author): confirm this terminology against the project's licensed ISO 26262 vocabulary and company process before using it contractually.

| Gate | QM artefacts | ASIL-bearing artefacts |
| --- | --- | --- |
| G0 — Tool admission | Tool is inventoried; intended uses and prohibited uses are recorded; data-handling rules are set | Same as QM, plus tool-confidence assessment before safety-lifecycle use (see below) |
| G1 — Provenance completeness | Author and tool/version recorded; inputs identifiable | Full provenance record required; missing links block promotion |
| G2 — Technical review | Qualified peer review proportionate to impact | Independent reviewer who is not the author; review covers assumptions and failure behaviour, not only the diff |
| G3 — Verification evidence | Tests or checks defined by the project quality process | Planned V&V evidence executed and reviewed; AI-generated evidence is not accepted without human adoption |
| G4 — Approval and release | Named approver releases to the agreed baseline | Named approver with release authority; safety concurrence where the safety plan requires it; unresolved safety findings block release as defined by the project |
| G5 — Change and incident handling | Defects follow normal change control | Tool/model/prompt-template changes trigger impact assessment; discovered AI-output defects trigger review of other artefacts from the same tool session or version |

QM does not mean "no review". It means review rigour follows the project quality process because no ASIL was assigned to the item. If classification is uncertain, treat the artefact as ASIL-bearing until the safety classification is resolved — that escalation rule is a derived recommendation of this document.

## Autonomous coding agents and multi-agent systems

Autonomy is tiered by approval boundary, not by vendor capability claims.

| Tier | Permitted pattern | Hard boundary |
| --- | --- | --- |
| Assistive | Human prompts, inspects every output, edits, and commits | No unattended commits; author must be able to explain the result |
| Supervised agent | Agent executes bounded tasks in a workspace with least-privilege permissions; human approves promotion of the change set | No direct merge, config release, test-evidence closure, or safety-document approval by the agent |
| Autonomous loop | Only for low-impact, reversible tasks explicitly admitted at G0 | Prohibited for safety-related artefacts unless the project has qualified the tool chain and defined independent verification |

Multi-agent cautions:

- Agreement between agents that share a model, prompt context, retrieved documents, or tools is not independent verification.
- A generator agent and a reviewer agent built on the same underlying model can share the same blind spot; the reviewer of record for safety-related artefacts remains a competent human.
- Agent-to-agent messages, tool calls, file writes, shell executions, and network calls form part of the audit record.
- Every agent needs a named human owner who can stop it, revoke its credentials, and supersede its output. This operationalises the NIST Manage outcomes on override and deactivation without claiming Article 14 applies to every internal tool ([NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)).
- Secrets, customer source, and safety-relevant data must not be sent to agents beyond the admitted data-handling basis; see [Copyright and intellectual property](copyright_ip_compliance.md) for the IP side of the same control.

## Tool confidence and qualification considerations (summary level)

ISO 26262-8:2018 lists confidence in the use of software tools among its supporting processes, alongside configuration, change, verification, and documentation management ([ISO 26262-8:2018](https://www.iso.org/standard/68390.html)). At summary level, before an AI tool's output is relied on in an ASIL lifecycle, the project should answer and record:

1. What is the tool's intended use in this lifecycle step, and which outputs will be trusted?
2. How could a tool fault or model error introduce an undetected error into the artefact?
3. Which downstream activities detect such errors, and how reliable is that detection in practice?
4. What qualification or validation evidence exists for this tool version and configuration, from the vendor or from project testing?
5. How are model, prompt-template, retrieval-corpus, or plugin changes controlled after admission?
6. What happens to already-produced artefacts if a tool defect or model change is discovered later?

Generative and agentic tools complicate vendor-evidence arguments: behaviour can vary with prompt, context, retrieved material, and remote model updates. A vendor statement about a different version or use case is not qualification evidence for the project's use.

- TODO(author): map this summary to the licensed ISO 26262-8 clause on confidence in software tools, including the project's tool-confidence-level determination method, before using AI tools for ASIL-bearing artefacts.
- TODO(author): record the admitted tool/version/configuration per project; re-admit on material change.

## Logging and auditability

Two layers of logging are distinguished:

- Product/system logs: logs of an AI system placed on the market, where Article 12 record-keeping and Article 26 deployer log duties may apply for high-risk systems ([Consolidated Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)).
- Engineering-process logs: records showing how an AI output was produced, reviewed, verified, and approved inside the development organisation.

Engineering-process logs should be immutable or tamper-evident, time-synchronised, access-controlled, and linkable to artefact versions. Minimum content:

- session/user and human author identity;
- tool, model, version, and material settings;
- task instruction and input snapshot references;
- files read or retrieved, and files written;
- agent actions, commands, and tool calls where an agent acted;
- outputs accepted, rejected, or edited, with reasons for material edits;
- reviewer/approver actions and timestamps;
- verification runs and results references;
- errors, overrides, stops, and incidents.

Retention: TODO(author): set retention periods in the project quality plan by artefact criticality, customer contract, and applicable law. Do not copy a regulatory minimum that applies to a different legal situation without legal review.

## Roles: author, reviewer, approver, and supporting roles

Derived from ISO/IEC 42001 role/authority and competence concepts, NIST Govern accountability outcomes, and EU AI Act Article 26(2)'s competent-oversight-person principle as a design pattern ([ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html); [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/); [Consolidated Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)).

| Role | Accountable for | Must not | Evidence of fitness |
| --- | --- | --- | --- |
| Author (human) | Adopting the artefact; provenance record; explaining edits and assumptions | Present unexamined tool output as own verified work | Competence for the artefact type; training on admitted AI tools and their limits |
| Reviewer | Independent technical review; raising findings; confirming evidence sufficiency | Be the same person as the author for ASIL-bearing artefacts | Domain competence independent of the author; access to inputs, diffs, and test evidence |
| Approver | Baseline/release decision; accepting residual risk within delegated authority | Approve artefacts whose required evidence is missing or waived without record | Named release authority in the project organisation chart |
| V&V engineer | Verification planning, execution integrity, and honest reporting of results | Close AI-triaged findings without disposition rationale | V&V competence; independence proportionate to criticality |
| Functional safety manager | Safety-process conformity and safety-evidence completeness within the project | Delegate safety approval to a tool or agent | Role defined by the project safety plan |
| AI tool owner | Tool inventory, admission, version/configuration control, incident handling, user guidance | Admit tools for safety-lifecycle use without a confidence assessment | Tool-qualification and supplier-management competence |
| Configuration/audit role | Baseline integrity, provenance completeness, log retention, audit sampling | Alter records retrospectively without a superseding entry | CM/QA competence and independence from the author |

For ASIL-bearing artefacts the author, reviewer, and approver are three distinct functions. One person may hold reviewer and approver duties only where the project process explicitly permits it and the assignment is recorded — never by default.

## Decision and approval record

For AI-assisted engineering decisions, retention-ready records should contain:

- decision question and decision owner;
- context, constraints, and applicable artefact classification (QM or ASIL-bearing);
- AI/tool input and output references;
- alternatives considered, including the non-AI option;
- assumptions, knowledge limits, and foreseeable misuse;
- evidence relied on, with links to verification results;
- residual risk and who accepted it;
- dissent, unresolved findings, and revisit triggers;
- approval identity, date, and baseline affected.

This mirrors the NIST Map/Manage practice of documenting context, capability limits, prioritised risks, and residual risk before proceeding ([NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)).

## Open issues

- TODO(author): confirm QM terminology and ASIL gate tailoring against the licensed ISO 26262 parts and the project safety plan.
- TODO(author): complete the ISO 26262-8 tool-confidence mapping for each admitted AI tool and version.
- TODO(author): record the EU AI Act classification assessment per tool/use; do not assert applicability or non-applicability without it.
- TODO(author): define log retention, prompt-retention limits, and personal/confidential data rules per project and customer contract.
- TODO(author): define AUTOSAR/ARXML-specific validation evidence (schema, consistency, generator, and variant checks) for the project's toolchain versions.
- TODO(author): decide whether ISO/IEC 42001 implementation or certification is claimed, and if so, map this document's controls to the management system scope.

## Sources (accessed 2026-12-14)

- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
- [NIST AI RMF 1.0 publication page](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10)
- [NIST AI 600-1, Generative AI Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)
- [ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html)
- [ISO 26262-8:2018](https://www.iso.org/standard/68390.html)
- [ISO 26262-9:2018](https://www.iso.org/standard/68391.html)
- [Regulation (EU) 2024/1689, original OJ text](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng)
- [Consolidated Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)
- [Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng)
