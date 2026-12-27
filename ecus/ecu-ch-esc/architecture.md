# ECU-CH-ESC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-esc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-esc.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS driver, SOL/Pump driver, IMU/SAS driver) -> Microcontroller Drivers (ADC, PWM, SPI, CAN FD, GPT). Four ASIL-D SWCs are derived below; the mapping to the D2 ancestor SWCs is explicit in the inventory table.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    WSS["SWC CH ESC WSS wheel speed and slip estimation"]
    MOD["SWC CH ESC MOD ABS TCS ESC pressure modulation"]
    MON["SWC CH ESC MON safety monitor and fallback"]
    DIA["SWC CH ESC DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM calibration and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["WSS pulse and current sense driver"]
    SOL["Solenoid and pump driver with current feedback"]
    IMUD["IMU SPI and SAS CAN driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> WSS
  VFB <--> MOD
  VFB <--> MON
  VFB <--> DIA
  WSS -->|"omega and slip"| MOD
  MOD -->|"raw valve and pump request"| MON
  MON -->|"guarded enable and PWM"| SOL
  WSSD --> WSS
  IMUD --> DIA
  CANFD --> DIA
  DEM <--> MON
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> MON
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ESC-WSS` | Wheel-speed & slip estimation, reference speed, mu and IMU plausibility | `SWC-CH-ESC-YAW` (sensor preprocessing) | ASIL-D | `Task_Est` 5 ms (pulse ISR 1 ms) | 1.2 ms |
| `SWC-CH-ESC-MOD` | ABS/TCS/ESC/HSA pressure modulation, valve phase allocation, torque-limit arbitration | `SWC-CH-ESC-PRES`, `SWC-CH-ESC-STAB` (control law) | ASIL-D | `Task_Ctrl` 2–5 ms | 1.8 ms |
| `SWC-CH-ESC-MON` | Independent safety monitor, dual-inverted enable gate, fallback and warning | `SWC-CH-ESC-STAB` (safety gate) | ASIL-D | `Task_Mon` 5 ms on lockstep monitor core | 0.8 ms |
| `SWC-CH-ESC-DIA` | E2E/SecOC port supervision, UDS/DoIP, Dem events, calibration and signed variant coding | `SWC-CH-ESC-E2E` | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.7 ms |

---
