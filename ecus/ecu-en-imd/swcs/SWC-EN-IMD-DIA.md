# SWC-EN-IMD-DIA

**Parent ECU:** `ECU-EN-IMD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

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
