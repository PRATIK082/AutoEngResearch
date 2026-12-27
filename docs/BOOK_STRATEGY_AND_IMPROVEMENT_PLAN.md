# Two-Book Strategy, Evidence Bridging, and Improvement Plan

**Status:** Recommendation (Accepted direction for the current local branch)  
**Date:** 2026-12-26  
**Applies to:** Handbook work on `research/domain-ecu-taxonomy` and the sequential `pr/01-...`–`pr/06-...` PR branches (merged manually one by one)  
**Related decisions:** [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), [ADR-001](../adr/ADR-001-domain-based-repository-taxonomy.md), [ADR-004](../adr/ADR-004-adopt-spec-kit-and-v-model-extension.md)

---

## 1. Short answer

**Keep two independent books, and connect them with an explicit, validated evidence bridge.** Do not merge the old research into the living handbook, do not rewrite `research/`, and do not create a third book outside the existing top-level structure.

- `research/book/` + `research/` = **frozen evidence corpus** (old method: collected problems, root causes, how-to-fix descriptions, gap/bottleneck matrices, 289 problem records across W1–W7 and G5–G11).
- top-level `book/` (+ `ecus/`, `specs/`, `diagrams/`, `ui/`) = **living engineering handbook** (new method: vehicle variants, vehicle-to-code requirement decomposition, use cases, ECU/SWC design, state machines, network topology, Mermaid/SysML v2 diagrams, validator-checked V-Model specs, visual explorer).

They serve different purposes and must remain independent so that evidence stays immutable while engineering designs can evolve. The missing piece today is a **formal bridge** that turns research records into citable evidence for engineering decisions (and back), instead of relying on ad-hoc prose mentions.

---

## 2. What already exists (baseline)

