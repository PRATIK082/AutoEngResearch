# Body Domain Requirements

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** Requirements layer of the body-domain V-model chain: stakeholder needs -> body requirements -> scenarios -> verification.  
**Status:** Draft (working baseline, 2026-12-25).  
**Playbook:** `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)

## Purpose

This folder owns the requirement layer for the body domain. It answers four questions for every body function:

1. **Why** does the function exist? Stakeholder needs in [stakeholder-needs.md](stakeholder-needs.md).
2. **What** must the body system do? Cross-cutting requirements in [requirements-catalogue.md](requirements-catalogue.md) and function-specific requirements on the nine body function pages under [`../03-functions/`](../03-functions/).
3. **How is it exercised?** Scenarios indexed by the body scenario catalogue at [`../05-scenarios/README.md`](../05-scenarios/README.md).
4. **How is it proven?** Verification methods and trace links in [traceability.md](traceability.md) and the central matrix at [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md).

The chain follows the repository playbook and the ASPICE / ISO 26262 / ISO/SAE 21434 expectation that every requirement is
traceable upward to a stakeholder need and downward to a scenario and a verification method
([ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html), [ISO 26262-8:2018](https://www.iso.org/publication/PUB200262.html),
[ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)).

## Directory layout

| Path | Purpose |
|---|---|
| [`README.md`](README.md) | This page: conventions, ID allocation, ASIL approach, verification approach, how to add a requirement. |
| [`stakeholder-needs.md`](stakeholder-needs.md) | 45 stakeholder needs (`StR-BODY-<AREA>-001` to `-005`) across access, exterior lighting, doors, windows, seats, climate, wipers, mirrors and body power/lifecycle. |
| [`requirements-catalogue.md`](requirements-catalogue.md) | 30 cross-cutting system-level body requirements (`REQ-BODY-SYS-001` to `REQ-BODY-SYS-030`), the index of function-specific requirement blocks, and the canonical `REQ-BODY-DOOR-014` and `REQ-BODY-EXT-011` records. |
| [`traceability.md`](traceability.md) | Body-level traceability overview: needs -> requirements -> scenarios -> verification, system-level requirement allocation and coverage summary. |
| [`../03-functions/`](../03-functions/) | Authoritative function-specific requirements (`REQ-BODY-EXT-*`, `-INT-*`, `-DOOR-*`, `-WIN-*`, `-MIR-*`, `-SEAT-*`, `-CLI-*`, `-WIP-*`, `-ACC-*`) and their scenarios. |
| [`../deep-dives/`](../deep-dives/) | Deep-dive requirement blocks (`REQ-BODY-EXT-031..045`, `-SEAT-011..025`, `-DOOR-031..045`). |
| [`../05-scenarios/README.md`](../05-scenarios/README.md) | Body scenario index (including `SCN-BODY-SYS-001` to `SCN-BODY-SYS-030` and links to function scenarios). |
| [`../../../05-scenarios/README.md`](../../../05-scenarios/README.md) | Central scenario library and conventions. |
| [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md) | Central repository traceability matrix (needs, requirements, SW requirements, scenarios, verification). |
| [`../../../../templates/requirement-template.md`](../../../../templates/requirement-template.md) | Requirement record template and field rules. |
| [`../../../../templates/scenario-template.md`](../../../../templates/scenario-template.md) | Scenario record template. |
| [`../../../../templates/function-template.md`](../../../../templates/function-template.md) | Function page template (contains the `Requirements` and `Scenarios` sections). |

## Requirement ID organisation by function

IDs follow the playbook section 3 exactly: ASCII hyphens, three-digit sequence, immutable. `<FUNC>` codes route each ID
to exactly one owner block.

| Area / function | ID pattern | Requirement block | Scenario block | Owner (authoritative text) |
|---|---|---|---|---|
| Stakeholder needs | `StR-BODY-<AREA>-NNN` | `StR-BODY-ACCESS-001..005`, `-EXT-001..005`, `-DOOR-001..005`, `-WIN-001..005`, `-SEAT-001..005`, `-CLI-001..005`, `-WIP-001..005`, `-MIR-001..005`, `-PWR-001..005` | n/a | [stakeholder-needs.md](stakeholder-needs.md) |
| System-level body | `REQ-BODY-SYS-NNN` | `REQ-BODY-SYS-001..030` | `SCN-BODY-SYS-001..030` | [requirements-catalogue.md](requirements-catalogue.md) |
| Exterior lighting | `REQ-BODY-EXT-NNN` | `REQ-BODY-EXT-011..030` | `SCN-BODY-EXT-011..020` | [../03-functions/exterior-lighting.md](../03-functions/exterior-lighting.md) |
| Exterior lighting deep dive | `REQ-BODY-EXT-NNN` | `REQ-BODY-EXT-031..045` | `SCN-BODY-EXT-021..030` | [../deep-dives/](../deep-dives/) |
| Interior lighting | `REQ-BODY-INT-NNN` | `REQ-BODY-INT-001..010` | `SCN-BODY-INT-001..005` | [../03-functions/interior-lighting.md](../03-functions/interior-lighting.md) |
| Door control | `REQ-BODY-DOOR-NNN` | `REQ-BODY-DOOR-001..010` | `SCN-BODY-DOOR-001..010` | [../03-functions/door-control.md](../03-functions/door-control.md) |
| Access and security | `REQ-BODY-DOOR-NNN`, `REQ-BODY-ACC-NNN` | `REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010` | `SCN-BODY-DOOR-021..030`, `SCN-BODY-ACC-001..005` | [../03-functions/access-and-security.md](../03-functions/access-and-security.md) |
| Door and access deep dive | `REQ-BODY-DOOR-NNN` | `REQ-BODY-DOOR-031..045` | `SCN-BODY-DOOR-031..040` | [../deep-dives/](../deep-dives/) |
| Windows and sunroof | `REQ-BODY-WIN-NNN` | `REQ-BODY-WIN-001..010` | `SCN-BODY-WIN-001..005` | [../03-functions/window-control.md](../03-functions/window-control.md) |
| Mirrors | `REQ-BODY-MIR-NNN` | `REQ-BODY-MIR-001..010` | `SCN-BODY-MIR-001..005` | [../03-functions/mirror-control.md](../03-functions/mirror-control.md) |
| Seats and comfort | `REQ-BODY-SEAT-NNN` | `REQ-BODY-SEAT-001..010` | `SCN-BODY-SEAT-001..005` | [../03-functions/seat-comfort.md](../03-functions/seat-comfort.md) |
| Seat and comfort deep dive | `REQ-BODY-SEAT-NNN` | `REQ-BODY-SEAT-011..025` | `SCN-BODY-SEAT-011..020` | [../deep-dives/](../deep-dives/) |
| Climate control | `REQ-BODY-CLI-NNN` | `REQ-BODY-CLI-001..010` | `SCN-BODY-CLI-001..005` | [../03-functions/climate-control.md](../03-functions/climate-control.md) |
| Wipers and washers | `REQ-BODY-WIP-NNN` | `REQ-BODY-WIP-001..010` | `SCN-BODY-WIP-001..005` | [../03-functions/wiper-and-washer.md](../03-functions/wiper-and-washer.md) |

**Rules**

- Never define a function-specific ID in this folder. [requirements-catalogue.md](requirements-catalogue.md) only indexes those
  blocks and marks them "defined in function page" with the link path.
- Do not exceed a block. Deep dives use their own extension blocks (`EXT-031..045`, `SEAT-011..025`, `DOOR-031..045`) and
  must not reuse IDs from the function page blocks.
- IDs are unique across the whole repository and are never reused after deprecation. Use `Status: Deprecated` and keep the ID.
- Cross-references are by ID only; link to the owning page for the record body.
- The canonical `Task.md` examples are `REQ-BODY-DOOR-014` (walk-away locking, `StR-BODY-ACCESS-003`, `SCN-BODY-DOOR-021` /
  `SCN-BODY-DOOR-022`) and `REQ-BODY-EXT-011` with scenario `SCN-BODY-EXT-012` (automatic low beam). They are reproduced in
  [requirements-catalogue.md](requirements-catalogue.md#canonical-example-records).

## Requirement types

The body domain covers all requirement types required by the playbook. Each `REQ-BODY-SYS-*` record is tagged with a type in
the catalogue index; function pages cover the same types where relevant.

| Type | What it constrains | Body examples |
|---|---|---|
| Functional | Observable behaviour in nominal conditions | `REQ-BODY-SYS-001` power mode coordination; `REQ-BODY-DOOR-014` walk-away locking; `REQ-BODY-EXT-011` automatic low beam |
| Performance / timing | Latency, cycle time, capacity, settling time | `REQ-BODY-SYS-003` wake response; `REQ-BODY-SYS-015` UDS P2/P2* timing; `REQ-BODY-SYS-005` quiescent current |
| Safety (ASIL) | Fault reaction, safe state, degradation, freedom from interference | `REQ-BODY-SYS-021` E2E protection; `REQ-BODY-SYS-026` freedom from interference; `REQ-BODY-SYS-027` safe state |
| Security | Authentication, integrity, access control, key lifecycle | `REQ-BODY-SYS-016` TARA/CSMS; `REQ-BODY-SYS-017` command authentication; `REQ-BODY-SYS-018` secure boot; `REQ-BODY-SYS-019` key revocation |
| Diagnostics | DTCs, UDS services, session/timing, logging | `REQ-BODY-SYS-012` UDS services; `REQ-BODY-SYS-013` DTC snapshot/healing; `REQ-BODY-SYS-014` diagnostic access control |
| Configuration | Variant coding, calibration, safe defaults | `REQ-BODY-SYS-029` coding integrity; `REQ-BODY-SYS-030` OTA update coordination |
| Interface | Signals, protocols, timeouts, E2E, network management | `REQ-BODY-SYS-020` signal timeout; `REQ-BODY-SYS-022` bus-off recovery; `REQ-BODY-SYS-023` network management |
| Environmental / EMC | Voltage, temperature, load dump, EMC, quiescent current | `REQ-BODY-SYS-006` to `REQ-BODY-SYS-011` (ISO 16750-2, ISO 16750-4, UN R10) |

## ASIL assignment approach

1. **HARA first.** Each body function is assessed through the ISO 26262-3:2018 item definition, hazard analysis and risk
   assessment (HARA), producing safety goals with ASIL A-D
   ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html)).
2. **QM by default for comfort, convenience and theft protection.** Lighting, locks, windows (except anti-pinch),
   mirrors, seats, climate, wipers, access and wake/sleep are `QM` unless the HARA derives a safety goal. A QM assignment
   must carry a one-line rationale in the requirement or owning function page (for example, walk-away locking is QM and
   security-relevant; see `REQ-BODY-DOOR-014`).
3. **ASIL when a malfunction can cause a vehicle-level hazard.** Typical candidates are power-window and sunroof
   anti-pinch (FMVSS No. 118 and UN R21 limit closing force to 100 N), unintended seat or powered-door motion, and
   safety-related communication (E2E). Assign the ASIL from the HARA, not from the component's popularity.
4. **Cross-cutting requirements inherit.** `REQ-BODY-SYS-021` (E2E), `REQ-BODY-SYS-026` (freedom from interference) and
   `REQ-BODY-SYS-027` (safe state) are baselines marked `B (baseline; inherits ...)` so the ASIL of the protected signal
   or function (up to D) is never lowered by the catalogue.
5. **ASIL decomposition is constrained.** Only the schemas of ISO 26262-9:2018 clause 5 are allowed, with sufficient
   independence and the original ASIL kept in parentheses: ASIL D -> C(D) + A(D) or B(D) + B(D) or D(D) + QM(D), ASIL C
   -> B(C) + A(C) or C(C) + QM(C), ASIL B -> A(B) + A(B) or B(B) + QM(B), ASIL A -> A(A) + QM(A). Decomposition does not
   relax hardware architectural metric or PMHF targets, which remain at the original safety-goal ASIL
   ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html)).
6. **Process requirements are QM.** HARA completeness (`REQ-BODY-SYS-024`) and decomposition governance
   (`REQ-BODY-SYS-025`) are QM process requirements; the safety requirements they govern keep their HARA ASIL.
7. **Document non-obvious assignments.** Every non-QM assignment or non-obvious QM assignment is explained on the owning
   function page (safe state, fault reaction time, rationale).
8. **Confirm the classification.** ASIL assignments are `Draft` until the HARA for the body domain is reviewed and the
   safety case confirms them.

## Verification methods

Each requirement uses one or more verification methods from ISO/IEC/IEEE 15288:2023
([ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html)) and names the concrete means in its `Verification`
field in the form `<Method> - <means>`:

| Method | Use in the body domain | Typical means |
|---|---|---|
| **Test** | Measure behaviour under controlled stimulus, including faults and environmental stress | SIL/MIL, bench, HIL, EMC chamber, climatic chamber, vehicle test, key-fob range test, fault injection, penetration test |
| **Inspection** | Examine a work product or physical configuration against the requirement | Diagnostic specification review, coding specification review, HARA review, production provisioning audit, visual telltale inspection |
| **Analysis** | Reason from models, calculations or evidence where exhaustive testing is impractical | Power-budget analysis, FMEA/FTA, TARA, dependent failure analysis, freedom-from-interference analysis, protection-circuit review |
| **Demonstration** | Show correct operation of the delivered function in representative conditions | Vehicle walk-around demonstration, service-tool demonstration, HMI demonstration |

**Rules for the `Verification` field**

- Use at least one method per requirement; safety-related requirements need independent verification evidence at the
  required ASIL (ISO 26262-8:2018, [ISO 26262 package](https://www.iso.org/publication/PUB200262.html)).
- Prefer the least expensive means that gives valid evidence (SIL -> bench -> HIL -> vehicle), but do not claim HIL
  evidence for environmental, EMC or E2E/coding requirements that need a chamber, vehicle or analysis.
- Each requirement links at least one scenario (`Linked Scenarios`); the scenario carries the preconditions, trigger,
  expected behaviour, fault injection and recovery, and is the basis of the test case.
- Verification status is tracked in the central matrix and in the V-model feature specs under `specs/NNN-feature/v-model/`
  (for example `specs/001-walk-away-locking/v-model/`), where each `REQ-*` is paired with an acceptance test and scenario.

**Verification means referenced in this catalogue:** HIL test, vehicle test, key-fob range test, bench functional test,
light-sensor bench test, EMC chamber test against the UN R10 immunity and emission requirements, climatic-chamber test (ISO 16750-4), ISO 16750-2
electrical-load tests, UDS diagnostic conformance test, fault injection, penetration test, quiescent-current measurement,
and the corresponding inspections and analyses.

## How to add a requirement

1. **Check ownership and the ID block.** Find the function in the table above. If the ID falls in a function page or
   deep-dive block, open that page; do not add it here. Use the next unused ID inside the block only. Never reuse a
   deprecated ID.
2. **Write the stakeholder need first** if it does not exist. Add or reference a `StR-BODY-<AREA>-NNN` in
   [stakeholder-needs.md](stakeholder-needs.md) with title, need, source/stakeholder role, rationale and priority.
3. **Draft the nine-field record** using [`templates/requirement-template.md`](../../../../templates/requirement-template.md):
   - **ID** unique and immutable; **Title** short noun phrase without a full stop.
   - **Requirement** one testable behaviour, `shall` for mandatory or `should` for recommended; quantify every threshold
     or cite the clause that defines it, and mark unsourced values *(illustrative)*.
   - **Rationale** links the need, hazard, regulation or architecture decision.
   - **ASIL** from the HARA or inherited per the section above; QM needs a rationale.
   - **Source** stakeholder need ID, hazard ID, standard clause or `Assumption`.
   - **Verification** one or more methods plus concrete means.
   - **Linked Scenarios** at least one `SCN-BODY-<FUNC>-NNN` or `SCN-BODY-SYS-NNN`.
   - **Status** `Draft` until reviewed; `Approved` only after verification planning exists.
4. **Define or update the scenario** in the owning function page or body scenario catalogue using
   [`templates/scenario-template.md`](../../../../templates/scenario-template.md), including `Fault Injection` and
   `Recovery`. Keep at least one scenario link on each side.
5. **Do not duplicate the definition.** Cross-referencing elsewhere uses the ID only; the record lives on its owning page.
   If a requirement appears in this catalogue as a canonical example, keep the owning page and the catalogue text
   identical.
6. **Update traceability in the same change.** Add the row to [traceability.md](traceability.md) and to the central matrix
   [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md); update the
   scenario index [`../05-scenarios/README.md`](../05-scenarios/README.md).
7. **Check links, IDs and status.** Run the documentation check where available (`node scripts/check_repo.mjs`) and
   confirm there are no duplicate definitions or broken relative links. If a feature is specified in `specs/`, run the
   V-model validators listed in the playbook section 8.1.
8. **Review and transition status.** Review by safety (for ASIL assignments), cybersecurity (for security requirements) and
   the domain owner. Move `Draft -> In review -> Approved`; use `Deprecated` instead of deletion.

## Traceability, scenarios and templates

- **Body traceability overview:** [traceability.md](traceability.md)
- **Central traceability matrix:** [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md)
- **Body scenario index:** [`../05-scenarios/README.md`](../05-scenarios/README.md)
- **Central scenario library:** [`../../../05-scenarios/README.md`](../../../05-scenarios/README.md)
- **Requirement template:** [`templates/requirement-template.md`](../../../../templates/requirement-template.md)
- **Scenario template:** [`templates/scenario-template.md`](../../../../templates/scenario-template.md)
- **Playbook:** `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
- **ECU and SWC layer:** [`ecus/`](../../../../ecus/) (for example [`ecus/bcm/`](../../../../ecus/bcm/) for the body control module)

