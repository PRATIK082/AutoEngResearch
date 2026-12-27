# ZCU-FR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [zcu-fr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fr.md).

# ZCU-FR — Front-Right Zonal Controller / Gateway: Per-ECU V-Model Deep Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D7 — Zonal Gateways, Central HPC & Networking · **Date:** 2026-12-26
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, TARA, DFA and bench/HIL sign-off *(assumption)*.
**Canonical ID:** `ZCU-FR` · **Canonical name:** Front-Right Zonal Controller / Gateway · **Host:** `ZCU-FR` (front-right quarter bay / right A-pillar lower footwell *(assumption)*) · **SoC class:** ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, PSI5 sensor front-end, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* · **Safety:** ASIL-D zone supervisor *(illustrative)*; steering torque loop on `ECU-CH-EPS` on `SAFETY-ISLAND` · **Placement gates:** G2 (+ G4 for safety-island supervision); G1 steering/brake/HV loops stay local
**Stack:** AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP
**Input provenance:** `DERIVED` (SDV core), `USER-06`/`USER-08`/`USER-20`, `WEB-A17`, `WEB-B` (hosted function provenance), `WEB-A01..20`/`WEB-B01..30` catalogue superset · **Local-only toolchain (plain-code references):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

**Parent baselines:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [D7 web-evidence reality cross-check](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md).

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds are engineering allocations, not certified OEM values; every unsourced number is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.

---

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

