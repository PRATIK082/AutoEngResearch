# SWC-EN-MCS-DIA

**Parent ECU:** `ECU-EN-MCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-mcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-mcs.md).

### 6.4 `SWC-EN-MCS-DIA` — Diagnostics, UDS Privilege Boundary and Calibration

**Responsibility:** reports Dem events with freeze frames, exposes `0x22` DIDs and bounded `0x31` offline self-tests, enforces `0x29` Authentication for `0x2E` coupler calibration and trust-store writes while rate-limiting legacy `0x27` SecurityAccess, and validates signed calibration with monotonic version and RXSWIN on boot. AUTOSAR CP / QM + SEC *(illustrative)*. **Interface contract:** `Dcm` and `Dem` BSW interfaces, `ECU-SY-HSM` challenge-response, `ECU-SY-PKI` trust store, NvM authenticated calibration block, `Calibration_Crc` to `SWC-EN-MCS-COUPL`.

```mermaid
flowchart TD
    REQ["UDS request over DoIP"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC and DID snapshot without secrets"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited non-safety only"]
    SVC -->|"0x2E 0x31_write"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| VER{"Signature monotonic version and RXSWIN OK"}
    VER -->|"no"| NRC
    VER -->|"yes"| WRITE["Store CRC calibration or run bounded offline self-test"]
    READ --> OUT["Dcm response"]
    LEG --> OUT
    NRC --> OUT
    WRITE --> OUT
