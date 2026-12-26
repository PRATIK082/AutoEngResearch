# Wave A2 Independent Cross-Verification — ADAS, Body & Protocol Stack Matrix

**Verifier:** Wave C independent cross-verifier C1  
**Date:** 2026-12-26  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4–§8 · [audits/README.md](./README.md)  
**Verdict:** PASS WITH NOTES (all material gaps found were fixed directly in the audited files)

---

## 1. Scope & method

**Target producer:** Wave A2. **Audited files (exclusive edit scope):**

| File | Canonical scope |
|---|---|
| [domains/03-adas-autonomous-driving.md](../domains/03-adas-autonomous-driving.md) | D3 — 22 `ECU-AD-*` IDs |
| [domains/04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) | D4 — 29 `ECU-BD-*` IDs |
| [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) | Repository-wide physical links, TSN, middleware, diagnostics, security and AUTOSAR stack matrix |

**Method.** Baseline read of [SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md), [audits/README.md](./README.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) and [module-application-catalogue.md](../module-application-catalogue.md). Then a skeptical line-by-line review of all three A2 files plus scripted checks for: canonical ID coverage in the per-ECU tables; G1–G5 gate agreement with `zonal-allocation-matrix.md`; Mermaid count, diagram type, ASCII-only quoted labels and parse status; relative link resolution and local-only link prohibition; `## Reality Cross-Check` / `## References` with neutral public sources and 2026-12-26 access dates; unmarked numeric values; forbidden exact-token organisation/vendor scan; and the §7 cross-verification use-case checklist plus explicit signal/power/thermal/protocol/OTA/diagnostics/security handoffs and calibration backlogs. Every material gap was fixed directly in the audited files before re-running validation.

---

## 2. Coverage ledger (ID counts verified)

| Domain / file | Catalogue count | IDs in per-ECU inventory table | Missing IDs | Gate-path mismatches vs `zonal-allocation-matrix.md` |
|---|---:|---:|---|---:|
| D3 `ECU-AD-*` in `domains/03-adas-autonomous-driving.md` §2 | 22 | 22 | 0 | 0 |
| D4 `ECU-BD-*` in `domains/04-body-comfort-lighting.md` §2 | 29 | 29 | 0 | 0 |
| A2 total canonical IDs | 51 | 51 | 0 | 0 |

Per-ECU inventory rows include role, physical host, SoC class, components/BOM, bus/stack, safety rating and placement gate rationale (G1–G5). Security, power/thermal, operating modes, failure modes/safe states, DTC/UDS and use-case coverage are supplied by dedicated sections (D3 §5–§14; D4 §5–§14) and bound by the new §14 handoff contracts. `protocol-and-stack-matrix.md` covers 12 physical/link technologies, 14 concrete frame/service examples, 7 TSN mechanisms, 4 middleware stacks, 8 security/diagnostics/lifecycle layers, AUTOSAR CP/AP comparison, E2E profiles 1/2/5/6/7/11 + SecOC, bus-load topology per tier, 3 backbone/failover diagrams, stack allocation by D1–D8 family and a new §14 cross-domain handoff and lifecycle matrix.

**Depth check:** no placeholder text; all illustrative/assumption numeric values carry inline *(illustrative)* / *(assumption)* / *(normative)* / *(standard)* markers or marked table headers, with blanket scope notes in D3 §2/§4/§10 and D4 §2/§4 and protocol §2/§3/§9/§14. G1–G4 gate paths for all 51 IDs were compared against `zonal-allocation-matrix.md` §4.1–§4.7: 0 mismatches.

---

## 3. Findings

