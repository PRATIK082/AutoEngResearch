# ECU-SY-PKI Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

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
