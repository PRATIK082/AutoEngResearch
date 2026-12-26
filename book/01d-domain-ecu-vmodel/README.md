# Domain- and ECU-Based V-Model Deep Research (SDV)

**Layer:** `01d` — living engineering handbook  
**Base branch:** `research/domain-ecu-vmodel-deep-research` (derived from `research/sdv-zonal-ecu-architecture`)  
**Protocol:** [SDV V-Model Deep Research Protocol](../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Input baseline:** `ECUS_data.txt` (58 user ECUs + two public inventories + SDV vECU/zonal note; kept out of git), expanded to 153 canonical entries in [ecu-master-catalogue.md](../01c-sdv-zonal-architecture/ecu-master-catalogue.md).  
**Toolchain:** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 extension (installed locally in `.opencode/` and `.specify/`, both local-only).

---

## 1. Purpose

Deep, web-verified, standard-aligned derivation of **use cases → requirements (all 8 types) → function/module design → working concept → software components (SWCs)** for each domain and each priority ECU in the SDV zonal architecture. Every step is cross-checked against real automotive production practice and public standards, then paired with V-Model development/test artifacts and peer verification.

## 2. Structure

| Folder | Contents |
|---|---|
| `web-evidence/` | 8 domain web-research and reality cross-check reports (sources, access dates, reality gaps, calibration ledger). |
| `domains/` | 8 domain V-Model derivation pages (D1–D8) covering all 153 canonical IDs with use cases, requirement types, flow/sequence/block diagrams and module design. |
| `ecus/` | 24 per-ECU deep dossiers (3 per domain), each with ≥3 SWCs, per-SWC architecture/flowchart/sequence/block diagrams, function and module design, working concept, requirement tables, DTC/UDS and V-Model traceability. |
| `specs/` | 3 Spec Kit + v-model flagship feature spec sets (`specification.md`, `plan.md`, `tasks.md`, `design.md`, `traceability-matrix.md`, `level-chain.md`) with `**Status**: Approved` and bidirectional traceability. |
| `audits/` | Independent peer cross-verification reports with direct gap fixes. |

## 3. Governing standards
- ISO 26262:2018 (Parts 2–9; ASIL decomposition Clause 5.4.9 / Figure 2, reproduced as Table 1 in vendor summaries; SEooC), ISO 21448:2022 (SOTIF; supersedes withdrawn ISO/PAS 21448:2019)
- Automotive SPICE 4.1 (SYS.1/SYS.2/SYS.3, SWE.1–SWE.4)
- AUTOSAR R26-11 (current release, 2026-12-01; Wave 1 evidence cites R24-11 / R23-11): CP, AP, SOME/IP + SD, S2S, DDS, DoIP, UDS, SOVD, gPTP, IEEE 1722 TSN, MACsec, Firewall
- ISO/SAE 21434:2021, UN R155 (consolidated 2025/5), UN R156 (+ 01 series), ISO 15118-20:2022 + Amd 1:2026, ISO 14229-1:2026 (UDS), UN R10, UN R48, UN R154/83/180
- Spec Kit + v-model v0.7.2: `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema, status gates, `Implements`-directive guard, traceability matrix

## 4. Guardrails
- `research/` remains a frozen evidence corpus; this layer adds to the living handbook only.
- `.opencode/`, `.specify/`, `Task.md`, and the agent playbook are local-only and never linked from published Markdown.
- Zero exact-token forbidden proprietary organisation or vendor names (`cockpit` substring allowed).
- All unsourced numeric values marked *(illustrative)* or *(assumption)*.
- Only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` Mermaid blocks with quoted ASCII labels.
