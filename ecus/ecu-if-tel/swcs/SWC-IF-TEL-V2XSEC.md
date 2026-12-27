# SWC-IF-TEL-V2XSEC

**Parent ECU:** `ECU-IF-TEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

### 5.2 `SWC-IF-TEL-V2XSEC` — V2X/PC5 & Security Credential Manager

**Responsibility:** PC5 unicast credential/key-hierarchy lifecycle (`KNRP`, `KNRP-sess`, `NRPIK`, `NRPEK`), security-policy decision, back-end mutual TLS 1.3 and MACsec credential supervision, HSM key-handle management, allowlist enforcement and security-event reporting. V2X message origination remains in `ECU-AD-V2X` [R1][R2][R3]. Traces `FR-TEL-002`, `FR-TEL-005`, `SEC-TEL-001`..`SEC-TEL-005`, `IF-TEL-005`.

#### 5.2.1 Block architecture (Diagram 7 — `flowchart`)

```mermaid
flowchart TD
  HSM["HSM and secure element"] --> CRED["Long-term credential store"]
  PKI["ECU-SY-PKI provisioning"] --> CRED
  POL["PC5 security policy PSID and ITS-AID"] --> DEC["Security policy decision engine"]
  CRED --> KDF["KNRP and KNRP-sess derivation"]
  KDF --> UP["NRPIK and NRPEK key handles"]
  UP --> PC5IF["PC5-S PC5-RRC PC5-U protection check"]
  DEC --> PC5IF
  TLS["TLS 1.3 mutual auth and pin store"] --> BACK["Back-end tunnel supervisor"]
  CRED --> TLS
  BACK --> FW["ECU-SY-SEC allowlist and MACsec"]
  PC5IF --> AUDIT["Security event and gPTP logger"]
  BACK --> AUDIT
  FW --> AUDIT
  AUDIT --> SOC["ECU-SY-SOC"]
  AUDIT --> DEM["ECU-SY-DEM"]
```

#### 5.2.2 Decision flowchart — PC5 security policy and credential gate (Diagram 8 — `flowchart`)

Traces `FR-TEL-005`, `SEC-TEL-002`, `IF-TEL-005`; enforces `REQUIRED` / `PREFERRED` / `NOT NEEDED` semantics and NULL-algorithm rejection from 3GPP TS 33.536 clause 5.3.3.1.4.3 [R2].

```mermaid
flowchart TD
  REQ["V2X service or back-end session request"] --> TYPE["Is it PC5 unicast"]
  TYPE -- "No" --> TLS["Verify mutual TLS 1.3 and pinned cert"]
  TLS -- "Invalid" --> REJECT["Reject session and log security event"]
  TLS -- "Valid" --> ALLOW["Publish allowlisted service"]
  TYPE -- "Yes" --> POL["Read provisioned security policy"]
  POL --> REQVAL["Signalling integrity REQUIRED"]
  REQVAL -- "REQUIRED" --> NULLCHK["Non-NULL algorithm and MAC valid"]
  NULLCHK -- "No" --> REJECT
  NULLCHK -- "Yes" --> KEY["KNRP and KNRP-sess available"]
  REQVAL -- "PREFERRED or NOT NEEDED" --> KEY
  KEY -- "No" --> DERIVE["Derive keys via HSM from long-term credentials"]
  KEY -- "Yes" --> REPLAY["PDCP COUNT and replay check"]
  DERIVE --> REPLAY
  REPLAY -- "Replay detected" --> REJECT
  REPLAY -- "Fresh" --> CTX["Install per-link security context"]
  CTX --> ALLOW
  ALLOW --> END["Report to ECU-AD-V2X or ECU-NW-CGW"]
  REJECT --> END
