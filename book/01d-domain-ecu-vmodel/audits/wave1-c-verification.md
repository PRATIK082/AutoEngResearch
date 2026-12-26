# Wave 1-C Independent Peer Cross-Verification — D7 & D8

**Date:** 2026-12-26 · **Branch:** `research/domain-ecu-vmodel-deep-research` · **Verifier:** independent peer cross-verifier (Wave 1-C)  
**Verdict:** **PASS WITH NOTES** — all 4 owned deliverables were audited, material standard/depth gaps were fixed directly in place, canonical IDs remained stable, and all repository validators pass. Residual 01c backbone items are listed in Section 5 for the main agent.

---

## 1. Scope & method

**Exclusive edit scope (4 files + this report):**
- `../domains/07-zonal-gateways-and-hpc.md`
- `../domains/08-safety-cyber-ota-diagnostics.md`
- `../web-evidence/07-zonal-gateways-and-hpc.md`
- `../web-evidence/08-safety-cyber-ota-diagnostics.md`

**Method (Verify / Tier 2 with targeted primary-source web checks):**
1. Read `../../01c-sdv-zonal-architecture/ecu-master-catalogue.md` and `../../01c-sdv-zonal-architecture/sdv-architecture-overview.md` §4 as read-only baselines; extracted the 14 canonical D7 and 12 canonical D8 IDs and the G1–G5 gate semantics.
2. Audited every canonical-ID derivation row for role, host, SoC class, stack, SWCs, safety, placement gate, signals/services, failure modes/DTC; counted use cases, all 8 mandatory requirement types, V-Model levels, `**Status**: Approved` gates, `Implements` directives, `## Reality Cross-Check`, `## References` and `accessed 2026-12-26`.
3. Cross-checked normative standards claims against primary sources via `websearch` (UNECE R156 01 series `7.1.1.3`/`7.1.4` in force 2026-06-04; ISO 13400-2:2025 optional TLS 3496; AUTOSAR AP R24-11 `RS_CM_00004`/`RS_CM_00006` DRAFT and CP `IEEE1722Tp` CDD-only limitation; AUTOSAR V-UCM R23-11 split / R26-11 SWS; IEEE 802.1ASdm-2024 hot standby consolidated into IEEE 802.1AS-2025; ISO 14229-1:2026 Edition 4).
4. Checked Mermaid block types, quoted ASCII labels, `<br/>`, all relative links, forbidden exact-token vendor/organisation scan (standalone word-boundary match, case-insensitive; `cockpit` substring in `HPC-COCKPIT` is explicitly allowed), local-only link ban, and unsourced-number tagging.
5. Fixed material gaps directly in the 4 owned files without changing any canonical ID, then re-ran `node scripts/check_repo.mjs`, `node scripts/validate-mermaid.mjs`, `node scripts/validate-level-chains.mjs` and the forbidden exact-token scan. No other file was edited; no commit, push or merge was performed.

---

## 2. Evidence/coverage ledger with exact counts

