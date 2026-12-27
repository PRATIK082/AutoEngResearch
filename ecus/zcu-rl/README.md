# ZCU-RL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [zcu-rl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rl.md).

# ZCU-RL — Rear-Left Zonal Controller / Gateway: Per-ECU V-Model Deep Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D7 — Zonal Gateways, Central HPC & Networking · **Date:** 2026-12-26
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, TARA, DFA and bench/HIL sign-off *(assumption)*.
**Canonical ID:** `ZCU-RL` · **Canonical name:** Rear-Left Zonal Controller / Gateway · **Host:** `ZCU-RL` (rear-left quarter / C-pillar lower bay *(assumption)*) · **SoC class:** ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* · **Safety:** ASIL-D zone supervisor and EPB safety gateway *(illustrative)*; EPB clamp execution on `ECU-CH-EPB` hardware-isolated ASIL-D partition of `ZCU-RL` · **Placement gates:** G2 (+ G4 for EPB safety gateway); G1 brake/steer/HV loops stay local
**Stack:** AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP
**Input provenance:** `DERIVED` (SDV core), `USER-20`/`USER-40`, `WEB-A6`/`WEB-A16`, `WEB-B` (hosted function provenance), `WEB-A01..20`/`WEB-B01..30` catalogue superset · **Local-only toolchain (plain-code references):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

**Parent baselines:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [D7 web-evidence reality cross-check](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md).

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds are engineering allocations, not certified OEM values; every unsourced number is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.

---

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

