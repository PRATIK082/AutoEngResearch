# SWC-DCM-SVC

**Parent ECU:** `ECU-SY-DCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

### 6.4 `SWC-DCM-SVC` — UDS Service Dispatch & Safety Gate

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Authenticated service requests"]
    READ["0x19 0x22 0x2E DID and DTC services"]
    CTRL["0x2F 0x31 0x14 control and routine"]
    PROG["0x34 0x36 0x37 data transfer"]
  end
  subgraph MOD["SWC-DCM-SVC internals"]
    TABLE["Service and DID permission table"]
    DEBOUNCE["Vehicle state gate standstill voltage"]
    REQONLY["Request-only safety proxy"]
    RESP["Response and NRC builder"]
  end
  subgraph OUT["Outputs"]
    DEM["ECU-SY-DEM access"]
    UCM["ECU-SY-UCM access"]
    SAFEREQ["Request only to ECU-SY-SAFE"]
    CAN["Positive or negative UDS response"]
  end
  READ --> TABLE
  CTRL --> TABLE
  PROG --> TABLE
  TABLE --> DEBOUNCE
  DEBOUNCE --> REQONLY
  REQONLY --> SAFEREQ
  TABLE --> DEM
  TABLE --> UCM
  REQONLY --> RESP
  DEM --> RESP
  UCM --> RESP
  RESP --> CAN
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["UDS service indication"] --> AUTH["Authentication level covers SID and DID"]
  AUTH -->|"No"| NRC34["NRC 0x34 authenticationRequired or 0x33"]
  AUTH -->|"Yes"| COND["Standstill voltage and variant conditions OK"]
  COND -->|"No"| NRC22["NRC 0x22 conditionsNotCorrect"]
  COND -->|"Yes"| ROUTE{"Service class"}
  ROUTE -->|"0x19 or 0x22"| READ["Query ECU-SY-DEM and RXSWIN DID"]
  ROUTE -->|"0x2F or 0x31"| PROXY["Send request only to safety or application SWC"]
  PROXY --> GATE["Independent gate approves"]
  GATE -->|"No"| NRC22
  GATE -->|"Yes"| POS["Positive response with safe default preserved"]
  ROUTE -->|"0x34 to 0x37"| FLASH["Forward to ECU-SY-UCM programming path"]
  READ --> POS
  FLASH --> POS
  NRC34 --> NEG["Negative response and SEv"]
  NRC22 --> NEG
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "UDS tester"
  participant SVC as "SWC-DCM-SVC"
  participant DEM as "ECU-SY-DEM"
  participant PKI as "ECU-SY-PKI"
  participant SAFE as "ECU-SY-SAFE"
  TST->>SVC: "0x19 0x02 reportDTCByStatusMask"
  SVC->>SVC: "Check auth and DID read permissions"
  SVC->>DEM: "Read DTC status mask and freeze frame"
  DEM-->>SVC: "DTC records and status bytes"
  SVC-->>TST: "Positive response with DTC data"
  TST->>SVC: "0x2F inputOutputControlByIdentifier"
  SVC->>SAFE: "Request only with standstill and voltage evidence"
  SAFE-->>SVC: "Approved or denied by independent gate"
  SVC-->>TST: "Positive response or NRC 0x22 with no direct actuator output"
  TST->>SVC: "0x22 read RXSWIN DID"
  SVC->>PKI: "Read manipulation protected RXSWIN register"
  PKI-->>SVC: "RXSWIN and status"
  SVC-->>TST: "RXSWIN positive response"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Reading" as RD
  state "Gate pending" as GAT
  state "Programming transfer" as PRG
  state "Restoring" as RST
  [*] --> IDL
  IDL --> RD: "Authenticated 0x19 or 0x22"
  RD --> IDL: "Response sent"
  IDL --> GAT: "Authenticated 0x2F or 0x31"
  GAT --> IDL: "Independent gate approved or denied"
  IDL --> PRG: "Authenticated 0x34 to 0x37 in programming session"
  PRG --> RST: "Transfer end timeout or abort"
  RST --> IDL: "0x85 01 and 0x28 01 restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `UdsService_IF`, `AuthLevel_IF`, `DemAccess_IF`, `VehicleState_IF`. Outputs: `UdsResponse_IF`, `SafetyRequest_IF`, `UcmTransfer_IF`. |
| Scheduling | Event-driven, WCET <= 2 ms *(illustrative)*; long operations respond NRC `0x78` before P2 expiry. |
| Calibration | Service/DID permission matrix, standstill/voltage thresholds, RXSWIN DID number, freeze-frame selection *(all pending OEM diagnostics authority)*. |
| Failure modes | Unauthorised DID read, actuator routine bypass, stale vehicle-state signal, Dem NVM read fault, oversized response buffer, RXSWIN manipulation. |
| DTC / UDS | Symbolic `SY_DCM_SVC_DENY`, `SY_DCM_CFG_CRC`, `SY_DCM_RESTORE_FAIL` *(illustrative)* via `ECU-SY-DEM`; UDS `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x84`, `0x85`. |
| SWE.3 / SWE.4 guards | Default-deny dispatch table, E2E-checked vehicle state, bounded response assembly, explicit request-only safety port, MISRA/CERT compliance. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| DoIP routing flood or spoofed SA | Allowlist and token bucket | Silent drop, SEv to `ECU-SY-SOC`, allowlisted P2 preserved | SEC · <= 20 ms | `SY_DCM_ROUTE_FLOOD` *(illustrative)*, `0x19` | `REQ-DCM-PERF-002` |
| Invalid `0x29` or `0x27` proof | HSM verdict and attempt counter | NRC `0x33`..`0x37`; no privilege escalation; SEv emitted | SEC · P2 | `SY_DCM_AUTH_FAIL` *(illustrative)*, `0x19` | `REQ-DCM-SEC-001` |
| Unsafe `0x2F` or `0x31` request | Standstill/voltage and independent safety gate | NRC `0x22`; no direct actuator output; safe default retained | ASIL-B(D) · <= 20 ms | `SY_DCM_SVC_DENY` *(illustrative)*, `0x19` | `REQ-DCM-SAFE-002` |
| S3 or programming timeout | Session timers | Restore `0x85 01` and `0x28 01`, close programming gate, default session | ASIL-B · <= 5 s | `SY_DCM_SESSION_TIMEOUT` *(illustrative)*, `0x19` | `REQ-DCM-FUN-003` |
| Corrupted DID/session configuration | CRC check at boot and load | Default-deny table, default session, last-known-good config | ASIL-B / SEC · one power cycle | `SY_DCM_CFG_CRC` *(illustrative)*, `0x19` | `REQ-DCM-CFG-003` |
| RXSWIN mismatch or manipulation | `ECU-SY-PKI` register integrity check | Block programming session and report regulatory evidence gap | SEC · P2 | `SY_DCM_RXSWIN_MISMATCH` *(illustrative)*, `0x19` | `REQ-DCM-DIAG-004` |

**Standards distinction (critical):** ISO 14229-1:2026 retains both `0x27` SecurityAccess (OEM-defined seed/key; hardened implementations bind key to device in HSM with TRNG nonce and HMAC-SHA256) and `0x29` Authentication (introduced in 2020; APCE/ACR, mutual authentication and DHE session-key derivation used by `0x84` SecuredDataTransmission). `0x29` is preferred for OTA and remote diagnostics; `0x27` remains a fielded legacy workshop fallback. DoIP base transport is not authentication: TLS on TCP 3496 and DoIP entity firewall are optional features in ISO 13400-2:2025, and `0xE0` secured routing activation with Further action `0x10` requires OEM/CSMS activation.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| Authentication profile | `0x29` where supported + hardened `0x27` fallback | `0x29` APCE with DHE + `0x84` preferred | `0x29` APCE + CRL refresh | Pending CSMS freeze |
| DoIP TLS and `0xE0` secured routing | Optional *(assumption)* | Mandatory *(assumption)* | Mandatory for fleet tools | Pending OEM policy |
| P2 / P2* / S3 timers | 50 ms / 5000 ms / 5000 ms defaults | Same | Same | Verify against licensed ISO 14229-2 |
| Token bucket burst and refill | Pending TARA | Pending TARA | Pending TARA | Open |
| DID/RID and DTC numeric map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |
| RXSWIN DID and approval register | Pending UN R156 01-series register | Pending register | Pending register | Open; in force 2026-06-04 |
| Session and configuration NVM layout | CRC-protected | CRC-protected | CRC-protected | Pending power-cut validation |

---

## Reality Cross-Check

- **UDS `0x27` vs `0x29`:** `0x29` Authentication entered ISO 14229-1:2020 (APCE + ACR, mutual authentication, optional DHE session key for `0x84` SecuredDataTransmission) and is retained in **ISO 14229-1:2026 Edition 4**, published 2026-06-05, which cancels and replaces 2020 + Amd 1:2022; `0x27` SecurityAccess remains in the 2026 edition and dominates fielded ECUs, with ISO 15765-4 reported as deprecating `0x27` for new architectures (`https://www.iso.org/standard/87962.html`, `https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26). `0x27` does not produce a standardised session key; hardening uses HMAC-SHA256 bound to an HSM device key with TRNG nonce.
- **DoIP reality:** ISO 13400-2:2025 (Edition 3, 2025-06) defines UDP discovery 13400, TCP 13400 unsecured and TLS 3496; payload `0x0004` vehicle announcement, `0x0005`/`0x0006` routing activation request/response and `0x8001` diagnostic message. TLS and DoIP entity firewall are optional; routed DoIP alone is not authentication (`https://www.iso.org/standard/13400-2`, `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf`, accessed 2026-12-26).
- **AUTOSAR DCM/Dem/FiM:** AUTOSAR CP DCM R25-11 dispatches UDS services and queries Dem; Dem R25-11 provides debounce, event-to-DTC mapping, freeze frame and NvM persistence; FiM inhibits functions on confirmed faults (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf`, accessed 2026-12-26). Native `0x29` support entered AUTOSAR CP 4.4.0 and AP.
- **Regulatory grounding:** UN R155 [2025/5] Annex 5 threats 18.3 (OBD dongle), 20.5 (diagnostic data changes) and 21.1 (log manipulation) drive diagnostic authorisation (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26). UN R156 01 series (in force 2026-06-04) adds `7.1.1.3` dedicated RXSWIN per UN Regulation X approval and `7.2.1.2` RXSWIN readability via OBD/DoIP (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, referenced from D8 web-evidence, accessed 2026-12-26).
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-DCM` as `DERIVED` with `SHARED` placement; DCM is a distributed AUTOSAR module, not a single physical box. `0x85 02` and `0x28` are UDS session controls, whereas AUTOSAR UCM activation/rollback is driven by State Management `PrepareUpdate`/`VerifyUpdate`/`PrepareRollback`; both coexist but are distinct mechanisms.
- **Unresolved gaps:** numeric DTC/DID/RID allocation, RXSWIN register contents, exact TLS/`0xE0` profile per variant, HARA/DFA evidence for `ASIL-B(D)`, power/current measurements and concurrency limits remain open. All numeric figures not directly attributed above are *(illustrative)* or *(assumption)*.

- **Vehicle-level failure-point handoff (`VLP-019`, `VLP-020` (P0-7 / P1-4)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), `0x29`/`0x27` authorisation gate and timed restoration of suppressed communication must be proven against diagnostic shutdown traps and unauthenticated routing activation *(residual vehicle-level proof item)*.
## References

1. ISO 14229-1:2026 — Road vehicles, unified diagnostic services (UDS), Part 1: Application layer, Edition 4 (published 2026-06-05; `0x10`, `0x19`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x84`, `0x85`, `0x86`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
2. ISO 14229-1:2020 — Edition 3 introducing `0x29` Authentication (APCE/ACR) — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
3. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`), hardened HMAC-SHA256 fallback, APCE/DHE session key for `0x84` — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
4. ISO 14229-1:2026 edition change analysis — <https://diadrom.com/insights/iso-14229-1-2026-what-changed> — accessed 2026-12-26.
5. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), Part 2: optional TLS on TCP 3496 and DoIP firewall — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
6. DoIP ISO 13400 explained (ports, routing activation, `0xE0` secured routing) — <https://diadrom.com/insights/doip-iso-13400> — accessed 2026-12-26.
7. AUTOSAR CP R25-11 — Specification of Diagnostic Communication Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
8. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (`DoIPTesterSA` allowlist, `0xE0` secured routing activation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
9. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
10. AUTOSAR CP R25-11 — Specification of Function Inhibition Manager (FiM) — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf> — accessed 2026-12-26.
11. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 18.3 / 20.5 / 21.1 — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
12. UNECE proposal ECE/TRANS/WP.29/2025/142 — 01 series amendments to UN Regulation No. 156 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`) — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
13. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
14. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
15. UDS timing fundamentals (P2, P2*, S3 defaults) — <https://udssimulator.com/docs/learn/fundamentals> — accessed 2026-12-26.
