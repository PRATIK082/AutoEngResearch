# Requirement Decomposition Standard — Vehicle → System → ECU → SWC → Module → Code

**Status:** Active baseline (v1.0, 2026-12-26)  
**Applies to:** `book/`, `ecus/`, `specs/`, `diagrams/`, `adr/`  
**Companion templates:** `templates/level-chain-template.md`, `templates/requirement-group-template.md`, `templates/code-level-design-template.md`  
**Normative references:** ASPICE 4.1 (SYS.1–SYS.5, SWE.1–SWE.6, HWE.1–HWE.4), ISO 26262:2018 (Part 3/4/5/6/8), ISO 21448:2022 (SOTIF), ISO/SAE 21434:2021, ISO 14229-1 (UDS), ISO 11898-1/2 (CAN FD), ISO 17987 (LIN), AUTOSAR Classic/Adaptive, ISO 24089 (OTA), MISRA C:2025, CERT C. Access dates: 2026-12-25/26.

---

## 1. Purpose and scope

Every feature in this repository must be expressible as an unbroken, bidirectional chain from OEM/vehicle intent down to module design and code-level constructs, with safety, non-functional, interface, hardware, software, system and domain requirements explicitly grouped. A feature is **not complete** until all chains and all seven diagram/code views below exist and trace cleanly.

This standard adopts the five level labels used in the worked automotive example (SYS.1, SYS.2, SWE.1, SWE.3, SWE.4) and maps them explicitly to ASPICE 4.1 process outcomes and ISO 26262 work products. Where ASPICE 4.1 assigns unit construction to SWE.3 and unit verification to SWE.4, this repository uses **SWE.3 = module/detailed design** and **SWE.4 = code-level design and implementation constructs** as a documentation convention; both are reported with their ASPICE mapping so no process claim is made that contradicts the standard.

### 1.1 Level definitions

| Level label | Automotive scope | ASPICE 4.1 mapping | ISO 26262 work products | Primary owner |
|---|---|---|---|---|
| `DOM` (Domain / OEM) | Vehicle/domain intent, regulations, OEM feature policy | SYS.1 extraction context | Stakeholder requirements, Safety Goals (SYS.1) | OEM / domain architect |
| `SYS.1` (Vehicle / OEM system req.) | Customer-visible function, vehicle-level safety goal, timing, regulation | SYS.1 Extract System Requirements | Stakeholder reqs, Safety Goals, HARA | OEM system engineering |
| `SYS.2` (System req.) | ECU/system allocation, TSR, FTTI, redundant signals, hardware-disable gates | SYS.2 Analyze System Requirements; SYS.3 Allocate | System reqs, TSR, system architecture | Tier-1 / system architect |
| `HWE` (Hardware level) | Sensors, actuators, H-bridge, current sense, power supply, pins, ASIC/PMIC | HWE.1–HWE.3 | Hardware reqs, hardware architecture, hardware safety mechanisms | HW engineer |
| `SWE.1` (Software req.) | Software requirements, SSR, E2E checks, plausibility, diagnostic behaviour | SWE.1 Specify Software Requirements | Software reqs, SSR | Software architect |
| `SWE.2` (Software architecture) | SWC partitioning, AUTOSAR layers, RTE/VFB, scheduling, ports/interfaces | SWE.2 Design Software Architecture | Software architectural design | Software architect |
| `SWE.3` (Module / detailed design) | Runnables, state machines, internal data structures, error handling, return codes | SWE.3 Detail Software Design | Software detailed design, unit spec | SWC developer |
| `SWE.4` (Code-level design) | Concrete C/C++ patterns, static allocation, MISRA/CERT compliance, bit storage, guards | SWE.3 construction + SWE.4 Verify Software Units | Software unit implementation & unit verification evidence | SWC developer |

**Never renumber existing IDs.** Chain IDs are *additive* and must cite the canonical IDs already allocated in `book/` and `ecus/` (e.g. `REQ-BODY-DOOR-014`, `REQ-DDM-LOCK-011`, `REQ-BODY-EXT-011`).

---

## 2. Mandatory requirement groups

Every level-chain document must contain these nine groups as H2 sections, in this order, with a table whose columns are `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`:

