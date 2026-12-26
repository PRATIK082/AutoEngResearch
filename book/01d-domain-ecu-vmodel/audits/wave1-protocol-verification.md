# Wave 1 Protocol, Hub and Cross-Domain Verification

**Status:** PASS WITH NOTES  
**Date / evidence cutoff:** 2026-12-26  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Auditor role:** Independent protocol/process cross-verifier (no self-certification of authored files)  
**Editable scope used:** `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `book/01d-domain-ecu-vmodel/README.md`, this report only.

---

## 1. Scope & method

**Audited inputs.** The Wave 1 deliverables are the 8 completed domain V-Model specifications in `book/01d-domain-ecu-vmodel/domains/` and the 8 completed reality cross-checks in `book/01d-domain-ecu-vmodel/web-evidence/`, plus the layer hub `book/01d-domain-ecu-vmodel/README.md` and `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`. Read-only conformance references: `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/check_repo.mjs`, `scripts/validate-mermaid.mjs`, `scripts/validate-level-chains.mjs`, `ui/tests/validate-ui.mjs`, and local-only toolchain files under `.opencode/commands/` (26 command files) and `.specify/extensions/v-model/` (`extension.yml`, `AGENTS.md`, `catalog-entry.json`, `scripts/powershell/validate-artifact-status.ps1`). Companion indices under `domains/`, `web-evidence/`, `ecus/`, `specs/` and `audits/` were read to verify the layer contract; none were edited. No published Markdown links to local-only paths.

**Method (skeptical gap hunt, then direct fix of in-scope defects).**
1. Verified the installed Spec Kit 1.5.1 and `spec-kit-v-model` v0.7.2 contract directly against local command files, `extension.yml`, `catalog-entry.json` and the status-gate validator; cross-checked upstream release currency via `websearch`.
2. Checked every normative standard and regulation named in the protocol and hub against primary/authoritative 2026-12-26 sources (ISO, UNECE/EUR-Lex, VDA QMC, AUTOSAR, GitHub releases).
3. Checked every relative Markdown link in the hub and protocol, and verified that the hub does not create placeholder links to files still being written by other agents.
4. Ran a programmatic structural ledger over all 16 Wave 1 files: use-case ID prefixes, canonical ECU coverage, 8 requirement categories, `**Status**: Approved` gates, `Implements` directives, V-Model level spine `DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`–`SWE.4` with paired `ATP`/`STP`/`ITP`/`UTP`, ASPICE 4.1 / ISO 26262 mapping, Mermaid block types and ASCII labels, numeric marking, standard-edition drift, forbidden exact-token vendor/organisation names, and local-only links.
5. Fixed every material gap inside the two editable files, then re-ran all required validation scripts and an exact-token forbidden-name scan.

---

## 2. Protocol/toolchain conformance ledger

| Contract item | Required by protocol / toolchain | Wave 1 evidence | Result |
|---|---|---|---|
| Spec Kit 1.5.1 (`specify`) | Core `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` scaffolding | 26 command files present in local `.opencode/commands/`; upstream `github/spec-kit` latest release v1.5.1 (2026-12-15) | PASS |
| `spec-kit-v-model` v0.7.2 | 17 commands, `extension.yml` version 0.7.2, 10-step V-Model chain with status gates and `Implements` guard | `extension.yml:6` = `0.7.2`, `catalog-entry.json:11` = `0.7.2`, upstream latest tag v0.7.2 (2026-05-21); `validate-artifact-status.ps1:6-8,69-75` enforces first `^**Status**: Approved` line | PASS |
| ID schema `REQ/ATP/SYS/STP/HAZ/ARCH/ITP/MOD/UTP` | Canonical prefixes in `extension.yml:133-148`; plain-code references only for local-only toolchain | All 8 domain files define these prefixes in their toolchain header and use `ATP`/`STP`/`ITP`/`UTP` paired test IDs; 0 local-only Markdown links in Wave 1 files and in the protocol/hub | PASS WITH NOTES (prefix deviations in D2/D3/D5 listed in §5) |
| `**Status**: Approved` gates | Every canonical V-Model artifact approved before bridge/promotion | Gate strings present in all 8 domain files (D1:21, D2:15, D3:6, D4:6, D5:18, D6:5, D7:3, D8:34 occurrences of `**Status**: Approved`); D2:4, D5:3, D6:6 label domain headers as Active/Working derivation with Approved as target gate | PASS WITH NOTES |
| `Implements` directives + bidirectional trace | Lower-level artifact cites approved parent; test-to-requirement back-trace (`Verifies`) | Explicit `Implements:` directive tables in D3 §5 (`domains/03...:162,164-172`), D5 §4.4 (`domains/05...:156-167`), D8 §4.3 (`domains/08...:162-165`); pairing/trace rules in D2:168, D4:153-158, D6:122,139-141, D7:129,550; D1:8 and D1:169 describe the guard and parent/child trace without `Implements:` row directives | PASS WITH NOTES |
| `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`–`SWE.4` + paired `ATP`/`STP`/`ITP`/`UTP` | Full ASPICE 4.1 / ISO 26262 level spine | All 8 domain files contain all 8 level labels and all 4 paired verification prefixes | PASS |
| ASPICE 4.1 process mapping | SYS.1/SYS.2/SYS.3, SWE.1–SWE.4 | Literal `ASPICE 4.1` mapping table in D2:157-166 and D3:160-172; level-code chain via `REQUIREMENT_DECOMPOSITION_STANDARD.md` in D1, D4, D5, D6, D7, D8; `SYS.3` literal only in D2 and D3 | PASS WITH NOTES |
| 8 requirement categories | Functional, performance/timing, safety, security, diagnostics, configuration/variant, interface, environmental/EMC/thermal/power | All 8 domain files have exactly 8 labelled requirement subsections and populated tables (311 data rows total: 52/41/50/34/38/32/32/32) | PASS |
| Diagram standard | Only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, quoted ASCII labels | Wave 1: 60 Mermaid blocks (domains 47, web-evidence 13); type census = `flowchart`, `sequenceDiagram`, `stateDiagram-v2` only; 0 non-ASCII characters and 0 `<br/>` inside blocks; all parse under `validate-mermaid.mjs` | PASS |
| Layer counts and guardrails | 8 web-evidence / 8 domains / 24 ECU (3 per domain) / 2–3 or 3 specs / 4+ audits; frozen `research/`; no local-only links; zero forbidden exact tokens; numeric values sourced or marked *(illustrative)*/*(assumption)* | All counts match the protocol/hub/indices; 0 forbidden exact-token hits across 65 published 01d + protocol files; 0 local-only links; 0 edits to `research/`; 0 edits to other agents' files | PASS WITH NOTES (numeric-marking gaps and stale citations in other-agent files in §5) |

**Standards and URL currency check (accessed 2026-12-26).** No stale URL or standard edition remains in the protocol or hub after the fixes in §4:

| Anchor | 2026-12-26 status | Protocol / hub before fix | After fix |
|---|---|---|---|
| `ISO 21448:2022 (SOTIF)` | Published 2022-06; ISO/PAS 21448:2019 withdrawn | Protocol correct; hub cited `ISO/PAS 21448` | Both cite `ISO 21448:2022`, noting withdrawn PAS |
| `UN R155` | Consolidated `[2025/5]`, Supplement 3 in force 2025-01-10 | Correct | Retained with in-force date |
| `UN R156` | 01 series in force 2026-06-04 (RXSWIN precondition) | Correct | Retained with in-force date |
| `ISO 26262-9:2018` ASIL decomposition | Clause 5.4.9 / Figure 2 (vendor summaries reproduce as Table 1) | "Table 1" unqualified | Clause 5.4.9 / Figure 2 with vendor-Table-1 note |
| `ISO/SAE 21434:2021` | Current published edition (Ed. 2 AWI under development) | Correct | Retained |
| `AUTOSAR R24-11 / R23-11` | **Stale:** R26-11 published 2026-12-01, supersedes R25-11 and R24-11 | Both cited R24-11/R23-11 as the anchor | Both cite R26-11 as current and note that Wave 1 evidence/reference URLs are pinned to R24-11/R23-11 |
| `ISO 15118-20` | ISO 15118-20:2022 + Amd 1:2026 (2026-07) | Generic citation | Both cite `:2022 + Amd 1:2026` |
| `ISO 14229-1` (UDS) | ISO 14229-1:2026 (4th ed., 2026-06-05) replaces :2020 | Absent from protocol/hub governing list | Added to both |
| `Automotive SPICE 4.1` | Current (VDA QMC 2026-08-24) | Correct | Retained with release date |

---

## 3. Cross-doc consistency across D1–D8 completed domain files

| Domain file | UC prefix / count | Canonical IDs | Requirement groups / rows | `**Status**: Approved` | Level spine + paired tests | Mermaid | Local-only links / forbidden exact-tokens |
|---|---|---|---:|---:|---|---:|---|
| `domains/01-powertrain-propulsion.md` | `UC-PT` / 13 | 20 `ECU-PT-*` | 8 / 52 | 21 | DOM–SWE.4 + ATP/STP/ITP/UTP | 7 | 0 / 0 |
| `domains/02-chassis-braking-dynamics.md` | `UC-CH` / 12 | 22 `ECU-CH-*` | 8 / 41 | 15 | DOM–SWE.4 + ATP/STP/ITP/UTP | 7 | 0 / 0 |
| `domains/03-adas-autonomous-driving.md` | `UC-AD` / 12 | 22 `ECU-AD-*` | 8 / 50 | 6 | DOM–SWE.4 + ATP/STP/ITP/UTP | 8 | 0 / 0 |
| `domains/04-body-comfort-lighting.md` | `UC-BD` / 12 | 29 `ECU-BD-*` | 8 / 34 | 6 | DOM–SWE.4 + ATP/STP/ITP/UTP | 6 | 0 / 0 |
| `domains/05-infotainment-connectivity-hmi.md` | `UC-IF` / 12 | 18 `ECU-IF-*` | 8 / 38 | 18 | DOM–SWE.4 + ATP/STP/ITP/UTP | 7 | 0 / 0 |
| `domains/06-energy-charging-thermal.md` | `UC-EN` / 12 | 16 `ECU-EN-*` | 8 / 32 | 5 | DOM–SWE.4 + ATP/STP/ITP/UTP | 7 | 0 / 0 |
| `domains/07-zonal-gateways-and-hpc.md` | `UC-NW` / 12 | 6 `ECU-NW-*` + `ECU-ZC-REF` + 4 `ZCU-*` + 3 `HPC-*` (14) | 8 / 32 | 3 | DOM–SWE.4 + ATP/STP/ITP/UTP | 8 | 0 / 0 |
| `domains/08-safety-cyber-ota-diagnostics.md` | `UC-SY` / 12 | 12 `ECU-SY-*` | 8 / 32 | 34 | DOM–SWE.4 + ATP/STP/ITP/UTP | 8 | 0 / 0 |

**Consistency findings.**
- **Use-case prefixes:** 100% conformant to `UC-PT/CH/AD/BD/IF/EN/NW/SY`; no cross-domain use-case prefix leakage in any of the 8 files.
- **Canonical coverage:** all 8 domains derive their assigned catalogue subset (20 + 22 + 22 + 29 + 18 + 16 + 14 + 12 = 153 canonical entries), matching `domains/README.md:7-14`.
- **Requirement coverage:** all 8 mandatory types appear in all 8 files; 311 data rows total. D2's §3 heading (`domains/02-chassis-braking-dynamics.md:68`) claims "40 Rows" but contains 41 `REQ-CH-*` data rows.
- **Approved gates:** present in all 8 files; D2:4, D5:3 and D6:6 qualify the document header as Active/Working derivation with `**Status**: Approved` as target V-Model gate.
- **Standard citations:** current ISO 21448:2022, UN R155 [2025/5], UN R156 01 series, ISO/SAE 21434:2021 appear across domains; the stale `ISO/PAS 21448` appears in 3 other-agent `web-evidence` files and 2 ECU dossiers (§5). R24-11/R23-11 citations in domain `## References` are version-pinned source URLs, now reconciled by the protocol/hub R26-11 currency note.
- **Vendor neutrality / local-only links:** 0 forbidden exact-token hits (only the permitted `cockpit` substring occurs, in 139 lines across the 65 published `01d` files plus the protocol at final scan); 0 Markdown links to `.opencode/`, `.specify/`, `Task.md` or the playbook. Plain-code slash commands appear in D6:17 and protocol:15, which is permitted.
- **Numeric discipline:** requirement tables and calibration ledgers consistently mark unsourced values *(illustrative)* / *(assumption)*; residual unmarked numeric values inside a few Mermaid labels and one table are listed in §5.

