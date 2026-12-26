# Wave A4 Independent Cross-Verification — D7/D8 Domains, Vehicle Flows and Global Consistency

**Wave / agent:** Wave C independent cross-verifier C5 (auditor of Wave A4)  
**Date:** 2026-12-26  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4, §6–§7 · [audits/README.md](./README.md) §1  
**Branch:** `research/sdv-zonal-ecu-architecture` · **No commit, push or merge performed.**

---

## 1. Scope & method

**Audited (Wave A4) files — directly editable by this verifier:**

1. [domains/07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) — 14 D7 canonical IDs.
2. [domains/08-safety-cyber-ota-diagnostics.md](../domains/08-safety-cyber-ota-diagnostics.md) — 12 D8 canonical IDs.
3. [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md) — flows (a)–(h), 16 diagrams, cross-flow timing/failure budgets.

**Cross-verified read-only against:** [ecu-master-catalogue.md](../ecu-master-catalogue.md) (153 canonical IDs), [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) (G1–G5 host/gate assignment), [module-application-catalogue.md](../module-application-catalogue.md), [sdv-architecture-overview.md](../sdv-architecture-overview.md), [level-chain.md](../level-chain.md), [README.md](../README.md), [audits/README.md](./README.md), plus [book/03b-networks/level-chain.md](../../03b-networks/level-chain.md), [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md), [book/01b-vehicle-variants/variant-matrix.md](../../01b-vehicle-variants/variant-matrix.md) and [modules/01-zone-io-and-actuation.md](../modules/01-zone-io-and-actuation.md) / [modules/02-power-modes-and-energy-orchestration.md](../modules/02-power-modes-and-energy-orchestration.md) for cross-layer ID and threshold checks.

**Method (skeptical gap hunt, not typo sweep):** (1) machine-checked every D7/D8 canonical ID against a per-ECU row, gate path, component/security/OTA-diagnostic/failure/safe-state coverage, Mermaid type/ASCII/label status, relative-link resolution, requirement-ID existence in `level-chain.md`, numeric-marking discipline and forbidden-token scan; (2) manually reviewed all eight flows for two diagrams each, concrete triggers/conditions/fallbacks/recovery, and consistency of IDs with the catalogue, allocation matrix, level chain and module pages; (3) audited global consistency of the four read-only backbone/hub files against A4 and separated those out-of-scope gaps for the main agent; (4) fixed every material gap inside the three owned files and re-ran all validation gates.

---

## 2. Coverage ledger (26 canonical IDs + 8 flows + global checks)

### 2.1 D7 — 14 / 14 canonical IDs verified after fixes

