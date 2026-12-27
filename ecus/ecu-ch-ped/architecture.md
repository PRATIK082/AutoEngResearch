# ECU-CH-PED Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual pedal sensor driver, force-feedback/isolation driver) -> MCAL. The feel actuator is physically and software-partitioned from the ASIL-D demand path so a motor fault cannot corrupt dual demand.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer"]
    DUAL["SWC CH PED DUAL ASIL D"]
    DEMAND["SWC CH PED DEMAND ASIL D"]
    FEEL["SWC CH PED FEEL QM to ASIL B"]
    SAF["SWC CH PED SAFETY ASIL D"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P05 and P04"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables MPU guarded"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM feel map and variant coding"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    SENSD["Dual diverse pedal sensor AFE driver"]
    ACTD["Force feedback motor and isolation solenoid driver"]
    CANFD["CAN FD chassis driver"]
  end
  SENSD --> VFB
  CANFD --> E2ET --> SECOC --> VFB
  VFB <--> DUAL
  VFB <--> DEMAND
  VFB <--> FEEL
  VFB <--> SAF
  DUAL -->|"travel force raw"| DEMAND
  DUAL -->|"plausibility"| SAF
  DEMAND -->|"raw dual demand"| SAF
  FEEL -->|"motor current limit status"| SAF
  SAF -->|"guarded demand and isolation command"| ACTD
  SAF -->|"guarded dual demand"| E2ET
  DEM <--> SAF
  DCM <--> SAF
  NVM <--> FEEL
  NVM <--> SAF
  WDG --> SAF
```

| SWC ID | Role | D2 ancestor SWC | ASIL / partition | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-PED-DUAL` | Dual diverse sensor acquisition, range/slope/offset check, divergence detection | `SWC-CH-PED-DUAL` | ASIL-D, CP | `Task_Dual` 10 ms (2 ms ADC ISR) | 0.8 ms |
| `SWC-CH-PED-FEEL` | Force-travel feel synthesis, regen-blend adaptation, motor thermal derate | `SWC-CH-PED-FEEL` | QM–ASIL-B *(illustrative)*, MPU-isolated CP | `Task_Feel` 5 ms | 0.9 ms |
| `SWC-CH-PED-DEMAND` | Map dual travel channels to conservative `CH_PED_Demand_a/b` with distinct Data IDs | `SWC-CH-PED-DEMAND` | ASIL-D, CP | `Task_Demand` 10 ms | 0.7 ms |
| `SWC-CH-PED-SAFETY` | Independent monitor, dual-inverted demand enable, isolation switchover, E2E/SecOC/UDS/Dem | `SWC-CH-PED-SAFETY` | ASIL-D / SEC, lockstep monitor core | `Task_Safe` 10 ms + event UDS | 0.8 ms |

---