---

## 4. Gaps found & fixed directly in protocol/hub

All fixes are confined to the two editable files; no other agent's file was modified.

| ID | Location | Before → After | Severity |
|---|---|---|---|
| W1P-F1 | `book/01d-domain-ecu-vmodel/README.md:26` | `ISO/PAS 21448 (SOTIF)` (withdrawn 2019 PAS) → `ISO 21448:2022 (SOTIF; supersedes withdrawn ISO/PAS 21448:2019)`. Also aligns with `web-evidence/03-adas-autonomous-driving.md:120` gap G6. | High |
| W1P-F2 | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:27`, `book/01d-domain-ecu-vmodel/README.md:28` | `AUTOSAR R24-11 / R23-11` as the anchor → `AUTOSAR R26-11` (published 2026-12-01, current as of 2026-12-26), explicitly retaining R24-11/R23-11 as the version-pinned source URLs used by Wave 1 evidence and domain references. | High |
| W1P-F3 | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:25,29`, `book/01d-domain-ecu-vmodel/README.md:26,29` | Unqualified `ISO 26262-9 Table 1`, generic `ISO 15118-20`, no UDS edition → `ISO 26262-9:2018 Clause 5.4.9 / Figure 2 (reproduced as Table 1 in vendor summaries)`, `ISO 15118-20:2022 + Amd 1:2026`, `ISO 14229-1:2026`, plus in-force dates for UN R155 `[2025/5]` and UN R156 01 series and ASPICE 4.1 release date. | Medium |
| W1P-F4 | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:43`, `book/01d-domain-ecu-vmodel/README.md:22` | Spec row claimed `2–3` sets with `spec.md` / `v-model/*.md` for `ECU-CH-BBW`, `ECU-PT-BMS`, `ECU-AD-DC` → `3` flagship cross-domain feature spec sets (`101-hv-battery-thermal-safety`, `102-sdv-ota-rollback-campaign`, `103-adas-fail-operational-mrm`) with `specification.md`, `plan.md`, `tasks.md`, `design.md`, `traceability-matrix.md`, `level-chain.md`, matching `specs/README.md:3,7-9` and canonical ECU anchors `ECU-PT-BMS`, `ECU-SY-OTA`, `ECU-AD-DC`. | Medium |
| W1P-F5 | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:16` | Unverifiable claim "PowerShell validators carry local PS5.1 compatibility patches" → verified v0.7.2 upstream tag plus the actual `validate-artifact-status.ps1` gate check (`^**Status**: Approved`) and the "do not reinstall over local copies" instruction. | Low |

**Hub link integrity (after fixes).** `book/01d-domain-ecu-vmodel/README.md` contains 2 relative Markdown links — `../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:5` and `../01c-sdv-zonal-architecture/ecu-master-catalogue.md:6` — both resolve. All other folder/file references use backticks, so the hub creates no placeholder links to `ecus/`, `specs/` or `audits/` files still being written by other agents. No local-only paths are linked.

---

## 5. Residual items for main agent

Out-of-scope inconsistencies found; **not edited** per ownership rules. Exact file:line references:

1. **Stale `ISO/PAS 21448` presented as current (High).** `book/01d-domain-ecu-vmodel/web-evidence/01-powertrain-propulsion.md:96`, `web-evidence/05-infotainment-connectivity-hmi.md:68`, `web-evidence/08-safety-cyber-ota-diagnostics.md:68`; also `ecus/ecu-ch-bbw.md:6` (`ISO/PAS 21448:2022`, a non-existent edition) and `ecus/ecu-ad-dms.md:97,104,726`. (`web-evidence/03-adas-autonomous-driving.md:47,120,252` explicitly treats ISO/PAS as withdrawn and is correct.) Fix to `ISO 21448:2022` where cited as current.
2. **Broken relative links in in-progress specs (High; resolved concurrently).** During this audit, `book/01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/design.md:8`, `level-chain.md:483`, `plan.md:8`, `specification.md:8`, `traceability-matrix.md:6,176` used `../../01c-sdv-zonal-architecture/...` and `../../../docs/...` from a depth-4 directory (10 broken links, requiring `../../../` and `../../../../`). That agent fixed them before the final `check_repo.mjs` re-run, which now passes with 0 broken links; no edit was made by this verifier.
3. **UDS edition drift (Medium).** `book/01d-domain-ecu-vmodel/web-evidence/README.md:14` cites `ISO 14229-1:2020`; current edition is `ISO 14229-1:2026`. `ecus/ecu-bd-peps.md:774` already flags this drift alongside the protocol's former AUTOSAR R24-11/R23-11 citation (now resolved in protocol/hub).
4. **V-Model ID-prefix deviations from protocol schema (Medium).** `domains/05-infotainment-connectivity-hmi.md:46-120` uses `FR-IF-*`, `PERF-IF-*`, `SAF-IF-*`, `SEC-IF-*`, `DIAG-IF-*`, `VAR-IF-*`, `IF-IF-*`, `ENV-IF-*` instead of `REQ-IF-*` (0 `REQ-IF-*` IDs); hazard IDs are `HAZ-D5-001`/`002` (`domains/05...:161-162`), not `HAZ-IF-*`. `domains/03-adas-autonomous-driving.md:162-172` has no `ARCH-AD-*` ID (uses `SWE2-AD-*`); `domains/02-chassis-braking-dynamics.md:157-166` has no `HAZ-CH-*` ID; `SYS-*` literal prefix (vs `SYS1-*`/`SYS2-*` or level labels) is absent in D1, D3, D5, D7. Decide whether to standardise the domain pages or explicitly allow these documented aliases in the protocol.
5. **`Implements:` directive coverage (Medium).** Explicit `Implements: <parent-ID>` rows exist in D3 §5 (`domains/03...:162,164-172`), D5 §4.4 (`domains/05...:160-167`), and D8 §4.3 guard (`domains/08...:162-165`). D1 (`domains/01...:8,169`), D2 (`:168`), D4 (`:156-157` uses `Implements SWE.x` level labels), D6 (`:122,139-141`) and D7 (`:8,129,550`) describe pairing/traceability but do not print per-row `Implements: <parent-ID>` directives. Ensure the flagship spec sets carry literal `Implements:` directives at every level so the toolchain gate is machine-checkable.
6. **ASPICE 4.1 / SYS.3 explicitness (Low).** Literal `ASPICE 4.1` appears only in `domains/02...:157,161` and `domains/03...:155,157,160,162,166`; `SYS.3` literal appears only in D2 and D3. Other domains inherit the ASPICE 4.1 level labels via `REQUIREMENT_DECOMPOSITION_STANDARD.md` links. Add a one-line ASPICE 4.1 mapping note in D1, D4, D5, D6, D8 if a literal term check is required.
7. **Header status wording (Low).** `domains/02-chassis-braking-dynamics.md:4`, `domains/05-infotainment-connectivity-hmi.md:3`, `domains/06-energy-charging-thermal.md:6` declare Active/Working derivation while their V-Model tables carry `**Status**: Approved` gates (D2 explicitly marks them *target* gates). Clarify approved-baseline vs target-gate semantics before global sign-off.
8. **Unmarked numeric values in diagrams/cells (Low).** `domains/01-powertrain-propulsion.md:322,337` (adjacent narrative at :342 marks them illustrative); `domains/04-body-comfort-lighting.md:305,310,506,507` (table header :501 gives blanket *(illustrative)*/*(assumption)* note, diagram labels :305/:310 do not); `web-evidence/04-body-comfort-lighting.md:186,187,195,205`; `web-evidence/05-infotainment-connectivity-hmi.md:205,229`; `web-evidence/02-chassis-braking-dynamics.md:245,301,305`. Add inline *(illustrative)* or source tags where the protocol's numeric-marking rule is enforced literally.
9. **Minor row-count drift (Low).** `domains/02-chassis-braking-dynamics.md:68` heading says "40 Rows" but §3 has 41 `REQ-CH-*` rows.
10. **Audit matrix status (Low).** `book/01d-domain-ecu-vmodel/audits/README.md:19-22` still lists all four Wave 1 audits as "In progress"; update to final dispositions and live links once peer verifiers finish.

