# SWC-VHM-INGEST

**Parent ECU:** `ECU-SY-VHM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

### 6.1 `SWC-VHM-INGEST` — Telemetry & Diagnostic Snapshot Ingest

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Source channels"]
    DEM["Dem DTC and freeze frame"]
    EDR["EDR latch digest"]
    ZCU["ZCU cached health"]
    PHY["Thermal 12 V mileage"]
  end
  subgraph MOD["SWC-VHM-INGEST internals"]
    E2E["CRC counter DataID check"]
    FRESH["Source freshness and StbM sync"]
    NORM["Normalization to health vector"]
    QUAR["Source quarantine and DFC"]
  end
  subgraph OUT["Outputs"]
    VEC["Validated health vector"]
    FLAG["Source freshness flags"]
  end
  DEM --> E2E
  EDR --> E2E
  ZCU --> E2E
  PHY --> E2E
  E2E --> FRESH
  FRESH --> NORM
  FRESH --> QUAR
  NORM --> VEC
  QUAR --> FLAG
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Health source message received"] --> E2E["CRC counter DataID and integrity tag valid"]
  E2E -->|"No"| FALL["Quarantine source emit SY_VHM_SOURCE_CRC and mark stale"]
  E2E -->|"Yes"| FRESH["Age within calibrated freshness window"]
  FRESH -->|"No"| FALL
  FRESH -->|"Yes"| SYNC["StbM sync status available"]
  SYNC -->|"No"| DEG["Accept with sync status unsynchronized flag"]
  SYNC -->|"Yes"| NORM["Normalize into per subsystem health vector"]
  DEG --> NORM
  NORM --> OUT["Publish vector and freshness flags to SWC-VHM-DEGRADE"]
  FALL --> OUT
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DEM as "ECU-SY-DEM"
  participant EDR as "ECU-SY-EDR"
  participant ZCU as "ZCU health cache"
  participant ING as "SWC-VHM-INGEST"
  participant STBM as "StbM time"
  participant DEMSELF as "ECU-SY-DEM self event"
  DEM->>ING: "Matured DTC status and health snapshot with CRC"
  EDR->>ING: "Read only latch digest"
  ZCU->>ING: "Cached thermal and 12 V health"
  ING->>STBM: "Read timestamp and sync status"
  STBM-->>ING: "Timestamp and sync status"
  ING->>ING: "Validate E2E freshness and normalize"
  ING->>DEMSELF: "Report SY_VHM_SOURCE_CRC on corrupt or stale source"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Collecting" as COL
  state "Validating" as VAL
  state "Normalized" as NRM
  state "Degraded ingest" as DEG
  [*] --> COL
  COL --> VAL: "Source batch received"
  VAL --> NRM: "CRC freshness and sync checks pass"
  VAL --> DEG: "Source CRC stale or unsynchronized"
  NRM --> COL: "Next 1 s cycle"
  DEG --> COL: "Quarantine logged and next cycle started"
  DEG --> NRM: "Last known good cache restored"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `DemSnapshot_IF`, `EdtDigest_IF`, `ZcuCache_IF`, `Thermal12V_IF`, `StbM_Time`. Outputs: `HealthVector_IF`, `FreshnessFlags_IF`, `DemReport_IF`. |
| Scheduling | 1 s cyclic plus on-change event, WCET <= 10 ms *(illustrative)*; bounded source fan-in. |
| Calibration | Source freshness window, E2E DataID list, ZCU cache age limit, sync-status policy *(all illustrative; pending OEM calibration)*. |
| Failure modes | Corrupt source CRC, stale ZCU cache, unsynchronised time, EDR digest unavailable, unbounded source count. |
| DTC / UDS | Symbolic `SY_VHM_SOURCE_CRC`, `SY_VHM_CACHE_STALE` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`. |
| SWE.3 / SWE.4 guards | Static source table, bounded loop, CRC/counter/DataID check before normalisation, explicit sync-status field. |
