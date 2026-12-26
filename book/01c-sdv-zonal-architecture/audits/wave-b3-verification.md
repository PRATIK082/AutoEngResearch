# Wave B3 Independent Cross-Verification — Modules 07, 08 and 09

**Verifier:** Wave C2 (independent cross-verifier)  
**Date:** 2026-12-26  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4–§7 · [audits/README.md](./README.md) §1  
**Target producer:** Wave B3  

---

## 1. Scope & method

Audited deliverables (exclusively assigned to this audit):

- [modules/07-ota-and-software-lifecycle.md](../modules/07-ota-and-software-lifecycle.md)
- [modules/08-diagnostics-and-vehicle-health.md](../modules/08-diagnostics-and-vehicle-health.md)
- [modules/09-security-isolation-and-trust.md](../modules/09-security-isolation-and-trust.md)

Design contracts: [module-application-catalogue.md](../module-application-catalogue.md) §1–§3 (12 applications, per-application diagram/condition/trace contract, 6 cross-cutting scenarios), [ecu-master-catalogue.md](../ecu-master-catalogue.md) (canonical ID anchors), [sdv-architecture-overview.md](../sdv-architecture-overview.md) (G1–G5 gates), [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) (R1–R8 failover rules).

Method: structural ledger over all 12 `APP-*` sections (host placement, gate, canonical anchors, architecture flowchart, decision flowchart with fail-safe branch, sequence diagram, trigger/inhibit/fallback/DTC-UDS, input/output/protocol/stack, state machine or state table); scenario matrix check against all 6 rows of `module-application-catalogue.md` §3; cross-module handoff interface check (OTA rollback, diagnostics routing, security isolation, energy/thermal arbitration); skeptical check of neutral standards, `(illustrative)`/`(assumption)` numeric marking, Mermaid syntax, relative links and forbidden tokens. Material gaps were then fixed directly in the three audited files only.

## 2. Coverage ledger (ID/APP counts verified)

| Ledger item | Expected | Verified before fixes | Verified after fixes |
|---|---:|---:|---:|
| Applications `APP-07-01..04` | 4 | 4 / 4 | 4 / 4 |
| Applications `APP-08-01..04` | 4 | 4 / 4 | 4 / 4 |
| Applications `APP-09-01..04` | 4 | 4 / 4 | 4 / 4 |
| Total applications audited | 12 | 12 / 12 | 12 / 12 |
| Host placement + G1–G5 gate per app | 12 | 12 / 12 | 12 / 12 |
| Canonical ID anchors per app | 12 | 12 / 12 (all anchors exist in master catalogue) | 12 / 12 |
| Architecture flowchart + decision flowchart with fail-safe branch + sequenceDiagram per app | 36 diagrams | 36 / 36 | 36 / 36 |
| State machine or state table per app | 12 | 12 / 12 (1 `stateDiagram-v2` + 3 state tables in MOD-07; 1 + 3 in MOD-08; 4 state tables in MOD-09) | 12 / 12 |
| Trigger / inhibit / fallback / DTC-UDS per app | 12 | 12 / 12 | 12 / 12 |
| Inputs / outputs / protocols / stacks per app | 12 | 12 / 12 | 12 / 12 |
| Cross-cutting scenarios of `module-application-catalogue.md` §3 mapped per module | 6 × 3 = 18 | 16 / 18 (MOD-07 and MOD-09 each replaced "Fail-silent / limp-home / minimum-risk manoeuvre" with "Log and forensics"; MOD-08 6 / 6) | 18 / 18 (+ forensics retained as extra row) |
| Explicit cross-module handoffs (OTA rollback, diagnostics routing, security isolation, energy/thermal arbitration) | 3 × 4 = 12 interface directions | 4 / 12 explicit `APP-*` handoff interfaces (mostly indirect canonical-ID references) | 12 / 12 |
| Mermaid blocks (MOD-07 / MOD-08 / MOD-09) | ≥3 / ≥3 / ≥3 | 13 / 13 / 12 | 13 / 13 / 12 |
| `## Reality Cross-Check` and `## References` | 3 + 3 | present, neutral public standards, 2026-12-26 access dates | present |
| Forbidden exact-token organisation hits | 0 | 0 | 0 |

## 3. Findings (severity, file/section, specific gap)

