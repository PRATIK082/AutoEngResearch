# SWC-IF-DKEY-CERT

**Parent ECU:** `ECU-IF-DKEY`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

### 5.2 `SWC-IF-DKEY-CERT` — Secure Element & Certificate Lifecycle

**Block architecture (Diagram D10).** Traces `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-P03`.

```mermaid
flowchart LR
  SE["Secure element and HSM"] --> CV["R_CertVerify chain and revocation"]
  PKI["ECU-SY-PKI via HPC-CENTRAL"] --> CV
  BLE["BLE authentication handshake"] --> KD["R_KeyDerive 12 h max lifetime"]
  NFC["NFC direct-to-applet backup"] --> CV
  CV --> KD
  KD --> RANGE["SWC-IF-DKEY-UWB"]
  CV --> TOKEN["SWC-IF-DKEY-TOKEN"]
  CV -- "expired or revoked" --> DENY["Deny and log B2410"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-DKEY-P03`, `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-S01`.

```mermaid
flowchart TD
  AUTH["Key or certificate use request"] --> SE{"Secure element tamper and brown-out ok"}
  SE -- "No" --> DENY["Destroy session and latch B2410"]
  SE -- "Yes" --> CERT{"Certificate chain and revocation ok"}
  CERT -- "No" --> DENY
  CERT -- "Yes" --> AGE{"Ranging key age below 12 h limit"}
  AGE -- "No" --> REDERIVE["Reject key and require fresh handshake"]
  AGE -- "Yes" --> PASS["Permit ranging key or token input"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D12).** Revoked friend key and 12 h key expiry (traces `UC-IF-DKEY-05`).

```mermaid
sequenceDiagram
  participant PKI as "ECU-SY-PKI"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant RANGE as "SWC-IF-DKEY-UWB"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  PKI->>CERT: Revocation list and key status update
  CERT->>RANGE: Invalidate derived ranging key
  CERT--xTOKEN: Deny certificate validity
  TOKEN->>TOKEN: Hold drive-permission inhibit
  Note over CERT,TOKEN: "12 h maximum ranging-key lifetime enforced"
```

**State machine (Diagram D13).** Traces `REQ-IF-DKEY-P03`, `REQ-IF-DKEY-SEC01`.

```mermaid
stateDiagram-v2
  [*] --> CERT_INIT
  CERT_INIT --> VALID: Chain verified and secure element intact
  VALID --> EXPIRED: Ranging key reaches 12 h lifetime
  VALID --> REVOKED: Revocation or tamper event
  EXPIRED --> VALID: Fresh BLE authentication and key derivation
  REVOKED --> CERT_INIT: Secure element recovery and PKI re-provisioning
  VALID --> DENIED: Chain or revocation check failure
  DENIED --> VALID: Verified status refresh
```

**Inputs / outputs.** `CH_PkiStatus` (TLS 1.3 via `HPC-CENTRAL`), `CH_BleAuth` (in), `CH_NfcApplet` (in), `CH_RangingKey` (out, <= 12 h [R2]), `CH_CertVerdict` (out), `CH_SecEvent` (out). DTCs `B2410`, `B1342`, `U0100` *(illustrative)*; keys never leave secure element/HSM; `0x29` APCE/ACR precedes diagnostic writes [R8].
