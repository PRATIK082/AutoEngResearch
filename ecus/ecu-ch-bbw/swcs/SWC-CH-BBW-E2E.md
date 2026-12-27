# SWC-CH-BBW-E2E

**Parent ECU:** `ECU-CH-BBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

### 5.4 `SWC-CH-BBW-E2E` — Communication Protection Guard

Fourth SWC from the canonical allocation, ensuring no unauthenticated or corrupted safety command reaches `PEDREQ`, `FORCE` or `SWITCH`. Implements `E2E_P05Check`/`E2E_P05Protect` (CRC-16 0x1021, 8-bit counter, 16-bit Data ID, 3-byte header) for pedal and backup PDUs and `E2E_P04Check` (CRC-32P4 0xF4ACFB13, 16-bit counter, 32-bit Data ID, 12-byte header) for ADS/VDC PDUs [R5]; SecOC verifies MAC and freshness over `DataToAuthenticator` = 16-bit `SecOCDataId` | Authentic I-PDU | Freshness Value in big-endian order [R6].

```mermaid
flowchart TD
  RX["Incoming CAN FD safety PDU"] --> P05{"Profile 5 PDU"}
  P05 -- "Yes" --> C5["E2E_P05Check CRC16 counter DataID"]
  P05 -- "No" --> C4["E2E_P04Check CRC32P4 counter DataID"]
  C5 --> SC{"SecOC MAC and freshness valid"}
  C4 --> SC
  SC -- "No" --> REJ["Drop PDU set E2E status Dem U0121 and security event"]
  SC -- "Yes" --> RTE["RTE protected port to consumer SWC"]
  TX["Outgoing CH_BBW_ClampAct and status"] --> PR["E2E Protect and SecOC sign"]
  PR --> BUS["CAN FD safety bus"]
