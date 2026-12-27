# ECU-CH-TCS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tcs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tcs.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (WSS driver, CAN FD torque/brake interfaces) -> Microcontroller Drivers (CAN FD, SPI, ADC, GPT). Four ASIL-D SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    SLIP["SWC CH TCS SLIP drive wheel slip estimation"]
    TRQ["SWC CH TCS TRQ bounded torque truncation"]
    BRD["SWC CH TCS BRD residual differential braking"]
    DIA["SWC CH TCS DIA safety gate E2E diagnostics coding"]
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
    CANFD["CAN FD chassis and powertrain driver"]
    IMUD["IMU and steering interface"]
  end
  DIA <--> E2E
  E2E <--> SECOC
  SECOC <--> VFB
  VFB <--> SLIP
  VFB <--> TRQ
  VFB <--> BRD
  VFB <--> DIA
  SLIP -->|"drive slip and wheel accel"| TRQ
  TRQ -->|"residual slip"| BRD
  TRQ -->|"raw torque cut request"| DIA
  BRD -->|"raw differential brake request"| DIA
  WSSD --> SLIP
  IMUD --> DIA
  CANFD <--> DIA
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-TCS-SLIP` | Drive-wheel slip ratio, wheel acceleration, reference speed and adhesion classification | `SWC-CH-TCS-SLIP` | ASIL-D | `Task_Slip` 10 ms (pulse ISR 1 ms) | 1.0 ms |
| `SWC-CH-TCS-TRQ` | Bounded torque truncation, slew limiting and regen-to-friction truncation coordination | `SWC-CH-TCS-TRQ` | ASIL-D | `Task_Trq` 10 ms | 1.2 ms |
| `SWC-CH-TCS-BRD` | Residual differential-brake demand within the ABS ceiling and VDC yaw envelope | `SWC-CH-TCS-BRD` | ASIL-D | `Task_Brd` 5–10 ms | 0.9 ms |
| `SWC-CH-TCS-DIA` | Independent safety gate with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem and signed variants | `SWC-CH-TCS-DIA` | ASIL-D / SEC | `Task_Mon` 10 ms on monitor core + event UDS | 0.8 ms |

---
