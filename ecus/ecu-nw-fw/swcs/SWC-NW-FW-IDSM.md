# SWC-NW-FW-IDSM

**Parent ECU:** `ECU-NW-FW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

### 4.3 `SWC-NW-FW-IDSM` — Security Sensor Qualification & IDS Mirror

**Role:** AUTOSAR AP R24-11 Intrusion Detection System Manager (`IdsM`) receiving SEv from firewall, MACsec, CGW and host security sensors; applying a config-driven Filter Chain to produce QSEv; persisting to Security Event Memory (Sem) and reporting to `IdsR` over the IDS protocol with `StbM` timestamps. **Safety/security:** SEC / QM, FFI-isolated from ASIL policy path. **Status**: Approved · `**Implements**: REQ-FW-FR-003, REQ-FW-FR-004, REQ-FW-SEC-004, REQ-FW-DIAG-004`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Sensors | SEv from Firewall, MACsec, SecOC, DoIP auth gate, `ara::com` applications | Context data (event type, suspicious data, VLAN/SCI, `StbM` time) | AUTOSAR AP IdsM Security Extract configuration |
| Qualification | SEv + Filter Chain rules + severity map | QSEv to Sem and `IdsR` | Signed event context data; crypto signing via `ara::crypto` |
| Mirror | Selected VLAN/RX port frames | Copy to IDS mirror output | Pass-through copy only, never inline blocking |

**Scheduling:** `Runnable_IdsmSevDispatch` event-driven on SEv queue; `Runnable_IdsmSemFlush` 1000 ms *(illustrative)*; `Runnable_IdsmBackoff` on `IdsR` unreachable. Queue depth <= 2048 SEv *(illustrative)*, CPU <= 8 % *(illustrative)*.

**Calibration / configuration:** Security Extract (which SEv are handled, filter-chain thresholds), QSEv severity thresholds, Sem capacity, `IdsR` endpoint/TLS settings, mirror VLAN selection, overflow shedding order (lowest severity first).

```mermaid
flowchart TD
  subgraph SENS["Security sensors"]
    FWPOL["SWC-NW-FW-POLICY SEv"]
    FWMAC["SWC-NW-FW-MACSEC SEv"]
    CGWE["ECU-NW-CGW and DoIP SEv"]
    HOST["AP host and HSM SEv"]
  end
  subgraph CORE["SWC-NW-FW-IDSM"]
    Q["Bounded SEv queue"]
    FC["Filter Chain and qualification"]
    SIGN["ara-crypto event signing"]
    SEM["Security Event Memory Sem"]
    REP["IdsR reporter over TCP-IP IDS"]
    OVF["Severity based overflow shed"]
  end
  subgraph OUT["Analysis outputs"]
    BACK["Back-end SOC and CSMS"]
    MIR["IDS mirror port capture"]
  end
  FWPOL --> Q
  FWMAC --> Q
  CGWE --> Q
  HOST --> Q
  Q --> FC
  FC --> SIGN
  SIGN --> SEM
  SIGN --> REP
  Q -->|"Queue full"| OVF
  OVF --> SEM
  REP --> BACK
  FWMAC -->|"Selected frames copy"| MIR
```

```mermaid
flowchart TD
  START["SEv received with context data"]
  EX{"Event listed in Security Extract"}
  RATE{"Sensor rate within filter threshold"}
  QUAL{"Filter Chain qualifies as QSEv"}
  SEM{"Sem capacity available"}
  REP{"IdsR reachable"}
  DROP["Discard or shed lowest severity QSEv"]
  PERSIST["Sign and persist QSEv to Sem"]
  SEND["Transmit QSEv to IdsR"]
  DEFER["Buffer with bounded backoff and deduplication"]
  START --> EX
  EX -->|"No"| DROP
  EX -->|"Yes"| RATE
  RATE -->|"No"| DROP
  RATE -->|"Yes"| QUAL
  QUAL -->|"No"| DROP
  QUAL -->|"Yes"| SEM
  SEM -->|"No"| DROP
  SEM -->|"Yes"| PERSIST
  PERSIST --> REP
  REP -->|"Yes"| SEND
  REP -->|"No"| DEFER
```

```mermaid
sequenceDiagram
  participant MAC as "SWC-NW-FW-MACSEC"
  participant IDSM as "SWC-NW-FW-IDSM"
  participant STB as "StbM time base"
  participant SEM as "Sem"
  participant IDSR as "IdsR back end"
  MAC->>IDSM: "Report SEv FW_MACSEC_ICV_FAIL with SCI and XPN"
  IDSM->>STB: "Read StbM qualified time"
  STB-->>IDSM: "Sync status and timestamp"
  IDSM->>IDSM: "Apply Filter Chain and sign context"
  IDSM->>SEM: "Persist QSEv"
  IDSM->>IDSR: "Transmit QSEv over IDS protocol"
  IDSR-->>IDSM: "Acknowledgement"
  Note over IDSM,IDSR: "Back-end unreachable"
  IDSM->>IDSM: "Bounded backoff and deduplication Sem retains QSEv"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> COLLECTING: "Security Extract and filter chains loaded"
  COLLECTING --> QUALIFYING: "SEv within threshold"
  QUALIFYING --> COLLECTING: "QSEv signed and persisted"
  COLLECTING --> SHEDDING: "Queue or Sem near capacity"
  SHEDDING --> COLLECTING: "Lowest severity shed and high severity retained"
  QUALIFYING --> BACKOFF: "IdsR unreachable"
  BACKOFF --> QUALIFYING: "IdsR reachable and buffer within bound"
  COLLECTING --> DEGRADED: "StbM sync invalid"
  DEGRADED --> COLLECTING: "Sync restored and local time flagged"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| SEv queue or Sem overflow | High-watermark monitor | Shed lowest-severity events; retain auth/MACsec critical QSEv | `FW_IDSM_OVERFLOW` SEv, `0x22` QSEv counter DID |
| `IdsR` unreachable | TCP/IDS protocol timeout *(illustrative)* | Bounded local buffering with deduplication; no block on ingress path | `FW_IDSR_LINK_LOST` QSEv |
| Invalid `StbM` sync status | `syncStatus` flag from `ECU-NW-TSYNC` | Timestamp with local clock and mark unsynchronised; forensic caveat | `FW_IDSM_TIME_INVALID` QSEv |

---
