# Wave 2 Independent Peer Verification — D1 Powertrain & D2 Chassis/Braking Wave A Dossiers

**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Role:** independent peer cross-verifier · **Evidence date:** 2026-12-26
**Exclusive audit output:** [wave2-d1-d2-verification.md](./wave2-d1-d2-verification.md)
**Inputs:** [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md), [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md), [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md), [legacy-vs-vmodel-coverage-audit.md](./legacy-vs-vmodel-coverage-audit.md)
**Edit scope:** only the 36 Wave A `ecu-pt-*.md` and `ecu-ch-*.md` dossiers assigned in `COVERAGE_MANIFEST.md` §Wave A agent assignments (A01–A08); Wave B new-ID files (`ecu-pt-fcu.md`, `ecu-ch-hydf.md`, `ecu-ch-sbw.md`), `research/`, and all other directories untouched. No commits, pushes or merges.

**Headline result:** **18 findings** across 36 dossiers — **9 material gap classes fixed directly** (70 targeted edits across the 36 owned files), **5 conformance checks passed**, and **4 residual calibration / cross-domain items** recorded for OEM or main-agent closure.

---

## 1. Scope

Independent verification of the Wave A D1 (`ECU-PT-*`) and D2 (`ECU-CH-*`) per-ECU V-cycle dossiers against the mandatory dossier contract, repository guardrails, 2026 standards baseline and vehicle-level failure-point register.

- **In scope:** 36 dossiers (23,367 lines total; 370–831 lines each, mean 649), 622 Mermaid blocks (`flowchart` 401, `sequenceDiagram` 131, `stateDiagram-v2` 90).
- **Check families (11):** canonical ID coverage; required sections; >=3 named SWCs and >=5 Mermaid diagrams per ECU; all 8 requirement types; `**Status**: Approved` gates and `**Implements**:` directives; full `DOM`→`SWE.4` chain with paired `ATP`/`STP`/`ITP`/`UTP`; `0x27` SecurityAccess vs `0x29` Authentication; E2E profile payload budgets; 2026 standards currency; unmarked numeric thresholds; relative links, forbidden exact-token names and Mermaid guardrails.
- **Targeted failure points (9):** torque arbitration split-brain (`VLP-001`); HVIL / active discharge (`VLP-016`); OBD/OBM/IUPR UN R180 Annex 5 ownership; BBW redundant ETBS 8+1 reserve and 60 s <= 20 km/h; ESC UN R13-H 02 Annex 9 Part A (not Annex 4); ABS Annex 6; pyro in dual-µC ACU; E2E profile payload budgets; RWS 113 ms combined FTT.
- **Out of scope:** Wave B new-ID dossiers, other domains (D3–D8), legacy `ecus/` and `specs/` README edits owned by the main agent, and vehicle-level architecture sign-off.

## 2. Canonical ID coverage

