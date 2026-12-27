# ECU / SWC / V-Cycle Coverage Audit

**Date:** 2026-12-27  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Scope:** Gap check against the rich ECU-package example (`ecus/lighting-driver/`) and the full V-cycle spec example (`specs/002-auto-light-control/`).

## 1. Reference examples (target pattern)

### ECU package pattern (`ecus/lighting-driver/`, ECU-BODY-LIGHT)
`README.md` + `architecture.md` + `working-concept.md` + `requirements-trace.md` + `level-chain.md` + `swcs/SWC-*.md` (one file per SWC).

Legacy rich packages present (12): `adas-domain-controller`, `bcm`, `cockpit-domain-controller`, `door-module`, `headlamp-driver`, `hvac-panel`, `latch-window-driver`, `lighting-driver`, `rain-light-sensor`, `seat-module`, `vehicle-control-unit`, `zone-controller` (43 SWC files).

### V-cycle spec pattern (`specs/002-auto-light-control/`) 
`spec.md`, `plan.md`, `tasks.md`, `level-chain.md` + `v-model/` (`requirements.md`, `system-design.md`, `architecture-design.md`, `module-design.md`, `system-test.md`, `integration-test.md`, `unit-test.md`, `acceptance-plan.md`, `hazard-analysis.md`, `traceability-matrix.md`) = 14 files.

Present: `specs/001..003` (full 14-file v-model) and `book/01d-domain-ecu-vmodel/specs/101..107` (6-file flagship v-model sets).

## 2. Coverage (actual)

| Layer | Coverage | Evidence |
|---|---:|---|
| Canonical ECU/vECU/ZCU/HPC IDs | 172 (153 baseline + 19 addendum) | `book/01c-sdv-zonal-architecture/ecu-master-catalogue.md`, `ecu-master-catalogue-addendum-2026.md` |
| 01d per-ID V-cycle dossiers (single-file, upgraded) | 172/172 | `book/01d-domain-ecu-vmodel/ecus/*.md` + `COVERAGE_MANIFEST.md` |
| Unique SWC IDs named in 01d dossiers | 683 | parsed from 01d dossiers |
| Legacy rich ECU packages (`ecus/<pkg>/...`) | 12 packages / 43 SWC files / 23 canonical-ID mappings | `ecus/*` |
| Full 14-file v-model feature specs (`specs/00x/`) | 3 | `specs/001..003` |
| Flagship 6-file v-model specs (`book/01d-.../specs/`) | 7 (101–107) | `book/01d-domain-ecu-vmodel/specs/README.md` |
| Domain V-Model specs (01d) | 8 | `book/01d-domain-ecu-vmodel/domains/` |
| Level chains (validator PASS) | 45 | `scripts/validate-level-chains.mjs` |

## 3. Honest gap

- **149/172 canonical IDs have no lighting-driver-style multi-file ECU package** under `ecus/`. They are fully covered by 01d single-file dossiers (SWCs, 8 requirement types, DOM→SWE.4 V-cycle chain, ATP/STP/ITP/UTP, DTC/UDS, working concept, state machine, Mermaid, web-verified reality cross-check).
- **Per-ECU 14-file v-model spec folders** (002 style) exist for 3 legacy features only. Flagship 101–107 + 8 domain specs provide cross-domain V-cycle coverage; they are not 1:1 per ECU.
- **SWC file split:** 683 SWCs are specified inside 01d dossiers; only 43 have standalone `swcs/SWC-*.md` files in legacy packages.
- **Naming drift:** legacy packages use pre-canonical IDs (`ECU-BODY-*`, `ECU-ADAS-DC`, `ECU-IVI-CDC`, `ECU-PTW-VCU`, `ECU-ZONE-ZCU`); canonical 172 uses `ECU-<DOMAIN>-*`/`ZCU-*`/`HPC-*`. See `ecus/README.md` crosswalk and `audits/legacy-vs-vmodel-coverage-audit.md`.
- **Vehicle-program concepts** were not all explicit as program-level artifacts (homologation, manufacturing/EOL, calibration/release, safety/cyber case, APQP/PPAP, aftersales/service feedback, config/SBOM). Addressed by `docs/VEHICLE_PROGRAM_CONCEPTS.md`.

## 4. Decision (no low-quality mass duplication)

