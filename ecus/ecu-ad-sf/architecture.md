# ECU-AD-SF Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-SF-001`, `HWE-SF-001`, `REQ-SF-IF-001`, `REQ-SF-SAF-002`.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR sensor rim"] -->|"ISO 23150 object feature health"| TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> ING["SWC-SF-TIME-E2E"]
  GP["ECU-NW-TSYNC 802.1AS timebase"] --> ING
  ING --> FUS["SWC-SF-TRACK-FUSE"]
  MAP["ECU-AD-MAP pose and lane attributes"] --> FUS
  FUS --> WORLD["SWC-SF-HEALTH-WORLD"]
  HSM["HSM secure boot signed calibration"] --> WORLD
  WORLD -->|"WorldModel DDS and SensorHealth SOME-IP"| DC["ECU-AD-DC"]
  WORLD -->|"WorldModel"| PLN["ECU-AD-PLN ACC LKA PA"]
  WORLD -->|"Diverse safety object check"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  WORLD --> DEM["ECU-SY-DEM"]
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Fusion-to-Isolation Topology and Power/Signal Path (SYS.2 / HWE)

Traces `REQ-SF-SAF-002`, `REQ-SF-SAF-004`, `REQ-SF-ENV-001`.

```mermaid
flowchart TD
  KL1["KL30 HPC-ADAS fusion feed"] --> HPC["HPC-ADAS fusion partition"]
  KL2["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND lockstep MCU"]
  RAW["Camera radar LiDAR USS sensor rim"] --> ZCU["ZCU timestamp and link CRC"]
  ZCU -->|"TSN Qbv FRER MACsec"| HPC
  HPC --> ING["ADI ingress E2E and time align"]
  ING --> TRK["Track fusion and occupancy"]
  TRK --> OBJ["WorldModel and degradation mask"]
  OBJ --> CONS["D3 consumers DC PLN ACC LKA"]
  OBJ --> CHK{"Island diverse plausibility"}
  CHK -- "Agree" --> REQ["Bounded motion request"]
  CHK -- "Mismatch or HPC fault" --> MRM["Island MRM safe stop"]
  ISL --> CHK
  ISL --> MRM
  REQ --> ACT["E2E Profile 5 CAN FD to D2 D1"]
  EF["ECU-EN-EFUSE crank dip heater shed"] --> KL1
```

### 5.3 Nominal Fusion Cycle and Sensor-Fault Sequence (SYS.2 / SWE.2)

Traces `REQ-SF-FUN-001`, `REQ-SF-DIA-002`, `REQ-SF-SAF-003`.

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL and sensor services"
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant DC as "ECU-AD-DC"
  participant DEM as "ECU-SY-DEM"
  ZCU->>ING: "ISO 23150 objects capture time health performance"
  ING->>ING: "Capability vector CRC E2E timeout and gPTP align"
  ING->>FUS: "Aligned validated sensor batch"
  FUS->>FUS: "Association tracking covariance occupancy plausibility"
  FUS->>WLD: "Fused tracks and conflict flags"
  WLD->>DC: "WorldModel and SensorHealth"
  Note over ZCU,DEM: "Fault injection: corrupt camera E2E counter and stale capture timestamp"
  ZCU-->>ING: "Invalid E2E counter frame"
  ING->>DEM: "Report U1A1F assumption source integrity DTC"
  ING-->>FUS: "Camera source quarantined and DEGRADED_PERCEPTION set"
  FUS-->>WLD: "Radar and LiDAR only scene with elevated covariance"
  WLD-->>DC: "Reduced ODD or fusion degraded status"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-SF-FUN-002`, `REQ-SF-SAF-003`, `REQ-SF-SAF-004`, `UC-AD-SF-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot calibration hash gPTP lock" as BOOT_CALIB
  state "FUSION_ACTIVE nominal multi modal world model" as FUSION_ACTIVE
  state "DEGRADED_SOURCE one or more sources quarantined" as DEGRADED_SOURCE
  state "HOLDOVER gPTP holdover active" as HOLDOVER
  state "FUSION_FROZEN deadline miss or ODD invalid" as FUSION_FROZEN
  state "LIMP_HOME fail silent D3 fusion" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> FUSION_ACTIVE : "capability vectors complete and self test pass"
  FUSION_ACTIVE --> DEGRADED_SOURCE : "source quarantined"
  DEGRADED_SOURCE --> FUSION_ACTIVE : "sources healthy 500 ms assumption"
  DEGRADED_SOURCE --> HOLDOVER : "gPTP holdover announced"
  HOLDOVER --> FUSION_ACTIVE : "timebase relocked"
  HOLDOVER --> FUSION_FROZEN : "holdover expired"
  DEGRADED_SOURCE --> FUSION_FROZEN : "deadline miss or ODD invalid"
  FUSION_ACTIVE --> FUSION_FROZEN : "world model deadline miss"
  FUSION_FROZEN --> LIMP_HOME : "recovery timeout or island mismatch"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---
