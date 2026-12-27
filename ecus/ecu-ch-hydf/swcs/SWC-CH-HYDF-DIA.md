# SWC-CH-HYDF-DIA

**Parent ECU:** `ECU-CH-HYDF`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

### 5.5 `SWC-CH-HYDF-DIA` — Communication Protection and Diagnostics

**Architecture & responsibility.** Implements E2E P05 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for primary-health and EMS-status PDUs and E2E P04 (CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header) for VDC secondary/MRM commands [R7]; SecOC verifies MAC and freshness over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP. `0x27` SecurityAccess (seed/key) and `0x29` Authentication (APCE/ACR, mutual authentication and optional session key for `0x84`) are **distinct UDS services** in ISO 14229-1:2026 [R13]; `0x29` is preferred on the DoIP/OTA programming path while `0x27` HMAC-SHA256 per-device fallback retains workshop compatibility *(assumption)*.

```mermaid
flowchart TD
  A["CAN FD safety bus and DoIP diagnostic frames"] --> B{"E2E P05 or P04 CRC and counter valid"}
  B -- "No" --> C["Drop PDU and report U0121"]
  B -- "Yes" --> D{"SecOC MAC and freshness valid"}
  D -- "No" --> E["Drop PDU and log security event"]
  D -- "Yes" --> F["Route to RTE ports"]
  A --> G{"UDS 0x27 or 0x29 authorised"}
  G -- "No" --> H["Reject 0x2E and 0x31 and log security event"]
  G -- "Yes" --> I["Dispatch 0x22 0x2E 0x31 0x14 to Dem and Dcm"]
  C --> J["Fail safe hydraulic default unaffected"]
  E --> J
  H --> J
```

**Failure modes / DTC / UDS.** E2E `ERROR`/`WRONGSEQUENCE`/`NONEWDATA` [R7] and SecOC MAC/freshness failure → drop PDU, `U0121` *(canonical)*, security event record `0x19 0x30` *(illustrative)*, escalate to fail-open hydraulic default per `REQ-HYDF-SEC-003`; failed `0x31` reserve self-test → `C1A07` *(illustrative)* and service lockout.

---

## 6. Timing View (End-to-End Emergency Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Primary fault detection + E2E P05/SecOC verdict | 5 ms | `MON`, `DIA` | `E2E_P05Check` + freshness value |
| Debounce + reserve/DFA independence verdict | 5 ms | `MON`, `DEM` | DFA independence flags, inverted-flag XOR |
| EMS warning ladder + progressive decel request | 20 ms cycle *(illustrative)* | `EMS`, `DEM` | 8+1 counter, acoustic 60 s and 20 km/h/60 s timers [R1] |
| Hydraulic valve switch and pressure build | 120–200 ms *(assumption [R15])* | Valve/hydraulic hardware | Fail-open default, `<= 0.6 s` worst axle [R5] |
| Reserve estimator + ageing/cold derate | 20 ms cycle *(illustrative)* | `EMS` | Dual-ADC compare, conservative voltage-only fallback |

Electronic emergency supervision FTTI budget 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 explicitly permits a separate emergency-operation tolerance time interval for a brake-by-wire system whose safety mechanism depends on the power supply [R6]. Hydraulic pressure build dominates stopping distance and stays bounded by the `<= 0.6 s` regulatory response [R5].

---

## 7. Diagnostics, Failure Modes and Safe-State Ledger

