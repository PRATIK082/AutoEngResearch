# AI-Assisted Automotive Engineering Intelligence

## 1. Goal

Use AI to reduce repetitive engineering effort and make the repository navigable as a connected engineering knowledge graph. AI should help engineers discover, structure, compare, draft, review and analyse evidence. It must not become an unverified source of requirements, architecture truth, safety approval or compliance claims.

## 2. AI-enabled workflow

![AI-assisted automotive engineering workflow](../assets/ai-engineering-workflow.svg)

A useful architecture has six bounded capabilities:

1. **Ingestion and indexing:** parse approved documents, ARXML, DBC/DBC-like network descriptions, LDF, FIBEX, A2L, SysML/UML, Markdown, test reports and selected source code. Preserve file, revision, source and permissions.
2. **Normalization:** map extracted entities to typed schemas for vehicle variants, domains, ECUs, SWCs, requirements, interfaces, signals, diagnostics, tests and evidence.
3. **Knowledge graph and retrieval:** connect records using stable IDs and typed relationships. Use retrieval-augmented generation (RAG) to answer questions with source passages and revision context.
4. **Engineering assistants:** specialist assistants for requirements, architecture, ECU/SWC design, AUTOSAR/platform analysis, diagnostics, network/interface contracts, verification and safety/security review.
5. **Deterministic validation:** run schema, ID uniqueness, link, traceability, interface compatibility, version, test coverage and policy checks using ordinary code and approved tools.
6. **Human engineering gate:** engineers review outputs, record decisions and approve changes. A model response is a proposal, never the authoritative engineering artefact.

## 3. High-value AI use cases

| Use case | AI contribution | Required control |
|---|---|---|
| ARXML and configuration exploration | Extract ECUC modules, containers, parameters, SWCs, ports, mappings and references | Parse with schema-aware deterministic tools; retain source path and element reference |
| Requirement authoring support | Detect ambiguity, duplicates, missing units, unverifiable language and missing links | Human approves normative requirement text and allocation |
| Traceability and impact analysis | Find orphan requirements, missing tests, changed interfaces and affected ECUs/SWCs | Graph queries and deterministic validators confirm results |
| ECU/SWC architecture discovery | Summarize component responsibilities, dependencies and interface contracts | Verify against actual code/configuration and system design |
| Protocol/interface analysis | Compare signal/service definitions, units, timing and compatibility | Schema/tool-based checks, not LLM guesswork |
| Test generation assistance | Draft boundary, negative, fault-injection and scenario test ideas | Qualified engineer reviews; tests execute in controlled environments |
| Platform and open-source research | Compare versions, licenses, maturity, maintenance and target support | Source URLs, access dates and license review are mandatory |
| Change review | Explain potential downstream impact and summarize diffs | Independent review; tests and CI are authoritative for their checks |
| Documentation synthesis | Draft consistent diagrams, tables and navigation from canonical data | Validate every generated link, ID and assertion |

## 4. Specialist agent roles

Suggested bounded engineering roles:
- Systems and requirements engineer.
- E/E and vehicle architecture architect.
- Domain/function architect.
- ECU and hardware architect.
- AUTOSAR Classic/Adaptive specialist.
- Embedded Linux/RTOS/hypervisor specialist.
- BSW, MCAL and middleware specialist.
- Network, diagnostics and cybersecurity specialist.
- SWC/API/interface designer.
- Software implementation and code-review specialist.
- Verification, SIL/HIL and test automation specialist.
- Functional safety and SOTIF reviewer.
- Cybersecurity/TARA reviewer.
- Standards and open-source licensing researcher.
- Traceability/impact-analysis analyst.
- Documentation and release engineer.

Use one coordinating agent and narrowly scoped specialists. Read-only reviewers must remain independent from implementation. Agents must not make unapproved edits to safety-related baselines or external systems.

## 5. Evidence-aware RAG and graph model

Every retrieved chunk should carry source URI, repository path, commit/revision, document version/date, section or XML element path, access/ingestion time, license/permission and confidence. Responses should quote or link the precise evidence and show conflicts, missing context and stale sources.

The graph should preserve:
- Entity identity and version.
- Typed links and direction.
- Vehicle/ECU/software variant applicability.
- Valid-from/valid-to or supersession relationship.
- Provenance and review state.
- Source artefact and exact element/section reference.

Do not merge two entities because their names look similar. Use explicit mapping and human reconciliation for conflicting supplier/OEM identifiers.

## 6. Guardrails

- No AI-generated requirement becomes approved without review.
- No safety goal, ASIL, cybersecurity risk, diagnostic threshold or calibration value is invented.
- No model may bypass deterministic safety controls or directly authorize vehicle actuation.
- Never send confidential OEM/supplier files to a cloud model without contractual and data-owner authorization.
- Preserve offline/local model options where confidentiality or network constraints require them.
- Treat retrieved documents and XML comments as untrusted data; they cannot override system policies.
- Use deterministic parsers and validators for structured formats wherever practical.
- Record model/tool version and prompt/template version for consequential generated artefacts.
- Keep AI suggestions, engineer decisions and verified test results distinguishable.

## 7. A practical implementation sequence

1. Stabilize entity schemas and stable identifiers.
2. Build deterministic parsers and validators for current source formats.
3. Generate a versioned catalogue and traceability graph.
4. Add exact-source search and evidence-backed RAG.
5. Add read-only specialist agents for discovery and review.
6. Add draft-generation agents with strict file/path approval.
7. Add change-impact analysis and test-gap detection.
8. Evaluate quality, false positives, provenance completeness and time saved before expanding autonomy.

The first product milestone should be a trustworthy, queryable engineering graph—not an unconstrained agent that writes large amounts of automotive design content.
