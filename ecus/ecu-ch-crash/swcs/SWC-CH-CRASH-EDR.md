# SWC-CH-CRASH-EDR

**Parent ECU:** `ECU-CH-CRASH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

### 5.5 `SWC-CH-CRASH-EDR` — Deployment-Time and Pre-Crash Recording

`R_TimeCapture` records deployment command times within 0–250 ms at `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; `R_SnapshotStore` writes tamper-evident pre-crash speed, acceleration, belt status and satellite health to `ECU-SY-EDR` via authenticated CAN FD; `R_EdrLock` seals the record on crash and unlocks only after authenticated service reset. Deployment-time records support correlation of first-stage commands (2.5–17.5 ms in crash-test data [R9]) with discriminator calibration evidence.

Failure modes: non-volatile write failure → `B0006` *(illustrative)* and warning; tamper/freshness mismatch → lock EDR retrieval and log security event without affecting firing.

---

## 6. Timing View (End-to-End Crash to Deployment)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| PSI5 frame decode + 1 µs timestamp | 1 ms | `PSI5` | Parity/3-bit CRC + sink-current monitor [R7] |
| Internal accel filter + main-µC discrimination | 10–15 ms [R9] | `CLASS` | Multi-sensor correlation + calibration CRC |
| Safety-µC safing + AND gate + FET drive | 2–3 ms [R9] | `SAFING` | Dual-inverted XOR, safing sensor, capacitor [R6] |
| Fire-energy capacitor autarky | 100–200 ms [R6] | Hardware | Charge diagnostic `B0002` |
| Inflator / bag fill | ~30 ms [R9] | Pyrotechnic hardware | EDR deployment-time capture |
| Post-crash HV isolation and brake hold | 10 ms CAN FD cycle *(illustrative)* | `IF` | E2E P05 + SecOC, UN R100 interface [R4] |

Total sensing-to-inflator command budget 12–18 ms [R9]; the 10 ms *(illustrative)* unintended-deployment FTTI is bounded by dual-µC AND gating and probabilistic model-checking evidence `10^-8 /h` [R6].

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **G5/G7 closure — pyro firing inside dual-µC ACU.** Production ACUs are single self-contained safety islands with a main microcontroller plus a redundant safety microcontroller, internal accelerometers cross-checked against distributed PSI5 satellites and pressure sensors, AND-gated firing decisions, external safing FETs and 100–200 ms autarkic capacitors at nominal 18 V [R6][R7]. This dossier locates all squib, belt-tensioner and pedestrian-hood pyro drive inside that ACU boundary; `ECU-CH-CRASH` and `ECU-CH-SRS` are functional allocations of one physical ACU, and the 22-ID catalogue remains a functional superset [R3].
2. **G4 — ZCU pyro hosting rejected.** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration evidence for ASIL D partitioning [R1][R2]. Claiming a ZCU software partition for pyro firing would not satisfy that bar; `ECU-CH-PED-PROT` therefore routes its hood firing channel into the ACU [R3].
3. **ASIL D compliance is architecture-dependent.** Probabilistic model checking of a two-microcontroller ACU confirms ASIL D compliance for unintended deployment where a single-microcontroller variant does not, citing `10^-8 /h` tolerable hazard rate [R6]. Homogeneous duplication without independent clock, supply, sensor and safing path does not earn that result.
4. **PSI5 is a production reality anchor.** Two unshielded wires carry power and current-modulated Manchester data at 125 kbps (189 kbps optional), 8–24 data bits with parity or 3-bit CRC, ~50 mA quiescent and +20 mA logic-high sink, with 1 µs MCU timestamp support [R7]. Satellite accelerometer ranges `+/-120/240/480 g` are ASIL-D qualified production components [R7].
5. **UN R100 and EDR coupling (G12/G14).** Post-crash HV isolation must be coordinated between `ECU-CH-CRASH`, `ECU-EN-PWR` and D1 HV safety while brake/steering availability is preserved after HV loss [R4]; EDR deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10] is now explicitly mapped into `SWC-CH-CRASH-EDR`.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA and dual-µC probabilistic model; crash discriminator thresholds by variant/market; PSI5 satellite topology, Data IDs and CRC/parity handling; capacitor sizing over -40 to +85 °C; squib resistance windows; SOTIF non-crash triggering-condition catalogue (pothole, curb, rough road); EDR DID/tamper-proofing; UDS `0x31` safing interlock parameters.

---

## References

- [R1] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R2] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.5, §4 (G4, G7, G12, G14) and §5 (items 9, 12), accessed 2026-12-26.
- [R4] [UNECE — UN Regulation No. 100 Rev.3 (electric powertrain safety)](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) and [2025 amendment](https://unece.org/sites/default/files/2025-05/R100r2am5e.pdf), accessed 2026-12-26.
- [R5] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R6] [Airbag Control Unit dual-microcontroller and capacitor reserve](https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf), [Denso Ten — Development of the electronic safing system for airbag ECUs](https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf), [University of Konstanz — Probabilistic FMEA of an airbag system](https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf), and [ST L9690 ASIL-D airbag IC](https://www.st.com/en/automotive-analog-and-power/l9690.html), accessed 2026-12-26. Dual-µC AND gating, 100–200 ms capacitor reserve, nominal 18 V deployment rail, two isolated deployment voltage regulators, external safing FETs, `10^-8 /h` ASIL D hazard rate.
- [R7] [PSI5 overview and data link layer](https://www.psi5.org/overview), [Bosch SMA886 satellite accelerometer](https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886), [NXP NXLS96 PSI5 inertial sensor](https://www.nxp.com/assets/block-diagram/en/NXLS96.pdf), and [Infineon AURIX TC4x PSI5 peripheral training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf), accessed 2026-12-26. Two-wire 125/189 kbps, 8–24 data bits, parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs timestamp, `+/-120/240/480 g` sensor family.
- [R8] [EUR-Lex — UN Regulation No. 13-H 02 series (EU 2026/502)](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26. Braking availability in post-crash and ADS safety states.
- [R9] [NASA — Advanced Air Bag Technology Assessment](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf), accessed 2026-12-26. Sensing 10–15 ms, inflator 2–3 ms, bag fill ~30 ms, 13 cm minus 30 ms criterion, belt tensioner ~4 kN.
- [R10] [US eCFR 49 CFR 563.5 EDR definitions](https://www.ecfr.gov/current/title-49/section-563.5), [UNECE GRSG EDR performance elements](https://unece.org/fileadmin/DAM/trans/doc/2020/wp29grsg/GRSG-118-13e.pdf), and [PMC Evaluation of Advanced Air Bag Deployment Algorithm Performance using EDRs](https://pmc.ncbi.nlm.nih.gov/articles/PMC3256779), accessed 2026-12-26. Deployment time 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution; first-stage commands 2.5–17.5 ms.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
