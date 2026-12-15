---
id: W1_requirements_system
title: "W1 — Requirements Engineering and System Engineering/Architecture"
type: report
summary: "Requirements engineering (RE) and system engineering (SE) in automotive software are characterised by:"
layer: process-tooling
tags: [process/requirements, process/traceability, process/supplier, autosar/arxml]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# W1 — Requirements Engineering and System Engineering/Architecture

**Workstream:** W1 (Requirements & System Engineering)  
**Scope:** Problem discovery, root-cause analysis, evidence, unanswered questions  
**Date:** 2026-11-05  
**Status:** Verify (Tier 2) — findings cross-checked against multiple sources; numerical claims only where sourced.

---

## 1. Workstream Summary

Requirements engineering (RE) and system engineering (SE) in automotive software are characterised by:

- **Multi-tier, multi-organisation information flows** (OEM → Tier-1 → Tier-2 → silicon vendors) with mismatched abstraction levels and weak feedback loops.
- **Natural-language requirements** that are ambiguous, underspecified, and implicitly assume context; refinement from stakeholder to product requirements is driven by architectural scope and missing context, not verbosity.
- **Tooling fragmentation**: DOORS (Classic/Next), Polarion, Codebeamer, Jama Connect, Visure, reqSuite, and spreadsheets coexist; traceability is manual, brittle, and often incomplete.
- **MBSE adoption is slow** due to cultural resistance, tool-integration gaps, model-governance immaturity, and lack of skilled modellers.
- **Architecture is in flux**: distributed ECUs → domain controllers → zonal/centralised HPC, introducing mixed-criticality integration, timing predictability, redundancy, and thermal/power challenges.
- **Timing analysis** remains largely unsolved for AUTOSAR software despite being safety-relevant.
- **Variant explosion** (hardware, software, region, regulation) is poorly supported by configuration/variant management.
- **Compliance overhead** (ISO 26262, ASPICE, ISO/SAE 21434, UNECE R155/R156) is large but partly genuine safety work; the boundary is unclear.

---

## 2. Problem Catalogue

<a id="w1-001" name="w1-001"></a>
### W1-001 — Ambiguous, underspecified natural-language requirements

