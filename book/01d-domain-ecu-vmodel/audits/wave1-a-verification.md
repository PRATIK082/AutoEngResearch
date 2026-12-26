# Wave 1 A — D3/D4 Independent Peer Cross-Verification

**Status:** PASS WITH NOTES  
**Date / evidence cutoff:** 2026-12-26  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Auditor role:** Independent peer cross-verifier (no self-certification of authored files; every material gap found was fixed directly in the audited files)  
**Exclusive output:** this report. **Editable scope used (4 files only):** `domains/03-adas-autonomous-driving.md`, `domains/04-body-comfort-lighting.md`, `web-evidence/03-adas-autonomous-driving.md`, `web-evidence/04-body-comfort-lighting.md`. No other file was touched; no commit, push or merge was performed.

---

## 1. Scope & method

**Inputs.** Line-by-line review of the four owned files plus read-only conformance references: [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 canonical IDs), [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md), [check_repo.mjs](../../../scripts/check_repo.mjs), [validate-mermaid.mjs](../../../scripts/validate-mermaid.mjs), [validate-level-chains.mjs](../../../scripts/validate-level-chains.mjs), and the [forbidden-token scanner](../../../ui/tests/validate-ui.mjs) (character codes 75/80/73/84). Primary standards status was verified live via `websearch` on ISO, UNECE/EUR-Lex, eCFR/NHTSA, ETSI and AUTOSAR pages (accessed 2026-12-26).

**Method (skeptical gap hunt → direct in-place fix → re-validation).**
1. Machine-diffed every canonical D3 (`ECU-AD-*`) and D4 (`ECU-BD-*`) ID against the 153-entry master catalogue and verified all 10 derivation columns per row (role, host, SoC class, stack, SWCs, safety, placement gate, signals/services, failure modes/DTC).
2. Audited all 8 mandatory requirement types, 12 use cases per domain, the 8-level V-Model spine with `HAZ`, `**Status**: Approved` gates and `**Implements**:` directives, working concept, function/module design, `## Reality Cross-Check` and `## References` with `accessed 2026-12-26`.
3. Cross-checked every normative citation against primary 2026 sources, compared each domain page against its own web-evidence gap ledger (D3 G1–G13; D4 G-01..G-11), and separated confirmed contradictions from open OEM calibration.
4. Checked Mermaid block types, quoted ASCII labels, `<br/>`, relative-link resolution, local-only link prohibition, unsourced-number marking, and forbidden exact-token vendor/organisation names.
5. Fixed every material defect directly in the four owned files and re-ran all validation gates.

---

## 2. Evidence / coverage ledger (exact counts)

| File | Lines | Canonical IDs (diff vs catalogue) | Use cases | Requirement rows (8 types) | Level spine | `**Status**: Approved` | `**Implements**:` | Mermaid | URLs | `accessed 2026-12-26` |
|---|---:|---|---:|---:|---|---:|---:|---:|---:|---:|
| `domains/03-adas-autonomous-driving.md` | 639 | 22 `ECU-AD-*` (0 missing, 0 extra); 10/10 columns on all 22 rows | 12 `UC-AD-001..012` | 50 (44 → 50 after fixes) | DOM/SYS.1/**HAZ**/SYS.2/HWE/SWE.1–SWE.4 | 15 | 17 | 8 | 34 | 25 |
| `domains/04-body-comfort-lighting.md` | 596 | 29 `ECU-BD-*` (0 missing, 0 extra); 10/10 columns on all 29 rows | 12 `UC-BD-01..12` | 35 (32 → 35 after fixes) | DOM/SYS.1/**HAZ**/SYS.2/HWE/SWE.1–SWE.4 | 16 | 16 | 6 | 28 | 18 |
| `web-evidence/03-adas-autonomous-driving.md` | 268 | 22 named in scope | — | — | — | 0 | 0 | 3 | 106 | 40 |
| `web-evidence/04-body-comfort-lighting.md` | 285 | 29 in header/subsystem evidence | — | — | — | 0 | 0 | 4 | 179 | 132 |
| **Total (owned 4)** | **1788** | **51 canonical IDs, 100 % coverage** | **24** | **85** | **2 complete 9-level chains** | **31** | **33** | **21** | **347** | **215** |

