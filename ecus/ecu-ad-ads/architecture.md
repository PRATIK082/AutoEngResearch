# ECU-AD-ADS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-ads.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-ads.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-ADS-001`, `HWE-ADS-001`, `REQ-ADS-IF-001`, `REQ-ADS-SAF-003`.

```mermaid
flowchart LR
  SEN["ISO 23150 sensor services via ZCU-FL FR RL RR"] --> TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> CH1["Channel A primary inference"]
  TSN --> CH2["Channel B diverse inference"]
  CH1 --> DIV["SWC-ADS-DIVERSITY-MON"]
  CH2 --> DIV
  MAP["ECU-AD-MAP pose and HD map"] --> ODD["SWC-ADS-ODD-SUPERVISOR"]
  DMS["ECU-AD-DMS availability score"] --> ODD
  DIV --> ODD
  SF["ECU-AD-SF world model"] --> ODD
  ODD -->|"ODDStatus TransitionDemand AdsActiveInterlock"| DC["ECU-AD-DC and ECU-AD-CA"]
  ODD --> MRM["SWC-ADS-MRM-EDR"]
  DIV -->|"Divergence fault"| MRM
  MRM -->|"MRM request"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW RED and D1 VCU"]
  MRM -->|"EDR snapshot"| EDR["ECU-SY-EDR"]
  HSM["HSM secure boot signed ODD catalogue"] --> DIV
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Redundancy Topology and Power/Signal Isolation (SYS.2 / HWE)

Traces `REQ-ADS-SAF-003`, `REQ-ADS-ENV-001`, `REQ-ADS-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 feed A primary HPC"] --> CHA["Channel A SoC inference"]
  KL2["KL30 feed B diverse HPC"] --> CHB["Channel B SoC diverse inference"]
  KL3["Independent KL30 island branch with holdup"] --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  CHA --> CMP{"Cross channel divergence check"}
  CHB --> CMP
  CMP -- "Agreement" --> REQ["AD request via island firewall"]
  CMP -- "Divergence" --> MRM["MRM coordination and EDR"]
  ISL --> ENF{"Independent envelope and dual invert enable"}
  ENF -- "Pass" --> ACT["E2E Profile 5 CAN FD to D2 D1"]
  ENF -- "Fail or island mismatch" --> STOP["Fail silent MRM safe stop"]
  MRM --> ISL
  ISL --> STOP
  EF["ECU-EN-EFUSE crank dip load shed"] --> KL1
  EF --> KL2
```

### 5.3 Nominal L3 Cycle, Transition Demand and MRM Sequence (SYS.2 / SWE.2)

Traces `REQ-ADS-FUN-003`, `REQ-ADS-PRF-002`, `REQ-ADS-SAF-004`, `REQ-ADS-SAF-005`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF and ECU-AD-MAP"
  participant DIV as "SWC-ADS-DIVERSITY-MON"
  participant ODD as "SWC-ADS-ODD-SUPERVISOR"
  participant DMS as "ECU-AD-DMS"
  participant MRM as "SWC-ADS-MRM-EDR"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant CA as "ECU-AD-CA AEBS interlock"
  SF->>DIV: "Dual diverse perception and planning outputs"
  DIV->>ODD: "Agreement verdict and divergence mask"
  ODD->>CA: "AdsActiveInterlock deactivate AEBS while ADS active"
  ODD->>DMS: "Query fallback readiness and driver availability"
  DMS-->>ODD: "Availability score and system readiness"
  ODD->>ISL: "Bounded ADS motion request and ODD status"
  Note over SF,CA: "Unplanned event: ODD exit plus dual channel divergence"
  SF-->>DIV: "Channel B trajectory diverges beyond threshold"
  DIV->>MRM: "Severe failure divergence flag"
  MRM->>ODD: "Immediate transition demand and MRM escalation"
  ODD->>CA: "AdsActiveInterlock release reactivate AEBS on ADS deactivation"
  MRM->>ISL: "MRM command aim <=4.0 m/s2 hazard lights target stop area"
  ISL->>ISL: "Independent envelope check and E2E Profile 5 TX"
  ISL-->>MRM: "Standstill and restart lock acknowledgement"
  MRM->>CA: "Trigger ECU-SY-EDR snapshot"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-ADS-FUN-001`, `REQ-ADS-SAF-004`, `REQ-ADS-CFG-001`, `UC-AD-ADS-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot diverse models ODD catalogue gPTP" as BOOT_CALIB
  state "L2_FAIL_SILENT production fail silent driver supervised" as L2_FAIL_SILENT
  state "ACTIVE_L3 conditional automation inside ODD" as ACTIVE_L3
  state "FALLBACK_READY transition demand active" as FALLBACK_READY
  state "MRM minimal risk manoeuvre" as MRM
  state "SAFE_STOP standstill hazard lights EDR restart lock" as SAFE_STOP
  state "LIMP_HOME ADS inhibited fail silent" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature ODD hash gPTP or island check failed"
  BOOT_CALIB --> L2_FAIL_SILENT : "self test pass and manifest valid"
  L2_FAIL_SILENT --> ACTIVE_L3 : "ODD valid diverse channels agree and driver requests"
  ACTIVE_L3 --> FALLBACK_READY : "planned ODD exit unplanned event or DMS unavailable"
  FALLBACK_READY --> ACTIVE_L3 : "driver resumed and ODD valid"
  FALLBACK_READY --> MRM : "driver non response earliest 10 s UN R157 assumption"
  ACTIVE_L3 --> MRM : "severe failure channel divergence or island mismatch"
  MRM --> SAFE_STOP : "standstill reached hazard lights active EDR snapshot"
  SAFE_STOP --> LIMP_HOME : "reactivation locked until new engine start run cycle"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or ODD catalogue committed"
```

---
