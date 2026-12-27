# SWC-1

**Parent ECU:** `ECU-PT-ECM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

### 5.1 SWC-1 `AirPathTorq_SW` — Air-Path and Indicated Torque Estimation

**Role / ASIL:** ASIL-D *(illustrative)*. Estimates air charge per cylinder, lambda target, pumping/friction losses and indicated torque; supplies torque baseline to `InjIgnCtl_SW` and `EcmSafeSup_SW`. Domain trace: `AirPath_SW`, `TorqueInd_SW` in [D1 domain](../domains/01-powertrain-propulsion.md) §6.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS["Sensors and bus inputs"]
    MAP["MAP and MAF ADC"]
    TEMP["ECT IAT and intake temp"]
    CAM["Crank and cam angle"]
    O2["Wideband and switching O2"]
    BUS["VCU torque request with E2E"]
  end
  subgraph SWC["AirPathTorq_SW ASIL-D OS-Application"]
    ACQ["SensorAcq_Run scaling and filtering"]
    PLAUS["Plausibility_Run cross checks and debounce"]
    CHARGE["AirCharge_Run volumetric efficiency model"]
    TORQ["TorqEst_Run indicated and friction torque"]
    LIMIT["Limit_Run catalyst and smoke caps"]
    OUT["PortWriter_Run RTE outputs"]
  end
  MAP --> ACQ
  TEMP --> ACQ
  CAM --> ACQ
  O2 --> ACQ
  BUS --> PLAUS
  ACQ --> PLAUS
  PLAUS --> CHARGE
  CHARGE --> TORQ
  TORQ --> LIMIT
  LIMIT --> OUT
  PLAUS -->|"Sensor fault"| FAULT["Dem event and degraded estimate"]
  OUT -->|"Air mass and torque"| INJ["InjIgnCtl_SW"]
  OUT -->|"Torque estimate"| SUP["EcmSafeSup_SW"]
  OUT -->|"CAN FD E2E"| VCU["ECU-PT-VCU"]
```

#### Decision flowchart

```mermaid
flowchart TD
  A["Start AirPath_Run"] --> B{"Crank and cam synchronised?"}
  B -->|"No"| C["Inhibit fueling request and set SYNC_LOST"]
  B -->|"Yes"| D{"MAP MAF ECT IAT in range?"}
  D -->|"No"| E{"Debounce 20 ms elapsed?"}
  E -->|"No"| F["Hold last valid estimate and increment FDC"]
  E -->|"Yes"| G["Report Dem sensor event and select substitute model"]
  D -->|"Yes"| H{"MAF and MAP cross plausible?"}
  H -->|"No"| G
  H -->|"Yes"| I["Compute air charge and indicated torque from calibrated maps"]
  I --> J{"Torque demand above catalyst or smoke cap?"}
  J -->|"Yes"| K["Clamp to cap and flag derate"]
  J -->|"No"| L["Publish E2E protected air mass and torque"]
  G --> M["Request limp home cap from EcmSafeSup_SW"]
  K --> L
  C --> N["Return status enum"]
  F --> N
  M --> N
  L --> N
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant MCAL as "MCAL ADC and GTIM"
  participant AP as "AirPathTorq_SW"
  participant RTE as "RTE and E2E Transformer"
  participant VCU as "ECU-PT-VCU"
  participant INJ as "InjIgnCtl_SW"
  participant DEM as "Dem"
  MCAL->>AP: MAP MAF ECT IAT crank and cam angle
  AP->>AP: Scale filter and check range
  RTE->>AP: VCU torque request with E2E CRC and counter
  AP->>AP: Verify E2E and cross plausibility
  AP->>INJ: Air charge mg per cylinder and indicated torque
  INJ-->>AP: Requested lambda and spark efficiency feedback
  AP->>RTE: Air mass and indicated torque signal group
  RTE->>VCU: CAN FD E2E protected broadcast
  Note over MCAL,DEM: Inject MAF open circuit fault
  MCAL->>AP: MAF signal below diagnostic floor
  AP->>DEM: Set sensor fault detection counter
  AP->>INJ: Substitute MAP based air charge and derate flag
```

