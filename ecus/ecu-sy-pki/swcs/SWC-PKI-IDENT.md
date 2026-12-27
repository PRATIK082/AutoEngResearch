# SWC-PKI-IDENT

**Parent ECU:** `ECU-SY-PKI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

### 6.3 `SWC-PKI-IDENT` — RXSWIN Per-Approval Identity Binding

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA V-UCM"
  participant IDENT as "SWC-PKI-IDENT"
  participant REG as "Auditable RXSWIN register"
  participant HSM as "ECU-SY-HSM"
  participant DCM as "ECU-SY-DCM"
  OTA->>IDENT: Request signing identity and RXSWIN for campaign scope
  IDENT->>REG: Query dedicated RXSWIN per Regulation No. X approval
  REG-->>IDENT: Approval list and integrity validation data
  IDENT->>HSM: Verify RXSWIN binding MAC and monotonic counter
  HSM-->>IDENT: Binding valid or manipulation detected
  alt All assessed approvals have dedicated RXSWIN
    IDENT-->>OTA: Approved signing identity and RXSWIN set per 7.1.1.3 and 7.1.4
  else Missing or manipulated RXSWIN
    IDENT-->>OTA: Deny campaign activation precondition
    IDENT->>DCM: Expose read-only RXSWIN status DID and DTC
  end
```

Diagram 8 cites `REQ-PKI-SEC-003`, `REQ-PKI-DIAG-001` and UN R156 01 series `7.1.1.3`/`7.1.4`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Dimension | `ECU-SY-PKI` treatment | Trace / residual gap |
|---|---|---|
| Freedom from interference | No actuator or OTA activation path; identity faults fail closed without affecting `ECU-SY-SAFE` heartbeat or `ECU-SY-EDR` locked evidence; HPC shared-resource DFA | `REQ-PKI-SAFE-001`..`002`, `STP-PKI-003`; OEM DFA pending |
| Functional safety | QM / SEC with FFI only; ISO 26262-9:2018 Clause 7; ISO 21448:2022 SOTIF not applicable to certificate lifecycle | `HAZ-PKI-001`; OEM HARA confirmation pending |
| Cybersecurity / PKI | X.509/CVC per `[SRS_CryptoStack_00125]`, HSM non-exportable keys, revocation, rotation, debug closure, SecOC freshness keys; UN R155 Annex 5 12.4/19.3/26.1/28.2 and `6.7`; UN R156 01 `7.1.1.3`/`7.1.4` | `REQ-PKI-SEC-001`..`003`; OEM PKI hierarchy and CSMS evidence pending |
| Diagnostics | `0x10`, `0x29` (preferred) / `0x27` (fallback), authenticated `0x2E` provisioning only, `0x22` read-only status DID, `0x19` DTC; illustrative DTC `SY_PKI_CERT_REVOKED`, `SY_PKI_CSR_FAIL`, `SY_PKI_CLOCK_INVALID`, receiver `U0140-87` (FTB `0x87`) | `REQ-PKI-DIAG-001`..`002`; OEM DTC allocation pending |
| Calibration ledger | Three-year CSMS CoC cap and X.509/CVC support are sourced; CSR timing, cache timeout, rotation cadence, validity and store capacity are *(illustrative)* or *(assumption)* with CRC fallback | `REQ-PKI-CFG-001`..`002`; OEM PKI policy pending |

---

## Reality Cross-Check

- **Standards and silicon reality:** AUTOSAR CP R25-11 `[SRS_CryptoStack_00125]` mandates CVC and X.509 certificate formats in the certificate handler; production automotive HSMs (AURIX HSM, TC4x CSRM, S32G3 HSE) implement SHA-224/SHA-256 and public-key curves up to 256 bits (NIST P-256, Brainpool P-256, Curve25519, Ed25519) with protected DFlash and a bus access firewall, making non-exportable per-ECU identity and runtime signature verification silicon-supported. SecOC protocol (R24-11/R25-11 FO PRS) requires freshness value participation in MAC generation even when truncated or omitted from the secured PDU payload, so key provisioning must carry freshness-group context.
- **Regulatory reality:** UN R155 [2025/5] Annex 5 threats 12.4 (software-provider key compromise), 19.3 (key extraction), 26.1 (short keys with long validity) and 28.2 (JTAG/development certificate leftovers) make key rotation, revocation and production debug closure mandatory TARA concerns; paragraph `6.7` caps CSMS CoC validity at three years. ISO/SAE 21434:2021 is referenced by UN R155 only in a footnote and is not itself a type-approval certification, but provides the engineering evidence for unique ECU identity (Clause 10) and provisioning (Clause 12).
- **RXSWIN reality:** UN R156 01 series (adopted November 2025, in force 4 June 2026) adds `7.1.1.3` (dedicated RXSWIN per Regulation No. X approval whose type-approval-relevant software is updated) and `7.1.4` (no updates to registered 01-series vehicles unless every assessed approval has an RXSWIN), with Annex 1 requiring manipulation protection and OBD readability. A single vehicle-wide software-version string is therefore insufficient; `ECU-SY-PKI` must bind identity and integrity-validation data per approval in the auditable register.
- **Open gaps:** OEM PKI hierarchy, HSM silicon selection, CSMS/SUMS certification evidence, revocation transport (CRL/OCSP versus pinned list), exact timing/key-validity/rotation budgets, DTC allocation, consent and privacy handling for identity attributes, and SecOC freshness-group topology remain open. All non-sourced numeric values are *(illustrative)* or *(assumption)*.

## References

1. AUTOSAR, *Requirements on Crypto Stack*, R25-11 CP (`[SRS_CryptoStack_00125]`, CVC and X.509) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_RS_CryptoStack.pdf> — accessed 2026-12-26.
2. AUTOSAR, *Specification of Secure Onboard Communication Protocol*, R25-11 FO — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf> — accessed 2026-12-26.
3. AUTOSAR, *Specification of Secure Onboard Communication*, R25-11 CP (Annex A Freshness Value Manager) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
4. EUR-Lex, *UN Regulation No. 155 [2025/5] (consolidated, in force 2025-01-10)* — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
5. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
6. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
7. ISO, *ISO 14229-1:2026 — Unified diagnostic services, application layer (Edition 4)* — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
8. ISO, *ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP)* — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
9. Infineon, *AURIX Hardware Security Module training (AES CMAC, TRNG, bridge firewall)* — <https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf> — accessed 2026-12-26.
10. Infineon, *AURIX TC3xx Hardware Security Module quick training (SHA-224/SHA-256, public-key curves)* — <https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf> — accessed 2026-12-26.
11. Infineon, *AURIX TC4x Cyber Security Real-time Module training V1.0* — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.
12. NXP, *AN13456 S32G3 Boot Process Application Note (HSE root of trust and PKI)* — <https://www.nxp.com/docs/en/application-note/AN13456.pdf> — accessed 2026-12-26.
13. ISO, *ISO 26262-9:2018 — Dependent failure analysis and freedom from interference* — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
