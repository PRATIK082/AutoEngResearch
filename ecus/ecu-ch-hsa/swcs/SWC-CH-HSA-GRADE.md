# SWC-CH-HSA-GRADE

**Parent ECU:** `ECU-CH-HSA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

### 6.1 `SWC-CH-HSA-GRADE` — Grade and Standstill Estimation

**Purpose:** estimate road gradient, confirm true standstill (zero wheel rotation, brake pressure applied, no driveline creep), cross-check IMU longitudinal acceleration against wheel-speed derivative and publish `CH_HSA_GradeEst` with a validity bitfield. **Implements**: `REQ-HSA-FUN-002`, `REQ-HSA-IF-003`.

```mermaid
flowchart LR
  IMU["IMU longitudinal accel E2E P04"] --> FILT["Low pass and bias offset compensation"]
  WSS["Four wheel speeds"] --> VREF["Reference speed and standstill detector"]
  PRESS["Wheel and master pressure"] --> PCHK["Pressure hold plausibility"]
  VREF --> GRADE["Grade theta estimate from Ax while stationary"]
  FILT --> GRADE
  GRADE --> DEAD["Flat ground deadband inhibit"]
  PCHK --> VALID["Grade validity bitfield"]
  DEAD --> OUT1["Port CH_HSA_GradeEst percent"]
  VALID --> OUT2["Port CH_HSA_StandstillValid"]
```

```mermaid
flowchart TD
  START["10 ms grade estimation runnable"] --> E2E{"IMU and WSS E2E OK"}
  E2E -->|"NO"| SAFE["Fail safe: grade invalid, inhibit hold arming, Dem U0100 or C0040"]
  E2E -->|"YES"| STAND{"All wheel speeds near zero and brake pressure above threshold"}
  STAND -->|"NO"| INH["Clear standstill, allow normal release"]
  STAND -->|"YES"| BIAS{"IMU accel vs wheel derivative consistent"}
  BIAS -->|"NO"| SAFE
  BIAS -->|"YES"| DEAD{"Abs grade above flat deadband"}
  DEAD -->|"NO"| INH
  DEAD -->|"YES"| PUB["Publish grade and standstill valid"]
  SAFE --> OUT["Publish degraded state to HOLD and DIA"]
  INH --> OUT
  PUB --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant IMU as IMU sensor over SPI
  participant DIA as SWC CH HSA DIA
  participant GRADE as SWC CH HSA GRADE
  participant HOLD as SWC CH HSA HOLD
  participant REL as SWC CH HSA REL
  IMU->>DIA: Longitudinal accel P04 E2E frame
  DIA->>GRADE: Validated accel plus WSS and pressure
  GRADE->>GRADE: Standstill debounce and grade estimate
  GRADE->>HOLD: CH_HSA_GradeEst and StandstillValid
  GRADE->>REL: Grade for launch hysteresis calculation
  Note over IMU,HOLD: Inject IMU E2E CRC fault at standstill on grade
  DIA-->>GRADE: E2E FAIL on IMU P04
  GRADE->>HOLD: GradeValid false
  GRADE->>DIA: Dem C0040 plus freeze frame
  HOLD->>HOLD: Clear dual-inverted hold enable and release any hold
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_IMU_Ax`, `CH_WSS_1..4` | m/s², rad/s | E2E P04 via `SWC-CH-HSA-DIA` | 10 ms *(illustrative)* |
| In | `CH_ESC_PressAct`, `CH_PED_Demand_a/b` | bar, m/s² | Internal ASIL-D VFB + E2E P05 | 5–10 ms *(illustrative)* |
| Out | `CH_HSA_GradeEst`, `CH_HSA_StandstillValid` | %, bool | Internal ASIL-D VFB -> `HOLD`, `REL` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_HsaEst` 10 ms *(illustrative)*, WCET 0.6 ms *(illustrative)*; calibration: standstill speed threshold 0.1 m/s *(illustrative)*, IMU offset learn window, grade deadband +/-1.5 % *(illustrative)*, standstill debounce 200 ms *(illustrative)*; NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| IMU bias / E2E failure | CRC/counter fail or accel divergence | Grade invalid, inhibit HSA hold | `C0040`, `U0100`, `0x19` freeze frame |
| Wheel-speed implausibility | Divergence > 20 % *(illustrative)* for > 100 ms | Standstill invalid, release hold | `C0035`–`C0050` |
| Brake pressure sensor drift | Master vs wheel pressure mismatch | Inhibit hold arming, retain service brake | `C1095` |
