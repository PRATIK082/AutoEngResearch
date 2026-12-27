# SWC-DCM-AUTH

**Parent ECU:** `ECU-SY-DCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

### 6.3 `SWC-DCM-AUTH` — Authentication & Privilege State

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Auth inputs"]
    AUTH29["0x29 APCE or ACR and optional 0x84 frames"]
    AUTH27["0x27 requestSeed and sendKey fallback"]
    CERT["Tester certificate and CRL"]
  end
  subgraph MOD["SWC-DCM-AUTH internals"]
    CTX["Auth context and nonce"]
    HSMCALL["HSM handle verify and derive"]
    ATT["Attempt and delay counter"]
    SESSKEY["Session key handle store"]
  end
  subgraph OUT["Outputs"]
    LEVEL["Authentication level"]
    KEYH["Session key handle"]
    NRC["NRC 0x33 to 0x37"]
  end
  AUTH29 --> CTX
  AUTH27 --> CTX
  CERT --> CTX
  CTX --> HSMCALL
  HSMCALL --> ATT
  ATT --> LEVEL
  HSMCALL --> SESSKEY
  SESSKEY --> KEYH
  ATT --> NRC
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["0x29 or 0x27 request"] --> MODE["Profile permits 0x29 or requires legacy 0x27"]
  MODE -->|"No supported mode"| NRC["NRC 0x33 securityAccessDenied"]
  MODE -->|"Yes"| TRY["Attempt and delay counters OK"]
  TRY -->|"No"| NRC37["NRC 0x36 exceededNumberOfAttempts or 0x37 requiredTimeDelayNotExpired"]
  TRY -->|"Yes"| VERIFY["HSM verify certificate challenge or HMAC-SHA256 key"]
  VERIFY -->|"Fail"| INC["Increment attempts emit SEv return NRC 0x35 invalidKey"]
  VERIFY -->|"Pass"| DERIVE["Derive 0x84 session key handle if APCE with DHE"]
  DERIVE --> OK["Grant authentication level and session key handle"]
  NRC --> SEV["Report SEv to ECU-SY-SEC"]
  NRC37 --> SEV
  INC --> SEV
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "Authenticated tester"
  participant AUTH as "SWC-DCM-AUTH"
  participant PKI as "ECU-SY-PKI"
  participant HSM as "ECU-SY-HSM"
  participant SVC as "SWC-DCM-SVC"
  TST->>AUTH: "0x29 APCE with tester certificate and DHE public key"
  AUTH->>PKI: "Validate certificate chain and revocation status"
  PKI-->>AUTH: "Trust verdict"
  AUTH->>HSM: "Verify proof and derive session key handle"
  HSM-->>AUTH: "Authentication verdict and non-exportable handle"
  AUTH-->>TST: "Positive response with server challenge or NRC 0x35"
  AUTH->>SVC: "Publish authentication level and key handle"
  TST->>SVC: "0x84 SecuredDataTransmission followed by privileged service"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Locked" as LCK
  state "Challenge issued" as CHG
  state "Authenticated level 1" as L1
  state "Authenticated APCE" as APCE
  state "Auth blocked" as BLK
  [*] --> LCK
  LCK --> CHG: "0x29 or 0x27 request accepted"
  CHG --> APCE: "APCE or ACR proof and DHE pass"
  CHG --> L1: "Legacy 0x27 HMAC-SHA256 key pass"
  CHG --> BLK: "Attempt limit or delay violation"
  CHG --> LCK: "Invalid proof with attempts remaining"
  APCE --> LCK: "Deauthenticate or session change"
  L1 --> LCK: "Deauthenticate or session change"
  BLK --> LCK: "Required time delay expired"
  LCK --> BLK: "Context corruption or HSM fault"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `AuthReq_IF`, `CertStatus_IF`, `HsmHandle_IF`, `AttemptPolicy_IF`. Outputs: `AuthLevel_IF`, `SessionKeyHandle_IF`, `Nrc_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven, WCET <= 50 ms for APCE *(illustrative)*; HSM invocation asynchronous with NRC `0x78` before P2 expiry if needed. |
| Calibration | Max failed attempts, delay curve, session-key lifetime, TLS/`0xE0` mandate per variant *(all illustrative; pending CSMS/TARA)*. |
| Failure modes | Seed prediction, replayed certificate, revoked tester, HSM verification fault, attempt counter overflow, session-key handle reuse. |
| DTC / UDS | Symbolic `SY_DCM_AUTH_FAIL`, `SY_DCM_REPLAY_DETECT` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19` and SEv to `ECU-SY-SOC`; NRC `0x33`..`0x37`. |
| SWE.3 / SWE.4 guards | TRNG-sourced challenge only, constant-time key compare, monotone attempt counter, auth level reset on session change. |
