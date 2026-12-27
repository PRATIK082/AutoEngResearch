# ECU-CH-HSA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture inside the merged ESC/EBCM host: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (IMU/WSS/pressure/solenoid drivers) -> MCAL. Four ASIL-D SWCs derived from the D2 ancestors are shown below.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    GRADE["SWC CH HSA GRADE grade and standstill estimator"]
    HOLD["SWC CH HSA HOLD hold state and guarded arbitration"]
    REL["SWC CH HSA REL launch hysteresis and release ramp"]
    DIA["SWC CH HSA DIA E2E diagnostics and calibration"]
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
    PRESSD["Wheel pressure and WSS drivers"]
    SOL["Inlet and outlet solenoid drivers"]
    IMUD["IMU SPI and CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> GRADE
  VFB <--> HOLD
  VFB <--> REL
  VFB <--> DIA
  GRADE -->|"grade and standstill"| HOLD
  REL -->|"launch torque release"| HOLD
  DIA -->|"E2E verdict and drive torque"| GRADE
  DIA -->|"E2E verdict"| HOLD
  HOLD -->|"guarded hold pressure"| SOL
  PRESSD --> GRADE
  PRESSD --> HOLD
  IMUD --> DIA
  DEM <--> HOLD
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> HOLD
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-HSA-GRADE` | Grade, standstill, vehicle-mass proxy and pressure plausibility estimation | `SWC-CH-HSA-GRADE` | ASIL-D | `Task_HsaEst` 10 ms | 0.6 ms |
| `SWC-CH-HSA-HOLD` | Hold eligibility, dual-inverted enable gate, safe-state release and warning | `SWC-CH-HSA-HOLD` | ASIL-D | `Task_HsaMon` 10 ms on monitor core | 0.5 ms |
| `SWC-CH-HSA-REL` | Launch-torque hysteresis, rollback observer and bounded pressure ramp | `SWC-CH-HSA-REL` | ASIL-D | `Task_HsaRel` 10 ms | 0.7 ms |
| `SWC-CH-HSA-DIA` | E2E/SecOC port supervision, UDS/DoIP, Dem events, calibration and signed variant coding | Derived from `SWE-CH-001/002` | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.5 ms |

---
