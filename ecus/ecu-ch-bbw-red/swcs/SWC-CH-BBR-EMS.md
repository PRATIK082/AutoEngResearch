# SWC-CH-BBR-EMS

**Parent ECU:** `ECU-CH-BBW-RED`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

### 5.2 `SWC-CH-BBR-EMS` — ETBS Energy Management and Warning Ladder

**Architecture & responsibility.** `R_ReserveEst` estimates usable energy from reserve voltage, temperature, ageing and discharged Ampere-hours; `R_ActuationCount` tracks the UN R13-H 02 eight full actuations plus ninth secondary capability [R1][R3]; `R_WarningLadder` asserts the red tell-tale and acoustic signal no later than 60 s after red; `R_EmergencyFunc` commands progressive deceleration to `<= 20 km/h` within 60 s after the acoustic signal [R3].

```mermaid
flowchart TD
  A["Reserve voltage current temperature and ageing"] --> B["R_ReserveEst usable energy"]
  C["Actuator current and actuation duration"] --> D["R_ActuationCount 8 plus 1 tracker"]
  B --> E{"Service braking ensured by two independent circuits"}
  D --> E
  E -- "Yes" --> F["EMS_NORMAL"]
  E -- "No" --> G["Red warning assertion"]
  G --> H{"Acoustic within 60 s R13-H 02"}
  H -- "No" --> I["Acoustic timer running"]
  H -- "Yes" --> J["R_EmergencyFunc progressive decel aim"]
  J --> K{"Speed at or below 20 km/h within 60 s"}
  K -- "No" --> J
  K -- "Yes" --> L["SAFE_STOP and EPB hold request"]
  L --> M["C1A06 and EDR snapshot"]
```

**Sequence diagram (energy depletion and emergency function).**

```mermaid
sequenceDiagram
  participant RES as Electrical energy reserve
  participant EMS as SWC-CH-BBR-EMS
  participant DEM as SWC-CH-BBR-DEM
  participant ACT as SWC-CH-BBR-ACT
  participant DRV as Driver warning and cluster
  participant EPB as ECU-CH-EPB
  participant DEMEM as Dem and EDR
  RES->>EMS: Voltage SOC temperature and actuation count
  Note over RES,EMS: Eight full actuations at 8.0 s each R13-H 02
  EMS->>DEMEM: Log ninth secondary capability margin
  EMS->>DRV: Red warning when two circuits no longer assured
  EMS->>DRV: Acoustic signal no later than 60 s after red
  EMS->>DEM: LowEnergyEmergency class
  DEM->>ACT: Progressive deceleration request
  ACT-->>EMS: Achieved speed at or below 20 km/h within 60 s
  EMS->>EPB: Standstill hold request
  EMS->>DEMEM: C1A06 and freeze frame
```

**State machine (ETBS warning and emergency ladder).**

```mermaid
stateDiagram-v2
  state "EMS_INIT" as EMS_INIT
  state "RESERVE_OK" as RESERVE_OK
  state "RED_WARNING" as RED_WARNING
  state "ACOUSTIC_ACTIVE" as ACOUSTIC_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "SAFE_STOP_EPB" as SAFE_STOP_EPB
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> EMS_INIT
  EMS_INIT --> RESERVE_OK: Self test and 8 plus 1 capability pass
  EMS_INIT --> SERVICE_LOCKOUT: Reserve self test fail
  RESERVE_OK --> RED_WARNING: Two independent circuits no longer assured
  RED_WARNING --> ACOUSTIC_ACTIVE: Acoustic within 60 s R13-H 02
  ACOUSTIC_ACTIVE --> LOW_ENERGY_EMERGENCY: Emergency function active
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: At or below 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive away
  SERVICE_LOCKOUT --> EMS_INIT: Repair reserve and UDS 0x14 clear
```

**Interface / calibration / failure modes.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | Reserve voltage, current, temperature, ageing factor, brake pressure demand | V, A, C, fraction, MPa; redundant ADC | 20 ms |
| IN | `CH_BBR_PrimaryHealth`, `CH_BBR_ActState` | enum; internal RTE + E2E mirror | 10 ms |
| OUT | `CH_BBR_EMSState`, `CH_BBR_RedWarnReq`, `CH_BBR_AcousticReq`, `CH_BBR_EmergencyDecel` | enum, bool, m/s²; E2E P05 + SecOC on external bus | 10 / 20 ms |
| Calibration | `RedThresholdSocPct` *(assumption)*, `AcousticDelayS` 60 [R3], `EmergencySpeedKmh` 20 [R3], `EmergencyWindowS` 60 [R3], `FullActuationS` 8.0 [R3], `IntervalS` 5.0 [R3] | Signed `NvM` DIDs; regulatory limits are read-only bounds | At `LV_INIT` / type approval |

Failure modes: reserve estimator divergence → fall back to conservative voltage-only threshold and `C1A06` *(illustrative)*; actuation counter non-volatile write failure → inhibit service release and set `C1A07` *(illustrative)*; acoustic generator fault → escalate deceleration earlier and log `C1A09` *(illustrative)* without suppressing red warning.
