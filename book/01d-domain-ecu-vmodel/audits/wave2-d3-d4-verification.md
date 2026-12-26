# Wave 2 Independent Peer Cross-Verification — D3 (ADAS/ADS) and D4 (Body/Comfort/Lighting)

**Verdict:** 45 Wave A dossiers audited; 21 material gaps fixed directly in owned files; 6 verification items clean; 8 residual items handed to the main agent / OEM calibration. No commits, pushes or merges.

**Audit date / baseline:** 2026-12-27 against the 2026-12-26 standards baseline in [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) §4.

---

## 1. Scope

| Item | Boundary |
|---|---|
| Ownership | Independent peer cross-verifier for Wave A D3 (A09–A12) and D4 (A13–A18) only. |
| Editable set | The 45 Wave A dossiers listed in [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md) §"Wave A agent assignments": 19 `ecu-ad-*.md` and 26 `ecu-bd-*.md`. |
| Excluded from edits | Wave B new-ID files `ecu-ad-dssad.md`, `ecu-ad-odd.md`, `ecu-ad-gnss.md`, `ecu-bd-ags.md`, the 24 pre-Wave-A dossiers, both audit inputs, `COVERAGE_MANIFEST.md`, and every other directory. |
| Exclusive output | This report, `wave2-d3-d4-verification.md`. |
| Reference inputs | [agent brief](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md), [coverage manifest](../ecus/COVERAGE_MANIFEST.md), [legacy-vs-V-Model coverage audit](./legacy-vs-vmodel-coverage-audit.md), [vehicle-level failure-point audit](./vehicle-level-failure-point-audit.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [D4 web evidence](../web-evidence/04-body-comfort-lighting.md), [153-ID canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). |
| Web verification attempt | Three `websearch` calls (ISO 23150:2026; UN R152 Supp.6 / UN R157 Rev.1; ISO 23150) all returned HTTP 429; `ctx_index` fallback on `iso.org` URLs returned HTTP 403 and on `eur-lex.europa.eu` returned 0 readable chunks. Primary-source 2026-12-26 facts were therefore cross-checked against the repository's already-retrieved web-evidence corpus (real URLs cited in Section 4), not newly fetched live pages. Live re-fetch is retained in Section 7 as a residual item. |
| Guardrails | Quoted ASCII Mermaid labels only (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`); zero forbidden exact-token organisation/vendor names (`cockpit` allowed); no local-only links; valid relative links; no commits/pushes/merges. |

**Finding count:** 12 findings — 4 material defects fixed (W2D3D4-01..04), 7 verification passes (W2D3D4-05..11), 1 residual harmonisation item (W2D3D4-12). **Fixes applied:** 21 dossier edits across 21 files (13 D3 boundary bullets, 2 D4 RLS handoff corrections spanning 8 edit sites and 2 new cross-check bullets, 1 Mermaid ASCII label correction, 5 D4 SOTIF bullets).

---

## 2. Canonical ID coverage

All 45 Wave A D3+D4 canonical IDs from [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md) §"Wave A agent assignments" exist and carry the exact canonical ID and canonical name from the [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).

| Group | Agents | Canonical IDs / files | Lines (min–max, total) | Mermaid blocks (min–max, total) |
|---|---|---|---:|---:|
| D3 | A09–A12 | 19 / 19 | 609–821, 12,398 | 16–24, 364 |
| D4 | A13–A18 | 26 / 26 | 533–811, 17,289 | 13–20, 418 |
| **Total** | **10** | **45 / 45** | **533–821, 29,687** | **13–24, 782** |

- D3: `ECU-AD-LKA`, `ACC`, `BSM`, `PA`, `LID`, `V2X`, `SVC`, `TSR`, `CA`, `FR`, `NV`, `ADS`, `SF`, `PLN`, `CTRL`, `CAM-F`, `CAM-R`, `USS`, `MAP`.
- D4: `ECU-BD-HVAC`, `SEAT`, `SRF`, `PTG`, `SG`, `IL`, `DOOR`, `WIPER`, `LCM`, `DCM-FL/FR/RL/RR`, `SCM-D/P/R`, `AMB`, `HLD-R`, `CLIM-Z`, `RLS`, `MIRROR`, `HORN`, `AQ`, `COL`, `KICK`, `SUNSH`.
- **Virtual/functional superset vs production packaging:** all 45 dossiers distinguish a canonical logical/virtual function from physical production packaging. A09 five dossiers (`ecu-ad-lka.md`, `ecu-ad-acc.md`, `ecu-ad-bsm.md`, `ecu-ad-pa.md`, `ecu-ad-lid.md`) explicitly state they are functional/virtual anchors on `HPC-ADAS` rather than 22 separate metal ECUs, and `ecu-ad-lid.md` splits the supplier `G5` sensor-rim SEooC from the `HPC-ADAS` packetisation vECU partition. D4 dossiers consistently state that high-current drivers, H-bridges, pinch-strip acquisition and LIN I/O stay in local edge nodes / `ZCU-*` islands rather than a single metal ECU per canonical ID ([legacy-vs-V-Model coverage audit](./legacy-vs-vmodel-coverage-audit.md) G1/G2/G5).
- **ID uniqueness:** zero duplicate `REQ-*`, `DOM-*`, `SYS*`, `HAZ-*`, `HWE-*`, `SWE*`, `ATP-*`, `STP-*`, `ITP-*`, `UTP-*` definitions across the 45 files. This is dossier-local ID hygiene; the cross-layer legacy/canonical namespace divergence documented in [legacy-vs-V-Model coverage audit](./legacy-vs-vmodel-coverage-audit.md) §4.1–4.2 (L-1..L-6, D-1..D-7) remains outside this verifier's ownership.

---

## 3. V-Model/Spec Kit conformance

| Contract item ([agent brief](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) §3–4) | Audited result |
|---|---|
| >=200 lines/ECU (or >=180 for 4–5 ECU batches) | **PASS** — minimum 533 lines across all 45 files. |
| Header, provenance, parent links (`../domains/`, `../web-evidence/`, `../../01c-sdv-zonal-architecture/`, `../../../docs/`) | **PASS** across all 45 files; zero broken relative links in owned files. |
| >=2 `flowchart`, a `stateDiagram-v2`, >=5 Mermaid diagrams/ECU | **PASS** — 13–24 diagrams/ECU, 782 total; all `flowchart` / `sequenceDiagram` / `stateDiagram-v2`; no `<br/>`, no `[*]` inside quotes, no `class` in `stateDiagram-v2`, no `opt` misuse; zero non-ASCII quoted labels after fix W2D3D4-03. |
| >=3 named SWCs, >=4 use cases, all 8 requirement types | **PASS** — every file has >=3 SWCs, >=4 use cases and 8 requirement categories (D3 names `FUN/PRF/SAF/SEC/DI/CFG/IF/ENV`; D4 names `FN/PT/SF/SE/DI/CF/IF/EN`, both covering functional, performance/timing, safety, security, diagnostics, configuration/variant, interface, environmental/EMC/power). |
| Full level chain `DOM`→`SYS.1`→`HAZ`→`SYS.2`→`HWE`→`SWE.1..4` + paired `ATP`/`STP`/`ITP`/`UTP` | **PASS** in all 45 files; `HAZ` used where safety-relevant. |
| `**Status**: Approved` gates and `**Implements**:` directives | **PASS** — every file has both (minimum 5 Approved gates and 2 Implements directives per file). |
| DTC/UDS, `0x27` vs `0x29`, SEooC-FFI/DFA caveats, `## Reality Cross-Check` and `## References` with `accessed 2026-12-26` | **PASS** across all 45 files. |
| MISRA/CERT-oriented C snippet | **PASS** — present in D4 (e.g. `ecu-bd-rls.md`, `ecu-bd-lcm.md`) and D3 vECU batches. |
| Local-only tooling referenced only as plain code (`spec-kit-v-model` v0.7.2, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, `engineering/`) | **PASS** — zero forbidden local-only link targets in owned files. |
| Zero forbidden exact-token organisation/vendor names | **PASS** — `node scripts/check-forbidden-tokens.mjs`: 0 hits across 807 text files; `cockpit` appears only as the allowed canonical/HMI substring. |
| Mermaid parser | **PASS** — `node scripts/validate-mermaid.mjs`: 4,046 blocks in 444 files parse. |

**W2D3D4-12 (residual, Low):** 10 of 19 D3 dossiers (`ecu-ad-v2x.md`, `svc`, `tsr`, `ca`, `fr`, `ctrl`, `cam-f`, `cam-r`, `uss`, `map`) name SWCs as `<CODE>-<Role>` (e.g. `CA-Watchdog`) instead of the brief's example `SWC-<DOM>-<CODE>-<ROLE>` used by the other 9 D3 and all 26 D4 dossiers. The brief states "e.g.", so this does not breach the minimum bar; mass-renaming >40 SWC IDs would destabilise in-flight traceability and is left to the main agent as an editorial harmonisation decision.

---

## 4. 2026 standards reality cross-check

Cross-checked against the repository's 2026-12-26 primary-source corpus ([D3](../web-evidence/03-adas-autonomous-driving.md), [D4](../web-evidence/04-body-comfort-lighting.md)) and brief §4. Live `websearch` returned HTTP 429 and `ctx_index` fetch returned HTTP 403 / empty text; primary URLs below are those actually retrieved and recorded in that corpus.

| Topic | Audited state across D3+D4 | Finding |
|---|---|---|
| ISO 21448:2022 vs withdrawn ISO/PAS 21448:2019 | All 19 D3 dossiers cite ISO 21448:2022; the 5 occurrences of `ISO/PAS 21448:2019` (A09 batch) explicitly say **withdrawn**; ed. 2 tracked as ISO/WD 21448. D4 dossiers with safety-relevant inference cite ISO 21448:2022; 5 exceptions fixed under W2D3D4-04. | W2D3D4-05 **PASS**; W2D3D4-04 **FIXED** |
| ISO 23150:2026 series vs withdrawn 2021/2023 | 11 D3 files mention ISO 23150:2023, all explicitly marked **withdrawn** and replaced by ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026; logical/semantic scope (raw GMSL/FPD-Link explicitly outside); AUTOSAR AP `ara::adi::sensoritf` binding. | W2D3D4-06 **PASS** |
| UN R152 Supp.6 / UN R157 Rev.1 | Every R152 Supplement 6 reference (ECE/TRANS/WP.29/2026/84, paras 5.4.4.1–5.4.4.3) is qualified as adopted June 2026 with **entry into force pending**; no dossier claims it is in force. UN R157 Rev.1 ALKS MRM (aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`) is consistently bounded to ALKS ODD. | W2D3D4-07 **PASS** |
| Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM | 6 D3 dossiers already stated the distinction; **13 omitted it** in `## Reality Cross-Check` while still citing G2/G4 and UN R157. Fixed by adding a domain-appropriate bullet to each stating production L2+ is ASIL-D fail-silent without redundancy and dual-compute L3/L4 fail-operational MRM is forward-looking pending OEM homologation. | W2D3D4-01 **FIXED** |
| UN R48 Annex 13 2 s ON / 5–300 s OFF / 7,000 lx ADB | Correct in `ecu-bd-lcm.md`, `ecu-bd-hld-r.md`, `ecu-bd-rls.md`, `ecu-bd-il.md`; separated from the 20 ms / 100 ms *(illustrative)* E2E control-plane cycle; >2,000 lm UN R45 washer interlock, 90 ± 30/min indicators, <=1 s ON / <=1.5 s extinction, ESS 4.0 ± 1.0 Hz >50 km/h, SAE J3069 <=2.5 s adaptation (~1.1 s measured) all correctly attributed. | W2D3D4-08 **PASS** |
| UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 100 N / 4–200 mm anti-pinch | Correct 4–200 mm, <=100 N and reversal travel in `ecu-bd-dcm-*`, `door`, `srf`, `sunsh`; `ecu-bd-ptg.md` correctly excludes liftgates from FMVSS 118 and applies QC/T 1210-2024 <=50 N strip / <=150 N bottom; all annotated as performance regulations distinct from ISO 26262 ASIL. | W2D3D4-08 **PASS** |
| RLS 60/100 ms vs 1 s conflict | `ecu-bd-rls.md` explicitly marks the 20 ms/60 ms vs 100 ms/1 s conflict **unresolved** and configurable; consumers `ecu-bd-lcm.md` and `ecu-bd-wiper.md` previously hardcoded 1 s → fixed. | W2D3D4-02 **FIXED**; W2D3D4-09 **PASS** |
| µA parked-current | All 26 D4 dossiers state a parked/quiescent budget (µA per 12 V ECU sourced <100 µA, LV 124 E-19 <=0.1 mA averaged over 12 h at `T <= 40 °C`, or equivalent mA ZCU allocation) and flag the mA vs µA tension; no unmarked regulatory claim. | W2D3D4-10 **PASS** |
| UDSonLIN `0x3C`/`0x3D`, `0x27` vs `0x29` | All 26 D4 dossiers cite `0x3C` master request / `0x3D` slave response (classic checksum on diagnostic frames, NAD `0x00` go-to-sleep) and explicitly distinguish `0x27` SecurityAccess from `0x29` Authentication per ISO 14229-1:2026; all 19 D3 dossiers distinguish `0x27` vs `0x29`. | W2D3D4-10 **PASS** |
| Unmarked illustrative numbers | Requirement-row sweep found 1 borderline entry (`ecu-bd-amb.md:114`, 12 V / 24 V supply variant coding) with no quantitative threshold; all engineering thresholds in requirements are *(illustrative)*, *(assumption)*, *[normative]* or tied to a cited URL. | W2D3D4-11 **PASS** |

**Primary sources cited in the 2026-12-26 corpus (accessed 2026-12-26):** ISO 21448:2022 `https://www.iso.org/standard/77490.html`; ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87963.html` · `https://www.iso.org/standard/87964.html` · `https://www.iso.org/standard/87965.html` · `https://www.iso.org/standard/87966.html` · `https://www.iso.org/standard/87976.html`; UN R157 Rev.1 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`; UN R152 Supp.6 `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`; UN R48 Rev.13 / Regulation (EU) 2026/2595 `https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf` · `https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng`; UN R21 `https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29`; FMVSS 118 `https://www.law.cornell.edu/cfr/text/49/571.118`; NHTSA liftgate interpretation `https://www.nhtsa.gov/interpretations/powerliftgate`; GB 11552-2009 `https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf`; QC/T 1210-2024 `https://www.chinesestandard.net/PDF.aspx/QCT1210-2024`; ISO 14229-7 `https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf`.

---

## 5. Failure-point/handoff gaps

Cross-checked against [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) §3–5 (VLP-002, VLP-008, VLP-009, VLP-017, VLP-018) and §4 handoff matrix.

| Gap ID | Vehicle-level link | Audited dossier evidence | Status |
|---|---|---|---|
| W2D3D4-02 | D7→D4 `ZCU-FL` → `ECU-BD-LCM` / `ECU-BD-WIPER` / `ECU-BD-RLS` handoff (VLP-003-style state disagreement) | `ecu-bd-lcm.md` and `ecu-bd-wiper.md` used the 1 s RLS fault timeout from the BCM baseline even though `ecu-bd-rls.md` carries the unresolved 20 ms/60 ms vs 100 ms/1 s profile. Under the spec 002 profile a 1 s consumer timeout is 16x slower than the sensor's 60 ms supervision and delays fail-to-ON dipped beam / fixed-interval wiping. | **FIXED** — consumer timeouts made profile-dependent with explicit cross-link to `./ecu-bd-rls.md` and `REQ-RLS-CF-002`; both reality cross-checks updated. |
| W2D3D4-01 | D3→D2 MRM path (VLP-002, VLP-017, VLP-018) | 13 D3 dossiers cited UN R157 Rev.1 / G4 without explicitly stating that production L2+ is fail-silent and L3/L4 fail-operational MRM is forward-looking; risk of reader assuming production-proven dual-compute diversity. | **FIXED** — per-domain boundary bullet added to all 13, tying MRM to independent `ECU-AD-CTRL` / `ECU-AD-CA` / `SAFETY-ISLAND` paths and OEM homologation. |
| VLP-008 ASIL decomposition independence | `ECU-AD-CA` + `ECU-CH-CA` | `ecu-ad-ca.md` §Reality Cross-Check explicitly caveats shared GPU/NPU/DDR FFI, OEM assumptions of use and ISO 26262-9:2018 Clause 5.4.9; no redundant-channel independence overclaim. | **PASS** (residual OEM DFA in Section 7) |
| VLP-009 / VLP-018 gPTP and degraded perception | `ECU-AD-SF`, `CAM-F`, `FR`, `LID`, `MAP` | D3 dossiers state the +/-500 ns / 7-hop figure is an AVB target, not a cross-modality capture-skew guarantee; ISO 23150-20 sensor health/calibration/degradation flags and ISO 21448:2022 SOTIF scenario evidence are referenced. | **PASS** (residual per-modality skew calibration in Section 7) |
| RLS / ADB / anti-pinch local FTTI | `ECU-BD-HLD-R`, `LCM`, `DCM-*`, `SRF`, `SUNSH`, `PTG` | Local H-bridge cut-off and reversal loops stay inside the edge node / `ZCU-*` I/O island; 20 ms / 100 ms *(illustrative)* control budgets are separated from UN R48 Annex 13 and UN R21/FMVSS 118 normative performance timers. | **PASS** (residual OEM HARA/bench calibration in Section 7) |
| W2D3D4-03 | Diagram guardrail on `ECU-BD-KICK` | One Mermaid node label contained non-ASCII `µA`, violating the quoted-ASCII label rule. | **FIXED** — changed to `uA` in `ecu-bd-kick.md`. |
| W2D3D4-04 | SOTIF handoff on pinch/defrost functional insufficiencies | `ecu-bd-dcm-fr.md`, `dcm-rl.md`, `dcm-rr.md`, `sunsh.md`, `clim-z.md` lacked the ISO 21448:2022 cross-check present in siblings `dcm-fl`, `door`, `wiper`, `srf`, `ptg`. | **FIXED** — SOTIF bullet added to all 5. |

---

## 6. Direct fixes applied

All edits confined to the 45 owned Wave A D3+D4 dossiers.

| Fix ID | Files edited | Change |
|---|---|---|
| F-01 (`W2D3D4-01`) | `ecu-ad-lka.md`, `acc.md`, `bsm.md`, `pa.md`, `lid.md`, `v2x.md`, `svc.md`, `tsr.md`, `fr.md`, `cam-f.md`, `cam-r.md`, `uss.md`, `map.md` (13) | Added a domain-specific "**Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM**" bullet to `## Reality Cross-Check`, citing UN R157 Rev.1 (`https://unece.org/sites/default/files/2025-06/R157r1e.pdf`, accessed 2026-12-26), marking dual-compute fail-operational MRM forward-looking pending OEM homologation and G2 evidence, and preserving each node's sensor/advisory/ODD-exit boundary. |
| F-02 (`W2D3D4-02`) | `ecu-bd-lcm.md`, `ecu-bd-wiper.md` (2) | Replaced hardcoded 1 s RLS fault/timeout assumptions in `UC-*`, `REQ-*`, SWC calibration, state/sequence Mermaid labels and reality cross-checks with profile-dependent 60 ms or 1 s supervision linked to `./ecu-bd-rls.md` / `REQ-RLS-CF-002`; added a "**RLS timing-profile handoff**" bullet and ledger entry to each dossier. |
| F-03 (`W2D3D4-03`) | `ecu-bd-kick.md` (1) | Mermaid label `SLEEP["Sleep delay and µA sleep controller"]` → `SLEEP["Sleep delay and uA sleep controller"]` (quoted ASCII). |
| F-04 (`W2D3D4-04`) | `ecu-bd-dcm-fr.md`, `dcm-rl.md`, `dcm-rr.md`, `sunsh.md`, `clim-z.md` (5) | Added an "**ISO 21448:2022 SOTIF**" reality bullet for bump-vs-pinch / sunshade sensor inference / defrost-fog inference, citing `https://www.iso.org/standard/77490.html` (accessed 2026-12-26) and distinguishing performance limits from ASIL assignments. |

**Validation after fixes:**

- `node scripts/check_repo.mjs`: 3 broken links reported, **all transient in other agents' in-flight files** (`audits/README.md:35..37` pointing to `./wave2-d1-d2-verification.md`, `./wave2-d3-d4-verification.md`, `./wave2-d5-d8-verification.md`). The link to this report now resolves; zero broken links in the 45 owned files. No duplicate body ID definitions (323 distinct seen, 254 definitions).
- `node scripts/validate-mermaid.mjs`: **PASS** — 4,046 Mermaid blocks in 444 files parse.
- `node scripts/check-forbidden-tokens.mjs`: **PASS** — 0 forbidden hits across 807 text files.
- Additional guardrail sweep on the 45 owned files: 0 non-ASCII / `<br/>` / `[*]`-in-quotes Mermaid labels; 0 local-only link targets; 0 broken relative links.

---

## 7. Residual calibration ledger

Items outside this verifier's edit ownership or requiring OEM/authority evidence; none blocks the Wave A D3+D4 dossier bar.

| ID | Item | Owner / closure evidence |
|---|---|---|
| R-01 | Live re-fetch of primary standards URLs blocked this audit (3 `websearch` HTTP 429; `ctx_index` 403 / 0 chunks). 2026-12-26 corpus citations were used verbatim. | Main agent / next online run: re-verify ISO 23150:2026 part numbers, UN R152 Supp.6 entry-into-force date and UN R48 Annex 13 clause numbering against live UNECE/ISO/EUR-Lex text. |
| R-02 | RLS timing-profile conflict (20 ms / 60 ms vs 100 ms / 1 s) remains **unresolved** by design; consumers now track the coded profile. | OEM timing specification + both-profile HIL sweep across `ECU-BD-RLS`, `ECU-BD-LCM`, `ECU-BD-WIPER` and UN R48 Annex 13 dwell timers. |
| R-03 | SWC ID convention divergence in 10 D3 dossiers (`<CODE>-<Role>` vs `SWC-<DOM>-<CODE>-<ROLE>`). | Main agent editorial decision; avoid renaming until Wave B integration stabilises traceability (W2D3D4-12). |
| R-04 | `audits/README.md:35..37` links to three Wave 2 verification reports; this report closes `./wave2-d3-d4-verification.md`, the other two are in-flight peer outputs. | Main agent after peer agents finish (`check_repo.mjs` transient errors ignored per task instruction). |
| R-05 | L3/L4 dual-compute fail-operational MRM remains forward-looking; no series vehicle in the cited public evidence demonstrates the full claim. | OEM homologation basis (UN R157 Rev.1 ALKS ODD, ISO 34503:2023 ODD taxonomy, ISO 34505:2025 scenarios), ASIL-D decomposition tuples and shared-HPC FFI/DFA evidence (G2, VLP-007, VLP-017, VLP-018). |
| R-06 | All ASIL, FTTI/EOTTI, cycle, latency, power, µA sleep, DTC/DID/RID and isolation numbers not tied to a cited clause are *(illustrative)* / *(assumption)*. | OEM HARA, SOTIF, TARA, timing/thermal validation and UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 / UN R48 bench witnesses; line-by-line production calibration ledger in each dossier's `## Reality Cross-Check`. |
| R-07 | ISO 21448:2022 SOTIF cross-check still absent in 4 QM/comfort or seat-occupancy D4 dossiers (`ecu-bd-scm-d.md`, `scm-p.md`, `scm-r.md`, `ecu-bd-kick.md`) where SOTIF applicability depends on OEM hazard classification. | OEM SOTIF scoping decision on rear-seat fold/occupancy misclassification and kick false-open theft (convenience, not necessarily a safety hazard). |
| R-08 | Cross-layer traceability loss documented in [legacy-vs-V-Model coverage audit](./legacy-vs-vmodel-coverage-audit.md) §4.1–4.2 (L-1..L-6, D-1..D-7, S-1..S-11) and domain-level SWC inventory divergence (01c D4 vs 01d D4). | Main agent integration pass on `ecus/README.md`, `specs/README.md`, `COVERAGE_MANIFEST.md` and domain tables; outside this verifier's edit ownership. |
