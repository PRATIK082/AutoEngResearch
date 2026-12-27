# ECU-CH-EBCM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ebcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ebcm.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (solenoid/pump driver with current sense, WSS driver, IMU/SAS driver) -> MCAL. No Ethernet or ZCU scheduling in the 2–5 ms modulation loop.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    ABS["SWC CH EBCM ABS"]
    ESC["SWC CH EBCM ESC"]
    HYD["SWC CH EBCM HYD"]
    SAF["SWC CH EBCM SAFETY"]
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
    CANFD["CAN FD chassis driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  WSSD --> VFB
  IMUD --> VFB
  VFB <--> ABS
  VFB <--> ESC
  VFB <--> HYD
  VFB <--> SAF
  ABS -->|"slip and ABS ceiling"| HYD
  ESC -->|"yaw TCS HSA ADAS requests"| HYD
  HYD -->|"raw valve pump request and EMS"| SAF
  SAF -->|"guarded enable and PWM"| SOL
  SAF -->|"warning lamp and DTC"| DEM
  DEM <--> SAF
  DCM <--> SAF
  NVM <--> SAF
  WDG --> SAF
```

| SWC ID | Role | Inherited functional IDs | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-EBCM-ABS` | Wheel-speed/slip estimation, reference speed, mu and ABS full-cycling phases | `ECU-CH-ABS` | ASIL-D, CP | `Task_Est` 5 ms, `AbsPhase` 2 ms | 1.3 ms |
| `SWC-CH-EBCM-ESC` | Desired yaw, side-slip derivative, ESC/TCS/HSA interventions, ADAS AEB/MRM gate | `ECU-CH-ESC`, `ECU-CH-TCS`, `ECU-CH-HSA` | ASIL-D, CP | `Task_Ctrl` 2–5 ms | 1.6 ms |
| `SWC-CH-EBCM-HYD` | Valve/pump phase allocation, regen-to-friction blend, ETBS energy management | `ECU-CH-EBCM`, `ECU-CH-ESC` (pressures) | ASIL-D, CP | `Task_Hyd` 2 ms, `Task_Ems` 20 ms | 1.2 ms |
| `SWC-CH-EBCM-SAFETY` | Independent monitor, dual-inverted enable, E2E/SecOC/UDS/Dem gateway, warning ladder | All merged IDs | ASIL-D / SEC, lockstep monitor core | `Task_Safe` 2–5 ms + event UDS | 0.9 ms |

---
