# SWC-EN-ISO-TLS

**Parent ECU:** `ECU-EN-ISO15118`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-iso15118.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-iso15118.md).

### 6.1 `SWC-EN-ISO-TLS` — Protocol-to-TLS Mapping and Mutual TLS

**Responsibility:** enforces the strict `-2` → TLS 1.2 and `-20` → TLS 1.3 mTLS mapping, configures cipher suites and curves, manages TLS handshake, alerts and session keys via HSM, and rejects downgrade or plaintext attempts. AUTOSAR AP / SEC partition *(illustrative)*. **Interface contract:** `AppProtocol` from `SWC-EN-ISO-SESSION`, `Cert_Chain` from `SWC-EN-ISO-PNC`, `Tls_Status` (`tls_profile`, `tls_alert`, `peer_verified`), TLS stack / HSM service interface, Dem security events.

```mermaid
flowchart TD
    NEG["Negotiated edition"] --> MAP{"-20 selected"}
    MAP -->|"yes"| M20["Require TLS 1.3 and mutual X.509"]
    MAP -->|"no"| M2["Require TLS 1.2 per -2 profile"]
    M20 --> VER{"Version curve and cipher valid"}
    M2 --> VER
    VER -->|"no"| ABORT["TLS alert close and security DTC"]
    VER -->|"yes"| HS["Handshake via HSM key operations"]
    HS --> OK["Tls_Status VERIFIED and key handle"]
```

```mermaid
flowchart TD
    START["TLS ClientHello or ServerHello"] --> V{"Version is 1.3 for -20 or 1.2 for -2"}
    V -->|"no"| REJECT["Reject downgrade plaintext or mixed TLS"]
    V -->|"yes"| M{"Mutual auth required for -20"}
    M -->|"yes"| CERT{"SECC chain and signature valid"}
    CERT -->|"no"| REJECT
    CERT -->|"yes"| ACCEPT["Handshake accepted"]
    M -->|"no"| LEGACY{"Legacy -2 policy permits no client cert"}
    LEGACY -->|"yes"| ACCEPT
    LEGACY -->|"no"| REJECT
    REJECT --> DTC["Dem security event and session close"]
```

```mermaid
sequenceDiagram
    participant SESS as "SWC-EN-ISO-SESSION"
    participant TLS as "SWC-EN-ISO-TLS"
    participant PNC as "SWC-EN-ISO-PNC"
    participant HSM as "ECU-SY-HSM"
    participant SECC as "Off-board SECC"
    SESS->>TLS: "AppProtocol = -20 or -2"
    TLS->>TLS: "Select TLS 1.3 or TLS 1.2 profile"
    SECC->>TLS: "ServerHello and certificate chain"
    TLS->>PNC: "Validate chain and revocation"
    PNC-->>TLS: "Chain valid or rejected"
    alt "valid and -20"
        TLS->>HSM: "Sign TLS client certificateVerify"
        HSM-->>TLS: "Signature"
        TLS-->>SECC: "Finished with client auth"
        TLS-->>SESS: "Tls_Status VERIFIED PROFILE -20"
    else "downgrade or invalid chain"
        TLS-->>SECC: "TLS alert and close"
        TLS-->>SESS: "Tls_Status REJECTED and Dem event"
    end
```
