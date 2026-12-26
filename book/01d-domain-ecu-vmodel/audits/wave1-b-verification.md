# Wave 1-B — Independent Peer Cross-Verification (D5 / D6)

**Status:** PASS WITH NOTES  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Verifier scope (4 owned files only):** `domains/05-infotainment-connectivity-hmi.md`, `domains/06-energy-charging-thermal.md`, `web-evidence/05-infotainment-connectivity-hmi.md`, `web-evidence/06-energy-charging-thermal.md` plus this report. No other file was edited; no commit, push or merge performed.

---

## 1. Scope & method

Independent skeptical audit of the D5 (Infotainment, Connectivity & HMI) and D6 (Energy, Charging & Thermal) V-Model derivation pages and their paired web-evidence reports against `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/SDV_VMODEL_DEEP_RESEARCH_SCOPE.md`-style guardrails, and the 153-entry canonical baseline `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md`.

Method: (a) full line-by-line read of all four owned files; (b) exact canonical-ID diff against catalogue §6 (18 `ECU-IF-*`) and §7 (16 `ECU-EN-*`), checking all ten per-ID columns; (c) requirement-type, use-case, 8-level chain, `**Status**: Approved` and `Implements`-directive census; (d) reality verification against primary standards via `websearch` (UN R144 Rev.1 Annex 12 Table 11, ISO 15118-20 `[V2G20-1806]`/`[V2G20-1235..1238]`/`[V2G20-2353..2355]`, ISO 5474-4:2025, UN R10 07 series / EUR-Lex 2026/2583, 3GPP TS 23.287 Rel-16 V16.6.0, ISO 6469-3 / UN R100); (e) real Mermaid parser check on all owned blocks plus repository validators; (f) relative-link, local-only-link, forbidden exact-token (standalone case-insensitive vendor token from character codes 75/80/73/84, `cockpit` substring allowed), and numeric-marking scans. Every material gap was fixed directly in the owned file before final validation.

---

## 2. Evidence/coverage ledger with exact counts

| Check | D5 domain | D6 domain | D5 web-evidence | D6 web-evidence |
|---|---:|---:|---:|---:|
| Lines (post-fix) | 579 | 543 | 321 | 330 |
| Canonical IDs in catalogue / present in §6 table | 18 / 18 | 16 / 16 | 18 / 18 listed in §1 | 16 / 16 listed in §1 |
| Per-ID columns complete (role, host, SoC class, stack, SWCs, safety, G1–G5 gates, signals/services, failure modes/DTC) | 10 / 10 x 18 | 10 / 10 x 16 | n/a | n/a |
| `UC-IF-*` / `UC-EN-*` use cases | 12 | 12 | n/a | n/a |
| Requirement rows by all 8 mandatory types | 38 (FR 5, PERF 5, SAF 5, SEC 6, DIAG 4, VAR 4, IF 5, ENV 4) | 32 (FUN 4, PER 4, SAF 4, SEC 4, DIA 4, CFG 4, IF 4, ENV 4) | n/a | n/a |
| 8-level V-Model chain (DOM, SYS.1, SYS.2, HWE, SWE.1–SWE.4) | 8 / 8 | 8 / 8 | n/a | n/a |
| `**Status**: Approved` gates | 26 | 13 | n/a | n/a |
| Explicit `Implements:` directives | 8 (§4.4) | 8 (§4.2) | n/a | n/a |
| Mermaid blocks (all `flowchart` / `sequenceDiagram` / `stateDiagram-v2`) | 7 | 7 | 4 | 4 |
| Relative links / broken | 7 / 0 | 18 / 0 | 15 / 0 | 6 / 0 |
| Local-only links (`.opencode/`, `.specify/`, `Task.md`, playbook) | 0 | 0 | 0 | 0 |
| Unique external URLs | 25 | 22 | 61 | 58 |
| `accessed 2026-12-26` occurrences | 26 | 45 | 67 | 147 |
| Reality-gap ledger rows | 8 Reality Cross-Check rows | 8 Reality Cross-Check rows | 16 (`GAP-D5-01..16`) | 10 (`G-D6-01..10`) |
| `*(illustrative)` / `*(assumption)` tags | 58 / 35 | 115 / 17 | 28 / 7 | 14 / 12 |
| Forbidden exact-token hits (standalone vendor token from char codes 75/80/73/84) | 0 | 0 | 0 | 0 |

