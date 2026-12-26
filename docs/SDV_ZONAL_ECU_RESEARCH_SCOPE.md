# SDV Zonal ECU Research Scope, Orchestration, and Verification Protocol

**Status:** Active operating protocol for branch `research/sdv-zonal-ecu-architecture`  
**Date:** 2026-12-26  
**Base:** `research/domain-ecu-taxonomy` @ `8a049c3`  
**Layer hub:** [book/01c-sdv-zonal-architecture/README.md](../book/01c-sdv-zonal-architecture/README.md)  
**Related:** [Two-Book Strategy and Improvement Plan](./BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md) · [Requirement Decomposition Standard](./REQUIREMENT_DECOMPOSITION_STANDARD.md) · [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md)

---

## 1. Scope of the directive

The user supplied a 58-ECU baseline (`USER-01..58` in [user-ecu-derivation-trace.md](../book/01c-sdv-zonal-architecture/user-ecu-derivation-trace.md)) plus two public high-end/luxury ECU inventories (`WEB-A01..20`, `WEB-B01..30`) and asked for a deep, self-directed derivation covering:

1. Every ECU / vECU / ZCU / HPC entry in a production vehicle and an upcoming software-defined vehicle (SDV) zonal architecture, including consolidation and 2×-scale expansion where the engineering evidence demands it.
2. Components, protocols, stacks, SoCs, production-part integration, and software placement (edge ECU vs Zonal Controller vs HPC vs shared across both).
3. The entire vehicle network, system architecture, flows, flowcharts, sequence diagrams, logics, conditions and modules.
4. Multiple applications per module, each with its own architecture, diagram, flowchart, conditions and logic.
5. Multi-agent orchestration with **independent cross-verification**: one agent verifies another agent's activity, checks whether anything was missed or under-specified, announces gaps, and pushes every check.

Deliverables live under `book/01c-sdv-zonal-architecture/` inside the living handbook. `research/` is never rewritten (frozen 289-record evidence corpus).

## 2. Transcription normalisation (decisions taken)

The brief was dictated; these canonical interpretations are fixed for the whole layer:

| Dictated wording | Canonical interpretation |
|---|---|
| "journals", "HPC journal" | Zonal Controller / Zonal Gateway (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`) and HPC compute host (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`) |
| "front two zones, back two zones, middle one HPC, up two HPC" | 4 physical zones + 1 central orchestration HPC + 2 upper compute HPCs |
| "adders" | ADAS / ADS perception, fusion, planning, fail-operational control on `HPC-ADAS` |
| "ECO / ECI / VCU" | ECU / vECU / VCU (`ECU-PT-VCU`) |
| "software moved to journal / ECU / shared" | Deterministic placement gates G1–G5 (Section 4) |

## 3. Canonical ID and file contract

- **153 canonical entries** (`ECU-*`, `ZCU-*`, `HPC-*`, `vECU-*`) in [ecu-master-catalogue.md](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md), grouped `D1..D8` (20 / 22 / 22 / 29 / 18 / 16 / 14 / 12).
- **8 domain derivation pages** (`domains/01-*` .. `domains/08-*`) cover every canonical ID in a per-ECU table with components, stack, SoC class, triggers/conditions, failure modes and DTC/UDS notes.
- **9 module pages** (`modules/01-*` .. `modules/09-*`) are indexed by [module-application-catalogue.md](../book/01c-sdv-zonal-architecture/module-application-catalogue.md); every module has ≥3 applications (`APP-MM-NN`) with per-application architecture, flowchart, sequence diagram, conditions and logic.
- **7 backbone pages** cover architecture topology, SoC/compute platforms, protocol/stack matrix, zonal allocation matrix, vehicle flows and sequence diagrams, level chain (`DOM-SDV-*` → `SWE4-SDV-*`), and the master catalogue + derivation trace.
- **Cross-verification audits** under `audits/` follow the [audit index](../book/01c-sdv-zonal-architecture/audits/README.md); each audit has a target producer, independent findings, and applied fixes.

## 4. Software placement gates (G1–G5)

