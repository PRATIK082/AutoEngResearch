# Domain- and ECU-Based SDV V-Model Deep Research Protocol

**Status:** Active (branch `research/domain-ecu-vmodel-deep-research`, based on `research/sdv-zonal-ecu-architecture`)  
**Date:** 2026-12-26  
**Toolchain:** GitHub Spec Kit 1.5.1 (`specify`) + `spec-kit-v-model` v0.7.2 extension (installed locally under `.specify/extensions/v-model/` and `.opencode/commands/`; both local-only)  
**Input:** `ECUS_data.txt` (58 user ECUs + two public high-end/luxury inventories + SDV vECU/zonal note; kept out of git)  
**Baseline:** 153 canonical entries in [ecu-master-catalogue.md](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md), placement gates G1–G5, 8 domain groups D1–D8.

---

## 1. Toolchain decision (explicit)

| Tool | Decision | Evidence |
|---|---|---|
| **GitHub Spec Kit** (`github/spec-kit`) | **Adopt.** Core `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` plus constitution and task templates. | `specify 1.5.1` installed; 26 command files in local `.opencode/commands/`. |
| **spec-kit-v-model** (`leocamello/spec-kit-v-model`) | **Adopt (v0.7.2, installed).** Regulated V-Model chain: `requirements` → `acceptance` → `system-design` → `system-test` → `hazard-analysis` → `architecture-design` → `integration-test` → `module-design` → `unit-test` → `trace`, with status gates and `Implements`-directive guard. Bridges flat web-app specs into ISO 26262 / ASPICE / IEC 62304 / DO-178C workflows. | `extension.yml` version 0.7.2 matches upstream latest release tag v0.7.2 (checked 2026-12-26); the installed `validate-artifact-status.ps1` gate checks `^**Status**: Approved`. Treat the local command/validator copies as the installed baseline — **do not reinstall over them**. |
| **GPT Researcher** (`assafelovic/gpt-researcher`) | **Not installed; native multi-agent orchestration used instead.** It adds a Python/Tavily service and document pipeline, whereas this task needs 20+ domain/ECU/SWC derivation agents integrated directly into the repo's V-Model artifact contract. The same planner/executor/verifier pattern is implemented with parallel `general` subagents + `websearch` + `ctx_index`/`ctx_search` MCP tools. | `gpt-researcher` README: planner/execution agents, multi-agent workflows, recursive deep research. |

Two layers work together: **Spec Kit** provides feature/plan/tasks scaffolding; **spec-kit-v-model** provides the paired development/test V-Model artifacts, ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gate and bidirectional traceability.

---

## 2. Primary-source reality anchors (accessed 2026-12-26)

- **ISO 26262:2018** (Parts 2–9): HARA, ASIL A–D, functional safety concept, technical safety concept, ASIL decomposition (ISO 26262-9:2018 Clause 5.4.9 / Figure 2, reproduced as Table 1 in vendor summaries), dependent failures, SEooC assumptions of use.
- **Automotive SPICE 4.1 (VDA QMC, released 2026-08-24):** SYS.1/SYS.2/SYS.3, SWE.1/SWE.2/SWE.3/SWE.4 bidirectional traceability and verification criteria.
- **AUTOSAR R26-11** (current release, published 2026-12-01; supersedes R25-11 / R24-11; Wave 1 evidence and domain `## References` cite the R24-11 / R23-11 document URLs): CP hard real-time, AP SOA (`SOME/IP`, `SOME/IP-SD`, `S2S`, `DDS`, `DoIP`, `UDS`, `SOVD`, `gPTP`, `ISO 23150`), MACsec, Firewall, `IEEE 1722` TSN tunneling, signal-to-service Translation SWC.
- **ISO/SAE 21434:2021 + UN R155 (consolidated 2025/5, Supplement 3 in force 2025-01-10) + UN R156 (+ 01 series, in force 2026-06-04):** CSMS/SUMS, TARA, RXSWIN, authenticated OTA, rollback/safe state, forensic logging.
- **ISO 15118-20:2022 + Amd 1:2026** and **ISO 14229-1:2026** (UDS, supersedes ISO 14229-1:2020): TLS + mutual PKI (X.509) authentication for bidirectional charging; **UN R10** EMC; **UN R48** lighting; **UN R154/83/180** emissions/durability.
- **ISO 21448:2022 (SOTIF):** ODD, hazard analysis for intended functionality without fault; ISO/PAS 21448:2019 is withdrawn (do not cite as the current SOTIF standard).

Every agent must perform its own `websearch` queries (minimum 3 per agent) and index/read primary sources with `ctx_index`/`ctx_search` when documents are long. Cite URLs and access date `2026-12-26` in `## References`.

---

## 3. Deliverable contract (branch `research/domain-ecu-vmodel-deep-research`)

| Folder | Count | Purpose |
|---|---:|---|
| `book/01d-domain-ecu-vmodel/web-evidence/` | 8 | One web-researched reality cross-check per domain D1–D8: real production architectures, standards, quantitative envelopes, contradictions with the 153-ID catalogue, open calibration ledger. |
| `book/01d-domain-ecu-vmodel/domains/` | 8 | Per-domain V-Model derivation: use cases, all 8 requirement types, flow/sequence/block diagrams, function & module design, working concept, canonical ID coverage. |
| `book/01d-domain-ecu-vmodel/ecus/` | 24 | Per-ECU deep dossiers (3 per domain, 24 total): ≥3 SWCs each, per-SWC architecture/flowchart/sequence/block diagram, function & module design, working concept, all requirement types, DTC/UDS, conditions, ASIL/FTTI, V-Model trace. |
| `book/01d-domain-ecu-vmodel/specs/` | 3 | Full Spec Kit + v-model flagship feature spec sets (`specification.md`, `plan.md`, `tasks.md`, `design.md`, `traceability-matrix.md`, `level-chain.md` with `**Status**: Approved`), anchored to canonical ECUs such as `ECU-PT-BMS`, `ECU-SY-OTA` and `ECU-AD-DC`: `101-hv-battery-thermal-safety`, `102-sdv-ota-rollback-campaign`, `103-adas-fail-operational-mrm`. |
| `book/01d-domain-ecu-vmodel/audits/` | 4+ | Independent peer cross-verification reports; verifiers fix material gaps directly in audited files. |

### Requirement types (mandatory in every domain/ECU dossier)
1. Functional · 2. Performance / timing · 3. Safety (ISO 26262 ASIL / FTTI / safe state) · 4. Security (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS) · 5. Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID) · 6. Configuration / variant (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001) · 7. Interface (signals, services, units, byte order, E2E) · 8. Environmental / EMC / thermal / power (UN R10, LV 124, ISO 16750).

### Diagram standard
Only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`. **Quoted ASCII labels only** (no `<br/>`, no Unicode arrows inside labels except safe ASCII `->`), consistent with `docs/ADR-005-mermaid-and-sysml-v2-diagram-standard.md` and `scripts/validate-mermaid.mjs`.

### Guardrails
- `research/` is a frozen 289-record evidence corpus; never rewrite it.
- `.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` are local-only: never link to them in published Markdown; use plain-code references.
- Zero exact-token forbidden proprietary organisation or vendor names anywhere (`cockpit` substring is allowed).
- All numeric values (ASIL, FTTI, latency, current, power, bus load, memory, thresholds) must be sourced with a URL or explicitly marked *(illustrative)* / *(assumption)*.
- Agents own only their assigned files; no commits, pushes, merges, or edits to shared indices.
