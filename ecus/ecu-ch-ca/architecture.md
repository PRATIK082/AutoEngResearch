# ECU-CH-CA Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

## 5. Software Architecture and SWC Inventory

Mixed AUTOSAR architecture: `ara::com` DDS/SOME/IP planning services on `HPC-ADAS` Adaptive Platform feed an AUTOSAR CP safety evaluator on the physically separated `SAFETY-ISLAND`, which publishes guarded periodic E2E P04 + SecOC CAN FD frames to `ECU-CH-VDC`. Four ASIL-D/SOTIF SWCs derive directly from the D2 ancestor names.

```mermaid
flowchart TD
  subgraph APP["HPC ADAS Adaptive Platform and Safety Island"]
    PRED["SWC CH CA PRED TTC and conflict prediction"]
    MRM["SWC CH CA MRM minimum risk trajectory"]
    REQ["SWC CH CA REQ guarded periodic publication"]
    SOTIF["SWC CH CA SOTIF ODD confidence and trigger monitor"]
  end
  subgraph MID["AP Middleware and CP Safety Stack"]
    ARACOM["ara com DDS SOME/IP gPTP ara iam"]
    MACSEC["MACsec Ethernet safety status"]
    E2E["CP E2E Transformer P04 and SecOC"]
    VFB["CP RTE VFB and runnables"]
  end
  subgraph BSW["Safety Island BSW"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM signed ODD calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["Safety Island MCAL"]
    CANFD["CAN FD driver"]
    HSM["HSM secure boot and key store"]
  end
  PRED <--> ARACOM
  MRM <--> ARACOM
  ARACOM <--> MACSEC
  ARACOM --> SOTIF
  SOTIF --> VFB
  VFB <--> REQ
  REQ <--> E2E
  E2E <--> CANFD
  HSM <--> E2E
  DEM <--> SOTIF
  DCM <--> SOTIF
  NVM <--> SOTIF
  WDG --> REQ
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task / service period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-CA-PRED` | Object-fusion TTC and conflict prediction, bounded deceleration envelope | `SWC-CH-CA-PRED` | ASIL-D / SOTIF *(partition pending DFA `G8`)* | 50 ms AP service | 4.0 ms on AP worker *(illustrative)* |
| `SWC-CH-CA-MRM` | Minimum-risk lateral/longitudinal trajectory and ADS fallback supervision | `SWC-CH-CA-MRM` | ASIL-D / SOTIF | 50 ms AP service | 3.0 ms *(illustrative)* |
| `SWC-CH-CA-SOTIF` | ODD status, perception confidence, triggering-condition detection and cancellation on safety island | `SWC-CH-CA-SOTIF` | ASIL-D / SOTIF | 20–50 ms island task | 1.1 ms |
| `SWC-CH-CA-REQ` | Independent evaluator, dual-inverted request enable, periodic E2E P04 + SecOC publication | `SWC-CH-CA-REQ` | ASIL-D | 10–20 ms island task | 0.9 ms |

---
