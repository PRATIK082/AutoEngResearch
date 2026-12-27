# ZCU-RR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [zcu-rr.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-rr.md).

# ZCU-RR — Rear-Right Zonal Controller / Gateway: Per-ECU V-Model Deep Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D7 — Zonal Gateways, Central HPC & Networking · **Date:** 2026-12-26
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, TARA, DFA and bench/HIL sign-off *(assumption)*.
**Canonical ID:** `ZCU-RR` · **Canonical name:** Rear-Right Zonal Controller / Gateway · **Host:** `ZCU-RR` (rear-right quarter / charge-port adjacent bay *(assumption)*) · **SoC class:** ASIL-D capable zone application processor with lockstep safety island, HSM, TSN Ethernet MAC, >=2 CAN FD, >=4 LIN, A2B audio bus interface, hardwired dual-channel HVIL gate, SPI/I2C eFuse interface; paired with smart power switch array + PMIC + TC10 PHY *(illustrative; catalogue S32G / S32Z + AURIX safety island class)* · **Safety:** ASIL-D zone supervisor and charge-port HVIL gate supervisor *(illustrative)*; contactor execution on `ECU-PT-HV-JB` local path · **Placement gates:** G2 (+ G4 for charge-port HVIL gateway); G1 brake/steer/HV contactor loops stay local
**Stack:** AUTOSAR CP R24-11: RTE, COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Transformer + Translation SWC, SOME/IP-SD, StbM, Dcm/Dem, BswM, WdgM; A2B audio transport; IEEE 802.1ASdm-2024 / 802.1AS-2025 dual-domain gPTP client, 802.1Qbv, 802.1Qci, 802.1CB FRER; UDS ISO 14229-1:2026, ISO-TP
**Input provenance:** `DERIVED` (SDV core), `USER-50`/`USER-52`, `WEB-A16`/`WEB-A19`, `WEB-B` (hosted function provenance), `WEB-A01..20`/`WEB-B01..30` catalogue superset · **Local-only toolchain (plain-code references):** `specify`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `**Status**: Approved`, `Implements`-directive guard.

