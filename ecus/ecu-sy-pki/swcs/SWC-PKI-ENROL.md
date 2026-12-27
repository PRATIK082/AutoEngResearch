# SWC-PKI-ENROL

**Parent ECU:** `ECU-SY-PKI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-pki.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-pki.md).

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
