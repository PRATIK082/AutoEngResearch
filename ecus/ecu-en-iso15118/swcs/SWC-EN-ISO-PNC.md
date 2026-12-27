# SWC-EN-ISO-PNC

**Parent ECU:** `ECU-EN-ISO15118`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

### 6.3 `SWC-EN-ISO-PNC` — Certificate Chains, Revocation and Contract Provisioning

**Responsibility:** validates SECC and CPO certificate chains, enforces curve/cipher policy and OCSP/CRL revocation, manages vehicle contract certificate installation with CRC and monotonic version, and denies PnC on expiry or revocation. AUTOSAR AP / SEC partition *(illustrative)*. **Interface contract:** `Cert_Chain` to `SWC-EN-ISO-TLS`, `ECU-SY-PKI` trust store, `ECU-SY-HSM` key operations, `cert_status` DID and Dem events.

```mermaid
flowchart TD
    CHAIN["SECC or contract chain"] --> DEPTH{"Chain depth and sub-CA policy OK"}
    DEPTH -->|"no"| DENY["Deny PnC and log cert DTC"]
    DEPTH -->|"yes"| SIG{"Signatures and curve policy valid"}
    SIG -->|"no"| DENY
    SIG -->|"yes"| REV{"OCSP or CRL status good"}
    REV -->|"no"| DENY
    REV -->|"yes"| VALID["cert_status VALID and timebase checked"]
```

```mermaid
flowchart TD
    REQ{"CertificateInstallation or Update"} -->|"no"| CHECK["Validate existing chain on session start"]
    REQ -->|"yes"| AUTH{"0x29 auth or TLS authenticated session"}
    AUTH -->|"no"| DENY["NRC 0x33 and deny installation"]
    AUTH -->|"yes"| VER{"New chain signatures revocation and version"}
    VER -->|"no"| DENY
    VER -->|"yes"| STORE["HSM and NvM CRC store with monotonic version"]
    CHECK --> DENY
```

```mermaid
sequenceDiagram
    participant PKI as "ECU-SY-PKI"
    participant PNC as "SWC-EN-ISO-PNC"
    participant HSM as "ECU-SY-HSM"
    participant TLS as "SWC-EN-ISO-TLS"
    participant SECC as "Off-board SECC"
    SECC->>PNC: "SECC certificate chain and OCSP response"
    PNC->>PKI: "Load trust anchors and CRL"
    PNC->>PNC: "Validate chain depth signatures and revocation"
    alt "revoked or expired"
        PNC->>TLS: "Deny PnC"
    else "valid"
        PNC->>HSM: "Access vehicle contract key handle"
        PNC-->>TLS: "Chain valid for mTLS"
    end
```
