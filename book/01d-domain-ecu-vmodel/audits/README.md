# Independent Cross-Verification Audits — Wave 1 / Wave 2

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