## 2. Use Cases (`UC-RL-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-ZRL-001` | Authenticated wake, wake-source attribution and staged RL rail enable | PEPS/BCM, `ZCU-RL`, `ECU-NW-CGW`, `HPC-CENTRAL` | Authenticated rear door or timer wake *(assumption)* | Wake attributed; `ZONE-RL-LOAD` sequenced; `HPC-CENTRAL` notified <= 250 ms *(illustrative)* |
| `UC-ZRL-002` | Rear-left LIN master scheduling and rim actuation | `SWC-ZRL-RIM-IO`, RL door/seat, fuel pump, rear-left lighting | Driver or zone control request | Deterministic 1-20 kbit/s LIN frames per LIN 2.2A; invalid response substituted by safe default |
| `UC-ZRL-003` | Authenticated EPB gateway and local clamp hold | `SWC-ZRL-EPB-GW`, `ECU-CH-EPB`, `ECU-CH-ESC` | Park request, auto-hold or ESC safe-release request | E2E/SecOC-checked gateway command; clamp applied/held or safely released by `ECU-CH-EPB` local path |
| `UC-ZRL-004` | Suspension and rear camera rim pre-aggregation | `SWC-ZRL-EPB-GW`, `SWC-ZRL-RIM-IO`, `ECU-CH-ASUS`, `ECU-AD-CAM-R` | 20 ms sensor cycle *(illustrative)* | E2E-checked rim telemetry routed to `HPC-ADAS`; corrupted PDU never forwarded |
| `UC-ZRL-005` | Dual-domain gPTP client, TSN bridge and S2S translation | `SWC-ZRL-ZGW-TSN`, `ECU-NW-TSYNC`, `ECU-NW-SW` | Scheduled 802.1Qbv window / domain switch / SOME/IP-SD subscription | Bounded-latency forwarding; IWF skew rejection; `safeTranslation`/`secureTranslation` conversion |
| `UC-ZRL-006` | Zone failure detection, isolation and plane A/B failover | `SWC-ZRL-ZGW-TSN`, safety island, `ECU-SY-SAFE`, paired `ZCU-RR` | 3 missed `ZoneHeartbeat` frames / 60 ms or time-domain loss *(illustrative)* | RL comfort off; EPB clamp held by `ECU-CH-EPB`; paired-zone state mirror retained |
| `UC-ZRL-007` | Diagnostics routing, authenticated write services and OTA staging | Tester via `ECU-NW-DIAG`, Dcm/Dem, bootloader | UDS `0x10 0x02`, `0x29` Authentication | Authenticated `0x2E`/`0x2F`/`0x31`/`0x34`-`0x37`; A/B staging and rollback; RXSWIN reported |
| `UC-ZRL-008` | Park sleep and partial-networking quiescence | `SWC-ZRL-PWR-EFUSE`, `ECU-NW-CGW`, rim nodes | Sleep timer expiry, EPB clamp confirmed, no active wake | LIN Go-to-Sleep, CAN FD partial networking and TC10 sleep; < 0.3 W sleep *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-FR-001` | `ZRL` shall aggregate rear-left CAN FD/LIN rim signals, RL door/seat, fuel supply module, RL wheel speed, rear-left lighting and rear camera rim and expose zone state as SOME/IP events via the Translation SWC; invalid PDUs shall be replaced by configured safe defaults and never forwarded. | HIL corrupt-PDU injection; verify safe-default substitution and Dem event. | ASIL-D / P1 | `ZRL`, `ECU-BD-DCM-RL`, `ECU-BD-SCM-R`, `ECU-PT-FUEL`, `ECU-AD-CAM-R`; `REQ-NW-FR-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-002` | `ZRL` shall act as LIN master for its configured LIN 2.2A / ISO 17987 clusters (RL door `ECU-BD-DCM-RL`, rear seat `ECU-BD-SCM-R`, rear-left lighting and fuel pump `ECU-PT-FUEL`) using schedule tables, wake-up and Go-to-Sleep, with <= 16 nodes per cluster per LIN 2.2A. | LinSM schedule trace, bus-load and sleep conformance test. | ASIL-B(D) / P1 | `ZRL`, `ECU-BD-DCM-RL`, `ECU-BD-SCM-R`, `ECU-PT-FUEL` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-003` | `SWC-ZRL-EPB-GW` shall authenticate and E2E-protect EPB gateway commands targeting `ECU-CH-EPB` on its hardware-isolated ASIL-D partition of `ZCU-RL` (`G2+G4`), supervise ESC/EPB heartbeat and RL/RR wheel-speed plausibility, and never execute clamp force or release authority itself. | Corrupt EPB gateway PDU and ESC heartbeat fault injection; verify `ECU-CH-EPB` holds clamp or safe release per ESC command. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB`, `ECU-CH-ESC`, `ECU-CH-ASUS`, `ECU-AD-CAM-R`; `REQ-NW-ENV-002`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRL-FR-004` | `ZRL` shall perform CRC-protected static route-table forwarding, FRER duplicate elimination and safe CP-to-AP signal/service translation with `safeTranslation` enabled for safety-relevant events across planes A/B. | Route-table CRC corruption and A/B frame replication test. | ASIL-D / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 System Template](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-PERF-001` | `ZRL` shall operate as a dual-domain gPTP client on primary GM (`ECU-NW-TSYNC` on `HPC-CENTRAL`) and secondary domain, with interworking-function quality check, drift-tracking TLV, time-integrity skew rejection and sub-microsecond class accuracy *(illustrative target)* per IEEE 802.1ASdm-2024 / 802.1AS-2025. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (fusion timebase) / P1 | `ZRL`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZRL-PERF-002` | Critical control and gPTP frames shall be forwarded inside 802.1Qbv protected windows; RL CAN FD body bus <= 45 percent at 2 Mbit/s data phase and 1000BASE-T1 backbone <= 50 percent *(illustrative)*. | Worst-case traffic-matrix load and latency capture on HIL. | ASIL-B(D) / P1 | `ZRL`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) — accessed 2026-12-26; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRL-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRL-PERF-004` | Emergency rail shutdown and safe-default substitution shall complete within FTTI <= 20 ms *(illustrative)*; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDSonCAN round-trip test. | ASIL-D / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-SF-001` | Loss of `ZCU-RL` shall not remove braking, EPB clamp hold, steering, airbag, HV contactor or propulsion inhibition paths; `ECU-CH-EPB` holds its mechanical clamp via its local ASIL-D path, and steering torque remains on `ECU-CH-EPS` on `SAFETY-ISLAND`. | FMEA/FTA plus HIL power-cut of `ZRL`; verify local paths intact. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB` on `ZCU-RL` ASIL-D partition, `ECU-CH-BBW`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-SY-SAFE`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRL-SF-002` | `ZRL` safety island shall implement lockstep / program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and drive the zone to its defined safe state on detection. | Fault injection on lockstep core, clock and inverted storage. | ASIL-D / P1 | `ZRL`; `REQ-NW-SF-002` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRL-SF-003` | An E2E or SecOC check failure on RL wheel-speed, EPB gateway status, rear camera rim and suspension commands shall be detected before actuation or fusion forwarding; substitution by configured safe default shall be reported to Dem. | E2E CRC/counter/DataID and SecOC MAC fault injection. | ASIL-D / P1 | `ZRL`, `HPC-ADAS`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-SF-004` | Freedom from interference shall be preserved between QM legacy/body SWCs and ASIL-D rim/gateway functions by partition separation, TSN class-A windows and firewall rules that forbid direct QM actuator assertion. | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `ZRL`; `REQ-NW-SF-004` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-SEC-001` | `ZRL` shall verify HSM-backed secure boot and signed A/B images before executing any zone SWC; a failed signature shall block activation and retain last-known-good slot. | Tamper image flash; verify boot rejection and rollback. | ASIL-B / SEC / P1 | `ZRL`, `ECU-SY-HSM`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-002` | Safety-relevant CAN FD PDUs and SOME/IP events shall use SecOC MAC and freshness counter; S2S translation shall re-secure the transport chain when payload layout changes (`secureTranslation` true). | MAC corruption and replay injection on both bus domains. | ASIL-B(D) / SEC / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-003` | Diagnostic write, actuator and flash services on `ZRL` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026), standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34`. | ASIL-B / SEC / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRL-SEC-004` | `ZRL` shall enforce deny-by-default route and service-ID allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised LIN/CAN/Ethernet frames. | Inject unlisted SOME/IP service ID and spoofed PDU; verify drop and event log. | SEC / P2 | `ZRL`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-DIAG-001` | `ZRL` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over UDSonCAN and routed DoIP/UDSonIP via `ECU-NW-DIAG`; `0x27` and `0x29` are distinct services and shall not be conflated. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRL-DIAG-002` | `ZRL` shall own its own Dem events (route CRC, E2E/SecOC, eFuse trip, EPB gateway timeout, suspension comms, heartbeat loss, dual-domain sync status, LIN bus-off) and shall not generate target-ECU DTCs on proxy paths. | Disconnect RL CAN FD branch; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `ZRL`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZRL-DIAG-003` | During OTA programming, `ZRL` shall honour `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and restore `0x85 01`/`0x28 01` on session end or timeout per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify communication and DTC restore. | ASIL-B / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-ZRL-DIAG-004` | DIDs and Routines shall expose eFuse channel state, EPB gateway health, suspension damping and ride-height status, and eFuse channel state, TSN dual-domain sync status and variant manifest for workshop diagnostics, with DFC snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `ZRL`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-CFG-001` | LIN schedule tables, eFuse channel map, Qbv gate schedule, Qci filters and FRER stream IDs shall be generated from the signed traffic matrix for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `ZRL`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 — accessed 2026-12-26 |
| `REQ-ZRL-CFG-002` | `ZRL` shall load a CRC-protected static route table with signed update and last-known-good fallback; CRC mismatch shall inhibit forwarding. | Corrupt route table on bench; verify fail-no-forward and Dem event. | ASIL-D / P1 | `ZRL`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZRL-CFG-003` | Legacy/body software composition on `ZRL` shall be configurable per variant while inheriting the `ZRL` partition boundary and degraded-zone safe state. | Build-matrix check and FFI audit. | ASIL-B(D) / P2 | `ZRL`; `REQ-NW-CFG-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZRL-CFG-004` | Diagnostic logical-address map, security-level assignment and DoIP/TLS policy (optional TLS port 3496 per ISO 13400-2:2025) shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `ZRL`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand`, `EpbGatewayCommand`, `ZoneHeartbeat`, `SuspensionStatus` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes per ISO 11898-1; LIN at 1-20 kbit/s per ISO 17987. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `ZRL`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation with OfferService/SubscribeEvent and eventgroups; CP-to-AP translation shall use the Translation SWC above the RTE. | SOME/IP header and S2S conformance capture. | ASIL-B / P1 | `ZRL`, `ECU-NW-CGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRL-IF-003` | `ZRL` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce and IWF quality indications and expose synchronised timestamps with a trusted/untrusted sync-status flag to rim diagnostics and security events. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `ZRL`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-ZRL-IF-004` | EPB gateway commands shall use AUTOSAR E2E CRC/counter/DataID plus SecOC MAC with freshness on the `PWR-ZCU-RL / ZONE-RL-LOAD` channel to `ECU-CH-EPB`; EPB clamp hold or safe release is executed locally by `ECU-CH-EPB` per ESC command with paired-zone state mirror, never by `ZCU-RL` rim logic. | Replay and corruption injection on EPB gateway PDU; verify `ECU-CH-EPB` holds clamp and rejects replay. | ASIL-D / P1 | `ZRL`, `ECU-CH-EPB`, `ECU-CH-ESC`, `ECU-CH-ASUS` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR FO SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRL-ENV-001` | `ZRL` power envelope shall be 6-10 W nominal / 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001`)*; supply interface shall withstand 12 V system electrical loads incl. load dump and discontinuities per ISO 16750-2:2023. | Bench power measurement and electrical-load qualification. | QM / P2 | `ZRL`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRL-ENV-002` | `ZRL` parked quiescent contribution shall be < 0.3 W / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep; whole-vehicle target <= 30 mA *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZRL`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| `REQ-ZRL-ENV-003` | `ZRL` hardware shall meet UN R10 EMC and ISO 16750 / LV 124 component requirements *(variant-specific test plan pending)*; safety-island supply and consumer eFuse rails shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZRL`; `REQ-NW-ENV-003` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRL-ENV-004` | Above calibrated board temperature *(illustrative)*, non-safety comfort and rear comfort loads shall be derated or shed before any degradation of the safety island or TSN class-A forwarding; throttle thresholds are variant calibration *(assumption)*. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `ZRL`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-ZRL-001` — Four-zone plus three-HPC superset, G1-G5 placement policy and `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZRL-001` — OEM feature policy, variant coverage and placement review | **Implements**: `REQ-ZRL-CFG-001` | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates | **Status**: Approved |
| `SYS.1` | `SYS1-ZRL-001` — Customer-visible rear-left rim I/O, EPB and suspension safety gateway functions and safety goal: no single ZCU-RL fault violates G1 braking, steering, airbag, HV or pyro paths; ASIL D *(illustrative)* | `ATP-ZRL-002` — vehicle-level HIL power-cut and safety-goal validation | **Implements**: `SF-SDV-001` | `REQ-ZRL-SF-001` | HARA/FTA and vehicle HIL safety validation | **Status**: Approved |
| `HAZ` | `HAZ-ZRL-001` — HARA for loss of ZCU-RL supervision, EPB gateway timeout or local clamp-hold fault and corrupted zone signals; DFA over shared supply, clock and gPTP timebase | `STP-ZRL-001` — hazard fault-injection and dependent-failure verification | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA workshop, FTA and DFA independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-ZRL-001` — TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZRL-001` — system timing and safe-state fault injection | **Implements**: `REQ-ZRL-PERF-003`, `REQ-ZRL-SF-002` | `REQ-NW-SF-002`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection | **Status**: Approved |
| `SYS.2` | `SYS2-ZRL-002` — Allocation to `ZCU-RL` host, rim LIN/CAN FD, dual TSN plane, independent safety island and G1/G4 boundaries | `STP-ZRL-002` — network topology, dual-domain failover and FFI system test | **Implements**: `REQ-ZRL-IF-001`, `REQ-ZRL-SF-004` | `REQ-NW-SF-004` | Topology audit, plane A/B failover and FFI stress test | **Status**: Approved |
| `HWE` | `HWE-ZRL-001` — Lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750 / UN R10 | `STP-ZRL-002` — hardware-in-loop electrical, EMC and fault-injection test | **Implements**: `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-003` | `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection | **Status**: Approved |
| `SWE.1` | `SWE1-ZRL-001` — SSR: E2E/SecOC checks before actuation or forwarding, safe-default substitution, Dem reporting, `safeTranslation` | `ITP-ZRL-001` — SWC integration conformance and corrupted-PDU injection | **Implements**: `REQ-ZRL-FR-001`, `REQ-ZRL-SEC-002` | `REQ-NW-IF-001` | Integration test on target with corrupted PDU/MAC injection | **Status**: Approved |
| `SWE.2` | `SWE2-ZRL-001` — Software architecture: 3 primary SWCs, RTE/VFB, CP BSW stack, partition mapping and dual-domain gPTP client | `ITP-ZRL-002` — RTE integration, scheduling and resource headroom test | **Implements**: `ARCH-ZRL-001`, `REQ-ZRL-CFG-003` | `ARCH-SDV-002` | RTE trace, WCET/CPU-load measurement, partition audit | **Status**: Approved |
| `SWE.3` | `SWE3-ZRL-001` — Module design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts ``U1002-68` / `U10B1-87`` | `UTP-ZRL-001` — module unit tests and state-transition coverage | **Implements**: `MOD-ZRL-001`, `REQ-ZRL-DIAG-002` | `MOD-SDV-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* | **Status**: Approved |
| `SWE.4` | `SWE4-ZRL-001` — Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZRL-002` — code-level unit verification and static analysis | **Implements**: `REQ-ZRL-SF-003` | Requirement Decomposition Standard §7 | Static analysis, unit fault injection and code review | **Status**: Approved |

**Safety analysis link:** `HAZ-RL-001` (HARA for loss of `ZCU-RL` zone supervision, EPB gateway command corruption, unintended EPB release and corrupted RL wheel-speed signals) feeds `SYS1-RL-001`, `SYS2-RL-001`, `SWE1-RL-001` and `HWE-RL-001`; ASIL decomposition and `ECU-CH-EPB` independence over shared supply and clock shall be justified by DFA per [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; `ECU-CH-EPB` clamp execution stays on its local ASIL-D partition)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-ZRL-001` / `ATP-ZRL-002` | `DOM` / `SYS.1` | G1-G5 placement, EPB/suspension safety gateway, rear-left rim I/O and local `ECU-CH-EPB` clamp-hold path, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-ZRL-001` / `STP-ZRL-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-ZRL-001` / `ITP-ZRL-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-ZRL-001` / `UTP-ZRL-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM ZRL placement and regulatory intent"]
    SYS1["SYS.1 ZRL vehicle goals and FTTI"]
    HAZ["HAZ ZRL HARA and DFA"]
    SYS2["SYS.2 ZRL TSR allocation and FFI"]
    HWE["HWE ZRL SoC safety island and PHYs"]
    SWE1["SWE.1 ZRL SSR and E2E checks"]
    SWE2["SWE.2 ZRL SWCs partitions and services"]
    SWE3["SWE.3 ZRL runnables and state machines"]
    SWE4["SWE.4 ZRL MISRA CERT code guards"]
    ATP["ATP-ZRL acceptance verification"]
    STP["STP-ZRL system and hardware verification"]
    ITP["ITP-ZRL software integration verification"]
    UTP["UTP-ZRL module and unit verification"]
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

