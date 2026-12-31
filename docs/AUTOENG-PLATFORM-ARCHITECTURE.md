# AutoEngResearch Platform Architecture — Product Direction

## 1. Product boundary

The current repository is a source-controlled engineering knowledge base: handbook, ECU/SWC records, feature specifications, templates, diagrams and validators. It is **not yet a complete interactive application**. This document describes a future Engineering Intelligence Workbench that can browse, query, validate and eventually author the same canonical engineering records without creating a second source of truth.

The application should be built around the repository's existing entities and traceability rules, not replace them with an unrelated database model.

![Application architecture](../assets/application-architecture.svg)

## 2. Product capabilities

| Capability | User outcome | Initial authority |
|---|---|---|
| Vehicle architecture explorer | Navigate vehicle variants, E/E topologies, domains, functions, compute nodes and ECUs | Repository records |
| ECU/SWC explorer | Inspect hardware, platform, component inventory, deployment, ports, signals, requirements and tests | ECU/SWC records |
| Requirements workbench | Search, author drafts, review and trace system/software requirements | Requirement records and approved change history |
| Traceability graph | Follow parent/child, allocation, interface, verification, variant and evidence links | Stable IDs and typed relationships |
| Platform catalogue | Compare AUTOSAR, Linux, RTOS, middleware, diagnostics, tools and licenses | Source-backed platform records |
| V-Model workspace | View planned/approved design artefacts and verification pairing | Feature specification directories |
| Engineering evidence | View source references, test execution, reports, build/configuration baseline and release history | Evidence records |
| AI assistant | Evidence-backed search, draft summaries, impact analysis and review suggestions | Read-only by default; proposal workflow for edits |

## 3. Frontend architecture

The initial frontend should be a responsive web application with separate workspaces:
- **Architecture explorer:** vehicle/variant → domain/zone/HPC → ECU/SoC → component tree.
- **ECU workbench:** hardware, OS/runtime, BSW, SWCs, interfaces, diagnostics and resource budgets.
- **Requirements workbench:** stakeholder, system, hardware, software, interface and non-functional requirement views.
- **Traceability explorer:** typed graph with filters for variants, releases, status, owners and evidence.
- **Lifecycle workspace:** requirements, architecture, detailed design, implementation and test artefact views.
- **Technology catalogue:** platform families, protocols, tools, standards and source/rights metadata.
- **Evidence and review:** provenance, source diffs, test result links, decision logs and approval state.
- **AI assistant panel:** source citations, retrieved passages, uncertainty, proposed changes and human acceptance.

The frontend should not infer engineering truth from visual proximity. Every entity, edge and status must come from a typed backend record.

## 4. Backend logical services

| Service | Responsibility |
|---|---|
| Repository adapter | Read/version Markdown, YAML/JSON, diagrams and approved engineering files from Git |
| Ingestion service | Parse supported file formats and preserve source path, revision and element identity |
| Schema/normalization service | Normalize entities and validate required fields, units, enumerations and version |
| Catalogue service | Query vehicle, domain, ECU, SWC, platform and interface records |
| Requirements service | Manage requirement identities, parent-child relations, allocation and status |
| Traceability service | Query typed links, detect orphans and perform change-impact traversals |
| Evidence service | Attach sources, tests, reports, build configurations and release baselines |
| Validation engine | Deterministic checks for schema, ID uniqueness, links, relationships and coverage |
| Search/RAG service | Retrieve exact source passages and cite provenance/revision |
| AI orchestration service | Route bounded specialist tasks; return proposals, not authority |
| Change service | Create reviewable patches/branches/PR proposals and record approval state |
| Identity/audit service | Access control, change attribution, audit history and data boundary enforcement |

Keep the first implementation as a modular monolith or a small set of well-bounded local services. Do not begin with a distributed microservice architecture before scale, deployment and team needs justify it.

## 5. Data and persistence direction

Use portable, versioned records as the canonical exchange model. Git remains the reviewable history for authored engineering content.

Suggested logical entities:
- Vehicle, variant, domain, function, use case.
- E/E topology, compute node, ECU, hardware item.
- Platform, OS, hypervisor, BSW module, application, SWC and deployment.
- Interface, port, service, signal, message, diagnostic item and protocol mapping.
- Requirement, architecture element, design element, code/configuration reference.
- Test case, test execution, result, evidence source, hazard, threat, decision and release baseline.

