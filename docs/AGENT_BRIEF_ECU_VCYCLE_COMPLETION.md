# Agent Brief — Complete Per-ECU V-Cycle Dossiers (153 Canonical Entries)

**Branch:** `research/complete-ecu-vcycle-and-architecture` (created from `research/domain-ecu-vmodel-deep-research` @ `580898f`)  
**Coverage contract:** [COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md)  
**Canonical catalogue:** [ecu-master-catalogue.md](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries, D1..D8)  
**Prior quality exemplars:** `book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md`, `ecu-ad-rc.md`, `ecu-en-obc.md`, `ecu-ch-esc.md`, `zcu-fl.md`, `hpc-central.md`  
**Legacy handbook pattern:** `ecus/<package>/{README,architecture,working-concept,requirements-trace,level-chain}.md` + `swcs/` + `specs/001..003/` full V-cycle.

---

## 1. Objective

Complete the **same per-ECU, multi-SWC, full V-cycle engineering treatment** already established for 12 legacy `ecus/` packages, 3 flagship `specs/` V-cycles, and 24 upgraded `book/01d-domain-ecu-vmodel/ecus/` dossiers — extended to **all 153 canonical entries** in the master catalogue, plus any additional ECUs discovered by the gap-discovery agents.

The `book/01d-domain-ecu-vmodel/ecus/` dossier format is the **authoritative upgraded superset** of the older `ecus/` package pattern: it keeps every section of the legacy pattern (architecture, working concept, requirements trace, level chain, use cases, interfaces, state machines, per-SWC design) and adds Spec Kit + v-model v0.7.2 Approved/Implements gates, all 8 requirement types, DTC/UDS, reality cross-check, and web-verified primary-source references. Do not create duplicate competing packages under `ecus/`; link to the authoritative dossier from `ecus/README.md` (main agent handles the catalogue index).

---

## 2. Exact file ownership

- Each agent owns **only** the dossier files assigned in its task prompt (`book/01d-domain-ecu-vmodel/ecus/<canonical-id-lowercase>.md`). One file per canonical ID; no shared files; no edits to other agents' files.
- **Never** commit, push, merge, or create PRs. Main agent handles integration and validation.

---

## 3. Mandatory per-ECU dossier contract (minimum bar)

Each dossier (`>=200 lines` per ECU; for 4–5 ECU batches `>=180 lines`/ECU, `>=850 lines`/agent) must contain:

1. **Header & provenance:** title with canonical ID and canonical name from `ecu-master-catalogue.md`; host, SoC class, stack, safety, placement, input provenance (`USER-##`, `WEB-A##`, `WEB-B##`, `DERIVED`), parent links to `../domains/<domain>.md`, `../web-evidence/<domain>.md`, `../../01c-sdv-zonal-architecture/ecu-master-catalogue.md`, `../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`.
2. **Working concept & architecture:** >=2 Mermaid `flowchart` diagrams (functional/block architecture + power/signal path or redundancy topology), boundary context, interfaces (CAN FD / LIN / 100/1000BASE-T1 / TSN / SOME/IP / DDS / DoIP / A2B / GMSL / PSI5 / ISO 15118 as applicable), and a `stateDiagram-v2` for operating modes.
3. **Multiple software components (>=3 named SWCs per ECU):** each SWC has an explicit ID (e.g. `SWC-<DOM>-<CODE>-<ROLE>`), responsibility, AUTOSAR CP/AP partitioning, interface/signal/service contract, and **architecture + decision (with explicit fail-safe branch) + sequence diagrams** (Mermaid `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; >=5 Mermaid diagrams per ECU, >=10 per agent batch where feasible).
4. **Use cases & all 8 mandatory requirement types:** >=4 use cases; requirement rows covering **functional, performance/timing, safety, security, diagnostics (DTC/UDS), configuration/variant, interface, environmental/EMC/power** (with `**Status**: Approved` and `**Implements**:` directives where used).
5. **Full V-Model level chain:** `DOM`, `SYS.1`, `HAZ` (where safety-relevant), `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP` test artefacts, `**Status**: Approved` gates, and `**Implements**:` directives; plus a MISRA/CERT-oriented C snippet for at least one SWC per agent batch.
6. **Safety, security, diagnostics & calibration:** ASIL / FTTI / DFA / SEooC-FFI caveats explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA; concrete DTC/UDS service IDs (distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026); failure modes, fail-silent / limp-home / minimum-risk behaviour; ISO 21448:2022 where SOTIF applies; UN R156 01 series where OTA/RXSWIN applies.
7. **Reality cross-check & references:** `## Reality Cross-Check` gap/calibration ledger and `## References` with primary public standards/regulations (ISO, IEC, IEEE, AUTOSAR, UNECE, EUR-Lex, ETSI, SAE, GB) and `accessed 2026-12-26`. Each agent performs **>=2 `websearch` calls** for its assigned domain and cites real URLs actually retrieved.

---

## 4. Diagram and guardrail rules (non-negotiable)

- Mermaid **only** `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; all node/participant/state labels in **quoted ASCII** (no `<br/>`, no `[*]` inside quotes, no non-ASCII punctuation in labels, no `class` inside `stateDiagram-v2`, no `opt` misuse inside `sequenceDiagram`).
- **Zero exact-token forbidden proprietary organisation/vendor names** anywhere in the repository. Canonical IDs such as `HPC-COCKPIT` and the lowercase substring `cockpit` are allowed.
- **No links to local-only paths:** `.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, `engineering/`. Refer to them only as plain code if needed.
- `research/` is a frozen 289-record evidence corpus — never edit it.
- All relative links must resolve to existing committed files at the time the agent finishes (use `node scripts/check_repo.mjs` to check your own files).
- All numeric thresholds must be sourced or marked *(illustrative)* / *(assumption)*.
- Current standards baseline (2026-12-26): ISO 21448:2022 (SOTIF), ISO 26262-9:2018 Clause 5.4.9/Table 1, UN R155 [2025/5], UN R156 01 series (in force 2026-06-04), ISO 14229-1:2026 (`0x27` + `0x29`), AUTOSAR R26-11 (published 2026-12-01), ISO 15118-20:2022 + Amd 1:2026, UN R13-H 02 series (ESC = Annex 9 Part A), ASPICE 4.1.

---

## 5. Relative link depth from `book/01d-domain-ecu-vmodel/ecus/`

- To `book/01d-domain-ecu-vmodel/` (e.g. `../domains/01-powertrain-propulsion.md`, `../web-evidence/01-powertrain-propulsion.md`): `../`
- To `book/01c-sdv-zonal-architecture/`: `../../01c-sdv-zonal-architecture/`
- To `docs/`: `../../../docs/`
- To top-level `ecus/` or `specs/`: `../../../ecus/`, `../../../specs/`
- To sibling dossier: `./<slug>.md`
