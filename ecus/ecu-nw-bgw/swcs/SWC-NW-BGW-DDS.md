# SWC-NW-BGW-DDS

**Parent ECU:** `ECU-NW-BGW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

### 4.2 `SWC-NW-BGW-DDS` — DDS Participant Discovery & QoS Compatibility

**Role:** Validates DDS participant discovery and endpoint announcements against a signed domain/participant allowlist, DDS Security credentials and QoS compatibility rules (reliability, durability, liveliness, deadline, history) before exposing endpoints. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-BGW-FR-002, REQ-BGW-SEC-001, REQ-BGW-SEC-002, REQ-BGW-IF-002`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Discovery | DDS participant / endpoint discovery messages, domain ID, partition, Topic, QoS set | Validated participant/endpoint set | AUTOSAR AP R24-11 DDS Protocols; DDS Security |
| Credentials | Identity certificate / permissions from HSM, TLS/DDS Security session | Authentication verdict | `ara::crypto` + DDS Security Integration TR |
| Status | QoS mismatch, identity failure, liveliness loss | Service-absence flag, SEv, `Dem` DFC | StbM-timestamped QSEv |

**Scheduling:** `Runnable_DdsDiscovery` event-driven; `Runnable_DdsLiveliness` 50 ms *(illustrative)*; bounded participant cache <= 512 *(illustrative)*.

```mermaid
flowchart LR
  subgraph IN["DDS discovery inputs"]
    PART["DDS participant and endpoint announcements"]
    ALLOW["Signed domain partition and Topic allowlist"]
    CRED["DDS Security identity and permissions"]
  end
  subgraph CORE["SWC-NW-BGW-DDS"]
    AUTH["Identity and permissions verification"]
    QOS["QoS compatibility comparator"]
    LIVE["Liveliness and lease monitor"]
    PUB["Validated participant publisher"]
    SEV["QSEv and Dem reporting"]
  end
  subgraph OUT["Outputs"]
    CLIENTS["HPC-ADAS and HPC-COCKPIT DDS domain"]
    HLT["SWC-NW-BGW-HEALTH"]
  end
  PART --> AUTH
  ALLOW --> AUTH
  CRED --> AUTH
  AUTH --> QOS
  QOS --> LIVE
  LIVE --> PUB
  PUB --> CLIENTS
  AUTH --> SEV
  QOS --> SEV
  LIVE --> SEV
  LIVE --> HLT
```

```mermaid
flowchart TD
  START["DDS participant or endpoint discovered"]
  ALLOW{"Domain partition Topic in signed allowlist"}
  AUTH{"DDS Security identity and permissions valid"}
  QOS{"Publisher subscriber QoS compatible"}
  LIVE{"Liveliness lease active"}
  PUB["Expose endpoint to authorised DDS clients"]
  REJECT["Quarantine participant and emit QSEv BGW_DDS_AUTH_FAIL or BGW_QOS_MISMATCH"]
  ABSENT["Publish service absence and withdraw endpoint"]
  START --> ALLOW
  ALLOW -->|"No"| REJECT
  ALLOW -->|"Yes"| AUTH
  AUTH -->|"No"| REJECT
  AUTH -->|"Yes"| QOS
  QOS -->|"No"| REJECT
  QOS -->|"Yes"| LIVE
  LIVE -->|"Yes"| PUB
  LIVE -->|"No"| ABSENT
```

```mermaid
sequenceDiagram
  participant P as "DDS participant HPC-ADAS"
  participant DDS as "SWC-NW-BGW-DDS"
  participant SEC as "ara-crypto and DDS Security"
  participant C as "DDS client HPC-COCKPIT"
  participant IDSM as "ECU-NW-FW IdsM"
  P->>DDS: "Participant discovery with QoS and identity token"
  DDS->>SEC: "Verify identity and permissions"
  SEC-->>DDS: "Authenticated"
  DDS->>DDS: "Compare reliability durability deadline and liveliness QoS"
  DDS->>C: "Expose compatible endpoint"
  Note over DDS,IDSM: "Fault injection: incompatible deadline QoS"
  P->>DDS: "Participant discovery with incompatible QoS"
  DDS--xC: "Withhold endpoint and publish absence"
  DDS->>IDSM: "SEv BGW_QOS_MISMATCH with StbM timestamp"
```

```mermaid
stateDiagram-v2
  [*] --> DISCOVERING
  DISCOVERING --> AUTHENTICATING: "Participant in allowlist"
  DISCOVERING --> REJECTED: "Unlisted domain or Topic"
  AUTHENTICATING --> QOS_CHECK: "DDS Security identity valid"
  AUTHENTICATING --> REJECTED: "Identity or permissions invalid"
  QOS_CHECK --> ACTIVE: "QoS compatible and liveliness OK"
  QOS_CHECK --> REJECTED: "QoS mismatch"
  ACTIVE --> LEASE_EXPIRED: "Liveliness lease not renewed"
  LEASE_EXPIRED --> DISCOVERING: "Participant rediscovered"
  REJECTED --> DISCOVERING: "Quarantine expired and credentials updated"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| DDS Security authentication failure | Identity/permissions verification | Quarantine participant, publish absence | `BGW_DDS_AUTH_FAIL` + QSEv |
| QoS incompatibility | Reliability/durability/deadline comparator | Withhold endpoint; no silent QoS downgrade | `BGW_QOS_MISMATCH` + QSEv |
| Liveliness lease expiry | Lease monitor 50 ms *(illustrative)* | Withdraw endpoint, publish absence | `BGW_ENDPOINT_TIMEOUT` |

---