## 2. Use Cases (`UC-FR-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-ZFR-001` | Authenticated wake, wake-source attribution and staged FR rail enable | PEPS/BCM, `ZCU-FR`, `ECU-NW-CGW`, `HPC-CENTRAL` | Authenticated door/passenger wake or timer *(assumption)* | Wake source attributed; `ZONE-FR-LOAD`/`ZONE-FR-PWR` sequenced; `HPC-CENTRAL` notified <= 250 ms *(illustrative)* |
| `UC-ZFR-002` | Front-right LIN master scheduling and rim actuation | `SWC-ZFR-RIM-IO`, right headlamp, FR door/seat, steering-column switches | Driver or zone control request | Deterministic 1-20 kbit/s LIN frames per LIN 2.2A; invalid response substituted by safe default |
| `UC-ZFR-003` | Heat-pump and coolant demand arbitration with eFuse supervision | `SWC-ZFR-THERM-PWR`, `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-EN-TSUP` | Cabin/battery thermal demand or overcurrent | Compressor/pump command gated by thermal budget; tripped channel isolated; safety island rail retained |
| `UC-ZFR-004` | Steering-column switch and FR radar/camera rim pre-aggregation | `SWC-ZFR-RIM-IO`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `HPC-ADAS` | 20 ms sensor cycle *(illustrative)* | E2E/SecOC-checked status routed to `ECU-CH-EPS` or `HPC-ADAS`; no steering torque authority held by `ZCU-FR` |
| `UC-ZFR-005` | Dual-domain gPTP client, TSN bridge and signal-to-service translation | `SWC-ZFR-ZGW-TSN`, `ECU-NW-TSYNC`, `ECU-NW-SW` | Scheduled 802.1Qbv window / hot-standby domain switch / SOME/IP-SD subscription | Bounded-latency forwarding; IWF skew rejection; `safeTranslation`/`secureTranslation` CP-to-AP conversion |
| `UC-ZFR-006` | Zone failure detection, isolation and plane A/B failover | `SWC-ZFR-ZGW-TSN`, safety island, `ECU-SY-SAFE` | 3 missed `ZoneHeartbeat` frames / 60 ms or primary time-domain loss *(illustrative)* | Zone degraded; FR comfort and heat-pump loads shed; `ECU-CH-EPS` local path unaffected |
| `UC-ZFR-007` | Diagnostics routing, authenticated write services and OTA staging | Tester via `ECU-NW-DIAG`, Dcm/Dem, bootloader | UDS `0x10 0x02`, `0x29` Authentication | Authenticated `0x2E`/`0x2F`/`0x31`/`0x34`-`0x37`; A/B image staging and rollback on CRC/signature failure; RXSWIN reported |
| `UC-ZFR-008` | Park sleep and partial-networking quiescence | `SWC-ZFR-THERM-PWR`, `ECU-NW-CGW`, rim nodes | Sleep timer expiry, no active wake | LIN Go-to-Sleep, CAN FD partial networking and TC10 sleep; < 0.3 W sleep *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-FR-001` | `ZFR` shall aggregate front-right CAN FD/LIN rim signals, steering-column switch status and FR corner radar / front camera rim telemetry and expose zone state as SOME/IP events via the Translation SWC; invalid PDUs shall be replaced by configured safe defaults and never forwarded. | HIL corrupt-PDU injection; verify safe-default substitution and Dem event. | ASIL-D / P1 | `ZFR`, `ECU-BD-DCM-FR`, `ECU-BD-HLD-R`, `ECU-AD-FR`; `REQ-NW-FR-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZFR-FR-002` | `ZFR` shall act as LIN master for its configured LIN 2.2A / ISO 17987 clusters (right headlamp `ECU-BD-HLD-R`, FR door `ECU-BD-DCM-FR`, passenger seat `ECU-BD-SCM-P`, heat-pump and coolant valves) using schedule tables, wake-up and Go-to-Sleep, with <= 16 nodes per cluster per LIN 2.2A. | LinSM schedule trace, bus-load and sleep conformance test. | ASIL-B(D) / P1 | `ZFR`, `ECU-BD-DCM-FR`, `ECU-BD-SCM-P`, `ECU-BD-HLD-R` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZFR-FR-003` | `SWC-ZFR-THERM-PWR` shall sequence `ZONE-FR-LOAD` and `ZONE-FR-PWR` eFuse rails, supervise heat-pump refrigerant compressor and coolant pump/valve requests from `ECU-EN-HEAT` and `ECU-EN-COOLP`, and isolate tripped channels without disabling the safety-island supply. | Bench short-circuit injection on heat-pump rail; verify isolation, retained safety rail and coolant derate handoff. | ASIL-D / P1 | `ZFR`, `ECU-EN-HEAT`, `ECU-EN-COOLP`, `ECU-EN-EFUSE`; `REQ-NW-ENV-002`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZFR-FR-004` | `ZFR` shall perform CRC-protected static route-table forwarding, FRER duplicate elimination and safe CP-to-AP signal/service translation with `safeTranslation` enabled for safety-relevant events across planes A/B. | Route-table CRC corruption and A/B frame replication test. | ASIL-D / P1 | `ZFR`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 System Template](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-PERF-001` | `ZFR` shall operate as a dual-domain gPTP client on primary GM (`ECU-NW-TSYNC` on `HPC-CENTRAL`) and secondary domain, with interworking-function quality check, drift-tracking TLV, time-integrity skew rejection and sub-microsecond class accuracy *(illustrative target)* per IEEE 802.1ASdm-2024 / 802.1AS-2025. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (fusion timebase) / P1 | `ZFR`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZFR-PERF-002` | Critical control and gPTP frames shall be forwarded inside 802.1Qbv protected windows; FR CAN FD body bus <= 45 percent at 2 Mbit/s data phase and 1000BASE-T1 backbone <= 50 percent *(illustrative)*. | Worst-case traffic-matrix load and latency capture on HIL. | ASIL-B(D) / P1 | `ZFR`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) — accessed 2026-12-26; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZFR-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `ZFR`, `HPC-CENTRAL`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZFR-PERF-004` | Emergency rail shutdown and safe-default substitution shall complete within FTTI <= 20 ms *(illustrative)*; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDSonCAN round-trip test. | ASIL-D / P1 | `ZFR`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-SF-001` | Loss of `ZCU-FR` shall not remove braking, steering, airbag, HV contactor, propulsion inhibition or pyrotechnic pedestrian-protection paths; steering torque control stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, and `ZCU-FR` only terminates steering-column switch status without torque authority. | FMEA/FTA plus HIL power-cut of `ZFR`; verify local paths intact. | ASIL-D / P1 | `ZFR`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-CH-BBW`, `ECU-SY-SAFE`, `ECU-CH-PED-PROT`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZFR-SF-002` | `ZFR` safety island shall implement lockstep / program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and drive the zone to its defined safe state on detection. | Fault injection on lockstep core, clock and inverted storage. | ASIL-D / P1 | `ZFR`; `REQ-NW-SF-002` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZFR-SF-003` | An E2E or SecOC check failure on FR wheel-speed, steering-column switch and FR corner radar/camera rim signals shall be detected before actuation or fusion forwarding; substitution by configured safe default shall be reported to Dem. | E2E CRC/counter/DataID and SecOC MAC fault injection. | ASIL-D / P1 | `ZFR`, `HPC-ADAS`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-ZFR-SF-004` | Freedom from interference shall be preserved between QM legacy/body SWCs and ASIL-D rim/gateway functions by partition separation, TSN class-A windows and firewall rules that forbid direct QM actuator assertion. | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `ZFR`; `REQ-NW-SF-004` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-SEC-001` | `ZFR` shall verify HSM-backed secure boot and signed A/B images before executing any zone SWC; a failed signature shall block activation and retain last-known-good slot. | Tamper image flash; verify boot rejection and rollback. | ASIL-B / SEC / P1 | `ZFR`, `ECU-SY-HSM`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |
| `REQ-ZFR-SEC-002` | Safety-relevant CAN FD PDUs and SOME/IP events shall use SecOC MAC and freshness counter; S2S translation shall re-secure the transport chain when payload layout changes (`secureTranslation` true). | MAC corruption and replay injection on both bus domains. | ASIL-B(D) / SEC / P1 | `ZFR`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZFR-SEC-003` | Diagnostic write, actuator and flash services on `ZFR` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026), standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34`. | ASIL-B / SEC / P1 | `ZFR`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZFR-SEC-004` | `ZFR` shall enforce deny-by-default route and service-ID allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised LIN/CAN/Ethernet frames. | Inject unlisted SOME/IP service ID and spoofed PDU; verify drop and event log. | SEC / P2 | `ZFR`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-DIAG-001` | `ZFR` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over UDSonCAN and routed DoIP/UDSonIP via `ECU-NW-DIAG`; `0x27` and `0x29` are distinct services and shall not be conflated. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `ZFR`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZFR-DIAG-002` | `ZFR` shall own its own Dem events (route CRC, E2E/SecOC, eFuse trip, heat-pump/coolant comms, heartbeat loss, dual-domain sync status, LIN bus-off) and shall not generate target-ECU DTCs on proxy paths. | Disconnect FR CAN FD branch; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `ZFR`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZFR-DIAG-003` | During OTA programming, `ZFR` shall honour `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and restore `0x85 01`/`0x28 01` on session end or timeout per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify communication and DTC restore. | ASIL-B / P1 | `ZFR`, `HPC-CENTRAL`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-ZFR-DIAG-004` | DIDs and Routines shall expose eFuse channel state, heat-pump and coolant-pump channel health and steering-column switch plausibility, TSN dual-domain sync status and variant manifest for workshop diagnostics, with DFC snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `ZFR`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-CFG-001` | LIN schedule tables, eFuse channel map, Qbv gate schedule, Qci filters and FRER stream IDs shall be generated from the signed traffic matrix for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `ZFR`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 — accessed 2026-12-26 |
| `REQ-ZFR-CFG-002` | `ZFR` shall load a CRC-protected static route table with signed update and last-known-good fallback; CRC mismatch shall inhibit forwarding. | Corrupt route table on bench; verify fail-no-forward and Dem event. | ASIL-D / P1 | `ZFR`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZFR-CFG-003` | Legacy/body software composition on `ZFR` shall be configurable per variant while inheriting the `ZFR` partition boundary and degraded-zone safe state. | Build-matrix check and FFI audit. | ASIL-B(D) / P2 | `ZFR`; `REQ-NW-CFG-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZFR-CFG-004` | Diagnostic logical-address map, security-level assignment and DoIP/TLS policy (optional TLS port 3496 per ISO 13400-2:2025) shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `ZFR`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-IF-001` | `SteeringColumnSwitch`, `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand`, `ZoneHeartbeat`, `HeatPumpStatus` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes per ISO 11898-1; LIN at 1-20 kbit/s per ISO 17987. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `ZFR`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZFR-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation with OfferService/SubscribeEvent and eventgroups; CP-to-AP translation shall use the Translation SWC above the RTE. | SOME/IP header and S2S conformance capture. | ASIL-B / P1 | `ZFR`, `ECU-NW-CGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZFR-IF-003` | `ZFR` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce and IWF quality indications and expose synchronised timestamps with a trusted/untrusted sync-status flag to rim diagnostics and security events. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `ZFR`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-ZFR-IF-004` | Steering-column switch and angle/tactile sensor status shall be acquired over LIN/CAN FD and, on safety variants, a redundant PSI5 sensor channel terminating at the safety island *(assumption)*; steering torque actuation authority remains exclusively with `ECU-CH-EPS` on `SAFETY-ISLAND`. | PSI5/LIN plausibility fault injection; verify `ECU-CH-EPS` retains torque authority and `ZCU-FR` cannot command steering. | ASIL-D / P1 | `ZFR`, `ECU-CH-EPS`, `ECU-CH-SCM-D`, `ECU-EN-HEAT` | [AUTOSAR CP R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf); [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFR-ENV-001` | `ZFR` power envelope shall be 6-10 W nominal / 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001`)*; supply interface shall withstand 12 V system electrical loads incl. load dump and discontinuities per ISO 16750-2:2023. | Bench power measurement and electrical-load qualification. | QM / P2 | `ZFR`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZFR-ENV-002` | `ZFR` parked quiescent contribution shall be < 0.3 W / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep; whole-vehicle target <= 30 mA *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZFR`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| `REQ-ZFR-ENV-003` | `ZFR` hardware shall meet UN R10 EMC and ISO 16750 / LV 124 component requirements *(variant-specific test plan pending)*; safety-island supply and consumer eFuse rails shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZFR`; `REQ-NW-ENV-003` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZFR-ENV-004` | Above calibrated board temperature *(illustrative)*, non-safety comfort and heat-pump and comfort loads shall be derated or shed before any degradation of the safety island or TSN class-A forwarding; throttle thresholds are variant calibration *(assumption)*. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `ZFR`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-ZFR-001` — Four-zone plus three-HPC superset, G1-G5 placement policy and `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZFR-001` — OEM feature policy, variant coverage and placement review | **Implements**: `REQ-ZFR-CFG-001` | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates | **Status**: Approved |
| `SYS.1` | `SYS1-ZFR-001` — Customer-visible front-right I/O, heat-pump/coolant and FR radar/camera rim supervision functions and safety goal: no single ZCU-FR fault violates G1 braking, steering, airbag, HV or pyro paths; ASIL D *(illustrative)* | `ATP-ZFR-002` — vehicle-level HIL power-cut and safety-goal validation | **Implements**: `SF-SDV-001` | `REQ-ZFR-SF-001` | HARA/FTA and vehicle HIL safety validation | **Status**: Approved |
| `HAZ` | `HAZ-ZFR-001` — HARA for loss of ZCU-FR supervision, heat-pump/coolant rail fault or steering-column switch plausibility fault and corrupted zone signals; DFA over shared supply, clock and gPTP timebase | `STP-ZFR-001` — hazard fault-injection and dependent-failure verification | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA workshop, FTA and DFA independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-ZFR-001` — TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZFR-001` — system timing and safe-state fault injection | **Implements**: `REQ-ZFR-PERF-003`, `REQ-ZFR-SF-002` | `REQ-NW-SF-002`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection | **Status**: Approved |
| `SYS.2` | `SYS2-ZFR-002` — Allocation to `ZCU-FR` host, rim LIN/CAN FD, dual TSN plane, independent safety island and G1/G4 boundaries | `STP-ZFR-002` — network topology, dual-domain failover and FFI system test | **Implements**: `REQ-ZFR-IF-001`, `REQ-ZFR-SF-004` | `REQ-NW-SF-004` | Topology audit, plane A/B failover and FFI stress test | **Status**: Approved |
| `HWE` | `HWE-ZFR-001` — Lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750 / UN R10 | `STP-ZFR-002` — hardware-in-loop electrical, EMC and fault-injection test | **Implements**: `REQ-ZFR-ENV-001`, `REQ-ZFR-ENV-003` | `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection | **Status**: Approved |
| `SWE.1` | `SWE1-ZFR-001` — SSR: E2E/SecOC checks before actuation or forwarding, safe-default substitution, Dem reporting, `safeTranslation` | `ITP-ZFR-001` — SWC integration conformance and corrupted-PDU injection | **Implements**: `REQ-ZFR-FR-001`, `REQ-ZFR-SEC-002` | `REQ-NW-IF-001` | Integration test on target with corrupted PDU/MAC injection | **Status**: Approved |
| `SWE.2` | `SWE2-ZFR-001` — Software architecture: 3 primary SWCs, RTE/VFB, CP BSW stack, partition mapping and dual-domain gPTP client | `ITP-ZFR-002` — RTE integration, scheduling and resource headroom test | **Implements**: `ARCH-ZFR-001`, `REQ-ZFR-CFG-003` | `ARCH-SDV-002` | RTE trace, WCET/CPU-load measurement, partition audit | **Status**: Approved |
| `SWE.3` | `SWE3-ZFR-001` — Module design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts ``U1002-68` / `B11E0-13`` | `UTP-ZFR-001` — module unit tests and state-transition coverage | **Implements**: `MOD-ZFR-001`, `REQ-ZFR-DIAG-002` | `MOD-SDV-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* | **Status**: Approved |
| `SWE.4` | `SWE4-ZFR-001` — Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZFR-002` — code-level unit verification and static analysis | **Implements**: `REQ-ZFR-SF-003` | Requirement Decomposition Standard §7 | Static analysis, unit fault injection and code review | **Status**: Approved |