**Requirement-type distribution (post-fix):**
- D3: Functional 11, Performance/timing 7, Safety 9, Security 5, Diagnostics 4, Configuration/variant 4, Interface 6, Environmental/EMC/thermal/power 4 = **50**.
- D4: Functional 6, Performance/timing 4, Safety 4, Security 4, Diagnostics 4, Configuration/variant 4, Interface 4, Environmental/EMC/thermal/power 5 = **35**.
- Dangling `REQ-*` references: **0** in D3 (50 defined / 50 mentioned) and **0** in D4 (35 defined / 35 mentioned). All 17 numbered references in D4 are cited in the body.

**Gap ledgers reconciled:** D3 web-evidence has **13** gaps (`G1`–`G13`), all now dispositioned in D3 `## Reality Cross-Check`; D4 web-evidence has **11** gaps (`G-01`–`G-11`), all now dispositioned in D4 `## Reality Cross-Check` and mapped to concrete requirements.

---

## 3. Standards / reality cross-check

Verified live against primary sources on 2026-12-26:

| Anchor | Verified 2026-12-26 reality | Finding in owned files | Action |
|---|---|---|---|
| UDS `0x27` vs `0x29` (ISO 14229-1:2026) | `0x27` = SecurityAccess (seed/key); `0x29` = Authentication (PKI certificate / challenge-response); ISO 14229-1:2026 replaced :2020 | **Contradiction (High):** D3 called `0x29` "SecurityAccess" in 4 places | Fixed all 4 to `0x27` SecurityAccess or `0x27`/`0x29`; D4 was already correct |
| ISO 21448:2022 (SOTIF) | Published International Standard; ISO/PAS 21448:2019 withdrawn; ISO/WD 21448 ed.2 in development | D3 domain used `ISO 21448:2022` correctly; D3 web-evidence cited ISO/WD 21448 correctly but used the same URL (`93071.html`) for ISO/SAE 21434 | **Wrong URL (High):** replaced with `iso.org/standard/70918.html` for ISO/SAE 21434:2021 |
| ISO 23150 | ISO 23150:2023 **withdrawn 2026-06-29**, replaced by ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026; logical interface excludes electrical/raw-data; AUTOSAR AP R24-11 binds via `ara::adi::sensoritf` | D3 domain cited `ISO 23150:2023` as governing in 5 places and lacked standardised health signals | Updated all to 2026 multi-part series; added `SensorHealthInformationInterface`, thermal-defect, external-disturbance and gPTP health semantics (`REQ-AD-IF-001`, §7.1, §9, §10, References) |
| UN R152 (AEBS) + ADS | Supplement 6 to 02 series (ECE/TRANS/WP.29/2026/84, adopted WP.29 June 2026, entry into force pending), paras 5.4.4.1–5.4.4.3: AEBS deactivated on ADS activation, cannot activate while ADS active, auto-reactivated on deactivation | **Missing normative interlock (High):** D3 domain had parallel AEBS/ADS actuation with no exclusion | Added `REQ-AD-FUN-011`, AEBS/ADS gate in §6.2 flowchart, UC-AD-010, §8, Reality Cross-Check, References; refined Web-evidence status wording |
| UN R157 (ALKS/MRM) | Rev.1 / 01 series (in force 4 Jan 2023): <=130 km/h, MRM aim <=4.0 m/s^2, hazard lamps at MRM start, standstill deactivation, restart lock; 00-series earliest MRM 10 s after transition demand | **Terminology error + missing envelope:** D3 said "Amendment 01" and omitted MRM numbers | Corrected to "01 series of amendments"; added `REQ-AD-SAF-008`, state-machine restart lock, UC-AD-010, §8, References (`R157r1e.pdf`) |
| UN R151 Amd.1 (BSIS) | Bicycle signal 5–20 km/h, lateral 0.9–4.25 m, <=30 m rear / <=7 m ahead of front-right corner | D3 domain had only an *(illustrative)* note | Adopted normative envelope in UC-AD-004 and Reality Cross-Check G13 |
| ISO 34503:2023 / ISO 34505:2025 | ODD taxonomy and scenario-based safety/SOTIF evaluation | Absent from D3 domain | Added governing citation, `REQ-AD-SAF-009`, §5 HAZ, Reality Cross-Check, References |
| ETSI TS 102 941 / 103 097 / 103 601 | ITS certificate chain, `ITS-AID`/`SSP`, CRL/CTL revocation | D3 domain had signature/freshness only | Added `REQ-AD-SEC-005`, §5.1 integration gate, References |
| AUTOSAR E2E + AP SEooC | E2E covers periodic/semi-periodic data, **detection only**; AP is at best SEooC; R24-11 pinned, R26-11 current | Missing in D3 domain | Added `REQ-AD-IF-006`, `SWE.2` SEooC note, Reality Cross-Check and release-pinning note; D4 release-pinning note added |
| ISO 26262-9:2018 decomposition | Clause 5.4.9 / Figure 2 (often reproduced as "Table 1" in vendor summaries) | D3 files said "Table 1" unqualified | Corrected in 4 locations (D3 domain + D3 web-evidence) |
| UN R48 / UN R149 / FMVSS 108 / SAE J3069 | 90 ± 30/min indicators, <=1 s ON / <=1.5 s extinction, simultaneous stop lamps, ESS 4.0 ± 1.0 Hz >50 km/h, ADB OFF >7,000 lx (Rev.13 6.22.9.3.1.3; 09 series / 2026/2595 **6.22.9.4.1.3**, general auto main beam 6.1.9.3.5), >2,000 lm washer, SAE J3069 <=2.5 s (~1.1 s NHTSA typical) | **Missing normative timing table (High):** D4 domain had only 20 ms / 100 ms control-plane cycle and one generic UN R48 reference; D4 web-evidence used only the Rev.13 paragraph number against the 09-series URL | Added `REQ-BD-FN-005`/`006`, UC-BD-03/04, §5.8, §5.9, §6 LCM/RLS rows, References 1/2/15; web-evidence now cites both clause numberings |
| UN R21 / GB 11552 / FMVSS 118 / QC/T 1210-2024 | 100 N in 4–200 mm; >=50 mm reopen (UN R21/GB 11552) vs >=125 mm / 200 mm rod clearance (FMVSS 118); tailgate <=50 N strip / <=150 N bottom; FMVSS 118 excludes liftgates (NHTSA interpretation) | D4 domain UC-BD-08 omitted QC/T 1210-2024 and liftgate exclusion; §Reality Cross-Check used a single combined citation | Fixed UC-BD-02/08, §6 PTG row, Reality Cross-Check, References 9/13/14/16 |
| UN R116 / UN R162 + UWB | R116 para 1.9 excludes radio frequencies; R162 immobiliser equivalence; HRP UWB ghost-peak distance reduction documented | D4 domain did not split immobiliser approval from UWB TARA | Added to UC-BD-01, `REQ-BD-SE-001`, §6 PEPS row, Reality Cross-Check, Reference 16 |
| LIN 2.2A topology | 1 commander + up to 15 responders (16-node cluster in LIN 2.2A); some ISO 17987-derived sources cite up to 16 responders | D4 domain correct ("up to 15 responders"); D4 web-evidence said "up to 16 slaves" / "≤16 slaves" | Corrected 2 rows in D4 web-evidence with edition nuance |
| Parked current | Published OEM target <100 µA per 12 V ECU; TI SSZT115; LV 124 E-19 after 2 h soak | **Contradiction with own G-01 (High):** D4 domain still had <25 mA aggregate / <5 mA per ZCU | Replaced `REQ-BD-PT-004` and `SYS1-BD-N01` with µA-class sourced target; updated UC-BD-11, §5.8, §Reality Cross-Check, Reference 17 |
| Safety ASIL provisionality | Published power-window HARA yields ASIL A for unintended closing; UN R21/FMVSS 118 are performance regulations, not ASIL | D4 web-evidence G-03/G-07 flagged blanket ASIL-B, D4 domain did not record it | Recorded ASIL A/B provisionality in UC-BD-02, `ECU-BD-RLS` row and Reality Cross-Check |

