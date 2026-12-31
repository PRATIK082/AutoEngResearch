# Design Methodology: From Requirements to Verification

**Section:** `book/06-design/`  
**Baseline:** 1.0.0 (2026-12-25), aligned with SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) v1.0.0  
**Companion documents:** AutoEngResearch Constitution (`../../.specify/memory/constitution.md`, local-only), [ADR-004 - Adopt GitHub Spec Kit and the V-Model Extension](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)

This section is the design-methodology part of the AutoEngResearch handbook. It explains how a domain need becomes a verified automotive software design: the V-Model method, how that method is encoded as paired artifacts with GitHub Spec Kit and the `spec-kit-v-model` extension, how an ECU is decomposed into software components (SWCs) and a working concept, and how requirements are written so that every statement can be verified.

It is a **method guide**, not a second copy of the domain or ECU content:

- Domain narrative, functions, requirement records and scenarios live under [book/02-domains/](../02-domains/) (first deep dive: [body](../02-domains/body/)).
- Platform choices (Classic/Adaptive AUTOSAR, HPC, diagnostics, OTA) live under [book/03-platform/](../03-platform/).
- The curated handbook requirement practice and matrix live under [book/04-requirements/](../04-requirements/README.md) and [traceability-matrix.md](../04-requirements/traceability-matrix.md).
- ECU and SWC design pages live under [ecus/](../../ecus/); validator-checked feature specs live under [specs/](../../specs/).

## 1. Section index

