# End-to-End Engineering Lifecycle and Traceability

## 1. Full lifecycle

![V-Model and traceability](../assets/engineering-traceability-vmodel.svg)

The lifecycle connects problem discovery and stakeholder intent to delivered and verified vehicle behaviour. It is iterative: findings from analysis, integration, testing, field operation and change impact may send work back to earlier engineering levels.

`Problem / opportunity → Stakeholder needs → System requirements → System architecture → HW/SW allocation → HW/SW requirements → Software architecture → Detailed design → Implementation → Unit verification → Integration verification → System verification → Vehicle validation → Release and operation`

## 2. Lifecycle stages and outputs

| Stage | Key questions | Typical outputs |
|---|---|---|
| Opportunity / problem | What user, fleet, field or regulatory issue is being addressed? | Problem statement, source record, use case, constraints |
| Stakeholder needs | Who needs what outcome and why? | Stakeholder needs, context, operational scenarios |
| Item/system definition | What system boundary and vehicle context apply? | Item definition, external interfaces, assumptions |
| System requirements | What observable behaviour and quality constraints are required? | Functional, performance, interface, safety, security and diagnostic requirements |
| System architecture | How will the system be decomposed and allocated? | Logical/physical architecture, ECU allocation, interface and network views |
| Hardware/software requirements | What must hardware and software provide? | Allocated and verifiable HW/SW requirements |
| Software architecture | Which components, services and interfaces implement behaviour? | SWC/service decomposition, interfaces, deployment and execution model |
| Detailed design | How does each component behave internally? | Algorithms, state machines, runnable/task design, data and error handling |
| Implementation/configuration | What code, configuration and generated artefacts realize the design? | Source, ARXML/configuration, builds, generated artefacts and review |
| Unit verification | Does each unit meet its detailed design? | Unit tests, static analysis, coverage and results |
| Software integration | Do connected components and interfaces work together? | Integration plan, interface tests, resource/timing evidence |
| System verification | Does the integrated item meet system requirements? | System test cases, reports, fault injection and robustness evidence |
| Validation | Does the solution meet the stakeholder need in its intended context? | Scenario/vehicle validation, user evidence, limitations |
| Release and operation | Is the released baseline controlled and monitored? | Release manifest, SBOM, configuration baseline, update/rollback and field feedback |

## 3. Automotive SPICE mapping

Automotive SPICE is a process assessment/reference framework, not a lifecycle diagram that automatically defines one project's exact development sequence. Map the applicable process areas and assessment indicators for the project's agreed model version. Examples of the commonly used system and software engineering process IDs include SYS.1–SYS.5 and SWE.1–SWE.6; confirm their exact descriptions and assessment scope against the edition in use. VDA QMC lists Automotive SPICE 4.1 (August 2026) as the current publication as of 31 December 2026.

This repository can provide reusable evidence structures and process guidance. It must not claim Automotive SPICE capability level or conformity merely because the corresponding documents exist.

## 4. Requirements quality

Every requirement should have:
- Unique stable ID and title.
- Requirement statement with one principal obligation.
- Rationale and source (stakeholder, regulation, hazard, interface, architecture, field issue or approved assumption).
- Applicability: vehicle variant, domain, ECU, SWC, mode and operating conditions.
- Priority and status.
- Allocated owner/system/ECU/SWC.
- Measurable acceptance criteria and verification method.
- Parent and child links, dependencies and change history.

Avoid vague words such as "fast", "robust", "appropriate" or "user friendly" unless a measurable criterion is defined. Keep derived assumptions clearly marked and review them before implementation.

## 5. Traceability graph and impact analysis

Treat traceability as typed relationships between versioned engineering entities. At minimum, support:
- Parent/child requirement decomposition.
- Allocation to domain, ECU, hardware, software component and deployment.
- Satisfaction links from design/implementation to requirements.
- Interface producer/consumer and signal/service mapping.
- Verification links from requirement to test case, test execution and result.
- Hazard/threat/control links.
- Variant/configuration applicability.
- Source/evidence and architecture-decision rationale.
- Change request, defect, anomaly and release baseline links.

Impact analysis must work in both directions. A changed system requirement should reveal affected ECUs, SWCs, interfaces, designs, tests, variants and releases. A changed signal, component or hardware constraint should reveal dependent requirements and functions.

## 6. Verification and evidence

A test plan is not a test result. Each execution record should preserve:
- Test case and requirement IDs.
- Source commit and build/configuration identifier.
- ECU hardware, software, calibration and variant.
- Tool and environment versions.
- Input data, setup and initial conditions.
- Expected and actual results.
- Pass/fail/inconclusive status and rationale.
- Logs, reports, measurements and evidence references.
- Deviations, limitations and reviewer.

Evidence should be reproducible and attributable. Simulated, SIL, virtual ECU, bench, HIL and vehicle results are different evidence contexts; do not silently treat them as equivalent.

## 7. Change and release control

A change request should identify why, what, affected interfaces/variants, safety/security impact, compatibility/migration, verification delta, rollback and approval. Release baselines should bind requirements, architecture, code, generated configuration, calibration, tests, toolchain, dependencies and evidence to exact versions.

## 8. Standards and method boundaries

- ISO 26262: functional safety lifecycle and work products where applicable.
- ISO 21448: safety of the intended functionality where applicable.
- ISO/SAE 21434 and UNECE cybersecurity requirements: cybersecurity engineering and vehicle cybersecurity management context.
- Automotive SPICE: process assessment model and process improvement context.
- AUTOSAR: standardized automotive software architecture and interface specifications, with use and IPR governed by AUTOSAR terms.
- ISO/IEC/IEEE 29148: requirements engineering guidance.
- ASAM standards: data, diagnostics, measurement/calibration, test and related exchange formats.

The applicable edition, scope, licensing and normative obligations must be confirmed from authoritative sources. This guide does not reproduce standards or replace a qualified safety, cybersecurity or process assessment.
