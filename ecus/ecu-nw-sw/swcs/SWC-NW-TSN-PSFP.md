# SWC-NW-TSN-PSFP

**Parent ECU:** `ECU-NW-SW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

### 4.3 `SWC-NW-TSN-PSFP` — Per-Stream Policing & FRER Redundancy Engine

**Role:** Implements IEEE 802.1Qci per-stream filtering and policing (PSFP) and IEEE 802.1CB / 802.1CBdb frame replication and elimination over rings A/B, with transparent-proxy support. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-SW-FR-002, REQ-SW-FR-003, REQ-SW-PERF-004, REQ-SW-SEC-001`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | Per-port frames, signed stream-ID table, committed/peak burst parameters | Stream gate / token-bucket verdict | IEEE 802.1Qci; SEv on violation |
| Redundancy | Critical stream list, plane A/B link status, FRER sequence numbers | Replicated R-TAG frames, eliminated duplicates, elimination-gap counter | IEEE 802.1CB / 802.1CBdb stream identification |
| Health | Link down, sequence gap, policer drops | `Dem` DFC, `planeHealth` flag | Dual-inverted plane state |

**Scheduling:** Hardware PSFP/FRER in data path; control-plane `Runnable_PsfpMonitor` 10 ms *(illustrative)*, `Runnable_FrerHistorySweep` 10 ms *(illustrative)*.

```mermaid
flowchart LR
  subgraph IN["Ingress streams"]
    A["Ring A ingress"]
    B["Ring B ingress"]
    TBL["Signed Qci and FRER tables"]
  end
  subgraph CORE["SWC-NW-TSN-PSFP"]
    ID["Stream identification"]
    GATE["802.1Qci stream gate and token bucket"]
    REPL["802.1CB replication R-TAG"]
    ELIM["802.1CB sequence history elimination"]
    GAP["Elimination gap and plane health"]
  end
  subgraph OUT["Egress"]
    FWD["Valid unique frame to TAS"]
    MIR["Violation copy to IDS mirror"]
  end
  A --> ID
  B --> ID
  TBL --> GATE
  TBL --> REPL
  ID --> GATE
  GATE -->|"Pass"| REPL
  GATE -->|"Violation"| MIR
  REPL --> ELIM
  ELIM --> FWD
  ELIM --> GAP
  A --> GAP
  B --> GAP
```

```mermaid
flowchart TD
  START["Ingress frame on plane A or B"]
  ID{"Stream ID in signed Qci table"}
  POL{"Committed and peak burst tokens available"}
  FRER{"Stream marked for FRER replication"}
  SEQ{"Sequence number newer than last accepted"}
  FWD["Forward unique valid frame"]
  DROP["Drop or gate-close stream emit SEv and Dem"]
  ELIM["Discard duplicate replica"]
  GAP["Record FRER elimination gap and switch plane"]
  START --> ID
  ID -->|"No"| DROP
  ID -->|"Yes"| POL
  POL -->|"No"| DROP
  POL -->|"Yes"| FRER
  FRER -->|"No"| FWD
  FRER -->|"Yes"| SEQ
  SEQ -->|"Yes"| FWD
  SEQ -->|"Duplicate"| ELIM
  SEQ -->|"Gap or plane down"| GAP
  GAP --> FWD
```

```mermaid
sequenceDiagram
  participant TALK as "HPC-ADAS FRER talker"
  participant SW as "SWC-NW-TSN-PSFP"
  participant PA as "Ring A path"
  participant PB as "Ring B path"
  participant LIST as "ZCU-FL FRER listener"
  participant DEM as "Dem"
  TALK->>SW: "Critical stream sequence N"
  SW->>PA: "Replica A with R-TAG sequence N"
  SW->>PB: "Replica B with R-TAG sequence N"
  PA->>LIST: "First valid replica delivered"
  PB--xLIST: "Duplicate eliminated by sequence history"
  Note over PA,PB: "Fault injection: plane A link cut"
  SW->>DEM: "Report SW_PLANE_LINK_LOSS and SW_FRER_ELIM_GAP"
  PB->>LIST: "Plane B replica delivered inside failover budget"
```

```mermaid
stateDiagram-v2
  [*] --> DUAL_PLANE
  DUAL_PLANE --> REPLICATING: "FRER stream admitted"
  REPLICATING --> DUAL_PLANE: "Duplicate eliminated"
  DUAL_PLANE --> PLANE_B_ONLY: "Plane A link down"
  PLANE_B_ONLY --> DUAL_PLANE: "Plane A restored and requalified"
  DUAL_PLANE --> STREAM_GATED: "Qci peak burst violation"
  STREAM_GATED --> DUAL_PLANE: "Stream gate reopened after containment"
  PLANE_B_ONLY --> ELIM_GAP_ALARM: "Sequence gap exceeds history window"
  ELIM_GAP_ALARM --> PLANE_B_ONLY: "Replication resynchronised"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Ring A or B link loss | PHY link status + FRER sequence gap | Switch critical streams to surviving plane | `SW_PLANE_LINK_LOSS`, `SW_FRER_ELIM_GAP` |
| Misbehaving talker / burst violation | Qci token bucket and stream gate | Close offending stream gate; emit SEv/QSEv | `SW_QCI_STREAM_VIOLATION` |
| FRER history ring overflow | Sequence-history watermark | Age out oldest entries, report gap once | `SW_FRER_HISTORY_OVF` |

---