| Topic | Page | What it answers |
|---|---|---|
| Methodology | This page, [sections 2-4](#2-the-design-chain) | How the pieces of a design argument fit together and which quality gates apply. |
| V-Model and Spec Kit | [v-model-and-spec-kit.md](v-model-and-spec-kit.md) | How the repository uses GitHub Spec Kit 1.5.1 and `spec-kit-v-model` 0.7.2: installed extension, `.specify/` layout, paired artifacts, ID schema, status rules, ISO 26262 overlay, validators and workflow order. |
| SWC design | [swc-design-method.md](swc-design-method.md) | How to allocate functions to ECUs and SWCs and specify responsibilities, ports/interfaces, state machines, sequence diagrams and the four module-design views. |
| Working concept design | [swc-design-method.md](swc-design-method.md#7-working-concept-design) | Power budget, pins and hardware-software interface, startup/shutdown, diagnostics, safety mechanisms/FFI/degradation, and the mapping from `ecus/` pages to V-model artifacts. |
| Requirements engineering | [requirements-engineering.md](requirements-engineering.md) | Requirement types, ID rules, ASIL allocation, ASPICE SWE.1/SWE.2, ISO/IEC/IEEE 29148:2018 characteristics, good vs bad body-domain examples and verification methods. |
| Traceability | [swc-design-method.md](swc-design-method.md#76-mapping-ecu-pages-to-v-model-artifacts), [traceability-matrix.md](../04-requirements/traceability-matrix.md), [v-model-and-spec-kit.md](v-model-and-spec-kit.md) | Handbook trace chain, V-Model matrices A-D and H, parent fields, generated `traceability-matrix.md`, and validator checks. |

## 2. The design chain

The repository decomposes a vehicle top-down (playbook, introduction (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); constitution, Principle IV (`../../.specify/memory/constitution.md`, local-only)):

`Vehicle feature -> System function -> Logical architecture -> ECU/Hardware/Software allocation -> Requirement (all types) -> Scenario -> Verification`

Two working layers are kept linked rather than merged. Layer 1 is the domain and ECU handbook (`book/`, `ecus/`); Layer 2 is the Spec Kit feature spec (`specs/NNN-feature/`), whose `v-model/` directory is checked by deterministic scripts. The diagram shows how a design page in this section connects the two.

```mermaid
flowchart TD
    NEED["Stakeholder need<br/>StR-BODY-..."] --> REQ["Requirement<br/>REQ-BODY-... or feature REQ-NNN"]
    REQ --> ALLOC["ECU and SWC allocation<br/>ECU-BODY-BCM, SWC-BCM-..."]
    ALLOC --> DESIGN["System, architecture and module design<br/>SYS-NNN, ARCH-NNN, MOD-NNN"]
    ALLOC --> WC["Working concept<br/>power, pins, startup, diagnostics, safety"]
    REQ --> ACC["Acceptance plan<br/>ATP-NNN-X and SCN-NNN-X#"]
    DESIGN --> STP["System test<br/>STP-NNN-X and STS-NNN-X#"]
    DESIGN --> ITP["Integration test<br/>ITP-NNN-X and ITS-NNN-X#"]
    DESIGN --> UTP["Unit test<br/>UTP-NNN-X and UTS-NNN-X#"]
    ALLOC --> HAZ["Hazard analysis<br/>HAZ-NNN"]
    ACC --> TRACE["Traceability matrix<br/>Matrices A to D and H"]
    STP --> TRACE
    ITP --> TRACE
    UTP --> TRACE
    HAZ --> TRACE
```

The left and right halves of the diagram are produced in pairs; see [v-model-and-spec-kit.md](v-model-and-spec-kit.md) for the pairing and traceability rules.

## 3. The two working layers

| Layer | Location | Owns | Example IDs | Enforcement |
|---|---|---|---|---|
| Layer 1 - Domain and ECU handbook | `book/`, `ecus/` | Narrative, functions, requirements, scenarios, problem patterns, ECU/SWC pages, use cases, design and working-concept pages | `StR-BODY-ACCESS-003`, `REQ-BODY-DOOR-014`, `SCN-BODY-EXT-012`, `ECU-BODY-BCM`, `SWC-BCM-LIGHT`, `UC-BCM-LIGHT-001`, `IF-BCM-LIGHT-001` | Review against [templates/](../../templates/), the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), ID uniqueness, link and Mermaid checks; curated by people |
| Layer 2 - Spec Kit feature specs | `specs/NNN-feature/` (`spec.md`, `plan.md`, `tasks.md`, `v-model/`) | Formal, feature-local specification and its paired verification artifacts | `REQ-001`, `REQ-NF-001`, `REQ-IF-001`, `REQ-CN-001`, `ATP-001-A`, `SCN-001-A1`, `SYS-001`, `STP-001-A`, `ARCH-001`, `ITP-001-A`, `MOD-001`, `UTP-001-A`, `HAZ-001` | Deterministic PowerShell validators, artifact status check, generated `traceability-matrix.md`; strict mode requires all canonical artifacts Approved before bridge commands run |

The layers connect through explicit references, not shared numbering. A handbook requirement ID and a feature requirement ID are different namespaces: `REQ-001` in a feature spec does not mean `REQ-BODY-...-001`. Record the source handbook ID (for example in the Rationale/Description text or in the feature's traceability notes) whenever a feature requirement formalizes a handbook need. The full paired-artifact model is in [v-model-and-spec-kit.md](v-model-and-spec-kit.md).

## 4. Design method at a glance

| Step | Activity | Design-side result | Paired verification result | Rules and link |
|---|---|---|---|---|
| 1 | Frame the need and write verifiable requirements | Handbook requirement record (`REQ-BODY-<FUNC>-NNN`, `REQ-<ECU>-<SWC>-NNN`) or feature `requirements.md` (`REQ-*`) | Acceptance criteria/plan (`ATP-NNN-X`, `SCN-NNN-X#`) | [requirements-engineering.md](requirements-engineering.md), [ISO/IEC/IEEE 29148 characteristics](requirements-engineering.md#4-isoiecieee-291482018-quality-characteristics) |
| 2 | Allocate to ECUs, then to SWCs | Allocation table, `ecus/<ecu>/architecture.md`, SWC pages | Interface and function tests derived from the contracts | [swc-design-method.md](swc-design-method.md#2-allocation-from-functions-to-ecus-and-swcs) |
| 3 | Specify ports, behaviour and internals | Ports, state machines, sequence diagrams; module-design views | `unit-test.md` (UTP/UTS) and `integration-test.md` (ITP/ITS) | [swc-design-method.md](swc-design-method.md#4-ports-interfaces-and-data-contracts), [module design views](swc-design-method.md#6-module-design-views) |
| 4 | Describe the working concept | Power budget, pins/HSI, startup/shutdown, diagnostics, safety mechanisms, degradation | Bench/HIL tests, fault injection, DTC tests (mapped into `system-test.md`, `integration-test.md`, `acceptance-plan.md`) | [working concept design](swc-design-method.md#7-working-concept-design) |
| 5 | Analyse hazards and safety | `hazard-analysis.md` (`HAZ-NNN`) with operational states, mitigations and safety mechanisms | Mitigation verification through linked `REQ`/`SYS` and tests | [v-model-and-spec-kit.md](v-model-and-spec-kit.md), [swc-design-method.md](swc-design-method.md#75-safety-mechanisms-freedom-from-interference-and-degradation) |
| 6 | Trace and validate | `system-design.md`, `architecture-design.md`, `module-design.md` (left side) | `system-test.md`, `integration-test.md`, `unit-test.md` (right side), generated `traceability-matrix.md` | [v-model-and-spec-kit.md](v-model-and-spec-kit.md), [traceability matrix](../04-requirements/traceability-matrix.md) |

## 5. Quality gates for design content

Before a design pull request is complete (playbook section 9 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), constitution Principle VI (`../../.specify/memory/constitution.md`, local-only)):

- Every required file exists at its assigned path and keeps the heading order of its template.
- IDs are unique and immutable; deprecate with `[DEPRECATED - ...]` rather than deleting or renumbering.
- Every requirement has a type-appropriate ID, an ASIL (`QM` or `A`-`D`) with rationale, a source, a verification method and at least one linked scenario.
- Handbook requirement pages follow the nine-field record; `ecus/` traceability tables reference at least one `REQ-BODY-*` and one `SCN-BODY-*` where the function is in the body domain.
- Every canonical V-model artifact checked by `validate-artifact-status.ps1` (the nine requirements, design, test and hazard artifacts) carries `**Status**: Approved` as its first `**Status**:` line; every artifact is free of `[ ]` and `TODO` placeholders; all five coverage validators exit 0. Regenerate `traceability-matrix.md` with `build-matrix.ps1`; never hand-edit it.
- Evidence labels are used correctly (**Normative**, **Vendor**, **Assumption**, *(illustrative)*), numeric claims have sources or are marked *(illustrative)*, and major pages carry a `## Reality cross-check` table.
- Mermaid diagrams parse and render on GitHub; relative links resolve.

## 6. Notes on terminology

- **Working concept** is a repository convention for the ECU-level description of power, interfaces, startup/shutdown, diagnostics and safety behaviour. It is not a defined work-product name in ISO 26262 or Automotive SPICE; map its content to the work products listed in [swc-design-method.md](swc-design-method.md#8-aspice-traceability-and-iso-26262-work-products).
- **Module design** in this repository means the V-Model level-4 design artifact (`module-design.md`, `MOD-NNN`) with four views, aligned with the extension's IEEE 1016/IEEE 42010-based method; it is software detailed design, not a hardware module.
- **SWC** follows AUTOSAR usage (a software component communicating through typed ports and runnables), but the method also applies to non-AUTOSAR software units by keeping explicit port contracts (AUTOSAR RTE (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only), [AUTOSAR VFB](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf), accessed 2026-12-25).

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| The repository combines domain-first handbook pages with Spec Kit feature specs that use paired V-Model artifacts | Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) sections 1, 7-8; [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md); [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) (accessed 2026-12-25) | Playbook and ADR are the repository's own governing sources; the upstream extension is the tool that implements pairing. |
| Spec Kit is a toolkit for spec-driven development with AI coding agents and supports extensions and hooks | [GitHub Spec Kit](https://github.com/github/spec-kit) README (accessed 2026-12-25) | Online README uses skill-style names (`/speckit-specify`) in its example; this repository's installed OpenCode integration exposes dot-style slash commands (`speckit.specify`, `speckit.v-model.*`) under `.opencode/commands/`. |
| `spec-kit-v-model` 0.7.2 enforces paired development and test artifacts with deterministic coverage scripts | [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) and [v0.7.2 release](https://github.com/leocamello/spec-kit-v-model/releases/tag/v0.7.2) (accessed 2026-12-25); extension.yml (`../../.specify/extensions/v-model/extension.yml`, local-only) (`version: "0.7.2"`); README (`../../.specify/extensions/v-model/README.md`, local-only) | Upstream describes 17 commands, 5 matrices (A-D, H) and script-based coverage; the vendored `extension.yml` lists the same version and command set. |
| V-Model design levels map to IEEE 1016:2009, IEEE 42010:2022/Kruchten 4+1, ISO 29119-4, ISO/IEC/IEEE 29148 and ISO 26262 | v-model-overview.md (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only); compliance-guide.md (`../../.specify/extensions/v-model/docs/compliance-guide.md`, local-only); [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) (accessed 2026-12-25) | The mapping is the extension's design basis, not a certification or an assessment of this repository. |
| "Working concept" is a repository-defined label for ECU-level power/interface/startup/diagnostics/safety design | Playbook section 7 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only); [ECU template](../../templates/ecu-template.md) | No ISO 26262 or ASPICE work product is named "working concept"; treat it as a container mapped to standard work products. |

## References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only), v1.0.0 (2026-12-25) - accessed 2026-12-25.
2. AutoEngResearch, Constitution (`../../.specify/memory/constitution.md`, local-only) and [ADR-004](../../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md) - accessed 2026-12-25.
3. AutoEngResearch, V-Model overview (`../../.specify/extensions/v-model/docs/v-model-overview.md`, local-only) and v-model-config reference (`../../.specify/extensions/v-model/docs/v-model-config.md`, local-only) - accessed 2026-12-25.
4. GitHub, [spec-kit](https://github.com/github/spec-kit) - accessed 2026-12-25.
5. leocamello, [spec-kit-v-model](https://github.com/leocamello/spec-kit-v-model) and [release v0.7.2](https://github.com/leocamello/spec-kit-v-model/releases/tag/v0.7.2) - accessed 2026-12-25.
6. ISO, [ISO/IEC/IEEE 29148:2018 - Requirements engineering](https://www.iso.org/standard/72089.html) - accessed 2026-12-25.
7. ISO, [ISO 26262-6:2018 - Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
8. AUTOSAR, [Specification of RTE Software (R24-11)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [Virtual Functional Bus (R24-11)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_VFB.pdf) - accessed 2026-12-25.