#### State machine

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "SYNC_LOST" as SYNC_LOST
  state "NORMAL_EST" as NORMAL_EST
  state "SUBSTITUTE_EST" as SUBSTITUTE_EST
  state "DERATE" as DERATE
  state "FAULT_LATCHED" as FAULT_LATCHED
  [*] --> INIT
  INIT --> SYNC_LOST: Power on reset and no crank sync
  SYNC_LOST --> NORMAL_EST: Crank cam ratio valid and sensors plausible
  NORMAL_EST --> SUBSTITUTE_EST: Single sensor fault and 20 ms debounce
  NORMAL_EST --> DERATE: Catalyst or smoke cap active
  SUBSTITUTE_EST --> DERATE: Substitute model confidence low
  SUBSTITUTE_EST --> NORMAL_EST: Sensor recovered for 100 ms
  DERATE --> NORMAL_EST: Cap cleared
  NORMAL_EST --> FAULT_LATCHED: Dual sensor disagreement or E2E loss
  SUBSTITUTE_EST --> FAULT_LATCHED: Substitute limit exceeded
  FAULT_LATCHED --> INIT: Fault cleared and ignition cycle reset
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | MAP, MAF, ECT, IAT, O2 | MCAL ADC / LIN | kPa, kg/h, deg C, lambda ratio | Range + ration check |
| IN | Crank/cam tooth events | GTIM | degrees crank angle | Sync ratio + tooth-gap monitor |
| IN | `PT_VCU_TorqueCmd` | CAN FD RTE | Nm, 1 Nm/bit *(assumption)* | E2E CRC + counter + SecOC |
| OUT | `PT_ECM_AirMass`, `PT_ECM_IndicatedTorque` | RTE to VCU/HCU/TCM | mg/cyl, Nm | E2E CRC + counter |
| OUT | Air charge, lambda target, derate flag | `InjIgnCtl_SW`, `EcmSafeSup_SW` | Internal RTE ports | Redundant range check at receiver |

#### Scheduling

| Runnable / task | Trigger | Period *(illustrative)* | Priority | ASIL | Max WCET *(illustrative)* |
|---|---|---|---|---|---|
| `SensorAcq_Run` | 10 ms OS task + ADC ISR | 2-10 ms | High | ASIL-D | 0.3 ms |
| `Plausibility_Run` | 10 ms OS task | 10 ms | High | ASIL-D | 0.2 ms |
| `AirCharge_Run` / `TorqEst_Run` | 10 ms OS task | 10 ms | High | ASIL-D | 0.6 ms |
| `AngleSync_Run` | GTIM tooth ISR | Crank-angle synchronous | Highest bounded | ASIL-D | 0.05 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical range *(illustrative)* | Safety bounds |
|---|---|---|---|
| `VE_Table[Nrpm][Nload]` | Volumetric efficiency map | 0.3-1.1 dimensionless *(illustrative)* | Clamped to physical envelope |
| `MAF_MAP_DeltaMax` | Cross-plausibility tolerance | 10-20 percent *(illustrative)* | Exceedance starts FDC |
| `SensorDebounce_ms` | Fault debounce | 20 ms *(illustrative)* | Bounded by FTTI budget |
| `CatalystTempCap_degC` | Catalyst thermal torque cap | 850-950 deg C *(illustrative)* | Override by `EcmSafeSup_SW` |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | Emission DTC (SAE J1979 / J2012-DA) | UDS / Dem handling |
|---|---|---|---|---|
| MAF drift or open circuit | Range + MAP cross-plausibility | MAP-based substitute + torque derate | `P0101`/`P0102` *(illustrative)* | `0x19 0x02`/`0x04`, FDC via `0x19 0x14`, freeze frame |
| MAP sensor short / stuck | Rail/barometric comparison | Substitute + limp | `P0107`/`P0108` *(illustrative)* | Dem event with OBD group `0x33` |
| Crank/cam sync loss | Tooth-gap monitor | Fuel/spark inhibit via supervisor | `P0335` *(illustrative)* | `0x19 0x02`, high-priority Dem event |
| Torque estimation divergence | Independent `EcmSafeSup_SW` comparison | `SAFE_FUEL_CUT` | `P1Axx` enhanced *(illustrative)* | `0x19 0x06` extended data, security/audit log if tamper suspected |
