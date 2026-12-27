# HPC-ADAS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`HPC-ADAS` is the upper ADAS and automated-driving high-performance computer of the four-zone plus three-HPC reference architecture. It consolidates gPTP-aligned perception, multi-sensor fusion, behaviour planning, ADS supervision and constrained vehicle-motion requests across isolated Type-1 hypervisor partitions, overseen by an independent lockstep ASIL-D safety island. Its governing rule is **determinism before consolidation**: `HPC-ADAS` never directly closes a steering, braking or HV contactor loop. Steering torque execution stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, braking on `ECU-CH-BBW`/`ECU-CH-ESC`, and minimal risk manoeuvre (MRM) is carried by `ECU-AD-CTRL`/`ECU-CH-CA` redundant channels over direct safety CAN FD. Hosted canonical vECUs per [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.6 include `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-AD-RC`, `ECU-AD-LID`, `ECU-AD-LKA`, `ECU-AD-ACC`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-NV`, `ECU-AD-SVC`, `ECU-CH-CA` and `ECU-AD-CA`.

Functional and block architecture (SYS.2 / HWE):

```mermaid
flowchart LR
  subgraph SENS["Sensor and zone tier G2 plus G4"]
    ZCU["ZCU-FL FR RL RR rim aggregation"]
    CAM["Front and surround GMSL2 cameras"]
    RAD["Corner and front radar"]
    LID["LiDAR and ultrasonic rim"]
    V2X["ECU-AD-V2X and HD map"]
  end
  subgraph HADA["HPC-ADAS physical package G3 plus G4"]
    HYP["Type-1 hypervisor and FFI partition manager"]
    FUS["DDS perception and fusion AP VM"]
    PLN["Behaviour planning and ADS AP VM"]
    ISL["Independent ASIL-D lockstep safety island"]
    HSM["HSM secure boot and MACsec"]
    CAN["Direct safety CAN FD channel"]
    ETH["10GBASE-T1 and 1000BASE-T1 dual TSN planes"]
  end
  subgraph ACT["Independent G1 and G4 actuator paths"]
    EPS["ECU-CH-EPS on SAFETY-ISLAND"]
    BBW["ECU-CH-BBW and ECU-CH-ESC"]
    CA["ECU-CH-CA and ECU-AD-CTRL MRM"]
    SAFE["ECU-SY-SAFE and EDR"]
  end
  subgraph BACK["Backbone G3"]
    CGW["HPC-CENTRAL and ECU-NW-TSYNC"]
    CKP["HPC-COCKPIT HMI"]
  end
  ZCU --> ETH
  CAM --> ETH
  RAD --> ETH
  LID --> ETH
  V2X --> ETH
  ETH --> HYP
  HYP --> FUS
  HYP --> PLN
  HYP --> ISL
  HSM --> HYP
  ISL --> PLN
  ISL --> CAN
  PLN --> CAN
  CAN --> EPS
  CAN --> BBW
  CAN --> CA
  ISL --> SAFE
  ETH --> CGW
  PLN --> CKP
```

*Diagram basis:* `REQ-HADA-FR-001`, `REQ-HADA-SF-001`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `HPC-ADAS` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.6.

### 1.2 Placement gate decisions G1-G5

