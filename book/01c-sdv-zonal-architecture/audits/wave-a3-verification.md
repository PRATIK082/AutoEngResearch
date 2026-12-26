# Wave A3 Independent Cross-Verification — D5, D6 and Zonal Allocation Matrix

**Verifier:** Wave C2 (independent cross-verifier)  
**Date:** 2026-12-26  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4–§7 · [audits/README.md](./README.md) §1  
**Target producer:** Wave A3  

---

## 1. Scope & method

Audited deliverables (exclusively assigned to this audit):

- [domains/05-infotainment-connectivity-hmi.md](../domains/05-infotainment-connectivity-hmi.md)
- [domains/06-energy-charging-thermal.md](../domains/06-energy-charging-thermal.md)
- [zonal-allocation-matrix.md](../zonal-allocation-matrix.md)

Canonical baselines used for independent comparison: [ecu-master-catalogue.md](../ecu-master-catalogue.md) (153 IDs), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [module-application-catalogue.md](../module-application-catalogue.md), and placement gates G1–G5 in [sdv-architecture-overview.md](../sdv-architecture-overview.md).

Method: programmatic ID extraction and set comparison against the 153-entry master catalogue; primary-host census and gate-consistency check across all Section 4 allocation rows; per-ID attribute and use-case presence scan across Sections 2–14 of D5/D6; manual skeptical read of architecture/decision diagrams, failure modes, DTC/UDS, power/thermal, Reality Cross-Check and References; relative-link, Mermaid, level-chain and forbidden-token scans; then direct in-place fixes to every material gap found. No `research/` files, other waves' files, or shared backbone files were modified.

## 2. Coverage ledger (ID/APP counts verified)

| Ledger item | Expected | Verified before fixes | Verified after fixes |
|---|---:|---:|---:|
| D5 canonical IDs in per-ECU catalogue (§2) | 18 | 18 / 18 | 18 / 18 |
| D6 canonical IDs in per-ECU catalogue (§2) | 16 | 16 / 16 | 16 / 16 |
| D5 IDs with SoC/host class, stack, safety, gate, variant mapping (§2) | 18 | 18 / 18 | 18 / 18 |
| D6 IDs with compute class, stack, safety, gate, variant mapping (§2) | 16 | 16 / 16 | 16 / 16 |
| Zonal allocation matrix rows with unique primary host (§4.1–§4.9) | 153 | 153 / 153, 0 duplicates, 0 missing, 0 extra | 153 / 153 |
| Host census checksum (§4.10: 36+8+9+12+21+18+14+13+22) | 153 | 153 | 153 |
| Domain census checksum (§4.0: 20+22+22+29+18+16+14+12) | 153 | 153 | 153 |
| Gate-path vs master catalogue `Placement` agreement | G4 ⇒ SHARED or documented local redundancy | 0 host discrepancies; 6 G4 local-redundancy rows explicitly documented in §2/§7 (G4 supervisor need not relabel catalogue `Placement` as `SHARED`) | unchanged |
| Per-entry host justification / failover rule (§4) | 153 | 153 gate paths; 95/153 entries had entry-specific failover text, 58/153 used generic R1/R4-R5 boilerplate | 153; generic rows map to R1/R4/R5 defined in §7 |
| D5 use-case coverage (§14) | 18 IDs represented | 17 / 18 (`ECU-IF-GEST` absent) | 18 / 18 |
| D6 use-case coverage (§14) | 16 IDs represented | 16 / 16 | 16 / 16 |
| D6 BOM / power / protocol / mode representation | 16 IDs | 12 / 16 BOM; 13 / 16 power budget; 13 / 16 protocol matrix; 13 / 16 operating modes | 16 / 16 across each table |
| Mermaid diagrams (D5 / D6 / ZAM) | ≥4 / ≥4 / ≥4 | 4 / 4 / 5 | 4 / 4 / 5 |
| `## Reality Cross-Check` and `## References` | 3 + 3 | present, neutral public standards, 2026-12-26 access dates | present |
| Forbidden exact-token organisation hits | 0 | 0 | 0 |

App IDs are Wave B scope; this audit cross-checks D5/D6/ZAM interfaces against `APP-02-*`, `APP-07-*`, `APP-08-*`, `APP-09-*` anchors from [module-application-catalogue.md](../module-application-catalogue.md).

## 3. Findings (severity, file/section, specific gap)

