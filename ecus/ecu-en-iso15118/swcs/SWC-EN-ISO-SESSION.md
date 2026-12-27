# SWC-EN-ISO-SESSION

**Parent ECU:** `ECU-EN-ISO15118`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

### 6.4 `SWC-EN-ISO-SESSION` — Negotiation, Schedules, BPT and Diagnostics

**Responsibility:** executes `SupportedAppProtocol` negotiation, authorization and service selection, translates EXI messages to in-vehicle SOME/IP / CAN FD services with E2E, validates setpoints against BMS envelopes, and exposes UDS diagnostics without bypassing security gates. AUTOSAR AP / ASIL-B *(illustrative)*. **Interface contract:** SOME/IP services to `ECU-EN-CCM`/`OBC`/`V2L`/`BMS`/`TSUP`, `Dcm` callbacks, Dem events, `E2E` transformer.

```mermaid
flowchart TD
    START["Session trigger and CCM pilot valid"] --> NEG{"SupportedAppProtocol selects -2 or -20"}
    NEG -->|"none"| CLOSE["Close session and set evcc_state IDLE"]
    NEG -->|"-2"| S2["TLS 1.2 profile and -2 EXI"]
    NEG -->|"-20"| S20["TLS 1.3 profile and -20 EXI"]
    S2 --> AUTH{"Authorization and energy limits valid"}
    S20 --> AUTH
    AUTH -->|"no"| DENY["auth_state DENIED and Dem event"]
    AUTH -->|"yes"| LOOP{"Setpoints within BMS envelope"}
    LOOP -->|"no"| DENY
    LOOP -->|"yes"| ACTIVE["Publish session_id charge_limit bpt_schedule E2E"]
    ACTIVE --> END{"Unplug abort or timer expiry"}
    END -->|"yes"| CLOSE
```