| Area | Location | Current state |
|---|---|---|
| Frozen research evidence | [research/README.md](../research/README.md), [research/KNOWLEDGE_INDEX.md](../research/KNOWLEDGE_INDEX.md), [research/book/INDEX.md](../research/book/INDEX.md) | 45 chapters, 289 problem records, [ISSUE_TRACKER.md](../research/ISSUE_TRACKER.md), [CROSS_QUESTIONS.md](../research/CROSS_QUESTIONS.md), 13 matrices under `research/artefacts/`, [QUALITY_REVIEW.md](../research/QUALITY_REVIEW.md) |
| Living engineering handbook | [book/00-front-matter/README.md](../book/00-front-matter/README.md) | Domain-first chapters, 9 body function pages, 3 deep dives, platform/middleware/standards, 6 problem patterns, 6 ADRs |
| Vehicle & variant layer | [book/01b-vehicle-variants/README.md](../book/01b-vehicle-variants/README.md) | 3 vehicle variants (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`), variant matrix, use-case and ECU allocation, variant requirements/level chain |
| Network layer | [book/03b-networks/README.md](../book/03b-networks/README.md) | `NET-TOPO-001..016`, per-variant topologies, gateway routing/S2S, signal/service catalogue, timing/load budgets, security zones, diagnostics over network, network level chain |
| ECU / SWC layer | [ecus/README.md](../ecus/README.md) | 12 ECU packages, 43 SWCs, architecture, working concept, requirements trace, level chains, use cases, interfaces, state machines |
| V-Model feature specs | [specs/README.md](../specs/README.md) | 3 validator-checked specs (`001-walk-away-locking`, `002-auto-light-control`, `003-anti-pinch-window`), 100% coverage |
| Requirement decomposition | [REQUIREMENT_DECOMPOSITION_STANDARD.md](./REQUIREMENT_DECOMPOSITION_STANDARD.md), [level-chain-index.md](../book/06-design/level-chain-index.md), [level-chain-traceability.md](../book/04-requirements/level-chain-traceability.md) | DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4, 9 requirement groups, 4 chains, 7 views; 37 level chains, 1,421 requirement rows, 1,498 chain rows |
| Visual explorer | [ui/README.md](../ui/README.md) | Static GitHub Pages-ready Mermaid explorer with variant/domain/ECU/use-case/network filters and traceability panel |
| Quality gates | [check_repo.mjs](../scripts/check_repo.mjs), [validate-mermaid.mjs](../scripts/validate-mermaid.mjs), [validate-level-chains.mjs](../scripts/validate-level-chains.mjs), [validate-ui.mjs](../ui/tests/validate-ui.mjs), [docs-quality.yml](../.github/workflows/docs-quality.yml) | 310 MD files, 6,449 relative links, 615 Mermaid blocks, 0 errors; reality-check evidence in [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md) |

---

## 3. Two independent books: considerations and decision

| Consideration | Why it matters | Decision |
|---|---|---|
| **Single source of truth** | Two competing "current design" books create contradictory requirements and diagrams. | `book/` is the only engineering handbook. `research/` is evidence, never a second design authority. |
| **Immutability of evidence** | Research records were reviewed (289 records, quality review PASS); rewriting them would invalidate historical citations. | `research/` stays frozen. Only legal/rights or factual-source corrections are allowed, with a changelog note. |
| **Different lifecycle and cadence** | Research is a closed evidence baseline; engineering designs change per variant, release, and HARA. | Separate owners, separate review gates, separate version tags; link via stable IDs. |
| **ID namespaces** | Cross-book links must not collide or be renumbered. | Research IDs (`W6-017`, `G5-032`, `B1E50`, `PP-BODY-001`) remain immutable; living IDs (`REQ-VAR-*`, `CH-*`, `NET-TOPO-*`, `UC-*`) stay in their own blocks. |
| **Traceability direction** | Engineering decisions need to cite *why* (evidence); research problems need to show *where solved*. | Bidirectional bridge: layered forward links (evidence -> design) and reverse links (design -> evidence). |
| **Maintenance cost** | Duplicating problem descriptions in two books doubles upkeep. | `book/` references research IDs and summaries; detailed problem/root-cause evidence lives only in `research/`. |
| **Tooling and CI** | Local prompt/agent tooling is not for publication; public docs must not have dead links. | `.opencode/`, `.specify/`, `Task.md`, and the agent playbook are local-only; public links to them are rendered as plain-code references, and CI gates optional V-Model validators. |
| **Neutrality** | No proprietary organisation or vendor names in the repository. | Forbidden exact-token check in CI; neutral AUTOSAR / ISO / UNECE / public-source citations only. |
| **Visual access** | Readers need to see the whole system, not only raw Markdown. | `ui/` is a read-only static explorer; diagrams remain GitHub-renderable Mermaid/SysML v2 in Markdown. |

**Recommended option:** two independent books + one bidirectional evidence bridge. This retains the research investment, avoids duplicating or rewriting it, and lets the engineering handbook grow with variants, networks, ECUs, and code-level detail.

---

## 4. The missing bridge: concrete design

Create (in a later PR) a single bridge hub plus a generated index:

1. `book/00-front-matter/research-evidence-bridge.md` — human-readable guide explaining the two-book contract, ID namespaces, citation rules, and five mapping tables:
   - **Domain / function -> research records:** e.g. `book/02-domains/body/03-functions/exterior-lighting.md` and `REQ-BODY-EXT-011` -> `W6-*` / `G6-*` bootloader/lighting entries in [KNOWLEDGE_INDEX.md](../research/KNOWLEDGE_INDEX.md).
   - **Problem patterns -> research problem catalogue:** `PP-BODY-001..006` ([problem patterns](../book/07-problem-patterns/README.md)) -> `W2-*` / `W3-*` / `G5-*` records and [ISSUE_TRACKER.md](../research/ISSUE_TRACKER.md).
   - **ECU / SWC -> research artefacts:** `ecus/*` -> `research/artefacts/problem_to_root_cause_matrix.md`, `solution_vs_gap_matrix.md`, `bottleneck_catalogue.md`, `lifecycle_map.md`, `toolchain_map.md`, `glossary.md`.
   - **V-Model specs -> research questions/issues:** `specs/001..003` -> [CROSS_QUESTIONS.md](../research/CROSS_QUESTIONS.md) and research issue rows.
   - **Research book chapters -> living chapters:** [research/book/INDEX.md](../research/book/INDEX.md) parts/chapters -> `book/` sections, showing which evidence informed which design.
2. `scripts/build-evidence-bridge.mjs` — zero-dependency script that scans IDs on both sides, emits the mapping tables into `book/00-front-matter/research-evidence-bridge.md` (managed region), and fails when a cited research ID does not exist in `KNOWLEDGE_INDEX.md`.
3. Citation rule for all new engineering pages: every requirement group, problem pattern, and level-chain `## Reality Cross-Check` should cite at least one research record ID when a matching problem exists, plus external public sources with access dates.

This gives a verifiable chain: **research problem record -> stakeholder/domain need -> SYS.1/SYS.2 -> ECU/SWC -> SWE.1–SWE.4 -> verification -> research issue status**.

---

## 5. What still needs to be done (prioritised backlog)

### P0 — Housekeeping and trust (this change)
- [x] Remove `engineering/` (obsolete Rust/ARXML tooling folder).
- [x] Keep `.opencode/`, `.specify/`, `Task.md`, and `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` local-only (untracked + ignored); no prompt or AI-agent-specific Markdown is pushed.
- [x] Replace links to local-only files in public Markdown with plain-code references so GitHub has no dead links.
- [x] Gate V-Model PowerShell steps in `.github/workflows/docs-quality.yml` on local tooling presence; add level-chain and UI checks to CI.
- [x] Add forbidden exact-token check (`scripts/check-forbidden-tokens.mjs`) to CI so proprietary organisation names can never be reintroduced.
- [x] Publish the PR-based remote branches (`pr/01-...`–`pr/06-...`) with full PR descriptions; user merges them one by one manually.

### P1 — Bridge and calibration (highest engineering value)
- [x] Add `book/00-front-matter/research-evidence-bridge.md` and `scripts/build-evidence-bridge.mjs` (Section 4); CI runs `build-evidence-bridge.mjs --check`.
- [x] Close documented cross-document calibration backlog via [calibration-reconciliation.md](../book/01d-domain-ecu-vmodel/audits/calibration-reconciliation.md) (`CR-001..CR-020`, 6 resolved, 2 variant-specific, 12 OEM-owned; `CR-RULE-1` keeps unresolved values explicitly *(illustrative)*/*(assumption)*) and [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md) §8.
- [x] Verify all 45 level chains still carry the required 9 groups, 4 chains, 7 views after calibration edits (`scripts/validate-level-chains.mjs` PASS); regenerate `ui/data/catalogue.json`.