---

## 6. Validation results

| Check | Result at start of audit | Final result after edits |
|---|---|---|
| `node scripts/check_repo.mjs` | PASS — 389 Markdown files, 7319 relative links, 1329 Mermaid blocks, 323 distinct body IDs, 254 body ID definitions, 0 broken links, 0 duplicate definitions | **PASS — 413 Markdown files, 7666 relative links, 1375 Mermaid blocks, 323 distinct body IDs, 254 body ID definitions, 0 broken links, 0 duplicate definitions.** A transient 10-link failure in `specs/103-adas-fail-operational-mrm/*` (§5 item 2) was fixed by that agent during this audit. |
| `node scripts/validate-mermaid.mjs` | PASS — 1329 blocks in 270 files, 0 parse failures | PASS — 1375 blocks in 277 files, 0 parse failures (final re-run) |
| `node scripts/validate-level-chains.mjs` | PASS — 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors | PASS — 41 files, 1548 requirement rows, 1616 chain rows, 251 Mermaid blocks, 0 errors (includes 3 new `01d/specs/*/level-chain.md` files) |
| Forbidden exact-token scan (`ui/tests/validate-ui.mjs` rule: `String.fromCharCode(75,80,73,84)`, standalone, case-insensitive; `cockpit` substring permitted) | 0 hits | **0 exact-token hits** across 65 published `01d` Markdown files + the protocol (66 files total); 139 permitted `cockpit`-substring lines |
| Hub and protocol link / local-only check | 2 hub links + 1 protocol link, all resolve; 0 local-only links | 2 hub links + 1 protocol link, all resolve; 0 local-only links; 0 placeholder links |

