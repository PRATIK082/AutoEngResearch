# SWC-CH-TCS-SLIP

**Parent ECU:** `ECU-CH-TCS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

### 6.1 `SWC-CH-TCS-SLIP` — Drive-Wheel Slip Estimation

**Purpose:** compute per-wheel slip ratio during propulsion, plausibilise driven-wheel acceleration against IMU longitudinal acceleration and classify low-adhesion launch conditions.

```mermaid
flowchart LR
  OMEGA["Four wheel omega and accel"] --> REF["Reference speed select high on nondriven wheels"]
  PT["Drive torque and regen status"] --> REF
  IMU["IMU longitudinal accel"] --> PLAUS["Accel plausibility check"]
  REF --> SLIP["Drive wheel slip lambda"]
  PLAUS --> SLIP
  SLIP --> MU["Adhesion and slip target map"]
  MU --> OUT["Port CH_TCS_Slip_1..4 and CH_TCS_SlipTarget"]
  PLAUS --> OUT2["Port CH_TCS_SensorState"]
```

```mermaid
flowchart TD
  START["10 ms slip runnable"] --> PLAUS{"Wheel speeds and IMU plausible"}
  PLAUS -->|"NO"| DEG["Set sensor degraded state"]
  PLAUS -->|"YES"| DRV{"Drive demand above zero"}
  DRV -->|"NO"| IDLE["Slip targets zero"]
  DRV -->|"YES"| SLIP{"Driven wheel slip above target"}
  SLIP -->|"NO"| CLEAR["Clear slip intervention"]
  SLIP -->|"YES"| EST["Estimate excess torque and residual slip"]
  EST --> OUT["Publish slip and excess torque to TRQ and BRD"]
  DEG --> SAFE["Publish degraded state to DIA"]
  CLEAR --> SAFE
  OUT --> SAFE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_1..4`, `CH_IMU_Ax`, `CH_PT_TorqueActual` | rad/s, m/s², Nm | Internal VFB / E2E P04/P05 via `DIA` | 5–10 ms *(illustrative)* |
| Out | `CH_TCS_Slip_1..4`, `CH_TCS_SlipTarget`, `CH_TCS_SensorState` | ratio, ratio, bitfield | Internal ASIL-D VFB -> `TRQ` / `BRD` / `DIA` | 10 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Slip` 10 ms *(illustrative)*, WCET 1.0 ms *(illustrative)*; calibration: driven-wheel slip target, wheel acceleration trigger, low-mu launcher map, IMU plausibility bounds; torque-cut and dwell thresholds are *(illustrative)* pending OEM dynamometer calibration.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of window | Exclude wheel, disable TCS, yellow telltale | `C0035`–`C0050`, `0x19` freeze frame |
| Drive-wheel slip misestimate | IMU vs wheel acceleration divergence | Inhibit torque truncation and differential brake | `C0055`, `U0121` *(illustrative)* |
| Powertrain torque status implausible | Torque actual vs demand divergence | Inhibit TCS, release prior torque cut | `U0293`, `0x19` |
