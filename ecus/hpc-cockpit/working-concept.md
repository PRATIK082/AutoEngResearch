# HPC-COCKPIT Working Concept

> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

## 1. ECU Working Concept, Placement Gates and Platform Envelope

### 1.1 Role and working principle

`HPC-COCKPIT` is the upper cockpit and infotainment high-performance computer of the four-zone plus three-HPC reference architecture. It consolidates digital instrument cluster, HUD, IVI head unit, navigation, audio, voice, gesture, rear-seat entertainment, media flow and driver monitoring vECU partitions on one cockpit-class SoC with hardware virtualisation. Its governing rule is **safety HMI survives QM failure**: ASIL-B tell-tales, warning overlays and cluster safety surfaces run in an independent safety VM with a direct display path and independent supply/clock, so a QM compositor hang, media guest crash or OTA rollback never removes driver-visible safety information. `HPC-COCKPIT` never closes a vehicle actuation loop; steering stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, braking on `ECU-CH-BBW`, and MRM coordination belongs to `HPC-ADAS`/`ECU-SY-SAFE`. Hosted canonical vECUs per [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.7 include `ECU-AD-DMS`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-GEST`, `ECU-IF-VR`, `ECU-IF-RSE`, `ECU-IF-CDC`, `ECU-IF-ANC`, `ECU-IF-DISP` and `ECU-IF-MFM`.

Functional and block architecture (SYS.2 / HWE):

```mermaid
flowchart LR
  subgraph SRC["Vehicle and safety tier G3 plus G4"]
    CGW["HPC-CENTRAL vehicle state"]
    ADA["HPC-ADAS ADS and MRM state"]
    SAF["ECU-SY-SAFE and tell-tale source"]
    ZCU["ZCU-FL FR RL RR"]
  end
  subgraph HCKP["HPC-COCKPIT physical package G3 plus G4"]
    HYP["Type-1 hypervisor and FFI partition manager"]
    SVM["ASIL-B safety VM and safety island"]
    QVM["QM IVI compositor VM"]
    DMS["DMS and cabin vision partition"]
    HSM["HSM secure boot and MACsec"]
    GMSL["GMSL2 display and camera bridges"]
    A2B["A2B audio trunk"]
    ETH["1000 and 10000BASE-T1 TSN planes"]
  end
  subgraph HMI["Cockpit rim SYS.2"]
    CLU["Digital instrument cluster"]
    HUD["Head-up display"]
    IVI["Centre display and rear entertainment"]
    AUD["Audio amplifier and ANC"]
    CAM["Cabin DMS camera"]
  end
  SRC --> ETH
  ETH --> HYP
  HYP --> SVM
  HYP --> QVM
  HYP --> DMS
  HSM --> HYP
  SVM --> GMSL
  QVM --> GMSL
  GMSL --> CLU
  GMSL --> HUD
  GMSL --> IVI
  QVM --> A2B
  A2B --> AUD
  CAM --> GMSL
  GMSL --> DMS
  SVM -. hard-wired direct tell-tale path .-> CLU
```

*Diagram basis:* `REQ-HCKP-FR-001`, `REQ-HCKP-SF-001`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `HPC-COCKPIT` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.7.

### 1.2 Placement gate decisions G1-G5

| Gate | Criterion | Verdict for `HPC-COCKPIT` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Exclude** direct actuation; safety HMI and tell-tale presentation only | Steering stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, braking on `ECU-CH-BBW`; cockpit only informs the driver |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Exclude** regional rim I/O | Four `ZCU-*` own rim buses; cockpit owns GMSL2/A2B cabin multimedia trunks |
| `G3` | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign | **Place** primary execution here | IVI, cluster, HUD, voice, media, DMS and safety HMI partitions |
| `G4` | Safety redundancy or OEM variant portability | **Shared / partitioned** | Independent ASIL-B safety VM and direct cluster tell-tale path with independent supply and clock; DFA required for any decomposition |
| `G5` | Legacy certified black-box algorithm | **Integrate via secured gateway** | Certified voice or media stacks remain isolated QM guests behind `ara::iam` and MACsec |

Power/thermal and safety-HMI redundancy topology:

```mermaid
flowchart TD
  LV["PWR-LV-HPC 12 V switched eFuse"] --> PMIC["HPC-COCKPIT PMIC and isolated safety rail"]
  PMIC --> ISL["ASIL-B safety island and HSM"]
  PMIC --> SOC["Cockpit SoC ECC DDR and A/B flash"]
  COOL["Forced-air or liquid cooling"] --> SOC
  ISL -. reset and thermal veto .-> SOC
  SOC --> DOM1["Primary gPTP domain from ECU-NW-TSYNC"]
  SOC --> DOM2["Secondary gPTP domain"]
  DOM1 --> IWF["IWF quality and skew check"]
  DOM2 --> IWF
  IWF --> SVM["SWC-HCKP-WARN-OVERLAY ASIL-B safety VM"]
  IWF --> DMS["SWC-HCKP-DMS-HMI"]
  IWF --> QVM["SWC-HCKP-COMP-MEDIA QM guest"]
  SVM --> DIRECT["Independent direct cluster and HUD tell-tale path"]
  QVM --> GMSL["GMSL2 and A2B multimedia bridges"]
  GMSL --> DISP["QM displays and audio"]
  ISL --> HYPV["SWC-HCKP-VM-ISO FFI and reset supervisor"]
  HYPV --> QVM
  HYPV --> SVM
```

*Diagram basis:* [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 §4.7, [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2 hypervisor reality and §2.5 dual-domain gPTP.

### 1.3 Host, SoC class, stack and envelope

| Attribute | Allocation | Basis / marking |
|---|---|---|
| Host | `HPC-COCKPIT`, upper cockpit / instrument-panel bulkhead *(assumption)* | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| SoC class *(illustrative)* | Cockpit-class SoC with Type-1 hypervisor, GPU, independent ASIL-B safety island/VM, GMSL2 display/camera bridges, A2B audio bus, 1000/10000BASE-T1 PHYs, HSM and A/B flash; forced-air or liquid cold plate *(illustrative; catalogue cockpit SoC + hypervisor)* | Generic class only; no silicon vendor commitment |
| Software stack | AUTOSAR AP R24-11 (PSE51, `ara::com` SOME/IP, `ara::exec`, `ara::sm`, `ara::iam`, `ara::diag`, `ara::ucm`, `ara::vucm`), Type-1 hypervisor with hardened POSIX QM guest and safety VM *(assumption)*, AUTOSAR CP safety island, GMSL2, A2B, IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1DG-2025 TSN, MACsec, SecOC, E2E, UDS ISO 14229-1:2026 | [AUTOSAR AP R24-11 Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf), [MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| Power envelope | 35-70 W nominal, 95 W peak *(illustrative; matches matrix)*; 12 V `PWR-LV-HPC` feed; cold-crank ride-through per LV 124 *(assumption)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| Quiescent / sleep | < 0.5 W sleep *(illustrative / assumption)* with stay-alive cluster wake | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| Thermal envelope | Forced-air or liquid cooling, 105 degC junction limit *(assumption)*; QM graphics quality shed above calibrated case temperature *(illustrative)* | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §9 |
| Memory / CPU budget *(illustrative)* | 8-16 GiB ECC LPDDR5-class DRAM, 128-256 GiB A/B UFS *(illustrative)*; >=25 percent GPU headroom at worst-case multi-display load *(illustrative)* | Allocation assumption; to be measured on selected silicon |

### 1.4 Variant applicability

| Variant | `HPC-COCKPIT` configuration delta *(assumption)* |
|---|---|
| `VAR-CEV-001` | Reduced content: cluster plus basic IVI; `ECU-IF-HUD`, `ECU-IF-AMP`, `ECU-IF-RSE`, `ECU-IF-ANC` and `ECU-IF-GEST` omitted; ASIL-B safety VM retained |
| `VAR-PSUV-001` | Full 153-entry cockpit superset including HUD, premium A2B audio, rear-seat entertainment, ANC and gesture control |
| `VAR-CVAN-001` | Basic cluster HMI and fleet telematics, reduced graphics and DMS content; canonical ID unchanged |

---