```

**Failure modes and DTC / UDS:** CRC/counter error or message repetition → `E2E_P05STATUS_ERROR` / `REPEATED` / `WRONGSEQUENCE` [R5], ignore PDU, `U0121`; MAC or freshness failure → drop + security event log (`REQ-BBW-SEC-003`), UDS `0x19 0x30` security DTC record *(illustrative)*.

---

## 6. Timing View (End-to-End Brake Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Pedal acquisition + E2E P05 check | 2 ms | `PEDREQ`, `E2E` | `E2E_P05Check` + `WdgM` alive |
| Plausibility + arbitration | 2 ms | `PEDREQ` | Dual-channel divergence debounce |
| Clamp reference + closed loop | 3 ms | `FORCE` | Dual-inverted enable, deviation monitor |
| Power-stage response + pressure build | 120–200 ms *(assumption / sourced range [R1]/web evidence)* | Actuator hardware | Achieved-force feedback, `C1A00` |
| Supervision + handover decision | 10 ms cycle *(illustrative)* | `SWITCH` | Independent `BBW-RED` heartbeat |

Total electronic FTTI budget 20 ms *(illustrative)*; actuator mechanical response is outside the electronic FTTI and bounded by the UN R13-H response <= 0.6 s worst axle [R1]. ISO 26262-4:2018 6.4.2 NOTE 3 explicitly cites a brake-by-wire application whose safety mechanism depends on the power supply for specifying the emergency operation tolerance time interval [R4].

---

## Reality Cross-Check

1. **Production-readiness of BBW.** Brake-by-wire is production-real but **not** a single uniform architecture. Series-production M1 vehicles use dual independent electro-hydraulic actuators (electromechanical booster plus stability-control hydraulic unit), integrated power-brake modules with a redundant brake unit, or hydraulic-fallback BBW that preserves driver braking on total electrical loss; dry electromechanical braking (EMB) with centre control units and wheel-corner actuators remains a lower-volume / emerging implementation. The 153-ID catalogue's `ECU-CH-BBW` + `ECU-CH-BBW-RED` pair is therefore a **functional superset**, not a literal production bill of materials [R1][R2]. Type approval of electrical-transmission braking is now matured: UN R13-H 02 series (in force 12 June 2025; consolidated EU 2026/502) defines electrical storage device performance and the 8+1 actuation reserve test, electrical supply capacity over 20 actuations, red/acoustic warning ladder and emergency function [R1][R2].
2. **Catalogue gap G2 / G3 (redundancy under-specified).** A second ASIL-D ECU with an independent battery feed is insufficient by itself; type approval requires monitored electrical energy reserves, tested 8+1 applications, warning ladder and low-energy emergency deceleration [R2]. `SWC-CH-BBW-SWITCH` closes the functional gap, but reserve sizing, warning thresholds and `BBW-RED` switchover time remain *(assumption)* pending OEM type-approval calibration.
3. **ASIL decomposition is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only with DFA-proven independence; homogeneous redundancy does not justify ASIL reduction, safety goals are never decomposed, and integration activities stay at original ASIL D [R4]. Until DFA closes, both `ECU-CH-BBW` and `ECU-CH-BBW-RED` inherit full ASIL D.
4. **FTTI blanket value not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be derived per hazard from OEM HARA and HIL measurement; the mechanical pressure-build budget (120–200 ms) dominates real stopping distance and is bounded by the 0.6 s regulatory response [R1].
5. **ADS coupling.** UN R157 requires immediate transition demand and may start MRM immediately on severe vehicle failure, caps MRM deceleration aim at <= 4.0 m/s², requires hazard lights within 5 s at standstill and permits reactivation only after a new engine start/run cycle [R3]. These are mapped into `REQ-BBW-FUN-004` and `SWC-CH-BBW-SWITCH`.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS reserve capacity and energy estimator thresholds; per-E2E PDU Data ID assignments and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; pedal divergence/debounce thresholds; clamp tolerance and asymmetry hysteresis; thermal derate curve; 12 V rail sizing; SOTIF triggering-condition catalogue for low-friction and false-positive AEB [R7].

---
`ECU-CH-BBW` redundancy and fallback architecture is anchored in `G2-007`, `G2-014`, `G4-010` and `W7-004` on brake-by-wire fault tolerance, actuator coordination and ASIL-D evidence.

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments, EU 2026/502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26. Clause 5.2.4.5 (8+1 actuations after a single transmission failure), Annex 4 Part B (electrical storage device test: 8.0 s full actuations, >= 5.0 s intervals, <= 8.0 m/s² demand, ninth secondary braking), electrical supply 20 actuations, warning ladder and emergency function.
- [R2] [UNECE — UN R13-H Revision 4 Amendment 6 (E/ECE/324/Rev.2/Add.12H/Rev.4/Amend.6)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26. Electrical transmission braking storage and 25 % transverse pressure/demand asymmetry threshold; secondary braking >= 2.44 m/s² (see also [EUR-Lex 2023/401](https://eur-lex.europa.eu/eli/reg/2023/401/oj/eng), accessed 2026-12-26).
- [R3] [UNECE — UN Regulation No. 157 Revision 1, 01 series of amendments (ALKS)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26. Clauses 2.7, 5.3, 5.4, 5.5: MRM definition, emergency manoeuvre > 5.0 m/s², MRM aim <= 4.0 m/s², immediate MRM on severe failure, 4.0 m/s² lane-change deceleration cap, standstill/hazard lights and reactivation constraints.
- [R4] [ISO/IEC — ISO 26262-9:2018 preview (ASIL-oriented and ASIL-decomposition safety analyses)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26. Clauses 5.2, 5.4.3, 5.4.9 Table 1, 5.4.12, 7: permitted ASIL D decompositions, sufficient independence, DFA, integration at original ASIL; ISO 26262-4:2018 6.4.2 NOTE 3 brake-by-wire supply-dependent emergency operation tolerance time interval.
- [R5] [AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26. E2E Profile 5 (CRC-16, 8-bit counter, 16-bit Data ID, `MaxDeltaCounter`, status enum) and Profile 4 (CRC-32P4 0xF4ACFB13, 16-bit counter, 32-bit Data ID).
- [R6] [AUTOSAR FO R24-11 — Specification of Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) and [AUTOSAR CP R24-11 — SWS SecureOnboardCommunication](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26. 16-bit `SecOCDataId`, `DataToAuthenticator` concatenation and big-endian encoding, authenticator truncation and freshness value handling.
- [R7] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26. Functional insufficiencies without E/E malfunction, triggering conditions and residual-risk argument for ADS/AEB deceleration requests.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