All 36 Wave A files map 1:1 to [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D1/D2 entries and match the [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md) assignment table with no stray or duplicate canonical IDs.

| Group | Agents | Wave A canonical IDs | Dossiers | Pre-Wave-A in same domain | Wave B new IDs (out of scope) |
|---|---|---|---:|---|---|
| D1 powertrain | A01–A04 | `ECU-PT-TCM`, `PCM`, `HCU`, `TC`, `FIC`, `EGR`, `TMS`, `SSS`, `VCU`, `SCR`, `AEX`, `AWD`, `ISG`, `CMU`, `HV-JB`, `FUEL`, `EAXLE` | 17 | `ECU-PT-BMS`, `ECM`, `MCU` | `ECU-PT-FCU` |
| D2 chassis | A05–A08 | `ECU-CH-ABS`, `TCS`, `SRS`, `ASUS`, `CA`, `HSA`, `EPB`, `RWS`, `ARS`, `TPMS`, `VDC`, `SCM`, `EBCM`, `PED`, `BBW-RED`, `CAMB`, `CDC`, `CRASH`, `PED-PROT` | 19 | `ECU-CH-BBW`, `EPS`, `ESC` | `ECU-CH-HYDF` (`ecu-ch-hydf.md`), `ECU-CH-SBW` |

Coverage verdict: **PASS (36/36)**. Every dossier carries the canonical ID and canonical name in its header, parent links to `../domains/`, `../web-evidence/`, `../../01c-sdv-zonal-architecture/ecu-master-catalogue.md` and `../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, and a `## Reality Cross-Check` plus `## References` section with `accessed 2026-12-26` evidence. Minimum-size gate (>=200 lines/ECU; >=180 lines/ECU for 4–5 ECU batches) passes with wide margin (minimum 370 lines in `ecu-ch-ped-prot.md`).

## 3. V-Model / Spec Kit conformance

| Gate | Baseline check | Result |
|---|---|---|
| Working concept + architecture | >=2 `flowchart` diagrams, boundary context, interface inventory, `stateDiagram-v2` operating modes | PASS — all 36 |
| SWC inventory | >=3 named SWCs with ID, responsibility, CP/AP partition, signal/service contract, decision + fail-safe branch and sequence diagrams | PASS — 4–5 SWCs per dossier, 622 Mermaid blocks total |
| Requirement types | functional, performance/timing, safety, security, diagnostics (DTC/UDS), configuration/variant, interface, environmental/EMC/power | PASS — all 8 groups in all 36 |
| Level chain | `DOM`, `SYS.1`, `HAZ` (safety-relevant), `SYS.2`, `HWE`, `SWE.1`..`SWE.4` + paired `ATP`/`STP`/`ITP`/`UTP` | PASS — all 36 |
| Approved gates | `**Status**: Approved` on level-chain gates | PASS — all 36 (10–42 occurrences/file) |
| `**Implements**:` directives | Named requirement/design IDs, not bare headings | **GAP FIXED** in `ecu-pt-hv-jb.md`, `ecu-pt-fuel.md`, `ecu-pt-eaxle.md` (previously 0 directives despite Approved gates); all other 33 already passed |
| UDS `0x27` vs `0x29` | ISO 14229-1:2026 SecurityAccess distinct from Authentication | **GAP FIXED** in `ecu-pt-pcm.md` (2 Mermaid labels called both generic "authentication"); all other 35 passed |
| Mermaid guardrail | Only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; quoted ASCII labels; no `<br/>`, `class` in state diagrams | **GAP FIXED** in `ecu-ch-srs.md` (4 lines with non-ASCII `±` inside labels); final 622/622 blocks conform |
| Relative links | All relative links resolve; no local-only Markdown links | PASS — 0 broken relative links; `.opencode/`, `.specify/`, `Task.md` and `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` appear only as plain code (permitted) |
| Forbidden tokens | Zero exact-token forbidden proprietary organisation/vendor names | PASS — 0 hits |

### Targeted technical conformance checks

1. **Torque arbitration (`VLP-001`):** VCU, PCM, HCU, TCM, AWD, EAXLE and ISG define ESC-priority and fast/slow torque gates, but `ecu-pt-vcu.md` omitted the divergent `HPC-CENTRAL`/`HPC-ADAS` request and stale `ALG-SDV-003` priority-table branch. **Fixed** with `REQ-PT-VCU-SAF-006` and a vehicle-level handoff bullet.
2. **HVIL / active discharge (`VLP-016`):** `ecu-pt-hv-jb.md` is comprehensive (HVIL source/window, contactor weld, pyrofuse, active discharge, 12 V hold-up); `ecu-pt-isg.md` and `ecu-pt-cmu.md` pass; `ecu-pt-eaxle.md` had **0** HVIL mentions and `ecu-pt-hcu.md` had **0** HVIL or active-discharge mentions. **Fixed** with explicit handed-off failure points (torque zero / STO-ASC on HVIL open or discharge-confirm loss; crash isolation independent of HCU/EAXLE software).
3. **OBD/OBM/IUPR UN R180 Annex 5 ownership:** `ecu-pt-egr.md` and `ecu-pt-scr.md` already stated the homologated-emissions-ECU ownership split and UN R180 Annex 5 EEEDWS warning/inducement boundary; `ecu-pt-pcm.md`, `tc.md`, `fic.md`, `aex.md`, `fuel.md`, `tcm.md` covered §7.8/MIL/IUPR but omitted Annex 5 ownership. **Fixed** in all six, including the Supplement 1 ADS-warning delivery clause and explicit prohibition on zonal actuator inducement.
4. **BBW redundant ETBS 8+1 reserve and 60 s <= 20 km/h:** PASS in `ecu-ch-bbw-red.md` (`REQ-BBR-PERF-003`: first Type-0 actuation, eight full actuations >= 8.0 s with >= 5.0 s interval, ninth >= 2.44 m/s² secondary; `REQ-BBR-FUN-003`: red, acoustic <= 60 s after red, progressive reduction <= 20 km/h within 60 s after acoustic), corroborated by `ecu-ch-ebcm.md`, `ecu-ch-epb.md` and `ecu-ch-ped.md`.
5. **ESC UN R13-H 02 Annex 9 Part A (NOT Annex 4) and ABS Annex 6:** PASS. `ecu-ch-abs.md` explicitly states "Annex 6 ... authoritative ABS source, not Annex 4 or Annex 9"; `ecu-ch-tcs.md`, `ca.md`, `vdc.md`, `ebcm.md` cite Annex 9 Part A for ESC. All "Annex 4" occurrences in owned D2 files correctly refer to UN R79 Annex 4 (ASE) or UN R13-H 02 ETBS Annex 4 Part B, never to ESC.
6. **Pyro in dual-µC ACU:** PASS in `ecu-ch-srs.md`, `ecu-ch-crash.md`, `ecu-ch-ped-prot.md` (main + safety µC AND gate, safing FETs, independent 18 V rails, 100–200 ms fire capacitor, 49 CFR 563.5 EDR timing; no fire decision off-board).
7. **RWS 113 ms combined FTT:** PASS in `ecu-ch-rws.md` (13 ms actuator FTT + 100 ms ESP FTT = 113 ms, 29 occurrences) and consistent with `ecu-ch-vdc.md` (`REQ-VDC-PERF-003`).
8. **E2E profile payload budgets:** D2 dossiers already documented P04 12-byte header (52 user bytes in a 64-byte CAN FD PDU before SecOC), P05 3-byte overhead (61 user bytes, 5 bytes in 8-byte Classic CAN), and P04 forbidden on 8-byte frames. **Gap fixed** in all 17 D1 dossiers, which selected P04/P11 by payload without stating byte budgets: P04 12 bytes, P11 2 bytes (6 user bytes in an 8-byte frame), P05 3 bytes (5 user bytes), plus `MaxDeltaCounter`/timeout requirement (`VLP-012`).

## 4. 2026 standards reality cross-check

| 2026 baseline item | Verified status in owned dossiers | Action |
|---|---|---|
| AUTOSAR R26-11 (published 2026-12-01), R24-11 public PDFs as stable interface archive | **Gap:** 32/36 dossiers had no R26-11 currency anchor; A07 files already declared `R26-11/R24-11` | **Fixed** — harmonized 2026 baseline + R26-11 toolchain-qualification caveat added to Reality Cross-Check in all 36 dossiers |
| ISO 14229-1:2026 (`0x27` SecurityAccess vs `0x29` Authentication) | 35/36 exact; 2 ambiguous Mermaid labels in `ecu-pt-pcm.md` | **Fixed** |
| UN R13-H 02 series (EU 2026/502, ETBS; ESC Annex 9 Part A; ABS Annex 6) | Correct in ABS/TCS/CA/VDC/EBCM/BBW-RED/EPB/PED | No change |
| UN R180 (OBM/EEEDWS) Annex 5 + Supplement 1 (WP.29/2026/157) | EGR/SCR complete; six other emissions D1 files omitted Annex 5 | **Fixed** in PCM/TCM/TC/FIC/AEX/FUEL |
| ISO 21448:2022 (SOTIF), UN R155 [2025/5], UN R156 01 series (in force 2026-06-04), ISO 26262-9:2018 Cl. 5.4.9/Table 1 | Present and consistently anchored in all 36 | No change |
| Unmarked illustrative numbers | Task-cycle, debounce and calibration values in tables/diagram labels lacked inline markers | **Fixed** — explicit guardrail in all 36: every unmarked task-cycle, timing, threshold or calibration number is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration |

### Web-verified primary sources retrieved for this verification

1. UNECE — UN Regulation No. 13-H (02 series, EU 2026/502) [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) and [consolidated PDF](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502): §5.2.24.7 yellow warning, §5.2.24.16.1 low-energy emergency function (speed <= 20 km/h within 60 s of acoustic warning), Annex 4 Part B 1.2.1 (8 full actuations then 9th secondary braking), Annex 9 Part A (ESC, 2.2.2 < 20 km/h exclusion) and Annex 6 (ABS) — accessed 2026-12-26.
2. UNECE — [UN R13-H Rev.3 Annex 9 Part A](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf): §5.2.24 ESC equipment/test requirements in Part A of Annex 9; ABS verification in Annex 6 — accessed 2026-12-26.
3. UNECE — [Proposal for Supplement 1 to UN R180 (ECE/TRANS/WP.29/2026/157)](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf): Annex 5 vehicle-user warnings and inducement methods of the EEEDWS, including warning signals to an active ADS; [proposal for UN R180 (ECE/TRANS/WP.29/2026/37)](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) §7.2/§7.8/§7.9 OBM data — accessed 2026-12-26.
4. AUTOSAR — [E2E Protocol Specification R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf): Profile 4 control fields (16-bit length/counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), Profile 5 (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), Profile 11 (8-bit CRC, 4-bit counter, 16-bit or 12-bit Data ID); [AUTOSAR R26-11 release announcement](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) — accessed 2026-12-26.

*Websearch quota note:* two initial `websearch` calls returned HTTP 429; [ECE/TRANS/WP.29/2026/37](https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf) was staged with `ctx_index` as fallback, and four subsequent `websearch` calls succeeded with the primary sources above.

## 5. Failure-point / handoff gaps

Cross-check against [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) §3–§6 and [legacy-vs-vmodel-coverage-audit.md](./legacy-vs-vmodel-coverage-audit.md) §4:

| Register / gap | D1/D2 owner dossiers | Status after direct fixes |
|---|---|---|
| `VLP-001` cross-ECU torque arbitration split-brain | `ecu-pt-vcu.md`, `ecu-pt-pcm.md`, `ecu-pt-hcu.md`, `ecu-pt-awd.md`, `ecu-pt-eaxle.md` | **Closed at VCU requirement level** (`REQ-PT-VCU-SAF-006`); cross-domain HPC arbitration table ownership still requires main-agent sign-off |
| `VLP-002` braking/propulsion handoff drop | `ecu-pt-vcu.md`, `ecu-ch-ebcm.md`, `ecu-ch-bbw-red.md` | Evidenced; direct ASIL-D channel vs SOME/IP supervision declared |
| `VLP-008`, `VLP-025` ASIL decomposition independence / ground return | `ecu-ch-bbw-red.md`, `ecu-pt-hv-jb.md` | DFA required (`B(D)+B(D)` only after independent supply/clock/ground proof) — residual calibration |
| `VLP-012` E2E freshness expiry / counter desync | All 17 D1 + 19 D2 | **Hardened** — D1 payload-budget bullet now mandates `MaxDeltaCounter` and timeout; full vehicle-level LV-recovery resync remains `P0-3` |
| `VLP-015` RXSWIN precondition miss | `ecu-pt-pcm.md` (OBM/EEEDWS update), `ecu-ch-ebcm.md`, `ecu-ch-bbw-red.md` | UN R156 01-series RXSWIN gates declared; per-approval register remains with `ECU-SY-OTA`/`UCM` |
| `VLP-016` post-crash HV isolation under degraded 12 V | `ecu-pt-hv-jb.md`, `ecu-pt-eaxle.md`, `ecu-pt-hcu.md`, `ecu-ch-srs.md`, `ecu-ch-crash.md` | **Closed in HV-JB/SRS/CRASH**; EAXLE/HCU HVIL/active-discharge handoff failure points added; capacitor/pyrofuse supply proof remains `P0-5` |
| `VLP-023` thermal/OBM warning-path survivability | `ecu-pt-pcm.md`, `ecu-pt-scr.md`, `ecu-pt-cmu.md`, `ecu-ch-crash.md` | Annex 5 EEEDWS ownership added to PCM; egress HMI path via `HPC-CENTRAL` remains `P0-5` |
| `VLP-024` thermal loop arbitration starvation | `ecu-pt-tms.md`, `ecu-pt-eaxle.md`, `ecu-pt-hcu.md` | Local derate fallback declared; dual coolant pump for fast-charge duty remains `P2-2` |
| `L-1`..`L-4` legacy-to-canonical SWC/REQ traceability loss | All 36 | Legacy `ecus/` 12 packages / 43 SWCs are a pre-canonical namespace; no duplicate competing packages created; canonical SWC IDs are self-contained (main agent owns README crosswalk) |

## 6. Direct fixes applied

All edits were confined to the 36 owned dossiers (70 targeted edits; 622 Mermaid blocks remain parseable).

| # | Finding | Files edited | Exact fix |
|---|---|---|---|
| F-01 | 4 non-ASCII `±` characters inside quoted Mermaid labels (12 replacements file-wide) | `ecu-ch-srs.md` | Replaced `±2 ms` with ASCII `+/-2 ms` |
| F-02 | 2 Mermaid labels conflated `0x27` and `0x29` as generic "authentication" | `ecu-pt-pcm.md` | Relabelled as `0x27 SecurityAccess` and `0x29 Authentication` |
| F-03 | 32/36 dossiers lacked current AUTOSAR R26-11 baseline anchor | All 36 | Added harmonized 2026 baseline + calibration guardrail bullet citing [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) and linking [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) |
| F-04 | Unmarked task-cycle, debounce and calibration numbers | All 36 | Guardrail explicitly marks every unmarked numeric threshold as *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration |
| F-05 | `VLP-001` split-brain torque arbitration branch absent | `ecu-pt-vcu.md` | Added `REQ-PT-VCU-SAF-006` (signed boot-time priority table; ignore divergent SOME/IP accel/decel requests and stale table after zone reset; driver-pedal-only torque under ESC truncation) + Reality Cross-Check bullet |
| F-06 | `VLP-016` HVIL / active-discharge handoff absent in HV hybrid/eAxle coordinators | `ecu-pt-eaxle.md`, `ecu-pt-hcu.md` | Added explicit HVIL/active-discharge consumption, torque-zero/STO-ASC reaction, `AXLE_READY`/`READY_HEV` inhibit, and crash-isolation bypass note |
| F-07 | UN R180 Annex 5 EEEDWS ownership omitted despite §7.8 OBM coverage | `ecu-pt-pcm.md`, `ecu-pt-tc.md`, `ecu-pt-fic.md`, `ecu-pt-aex.md`, `ecu-pt-fuel.md`, `ecu-pt-tcm.md` | Added Annex 5 / Supplement 1 EEEDWS ownership or raw-evidence disclaimer, including ADS warning delivery and prohibition on zonal inducement |
| F-08 | D1 E2E profile-by-payload selection lacked byte budgets and 8-byte-frame constraint | All 17 D1 dossiers | Added P04 12-byte / P11 2-byte / P05 3-byte overhead budget bullet, 64-byte CAN FD and 8-byte Classic CAN/LIN limits, SecOC overhead caveat and `VLP-012` E2E detection-only rule |
| F-09 | `**Status**: Approved` gates without `**Implements**:` directives | `ecu-pt-hv-jb.md`, `ecu-pt-fuel.md`, `ecu-pt-eaxle.md` | Added `**Implements**:` lines citing exact `REQ-PT-*` ID ranges verified against each file |

### Validation of touched files and repository gates

- `node scripts/check_repo.mjs`: **0 broken links in all 36 touched files**; at the time of the final run only `audits/README.md:35–37` reported the three in-flight Wave 2 verification report links, of which this report (`./wave2-d1-d2-verification.md`) now resolves (the remaining two belong to peer agents).
- `node scripts/validate-mermaid.mjs`: **PASS** — 4,046 blocks scanned in 444 files, 0 parse failures (including all 622 blocks in the 36 touched files). An earlier transient failure in another agent's `ecu-en-v2g.md:130` was outside edit scope and subsequently resolved by its owner.
- `node scripts/check-forbidden-tokens.mjs`: **PASS** — 0 forbidden proprietary token hits.
- Dedicated guardrail re-scan of 36 touched files: 0 broken relative links, 0 non-ASCII or unquoted Mermaid labels, 0 `<br/>` tags, 0 `class` inside `stateDiagram-v2`, only allowed diagram types.

## 7. Residual calibration ledger

Items that cannot be closed by D1/D2 dossier edits alone (OEM HARA/TARA, supplier DFA, type-approval or main-agent integration):

| ID | Residual item | Owner | Gate |
|---|---|---|---|
| R-01 | `VLP-001` whole-campaign priority table and alive-age / wrong-image detection for `HPC-CENTRAL` vs `HPC-ADAS` torque authority (`ALG-SDV-003`) | Main agent + D7/D8 owners | `P1-1` before calibration freeze |
| R-02 | `VLP-008` / `VLP-025` physical proof of independent 12 V feeds, ground return straps and reference clocks for `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB`; ASIL decomposition DFA evidence | OEM chassis/HV DFA + `ECU-SY-SAFE` | `P0-1` before architecture sign-off |
| R-03 | `VLP-012` / `VLP-013` vehicle-level SecOC/E2E freshness-value resynchronisation after LV recovery, counter wrap and HSM key rotation; safety-plane queue isolation | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-SY-SAFE` | `P0-3` before architecture sign-off |
| R-04 | `VLP-015` / `VLP-016` / `VLP-023` per-approval RXSWIN DID register, capacitor/pyrofuse-backed crash-to-HV-isolation proof, and independent thermal-runaway egress warning surviving eFuse/HPC loss | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-PT-HV-JB`, `ECU-CH-SRS`, `ECU-PT-CMU`, `ECU-PT-BMS` | `P0-4` / `P0-5` before architecture sign-off |

**Open numeric calibration (illustrative / assumption pending OEM sign-off):** all task cycles (1–50 ms), E2E/SecOC timeouts and `MaxDeltaCounter` windows, torque tolerance bands, ETBS electrical-storage energy and warning thresholds, HVIL loop current/window and contactor weld debounce, 8+1 reserve ageing/cold derate, RWS dual-angle divergence and yaw-rate residual bounds (< 5 deg/s below 50 km/h, < 3 deg/s above 50 km/h), ACU fire-capacitor hold time (100–200 ms), EDR deployment-time accuracy (+/-2 ms), and AUTOSAR R26-11 toolchain qualification.
