# ECU-CH-EPB Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-epb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-epb.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in the `ZCU-RL` ASIL-D partition: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (motor H-bridge, current/position, LIN switch drivers) -> MCAL with MPU and timing protection.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ASIL D ZCU RL Partition"]
    CTRL["SWC CH EPB CTRL apply release state and interlocks"]
    CLAMP["SWC CH EPB CLAMP current to clamp model and motor control"]
    SAFETY["SWC CH EPB SAFETY dual inverted gate and partition monitor"]
    DIA["SWC CH EPB DIA E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM clamp map and signed variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    HBD["Dual H bridge current and position drivers"]
    LIND["LIN park switch driver"]
    CANFD["CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> CTRL
  VFB <--> CLAMP
  VFB <--> SAFETY
  VFB <--> DIA
  CTRL -->|"target clamp and mode"| CLAMP
  CLAMP -->|"raw left and right duty"| SAFETY
  SAFETY -->|"guarded motor enable"| HBD
  LIND --> CTRL
  HBD --> CLAMP
  HBD --> SAFETY
  CANFD --> DIA
  DEM <--> SAFETY
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> CLAMP
  NVM <--> DIA
  WDG --> SAFETY
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-EPB-CTRL` | Apply/release state machine, driver/ADS/post-crash interlocks, grade-margin target | `SWC-CH-EPB-CTRL` | ASIL-D | `Task_EpbCtrl` 10 ms | 0.8 ms |
| `SWC-CH-EPB-CLAMP` | Current-to-clamp model, cold/temperature compensation, dual motor PI control | `SWC-CH-EPB-CLAMP` | ASIL-D | `Task_EpbClamp` 10 ms | 1.1 ms |
| `SWC-CH-EPB-SAFETY` | Dual-inverted drive enable, CRIT-2/MPU/FFI monitor, safe state and warning | `SWC-CH-EPB-SAFETY` | ASIL-D | `Task_EpbMon` 10 ms on monitor core | 0.6 ms |
| `SWC-CH-EPB-DIA` | E2E/SecOC, UDS/DoIP, Dem, clamp-map calibration and signed variant coding | Derived from `SWE-CH-001/002` | ASIL-D / SEC | `Task_Dia` 10 ms + event UDS | 0.6 ms |

---