```mermaid
flowchart TD
    REQ["UDS request"] --> SVC{"Service"}
    SVC -->|"0x19 0x22"| READ["Read DTC and DID snapshot without secrets"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event"]
    AUTH -->|"yes"| ISO["Bounded offline EXI TLS self-test or trust-store write"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> OUT["Dcm response"]
    NRC --> OUT
    ISO --> OUT
    LEG --> OUT
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm over DoIP"
    participant SESS as "SWC-EN-ISO-SESSION"
    participant PNC as "SWC-EN-ISO-PNC"
    participant BMS as "ECU-PT-BMS"
    TST->>DCM: "0x29 Authentication request"
    DCM->>SESS: "Authenticate"
    SESS->>PNC: "Verify challenge response via HSM"
    PNC-->>SESS: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 bounded EXI TLS self-test"
        DCM->>SESS: "Routine start with port isolated"
        SESS-->>DCM: "Self-test result"
        TST->>DCM: "0x22 DID evcc_state tls_profile cert_status"
        DCM-->>TST: "DID data without secrets"
    else "failed"
        DCM-->>TST: "NRC 0x33 and rate-limit timer"
    end
    BMS-->>SESS: "Allowed charge and BPT envelope"
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values and timers below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`, except where cited from the standard.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-ISO-01` | `-20` session offered over TLS 1.2 or plaintext | `SWC-EN-ISO-TLS` | Reject handshake, close TLS, security DTC | `0x19`, `0x22` DID `F4A1` | SEC / P0 |
| `DTC-EN-ISO-02` | `-2` offered over TLS 1.3 or unsupported cipher/curve | `SWC-EN-ISO-TLS` | Reject per CharIn mapping, security DTC | `0x19`, `0x22` DID `F4A1` | SEC |
| `DTC-EN-ISO-03` | SECC or contract certificate chain invalid, expired or revoked | `SWC-EN-ISO-PNC` | Deny PnC and BPT, `cert_status INVALID` | `0x19`, `0x22` DID `F4A2` | SEC / P0 |
| `DTC-EN-ISO-04` | EXI decode error, oversized V2GTP frame or out-of-range setpoint | `SWC-EN-ISO-EXI` / `SESSION` | Reject message, terminate session if persistent | `0x19`, `0x31` offline self-test | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-05` | SECC charge-loop timeout or unexpected session termination | `SWC-EN-ISO-SESSION` | `auth_state DENIED`, zero forwarded setpoints | `0x19`, `0x22` DID `F4A3` | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-06` | `cp_state` / `pp_state` / `lock_state` invalid or E2E loss from `ECU-EN-CCM` | `SWC-EN-ISO-SESSION` | Controlled session close, no energy authorization | `0x19`, `0x22` DID `F4A4` | ASIL-B *(illustrative)* |
| `DTC-EN-ISO-07` | Timebase fault or certificate validity check unavailable | `SWC-EN-ISO-PNC` | Deny PnC and BPT | `0x19`, `0x22` DID `F4A2` | SEC |
| `DTC-EN-ISO-08` | Protocol-profile or trust-store CRC invalid / RXSWIN downgrade | `SWC-EN-ISO-PNC` / `SESSION` | Disable PnC and BPT, config DTC | `0x19`, `0x2E`, `0x22` | SEC / ASIL-B *(illustrative)* |
| `DTC-EN-ISO-09` | Diagnostic authentication failure / trust-store bypass attempt | `SWC-EN-ISO-SESSION` | NRC `0x33`, security-event log, lock timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-ISO-10` | HSM crypto service failure or key handle invalid | `SWC-EN-ISO-TLS` / `PNC` | Abort handshake, deny PnC, safe session close | `0x19`, `0x31` crypto self-test | SEC / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM TARA and HARA to confirm ASIL-B *(illustrative)* security and safety allocations; (2) physical layer choice (PLC vs Ethernet) and charge-port wiring *(assumption)*; (3) exact `-2` / `-20` cipher and curve allowlists and OCSP/CRL availability policy; (4) V2G programme gate for BPT and Amd 1 AC DER / MCS service scope *(assumption)*; (5) E2E profile, DataIDs, SOME/IP service IDs and SecOC freshness values *(illustrative)*; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **Role correction (*G-D6-01*) is decisive.** The 01c catalogue label "Charging Station / ISO 15118 Comms" and protocol matrix "ISO 15118-2 / -20 EXI over PLC or Ethernet, TLS 1.3" conflate the in-vehicle EVCC with the off-board SECC and wrongly extend TLS 1.3 to `-2`. [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) (accessed 2026-12-26) fixes `[V2G20-2362]` (EVCC = TLS client), `[V2G20-1235]` (TLS always for `-20`) and `[V2G20-1264]` (mutual TLS 1.3), while [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26) pins `-2` → TLS 1.2 (secp256r1) and `-20` → TLS 1.3 (secp521r1), warning that `-2` over TLS 1.3 breaks ESDP. The canonical name `EVCC / ISO 15118 Comms vECU (in-vehicle)` and the TLS split in §1.2 resolve this gap.
2. **Two separate PKIs, not one certificate store.** Public `-2` vs `-20` interoperability material and 2026 controller testival briefings show `-2` PnC uses ECDSA secp256r1 with server-side certificate, while `-20` uses mutual TLS with secp521r1 or Ed448 vehicle and CPO certificates; roots cannot be reused between editions ([CharIN 2026 Testival technical briefing](https://www.charin.global/media/pages/events/iso-15118-20-testival-north-america-2026-sacramento/info/0d792ca7a5-1793800205/testival_na2026_technical_briefing.pdf), accessed 2026-12-26). §6.3 therefore treats chain and curve validation as edition-specific and denies mixed combinations.
3. **Amendment 1:2026 scope gap.** [ISO 15118-20:2022/Amd 1:2026](https://www.iso.org/standard/87920.html) (accessed 2026-12-26) adds AC DER service, MCS service and an improved security concept; the 01c baseline does not allocate canonical IDs for AC DER or MCS. `VAR-CVAN-001` marks MCS service readiness as *(assumption)* and the dossier does not claim certified MCS or AC DER deployment.
4. **V2G deployment ecosystem constraint.** *G-D6-04* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) notes that production V2L (≈3.6–3.7 kW) is mature while ISO 15118-20 V2G has low real-world interoperability and requires certified bidirectional hardware, metering and grid-code anti-islanding. Accordingly `SWC-EN-ISO-SESSION` only forwards `bpt_schedule` as a request; `ECU-EN-V2L` and G4 grid-code authority remain the enforcement points.
5. **ISO 26262 and SOTIF scope.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) excludes electric shock, fire and energy-release hazards unless directly caused by malfunctioning E/E behaviour; EVCC comms safety is therefore about inconsistent authorization and setpoint communication, not HV shock protection. [ISO 21448:2022](https://www.iso.org/standard/89949.html) (SOTIF) is not claimed for the EVCC protocol stack itself; it applies only if downstream automated energy-management functions with sensing/perception are introduced.
6. **Diagnostic and update governance.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) distinguishes `0x27` SecurityAccess from `0x29` Authentication; trust-store writes use `0x29` with HSM challenge-response. UN R155 [2025/5] and UN R156 01 series bind TLS/PKI updates to CSMS/SUMS and RXSWIN anti-downgrade, avoiding field downgrade to TLS 1.2 for `-20` sessions.

---

## References

- ISO 15118-20:2022 — Road vehicles — Vehicle-to-grid communication interface — Part 20: Network and application layer requirements: https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- ISO 15118-20:2022 full text (public USDOT/ANSI mirror, clauses `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2356]`, `[V2G20-2362]`): https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026 — AC DER service, MCS service, improved security concept: https://www.iso.org/standard/87920.html (accessed 2026-12-26)
- CharIN, Implementation Guide for TLS with ISO 15118 (2026-04-18): https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- CharIN, ISO 15118-20 Controller Testival NA 2026 technical briefing (TLS 1.3, secp521r1, OCSP): https://www.charin.global/media/pages/events/iso-15118-20-testival-north-america-2026-sacramento/info/0d792ca7a5-1793800205/testival_na2026_technical_briefing.pdf (accessed 2026-12-26)
- Published `-2` vs `-20` PnC comparison (charge-loop and precharge timers, cipher/curve tables): https://mecofe.com/blog/pnc-iso-15118-2-vs-20 (accessed 2026-12-26)
- RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3: https://www.rfc-editor.org/rfc/rfc8446 (accessed 2026-12-26)
- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses: https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/89949.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` vs `0x29`): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 13400 — Diagnostic communication over Internet Protocol (DoIP): https://www.iso.org/standard/86186.html (accessed 2026-12-26)
- IEC 61851-1:2017 and IEC 62196-1:2025 preview — conductive charging and connector requirements: https://webstore.iec.ch/en/publication/33644 ; https://webstore.ansi.org/preview-pages/IEC/preview_iec62196-1%7Bed5.0%7Den.pdf (accessed 2026-12-26)
- UN Regulation No. 155 [2025/5], Cybersecurity Management System: https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)