**Safety analysis link:** `HAZ-FR-001` (HARA for loss of `ZCU-FR` zone supervision, heat-pump/coolant rail fault, steering-column switch plausibility fault and corrupted FR radar/camera rim signals) feeds `SYS1-FR-001`, `SYS2-FR-001`, `SWE1-FR-001` and `HWE-FR-001`; ASIL decomposition `D(D) + QM(D)` or `C(D) + A(D)` shall be justified by DFA independence evidence per [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; steering torque ASIL-D stays on `ECU-CH-EPS` on `SAFETY-ISLAND`)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-ZFR-001` / `ATP-ZFR-002` | `DOM` / `SYS.1` | G1-G5 placement, heat-pump/coolant power sequencing, steering-column switch supervision and independent `ECU-CH-EPS` safety path, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-ZFR-001` / `STP-ZFR-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-ZFR-001` / `ITP-ZFR-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-ZFR-001` / `UTP-ZFR-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM ZFR placement and regulatory intent"]
    SYS1["SYS.1 ZFR vehicle goals and FTTI"]
    HAZ["HAZ ZFR HARA and DFA"]
    SYS2["SYS.2 ZFR TSR allocation and FFI"]
    HWE["HWE ZFR SoC safety island and PHYs"]
    SWE1["SWE.1 ZFR SSR and E2E checks"]
    SWE2["SWE.2 ZFR SWCs partitions and services"]
    SWE3["SWE.3 ZFR runnables and state machines"]
    SWE4["SWE.4 ZFR MISRA CERT code guards"]
    ATP["ATP-ZFR acceptance verification"]
    STP["STP-ZFR system and hardware verification"]
    ITP["ITP-ZFR software integration verification"]
    UTP["UTP-ZFR module and unit verification"]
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

*V-chain basis:* ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4, ISO 26262-3/-9 HARA/DFA link and Requirement Decomposition Standard §3.

---

## 5. Operating-Mode State Machine and SWC Inventory

Operating modes of `ZCU-FR` follow the zone supervision state machine below. Transition into `SAFE_DEFAULT` de-asserts FR comfort/heat-pump consumer rails and substitutes configured safe-default rim signals; the independent safety-island supply and `ECU-CH-EPS` on `SAFETY-ISLAND` remain active throughout.

```mermaid
stateDiagram-v2
    INIT --> BOOT: Power valid and HSM secure boot passed
    BOOT --> SYNC: gPTP client locked and dual-domain quality checked
    SYNC --> ACTIVE: ZoneHeartbeat and rim schedule table active
    ACTIVE --> DEGRADED: Rim bus-off or eFuse trip or 3 heartbeat misses
    ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
    DEGRADED --> SAFE_DEFAULT: Debounce expiry or thermal derate
    SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid cycles
    ACTIVE --> PROGRAMMING: 0x10 0x02 with 0x29 Authentication
    PROGRAMMING --> ACTIVE: A/B image verified and 0x11 0x01 reset
    ACTIVE --> SLEEP: TC10 sleep request and no active wake
    SLEEP --> INIT: Authenticated wake or timer or partial-networking wake
    SAFE_DEFAULT --> INIT: Safety island reset or rail off
