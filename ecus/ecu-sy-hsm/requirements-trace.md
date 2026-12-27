# ECU-SY-HSM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

## 3. Mandatory Requirement Catalogue (8 Types, 26 Rows)

All numeric thresholds, timers, capacities and budgets are *(illustrative)* or *(assumption)* unless directly attributable to a cited standard in `## References`. DTC labels are symbolic placeholders pending OEM diagnostics authority allocation.

### 3.1 Functional Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-FUN-001` | `ECU-SY-HSM` shall verify boot and update image signatures and monotonic anti-rollback counters via HSM-backed public keys before host core release or slot activation. | `SYS.2` / `ECU-SY-HSM`, `ECU-SY-BOOT` · `REQ-SY-FUN-001` | SEC / ASIL-B(D) context · P1 | `ATP-HSM-001`, `ITP-HSM-002` | `UC-HSM-001` |
| `REQ-HSM-FUN-002` | `SWC-HSM-CRYPTO` shall provide sign, verify, MAC, AEAD and key-derivation primitives through non-exportable handles for `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-SEC` and `ECU-SY-UCM`. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-IF-004` | SEC · P1 | `ITP-HSM-003`, `UTP-HSM-001` | `UC-HSM-003`, `UC-HSM-004` |
| `REQ-HSM-FUN-003` | `SWC-HSM-KEYMGR` shall manage the four-tier in-HSM key hierarchy (Tier 0 device root → Tier 1 KEK → Tier 2 domain/slot working keys → Tier 3 ephemeral session keys), including provisioning, sealing, scheduled rotation and revocation, without exporting private or symmetric key bytes. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-SEC-003` | SEC · P1 | `ATP-HSM-003`, `ITP-HSM-003` | `UC-HSM-005` |
| `REQ-HSM-FUN-004` | `SWC-HSM-ATTEST` shall produce signed device-attestation quotes over measured boot state, key-rotation counter and timestamp sync status on authenticated request. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-SEC-004` | SEC · P2 | `ATP-HSM-004` | `UC-HSM-006` |

### 3.2 Performance and Timing Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-PERF-001` | Boot-image signature verification shall complete within *(illustrative: <= 500 ms total boot trust chain; ECDSA P-256 verify typically < 50 ms)* so `ATP-SY-001` timing bounds hold. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-PERF-002` | ASIL-B(D) context · P1 | `ITP-HSM-002`, HIL boot bench | `UC-HSM-001` |
| `REQ-HSM-PERF-002` | SecOC MAC verify/generate shall complete within *(illustrative: <= 100 us per CAN FD PDU; AES-128 CMAC >= 25 MBytes/s class throughput)* without adding jitter to safety heartbeats. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-PERF-004` | SEC · P1 | `ITP-HSM-004`, bus load bench | `UC-HSM-004` |
| `REQ-HSM-PERF-003` | `0x29` APCE challenge-response and key derivation shall finish within UDS P2/P2* budgets *(illustrative: P2 <= 50 ms, P2* <= 5000 ms after NRC `0x78`)* with non-blocking queueing under concurrent requests. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-PERF-003` | SEC · P2 | `ITP-HSM-005`, UDS tester | `UC-HSM-003` |

### 3.3 Safety Requirements (ISO 26262)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-SAFE-001` | Freedom from interference: HSM faults, crypto queue saturation or counter exhaustion shall never assert an actuator output, corrupt safety-plane state or delay `ECU-SY-SAFE` heartbeat supervision. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-HSM-002`, `ITP-HSM-006` | `UC-HSM-001`, `UC-HSM-004` |
| `REQ-HSM-SAFE-002` | On HSM self-test failure, TRNG health failure or key-slot CRC fault, the host shall fail closed on new crypto operations and retain the last known-good signed active slot; boot/inhibit authority remains with `ECU-SY-SAFE`. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-SAFE-003` | ASIL-B(D) · P1 | `ATP-HSM-005`, `UTP-HSM-002` | `UC-HSM-001` |
| `REQ-HSM-SAFE-003` | Dependent failure analysis shall cover shared power, clock, reset, NVM and bus bridge between `ECU-SY-HSM` and `ECU-SY-SAFE`, with retained hardware metric target at the parent ASIL per ISO 26262-9 Clause 5 Table 1 *(illustrative decomposition; pending HARA/DFA)*. | `HAZ` / `ECU-SY-HSM` · `REQ-SY-SAFE-004` | ASIL-B(D) · P1 | `STP-HSM-002`, DFA review | `UC-HSM-001` |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-SEC-001` | Private keys, KEKs and symmetric working keys shall be generated or imported inside HSM secure storage with non-exportable handles; bus bridge firewall shall deny non-HSM master access to key NVM (UN R155 Annex 5 threat 19.3). | `SYS.1` / `ECU-SY-HSM` · `REQ-SY-SEC-001` | SEC · P1 | `ATP-HSM-002`, silicon probe | `UC-HSM-005` |
| `REQ-HSM-SEC-002` | Monotonic anti-rollback counters shall be stored in HSM NVM, atomically incremented on activation or rotation, and reject any image or key with a lower counter (UN R155 Annex 5 threat 12.4). | `SYS.1` / `ECU-SY-HSM` · `REQ-SY-SEC-001` | SEC · P1 | `ATP-SY-001`, `UTP-HSM-001` | `UC-HSM-002` |
| `REQ-HSM-SEC-003` | Key-rotation policy shall bind key validity to certificate validity and usage counter, with TRNG-sourced nonces and at least *(illustrative: 128-bit)* symmetric or 256-bit elliptic keys; revoked or expired keys shall be blocked (threat 26.1). | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-SEC-003` | SEC · P1 | `ATP-SY-010`, `ITP-HSM-003` | `UC-HSM-005` |
| `REQ-HSM-SEC-004` | Debug and manufacturing test interfaces shall be permanently closed after production provisioning; development keys and certificates shall not be present on production parts (threat 28.2). | `HWE` / `ECU-SY-HSM` · `REQ-SY-SEC-003` | SEC · P1 | `ITP-HSM-001`, provisioning audit | `UC-HSM-005` |
| `REQ-HSM-SEC-005` | TRNG health testing and firmware integrity check shall gate cryptographic service release; a failed TRNG shall block signature generation and attestation rather than fall back to a software PRNG. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-SEC-004` | SEC · P1 | `UTP-HSM-002`, `ATP-HSM-005` | `UC-HSM-006` |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-DIAG-001` | `ECU-SY-HSM` shall report symbolic DFC/DTC placeholders *(illustrative: `SY_HSM_KEYCRC`, `SY_HSM_CNTR_REGRESS`, `SY_HSM_TRNG_FAIL`, `SY_HSM_ROT_REJECT`)* with freeze-frame of key ID, counter and StbM sync status through `ECU-SY-DEM`. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-DIAG-004` | SEC · P1 | `ITP-HSM-005`, Dem maturity test | `UC-HSM-005`, `UC-HSM-006` |
| `REQ-HSM-DIAG-002` | HSM health DID and attestation routine readout shall be accessible only via `ECU-SY-DCM` in a secured session with `0x29` Authentication preferred over `0x27`; denial returns NRC `0x33` or `0x34` and never reveals key material. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-SY-008`, negative UDS suite | `UC-HSM-003`, `UC-HSM-006` |
| `REQ-HSM-DIAG-003` | Key reprovisioning routine shall require `0x29` APCE with DHE session key (`0x84` SecuredDataTransmission) or explicit manufacturing authorisation, plus standstill and voltage gates. | `SWE.1` / `ECU-SY-HSM` · `REQ-SY-DIAG-001` | SEC · P1 | `ATP-HSM-003`, UDS tester | `UC-HSM-005` |

