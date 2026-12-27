# ZCU-FR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [zcu-fr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`ZCU-FR` is the front-right corner zonal controller and gateway of the four-zone SDV reference architecture. It terminates the right-front physical I/O rim (LIN 2.2A / ISO 17987 clusters and regional CAN FD branches), supervises `ZONE-FR-LOAD` and `ZONE-FR-PWR` switched 12 V rails for the right headlamp, FR door/passenger-seat modules, steering-column switches and heat-pump/coolant actuators, pre-aggregates the FR corner radar and front camera rim, and bridges the regional rim to the redundant 1000BASE-T1 / TSN backbone. Its governing rule is **determinism before consolidation**: it never closes an ASIL-D steering torque loop. Steering actuation is owned by `ECU-CH-EPS` on `SAFETY-ISLAND`; `ZCU-FR` provides switch/sensor acquisition, authenticated gateway supervision and thermal-power arbitration only. Typical terminations *(illustrative / assumption; variant-dependent)*: `ECU-BD-HLD-R`, `ECU-BD-DCM-FR`, `ECU-BD-SCM-P`, `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-AD-FR` FR corner radar, `ECU-AD-CAM-F` front camera rim, steering-column switches and `ECU-BD-MIRROR` right-side mirror.

Functional and block architecture (SYS.2 / HWE):

```mermaid
flowchart LR
  subgraph VEH["Vehicle tier DOM and SYS.1"]
    DRV["Driver and HPC requests"]
    SAF["G1 and G4 local safety paths"]
  end
  subgraph ZFR["ZCU-FR physical package G2 plus G4"]
    APP["Zone application processor"]
    ISL["Independent lockstep safety island"]
    HSM["HSM and secure boot"]
    PWR["Smart power switch array and PMIC"]
    LIN["LIN 2.2A master channels"]
    CAN["Regional CAN FD branches"]
    ETH["1000BASE-T1 TSN port A and port B"]
    PSI["PSI5 steering-column sensor front end"]
  end
  subgraph RIM["Front-right rim SYS.2"]
    LAMP["Right adaptive matrix headlamp"]
    DOOR["FR door latch mirror and passenger seat"]
    SWC["Steering-column switches"]
    HP["Heat pump and coolant pump"]
    RAD["FR corner radar and front camera rim"]
  end
  subgraph BACK["Backbone G3"]
    CGW["HPC-CENTRAL and ECU-NW-CGW"]
    HPC["HPC-ADAS fusion"]
    EPS["ECU-CH-EPS on SAFETY-ISLAND"]
  end
  DRV --> APP
  APP --> LIN
  APP --> CAN
  APP --> ETH
  APP --> PWR
  LIN --> LAMP
  LIN --> DOOR
  LIN --> SWC
  LIN --> HP
  CAN --> RAD
  PSI --> ISL
  SWC -. switch status only .-> EPS
  ISL --> PWR
  ISL --> APP
  HSM --> APP
  ETH --> CGW
  ETH --> HPC
  SAF -. supervision only .-> ISL
```

*Diagram basis:* `REQ-ZFR-FR-001`, `REQ-ZFR-SF-001`, `REQ-ZFR-SF-002`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `ZCU-FR` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.2.

### 1.2 Placement gate decisions G1-G5

| Gate | Criterion | Verdict for `ZCU-FR` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Keep local edge** for steering `ECU-CH-EPS` on `SAFETY-ISLAND`, brake/HV/airbag/pyro; `ZCU-FR` supplies supervision and authenticated gateway only | No closed-loop steering torque or braking actuation depends solely on `ZCU-FR` Ethernet or LIN rim |
| `G2` | Regional I/O, LIN/CAN FD rim, high channel count, local power switching incl. heat pump | **Primary placement** | `ZCU-FR` is physical host for FR rim I/O, `ZONE-FR-LOAD`/`ZONE-FR-PWR` eFuse channels and steering-column switch termination |
| `G3` | Cross-zone fusion, optimisation, OTA campaign, PKI/cloud | **Not on `ZCU-FR`** | Delegate to `HPC-CENTRAL`, `HPC-ADAS`, `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent lockstep safety island inside `ZCU-FR` supervises zone safe state; `ECU-CH-EPS` keeps independent supply and clock |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified FR radar/camera front-end stacks remain edge-local behind authenticated `ZCU-FR` gateway |

Power/signal path and redundancy topology with explicit steering-island boundary:

```mermaid
flowchart TD
  B12["12 V battery and ECU-EN-EFUSE feed"] --> PMIC["ZCU-FR PMIC and isolated safety rail"]
  PMIC --> ISL["Lockstep safety island and HSM"]
  PMIC --> EF["Consumer eFuse channels ZONE-FR-LOAD and ZONE-FR-PWR"]
  EF --> RIML["Right headlamp and FR door rim"]
  EF --> THERM["Heat pump compressor and coolant pump"]
  ISL -. watchdog and safe-state veto .-> EF
  RIML --> RIMIO["SWC-ZFR-RIM-IO"]
  THERM --> THERMIO["SWC-ZFR-THERM-PWR"]
  RIMIO --> ZGW["SWC-ZFR-ZGW-TSN"]
  THERMIO --> ZGW
  ZGW --> PA["TSN plane A primary gPTP domain"]
  ZGW --> PB["TSN plane B secondary gPTP domain"]
  PA --> CGW["HPC-CENTRAL ECU-NW-CGW"]
  PB --> CGW
  SWITCH["Steering-column switches and PSI5 sensor"] --> ISL
  ISL -. status and plausibility only .-> EPS["ECU-CH-EPS on SAFETY-ISLAND"]
  EPS --> ACT["Independent steering torque actuator loop"]
  ISL --> SAFE["Comfort rail off and safe-default substitution"]
```

*Diagram basis:* [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 §4.2 §9, `REQ-ZFR-SF-001`, `REQ-ZFR-PERF-001` and dual-domain gPTP hot-standby topology in [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5.

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `ZCU-FR`, front-right corner; right A-pillar lower / footwell bay *(assumption)* | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| SoC class *(illustrative)* | ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, PSI5 sensor front-end, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP | [AUTOSAR CP R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| Power envelope | 6-10 W nominal steady state; 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001` and matrix `PWR-ZCU-FR`)*; 12 V nominal, functional range 6-16 V code a *(illustrative / assumption pending ISO 16750-2)* | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| Quiescent / sleep | < 0.3 W sleep / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3; `REQ-ZFR-ENV-002` |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; conduction to front-right chassis rail *(assumption)*; heat-pump and comfort load derate above calibrated board temperature *(illustrative)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §9 |
| Memory / CPU budget *(illustrative)* | 2-4 MB flash, 512 KB-1 MB RAM, >=30 percent CPU headroom at worst-case rim + TSN load *(illustrative)* | Allocation assumption; to be measured on selected silicon |

### 1.4 Variant applicability

| Variant | `ZCU-FR` configuration delta *(assumption)* |
|---|---|
| `VAR-CEV-001` | BEV front-right heat-pump and coolant-pump channels active; `ECU-PT-TC`/`ECU-PT-EGR` powertrain COM proxies disabled; full FR radar/camera rim |
| `VAR-PSUV-001` | Full comfort, adaptive right headlamp and passenger-seat channel set; dual-plane TSN and PSI5 redundant steering-column sensing enabled |
| `VAR-CVAN-001` | Reduced comfort LIN clusters, uprated `ZONE-FR-PWR` eFuse channels and 24 V electrical option *(assumption)*; canonical ID unchanged |

---