Operating modes of `ZCU-RL` follow the zone supervision state machine below. Transition into `SAFE_DEFAULT` de-asserts rear-left comfort rails and substitutes safe-default rim signals while `ECU-CH-EPB` retains its mechanical clamp through its self-locking spindle and the safety-island supply remains active.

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

*State-machine basis:* ISO 26262-4 safe-state concept, `REQ-ZRL-SF-001`, `REQ-ZRL-DIAG-003` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.3.

| SWC ID | Name | CP/AP partitioning | ASIL / SEC *(illustrative)* | Primary requirements |
|---|---|---|---|---|
| `SWC-ZRL-RIM-IO` | Rear-Left Rim I/O, LIN Master & Rear Camera Aggregation | AUTOSAR CP ASIL-D partition on zone application core, safety-island monitored | ASIL-D / SecOC | `REQ-ZRL-FR-001`, `REQ-ZRL-FR-002`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-001` |
| `SWC-ZRL-EPB-GW` | EPB & Suspension Safety Command Gateway | AUTOSAR CP ASIL-D safety gateway partition, FFI-isolated from comfort rim SWCs and paired with `ECU-CH-EPB` local ASIL-D partition | ASIL-D / SecOC | `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-004` |
| `SWC-ZRL-PWR-EFUSE` | ZONE-RL Power Distribution / eFuse & Sleep-Wake Supervision | AUTOSAR CP ASIL-D power partition plus safety-island hardware veto | ASIL-D / P1 | `REQ-ZRL-FR-003`, `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-002`, `REQ-ZRL-ENV-004` |
| `SWC-ZRL-ZGW-TSN` | Zone Gateway, Dual-Domain gPTP Client & S2S Translation | AUTOSAR CP ASIL-D gateway partition with QM firewall and safety-island heartbeat monitor | ASIL-D / SEC | `REQ-ZRL-FR-004`, `REQ-ZRL-PERF-001`, `REQ-ZRL-PERF-003`, `REQ-ZRL-SF-004`, `REQ-ZRL-IF-003` |

---

## 6. Per-SWC Design

### 6.1 `SWC-ZRL-RIM-IO` — Rear-Left Rim I/O, LIN Master & Rear Camera Aggregation

**Allocation & partition:** AUTOSAR CP ASIL-D partition on zone application core, safety-island monitored · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZRL-FR-001`, `REQ-ZRL-FR-002`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates rear-left LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the RL door/seat, fuel supply and rear-left lighting, and pre-aggregates rear camera and RL wheel-speed telemetry with E2E/SecOC validation before publishing zone state to `SWC-ZRL-ZGW-TSN`.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    CAM["Rear camera and RL wheel speed"]
    FUEL["Fuel pump and seat feedback"]
  end
  subgraph SWC["SWC-ZRL-RIM-IO CP ASIL-D partition"]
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
    EPBG["Wheel-speed and door status to EPB gateway"]
  end
  CAN --> E2E
  SOME --> SEC
  CAM --> PL
  FUEL --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT --> EPBG
  SCH --> LIN
  ACT --> PUB
