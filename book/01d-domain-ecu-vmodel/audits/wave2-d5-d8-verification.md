# Wave 2 Independent Peer Cross-Verification — D5 / D6 / D7 / D8 Wave A Dossiers

**Date:** 2026-12-27 · **Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Verifier:** independent peer cross-verifier (Wave 2, D5–D8)  
**Verdict:** **PASS WITH NOTES** — all 48 assigned Wave A dossiers are present and canonical-ID complete; 6 material gap classes (362 Mermaid label lines, 4 standards-edition/title edits, 5 Spec Kit `Implements` blocks, 4 HSM hierarchy edits, 14 vehicle-level handoff bullets) were fixed directly in owned files. Vehicle-level proof of P0/P1 handoffs and numeric OEM calibration remain open for the main agent.

---

## 1. Scope and method

**Exclusive audit output:** `book/01d-domain-ecu-vmodel/audits/wave2-d5-d8-verification.md` (this file).

**Exclusive direct-edit scope:** the 48 Wave A dossiers assigned in [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md) §Wave A agent assignments, rows A19–A29:

| Domain | Agents | Dossiers | Files |
|---|---|---:|---|
| D5 infotainment / HMI | A19–A21 | 15 | `ecu-if-nav.md`, `ecu-if-aud.md`, `ecu-if-ic.md`, `ecu-if-gest.md`, `ecu-if-vr.md`, `ecu-if-rse.md`, `ecu-if-amp.md`, `ecu-if-cdc.md`, `ecu-if-anc.md`, `ecu-if-dkey.md`, `ecu-if-ecl.md`, `ecu-if-wifi.md`, `ecu-if-disp.md`, `ecu-if-mic.md`, `ecu-if-mfm.md` |
| D6 energy / charging / thermal | A22–A24 | 13 | `ecu-en-regen.md`, `ecu-en-wpt.md`, `ecu-en-solar.md`, `ecu-en-ccm.md`, `ecu-en-heat.md`, `ecu-en-btherm.md`, `ecu-en-pwr.md`, `ecu-en-v2l.md`, `ecu-en-ibs.md`, `ecu-en-efuse.md`, `ecu-en-coolp.md`, `ecu-en-iso15118.md`, `ecu-en-tsup.md` |
| D7 zonal gateways / HPC | A25–A27 | 11 | `zcu-fr.md`, `zcu-rl.md`, `zcu-rr.md`, `hpc-adas.md`, `hpc-cockpit.md`, `ecu-nw-fw.md`, `ecu-nw-sw.md`, `ecu-nw-bgw.md`, `ecu-nw-tsync.md`, `ecu-nw-diag.md`, `ecu-zc-ref.md` |
| D8 safety / cyber / OTA / diagnostics | A28–A29 | 9 | `ecu-sy-vhm.md`, `ecu-sy-hsm.md`, `ecu-sy-dcm.md`, `ecu-sy-dem.md`, `ecu-sy-edr.md`, `ecu-sy-soc.md`, `ecu-sy-pki.md`, `ecu-sy-boot.md`, `ecu-sy-ucm.md` |

No Wave B new-ID files (`ecu-if-uwb.md`, `ecu-en-mcs/v2g/wptfod/imd/pyro/48vdc.md`, `ecu-nw-10t1s/canxl/hcpm.md`, `ecu-d8-sovd.md`), pre-Wave A dossiers, `research/`, or non-owned directories were edited. No commits, pushes or merges were performed.

