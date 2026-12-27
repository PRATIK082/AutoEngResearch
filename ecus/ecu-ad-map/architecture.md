# ECU-AD-MAP Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-map.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-map.md).

## 5. SWC Architecture Overview and Cross-SWC Behaviour (SWE.2)

| SWC ID | Responsibility | ASIL *(illustrative)* | Partition | Period / trigger | Key inputs | Key outputs |
|---|---|---|---|---|---|---|
| `MAP-GNSS` | GNSS measurement validation, 1PPS offset, spoofing/jamming detection against IMU/odometry | ASIL-B | `HPC-ADAS` AP partition | 20–100 ms *(illustrative)* | `GNSSRaw`, `PPS`, `EgoPrediction` | `GnssSolution`, `GnssIntegrity`, `UtcOffset` |
| `MAP-IMUFuse` | Tightly coupled GNSS/IMU/wheel estimator, gPTP sample-time alignment and covariance | ASIL-B | `HPC-ADAS` AP partition | 10–20 ms *(illustrative)* | `GnssSolution`, `ImuSample`, `WheelPulse`, `TimeStamp_gPTP` | `EgoPose`, `PoseCovariance`, `LocalisationHealth` |
| `MAP-TileCache` | Signed HD tile ingestion, HSM verification, version and TTL management | QM | `HPC-ADAS` AP partition | event + 100 ms *(illustrative)* | `SignedTile`, `HSMVerdict` | `ActiveTile`, `TileVersion`, `TileAge` |
| `MAP-PosePub` | Bounded map matching, `Pose` and `MapAttributes` DDS publication with liveliness | ASIL-B | `HPC-ADAS` AP partition | 20 ms *(illustrative)* | `EgoPose`, `ActiveTile`, `MapMatch` | `Pose`, `MapAttributes` DDS |
| `MAP-StalenessODD` | G8 map staleness, ISO 34503 ODD category evaluation, `ODDStatus` / `MapFreshness` output | ASIL-B | `HPC-ADAS` AP + safety-island bridge | 20 ms + event *(illustrative)* | `TileAge`, `AttributeConfidence`, `LocalisationHealth`, `ADIHealth` | `ODDStatus`, `MapFreshness`, `EDRTrigger` |

Diagram D5 — Cross-SWC functional decision flow (traces `REQ-MAP-FUN-001..004`, `REQ-MAP-SAF-004`):

```mermaid
flowchart TD
  A["GNSS IMU wheel and signed tiles"] --> B["MAP-GNSS spoofing and PPS check"]
  B --> C{"GNSS consistent with IMU and odometry?"}
  C -->|"no"| X["Fail-safe: reject GNSS and degrade localisation"]
  C -->|"yes"| D["MAP-IMUFuse tight coupling and covariance"]
  D --> E{"gPTP phase step over 1 ms assumption?"}
  E -->|"yes"| X
  E -->|"no"| F["MAP-TileCache HSM signature and version OK?"]
  F -->|"no"| Y["Fail-safe: retain previous valid tile and set MapFreshness stale"]
  F -->|"yes"| G["MAP-PosePub map matching and attribute lookup"]
  G --> H{"G8 tile age and attribute confidence within TTL?"}
  H -->|"no"| Y
  H -->|"yes"| I{"ISO 34503 ODD categories satisfied?"}
  I -->|"no"| Z["ODD exit to ECU-AD-CTRL"]
  I -->|"yes"| J["Publish Pose MapAttributes and ODDStatus"]
```

Diagram D6 — Map-staleness G8 ODD-exit sequence (traces `REQ-MAP-PRF-002`, `REQ-MAP-SAF-004`, `STP-MAP-003`):

```mermaid
sequenceDiagram
  participant BACK as "Signed map tile backend"
  participant CACHE as "MAP-TileCache"
  participant ODD as "MAP-StalenessODD"
  participant CTRL as "ECU-AD-CTRL"
  participant DEM as "ECU-SY-DEM and EDR"
  BACK->>CACHE: "Signed tile with version and timestamp"
  CACHE->>CACHE: "HSM signature CRC and TTL verification"
  CACHE->>ODD: "TileAge and AttributeConfidence"
  Note over BACK,DEM: "Fault injection: roadworks diversion older than 60 s TTL assumption"
  CACHE->>ODD: "Dynamic attribute stale"
  ODD->>CTRL: "ODDStatus exit category per ISO 34503 and MapFreshness stale"
  ODD->>DEM: "Report U1A72 and EDR trigger"
  CTRL->>CTRL: "Transition demand then MRM"
```

Diagram D7 — `ECU-AD-MAP` operating modes (traces `UC-MAP-001..006`, `REQ-MAP-SAF-004`):

```mermaid
stateDiagram-v2
  state "INIT secure boot and tile verification" as INIT
  state "NOMINAL fused pose and fresh attributes" as NOM
  state "DEGRADED dead reckoning or stale attributes" as DEG
  state "ODD_EXIT published to ECU-AD-CTRL" as EXIT
  state "ROLLBACK golden slot or previous tile" as RB
  [*] --> INIT
  INIT --> NOM : "GNSS IMU timebase and tile valid"
  NOM --> DEG : "GNSS spoofing or holdover or tile aging"
  DEG --> NOM : "plausibility and freshness restored"
  DEG --> EXIT : "ISO 34503 ODD category violated"
  NOM --> EXIT : "unverified tile or phase step"
  EXIT --> RB : "signed image or tile hash invalid"
  RB --> INIT : "golden slot restored"
```

---
