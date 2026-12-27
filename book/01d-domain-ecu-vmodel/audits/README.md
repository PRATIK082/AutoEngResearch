# Independent Cross-Verification Audits — Wave 1 / Wave 2 / V-Cycle Completion

Per the [deep-research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), independent verifier agents audit peers' artefacts rather than self-certifying, and **directly fix material gaps** in the files they audit (missing use cases, thin requirement data, missing diagrams, broken IDs/links, mislabelled standards editions, Spec Kit + v-model gate violations). Verifiers never commit, push, or merge.

## Required sections in every audit report

1. Scope and audited file paths (with evidence generation date).
2. Canonical ID coverage check against [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).
3. Requirement-type coverage (functional, performance/timing, safety, security, diagnostics, configuration/variant, interface, environmental/EMC/thermal/power).
4. V-Model / Spec Kit + v-model v0.7.2 gate conformance (`**Status**: Approved`, paired `ATP`/`STP`/`ITP`/`UTP`, `Implements` directives).
5. Reality-check findings against primary standards/regulations and edition drift.
6. Fixes applied directly to audited files (exact path + before/after summary).
7. Residual calibration items and open owners.

## Audit matrix

| Audit | Audited artefacts | Verifier scope | Status |
|---|---|---|---|
| [wave1-a-verification.md](./wave1-a-verification.md) | `domains/03,04`; `web-evidence/03,04` | ADAS/SOTIF & body/lighting reality cross-check | PASS WITH NOTES |
| [wave1-b-verification.md](./wave1-b-verification.md) | `domains/05,06`; `web-evidence/05,06` | Infotainment/HMI & energy/charging reality cross-check | PASS WITH NOTES |
| [wave1-c-verification.md](./wave1-c-verification.md) | `domains/07,08`; `web-evidence/07,08` | Zonal/HPC & safety/cyber/OTA reality cross-check | PASS WITH NOTES |
| [wave1-protocol-verification.md](./wave1-protocol-verification.md) | `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `book/01d-domain-ecu-vmodel/README.md`, D1–D8 conformance | Spec Kit + v-model v0.7.2 conformance and cross-domain ID integrity | PASS WITH NOTES |

### 153-ID V-cycle completion and discovery audits

| Audit | Audited artefacts | Verifier scope | Status |
|---|---|---|---|
| [missing-ecu-discovery.md](./missing-ecu-discovery.md) | 153-entry canonical catalogue vs 2026 production / SDV inventories | Missing ECU discovery, 19 proposed new IDs, redundant/virtual ID review | PASS WITH NOTES |
| [network-topology-gap-analysis.md](./network-topology-gap-analysis.md) | `book/03b-networks/**`, `topology-addenda-2026.md` | `GAP-01..26`, `FP-01..12`, `NET-TOPO-018..031` and P0 baseline corrections | PASS WITH NOTES |
| [supply-chain-responsibility-audit.md](./supply-chain-responsibility-audit.md) | `docs/SDV_SUPPLY_CHAIN_RESPONSIBILITY_MATRIX.md` | OEM / Tier-1 / Tier-2 / semiconductor / service-company ownership (`SRC-G01..G05`) | PASS WITH NOTES |
| [legacy-vs-vmodel-coverage-audit.md](./legacy-vs-vmodel-coverage-audit.md) | Legacy `ecus/` + `specs/` vs `book/01d-domain-ecu-vmodel/**` | 12 legacy ECU crosswalk, 43-SWC ledger, namespace hazards, E1–E10 / F1–F7 | PASS WITH NOTES |
| [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) | Cross-domain vehicle architecture and handoffs | `VLP-001..028`, 14 handoffs, 17 SPOFs, P0/P1/P2 remediation | PASS WITH NOTES |
| [calibration-reconciliation.md](./calibration-reconciliation.md) | `docs/reality-check/REALITY_CHECK_REPORT.md`, numeric conflicts across D1–D8 | `CR-001..CR-020`: 6 resolved, 2 variant-specific, 12 OEM-owned; `CR-RULE-1` | PASS WITH NOTES |
| [research-citation-enrichment.md](./research-citation-enrichment.md) | Frozen `research/` record IDs vs living `book/` citations | 130 proposed research-ID citations; 48 applied across 27 living files | PASS WITH NOTES |
| [wave2-d1-d2-verification.md](./wave2-d1-d2-verification.md) | 36 Wave A dossiers in D1 (powertrain) + D2 (chassis) | Independent peer verification and 70 direct gap fixes across 9 classes | PASS WITH NOTES |
| [wave2-d3-d4-verification.md](./wave2-d3-d4-verification.md) | 45 Wave A dossiers in D3 (ADAS) + D4 (body) | Independent peer verification and material gap fixes across 21 files | PASS WITH NOTES |
| [wave2-d5-d8-verification.md](./wave2-d5-d8-verification.md) | 48 Wave A dossiers in D5–D8 (HMI, energy, network, safety/cyber) | Independent peer verification, 362 diagram-label fixes and 14 VLP handoffs | PASS WITH NOTES |

## Global gap disposition (main agent)

| ID | Finding | Resolution |
|---|---|---|
| G-1 | 01c `0x29` mislabelled as SecurityAccess / SecureAccess in 12 files | Corrected to `0x29` Authentication with `0x27` SecurityAccess coexistence note; 01d D3/D4 already corrected by verifier A |
| G-2 | 01c `ECU-EN-ISO15118` labelled "Charging Station" with bundled TLS 1.3 | Renamed to `EVCC / ISO 15118 Comms vECU (in-vehicle)`; TLS 1.2 (-2) / TLS 1.3 (-20) split and EVCC/SECC boundary documented in catalogue and D6 |
| G-3 | 01c D5 "A2B ring" wording | Aligned to A2B daisy-chain per 01d D5 verifier findings |
| G-4 | 01c `ecu-master-catalogue.md` `SEC` safety-column value lacked a legend | Added `SEC` = cybersecurity / CSMS relevance (ISO/SAE 21434, UNECE R155), distinct from ASIL |
| G-5 | 01c D7 lacked dual-domain gPTP hot standby and IEEE 1722 DRAFT caveat | Added to D7 Reality Cross-Check and `NFR-SDV-002` in 01c `level-chain.md` |
| G-6 | 01c D8 lacked UN R156 01 series RXSWIN, V-UCM/IdsM split and `0x29`/`0x27` coexistence | Added to D8 Reality Cross-Check and `SEC-SDV-001` in 01c `level-chain.md` |
| G-7 | OEM HARA/ASIL/FTTI, TARA/CSMS/SUMS, WCET/FFI, DTC/DID/RID, timing/thermal/current calibration across D1–D8, 24 ECUs and 3 specs | Documented as *(illustrative)* / *(assumption)* in each `## Reality Cross-Check` and verifier residual ledger; owned by OEM engineering authorities |

## Global acceptance gate (main agent)

- `node scripts/check_repo.mjs` — 0 broken relative links, 0 duplicate handbook IDs.
- `node scripts/validate-mermaid.mjs` — 0 parse failures across all Mermaid blocks.
- `node scripts/validate-level-chains.mjs` — 0 errors across all level-chain documents.
- `node ui/tests/validate-ui.mjs` + regenerated `ui/data/catalogue.json`.
- Forbidden exact-token proprietary organisation/vendor scan — 0 hits.
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-all.ps1 -Quiet` — ALL VALIDATIONS PASSED.

See also: [../README.md](../README.md), [../specs/README.md](../specs/README.md), [../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).
