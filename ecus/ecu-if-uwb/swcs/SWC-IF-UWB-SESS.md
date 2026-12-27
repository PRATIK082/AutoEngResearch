# SWC-IF-UWB-SESS

**Parent ECU:** `ECU-IF-UWB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

### 5.3 `SWC-IF-UWB-SESS` — Ranging Session, URSK Lifecycle and Anti-Replay

**Block architecture (Diagram D14).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-SEC03`.

```mermaid
flowchart LR
  HSM["ECU-SY-HSM URSK and IRS store"] --> KL["R_KeyLifecycle 12 h max"]
  DKEY["ECU-IF-DKEY BLE handshake"] --> KL
  PKI["ECU-SY-PKI revocation status"] --> KL
  KL --> SC["R_SessionSchedule anchor slots"]
  SC --> FC["R_FreshnessCheck rolling counter"]
  FC -- "fresh" --> STS["SWC-IF-UWB-STS"]
  FC -- "replay or expired key" --> DENY["Abort session and latch B2410"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D15).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-SEC03`.

```mermaid
flowchart TD
  REQ["Ranging session request"] --> HSM{"HSM tamper and brown-out ok"}
  HSM -- "No" --> DENY["Destroy URSK and latch B2410"]
  HSM -- "Yes" --> AGE{"URSK age below 12 h and not revoked"}
  AGE -- "No" --> REDERIVE["Reject and require fresh BLE handshake"]
  AGE -- "Yes" --> CNT{"Rolling counter inside window assumption"}
  CNT -- "No" --> DENY
  CNT -- "Yes" --> SCHED["Schedule anchor slots and issue session nonce"]
  DENY --> SOC["gPTP security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D16).** Ranging-key expiry and revocation (traces `UC-IF-UWB-06`).

```mermaid
sequenceDiagram
  participant PKI as ECU-SY-PKI
  participant HSM as ECU-SY-HSM
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant REP as SWC-IF-UWB-REP
  PKI->>HSM: Revocation status and key destruction command
  HSM->>SESS: Invalidate active URSK
  SESS--xSTS: Stop anchor ranging slots
  SESS->>REP: Force fail-deny range_verdict
  Note over HSM,SESS: 12 h maximum ranging-key lifetime enforced
```

**State machine (Diagram D17).** Traces `REQ-IF-UWB-P03`, `REQ-IF-UWB-SEC01`.

```mermaid
stateDiagram-v2
  state "Session Idle" as SESS_IDLE
  state "Key Active" as KEY_ACTIVE
  state "Ranging Scheduled" as SCHEDULED
  state "Key Expired" as KEY_EXPIRED
  state "Key Revoked" as KEY_REVOKED
  [*] --> SESS_IDLE
  SESS_IDLE --> KEY_ACTIVE: CCC handshake key derived in HSM
  KEY_ACTIVE --> SCHEDULED: Anchor slots and nonce issued
  SCHEDULED --> KEY_ACTIVE: Session closed with valid counter
  KEY_ACTIVE --> KEY_EXPIRED: 12 h lifetime reached
  KEY_ACTIVE --> KEY_REVOKED: Revocation or HSM tamper
  KEY_REVOKED --> SESS_IDLE: Key destruction and re-provisioning
  KEY_EXPIRED --> SESS_IDLE: Key destruction and fresh handshake
```

**Inputs / outputs.** `CH_HandshakeKey` (from `ECU-IF-DKEY`), `CH_PkiStatus`, `CH_HsmStatus`, `CH_SessionNonce` (out to `STS`), `CH_RangingKey` (out to `STS` via HSM), `CH_SecEvent` (out to `REP`). DTCs `B2410`, `B1342`, `U0100` *(illustrative)*; `0x29` APCE/ACR precedes diagnostic writes [R13].
