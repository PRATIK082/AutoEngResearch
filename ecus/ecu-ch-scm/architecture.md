# ECU-CH-SCM Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-scm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-scm.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture on `ZCU-RL`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (LIN height driver, compressor/valve driver) -> MCAL. ASIL-B QM coexistence inside the ZCU requires MPU/WCET/DMA FFI evidence (D2 G4/G13).

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL B illustrative"]
    DIA["SWC CH SCM DIA"]
    SUP["SWC CH SCM SUPPLY"]
    LVL["SWC CH SCM LEVEL"]
    VLV["SWC CH SCM VALVE"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P05 and P04"]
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
    LIND["LIN 2.2A height sensor driver"]
    VALVED["Valve and compressor driver with current sense"]
    CANFD["CAN FD chassis driver"]
  end
  CANFD --> E2ET --> SECOC --> VFB
  LIND --> VFB
  VFB <--> DIA
  VFB <--> SUP
  VFB <--> LVL
  VFB <--> VLV
  DIA -->|"validated mode and heights"| LVL
  DIA -->|"validated tank command"| SUP
  LVL -->|"height target"| VLV
  SUP -->|"tank pressure available"| VLV
  LIND --> LVL
  VALVED --> SUP
  VALVED --> VLV
  DEM <--> DIA
  DCM <--> DIA
  NVM <--> DIA
  WDG --> VLV
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-SCM-DIA` | E2E/SecOC supervision, UDS/DoIP, Dem events, signed variant coding and calibration | `SWC-CH-SCM-SUPPLY` (diagnostic interface extension) | ASIL-B / SEC, CP | `Task_Dia` 100 ms + event UDS | 0.6 ms |
| `SWC-CH-SCM-SUPPLY` | Compressor/dryer control, tank-pressure hysteresis, current/thermal protection | `SWC-CH-SCM-SUPPLY` | ASIL-B *(illustrative)*, CP | `Task_Supply` 100 ms | 0.9 ms |
| `SWC-CH-SCM-LEVEL` | Four-corner height acquisition, plausibility, load-adaptive target and aero-mode gate | `SWC-CH-SCM-LEVEL` | ASIL-B *(illustrative)*, CP | `Task_Level` 50 ms | 1.0 ms |
| `SWC-CH-SCM-VALVE` | Fill/dump solenoid mutual-exclusion lockout, dual-inverted enable and timed confirmation | `SWC-CH-SCM-VALVE` | ASIL-B *(illustrative)*, CP | `Task_Valve` 50 ms | 0.8 ms |

---