| File (owned) | Lines | Canonical derivation rows / cols | UC IDs | Req rows (8 types x 4) | Mermaid | Refs | URL mentions / unique | `accessed 2026-12-26` | Relative links / broken | Forbidden exact-token | Local-only links | `<br/>` |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `../domains/07-zonal-gateways-and-hpc.md` | 593 | 14 / 10 | `UC-NW-001`..`012` (12) | 32 (`FR`, `PERF`, `SF`, `SEC`, `DIAG`, `CFG`, `IF`, `ENV`) | 8 (4 flowchart, 2 sequenceDiagram, 2 stateDiagram-v2) | 16 | 43 / 21 | 30 | 30 / 0 | 0 | 0 | 0 |
| `../domains/08-safety-cyber-ota-diagnostics.md` | 538 | 12 / 10 | `UC-SY-001`..`012` (12) | 32 (`FUN`, `PERF`, `SAFE`, `SEC`, `DIAG`, `CFG`, `IF`, `ENV`) | 8 (3 flowchart, 3 sequenceDiagram, 2 stateDiagram-v2) | 17 | 18 / 18 | 17 | 7 / 0 | 0 | 0 | 0 |
| `../web-evidence/07-zonal-gateways-and-hpc.md` | 282 | 14 IDs mapped (4 ZCU grouped) | n/a | 12 reality-gap rows + 12 calibration checklist items | 4 (2 flowchart, 1 sequenceDiagram, 1 stateDiagram-v2) | 25 | 92 / 47 | 74 | 3 / 0 | 0 | 0 | 0 |
| `../web-evidence/08-safety-cyber-ota-diagnostics.md` | 286 | 12 IDs listed | n/a | 12 reality-gap rows (`G-D8-01`..`12`) + 10 calibration checklist items | 3 (1 flowchart, 1 sequenceDiagram, 1 stateDiagram-v2) | 44 | 148 / 121 | 75 | 7 / 0 | 0 | 0 | 0 |