| # | Severity | File / section | Specific gap |
|---|---|---|---|
| A3-F1 | High | `domains/06-energy-charging-thermal.md` §1, §6, §12–§14 | **Zero OTA handoff**: no `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT` or `APP-07-*` reference anywhere in D6. Missing staging preconditions (PARK, HV contactors open, 12 V/HV SOC and no thermal derate), rollback safe state (contactors open on boot-confirm failure), and OTA DTC/failure row in §13. |
| A3-F2 | High | `domains/05-infotainment-connectivity-hmi.md` §14; `domains/06-energy-charging-thermal.md` §13 | **Missing real use cases and failure/safe-state rows**: `ECU-IF-GEST` appeared in §2 but in no D5 use case; D5 §13 lacked cockpit A/B boot failure/rollback and low-voltage recovery rows; D6 §13 lacked OTA boot failure/rollback and low-voltage recovery rows, and D6 §12 lacked an OTA-related DTC. |
| A3-F3 | Medium | `domains/05-infotainment-connectivity-hmi.md` §14; `domains/06-energy-charging-thermal.md` §14; `zonal-allocation-matrix.md` §9 | **Cross-domain/cross-module interface gaps**: no explicit `APP-*` handoff table for OTA rollback, diagnostics routing (`APP-08-01/02/04`), security isolation (`APP-09-02/03/04`) and energy/thermal arbitration (`APP-02-02/03/04`); ZAM §9 had no `APP-*` anchors and no explicit energy/thermal arbitration interface. |
| A3-F4 | Medium | `domains/06-energy-charging-thermal.md` §7–§10 | **Thin per-ID depth**: `ECU-EN-WPT`, `ECU-EN-SOLAR`, `ECU-EN-CTHERM` were absent from §9 operating modes; WPT and solar absent from §8 protocol matrix and §10 power budgets; `ECU-EN-REGEN`, `ECU-EN-PWR`, `ECU-EN-ISO15118` and `ECU-EN-TSUP` had no BOM/host-resource row in §7. |
| A3-F5 | Low | `domains/05-infotainment-connectivity-hmi.md` §12 | DTC table listed no OTA-related `U2xxx` code for cockpit update/provenance failure, while the state machine (§6) and use-case table (§14) describe A/B rollback. |
| A3-F6 | Low | `zonal-allocation-matrix.md` §4.1–§4.9 | 58 of 153 rows reuse generic R1 or R4/R5 failover text; credible as rule references but thin for safety-relevant rim entries. Mitigated by explicit per-entry rules for 95 entries and R1–R8 definitions in §7; no fabricated per-row claims added. |

## 4. Fixes applied (exact edits made)

| Finding | File | Exact edits applied |
|---|---|---|
| A3-F5 | `domains/05-infotainment-connectivity-hmi.md` §12 | Extended `0x19` representative DTC list with `U2101` cockpit OTA update failed and `U2103` software provenance mismatch *(illustrative OEM DTC)*. |
| A3-F2 | `domains/05-infotainment-connectivity-hmi.md` §13 | Added two failure-mode/safe-state rows: (a) cockpit A/B slot boot failure or provenance mismatch after OTA → revert to previous verified slot, safety island holds direct tell-tale / `DISPLAY_SAFE`, `U2101`/`U2103` latched; (b) low-voltage recovery / crank dip → staged shedding of RSE, amplifier, Wi-Fi and centre display while retaining cluster safety surface, eCall and `ECU-IF-DKEY` wake. |
| A3-F2 | `domains/05-infotainment-connectivity-hmi.md` §14 | Added use-case row "Gesture command with cabin-occupancy gating" covering `ECU-IF-GEST` with `ECU-AD-DMS`, `ECU-IF-MFM` and `ECU-IF-DISP` *(assumption)*; D5 now covers 18/18 IDs. |
| A3-F3 | `domains/05-infotainment-connectivity-hmi.md` §14.1 | Added "Cross-domain and cross-module interface handoffs" table with five rows: OTA rollback (APP-07-01/02/04), diagnostics routing and forensic evidence (APP-08-01/02/04), security isolation and incident containment (APP-09-02/03/04), energy/thermal and load-shedding arbitration (APP-02-01/04, APP-08-03, `ECU-EN-TSUP`), zone failover and central HPC degradation (APP-06-04, APP-09-03), each with explicit failure/inhibit behaviour. |
| A3-F4 | `domains/06-energy-charging-thermal.md` §7 | Added BOM rows for the regen torque arbitration edge (`ECU-EN-REGEN` on AURIX TC3x shared with `ECU-PT-VCU`) and supervisory vECU compute (`ECU-EN-PWR`, `ECU-EN-TSUP`, `ECU-EN-ISO15118` on `HPC-CENTRAL` partition, no separate PCB). |
| A3-F4 | `domains/06-energy-charging-thermal.md` §8 | Added protocol/stack rows for cabin thermal and solar feed (`ECU-EN-CTHERM`, `ECU-EN-SOLAR`) and wireless charging alignment/FOD (`ECU-EN-WPT`), each with protection and *(illustrative)* latency. |
| A3-F4 | `domains/06-energy-charging-thermal.md` §9 | Extended `HV_OFF`, `PORT_DETECT`, `PRECHARGE`/`CHARGING`, `THERMAL_DERATE`, `DRIVE_READY`/`REGEN_ACTIVE` and `PARK_QUIESCENT` rows to explicitly name `ECU-EN-CTHERM`, `ECU-EN-SOLAR` and `ECU-EN-WPT`. |
| A3-F4 | `domains/06-energy-charging-thermal.md` §10 | Added dedicated power/thermal budget rows for `ECU-EN-WPT` + `ECU-EN-V2L` and `ECU-EN-SOLAR` MPPT, with all values marked *(illustrative)* / *(assumption)*. |
| A3-F1, A3-F2 | `domains/06-energy-charging-thermal.md` §12–§13 | Added `U2101` energy/charging OTA update failed *(illustrative OEM DTC)* to `0x14`/`0x19`; added two failure-mode/safe-state rows for OTA image or boot verification failure on OBC/DCDC/CCM (revert slot, contactors open, `U2101`) and low-voltage recovery after 12 V disconnect/deep crank dip (staged shedding, OTA and EVSE deferred, HVIL and ISO 15118 freshness resync before charging). |
| A3-F3, A3-F1 | `domains/06-energy-charging-thermal.md` §14.1 | Added "Cross-domain and cross-module interface handoffs" table with five explicit rows: OTA staging/A-B switch/rollback (APP-07-01/02/04), diagnostics routing/DTC/freeze-frame (APP-08-01/02/04), security isolation and Plug & Charge trust (APP-09-01/02/04), energy and thermal arbitration with propulsion (APP-02-02/03/04, APP-08-03), zone failover and low-voltage recovery (R1/R2/R7, APP-08-02, APP-09-04). |
| A3-F3 | `zonal-allocation-matrix.md` §9 | Added three explicit handoff bullets after the existing ones: energy/thermal arbitration (APP-02-02/03/04, APP-08-03), OTA rollback (APP-07-01/02/04 + APP-09-01), and diagnostics routing/security isolation (APP-08-01/02/04 + APP-09-02/03/04), each naming canonical anchors and failure/inhibit behaviour. |

