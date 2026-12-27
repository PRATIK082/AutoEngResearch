# ECU-AD-DMS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

## 5. Overall Architecture, Decision and Interaction Views

### 5.1 Block Architecture and G5 Partition Boundary (DOM / SYS.2 / HWE)

Traces `REQ-DMS-FUN-001`, `REQ-DMS-SAF-003`, `REQ-DMS-SEC-001`, `SYS2-DMS-001`.

```mermaid
flowchart LR
  subgraph CAB["Cabin sensor front-end G2 and G5"]
    NIR["NIR imager and lens"]
    LED["Pulsed NIR LED driver and photodiode"]
    DES["Deserialiser link CRC and hardware timestamp"]
  end
  subgraph HPC["HPC-COCKPIT restricted G5 partition"]
    CAP["SWC DMS-NIRCapture"]
    INF["SWC DMS-GazeInfer"]
    AVA["SWC DMS-Availability"]
    PRV["SWC DMS-PrivacyGate"]
    RAW["Restricted raw frame buffer"]
    SEC["HSM secure boot and model hash"]
  end
  subgraph VEH["Vehicle safety and HMI consumers"]
    HMI["Cabin HMI warning and occlusion notice"]
    DC["ECU-AD-DC support sensitivity"]
    ADS["ECU-AD-ADS L3 availability client"]
    ISL["SAFETY-ISLAND independent supervisor"]
    EDR["ECU-SY-EDR DSSAD log"]
    DEM["ECU-SY-DEM diagnostics over DoIP"]
    ZCU["ZCU eFuse and crank-dip supply"]
  end
  NIR --> DES
  LED --> NIR
  DES -->|"MIPI CSI-2 and gPTP timestamp"| CAP
  CAP --> RAW
  RAW --> INF
  CAP --> PRV
  INF --> AVA
  PRV -->|"derived state only"| HMI
  AVA -->|"warning request"| HMI
  AVA -->|"intervention request"| DC
  AVA -->|"E2E Profile 5 availability"| ADS
  AVA -->|"fail-safe unavailable input"| ISL
  AVA --> EDR
  SEC --> PRV
  ZCU --> CAB
  DEM <-->|"UDS 0x19 0x22 0x29 0x31"| PRV
```

### 5.2 End-to-End Driver State Decision Flow (FR / ALG)

Traces `REQ-DMS-FUN-002`, `REQ-DMS-PERF-003`, `REQ-DMS-SAF-002`, `REQ-DMS-ENV-003`.

```mermaid
flowchart TD
  START["NIR frame and hardware timestamp"] --> Q["Image quality illumination blur occlusion check"]
  Q -->|"quality below threshold"| OCC["Declare non-functional and notify driver within 10 s"]
  Q -->|"quality acceptable"| FACE["Face detection and eye landmark regression"]
  FACE -->|"no face or implausible geometry"| UNAV["Set fail-safe UNAVAILABLE and report DTC"]
  FACE -->|"face valid"| GAZE["Gaze vector and head pose fusion"]
  GAZE --> PER["PERCLOS eyelid closure and glance accumulation"]
  PER --> TR["Transient state long distraction VATS phone use"]
  PER --> NT["Non-transient state drowsiness impairment microsleep sleep unresponsive"]
  TR --> DEB["Debounce and confidence plausibility gate"]
  NT --> DEB
  DEB -->|"conflict or stale data"| UNAV
  DEB -->|"state confirmed"| ARB["Availability arbitration and HMI urgency selection"]
  ARB --> L2["L2 warning and Forward plus Lane Support Sensitivity"]
  ARB --> L3["L3 two-criteria availability and transition demand"]
  L3 -->|"no recovery inside calibrated window"| MRM["MRM request to ECU-AD-ADS and SAFETY-ISLAND"]
  OCC --> UNAV
```