| Gate | Criterion | Verdict for `HPC-ADAS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Exclude** direct closed-loop steering/braking actuation; constrained request gateway and safety-island MRM supervision only | Steering torque stays on `ECU-CH-EPS` on `SAFETY-ISLAND`; braking on `ECU-CH-BBW`/`ECU-CH-ESC` |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Exclude** physical rim I/O | Four `ZCU-*` own rim buses and eFuse rails; sensor front-ends remain edge-local |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign | **Place** primary execution here | DDS fusion, behaviour planning, ADS vECUs, OTA partition staging, cross-HPC service broker |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent lockstep ASIL-D safety island, `ECU-AD-CTRL`/`ECU-CH-CA` MRM redundancy and DFA over shared supply/clock/timebase |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified supplier perception or planning stack runs in a dedicated VM behind MACsec/SecOC and safety-island supervision |

Power/thermal and dual-domain time/redundancy topology:

```mermaid
flowchart TD
  LV["PWR-LV-HPC 12 V switched eFuse"] --> PMIC["HPC-ADAS PMIC and isolated safety rail"]
  PMIC --> ISL["Lockstep ASIL-D safety island"]
  PMIC --> SOC1["ADAS SoC 1 ECC DDR and A/B flash"]
  PMIC --> SOC2["ADAS SoC 2 ECC DDR and A/B flash"]
  COOL["Liquid cold plate and ECU-EN-TSUP coolant loop"] --> SOC1
  COOL --> SOC2
  ISL -. thermal derate and reset veto .-> SOC1
  ISL -. thermal derate and reset veto .-> SOC2
  SOC1 --> DOM1["Primary gPTP domain from ECU-NW-TSYNC"]
  SOC2 --> DOM2["Secondary gPTP domain created by HPC-ADAS"]
  DOM1 --> IWF["IWF quality and time-integrity skew check"]
  DOM2 --> IWF
  IWF --> FUS["SWC-HADA-FUSION time-stamped sensor fusion"]
  FUS --> PLN["SWC-HADA-PLN-CTRL constrained requests"]
  ISL --> MRM["SWC-HADA-HYP-ISO independent MRM path"]
  MRM --> CAN["Direct safety CAN FD"]
  PLN --> CAN
  CAN --> EPS["ECU-CH-EPS on SAFETY-ISLAND"]
  CAN --> BBW["ECU-CH-BBW and ECU-CH-ESC"]
  CAN --> CA["ECU-AD-CTRL and ECU-CH-CA"]
```

*Diagram basis:* [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 §9, [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5 dual-domain gPTP and §2.2 hypervisor reality.

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `HPC-ADAS`, upper ADAS compute bay; front-centre bulkhead *(assumption)* | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| SoC class *(illustrative)* | Dual ADAS SoC with independent ASIL-D lockstep safety island, ECC DDR, A/B flash, GMSL2 deserialisers, 1000/10GBASE-T1 PHYs, HSM, direct safety CAN FD and liquid cold plate *(illustrative; catalogue dual ADAS SoC + safety island)* | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR AP R24-11 (PSE51, `ara::com` DDS/SOME/IP binding, `ara::exec`, `ara::sm`, `ara::iam`, `ara::diag`, `ara::ucm`, `ara::vucm`, `ara::phm`), Type-1 hypervisor, AUTOSAR CP safety island, DDS, SOME/IP-SD, IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1DG-2025 TSN, MACsec, SecOC, E2E, UDS ISO 14229-1:2026 | [AUTOSAR AP R24-11 Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| Power envelope | 60-110 W nominal, 160 W peak *(illustrative; matches matrix)*; 12 V `PWR-LV-HPC` feed; 200 W/SoC literature thermal example *(assumption)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3; [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 §6 G12 |
| Quiescent / sleep | < 1.0 W sleep *(illustrative / assumption)* with stay-alive wake | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| Thermal envelope | Liquid cold plate, 105 degC junction limit *(assumption)*; QM shedding above calibrated case temperature *(illustrative)*; coolant priority arbitrated by `ECU-EN-TSUP` | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §9 |
| Memory / CPU budget *(illustrative)* | 32-64 GiB ECC LPDDR5-class DRAM, 256-512 GiB A/B UFS *(illustrative)*; >=25 percent NPU/CPU headroom at worst-case fusion load *(illustrative)* | Allocation assumption; to be measured on selected silicon |

### 1.4 Variant applicability

| Variant | `HPC-ADAS` configuration delta *(assumption)* |
|---|---|
| `VAR-CEV-001` | Full ADS/fusion partition set; dual-domain gPTP hot standby and 2.5/5GBASE-T1 sensor aggregation; 10GBASE-T1 reserved for premium sensor trunk |
| `VAR-PSUV-001` | Dual ADAS SoC active, premium LiDAR and surround-view fusion, full ADS ODD, dual-plane 802.1Qbv/Qci/FRER |
| `VAR-CVAN-001` | Reduced ADS ODD (highway assist / fleet); single primary compute with safety island and reduced LiDAR content; canonical ID unchanged |

---