**Parent baselines:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [D7 web-evidence reality cross-check](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md).

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds are engineering allocations, not certified OEM values; every unsourced number is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Diagrams use only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` with quoted ASCII labels.

---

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

## 2. Use Cases (`UC-RR-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-ZRR-001` | Authenticated wake, wake-source attribution and staged RR rail enable | PEPS/BCM, `ZCU-RR`, `ECU-NW-CGW`, `HPC-CENTRAL` | Authenticated tailgate/charge-port or timer wake *(assumption)* | Wake attributed; `ZONE-RR-LOAD`/`ZONE-RR-PWR` sequenced; `HPC-CENTRAL` notified <= 250 ms *(illustrative)* |
| `UC-ZRR-002` | Rear-right LIN master scheduling and A2B audio trunk | `SWC-ZRR-RIM-IO`, tailgate, RR door/seat, `ECU-IF-AMP` | Driver or zone control request | Deterministic LIN frames at 1-20 kbit/s and A2B sync; invalid response substituted by safe default or audio mute |
| `UC-ZRR-003` | Charge-port and HVIL supervision with hardwired contactor inhibit | `SWC-ZRR-CCM-HVIL`, `ECU-EN-CCM`, `ECU-EN-IBS`, `ECU-PT-HV-JB` | Plug-in event, CP/PP state change or HVIL line cut | Hardwired HVIL gate forces contactors open on `ECU-PT-HV-JB`; `ZCU-RR` never closes contactors |
| `UC-ZRR-004` | Aftertreatment and chassis sensor rim aggregation | `SWC-ZRR-RIM-IO`, `ECU-PT-SCR`, `ECU-PT-AEX`, `ECU-CH-ARS`, `ECU-CH-TPMS`, `ECU-CH-CAMB` | 20 ms sensor cycle *(illustrative)* | E2E-checked telemetry routed to `HPC-CENTRAL`/`HPC-ADAS`; corrupted PDU never forwarded |
| `UC-ZRR-005` | Dual-domain gPTP client, TSN bridge and S2S translation | `SWC-ZRR-PWR-ZGW`, `ECU-NW-TSYNC`, `ECU-NW-SW` | Scheduled 802.1Qbv window / domain switch / SOME/IP-SD subscription | Bounded-latency forwarding; IWF skew rejection; `safeTranslation`/`secureTranslation` conversion |
| `UC-ZRR-006` | Zone failure detection, isolation and plane A/B failover | `SWC-ZRR-PWR-ZGW`, safety island, `ECU-SY-SAFE`, paired `ZCU-RL` | 3 missed `ZoneHeartbeat` frames / 60 ms or time-domain loss *(illustrative)* | RR comfort off; HVIL gate holds contactors open; paired-zone state mirror retained |
| `UC-ZRR-007` | Diagnostics routing, authenticated write services and OTA staging | Tester via `ECU-NW-DIAG`, Dcm/Dem, bootloader | UDS `0x10 0x02`, `0x29` Authentication | Authenticated `0x2E`/`0x2F`/`0x31`/`0x34`-`0x37`; A/B staging and rollback; RXSWIN reported |
| `UC-ZRR-008` | Park sleep and partial-networking quiescence | `SWC-ZRR-PWR-ZGW`, `ECU-NW-CGW`, rim nodes | Sleep timer expiry, no plug-in or active wake | LIN Go-to-Sleep, CAN FD partial networking, A2B power-down and TC10 sleep; < 0.3 W sleep *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*. `**Status**: Approved` marks the target gate for each requirement family.

### 3.1 Functional (`FR`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-FR-001` | `ZRR` shall aggregate rear-right CAN FD/LIN rim signals, tailgate and kick sensor, RR door/seat, A2B audio amplifier, SCR/AEX aftertreatment and ARS/TPMS/CAMB chassis sensors and expose zone state as SOME/IP events via the Translation SWC; invalid PDUs shall be replaced by configured safe defaults and never forwarded. | HIL corrupt-PDU injection; verify safe-default substitution and Dem event. | ASIL-D / P1 | `ZRR`, `ECU-BD-PTG`, `ECU-BD-DCM-RR`, `ECU-IF-AMP`, `ECU-PT-SCR`, `ECU-CH-TPMS`; `REQ-NW-FR-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRR-FR-002` | `ZRR` shall act as LIN master for its configured LIN 2.2A / ISO 17987 clusters (RR door `ECU-BD-DCM-RR`, rear seat `ECU-BD-SCM-R`, power tailgate `ECU-BD-PTG`, kick sensor `ECU-BD-KICK`, active exhaust `ECU-PT-AEX`) using schedule tables, wake-up and Go-to-Sleep, with <= 16 nodes per cluster per LIN 2.2A. | LinSM schedule trace, bus-load and sleep conformance test. | ASIL-B(D) / P1 | `ZRR`, `ECU-BD-DCM-RR`, `ECU-BD-PTG`, `ECU-PT-AEX` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRR-FR-003` | `SWC-ZRR-CCM-HVIL` shall supervise charge-port proximity/control-pilot status, port lock and temperature from `ECU-EN-CCM`, monitor `ECU-EN-IBS` 12 V battery state, and forward a hardwired HVIL interlock gate to `ECU-PT-HV-JB` without holding HV contactor closure authority (R7 local path). | HVIL line-cut and CCM/IBS message-loss fault injection; verify HV contactors remain open on `ECU-PT-HV-JB` local path. | ASIL-D / P1 | `ZRR`, `ECU-EN-CCM`, `ECU-EN-IBS`, `ECU-PT-HV-JB`; `REQ-NW-ENV-002`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1; [ISO 17987 / LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZRR-FR-004` | `ZRR` shall perform CRC-protected static route-table forwarding, FRER duplicate elimination and safe CP-to-AP signal/service translation with `safeTranslation` enabled for safety-relevant events across planes A/B. | Route-table CRC corruption and A/B frame replication test. | ASIL-D / P1 | `ZRR`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 System Template](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-PERF-001` | `ZRR` shall operate as a dual-domain gPTP client on primary GM (`ECU-NW-TSYNC` on `HPC-CENTRAL`) and secondary domain, with interworking-function quality check, drift-tracking TLV, time-integrity skew rejection and sub-microsecond class accuracy *(illustrative target)* per IEEE 802.1ASdm-2024 / 802.1AS-2025. | BMCA/hot-standby failover, skew injection and offset trace on both domains. | ASIL-D (fusion timebase) / P1 | `ZRR`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZRR-PERF-002` | Critical control and gPTP frames shall be forwarded inside 802.1Qbv protected windows; RR CAN FD body bus <= 45 percent at 2 Mbit/s data phase, A2B bus <= 60 percent *(illustrative)* and 1000BASE-T1 backbone <= 50 percent *(illustrative)*. | Worst-case traffic-matrix load and latency capture on HIL. | ASIL-B(D) / P1 | `ZRR`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html) — accessed 2026-12-26; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRR-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `ZRR`, `HPC-CENTRAL`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZRR-PERF-004` | Emergency rail shutdown and safe-default substitution shall complete within FTTI <= 20 ms *(illustrative)*; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDSonCAN round-trip test. | ASIL-D / P1 | `ZRR`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-SF-001` | Loss of `ZCU-RR` shall not remove braking, steering, airbag, HV contactor, propulsion inhibition or pyrotechnic paths; steering stays on `ECU-CH-EPS` on `SAFETY-ISLAND`, and HV contactors remain under the hardwired local gate of `ECU-PT-HV-JB`. | FMEA/FTA plus HIL power-cut of `ZRR`; verify local paths intact. | ASIL-D / P1 | `ZRR`, `ECU-PT-HV-JB`, `ECU-CH-BBW`, `ECU-CH-EPS` on `SAFETY-ISLAND`, `ECU-SY-SAFE`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRR-SF-002` | `ZRR` safety island shall implement lockstep / program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and drive the zone to its defined safe state on detection. | Fault injection on lockstep core, clock and inverted storage. | ASIL-D / P1 | `ZRR`; `REQ-NW-SF-002` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |
| `REQ-ZRR-SF-003` | An E2E or SecOC check failure on RR wheel-speed, tailgate anti-pinch, TPMS/ARS/CAMB chassis and charge-port HVIL feedback signals shall be detected before actuation or fusion forwarding; substitution by configured safe default shall be reported to Dem. | E2E CRC/counter/DataID and SecOC MAC fault injection. | ASIL-D / P1 | `ZRR`, `HPC-ADAS`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) — accessed 2026-12-26 |
| `REQ-ZRR-SF-004` | Freedom from interference shall be preserved between QM legacy/body SWCs and ASIL-D rim/gateway functions by partition separation, TSN class-A windows and firewall rules that forbid direct QM actuator assertion. | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `ZRR`; `REQ-NW-SF-004` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html), [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-SEC-001` | `ZRR` shall verify HSM-backed secure boot and signed A/B images before executing any zone SWC; a failed signature shall block activation and retain last-known-good slot. | Tamper image flash; verify boot rejection and rollback. | ASIL-B / SEC / P1 | `ZRR`, `ECU-SY-HSM`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |
| `REQ-ZRR-SEC-002` | Safety-relevant CAN FD PDUs and SOME/IP events shall use SecOC MAC and freshness counter; S2S translation shall re-secure the transport chain when payload layout changes (`secureTranslation` true). | MAC corruption and replay injection on both bus domains. | ASIL-B(D) / SEC / P1 | `ZRR`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRR-SEC-003` | Diagnostic write, actuator and flash services on `ZRR` shall be gated by `0x29` Authentication (preferred over `0x27` SecurityAccess per ISO 14229-1:2026), standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34`. | ASIL-B / SEC / P1 | `ZRR`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRR-SEC-004` | `ZRR` shall enforce deny-by-default route and service-ID allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised LIN/CAN/Ethernet frames. | Inject unlisted SOME/IP service ID and spoofed PDU; verify drop and event log. | SEC / P2 | `ZRR`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-DIAG-001` | `ZRR` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over UDSonCAN and routed DoIP/UDSonIP via `ECU-NW-DIAG`; `0x27` and `0x29` are distinct services and shall not be conflated. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `ZRR`, `ECU-NW-DIAG`; `REQ-NW-DIAG-002` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZRR-DIAG-002` | `ZRR` shall own its own Dem events (route CRC, E2E/SecOC, eFuse trip, HVIL gate fault, tailgate anti-pinch, CCM/IBS comms, heartbeat loss, dual-domain sync status, LIN bus-off) and shall not generate target-ECU DTCs on proxy paths. | Disconnect RR CAN FD branch; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `ZRR`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZRR-DIAG-003` | During OTA programming, `ZRR` shall honour `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and restore `0x85 01`/`0x28 01` on session end or timeout per UN R156 01 series RXSWIN governance. | Forced-abort campaign test; verify communication and DTC restore. | ASIL-B / P1 | `ZRR`, `HPC-CENTRAL`; `REQ-NW-DIAG-004` | [UNECE UN R156 01 series](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) — accessed 2026-12-26 |
| `REQ-ZRR-DIAG-004` | DIDs and Routines shall expose eFuse channel state, charge-port HVIL and lock state, IBS state, tailgate anti-pinch status and eFuse channel state, TSN dual-domain sync status and variant manifest for workshop diagnostics, with DFC snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `ZRR`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-CFG-001` | LIN schedule tables, eFuse channel map, Qbv gate schedule, Qci filters and FRER stream IDs shall be generated from the signed traffic matrix for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `ZRR`; `REQ-NW-CFG-001` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 — accessed 2026-12-26 |
| `REQ-ZRR-CFG-002` | `ZRR` shall load a CRC-protected static route table with signed update and last-known-good fallback; CRC mismatch shall inhibit forwarding. | Corrupt route table on bench; verify fail-no-forward and Dem event. | ASIL-D / P1 | `ZRR`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZRR-CFG-003` | Legacy/body software composition on `ZRR` shall be configurable per variant while inheriting the `ZRR` partition boundary and degraded-zone safe state. | Build-matrix check and FFI audit. | ASIL-B(D) / P2 | `ZRR`; `REQ-NW-CFG-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZRR-CFG-004` | Diagnostic logical-address map, security-level assignment and DoIP/TLS policy (optional TLS port 3496 per ISO 13400-2:2025) shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `ZRR`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand`, `TailgateCommand`, `ZoneHeartbeat`, `ChargePortStatus` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes per ISO 11898-1; LIN at 1-20 kbit/s per ISO 17987; A2B audio sync per A2B bus. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `ZRR`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRR-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation with OfferService/SubscribeEvent and eventgroups; CP-to-AP translation shall use the Translation SWC above the RTE. | SOME/IP header and S2S conformance capture. | ASIL-B / P1 | `ZRR`, `ECU-NW-CGW`; `REQ-NW-IF-002` | [AUTOSAR FO SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZRR-IF-003` | `ZRR` shall consume `StbM` time from dual-domain 802.1AS Sync/Follow_Up/Announce and IWF quality indications and expose synchronised timestamps with a trusted/untrusted sync-status flag to rim diagnostics and security events. | BMCA/hot-standby convergence, skew rejection and timestamp offset test. | ASIL-D / P1 | `ZRR`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145) — accessed 2026-12-26 |
| `REQ-ZRR-IF-004` | Charge-port control pilot, proximity and port-lock telemetry from `ECU-EN-CCM` shall be E2E/SecOC protected on CAN FD, while the HVIL interlock to `ECU-PT-HV-JB` is a hardwired dual-channel safety gate (R7) independent of Ethernet and CAN FD; ISO 15118-20:2022 + Amd 1:2026 EVCC/SECC signalling is terminated at `ECU-EN-ISO15118` on `HPC-CENTRAL`, not on the zone controller. | HVIL cut, CCM E2E corruption and A2B link-loss injection; verify contactor inhibit and audio mute. | ASIL-D / P1 | `ZRR`, `ECU-EN-CCM`, `ECU-EN-IBS`, `ECU-PT-HV-JB`, `ECU-EN-ISO15118`, `ECU-IF-AMP` | [ISO 15118-20:2022](https://www.iso.org/standard/78176.html), [AUTOSAR CP R24-11 SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

**Status**: Approved (target V-Model gate pending OEM sign-off; all unsourced numbers *(illustrative)* / *(assumption)*)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZRR-ENV-001` | `ZRR` power envelope shall be 6-10 W nominal / 16 W peak during eFuse inrush *(illustrative; matches D7 `REQ-NW-ENV-001`)*; supply interface shall withstand 12 V system electrical loads incl. load dump and discontinuities per ISO 16750-2:2023. | Bench power measurement and electrical-load qualification. | QM / P2 | `ZRR`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRR-ENV-002` | `ZRR` parked quiescent contribution shall be < 0.3 W / <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep; whole-vehicle target <= 30 mA *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZRR`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| `REQ-ZRR-ENV-003` | `ZRR` hardware shall meet UN R10 EMC and ISO 16750 / LV 124 component requirements *(variant-specific test plan pending)*; safety-island supply and consumer eFuse rails shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZRR`; `REQ-NW-ENV-003` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) — accessed 2026-12-26 |
| `REQ-ZRR-ENV-004` | Above calibrated board temperature *(illustrative)*, non-safety comfort and rear comfort and amplifier loads shall be derated or shed before any degradation of the safety island or TSN class-A forwarding; throttle thresholds are variant calibration *(assumption)*. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `ZRR`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 `DOM`/`SYS.1`/`SYS.2`/`HWE`/`SWE.1`-`SWE.4` and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension. Each row carries a `**Status**: Approved` gate and an explicit `**Implements**:` directive.

| Level | Development artefact ID and content | Paired test artefact ID and content | `Implements` directive | Trace to baseline ID | Verification method | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-ZRR-001` — Four-zone plus three-HPC superset, G1-G5 placement policy and `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZRR-001` — OEM feature policy, variant coverage and placement review | **Implements**: `REQ-ZRR-CFG-001` | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates | **Status**: Approved |
| `SYS.1` | `SYS1-ZRR-001` — Customer-visible rear-right I/O, charge-port HVIL and A2B audio rim supervision functions and safety goal: no single ZCU-RR fault violates G1 braking, steering, airbag, HV or pyro paths; ASIL D *(illustrative)* | `ATP-ZRR-002` — vehicle-level HIL power-cut and safety-goal validation | **Implements**: `SF-SDV-001` | `REQ-ZRR-SF-001` | HARA/FTA and vehicle HIL safety validation | **Status**: Approved |
| `HAZ` | `HAZ-ZRR-001` — HARA for loss of ZCU-RR supervision, HVIL gate fault or tailgate anti-pinch fault and corrupted zone signals; DFA over shared supply, clock and gPTP timebase | `STP-ZRR-001` — hazard fault-injection and dependent-failure verification | **Implements**: `HAZ-SDV-001` | ISO 26262-3/-9 | HARA workshop, FTA and DFA independence audit | **Status**: Approved |
| `SYS.2` | `SYS2-ZRR-001` — TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZRR-001` — system timing and safe-state fault injection | **Implements**: `REQ-ZRR-PERF-003`, `REQ-ZRR-SF-002` | `REQ-NW-SF-002`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection | **Status**: Approved |
| `SYS.2` | `SYS2-ZRR-002` — Allocation to `ZCU-RR` host, rim LIN/CAN FD, dual TSN plane, independent safety island and G1/G4 boundaries | `STP-ZRR-002` — network topology, dual-domain failover and FFI system test | **Implements**: `REQ-ZRR-IF-001`, `REQ-ZRR-SF-004` | `REQ-NW-SF-004` | Topology audit, plane A/B failover and FFI stress test | **Status**: Approved |
| `HWE` | `HWE-ZRR-001` — Lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750 / UN R10 | `STP-ZRR-002` — hardware-in-loop electrical, EMC and fault-injection test | **Implements**: `REQ-ZRR-ENV-001`, `REQ-ZRR-ENV-003` | `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection | **Status**: Approved |
| `SWE.1` | `SWE1-ZRR-001` — SSR: E2E/SecOC checks before actuation or forwarding, safe-default substitution, Dem reporting, `safeTranslation` | `ITP-ZRR-001` — SWC integration conformance and corrupted-PDU injection | **Implements**: `REQ-ZRR-FR-001`, `REQ-ZRR-SEC-002` | `REQ-NW-IF-001` | Integration test on target with corrupted PDU/MAC injection | **Status**: Approved |
| `SWE.2` | `SWE2-ZRR-001` — Software architecture: 3 primary SWCs, RTE/VFB, CP BSW stack, partition mapping and dual-domain gPTP client | `ITP-ZRR-002` — RTE integration, scheduling and resource headroom test | **Implements**: `ARCH-ZRR-001`, `REQ-ZRR-CFG-003` | `ARCH-SDV-002` | RTE trace, WCET/CPU-load measurement, partition audit | **Status**: Approved |
| `SWE.3` | `SWE3-ZRR-001` — Module design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts ``U1002-68` / `B12C1-13`` | `UTP-ZRR-001` — module unit tests and state-transition coverage | **Implements**: `MOD-ZRR-001`, `REQ-ZRR-DIAG-002` | `MOD-SDV-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* | **Status**: Approved |
| `SWE.4` | `SWE4-ZRR-001` — Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZRR-002` — code-level unit verification and static analysis | **Implements**: `REQ-ZRR-SF-003` | Requirement Decomposition Standard §7 | Static analysis, unit fault injection and code review | **Status**: Approved |

**Safety analysis link:** `HAZ-RR-001` (HARA for loss of `ZCU-RR` zone supervision, HVIL gate fault, tailgate anti-pinch fault and corrupted RR wheel-speed/TPMS signals) feeds `SYS1-RR-001`, `SYS2-RR-001`, `SWE1-RR-001` and `HWE-RR-001`; ASIL decomposition and independence of the hardwired HVIL gate over shared supply and clock shall be justified by DFA per [ISO 26262-9:2018 Clause 5](https://www.iso.org/standard/68391.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case; HV contactor execution stays on `ECU-PT-HV-JB` local path)*.

### 4.1 Paired ATP / STP / ITP / UTP matrix

| Test ID | Paired with | Scope | Pass criterion |
|---|---|---|---|
| `ATP-ZRR-001` / `ATP-ZRR-002` | `DOM` / `SYS.1` | G1-G5 placement, charge-port HVIL hardwired gate, tailgate anti-pinch and A2B audio rim supervision, variant and regulatory acceptance | Zero G1 actuator paths routed solely through this ECU; safe state reached within FTTI *(illustrative)* |
| `STP-ZRR-001` / `STP-ZRR-002` | `SYS.2` / `HAZ` / `HWE` | Allocation, FFI, dual-domain timebase, supply/clock cut, ECC and thermal fault injection | Supervisor tick overrun = 0; independent G1/G4 path intact; invalid timebase rejected |
| `ITP-ZRR-001` / `ITP-ZRR-002` | `SWE.1` / `SWE.2` | E2E/SecOC, S2S translation, UDS/DoIP routing, partition isolation and heartbeat | Corrupted PDUs substituted; unauthenticated writes return NRC 0x34 |
| `UTP-ZRR-001` / `UTP-ZRR-002` | `SWE.3` / `SWE.4` | Runnable logic, state guards, static analysis, MISRA/CERT and Dem reporting | 100 percent branch coverage on ASIL module *(illustrative target)*; zero MISRA violations |

```mermaid
flowchart LR
    DOM["DOM ZRR placement and regulatory intent"]
    SYS1["SYS.1 ZRR vehicle goals and FTTI"]
    HAZ["HAZ ZRR HARA and DFA"]
    SYS2["SYS.2 ZRR TSR allocation and FFI"]
    HWE["HWE ZRR SoC safety island and PHYs"]
    SWE1["SWE.1 ZRR SSR and E2E checks"]
    SWE2["SWE.2 ZRR SWCs partitions and services"]
    SWE3["SWE.3 ZRR runnables and state machines"]
    SWE4["SWE.4 ZRR MISRA CERT code guards"]
    ATP["ATP-ZRR acceptance verification"]
    STP["STP-ZRR system and hardware verification"]
    ITP["ITP-ZRR software integration verification"]
    UTP["UTP-ZRR module and unit verification"]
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

Operating modes of `ZCU-RR` follow the zone supervision state machine below. Transition into `SAFE_DEFAULT` de-asserts rear-right comfort and amplifier rails, mutes A2B audio, holds the HVIL gate in contactor-open state and substitutes safe-default rim signals while the independent safety-island supply remains active.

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

*State-machine basis:* ISO 26262-4 safe-state concept, `REQ-ZRR-SF-001`, `REQ-ZRR-DIAG-003` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4.

| SWC ID | Name | CP/AP partitioning | ASIL / SEC *(illustrative)* | Primary requirements |
|---|---|---|---|---|
| `SWC-ZRR-RIM-IO` | Rear-Right Rim I/O, LIN Master, A2B Audio & Aftertreatment Gateway | AUTOSAR CP ASIL-D partition for safety rim + QM partition for A2B media, separated by FFI firewall | ASIL-D rim / QM media | `REQ-ZRR-FR-001`, `REQ-ZRR-FR-002`, `REQ-ZRR-SF-003`, `REQ-ZRR-IF-001` |
| `SWC-ZRR-CCM-HVIL` | Charge-Port, IBS & Hardwired HVIL Gate Supervisor | AUTOSAR CP ASIL-D safety partition with independent hardware HVIL comparator and safety-island supply | ASIL-D / SEC | `REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`, `REQ-ZRR-IF-004`, `REQ-ZRR-SEC-003` |
| `SWC-ZRR-PWR-ZGW` | eFuse Power/Sleep, Dual-Domain gPTP Client & Zone Gateway | AUTOSAR CP ASIL-D gateway/power partition with QM firewall and safety-island heartbeat monitor | ASIL-D / SEC | `REQ-ZRR-FR-004`, `REQ-ZRR-PERF-001`, `REQ-ZRR-PERF-003`, `REQ-ZRR-ENV-002`, `REQ-ZRR-IF-003` |

---

## 6. Per-SWC Design

### 6.1 `SWC-ZRR-RIM-IO` — Rear-Right Rim I/O, LIN Master, A2B Audio & Aftertreatment Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D partition for safety rim + QM partition for A2B media, separated by FFI firewall · **ASIL / SEC** *(illustrative)*: ASIL-D rim / QM media · **Primary requirements:** `REQ-ZRR-FR-001`, `REQ-ZRR-FR-002`, `REQ-ZRR-SF-003`, `REQ-ZRR-IF-001` · **Domain SWC ancestors:** `SWC-ZC-RIM-IO`, `SWC-ZC-HB-SUP`

Terminates rear-right LIN 2.2A clusters and CAN FD rim branches, runs deterministic LIN schedule tables for the power tailgate, kick sensor, RR door/seat and active exhaust, supervises A2B audio transport to `ECU-IF-AMP` with QM/ASIL FFI separation, and pre-aggregates SCR/AEX, ARS/TPMS/CAMB and RR wheel-speed telemetry with E2E/SecOC validation.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    A2B["A2B audio stream and link status"]
    CHAS["SCR ARS TPMS CAMB and wheel-speed frames"]
  end
  subgraph SWC["SWC-ZRR-RIM-IO CP ASIL-D / QM split"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and anti-pinch debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    MED["QM A2B media gate"]
    DEM["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    LIN["LIN 2.2A master clusters"]
    CANOUT["CAN FD rim response"]
    A2BOUT["A2B audio and mute control"]
    PUB["Zone state to ZGW"]
    HVILIN["Tailgate and wheel-speed status to CCM-HVIL"]
  end
  CAN --> E2E
  SOME --> SEC
  CHAS --> PL
  A2B --> MED
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  ACT --> HVILIN
  ACT --> PUB
  MED -->|"QM media"| A2BOUT
  SAFE -->|"Audio mute on fault"| MED
```

*Diagram basis:* `REQ-ZRR-FR-001`, `REQ-ZRR-IF-001`, `REQ-ZRR-SF-004`.

#### 6.1.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive rim PDU, tailgate command or A2B link event"] --> N1{E2E CRC counter DataID OK}
  N1 -->|No| SAFE["Fail-safe: Substitute safe-default, reverse or halt tailgate and mute A2B audio"]
  N1 -->|Yes| N2{SecOC MAC and freshness OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Tailgate anti-pinch and chassis sensor plausibility OK}
  N3 -->|No| HOLD["Hold last safe state; inhibit non-safety rim actuation and invalid sensor forwarding"]
  N3 -->|Yes| ACT["Execute LIN schedule slot, CAN FD rim frame or A2B stream"]
  SAFE --> DEM["Report Dem DFC `U1002-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any failed E2E/SecOC or anti-pinch check substitutes a safe default, halts tailgate motion, mutes QM A2B media and reports Dem DFC; invalid telemetry is never forwarded (`REQ-ZRR-SF-003`, `REQ-ZRR-SF-004`).

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant RIM as "SWC-ZRR-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "RR LIN slave actuator"
  participant AMP as "ECU-IF-AMP A2B"
  participant DEM as "Dem"
  APP->ZGW: SOME/IP TailgateCommand and rear lighting request with E2E
  ZGW->RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID and SecOC MAC
  RIM->BSW: Request LIN schedule slot
  BSW->SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response and anti-pinch status
  BSW-->>RIM: Response timeout or checksum status
  alt Response invalid or anti-pinch fault
  RIM->DEM: Report LIN or anti-pinch DFC
  RIM->AMP: Mute A2B audio and publish safe-default actuator state
  else Response valid
  RIM->ZGW: Publish confirmed actuator and chassis sensor state
  end
```

*Sequence basis:* `UC-ZRR-002`, `UC-ZRR-004`, `REQ-ZRR-SF-004`.

#### 6.1.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> ACTIVE: RTE init and LIN schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or anti-pinch fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and A2B power-down
  SLEEP --> ACTIVE: LIN wake or CAN FD partial-networking wake
  SAFE_DEFAULT --> INIT: Reset or eFuse rail off
```

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP tailgate/door events; A2B audio stream and link status; SCR/AEX/ARS/TPMS/CAMB telemetry; `eFuseStatus`; `StbM` time base |
| Outputs | LIN 2.2A master frames; CAN FD rim actuator frames; A2B audio and mute control; `ZoneActuatorState`/`ZoneSensorState` SOME/IP events; tailgate and wheel-speed status to `SWC-ZRR-CCM-HVIL`; Dem events |
| Scheduling / WCET | 10 ms cyclic main runnable *(illustrative)* on ASIL-D rim partition; QM A2B media task pinned to isolated core; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `AntiPinchForceLimit`, `SensorTimeoutMs` = 100, `A2bMuteDebounceMs`, `LinResponseTimeoutMs` = 50 *(illustrative)* |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN bus-off or no-response; tailgate anti-pinch fault; A2B link loss; stuck aftertreatment actuator |
| Safe state | Substitute safe default, halt tailgate, isolate rim cluster, mute QM audio and report Dem DFC |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87`, `U1001-87`, `U1002-68`, `B20C1-2F` (tailgate anti-pinch plausibility), `B20C2-13` (A2B link loss); `0x19`, `0x22` DID `0xF19A`, `0x2F` gated by `0x29` Authentication, `0x31` RID self-test *(illustrative)* |

### 6.2 `SWC-ZRR-CCM-HVIL` — Charge-Port, IBS & Hardwired HVIL Gate Supervisor

**Allocation & partition:** AUTOSAR CP ASIL-D safety partition with independent hardware HVIL comparator and safety-island supply · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`, `REQ-ZRR-IF-004`, `REQ-ZRR-SEC-003` · **Domain SWC ancestors:** `SWC-ZC-HB-SUP`, `SWC-EN-CCM-HVIL`

Supervises charge-port proximity/control-pilot, port lock and inlet temperature from `ECU-EN-CCM`, monitors `ECU-EN-IBS` 12 V battery state, and drives the hardwired dual-channel HVIL interlock gate to `ECU-PT-HV-JB` (R7). The hardware comparator opens the gate on HVIL line cut, loss of supply or software disagreement; `ZCU-RR` never holds HV contactor closure authority and ISO 15118-20:2022 + Amd 1:2026 EVCC/SECC signalling stays on `ECU-EN-ISO15118` at `HPC-CENTRAL`.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    CP["CCM proximity and control pilot"]
    LOCK["Charge-port lock and temperature"]
    IBS["ECU-EN-IBS 12 V state"]
    ISL["Safety-island watchdog and supply status"]
  end
  subgraph SWC["SWC-ZRR-CCM-HVIL CP ASIL-D / hardwired gate"]
    E2E["E2E and SecOC verify"]
    PP["CP PP and temperature plausibility"]
    IBSM["IBS voltage and SOC plausibility"]
    CMP["Independent hardware HVIL comparator"]
    ARB["Gate authority arbiter"]
    SAFE["Contactor-open safe state"]
    DEMR["Dem event reporter"]
  end
  subgraph OUT["Downstream ports"]
    HVIL["Hardwired dual-channel HVIL gate to ECU-PT-HV-JB"]
    STATUS["Charge-port and IBS status to ZGW"]
    DEM["Dem events"]
  end
  CP --> E2E
  LOCK --> PP
  IBS --> IBSM
  E2E -->|Valid| ARB
  E2E -->|Invalid| SAFE
  PP --> CMP
  IBSM --> ARB
  ISL --> CMP
  CMP --> ARB
  ARB -->|"Authorised gate"| HVIL
  SAFE -->|"Open gate"| HVIL
  ARB --> STATUS
  SAFE --> DEMR
  DEMR --> DEM
```

*Diagram basis:* `REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`, `REQ-ZRR-IF-004` and [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4 R7.

#### 6.2.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive plug-in event, IBS update or HVIL line sample"] --> N1{CCM and IBS E2E CRC counter DataID and SecOC MAC OK}
  N1 -->|No| SAFE["Fail-safe: Open hardwired HVIL gate so ECU-PT-HV-JB keeps contactors open"]
  N1 -->|Yes| N2{CP PP port-lock and inlet-temperature plausibility OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Independent dual-channel HVIL comparator agrees with software gate}
  N3 -->|No| HOLD["Hold last safe state; inhibit HV contactor closure and charging enable"]
  N3 -->|Yes| ACT["Execute authorised HVIL gate state and charge-port status"]
  SAFE --> DEM["Report Dem DFC `B12C1-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any HVIL line cut, comparator disagreement, supply loss or CCM/IBS E2E failure opens the hardwired gate and forces `ECU-PT-HV-JB` contactors open independent of software (`REQ-ZRR-FR-003`, `REQ-ZRR-SF-001`).

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CCM as "ECU-EN-CCM charge port"
  participant IBS as "ECU-EN-IBS"
  participant GW as "SWC-ZRR-CCM-HVIL"
  participant CMP as "Hardware HVIL comparator"
  participant HVJB as "ECU-PT-HV-JB"
  participant DEM as "Dem"
  participant CGW as "HPC-CENTRAL ECU-EN-ISO15118"
  CCM->GW: CP PP port lock and inlet temperature with E2E and SecOC
  IBS->GW: 12 V voltage and SOC status
  GW->>GW: Plausibility and comparator agreement check
  GW->CMP: Gate permissive evaluation
  CMP-->>GW: Dual-channel HVIL continuity OK
  GW->HVJB: Authorised HVIL gate state, no closure authority
  GW->CGW: Charge-port status for ISO 15118 EVCC
  alt HVIL cut or plausibility fault
  CMP->HVJB: Hardware gate open, contactors inhibited
  GW->DEM: Report HVIL gate DFC and freeze-frame
  GW->CGW: Charging inhibited status
  end
```

*Sequence basis:* `UC-ZRR-003`, `REQ-ZRR-FR-003`, matrix §4.4 R7.

#### 6.2.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> HVIL_OPEN: Comparator powered and gate default-open
  HVIL_OPEN --> AVAILABLE: CP PP lock and IBS plausibility valid
  AVAILABLE --> GATED: Charging permissive with dual-channel continuity
  GATED --> HVIL_OPEN: Plug-out or comparator disagreement
  AVAILABLE --> FAULT_OPEN: E2E SecOC or thermal fault
  FAULT_OPEN --> HVIL_OPEN: Fault cleared and diagnostic reset
```

| Aspect | Specification |
|---|---|
| Inputs | `ECU-EN-CCM` CP/PP, port lock and inlet temperature; `ECU-EN-IBS` voltage/SOC; independent dual-channel HVIL sense; safety-island watchdog and supply status |
| Outputs | Hardwired dual-channel HVIL gate to `ECU-PT-HV-JB`; charge-port and IBS status to `SWC-ZRR-PWR-ZGW`; Dem events |
| Scheduling / WCET | 5 ms cyclic plausibility runnable *(illustrative)*; hardware HVIL comparator trip path independent of CPU; WCET <= 1 ms *(illustrative)* |
| Calibration *(illustrative)* | `CpPpTolerance`, `PortTempLimitDegC`, `IbsUndervoltageThresholdV`, `HvilDebounceMs` *(all illustrative)* |
| Failure modes | HVIL line cut or short, charge-port lock stuck, inlet overtemperature, CCM/IBS E2E/SecOC failure, comparator disagreement, loss of safety-island supply |
| Safe state | Hardware HVIL gate default-open; `ECU-PT-HV-JB` keeps HV contactors open; report Dem DFC and inhibit charging |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B12C1-13` (HVIL circuit open), `B12C2-2F` (charge-port lock plausibility), `B12C3-2F` (IBS plausibility); `0x22` DID `0xF1C0` HVIL/lock state, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID HVIL loopback *(illustrative)* |

### 6.3 `SWC-ZRR-PWR-ZGW` — eFuse Power/Sleep, Dual-Domain gPTP Client & Zone Gateway

**Allocation & partition:** AUTOSAR CP ASIL-D gateway/power partition with QM firewall and safety-island heartbeat monitor · **ASIL / SEC** *(illustrative)*: ASIL-D / SEC · **Primary requirements:** `REQ-ZRR-FR-004`, `REQ-ZRR-PERF-001`, `REQ-ZRR-PERF-003`, `REQ-ZRR-ENV-002`, `REQ-ZRR-IF-003` · **Domain SWC ancestors:** `SWC-ZC-PWR-EFUSE`, `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`, `SWC-ZC-HB-SUP`

Sequences `ZONE-RR-LOAD`/`ZONE-RR-PWR` eFuse rails and sleep/wake, implements CRC-protected static route-table forwarding, FRER duplicate elimination, CP-to-AP Translation SWC with `safeTranslation`/`secureTranslation`, dual-domain gPTP client quality supervision (IEEE 802.1ASdm-2024 / 802.1AS-2025), and `ZoneHeartbeat` emission with 3-miss / 60 ms debounce *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    RIM["Zone state from RIM-IO and CCM-HVIL"]
    WAKE["Authenticated wake source"]
    EFB["eFuse current and temperature feedback"]
    TSNA["TSN plane A and primary gPTP domain"]
    TSNB["TSN plane B and secondary domain"]
    SD["SOME/IP-SD offers"]
    CFG["Signed traffic matrix and route table"]
  end
  subgraph SWC["SWC-ZRR-PWR-ZGW CP ASIL-D gateway partition"]
    SEQ["Rail and sleep sequencer"]
    CUR["eFuse current supervisor"]
    TC["Dual-domain time-integrity check"]
    STB["StbM and gPTP client"]
    RT["CRC static route table"]
    FRER["FRER replica elimination"]
    TRANS["Translation SWC S2S"]
    HBS["Heartbeat supervisor"]
    FW["Allowlist firewall"]
  end
  subgraph OUT["Downstream ports"]
    RAIL["ZONE-RR-LOAD and ZONE-RR-PWR rails"]
    ETH["TSN plane A/B forwarding"]
    SERV["SOME/IP zone events and S2S"]
    HB["ZoneHeartbeat"]
    SYNC["StbM and sync-status"]
    SEC["IDS security events"]
  end
  WAKE --> SEQ
  EFB --> CUR
  SEQ -->|"Consumer rails"| RAIL
  CUR -->|"Trip signal"| SEQ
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

*Diagram basis:* `REQ-ZRR-FR-004`, `REQ-ZRR-PERF-001`, `REQ-ZRR-ENV-002`, `REQ-ZRR-IF-003`.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive TSN frame, gPTP Announce, S2S event or eFuse sample"] --> N1{Route-table CRC and service-ID allowlist OK}
  N1 -->|No| SAFE["Fail-safe: Fail-no-forward, latch tripped rail off and select valid secondary domain"]
  N1 -->|Yes| N2{E2E/SecOC, current limit and time-integrity skew OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Selected gPTP domain trusted and FRER sequence valid}
  N3 -->|No| HOLD["Hold last safe state; inhibit unsafe forwarding, tripped consumer rail and unsynchronised fusion"]
  N3 -->|Yes| ACT["Execute bounded-latency S2S event, A/B forwarding or rail enable"]
  SAFE --> DEM["Report Dem DFC `U1003-68` / `B11E0-13` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Route CRC mismatch or unlisted service causes fail-no-forward with last-known-good table; eFuse trips isolate only consumer rails while the safety-island and HVIL gate supply remain active.

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant GM1 as "ECU-NW-TSYNC primary GM"
  participant GM2 as "Secondary gPTP domain HPC"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant SW as "ECU-NW-SW TSN switch"
  participant CGW as "HPC-CENTRAL ECU-NW-CGW"
  participant EFU as "Smart power switches"
  participant IDS as "IDS mirror"
  GM1->ZGW: Primary domain Sync Follow_Up Announce
  GM2->ZGW: Secondary domain Announce and drift TLV
  ZGW->>ZGW: IWF quality check and skew comparison
  ZGW->EFU: Stage ZONE-RR-LOAD then ZONE-RR-PWR enable
  ZGW->SW: 802.1Qbv protected window and FRER R-TAG
  ZGW->CGW: SOME/IP zone state with safeTranslation and secureTranslation
  ZGW->CGW: ZoneHeartbeat every 20 ms
  alt Primary GM loss or eFuse trip
  ZGW->SW: Select secondary domain or latch tripped rail off
  ZGW->IDS: StbM-timestamped sync or power anomaly event
  else Domains and rails healthy
  ZGW->CGW: Publish trusted StbM and eFuse status
  end
```

*Sequence basis:* `UC-ZRR-005`, `UC-ZRR-006`, `UC-ZRR-008`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> SYNC: Signed route table loaded and gPTP client started
  SYNC --> ACTIVE: Trusted time domain, rails and heartbeat active
  ACTIVE --> HOLDOVER: Announce timeout on both domains
  ACTIVE --> DEGRADED: Plane A loss, FRER gap or eFuse trip
  HOLDOVER --> ACTIVE: Valid domain restored and skew within threshold
  DEGRADED --> ACTIVE: Plane B forwarding and fault cleared
  ACTIVE --> SLEEP: Sleep timer expiry and A2B power-down
  SLEEP --> INIT: Authenticated wake or TC10 wake
```

| Aspect | Specification |
|---|---|
| Inputs | Zone state from RIM-IO and CCM-HVIL; authenticated wake source; eFuse ADC feedback; dual TSN plane A/B frames; primary and secondary 802.1AS messages with drift TLV; SOME/IP-SD offers; signed route table |
| Outputs | `ZONE-RR-LOAD`/`ZONE-RR-PWR` switched rails; A/B plane forwarding; SOME/IP zone events via Translation SWC; `ZoneHeartbeat`; `StbM` sync status; IDS events; Dem events |
| Scheduling / WCET | 10 ms heartbeat and 5 ms current-sense runnables *(illustrative)*; event-driven TSN forwarding and hardware eFuse comparator; WCET <= 2 ms *(illustrative)* |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissThreshold` = 3, `OvercurrentTripUs`, `TimeSkewRejectNs`, `QbvGateCycleMs` <= 1, `FrerEliminationWindowUs` *(all illustrative)* |
| Failure modes | Route-table CRC mismatch, FRER elimination gap, plane A/B link loss, dual-domain gPTP skew, eFuse short circuit, unauthorised service offer |
| Safe state | Fail-no-forward, mark time untrusted, latch affected consumer rail off and retain safety-island/HVIL supply |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U1003-68`, `U1006-1C`, `U1007-68`, `B11E0-13`; `0x22` DID `0xF19C`, `0x2E` gated by `0x29` Authentication, `0x31` RID TSN and eFuse self-test *(illustrative)* |

---

## 7. Cross-SWC Interaction, Diagnostics and Safe-State Ledger

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-RR Dcm"
  participant CCM as "SWC-ZRR-CCM-HVIL"
  participant HVJB as "ECU-PT-HV-JB"
  participant ZGW as "SWC-ZRR-PWR-ZGW"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>ZGW: 0x28 disable non-safety comm and verify standstill
  DCM->>CCM: 0x85 02 suspend DTC recording and force HVIL open
  CCM->>HVJB: Hardware HVIL gate open, contactors inhibited
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify HSM signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot and keep HVIL open
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>CCM: Re-evaluate HVIL continuity after reset
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZRR-007`, `REQ-ZRR-DIAG-003`, `REQ-ZRR-SEC-001`, `REQ-ZRR-SEC-003` and UN R156 01 series RXSWIN governance.

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on RR wheel-speed or TPMS/ARS/CAMB | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding | `U1002-68` *(illustrative)* |
| HVIL line cut, port-lock stuck or CCM/IBS message loss | Independent dual-channel hardware comparator + E2E/SecOC | Hardware trip | HVIL gate open; `ECU-PT-HV-JB` contactors remain open | `B12C1-13` *(illustrative)* |
| Tailgate anti-pinch or LIN slave no-response | Anti-pinch current model + LinSM 3-frame debounce | <= 60 ms | Tailgate halted or reversed; cluster isolated; A2B muted | `B20C1-2F` / `U1001-87` *(illustrative)* |
| eFuse overcurrent / short circuit | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Consumer channel latched off; safety and HVIL rails retained | `B11E0-13` *(illustrative)* |
| Dual-inverted safety-state mismatch or comparator disagreement | Safety island hardware comparison | <= 20 ms | Zone degraded; RR comfort off; HVIL gate open | Safety-island DFC *(illustrative)* |
| Primary GM loss or dual-domain gPTP skew | IWF quality check and time-integrity skew threshold | Holdover + measured recovery | Reject high-skew domain; select secondary domain | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-RR` supply | Safety island independent supply / paired `ZCU-RL` heartbeat; default-open HVIL | 3-miss / 60 ms *(illustrative)* | RR comfort off; contactors open; brake/steer/HV local paths unaffected | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; `ZONE-RR-LOAD`/`ZONE-RR-PWR` eFuse trip curves and A2B amplifier power-up sequencing; HVIL comparator thresholds, CP/PP tolerance and port-lock/temperature limits shared with `ECU-EN-CCM` and `ECU-PT-HV-JB`; IBS undervoltage wake threshold; tailgate anti-pinch force curve; Qbv gate-cycle and guard-band tuning from measured burst profiles; FRER elimination window; dual-domain gPTP holdover, IWF skew threshold and measured recovery; thermal derate thresholds; quiescent-current allocation; ASIL decomposition, HVIL independence and FFI evidence; HARA/TARA sign-off; optional DoIP TLS 3496 enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and `ZCU-RR` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; [zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md) §4.4 assigns rear-right I/O, charge port, IBS, amplifier and tailgate to `ZCU-RR`, with R7 hardwired port lock and HVIL gate to `ECU-PT-HV-JB`.
- **Standard-defined facts verified against primary sources:** ISO 15118-20:2022 + Amd 1:2026 defines EVCC/SECC charging communication, terminated at `ECU-EN-ISO15118` on `HPC-CENTRAL` rather than on the zone gateway; AUTOSAR CP R24-11 Translation SWC recalculates CRC/MAC for changed payload layout (`safeTranslation`, `secureTranslation`); IEEE 802.1ASdm-2024 / 802.1AS-2025 define dual-domain hot standby, IWF and drift-tracking TLV; IEEE 802.1DG-2025 defines the automotive TSN profile; UN R156 01 series (in force 2026-06-04) governs SUMS/RXSWIN; ISO 14229-1:2026 distinguishes `0x27` and `0x29`.
- **Contradiction resolved:** `ZCU-RR` hosts the charge-port gateway but never closes HV contactors in software. The hardwired dual-channel HVIL gate is default-open and forces `ECU-PT-HV-JB` contactors open on line cut or loss of supply, matching matrix R7 and `REQ-ZRR-SF-001`.
- **Contradiction resolved:** A2B audio is a QM media trunk sharing the physical ZCU; it is partitioned from ASIL-D rim and HVIL paths by FFI firewall, core pinning and audio mute on safety fault.
- **Production-reality calibration:** Aptiv zone-controller portfolio confirms high-channel rim consolidation and smart fusing; 802.1Qbv schedules built from synthetic traffic and measured gPTP recovery (180 ms vs 50 ms assumed) can overrun, so dual-plane TSN remains a premium/ADS variant selection.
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
21. ISO — ISO 15118-20:2022 Road vehicles — Vehicle-to-grid communication interface (EVCC/SECC) — <https://www.iso.org/standard/78176.html> — accessed 2026-12-26.
22. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, <= 16 nodes) — <https://www.lin-cia.org/standards> — accessed 2026-12-26.
23. Aptiv Zone Controllers portfolio (regional I/O, smart fusing, 2.5 Gbit/s Ethernet, ASIL-D) — <https://www.aptiv.com/en/solutions/advanced-compute/zone-controllers> — accessed 2026-12-26.
24. TU/e automotive gPTP ±500 ns target and < ±100 ns 3-hop measurement — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.
25. Secondary field report on zonal TSN deployment and gPTP recovery — <https://promwad.com/news/automotive-ethernet-backbones-what-changes-when-zonal-architectures-move-from-concept-to-production> — accessed 2026-12-26.

