# Wave A1 Independent Cross-Verification — Powertrain, Chassis & SoC Platforms

**Verifier:** Wave C independent cross-verifier C1  
**Date:** 2026-12-26  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4–§8 · [audits/README.md](./README.md)  
**Verdict:** PASS WITH NOTES (all material gaps found were fixed directly in the audited files)

---

## 1. Scope & method

**Target producer:** Wave A1. **Audited files (exclusive edit scope):**

| File | Canonical scope |
|---|---|
| [domains/01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) | D1 — 20 `ECU-PT-*` IDs |
| [domains/02-chassis-braking-dynamics.md](../domains/02-chassis-braking-dynamics.md) | D2 — 22 `ECU-CH-*` IDs |
| [soc-and-compute-platforms.md](../soc-and-compute-platforms.md) | SoC/compute family survey and host-to-SoC matrix |

**Method.** Baseline read of [SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md), [audits/README.md](./README.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) and [module-application-catalogue.md](../module-application-catalogue.md). Then a skeptical line-by-line read of all three A1 files followed by scripted checks for: canonical ID coverage in the per-ECU tables; G1–G5 gate agreement against the zonal allocation matrix; Mermaid block count, diagram type, ASCII-only labels and parse status; relative link resolution and local-only link prohibition; `## Reality Cross-Check` / `## References` presence with 2026-12-26 access dates; unmarked numeric values; forbidden exact-token organisation/vendor scan; and the §7 cross-verification use-case checklist (cold start, crank, fail-silent, limp-home, OTA rollback, cyber incident, diagnostics routing, thermal derate, energy arbitration, zone failover, low-voltage recovery, sensor/actuator faults) plus explicit signal/power/thermal/protocol/OTA/diagnostics/security handoffs and calibration backlogs. Every material gap was fixed in place before re-running the validation gates.

---

## 2. Coverage ledger (ID counts verified)

| Domain / file | Catalogue count | IDs in per-ECU inventory table | Missing IDs | Gate-path mismatches vs `zonal-allocation-matrix.md` |
|---|---:|---:|---|---:|
| D1 `ECU-PT-*` in `domains/01-powertrain-propulsion.md` §2 | 20 | 20 | 0 | 0 |
| D2 `ECU-CH-*` in `domains/02-chassis-braking-dynamics.md` §2 | 22 | 22 | 0 | 0 |
| A1 total canonical IDs | 42 | 42 | 0 | 0 |

Per-ECU inventory rows include role, physical host, SoC class, components/BOM, bus/stack, safety rating and placement gate rationale (G1–G5). Security, power/thermal, operating modes, failure modes/safe states, DTC/UDS and use-case coverage are supplied by dedicated domain sections (D1 §8–§15; D2 §8–§15) and cross-linked in the new §15 handoff contracts. `soc-and-compute-platforms.md` covers T0–T6 compute tiers, 14 public-source SoC/companion families, hypervisors/OS partitions, ASIL isolation/safety island, HSM/secure boot/OTA trust chain, resource/thermal envelopes and an 8-row host-to-SoC recommendation matrix for all 7 physical host groups.

**Depth check:** no placeholder text found; all illustrative/assumption numeric values carry inline *(illustrative)* / *(assumption)* markers or marked table headers, with a blanket scope declaration in D1 line 7, D2 line 7 and SoC line 7. G1–G4 gate paths for all 42 IDs were compared programmatically against `zonal-allocation-matrix.md` §4.1–§4.10: 0 mismatches.

---

## 3. Findings

