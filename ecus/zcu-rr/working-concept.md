# ZCU-RR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [zcu-rr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`ZCU-RR` is the rear-right corner zonal controller and gateway of the four-zone SDV reference architecture. It terminates the rear-right physical I/O rim (LIN 2.2A / ISO 17987 clusters, regional CAN FD branches and the A2B audio trunk to `ECU-IF-AMP`), supervises the charge-port interface (`ECU-EN-CCM`), 12 V intelligent battery sensor (`ECU-EN-IBS`) and a hardwired dual-channel HVIL interlock gate to `ECU-PT-HV-JB` (R7), distributes `ZONE-RR-LOAD`/`ZONE-RR-PWR` switched 12 V rails, and bridges the rim to the redundant 1000BASE-T1 / TSN backbone. Its governing rule is **determinism before consolidation**: HV contactor closure and steering torque never depend on `ZCU-RR` software; contactors stay on the local `ECU-PT-HV-JB` path and steering on `ECU-CH-EPS` on `SAFETY-ISLAND`. Typical terminations *(illustrative / assumption; variant-dependent)*: `ECU-BD-PTG`, `ECU-BD-DCM-RR`, `ECU-BD-KICK`, `ECU-BD-SCM-R`, `ECU-IF-AMP`, `ECU-EN-CCM`, `ECU-EN-IBS`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-CH-ARS`, `ECU-CH-TPMS`, `ECU-CH-CAMB` and RR wheel speed.

Functional and block architecture (SYS.2 / HWE):

```mermaid
flowchart LR
  subgraph VEH["Vehicle tier DOM and SYS.1"]
    DRV["Driver charge and audio requests"]
    SAF["G1 and G4 local safety paths"]
  end
  subgraph ZRR["ZCU-RR physical package G2 plus G4"]
    APP["Zone application processor"]
    ISL["Independent lockstep safety island"]
    HSM["HSM and secure boot"]
    PWR["Smart power switch array and PMIC"]
    LIN["LIN 2.2A master channels"]
    CAN["Regional CAN FD branches"]
    A2B["A2B audio trunk"]
    HVIL["Hardwired dual-channel HVIL gate"]
    ETH["1000BASE-T1 TSN port A and port B"]
  end
  subgraph RIM["Rear-right rim SYS.2"]
    TG["Power tailgate and kick sensor"]
    DOOR["RR door latch and rear seat"]
    AMP["Premium audio amplifier"]
    CHG["Charge port and 12 V IBS"]
    EXH["SCR and active exhaust"]
    CHAS["ARS TPMS CAMB and RR wheel speed"]
  end
  subgraph BACK["Backbone G3 and local R7"]
    CGW["HPC-CENTRAL and ECU-NW-CGW"]
    HVJB["ECU-PT-HV-JB HV contactors"]
    EPS["ECU-CH-EPS on SAFETY-ISLAND"]
  end
  DRV --> APP
  APP --> LIN
  APP --> CAN
  APP --> A2B
  APP --> ETH
  LIN --> TG
  LIN --> DOOR
  LIN --> EXH
  CAN --> CHG
  CAN --> CHAS
  A2B --> AMP
  PWR --> LIN
  PWR --> CAN
  PWR --> A2B
  ISL --> HVIL
  ISL --> PWR
  ISL --> APP
  HSM --> APP
  HVIL --> HVJB
  ETH --> CGW
  SAF -. supervision only .-> ISL
  EPS -. independent steering loop .-> SAF
```

*Diagram basis:* `REQ-ZRR-FR-001`, `REQ-ZRR-SF-001`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `ZCU-RR` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4.

### 1.2 Placement gate decisions G1-G5