```

*State-machine basis:* ISO 26262-4 safe-state concept, `REQ-ZFR-SF-002`, `REQ-ZFR-DIAG-003` and [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §5.3.

| SWC ID | Name | CP/AP partitioning | ASIL / SEC *(illustrative)* | Primary requirements |
|---|---|---|---|---|
| `SWC-ZFR-RIM-IO` | Front-Right Rim I/O, LIN Master & Radar/Camera Rim Aggregation | AUTOSAR CP ASIL-D partition on zone application core, monitored by lockstep safety island | ASIL-D / SecOC | `REQ-ZFR-FR-001`, `REQ-ZFR-FR-002`, `REQ-ZFR-SF-003`, `REQ-ZFR-IF-001` |
| `SWC-ZFR-THERM-PWR` | Heat-Pump, Coolant & ZONE-FR Power / eFuse Supervisor | AUTOSAR CP ASIL-D power partition plus safety-island hardware veto | ASIL-D / P1 | `REQ-ZFR-FR-003`, `REQ-ZFR-ENV-001`, `REQ-ZFR-ENV-002`, `REQ-ZFR-ENV-004` |
| `SWC-ZFR-ZGW-TSN` | Zone Gateway, Dual-Domain gPTP Client & S2S Translation | AUTOSAR CP ASIL-D gateway partition with QM firewall and safety-island heartbeat monitor | ASIL-D / SEC | `REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`, `REQ-ZFR-PERF-003`, `REQ-ZFR-SF-004`, `REQ-ZFR-IF-003` |

---

## 6. Per-SWC Design

### 6.1 `SWC-ZFR-RIM-IO` — Front-Right Rim I/O, LIN Master & Radar/Camera Rim Aggregation

**Allocation & partition:** AUTOSAR CP ASIL-D partition on zone application core, monitored by lockstep safety island · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZFR-FR-001`, `REQ-ZFR-FR-002`, `REQ-ZFR-SF-003`, `REQ-ZFR-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates FR LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the right headlamp, FR door/seat and steering-column switches, pre-aggregates FR corner radar and front camera rim telemetry with E2E/SecOC checking, and publishes sanitised zone state to `SWC-ZFR-ZGW-TSN`. It never commands steering torque; switch status is handed to `ECU-CH-EPS` on `SAFETY-ISLAND` over an authenticated, E2E-protected channel.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    RAD["FR radar and camera rim signals"]
    SW["Steering-column switches and PSI5 status"]
  end
  subgraph SWC["SWC-ZFR-RIM-IO CP ASIL-D partition"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    DEM["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    LIN["LIN 2.2A master clusters"]
    CANOUT["CAN FD rim response"]
    PUB["Zone state to ZGW"]
    EPSOUT["Switch status to ECU-CH-EPS"]
  end
  CAN --> E2E
  SOME --> SEC
  RAD --> PL
  SW --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT -->|"Status only"| EPSOUT
  SCH --> LIN
  ACT --> PUB
```

