# ECU-CH-ABS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-abs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-abs.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS pulse/current driver, solenoid/pump driver, pressure ADC) -> Microcontroller Drivers (ADC, PWM, SPI, CAN FD, GPT). Four ASIL-D SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    WSS["SWC CH ABS WSS wheel speed acquisition and plausibility"]
    SLIP["SWC CH ABS SLIP slip reference and mu estimation"]
    MOD["SWC CH ABS MOD phase arbitration and guarded drive"]
    DIA["SWC CH ABS DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2E["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed calibration and coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    WSSD["Wheel speed current mode driver"]
    SOL["Solenoid and pump driver with current sense"]
    PRSD["Pressure sensor ADC"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2E
  E2E <--> SECOC
  SECOC <--> VFB
  VFB <--> WSS
  VFB <--> SLIP
  VFB <--> MOD
  VFB <--> DIA
  WSS -->|"omega and sensor state"| SLIP
  SLIP -->|"slip lambda and v ref"| MOD
  MOD -->|"raw valve and pump request"| DIA
  DIA -->|"guarded enable and PWM"| SOL
  WSSD --> WSS
  PRSD --> SLIP
  CANFD --> DIA
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ABS-WSS` | Four wheel-speed pulse integration, open/short detection, tooth debounce and anomaly timing | `SWC-CH-ABS-WSS` | ASIL-D | `Task_WSS` 5 ms + pulse ISR 1 ms | 0.9 ms |
| `SWC-CH-ABS-SLIP` | Reference-speed selection, wheel acceleration, slip ratio and adhesion estimate | `SWC-CH-ABS-SLIP` | ASIL-D | `Task_Slip` 5 ms | 1.1 ms |
| `SWC-CH-ABS-MOD` | Build/hold/dump phase arbitration, select-low/select-high allocation, energy management | `SWC-CH-ABS-MOD` | ASIL-D | `Task_Ctrl` 2–5 ms | 1.4 ms |
| `SWC-CH-ABS-DIA` | Independent safety monitor with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem, calibration and coded variants | `SWC-CH-ABS-DIA` | ASIL-D / SEC | `Task_Mon` 5 ms on monitor core + event UDS | 0.9 ms |

---
