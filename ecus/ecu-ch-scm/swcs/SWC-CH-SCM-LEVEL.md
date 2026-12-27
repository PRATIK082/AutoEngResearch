# SWC-CH-SCM-LEVEL

**Parent ECU:** `ECU-CH-SCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

### 6.3 `SWC-CH-SCM-LEVEL` — Corner Height Plausibility and Target Selection

**Purpose:** acquire four corner heights over LIN, detect single-corner or cross-corner implausibility, arbitrate driver versus VDC/advisory height set-points, and publish a safe height target subject to speed and stability envelopes.

```mermaid
flowchart LR
  H1["Corner height FL FR RL RR"] --> PL["Height plausibility and roll balance"]
  SW["Driver ride height switch"] --> ARB{"Driver request active"}
  VDC["VDC speed and stability envelope"] --> ARB
  ARB -->|"YES"| TGT["Driver height target"]
  ARB -->|"NO"| ADV["VDC advisory height target if speed valid"]
  PL --> CHK{"All corners plausible"}
  CHK -->|"YES"| OUT["Publish height target and delta per corner"]
  CHK -->|"NO"| SAFE["Exclude implausible corner and hold axle target"]
  TGT --> OUT
  ADV --> OUT
  SAFE --> OUT
```

```mermaid
flowchart TD
  IN["50 ms height estimation"] --> R{"All 4 LIN heights within range"}
  R -->|"NO"| EX["Exclude corner after debounce"]
  R -->|"YES"| BAL{"Roll and pitch delta within envelope"}
  EX --> BAL
  BAL -->|"NO"| HOLD["Set VOLTAGE OR SENSOR HOLD and inhibit levelling"]
  BAL -->|"YES"| SPD{"VDC stability envelope OK"}
  SPD -->|"NO"| DRVONLY["Cancel advisory aero mode and keep driver height"]
  SPD -->|"YES"| PUB["Publish constrained height target to VALVE"]
  HOLD --> DTC["Dem C1C00 height implausible and yellow lamp"]
  DRVONLY --> PUB
```

```mermaid
sequenceDiagram
  autonumber
  participant LIN as LIN height sensors
  participant DIA as SWC CH SCM DIA
  participant LVL as SWC CH SCM LEVEL
  participant VLV as SWC CH SCM VALVE
  LIN->>LVL: Four corner heights 50 ms
  DIA->>LVL: Validated speed and stability envelope
  LVL->>LVL: Roll balance and target selection
  LVL->>VLV: Per corner height delta and target
  Note over LIN,VLV: Inject single corner height implausibility
  LIN-->>LVL: RL corner jumps outside plausibility band
  LVL->>LVL: Debounce and exclude RL corner
  LVL->>VLV: Hold axle target and inhibit RL valve
  LVL->>DIA: Dem event C1C00 and freeze frame
```

| Aspect | Specification |
|---|---|
| Inputs | LIN 2.2A four corner heights (mm), driver ride-height switch, `CH_VDC_ARB_State` and speed |
| Outputs | `CH_SCM_Level_1..4` (mm), `CH_SCM_HeightTarget` (mm), per-corner delta, `HeightPlausible` flag |
| Scheduling | `Task_Level` 50 ms *(illustrative)*; WCET 1.0 ms *(illustrative)* |
| Calibration | Height zero offsets, deadband, corner divergence debounce, speed-gated aero limits, roll/pitch envelope — all *(illustrative)* |
| Failure modes | LIN dropout, height-sensor open/short, sensor zero drift, conflicting driver/VDC mode |
| DTC / UDS | `C1C00` *(illustrative)*, `U0100`; `0x19`, `0x31` height zero learn in SERVICE only |

**Implements:** `SWE1-SCM-001`, `REQ-SCM-FUN-002`, `REQ-SCM-FUN-004`. **Status**: Approved *(pending vehicle calibration)*.
