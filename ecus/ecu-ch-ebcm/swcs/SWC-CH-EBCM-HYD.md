# SWC-CH-EBCM-HYD

**Parent ECU:** `ECU-CH-EBCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

### 6.3 `SWC-CH-EBCM-HYD` — Hydraulic Allocation, Regen Blend and ETBS Energy Management

**Purpose:** allocate valve/pump phases from ABS/ESC/TCS/HSA requests, blend regen-to-friction deceleration, and run the ETBS Energy Management System with reserve counting and warning-ladder triggers.

```mermaid
flowchart LR
  ABS["ABS ceiling and phases"] --> ARB["Hydraulic authority arbiter"]
  ESC["ESC yaw TCS HSA requests"] --> ARB
  REG["ECU PT VCU regen availability"] --> BLEND["Regen to friction blend"]
  ARB --> BLEND
  BLEND --> PHASE["Valve duty and pump phase table"]
  RES["ETBS reserve state"] --> EMS["EMS 8 plus 1 and warning ladder"]
  EMS --> PHASE
  PHASE --> SAF["SWC CH EBCM SAFETY"]
```

```mermaid
flowchart TD
  START["2 ms hydraulic and 20 ms EMS runnable"] --> ABS{"ABS ceiling active"}
  ABS -->|"YES"| LOCK["Lock wheel slip ceiling first"]
  ABS -->|"NO"| ESC{"ESC yaw request active"}
  ESC -->|"YES"| YAW["Allocate individual wheel differential pressure"]
  ESC -->|"NO"| REG{"Regen available and ABS inactive"}
  REG -->|"YES"| BLEND["Split regen and friction up to 0.2 to 0.3 g"]
  REG -->|"NO"| FRIC["Full friction braking"]
  LOCK --> EMS{"Reserve supports next full application"}
  YAW --> EMS
  BLEND --> EMS
  FRIC --> EMS
  EMS -->|"NO"| WARN["Red warning then acoustic within 60 s then low energy emergency to 20 km/h"]
  EMS -->|"YES"| PUMP["Valve and pump phase request to SAFETY"]
  WARN --> PUMP
```

```mermaid
sequenceDiagram
  autonumber
  participant VCU as ECU PT VCU
  participant HYD as SWC CH EBCM HYD
  participant SAF as SWC CH EBCM SAFETY
  participant EMS as ETBS energy storage
  VCU->>HYD: Regen availability and torque cap E2E P05
  HYD->>HYD: Blend regen plus friction with ABS ceiling
  HYD->>SAF: Valve and pump phase request
  Note over VCU,EMS: Inject 8 full applications then reserve depletion
  EMS-->>HYD: Reserve below secondary braking threshold
  HYD->>SAF: Red warning and acoustic ramp request
  HYD->>SAF: Low energy emergency deceleration target to 20 km/h
  SAF->>SAF: Escalate warning ladder and command emergency ramp
```

| Aspect | Specification |
|---|---|
| Inputs | ABS ceiling/phases, ESC/TCS/HSA requests, regen availability from `ECU-PT-VCU`, ETBS reserve/voltage/temperature, pressure feedback |
| Outputs | Raw valve duty/pump request to `SAFETY`, regen-friction split, `CH_EBCM_ReserveState`, red/acoustic/emergency flags |
| Scheduling | `Task_Hyd` 2 ms, `Task_Ems` 20 ms *(illustrative)*; WCET 1.2 ms *(illustrative)* |
| Calibration | Valve phase timing, pump duty/thermal derate at 105 C *(illustrative)*, regen blend 0.2–0.3 g (sourced production envelope), reserve sizing 8+1 applications (sourced UN R13-H 02), warning/acoustic/emergency timers |
| Failure modes | Integrated modulator pump/valve fault, regen cut-out latency, reserve aging/cold derate, EMS counter drift |
| DTC / UDS | `C1095` pump motor fault, `C1A00` ETBS reserve/EMS fault *(illustrative)*; `0x19`, `0x31` pump prime and reserve health RID |

**Implements:** `SWE1-EBCM-001`, `REQ-EBCM-SAF-004`, `REQ-EBCM-VAR-001`. **Status**: Approved *(pending ETBS reserve rig sign-off)*.
