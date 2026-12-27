# SWC-HSM-ATTEST

**Parent ECU:** `ECU-SY-HSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

### 6.4 `SWC-HSM-ATTEST` — Device Attestation & Measurement Register

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Attestation inputs"]
    CHAL["Authenticated CSMS challenge"]
    MEAS["Boot measurement register"]
    STATE["Key and counter state"]
    TIME["StbM time and sync status"]
  end
  subgraph MOD["SWC-HSM-ATTEST internals"]
    FRESH["Challenge freshness check"]
    QUOTE["Quote builder"]
    SIGN["HSM attestation key sign"]
    INTEG["Integrity tag"]
  end
  subgraph OUT["Outputs"]
    QUOTE_OUT["Signed attestation quote"]
    DEM["Dem fault report"]
  end
  CHAL --> FRESH
  MEAS --> QUOTE
  STATE --> QUOTE
  TIME --> QUOTE
  FRESH --> QUOTE
  QUOTE --> SIGN
  SIGN --> INTEG
  INTEG --> QUOTE_OUT
  FRESH --> DEM
  SIGN --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Attestation quote request"] --> AUTH["Request authenticated and challenge fresh"]
  AUTH -->|"No"| FALL["Refuse quote and report SY_HSM_ATTEST_DENY"]
  AUTH -->|"Yes"| TRNG["TRNG healthy and attestation key valid"]
  TRNG -->|"No"| FALL
  TRNG -->|"Yes"| MEAS["Measurement register and counter CRC valid"]
  MEAS -->|"No"| DEG["Emit degraded quote with failure flag and Dem event"]
  MEAS -->|"Yes"| SIGN["Sign quote with StbM sync status"]
  SIGN --> OUT["Return quote via ECU-SY-SOC"]
  DEG --> OUT
  FALL --> DEM["Report to ECU-SY-DEM"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant SOC as "ECU-SY-SOC"
  participant ATTEST as "SWC-HSM-ATTEST"
  participant CRYPTO as "SWC-HSM-CRYPTO"
  participant MONO as "SWC-HSM-MONOTONIC"
  participant STBM as "StbM time"
  participant DEM as "ECU-SY-DEM"
  SOC->>ATTEST: "Authenticated challenge with nonce"
  ATTEST->>MONO: "Read monotonic challenge and rotation counters"
  MONO-->>ATTEST: "Counter values and CRC status"
  ATTEST->>STBM: "Read timestamp and sync status"
  STBM-->>ATTEST: "Timestamp and sync status"
  ATTEST->>CRYPTO: "Sign quote with attestation key handle"
  CRYPTO-->>ATTEST: "Signature or fault"
  ATTEST-->>SOC: "Signed quote and sync status"
  ATTEST->>DEM: "Report attestation denial or key fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Ready" as RDY
  state "Quote building" as BLD
  state "Degraded evidence" as DEG
  state "Denied" as DEN
  [*] --> RDY
  RDY --> BLD: "Authenticated fresh challenge and healthy TRNG"
  RDY --> DEN: "Unauthenticated or replayed challenge"
  BLD --> RDY: "Quote signed and returned"
  BLD --> DEG: "Measurement or time sync degraded"
  DEG --> RDY: "Evidence flag emitted and state restored"
  DEN --> RDY: "Fresh authenticated challenge"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `Challenge_IF`, `MeasurementReg_IF`, `CounterStatus_IF`, `StbM_Time`. Outputs: `AttestationQuote_IF`, `DemReport_IF`. |
| Scheduling | Event-driven on challenge, WCET <= 30 ms *(illustrative)*, lower priority than `SWC-HSM-CRYPTO` SecOC jobs. |
| Calibration | Quote field layout, challenge freshness window, sync-status semantics *(pending CSMS/SIEM schema)*. |
| Failure modes | Replayed challenge, unsynchronised clock, stale measurement, revoked attestation key, signature fault. |
| DTC / UDS | Symbolic `SY_HSM_ATTEST_DENY`, `SY_HSM_MEAS_CRC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Bounded quote buffer, strict nonce length check, sync-status always present, no secret in quote, MISRA/CERT guards. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| Key-slot CRC or KEK unwrap fault | Boot and periodic HSM self-test | Fail closed on new ops; last known-good signed active slot retained; safety island unaffected | ASIL-B(D) · <= 60 ms | `SY_HSM_KEYCRC` *(illustrative)*, `0x19` | `REQ-HSM-SAFE-002` |
| Anti-rollback counter regression | Strict greater-than compare on boot/activation | Reject activation or boot image; latch Dem event; no downgrade | SEC · <= 20 ms | `SY_HSM_CNTR_REGRESS` *(illustrative)*, `0x19` | `REQ-HSM-SEC-002` |
| TRNG health failure | Continuous health test | Block signature generation and attestation; no software PRNG fallback | SEC · <= 20 ms | `SY_HSM_TRNG_FAIL` *(illustrative)*, `0x19` | `REQ-HSM-SEC-005` |
| Forged or downgraded rotation order | CSMS signature, VIN binding and policy check | Reject order; retain previous keys; emit `SY_HSM_ROT_REJECT` | SEC · P2 | `SY_HSM_ROT_REJECT` *(illustrative)*, `0x19` | `REQ-HSM-SEC-003` |
| Handle API flood or SecOC verify storm | Queue depth and verify-attempt budget | Drop excess jobs with bounded latency; safety heartbeat jitter unchanged | SEC · <= 20 ms | `SY_HSM_SEC_FLOOD` *(illustrative)*, `0x19` | `REQ-HSM-PERF-002` |
| Power loss during counter or key write | Dual-copy CRC commit and power-cut validation | Previous sealed record restored atomically | SEC · one power cycle | `SY_HSM_CNTR_FAIL` *(illustrative)*, `0x19` | `REQ-HSM-ENV-003` |