| Canonical ID | Per-ECU row before / after | Gate path (allocation matrix) | Components / SoC / stack / safety | Security / OTA-diagnostics / failure & safe state | Illustrative marking |
|---|---|---|---|---|---|
| `ZCU-FL` | §3 / §3 + §3.1 | G2 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `ZCU-FR` | §3 / §3 + §3.1 | G2 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `ZCU-RL` | §3 / §3 + §3.1 | G2 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `ZCU-RR` | §3 / §3 + §3.1 | G2 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `HPC-CENTRAL` | §3 / §3 + §3.1 | G3 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `HPC-ADAS` | §3 / §3 + §3.1 | G3 + G4 | Yes | Yes (added §3.1) | Yes |
| `HPC-COCKPIT` | §3 / §3 + §3.1 | G3 (+ G4) | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-CGW` | §3 / §3 + §3.1 | G3 + G4 | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-FW` | §3 / §3 + §3.1 | G3 | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-SW` | §3 / §3 + §3.1 | G3 | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-BGW` | §3 / §3 + §3.1 | G3 | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-TSYNC` | §3 / §3 + §3.1 | G3 | Yes | Yes (added §3.1) | Yes |
| `ECU-NW-DIAG` | §3 / §3 + §3.1 | G3 | Yes | Yes (added §3.1) | Yes |
| `ECU-ZC-REF` | §3 / §3 + §3.1 + §3.2 | G2 | Yes | Yes (added §3.1); baseline-on-`ZCU-FL` explicit | Yes |

### 2.2 D8 — 12 / 12 canonical IDs verified after fixes

| Canonical ID | Per-ECU row before / after | Gate path (allocation matrix) | Components / SoC / stack / safety | Security / OTA-diagnostics / failure & safe state | Illustrative marking |
|---|---|---|---|---|---|
| `ECU-SY-OTA` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-VHM` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-SEC` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-HSM` | §2 / §2 + §2.1 | G3 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-SAFE` | §2 / §2 + §2.1 | G1 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-DCM` | §2 / §2 + §2.1 | G3 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-DEM` | §2 / §2 + §2.1 | G3 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-EDR` | §2 / §2 + §2.1 | G1 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-SOC` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-PKI` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-BOOT` | §2 / §2 + §2.1 | G3 + G4 | Yes | Yes (added §2.1) | Yes |
| `ECU-SY-UCM` | §2 / §2 + §2.1 | G3 | Yes | Yes (added §2.1) | Yes |

### 2.3 Eight vehicle flows — 16 / 16 diagrams verified

| Flow | Diagrams (type / section) | Trigger & conditions | Fallback / safe state | Recovery | ID & level-chain consistency |
|---|---|---|---|---|---|
| (a) Boot / power modes | §3.1 `stateDiagram-v2`, §3.2 `flowchart TD` | PNC / TC10 / authenticated access / timer / crash | False wake ignored, alternate signed or golden slot, `PARK` load shed | 4 ZCU heartbeats + grandmaster + SOME/IP-SD | Yes (`DOM-SDV-001`, `SYS1-SDV-001`, `NFR-SDV-003`) |
| (b) ADAS / MRM | §4.1 `sequenceDiagram`, §4.2 `flowchart TD` | gPTP timestamps, sensor disagreement, fusion timeout | ODD restriction, `ECU-SY-SAFE` direct-channel MRM, EDR latch | Driver ack + sensor/timebase valid | Yes (`SYS2-SDV-002`, `SF-SDV-001`..`003`) |
| (c) Zone failover | §5.1 `sequenceDiagram`, §5.2 `stateDiagram-v2` | 3-miss heartbeat, eFuse trip, bus-off, E2E fail | Safe-default substitution, corner comfort off, ring B FRER; no ASIL-D backbone substitution | Bounded restart + fault-free cycles | Yes (`ALG-SDV-002`, `SF-SDV-001`, `HWE-SDV-002`) |
| (d) OTA rollback | §6.1 `flowchart TD`, §6.2 `sequenceDiagram` | Signed manifest via `ECU-IF-TEL` | Defer on gate fail, active slot untouched, A/B rollback + Dem/EDR | Boot confirmation `<= 120 s` *(illustrative)* | Yes (fixed `ECU-IF-TCU` → `ECU-IF-TEL`) |
| (e) Diagnostics routing | §7.1 `sequenceDiagram`, §7.2 `flowchart TD` | DoIP discovery / `0x0005`/`0x0006` / UDS | NRC `0x33`/`0x34`, read-only, receiver-side `U0140-87` | Authorised session + `0x85 01`/`0x28 01` | Yes (`IF-SDV-003`, `SEC-SDV-003`, `NET-TOPO-014`) |
| (f) Security incident | §8.1 `sequenceDiagram`, §8.2 `flowchart TD` | SecOC replay, spoofed SOME/IP-SD, DoIP flood | VLAN quarantine, diagnostic write lock only; no actuator assertion | Key convergence + backend clearance | Yes (`SEC-SDV-001`..`003`, `SEC-NET-106`) |
| (g) Torque / energy arbitration | §9.1 `flowchart TD`, §9.2 `sequenceDiagram` | Pedal/gear, ADS request, BMS limit, safety inhibit | Zero-torque substitution, `ECU-SY-SAFE` inhibit + HV contactor open | E2E-valid plausible request | Yes (`ALG-SDV-003`, `SF-SDV-002`) |
| (h) Thermal arbitration | §10.1 `flowchart TD`, §10.2 `sequenceDiagram` | Temperature thresholds, OTA headroom query, pump/sensor fault | HV derate, fail-safe pump duty, OTA deferral, Dem/VHM event | Plausible sensors + healthy loop | Yes (`SYS2-SDV-003`, `ALG-SDV-004`) |

A new trigger/condition/fallback/recovery ledger was added as flows §2.1, and variant superset + `ECU-ZC-REF` baseline placement as flows §2.2.

### 2.4 Global checks (read-only files)

| Global artifact | Check | Result |
|---|---|---|
| [level-chain.md](../level-chain.md) | All 41 `*-SDV-*` IDs referenced by A4 files resolve | PASS (0 unknown IDs) |
| `level-chain.md` | `ALG-SDV-002` debounce vs A4 20 ms heartbeat / 3-miss / 60 ms | **GAP G-1** (30 ms in level-chain, modules 01/02 vs 60 ms in A4) — main agent |
| `level-chain.md` | Non-canonical legacy IDs in Reality Cross-Check | **GAP G-2** (`ECU-IVI-CDC`, `ECU-INF-CDC`) — main agent |
| [sdv-architecture-overview.md](../sdv-architecture-overview.md) | Canonical IDs in topology diagram | **GAP G-3** (`ECU-CH-BB-RED` vs canonical `ECU-CH-BBW-RED`) — main agent |
| `sdv-architecture-overview.md` | Power/thermal budgets vs D7 §11 and allocation matrix §3 | **GAP G-4** (ZCU 12–35 W vs D7 6–10 W; HPC-CENTRAL 35–90 W vs 25–45 W; HPC-ADAS 60–150 W vs 60–110 W) — main agent |
| `sdv-architecture-overview.md` | Mermaid label style (quoted ASCII labels) | Note G-5 (uses `<br/>` and unquoted labels; parser passes but differs from A4 style) — main agent |
| [README.md](../README.md) | Relative links, forbidden tokens, G1–G5 statement | PASS (36 links resolve; 0 forbidden standalone tokens) |
| [audits/README.md](./README.md) | Audit contract 7 sections + matrix | PASS contract; 7 matrix links pending sibling audit files (concurrent Wave C) |
| [module-application-catalogue.md](../module-application-catalogue.md) | Canonical ID alignment | Note G-6 (`ECU-DIAG-VHM`, `ECU-INF-NAV`, `ECU-INF-TCU`, `ECU-SAF-SRS`, `ECU-CH`) — main agent |
| [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) | Gate paths for D7/D8 | PASS (all 26 A4 gate rows match §4 of matrix); Note G-7 (`HPC-AD`/`HPC-CE`/`HPC-CK` abbreviations in matrix) |
| [book/01b-vehicle-variants/variant-matrix.md](../../01b-vehicle-variants/variant-matrix.md) | Canonical ID alignment with 153-ID catalogue | Note G-8 (legacy `ECU-ZONE-ZCU`, `ECU-BODY-*`, `ECU-ADAS-DC`, `ECU-IVI-CDC` IDs) — main agent |

---

## 3. Findings

### 3.1 Material gaps found and fixed directly in A4 files

| # | Severity | File / section | Specific gap | Fix applied (see §4) |
|---|---|---|---|---|
| F-01 | High | `domains/07-zonal-gateways-and-hpc.md` §3 | No per-ECU placement gate G1–G5 column for the 14 D7 IDs, violating protocol §4 ("every canonical row ... cites its governing gate(s)") and mismatching `zonal-allocation-matrix.md` §4 | Added `Gate / placement` column with exact matrix gate paths |
| F-02 | High | `domains/07-zonal-gateways-and-hpc.md` §3; §4/§6/§12–15 | Components, security, OTA/diagnostics, failure-mode and safe-state data were split across assembly-level or aggregate tables; no 14-row per-ECU ledger covering all checklist dimensions | Added §3.1 14-row per-ECU ledger with components, security controls, OTA/diagnostics role, failure detection and safe state/recovery |
| F-03 | High | `domains/08-safety-cyber-ota-diagnostics.md` §2 | No per-ECU placement gate G1–G5 column for the 12 D8 IDs | Added `Gate / placement` column matching `zonal-allocation-matrix.md` §4 |
| F-04 | High | `domains/08-safety-cyber-ota-diagnostics.md` §2; §4–5/§11/§13–14 | No per-ECU row combining components, security/safety, OTA/diagnostics role, failure detection and safe state for all 12 D8 IDs | Added §2.1 12-row per-ECU ledger |
| F-05 | High | `domains/07-zonal-gateways-and-hpc.md` §3 derivation note | `ECU-ZC-REF` baseline-on-`ZCU-FL` treatment present in prose but not mapped to variant supersets `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | Expanded derivation note and added §3.2 explicit 14-ID variant superset mapping with `ECU-ZC-REF` software baseline note |
| F-06 | Medium | `domains/08-safety-cyber-ota-diagnostics.md` §2 provenance note | No explicit per-variant superset mapping for the 12 vertical control-plane D8 IDs | Added §2.2 12-ID variant superset mapping |
| F-07 | High | `domains/08-safety-cyber-ota-diagnostics.md` §3 flowchart; §6 state table; `vehicle-flows-and-sequence-diagrams.md` §6.1, §6.2 | 4 occurrences of non-canonical `ECU-IF-TCU` (canonical catalogue ID is `ECU-IF-TEL`) | Replaced all 4 occurrences with `ECU-IF-TEL` |
| F-08 | Medium | `domains/07-zonal-gateways-and-hpc.md` §5 `DoorLockCommand` row | Non-canonical aggregate `ECU-BD-DCM` instead of the four canonical door-module IDs; PEPS source written as `PEPS` without canonical ID | Replaced with `ECU-BD-PEPS` and `ECU-BD-DCM-FL/FR/RL/RR` |
| F-09 | Medium | `domains/07-zonal-gateways-and-hpc.md` §9 | Blanket "ZCU cross-substitution ... not relied upon" appeared to contradict `modules/01-zone-io-and-actuation.md` §zone failover (peer ZCU takes comfort ownership); did not state that only ASIL-D loops are prohibited | Clarified comfort-only peer ZCU reassignment with interlock vs strict prohibition of ASIL-D backbone substitution under G1/G4 |
| F-10 | Medium | `vehicle-flows-and-sequence-diagrams.md` §2 | No consolidated trigger / decision-gate / fallback / recovery ledger for flows (a)–(h), and no explicit variant-superset / `ECU-ZC-REF` baseline statement tying flows to D7/D8 | Added §2.1 8-row flow ledger and §2.2 variant superset & baseline placement rule |