Cross-checks: `## Reality Cross-Check` and `## References` present in all four files; every D5 `[R1]`–`[R18]` tag resolves to a numbered reference with `accessed 2026-12-26`; all 22 owned Mermaid blocks are ASCII-only with quoted labels, zero `<br/>`, zero parse errors. Explicit cross-domain handoff contract table added to D5 §5.10; paired HWE/HARA/ARCH/MOD/UTP status gates and `Implements` directives added to both domain pages.

---

## 3. Standards/reality cross-check

| Standard / claim | Verified reality | Verdict on audited files |
|---|---|---|
| eCall: UN R144 Rev.1 + ETSI TS 126 267 + EU 2015/758 (**not** UN R100) | UN R144 Rev.1 Annex 12 Table 11 has exactly **10** MSD elements; ETSI TS 126 267 carries <= 140-byte MSD over in-band voice modem (20 ms speech frames); EU 2025/1871 / UN R144 7.6.1 / 26.7.1 specify 5 + 60 + 5 min where a backup supply is fitted; UN R100 is EV powertrain safety | D5 web-evidence correct; **D5 domain had "eleven MSD element fields", TLS 1.3 as eCall channel, and UN R144 base text only — FIXED** |
| ISO 15118-20 EVCC/SECC roles and TLS 1.2/1.3 split | EVCC is the vehicle TLS client; `[V2G20-1235]/[V2G20-1237]/[V2G20-1264]/[V2G20-2362]` mandate TLS 1.3 + mutual X.509 for `-20` and forbid `-20` over TLS 1.2/plaintext; `-2` uses TLS 1.2; `[V2G20-1806]` EVCC stores >= 2 V2G root CAs, while `[V2G20-2353]/[V2G20-2354]` are **SECC-side** | D6 web-evidence correct (G-D6-01); **D6 domain had SECC root-CA counts misattributed to vehicle, an `EVEC` typo, and OBC-as-SECC sequence messages — FIXED** |
| ISO 15005 / 15008 / 16505 HMI | ISO 15005 dialogue management, ISO 15008 visual legibility (excludes superimposed HUD), ISO 16505 camera-monitor/mirror replacement | D5 web-evidence correct; **ISO 16505 absent from D5 domain — FIXED** |
| A2B topology | Single-main, multi-subordinate **daisy-chain**, 50 Mbps, < 50 us deterministic transport at 48 kHz, 16-bit control/status CRC; NOT a closed ring | D5 web-evidence correct; **D5 domain said "A2B ring" in 5 places and conflated DSP buffering with bus latency — FIXED** |
| ISO 15118-2/20 AC/DC & WPT maturity; V2L vs V2G | WPT standardized (SAE J2954_202408, ISO 5474-4:2025 replacing ISO 19363:2020, IEC 61980) but low-volume; V2L production ~3.6–3.7 kW; V2G standards-ready but interoperability-gated (IEA / PNNL) | D6 web-evidence correct; **D6 domain lacked WPT standard citations, MOD/LOD sensor allocation and V2L/V2G maturity separation — FIXED** |
| 3GPP TS 23.287 Rel-16 C-V2X | ETSI TS 123 287 V16.6.0 = 3GPP TS 23.287 Rel-16 (PC5 NR/LTE sidelink + Uu unicast, out-of-coverage operation) | D5 domain already cited V16.6.0; **D5 web-evidence led with Rel-20 only — Rel-16 anchor added** |
| AUTOSAR AP R24-11 UCM / Firewall / IdsM / VSS-API | UCM signed A/B + rollback, Firewall + IdsM event aggregation, Automotive API Gateway VSS/VISS authorisation, RXSWIN via OBD | D5 web-evidence correct; **D5 domain lacked Firewall/IdsM/VSS-API and RXSWIN DID — FIXED** |
| HV electrical safety / UN R10 07 series | ISO 6469-3:2021 & UN R100: >= 100 Ohm/V DC, >= 500 Ohm/V AC, <= 0.2 J or < 30 V AC / 60 V DC after unmating; UN R10 07 series 30 V/m (20–2000 MHz) + 10 V/m (2000–6000 MHz) for field/ALSE, para 3.1.8 RF statement; EUR-Lex 2026/2583 verified in force | **D6 domain lacked ISO 6469-3 / UN R100 thresholds; D5 domain lacked UN R10 07 series — FIXED; D6 web-evidence UN R10 row qualified by test method** |
| ISO 21448 SOTIF citation | ISO 21448:2022 is the published International Standard; ISO/PAS 21448:2019 is withdrawn | **D5 web-evidence still said `ISO/PAS 21448` — FIXED** |

