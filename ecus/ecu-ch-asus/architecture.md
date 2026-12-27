# ECU-CH-ASUS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-asus.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-asus.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on `ZCU-RL/RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (LIN height sensor driver, valve/compressor driver, rail/thermal driver) -> MCAL. Four SWCs derive from the D2 ancestor list plus a derived `SWC-CH-ASUS-SUPPLY` for the 12 V / 48 V and thermal safety argument (D2 `G13`).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP MPU isolated ASIL B partition illustrative"]
    HEIGHT["SWC CH ASUS HEIGHT corner height and load estimator"]
    VALVE["SWC CH ASUS VALVE levelling and valve allocator"]
    SUPPLY["SWC CH ASUS SUPPLY rail thermal and compressor guard"]
    DIA["SWC CH ASUS DIA safety gate E2E diagnostics coding"]
  end
  subgraph RTE["RTE and VFB"]
    E2E["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed height calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    LIND["LIN height sensor driver"]
    VALVED["Valve block and compressor driver with current sense"]
    SUPD["12 V and 48 V rail and temperature ADC"]
    CANFD["CAN FD driver"]
  end
  HEIGHT <--> VFB
  VALVE <--> VFB
  SUPPLY <--> VFB
  DIA <--> VFB
  VFB <--> E2E
  E2E <--> SECOC
  HEIGHT -->|"height error and load"| VALVE
  VALVE -->|"raw valve and compressor request"| DIA
  SUPPLY -->|"rail and thermal status"| DIA
  LIND --> HEIGHT
  SUPD --> SUPPLY
  CANFD <--> SECOC
  DIA -->|"guarded PWM and enable"| VALVED
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> DIA
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-ASUS-HEIGHT` | Corner height plausibility, load estimate, VDC envelope height bounds | `SWC-CH-ASUS-HEIGHT` | ASIL-B *(illustrative)* | `Task_Height` 50 ms (LIN poll 20 ms) | 0.9 ms |
| `SWC-CH-ASUS-VALVE` | Levelling demand, valve phase allocation and compressor request | `SWC-CH-ASUS-VALVE` | ASIL-B *(illustrative)* | `Task_Valve` 50 ms | 1.1 ms |
| `SWC-CH-ASUS-SUPPLY` | 12 V / 48 V rail supervision, compressor thermal derate and eFuse fault detection | Derived from D2 `G13` | ASIL-B *(illustrative)* | `Task_Supply` 50 ms | 0.5 ms |
| `SWC-CH-ASUS-DIA` | Independent safety gate with dual-inverted enable, E2E/SecOC, UDS/DoIP, Dem and signed variants | `SWC-CH-ASUS-DIA` | ASIL-B / SEC | `Task_Mon` 50 ms + event UDS | 0.7 ms |

---
