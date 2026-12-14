---
id: automotive_ai_regulation
title: "Automotive AI regulation and safety"
type: concept
summary: "This note covers AI used in road vehicles where failure or performance limitation can contribute to a hazard: ADAS/automated driving perception, sensor"
layer: safety
tags: [safety/iso26262, safety/sotif, cybersecurity/iso21434, standards/iso8800, cybersecurity/unece-r155]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Automotive AI regulation and safety

> Research summary only, not legal advice. Summaries are paraphrased at catalogue/abstract and regulatory-text level from official sources; licensed standard texts were not reproduced. Clause-level mapping requires the full published texts.

## Scope

This note covers AI used in road vehicles where failure or performance limitation can contribute to a hazard: ADAS/automated driving perception, sensor fusion, prediction, planning/decision-making and vehicle control; embedded trained models, AI accelerators, runtime software and calibration data, including suppliers' pre-existing components; and lifecycle activities — data collection/curation, training, verification and validation (V&V), release, field monitoring, retraining/model updates, incident analysis, decommissioning. Cross-cutting concerns: safety cases, traceability/explainability, human oversight (driver supervision, fallback-ready user, remote assistance), operational design domain (ODD), data governance, cybersecurity of pipelines/update paths, and failure analysis.

The central difficulty is that the established instruments were each written for a narrower risk class — malfunctioning electrical/electronic (E/E) behaviour, functional insufficiency, cybersecurity, or software updating — whereas learned components can exhibit all of these at once, and can change behaviour through data or model weights rather than through a conventional code change alone.

Out of scope here: non-safety AI (e.g. infotainment/recommendation) except where it shares ECUs, data, or update paths with safety functions; non-road machinery/aviation/medical AI regimes; and jurisdiction-specific automated-driving permits. Where such AI touches a safety-related E/E system, the boundary decision in the allocation sections below still applies.

## Binding regulation vs voluntary standards

| Instrument | Legal character | Risk class primarily addressed |
|---|---|---|
| ISO 26262 series | Voluntary International Standard (ISO) | Hazards from malfunctioning E/E behaviour |
| ISO 21448 | Voluntary International Standard (ISO) | Functional insufficiencies of intended functionality (SOTIF) |
| ISO/SAE 21434 | Voluntary joint ISO/SAE International Standard | Cybersecurity engineering risk management |
| ISO 24089 | Voluntary International Standard (ISO) | Software update engineering |
| UNECE R155 | Binding UN Regulation under the 1958 Agreement where applied/transposed | Vehicle cybersecurity and Cyber Security Management System (CSMS), via type approval |
| UNECE R156 | Binding UN Regulation under the 1958 Agreement where applied/transposed | Software update processes and Software Update Management System (SUMS), via type approval |
| ISO/PAS 8800:2024 | Voluntary Publicly Available Specification (PAS) — published, **not** a full International Standard | AI-specific safety of in-vehicle AI elements, primarily machine learning |

UNECE describes R155/R156 as the first internationally harmonised, binding norms for vehicle cybersecurity and software updates, enforced through audit by approval authorities/technical services before market placement ([UNECE press release](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles)). ISO documents create no type-approval mechanism by themselves; they become obligatory in practice only where a regulation, contract, or customer requirement references them.

## Standards relationship

### ISO 26262 — Functional safety

