# Project Ecosystem Boundaries

AutoEngResearch, OpenSDV and AIDV are related initiatives with different responsibilities. Keep their repositories separate and connect them through stable references and explicit architecture/interface contracts.

## Responsibilities

| Project | Primary question | Owns |
|---|---|---|
| [AutoEngResearch](https://github.com/PRATIK082/AutoEngResearch) | What is the vehicle engineering problem, how is it decomposed and how is it verified? | Vehicle/domain/function architecture, requirements, variants, ECU/SWC designs, interfaces, V-Model artefacts and evidence traceability |
| [OpenSDV](https://github.com/PRATIK082/OpenSDV) | What software foundations and platform components can implement vehicle capabilities? | OS/RTOS, hypervisors, AUTOSAR and non-AUTOSAR BSW, middleware, networks, diagnostics, toolchains, platform catalogues and reference-stack assessments |
| [AIDV](https://github.com/PRATIK082/AIDV_AI-Defined-Vehicle) | How does AI become a vehicle-level capability while remaining bounded and trusted? | AI use cases, vehicle context/data, specialist models, edge inference, agent orchestration, human interaction, trusted action gateway and model lifecycle |

## Interaction model

- AutoEngResearch captures the need, system decomposition, ECU/SWC allocation, interface contracts and verification evidence.
- OpenSDV supplies source-backed candidate platform and middleware records that can be referenced by architecture decisions.
- AIDV supplies AI-specific use cases, model/data requirements and guarded AI-to-vehicle interaction patterns.
- Engineering decisions should link to exact project paths, release tags or commit SHAs where practical. Do not link only to a floating README when a versioned artefact is available.

## Avoid duplication

- Do not copy complete platform catalogues from OpenSDV into AutoEngResearch. Record the chosen platform/version and link to the source assessment.
- Do not move vehicle requirements and ECU/SWC design ownership into AIDV. AIDV should link to the authoritative vehicle requirement and interface records.
- Do not embed AI orchestration policy inside platform descriptions in OpenSDV. Describe the platform capabilities and reference AIDV for AI behaviour architecture.
- A shared term does not imply a shared ID namespace. Use repository-qualified IDs or a documented cross-repository mapping.

## Cross-project engineering flow

`AutoEngResearch need and ECU context → OpenSDV platform/interface selection → AIDV AI capability and trust design (when AI is involved) → integrated architecture decision → requirements, implementation and verification evidence`

This flow is conditional. A conventional ECU may use no AIDV components, and an AI capability may run on different platform families. Every cross-project dependency must be explicitly justified and versioned.