| # | Severity | File / section | Specific gap |
|---|---|---|---|
| A2-F1 | Medium | `domains/03-adas-autonomous-driving.md` §5 vs §7 | State diagram contained `PARK` (`SAFE_STOP --> PARK --> OFF`) but the §5 operating-mode table had no `PARK` row, leaving mode/state definitions inconsistent. |
| A2-F2 | Medium | `domains/03-adas-autonomous-driving.md` §11, §12 | No failure-mode rows for cold start/gPTP unlock, low-voltage crank dip, zone failover, OTA A/B rollback, cyber incident (MACsec/SecOC/V2X cert), thermal throttling or diagnostics routing loss; §12 use-case matrix lacked cold start, low-voltage recovery, zone failover, fail-silent/limp-home, OTA rollback, cyber incident, diagnostics routing and thermal/energy arbitration rows. |
| A2-F3 | Medium | `domains/03-adas-autonomous-driving.md` (after §13) | No consolidated cross-domain handoff contract bounding sensor-to-ZCU, ZCU-to-HPC, HPC-to-safety-island/D2/D1, power/eFuse, thermal/compute, OTA/diagnostics/security boundaries and calibration backlog. |
| A2-F4 | Medium | `domains/04-body-comfort-lighting.md` §11, §12 | No failure-mode rows for cold-crank/low-voltage dip/recovery, signed ZCU image rollback, PEPS/lock-command cyber incident or diagnostics routing timeout; §12 use-case matrix lacked cold start, low-voltage recovery, zone failover, fail-silent/limp-home, OTA rollback, cyber incident, diagnostics routing and thermal/energy arbitration rows. |
| A2-F5 | Medium | `domains/04-body-comfort-lighting.md` (after §13) | No consolidated cross-domain handoff contract binding HPC policy, ADB/crash-unlock feeds, LIN master I/O, eFuse/sleep/wake, thermal derate and D8 lifecycle services to safe defaults and calibration items. |
| A2-F6 | Medium | `protocol-and-stack-matrix.md` (after §14) | No explicit protocol-level cross-domain handoff matrix (signal-to-service, safety channel, timebase, power-mode scheduling, thermal/QoS shedding, OTA, diagnostics, security, calibration backlog) and no lifecycle use-case matrix covering cold start, low-voltage recovery, fail-silent/limp-home, zone failover, OTA rollback, cyber incident, diagnostics routing, thermal derate and energy arbitration. |
| A2-F7 | Low | `protocol-and-stack-matrix.md` §13 | Case typo `Macsec` in D5 row instead of `MACsec`. |

