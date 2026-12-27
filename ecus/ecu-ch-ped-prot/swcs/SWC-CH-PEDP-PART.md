# SWC-CH-PEDP-PART

**Parent ECU:** `ECU-CH-PED-PROT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

### 5.4 `SWC-CH-PEDP-PART` — ZCU Partition Guard, E2E and Diagnostics

Implements MPU/WCET/DMA FFI supervision for the `ZCU-FL` ASIL-D sensing partition against QM zonal and AVAS software [R1][R2]; protects `CH_PEDP_ImpactConf` and status PDUs with E2E Profile 5 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) and SecOC MAC/freshness over big-endian `DataToAuthenticator` [R3]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026 [R11]. `0x31` hood-loop self-test is interlocked to speed zero and safing verified, and pyro lockout clears only after an authenticated service reset [R2].

Failure modes: E2E CRC/counter or SecOC freshness failure → drop confidence PDU, `U0121` *(canonical)*, security event `0x19 0x30` *(illustrative)*, inhibit hood confidence without suppressing ACU airbag deployment; FFI violation → mute AVAS, inhibit confidence and latch `B0004` *(illustrative)*.

---

## 6. Timing View (End-to-End Pedestrian Impact)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| Bumper/hinge sensor decode and plausibility | 2 ms | `SENSE` | CRC/parity + range check [R7] |
| Multi-sensor pedestrian discrimination and confidence | 8 ms *(illustrative)* | `SENSE` | Non-pedestrian rejection + SOTIF log [R5] |
| E2E P05 + SecOC transport `ZCU-FL` to ACU | 1 ms | `PART` | Counter/freshness verdict |
| ACU dual-µC AND gate + safing FET drive | 2–3 ms [R9] | `PYRO` | Dual-inverted XOR, safing sensor, capacitor [R6] |
| Fire-energy capacitor autarky | 100–200 ms [R6] | ACU hardware | Charge diagnostic `B0002` |
| EDR deployment-time capture | 0–250 ms, `+/-2 ms`, 1 ms resolution [R9][R10] | ACU / `ECU-SY-EDR` | Sealed record after authenticated reset |

Unintended-deployment FTTI 10 ms *(illustrative)* is bounded by the dual-µC AND gate and probabilistic model-checking evidence `10^-8 /h` [R6]; AVAS runs on a decoupled 10 ms QM–ASIL A cycle with hardware mute.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **G4/G7 closure — pyro firing inside dual-µC ACU.** Production airbag control units are self-contained dual-microcontroller safety islands with AND-gated firing decisions, external safing FETs, independent deployment voltage regulators and 100–200 ms autarkic capacitors at nominal 18 V [R6]. Pedestrian protection active-hood actuators are pyrotechnic or spring-driven and must be safed like squib loops; public crash-sensing literature treats pedestrian impact detection as a satellite-sensor input to the ACU [R3][R7]. `SWC-CH-PEDP-PYRO` therefore executes inside the ACU; `ZCU-FL` publishes confidence/status only and never energises a pyro FET directly.
2. **ZCU ASIL-D partition needs evidence.** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration verification [R1][R2]. `SWC-CH-PEDP-PART` and `REQ-PEDP-SAF-002` make MPU/WCET/DMA/linker evidence an explicit gate for the `ZCU-FL` sensing partition and its coexistence with QM AVAS.
3. **AVAS regulatory scope.** UN R10 covers EMC for acoustic and electronic components and local sound-pressure/frequency regulations govern AVAS profiles [R4]; numeric AVAS emission levels are market-specific and deliberately not asserted here.
4. **EDR and diagnostic lockout.** 49 CFR 563.5 and UNECE GRSG define deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; D2 `REQ-CH-DIA-004` requires tamper-evident pre-crash snapshots to `ECU-SY-EDR` and pyro diagnostic disable until an authenticated service reset, implemented in `REQ-PEDP-DIA-003`.
5. **UN R100 post-crash coupling.** Confirmed pedestrian/crash events may require HV isolation and braking availability coordination with `ECU-EN-PWR`, `ECU-CH-EBCM` and `ECU-CH-EPB` [R8]; this dossier keeps AVAS mute and pyro lockout independent of HV state.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA and dual-µC probabilistic model; pedestrian impact discriminator vs curb/pothole/animal SOTIF triggering catalogue; bumper/hood sensor topology, PSI5 Data IDs and CRC/parity handling; hood-lift energy and capacitor sizing over -40 to +85 °C; squib resistance windows; market AVAS sound profiles and thresholds; UDS DID/routine interlocks; `ZCU-FL` MPU/WCET/DMA FFI evidence.

---

## References

- [R1] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R2] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.5, §4 (G4, G7, G14) and §5 (items 9, 10), accessed 2026-12-26.
- [R4] [UNECE — UN R10 EMC and vehicle regulations portal](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26. EMC basis for AVAS and pedestrian sensor electronics; local market sound regulations apply for acoustic levels.
- [R5] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26. Functional insufficiencies and triggering conditions for pedestrian impact discrimination without E/E fault.
- [R6] [Airbag Control Unit dual-microcontroller and capacitor reserve](https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf), [Denso Ten — Development of the electronic safing system for airbag ECUs](https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf), [University of Konstanz — Probabilistic FMEA of an airbag system](https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf), and [ST L9690 ASIL-D airbag IC](https://www.st.com/en/automotive-analog-and-power/l9690.html), accessed 2026-12-26. Dual-µC AND gating, 100–200 ms capacitor reserve, nominal 18 V deployment rail, external safing FETs, `10^-8 /h` ASIL D hazard rate.
- [R7] [PSI5 overview and data link layer](https://www.psi5.org/overview), [Bosch SMA886 satellite accelerometer](https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886), and [Infineon AURIX TC4x PSI5 peripheral training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf), accessed 2026-12-26. Two-wire 125/189 kbps, 8–24 data bits, parity or 3-bit CRC, 1 µs timestamp.
- [R8] [UNECE — UN Regulation No. 100 Rev.3 (electric powertrain safety)](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26.
- [R9] [NASA — Advanced Air Bag Technology Assessment](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf), accessed 2026-12-26. Sensing 10–15 ms, inflator 2–3 ms, bag fill ~30 ms.
- [R10] [US eCFR 49 CFR 563.5 EDR definitions](https://www.ecfr.gov/current/title-49/section-563.5) and [UNECE GRSG EDR performance elements](https://unece.org/fileadmin/DAM/trans/doc/2020/wp29grsg/GRSG-118-13e.pdf), accessed 2026-12-26. Deployment time 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
