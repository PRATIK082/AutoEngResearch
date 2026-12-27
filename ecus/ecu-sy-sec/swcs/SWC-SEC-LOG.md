# SWC-SEC-LOG

**Parent ECU:** `ECU-SY-SEC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-sec.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-sec.md).

### 6.3 `SWC-SEC-LOG` — Incident Logging & CSMS/SIEM Reporting

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph SRC["Event sources"]
    IDS["Alerts from SWC-SEC-IDS"]
    FW["SEvs from SWC-SEC-FW"]
    DEM["Dem and EDR status"]
    CLK["StbM sync status"]
    PKI["ECU-SY-PKI certificate status"]
  end
  subgraph ENG["SWC-SEC-LOG internals"]
    TRI["Severity triage and deduplication"]
    ENR["Integrity tag and timestamp stamping"]
    RING["Bounded NVM event ring"]
    Q["Store and forward queue"]
  end
  subgraph OUT["Reporting paths"]
    SOC["ECU-SY-SOC mTLS upload"]
    DID["Secured UDS DID readout"]
    EDRREQ["Forensic latch request to ECU-SY-EDR"]
  end
  IDS --> TRI
  FW --> TRI
  DEM --> TRI
  CLK --> ENR
  PKI --> Q
  TRI --> ENR
  ENR --> RING
  RING --> Q
  Q --> SOC
  RING --> DID
  TRI --> EDRREQ
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  EV["Security event received"] --> DUP["Duplicate within suppression window"]
  DUP -->|"Yes"| AGG["Aggregate counter on existing event"]
  DUP -->|"No"| SYNC["StbM time sync valid"]
  SYNC -->|"No"| MARK["Stamp sync false and monotonic sequence"]
  SYNC -->|"Yes"| MARK
  MARK --> SEV["Assign severity and event schema code"]
  SEV --> HASH["Compute CRC integrity tag"]
  HASH --> RING["Atomic write to bounded NVM ring"]
  RING --> WRITE{"Write verified"}
  WRITE -->|"No"| FALL["Flag SY_SEC_LOG_NVM and retain last known good record"]
  WRITE -->|"Yes"| HIGH{"High severity"}
  HIGH -->|"Yes"| LATCH["Request forensic latch from ECU-SY-EDR"]
  HIGH -->|"No"| QUEUE["Enqueue for ECU-SY-SOC store and forward"]
  LATCH --> QUEUE
  FALL --> QUEUE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant IDS as "SWC-SEC-IDS"
  participant FW as "SWC-SEC-FW"
  participant LOG as "SWC-SEC-LOG"
  participant EDR as "ECU-SY-EDR"
  participant SOC as "ECU-SY-SOC"
  participant DEM as "ECU-SY-DEM"
  IDS->>LOG: "High severity alert with zone rule ID"
  FW->>LOG: "Firewall SEv and violation counters"
  LOG->>LOG: "Stamp StbM time sync status and integrity tag"
  LOG->>EDR: "Forensic latch request only"
  EDR-->>LOG: "Latch acknowledged or storage degraded"
  LOG->>SOC: "Timestamped event record for mTLS upload"
  alt "Backend link available"
    SOC-->>LOG: "Upload acknowledgement"
    LOG->>LOG: "Mark event delivered and release queue slot"
  else "Link loss or certificate revoked"
    SOC-->>LOG: "Deferred with reason code"
    LOG->>DEM: "Report SY_SOC_TLS_FAIL equivalent queue warning"
    LOG->>LOG: "Retain bounded queue for store and forward"
  end
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDLE
  state "Recording" as REC
  state "Forwarding" as FWD
  state "Backpressured" as BP
  state "Degraded evidence" as DEG
  [*] --> IDLE
  IDLE --> REC: "Security event or SEv received"
  REC --> FWD: "Integrity tagged record committed"
  REC --> DEG: "NVM write verification failure"
  FWD --> IDLE: "Queue empty and all records acknowledged"
  FWD --> BP: "Queue at calibrated high watermark"
  BP --> FWD: "Acknowledgement frees queue slots"
  DEG --> REC: "Last known good ring recovered"
  BP --> DEG: "Queue overflow drops lowest severity event"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `Alert_IF`, `SEv_IF`, `StbM_Sync_IF`, `CertStatus_IF`. Outputs: `SOCUpload_IF`, `SecuredDID_IF`, `ForensicLatchRequest_IF`, `DemReport_IF`. |
| Scheduling | `IncidentReport_Run` event-driven on alert plus 1000 ms flush *(illustrative)*, bounded enqueue <= 50 us *(illustrative)*, NVM writes deferred from packet path. |
| Calibration | Ring capacity *(illustrative: 8 MiB)*, deduplication window, high severity threshold, queue high watermark, retention duration and SIEM event schema *(all illustrative/assumption pending CSMS/SIEM agreement)*. |
| Failure modes | NVM write failure, StbM unsynchronised timestamp, queue overflow, backend link loss, expired or revoked certificate, forensic latch denial. |
| DTC / UDS | Symbolic `SY_SEC_LOG_NVM`, `SY_SEC_LOG_QOVF`, `SY_SEC_LOG_TS_UNSYNC` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; read-only DID exposed only in `0x29` authenticated session. |
| SWE.3 / SWE.4 guards | Static event record struct, fixed-size ring with bounded loops, CRC tag verified on read, atomic head/tail update with last-known-good fallback, priority-based drop policy, Dem report on every storage fault. |

---

## 7. End-to-End Attack-to-Response Traceability

```mermaid
sequenceDiagram
  participant ATK as "Adversary on diagnostic Ethernet"
  participant FW as "SWC-SEC-FW"
  participant IDS as "SWC-SEC-IDS"
  participant LOG as "SWC-SEC-LOG"
  participant SAFE as "ECU-SY-SAFE"
  participant SOC as "ECU-SY-SOC"
  ATK->>FW: "DoIP routing activation flood with spoofed source"
  FW->>FW: "Stateless and stateful ACL plus token bucket drop"
  FW->>IDS: "Emit deny and no-match SEvs"
  IDS->>IDS: "Score exceeds threshold and debounce completes"
  IDS->>FW: "Activate pre-defined restrictive rule"
  IDS->>SAFE: "Request zone quarantine only"
  SAFE-->>IDS: "Safety allowlist and inhibit unchanged"
  IDS->>LOG: "High severity timestamped event"
  LOG->>LOG: "Atomic ring write with integrity tag"
  LOG->>SOC: "Store and forward event handoff"
  SOC->>SOC: "Certificate pinned mTLS upload to CSMS SIEM"
