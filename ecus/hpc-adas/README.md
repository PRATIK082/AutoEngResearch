# HPC-ADAS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [hpc-adas.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-adas.md).

# HPC-ADAS — ADAS / Automated Driving HPC (upper): Per-ECU V-Model Deep Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D7 — Zonal Gateways, Central HPC & Networking · **Date:** 2026-12-26
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, TARA, DFA and bench/HIL sign-off *(assumption)*.
**Canonical ID:** `HPC-ADAS` · **Canonical name:** ADAS / Automated Driving HPC (upper) · **Host:** `HPC-ADAS` (upper ADAS compute bay / front-centre bulkhead *(assumption)*) · **SoC class:** Dual ADAS SoC with independent ASIL-D lockstep safety island, ECC DDR, A/B flash, GMSL2 deserialisers, 1000/10GBASE-T1 PHYs, HSM, direct safety CAN FD and liquid cold plate *(illustrative; catalogue dual ADAS SoC + safety island)* · **Safety:** ASIL-D / SIL-3 *(illustrative / assumption)*; MRM executed via `ECU-AD-CTRL` / `ECU-CH-CA` and independent `ECU-CH-EPS` on `SAFETY-ISLAND` · **Placement gates:** G3 + G4 (safety-island supervisor), G1 direct ASIL-D constrained channel; G5 for certified supplier algorithms
**Stack:** AUTOSAR AP R24-11 (PSE51, `ara::com` DDS/SOME/IP binding, `ara::exec`, `ara::sm`, `ara::iam`, `ara::diag`, `ara::ucm`, `ara::vucm`, `ara::phm`), Type-1 hypervisor, AUTOSAR CP safety island, DDS, SOME/IP-SD, IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1DG-2025 TSN, MACsec, SecOC, E2E, UDS ISO 14229-1:2026
**Input provenance:** `DERIVED` (SDV core), `USER-18`/`USER-40..49`, `WEB-A`/`WEB-B` (hosted ADAS function provenance), `WEB-A01..20`/`WEB-B01..30` catalogue superset · **Local-only toolchain (plain-code references):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

**Parent baselines:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [D7 web-evidence reality cross-check](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md).

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds are engineering allocations, not certified OEM values; every unsourced number is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.

---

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