## Status and review rules

| Status | Meaning | Exit criterion |
|---|---|---|
| `Draft` | Written, not yet reviewed | All nine fields present; at least one scenario and need linked |
| `In review` | Under domain/safety/security review | Reviewer assigned; open comments tracked |
| `Approved` | Baseline for verification planning | Verification method and means agreed; traceability rows complete |
| `Deprecated` | Superseded or withdrawn | Replacement ID recorded in the rationale; ID never reused |

## References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| R1 | ISO 26262-1:2018, Road vehicles - Functional safety - Part 1: Vocabulary | <https://www.iso.org/standard/68383.html> |
| R2 | ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase | <https://www.iso.org/standard/68385.html> |
| R3 | ISO 26262-6:2018, Road vehicles - Functional safety - Part 6: Product development at the software level | <https://www.iso.org/standard/68388.html> |
| R4 | ISO 26262-9:2018, Road vehicles - Functional safety - Part 9: ASIL-oriented and safety-oriented analyses | <https://www.iso.org/standard/68391.html> |
| R5 | ISO 26262:2018 package (parts 1-12, including Part 8 supporting processes) | <https://www.iso.org/publication/PUB200262.html> |
| R6 | ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering | <https://www.iso.org/standard/70918.html> |
| R7 | ISO/IEC/IEEE 15288:2023, Systems and software engineering - System life cycle processes | <https://www.iso.org/standard/81702.html> |
| R8 | ISO 16750-2:2023, Road vehicles - Electrical loads | <https://www.iso.org/standard/76119.html> |
| R9 | ISO 16750-4:2023, Road vehicles - Climatic loads | <https://www.iso.org/standard/77580.html> |
| R10 | ISO 14229-1:2026, Unified diagnostic services (UDS) - Part 1: Application layer | <https://www.iso.org/standard/87962.html> |
| R11 | UN Regulation No. 155, cyber security and cyber security management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> |
| R12 | UN Regulation No. 156, software update and software update management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> |
| R13 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| R14 | 49 CFR 571.118, FMVSS No. 118, power-operated window, partition and roof panel systems | <https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118> |
| R15 | UN Regulation No. 21, interior fittings, Rev.2 Amend.4 | <https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf> |
| R16 | UN Regulation No. 10, electromagnetic compatibility | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> |
