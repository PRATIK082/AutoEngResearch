# ECU-SY-SOC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-soc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-soc.md).

## 3. Mandatory Requirements (8 Types, 17 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-FUN-001` | `ECU-SY-SOC` shall aggregate qualified security events from `IdsM`/`IdsR`, SecOC, firewall, UDS and SOME/IP sensors, including `SEV_SECOC_MAC_VERIFICATION_FAILED` (44) and `SEV_SECOC_FRESHNESS_NOT_OK` (45), preserving the 8-byte IDS Event Frame, optional timestamp, context data and authenticator with a monotonic sequence. | `SWE.1` / AUTOSAR FO RS IDS | SEC · P1 | `ATP-SOC-001`, QSEv conformance capture from IdsM bench | `UC-SOC-001` |
| `REQ-SOC-FUN-002` | The reporter shall upload timestamped evidence to the OEM SIEM over certificate-pinned TLS 1.3 mTLS and advance the durable queue cursor only on authenticated acknowledgement, supporting forensic analysis per UN R155 `7.2.2.2` and ISO/SAE 21434 Clause 13. | `SYS.2` / `REQ-SY-SEC-004` | SEC · P1 | `ATP-SOC-002`, mTLS proxy and SIEM emulator | `UC-SOC-002` |
| `REQ-SOC-FUN-003` | On link loss or certificate expiry the reporter shall retain events locally in a bounded authenticated store-and-forward queue with priority-based overflow, preserving tamper/intrusion evidence over low-priority health events. | `SYS.2` / UN R155 Annex 5 threat 21.1 | SEC · P1 | `ATP-SOC-003`, link outage and overflow injection | `UC-SOC-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-PERF-001` | QSEv ingestion-to-enqueue latency shall be `<= 100 ms` p99 *(illustrative)* and each individual QSEv shall respect the AUTOSAR recommended `16 kByte` maximum *(sourced recommendation)*; ingestion shall not add measurable latency to safety heartbeat paths. | `SWE.1` / AUTOSAR FO PRS IDS | SEC · P2 | `ITP-SOC-002`, load and latency trace with concurrent safety traffic | `UC-SOC-001` |
| `REQ-SOC-PERF-002` | Offline queue shall retain at least *(illustrative: 7 days of nominal event volume within a 16 MByte bounded partition)*; upload retry backoff *(illustrative: 5 s to 300 s)* shall avoid SIEM flooding while meeting UN R155 reasonable-time response expectations. | `SYS.2` / UN R155 `7.2.2.3` | SEC · P2 | `ATP-SOC-003`, multi-day outage simulation | `UC-SOC-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-SAFE-001` | `ECU-SY-SOC` shall have no direct actuator output, no OTA activation authority and no write access to `ECU-SY-SAFE` or locked `ECU-SY-EDR` evidence; link loss, queue overflow or certificate expiry shall not inhibit a safe stop. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | QM / SEC · P1 | `STP-SOC-003`, DFA and FFI bench with safety-fault injection | `UC-SOC-003` |
| `REQ-SOC-SAFE-002` | Shared HPC supply, clock and NVM resources with `ECU-SY-OTA` and `ECU-SY-VHM` shall be governed by dependent failure analysis; a security-event storm shall not starve safety heartbeats or OTA rollback supervision. | `SYS.2` / `REQ-SY-SAFE-004` | QM / SEC · P1 | `ITP-SOC-004`, event-storm resource contention test | `UC-SOC-001`, `UC-SOC-003` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-SEC-001` | SIEM transport shall use certificate-pinned TLS 1.3 mTLS with identity and revocation status supplied by `ECU-SY-PKI`; queued evidence shall be CRC/MAC protected with a monotonic, non-rollbackable sequence so unauthorised deletion or manipulation is detectable (UN R155 Annex 5 threat 21.1, ITU-T X.1380). | `SYS.2` / `REQ-SY-SEC-002`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-SOC-004`, MITM, downgrade and queue-tamper negative suite | `UC-SOC-002`, `UC-SOC-003` |
| `REQ-SOC-SEC-002` | Upload shall respect privacy and consent (UN R155 `7.2.2.4`) with auditable redaction of out-of-scope personal context before transmission; no private key material shall leave `ECU-SY-HSM`. | `SYS.1` / UN R155 `7.2.2.4` | SEC · P1 | `ATP-SOC-005`, redaction audit and key-isolation check | `UC-SOC-004` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-DIAG-001` | Read-only upload status, queue depth, last-acknowledgement timestamp and certificate validity shall be readable through named DIDs via `ECU-SY-DCM` using `0x10` + `0x29` Authentication (APCE/ACR; `0x27` SecurityAccess fallback for legacy tools) over DoIP ISO 13400-2:2025. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SOC-006`, UDS/DoIP positive and negative suite | `UC-SOC-005` |
| `REQ-SOC-DIAG-002` | Any `0x2E`/`0x2F` write, `0x14` clear or `0x11` reset attempting to erase queued evidence shall return NRC `0x33`/`0x34`; health DTC `SY_SOC_TLS_FAIL` *(illustrative)*, `SY_SOC_QUEUE_OVERFLOW` *(illustrative)* and receiver `U0140-87` (FTB `0x87`) shall be readable via `0x19` without suppressing security evidence. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SOC-006`, destructive-service rejection and DTC read | `UC-SOC-003`, `UC-SOC-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-CFG-001` | SIEM endpoint, certificate pin, QSEv priority map, consent policy, redaction rules and queue bounds shall be CRC-protected variant calibration with last-known-good fallback; reduced fleet logging for `VAR-CVAN-001` is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | SEC · P1 | `ATP-SOC-007`, variant matrix and NVM CRC corruption test | `UC-SOC-003`, `UC-SOC-004` |
| `REQ-SOC-CFG-002` | DoIP TLS on port 3496 is an **optional** ISO 13400-2:2025 feature; activation of secured routing and SIEM TLS pinning is an *(assumption)* to be confirmed per vehicle type approval. | `SYS.2` / ISO 13400-2:2025 | SEC · P2 | `ATP-SOC-007`, secured vs unsecured routing-activation conformance | `UC-SOC-002`, `UC-SOC-005` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-IF-001` | QSEv ingress from `ECU-SY-SEC` and zone IDS sensors shall use SOME/IP with E2E CRC/counter/DataID and, where configured, SecOC MAC/freshness or MACsec point-to-point protection (IEEE 802.1AE); replayed or MAC-failed events shall be rejected with a local health event. | `SYS.2` / `REQ-SY-IF-001` | SEC · P1 | `ITP-SOC-002`, replay and freshness fault injection | `UC-SOC-001` |
| `REQ-SOC-IF-002` | Time and identity dependencies shall be sourced from `StbM`/gPTP (IEEE 802.1AS) and `ECU-SY-PKI`; health status shall be published to `ECU-SY-DEM` and `ECU-SY-VHM` over SOME/IP with E2E protection. | `SYS.2` / `REQ-SY-IF-002` | SEC · P2 | `ITP-SOC-003`, timebase loss and certificate revocation test | `UC-SOC-002`, `UC-SOC-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-SOC-ENV-001` | The HPC partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements; upload activity shall stay within the `HPC-CENTRAL` power *(illustrative: 2-4 W base share)* and thermal *(illustrative: 105 degC junction)* envelope. | `HWE` / `REQ-SY-ENV-001` | QM / SEC · P2 | `ATP-SOC-008`, EMC and thermal-chamber upload run | `UC-SOC-002` |
| `REQ-SOC-ENV-002` | Queue entries, sequence counter and durable cursor shall survive power loss through CRC-checked atomic double-buffered NVM updates with last-known-good fallback; `ECU-SY-SAFE` remains on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-SY-ENV-004` | SEC · P1 | `ITP-SOC-005`, power-cut-at-write integration rig | `UC-SOC-003` |

---