| Code / service | Meaning | Detection / trigger | Safe-state reaction |
|---|---|---|---|
| `C1A01` *(illustrative canonical D2 code)* | Hydraulic fallback or EMS low-energy emergency activated | Supply loss, dual-inverted enable fault, emergency deceleration | Fail-open direct hydraulic path; `EPB` hold at standstill; EDR snapshot |
| `C1A05` *(illustrative)* | Transverse hydraulic asymmetry `> 25 %` at `>= 2 m/s²` [R2] | `MON` pressure/decel compare | Revert to direct hydraulic path; EMS escalation; `0x19 0x02` |
| `C1A06` *(illustrative)* | EMS reserve below red threshold or estimator divergence | Dual-ADC compare / 8+1 margin | Red tell-tale; acoustic `<= 60 s` after red; emergency ladder [R1] |
| `C1A07` *(illustrative)* | Variant CRC mismatch or `0x31` reserve self-test failure | `LV_INIT` / service routine | Inhibit electronic fallback release; keep direct hydraulic pedal path |
| `C1A08` *(illustrative)* | DFA independence or inverted-flag correlation fault | `MON` / `DEM` | Fail-silent electronic channel, fail-open valves |
| `U0121` *(canonical)* | Lost communication with brake control module | E2E `NONEWDATA` / SecOC freshness fail | Ignore stale PDU; fail-open hydraulic default; `0x19 0x04` |
| `0x27` vs `0x29` [R13] | SecurityAccess (seed/key) vs Authentication (APCE/ACR) | Diagnostic session / routine `0x31` / DID `0x2E` | Reject privileged write/routine; log security event `0x19 0x30` *(illustrative)* without blocking braking |

Fail-silent / limp-home / minimum-risk behaviour: a loss of `PWR-LV-BACKUP` or `ECU-CH-HYDF` compute leaves the **de-energised fail-open hydraulic default** available to the driver [R8][R9]; a surviving reserve but depleted storage triggers the regulatory low-energy emergency function to `<= 20 km/h` within 60 s after acoustic, then `SAFE_STOP` with `EPB` hold, hazard lights and drive-away inhibit [R1][R12]. No SOTIF no-fault hazard (low friction, false-positive AEB/MRM, aged reserve misestimate) is handled by hardware failure monitors alone; `ISO 21448:2022` trigger-condition logging and plausibility are required [R11].

---

## Reality Cross-Check

1. **Gap G2/G3 closure with a distinct ECU boundary.** The 01c catalogue assigned hydraulic backup to `ECU-CH-BBW-RED` as an independent clamp path only, while first-generation BBW in production still relies on hydraulic fallback [R8][R9]. UN R13-H 02 ETBS additionally mandates a monitored EMS, 8+1 endurance, warning ladder and low-energy emergency function [R1][R2]. `ECU-CH-HYDF` owns the hydraulic-fallback valve/supply chain and the regulatory EMS ladder; `ECU-CH-BBW` owns primary booster/blending and `ECU-CH-BBW-RED` owns an independent electronic clamp channel where present. The three-ID split is a **functional allocation superset**, not a literal production BOM; vehicles may combine these roles in one integrated power-brake module.
2. **Normative numbers vs calibration numbers.** Eight full applications then ninth secondary, red warning, acoustic `<= 60 s` after red, `<= 20 km/h` within 60 s after acoustic [R1][R2], `<= 8.0 m/s²`, `>= 8.0 s`, `>= 5.0 s` [R4], Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, `<= 0.6 s` [R5] and `<= 4.0 m/s²` MRM aim [R12] are sourced. Reserve capacity, SOC thresholds, ADC tolerance, 20 ms FTTI, 200 ms pressure build and thermal derate setpoints remain *(illustrative)* / *(assumption)* pending OEM HARA and type-approval calibration.
3. **DFA is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only for sufficiently independent redundant safety requirements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration verification remains at ASIL D [R6]. Until Clause 7 DFA proves independent supply/eFuse, clock, bus, sensor and hydraulic paths, `ECU-CH-HYDF` inherits full ASIL D with a `10 FIT`-class random-hardware benchmark *(ISO 26262-5:2018 reference target)* [R6][R14].
4. **Blanket FTTI is not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be re-derived per hazard from OEM HARA and HIL measurement; ISO 26262-4:2018 6.4.2 NOTE 3 permits a separate emergency-operation tolerance interval for supply-dependent brake-by-wire [R6], while hydraulic build dominates actual stopping distance [R5][R15].
5. **Regulatory timing and market applicability.** UN R13-H 02 series is published via EUR-Lex 42026X0502 [R1] and its exact entry-into-force and grandfathering per market/traffic regime remain type-approval-authority and OEM programme decisions *(assumption)*. ETBS provisions apply where service braking depends exclusively on electrical storage; pure hydraulic-fallback variants may invoke the ETBS applicability bit to gate the electronic emergency function while keeping driver mechanical braking.
6. **Diagnostic security coexistence.** ISO 14229-1:2026 retains both `0x27` SecurityAccess and `0x29` Authentication [R13]; a pure `0x29` mandate breaks legacy workshop tooling and requires PKI/certificate revocation, so an explicit per-variant coexistence and migration policy is needed *(assumption)* under UN R155 [2025/5] and UN R156 01 series.
7. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS reserve sizing, ageing and cold derate; 8+1 non-volatile counter strategy; red/acoustic/emergency thresholds; independent bus Data IDs and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; fail-open valve default mechanical characterisation; SOTIF triggering-condition catalogue for low friction and false-positive MRM [R11]; Annex 8 FMEA/FTA safety-concept documentation [R1][R2].

