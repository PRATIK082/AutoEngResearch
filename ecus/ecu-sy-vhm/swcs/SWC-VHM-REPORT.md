# SWC-VHM-REPORT

**Parent ECU:** `ECU-SY-VHM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

### 6.3 `SWC-VHM-REPORT` — Workshop, Cloud & OTA Health Report Publisher

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Report inputs"]
    IDX["Degradation index and verdict"]
    RX["RXSWIN compliance summary"]
    DID["Health DID request"]
  end
  subgraph MOD["SWC-VHM-REPORT internals"]
    AUTH["Session and auth level check"]
    PACK["Report builder with sync status"]
    SIGN["HSM signing handle call"]
    QUEUE["Store and forward ring"]
  end
  subgraph OUT["Outputs"]
    SOA["Signed SOME/IP DDS report"]
    UDS["Health DID positive or NRC"]
    SOC["Handoff to ECU-SY-SOC"]
  end
  IDX --> PACK
  RX --> PACK
  DID --> AUTH
  AUTH --> PACK
  PACK --> SIGN
  SIGN --> QUEUE
  QUEUE --> SOA
  QUEUE --> SOC
  AUTH --> UDS
  PACK --> UDS
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Health report or DID request"] --> AUTH["Service requires 0x29 or hardened 0x27 for DID"]
  AUTH -->|"No and DID"| NRC["NRC 0x34 or 0x33 with SEv"]
  AUTH -->|"Yes or internal SOA"| SYNC["StbM sync status available"]
  SYNC -->|"No"| FLAG["Mark sync status unsynchronized in report"]
  SYNC -->|"Yes"| PACK["Pack index verdict RXSWIN and source digests"]
  FLAG --> PACK
  PACK --> SIGN["HSM signing handle valid"]
  SIGN -->|"No"| FALL["Fail closed emit signed report unavailable and SY_VHM_SIGN_FAIL"]
  SIGN -->|"Yes"| ENQ["Non blocking enqueue to SOC and SOA"]
  ENQ --> OUT["Publish report and retain store and forward copy"]
  NRC --> SEV["Report SEv to ECU-SY-SEC"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DCM as "ECU-SY-DCM"
  participant REP as "SWC-VHM-REPORT"
  participant HSM as "ECU-SY-HSM"
  participant SOC as "ECU-SY-SOC"
  participant STBM as "StbM time"
  participant SEC as "ECU-SY-SEC"
  DCM->>REP: "Health DID read in 0x29 secured session"
  REP->>REP: "Verify auth level and DID permissions"
  REP->>STBM: "Read timestamp and sync status"
  STBM-->>REP: "Timestamp and sync status"
  REP->>HSM: "Sign report digest via handle"
  HSM-->>REP: "Signature or fault"
  REP-->>DCM: "Signed health report or NRC 0x34"
  REP->>SOC: "Store and forward handoff for mTLS upload"
  REP->>SEC: "SEv on unauthenticated read or signing fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Authorizing" as AUT
  state "Signing" as SIG
  state "Queueing" as QUE
  state "Degraded evidence" as DEG
  [*] --> IDL
  IDL --> AUT: "DID or periodic report trigger"
  AUT --> SIG: "Auth and pack pass"
  AUT --> DEG: "Auth denied with security event"
  SIG --> QUE: "HSM signature valid"
  SIG --> DEG: "HSM signing unavailable"
  QUE --> IDL: "Published and store-and-forward copy retained"
  DEG --> IDL: "Unsigned or denied status reported"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DegradationIndex_IF`, `RxswinSummary_IF`, `DidRequest_IF`, `AuthLevel_IF`, `StbM_Time`. Outputs: `SignedReport_IF`, `HealthDid_IF`, `SocUpload_IF`, `SecurityEvent_IF`. |
| Scheduling | Event-driven + 60 s checkpoint *(illustrative)*, WCET <= 30 ms; non-blocking enqueue <= 50 us *(illustrative)*. |
| Calibration | Report cadence, ring size *(4 MiB illustrative)*, DID number, signature scope *(pending OEM fleet schema)*. |
| Failure modes | Unauthenticated DID read, HSM signing fault, unsynced timestamp, queue overflow, revoked upload certificate. |
| DTC / UDS | Symbolic `SY_VHM_SIGN_FAIL`, `SY_VHM_QUEUE_FULL` *(illustrative)* via `ECU-SY-DEM`; UDS `0x22` DID, NRC `0x33`/`0x34`. |
| SWE.3 / SWE.4 guards | Static report buffer, sync-status always present, auth checked before pack, bounded ring with overwrite of oldest non-safety record. |
