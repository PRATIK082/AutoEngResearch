# SWC-CH-ESC-MOD

**Parent ECU:** `ECU-CH-ESC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

### 6.2 `SWC-CH-ESC-MOD` — ABS / TCS / ESC Pressure Modulation

**Purpose:** arbitrate driver, ABS, TCS, ESC and HSA pressure demands; compute target per-wheel pressure with a select-low/select-high and individual-wheel braking allocator; translate into inlet/outlet solenoid valve duty cycles and pump motor commands; enforce adhesion utilisation epsilon >= 0.75 and full cycling without single-pulse modulation (UN R13-H Annex 6).

```mermaid
flowchart LR
  PED["PED demand m/s2"] --> ARB["Authority arbiter"]
  SLIP["Wheel slip and mu"] --> ABS["ABS slip controller"]
  YAW["Yaw error and side slip"] --> ESC["ESC yaw moment controller"]
  TCS["Drive wheel slip"] --> TCSL["TCS torque and brake controller"]
  HSA["Grade and standstill"] --> HSAH["HSA hold controller"]
  ABS --> ARB
  ESC --> ARB
  TCSL --> ARB
  HSAH --> ARB
  PED --> ARB
  ARB --> PTARGET["Four wheel pressure targets bar"]
  PTARGET --> VALVE["Valve phase and duty allocator"]
  VALVE --> PUMP["Pump and isolation command"]
  PTARGET --> TORQUE["CH_VDC_TorqueLimit Nm"]
  VALVE --> MONOUT["Raw actuation request to MON"]
  PUMP --> MONOUT
```

```mermaid
flowchart TD
  EN["2 to 5 ms modulation runnable"] --> ARM{"ESC enabled speed >= 20 km/h and not reverse"}
  ARM -->|"NO"| BASE["Pass through pedal pressure only"]
  ARM -->|"YES"| ABSCHK{"Any wheel slip above ABS ceiling"}
  ABSCHK -->|"YES"| PHASE{"Slip trend"}
  PHASE -->|"Increasing slip"| DUMP["Outlet open inlet closed DUMP"]
  PHASE -->|"Near target slip"| HOLD["Both valves closed HOLD"]
  PHASE -->|"Decreasing slip"| BUILD["Inlet open outlet closed BUILD"]
  ABSCHK -->|"NO"| YAWCHK{"Yaw error above deadband"}
  YAWCHK -->|"YES"| OVER{"Oversteer or understeer"}
  OVER -->|"Oversteer"| OS["Brake outer front wheel and release inner rear"]
  OVER -->|"Understeer"| US["Brake inner rear wheel and request torque truncation"]
  YAWCHK -->|"NO"| NORM["Graduated service BUILD and pressure hold"]
  DUMP --> PUMPCHK{"Pump pressure below accumulator target"}
  HOLD --> PUMPCHK
  BUILD --> PUMPCHK
  OS --> PUMPCHK
  US --> PUMPCHK
  PUMPCHK -->|"YES"| PUMPON["Run return pump within thermal duty"]
  PUMPCHK -->|"NO"| PUMPOFF["Pump off"]
  PUMPON --> GATE["Request MON guarded enable"]
  PUMPOFF --> GATE
  NORM --> GATE
  BASE --> GATE
```

```mermaid
sequenceDiagram
  autonumber
  participant WSS as SWC CH ESC WSS
  participant MOD as SWC CH ESC MOD
  participant MON as SWC CH ESC MON
  participant HYD as Hydraulic modulator valves
  participant VCU as ECU PT VCU
  WSS->>MOD: Wheel slip FL high and yaw error within deadband
  MOD->>MOD: Select ABS phase DUMP for FL
  MOD->>MON: Request outlet FL open and inlet FL closed
  MON->>MON: Check dual inverted enable and pedal plausibility
  MON->>HYD: Guarded PWM outlet FL and inlet FL hold
  HYD-->>WSS: Wheel acceleration recovers via pressure feedback
  WSS->>MOD: Slip falling below target
  MOD->>MON: Request HOLD then BUILD phase
  MON->>HYD: Guarded valve transition with current feedback
  MOD->>VCU: CH_VDC_TorqueLimit when ESC understeer active
  VCU-->>MOD: Truncated drive torque acknowledged
  MON-->>MOD: Valve current deviation fault if feedback mismatch
```

```mermaid
stateDiagram-v2
  [*] --> PASSIVE
  PASSIVE --> BUILD: Pedal demand above zero
  BUILD --> HOLD: Target pressure reached
  HOLD --> DUMP: Wheel slip above ABS ceiling
  DUMP --> HOLD: Slip falling toward target
  HOLD --> BUILD: Slip below target
  BUILD --> ESC_DIFF: Yaw error above ESC deadband
  ESC_DIFF --> BUILD: Yaw converged
  DUMP --> PUMP_RUN: Accumulator low
  PUMP_RUN --> HOLD: Accumulator charged or thermal derate
  BUILD --> HSA_HOLD: Grade standstill and launch release pending
  HSA_HOLD --> BUILD: Launch torque hysteresis met
  PASSIVE --> SAFE_PASSIVE: MON gate denied
  BUILD --> SAFE_PASSIVE: MON gate denied
  DUMP --> SAFE_PASSIVE: MON gate denied
  SAFE_PASSIVE --> PASSIVE: Fault cleared and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ESC_Slip_1..4`, `CH_ESC_YawErr`, `CH_ESC_RefSpeed`, `CH_ESC_MuEst` | ratio, deg/s, m/s | Internal VFB from `WSS` | 5 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CA_AEB_DecelReq` | m/s² | E2E P05 / P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `CH_HSA_GradeEst`, `CH_HSA_ReleaseOk` | %, bool | Internal VFB / `ECU-CH-HSA` | 10 ms *(illustrative)* |
| Out | `CH_ESC_RawValveReq_1..8`, `CH_ESC_PumpReq` | duty %, bool | Internal VFB -> `MON` | 2–5 ms *(illustrative)* |
| Out | `CH_ESC_PressureCmd`, `CH_VDC_TorqueLimit`, `CH_ESC_ActiveFlags` | bar, Nm, bitfield | E2E P05/P04 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Ctrl` 2–5 ms *(illustrative)*, WCET 1.8 ms *(illustrative)*; calibration: ABS slip threshold lambda_T *(illustrative)*, pressure build/dump gradients (bar/ms) *(illustrative)*, ESC yaw deadband and yaw-moment gain, understeer/oversteer selection map, select-low/select-high mode per variant, pump duty thermal derate table at 105 C *(illustrative)*, HSA release hysteresis *(illustrative)*. Type-0 6.43 m/s² and <= 0.6 s response are sourced acceptance targets, not calibration constants.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inlet/outlet valve stuck open or closed | Valve current feedback vs commanded duty, pressure sensor deviation | Disable ABS/ESC on affected circuit; retain conventional braking; yellow warning | `C1070`–`C1099` circuit-specific, `0x31` valve self-test |
| Pump motor overcurrent or stall | Current sense and pump speed / pressure rise | Pump off, limit repeated cycling, retain base braking | `C1095`, thermal derate snapshot |
| Pressure sensor implausibility | Dual sensor delta > threshold *(illustrative)* | Fall back to pedal-pressure model, disable ESC torque bias | `C0060`, `C0065` |
| ESC yaw authority conflict with ADAS request | `MON` plausibility rejection | Cancel ADAS request, keep driver braking, report security/safety event | `C1A10` *(illustrative)*, `0x19` |
