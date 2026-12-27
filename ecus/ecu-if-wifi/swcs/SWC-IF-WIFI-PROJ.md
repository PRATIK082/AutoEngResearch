# SWC-IF-WIFI-PROJ

**Parent ECU:** `ECU-IF-WIFI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

### 5.2 `SWC-IF-WIFI-PROJ` — Smartphone Projection & VSS/VISS Broker

**Responsibility:** Authenticate projection peers, manage TLS 1.3 and session keys, broker allowlisted VSS/VISS signals through `ECU-NW-CGW`, and request audio focus from `ECU-IF-MFM`. AUTOSAR **Adaptive (AP)** QM partition on `ZCU-FL`. Traces `FR-WIFI-003`, `SEC-WIFI-002`, `IF-WIFI-002`, `IF-WIFI-003`.

#### 5.2.1 Block architecture (Diagram 7 — `flowchart`)

```mermaid
flowchart TD
  BT["BLE discovery and pairing"] --> AUTH["TLS 1.3 and certificate check"]
  WFD["Wi-Fi Direct projection link"] --> AUTH
  AUTH --> SESS["Projection session and key manager"]
  SE["Secure element key store"] --> SESS
  SESS --> VSS["Automotive API Gateway VSS VISS client"]
  GW["ECU-NW-CGW allowlist"] <--> VSS
  SESS --> PUB["phone_proj and media_request publisher"]
  PUB --> ICU["ECU-IF-ICU and ECU-IF-MFM"]
  SESS --> DKEY["Signed UWB ranging key handle to ECU-IF-DKEY"]
  AUTH -- "Auth failed" --> FS["Fail-safe: deny session and emit IdsM event"]
  VSS -- "Write outside allowlist" --> FS
```

#### 5.2.2 Decision flowchart — projection authorisation and fail-safe branch (Diagram 8 — `flowchart`)

Traces `SEC-WIFI-002`, `FR-WIFI-003`, `SAF-WIFI-003`.

```mermaid
flowchart TD
  START["Projection session request"] --> CERT["Peer certificate and TLS 1.3 valid"]
  CERT -- "No" --> FS["Fail-safe: deny session and log IdsM event"]
  CERT -- "Yes" --> GW["VSS VISS allowlist permits requested signals"]
  GW -- "No" --> DENY["Fail-safe: reject signal write with NRC style denial"]
  GW -- "Yes" --> FOCUS["Audio focus token granted by ECU-IF-MFM"]
  FOCUS -- "No" --> HOLD["Hold media and keep driver warning priority"]
  FOCUS -- "Yes" --> ACTIVE["Publish phone_proj and allowlisted VSS fields"]
  ACTIVE --> REVOKE["Cert expired or ranging anomaly"]
  REVOKE -- "Yes" --> TEAR["Fail-safe: tear down session and revoke key handle"]
  REVOKE -- "No" --> ACTIVE
  FS --> END["End"]
  DENY --> END
  HOLD --> END
  TEAR --> END
```

#### 5.2.3 Interaction sequence — projection attach, VSS query and teardown (Diagram 9 — `sequenceDiagram`)

Traces `UC-WIFI-003`, `IF-WIFI-002`, `SEC-WIFI-002`.

```mermaid
sequenceDiagram
  participant CLT as "Projection client"
  participant PROJ as "SWC-IF-WIFI-PROJ"
  participant SEC as "Secure element"
  participant GW as "Automotive API Gateway"
  participant MFM as "ECU-IF-MFM"
  participant ICU as "ECU-IF-ICU"
  CLT->>PROJ: "BLE discovery and Wi-Fi Direct link"
  PROJ->>SEC: "Verify peer certificate and session key"
  SEC-->>PROJ: "Authenticated key handle"
  PROJ->>GW: "Request VSS VISS read allowlist"
  GW-->>PROJ: "Authorised signal set"
  PROJ->>MFM: "Request audio focus token"
  MFM-->>PROJ: "Focus granted or deferred"
  PROJ-->>ICU: "Publish phone_proj and allowlisted signals"
  CLT->>PROJ: "Attempt safety-signal write"
  PROJ-->>CLT: "Denied and IdsM event raised"
  PROJ->>SEC: "Teardown and revoke key handle"
```

#### 5.2.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-WIFI-PROJ`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | BLE/Wi-Fi Direct peer identity, TLS 1.3 credentials, secure-element key handles, VSS/VISS allowlist, `audio_focus_token` | [R6][R8] |
| Outputs | `phone_proj`, `uwb_range` relay to `ECU-IF-DKEY`, allowlisted VSS queries, IdsM events | D5 §6 + *(assumption)* |
| Scheduling | Event-driven session setup within 300 ms *(illustrative)*; 100 ms key-expiry check *(illustrative)* | *(illustrative)* |
| Calibration | Ranging key lifetime 12 h [R8], session inactivity timeout *(illustrative 5 min)*, VSS/VISS permission map | [R8] + *(illustrative)* |
| Failure modes / DTC | Authentication failure or revoked cert `U3000` *(illustrative)*; projection link loss `U2101` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` `phone_proj` DID; `0x29` Authentication before `0x2E` pairing-policy writes; `0x27` SecurityAccess remains distinct legacy service [R5] | [R5] + *(assumption)* |
