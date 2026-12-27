# ECU-EN-IMD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

# ECU-EN-IMD — On-Board HV Isolation Resistance Monitoring Device (IMD) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-EN-IMD` · **Canonical name:** On-Board HV Isolation Resistance Monitoring Device (IMD) · **Domain:** `D6 — Energy, Charging & Thermal` · **Layer:** `01d` living engineering handbook
**Baseline / provenance:** [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) Wave B addition `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13 (`P1`, `Production`, `D6`) and §3 boundary rationale row 7; anchored to [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6/D1 HV safety nodes `ECU-PT-HV-JB` / `ECU-PT-BMS` / `ECU-EN-CCM`, D1 calibration row 6 (`IMD calibration`), D1 gap `G-09` and D6 gap `G-D6-09`
**Parent derivation:** [06-energy-charging-thermal.md](../domains/06-energy-charging-thermal.md) · **Reality ledger:** [06-energy-charging-thermal.md](../web-evidence/06-energy-charging-thermal.md) §2.3, §5 `G-D6-09`; [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) calibration row 6
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, HV-architecture calibration and UN R100 / ISO 6469-3 type-approval sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-EN-IMD` is the **dedicated on-board HV isolation resistance monitoring device** permanently connected between the high-voltage DC bus pair (`HV+`, `HV-`) and the electrical chassis, continuously estimating insulation resistance of the complete HV system to chassis and asserting a hard-wired safe-state demand when the resistance falls below the regulatory minimum or the measurement channel becomes untrustworthy. Its normative anchors are UN Regulation No. 100 Rev.3 / [2026/1695] §5.1.3.1–5.1.3.2 and Annex 5A, [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) clauses 6.3.2.1/6.3.2.2/6.3.4 and ISO 23273 (fuel-cell vehicle electric-shock protection), which together fix **≥ 100 Ω/V for DC buses**, **≥ 500 Ω/V for AC buses**, and **≥ 500 Ω/V combined AC/DC unless additional AC protection is provided** ([EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng); [FMVSS 305 S5.3(a)](https://www.ecfr.gov/current/title-49/section-571.305), accessed 2026-12-26). Where the minimum cannot be maintained over vehicle life, ISO 6469-3:2021 clause 6.3.2.2 requires periodic or continuous isolation monitoring with a driver warning; UN R100 additionally defines the on-board isolation monitoring obligation for fuel-cell vehicles and the Annex 5A vehicle-based measurement method.

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13 and §3 row 7 record that UN R100 explicitly defines an *on-board isolation resistance monitoring system* between HV buses and electrical chassis, while D1 calibration row 6 explicitly names "IMD calibration" as an open owner distinct from HVIL window comparators and contactor weld detection. [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) calibration row 6 ties that open owner to UN R100 Annex 5A / FMVSS 305 S7.6 measurement evidence and the sourced BMS shock safety goal **ASIL-B, FTTI ≤ 30 ms** [S-06]; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) `G-D6-09` states that trip thresholds must be derived from the 100 Ω/V DC and 500 Ω/V AC floors plus measurement-uncertainty margin rather than borrowed from an illustrative table. `ECU-PT-HV-JB` owns contactors, HVIL loop and weld detection ([ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md)); `ECU-PT-BMS` owns cell-monitoring AFE and pack state ([ecu-pt-bms.md](./ecu-pt-bms.md)); `ECU-EN-CCM` owns charge-coupler pilot/HVIL ([ecu-en-ccm.md](./ecu-en-ccm.md)). None owns the continuous bus-to-chassis insulation measurement, its injection/source self-test, its type-approval measurement evidence, or its independent trip authority.

**Working concept in one paragraph.** `SWC-EN-IMD-ACQ` excites the coupled HV-to-chassis network with a low-energy, frequency-selected measurement signal (sinusoidal AC superposition or switched DC reference *(illustrative* topology selection *pending HV-ECU supplier qualification)*) through a known sense impedance and acquires the resulting leakage current via an isolated high-resolution ADC with synchronous demodulation; a switched precision reference resistor provides continuous end-to-end self-test of injection source, sense path and chassis bond. `SWC-EN-IMD-EST` compensates for HV-system Y-capacitance, inverter common-mode switching noise and temperature drift to compute `R_iso_DC`, `R_iso_AC` and `R_iso_Combined` with a confidence/validity qualifier, rejecting saturated, non-converged or out-of-range estimates rather than reporting a fabricated high resistance. `SWC-EN-IMD-GATE` compares each estimate against the voltage-scaled regulatory floors (`U_max * 100 Ω/V` DC, `U_max * 500 Ω/V` AC / combined, plus calibrated measurement-uncertainty margin *(assumption)*) and, on breach or channel fault, asserts a **hard-wired isolated inhibit** to `ECU-PT-HV-JB` and `ECU-SY-SAFE` (blocking precharge, main-contactor closure and charge/discharge enable) within the shock FTTI budget **≤ 30 ms** *(sourced SG2 shock FTTI [S-06] applied as an IMD allocation assumption pending OEM HARA)* while publishing an E2E/SecOC-protected CAN FD status to `ECU-PT-BMS`, `ECU-EN-PWR` and `HPC-CENTRAL` for supervisory awareness only. `SWC-EN-IMD-WARN` drives the driver tell-tale and warning text through `ECU-IF-IC` / `HPC-COCKPIT` and a local lamp check *(assumption)*; `SWC-EN-IMD-DIA` owns Dem/Dcm storage, freeze frames, signed calibration/RXSWIN binding, and UDS `0x29` Authentication (preferred) / `0x27` SecurityAccess (legacy) gates for calibration writes and routine control per ISO 14229-1:2026. On any internal fault, lost chassis sense bond, ADC saturation or authentication failure, the IMD is **fail-silent on resistance validity** and **fail-safe on the inhibit output**, never allowing an HPC or SOME/IP message to clear a trip. Electric shock itself is outside ISO 26262-3:2018 scope unless caused by malfunctioning E/E behaviour, so ISO 6469-3, UN R100 and ISO 23273 supply the complementary electrical-safety basis.

### 1.1 Placement gate G1–G5 decision for `ECU-EN-IMD`

| Gate | Criterion (from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), applied in [D6 domain](../domains/06-energy-charging-thermal.md)) | Assessment for `ECU-EN-IMD` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Insulation breach has direct electric-shock consequence; sourced BMS SG2 shock FTTI ≤ 30 ms ([S-06], accessed 2026-12-26) bounds the inhibit reaction | Dedicated `EDGE-LOCAL` HV-adjacent IMD card inside/next to `ECU-PT-HV-JB` or battery enclosure with **hard-wired** inhibit line, not a ZCU or HPC function |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not dominant.** HV sense leads and chassis bond are physically regional to the HV junction/battery, but the safety output is a fast hard-wired path, not a regional LIN/CAN actuator loop | No `ZCU` instantiation; ZCUs relay status only and are forbidden from triating or resetting IMD faults |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Advisory consumer only.** `ECU-EN-PWR`, `ECU-EN-CCM`, `ECU-EN-OBC`, `ECU-EN-DCDC` and `HPC-COCKPIT` consume qualified status, but the measurement and trip decision are local | `HPC-CENTRAL` may log/visualise IMD status; it must never gate or reset the hard-wired inhibit |
| `G4` | Shared / split logic with supervisor | **Triggered.** Split between IMD measurement/trip authority, `ECU-PT-HV-JB` contactor/HVIL/weld path, `ECU-PT-BMS` pack supervision and `ECU-SY-SAFE` independent shutdown | Explicit `**Implements**:` ownership firewall; DFA under ISO 26262-9:2018 Clause 7 for common 12 V supply, chassis reference and HV sense connector |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered.** Injection frequency, Y-capacitance compensation, UN R100 Annex 5A evidence and calibrated trip margin are supplier/type-approval frozen | Signed calibration dataset bound at HSM secure boot; UN R156 01 series RXSWIN and anti-rollback on any calibration or algorithm update |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL` IMD card integrated with `ECU-PT-HV-JB`/BDU or HV battery enclosure, with isolated analogue front end and dedicated hard-wired inhibit to `ECU-PT-HV-JB` and `ECU-SY-SAFE` | `DERIVED` Wave B addition from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13; distinct hardware/measurement boundary from `ECU-PT-BMS` and HVIL comparator |
| SoC class | AURIX TC3x/TC4x-class 32-bit lockstep MCU with HSM, isolated sigma-delta ADC, DDS/injection driver and CAN FD *(illustrative selection from catalogue class)* | ASIL-B(D) *(illustrative pending OEM HARA; sourced SG2 shock goal is ASIL-B, FTTI ≤ 30 ms [S-06])*; QM-legislated reporting partition; FFI from HV contactor switching analysed under ISO 26262-9:2018 Clause 5.4.9 / Table 1 |
| Stack | AUTOSAR Classic Platform R26-11 with Dem, Dcm, FiM, NvM, WdgM, CRC, E2E Profile 4 / Profile 11 and SecOC on CAN FD status PDUs; hard-wired safety inhibit path; UDS on DoCAN/DoIP via `ECU-NW-CGW`; SOME/IP **not** used for measurement, inhibit or warning signals (`G-11`, `G-15`) | E2E profile selection per payload per [AUTOSAR FO R26-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| HV sensing envelope | Permanently connected between `HV+`/`HV-` and electrical chassis with reinforced isolation for voltage class B (400 V and 800 V battery classes *(illustrative catalogue classes)*); low-energy injected measurement signal with current limiting *(illustrative)*; touch-current safety bounded by ISO 6469-3:2021 de-energised limit **≤ 2 mA AC / ≤ 10 mA DC** *(normative connector limit used here only as an upper design reference; injection amplitude is OEM HV-architecture calibration)* | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), accessed 2026-12-26 |
| Power / thermal envelope | 12 V critical-rail supply with capacitor-backed ride-through across load-dump and eFuse trip *(assumption, cf. G1/VLP-016)*; 1–3 W active share *(assumption)*; -40..+105 deg C board ambient *(illustrative)*; IP6K9K enclosure class *(assumption)* | Inhibit must survive a 12 V dip long enough to open/maintain HV contactors; independent capacitor-backed or pyrotechnic backup is a vehicle-level DFA item |
| Memory / CPU budget | 512 KB–1 MB Flash and 64–128 KB RAM *(assumption)*; 8–16 kB NvM for calibration digest, trip snapshot and Dem freeze frames *(assumption)*; estimator task <= 15 percent MCU budget *(assumption)* | Static allocation; dual-inverted inhibit-enable words with CRC; no dynamic memory in safety path |

| Regulatory threshold | Sourced value | Voltage-scaled example *(illustrative derivation from sourced ratio)* |
|---|---|---|
| DC bus isolation resistance | **≥ 100 Ω/V** of maximum working voltage ([UN R100 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), [ISO 6469-3:2021](https://www.iso.org/standard/81746.html), accessed 2026-12-26) | 400 V class → 40 kΩ; 800 V class → 80 kΩ *(illustrative arithmetic from sourced ratio)* |
| AC bus isolation resistance | **≥ 500 Ω/V** of maximum working voltage (same sources; FMVSS 305 S5.3(a)) | 400 V class → 200 kΩ; 800 V class → 400 kΩ *(illustrative arithmetic)* |
| Combined AC/DC buses | **≥ 500 Ω/V** combined unless additional AC protection is provided (ISO 6469-3:2021 clause 6.3.2.1; UN R100 §5.1.3.2) | 800 V class → 400 kΩ combined *(illustrative arithmetic)* |
| De-energised live-part limit | **< 30 V AC / < 60 V DC** or **≤ 0.2 J** stored energy with touch current **≤ 2 mA AC / ≤ 10 mA DC** (ISO 6469-3:2021 clauses 6.3.2.1, 6.3.4) | Post-trip contactor-open and active-discharge criterion owned with `ECU-PT-HV-JB` |

### 1.3 Variant applicability

| Variant | `ECU-EN-IMD` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV, 400 V class *(illustrative)*) | Continuous DC-bus IMD plus combined AC/DC check during charging and inverter-active operation; no AC export mode | All 5 SWCs active; `U_max` 400 V-class binding, lower harness capacitance profile *(illustrative)* |
| `VAR-PSUV-001` (Premium SUV, 800 V class *(illustrative)*, V2L/V2G capable) | Continuous DC and AC/combined monitoring with V2L/V2G AC-coupled bus supervision and higherfrequency inverter-noise rejection | All 5 SWCs active; `U_max` 800 V-class binding, combined 500 Ω/V floor with AC-protection flag checked at boot |
| `VAR-CVAN-001` (Commercial van, long HV harness / high Y-capacitance *(assumption)*) | Continuous monitoring with extended settling window and high-capacitance compensation; fleet depot isolation-trend journal | All 5 SWCs active; extended `SettlingWindow_ms`, longer harness leakage-current calibration *(all illustrative)* |

**Trace:** `REQ-EN-IMD-CFG-001`..`003`, `REQ-EN-SAF-001`, `REQ-EN-IF-001`, `UC-IMD-01`..`06`, [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md).

---

## 2. Use-Case Catalogue (`UC-IMD-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-IMD-01` Continuous bus-to-chassis insulation measurement | `SWC-EN-IMD-ACQ`, `SWC-EN-IMD-EST`, `ECU-PT-HV-JB` | HV bus energised or precharge requested; periodic measurement cage active | Reinforced sense path connected to `HV+`/`HV-` and chassis; signed calibration bound at boot; Y-capacitance model valid | `R_iso_DC`, `R_iso_AC` and `R_iso_Combined` with confidence qualifier published over E2E/SecOC CAN FD; UN R100 Annex 5A measurement evidence traceable | Suppress resistance claim (`RisoValid = false`), assert hard-wired inhibit on non-convergence or sense fault | `REQ-EN-IMD-FUN-001`, `REQ-EN-IMD-PERF-001`; `G-D6-09` |
| `UC-IMD-02` Regulatory floor breach and hard-wired HV inhibit | `SWC-EN-IMD-GATE`, `ECU-PT-HV-JB`, `ECU-SY-SAFE` | Confirmed `R_iso` below `U_max * 100 Ω/V` DC or `U_max * 500 Ω/V` AC/combined including calibrated uncertainty margin | Confirmed across two independent measurement windows *(assumption)*; inhibit-enable words agree; contactor state read back | Hard-wired HV inhibit asserted within shock FTTI ≤ 30 ms *(sourced SG2 goal applied as allocation assumption)*; precharge and main-contactor closure blocked; charge session terminated | Gate drivers disabled, contactors open, active discharge complete, resistance claim withheld while fault latched | `REQ-EN-IMD-FUN-002`, `REQ-EN-IMD-SAF-001`, `REQ-EN-IMD-PERF-002` |
| `UC-IMD-03` Driver tell-tale and service warning | `SWC-EN-IMD-WARN`, `ECU-IF-IC`, `HPC-COCKPIT` | ISO 6469-3 / UN R100 driver warning condition confirmed or IMD internal fault latched | Tell-tale lamp check per UN R100 paragraph 5.2.3 *(assumption on IMD-specific tell-tale allocation)*; HMI supervision alive | Optical tell-tale and warning text presented; Dem event stored with freeze frame of `R_iso`, `U_max`, temperature and contactor state | Independent lamp/driver alert retained if HPC or CAN FD HMI path is lost *(assumption)* | `REQ-EN-IMD-FUN-004`, `REQ-EN-IMD-IF-002` |
| `UC-IMD-04` Injection source, sense lead and chassis bond self-test | `SWC-EN-IMD-ACQ`, `SWC-EN-IMD-EST` | Key-on self-test and periodic in-service reference-resistor switching *(illustrative cadence)* | Precision reference resistor and sense ADC available; HV bus state permits injection | End-to-end gain/offset verified; open/short sense lead, lost chassis bond, ADC saturation and injection-source failure detected | Fail-silent on measurement validity plus `ImdSelfTestFault`; hard-wired inhibit asserted if HV is energised | `REQ-EN-IMD-FUN-003`, `REQ-EN-IMD-SAF-003` |
| `UC-IMD-05` Spoof, replay and unauthorised trip-reset defence | `SWC-EN-IMD-DIA`, `ECU-SY-SEC`, `ECU-NW-CGW` | Replayed `ImdStatus_OK` CAN FD frame, spoofed HPC reset command or unauthenticated calibration write | HSM secure boot and SecOC freshness active; `0x29` Authentication preferred with `0x27` legacy fallback | Rejected frame counted as security event; IMD inhibit latch cannot be cleared over CAN FD/DoIP or SOME/IP without authenticated standstill service | Hold latched inhibit and last authenticated status; notify IDS mirror | `REQ-EN-IMD-SEC-002`, `REQ-EN-IMD-SEC-003`, `REQ-EN-IMD-DIA-004` |
| `UC-IMD-06` Signed IMD calibration and RXSWIN update | Authorised tester, OTA backend, `ECU-SY-UCM`, `SWC-EN-IMD-DIA` | UDS `0x2E`/`0x31`/`0x34` update of `U_max`, DC/AC floor multiplier, uncertainty margin or compensation table with UN R156 01 series RXSWIN | `0x29` Authentication passed; HV de-energised and standstill interlock verified; A/B slot integrity checked | Signed calibration activated with anti-rollback; UN R100 Annex 5A measurement evidence regenerated; trip history preserved | Roll back to last known-good calibration and keep inhibit active if HV is re-energised | `REQ-EN-IMD-SEC-004`, `REQ-EN-IMD-CFG-002` |

---

## 3. Mandatory Requirement Types (8 Groups, 38 Rows)

All numeric thresholds not quoted from a cited standard are marked *(illustrative)* or *(assumption)*. Every row traces to D6/D1 canonical owners in [06-energy-charging-thermal.md](../domains/06-energy-charging-thermal.md), [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md), [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13 / §3 row 7, and gap ledger `G-D6-09` / `G-09`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-FUN-001` | `SYS.2` | `ECU-EN-IMD` shall be permanently connected between `HV+`/`HV-` and electrical chassis and continuously estimate insulation resistance for DC, AC and combined AC/DC bus topologies, publishing `R_iso_DC`, `R_iso_AC`, `R_iso_Combined` with a validity qualifier | UN R100 on-board isolation resistance monitoring system; ISO 6469-3:2021 clause 6.3.2.2 continuous monitoring when minimum cannot be maintained over life | ASIL-B(D) *(illustrative; SG2 shock ASIL-B sourced [S-06])* / P0 | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13; [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng); [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) | `ATP-IMD-001`, `ITP-IMD-001` | `UC-IMD-01` |
| `REQ-EN-IMD-FUN-002` | `SYS.1` | `ECU-EN-IMD` shall compare each valid resistance estimate against the voltage-scaled regulatory floors (≥ 100 Ω/V DC, ≥ 500 Ω/V AC and ≥ 500 Ω/V combined AC/DC unless additional AC protection is documented) plus calibrated measurement-uncertainty margin and assert a hard-wired HV inhibit on breach | UN R100 §5.1.3.1/§5.1.3.2, ISO 6469-3:2021 6.3.2.1, FMVSS 305 S5.3(a); `G-D6-09` | ASIL-B(D) *(illustrative)* / P0 | [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng); [FMVSS 305](https://www.ecfr.gov/current/title-49/section-571.305); `REQ-EN-SAF-001` | `ATP-IMD-002`, `STP-IMD-001` | `UC-IMD-02` |
| `REQ-EN-IMD-FUN-003` | `SWE.1` | `ECU-EN-IMD` shall execute end-to-end self-test of injection source, sense impedance, ADC and chassis bond using a switched precision reference resistor and report `ImdSelfTestFault` on gain/offset or continuity failure | Detects fail-silent measurement faults that would otherwise mimic a healthy high-resistance bus | ASIL-B(D) *(illustrative)* / P0 | `G-D6-09`; [batterydesign IMD overview](https://www.batterydesign.net/electrical/insulation-and-isolation/), accessed 2026-12-26 | `ITP-IMD-002`, `UTP-IMD-001` | `UC-IMD-04` |
| `REQ-EN-IMD-FUN-004` | `SYS.2` | On confirmed isolation breach or IMD internal fault, `ECU-EN-IMD` shall request driver warning through `ECU-IF-IC`/`HPC-COCKPIT` with tell-tale lamp check and store a Dem freeze frame containing `R_iso`, `U_max`, temperature and contactor state | ISO 6469-3:2021 6.3.2.2 driver warning; UN R100 paragraph 5.2.3 tell-tale and lamp check | ASIL-B interface / QM legislated *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html); [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) | `ATP-IMD-003`, `STP-IMD-002` | `UC-IMD-03` |
| `REQ-EN-IMD-FUN-005` | `DOM` / `SYS.1` | **Ownership firewall:** `ECU-EN-IMD` shall be the sole owner of bus-to-chassis insulation resistance measurement, UN R100 Annex 5A measurement evidence and the isolation-trip inhibit; HVIL window comparison, contactor weld detection and cell-monitoring AFE hardware trips remain with `ECU-PT-HV-JB` and `ECU-PT-BMS`; ZCU and HPC hosts shall not assert or clear `R_iso` or isolate-trip state | D1 `G-09` and discovery §3 row 7 require a distinct hardware/measurement boundary | ASIL-B(D) / QM legislated *(illustrative)* / P0 | `G-09`, `G-D6-09`; `D1 calibration row 6`; [ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md), [ecu-pt-bms.md](./ecu-pt-bms.md) | `ATP-IMD-001`, `STP-IMD-003` | `UC-IMD-01`, `UC-IMD-02` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-PERF-001` | `SYS.2` | Measurement estimation cycle shall be <= 100 ms *(assumption)* with Y-capacitance settling <= 1 s after HV energisation or contactor state change *(assumption)*; resistance claims issued before convergence shall be marked invalid | Bounds shock exposure while avoiding false low-resistance trips on large HV Y-capacitance | ASIL-B(D) *(illustrative)* / P0 | `G-D6-09`; [batterydesign insulation overview](https://www.batterydesign.net/electrical/insulation-and-isolation/) | `STP-IMD-001`, `ITP-IMD-001` | `UC-IMD-01` |
| `REQ-EN-IMD-PERF-002` | `SYS.1` | From confirmed floor breach or channel fault to hard-wired HV inhibit assertion shall be <= 30 ms *(sourced SG2 shock FTTI [S-06], applied as IMD timing allocation pending OEM HARA)*, independent of CAN FD, HPC or SOME/IP availability | Sourced BMS electric-shock safety goal FTTI ≤ 30 ms | ASIL-B(D) *(illustrative)* / P0 | [S-06 Infineon BMS FuSa note](https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf), accessed 2026-12-26; `D1 calibration row 6` | `ATP-IMD-002`, `STP-IMD-001` | `UC-IMD-02` |
| `REQ-EN-IMD-PERF-003` | `HWE` | Injected measurement energy and current shall be limited so the IMD does not itself create a direct-contact or touch-current hazard, with design headroom below the ISO 6469-3:2021 **≤ 2 mA AC / ≤ 10 mA DC** touch-current limit *(upper reference; injection amplitude is OEM calibration)* | Measurement source must not become the shock source | ASIL-B(D) *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) clause 6.3.4 | `STP-IMD-003`, `UTP-IMD-001` | `UC-IMD-01`, `UC-IMD-04` |
| `REQ-EN-IMD-PERF-004` | `SWE.2` | IMD task set WCET shall stay below 15 percent of host MCU budget *(assumption)* with demonstrated FFI from HV contactor switching and CAN FD communication under ISO 26262-4 / -9 | Guarantees measurement timing under switching noise and shared-host load | ASIL-B(D) / QM *(illustrative)* / P1 | `REQ-EN-PERF-004`; ISO 26262-9:2018 Clause 5.4.9 / Table 1 | `STP-IMD-003`, `ITP-IMD-004` | `UC-IMD-02` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-SAF-001` | `SYS.1` | Safety Goal `SG-EN-IMD-001`: an `ECU-EN-IMD` measurement or inhibit fault shall not permit sustained HV energisation when bus-to-chassis isolation is below the UN R100 / ISO 6469-3 minimum; safe state = hard-wired HV inhibit, gate-driver disable, contactors open, active discharge complete and driver warning *(illustrative pending OEM HARA)* | Goal-derived ASIL-B *(illustrative)* against electric-shock E/E malfunction; direct shock hazard itself is excluded from ISO 26262-3 and governed by ISO 6469-3 / UN R100 / ISO 23273 | ASIL-B(D) *(illustrative; SG2 shock ASIL-B / FTTI ≤ 30 ms sourced [S-06])* / P0 | [ISO 26262-3:2018](https://www.iso.org/publication/PUB200262.html); [S-06](https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf); ISO 26262-9:2018 Clause 5.4.9 / Table 1 | `ATP-IMD-002`, `STP-IMD-001` | `UC-IMD-02` |
| `REQ-EN-IMD-SAF-002` | `SYS.2` | TSR `TSR-EN-IMD-01`: the isolation-trip inhibit shall be a dual-channel hard-wired isolated path with dual-inverted enable words and independent read-back; loss of either channel, chassis sense bond or 12 V critical supply shall default to inhibit asserted | Single-fault tolerance and fail-safe default on the HV isolation path | ASIL-B(D) *(illustrative)* / P0 | `REQ-EN-IMD-SAF-001`; `ECU-PT-HV-JB`, `ECU-SY-SAFE` | `STP-IMD-001`, `ITP-IMD-003` | `UC-IMD-02`, `UC-IMD-04` |
| `REQ-EN-IMD-SAF-003` | `SWE.1` | SSR `SSR-EN-IMD-01`: no `R_iso` value shall be published as valid unless injection self-test, ADC range, convergence, temperature compensation and dual-window corroboration all pass; invalid estimates shall output `RisoValid = false` and assert inhibit when HV is active | Prevents a stuck-high ADC or saturated estimator from masking a real insulation fault | ASIL-B(D) *(illustrative)* / P0 | `REQ-EN-IMD-FUN-003`; `UC-IMD-04` | `ITP-IMD-002`, `UTP-IMD-001` | `UC-IMD-01`, `UC-IMD-04` |
| `REQ-EN-IMD-SAF-004` | `SWE.4` | Inhibit-enable words, trip latch and trip-timestamp storage shall use dual-inverted redundant storage with CRC and WdgM alive/logical supervision; a mismatch shall assert the safe state without software clearing | Detects stuck-at and single-event upsets in the latch storage | ASIL-B(D) *(illustrative)* / P1 | `REQ-EN-IMD-SAF-002`; `ECU-SY-SAFE` | `UTP-IMD-003` | `UC-IMD-02` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-SEC-001` | `SYS.2` | Host shall verify HSM-backed secure boot and reject unsigned IMD injection calibration, `U_max` binding, uncertainty margin or compensation tables | UN R155 [2025/5] CSMS and UN R156 01 series SUMS integrity; prevents forged trip thresholds | SEC P0 | `REQ-EN-SEC-001`; `ECU-SY-HSM`, `ECU-SY-BOOT` | `STP-IMD-004`, `ITP-IMD-004` | `UC-IMD-06` |
| `REQ-EN-IMD-SEC-002` | `SWE.2` | CAN FD `ImdStatus` and `ImdRiso` PDUs shall carry AUTOSAR E2E CRC/counter/timeout plus SecOC MAC/freshness; replayed or spoofed `ImdStatus_OK` frames shall be rejected and logged as security events | Prevents masking an isolation trip by replaying healthy status | SEC P0 | [AUTOSAR FO R26-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; `ECU-SY-SEC` | `ITP-IMD-002`, `ITP-IMD-004` | `UC-IMD-05` |
| `REQ-EN-IMD-SEC-003` | `SWE.2` | IMD calibration writes (`0x2E`), trip-latch clear, self-test routines (`0x31`) and measurement-evidence download shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) with security-event logging; ISO 14229-1:2026 keeps both services distinct | Protects safety calibration and trip history while preserving legacy workshop tools | SEC P0 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), accessed 2026-12-26; `REQ-EN-DIA-005` | `ITP-IMD-003`, `UTP-IMD-003` | `UC-IMD-05`, `UC-IMD-06` |
| `REQ-EN-IMD-SEC-004` | `SYS.2` | IMD OTA activation shall be inhibited unless HV is de-energised; signature failure or A/B rollback shall preserve the last known-good calibration and keep inhibit asserted until a fresh authenticated self-test passes | UN R156 01 series (in force 2026-06-04) safe-state and anti-rollback for RXSWIN-relevant updates | SEC P1 | `REQ-EN-OTA-003`; `ECU-SY-UCM` | `STP-IMD-004` | `UC-IMD-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-DIA-001` | `SYS.1` | `ECU-EN-IMD` shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` routed through `ECU-NW-CGW` on DoCAN/DoIP; local symbolic Dem events `ImdIsoBelowDcLimit`, `ImdIsoBelowAcLimit`, `ImdSelfTestFault`, `ImdSenseBondLost`, `ImdInhibitPathFault`, `ImdCalibrationMismatch`, `ImdAuthDenied` *(all illustrative names)* shall store freeze frames with `R_iso`, `U_max`, temperature and contactor state | Serviceability, tamper evidence and UN R100 diagnostic traceability | ASIL-B / QM *(illustrative)* / P0 | `REQ-EN-DIA-001`; `ECU-SY-DEM`, `ECU-SY-DCM` | `ATP-IMD-003`, `ITP-IMD-003` | `UC-IMD-02`, `UC-IMD-03` |
| `REQ-EN-IMD-DIA-002` | `SWE.2` | DID `0xF6A0` `R_iso_DC/AC/Combined` plus validity, `0xF6A1` applied `U_max` and signed calibration digest, `0xF6A2` trip-latch and self-test result *(all illustrative DID allocations)* shall be readable via `0x22`; RID `0x0630` reference-resistor self-test and `0x0631` inhibit-line loopback test *(illustrative)* shall run only at HV de-energised standstill with `0x29`/`0x27` access | Auditable resistance evidence and safe actuator test gating | ASIL-B / SEC *(illustrative)* / P1 | ISO 14229-1:2026; `REQ-EN-DIA-004` | `ITP-IMD-003`, `UTP-IMD-003` | `UC-IMD-04`, `UC-IMD-06` |
| `REQ-EN-IMD-DIA-003` | `SYS.2` | `ECU-EN-IMD` shall retain UN R100 Annex 5A vehicle-based isolation measurement evidence (test voltage/current, measured resistance, environmental condition and calibration version) for type-approval and periodic-inspection readout | UN R100 Annex 5A and ISO 6469-3:2021 periodic or continuous monitoring evidence duty | QM (legislated) / P0 | [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng); [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) | `ATP-IMD-003`, `STP-IMD-002` | `UC-IMD-01` |
| `REQ-EN-IMD-DIA-004` | `SWE.1` | Clearance of Dem isolation DTCs and trip-latch reset shall be refused while measured `R_iso` remains below the applicable floor or `RisoValid = false`, and shall be permitted only after authenticated standstill self-test | Prevents a workshop clear from masking a real insulation defect | ASIL-B(D) / SEC *(illustrative)* / P0 | `REQ-EN-IMD-SAF-003`; ISO 14229-1:2026 | `ITP-IMD-003`, `UTP-IMD-002` | `UC-IMD-03`, `UC-IMD-05` |
| `REQ-EN-IMD-DIA-005` | `SWE.2` | UDS response timing shall meet ISO 14229-2 `P2Server = 50 ms` and `P2*Server = 5000 ms` *(standard values)* and `0x29` Authentication role checks shall be logged for CSMS evidence | Standard diagnostic responsiveness and UN R155 evidence | SEC P1 | [ISO 14229-2](https://www.iso.org/standard/88666.html), accessed 2026-12-26; `ECU-SY-DCM` | `ITP-IMD-003` | `UC-IMD-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-CFG-001` | `DOM` / `SYS.1` | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall instantiate continuous bus-to-chassis IMD with variant-specific `U_max`, AC/DC coupling topology and harness-capacitance compensation; `VAR-PSUV-001` shall additionally supervise AC-coupled V2L/V2G buses | Variant HV topology and AC-export floors differ by variant | ASIL-B(D) / QM legislated *(illustrative)* / P0 | [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md); `REQ-EN-CFG-001` | `ATP-IMD-001`, `STP-IMD-003` | `UC-IMD-01` |
| `REQ-EN-IMD-CFG-002` | `SYS.2` | A signed calibration dataset shall bind maximum working voltage `U_max`, DC/AC resistance ratios (100 / 500 Ω/V), combined-bus AC-protection flag, uncertainty margin, injection frequency and settling window at HSM secure boot | Prevents cross-variant or cross-market threshold drift | ASIL-B(D) / SEC P0 | [EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng); [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) | `STP-IMD-004`, `ITP-IMD-004` | `UC-IMD-06` |
| `REQ-EN-IMD-CFG-003` | `SWE.2` | Mismatch between `ECU-EN-IMD` signed `U_max`/AC-protection binding and `ECU-PT-BMS` pack voltage class or `ECU-EN-CCM`/`ECU-EN-OBC` AC-coupling declaration shall inhibit HV energisation and log `ImdCalibrationMismatch` | Single consistent homologation envelope across HV sources | ASIL-B(D) *(illustrative)* / P0 | `REQ-PT-BMS-CFG-001`; `ECU-PT-BMS`, `ECU-EN-CCM` | `STP-IMD-003`, `ITP-IMD-002` | `UC-IMD-01`, `UC-IMD-06` |

### 3.7 Interface requirements (signals, services, units, hard-wired paths, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-IF-001` | `HWE` / `SWE.2` | Reinforced-isolated HV sense leads shall connect to `HV+`, `HV-` and electrical chassis with defined creepage/clearance for voltage class B; a dedicated isolated **hard-wired inhibit** line shall connect `ECU-EN-IMD` to `ECU-PT-HV-JB` and `ECU-SY-SAFE`, independent of CAN FD and HPC | Physical measurement boundary and G1 hard real-time safe-state path | ASIL-B(D) *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html); `REQ-EN-SAF-001`; `G-D6-09` | `STP-IMD-001`, `STP-IMD-003` | `UC-IMD-02` |
| `REQ-EN-IMD-IF-002` | `SWE.2` | CAN FD PDUs `Imd_RisoDc_kOhm`, `Imd_RisoAc_kOhm`, `Imd_RisoCombined_kOhm`, `Imd_RisoValid`, `Imd_TripLatch`, `Imd_SelfTestOk` and `Imd_WarnReq` shall be little-endian IEC 60559, protected by AUTOSAR E2E Profile 4 for > 8-byte PDUs or Profile 11 for <= 8-byte PDUs plus SecOC MAC/freshness | Authenticated, fresh status for BMS/PWR/HMI consumers | ASIL-B(D) / SEC P0 | [AUTOSAR FO R26-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf); `REQ-EN-IF-004` | `ITP-IMD-001`, `ITP-IMD-004` | `UC-IMD-01`, `UC-IMD-05` |
| `REQ-EN-IMD-IF-003` | `SYS.2` | No SOME/IP service shall carry `R_iso` validity, inhibit demand, trip latch or warning request; SOME/IP permitted only for offline fleet telemetry mirrors outside the HV safety loop | `G-11` / `G-15`: Ethernet supervisory only, never in HV closed loop | ASIL-B(D) / SEC *(illustrative)* / P0 | `G-11`, `G-15`; `REQ-EN-IF-005` | `STP-IMD-003`, `ITP-IMD-004` | `UC-IMD-02` |
| `REQ-EN-IMD-IF-004` | `SWE.2` | `ECU-EN-IMD` shall accept qualified `HvContactorState`, `HvBusVoltage_V`, `HvilLoopOk` and `ChargingSessionActive` inputs over E2E-protected CAN FD from `ECU-PT-HV-JB`/`ECU-PT-BMS`/`ECU-EN-CCM`, and shall not treat HVIL closure or contactor weld feedback as a substitute for insulation resistance measurement | Preserves D1 `G-09` separation between HVIL/weld and IMD | ASIL-B(D) *(illustrative)* / P0 | `G-09`; [ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md), [ecu-en-ccm.md](./ecu-en-ccm.md) | `ITP-IMD-001`, `ITP-IMD-002` | `UC-IMD-01`, `UC-IMD-02` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-IMD-ENV-001` | `HWE` | IMD analogue front end and cabling shall meet UN R10 07-series EMC immunity including inverter common-mode and radiated fields, with synchronous demodulation and filtering rejecting switching-frequency interference without masking a real insulation fault | HV inverter switching noise is the dominant measurement-error source | ASIL-B(D) *(illustrative)* / P0 | [UN R10 07 series](https://eur-lex.europa.eu/eli/reg/2026/2583/oj); `REQ-EN-ENV-002` | `STP-IMD-003`, `ATP-IMD-003` | `UC-IMD-01` |
| `REQ-EN-IMD-ENV-002` | `HWE` | IMD shall satisfy ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads and LV 124 load classes *(assumption)*, maintaining the hard-wired inhibit through cold-crank undervoltage and load-dump transients | No spurious clear or loss of inhibit on LV disturbance | ASIL-B(D) *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); `REQ-EN-ENV-003` | `STP-IMD-003`, `ITP-IMD-003` | `UC-IMD-02` |
| `REQ-EN-IMD-ENV-003` | `HWE` | HV sense connectors, reinforced barrier and chassis bond shall withstand -40..+105 deg C board ambient *(illustrative)*, humidity/condensation and contamination such that creepage/clearance and measured leakage remain within calibrated uncertainty over vehicle life | Moisture and chafe are the main in-service causes of isolation loss and false trips | ASIL-B(D) / QM legislated *(illustrative)* / P0 | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) clauses 6.3.2, 6.3.4 | `STP-IMD-003`, `ATP-IMD-003` | `UC-IMD-01`, `UC-IMD-04` |
| `REQ-EN-IMD-ENV-004` | `HWE` | Capacitor-backed 12 V ride-through shall sustain the inhibit output across an eFuse trip or 12 V loss for at least the contactor-open plus active-discharge duration *(assumption; vehicle-level DFA)* | Post-crash HV isolation survivability `VLP-016` | ASIL-B(D) *(illustrative)* / P0 | `vehicle-level-failure-point-audit.md` `VLP-016`; [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13 | `ATP-IMD-002`, `STP-IMD-003` | `UC-IMD-02` |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain references (`spec-kit-v-model` v0.7.2) are plain-code notes only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-EN-IMD-001` Domain intent | Dedicated `EDGE-LOCAL` on-board HV isolation resistance monitoring device owning continuous bus-to-chassis measurement, UN R100/ISO 6469-3 floor comparison, hard-wired inhibit, driver warning and Annex 5A evidence; firewall vs `ECU-PT-HV-JB` HVIL/weld and `ECU-PT-BMS` AFE (`G-09`, `G-D6-09`) | `ATP-IMD-001`, `ATP-IMD-003` | `REQ-EN-IMD-FUN-001`, `REQ-EN-IMD-FUN-002`, `REQ-EN-IMD-FUN-005`, `REQ-EN-IMD-DIA-003` | **Status**: Approved |
| `SYS.1` | `SYS1-EN-IMD-001` Stakeholder + safety goal | `SG-EN-IMD-001`: no sustained HV energisation when isolation is below regulatory minimum due to malfunctioning E/E behaviour; ASIL-B(D) *(illustrative; sourced SG2 shock ASIL-B / FTTI ≤ 30 ms [S-06])*, electric-shock hazard complemented by ISO 6469-3 / UN R100 / ISO 23273 | `ATP-IMD-002`, `ATP-IMD-003` | `DOM-EN-IMD-001` | **Status**: Approved |
| `HAZ` | `HAZ-EN-IMD-001` HARA / hazard analysis | Undetected bus-to-chassis insulation loss, false-high `R_iso` from stuck ADC or saturated estimator, delayed or suppressed inhibit, spurious trip disabling propulsion, common-cause 12 V/chassis reference failure with HVIL path, spoofed healthy IMD status; ASIL-B *(illustrative pending OEM HARA)* on shock interface, QM legislated on evidence | `ATP-IMD-002` | `SYS1-EN-IMD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-EN-IMD-001` TSR + allocation | Allocate `SWC-EN-IMD-ACQ/EST/GATE/WARN/DIA` to `EDGE-LOCAL` IMD card; hard-wired dual-channel inhibit, E2E/SecOC CAN FD status, `0x29`/`0x27` write gate, no SOME/IP in trip path, `G-09` ownership firewall | `STP-IMD-001`, `STP-IMD-002`, `STP-IMD-004` | `SYS1-EN-IMD-001`, `REQ-EN-IMD-SAF-002`, `REQ-EN-IMD-IF-003` | **Status**: Approved |
| `HWE` | `HWE-EN-IMD-001` Hardware requirements | Reinforced class-B HV sense front end, low-energy injection source, precision reference resistor, isolated sigma-delta ADC, lockstep MCU with HSM, dual-inverted inhibit drivers, capacitor-backed 12 V ride-through, UN R10 / ISO 16750 envelope | `STP-IMD-003` | `SYS2-EN-IMD-001`, `REQ-EN-IMD-ENV-001`..`004`, `REQ-EN-IMD-PERF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-EN-IMD-001` SSR | Injection self-test, Y-capacitance-compensated DC/AC/combined resistance estimation, confidence/convergence qualifier, regulatory floor comparison with uncertainty margin, fail-silent on ambiguity, Dem freeze frames | `ITP-IMD-001`, `ITP-IMD-002` | `SYS2-EN-IMD-001`, `REQ-EN-IMD-SAF-003`, `REQ-EN-IMD-FUN-003` | **Status**: Approved |
| `SWE.2` | `SWE2-EN-IMD-001` SW architecture | 5 AUTOSAR CP R26-11 SWCs: `SWC-EN-IMD-ACQ`, `SWC-EN-IMD-EST`, `SWC-EN-IMD-GATE`, `SWC-EN-IMD-WARN`, `SWC-EN-IMD-DIA`; FFI from contactor switching and communication tasks | `ITP-IMD-003`, `ITP-IMD-004` | `SWE1-EN-IMD-001`, `REQ-EN-IMD-SEC-002` | **Status**: Approved |
| `SWE.3` | `SWE3-EN-IMD-001` Module / detailed design | `ImdAcq_Run`, `ImdEst_ComputeResistance`, `ImdGate_Evaluate`, `ImdWarn_Run`, `ImdDia_Run` with bounded state machines, explicit unit/kOhm scaling and dual-inverted inhibit words | `UTP-IMD-001`, `UTP-IMD-002` | `SWE2-EN-IMD-001`, `REQ-EN-IMD-PERF-001` | **Status**: Approved |
| `SWE.4` | `SWE4-EN-IMD-001` Code-level design | Static allocation, bounded loops, guarded division and saturation, dual-inverted inhibit-enable storage, CRC/NvM atomic commit, E2E return-code check before status use, MISRA C:2025 / CERT C | `UTP-IMD-003` | `SWE3-EN-IMD-001`, `REQ-EN-IMD-SAF-004` | **Status**: Approved |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-IMD-001`..`003` | `DOM-EN-IMD-001`, `SYS1-EN-IMD-001`, `HAZ-EN-IMD-001` | `REQ-EN-IMD-FUN-001`, `REQ-EN-IMD-FUN-002`, `REQ-EN-IMD-DIA-003`, `REQ-EN-IMD-PERF-002` | `**Status**: Approved` on `SYS.1` | UN R100 Annex 5A vehicle measurement report reproduces injected fault resistances at 100 Ω/V DC and 500 Ω/V AC/combined floors; hard-wired inhibit and tell-tale pass on 400 V and 800 V class variants *(illustrative classes)* |
| System | `STP-IMD-001`..`004` | `SYS2-EN-IMD-001`, `HWE-EN-IMD-001` | `SYS2-EN-IMD-001`, `HWE-EN-IMD-001`, `REQ-EN-IMD-IF-001`, `REQ-EN-IMD-IF-003`, `REQ-EN-IMD-ENV-001` | `**Status**: Approved` on `HWE` | Inhibit asserted <= 30 ms *(sourced SG2 FTTI applied as allocation assumption)* under inverter EMC and 12 V dip; no SOME/IP in trip path; secure boot rejects unsigned calibration |
| Integration | `ITP-IMD-001`..`004` | `SWE1-EN-IMD-001`, `SWE2-EN-IMD-001` | `SWE1-EN-IMD-001`, `SWE2-EN-IMD-001`, `REQ-EN-IMD-SEC-003`, `REQ-EN-IMD-DIA-002` | `**Status**: Approved` on `SWE.2` | E2E/SecOC replay dropped; self-test reference fault and calibration mismatch trigger inhibit; DID `0xF6A0`..`0xF6A2` and RID `0x0630`/`0x0631` pass with `0x29`/`0x27` separation |
| Unit | `UTP-IMD-001`..`003` | `SWE3-EN-IMD-001`, `SWE4-EN-IMD-001` | `SWE3-EN-IMD-001`, `SWE4-EN-IMD-001`, `REQ-EN-IMD-SAF-004` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; divide-by-zero, ADC saturation, inverted-enable mismatch and NvM CRC faults default to safe state; 100 percent branch coverage on ASIL-B(D) guards *(illustrative target)* |

```mermaid
flowchart LR
    DOM["DOM EN IMD 001"] --> S1["SYS1 EN IMD 001"]
    S1 --> HAZ["HAZ EN IMD 001"]
    HAZ --> S2["SYS2 EN IMD 001"]
    S2 --> HWE["HWE EN IMD 001"]
    S2 --> W1["SWE1 EN IMD 001"]
    W1 --> W2["SWE2 EN IMD 001"]
    W2 --> W3["SWE3 EN IMD 001"]
    W3 --> W4["SWE4 EN IMD 001"]
    ATP["ATP IMD 001 to 003"] -. verifies .-> S1
    STP["STP IMD 001 to 004"] -. verifies .-> S2
    STP -. verifies .-> HWE
    ITP["ITP IMD 001 to 004"] -. verifies .-> W2
    UTP["UTP IMD 001 to 003"] -. verifies .-> W4
```

### 4.2 SWE.4 MISRA C:2025 / CERT C excerpt — Resistance estimation and dual-inverted trip guard

Illustrative production-shaped excerpt for `SWC-EN-IMD-EST` / `SWC-EN-IMD-GATE`; symbol names are generic. The 100 and 500 Ω/V ratios are sourced from UN R100 / ISO 6469-3:2021; the uncertainty margin, convergence counter and inverted-enable word are *(illustrative)* / *(assumption)* pending OEM HV-architecture calibration.

```c
/* MISRA C:2025 / CERT C oriented: static allocation, no dynamic memory, bounded loops */
#include <stdint.h>
#include <stdbool.h>

#define IMD_OHM_PER_V_DC        100U    /* UN R100 5.1.3.1 and ISO 6469-3 6.3.2.1 */
#define IMD_OHM_PER_V_AC        500U    /* UN R100 5.1.3.2 and ISO 6469-3 6.3.2.1 */
#define IMD_MARGIN_PERCENT      15U     /* measurement uncertainty margin, illustrative */
#define IMD_CONFIRM_WINDOWS     2U      /* dual-window corroboration, assumption */
#define IMD_INVERTED_ENABLE     0x5AA5U /* dual-inverted storage, illustrative */
#define IMD_MAX_U_VOLTAGE       1000U   /* class-B scaled upper bound, illustrative */

typedef enum {
    IMD_BUS_DC = 0U,
    IMD_BUS_AC = 1U,
    IMD_BUS_COMBINED = 2U
} ImdBusType;

typedef struct {
    uint32_t u_max_v;
    uint32_t r_iso_kohm_x10;   /* scaled resistance, 0 means invalid */
    uint16_t enable_word;
    uint16_t enable_inverse;
    uint8_t  confirm_windows;
} ImdGateSlotType;

static ImdGateSlotType imd_active;
static ImdGateSlotType imd_shadow;

static bool ImdGate_SlotValid(const ImdGateSlotType *slot)
{
    return ((slot->enable_word == IMD_INVERTED_ENABLE) &&
            (slot->enable_inverse == (uint16_t)(~IMD_INVERTED_ENABLE)) &&
            (slot->u_max_v > 0U) && (slot->u_max_v <= IMD_MAX_U_VOLTAGE));
}

/* Implements SWE3-EN-IMD-001 / REQ-EN-IMD-FUN-002: guarded division, no fabricated high R */
static bool ImdEst_ComputeResistance(uint32_t v_excite_mv, uint32_t i_leak_ua,
                                     bool self_test_ok, bool adc_in_range,
                                     bool converged, uint32_t *r_iso_kohm_x10)
{
    uint64_t r_kohm_x10;
    if ((r_iso_kohm_x10 == NULL) || (!self_test_ok) || (!adc_in_range) ||
        (!converged) || (i_leak_ua == 0U)) {
        return false; /* fail-silent: caller asserts inhibit when HV is active */
    }
    /* R[kOhm] * 10 = V[mV] * 10 / I[uA]; uint64 avoids intermediate overflow */
    r_kohm_x10 = ((uint64_t)v_excite_mv * 10U) / (uint64_t)i_leak_ua;
    if (r_kohm_x10 > 0xFFFFFFFFULL) {
        return false;
    }
    *r_iso_kohm_x10 = (uint32_t)r_kohm_x10;
    return true;
}

/* Implements SWE3-EN-IMD-001 / REQ-EN-IMD-PERF-002: floor = U_max * ratio * (1 + margin) */
static bool ImdGate_Evaluate(const ImdGateSlotType *slot, ImdBusType bus,
                             uint32_t r_iso_kohm_x10)
{
    uint32_t ratio;
    uint64_t floor_kohm_x10;
    if ((slot == NULL) || (!ImdGate_SlotValid(slot)) || (r_iso_kohm_x10 == 0U)) {
        return false; /* fail-safe: inhibit asserted */
    }
    ratio = (bus == IMD_BUS_DC) ? IMD_OHM_PER_V_DC : IMD_OHM_PER_V_AC;
    floor_kohm_x10 = ((uint64_t)slot->u_max_v * ratio *
                      (100U + IMD_MARGIN_PERCENT)) / 1000U; /* V * ohm/V / 100 = kOhm*10 */
    return (r_iso_kohm_x10 > floor_kohm_x10);
}

/* Implements REQ-EN-IMD-SAF-002, REQ-EN-IMD-SAF-004: dual-window and inverted-enable commit */
static bool ImdGate_CommitTrip(bool floor_ok, bool est_valid)
{
    bool safe_to_energise = false;
    if (ImdGate_SlotValid(&imd_active)) {
        imd_shadow = imd_active;
        if (est_valid && floor_ok) {
            if (imd_shadow.confirm_windows < IMD_CONFIRM_WINDOWS) {
                imd_shadow.confirm_windows++;
            }
        } else {
            imd_shadow.confirm_windows = 0U; /* instant inhibit on breach or invalid estimate */
        }
        imd_shadow.enable_word = IMD_INVERTED_ENABLE;
        imd_shadow.enable_inverse = (uint16_t)(~IMD_INVERTED_ENABLE);
        ImdGate_CommitShadow();
        safe_to_energise = (imd_active.confirm_windows >= IMD_CONFIRM_WINDOWS);
    }
    return safe_to_energise; /* false asserts hard-wired inhibit via ImdGate_SafeOutput() */
}
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    HV["HV battery DC link HV+ and HV-"] -->|"reinforced isolated sense leads"| IMD["ECU EN IMD on EDGE LOCAL"]
    CHASSIS["Electrical chassis bond"] -->|"chassis reference sense"| IMD
    IMD -->|"hard wired dual channel inhibit <=30 ms"| JB["ECU PT HV JB contactors precharge HVIL"]
    IMD -->|"hard wired safe state demand"| SAFE["ECU SY SAFE independent shutdown"]
    IMD -->|"CAN FD E2E and SecOC R_iso and trip latch"| BMS["ECU PT BMS pack supervision"]
    BMS -->|"U_max and contactor state E2E"| IMD
    JB -->|"HVIL state and contactor feedback E2E"| IMD
    IMD -->|"qualified warning request"| CLU["ECU IF IC and HPC COCKPIT tell tale"]
    CCM["ECU EN CCM charge coupler"] -->|"charging session and AC coupling state"| IMD
    HPC["HPC CENTRAL telemetry mirror only"] -. read only .-> IMD
    TESTER["Authorised tester and OTA backend"] -->|"UDS 0x29 or 0x27"| CGW["ECU NW CGW DoCAN and DoIP"]
    CGW -->|"signed calibration and RXSWIN"| IMD
```

```mermaid
flowchart LR
    subgraph APP["AUTOSAR CP R26-11 Application Layer on ECU EN IMD"]
        S1["SWC EN IMD ACQ ASIL B D"]
        S2["SWC EN IMD EST ASIL B D"]
        S3["SWC EN IMD GATE ASIL B D"]
        S4["SWC EN IMD WARN ASIL B interface"]
        S5["SWC EN IMD DIA QM and SEC"]
    end
    subgraph RTE["RTE and VFB with E2E Transformer"]
        E2E["E2E P4 and P11"]
        SECOC["SecOC MAC and freshness"]
    end
    subgraph BSW["Basic Software"]
        COM["CAN FD COM and PduR"]
        DEM["Dem and DCM and FiM"]
        NVM["NvM CRC and dual inverted latch"]
        WDGM["WdgM alive and logical"]
    end
    subgraph HW["IMD Card Hardware"]
        INJ["Injection source and reference resistor"]
        ADC["Isolated sigma delta ADC and demodulator"]
        INH["Dual hard wired inhibit drivers"]
        HSM["HSM secure boot and signature"]
    end
    S1 --> INJ
    INJ --> ADC --> S1
    S1 --> S2 --> S3
    S3 --> INH
    S3 --> S4
    S3 --> NVM
    S5 --> DEM --> COM
    S4 --> E2E --> COM
    COM --> SECOC
    HSM --> SECOC
    HSM --> S5
    WDGM --> S3
```

```mermaid
flowchart LR
    subgraph TOPOLOGY["Measurement and power redundancy topology"]
        HVDC["HV DC bus plus and minus"]
        YCAP["System Y capacitance and inverter common mode"]
        SENSE["Dual reinforced sense and chassis bond"]
        SELF["Switched precision reference resistor self test"]
        EST["Y compensated resistance estimator"]
        ARM["Dual window confirmation and dual inverted latch"]
        INH1["Hard wired inhibit channel A to HV JB"]
        INH2["Hard wired inhibit channel B to ECU SY SAFE"]
        SUP["12 V critical rail with capacitor ride through"]
        FB["Fail silent validity and fail safe inhibit path"]
    end
    HVDC --> YCAP --> SENSE
    SELF --> SENSE
    SENSE --> EST
    EST --> ARM
    ARM --> INH1
    ARM --> INH2
    SUP -->|"undervoltage or eFuse trip"| FB
    EST -->|"self test fail or saturation"| FB
    FB --> ARM
```

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> SELF_TEST : signed_calibration_and_hsm_ok
    BOOT_VERIFY --> INHIBIT_ACTIVE : boot_or_signature_fail
    SELF_TEST --> SETTLING : reference_and_chassis_bond_ok
    SELF_TEST --> INHIBIT_ACTIVE : self_test_or_bond_fault
    SETTLING --> MONITOR_OK : convergence_and_above_floor
    SETTLING --> INHIBIT_ACTIVE : convergence_timeout
    MONITOR_OK --> WARN_ONLY : resistance_degrading_toward_floor
    WARN_ONLY --> MONITOR_OK : resistance_recovered
    WARN_ONLY --> INHIBIT_ACTIVE : floor_breach_confirmed
    MONITOR_OK --> INHIBIT_ACTIVE : floor_breach_confirmed
    INHIBIT_ACTIVE --> SERVICE_RESET : hv_deenergised_and_0x29_authenticated
    SERVICE_RESET --> SELF_TEST : self_test_passed
    MONITOR_OK --> INHIBIT_ACTIVE : internal_fault_or_supply_loss
    INHIBIT_ACTIVE --> [*]
```

**Trace:** `REQ-EN-IMD-SAF-001`, `REQ-EN-IMD-DIA-001`..`005`, `REQ-EN-IMD-IF-001`..`004`, `UC-IMD-01`..`06`.

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-EN-IMD-ACQ` — Injection Source, Leakage Acquisition and Self-Test

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** generate the bounded, frequency-selected injection signal, synchronously demodulate the chassis leakage current and execute continuous injection/sense/chassis-bond self-test via a switched precision reference resistor.

#### Block architecture

```mermaid
flowchart LR
    CTRL["Signed injection frequency and amplitude"] --> DDS["Low energy injection source"]
    DDS --> SENSE["HV plus minus and chassis sense impedances"]
    REF["Switched precision reference resistor"] --> SENSE
    SENSE --> ADC["Isolated sigma delta ADC"]
    ADC --> DEMOD["Synchronous demodulation and filtering"]
    DEMOD --> GAIN["Gain offset and temperature compensation"]
    GAIN --> PUB["Leakage current and excitation vector"]
    GAIN -->|"out of range"| FAULT["ImdSelfTestFault and ImdSenseBondLost"]
    REF -->|"reference mismatch"| FAULT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdAcq_Run 100 ms"] --> SELF["Reference resistor and chassis bond self test ok"]
    SELF -->|no| SAFE["Set RisoValid false and assert hard wired inhibit"]
    SELF -->|yes| RANGE["ADC in range and no saturation"]
    RANGE -->|no| SAFE
    RANGE -->|yes| NOISE["Demodulation converged under inverter noise"]
    NOISE -->|no| SAFE
    NOISE -->|yes| LIMIT["Injection current below calibrated safety cap"]
    LIMIT -->|no| SAFE
    LIMIT -->|yes| OUT["Publish leakage current excitation voltage and confidence"]
    SAFE --> DEM["Log ImdSelfTestFault and notify GATE DIA"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant REF as "Switched precision reference"
    participant ACQ as "SWC EN IMD ACQ"
    participant ADC as "Isolated ADC and demodulator"
    participant EST as "SWC EN IMD EST"
    participant DIA as "SWC EN IMD DIA"
    ACQ->>REF: "Switch reference path for self test window"
    REF-->>ADC: "Known leakage response through sense impedance"
    ADC->>ACQ: "Raw leakage sample and excitation voltage"
    ACQ->>ACQ: "Check gain offset range and chassis bond continuity"
    alt Self test or ADC fault
        ACQ->>EST: "RisoValid false and fault reason"
        ACQ->>DIA: "ImdSelfTestFault Dem event with freeze frame"
    else Acquisition valid
        ACQ->>EST: "Leakage vector excitation voltage and confidence"
        EST-->>ACQ: "AcquisitionAck and next injection window"
    end
```

#### State / timing view (100 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_WINDOW
    WAIT_WINDOW --> INJECT : injection_window_due
    INJECT --> SELF_TEST : reference_switch_requested
    SELF_TEST --> CONVERT : reference_ok
    SELF_TEST --> FAULT : reference_or_bond_fail
    CONVERT --> CONVERGED : adc_in_range_and_demod_locked
    CONVERT --> FAULT : adc_saturated_or_no_lock
    CONVERGED --> WAIT_WINDOW : vector_published
    FAULT --> WAIT_WINDOW : fault_logged_and_inhibit_asserted
```

| Aspect | Specification |
|---|---|
| Inputs | `InjectionFreq_Hz`, `InjectionAmplitude_mV` *(illustrative calibration)*, `ReferenceResistorStatus`, `ChassisBondStatus`, `Temperature_C`, `InverterNoiseIndicator` |
| Outputs | `I_Leak_uA`, `V_Excite_mV`, `AcqConfidence`, `RisoValid`, `ImdSelfTestFault`, `ImdSenseBondLost` |
| Scheduling | 100 ms periodic *(assumption)*; WCET 2.0 ms *(assumption)*; self-test reference window 10 ms every 1 s *(illustrative)* |
| Calibration | Injection frequency band, amplitude cap, demodulation filter order, gain/offset temperature table *(all illustrative pending supplier HV-architecture qualification)* |
| Failure modes | Injection source dead, reference resistor drift, sense lead open/short, lost chassis bond, ADC saturation, inverter common-mode swamping |
| DTC / UDS | Local Dem `ImdSelfTestFault`, `ImdSenseBondLost`; RID `0x0630` *(illustrative)* reference self-test at HV de-energised standstill with `0x29`/`0x27` |

### 6.2 `SWC-EN-IMD-EST` — Y-Capacitance-Compensated Isolation Resistance Estimator

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** separate resistive leakage from HV-system Y-capacitance and inverter common-mode current to produce qualified `R_iso_DC`, `R_iso_AC` and `R_iso_Combined` estimates.

#### Block architecture

```mermaid
flowchart LR
    ACQ["Leakage and excitation vector from ACQ"] --> SYNC["In phase and quadrature separation"]
    YC["Y capacitance compensation model"] --> SYNC
    SYNC --> TEMP["Temperature and contamination drift correction"]
    TEMP --> DC["DC bus resistance estimate"]
    TEMP --> AC["AC and combined bus resistance estimate"]
    DC --> CONF["Convergence and plausibility qualifier"]
    AC --> CONF
    CONF --> PUB["Qualified Riso vector to GATE WARN DIA"]
    CONF -->|"non convergence or conflict"| SAFE["RisoValid false and inhibit demand"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdEst_ComputeResistance on acquisition"] --> VALID["AcqConfidence ok and self test ok"]
    VALID -->|no| SAFE["RisoValid false and request inhibit"]
    VALID -->|yes| ILEAK["Leakage current strictly positive"]
    ILEAK -->|no| SAFE
    ILEAK -->|yes| YC["Separate resistive and capacitive quadrature components"]
    YC -->|model invalid| SAFE
    YC -->|model ok| RANGE["Riso within physical measurement range"]
    RANGE -->|no| SAFE
    RANGE -->|yes| DUAL["Dual window corroboration for rising resistance"]
    DUAL --> OUT["Publish Riso DC AC Combined with validity true"]
    SAFE --> DEM["Log estimator confidence fault if persistent"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant ACQ as "SWC EN IMD ACQ"
    participant EST as "SWC EN IMD EST"
    participant GATE as "SWC EN IMD GATE"
    participant WARN as "SWC EN IMD WARN"
    participant DIA as "SWC EN IMD DIA"
    ACQ->>EST: "I_Leak_uA V_Excite_mV AcqConfidence"
    EST->>EST: "Apply Y capacitance and temperature compensation"
    alt Estimation valid and converged
        EST->>GATE: "Riso DC AC Combined and RisoValid true"
        GATE-->>EST: "Floor evaluation result"
        EST->>DIA: "Qualified resistance snapshot for DID 0xF6A0"
    else Non convergence saturation or conflict
        EST->>GATE: "RisoValid false and inhibit demand"
        EST->>WARN: "Driver warning request"
        EST->>DIA: "Estimator confidence Dem event"
    end
```

#### State / timing view (estimation cage)

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> SETTLING : hv_energised_or_precharge_request
    INIT --> INVALID : acq_confidence_false
    SETTLING --> VALID : quadrature_converged
    SETTLING --> INVALID : settling_timeout
    VALID --> DEGRADED : resistance_trend_downward
    VALID --> INVALID : confidence_lost
    DEGRADED --> VALID : resistance_recovered
    DEGRADED --> INVALID : dual_window_conflict
    INVALID --> SETTLING : acquisition_restored
```

| Aspect | Specification |
|---|---|
| Inputs | `I_Leak_uA`, `V_Excite_mV`, `AcqConfidence`, `Temperature_C`, `HvBusVoltage_V`, `ContactorState`, `YCapaModelVersion`, `SignedCalibration` |
| Outputs | `R_iso_DC`, `R_iso_AC`, `R_iso_Combined`, `RisoValid`, estimator confidence fault |
| Scheduling | 100 ms estimator cage *(assumption)*; WCET 2.5 ms *(assumption)*; settling <= 1 s after HV energisation *(assumption)* |
| Calibration | Y-capacitance model, quadrature filter cutoffs, temperature coefficients, rising-resistance dual-window counter *(all illustrative)* |
| Failure modes | Zero/near-zero leakage division, Y-capacitance overcompensation, inverter common-mode swamping, stale compensation model, ADC stuck-high |
| DTC / UDS | Local Dem estimator confidence fault; DID `0xF6A0` *(illustrative)* exposes all three resistance values plus validity |

### 6.3 `SWC-EN-IMD-GATE` — Regulatory Floor Comparison and Hard-Wired Inhibit Gate

**ASIL:** ASIL-B(D) *(illustrative; SG2 shock ASIL-B / FTTI ≤ 30 ms sourced [S-06])* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card plus hard-wired output stage · **Function:** compare qualified resistance estimates against voltage-scaled UN R100 / ISO 6469-3 floors with uncertainty margin and drive the dual-channel hard-wired HV inhibit.

#### Block architecture

```mermaid
flowchart LR
    RISO["Qualified Riso vector from EST"] --> FLOOR["U_max scaled floor evaluator 100 and 500 ohm per V"]
    CAL["Signed calibration and AC protection flag"] --> FLOOR
    FLOOR --> DUAL["Dual window confirmation and dual inverted latch"]
    SELF["ACQ and EST validity and WdgM status"] --> DUAL
    DUAL --> OUTA["Hard wired inhibit channel A to ECU PT HV JB"]
    DUAL --> OUTB["Hard wired inhibit channel B to ECU SY SAFE"]
    DUAL -->|"breach fault or mismatch"| SAFE["Fail safe inhibit asserted and trip latch set"]
    SUP["12 V critical supply and capacitor ride through"] --> OUTA
    SUP --> OUTB
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdGate_Evaluate 100 ms"] --> BOOT["Signed calibration valid and HSM ok"]
    BOOT -->|no| SAFE["Assert hard wired inhibit and set ImdCalibrationMismatch"]
    BOOT -->|yes| VALID["RisoValid true and self test ok"]
    VALID -->|no| SAFE
    VALID -->|yes| FLOOR["Riso DC above 100 ohm V and AC or combined above 500 ohm V including margin"]
    FLOOR -->|no| SAFE
    FLOOR -->|yes| WDG["WdgM alive and dual inverted enable words agree"]
    WDG -->|no| SAFE
    WDG -->|yes| CLEAR["Allow HV enable only after dual window confirmation"]
    SAFE --> LATCH["Latch trip until authenticated deenergised reset"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EST as "SWC EN IMD EST"
    participant GATE as "SWC EN IMD GATE"
    participant JB as "ECU PT HV JB contactors"
    participant SAFE as "ECU SY SAFE"
    participant WARN as "SWC EN IMD WARN"
    EST->>GATE: "Riso DC AC Combined and RisoValid"
    alt Floor breach or RisoValid false
        GATE->>JB: "Hard wired inhibit asserted within shock FTTI"
        GATE->>SAFE: "Hard wired safe state demand"
        GATE->>WARN: "Trip latch and driver warning request"
    else Above floor and dual window confirmed
        GATE->>JB: "Inhibit released only if HVIL closed and BMS permits"
        GATE-->>EST: "HvEnableAllowed true"
    end
```

#### State / timing view (inhibit cage)

```mermaid
stateDiagram-v2
    [*] --> INHIBIT_DEFAULT
    INHIBIT_DEFAULT --> MONITORING : calibration_ok_and_self_test_ok
    MONITORING --> WARN_DEGRADED : resistance_near_floor
    WARN_DEGRADED --> MONITORING : resistance_recovered
    WARN_DEGRADED --> TRIP_LATCHED : floor_breach_confirmed
    MONITORING --> TRIP_LATCHED : floor_breach_or_invalid_estimate
    MONITORING --> TRIP_LATCHED : supply_loss_or_enable_mismatch
    TRIP_LATCHED --> SERVICE_RESET : hv_deenergised_and_authenticated
    SERVICE_RESET --> INHIBIT_DEFAULT : self_test_passed
```

| Aspect | Specification |
|---|---|
| Inputs | `R_iso_DC`, `R_iso_AC`, `R_iso_Combined`, `RisoValid`, `U_max`, `AcProtectionFlag`, `UncertaintyMargin`, `WdgM_Status`, `SupplyVoltage_V` |
| Outputs | Dual-channel hard-wired `ImdHvInhibit_A/B`, `ImdTripLatch`, `HvEnableAllowed`, `ImdInhibitPathFault`, `ImdCalibrationMismatch` |
| Scheduling | 100 ms decision cage *(assumption)*; hard-wired comparator reaction <= 30 ms *(sourced SG2 shock FTTI applied as allocation assumption)*; WCET 1.0 ms *(assumption)* |
| Calibration | Uncertainty margin *(illustrative 15 percent)*, dual-window count *(assumption 2)*, `U_max` and AC-protection flag from signed type-approval dataset |
| Failure modes | Spurious trip on transient Y-capacitance charging, stuck-at inhibit driver, common-cause 12 V loss, calibration/voltage-class mismatch, unauthenticated latch clear |
| DTC / UDS | Local Dem `ImdIsoBelowDcLimit`, `ImdIsoBelowAcLimit`, `ImdInhibitPathFault`, `ImdCalibrationMismatch`; RID `0x0631` *(illustrative)* inhibit loopback at HV de-energised standstill |

### 6.4 `SWC-EN-IMD-WARN` — Driver Tell-Tale and Service Warning Publisher

**ASIL:** ASIL-B interface / QM legislated *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** present ISO 6469-3 / UN R100 driver warning on isolation breach or IMD fault through E2E-protected CAN FD to `ECU-IF-IC` / `HPC-COCKPIT` and a local lamp-check path *(assumption)*.

#### Block architecture

```mermaid
flowchart LR
    TRIP["ImdTripLatch and floor degradation"] --> DEB["Warning debounce and hysteresis"]
    SELF["ImdSelfTestFault and supply status"] --> DEB
    DEB --> LAMP["Tell tale request and lamp check"]
    DEB --> TEXT["Warning text ID and severity"]
    LAMP --> HMI["ECU IF IC and HPC COCKPIT display only"]
    TEXT --> HMI
    DEB --> FALLBACK["Local independent lamp drive"]
    SUP["Supply and WdgM supervision"] --> FALLBACK
    DEB -->|"warning path dead"| DIA["WarnPathFault Dem event"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdWarn_Run 100 ms"] --> COND["Trip latched or degradation or self test fault"]
    COND -->|no| OFF["No warning request and lamp check only"]
    COND -->|yes| DEB["Debounce elapsed and tell tale lamp check ok"]
    DEB -->|no| SAFE["Force local lamp drive and log WarnPathFault"]
    DEB -->|yes| PUB["Publish E2E protected warning to HMI"]
    PUB --> VERIFY["HMI acknowledgement received"]
    VERIFY -->|no| SAFE
    VERIFY -->|yes| DONE["Warning active with Dem freeze frame"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant GATE as "SWC EN IMD GATE"
    participant WARN as "SWC EN IMD WARN"
    participant HMI as "ECU IF IC and HPC COCKPIT"
    participant DIA as "SWC EN IMD DIA"
    GATE->>WARN: "TripLatch and degradation severity"
    WARN->>HMI: "Tell tale request and warning text ID with E2E"
    HMI-->>WARN: "WarningAck and lamp check result"
    alt HMI path dead or lamp check fail
        WARN->>DIA: "WarnPathFault Dem event"
        WARN->>WARN: "Local independent lamp fallback asserted"
    else Warning presented
        WARN->>DIA: "Warning confirmation for service record"
    end
```

#### State / timing view (warning cage)

```mermaid
stateDiagram-v2
    [*] --> NO_WARNING
    NO_WARNING --> LAMP_CHECK : key_on
    LAMP_CHECK --> NO_WARNING : lamp_check_passed
    LAMP_CHECK --> LAMP_FAULT : lamp_check_failed
    NO_WARNING --> WARNING_ACTIVE : trip_or_degradation_confirmed
    WARNING_ACTIVE --> NO_WARNING : authenticated_reset_and_above_floor
    WARNING_ACTIVE --> LAMP_FAULT : hmi_ack_lost
    LAMP_FAULT --> WARNING_ACTIVE : local_fallback_active
```

| Aspect | Specification |
|---|---|
| Inputs | `ImdTripLatch`, `RisoValid`, `R_iso_DC/AC`, `LampCheckResult`, `HmiAck`, `SupplyVoltage_V` |
| Outputs | `ImdWarnReq`, warning text ID, local lamp fallback drive, `WarnPathFault` |
| Scheduling | 100 ms warning cage *(assumption)*; warning issue <= 500 ms after confirmed trip *(assumption)* |
| Calibration | Degradation warning threshold above regulatory floor *(illustrative)*, debounce count *(assumption)*, lamp-check cadence |
| Failure modes | HPC or cluster unavailable, tell-tale bulb/LED fault, stale E2E HMI acknowledgement, spurious warning on self-test window |
| DTC / UDS | Local Dem `WarnPathFault`; UN R100 paragraph 5.2.3 tell-tale visibility and lamp-check evidence *(standard requirement; IMD-specific lamp allocation assumption)* |

### 6.5 `SWC-EN-IMD-DIA` — UDS, Dem, Authentication and Signed Calibration Steward

**ASIL:** QM / SEC P0 with ASIL-B interface guards *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** manage UDS services, Dem/NvM trip and measurement evidence, SecOC/E2E diagnostics, `0x29`/`0x27` access control and signed calibration/RXSWIN updates.

#### Block architecture

```mermaid
flowchart LR
    CGW["ECU NW CGW DoCAN and DoIP"] --> DCM["Dcm UDS service dispatcher"]
    DCM --> AUTH["0x29 Authentication preferred and 0x27 SecurityAccess legacy"]
    AUTH -->|denied| SEC["ImdAuthDenied security event"]
    AUTH -->|granted| DID["DID 0xF6A0 to 0xF6A2 read and write"]
    AUTH -->|granted| RID["RID 0x0630 and 0x0631 routines"]
    AUTH -->|granted| UPD["Signed calibration and RXSWIN activation"]
    DID --> DEM["Dem and NvM freeze frames"]
    RID --> DEM
    HSM["HSM signature and anti rollback"] --> UPD
    UPD -->|signature fail| ROLL["Rollback to last known good calibration"]
    DEM --> PUB["0x19 readout and Annex 5A measurement evidence"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdDia_Run on UDS request"] --> SVC["Service allowed in current session"]
    SVC -->|no| DENY["NRC 0x22 or 0x31 and log event"]
    SVC -->|yes| AUTH["0x29 Authentication or legacy 0x27 passed"]
    AUTH -->|no| DENY
    AUTH -->|yes| INTERLOCK["HV deenergised and standstill for write or routine"]
    INTERLOCK -->|no| DENY
    INTERLOCK -->|yes| SIG["Signature version and RXSWIN anti rollback valid"]
    SIG -->|no| ROLL["Reject update and keep last known good slot"]
    SIG -->|yes| APPLY["Activate signed calibration and preserve trip history"]
    DENY --> SEC["Log ImdAuthDenied and notify IDS mirror"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised tester or OTA backend"
    participant CGW as "ECU NW CGW"
    participant DIA as "SWC EN IMD DIA"
    participant HSM as "HSM secure boot"
    participant GATE as "SWC EN IMD GATE"
    TST->>CGW: "UDS 0x29 Authentication request"
    CGW->>DIA: "Authenticated diagnostic session"
    TST->>DIA: "0x2E calibration write with RXSWIN"
    alt Authentication failed or HV energised
        DIA-->>TST: "Negative response and ImdAuthDenied log"
        DIA->>GATE: "Maintain inhibit and calibration unchanged"
    else Authenticated and HV deenergised
        DIA->>HSM: "Verify signature and anti rollback counter"
        HSM-->>DIA: "Signature valid"
        DIA->>GATE: "Stage new U_max and floor dataset for next self test"
        DIA-->>TST: "Positive response with calibration digest"
    end
```

#### State / timing view (diagnostic session)

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_SESSION : diagnostic_session_0x10
    EXTENDED_SESSION --> AUTH_PENDING : protected_service_requested
    AUTH_PENDING --> DEFAULT_SESSION : auth_failed
    AUTH_PENDING --> AUTH_OK : 0x29_or_0x27_passed
    AUTH_OK --> DEFAULT_SESSION : interlock_not_met
    AUTH_OK --> UPDATE_STAGED : signature_and_rollback_ok
    UPDATE_STAGED --> DEFAULT_SESSION : self_test_and_activation_done
    UPDATE_STAGED --> DEFAULT_SESSION : rollback_to_known_good
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-CGW`, `ImdTripLatch`, measured `R_iso`, `HvBusVoltage_V`, HSM signature status, SecOC/E2E status |
| Outputs | DID `0xF6A0`..`0xF6A2`, RID `0x0630`/`0x0631`, Dem events, UN R100 Annex 5A evidence record, IDS security event |
| Scheduling | Event-driven; `P2Server = 50 ms`, `P2*Server = 5000 ms` *(ISO 14229-2 standard values)* |
| Calibration | DID/RID allocation and role bitmap *(illustrative)*; `0x29` preferred with `0x27` legacy fallback per ISO 14229-1:2026 |
| Failure modes | Replay attack on trip clear, unsigned calibration, DoIP flooding, clear DTC while fault still present, NvM corruption |
| DTC / UDS | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E`; `0x27` SecurityAccess and `0x29` Authentication are distinct services |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `ImdIsoBelowDcLimit` (local Dem, illustrative name) | Valid `R_iso_DC` below `U_max * 100 Ω/V` plus calibrated uncertainty margin *(normative ratio sourced; event name illustrative)* | `SWC-EN-IMD-GATE` | Hard-wired inhibit to `ECU-PT-HV-JB` / `ECU-SY-SAFE`; contactors open, active discharge, driver warning | UN R100 §5.1.3.1 / ISO 6469-3 6.3.2.1 evidence; `0x19` freeze frame; DID `0xF6A0` |
| `ImdIsoBelowAcLimit` (local Dem, illustrative name) | Valid `R_iso_AC` or `R_iso_Combined` below `U_max * 500 Ω/V` plus margin where no additional AC protection is documented | `SWC-EN-IMD-GATE` | Hard-wired inhibit; charge/V2L/V2G session terminated via `ECU-EN-CCM` / `ECU-EN-OBC` | UN R100 §5.1.3.2 / ISO 6469-3 6.3.2.1; `0x19`; DID `0xF6A0` |
| `ImdSelfTestFault` (local Dem) | Reference resistor, injection source, ADC range or demodulation convergence failure | `SWC-EN-IMD-ACQ` | `RisoValid = false` and inhibit asserted while HV is active; no fabricated healthy resistance | RID `0x0630` *(illustrative)* at HV de-energised standstill with `0x29`/`0x27` |
| `ImdSenseBondLost` (local Dem) | Open/short HV sense lead or lost electrical-chassis bond | `SWC-EN-IMD-ACQ` | Fail-silent on measurement and fail-safe inhibit | `0x19`; physical harness inspection required before clear |
| `ImdInhibitPathFault` (local Dem) | Dual-channel inhibit drivers disagree, dual-inverted enable mismatch, supply loss or loopback failure | `SWC-EN-IMD-GATE` | Inhibit asserted by remaining channel and `ECU-SY-SAFE` independent path | RID `0x0631` *(illustrative)* with `0x29`/`0x27`; `0x19` |
| `ImdCalibrationMismatch` (local Dem) | Signed `U_max` / AC-protection flag conflicts with `ECU-PT-BMS` pack class or `ECU-EN-CCM` coupling declaration | `SWC-EN-IMD-DIA` / `GATE` | Inhibit HV energisation; log security/type-approval event | `0x2E` signed calibration update only after `0x29`/`0x27` and UN R156 01 series RXSWIN |
| `ImdAuthDenied` (local Dem / security event) | Failed `0x29` Authentication or `0x27` SecurityAccess, replayed status PDU, unauthenticated trip-clear attempt | `SWC-EN-IMD-DIA` | Deny service; hold latched trip; mirror to IDS via `ECU-SY-SEC` | ISO 14229-1:2026 separates `0x27` (seed-key, legacy) from `0x29` (PKI/certificate, preferred) |
| `WarnPathFault` (local Dem) | Tell-tale lamp check failed or HMI acknowledgement lost/truncated | `SWC-EN-IMD-WARN` | Local independent lamp fallback *(assumption)*; inhibit remains asserted if trip is active | UN R100 paragraph 5.2.3 tell-tale evidence; `0x19` |

---

## Reality Cross-Check

1. **UN R100 Rev.3 / ISO 6469-3:2021 / ISO 23273 normative anchor and why `ECU-EN-IMD` is a distinct canonical ID.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 13 and §3 row 7 anchor the on-board isolation resistance monitoring system between HV buses and electrical chassis to [UN R100 consolidation EUR-Lex 2024/1955](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) and [ISO 6469-3:2021](https://www.iso.org/standard/81746.html). The **100 Ω/V DC**, **500 Ω/V AC**, **500 Ω/V combined AC/DC unless additional AC protection**, and **< 30 V AC / < 60 V DC or ≤ 0.2 J with ≤ 2 mA AC / ≤ 10 mA DC** de-energisation figures are sourced from those documents and [FMVSS 305 S5.3(a)](https://www.ecfr.gov/current/title-49/section-571.305) as recorded in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.3 and [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) §2.2. [batterydesign ISO 6469-3 overview](https://www.batterydesign.net/legislation-rules-and-regulations/iso-6469-3/) (retrieved via `ctx_index` fallback, accessed 2026-12-26) independently confirms the 100/500 Ω/V limits and the requirement for an isolation monitoring system that warns the driver. ISO 23273 (fuel-cell road vehicles — protection against electric shock) is cited as the fuel-cell complementary standard consistent with UN R100's fuel-cell on-board IMD obligation; no numeric clause-level claim is made from it here. D1 calibration row 6 explicitly leaves "IMD calibration" open, and `G-09` / `G-D6-09` forbid absorbing the IMD into HVIL window comparators, contactor weld detection or BMS cell-AFE trips.
2. **Sourced shock FTTI and ASIL boundary.** The **ASIL-B / FTTI ≤ 30 ms** figure for the BMS electric-shock safety goal SG2 is sourced from [S-06 Infineon BMS FuSa note](https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf) (accessed 2026-12-26) and recorded in [D1 web evidence](../web-evidence/01-powertrain-propulsion.md) §2.1 and calibration row 6. Applying that budget to `ECU-EN-IMD` hard-wired inhibit is an **allocation assumption** *(illustrative pending OEM HARA)*, not a type-approved value. [ISO 26262-3:2018](https://www.iso.org/publication/PUB200262.html) excludes direct electric-shock, fire and smoke hazards unless caused by malfunctioning E/E behaviour, hence the paired ISO 6469-3 / UN R100 / ISO 23273 evidence chain; ISO 26262-9:2018 Clause 5.4.9 / Table 1 constrains the `ASIL B(D)` decomposition and DFA independence claims between IMD, `ECU-PT-HV-JB` and `ECU-SY-SAFE`.
3. **Measurement-method reality and injection-energy caveat.** [batterydesign insulation and isolation overview](https://www.batterydesign.net/electrical/insulation-and-isolation/) (retrieved via `ctx_index` fallback, accessed 2026-12-26) describes the IMD as a circuit permanently connected between the HV bus and chassis ground that continuously estimates insulation resistance against chafe, component drift and moisture ingress; it also notes pack-level resistance targets (for example > 500 Ω/V and > 1,500 kΩ pack design target) that are **design margins, not regulatory minima**. Concrete injection topology (frequency band, amplitude, synchronous demodulation, Y-capacitance compensation and switched reference-resistor self-test) is an engineering *(illustrative)* implementation consistent with that description and must be qualified against UN R100 Annex 5A vehicle-based measurement under worst-case harness capacitance and inverter common-mode noise. Injection amplitude must stay below touch-current and perception limits; the ISO 6469-3 ≤ 2 mA AC / ≤ 10 mA DC de-energised limit is used only as an upper design reference, not as an authorisation to inject that current continuously.
4. **ISO 14229-1:2026 diagnostic security split and no-SOME-IP rule.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange / challenge-response) as distinct services. `REQ-EN-IMD-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy workshop tools, while `0x22` resistance readout and `0x19` Dem evidence remain authenticated or session-gated as required by the OEM service database. [AUTOSAR FO R26-11 E2E Protocol](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) fixes Profile 4 / Profile 11 selection by PDU payload; [AUTOSAR CP SWS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) supplies MAC/freshness. `REQ-EN-IMD-IF-003` prohibits SOME/IP in the measurement, inhibit and warning loops per `G-11` / `G-15`.
5. **Safety, security and OTA baseline.** ASIL-B(D) allocation, ≤ 100 ms measurement cage, ≤ 1 s settling, 15 percent uncertainty margin, dual-window confirmation, DID `0xF6A0`..`0xF6A2`, RID `0x0630`/`0x0631`, local symbolic Dem names and 400 V / 800 V class arithmetic are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, HV-architecture calibration and UN R100 Annex 5A measurement verification. ISO 21448:2022 SOTIF is not the primary hazard basis for electric-shock compliance but informs false-negative detection of insulation degradation *(assumption)*. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS, signed calibration and RXSWIN treatment.
6. **Catalogue deviations and calibration ledger.** `ECU-EN-IMD` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is instantiated as an `EDGE-LOCAL` HV-adjacent IMD card, not an invented central compute function. Open calibration ledger: exact `U_max` per variant, additional-AC-protection flag per HV topology, uncertainty margin and trip hysteresis, injection frequency/amplitude and Y-capacitance model, settling and measurement cages, self-test cadence, tell-tale lamp allocation per UN R100 paragraph 5.2.3, capacitor ride-through duration for `VLP-016`, 12 V / chassis-bond DFA evidence with `ECU-PT-HV-JB` and `ECU-SY-SAFE`, and DID/RID/DTC numeric allocation *(all illustrative or assumption)* require OEM and type-approval sign-off before production release.
7. **Live web verification limitation.** Multiple `websearch` calls for UN R100 on-board isolation monitoring and ISO 23273 returned HTTP 429 during this session, and direct `ctx_index` fetches of iso.org / unece.org primary PDFs returned HTTP 403 or client-rendered pages. The `ctx_index` fallback successfully retrieved [ISO 6469-3 overview](https://www.batterydesign.net/legislation-rules-and-regulations/iso-6469-3/) and [insulation and isolation overview](https://www.batterydesign.net/electrical/insulation-and-isolation/) (both accessed 2026-12-26); all regulatory figures above are additionally carried from the repository's 2026-12-26 web-verified primary-source corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md), [06-energy-charging-thermal.md](../web-evidence/06-energy-charging-thermal.md), [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md), [101-hv-battery-thermal-safety/specification.md](../specs/101-hv-battery-thermal-safety/specification.md)). Direct clause-level re-verification of UN R100 Annex 5A test procedure and ISO 23273 clause numbers remains an open calibration gap.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 100 Rev.3 / consolidation (electric powertrain safety, §5.1.3, Annex 5A, on-board isolation monitoring) — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26); EUR-Lex consolidated text — https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
2. EUR-Lex, UN Regulation No. 100 05 series [2026/1695] (§5.1.3.1/§5.1.3.2 isolation resistance, §5.2.3 tell-tale, §6.15) — https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng (accessed 2026-12-26)
3. ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety (clauses 6.3.2.1, 6.3.2.2, 6.3.4, 10.3/10.4) — https://www.iso.org/standard/81746.html (accessed 2026-12-26); clause catalogue — https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 (accessed 2026-12-26)
4. ISO 23273 — Fuel cell road vehicles — Safety specifications — Protection against electric shock — https://www.iso.org/standard/67515.html (accessed 2026-12-26; ISO catalogue page returned HTTP 403 in this session, title and scope carried from the 2026-12-26 repository corpus)
5. US eCFR, 49 CFR §571.305 — FMVSS 305 Electric-powered vehicles: electrolyte spillage and electrical shock protection (S5.3(a), S7.6) — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
6. Battery Design, ISO 6469-3 overview (isolation resistance 100 Ω/V DC, 500 Ω/V AC and isolation monitoring system driver warning; secondary source retrieved via `ctx_index` fallback) — https://www.batterydesign.net/legislation-rules-and-regulations/iso-6469-3/ (accessed 2026-12-26)
7. Battery Design, Insulation and Isolation (IMD permanently connected between HV bus and chassis, continuous insulation estimation; secondary source retrieved via `ctx_index` fallback) — https://www.batterydesign.net/electrical/insulation-and-isolation/ (accessed 2026-12-26)
8. Infineon, FuSa in a Nutshell: BMS application with AURIX TC4xx (SG2 electric shock ASIL-B, FTTI ≤ 30 ms) — https://www.infineon.com/assets/row/public/documents/10/42/infineon-fusa-in-a-nutshell-bms-application-with-aurix-tc4xx-applicationnotes-en.pdf (accessed 2026-12-26)
9. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase (scope exclusion of direct shock/fire hazards) — https://www.iso.org/publication/PUB200262.html (accessed 2026-12-26)
10. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 and Clause 7 DFA — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
11. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
12. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
13. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
14. ISO 14229-2 — Unified diagnostic services — Part 2: Session layer services (`P2Server` / `P2*Server`) — https://www.iso.org/standard/88666.html (accessed 2026-12-26)
15. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
16. UN Regulation No. 156 01 series — Software Updates and Software Update Management System — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
17. UN Regulation No. 10, 07 series (EUR-Lex 2026/2583) — EMC — https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
18. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
19. AUTOSAR FO R26-11 — E2E Protocol Specification (Profile 4 / Profile 11) — https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
20. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)