*Diagram basis:* `REQ-ZFR-FR-001`, `REQ-ZFR-IF-001`, `REQ-ZFR-SF-003`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU, steering-column switch or radar/camera rim frame"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute configured safe-default and inhibit FR rim actuation"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signal range and steering-column plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim output and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot or authenticated CAN FD rim frame"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or plausibility check substitutes a configured safe default, reports the local Dem DFC and never forwards the invalid frame to fusion or to `ECU-CH-EPS`; steering torque authority is never asserted by `ZCU-FR` (`REQ-ZFR-SF-001`, `REQ-ZFR-SF-003`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant RIM as "SWC-ZFR-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "FR LIN slave actuator"
  participant EPS as "ECU-CH-EPS on SAFETY-ISLAND"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP DoorLockCommand and headlamp request with E2E
  ZGW->RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID and SecOC MAC
  RIM->BSW: Request LIN schedule slot
  BSW->SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response status
  BSW-->>RIM: Response timeout or checksum status
  alt Response or check invalid
  RIM->DEM: Report LIN or E2E DFC
  RIM->ZGW: Publish safe-default actuator state
  else Response valid
  RIM->EPS: Authenticated steering-column switch status only
  RIM->ZGW: Publish confirmed actuator and sensor state
  end
```

*Sequence basis:* `UC-ZFR-002`, `UC-ZFR-004`, `REQ-ZFR-SF-001`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ACTIVE: RTE init and LIN schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and no pending command
  SLEEP --> ACTIVE: LIN wake or CAN FD partial-networking wake
  SAFE_DEFAULT --> INIT: Reset or eFuse rail off
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/headlamp events via `SWC-ZFR-ZGW-TSN`; FR radar/camera and steering-column switch signals; `eFuseStatus` from `SWC-ZFR-THERM-PWR`; `StbM` dual-domain time base |
| Outputs | LIN 2.2A master headers and command frames; CAN FD rim actuator frames; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; authenticated switch-status channel to `ECU-CH-EPS` on `SAFETY-ISLAND`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s per LIN 2.2A; WCET <= 2 ms *(illustrative)*; interrupt-triggered E2E/SecOC check on reception |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `PlausibilityRateLimit` per signal, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 *(all illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; FR radar/camera rim frame loss; stuck steering-column switch; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit FR rim actuation and invalid sensor forwarding, report Dem DFC; never assert steering torque |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87` (LIN cluster no response), `U1002-68` (E2E/SecOC invalid PDU), `B10A2-2F` (steering-column switch plausibility); `0x19` ReadDTCInformation, `0x22` DID `0xF19A` LIN cluster health, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID self-test *(illustrative OEM-specific mapping)* |

#### 6.1.5 MISRA / CERT-oriented C guard (SWE.4)

```c
/* SWE.4 guard for FR rim actuation: static buffers, bounded loop, explicit E2E check.
 * MISRA C:2025 / CERT C oriented (ARR30-C, EXP05-C, MSC37-C); illustrative. */
#include <stdint.h>
#include <stdbool.h>
#include "zfr_rim_types.h"

#define ZFR_RIM_LIN_SLOTS 8U

static ZfrRimCmd_t safe_default_cmd[ZFR_RIM_LIN_SLOTS];

bool Zfr_Rim_GateCommand(const ZfrRimPdu_t *pdu, uint8_t slot,
                         ZfrRimCmd_t *out_cmd, uint32_t *dem_event)
{
    uint8_t idx;
    if ((pdu == NULL) || (out_cmd == NULL) || (dem_event == NULL) ||
        (slot >= ZFR_RIM_LIN_SLOTS)) {
        return false;
    }
    if ((pdu->e2e_crc != Zfr_Crc8(pdu->payload, pdu->length)) ||
        (pdu->alive_counter != Zfr_ExpectedCounter(slot)) ||
        (pdu->data_id != ZFR_RIM_DATA_ID)) {
        *dem_event = ZFR_DEM_E2E_INVALID_PDU;
        *out_cmd = safe_default_cmd[slot]; /* bounded, statically allocated */
        return false;
    }
    for (idx = 0U; idx < pdu->length; ++idx) {
        if (!Zfr_SignalInRange(pdu->payload[idx], slot, idx)) {
            *dem_event = ZFR_DEM_PLAUSIBILITY;
            *out_cmd = safe_default_cmd[slot];
            return false;
        }
    }
    *out_cmd = pdu->command;
    *dem_event = ZFR_DEM_NONE;
    return true;
}
```

*Code basis:* MISRA C:2025 / CERT C oriented; static allocation, bounded loop, NULL/bounds guards, explicit E2E return-code evaluation before actuation *(illustrative SWE.4 pattern)*.

### 6.2 `SWC-ZFR-THERM-PWR` — Heat-Pump, Coolant & ZONE-FR Power / eFuse Supervisor