---

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments (EU 2026/502)](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) · [official OJ PDF](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) · [UNECE R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), accessed 2026-12-26. ETBS chapter, EMS, 8+1 applications, red/acoustic warning ladder, low-energy emergency function to `<= 20 km/h` within 60 s, Annex 8 safety concept.
- [R2] [UNECE — GRVA-19-25e (EMS definition for ETBS)](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf) · [GRVA-16-07e (two independent brake circuits and energy reserves)](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26.
- [R3] [D2 web-evidence reality cross-check (G2/G3, ETBS ladder)](../web-evidence/02-chassis-braking-dynamics.md) · [Missing ECU discovery §2 row 5 and §3](../audits/missing-ecu-discovery.md), accessed 2026-12-26.
- [R4] [UNECE — UN R13-H Amendment 6 (electrical transmission braking endurance)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26. `<= 8.0 m/s²` demand cap, `>= 8.0 s` actuations, `>= 5.0 s` interval.
- [R5] [EUR-Lex — UN R13-H consolidated 2023/401](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401), accessed 2026-12-26. Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, response `<= 0.6 s`, ABS `epsilon >= 0.75`.
- [R6] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7 DFA)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) · [ISO 26262-4:2018 6.4.2 NOTE 3](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) · [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26.
- [R7] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) · [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) · [AUTOSAR standards portal (R26-11 release 2026-12-01)](https://www.autosar.org/standards/), accessed 2026-12-26.
- [R8] [Continental — Brake Systems of the Future (hydraulic fallback)](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future) · [MK C1 HAD redundant fall-back level](https://continental.com/en/press/press-releases/cutting-edge-brake-technology-mk-c1), accessed 2026-12-26.
- [R9] [Bosch — iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf) · [Integrated Power Brake](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake/), accessed 2026-12-26.
- [R10] [SAE 2026-01-0801 — Technical Safety Concept Design and Verification in EMB Brake-by-Wire Systems](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801) · [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), accessed 2026-12-26.
- [R11] [ISO 21448:2022 — Safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R12] [UNECE — UN Regulation No. 157 Revision 1, 01 series (ALKS, MRM deceleration cap)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26.
- [R13] [ISO 14229-1:2026 (Edition 4) — Unified diagnostic services](https://www.iso.org/standard/87962.html) · [ISO 14229-1:2026 edition change analysis (`0x27` vs `0x29`)](https://diadrom.com/insights/iso-14229-1-2026-what-changed) · [UN R155 consolidated 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) · [UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26.
- [R14] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf) · [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) · [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), accessed 2026-12-26.
- [R15] [Chinese Journal of Mechanical Engineering — Adaptive Pressure Estimation and Control for Integrated Electro-Hydraulic Brake](https://link.springer.com/article/10.1186/s10033-024-01175-6), accessed 2026-12-26. `0–10 MPa` within 200 ms, `+/-0.1 MPa` static error *(academic actuator target)*.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
