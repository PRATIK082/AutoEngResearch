# ECU-SY-HSM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

# ECU-SY-HSM Deep Dossier — Hardware Security Module / Key Management ECU

**Canonical ID:** `ECU-SY-HSM` · **Canonical name:** Hardware Security Module / Key Management ECU · **Domain:** `D8` Safety, Cybersecurity, OTA, Diagnostics & Health · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Levels:** `DOM` / `SYS.1` / `HAZ` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Provenance:** `DERIVED` (canonical 153-ID catalogue; realised as an isolated HSM / secure-element partition on each `HPC-CENTRAL` and `ZCU-*` host rather than a discrete physical ECU)  
**Baseline:** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [`01d` README](../README.md) · [Canonical 153-ID catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D8 domain V-Model specification](../domains/08-safety-cyber-ota-diagnostics.md) · [D8 web-evidence reality cross-check](../web-evidence/08-safety-cyber-ota-diagnostics.md)  
**Toolchain contract:** Spec Kit + `spec-kit-v-model` v0.7.2 ID schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`), `**Status**: Approved` gates and `Implements`-directive guard. Local-only tooling is referenced in plain code, never linked.  
**Diagram standard:** Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels and no `<br/>`.

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-HSM` is the canonical **hardware trust anchor and key-management function** shared by `HPC-CENTRAL` and every `ZCU-*`. It is implemented in an isolated HSM subsystem (dedicated crypto CPU, TRNG, symmetric and public-key accelerators, protected key NVM and a bus access firewall) or a discrete secure element where the host SoC has no integrated HSM. It provides five internal services over a PKCS#11-like non-exportable handle API: (1) authenticated boot measurement and signature verification for `ECU-SY-BOOT` and `ECU-SY-UCM`; (2) signature generation/verification and certificate-bound key derivation for `ECU-SY-PKI`, `ECU-SY-SOC` and `ECU-SY-DCM` (`0x29` APCE/ACR and hardened `0x27` fallback); (3) SecOC MAC and freshness counter support plus MACsec SAK handling for `ECU-SY-SEC`; (4) monotonic anti-rollback counters for A/B slot activation and key generation; and (5) device attestation for CSMS/SUMS evidence. This realises the key-protection and anti-rollback treatments of ISO/SAE 21434:2021 Clause 10/12 and UN R155 [2025/5] Annex 5 threats 12.4 (software-provider key compromise), 19.3 (key extraction) and 26.1 (short keys with long validity).

**Central design invariant (freedom from interference):** `ECU-SY-HSM` has **no actuator path, no direct safety-state write and no authority to release or inhibit the safety island**. Its bus bridge blocks non-HSM masters from reading key NVM and monotonic counters; a fault or denial-of-service on the HSM API must leave `ECU-SY-SAFE` and `ECU-SY-EDR` operating on their independent supply and clock. Conversely, an HSM reset or counter exhaustion must never cause an unauthenticated downgrade of an active software slot: `ECU-SY-BOOT` and `ECU-SY-UCM` select the last known-good signed slot or a safe state. This maps to ISO 26262-9:2018 Clause 7 dependent failure analysis and `REQ-SY-SAFE-004`.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-HSM` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` / `ECU-SY-EDR` own hard-wired safe state | Read-only boot measurement and attestation digest; HSM never asserts safe-state I/O |
| `G2` | Zone-local edge | **Instantiated per `ZCU-*` host** for local SecOC, CAN FD diagnostics and boot verification | Handle-only crypto service to ZCU SWCs; no plaintext key export |
| `G3` | Central HPC | **Primary instance on `HPC-CENTRAL`** for V-UCM campaign signature, PKI, DoIP `0x29` and MACsec | HSM-backed sign/verify and counter increment over internal authenticated channel |
| `G4` | Shared trust / safety link | **G4 anchor** for `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-OTA`, `ECU-SY-UCM` | Monotonic counters, key handles, measurement register, sealing |
| `G5` | External / cloud interface | **Indirect only** through `ECU-SY-PKI` / `ECU-SY-SOC` | Attestation evidence and CSMS-signed rotation orders; never a direct external socket |

