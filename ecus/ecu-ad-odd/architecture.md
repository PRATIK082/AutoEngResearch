# ECU-AD-ODD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-ODD-001`, `REQ-ODD-IF-001`, `REQ-ODD-IF-002`, `REQ-ODD-FUN-004`.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR ISO 23150 sensor health and capture time"] --> TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> TRIG["SWC-ODD-SOTIF-TRIGMON"]
  MAP["ECU-AD-MAP pose road class tile age"] --> EVAL["SWC-ODD-TAXONOMY-EVAL"]
  TSR["ECU-AD-TSR speed limit"] --> EVAL
  TRIG -->|"SOTIFTriggerMask"| EVAL
  EVAL -->|"ODDStatus"| ARB["SWC-ODD-ARBITR-MRM"]
  DMS["ECU-AD-DMS driver availability as one input"] --> ARB
  ADS["ECU-AD-ADS diversity verdict and mode"] --> ARB
  HMI["HPC-COCKPIT acknowledgement"] --> ARB
  ARB -->|"AdsActiveInterlock"| CA["ECU-AD-CA and ECU-AD-DC AEBS arbitration"]
  ARB -->|"TransitionDemand and MRMRequest"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW RED and D1 VCU"]
  ARB -->|"MRM reason and snapshot"| EDR["ECU-SY-EDR and UN R157 DSSAD companion"]
  HSM["HSM secure boot signed ODD catalogue"] --> EVAL
```

### 5.2 Redundancy Topology and Power/Signal Isolation (SYS.2 / HWE)

Traces `REQ-ODD-SAF-004`, `REQ-ODD-ENV-001`, `REQ-ODD-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 feed A primary HPC"] --> SUP["ODD SOTIF and arbitration supervisor"]
  KL2["KL30 feed B diverse compute"] --> DIV["ECU-AD-ADS diverse channel verdict"]
  KL3["Independent KL30 island branch with holdup"] --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  SUP --> ENF{"Independent ODD envelope and interlock check"}
  DIV --> ENF
  ENF -- "ODD valid and interlock consistent" --> REQ["Bounded ADS motion request via island firewall"]
  ENF -- "ODD invalid SOTIF trigger or supervisor fault" --> MRM["Transition demand and MRM initiation"]
  ISL --> MIR{"Mirrored MRM authority check"}
  MRM --> MIR
  MIR -- "Pass" --> STOP["Controlled standstill aim max 4.0 m/s2 hazard lights"]
  MIR -- "Island mismatch or power loss" --> SAFE["Fail silent MRM safe stop and restart lock"]
  EF["ECU-EN-EFUSE crank dip load shed"] --> KL1
  EF --> KL2
```

### 5.3 ODD Exit, SOTIF Trigger, Interlock and MRM Sequence (SYS.2 / SWE.2)

Traces `REQ-ODD-FUN-002`, `REQ-ODD-FUN-003`, `REQ-ODD-FUN-004`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`.

```mermaid
sequenceDiagram
  participant MAP as "ECU-AD-MAP and ECU-AD-SF"
  participant TRIG as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  participant DMS as "ECU-AD-DMS"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  MAP->>TRIG: "ISO 23150 sensor health pose road class and tile age"
  TRIG->>EVAL: "SOTIFTriggerMask with debounce status"
  EVAL->>ARB: "ODDStatus all elements within bounds"
  ARB->>CA: "AdsActiveInterlock assert AEBS deactivated"
  ARB->>DMS: "Query system level fallback readiness inputs"
  DMS-->>ARB: "Availability score as one input"
  Note over MAP,ISL: "Unplanned event: glare plus stale map tile no E/E fault"
  MAP-->>TRIG: "Trigger condition sustained beyond debounce"
  TRIG->>EVAL: "SOTIFTriggerMask set for map staleness and glare"
  EVAL->>ARB: "ODDStatus invalid with violated element vector"
  ARB->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  ARB->>ISL: "TransitionDemand then MRMRequest aim <=4.0 m/s2"
  ISL->>ISL: "Mirrored envelope check and E2E Profile 5 TX"
  ISL-->>ARB: "Standstill in target stop area hazard lights active"
  ARB->>ARB: "Restart lock and EDR reason code"
```

### 5.4 Operating Mode State Machine (SWE.3)

Traces `REQ-ODD-FUN-001`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`, `REQ-ODD-CFG-001`, `UC-ODD-001`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot signed ODD catalogue gPTP" as BOOT_CALIB
  state "L2_SUPERVISED fail silent ODD flags only" as L2_SUPERVISED
  state "ACTIVE_ODD ADS inside approved ODD" as ACTIVE_ODD
  state "ODD_APPROACH boundary horizon warning" as ODD_APPROACH
  state "TRANSITION_DEMAND escalating driver demand" as TRANSITION_DEMAND
  state "MRM_INITIATED controlled stop aim max 4.0 m/s2" as MRM_INITIATED
  state "SAFE_STOP standstill hazard lights EDR lock" as SAFE_STOP
  state "SUPERVISOR_FALLBACK island mirror takeover" as SUPERVISOR_FALLBACK
  state "INHIBITED ADS locked out diagnostic service" as INHIBITED
  [*] --> BOOT_CALIB
  BOOT_CALIB --> INHIBITED : "signature ODD hash gPTP or island check failed"
  BOOT_CALIB --> L2_SUPERVISED : "self test pass and manifest valid"
  L2_SUPERVISED --> ACTIVE_ODD : "ODD valid fallback readiness and ADS request"
  ACTIVE_ODD --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ACTIVE_ODD : "route returns inside ODD"
  ODD_APPROACH --> TRANSITION_DEMAND : "ODD boundary crossed"
  ACTIVE_ODD --> TRANSITION_DEMAND : "SOTIF trigger sustained or fallback readiness lost"
  TRANSITION_DEMAND --> ACTIVE_ODD : "driver resumed and ODD valid"
  TRANSITION_DEMAND --> MRM_INITIATED : "driver non response earliest 10 s sourced"
  ACTIVE_ODD --> MRM_INITIATED : "severe supervisor or interlock failure"
  ACTIVE_ODD --> SUPERVISOR_FALLBACK : "HPC supervisor partition fault"
  SUPERVISOR_FALLBACK --> SAFE_STOP : "island mirror safe stop reached"
  MRM_INITIATED --> SAFE_STOP : "standstill hazard lights and EDR reason"
  SAFE_STOP --> INHIBITED : "reactivation only after new engine start run cycle"
  INHIBITED --> BOOT_CALIB : "authenticated service and signed slot commit"
```

### 5.5 SOTIF Trigger-Condition Evidence and Validation Loop (ISO 21448:2022 / ISO 34505:2025)

Traces `REQ-ODD-SAF-002`, `STP-ODD-003`, `ATP-ODD-007`.

```mermaid
flowchart LR
  TAX["ISO 34503 ODD taxonomy instance"] --> SCEN["ISO 34505 scenario catalogue"]
  INS["Functional insufficiency hypothesis glare occlusion weather map staleness"] --> SCEN
  SCEN --> SIM["Scenario based simulation and HIL replay"]
  SIM --> TRIG["Calibrated trigger condition thresholds signed"]
  TRIG --> MON["SWC-ODD-SOTIF-TRIGMON runtime monitor"]
  MON --> LOG["Trigger history DID and EDR reason code"]
  LOG --> GAP["Residual risk and known unknown gap ledger"]
  GAP --> TAX
```

---
