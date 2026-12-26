# Scenario Conventions

**Section:** `book/05-scenarios/`  
**Baseline:** 1.0.0 (2026-12-25)  
**Companion documents:** [Scenario library README](README.md), [Traceability matrix](../04-requirements/traceability-matrix.md), [Scenario template](../../templates/scenario-template.md), SPEC_KIT_V_MODEL_PLAYBOOK.md (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

## Purpose and scope

These conventions are the authoring and review rules for every scenario in AutoEngResearch:

- **Handbook scenarios** on body function pages, in the body scenarios catalogue, and on ECU/SWC pages (`SCN-BODY-<FUNC>-NNN`, `SCN-BODY-SYS-NNN`, `SCN-<ECU>-<SWC>-NNN`).
- **V-Model feature scenarios** inside `specs/NNN-feature/v-model/` (`SCN-NNN-X#`, paired with `ATP-NNN-X`).

They implement the scenario record and coverage requirements of the playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (sections 3 and 5) and the [scenario template](../../templates/scenario-template.md), and align with ISO 26262-8 Clause 9 test-case specification, ASPICE SWE.6 verification measures, ISO/IEC/IEEE 29148 verification methods, and ISO/SAE 21434 for misuse/abuse coverage.

## Record fields

Every handbook scenario has all eight fields below. Missing or empty fields fail review; use `None` or `Not applicable` only when the field genuinely does not apply and say why in the owning page.

| Field | Required | Rule | Canonical example (`SCN-BODY-EXT-012`) |
|---|---|---|---|
| **Scenario ID** | Yes | Unique, immutable ID from the owner's block (see [Naming rules](#naming-rules)); ASCII hyphens; three-digit sequence | `SCN-BODY-EXT-012` |
| **Title** | Yes | Short noun phrase describing the behaviour under test; no final full stop; distinguishes the scenario from sibling scenarios | Low beam activation with automatic light control |
| **Preconditions** | Yes | Explicit, repeatable starting state: vehicle power mode (for example READY, ACC, OFF, sleep), switch/stalk position, ambient or environmental conditions, variant coding, and prior state a tester must establish | Vehicle in READY, light switch in AUTO, ambient light below threshold |
| **Trigger** | Yes | The single event or signal change that starts the scenario; must be observable or injectable | Rain and light sensor reports darkness |
| **Expected Behaviour** | Yes | Observable, measurable outcome with timing, tolerance, telltale, state transition, and/or DTC; quantifies pass/fail. Thresholds need a source or an `(illustrative)` marker | Low beam on within 300 ms, telltale on, DRL transitions to position mode |
| **Fault Injection** | Yes | `None`, or the injected fault with type, injection point, value, and timing (sensor stuck/invalid, open load, short, bus-off, low voltage, blocked actuator, etc.) | Light sensor invalid value |
| **Recovery** | Yes | Expected behaviour after fault removal or mitigation: fallback state, automatic resume or required power cycle, DTC storage/healing, limp-home. Use `Not applicable` when no recovery behaviour exists | Default to manual switch state and set DTC |
| **Linked Requirements** | Yes | One or more requirement IDs that the scenario exercises (`REQ-BODY-*` or `REQ-<ECU>-<SWC>-NNN`); must match the requirement's `Scenarios` field bidirectionally | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` |

Field-name notes:

- The scenario template spells the outcome field `Expected Behavior`; this section and the function-page template use `Expected Behaviour`. Use one spelling within a record and do not rename fields in existing records without a review.
- The outcome field maps to the `Then` part; `Preconditions` maps to `Given`; `Trigger` maps to `When`.
- `Fault Injection` is a mandatory field even for normal scenarios (`None`). `Recovery` is mandatory even when no recovery applies (`Not applicable`).
- Quantitative thresholds such as the 300 ms and 2 s values in the canonical records are carried from the playbook; if no calibratable engineering source is attached, mark them `(illustrative)` on the owning page.

## Given / When / Then form

Every scenario inside a function page is also written as Given/When/Then bullets (playbook section 5, [scenario template](../../templates/scenario-template.md)):

```text
Given <preconditions>
When <trigger>
Then <expected behaviour>
```

Rules for the form:

- **Given** lists the same preconditions as the record, including the power mode and any condition that must be established by test equipment (for example a simulated sensor value).
- **When** states exactly one trigger event. Do not combine independent triggers with "and"; split them into separate scenarios.
- **Then** states the observable outcome(s) that belong to that trigger: signal values, lamp/telltale state, movement, measured timing/force/voltage, DTC status, UDS response, or state transition. Multiple observable consequences of one trigger may be listed with `And` or additional `Then` bullets.
- The Given/When/Then text and the record fields must agree. A reviewer treats any mismatch as a defect.
- Given/When/Then describes behaviour at the requirement boundary, not implementation steps or internal code paths.

## Naming rules

### ID patterns

| Layer | Entity | Pattern | Example | Owner |
|---|---|---|---|---|
| Handbook | Domain function scenario | `SCN-BODY-<FUNC>-NNN` | `SCN-BODY-EXT-012`, `SCN-BODY-DOOR-021`, `SCN-BODY-WIN-001` | Function page / deep dive named in playbook section 3.1 |
| Handbook | Cross-cutting body scenario | `SCN-BODY-SYS-NNN` | `SCN-BODY-SYS-001` (pattern example) | Body scenarios catalogue (`SCN-BODY-SYS-001..030`) |
| Handbook | SWC scenario | `SCN-<ECU>-<SWC>-NNN` | `SCN-BCM-LIGHT-001` (pattern example) | `ecus/<ecu>/swcs/*.md` |
| V-Model feature | Acceptance scenario | `SCN-NNN-X#` | `SCN-001-A1` (pattern example, paired to `ATP-001-A`) | `specs/NNN-feature/v-model/acceptance-plan.md` |
| V-Model feature | System / integration / unit scenarios | `STS-NNN-X#`, `ITS-NNN-X#`, `UTS-NNN-X#` | `STS-001-A1` (pattern example) | `system-test.md`, `integration-test.md`, `unit-test.md` |

`<FUNC>` codes: `EXT` exterior lighting, `INT` interior lighting, `DOOR` door control, `WIN` windows/sunroof, `MIR` mirrors, `SEAT` seat/comfort, `CLI` climate, `WIP` wipers/washers, `ACC` access & security, `SYS` body cross-cutting.

### Owner blocks (handbook layer)

| Owner | Scenario block |
|---|---|
| exterior-lighting page | `SCN-BODY-EXT-011..020` |
| interior-lighting page | `SCN-BODY-INT-001..005` |
| door-control page | `SCN-BODY-DOOR-001..010` |
| window-control page | `SCN-BODY-WIN-001..005` |
| mirror-control page | `SCN-BODY-MIR-001..005` |
| seat-comfort page | `SCN-BODY-SEAT-001..005` |
| climate-control page | `SCN-BODY-CLI-001..005` |
| wiper-and-washer page | `SCN-BODY-WIP-001..005` |
| access-and-security page | `SCN-BODY-DOOR-021..030`, `SCN-BODY-ACC-001..005` |
| exterior lighting deep dive | `SCN-BODY-EXT-021..030` |
| seat & comfort deep dive | `SCN-BODY-SEAT-011..020` |
| door & access deep dive | `SCN-BODY-DOOR-031..040` |
| body scenarios catalogue | `SCN-BODY-SYS-001..030` |

### Naming rules

- **One ID per scenario; IDs are unique and immutable.** Never renumber an existing scenario. If a scenario is withdrawn, mark it deprecated in the owning page and keep the ID reserved; create a new ID for a replacement scenario with changed intent.
- **Allocate only inside the owning block.** Take the next free sequence number in the block from the playbook (for example `SCN-BODY-DOOR-021..030` belongs to the access-and-security page). Do not exceed the block; if a new block is needed, update the playbook in the same PR before creating the scenario.
- **Never invent IDs outside the defined blocks.** For domains without an allocated block, keep the traceability matrix row `planned` rather than inventing a scenario ID.
- **Format:** uppercase `SCN-`, ASCII hyphens only, three-digit zero-padded sequence (`001`, not `1`). No suffixes, variant tags, or status words in handbook scenario IDs; features and lower V-Model levels encode their own suffixes (`-A1`, etc.).
- **V-Model feature IDs are a separate namespace.** `SCN-NNN-X#` must match an `ATP-NNN-X` base key and a `REQ-NNN` (or `REQ-<CAT>-NNN`) base key. They do not replace handbook `SCN-BODY-*` IDs; the feature records the handbook link in `spec.md`/`v-model/requirements.md` and the generated matrix.
- **Valid examples:** `SCN-BODY-EXT-012`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-001`, `SCN-BODY-SYS-001`, `SCN-BCM-LIGHT-001`, `SCN-001-A1`.
- **Invalid patterns (do not use):** a two-digit sequence instead of a three-digit `NNN`; lowercase letters or underscores; a block that belongs to a different owner (for example a deep-dive scenario block on a function page); a sequence number beyond the owning block; any ID for a domain that has no allocated block.

## Coverage expectations

Every function page must carry **at least three** Given/When/Then scenarios, and the page's scenario set must collectively cover the categories below where relevant to the function. Every requirement links at least one scenario, and every scenario links at least one requirement.

| Category | Coverage expectation | Reviewer looks for |
|---|---|---|
| **Normal operation** | At least one nominal end-to-end request/response scenario per function page | Preconditions match the normal operating mode; expected behaviour includes user-visible feedback (lamps, telltales, locking, motion) and timing |
| **Boundary condition** | Scenarios around every threshold, timer, or range limit; test both sides of the threshold, minimum/maximum values, and rapid repeated requests | Numeric threshold and tolerance stated; sourced or `(illustrative)`; no ambiguous "near the limit" wording |
| **Sensor failure** | Stuck, out-of-range, missing message, and implausible combination for each safety- or function-relevant sensor input | Fallback value/state, degraded mode, telltale, and DTC behaviour specified; recovery path given |
| **Actuator failure** | Open load, short to ground/battery, and mechanically blocked/stalled actuator where the function drives an actuator | Detection method, safe/degraded reaction (for example output off or limited), telltale, DTC |
| **Network loss** | Bus-off, message timeout, gateway loss, and partial networking wake where the function depends on network signals | Timeout value, substitute/default behaviour, recovery when communication returns |
| **Low voltage** | Brown-out, cold crank, undervoltage shutdown, and overvoltage where electrical limits affect behaviour | Voltage thresholds, defined behaviour during and after the event, state retention or reset |
| **Sleep / wake** | Power mode transition (for example READY -> OFF -> sleep), wake source, and quiescent-current expectations | No unintended wake or actuator activity; required function available after wake; state retention rules |
| **Diagnostics** | DTC set, debounce, freeze frame, healing, and UDS service behaviour (for example 0x22 read, 0x2E write, 0x2F I/O control, 0x31 routine control) for diagnosable functions | DTC setting/healing conditions, tester-visible response, and recovery after service action. Illustrative DTC codes must be marked as examples and follow vendor/SAE J2012 naming |
| **Misuse / abuse** | User or attacker behaviour outside normal operation where the function has a tamper, access, or security surface (for example locking, keyless entry, remote access) | Threat/misuse modelled, expected rejection or safe response, logging or DTC, and trace to a security requirement where one exists |

Additional coverage rules:

- **Threshold edges:** where a requirement defines a numeric limit, cover just-inside, at, and just-outside the limit; state the tolerance used to judge pass/fail.
- **Fault reaction and DTC scenarios:** every requirement with a safe state, fault reaction, or DTC must have at least one scenario that injects the fault and states recovery/healing.
- **Category tagging:** name the category in the scenario title or in the owning page's scenario table so gaps are easy to see. A scenario may cover more than one category, but it is still one trigger and one ID.
- **Counts are not coverage:** a page with three normal scenarios and no fault coverage does not meet the expectations even though it meets the numeric minimum. Reviewers record missing categories as explicit gaps on the owning page or in the [traceability matrix](../04-requirements/traceability-matrix.md).
- **V-Model feature layer:** every `REQ-NNN` must map to at least one `ATP-NNN-X` and every ATP to at least one `SCN-NNN-X#`; coverage is computed deterministically by `build-matrix.ps1` and must be validated with the coverage validators (playbook section 8.1), not estimated by hand.

## Testability rules

1. **One scenario, one trigger.** A scenario tests one event or signal change. If two independent triggers must be exercised, write two scenarios.
2. **Explicit, repeatable preconditions.** State power mode, switch positions, vehicle speed if relevant, ambient conditions, voltages, temperatures, variant coding, and prior state needed for the starting condition. Do not rely on unstated default conditions.
3. **Observable outputs only.** Expected behaviour must be visible to a tester or test equipment: bus signals, hardwired outputs, lamp/telltale state, motor movement, measured force/current/time, DTC status, or UDS response. Avoid internal software variables unless exposed by measurement or calibration.
4. **Measurable acceptance criteria.** Quantify timing, tolerance, and thresholds ("within 300 ms", "force below X N", "DTC status Pending then Confirmed"). Every number needs a source or an `(illustrative)` marker; never invent precise values without one.
5. **Pass/fail must be decidable.** The `Then` part must allow an unambiguous pass/fail decision and, where relevant, state the measurement tolerance and test environment (bench, HIL, SIL, vehicle).
6. **Concrete fault injection.** State the fault type, where it is injected, its value, and timing/duration. For example: "rain and light sensor signal invalid value injected for 500 ms" rather than "sensor breaks".
7. **Concrete recovery.** State the expected reaction after fault removal or mitigation: fallback state, automatic resume or required sleep/wake cycle, DTC storage/healing, and whether the driver is alerted. Use `Not applicable` only when the function has no recovery behaviour.
8. **Environment and independence.** Make the scenario independently executable where possible and name the required test environment or rig. Note dependencies (for example two key fobs, a light sensor simulator, a window motor test rig).
9. **Consistency with the requirement.** The scenario may not weaken, strengthen, or reinterpret the requirement. Use **shall** in requirement records; scenario expectations use "shall" or present-tense observable statements consistent with the requirement. If the scenario reveals a requirement problem, raise a requirement change instead of hiding it in the scenario.
10. **No design prescription.** Describe black-box behaviour at the requirement boundary; do not prescribe internal algorithms, functions, or class names.
11. **Safety-related scenarios.** State the expected safe state or degraded behaviour and reference the ASIL source on the requirement. Never write a scenario that requires bypassing a safety mechanism to observe behaviour.
12. **Diagnostics and DTC examples.** UDS services follow ISO 14229 practice; example DTC codes must be marked illustrative and aligned with vendor/SAE J2012 naming. Do not present invented DTC numbers as production values.
13. **Bidirectional link rule.** IDs in `Linked Requirements` must exist in the owning requirement table, and each requirement's `Scenarios` field must list the scenario ID.
14. **Link hygiene.** Use ASCII hyphens and `->` in prose; relative links must resolve inside the repository.

### Good and bad examples

| Anti-pattern (bad) | Why it fails | Improved wording |
|---|---|---|
| "When the sensor fails, the lights should react quickly and maybe set a fault." | No fault type, no observable output, unquantified "quickly", ambiguous "maybe", no recovery | "Light sensor invalid value -> default to manual switch state and set DTC" (see `SCN-BODY-EXT-012`) |
| "When the driver walks away, the doors lock." | No precondition (vehicle state, all doors closed, fob inside), no timing, no recovery statement | "Given all doors closed and all key fobs inside the detection zone; When the last key fob leaves the interior detection zone; Then BCM locks all doors within 2 seconds (threshold from `REQ-BODY-DOOR-014`; add source or `(illustrative)`) " |
| "Test anti-pinch by blocking the window and check it stops." | No force/travel/timing criterion, no fault/recovery field, no pass/fail tolerance; bench environment not named | State window position, closing speed, obstacle force/travel limit with source, reaction time, reversal distance, bench rig, and a pass/fail tolerance; link `REQ-BODY-WIN-001` and `SCN-BODY-WIN-001` |

## Traceability to verification

Every scenario must connect to a verification method and to a test or check that produces objective evidence. Verification methods are the four ISO/IEC/IEEE 29148 methods: inspection, analysis (including modelling and simulation), demonstration, and test.

| Verification method | Suitable scenario types | Baseline example |
|---|---|---|
| **Test - HIL** | Signal-level timing, network loss/timeout, sensor invalid values, DTC set/heal, state transitions on simulated vehicle signals | `SCN-BODY-EXT-012` (HIL test) for `REQ-BODY-EXT-011` |
| **Test - bench** | Actuator load/force limits, electrical faults (open/short), sensor simulation, voltage sweeps | `SCN-BODY-WIN-001` (bench test) for `REQ-BODY-WIN-001` |
| **Test - vehicle** | End-to-end customer-visible behaviour, key-fob range, environmental/track conditions, system integration | `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` (vehicle test, key-fob range test) for `REQ-BODY-DOOR-014` |
| **Test - SIL** | Control logic, state machines, algorithms, fault-propagation models where the plant is simulated | `planned` where a SIL environment exists |
| **Analysis** | Timing, power, thermal, force, or range calculations; FMEA/FTA; cases where testing to realistic conditions is not feasible or cost-effective | `planned` per requirement where analysis is the stated method |
| **Inspection / Demonstration** | Configuration and calibration checks, visual/telltale checks, qualitative functional demonstrations | `planned` per requirement where inspection or demonstration is stated |

Fault injection is a **test technique** applied inside test methods (bench, HIL, SIL, vehicle), not a separate ISO/IEC/IEEE 29148 method.

Traceability rules:

- **Record to matrix:** the `Verification` field on the linked requirement names the method and means; the scenario is linked to that requirement; a row in the [traceability matrix](../04-requirements/traceability-matrix.md) records the chain scenario -> verification. Update the matrix whenever a scenario or its verification changes.
- **Scenario to test case:** when a scenario becomes a test case or test procedure, assign the test-case ID from the relevant test plan (V-Model feature: `ATP-NNN-X`; SWC test: test case in the ECU test plan) and record the result against that ID. The scenario ID remains stable and is referenced by the test case.
- **Feature pairing:** V-Model scenarios `SCN-NNN-X#` must pair with an ATP of the same base key and a requirement of the same base key (`REQ-NNN` -> `ATP-NNN-X` -> `SCN-NNN-X#`); pairing and bidirectional coverage are validated by `build-matrix.ps1` and the coverage validators, and the generated matrix is the evidence.
- **Test case content:** test cases built from scenarios include a unique ID, the version of the work product under test, preconditions and configuration, environmental conditions, input data and time sequence, expected behaviour with acceptable ranges and timing/tolerance behaviour, and pass/fail criteria (ISO 26262-8, 9.4.2.2).
- **Change impact:** when a requirement changes, review all linked scenarios and tests. Clarifications that preserve intent may update the scenario in place; changed triggers, preconditions, or expected behaviour require a new scenario ID and deprecation of the old one, with trace rows updated in the same PR.
- **Evidence:** test reports record pass/fail against the test-case ID and scenario ID, including measured values and configured environment. `planned` trace rows remain `planned` until this evidence or a validated test plan exists.

## Examples

### Example 1 - `SCN-BODY-EXT-012` (normal with fault injection and recovery)

Canonical record from the playbook (authoritative page: [exterior-lighting.md](../02-domains/body/03-functions/exterior-lighting.md)):

| Field | Value |
|---|---|
| Scenario ID | `SCN-BODY-EXT-012` |
| Title | Low beam activation with automatic light control |
| Preconditions | Vehicle in READY, light switch in AUTO, ambient light below threshold |
| Trigger | Rain and light sensor reports darkness |
| Expected Behaviour | Low beam on within 300 ms, telltale on, DRL transitions to position mode |
| Fault Injection | Light sensor invalid value |
| Recovery | Default to manual switch state and set DTC |
| Linked Requirements | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` |

Given/When/Then form:

- **Given** vehicle in READY, light switch in AUTO, ambient light below threshold
- **When** the rain and light sensor reports darkness
- **Then** low beam is on within 300 ms, the telltale is on, and DRL transitions to position mode

Fault and recovery: inject a light sensor invalid value -> the system defaults to the manual switch state and sets a DTC.

Verification: HIL test (the owning requirement record `REQ-BODY-EXT-011` also lists vehicle test and light-sensor bench test). V-Model feature: [specs/002-auto-light-control/](../../specs/002-auto-light-control/). Note: the 300 ms value is the canonical timing in the playbook record and is marked `(illustrative)` in the [body requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md); attach an engineering source or keep the `(illustrative)` marker on the owning page until calibrated.

### Example 2 - `SCN-BODY-DOOR-021` (walk-away locking, illustrative)

> **Illustrative example.** This record shows the conventions applied to the canonical walk-away locking requirement `REQ-BODY-DOOR-014`. The authoritative record (title, wording, category, DTC) is maintained on [access-and-security.md](../02-domains/body/03-functions/access-and-security.md), and `SCN-BODY-DOOR-021` / `SCN-BODY-DOOR-022` are the two scenarios linked from that requirement. The body requirements catalogue classifies `SCN-BODY-DOOR-021` as normal walk-away locking and `SCN-BODY-DOOR-022` as the boundary/fault case (for example key fob remaining in cabin or door ajar); this example follows that split.

| Field | Value |
|---|---|
| Scenario ID | `SCN-BODY-DOOR-021` |
| Title | Walk-away locking after the last key fob leaves the vehicle |
| Preconditions | Vehicle stationary with power mode OFF, all doors closed, all key fobs inside the interior detection zone, central locking unlocked |
| Trigger | Last key fob leaves the interior detection zone while all doors remain closed |
| Expected Behaviour | BCM commands locking of all doors within 2 seconds; all door lock statuses report locked (threshold from `REQ-BODY-DOOR-014`; add source or `(illustrative)` if not calibrated) |
| Fault Injection | None |
| Recovery | Not applicable |
| Linked Requirements | `REQ-BODY-DOOR-014` |

Given/When/Then form:

- **Given** the vehicle is stationary in power mode OFF, all doors are closed, and all key fobs are inside the interior detection zone
- **When** the last key fob leaves the interior detection zone
- **Then** the BCM locks all doors within 2 seconds and all door lock statuses report locked

Verification: HIL test, vehicle test, key-fob range test. V-Model feature: [specs/001-walk-away-locking/](../../specs/001-walk-away-locking/).

### Example 3 - `SCN-BODY-DOOR-022` (walk-away locking fault case, illustrative)

> **Illustrative example.** Same caveat as Example 2: the owning page is [access-and-security.md](../02-domains/body/03-functions/access-and-security.md). This example shows how a suppressed-lock fault case is written with explicit fault injection and recovery for `REQ-BODY-DOOR-014`.

| Field | Value |
|---|---|
| Scenario ID | `SCN-BODY-DOOR-022` |
| Title | Walk-away locking inhibited while a door is ajar |
| Preconditions | Vehicle stationary with power mode OFF, all key fobs inside the interior detection zone, central locking unlocked, one door ajar |
| Trigger | Last key fob leaves the interior detection zone while the door-ajar signal is active |
| Expected Behaviour | Walk-away locking is inhibited: no lock-all command is issued while a door is open and the doors remain unlocked; lock feedback (if specified on the owning page) does not indicate locked |
| Fault Injection | Door-ajar switch stuck closed or invalid door-ajar signal during key-fob exit (fault example; exact DTC and debounce values per owning page) |
| Recovery | After all doors are closed and the fob detection signal is valid, walk-away locking completes within 2 seconds; a sensor fault is stored as a DTC per the owning page and heals per its diagnostics definition |
| Linked Requirements | `REQ-BODY-DOOR-014` |

Given/When/Then form:

- **Given** the vehicle is stationary in power mode OFF, all key fobs are inside the interior detection zone, and one door is ajar
- **When** the last key fob leaves the interior detection zone and the door-ajar signal remains active
- **Then** the BCM does not issue a lock-all command and the doors remain unlocked
- **And given** all doors are then closed and the signal is valid, **when** the trigger condition still holds, **then** walk-away locking completes within 2 seconds and any sensor fault sets a DTC

Verification: HIL test, vehicle test, key-fob range test. V-Model feature: [specs/001-walk-away-locking/](../../specs/001-walk-away-locking/).

## Review checklist

- [ ] Scenario ID is valid for the owner block, unique, and not renumbered; no ID invented outside a defined block.
- [ ] All eight record fields are present; `Fault Injection` and `Recovery` are explicitly filled (`None` / `Not applicable` only when justified).
- [ ] Given/When/Then form is present and agrees with the record fields.
- [ ] Preconditions are explicit and repeatable; the trigger is a single event; expected behaviour is observable and measurable with timing/tolerance and pass/fail criteria.
- [ ] Every quantitative threshold has a source or an `(illustrative)` marker; example DTC codes are marked illustrative and follow vendor/SAE J2012 naming.
- [ ] Linked requirements exist and list the scenario back in their `Scenarios` field.
- [ ] Category is identified; the page's scenario set satisfies the coverage expectations or records explicit gaps.
- [ ] Verification method, environment/test means, and test-case mapping are stated.
- [ ] Safety-related scenarios state the safe/degraded behaviour and ASIL source on the requirement; misuse/abuse scenarios exist where a security surface exists.
- [ ] Trace surfaces updated: owning page, [scenario index](README.md#scenario-index-baseline-examples), [traceability matrix](../04-requirements/traceability-matrix.md), and feature `v-model/` artifacts with regenerated matrix if applicable.
- [ ] Relative links resolve; no Unicode arrows in IDs or validator-parsed files.

## Reality cross-check

| Claim | Reality / source | Notes |
|---|---|---|
| Test-case specifications include unique ID, work-product version, preconditions and configuration, environmental conditions, input data and timing, expected behaviour with timing/tolerance, and pass/fail criteria | ISO 26262-8:2018, 9.4.2.2 (preview) - accessed 2026-12-25 | Scenario record fields and testability rules map onto these elements |
| Verification measures are selected according to requirement content, including boundary values and equivalence classes, positive and negative tests such as fault injection | VDA QMC Automotive SPICE PAM v4.0, SWE.6.BP1; UL SWE.6 guide - accessed 2026-12-25 | Boundary and fault-injection scenarios are required by the coverage table |
| Four standard verification methods are inspection, analysis (including modelling and simulation), demonstration, and test; verification methods are associated with requirements as they are created | ISO/IEC/IEEE 29148:2018, 6.5.2.2 (preview) - accessed 2026-12-25 | Requirement `Verification` field records the method and means |
| Cybersecurity engineering links threat scenarios and risk assessment to cybersecurity goals and requirements that are verified during product development | ISO/SAE 21434:2021, Clauses 9-11 (preview) - accessed 2026-12-25 | Misuse/abuse scenarios are included where the function has a security surface |

## References

1. AutoEngResearch, Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - sections 3 (ID rules), 5 (scenario record), 8 (Spec Kit + V-Model workflow).
2. AutoEngResearch, [Scenario template](../../templates/scenario-template.md).
3. AutoEngResearch, [Scenario library README](README.md) and [Requirements traceability matrix](../04-requirements/traceability-matrix.md).
4. VDA QMC, [Automotive SPICE Process Assessment Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) - accessed 2026-12-25.
5. UL Solutions, [Automotive SPICE SWE.6 Guide - Software Verification](https://www.ul.com/sis/resources/process-swe-6) - accessed 2026-12-25.
6. ISO, [ISO 26262-8:2018](https://www.iso.org/standard/68390.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-8-2018.pdf) - accessed 2026-12-25.
7. ISO/IEC/IEEE, [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html); [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+IEC+IEEE+29148-2018.pdf) - accessed 2026-12-25.
8. ISO/SAE International, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [preview PDF](https://cdn.standards.iteh.ai/samples/iso/iso-sae-21434-2021/d10b253f4fa94db482416f4fc608d83a/iso-sae-21434-2021.pdf) - accessed 2026-12-25.
9. AutoEngResearch feature specs: [001-walk-away-locking](../../specs/001-walk-away-locking/), [002-auto-light-control](../../specs/002-auto-light-control/), [003-anti-pinch-window](../../specs/003-anti-pinch-window/).
