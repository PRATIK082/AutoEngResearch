# ECU-CH-ARS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ars.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ars.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in `ZCU-RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (48 V inverter, roll-rate IMU, actuator angle/current drivers) -> MCAL with MPU and timing protection.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ZCU RR Application Layer"]
    ROLL["SWC CH ARS ROLL roll state estimation"]
    TORQ["SWC CH ARS TORQ envelope clipping torque allocator"]
    ACT["SWC CH ARS ACT 48 V inverter and passive safe gate"]
    DIAG["SWC CH ARS DIAG E2E diagnostics and calibration"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM envelope maps and signed variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    INVD["48 V inverter and current driver"]
    ROLLD["Roll rate IMU and actuator angle driver"]
    CANFD["CAN FD driver"]
  end
  DIAG <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> ROLL
  VFB <--> TORQ
  VFB <--> ACT
  VFB <--> DIAG
  ROLL -->|"roll angle and rate"| TORQ
  DIAG -->|"VDC envelope and heartbeat"| TORQ
  TORQ -->|"raw torque duty"| ACT
  ROLLD --> ROLL
  ROLLD --> ACT
  INVD --> ACT
  CANFD --> DIAG
  DEM <--> ACT
  DEM <--> DIAG
  DCM <--> DIAG
  NVM <--> TORQ
  NVM <--> DIAG
  WDG --> ACT
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ARS-ROLL` | Roll-rate/lateral-accel fusion, body roll angle observer and sensor plausibility | `SWC-CH-ARS-ROLL` | ASIL-B *(illustrative)* | `Task_ArsRoll` 5 ms | 0.6 ms |
| `SWC-CH-ARS-TORQ` | VDC envelope clipping, torque slew limit, split-bar angle allocator and derate | `SWC-CH-ARS-TORQ` | ASIL-B *(illustrative)* | `Task_ArsTorq` 5 ms | 0.9 ms |
| `SWC-CH-ARS-ACT` | 48 V inverter drive, phase current/angle feedback, dual-inverted enable and passive-safe gate | Derived from `SWE-CH-001/003` | ASIL-B *(illustrative)* | `Task_ArsAct` 5 ms on monitor core | 0.8 ms |
| `SWC-CH-ARS-DIAG` | E2E/SecOC, UDS/DoIP, Dem events, signed calibration and variant coding | `SWC-CH-ARS-DIAG` | ASIL-B / SEC *(illustrative)* | `Task_Dia` 10 ms + event UDS | 0.5 ms |

---