```

*Diagram basis:* `REQ-ZRL-FR-001`, `REQ-ZRL-IF-001`, `REQ-ZRL-SF-003`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU or rear camera and wheel-speed frame"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute configured safe-default and inhibit RL rim actuation"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signal range and anti-pinch plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim output and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot or authenticated CAN FD rim frame"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or plausibility check substitutes a configured safe default, reports the local Dem DFC and never forwards invalid wheel-speed or camera data (`REQ-ZRL-SF-003`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZRL-ZGW-TSN"
  participant RIM as "SWC-ZRL-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "RL LIN slave actuator"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP DoorLockCommand and rear lighting request with E2E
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
  RIM->ZGW: Publish confirmed actuator and wheel-speed state
  end
```

*Sequence basis:* `UC-ZRL-002`, `UC-ZRL-004`.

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
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/lighting events; rear camera and RL wheel-speed signals; `eFuseStatus`; `StbM` dual-domain time base |
| Outputs | LIN 2.2A master frames; CAN FD rim actuator frames; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; wheel-speed and door status to `SWC-ZRL-EPB-GW`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `AntiPinchForceLimit`, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 *(illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; stuck latch feedback; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit RL rim actuation, report Dem DFC; never forward invalid wheel-speed or camera telemetry |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87`, `U1002-68`, `B20A1-2F` (RL latch plausibility); `0x19`, `0x22` DID `0xF19A`, `0x2F` gated by `0x29` Authentication, `0x31` RID self-test *(illustrative)* |

### 6.2 `SWC-ZRL-EPB-GW` — EPB & Suspension Safety Command Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D safety gateway partition, FFI-isolated from comfort rim SWCs and paired with `ECU-CH-EPB` local ASIL-D partition · **ASIL / SEC** *(illustrative)*: ASIL-D / SecOC · **Primary requirements:** `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`, `REQ-ZRL-SF-003`, `REQ-ZRL-IF-004` · **Domain SWC ancestors:** `SWC-ZC-HB-SUP`, `SWC-CH-EPB-CTRL` gateway ancestor

Authenticates and E2E-protects EPB gateway commands and ESC/EPB heartbeat supervision for `ECU-CH-EPB` on its hardware-isolated ASIL-D partition of `ZCU-RL` (`G2+G4`), cross-checks RL/RR wheel-speed plausibility, and relays suspension damping/ride-height requests to `ECU-CH-ASUS`/`ECU-CH-CDC`/`ECU-CH-SCM`. It never computes clamp force or asserts release authority: `ECU-CH-EPB` executes clamp hold or safe release locally per ESC command, with paired-zone state mirror.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    ESC["ESC and HPC-CENTRAL park or release request"]
    WSS["RL and RR wheel-speed signals"]
    EPBFB["ECU-CH-EPB clamp and heartbeat feedback"]
    SUSP["Suspension demand from dynamics"]
  end
  subgraph SWC["SWC-ZRL-EPB-GW CP ASIL-D safety gateway"]
    E2E["E2E inverse transformer"]
    SEC["SecOC MAC verify"]
    HB["ESC and EPB heartbeat supervisor"]
    WSP["Wheel-speed plausibility"]
    ARB["Command authority arbiter"]
    SAFE["Hold-clamp safe state"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    EPB["Authenticated EPB gateway command"]
    SUSPOUT["Suspension actuator gateway"]
    PUB["EPB and suspension status to ZGW"]
    DEM["Dem events"]
  end
  ESC --> E2E
  E2E --> SEC
  SEC -->|Valid| ARB
  SEC -->|Invalid| SAFE
  WSS --> WSP
  EPBFB --> HB
  WSP --> ARB
  HB --> ARB
  ARB --> EPB
  ARB --> SUSPOUT
  SAFE -->|"Hold request only"| EPB
  SAFE --> DEMR
  DEMR --> DEM
  ARB --> PUB
```

*Diagram basis:* `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`, `REQ-ZRL-IF-004` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.3.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive park, auto-hold or ESC safe-release request"] --> N1{E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Request local EPB hold via ECU-CH-EPB and inhibit release command"]
  N1 -->|Yes| N2{ESC and EPB heartbeat within debounce and no replay}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{RL/RR wheel-speed and standstill plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit unauthenticated EPB release and suspension commands"]
  N3 -->|Yes| ACT["Execute authenticated EPB gateway command and suspension relay"]
  SAFE --> DEM["Report Dem DFC `U10B1-87` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any authentication, freshness or plausibility fault withholds release authority and requests local clamp hold by `ECU-CH-EPB`; `ZCU-RL` never bypasses the local EPB path (`REQ-ZRL-FR-003`, `REQ-ZRL-SF-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant ESC as "ECU-CH-ESC"
  participant GW as "SWC-ZRL-EPB-GW"
  participant EPB as "ECU-CH-EPB ASIL-D partition"
  participant WSS as "RL and RR wheel-speed"
  participant DEM as "Dem"
  participant MIR as "Paired ZCU-RR state mirror"
  ESC->GW: Park hold or safe release request with E2E and SecOC
  WSS->GW: RL and RR wheel-speed frames
  GW->>GW: Check MAC freshness and standstill plausibility
  GW->EPB: Authenticated gateway command, no clamp-force authority
  EPB-->>GW: Clamp applied or held status and heartbeat
  GW->MIR: Mirrored EPB state for degraded-zone failover
  alt Gateway or heartbeat fault
  GW->DEM: Report EPB gateway DFC
  GW->EPB: Inhibit release, request local hold
  else Command valid
  GW->ESC: Confirm clamp status
  end
```

*Sequence basis:* `UC-ZRL-003`, `REQ-ZRL-FR-003`, D7 domain §9 R1/R2.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ARMED: E2E keys and EPB heartbeat established
  ARMED --> ACTIVE: Authenticated gateway command authority active
  ACTIVE --> HOLD_REQUEST: Heartbeat loss or plausibility fault
  ACTIVE --> DEGRADED: Suspension gateway timeout
  HOLD_REQUEST --> ACTIVE: Fault cleared and 5 valid cycles
  DEGRADED --> HOLD_REQUEST: Debounce expiry
  ACTIVE --> SAFE_DEFAULT: MAC or E2E failure
  SAFE_DEFAULT --> INIT: Reset or safety rail off
```

| Aspect | Specification |
|---|---|
| Inputs | ESC and `HPC-CENTRAL` park/release requests (E2E + SecOC); RL/RR wheel-speed signals; `ECU-CH-EPB` clamp/heartbeat feedback; suspension demand |
| Outputs | Authenticated EPB gateway command (no clamp-force authority); suspension actuator relay; EPB/suspension status to `SWC-ZRL-ZGW-TSN`; paired-zone state mirror; Dem events |
| Scheduling / WCET | 10 ms cyclic safety runnable *(illustrative)* on ASIL-D safety gateway partition; hardware watchdog and lockstep supervision; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `EpbHeartbeatPeriodMs` = 20, `EpbMissThreshold` = 3, `StandstillThresholdKmh` = 0.5 *(illustrative)*, `SuspensionTimeoutMs` = 100 |
| Failure modes | EPB gateway E2E/SecOC failure, replayed release command, ESC heartbeat loss, wheel-speed disagreement, suspension bus-off |
| Safe state | Withhold release authority; `ECU-CH-EPB` holds mechanical clamp via self-locking spindle; report Dem DFC and mirror state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10B1-87` (EPB gateway timeout), `U1002-68` (E2E/SecOC invalid PDU), `C10B2-2F` (wheel-speed plausibility); `0x22` DID `0xF1B0` EPB gateway health, `0x2F` gated by `0x29` Authentication, `0x31` RID gateway self-test *(illustrative)* |

### 6.3 `SWC-ZRL-PWR-EFUSE` — ZONE-RL Power Distribution / eFuse & Sleep-Wake Supervision

**Allocation & partition:** AUTOSAR CP ASIL-D power partition plus safety-island hardware veto · **ASIL / SEC** *(illustrative)*: ASIL-D / P1 · **Primary requirements:** `REQ-ZRL-FR-003`, `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-002`, `REQ-ZRL-ENV-004` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`

Sequences `ZONE-RL-LOAD` eFuse channels on validated wake, supervises current and temperature per channel, isolates tripped comfort rails and enforces TC10/CAN FD partial-networking/LIN sleep without removing the safety-island or `ECU-CH-EPB` supply.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    WAKE["Authenticated wake source"]
    EFB["eFuse current and temperature feedback"]
    ISL["Safety-island watchdog and rail veto"]
    EPB["EPB clamp-confirmed sleep gate"]
  end
  subgraph SWC["SWC-ZRL-PWR-EFUSE CP ASIL-D power partition"]
    SEQ["Wake and rail sequencer"]
    CUR["Current and thermal supervisor"]
    ISO["Channel isolation latch"]
    SLP["Sleep and partial-networking controller"]
    SUP["Safety-island supply guard"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["Switched ZONE-RL-LOAD rails"]
    STATUS["eFuseStatus and sleep status"]
    DEM["Dem events"]
  end
  WAKE --> SEQ
  EPB --> SLP
  EFB --> CUR
  SEQ --> SUP
  SUP -->|"Safety rail"| RAIL
  SEQ --> ISO
  CUR -->|Overcurrent| ISO
  ISO -->|"Consumer rails"| RAIL
  ISO --> STATUS
  SLP -->|"Sleep gate"| RAIL
  CUR --> DEM
```

*Diagram basis:* `REQ-ZRL-ENV-001`, `REQ-ZRL-ENV-002`, `REQ-ZRL-ENV-004`; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive wake event, sleep timer or eFuse current sample"] --> N1{Wake source authenticated and EPB clamp state confirmed}
  N1 -->|No| SAFE["Fail-safe: Latch offending comfort channel off and retain safety and EPB rails"]
  N1 -->|Yes| N2{Channel current and temperature within calibrated trip curve}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{No pending safety or diagnostic wake request}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety consumer rails and premature sleep"]
  N3 -->|Yes| ACT["Execute staged eFuse rail enable or controlled sleep entry"]
  SAFE --> DEM["Report Dem DFC `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Overcurrent or thermal trip latches only the affected consumer channel off; the safety-island and `ECU-CH-EPB` supply remain active (`REQ-ZRL-FR-003`, `REQ-ZRL-ENV-004`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant PEPS as "ECU-BD-PEPS or BCM wake"
  participant PWR as "SWC-ZRL-PWR-EFUSE"
  participant EFU as "Smart power switch array"
  participant EPB as "ECU-CH-EPB"
  participant ISL as "Safety island"
  participant DEM as "Dem"
  PEPS->PWR: Authenticated wake source and attribution
  PWR->EPB: Query clamp and safety rail status
  EPB-->>PWR: Clamp hold confirmed
  PWR->ISL: Request safety-rail enable confirmation
  PWR->EFU: Stage ZONE-RL-LOAD consumer enable
  alt Overcurrent or overtemperature detected
  EFU->PWR: Trip status and current snapshot
  PWR->DEM: Report eFuse trip DFC and freeze-frame
  PWR->EFU: Latch consumer channel off, retain safety rail
  else Channel healthy
  PWR->ISL: Supervision heartbeat OK
  end
```

*Sequence basis:* `UC-ZRL-001`, `UC-ZRL-008`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: PMIC powered and safety rail stable
  STANDBY --> ACTIVE: Authenticated wake and rail sequence complete
  ACTIVE --> TRIPPED: eFuse overcurrent or short circuit
  ACTIVE --> SLEEP: Sleep timer expiry and EPB clamp confirmed
  TRIPPED --> STANDBY: Fault cleared and channel re-enable authorized
  SLEEP --> STANDBY: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Authenticated wake source; eFuse current/temperature/voltage ADC feedback; safety-island watchdog and hardware veto; EPB clamp-confirmed sleep gate |
| Outputs | `ZONE-RL-LOAD` switched rails; `eFuseStatus` and sleep status SOME/IP events; Dem events |
| Scheduling / WCET | 5 ms current-sense cyclic runnable *(illustrative)*; hardware comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequencingMs`, `OvercurrentTripUs`, `QuiescentSleepTimerMs`, `WakeSourceMask` *(all illustrative)* |
| Failure modes | eFuse short circuit, channel overtemperature, stuck-high switch, safety-island supply fault, inrush brownout |
| Safe state | Latch tripped consumer channel off; retain safety-island and `ECU-CH-EPB` rails; block sleep until fault cleared |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse overcurrent/open load), `B20A4-13` (rail stuck high); `0x22` DID `0xF1A1`, `0x2E` gated by `0x29` Authentication, `0x31` RID eFuse self-test *(illustrative)* |

### 6.4 `SWC-ZRL-ZGW-TSN` — Zone Gateway, Dual-Domain gPTP Client & S2S Translation

**Allocation & partition:** AUTOSAR CP ASIL-D gateway partition with QM firewall and safety-island heartbeat monitor · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZRL-FR-004`, `REQ-ZRL-PERF-001`, `REQ-ZRL-PERF-003`, `REQ-ZRL-SF-004`, `REQ-ZRL-IF-003` · **Domain SWC ancestors:** `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-ZC-HB-SUP`

Implements CRC-protected static route-table forwarding, FRER duplicate elimination, CP-to-AP Translation SWC with `safeTranslation`/`secureTranslation`, dual-domain gPTP client quality supervision (IEEE 802.1ASdm-2024 / 802.1AS-2025) and `ZoneHeartbeat` emission with 3-miss / 60 ms debounce *(illustrative)*.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    RIM["Zone state from RIM-IO, EPB-GW and PWR-EFUSE"]
    TSNA["TSN plane A frames and primary gPTP domain"]
    TSNB["TSN plane B frames and secondary domain"]
    SD["SOME/IP-SD offers"]
    CFG["Signed traffic matrix and route table"]
  end
  subgraph SWC["SWC-ZRL-ZGW-TSN CP ASIL-D gateway partition"]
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
    SYNC["StbM and sync-status"]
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

*Diagram basis:* `REQ-ZRL-FR-004`, `REQ-ZRL-PERF-001`, `REQ-ZRL-IF-003`.

#### 6.4.2 Decision flowchart with explicit fail-safe branch (SWE.3)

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

*Fail-safe rule:* Route CRC mismatch or unlisted service causes fail-no-forward with last-known-good table; high time-integrity skew rejects the affected domain until a trusted domain is restored.

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "Secondary gPTP domain HPC"
  participant ZGW as "SWC-ZRL-ZGW-TSN"
  participant SW as "ECU-NW-SW TSN switch"
  participant CGW as "HPC-CENTRAL ECU-NW-CGW"
  participant IDS as "IDS mirror"
  GM1->ZGW: Primary domain Sync Follow_Up Announce
  GM2->ZGW: Secondary domain Announce and drift TLV
  ZGW->>ZGW: IWF quality check and skew comparison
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

*Sequence basis:* `UC-ZRL-005`, `UC-ZRL-006`, `REQ-ZRL-PERF-001`.

#### 6.4.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> SYNC: Signed route table loaded and gPTP client started
  SYNC --> ACTIVE: Trusted time domain and heartbeat active
  ACTIVE --> HOLDOVER: Announce timeout on both domains
  ACTIVE --> DEGRADED: Plane A loss or FRER elimination gap
  HOLDOVER --> ACTIVE: Valid domain restored and skew within threshold
  DEGRADED --> ACTIVE: Plane B forwarding confirmed
  ACTIVE --> SAFE_DEFAULT: Route CRC mismatch or unlisted service
  SAFE_DEFAULT --> ACTIVE: Last-known-good table verified and clear
```

| Aspect | Specification |
|---|---|
| Inputs | Dual TSN plane A/B frames, primary and secondary 802.1AS Announce/Sync/Follow_Up with drift TLV, SOME/IP-SD offers, signed route table |
| Outputs | A/B plane forwarding, SOME/IP zone events via Translation SWC, `ZoneHeartbeat`, `StbM` sync status, IDS security events, Dem events |
| Scheduling / WCET | 10 ms heartbeat runnable and event-driven TSN forwarding; gPTP event messages PHY/MAC timestamped; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissThreshold` = 3, `TimeSkewRejectNs` *(illustrative)*, `QbvGateCycleMs` <= 1, `FrerEliminationWindowUs` |
| Failure modes | Route-table CRC mismatch, FRER elimination gap, plane A/B link loss, dual-domain gPTP skew, unauthorised service offer |
| Safe state | Fail-no-forward, mark time untrusted and select trusted secondary domain; `ECU-CH-EPB` local path unaffected |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U1003-68`, `U1006-1C`, `U1007-68`; `0x22` DID `0xF19C`, `0x31` RID TSN loopback *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-RL Dcm"
  participant PWR as "SWC-ZRL-PWR-EFUSE"
  participant EPBG as "SWC-ZRL-EPB-GW"
  participant ZGW as "SWC-ZRL-ZGW-TSN"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>PWR: 0x28 disable non-safety comm and verify standstill
  DCM->>ZGW: 0x85 02 suspend DTC recording
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify HSM signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot and retain EPB clamp
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>EPBG: Confirm EPB heartbeat and paired-zone state mirror
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZRL-007`, `REQ-ZRL-DIAG-003`, `REQ-ZRL-SEC-001`, `REQ-ZRL-SEC-003` and UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on RL wheel-speed or rear camera rim | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding | `U1002-68` *(illustrative)* |
| EPB gateway timeout or replayed release request | SecOC freshness, ESC/EPB heartbeat and wheel-speed plausibility | <= 20 ms | Withhold release; `ECU-CH-EPB` holds mechanical clamp | `U10B1-87` *(illustrative)* |
| LIN cluster bus-off or slave no-response | LinSM + 3-frame debounce *(illustrative)* | <= 60 ms | Safe-default actuator state; cluster isolated | `U1001-87` *(illustrative)* |
| eFuse overcurrent / short circuit | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Consumer channel latched off; safety and EPB rails retained | `B11E0-13` *(illustrative)* |
| Dual-inverted safety-state mismatch | Safety island hardware comparison | <= 20 ms | Zone degraded; RL comfort rails off; EPB clamp held | Safety-island DFC *(illustrative)* |
| Primary GM loss or dual-domain gPTP skew | IWF quality check and time-integrity skew threshold | Holdover + measured recovery | Reject high-skew domain; select secondary domain | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-RL` supply | Safety island independent supply / paired `ZCU-RR` heartbeat | 3-miss / 60 ms *(illustrative)* | RL comfort off; `ECU-CH-EPB` clamp held; brake/steer/HV unaffected | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; `ZONE-RL-LOAD` eFuse trip curves; EPB heartbeat debounce, standstill threshold and paired-zone mirror latency with `ECU-CH-EPB`; suspension damping/ride-height timeout; Qbv gate-cycle and guard-band tuning from measured burst profiles; FRER elimination window; dual-domain gPTP holdover, IWF skew threshold and measured recovery; wake-latency targets; thermal derate thresholds; quiescent-current allocation; ASIL decomposition, `ECU-CH-EPB` independence and FFI evidence; HARA/TARA sign-off; optional DoIP TLS 3496 enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `ZCU-RL` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.3 assigns rear-left I/O, EPB local gateway, suspension and rear-left door/seat to `ZCU-RL`, with `ECU-CH-EPB` on a hardware-isolated ASIL-D partition (`G2+G4`).
- **Standard-defined facts verified against primary sources:** AUTOSAR CP R24-11 E2E Transformer return codes must be evaluated by the receiving SWC and S2S recalculates CRC/MAC when payload byte order changes (`safeTranslation`, `secureTranslation`); IEEE 802.1ASdm-2024 / 802.1AS-2025 define dual-domain hot standby, IWF and drift-tracking TLV; IEEE 802.1DG-2025 defines the automotive TSN profile; ISO 26262-9:2018 Clause 5 decomposes safety requirements only, not safety goals, with DFA required for independence; UN R156 01 series (in force 2026-06-04) governs SUMS and RXSWIN; ISO 14229-1:2026 distinguishes `0x27` and `0x29`.
- **Contradiction resolved:** `ZCU-RL` is both an EPB safety gateway and a comfort rim controller, but EPB clamp force and release authority are never delegated to its rim SWCs. `ECU-CH-EPB` executes hold or safe release locally, matching `REQ-ZRL-FR-003`, `REQ-ZRL-SF-001` and matrix §4.3.
- **Contradiction resolved:** `ECU-NW-TSYNC` single-GM + BMCA-only failover is upgraded to dual-domain hot standby plus IWF and time-integrity skew rejection, consistent with 2026 production gPTP practice.
- **Production-reality calibration:** Aptiv zone-controller portfolio confirms high-channel LIN/CAN rim consolidation, smart fusing and ASIL-D capability; field reports show Qbv schedules and gPTP recovery can overrun, so dual-plane TSN remains a premium/ADS variant selection.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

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
21. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, <= 16 nodes) — <https://www.lin-cia.org/standards> — accessed 2026-12-26.
22. Aptiv Zone Controllers portfolio (regional I/O, smart fusing, 2.5 Gbit/s Ethernet, ASIL-D) — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers> — accessed 2026-12-26.
23. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
24. Secondary field report on zonal TSN deployment and gPTP recovery — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.