---

## 4. Gaps found & fixed directly

**14 findings (5 High, 7 Medium, 2 Low) — all fixed in the four owned files, existing IDs preserved.**

| ID | Sev | File(s) | Before → after |
|---|---|---|---|
| A1-F1 | High | `domains/03-adas-autonomous-driving.md` | `0x29 SecurityAccess` in `REQ-AD-SEC-004`, §6.8 sequence, §8, §10 → `0x27` SecurityAccess + `0x29` Authentication per ISO 14229-1:2026 |
| A1-F2 | High | `domains/03-adas-autonomous-driving.md` | `ISO 23150:2023` treated as current → 2026 multi-part series + `ara::adi::sensoritf` and ISO 23150-20 health semantics in `REQ-AD-IF-001`, §6.4, §7.1, §9, §10, References |
| A1-F3 | High | `domains/03-adas-autonomous-driving.md`, `web-evidence/03-adas-autonomous-driving.md` | No AEBS/ADS exclusion → `REQ-AD-FUN-011` + §6.2 flowchart gate + UC-AD-010 + §8 + gap G7/web-evidence status refined (Supp.6 adopted June 2026, entry into force pending, paras 5.4.4.1–5.4.4.3) |
| A1-F4 | High | `domains/04-body-comfort-lighting.md` | `REQ-BD-PT-004` / `SYS1-BD-N01` kept superseded 25 mA / 5 mA targets → <100 µA per 12 V ECU *(sourced target)*, µA allocation *(assumption)*, LV 124 E-19 2 h soak |
| A1-F5 | High | `domains/04-body-comfort-lighting.md`, `web-evidence/04-body-comfort-lighting.md` | UN R48 indicator/stop/ESS/ADB timings and 7,000 lx / 2,000 lm / SAE J3069 missing or mismatched clause → `REQ-BD-FN-005`/`006`, UC-BD-03/04, §5.8/§5.9, §6 LCM/RLS, dual clause numbering (Rev.13 6.22.9.3.1.3 vs 09 series 6.22.9.4.1.3) |
| A1-F6 | Medium | `domains/03-adas-autonomous-driving.md`, `domains/04-body-comfort-lighting.md` | 8-level chain lacked `HAZ` and literal `**Implements**:` / `**Status**: Approved` per gate → added `HAZ-AD-001` and `HAZ-BD-001` rows, `**Implements**:` column + directives naming preceding-level IDs, `**Status**: Approved` in every row, updated §5.1/§4.2 paired test matrices (13 → 15/16 approval gates; 0 → 33 directives) |
| A1-F7 | Medium | `domains/03-adas-autonomous-driving.md` | "Amendment 01" and missing MRM envelope → "01 series of amendments (4 Jan 2023)", `REQ-AD-SAF-008` (<=4.0 m/s^2, hazard lamps, standstill, restart lock, 10 s 00-series timing), §6.5 state transition |
| A1-F8 | Medium | `web-evidence/03-adas-autonomous-driving.md` | `https://www.iso.org/standard/93071.html` (ISO/WD 21448) used for ISO/SAE 21434 + UN R155/R156 → `https://www.iso.org/standard/70918.html` |
| A1-F9 | Medium | `domains/03-adas-autonomous-driving.md` | Gap ledger G3/G5/G8/G9/G10/G11/G12 not reflected in domain requirements → added `REQ-AD-SAF-009` (ISO 34503/34505), `REQ-AD-SEC-005` (ETSI ITS-AID/SSP/CRL/CTL), `REQ-AD-IF-006` (E2E detection-only + timeout owner), SEooC/AVB-target notes, full G1–G13 disposition |
| A1-F10 | Medium | `domains/04-body-comfort-lighting.md` | QC/T 1210-2024 tailgate limits, FMVSS 118 exclusion, UN R116/R162 immobiliser split, UWB ghost-peak, RLS ASIL provisionality, ZCU↔DCU↔leaf UDSonLIN gateway, logic-vs-I/O failover all missing → added `REQ-BD-EN-005`, expanded `REQ-BD-SE-001`/`REQ-BD-DI-002`, UC-BD-01/02/08, §5.8/§5.9, §6 PEPS/RLS/PTG rows, full G-01..G-11 disposition |
| A1-F11 | Medium | `domains/03-adas-autonomous-driving.md`, `web-evidence/03-adas-autonomous-driving.md` | ISO 26262-9 decomposition cited as "Table 1" → clause 5.4.9 / Figure 2 (vendor "Table 1" note) in 4 locations |
| A1-F12 | Medium | `web-evidence/04-body-comfort-lighting.md` | "up to 16 slaves" / "≤16 slaves" → 15 responders / 16-node LIN 2.2A cluster with ISO 17987 literature nuance |
| A1-F13 | Low | `domains/04-body-comfort-lighting.md` | Sequence and state diagrams used unquoted labels while D3/ADR-005 use quoted ASCII labels → quoted all 3 diagrams' participant/message/transition labels; all parse |
| A1-F14 | Low | `domains/03-adas-autonomous-driving.md`, `domains/04-body-comfort-lighting.md` | AUTOSAR R24-11 cited without release-pinning → explicit note that R24-11/R25-11 are release-pinned evidence and R26-11 (2026-12-01) is current |

