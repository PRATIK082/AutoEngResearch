# SWC-CH-ABS-SLIP

**Parent ECU:** `ECU-CH-ABS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

### 6.2 `SWC-CH-ABS-SLIP` — Reference Speed and Slip Estimation

**Purpose:** compute a plausibilised reference vehicle speed, per-wheel slip ratio and wheel deceleration/acceleration trends, plus an adhesion estimate used by the phase controller to satisfy epsilon >= 0.75.

```mermaid
flowchart TD
  OMEGA["Four wheel omega"] --> REF{"All four wheels plausible"}
  REF -->|"YES"| SEL["Reference speed = highest wheel speed"]
  REF -->|"NO"| FALL["Reference speed = IMU accel integration plus remaining wheels"]
  SEL --> SLIP["Slip lambda and wheel acceleration per wheel"]
  FALL --> SLIP
  SLIP --> MU["Low adhesion high adhesion classifier"]
  MU --> OUT["Port CH_ABS_Slip_1..4 CH_ABS_RefSpeed CH_ABS_MuEst"]
```

```mermaid
sequenceDiagram
  autonumber
  participant ISR as WSS pulse ISR
  participant WSS as SWC CH ABS WSS
  participant SLIP as SWC CH ABS SLIP
  participant MOD as SWC CH ABS MOD
  participant DIA as SWC CH ABS DIA
  ISR->>WSS: Capture four wheel pulse timestamps
  WSS->>WSS: Compute omega and sensor state
  WSS->>SLIP: CH_WSS_1..4 CH_ABS_SensorState
  DIA->>SLIP: Validated IMU Ax and pedal demand
  SLIP->>SLIP: Select reference speed and slip lambda
  SLIP->>MOD: CH_ABS_Slip_1..4 CH_ABS_RefSpeed CH_ABS_MuEst
  Note over ISR,MOD: Inject rear right wheel open circuit at 30 km/h
  ISR-->>WSS: Zero pulse train exceeds debounce
  WSS->>DIA: Dem event C0050 and freeze frame
  WSS->>SLIP: Sensor state marks RR invalid
  SLIP->>MOD: Reference speed from IMU plus three wheels
  MOD->>DIA: Yellow ABS warning and degraded ABS request
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_1..4`, `CH_ABS_SensorState`, `CH_IMU_Ax` | rad/s, bitfield, m/s² | Internal VFB / E2E P04 | 5 ms *(illustrative)* |
| Out | `CH_ABS_Slip_1..4`, `CH_ABS_RefSpeed`, `CH_ABS_MuEst` | ratio, m/s, ratio | Internal ASIL-D VFB -> `MOD` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Slip` 5 ms *(illustrative)*, WCET 1.1 ms *(illustrative)*; calibration: slip trigger lambda_T, wheel deceleration trigger, IMU reference-speed blend gain, low-mu classifier bounds; epsilon >= 0.75 is a sourced acceptance outcome, not a calibration constant.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Reference speed implausible | IMU integration and wheel set divergence | Inhibit ABS cycling, retain passive hydraulic braking | `C0055`, `C1A00` *(illustrative)* |
| Wheel deceleration spike without pressure change | Wheel accel vs pressure sensor mismatch | Flag sensor plausibility, exclude affected wheel | `C0040`–`C0050`, `0x19` |