- **Identifier/title:** ISO 26262 series, *Road vehicles — Functional safety* (Part 1: Vocabulary through Part 10 guidelines; Part 12 for motorcycles) ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html)).
- **Issuer/status:** ISO/TC 22/SC 32. Second edition published 2018-12; ISO lists the 2018 parts as published and to be revised, with draft revisions (ISO/DIS 26262-*n*) under development.
- **Scope:** Safety-related systems including E/E systems in series-production road vehicles (excluding mopeds). It addresses hazards caused by malfunctioning behaviour, including interaction between systems, and does **not** address nominal performance ([ISO 26262-1:2018](https://www.iso.org/standard/68383.html)).
- **Requirements (summary):** A risk-based safety lifecycle (management, concept, development, production, operation, service, decommissioning), Automotive Safety Integrity Levels (ASILs) to scale rigour, and processes for requirements, design, implementation, verification, validation and confirmation. Supporting processes cover configuration/change management, documentation management, software-tool confidence, and verification ([ISO 26262-8:2018](https://www.iso.org/standard/68390.html)).
- **Enforcement:** None in the document itself; applied via OEM/supplier contracts and safety-assessment practice.
- **AI compliance challenge:** Functional-safety analysis is anchored on specified behaviour and malfunction. A perception model can fulfil its code specification yet misclassify an unseen road user — a nominal-performance insufficiency rather than a malfunction. Teams must decide, component by component, where ISO 26262 ends and ISO 21448 / ISO/PAS 8800 begin, and evidence that boundary.

### ISO 21448 — Safety of the intended functionality (SOTIF)

- **Identifier/title:** ISO 21448:2022, *Road vehicles — Safety of the intended functionality* ([ISO 21448:2022](https://www.iso.org/standard/77490.html)).
- **Issuer/status:** ISO/TC 22/SC 32. Published International Standard (Edition 1, 2022-06), succeeding withdrawn ISO/PAS 21448:2019; a revision (ISO/WD 21448) is under development.
- **Scope:** Absence of unreasonable risk from hazards caused by functional insufficiencies — vehicle-level specification of intended functionality, or specification/performance of E/E implementations. Particularly applicable where situational awareness derives from complex sensors and processing algorithms, including emergency intervention systems and driving automation Levels 1–5 in series-production vehicles. Reasonably foreseeable misuse, and remote-user/back-office interaction that can affect vehicle decision-making, are in scope ([ISO 21448:2022](https://www.iso.org/standard/77490.html)).
- **Explicit exclusions:** Faults covered by ISO 26262; cybersecurity threats; hazards directly caused by the technology itself (e.g. sensor emissions); deliberate feature abuse.
- **Requirements (summary):** An argument framework plus guidance on design, verification/validation measures and operation-phase activities to achieve and maintain SOTIF, including identifying hazardous scenarios from intended and foreseeable-misuse behaviour.
- **Enforcement:** Voluntary; no audit or certification scheme in the standard itself.
- **AI compliance challenge:** AI perception failures in novel but foreseeable scenes are the archetypal SOTIF problem. The open-ended scenario space makes completeness arguments hard: teams must bound intended functionality, ODD and scenario coverage, and feed field monitoring back into design/V&V.

### ISO/SAE 21434 — Cybersecurity engineering

- **Identifier/title:** ISO/SAE 21434:2021, *Road vehicles — Cybersecurity engineering* ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).
- **Issuer/status:** Joint ISO (TC 22/SC 32) / SAE International work, published 2021-08 and replacing the earlier SAE J3061 guideline per ISO; a revision (ISO/SAE AWI 21434) is under development ([ISO/SAE AWI 21434](https://www.iso.org/standard/95437.html)).
- **Scope:** Cybersecurity risk management for E/E systems across concept, product development, production, operation, maintenance and decommissioning, including components/interfaces. ISO presents it as supporting compliance with UNECE cybersecurity/software-update regulation and as technology-agnostic, process- and risk-focused rather than prescribing specific tools ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).
- **Requirements (summary):** Organisational and project-level cybersecurity processes, a common language for managing risk, threat/risk analysis feeding design measures, and continuous activities (monitoring, vulnerability handling) after release. It does not by itself make a vehicle "secure"; it structures engineering/management evidence.
- **Enforcement:** Voluntary as a standard, but the natural evidence base for demonstrating a CSMS under UNECE R155 (see below).
- **AI compliance challenge:** The attack surface includes training-data pipelines, model artefacts, labelling/tooling, update channels, and runtime inputs (including sensor spoofing). Threat analysis must treat data/models as security-relevant assets, not only ECU code, and be refreshed when models, data sources or interfaces change.

### ISO 24089 — Software update engineering

- **Identifier/title:** ISO 24089:2023, *Road vehicles — Software update engineering*, with Amendment 1:2024 ([ISO 24089:2023](https://www.iso.org/standard/77796.html)).
- **Issuer/status:** ISO/TC 22/SC 32. Published International Standard (Edition 1, 2023-02).
- **Scope:** Requirements/recommendations for software update engineering at organisational and project level, for vehicles whose software can be updated: vehicles, systems, ECUs, infrastructure, and assembly/deployment of update packages **after initial development**. Development of vehicle-function software itself is outside scope (except update engineering), and no specific technologies are prescribed ([ISO 24089:2023](https://www.iso.org/standard/77796.html)).
- **AI compliance challenge:** A retrained model delivered as an update package is an update-engineering event even if little conventional code changed. Configuration identification must cover model/data versions, not only executable versions, and compatibility with the target vehicle's known configuration must be established before deployment.

### ISO/PAS 8800 — Safety and artificial intelligence (automotive AI)

- **Exact designation:** **ISO/PAS 8800:2024**, *Road vehicles — Safety and artificial intelligence* — a Publicly Available Specification, Edition 1, published 2024-12 (ISO stage 60.60), by ISO/TC 22/SC 32 ([ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html)). It is **not** yet an International Standard numbered "ISO 8800".
- **Follow-on work (under development, not published requirements):** ISO/AWI 8800-1 *AI Safety — Part 1: Definitions and concepts* and ISO/AWI 8800-2 *Part 2: General requirements*, listed as Approved Work Items at stage 20.00 ([ISO/AWI 8800-1](https://www.iso.org/standard/94070.html); [ISO/AWI 8800-2](https://www.iso.org/standard/94071.html)). Related technical-report work items also exist; cite them only as in-development.
- **Scope:** Safety-related series-production vehicle systems (excluding mopeds) using AI. It addresses undesired safety-related vehicle behaviour from output insufficiencies, systematic errors and random hardware errors of AI elements, including interactions with off-vehicle AI elements that can directly/indirectly affect safety. It describes properties usable for an assurance claim of absence of unreasonable risk, focuses primarily on machine learning, and gives no specific guidelines for AI software tools or details of specific methods such as deep neural networks ([ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html)).
- **Boundaries (do not over-claim):** Development of off-vehicle AI elements themselves is out of scope; they may follow domain-specific guidance, with this PAS as reference where none exists. On the public abstract, PAS 8800 complements ISO 26262/ISO 21448 for the AI element; it does not replace vehicle-level functional safety, SOTIF, cybersecurity, or type-approval evidence.
- **Enforcement:** None; no certification/type-approval mechanism.
- **AI compliance challenge:** It is the only instrument here written for AI elements (trained model/AI system are its examples), but as a PAS its maturity, audit acceptance and conversion into the ISO 8800 series are unsettled. TODO(author): map PAS 8800 clauses (data, training, robustness, interpretability, lifecycle) from the licensed text before asserting detailed duties.

### UNECE Regulation No. 155 — Cybersecurity and CSMS (binding)

- **Identifier/title:** UN Regulation No. 155, *Uniform provisions concerning the approval of vehicles with regards to cyber security and cyber security management system* (E/ECE/TRANS/505/Rev.3/Add.154). Original entered into force 22 January 2021; consolidated text including Supplement 3 (in force 10 January 2025) is in the EU Official Journal ([UNECE R155 page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [EUR-Lex 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng)).
- **Issuer/jurisdiction:** UNECE World Forum WP.29 under the 1958 Agreement. Binding for Contracting Parties applying it, and mandatory in the EU via the type-approval framework (UNECE notes EU application to new vehicle types from July 2022 and to all new vehicles produced from July 2024) ([UNECE press release](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles)). EUR-Lex republications are documentation tools; only original UNECE texts have legal effect under international public law.
- **Current scope (summary):** Category L, M, N and O vehicles fitted with at least one electronic control unit, with category-specific transitional dates. Without prejudice to privacy and authorised-access legislation.
- **Requirements (summary):** Manufacturer must hold a valid CSMS certificate relevant to the vehicle type; demonstrate processes across development, production and post-production covering risk identification (including Annex 5 threats), categorisation, treatment, verification, testing, keeping assessments current, continual monitoring/detection/response, and supplying data for attack analysis; manage supplier-related risks; implement proportionate mitigations, detect/prevent attacks, and provide forensic logging.
- **Validation/audit & enforcement:** Approval authorities/technical services verify CSMS and vehicle-type measures by document checks and testing (sampling, focused on higher assessed risks); type approval can be refused if requirements are unmet. A genuine market-access gate, unlike the voluntary ISO standards.
- **AI compliance challenge:** CSMS scope must extend to models, data pipelines, cloud/back-office elements and update paths that can affect the vehicle, with privacy/consent constraints on monitoring. Cybersecurity monitoring under R155 is not a substitute for safety-performance monitoring of perception behaviour.

### UNECE Regulation No. 156 — Software updates and SUMS (binding)

- **Identifier/title:** UN Regulation No. 156, *Uniform provisions concerning the approval of vehicles with regards to software update and software updates management system* (E/ECE/TRANS/505/Rev.3/Add.155), in force 22 January 2021 ([UNECE R156 page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [EUR-Lex 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388)).
- **Issuer/jurisdiction:** UNECE WP.29 under the 1958 Agreement; binding where applied/transposed, as for R155.
- **Scope:** Vehicles of Categories M, N, O, R, S and T that permit software updates.
- **Requirements (summary):** A Software Update Management System with verified processes: relevant information documented, securely held and available to authorities; all initial/updated software versions (with integrity validation data) and relevant hardware uniquely identifiable; RXSWIN (type-approval software identification) information accessible/updated before/after an update; target vehicles identified and compatibility with last known configuration confirmed; effects on regulated/type-approved systems and parameters assessed; updates executed safely/securely with users informed. For over-the-air updates the vehicle must restore the previous version or reach a safe state after a failed/interrupted update.
- **Validation/audit & enforcement:** Initial SUMS assessment and Certificate of Compliance for the SUMS; authority/technical service verifies by testing (sampling) that documented measures are implemented. Post-registration updates affecting type-approved systems may require extension/new approval with updated RXSWIN.
- **AI compliance challenge:** Retraining/recalibrating a safety-relevant model can change type-approved behaviour (detection performance, ODD limits) even when package mechanics are unchanged. SUMS records, impact assessment and RXSWIN consequences must treat model/data versions as configuration items, and each field vehicle's actual model state must remain knowable.

## How AI-specific concerns interact with the frameworks

- **Data quality / dataset governance.** No instrument above is a general data-quality standard. The duty arises indirectly: SOTIF arguments depend on scenario/ODD coverage (ISO 21448); configuration/change control covers released items (ISO 26262-8); SUMS records cover deployed versions (R156); PAS 8800 is the AI-specific home for trained models. Labelling quality, representativeness, train/validation separation and lineage need an explicit process feeding all four. TODO(author): verify exact PAS 8800 data requirements from licensed text.
- **Runtime/field monitoring.** ISO 21448 includes operation-phase activities; PAS 8800 contemplates off-vehicle field monitoring with indirect safety impact; R155 requires continual *cybersecurity* monitoring. Safety-performance drift (e.g. perception degradation) is a SOTIF/AI concern, attack detection a CSMS concern — conflating them leaves gaps.
- **ODD.** An AI feature is assured only within its specified intended functionality and operating conditions. SAE defines ODD (via J3016 taxonomy) as the operating conditions under which a driving automation system/feature is specifically designed to function, e.g. environmental, geographical, time-of-day restrictions ([SAE J3259 ODD taxonomy](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems); SAE lists J3259 as work in progress). Under ISO 21448, ODD/situational-awareness assumptions must be explicit, monitored, and tied to a safe response outside intended conditions.
- **Model change.** Retraining is simultaneously a safety change (26262 change management; 21448 re-validation), a cybersecurity change (21434 risk refresh; R155 CSMS), and an update event (24089; R156 SUMS/RXSWIN). A pipeline that only re-runs software regression tests will miss behaviour change from new data/weights.
- **Explainability/traceability.** On the texts reviewed, no binding regulation here imposes a generic "explainability score". Traceability arises via safety cases and requirements/configuration documentation (26262), SOTIF argumentation (21448), risk/evidence records (21434/R155), and version/integrity records (24089/R156). Any further PAS 8800 interpretability expectation is TODO(author) — do not assert it from the abstract alone.
- **Human oversight.** Allocation differs by automation level and function: driver supervision for support features, fallback readiness/transfer, or remote assistance (in ISO 21448 scope where it can affect decisions). There is no single cross-standard "human-in-the-loop" rule; derive it per function/jurisdiction. TODO(author): function-specific UN Regulations are outside this note's verified scope.
- **Failure analysis.** ISO 26262: malfunction-driven hazard/safety analysis. ISO 21448: insufficiency-driven hazardous scenarios. PAS 8800: AI output insufficiencies/systematic errors. R155: forensic capability for cyber-attacks, not general accident investigation. An incident taxonomy separating malfunction, insufficiency, misuse and attack is needed to route evidence correctly.

## Key compliance challenges (synthesis)

1. **Boundary drawing:** every AI component needs explicit allocation across 26262/21448/21434/PAS 8800, honouring exclusions (e.g. 21448 excludes 26262 faults and cyber threats).
2. **Evidence for open worlds:** scenario coverage, data representativeness and statistical arguments for rare events cannot be closed by unit tests alone; simulation, closed-course and field data must be argued together.
3. **Frozen approvals vs learning systems:** type approval (R155/R156) assumes identifiable, controlled configurations, while ML development is iterative. RXSWIN/SUMS discipline and pre-agreed change criteria are the pressure valve — unmanaged retraining is incompatible.
4. **Supply chain:** OEMs must evidence supplier models, data, tools and pre-existing software under all regimes at once (26262 supplier relations; 21434/R155 supplier risk; 24089/R156 update responsibility).
5. **Tool/pipeline trust:** training/labelling/evaluation tools shape the released model; tool-confidence and cybersecurity arguments must cover them (PAS 8800 gives no specific AI-tool guidelines).
6. **Auditability over time:** CSMS/SUMS certificates, SOTIF operation monitoring and model/version records must stay current for vehicle life, across amendments (e.g. R155 Supplement 3) and revisions (26262 DIS, 21434 AWI, 8800 AWI parts).
7. **Privacy vs forensics/monitoring:** R155 logging/monitoring duties are bounded by privacy/consent law; safety data collection needs its own lawful basis and minimisation.

## Illustrative allocation by function (author synthesis)

The table below is an application aid, not a statement that any single instrument covers a whole function. Boundaries must be justified per item.

| Function | Regimes most directly engaged | Typical evidence gap for AI |
|---|---|---|
| Perception / object detection | 26262 (malfunction), 21448 + PAS 8800 (insufficiency), 21434 (sensor spoofing) | Coverage of scene/ODD conditions in training and validation data |
| Prediction / planning / control | 26262, 21448; cybersecurity where connected/remote inputs affect decisions | Behaviour in foreseeable-misuse and edge scenarios; safe response outside intended conditions |
| Driver monitoring / HMI | 21448 (foreseeable misuse, oversight), 26262 (malfunction) | False-accept/false-reject rates across population and conditions |
| Backend training / update service | 21434, 24089, R155 CSMS, R156 SUMS | Model/data version lineage; who can change what, under which approval |

## Evidence artefacts checklist (author synthesis)

- Safety case / assurance argument linking hazards, requirements, design measures, V&V results, and residual-risk claims per AI element.
- Item/function boundary record allocating each AI component across 26262, 21448, 21434 and PAS 8800, with exclusions explicitly addressed.
- Dataset records: sources, labelling process/quality, train/validation/test separation, representativeness vs ODD, known biases/limits, dataset version per model version.
- Model records: architecture/parameters version, training configuration, evaluation results by scenario slice, robustness/limitation analysis, release approval.
- Configuration/change records connecting code, model, calibration and data versions to vehicle/ECU configuration (and RXSWIN where applicable).
- Cybersecurity records: threat/risk analysis covering data pipelines, model artefacts, interfaces and update paths; monitoring/response and forensic logging arrangements.
- Update records per campaign: purpose, affected systems/functions, type-approval impact assessment, target-vehicle compatibility, safe execution and user information, rollback/safe-state evidence.
- Field-monitoring plan: safety-performance and cybersecurity signals, thresholds, privacy/consent basis, feedback route into SOTIF/model-change decisions, incident taxonomy separating malfunction/insufficiency/misuse/attack.

## Open questions

- TODO(author): Clause-level mapping of ISO/PAS 8800:2024 (and conversion to ISO 8800 series) to dataset governance, model V&V, robustness/interpretability metrics, runtime monitoring.
- TODO(author): Current consolidated R155/R156 series/supplements at time of reliance, plus jurisdiction-specific mandatory application dates (including L-category transitions).
- TODO(author): Interaction with function-specific UN Regulations, national automated-driving laws, and horizontal AI/product laws (applicability to type-approved vehicles) — not determined here.
- TODO(author): Re-check revision status on iso.org (ISO/DIS 26262 parts, ISO/WD 21448, ISO/SAE AWI 21434, ISO/AWI 8800-1/-2, related TR items) before citing any of them as requirements.

## Sources (accessed 2026-12-14)

- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html)
- [ISO 26262-8:2018](https://www.iso.org/standard/68390.html)
- [ISO 21448:2022](https://www.iso.org/standard/77490.html)
- [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)
- [ISO/SAE AWI 21434](https://www.iso.org/standard/95437.html)
- [ISO 24089:2023](https://www.iso.org/standard/77796.html)
- [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html)
- [ISO/AWI 8800-1](https://www.iso.org/standard/94070.html)
- [ISO/AWI 8800-2](https://www.iso.org/standard/94071.html)
- [UNECE R155 page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security)
- [EUR-Lex 2025/5 (R155 consolidated)](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng)
- [UNECE R156 page](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update)
- [EUR-Lex 2021/388 (R156)](https://eur-lex.europa.eu/eli/reg/2021/388)
- [UNECE press release on R155/R156](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles)
- [SAE J3259 ODD taxonomy](https://www.sae.org/standards/j3259-taxonomy-definitions-operational-design-domain-odd-driving-automation-systems)
