# SWC-IF-UWB-GEO

**Parent ECU:** `ECU-IF-UWB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

### 5.2 `SWC-IF-UWB-GEO` — Anchor Sync, Geometry Fusion and Zone Bound

**Block architecture (Diagram D10).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F03`, `REQ-IF-UWB-P01`.

```mermaid
flowchart LR
  SYNC["Sync distribution and gPTP"] --> SA["R_SyncAlign"]
  TOF["ToF and AoA metrics from STS"] --> QU["R_AnchorQuorum"]
  CAL["Stored anchor geometry calibration"] --> QU
  SA --> QU
  QU -- "quorum met" --> ZB["R_ZoneBound trilateration"]
  QU -- "sync loss or anchor cut" --> EX["Exclude anchor or fail-deny B2423"]
  ZB -- "zone pass" --> REP["SWC-IF-UWB-REP"]
  ZB -- "geometry implausible" --> DENY["Fail-deny B2421"]
```

**Decision flowchart (Diagram D11).** Traces `REQ-IF-UWB-F03`, `REQ-IF-UWB-S02`, `REQ-IF-UWB-S03`.

```mermaid
flowchart TD
  SYNC{"Sync error below limit assumption"} -->|"No"| DENY["Fail deny and latch B2423"]
  SYNC -- "Yes" --> QUORUM{"Usable anchors at least quorum assumption"}
  QUORUM -- "No" --> DENY
  QUORUM -- "Yes" --> GEO{"Trilateration residual within calibrated bound assumption"}
  GEO -- "No" --> DENY2["Fail deny and latch B2421"]
  GEO -- "Yes" --> ZONE{"Distance within active zone bound"}
  ZONE -- "No" --> NOGRANT["No zone grant and stay silent"]
  ZONE -- "Yes" --> PASS["Forward zone verdict and uwb_range to REP"]
  DENY --> SOC["gPTP event to ECU-SY-SOC"]
  DENY2 --> SOC
```

**Sequence diagram (Diagram D12).** Anchor line cut with quorum recovery (traces `UC-IF-UWB-05`).

```mermaid
sequenceDiagram
  participant ANC as Rim anchor set
  participant GEO as SWC-IF-UWB-GEO
  participant REP as SWC-IF-UWB-REP
  participant DEM as ECU-SY-DEM
  ANC->>GEO: ToF and sync timestamp from active anchors
  ANC--xGEO: Rear-left anchor line cut
  GEO->>GEO: Exclude faulty anchor and recompute residual
  GEO->>REP: Reduced-anchor verdict if quorum holds
  GEO->>DEM: B2424 anchor line fault with gPTP snapshot
  Note over GEO,REP: Below quorum forces fail-deny and preserves NFC fallback
```

**State machine (Diagram D13).** Traces `REQ-IF-UWB-F03`, `REQ-IF-UWB-S02`.

```mermaid
stateDiagram-v2
  state "Geometry Idle" as GEO_IDLE
  state "Sync Aligning" as SYNC_ALIGN
  state "Quorum Valid" as QUORUM_OK
  state "Degraded Geometry" as DEGRADED
  state "No Quorum" as NO_QUORUM
  [*] --> GEO_IDLE
  GEO_IDLE --> SYNC_ALIGN: Session start
  SYNC_ALIGN --> QUORUM_OK: Sync and full anchor set valid
  QUORUM_OK --> DEGRADED: One anchor excluded assumption
  QUORUM_OK --> NO_QUORUM: Sync loss or quorum breach
  DEGRADED --> QUORUM_OK: Anchor restored
  DEGRADED --> NO_QUORUM: Additional anchor loss
  NO_QUORUM --> GEO_IDLE: Fail-deny logged and fresh session
```

**Inputs / outputs.** `CH_SyncTimestamp` (gPTP/sync distribution), `CH_ToFMetrics` (from `STS`), `CH_AnchorCal` (dual-bank calibration), `CH_ZoneVerdict` (out to `REP`), `CH_AnchorHealth` (out to `REP`). DTCs `B2423`, `B2424`, `B2421`, `U2103` *(illustrative)*; calibration constants written only under authenticated `0x2E` [R13].