**What was previously missed and is now added:** D6 had no OTA campaign or rollback interface at all; D5 had an unrepresented canonical ID (`ECU-IF-GEST`) and no explicit OTA/low-voltage failure states; neither domain nor the allocation matrix named module application IDs for the four required cross-cutting handoffs; three D6 entries were missing from operating modes/power/protocol tables. All are now explicit and traceable.

## 5. Residual calibration items / limitations

1. All ASIL, FTTI, 12 V/HV SOC thresholds, power, thermal, latency and `U21xx` DTC numbers remain *(illustrative)* or *(assumption)* pending OEM HARA/TARA, battery supplier limits, flash timing and bus-load measurement.
2. ZAM §4 generic R1/R4/R5 failover rows are rule references rather than bespoke prose; a future variant-specific review may refine them per production trim.
3. `0x27` Security Access (used in MOD-07/08/09) coexists with ISO 14229-1:2020 `0x29` Authentication (used in D5/D6); final diagnostic authentication policy is a calibration item for the OEM SUMS/CSMS team.
4. The audit verified the three assigned files only; concurrently authored Wave A/B files are outside this verifier's ownership.

## 6. Validation results

Exact command output summaries after fixes (repository-wide scripts; results concerning the audited files):

- `node scripts/check_repo.mjs` (final run after fixes and both C2 audit reports): `Markdown files scanned : 344`, `Relative links checked : 6762`, `Mermaid blocks : 812`, `Distinct body IDs seen : 323`, `Body ID definitions : 254`; only 3 broken links remain, all in `audits/README.md` → `./wave-a4-verification.md`, `./wave-b1-verification.md`, `./wave-b2-verification.md` (owned by peer Wave C agents). **0 broken links in the three A3 audited files and this report.**
- `node scripts/validate-mermaid.mjs`: `Mermaid blocks scanned: 812 in 230 files` → `PASS: all Mermaid blocks parse.` D5 4 blocks (`flowchart LR`, `flowchart TD`, `sequenceDiagram`, `stateDiagram-v2`), D6 4 blocks (same four types), ZAM 5 blocks (3 flowchart, 1 sequenceDiagram, 1 stateDiagram-v2); all labels ASCII-only quoted.
- `node scripts/validate-level-chains.mjs`: `PASS book\01c-sdv-zonal-architecture\level-chain.md`; `Level-chain validation: 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors`. All three A3 files contain `## Reality Cross-Check` and `## References` with neutral public ISO/IEC/IEEE/AUTOSAR/UNECE sources and 2026-12-26 access dates.
- Forbidden exact-token organisation scan (standalone case-insensitive and exact uppercase form, `cockpit` substring allowed) over the three A3 audited files plus this report: **0 hits**.

## 7. Verdict

**PASS WITH NOTES** — all 18 D5 and 16 D6 canonical IDs and all 153 ZAM primary-host slots are complete and consistent with the master catalogue and G1–G5; all material use-case, thin-data, OTA-rollback, diagnostics-routing, security-isolation and energy/thermal-arbitration handoff gaps were fixed directly. Notes are calibration-only items listed in §5.

---
*Independent Wave C2 verification — no commit, push or merge performed.*
