# SWC-SOVD-UDS-CDA

**Parent ECU:** `ECU-D8-SOVD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

### 4.4 `SWC-SOVD-UDS-CDA` — SOVD-to-UDS Translation & Classic Diagnostic Adapter

**Role:** Functional block that translates SOVD commands into UDS requests based on the predefined ODX SOVD-to-UDS mapping and behaves as an **on-board test client** toward Classic diagnostic addresses via `ECU-SY-DCM`/`ECU-NW-DIAG`, returning translated UDS responses to SOVD clients (`EXP SOVD` §2.3). Modelled SOVD modes `communication_control` and `control_dtc_settings` map to UDS `0x28` and `0x85` with a forced-restore guard. **Partitioning / safety:** AP R25-11 translation block + CP `ECU-SY-DCM` peer, QM / SEC; never fabricates target DTCs.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Authorised SOVD operation/data/fault/mode request + scoped `0x29`-derived role | UDS `0x19`/`0x22`/`0x2E`/`0x2F`/`0x31`/`0x28`/`0x85` request | ODX-defined SOVD-to-UDS mapping; CRC-protected static table |
| Egress | UDS positive response or NRC | SOVD JSON payload or ISO 17978-3 error_code | Role check and target response pass-through; no DTC invention |
| Restore | `0x85 02` / `0x28` session active | Forced `0x85 01`/`0x28 01` on end, abort or <= 5 s timeout *(illustrative)* | Dual-inverted restore-arm word via `ECU-SY-DCM` |

**Scheduling / calibration:** Event-driven CDA handler on SOVD request indication; translation WCET <= 2 ms *(illustrative)* excluding UDS network time; restore guard tick 100 ms *(illustrative)*. Calibration: ODX mapping version, target allowlist, ISO-TP block size/separation time, P2/P2* budgets, restore timeout, RXSWIN DID mapping.

```mermaid
flowchart TD
  subgraph IN["Authorised SOVD layer"]
    API["SWC-SOVD-API-SERVER request"]
    ROLE["Scoped role and standstill condition"]
  end
  subgraph CORE["SWC-SOVD-UDS-CDA"]
    MAP["ODX-defined SOVD-to-UDS mapping table"]
    MODE["Standardised modes to 0x28 and 0x85"]
    TST["On-board UDS test client"]
    GUARD["Dual-inverted restore guard"]
    OWN["Own Dem DFC reporter"]
  end
  subgraph TGT["Classic and AP diagnostic peers"]
    DCM["ECU-SY-DCM"]
    NW["ECU-NW-DIAG and UDSonCAN LIN"]
    UDS["Target ECUs and ECU-SY-DEM"]
  end
  API --> ROLE
  ROLE --> MAP
  MAP --> MODE
  MAP --> TST
  MODE --> TST
  TST --> DCM
  DCM --> NW
  NW --> UDS
  GUARD --> MODE
  MAP -->|"CRC mismatch or unmapped"| OWN
  TST -->|"P2 timeout or NRC"| OWN
  GUARD -->|"Restore timeout"| OWN
```

```mermaid
flowchart TD
  START["Authorised SOVD Classic target request"]
  CRC{"ODX mapping table CRC valid"}
  ALLOW{"Target diagnostic address in allowlist"}
  ROLE{"Scoped role permits mapped UDS SID"}
  MODE{"0x85 02 or 0x28 active"}
  FWD["Forward as on-board UDS test client and arm restore guard"]
  REST["Force 0x85 01 and 0x28 01 on end or timeout"]
  SAFE["Fail closed read-only and emit own DFC"]
  START --> CRC
  CRC -->|"No"| SAFE
  CRC -->|"Yes"| ALLOW
  ALLOW -->|"No"| SAFE
  ALLOW -->|"Yes"| ROLE
  ROLE -->|"No"| SAFE
  ROLE -->|"Yes"| MODE
  MODE -->|"Yes"| FWD
  MODE -->|"No"| FWD
  FWD --> REST
  REST -->|"Confirmed"| FWD
  REST -->|"Timeout"| SAFE
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant S as "SWC-SOVD-API-SERVER"
  participant X as "SWC-SOVD-UDS-CDA"
  participant M as "ECU-SY-DCM"
  participant E as "Classic target ECU"
  C->>S: "GET /faults for Classic subcomponent"
  S->>X: "Mapped fault-read request"
  X->>X: "Check ODX mapping CRC and role"
  X->>M: "On-board test client UDS 0x19 0x02"
  M->>E: "UDSonCAN ISO-TP request"
  E-->>M: "DTC status and snapshot"
  M-->>X: "UDS positive response"
  X-->>S: "SOVD JSON faults with unchanged DTC origin"
  S-->>C: "200 OK"
  Note over C,E: "Fault injection: session aborted with 0x85 02 active"
  X->>M: "Forced 0x85 01 and 0x28 01 before restore timeout"
  M-->>X: "Restore confirmed"
  X->>X: "Log SOVD_MODE_RESTORE_FAIL if timeout"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| ODX mapping CRC mismatch | Boot and periodic CRC | Inhibit translation, load last-known-good | `SOVD_CDA_MAP_CRC` |
| P2/P2* timeout or target bus-off | ISO 14229-2 timer / `CanSM` | Return SOVD error_code, force mode restore | `SOVD_CDA_TIMEOUT`; receiver logs own `U0140-87` *(illustrative)* |
| `0x85 02` restore failure | Restore guard timeout | Forced `0x85 01`/`0x28 01`, abort campaign | `SOVD_MODE_RESTORE_FAIL` |
| Unmapped Classic operation | Signed mapping catalogue | HTTP 404, no UDS frame emitted | `SOVD_CDA_UNMAPPED` |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-FR-003`, `REQ-SOVD-FR-004`, `REQ-SOVD-DIA-001`, `REQ-SOVD-DIA-003`. **Status**: Approved.