**Allocation & partition:** AUTOSAR CP ASIL-D power partition plus safety-island hardware veto · **ASIL / SEC** *(illustrative)*: ASIL-D / P1 · **Primary requirements:** `REQ-ZFR-FR-003`, `REQ-ZFR-ENV-001`, `REQ-ZFR-ENV-002`, `REQ-ZFR-ENV-004` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`

Sequences `ZONE-FR-LOAD` and `ZONE-FR-PWR` eFuse channels on validated wake, arbitrates heat-pump compressor and coolant pump/valve requests from `ECU-EN-HEAT`/`ECU-EN-COOLP` against `ECU-EN-TSUP` thermal setpoints, supervises channel current and temperature, and isolates tripped or thermally derated channels while preserving the independent safety-island supply.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    WAKE["Authenticated wake source"]
    THERM["Thermal demand from HPC-CENTRAL and ECU-EN-TSUP"]
    EFB["eFuse current and temperature feedback"]
    ISL["Safety-island watchdog and rail veto"]
  end
  subgraph SWC["SWC-ZFR-THERM-PWR CP ASIL-D power partition"]
    SEQ["Wake and rail sequencer"]
    ARB["Heat-pump and coolant arbiter"]
    CUR["Current and thermal supervisor"]
    ISO["Channel isolation latch"]
    DER["Thermal derate controller"]
    SUP["Safety-island supply guard"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["Switched ZONE-FR-LOAD and ZONE-FR-PWR rails"]
    HP["Heat-pump and coolant command gateway"]
    STATUS["eFuseStatus and thermal status"]
    DEM["Dem events"]
  end
  WAKE --> SEQ
  THERM --> ARB
  EFB --> CUR
  SEQ --> SUP
  SUP -->|"Safety rail"| RAIL
  SEQ --> ISO
  ARB --> DER
  CUR -->|Overcurrent| ISO
  DER -->|"Thermal limit"| ISO
  ISO -->|"Consumer rails"| RAIL
  ARB --> HP
  ISO --> STATUS
  CUR --> DEM
```

*Diagram basis:* `REQ-ZFR-FR-003`, `REQ-ZFR-ENV-003`, `REQ-ZFR-ENV-004`, [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive wake event, heat-pump demand or eFuse current sample"] --> N1{Wake source authenticated and standstill or park conditions valid}
  N1 -->|No| SAFE["Fail-safe: Latch offending consumer channel off and keep safety-island supply active"]
  N1 -->|Yes| N2{Channel current and temperature within calibrated trip curve}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Thermal budget permits heat-pump and coolant demand}
  N3 -->|No| HOLD["Hold last safe state; inhibit heat-pump compressor and non-safety comfort loads"]
  N3 -->|Yes| ACT["Execute staged eFuse rail enable and thermal actuator command"]
  SAFE --> DEM["Report Dem DFC `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Overcurrent, overtemperature or safety-island veto latches only the affected consumer channel off, sheds heat-pump/comfort load and never removes safety-island supply (`REQ-ZFR-FR-003`, `REQ-ZFR-ENV-004`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant PEPS as "ECU-BD-PEPS or BCM wake"
  participant PWR as "SWC-ZFR-THERM-PWR"
  participant EFU as "Smart power switch array"
  participant TSUP as "ECU-EN-TSUP thermal arbitration"
  participant HP as "ECU-EN-HEAT and ECU-EN-COOLP"
  participant ISL as "Safety island"
  participant DEM as "Dem"
  PEPS->PWR: Authenticated wake source and attribution
  PWR->ISL: Request safety-rail enable confirmation
  ISL-->>PWR: Safety-island supply and watchdog active
  PWR->EFU: Stage ZONE-FR-LOAD then ZONE-FR-PWR enable
  TSUP->PWR: Heat-pump and coolant thermal setpoint
  PWR->HP: Gated compressor and pump command
  alt Overcurrent or overtemperature detected
  EFU->PWR: Trip status and current snapshot
  PWR->DEM: Report eFuse trip DFC and freeze-frame
  PWR->EFU: Latch consumer channel off, retain safety rail
  else Channel healthy
  PWR->ISL: Supervision heartbeat OK
  end
```

*Sequence basis:* `UC-ZFR-001`, `UC-ZFR-003`, `UC-ZFR-008`.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: PMIC powered and safety rail stable
  STANDBY --> ACTIVE: Authenticated wake and rail sequence complete
  ACTIVE --> DERATED: Board temperature threshold crossed
  ACTIVE --> TRIPPED: eFuse overcurrent or short circuit
  DERATED --> ACTIVE: Thermal recovery and confirmed setpoint
  TRIPPED --> STANDBY: Fault cleared and channel re-enable authorized
  ACTIVE --> SLEEP: Sleep timer expiry and no active demand
  SLEEP --> STANDBY: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Authenticated wake source; `ThermalDemand` from `ECU-EN-TSUP` / `HPC-CENTRAL`; eFuse current/temperature/voltage ADC feedback; safety-island watchdog and hardware veto |
| Outputs | `ZONE-FR-LOAD` and `ZONE-FR-PWR` switched rails; gated `ECU-EN-HEAT` / `ECU-EN-COOLP` commands; `eFuseStatus` and thermal derate SOME/IP events; Dem events |
| Scheduling / WCET | 5 ms current-sense cyclic runnable *(illustrative)*; hardware comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequencingMs`, `OvercurrentTripUs`, `ThermalDerateStartDegC`, `ThermalShedDegC`, `QuiescentSleepTimerMs` *(all illustrative; to be measured on selected smart switch)* |
| Failure modes | eFuse short circuit, channel overtemperature, stuck-high switch, safety-island supply fault, corrupted thermal setpoint, inrush brownout |
| Safe state | Latch tripped consumer channel off; shed heat-pump/comfort loads; retain safety-island rail and class-A TSN forwarding |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse overcurrent/open load), `B12A4-2F` (heat-pump plausibility), `U10A2-87` (coolant-pump comms); `0x22` DID `0xF1A1` eFuse channel state, `0x2E` calibration write gated by `0x29` Authentication, `0x31` RID eFuse self-test *(illustrative)* |

