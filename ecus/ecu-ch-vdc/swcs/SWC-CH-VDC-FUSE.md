# SWC-CH-VDC-FUSE

**Parent ECU:** `ECU-CH-VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

### 6.2 `SWC-CH-VDC-FUSE` — Dynamic State and Confidence Fusion

**Purpose:** convert plausibilised sensor signals into a single reference vehicle speed, yaw rate, side-slip derivative, adhesion estimate and a confidence bitfield used by `COORD` and `ARB`.

```mermaid
flowchart LR
  OMEGA["Wheel omega 1 to 4"] --> WPL["Wheel plausibility and reference speed"]
  YAW["Direct yaw rate IMU"] --> IPL["IMU offset and rate plausibility"]
  AY["Lateral accel IMU"] --> SLIPD["Side slip derivative estimate"]
  SAS["Steering angle"] --> MU["Adhesion and desired yaw basis"]
  RWSF["Rear steer angle"] --> MU
  WPL --> STATE["VDC dynamic state"]
  IPL --> STATE
  SLIPD --> STATE
  MU --> STATE
  STATE --> CONF["Confidence and degradation bitfield"]
```

```mermaid
flowchart TD
  IN["5 ms fusion runnable"] --> W{"At least 3 wheel speeds plausible"}
  W -->|"NO"| IMUF{"IMU longitudinal accel plausible"}
  IMUF -->|"YES"| FALL["Reference speed from IMU integration plus remaining wheels"]
  IMUF -->|"NO"| SAFE["Set FUSE_INVALID and request ARB limp"]
  W -->|"YES"| SEL["Reference speed = max plausible wheel speed"]
  FALL --> YC{"Direct yaw rate vs steering model within band"}
  SEL --> YC
  YC -->|"NO"| IMUFLG["Set yaw divergence and inhibit ADAS authority"]
  YC -->|"YES"| OK["Publish dynamic state and confidence OK"]
  SAFE --> OUT["Publish degradation bitfield to COORD and ARB"]
  IMUFLG --> OUT
  OK --> OUT
```

```mermaid
sequenceDiagram
  autonumber
  participant E2E as SWC CH VDC E2E
  participant FUSE as SWC CH VDC FUSE
  participant COORD as SWC CH VDC COORD
  participant ARB as SWC CH VDC ARB
  E2E->>FUSE: Validated wheel omega IMU yaw rate SAS angle
  FUSE->>FUSE: Reference speed slip side slip derivative
  FUSE->>COORD: Dynamic state and confidence OK
  Note over E2E,ARB: Inject IMU yaw rate bias above plausibility band
  E2E->>FUSE: Validated but physically implausible yaw rate
  FUSE->>FUSE: Compare yaw rate against steering model
  FUSE->>ARB: Yaw divergence flag and ADAS inhibit
  ARB->>ARB: Return authority to driver path and set yellow lamp
```

| Aspect | Specification |
|---|---|
| Inputs | `CH_WSS_1..4` (rad/s), `CH_IMU_YawRate` (deg/s), `CH_IMU_Ay/Ax` (m/s²), `CH_SAS_Angle` (deg), `CH_RWS_AngleAct` (deg) |
| Outputs | `CH_VDC_RefSpeed` (m/s), `CH_VDC_YawRate` (deg/s), `CH_VDC_SlipDeriv` (deg/s²), `CH_VDC_MuEst`, `CH_VDC_Confidence` |
| Scheduling | `Task_Fuse` 5 ms *(illustrative)*; WCET 1.1 ms *(illustrative)* |
| Calibration | Wheel radius, yaw-rate offset learn, wheel divergence > 20 percent for > 100 ms *(illustrative)*, confidence hysteresis |
| Failure modes | IMU offset/bias, wheel diameter mismatch, steering zero drift, side-slip observer divergence |
| DTC / UDS | `C0460` steering angle plausibility, `C0055` wheel speed plausibility, `C1145` yaw/IMU fault, `0x19` freeze frame *(illustrative)* |

**Implements:** `SWE1-VDC-001`, `REQ-VDC-FUN-001`, `REQ-VDC-SAF-001`. **Status**: Approved *(pending HIL calibration)*.
