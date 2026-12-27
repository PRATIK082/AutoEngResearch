# SWC-DIAG-UDS-ROUTER

**Parent ECU:** `ECU-NW-DIAG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

### 4.3 `SWC-DIAG-UDS-ROUTER` — UDSonIP to UDSonCAN/LIN Router & OTA Restore Guard

**Role:** Translates the authenticated UDS A_Data into UDSonCAN (ISO 15765-2), UDSonLIN or UDSonIP using a CRC-protected static logical-address map, wraps target responses/NRCs back into DoIP `0x8002`/`0x8003`, and enforces the OTA `0x85 01`/`0x28 01` restore guard on session end, abort or timeout. **Safety/security:** ASIL-B / SEC; never fabricates a target-ECU DTC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Authorised UDS request + scoped role token | Physical or functional UDS request on target bus | ISO-TP segmentation, CRC-protected logical-address map |
| Egress | Target response or NRC | DoIP diagnostic message `0x8002`/`0x8003` | P2/P2* preserved with <= 10 ms added overhead *(illustrative)* |
| OTA | `0x10 0x02`, `0x28`, `0x85 02`, `0x34`–`0x37` | Restore command after session end / <= 5 s timeout *(illustrative)* | Dual-inverted restore-arm word; last-known-good map fallback |

**Scheduling:** `Runnable_Uds_Route` event-driven on Dcm/PduR indication; `Runnable_OtaRestoreGuard` 100 ms *(illustrative)* with <= 5 s forced-restore timeout *(illustrative)*; static ISO-TP buffers *(illustrative: 4096 B rx / tx)*, no dynamic allocation. **Calibration:** logical-address allowlist, functional addressing group, ISO-TP block size / separation time, restore timeout, P2/P2* budgets.

```mermaid
flowchart TD
  subgraph IN["Authenticated ingress"]
    DCM["Dcm A_Data from AUTH-GATE"]
    TOK["Scoped role and SID check"]
  end
  subgraph CORE["SWC-DIAG-UDS-ROUTER"]
    MAP["CRC-protected logical-address map"]
    CAN["CanTp ISO-TP UDSonCAN"]
    LIN["LinTp UDSonLIN"]
    IP["UDSonIP AP services"]
    GUARD["Dual-inverted OTA restore guard"]
    OWN["Own Dem DFC reporter"]
  end
  subgraph TGT["Targets"]
    ZCU["ZCU and rim ECUs"]
    AP["HPC AP diagnostic servers"]
  end
  DCM --> TOK
  TOK --> MAP
  MAP --> CAN
  MAP --> LIN
  MAP --> IP
  CAN --> ZCU
  LIN --> ZCU
  IP --> AP
  GUARD --> CAN
  GUARD --> LIN
  GUARD --> IP
  MAP -->|"CRC mismatch or address absent"| OWN
  GUARD -->|"Restore timeout"| OWN
```

```mermaid
flowchart TD
  START["Authorised UDS request"]
  CRC{"Logical-address map CRC valid"}
  ADDR{"Target logical address in allowlist"}
  SID{"SID permitted by role and session"}
  OTA{"Programming or 0x85 02 active"}
  FWD["Forward with ISO-TP and start restore guard"]
  REST["Force 0x85 01 and 0x28 01 restore"]
  SAFE["Fail closed read-only and emit own Dem DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| ADDR
  ADDR -->|"No"| SAFE
  ADDR -->|"Yes"| SID
  SID -->|"No"| SAFE
  SID -->|"Yes"| OTA
  OTA -->|"Yes"| FWD
  OTA -->|"No"| FWD
  FWD --> REST
  REST -->|"Restore confirmed"| FWD
  REST -->|"Timeout"| SAFE
```

```mermaid
sequenceDiagram
  participant T as "Workshop tester"
  participant R as "SWC-DIAG-UDS-ROUTER"
  participant E as "Target ECU UDSonCAN"
  participant S as "ECU-SY-SAFE"
  T->>R: "0x10 0x02 then 0x28 01 01 then 0x85 02"
  R->>E: "Forward session and communication control"
  E-->>R: "Positive responses"
  R->>R: "Arm dual-inverted restore guard <= 5 s"
  T->>R: "0x34 RequestDownload and 0x36 TransferData"
  R->>E: "ISO-TP segmented flash data"
  Note over T,S: "Fault injection: session aborted before restore"
  R->>S: "Notify diagnostic abort"
  R->>E: "Forced 0x85 01 and 0x28 01 before timeout"
  R-->>T: "DoIP 0x8003 negative ack and restore confirmed"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Logical-address map CRC mismatch | Boot and periodic CRC | Inhibit routing; load last-known-good; read-only workshop mode | `DIAG_ROUTE_CRC` |
| Target logical address absent or bus-off | Map lookup / `CanSM` | DoIP `0x8003` NACK `0x09` target busy *(2025)*; no fabricated target DTC | `DIAG_TARGET_UNREACHABLE`; receiver logs own `U0140-87` *(illustrative)* |
| P2/P2* timeout on target path | ISO 14229-2 timer | Report timeout to tester; force `0x85 01`/`0x28 01` | `DIAG_RESPONSE_TIMEOUT` |
| OTA restore timer expiry | `Runnable_OtaRestoreGuard` | Forced communication/DTC restore, campaign abort | `DIAG_OTA_RESTORE_FAIL` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-FR-002`, `REQ-DIAG-FR-004`, `REQ-DIAG-DIA-003`. **Status**: Approved.