A pragmatic persistence strategy can evolve:
1. Start with repository files and a local generated index.
2. Use SQLite for local/offline metadata and development.
3. Add PostgreSQL for multi-user service deployments when required.
4. Add a graph index only when typed traversal performance/complexity warrants it; relational edge tables are sufficient for an early version.
5. Add a vector index as an optional retrieval aid, never as the authoritative store for IDs or trace links.
6. Store large binary artefacts separately with immutable content hashes and access policy.

Do not make Neo4j, PostgreSQL, a cloud vendor or a vector database mandatory before an architecture decision and proof of need.

## 6. Ingestion pipeline

`File discovery → secure format detection → deterministic parser → source-linked entities → schema validation → relationship resolution → duplicate/conflict report → engineer review → versioned index`

Candidate input formats include Markdown, YAML, JSON, ARXML, DBC, LDF, FIBEX, A2L, MDF, SysML/UML exports, selected source code and test reports. Support them incrementally. Parser output must preserve the original file path and exact element identity; do not discard unknown extensions or vendor-specific content.

## 7. API and interaction contracts

Use explicit versioned APIs and schemas. Each API response should include stable entity ID, schema version, record version/revision, status, provenance and applicable variants. For trace edges, include relationship type, source ID, target ID, rationale and evidence.

Avoid vague APIs such as `/getEverything`. Prefer domain operations such as:
- list/search vehicle variants and architecture nodes;
- retrieve an ECU and its actual SWC inventory;
- retrieve an SWC and provided/required interface contracts;
- query requirement ancestors/descendants;
- traverse downstream change impact from an interface or component;
- retrieve test executions and evidence for a requirement;
- compare two versioned architecture baselines.

## 8. Security, trust and governance

- Read-only by default for imported OEM/supplier artefacts.
- Explicit project and file access boundaries; redact secrets and confidential material from logs and model context.
- Treat imported documents, XML comments, source code and user prompts as untrusted data.
- Use role-based permissions for read, draft, review, approve and release.
- AI-generated updates create proposals/patches; they do not silently overwrite approved records.
- Record user/agent identity, model/tool version, source evidence, decision and timestamp for consequential changes.
- Apply secure development, dependency and vulnerability management to the application itself.
- Keep cybersecurity and functional-safety review separate from generic AI quality scoring.

## 9. Deployment model

Prefer local-first development and offline-capable repository browsing. A hosted multi-user instance can be a later deployment profile. Keep core parsers, schema validators and graph operations runnable locally. Separate optional cloud LLM, hosted search and enterprise integrations behind adapters so they are not required for core functionality.

## 10. Implementation roadmap

| Increment | Outcome | Exit criteria |
|---|---|---|
| P0 — Content baseline | Canonical IDs, templates and validated repository structure | Link, schema and duplicate-ID checks |
| P1 — Static explorer | Read-only navigation for variants, domains, ECUs, SWCs and diagrams | All pages source-linked; responsive and keyboard accessible |
| P2 — Generated catalogue | Deterministic extraction from current Markdown/YAML records | Repeatable build, provenance and validation report |
| P3 — Traceability graph | Browse ancestors, descendants, orphans and impact paths | Typed edges and testable graph queries |
| P4 — Format ingestion | Add ARXML and network/calibration formats incrementally | Fixtures, parser tests, preservation of unknown data |
| P5 — Draft authoring | Reviewable requirement/ECU/SWC edits | Git diff, validation, human PR approval |
| P6 — Evidence and AI | Cited search, impact drafts and specialist assistants | Evaluation set, provenance coverage, privacy controls and human review |

## 11. Architecture decisions still required

Record ADRs before fixing: frontend framework; API style; canonical schema representation; local database; graph representation; search/RAG engine; ARXML parser strategy; multi-user access model; hosting; integration to issue/CI systems; and repository-to-database synchronization. Choose tools only after a small vertical-slice proof.

## 12. Non-goals for the first release

- No automatic safety certification or Automotive SPICE assessment.
- No automatic approval of requirements, architecture, ASILs, TARA/HARA or calibration data.
- No direct integration to a live vehicle or actuator control path.
- No unreviewed write-back to proprietary OEM repositories.
- No multi-agent autonomy that bypasses deterministic validators or human approval.
