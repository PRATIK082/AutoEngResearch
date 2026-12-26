# Legacy vs V-Model Coverage Audit (12 Legacy Packages / 43 SWCs / 001..003 vs 153 Canonical IDs / 101..103)

**Status:** PASS WITH FINDINGS (audit only; no edits to files owned by other agents)  
**Date / evidence cutoff:** 2026-12-27 (canonical baseline snapshot; Wave A dossiers authored concurrently)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Owner:** A33 - exclusive ownership of `book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md`  
**Non-ownership:** `ecus/README.md` and `specs/README.md` are owned by the main agent; Section 6 gives exact recommended edits only.  
**Related:** [Coverage manifest](../ecus/COVERAGE_MANIFEST.md) - [01d flagship specs](../specs/README.md) - [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) - [legacy ECU catalogue](../../../ecus/README.md) - [legacy flagship specs](../../../specs/README.md) - [body requirements catalogue](../../02-domains/body/04-requirements/requirements-catalogue.md) - [user ECU derivation trace](../../01c-sdv-zonal-architecture/user-ecu-derivation-trace.md) - [Wave 1 protocol verification](./wave1-protocol-verification.md)

---

## 1. Scope

Audited relationship across three published layers and one frozen canonical baseline:

| Layer | Audited artefacts | Count | Authority / status |
|---|---|---:|---|
| Legacy ECU packages | [ecus/README.md](../../../ecus/README.md) + 12 `ecus/<package>/` folders | 12 ECU IDs, 43 `swcs/SWC-*.md` pages, 12 README / architecture / working-concept / requirements-trace / level-chain sets | Frozen pre-canonical baseline; valid, not deleted |
| Legacy flagship V-cycles | [specs/README.md](../../../specs/README.md) + `specs/001-walk-away-locking/`, `002-auto-light-control/`, `003-anti-pinch-window/` | 3 features, 14 files each, 83 requirement rows (30/25/28; spec-local `REQ-NNN` IDs repeat across sets) | Validated / Approved; pre-canonical anchors |
| Upgraded per-ECU dossiers | [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md) + committed 24 dossiers in `book/01d-domain-ecu-vmodel/ecus/` | 24 committed baseline dossiers; 129 remaining canonical IDs assigned to Wave A | Authoritative upgraded superset per [agent brief](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) |
| Upgraded flagship specs | [01d specs README](../specs/README.md) + `101-hv-battery-thermal-safety`, `102-sdv-ota-rollback-campaign`, `103-adas-fail-operational-mrm` | 3 features, 6 artefacts each, 81 distinct `REQ-*` rows | Approved; canonical 153-ID anchors |
| Canonical catalogue | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) | 153 IDs across D1..D8 | Stable ID authority; never renumbered |
| Body handbook | [requirements catalogue](../../02-domains/body/04-requirements/requirements-catalogue.md) | 254 defined `REQ-BODY-*` / `SCN-BODY-*` IDs | Owner of `REQ-BODY-*` / `SCN-BODY-*`; `ecus/` only references them |

**Out of scope / not edited:** all 12 legacy package folders, all `specs/001..003/` folders, all `book/01d-domain-ecu-vmodel/ecus/` dossiers (including in-progress Wave A files), `book/01d-domain-ecu-vmodel/specs/101..103/`, `ecus/README.md`, `specs/README.md`, `research/` (frozen corpus), and all git operations (no commit, push, merge, or PR).