## 2. Use Cases (`UC-HADA-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-HADA-001` | Deterministic boot, attributed wake and partition startup | Wake source, `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE` | Authenticated wake or scheduled timer *(assumption)* | HSM verified boot; safety island first, then AP/QM VMs; dual-domain gPTP quality check; heartbeat armed |
| `UC-HADA-002` | Time-aligned perception and multi-sensor fusion | GMSL2 cameras, radar, LiDAR, `SWC-HADA-FUSION` | 20-100 ms fusion frame cycle *(illustrative)* | Only time-integrity-verified frames fused; high-skew updates rejected and reported |
| `UC-HADA-003` | Behaviour planning and constrained actuator request | `SWC-HADA-PLN-CTRL`, `ECU-CH-EPS`, `ECU-CH-BBW` | ODD-active driving or ADS request | Constrained `TorqueRequestArb`/`BrakeDecelReq` E2E/SecOC protected; chassis ECUs retain final authority |
| `UC-HADA-004` | Sensor disagreement or compute failure MRM | Safety island, `ECU-AD-CTRL`, `ECU-CH-CA`, `ECU-SY-SAFE` | Fusion deadline miss, gPTP invalidity or DDS liveness loss | MRM to `ECU-CH-BBW`/`ECU-CH-EPS` on `SAFETY-ISLAND`, safe stop, EDR latch |
| `UC-HADA-005` | Hypervisor FFI enforcement under QM guest fault | `SWC-HADA-HYP-ISO`, QM guest, safety island | QM CPU/DMA/NPU starvation or runaway guest | Partition budget policing and QM restart; safety island and MRM channel remain bounded |
| `UC-HADA-006` | Dual-domain gPTP hot standby and skew rejection | `ECU-NW-TSYNC` primary GM, HPC secondary domain, IWF | Primary GM loss, GNSS spoof or high time-domain skew | Secondary domain selected; high-skew updates rejected; fusion guarded until quality restored |
| `UC-HADA-007` | Diagnostics, authenticated partition restart and A/B OTA rollback | Tester via `ECU-NW-DIAG`, `ara::vucm`, `ECU-SY-BOOT` | UDS `0x10 0x02`, `0x29` Authentication; signed campaign | A/B partition staging, function-group Verify, confirmation or golden-image rollback; RXSWIN reported |
| `UC-HADA-008` | Thermal derate and sleep-with-stay-alive | `ECU-EN-TSUP`, `SWC-HADA-HYP-ISO`, cold plate | Coolant temperature limit or park sleep timer | QM perception shed before safety island impact; < 1.0 W sleep *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-FR-001` | `HPC-ADAS` shall acquire gPTP-stamped camera, radar, LiDAR and ultrasonic feeds over dual-domain TSN and deliver ODD-bounded perception and time-aligned multi-sensor fusion to ADS/ADAS consumers; frames with untrusted or high-skew timestamps shall be rejected. | Time-stamped sensor replay and skew injection; verify fusion rejection and ODD reporting. | ASIL-D / P1 | `HADA`, `ECU-AD-SF`, `ECU-AD-RC`, `ECU-AD-LID`, `ECU-AD-DC`; `REQ-NW-FR-004`; `REQ-NW-FR-004` | [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) — accessed 2026-12-26 |
| `REQ-HADA-FR-002` | `HPC-ADAS` shall host behaviour planning, ADS, LKA/ACC/BSM/PA/TSR vECU partitions and issue only constrained `TorqueRequestArb`, `BrakeDecelReq` and MRM requests to independent chassis ECUs over E2E/SecOC-protected channels. | Constrained-request conformance and actuator-authority audit on HIL. | ASIL-D / P1 | `HADA`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-AD-LKA`, `ECU-AD-ACC` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `HPC-ADAS`; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.6 |
| `REQ-HADA-FR-003` | `HPC-ADAS` safety island shall independently cross-check fusion/planning outputs and command a minimal risk manoeuvre (MRM) to `ECU-CH-BBW`/`ECU-CH-EPS` via `ECU-AD-CTRL`/`ECU-CH-CA` redundant channel on sensor disagreement, deadline miss or compute failure, and latch EDR evidence. | Fault injection on compute, DDS liveness and sensor disagreement; verify MRM and EDR latch. | ASIL-D / P1 | `HADA`, `ECU-AD-CTRL`, `ECU-CH-CA`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-SY-EDR`; `REQ-NW-SF-003` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R5 |
| `REQ-HADA-FR-004` | `HADA` hypervisor and service broker shall allocate fixed CPU/memory/IO/DMA budgets, enforce startup ordering, shed non-safety partitions on thermal or resource pressure, and broker allowlisted A/B partition updates and cross-HPC services. | Partition stress test, startup-order trace and OTA campaign check. | ASIL-D(D) supervisor *(illustrative)* / P1 | `HADA`, `HPC-CENTRAL`, `ECU-SY-UCM` | [AUTOSAR AP R24-11 Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-PERF-001` | `HADA` shall consume dual-domain gPTP time (primary GM on `ECU-NW-TSYNC` plus secondary domain created by the upper HPC), apply interworking-function quality and drift-tracking TLV per IEEE 802.1ASdm-2024 / 802.1AS-2025, reject high-skew updates via time-integrity checks and publish trusted/untrusted `StbM` status. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (timebase) / P1 | `HADA`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [2026 production gPTP deployment](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) — accessed 2026-12-26 |
| `REQ-HADA-PERF-002` | Fusion frame deadline 20-100 ms *(illustrative)*; 10GBASE-T1 sensor-aggregation links *(premium/ADS assumption; 1/2.5/5GBASE-T1 volume default)* and <= 50 percent 1000BASE-T1 backbone load; DDS event latency <= 10 ms *(illustrative)*. | Worst-case traffic-matrix load, end-to-end latency and jitter capture on HIL. | ASIL-B(D) / P1 | `HADA`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-HADA-PERF-003` | Deterministic boot shall launch the independent safety island before AP/QM partitions; heartbeat supervision period 20 ms with 3-miss / 60 ms debounce and wake propagation <= 250 ms *(illustrative)*. | Timestamped boot-order, heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `HADA`, `ECU-SY-SAFE`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-HADA-PERF-004` | MRM initiation within FTTI <= 20 ms *(illustrative)* from safety-island fault detection; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDS round-trip test. | ASIL-D / P1 | `HADA`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-SF-001` | Loss of `HPC-ADAS` shall not remove `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-ESC` or `ECU-CH-EPS` on `SAFETY-ISLAND`; those ECUs hold safe state while `ECU-AD-CTRL` / `ECU-CH-CA` executes MRM and safe stop. | FMEA/FTA plus HIL power-cut of `HADA`; verify local paths intact and MRM completed. | ASIL-D / P1 | `HADA`, `ECU-CH-BBW`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-CH-CA`, `ECU-SY-SAFE`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-HADA-SF-002` | `HADA` independent lockstep safety island shall implement program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and assert its defined safe state on detection. | Fault injection on lockstep core, clock, ECC and inverted storage. | ASIL-D / P1 | `HADA`; `REQ-NW-SF-002` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-HADA-SF-003` | Sensor, fusion and constrained actuator channels shall carry E2E CRC/counter/DataID and SecOC MAC; SOTIF ODD, sensor degradation and unknown-unsafe scenarios shall be monitored and reported per ISO 21448:2022. | Corrupted sensor and actuator PDU injection plus SOTIF scenario replay. | ASIL-D / P1 | `HADA`, `ECU-SY-SAFE`; `REQ-NW-IF-001` | [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html), [AUTOSAR E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-HADA-SF-004` | Freedom from interference shall be preserved between QM guests and ASIL safety partitions by fixed CPU/memory/IO pinning, IOMMU/DMA isolation, GPU/NPU bandwidth budgets and TSN class-A windows; every `ASIL-B(D)` / `ASIL-D(D)` decomposition shall have documented DFA independence evidence per ISO 26262-9:2018 Clause 5 Table 1. | FFI stress, DMA/IOMMU fault injection and DFA audit. | ASIL-B(D) / ASIL-D(D) *(illustrative)* / P1 | `HADA`, `ECU-SY-SAFE`; `REQ-NW-SF-004` | [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html), [AUTOSAR AP Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-SEC-001` | `HADA` shall verify HSM-backed secure boot, signed A/B partition images and monotonic anti-rollback counters before launching any partition; failed verification shall retain last-known-good slot. | Tamper image and rollback counter; verify boot rejection and recovery. | ASIL-B / SEC / P1 | `HADA`, `ECU-SY-HSM`, `ECU-SY-PKI`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) — accessed 2026-12-26 |
| `REQ-HADA-SEC-002` | DDS domain traffic and inter-HPC links shall be protected by MACsec with MKA, `ara::iam` topic authentication and SecOC on legacy CAN FD safety channels; S2S translation shall re-secure payload when byte layout changes (`secureTranslation` true). | MACsec/SecOC/TLS negative test and replay injection. | ASIL-B(D) / SEC / P1 | `HADA`, `ECU-NW-FW`; `REQ-NW-FR-002` | [AUTOSAR AP MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| `REQ-HADA-SEC-003` | Diagnostic write, actuator, partition-restart and flash services on `HADA` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026) and `ara::iam`, standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34` and `ara::iam` denial. | ASIL-B / SEC / P1 | `HADA`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-HADA-SEC-004` | `HADA` shall enforce deny-by-default service and topic allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised offers, DDS participants or diagnostic activation floods. | Inject unlisted service offer and spoofed frame; verify drop and event log. | SEC / P2 | `HADA`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [ITU-T X.1381](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-DIAG-001` | `HADA` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over routed DoIP/UDSonIP via `ECU-NW-DIAG` and AP `ara::diag`, distinguishing `0x27` from `0x29`. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `HADA`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [ISO 13400-2:2025 DoIP](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-HADA-DIAG-002` | `HADA` shall own its own Dem/EDR events (fusion deadline miss, sensor disagreement, invalid dual-domain timebase, MACsec/SecOC failure, safety-island lockstep error, thermal derate, partition crash, A/B slot failure) and shall not generate target-ECU DTCs on proxy paths. | Disconnect peer link; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `HADA`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-HADA-DIAG-003` | During `ara::vucm`/`ara::ucm` OTA campaigns, `HADA` shall honour `0x10 0x02`, `0x28`, `0x85 02` DTC suspension, verify function groups in State Management `Verify` mode and restore `0x85 01`/`0x28 01` on timeout or rollback per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify DTC restore, rollback and RXSWIN. | ASIL-B / P1 | `HADA`, `HPC-CENTRAL`, `ECU-SY-BOOT`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-HADA-DIAG-004` | DIDs and Routines shall expose fusion and planning health, dual-domain timebase status, EDR snapshot pointer and partition state, partition health, dual-domain sync status and variant manifest, with DFC/EDR snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `HADA`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-CFG-001` | Partition CPU/memory/DMA/GPU budgets, TSN Qbv/Qci schedules, FRER stream IDs and feature enablement shall be generated from the signed variant manifest for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `HADA`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-HADA-CFG-002` | `HADA` shall load a CRC-protected static partition resource and route table with signed update and last-known-good fallback; CRC mismatch shall block activation and inhibit forwarding. | Corrupt resource or route table on bench; verify fail-safe and Dem event. | ASIL-D / P1 | `HADA`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-HADA-CFG-003` | SEooC safety elements (DDS fusion, planning and ADS partition software) shall carry explicit safety assumptions and FFI constraints, integrated only with documented HARA/DFA evidence and independent safety-island supervision *(assumption pending OEM sign-off)*. | SEooC assumption review, partition integration audit and DFA sign-off. | ASIL-D(D) *(illustrative)* / P1 | `HADA`, `ECU-SY-SAFE` | [ISO 26262-10:2018 SEooC](https://www.iso.org/standard/68392.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-HADA-CFG-004` | Diagnostic logical-address map, `ara::iam` roles, security-level assignment and optional DoIP TLS on port 3496 shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `HADA`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-IF-001` | `BrakeDecelReq`, `TorqueRequestArb`, `MrmRequest`, `VehicleSpeed` and gPTP-stamped sensor frames shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes; 100/1000/2.5/5/10GBASE-T1 per IEEE 802.3cg/bp/ch *(exact rate per variant)*. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `HADA`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-HADA-IF-002` | ADS internal fusion and planning shall use DDS with QoS-aligned transport and DDS Service Discovery; vehicle and chassis gateway services shall use SOME/IP and SOME/IP-SD, bridged only by allowlisted `ECU-NW-BGW` integration *(assumption)*. | Middleware conformance capture and service-allowlist audit. | ASIL-B / P1 | `HADA`, `ECU-NW-BGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [DDS Service Discovery](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-HADA-IF-003` | `HADA` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce with drift TLV and IWF quality indications and expose synchronised timestamps plus a trusted/untrusted sync-status flag to sensor fusion or HMI diagnostics. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `HADA`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-HADA-IF-004` | GMSL2 camera deserialisers and 1000/10GBASE-T1 radar/LiDAR links shall be timestamped on ingress with dual-domain gPTP and checked for line quality and time integrity; `ECU-AD-CAM-F`, `ECU-AD-FR` and `ECU-AD-LID` front-ends remain edge-local behind the authenticated `HPC-ADAS` gateway. | GMSL2 link loss, sensor timestamp skew and LiDAR packet corruption injection. | ASIL-D / P1 | `HADA`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-RC` | [2026 production gPTP deployment](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf), [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2 — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HADA-ENV-001` | `HPC-ADAS` power envelope shall be 60-110 W nominal with 160 W peak *(illustrative; matches matrix `PWR-LV-HPC / HPC-ADAS`)*; 12 V supply with cold-crank ride-through per LV 124 *(assumption)*. | Bench power measurement and electrical-load qualification. | QM / P2 | `HADA`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| `REQ-HADA-ENV-002` | Sleep-with-stay-alive < 1.0 W *(illustrative / assumption)* via TC10 and partitioned power gating. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `HADA`; `REQ-NW-ENV-002` | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| `REQ-HADA-ENV-003` | `HPC-ADAS` hardware shall meet UN R10 EMC, ISO 16750 / LV 124 and liquid cold-plate cooling with 105 degC junction limit *(assumption)*; safety-island supply and clock shall be independent of QM SoC domains. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `HADA`; `REQ-NW-ENV-003` | [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583), [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) — accessed 2026-12-26 |
| `REQ-HADA-ENV-004` | Above calibrated case or coolant temperature *(illustrative)*, non-safety perception/visualisation loads shall be shed before any degradation of the ASIL-D safety island or MRM channel; 200 W/SoC literature thermal examples remain *(assumption)* pending measured BOM. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `HADA`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8; [web-evidence gap G12](../web-evidence/07-zonal-gateways-and-hpc.md) |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HADA-001` — Three-HPC plus four-zone placement policy, CSMS/SUMS scope and variant applicability | `ATP-HADA-001` — placement, regulatory and OTA acceptance review | **Implements**: `REQ-HADA-CFG-001` | `DOM-SDV-001`, `DOM-SDV-003` | Review with OEM system engineering and safety assessor | **Status**: Approved |
| `SYS.1` | `SYS1-HADA-001` — Customer-visible perception, fusion, planning, ADS supervision and MRM functions, safety goals and FTTI for sensor disagreement, invalid dual-domain timebase or compute failure; ASIL D *(illustrative)* | `ATP-HADA-002` — vehicle HIL acceptance of safe state, warnings and OTA | **Implements**: `SF-SDV-001` | `REQ-HADA-SF-001` | Vehicle HIL and fault-injection campaign | **Status**: Approved |
| `HAZ` | `HAZ-HADA-001` — HARA and DFA for sensor disagreement, invalid dual-domain timebase or compute failure, shared GPU/DMA/clock and dual-domain gPTP timebase | `STP-HADA-001` — hazard and dependent-failure fault-injection test | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA/FTA workshop and independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-HADA-001` — TSR and allocation to hypervisor partitions, independent safety island, AP/CP split, TSN plane A/B | `STP-HADA-001` — system FFI, timebase skew and safe-state test | **Implements**: `REQ-HADA-SF-002`, `REQ-HADA-PERF-001` | `REQ-NW-SF-004` | Integration bench with four ZCU simulators | **Status**: Approved |
| `HWE` | `HWE-HADA-001` — Dual compute SoC, lockstep safety island, ECC DDR, HSM, A/B flash, liquid or forced-air cold plate, redundant supplies | `STP-HADA-002` — power-cut, ECC, clock and thermal fault injection | **Implements**: `REQ-HADA-ENV-001`, `REQ-HADA-ENV-003` | `HWE-SDV-003` | HIL electrical, EMC and thermal stress | **Status**: Approved |
| `SWE.1` | `SWE1-HADA-001` — SSR for E2E/SecOC, time-integrity check, SEooC-FFI assumptions and Dem/EDR reporting | `ITP-HADA-001` — software requirements integration test on target | **Implements**: `REQ-HADA-FR-001`, `REQ-HADA-SF-003` | `SWE1-SDV-001` | Automated target-bench tests | **Status**: Approved |
| `SWE.2` | `SWE2-HADA-001` — Partitions, 3 primary SWCs, `ara::com`/DDS/SOME/IP service ports, scheduling and hypervisor budgets | `ITP-HADA-002` — FFI, S2S, UCM and UDS routing integration | **Implements**: `ARCH-HADA-001`, `REQ-HADA-CFG-002` | `ARCH-HPC-001` | FFI stress and protocol conformance | **Status**: Approved |
| `SWE.3` | `SWE3-HADA-001` — Runnables, state machines, dual-inverted safety state, watchdog and safe-state transitions | `UTP-HADA-001` — module unit tests with fault injection and boundary values | **Implements**: `MOD-HADA-001`, `REQ-HADA-DIAG-002` | `MOD-HPC-001` | Unit harness with code coverage | **Status**: Approved |
| `SWE.4` | `SWE4-HADA-001` — PSE51-conformant C/C++ constructs, static allocation in safety partition, MISRA/CERT guards | `UTP-HADA-002` — static analysis, MISRA/CERT compliance, Dem checks | **Implements**: `REQ-HADA-SF-003` | Requirement Decomposition Standard §7 | Static analysis plus unit verification | **Status**: Approved |

**Safety analysis link:** `HAZ-HADA-001` (HARA for loss of `HPC-ADAS` fusion/planning, sensor disagreement, invalid gPTP timebase and unintended constrained actuator request) feeds `SYS1-HADA-001`, `SYS2-HADA-001`, `SWE1-HADA-001` and `HWE-HADA-001`; ASIL decomposition `D(D) + QM(D)` or `B(D) + B(D)` across hypervisor partitions and the independent safety island shall be justified by DFA per [ISO 26262-9:2018 Clause 5.4.9 / Table 1](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; hardware metric targets stay at parent ASIL; steering execution stays on `ECU-CH-EPS` on `SAFETY-ISLAND`)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-HADA-001` / `ATP-HADA-002` | `DOM` / `SYS.1` | G1-G5 placement, dual-domain gPTP time integrity, constrained MRM request path and hypervisor FFI, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-HADA-001` / `STP-HADA-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-HADA-001` / `ITP-HADA-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-HADA-001` / `UTP-HADA-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM HPC-ADAS placement and regulatory intent"]
    SYS1["SYS.1 HPC-ADAS vehicle goals and FTTI"]
    HAZ["HAZ HPC-ADAS HARA and DFA"]
    SYS2["SYS.2 HPC-ADAS TSR allocation and FFI"]
    HWE["HWE HPC-ADAS SoC safety island and PHYs"]
    SWE1["SWE.1 HPC-ADAS SSR and E2E checks"]
    SWE2["SWE.2 HPC-ADAS SWCs partitions and services"]
    SWE3["SWE.3 HPC-ADAS runnables and state machines"]
    SWE4["SWE.4 HPC-ADAS MISRA CERT code guards"]
    ATP["ATP-HADA acceptance verification"]
    STP["STP-HADA system and hardware verification"]
    ITP["ITP-HADA software integration verification"]
    UTP["UTP-HADA module and unit verification"]
    DOM --> SYS1 --> SYS2 --> HWE
    SYS1 --> HAZ --> SYS2
    SYS2 --> SWE1 --> SWE2 --> SWE3 --> SWE4
    DOM -.-> ATP
    SYS1 -.-> ATP
    HAZ -.-> STP
    SYS2 -.-> STP
    HWE -.-> STP
    SWE1 -.-> ITP
    SWE2 -.-> ITP
    SWE3 -.-> UTP
    SWE4 -.-> UTP
    ATP -.-> UTP
    STP -.-> ITP
    ITP -.-> UTP
```

*V-chain basis:* ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4, ISO 26262-9 DFA link and Requirement Decomposition Standard §3.

---

## 5. Operating-Mode State Machine and SWC Inventory

Operating modes of `HPC-ADAS` follow the hypervisor and safety-island state machine below. `MINIMAL_RISK` asserts constrained MRM through `ECU-AD-CTRL`/`ECU-CH-CA` and independent `ECU-CH-EPS` on `SAFETY-ISLAND`; QM perception and visualisation partitions may be restarted or shed without removing the safety island.

```mermaid
stateDiagram-v2
    INIT --> BOOT: 12 V valid and HSM verified boot
    BOOT --> PARTITION_START: Hypervisor launches safety island then AP or QM VMs
    PARTITION_START --> SYNCHRONISED: Dual-domain gPTP quality and time-integrity check pass
    SYNCHRONISED --> ACTIVE: Service offers and heartbeat supervision active
    ACTIVE --> DEGRADED: QM partition fault or thermal derate or time-domain skew
    ACTIVE --> MINIMAL_RISK: Safety-island or fusion fault within FTTI
    DEGRADED --> MINIMAL_RISK: Debounce expiry or double partition failure
    MINIMAL_RISK --> ACTIVE: Fault cleared and independent supervisor confirms
    ACTIVE --> UPDATE: ara.vucm campaign in PARK with 0x29 Authentication
    UPDATE --> ACTIVE: Verified A/B activation or golden-slot rollback
    ACTIVE --> SLEEP: Stay-alive sleep policy and no active wake
    SLEEP --> INIT: Authenticated wake or scheduled timer
```

*State-machine basis:* ISO 26262-4 safe-state concept, ISO 21448:2022 ODD handling, `REQ-HADA-SF-002`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R5.

| SWC ID | Name | CP/AP partitioning | ASIL / SEC *(illustrative)* | Primary requirements |
|---|---|---|---|---|
| `SWC-HADA-HYP-ISO` | Hypervisor, FFI/SEooC Partition Resource & Safety-Island Supervisor | Hypervisor control partition plus AUTOSAR CP ASIL-D lockstep safety island agent | ASIL-D(D) supervisor *(illustrative)* / QM control | `REQ-HADA-FR-004`, `REQ-HADA-SF-002`, `REQ-HADA-SF-004`, `REQ-HADA-ENV-004` |
| `SWC-HADA-FUSION` | gPTP-Aligned Perception, DDS Sensor Fusion & SOTIF Monitor | AUTOSAR AP adaptive application in isolated ASIL-D(D) / ASIL-B(D) fusion VM (PSE51) | ASIL-D(D) / ASIL-B(D) *(illustrative)* | `REQ-HADA-FR-001`, `REQ-HADA-PERF-001`, `REQ-HADA-SF-003`, `REQ-HADA-IF-004` |
| `SWC-HADA-PLN-CTRL` | Behaviour Planning, ADS Supervision & Constrained Actuation Gateway | AUTOSAR AP ASIL-D(D) planning VM with CP safety-island constrained request gate | ASIL-D(D) / P1 | `REQ-HADA-FR-002`, `REQ-HADA-FR-003`, `REQ-HADA-SF-001`, `REQ-HADA-SF-003` |
| `SWC-HADA-UCM-BRK` | A/B Partition UCM Campaign & Cross-HPC Service Broker | AUTOSAR AP `ara::vucm`/`ara::ucm` client plus allowlisted `ECU-NW-BGW` broker VM | ASIL-B / SEC | `REQ-HADA-FR-004`, `REQ-HADA-SEC-001`, `REQ-HADA-DIAG-003`, `REQ-HADA-CFG-002` |

---

## 6. Per-SWC Design

### 6.1 `SWC-HADA-HYP-ISO` — Hypervisor, FFI/SEooC Partition Resource & Safety-Island Supervisor

**Allocation & partition:** Hypervisor control partition plus AUTOSAR CP ASIL-D lockstep safety island agent · **ASIL / SEC** *(illustrative)*: ASIL-D(D) supervisor *(illustrative)* / QM control · **Primary requirements:** `REQ-HADA-FR-004`, `REQ-HADA-SF-002`, `REQ-HADA-SF-004`, `REQ-HADA-ENV-004` · **Domain SWC ancestors:** `SWC-HPC-HYP-PRM`, `SWC-HPC-ADS-SUP`

Owns deterministic partition creation, CPU/memory/IO/DMA/GPU/NPU budgeting, startup ordering, IOMMU ownership, thermal/QM shedding and the independent lockstep safety-island heartbeat and MRM veto. It never interprets perception output; it enforces isolation, liveness and the independent safe-state path, carrying explicit SEooC-FFI assumptions pending OEM HARA/DFA.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    BOOT["HSM verified boot and signed partition manifest"]
    HB["AP/QM partition heartbeats"]
    THERM["Cold-plate and case temperature"]
    ISL["Lockstep core and ECC status"]
    SAFE["ECU-SY-SAFE mode digest"]
  end
  subgraph SWC["SWC-HADA-HYP-ISO Hypervisor + CP safety island"]
    HSM["Secure boot and manifest check"]
    BUD["CPU memory DMA GPU budgets"]
    IOM["IOMMU and DMA isolation"]
    MON["Heartbeat and lockstep monitor"]
    DER["Thermal derate and QM shed"]
    ISO["Independent MRM veto"]
    DEMR["Dem and EDR reporter"]
  end
  subgraph OUT["Downstream ports"]
    PART["Partition create reset and budget commands"]
    MRM["Independent MRM veto to safety CAN FD"]
    SHED["QM shedding and thermal throttle"]
    DEM["Dem and EDR events"]
  end
  BOOT --> HSM
  HSM --> BUD
  BUD --> IOM
  IOM --> PART
  HB --> MON
  ISL --> MON
  MON -->|Fault| ISO
  THERM --> DER
  DER --> SHED
  DER -->|Overtemp| ISO
  SAFE --> ISO
  ISO --> MRM
  MON --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HADA-SF-002`, `REQ-HADA-SF-004`, `REQ-HADA-ENV-004`; [web-evidence gap G9](../web-evidence/07-zonal-gateways-and-hpc.md).

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive partition heartbeat, lockstep compare or thermal sample"] --> N1{Signed partition manifest and resource budget CRC OK}
  N1 -->|No| SAFE["Fail-safe: Quarantine QM VM and assert independent MRM veto via safety island"]
  N1 -->|Yes| N2{Lockstep program-flow and dual-inverted safety state OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Thermal headroom and QM budget within calibrated limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM partition restart and unsafe actuator delegation"]
  N3 -->|Yes| ACT["Execute bounded partition scheduling and health digest"]
  SAFE --> DEM["Report Dem DFC `U10D0-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Lockstep mismatch, heartbeat starvation or overtemperature first sheds QM partitions, then asserts independent MRM veto on the direct safety CAN FD path (`REQ-HADA-SF-002`, `REQ-HADA-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant HSM as "HSM and secure boot"
  participant HYP as "SWC-HADA-HYP-ISO"
  participant ISL as "ASIL-D lockstep safety island"
  participant QM as "QM perception VM"
  participant AP as "ASIL-B(D) planning VM"
  participant SAFE as "ECU-SY-SAFE"
  participant DEM as "Dem and EDR"
  HSM->HYP: Signed partition manifest and A/B slot verification
  HYP->ISL: Start safety island before AP and QM VMs
  ISL->HYP: Independent supply and lockstep comparison active
  HYP->QM: Launch with fixed CPU DMA GPU budget and IOMMU
  HYP->AP: Launch planning VM with PSE51 isolation
  QM->HYP: Heartbeat and resource-usage digest
  alt QM starvation or thermal limit
  HYP->QM: Quarantine and bounded restart
  ISL->SAFE: Assert MRM veto on independent safety CAN FD
  ISL->DEM: Latch EDR and Dem DFC
  else All partitions within budget
  HYP->SAFE: Publish health digest
  end
```

*Sequence basis:* `UC-HADA-001`, `UC-HADA-005`, `UC-HADA-008`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> BOOT: 12 V valid and HSM verified boot started
  BOOT --> PARTITION_START: Safety island launched before AP and QM VMs
  PARTITION_START --> ACTIVE: Budgets IOMMU and heartbeats established
  ACTIVE --> DEGRADED: QM budget overrun or thermal derate
  ACTIVE --> MINIMAL_RISK: Lockstep mismatch or safety-island fault
  DEGRADED --> MINIMAL_RISK: Debounce expiry or double failure
  MINIMAL_RISK --> ACTIVE: Fault cleared and independent supervisor confirms
  ACTIVE --> SLEEP: Stay-alive sleep policy and no active wake
```

| Aspect | Specification |
|---|---|
| Inputs | HSM secure-boot result and signed partition manifest; AP/QM heartbeats; lockstep and ECC status; cold-plate/case temperature; `ECU-SY-SAFE` mode digest |
| Outputs | Partition create/reset/budget commands; QM shedding and throttle; independent MRM veto on direct safety CAN FD; Dem/EDR events |
| Scheduling / WCET | 10 ms supervisor tick *(illustrative)* on lockstep CP island; hypervisor interrupts pinned; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `SupervisorTickMs` = 10, `HbMissThreshold` = 3, `GpuBudgetPercent`, `DmaBudgetPercent`, `ThermalShedDegC` *(all illustrative)* |
| Failure modes | QM CPU/DMA/NPU starvation, lockstep compare error, ECC uncorrectable error, partition manifest CRC mismatch, coolant loss, common-cause supply fault |
| Safe state | Shed QM partitions and assert independent MRM veto; retain `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` local paths |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D0-68` (partition health), `U10D1-68` (lockstep or ECC fault), `U10D2-13` (thermal shutdown); `0x22` DID `0xF1D0` partition health, `0x31` RID hypervisor self-test, `0x2F` gated by `0x29` Authentication *(illustrative)* |

### 6.2 `SWC-HADA-FUSION` — gPTP-Aligned Perception, DDS Sensor Fusion & SOTIF Monitor

**Allocation & partition:** AUTOSAR AP adaptive application in isolated ASIL-D(D) / ASIL-B(D) fusion VM (PSE51) · **ASIL / SEC** *(illustrative)*: ASIL-D(D) / ASIL-B(D) *(illustrative)* · **Primary requirements:** `REQ-HADA-FR-001`, `REQ-HADA-PERF-001`, `REQ-HADA-SF-003`, `REQ-HADA-IF-004` · **Domain SWC ancestors:** `SWC-HPC-ADS-SUP`, `ECU-AD-SF`

Ingests ingress-timestamped GMSL2 camera, radar, LiDAR and ultrasonic feeds over dual-domain TSN, validates time-integrity skew against the IWF-selected gPTP domain, performs ODD-bounded DDS fusion and publishes time-coherent object and occupancy models to planning. Monitors SOTIF sensor degradation and unknown-unsafe scenarios per ISO 21448:2022.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAM["GMSL2 camera frames with ingress timestamp"]
    RAD["Radar and LiDAR point clouds"]
    TSN["Dual-domain gPTP and IWF quality"]
    ODD["HD map and ODD limits"]
    SEC["MACsec and E2E status"]
  end
  subgraph SWC["SWC-HADA-FUSION AP PSE51 fusion VM"]
    TI["Time-integrity skew check"]
    E2E["E2E and MACsec verify"]
    CAL["Sensor calibration and extrinsic check"]
    ALN["Spatial and temporal alignment"]
    FUS["DDS fusion and track manager"]
    SOT["SOTIF ODD monitor"]
    DEMR["Dem and EDR reporter"]
  end
  subgraph OUT["Downstream ports"]
    OBJ["DDS fused object and occupancy topics"]
    TIME["Time-integrity and fusion quality status"]
    SOTIF["SOTIF degradation and hazard signals"]
    DEM["Dem and EDR events"]
  end
  CAM --> TI
  RAD --> TI
  TSN --> TI
  SEC --> E2E
  TI -->|"Valid time"| ALN
  TI -->|"High skew"| SOT
  E2E --> CAL
  CAL --> ALN
  ALN --> FUS
  ODD --> SOT
  FUS --> OBJ
  FUS --> TIME
  SOT --> SOTIF
  SOT --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HADA-FR-001`, `REQ-HADA-PERF-001`, `REQ-HADA-IF-004`.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive camera radar or LiDAR frame with ingress timestamp"] --> N1{MACsec SecOC and E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Reject frame, mark timebase untrusted and degrade fusion confidence"]
  N1 -->|Yes| N2{Dual-domain gPTP time-integrity skew within threshold}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Sensor calibration and ODD confidence within limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsynchronised fusion publication and ODD-exceeded planning"]
  N3 -->|Yes| ACT["Execute DDS fused object and occupancy topic with StbM timestamp"]
  SAFE --> DEM["Report Dem DFC `U10D3-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* A high-skew or unauthenticated frame is rejected before fusion; if both time domains fail, fusion is inhibited and planning requests MRM via `SWC-HADA-PLN-CTRL` (`REQ-HADA-PERF-001`, `REQ-HADA-SF-003`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "HPC-ADAS secondary domain"
  participant IWF as "IWF and time-integrity check"
  participant FUS as "SWC-HADA-FUSION"
  participant SEN as "Camera radar LiDAR front ends"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant DEM as "Dem and EDR"
  GM1->IWF: Primary domain Sync Follow_Up Announce
  GM2->IWF: Secondary domain Announce and drift TLV
  IWF->>IWF: Select trusted domain and reject high skew
  SEN->FUS: Ingress-timestamped sensor frames with E2E and MACsec
  IWF->FUS: Trusted StbM timebase and quality flag
  FUS->>FUS: Spatial temporal alignment and DDS fusion
  alt Timebase invalid or sensor disagreement
  FUS->PLN: Publish fusion-invalid and MRM request
  FUS->DEM: Latch timebase or SOTIF DFC and EDR snapshot
  else Timebase and sensors valid
  FUS->PLN: Publish DDS fused objects with StbM timestamp
  end
```

*Sequence basis:* `UC-HADA-002`, `UC-HADA-006`, ISO 21448:2022.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> TIME_CHECK: Sensor front ends and dual-domain client started
  TIME_CHECK --> ACTIVE: Trusted time domain and calibration valid
  ACTIVE --> DEGRADED: Single-sensor loss or reduced ODD confidence
  ACTIVE --> INHIBITED: Both time domains invalid or high skew
  DEGRADED --> ACTIVE: Sensor recovery and confidence restored
  INHIBITED --> TIME_CHECK: Trusted domain restored and skew within threshold
  ACTIVE --> SLEEP: Park sleep and sensor power-down
```

| Aspect | Specification |
|---|---|
| Inputs | Ingress-timestamped GMSL2 camera, radar, LiDAR and ultrasonic streams; dual-domain 802.1AS and IWF quality; MACsec/SecOC/E2E status; HD map and ODD limits |
| Outputs | DDS fused object/occupancy topics with StbM timestamps; fusion quality and time-integrity status; SOTIF degradation signals; Dem/EDR events |
| Scheduling / WCET | 20-100 ms fusion frame deadline *(illustrative)*; DDS QoS deadline and lifespan enforced; WCET budget allocated per partition manifest |
| Calibration *(illustrative)* | `TimeSkewRejectNs`, `FusionDeadlineMs` = 50 *(illustrative)*, `SensorTimeoutMs`, `OddConfidenceMin`, `TrackDropThreshold` *(all illustrative)* |
| Failure modes | GMSL2 link loss, LiDAR packet corruption, sensor extrinsic drift, dual-domain gPTP skew, GNSS spoof, DDS participant liveness loss, SOTIF unknown-unsafe scenario |
| Safe state | Reject unsynchronised or corrupted frames, degrade fusion confidence, inhibit ODD-exceeded planning and request MRM |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D3-68` (timebase or fusion invalid), `U10D4-87` (sensor link loss), `U10D5-68` (SOTIF degradation); `0x22` DID `0xF1D2` timebase status, `0x31` RID sensor time-sync self-test *(illustrative)* |

### 6.3 `SWC-HADA-PLN-CTRL` — Behaviour Planning, ADS Supervision & Constrained Actuation Gateway

**Allocation & partition:** AUTOSAR AP ASIL-D(D) planning VM with CP safety-island constrained request gate · **ASIL / SEC** *(illustrative)*: ASIL-D(D) / P1 · **Primary requirements:** `REQ-HADA-FR-002`, `REQ-HADA-FR-003`, `REQ-HADA-SF-001`, `REQ-HADA-SF-003` · **Domain SWC ancestors:** `SWC-HPC-ADS-SUP`, `ECU-AD-CTRL`, `ECU-AD-CA`

Plans ODD-bounded manoeuvres, supervises A/B planning partitions and issues only constrained, E2E/SecOC-protected `TorqueRequestArb`, `BrakeDecelReq` and MRM requests to independent chassis ECUs. Final torque and braking authority stays on `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW`/`ECU-CH-ESC`; MRM is redundantly carried by `ECU-AD-CTRL`/`ECU-CH-CA`.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    OBJ["DDS fused objects and occupancy"]
    VSTATE["Canonical vehicle state from HPC-CENTRAL"]
    ODD["ODD and HD map limits"]
    ISL["Safety-island cross-check and veto"]
    NET["E2E and SecOC status"]
  end
  subgraph SWC["SWC-HADA-PLN-CTRL AP ASIL-D(D) + CP gate"]
    PLN["Behaviour and motion planner"]
    ARB["Constrained request arbiter"]
    E2E["E2E and SecOC guard"]
    XCHK["Safety-island plausibility cross-check"]
    MRMS["Minimal risk manoeuvre state"]
    EDMR["EDR and Dem reporter"]
  end
  subgraph OUT["Downstream ports"]
    REQ["Constrained torque and brake requests"]
    MRMQ["Minimal risk manoeuvre request"]
    HMI["ADS state and warning request to HPC-COCKPIT"]
    EDR["EDR and Dem events"]
  end
  OBJ --> PLN
  VSTATE --> PLN
  ODD --> PLN
  PLN --> ARB
  ISL --> XCHK
  ARB --> XCHK
  XCHK -->|Valid| E2E
  XCHK -->|Disagreement| MRMS
  E2E --> REQ
  MRMS --> MRMQ
  XCHK --> EDMR
  EDMR --> EDR
```

*Diagram basis:* `REQ-HADA-FR-002`, `REQ-HADA-FR-003`, `REQ-HADA-SF-001`; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R4/R5.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive planned manoeuvre or safety-island cross-check"] --> N1{Fusion validity, ODD and vehicle-state plausibility OK}
  N1 -->|No| SAFE["Fail-safe: Inhibit constrained request and trigger MRM via ECU-AD-CTRL and ECU-CH-CA"]
  N1 -->|Yes| N2{Constrained torque and decel envelope within ASIL limits}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Safety-island cross-check and E2E/SecOC guard OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit new torque and acceleration requests"]
  N3 -->|Yes| ACT["Execute E2E/SecOC-protected constrained request to independent chassis ECU"]
  SAFE --> DEM["Report Dem DFC `U10D6-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any disagreement or guard failure inhibits new acceleration/torque requests and triggers MRM on the redundant channel; `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` retain final authority (`REQ-HADA-SF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant FUS as "SWC-HADA-FUSION"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant ISL as "Safety island"
  participant CTRL as "ECU-AD-CTRL and ECU-CH-CA"
  participant EPS as "ECU-CH-EPS on SAFETY-ISLAND"
  participant BBW as "ECU-CH-BBW"
  participant EDR as "ECU-SY-EDR"
  participant HMI as "HPC-COCKPIT"
  FUS->PLN: DDS fused objects and fusion quality
  PLN->>PLN: Behaviour and constrained request planning
  PLN->ISL: Request plausibility digest for cross-check
  ISL-->>PLN: Cross-check OK or veto
  alt Cross-check or E2E fail
  PLN->CTRL: MRM request over redundant safety channel
  CTRL->EPS: MRM torque limit via SAFETY-ISLAND
  CTRL->BBW: MRM decel and safe stop
  PLN->EDR: Latch pre-fault snapshot
  PLN->HMI: Driver takeover and warning request
  else Cross-check OK
  PLN->EPS: Constrained TorqueRequestArb with E2E and SecOC
  PLN->BBW: Constrained BrakeDecelReq with E2E and SecOC
  end
```

*Sequence basis:* `UC-HADA-003`, `UC-HADA-004`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R5.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ODD_ACTIVE: Fusion valid and ODD confirmed
  ODD_ACTIVE --> DEGRADED: Fusion quality or ODD reduced
  DEGRADED --> MINIMAL_RISK: Debounce expiry or safety-island veto
  ODD_ACTIVE --> MINIMAL_RISK: Cross-check or E2E failure
  MINIMAL_RISK --> SAFE_STOP: Vehicle brought to standstill
  SAFE_STOP --> ODD_ACTIVE: Driver acknowledgement and fault clearance
  ODD_ACTIVE --> SLEEP: Park sleep and ADS inactive
```

| Aspect | Specification |
|---|---|
| Inputs | DDS fused objects and occupancy; canonical vehicle state; HD map and ODD limits; safety-island cross-check and veto; E2E/SecOC status |
| Outputs | Constrained `TorqueRequestArb` and `BrakeDecelReq`; MRM request; ADS state and warning request to `HPC-COCKPIT`; EDR and Dem events |
| Scheduling / WCET | 20-50 ms planning cycle *(illustrative)*; safety-island cross-check synchronous before request emission; WCET budget per partition manifest |
| Calibration *(illustrative)* | `TorqueRequestLimitNm`, `MaxDecelRequestMps2`, `CrossCheckTimeoutMs`, `MrmDebounceMs` *(all illustrative; tied to OEM HARA)* |
| Failure modes | Planner deadline miss, A/B partition disagreement, sensor/fusion invalid, safety-island veto, E2E/SecOC failure, ODD exit |
| Safe state | Inhibit new torque requests and trigger MRM via `ECU-AD-CTRL`/`ECU-CH-CA`; `ECU-CH-EPS` on `SAFETY-ISLAND` and `ECU-CH-BBW` hold safe state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D6-68` (planning plausibility), `U10D7-68` (MRM active), `U1002-68` (E2E/SecOC); `0x22` DID `0xF1D4` ADS state, `0x31` RID MRM self-test *(illustrative)* |

#### 6.3.5 MISRA / CERT-oriented C guard (SWE.4)

```c
/* SWE.4 constrained actuator request guard before safety CAN FD transmission.
 * Static bounds, no dynamic allocation, explicit E2E and cross-check evaluation.
 * MISRA C:2025 / CERT C oriented (ARR30-C, EXP05-C, INT30-C); illustrative. */
#include <stdint.h>
#include <stdbool.h>
#include "hada_plan_types.h"

#define HADA_MAX_DECEL_MPS2 8U

bool Hada_GateConstrainedRequest(const HadaPlanOut_t *plan,
                                 bool island_crosscheck_ok,
                                 uint32_t e2e_status,
                                 HadaActuatorReq_t *out_req,
                                 uint32_t *dem_event)
{
    if ((plan == NULL) || (out_req == NULL) || (dem_event == NULL)) {
        return false;
    }
    if ((!island_crosscheck_ok) || (e2e_status != HADA_E2E_OK) ||
        (!plan->fusion_time_trusted) || (plan->odd_active == false)) {
        *dem_event = HADA_DEM_REQUEST_INHIBITED;
        out_req->mrm_request = true;
        out_req->decel_req_mps2 = HADA_MAX_DECEL_MPS2;
        return false;
    }
    if (plan->decel_req_mps2 > HADA_MAX_DECEL_MPS2) {
        *dem_event = HADA_DEM_ENVELOPE_VIOLATION;
        out_req->mrm_request = true;
        out_req->decel_req_mps2 = HADA_MAX_DECEL_MPS2;
        return false;
    }
    out_req->torque_req = plan->torque_req;
    out_req->decel_req_mps2 = plan->decel_req_mps2;
    out_req->mrm_request = false;
    *dem_event = HADA_DEM_NONE;
    return true;
}
```

*Code basis:* MISRA C:2025 / CERT C oriented; static bounds, NULL guards and explicit fail-safe MRM substitution before constrained actuation *(illustrative SWE.4 pattern)*.

### 6.4 `SWC-HADA-UCM-BRK` — A/B Partition UCM Campaign & Cross-HPC Service Broker

**Allocation & partition:** AUTOSAR AP `ara::vucm`/`ara::ucm` client plus allowlisted `ECU-NW-BGW` broker VM · **ASIL / SEC** *(illustrative)*: ASIL-B / SEC · **Primary requirements:** `REQ-HADA-FR-004`, `REQ-HADA-SEC-001`, `REQ-HADA-DIAG-003`, `REQ-HADA-CFG-002` · **Domain SWC ancestors:** `SWC-HPC-UCM-BROKER`, `SWC-NW-BGW-SD`

Stages signed A/B ADAS partition images under `ara::vucm` campaign control, verifies function groups in State Management `Verify` mode and rolls back to golden image on boot-confirm failure; brokers allowlisted DDS/SOME/IP service offers with `ara::iam` and MACsec protection. UCM itself does not authenticate clients; campaign authorization and HSM signature verification sit in this SWC and `ECU-SY-OTA`.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    PKG["Signed OTA package from HPC-CENTRAL"]
    VSTATE["Vehicle state PARK standstill and SOC"]
    IAM["ara::iam roles and service allowlist"]
    SD["DDS participants and SOME/IP-SD offers"]
  end
  subgraph SWC["SWC-HADA-UCM-BRK AP UCM and broker VM"]
    AUTH["Campaign and signature verification"]
    GATE["PARK and safety veto gate"]
    UCMC["ara::ucm Transfer Process Activate"]
    VER["State Management Verify"]
    RBK["Golden-slot rollback"]
    BRKR["Allowlisted service broker"]
    IAML["ara::iam and ACL check"]
  end
  subgraph OUT["Downstream ports"]
    SLOT["Inactive A/B slot staging and activation"]
    BRKO["Allowlisted service-bridge instances"]
    SEC["IDS security events"]
    UCMO["UCM progress and RXSWIN status"]
  end
  PKG --> AUTH
  AUTH --> GATE
  VSTATE --> GATE
  GATE -->|Authorised| UCMC
  UCMC --> VER
  VER -->|"Verify fail"| RBK
  RBK -->|Rollback| SLOT
  VER -->|Confirm| SLOT
  IAM --> IAML
  IAML --> BRKR
  IAML --> UCMC
  SD --> BRKR
  BRKR --> BRKO
  BRKR --> UCMO
  IAML -->|Denied| SEC
```

*Diagram basis:* `REQ-HADA-DIAG-003`, `REQ-HADA-SEC-001`; [hpc-central.md](./hpc-central.md) §5.3 UCM reality cross-check.

#### 6.4.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive signed OTA package, activation request or service offer"] --> N1{HSM signature, monotonic anti-rollback and ara::iam authorization OK}
  N1 -->|No| SAFE["Fail-safe: Rollback to golden A/B slot and reject unlisted service offer"]
  N1 -->|Yes| N2{PARK, standstill, voltage, SOC and absent thermal derate}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Function-group Verify and service allowlist OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit activation, new service bridges and non-safety diagnostics"]
  N3 -->|Yes| ACT["Execute confirmed partition activation or allowlisted bridge instance"]
  SAFE --> DEM["Report Dem DFC `U10D8-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Failed signature, anti-rollback, Verify or boot-confirm restores the last-known-good A/B slot while safety island and MRM remain active; unlisted service offers are denied with an IDS event.

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-ADAS Dcm and ara::diag"
  participant UCM as "SWC-HADA-UCM-BRK"
  participant HSM as "HSM and ECU-SY-PKI"
  participant SM as "State Management Verify"
  participant ISL as "Safety island"
  participant EDR as "ECU-SY-EDR"
  OTA->UCM: Signed A/B package and RXSWIN metadata
  UCM->HSM: Verify signature and monotonic anti-rollback
  HSM-->>UCM: Signature valid
  UCM->DCM: 0x10 0x02 and 0x29 Authentication, 0x28 and 0x85 02
  UCM->SM: Activate and request function-group Verify
  alt Verify or boot-confirm fail
  UCM->ISL: Rollback to golden A/B slot, MRM unaffected
  UCM->EDR: Latch rollback evidence
  else Verify pass
  SM->UCM: Function groups confirmed
  UCM->DCM: 0x85 01 and 0x28 01 restore, report RXSWIN
  end
```

*Sequence basis:* `UC-HADA-007`, `REQ-HADA-DIAG-003`, UN R156 01 series.

#### 6.4.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> IDLE: Signing keys and allowlist loaded
  IDLE --> STAGING: Authenticated package transfer to inactive A/B slot
  STAGING --> VERIFY: Activate and State Management Verify
  VERIFY --> CONFIRMED: Function groups and RXSWIN confirmed
  VERIFY --> ROLLBACK: Verify or boot-confirm failure
  ROLLBACK --> IDLE: Golden slot active and DTC restored
  CONFIRMED --> IDLE: Campaign closed
```

| Aspect | Specification |
|---|---|
| Inputs | Signed OTA package and RXSWIN; canonical vehicle state PARK/standstill/SOC; `ara::iam` roles and service allowlist; DDS participants and SOME/IP-SD offers |
| Outputs | Inactive A/B slot staging and activation; allowlisted service-bridge instances; IDS security events; UCM progress and RXSWIN status |
| Scheduling / WCET | Event-driven campaign task on QM/ASIL-B broker VM; activation gated by safety-island health; no timing impact on 20-100 ms fusion loop |
| Calibration *(illustrative)* | `ParkThresholdKmh`, `MinSocPercent`, `VerifyTimeoutMs`, `ServiceAllowlistVersion` *(all illustrative)* |
| Failure modes | Invalid signature or anti-rollback counter, Verify timeout, function-group boot failure, unlisted DDS participant or SOME/IP service offer |
| Safe state | Rollback to golden A/B slot, restore `0x85 01`/`0x28 01`, deny unlisted services and log IDS event |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10D8-68` (UCM activation or rollback), `U10D9-68` (unauthorised service offer); `0x22` DID `0xF1D8` RXSWIN and slot state, `0x31` RID rollback self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-ADAS Dcm"
  participant HYP as "SWC-HADA-HYP-ISO"
  participant FUS as "SWC-HADA-FUSION"
  participant PLN as "SWC-HADA-PLN-CTRL"
  participant ISL as "Safety island"
  OTA->>DCM: 0x10 0x02 and 0x29 Authentication
  DCM->>HYP: 0x28 disable QM comm and 0x85 02 suspend DTC
  OTA->>DCM: 0x34-0x37 signed A/B ADAS partition image
  DCM->>ISL: HSM signature check and inactive slot staging
  ISL->>HYP: Keep safety island and MRM channel active
  alt Image or Verify fail
    ISL->>DCM: Rollback to golden slot, retain MRM path
    DCM->>OTA: Negative response 0x22 conditions not correct
  else Image and Verify pass
    DCM->>FUS: Re-establish dual-domain time integrity
    FUS->>PLN: Publish trusted DDS fused objects
    DCM->>HYP: 0x85 01 and 0x28 01 restore, report RXSWIN
  end
```

*Sequence basis:* `UC-HADA-007`, `REQ-HADA-DIAG-003`, `REQ-HADA-SEC-001`, UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Sensor disagreement or fusion deadline miss | DDS liveness, deadline QoS and safety-island cross-check | <= 20 ms *(illustrative)* | MRM via `ECU-AD-CTRL`/`ECU-CH-CA`; safe stop and EDR latch | `U10D3-68` *(illustrative)* |
| Invalid dual-domain gPTP timebase or high skew | IWF quality check, drift TLV and time-integrity skew rejection | Holdover + measured recovery | Reject unsynchronised frames and request MRM if both domains fail | `U10D3-68` *(illustrative)* |
| QM VM CPU/DMA/GPU starvation | Hypervisor budget policing and IOMMU isolation | <= 20 ms *(illustrative)* | Quarantine or restart QM VM; safety island and MRM unaffected | `U10D0-68` *(illustrative)* |
| Safety-island lockstep or ECC fault | Lockstep comparison and ECC handler | <= 20 ms *(illustrative)* | Assert independent MRM veto; `ECU-CH-EPS` on `SAFETY-ISLAND` holds safe state | `U10D1-68` *(illustrative)* |
| Constrained request E2E/SecOC failure | E2E Transformer CRC/counter/DataID + SecOC MAC | Immediate | Inhibit request and trigger MRM; chassis ECUs retain authority | `U1002-68` *(illustrative)* |
| Liquid cooling loss or overtemperature | Cold-plate temperature sensors and derate controller | Calibrated *(illustrative)* | Shed QM perception/visualisation; retain safety island and MRM | `U10D2-13` *(illustrative)* |
| A/B slot Verify or boot-confirm failure | HSM signature, anti-rollback and State Management Verify | Campaign-bounded | Rollback to golden image; RXSWIN retained; EDR evidence latched | `U10D8-68` *(illustrative)* |
| Loss of `HPC-ADAS` compute supply | Safety island independent supply and `ECU-SY-SAFE` heartbeat | 3-miss / 60 ms *(illustrative)* | MRM by independent redundant channel; brake/steer/HV paths intact | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** Fusion frame deadline and DDS QoS profiles; time-integrity skew threshold, dual-domain gPTP holdover and measured end-station recovery; hypervisor CPU/memory/DMA/GPU/NPU budgets and IOMMU ownership; 10GBASE-T1 versus 1/2.5/5GBASE-T1 link selection per variant; Qbv gate schedules and FRER elimination window from measured burst profiles; constrained torque and decel envelopes tied to OEM HARA; SOTIF ODD and unknown-unsafe scenario catalogue per ISO 21448:2022; liquid cold-plate duty cycle and 200 W/SoC thermal validation; SEooC-FFI and DFA independence evidence; MACsec/SecOC/TLS key management; HARA/TARA sign-off. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `HPC-ADAS` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.6 assigns D3 ADAS vECUs to `HPC-ADAS`, with `ECU-CH-CA`/`ECU-AD-CTRL` redundant channels and `ECU-CH-EPS` on `SAFETY-ISLAND`.
- **Standard-defined facts verified against primary sources:** IEEE 802.1ASdm-2024 dual-domain hot standby, IWF and drift-tracking TLV (1 us over 100 hops) were consolidated into IEEE 802.1AS-2025; 2026 production AV gPTP deployment uses two interfaces carrying two domains with time-integrity checks that reject high-skew updates; IEEE 802.1DG-2025 (published 2025-06-06) defines the selected automotive TSN profile; AUTOSAR AP R24-11 restricts adaptive applications to POSIX PSE51 and specifies MACsec Layer 2 protection with MKA; ISO 26262-9:2018 Clause 5 Table 1 decomposes safety requirements only, not safety goals, with hardware metrics retained at parent ASIL; ISO 21448:2022 governs SOTIF; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN.
- **Production-reality calibration:** 10GBASE-T1 on every zone uplink and full four-zone dual-plane TSN are not volume-proven defaults; default `HPC-ADAS` sensor aggregation to 1/2.5/5GBASE-T1 with 10GBASE-T1 as premium/ADS option *(assumption)*, and size the liquid cold plate from measured SoC + PHY power rather than the 200 W/SoC literature example.
- **Contradiction resolved:** A hypervisor alone is not a safety argument; `HPC-ADAS` requires an independent lockstep ASIL-D safety island, IOMMU/DMA/GPU bandwidth budgets and DFA evidence before any `ASIL-B(D)` / `ASIL-D(D)` decomposition is claimed.
- **Contradiction resolved:** DDS and SOME/IP-SD are distinct middleware bindings; `HPC-ADAS` uses DDS for ADS fusion/planning and allowlisted `ECU-NW-BGW` bridging for SOME/IP vehicle services, not a single unified discovery protocol.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, SOTIF, DFA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

- **Vehicle-level failure-point handoff (`VLP-007`, `VLP-017` (P0-6)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), minimum-risk manoeuvre and ASIL-D actuation must not depend on `HPC-CENTRAL` or QM HPC partitions, and shared-memory / DMA / scheduler coexistence FFI and DFA evidence remains open *(residual vehicle-level proof item)*.
## References

1. AUTOSAR — R24-11 CP Layered Software Architecture (Translation Software Component, `safeTranslation`/`secureTranslation`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR — R24-11 CP System Template §6.16 (Signal/Service Translation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR — R24-11 CP SWS E2E Transformer and E2E Library — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf> — accessed 2026-12-26.
4. AUTOSAR — R24-11 FO SecOC, SOME/IP and SOME/IP-SD — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
5. AUTOSAR — R24-11 CP SWS Diagnostic Communication Manager (`0x27` SecurityAccess, `0x29` Authentication) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. IEEE SA — IEEE Std 802.1ASdm-2024 (Hot Standby and Clock Drift Error Reduction) — <https://ieeexplore.ieee.org/document/10707145> ; <https://1.ieee802.org/tsn/802-1asdm> — accessed 2026-12-26.
7. IEEE SA — IEEE Std 802.1AS-2025 (gPTP, time-transmitter selection and phase/frequency discontinuity indication) — <https://standards.ieee.org/standard/802_1AS-2025.html> ; <https://ieeexplore.ieee.org/document/11302966/amendments> — accessed 2026-12-26.
8. IEEE SA — IEEE Std 802.1DG-2025 (TSN Profile for Automotive In-Vehicle Ethernet Communications) — <https://standards.ieee.org/ieee/802.1DG/7480/> ; <https://1.ieee802.org/publication-ieee-802-1dg-2025/> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — 802.1Qbv, 802.1Qci, 802.1CB and sub-microsecond timing — <https://1.ieee802.org/tsn/> ; <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications> — accessed 2026-12-26.
10. IEEE E&IP@ATD 2026 — Deploying gPTP in Production Autonomous Vehicles (dual gPTP domains, time-integrity skew rejection) — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
11. ISO — ISO 26262-3:2018 Concept phase and ISO 26262-4:2018 System level — <https://www.iso.org/standard/68385.html> ; <https://www.iso.org/standard/68386.html> — accessed 2026-12-26.
12. ISO — ISO 26262-9:2018 Clause 5.4.9 / Table 1 (ASIL decomposition and dependent failure analysis) — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
13. ISO — ISO 21448:2022 SOTIF — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
14. ISO/SAE — ISO/SAE 21434:2021 Road vehicle cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
15. ISO — ISO 14229-1:2026 UDS (`0x27` SecurityAccess vs `0x29` Authentication) and ISO 13400-2:2025 DoIP (optional TLS port 3496) — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
16. UNECE — UN Regulation No. 155 CSMS [2025/5] — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
17. UNECE — UN Regulation No. 156 01 series (in force 2026-06-04), SUMS and RXSWIN — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
18. ISO — ISO 16750-1:2023 General and ISO 16750-2:2023 Electrical loads — <https://www.iso.org/standard/77578.html> ; <https://www.iso.org/standard/76119.html> — accessed 2026-12-26.
19. EUR-Lex — UN Regulation No. 10 electromagnetic compatibility (2026/2583) — <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583> — accessed 2026-12-26.
20. D7 domain web-evidence — primary-source reality cross-check ledger — [web-evidence/07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) — accessed 2026-12-26.
21. AUTOSAR — R24-11 AP Platform Design (PSE51, Machine, OS, FFI) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
22. AUTOSAR — R24-11 AP Explanation of MACsec and MKA Protocols — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf> — accessed 2026-12-26.
23. AUTOSAR — R24-11 AP Requirements on Communication Management (DDS and S2S, DRAFT status of RS_CM_00004/00006) — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf> — accessed 2026-12-26.
24. IEEE — 802.3ch-2020 2.5/5/10GBASE-T1 and OPEN Alliance TC9 — <https://www.ieee802.org/3/ch/> — accessed 2026-12-26.
25. 2026 production AV sensor aggregation and 2.5/5/10G+ links — <https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf> — accessed 2026-12-26.
26. QNX for Automotive hypervisor and mixed-criticality consolidation brief — <https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf> — accessed 2026-12-26.
27. Delta AD/ADAS ECU liquid cold plate and 200 W ADAS SoC thermal literature example — <https://www.deltaww.com/en-US/products/fans-and-thermal-management_automotive-thermal/AD-ADAS-ECU-Cold-Plate> — accessed 2026-12-26.
28. ITU-T X.1381 security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.

