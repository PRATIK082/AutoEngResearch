# HPC-COCKPIT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

# HPC-COCKPIT — Cockpit / Infotainment HPC (upper): Per-ECU V-Model Deep Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D7 — Zonal Gateways, Central HPC & Networking · **Date:** 2026-12-26
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, TARA, DFA and bench/HIL sign-off *(assumption)*.
**Canonical ID:** `HPC-COCKPIT` · **Canonical name:** Cockpit / Infotainment HPC (upper) · **Host:** `HPC-COCKPIT` (upper cockpit / instrument-panel bulkhead *(assumption)*) · **SoC class:** Cockpit-class SoC with Type-1 hypervisor, GPU, independent ASIL-B safety island/VM, GMSL2 display/camera bridges, A2B audio bus, 1000/10000BASE-T1 PHYs, HSM and A/B flash; forced-air or liquid cold plate *(illustrative; catalogue cockpit SoC + hypervisor)* · **Safety:** ASIL-B for warning overlay, cluster tell-tales and DMS warning *(illustrative)*; QM IVI guests isolated by hypervisor FFI · **Placement gates:** G3 (+ G4 for ASIL-B safety partition), FFI by hypervisor and independent safety island
**Stack:** AUTOSAR AP R24-11 (PSE51, `ara::com` SOME/IP, `ara::exec`, `ara::sm`, `ara::iam`, `ara::diag`, `ara::ucm`, `ara::vucm`), Type-1 hypervisor with hardened POSIX QM guest and safety VM *(assumption)*, AUTOSAR CP safety island, GMSL2, A2B, IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1DG-2025 TSN, MACsec, SecOC, E2E, UDS ISO 14229-1:2026
**Input provenance:** `DERIVED` (SDV core), `USER-45`, `WEB-A`/`WEB-B` (hosted cockpit function provenance), `WEB-A01..20`/`WEB-B01..30` catalogue superset · **Local-only toolchain (plain-code references):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

**Parent baselines:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [D7 web-evidence reality cross-check](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md).

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds are engineering allocations, not certified OEM values; every unsourced number is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.

---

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