| Gate | Criterion | Verdict for `ZCU-RR` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Keep local edge** for brake/steer/airbag/HV contactor/pyro; `ECU-PT-HV-JB` executes contactor opening locally and `ECU-CH-EPS` stays on `SAFETY-ISLAND` | No closed-loop HV contactor, brake or steering actuation depends solely on `ZCU-RR` Ethernet or LIN rim |
| `G2` | Regional I/O, LIN/CAN FD/A2B rim, high channel count, local power switching | **Primary placement** | `ZCU-RR` is physical host for RR rim I/O, A2B audio trunk and `ZONE-RR-LOAD`/`ZONE-RR-PWR` eFuse groups |
| `G3` | Cross-zone fusion, optimisation, ISO 15118 EVCC/SECC, OTA campaign, PKI/cloud | **Not on `ZCU-RR`** | Delegate to `HPC-CENTRAL`, `HPC-ADAS`, `ECU-NW-CGW`, `ECU-NW-DIAG`, `ECU-EN-ISO15118` |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent lockstep safety island plus hardwired dual-channel HVIL gate (`G2+G4` for `ECU-EN-CCM`) |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified tailgate anti-pinch and audio DSP stacks remain edge-local behind authenticated `ZCU-RR` gateway |

Power/signal path and hardwired HVIL redundancy topology:

```mermaid
flowchart TD
  B12["12 V battery and ECU-EN-EFUSE feed"] --> PMIC["ZCU-RR PMIC and isolated safety rail"]
  PMIC --> ISL["Lockstep safety island and HSM"]
  PMIC --> EF["Consumer eFuse groups ZONE-RR-LOAD and ZONE-RR-PWR"]
  EF --> RIML["RR door tailgate and audio amplifier"]
  EF --> CHG["ECU-EN-CCM and ECU-EN-IBS supply"]
  ISL -. watchdog and safe-state veto .-> EF
  ISL --> HVIL["Hardwired dual-channel HVIL gate"]
  HVIL --> HVJB["ECU-PT-HV-JB local contactor path"]
  CCM["Charge port CP PP lock and temp"] --> CCMW["SWC-ZRR-CCM-HVIL"]
  IBS["ECU-EN-IBS 12 V state"] --> CCMW
  CCMW --> HVIL
  RIML --> RIMIO["SWC-ZRR-RIM-IO"]
  RIMIO --> ZGW["SWC-ZRR-PWR-ZGW"]
  CCMW --> ZGW
  ZGW --> PA["TSN plane A primary gPTP domain"]
  ZGW --> PB["TSN plane B secondary domain"]
  PA --> CGW["HPC-CENTRAL and ECU-NW-CGW"]
  PB --> CGW
```

*Diagram basis:* [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 §4.4 R7, `REQ-ZRR-SF-001`, `REQ-ZRR-PERF-001` and [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5.

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `ZCU-RR`, rear-right quarter; charge-port adjacent bay *(assumption)* | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| SoC class *(illustrative)* | ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, A2B audio bus interface, hardwired dual-channel HVIL gate, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; A2B audio transport; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP | [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| Power envelope | 6-10 W nominal steady state; 16 W peak during eFuse inrush *(illustrative; matches `PWR-ZCU-RR` / `ZONE-RR-LOAD` in matrix)*; 12 V nominal, 6-16 V code a *(illustrative / assumption pending ISO 16750-2)* | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| Quiescent / sleep | < 0.3 W sleep / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking, LIN sleep and A2B power-down | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3; `REQ-ZRR-ENV-002` |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; conduction to rear-right chassis rail *(assumption)*; amplifier and rear comfort derate above calibrated board temperature *(illustrative)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §9 |
| Memory / CPU budget *(illustrative)* | 2-4 MB flash, 512 KB-1 MB RAM, >=30 percent CPU headroom at worst-case rim + A2B + TSN load *(illustrative)* | Allocation assumption; to be measured on selected silicon |

### 1.4 Variant applicability

| Variant | `ZCU-RR` configuration delta *(assumption)* |
|---|---|
| `VAR-CEV-001` | Charge-port `ECU-EN-CCM`, HVIL gate and `ECU-EN-IBS` active; `ECU-PT-SCR`/`ECU-PT-AEX` fuel-related proxies disabled; A2B amplifier reduced |
| `VAR-PSUV-001` | Full premium A2B audio, rear-seat comfort, tailgate, ARS/TPMS/CAMB channels and dual-plane TSN enabled |
| `VAR-CVAN-001` | Reduced audio/comfort LIN clusters, uprated `ZONE-RR-PWR` eFuse channels and 24 V electrical option *(assumption)*; canonical ID unchanged |

---