---

## 4. Gaps found & fixed directly

**`domains/05-infotainment-connectivity-hmi.md` (14 material fixes):**
1. Upgraded `[R12]` to UN R144 Rev.1 and added `[R13]` ETSI TS 126 267, `[R14]` EU 2015/758 + 2025/1871, `[R15]` ISO 16505, `[R16]` AUTOSAR AP R24-11 Firewall/IdsM/Automotive API Gateway, `[R17]` UN R10 07 series, `[R18]` A2B daisy-chain datasheet.
2. Corrected Reality Cross-Check "eleven MSD element fields" to **ten** (Annex 12 Table 11); propagated ten-element, <= 140-byte in-band voice modem and 5 + 60 + 5 min backup power into §1, `UC-IF-007`, `FR-IF-003`, `SAF-IF-005`, `ENV-IF-002`, §5.8 `MOD-IF-ECL-MSD`, Diagram 3, §5.9, §5.10, §6 `ECU-IF-ECL` and §7.
3. Removed `HPC-CENTRAL`/TLS 1.3 dependency from normative eCall in `SEC-IF-001`, Diagram 1, Diagram 3, §5.9 and §6; `HPC-CENTRAL` is now best-effort status only.
4. Replaced all 5 "A2B ring" occurrences with "A2B daisy-chain"; split `< 50 us` A2B bus transport [R18] from `< 10 ms` *(illustrative)* DSP/ducking buffer in `PERF-IF-002`, `IF-IF-002`, §5.9 and §6.
5. Added `SEC-IF-006` for AUTOSAR AP VSS/VISS guest API authorisation and IdsM reporting (`SEC-IF-002` extended with IdsM).
6. Added RXSWIN + integrity-validation-data DID readable via OBD/DoIP/UDS to `DIAG-IF-003` [R6].
7. Added ISO 16505 applicability to §1, §5.10 and Reality Cross-Check.
8. Added UN R10 07-series immunity levels and paragraph 3.1.8 RF statement to `ENV-IF-001` and calibration item 11; marked Wayland compositor as *(assumption)* and split eCall/digital-key HARA vs TARA in §6.
9. Added §4.4 `Implements`-directive table (8 rows with `**Status**: Approved`) and §5.10 cross-domain handoff contracts (5 rows).