### 6.3 `SWC-ZFR-ZGW-TSN` — Zone Gateway, Dual-Domain gPTP Client & S2S Translation

**Allocation & partition:** AUTOSAR CP ASIL-D gateway partition with QM firewall and safety-island heartbeat monitor · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`, `REQ-ZFR-PERF-003`, `REQ-ZFR-SF-004`, `REQ-ZFR-IF-003` · **Domain SWC ancestors:** `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-ZC-HB-SUP`

Implements CRC-protected static route-table forwarding, FRER duplicate elimination, CP-to-AP Translation SWC with `safeTranslation`/`secureTranslation`, dual-domain gPTP client quality supervision (primary `ECU-NW-TSYNC` GM plus secondary domain, IWF quality and time-integrity skew rejection per IEEE 802.1ASdm-2024 / 802.1AS-2025), and `ZoneHeartbeat` emission with 3-miss / 60 ms debounce *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    RIM["Zone state from RIM-IO and THERM-PWR"]
    TSNA["TSN plane A frames and primary gPTP domain"]
    TSNB["TSN plane B frames and secondary domain"]
    SD["SOME/IP-SD offers and subscriptions"]
    CFG["Signed traffic matrix and route table"]
  end
  subgraph SWC["SWC-ZFR-ZGW-TSN CP ASIL-D gateway partition"]
    TC["Dual-domain time-integrity check"]
    STB["StbM and gPTP client"]
    RT["CRC static route table"]
    FRER["FRER replica elimination"]
    TRANS["Translation SWC S2S"]
    HBS["Heartbeat supervisor"]
    FW["Allowlist firewall"]
  end
  subgraph OUT["Downstream ports"]
    ETH["TSN plane A/B forwarding"]
    SERV["SOME/IP zone state and S2S events"]
    HB["ZoneHeartbeat to HPC-CENTRAL"]
    SYNC["StbM and sync-status to rim"]
    SEC["IDS security events"]
  end
  TSNA --> STB
  TSNB --> TC
  TC -->|"Valid domain"| STB
  TC -->|"High skew"| SEC
  CFG --> RT
  SD -->|"Offer check"| FW
  TSNA --> FRER
  TSNB --> FRER
  FRER --> RT
  RT --> FW
  FW --> TRANS
  FW -->|Denied| SEC
  RIM --> TRANS
  STB --> TRANS
  TRANS --> SERV
  TRANS --> ETH
  HBS -->|"20 ms period"| HB
  STB --> SYNC
```