**Checks that passed without findings:** all 51 canonical IDs accounted for; G1–G5 placement consistent with `zonal-allocation-matrix.md`; D3 4 and D4 4 Mermaid diagrams, protocol matrix 4 Mermaid diagrams (all `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, ASCII-only quoted labels, depicting actual sensor/ZCU/HPC/zone/ECU decomposition); `## Reality Cross-Check` and `## References` present with real neutral public standards/sources and 2026-12-26 access dates; zero forbidden exact-token organisation/vendor hits; all relative links resolve with no local-only `.opencode/`, `.specify/`, `Task.md` or playbook links.

---

## 4. Fixes applied

| Finding | Exact edit applied |
|---|---|
| A2-F1 | `domains/03-adas-autonomous-driving.md` §5: added `PARK` row (`SAFE_STOP` hazard cleared, driver acknowledgement and standstill confirmed; sensors quiesced, parking assist/surround view available; quiescent timer → `OFF`) so §5 table matches the §7 `stateDiagram-v2`. |
| A2-F2 | `domains/03-adas-autonomous-driving.md` §11: added 8 failure-mode rows (cold start/gPTP not locked, low-voltage crank dip, zone failover, OTA A/B model rollback, cyber incident/V2X certificate compromise, `HPC-ADAS` thermal throttling, diagnostics routing loss). §12: added 9 use-case rows covering cold start, crank/low-voltage recovery, zone failover, fail-silent/limp-home/MRM, OTA rollback, cyber incident, diagnostics routing, thermal derate and compute/energy arbitration. |
| A2-F3 | `domains/03-adas-autonomous-driving.md`: inserted new **§14. Cross-domain interface handoffs and lifecycle contracts** with 6 handoff rows (sensor rim to ZCU, zone/backbone to HPC, motion request to safety island/D2/D1, power/sensor eFuse, thermal/compute arbitration, OTA/diagnostics/security) plus a lifecycle use-case contract paragraph and calibration backlog links to §13 items 1–7. |
| A2-F4 | `domains/04-body-comfort-lighting.md` §11: added 4 failure-mode rows (cold-crank/low-voltage dip and 12 V recovery, signed ZCU image rollback, PEPS/lock-command cyber incident, diagnostics routing/UDSonLIN timeout). §12: added 8 use-case rows (cold start/crank shedding, low-voltage recovery, zone failover, fail-silent/limp-home, OTA A/B rollback, cyber incident, diagnostics routing, thermal derate/energy arbitration). |
| A2-F5 | `domains/04-body-comfort-lighting.md`: inserted new **§14. Cross-domain interface handoffs and lifecycle contracts** with 6 handoff rows (HPC comfort/access policy, ADB and crash-unlock cross-domain feed, zonal I/O and LIN master, LV power/sleep/wake, thermal derate, OTA/diagnostics/security), plus lifecycle use-case contract paragraph and calibration backlog links to §13 items 1–7. |
| A2-F6 | `protocol-and-stack-matrix.md`: inserted new **§14. Cross-domain interface handoffs and lifecycle use-case matrix** with 9 handoff rows (signal-to-service translation, deterministic safety channel, timebase/sensor capture, power-mode and bus scheduling, thermal derate/QoS shedding, OTA/secure update, diagnostics routing, security incident/key lifecycle, calibration backlog) and a 9-row lifecycle use-case table. |
| A2-F7 | `protocol-and-stack-matrix.md` §13: corrected `Macsec` → `MACsec`. |

**What was previously missed and is now present:** consistent `PARK` mode/state definition; explicit cold-start and low-voltage/crank recovery sequences; OTA A/B rollback rejection; cyber incident quarantine and key rotation; diagnostics routing allow-lists; zone-failover and fail-silent/limp-home behaviour; thermal derate and energy/compute arbitration priorities; and auditable signal/power/thermal/protocol/OTA/diagnostics/security handoff ledgers with calibration backlog pointers in all three A2 files.

---

## 5. Residual calibration items / limitations

- All numeric thresholds, timeouts, debounce values, utilization targets and holdover figures added in §14 of the three A2 files are marked *(illustrative)* or *(assumption)* and require OEM HARA/TARA/SOTIF, network simulation and bench validation before sign-off (D3 §13, D4 §13, protocol §14).
- `ECU-AD-CA` appears as a cross-domain ID shared with `ECU-CH-CA` (`HPC-ADAS` + `SAFETY-ISLAND`); D3 §2 and `zonal-allocation-matrix.md` §4.6 agree on G3+G4, while `ecu-master-catalogue.md` §3/§4 describes the split. No edit was needed to A2 files.
- C1 did not modify `research/` (frozen), `scripts/`, root README/CHANGELOG, or any file outside the six authorised A1/A2 targets and two audit reports.

---

## 6. Validation results

Commands run from `E:\My_Project\My_Github\AutoEngResearch` after all fixes:

**`node scripts/check_repo.mjs`** (exact output summary):
```
=== AutoEngResearch documentation check ===
Markdown files scanned : 343
Relative links checked : 6753
Mermaid blocks         : 812
Distinct body IDs seen : 323
Body ID definitions    : 254

Broken relative links (4):
  book/01c-sdv-zonal-architecture/audits/README.md:28 -> ./wave-a4-verification.md
  book/01c-sdv-zonal-architecture/audits/README.md:29 -> ./wave-b1-verification.md
  book/01c-sdv-zonal-architecture/audits/README.md:30 -> ./wave-b2-verification.md
  book/01c-sdv-zonal-architecture/audits/README.md:31 -> ./wave-b3-verification.md

FAIL: 4 issue(s) found.
```
As concerns A2 files: **0 broken relative links** across all relative links in the three audited files and this report (README lines 25–26 now resolve). The remaining 4 broken links belong to concurrently authored audit files outside C1 scope; whole-repo counts are a final-verification snapshot while other Wave C agents are still writing.

**`node scripts/validate-mermaid.mjs`** (exact output summary):
```
Mermaid blocks scanned: 812 in 230 files
PASS: all Mermaid blocks parse.
```
A2 contribution: 4 blocks in `03-adas-autonomous-driving.md`, 4 in `04-body-comfort-lighting.md`, 4 in `protocol-and-stack-matrix.md` (12 total; all ASCII-only quoted labels; allowed diagram types only).

**`node scripts/validate-level-chains.mjs`** (exact output summary, tail):
```
PASS book\01b-vehicle-variants\level-chain.md
PASS book\01c-sdv-zonal-architecture\level-chain.md
...
PASS specs\003-anti-pinch-window\level-chain.md
Level-chain validation: 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors
```

**Forbidden exact-token scan** (exact-token organisation/vendor name, `cockpit` substring excluded; exact output over all six audited files plus both C1 audit reports):
```
01-powertrain-propulsion.md: 0 hits
02-chassis-braking-dynamics.md: 0 hits
soc-and-compute-platforms.md: 0 hits
03-adas-autonomous-driving.md: 0 hits
04-body-comfort-lighting.md: 0 hits
protocol-and-stack-matrix.md: 0 hits
wave-a1-verification.md: 0 hits
wave-a2-verification.md: 0 hits
Total forbidden exact-token hits: 0
```
Targeted structural re-check after fixes: `D3 22/22, D4 29/29 canonical IDs present; gate mismatches 0; bad_links 0; local_only_links 0; nonascii_in_mermaid 0; Reality Cross-Check YES; References YES; 2026-12-26 access dates present`.

---

## 7. Verdict

**PASS WITH NOTES.** All 51 assigned canonical IDs are present with complete component/BOM, host/SoC, stack, safety, power/thermal, mode, failure/safe-state, DTC/UDS and use-case coverage; G1–G5 placement agrees with `zonal-allocation-matrix.md`; diagrams, links, neutral references, 2026-12-26 access dates, numeric-marking discipline and forbidden-token guardrails pass. All seven material gaps (A2-F1..F7) were fixed directly in the audited files; only residual OEM calibration items remain open.