| # | Severity | File / section | Specific gap |
|---|---|---|---|
| A1-F1 | Medium | `domains/01-powertrain-propulsion.md` §12, §13 | No explicit failure-mode row or use-case for cold-crank / low-voltage recovery, OTA calibration rollback, or cyber incident (SecOC/MACsec key/freshness fault); §13 matrix lacked cold-start, low-voltage recovery, zone failover, OTA rollback, cyber incident, diagnostics routing and thermal/energy arbitration rows. |
| A1-F2 | Medium | `domains/01-powertrain-propulsion.md` (after §14) | No consolidated cross-domain handoff table binding D1 signal/power/thermal/protocol/OTA/diagnostics/security boundaries and calibration backlog to owning IDs and safe defaults. |
| A1-F3 | Low | `domains/01-powertrain-propulsion.md` §13 | Typo in regen row: `HCU` + `ISC`/`ISG` (undefined `ISC`). |
| A1-F4 | Medium | `domains/02-chassis-braking-dynamics.md` §11, §12 | No explicit failure-mode row for low-voltage dip/eFuse trip, signed brake/steer OTA rollback, SecOC/MACsec cyber incident or diagnostics routing timeout; §13 use-case matrix lacked cold start, low-voltage recovery, zone failover, fail-silent/limp-home, OTA rollback, cyber incident, diagnostics routing and thermal/energy arbitration rows. |
| A1-F5 | Medium | `domains/02-chassis-braking-dynamics.md` (after §14) | No consolidated cross-domain handoff contract covering ADAS direct channel, powertrain regen truncation, ASIL-D ZCU partitions, eFuse safety rails, thermal derate and D8 lifecycle services. |
| A1-F6 | Medium | `soc-and-compute-platforms.md` (after §9) | Platform layer had no explicit cross-domain handoff matrix (signal/time, safety channel, power sequencing/eFuse, thermal derate, protocol translation, OTA/diagnostics/security) and no cold-start / low-voltage recovery lifecycle use-case sequence or diagram. |
| A1-F7 | Low | `soc-and-compute-platforms.md`, `domains/01-powertrain-propulsion.md`, `domains/02-chassis-braking-dynamics.md` | Residual catalogue inconsistency outside C1 edit scope: `ecu-master-catalogue.md` lists `ECU-CH-EPB` Placement `EDGE` while `zonal-allocation-matrix.md` §4.3 and D2 §2 assign `ZCU-RL` (G2+G4) with an ASIL-D hardware partition. D2 and the zonal matrix agree; catalogue owner should align the Placement cell. |

