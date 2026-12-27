# ECU-AD-PLN Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-PLN-001`, `HWE-PLN-001`, `REQ-PLN-IF-001`, `REQ-PLN-IF-002`.

```mermaid
flowchart LR
  SF["ECU-AD-SF WorldModel and degradation mask"] --> BEH["SWC-PLN-BEHAVIOUR"]
  MAP["ECU-AD-MAP pose and HD map"] --> BEH
  TSR["ECU-AD-TSR speed limit"] --> BEH
  DC["ECU-AD-DC mode and ODD status"] --> BEH
  BEH --> OPT["SWC-PLN-TRAJ-OPT"]
  BEH --> FALL["Deterministic fallback trajectory library"]
  FALL --> ENV["SWC-PLN-ENVELOPE-TX"]
  OPT --> ENV
  DRV["Driver override and EPS ESC feedback"] --> ENV
  ENV -->|"Bounded motion request"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  ENV -->|"Trajectory DDS and planning health"| DC
  HSM["HSM secure boot signed planner parameters"] --> BEH
  DIAG["DoIP and UDS diagnostic proxy"] --> ENV
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Motion-Request Firewall and Power/Signal Path (SYS.2 / HWE)

Traces `REQ-PLN-SAF-003`, `REQ-PLN-ENV-001`, `REQ-PLN-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 HPC-ADAS planning feed"] --> HPC["HPC-ADAS planning partition"]
  KL2["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND lockstep MCU"]
  SF["ECU-AD-SF WorldModel"] --> HPC
  HPC --> BEH["Behaviour and ODD constraints"]
  BEH --> OPT["Bounded optimiser and fallback"]
  OPT --> ENV["Envelope guard and driver override gate"]
  ENV --> CHK{"Island independent envelope check"}
  CHK -- "Agree" --> TX["E2E Profile 5 CAN FD to D2 D1"]
  CHK -- "Reject or HPC fault" --> MRM["Island MRM safe stop"]
  ISL --> CHK
  ISL --> MRM
  EF["ECU-EN-EFUSE crank dip QM shed"] --> KL1
  MRM --> ACT["D2 ESC EPS BBW RED hazard lights"]
```

### 5.3 Nominal Planning Cycle and Infeasible-Plan Sequence (SYS.2 / SWE.2)

Traces `REQ-PLN-FUN-001`, `REQ-PLN-PRF-001`, `REQ-PLN-DIA-002`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant MAP as "ECU-AD-MAP"
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  SF->>BEH: "WorldModel tracks occupancy degradation mask"
  MAP->>BEH: "Pose lane geometry speed attributes"
  BEH->>TJ: "Manoeuvre intent and ODD constraints"
  TJ->>ENV: "Feasible trajectory and cost"
  ENV->>ISL: "Bounded motion request with E2E Profile 5"
  ISL-->>ENV: "Independent envelope agreement"
  Note over SF,DEM: "Fault injection: optimiser timeout and envelope overshoot"
  TJ-->>ENV: "Hard iteration cap reached no feasible trajectory"
  ENV->>DEM: "Report U1A20 assumption infeasible plan DTC"
  ENV->>ISL: "Fallback trajectory or request suppression"
  ISL->>ISL: "Reject overshoot and hold last valid envelope"
  ISL-->>ENV: "Suppression acknowledged and HMI notified via DC"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-001`, `REQ-PLN-SAF-004`, `UC-AD-PLN-004`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot parameter hash gPTP" as BOOT_CALIB
  state "PLANNING_ACTIVE nominal bounded trajectory" as PLANNING_ACTIVE
  state "FALLBACK_TRAJ deterministic library active" as FALLBACK_TRAJ
  state "DEGRADED_PLAN reduced horizon or speed" as DEGRADED_PLAN
  state "SUPPRESSED requests cancelled" as SUPPRESSED
  state "MRM_HANDOVER target stop area to island" as MRM_HANDOVER
  state "LIMP_HOME fail silent D3 planning" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature parameter or gPTP lock failed"
  BOOT_CALIB --> PLANNING_ACTIVE : "self test pass and manifest valid"
  PLANNING_ACTIVE --> DEGRADED_PLAN : "world model degraded or thermal derate"
  DEGRADED_PLAN --> PLANNING_ACTIVE : "inputs and budgets recovered"
  PLANNING_ACTIVE --> FALLBACK_TRAJ : "optimiser timeout or infeasible"
  FALLBACK_TRAJ --> PLANNING_ACTIVE : "nominal convergence restored"
  FALLBACK_TRAJ --> SUPPRESSED : "fallback infeasible or island reject"
  DEGRADED_PLAN --> SUPPRESSED : "deadline miss or ODD invalid"
  SUPPRESSED --> MRM_HANDOVER : "L3 active and MRM required"
  SUPPRESSED --> LIMP_HOME : "L2 fail silent recovery timeout"
  MRM_HANDOVER --> LIMP_HOME : "standstill and restart lock"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---