### P2 — Depth, completeness, and verification
- [x] Add authored V-Model feature specs (101–107 flagship sets covering HV battery thermal safety, OTA rollback, ADAS MRM, HV charging/V2G/MCS, zonal power failover, SOVD/cyber/OTA/R156, ADAS ODD/DSSAD/SOTIF) plus 172 ECU/vECU/ZCU/HPC V-cycle dossiers with named SWCs.
- [ ] Extend small-ECU packages with per-use-case acceptance tests and fault-injection scenarios mapped to `PP-BODY-*` and research problem IDs.
- [ ] Validate SysML v2 textual models under `diagrams/sysml/` with a SysML v2 tool once available; document tool version and results.
- [x] Automate forbidden-token scan in CI (`scripts/check-forbidden-tokens.mjs`).
- [ ] Automate `ui/data/catalogue.json` regeneration in CI; add a GitHub Pages deployment workflow for `ui/` (read-only static site).
- [ ] Add a documented release/tag strategy (`research-evidence-v1.x` frozen vs `handbook-v1.x` living) and a domain-chapter Definition-of-Done automation check.

### P3 — Longer-term improvements
- [x] Search/filter index in `ui/` across requirement IDs, scenarios, DTCs, ECU/SWC IDs and research record IDs, with a 01d V-Model layer switcher.
- [ ] Add variant comparison view to `ui/`.
- [ ] Automated consistency checks for ASIL decomposition, FFI evidence, E2E protection, and security zones across variants and networks.
- [ ] Periodic evidence review cadence: new public standards/regulations -> update `docs/reality-check/SOURCES.md` -> bridge impact analysis -> engineering change PR.

---

## 6. Recommended 5–8 PR plan (sequential; user merges one by one)

The local branch is the single source for these PRs. Each PR should be created from the previous merged state (rebase or branch off updated `main` as directed), validated independently, and merged manually by the user. **No automatic merge by the agent.**

