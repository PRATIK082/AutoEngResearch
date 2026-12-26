# Supply-Chain Responsibility Gap Audit — 153-Entry SDV Zonal Architecture

**Status:** FINDINGS + REMEDIATION POINTERS (no edits to audited files; this audit is the sole deliverable in its ownership scope)  
**Date / evidence cutoff:** 2026-12-26  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Auditor role:** Independent supply-chain responsibility cross-verifier  
**Reference matrix:** [SDV Supply-Chain Responsibility Matrix](../../../docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md) · **Companion audits:** [Wave 1 protocol verification](./wave1-protocol-verification.md), [Vehicle-level failure-point cross-check](./vehicle-level-failure-point-audit.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Research scope and G1–G5 gates](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) · [V-Model protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

---

## 1. Scope and audited file paths

**Audited corpus.** The published 2026-12-26 V-Model documentation set governing the 153 canonical entries:

| Group | Files inspected | Count |
|---|---|---:|
| Domain V-Model derivations | `book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md` .. `08-safety-cyber-ota-diagnostics.md` | 8 |
| Web-evidence reality cross-checks | `book/01d-domain-ecu-vmodel/web-evidence/01-*` .. `08-*` | 8 |
| Per-ECU dossiers | `book/01d-domain-ecu-vmodel/ecus/*.md` (24 flagship dossiers) | 24 |
| Flagship spec sets | `book/01d-domain-ecu-vmodel/specs/101-*`, `102-*`, `103-*` | 3 sets |
| Existing audits | `book/01d-domain-ecu-vmodel/audits/README.md`, `wave1-protocol-verification.md`, `vehicle-level-failure-point-audit.md`, `wave1-a/b/c-verification.md` | 6 |
| Layer governance | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md`, `docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md`, `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md` | 4 |
| Newly authored reference (this task) | `docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md` | 1 |

**Method (skeptical gap hunt, no self-certification).** A programmatic scan of the 105 Markdown files under `book/01d-domain-ecu-vmodel/` counted role-bearing terms: `supplier` 98, `RXSWIN` 492, `FFI` 811, `WCET` 326, `OEM HARA` 283, `TARA` 220, `SUMS` 142, `SEooC` 111, `ASPICE` 70, `safety manual` 15, `end-of-line` 17, `field diagnostics` 1, `distributor` 0 (five incidental substring hits in other words such as "GatewayDistributor" and "interface distribution"), `supplier agreement` 0, `capability level` 0, `RACI` 1 (incidental local path in a toolchain reference). Each high-signal occurrence was then read in context to distinguish genuine role assignment from generic caveats. Primary standards and regulations were checked via `websearch` on ISO, VDA QMC, AUTOSAR and UNECE/EUR-Lex pages (`accessed 2026-12-26`).

**Ownership discipline.** No audited file was modified; this report and the reference matrix are the only files written. No commit, push, merge or index edit was performed.

---

## 2. Canonical ID, role and gate coverage check

| Check | Finding | Evidence | Disposition |
|---|---|---|---|
| 153 canonical entries (`D1..D8`: 20/22/22/29/18/16/14/12) | Covered by catalogue and 8 domain files; **no role column exists** in any canonical table | `ecu-master-catalogue.md` §2–§9 header `\| ID \| Canonical name \| Input \| Host \| SoC class \| Stack \| Safety \| Placement \|` (lines 23, 50, 79, 108, 146, 171, 194, 215) | GAP SRC-G01: add `R/A` supply-chain role pointer per canonical row or reference the matrix's domain RACI |
| Placement gates `G1..G5` | Gates defined in `SDV_ZONAL_ECU_RESEARCH_SCOPE.md` §4 and cited in all domains; **gate transitions carry no responsibility transfer rule** | `domains/01-powertrain-propulsion.md:32`, `domains/02-chassis-braking-dynamics.md:36`, `domains/03-adas-autonomous-driving.md:37`, `domains/04-body-comfort-lighting.md:19-23` | GAP SRC-G02: matrix §5 now supplies per-gate RACI and gate-transition closure |
| Five supply-chain roles (OEM, Tier-1 integrator, Tier-2 module supplier, semiconductor vendor, software service provider) | No defined role taxonomy; "supplier" is an undifferentiated monolith; semiconductor and software-service responsibilities are unnamed | 98 literal `supplier` hits across 50 `01d` files, none defining role boundaries; `domains/01...:10` "pending OEM HARA, supplier data" | GAP SRC-G03: matrix §2 defines R1–R5 and the statutory boundaries |
| Approval authority / technical service | Referenced indirectly in UN R155/R156 text; never separated from supplier duties | `domains/08-safety-cyber-ota-diagnostics.md:503,513` | GAP SRC-G04: matrix §2 separates N1 type-approval authority from R1–R5 |
| "Owner canonical IDs" in failure-point audit | The existing P0/P1/P2 remediation table lists **ECU IDs**, not accountable organisations or roles | `audits/vehicle-level-failure-point-audit.md:179-205` column `Owner canonical IDs` | GAP SRC-G05: link each `VLP-*` and `P0/P1/P2` row to matrix §7 failure-point ownership (`FP-01..FP-22`) |

---

## 3. Requirement-type coverage mapped to supply-chain owners

All 8 mandatory requirement types exist in all 8 domain files (311 data rows; confirmed in `audits/wave1-protocol-verification.md:35`), but **no requirement row names an accountable supply-chain role**.

| Requirement type | Current documentation strength | Responsibility gap | Concrete remediation pointer |
|---|---|---|---|
| Functional | Strong per-domain and per-ECU SWC allocation | Item vs system vs component function ownership not attributed to R1/R2/R3/R5 | Matrix §3 `WP-01..WP-04`, §4 D1–D8 RACI |
| Performance / timing | `WCET` 326 hits; budgets marked *(illustrative)* / *(assumption)* | No named owner of WCET budget vs WCET measurement vs hypervisor interference proof | Matrix `WP-19`, `WP-20`, `IC-07`, `FP-06` |
| Safety | `OEM HARA` 283 hits, `SEooC` 111, `FFI` 811 | HARA/FMEA/FTA/DFA/FFI/seamanual ownership split not formalised; distributor duties absent | Matrix `WP-01,05,06,07,08,09,10,11`, `IC-01,IC-02`, `FP-02..FP-05` |
| Security | `TARA` 220, `CSMS` 108 | Supplier interface agreement (ISO/SAE 21434 Cl. 5), component TARA and PSIRT notification have no single owner table | Matrix `WP-12..WP-15`, `IC-03,IC-04`, `FP-07,FP-08` |
| Diagnostics | `DID` 682, `RID` 948, `UDS` 462 | DID/RID/DTC allocation authority is implied but not assigned; EOL and field-diagnostic owners absent | Matrix `WP-21,WP-22,WP-27..WP-29`, `IC-06,IC-11,IC-12`, `FP-11,FP-12,FP-14,FP-20` |
| Configuration / variant | `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` catalogued | No owner for variant-to-RXSWIN mapping or supplier variant declaration | Matrix `WP-17,WP-18`, `IC-05`, `FP-09,FP-10` |
| Interface | `AUTOSAR` 70, E2E/SecOC/S2S described | ARXML/S2S integration owner and silicon errata/PCN notification owner unnamed | Matrix `WP-23,WP-24`, `IC-09,IC-10`, `FP-16,FP-18` |
| Environmental / EMC / thermal / power | Cited UN R10, ISO 16750, LV 124 | Supplier vs OEM validation split for derating, calibration and production drift not assigned | Matrix `WP-24,WP-31,WP-32`, `IC-10,IC-11`, `FP-14,FP-17` |

**Notable absence:** `field diagnostics` appears **once** in 105 `01d` files (`audits/vehicle-level-failure-point-audit.md:205`), and `end-of-line` appears 17 times with no work-product ownership statement. Field-return analysis, DFC/EDR decoding responsibility and 8D-style closure have no owner anywhere in the published dossiers.

---

## 4. V-Model / Spec Kit + v-model v0.7.2 gate conformance

| Contract item | Current state | Responsibility-specific finding | Remediation pointer |
|---|---|---|---|
| `**Status**: Approved` gates | Present across D1–D8 (counts in `wave1-protocol-verification.md:31`); D2/D5/D6 qualify as target gates pending OEM HARA | An "Approved" gate has **no signature role**: readers cannot tell whether R1 safety, R1 CSMS, R2 integrator or R5 SW service owns the approval | Matrix §3 `Accountable (A)` column + §5 sign-off gates |
| Paired `ATP`/`STP`/`ITP`/`UTP` | Full spine `DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`–`SWE.4` in all 8 domains | `ITP` (supplier integration) and `ATP` (vehicle acceptance) lack role attribution; OEM acceptance and supplier integration evidence are conflated | Matrix §3 `WP-10`, §5 G1–G5 `ITP` evidence, `IC-01` |
| `Implements:` directives | Explicit in D3 §5, D5 §4.4, D8 §4.3; described but not printed per row in D1/D2/D4/D6/D7 (`wave1-protocol-verification.md:103`) | No `Implements:` row binds a supplier SEooC Safety Manual assumption to the integrating system's `SYS.2`/`ARCH` artefact | Matrix `WP-09` → `WP-10` and `IC-02`; add assumption-ID trace in future `Implements:` rows |
| ASPICE 4.1 CAP | Literal `ASPICE 4.1` in 43 `01d` files; `capability level` in **0** files; `ACQ.4` / `ACQ.15` absent from domain pages and dossiers | Acquisition-side supplier qualification and monitoring are undocumented; no target capability level per process and no Tier-2/SW-service assessment scope | Matrix §2.5, `WP-25`, `IC-12`, `FP-21` |
| Distributor role | **0** documented distributor-duty statements | ISO 26262-2:2018 distributor obligations are missing for R2/R5 black-box reuse and porting | Matrix §2.1, `WP-02` row in IC-02, `FP-03` |
| SEooC Safety Manual ownership | `safety manual` 15 hits, concentrated in `ecus/ecu-pt-cmu.md:8,26,63,95,480,492` | CMU dossier correctly flags AFE SEooC assumptions *(illustration: ASIL-C device supporting ASIL-D only under manual conditions)* but does not name the integrator who must verify each assumption or the OEM authority accepting the residual risk | Matrix §2.2, `WP-09`, `WP-10`, `IC-02`, `FP-02` |

---

## 5. Reality-check findings against primary standards and edition drift

All primary-source URLs below were checked `accessed 2026-12-26` (the matrix §10 gives the full citation set).

| ID | Primary anchor | Gap in current documentation | Remediation pointer |
|---|---|---|---|
| SRC-R1 | ISO 26262-2:2018 (`https://www.iso.org/standard/68384.html`); ISO/DIS 26262-2 (`https://www.iso.org/standard/90021.html`) | No distributor duties and no explicit OEM supplier-relations management; DIS revision not tracked as a forward change trigger | Matrix §2.1, §3 `WP-11`, §9 currency ledger |
| SRC-R2 | ISO 26262-8:2018 (`https://www.iso.org/standard/68390.html`); ISO/DIS 26262-8 (`https://www.iso.org/standard/90027.html`) | Distributed-development interface control, SEooC assumption verification and tool confidence not assigned to named roles | Matrix §2.2, `WP-09,10,26`, `IC-02` |
| SRC-R3 | ISO 26262-9:2018 Cl. 5.4.9 / Figure 2, Cl. 6, Cl. 7 (`https://www.iso.org/standard/68391.html`) | DFA is repeatedly *requested* (e.g. `vehicle-level-failure-point-audit.md:181,186`) but cross-supplier DFA has no accountable role | Matrix `WP-07,WP-08`, `FP-04,FP-05` |
| SRC-R4 | ISO/SAE 21434:2021 Cl. 5 & Cl. 15 (`https://www.iso.org/standard/70918.html`); ISO/SAE AWI 21434 Ed. 2 (`https://www.iso.org/standard/95437.html`); ISO/PAS 5112:2022 (`https://www.iso.org/standard/80840.html`) | Supplier interface agreement and component-TARA exchange are absent as contractual artefacts | Matrix §2.3, `WP-12..WP-15`, `IC-03` |
| SRC-R5 | Automotive SPICE 4.1 (`https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf`), Guideline 2.1 (`https://vda-qmc.de/wp-content/uploads/2026/03/ASPICE_BGB_2.1_Yellow-Volume_final-2.pdf`) | 32-process / CL0–CL5 capability dimension and ACQ.4/ACQ.15 acquirer monitoring not reflected anywhere in `01d` documentation | Matrix §2.5, `WP-25`, `IC-12` |
| SRC-R6 | AUTOSAR R26-11 (`https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available`, `https://www.autosar.org/standards/adaptive-platform`) | CP/AP/S2S interface ownership is split implicitly; domain `## References` still pin R24-11/R23-11 source URLs (reconciled by protocol/hub currency note, `wave1-protocol-verification.md:48,73`) | Matrix `WP-23`, `IC-09`, §9 currency ledger |
| SRC-R7 | UN R155 [2025/5] (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng/pdf`); UN R156 + 01 series (`https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf`, `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, `https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-GRVA-2026-05e.pdf`) | RXSWIN appears 492 times, but supplier type-approval-relevance declarations, the auditable version register and the OEM campaign impact decision are not separated by role | Matrix §2.4, `WP-16..WP-18`, `IC-05`, `FP-09,FP-10` |
| SRC-R8 | UN R157 Rev.1 (`https://unece.org/sites/default/files/2025-06/R157r1e.pdf`); ISO 24089:2023 (`https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso%3A24089%3Aed-1%3Av1%3Aen`) | ODD/MRM type approval and SUMS campaign governance are described technically but not assigned to the vehicle manufacturer as approval holder | Matrix §2.4, `WP-16`, D3 RACI, `FP-17` |
| SRC-R9 | ISO 14229-1:2026 and ISO/PAS 21448:2019 withdrawal (`wave1-protocol-verification.md:99,101,106`) | Residual edition drift in other-agent files: stale `ISO/PAS 21448` at `web-evidence/01-powertrain-propulsion.md:96`, `web-evidence/05-infotainment-connectivity-hmi.md:68`, `web-evidence/08-safety-cyber-ota-diagnostics.md:68`, `ecus/ecu-ch-bbw.md:6`, `ecus/ecu-ad-dms.md:97,104,726`; `ISO 14229-1:2020` at `web-evidence/README.md:14` | Main agent integration fix; matrix §9 uses current editions only |

---

## 6. Applied work and concrete remediation pointers

**Applied in this audit scope.** No edits were made to any audited file (ownership rule). The companion [SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md](../../../docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md) supplies the complete reference solution: role taxonomy (R1–R5), 32-row work-product ownership matrix, D1–D8 and G1–G5 RACI, 12 interface contracts (IC-01..IC-12), 22 failure-point ownership rows (FP-01..FP-22), two Mermaid flow diagrams and a primary-source reality cross-check.

**Remediation queue for main agent / owning agents (ordered by severity).**

| Gap ID | Severity | Exact pointer | Concrete action | Matrix anchor |
|---|---|---|---|---|
| SRC-G03 / SRC-R1 | High | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md:25-30`, `docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md:43-53` | Add a one-line link to the responsibility matrix in the protocol's §2 authority list and scope's §4 gate table, defining R1–R5 and distributor/SEooC duties | §2, §2.1, §2.2 |
| SRC-G01 | High | `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md:23,50,79,108,146,171,194,215` | Either add a `Supply role (R/A)` column (153 edits) or append a matrix-link row to §1 ID scheme pointing to §4 D1–D8 RACI; prefer the link to avoid churn | §4.1–§4.8 |
| SRC-G05 | High | `book/01d-domain-ecu-vmodel/audits/vehicle-level-failure-point-audit.md:179-205` | In P0/P1/P2 tables, add a `Accountable role` column next to `Owner canonical IDs`; map P0-1→FP-04, P0-2→FP-06, P0-3→FP-12/FP-13, P0-4→FP-09/FP-10, P0-5→FP-02, P0-6→FP-04/FP-05, P0-7→FP-12/FP-13 | §7 |
| SRC-R4 | High | `book/01d-domain-ecu-vmodel/domains/05-infotainment-connectivity-hmi.md:549`, `domains/08-safety-cyber-ota-diagnostics.md:503,513` | Add supplier interface agreement (ISO/SAE 21434 Cl. 5) and component-TARA clause to each domain's security requirement table, with R1 **A** and R2/R3/R5 **R** | §2.3, `IC-03` |
| SRC-R7 | High | `book/01d-domain-ecu-vmodel/domains/08-safety-cyber-ota-diagnostics.md:50,95,503` | Split `ECU-SY-OTA`/`ECU-SY-UCM` requirements into OEM campaign decision (RXSWIN register, extension filing) vs supplier signed-package and type-approval-relevance declaration | §2.4, `WP-16..WP-18`, `IC-05` |
| SRC-G04 / SRC-R8 | Medium | `book/01d-domain-ecu-vmodel/domains/03-adas-autonomous-driving.md:626`, `web-evidence/03-adas-autonomous-driving.md` UN R157 note | State explicitly that UN R157 Rev.1 ODD/MRM type approval and ISO 21448:2022 residual-risk acceptance are R1 approval-holder duties, not supplier algorithm deliverables | §2, D3 RACI |
| SRC-3 / SRC-R5 | Medium | All 8 `domains/*.md` V-Model gate tables and `audits/wave1-protocol-verification.md:31,103` | Define an `Approver role` legend for `**Status**: Approved` gates; map `ATP`→R1 acceptance and `ITP`→R2 integration; add ASPICE 4.1 ACQ.4/ACQ.15 and target capability level note | §3, §4, `WP-25` |
| SRC-3 / SRC-R2 | Medium | `book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md:8,26,95,480,492` | Extend the SEooC-FFI caveat with named assumption-verification owner (R2) and item-level acceptance owner (R1) plus distributor notification duty on AFE revision change | §2.1, §2.2, `IC-02`, `FP-02,FP-03` |
| SRC-3 | Medium | `book/01d-domain-ecu-vmodel/domains/01-powertrain-propulsion.md:524`, `domains/06-energy-charging-thermal.md:473` | Add explicit statement that DID/RID/DTC numbers are R1-allocated and supplier dossiers are proposals pending R1 freeze | `WP-21`, `IC-06`, `FP-11` |
| SRC-3 | Medium | `book/01d-domain-ecu-vmodel/domains/04-body-comfort-lighting.md:105`, `domains/06-energy-charging-thermal.md:89`, `audits/vehicle-level-failure-point-audit.md:205` | Add EOL acceptance owner (R1) vs EOL station supplier (R2) and field-diagnostics/8D closure owner (R1 with R2/R3 support) | `WP-27..WP-29`, `IC-11,IC-12`, `FP-14,FP-20` |
| SRC-G02 | Medium | `docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md:43-53` | Attach gate-transition re-verification rule (G5→G2, G1→G3, G3→G4, G4→G1) to the G1–G5 table | §5.1 |
| SRC-R9 | Medium | `web-evidence/01...:96`, `web-evidence/05...:68`, `web-evidence/08...:68`, `ecus/ecu-ch-bbw.md:6`, `ecus/ecu-ad-dms.md:97,104,726`, `web-evidence/README.md:14` | Correct stale `ISO/PAS 21448` → `ISO 21448:2022` and `ISO 14229-1:2020` → `ISO 14229-1:2026` (already logged in `wave1-protocol-verification.md:99,101`) | §9 currency ledger |

---

## 7. Residual calibration items and open owners

The following remain **open** and are outside this audit's editable scope; each is assigned to the role that must close it before SOP:

| # | Residual item | Open owner (role) | Closure artefact | Gate |
|---|---|---|---|---|
| RES-01 | Vehicle HARA, item ASIL/FTTI and safety-goal sign-off across all 153 entries (currently *(illustrative)* / *(assumption)*) | R1 OEM safety authority | WP-01, WP-03 | `SYS.1` |
| RES-02 | Vehicle TARA, CSMS certification and supplier interface agreements | R1 OEM CSMS authority | WP-12, WP-14, IC-03 | CSMS certification |
| RES-03 | SUMS certification, RXSWIN-to-approval register and campaign impact decisions under UN R156 01 series | R1 OEM SUMS / type-approval authority | WP-16, WP-17, WP-18 | Type approval / campaign |
| RES-04 | SEooC assumption-verification and distributor delta reports for all G5/silicon/sensor content | R2 integrator (verification), R1 (acceptance), R3/R4/R5 (manuals) | WP-09, WP-10, IC-02 | `ITP` / safety case |
| RES-05 | Cross-supplier DFA and host FFI proof for shared `ZCU-*` / `HPC-*` partitions | R1 (DFA policy), R2 (host evidence) | WP-07, WP-08, WP-20 | `SYS.2`/`ARCH` |
| RES-06 | WCET, TSN/gPTP and compute-resource budgets under worst-case PVT and interference | R1 (item budget), R2 (host), R5 (measurement) | WP-19, IC-07 | `SWE.2`/`ITP` |
| RES-07 | DID/RID/DTC/DFC numeric allocation and `0x27`/`0x29` diagnostic policy | R1 diagnostics authority | WP-21, WP-22, IC-06 | Diagnostics freeze |
| RES-08 | EOL acceptance limits, HSM key injection and VIN/serial/SW/RXSWIN traceability | R1 (plant release), R2 (station) | WP-27, WP-28, IC-11 | EOL / SOP |
| RES-09 | Field diagnostics schema, IDS/VHM/EDR telemetry and vulnerability/incident SLA *(assumption)* | R1 CSMS + field service, R2/R3 support | WP-29, IC-12 | Series production |
| RES-10 | ASPICE 4.1 target capability levels and ACQ.4 monitoring for R2/R3/R5 | R1 (and R2 as acquirer) | WP-25, IC-12 | Source selection / SOP |
| RES-11 | Edition-drift corrections listed in §6 (`SRC-R9`) and disclosed residual items in `wave1-protocol-verification.md` §5 | Main agent integration | Exact file:line fixes | Integration gate |
| RES-12 | Tracking of ISO/DIS 26262-2/-8 and ISO/SAE AWI 21434 Ed. 2 as forward change triggers | R1 standards authority | IC-10/IC-12 change-control record | Next standard publication |

**Verdict:** **FINDINGS + REMEDIATION POINTERS.** The 153-entry documentation is technically rich on architecture, V-Model artefacts and standards citations, but supply-chain *accountability* is systematically implicit: no RACI, no role taxonomy, no distributor or CAP duties, no supplier interface agreements, and no named owner for EOL or field diagnostics. The companion [responsibility matrix](../../../docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md) closes the reference gap; the §6 queue gives exact file:line remediation actions for integration without editing other agents' files.

---
*End of supply-chain responsibility gap audit.*
