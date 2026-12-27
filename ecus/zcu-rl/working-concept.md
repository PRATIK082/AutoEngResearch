# ZCU-RL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`ZCU-RL` is the rear-left corner zonal controller and gateway of the four-zone SDV reference architecture. It terminates the rear-left physical I/O rim (LIN 2.2A / ISO 17987 clusters and regional CAN FD branches), serves as the authenticated safety gateway for the electronic parking brake (`ECU-CH-EPB`, `G2+G4`) and rear suspension actuators (`ECU-CH-ASUS`, `ECU-CH-CDC`, `ECU-CH-SCM`), distributes switched 12 V power to rear-left loads through `ZONE-RL-LOAD` eFuse groups, and bridges the rim to the redundant 1000BASE-T1 / TSN backbone. Its governing rule is **determinism before consolidation**: `ZCU-RL` authenticates and supervises EPB requests, but clamp force and safe release remain local to `ECU-CH-EPB` with independent supply and clock; steering torque remains on `ECU-CH-EPS` on `SAFETY-ISLAND`. Typical terminations *(illustrative / assumption; variant-dependent)*: `ECU-BD-DCM-RL`, `ECU-BD-SCM-R`, `ECU-PT-FUEL`, `ECU-AD-CAM-R`, `ECU-CH-EPB` gateway, rear-left lighting and RL wheel speed.

Functional and block architecture (SYS.2 / HWE):

```mermaid
flowchart LR
  subgraph VEH["Vehicle tier DOM and SYS.1"]
    DRV["Driver and ESC requests"]
    SAF["G1 and G4 local safety paths"]
  end
  subgraph ZRL["ZCU-RL physical package G2 plus G4"]
    APP["Zone application processor"]
    ISL["Independent lockstep safety island"]
    EPB["ECU-CH-EPB ASIL-D partition"]
    HSM["HSM and secure boot"]
    PWR["Smart power switch array and PMIC"]
    LIN["LIN 2.2A master channels"]
    CAN["Regional CAN FD branches"]
    ETH["1000BASE-T1 TSN port A and port B"]
  end
  subgraph RIM["Rear-left rim SYS.2"]
    DOOR["RL door latch window and rear seat"]
    FUEL["Fuel pump and supply module"]
    LAMP["Rear-left lighting"]
    SUSP["Suspension damping and ride height"]
    CAM["Rear and side camera rim"]
    WSS["RL wheel speed sensor"]
  end
  subgraph BACK["Backbone G3"]
    CGW["HPC-CENTRAL and ECU-NW-CGW"]
    ESC["ECU-CH-ESC and ECU-SY-SAFE"]
  end
  DRV --> APP
  APP --> LIN
  APP --> CAN
  APP --> ETH
  APP --> EPB
  LIN --> DOOR
  LIN --> FUEL
  LIN --> LAMP
  LIN --> SUSP
  CAN --> CAM
  CAN --> WSS
  PWR --> LIN
  PWR --> CAN
  ISL --> EPB
  ISL --> PWR
  ISL --> APP
  HSM --> APP
  ETH --> CGW
  EPB -. clamp hold or safe release .-> ESC
  SAF -. supervision only .-> ISL
```

*Diagram basis:* `REQ-ZRL-FR-001`, `REQ-ZRL-SF-001`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `ZCU-RL` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.3.

### 1.2 Placement gate decisions G1-G5

| Gate | Criterion | Verdict for `ZCU-RL` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Keep local edge** for brake/steer/airbag/HV/pyro; `ECU-CH-EPB` holds clamp on its local ASIL-D partition and `ECU-CH-EPS` stays on `SAFETY-ISLAND` | No closed-loop clamp, brake or steering actuation depends solely on `ZCU-RL` Ethernet or LIN rim |
| `G2` | Regional I/O, LIN/CAN FD rim, high channel count, local power switching | **Primary placement** | `ZCU-RL` is physical host for RL rim I/O, `ZONE-RL-LOAD` eFuse groups and EPB/suspension gateways |
| `G3` | Cross-zone fusion, optimisation, OTA campaign, PKI/cloud | **Not on `ZCU-RL`** | Delegate to `HPC-CENTRAL`, `HPC-ADAS`, `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent lockstep safety island plus hardware-isolated `ECU-CH-EPB` ASIL-D partition with paired-zone state mirror |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified rear camera and EPB clamp algorithms remain edge-local behind authenticated `ZCU-RL` gateway |

Power/signal path and EPB redundancy topology:

```mermaid
flowchart TD
  B12["12 V battery and ECU-EN-EFUSE feed"] --> PMIC["ZCU-RL PMIC and isolated safety rail"]
  PMIC --> ISL["Lockstep safety island and HSM"]
  PMIC --> EPB["ECU-CH-EPB ASIL-D partition"]
  PMIC --> EF["Consumer eFuse groups ZONE-RL-LOAD"]
  EF --> RIML["RL door seat fuel and lighting"]
  EF --> SUSP["Suspension actuators"]
  ISL -. watchdog and safe-state veto .-> EF
  ISL --> EPB
  EPB --> CLAMP["Dual rear caliper hold with self-locking spindle"]
  RIML --> RIMIO["SWC-ZRL-RIM-IO"]
  SUSP --> EPBG["SWC-ZRL-EPB-GW"]
  WSS["RL and RR wheel speed"] --> EPBG
  EPBG --> EPB
  RIMIO --> ZGW["SWC-ZRL-ZGW-TSN"]
  EPBG --> ZGW
  ZGW --> PA["TSN plane A primary gPTP domain"]
  ZGW --> PB["TSN plane B secondary domain"]
  PA --> CGW["HPC-CENTRAL and ECU-NW-CGW"]
  PB --> CGW
  ESC["ECU-CH-ESC and ECU-SY-SAFE"] --> EPBG
```

*Diagram basis:* [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 §4.3, `REQ-ZRL-SF-001`, `REQ-ZRL-PERF-001` and [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5.

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `ZCU-RL`, rear-left quarter; C-pillar lower / wheel-arch-adjacent bay *(assumption)* | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| SoC class *(illustrative)* | ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP | [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| Power envelope | 6-10 W nominal steady state; 16 W peak during eFuse inrush *(illustrative; matches `PWR-ZCU-RL` / `ZONE-RL-LOAD` in matrix)*; 12 V nominal, 6-16 V code a *(illustrative / assumption pending ISO 16750-2)* | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| Quiescent / sleep | < 0.3 W sleep / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3; `REQ-ZRL-ENV-002` |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; conduction to rear-left chassis rail *(assumption)*; rear comfort load derate above calibrated board temperature *(illustrative)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §9 |
| Memory / CPU budget *(illustrative)* | 2-4 MB flash, 512 KB-1 MB RAM, >=30 percent CPU headroom at worst-case rim + TSN load *(illustrative)* | Allocation assumption; to be measured on selected silicon |

### 1.4 Variant applicability

| Variant | `ZCU-RL` configuration delta *(assumption)* |
|---|---|
| `VAR-CEV-001` | `ECU-PT-FUEL` fuel-supply channel disabled; EPB, rear-left door/seat and rear camera rim active |
| `VAR-PSUV-001` | Full rear-seat and rear-left lighting channel set; active suspension damping/ride-height gateway; dual-plane TSN enabled |
| `VAR-CVAN-001` | Reduced comfort LIN clusters, uprated `ZONE-RL-LOAD` eFuse channels and 24 V electrical option *(assumption)*; canonical ID unchanged |

---