```

#### 5.2.3 Interaction sequence — PC5 unicast security establishment (Diagram 9 — `sequenceDiagram`)

Traces `UC-TEL-005`, `SEC-TEL-002`, `IF-TEL-005`; mirrors the `Direct Communication Request` / `Direct Auth and Key Establish` / `Direct Security Mode Command` flow in 3GPP TS 33.536 clause 5.3.3.1.3.2 [R2].

```mermaid
sequenceDiagram
  participant PEER as "Peer UE over NR PC5"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant SEC as "SWC-IF-TEL-V2XSEC"
  participant HSM as "HSM and credential store"
  participant SOC as "ECU-SY-SOC"
  MOD->>SEC: "V2X service request with PSID and policy"
  SEC->>HSM: "Request long-term credential handle"
  HSM-->>SEC: "Non-extractable credential handle"
  MOD->>PEER: "Direct Communication Request with Key_Est_Info"
  PEER->>MOD: "Direct Auth and Key Establish with Key_Est_Info"
  MOD->>SEC: "Authenticate and derive KNRP"
  SEC->>HSM: "Derive KNRP then KNRP-sess then NRPIK and NRPEK"
  HSM-->>SEC: "Key handles and KNRP ID 32-bit"
  PEER->>MOD: "Direct Security Mode Command with KNRP ID MSB"
  MOD->>PEER: "Direct Security Mode Complete with KNRP ID LSB"
  Note over MOD,PEER: "REQUIRED policy rejects NULL integrity and replayed PDCP COUNT"
  MOD->>PEER: "Protected PC5-S, PC5-RRC and PC5-U traffic"
  SEC->>SOC: "gPTP-stamped credential and policy event"
```

#### 5.2.4 State machine — credential and security-context states (Diagram 10 — `stateDiagram-v2`)

Traces `SWE3-TEL-001` and 3GPP TS 33.536 clause 5.3.3.1.2.2 security states [R2].

```mermaid
stateDiagram-v2
  state "Provisioned_Security" as C0
  state "Partial_Security" as C1
  state "Full_Security" as C2
  state "Policy_Reject" as C3
  state "Credential_Revoked" as C4
  state "BackEnd_TLS_Active" as C5
  [*] --> C0: "Long-term credentials loaded"
  C0 --> C1: "KNRP derived and retained"
  C1 --> C2: "KNRP-sess NRPIK NRPEK installed"
  C2 --> C1: "Unicast link released and keys deleted"
  C0 --> C3: "NULL algorithm under REQUIRED policy"
  C1 --> C3: "Replay or MAC failure"
  C3 --> C1: "Security reset and re-auth"
  C0 --> C4: "Revocation list or PKI expiry"
  C4 --> C0: "New credential provisioned"
  C0 --> C5: "Mutual TLS 1.3 pinned tunnel established"
  C5 --> C3: "Certificate pin mismatch"
  C2 --> C0: "Rekey complete"
```

#### 5.2.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | Long-term credentials and HSM handles, PKI provisioning / revocation, PC5 security policy per PSID/ITS-AID and Geographical Area, `Key_Est_Info`, `KNRP ID` / `KNRP-sess ID`, PDCP MAC/COUNT, back-end certificate chain, gPTP time | [R2][R3] |
| Outputs | `v2x_service_authorization`, per-link key handles (`NRPIK`, `NRPEK`), policy accept/reject verdict, `tls_session_state`, `macsec_key_state`, gPTP-stamped security events | [R2][R3] + D5 `SEC-IF-001` / `SEC-IF-002` |
| Scheduling | Event-driven PC5 security handlers on `HPC-CENTRAL` AP security partition *(assumption)*; TLS session supervision 100 ms cyclic *(illustrative)*; revocation-list refresh 24 h *(illustrative)*; security-event flush 10 ms bounded *(illustrative)* | *(illustrative / assumption)* |
| Calibration | Security policy per PSID/ITS-AID (`REQUIRED` for safety-relevant services *(assumption)*), `KNRP` refresh interval *(illustrative)*, certificate pin set and rotation window *(assumption)*, replay window depth *(illustrative)*, CSMS monitoring thresholds [R3] | [R2][R3] + *(illustrative / assumption)* |
| Failure modes / DTC | Certificate pin mismatch or expired credential -> `U3000` + security event *(illustrative)*; NULL-algorithm downgrade -> policy reject + security event [R2]; HSM fault -> `B1342` *(illustrative)*; back-end auth loss -> `U2103` *(illustrative)*; revoked credential -> `B22A1` *(illustrative)* | [R2][R3] + *(illustrative)* |
| UDS handling | `0x29` SecurityAccess required before `0x2E` coding or `0x31` credential self-test [R6]; `0x22` reads TLS/key-state DID *(illustrative)*; forensic log retrieval gated by `0x29` with ASCII-only audit identifiers | [R3][R6] + *(assumption)* |