## 2. Use Cases (`UC-HCKP-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-HCKP-001` | Deterministic boot, attributed wake and partition startup | Wake source, `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE` | Authenticated door/PEPS wake or scheduled timer *(assumption)* | HSM verified boot; ASIL-B safety VM and cluster tell-tale first, then QM IVI guests; dual-domain gPTP check |
| `UC-HCKP-002` | ASIL-B warning overlay and cluster tell-tale assertion | `ECU-SY-SAFE`, `HPC-ADAS`, `SWC-HCKP-WARN-OVERLAY` | Tell-tale, ADS takeover or MRM warning request | Safety overlay asserted on direct display path within <= 100 ms *(illustrative)*, independent of QM compositor |
| `UC-HCKP-003` | QM IVI compositing, A2B audio and GMSL2 display | `SWC-HCKP-COMP-MEDIA`, `ECU-IF-AMP`, cluster/HUD/RSE displays | Driver media, navigation or voice request | Isolated QM render and audio stream; HMI state published to `HPC-CENTRAL` over SOME/IP |
| `UC-HCKP-004` | Driver monitoring and attention warning | `ECU-AD-DMS`, `SWC-HCKP-DMS-HMI`, `HPC-ADAS` | Cabin camera frame or driver drowsiness event | DMS state and ASIL-B warning request; ADS takeover arbitration informed |
| `UC-HCKP-005` | Hypervisor FFI enforcement under QM guest hang | `SWC-HCKP-VM-ISO`, QM guest, safety island | QM compositor hang, runaway DMA or GPU starvation | QM guest quarantined and restarted; safety VM and direct cluster tell-tales remain active |
| `UC-HCKP-006` | Dual-domain gPTP client and display/DMS timestamp quality | `ECU-NW-TSYNC`, HPC secondary domain, IWF | Primary GM loss or high time-domain skew | Secondary domain selected; high-skew updates rejected; DMS/HMI timestamps marked trusted or untrusted |
| `UC-HCKP-007` | Per-partition A/B OTA staging, confirmation and rollback | Tester via `ECU-NW-DIAG`, `ara::vucm`, `ECU-SY-BOOT` | UDS `0x10 0x02`, `0x29` Authentication; signed campaign | Inactive A/B partition staging, function-group Verify, rollback to golden image; cluster safety surface retained; RXSWIN reported |
| `UC-HCKP-008` | Thermal derate and sleep-with-stay-alive | `ECU-EN-TSUP`, `SWC-HCKP-VM-ISO` | Case temperature limit or park sleep timer | QM graphics and rear media shed first; safety VM intact; < 0.5 W sleep *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-FR-001` | `HPC-COCKPIT` shall render and enforce ASIL-B safety-relevant tell-tales, warning overlays and cluster/HUD safety HMI surfaces through an independent safety VM and direct display path, even when the QM infotainment compositor or media guest has failed. | QM compositor crash and display-link loss injection; verify safety overlay and tell-tales remain visible. | ASIL-B / P1 | `HCKP`, `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP`, `ECU-IF-CDC`; `REQ-NW-FR-004`; `REQ-NW-FR-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 row `HPC-COCKPIT`; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.7 |
| `REQ-HCKP-FR-002` | `HPC-COCKPIT` shall host QM IVI, navigation, audio, voice, gesture, rear-seat entertainment and media-flow vECU partitions with A2B audio and GMSL2 display/camera bridges, publishing HMI state to `HPC-CENTRAL` over SOME/IP. | Partition startup, A2B/GMSL2 link and SOME/IP HMI-state conformance test. | QM / ASIL-B(D) *(illustrative)* / P1 | `HCKP`, `ECU-IF-ICU`, `ECU-IF-NAV`, `ECU-IF-AUD`, `ECU-IF-VR`, `ECU-IF-GEST`, `ECU-IF-RSE`, `ECU-IF-ANC`, `ECU-IF-MFM` | [AUTOSAR AP R24-11 Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-FR-003` | `HPC-COCKPIT` shall acquire cabin DMS camera feeds, run driver attention and impairment detection, and raise ASIL-B warning requests to the safety HMI overlay while publishing DMS state to `HPC-ADAS` for ADS takeover arbitration. | DMS camera occlusion and attention-warning injection; verify warning overlay and ADS state handoff. | ASIL-B / P1 | `HCKP`, `ECU-AD-DMS`, `HPC-ADAS`, `ECU-SY-SAFE`; `REQ-NW-SF-003` | [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html), [ISO 15005 HMI principles](https://www.iso.org/standard/15463.html) — accessed 2026-12-26 |
| `REQ-HCKP-FR-004` | `HCKP` hypervisor and service broker shall allocate fixed CPU/memory/IO/DMA budgets, enforce startup ordering, shed non-safety partitions on thermal or resource pressure, and broker allowlisted A/B partition updates and cross-HPC services. | Partition stress test, startup-order trace and OTA campaign check. | ASIL-D(D) supervisor *(illustrative)* / P1 | `HCKP`, `HPC-CENTRAL`, `ECU-SY-UCM` | [AUTOSAR AP R24-11 Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-PERF-001` | `HCKP` shall consume dual-domain gPTP time (primary GM on `ECU-NW-TSYNC` plus secondary domain created by the upper HPC), apply interworking-function quality and drift-tracking TLV per IEEE 802.1ASdm-2024 / 802.1AS-2025, reject high-skew updates via time-integrity checks and publish trusted/untrusted `StbM` status. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (timebase) / P1 | `HCKP`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [2026 production gPTP deployment](https://standards.ieee.org/wp-content/uploads/2026/10/D1_10_Ian-Hartwig_Deploying-gPTP-in-Production-Autonomous-Vehicles-Monitoring-20261014.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-PERF-002` | Cluster safety surface first-frame <= 500 ms after wake *(illustrative)*; safety warning overlay <= 100 ms *(illustrative)*; QM IVI render 100-1000 ms *(illustrative)*; 1000/10000BASE-T1 cockpit trunk <= 50 percent load and A2B <= 60 percent *(illustrative)*. | Worst-case traffic-matrix load, end-to-end latency and jitter capture on HIL. | ASIL-B(D) / P1 | `HCKP`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-HCKP-PERF-003` | Deterministic boot shall launch the independent safety island before AP/QM partitions; heartbeat supervision period 20 ms with 3-miss / 60 ms debounce and wake propagation <= 250 ms *(illustrative)*. | Timestamped boot-order, heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `HCKP`, `ECU-SY-SAFE`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-HCKP-PERF-004` | Safety tell-tale assertion within FTTI <= 100 ms *(illustrative; ASIL-B warning budget)* from `ECU-SY-SAFE` or `HPC-ADAS` request; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDS round-trip test. | ASIL-D / P1 | `HCKP`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-SF-001` | Loss or reset of `HPC-COCKPIT` QM guests shall not remove braking, steering, airbag, HV contactor or propulsion inhibition paths; steering stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, and cluster safety tell-tales remain on the independent safety VM and direct display path. | FMEA/FTA plus HIL power-cut of `HCKP`; verify local paths intact and MRM completed. | ASIL-D / P1 | `HCKP`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-CH-BBW`, `ECU-SY-SAFE`, `ECU-SY-EDR`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-HCKP-SF-002` | `HCKP` independent lockstep safety island shall implement program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and assert its defined safe state on detection. | Fault injection on lockstep core, clock, ECC and inverted storage. | ASIL-D / P1 | `HCKP`; `REQ-NW-SF-002` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-HCKP-SF-003` | Safety HMI state, DMS warning and cluster tell-tale requests shall carry E2E CRC/counter/DataID and SecOC MAC; SOTIF HMI usability and misleading-display scenarios shall be monitored per ISO 21448:2022 and ISO 15005/15008 *(assumption)*. | Corrupted tell-tale and DMS warning PDU injection plus misleading-display scenario replay. | ASIL-D / P1 | `HCKP`, `ECU-SY-SAFE`; `REQ-NW-IF-001` | [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html), [AUTOSAR E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-SF-004` | Freedom from interference shall be preserved between QM guests and ASIL safety partitions by fixed CPU/memory/IO pinning, IOMMU/DMA isolation, GPU/NPU bandwidth budgets and TSN class-A windows; every `ASIL-B(D)` / `ASIL-D(D)` decomposition shall have documented DFA independence evidence per ISO 26262-9:2018 Clause 5 Table 1. | FFI stress, DMA/IOMMU fault injection and DFA audit. | ASIL-B(D) / ASIL-D(D) *(illustrative)* / P1 | `HCKP`, `ECU-SY-SAFE`; `REQ-NW-SF-004` | [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html), [AUTOSAR AP Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-SEC-001` | `HCKP` shall verify HSM-backed secure boot, signed A/B partition images and monotonic anti-rollback counters before launching any partition; failed verification shall retain last-known-good slot. | Tamper image and rollback counter; verify boot rejection and recovery. | ASIL-B / SEC / P1 | `HCKP`, `ECU-SY-HSM`, `ECU-SY-PKI`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE UN R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) — accessed 2026-12-26 |
| `REQ-HCKP-SEC-002` | SOME/IP and cockpit inter-VM links shall use MACsec with MKA, `ara::iam` role separation and SecOC on legacy CAN FD tell-tale channels; S2S translation shall re-secure payload when byte layout changes (`secureTranslation` true). | MACsec/SecOC/TLS negative test and replay injection. | ASIL-B(D) / SEC / P1 | `HCKP`, `ECU-NW-FW`; `REQ-NW-FR-002` | [AUTOSAR AP MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-SEC-003` | Diagnostic write, actuator, partition-restart and flash services on `HCKP` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026) and `ara::iam`, standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34` and `ara::iam` denial. | ASIL-B / SEC / P1 | `HCKP`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-SEC-004` | `HCKP` shall enforce deny-by-default service and topic allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised offers, DDS participants or diagnostic activation floods. | Inject unlisted service offer and spoofed frame; verify drop and event log. | SEC / P2 | `HCKP`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [ITU-T X.1381](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-DIAG-001` | `HCKP` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over routed DoIP/UDSonIP via `ECU-NW-DIAG` and AP `ara::diag`, distinguishing `0x27` from `0x29`. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `HCKP`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [ISO 13400-2:2025 DoIP](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-HCKP-DIAG-002` | `HCKP` shall own its own Dem/EDR events (compositor hang, display or GMSL2 link loss, A2B link loss, safety VM heartbeat loss, thermal derate, DMS camera occlusion, A/B partition slot failure, unauthorised service offer) and shall not generate target-ECU DTCs on proxy paths. | Disconnect peer link; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `HCKP`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-HCKP-DIAG-003` | During `ara::vucm`/`ara::ucm` OTA campaigns, `HCKP` shall honour `0x10 0x02`, `0x28`, `0x85 02` DTC suspension, verify function groups in State Management `Verify` mode and restore `0x85 01`/`0x28 01` on timeout or rollback per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify DTC restore, rollback and RXSWIN. | ASIL-B / P1 | `HCKP`, `HPC-CENTRAL`, `ECU-SY-BOOT`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-HCKP-DIAG-004` | DIDs and Routines shall expose display and GMSL2/A2B link health, safety VM status, DMS state and partition manifest, partition health, dual-domain sync status and variant manifest, with DFC/EDR snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `HCKP`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-CFG-001` | Partition CPU/memory/DMA/GPU budgets, TSN Qbv/Qci schedules, FRER stream IDs and feature enablement shall be generated from the signed variant manifest for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `HCKP`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-HCKP-CFG-002` | `HCKP` shall load a CRC-protected static partition resource and route table with signed update and last-known-good fallback; CRC mismatch shall block activation and inhibit forwarding. | Corrupt resource or route table on bench; verify fail-safe and Dem event. | ASIL-D / P1 | `HCKP`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-HCKP-CFG-003` | SEooC safety elements (safety VM, warning overlay and DMS partition software) shall carry explicit assumptions on display-path independence, worst-case render latency and FFI budgets, integrated only with documented HARA/DFA evidence *(assumption pending OEM sign-off)*. | SEooC assumption review, partition integration audit and DFA sign-off. | ASIL-D(D) *(illustrative)* / P1 | `HCKP`, `ECU-SY-SAFE` | [ISO 26262-10:2018 SEooC](https://www.iso.org/standard/68392.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-HCKP-CFG-004` | Diagnostic logical-address map, `ara::iam` roles, security-level assignment and optional DoIP TLS on port 3496 shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `HCKP`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-IF-001` | `VehicleSpeed` display signal, `TellTaleState`, `WarningOverlayRequest`, `DmsState` and `ZoneHeartbeat` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes; 1000BASE-T1 cockpit trunk and 10000BASE-T1 backbone per IEEE 802.3bp/ch *(rate per variant)*. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `HCKP`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-IF-002` | Cockpit services, HMI state and cluster requests shall use SOME/IP and SOME/IP-SD over TSN with big-endian serialisation; DDS participants on `HPC-ADAS` are bridged only through allowlisted `ECU-NW-BGW` integration *(assumption)*. | Middleware conformance capture and service-allowlist audit. | ASIL-B / P1 | `HCKP`, `ECU-NW-BGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), [DDS Service Discovery](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_DDSServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-HCKP-IF-003` | `HCKP` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce with drift TLV and IWF quality indications and expose synchronised timestamps plus a trusted/untrusted sync-status flag to sensor fusion or HMI diagnostics. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `HCKP`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-HCKP-IF-004` | GMSL2 display/camera links and A2B audio trunks shall be supervised for link quality, synchronisation and thermal load; `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-DISP` and `ECU-IF-AMP` front-ends remain attached to `HPC-COCKPIT` bridges behind authenticated control channels. | GMSL2 display link cut, A2B link loss and HMI-state E2E corruption injection. | ASIL-B / P1 | `HCKP`, `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-DISP`, `ECU-IF-AMP`, `ECU-AD-DMS` | [AUTOSAR FO SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-HCKP-ENV-001` | `HPC-COCKPIT` power envelope shall be 35-70 W nominal with 95 W peak *(illustrative; matches matrix `PWR-LV-HPC / HPC-COCKPIT`)*; 12 V supply with cold-crank ride-through per LV 124 *(assumption)*. | Bench power measurement and electrical-load qualification. | QM / P2 | `HCKP`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| `REQ-HCKP-ENV-002` | Sleep-with-stay-alive < 0.5 W *(illustrative / assumption)* for scheduled cluster wake and PEPS attribution. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `HCKP`; `REQ-NW-ENV-002` | [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §3 |
| `REQ-HCKP-ENV-003` | `HPC-COCKPIT` hardware shall meet UN R10 EMC, ISO 16750 / LV 124 and forced-air or liquid cooling with 105 degC junction limit *(assumption)*; safety-VM supply, display direct path and clock shall be independent of QM SoC domains. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `HCKP`; `REQ-NW-ENV-003` | [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583), [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) — accessed 2026-12-26 |
| `REQ-HCKP-ENV-004` | Above calibrated case temperature *(illustrative)*, QM graphics quality, rear-seat media and audio channels shall be shed before any degradation of the ASIL-B safety VM, cluster tell-tale path or DMS warning. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `HCKP`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8; [web-evidence gap G12](../web-evidence/07-zonal-gateways-and-hpc.md) |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HCKP-001` — Three-HPC plus four-zone placement policy, CSMS/SUMS scope and variant applicability | `ATP-HCKP-001` — placement, regulatory and OTA acceptance review | **Implements**: `REQ-HCKP-CFG-001` | `DOM-SDV-001`, `DOM-SDV-003` | Review with OEM system engineering and safety assessor | **Status**: Approved |
| `SYS.1` | `SYS1-HCKP-001` — Customer-visible safety HMI, cluster tell-tales, DMS and QM infotainment functions, safety goals and FTTI for QM compositor hang, display link loss or DMS warning fault; ASIL D *(illustrative)* | `ATP-HCKP-002` — vehicle HIL acceptance of safe state, warnings and OTA | **Implements**: `SF-SDV-001` | `REQ-HCKP-SF-001` | Vehicle HIL and fault-injection campaign | **Status**: Approved |
| `HAZ` | `HAZ-HCKP-001` — HARA and DFA for QM compositor hang, display link loss or DMS warning fault, shared GPU/DMA/clock and dual-domain gPTP timebase | `STP-HCKP-001` — hazard and dependent-failure fault-injection test | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA/FTA workshop and independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-HCKP-001` — TSR and allocation to hypervisor partitions, independent safety island, AP/CP split, TSN plane A/B | `STP-HCKP-001` — system FFI, timebase skew and safe-state test | **Implements**: `REQ-HCKP-SF-002`, `REQ-HCKP-PERF-001` | `REQ-NW-SF-004` | Integration bench with four ZCU simulators | **Status**: Approved |
| `HWE` | `HWE-HCKP-001` — Dual compute SoC, lockstep safety island, ECC DDR, HSM, A/B flash, liquid or forced-air cold plate, redundant supplies | `STP-HCKP-002` — power-cut, ECC, clock and thermal fault injection | **Implements**: `REQ-HCKP-ENV-001`, `REQ-HCKP-ENV-003` | `HWE-SDV-003` | HIL electrical, EMC and thermal stress | **Status**: Approved |
| `SWE.1` | `SWE1-HCKP-001` — SSR for E2E/SecOC, time-integrity check, SEooC-FFI assumptions and Dem/EDR reporting | `ITP-HCKP-001` — software requirements integration test on target | **Implements**: `REQ-HCKP-FR-001`, `REQ-HCKP-SF-003` | `SWE1-SDV-001` | Automated target-bench tests | **Status**: Approved |
| `SWE.2` | `SWE2-HCKP-001` — Partitions, 3 primary SWCs, `ara::com`/DDS/SOME/IP service ports, scheduling and hypervisor budgets | `ITP-HCKP-002` — FFI, S2S, UCM and UDS routing integration | **Implements**: `ARCH-HCKP-001`, `REQ-HCKP-CFG-002` | `ARCH-HPC-001` | FFI stress and protocol conformance | **Status**: Approved |
| `SWE.3` | `SWE3-HCKP-001` — Runnables, state machines, dual-inverted safety state, watchdog and safe-state transitions | `UTP-HCKP-001` — module unit tests with fault injection and boundary values | **Implements**: `MOD-HCKP-001`, `REQ-HCKP-DIAG-002` | `MOD-HPC-001` | Unit harness with code coverage | **Status**: Approved |
| `SWE.4` | `SWE4-HCKP-001` — PSE51-conformant C/C++ constructs, static allocation in safety partition, MISRA/CERT guards | `UTP-HCKP-002` — static analysis, MISRA/CERT compliance, Dem checks | **Implements**: `REQ-HCKP-SF-003` | Requirement Decomposition Standard §7 | Static analysis plus unit verification | **Status**: Approved |

**Safety analysis link:** `HAZ-HCKP-001` (HARA for loss of ASIL-B safety HMI/tell-tale display, misleading warning overlay, DMS warning failure and QM-to-safety interference over shared GPU/display) feeds `SYS1-HCKP-001`, `SYS2-HCKP-001`, `SWE1-HCKP-001` and `HWE-HCKP-001`; ASIL-B(D) decomposition and SEooC-FFI independence over shared supply, clock, display link and GPU bandwidth shall be justified by DFA per [ISO 26262-9:2018 Clause 5.4.9 / Table 1](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; hardware metric targets stay at parent ASIL)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-HCKP-001` / `ATP-HCKP-002` | `DOM` / `SYS.1` | G1-G5 placement, ASIL-B safety HMI isolation, dual-domain time sync and per-partition A/B OTA, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-HCKP-001` / `STP-HCKP-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-HCKP-001` / `ITP-HCKP-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-HCKP-001` / `UTP-HCKP-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM HPC-COCKPIT placement and regulatory intent"]
    SYS1["SYS.1 HPC-COCKPIT vehicle goals and FTTI"]
    HAZ["HAZ HPC-COCKPIT HARA and DFA"]
    SYS2["SYS.2 HPC-COCKPIT TSR allocation and FFI"]
    HWE["HWE HPC-COCKPIT SoC safety island and PHYs"]
    SWE1["SWE.1 HPC-COCKPIT SSR and E2E checks"]
    SWE2["SWE.2 HPC-COCKPIT SWCs partitions and services"]
    SWE3["SWE.3 HPC-COCKPIT runnables and state machines"]
    SWE4["SWE.4 HPC-COCKPIT MISRA CERT code guards"]
    ATP["ATP-HCKP acceptance verification"]
    STP["STP-HCKP system and hardware verification"]
    ITP["ITP-HCKP software integration verification"]
    UTP["UTP-HCKP module and unit verification"]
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

Operating modes of `HPC-COCKPIT` follow the hypervisor and safety-VM state machine below. In `DEGRADED`, QM graphics quality and rear-seat media are shed or restarted while the ASIL-B safety VM keeps cluster tell-tales and warning overlays asserted on the direct display path.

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

*State-machine basis:* ISO 26262-4 safe-state concept, ISO 21448:2022 HMI usability, `REQ-HCKP-SF-002`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §9 R5.

| SWC ID | Name | CP/AP partitioning | ASIL / SEC *(illustrative)* | Primary requirements |
|---|---|---|---|---|
| `SWC-HCKP-VM-ISO` | Hypervisor, SEooC-FFI Partition Resource & Safety-VM Supervisor | Hypervisor control partition plus ASIL-B safety island agent | ASIL-B(D) supervisor *(illustrative)* / QM control | `REQ-HCKP-FR-004`, `REQ-HCKP-SF-002`, `REQ-HCKP-SF-004`, `REQ-HCKP-ENV-004` |
| `SWC-HCKP-WARN-OVERLAY` | ASIL-B Safety HMI, Cluster Tell-Tale & Warning Overlay | AUTOSAR CP/AP ASIL-B safety VM with direct GMSL2 display path independent of QM compositor | ASIL-B / P1 | `REQ-HCKP-FR-001`, `REQ-HCKP-PERF-004`, `REQ-HCKP-SF-001`, `REQ-HCKP-SF-003` |
| `SWC-HCKP-COMP-MEDIA` | QM Graphics Compositor, A2B/GMSL2 Media & HMI-State Broker | AUTOSAR AP QM guest (hardened POSIX) isolated from ASIL-B safety VM by hypervisor and IOMMU | QM / SEC | `REQ-HCKP-FR-002`, `REQ-HCKP-IF-002`, `REQ-HCKP-IF-004`, `REQ-HCKP-SEC-002` |
| `SWC-HCKP-DMS-HMI` | Driver Monitoring, Attention Warning & DMS Partition Supervisor | AUTOSAR AP ASIL-B / QM-split cabin vision partition with safety-VM warning channel | ASIL-B / P1 | `REQ-HCKP-FR-003`, `REQ-HCKP-SF-003`, `REQ-HCKP-IF-004`, `REQ-HCKP-ENV-004` |

---

## 6. Per-SWC Design

### 6.1 `SWC-HCKP-VM-ISO` — Hypervisor, SEooC-FFI Partition Resource & Safety-VM Supervisor

**Allocation & partition:** Hypervisor control partition plus ASIL-B safety island agent · **ASIL / SEC** *(illustrative)*: ASIL-B(D) supervisor *(illustrative)* / QM control · **Primary requirements:** `REQ-HCKP-FR-004`, `REQ-HCKP-SF-002`, `REQ-HCKP-SF-004`, `REQ-HCKP-ENV-004` · **Domain SWC ancestors:** `SWC-HPC-HYP-PRM`, `SWC-HPC-VM-ISO`

Owns deterministic partition creation, fixed CPU/memory/IO/DMA/GPU budgeting, IOMMU ownership, startup ordering (safety VM before QM guests), QM quarantine/restart, thermal/QM shedding and the independent safety-VM heartbeat. Carries explicit SEooC-FFI assumptions on shared GPU/display bandwidth pending OEM HARA/DFA.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    BOOT["HSM verified boot and signed partition manifest"]
    HB["Safety VM and QM guest heartbeats"]
    THERM["Case and coolant temperature"]
    ISL["Safety-island and display-path status"]
    SAFE["ECU-SY-SAFE mode digest"]
  end
  subgraph SWC["SWC-HCKP-VM-ISO Hypervisor + safety island"]
    HSM["Secure boot and manifest check"]
    BUD["CPU memory DMA GPU budgets"]
    IOM["IOMMU and DMA isolation"]
    MON["Heartbeat and safety-VM monitor"]
    DER["Thermal derate and QM shed"]
    ISO["Direct display path guard"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    PART["Partition create reset and budget commands"]
    DIRECT["Direct safety display path enable"]
    SHED["QM shedding and GPU throttle"]
    DEM["Dem events"]
  end
  BOOT --> HSM
  HSM --> BUD
  BUD --> IOM
  IOM --> PART
  HB --> MON
  ISL --> ISO
  MON -->|"QM fault"| ISO
  MON -->|"Restart QM"| PART
  THERM --> DER
  DER --> SHED
  DER -->|"Retain safety"| ISO
  SAFE --> ISO
  ISO --> DIRECT
  MON --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-SF-004`, `REQ-HCKP-ENV-004`; [web-evidence gap G9](../web-evidence/07-zonal-gateways-and-hpc.md).

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive partition heartbeat, GPU/DMA budget or thermal sample"] --> N1{Signed partition manifest and resource budget CRC OK}
  N1 -->|No| SAFE["Fail-safe: Quarantine or restart QM guest and hold direct safety display path"]
  N1 -->|Yes| N2{Safety-VM heartbeat and direct display path OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{GPU DMA and thermal headroom within calibrated limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM display takeover and non-safety media restart"]
  N3 -->|Yes| ACT["Execute bounded partition scheduling and health digest"]
  SAFE --> DEM["Report Dem DFC `U10C0-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* QM hang, DMA violation or overtemperature first sheds QM graphics, then quarantines the QM guest while the ASIL-B safety VM and direct cluster tell-tale path stay active (`REQ-HCKP-SF-001`, `REQ-HCKP-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant HSM as "HSM and secure boot"
  participant HYP as "SWC-HCKP-VM-ISO"
  participant ISL as "ASIL-B safety island"
  participant SVM as "ASIL-B safety VM"
  participant QM as "QM IVI compositor VM"
  participant DISP as "Direct cluster display path"
  participant DEM as "Dem"
  HSM->HYP: Signed partition manifest and A/B slot verification
  HYP->SVM: Launch safety VM first with direct display path
  SVM->HYP: Safety heartbeat and tell-tale surface ready
  HYP->QM: Launch QM guest with fixed CPU DMA GPU budget and IOMMU
  QM->HYP: Heartbeat and GPU usage digest
  alt QM compositor hang or GPU starvation
  HYP->QM: Quarantine and bounded restart
  HYP->DISP: Hold direct safety display path and overlay
  HYP->DEM: Report partition and display DFC
  else All partitions within budget
  HYP->ISL: Publish health digest
  end
```

*Sequence basis:* `UC-HCKP-001`, `UC-HCKP-005`, `UC-HCKP-008`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> BOOT: 12 V valid and HSM verified boot started
  BOOT --> PARTITION_START: Safety VM launched before QM guests
  PARTITION_START --> ACTIVE: Budgets IOMMU and heartbeats established
  ACTIVE --> DEGRADED: QM budget overrun or thermal derate
  ACTIVE --> SAFE_HMI: Safety VM fault or ECU-SY-SAFE tell-tale command
  DEGRADED --> SAFE_HMI: QM quarantine or debounce expiry
  SAFE_HMI --> ACTIVE: Fault cleared and direct display confirmed
  ACTIVE --> SLEEP: Stay-alive sleep policy and no active wake
```

| Aspect | Specification |
|---|---|
| Inputs | HSM secure-boot result and signed partition manifest; safety-VM and QM heartbeats; safety-island and direct display-path status; case temperature; `ECU-SY-SAFE` mode digest |
| Outputs | Partition create/reset/budget commands; direct safety display path enable; QM shedding and GPU throttle; Dem events |
| Scheduling / WCET | 10 ms supervisor tick *(illustrative)* on ASIL-B safety island; hypervisor interrupts pinned; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `SupervisorTickMs` = 10, `HbMissThreshold` = 3, `GpuBudgetPercent`, `DmaBudgetPercent`, `ThermalShedDegC` *(all illustrative)* |
| Failure modes | QM compositor hang, runaway DMA, GPU/NPU starvation, safety-VM heartbeat loss, manifest CRC mismatch, shared display-path fault, coolant loss |
| Safe state | Shed QM graphics, hold direct cluster tell-tale and warning overlay path; report Dem DFC and retain independent safety supply |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C0-68` (partition health), `U10C1-68` (safety-VM heartbeat), `U10C2-13` (thermal shutdown); `0x22` DID `0xF1C0` partition health, `0x31` RID hypervisor self-test *(illustrative)* |

### 6.2 `SWC-HCKP-WARN-OVERLAY` — ASIL-B Safety HMI, Cluster Tell-Tale & Warning Overlay

**Allocation & partition:** AUTOSAR CP/AP ASIL-B safety VM with direct GMSL2 display path independent of QM compositor · **ASIL / SEC** *(illustrative)*: ASIL-B / P1 · **Primary requirements:** `REQ-HCKP-FR-001`, `REQ-HCKP-PERF-004`, `REQ-HCKP-SF-001`, `REQ-HCKP-SF-003` · **Domain SWC ancestors:** `SWC-HPC-WARN-OVERLAY`, `ECU-IF-IC`, `ECU-IF-HUD`

Receives E2E/SecOC-protected tell-tale and warning requests from `ECU-SY-SAFE`, `HPC-ADAS` and `HPC-CENTRAL`, validates priority and plausibility, and composites ASIL-B warning overlays and cluster tell-tales directly onto the cluster/HUD display path without depending on the QM graphics compositor. Preserves direct tell-tales during OTA rollback and QM guest restart.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    SAFE["Tell-tale requests from ECU-SY-SAFE"]
    ADA["ADS takeover and MRM warning from HPC-ADAS"]
    VSTATE["Vehicle speed and mode from HPC-CENTRAL"]
    DMS["Driver attention warning"]
    TIME["Dual-domain StbM and sync status"]
  end
  subgraph SWC["SWC-HCKP-WARN-OVERLAY ASIL-B safety VM"]
    E2E["E2E and SecOC verify"]
    PRI["Warning priority arbiter"]
    PLA["Plausibility and staleness check"]
    REN["Deterministic safety overlay render"]
    DIR["Direct display path guard"]
    ACKR["Acknowledgement publisher"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    CLU["Direct cluster tell-tale and warning overlay"]
    HUD["Direct HUD safety warning"]
    ACK["Warning presentation acknowledgement"]
    DEM["Dem events"]
  end
  SAFE --> E2E
  ADA --> E2E
  VSTATE --> PLA
  DMS --> PRI
  E2E --> PRI
  PRI --> PLA
  PLA -->|Valid| REN
  PLA -->|Invalid| DEMR
  TIME --> REN
  REN --> DIR
  DIR --> CLU
  DIR --> HUD
  DIR --> ACKR
  ACKR --> ACK
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-FR-001`, `REQ-HCKP-PERF-004`, `REQ-HCKP-SF-003`.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive tell-tale or warning overlay request"] --> N1{E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Assert highest-priority default safety tell-tale on direct display path"]
  N1 -->|Yes| N2{Signal freshness, priority and plausibility OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Direct display path and sync status trusted}
  N3 -->|No| HOLD["Hold last safe state; inhibit stale or corrupted warning suppression and QM overlay takeover"]
  N3 -->|Yes| ACT["Execute deterministic cluster/HUD safety overlay and presentation acknowledgement"]
  SAFE --> DEM["Report Dem DFC `U10C3-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* A corrupted or stale warning request never suppresses an active higher-priority tell-tale; loss of direct display path asserts default safety indication and reports Dem DFC (`REQ-HCKP-FR-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant SAFE as "ECU-SY-SAFE"
  participant ADA as "HPC-ADAS"
  participant DMS as "SWC-HCKP-DMS-HMI"
  participant WARN as "SWC-HCKP-WARN-OVERLAY"
  participant DIR as "Direct cluster and HUD display path"
  participant DEM as "Dem"
  participant EDR as "ECU-SY-EDR"
  SAFE->WARN: Tell-tale request with E2E and SecOC
  ADA->WARN: ADS takeover or MRM warning
  DMS->WARN: Driver attention warning
  WARN->>WARN: Check E2E MAC freshness and priority
  WARN->DIR: Render highest-priority safety overlay
  DIR-->>WARN: Display presentation confirmation
  alt Corrupted request or display link loss
  WARN->DEM: Report warning or display DFC
  WARN->EDR: Latch warning-presentation evidence
  WARN->DIR: Assert default safety tell-tale
  else Request valid
  WARN->SAFE: Publish presentation acknowledgement
  end
```

*Sequence basis:* `UC-HCKP-002`, `REQ-HCKP-PERF-004`, ISO 15005 HMI principles.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ARMED: Direct display path and E2E keys ready
  ARMED --> ACTIVE: Tell-tale and overlay assertions enabled
  ACTIVE --> OVERRIDE: Higher-priority safety warning received
  OVERRIDE --> ACTIVE: Warning cleared and acknowledgement sent
  ACTIVE --> DEFAULT_TELLTALE: Corrupted request or display fault
  DEFAULT_TELLTALE --> ACTIVE: Fault cleared and direct path confirmed
  ACTIVE --> SLEEP: Park sleep with stay-alive wake
```

| Aspect | Specification |
|---|---|
| Inputs | E2E/SecOC-protected tell-tale requests from `ECU-SY-SAFE`, ADS warnings from `HPC-ADAS`, vehicle speed and mode from `HPC-CENTRAL`, DMS warning, dual-domain `StbM` status |
| Outputs | Direct cluster and HUD tell-tale/warning overlay; presentation acknowledgement; Dem and EDR evidence |
| Scheduling / WCET | 10 ms cyclic warning arbitration *(illustrative)*; direct display path first-frame <= 500 ms after wake and overlay <= 100 ms *(illustrative)* |
| Calibration *(illustrative)* | `WarningAssertionBudgetMs` = 100, `TellTalePriorityTable`, `StalenessTimeoutMs`, `DisplayBrightnessMin` *(all illustrative)* |
| Failure modes | Corrupted or replayed tell-tale PDU, stale warning, GMSL2 display link loss, QM compositor interference, blanked cluster |
| Safe state | Assert highest-priority or default safety tell-tale on direct display path, report Dem DFC and latch EDR evidence |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C3-68` (invalid tell-tale), `U10C4-13` (display link loss), `U10C5-68` (QM overlay interference); `0x22` DID `0xF1C2` tell-tale state, `0x31` RID display self-test *(illustrative)* |

### 6.3 `SWC-HCKP-COMP-MEDIA` — QM Graphics Compositor, A2B/GMSL2 Media & HMI-State Broker

**Allocation & partition:** AUTOSAR AP QM guest (hardened POSIX) isolated from ASIL-B safety VM by hypervisor and IOMMU · **ASIL / SEC** *(illustrative)*: QM / SEC · **Primary requirements:** `REQ-HCKP-FR-002`, `REQ-HCKP-IF-002`, `REQ-HCKP-IF-004`, `REQ-HCKP-SEC-002` · **Domain SWC ancestors:** `SWC-HPC-UCM-BROKER`, `ECU-IF-ICU`, `ECU-IF-MFM`

Composites QM IVI, navigation, media, voice, gesture and rear-seat surfaces, manages A2B audio and GMSL2 multimedia bridges, publishes canonical HMI state to `HPC-CENTRAL` over SOME/IP-SD, and stages per-partition A/B updates under `ara::vucm`. It cannot draw over or suppress the ASIL-B safety overlay.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    SOME["SOME/IP HMI and vehicle-state events"]
    MEDIA["Navigation audio voice and RSE sources"]
    LINK["A2B and GMSL2 link status"]
    IAM["ara::iam roles and service allowlist"]
    PKG["Signed per-partition OTA package"]
  end
  subgraph SWC["SWC-HCKP-COMP-MEDIA QM AP guest"]
    E2E["E2E verify"]
    IAML["ara::iam and ACL check"]
    COMP["QM graphics compositor"]
    AUD["A2B audio mixer"]
    BRK["SOME/IP HMI-state broker"]
    UCMC["ara::ucm partition staging"]
    DEMR["Dem reporter"]
  end
  subgraph OUT["Downstream ports"]
    GMSL["QM display frames and video surfaces"]
    A2B["A2B audio streams"]
    HMI["HMI state to HPC-CENTRAL"]
    UCMO["UCM progress and RXSWIN status"]
    SEC["IDS security events"]
    DEM["Dem events"]
  end
  SOME --> E2E
  E2E --> BRK
  IAM --> IAML
  IAML --> BRK
  MEDIA --> COMP
  MEDIA --> AUD
  LINK --> DEMR
  DEMR --> DEM
  COMP --> GMSL
  AUD --> A2B
  BRK --> HMI
  PKG --> UCMC
  IAML --> UCMC
  UCMC --> UCMO
  IAML -->|Denied| SEC
```

*Diagram basis:* `REQ-HCKP-FR-002`, `REQ-HCKP-IF-002`, `REQ-HCKP-SEC-002`.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive HMI command, media stream or per-partition OTA event"] --> N1{SOME/IP E2E and ara::iam role OK}
  N1 -->|No| SAFE["Fail-safe: Mute QM audio, blank QM surfaces and retain ASIL-B safety overlay"]
  N1 -->|Yes| N2{A2B/GMSL2 link quality and GPU budget OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signed OTA package and safety-VM veto clear}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM display takeover, unauthorised services and unsafe activation"]
  N3 -->|Yes| ACT["Execute QM compositor frame, A2B stream or staged A/B partition"]
  SAFE --> DEM["Report Dem DFC `U10C6-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any E2E/IAM failure, link loss or safety-VM veto mutes QM audio and blanks QM surfaces while the ASIL-B safety VM continues to present tell-tales (`REQ-HCKP-SF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CGW as "HPC-CENTRAL"
  participant QVM as "SWC-HCKP-COMP-MEDIA"
  participant SVM as "SWC-HCKP-WARN-OVERLAY"
  participant GMSL as "GMSL2 and A2B bridges"
  participant OTA as "ECU-SY-OTA"
  participant DEM as "Dem"
  CGW->QVM: SOME/IP HMI state and media command with E2E
  QVM->>QVM: ara::iam and service allowlist check
  QVM->GMSL: QM display frame and A2B audio stream
  QVM->CGW: Publish HMI state to HPC-CENTRAL
  alt QM compositor hang or link loss
  SVM->GMSL: Assert ASIL-B safety overlay on direct path
  QVM->DEM: Report compositor or display DFC
  else QM healthy
  OTA->QVM: Stage signed per-partition A/B image
  QVM->CGW: Report UCM progress and RXSWIN
  end
```

*Sequence basis:* `UC-HCKP-003`, `UC-HCKP-007`, `REQ-HCKP-DIAG-003`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: QM guest launched after safety VM
  STANDBY --> ACTIVE: GMSL2 and A2B links and SOME/IP offers active
  ACTIVE --> DEGRADED: GPU thermal derate or single link loss
  DEGRADED --> ACTIVE: Quality restored and links healthy
  ACTIVE --> QUARANTINED: Compositor hang or IAM violation
  QUARANTINED --> STANDBY: Bounded restart and signature check
  ACTIVE --> UPDATE: Signed per-partition A/B staging
  UPDATE --> ACTIVE: Verify pass or golden-slot rollback
```

| Aspect | Specification |
|---|---|
| Inputs | SOME/IP HMI and vehicle-state events; navigation/audio/voice/RSE sources; A2B/GMSL2 link status; `ara::iam` roles and service allowlist; signed per-partition OTA package |
| Outputs | QM display frames and A2B audio streams; HMI state to `HPC-CENTRAL`; UCM progress and RXSWIN status; IDS security events; Dem events |
| Scheduling / WCET | 100-1000 ms QM render cycle *(illustrative)*; PSE51-conformant POSIX guest with fixed core and GPU budget; no timing impact on ASIL-B overlay |
| Calibration *(illustrative)* | `RenderFrameBudgetMs`, `A2bMuteDebounceMs`, `GpuQualityDerateLevels`, `ServiceAllowlistVersion` *(all illustrative)* |
| Failure modes | Compositor hang, GMSL2 display link loss, A2B link loss, unauthorised SOME/IP offer, GPU starvation, A/B Verify failure |
| Safe state | Blank QM surfaces and mute QM audio; retain ASIL-B safety overlay and roll back failed partition |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C6-68` (compositor or service fault), `U10C4-13` (display link loss), `U10C7-68` (A2B link); `0x22` DID `0xF1C4` display/A2B health, `0x31` RID compositor self-test *(illustrative)* |

### 6.4 `SWC-HCKP-DMS-HMI` — Driver Monitoring, Attention Warning & DMS Partition Supervisor

**Allocation & partition:** AUTOSAR AP ASIL-B / QM-split cabin vision partition with safety-VM warning channel · **ASIL / SEC** *(illustrative)*: ASIL-B / P1 · **Primary requirements:** `REQ-HCKP-FR-003`, `REQ-HCKP-SF-003`, `REQ-HCKP-IF-004`, `REQ-HCKP-ENV-004` · **Domain SWC ancestors:** `ECU-AD-DMS`, `SWC-HPC-DMS-HMI`

Acquires GMSL2 cabin camera frames with dual-domain gPTP timestamps, detects driver presence, gaze, drowsiness and occlusion, and emits E2E/SecOC-protected ASIL-B attention warnings to `SWC-HCKP-WARN-OVERLAY` and DMS state to `HPC-ADAS`. Monitors SOTIF sensor-degradation and misleading-warning scenarios per ISO 21448:2022.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAM["GMSL2 cabin camera frames"]
    TIME["Dual-domain StbM and sync status"]
    VSTATE["Driving mode and speed from HPC-CENTRAL"]
    ADA["ADS state from HPC-ADAS"]
  end
  subgraph SWC["SWC-HCKP-DMS-HMI AP ASIL-B / QM DMS"]
    E2E["E2E and MACsec verify"]
    TI["Frame time-integrity check"]
    DET["Face gaze and drowsiness inference"]
    SOT["SOTIF degradation monitor"]
    ARB["Warning priority and debounce"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    WARN["Driver attention warning to safety overlay"]
    DMS["DMS state to HPC-ADAS"]
    SOTIF["Occlusion and degradation status"]
    DEM["Dem events"]
  end
  CAM --> TI
  TIME --> TI
  CAM --> E2E
  E2E --> DET
  TI -->|"Valid time"| DET
  TI -->|Skew| SOT
  DET --> ARB
  VSTATE --> ARB
  ADA --> ARB
  SOT --> ARB
  ARB --> WARN
  ARB --> DMS
  SOT --> SOTIF
  SOT --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-HCKP-FR-003`, `REQ-HCKP-IF-004`, ISO 21448:2022.

#### 6.4.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive cabin camera frame or driver-state update"] --> N1{GMSL2 link E2E and MACsec integrity OK}
  N1 -->|No| SAFE["Fail-safe: Assert conservative driver-attention warning and report camera degradation"]
  N1 -->|Yes| N2{Frame time-integrity and camera calibration OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Attention, occlusion and SOTIF confidence within limits}
  N3 -->|No| HOLD["Hold last safe state; inhibit suppression of warning on occlusion or invalid timebase"]
  N3 -->|Yes| ACT["Execute DMS state and E2E-protected attention warning"]
  SAFE --> DEM["Report Dem DFC `U10C8-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Camera occlusion, link loss or invalid timebase never suppresses a driver warning; a conservative attention warning is asserted through the safety overlay and reported to `HPC-ADAS` (`REQ-HCKP-FR-003`, `REQ-HCKP-SF-003`).

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CAM as "GMSL2 cabin camera"
  participant IWF as "Dual-domain IWF"
  participant DMS as "SWC-HCKP-DMS-HMI"
  participant WARN as "SWC-HCKP-WARN-OVERLAY"
  participant ADA as "HPC-ADAS"
  participant DEM as "Dem"
  CAM->DMS: GMSL2 cabin frame with ingress timestamp
  IWF->DMS: Trusted StbM timebase and quality
  DMS->>DMS: Gaze drowsiness and SOTIF confidence inference
  DMS->ADA: DMS state with E2E and SecOC
  alt Drowsiness occlusion or timebase invalid
  DMS->WARN: Conservative attention warning request
  DMS->DEM: Report DMS degradation DFC
  else Driver attentive
  DMS->WARN: Clear attention warning
  end
```

*Sequence basis:* `UC-HCKP-004`, `REQ-HCKP-FR-003`, ISO 21448:2022.

#### 6.4.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> CALIBRATING: GMSL2 link and camera calibration started
  CALIBRATING --> ACTIVE: Trusted timebase and driver presence confirmed
  ACTIVE --> WARNING: Drowsiness or attention threshold crossed
  WARNING --> ACTIVE: Driver attentive and warning cleared
  ACTIVE --> DEGRADED: Occlusion link loss or skew
  DEGRADED --> WARNING: Conservative warning asserted
  DEGRADED --> ACTIVE: Camera quality restored
```

| Aspect | Specification |
|---|---|
| Inputs | GMSL2 cabin camera frames with ingress timestamp; dual-domain `StbM` and IWF quality; driving mode/speed; ADS state |
| Outputs | E2E/SecOC-protected driver attention warning to `SWC-HCKP-WARN-OVERLAY`; DMS state to `HPC-ADAS`; SOTIF degradation status; Dem events |
| Scheduling / WCET | 20-50 ms DMS inference cycle *(illustrative)*; PSE51 partition with fixed NPU/CPU budget; warning arbitration synchronous |
| Calibration *(illustrative)* | `DrowsinessThreshold`, `GazeOffRoadMs`, `OcclusionTimeoutMs`, `DmsWarningDebounceMs` *(all illustrative)* |
| Failure modes | GMSL2 cabin link loss, camera occlusion, infrared illumination fault, timestamp skew, DNN confidence drop, misleading false-warning scenario |
| Safe state | Assert conservative driver-attention warning on the safety overlay and publish degraded DMS state to `HPC-ADAS` |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C8-68` (DMS camera or inference fault), `U10C9-68` (SOTIF degradation); `0x22` DID `0xF1C6` DMS state, `0x31` RID camera self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant OTA as "HPC-CENTRAL ECU-SY-OTA"
  participant DCM as "HPC-COCKPIT Dcm"
  participant HYP as "SWC-HCKP-VM-ISO"
  participant SVM as "SWC-HCKP-WARN-OVERLAY"
  participant QVM as "SWC-HCKP-COMP-MEDIA"
  participant ISL as "Safety island"
  OTA->>DCM: 0x10 0x02 and 0x29 Authentication
  DCM->>HYP: 0x28 disable QM comm and 0x85 02 suspend DTC
  DCM->>SVM: Hold direct cluster tell-tale path active
  OTA->>QVM: 0x34-0x37 signed QM guest A/B image
  QVM->>ISL: HSM signature and anti-rollback verification
  ISL->>SVM: Keep ASIL-B safety VM alive during staging
  alt Image or Verify fail
    ISL->>QVM: Rollback to golden QM partition
    QVM->>SVM: Confirm tell-tales still presented
    DCM->>OTA: Negative response 0x22 conditions not correct
  else Image and Verify pass
    DCM->>HYP: 0x85 01 and 0x28 01 restore, report RXSWIN
    DCM->>OTA: Confirm per-partition activation
  end
```

*Sequence basis:* `UC-HCKP-007`, `REQ-HCKP-DIAG-003`, `REQ-HCKP-SEC-001`, UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| QM compositor hang or runaway DMA | Hypervisor heartbeat, budget policing and IOMMU fault | <= 100 ms *(illustrative)* | Quarantine or restart QM guest; ASIL-B safety overlay retained | `U10C0-68` *(illustrative)* |
| GMSL2 cluster or HUD display link loss | Link quality monitor and direct display-path check | <= 100 ms *(illustrative)* | Assert default safety tell-tale on redundant display surface; report DFC | `U10C4-13` *(illustrative)* |
| Corrupted or replayed tell-tale request | E2E CRC/counter/DataID + SecOC MAC | Immediate | Ignore invalid request; keep highest-priority active tell-tale | `U10C3-68` *(illustrative)* |
| DMS camera occlusion or invalid timestamp | SOTIF confidence monitor and dual-domain IWF quality | <= 100 ms *(illustrative)* | Conservative driver attention warning; degraded DMS state to `HPC-ADAS` | `U10C8-68` *(illustrative)* |
| A2B audio link loss | A2B link supervision and mute controller | Calibrated *(illustrative)* | Mute QM audio; safety HMI unaffected | `U10C7-68` *(illustrative)* |
| Safety-VM heartbeat loss | ASIL-B safety island lockstep and heartbeat monitor | <= 100 ms *(illustrative)* | Default tell-tale on direct path; `ECU-SY-SAFE` notified; EDR latch | `U10C1-68` *(illustrative)* |
| Thermal throttle or cooling loss | Case and coolant temperature derate controller | Calibrated *(illustrative)* | Shed QM graphics quality and rear media before safety VM impact | `U10C2-13` *(illustrative)* |
| Per-partition A/B OTA Verify failure | HSM signature, anti-rollback and State Management Verify | Campaign-bounded | Rollback to golden QM image; cluster safety surface retained; RXSWIN reported | `U10C6-68` *(illustrative)* |

**Open calibration ledger:** Supervisor tick, heartbeat debounce and warning assertion latency tied to OEM ASIL-B HMI FTTI; hypervisor CPU/memory/DMA/GPU budgets and IOMMU ownership; direct cluster/HUD display-path independence verification; warning priority table and ISO 15005/15008 usability review; DMS drowsiness/occlusion thresholds and SOTIF unknown-unsafe scenario catalogue; dual-domain gPTP holdover and measured end-station recovery; Qbv/Qci schedules and FRER elimination window from measured burst profiles; forced-air versus liquid cooling duty cycle; SEooC-FFI and DFA independence evidence; MACsec/SecOC/TLS key management; HARA/TARA sign-off. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `HPC-COCKPIT` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.7 assigns D5 cockpit/IVI vECUs and `ECU-AD-DMS` to `HPC-COCKPIT`, with R5 requiring the cluster safety surface to be retained on QM guest failure or OTA rollback.
- **Standard-defined facts verified against primary sources:** Type-1 hypervisor consolidation of QNX, Linux and Android-like guests on one SoC is production reality, with ISO 26262 ASIL-D context for the safety OS and ISO/SAE 21434 process assurance, but a hypervisor alone is not a safety argument; IOMMU ownership, DMA isolation and shared GPU bandwidth require explicit FFI evidence; IEEE 802.1ASdm-2024 dual gPTP domains with hot standby, IWF and drift-tracking TLV were consolidated into IEEE 802.1AS-2025; IEEE 802.1DG-2025 defines the automotive TSN profile; AUTOSAR AP R24-11 restricts adaptive applications to POSIX PSE51 and specifies MACsec Layer 2 protection with MKA; ISO 26262-9:2018 Clause 5 Table 1 decomposes safety requirements only, not safety goals, with dependent failure analysis required; ISO 21448:2022 governs SOTIF; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN.
- **Production-reality calibration:** Public OEM HPC power figures are not published, so 35-70 W nominal / 95 W peak and 105 degC junction are *(illustrative)* / *(assumption)* to be replaced by measured SoC + GMSL2/A2B PHY power at worst-case ambient.
- **Contradiction resolved:** `HPC-COCKPIT` hosts ASIL-B tell-tales alongside QM media on one SoC, but the safety VM uses an independent supply, clock and direct display path; QM compositor failure or rollback never removes driver-visible safety information.
- **Contradiction resolved:** DDS and SOME/IP-SD are distinct middleware bindings; cockpit uses SOME/IP-SD and allowlisted `ECU-NW-BGW` bridging to ADS DDS domains, not a unified discovery protocol.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, SOTIF, DFA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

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
23. QNX for Automotive hypervisor and mixed-criticality consolidation brief — <https://qnx.software/content/dam/qnx-xwalk/pdf/industry-briefs/qnx-automotive-solutions-short.pdf> — accessed 2026-12-26.
24. Audi E3 1.2 five-HCP production architecture and HCP3 infotainment media release — <https://www.audi.com/en/media-releases/the-new-audi-e3-12-electronic-architecture-brings-vorsprung-durch-technik-to-life-15925>, <https://www.audi.com/en/media-releases/a-technological-leap-for-electric-mobility-the-premium-platform-electric-and-the-e3-12-electronic-architecture-15954> — accessed 2026-12-26.
25. ISO — ISO 15005:2017 Road vehicles — Ergonomic aspects of transportation and control systems — Dialogue management principles — <https://www.iso.org/standard/15463.html> — accessed 2026-12-26.
26. ITU-T X.1381 security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.

