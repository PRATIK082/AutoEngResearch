# ECU-CH-VDC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-vdc.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (IMU/SAS driver, CAN FD/Ethernet drivers) -> MCAL. HPC-ADAS and `ECU-CH-CA` run on AP/SEooC compute and are never in the sub-20 ms VDC closed loop; their requests enter through periodic E2E/SecOC CAN FD frames (D2 G8).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    E2E["SWC CH VDC E2E"]
    FUSE["SWC CH VDC FUSE"]
    COORD["SWC CH VDC COORD"]
    ARB["SWC CH VDC ARB"]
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
    IMUD["IMU SPI and SAS driver"]
    CANFD["CAN FD chassis driver"]
    ETH["100 1000BASE T1 MACsec driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  ETH --> DCM
  IMUD --> VFB
  VFB <--> E2E
  VFB <--> FUSE
  VFB <--> COORD
  VFB <--> ARB
  E2E -->|"validated state"| FUSE
  FUSE -->|"dynamic state"| COORD
  COORD -->|"bounded allocation plan"| ARB
  ARB -->|"authority state"| E2E
  DEM <--> ARB
  DEM <--> E2E
  DCM <--> E2E
  NVM <--> E2E
  WDG --> ARB
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-VDC-E2E` | E2E P04/P05, SecOC, timeout supervision, UDS/Dem gateway, signed variant coding | `SWC-CH-VDC-E2E` | ASIL-D / SEC, CP | `Task_Dia` 10 ms + event UDS | 0.9 ms |
| `SWC-CH-VDC-FUSE` | IMU/steering/wheel/RWS plausibility, reference speed, adhesion and confidence estimate | `SWC-CH-VDC-FUSE` | ASIL-D, CP | `Task_Fuse` 5 ms | 1.1 ms |
| `SWC-CH-VDC-COORD` | Desired yaw, side-slip derivative, stable envelope, brake/steer/drive allocation plan and SOTIF gate | `SWC-CH-VDC-COORD` | ASIL-D, CP | `Task_Coord` 5 ms | 1.4 ms |
| `SWC-CH-VDC-ARB` | Fixed-priority authority arbiter, dual-inverted enable, independent monitor cross-check and fallback | `SWC-CH-VDC-ARB` | ASIL-D, CP, lockstep monitor core | `Task_Arb` 5 ms | 0.8 ms |

---
