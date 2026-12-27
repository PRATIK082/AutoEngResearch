# SWC-CH-BBW-SWITCH

**Parent ECU:** `ECU-CH-BBW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

### 5.3 `SWC-CH-BBW-SWITCH` — Redundancy & Minimum-Risk Brake Fallback

**Block architecture.** `R_HealthMon` aggregates E2E verdicts, `FORCE` deviation, supply/energy-reserve state and watchdog status; `R_Handover` drives fail-silent primary and confirms `BBW-RED` takeover over the independent CAN FD channel; `R_WarningLadder` implements the UN R13-H 02 red → acoustic ≤ 60 s → emergency function to ≤ 20 km/h within 60 s sequence [R1][R2]; `R_SafeStop` issues `SAFE_STOP` + `EPB` hold and, for ADS variants, reports MRM termination [R3].

```mermaid
flowchart TD
  A["Health inputs from PEDREQ FORCE E2E and WdgM"] --> B["R_HealthMon fault aggregation"]
  C["Supply voltage and ETBS reserve estimate"] --> B
  B --> D{"Primary recoverable"}
  D -- "Yes" --> E["Continue primary with degraded envelope"]
  D -- "No" --> F["Assert primary fail-silent"]
  F --> G["R_Handover request to ECU-CH-BBW-RED"]
  G --> H{"Backup confirmed within handover window assumption"}
  H -- "Yes" --> I["Backup braking active and monitor decel"]
  H -- "No" --> J["R_WarningLadder red and acoustic"]
  J --> K["Emergency function to standstill and EPB hold"]
  C --> L{"Reserve below red threshold R13-H 02"}
  L -- "Yes" --> J
  I --> M["R_SafeStop at standstill"]
  K --> M
  M --> N["ADS MRM terminated hazard lights and no drive-away R157"]
```

**Decision flowchart (handover and minimum-risk path).**

```mermaid
flowchart TD
  A["10 ms supervision cycle"] --> B{"Primary supply lockstep and E2E OK"}
  B -- "Yes" --> C{"Clamp deviation within threshold"}
  C -- "Yes" --> D["NORMAL_PRIMARY"]
  C -- "No" --> E{"Deviation recoverable within FTTI 20 ms illustrative"}
  E -- "Yes" --> D
  E -- "No" --> F["Primary fail-silent and C1A00"]
  B -- "No" --> F
  F --> G{"BBW-RED heartbeat and takeover confirmed"}
  G -- "Yes" --> H["BACKUP_BRAKING_ACTIVE"]
  G -- "No" --> I{"ETBS reserve above warning threshold"}
  I -- "Yes" --> I2["Repeat takeover request and red warning"]
  I -- "No" --> J["Acoustic within 60 s and emergency function to 20 km/h within 60 s"]
  H --> K{"Standstill reached"}
  J --> K
  K --> L["SAFE_STOP with EPB hold and drive-away inhibit"]
```

**Interaction sequence diagram (fault injection and recovery).**

```mermaid
sequenceDiagram
  participant PED as ECU-CH-PED
  participant BBW as ECU-CH-BBW
  participant SW as SWC-CH-BBW-SWITCH
  participant RED as ECU-CH-BBW-RED
  participant VDC as ECU-CH-VDC
  participant DEM as Dem and EDR
  PED->>BBW: Redundant demand with E2E P05
  BBW->>VDC: Achieved clamp and actuator health
  Note over BBW,SW: Inject primary supply loss and lockstep fault
  SW->>BBW: Dual-inverted enable off and fail-silent
  BBW-->>DEM: Report C1A00 and freeze frame
  SW->>RED: Independent handover request on backup CAN FD
  RED-->>SW: Takeover confirmed and backup clamp active
  VDC->>RED: MRM deceleration request capped at 4.0 m/s2 R157
  RED-->>VDC: Achieved deceleration to standstill
  SW->>DEM: Warning ladder red then acoustic then EPB hold
  Note over SW,RED: Drive-away inhibited until service reset R157
```

**State machine (supervision and minimum-risk states).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PRIMARY_ACTIVE" as PRIMARY_ACTIVE
  state "PRIMARY_DEGRADED" as PRIMARY_DEGRADED
  state "BACKUP_ACTIVE" as BACKUP_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "SAFE_STOP_EPB" as SAFE_STOP_EPB
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> INIT
  INIT --> PRIMARY_ACTIVE: Lockstep supply and E2E healthy
  INIT --> LOW_ENERGY_EMERGENCY: Reserve at warning threshold
  PRIMARY_ACTIVE --> PRIMARY_DEGRADED: Single recoverable fault
  PRIMARY_DEGRADED --> PRIMARY_ACTIVE: Fault cleared
  PRIMARY_ACTIVE --> BACKUP_ACTIVE: Primary fail-silent and RED confirmed
  PRIMARY_DEGRADED --> BACKUP_ACTIVE: Fault escalates
  PRIMARY_ACTIVE --> LOW_ENERGY_EMERGENCY: ETBS reserve below red threshold
  BACKUP_ACTIVE --> LOW_ENERGY_EMERGENCY: Backup reserve depleted
  BACKUP_ACTIVE --> SAFE_STOP_EPB: Standstill and EPB hold
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: Reduced to 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive-away
  SERVICE_LOCKOUT --> INIT: Repair and UDS 0x14 clear
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_ActState`, `CH_BBW_PedStatus`, E2E status vector, `WdgM` alive, supply voltage, reserve SOC | enum, bool, V, %; internal + E2E P05 on backup link | 10 ms |
| OUT | `CH_BBW_EnableGate`, `CH_BBW_HandoverReq`, `CH_BBW_WarnLamp`, `CH_BBW_AcousticReq`, `CH_BBW_MRMState` | bool / enum; E2E P05 + SecOC on external bus | 10 ms / event |
| Calibration | `HandoverTimeoutMs` *(assumption)*, `RedWarningSocPct` *(assumption)*, `AcousticDelayS` 60 [R2], `EmergencySpeedKmh` 20 [R2], `MrmDecelCap` 4.0 m/s² [R3] | `NvM` DIDs via `0x2E` under authentication | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Primary fail-silent / loss of braking | Lockstep, watchdog, supply or clamp deviation | Handover to `BBW-RED`, then emergency function | `C1A00` (canonical), `0x19 0x02`, EDR snapshot |
| Loss of communication with backup path | E2E P05 timeout + SecOC freshness fail | Escalate to `SAFE_STOP` / `EPB` hold | `U0121` (canonical), `0x19 0x04` |
| ETBS reserve below warning threshold | Energy-reserve estimator vs calibrated threshold [R2] | Red lamp, acoustic <= 60 s, emergency speed <= 20 km/h within 60 s | `C1A06` *(illustrative)*, `0x22` DID, `0x31` reserve test |
