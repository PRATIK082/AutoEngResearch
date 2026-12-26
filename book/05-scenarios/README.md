# Scenario Library

**Section:** `book/05-scenarios/`  
**Baseline:** 1.0.0 (2026-12-25), aligned with SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) v1.0.0  
**Companion documents:** [Scenario conventions](scenario-conventions.md), [Traceability matrix](../04-requirements/traceability-matrix.md), [Requirements engineering](../04-requirements/README.md)

## Purpose

The scenario library is the shared catalogue of testable situations for AutoEngResearch. A scenario turns a requirement into an observable, measurable behaviour that can be executed on a bench, HIL, SIL, test track, or vehicle, or checked by inspection/analysis.

Scenarios are the bridge between requirements and verification:

```text
Requirement (REQ-BODY-* or REQ-NNN) -> Scenario (SCN-BODY-* or SCN-NNN-X#) -> Verification (HIL / bench / vehicle / analysis)
```

Library rules:

- Every requirement links at least one scenario, and every scenario links at least one requirement ([requirement template](../../templates/requirement-template.md), [scenario template](../../templates/scenario-template.md)).
- Every function page carries at least three Given/When/Then scenarios and covers the relevant categories (normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics, and misuse/abuse where relevant).
- Scenario IDs are unique and immutable. Allocation follows playbook section 3 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md#3-id-rules`, local-only) and the owning page block.
- Quantitative expectations must have a source or be marked `(illustrative)`.

Detailed field rules, naming, coverage expectations, and testability rules are in [scenario-conventions.md](scenario-conventions.md).

## How scenarios are structured

Every handbook scenario uses the record from [templates/scenario-template.md](../../templates/scenario-template.md):

```text
Scenario ID: SCN-BODY-<FUNC>-NNN
Title: <Short scenario title>
Preconditions: <Vehicle state, power mode, switch position, environmental conditions>
Trigger: <Event or signal change that starts the scenario>
Expected Behaviour: <Observable, measurable outcome including timing and telltales>
Fault Injection: <None | injected fault description>
Recovery: <Expected recovery behaviour and DTC / limp-home>
Linked Requirements: REQ-BODY-<FUNC>-NNN, ...
```

The template spells the outcome field `Expected Behavior`; this section uses `Expected Behaviour`. Both spellings refer to the same field - keep one spelling within a single record.

Inside function pages, every scenario is also written in Given/When/Then form and keeps the explicit `Fault Injection` and `Recovery` fields:

```text
Given <preconditions>
When <trigger>
Then <expected behaviour>
```

Feature-level V-Model scenarios (`specs/NNN-feature/v-model/acceptance-plan.md`) use the same Given/When/Then discipline with the feature-local ID form `SCN-NNN-X#`, paired to an acceptance test case `ATP-NNN-X` and a requirement `REQ-NNN` (see playbook section 3.2).

## Scenario categories

| Category | What the scenario exercises | Example focus |
|---|---|---|
| Normal operation | Nominal request and response | Walk-away locking (`SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`); low beam activation with automatic light control (`SCN-BODY-EXT-012`) |
| Boundary condition | Threshold edge, rapid repeat request, minimum/maximum temperature or voltage, timing edge | Anti-pinch force/speed threshold; light sensor threshold crossing; rapid lock/unlock requests |
| Sensor failure | Stuck, out-of-range, missing message, implausible combination | Rain and light sensor invalid value -> default to manual switch state and set DTC (`SCN-BODY-EXT-012`) |
| Actuator failure | Open load, short to ground/battery, mechanically blocked | Lamp/LED open or short; window motor stalled or blocked |
| Network loss | Bus-off, timeout, gateway loss, partial networking wake | Lost door-module or lighting-driver frame; gateway timeout |
| Low voltage | Brown-out, cold crank, undervoltage shutdown, overvoltage | Lock or lamp behaviour during crank; undervoltage shutdown and recovery |
| Sleep / wake | Power mode transition, wake source, quiescent current | Walk-away locking while powering down; wake on door ajar or remote request |
| Diagnostics | DTC set / heal, debounce, freeze frame, UDS service 0x22 / 0x2E / 0x2F / 0x31 behaviour | Fault injection -> DTC set -> fault removed -> DTC heals after drive cycle |
| Misuse / abuse | User or attacker behaviour outside normal operation | Forced lock manipulation, replay of remote/keyless frames, tamper attempts |