**`domains/06-energy-charging-thermal.md` (11 material fixes):**
1. Deleted 3 published leftover editing notes (lines 287, 451, 478: non-ASCII `中止`/`一致` instructions and `valveendstop` fix note); published text and Mermaid now pure ASCII where required.
2. Added §1 normative role split (vehicle EVCC = TLS client; `-20` TLS 1.3 mutual X.509 vs `-2` TLS 1.2; ISO 6469-3 / UN R100; SAE J2954 / ISO 5474-4; V2L vs V2G maturity).
3. Corrected `REQ-EN-SEC-002`: fixed `EVEC` → `EVCC`, applied `[V2G20-1806]`/`[V2G20-2355]` to EVCC and `[V2G20-2353]`/`[V2G20-2354]` explicitly to SECC-side storage, added `[V2G20-867]` sub-CA issuance rule.
4. Corrected `REQ-EN-SAF-003` citation: anti-islanding is regional grid-code, MOD/FOD/LOD is SAE J2954 / ISO 5474-4:2025; ISO 15118-20 is session signalling only.
5. Added ISO 6469-3 / UN R100 isolation and de-energization thresholds plus G1/G4 enforcement to `REQ-EN-SAF-001`, removing HPC/EVCC dependency from HV safety.
6. Clarified EVCC↔SECC roles in `UC-EN-003`, `REQ-EN-PER-003`, `REQ-EN-IF-004`, `REQ-EN-DIA-003`, §5.1, §5.3 fallback node, §5.4 sequence (new external SECC participant), §6 `ECU-EN-ISO15118` and Reality Cross-Check.
7. Separated production V2L from programme-gated V2G in `UC-EN-004`/`005`, `REQ-EN-CFG-002` and §6 `ECU-EN-V2L`; added WPT standards, MOD/FOD/LOD and `lod_alarm` to `UC-EN-006` and §6 `ECU-EN-WPT`.
8. Added §4.2 `Implements`-directive table (8 rows with `**Status**: Approved`).
9. Added 7 new References (ISO 6469-3, UN R100, UN R10 07/EUR-Lex 2026/2583, SAE J2954, ISO 5474-4:2025, CharIN TLS guide, V2L/V2G evidence) and 4 calibration items (6–8).

**`web-evidence/05-infotainment-connectivity-hmi.md` (6 fixes):** added explicit Rel-16 ETSI TS 123 287 V16.6.0 anchor to §1.5, §2 table, CAL-D5-10 and References [12] (keeping Rel-20 as evolution); stated "exactly ten" Annex 12 Table 11 MSD elements in §1.5, GAP-D5-01 and CAL-D5-03; corrected stale `ISO/PAS 21448` → `ISO 21448:2022`; fixed `Securityarchitecture` typo in CAL-D5-14.

**`web-evidence/06-energy-charging-thermal.md` (3 fixes):** qualified UN R10 07 immunity levels by test method (field/ALSE vs BCI/reverberation) with primary UNECE URL; added EVCC = TLS client to G-D6-01; added external `SECC` participant and rerouted ISO 15118 TLS/ChargeParameterDiscovery messages in §7.2 sequence diagram.

---

## 5. Residual calibration/open items for main agent

These are programme/OEM decisions or baseline (01c) issues outside the four owned files; no unverified number was asserted as normative.