```

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| Spoofed SecOC MAC | Verify-attempt threshold | Drop PDU, emit SEv, key health check via HSM | SEC · <= 20 ms *(illustrative)* | `SY_SEC_SECOC_FLOOD` *(illustrative)*, `0x19` | `REQ-SECSW-SEC-001` |
| MACsec replay or SAK mismatch | Packet-number and SecTAG check | Drop frame, require segment re-key | SEC · <= 20 ms *(illustrative)* | `SY_SEC_MACSEC_REPLAY` *(illustrative)*, `0x19` | `REQ-SECSW-SEC-002` |
| Ruleset CRC / signature fault | Boot-time and periodic HSM check | Last known good signed ruleset, deny-by-default external | ASIL-B(D) · <= 60 ms *(illustrative)* | `SY_SEC_FW_RULECRC`, `SY_SEC_IDS_SELFFAULT` *(illustrative)*, `0x19` | `REQ-SECSW-SAFE-002` |
| Sensor tap loss | Liveness counter watchdog | Degraded IDS, firewall still enforcing signed rules | SEC · <= 100 ms *(illustrative)* | `SY_SEC_TAP_LOSS` *(illustrative)*, `0x19` | `REQ-SECSW-FUN-001` |
| Event ring or NVM write fault | CRC verify on commit | Last known good record, flag evidence degradation to Dem and VHM | SEC · P2 | `SY_SEC_LOG_NVM` *(illustrative)*, `0x19` | `REQ-SECSW-ENV-003` |

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| IDS ruleset count *(illustrative)* | Reduced set *(assumption)* | Full set *(assumption)* | Fleet set *(assumption)* | Pending TARA freeze |
| Token-bucket burst and refill *(illustrative)* | Pending TARA | Pending TARA | Pending TARA | Open |
| Anomaly threshold and debounce *(illustrative)* | Pending fleet baseline | Pending fleet baseline | Pending fleet baseline | Open |
| SecOC verify-attempt threshold | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Pending OEM SecOC parameter | Open |
| MACsec replay window and SAK rotation | Pending switch silicon selection | Pending switch silicon selection | Pending switch silicon selection | Open |
| Event ring size and retention *(illustrative)* | 8 MiB / pending policy | 8 MiB / pending policy | 8 MiB / pending policy | Open |
| DFC/DTC numeric allocation and DID/RID map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **UN R155 [2025/5] (consolidated, Supplement 3 in force 10 January 2025):** paragraph 7.3.7 requires vehicle measures to detect and prevent cyber-attacks, support manufacturer monitoring, and provide data forensic capability; paragraph 7.2.2.4 requires continual post-registration monitoring from vehicle data and logs while respecting privacy and consent; paragraph 7.3.8 requires cryptographic modules in line with consensus standards. `SWC-SEC-IDS`, `SWC-SEC-FW` and `SWC-SEC-LOG` map directly to these obligations, but the regulation does not mandate a specific in-vehicle ECU topology — hence the virtualised `HPC-CENTRAL` realisation is an architectural *(assumption)* consistent with the canonical catalogue.
- **ISO/SAE 21434:2021 (Edition 1, 2021-08):** Clause 15 defines TARA (damage scenarios, attack feasibility, impact and risk treatment), Clause 4 promotes defence in depth, and Clauses 8 and 13 address continual cybersecurity activities and incident response. The standard explicitly does not prescribe specific technologies; SecOC, MACsec and firewall ACLs are the chosen treatment of TARA-derived risks, not standard mandates.
- **AUTOSAR SecOC and Firewall:** the SecOC specification (Document ID 654, R25-11) integrates at `PduR` with CSM/HSM and adds Authenticator plus optional Freshness Value to an Authentic I-PDU; the SecOC Protocol (Document ID 969) requires the authenticator to be generated before the freshness counter is incremented, and discards a PDU when `SecOCAuthenticationVerifyAttempts` is reached. The Firewall RS (Document ID 1062) defines stateless, stateful and deep packet inspection, allowlist/blocklist with configurable default action, rate limiting, vehicle-state-dependent rule activation, runtime (de-)activation of pre-defined rules only, and security event reporting to `IdsM` for SOC correlation. These exactly ground the `SWC-SEC-FW` and `SWC-SEC-IDS` contracts.
- **IEEE 802.1AE-2018 MACsec:** specifies connectionless user-data confidentiality, frame data integrity and data origin authenticity transparent to MAC clients; key agreement is handled by MKA under IEEE 802.1X. Because MACsec is Layer-2 hop-by-hop, the gateway terminates and re-originates secure channels segment by segment; `ECU-SY-SEC` supervises each segment rather than assuming one end-to-end tunnel.
- **Contradictions and deployment reality:** the 153-ID catalogue marks `ECU-SY-SEC` as `DERIVED` with a single `SWC-SY-IDS`; production practice frequently places stateless filtering in switches and host firewalls in ZCUs, so this dossier expands the canonical ID into a three-SWC orchestrating vECU with distributed sensors and request-only actuators. ISO 13400-2:2025 makes DoIP TLS optional, so certificate-pinned mTLS upload via `ECU-SY-SOC` remains an explicit *(assumption)* to be confirmed at vehicle type level.
- **Unresolved gaps:** OEM HARA/TARA, CSMS/SUMS certification evidence, switch silicon MACsec offload capacity, SecOC freshness synchronisation, exact FTTI/WCET/power budgets, numeric DTC/DID/RID allocation, ruleset calibration and SIEM event schema are open. Every numeric value in this dossier not directly attributed to a cited standard is *(illustrative)* or *(assumption)*.

## References

1. UN Regulation No. 155 [2025/5] — Uniform provisions concerning the approval of vehicles with regard to cyber security and CSMS, consolidated incorporating Supplement 3, entry into force 10 January 2025, EUR-Lex — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
2. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering, Edition 1 2021-08 — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
3. AUTOSAR CP R25-11 — Specification of Secure Onboard Communication, Document ID 654 — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
4. AUTOSAR FO R25-11 — Specification of Secure Onboard Communication Protocol, Document ID 969 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR FO R25-11 — Requirements on Firewall, Document ID 1062 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_Firewall.pdf> — accessed 2026-12-26.
6. AUTOSAR AP R25-11 — Specification of Firewall for Adaptive Platform, Document ID 1063 — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Firewall.pdf> — accessed 2026-12-26.
7. IEEE Std 802.1AE-2018 — IEEE Standard for Local and metropolitan area networks, Media Access Control Security (MACsec), published 2018-12-26 — <https://standards.ieee.org/ieee/802.1AE/7154/> — accessed 2026-12-26.
8. IEEE 802.1AE overview — MACsec, MKA and SAK key agreement — <https://1.ieee802.org/security/802-1ae/> — accessed 2026-12-26.
9. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, coexistence criteria and dependent failure analysis — <https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf> — accessed 2026-12-26.
10. ISO 14229-1:2020 — Unified diagnostic services, application layer (including `0x29` Authentication) — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
11. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol, optional TLS and firewall capabilities — <https://iso.org/standard/13400-2> — accessed 2026-12-26.
