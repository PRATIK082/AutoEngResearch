# ECU-AD-DC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-DCDC-001`, `HWE-DCDC-001`, `REQ-DCDC-IF-001`, `REQ-DCDC-SAF-002`.

```mermaid
flowchart LR
  SEN["ZCU-FL FR RL RR sensor rim"] -->|"ISO 23150 object feature and health"| TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> SYNC["SWC-DC-SENSOR-SYNC"]
  SF["ECU-AD-SF fusion vECU"] -->|"World model and degradation mask"| FUS["SWC-DC-FUSION-WORLD"]
  SYNC --> FUS
  FUS --> PLAN["SWC-DC-PLAN-MRM"]
  MAP["ECU-AD-MAP pose and HD map"] --> FUS
  TSR["ECU-AD-TSR speed sign"] --> PLAN
  DMS["ECU-AD-DMS availability score"] --> PLAN
  PLAN -->|"Motion request and ODD status"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  PLAN -->|"ModeArbitration SensorHealth ODDStatus"| SVC["SOME/IP and DDS services"]
  HSM["HSM secure boot and key store"] --> SYNC
  DIAG["DoIP and UDS diagnostic proxy"] --> PLAN
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Placement Gate Decision Flowchart (SYS.2)

Traces `DOM-SDV-003`, `SYS2-DCDC-001`, `REQ-DCDC-SAF-001`.

```mermaid
flowchart TD
  REQ["Function or fault path to place"] --> G1{"ASIL-D or FTTI under 20 ms or fail-safe loop"}
  G1 -- "Yes" --> EDGE["SAFETY-ISLAND lockstep MCU G1"]
  G1 -- "No" --> G2{"Regional I/O local bus or local power"}
  G2 -- "Yes" --> ZCU["ZCU of physical zone G2"]
  G2 -- "No" --> G3{"Cross-zone fusion planning ODD or OTA"}
  G3 -- "Yes" --> HPC["HPC-ADAS ECU-AD-DC partition G3"]
  G3 -- "No" --> G4{"Redundancy or variant portability"}
  G4 -- "Yes" --> SHARED["Primary HPC plus island supervisor G4"]
  G4 -- "No" --> QM["QM ZCU partition"]
  EDGE --> G5{"Certified supplier black-box algorithm"}
  SHARED --> G5
  G5 -- "Yes" --> SEOOC["Keep sensor SEooC and integrate via ISO 23150"]
  G5 -- "No" --> INTEG["Integrate in certified DC partition"]
```

### 5.3 Nominal Cycle and Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-IF-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-DIA-002`.

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL"
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  ZCU->>SYNC: "ISO 23150 objects with capture timestamp and health"
  SYNC->>SYNC: "gPTP align CRC E2E capability vector"
  SYNC->>FUS: "Time-aligned validated sensor batch"
  FUS->>FUS: "Associate tracks check plausibility build scene model"
  FUS->>PLN: "World model and degradation mask"
  PLN->>ISL: "Bounded motion request and ODD status"
  ISL-->>PLN: "Diverse envelope agreement verdict"
  Note over ZCU,DEM: "Fault injection: corrupt camera E2E counter and stale timestamp"
  ZCU-->>SYNC: "Invalid E2E counter frame"
  SYNC->>DEM: "Report source quarantine DTC"
  SYNC-->>FUS: "Camera source excluded and DEGRADED_PERCEPTION set"
  FUS-->>PLN: "Radar-only scene with elevated uncertainty"
  PLN-->>ISL: "Reduced ODD or MRM request"
  ISL->>DEM: "Latch EDR trigger on MRM"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-DCDC-FUN-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-SAF-004`, `UC-AD-010`, `UC-AD-012`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot calibration hash gPTP lock" as BOOT_CALIB
  state "ACTIVE_L2 driver supervised assistance" as ACTIVE_L2
  state "ACTIVE_L3 conditional automation inside ODD" as ACTIVE_L3
  state "DEGRADED_PERCEPTION reduced sensor set" as DEGRADED_PERCEPTION
  state "FALLBACK_READY transition demand active" as FALLBACK_READY
  state "MRM minimal risk manoeuvre" as MRM
  state "SAFE_STOP standstill hazard lights EDR" as SAFE_STOP
  state "LIMP_HOME fail-silent D3" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> ACTIVE_L2 : "self-test pass and variant manifest valid"
  ACTIVE_L2 --> DEGRADED_PERCEPTION : "sensor source quarantined"
  DEGRADED_PERCEPTION --> ACTIVE_L2 : "sources healthy for 500 ms assumption"
  DEGRADED_PERCEPTION --> MRM : "ODD invalid or recovery timeout"
  ACTIVE_L2 --> ACTIVE_L3 : "ODD valid and DMS ready and driver request"
  ACTIVE_L3 --> FALLBACK_READY : "planned ODD exit or unplanned event or DMS inattention"
  FALLBACK_READY --> ACTIVE_L3 : "driver resumed and ODD valid"
  FALLBACK_READY --> MRM : "driver non-response earliest 10 s per UN R157"
  ACTIVE_L3 --> MRM : "severe failure or dual-channel mismatch"
  MRM --> SAFE_STOP : "standstill reached and hazard lights active"
  SAFE_STOP --> LIMP_HOME : "new run cycle reactivation lock"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A/B slot or calibration committed"
```

---
