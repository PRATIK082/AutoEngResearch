# ECU-CH-RWS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on the rear-axle `EDGE-LOCAL` host: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual angle sensor, inverter, end-stop/current drivers) -> MCAL.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    LIM["SWC CH RWS LIM speed and FTT derived envelope"]
    CTRL["SWC CH RWS CTRL position and current control"]
    PLAUS["SWC CH RWS PLAUS dual angle and yaw monitor"]
    DIA["SWC CH RWS DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM limit curves and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    ANGD["Dual rear angle sensor driver"]
    INVD["PMSM inverter and current driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> LIM
  VFB <--> CTRL
  VFB <--> PLAUS
  VFB <--> DIA
  LIM -->|"clipped angle target"| CTRL
  PLAUS -->|"plausibility verdict"| CTRL
  PLAUS -->|"neutral request"| DIA
  ANGD --> PLAUS
  INVD --> CTRL
  CANFD --> DIA
  DEM <--> PLAUS
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> LIM
  NVM <--> DIA
  WDG --> PLAUS
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-RWS-LIM` | Speed- and FTT-derived rear angle/rate limiter, evasive expansion and decay | `SWC-CH-RWS-LIM` | ASIL-D | `Task_RwsLim` 5 ms | 0.7 ms |
| `SWC-CH-RWS-CTRL` | Rear-rack position PI, current limiting, end-stop protection and neutral return | `SWC-CH-RWS-CTRL` | ASIL-D | `Task_RwsCtrl` 2–5 ms | 1.4 ms |
| `SWC-CH-RWS-PLAUS` | Dual angle sensor plausibility, yaw residual check, dual-inverted inverter enable gate | `SWC-CH-RWS-PLAUS` | ASIL-D | `Task_RwsMon` 5 ms on monitor core | 0.9 ms |
| `SWC-CH-RWS-DIA` | E2E/SecOC, UDS/DoIP, Dem events, signed calibration and variant coding | `SWC-CH-RWS-DIA` | ASIL-D / SEC | `Task_Dia` 10 ms + event UDS | 0.6 ms |

---