| PR | Title / scope | Main paths | Gate before merge |
|---|---|---|---|
| **PR-1** | Housekeeping, governance, and quality gates | `engineering/` deletion, `.gitignore`, `.github/workflows/docs-quality.yml`, public link cleanup, local-only tooling removal, [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md), root README/CHANGELOG/ROADMAP/CONTRIBUTING | `check_repo`, `validate-mermaid`, `validate-level-chains`, `validate-ui`, forbidden-token scan PASS |
| **PR-2** | Requirement decomposition standard, template, validator, and level-chain index | `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `templates/level-chain-template.md`, `scripts/validate-level-chains.mjs`, `book/04-requirements/level-chain-traceability.md`, `book/06-design/level-chain-index.md`, `docs/reality-check/LEVEL_CHAIN_STANDARD_NOTES.md` | 37 level chains, 0 validator errors |
| **PR-3** | Vehicle variant layer | `book/01b-vehicle-variants/**`, `diagrams/variant-to-network-overview.md` | Link/Mermaid/level-chain PASS |
| **PR-4** | Network topology and communication layer | `book/03b-networks/**` | Link/Mermaid/level-chain PASS |
| **PR-5** | Four small ECU packages + ECU catalogue update | `ecus/headlamp-driver/**`, `ecus/hvac-panel/**`, `ecus/rain-light-sensor/**`, `ecus/latch-window-driver/**`, `ecus/README.md` | 12 ECUs / 43 SWCs, level-chain PASS |
| **PR-6** | Visual UI explorer | `ui/**`, `diagrams/ui-architecture.md` | `node ui/tests/validate-ui.mjs` PASS; catalogue regenerated |
| **PR-7** *(optional)* | Research-to-engineering evidence bridge and calibration closure | `book/00-front-matter/research-evidence-bridge.md`, `scripts/build-evidence-bridge.mjs`, calibration updates, this plan | Bridge generation PASS; full validation suite PASS |

That is 6 core PRs + 1 optional calibration/bridge PR (within the requested 5–8). If the user wants fewer PRs, combine PR-2+PR-3 and PR-5+PR-6. If any merge conflicts arise (for example README/CHANGELOG touchpoints), the user reports the conflict and the agent resolves it before the next PR proceeds.

---

## 7. Suggested sequencing and time budget

| Phase | Activity | Effort (agent-days) | Exit criterion |
|---|---|---|---|
| **0. Housekeeping** | PR-1: remove `engineering/`, local-only tooling, CI gates, link cleanup | 0.5 | Clean PR, 0 broken links, 0 forbidden names |
| **1. Foundation & bridge** | PR-2 + PR-7: standard, validator, evidence bridge, calibration backlog | 1–2 | Every living domain/ECU/spec cites research IDs where applicable; calibration items resolved or explicitly owned |
| **2. Structural depth** | PR-3, PR-4, PR-5: variants, networks, small ECUs | 1–2 | All 37 level chains and 12 ECU packages reviewed and consistent |
| **3. Visual & CI** | PR-6, CI automation, GitHub Pages, release tags | 1 | `ui/` renders all layers from a regenerated catalogue; CI green without local-only tooling |
| **4. Ongoing** | New use cases, standards monitoring, evidence reviews | Recurring | Each new feature spec has paired V-Model artifacts + bridge citations |

**Recommended order:** PR-1 -> PR-2 -> PR-3 -> PR-4 -> PR-5 -> PR-6 -> PR-7. PR-1 and PR-2 are prerequisites because they establish clean CI gates and the validation contract used by every later PR.

---

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Local-only tooling removed from git breaks contributor setup | Document local setup in [CONTRIBUTING.md](../CONTRIBUTING.md); CI skips V-Model validators gracefully when `.specify/` is absent; `scripts/verify-all.ps1` remains for local runs. |
| Public Markdown links to local-only files break on GitHub | All such links converted to plain-code references in this change; `check_repo.mjs` verifies remaining links. |
| Two books drift apart | Evidence bridge with deterministic script + CI check on cited research IDs; frozen research baseline never edited for convenience. |
| Illustrative numbers mistaken for certified values | Every numeric threshold marked *(illustrative)* or *(assumption)*; calibration backlog tracked in [REALITY_CHECK_REPORT.md](./reality-check/REALITY_CHECK_REPORT.md) and P1 above. |
| Merge conflicts across sequential PRs | Create PRs in the documented order, rebase onto updated `main` before opening the next PR, and report any conflict for agent-assisted resolution. |
| Forbidden proprietary names reintroduced | Add exact-token scan to CI; keep all citations to neutral standards, AUTOSAR, public regulations, and open-source documentation. |

---

## 9. Final constraints

- `research/` and `research/book/` remain a frozen evidence corpus; the living handbook is top-level `book/` with `ecus/`, `specs/`, `diagrams/`, and `ui/`.
- `.opencode/`, `.specify/`, `Task.md`, and `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` stay **local-only** and are never pushed.
- `engineering/` is removed from the repository.
- Sequential PR branches are pushed to remote for manual one-by-one merging by the user (the agent never merges): PR #14–#19 (`pr/01-housekeeping-governance` .. `pr/06-visual-ui-explorer` → `main`), PR #20 (`research/sdv-zonal-ecu-architecture` → `research/domain-ecu-taxonomy`), PR #21 (`research/domain-ecu-vmodel-deep-research` → `research/sdv-zonal-ecu-architecture`), and the next stacked PR from `research/complete-ecu-vcycle-and-architecture`.
- Zero proprietary organisation/vendor names anywhere in the repository.

---
*End of plan. See also: [CONTRIBUTING.md](../CONTRIBUTING.md), [ROADMAP.md](../ROADMAP.md), [CHANGELOG.md](../CHANGELOG.md), [ADR-006](../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).*
