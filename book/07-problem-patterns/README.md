# Problem Patterns

Structured engineering memory of recurring, diagnosed automotive software problems. One file = one problem pattern = one known problem, its root cause, how to detect it, the fix, how to prove the fix, and how to prevent it from coming back.

The library is the structured successor to the "problem-solving knowledge base" example in Task.md (`../../Task.md`, local-only) and follows the Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only). Problem patterns feed requirements, scenarios, diagnostic specifications, FMEA reviews, V-Model test cases and lessons learned across the handbook (`book/`) and ECU layer (`ecus/`).

## Current scope

- **Domain:** Body (first deep-dive domain).
- **Seed patterns:** `PP-BODY-001` to `PP-BODY-006`, status **Draft for review** (2026-12-25).
- Other domains add their own pattern files with their domain code (see [ID rules](#id-rules)).

## Record structure

Every pattern file uses the exact section order of [templates/problem-pattern-template.md](../../templates/problem-pattern-template.md):

| Section | What the engineer must find there |
|---|---|
| `# Problem Pattern: <title>` | Short, searchable problem name |
| `## Problem ID` | `PP-<DOMAIN>-NNN` |
| `## Domain` | `<Domain> / <Function or subdomain>` |
| `## Symptoms` | Observable complaints, DTCs, measurement findings, test failures |
| `## Context` | Vehicle state, software version, network state, environment, trigger conditions |
| `## Root Cause` | Technical mechanism and contributing factors |
| `## Detection` | Reproduction and diagnosis steps: current measurement, counters, oscilloscope, UDS services, HIL test |
| `## Solution` | Concrete fix: configuration, debounce, plausibility, architecture, process |
| `## Verification` | Tests with duration, cycle counts and pass/fail criteria that prove the fix and guard against regression |
| `## Prevention` | Requirement, design rule, review checklist item, scenario or regression test |
| `## Affected Versions` | Software/hardware versions where the pattern was observed and where it was fixed |
| `## Sources` | URLs with access date; what each source supports |

### Evidence and number labelling

Every numeric value must be either sourced or explicitly labelled:

- **normative** - clause of a published regulation or standard; cite the clause and URL.
- **vendor** - datasheet, application note, AUTOSAR specification or OEM service information; cite the URL.
- **typical** - commonly used engineering value or rule of thumb; confirm per project.
- **(illustrative)** - example value used for test design or version data; replace with project data.
- **assumption** - unverified project-specific hypothesis; must be validated before use.

Do not invent field measurements, life-cycle durations or price figures. If a value is not sourced, mark it `(illustrative)` or `(typical)`.

## ID rules

- **Format:** `PP-<DOMAIN>-NNN`, for example `PP-BODY-001` (Playbook section 3.1).
- **`<DOMAIN>`:** uppercase short code of the owning domain: `BODY` today. Use the domain chapter code for other domains (e.g., `CHASSIS`, `POWERTRAIN`, `ADAS`, `INFOTAINMENT`, `CONNECTIVITY`); cross-cutting platform/EE patterns use the code agreed with the platform section owner.
- **`NNN`:** zero-padded three-digit sequence, allocated per domain starting at `001`, never reused and never renumbered. A retired pattern keeps its file and ID, with a note in `## Affected Versions` naming the superseding pattern.
- **File name:** `PP-<DOMAIN>-NNN-<kebab-case-title>.md`.
- **References:** cite the ID as plain text (`PP-BODY-001`) in requirements, scenarios, tests and designs; link to the file with a relative Markdown link when writing in `book/`.
- **One problem per record:** if two issues share detection and fix, keep them in one pattern; if not, split them and cross-link the IDs.

## Pattern index

| ID | Pattern | Function / area | Primary trigger | Key fix | Affected versions | File |
|---|---|---|---|---|---|---|
| PP-BODY-001 | Door module wakes repeatedly | Door Control - latch input, wake-up, network management | Latch switch bounce longer than 20 ms debounce; repeated CAN wake-ups; DTC U0140 in receivers | Debounce 20 ms -> 80 ms, plausibility check, wake qualification | SW 2.1.0-2.3.4 (per Task.md) | [PP-BODY-001](PP-BODY-001-door-module-repeated-wake.md) |
| PP-BODY-002 | Exterior LED lamp open-load false DTC | Exterior Lighting - lamp-out diagnostics | LED load below bulb threshold; cold/hot diagnosis mismatch; LED retrofit | Per-lamp-variant thresholds, blanking, LED open-load mode, cold-diagnosis handling | BCM lighting SW 3.0.0-3.2.1 (illustrative) | [PP-BODY-002](PP-BODY-002-exterior-led-open-load-false-dtc.md) |
| PP-BODY-003 | Window anti-pinch false reversal | Window Control - express-up and normalization | Cold seal stiffness, stale normalization after battery disconnect, low voltage | Temperature/voltage compensation, NVM normalization validity, event qualification | Door-module SW 1.8.0-1.9.3 (illustrative) | [PP-BODY-003](PP-BODY-003-window-anti-pinch-false-reversal.md) |
| PP-BODY-004 | Seat memory position loss after undervoltage / battery disconnect | Seat and Comfort - memory, NVM | Shutdown-only NvM write; battery disconnect or supply collapse before write completes | Save-on-change plus `NvM_WriteAll` fallback, brownout early warning, redundant CRC block | Seat-module SW 2.0.0-2.2.3 (illustrative) | [PP-BODY-004](PP-BODY-004-seat-memory-loss-undervoltage.md) |
| PP-BODY-005 | Wiper LIN stall or unexpected stop | Wiper and Washer - LIN motor, stall and park | Snow/frozen blade stall; LIN timeout; park Hall loss | Park-on-timeout, stall detection with bounded retry, park-before-sleep, Hall plausibility | Motor SW 4.1.0-4.2.2, BCM 1.7.0-1.7.4 (illustrative) | [PP-BODY-005](PP-BODY-005-wiper-lin-stall-unexpected-stop.md) |
| PP-BODY-006 | Quiescent current drain from LIN node not sleeping | Body cross-cutting - LIN sleep, partial network, ECU power | Master keeps LIN schedule; PNC mapped to LIN; stuck wake pin; bus dominant/back-feed | Go-to-Sleep and schedule stop, PNC mapping fix, wake validation, transceiver sleep, termination checks | BCM and LIN slave SW 5.0.0-5.1.2 (illustrative) | [PP-BODY-006](PP-BODY-006-quiescent-current-drain-lin-sleep.md) |

## Quick triage by symptom

| Symptom | Start with |
|---|---|
| Parked battery drain, periodic wake bursts, U0140 | PP-BODY-001, then PP-BODY-006 |
| Bulb-out warning although LED lamp works; flicker/glow when off | PP-BODY-002 |
| Express-up reverses with no obstacle, cold or after battery disconnect | PP-BODY-003 |
| Seat/mirror memory lost after battery service or low voltage | PP-BODY-004 |
| Wipers stop mid-screen in snow, park position lost, LIN motor silent | PP-BODY-005 |
| Parked current stays high, LIN bus never idle, ECU not sleeping | PP-BODY-006 |

## How to add a pattern

1. **Allocate the ID.** Take the next free `NNN` for the domain from the index and the directory listing; copy [templates/problem-pattern-template.md](../../templates/problem-pattern-template.md) to `book/07-problem-patterns/PP-<DOMAIN>-NNN-<kebab-title>.md`.
2. **Fill every section in template order.** Keep the exact heading names (`# Problem Pattern: ...`, `## Problem ID`, `## Domain`, `## Symptoms`, `## Context`, `## Root Cause`, `## Detection`, `## Solution`, `## Verification`, `## Prevention`, `## Affected Versions`). Add `## Sources` after `## Affected Versions`.
3. **Ground the facts.** Cite at least two independent public sources where possible (standard/regulation, AUTOSAR specification, vendor datasheet or application note, OEM service information). Put URLs and "accessed YYYY-MM-DD" in `## Sources`; label numbers as described above.
4. **Make Solution and Verification testable.** State the concrete change and give tests with setup, duration or cycle counts and pass/fail criteria. Detection must let another engineer reproduce and confirm the root cause.
5. **Link the artefacts.** Name the next free requirement/scenario ID to add or update (`REQ-<DOMAIN>-<FUNC>-NNN`, `SCN-<DOMAIN>-<FUNC>-NNN`) and the ECU/SWC, function page or diagnostic specification it touches. Update the index table and, if useful, the triage table in this README.
6. **Validate.** Run `node scripts/check_repo.mjs` from the repository root (relative links and duplicate IDs) and `node scripts/validate-mermaid.mjs` if you add a diagram. Check that headings match the template and that no number is unlabelled.
7. **Review.** A reviewer checks: symptoms traceable to a real field/bench case or explicit scenario, root cause consistent with the evidence, solution does not weaken a safety or regulatory function (e.g., FMVSS 118 anti-pinch), verification covers the failure corner, and prevention names an owner artefact.

## Related artefacts

- [Problem pattern template](../../templates/problem-pattern-template.md) - required section structure.
- Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - repository map, ID rules, authoring rules, V-Model workflow.
- Task.md - problem-solving knowledge base (`../../Task.md`, local-only) - original problem-pattern example (PP-BODY-001 source).
- Body domain handbook: `book/02-domains/body/` (function pages, requirements, scenarios, diagnostics and failure modes) and the body ECU pages under `ecus/`.
- Requirement and scenario catalogues: `book/02-domains/body/04-requirements/`, `book/02-domains/body/05-scenarios/`, `book/04-requirements/`, `book/05-scenarios/`.
- Validation scripts: [scripts/check_repo.mjs](../../scripts/check_repo.mjs), [scripts/validate-mermaid.mjs](../../scripts/validate-mermaid.mjs).
- V-Model feature specs: `specs/NNN-feature/` (use pattern IDs in requirements, hazard analysis and test rationale).
