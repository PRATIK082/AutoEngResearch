# ZCU-FL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`ZCU-FL` is the front-left corner zonal controller and gateway of the four-zone SDV reference architecture. It terminates the left-front physical I/O rim (LIN 2.2A / ISO 17987 clusters and regional CAN FD branches), distributes and supervises switched 12 V power to left-front loads through smart power switches (eFuse channels), bridges the regional rim to the 1000BASE-T1 / TSN backbone, and hosts the `ECU-ZC-REF` baseline software package as a software baseline rather than a second hardware ECU *(assumption)*.

Its governing rule is **determinism before consolidation**: `ZCU-FL` owns aggregation, translation, power switching and supervision, but is never the sole execution path for a safety-critical actuator loop. Braking, steering, airbag, HV contactor, propulsion inhibition and pyrotechnic pedestrian-protection paths remain on local G1/G4 edge or safety-island paths with independent supply and clock, consistent with `REQ-NW-SF-001` and `DOM-SDV-003`.

Typical left-front terminations *(illustrative / assumption; variant-dependent)*: left adaptive matrix headlamp (`ECU-BD-HLD-L`), FL door control module (`ECU-BD-DCM-FL`), FL seat module (`ECU-BD-SCM-D`), rain/light sensor (`ECU-BD-RLS`), sunroof, wiper, HVAC/climate front zone, steering-column switches, FL wheel speed, FL corner radar (`ECU-AD-FR`), front camera (`ECU-AD-CAM-F`), V2X front radio (`ECU-AD-V2X`), smart-key front antenna (`ECU-BD-PEPS`) and eFuse distribution (`ECU-EN-EFUSE`).

```mermaid
flowchart LR
  subgraph VEH["Vehicle tier DOM and SYS.1"]
    DRV["Driver request and vehicle state"]
    SAF["G1 and G4 local safety paths"]
  end
  subgraph ZFL["ZCU-FL physical package G2 plus G4"]
    APP["Zone application processor"]
    ISL["Independent lockstep safety island"]
    HSM["HSM and secure boot"]
    PWR["Smart power switch array and PMIC"]
    LIN["LIN 2.2A master channels"]
    CAN["Regional CAN FD branches"]
    ETH["1000BASE-T1 TSN port A and port B"]
  end
  subgraph RIM["Left-front rim SYS.2"]
    LAMP["Left headlamp and exterior lighting"]
    DOOR["FL door latch mirror and window"]
    SENS["Rain light and wheel speed"]
    RAD["Front radar camera and V2X"]
  end
  subgraph BACK["Backbone G3"]
    CGW["Central gateway and HPC-CENTRAL"]
    DIAG["DoIP and diagnostics router"]
  end
  DRV --> APP
  APP --> LIN
  APP --> CAN
  APP --> ETH
  LIN --> DOOR
  LIN --> LAMP
  CAN --> SENS
  CAN --> RAD
  ETH --> CGW
  ETH --> DIAG
  PWR --> LIN
  PWR --> CAN
  PWR --> ETH
  ISL --> PWR
  ISL --> APP
  HSM --> APP
  SAF -. supervision only .-> ISL
```

*Diagram basis:* `REQ-NW-FR-001`, `REQ-NW-SF-001`, `REQ-NW-SF-002`, `REQ-NW-ENV-001`, and the `ZCU-FL` row of the [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8.

### 1.2 Placement gate decision G1-G5

| Gate | Criterion | Verdict for `ZCU-FL` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Keep local edge** for brake/steer/airbag/HV/pyro; `ZCU-FL` supplies supervision and authenticated gateway only | No closed-loop safety actuation may depend solely on `ZCU-FL` Ethernet or LIN rim |
| `G2` | Regional I/O, LIN/CAN FD rim, high channel count, local power switching | **Primary placement** | `ZCU-FL` is the physical host for FL rim I/O, eFuse channels and `ECU-ZC-REF` baseline SWCs |
| `G3` | Cross-zone fusion, optimisation, OTA campaign, PKI/cloud | **Not on ZCU-FL** | Delegate to `HPC-CENTRAL`, `HPC-ADAS`, `ECU-NW-CGW`, `ECU-NW-DIAG` |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent lockstep safety island inside `ZCU-FL` supervises zone safe state; G1 loops keep independent supply and clock |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified FL radar/camera/V2X stacks remain edge-local behind authenticated `ZCU-FL` gateway |

```mermaid
flowchart TD
  START["New FL function or SWC"] --> Q1["ASIL-D loop with FTTI below 20 ms"]
  Q1 -->|Yes| G1["G1: keep on local edge ECU or safety island"]
  Q1 -->|No| Q2["Regional I/O LIN CAN FD or switched load"]
  Q2 -->|Yes| G2["G2: allocate to ZCU-FL primary host"]
  Q2 -->|No| Q3["Cross-zone fusion or OTA or PKI"]
  Q3 -->|Yes| G3["G3: allocate to HPC-CENTRAL or HPC-ADAS"]
  Q3 -->|No| Q4["Redundant supervision or variant portability"]
  Q4 -->|Yes| G4["G4: ZCU-FL safety island plus independent supervisor"]
  Q4 -->|No| Q5["Certified legacy black box"]
  Q5 -->|Yes| G5["G5: retain dedicated ECU behind ZCU-FL gateway"]
  Q5 -->|No| G2
  G2 --> REF["Host ECU-ZC-REF baseline SWCs where legacy BCM behaviour applies"]
```

*Diagram basis:* gates G1-G5 in the [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1 and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md).

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `ZCU-FL` (front-left corner; left A-pillar lower / footwell bay *(assumption)*) | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8 |
| SoC class *(illustrative)* | ASIL-D capable multi-core zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + S2S Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; IEEE 802.1AS-2025 gPTP, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1, ISO-TP | [AUTOSAR R24-11 Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26; [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968/) — accessed 2026-12-26 |
| Power envelope | 6-10 W nominal steady state; 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001`)*; 12 V nominal with functional range 6-16 V code a *(illustrative / assumption pending ISO 16750-2 and component qualification)* |[D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.8; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| Quiescent / sleep | <= 5 mA per ZCU and <= 30 mA whole-vehicle target *(illustrative, `NFR-SDV-003` / `REQ-NW-ENV-002`)* via TC10 sleep, CAN FD partial networking, LIN sleep frames | [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| Thermal envelope | Ambient -40 to +85 degC *(assumption)*; conduction-cooled housing to body/chassis rail *(assumption)*; non-safety load derate above calibrated board temperature threshold *(illustrative)* | Component qualification pending; `REQ-NW-ENV-003` |
| Memory / CPU budget *(illustrative)* | 2-4 MB flash, 512 KB-1 MB RAM, >=30 percent CPU headroom at worst-case rim + TSN load *(illustrative)* | Allocation assumption; to be measured on selected silicon |
| Variant applicability | `VAR-CEV-001`: BEV FL loads (V2X, front camera/radar, heat-pump PTC feed, no fuel-related rim); `VAR-PSUV-001`: full comfort/lighting channel set; `VAR-CVAN-001`: reduced comfort LIN clusters, uprated eFuse channels and 24 V electrical option *(assumption)*; canonical ID unchanged | `REQ-NW-CFG-001`, `DOM-SDV-003` |
| Relation to `ECU-ZC-REF` | `ECU-ZC-REF` is a **software baseline package** on `ZCU-FL` carrying legacy BCM I/O adapters, baseline PDU gateway, baseline update and Dem handling *(assumption)*; `ZCU-FL` adds safety island, TSN bridge/FRER, eFuse supervision and signal-to-service translation | [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8 row `ECU-ZC-REF` |

---