### 3.6 Configuration and Variant Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-CFG-001` | Key slots, SecOC key groups, MACsec SAK profiles and counter assignments shall be selected per variant superset `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` and bound to VIN and type-approval identity. | `DOM` / `ECU-SY-HSM` · `REQ-SY-CFG-001` | SEC · P1 | `ATP-SY-012`, variant matrix | `UC-HSM-005` |
| `REQ-HSM-CFG-002` | Key-rotation interval, grace window, counter width and authentication algorithm profile shall be CRC-protected calibrated constants with last-known-good fallback; no interval is mandated by ISO/SAE 21434 or UN R155 *(assumption)*. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-CFG-004` | SEC · P2 | `ITP-HSM-006`, NVM corruption test | `UC-HSM-005` |
| `REQ-HSM-CFG-003` | Secure boot anchor public key hash shall be fused or sealed at production and immutable thereafter; field rotation shall update only subordinate verification keys through signed CSMS orders. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-CFG-002` | SEC · P1 | `ATP-HSM-002`, provisioning audit | `UC-HSM-001`, `UC-HSM-005` |

### 3.7 Interface Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-IF-001` | `ECU-SY-HSM` shall expose a PKCS#11-like internal API for sign/verify, MAC/AEAD, key derivation, handle lifecycle, TRNG and monotonic counter operations over an authenticated internal channel; no private key bytes cross the API. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-IF-004` | SEC · P1 | `ITP-SY-003`, `ITP-HSM-003` | `UC-HSM-001`..`006` |
| `REQ-HSM-IF-002` | AUTOSAR CP CSM/CryIf/Crypto and AP crypto provider bindings shall map handle IDs, algorithm IDs and key usage flags with deterministic error codes (`CRYPTO_E_KEY_NOT_VALID`, `CRYPTO_E_COUNTER_OVERFLOW`, equivalent AP errors). | `SWE.2` / `ECU-SY-HSM` · `REQ-SY-IF-004` | SEC · P2 | `ITP-HSM-003`, `UTP-HSM-001` | `UC-HSM-003`, `UC-HSM-004` |
| `REQ-HSM-IF-003` | HSM shall publish measurement and counter status to `ECU-SY-BOOT`, `ECU-SY-PKI` and `ECU-SY-SEC` with E2E-protected CRC/counter; `ECU-SY-SAFE` receives read-only status without HSM-to-safety write authority. | `SYS.2` / `ECU-SY-HSM` · `REQ-SY-IF-001` | ASIL-B(D) · P1 | `ITP-SY-002`, `ITP-HSM-006` | `UC-HSM-001` |