---

## 7. Verdict

**PASS WITH NOTES.** The Wave 1 domain and web-evidence deliverables conform to the Spec Kit 1.5.1 + `spec-kit-v-model` v0.7.2 contract in substance: all 8 domains cover their canonical ECU allocation, all 8 mandatory requirement categories, `UC-PT/CH/AD/BD/IF/EN/NW/SY` use-case prefixes, the `DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`–`SWE.4` spine with paired `ATP`/`STP`/`ITP`/`UTP`, `**Status**: Approved` gates, permitted Mermaid types with quoted ASCII labels, zero forbidden exact-token names and zero local-only links. The protocol and hub were corrected for five concrete defects (withdrawn SOTIF PAS citation, superseded AUTOSAR release, imprecise/unpinned standard editions, spec-set naming drift and an unverifiable validator claim) and are now accurate and self-consistent as of 2026-12-26. All required global gates (`check_repo.mjs`, `validate-mermaid.mjs`, `validate-level-chains.mjs`, forbidden exact-token scan) now pass: a transient 10-link break in `specs/103-adas-fail-operational-mrm/*` was resolved by its owning agent during this audit. The remaining consistency items in §5 (stale `ISO/PAS 21448` and `ISO 14229-1:2020` citations, ID-prefix and `Implements:` directive aliases, ASPICE literalness, numeric marking in some diagrams) are left for main-agent integration.