| Gate | Decision rule | Target host |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop | Dedicated edge ECU |
| **G2** | Regional I/O, power distribution, local actuation | Zonal Controller (ZCU) |
| **G3** | Sensor fusion, optimisation, graphics, cloud/OTA orchestration | HPC compute host |
| **G4** | Redundancy, portability, failover across hardware | SHARED (vECU across ZCU + HPC or dual ZCU) |
| **G5** | Certified supplier black box, legacy validated binary | Dedicated ECU |

Every canonical row in the master catalogue and every domain/module application cites its governing gate(s) and notes where logic is shared.

## 5. Orchestration waves

| Wave | Agents | Responsibility | Files owned |
|---|---|---|---|
| **Backbone** | Main agent | Branch, interpretation, 153-ID catalogue, derivation trace, level chain, hub, protocol | `README.md`, `sdv-architecture-overview.md`, `ecu-master-catalogue.md`, `user-ecu-derivation-trace.md`, `level-chain.md`, `docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md` |
| **A** | A1–A4 (4 parallel) | Domain derivation (8 pages) + 4 backbone matrices/flows | `domains/01..08`, `soc-and-compute-platforms.md`, `protocol-and-stack-matrix.md`, `zonal-allocation-matrix.md`, `vehicle-flows-and-sequence-diagrams.md` |
| **B** | B1–B3 (3 parallel) | Module/application design (9 pages, ≥27 applications) | `modules/01..09`, `module-application-catalogue.md` |
| **C** | C1–C4 (4 parallel cross-verifiers) | One agent verifies a *different* agent's Wave A/B deliverables; writes audit report **and** fixes gaps in place | `audits/<target>-verification.md` + bounded fixes to the audited files |

**Ownership rule:** an agent only writes its assigned files; no agent commits, pushes or merges. The main agent integrates, runs all validation gates, commits and pushes.

## 6. Verification gates (mandatory for every agent and every wave)

1. `node scripts/check_repo.mjs` — all relative links resolve, no duplicate handbook ID definitions.
2. `node scripts/validate-mermaid.mjs` — all Mermaid blocks parse (flowchart, sequenceDiagram, stateDiagram-v2; ASCII quoted labels).
3. `node scripts/validate-level-chains.mjs` — 9 requirement groups, 4 chain tables, 7 diagram views, required `## Reality Cross-Check` and `## References`.
4. `node ui/tests/validate-ui.mjs` — catalogue schema, paths, core UI files, forbidden tokens.
5. Forbidden exact-token organisation/vendor scan — **0 hits** (`cockpit` substring allowed).
6. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-all.ps1 -Quiet` — full local suite.

Quality bar per domain page: ≥150 lines, ≥4 Mermaid diagrams, per-ECU table covering every assigned canonical ID, components, stack, SoC, trigger conditions, failure modes, DTC/UDS and `## Reality Cross-Check` + `## References`. Quality bar per module page: ≥120 lines, ≥3 applications, and per-application architecture, flowchart, sequence, conditions and logic.

## 7. Cross-verification checklist (Wave C)

Verifiers must explicitly answer, in `audits/<target>-verification.md`:

- [ ] Are **all** assigned canonical IDs present with complete component/stack/SoC/condition/failure-mode data?
- [ ] Are any real automotive use cases missing (cold start, crank, fail-silent, limp-home, OTA rollback, cyber incident, diagnostics routing, thermal derate, energy arbitration, zone failover, low-voltage recovery)?
- [ ] Is any table row or diagram under-specified (thin data, placeholder text, missing quantitative or sourced values)?
- [ ] Do all Mermaid blocks parse and all relative links resolve?
- [ ] Are all numeric thresholds either cited or marked *(illustrative)* / *(assumption)*?
- [ ] Are `## Reality Cross-Check` and `## References` present with neutral public sources?
- [ ] Are all forbidden proprietary tokens absent?
- [ ] Every identified gap is **announced** in the audit and **fixed directly** in the audited file before the wave closes.

## 8. Guardrails carried from prior sessions

- `research/` stays frozen; new evidence is cited, never edited for convenience.
- `.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` and all prompt/AI-agent-specific Markdown are local-only (untracked + ignored); no links to them in published docs.
- Zero forbidden proprietary organisation exact-token references anywhere.
- All unsourced numeric values marked *(illustrative)* or *(assumption)*; calibration backlog in [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md) stays visible.
- User merges PRs manually one by one; agent never merges, and resolves only user-reported conflicts.

---
*End of scope and protocol.*
