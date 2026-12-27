# ECU-CH-SBW Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual resolver driver, dual inverter/gate-driver abstraction, dual CAN FD) -> Microcontroller Drivers (ADC, ePWM, SENT, SPI, CAN FD, GPT). Four ASIL-D SWCs are derived below; each maps to `SWE.2`/`SWE.3` and dedicated `ITP`/`UTP` test plans.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    DEM["SWC CH SBW DEM driver demand and feedback pod"]
    CTRL["SWC CH SBW CTRL dual angle and torque loops"]
    MON["SWC CH SBW MON safety monitor and fallback"]
    DIA["SWC CH SBW DIA E2E SecOC UDS and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEMB["Dem and FiM"]
    DCMB["Dcm UDS and DoIP"]
    NVMB["NvM calibration and variant coding"]
    WDGB["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    RESD["Dual resolver and SENT angle driver"]
    INVD["Dual inverter gate driver and current sense"]
    CANFD["Dual CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> DEM
  VFB <--> CTRL
  VFB <--> MON
  VFB <--> DIA
  DEM -->|"Road angle set point and ratio"| CTRL
  CTRL -->|"Raw phase duty A and B"| MON
  MON -->|"Guarded PWM enables A and B"| INVD
  RESD --> DEM
  RESD --> CTRL
  RESD --> MON
  CANFD --> DIA
  DEMB <--> MON
  DEMB <--> DIA
  DCMB <--> DIA
  NVMB <--> DIA
  WDGB --> MON
```

| SWC ID | Role | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|
| `SWC-CH-SBW-DEM` | Dual steering-wheel angle/torque plausibility, variable ratio, force-feedback model and UN R79 effort limiter | ASIL-D | `Task_Demand` 5 ms | 1.0 ms |
| `SWC-CH-SBW-CTRL` | Dual independent road-wheel angle and rack-force control loops, authority arbitration, SOTIF request ramp-out | ASIL-D | `Task_CtrlA` / `Task_CtrlB` 2–5 ms on isolated cores | 1.6 ms per channel |
| `SWC-CH-SBW-MON` | Independent safety monitor, dual-inverted per-channel enable gates, fallback to `ECU-CH-EPS`, warning lamp drive | ASIL-D | `Task_Mon` 5 ms on lockstep monitor path | 0.9 ms |
| `SWC-CH-SBW-DIA` | E2E/SecOC port supervision, UDS `0x27`/`0x29`, Dem/FiM, signed calibration, RXSWIN and variant coding | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.8 ms |

---