```

```mermaid
flowchart TD
    BOOT["Secure boot"] --> SIG{"Calibration and coding signature valid"}
    SIG -->|"no"| INH["Inhibit MCS contactor enable and set config DTC"]
    SIG -->|"yes"| MON{"Monotonic version >= stored version"}
    MON -->|"no"| INH
    MON -->|"yes"| CRC{"Derate table and variant CRC OK"}
    CRC -->|"no"| INH
    CRC -->|"yes"| OK["Publish Calibration_Crc_OK to COUPL and SAFE"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant DIA as "SWC-EN-MCS-DIA"
    participant HSM as "ECU-SY-HSM"
    participant COUPL as "SWC-EN-MCS-COUPL"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIA: "Authenticate"
    DIA->>HSM: "Verify challenge response"
    HSM-->>DIA: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x2E write coupler derate table"
        DCM->>DIA: "Write calibration with version and RXSWIN"
        DIA->>DIA: "Verify signature monotonic version and CRC"
        DIA->>COUPL: "Calibration_Crc_OK and updated table"
        TST->>DCM: "0x31 bounded offline thermistor self-test"
        DCM-->>TST: "Self-test result"
        TST->>DCM: "0x22 DID session_state inlet_t cable_t derate_state"
        DCM-->>TST: "DID data without secrets"
    else "failed"
        DCM-->>TST: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, thresholds and timers below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where quoted from a cited standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-MCS-01` | Coupler thermistor channel open, short or plausibility disagreement | `SWC-EN-MCS-COUPL` | Zero thermal ceiling, `Coupler_Ready false`, hardwired disable if active | `0x19`, `0x22` DID `F5A1` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-02` | Contact-tube or cable overtemperature trip (IEC TS 63379:2026 thermal architecture) | `SWC-EN-MCS-COUPL` | Zero current ceiling, latched safe stop, coolant boost request | `0x19`, `0x22` DID `F5A1` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-03` | HVIL open, lock invalid or proximity invalid during transfer | `SWC-EN-MCS-SAFE` | Dual-inverted hardwired gate-driver disable within FTTI | `0x19`, `0x22` DID `F5A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-04` | Isolation resistance below class-B2 minimum or `ECU-EN-IMD` status fault | `SWC-EN-MCS-SAFE` | Hardwired disable, controlled EVCC session close | `0x19`, `0x22` DID `F5A2` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-05` | Coolant flow/temperature interlock loss or coolant pump/valve fault | `SWC-EN-MCS-SAFE` / `ECU-EN-COOLP` | Staged derate then zero ceiling and hardwired disable | `0x19`, `0x22` DID `F5A3` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-06` | CAN FD E2E or SecOC loss on `mcs_current_ceiling` / `hvil_ok` | `SWC-EN-MCS-SAFE` | Zero current request locally; HV-JB local fallback | `0x19`, `0x22` DID `F5A4` | ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-07` | Off-board 1000BASE-T link loss or EVCC session timeout | `SWC-EN-MCS-SESS` | Zero ceiling, request controlled session close | `0x19`, `0x22` DID `F5A5` | ASIL-B *(illustrative)* / P0 |
| `DTC-EN-MCS-08` | Unauthenticated V2GTP frame, Amd 1 MCS over TLS 1.2 or plaintext, rogue EVSE | `SWC-EN-MCS-SESS` | Drop frames, deny MCS service, log security event | `0x19`, `0x22` DID `F5A5` | SEC / P0 |
| `DTC-EN-MCS-09` | Coupler derate calibration, variant coding or RXSWIN CRC/version invalid | `SWC-EN-MCS-DIA` | Inhibit MCS contactor enable, fail-silent, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-D *(illustrative)* / P0 |
| `DTC-EN-MCS-10` | Diagnostic authentication failure or `0x27` attempt to write safety calibration | `SWC-EN-MCS-DIA` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC / P0 |

**Diagnostic privilege rule (ISO 14229-1:2026):** `0x27` SecurityAccess is a legacy, rate-limited seed/key gate for non-safety diagnostic reads and must never be the sole authority for `0x2E` coupler derate writes, calibration changes or trust-store maintenance. Those operations require `0x29` Authentication (HSM-backed challenge-response) in an extended diagnostic session, recorded as a security-relevant event.

**Open calibration items:** (1) OEM HARA/TARA to confirm ASIL-D *(illustrative)* allocations, FTTI and DFA targets; (2) IEC TS 63379:2026 coupler/cable supplier thermal model, contact-tube temperature limits, coolant-flow thresholds and derate table *(assumption pending supplier data)*; (3) CharIN/NREL connector interoperability and UL 2251 / NRTL touch-safe certification mapping for target markets *(assumption)*; (4) ISO 15118-20/Amd 1:2026 MCS ServiceID, parameter set and TLS profile interoperability with production EVSE *(assumption)*; (5) E2E profile, DataIDs, SecOC freshness values and SOME/IP service IDs *(illustrative)*; (6) numeric DTC/DID/RID allocation and 12 V vs 24 V LV supply domain for HDV *(assumption)*; (7) V2X bidirectional MCS programme gate and grid-code authority owner.

---

## Reality Cross-Check

1. **Envelope distinction 1,250 V / 3,000 A vs 1,500 V / 3,000 A.** [CharIN MCS](https://www.charin.global/technology/mcs/) lists "max 1.250 volt & 3.000 ampere (DC)" as the MCS system recommendation, whereas [IEC TS 63379:2026](https://webstore.iec.ch/en/publication/67975) covers couplers and cable assemblies with rated operating voltage **not exceeding 1,500 V DC** and rated current **up to and including 3,000 A** (`accessed 2026-12-26`). The dossier does not treat these as interchangeable: the vehicle controller and thermal model shall be qualified to the certified coupler/cable rating, and the operational operating point is programme-gated. Calibration gap 2 in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) remains **Open** pending supplier thermal data.
2. **IEC TS 63379 is a coupler/cable specification, not a vehicle ECU standard.** Its scope is vehicle connector, vehicle inlet and cable assembly with thermal sensing or thermal transport and thermal sensing (architecture 4.100). The allocation of proximity/lock/thermal channel supervision, derate calculation and hardwired disable to `ECU-EN-MCS` is a `DERIVED` engineering decomposition *(assumption)*, not a normatively mandated ECU split.
3. **Communication layering.** [CharIN MCS](https://www.charin.global/technology/mcs/) recommends "Ethernet + ISO/IEC 15118-20" and an on-handle software-interpreted override switch; [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) adds the MCS service (`accessed 2026-12-26`). Because the prevailing D6 architecture places TLS 1.3 mTLS, EXI and PKI on `ECU-EN-ISO15118`, this dossier makes `ECU-EN-MCS` the inlet-local Ethernet termination and safety/derate authority rather than duplicating a second EVCC stack. Any production program that co-locates the EVCC stack with the inlet controller must re-run the G1/G3 placement gate and FFI analysis.
4. **Forward-looking maturity, not volume production.** `missing-ecu-discovery.md` §3 classifies `ECU-EN-MCS` as `Forward-looking`. [CharIN's official publication announcement for IEC TS 63379](https://www.charin.global/news/iec-ts-63379-for-megawatt-charging-system-mcs/) confirms standardization of the coupler/cable interface (`accessed 2026-12-26`), but no series-production MCS vehicle or >1 MW public charging interoperability matrix is claimed here. V2X bidirectional MCS is explicitly programme-gated (`VAR-HDV-MCS-002`).
5. **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) excludes electric shock, fire and energy-release hazards unless directly caused by malfunctioning E/E behaviour; `ECU-EN-MCS` safety requirements therefore address E/E-caused sustained HV closure, misleading current ceilings and masked thermal faults. [ISO 21448:2022](https://www.iso.org/standard/89949.html) SOTIF is not claimed for the coupler controller; if automated docking/alignment perception is introduced under `VAR-HDV-MCS-002`, a separate SOTIF trigger-condition analysis is required.
6. **Isolation and HV safety ownership.** D6 `REQ-EN-SAF-001` cites the class-B2 minimum (>= 100 Ohm/V DC, >= 500 Ohm/V AC, 500 Ohm/V combined AC/DC per [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 (2024/1955)](https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng), `accessed 2026-12-26`). On-board isolation resistance monitoring is assigned to the separate discovered `ECU-EN-IMD` ID; `SWC-EN-MCS-SAFE` consumes the validated result and never substitutes a coupler-side measurement for it.
7. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) separates `0x27` SecurityAccess from `0x29` Authentication; safety-calibration writes use `0x29` with HSM-backed challenge-response. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) bind MCS firmware and derate-table updates to CSMS/SUMS and RXSWIN anti-downgrade, preventing OTA from relaxing the coupler thermal curve without re-certification.

---

## References

- IEC TS 63379:2026 — Vehicle connector, vehicle inlet and cable assembly for megawatt DC charging (<= 1,500 V DC, <= 3,000 A, thermal sensing / thermal transport and thermal sensing, architecture 4.100): https://webstore.iec.ch/en/publication/67975 (accessed 2026-12-26)
- CharIN, Megawatt Charging System (MCS) — Class 6-8 requirements, 1,250 V / 3,000 A DC, Ethernet + ISO/IEC 15118-20, UL 2251 touch-safe, software-interpreted override switch, V2X: https://www.charin.global/technology/mcs/ (accessed 2026-12-26)
- CharIN, Official publication of IEC TS 63379 for Megawatt Charging System (MCS) standardization: https://www.charin.global/news/iec-ts-63379-for-megawatt-charging-system-mcs/ (accessed 2026-12-26)
- CharIN, White Paper Megawatt Charging System (MCS) v2.0 (2025-05-08): https://www.charin.global/media/pages/technology/knowledge-base/0c2cc2c8da-1747654352/250508_whitepaper_megawatt_charging_system_2.0.pdf (accessed 2026-12-26)
- CharIN / NREL, MCS Connector Testing Report (fit, ergonomics, thermal performance): https://www.charin.global/media/pages/technology/mcs/08a5ac738d-1716382209/mcs-event-4-report-public-release.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- IEC 61851-1:2017 — Electric vehicle conductive charging system — Part 1: General requirements: https://webstore.iec.ch/en/publication/33644 (accessed 2026-12-26)
- IEC 62196-1 ed. 5.0 preview — Plugs, socket-outlets, vehicle connectors and vehicle inlets: https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 100 (2024/1955) — Electric powertrain vehicle safety, on-board isolation resistance monitoring: https://eur-lex.europa.eu/eli/reg/2024/1955/oj/eng (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` vs `0x29`): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- ISO 16750-2:2023 and ISO 16750-4:2023 — Road vehicles — Environmental conditions and tests for electrical/electronic equipment: https://www.iso.org/standard/76119.html ; https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 155 [2025/5], Cybersecurity Management System: https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- [Missing ECU discovery audit](../audits/missing-ecu-discovery.md) §2-§3 and calibration item 2; [D6 domain V-Model](../domains/06-energy-charging-thermal.md); [D6 web evidence](../web-evidence/06-energy-charging-thermal.md); [ISO 15118 EVCC dossier](./ecu-en-iso15118.md); [CCM dossier](./ecu-en-ccm.md) (accessed 2026-12-26)