```mermaid
flowchart LR
  subgraph G2["G2 zone local HSM instances"]
    ZHS["ZCU HSM or secure element"]
    ZSEC["ZCU SecOC and DCM clients"]
    ZBOOT["ZCU signed boot"]
  end
  subgraph G3["G3 central HPC HSM instance"]
    CHS["HPC-CENTRAL HSM subsystem"]
    CRYPTO["SWC-HSM-CRYPTO"]
    KEYMGR["SWC-HSM-KEYMGR"]
    MONO["SWC-HSM-MONOTONIC"]
    ATTEST["SWC-HSM-ATTEST"]
  end
  subgraph G4["G4 shared trust clients"]
    PKI["ECU-SY-PKI"]
    DCM["ECU-SY-DCM"]
    SEC["ECU-SY-SEC"]
    OTA["ECU-SY-OTA and UCM"]
    BOOT["ECU-SY-BOOT"]
  end
  subgraph G5["G5 external CSMS and PKI"]
    CSMS["CSMS SUMS and CA backend"]
  end
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE"]
  end
  ZBOOT --> ZHS
  ZSEC --> ZHS
  BOOT --> CHS
  PKI --> CHS
  DCM --> CHS
  SEC --> CHS
  OTA --> CHS
  CHS --> CRYPTO
  CHS --> KEYMGR
  CHS --> MONO
  CHS --> ATTEST
  KEYMGR -. "rotation order only" .-> CSMS
  ATTEST -. "evidence via ECU-SY-SOC" .-> CSMS
  CHS -. "read only measurement" .-> SAFE
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` + `ZCU-*` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), `ECU-SY-HSM` row |
| SoC class | HSM / Secure Element per host *(illustrative selection: AURIX HSM or S32G3 HSE class from web-evidence; exact silicon pending sourcing)* | [AURIX HSM training](https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf), [S32G3 AN13456](https://www.nxp.com/docs/en/application-note/AN13456.pdf), accessed 2026-12-26 |
| Stack | PKCS#11-like internal handle API, AUTOSAR CSM / Crypto Driver (`CryIf`, `Crypto`) on CP partitions, `ara::crypto`-class provider on AP partitions *(assumption: platform release dependent)*, secure boot measurement, SHE-compatible key slots for legacy ECUs | `REQ-SY-IF-004`, D8 domain Section 3.7 |
| Key hierarchy | Offline OEM root CA → vehicle/CSMS issuing CA → per-ECU X.509 identity (external PKI); **four-tier in-HSM key hierarchy** *(assumption)*: **Tier 0** hardware-unique immutable root / device key → **Tier 1** key-encryption key (KEK) sealing slot blobs → **Tier 2** domain/slot working keys (boot anchor, SecOC MAC and freshness, MACsec SAK, diagnostic auth, attestation) → **Tier 3** ephemeral per-session keys (TLS 1.3, `0x29` DHE / `0x84` SecuredDataTransmission), with monotonic anti-rollback counters per tier *(illustrative hierarchy; OEM CSMS to freeze)* | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26 |
| Active power | 0.2-0.8 W per HSM instance *(illustrative)* | Allocation pending silicon selection and HPC/ZCU power measurement |
| Sleep / quiescent | <= 0.1 mW equivalent with key retention NVM retained *(illustrative)* | `REQ-SY-ENV-004`; key retention must survive power-loss |
| Ambient / junction | -40 to +85 C ambient, <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| Crypto throughput | AES-128 CMAC >= 25 MBytes/s and ECDSA P-256 verify typically < 50 ms *(sourced from HSM training and quick-training figures; silicon dependent)* | [AURIX HSM training](https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf), [TC3xx HSM quick training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf), accessed 2026-12-26 |
| Counter width | 32 or 64-bit monotonic NVM counters *(assumption)* | D8 web-evidence Section 4 |
| Safety / security classification | SEC primary; ASIL-B(D) FFI context for boot and update integrity only *(assumption pending OEM HARA)* | `REQ-SY-SAFE-003`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | HSM instances | Key / counter profile | Diagnostic auth profile | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | `HPC-CENTRAL` + primary ZCUs *(assumption)* | Reduced SecOC key group set; single boot counter per slot *(assumption)* | Hardened `0x27` HMAC-SHA256 fallback with `0x29` where toolchain supports | D8 Section 8 ledger; `REQ-SY-CFG-001` |
| `VAR-PSUV-001` | All `HPC-CENTRAL` + `ZCU-*` hosts | Full key hierarchy, per-slot anti-rollback counters, MACsec SAK handles | `0x29` APCE over TLS DoIP preferred, `0x84` session key | `REQ-SY-SEC-001`, `ATP-SY-001` |
| `VAR-CVAN-001` | Full fleet-logging profile | Fleet attestation keys and shorter rotation interval *(assumption)* | `0x29` APCE + CRL refresh for workshop and fleet tools | `REQ-SY-SEC-003`, `REQ-SY-CFG-002` |

```mermaid
flowchart TD
  PWR["Power on reset"] --> BR["BootROM on HSM core"]
  BR --> HUK["Derive HUK and DUK from PUF or OTP"]
  HUK --> KEK["Unwrap KEK from protected NVM"]
  KEK --> SLOT["Load working key slots and monotonic counters"]
  SLOT --> CRC["CRC and slot policy check"]
  CRC -->|"Fail"| LKGOOD["Select last known good sealed key set"]
  CRC -->|"Pass"| REL["Release host core and announce ready"]
  LKGOOD --> DEG["Degraded service report to Dem"]
  REL --> SERVE["Serve handle API"]
  DEG --> SERVE
```

---

## 2. Use Cases

| Use-case ID | Name | Actor / trigger | Participants | Observable outcome | Trace |
|---|---|---|---|---|---|
| `UC-HSM-001` | Authenticated boot image verification | Host reset or A/B slot switch | `SWC-HSM-CRYPTO`, `SWC-HSM-MONOTONIC`, `ECU-SY-BOOT` | Signature and monotonic counter verified; host core released only for valid slot; measurement register extended | `UC-SY-001`, `REQ-SY-FUN-001`, `ATP-SY-001` |
| `UC-HSM-002` | Anti-rollback counter enforcement | `ECU-SY-UCM` activation or signed key rotation | `SWC-HSM-MONOTONIC`, `ECU-SY-UCM`, `ECU-SY-PKI` | Counter incremented atomically; regressed or replayed package rejected with Dem event | `UC-SY-005`, `REQ-SY-SEC-001` |
| `UC-HSM-003` | Diagnostic authentication key derivation | Tester `0x29` APCE/ACR or hardened `0x27` request | `SWC-HSM-CRYPTO`, `ECU-SY-DCM`, `ECU-SY-PKI` | Device-bound key derivation and challenge-response inside HSM; session key for `0x84` never exported | `UC-SY-008`, `REQ-SY-DIAG-001` |
| `UC-HSM-004` | SecOC MAC and freshness counter service | Protected CAN FD I-PDU or Ethernet frame | `SWC-HSM-CRYPTO`, `SWC-HSM-MONOTONIC`, `ECU-SY-SEC` | MAC verify/generate with freshness counter; verify-attempt limit enforced without key exposure | `UC-SY-009`, `REQ-SY-SEC-002` |
| `UC-HSM-005` | Provisioning and scheduled key rotation | Manufacturing line or CSMS rotation order | `SWC-HSM-KEYMGR`, `ECU-SY-PKI`, `ECU-SY-SOC` | Encrypted key blob unwrapped under KEK, old key archived for grace window, rotation counter incremented | `UC-SY-010`, `ATP-SY-010` |
| `UC-HSM-006` | Device attestation and forensic evidence | CSMS challenge or incident response | `SWC-HSM-ATTEST`, `ECU-SY-SOC`, `ECU-SY-EDR` | Signed measurement and counter quote with StbM sync status; failures reported to Dem | `UC-SY-011`, `REQ-SY-SEC-004` |

---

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

## 4. V-Model Level Chain and Paired Test Artifacts

The `Implements`-directive guard applies: no `MOD` or `SWE.3` artifact may claim `Implements: SYS1-HSM-001` directly; every level must be Approved and paired with its verification artifact.

```mermaid
flowchart TD
  DOM["DOM REQ-HSM-DOM-001"] --> S1["SYS.1 SYS1-HSM-001"]
  S1 --> HAZ["HAZ HAZ-HSM-001"]
  HAZ --> S2["SYS.2 SYS2-HSM-001"]
  S2 --> HWE["HWE ARCH-HSM-HWE-001"]
  S2 --> SW1["SWE.1 REQ-HSM-SWE-001"]
  SW1 --> SW2["SWE.2 ARCH-HSM-SWC-001"]
  SW2 --> SW3["SWE.3 MOD-HSM-001"]
  SW3 --> SW4["SWE.4 MOD-HSM-002"]
  DOM -. "paired" .-> ATP["ATP-HSM-001"]
  S1 -. "paired" .-> STP["STP-HSM-001"]
  HAZ -. "paired" .-> STP2["STP-HSM-002"]
  S2 -. "paired" .-> STP3["STP-HSM-003"]
  HWE -. "paired" .-> ITP["ITP-HSM-001"]
  SW1 -. "paired" .-> ITP2["ITP-HSM-002"]
  SW2 -. "paired" .-> ITP3["ITP-HSM-003"]
  SW3 -. "paired" .-> UTP["UTP-HSM-001"]
  SW4 -. "paired" .-> UTP2["UTP-HSM-002"]
```

### 4.1 Level Chain (DOM to SWE.4)

| Level | Development artifact | Paired test artifact | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-HSM-DOM-001` | `ATP-HSM-001` | Vehicle trust-anchor scope: ISO/SAE 21434 key protection, UN R155 [2025/5] Annex 5 threats 12.4/19.3/26.1/28.2 and UN R156 01-series SUMS evidence across all variants. | SEC | `REQ-SY-DOM-001`, `UC-HSM-001`..`006` | **Status**: Approved · `Implements: REQ-SY-DOM-001` |
| `SYS.1` | `SYS1-HSM-001` | `STP-HSM-001` | Cybersecurity goal: protect signing and boot keys in hardware, prevent downgrade and replay, and produce verifiable device attestation without impairing safe stop. | SEC / ASIL-B(D) context | `SYS-SY-001`, `REQ-SY-SEC-001`, `REQ-SY-SAFE-003` | **Status**: Approved · `Implements: REQ-HSM-DOM-001` |
| `HAZ` | `HAZ-HSM-001` | `STP-HSM-002` | Joint HARA/TARA: key extraction, counter rollback, TRNG failure, HSM reset during activation, shared power/NVM dependent failure; ASIL-B(D) decomposition prerequisites *(illustrative pending OEM HARA)*. | ASIL-B(D) / SEC | `HAZ-SY-001`, `REQ-SY-SAFE-004` | **Status**: Approved · `Implements: SYS1-HSM-001` |
| `SYS.2` | `SYS2-HSM-001` | `STP-HSM-003` | Allocation of crypto, key management, monotonic counter and attestation to isolated HSM partitions on `HPC-CENTRAL` and `ZCU-*`, with G4 handle boundary and request-only safety link. | SEC / ASIL-B(D) | `SYS-SY-002`, `REQ-SY-IF-004` | **Status**: Approved · `Implements: SYS1-HSM-001`, `HAZ-HSM-001` |
| `HWE` | `ARCH-HSM-HWE-001` | `ITP-HSM-001` | Dedicated HSM CPU, TRNG, AES/public-key accelerators, protected key NVM, bus bridge access firewall, isolated power/clock and sealed boot anchor. | ASIL-B(D) / SEC | `HWE-SDV-002`, `HWE-SY-001` | **Status**: Approved · `Implements: SYS2-HSM-001` |
| `SWE.1` | `REQ-HSM-SWE-001` | `ITP-HSM-002` | Software requirements and SSR: handle-only API, atomic counter increment, TRNG health gate, sealed key hierarchy, attestation quote and Dem reporting. | SEC / ASIL-B(D) | `REQ-HSM-FUN-001`..`004`, `REQ-SY-SWE-001` | **Status**: Approved · `Implements: SYS2-HSM-001` |
| `SWE.2` | `ARCH-HSM-SWC-001` | `ITP-HSM-003` | SWC partitioning `SWC-HSM-CRYPTO`, `SWC-HSM-KEYMGR`, `SWC-HSM-MONOTONIC`, `SWC-HSM-ATTEST` over CSM/Crypto and AP crypto provider with queue arbitration. | SEC / ASIL-B(D) | `SWE2-SDV-001`, `ARCH-SY-SWC-001` | **Status**: Approved · `Implements: REQ-HSM-SWE-001` |
| `SWE.3` | `MOD-HSM-001` | `UTP-HSM-001` | Module design: key-handle state table, atomic counter commit protocol, algorithm allowlist, attestation quote layout and error code matrix. | SEC / ASIL-B(D) | `SWE3-SDV-001`, `MOD-SY-001` | **Status**: Approved · `Implements: ARCH-HSM-SWC-001` |
| `SWE.4` | `MOD-HSM-002` | `UTP-HSM-002` | Code-level design: static buffers, constant-time MAC compare, zero dynamic allocation, TRNG health gating and MISRA C:2025 / CERT C guards. | SEC / ASIL-B(D) | `SWE4-SDV-001`, `MOD-SY-002` | **Status**: Approved · `Implements: MOD-HSM-001` |

### 4.2 Paired ATP / STP / ITP / UTP Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Method / fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-HSM-001` | Acceptance | `REQ-HSM-DOM-001`, `REQ-HSM-FUN-001` | Signature and anti-rollback gate | Valid chain boots; tampered image and counter regression rejected; known-good slot selected | HIL boot bench with signed/unsigned image set | **Status**: Approved |
| `ATP-HSM-002` | Acceptance | `REQ-HSM-SEC-001`, `REQ-HSM-CFG-003` | Key non-export and anchor immutability | Key read attempts denied at bus bridge and handle API; boot anchor immutable | Silicon probe + handle fuzzer | **Status**: Approved |
| `ATP-HSM-003` | Acceptance | `REQ-HSM-DIAG-003`, `REQ-HSM-FUN-003` | Authenticated key rotation | `0x29` APCE + `0x84` required; unsigned or downgraded blob rejected; old key grace window enforced | UDS tester + signed rotation authority | **Status**: Approved |
| `ATP-HSM-004` | Acceptance | `REQ-HSM-FUN-004`, `REQ-HSM-SEC-005` | Attestation quote integrity | Quote signature valid, reflects measured state and sync status; TRNG failure blocks quote | PKI verifier + fault injection | **Status**: Approved |
| `ATP-HSM-005` | Acceptance | `REQ-HSM-SAFE-002`, `REQ-HSM-ENV-002` | Fail-closed on HSM fault | TRNG/NVM/CRC fault blocks new ops while safety heartbeat and active slot remain intact | Fault injection + thermal/power bench | **Status**: Approved |
| `STP-HSM-001` | System | `SYS1-HSM-001` | Vehicle trust-goal coverage | Every TARA high-risk path has HSM-backed key or counter control; attestation fields complete | Traceability + penetration test | **Status**: Approved |
| `STP-HSM-002` | System | `HAZ-HSM-001`, `REQ-HSM-SAFE-003` | DFA and decomposition closure | Shared power/clock/NVM/bus DFA closed; parent ASIL and hardware metric retention recorded | Joint safety and CSMS review | **Status**: Approved |
| `STP-HSM-003` | System | `SYS2-HSM-001` | Cross-host allocation | HPC and ZCU instances provisioned with distinct VIN-bound identities and variant key profiles | Variant matrix + provisioning audit | **Status**: Approved |
| `ITP-HSM-001` | Integration | `ARCH-HSM-HWE-001`, `REQ-HSM-SEC-004` | Hardware isolation and debug closure | Bus firewall denies non-HSM master; JTAG/production debug closed | Board-level probe | **Status**: Approved |
| `ITP-HSM-002` | Integration | `REQ-HSM-SWE-001`, `REQ-HSM-PERF-001` | Boot and SecOC crypto path | ECDSA verify and CMAC throughput within envelope; counter checked before core release | Boot and bus load bench | **Status**: Approved |
| `ITP-HSM-003` | Integration | `ARCH-HSM-SWC-001`, `REQ-HSM-IF-001` | Handle API and middleware binding | CSM/Crypto and AP provider calls succeed with handle IDs; no key bytes on bus | Middleware integration bench | **Status**: Approved |
| `ITP-HSM-004` | Integration | `REQ-HSM-PERF-002`, `REQ-HSM-FUN-002` | SecOC concurrency and freshness | Verify-attempt threshold and counter saturation handled without safety heartbeat jitter | CAN FD fault injector | **Status**: Approved |
| `ITP-HSM-005` | Integration | `REQ-HSM-DIAG-001`, `REQ-HSM-IF-003` | Dem, DCM and status E2E integration | Symbolic DFC matured with freeze frame; E2E status CRC/counter verified | UDS tester + Dem trace | **Status**: Approved |
| `ITP-HSM-006` | Integration | `REQ-HSM-ENV-003`, `REQ-HSM-SAFE-001` | Atomic NVM under power loss and FFI | Key/counter CRC-valid after write interruption; safety plane unaffected by HSM reset | Power-cut rig | **Status**: Approved |
| `UTP-HSM-001` | Unit | `MOD-HSM-001` | Handle and counter state contracts | Handle lifetime, algorithm allowlist, atomic counter commit and saturation match spec | C unit harness | **Status**: Approved |
| `UTP-HSM-002` | Unit | `MOD-HSM-002` | Code guards and constant-time checks | Constant-time MAC compare, bounded loops, zero dynamic allocation, TRNG gate | Static analysis + unit tests | **Status**: Approved |

---

## 5. SWC Partitioning Overview (SWE.2)

| SWC ID | Name | Primary runnable / trigger | Inputs | Outputs | Scheduling *(illustrative)* | ASIL / SEC |
|---|---|---|---|---|---|---|
| `SWC-HSM-CRYPTO` | Crypto Dispatch & Primitive Execution | `CryptoDispatch_Run` on handle API call | Job request, handle ID, algorithm ID, key usage flags, TRNG status | Signature, MAC, AEAD, derived handle, crypto error code | Interrupt priority above host crypto clients, WCET <= 100 us for CMAC | SEC / ASIL-B(D) FFI context |
| `SWC-HSM-KEYMGR` | Key Hierarchy & Provisioning | `KeyProvision_Run` on manufacturing or CSMS rotation order | Sealed key blob, certificate chain, revocation status, VIN/type identity | Key slot update, KEK unwrap result, rotation counter, Dem event | Event-driven, atomic commit <= 50 ms *(illustrative)* | SEC |
| `SWC-HSM-MONOTONIC` | Anti-Rollback Counter & Freshness | `CounterCommit_Run` on boot, activation or SecOC request | Slot header counter, activation commit flag, freshness sync | Counter read/increment verdict, rollback reject, freshness value | Event-driven, atomic NVM write <= 20 ms *(illustrative)* | SEC / ASIL-B(D) FFI context |
| `SWC-HSM-ATTEST` | Device Attestation & Measurement Register | `AttestQuote_Run` on authenticated challenge | Boot measurement register, key/counter state, StbM sync status | Signed quote, sync status, Dem event on failure | Event-driven, WCET <= 30 ms *(illustrative)* | SEC |

```mermaid
flowchart LR
  subgraph CLIENTS["Host clients over internal handle API"]
    BOOT["ECU-SY-BOOT"]
    PKI["ECU-SY-PKI"]
    DCM["ECU-SY-DCM"]
    SEC["ECU-SY-SEC"]
    UCM["ECU-SY-UCM"]
  end
  subgraph RTE["HSM gateway and job arbiter"]
    GATE["Authenticated handle gate and job queue"]
  end
  subgraph SWCS["ECU-SY-HSM SWCs"]
    CRYPTO["SWC-HSM-CRYPTO"]
    KEYMGR["SWC-HSM-KEYMGR"]
    MONO["SWC-HSM-MONOTONIC"]
    ATTEST["SWC-HSM-ATTEST"]
  end
  subgraph HW["Isolated HSM hardware"]
    TRNG["TRNG and health test"]
    AES["AES and public key accelerator"]
    NVM["Protected key and counter NVM"]
    BRIDGE["Bus access firewall"]
  end
  BOOT --> GATE
  PKI --> GATE
  DCM --> GATE
  SEC --> GATE
  UCM --> GATE
  GATE --> CRYPTO
  GATE --> KEYMGR
  GATE --> MONO
  GATE --> ATTEST
  CRYPTO --> AES
  CRYPTO --> TRNG
  KEYMGR --> NVM
  MONO --> NVM
  ATTEST --> AES
  BRIDGE --> NVM
```

---

## 6. Per-SWC Design

### 6.1 `SWC-HSM-CRYPTO` — Crypto Dispatch & Primitive Execution

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Handle API inputs"]
    REQ["Job request and handle ID"]
    ALG["Algorithm and usage flags"]
    TRNGR["TRNG health status"]
  end
  subgraph MOD["SWC-HSM-CRYPTO internals"]
    VAL["Handle and policy validator"]
    ARB["Priority job arbiter"]
    PRIM["Symmetric and asymmetric primitives"]
    CMPC["Constant time compare"]
    ERR["Error code mapper"]
  end
  subgraph OUT["Outputs"]
    RES["Signature MAC or derived handle"]
    DEM["Dem fault report"]
  end
  REQ --> VAL
  ALG --> VAL
  TRNGR --> VAL
  VAL --> ARB
  ARB --> PRIM
  PRIM --> CMPC
  CMPC --> RES
  VAL --> ERR
  ERR --> DEM
  PRIM --> ERR
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Job request received"] --> TRNG["TRNG and self test healthy"]
  TRNG -->|"No"| FALL["Fail closed deny job and report SY_HSM_TRNG_FAIL"]
  TRNG -->|"Yes"| HND["Handle valid and usage flags permit operation"]
  HND -->|"No"| DENY["Return key not valid and emit security event"]
  HND -->|"Yes"| QUOTA["Queue depth and verify attempt budget OK"]
  QUOTA -->|"No"| THROT["Return busy or exceeded attempts and report SY_HSM_SEC_FLOOD"]
  QUOTA -->|"Yes"| EXEC["Execute primitive in HSM accelerator"]
  EXEC --> CMP["Constant time tag or signature compare"]
  CMP --> RES["Return result handle and audit counter"]
  DENY --> DEM["Report to ECU-SY-DEM"]
  THROT --> DEM
  FALL --> DEM
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DCM as "ECU-SY-DCM"
  participant PKI as "ECU-SY-PKI"
  participant CRYPTO as "SWC-HSM-CRYPTO"
  participant TRNG as "TRNG health"
  participant NVM as "Protected key NVM"
  participant DEM as "ECU-SY-DEM"
  DCM->>CRYPTO: "0x29 APCE challenge verify with device handle"
  CRYPTO->>TRNG: "Request health status and nonce"
  TRNG-->>CRYPTO: "Health pass and 128 bit nonce"
  CRYPTO->>NVM: "Load wrapped key under KEK inside HSM"
  NVM-->>CRYPTO: "Decrypted working key in HSM SRAM only"
  CRYPTO->>CRYPTO: "Constant time MAC or signature verify"
  CRYPTO-->>DCM: "Verdict and derived session key handle"
  PKI->>CRYPTO: "Sign attestation or certificate CSR"
  CRYPTO-->>PKI: "Signature over handle with no key export"
  CRYPTO->>DEM: "Symbolic DFC on TRNG or handle fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Initializing" as INIT
  state "Serving" as SERV
  state "Saturated" as SAT
  state "Fail closed" as FC
  [*] --> INIT
  INIT --> SERV: "Self test and TRNG health pass"
  INIT --> FC: "Self test or TRNG health fail"
  SERV --> SAT: "Queue depth or verify attempts at limit"
  SAT --> SERV: "Budget refilled or timeout"
  SERV --> FC: "Key CRC or accelerator fault"
  FC --> INIT: "Authenticated recovery and reseal"
  SAT --> FC: "Sustained flood beyond threshold"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `CryptoJob_IF`, `HandleTable_IF`, `TrngHealth_IF`, `UsagePolicy_IF`. Outputs: `CryptoResult_IF`, `SessionKeyHandle_IF`, `DemReport_IF`. |
| Scheduling | Event-driven on authenticated job, WCET <= 100 us for AES-128 CMAC *(illustrative; >= 25 MBytes/s class throughput)*, ECDSA P-256 verify typically < 50 ms *(silicon dependent)*. |
| Calibration | Algorithm allowlist, verify-attempt threshold, queue depth, session-key lifetime *(all illustrative; pending TARA and CSMS policy)*. |
| Failure modes | TRNG health failure, handle reuse after revocation, accelerator fault, queue overflow, timing side channel, counter wrap. |
| DTC / UDS | Symbolic `SY_HSM_TRNG_FAIL`, `SY_HSM_SEC_FLOOD` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; handle diagnostics via `0x22` DID only after `0x29` Authentication, NRC `0x33`/`0x34`. |
| SWE.3 / SWE.4 guards | Constant-time compare, static job slots, algorithm allowlist enforced by switch with default deny, zero dynamic allocation, MISRA C:2025 / CERT C rules. |

**MISRA / CERT-oriented C guard pattern (SWE.4).**

```c
/* SWE.4: constant-time tag compare with explicit length and handle guards */
#include <stdint.h>
#include <stddef.h>

#define HSM_TAG_LEN 16U

boolean Hsm_VerifyTag(const uint8_t *expected, const uint8_t *received,
                      uint32_t handle, boolean trng_ok)
{
    uint32_t diff = 0U;
    size_t idx;
    boolean verdict = FALSE;

    if ((expected == NULL) || (received == NULL) || (!trng_ok) || (handle == 0U)) {
        return FALSE; /* fail closed on invalid handle or failed TRNG */
    }
    for (idx = 0U; idx < HSM_TAG_LEN; ++idx) {
        diff |= (uint32_t)(expected[idx] ^ received[idx]); /* no early exit */
    }
    if (diff == 0U) {
        verdict = TRUE;
    }
    return verdict;
}
```

### 6.2 `SWC-HSM-KEYMGR` — Key Hierarchy & Provisioning

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Provisioning inputs"]
    BLOB["Encrypted key blob"]
    CERT["Certificate chain and CRL"]
    VIN["VIN and type approval identity"]
  end
  subgraph MOD["SWC-HSM-KEYMGR internals"]
    AUTH["Signed rotation order verify"]
    UNWRAP["KEK unwrap under HSM"]
    POL["Key policy and validity check"]
    COMMIT["Atomic slot commit and grace archive"]
  end
  subgraph OUT["Outputs"]
    SLOT["Working key handles"]
    COUNTER["Rotation counter increment"]
    DEM["Dem fault report"]
  end
  BLOB --> AUTH
  CERT --> AUTH
  VIN --> AUTH
  AUTH --> UNWRAP
  UNWRAP --> POL
  POL --> COMMIT
  COMMIT --> SLOT
  COMMIT --> COUNTER
  AUTH --> DEM
  POL --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Provisioning or rotation order"] --> SIG["CSMS signature and chain valid"]
  SIG -->|"No"| FALL["Reject order keep last known good keys report SY_HSM_ROT_REJECT"]
  SIG -->|"Yes"| BIND["VIN and type approval and counter match"]
  BIND -->|"No"| FALL
  BIND -->|"Yes"| POL["Algorithm and key length and validity window OK"]
  POL -->|"No"| FALL
  POL -->|"Yes"| ATOM["Atomic dual copy NVM commit under KEK"]
  ATOM -->|"Fail"| ROLL["Rollback to previous sealed slot and report SY_HSM_KEYCRC"]
  ATOM -->|"Pass"| GRACE["Archive old key for grace window and increment rotation counter"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant CSMS as "CSMS key authority"
  participant PKI as "ECU-SY-PKI"
  participant MGR as "SWC-HSM-KEYMGR"
  participant MONO as "SWC-HSM-MONOTONIC"
  participant NVM as "Protected key NVM"
  participant DEM as "ECU-SY-DEM"
  CSMS->>PKI: "Signed rotation order and wrapped key blob"
  PKI->>MGR: "Verify chain and pass encrypted blob"
  MGR->>MONO: "Read rotation counter and VIN binding"
  MONO-->>MGR: "Counter value and monotonic status"
  MGR->>MGR: "Unwrap under KEK inside HSM and check policy"
  MGR->>NVM: "Atomic dual copy commit with CRC"
  NVM-->>MGR: "Commit acknowledgement or write fault"
  MGR->>MONO: "Increment rotation counter on commit"
  MGR->>DEM: "Report SY_HSM_ROT_REJECT or SY_HSM_KEYCRC on failure"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Provisioning" as PROV
  state "Active keys" as ACT
  state "Rotation pending" as ROT
  state "Grace archive" as GRACE
  state "Sealed fallback" as FB
  [*] --> PROV
  PROV --> ACT: "Signed keys sealed and counter initialised"
  PROV --> FB: "Signature or VIN check fails"
  ACT --> ROT: "Authenticated rotation order accepted"
  ROT --> ACT: "Atomic commit and counter increment pass"
  ROT --> FB: "Commit or policy check fails"
  ACT --> GRACE: "Revocation or expiry with grace window"
  GRACE --> FB: "Grace expires without replacement"
  FB --> ACT: "Last known good sealed slot verified"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `RotationOrder_IF`, `CertChain_IF`, `VinBinding_IF`, `CounterRead_IF`. Outputs: `KeyHandleTable_IF`, `CounterInc_IF`, `DemReport_IF`. |
| Scheduling | Event-driven on provisioning or rotation; atomic dual-copy commit <= 50 ms *(illustrative)*; no blocking of high-priority `SWC-HSM-CRYPTO` jobs. |
| Calibration | Rotation interval, grace window, key lengths *(at least 128-bit symmetric or 256-bit elliptic; threshold assumption)*, CRL refresh cadence *(all pending CSMS freeze)*. |
| Failure modes | Forged order, VIN mismatch, downgraded algorithm, NVM torn write, revoked key still in grace, counter overflow. |
| DTC / UDS | Symbolic `SY_HSM_ROT_REJECT`, `SY_HSM_KEYCRC`, `SY_HSM_KEY_EXPIRED` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`; no key bytes exposed in freeze frame. |
| SWE.3 / SWE.4 guards | Dual-copy CRC-checked NVM commit, monotone version check, strict algorithm allowlist, static slot table, bounded certificate chain depth. |

### 6.3 `SWC-HSM-MONOTONIC` — Anti-Rollback Counter & Freshness

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Counter requests"]
    BOOTC["Boot slot counter claim"]
    ACTC["UCM activation counter claim"]
    SECC["SecOC freshness sync request"]
  end
  subgraph MOD["SWC-HSM-MONOTONIC internals"]
    CMP["Monotonic compare"]
    ATOM["Atomic NVM increment"]
    SYNC["Freshness value maintenance"]
    SAT["Saturation and overflow guard"]
  end
  subgraph OUT["Outputs"]
    VERD["Accept or rollback reject verdict"]
    FV["Freshness value"]
    DEM["Dem fault report"]
  end
  BOOTC --> CMP
  ACTC --> CMP
  CMP -->|"Accept"| ATOM
  CMP -->|"Regress"| VERD
  ATOM --> SAT
  SAT --> VERD
  SECC --> SYNC
  SYNC --> FV
  CMP --> DEM
  SAT --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Counter claim or freshness request"] --> CRC["Counter NVM CRC valid and slot locked"]
  CRC -->|"No"| FALL["Fail closed reject activation report SY_HSM_CNTR_FAIL"]
  CRC -->|"Yes"| GE["Claim greater than stored counter"]
  GE -->|"No"| REJ["Reject rollback or replay report SY_HSM_CNTR_REGRESS"]
  GE -->|"Yes"| MAX["Increment does not exceed saturation ceiling"]
  MAX -->|"No"| SAT["Freeze counter and require CSMS key rotation"]
  MAX -->|"Yes"| WR["Atomic dual copy NVM write"]
  WR -->|"Fail"| FALL
  WR -->|"Pass"| OK["Return accepted verdict and new counter"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant BOOT as "ECU-SY-BOOT"
  participant UCM as "ECU-SY-UCM"
  participant MONO as "SWC-HSM-MONOTONIC"
  participant NVM as "Protected counter NVM"
  participant SEC as "ECU-SY-SEC"
  participant DEM as "ECU-SY-DEM"
  BOOT->>MONO: "Read slot A counter before image verify"
  MONO->>NVM: "Load CRC checked counter record"
  NVM-->>MONO: "Stored counter and CRC"
  MONO-->>BOOT: "Counter accept or rollback reject"
  UCM->>MONO: "Commit activation counter increment"
  MONO->>NVM: "Atomic dual copy counter write"
  NVM-->>MONO: "Commit status"
  MONO-->>UCM: "Increment verdict"
  SEC->>MONO: "Request freshness value for SecOC PDU"
  MONO-->>SEC: "Monotonic freshness value or saturation error"
  MONO->>DEM: "Report counter regression or write fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Counter load" as LOAD
  state "Validating" as VAL
  state "Committing" as COM
  state "Saturated" as SAT
  state "Fault fallback" as FB
  [*] --> LOAD
  LOAD --> VAL: "CRC checked record loaded"
  LOAD --> FB: "CRC or lock fault"
  VAL --> COM: "Claim strictly greater than stored counter"
  VAL --> FB: "Regression or replay detected"
  COM --> LOAD: "Atomic write verified"
  COM --> FB: "Torn write detected"
  COM --> SAT: "Counter at saturation ceiling"
  SAT --> LOAD: "CSMS rotation reinitialises counter domain"
  FB --> LOAD: "Last known good counter record restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `CounterClaim_IF`, `ActivationCommit_IF`, `FreshnessReq_IF`. Outputs: `CounterVerdict_IF`, `FreshnessValue_IF`, `DemReport_IF`. |
| Scheduling | Event-driven with atomic NVM write <= 20 ms *(illustrative)*; reads served with bounded latency to protect boot timing. |
| Calibration | Counter width 32 or 64 bits *(assumption)*, saturation ceiling, SecOC freshness synchronisation scheme *(pending OEM SecOC parameter)*. |
| Failure modes | Counter regression, torn NVM write, counter saturation, freshness desynchronisation, replay of signed blob. |
| DTC / UDS | Symbolic `SY_HSM_CNTR_REGRESS`, `SY_HSM_CNTR_FAIL`, `SY_HSM_FRESHNESS_SYNC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Strict greater-than compare, dual-copy CRC commit, saturation guard, no decrement path in production firmware. |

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