### 3.2 Global consistency gaps for the main agent to fix (READ-ONLY here)

| # | Severity | File / location | Specific gap | Recommended owner action |
|---|---|---|---|---|
| G-1 | High | [level-chain.md](../level-chain.md):25 (`ALG-SDV-002`); also [modules/01-zone-io-and-actuation.md](../modules/01-zone-io-and-actuation.md):166,181 and [modules/02-power-modes-and-energy-orchestration.md](../modules/02-power-modes-and-energy-orchestration.md):163 | Debounce window is **3 missed frames / 30 ms**, while A4 (`domains/07`:111,164,205; `domains/08`:193,197; `vehicle-flows`:45,170,487) consistently uses **20 ms heartbeat × 3 = 60 ms**; both claim `ALG-SDV-002` | Align the single canonical debounce value across backbone, modules and A4 (and state the heartbeat period explicitly if 30 ms is intended) |
| G-2 | Medium | `level-chain.md`:344 | Legacy non-canonical IDs `ECU-IVI-CDC` and `ECU-INF-CDC` in calibration backlog prose | Map to canonical `ECU-IF-CDC` (or label explicitly as legacy pre-canonical identifiers) |
| G-3 | High | [sdv-architecture-overview.md](../sdv-architecture-overview.md):42 | `ECU-CH-BB-RED` is not in the 153-ID catalogue; canonical ID is `ECU-CH-BBW-RED` | Replace with `ECU-CH-BBW-RED` |
| G-4 | Medium | `sdv-architecture-overview.md`:59–61 vs [domains/07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) §11 and [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) §3 | Active power figures disagree: ZCU 12–35 W (overview/matrix) vs 6–10 W (D7 §11); HPC-CENTRAL 35–90 W vs 25–45 W; HPC-ADAS 60–150 W vs 60–110 W; HPC-COCKPIT 25–75 W vs 35–70 W | Choose one illustrative power envelope set or state that D7 §11 covers the networking subset only |
| G-5 | Low | `sdv-architecture-overview.md`:22–59,90–103 | Mermaid node labels are unquoted and contain `<br/>` and `/`, unlike the ASCII quoted-label convention required by scope §6 / checklist #4; `mermaid.parse` passes but style is inconsistent | Normalise overview Mermaid labels to quoted ASCII-only form |
| G-6 | Medium | [module-application-catalogue.md](../module-application-catalogue.md) | Non-canonical IDs `ECU-DIAG-VHM`, `ECU-INF-NAV`, `ECU-INF-TCU`, `ECU-SAF-SRS`, `ECU-CH` | Map to canonical `ECU-SY-VHM`, `ECU-IF-NAV`, `ECU-IF-TEL`, `ECU-CH-SRS` and explicit `ECU-CH-*` list |
| G-7 | Low | [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) | Abbreviations `HPC-AD`, `HPC-CE`, `HPC-CK` (lines including §2 diagram / §4 notes) | Expand to `HPC-ADAS`, `HPC-CENTRAL`, `HPC-COCKPIT` for canonical ID hygiene |
| G-8 | Medium | [book/01b-vehicle-variants/variant-matrix.md](../../01b-vehicle-variants/variant-matrix.md):16–33 | Legacy variant-family IDs (`ECU-ZONE-ZCU`, `ECU-BODY-BCM`, `ECU-ADAS-DC`, `ECU-IVI-CDC`, `ECU-PTW-VCU`) do not use the 153 canonical IDs used by A4 variant supersets | Add a crosswalk table from legacy variant IDs to canonical D1–D8 IDs so variant-superset claims are auditable end-to-end |
| G-9 | Resolved | [audits/README.md](./README.md):23–31 | Sibling Wave C audit files were being written concurrently during the first audit runs | No action needed: final `check_repo.mjs` passes with all 7 matrix links resolved |

