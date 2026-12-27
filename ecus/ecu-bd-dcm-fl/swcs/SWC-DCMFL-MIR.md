# SWC-DCMFL-MIR

**Parent ECU:** `ECU-BD-DCM-FL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

### 5.3 `SWC-DCMFL-MIR` — Mirror Fold, Heating and Dimming

**Responsibility.** Execute mirror fold/unfold, heating and electrochromic dimming requests with obstruction/thermal cut-back, and report status to `ZCU-FL` [D4 derivation](../domains/04-body-comfort-lighting.md) §6.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["MirrorFoldCmd MirrorHeatCmd TintLevel"] --> VAL["SecOC and E2EXf validation"]
  LOCK["LockState and PowerModeState"] --> ARB["Fold and heat arbiter"]
  VAL --> ARB
  CUR["Fold motor current and heater temperature"] --> MON["Obstruction and thermal monitor"]
  ARB --> DRV["Fold H-bridge heater HSD and tint DAC"]
  MON -->|"Obstruction or overheat"| CUT["Cut back affected output and Dem"]
  CUT --> DRV
  DRV --> HW["Mirror fold motor heater element and EC glass"]
  DRV --> STATUS["MirrorStatus to ZCU-FL"]
  CUT --> DEM["Dem event"]
```

Traces: `REQ-BD-IF-003`, `REQ-BD-EN-003`, `REQ-BODY-DOOR-009`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms mirror runnable"] --> SUP["Supply valid and NVM coding OK"]
  SUP -->|"No"| SAFE["All mirror outputs off, Dem event"]
  SUP -->|"Yes"| E2E["SecOC MAC and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| FOLD["Fold request with lock state permission"]
  FOLD -->|"Yes"| CUR["Motor current above obstruction limit"]
  CUR -->|"Yes"| CUT["Reverse or stop fold, latch fault, Dem"]
  CUR -->|"No"| DRIVE["Drive fold heater and tint within thermal limits"]
  FOLD -->|"No"| HEAT["Heater or dim request active"]
  HEAT -->|"Yes"| TEMP["Junction or glass temperature below derate"]
  TEMP -->|"No"| CUT
  TEMP -->|"Yes"| DRIVE
  HEAT -->|"No"| OFF["Outputs off and publish MirrorStatus"]
  DRIVE --> PUBLISH["Publish MirrorStatus to ZCU-FL"]
```

Traces: `REQ-BD-EN-003`, `REQ-BD-IF-003`; current/temperature thresholds *(illustrative)*.

#### 5.3.3 Interaction sequence (fold obstruction cut-back)

```mermaid
sequenceDiagram
  participant "ZCU-FL" as ZFL
  participant "SWC-DCMFL-MIR" as MIR
  participant "Fold Motor and Heater" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  ZFL->>MIR: "MirrorFoldCmd fold with SecOC"
  MIR->>HW: "Fold H-bridge drive and current monitor"
  HW-->>MIR: "Current above obstruction threshold"
  MIR->>HW: "Stop fold and release torque"
  MIR->>DIAG: "Fold obstruction status"
  DIAG->>DEM: "Dem_SetEventStatus with current and temperature"
  MIR-->>ZFL: "MirrorStatus fold_fault, other mirror unaffected"
```

Traces: `REQ-BD-EN-003`, `REQ-BODY-DOOR-009`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `MirrorFoldCmd`, `MirrorHeatCmd`, `TintLevel`, `LockState`, `PowerModeState`, fold motor current, heater/glass temperature, SecOC/E2E status. |
| **Outputs** | `MirrorStatus`, fold H-bridge, heater high-side, tint DAC command, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Fold obstruction current threshold, fold travel timeout, heater derate/cut-back temperature, tint ramp rate *(illustrative)* [Ref 4]. |
| **Failure modes / DTC / UDS** | Fold obstruction `B2220-01` *(illustrative)*; heater open/short `B2220-02` *(illustrative)*; tint driver fault `B2220-03` *(illustrative)*; `0x19`, `0x22`, `0x2F` under `0x27` [Ref 7]. |

---
