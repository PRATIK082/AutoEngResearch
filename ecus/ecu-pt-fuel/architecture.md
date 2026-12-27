# ECU-PT-FUEL Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fuel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fuel.md).

## 5. ECU Context and Software Architecture

**Diagram 1 — Functional and block architecture.**

```mermaid
flowchart TD
    ECM["ECU PT ECM or PCM: rail pressure loop, injection, OBD and MIL"] -->|"LIN or CAN FD duty speed command with E2E"| ZCU["ZCU RL fuel partition"]
    ZCU --> PWM["Pump power stage 25 kHz PWM or 3 phase inverter"]
    PWM --> PUMP["In tank lift pump"]
    PUMP --> RAIL["Fuel feed and rail"]
    RAIL --> ENG["Combustion engine and high pressure pump"]
    FRP["Rail pressure sensor"] -->|"Analog or LIN to ECM"| ECM
    TANK["Level sender and tank thermistor"] --> ZCU
    SH["Pump current shunt and overcurrent latch"] --> ZCU
    ZCU -->|"Duty current level and fault status"| ECM
    CRASH["ECU CH CRASH hard wire cut"] -->|"Independent disable"| PWM
    EFUSE["ECU EN EFUSE 12 V supply"] --> ZCU
    ZCU --> CLUS["Cluster range display via ZCU RL body path"]
    TEST["Workshop tester UDS and OBD port"] --> ECM
    TEST -. "Local DID routing" .-> ZCU
```

**Diagram 2 — Power and signal redundancy topology.**

```mermaid
flowchart LR
    subgraph HOMOLOGATED["Homologated emissions ECU authority"]
      PLOOP["Rail pressure closed loop"] --> CMD["Pump speed command"]
      OBD["OBD MIL IUPR and unencrypted data"] --> PORT["Standard OBD port"]
    end
    subgraph ZONAL["ZCU RL ASIL B partition"]
      E2E["Command E2E and timeout gate"] --> PWM["PumpPwm_SW"]
      LEV["LevelSender_SW"] --> DRY["DryRunProt_SW"]
      PLAUS["PressReg_SW local plausibility"] --> DRY
      DRY --> PWM
    end
    subgraph HW["Independent hardware cut path"]
      OC["Hardware overcurrent latch"] --> DIS["Power stage disable"]
      CR["Crash rollover hard wire"] --> DIS
    end
    CMD --> E2E
    PWM --> DRV["25 kHz or 3 phase driver"]
    DRV --> MOT["Fuel pump motor"]
    MOT --> SH["Current shunt"]
    SH --> OC
    SH --> DRY
    DIS --> DRV
    PWM --> FPM["FPM diagnostic duty or CAN FD status"]
    FPM --> PLOOP
```

**Diagram 3 — Operating-mode state machine.**

```mermaid
stateDiagram-v2
  state "INACTIVE" as INACTIVE
  state "PRIME" as PRIME
  state "PRESSURE_SUPPORT" as PRESSURE_SUPPORT
  state "LIMP_DEFAULT" as LIMP_DEFAULT
  state "DRYRUN_CLAMP" as DRYRUN_CLAMP
  state "FAULT_OFF" as FAULT_OFF
  state "SERVICE" as SERVICE
  [*] --> INACTIVE
  INACTIVE --> PRIME: "IG ON and valid command"
  PRIME --> PRESSURE_SUPPORT: "Rail pressure reached and ECM confirms"
  PRESSURE_SUPPORT --> LIMP_DEFAULT: "Command timeout with last valid duty"
  PRESSURE_SUPPORT --> DRYRUN_CLAMP: "Low level or current floor violation"
  PRESSURE_SUPPORT --> FAULT_OFF: "Overcurrent short or crash cut"
  LIMP_DEFAULT --> PRESSURE_SUPPORT: "Valid command restored"
  LIMP_DEFAULT --> FAULT_OFF: "Link outage exceeds diagnosed bound"
  DRYRUN_CLAMP --> PRESSURE_SUPPORT: "Level and current plausibility restored"
  FAULT_OFF --> INACTIVE: "Fault diagnosed and ECM enables"
  INACTIVE --> SERVICE: "Engine stopped and UDS session"
  SERVICE --> INACTIVE: "Routines complete or reset"
```

**Software partitioning and interfaces (`SWE2-FUEL-001`).**

| SWC ID | Role | Partition | Principal ports / services | Scheduling *(illustrative)* |
|---|---|---|---|---|
| `SWC-PT-FUEL-PWM` | `PumpPwm_SW` | ASIL-B CP partition on ZCU-RL | `FUEL_PumpDuty_Cmd`, `FUEL_PumpDuty_Act`, `Pump_I_A`, `HW_Overcurrent`, `FPM_Status` | 10 ms runnable + hardware PWM |
| `SWC-PT-FUEL-PRES` | `PressReg_SW` | ASIL-B CP partition | `FRP_Sensor_V`, `FUEL_RailPlaus`, `ECM_PressReq_Echo` | 12.5 ms runnable |
| `SWC-PT-FUEL-LEVEL` | `LevelSender_SW` | QM/ASIL-B CP partition | `Level_Sender_Ohm`, `Tank_Temp_degC`, `FUEL_Level_Pct`, slosh filter state | 100 ms runnable |
| `SWC-PT-FUEL-DRY` | `DryRunProt_SW` | ASIL-B CP partition | `Pump_I_A`, `FUEL_Level_Pct`, `Crash_Cut_HW`, retry counter, Dem events | 12.5 ms runnable + crash interrupt |

---
