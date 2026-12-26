# ADR-003: Body Domain as First Deep Dive

- **Status:** Accepted
- **Date:** 2026-12-25
- **Deciders:** Repository maintainer (AutoEngResearch)
- **Consulted:** Domain authors, ECU authors, safety reviewers, research agents
- **Supersedes:** none

## Context

ADR-001 establishes a domain-first handbook with six vehicle domains. The first deep dive must produce a complete, evidence-backed vertical slice - narrative, functions, requirements, scenarios, deep dives, ECUs, and diagrams - that proves the templates, ID blocks, traceability, and review workflow before the pattern is repeated for other domains. Choosing the wrong first domain would either over-invest in a narrow safety argument or under-document the method.

Candidates considered were the six domains in Task.md (`../Task.md`, local-only): ADAS/AD, Body, Chassis, Powertrain, Infotainment, and Connectivity. A good first domain should:

- expose a broad set of observable functions with clear inputs and outputs that can be modeled as state machines and scenarios;
- offer rich, realistic fault and degradation cases (sensor faults, actuator faults, network loss, low voltage, sleep/wake, diagnostics);
- be relevant to high-volume production vehicles and to the Classic AUTOSAR, LIN, and CAN platform most readers meet first;
- involve a mix of ASIL levels so ASIL justification and mixed-criticality are practised without leading with ASIL-D argumentation;
- have enough public, independent sources to satisfy the evidence rule of at least two independent public sources per domain, ECU, and function page.

## Decision

The **Body domain** is the first deep dive, located at `book/02-domains/body/`, with the following deliverables:

1. **Domain overview**: `README.md`, `01-scope.md`, and `02-ecus-and-components.md` following `templates/domain-template.md` (10 required sections).
2. **Nine function pages** under `03-functions/`: `exterior-lighting.md`, `interior-lighting.md`, `door-control.md`, `window-control.md`, `mirror-control.md`, `seat-comfort.md`, `climate-control.md`, `wiper-and-washer.md`, and `access-and-security.md`, each following `templates/function-template.md`.
3. **Three deep dives** under `deep-dives/`: exterior lighting, seat and comfort, and door and access, each using its own extension ID block from playbook section 3.1.
4. **Supporting catalogues and views**: `04-requirements/`, `05-scenarios/`, `06-interfaces/`, `07-diagnostics/`, `08-failure-modes/`, and `diagrams/`, including the system requirement and stakeholder need catalogue (`REQ-BODY-SYS-*`, `StR-BODY-*`) and system scenarios (`SCN-BODY-SYS-*`).
5. **ECU map** under `ecus/`: body-relevant ECU folders `bcm`, `door-module`, `lighting-driver`, and `seat-module`, with `zone-controller` documenting zonal hosting and allocation trade-offs. The remaining ECU folders (`adas-domain-controller`, `cockpit-domain-controller`, `vehicle-control-unit`) remain catalogue entries and are not Body traceability targets.
6. **Linked traceability**: per-ECU `requirements-trace.md` files and Body traceability views connecting SWC requirements, body requirements, scenarios, and verification.

### Rationale

- **Visible functions.** Lighting, locking, windows, mirrors, seats, climate, wipers, and access are directly observable by users. Their behavior is easy to explain, draw as state machines, and turn into acceptance scenarios.
- **Clear inputs and outputs.** Switches, rain and light sensors, position and occupant sensors, LIN/CAN signals, lamps, motors, and HVAC actuators give clean interface tables and sequence diagrams.
- **Rich fault scenarios.** Invalid sensor values, actuator stall and anti-pinch events, network loss, low voltage, sleep/wake transitions, and diagnostics recovery exercise the fault-injection and recovery fields required by the scenario format.
- **High-volume production relevance.** Body controllers and body control modules are common across vehicle segments and typically host lighting, locking, wiper, mirror, window, and seat-related convenience functions, making the domain practical for a broad audience.
- **Low/medium ASIL mix.** Body requirements are expected to be predominantly QM to ASIL B (for example, the walk-away locking example in Task.md is QM), with each record justifying its own ASIL. This practises hazard analysis, ASIL justification, and mixed-criticality without starting from ASIL-D.
- **Zonal transition realism.** Many Body functions are moving to zone controllers, so Body is a good place to explain the domain-versus-zonal distinction and the path from domain controllers to zonal and central-HPC architectures.

## Consequences

### Positive

- Produces a complete exemplar (functions, deep dives, catalogues, ECUs, traceability, diagrams) that later domains can copy with domain-specific content.
- Exercises the full authoring and review workflow: templates, ID allocation blocks, nine-field requirements, eight-field scenarios, Mermaid validation, ECU traceability, and a linked V-Model feature spec.
- Builds on familiar, observable functions and a well-known BCM reference, lowering the barrier for new contributors and for source-backed research.
- Leaves the safety-critical ASIL-D depth (Chassis) and high-compute, Adaptive AUTOSAR depth (ADAS, Infotainment) for later domains, after the process is proven.

### Negative / Trade-offs

- Lower compute and architecture complexity than ADAS; the first deep dive does not exercise Adaptive AUTOSAR, sensor fusion, or high-performance compute patterns beyond what `book/03-platform/` covers.
- Body implementations vary widely by OEM and by zonal versus domain topology; the ECU map is a reference architecture, not a single production vehicle program.
- Predominantly QM and ASIL A-B content means high-ASIL mechanisms (for example lockstep, memory protection, and ASIL-D safety arguments) are not deeply exercised here.
- Breadth is large: 9 function pages, 3 deep dives, catalogues, and 5 ECU folders in one wave create a risk of uneven depth unless the success criteria below are enforced.
- Climate, thermal management, power modes, and OTA cross domain boundaries; scope notes and cross-links are needed to avoid overlap with platform chapters and other domains.
- Contributors interested mainly in ADAS/AD or Chassis must wait for later deep dives.

