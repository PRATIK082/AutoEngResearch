# SWC-SOVD-API-SERVER

**Parent ECU:** `ECU-D8-SOVD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

### 4.2 `SWC-SOVD-API-SERVER` — Self-Describing REST/JSON Capability, Data, Fault, Operation & Mode Server

**Role:** Implements the `ara::diag` Diagnostic Management SOVD Server role (`SWS_DM_01369`), representing the DM as an SOVD component (`01372`) and each Diagnostic Server instance/Software Cluster as an SOVD subcomponent (`01373`), dispatching by SOVD path (`01374`). Converts application byte streams to valid SOVD JSON using DEXT `compuMethod` definitions, delivers self-describing capability metadata and enforces standardised modes `communication_control` and `control_dtc_settings`. **Partitioning / safety:** AP R25-11 `ara::diag` DM + `SovdServerInstantiation`, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Egress to client | Authorised REST request | `/capabilities`, `/components`, `/data`, `/faults`, `/operations`, `/modes` JSON responses | ISO 17978-3:2026 / ASAM SOVD error codes; DEXT `compuMethod` |
| Ingress from AP SWCs | Application DID/DTC/operation data via `ara::diag` ports | Typed JSON with semantic unit and scaling per DEXT | Reuses UDS port instance where semantics match (`EXP SOVD` §3.1) |
| Mode control | `communication_control`, `control_dtc_settings` get/set | Mapped `0x28` / `0x85` behaviour via `SWC-SOVD-UDS-CDA` or local DM | Bounded timeout and forced restore |

**Scheduling / calibration:** Event-driven DM request handler with bounded JSON buffer *(illustrative: 16 384 B)*; serialisation WCET <= 20 ms *(illustrative)*. Calibration: `SovdServerInstantiation` component identifier, `SoftwareClusterSovdAddress` mapping, DEXT `DiagnosticSovdProps`, enabled resource set, mode restore timeout *(illustrative: <= 5 s)*.

```mermaid
flowchart TD
  subgraph IN["Authorised SOVD request"]
    REQ["REST request and URI path"]
    AUTH["Scoped role and proximity proof"]
  end
  subgraph CORE["SWC-SOVD-API-SERVER"]
    COMP["Component and subcomponent tree"]
    CAP["Capability description and metadata"]
    DATA["Data and fault mapper"]
    CONV["DEXT compuMethod to JSON converter"]
    OP["Operation dispatcher"]
    MODE["Standardised modes communication_control and control_dtc_settings"]
    RESTORE["Forced mode restore guard"]
  end
  subgraph OUT["Backing services"]
    DM["ara::diag DM and ECU-SY-DEM"]
    CDA["SWC-SOVD-UDS-CDA"]
    UCM["ara::ucm and UCM Diagnostic Application"]
  end
  REQ --> AUTH
  AUTH --> COMP
  COMP --> CAP
  COMP --> DATA
  DATA --> CONV
  AUTH --> OP
  AUTH --> MODE
  CONV --> DM
  OP --> UCM
  OP --> CDA
  MODE --> CDA
  MODE --> RESTORE
  RESTORE -->|"Restore timeout"| CDA
```

```mermaid
flowchart TD
  START["Authorised SOVD request"]
  DEXT{"DEXT component and compuMethod CRC valid"}
  ROLE{"Scoped role permits method"}
  LOCK{"Software Cluster SOVD lock available"}
  CACHE{"Capability catalogue matches signed variant"}
  OK["Dispatch and return self-describing JSON"]
  DENY["HTTP 401 insufficient-access-rights or NRC 0x21 on lock"]
  FALL["HTTP 404 or ISO 17978-3 error_code and emit own DFC"]
  START --> DEXT
  DEXT -->|"No"| FALL
  DEXT -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| LOCK
  LOCK -->|"No"| DENY
  LOCK -->|"Yes"| CACHE
  CACHE -->|"No"| FALL
  CACHE -->|"Yes"| OK
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-SOVD-AUTH-TLS"
  participant S as "SWC-SOVD-API-SERVER"
  participant D as "ECU-SY-DEM and AP SWC"
  C->>A: "GET /data with OAuth token"
  A-->>S: "Scoped read role approved"
  S->>S: "Resolve DiagnosticDataIdentifier and compuMethod"
  S->>D: "Read DID raw byte stream via ara::diag"
  D-->>S: "Raw bytes and status"
  S-->>C: "200 OK self-describing JSON with unit and scaling"
  Note over C,D: "Fault injection: unsupported SOVD 1.1 entity or custom mode"
  C->>S: "GET /area or custom mode request"
  S-->>C: "HTTP 404 and SOVD_MODE_UNSUPPORTED own DFC"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| DEXT `compuMethod` or capability CRC mismatch | Boot and periodic CRC | Disable affected resource, return error, last-known-good mapping | `SOVD_DEXT_CRC` |
| Unsupported SOVD 1.1 entity or custom mode | Capability catalogue check | HTTP 404 / error_code; no UDS dispatch | `SOVD_MODE_UNSUPPORTED` |
| Mode restore timeout | `RESTORE` guard | Force `0x85 01`/`0x28 01` via CDA, cancel operation | `SOVD_MODE_RESTORE_FAIL` |
| JSON buffer overflow risk | Static buffer length guard | Truncate with error status, no heap allocation | `SOVD_JSON_OVERFLOW` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-002`, `REQ-SOVD-FR-004`, `REQ-SOVD-DIA-004`. **Status**: Approved.
