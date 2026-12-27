# SWC-CH-ABS-MOD

**Parent ECU:** `ECU-CH-ABS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

### 6.3 `SWC-CH-ABS-MOD` — ABS Phase Arbitration and Energy Management

**Purpose:** arbitrate driver pressure, VDC stability demands and ABS slip ceilings; select select-low or select-high per coded variant; run repeated build/hold/dump full cycling; supervise pump duty so Annex 6 §5.1 energy consumption and thermal endurance are preserved.

```mermaid
flowchart LR
  PED["PED demand m/s2"] --> ARB["Pressure demand arbiter"]
  SLIP["Wheel slip and mu"] --> ABS["ABS slip controller"]
  VDC["VDC differential pressure"] --> ARB
  ABS --> ARB
  ARB --> SEL{"Coded modulation mode"}
  SEL -->|"Select low"| SLOW["Axle minimum speed sets pressure ceiling"]
  SEL -->|"Select high"| SHIGH["Direct and indirect per wheel control"]
  SLOW --> PHASE["Build hold dump phase allocator"]
  SHIGH --> PHASE
  PHASE --> PUMP["Return pump duty and thermal limit"]
  PHASE --> RAW["Raw valve and pump request"]
  PUMP --> RAW
```

```mermaid
flowchart TD
  EN["2 to 5 ms phase runnable"] --> ARM{"ABS enabled and speed above low speed inhibit"}
  ARM -->|"NO"| BASE["Graduated service pressure only"]
  ARM -->|"YES"| SLIPCHK{"Any wheel slip above ABS ceiling"}
  SLIPCHK -->|"YES"| TREND{"Slip and wheel accel trend"}
  TREND -->|"Rising slip"| DUMP["Outlet open inlet closed DUMP"]
  TREND -->|"Near target"| HOLD["Both valves closed HOLD"]
  TREND -->|"Falling slip"| BUILD["Inlet open outlet closed BUILD"]
  SLIPCHK -->|"NO"| VDCCHK{"VDC pressure demand present"}
  VDCCHK -->|"YES"| DIFF["Differential pressure within ABS ceiling"]
  VDCCHK -->|"NO"| NORM["Normal graduated BUILD"]
  DUMP --> PUMPCHK{"Pump accumulator low"}
  HOLD --> PUMPCHK
  BUILD --> PUMPCHK
  DIFF --> PUMPCHK
  NORM --> PUMPCHK
  PUMPCHK -->|"YES"| PUMPON["Pump on within thermal duty"]
  PUMPCHK -->|"NO"| PUMPOFF["Pump off"]
  PUMPON --> GATE["Request guarded enable from DIA"]
  PUMPOFF --> GATE
  BASE --> GATE
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `CH_ABS_Slip_1..4`, `CH_ABS_RefSpeed`, `CH_ABS_MuEst` | ratio, m/s, ratio | Internal VFB from `SLIP` | 5 ms *(illustrative)* |
| In | `CH_PED_Demand_a/b`, `CH_VDC_PressureCmd`, `CH_ABS_RegenAvailable` | m/s², bar, bool | E2E P05 / P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| Out | `CH_ABS_RawValveReq_1..8`, `CH_ABS_PumpReq` | duty %, bool | Internal VFB -> `DIA` | 2–5 ms *(illustrative)* |
| Out | `CH_ABS_ValveCmd`, `CH_ABS_Active`, `CH_ABS_RegenInhibit` | duty %, bool, bool | E2E P05 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Ctrl` 2–5 ms *(illustrative)*, WCET 1.4 ms *(illustrative)*; calibration: ABS slip ceiling lambda_T, build/dump pressure gradients (bar/ms), select-low/select-high mode, pump thermal derate table above 105 C *(illustrative)*, low-speed inhibit threshold *(illustrative)*. Type-0 6.43 m/s², <= 0.6 s response and epsilon >= 0.75 are sourced acceptance targets.

**Failure modes and DTC / UDS**

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Inlet/outlet valve stuck or current deviation | Current feedback vs commanded duty and pressure sensor | Disable ABS on affected circuit, conventional braking, yellow warning | `C1070`–`C1099` circuit-specific, `0x31` valve self-test |
| Pump motor stall or overcurrent | Current sense and pressure rise | Pump off, restrict repeated cycling, retain base braking | `C1095`, `0x19` freeze frame |
| Energy reserve below Annex 6 §5.1 requirement | Pump duty and accumulator pressure supervision | Limit ABS duty cycle, preserve secondary braking on fifth actuation | `C1095`, `ATP-ABS-005` |
