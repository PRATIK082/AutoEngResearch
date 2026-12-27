# ECU-AD-NV Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-NV-001`, `HWE-NV-001`, `REQ-NV-IF-001`, `REQ-NV-SAF-004`.

```mermaid
flowchart LR
  LWIR["LWIR microbolometer ZCU-FL sensor rim"] -->|"1000BASE-T1 raw frames and capture time"| ISP["SWC-NV-THERMAL-ISP"]
  CTRL["SWC-NV-BOLOMETER-CTRL"] -->|"Bias shutter NUC dead pixel map"| LWIR
  ISP --> VRU["SWC-NV-VRU-HEALTH"]
  GP["802.1AS gPTP and ECU-NW-TSYNC"] --> ISP
  HSM["HSM secure boot signed model and calibration"] --> VRU
  VRU -->|"ThermalVruObjectList and health DDS"| SF["ECU-AD-SF sensor fusion"]
  VRU -->|"NVHealth SOME-IP field"| DC["ECU-AD-DC mode and health"]
  SF --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  VRU -->|"Advisory only"| HMI["HPC-cockpit HMI highlight"]
  DIAG["DoIP and UDS diagnostic proxy"] --> VRU
  PWR["KL30 HPC feed and e-fuse heater branch"] --> CTRL
```

### 5.2 Power, Signal Path and Modality-Diversity Topology (SYS.2 / HWE)

Traces `REQ-NV-ENV-001`, `REQ-NV-SAF-003`, `REQ-NV-SAF-004`.

```mermaid
flowchart TD
  KL30["KL30 HPC-ADAS feed"] --> EF["ECU-EN-EFUSE bolometer and heater branch"]
  EF --> SENSOR["LWIR sensor and shutter heater"]
  EF -->|"Crank dip shed heater first"| SHED["Load shed advisory only"]
  ISOPWR["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND MRM path"]
  SENSOR -->|"1000BASE-T1 frames gPTP capture stamp"| ZCU["ZCU-FL link CRC"]
  ZCU -->|"TSN Qbv FRER MACsec"| NV["ECU-AD-NV HPC partition"]
  CAM["ECU-AD-CAM-F visible camera"] --> SF["ECU-AD-SF cross modality plausibility"]
  RAD["ECU-AD-FR radar"] --> SF
  NV -->|"ThermalVruObjectList generic ISO 23150"| SF
  SF --> ND{"Independent modality confirmation"}
  ND -->|"No thermal only"| ADV["Advisory HMI only never actuate"]
  ND -->|"Yes primary modality agrees"| REQ["Bounded motion request to island"]
  ISL --> REQ
  REQ --> ACT["D2 ESC EPS BBW"]
```

### 5.3 Nominal Thermal Cycle and SOTIF Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `REQ-NV-FUN-002`, `REQ-NV-SAF-002`, `REQ-NV-DIA-002`.

```mermaid
sequenceDiagram
  participant LWIR as "ZCU-FL LWIR link"
  participant CTRL as "SWC-NV-BOLOMETER-CTRL"
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant SF as "ECU-AD-SF"
  participant DEM as "ECU-SY-DEM"
  CTRL->>LWIR: "Bias shutter NUC trigger and dead pixel map"
  LWIR->>ISP: "Frame with capture timestamp and link CRC"
  ISP->>ISP: "FPN correction bad pixel replace gPTP align"
  ISP->>VRU: "Radiometric frame and disturbance flags"
  VRU->>SF: "ThermalVruObjectList with confidence and uncertainty"
  Note over LWIR,DEM: "SOTIF fault injection: thermal crossover lens icing and NUC stall"
  LWIR-->>ISP: "Saturated frame with stale capture timestamp"
  ISP->>DEM: "Report U1A1D assumption timestamp and calibration DTC"
  ISP-->>VRU: "Confidence downgrade and external disturbance flag"
  VRU-->>SF: "Quarantine thermal source and DEGRADED_PERCEPTION"
  SF-->>VRU: "Keep visible and radar modalities for confirmation"
  VRU->>DEM: "Latch NV function disabled on shutter stall"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-NV-FUN-001`, `REQ-NV-SAF-001`, `REQ-NV-SAF-002`, `UC-AD-NV-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot NUC and calibration hash" as BOOT_CALIB
  state "NUC_SETTLE shutter correction running" as NUC_SETTLE
  state "ACTIVE_VRU thermal detections published" as ACTIVE_VRU
  state "DEGRADED_CONF downgraded confidence" as DEGRADED_CONF
  state "QUARANTINED source excluded" as QUARANTINED
  state "RECOVERY debounce pending" as RECOVERY
  state "NOT_INSTALLED variant without LWIR" as NOT_INSTALLED
  state "FAIL_SILENT advisory suppressed" as FAIL_SILENT
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> NOT_INSTALLED : "variant manifest has no LWIR"
  BOOT_CALIB --> FAIL_SILENT : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> NUC_SETTLE : "self test pass and signed calibration valid"
  NUC_SETTLE --> ACTIVE_VRU : "NUC settled and dead pixel map applied"
  ACTIVE_VRU --> DEGRADED_CONF : "thermal crossover glare or lens icing"
  DEGRADED_CONF --> ACTIVE_VRU : "disturbance cleared"
  DEGRADED_CONF --> QUARANTINED : "NUC stall saturation or E2E fault"
  ACTIVE_VRU --> QUARANTINED : "dead pixel cluster or timestamp skew"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> ACTIVE_VRU : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
  QUARANTINED --> FAIL_SILENT : "recovery timeout or thermal cutoff"
  FAIL_SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---
