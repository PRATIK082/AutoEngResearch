# SWC-CH-ESC-WSS

**Parent ECU:** `ECU-CH-ESC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

### 6.1 `SWC-CH-ESC-WSS` — Wheel-Speed and Slip Estimation

**Purpose:** convert four wheel-speed pulse trains into wheel angular velocities, select a plausibilised reference vehicle speed, estimate per-wheel slip and road adhesion coefficient, and pre-validate IMU yaw rate, lateral/longitudinal acceleration and steering angle for the control law. UN R13-H Annex 6 §4.1.1 sensor-anomaly detection by 10 km/h (15 km/h delayed for non-rotating wheel) is a direct acceptance driver.

```mermaid
flowchart LR
  P1["WSS FL pulse count"] --> F1["Period and tooth debounce"]
  P2["WSS FR pulse count"] --> F1
  P3["WSS RL pulse count"] --> F1
  P4["WSS RR pulse count"] --> F1
  F1 --> OMEGA["Four wheel omega rad/s"]
  OMEGA --> PLAUS["Wheel plausibility and reference speed select high"]
  PLAUS --> SLIP["Slip lambda and wheel acceleration"]
  PLAUS --> MU["Road mu estimator"]
  IMU["Yaw rate and accel SPI"] --> IMUP["IMU offset and rate plausibility"]
  SAS["Steering angle"] --> YAWREF["Desired yaw rate model"]
  OMEGA --> YAWREF
  MU --> YAWREF
  YAWREF --> YAWERR["Yaw error and side slip derivative"]
  SLIP --> OUT1["Port CH_WSS_1..4 and CH_ESC_Slip"]
  YAWERR --> OUT2["Port CH_IMU_YawRate and CH_ESC_YawErr"]
  IMUP --> OUT3["Port CH_ESC_SensorState"]
```

```mermaid
flowchart TD
  START["5 ms estimation runnable"] --> TOOTH{"Pulse period within max tooth gap"}
  TOOTH -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent over calibration debounce"}
  DB -->|"YES"| DTC["Set wheel speed DTC and exclude wheel"]
  DB -->|"NO"| START
  TOOTH -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> REF{"All 4 wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = max wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU longitudinal accel integration plus remaining wheels"]
  SEL --> SLIP["Slip lambda per wheel"]
  FALL --> SLIP
  SLIP --> YAW{"Yaw rate vs desired yaw within threshold"}
  YAW -->|"NO"| FLAG["Set ESC yaw error flag"]
  YAW -->|"YES"| CLEAR["Clear yaw error flag"]
  DTC --> SAFEOUT["Publish degraded sensor state to MOD and MON"]
  FLAG --> SAFEOUT
  CLEAR --> SAFEOUT
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant WSS as SWC CH ESC WSS
  participant DIA as SWC CH ESC DIA
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  ISR->>WSS: Capture 4 wheel pulse timestamps
  WSS->>WSS: Compute omega with 1 ms debounce
  WSS->>DIA: Request IMU P04 and SAS P05 E2E status
  DIA-->>WSS: Valid yaw rate steering angle and pedal channels
  WSS->>WSS: Reference speed slip and desired yaw model
  WSS->>MOD: CH_WSS_1..4 CH_ESC_Slip CH_ESC_YawErr
  WSS->>MON: Sensor plausibility bitfield
  Note over ISR,MON: Inject single wheel open circuit fault
  ISR-->>WSS: Zero pulses for 60 ms threshold illustrative
  WSS->>DIA: Dem event C0035 plus freeze frame
  WSS->>MON: Sensor degraded state
  MON->>MOD: Limit ABS to remaining 3 wheels and keep service brake
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> VALID: Four wheel pulse trains plausible
  INIT --> DEGRADED: Single channel open or short at IG_ON
  VALID --> ABS_CYCLING: Wheel slip above ABS limit
  VALID --> ESC_DEVIATION: Yaw error above ESC limit
  ABS_CYCLING --> VALID: Slip cleared
  ESC_DEVIATION --> VALID: Yaw converged
  VALID --> DEGRADED: Single wheel anomaly confirmed after debounce
  DEGRADED --> VALID: Sensor recovers for calibration debounce
  DEGRADED --> SAFE_EST: Two or more channels implausible or IMU fault
  SAFE_EST --> VALID: Authenticated repair and self test pass
  SAFE_EST --> SERVICE: Ignition cycle with persisted fault
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_Pulse_1..4` | Hall/inductive pulse period, 1 ms ISR *(illustrative)* | Current-mode open/short detection | 1 ms *(illustrative)* |
| In | `CH_IMU_YawRate`, `CH_IMU_Ay`, `CH_IMU_Ax` | deg/s, m/s² | E2E P04 via `SWC-CH-ESC-DIA` | 2–5 ms *(illustrative)* |
| In | `CH_SAS_Angle`, `CH_PED_Demand_a/b` | deg, m/s² | E2E P05, dual-channel divergence > 10 % / 30 ms *(illustrative)* | 5 ms *(illustrative)* |
| Out | `CH_WSS_1..4`, `CH_ESC_Slip_1..4`, `CH_ESC_RefSpeed` | rad/s, ratio, m/s | Internal ASIL-D VFB | 5 ms *(illustrative)* |
| Out | `CH_ESC_YawErr`, `CH_ESC_MuEst`, `CH_ESC_SensorState` | deg/s, ratio, bitfield | Internal ASIL-D VFB -> `MON` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Est` 5 ms *(illustrative)*, WCET 1.2 ms *(illustrative)*; calibration vectors: wheel radius `R_w` (m), pole tooth count, slip trigger lambda threshold, wheel-acceleration threshold, ABS low-speed inhibit 15 km/h *(illustrative)*, ESC enable > 20 km/h (sourced UN R13-H Annex 9 Part A 2.2.2), yaw-rate offset learn, sensor-anomaly debounce 60 ms *(illustrative)*; all calibration stored in NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(all hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of range | Exclude wheel, ABS degraded to remaining wheels, yellow warning | `C0035`–`C0050` per corner, `0x19` freeze frame |
| Wheel-speed plausibility / diameter mismatch | Reference speed divergence > 20 % *(illustrative)* for > 100 ms *(illustrative)* | Disable ESC yaw model, retain ABS and base braking | `C0055`, `U0300` calibration mismatch |
| IMU yaw-rate offset / SPI E2E failure | Offset > threshold or CRC/counter fail | Disable ESC stability intervention, retain ABS | `C1145`, `U0100` lost comm |
| Pedal dual-channel divergence | `> 10 %` for `> 30 ms` *(illustrative)* | Conservative demand = min channel, diagnose | `C1090`, `P0571` *(illustrative)* |