---

## 5. Residual calibration / open items for main agent

1. **OEM calibration (owned files, not resolvable by desk audit):** HARA safety-goal and ASIL confirmation for D3 (ASIL-D/SIL-3 decomposition tuples under ISO 26262-9:2018 clause 5.4.9 / Figure 2, SEooC assumptions of use, FFI on shared GPU/NPU/DDR) and D4 (ASIL A vs B for anti-pinch, ADB, horn, RLS); FTTI/FHTI, capture-skew and rolling-shutter calibration; gPTP holdover; DTC/DID/RID production numbers; UWB anchor geometry and STS/CIR countermeasures; eFuse I2t curves; µA parked-current allocation; UN R157 market ODD approval and UN R152 Supp.6 applicability date.
2. **Cross-layer standard drift (outside edit scope):** other agents' D1/D2/D5–D8 domain pages and 01c backbone may still cite `ISO/PAS 21448`, `ISO 23150:2023`, `0x29 SecurityAccess`, or omit UN R152 AEBS/ADS exclusion / UN R48 timings / µA parked-current targets. Main agent should run a repository-wide sweep for these exact patterns before the global gate; the protocol/hub and this audit's D3/D4 files are clean.
3. **Toolchain currency:** protocol verifier reports AUTOSAR R26-11 as current; Wave 1 evidence URLs remain release-pinned to R24-11/R23-11 by design, now explicitly noted in D3 and D4.
4. **No edits outside the 4 owned files:** `research/` untouched; `audits/README.md` matrix still lists `wave1-a-verification.md` as "In progress" — main agent owns that index update.