**Checks that passed without findings:** all 42 canonical IDs accounted for; G1–G5 placement consistent with `zonal-allocation-matrix.md`; D1 4 Mermaid diagrams and D2 4 Mermaid diagrams (all `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, ASCII-only quoted labels, depicting actual ECU/zone/HPC decomposition); `## Reality Cross-Check` and `## References` present with real neutral public standards/sources and 2026-12-26 access dates; zero forbidden exact-token organisation/vendor hits; all relative links resolve with no local-only `.opencode/`, `.specify/`, `Task.md` or playbook links.

---

## 4. Fixes applied

| Finding | Exact edit applied |
|---|---|
| A1-F1 | `domains/01-powertrain-propulsion.md` §12: added 3 failure-mode rows (cold-crank/low-voltage supply dip, signed calibration/OTA image rollback, SecOC/MACsec freshness or key compromise). §13: added 8 use-case rows (cold crank and start-off, low-voltage recovery after 12 V jump-start, zone failover, OTA A/B rollback, cyber incident, diagnostics routing/workshop isolation, thermal derate and energy arbitration). |
| A1-F2 | `domains/01-powertrain-propulsion.md`: inserted new **§15. Cross-domain interface handoffs and lifecycle contracts** with 8 handoff rows (deterministic torque/safety signal, zonal auxiliary I/O, central policy/supervision, safety-island supervision, LV power/eFuse, HV power/contactor, thermal derate, OTA/diagnostics/security) plus a lifecycle use-case contract paragraph and calibration backlog links to §14 items 1–10. |
| A1-F3 | `domains/01-powertrain-propulsion.md` §13: corrected `ISC`/`ISG` → `ISG`. |
| A1-F4 | `domains/02-chassis-braking-dynamics.md` §11: added 4 failure-mode rows (cold-crank/low-voltage dip or single eFuse trip, signed brake/steering OTA image rollback, SecOC/MACsec authentication failure, diagnostics routing timeout). §13: added 8 use-case rows (cold start, low-voltage recovery, zone failover, fail-silent/limp-home, OTA A/B rollback, cyber incident, diagnostics routing/pyro safing, thermal derate/energy arbitration). |
| A1-F5 | `domains/02-chassis-braking-dynamics.md`: inserted new **§15. Cross-domain interface handoffs and lifecycle contracts** with 7 handoff rows (ADAS request to safety island, powertrain regen/torque truncation, zonal chassis I/O, independent brake redundancy, LV power/eFuse, thermal derate, OTA/diagnostics/security) plus lifecycle use-case contract paragraph and calibration backlog links to §14 items 1–9. |
| A1-F6 | `soc-and-compute-platforms.md`: inserted **§9.1 Cross-domain platform handoffs** (6 rows: signal/time, deterministic safety signal, power sequencing/eFuse, thermal derate, protocol translation, OTA/diagnostics/security), **§9.2 Cold-start, low-voltage recovery and lifecycle use cases** with a new `flowchart TD` Mermaid diagram showing crank dip → critical rail → load shedding → ROM/HSM secure boot → safety island → ZCU → HPC → gPTP/E2E resync → ready/hold safe state, plus a 8-row lifecycle use-case table. |
| A1-F7 | Not fixed here (outside C1 edit scope); announced as residual note for main-agent integration. |

**What was previously missed and is now present:** explicit cold-start/crank and low-voltage recovery sequences, OTA A/B rollback rejection paths, cyber incident/quarantine behaviour, diagnostics routing allow-lists, zone-failover and fail-silent/limp-home handoffs, thermal derate and energy arbitration priorities, and an auditable signal/power/thermal/protocol/OTA/diagnostics/security handoff ledger with calibration backlog pointers in all three A1 files.

---

## 5. Residual calibration items / limitations

- **A1-F7 catalogue Placement mismatch** for `ECU-CH-EPB` (`EDGE` in master catalogue vs `ZCU-RL` G2+G4 in zonal matrix and D2). Main agent should align the master catalogue cell; D2 explicitly requires a hardware-isolated ASIL-D partition and independent 12 V hold inside `ZCU-RL`.
- OEM HARA/TARA, supplier safety manuals, thermal measurement, TSN schedule, crank hold-up sizing, eFuse trip curves, SecOC/MACsec key rotation intervals and UDS security levels remain open calibration items (D1 §14, D2 §14, SoC §9 items 1–9). All thresholds in the newly added handoff sections are explicitly *(illustrative)* or *(assumption)*.
- `soc-and-compute-platforms.md` is a public-source family survey, not a part approval; exact derivative core counts, TOPS, memory and ASIL capability must be confirmed from the specific datasheet and safety manual.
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
As concerns A1 files: **0 broken relative links** across all relative links in the three audited files and this report (README lines 25–26 now resolve). The remaining 4 broken links belong to concurrently authored audit files outside C1 scope; whole-repo counts are a final-verification snapshot while other Wave C agents are still writing.

**`node scripts/validate-mermaid.mjs`** (exact output summary):
```
Mermaid blocks scanned: 812 in 230 files
PASS: all Mermaid blocks parse.
```
A1 contribution: 4 blocks in `01-powertrain-propulsion.md`, 4 in `02-chassis-braking-dynamics.md`, 3 in `soc-and-compute-platforms.md` (11 total; all ASCII-only quoted labels; allowed diagram types only).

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
Targeted structural re-check after fixes: `D1 20/20, D2 22/22 canonical IDs present; gate mismatches 0; bad_links 0; local_only_links 0; nonascii_in_mermaid 0; Reality Cross-Check YES; References YES; 2026-12-26 access dates present`.

---

## 7. Verdict

**PASS WITH NOTES.** All 42 assigned canonical IDs are present with complete component/BOM, host/SoC, stack, safety, power/thermal, mode, failure/safe-state, DTC/UDS and use-case coverage; G1–G5 placement agrees with `zonal-allocation-matrix.md`; diagrams, links, neutral references, 2026-12-26 access dates, numeric-marking discipline and forbidden-token guardrails pass. All six material gaps (A1-F1..F6) were fixed directly in the audited files. The single remaining note (A1-F7: `ECU-CH-EPB` Placement cell in the master catalogue) is outside C1's edit scope and is flagged for main-agent integration.
