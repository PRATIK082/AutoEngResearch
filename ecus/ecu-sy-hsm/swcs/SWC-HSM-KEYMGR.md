# SWC-HSM-KEYMGR

**Parent ECU:** `ECU-SY-HSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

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
