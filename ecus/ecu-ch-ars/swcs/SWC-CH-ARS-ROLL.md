# SWC-CH-ARS-ROLL

**Parent ECU:** `ECU-CH-ARS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

### 6.1 `SWC-CH-ARS-ROLL` — Body Roll State Estimation

**Purpose:** fuse roll-rate gyro, lateral acceleration and corner ride-height inputs into a bounded body roll angle and roll-rate estimate with offset/drift supervision. **Implements**: `REQ-ARS-FUN-002`, `REQ-ARS-IF-003`.

```mermaid
flowchart LR
  GYRO["Roll rate gyro E2E P04"] --> COMP["Offset compensation and integration"]
  AY["Lateral acceleration"] --> MODEL["Quasi static roll model"]
  HEIGHT["Corner ride height"] --> MODEL
  COMP --> FUSE["Fused roll angle and roll rate"]
  MODEL --> FUSE
  FUSE --> PLAUS{"Gyro vs model residual OK"}
  PLAUS -->|"YES"| OUT["Port CH_ARS_RollRate and CH_ARS_RollEst"]
  PLAUS -->|"NO"| DEG["Degraded flag and zero torque request"]
```

```mermaid
flowchart TD
  START["5 ms roll estimation runnable"] --> E2E{"Roll rate and lateral accel E2E OK"}
  E2E -->|"NO"| SAFE["Fail safe: roll estimate invalid, zero torque request, Dem C1C00"]
  E2E -->|"YES"| OFFSET{"Gyro offset within learned bound"}
  OFFSET -->|"NO"| SAFE
  OFFSET -->|"YES"| RES{"Gyro integrated roll vs quasi static model residual OK"}
  RES -->|"NO"| SAFE
  RES -->|"YES"| PUB["Publish roll angle roll rate and validity to TORQ"]
  SAFE --> OUT["Degraded state to TORQ and DEM"]
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as Roll rate and lateral accel sensor
  participant DIAG as SWC CH ARS DIAG
  participant ROLL as SWC CH ARS ROLL
  participant TORQ as SWC CH ARS TORQ
  IMU->>DIAG: Roll rate and Ay E2E P04
  DIAG->>ROLL: Validated gyro and lateral accel
  ROLL->>ROLL: Offset compensation model fusion and residual check
  ROLL->>TORQ: CH_ARS_RollRate and CH_ARS_RollEst
  Note over IMU,TORQ: Inject roll rate gyro bias drift
  IMU-->>DIAG: Integrated roll diverges from quasi static model
  ROLL->>TORQ: RollValid false and zero torque request
  ROLL->>DIAG: Dem C1C00 plus freeze frame
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_IMU_RollRate`, `CH_IMU_Ay`, `CH_ASUS_Height_1..4` | deg/s, m/s², mm | E2E P04 / P05 via `DIAG` | 5 ms *(sourced cycle)* |
| Out | `CH_ARS_RollRate`, `CH_ARS_RollEst`, `CH_ARS_RollValid` | deg/s, deg, bool | Internal ASIL-B VFB -> `TORQ` | 5 ms *(sourced cycle)* |

**Scheduling & calibration:** `Task_ArsRoll` 5 ms *(sourced)*, WCET 0.6 ms *(illustrative)*; calibration: gyro offset learn window, roll-model stiffness coefficient, residual threshold *(illustrative)*; signed NvM.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Roll-rate gyro bias / E2E failure | Residual vs model or CRC/counter fail | Roll invalid, zero torque request | `C1C00`, `U0100`, `0x19` freeze frame |
| Lateral-accel implausibility | Ay vs wheel/steering model divergence | Inhibit active roll, passive bar retained | `C1C00` |