1. **Authoritative per-ECU engineering source:** `book/01d-domain-ecu-vmodel/ecus/<id>.md` (172/172) — upgraded single-file equivalent of the lighting-driver package.
2. **Rich package examples remain templates:** `ecus/lighting-driver/` and 11 siblings; do not mass-generate 1,600 low-confidence files.
3. **Deterministic expansion:** `scripts/generate-ecu-package-skeleton.mjs` scaffolds a lighting-driver-style package from any 01d dossier when a standalone package/SWC-file split is needed.
4. **Per-ECU V-model packs:** generate on demand via local Spec Kit + v-model tooling using the 01d dossier as input; 001–003 and 101–107 remain the reference patterns.

## 5. Per-canonical-ID coverage matrix

| Canonical ID | 01d dossier (V-cycle) | SWCs named | Legacy rich package | Package gap |
|---|---|---:|---|---|
| `ECU-AD-ACC` | [`ecu-ad-acc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-acc.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-ADS` | [`ecu-ad-ads.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-BSM` | [`ecu-ad-bsm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-bsm.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-CA` | [`ecu-ad-ca.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ca.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-CAM-F` | [`ecu-ad-cam-f.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-f.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-CAM-R` | [`ecu-ad-cam-r.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-cam-r.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-CTRL` | [`ecu-ad-ctrl.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ctrl.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-DC` | [`ecu-ad-dc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md) | 3 | `ecus/adas-domain-controller/` | none (package exists) |
| `ECU-AD-DMS` | [`ecu-ad-dms.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-DSSAD` | [`ecu-ad-dssad.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-FR` | [`ecu-ad-fr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-fr.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-GNSS` | [`ecu-ad-gnss.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md) | 5 | — | generate from dossier when needed |
| `ECU-AD-LID` | [`ecu-ad-lid.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-LKA` | [`ecu-ad-lka.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lka.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-MAP` | [`ecu-ad-map.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-map.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-NV` | [`ecu-ad-nv.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-ODD` | [`ecu-ad-odd.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-PA` | [`ecu-ad-pa.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md) | 4 | — | generate from dossier when needed |
| `ECU-AD-PLN` | [`ecu-ad-pln.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-RC` | [`ecu-ad-rc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-rc.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-SF` | [`ecu-ad-sf.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md) | 3 | — | generate from dossier when needed |
| `ECU-AD-SVC` | [`ecu-ad-svc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-svc.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-TSR` | [`ecu-ad-tsr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-tsr.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-USS` | [`ecu-ad-uss.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-uss.md) | 0 | — | generate from dossier when needed |
| `ECU-AD-V2X` | [`ecu-ad-v2x.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ad-v2x.md) | 0 | — | generate from dossier when needed |
| `ECU-BD-AGS` | [`ecu-bd-ags.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md) | 4 | — | generate from dossier when needed |
| `ECU-BD-AMB` | [`ecu-bd-amb.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md) | 4 | — | generate from dossier when needed |
| `ECU-BD-AQ` | [`ecu-bd-aq.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-aq.md) | 5 | — | generate from dossier when needed |
| `ECU-BD-BCM` | [`ecu-bd-bcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md) | 7 | `ecus/bcm/` | none (package exists) |
| `ECU-BD-CLIM-Z` | [`ecu-bd-clim-z.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md) | 4 | — | generate from dossier when needed |
| `ECU-BD-COL` | [`ecu-bd-col.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md) | 5 | — | generate from dossier when needed |
| `ECU-BD-DCM-FL` | [`ecu-bd-dcm-fl.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md) | 8 | `ecus/door-module/` | none (package exists) |
| `ECU-BD-DCM-FR` | [`ecu-bd-dcm-fr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md) | 7 | `ecus/door-module/` | none (package exists) |
| `ECU-BD-DCM-RL` | [`ecu-bd-dcm-rl.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rl.md) | 7 | `ecus/door-module/` | none (package exists) |
| `ECU-BD-DCM-RR` | [`ecu-bd-dcm-rr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md) | 7 | `ecus/door-module/` | none (package exists) |
| `ECU-BD-DOOR` | [`ecu-bd-door.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md) | 8 | `ecus/door-module/` | none (package exists) |
| `ECU-BD-HLD-L` | [`ecu-bd-hld-l.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md) | 7 | `ecus/headlamp-driver/` | none (package exists) |
| `ECU-BD-HLD-R` | [`ecu-bd-hld-r.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md) | 4 | `ecus/headlamp-driver/` | none (package exists) |
| `ECU-BD-HORN` | [`ecu-bd-horn.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md) | 4 | — | generate from dossier when needed |
| `ECU-BD-HVAC` | [`ecu-bd-hvac.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md) | 8 | `ecus/hvac-panel/` | none (package exists) |
| `ECU-BD-IL` | [`ecu-bd-il.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md) | 6 | — | generate from dossier when needed |
| `ECU-BD-KICK` | [`ecu-bd-kick.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md) | 5 | — | generate from dossier when needed |
| `ECU-BD-LCM` | [`ecu-bd-lcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-lcm.md) | 8 | `ecus/lighting-driver/` | none (package exists) |
| `ECU-BD-MIRROR` | [`ecu-bd-mirror.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-mirror.md) | 5 | — | generate from dossier when needed |
| `ECU-BD-PEPS` | [`ecu-bd-peps.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md) | 3 | — | generate from dossier when needed |
| `ECU-BD-PTG` | [`ecu-bd-ptg.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md) | 7 | — | generate from dossier when needed |
| `ECU-BD-RLS` | [`ecu-bd-rls.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-rls.md) | 4 | `ecus/rain-light-sensor/` | none (package exists) |
| `ECU-BD-SCM-D` | [`ecu-bd-scm-d.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-d.md) | 7 | `ecus/seat-module/` | none (package exists) |
| `ECU-BD-SCM-P` | [`ecu-bd-scm-p.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-p.md) | 7 | `ecus/seat-module/` | none (package exists) |
| `ECU-BD-SCM-R` | [`ecu-bd-scm-r.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-scm-r.md) | 4 | `ecus/seat-module/` | none (package exists) |
| `ECU-BD-SEAT` | [`ecu-bd-seat.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md) | 7 | — | generate from dossier when needed |
| `ECU-BD-SG` | [`ecu-bd-sg.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md) | 6 | `ecus/latch-window-driver/` | none (package exists) |
| `ECU-BD-SRF` | [`ecu-bd-srf.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md) | 7 | — | generate from dossier when needed |
| `ECU-BD-SUNSH` | [`ecu-bd-sunsh.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md) | 5 | — | generate from dossier when needed |
| `ECU-BD-WIPER` | [`ecu-bd-wiper.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md) | 9 | — | generate from dossier when needed |
| `ECU-CH-ABS` | [`ecu-ch-abs.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-ARS` | [`ecu-ch-ars.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-ASUS` | [`ecu-ch-asus.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-BBW` | [`ecu-ch-bbw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-BBW-RED` | [`ecu-ch-bbw-red.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md) | 5 | — | generate from dossier when needed |
| `ECU-CH-CA` | [`ecu-ch-ca.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-CAMB` | [`ecu-ch-camb.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-CDC` | [`ecu-ch-cdc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-CRASH` | [`ecu-ch-crash.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md) | 5 | — | generate from dossier when needed |
| `ECU-CH-EBCM` | [`ecu-ch-ebcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-EPB` | [`ecu-ch-epb.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-EPS` | [`ecu-ch-eps.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-ESC` | [`ecu-ch-esc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md) | 8 | — | generate from dossier when needed |
| `ECU-CH-HSA` | [`ecu-ch-hsa.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-HYDF` | [`ecu-ch-hydf.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md) | 10 | — | generate from dossier when needed |
| `ECU-CH-PED` | [`ecu-ch-ped.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-PED-PROT` | [`ecu-ch-ped-prot.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-RWS` | [`ecu-ch-rws.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-SBW` | [`ecu-ch-sbw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-SCM` | [`ecu-ch-scm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-SRS` | [`ecu-ch-srs.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-TCS` | [`ecu-ch-tcs.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-TPMS` | [`ecu-ch-tpms.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md) | 4 | — | generate from dossier when needed |
| `ECU-CH-VDC` | [`ecu-ch-vdc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md) | 4 | — | generate from dossier when needed |
| `ECU-D1-OBM` | [`ecu-d1-obm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-d1-obm.md) | 5 | — | generate from dossier when needed |
| `ECU-D8-SOVD` | [`ecu-d8-sovd.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-48VDC` | [`ecu-en-48vdc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md) | 9 | — | generate from dossier when needed |
| `ECU-EN-BTHERM` | [`ecu-en-btherm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-btherm.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-CCM` | [`ecu-en-ccm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-ccm.md) | 7 | — | generate from dossier when needed |
| `ECU-EN-COOLP` | [`ecu-en-coolp.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-coolp.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-CTHERM` | [`ecu-en-ctherm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-ctherm.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-DCDC` | [`ecu-en-dcdc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-EFUSE` | [`ecu-en-efuse.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-HEAT` | [`ecu-en-heat.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-heat.md) | 7 | — | generate from dossier when needed |
| `ECU-EN-IBS` | [`ecu-en-ibs.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-ibs.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-IMD` | [`ecu-en-imd.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-ISO15118` | [`ecu-en-iso15118.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-MCS` | [`ecu-en-mcs.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-OBC` | [`ecu-en-obc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-obc.md) | 9 | — | generate from dossier when needed |
| `ECU-EN-PWR` | [`ecu-en-pwr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-pwr.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-PYRO` | [`ecu-en-pyro.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-REGEN` | [`ecu-en-regen.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-regen.md) | 7 | — | generate from dossier when needed |
| `ECU-EN-SOLAR` | [`ecu-en-solar.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md) | 7 | — | generate from dossier when needed |
| `ECU-EN-TSUP` | [`ecu-en-tsup.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-tsup.md) | 4 | — | generate from dossier when needed |
| `ECU-EN-V2G` | [`ecu-en-v2g.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2g.md) | 6 | — | generate from dossier when needed |
| `ECU-EN-V2L` | [`ecu-en-v2l.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-v2l.md) | 5 | — | generate from dossier when needed |
| `ECU-EN-WPT` | [`ecu-en-wpt.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md) | 7 | — | generate from dossier when needed |
| `ECU-EN-WPTFOD` | [`ecu-en-wptfod.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md) | 9 | — | generate from dossier when needed |
| `ECU-IF-AMP` | [`ecu-if-amp.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-amp.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-ANC` | [`ecu-if-anc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-anc.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-AUD` | [`ecu-if-aud.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-CDC` | [`ecu-if-cdc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-cdc.md) | 4 | `ecus/cockpit-domain-controller/` | none (package exists) |
| `ECU-IF-DISP` | [`ecu-if-disp.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-disp.md) | 3 | — | generate from dossier when needed |
| `ECU-IF-DKEY` | [`ecu-if-dkey.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-ECL` | [`ecu-if-ecl.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md) | 3 | — | generate from dossier when needed |
| `ECU-IF-GEST` | [`ecu-if-gest.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-gest.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-HUD` | [`ecu-if-hud.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-hud.md) | 7 | — | generate from dossier when needed |
| `ECU-IF-IC` | [`ecu-if-ic.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-ICU` | [`ecu-if-icu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md) | 5 | — | generate from dossier when needed |
| `ECU-IF-MFM` | [`ecu-if-mfm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-mfm.md) | 3 | — | generate from dossier when needed |
| `ECU-IF-MIC` | [`ecu-if-mic.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md) | 3 | — | generate from dossier when needed |
| `ECU-IF-NAV` | [`ecu-if-nav.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-RSE` | [`ecu-if-rse.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-rse.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-TEL` | [`ecu-if-tel.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md) | 6 | — | generate from dossier when needed |
| `ECU-IF-UWB` | [`ecu-if-uwb.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-VR` | [`ecu-if-vr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md) | 4 | — | generate from dossier when needed |
| `ECU-IF-WIFI` | [`ecu-if-wifi.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md) | 3 | — | generate from dossier when needed |
| `ECU-NW-10T1S` | [`ecu-nw-10t1s.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md) | 5 | — | generate from dossier when needed |
| `ECU-NW-BGW` | [`ecu-nw-bgw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md) | 4 | — | generate from dossier when needed |
| `ECU-NW-CANXL` | [`ecu-nw-canxl.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md) | 4 | — | generate from dossier when needed |
| `ECU-NW-CGW` | [`ecu-nw-cgw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md) | 5 | `ecus/zone-controller/` | none (package exists) |
| `ECU-NW-DIAG` | [`ecu-nw-diag.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md) | 4 | — | generate from dossier when needed |
| `ECU-NW-FW` | [`ecu-nw-fw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md) | 4 | — | generate from dossier when needed |
| `ECU-NW-HCPM` | [`ecu-nw-hcpm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md) | 7 | — | generate from dossier when needed |
| `ECU-NW-SW` | [`ecu-nw-sw.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md) | 4 | — | generate from dossier when needed |
| `ECU-NW-TSYNC` | [`ecu-nw-tsync.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-AEX` | [`ecu-pt-aex.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-AWD` | [`ecu-pt-awd.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-awd.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-BMS` | [`ecu-pt-bms.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-CMU` | [`ecu-pt-cmu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-EAXLE` | [`ecu-pt-eaxle.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-eaxle.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-ECM` | [`ecu-pt-ecm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-EGR` | [`ecu-pt-egr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-FCU` | [`ecu-pt-fcu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md) | 5 | — | generate from dossier when needed |
| `ECU-PT-FIC` | [`ecu-pt-fic.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fic.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-FUEL` | [`ecu-pt-fuel.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-HCU` | [`ecu-pt-hcu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hcu.md) | 5 | — | generate from dossier when needed |
| `ECU-PT-HV-JB` | [`ecu-pt-hv-jb.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-hv-jb.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-ISG` | [`ecu-pt-isg.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-MCU` | [`ecu-pt-mcu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-mcu.md) | 3 | — | generate from dossier when needed |
| `ECU-PT-PCM` | [`ecu-pt-pcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-pcm.md) | 5 | — | generate from dossier when needed |
| `ECU-PT-SCR` | [`ecu-pt-scr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-scr.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-SSS` | [`ecu-pt-sss.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-TC` | [`ecu-pt-tc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tc.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-TCM` | [`ecu-pt-tcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tcm.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-TMS` | [`ecu-pt-tms.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-tms.md) | 4 | — | generate from dossier when needed |
| `ECU-PT-VCU` | [`ecu-pt-vcu.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-pt-vcu.md) | 4 | `ecus/vehicle-control-unit/` | none (package exists) |
| `ECU-SY-BOOT` | [`ecu-sy-boot.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-DCM` | [`ecu-sy-dcm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md) | 5 | — | generate from dossier when needed |
| `ECU-SY-DEM` | [`ecu-sy-dem.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-EDR` | [`ecu-sy-edr.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-HSM` | [`ecu-sy-hsm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md) | 5 | — | generate from dossier when needed |
| `ECU-SY-OTA` | [`ecu-sy-ota.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md) | 10 | — | generate from dossier when needed |
| `ECU-SY-PKI` | [`ecu-sy-pki.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md) | 7 | — | generate from dossier when needed |
| `ECU-SY-SAFE` | [`ecu-sy-safe.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-safe.md) | 8 | — | generate from dossier when needed |
| `ECU-SY-SEC` | [`ecu-sy-sec.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-SOC` | [`ecu-sy-soc.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-UCM` | [`ecu-sy-ucm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ucm.md) | 6 | — | generate from dossier when needed |
| `ECU-SY-VHM` | [`ecu-sy-vhm.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md) | 6 | — | generate from dossier when needed |
| `ECU-ZC-REF` | [`ecu-zc-ref.md`](../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md) | 10 | — | generate from dossier when needed |
| `HPC-ADAS` | [`hpc-adas.md`](../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md) | 8 | — | generate from dossier when needed |
| `HPC-CENTRAL` | [`hpc-central.md`](../book/01d-domain-ecu-vmodel/ecus/hpc-central.md) | 3 | — | generate from dossier when needed |
| `HPC-COCKPIT` | [`hpc-cockpit.md`](../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md) | 9 | — | generate from dossier when needed |
| `ZCU-FL` | [`zcu-fl.md`](../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md) | 11 | `ecus/zone-controller/` | none (package exists) |
| `ZCU-FR` | [`zcu-fr.md`](../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md) | 8 | `ecus/zone-controller/` | none (package exists) |
| `ZCU-RL` | [`zcu-rl.md`](../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md) | 10 | `ecus/zone-controller/` | none (package exists) |
| `ZCU-RR` | [`zcu-rr.md`](../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md) | 9 | `ecus/zone-controller/` | none (package exists) |

