# ECU-CH-HYDF Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

## 4. SWC Architecture Overview

```mermaid
flowchart TD
  CAN["Independent CAN FD safety bus plus diagnostic link"]
  DIA["SWC-CH-HYDF-DIA E2E P05 P04 SecOC and UDS"]
  RTE["AUTOSAR CP RTE and VFB"]
  MON["SWC-CH-HYDF-MON Reserve and independence supervisor"]
  EMS["SWC-CH-HYDF-EMS ETBS energy management"]
  DEM["SWC-CH-HYDF-DEM Demand and emergency arbiter"]
  HYD["SWC-CH-HYDF-HYD Hydraulic fallback and valve control"]
  BSP["Hardware safety monitor WdgM Dem Dcm NvM"]
  DRV["Dual-inverted valve drivers with fail-open default"]
  RES["Independent reserve and redundant ADC"]
  CAN --> DIA
  DIA --> RTE
  RES --> MON
  MON --> EMS
  MON --> DEM
  RTE --> EMS
  RTE --> DEM
  RTE --> DIA
  EMS -- "EMS class and warning ladder" --> DEM
  DEM -- "Authorised fallback and decel command" --> HYD
  DEM -- "Valve enable inhibit" --> HYD
  HYD --> DRV
  DRV -- "Valve current pressure and pedal feedback" --> HYD
  HYD -- "Achieved deceleration and hydraulic state" --> MON
  MON --> BSP
  EMS --> BSP
  HYD --> BSP
  DIA --> BSP
  BSP --> RTE
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-HYDF-EMS` | ETBS 8+1 actuation counter, reserve estimator, yellow/red/acoustic ladder and low-energy emergency function [R1] | ASIL D | 20 ms | AUTOSAR CP ASIL-D partition; `R_ReserveEst`, `R_ActuationCount`, `R_WarningLadder`, `R_EmergencyFunc` |
| `SWC-CH-HYDF-HYD` | Direct hydraulic fallback valve control, electronic isolation, dual-inverted driver supervision and pressure/thermal derate | ASIL D | 5 ms | AUTOSAR CP ASIL-D partition; `R_ValveRef`, `R_FailOpenDefault`, `R_PressureCtrl`, `R_HydMon` |
| `SWC-CH-HYDF-MON` | Redundant reserve measurement, independence and DFA flags, lockstep/clock/supply verdict, transverse asymmetry check [R2][R6] | ASIL D (switching excluded from decomposition [R6]) | 10 ms | AUTOSAR CP ASIL-D partition; `R_ReserveAdcCompare`, `R_IndepFlags`, `R_AsymCheck`, `R_SupervisorVerdict` |
| `SWC-CH-HYDF-DEM` | Pedal-mirror plausibility, VDC MRM cap `<= 4.0 m/s²` [R12], emergency deceleration arbitration and standstill/roll-away inhibit [R1] | ASIL D | 10 ms | AUTOSAR CP ASIL-D partition; `R_DemandMirror`, `R_EmergencyArb`, `R_MrmCap`, `R_StandstillInhibit` |
| `SWC-CH-HYDF-DIA` | E2E P05/P04 + SecOC protection, timeout verdicts, Dem/Dcm and UDS `0x27`/`0x29` dispatch [R7][R13] | ASIL D / SEC | 5 ms / event | AUTOSAR CP ASIL-D + HSM-backed SecOC; `R_E2ECheck`, `R_SecOCVerdict`, `R_DemReport`, `R_DiagDispatch` |

---