**Method (Verify / Tier 2):**
1. Read [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md), [COVERAGE_MANIFEST.md](../ecus/COVERAGE_MANIFEST.md), [legacy-vs-vmodel-coverage-audit.md](./legacy-vs-vmodel-coverage-audit.md) and [vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) as read-only baselines.
2. Automated structural sweep over all 48 dossiers: canonical header ID, line count, 8 mandatory requirement types, use cases, named SWCs, V-Model levels `DOM`→`SWE.4`, paired `ATP`/`STP`/`ITP`/`UTP`, `**Status**: Approved` gates, `**Implements**:` directives, Mermaid block types and quoted-ASCII label discipline, local-only link guard, relative links, forbidden exact-token scan, and numeric-threshold qualification heuristic.
3. Targeted source inspection against the 2026 standards baseline using 3 `websearch` primary-source queries (ISO 16505/15005/15008 catalogue pages; UN R144 Rev.1 / ETSI TS 126 267 V19.0.0 / EU 2025/1871; ISO 15118-2 vs -20 TLS profile and Amd 1:2026). `ctx_index` URL fetch was attempted first and returned HTTP 403 from the proxy; web search succeeded on retry.
4. Direct in-place fixes restricted to the 48 owned files, followed by `node scripts/check_repo.mjs`, `node scripts/validate-mermaid.mjs`, and `node scripts/check-forbidden-tokens.mjs`.

---

## 2. Canonical ID coverage