1. `## Domain Requirements (DOM)` — vehicle/domain constraints, regulatory scope, OEM feature policy, cross-domain interfaces.
2. `## Functional and Algorithmic Requirements (FR / ALG)` — observable behaviour plus algorithms, state transitions, debounce, filtering, plausibility, control law.
3. `## Non-Functional Requirements (NFR)` — timing (FTTI, latency, WCET), resource (RAM/ROM/CPU), reliability, availability, diagnosability, maintainability, quiescent current.
4. `## Interface Requirements (IF)` — signals, SOME/IP services, CAN FD/LIN frames, E2E protection, timeouts, UDS services, diagnostics.
5. `## Safety Requirements (ISO 26262)` — Safety Goal, ASIL, HARA/FTA/FMEA link, TSR, SSR, safety mechanisms, FTTI, safe state, freedom from interference (FFI).
6. `## Hardware Requirements (HWE)` — sensor/actuator/H-bridge/PMIC/pin/power/EMC constraints and hardware safety mechanisms.
7. `## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)` — explicit SYS.1 and SYS.2 allocations to ECU, network and HW/SW elements.
8. `## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)` — explicit software requirements, architecture allocation, module design constraints and code-level rules.
9. `## Security Requirements (ISO/SAE 21434)` — authentication, SecureAccess, key handling, tamper/resilience, R155/R156 interface constraints.

Every group must have **at least one row**; write `N/A — justified` only when genuinely inapplicable, with a one-line reason (never leave an empty group). All ASIL, FTTI, timing, current and threshold values that are not from a cited standard or public OEM/Tier-1 datasheet must be marked `(illustrative)` or `(assumption)`.

---

## 3. Mandatory level chains (tables)

Every level-chain document must contain three core chain tables plus the hardware/domain extension:

| Chain table | Columns | Requirement |
|---|---|---|
| `### Functional / Algorithmic Chain` | `Level | ID | Requirement / design statement | Trace to existing ID | Verification` | One row each for `SYS.1`, `SYS.2`, `SWE.1`, `SWE.3`, `SWE.4` (functional + algorithmic progression) |
| `### Safety Chain (ISO 26262)` | `Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification` | One row each for `SYS.1` (Safety Goal), `SYS.2` (TSR), `SWE.1` (SSR), `SWE.3` (module safety mechanism), `SWE.4` (code-level safety guard) |
| `### Non-Functional / Interface Chain` | `Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification` | One row each for `SYS.1`, `SYS.2`, `SWE.1`, `SWE.3`, `SWE.4` |
| `### Hardware and Domain Chain` | `Level | ID | Statement | Trace | Verification` | `DOM`, `SYS.1`, `SYS.2`, `HWE.1`, `HWE.2`, `HWE.3` where hardware is involved |

Minimum **20 requirement rows** across the nine groups, and minimum **20 chain rows** across the four chain tables.

---

## 4. Mandatory diagram and design views

All diagrams must be GitHub-renderable Mermaid (validated by `node scripts/validate-mermaid.mjs`); SysML v2 textual models remain in `diagrams/sysml/` as engineering drafts. Each level-chain document must contain **all seven views** with these exact H2 headings in order after the group/chain sections:

| H2 heading | Diagram / artefact | Level |
|---|---|---|
| `## Vehicle-to-Stack Context Diagram` | `flowchart` showing Vehicle → Domain/ECU → HW/SW → SWC → Module → Code | DOM / SYS.1 |
| `## System Architecture Diagram` | `flowchart` / `block-beta` (Mermaid v11 `block-beta`; avoid deprecated `block-beta` syntax noted in reality-check) with ECU, sensors, actuators, networks, power, safe-state path | SYS.2 / HWE |
| `## Functional and Algorithmic Flow Diagram` | `flowchart` with decision gates, debounce/filter/plausibility and safe-state branch | FR / ALG |
| `## Interaction Sequence Diagram` | `sequenceDiagram` with actors Driver/Vehicle/ECU/SWC/RTE/Dem/Tester including fault injection and recovery | SYS.2 / SWE.2 |
| `## SWC and Software Architecture Diagram` | `flowchart` showing AUTOSAR Classic/Adaptive layers, RTE/VFB, SWCs, runnables, interfaces | SWE.2 |
| `## State Flow and State Machine` | `stateDiagram-v2` with all operational/degraded/safe states, transitions and guard conditions | SWE.3 |
| `## Module Design and Code-Level Design` | SWE.3 module contract (ports, runnable, internal data structures, error handling/return codes) + SWE.4 MISRA C:2025-compliant C snippet (static allocation, E2E/Dem guards, dual-inverted safety storage where ASIL applies) | SWE.3 / SWE.4 |

Use `flowchart TD/LR`, `sequenceDiagram`, `stateDiagram-v2` and `block-beta` only; avoid unsupported syntax and non-ASCII characters in diagram labels. Every diagram must cite its source requirement IDs in the surrounding text. Add `## Reality Cross-Check` and `## References` (inline URL citations with `accessed 2026-12-25/26`) at the end.