---

## 4. Fixes applied (exact edits made)

**`domains/07-zonal-gateways-and-hpc.md`**

1. §3 per-ECU table: appended `Gate / placement` column and filled exact gate paths for all 14 D7 IDs from `zonal-allocation-matrix.md` §4 (`G2`, `G2+G4`, `G3`, `G3+G4`).
2. §3 derivation note: expanded `ECU-ZC-REF` into an explicit baseline-software-package-on-`ZCU-FL` treatment (G2, no second hardware box, non-ASIL-D, migrated into `ZCU-FL`), and added the gate-path citation to `zonal-allocation-matrix.md` §4.
3. Added §3.1 **Per-ECU components, security, OTA/diagnostics, failure mode and safe state** — 14 rows, one per D7 ID, with illustrative components, security controls, OTA/diagnostic role, failure detection and safe-state/recovery.
4. Added §3.2 **Variant superset mapping and baseline treatment** — 14-ID mapping across `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`, marking variant deltas *(assumption)* and repeating `ECU-ZC-REF` baseline-on-`ZCU-FL`.
5. §5 `DoorLockCommand`: `HPC-CENTRAL` / `PEPS` → `HPC-CENTRAL` / `ECU-BD-PEPS`; `ECU-BD-DCM-*` → `ECU-BD-DCM-FL/FR/RL/RR`.
6. §9: distinguished comfort-only peer ZCU reassignment (with output interlock, consistent with `modules/01-zone-io-and-actuation.md`) from the strict prohibition on ASIL-D actuator-loop substitution over the backbone (G1/G4, `HWE-SDV-002`).