---

## 6. Validation results (final, post-fix)

| Gate | Command / method | Exact result |
|---|---|---|
| Relative links + duplicate handbook IDs | `node scripts/check_repo.mjs` | **PASS** — 416 Markdown files, **7676** relative links checked, 1375 Mermaid blocks, 323 distinct body IDs, 254 body ID definitions, **0 broken links, 0 duplicates** (0 broken links in the 4 owned files and this report) |
| Mermaid parse | `node scripts/validate-mermaid.mjs` | **PASS** — **1375** blocks in 277 files, **0 parse failures**; owned 4 = 21 blocks (`flowchart` 11, `sequenceDiagram` 5, `stateDiagram-v2` 5), 0 `<br/>`, 0 non-ASCII characters inside blocks |
| Level chains | `node scripts/validate-level-chains.mjs` | **PASS** — 41 files, 1548 requirement rows, 1618 chain rows, 251 Mermaid blocks, **0 errors** |
| Forbidden exact-token scan | Standalone case-insensitive word-boundary check and uppercase substring check using `String.fromCharCode(75,80,73,84)` (as in [validate-ui.mjs](../../../ui/tests/validate-ui.mjs)) across the 4 owned files | **0 standalone forbidden hits**. Uppercase substring occurs 10× (D3 domain) + 2× (D3 web-evidence) + 2× (this report) **exclusively inside `COCKPIT`/`HPC-COCKPIT`**, explicitly allowed by the protocol; 0 in D4 files |
| Local-only links | Scan for `.opencode/`, `.specify/`, `Task.md`, `SPEC_KIT_V_MODEL_PLAYBOOK.md` in Markdown links | **0 hits** in the 4 owned files |
| Standards / numeric marking | Manual + regex audit | 0 `0x29 SecurityAccess`; 0 `ISO/PAS 21448` used as governing (1 withdrawn-PAS historical reference in D3 web-evidence); unsourced numeric values marked *(illustrative)* / *(assumption)* or tied to a cited URL |

---

## 7. Verdict

**PASS WITH NOTES** — all 51 canonical IDs (22 D3 + 29 D4), 24 use cases, 85 requirement rows across all 8 mandatory types, both complete DOM→SYS.1→HAZ→SYS.2→HWE→SWE.1–SWE.4 chains with `**Status**: Approved` gates and `**Implements**:` directives, working concepts, function/module designs, Reality Cross-Checks and dated References are present and internally consistent with their web-evidence ledgers. All 14 findings (5 High, 7 Medium, 2 Low) were fixed directly in the four owned files; Mermaid, link, level-chain and forbidden-token gates pass cleanly. Notes are the OEM calibration items and out-of-scope cross-layer drift listed in §5, which the main agent must carry into the global gate.