| # | Severity | File / section | Specific gap |
|---|---|---|---|
| B3-F1 | High | `modules/07-ota-and-software-lifecycle.md` §6; `modules/09-security-isolation-and-trust.md` §6 | **Missing required cross-cutting scenario**: both modules omitted "Fail-silent / limp-home / minimum-risk manoeuvre" from their §6 scenario mapping table (replaced by "Log and forensics", which is not one of the 6 scenarios in `module-application-catalogue.md` §3). MOD-08 mapped all 6. |
| B3-F2 | High | `modules/07-ota-and-software-lifecycle.md` (all), `modules/08-diagnostics-and-vehicle-health.md` (all), `modules/09-security-isolation-and-trust.md` (all) | **Cross-module interface gaps**: MOD-07 had zero explicit `APP-08-*` or `APP-09-*` anchors and no `ECU-NW-FW`/`ECU-SY-SEC` handoff; MOD-08 had zero explicit `APP-07-*` or `APP-09-*` anchors; MOD-09 had zero `ECU-SY-OTA` or `ECU-SY-DCM`/`ECU-SY-DEM` anchors. The four required handoffs (OTA rollback, diagnostics routing, security isolation, energy/thermal arbitration) were only implicit in prose, so a reader could not trace who confirms rollback or who vetoes diagnostic/security actions. |
| B3-F3 | Medium | `modules/07-ota-and-software-lifecycle.md` §2.6, §3.5, §4.5; `modules/08-diagnostics-and-vehicle-health.md` §2.5, §5.5; `modules/09-security-isolation-and-trust.md` §2.5, §3.5, §4.5, §5.5 | **Authentication standard mismatch with D5/D6**: modules use only UDS `0x27` Security Access for flash, diagnostic and debug unlock while D5/D6 specify ISO 14229-1:2020 `0x29` Authentication. No note explained legacy vs modern role authentication or which governs high-security campaigns. |
| B3-F4 | Low | `modules/07-ota-and-software-lifecycle.md`, `modules/08-diagnostics-and-vehicle-health.md`, `modules/09-security-isolation-and-trust.md` | Numeric thresholds inside Mermaid diagrams are enumerated in `## Reality Cross-Check` as *(illustrative)* / *(assumption)* but not individually marked on each diagram line. Calibration convention is documented at section level; no fabricated numbers added during fixes. |

## 4. Fixes applied (exact edits made)

| Finding | File | Exact edits applied |
|---|---|---|
| B3-F1 | `modules/07-ota-and-software-lifecycle.md` §6 | Added row **"Fail-silent / limp-home / minimum-risk manoeuvre"** describing `APP-07-01`/`APP-07-02` inhibit under `ECU-SY-SAFE` veto or confirmed ASIL-D DTC, `ECU-SY-BOOT` revert on boot-confirm timeout, and `APP-07-03` no vECU restart during ADS MRM; retained "Log and forensics" as an extra row. |
| B3-F1 | `modules/09-security-isolation-and-trust.md` §6 | Added row **"Fail-silent / limp-home / minimum-risk manoeuvre"** describing `APP-09-01` boot halt, `APP-09-02` frame drop before actuator delivery, `APP-09-03` fail-operational/MRM hold, and `APP-09-04` `ECU-SY-SAFE` corroboration requirement to prevent denial-of-safety; retained "Log and forensics" as an extra row. |
| B3-F2, B3-F3 | `modules/07-ota-and-software-lifecycle.md` §7 | Added **"7. Cross-module interface handoffs"** table with four rows: diagnostics routing and verification (`APP-08-01/02/04`, `ECU-NW-DIAG`, `ECU-SY-DCM/DEM/EDR`), security isolation and authenticated diagnostics (`APP-09-01/02/03/04`, `ECU-SY-HSM/PKI`, `ECU-NW-FW`, `ECU-SY-SEC/SOC`), energy/thermal and low-voltage arbitration (`APP-02-01/03/04`, `ECU-EN-PWR/IBS`, `ECU-PT-BMS`, `ECU-EN-TSUP`), zone failover and central HPC degradation (R1/R5, `ZCU-*`, `ECU-SY-SAFE`). Included explicit note that legacy `0x27` Security Access is used for backwards-compatible flash unlock while ISO 14229-1:2020 `0x29` Authentication is preferred for role-based high-security campaigns *(assumption pending OEM diagnostic policy)*. |
| B3-F2, B3-F3 | `modules/08-diagnostics-and-vehicle-health.md` §7 | Added **"7. Cross-module interface handoffs"** table with four rows: OTA campaign/A-B switch/rollback confirmation (`APP-07-01/02/04`, `ECU-SY-OTA/UCM/BOOT/HSM`), security isolation/authentication/forensic evidence (`APP-09-01/02/03/04`, `ECU-NW-FW`, `ECU-SY-SEC/SOC`), energy/thermal/low-voltage arbitration (`APP-02-01/03/04`, `ECU-EN-PWR/EFUSE/IBS/TSUP`), zone failover and central HPC degradation (R1/R5, `APP-08-04` EDR independence). Included `0x27` vs `0x29` *(assumption)* note. |
| B3-F2, B3-F3 | `modules/09-security-isolation-and-trust.md` §7 | Added **"7. Cross-module interface handoffs"** table with four rows: OTA campaign/A-B switch/rollback (`APP-07-01/02/03/04`, `ECU-SY-OTA/UCM/BOOT/PKI`), diagnostics routing/DTC/forensic chain (`APP-08-01/02/04`, `ECU-NW-DIAG`, `ECU-SY-DCM/DEM/EDR`, `U2106`/`U2107`/`U2108` *(illustrative)*), energy/thermal/low-voltage arbitration (`APP-02-01/03/04`, `ECU-EN-PWR/EFUSE/IBS/TSUP`, authenticated SecOC freshness resync), zone failover and central HPC degradation (R1/R5/R8). Included `0x27` vs `0x29` *(assumption)* note. |