### 3.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | Level / Trace | ASIL / Priority | Verification | Linked scenarios |
|---|---|---|---|---|---|
| `REQ-HSM-ENV-001` | HSM hosting hardware shall meet UN R10 EMC and ISO 16750 / LV 124 transient, load-dump and temperature requirements without resetting `ECU-SY-SAFE` or `ECU-SY-EDR`. | `HWE` / `ECU-SY-HSM` · `REQ-SY-ENV-001` | ASIL-B(D) · P1 | `ITP-HSM-001`, EMC bench | `UC-HSM-001` |
| `REQ-HSM-ENV-002` | Active and sleep power shall remain within *(illustrative: 0.2-0.8 W active, <= 0.1 mW key-retention sleep)*; thermal throttling shall not permit key export or counter bypass. | `HWE` / `ECU-SY-HSM` · `REQ-SY-ENV-003` | SEC · P2 | `ATP-HSM-005`, thermal bench | `UC-HSM-003` |
| `REQ-HSM-ENV-003` | Key NVM, monotonic counters and sealed configuration shall survive power-loss during write through CRC-checked atomic updates and last-known-good fallback. | `HWE` / `ECU-SY-HSM` · `REQ-SY-ENV-004` | SEC · P1 | `ITP-SY-006`, power-cut rig | `UC-HSM-002`, `UC-HSM-005` |

---
