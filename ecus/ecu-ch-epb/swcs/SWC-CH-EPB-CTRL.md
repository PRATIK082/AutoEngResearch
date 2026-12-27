# SWC-CH-EPB-CTRL

**Parent ECU:** `ECU-CH-EPB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

### 6.1 `SWC-CH-EPB-CTRL` — Apply/Release State and Interlocks

**Purpose:** arbitrate driver park switch, auto-hold, VDC hold authority and SRS post-crash flags; enforce release interlocks and compute target clamp force for the regulated 20 % gradient with cold-temperature margin. **Implements**: `REQ-EPB-FUN-001`, `REQ-EPB-FUN-003`, `REQ-EPB-FUN-004`.

```mermaid
flowchart LR
  SW["Park switch and auto hold"] --> REQ["Request arbiter"]
  VDC["VDC hold authority"] --> REQ
  SRS["SRS crash and low energy flags"] --> REQ
  WSS["Standstill and grade"] --> GRADE["20 percent grade clamp target"]
  GRADE --> MARGIN["Cold grease and voltage margin"]
  REQ --> MODE{"Apply or release"}
  MARGIN --> MODE
  MODE -->|"APPLY"| TGT["Target clamp kN to CLAMP"]
  MODE -->|"RELEASE"| INT{"Interlocks: driver command, BBW pressure, drive torque, standstill safing"}
  INT -->|"PASS"| REL["Target zero clamp to CLAMP"]
  INT -->|"FAIL"| SAFE["Keep current clamp and request BBW hold"]
```

```mermaid
flowchart TD
  START["10 ms EPB state machine runnable"] --> E2E{"E2E and SecOC verdict OK"}
  E2E -->|"NO"| SAFE["Fail safe: keep clamp if applied, request BBW hold, Dem U0121"]
  E2E -->|"YES"| STAND{"Standstill confirmed"}
  STAND -->|"NO"| APPLYCHK{"Apply requested while moving"}
  APPLYCHK -->|"YES"| SAFE
  APPLYCHK -->|"NO"| INH["Motion interlock: no apply no release"]
  STAND -->|"YES"| MODE{"Apply or release requested"}
  MODE -->|"APPLY"| TGT["Compute grade clamp target plus cold margin"]
  MODE -->|"RELEASE"| INT{"Release interlocks satisfied"}
  INT -->|"NO"| SAFE
  INT -->|"YES"| REL["Command controlled release"]
  TGT --> SAFETY["Forward to CLAMP and SAFETY gate"]
  REL --> SAFETY
  SAFE --> DIA["Dem and warning"]
  INH --> DIA
```

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant SWI as Park switch over LIN
  participant CTRL as SWC CH EPB CTRL
  participant CLAMP as SWC CH EPB CLAMP
  participant SAFETY as SWC CH EPB SAFETY
  participant BBW as ECU CH BBW
  DRV->>SWI: Pull park switch at standstill
  SWI->>CTRL: Park apply request E2E P05
  CTRL->>CTRL: Check standstill and 20 percent grade target
  CTRL->>CLAMP: Target clamp kN plus cold margin
  CLAMP->>SAFETY: Raw dual motor duty
  SAFETY->>CLAMP: Guarded drive enable and motors apply
  Note over DRV,BBW: Inject release request while drive torque active
  DRV->>SWI: Release park switch
  SWI->>CTRL: Release request
  CTRL->>BBW: Query service brake availability
  BBW-->>CTRL: Drive torque above creep threshold
  CTRL->>SAFETY: Inhibit release and keep clamp
  CTRL->>CTRL: Report release interlock fault if persistent
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_EPB_ApplyReq`, `CH_VDC_HoldAuth`, `CH_SRS_CrashFlag`, `CH_WSS_1..4` | bool, enum, bool, rad/s | E2E P04/P05 + SecOC on crash/ADS | 5–10 ms *(illustrative)* |
| In | `CH_BBW_BrakePressure`, `CH_VCU_DriveTorqueAct` | bar, Nm | E2E P05 | 10 ms *(illustrative)* |
| Out | `CH_EPB_TargetClamp`, `CH_EPB_Mode`, `CH_EPB_ReleaseOk` | kN, enum, bool | Internal ASIL-D VFB -> `CLAMP`, `SAFETY` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_EpbCtrl` 10 ms *(illustrative)*, WCET 0.8 ms *(illustrative)*; calibration: grade clamp target map for 20 % gradient, cold margin *(-25 C ~30 % clamp loss worked example)*, creep torque threshold, release debounce 300 ms *(illustrative)*; signed NvM calibration.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Release interlock conflict | Drive torque or missing BBW pressure at release | Keep clamp, request BBW hold, warn | `C1A10` *(illustrative)* |
| Apply request while moving | Standstill false and apply bit set | Inhibit apply, latch diagnostic event | `C1A10`, `0x19` freeze frame |
| Stale hold request | E2E timeout > 100 ms *(illustrative)* | Keep current clamp state, cancel ADS hold | `U0121`, `U0293` |