*Diagram basis:* `REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`, `REQ-ZFR-IF-003` and dual-domain gPTP production pattern in [D7 web-evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive incoming TSN frame, gPTP Announce or S2S event"] --> N1{Route-table CRC and service-ID allowlist OK}
  N1 -->|No| SAFE["Fail-safe: Fail-no-forward, mark timebase untrusted and select valid secondary domain"]
  N1 -->|Yes| N2{E2E/SecOC and time-integrity skew within threshold}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Selected gPTP domain trusted and FRER sequence valid}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsafe forwarding and unsynchronised fusion updates"]
  N3 -->|Yes| ACT["Execute bounded-latency S2S event or A/B plane forwarding"]
  SAFE --> DEM["Report Dem DFC `U1003-68` / `U1006-1C` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Route CRC mismatch or unlisted service causes fail-no-forward with last-known-good table; high time-integrity skew rejects the affected time domain and disables fusion timestamps until a trusted domain is restored (`REQ-ZFR-FR-004`, `REQ-ZFR-PERF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "Secondary gPTP domain HPC"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant SW as "ECU-NW-SW TSN switch"
  participant CGW as "HPC-CENTRAL ECU-NW-CGW"
  participant IDS as "IDS mirror"
  GM1->ZGW: Primary domain Sync Follow_Up Announce
  GM2->ZGW: Secondary domain Announce and drift TLV
  ZGW->>ZGW: IWF quality check and time-integrity skew comparison
  ZGW->SW: 802.1Qbv protected window and FRER R-TAG
  ZGW->CGW: SOME/IP zone state with safeTranslation and secureTranslation
  ZGW->CGW: ZoneHeartbeat every 20 ms
  alt Primary GM loss or high skew
  ZGW->SW: Select secondary domain and mark primary untrusted
  ZGW->IDS: StbM-timestamped sync-anomaly security event
  else Both domains valid
  ZGW->CGW: Publish trusted StbM status
  end
```

*Sequence basis:* `UC-ZFR-005`, `UC-ZFR-006`, `REQ-ZFR-PERF-001`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> SYNC: Signed route table loaded and gPTP client started
  SYNC --> ACTIVE: Trusted primary or secondary time domain and heartbeat active
  ACTIVE --> HOLDOVER: Announce timeout on both domains
  ACTIVE --> DEGRADED: Plane A loss or FRER elimination gap
  HOLDOVER --> ACTIVE: Valid domain restored and skew within threshold
  DEGRADED --> ACTIVE: Plane B forwarding confirmed
  ACTIVE --> SAFE_DEFAULT: Route CRC mismatch or unlisted service
  SAFE_DEFAULT --> ACTIVE: Last-known-good table verified and clear
```

| Aspect | Specification |
|---|---|
| Inputs | Dual TSN plane A/B frames, primary and secondary 802.1AS Announce/Sync/Follow_Up with drift TLV, SOME/IP-SD offers, signed route table and Qbv/Qci/FRER configuration |
| Outputs | A/B plane forwarding, SOME/IP zone events via Translation SWC, `ZoneHeartbeat`, `StbM` and sync-status flag, IDS security events, Dem events |
| Scheduling / WCET | 10 ms heartbeat runnable and event-driven forwarding on TSN hardware schedule; gPTP event messages timestamped at PHY/MAC; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissThreshold` = 3, `TimeSkewRejectNs` *(illustrative; to be measured on target)*, `QbvGateCycleMs` <= 1, `FrerEliminationWindowUs` |
| Failure modes | Route-table CRC mismatch, FRER elimination gap, plane A/B link loss, dual-domain gPTP skew, GNSS spoof propagated from primary GM, unauthorised SOME/IP service offer |
| Safe state | Fail-no-forward, mark time untrusted, inhibit fusion timestamp use and select trusted secondary time domain; local `ECU-CH-EPS` path unaffected |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U1003-68` (route CRC), `U1006-1C` (sync status), `U1007-68` (FRER gap); `0x22` DID `0xF19C` dual-domain sync status, `0x2F` gated by `0x29` Authentication, `0x31` RID TSN loopback *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-FR Dcm"
  participant PWR as "SWC-ZFR-THERM-PWR"
  participant RIM as "SWC-ZFR-RIM-IO"
  participant ZGW as "SWC-ZFR-ZGW-TSN"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>PWR: 0x28 disable non-safety comm and verify standstill
  DCM->>ZGW: 0x85 02 suspend DTC recording
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify HSM signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZFR-007`, `REQ-ZFR-DIAG-003`, `REQ-ZFR-SEC-001`, `REQ-ZFR-SEC-003` and UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on FR radar/camera or steering-column switch | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding and non-safety rim actuation | `U1002-68` *(illustrative)* |
| LIN cluster bus-off or slave no-response | LinSM + 3-frame debounce *(illustrative)* | <= 60 ms | Safe-default actuator state; cluster isolated | `U1001-87` *(illustrative)* |
| Heat-pump or coolant eFuse overcurrent / short circuit | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Consumer channel latched off; safety rail retained | `B11E0-13` *(illustrative)* |
| Steering-column switch stuck or PSI5 plausibility fault | Dual-channel cross-check on safety island | <= 20 ms | Status marked invalid; `ECU-CH-EPS` on `SAFETY-ISLAND` holds independent steering state | `B10A2-2F` *(illustrative)* |
| Dual-inverted safety-state mismatch | Safety island hardware comparison | <= 20 ms | Zone degraded; FR comfort and heat-pump rails off | Safety-island DFC *(illustrative)* |
| Primary GM loss or dual-domain gPTP skew | IWF quality check, drift TLV and time-integrity skew threshold *(illustrative)* | Holdover + measured recovery | Reject high-skew domain; select secondary domain; fusion guarded | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-FR` supply | Safety island independent supply / other ZCU heartbeat | 3-miss / 60 ms *(illustrative)* | FR comfort off; `ECU-CH-EPS` on `SAFETY-ISLAND`, brake and HV paths unaffected | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; `ZONE-FR-LOAD`/`ZONE-FR-PWR` eFuse trip curves and heat-pump inrush sequencing; coolant-pump and compressor derate setpoints shared with `ECU-EN-TSUP`; Qbv gate-cycle and guard-band tuning from measured burst profiles; FRER elimination window; dual-domain gPTP holdover, IWF skew threshold and measured end-station recovery; heartbeat debounce and wake-latency targets; PSI5/LIN steering-column plausibility thresholds; thermal derate thresholds; quiescent-current allocation; ASIL decomposition and FFI evidence; HARA/TARA sign-off; optional DoIP TLS 3496 enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `ZCU-FR` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.2 assigns front-right I/O, heat pump, coolant and front radar/camera rim to `ZCU-FR`, while steering actuation is explicitly assigned to `ECU-CH-EPS` on `SAFETY-ISLAND`.
- **Standard-defined facts verified against primary sources:** IEEE 802.1ASdm-2024 specifies dual gPTP domains, hot standby, interworking function and drift-tracking TLV for 1 us accuracy over 100 hops, consolidated into IEEE 802.1AS-2025; IEEE 802.1DG-2025 (approved 2025-05-28, published 2025-06-06) defines the selected automotive TSN feature set; AUTOSAR CP R24-11 places S2S in a Translation SWC above the RTE with `safeTranslation`/`secureTranslation`; LIN 2.2A / ISO 17987 specifies single-master schedule tables at 1-20 kbit/s, <= 16 nodes; UN R156 01 series (in force 2026-06-04) governs SUMS and RXSWIN; ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
- **Contradiction resolved:** `ZCU-FR` aggregates FR radar/camera rim and steering-column switches, but steering torque control is never delegated to its Ethernet/LIN rim path. `ECU-CH-EPS` on `SAFETY-ISLAND` owns steering with independent supply and clock, matching `REQ-ZFR-SF-001` and the placement matrix.
- **Contradiction resolved:** `ECU-NW-TSYNC` single-GM + BMCA-only failover is upgraded to dual-domain hot standby plus IWF and time-integrity skew rejection, reflecting production 2026 gPTP deployments, while retaining holdover for both domains.
- **Production-reality calibration:** Aptiv zone-controller portfolio documents up to 20 CAN / 28 LIN channels, 2.5 Gbit/s Ethernet and smart fusing; field reports show 802.1Qbv schedules and gPTP recovery (180 ms measured versus 50 ms assumed) can overrun, so dual-plane TSN and 10GBASE-T1 remain premium/ADS variant selections rather than volume defaults.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

- **Vehicle-level failure-point handoff (`VLP-002`, `VLP-006`, `VLP-027` (P0-1 / P1-1)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), frozen-heartbeat / wrong-image detection and actuator-side cross-monitoring on `ECU-SY-SAFE` silence remain to be proven; steering torque authority stays exclusively on `ECU-CH-EPS` on `SAFETY-ISLAND` *(residual vehicle-level proof item)*.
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
21. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, <= 16 nodes, transport and network layer) — <https://www.lin-cia.org/standards> — accessed 2026-12-26.
22. Aptiv Zone Controllers portfolio (regional I/O, smart fusing, 2.5 Gbit/s Ethernet, ASIL-D) — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers> — accessed 2026-12-26.
23. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
24. Secondary field report on zonal TSN deployment and gPTP recovery — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.

