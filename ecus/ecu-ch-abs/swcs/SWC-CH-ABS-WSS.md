# SWC-CH-ABS-WSS

**Parent ECU:** `ECU-CH-ABS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

### 6.1 `SWC-CH-ABS-WSS` — Wheel-Speed Acquisition and Plausibility

**Purpose:** convert four wheel-speed pulse trains into angular velocities, detect open/short/tooth-gap faults within the UN R13-H Annex 6 §4.1.1 detection window (10 km/h, or 15 km/h when non-rotation delays verification), and publish a sensor-state bitfield. *(illustrative)* debounce values require calibration on target sensors.

```mermaid
flowchart LR
  P1["WSS FL pulse train"] --> F1["Period and tooth gap debounce"]
  P2["WSS FR pulse train"] --> F1
  P3["WSS RL pulse train"] --> F1
  P4["WSS RR pulse train"] --> F1
  F1 --> OMEGA["Four wheel omega rad/s"]
  OMEGA --> PLAUS["Wheel plausibility and open short current check"]
  PLAUS --> ACC["Wheel angular acceleration"]
  IMU["IMU longitudinal accel"] --> ACC
  ACC --> OUT1["Port CH_WSS_1..4 and CH_ABS_WheelAccel"]
  PLAUS --> OUT2["Port CH_ABS_SensorState"]
```

```mermaid
flowchart TD
  START["1 ms pulse ISR and 5 ms runnable"] --> GAP{"Tooth period within maximum gap"}
  GAP -->|"NO"| OPEN["Open or short suspect start debounce"]
  OPEN --> DB{"Fault persistent over calibrated debounce"}
  DB -->|"YES"| DTC["Set wheel speed DTC and exclude wheel"]
  DB -->|"NO"| START
  GAP -->|"YES"| OMEGA["Compute omega and wheel accel"]
  OMEGA --> SPD{"Vehicle speed above 10 km/h or 15 km/h delayed"}
  SPD -->|"NO"| START
  SPD -->|"YES"| PLAUS{"Cross wheel and IMU plausibility pass"}
  PLAUS -->|"NO"| DTC
  PLAUS -->|"YES"| PUB["Publish valid wheel set"]
  DTC --> SAFEOUT["Publish degraded sensor state to SLIP and DIA"]
  PUB --> SAFEOUT
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_WSS_Pulse_1..4` | Inductive/Hall pulse period, 1 ms ISR *(illustrative)* | Current-mode open/short detection | 1 ms *(illustrative)* |
| In | `CH_IMU_Ax`, `CH_PED_Demand_a/b` | m/s² | E2E P04 / P05 via `SWC-CH-ABS-DIA` | 5 ms *(illustrative)* |
| Out | `CH_WSS_1..4`, `CH_ABS_WheelAccel_1..4` | rad/s, rad/s² | Internal ASIL-D VFB | 5 ms *(illustrative)* |
| Out | `CH_ABS_SensorState` | 8-bit bitfield | Internal VFB -> `SLIP` / `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_WSS` 5 ms *(illustrative)*, WCET 0.9 ms *(illustrative)*; calibration: pole tooth count, wheel radius `R_w` (m), maximum tooth gap, open-circuit current threshold, sensor-anomaly debounce, 10/15 km/h statutory detection bounds *(sourced)*, tyre-diameter mismatch threshold *(illustrative)*; stored in NvM with signature and variant binding.

**Failure modes and DTC / UDS** *(hex codes illustrative pending OEM DTC matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Wheel-speed sensor open or short | Pulse timeout / current out of window | Exclude wheel, degrade ABS to remaining wheels, yellow warning | `C0035`–`C0050` per corner, `0x19` freeze frame |
| Wheel-speed plausibility / tyre diameter mismatch | Reference speed divergence > 20 % *(illustrative)* for > 100 ms *(illustrative)* | Disable ABS on suspect axle, retain base braking | `C0055`, `U0300` coding mismatch |
| Sensor anomaly not detectable at standstill | Unvalidated channel at 10 km/h (15 km/h delayed) | Latch yellow warning per Annex 6 §4.1.1 | `C0040` / `C0042`, `0x19` |