---

## 5. ID scheme and file placement

| Artefact | Location | ID pattern |
|---|---|---|
| Feature level-chain document (body function) | `book/02-domains/body/09-level-chains/<function>.md` | `CH-BODY-<FUNC>-NNN` |
| Feature level-chain document (flagship spec) | `specs/<NNN-feature>/level-chain.md` | `CH-SPEC-<NNN>-NNN` |
| EPB / cross-domain exemplar | `book/05-scenarios/chains/EPB_electric-parking-brake.md` | `CH-CHAS-EPB-NNN` |
| ECU level-chain document | `ecus/<ecu>/level-chain.md` | `CH-ECU-<CODE>-NNN` |
| Non-body domain level-chain document | `book/02-domains/<domain>/level-chain.md` | `CH-<DOMAIN>-NNN` |
| Platform level-chain document | `book/03-platform/<platform>/level-chain.md` | `CH-PLAT-<PLATFORM>-NNN` |
| Level-tagged IDs inside chain tables | Any chain document | `SYS1-<FEAT>-NNN`, `SYS2-<FEAT>-NNN`, `HWE-<FEAT>-NNN`, `SWE1-<FEAT>-NNN`, `SWE2-<FEAT>-NNN`, `SWE3-<FEAT>-NNN`, `SWE4-<FEAT>-NNN`, `DOM-<FEAT>-NNN`, `NFR-<FEAT>-NNN`, `IF-<FEAT>-NNN`, `SF-<FEAT>-NNN`, `SEC-<FEAT>-NNN`, `ALG-<FEAT>-NNN` |

IDs in `## Requirements` groups are *level-chain records*; they must cite canonical existing IDs (e.g. `REQ-BODY-DOOR-014`, `REQ-DDM-LOCK-011`, `REQ-001`) in the `Source / Trace to existing ID` column to preserve single-source-of-truth.

---

## 6. Verification rules

A level-chain document passes when:

1. All nine mandatory H2 requirement groups exist and are non-empty (or justified `N/A`).
2. All four chain tables exist with all required level rows (`SYS.1`, `SYS.2`, `SWE.1`, `SWE.3`, `SWE.4`; plus `DOM`/`HWE` in the fourth).
3. All seven diagram/design H2 views exist, contain valid Mermaid and a SWE.3/SWE.4 design & C snippet.
4. Every requirement row has all eight columns and at least one canonical existing ID trace.
5. Values are sourced (standard/datasheet citation) or explicitly marked `(illustrative)`/`(assumption)`.
6. `node scripts/validate-mermaid.mjs` and `node scripts/check_repo.mjs` pass.
7. For flagship specs, existing `scripts/verify-all.ps1` V-model validators remain 100%.

Run `node scripts/validate-level-chains.mjs` (when present) to check rules 1–4 automatically.

---

## 7. Industrial-practice notes

- **ASPICE 4.1** bidirectional traceability: DOM/SYS.1 → SYS.2/SYS.3 → SWE.1 → SWE.2 → SWE.3/SWE.4, with verification evidence at each level; this repository's `book/04-requirements/traceability-matrix.md` and `specs/*/v-model/traceability-matrix.md` are the conformance witnesses.
- **ISO 26262:2018** safety chain: HARA → Safety Goal (SYS.1, ASIL) → TSR (SYS.2, FTTI/safe state) → SSR (SWE.1) → safety mechanism in module (SWE.3) → defensive code pattern (SWE.4); FFI, E2E protection and independent monitoring follow ISO 26262 Part 6 Annex D/E practice.
- **MISRA C:2025 / CERT C** code-level rules: no dynamic allocation in safety-related units, bounded loops, explicit initialization, dual-inverted storage for safety-critical enables, E2E CRC/counter verification before actuation, Dem event reporting, static const lookup tables.
- **ISO/SAE 21434 & UNECE R155/R156**: SecureAccess/0x29 diagnostics, authenticated OTA, key storage and security-event logging where the feature exposes external interfaces.
- Reference exemplar in this repository: `book/05-scenarios/chains/EPB_electric-parking-brake.md` (Electric Parking Brake, ASIL D), following the vehicle→stack→code pattern supplied in the task brief.

---

*End of standard. See also: Playbook (`./SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Level-chain template](../templates/level-chain-template.md) | [Reality-check report](./reality-check/REALITY_CHECK_REPORT.md)*
