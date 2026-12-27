# SWC-IF-DKEY-UWB

**Parent ECU:** `ECU-IF-DKEY`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-dkey.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-dkey.md).

### 5.1 `SWC-IF-DKEY-UWB` — Distance-Bound Ranging & Anti-Relay

**Block architecture (Diagram D6).** Traces `REQ-IF-DKEY-F01`, `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-P01`.

```mermaid
flowchart LR
  ANC["Distributed UWB anchors"] --> STS["R_StsCheck IEEE 802.15.4z HRP STS"]
  KEY["12 h ranging key from CERT"] --> STS
  STS --> FUSE["R_AnchorFusion ToF geometry"]
  FUSE --> BOUND["R_RangeBound distance and rolling counter"]
  BOUND -- "pass" --> TOKEN["SWC-IF-DKEY-TOKEN"]
  BOUND -- "relay or replay" --> DENY["Fail deny and B2421"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-DKEY-SEC01`, `REQ-IF-DKEY-S03`.

```mermaid
flowchart TD
  SESS["UWB ranging session"] --> STS{"STS valid and key age below 12 h"}
  STS -- "No" --> DENY["Reject session and log B2421"]
  STS -- "Yes" --> GEO{"Anchor geometry plausible"}
  GEO -- "No" --> DENY
  GEO -- "Yes" --> BOUND{"Range within zone bound and counter fresh assumption"}
  BOUND -- "No" --> DENY
  BOUND -- "Yes" --> PASS["Forward distance verdict to TOKEN"]
  DENY --> SOC["gPTP stamped security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** Relay attack rejection (traces `UC-IF-DKEY-02`).

```mermaid
sequenceDiagram
  participant PHONE as "Handset secure element"
  participant BLE as "ZCU-FL BLE"
  participant UWB as "SWC-IF-DKEY-UWB"
  participant CERT as "SWC-IF-DKEY-CERT"
  participant TOKEN as "SWC-IF-DKEY-TOKEN"
  BLE->>CERT: BLE authentication handshake and certificate
  CERT->>UWB: Derived ranging key with 12 h lifetime
  UWB->>PHONE: UWB secure ranging with STS
  PHONE--xUWB: Relayed response from distant attacker
  UWB->>UWB: Distance-bound and rolling-counter check fails
  UWB--xTOKEN: Deny range verdict and assert inhibit
```

**State machine (Diagram D9).** Traces `REQ-IF-DKEY-F01`, `REQ-IF-DKEY-SEC01`.

```mermaid
stateDiagram-v2
  [*] --> RANGE_IDLE
  RANGE_IDLE --> RANGING: BLE authentication and valid ranging key
  RANGING --> ZONE_PASS: STS range and counter valid
  RANGING --> RELAY_DENY: Relay replay or STS fault
  ZONE_PASS --> RANGE_IDLE: Session closed
  RELAY_DENY --> RANGE_IDLE: Security event logged and fresh session
  RANGE_IDLE --> WAKE_HOLD: Stay-alive shed level active
  WAKE_HOLD --> RANGE_IDLE: Supply restored
```

**Inputs / outputs.** `CH_AnchorToF` (UWB HRP with STS), `CH_RangingKey` (from `CERT`, <= 12 h lifetime [R2]), `CH_RangeVerdict` (out to `TOKEN`), `CH_SecEvent` (out to `SOC`). DTCs `B2421`, `B2410`, `U0100` *(illustrative)*; `0x31` ranging calibration requires `0x29`/`0x27` and aborts in drive state *(assumption)*.
