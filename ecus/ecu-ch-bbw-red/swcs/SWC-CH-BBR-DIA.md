# SWC-CH-BBR-DIA

**Parent ECU:** `ECU-CH-BBW-RED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

### 5.5 `SWC-CH-BBR-DIA` — Communication Protection and Diagnostics

Implements E2E P05 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for primary-health and backup-status PDUs and E2E P04 (CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header) for VDC secondary/MRM commands [R6]; SecOC verifies MAC and freshness over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP; `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026 [R16]. `0x31` EMS reserve self-test is interlocked to standstill and `0x29` authenticated service session; failed authentication logs a security event without blocking secondary braking.

Failure modes / DTC / UDS: E2E `ERROR`/`WRONGSEQUENCE`/`NONEWDATA` [R6] and SecOC MAC/freshness failure → drop PDU, `U0121` *(canonical)*, security event record `0x19 0x30` *(illustrative)*, escalate to safe state per `REQ-BBR-SEC-003`.

---

## 6. Timing View (End-to-End Backup Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Primary fault detection + E2E P05/SecOC verdict | 5 ms | `MON`, `DIA` | `E2E_P05Check` + freshness value |
| Debounce + dual-inverted handover authorisation | 5 ms | `MON`, `DEM` | DFA independence flags, inverted-flag XOR |
| Backup clamp reference + closed loop | 5 ms | `ACT` | Deviation/asymmetry monitor, `C1A01` |
| Pressure build / mechanical fallback engagement | 120–200 ms *(assumption [R12])* | Actuator hardware | Achieved-force feedback, `<= 0.6 s` worst axle [R2] |
| EMS reserve estimator + warning ladder | 20 ms cycle *(illustrative)* | `EMS` | 8+1 counter, red/acoustic 60 s timers [R3] |

Electronic backup takeover FTTI budget 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 explicitly permits a separate emergency-operation tolerance time interval for a brake-by-wire system whose safety mechanism depends on the power supply [R4].

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Gap G2/G3 closure.** The 01c catalogue defined `BBW-RED` only as an independent actuator path with direct battery feed. UN R13-H 02 ETBS (paragraph 5.2.24, Annex 4 Part B, Annex 8) additionally requires an Energy Management System, 8+1 actuation endurance, a yellow ageing warning, red warning when two independent circuits no longer assure service braking, acoustic signal `<= 60 s` after red, a low-energy emergency function reducing speed to `<= 20 km/h` within 60 s after the acoustic signal, roll-away prevention and parking-brake energy at standstill, plus Annex 8 FMEA/FTA safety-concept documentation [R1][R3]. `SWC-CH-BBR-EMS` and `REQ-BBR-PERF-003`/`REQ-BBR-DIA-003` close the functional gap; reserve sizing, thresholds and switchover time remain *(assumption)* pending type-approval calibration.
2. **Redundancy topology is a choice, not a single BOM.** Production alternatives include electromechanical booster + regenerative-capable ESC, integrated power brake + redundant brake unit, hydraulic-fallback BBW that preserves driver braking on total electrical loss, and dry EMB with a Main Center Control Unit plus a redundant Backup Center Control Unit and four wheel control units [R8][R9][R10][R11]. `VAR-CVAN-001` maps the hydraulic-fallback topology; `VAR-CEV-001` maps an independent electronic redundant unit.
3. **ASIL decomposition is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only for sufficiently independent redundant safety requirements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration verification stays at ASIL D [R4]. Until DFA (Clause 7) proves independent supply, clock, bus, sensor and actuator paths, both `ECU-CH-BBW` and `ECU-CH-BBW-RED` inherit full ASIL D with a `10 FIT`-class random-hardware benchmark *(ISO 26262-5:2018 reference target)* [R13][R14].
4. **Blanket FTTI not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be re-derived per hazard from OEM HARA and HIL measurement; hydraulic pressure build (120–200 ms *(assumption)*) dominates real stopping distance and is bounded by the `<= 0.6 s` regulatory response [R2][R12].
5. **ADS/MRM and security coupling.** UN R157 caps MRM deceleration aim at `<= 4.0 m/s²` unless severe failure, requires hazard lights at standstill and blocks reactivation without a new engine start/run cycle [R5]; UN R155 [2025/5] and UN R156 01 series constrain authenticated diagnostics and signed OTA calibration [R16].
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS storage capacity, ageing and cold derate; 8+1 counter non-volatile strategy; red/acoustic/emergency thresholds; independent bus Data IDs and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; hydraulic-fallback pedal-force map; SOTIF triggering-condition catalogue for low-friction and false-positive MRM [R15].

---

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments (EU 2026/502), ETBS chapter and Annex 8](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26. Eight full applications then ninth secondary, Energy Management System, red warning, acoustic `<= 60 s`, low-energy emergency function to `<= 20 km/h` within 60 s, FMEA/FTA safety concept.
- [R2] [EUR-Lex — UN Regulation No 13-H consolidated 2023/401](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401), accessed 2026-12-26. Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, response `<= 0.6 s`, ABS `epsilon >= 0.75`, ESC individual four-wheel braking.
- [R3] [UNECE — UN R13-H Amendment 6 (electrical transmission braking endurance)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), [GRVA-16-07e (two independent brake circuits and energy reserves)](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), and [public summary of UN R13-H 02 ETBS warning ladder and emergency function](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026), accessed 2026-12-26. Eight full actuations (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) plus ninth secondary braking, `25 %` transverse asymmetry threshold, yellow ageing / red / acoustic warning ladder and emergency function.
- [R4] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-4:2018 6.4.2 NOTE 3](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26.
- [R5] [UNECE — UN Regulation No. 157 Revision 1, 01 series (ALKS)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 4 and Profile 5 parameters, detection-only semantics and consumer timeout responsibility.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26. `SecOCDataId`, `DataToAuthenticator` big-endian concatenation and freshness value handling.
- [R8] [Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf) and [ATZ Electromechanical Brake Booster](https://doi.org/10.1007/s38311-018-0009-8), accessed 2026-12-26.
- [R9] [Continental — Brake Systems of the Future (hydraulic fallback and HAD redundant fallback)](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26.
- [R10] [SAE 2026-01-0801 — Technical Safety Concept Design and Verification in EMB Brake-by-Wire Systems](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801) and [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), accessed 2026-12-26.
- [R11] [Bosch — Integrated Power Brake and redundant brake unit](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake/), accessed 2026-12-26.
- [R12] [Chinese Journal of Mechanical Engineering — Adaptive Pressure Estimation and Control for Integrated Electro-Hydraulic Brake](https://link.springer.com/article/10.1186/s10033-024-01175-6), accessed 2026-12-26. `0–10 MPa` within 200 ms, `+/-0.1 MPa` static error *(academic actuator target)*.
- [R13] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R14] [Brake-by-Wire loss-of-braking analysis (ASIL D 10 FIT target)](https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems), accessed 2026-12-26.
- [R15] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R16] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