**`domains/08-safety-cyber-ota-diagnostics.md`**

7. §2 per-ECU table: appended `Gate / placement` column for all 12 D8 IDs (`G3`, `G3+G4`, `G1+G4`) matching `zonal-allocation-matrix.md` §4, plus cross-reference to catalogue/matrix.
8. Added §2.1 **Per-ECU components, security, OTA/diagnostics, failure mode and safe state** — 12 rows, one per D8 ID, including DTC/UDS and illustrative timings marked *(illustrative)*/*(assumption)*.
9. Added §2.2 **Variant superset mapping** — 12-ID mapping across `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` *(assumption)*.
10. Replaced all 2 occurrences of `ECU-IF-TCU` in this file (§3 flowchart, §6 `DOWNLOAD` state row) with canonical `ECU-IF-TEL`.

**`vehicle-flows-and-sequence-diagrams.md`**

11. Replaced all 2 occurrences of `ECU-IF-TCU` (§6.1 flowchart, §6.2 sequence) with canonical `ECU-IF-TEL`.
12. Added §2.1 **Flow trigger, condition, fallback and recovery ledger** — 8 rows, one per flow (a)–(h), naming both diagram sections/types, governing G1–G5 gates, decision conditions, safe-state fallback and recovery condition with `level-chain.md` traces.
13. Added §2.2 **Variant superset and baseline placement rule** — states 153-entry superset / per-variant subset selection, `ECU-ZC-REF` baseline-on-`ZCU-FL` (G2, not a separate hardware actor), and cross-links to D7 §3.2 and D8 §2.2.

**What was previously missed:** 26 gate citations, 26 per-ECU component/security/OTA-diagnostics/failure/safe-state rows, 26 variant-superset cells, `ECU-ZC-REF` baseline placement in variant mappings, 4 `ECU-IF-TCU` ID errors, 1 `ECU-BD-DCM` aggregate ID error, a module-vs-D7 comfort-failover clarification, and a consolidated 8-flow trigger/condition/fallback/recovery ledger.

---

## 5. Residual calibration items / limitations

- All ASIL/FTTI, heartbeat/debounce windows (20 ms / 3 misses / 60 ms in A4; see G-1 for the cross-layer conflict), gPTP holdover (30 s), OTA thresholds (30 percent SoC floor, `<= 120 s` rollback), quiescent currents, power envelopes and illustrative components remain OEM HARA/TARA, timing, thermal and BOM calibration items; no value is claimed as a certified production figure.
- Variant superset tables in D7 §3.2, D8 §2.2 and flows §2.2 are architectural *(assumption)* mappings; `variant-matrix.md` still uses legacy IDs (G-8), so final per-variant BOM sign-off remains with the main agent.
- The `ECU-NW-*` networking vECUs and D8 AUTOSAR modules are logical partitions on `HPC-CENTRAL`/`ZCU-*`, not discrete hardware boxes; quantities and power shares in §11/§10 are *(illustrative)* partition shares.
- This audit directly edited only the three A4-owned files; global gaps G-1..G-9 are reported for the main agent and deliberately left untouched.
- Final `check_repo.mjs` run passes with zero broken links across the repository, including all 7 `audits/README.md` matrix links.

---

## 6. Validation results

Commands run from repository root on 2026-12-26 after all fixes above (with this audit file present):

**`node scripts/check_repo.mjs`** — `Markdown files scanned: 347`, `Relative links checked: 6827`, `Mermaid blocks: 812`, `Distinct body IDs seen: 323`, `Body ID definitions: 254`; `PASS: links resolve and no duplicate handbook ID definitions.` (An earlier run during concurrent Wave C work showed a transient broken link to `./wave-b1-verification.md`, which resolved before the final run.) **Zero broken links in any of the three A4 audited files or this audit, and zero duplicate body IDs.**

**`node scripts/validate-mermaid.mjs`** — `Mermaid blocks scanned: 812 in 230 files`; `PASS: all Mermaid blocks parse.` A4 totals: D7 = 5 blocks (2 `stateDiagram-v2`, 2 `flowchart`, 1 `sequenceDiagram`), D8 = 5 blocks (1 `stateDiagram-v2`, 1 `flowchart`, 3 `sequenceDiagram`), flows = 16 blocks (2 `stateDiagram-v2`, 7 `flowchart TD`, 7 `sequenceDiagram`), all ASCII-only with quoted labels and permitted types only.

**`node scripts/validate-level-chains.mjs`** — `Level-chain validation: 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors`, including `PASS book\01c-sdv-zonal-architecture\level-chain.md`. Cross-check of all `*-SDV-*` requirement IDs used in the three A4 files against `level-chain.md` + `book/03b-networks/level-chain.md`: **0 unknown IDs**.

**Forbidden exact-token scan** (standalone case-insensitive token, `cockpit` substring explicitly permitted per protocol §8) on `domains/07-zonal-gateways-and-hpc.md`, `domains/08-safety-cyber-ota-diagnostics.md`, `vehicle-flows-and-sequence-diagrams.md` and this audit file: **0 hits**. Complementary `node ui/tests/validate-ui.mjs`: `Forbidden tokens : 0`, `PASS: catalogue schema, paths, UI files and vendor-token checks all clear.`

**Link and guardrail scan of A4 files:** 18 / 17 / 20 relative links resolve respectively; 0 links to `.opencode/`, `.specify/`, `Task.md` or `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`; `## Reality Cross-Check` and `## References` present in all three files with neutral public ISO / IEEE / UNECE / AUTOSAR / ITU-T / public-silicon sources and `accessed 2026-12-26` dates.

---

## 7. Verdict

**PASS WITH NOTES** for Wave A4 deliverables: all 26 canonical D7/D8 IDs and all 8 vehicle flows (16 diagrams) now meet the scope §6 and audit-contract depth bar, placement gates G1–G5 and variant superset / `ECU-ZC-REF` baseline treatment are explicit, all canonical IDs resolve, Mermaid/link/level-chain/forbidden-token checks are clean for the three A4 files.

Notes are the read-only global consistency gaps **G-1..G-8** (in particular the 30 ms vs 60 ms `ALG-SDV-002` debounce conflict and `ECU-CH-BB-RED` non-canonical ID in `sdv-architecture-overview.md`), which require main-agent integration; **G-9** (sibling audit links) resolved before the final validation run.