- **Domain:** Requirements engineering
- **Lifecycle stage:** Requirements engineering (stakeholder → system → software)
- **Problem:** Requirements are predominantly written in natural language, making them susceptible to ambiguity, underspecification, and implicit assumptions. OEMs deliver high-level specs; suppliers fill gaps with assumptions.
- **Scenario:** An OEM issues a high-level stakeholder requirement in natural language for a vehicle function. A Tier-1 supplier decomposes it into system and software requirements, filling underspecified behaviour with assumptions because the intended operational context is not stated. The ambiguity surfaces later as divergent interpretation during implementation or integration.
- **Who experiences:** OEM requirements engineers, Tier-1 systems engineers, embedded software developers.
- **Root cause:** Absence of formal/structured requirement languages at intake; organisational pressure to ship specs fast; lack of shared operational context.
- **Contributing factors:** Multi-tier handoffs; domain knowledge silos; legacy document-centric culture.
- **Technical limitations:** NLP-based quality checking is experimental; no universal automotive requirement ontology.
- **Human skill limitations:** Requirements-writing skill gaps; insufficient systems-thinking training.
- **Tool limitations:** ALM tools store text but do not enforce semantic quality.
- **Process limitations:** Reviews happen late; no mandatory context enrichment at intake.
- **Frequency/severity:** Pervasive; cited across multiple independent studies (Liebel 2018; Habibullah 2024; Wang 2026).
- **Time/cost impact:** Rework from requirements-driven defects is typically the largest rework category (35–45% of total rework cost per Capers Jones/Namcook Analytics, cited in [W1-012](W1_requirements_system.md#w1-012)).
- **Downstream effects:** Late defect discovery, integration failures, recalls, warranty cost.
- **Existing solutions:** DOORS templates, Polarion/Codebeamer workflows, AI requirement-quality assistants (experimental).
- **Why insufficient:** Templates enforce structure not semantics; AI assistants are not safety-certified.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: structured or formal requirement intake that captures shared operational context; semantic quality checking beyond template structure; and a route to safety-certified use of AI requirement-quality assistance.
- **Automation feasibility:** Medium (NLP quality checks, ambiguity detection).
- **AI applicability:** High for drafting/clarity; low for safety-critical sign-off.
- **Human approval:** Required for all safety-relevant requirements.
- **Evidence/sources:**
  - Liebel et al., "Organisation and Communication Problems in Automotive Requirements Engineering," Requirements Eng 23(1):145–167 (2018). https://link.springer.com/article/10.1007/s00766-016-0261-7
  - Habibullah et al., "Requirements and software engineering for automotive perception systems: an interview study," Requirements Eng 29:25–48 (2024). https://link.springer.com/article/10.1007/s00766-023-00410-1
  - Wang et al., "Bridging Stakeholder and Product Requirements: An Empirical Study of Requirement Engineering in the Automotive Industry," arXiv:2607.05632 (ASE 2026 Industry Showcase). https://arxiv.org/abs/2607.05632
- **Confidence:** High.
- **Unanswered questions:** What proportion of automotive requirements are genuinely ambiguous vs. intentionally flexible? How much rework is attributable to requirement ambiguity vs. late change?

<a id="w1-002" name="w1-002"></a>
### W1-002 — Unconnected abstraction levels across OEM/Tier-1/Tier-2

- **Domain:** Requirements engineering / system engineering
- **Lifecycle stage:** Requirements decomposition and system architecture
- **Problem:** Stakeholder (SHRQ), system, software (SWRQ), and hardware requirements are managed in separate tools/teams with mismatched granularity; traceability links are sparse or stale.
- **Scenario:** An OEM manages stakeholder requirements while a Tier-1 supplier manages system and software requirements in a separate tool and team. Granularity does not match between levels and refinement context is missing, so links between levels become sparse or stale. Mismatches between levels are exposed only at integration.
- **Who experiences:** OEM requirements and systems engineers, Tier-1 systems and software engineers, and Tier-2 suppliers responsible for hardware requirements.
- **Root cause:** Organisational boundaries (OEM vs suppliers) and tool boundaries; no shared system model; refinement is manual.
- **Evidence/sources:** Liebel P3 "Unconnected Abstraction Levels" (72%+ agreement among 14-case study practitioners). Wang et al. find refinement complexity driven by architectural scope and missing context, not verbosity; max 67 product requirements per stakeholder requirement in extreme decomposition cases.
- **Contributing factors:** Reusable spec requirements instantiated across many product contexts; no automated impact propagation.
- **Technical limitations:** Stakeholder, system, software and hardware levels have mismatched granularity and no shared system model is evidenced, so refinement between levels is manual (Root cause).
- **Human skill limitations:** Implied competency gap: refining requirements across levels requires capturing the architectural scope and missing context that the record identifies as the driver of refinement complexity.
- **Tool limitations:** DOORS/Polarion/Codebeamer store links but do not validate semantic correctness; cross-tool linking is brittle.
- **Process limitations:** Reviews per abstraction level; no end-to-end ownership.
- **Frequency/severity:** Structural wherever levels are held in separate tools or teams; the record cites 72%+ agreement among 14-case study practitioners for unconnected abstraction levels and extreme decomposition of up to 67 product requirements per stakeholder requirement, but no programme-level prevalence rate for sparse or stale links is evidenced — TODO(author): obtain a quantified prevalence/severity figure.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. The record describes assumption-based updates and late integration surprises without quantifying effort or cost.
- **Downstream effects:** Late integration surprises; assumption-based updates.
- **Existing solutions:** MBSE (SysML), Polarion/Codebeamer traceability, Raiqon cross-artifact analysis.
- **Why insufficient:** MBSE adoption low; tool links can be present but wrong (Raiqon finding).
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: a shared system model or equivalent context across levels; automated propagation of impact when an upper-level requirement changes; and semantic validation of links, since links can be present but wrong.
- **Automation feasibility:** Medium–High.
- **AI applicability:** Medium (semantic link suggestion, gap detection).
- **Human approval:** Required.
- **Confidence:** High.
- **Unanswered questions:** What is the actual density/completeness of trace links in production programs? How often are links wrong vs. missing?

<a id="w1-003" name="w1-003"></a>
### W1-003 — Requirements traceability burden and link quality

- **Domain:** Requirements engineering / compliance
- **Lifecycle stage:** All (requirements → design → code → test)
- **Problem:** Traceability is mandated by ISO 26262/ASPICE but creating and maintaining links is cumbersome; engineers fear creating wrong links, so often no links are created; links go stale after changes.
- **Scenario:** An engineer must link a requirement to design, code and test artefacts to provide ISO 26262/ASPICE traceability evidence. Creating a link manually is cumbersome and a wrong link is feared, so no link is created or an existing link is left to go stale after a change. The missing or stale link is found as a compliance evidence gap.
- **Who experiences:** OEM and Tier-1/Tier-2 requirements, systems, design, code and test engineers who create and maintain traceability evidence.
- **Root cause:** Manual linking cost; tool friction; change propagation not automated.
- **Evidence/sources:** CEUR traceability paper (automated traceability between requirements and AUTOSAR models) notes engineers often create no trace links because of fear of wrong links. Visure, mgtechsoft, Tier-2 blogs document fragmented toolchains and manual processes. SodiusWillert/DOORS integration notes.
- **Contributing factors:** Manual linking cost and tool friction (Root cause), together with fear of creating wrong links (Problem), discourage link creation; change propagation is not automated (Root cause).
- **Technical limitations:** Links are not propagated automatically when requirements, design, code or test artefacts change, so links go stale; classic traceability also does not cover ML models, datasets and ODDs described under Tool limitations.
- **Human skill limitations:** Implied competency gap: judging whether a link is correct across requirements, design, code and test, rather than omitting links for fear of creating a wrong one.
- **Tool limitations:** Links stored but not semantically validated; cross-domain (ML models, datasets, ODDs) traceability is harder (Habibullah 2024).
- **Process limitations:** Link creation and maintenance after change are manual in the process described; no enforced step that keeps links current after each change is evidenced — TODO(author): verify link-maintenance ownership in production programmes.
- **Frequency/severity:** Described qualitatively as recurring wherever mandated traceability is created and maintained manually, with engineers often creating no links (Problem/Evidence); no prevalence rate is evidenced — TODO(author): obtain a quantified frequency/severity figure.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks for the quantified cost of traceability maintenance per programme.
- **Downstream effects:** Compliance evidence gaps; audit findings; recall risk.
- **Existing solutions:** Polarion/Codebeamer/Jama traceability modules; automated traceability research (CEUR).
- **Why insufficient:** Automation is research-stage; ML elements (models, datasets, ODDs) not covered by classic traceability.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: reducing manual linking cost and tool friction; validating link correctness rather than only storing links; automated propagation or staleness detection after change; and covering ML artefacts (models, datasets, ODDs) that classic traceability does not.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (link suggestion, staleness detection).
- **Human approval:** Required for safety evidence.
- **Confidence:** High.
- **Unanswered questions:** Quantified cost of traceability maintenance per program? False-positive rate of automated link suggestion?

<a id="w1-004" name="w1-004"></a>
### W1-004 — ML/AI-specific requirements and traceability gaps (ADAS/perception)

- **Domain:** Requirements engineering (AI/ML)
- **Lifecycle stage:** Requirements and validation
- **Problem:** ML systems require requirements on data, ODD, monitors, and KPIs that classic RE does not handle; traceability must include models, datasets, scenarios; failures are hard to trace to source.
- **Scenario:** An OEM and its Tier-1 supplier specify an ADAS perception function whose behaviour depends on training data, models, scenarios and an ODD. Classic requirements cover deterministic functions but the data, monitor and KPI requirements are handled separately or remain incomplete. When the ML system fails, the failure cannot be traced back to a specific data, model or scenario source.
- **Who experiences:** OEM and Tier-1 requirements and systems engineers, ML and data engineers, and safety and validation engineers working on ADAS/perception systems.
- **Root cause:** RE methods designed for deterministic software; ML is data-driven and opaque.
- **Evidence/sources:** Habibullah et al. 2024 (Requirements Eng): difficulties in breakdown, ML opaqueness, more elements to trace (ODDs, scenarios, training data); traceability discussed in 4/7 interviews. SAE deep-learning requirements analysis paper (2023).
- **Contributing factors:** ML opaqueness and the additional elements that must be traced — ODDs, scenarios, training data, models and datasets (Evidence) — on top of deterministic-software methods designed for classic software (Root cause).
- **Technical limitations:** Requirements methods designed for deterministic software do not provide breakdown or tracing for data-driven ML behaviour, its training data, or its ODD.
- **Human skill limitations:** Implied competency gap: specifying and breaking down requirements for data, ODDs, monitors and KPIs alongside classic software requirements; the record evidences breakdown difficulty but no measured skill figure.
- **Tool limitations:** Tooling for ML requirements and traceability is absent in the assessment under Why insufficient, so models, datasets and scenarios are not covered by classic traceability tooling.
- **Process limitations:** The requirements process described is designed for deterministic software and contains no evidenced step for specifying data, ODD, monitor and KPI requirements or tracing models, datasets and scenarios — TODO(author): verify current ML requirements process steps.
- **Frequency/severity:** The record cites traceability being discussed in 4/7 interviews in the Habibullah study (Evidence); no quantified prevalence or severity of ML requirements and traceability gaps in production programmes is evidenced — TODO(author): obtain one.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one.
- **Downstream effects:** Safety case gaps for ADAS/AV; regulatory uncertainty.
- **Existing solutions:** Emerging SOTIF (ISO 21448), ISO/PAS 8800 (AI safety) references in ISO 26262 Ed.3.
- **Why insufficient:** Standards still maturing; tooling absent.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: requirements breakdown methods for ML elements; specified data, ODD, monitor and KPI requirements; end-to-end tracing from a failure to models, datasets and scenarios; and maturation of the cited standards and tooling.
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Medium (as tool, not authority).
- **Human approval:** Mandatory.
- **Confidence:** Medium–High.
- **Unanswered questions:** How do OEMs currently specify training-data requirements? What is the state of practice for ODD specification?

<a id="w1-005" name="w1-005"></a>
### W1-005 — Late and uncontrolled requirement changes

- **Domain:** Requirements engineering / change management
- **Lifecycle stage:** All stages
- **Problem:** Requirements change during development; suppliers may not receive updates in time; changes ignore cross-domain impacts; system-level requirements not updated after changes.
- **Scenario:** An OEM changes a requirement part-way through development and a Tier-1 or Tier-2 supplier either receives the update late or continues against the earlier version. The change ignores impacts on other domains and the system-level requirement is not updated. Rework, invalid test results and integration failures follow.
- **Who experiences:** OEM requirements, systems and change-management engineers, Tier-1/Tier-2 supplier engineers receiving requirement updates, and engineers whose test results are invalidated by late changes.
- **Root cause:** No authority to reject architecture-breaking changes; assumption-based updates without verification; lack of systems visibility.
- **Evidence/sources:** LinkedIn systems-engineering article (Winner & Maurer): change requests ignore cross-domain impacts; late alterations break integrated architecture; incoherent version control across suppliers; no authority to reject changes. mgtechsoft: requirement updated by OEM without supplier understanding impact.
- **Contributing factors:** Suppliers may not receive updates in time (Problem), version control across suppliers can be incoherent (Evidence), and updates are made on assumptions without verification (Root cause).
- **Technical limitations:** A change is not automatically propagated to cross-domain and system-level requirements, which the Problem states are not updated after changes.
- **Human skill limitations:** Implied competency gap: assessing the cross-domain and architecture impact of a change without systems visibility, which the record identifies as lacking.
- **Tool limitations:** ALM change-management tooling does not propagate impact automatically (Why insufficient), and version control across suppliers is described as incoherent (Evidence).
- **Process limitations:** Change control boards are slow (Why insufficient) and there is no authority to reject architecture-breaking changes (Root cause/Evidence).
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks for the frequency and cost of late changes per programme.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Rework and schedule slip are described qualitatively under Impact without a figure.
- **Downstream effects:** Rework, schedule slip, invalid test results, integration failures.
- **Existing solutions:** Change control boards, ALM change management (Polarion/Codebeamer).
- **Why insufficient:** CCBs are slow; tooling does not propagate impact automatically.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: automated change-impact propagation; timely and coherent distribution of updates to suppliers; systems visibility for cross-domain impact; and a decision route for architecture-breaking changes.
- **Automation feasibility:** Medium (change-impact analysis).
- **AI applicability:** Medium (impact prediction).
- **Human approval:** Required.
- **Confidence:** High.
- **Unanswered questions:** Frequency and cost of late changes per program; effectiveness of CCBs.

<a id="w1-006" name="w1-006"></a>
### W1-006 — Incomplete requirements handed to suppliers (assumption-driven development)

- **Domain:** System engineering / supplier management
- **Lifecycle stage:** System requirements and architecture
- **Problem:** OEMs provide high-level specs leaving suppliers to fill details based on assumptions; interactions between functions not specified.
- **Scenario:** An OEM specifies individual functions at a high level but does not specify how those functions interact. A Tier-1 supplier implements to the written requirements and fills the unspecified detail with assumptions. At integration, the unconsidered interactions appear and trigger redesign, rework and retest.
- **Who experiences:** OEM systems and requirements engineers issuing high-level specifications, and Tier-1/Tier-2 supplier engineers who fill in unspecified detail.
- **Root cause:** OEM capacity/time; unclear ownership of system-level requirements; inside-out component design.
- **Evidence/sources:** LinkedIn SE article: "Incomplete requirements: OEMs provide high-level specifications, leaving suppliers to fill in details based on assumptions." Root-cause example: OEM specified individual functions but not interactions; supplier implemented to written requirements; integration revealed unconsidered interactions.
- **Contributing factors:** OEM capacity/time constraints, unclear ownership of system-level requirements and inside-out component design (Root cause), together with unspecified function interactions (Problem).
- **Technical limitations:** Interactions between functions are not specified in the supplied requirements, so an implementation can meet the written requirements while system-level behaviour remains undefined.
- **Human skill limitations:** Implied competency gap: specifying system-level interactions and ownership at OEM level, and recognising which unspecified detail cannot safely be filled by supplier assumption.
- **Tool limitations:** Interface control documents are static and drift (Why insufficient); no mechanism is evidenced that checks whether interaction specification is complete — TODO(author): verify the tool-completeness dimension.
- **Process limitations:** Handoff relies on high-level OEM specifications with supplier assumption-filling, and ownership of system-level requirements is unclear (Problem/Root cause).
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks what share of integration defects trace to incomplete requirements versus implementation errors.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Redesign, rework, retest, launch slip and warranty cost are described qualitatively under Impact.
- **Downstream effects:** Integration becomes discovery; redesign, rework, retest; launch slip; warranty cost.
- **Existing solutions:** Systems engineering frameworks, MBSE, interface control documents (ICDs).
- **Why insufficient:** ICDs are static and drift; MBSE adoption low.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: clear ownership of system-level requirements including function interactions; keeping interface definitions current instead of static and drifting; and wider adoption of the cited systems-engineering/MBSE approaches.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Confidence:** High.
- **Unanswered questions:** What % of integration defects trace to incomplete requirements vs. implementation errors?

<a id="w1-007" name="w1-007"></a>
### W1-007 — Unstable interfaces and interface governance gaps

- **Domain:** System engineering / interface management
- **Lifecycle stage:** Architecture and integration
- **Problem:** Interface definitions ambiguous, allowing different interpretations; requirements/interfaces change mid-development; suppliers may not receive updates; no single source of truth for interfaces.
- **Scenario:** Several Tier-1 and Tier-2 teams implement against an ambiguous interface definition and interpret it differently, or a mid-development update does not reach every supplier. The mismatched interfaces surface at integration. Suppliers may also have over-engineered by providing oversized ECUs or redundant sensors against the uncertainty.
- **Who experiences:** OEM interface and systems engineers, Tier-1/Tier-2 supplier engineers implementing interfaces, and integration engineers who find the mismatches.
- **Root cause:** Distributed development by many teams; lack of interface governance authority; proprietary formats.
- **Evidence/sources:** LinkedIn SE article (unstable interfaces); OEM DATE paper (precise interface description prerequisite for integration; standardized BSW simplifies); SemiEngineering E/E architecture complexity.
- **Contributing factors:** Distributed development by many teams, lack of interface governance authority and proprietary formats (Root cause), together with mid-development changes that suppliers may not receive (Problem).
- **Technical limitations:** There is no single source of truth for interfaces (Problem), and AUTOSAR standardizes BSW rather than application interfaces (Why insufficient), leaving application interface semantics ambiguous.
- **Human skill limitations:** Implied competency gap: describing interfaces precisely enough for distributed teams to interpret them identically, which the Evidence identifies as a prerequisite for integration.
- **Tool limitations:** ARXML interface descriptions drift and interface control documents are not enforced (Why insufficient), and proprietary formats impede a shared definition (Root cause).
- **Process limitations:** Interface governance authority is lacking (Root cause) and suppliers may not receive interface updates during development (Problem).
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks how much over-engineering cost is attributable to interface uncertainty.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Over-engineering is described qualitatively under Impact without a cost figure.
- **Downstream effects:** Mismatched interfaces; integration failures; over-engineering (oversized ECUs, redundant sensors).
- **Existing solutions:** AUTOSAR standardized interfaces; ICDs; ARXML interface descriptions.
- **Why insufficient:** AUTOSAR standardizes BSW not application interfaces; ARXML drift; ICDs not enforced.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: an interface governance authority; a single source of truth for application interfaces; enforcement that interface descriptions stay current; and precise interface description as cited in Evidence.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Confidence:** High.
- **Unanswered questions:** How much over-engineering cost is attributable to interface uncertainty?

<a id="w1-008" name="w1-008"></a>
### W1-008 — Inconsistent architecture across suppliers/OEM

- **Domain:** System engineering / architecture
- **Lifecycle stage:** Architecture
- **Problem:** Suppliers develop to their own architectural vision, misaligned with OEM's evolving architecture; no shared system-level requirements; no architecture governance.
- **Scenario:** A Tier-1 supplier develops its component to its own architectural vision while the OEM architecture continues to evolve. No shared system-level requirements or architecture governance catches the misalignment early. Technical debt accumulates and surfaces as future cost growth.
- **Who experiences:** OEM architects and systems engineers, and Tier-1/Tier-2 supplier architects and engineers developing to their own architectural vision.
- **Root cause:** Lack of top-down architecture authority; late architecture definition; organisational silos.
- **Evidence/sources:** LinkedIn SE article; Winner & Maurer: "No authority to reject changes that break architecture"; technical debt accumulates.
- **Contributing factors:** Late architecture definition and organisational silos (Root cause), together with an OEM architecture that is still evolving while suppliers proceed (Problem).
- **Technical limitations:** No shared system-level requirements are evidenced against which a supplier-specific architecture can be checked for alignment with the OEM architecture (Problem).
- **Human skill limitations:** Implied competency gap: applying top-down architecture authority consistently across the OEM/supplier boundary; the record evidences silos and lack of authority rather than a measured skill level.
- **Tool limitations:** No tool mechanism is evidenced that enforces alignment of a supplier architecture with the evolving OEM architecture — TODO(author): verify the tool-support dimension.
- **Process limitations:** Architecture governance and top-down authority are lacking (Problem/Root cause), late architecture definition (Root cause), and review boards lack enforcement (Why insufficient).
- **Frequency/severity:** No quantified frequency or severity figure is evidenced in the source record — TODO(author): obtain one.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Future cost growth and technical debt are described qualitatively under Impact.
- **Downstream effects:** Technical debt, future cost growth, recalls.
- **Existing solutions:** Architecture review boards, MBSE, platform strategies.
- **Why insufficient:** Review boards lack enforcement; platforms are slow to evolve.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: top-down architecture authority with enforcement; shared system-level requirements; earlier architecture definition; and platform evolution that keeps pace with OEM architecture change.
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Low (judgement-heavy).
- **Human approval:** Required.
- **Confidence:** Medium–High.
- **Unanswered questions:** How is architecture authority structured in practice across OEMs?

<a id="w1-009" name="w1-009"></a>
### W1-009 — MBSE adoption barriers (cultural, skill, tool, governance)

- **Domain:** System engineering / MBSE
- **Lifecycle stage:** Architecture and design
- **Problem:** MBSE promised to replace document-centric engineering but adoption is limited by cultural resistance, modelling skill gaps, tool integration, model governance, and cost; only 22% of systems-engineering participants could cite a clear MBSE definition.
- **Scenario:** An OEM or Tier-1 systems team tries to replace document-centric engineering with MBSE. The models are treated as diagrams, modelling expertise and tool integration are limited, and model governance is immature. Document-centric silos, traceability gaps and rework continue.
- **Who experiences:** OEM and Tier-1/Tier-2 systems engineers and MBSE modellers/architects whose work still depends on document-centric artefacts.
- **Root cause:** Perception of MBSE as diagramming; lack of demonstrated ROI; training gaps; regulatory acceptance uncertainty.
- **Evidence/sources:** Purdue dissertation (Maheshwari): industry perceives MBSE as diagramming; skepticism about regulatory acceptance. SodiusWillert: resistance to change is primary challenge; workload perception. MDPI 2025: limited tool expertise and skilled personnel shortage. BusinessResearchInsights: 66% of enterprises rely on MBSE frameworks (market stat; verify). MG Tech Soft: legacy data, lack of modelling expertise, organisational resistance, tool integration, model governance, cross-functional adoption.
- **Contributing factors:** Cultural resistance and cost (Problem), legacy data, organisational resistance, tool integration, model governance and cross-functional adoption issues (Evidence).
- **Technical limitations:** Tool interoperability is still partial and SysML v2 migration carries cost (Why insufficient), while legacy data and immature model governance limit replacing document-centric artefacts (Evidence/Problem).
- **Human skill limitations:** Limited modelling expertise, training gaps and a skilled-personnel shortage are stated in Root cause and Evidence; no quantified shortage figure is asserted here.
- **Tool limitations:** Tool integration and interoperability remain partial (Problem/Why insufficient), including the cost of migrating to SysML v2.
- **Process limitations:** Model governance is immature and regulatory acceptance is uncertain (Problem/Root cause), so document-centric processes are not displaced (Impact).
- **Frequency/severity:** The record cites that only 22% of systems-engineering participants could cite a clear MBSE definition (Problem) and a 66% enterprise MBSE-framework market statistic flagged for verification (Evidence); no quantified prevalence of each adoption barrier in automotive programmes is evidenced — TODO(author): verify those figures and obtain automotive prevalence/severity.
- **Time/cost impact:** No quantified adoption or migration cost, or ROI figure, is evidenced in the source record — TODO(author): obtain one; cost and migration cost are described qualitatively (Problem/Why insufficient) and ROI is asked under Unanswered questions.
- **Downstream effects:** Continued document-centric silos; traceability gaps; rework.
- **Existing solutions:** Cameo/SysML tools, cloud MBSE, SysML v2 (2025 compatibility updates).
- **Why insufficient:** SysML v2 migration cost; cultural change slow; tool interoperability still partial.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: demonstrated ROI evidence; modelling training and expertise; tool integration and interoperability; model governance; and clarity on regulatory acceptance.
- **Automation feasibility:** Low (human change).
- **AI applicability:** Medium (model generation assistance).
- **Human approval:** Required.
- **Confidence:** Medium (market stats need verification).
- **Unanswered questions:** Actual MBSE adoption rate in automotive vs. aerospace; ROI evidence; SysML v2 uptake.

<a id="w1-010" name="w1-010"></a>
### W1-010 — Timing analysis and predictability unsolved for AUTOSAR

- **Domain:** System engineering / architecture / timing
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** Timing predictability and timing analysis remain largely unsolved for automotive/AUTOSAR software; AUTOSAR standard lacks timing aspects; cache effects complicate analysis; application timing depends on implementation details (ECU mapping, bus) that AUTOSAR abstracts away.
- **Scenario:** A Tier-1 supplier develops AUTOSAR software whose timing depends on its ECU mapping and bus. The AUTOSAR abstraction hides those implementation details and cache effects complicate analysis. The resulting timing estimate proves pessimistic or unsafe and a violation surfaces late.
- **Who experiences:** OEM and Tier-1/Tier-2 systems architects, AUTOSAR software and timing engineers, and integration/validation engineers.
- **Root cause:** Mismatch between industry requirements and academic timing analysis; high complexity; abstraction mismatch.
- **Evidence/sources:** TU Munich timing challenges paper (mediatum): timing analysis "important and still largely unsolved problem"; 80–100 ECUs in high-end cars; cache effects. TU Braunschweig: "AUTOSAR standard lacks aspects of timing and performance." AUTOSAR FO Timing Analysis TR (R24-11) documents use cases but acknowledges complexity. TUM paper: need for timing model bridging system and implementation.
- **Contributing factors:** Cache effects (Problem/Evidence), dependence of application timing on ECU mapping and bus (Problem), and high complexity with an industry/academic mismatch (Root cause).
- **Technical limitations:** The AUTOSAR standard lacks timing and performance aspects (Evidence) and abstracts away the ECU mapping and bus details on which application timing depends (Problem).
- **Human skill limitations:** Implied competency gap: bridging system-level and implementation-level timing models, a need the Evidence explicitly identifies.
- **Tool limitations:** Formal and probabilistic timing verification remain research-stage, are not integrated into standard toolchains and are not certified (Why insufficient).
- **Process limitations:** No integrated, certified timing-analysis step in the standard toolchain process is evidenced; research methods are not yet integrated (Why insufficient) — TODO(author): verify production timing-analysis process steps.
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one. The 80–100 ECUs in high-end cars (Evidence) is complexity context, and Unanswered questions asks how often violations surface in integration versus design.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Late timing violations are described qualitatively under Impact.
- **Downstream effects:** Unsafe timing estimates; pessimistic/unsafe estimations; late timing violations.
- **Existing solutions:** AUTOSAR timing extensions; formal timing verification research (KAIST); probabilistic timing analysis (HAL 2025).
- **Why insufficient:** Research-stage; not integrated into standard toolchains; not certified.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: a timing model bridging system and implementation levels (Evidence); integration of timing methods into standard toolchains with certification; and treatment of cache, mapping and bus effects within the analysis.
- **Automation feasibility:** Medium (tooling).
- **AI applicability:** Low–Medium.
- **Human approval:** Required.
- **Confidence:** High.
- **Unanswered questions:** How often do timing violations surface in integration vs. design? Adoption of AUTOSAR timing extensions?

<a id="w1-011" name="w1-011"></a>
### W1-011 — Variant explosion and configuration management

- **Domain:** System engineering / configuration management
- **Lifecycle stage:** Architecture, configuration, release
- **Problem:** Vehicle variants (hardware, software, region, regulation) explode combinatorially; ARXML variant management and binding are complex; configuration consistency across tools is fragile.
- **Scenario:** An OEM or Tier-1 configuration team binds variants across hardware, software, region and regulation for a product line. ARXML variation points are configured for one tool but consistency is not checked across tools, and noisy diffs hide real binding changes. Configuration errors, invalid test coverage or release delays follow.
- **Who experiences:** OEM platform and configuration engineers, and Tier-1/Tier-2 engineers who create, bind and release vehicle variants.
- **Root cause:** Product-line complexity; lack of integrated systems-platform engineering (Holsten 2023); ARXML variation points/binding complexity.
- **Evidence/sources:** Holsten et al. 2023 (E/E platforms): lack of concepts for integrated systems-platform engineering; variants split due to diverging requirements. AUTOSAR ARXML Serialization Rules: variant binding/variation points complexity. ARXML guide: tag reordering causes noisy diffs; sync with Simulink models.
- **Contributing factors:** Product-line complexity (Root cause), variants splitting due to diverging requirements (Evidence), and fragile configuration consistency across tools (Problem).
- **Technical limitations:** Variant binding and variation points in ARXML are complex (Root cause/Evidence) and configuration consistency across tools is fragile (Problem).
- **Human skill limitations:** Implied competency gap: integrated systems-platform engineering across variant dimensions; the record evidences a lack of concepts for it (Evidence) rather than a measured skill level.
- **Tool limitations:** Variant management is tool-specific with no cross-tool variant consistency checking (Why insufficient), and ARXML tag reordering causes noisy diffs (Evidence).
- **Process limitations:** No integrated systems-platform engineering approach is evidenced (Root cause/Evidence), so variant consistency is left to per-tool handling.
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks for the number of variants per platform in practice.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks for the quantified cost of variant management, and release delays are described qualitatively under Impact.
- **Downstream effects:** Configuration errors; invalid test coverage; release delays.
- **Existing solutions:** ARXML EvaluatedVariantSet/VariationPoint; MATLAB/Simulink AUTOSAR export; PLM variant management.
- **Why insufficient:** Tool-specific; no cross-tool variant consistency checking; noisy diffs impede review.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: integrated systems-platform engineering concepts; cross-tool variant consistency checking; and diff handling that makes binding changes reviewable despite tag reordering.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (variant consistency checks).
- **Human approval:** Required.
- **Confidence:** Medium.
- **Unanswered questions:** Quantified cost of variant management; number of variants per platform in practice.

<a id="w1-012" name="w1-012"></a>
### W1-012 — Requirements-driven rework cost and late defect discovery

- **Domain:** Cross-cutting
- **Lifecycle stage:** All
- **Problem:** Requirements-driven rework is the single largest rework category (35–45% of total rework cost); late changes multiply cost; re-planning overhead is invisible.
- **Scenario:** A requirement problem is discovered late, after downstream design and test work has been built on the earlier requirement. The Tier-1 supplier must re-plan and rework that downstream work, and the same pattern is described across the lifecycle. Cost overruns and schedule slip follow.
- **Who experiences:** OEM and Tier-1/Tier-2 requirements, systems, development and test engineers whose downstream work is reworked, across all lifecycle stages.
- **Root cause:** See [W1-001](W1_requirements_system.md#w1-001)/005/006.
- **Evidence/sources:** ReworkCost.com citing Capers Jones/Namcook Analytics: requirements-driven rework 35–45% of total rework cost across industries. General software rule: late changes cost far more than early (cost-of-change curve); automotive-specific quantification not found in this pass.
- **Contributing factors:** Upstream causes cross-referenced in Root cause: ambiguous requirements (W1-001), late and uncontrolled changes (W1-005) and incomplete requirements handed to suppliers (W1-006).
- **Technical limitations:** No separate technical-limitation mechanism beyond late changes multiplying cost and invisible re-planning overhead (Problem/Evidence) is evidenced in this record — TODO(author): verify the technical dimension.
- **Human skill limitations:** Re-planning overhead is described as invisible (Problem), implying limited visibility of downstream rework impact; no measured skill gap is evidenced — TODO(author): verify the human-skill dimension.
- **Tool limitations:** No tool limitation is explicitly evidenced in this record — TODO(author): verify the tool dimension, noting the upstream causes in W1-001, W1-005 and W1-006.
- **Process limitations:** Short cycles reduce cost per change but not change volume and conflict with hardware cycles (Existing solutions/Why insufficient), while re-planning overhead remains invisible (Problem).
- **Frequency/severity:** The record describes requirements-driven rework as the single largest rework category (Problem/Evidence); no count or frequency of rework events per programme is evidenced — TODO(author): obtain an automotive-specific frequency.
- **Time/cost impact:** Requirements-driven rework is 35–45% of total rework cost (Problem/Evidence), with the record caveats that the figure is cross-industry and not automotive-specific (Evidence/Confidence) — TODO(author): obtain an automotive-specific figure.
- **Downstream effects:** Cost overruns, schedule slip.
- **Existing solutions:** Agile/short cycles (reduces cost per change, not volume).
- **Why insufficient:** Agile conflicts with hardware cycles; volume of changes preserved/increased.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: reducing the volume of requirements-driven changes at their W1-001/W1-005/W1-006 causes; discovering requirement problems earlier; reconciling short cycles with hardware cycles; and making re-planning overhead visible.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Confidence:** Medium (figure is cross-industry, not automotive-specific).
- **Unanswered questions:** Automotive-specific rework percentages; cost-of-change multiplier in automotive.

<a id="w1-013" name="w1-013"></a>
### W1-013 — ARXML tool interoperability and configuration drift

- **Domain:** Configuration and engineering data management
- **Lifecycle stage:** Design, integration
- **Problem:** ARXML files are central but tools generate XML tags in different orders causing noisy diffs; interface definitions in ARXML drift from Simulink models; consistency/compatibility across tools and teams is hard.
- **Scenario:** A Tier-2 or Tier-1 supplier exchanges ARXML interface definitions with another team or tool. The receiving tool regenerates XML tags in a different order and the Simulink model has drifted from the ARXML definition. Reviewers face noisy diffs and the interface mismatch surfaces as an integration failure or handoff error.
- **Who experiences:** OEM and Tier-1/Tier-2 configuration, integration and software/model engineers who exchange and review ARXML and model artefacts.
- **Root cause:** No canonical serialization/enforcement; tool-specific generators; manual sync.
- **Evidence/sources:** ARXML guide (autosar.io): tag reordering; Simulink/ARXML sync; integration failures when interface definitions mismatch. ZipRecruiter ARXML challenges. DBC Utility blog: format confusion at handoffs.
- **Contributing factors:** Tool-specific generators, manual synchronisation and no canonical serialization enforcement (Root cause), together with format confusion at handoffs (Evidence).
- **Technical limitations:** Without canonical serialization, the same configuration can be written with different XML tag orders, and interface definitions can drift between ARXML and Simulink models (Problem/Root cause).
- **Human skill limitations:** Implied competency gap: reviewing cross-tool ARXML and model diffs for real interface changes amid tag-reordering noise, which the record describes as making review difficult.
- **Tool limitations:** Tool-specific generators do not all enforce the AUTOSAR serialization rules (Why insufficient), so ordering drift and noisy diffs persist.
- **Process limitations:** Synchronisation between ARXML and Simulink models is manual (Root cause) across tools and teams (Problem); no enforced canonicalisation step is evidenced — TODO(author): verify the enforced synchronisation step.
- **Frequency/severity:** No quantified frequency figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks for the rate of ARXML-related integration failures and tool compliance with serialization rules.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one.
- **Downstream effects:** Review difficulty; integration failures; handoff errors.
- **Existing solutions:** AUTOSAR serialization rules; MATLAB export.
- **Why insufficient:** Rules not enforced by all tools; drift persists.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: canonicalization and diff normalization; consistency checks between ARXML and models; and enforcement of the AUTOSAR serialization rules by all tools.
- **Automation feasibility:** High (canonicalization, diff normalization, consistency checks).
- **AI applicability:** Medium.
- **Human approval:** For safety-relevant config.
- **Confidence:** High.
- **Unanswered questions:** Rate of ARXML-related integration failures; tool compliance with serialization rules.

<a id="w1-014" name="w1-014"></a>
### W1-014 — Compliance overhead and standards fragmentation

- **Domain:** Standards/regulations
- **Lifecycle stage:** All
- **Problem:** ISO 26262, ASPICE, ISO/SAE 21434, ISO 21448 (SOTIF), ISO 24089, ISO/PAS 8800, UNECE R155/R156, MISRA create large documentation/evidence burden; overlap and cross-references are complex; ISO 26262 Ed.3 adds SOTIF/AI cross-references.
- **Scenario:** An OEM or Tier-1 team must assemble compliance evidence for one release against ISO 26262, ASPICE, ISO/SAE 21434, SOTIF and related standards. Overlapping scopes and cross-references must be mapped and tailored to OEM-specific interpretations. Administrative overhead slows the release and evidence gaps remain.
- **Who experiences:** OEM and Tier-1/Tier-2 compliance, safety, cybersecurity, systems and requirements engineers who assemble standards evidence.
- **Root cause:** Multiple standards with overlapping scopes; safety + cybersecurity + AI governance; OEM-specific interpretations.
- **Evidence/sources:** mgtechsoft compliance landscape; SRES ISO 26262 Ed.3 (cross-references to SOTIF, ISO/PAS 8800); Automotive IQ ISO 26262 guide; Tier-2/Tier-2.
- **Contributing factors:** Multiple standards with overlapping scopes covering safety, cybersecurity and AI governance (Root cause), OEM-specific interpretations (Root cause), and still-emerging AI governance (Why insufficient).
- **Technical limitations:** ISO 26262 Edition 3 cross-references to SOTIF and ISO/PAS 8800 (Evidence) make overlapping scopes complex to reconcile in a single evidence set (Problem).
- **Human skill limitations:** Implied competency gap: interpreting and tailoring several overlapping standards and OEM-specific interpretations for the same item; the record evidences interpretation complexity but no measured skill figure.
- **Tool limitations:** Integrated compliance tooling exists (Existing solutions) but overlap is not eliminated and tailoring remains organisation-specific (Why insufficient), so cross-standard mapping effort remains.
- **Process limitations:** Tailoring is organisation-specific (Why insufficient) and standard-specific assessments remain (Existing solutions), giving parallel evidence processes.
- **Frequency/severity:** Structural wherever the listed standards apply together (Problem); no quantified prevalence or severity figure is evidenced — TODO(author): obtain one.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one; Unanswered questions already asks what fraction of compliance effort is genuine safety work and for the cost of ASPICE assessments.
- **Downstream effects:** Administrative overhead; slower release; evidence gaps.
- **Existing solutions:** Integrated compliance tooling (Visure FMEA integration); ASPICE assessments.
- **Why insufficient:** Overlap not eliminated; tailoring is organisation-specific; AI governance emerging.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: cross-reference mapping between standards and evidence collection (see Automation feasibility); reducing redundant overlap while preserving genuine safety work; supporting organisation-specific tailoring; and maturation of AI governance guidance.
- **Automation feasibility:** Medium (evidence collection, cross-reference mapping).
- **AI applicability:** Medium (standards-aware assistants).
- **Human approval:** Mandatory.
- **Confidence:** Medium.
- **Unanswered questions:** What fraction of compliance effort is genuine safety work vs. avoidable overhead? Cost of ASPICE assessments?

<a id="w1-015" name="w1-015"></a>
### W1-015 — System engineering skill and workforce gaps

- **Domain:** Human skills
- **Lifecycle stage:** System engineering
- **Problem:** Shortage of systems engineers, MBSE modellers, requirements engineers; onboarding/training time; knowledge silos and single-person expertise; communication gaps between software/hardware/system teams.
- **Scenario:** An OEM or Tier-1 programme depends on a small number of systems, MBSE or requirements engineers. When that expertise is unavailable, or a new engineer is onboarding, teams work in knowledge silos. Software, hardware and system teams communicate poorly, and quality varies or work is delayed.
- **Who experiences:** OEM and Tier-1/Tier-2 systems engineers, MBSE modellers and requirements engineers, and the software, hardware and system teams dependent on them.
- **Root cause:** Education lags industry needs; high complexity; turnover.
- **Evidence/sources:** MDPI 2025 MBSE workforce competencies (limited tool expertise, skilled personnel shortage); LinkedIn SE article; Purdue dissertation.
- **Contributing factors:** Education lagging industry needs, high complexity and turnover (Root cause), together with knowledge silos and single-person expertise (Problem).
- **Technical limitations:** High complexity is stated as a root cause, but no separate technical-limitation mechanism is evidenced in this record — TODO(author): verify the technical dimension.
- **Human skill limitations:** Shortages of systems engineers, MBSE modellers and requirements engineers, limited tool expertise and long training time are stated in Problem, Evidence and Why insufficient; no quantified shortage figure is asserted here — TODO(author): obtain a quantified figure if one is required.
- **Tool limitations:** No tool-limitation mechanism is explicitly evidenced beyond limited tool expertise (Evidence) — TODO(author): verify the tool dimension.
- **Process limitations:** Onboarding and training take years while industry changes faster than curricula (Problem/Why insufficient), and single-person expertise creates dependency described under Impact.
- **Frequency/severity:** No quantified frequency or severity figure is evidenced — TODO(author): obtain one; Unanswered questions already asks for the quantified shortage, training time and turnover impact.
- **Time/cost impact:** No quantified time/cost figure is evidenced — TODO(author): obtain one. Onboarding/training time and delays are described qualitatively (Problem/Impact).
- **Downstream effects:** Dependency on individuals; quality variance; delays.
- **Existing solutions:** Training programs, certifications.
- **Why insufficient:** Training takes years; industry changes faster than curricula.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: shortening time-to-competence; updating curricula faster than industry change; capturing knowledge so expertise is not single-person dependent (see AI applicability); and bridging software/hardware/system communication gaps.
- **Automation feasibility:** Low (human judgement).
- **AI applicability:** Medium (assistants, knowledge capture).
- **Human approval:** Required.
- **Confidence:** Medium.
- **Unanswered questions:** Quantified shortage; training time; turnover impact.

<a id="w1-016" name="w1-016"></a>
### W1-016 — Transition to zonal/centralised architecture: new engineering challenges

- **Domain:** System engineering / architecture
- **Lifecycle stage:** Architecture, integration, validation
- **Problem:** Shift from distributed ECUs to zonal/centralised HPC introduces mixed-criticality integration on shared compute, resource allocation/scheduling, redundancy/fault tolerance, thermal/power management, cybersecurity, and supplier ecosystem disruption; "thinking vs acting" separation.
- **Scenario:** An OEM consolidates functions from distributed ECUs onto zonal or centralised HPC compute and a Tier-1 supplier takes on the shared-compute work. Mixed-criticality workloads must share resources under thermal and power limits, with redundancy for the new single points of failure. Validation complexity rises and the supplier relationship must be renegotiated.
- **Who experiences:** OEM E/E and system architects, Tier-1 suppliers delivering zonal/centralised compute, and Tier-2 suppliers affected by the supplier ecosystem disruption in Problem.
- **Root cause:** Consolidation of functions onto fewer powerful computers; need for virtualisation; new failure modes (single point of failure).
- **Evidence/sources:** Tier-2 2025 (redundancy critical; heat/power; single processor failure risk); Accelerat 2025 (mixed-criticality integration, cybersecurity, runtime reliability); Frontiers 2025 (resource allocation, scheduling); ArXiv 2412.01840 (heat management, ECU integration, cybersecurity); Tier-1 (thinking/acting separation); Tier-2 2026 market outlook (zonal/central computing).
- **Contributing factors:** Consolidation of functions onto fewer, more powerful computers, the need for virtualisation and new single-point-of-failure modes (Root cause).
- **Technical limitations:** Mixed-criticality integration on shared compute requires resource allocation and scheduling, redundancy and fault tolerance, and thermal/power management (Problem/Evidence); virtualisation adds overhead and SOA portability is limited (Why insufficient).
- **Human skill limitations:** Implied competency gap: engineering mixed-criticality, virtualisation and redundancy on consolidated compute; the record evidences these new challenge areas but no measured skill level.
- **Tool limitations:** No specific tool limitation is evidenced beyond virtualisation overhead and limited SOA portability (Why insufficient) — TODO(author): verify the tool dimension.
- **Process limitations:** Supplier ecosystem disruption and renegotiation (Problem/Impact) under evolving standards (Why insufficient) shape the transition; no standard transition process is evidenced — TODO(author): verify the process dimension.
- **Frequency/severity:** No quantified frequency figure is evidenced — TODO(author): obtain one; Unanswered questions already asks for failure rates of consolidated compute.
- **Time/cost impact:** No quantified time/cost figure is evidenced — TODO(author): obtain one. Cost, validation complexity and supplier renegotiation are described qualitatively (Impact), and Unanswered questions asks for the cost of redundancy.
- **Downstream effects:** New failure modes; cost; validation complexity; supplier renegotiation.
- **Existing solutions:** Virtualisation, hypervisors, zonal ECUs, service-oriented architecture (SOA).
- **Why insufficient:** Virtualisation overhead; SOA portability limited (Tieto 2025: apps still platform-specific); standards evolving.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: reducing virtualisation overhead; improving SOA portability; redundancy and fault-tolerance design for consolidated compute; resource, scheduling, thermal and power methods for shared compute; and standards maturation.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Confidence:** Medium–High.
- **Unanswered questions:** Failure rates of consolidated compute; cost of redundancy; maturity of automotive virtualisation.

<a id="w1-017" name="w1-017"></a>
### W1-017 — Architecture consistency and change management without systems visibility

- **Domain:** System engineering / change management
- **Lifecycle stage:** Architecture
- **Problem:** Change requests ignore cross-domain impacts; system-level requirements not updated after changes; incoherent version control across suppliers; assumption-based updates without verification; no authority to reject architecture-breaking changes.
- **Scenario:** A change request is raised against one part of the system without visibility of its cross-domain impact. Dependencies are buried in disconnected legacy tools, so the system-level requirement is not updated and version control across suppliers is incoherent. Late integration errors, redundant tests and schedule slip follow.
- **Who experiences:** OEM architecture, systems and change-management engineers, Tier-1/Tier-2 supplier engineers, and test engineers performing redundant tests.
- **Root cause:** Lack of systems visibility; no single source of truth; distributed ownership.
- **Evidence/sources:** LinkedIn SE article (Winner & Maurer): change management without systems visibility is major source of instability; list of problems. Spread.ai 2025: dependencies buried in disconnected legacy tools; change impacts unclear; redundant tests.
- **Contributing factors:** Distributed ownership and lack of systems visibility (Root cause), dependencies buried in disconnected legacy tools (Evidence), and incoherent version control across suppliers (Problem).
- **Technical limitations:** There is no single source of truth and no end-to-end dependency graph (Root cause/Why insufficient), so cross-domain change impact cannot be derived from a unified representation.
- **Human skill limitations:** Implied competency gap: judging cross-domain and architecture-breaking impact of a change; the record evidences lack of systems visibility rather than a measured skill level.
- **Tool limitations:** PLM, ALM and digital-thread tools are siloed (Why insufficient) and dependencies are buried in disconnected legacy tools (Evidence).
- **Process limitations:** There is no authority to reject architecture-breaking changes and updates are assumption-based without verification (Problem), under distributed ownership (Root cause).
- **Frequency/severity:** No quantified frequency or severity figure is evidenced in the source record — TODO(author): obtain one.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Schedule slip and cost overruns are described qualitatively under Impact.
- **Downstream effects:** Late integration errors; schedule slip; cost overruns.
- **Existing solutions:** PLM, ALM, digital thread initiatives.
- **Why insufficient:** Tools are siloed; no end-to-end dependency graph.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: end-to-end dependency graph and systems visibility; a single source of truth with coherent version control across suppliers; automated change-impact analysis (see Automation feasibility); and authority to reject architecture-breaking changes.
- **Automation feasibility:** Medium–High (dependency graph, change-impact analysis).
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Confidence:** Medium.
- **Unanswered questions:** Adoption and effectiveness of digital-thread initiatives.

<a id="w1-018" name="w1-018"></a>
### W1-018 — Network architecture and timing of communication (bus/Ethernet)

- **Domain:** System engineering / network
- **Lifecycle stage:** Architecture, integration
- **Problem:** Integrating new networks (Ethernet) into legacy multi-bus architectures; timing constraints across distributed ECUs; function-based vs ECU-based timing constraints; gateway design.
- **Scenario:** An OEM or Tier-1 team integrates Ethernet into a legacy multi-bus network spanning many distributed ECUs. A function-based timing constraint is not captured at ECU level in AUTOSAR and the gateway becomes a bottleneck. Timing violations and network congestion surface during integration.
- **Who experiences:** OEM network and system architects/designers, Tier-1/Tier-2 ECU and network supplier engineers, and integration engineers.
- **Root cause:** Heterogeneous legacy networks; distributed development by many teams; timing constraints not captured in AUTOSAR.
- **Evidence/sources:** AUTOSAR FO Timing Analysis TR; DATE 2009 timing paper (FlexRay scheduling); TUM timing paper.
- **Contributing factors:** Heterogeneous legacy networks and distributed development by many teams (Root cause), together with function-based versus ECU-based timing constraints and gateway design (Problem).
- **Technical limitations:** Timing constraints across distributed ECUs are not captured in AUTOSAR (Root cause), so function-based and ECU-based timing constraints must be reconciled at gateway and network level (Problem).
- **Human skill limitations:** Implied competency gap: designing network timing across legacy multi-bus and Ethernet segments and between function and ECU levels; the record evidences distributed teams and unsolved analysis rather than a measured skill level.
- **Tool limitations:** Despite AUTOSAR communication stacks, timing extensions and network simulation (Existing solutions), timing analysis remains unsolved and gateways bottleneck (Why insufficient).
- **Process limitations:** No enforced step that captures function-based timing constraints into AUTOSAR/network design before integration is evidenced — TODO(author): verify the process dimension.
- **Frequency/severity:** Structural wherever new networks are integrated into legacy multi-bus architectures (Problem); no quantified prevalence figure is evidenced — TODO(author): obtain one; Unanswered questions already asks for the prevalence of network timing violations in production.
- **Time/cost impact:** No quantified time/cost figure is evidenced in the source record — TODO(author): obtain one. Integration delays are described qualitatively under Impact.
- **Downstream effects:** Timing violations; network congestion; integration delays.
- **Existing solutions:** AUTOSAR communication stacks; timing extensions; network simulation.
- **Why insufficient:** Timing analysis unsolved; gateway bottlenecks.
- **Potential improvements:** Areas derived from Root cause and Why insufficient above: capturing timing constraints in AUTOSAR at function and ECU level; integrating unsolved timing analysis into the design flow; gateway design that removes bottlenecks; and Ethernet/legacy multi-bus integration methods.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** Required.
- **Confidence:** Medium.
- **Unanswered questions:** Prevalence of network timing violations in production.

<a id="w1-019" name="w1-019"></a>
### W1-019 — Requirement duplication and inconsistency between parallel safety and cybersecurity analyses

- **Domain:** Requirements engineering / functional safety and cybersecurity interface
- **Lifecycle stage:** Concept phase (item definition, hazard/threat analysis, safety and cybersecurity concepts)
- **Problem description:** Functional safety analysis (HARA, under ISO 26262) and cybersecurity analysis (TARA, under ISO/SAE 21434) are typically run by different teams, with different methods, scopes and risk scales, yet both produce requirements on the same item elements. The result is duplicated requirements for the same scenario, mutual inconsistency between the two requirement sets, and safety/cybersecurity requirements that are allocated to elements late or stated in a form that is not testable. Safety and cybersecurity requirements are largely non-functional constraints on behaviour under failure or attack, so if the functional/non-functional distinction and the allocation to a responsible element are not made early, downstream teams cannot verify them and contradictions surface only at integration or assessment.
- **Actual engineering scenario:** A safety team runs a HARA centred on item functions and malfunctions, while a cybersecurity team runs a TARA centred on assets and attack paths for the same item, starting from separate item/asset definitions. The safety concept allocates redundant monitoring requirements to an element; the cybersecurity concept, aiming to minimise the assets at risk on that same element, restricts its exposed interfaces. Overlapping loss scenarios receive different identifiers and non-comparable ratings (safety integrity level vs. security risk level), and near-duplicate requirements accumulate in different requirement sets. The conflict is discovered late, when neither requirement can be verified as written because the element allocation and the intended constraint were never jointly fixed.
- **Who experiences:** Functional safety engineers, cybersecurity engineers, systems architects, requirements engineers at OEM and Tier-1 level, and assessors reviewing both concepts.
- **Root cause:** Organisational and methodological separation: HARA focuses on item functions whereas TARA addresses cybersecurity assets, which prevents alignment; concept development then lacks significant synergies because the two analyses start from differing inputs and distinct scopes. Limited information sharing between the teams leads to duplication of effort and conflicting information, and differing analytical methods make the results hard to harmonise.
- **Contributing factors:** Separate item/asset identification in the two analyses; different risk parameters and rating scales; both standards still require their own work products for independent submissions, so some parallel documentation is mandated rather than accidental; cybersecurity engineering being layered onto safety-centric processes (see [W1-014](W1_requirements_system.md#w1-014)).
- **Technical limitations:** No widely adopted unified model that represents functions, assets, hazards and threats on the same elements; risk levels from the two analyses are not directly comparable without an explicit mapping; requirements written as intended solutions rather than testable constraints cannot be verified against the allocated element.
- **Human skill limitations:** Shortage of engineers competent in both functional safety and cybersecurity; conflicts are recognised only if reviewers from both disciplines examine the same artefacts.
- **Tool limitations:** Requirements and modelling tools store the two requirement sets in separate silos; cross-set duplicate/conflict detection is not a standard feature, and a shared item definition is not enforced.
- **Process limitations:** Parallel processes with separate reviews and sign-offs; no mandatory joint concept review where allocation, duplication and conflicts must be resolved before downstream decomposition.
- **Frequency/severity:** Structural wherever ISO 26262 and ISO/SAE 21434 both apply to the same item and are executed by separate teams; prevalence and cost are not quantified in the sources reviewed.
- **Time/cost impact:** Not quantified in the sources reviewed. The cited literature argues that identifying safety and security requirements early (concept phase) avoids costly rework when design flaws are discovered later, implying that late discovery of duplicated/contradictory requirements is expensive.
- **Downstream effects:** Duplicated verification effort; contradictory requirements passed to Tier-1/Tier-2 suppliers; untestable requirements; late concept rework and assessment findings when the safety and cybersecurity concepts are first reviewed together.
- **Existing solutions:** Safety/security co-analysis approaches that merge hazard and threat analysis into one process with a unified risk assessment mapped to both the safety integrity level and the security risk level; model-based methods that integrate both concepts in a single concept-phase method in a systems-modelling environment, with a shared item definition and explicit allocation of each requirement to item elements.
- **Why insufficient:** The proposed methods are research-stage and validated on example systems rather than production programmes; they are confined to the concept phase; separate standard-mandated work products remain necessary, limiting how much duplication can be removed; a unified risk matrix is a reference that different teams may tailor differently, so harmonisation is not automatic.
- **Potential improvement areas:** Shared item definition covering both functions and assets; synchronised information flow between the two analyses from the start; explicit duplicate/conflict detection across the two requirement sets; early allocation of every safety and cybersecurity requirement to a responsible element, stated as a testable constraint with its functional or non-functional nature made explicit; a maintained mapping between the two risk scales.
- **Automation feasibility:** Medium for duplicate detection, cross-set linking and allocation-completeness checks; low for resolving genuine conflicts, which require engineering judgement.
- **AI applicability:** Medium for clustering near-duplicate requirements and flagging candidate conflicts for human review; low for autonomous resolution or sign-off of safety/security requirements.
- **Human approval requirements:** High — conflicts, allocations and risk ratings for safety- and security-relevant requirements require approval by the responsible safety and cybersecurity engineers.
- **Evidence/sources:**
  - Li et al., "Complying with ISO 26262 and ISO/SAE 21434: A Safety and Security Co-Analysis Method for Intelligent Connected Vehicle," *Sensors* 2024, 24(6), 1848 (published 13 March 2024). https://www.mdpi.com/1424-8220/24/6/1848 — also available via PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC10975927/
  - Nolte et al., "Designing a Method for Identifying Functional Safety and Cybersecurity Requirements Utilizing Model-Based Systems Engineering," *Applied System Innovation* 2025, 8(2), 45 (published 31 March 2025). https://www.mdpi.com/2571-5577/8/2/45
  - TODO(author): A source described as an MDPI *Systems* HARA/TARA conflict paper dated 2024-12-20 could not be verified (no matching article found in that journal on that date); confirm the intended citation before relying on it. The two sources above were verified directly and cover the same problem.
- **Related records:** [W1-020](W1_requirements_system.md#w1-020) (conflict resolution in the combined concept); [W1-014](W1_requirements_system.md#w1-014) (standards fragmentation and compliance overlap); [W4-011](W4_toolchain_standards.md#w4-011) (ISO 26262 documentation overhead); [W4-014](W4_toolchain_standards.md#w4-014) (ISO/SAE 21434 integration cost, parallel requirement sets).
- **Confidence:** Medium-High for the problem mechanism (two independent peer-reviewed method papers describe the same duplication/conflict pattern); Medium for prevalence and cost, which remain unquantified.
- **Unanswered questions:** How prevalent are duplicated/contradictory safety and cybersecurity requirements in production programmes, and what do they cost? How often are conflicts detected at concept review versus integration or assessment? Has any co-analysis method been validated in production, and with what measured benefit? Who owns the trade-off decision when the two concepts conflict?

<a id="w1-020" name="w1-020"></a>
### W1-020 — Safety and cybersecurity requirement conflicts are not resolved by independent sign-off (fail-safe vs. fail-secure, encryption latency vs. hard-real-time)

- **Domain:** Requirements engineering / functional safety and cybersecurity interface
- **Lifecycle stage:** Concept phase through technical concept (safety and cybersecurity concepts, requirement allocation, timing budgeting)
- **Problem description:** Safety and cybersecurity requirements on the same function can pull in opposite directions, yet they are typically reviewed and signed off independently. Characteristic tensions include: reacting to a fault by entering a safe state (fail-safe behaviour, e.g. shutting down, degrading or ignoring inputs) versus refusing unauthorised or unauthenticated interaction (fail-secure behaviour, e.g. keeping control locked down); adding redundancy and monitoring for safety versus minimising exposed assets and interfaces for security; and adding encryption/authentication for security versus meeting hard-real-time latency deadlines for safety functions. Without a combined concept and an explicit, recorded resolution of each conflict, each discipline can sign off its own requirements while the combined design satisfies neither.
- **Actual engineering scenario:** A control function must react within a strict deadline and enter a safe state when communication is lost or implausible. The cybersecurity concept requires authenticated, encrypted communication on the same path. On loss of valid communication the two concepts demand opposite reactions — degrade to the safe state promptly, or refuse all unauthenticated commands and stay locked down — and the cryptographic processing adds latency and jitter that the timing budget for the safety reaction cannot absorb. Safety and cybersecurity reviews each pass their own requirement set; the contradiction and the missed deadline emerge only when the combined concept is integrated or tested.
- **Who experiences:** Functional safety engineers, cybersecurity engineers, systems architects, timing/responsiveness engineers, and assessors of the combined concept at OEM and Tier-1 level.
- **Root cause:** Safety and security objectives are optimised separately: safety and security often conflict and require prioritisation strategies, consistency between objectives must be actively ensured, and ISO/SAE 21434 has little focus on safety interfaces, so the safety consequences of security mechanisms (and vice versa) are not systematically considered. Integrated processing can resolve such conflicts, but only if the trade-off is recognised and decided explicitly rather than left to parallel sign-off.
- **Contributing factors:** Separate teams, methods and risk scales (see [W1-019](W1_requirements_system.md#w1-019)); security mechanisms specified without a timing/latency budget shared with the safety concept; no conflict register or prioritisation rationale carried through the concept; integrity levels from ASIL-A to ASIL-D implications applied per discipline rather than jointly on the conflicting function ([W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)..[W7-004](W7_asil_mixed_criticality_multicore.md#w7-004)).
- **Technical limitations:** Hard-real-time budgets leave little room that can be traded against added cryptographic latency; fail-safe and fail-secure reactions are mutually exclusive for a given fault/attack stimulus unless a priority is defined per situation; unified risk rating does not by itself decide which requirement yields in a concrete conflict.
- **Human skill limitations:** Engineers competent in both safety and cybersecurity — able to judge, for example, when refusing commands is itself the unsafe reaction — are scarce; each discipline tends to optimise its own objectives.
- **Tool limitations:** Timing analysis and security analysis are performed in separate tools/models; there is no standard mechanism to check a security mechanism's latency against the safety timing budget or to trace a resolved conflict into both requirement sets.
- **Process limitations:** Independent review and sign-off per discipline; no mandatory combined concept review with an explicit conflict-resolution record; the overlap of compliance evidence for the two standards adds documentation burden without forcing joint decisions (see [W4-011](W4_toolchain_standards.md#w4-011) and [W4-014](W4_toolchain_standards.md#w4-014)).
- **Frequency/severity:** Structural wherever safety-related functions gain cybersecurity mechanisms (authenticated/encrypted communication, secure update paths) under tight real-time constraints; the frequency of unresolved conflicts in production programmes is not quantified in the sources reviewed.
- **Time/cost impact:** Not quantified in the sources reviewed. One cited analysis gives complex encryption increasing latency as the illustrative trade-off, and both cited works motivate early, combined handling precisely to avoid late concept rework; no production cost figures are reported.
- **Downstream effects:** Late redesign of the communication or reaction concept; missed deadlines or weakened security mechanisms introduced to recover timing; assessment findings because neither concept alone evidences the combined behaviour; risk that fail-safe or fail-secure behaviour is undefined for combined fault-plus-attack scenarios.
- **Existing solutions:** Combined safety/security co-analysis with a unified risk assessment mapped to both rating scales; integrated model-based concept methods that evaluate safety and security requirements together and require conflicts to be addressed during concept development; both cited works propose such combined handling for the concept phase, including an autonomous emergency braking case in one of them.
- **Why insufficient:** The approaches are concept-phase methods validated on examples, not production evidence; they presuppose common responsibility and availability of data for both disciplines; they do not remove the need for separate standard-mandated work products and independent submissions; and a shared risk rating still leaves the per-conflict prioritisation decision to the engineers.
- **Potential improvement areas:** Combined safety+cybersecurity concept with a single conflict register recording each tension, the prioritisation rationale and the resulting requirement changes; per-situation priority rules between safe-state and locked-down reactions; shared budgets that allocate latency/timing headroom to security mechanisms at concept time; joint sign-off of the combined concept in addition to discipline sign-offs, with traceability from each resolved conflict into both requirement sets and their ASIL/security-level implications.
- **Automation feasibility:** Medium for detecting candidate conflicts (shared elements, shared communication paths, timing-budget violations) and for checking latency budgets; low for deciding the resolution, which is a safety/security judgement.
- **AI applicability:** Medium for flagging potential conflicts and drafting resolution options for review; low for autonomous resolution or approval of safety/security trade-offs.
- **Human approval requirements:** High — every conflict resolution affecting safety or security requirements requires explicit approval by the responsible safety and cybersecurity engineers; independent sign-off alone is the failure mode this record describes.
- **Evidence/sources:**
  - Li et al., "Complying with ISO 26262 and ISO/SAE 21434: A Safety and Security Co-Analysis Method for Intelligent Connected Vehicle," *Sensors* 2024, 24(6), 1848 (published 13 March 2024). https://www.mdpi.com/1424-8220/24/6/1848 — also available via PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC10975927/
  - Nolte et al., "Designing a Method for Identifying Functional Safety and Cybersecurity Requirements Utilizing Model-Based Systems Engineering," *Applied System Innovation* 2025, 8(2), 45 (published 31 March 2025). https://www.mdpi.com/2571-5577/8/2/45
  - TODO(author): A source described as an MDPI *Systems* HARA/TARA conflict paper dated 2024-12-20 could not be verified (no matching article found in that journal on that date); confirm the intended citation before relying on it. The two sources above were verified directly and cover the same problem.
- **Related records:** [W1-019](W1_requirements_system.md#w1-019) (duplication/inconsistency feeding unresolved conflicts); [W4-011](W4_toolchain_standards.md#w4-011) (ISO 26262 documentation/process overhead); [W4-014](W4_toolchain_standards.md#w4-014) (ISO/SAE 21434 integration cost and parallel processes); [W7-001](W7_asil_mixed_criticality_multicore.md#w7-001)/[W7-002](W7_asil_mixed_criticality_multicore.md#w7-002)/[W7-003](W7_asil_mixed_criticality_multicore.md#w7-003)/[W7-004](W7_asil_mixed_criticality_multicore.md#w7-004) (per-ASIL design, process, testing and evidence implications that a combined concept must still satisfy).
- **Confidence:** Medium-High for the existence of the conflict classes (encryption latency vs. responsiveness trade-off and redundancy vs. asset-minimisation tension are stated in the verified sources); Medium for how frequently they remain unresolved in production, which is unquantified. The fail-safe/fail-secure framing is used as the general form of the reaction-priority tension and is not attributed to a specific quantified finding in the sources.
- **Unanswered questions:** How often are safety/security conflicts resolved late in production programmes, and at what cost? What latency/timing overhead do security mechanisms actually add on production ECUs, and how is it budgeted? Are there accepted per-function patterns for fail-safe vs. fail-secure priority, and how do assessors expect combined-concept evidence to be structured? Has combined-concept handling been validated beyond example systems?

---

## 3. Cross-Cutting Observations

1. **Requirements and architecture problems are coupled**: incomplete requirements + no system-level architecture + no interface governance = integration as discovery (LinkedIn SE root-cause example).
2. **Tool fragmentation is a root cause, not just a symptom**: ALM tools store artifacts but do not enforce semantic consistency; cross-tool links are brittle; ARXML serialization is not canonical.
3. **Compliance is both genuine safety work and avoidable overhead**; the boundary is organisation-specific and poorly measured.
4. **MBSE is the proposed cure but is itself blocked** by culture, skills, tooling, and governance.
5. **Timing analysis is a safety-relevant unsolved problem** that underpins the zonal/centralised transition.
6. **ML/AI introduces new RE categories** (data, ODD, monitors) that classic RE and traceability do not cover.

---

## 4. Evidence and Source Index (selected)

- Liebel et al. 2018, Requirements Eng 23(1):145–167 — organisation/communication problems in automotive RE.
- Habibullah et al. 2024, Requirements Eng 29:25–48 — automotive perception systems RE interview study.
- Wang et al. 2026, arXiv:2607.05632 (ASE 2026) — stakeholder vs product requirements empirical study (Tier-1, 8,082 SHRQ / 5,870 PRQ).
- Broy, "Challenges in Automotive Software Engineering," ICSE (TU Munich).
- TU Munich timing challenges paper (mediatum 1197943).
- TU Braunschweig, "The Need of a Timing Model for the AUTOSAR software."
- AUTOSAR FO Timing Analysis TR (R24-11).
- Holsten et al. 2023, E/E platforms in automotive industry.
- Maheshwari (Purdue dissertation), industrial MBSE adoption challenges.
- MDPI 2025, MBSE workforce competencies.
- SodiusWillert, MBSE challenges.
- MG Tech Soft, MBSE guide and compliance landscape.
- Tier-2 2025, Accelerat 2025, Frontiers 2025, ArXiv 2412.01840 — zonal/centralised architecture challenges.
- Spread.ai 2025 — SDV execution gap.
- ReworkCost.com / Capers Jones — requirements-driven rework 35–45% (cross-industry).
- AUTOSAR ARXML Serialization Rules; autosar.io ARXML guide; DBC Utility blog.
- SRES ISO 26262 Ed.3; Automotive IQ ISO 26262 guide.

---

## 5. Unanswered Research Questions (consolidated)

1. What is the actual density and correctness of trace links in production automotive programs?
2. What fraction of integration defects trace to incomplete/ambiguous requirements vs. implementation?
3. What is the automotive-specific cost-of-change multiplier (early vs. late requirement change)?
4. What is the real MBSE adoption rate and demonstrated ROI in automotive vs. aerospace?
5. How often do timing violations surface in production (design vs. integration)?
6. What fraction of compliance effort is genuine safety work vs. avoidable overhead?
7. How are architecture authority and interface governance structured across OEMs?
8. What is the failure rate and cost of consolidated (zonal/centralised) compute?
9. How do OEMs currently specify training-data and ODD requirements for ML components?
10. What is the effectiveness of change control boards in automotive programs?

---

## 6. Limitations of This Workstream

- Numerical figures (35–45% rework; 66% MBSE adoption; 22% MBSE definition) are from secondary/cross-industry or market sources and are not automotive-specific verified data.
- No direct access to OEM proprietary data; findings rely on published studies, vendor blogs, and open papers.
- Tool-specific claims reflect vendor positioning; treat as indicative.
- Some sources are vendor marketing; contradictory evidence not fully resolved.
- Tier 2 (Verify) depth; Tier 3 (Auditor) would require full pagination of all sources and additional independent verification.
---

*End of W1 report.*

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