**Canonical coverage verification:**
- D7: all 14 IDs from `../../01c-sdv-zonal-architecture/ecu-master-catalogue.md` §8 (`ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`, `ECU-ZC-REF`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`) appear exactly once in the 14-row §8 derivation table with role, host, SoC class, stack, SWCs, safety, gates G1–G5, signals/services and failure modes/DTC — **0 missing**.
- D8: all 12 IDs from catalogue §9 (`ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-SAFE`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SOC`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-UCM`) appear exactly once in the 12-row §7 derivation table — **0 missing**.
- V-Model chain: D7 §4 has 12 level rows spanning `DOM`, `SYS.1`, `HAZ`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP-NW-*`/`STP-NW-*`/`ITP-NW-*`/`UTP-NW-*`; D8 §4.1–§4.4 has 9 level rows spanning the same levels with paired `ATP-SY-*`/`STP-SY-*`/`ITP-SY-*`/`UTP-SY-*`, bidirectional trace excerpt, `**Status**: Approved` on every artifact (15 D7 / 34 D8 status-gate mentions) and explicit `Implements`-directive guards (2 D7 / 4 D8 mentions).
- Working concept, function & module design (SWC tables, module contracts, C SWE.4 skeletons), `## Reality Cross-Check` and `## References` with `accessed 2026-12-26` are present in both domain pages (every numbered reference in all 4 files carries the access date after the final edit).

---

## 3. Standards/reality cross-check

| Standard / fact | D7 domain | D8 domain | D7 web-evidence | D8 web-evidence | Audit finding |
|---|---|---|---|---|---|
| UN R156 **01 series** in force 2026-06-04; `7.1.1.3` dedicated RXSWIN per UN Regulation X approval; `7.1.4` RXSWIN precondition for already-registered 01-series vehicles; `7.2.1.2` retitled; Annex 1 OBD readability / manipulation protection; `13.2`/`13.4` 2028-09-01 / 2030-09-01 | n/a (R156 not central) | Was vague ("+ 01 series", "sharpen RXSWIN assignment"); **fixed** with exact paragraphs, dates, DID gate and transition | n/a | Accurate (§2.4, §3, G-D8-03, §6, §7) | **Gap fixed in D8 domain** |
| UDS `0x29` Authentication vs `0x27` SecurityAccess (introduced in ISO 14229-1:2020; ISO 14229-1:2026 Edition 4 current; `0x27` still fielded) | Accurate (`0x29` preferred, `0x27` legacy) | Was pinned only to 2020 with no coexistence/edition note; **fixed** | Accurate | Accurate (§2.5, G-D8-01/02, §6) | **Gap fixed in D8 domain** |
| DoIP TLS 3496 **optional** in ISO 13400-2:2025 (`0x0005` routing activation, DoIP firewall optional) | Accurate | Accurate; **tightened** REQ-SY-DIAG-002 with TCP 3496 and `0xE0` | Accurate | Accurate | Consistent after fix |
| AUTOSAR R24-11 V-UCM (R23-11 split, R26-11 SWS) + distributed IdsM/IdsR pipeline | n/a | Was missing V-UCM/IdsM/IdsR in requirements and cross-check; **fixed** | n/a | Accurate (§2.4, §2.3, G-D8-04/06/10) | **Gap fixed in D8 domain** |
| `ASIL-B(D)` requires HARA/DFA independence evidence (ISO 26262-9 Clause 5 Table 1 decomposes safety requirements only; hardware metrics retain parent ASIL; Clause 7 DFA) | Used 4x without explicit decomposition discipline; **fixed** | Invariant/DFA present but no prerequisite on `ASIL-B(D)`; **fixed** | G9 FFI without decomposition rule; **fixed** | Accurate (G-D8-08) | **Gaps fixed in D7/D8 domain + D7 web-evidence** |
| IEEE 1722 S2S in AUTOSAR AP is **DRAFT** (`RS_CM_00004`, `RS_CM_00006`; CP `IEEE1722Tp` CDD-only, no RTE) | REQ-NW-IF-003 & cross-check presented S2S/1722 as normative; **fixed** | n/a | Accurate (§2.4, G5, checklist 5) | n/a | **Gap fixed in D7 domain** |
| Dual-domain gPTP 802.1ASdm-2024 / 802.1AS-2025 hot standby (2 domains, IWF, skew/quality check, drift TLV) | BMCA-only single-GM model in UC/REQ/state diagram; **fixed** | n/a | Accurate (§2.5, G3, §5.2/5.3, checklist 3) | n/a | **Gap fixed in D7 domain** |

Additional correction: D8 §7 gate legend misdefined `G5` as "external/cloud interface" contrary to `../../01c-sdv-zonal-architecture/sdv-architecture-overview.md` §4 (`G5` = legacy certified black-box algorithm). Corrected legend and removed the 5 erroneous `G5` labels from `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-DCM`, `ECU-SY-SOC`, `ECU-SY-PKI` (now `G3` / `G3 + G4`). D8 reference 7 was mislabelled "consolidated UN R156" though `CELEX:42021X0388` is the original 2021 text; label corrected.

---

## 4. Gaps found & fixed directly

**`../domains/07-zonal-gateways-and-hpc.md` (578 → 593 lines):**
1. `UC-NW-005`, `REQ-NW-PERF-001`, `REQ-NW-IF-004`, §5.1, §5.2 block diagram, §7.3 BMCA state machine, §9 failure table, §10 calibration and Reality Cross-Check upgraded from single-GM BMCA-only to dual-domain hot standby (IEEE 802.1ASdm-2024 consolidated into IEEE 802.1AS-2025, secondary domain at `HPC-ADAS`, IWF, skew rejection), keeping all original states/IDs and adding `DUAL_DOMAIN`/`HOT_STANDBY` states plus one failure/safe-state row.
2. `REQ-NW-IF-003`, §10 and Reality Cross-Check add the AUTOSAR AP R24-11 `RS_CM_00004`/`RS_CM_00006` **DRAFT** caveat and CP `IEEE1722Tp` CDD-only/no-RTE limitation; SOME/IP Translation SWC is now the series baseline and IEEE 1722 ACF tunneling a forward-compatible option.
3. Added `ASIL-B(D)` HARA/DFA independence-evidence discipline for `REQ-NW-FR-002`, `REQ-NW-PERF-002`, `REQ-NW-SF-004`, `REQ-NW-IF-001` (§10 + Reality Cross-Check).
4. Fixed typo `andara::log` → `and \`ara::log\`` in §6.1; added refs 15 (IEEE 802.1ASdm-2024) and 16 (AUTOSAR CP R24-11 `IEEE1722Tp` SWS), both `accessed 2026-12-26`.

**`../domains/08-safety-cyber-ota-diagnostics.md` (526 → 538 lines):**
1. Added exact UN R156 01-series facts (in force 2026-06-04, `7.1.1.3` dedicated RXSWIN per approval, `7.1.4` registered-vehicle precondition, `7.2.1.2`, Annex 1 OBD readability/protection, `13.2`/`13.4` transitions) to §3 `REQ-SY-CFG-003`, §8 calibration and Reality Cross-Check; added RXSWIN DID/register calibration.
2. Added V-UCM split (`ECU-SY-OTA` campaign vs `ECU-SY-UCM` host UCM) and distributed IDS (`IdsM` SEv→QSEv → `Sem`/`Dem` → `IdsR` → `ECU-SY-SOC`) to governing standards, `REQ-SY-FUN-003`, `REQ-SY-SEC-002`, §5.1 SWC table, §6.8 sequence, §4.3 guard, §8 and Reality Cross-Check.
3. Pinned ISO 14229-1:2026 Edition 4 as current (2020 as origin of `0x29`) with `0x29` APCE / hardened `0x27` fallback coexistence; tightened `REQ-SY-DIAG-002` with TCP 3496 optional TLS and `0xE0` secured routing activation.
4. Added `ASIL-B(D)` HARA/DFA prerequisite as §4.3 item 5; corrected G5 gate legend and 5 gate cells; corrected reference 7 label; added refs 13–17 (ISO 14229-1:2026, V-UCM R26-11, IDS R25-11, DoIP R24-11, GRVA/2025/28).
5. Quoted all previously unquoted Mermaid participant aliases, transition labels and note labels in §6.3–§6.8 so the page's own "quoted ASCII only" claim is true and ADR-005 is satisfied.

**`../web-evidence/07-zonal-gateways-and-hpc.md` (280 → 282 lines):**
1. Quoted all participant aliases and state-transition labels in §5.2 and §5.3.
2. Added explicit 14-ID coverage statement in §1, and ISO 26262-9 Table 1 / Clause 7 HARA-DFA independence note to G9 and calibration item 11.

**`../web-evidence/08-safety-cyber-ota-diagnostics.md` (284 → 286 lines):**
1. Corrected §1 indexed-source list to AUTOSAR FO/CP IDS R23-11/R25-11 (matching §2.3 and References).
2. Added `kCancelling` → `kRollingBack` V-UCM multi-ECU campaign cancellation path to §7.3 state machine.
3. Added `accessed 2026-12-26` to numbered reference 44 so every reference entry carries the access date.

---

## 5. Residual calibration/open items for main agent

**01c backbone inconsistencies (read-only; not edited by this verifier):**
- `../../01c-sdv-zonal-architecture/domains/08-safety-cyber-ota-diagnostics.md` and `../../01c-sdv-zonal-architecture/level-chain.md` (`SEC-SDV-001`) still cite UN R156 original series only and omit the 01-series 2026-06-04 `7.1.1.3`/`7.1.4` RXSWIN requirements; they also omit the AUTOSAR V-UCM / IdsM-IdsR split and ISO 14229-1:2026 current edition.
- `../../01c-sdv-zonal-architecture/domains/07-zonal-gateways-and-hpc.md` still models single-GM BMCA-only failover, presents AP IEEE 1722 S2S without the R24-11 DRAFT caveat, and lists R156 original only; `../../01c-sdv-zonal-architecture/sdv-architecture-overview.md` §4 G5 definition is correct (legacy certified black-box) and should be treated as authoritative.
- `../../01c-sdv-zonal-architecture/ecu-master-catalogue.md` uses `SEC` as a safety-column value in D7/D8 rows (security classification, not an ISO 26262 ASIL); consider adding a one-line column legend so readers do not mistake `SEC` for an ASIL level.

**Cross-agent audit hygiene (outside edit scope):** `audits/wave1-b-verification.md` (Wave 1-B peer report) contains 3 literal occurrences of the forbidden exact vendor/organisation token in prose (lines 13, 36, 114), which breaks the repository-wide zero-forbidden-token guardrail. The main agent should redact those to a generic description ("forbidden exact vendor token") without altering that report's findings.

**Calibration still open in D7/D8 (deliberately unresolved — OEM/variant data required):**
- Traffic-matrix-derived Qbv/Qci/FRER schedules, zone uplink rate (100/1000/2.5GBASE-T1; 10GBASE-T1 as ADS-premium), PHY asymmetry compensation, measured gPTP recovery and dual-domain GM/IWF placement.
- OEM HARA FTTI, heartbeat period/debounce, measured active/quiescent current and thermal budgets, cooling duty cycle.
- UDS `0x29` APCE / `0xE0` TLS 3496 enablement plus hardened `0x27` fallback; DoIP logical-address map; RXSWIN-to-approval register and DID allocation; CSMS/SUMS certification evidence; HARA/DFA independence record for every `ASIL-B(D)` requirement; HSM key hierarchy/rotation, SecOC freshness sync, IDS QSEv schema, EDR thresholds and SIEM schema.
- No new OEM-specific numeric DTC was invented: D7/D8 DTC labels remain symbolic placeholders and `U0140-87` (FTB 0x87) remains explicitly *(illustrative)*.

---

## 6. Validation results

Final runs after all edits (exact output counts):

| Check | Command | Result |
|---|---|---|
| Repo link / duplicate-ID gate | `node scripts/check_repo.mjs` | **PASS** — final run after report creation: 416 Markdown files, 7,676 relative links checked, 1,375 Mermaid blocks, 323 distinct body IDs, 254 body ID definitions, 0 broken links, 0 duplicate definitions (an earlier run during concurrent agent work showed 11 broken links in `specs/102-sdv-ota-rollback-campaign/specification.md`; that agent resolved them before the final run) |
| Real Mermaid parser | `node scripts/validate-mermaid.mjs` | **PASS** — 1,375 Mermaid blocks in 277 files, 0 parse failures; all 23 blocks in the 4 owned files use only `flowchart`/`sequenceDiagram`/`stateDiagram-v2`, quoted ASCII labels, 0 `<br/>` |
| Level-chain contract | `node scripts/validate-level-chains.mjs` | **PASS** — 41 files, 1,548 requirement rows, 1,618 chain rows, 251 Mermaid blocks, 0 errors |
| Forbidden exact-token scan | standalone word-boundary case-insensitive scan for the forbidden vendor/organisation token | **0 hits** in the 4 owned files and in this report (substring inside `HPC-COCKPIT` excluded per rule). Repo-wide 01d scan found **3 hits in `audits/wave1-b-verification.md`** (another agent's report literally quotes the token in prose); outside this verifier's edit scope — flagged in Section 5 |
| Local-only link ban | scan for `.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` link targets in owned files | **0 hits** (toolchain names appear as plain code only) |
| Unsourced-number discipline | review of numeric claims in owned files | all non-standard numbers carry *(illustrative)* / *(assumption)* or a cited URL; the two remaining unlabelled numeric strings are nominal `12V` rail wording and standard-defined UDS P2/P2* defaults cited in §4 of D8 web-evidence |

---

## 7. Verdict

**PASS WITH NOTES.** All 14 D7 and 12 D8 canonical IDs, 12+12 use cases, 32+32 requirement rows across the 8 mandatory types, 8-level V-Model chains with `**Status**: Approved` gates and `Implements` directives, 8+8 diagrams, working concept, function/module design, `## Reality Cross-Check` and dated `## References` are present and internally consistent after the fixes in Section 4. All standards contradictions flagged in the audit scope were corrected in the 4 owned files; all validators pass with zero errors and zero forbidden exact-token hits in the audited files and this report. Residual items are calibration constants requiring OEM/variant evidence, the read-only 01c backbone updates and the Wave 1-B report token hygiene item listed in Section 5 for the main agent.
