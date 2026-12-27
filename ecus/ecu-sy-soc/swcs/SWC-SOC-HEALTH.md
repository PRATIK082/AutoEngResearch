# SWC-SOC-HEALTH

**Parent ECU:** `ECU-SY-SOC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

### 6.3 `SWC-SOC-PRIV` and `SWC-SOC-HEALTH` — Redaction and Diagnostic Export

```mermaid
sequenceDiagram
  participant TST as "Authorised tester over DoIP"
  participant DCM as "ECU-SY-DCM"
  participant PRIV as "SWC-SOC-PRIV"
  participant HLTH as "SWC-SOC-HEALTH"
  participant DEM as "ECU-SY-DEM"
  TST->>DCM: 0x10 extended session then 0x29 APCE Authentication
  DCM->>PRIV: Read-only upload status and incident summary DID
  PRIV->>HLTH: Query link status queue depth and sync status
  HLTH-->>PRIV: Health snapshot and active DTC list
  alt Consent and authentication satisfied
    PRIV-->>DCM: 0x22 positive response with redacted summary
    DCM-->>TST: Positive response
  else Unauthenticated or consent denied
    PRIV-->>DCM: NRC 0x33 or 0x34 and security event
  end
  TST->>DCM: 0x2E or 0x14 to clear queued evidence
  DCM->>PRIV: Forward privileged write or clear
  PRIV-->>DCM: Deny with NRC 0x33 or 0x34
  HLTH->>DEM: Report SY_SOC_TLS_FAIL or SY_SOC_QUEUE_OVERFLOW when active
```

Diagram 8 cites `REQ-SOC-SEC-002`, `REQ-SOC-DIAG-001`, `REQ-SOC-DIAG-002` and UN R155 `7.2.2.4`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-SOC` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator or OTA activation path; event-storm CPU/NVM budget bounded; shared HPC supply/clock/NVM DFA with `ECU-SY-OTA` and `ECU-SY-VHM` | `REQ-SOC-SAFE-001`..`002`, `STP-SOC-003`; OEM DFA pending |
| Functional safety | QM / SEC with safety-relevant FFI only; ISO 26262-9:2018 Clause 7; ISO 21448:2022 SOTIF not applicable to event reporting | `HAZ-SOC-001`; OEM HARA confirmation pending |
| Cybersecurity / forensics | AUTOSAR distributed IdsR QSEv chain, SecOC SEV 44/45, certificate-pinned mTLS, tamper-evident queue, consent redaction; UN R155 `7.2.2.4`, Annex 5 threat 21.1; ITU-T X.1375/X.1378/X.1380/X.1381 | `REQ-SOC-SEC-001`..`002`; OEM SIEM schema and TARA pending |
| Diagnostics | `0x10`, `0x29` (preferred) / `0x27` (fallback), `0x22` read-only DID, `0x19` DTC; DoIP TLS 3496 optional per ISO 13400-2:2025; illustrative DTC `SY_SOC_TLS_FAIL`, `SY_SOC_QUEUE_OVERFLOW`, receiver `U0140-87` (FTB `0x87`) | `REQ-SOC-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | 8-byte IDS Event Frame and 16 kByte QSEv recommendation are sourced; ingestion latency, retention, backoff, queue size, endpoint pin and consent policy are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-SOC-CFG-001`..`002`; OEM SIEM contract pending |

---

## Reality Cross-Check

- **AUTOSAR IDS reality:** On-board IDS is a distributed sensor → `IdsM` → `Sem`/`Dem`/`IdsR` chain rather than a single central box; `ECU-SY-SEC` thus owns central correlation/IdsM while `ECU-SY-SOC` maps to IdsR reporting. The 8-byte IDS Event Frame, recommended `16 kByte` QSEv maximum, and SecOC security events `SEV_SECOC_MAC_VERIFICATION_FAILED` (44) and `SEV_SECOC_FRESHNESS_NOT_OK` (45, replay indicator) are documented in public AUTOSAR R23-11/R25-11 specifications. SecOC authenticates and provides freshness using a MAC and optional freshness value always included in MAC computation, so `SEV 45` is a genuine replay signal.
- **Regulatory and privacy reality:** UN R155 [2025/5] `7.2.2.4` explicitly requires continual monitoring of post-registration vehicles while respecting privacy and consent, and Annex 5 threat 21.1 makes event-log tamper detection a regulatory control rather than optional hardening. ISO/SAE 21434:2021 is a voluntary engineering standard referenced by UN R155 only in a footnote; type approval assesses the manufacturer CSMS and vehicle type, not an individual `ECU-SY-SOC`. ITU-T X.1378 (08/2026) adds an IDS evaluation methodology and X.1380 addresses cloud EDR/event storage security.
- **Transport reality:** DoIP ISO 13400-2:2025 defines UDP discovery/TCP 13400 unsecured and **optional** TLS on port 3496; base routed DoIP has no built-in authentication or encryption, so `REQ-SOC-CFG-002` explicitly marks TLS enablement as an *(assumption)* requiring vehicle-type confirmation. AUTOSAR DoIP SWS R24-11 checks the tester source address via `DoIPTesterSA` and sets the "Further action" byte to `0x10` when `0xE0` secured routing activation is configured but not yet performed.
- **Open gaps:** OEM SIEM schema and endpoint pin, CSMS certification evidence, consent/privacy legal policy per market, QSEv volume and retention sizing, exact FTTI/WCET/resource budgets, DTC allocation, IDS rule set, and time-sync drift policy remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. AUTOSAR, *Requirements on Intrusion Detection System*, R25-11 FO — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
2. AUTOSAR, *Specification of Intrusion Detection System Manager*, R25-11 CP — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf> — accessed 2026-12-26.
3. AUTOSAR, *Protocol Specification of Intrusion Detection System*, R23-11 FO — <https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
4. AUTOSAR, *Technical Report on Security Events Specification*, R25-11 FO — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_TR_SecurityEventsSpecification.pdf> — accessed 2026-12-26.
5. AUTOSAR, *Specification of Secure Onboard Communication Protocol*, R24-11 FO — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf> — accessed 2026-12-26.
6. AUTOSAR, *Specification of Communication Management (SecOC embedded in Adaptive Communication Management)*, R24-11 AP — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf> — accessed 2026-12-26.
7. EUR-Lex, *UN Regulation No. 155 [2025/5] (consolidated, in force 2025-01-10)* — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
8. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ITU-T, *X.1375 (10/2020) — Guidelines for an intrusion detection system for in-vehicle networks* — <https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en> — accessed 2026-12-26.
10. ITU-T, *X.1378 (08/2026) — Evaluation methodology for in-vehicle intrusion detection systems* — <https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems> — accessed 2026-12-26.
11. ITU-T, *X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments* — <https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
12. ITU-T, *X.1381 (03/2023) — Security guidelines for Ethernet-based in-vehicle networks* — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
13. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
14. ISO, *ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), optional TLS and firewall capabilities* — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
15. AUTOSAR, *Specification of Diagnostic over IP*, R24-11 CP — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
16. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
