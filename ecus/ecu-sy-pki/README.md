# ECU-SY-PKI ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

# ECU-SY-PKI — Certificate / PKI Provisioning vECU Deep Per-ECU Dossier

**Canonical ID:** `ECU-SY-PKI` (Certificate / PKI Provisioning vECU)  
**Domain:** D8 — Safety, Cybersecurity, OTA, Diagnostics & Health  
**Layer:** `DOM` / `SYS.1` / `SYS.2` / `HWE` / `SWE.1` / `SWE.2` / `SWE.3` / `SWE.4`  
**Status:** Active derivation, **Status**: Approved (aligned to [D8 domain specification](../domains/08-safety-cyber-ota-diagnostics.md))  
**Baseline:** [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (entry `ECU-SY-PKI`, `DERIVED`, `HPC-CENTRAL`, `SEC`), [web-evidence](../web-evidence/08-safety-cyber-ota-diagnostics.md), [coverage manifest](./COVERAGE_MANIFEST.md), [protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [requirement decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md).  
**Toolchain reference (local-only; plain-code reference, no link):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2 (`REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`).

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working Concept

`ECU-SY-PKI` is the **in-vehicle cryptographic identity and X.509 certificate lifecycle manager**. It creates certificate signing requests (CSRs) for per-ECU and per-host identities, installs and validates X.509 chains and CVC certificates through `ECU-SY-HSM`, verifies revocation status (CRL/OCSP or pinned status lists supplied by the backend), rotates keys on age or compromise, binds VIN and type-approval identity to signing identities used by `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-SOC` and `ECU-SY-DCM`, and provisions ephemeral/session key material and SecOC freshness-group keys to `ECU-SY-HSM` on each host.

Primary baseline (retrieved 2026-12-26): AUTOSAR CP R25-11 Crypto Stack requires the certificate handler to support **CVC and X.509** formats (`[SRS_CryptoStack_00125]`, <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_RS_CryptoStack.pdf>); production automotive HSMs provide SHA-224/SHA-256 and public-key curves up to 256 bits (NIST P-256, Brainpool P-256, Curve25519, Ed25519) with protected DFlash and a bus access firewall (<https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf>, <https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf>). ISO/SAE 21434:2021 covers unique per-ECU cryptographic identity under Clause 10 (development) and secure provisioning under Clause 12 (production) (<https://www.iso.org/standard/70918.html>); UN R155 [2025/5] Annex 5 explicitly lists compromise of software-provider cryptographic keys (12.4), extraction of cryptographic keys (19.3), short keys with long validity (26.1) and development/debug leftovers such as JTAG and development certificates (28.2), while paragraph 6.7 caps CSMS CoC validity at three years (<https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng>). UN R156 01 series (in force 2026-06-04) inserts `7.1.1.3` requiring a dedicated RXSWIN for every UN Regulation No. X approval whose type-approval-relevant software is updated and `7.1.4` forbidding updates to registered 01-series vehicles unless every assessed approval has an RXSWIN (<https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf>) — `ECU-SY-PKI` therefore binds the **RXSWIN signing identity and integrity-validation key** to each approval in the auditable register.

**Design invariant (freedom from interference, ISO 26262-9 Clause 7):** `ECU-SY-PKI` has **no direct actuator output path**, no OTA activation authority and no ability to write `ECU-SY-SAFE` or `ECU-SY-EDR` locked state. A revoked, expired or clock-invalid identity fails closed: it blocks certificate-dependent operations (package verification, mTLS upload, privileged diagnostic authentication) while leaving the safety plane authoritative and powered.

### 1.2 Placement Gate Walkthrough G1-G5

| Gate | Decision question | Verdict for `ECU-SY-PKI` | Rationale and gate consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, or fail-safe actuator loop? | **No** | SEC-only identity service; no safety loop |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **Not primary** | Distributes key handles and certificates to `ZCU-*` HSMs over secured Ethernet/CAN FD; no regional load drive |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign? | **Yes — primary** | X.509 lifecycle, backend enrolment, revocation and RXSWIN identity binding are central `HPC-CENTRAL` functions |
| `G4` | Safety redundancy or OEM variant portability required? | **Secondary (FFI only)** | Key/counter faults must not affect `ECU-SY-SAFE` or `ECU-SY-EDR`; DFA over shared HPC supply, clock and NVM |
| `G5` | Legacy certified supplier black box retained? | **No** | Derived PKI provisioning function; any legacy SHE injection interface is integrated through secured handles |

**Committed gate path:** `G3`, with `G4` FFI obligation.

### 1.3 Host, SoC Class, Stack and Envelope

| Attribute | Derivation |
|---|---|
| Canonical ID / input | `ECU-SY-PKI`, `DERIVED` ([master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)) |
| Host | `HPC-CENTRAL`, HSM-backed HPC partition; distributes to `ECU-SY-HSM` per `HPC-*`/`ZCU-*` host under `G3`/`G4` |
| SoC class | HPC partition plus HSM / secure element per host *(illustrative selection: dual HPC SoC + gateway MCU with HSE/HSM subsystem)* |
| OS / middleware | AUTOSAR AP POSIX OS, `ara::com` (SOME/IP + SOME/IP-SD), Crypto API / PKCS#11-like HSM interface, AUTOSAR CP R25-11 Crypto Stack certificate handler on edge targets, StbM/gPTP timebase |
| Certificate formats | X.509 (RFC 5280 profile) and CVC per `[SRS_CryptoStack_00125]`; backend CSR/certificate responses over TLS 1.3 mTLS; CRL/OCSP or pinned status list |
| Key material / crypto | Non-exportable HSM-resident private keys; NIST P-256 / Brainpool P-256 / Curve25519 / Ed25519 signatures; SHA-256; AES-128/256 CMAC/GCM; monotonic anti-rollback counters and SecOC freshness-group keys (SecOC Profile 1 `24Bit-CMAC-8Bit-FV` where configured) |
| Diagnostics | UDS ISO 14229-1:2026 `0x10`, `0x22` (read-only certificate status and chain DID), `0x19` DTC, `0x29` Authentication (APCE/ACR) preferred with hardened `0x27` fallback for legacy workshop tools; `0x2E` certificate injection only under authenticated provisioning session; unauthorised writes return NRC `0x33`/`0x34`; DoIP ISO 13400-2:2025 |
| Safety / security | SEC, ISO/SAE 21434:2021 Clauses 10/12/13, UN R155 [2025/5] Annex 5 threats 12.4/19.3/26.1/28.2, UN R156 01 series `7.1.1.3`/`7.1.4`; release gating by `ECU-SY-BOOT` measured boot |
| Timing / storage | CSR-to-install *(illustrative: <= 2 s)*; revocation status check *(illustrative: <= 200 ms cached, <= 2 s online)*; certificate store capacity *(illustrative: 512 X.509 certs + 64 key handles)*; key rotation age *(illustrative: <= 365 days or on compromise)* |
| Power / environmental | HPC partition share *(illustrative: 2-5 W of the 25-45 W `HPC-CENTRAL` envelope, peak 65 W)*; UN R10 EMC, ISO 16750 / LV 124; ambient *(illustrative: -20 to +65 degC)*; sleep contribution *(assumption: < 1.0 W for HPC host)* |

### 1.4 Variant Applicability

| Variant | `ECU-SY-PKI` scope | Identity / revocation policy | Trace |
|---|---|---|---|
| `VAR-CEV-001` | Included, full X.509 lifecycle | Per-ECU identity, CRL/OCSP cache, per-approval RXSWIN signing identity | D8 Section 8; UN R155 Annex 5; UN R156 01 |
| `VAR-PSUV-001` | Included, full lifecycle plus short-lived SIEM/OTA session certs | Shorter key validity *(illustrative: <= 365 days)* and faster rotation on role change | D8 Section 8 |
| `VAR-CVAN-001` | Fleet security logging identity *(assumption: reduced certificate set)* | Same non-exportable key and revocation rules; reduced enrolment cadence | D8 Section 8; UN R155 market applicability |

### 1.5 Plane Separation and Working Context

```mermaid
flowchart LR
  BACK["OEM PKI CSR and certificate backend"] --> ENR["SWC-PKI-ENROL provisioning and installation"]
  VIN["VIN and type approval identity"] --> IDENT["SWC-PKI-IDENT identity binding"]
  IDENT --> ENR
  ENR --> HSM["ECU-SY-HSM non-exportable key store"]
  REV["SWC-PKI-REVOC chain and revocation check"] --> CRL["CRL OCSP or pinned status list"]
  HSM --> REV
  REV --> STATUS["CertificateStatus and RevocationVerdict"]
  KM["SWC-PKI-KEYMGR key rotation and SecOC freshness keys"] --> HSM
  STATUS --> OTA["ECU-SY-OTA and ECU-SY-UCM package signature gate"]
  STATUS --> SOC["ECU-SY-SOC mTLS upload gate"]
  STATUS --> DCM["ECU-SY-DCM 0x29 APCE identity"]
  KM --> SEC["ECU-SY-SEC SecOC freshness group"]
  IDENT --> RX["Per-approval RXSWIN signing identity register"]
  SAFE["ECU-SY-SAFE safety supervisor"] --> ACT["Actuator safe state"]
  STATUS -. "FFI barrier ISO 26262-9 Clause 7 no actuator or OTA authority" .-> SAFE
```

Diagram 1 traces `REQ-PKI-SAFE-001`, `REQ-PKI-SEC-001` and the D8 plane-separation invariant.

---

## 2. Use Cases

| Use-case ID | Name | Actor / Trigger | Observable outcome | Trace to baseline |
|---|---|---|---|---|
| `UC-PKI-001` | Production CSR and per-ECU certificate enrolment | Line-end provisioning with authenticated tester | HSM generates non-exportable key pair; CSR signed by backend; X.509 chain installed and bound to VIN/host identity | ISO/SAE 21434 Clause 12; UN R155 Annex 5 28.2 |
| `UC-PKI-002` | Runtime chain, revocation and clock validation | OTA manifest check, SIEM upload or diagnostic authentication | X.509 chain, CRL/OCSP or pinned status and StbM time validity checked; revoked or expired identity rejected before flash erase or upload | UN R155 Annex 5 26.1; `REQ-SY-SEC-003` |
| `UC-PKI-003` | Key rotation and SecOC freshness-key provisioning | Key-age limit, suspected compromise or role change | New HSM key handle activated with incremented monotonic counter; old key retired; SecOC freshness-group keys distributed to `ECU-SY-HSM` per host | UN R155 Annex 5 12.4/19.3; AUTOSAR SecOC |
| `UC-PKI-004` | RXSWIN signing-identity binding | UN R156 01-series campaign affecting type-approval-relevant software | Dedicated RXSWIN per Regulation No. X approval linked to signing identity and integrity-validation data in the auditable register | UN R156 01 `7.1.1.3`/`7.1.4` |
| `UC-PKI-005` | Certificate revocation and debug-closure incident response | Revoked certificate or invalid clock detected | All certificate-dependent consumers fail closed; timestamped security event sent to `ECU-SY-SOC`; re-enrolment only after valid timebase and authenticated identity | UN R155 `7.2.2.2`/`7.2.2.3`; Annex 5 28.2 |

### 2.1 Enrolment, Validation and Revocation Decision Flowchart

```mermaid
flowchart TD
  START["CSR or certificate operation requested"] --> TIME{"StbM gPTP timebase valid"}
  TIME -- "No" --> FAILCLOCK["Reject operation and set SY_PKI_CLOCK_INVALID"]
  TIME -- "Yes" --> HSM{"HSM key handle valid and non-exportable"}
  HSM -- "No" --> FAILKEY["Reject and emit security event and Dem DTC"]
  HSM -- "Yes" --> CHAIN{"X.509 or CVC chain signature and validity pass"}
  CHAIN -- "No" --> REJECT["Reject identity and deny dependent consumers"]
  CHAIN -- "Yes" --> REV{"Certificate not revoked in CRL OCSP or pinned list"}
  REV -- "No" --> REVOKE["Set SY_PKI_CERT_REVOKED and notify ECU-SY-SOC"]
  REV -- "Yes" --> AGE{"Key age below rotation limit and counter monotonic"}
  AGE -- "No" --> ROTATE["Trigger key rotation and retire old handle"]
  AGE -- "Yes" --> BIND{"VIN variant and RXSWIN approval binding match"}
  BIND -- "No" --> REJECT
  BIND -- "Yes" --> OK["Publish CertificateStatus and HSM key handle"]
  ROTATE --> OK
  FAILCLOCK --> REPORT["Fail closed with no actuator effect"]
  FAILKEY --> REPORT
  REJECT --> REPORT
  REVOKE --> REPORT
```

Diagram 2 realises `UC-PKI-001` through `UC-PKI-005` and cites `REQ-PKI-FUN-001`..`003`, `REQ-PKI-SEC-001` and `REQ-PKI-CFG-002`.

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

### 4.1 Level Chain and Status Gates

| Level | Development artifact ID | Paired test artifact ID | Normative statement | ASIL / Focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-PKI-DOM-001` | `ATP-PKI-007` | Regulatory scope: UN R155 [2025/5] `6.7`, `7.2.2.2`-`7.2.2.4` and Annex 5 threats 12.4/19.3/26.1/28.2, UN R156 01 series `7.1.1.3`/`7.1.4`/Annex 1, ISO/SAE 21434:2021 Clauses 10/12/13, AUTOSAR `[SRS_CryptoStack_00125]` across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`. | QM / SEC | `REQ-SY-DOM-001`, `REQ-PKI-CFG-001` | **Status**: Approved |
| `SYS.1` | `SYS-PKI-001` | `STP-PKI-001` | Vehicle-level goal: every security consumer holds a unique, valid, non-revoked and time-valid cryptographic identity; revoked or invalid identity fails closed without affecting safety. | QM / SEC | `SYS-SY-001`, `UC-PKI-001`..`005` | **Status**: Approved |
| `HAZ` | `HAZ-PKI-001` | `STP-PKI-002` | Joint HARA/TARA: provider-key compromise, key extraction, downgrade to short keys with long validity, debug-certificate leftovers, RXSWIN identity manipulation, HPC shared-resource starvation; TARA treatment and FFI allocation. | QM / SEC | `HAZ-SY-001`, `REQ-PKI-SAFE-001` | **Status**: Approved |
| `SYS.2` | `SYS-PKI-002` | `STP-PKI-003` | Allocation to `HPC-CENTRAL` HSM-backed partition, per-host `ECU-SY-HSM` key handles, StbM/gPTP timebase, SOME/IP status distribution, `ECU-SY-DCM` diagnostic identity and `ECU-SY-OTA`/`SOC` consumers. | QM / SEC | `SYS-SY-002`, `REQ-PKI-SAFE-002` | **Status**: Approved |
| `HWE` | `ARCH-PKI-HWE-001` | `ITP-PKI-001` | HSM with isolated CPU, TRNG, AES/public-key accelerator, protected DFlash and bus firewall; independent safety-island supply/clock; atomic NVM certificate and counter storage. | QM / SEC | `ARCH-SY-HWE-001`, `REQ-PKI-ENV-002` | **Status**: Approved |
| `SWE.1` | `REQ-PKI-SWE-001` | `ITP-PKI-002` | Software and SSR: CSR generation, X.509/CVC chain validation, CRL/OCSP/pinned revocation, key-rotation policy, SecOC freshness key distribution, RXSWIN identity binding and Dem/SOC reporting. | QM / SEC | `REQ-SY-SWE-001`, `REQ-PKI-FUN-001`..`003` | **Status**: Approved |
| `SWE.2` | `ARCH-PKI-SWC-001` | `ITP-PKI-003` | Four SWCs on AUTOSAR AP, `ara::com` ports and runnables, HSM/Crypto API, StbM, Dem/DCM interfaces and separation from safety-plane SWCs. **Implements**: `SYS-PKI-002`, `REQ-PKI-SWE-001` | QM / SEC | `ARCH-SY-SWC-001`, `REQ-PKI-IF-001`..`002` | **Status**: Approved |
| `SWE.3` | `MOD-PKI-001` | `UTP-PKI-001` | Module contracts: ASN.1/DER bounded parser, X.509/CVC chain validator, revocation cache state, key-role/age matrix, monotonic counter update and RXSWIN approval-binding ledger. | QM / SEC | `MOD-SY-001`, `MOD-SY-002` | **Status**: Approved |
| `SWE.4` | `MOD-PKI-002` | `UTP-PKI-002` | Code-level constructs: static buffers, bounded ASN.1 recursion depth, constant-time signature/MAC checks, explicit initialisation, MISRA C:2025 / CERT C guards, zero key-material copies outside HSM. | QM / SEC | `MOD-SY-002`, `REQ-PKI-ENV-002` | **Status**: Approved |

### 4.2 Paired Verification Specifications

| Test ID | Level | Paired dev ID | Objective | Pass criteria | Fixture | Status |
|---|---|---|---|---|---|---|
| `ATP-PKI-001` | Acceptance | `REQ-PKI-FUN-001`, `REQ-PKI-SEC-001` | Production enrolment and key isolation | CSR signed by HSM, X.509 chain installed and bound to VIN; key export, JTAG and debug certificate attempts fail | Provisioning bench + debugger probe | **Status**: Approved |
| `ATP-PKI-002` | Acceptance | `REQ-PKI-FUN-002`, `REQ-PKI-SEC-002` | Chain, revocation and clock negative matrix | Expired, revoked, tampered, wrong-key-usage and clock-invalid identities all fail closed and emit `SY_PKI_CERT_REVOKED` or `SY_PKI_CLOCK_INVALID` | PKI test CA + CRL/OCSP emulator | **Status**: Approved |
| `ATP-PKI-003` | Acceptance | `REQ-PKI-FUN-003`, `REQ-PKI-PERF-001`..`002` | Key rotation and SecOC freshness continuity | New handle active with incremented counter; old key retired; live MACsec/SecOC traffic uninterrupted | Rotation under live traffic bench | **Status**: Approved |
| `ATP-PKI-004` | Acceptance | `REQ-PKI-SEC-002` | Incident reporting on revocation | Timestamped security event delivered to `ECU-SY-SOC` and invalid identity denied to all consumers | SIEM emulator | **Status**: Approved |
| `ATP-PKI-005` | Acceptance | `REQ-PKI-SEC-003` | RXSWIN per-approval signing identity binding | Dedicated RXSWIN per Regulation No. X approval bound to integrity-validation data; manipulation detected; auditable register consistent | RXSWIN register audit rig | **Status**: Approved |
| `ATP-PKI-006` | Acceptance | `REQ-PKI-DIAG-001`..`002` | Read-only diagnostic identity status and DTCs | `0x29`/`0x27` gated `0x22` DID read; unauthenticated `0x2E`/`0x2F` return NRC `0x33`/`0x34`; health DTCs readable via `0x19` | DoIP/UDS conformance tester | **Status**: Approved |
| `ATP-PKI-007` | Acceptance | `REQ-PKI-DOM-001`, `REQ-PKI-CFG-001`..`002` | Variant calibration and provenance | Correct trust anchors/validity per variant; CRC-corrupt calibration falls back to last-known-good | Variant matrix + NVM corruption test | **Status**: Approved |
| `ATP-PKI-008` | Acceptance | `REQ-PKI-ENV-001` | EMC and thermal enrolment immunity | No certificate store corruption or HSM fault within qualified envelope | UN R10 + thermal chamber | **Status**: Approved |
| `STP-PKI-001` | System | `SYS-PKI-001` | Vehicle-level identity goal | Unique valid identity per ECU/host; revoked or invalid identity blocks dependent operations | Full vehicle HIL | **Status**: Approved |
| `STP-PKI-002` | System | `HAZ-PKI-001` | HARA/TARA coverage consistency | Every TARA-high threat (12.4/19.3/26.1/28.2) has treatment and evidence | Traceability and DFA review | **Status**: Approved |
| `STP-PKI-003` | System | `SYS-PKI-002`, `REQ-PKI-SAFE-001` | Cross-ECU allocation and FFI | Identity faults do not affect safety plane or OTA rollback authority; shared-resource DFA closed | Integrated network + power fault bench | **Status**: Approved |
| `ITP-PKI-001` | Integration | `ARCH-PKI-HWE-001` | HSM hardware trust boundary | Isolated CPU/TRNG/DFlash, bus firewall, atomic counter under power cut | Board-level fault injection | **Status**: Approved |
| `ITP-PKI-002` | Integration | `REQ-PKI-IF-001`, `REQ-PKI-SWE-001` | Crypto Stack and HSM API conformance | CVC/X.509 parsing, non-exportable handles and monotonic counters verified | AP/CP crypto integration bench | **Status**: Approved |
| `ITP-PKI-003` | Integration | `ARCH-PKI-SWC-001`, `REQ-PKI-IF-002` | Status distribution integration | SOME/IP E2E, StbM loss and MACsec/SecOC key distribution consistent | AP integration bench | **Status**: Approved |
| `ITP-PKI-004` | Integration | `REQ-PKI-SAFE-002` | Revocation-cache resource contention | Safety heartbeat and OTA rollback unaffected by cache rebuild storm | Load + safety co-sim | **Status**: Approved |
| `ITP-PKI-005` | Integration | `REQ-PKI-ENV-002` | Atomic certificate and counter NVM | CRC-valid last-known-good state after write interruption | Power-cut integration rig | **Status**: Approved |
| `UTP-PKI-001` | Unit | `MOD-PKI-001` | Module contracts and defensive guards | Bounded ASN.1/DER parser, chain validation, revocation cache, rotation matrix and RXSWIN binding match spec | C/C++ unit harness | **Status**: Approved |
| `UTP-PKI-002` | Unit | `MOD-PKI-002` | MISRA/CERT and boundary tests | Static buffers, bounded recursion, constant-time compares, static analysis clean | Static analysis + fuzz/unit tests | **Status**: Approved |

### 4.3 Status Gates and Implements-Directive Guard

1. `**Status**: Approved` on every `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` artifact is the promotion gate; no draft artifact may be traced as closed.
2. `Implements`-directive guard: a lower-level artifact may claim `Implements: <parent-ID>` only when the parent is Approved, the derived ID appears in the bidirectional traceability matrix below, and its paired test artifact has a pass criterion. Direct jumps from `DOM`/`SYS.1` to `MOD` without `SYS.2`/`SWE.1`/`SWE.2` are rejected.
3. Every `REQ-PKI-*` maps to at least one `ATP-PKI-*`; every `SYS-PKI-*` to `STP-PKI-*`; every `ARCH-PKI-*` to `ITP-PKI-*`; every `MOD-PKI-*` to `UTP-PKI-*`.
4. Joint CSMS/TARA and functional-safety FFI sign-off is required for `HAZ-PKI-001`, `STP-PKI-003` and `ATP-PKI-005` because PKI identity controls OTA package activation and RXSWIN integrity.

### 4.4 Bidirectional Traceability Excerpt

| Use case | REQ | ATP | SYS / HAZ | STP | ARCH | ITP | MOD | UTP |
|---|---|---|---|---|---|---|---|---|
| `UC-PKI-001` | `REQ-PKI-FUN-001`, `REQ-PKI-SEC-001`, `REQ-PKI-IF-001`, `REQ-PKI-ENV-001` | `ATP-PKI-001`, `ATP-PKI-008` | `SYS-PKI-001`, `SYS-PKI-002`, `HAZ-PKI-001` | `STP-PKI-001`, `STP-PKI-002`, `STP-PKI-003` | `ARCH-PKI-HWE-001`, `ARCH-PKI-SWC-001` | `ITP-PKI-001`, `ITP-PKI-002` | `MOD-PKI-001`, `MOD-PKI-002` | `UTP-PKI-001`, `UTP-PKI-002` |
| `UC-PKI-002`, `UC-PKI-005` | `REQ-PKI-FUN-002`, `REQ-PKI-SEC-002`, `REQ-PKI-SAFE-001`..`002`, `REQ-PKI-IF-002` | `ATP-PKI-002`, `ATP-PKI-004`, `ATP-PKI-006` | `SYS-PKI-002`, `HAZ-PKI-001` | `STP-PKI-002`, `STP-PKI-003` | `ARCH-PKI-SWC-001` | `ITP-PKI-003`, `ITP-PKI-004` | `MOD-PKI-001` | `UTP-PKI-001` |
| `UC-PKI-003` | `REQ-PKI-FUN-003`, `REQ-PKI-PERF-001`..`002`, `REQ-PKI-ENV-002` | `ATP-PKI-003` | `SYS-PKI-001`, `SYS-PKI-002` | `STP-PKI-001`, `STP-PKI-003` | `ARCH-PKI-HWE-001`, `ARCH-PKI-SWC-001` | `ITP-PKI-002`, `ITP-PKI-005` | `MOD-PKI-001`, `MOD-PKI-002` | `UTP-PKI-001`, `UTP-PKI-002` |
| `UC-PKI-004` | `REQ-PKI-SEC-003`, `REQ-PKI-DIAG-001`..`002`, `REQ-PKI-CFG-001`..`002` | `ATP-PKI-005`, `ATP-PKI-006`, `ATP-PKI-007` | `SYS-PKI-002`, `HAZ-PKI-001` | `STP-PKI-002`, `STP-PKI-003` | `ARCH-PKI-SWC-001` | `ITP-PKI-003` | `MOD-PKI-001` | `UTP-PKI-001` |

### 4.5 V-Model Development and Verification Arms

```mermaid
flowchart LR
  DOM["DOM REQ-PKI-DOM-001"] --> SYS1["SYS.1 SYS-PKI-001"]
  SYS1 --> HAZ["HAZ HAZ-PKI-001"]
  HAZ --> SYS2["SYS.2 SYS-PKI-002"]
  SYS2 --> HWE["HWE ARCH-PKI-HWE-001"]
  SYS2 --> SWE1["SWE.1 REQ-PKI-SWE-001"]
  SWE1 --> SWE2["SWE.2 ARCH-PKI-SWC-001"]
  SWE2 --> SWE3["SWE.3 MOD-PKI-001"]
  SWE3 --> SWE4["SWE.4 MOD-PKI-002"]
  DOM -. "paired" .-> A1["ATP-PKI-007"]
  SYS1 -. "paired" .-> S1["STP-PKI-001"]
  HAZ -. "paired" .-> S2["STP-PKI-002"]
  SYS2 -. "paired" .-> S3["STP-PKI-003"]
  HWE -. "paired" .-> I1["ITP-PKI-001"]
  SWE1 -. "paired" .-> I2["ITP-PKI-002"]
  SWE2 -. "paired" .-> I3["ITP-PKI-003"]
  SWE3 -. "paired" .-> U1["UTP-PKI-001"]
  SWE4 -. "paired" .-> U2["UTP-PKI-002"]
```

Diagram 3 shows bidirectional pairing for `REQ-PKI-DOM-001` through `MOD-PKI-002`.

---

## 5. SWC Partitioning and Operating-State Machine (SWE.2)

| Dossier SWC ID | Baseline D8 SWC refinement | Partition / runnable / trigger | Interface contract | ASIL / SEC |
|---|---|---|---|---|
| `SWC-PKI-ENROL` | Refines `SWC-SY-PKILIFE` enrolment | AUTOSAR AP SEC partition; `CsrCreate_Run` on provisioning request, `CertInstall_Run` on backend response | Consumes VIN/type-approval identity and HSM CSR handle; outputs installed X.509/CVC chain and installation DTC | SEC |
| `SWC-PKI-REVOC` | Refines `SWC-SY-PKILIFE` validation | AUTOSAR AP SEC partition; `ChainVerify_Run` on status query, `RevocationCheck_Run` cyclic/on cache expiry | Consumes CRL/OCSP/pinned status, StbM time and certificate chain; outputs `CertificateStatus`, `RevocationVerdict`, SOC security event | SEC |
| `SWC-PKI-KEYMGR` | Key lifecycle and SecOC freshness-key distribution | AUTOSAR AP SEC partition; `Rotate_Run` on age/compromise trigger, `Distribute_Run` on key-handle event | Consumes HSM policy and rotation counter; outputs new key handles, monotonic counter and SecOC freshness-group keys | SEC |
| `SWC-PKI-IDENT` | VIN, type-approval and RXSWIN identity binding | AUTOSAR AP SEC partition; `BindIdentity_Run` on enrolment or RXSWIN registration | Consumes VIN, variant coding and UN R156 01 per-approval RXSWIN; outputs signed identity-binding record and read-only DID data | SEC |

**Operating modes of `ECU-SY-PKI`:**

```mermaid
stateDiagram-v2
  [*] --> UNENROLLED
  UNENROLLED --> ENROLLING: Authenticated provisioning request
  ENROLLING --> ACTIVE: HSM CSR signed and X.509 chain installed
  ENROLLING --> DEGRADED: CSR fail or HSM fault
  ACTIVE --> VALIDATING: Certificate status query or cache expiry
  VALIDATING --> ACTIVE: Chain revocation and clock valid
  VALIDATING --> ROTATING: Key age or compromise trigger
  VALIDATING --> REVOKED: Certificate revoked or expired
  ROTATING --> ACTIVE: New handle active and counter incremented
  ROTATING --> DEGRADED: Rotation or distribution fail
  REVOKED --> UNENROLLED: Re-enrolment after valid timebase and identity
  DEGRADED --> ACTIVE: Fault cleared and integrity re-verified
```

Diagram 4 realises `UC-PKI-001`..`005`; `REVOKED` and `DEGRADED` publish fail-closed verdicts to all certificate-dependent consumers.

---

## 6. Per-SWC Design (SWE.3 / SWE.4)

### 6.1 `SWC-PKI-ENROL` — CSR Generation and Certificate Installation

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  VIN["VIN and type approval identity"] --> BIND["SWC-PKI-IDENT identity binding"]
  REQ["Provisioning request over authenticated session"] --> CSR["CsrCreate_Run via HSM PKCS 11 like API"]
  BIND --> CSR
  HSM["ECU-SY-HSM non-exportable key pair"] --> CSR
  CSR --> BACK["OEM PKI CSR response over TLS 1.3 mTLS"]
  BACK --> PARSE["Bounded X.509 and CVC DER parser"]
  PARSE --> CHK["Signature key usage and validity check"]
  CHK --> INST["CertInstall_Run into CRC protected store"]
  INST --> OUT["CertificateStatus and bound key handle"]
  CHK -- "Invalid chain" --> FAIL["Reject and set SY_PKI_CSR_FAIL"]
  PARSE -- "Malformed DER" --> FAIL
```

Diagram 5 cites `REQ-PKI-FUN-001`, `REQ-PKI-IF-001` and `[SRS_CryptoStack_00125]`.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  RESP["Certificate response received"] --> DER{"Bounded ASN.1 DER decode within static buffer"}
  DER -- "No" --> SAFE["Reject certificate and preserve last-known-good chain"]
  DER -- "Yes" --> USAGE{"Key usage and extended key usage match role"}
  USAGE -- "No" --> SAFE
  USAGE -- "Yes" --> SIG{"Chain signature and validity window pass with valid timebase"}
  SIG -- "No" --> SAFE
  SIG -- "Yes" --> REV{"Not revoked in status list"}
  REV -- "No" --> REVH["Set SY_PKI_CERT_REVOKED and notify SWC-SOC"]
  REV -- "Yes" --> BIND{"VIN variant and approval identity match"}
  BIND -- "No" --> SAFE
  BIND -- "Yes" --> COMMIT["Atomic dual-inverted NVM commit and publish handle"]
  SAFE --> DTC["Report SY_PKI_CSR_FAIL to Dem with no actuator effect"]
```

Diagram 6 realises `UC-PKI-001`/`UC-PKI-002` with fail-safe last-known-good retention.

### 6.2 `SWC-PKI-REVOC` and `SWC-PKI-KEYMGR` — Revocation and Rotation Sequence

```mermaid
sequenceDiagram
  participant CON as "Certificate dependent consumer"
  participant REV as "SWC-PKI-REVOC"
  participant STB as "StbM gPTP timebase"
  participant SRC as "CRL OCSP or pinned status list"
  participant KM as "SWC-PKI-KEYMGR"
  participant HSM as "ECU-SY-HSM"
  participant SOC as "ECU-SY-SOC"
  CON->>REV: Request CertificateStatus for signing or TLS identity
  REV->>STB: Query sync status and current time
  STB-->>REV: Sync valid or drift flag
  alt Timebase valid
    REV->>SRC: Query cached or online revocation status
    SRC-->>REV: Good revoked or status unknown
    alt Identity valid and not revoked
      REV-->>CON: Positive CertificateStatus and key handle
    else Revoked expired or unknown
      REV-->>CON: Fail closed denial
      REV->>SOC: Emit timestamped revocation security event
      REV->>KM: Request key rotation if compromise suspected
      KM->>HSM: Generate new non-exportable key and increment counter
      HSM-->>KM: New handle and monotonic counter
      KM->>HSM: Provision SecOC freshness-group keys to target hosts
    end
  else Timebase invalid
    REV-->>CON: Fail closed with SY_PKI_CLOCK_INVALID
    REV->>SOC: Emit timebase loss security event
  end
```

Diagram 7 cites `REQ-PKI-FUN-002`..`003`, `REQ-PKI-SEC-002`, `REQ-PKI-IF-002` and UN R155 Annex 5 threats 12.4/19.3/26.1.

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