1. **Catalogue-level titles/gates (01c, read-only):** `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md` names `ECU-EN-ISO15118` "Charging Station / ISO 15118 Comms" and bundles `ISO 15118-2/-20 TLS 1.3`, and describes A2B as a "ring" in D5 baseline pages. The 01d D5/D6 pages now correct these locally; a future catalogue revision should align the 01c baseline (G-D5-01/05, G-D6-01). `ECU-EN-ISO15118` has no canonical ID for ISO 15118-20/Amd 1:2026 AC DER or MCS services.
2. **OEM HARA/TARA sign-off:** ASIL vs QM split for `ECU-IF-IC`/`HUD`/`DISP`/`CDC`/`ECL`/`TEL`/`DKEY`, `ECU-EN-OBC`/`DCDC`/`BTHERM`/`V2L`/`REGEN`, plus measured FTTI, FFI partition budgets and shared-cache/memory-bandwidth dependent-failure evidence (CAL-D5-01/02/05, D6 §7 items 1–2).
3. **eCall type approval:** confirm UN R144 Rev.1 + ETSI TS 126 267 in-band modem vs NG-eCall IMS, ten MSD fields, 140-byte cap, <= 4 s PSAP delivery and 5 + 60 + 5 min backup supply at temperature extremes (CAL-D5-03/04).
4. **V2L/V2G/WPT variant gates:** separate production V2L from ecosystem-gated V2G (grid-code certification, certified meter, utility/SECC pairing); WPT go/no-go with MOD/FOD/LOD sensor architecture and field-decay timing; solar HV feed decision (D6 §7 items 3, 7–8, 11–13).
5. **Regional RF and EMC:** `ECU-IF-TEL` regional NR/LTE/GNSS SKU matrix, distributed UWB anchor geometry, UN R10 07 paragraph 3.1.8 RF statement and 20 MHz–6 GHz immunity; ISO 16750-2 transients and UN R10 07 charging/export-mode EMC (CAL-D5-09/11/15, D6 §7 item 14).
6. **HV architecture:** 400 V vs 800 V class, DC-link capacitance, 5τ precharge resistor/energy, contactor welded-contact detection, active discharge and isolation trip margin above 100 Ohm/V DC / 500 Ohm/V AC (D6 §7 items 4–6).
7. **Diagnostics/security:** OEM numeric DTC/DID/RID mapping for `DTC-EN-*` and the D5 *(illustrative)* DTCs, `0x29` role bitmap, AP Firewall/IdsM/VSS-VISS allowlist policy and per-zone `ECU-EN-EFUSE` channel map (CAL-D5-13/14/16, D6 §7 item 5).
8. **Repository-wide validation state at audit start:** `node scripts/check_repo.mjs` initially failed on 2 broken links in `book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md:6,18`, and `node scripts/validate-mermaid.mjs` initially failed on 7 Mermaid blocks in `book/01d-domain-ecu-vmodel/ecus/` (`ecu-ad-dms.md`, `ecu-en-ctherm.md`, `ecu-en-dcdc.md`, `ecu-if-hud.md`, `ecu-sy-ota.md`). Those files are outside this verifier's scope; other agents resolved them before the final re-run.

---

## 6. Validation results

Final commands executed from repository root after all fixes:

| Command | Result |
|---|---|
| `node scripts/check_repo.mjs` | **PASS** — 416 Markdown files scanned, 7,676 relative links checked, 1,375 Mermaid blocks, 323 distinct body IDs seen, 254 body ID definitions, 0 broken links, 0 duplicate IDs (counts include concurrent files added by other agents) |
| `node scripts/validate-mermaid.mjs` | **PASS** — 1,375 Mermaid blocks in 277 files, all parse |
| `node scripts/validate-level-chains.mjs` | **PASS** — 41 files, 1,548 requirement rows, 1,618 chain rows, 251 Mermaid blocks, 0 errors |
| Targeted Mermaid parse of 4 owned files | **PASS** — 22/22 blocks parse (10 `flowchart`, 6 `sequenceDiagram`, 6 `stateDiagram-v2`); 0 non-ASCII label lines; 0 `<br/>` |
| Relative / local-only link scan of 4 owned files | **PASS** — 46 relative links checked, 0 broken, 0 local-only target links |
| Forbidden exact-token scan (standalone case-insensitive vendor token from character codes 75/80/73/84; `cockpit` substring allowed) | **PASS** — 0 hits in all 4 owned files and this report |
| Canonical ID / column / requirement / level-chain census | **PASS** — 18/18 D5 and 16/16 D6 IDs with all 10 columns; 12 use cases each; 38 D5 + 32 D6 requirement rows across all 8 types; 8/8 levels, 26 + 13 `**Status**: Approved`, 8 + 8 `Implements:` directives |

---

## 7. Verdict

**PASS WITH NOTES.** All four audited files meet the D5/D6 deliverable contract after the direct fixes in §4: canonical ID coverage, all 8 requirement types, 12 use cases per domain, 8-level V-Model chain with `**Status**: Approved` gates and explicit `Implements` directives, working concept, function/module design, cross-domain handoff contracts, Reality Cross-Check, `accessed 2026-12-26` references, parseable ASCII-only Mermaid, resolving relative links, zero forbidden exact-token hits, and standards-accurate eCall, ISO 15118-20, HMI, A2B, WPT/V2L/V2G, C-V2X Rel-16 and AUTOSAR AP R24-11 claims. Notes are the OEM calibration items and read-only 01c baseline corrections listed in §5.
