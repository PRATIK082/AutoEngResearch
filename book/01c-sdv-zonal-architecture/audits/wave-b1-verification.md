# Wave B1 Independent Cross-Verification — MOD-01 / MOD-02 / MOD-03

**Auditor:** Wave C4 (independent verifier, branch `research/sdv-zonal-ecu-architecture`)  
**Date:** 2026-12-26  
**Target producer:** Wave B1  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §4–§8 · [audits/README.md](./README.md)  
**Audited files (direct-edit scope):**
- [modules/01-zone-io-and-actuation.md](../modules/01-zone-io-and-actuation.md)
- [modules/02-power-modes-and-energy-orchestration.md](../modules/02-power-modes-and-energy-orchestration.md)
- [modules/03-perception-fusion-and-localisation.md](../modules/03-perception-fusion-and-localisation.md)

**Report-only cross-checked backbone (not edited):** [README.md](../README.md), [sdv-architecture-overview.md](../sdv-architecture-overview.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [level-chain.md](../level-chain.md), [module-application-catalogue.md](../module-application-catalogue.md), [audits/README.md](./README.md), [zonal-allocation-matrix.md](../zonal-allocation-matrix.md).

---

## 1. Scope & method

Independent, skeptical audit of all 12 Wave B1 applications (`APP-01-01..04`, `APP-02-01..04`, `APP-03-01..04`) against the placement gates G1–G5 in the research scope, the 153 canonical IDs in [ecu-master-catalogue.md](../ecu-master-catalogue.md), the primary-host/gate census in [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) (36 ZCU-FL, 8 ZCU-FR, 9 ZCU-RL, 12 ZCU-RR, 21 HPC-CENTRAL, 18 HPC-ADAS, 14 HPC-COCKPIT, 13 SAFETY-ISLAND, 22 EDGE-LOCAL = 153), the application contract in [module-application-catalogue.md](../module-application-catalogue.md), and the audit contract in [audits/README.md](./README.md).

Method: (1) full line-by-line read of all three module pages; (2) structural ledger check per application (host/gate, canonical anchors, architecture, decision flow with explicit fail-safe branch, sequence diagram, trigger/inhibit/fallback/DTC-UDS, I/O + stack table, state machine or state table); (3) programmatic canonical-ID diff of every application body against the 153-ID catalogue and anchor line; (4) cross-check of every canonical host/gate claim against the allocation matrix; (5) six-scenario cross-cutting handoff trace; (6) Mermaid, link, requirement-ID, numeric-marker, forbidden-token and standards/reference checks; (7) direct in-place fixes of every material gap found in the three audited files, followed by re-validation. Backbone defects are reported in Section 3 without edits, per ownership rules.

---

## 2. Coverage ledger (12 APPs + backbone checks)

### 2.1 Per-application coverage ledger

Legend: **Host/gate** = placement + G1–G5; **IDs** = canonical anchors all resolve to the 153-ID catalogue; **Arch/Dec/Seq/State** = Mermaid architecture flowchart, decision flowchart with explicit fail-safe branch, sequence diagram, state machine or state table; **Trig/DTC** = trigger/inhibit/fallback/DTC-UDS contract; **I/O** = inputs/outputs/protocols/stacks table; **X-cut** = six-scenario map + per-app handoffs. `Y` = present after this audit.

| App | Application | Host / gate | IDs | Arch | Dec (fail-safe) | Seq | State | Trig/DTC | I/O | X-cut |
|---|---|---|---|---|---|---|---|---|---|---|
| `APP-01-01` | Regional digital/analog I/O acquisition and actuator command | SHARED `ZCU-*` / G2+G4 | Y | Y | Y (`SAFE_INIT`, `FAILSAFE`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-01-02` | Local lighting, wiper, door/latch and HVAC actuation | `ZCU-*` / G2+G4 | Y | Y | Y (`FALL`, `DEFAULT`, `LIMIT`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-01-03` | Power distribution, fuse/load shedding and low-voltage recovery | `ZCU-*` + `ECU-EN-EFUSE` / G2+G4 | Y | Y | Y (`SAFE`, `TRIP`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-01-04` | Sensor de-noising, plausibility and local fault reaction | `ZCU-*` / G2+G4 with G1/G3 boundary fixed | Y | Y | Y (`SILENT`, `EDR`, `SAFE`) | Y | Y (state table) | Y | Y | Y |
| `APP-02-01` | Wake/sleep, ignition/off and power-mode state arbitration | `HPC-CENTRAL` + `ZCU-*` / G3+G2+G4 | Y | Y | Y (`BLOCK`, `SSTOP`, `QUIESCENT`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-02-02` | Torque request and regenerative-braking arbitration | `EDGE-LOCAL` `ECU-PT-VCU` / G1+G4 | Y | Y | Y (`SAFESTOP`, `DERATE`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-02-03` | HV battery state estimation, charging and energy budgeting | `EDGE-LOCAL` + `ZCU-RR`/`ZCU-FL` + `HPC-CENTRAL` / G1+G5+G2+G4+G3 (fixed) | Y | Y | Y (`OPEN`, `SAFE`, `QUAR`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-02-04` | Thermal derate, cabin/battery heat-pump arbitration | `ZCU-*` + `HPC-CENTRAL` / G2+G3+G4 | Y | Y | Y (`SHED`, `FALL`, `DERATE`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-03-01` | Camera/radar/LiDAR ingestion, time sync and calibration | `HPC-ADAS` + `ZCU-*` / G3+G2+G4 (G3+G5 LiDAR/NV boundary fixed) | Y | Y | Y (`FAIL`, `CALINH`, `RECFG`) | Y | Y (state table) | Y | Y | Y |
| `APP-03-02` | Multi-sensor object fusion and occupancy grid | `HPC-ADAS` / G3+G4 | Y | Y | Y (`SSTOP`, `DEG`, `QUAR`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-03-03` | Ego-localisation, map matching and sensor-health supervision | `HPC-ADAS` / G3+G4 | Y | Y | Y (`MRM`, `SENSORONLY`, `DEG`) | Y | Y (`stateDiagram-v2`) | Y | Y | Y |
| `APP-03-04` | Driver monitoring and in-cabin perception | `HPC-COCKPIT` / G3+G4+G5 | Y | Y | Y (`DFAULT`, `SAFE_INH`, `MRM`) | Y | Y (state table) | Y | Y | Y |

**Module totals after fixes:** MOD-01 600 lines / 15 Mermaid blocks (8 flowchart, 4 sequenceDiagram, 3 stateDiagram-v2 + 1 state table); MOD-02 641 lines / 16 Mermaid blocks (8 flowchart, 4 sequenceDiagram, 4 stateDiagram-v2); MOD-03 610 lines / 14 Mermaid blocks (8 flowchart, 4 sequenceDiagram, 2 stateDiagram-v2 + 2 state tables). All exceed the ≥120-line and ≥3-diagram contract. Every diagram uses ASCII-only quoted labels and only `flowchart`, `sequenceDiagram`, `stateDiagram-v2`; all depict concrete failure/fallback/decision logic, not filler. Each module has `## Reality Cross-Check` and `## References` with neutral public standards/sources and 2026-12-26 access dates, and all unsourced thresholds are marked *(illustrative)* or *(assumption)*.

### 2.2 Six cross-cutting scenarios (module-application-catalogue.md §3)

| Scenario | MOD-01 path | MOD-02 path | MOD-03 path |
|---|---|---|---|
| Cold start, wake/sleep, low-voltage recovery | `APP-01-01..04`, `APP-01-03` crank dip | `APP-02-01`, `APP-02-02`, `APP-02-03`, `APP-02-04` | `APP-03-01`, `APP-03-02`, `APP-03-03`, `APP-03-04` |
| Fail-silent / limp-home / MRM | `APP-01-01`, `APP-01-02`, `APP-01-04` | `APP-02-01`, `APP-02-02`, `APP-02-03`, `APP-02-04` | `APP-03-02`, `APP-03-03`, `APP-03-04` |
| Zone failover / central HPC degradation | `APP-01-01`, `APP-01-03`, `APP-01-04` | `APP-02-01`, `APP-02-02`, `APP-02-04` | `APP-03-01`, `APP-03-02`, `APP-03-03`, `APP-03-04` |
| OTA campaign, A/B slot switch, rollback | `APP-01-01`, `APP-01-02`, `APP-01-03` | `APP-02-01`, `APP-02-02`, `APP-02-03`, `APP-02-04` | `APP-03-01`, `APP-03-02`, `APP-03-03`, `APP-03-04` |
| Cyber incident, secure diagnostic unlock, key rotation | `APP-01-01`, `APP-01-02`, `APP-01-04` | `APP-02-01`, `APP-02-02`, `APP-02-03` | `APP-03-01`, `APP-03-02`, `APP-03-03`, `APP-03-04` |
| Thermal derate and energy/torque arbitration | `APP-01-02`, `APP-01-03`, `APP-01-04` | `APP-02-02`, `APP-02-03`, `APP-02-04` | `APP-03-01`, `APP-03-02`, `APP-03-04` |

Explicit **handoff contracts** (power modes, OTA, diagnostics routing via `ECU-SY-DCM`/`ECU-NW-DIAG`/`ECU-SY-DEM`, security, thermal, failover) were added after each module's scenario map; per-app cross-cutting bullets and DTC/UDS sections identify the concrete ECU/vECU and peer `APP-MM-NN` paths.

### 2.3 Backbone consistency checks (report-only)

| Backbone file | Check against B1 | Result |
|---|---|---|
| `README.md` | Hub links MOD-01..03 and backbone pages; placement interpretation G1–G5 unchanged | Consistent |
| `sdv-architecture-overview.md` | Gate table, 4-zone + 3-HPC topology, power-mode pointer to MOD-02, failover pointer to MOD-01 | 3 defects reported in §3.2 |
| `ecu-master-catalogue.md` | 153 canonical IDs, D1..D8 counts (20/22/22/29/18/16/14/12), hosts and placements | Consistent; B1 now uses only these IDs |
| `zonal-allocation-matrix.md` | Census 36+8+9+12+21+18+14+13+22=153; gate paths and R1–R8 rules | Consistent; used to fix B1 host/gate defects |
| `user-ecu-derivation-trace.md` | 58/58 `USER-*` mapped; derived additions justify `ECU-EN-CTHERM`, `ECU-EN-CCM`, `ECU-PT-CMU`, `ECU-AD-LID`, `ECU-AD-NV` | Consistent |
| `level-chain.md` | Every `DOM-*`, `SYS*`, `IF-*`, `ALG-*`, `NFR-*`, `SF-*`, `HWE-*`, `SEC-*`, `VAR-*` ID cited by B1 exists | Consistent (0 unknown IDs) |
| `module-application-catalogue.md` | 12 B1 APP IDs, typical host/gate rows, 6 cross-cutting scenarios | Structurally consistent; generic anchor shorthand noted in §3.2 |
| `audits/README.md` | Audit contract 7 items + matrix row for `wave-b1-verification.md` | Contract satisfied by this file; pending peer audit links tracked by main agent |

---

## 3. Findings (severity, file/section, specific gap)

### 3.1 Audited B1 files — findings and severity

| # | Severity | File / section | Specific gap found |
|---|---|---|---|
| F1 | **High** | `modules/01-zone-io-and-actuation.md` §4.1 architecture | Non-canonical ID `ECU-BD-CTHERM` used for cabin PTC/heater/flap motors; catalogue canonical ID is `ECU-EN-CTHERM` (D6, `ZCU-FL`, G2). |
| F2 | **High** | `modules/01-zone-io-and-actuation.md` §6 host/gate + §6.1 architecture + §6.6 I/O table | G1/G3 gate violation: `ECU-PT-CMU` (EDGE-LOCAL, G1+G5 cell monitor) and high-rate `ECU-AD-CAM-F`/`ECU-AD-CAM-R`/`ECU-AD-FR` streams were drawn into `ZCU-*` AUTOSAR CP median/low-pass plausibility filtering. ASIL-D cell voltage and camera/radar perception must not be conditioned in ZCU CP; only derived health/status and low-rate body/tire/USS/IBS signals belong to G2 filtering. |
| F3 | **High** | `modules/02-power-modes-and-energy-orchestration.md` §5 host/gate | `ECU-EN-CCM` declared as `EDGE-LOCAL` G1+G5 while catalogue/matrix assign `ZCU-RR` G2+G4 with hardwired HVIL/port-lock gate `R7`; §5.6 already said "(ZCU-RR)", an internal contradiction. |
| F4 | **High** | `modules/03-perception-fusion-and-localisation.md` §3 host/gate + §3.1 architecture | `ECU-AD-LID` (G3+G4+G5) and `ECU-AD-NV` (G3+G5) drawn as sensor modules terminating through `ZCU-FR` into the zone front-end subgraph, implying G2 zonal hosting contrary to catalogue and allocation matrix (`HPC-ADAS` primary host). |
| F5 | **Medium** | All three modules §2 / per-app §*.7 | Six scenarios mapped, but explicit cross-module **handoff contracts** for power modes, OTA, diagnostics routing (`ECU-SY-DCM`/`ECU-NW-DIAG`/`ECU-SY-DEM`), security, thermal and failover were thin or implicit (e.g. MOD-03 lacked a `PowerMode` gate, MOD-01 lacked an explicit `PowerMode` output-enable handoff, MOD-03 §3.5/§5.5/§6.5 said only "via DoIP"). |
| F6 | **Medium** | All three modules, 12 `**Canonical ID anchors:**` lines | Anchor lines omitted 4–10 canonical IDs actually realised or served inside each application body/diagram/DTC path (e.g. `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-VHM`, `HPC-CENTRAL`, `ECU-EN-CTHERM`), weakening traceability to the 153-ID catalogue. |
| F7 | **Medium** | `modules/01-zone-io-and-actuation.md` §5.4 state machine | Dead-end recovery path: `SHED_STAGE_1` had no transition back to `RECOVERY`/`NOMINAL` if voltage recovered before reaching stage 2. |
| F8 | **Medium** | `modules/02-power-modes-and-energy-orchestration.md` §5.2 decision flow + §5.4 state machine | `QUAR` said "keep contactors open" ambiguously (could be read as opening drive HV contactors on a charging auth failure), and `DERATE`/`LIMIT` lacked an explicit transition to the contactor-open fail-safe when cell limits remain violated; `DERATE_CHARGE` state lacked a fault transition. |
| F9 | **Medium** | `modules/02-power-modes-and-energy-orchestration.md` §3.4 state machine; `modules/03-perception-fusion-and-localisation.md` §4.2 decision flow; §5.1 architecture; §6.1 architecture | Minor completeness gaps: `DEGRADED_HPC` lacked `SAFE_STOP` transition; `RADONLY` decision label conflated "camera+radar" with "radar-only"; `ECU-NW-TSYNC` anchor absent from `APP-03-03` architecture and `ECU-IF-NAV` cross-HPC SOME/IP origin unlabelled; `ECU-IF-CDC` anchor absent from `APP-03-04` HMI node; `ECU-EN-CTHERM` absent from `APP-02-04` ZCU-FL node. |
| F10 | **Low** | `modules/01-zone-io-and-actuation.md` §References; `modules/02-power-modes-and-energy-orchestration.md` §Reality Cross-Check / §References | First standards bullet lacked an explicit 2026-12-26 access date. |

No forbidden exact-token organisation references, no local-only links (`.opencode/`, `.specify/`, `Task.md`, `SPEC_KIT_V_MODEL_PLAYBOOK.md`), no broken relative links, no unmarked unsourced numeric thresholds, and no missing `## Reality Cross-Check` / `## References` were found in the three audited files.

### 3.2 Backbone gaps (report-only — main agent to fix; NOT edited by C4)

| Severity | File / line | Specific gap | Suggested fix for main agent |
|---|---|---|---|
| **High** | `sdv-architecture-overview.md:42` | Non-canonical ID `ECU-CH-BB-RED` in topology diagram SAFETY node. | Replace with `ECU-CH-BBW-RED` (canonical D2 ID, `SAFETY-ISLAND`, G1+G4). |
| **Medium** | `sdv-architecture-overview.md:34` | `ZCU_FR["ZCU-FR<br/>front-right I/O, steering, front sensors"]` implies zonal steering hosting; catalogue and allocation matrix place `ECU-CH-EPS` on `SAFETY-ISLAND` (G1) and describe ZCU-FR as front-right I/O, heat pump, coolant and front radar/camera rim. | Change "steering" to "heat pump / coolant rim" to match `zonal-allocation-matrix.md` §3. |
| **Low** | `sdv-architecture-overview.md:5,84` | `[ SoC and compute platforms]` has a leading space inside link text; service-layer row contains typo `some/ip TSN`. | Normalise to `[SoC and compute platforms]` and `SOME/IP over TSN`. |
| **Low** | `module-application-catalogue.md:36-37,47,55,58` | B1 rows use generic anchor shorthand (`body & comfort D4 IDs`, `D2/D4 sensor IDs`, `D1 & D6 energy IDs`, `D3 sensor IDs`, `DMS ID`) instead of explicit canonical IDs. | Replace shorthand with explicit canonical ID lists matching the corrected B1 anchor lines (contract §4 requires explicit catalogue anchors). |
| **Low (resolved by peer)** | `audits/wave-a4-verification.md:5` (peer agent file, observed mid-audit) | Broken relative link `../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md` was observed during an intermediate validation run; the peer fixed it before final validation. | No action needed; `check_repo.mjs` now passes. |

---

## 4. Fixes applied (exact edits made)

All fixes were applied **only** to the three audited B1 files.

### 4.1 `modules/01-zone-io-and-actuation.md`
1. Added **Handoff contracts** block after §2 scenario map with explicit power-mode (`APP-02-01` `PowerMode` → `APP-01-01` output enable / `APP-01-03` eFuse mask), OTA (`ECU-SY-OTA`/`APP-07-02`), diagnostics routing (`ECU-SY-DCM` + `ECU-NW-DIAG` + `ECU-SY-DEM` + `ECU-SY-VHM`), security (`APP-09-02`/`ECU-SY-SEC`/`APP-09-04`) and thermal/failover (`APP-02-04`, `APP-02-03`, `ECU-SY-SAFE`, `APP-06-04`) paths.
2. §3 `APP-01-01` anchor line expanded to include `ECU-EN-IBS`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-VHM`, `HPC-CENTRAL`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-PT-HV-JB`.
3. §4 `APP-01-02` anchor line expanded with explicit `ZCU-FL/FR/RL/RR`, `ECU-EN-EFUSE`, `ECU-EN-CTHERM`, `ECU-SY-SAFE`, `ECU-SY-DEM`, `ECU-SY-SEC`, `HPC-CENTRAL`.
4. §4.1 architecture: `PTC["ECU-BD-CTHERM blower and flap motors"]` → `PTC["ECU-EN-CTHERM cabin PTC heater and flap motors"]` (F1).
5. §5 `APP-01-03` anchor line expanded with `ECU-EN-TSUP`, `HPC-COCKPIT`; §5.4 state machine added `SHED_STAGE_1 --> RECOVERY: Voltage above 12.2 V illustrative` (F7).
6. §6 `APP-01-04` host/gate line now states the G1 (`ECU-PT-CMU`/`ECU-PT-BMS` stay `EDGE-LOCAL`) and G3 (`APP-03-01` in `HPC-ADAS`) boundaries; anchor line expanded with `ECU-PT-BMS`, `ECU-SY-SEC`, `HPC-CENTRAL`, explicit four ZCUs; §6.1 diagram split `RAW["Low rate regional sensor sources G2"]` from `EDGE["G1 edge safety sensors not ZCU conditioned"]`, routed `CMU` health/status only to `DEM`, and routed `CAM`/`RAD` GMSL2/100BASE-T1 MACsec streams directly to `HPC` via `APP-03-01`; §6.6 I/O table row updated accordingly (F2).
7. §References bullet 2 annotated `(public standards, accessed 2026-12-26)` (F10).

### 4.2 `modules/02-power-modes-and-energy-orchestration.md`
1. Added **Handoff contracts** block after §2 scenario map covering power modes, OTA, diagnostics routing (`ECU-SY-DCM`/`ECU-NW-DIAG`/`ECU-SY-DEM`/`ECU-SY-VHM`/`ECU-SY-EDR`), security (`APP-09-02`, `ECU-SY-PKI`, `APP-09-04`), thermal and failover (F5).
2. §3 `APP-02-01` anchors expanded with `ECU-EN-IBS`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-VHM`; §3.4 added `DEGRADED_HPC --> SAFE_STOP: Safety island power gate asserted` (F6, F9).
3. §4 `APP-02-02` anchor line expanded with `HPC-CENTRAL` (F6).
4. §5 `APP-02-03` host/gate corrected: `ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-EN-OBC`, `ECU-EN-V2L`, `ECU-EN-WPT` on `EDGE-LOCAL` (G1+G5); `ECU-EN-CCM` on `ZCU-RR` and `ECU-EN-SOLAR` on `ZCU-FL` (G2+G4 with R7 hardwired port lock / HVIL gate to `ECU-PT-HV-JB`); `ECU-EN-ISO15118` on `HPC-CENTRAL` (G3). Anchors expanded with `ECU-SY-OTA`, `ECU-SY-SEC`, `ECU-NW-FW`, `ZCU-FL`, `ZCU-RR` (F3, F6).
5. §5.2 `QUAR` label clarified to "keep charge contactors open"; added explicit fail-safe edges `DERATE -- "Cell limit still violated or HV fault" --> OPEN` and `LIMIT -- "Cell limit unrecoverable" --> OPEN`; §5.4 added `DERATE_CHARGE --> HV_FAULT_OPEN: Cell limit violated isolation fault or HVIL open` (F8).
6. §6 `APP-02-04` anchors expanded with `HPC-COCKPIT`, `ECU-PT-VCU`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-SY-DCM`, `ECU-SY-SAFE`; §6.1 ZFL node now includes `ECU-EN-CTHERM` (F6, F9).
7. §Reality Cross-Check standards bullet and §References bullet 1 annotated `(public standards, accessed 2026-12-26)` (F10).

### 4.3 `modules/03-perception-fusion-and-localisation.md`
1. Added **Handoff contracts** block after §2 scenario map covering power modes (`APP-02-01` `PowerMode`, `APP-01-03` sensor eFuse power), OTA (`ECU-SY-OTA`, `APP-07-01`/`07-03` signed slot bindings), diagnostics routing (`ECU-SY-DCM`/`ECU-NW-DIAG`/`ECU-SY-DEM`/`ECU-SY-EDR`/`ECU-SY-VHM`, no raw video/biometrics), security (`APP-09-02`, `ECU-SY-HSM`/`ECU-SY-PKI`, `ECU-SY-SEC`, `APP-09-04`) and thermal/failover (F5).
2. §3 `APP-03-01` host/gate line now states the G3+G4+G5 LiDAR and G3+G5 night-vision boundary (`ZCU-FR` supplies only power/eFuse and link health); anchors expanded with `ECU-SY-DCM`, `ECU-SY-HSM`, `ECU-NW-DIAG`, `ECU-SY-SEC`; §3.1 removed `LID --> ZFR` and `NV --> ZFR` and added direct `LID`/`NV` 10000/1000BASE-T1 MACsec links to `SW` plus `ZFR -- "eFuse sensor power and link health only" --> LID/NV`; §3.5 added `ECU-SY-DCM`/`ECU-NW-DIAG`/`ECU-SY-HSM` to diagnostic path (F4, F5, F6).
3. §4 `APP-03-02` anchors expanded with `ECU-AD-CTRL`, `ECU-AD-V2X`, `ZCU-FL`, `ECU-NW-DIAG`, `ECU-SY-SEC`; §4.2 `RADONLY` label corrected to "Radar available with or without camera" and fallback to "Radar dominant fallback with lowered confidence and speed cap" (F6, F9).
4. §5 `APP-03-03` anchors expanded with `HPC-COCKPIT`, `HPC-CENTRAL`, `ECU-AD-PLN`, `ZCU-FL`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC`; §5.1 GNSS node now labels `ECU-IF-NAV` SOME/IP origin from `HPC-COCKPIT`, and `ECU-NW-TSYNC` gPTP timebase node was added with edges to `PRED` and `FUSE`; §5.5 diagnostic path names `ECU-SY-DCM`/`ECU-NW-DIAG` (F5, F6, F9).
5. §6 `APP-03-04` anchors expanded with `HPC-CENTRAL`, `ECU-CH-EPS`, `ECU-SY-DCM`, `ECU-NW-DIAG`; §6.1 HMI node now includes `ECU-IF-CDC`; §6.5 diagnostic path names `ECU-SY-DCM`/`ECU-NW-DIAG` (F5, F6, F9).

**What was previously missed and now added:** canonical-ID correctness (`ECU-EN-CTHERM`), G1/G3 boundary enforcement for battery cell monitoring and camera/radar streams, G2+G4 charge-port placement for `ECU-EN-CCM`, G3+G5 direct-to-HPC placement for LiDAR/night vision, explicit cross-module handoff contracts for all six cross-cutting scenarios, complete canonical anchor traceability for all 12 APPs, two missing fail-safe/recovery state transitions, and explicit DoIP/UDS diagnostic routing endpoints.

---

## 5. Residual calibration items / limitations

- All numeric thresholds, timing budgets, DTC hex allocations, ASIL targets, quiescent currents, power limits and anti-pinch/GNSS/covariance gates in B1 remain *(illustrative)* or *(assumption)* pending OEM HARA/TARA, ISO 16750-2 load-dump tests, sensor/eFuse datasheets, ISO 15118 conformance testing, PRIVACY/UNECE R155/R156 assessment and HIL fault-injection campaigns; they are logged in [docs/reality-check/REALITY_CHECK_REPORT.md](../../../docs/reality-check/REALITY_CHECK_REPORT.md).
- The 153-ID catalogue is a variant-crossing engineering superset (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`); no single production vehicle is asserted to implement every ID or every redundant instance.
- No OEM-proprietary timing, calibration or cost data were available; neutral public standards (AUTOSAR CP/AP, ISO 26262, ISO/SAE 21434, ISO 14229-1, ISO 13400, ISO 11898-1, ISO 17987, ISO 15118, IEEE 802.1AS/Qbv/Qci/CB, UNECE R155/R156) are cited without claiming certification compliance.
- Backbone defects in §3.2 are outside C4's edit scope and require main-agent or peer-verifier action; the final `check_repo.mjs` result is therefore gated on those external files, not on B1.
- Peer agents are concurrently writing `domains/*`, `modules/04..09`, vehicle-flow and audit files; global validation counts reflect the worktree snapshot at the time of this audit.

---

## 6. Validation results

Exact command-output summaries from the repository root at audit close (2026-12-26):

| Command | Result |
|---|---|
| `node scripts/check_repo.mjs` | **Final run:** `Markdown files scanned : 347`, `Relative links checked : 6827`, `Mermaid blocks : 812`, `Distinct body IDs seen : 323`, `Body ID definitions : 254` → `PASS: links resolve and no duplicate handbook ID definitions.` (exit 0). An intermediate run before this audit file existed reported 2 broken links (`audits/README.md:29 -> ./wave-b1-verification.md` and a peer file link); both are resolved. |
| `node scripts/validate-mermaid.mjs` | `Mermaid blocks scanned: 812 in 230 files` — `PASS: all Mermaid blocks parse.` (exit 0), including all 45 B1 diagrams (15 + 16 + 14). |
| `node scripts/validate-level-chains.mjs` | `PASS book\01c-sdv-zonal-architecture\level-chain.md`; `Level-chain validation: 38 files, 1448 requirement rows, 1525 chain rows, 229 Mermaid blocks, 0 errors` (exit 0). All requirement IDs cited by B1 exist. |
| Forbidden exact-token scan (`KPT` standalone, `cockpit` substring allowed) | **0 hits** across the three audited module files + all cross-checked backbone files + this audit file. |
| B1 canonical-ID diff vs 153-ID catalogue | **0 non-canonical IDs** and **0 missing anchor IDs** across all 12 APPs after fixes. |
| B1 relative-link resolution | MOD-01: 10 links / 0 broken; MOD-02: 12 links / 0 broken; MOD-03: 13 links / 0 broken. No local-only links. |

---

## 7. Verdict

**PASS WITH NOTES** for Wave B1: all 12 applications now satisfy the application contract, G1–G5 placement gates, the 153-ID canonical catalogue, the 9/9/9 zonal census and the six cross-cutting scenarios; all high/medium/low findings in the audited files were fixed directly and all B1 diagrams, links, numeric markers, standards references and forbidden-token checks pass. Global `check_repo.mjs`, `validate-mermaid.mjs` and `validate-level-chains.mjs` all pass. Notes are the report-only backbone defects in §3.2 (notably the non-canonical `ECU-CH-BB-RED` and ZCU-FR "steering" label in `sdv-architecture-overview.md`, plus generic anchor shorthand in `module-application-catalogue.md`) which the main agent must resolve before the global gate.