**48 / 48 assigned Wave A dossiers exist** and every first-line header carries the exact canonical ID from [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and the manifest assignment table (0 header mismatches).

Quantitative baseline after fixes:

| Metric | Result |
|---|---:|
| Dossiers audited | 48 (D5 15, D6 13, D7 11, D8 9) |
| Total lines | 32,437 (minimum single dossier: `ecu-sy-ucm.md` 419 lines; brief floor 180/200) |
| Mermaid blocks | 803 (`flowchart`, `sequenceDiagram`, `stateDiagram-v2` only) |
| Distinct named SWC IDs | 253 (all dossiers >= 3 SWCs) |
| Distinct use-case IDs | 408 (all dossiers >= 4 use cases) |
| `**Status**: Approved` gates | 799 |
| Explicit `Implements` directives | 48 / 48 files |
| `## Reality Cross-Check` and `## References` | 48 / 48 files, all with `accessed 2026-12-26` |
| Broken relative links in owned files | 0 |
| Forbidden exact-token hits | 0 |

Coverage loss audit ([legacy-vs-vmodel-coverage-audit.md](./legacy-vs-vmodel-coverage-audit.md) §3.3–§4) is **not** caused by missing D5–D8 dossiers: all canonical IDs are instantiated. Residual traceability items in that audit (README/specs index edits, 01c backbone pointers) belong to other owners and are listed in §7.

---

## 3. V-Model / Spec Kit conformance

- Every dossier carries `DOM`, `SYS.1`, `HAZ` (where safety- or security-relevant), `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP` artefacts and all 8 mandatory requirement types (functional, performance/timing, safety, security, diagnostics DTC/UDS, configuration/variant, interface, environmental/EMC/power).
- `**Status**: Approved` gates appear on 799 artefacts across the 48 files. `Implements` directive syntax is now consistent in substance across all 48: 35 files use exact `**Implements**:`, 5 (A21/A23 eCall-style batch) use `**Implements**`, and 8 (A23/A28 style) use backticked `Implements:` in traceability table cells. **Pre-existing gap:** the 5 A20 files (`ecu-if-rse.md`, `ecu-if-amp.md`, `ecu-if-cdc.md`, `ecu-if-anc.md`, `ecu-if-dkey.md`) had no `Implements` directive at all and explicitly delegated the guard to external task text; **fixed** by adding explicit `**Implements**:` chains bound to each file's real `DOM`/`SYS`/`SWE` IDs.
- **Mermaid guardrail gap fixed:** ADR-005 and the agent brief require quoted ASCII labels; 362 diagram lines across 40 owned files had unquoted `participant X as Label` (293), `Note over A,B: text` (80) or flowchart `-->|Status only|` edge labels (33, of which 29 were quoted where spaces/punctuation occur). All 362 lines were converted to quoted ASCII labels; no `<br/>`, no `class` in `stateDiagram-v2`, no `opt` misuse, no non-ASCII characters in diagram labels. Full `node scripts/validate-mermaid.mjs` reports **0 parse failures**.
- **Unmarked numeric thresholds:** heuristic scan found 83 table rows with units lacking an inline qualifier or citation; manual triage shows these are SWC/interface cycle-time tables covered by global *(illustrative)* notes in each dossier, plus sourced regulatory figures (e.g. 49 CFR 563 in `ecu-sy-edr.md`, public IBS bulletin in `ecu-en-ibs.md`, SAE J2954 in `ecu-en-wpt.md`). No material quantitative requirement threshold was left unsourced/unmarked.
- **No local-only links** (`.opencode/`, `.specify/`, `Task.md`, `docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, `engineering/`) appear in any owned file.

---

## 4. 2026 standards reality cross-check

| Checkpoint | Verified primary-source reality | D5–D8 state / audit action |
|---|---|---|
| eCall UN R144 Rev.1 + ETSI TS 126 267 + 5+60+5 min backup | UN R144 paras 7.6.1 / 26.7.1 / 26.7.2.2 specify >= 5 min voice + 60 min callback idle (network-registered) + >= 5 min voice; EU 2025/1871 Annex VII applies from 2027-01-01; current in-band modem spec is ETSI TS 126 267 V19.0.0 (2025-10, 3GPP Rel-19) | `ecu-if-ecl.md` already carried Rev.1, Annex 12 Table 11 ten-field <= 140 byte MSD and 5+60+5 duty; **fixed** stale ETSI TS 126 267 V17.0.0 → V19.0.0 with ETSI/3GPP URLs and NG-eCall IMS/RFC 8147 note |
| ISO 15005:2017 / ISO 15008:2017 / ISO 16505:2019 + Amd 1:2021 | 15005:2017 confirmed 2022; 15008:2017 confirmed 2025 and explicitly excludes HUD superimposition, maps and pictorial rear-view images; 16505:2019/Amd 1:2021 current, Ed.3 draft `ISO/CD 16505` under development 2026-12-11 | Correct across D5 (including 15008 scope exclusions and 16505 camera-monitor gate); **fixed** obsolete ISO 15008:2003-derived title ("transportation infrastructure") in `ecu-if-ecl.md` and `ecu-if-disp.md` |
| A2B single-main daisy-chain, not ring | AD242x single-main multi-subordinate TDMA bus, < 50 us transport at 48 kHz, 16-bit control CRC | Verified in 10 files (`ecu-if-aud/vr/rse/amp/cdc/anc/mic/mfm`, `zcu-rr`, `hpc-cockpit`); zero ring-topology claims; segment-break reroute explicitly stated |
| ISO 15118-2 TLS 1.2 vs ISO 15118-20 TLS 1.3 EVCC/SECC split | CharIN 2026 guide and ISO 15118-20 `[V2G20-1235/-1237/-1264/-2356/-2359]`: `-2` TLS 1.2 (PnC, SECC-only cert), `-20` TLS 1.3 mandatory for every session with mutual X.509; Amd 1:2026 (2026-07-13) adds AC DER / MCS | `ecu-en-iso15118.md` maps EVCC=TLS client / SECC=TLS server, strict edition-to-TLS matrix, downgrade rejection; consistent in `ecu-en-ccm/v2l/wpt` |
| SAE J2954_202408 + ISO 5474-4:2025 superseding ISO 19363:2020 | ISO 5474-4:2025 (2025-03-11) supersedes withdrawn ISO 19363:2020; SAE J2954_202408 defines WPT1/2/3 power and Z/DIPS alignment classes; no fixed 50 ms FOD trip in standard | `ecu-en-wpt.md` cites both, replaces the 01c `< 50 ms FOD trip` with an EMF/field-decay derived calibration gate |
| V2L vs programme-gated V2G | Production ~3.6–3.7 kW V2L stands outside ISO 15118; bidirectional V2G is standards-ready under `-20` BPT but utility/SECC ecosystem-gated | `ecu-en-v2l.md` (`G-D6-04`), `ecu-en-iso15118.md`, `ecu-en-ccm.md` consistently separate production V2L from programme-gated V2G |
| `ZCU-FR` steering boundary | Steering torque loop is ASIL-D G1 on `ECU-CH-EPS` on `SAFETY-ISLAND`; ZCU only aggregates column switches/PSI5 rim status | Verified in `zcu-fr.md` header, G1/G4 table, Diagram 2, `REQ-ZFR-SF-001`, `REQ-ZFR-IF-004`; no ZCU-FR steering authority claimed |
| `ECU-ZC-REF` baseline placement | Software baseline of legacy `ecus/zone-controller` instantiated as build-time configuration on `ZCU-FL`; never a second hardware box | Verified in `ecu-zc-ref.md` header, G1–G5 table, variant consolidation rule, `REQ-ZC-FR-004` |
| Dual-domain gPTP 802.1ASdm-2024 / 802.1AS-2025 + 802.1DG-2025 | 802.1ASdm-2024 hot standby / IWF / Drift_Tracking consolidated into IEEE 802.1AS-2025; 802.1DG-2025 is published automotive TSN profile; P802.1DGei still draft | `ecu-nw-tsync.md`, `ecu-nw-sw.md`, `zcu-fr/rl/rr.md`, `hpc-adas/cockpit.md` consistently specify dual-domain ADS-grade hot standby (not universal volume default) and 802.1DG-2025 |
| S2S DRAFT boundary | AUTOSAR CP R24-11 Translation SWC over SOME/IP is series baseline; AP R24-11 `RS_CM_00004`/`RS_CM_00006` and CP `IEEE1722Tp` ACF tunneling are DRAFT / CDD-only | Verified in `ecu-nw-bgw.md`, `ecu-zc-ref.md`, `hpc-adas.md`; `hpc-cockpit.md` S2S re-secure clause refers to CP translation boundary, not AP DRAFT service |
| DoIP TLS optional + `0x29`/`0x27` | ISO 13400-2:2025 (Ed.3) mandates gateway functions; TLS TCP 3496, firewall, entity-status monitoring and `0xE0` are optional/policy-bound; ISO 14229-1:2026 Ed.4 retains `0x27` SecurityAccess alongside `0x29` Authentication (introduced 2020) | `ecu-nw-diag.md`, `ecu-sy-dcm.md`, `ecu-zc-ref.md`, `ecu-sy-hsm.md` accurate; no claim that DoIP TLS is standard-mandatory |
| UN R156 01 series `7.1.1.3`/`7.1.4` RXSWIN + V-UCM + IdsM/IdsR | 01 series in force 2026-06-04: dedicated RXSWIN per UN Regulation No. X approval (`7.1.1.3`), update precondition for registered vehicles (`7.1.4`), Annex 1 OBD readability; AUTOSAR V-UCM↔UCM split and distributed `IdsM` SEv→QSEv→`IdsR` | Verified across D8 (`ecu-sy-ucm/boot/pki/vhm/dcm`, `ecu-sy-soc`), with `ECU-SY-OTA` as V-UCM master, `ECU-SY-UCM` host cluster, `ECU-SY-SOC` as `IdsR` reporter |
| HSM 4-tier key hierarchy | No ISO/UNECE standard mandates a fixed tier count; UN R155 [2025/5] Annex 5 threats 12.4/19.3/26.1/28.2 and handle-based CSM / `ara::crypto` drive the design | **Gap fixed:** `ecu-sy-hsm.md` previously described a 3-level in-HSM chain; now states an explicit four-tier Tier 0 device root → Tier 1 KEK → Tier 2 domain/slot keys → Tier 3 ephemeral session keys, propagated to `REQ-HSM-FUN-003`, calibration ledger and Reality Cross-Check *(assumption)* |

---

## 5. Failure-point and cross-domain handoff gaps

[vehicle-level-failure-point-audit.md](./vehicle-level-failure-point-audit.md) defines 28 failure modes (`VLP-001`..`028`), 14 cross-domain handoffs and P0/P1/P2 remediations. **Pre-existing gap:** none of the 48 owned dossiers cited a `VLP-*` ID, so the vehicle-level single-point-of-failure arguments were not traceable back to per-ECU safe states.

**Direct fix:** added a `Vehicle-level failure-point handoff` bullet in the Reality Cross-Check of the 14 P0/P1 owner dossiers, each linked to `../audits/vehicle-level-failure-point-audit.md` with exact `VLP` / `P0`/`P1` IDs and an explicit residual proof statement:

| Dossiers | VLP / remediation linked | Residual proof required at vehicle level |
|---|---|---|
| `ecu-en-pwr.md` | `VLP-003`, `004`, `026` / P0-1, P1-2 | Drive-enabled gating on all-zone resync; independent reserve feed for safety-island and crash/HV rail |
| `ecu-en-efuse.md` | `VLP-003`, `005`, `016` / P0-5, P1-2 | Interlocked peer reassignment; crash-survivable hard-wired HV-isolation supply |
| `ecu-en-btherm.md`, `ecu-if-ic.md` | `VLP-023`, `024` / P0-5, P1-3 | Independent thermal-runaway egress warning not dependent on unbroken CMU chain or `HPC-CENTRAL` |
| `zcu-fr.md` | `VLP-002`, `006`, `027` / P0-1, P1-1 | Frozen-heartbeat / wrong-image detection; actuator-side cross-monitor on `ECU-SY-SAFE` silence |
| `hpc-adas.md` | `VLP-007`, `017` / P0-6 | MRM independent of `HPC-CENTRAL`/QM partitions; shared-memory/DMA/scheduler FFI and DFA |
| `ecu-nw-tsync.md` | `VLP-009` / P0-2 | Dual-domain hot standby, GNSS spoof rejection and holdover expiry within fusion FTTI |
| `ecu-nw-sw.md` | `VLP-010`, `011` / P0-2, P2-1 | Qbv/Qci policing and FRER elimination under worst-case cockpit/OTA burst |
| `ecu-nw-fw.md` | `VLP-019`, `021`, `022` / P0-3, P0-7 | Fail-closed boundary, zone quarantine, safety-plane isolation from SecOC/IDS flood |
| `ecu-nw-diag.md`, `ecu-sy-dcm.md` | `VLP-019`, `020` / P0-7, P1-4 | `0x29`/`0x27` boundary fail-closed; bounded `0x85`/`0x28` session restoration |
| `ecu-sy-hsm.md` | `VLP-013`, `022` / P0-3, P1-5 | Zone-staged key/counter rotation and LV-recovery freshness resync |
| `ecu-sy-ucm.md` | `VLP-014`, `015` / P0-4 | Cross-host A/B phase barrier and per-approval RXSWIN preconditions |
| `ecu-sy-vhm.md` | `VLP-015`, `028` / P1-5 | RXSWIN compliance summary and variant-frozen timing/RXSWIN manifests |

Remaining `VLP` owners outside this wave (`ECU-SY-SAFE`, `ECU-SY-SEC`, `ECU-SY-OTA`, `ECU-CH-*`, `ECU-PT-*`) are tracked as residual items for their owning verifiers/main agent.

---

## 6. Direct fixes applied

| # | Fix | Files | Scope |
|---|---|---:|---|
| F1 | Quoted all unquoted sequence participant aliases, `Note over` labels and spaced/punctuated flowchart edge labels in quoted ASCII | 40 | 362 Mermaid lines (293 aliases, 80 notes, 33 edge-label matches of which 29 required quoting); `validate-mermaid.mjs` still passes |
| F2 | Updated stale eCall in-band modem edition ETSI TS 126 267 V17.0.0 → V19.0.0 (2025-10) with ETSI + 3GPP URLs and RFC 8147 NG-eCall note; corrected obsolete ISO 15008:2017 title | 2 (`ecu-if-ecl.md`, `ecu-if-disp.md`) | 4 edits |
| F3 | Added explicit `**Implements**:` directive chains to the five A20 dossiers that lacked any `Implements` directive | 5 | 5 directive blocks bound to real `DOM`/`SYS`/`SWE` IDs |
| F4 | Made the HSM key hierarchy an explicit four-tier in-HSM model (Tier 0–3) with OEM-CSMS calibration boundary, propagated to `REQ-HSM-FUN-003`, calibration ledger and Reality Cross-Check | 1 (`ecu-sy-hsm.md`) | 4 edits |
| F5 | Added vehicle-level failure-point / handoff cross-references (`VLP-*`, P0/P1) to Reality Cross-Check | 14 | 14 bullets with link to `../audits/vehicle-level-failure-point-audit.md` |

**Validation after fixes:**

- `node scripts/check_repo.mjs`: 0 broken links in owned files; global exit was temporarily 1 only because `audits/README.md` (other owner) pre-linked `./wave2-d5-d8-verification.md`, which this report now creates. Re-run after report creation is the integration gate.
- `node scripts/validate-mermaid.mjs`: **PASS** (4044 blocks in 443 files at F1 check; 0 parse failures).
- `node scripts/check-forbidden-tokens.mjs`: **PASS** (0 forbidden exact-token proprietary names across 807 text files).

---

## 7. Residual calibration ledger

All items below are *(illustrative)* / *(assumption)* pending OEM HARA/TARA, CSMS/SUMS, regulatory type-approval or hardware measurement; none is a standards-mandated number.

1. **D5 HMI / eCall:** OEM HARA split for `ECU-IF-ECL` ASIL-B vs QM, SRS-to-MSD FTTI and SOTIF false/missed-trigger budgets; market-specific UN R144 Rev.1 / ERA-GLONASS / NG-eCall IMS scope; post-impact antenna/mic/speaker placement and 5+60+5 backup battery sizing; ten Annex 12 Table 11 MSD field encodings; ISO 15008 sunlight/night luminance and ISO 16505 camera-monitor acceptance; A2B segment-break chime reroute timing; `0x29`/`0x27` and DID/RID/DTC numeric allocation.
2. **D6 energy / charging / thermal:** ISO 15118-2/-20 dual-stack cipher and certificate provisioning with `ECU-SY-PKI`; V2G programme gate and utility/SECC pairing; SAE J2954_202408 Z/WPT class selection and ISO 5474-4:2025 FOD/LOD thresholds derived from field-decay/EMF survey (no fixed 50 ms trip); LV shed order retaining eCall and cluster safety surfaces; independent capacitor-backed thermal-runaway egress warning (VLP-023); redundant coolant path for high-power fast-charge variants (VLP-024).
3. **D7 zonal / HPC / network:** zone-staged LV recovery and peer-reassignment interlocks (VLP-003/004/005); frozen-heartbeat and supervisor-silence cross-monitor proof (VLP-006/027); dual-domain gPTP hot-standby recovery budget on volume variants (field report 180 ms vs 50 ms assumed budget), GNSS 1PPS spoof thresholds; 802.1Qbv/Qci schedule and FRER elimination-history tuning from measured traffic matrices; fail-closed DoIP/SOVD and zero-trust zone quarantine; SOME/IP↔DDS bridge remains an OEM/Tier-1 integration *(assumption)* with no AUTOSAR standard bridge service.
4. **D8 safety / cyber / OTA / diagnostics:** UN R156 01-series per-approval RXSWIN-to-approval register and OBD DID read path; cross-host A/B phase barrier; HSM silicon selection, Tier 0–3 slot layout, rotation/revocation intervals, monotonic counter width and SecOC freshness resynchronisation; `IdsM` QSEv schema and SIEM upload contract; `ASIL-B(D)` HARA/DFA independence evidence for every decomposed requirement; EDR trigger/download DFC and 49 CFR 563 phase-in calibration; numeric DTC/DID/RID map and DoIP TLS 3496 / `0xE0` policy per variant.
5. **Repository-level (outside owned scope, for main agent):** `audits/README.md` links to Wave 2 D1–D2 and D3–D4 verification reports authored by peer verifiers; legacy-vs-vmodel-coverage-audit §6 residual README/specs index edits; 01c backbone pointers and Wave B new-ID dossiers remain under their respective owners.
