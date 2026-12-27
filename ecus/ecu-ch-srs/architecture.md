# ECU-CH-SRS Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-srs.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-srs.md).

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture across two physically distinct microcontrollers: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (PSI5 driver, internal accelerometer ADC, squib/capacitor driver) -> MCAL. Four ASIL-D SWCs derive directly from the D2 ancestor names, with `SWC-CH-SRS-SAFING` hosted on the independent safety microcontroller.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    ACC["SWC CH SRS ACC internal and PSI5 acceleration"]
    CRASH["SWC CH SRS CRASH time zero delta V discrimination EDR"]
    SAFING["SWC CH SRS SAFING independent safety MCU AND gate"]
    SQUIB["SWC CH SRS SQUIB squib loop and capacitor supervision"]
  end
  subgraph RTE["RTE and VFB cross MCU guarded channel"]
    E2E["E2E Transformer P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and dual core cross check"]
  end
  subgraph BSW["BSW Services"]
    DEM["Dem and FiM"]
    DCM["Dcm UDS and DoIP"]
    NVM["NvM EDR lock and signed calibration"]
    WDG["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    PSI5D["PSI5 v2.3 transceiver driver"]
    ACCD["Internal accelerometer ADC"]
    SQDRV["Squib driver and safing FET with current sense"]
    CAPD["Capacitor charge and ESR monitor"]
    CANFD["CAN FD driver"]
  end
  ACC <--> VFB
  CRASH <--> VFB
  SAFING <--> VFB
  SQUIB <--> VFB
  ACC -->|"acceleration and time zero"| CRASH
  CRASH -->|"fire decision A"| SAFING
  SAFING -->|"AND gated fire enable"| SQUIB
  SQUIB -->|"loop health"| SAFING
  VFB <--> E2E
  E2E <--> SECOC
  PSI5D --> ACC
  ACCD --> ACC
  SQDRV <--> SQUIB
  CAPD <--> SQUIB
  CANFD <--> SECOC
  DEM <--> CRASH
  DCM <--> CRASH
  NVM <--> CRASH
  WDG --> SAFING
```

| SWC ID | Role | D2 ancestor SWC | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|---|
| `SWC-CH-SRS-ACC` | Internal accelerometer and PSI5 satellite frame acquisition, saturation and timestamping | `SWC-CH-SRS-ACC` | ASIL-D | `Task_Acc` 2 ms (1 µs timestamp) | 0.7 ms |
| `SWC-CH-SRS-CRASH` | 49 CFR 563.5 time zero, delta-V integration, crash discrimination, EDR record and HV-disconnect request | `SWC-CH-SRS-CRASH` | ASIL-D | `Task_Crash` 5 ms + wake-up monitor 10 ms | 1.3 ms |
| `SWC-CH-SRS-SAFING` | Independent safety-microcontroller safing sensor gate, dual-µC AND agreement and dual-inverted fire enable | `SWC-CH-SRS-SAFING` | ASIL-D | `Task_Safing` 2 ms on safety µC | 0.6 ms |
| `SWC-CH-SRS-SQUIB` | Squib resistance supervision, capacitor charge/ESR diagnostics, guarded firing FET drive and pyro lockout | `SWC-CH-SRS-SQUIB` | ASIL-D | `Task_Squib` 5 ms + event firing | 0.8 ms |

---