### Neutral

- Body is expected to lean on Classic AUTOSAR, LIN/CAN, and low-power modes; other domains will add Adaptive AUTOSAR and high-compute concerns.
- The domain deep dive and the `specs/` V-Model layer stay linked by explicit IDs rather than by copying records (ADR-002).
- The deep-dive order can be revisited only by a new ADR that supersedes this one.

## Alternatives Considered

| Option | Why not chosen |
|---|---|
| ADAS/AD first | Highest industry visibility, but perception, sensor fusion, planning, and driver monitoring depend on ML and SOTIF argumentation, Adaptive AUTOSAR, high-performance compute, and large simulation evidence chains; the higher ASIL/SOTIF burden and less observable, less deterministic functions would slow the first complete vertical slice and make the first handbook wave much harder to verify. |
| Chassis first | Strong safety relevance (steering, braking, suspension, stability control), but dominated by ASIL-D safety argumentation, narrower function variety for a broad audience, and a heavy verification story; better as a later deep dive once the templates, hazard flow, and review process are proven on Body. |

## Compliance and Enforcement

- Use `templates/domain-template.md`, `templates/function-template.md`, `templates/requirement-template.md`, `templates/scenario-template.md`, `templates/ecu-template.md`, `templates/swc-template.md`, and `templates/use-case-template.md`.
- Stay inside the ID blocks allocated in playbook section 3.1; do not change another page's block. Mandatory Task.md examples must exist: `REQ-BODY-DOOR-014` (walk-away locking, ASIL QM, source `StR-BODY-ACCESS-003`, scenarios `SCN-BODY-DOOR-021` and `SCN-BODY-DOOR-022`) and `SCN-BODY-EXT-012` (low beam activation with automatic light control, including Fault Injection and Recovery fields).
- Every factual claim without common-sense status carries a source URL; each domain, ECU, and function page has a `## Reality cross-check` table with at least two independent public sources. Do not invent measurements, timings, or prices; label illustrative values `(illustrative)` and separate normative, vendor, and assumption statements.
- Reviewers apply the playbook section 9 quality checklist. Mermaid diagrams must validate; relative links must resolve; `research/**`, `.specify/extensions/**`, and `.specify/scripts/**` are not modified.
- A later change to the first-domain choice or scope requires a superseding ADR.

### Success criteria (exit gate for the Body deep dive)

- `book/02-domains/body/README.md`, `01-scope.md`, and `02-ecus-and-components.md` exist with the required domain template sections and a reality cross-check citing at least two independent sources each.
- All 9 function pages exist; each has at least 5 requirements, at least 3 Given/When/Then scenarios, at least 1 Mermaid state machine, diagnostics, safety/security, and failure modes, and covers normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, and diagnostics across its scenarios.
- All 3 deep dives exist and their records stay inside their extension ID blocks.
- `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, and `SCN-BODY-EXT-012` exist with the required fields and links; all `REQ-BODY-*` and `SCN-BODY-*` IDs are unique across the repository.
- ECU pages `ecus/bcm`, `ecus/door-module`, `ecus/lighting-driver`, `ecus/seat-module`, and `ecus/zone-controller` exist with README, architecture, SWC pages, and `requirements-trace.md`; each traceability table references at least one `REQ-BODY-*` and one `SCN-BODY-*`.
- Every Body requirement record has all nine fields and an allowed status, traces to a source, and links to at least one scenario and one verification method; scenario records link back to requirements.
- Every Mermaid diagram parses; no broken relative links exist in Body or ECU pages.
- The first feature spec (for example `specs/001-walk-away-locking/`) passes `validate-artifact-status.ps1` and all five coverage validators, and its `traceability-matrix.md` is generated by `build-matrix.ps1` (see ADR-004).
- A second domain can be started by copying the folder structure and templates without changing Body conventions.

## Related Decisions and References

- [ADR-001](ADR-001-domain-based-repository-taxonomy.md) - domain-first taxonomy and legacy corpus freeze
- [ADR-002](ADR-002-separate-requirements-scenarios-and-design-artifacts.md) - requirement, scenario, design, and traceability record separation
- [ADR-004](ADR-004-adopt-spec-kit-and-v-model-extension.md) - feature-spec tooling referenced by the exit gate
- [ADR-005](ADR-005-mermaid-and-sysml-v2-diagram-standard.md) - diagram standards for function, ECU, and cross-cutting views
- Task.md (`../Task.md`, local-only) - "Domain coverage" and "Body domain deep dive"
- Spec Kit + V-Model Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 1 and 3-9
- [STMicroelectronics - Body Control Module (BCM)](https://www.st.com/en/applications/body-and-convenience/body-control-module-bcm.html) (accessed 2026-12-25)
- [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) (accessed 2026-12-25)
- [Zonal architecture overview, Promwad](https://promwad.com/news/zonal-architecture-vehicle-electronics) (accessed 2026-12-25)
- [ISO 26262-1:2018 - Road vehicles - Functional safety](https://www.iso.org/standard/68383.html) (accessed 2026-12-25)
