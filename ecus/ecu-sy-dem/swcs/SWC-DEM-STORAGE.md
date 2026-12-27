# SWC-DEM-STORAGE

**Parent ECU:** `ECU-SY-DEM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dem.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dem.md).

### 6.3 `SWC-DEM-STORAGE` — Freeze Frame, Extended Data & NvM Persistence

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Storage inputs"]
    SNAP["Freeze frame DID list"]
    EXT["Extended data records"]
    TIME["StbM time and sync status"]
  end
  subgraph MOD["SWC-DEM-STORAGE internals"]
    PACK["Record packing and bounds check"]
    CRC["CRC-checked dual copy commit"]
    TAG["HSM integrity tag for security events"]
    READ["Authenticated readout builder"]
  end
  subgraph OUT["Outputs"]
    NVM["NvM blocks"]
    RESP["0x19 snapshot and extended data"]
    DEM["Dem self fault"]
  end
  SNAP --> PACK
  EXT --> PACK
  TIME --> PACK
  PACK --> TAG
  TAG --> CRC
  CRC --> NVM
  CRC --> DEM
  NVM --> READ
  READ --> RESP
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Freeze frame or extended data request"] --> BOUND["Record size within configured DID list"]
  BOUND -->|"No"| FALL["Reject and report SY_DEM_SNAPSHOT_SIZE"]
  BOUND -->|"Yes"| TAG["Security relevant event requires HSM integrity tag"]
  TAG -->|"Tag fail"| FALL
  TAG -->|"Pass or not required"| DUAL["Dual copy CRC checked NvM write"]
  DUAL -->|"Write fault"| LKGOOD["Roll back to last known good CRC valid block and report SY_DEM_NVM_FAULT"]
  DUAL -->|"Pass"| ACK["Acknowledge maturity and serve 0x19 readout"]
  LKGOOD --> ACK
  FALL --> DEM["Report to Dem self event"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant MAT as "SWC-DEM-MATURITY"
  participant STOR as "SWC-DEM-STORAGE"
  participant STBM as "StbM time"
  participant HSM as "ECU-SY-HSM"
  participant NVM as "NvM dual copy"
  participant DCM as "ECU-SY-DCM"
  MAT->>STOR: "Capture freeze frame for confirmed DTC"
  STOR->>STBM: "Read timestamp and sync status"
  STBM-->>STOR: "Timestamp and sync status"
  STOR->>HSM: "Request integrity tag for security relevant record"
  HSM-->>STOR: "Tag over handle or not required"
  STOR->>NVM: "Atomic dual copy CRC checked commit"
  NVM-->>STOR: "Commit status or fault"
  STOR-->>MAT: "Snapshot commit acknowledgement"
  DCM->>STOR: "0x19 0x04 snapshot request"
  STOR-->>DCM: "CRC verified freeze frame or NRC 0x31"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Idle" as IDL
  state "Packing" as PAC
  state "Tagging" as TAG
  state "Committing" as COM
  state "Verified stored" as VER
  state "Fallback" as FB
  [*] --> IDL
  IDL --> PAC: "Snapshot or readout request"
  PAC --> TAG: "Security relevant event"
  PAC --> COM: "Standard event"
  TAG --> COM: "Integrity tag valid"
  TAG --> FB: "Tag service fault"
  COM --> VER: "Dual copy CRC commit pass"
  COM --> FB: "Torn write or CRC mismatch"
  VER --> IDL: "Record served"
  FB --> IDL: "Last known good record retained and self fault reported"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `SnapshotReq_IF`, `ExtendedData_IF`, `StbM_Time`, `HsmTag_IF`. Outputs: `NvmWrite_IF`, `Readout_IF`, `DemSelfFault_IF`. |
| Scheduling | Event-driven, store WCET <= 2 ms *(illustrative)*; readout bounded by P2/P2* budgets. |
| Calibration | DTC slots *(200-500 illustrative)*, NvM allocation *(8-32 kB illustrative)*, freeze-frame DID list *(1-4 records illustrative)*. |
| Failure modes | Torn NvM write, CRC fault, tampered snapshot, oversized DID list, unsynchronised timestamp, HSM tag denial. |
| DTC / UDS | Symbolic `SY_DEM_NVM_FAULT`, `SY_DEM_SNAPSHOT_SIZE` *(illustrative)*; UDS `0x19 0x04`/`0x06`, NRC `0x31` on out-of-range record. |
| SWE.3 / SWE.4 guards | Dual-copy active/inactive block swap with CRC and sequence counter, static record buffer, bounds check before pack, integrity tag for security records. |