**Snapshot caveat.** During this audit, sibling Wave A agents were writing additional dossiers under `book/01d-domain-ecu-vmodel/ecus/`; at the audit snapshot 146 of 153 canonical ID slugs existed on disk (7 not yet present: `ECU-IF-VR`, `ECU-SY-VHM`, `HPC-ADAS`, `HPC-COCKPIT`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`), of which only 24 are committed baseline dossiers. All coverage verdicts below therefore use the **24 committed baseline dossiers plus the 3 committed flagship spec sets** as fixed evidence, and treat Wave A files as in-progress assignments per `COVERAGE_MANIFEST.md` rather than as a stable audit baseline.

---

## 2. Method

1. **Inventory.** Enumerated all 12 legacy package folders, all 43 `swcs/SWC-*.md` files, all 12 legacy `level-chain.md` files, all 3 legacy spec folders (42 Markdown artefacts), the 24 committed baseline dossiers, all 6 flagship spec artefacts per 101..103, and all 153 rows of `ecu-master-catalogue.md`.
2. **ID census.** Extracted exact ID inventories with regular expressions: 12 legacy ECU IDs, 43 legacy SWC IDs, 537 distinct SWC-level `REQ-<SWC>-<ROLE>-NNN` IDs, 162 `REQ-BODY-*` and 108 `SCN-BODY-*` references inside `ecus/`, 83 legacy spec requirement rows (spec-local IDs repeat), and 81 upgraded flagship requirement IDs. Cross-checked defined handbook IDs via `scripts/check_repo.mjs` (254 definitions, 323 distinct body IDs seen).
3. **Provenance cross-check.** Used documented legacy-to-canonical mappings in `user-ecu-derivation-trace.md`, `zonal-allocation-matrix.md`, `ecu-master-catalogue.md`, `book/01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md`, [01d D4 domain](../domains/04-body-comfort-lighting.md), and `ecu-bd-bcm.md` section 5.0; filled remaining mappings by exact functional role, SWC responsibility, interface, and host/stack comparison.
4. **Forward and reverse trace.** Checked every legacy ECU ID, legacy SWC ID, legacy level-chain ID, and legacy `REQ-BODY-*` ID for occurrence in `book/01d-domain-ecu-vmodel/`; checked every canonical ID in 101..103 against the 153-ID catalogue; checked legacy README links, local-only paths, Mermaid label syntax, standards editions, and ID-prefix collisions.
5. **Guardrail verification.** Verified the report itself with `node scripts/check_repo.mjs`, checked all relative links resolve, checked Mermaid (none used), checked forbidden exact-token organisation names (0 hits), and checked no local-only paths are linked.

---

## 3. Mapping ledger

### 3.1 Legacy ECU packages (12) to canonical 153 IDs

Every legacy package maps to one primary canonical ID plus documented decomposed, host, or consumer canonical IDs. `P` = primary mapping; `S` = split / host / shared / functional decomposition. Counts sum to 12 packages and 43 SWCs.

| Legacy ECU ID | Package | SWCs | Primary canonical ID (P) | Canonical IDs receiving decomposed or host roles (S) | Committed dossier for primary |
|---|---|---:|---|---|---|
| `ECU-BODY-BCM` | `bcm/` | 5 | `ECU-BD-BCM` | `ECU-ZC-REF`, `ZCU-FL`, `ZCU-RL`, `ECU-BD-DOOR`, `ECU-BD-WIPER`, `ECU-BD-LCM`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R`, `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-EN-PWR`, `ECU-SY-DCM`, `ECU-SY-DEM` | [ecu-bd-bcm.md](../ecus/ecu-bd-bcm.md) |
| `ECU-BODY-DDM` | `door-module/` | 4 | `ECU-BD-DOOR` | `ECU-BD-DCM-FL`, `ECU-BD-DCM-FR`, `ECU-BD-DCM-RL`, `ECU-BD-DCM-RR`, `ECU-BD-MIRROR` | Wave A (A14) |
| `ECU-BODY-SEAT` | `seat-module/` | 4 | `ECU-BD-SEAT` | `ECU-BD-SCM-D`, `ECU-BD-SCM-P`, `ECU-BD-SCM-R` | Wave A (A13) |
| `ECU-BODY-LIGHT` | `lighting-driver/` | 4 | `ECU-BD-LCM` | `ECU-BD-IL`, `ECU-BD-AMB`, `ECU-BD-HLD-L`, `ECU-BD-HLD-R` | Wave A (A14) |
| `ECU-ZONE-ZCU` | `zone-controller/` | 4 | `ECU-ZC-REF` | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-EN-EFUSE`, `ECU-SY-OTA`, `ECU-SY-UCM` | Wave A (A27) |
| `ECU-ADAS-DC` | `adas-domain-controller/` | 4 | `ECU-AD-DC` | `HPC-ADAS`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-DMS`, `ECU-AD-RC`, `ECU-AD-CAM-F`, `ECU-AD-CTRL`, `ECU-AD-CA` | [ecu-ad-dc.md](../ecus/ecu-ad-dc.md) |
| `ECU-PTW-VCU` | `vehicle-control-unit/` | 4 | `ECU-PT-VCU` | `ECU-PT-HCU`, `ECU-PT-ECM`, `ECU-PT-PCM`, `ECU-PT-BMS`, `ECU-EN-REGEN`, `ECU-BD-HVAC`, `ECU-EN-CTHERM` | Wave A (A02) |
| `ECU-IVI-CDC` | `cockpit-domain-controller/` | 4 | `ECU-IF-CDC` | `HPC-COCKPIT`, `ECU-IF-IC`, `ECU-IF-ICU`, `ECU-IF-AUD`, `ECU-IF-NAV` | Wave A (A19) |
| `ECU-BODY-HLD` | `headlamp-driver/` | 2 | `ECU-BD-HLD-L` | `ECU-BD-HLD-R` | [ecu-bd-hld-l.md](../ecus/ecu-bd-hld-l.md) |
| `ECU-BODY-HVAC` | `hvac-panel/` | 3 | `ECU-BD-HVAC` | `ECU-BD-CLIM-Z`, `ECU-EN-CTHERM` | Wave A (A13) |
| `ECU-BODY-RLS` | `rain-light-sensor/` | 2 | `ECU-BD-RLS` | `ECU-BD-WIPER`, `ECU-BD-LCM` (consumers of lux/rain) | Wave A (A16) |
| `ECU-BODY-LWD` | `latch-window-driver/` | 3 | `ECU-BD-DCM-FL` (FL/FR/RL/RR instance set) | `ECU-BD-DCM-FR`, `ECU-BD-DCM-RL`, `ECU-BD-DCM-RR`, `ECU-BD-DOOR`, `ECU-BD-PTG` | Wave A (A14) |

**Ledger check:** 5 + 4 + 4 + 4 + 4 + 4 + 4 + 4 + 2 + 3 + 2 + 3 = 43 SWCs; only 3 of 12 primary canonical IDs (`ECU-BD-BCM`, `ECU-AD-DC`, `ECU-BD-HLD-L`) have a committed baseline dossier; the other 9 are assigned to Wave A agents in `COVERAGE_MANIFEST.md`. Four canonical IDs explicitly cite legacy packages in the catalogue or derivation trace: `ECU-BD-RLS`, `ECU-IF-CDC`, `ECU-ZC-REF`, and `ECU-BD-BCM` (`book/01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md`).

### 3.2 Legacy SWCs (43) to canonical SWC realization

`CD` = realized in a committed baseline dossier; `DD` = defined only in D1..D8 domain specification or 01d D4 catalogue table pending its Wave A dossier; `SPLIT` = legacy SWC responsibility distributed across two or more canonical SWCs. Zero legacy SWC IDs appear verbatim in any committed 01d dossier or flagship spec.

| Legacy SWC | Canonical ECU(s) | Canonical SWC realization | Verdict |
|---|---|---|---|
| `SWC-BCM-LIGHT` | `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-BD-HLD-L` | `SWC-BCM-LAMP-EFUSE` + `SWC-BD-LAMP-CTRL` + `SWC-BD-ADB-BEAN` | SPLIT / CD+DD |
| `SWC-BCM-DOOR` | `ECU-BD-BCM`, `ECU-BD-DOOR` | `SWC-BCM-PWRMODE` + `SWC-BD-DOOR-POLICY` + `SWC-BD-AJAR-VETO` | SPLIT / CD+DD |
| `SWC-BCM-WIPER` | `ECU-BD-WIPER` | `SWC-BD-WIPER-SPEED`, `SWC-BD-WIPER-PARK`, `SWC-BD-WIPER-STALL` | DD |
| `SWC-BCM-PWR` | `ECU-BD-BCM` | `SWC-BCM-PWRMODE` | CD (renamed) |
| `SWC-BCM-DIAG` | `ECU-BD-BCM` | `SWC-BCM-GW-DIAG` | CD (renamed) |
| `SWC-DDM-LOCK` | `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-DOOR` | `SWC-BD-DCM-LATCH`, `SWC-BD-DOOR-POLICY` | DD |
| `SWC-DDM-WIN` | `ECU-BD-DCM-FL/FR/RL/RR` | `SWC-BD-DCM-WIN` | DD |
| `SWC-DDM-MIR` | `ECU-BD-DCM-FL/FR`, `ECU-BD-MIRROR` | `SWC-BD-DCM-MIR`, `SWC-BD-MIR-FOLD` | DD |
| `SWC-DDM-DIAG` | `ECU-BD-DCM-FL/FR/RL/RR` | `SWC-BD-DCM-DIAG`, `SWC-BD-DIAG` | DD |
| `SWC-SEAT-POS` | `ECU-BD-SEAT`, `ECU-BD-SCM-D/P` | `SWC-BD-SEAT-ROUTE`, `SWC-BD-SEAT-POS` | DD |
| `SWC-SEAT-MEM` | `ECU-BD-SCM-D` | `SWC-BD-SEAT-MEM` | DD |
| `SWC-SEAT-HVAC` | `ECU-BD-SEAT`, `ECU-BD-SCM-D/P/R` | `SWC-BD-SEAT-HEAT`, `SWC-BD-SEAT-MASSAGE` | DD |
| `SWC-SEAT-OCC` | `ECU-BD-SEAT`, `ECU-BD-SCM-P/R` | `SWC-BD-OCCUP` | DD |
| `SWC-LIGHT-BEAM` | `ECU-BD-LCM`, `ECU-BD-HLD-L` | `SWC-BD-LAMP-CTRL`, `SWC-BD-ADB-BEAN`, `SWC-BD-LED-CURR` | SPLIT / CD+DD |
| `SWC-LIGHT-TURN` | `ECU-BD-LCM`, `ECU-BD-HLD-L` | `SWC-BD-TURN-HAZ`, `SWC-BD-DRL-LEVEL` | SPLIT / CD+DD |
| `SWC-LIGHT-WELCOME` | `ECU-BD-IL`, `ECU-BD-AMB` | `SWC-BD-IL-WELCOME`, `SWC-BD-THEME-SYNC` | DD |
| `SWC-LIGHT-DIAG` | `ECU-BD-LCM`, `ECU-BD-HLD-L` | `SWC-BD-LAMP-DIAG`, `SWC-BD-FAULT-DIAG` | SPLIT / CD+DD |
| `SWC-ZC-IO` | `ECU-ZC-REF`, `ZCU-FL` | `SWC-ZFL-RIM-IO` | CD (renamed) |
| `SWC-ZC-GATEWAY` | `ECU-ZC-REF`, `ZCU-FL`, `ECU-NW-CGW` | `SWC-ZFL-ZGW-TSN`, `SWC-NW-CGW-TSN`, `SWC-NW-S2S-TRANS` | SPLIT / CD |
| `SWC-ZC-POWER` | `ECU-ZC-REF`, `ZCU-FL`, `ECU-EN-PWR`, `ECU-EN-EFUSE` | `SWC-ZFL-PWR-EFUSE` | CD (renamed) |
| `SWC-ZC-UPDATE` | `ECU-ZC-REF`, `ECU-SY-OTA`, `HPC-CENTRAL` | `SWC-OTA-CAMP`, `SWC-OTA-UCMFSM`, `SWC-HPC-UCM-BROKER` | SPLIT / CD |
| `SWC-ADAS-PERCEPT` | `ECU-AD-DC`, `ECU-AD-RC`, `ECU-AD-SF` | `SWC-DC-FUSION-WORLD`, `SWC-DC-SENSOR-SYNC`, `RC-AssocFuse` | SPLIT / CD |
| `SWC-ADAS-PLAN` | `ECU-AD-DC`, `ECU-AD-PLN` | `SWC-DC-PLAN-MRM` | CD |
| `SWC-ADAS-VIF` | `ECU-SY-SAFE`, `ECU-NW-CGW` | `SWC-SY-SAFEGATE`, `SWC-NW-S2S-TRANS` | SPLIT / CD |
| `SWC-ADAS-DMS` | `ECU-AD-DMS` | `DMS-NIRCapture`, `DMS-GazeInfer`, `DMS-Availability`, `DMS-PrivacyGate` | CD (1->4 split) |
| `SWC-VCU-TORQUE` | `ECU-PT-VCU` | `TorqueArb_SW` | DD |
| `SWC-VCU-GEAR` | `ECU-PT-VCU`, `ECU-PT-TCM` | `DriveMode_SW` | DD |
| `SWC-VCU-ENERGY` | `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-EN-REGEN` | `RegenAlloc_SW`, `ChargeGate_Iso15118_SW` | SPLIT / CD+DD |
| `SWC-VCU-THERMAL` | `ECU-PT-TMS`, `ECU-EN-CTHERM` | `SWC-EN-CTH-CEIL`, `SWC-EN-CTH-SAFE` | CD (renamed) |
| `SWC-CDC-HMI` | `ECU-IF-CDC`, `ECU-IF-ICU`, `ECU-IF-DISP` | `SWC-IF-ICU-SHELL` | SPLIT / CD+DD |
| `SWC-CDC-VSTATE` | `ECU-IF-CDC`, `HPC-CENTRAL` | `SWC-HPC-VSTATE-ORCH` | CD (renamed) |
| `SWC-CDC-AUDIO` | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ANC` | domain D5 canonical audio SWCs | DD |
| `SWC-CDC-NAV` | `ECU-IF-NAV` | domain D5 canonical navigation SWCs | DD |
| `SWC-HL-BEAM` | `ECU-BD-HLD-L`, `ECU-BD-HLD-R` | `SWC-BD-ADB-BEAN`, `SWC-BD-DRL-LEVEL`, `SWC-BD-LED-CURR` | CD (1->3 split) |
| `SWC-HL-DIAG` | `ECU-BD-HLD-L`, `ECU-BD-HLD-R` | `SWC-BD-FAULT-DIAG` | CD (renamed) |
| `SWC-HVAC-CTRL` | `ECU-BD-HVAC`, `ECU-EN-CTHERM` | `SWC-BD-BLEND`, `SWC-BD-DEFROST`, `SWC-EN-CTH-CEIL` | SPLIT / CD+DD |
| `SWC-HVAC-HMI` | `ECU-BD-CLIM-Z` | `SWC-BD-ZONE-SETPOINT` | DD |
| `SWC-HVAC-DIAG` | `ECU-BD-HVAC`, `ECU-EN-CTHERM` | `SWC-BD-DIAG`, `SWC-EN-CTH-DIAG` | SPLIT / CD+DD |
| `SWC-RLS-SENSE` | `ECU-BD-RLS` | `SWC-BD-RAIN-CLASS`, `SWC-BD-LUX-CLASS` | DD (1->2 split) |
| `SWC-RLS-DIAG` | `ECU-BD-RLS` | `SWC-BD-LIN-IF`, `SWC-BD-DIAG` | DD |
| `SWC-LWD-LATCH` | `ECU-BD-DCM-FL/FR/RL/RR` | `SWC-BD-DCM-LATCH` (+ 5 `REQ-LWD-LATCH-*` reused in 01d D4 section 4) | DD |
| `SWC-LWD-WIN` | `ECU-BD-DCM-FL/FR/RL/RR` | `SWC-BD-DCM-WIN` | DD |
| `SWC-LWD-DIAG` | `ECU-BD-DCM-FL/FR/RL/RR` | `SWC-BD-DCM-DIAG` | DD |

**Coverage verdict:** all 43 legacy SWC responsibilities have a semantic counterpart in the canonical D1..D8 specification layer; **0 of 43 legacy SWC IDs** are carried forward verbatim into any committed 01d dossier, and **0 of 43** have an explicit legacy-to-canonical ID crosswalk in `ecus/README.md`, `specs/README.md`, or `COVERAGE_MANIFEST.md`. This is a traceability loss, not a functional deletion.

### 3.3 Exact mapping ledger for all 153 canonical IDs

`Legacy provenance` gives the exact legacy package ECU ID(s) whose roles map to each canonical ID (`primary` marks the 12 one-to-one primary anchors). `Committed baseline dossier` links only the 24 committed dossiers; all other IDs are Wave A assignments in `COVERAGE_MANIFEST.md`. `Flagship` lists primary anchors in [01d specs README](../specs/README.md) (101 = HV battery thermal safety; 102 = SDV OTA rollback; 103 = ADAS fail-operational MRM).

| # | Canonical ID | Canonical name | Legacy provenance | Committed baseline dossier | Flagship |
|---:|---|---|---|---|---|
| 1 | `ECU-PT-ECM` | Engine Control Module | `ECU-PTW-VCU` | [`ecu-pt-ecm.md`](../ecus/ecu-pt-ecm.md) | - |
| 2 | `ECU-PT-TCM` | Transmission Control Module | none (canonical-only) | Wave A (manifest) | - |
| 3 | `ECU-PT-PCM` | Powertrain Control Module (ECM+TCM merge) | `ECU-PTW-VCU` | Wave A (manifest) | - |
| 4 | `ECU-PT-BMS` | Battery Management System (master) | `ECU-PTW-VCU` | [`ecu-pt-bms.md`](../ecus/ecu-pt-bms.md) | 101 |
| 5 | `ECU-PT-HCU` | Hybrid Control Unit | `ECU-PTW-VCU` | Wave A (manifest) | - |
| 6 | `ECU-PT-MCU` | Motor Control Unit / Traction Inverter | none (canonical-only) | [`ecu-pt-mcu.md`](../ecus/ecu-pt-mcu.md) | 101 |
| 7 | `ECU-PT-TC` | Turbocharger Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 8 | `ECU-PT-FIC` | Fuel Injection Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 9 | `ECU-PT-EGR` | Exhaust Gas Recirculation ECU | none (canonical-only) | Wave A (manifest) | - |
| 10 | `ECU-PT-TMS` | Thermal Management ECU | none (canonical-only) | Wave A (manifest) | - |
| 11 | `ECU-PT-SSS` | Start-Stop System ECU | none (canonical-only) | Wave A (manifest) | - |
| 12 | `ECU-PT-VCU` | Vehicle Control Unit (torque & energy arbitration) | `ECU-PTW-VCU` (primary) | Wave A (manifest) | - |
| 13 | `ECU-PT-SCR` | Exhaust Aftertreatment / SCR Controller | none (canonical-only) | Wave A (manifest) | - |
| 14 | `ECU-PT-AEX` | Active Exhaust Valve Controller | none (canonical-only) | Wave A (manifest) | - |
| 15 | `ECU-PT-AWD` | AWD / Torque Vectoring Differential Controller | none (canonical-only) | Wave A (manifest) | - |
| 16 | `ECU-PT-ISG` | Integrated Starter Generator Controller | none (canonical-only) | Wave A (manifest) | - |
| 17 | `ECU-PT-CMU` | Battery Cell Monitoring Unit (slave, n-pack) | none (canonical-only) | Wave A (manifest) | - |
| 18 | `ECU-PT-HV-JB` | High-Voltage Junction Box / PDU Controller | none (canonical-only) | Wave A (manifest) | - |
| 19 | `ECU-PT-FUEL` | Fuel Pump / Supply Module Controller | none (canonical-only) | Wave A (manifest) | - |
| 20 | `ECU-PT-EAXLE` | Dual-Motor / eAxle Coordinator | none (canonical-only) | Wave A (manifest) | - |
| 21 | `ECU-CH-ABS` | ABS Control Module | none (canonical-only) | Wave A (manifest) | - |
| 22 | `ECU-CH-ESC` | Electronic Stability Control ECU | none (canonical-only) | [`ecu-ch-esc.md`](../ecus/ecu-ch-esc.md) | - |
| 23 | `ECU-CH-TCS` | Traction Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 24 | `ECU-CH-SRS` | Airbag Control Module / ACM / SRS | none (canonical-only) | Wave A (manifest) | - |
| 25 | `ECU-CH-BBW` | Brake-by-Wire ECU | none (canonical-only) | [`ecu-ch-bbw.md`](../ecus/ecu-ch-bbw.md) | 101, 103 |
| 26 | `ECU-CH-ASUS` | Adaptive Suspension ECU | none (canonical-only) | Wave A (manifest) | - |
| 27 | `ECU-CH-EPS` | Electric Power Steering ECU | none (canonical-only) | [`ecu-ch-eps.md`](../ecus/ecu-ch-eps.md) | 103 |
| 28 | `ECU-CH-CA` | Collision Avoidance ECU | none (canonical-only) | Wave A (manifest) | - |
| 29 | `ECU-CH-HSA` | Hill Start Assist ECU | none (canonical-only) | Wave A (manifest) | - |
| 30 | `ECU-CH-EPB` | Electronic Parking Brake ECU | none (canonical-only) | Wave A (manifest) | - |
| 31 | `ECU-CH-RWS` | Rear-Wheel Steering Controller | none (canonical-only) | Wave A (manifest) | - |
| 32 | `ECU-CH-ARS` | Active Roll Stabilization Controller | none (canonical-only) | Wave A (manifest) | - |
| 33 | `ECU-CH-TPMS` | Tire Pressure Monitoring ECU | none (canonical-only) | Wave A (manifest) | - |
| 34 | `ECU-CH-VDC` | Vehicle Dynamics Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 35 | `ECU-CH-SCM` | Suspension Control Module (ride-height variant) | none (canonical-only) | Wave A (manifest) | - |
| 36 | `ECU-CH-EBCM` | Brake Control Module / EBCM (ABS+ESC merge) | none (canonical-only) | Wave A (manifest) | - |
| 37 | `ECU-CH-PED` | Pedal Simulator / Pedal Feel ECU | none (canonical-only) | Wave A (manifest) | - |
| 38 | `ECU-CH-BBW-RED` | Brake-by-Wire Redundancy / Backup ECU | none (canonical-only) | Wave A (manifest) | - |
| 39 | `ECU-CH-CAMB` | Active Camber / Toe Actuator ECU | none (canonical-only) | Wave A (manifest) | - |
| 40 | `ECU-CH-CDC` | Continuous Damping Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 41 | `ECU-CH-CRASH` | Crash / Restraint Sensor Interface ECU | none (canonical-only) | Wave A (manifest) | - |
| 42 | `ECU-CH-PED-PROT` | Pedestrian Protection / Active Hood & AVAS | none (canonical-only) | Wave A (manifest) | - |
| 43 | `ECU-AD-RC` | Radar & Camera ECU | `ECU-ADAS-DC` | [`ecu-ad-rc.md`](../ecus/ecu-ad-rc.md) | - |
| 44 | `ECU-AD-LKA` | Lane-Keeping Assist ECU | none (canonical-only) | Wave A (manifest) | - |
| 45 | `ECU-AD-ACC` | Adaptive Cruise Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 46 | `ECU-AD-BSM` | Blind Spot Monitoring ECU | none (canonical-only) | Wave A (manifest) | - |
| 47 | `ECU-AD-PA` | Parking Assist ECU | none (canonical-only) | Wave A (manifest) | - |
| 48 | `ECU-AD-DMS` | Driver Monitoring System ECU | `ECU-ADAS-DC` | [`ecu-ad-dms.md`](../ecus/ecu-ad-dms.md) | - |
| 49 | `ECU-AD-LID` | LiDAR ECU | none (canonical-only) | Wave A (manifest) | - |
| 50 | `ECU-AD-V2X` | V2X Communication ECU | none (canonical-only) | Wave A (manifest) | - |
| 51 | `ECU-AD-SVC` | Surround View Camera ECU | none (canonical-only) | Wave A (manifest) | - |
| 52 | `ECU-AD-TSR` | Traffic Sign Recognition ECU | none (canonical-only) | Wave A (manifest) | - |
| 53 | `ECU-AD-CA` | Collision Avoidance (redundant channel to ECU-CH-CA) | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 54 | `ECU-AD-DC` | Central ADAS Domain Controller | `ECU-ADAS-DC` (primary) | [`ecu-ad-dc.md`](../ecus/ecu-ad-dc.md) | - |
| 55 | `ECU-AD-FR` | Front / Corner Radar ECU (multi-instance) | none (canonical-only) | Wave A (manifest) | - |
| 56 | `ECU-AD-NV` | Night Vision ECU | none (canonical-only) | Wave A (manifest) | - |
| 57 | `ECU-AD-ADS` | Automated Driving HPC (L3/L4 fail-operational) | none (canonical-only) | Wave A (manifest) | - |
| 58 | `ECU-AD-SF` | Sensor Fusion vECU | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 59 | `ECU-AD-PLN` | Motion Planning / Behaviour vECU | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 60 | `ECU-AD-CTRL` | ADS Vehicle Control / Fail-Operational vECU | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 61 | `ECU-AD-CAM-F` | Front Camera Module ECU | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 62 | `ECU-AD-CAM-R` | Rear / Side Camera ECU (multi-instance) | none (canonical-only) | Wave A (manifest) | - |
| 63 | `ECU-AD-USS` | Ultrasonic / Parking Sensor ECU | none (canonical-only) | Wave A (manifest) | - |
| 64 | `ECU-AD-MAP` | HD Map / Localisation vECU | none (canonical-only) | Wave A (manifest) | - |
| 65 | `ECU-BD-BCM` | Body Control Module | `ECU-BODY-BCM` (primary) +  | [`ecu-bd-bcm.md`](../ecus/ecu-bd-bcm.md) | - |
| 66 | `ECU-BD-HVAC` | HVAC Control ECU | `ECU-BODY-HVAC` (primary) + `ECU-PTW-VCU` | Wave A (manifest) | - |
| 67 | `ECU-BD-PEPS` | Smart Key & Immobilizer / PEPS | none (canonical-only) | [`ecu-bd-peps.md`](../ecus/ecu-bd-peps.md) | - |
| 68 | `ECU-BD-SEAT` | Seat Control ECU (driver/passenger/rear) | `ECU-BODY-SEAT` (primary) | Wave A (manifest) | - |
| 69 | `ECU-BD-SRF` | Sunroof Control Unit | none (canonical-only) | Wave A (manifest) | - |
| 70 | `ECU-BD-PTG` | Power Tailgate ECU | `ECU-BODY-LWD` | Wave A (manifest) | - |
| 71 | `ECU-BD-SG` | Smart Glass / Electrochromic ECU | none (canonical-only) | Wave A (manifest) | - |
| 72 | `ECU-BD-IL` | Interior Lighting Control ECU | `ECU-BODY-BCM` + `ECU-BODY-LIGHT` | Wave A (manifest) | - |
| 73 | `ECU-BD-DOOR` | Door Control ECU (aggregate entry) | `ECU-BODY-DDM` (primary) + `ECU-BODY-BCM`, `ECU-BODY-LWD` | Wave A (manifest) | - |
| 74 | `ECU-BD-WIPER` | Wiper Control ECU | `ECU-BODY-BCM` + `ECU-BODY-RLS` | Wave A (manifest) | - |
| 75 | `ECU-BD-LCM` | Lighting Control Module | `ECU-BODY-LIGHT` (primary) + `ECU-BODY-BCM`, `ECU-BODY-RLS` | Wave A (manifest) | - |
| 76 | `ECU-BD-DCM-FL` | Door Control Module — Front Left | `ECU-BODY-LWD` (primary) + `ECU-BODY-DDM` | Wave A (manifest) | - |
| 77 | `ECU-BD-DCM-FR` | Door Control Module — Front Right | `ECU-BODY-DDM` + `ECU-BODY-LWD` | Wave A (manifest) | - |
| 78 | `ECU-BD-DCM-RL` | Door Control Module — Rear Left | `ECU-BODY-DDM` + `ECU-BODY-LWD` | Wave A (manifest) | - |
| 79 | `ECU-BD-DCM-RR` | Door Control Module — Rear Right | `ECU-BODY-DDM` + `ECU-BODY-LWD` | Wave A (manifest) | - |
| 80 | `ECU-BD-SCM-D` | Seat Control Module — Driver (memory/massage) | `ECU-BODY-SEAT` | Wave A (manifest) | - |
| 81 | `ECU-BD-SCM-P` | Seat Control Module — Passenger | `ECU-BODY-SEAT` | Wave A (manifest) | - |
| 82 | `ECU-BD-SCM-R` | Seat Control Module — Rear | `ECU-BODY-SEAT` | Wave A (manifest) | - |
| 83 | `ECU-BD-AMB` | Ambient Lighting Controller | `ECU-BODY-BCM` + `ECU-BODY-LIGHT` | Wave A (manifest) | - |
| 84 | `ECU-BD-HLD-L` | Adaptive Matrix Headlight ECU — Left | `ECU-BODY-HLD` (primary) + `ECU-BODY-BCM`, `ECU-BODY-LIGHT` | [`ecu-bd-hld-l.md`](../ecus/ecu-bd-hld-l.md) | - |
| 85 | `ECU-BD-HLD-R` | Adaptive Matrix Headlight ECU — Right | `ECU-BODY-BCM` + `ECU-BODY-HLD` + `ECU-BODY-LIGHT` | Wave A (manifest) | - |
| 86 | `ECU-BD-CLIM-Z` | Multi-Zone Climate Control ECU | `ECU-BODY-HVAC` | Wave A (manifest) | - |
| 87 | `ECU-BD-RLS` | Rain / Light Sensor ECU | `ECU-BODY-RLS` (primary) | Wave A (manifest) | - |
| 88 | `ECU-BD-MIRROR` | Mirror Fold / Dimming / Camera ECU | `ECU-BODY-DDM` | Wave A (manifest) | - |
| 89 | `ECU-BD-HORN` | Horn & Alert Actuator ECU | none (canonical-only) | Wave A (manifest) | - |
| 90 | `ECU-BD-AQ` | Air Quality / Fragrance / Ioniser ECU | none (canonical-only) | Wave A (manifest) | - |
| 91 | `ECU-BD-COL` | Steering Column / Wheel Controls ECU | none (canonical-only) | Wave A (manifest) | - |
| 92 | `ECU-BD-KICK` | Kick Sensor / Power Trunk Access ECU | none (canonical-only) | Wave A (manifest) | - |
| 93 | `ECU-BD-SUNSH` | Power Sunshade / Panoramic Roof ECU | none (canonical-only) | Wave A (manifest) | - |
| 94 | `ECU-IF-ICU` | Infotainment Control Unit / IVI Head Unit | `ECU-IVI-CDC` | [`ecu-if-icu.md`](../ecus/ecu-if-icu.md) | - |
| 95 | `ECU-IF-TEL` | Telematics Control Unit | none (canonical-only) | [`ecu-if-tel.md`](../ecus/ecu-if-tel.md) | - |
| 96 | `ECU-IF-NAV` | Navigation ECU / vECU | `ECU-IVI-CDC` | Wave A (manifest) | - |
| 97 | `ECU-IF-AUD` | Audio System ECU | `ECU-IVI-CDC` | Wave A (manifest) | - |
| 98 | `ECU-IF-HUD` | Head-Up Display ECU | none (canonical-only) | [`ecu-if-hud.md`](../ecus/ecu-if-hud.md) | - |
| 99 | `ECU-IF-IC` | Digital Instrument Cluster ECU | `ECU-IVI-CDC` | Wave A (manifest) | - |
| 100 | `ECU-IF-GEST` | Gesture Control ECU | none (canonical-only) | Wave A (manifest) | - |
| 101 | `ECU-IF-VR` | Voice Recognition ECU | none (canonical-only) | Wave A (manifest) | - |
| 102 | `ECU-IF-RSE` | Rear Seat Entertainment ECU | none (canonical-only) | Wave A (manifest) | - |
| 103 | `ECU-IF-AMP` | Premium Audio Amplifier / DSP ECU | none (canonical-only) | Wave A (manifest) | - |
| 104 | `ECU-IF-CDC` | Cockpit / Cluster Domain Controller | `ECU-IVI-CDC` (primary) | Wave A (manifest) | - |
| 105 | `ECU-IF-ANC` | Active Noise Cancellation vECU | none (canonical-only) | Wave A (manifest) | - |
| 106 | `ECU-IF-DKEY` | Smartphone / Digital Key vECU | none (canonical-only) | Wave A (manifest) | - |
| 107 | `ECU-IF-ECL` | eCall / Emergency Services Module | none (canonical-only) | Wave A (manifest) | - |
| 108 | `ECU-IF-WIFI` | Wi-Fi / BT / UWB Connectivity Module | none (canonical-only) | Wave A (manifest) | - |
| 109 | `ECU-IF-DISP` | Display / Graphics Compositor vECU | none (canonical-only) | Wave A (manifest) | - |
| 110 | `ECU-IF-MIC` | Cabin Mic Array / Voice Front-End ECU | none (canonical-only) | Wave A (manifest) | - |
| 111 | `ECU-IF-MFM` | Media & Flow Manager vECU | none (canonical-only) | Wave A (manifest) | - |
| 112 | `ECU-EN-OBC` | Onboard Charger ECU | none (canonical-only) | [`ecu-en-obc.md`](../ecus/ecu-en-obc.md) | - |
| 113 | `ECU-EN-DCDC` | DC-DC Converter ECU | none (canonical-only) | [`ecu-en-dcdc.md`](../ecus/ecu-en-dcdc.md) | 101 |
| 114 | `ECU-EN-REGEN` | Regenerative Braking ECU | `ECU-PTW-VCU` | Wave A (manifest) | - |
| 115 | `ECU-EN-WPT` | Wireless Charging ECU | none (canonical-only) | Wave A (manifest) | - |
| 116 | `ECU-EN-SOLAR` | Solar Panel Management ECU | none (canonical-only) | Wave A (manifest) | - |
| 117 | `ECU-EN-CCM` | Charging Control Module / Charge Port | none (canonical-only) | Wave A (manifest) | - |
| 118 | `ECU-EN-HEAT` | Heat Pump / Refrigerant Compressor ECU | none (canonical-only) | Wave A (manifest) | - |
| 119 | `ECU-EN-BTHERM` | Battery Thermal Loop ECU | none (canonical-only) | Wave A (manifest) | - |
| 120 | `ECU-EN-CTHERM` | Cabin Thermal / PTC Heater ECU | `ECU-BODY-HVAC` + `ECU-PTW-VCU` | [`ecu-en-ctherm.md`](../ecus/ecu-en-ctherm.md) | 101 |
| 121 | `ECU-EN-PWR` | Power Mode / Quiescent Current Manager vECU | `ECU-BODY-BCM` | Wave A (manifest) | - |
| 122 | `ECU-EN-V2L` | V2L / V2G Bidirectional Power ECU | none (canonical-only) | Wave A (manifest) | - |
| 123 | `ECU-EN-IBS` | 12V Battery / Intelligent Battery Sensor ECU | none (canonical-only) | Wave A (manifest) | - |
| 124 | `ECU-EN-EFUSE` | Power Distribution / eFuse Controller | `ECU-ZONE-ZCU` | Wave A (manifest) | - |
| 125 | `ECU-EN-COOLP` | Coolant Pump / Valve Actuator ECU | none (canonical-only) | Wave A (manifest) | - |
| 126 | `ECU-EN-ISO15118` | EVCC / ISO 15118 Comms vECU (in-vehicle) | none (canonical-only) | Wave A (manifest) | - |
| 127 | `ECU-EN-TSUP` | Thermal Supervisor / Loop Arbitration vECU | none (canonical-only) | Wave A (manifest) | - |
| 128 | `ZCU-FL` | Front-Left Zonal Controller / Gateway | `ECU-BODY-BCM` + `ECU-ZONE-ZCU` | [`zcu-fl.md`](../ecus/zcu-fl.md) | 102, 103 |
| 129 | `ZCU-FR` | Front-Right Zonal Controller / Gateway | `ECU-ZONE-ZCU` | Wave A (manifest) | - |
| 130 | `ZCU-RL` | Rear-Left Zonal Controller / Gateway | `ECU-BODY-BCM` + `ECU-ZONE-ZCU` | Wave A (manifest) | - |
| 131 | `ZCU-RR` | Rear-Right Zonal Controller / Gateway | `ECU-ZONE-ZCU` | Wave A (manifest) | - |
| 132 | `HPC-CENTRAL` | Central Vehicle / Orchestration HPC (middle) | none (canonical-only) | [`hpc-central.md`](../ecus/hpc-central.md) | 102 |
| 133 | `HPC-ADAS` | ADAS / Automated Driving HPC (upper) | `ECU-ADAS-DC` | Wave A (manifest) | - |
| 134 | `HPC-COCKPIT` | Cockpit / Infotainment HPC (upper) | `ECU-IVI-CDC` | Wave A (manifest) | - |
| 135 | `ECU-NW-CGW` | Central Gateway ECU | `ECU-ZONE-ZCU` | [`ecu-nw-cgw.md`](../ecus/ecu-nw-cgw.md) | 102 |
| 136 | `ECU-NW-FW` | Firewall & Security ECU | none (canonical-only) | Wave A (manifest) | - |
| 137 | `ECU-NW-SW` | Ethernet / TSN Switch ECU | `ECU-ZONE-ZCU` | Wave A (manifest) | - |
| 138 | `ECU-NW-BGW` | Backbone / Service Gateway vECU | none (canonical-only) | Wave A (manifest) | - |
| 139 | `ECU-NW-TSYNC` | Time Sync / gPTP Grandmaster vECU | none (canonical-only) | Wave A (manifest) | - |
| 140 | `ECU-NW-DIAG` | Diagnostics / DoIP Router ECU | none (canonical-only) | Wave A (manifest) | - |
| 141 | `ECU-ZC-REF` | Zone Controller (baseline package `ecus/zone-controller`) | `ECU-ZONE-ZCU` (primary) + `ECU-BODY-BCM` | Wave A (manifest) | - |
| 142 | `ECU-SY-OTA` | OTA Update ECU / Campaign Orchestrator | `ECU-ZONE-ZCU` | [`ecu-sy-ota.md`](../ecus/ecu-sy-ota.md) | 102 |
| 143 | `ECU-SY-VHM` | Vehicle Health Monitoring ECU | none (canonical-only) | Wave A (manifest) | - |
| 144 | `ECU-SY-SEC` | Security / TARA & Intrusion Detection ECU | none (canonical-only) | [`ecu-sy-sec.md`](../ecus/ecu-sy-sec.md) | 102 |
| 145 | `ECU-SY-HSM` | Hardware Security Module / Key Management ECU | none (canonical-only) | Wave A (manifest) | - |
| 146 | `ECU-SY-SAFE` | Safety Supervisor / Watchdog & Fail-Safe ECU | none (canonical-only) | [`ecu-sy-safe.md`](../ecus/ecu-sy-safe.md) | 103 |
| 147 | `ECU-SY-DCM` | Diagnostics Communication Manager vECU | `ECU-BODY-BCM` | Wave A (manifest) | - |
| 148 | `ECU-SY-DEM` | Diagnostic Event Manager vECU | `ECU-BODY-BCM` | Wave A (manifest) | - |
| 149 | `ECU-SY-EDR` | Vehicle Data Recorder / Event Data Recorder | none (canonical-only) | Wave A (manifest) | - |
| 150 | `ECU-SY-SOC` | Security Operations Centre Interface vECU | none (canonical-only) | Wave A (manifest) | - |
| 151 | `ECU-SY-PKI` | Certificate / PKI Provisioning vECU | none (canonical-only) | Wave A (manifest) | - |
| 152 | `ECU-SY-BOOT` | Firmware / Bootloader Orchestrator vECU | none (canonical-only) | Wave A (manifest) | - |
| 153 | `ECU-SY-UCM` | Update & Configuration Manager (AUTOSAR AP UCM) | `ECU-ZONE-ZCU` | Wave A (manifest) | - |

**Ledger totals:** 153 canonical IDs = 12 primary legacy anchors + 44 canonical IDs receiving split/host/consumer roles from the 12 legacy packages + 97 canonical-only IDs with no legacy package provenance. Committed baseline dossiers: 24. Flagship primary anchors: 15 distinct canonical IDs (101: 5, 102: 5, 103: 5, with `ECU-CH-BBW` and `ZCU-FL` shared across two flagships).

### 3.4 Flagship V-cycle mapping (001..003 vs 101..103)

| Legacy flagship | Source handbook IDs | Legacy ECU / SWC anchors | Legacy `REQ-*` rows | Canonical counterpart / relation | 01d flagship |
|---|---|---|---:|---|---|
| [001-walk-away-locking](../../../specs/001-walk-away-locking/spec.md) | `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `StR-BODY-ACCESS-003` | `ECU-BODY-BCM` / `SWC-BCM-DOOR`; `ECU-BODY-DDM` / `SWC-DDM-LOCK` | 30 | Body access feature; no 101..103 replacement. Canonical anchors `ECU-BD-BCM`, `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-PEPS`; 01d D4 level chain cites `REQ-BODY-DOOR-014` and `SCN-BODY-DOOR-021`/`022` via `UC-BCM-01` in `ecu-bd-bcm.md:138`. | None (complementary) |
| [002-auto-light-control](../../../specs/002-auto-light-control/v-model/requirements.md) | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012` | `ECU-BODY-BCM` / `SWC-BCM-LIGHT`, `SWC-BCM-PWR`, `SWC-BCM-DIAG`, `SWC-BCM-WIPER`; `ECU-BODY-LIGHT` / `SWC-LIGHT-BEAM`, `SWC-LIGHT-DIAG` | 25 | Exterior lighting feature; no 101..103 replacement. Canonical anchors `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-BD-HLD-L/R`, `ECU-BD-RLS`; `ecu-bd-bcm.md:142-143` traces `REQ-BODY-EXT-011`/`012`. | None (complementary) |
| [003-anti-pinch-window](../../../specs/003-anti-pinch-window/spec.md) | `REQ-BODY-WIN-001`..`REQ-BODY-WIN-010` | `ECU-BODY-DDM` / `SWC-DDM-WIN`; `ECU-BODY-LWD` / `SWC-LWD-WIN` | 28 | Window anti-pinch feature; no 101..103 replacement. Canonical anchors `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR`; 01d D4 level chain reuses `REQ-LWD-LATCH-002..005,015` from `SWC-LWD-LATCH.md`. | None (complementary) |
| - | `DOM-HV` / D1, D6, D8, D2 | 30 canonical IDs cited across 101 artefacts | 29 | New cross-domain HV battery thermal runaway, isolation, contactor and cooling escalation; primary anchors `ECU-PT-BMS`, `ECU-PT-MCU`, `ECU-EN-DCDC`, `ECU-EN-CTHERM`, `ECU-CH-BBW`. | [101-hv-battery-thermal-safety](../specs/101-hv-battery-thermal-safety/specification.md) |
| - | `DOM-OTA` / D8, D7 | 25 canonical IDs cited across 102 artefacts | 19 | New UN R156 01-series campaign, A/B slot rollback and RXSWIN gate; primary anchors `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-CGW`, `ZCU-FL`, `HPC-CENTRAL`. | [102-sdv-ota-rollback-campaign](../specs/102-sdv-ota-rollback-campaign/specification.md) |
| - | `DOM-MRM` / D3, D2, D8 | 37 canonical IDs cited across 103 artefacts (plus documented role alias `ECU-AD-SAFETY-ISLAND` and wildcard `ECU-AD`) | 33 | New SOTIF / fail-operational perception-to-actuation MRM chain; primary anchors `ECU-AD-*`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-SY-SAFE`. | [103-adas-fail-operational-mrm](../specs/103-adas-fail-operational-mrm/specification.md) |

**Result:** 101..103 are **disjoint and complementary** to 001..003 (different features, different canonical domains, zero shared requirement IDs). Legacy 001..003 are not duplicated by 101..103, but neither are they linked to a canonical 153-ID dossier owner beyond the single 01d D4 link to `specs/001-walk-away-locking/v-model/requirements.md` (`domains/04-body-comfort-lighting.md:7,595`).

---

## 4. Gaps and duplicates

### 4.1 Coverage lost (traceability loss, not artefact deletion)

| ID | Finding | Exact evidence | Impact |
|---|---|---|---|
| L-1 | 0 of 43 legacy SWC IDs are referenced in any 01d dossier or flagship spec. | All 43 `ecus/*/swcs/SWC-*.md`; 0 matches across `book/01d-domain-ecu-vmodel/**/*.md`. | SWC-level design, use-case and scenario anchors cannot be traversed from canonical dossiers back to legacy packages. |
| L-2 | 532 of 537 distinct SWC-level `REQ-*` IDs have no 01d counterpart; only 5 `REQ-LWD-LATCH-*` IDs are reused. | `ecus/*/swcs/*.md` and `ecus/*/requirements-trace.md` vs `book/01d-domain-ecu-vmodel/**/*.md`; 5 matches at `domains/04-body-comfort-lighting.md:172-174`. | Requirement coverage is intact in the frozen legacy layer but not mapped to the 153-ID canonical catalogue. |
| L-3 | 237 of 270 distinct `REQ-BODY-*` / `SCN-BODY-*` references inside `ecus/` have no 01d cross-reference; 33 do. | `ecus/` census (270 distinct tokens: 162 `REQ-BODY-*`, 108 `SCN-BODY-*`, including umbrella prefix forms) vs 36 distinct 01d references (20 in `domains/04-body-comfort-lighting.md`, 25 across 8 dossiers, with overlap); 33 of the 36 also occur in `ecus/`. | Body handbook `REQ-BODY-*` remain defined and authoritative in `book/02-domains/body/04-requirements/requirements-catalogue.md`, but canonical allocation is untraced for most IDs. |
| L-4 | 83 requirement rows in 001..003 have zero trace links from 101..103. | `specs/001..003/v-model/requirements.md` (30/25/28) vs `book/01d-domain-ecu-vmodel/specs/101..103/*` (29/19/33); 0 legacy ID matches. | Feature-level body V-cycles remain approved but isolated from the canonical 153-ID flagship chain. |
| L-5 | Only 3 of 12 primary canonical mappings had a committed baseline dossier at Wave 1 (`ECU-BD-BCM`, `ECU-AD-DC`, `ECU-BD-HLD-L`); 9 depend on Wave A completion. | `COVERAGE_MANIFEST.md` sections Completed before Wave A (24) and Wave A agent assignments. | Until Wave A lands, the 12 legacy packages are the only published dossiers for 9 of their own primary canonical successors. |
| L-6 | Both legacy READMEs omit the authoritative 153-ID dossier layer and the 101..103 flagship specs. | `ecus/README.md:1-138`; `specs/README.md:1-75`. | Readers of the legacy entry points cannot discover the canonical superset or its coverage contract. |

### 4.2 Duplicates and competing identities

| ID | Finding | Exact evidence | Impact |
|---|---|---|---|
| D-1 | `SWC-BCM-*` prefix reused with different member sets in legacy and canonical layers. | Legacy: `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` (`ecus/README.md:15`). Canonical dossier: `SWC-BCM-LAMP-EFUSE`, `SWC-BCM-PWRMODE`, `SWC-BCM-GW-DIAG` (`ecu-bd-bcm.md:279-281`). | Two different SWC taxonomies share one prefix; naive ID-matching produces false equivalence. |
| D-2 | `REQ-BCM-*` prefix reused with different coding schemes. | Legacy SWC-role-coded `REQ-BCM-LIGHT-NNN` etc. (50 `REQ-BCM-*` IDs in `ecus/bcm/`); 01d category-coded `REQ-BCM-CF-/DI-/FN-/IF-/PT-/SE-*` (26 IDs in `ecu-bd-bcm.md`). | Same prefix, disjoint namespaces; global uniqueness claim at `ecus/README.md:126` is misleading. |
| D-3 | 5 exact duplicate requirement IDs across layers without explicit ownership note. | `REQ-LWD-LATCH-002`, `-003`, `-004`, `-005`, `-015` defined in `ecus/latch-window-driver/swcs/SWC-LWD-LATCH.md:120-123,133` and referenced in `book/01d-domain-ecu-vmodel/domains/04-body-comfort-lighting.md:172-174`. | Intentional reuse, but `check_repo.mjs` only checks `REQ-BODY-*`, so cross-layer requirement ID ownership is not machine-enforced. |
| D-4 | Unscoped `REQ-001`..`REQ-015` repeated across three approved legacy specs. | `specs/001-walk-away-locking/v-model/requirements.md`, `002...`, `003...`: 13 unscoped `REQ-001`..`REQ-013` IDs appear in all three sets; `REQ-014`/`REQ-015` appear in 001 and 003. | Spec-local uniqueness holds; repository-wide ID search returns three unrelated requirements for `REQ-001`. |
| D-5 | Two competing claims of which ECU IDs are canonical. | `book/01b-vehicle-variants/variant-to-ecu-allocation.md:8` (all 12 legacy ECU IDs claimed canonical); `ecus/README.md:126` (IDs claimed unique across `book/`, `ecus/` and `specs/`) vs 153-ID [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) where none of the 12 legacy IDs appear verbatim. | Downstream variant matrices and reviewers can mistake legacy IDs for canonical IDs. |
| D-6 | Divergent SWC inventories for the same canonical ID between D1/D4 domain tables and committed dossiers. | 01d D4 `ECU-BD-HLD-L` (`domains/04-body-comfort-lighting.md:549`) lists `SWC-BD-ADB-BEAN`, `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING`, `SWC-BD-THERM-DERATE`; `ecu-bd-hld-l.md` section 6 has `SWC-BD-ADB-BEAN`, `SWC-BD-LED-CURR`, `SWC-BD-DRL-LEVEL`, `SWC-BD-FAULT-DIAG` (3 of 4 differ). Also 01c D4 `ECU-BD-DCM-FL` (`:110`) uses legacy `SWC-DDM-*` while 01d D4 (`:541`) uses `SWC-BD-DCM-*`; 01d D1 `ECU-PT-VCU` uses `PedalAcq_SW` etc., not legacy `SWC-VCU-*`. | Duplicate SWC identities per canonical ECU; traceability from domain to dossier SWC is broken. |
| D-7 | Multiple canonical `SWC-BD-DIAG` instances across 29 D4 canonical IDs. | `domains/04-body-comfort-lighting.md:530-558`. | Reusable domain SWC name is intentional, but must be instantiated with ECU qualification (`<canonical-id>/SWC-BD-DIAG`) when tracing from legacy `SWC-*-DIAG` SWCs. |

### 4.3 Stale links, IDs, and naming

| ID | Path:line | Stale item | Exact minimal fix | Owner |
|---|---|---|---|---|
| S-1 | `ecus/README.md:5,126`; `specs/README.md:11,61` | Markdown links to `../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (local-only path forbidden by [agent brief](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) section 4; resolves in `check_repo.mjs` but violates publication guardrail). | Replace links with plain code `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`. | Main agent |
| S-2 | `ecus/README.md:16-26` | 28 of 43 SWCs in the `SWCs` column are plain code although their `.md` files exist; only 15 are linked. | Link all 28 remaining `swcs/SWC-*.md` files. | Main agent |
| S-3 | `ecus/README.md:71` | Self-looping relative link `[lighting driver](../ecus/lighting-driver/README.md)` from inside `ecus/`. | Change to `[lighting driver](lighting-driver/README.md)`. | Main agent |
| S-4 | `ecus/README.md:107` | Placeholder prose "access-and-security function page (when published)"; page now exists. | Link `[access and security](../book/02-domains/body/03-functions/access-and-security.md)`. | Main agent |
| S-5 | `ecus/README.md:40-66` | Mermaid labels contain `<br/>` and unquoted-ASCII violations against brief section 4; diagram shows 8 of 12 legacy ECUs. | Replace `<br/>` with spaces inside quoted ASCII labels; add one sentence that the diagram covers the original 8 of 12 legacy ECUs. | Main agent |
| S-6 | `ecus/README.md:4,128-138` | "Draft baseline, 2026-12-25", "Status in this wave", "Wave C - ..." owner rows are stale after the 01d upgrade. | Relabel as frozen pre-canonical baseline and point ownership of all 153 canonical dossiers to `COVERAGE_MANIFEST.md`. | Main agent |
| S-7 | `specs/README.md:6,8-12,24,29-39` | Legacy-only chain `ATP/SCN -> SYS/STP/STS -> ARCH/ITP/ITS -> MOD/UTP/UTS -> HAZ`, Layer 1 described as only `book/` and `ecus/`, "ten canonical V-Model artifacts" stated globally, no pointer to 101..103 or their six-artifact v0.7.2 layout. | Qualify as legacy 001..003 conventions; add canonical 101..103 pointer and six-artifact note. | Main agent |
| S-8 | `specs/README.md:16-20` | Feature index lists legacy `ECU-BODY-*` anchors only, no canonical 153-ID anchors. | Add `Canonical ECU anchor(s)` column using Section 3.1 / 3.4 mappings. | Main agent |
| S-9 | `book/01d-domain-ecu-vmodel/specs/README.md:8` | Cites `AUTOSAR AP R24-11 UCM`; current baseline is R26-11 (published 2026-12-01) per [wave1-protocol-verification.md](./wave1-protocol-verification.md) W1P-F2 and [agent brief](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) section 4. | Update to `AUTOSAR AP R26-11 UCM` while retaining R24-11 as version-pinned source URL where cited. | Main agent |
| S-10 | `book/01d-domain-ecu-vmodel/specs/103-adas-fail-operational-mrm/{design.md:16,plan.md:18,specification.md:30,traceability-matrix.md:12}` | Non-canonical token `ECU-AD-SAFETY-ISLAND` and bare `ECU-AD` wildcard in `specs/README.md:9`. | Already explicitly labelled a role alias (not a 154th census ID); add a legend in the 01d specs README so readers do not count it as canonical. | Main agent |
| S-11 | `book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md:5` | "remains valid" without stating the legacy IDs are pre-canonical. | Add "pre-canonical legacy namespace; see [coverage audit](./legacy-vs-vmodel-coverage-audit.md)". | Main agent |

---

## 5. Risk rating

| Risk | Rating | Rationale | Mitigation |
|---|---|---|---|
| Broken documentation links or duplicate handbook ID definitions introduced by this audit | **Low** | Report uses only verified relative links, no Mermaid blocks, no new REQ-BODY definitions. | `node scripts/check_repo.mjs` verification (Section 7). |
| Legacy readers miss the canonical 153-ID dossier superset and 101..103 flagship specs | **High** | Both legacy READMEs are the entry points for 12 packages / 43 SWCs and 001..003, yet neither links to `COVERAGE_MANIFEST.md`, the canonical catalogue, or 01d flagship specs. | Apply minimal edits in Section 6 first (E1-E10, F1-F7). |
| False equivalence between legacy and canonical ID namespaces | **High** | `SWC-BCM-*` and `REQ-BCM-*` reuse prefixes with different members/codings (D-1, D-2); 12 legacy IDs asserted canonical elsewhere (D-5). | Publish the 12-package and 43-SWC crosswalk in `ecus/README.md` and mark legacy IDs pre-canonical. |
| Untraced body-domain requirement and scenario coverage | **Medium** | 532/537 SWC requirements and 237/270 body req/scenario references have no explicit 01d cross-reference, though no legacy artefact is deleted. | Add the crosswalk and label `REQ-BODY-*` ownership in `book/02-domains/body/04-requirements/`; keep 001..003 approved. |
| Wave A completion gap for 9 of 12 primary canonical successors | **Medium** | At committed baseline only 3/12 primary canonical IDs have dossiers; Wave A agents are actively writing the remaining 129 canonical dossiers. | Re-run `COVERAGE_MANIFEST.md` counters and this audit section 3.3 after Wave A integration. |
| Standards/edition drift in legacy and flagship indices | **Low** | `ISO 14229-1:2020` in 5 legacy level-chain files and `AUTOSAR AP R24-11` in `01d/specs/README.md:8`; no forbidden exact-token organisation names in this report. | Align to `ISO 14229-1:2026` and `AUTOSAR R26-11` in a later editorial pass (S-9). |

---

## 6. Recommended edits (prose and table; NOT applied)

Per ownership rules, **no edits were made** to `ecus/README.md` or `specs/README.md`. The following are the exact minimal edits for the main agent. All paths below are relative to each README own directory so they can be applied verbatim.

### 6.1 `ecus/README.md` - minimal edit set

| # | Location | Exact minimal edit |
|---|---|---|
| E1 | Line 4 | Change `**Status:** Draft baseline, 2026-12-25` to `**Status:** Frozen pre-canonical legacy baseline (2026-12-25)` and append `[COVERAGE_MANIFEST.md](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md)` to the Related line. |
| E2 | Line 5 | Remove the Markdown link to `../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` and render it as plain code `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (local-only). Append `[153-entry canonical catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md)` and `[legacy-vs-V-Model coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)`. |
| E3 | After line 9 | Insert a short paragraph and 12-row crosswalk table: "These 12 ECU IDs and 43 SWCs are pre-canonical legacy identifiers. Their exact mapping to the 153 canonical IDs is recorded in `[legacy-vs-V-Model coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)` section 3.1; committed upgraded dossiers are linked in section 3.3." List `ECU-BODY-BCM -> ECU-BD-BCM`, `ECU-BODY-DDM -> ECU-BD-DOOR / ECU-BD-DCM-FL..RR`, `ECU-BODY-SEAT -> ECU-BD-SEAT / ECU-BD-SCM-D/P/R`, `ECU-BODY-LIGHT -> ECU-BD-LCM / ECU-BD-IL / ECU-BD-AMB`, `ECU-ZONE-ZCU -> ECU-ZC-REF / ZCU-FL..RR`, `ECU-ADAS-DC -> ECU-AD-DC / HPC-ADAS`, `ECU-PTW-VCU -> ECU-PT-VCU`, `ECU-IVI-CDC -> ECU-IF-CDC`, `ECU-BODY-HLD -> ECU-BD-HLD-L/R`, `ECU-BODY-HVAC -> ECU-BD-HVAC / ECU-BD-CLIM-Z`, `ECU-BODY-RLS -> ECU-BD-RLS`, `ECU-BODY-LWD -> ECU-BD-DCM-FL..RR`. |
| E4 | Section 1 table, lines 13-26 | Add a `Canonical ID(s)` column containing the primary (and decomposed) canonical IDs from E3; convert all 28 plain-code SWC entries in the `SWCs` column into Markdown links to their existing `swcs/SWC-*.md` files so all 43 SWCs are linked. For the 3 rows with committed dossiers, append the dossier link (`../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md`, `ecu-ad-dc.md`, `ecu-bd-hld-l.md`). |
| E5 | Line 71 | Change `[lighting driver](../ecus/lighting-driver/README.md)` to `[lighting driver](lighting-driver/README.md)`. |
| E6 | Line 107 | Replace "access-and-security function page (when published)" with `[access and security](../book/02-domains/body/03-functions/access-and-security.md)`. |
| E7 | Section 3.1 layer model (line 87) and Section 3.3 row (line 113) | Label 001..003 as "legacy body-domain flagship V-cycles" and add `[canonical flagship V-cycles 101..103](../book/01d-domain-ecu-vmodel/specs/README.md)` plus `[coverage manifest](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md)` as parallel pointers. |
| E8 | Line 126 | Replace "IDs are unique across `book/`, `ecus/` and `specs/`" with "ID namespaces are layer-scoped: `REQ-BODY-*` are owned by `book/02-domains/body/`; legacy `ecus/` SWC IDs and canonical `REQ-<DOM>-<CAT>-NNN` IDs are distinct namespaces cross-linked in `[the coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)`." Remove the local-only playbook Markdown link and keep `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` as plain code. |
| E9 | Section 3.5 (lines 128-138) | Replace "Status in this wave" / "Wave C - ..." labels with "Frozen pre-canonical baseline" and add one row: `book/01d-domain-ecu-vmodel/ecus/ | Authoritative 153-ID dossiers | Wave A + main agent; see COVERAGE_MANIFEST.md`. |
| E10 | Section 2 Mermaid (lines 40-66) | Replace `<br/>` with spaces inside quoted ASCII node labels (e.g. `VCU["ECU-PTW-VCU Vehicle Control Unit"]`) and add one sentence after line 38: "This diagram shows 8 of the 12 legacy packages; see the canonical catalogue for the 153-ID target topology." |

**Do not** delete, rename, or renumber any legacy `ecus/` file or ID in this edit set; legacy packages remain a frozen, valid baseline.

### 6.2 `specs/README.md` - minimal edit set

| # | Location | Exact minimal edit |
|---|---|---|
| F1 | After line 9 | Insert: "The upgraded cross-domain flagship sets 101-hv-battery-thermal-safety, 102-sdv-ota-rollback-campaign and 103-adas-fail-operational-mrm are published under `[book/01d-domain-ecu-vmodel/specs](../book/01d-domain-ecu-vmodel/specs/README.md)` with six artefact types (`specification.md`, `plan.md`, `tasks.md`, `design.md`, `traceability-matrix.md`, `level-chain.md`) anchored to the `[153-entry canonical catalogue](../book/01c-sdv-zonal-architecture/ecu-master-catalogue.md)`. The legacy 001..003 sets below remain approved body-domain V-cycles; 101..103 are complementary, not replacements (see `[coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)` section 3.4)." |
| F2 | Line 6 | Append: "For the v0.7.2 flagship sets 101..103 the canonical prefix chain is `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`; the `STS`/`ITS`/`UTS` and `SCN` tokens in this line apply to legacy 001..003 only." |
| F3 | Lines 11-12 | Remove the Markdown link `../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` and render as plain code `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` (local-only). Keep `.specify/extensions/v-model/v-model-config.yml` as plain code (already compliant). |
| F4 | Section "Feature index", lines 16-20 | Add a `Canonical ECU anchor(s)` column: 001 -> `ECU-BD-BCM`, `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR`; 002 -> `ECU-BD-BCM`, `ECU-BD-LCM`, `ECU-BD-HLD-L/R`, `ECU-BD-RLS`; 003 -> `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR`. State in a footnote that these are mapping targets from `[section 3.1 of the coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)`, not redefinitions of legacy spec anchors. |
| F5 | Line 24 | Change "Every feature folder contains ... ten canonical V-Model artifacts" to "Every legacy feature folder (001..003) contains ... ten canonical V-Model artifacts". |
| F6 | Line 61 | Replace the local-only playbook link with plain code `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md` section 8. |
| F7 | End of file | Add "See also: `[01d flagship specs](../book/01d-domain-ecu-vmodel/specs/README.md)` - `[coverage manifest](../book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md)` - `[legacy-vs-V-Model coverage audit](../book/01d-domain-ecu-vmodel/audits/legacy-vs-vmodel-coverage-audit.md)`." |

### 6.3 Residual items for main agent / other owners (not part of the two README edits)

- `book/01d-domain-ecu-vmodel/specs/README.md:8`: update `AUTOSAR AP R24-11 UCM` to `AUTOSAR AP R26-11 UCM` (S-9).
- `book/01d-domain-ecu-vmodel/ecus/COVERAGE_MANIFEST.md:5`: qualify legacy catalogue as pre-canonical namespace (S-11).
- `book/01b-vehicle-variants/variant-to-ecu-allocation.md:8`: correct the claim that all 12 legacy ECU IDs are canonical (D-5).
- `book/01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md:110` vs `book/01d-domain-ecu-vmodel/domains/04-body-comfort-lighting.md:541`, and 01d D4:549 vs `ecu-bd-hld-l.md` section 6: reconcile SWC inventories per canonical ID (D-6).
- `book/01d-domain-ecu-vmodel/domains/04-body-comfort-lighting.md:172-174`: annotate the 5 reused `REQ-LWD-LATCH-*` IDs as references to legacy definitions (D-3).

---

## 7. Acceptance checklist

| # | Acceptance criterion | Verification method | Audited result |
|---|---|---|---|
| A1 | 12 legacy packages / 43 SWCs / 12 legacy ECU IDs inventoried exactly. | `glob ecus/*/swcs/*.md` and `ecus/README.md` table cross-count. | **PASS** (43 = 5+4+4+4+4+4+4+4+2+3+2+3). |
| A2 | 153 canonical IDs mapped exhaustively with exact legacy provenance. | Row count of section 3.3 vs `ecu-master-catalogue.md`. | **PASS** (153/153 rows). |
| A3 | 3 legacy flagship specs 001..003 and 3 upgraded flagship specs 101..103 mapped. | Requirement row census (83 vs 81) and canonical anchor check. | **PASS** (disjoint, complementary; 0 shared requirement IDs). |
| A4 | Lost coverage and duplicates distinguished from deliberate deletion. | Forward/reverse ID census across `ecus/`, `specs/`, `book/01d-domain-ecu-vmodel/`. | **PASS** (L-1..L-6, D-1..D-7). |
| A6 | Risk rating and exact minimal README edits provided without editing either README. | `git status` / `git diff` on `ecus/README.md` and `specs/README.md`. | **PASS** (section 6 prose and tables only). |
| A7 | Ownership respected: only the audit report created; no commit/push/merge. | `git status --short` for `book/01d-domain-ecu-vmodel/audits/`. | **PASS** (only `legacy-vs-vmodel-coverage-audit.md`). |

---

**Verdict:** Coverage is **preserved but unlinked**. No legacy package, SWC, requirement, or flagship V-cycle has been deleted, and 101..103 add new canonical-domain coverage without duplicating 001..003. However, the three ID namespaces (legacy `ECU-BODY-*`/`SWC-*` pre-canonical IDs, body handbook `REQ-BODY-*`, and canonical 153-ID dossiers with `REQ-<DOM>-<CAT>-NNN`) are not cross-linked at the two legacy entry points, and prefix reuse (`SWC-BCM-*`, `REQ-BCM-*`) plus a stale "all 12 are canonical" claim create a high risk of false equivalence. Applying the 10 minimal `ecus/README.md` edits (E1-E10) and 7 minimal `specs/README.md` edits (F1-F7) resolves the entry-point risk without altering any legacy artefact.