**Cross-ECU contract:** `ECU-SY-HSM` supplies non-exportable key handles to `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-OTA` and `ECU-SY-UCM`; it reports faults only to `ECU-SY-DEM` and never asserts `ECU-SY-SAFE` outputs. Diagnostic authorisation follows ISO 14229-1:2026 with `0x29` Authentication (APCE/ACR, DHE session key for `0x84` SecuredDataTransmission) preferred over legacy `0x27` SecurityAccess (HMAC-SHA256 device-bound seed/key fallback).

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| HSM instances and silicon family | `HPC-CENTRAL` + primary ZCUs *(assumption)* | All hosts | All hosts with fleet attestation | Pending silicon selection |
| Key hierarchy and root anchor | OEM root → vehicle CA → ECU identity; four-tier in-HSM Tier 0-3 slots | Same full chain | Same with fleet sub-CA | Pending CSMS key ceremony |
| Monotonic counter width and domains *(assumption)* | 32-bit per slot | 64-bit per slot plus rotation | 64-bit with fleet domain | Open |
| Rotation interval and grace window | Pending CSMS policy | Pending CSMS policy | Pending CSMS policy | Open; no standard mandate |
| SecOC freshness synchronisation | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Open |
| TRNG health and crypto throughput targets | Sourced class >= 25 MBytes/s CMAC | Same | Same | Pending silicon measurement |
| DFC/DTC numeric allocation and DID/RID map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **Production HSM reality:** Automotive MCUs integrate an isolated HSM with its own CPU, TRNG, AES and public-key accelerators, protected DFlash for keys and a bus bridge acting as an access firewall; secured boot uses AES-CMAC tamper detection before releasing the main core (`https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf`, accessed 2026-12-26). SHA-224/SHA-256 and curves up to 256 bits including NIST P-256, Brainpool P-256, Curve25519 and Ed25519 are hardware-supported (`https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf`, accessed 2026-12-26). Network-processor BootROM on `HSE_M7` and 16 XRDC isolation domains are documented in `https://www.nxp.com/docs/en/application-note/AN13456.pdf` (accessed 2026-12-26).
- **Regulatory grounding:** UN R155 [2025/5] Annex 5 lists key extraction (19.3), provider key compromise (12.4), short keys with long validity (26.1) and development/debug leftovers (28.2) — hence the non-exportable hierarchy, rotation policy and debug closure above (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26). ISO/SAE 21434:2021 Clauses 10 and 12 are process-oriented and technology-neutral; they do not mandate a specific key hierarchy or rotation interval (`https://www.iso.org/standard/70918.html`, accessed 2026-12-26).
- **Diagnostic authentication reality:** UDS `0x29` Authentication (APCE/ACR) entered ISO 14229-1:2020 and is retained in ISO 14229-1:2026 Edition 4; it supports DHE session-key derivation for `0x84` SecuredDataTransmission, whereas `0x27` SecurityAccess produces no standard session key and remains dominant in fielded ECUs (`https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26).
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-HSM` as `DERIVED` with `SHARED` placement — it is a per-host hardware capability rather than a standalone box. Public standards do not certify an HSM ECU in isolation: UN R155 CSMS and UN R156 SUMS approvals apply to the manufacturer organisation and vehicle type, and ISO 26262 ASIL allocation comes from OEM HARA.
- **Four-tier hierarchy calibration boundary:** the Tier 0-3 in-HSM hierarchy above is an engineering *(assumption)* aligned with UN R155 [2025/5] Annex 5 threats 12.4/19.3/26.1/28.2 and handle-based AUTOSAR CSM / `ara::crypto` provisioning; ISO/SAE 21434:2021 and UN R155 do not mandate a fixed number of tiers, so exact slot layout, wrapping algorithm, counter domains and Tier 3 session-key lifetime are OEM CSMS calibration items.
- **Unresolved gaps:** HSM silicon selection, exact key hierarchy and provisioning authority, rotation/revocation intervals, counter width, SecOC freshness synchronisation, HARA/DFA evidence for `ASIL-B(D)` decomposition, and numeric DTC/DID/RID allocation remain open. All ASIL, FTTI, latency, power and storage figures not directly attributed above are *(illustrative)* or *(assumption)*.

- **Vehicle-level failure-point handoff (`VLP-013`, `VLP-022` (P0-3 / P1-5)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), zone-staged key and freshness-counter rotation plus post-LV-recovery resynchronisation must avoid both false accept and unsafe reject; counter-authority single-point proof remains open *(residual vehicle-level proof item)*.
## References

1. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering, Edition 1 2021-08 (Clauses 5, 10, 12, 15 TARA, CAL 1-4) — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
2. UN Regulation No. 155 [2025/5] — consolidated text incorporating Supplement 3, in force 10 January 2025, Annex 5 threat catalogue — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
3. UN Regulation No. 156 + 01 series — SUMS, RXSWIN 7.1.1.3 / 7.1.4 / 7.2.1.2, in force 2026-06-04 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> ; <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
4. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (published 2026-06-05; retains `0x29` Authentication, `0x27` SecurityAccess, `0x84`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
5. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`), APCE/ACR and `0x84` session key derivation — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
6. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis Clause 7 — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
7. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager, CSM/Crypto integration basis — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R25-11 — Specification of Diagnostic Communication Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
9. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication (SecOC profiles, MAC/freshness) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
10. AUTOSAR FO R25-11 — Requirements on MACsec (GCM-AES-128/256, SAK rotation) — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf> — accessed 2026-12-26.
11. AURIX Hardware Security Module training (AES-128 CMAC, TRNG, protected DFlash, bus bridge firewall) — <https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf> — accessed 2026-12-26.
12. AURIX TC3xx Hardware Security Module quick training (SHA-224/256, P-256, Brainpool P-256, Curve25519, Ed25519) — <https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf> — accessed 2026-12-26.
13. AURIX TC4x Cyber Security Real-time Module training V1.0 (secure key storage, attestation, flight recorder, debug protection) — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.
14. NXP AN13456 — S32G3 Boot Process (BootROM on HSE_M7, IVT BOOT_SEQ, XRDC isolation) — <https://www.nxp.com/docs/en/application-note/AN13456.pdf> — accessed 2026-12-26.
15. NXP S32G3 Product Brief (XRDC, eFuse, FCCU, watchdogs) — <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf> — accessed 2026-12-26.
16. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