### 5.3 L3 Inattention, Transition Demand and Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `UC-DMS-006`, `UC-DMS-007`, `REQ-DMS-SAF-002`, `REQ-DMS-DIA-004`, `STP-DMS-009`.

```mermaid
sequenceDiagram
  participant DRV as "Driver"
  participant CAM as "NIR sensor and DMS-NIRCapture"
  participant INF as "DMS-GazeInfer"
  participant AVA as "DMS-Availability"
  participant HMI as "HPC-COCKPIT HMI"
  participant ADS as "ECU-AD-ADS"
  participant ISL as "SAFETY-ISLAND"
  participant EDR as "ECU-SY-EDR"
  participant DEM as "ECU-SY-DEM"
  CAM->>INF: "Landmarks plus quality CRC and timestamp"
  INF->>AVA: "Eyes closed 6 s and confidence high"
  AVA->>HMI: "Distinct urgent warning within 1 s"
  HMI-->>DRV: "Visual plus auditory and haptic alert"
  AVA->>ADS: "Driver unavailable and transition demand request"
  AVA->>EDR: "DARS event with gPTP timestamp"
  Note over CAM,DEM: "Fault injection: corrupt E2E counter on availability stream"
  CAM-->>INF: "Three consecutive invalid link CRC frames"
  INF->>DEM: "Report sensor quarantine DTC U1A11"
  INF-->>AVA: "Confidence collapse and stale state flag"
  AVA->>ADS: "Fail-safe UNAVAILABLE and transition demand held"
  ADS->>ISL: "Independent fallback readiness check"
  ISL-->>ADS: "MRM supervision armed"
  ADS->>HMI: "Suspend non-driving displays on transition demand"
  Note over DRV,ISL: "No driver response inside calibrated window leads to MRM"
```

### 5.4 Overall Operating State Machine (SWE.3)

Traces `REQ-DMS-SAF-001`, `REQ-DMS-SAF-002`, `REQ-DMS-DIA-001`, `UC-DMS-008`.

```mermaid
stateDiagram-v2
  state "BOOT_VERIFY secure boot and model hash" as BOOT
  state "INIT_CALIB sensor self-test and exposure learn" as INIT
  state "MONITOR_L2 active driver state classification" as MON_L2
  state "MONITOR_L3 DARS criteria and transition arbitration" as MON_L3
  state "DEGRADED_OCCLUSION quality loss or occlusion notice" as DEG
  state "WARN_ESCALATE warning and support sensitivity" as WARN
  state "TRANSITION_DEMAND L3 handover window" as TD
  state "FAIL_SAFE_UNAVAILABLE availability denied" as FS
  state "SERVICE UDS DoIP calibration and OTA" as SVC
  [*] --> BOOT
  BOOT --> FS : "signature or model hash invalid"
  BOOT --> INIT : "signed image and variant manifest valid"
  INIT --> MON_L2 : "NIR self-test and calibration checksum pass"
  INIT --> FS : "calibration or gPTP lock failed"
  MON_L2 --> MON_L3 : "ALKS active and ODD valid"
  MON_L3 --> MON_L2 : "ALKS deactivated"
  MON_L2 --> DEG : "glare or occlusion or low confidence"
  MON_L3 --> DEG : "one availability criterion invalid"
  DEG --> MON_L2 : "quality restored for 500 ms assumption"
  DEG --> FS : "occlusion timeout or frame quarantine"
  MON_L2 --> WARN : "transient or non-transient state"
  WARN --> MON_L2 : "state ended and debounce elapsed"
  MON_L3 --> TD : "driver unavailable or ODD exit"
  TD --> MON_L3 : "driver resumed inside window"
  TD --> FS : "handover window expired"
  MON_L2 --> FS : "FTTI or watchdog expiry"
  MON_L3 --> FS : "E2E or ASIL-B partition fault"
  FS --> SVC : "authenticated diagnostic session"
  SVC --> BOOT : "signed A/B slot or calibration committed"
  FS --> [*]
```

---