**What was previously missed and is now added:** the two missing mandatory cross-cutting scenario rows (fail-silent / limp-home / MRM); explicit app-to-app contracts for who supplies DoIP/UDS transport, who owns boot/signature confirmation and rollback, who enforces partition isolation and HSM authentication, and who arbitrates energy/thermal derate; plus a consistent legacy `0x27` vs ISO 14229-1:2020 `0x29` authentication clarification.

## 5. Residual calibration items / limitations

1. Diagnostics role-authentication choice (`0x27` vs `0x29`), UDS DID/DTC numbers (`U2101`–`U2108`), HSM rollback budgets, flash timing, key rotation intervals and IDS thresholds remain *(illustrative)* / *(assumption)* pending OEM TARA, HARA, SUMS/CSMS policy and hardware measurement.
2. Diagram-internal numeric values are enumerated in each `## Reality Cross-Check` as illustrative/assumption rather than annotated line-by-line; this section-level convention matches the module contract but is noted for final calibration clean-up.
3. MOD-09 uses state tables for all four applications (no `stateDiagram-v2` block), which satisfies `module-application-catalogue.md` §1 "state machine **or** state table".
4. The audit verified only MOD-07..09; other module pages and `scripts/` are owned by other agents.

## 6. Validation results

Exact command output summaries after fixes (repository-wide scripts; results concerning the audited files):

- `node scripts/check_repo.mjs` (final run after fixes and both C2 audit reports): `Markdown files scanned : 344`, `Relative links checked : 6762`, `Mermaid blocks : 812`, `Distinct body IDs seen : 323`, `Body ID definitions : 254`; only 3 broken links remain, all in `audits/README.md` → `./wave-a4-verification.md`, `./wave-b1-verification.md`, `./wave-b2-verification.md` (owned by peer Wave C agents). **0 broken links in the three B3 audited files and this report.**
- `node scripts/validate-mermaid.mjs`: `Mermaid blocks scanned: 812 in 230 files` → `PASS: all Mermaid blocks parse.` MOD-07 13 blocks (`flowchart TB` ×4, `flowchart TD` ×4, `sequenceDiagram` ×4, `stateDiagram-v2` ×1), MOD-08 13 blocks (same split), MOD-09 12 blocks (`flowchart TB` ×4, `flowchart TD` ×4, `sequenceDiagram` ×4); all labels ASCII-only quoted.
- `node scripts/validate-level-chains.mjs`: `PASS book\01c-sdv-zonal-architecture\level-chain.md`; `Level-chain validation: 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors`. All three B3 files contain `## Reality Cross-Check` and `## References` with neutral public ISO/IEC/IEEE/NIST/AUTOSAR/UNECE sources and 2026-12-26 access dates.
- Forbidden exact-token organisation scan (standalone case-insensitive and exact uppercase form, `cockpit` substring allowed) over the three B3 audited files plus this report: **0 hits**.

## 7. Verdict

**PASS WITH NOTES** — all 12 applications have required hosts/gates, canonical anchors, architecture/decision/sequence diagrams, state machines or tables, trigger/inhibit/fallback/DTC-UDS and stack definitions; all 6 cross-cutting scenarios and all 4 cross-module handoff directions are now explicitly mapped. Remaining notes are calibration-only items in §5.

---
*Independent Wave C2 verification — no commit, push or merge performed.*