Coverage expectations per function page and the testability rules are defined in [scenario-conventions.md](scenario-conventions.md#coverage-expectations) and [scenario-conventions.md](scenario-conventions.md#testability-rules).

## Where scenarios live

| Location | What it holds | ID scheme | How to navigate |
|---|---|---|---|
| Body function pages (`book/02-domains/body/03-functions/*.md`) | Scenario records under the `## Scenarios` heading, linked from the requirement table | `SCN-BODY-<FUNC>-NNN` | [door-control.md](../02-domains/body/03-functions/door-control.md), [exterior-lighting.md](../02-domains/body/03-functions/exterior-lighting.md), [window-control.md](../02-domains/body/03-functions/window-control.md), [access-and-security.md](../02-domains/body/03-functions/access-and-security.md) |
| Body scenario subfolder (`book/02-domains/body/05-scenarios/`) | Body-level scenario index and catalogue pages, including cross-cutting `SCN-BODY-SYS-NNN` scenarios | `SCN-BODY-SYS-001..030` and references to `SCN-BODY-*` | Subfolder index (authored alongside the body catalogue in this wave) |
| Body requirements layer (`book/02-domains/body/04-requirements/`) | Stakeholder needs and system requirements that scenarios trace to | `StR-BODY-*`, `REQ-BODY-SYS-001..030` | [body requirements README](../02-domains/body/04-requirements/README.md), [stakeholder needs](../02-domains/body/04-requirements/stakeholder-needs.md), [requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md) |
| ECU / SWC pages (`ecus/<ecu>/swcs/*.md`, `ecus/<ecu>/requirements-trace.md`) | SWC scenarios and use cases, traced to SWC and body requirements | `SCN-<ECU>-<SWC>-NNN`, `UC-<ECU>-<SWC>-NNN` | [ecus/door-module/](../../ecus/door-module/), [ecus/bcm/](../../ecus/bcm/) |
| V-Model feature specs (`specs/NNN-feature/v-model/acceptance-plan.md`) | Feature acceptance scenarios paired to `ATP` test cases, plus system/integration/unit test scenarios at lower levels | `SCN-NNN-X#` | [001-walk-away-locking](../../specs/001-walk-away-locking/), [002-auto-light-control](../../specs/002-auto-light-control/), [003-anti-pinch-window](../../specs/003-anti-pinch-window/) |
| [Traceability matrix](../04-requirements/traceability-matrix.md) | End-to-end chain: need -> requirement -> SWC -> scenario -> verification | All layers | Worked examples and coverage summary |

## Scenario index (baseline examples)

| Scenario ID | Title / summary | Owner page | Linked requirements | Verification methods | V-Model feature |
|---|---|---|---|---|---|
| `SCN-BODY-DOOR-021` | Walk-away locking - normal case (title and Given/When/Then on owner page) | [access-and-security.md](../02-domains/body/03-functions/access-and-security.md) | `REQ-BODY-DOOR-014` | HIL test, vehicle test, key-fob range test | [001-walk-away-locking](../../specs/001-walk-away-locking/) |
| `SCN-BODY-DOOR-022` | Walk-away locking - boundary/fault case (title and Given/When/Then on owner page) | [access-and-security.md](../02-domains/body/03-functions/access-and-security.md) | `REQ-BODY-DOOR-014` | HIL test, vehicle test, key-fob range test | [001-walk-away-locking](../../specs/001-walk-away-locking/) |
| `SCN-BODY-EXT-012` | Low beam activation with automatic light control | [exterior-lighting.md](../02-domains/body/03-functions/exterior-lighting.md) | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` | HIL test, vehicle test, light-sensor bench test | [002-auto-light-control](../../specs/002-auto-light-control/) |
| `SCN-BODY-WIN-001` | Anti-pinch window scenario (title and Given/When/Then on owner page) | [window-control.md](../02-domains/body/03-functions/window-control.md) | `REQ-BODY-WIN-001` | HIL test, bench test | [003-anti-pinch-window](../../specs/003-anti-pinch-window/) |

`SCN-BODY-EXT-012` is the canonical fault-injection/recovery example: the fault is a light sensor invalid value and recovery defaults to the manual switch state and sets a DTC. The full record and Given/When/Then form are reproduced in [scenario-conventions.md](scenario-conventions.md#example-1---scn-body-ext-012-normal-with-fault-injection-and-recovery) and in the [traceability matrix](../04-requirements/traceability-matrix.md#worked-example---exterior-lighting-auto-control).

Rows marked as examples in this index are a starting point; the authoritative record (title, exact category, expected timing, DTC) is always the owning page. Feature-level scenario lists are generated inside each feature's `v-model/traceability-matrix.md`.

## How to add a scenario

1. **Pick the owner and allocate the ID.** Function-level scenarios belong to the owning function page and its block in playbook section 3.1 (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md#31-handbook-layer`, local-only) (for example `SCN-BODY-EXT-011..020` on the exterior-lighting page, `SCN-BODY-DOOR-021..030` on the access-and-security page, `SCN-BODY-WIN-001..005` on the window-control page, `SCN-BODY-SYS-001..030` for the body scenarios catalogue). Use the next free ID; never renumber or reuse.
2. **Write the record** with all eight fields from [templates/scenario-template.md](../../templates/scenario-template.md), then add the Given/When/Then form. Use `None` and `Not applicable` only when fault injection or recovery genuinely does not apply.
3. **Choose the category and check coverage.** State the category (normal, boundary, sensor/actuator failure, network loss, low voltage, sleep/wake, diagnostics, misuse/abuse) and check the page against the [coverage expectations](scenario-conventions.md#coverage-expectations).
4. **Link requirements both ways.** Every scenario links at least one requirement ID (`Linked Requirements`); add the scenario ID to each linked requirement's `Scenarios` field.
5. **Make it testable.** Name the verification method and environment, observable signals/measurements, timing/tolerances, and pass/fail criteria. Mark unsourced thresholds `(illustrative)` ([testability rules](scenario-conventions.md#testability-rules)).
6. **Update trace surfaces.** Add the row or reference to this index, the [traceability matrix](../04-requirements/traceability-matrix.md), and (if part of a feature) the feature's `v-model/acceptance-plan.md`; then regenerate that feature's matrix with `build-matrix.ps1`.
7. **Review.** A reviewer checks ID allocation, bidirectional links, category coverage, measurability, and safe-state/recovery behaviour. For feature specs, run the V-Model validators (playbook section 8.1) and attach the results.

## Coverage and maintenance

- **Page-level minimum:** at least 3 Given/When/Then scenarios per function page; across the page cover normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, and diagnostics; add misuse/abuse where the function has a security or tamper surface.
- **Link-level minimum:** every requirement is exercised by at least one scenario; every scenario is mapped to at least one requirement and at least one verification method.
- **Change handling:** scenario IDs are immutable. If a scenario is no longer valid, mark it deprecated in its owning page and keep the ID reserved; create a new scenario ID for the replacement. Update the traceability matrix and affected feature matrix in the same change.
- **Validation:** handbook links and ID allocation are checked in review; feature-level scenarios are checked by `build-matrix.ps1` and the coverage validators. See [How the matrix is maintained and validated](../04-requirements/traceability-matrix.md#how-the-matrix-is-maintained-and-validated).

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Test case specifications should state preconditions, inputs and timing, expected behaviour with tolerances, and pass/fail criteria | ISO 26262-8:2018, 9.4.2.2 (preview) - accessed 2026-12-25 | Scenario record fields map directly to these test-case elements |
| ASPICE SWE.6 expects verification measures to be selected from requirement content, including positive tests and negative tests such as fault injection | VDA QMC Automotive SPICE PAM v4.0, SWE.6.BP1; UL SWE.6 guide - accessed 2026-12-25 | Fault Injection and Recovery are mandatory fields in every scenario record |
| Verification methods are inspection, analysis (including modelling/simulation), demonstration, and test | ISO/IEC/IEEE 29148:2018, 6.5.2.2 (preview) - accessed 2026-12-25 | Scenario verification maps to one or more of these methods |
| Cybersecurity engineering requires misuse/abuse and threat-oriented analysis feeding requirements and verification | ISO/SAE 21434:2021, Clauses 9-11 (preview) - accessed 2026-12-25 | Misuse/abuse is included as a scenario category where relevant |

## References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 3 (ID rules), 5 (scenario record), 8 (Spec Kit + V-Model workflow) - accessed 2026-12-25.
2. AutoEngResearch, [Scenario template](../../templates/scenario-template.md) and [Scenario conventions](scenario-conventions.md).
3. AutoEngResearch, [Requirements traceability matrix](../04-requirements/traceability-matrix.md).
4. VDA QMC, [Automotive SPICE Process Assessment Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) - accessed 2026-12-25.
5. UL Solutions, [Automotive SPICE SWE.6 Guide - Software Verification](https://www.ul.com/sis/resources/process-swe-6) - accessed 2026-12-25.
6. ISO, [ISO 26262-8:2018](https://www.iso.org/standard/68390.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-8-2018.pdf) - accessed 2026-12-25.
7. ISO/IEC/IEEE, [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+IEEE+29148-2018.pdf) - accessed 2026-12-25.
8. ISO/SAE International, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [preview PDF](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) - accessed 2026-12-25.
9. AutoEngResearch feature specs: [001-walk-away-locking](../../specs/001-walk-away-locking/), [002-auto-light-control](../../specs/002-auto-light-control/), [003-anti-pinch-window](../../specs/003-anti-pinch-window/).
