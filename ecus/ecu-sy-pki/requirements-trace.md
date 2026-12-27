# ECU-SY-PKI Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

## 3. Mandatory Requirements (8 Types, 18 Rows)

All rows inherit the [D8 domain requirement catalogue](../domains/08-safety-cyber-ota-diagnostics.md) as single source of truth; ECU-local IDs refine rather than renumber canonical IDs. Unsourced numeric values are explicitly marked *(illustrative)* or *(assumption)*.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-FUN-001` | `ECU-SY-PKI` shall generate CSRs inside `ECU-SY-HSM` with non-exportable private keys and install X.509 or CVC certificate chains bound to VIN, host identity and type-approval identity (AUTOSAR `[SRS_CryptoStack_00125]`, ISO/SAE 21434 Clauses 10/12). | `SWE.1` / `REQ-SY-SEC-003` | SEC · P1 | `ATP-PKI-001`, production-line enrolment and key-export negative test | `UC-PKI-001` |
| `REQ-PKI-FUN-002` | The manager shall validate X.509/CVC chain signatures, validity windows, key usage, revocation status and monotonic counter before publishing a positive `CertificateStatus` to `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-SOC` and `ECU-SY-DCM`. | `SYS.2` / `REQ-SY-SEC-001` | SEC · P1 | `ATP-PKI-002`, expired, revoked, tampered-chain and wrong-usage matrix | `UC-PKI-002`, `UC-PKI-005` |
| `REQ-PKI-FUN-003` | The manager shall rotate signing and TLS identity keys on key-age or compromise triggers, increment HSM monotonic counters and distribute SecOC freshness-group keys to target `ECU-SY-HSM` instances without exposing plaintext key material. | `SYS.2` / UN R155 Annex 5 12.4/19.3 | SEC · P1 | `ATP-PKI-003`, key-rotation and freshness-group continuity bench | `UC-PKI-003` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-PERF-001` | CSR-to-install shall complete within *(illustrative: 2 s)* and cached revocation check within *(illustrative: 200 ms)*; online CRL/OCSP check shall complete within *(illustrative: 2 s)* or return a defined status-unknown fail-closed verdict. | `SWE.1` / `REQ-SY-PERF-003` | SEC · P2 | `ITP-PKI-002`, HSM latency and offline-revocation trace | `UC-PKI-001`, `UC-PKI-002` |
| `REQ-PKI-PERF-002` | Key rotation shall not interrupt active `ECU-SY-SAFE` heartbeat or SecOC freshness synchronisation; overlapping validity windows *(assumption: >= 1 handshake window)* shall permit hitless rotation of at least two security associations. | `SYS.2` / MACsec/SecOC rotation reality | SEC · P1 | `ATP-PKI-003`, rotation under live secure traffic | `UC-PKI-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-SAFE-001` | `ECU-SY-PKI` shall have no direct actuator output path, no OTA activation authority and no write access to `ECU-SY-SAFE` or `ECU-SY-EDR` locked evidence; certificate expiry, revocation or clock failure shall not inhibit a safe stop. | `DOM` / `SYS.2` / ISO 26262-9 Clause 7 | QM / SEC · P1 | `STP-PKI-003`, DFA and FFI bench | `UC-PKI-005` |
| `REQ-PKI-SAFE-002` | Shared HPC supply, clock and NVM resources with OTA and SOC partitions shall be governed by dependent failure analysis; a certificate-storm or revocation-cache rebuild shall not starve safety heartbeats or rollback supervision. | `SYS.2` / `REQ-SY-SAFE-004` | QM / SEC · P1 | `ITP-PKI-004`, resource contention test | `UC-PKI-002`, `UC-PKI-005` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / UN R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-SEC-001` | Private keys shall be generated and stored exclusively inside `ECU-SY-HSM` with bus access firewall isolation; development/JTAG/debug certificates and key-export commands shall be disabled in production (UN R155 Annex 5 threats 19.3 and 28.2). | `SYS.2` / `REQ-SY-SEC-003` | SEC · P1 | `ATP-PKI-001`, debug and key-extraction negative suite | `UC-PKI-001`, `UC-PKI-005` |
| `REQ-PKI-SEC-002` | Revoked, expired, downgraded or clock-invalid identities shall fail closed and be reported with timestamped context to `ECU-SY-SOC`; key validity and rotation cadence shall counter short-key/long-validity risk (UN R155 Annex 5 threat 26.1) and provider-key compromise (12.4). | `SYS.2` / `REQ-SY-SEC-001`, `REQ-SY-SEC-003` | SEC · P1 | `ATP-PKI-002`, `ATP-PKI-004`, revocation and clock fault injection | `UC-PKI-002`, `UC-PKI-005` |
| `REQ-PKI-SEC-003` | RXSWIN integrity-validation key and per-approval signing identity shall be bound to the dedicated RXSWIN for each Regulation No. X approval (UN R156 01 `7.1.1.3`/`7.1.4`) and protected against unauthorised manipulation with traceability to the manufacturer auditable register. | `SYS.2` / UN R156 01 Annex 1 | SEC · P1 | `ATP-PKI-005`, per-approval register and manipulation audit | `UC-PKI-004` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-DIAG-001` | Read-only certificate chain status, revocation status, key-handle age and bound RXSWIN identity shall be readable via named DIDs through `ECU-SY-DCM` after `0x10` + `0x29` Authentication (APCE/ACR; `0x27` SecurityAccess fallback for legacy tooling) over DoIP ISO 13400-2:2025. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-PKI-006`, UDS/DoIP positive and negative suite | `UC-PKI-002`, `UC-PKI-004` |
| `REQ-PKI-DIAG-002` | Unauthenticated `0x2E` certificate injection or `0x2F` write shall return NRC `0x33`/`0x34`; certificate-health DTC `SY_PKI_CERT_REVOKED` *(illustrative)*, `SY_PKI_CSR_FAIL` *(illustrative)*, `SY_PKI_CLOCK_INVALID` *(illustrative)* and receiver `U0140-87` (FTB `0x87`) shall be readable via `0x19`. | `SWE.1` / `REQ-SY-DIAG-001` | SEC · P1 | `ATP-PKI-006`, destructive-service rejection and DTC read | `UC-PKI-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-CFG-001` | Trust anchors, certificate profiles, revocation source, key-validity duration, rotation cadence and per-approval RXSWIN identity mapping shall be CRC-protected variant calibration with last-known-good fallback; reduced `VAR-CVAN-001` certificate set is *(assumption)*. | `DOM` / `REQ-SY-CFG-001`, `REQ-SY-CFG-004` | SEC · P1 | `ATP-PKI-007`, variant matrix and NVM CRC corruption test | `UC-PKI-001`, `UC-PKI-004` |
| `REQ-PKI-CFG-002` | Key-validity, rotation and cache-timeout values in this dossier are *(illustrative)* or *(assumption)*; OEM PKI policy, CSMS CoC validity (maximum three years per UN R155 `6.7`) and market RXSWIN scope remain open. | `DOM` / UN R155 `6.7` | SEC · P2 | `ATP-PKI-007`, policy provenance audit | `UC-PKI-004` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-IF-001` | HSM interaction shall use a PKCS#11-like authenticated Crypto API with non-exportable key handles; X.509/CVC certificate handling shall conform to AUTOSAR CP R25-11 `[SRS_CryptoStack_00125]` and AP Crypto Stack on `HPC-CENTRAL`. | `SYS.2` / `REQ-SY-IF-002` | SEC · P1 | `ITP-PKI-002`, HSM handle and certificate-parser conformance | `UC-PKI-001`, `UC-PKI-003` |
| `REQ-PKI-IF-002` | `CertificateStatus`, `RevocationVerdict`, key-handle and SecOC freshness-group distribution shall be published over SOME/IP with E2E CRC/counter/DataID and MACsec where configured; StbM/gPTP time and `ECU-SY-HSM` health shall be consumed as validity inputs. | `SYS.2` / `REQ-SY-IF-001` | SEC · P1 | `ITP-PKI-003`, E2E fault and timebase-loss injection | `UC-PKI-002`, `UC-PKI-003` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-PKI-ENV-001` | The HSM-backed HPC partition shall meet UN R10 EMC and ISO 16750 / LV 124 transient and temperature requirements; enrolment and rotation shall stay within the `HPC-CENTRAL` power *(illustrative: 2-5 W base share)* and thermal *(illustrative: 105 degC junction)* envelope. | `HWE` / `REQ-SY-ENV-001` | QM / SEC · P2 | `ATP-PKI-008`, EMC and thermal-chamber rotation run | `UC-PKI-001`, `UC-PKI-003` |
| `REQ-PKI-ENV-002` | Certificate store, key-handle metadata, revocation cache and monotonic counters shall survive power loss via CRC-checked atomic double-buffered NVM updates with last-known-good fallback; `ECU-SY-SAFE` remains on an independent supply domain. | `HWE` / `REQ-SY-ENV-002`, `REQ-ENV-004` | SEC · P1 | `ITP-PKI-005`, power-cut-at-write integration rig | `UC-PKI-003` |

---
