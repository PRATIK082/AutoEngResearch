# ISO 26262:2018 Roadmap (Functional Safety)

**Accessed:** 2026-12-25. **Issuing body:** ISO (International Organization for Standardization), technical committee ISO/TC 22/SC 32, *Electrical and electronic components and general system aspects*.

ISO 26262 is the automotive functional-safety series for electrical/electronic (E/E) systems installed in series-production road vehicles, excluding mopeds. The second edition comprises **12 parts, all dated 2018-12**; Parts 1-10 are second editions and Parts 11-12 were added with the 2018 edition ([ISO news, 2018-12-19](https://www.iso.org/news/ref2358.html); [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25).

This page covers:

- the 12 parts, their one-line roles and typical work products;
- how the parts map to the repository V-model and its artefacts;
- ASIL context and the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only);
- the relationship to SOTIF (ISO 21448), cybersecurity (ISO/SAE 21434), ASPICE, software update (ISO 24089) and UNECE R155/R156.

> **Reading note.** **Normative** statements below come from the public ISO catalogue abstracts, tables of contents and official ISO news. **Assumption** marks repository conventions. Clause numbers and work-product IDs are intentionally not reproduced: obtain the licensed standard from ISO or a national member body before citing a clause in a requirement `Source:` field.

## 1. The 12 parts at a glance

| Part | Title (ISO 26262:2018) | One-line role | Typical work products (indicative, by name) | Official source |
|---|---|---|---|---|
| 1 | Vocabulary | Defines the terms and abbreviations used across the series | None (terminology base for the other parts) | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) (accessed 2026-12-25) |
| 2 | Management of functional safety | Safety management at organisation and project level | Safety plan; safety case; confirmation measures (reviews, audits, assessments); competence and qualification evidence | [ISO 26262-2:2018](https://www.iso.org/standard/68384.html) (accessed 2026-12-25) |
| 3 | Concept phase | Item definition, hazard analysis and risk assessment (HARA), functional safety concept (FSC) | Item definition; HARA record; safety goals with ASIL; functional safety requirements and FSC | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25) |
| 4 | Product development at the system level | Technical safety requirements and concept, system architecture, item integration and testing, safety validation | Technical safety requirements; technical safety concept (TSC); system architectural design; integration and verification plan and results; safety validation plan and report | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) (accessed 2026-12-25) |
| 5 | Product development at the hardware level | Hardware safety requirements and design, hardware metrics and random-failure evaluation, hardware integration and verification | Hardware safety requirements; hardware design; evaluation of hardware architectural metrics; evaluation of safety goal violations due to random hardware failures; hardware integration and verification results | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) (accessed 2026-12-25) |
| 6 | Product development at the software level | Software safety requirements, architecture, unit design and implementation, verification, integration and testing | Software safety requirements; software architectural design; software unit design and implementation; unit, integration and embedded-software verification results; software safety analysis | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) (accessed 2026-12-25) |
| 7 | Production, operation, service and decommissioning | Requirements and planning for production, operation, service and decommissioning | Production control plan and records; operation, service and decommissioning plans and instructions | [ISO 26262-7:2018](https://www.iso.org/standard/68389.html) (accessed 2026-12-25) |
| 8 | Supporting processes | Cross-cutting processes that support the safety lifecycle | Development interface agreement (DIA); safety requirements management; configuration and change management; verification; documentation management; tool confidence and qualification; software component qualification; hardware element evaluation; proven-in-use argument | [ISO 26262-8:2018](https://www.iso.org/standard/68390.html) (accessed 2026-12-25) |
| 9 | Automotive safety integrity level (ASIL)-oriented and safety-oriented analyses | ASIL decomposition and safety analyses | ASIL decomposition rationale; criteria for coexistence of elements; dependent failure analysis (DFA); safety analyses (for example FMEA, FTA) | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25) |
| 10 | Guidelines on ISO 26262 | Informative overview and explanations; no normative requirements | Guidance and examples, including safety element out of context (SEooC) | [ISO 26262-10:2018](https://www.iso.org/standard/68392.html) (accessed 2026-12-25) |
| 11 | Guidelines on application of ISO 26262 to semiconductors | Informative guidance for applying the series to semiconductor development | Guidelines only (informative part); no new mandatory requirements | [ISO 26262-11:2018](https://www.iso.org/standard/69604.html) (accessed 2026-12-25) |
| 12 | Adaptation of ISO 26262 for motorcycles | Adapts the series to series-production motorcycles | Motorcycle-specific safety culture and confirmation measures, HARA, vehicle integration and testing, safety validation | [ISO 26262-12:2018](https://www.iso.org/standard/69605.html) (accessed 2026-12-25) |

Notes on the table:

- **Normative:** the "typical work products" column uses the work-product names that ISO's own abstracts say are summarised in Annex A of each part. It is indicative, not a complete list, and it is not a substitute for Annex A.
- Part 10 is explicitly informative; "in the case of inconsistencies between this document and another part of the ISO 26262 series, the requirements of the other part apply" ([ISO 26262-10:2018](https://www.iso.org/standard/68392.html), accessed 2026-12-25).
- Part 11 is titled "Guidelines on application of ISO 26262 to semiconductors" and Part 10 is titled "Guidelines on ISO 26262"; both are guideline parts of the series ([ISO 26262-11:2018](https://www.iso.org/standard/69604.html); [ISO 26262-10:2018](https://www.iso.org/standard/68392.html), accessed 2026-12-25).
- Parts 11 and 12 are **Edition 1**; Parts 1-10 are **Edition 2**.

## 2. Relationship to the V-model

ISO 26262 structures development as a V: the concept phase and system, hardware and software development on the left; integration, verification, validation and confirmation on the right; and supporting processes around both. The repository's spec-kit-v-model extension (`../../.specify/extensions/v-model/v-model-config.yml`, local-only) implements the same idea with four paired levels plus a hazard analysis artefact (playbook section 8 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)).

| V-model level | Design-side artefact | Test-side artefact | ISO 26262 anchor | What ISO 26262 adds beyond the repository template |
|---|---|---|---|---|
| Concept (before the V) | Hazard analysis (`HAZ-NNN` in `specs/*/v-model/hazard-analysis.md`) | Mitigation references feed requirements and design | Parts 3 and 9 | Item definition, HARA with severity/exposure/controllability, safety goals with ASIL, functional safety concept, ASIL decomposition and dependent failure analysis |
| L1 Acceptance | `requirements.md` (`REQ-NNN`, `REQ-NF-*`, `REQ-IF-*`, `REQ-CN-*`) | `acceptance-plan.md` (`ATP-NNN-X` with `SCN-NNN-X#`) | Parts 3 and 4 | Safety goals -> functional safety requirements -> technical safety requirements; safety validation against safety goals; confirmation measures from Part 2 |
| L2 System | `system-design.md` (`SYS-NNN`) | `system-test.md` (`STP-NNN-X` / `STS-NNN-X#`) | Part 4 | Technical safety concept, system architectural design, item integration and testing, safety validation |
| L3 Architecture | `architecture-design.md` (`ARCH-NNN`) | `integration-test.md` (`ITP-NNN-X` / `ITS-NNN-X#`) | Parts 4, 6 and 9 | Software/hardware allocation, interfaces, criteria for coexistence of elements, freedom from interference between mixed-criticality elements |
| L4 Module | `module-design.md` (`MOD-NNN`) | `unit-test.md` (`UTP-NNN-X` / `UTS-NNN-X#`) | Part 6 | Software unit design and implementation, coding guidelines (MISRA), unit and integration verification |
| Cross-cutting | `spec.md`, `plan.md`, `tasks.md`, `traceability-matrix.md` | Audit and review evidence | Parts 2 and 8 | Safety plan, safety case, configuration and change management, tool confidence level and qualification, DIA, documentation management |

**Assumption:** the repository V-model is an evidence *skeleton*. The validators enforce ID pairing, coverage, status and traceability; they do not determine ASIL, judge test adequacy, or replace confirmation reviews, audits and assessments required by ISO 26262-2. A feature in `specs/` that passes all validators is structurally consistent, not automatically ISO 26262 compliant.

Commands to run the inner validators are in playbook section 8.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); all five coverage validators must exit 0 before a feature is treated as the completed baseline. Note that the extension itself carries `domain: iso_26262`; the playbook notes that `validate-domain-profile.ps1` prints `DOMAIN: SKIP` when there is no repository-root `v-model-config.yml`.

## 3. ASIL context

ASILs are the automotive integrity levels used by ISO 26262. The concept phase determines, for each hazardous event, a risk based on **severity (S)**, **probability of exposure (E)** and **controllability (C)**; HARA then assigns an ASIL to the associated safety goal ([ISO 26262-3:2018, Concept phase](https://www.iso.org/standard/68385.html), accessed 2026-12-25). ISO 26262-3's introduction describes the series as providing "an automotive-specific risk-based approach to determine integrity levels [Automotive Safety Integrity Levels (ASILs)]" ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-25).

| Level | Meaning | Where it appears in the repository |
|---|---|---|
| `QM` | Quality management; no safety goal or ASIL is assigned, but quality processes still apply | Requirements that are not safety goals, for example the walk-away locking requirement `REQ-BODY-DOOR-014` (recorded as `QM` in the playbook example) |
| `ASIL A` | Lowest automotive safety integrity level | Requirement and hazard records for safety-related functions |
| `ASIL B` | Above ASIL A | Requirement and hazard records |
| `ASIL C` | Above ASIL B | Requirement and hazard records |
| `ASIL D` | Highest automotive safety integrity level | Safety goals for the most critical functions; mixed-criticality arguments in [hypervisor and mixed criticality](../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md) |

How the concepts land in the repository:

- **Requirement ASIL field.** Every handbook requirement record carries an `ASIL:` field with `QM`, `A`, `B`, `C` or `D` ([Notation and Conventions section 5](../00-front-matter/notation-and-conventions.md)); the V-model `hazard-analysis.md` uses 10-column FMEA-style rows (`HAZ-NNN`, affected `SYS`, failure description, operational state, system-level effect, severity, likelihood, risk level, mitigation reference, residual risk) as defined in playbook section 3.2 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
- **ASIL inheritance.** An ASIL is assigned to a safety goal, not to a component. Requirements derived from a safety goal inherit its ASIL unless ASIL decomposition is applied.
- **ASIL decomposition.** ISO 26262-9 covers "requirements decomposition with respect to ASIL tailoring", "criteria for coexistence of elements", "analysis of dependent failures" and "safety analyses" ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25). A decomposed safety goal may be split across sufficiently independent elements; the independence argument and resulting ASILs must be recorded rather than assumed.
- **Coexistence and freedom from interference.** Mixing QM and ASIL-rated elements on one ECU or SoC is permitted only with a documented coexistence and freedom-from-interference argument (ISO 26262-9; see [HPC platform](../03-platform/hpc/README.md) and [hypervisor and mixed criticality](../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)).
- **Safety case.** The safety argument and its supporting evidence are assembled into the safety case under ISO 26262-2; the repository's linked artefacts are inputs to that case, not the case itself.

## 4. How the repository implements the evidence trail

| Repository asset | What it holds | ISO 26262 linkage | Limitation to state when using it |
|---|---|---|---|
| [Function pages](../02-domains/body/03-functions/) and [requirement template](../../templates/requirement-template.md) | Nine-field requirement records (`ID`, `Title`, `Requirement`, `Rationale`, `ASIL`, `Source`, `Verification`, `Scenarios`, `Status`) and Given/When/Then scenarios | Parts 3, 4, 6 and 8 | Handbook layer; not parsed by the `spec-kit-v-model` validators |
| [Requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md) and [stakeholder needs](../02-domains/body/04-requirements/stakeholder-needs.md) | System requirements (`REQ-BODY-SYS-*`) and stakeholder needs (`StR-BODY-*`) | Part 3 (item definition inputs, FSC), Part 8 (requirements management) | Traceability completeness must be checked separately (see [traceability matrix](../04-requirements/traceability-matrix.md)) |
| V-model templates in .specify/extensions/v-model/templates/ (`../../.specify/extensions/v-model/templates/`, local-only) | `requirements.md`, `acceptance-plan.md`, `system-design.md`, `system-test.md`, `hazard-analysis.md`, `architecture-design.md`, `integration-test.md`, `module-design.md`, `unit-test.md`, `traceability-matrix.md` | Parts 4, 6, 8 and 9 by artefact type | The extension overlay content (severity scales, coverage techniques) is configured through `domain: iso_26262`; verify overlay wording against the licensed standard |
| `hazard-analysis.md` | `HAZ-NNN` rows with severity, likelihood, risk level, mitigation references and residual risk | Part 3 HARA outputs and Part 9 safety analyses | It is a lightweight FMEA-style record; it does not record S/E/C ratings or derive ASILs, so a full HARA is still required |
| `traceability-matrix.md` (built by `build-matrix.ps1`) | Bidirectional links between requirements, tests, scenarios, systems, architectures, modules and hazards | Part 8 safety requirements management and configuration/change management; ASPICE traceability | Coverage and pairing checks only; no adequacy judgement |
| `.specify/extensions/v-model/v-model-config.yml` | `domain: iso_26262`, output directory, ID prefixes, coverage threshold 100, categories and verification methods | Selects ISO 26262 enrichment in the extension | No repository-root `v-model-config.yml` is present in this wave, so the domain-profile validator reports `DOMAIN: SKIP` per the playbook |
| Validators (`validate-artifact-status.ps1`, `validate-requirement-coverage.ps1`, `validate-system-coverage.ps1`, `validate-architecture-coverage.ps1`, `validate-module-coverage.ps1`, `validate-hazard-coverage.ps1`) | Deterministic checks of status, pairing and coverage | Part 8 verification evidence; the tools themselves fall under tool confidence/qualification considerations | A passing validator run is necessary but not sufficient |

## 5. Neighbouring standards and how they fit

### 5.1 ISO 21448:2022 - Safety of the intended functionality (SOTIF)

- **Normative:** ISO 21448:2022, *Road vehicles - Safety of the intended functionality*, Edition 1, published 2022-06, ISO/TC 22/SC 32; it replaced the withdrawn ISO/PAS 21448:2019 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25). At access date the ISO page shows stage 90.92 "to be revised" (since 2025-10-14) and an Edition 2 working draft (ISO/WD 21448) under development.
- **Scope (ISO abstract):** "a general argument framework and guidance on measures to ensure the safety of the intended functionality (SOTIF)", defined as the absence of unreasonable risk due to hazards caused by **functional insufficiencies**: (a) insufficiencies of specification of the intended functionality at vehicle level, or (b) insufficiencies of specification or performance insufficiencies in the implementation of E/E elements. The abstract states it is not intended for existing systems with well-established and well-trusted design, verification and validation measures (examples given: dynamic stability control, airbags).
- **Relationship to ISO 26262:** complementary. ISO 26262 addresses hazards from *malfunctioning* E/E behaviour; SOTIF addresses hazards that remain when the system works as specified but the specification or performance is insufficient (for example sensor limitations or an incomplete operational design domain). Both must be considered for automated and sensor-driven functions.
- **Repository usage:** [ADAS domain](../02-domains/adas/README.md) and `ecus/adas-domain-controller`; body functions where sensor performance or environment understanding matters, such as automatic light control in [exterior lighting](../02-domains/body/03-functions/exterior-lighting.md) (`SCN-BODY-EXT-012`), occupant detection in [seat and comfort](../02-domains/body/03-functions/seat-comfort.md), obstacle detection in [door control](../02-domains/body/03-functions/door-control.md) and anti-pinch in [window control](../02-domains/body/03-functions/window-control.md); [scenario catalogue](../05-scenarios/README.md) for unknown/unsafe scenarios.

### 5.2 ISO/SAE 21434:2021 - Cybersecurity engineering

- **Normative:** ISO/SAE 21434:2021, *Road vehicles - Cybersecurity engineering*, Edition 1, published 2021-08, developed jointly by ISO/TC 22/SC 32 and SAE International; it superseded the earlier SAE J3061 guidebook ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO news, Cybersecurity in cars](https://www.iso.org/news/ref2705.html), accessed 2026-12-25). At access date the ISO page shows stage 90.92 "to be revised" and an Edition 2 project (ISO/SAE AWI 21434, stage 20.00) under development ([ISO/SAE AWI 21434](https://www.iso.org/standard/95437.html), accessed 2026-12-25).
- **Scope (ISO abstract):** "engineering requirements for cybersecurity risk management regarding concept, product development, production, operation, maintenance and decommissioning of electrical and electronic (E/E) systems in road vehicles, including their components and interfaces"; it defines a framework including requirements for cybersecurity processes and a common language. It does not prescribe specific technologies or solutions.
- **Relationship to ISO 26262 and UNECE R155:** cybersecurity is a separate risk discipline that interacts with functional safety; threats that could violate a safety goal must be treated as safety-relevant. ISO/SAE 21434 is the engineering standard; UNECE R155 is the regulation that requires a certified Cyber Security Management System for type approval (see [section 5.5](#55-unece-r155-and-r156) and the [communication standards page](communication-and-diagnostic-standards.md)).
- **Repository usage:** [access and security](../02-domains/body/03-functions/access-and-security.md) (keyless entry, phone-as-a-key, alarm, immobiliser), [connectivity domain](../02-domains/connectivity/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [diagnostics platform](../03-platform/diagnostics/README.md), [HPC platform](../03-platform/hpc/README.md), [middleware coexistence](../03-platform/middleware/coexistence-in-zonal.md), [book/03-platform/ota/](../03-platform/ota/) and `ecus/cockpit-domain-controller`, `ecus/adas-domain-controller`.

### 5.3 Automotive SPICE (ASPICE)

- **Normative (issuing body: VDA QMC, Working Group 13):** Automotive SPICE is a process reference and assessment model for the development of embedded automotive systems, developed in accordance with ISO/IEC 33004 and based on the ISO/IEC 330xx series ([VDA QMC, Automotive SPICE](https://vda-qmc.de/en/automotive-spice/), accessed 2026-12-25). The VDA QMC publications page lists **Automotive SPICE 4.1, Version 4.1 / August 2026** and the **Automotive SPICE Guidelines, 3rd edition / July 2026**; version **4.0 (29.11.2023)** is listed under legacy versions; **Automotive SPICE for Cybersecurity 2.0 (March 2025)** is the security extension ([VDA QMC publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/), accessed 2026-12-25).
- **What it is and is not:** it assesses process capability of organisations and suppliers; it is not a product safety standard and does not by itself demonstrate ISO 26262 or ISO/SAE 21434 conformity.
- **Relationship to ISO 26262:** ASPICE provides the process maturity and traceability evidence (requirements, design, verification, configuration and change management, supplier monitoring) that a functional-safety or cybersecurity management system relies on. Bidirectional traceability from requirements through testing is a shared expectation.
- **Repository usage:** [traceability matrix](../04-requirements/traceability-matrix.md), [body traceability](../02-domains/body/04-requirements/traceability.md), `specs/*/plan.md` and `tasks.md`, and the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).

### 5.4 ISO 24089:2023 - Software update engineering

- **Normative:** ISO 24089:2023, *Road vehicles - Software update engineering*, Edition 1, published 2023-02, ISO/TC 22/SC 32, with **ISO 24089:2023/Amd 1:2024** (Edition 1, 2024-07) ([ISO 24089:2023](https://www.iso.org/standard/77796.html); [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html), accessed 2026-12-25).
- **Scope (ISO abstract):** requirements and recommendations for software update engineering at **organisational and project level**; applicable to road vehicles whose software can be updated, covering vehicles, vehicle systems, ECUs, infrastructure and the assembly and deployment of software update packages after initial development. It applies to vehicle manufacturers, suppliers and partners, does not prescribe technologies, and excludes development of vehicle-function software other than software update engineering.
- **Relationship to UNECE R156:** ISO 24089 is the engineering process standard; UNECE R156 is the type-approval regulation requiring a Software Update Management System (SUMS). They are complementary: a SUMS can use ISO 24089 processes as evidence.
- **Repository usage:** [book/03-platform/ota/](../03-platform/ota/), [HPC platform](../03-platform/hpc/README.md) (update management), [connectivity domain](../02-domains/connectivity/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md).

### 5.5 UNECE R155 and R156

- **Normative:** UNECE R155 and R156 are UN Regulations adopted under the 1958 Agreement by WP.29 on 24 June 2020 and in force since 22 January 2021 ([UNECE press release, 2020-06-24](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles); [UNECE, 2021-02-05](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force), accessed 2026-12-25). The 2021 UNECE release states that in the European Union they became mandatory for all new vehicle types from July 2022 and for all new vehicles produced from July 2024; applicability in other markets follows national adoption.

| Regulation | Full UN title | Core obligation | Repository usage | Official source |
|---|---|---|---|---|
| UNECE R155 | *Uniform provisions concerning the approval of vehicles with regards to cyber security and cyber security management system* | A certified Cyber Security Management System (CSMS) covering development, production and post-production phases; risk assessment, proportionate mitigations, monitoring and incident reporting, audited by the approval authority or technical service | [connectivity domain](../02-domains/connectivity/README.md), [diagnostics platform](../03-platform/diagnostics/README.md), [HPC platform](../03-platform/hpc/README.md), [access and security](../02-domains/body/03-functions/access-and-security.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [ota/](../03-platform/ota/) | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-25) |
| UNECE R156 | *Uniform provisions concerning the approval of vehicles with regards to software update and software updates management system* | A Software Update Management System (SUMS); protection of update delivery, integrity and authenticity; software identification (RXSWIN where applicable); documentation of configurations and compatibility; OTA safeguards including restore on failure, sufficient power, safe execution and user information | [HPC platform](../03-platform/hpc/README.md), [connectivity domain](../02-domains/connectivity/README.md), [gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [ota/](../03-platform/ota/) | [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) (accessed 2026-12-25) |

Further facts:

- **R155 scope (as amended):** Amendment 3, in force 10 January 2025, applies the regulation to vehicles of categories **L, M, N and O** fitted with at least one electronic control unit ([UNECE R155 Amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf), accessed 2026-12-25). The original 2020 scope covered passenger cars, vans, trucks and buses, and trailers if fitted with an ECU ([UNECE press release, 2020-06-24](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles), accessed 2026-12-25).
- **R156 key terms (from the regulation text):** "Software Update Management System (SUMS) means a systematic approach defining organizational processes and procedures to comply with the requirements for delivery of software updates according to this Regulation"; the regulation also requires records for each RXSWIN (software identification relevant to type approval) ([UNECE R156 text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf), accessed 2026-12-25).
- **R155 key terms (from the regulation text):** the CSMS must cover development, production and post-production phases, and the manufacturer must protect the vehicle type against the risks identified in its risk assessment, including relevant mitigations from Annex 5 ([UNECE R155 Amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf), accessed 2026-12-25).

## 6. Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| ISO 26262:2018 is the latest edition | The 2018 parts are published and were the 12 parts listed by ISO on 2026-12-25; several ISO part pages flag an ISO/DIS 26262 revision expected to replace them "within the coming months" (for example Parts 4, 11 and 12) ([ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO/DIS 26262-11](https://www.iso.org/standard/90030.html), [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25) | No replacement edition was published on the access date; re-check before starting a new project |
| ISO 26262 is a law | ISO 26262 is an ISO standard; the legal type-approval instruments discussed here are UNECE R155 and R156 ([ISO 26262 package](https://www.iso.org/publication/PUB200262.html), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) | Functional safety is typically required through OEM contracts and vehicle approval frameworks, not by a stand-alone ISO 26262 regulation |
| ASIL is a property of a component | ASILs are assigned to safety goals from the HARA of hazardous events; ISO 26262-9 separately covers ASIL-oriented analyses such as decomposition and coexistence ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-25) | Requirements inherit the ASIL of the safety goal they implement |
| SOTIF applies only to automated driving | ISO 21448:2022 addresses hazards from functional insufficiencies in E/E elements generally and states it is not intended for functions with well-established and well-trusted V&V ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-25) | In this repository it is applied to ADAS and to sensor-driven body functions |
| ISO/SAE 21434 is the same as UNECE R155 compliance | ISO/SAE 21434:2021 is a joint ISO/SAE engineering standard; UNECE R155 requires a CSMS certificate from an approval authority after audit ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25) | Use ISO/SAE 21434 to generate the evidence, R155 for the legal requirement |
| ISO 24089:2023 and UNECE R156 are identical | ISO 24089 is an ISO standard for software update engineering at organisational and project level; R156 is a UN regulation requiring a SUMS for type approval ([ISO 24089:2023](https://www.iso.org/standard/77796.html), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update), accessed 2026-12-25) | Complementary instruments with different legal force |
| ASPICE 4.0 is the current model | VDA QMC lists Automotive SPICE 4.1 (August 2026) and the Guidelines 3rd edition (July 2026); 4.0 (29.11.2023) is legacy ([VDA QMC publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/), accessed 2026-12-25) | ASPICE assesses process capability, not product safety |
| Passing the repository validators makes a feature ISO 26262 compliant | The validators check status, pairing and coverage; ISO 26262-2 requires a safety plan, safety case and confirmation measures, and ISO 26262-4 requires safety validation (playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25) | Treat repo artefacts as evidence inputs to a tailored safety case |

## 7. Related pages

- [Standards catalogue](README.md)
- [Communication and diagnostic standards](communication-and-diagnostic-standards.md)
- [Notation and conventions](../00-front-matter/notation-and-conventions.md)
- [Traceability matrix](../04-requirements/traceability-matrix.md)
- [Requirements overview](../04-requirements/README.md)
- [Scenario catalogue](../05-scenarios/README.md)
- [Body domain](../02-domains/body/README.md)
- [ADAS domain](../02-domains/adas/README.md)
- [Access and security function](../02-domains/body/03-functions/access-and-security.md)
- [Hypervisor and mixed criticality](../03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)
- [HPC platform](../03-platform/hpc/README.md)
- [Diagnostics platform](../03-platform/diagnostics/README.md)
- [Middleware coexistence in zonal architectures](../03-platform/middleware/coexistence-in-zonal.md)
- [Feature specs](../../specs/)
- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
- V-Model extension configuration (`../../.specify/extensions/v-model/v-model-config.yml`, local-only)

## 8. References (official pages, accessed 2026-12-25)

1. ISO. [ISO 26262 road vehicles functional safety package](https://www.iso.org/publication/PUB200262.html). Accessed 2026-12-25.
2. ISO. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-2:2018](https://www.iso.org/standard/68384.html); [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-4:2018](https://www.iso.org/standard/68386.html); [ISO 26262-5:2018](https://www.iso.org/standard/68387.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html); [ISO 26262-7:2018](https://www.iso.org/standard/68389.html); [ISO 26262-8:2018](https://www.iso.org/standard/68390.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html); [ISO 26262-10:2018](https://www.iso.org/standard/68392.html); [ISO 26262-11:2018](https://www.iso.org/standard/69604.html); [ISO 26262-12:2018](https://www.iso.org/standard/69605.html). Accessed 2026-12-25.
3. ISO. [ISO news: Keeping safe on the roads - series of standards for vehicle electronics functional safety just updated (2018-12-19)](https://www.iso.org/news/ref2358.html); [ISO/DIS 26262-11](https://www.iso.org/standard/90030.html). Accessed 2026-12-25.
4. ISO. [ISO 21448:2022 Safety of the intended functionality](https://www.iso.org/standard/77490.html). Accessed 2026-12-25.
5. ISO. [ISO/SAE 21434:2021 Cybersecurity engineering](https://www.iso.org/standard/70918.html); [ISO/SAE AWI 21434 Edition 2](https://www.iso.org/standard/95437.html); [ISO news: Cybersecurity in cars](https://www.iso.org/news/ref2705.html). Accessed 2026-12-25.
6. ISO. [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html); [ISO 24089:2023/Amd 1:2024](https://www.iso.org/standard/87522.html). Accessed 2026-12-25.
7. VDA QMC. [Automotive SPICE publications](https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/); [Automotive SPICE](https://vda-qmc.de/en/automotive-spice/). Accessed 2026-12-25.
8. UNECE. [UN Regulation No. 155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UN Regulation No. 155 Amendment 3](https://unece.org/sites/default/files/2025-04/R155am3e.pdf); [UN Regulation No. 156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [R156 regulation text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf). Accessed 2026-12-25.
9. UNECE. [UN Regulations on Cybersecurity and Software Updates to pave the way for mass roll out of connected vehicles (2020-06-24)](https://unece.org/press/un-regulations-cybersecurity-and-software-updates-pave-way-mass-roll-out-connected-vehicles); [Three landmark UN vehicle regulations enter into force (2021-02-05)](https://unece.org/sustainable-development/press/three-landmark-un-vehicle-regulations-enter-force). Accessed 2026-12-25.
10. Repository: Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [Notation and conventions](../00-front-matter/notation-and-conventions.md); V-Model extension configuration (`../../.specify/extensions/v-model/v-model-config.yml`, local-only).
