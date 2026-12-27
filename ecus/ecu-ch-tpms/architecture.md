# ECU-CH-TPMS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-tpms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-tpms.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture in `ZCU-RR`: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (UHF receiver, LF wake, LIN/CAN FD drivers) -> MCAL, with MPU partition for the ASIL-B radius-correction publication path.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP ZCU RR Application Layer"]
    RF["SWC CH TPMS RF frame parsing and counter CRC"]
    PRES["SWC CH TPMS PRES dual market warning windows"]
    BATT["SWC CH TPMS BATT transmitter battery and RF health"]
    REL["SWC CH TPMS RELEARN wheel ID registry and radius factor"]
  end
  subgraph RTE["RTE and VFB with MPU FFI"]
    E2ET["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM wheel ID registry and market coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    UHF["UHF receiver and LF wake driver"]
    CANFD["CAN FD and LIN driver"]
  end
  RF <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> RF
  VFB <--> PRES
  VFB <--> BATT
  VFB <--> REL
  RF -->|"validated pressure temp and ID"| PRES
  RF -->|"frame health"| BATT
  RF -->|"ID and signal strength"| REL
  BATT -->|"malfunction state"| PRES
  REL -->|"radius factor and validity"| E2ET
  UHF --> RF
  CANFD --> E2ET
  DEM <--> PRES
  DEM <--> BATT
  DCM <--> REL
  NVM <--> REL
  WDG --> PRES
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-TPMS-RF` | UHF frame demodulation, transmitter ID, rolling counter/CRC and replay rejection | `SWC-CH-TPMS-RF` | QM / ASIL-B *(illustrative)* | `Task_TpmsRf` event + 100 ms | 0.4 ms |
| `SWC-CH-TPMS-PRES` | Dual-market low-pressure and malfunction warning windows, tell-tale and DTC reporting | `SWC-CH-TPMS-PRES` | QM *(illustrative)* | `Task_TpmsPres` 1 s *(illustrative)* | 0.5 ms |
| `SWC-CH-TPMS-BATT` | Transmitter battery low, RF signal strength and receiver health supervision | `SWC-CH-TPMS-BATT` | QM *(illustrative)* | `Task_TpmsBatt` 10 s *(illustrative)* | 0.2 ms |
| `SWC-CH-TPMS-RELEARN` | Wheel-ID registry, auto-location, authenticated `0x31` relearn and radius-factor publication | `SWC-CH-TPMS-RELEARN` | ASIL-B *(illustrative)* | `Task_TpmsRel` 1 s + event UDS | 0.4 ms |

---
