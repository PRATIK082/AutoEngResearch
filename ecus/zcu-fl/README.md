# ZCU-FL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [zcu-fl.md](../../book/01d-domain-ecu-vmodel/ecus/zcu-fl.md).

# ZCU-FL — Front-Left Zonal Controller / Gateway: Per-ECU V-Model Deep Dossier

**Status:** Active derivation (branch `research/domain-ecu-vmodel-deep-research`)  
**Date:** 2026-12-26  
**Canonical ID:** `ZCU-FL` · **Domain:** D7 — Zonal Gateways, Central HPC & Networking  
**Parent derivation:** [D7 domain V-Model](../domains/07-zonal-gateways-and-hpc.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Zonal allocation matrix](../../01c-sdv-zonal-architecture/zonal-allocation-matrix.md)  
**Governing protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

**Reading convention:** All ASIL ratings, FTTI values, bus loads, latencies, currents, power figures, memory footprints and calibration thresholds in this dossier are engineering allocations, not certified OEM values; each is marked *(illustrative)* or *(assumption)* unless explicitly attributed to a cited primary standard in `## References`. Baseline IDs referenced below come from the D7 domain page and the 153-ID canonical catalogue; no canonical ID is renumbered.

---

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

## 2. Use Cases (`UC-ZFL-*`)

| ID | Use case | Actors | Trigger | Outcome / handoff |
|---|---|---|---|---|
| `UC-ZFL-001` | Authenticated wake, wake-source attribution and staged rail enable | PEPS/BCM, `ZCU-FL`, `ECU-NW-CGW`, `HPC-CENTRAL` | Authenticated door handle or UWB/BLE wake, timer *(assumption)* | Wake source attributed; eFuse rails sequenced; `HPC-CENTRAL` notified within <= 250 ms *(illustrative, `REQ-NW-PERF-003`)* |
| `UC-ZFL-002` | Regional LIN 2.2A master scheduling and FL rim actuation | `SWC-ZFL-RIM-IO`, FL door/latch, mirror, wiper, headlamp, HVAC flap | Driver request or zone control loop | Deterministic schedule-table frames at 1-20 kbit/s per [LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26; invalid response substituted by safe default |
| `UC-ZFL-003` | FL sensor pre-aggregation and E2E/SecOC protected forwarding | FL wheel speed, rain/light, front radar/camera, `ZCU-FL` | 20 ms sensor cycle *(illustrative)* | E2E CRC/counter/DataID check, SecOC MAC check, SOME/IP event to G3 fusion; corrupted PDU never forwarded |
| `UC-ZFL-004` | eFuse overcurrent/short-circuit trip and comfort load shedding | `SWC-ZFL-PWR-EFUSE`, smart power switches | Overcurrent, overtemperature, low-voltage recovery | Channel disabled within calibrated trip time *(illustrative)*; fault-isolated rail; safety-relevant rails retained |
| `UC-ZFL-005` | Deterministic TSN bridge, gPTP client and signal-to-service translation | `SWC-ZFL-ZGW-TSN`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `HPC-CENTRAL` | Scheduled 802.1Qbv window / SOME/IP-SD subscription | Bounded-latency bridge, FRER replica elimination, safeTranslation CP-to-AP conversion per AUTOSAR R24-11 |
| `UC-ZFL-006` | Zone failure detection, isolation and degraded failover | `SWC-ZFL-ZGW-TSN`, safety island, `ECU-SY-SAFE`, other ZCUs | 3 missed `ZoneHeartbeat` frames / 60 ms *(illustrative)* | Zone degraded state, comfort loads off, safety island holds safe state; plane A/B link failover |
| `UC-ZFL-007` | Diagnostics routing, authenticated write services and OTA staging | Tester via `ECU-NW-DIAG`, Dcm/Dem, bootloader | UDS session `0x10 0x02`, `0x29` Authentication | Authenticated `0x2E`/`0x2F`/`0x31`/`0x34`-`0x37`; A/B image staging, rollback on CRC/slot failure |
| `UC-ZFL-008` | Park sleep and partial-networking quiescence | `SWC-ZFL-PWR-EFUSE`, `ECU-NW-CGW`, rim nodes | Sleep timer expiry, no active wake | LIN Go-to-Sleep, CAN FD partial networking, TC10 sleep; target <= 5 mA ZCU *(illustrative)* |

---

## 3. Mandatory Requirement Catalogue (8 Types, 32 Rows)

Every row traces to canonical IDs and to D7 baseline requirement IDs; unsourced numbers carry *(illustrative)* or *(assumption)*.

### 3.1 Functional (`FR`)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-FR-001` | `ZCU-FL` shall aggregate FL CAN FD/LIN rim signals and expose zone state as SOME/IP events via the Translation SWC; invalid PDUs shall be replaced by configured safe defaults and never forwarded. | HIL corrupt-PDU injection; verify safe-default substitution and Dem event. | ASIL-D / P1 | `ZCU-FL`, `SWC-ZFL-RIM-IO`; `REQ-NW-FR-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.1 |
| `REQ-ZFL-FR-002` | `ZCU-FL` shall act as LIN master for its configured LIN 2.2A / ISO 17987 clusters using schedule tables, wake-up and Go-to-Sleep, with <= 16 nodes per cluster per [LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26. | LinSM schedule trace, bus-load and sleep conformance test. | ASIL-B(D) / P1 | `ZCU-FL`, `ECU-BD-DCM-FL`, `ECU-BD-WIPER`; `REQ-ZC-REF` baseline | [LIN 2.2A / ISO 17987](https://www.lin-cia.org/standards) — accessed 2026-12-26 |
| `REQ-ZFL-FR-003` | `SWC-ZFL-PWR-EFUSE` shall sequence eFuse rail enables on validated wake, supervise current/temperature per channel and isolate tripped channels without disabling safety-island supply. | Bench short-circuit injection on a comfort rail; verify isolation and retained safety rail. | ASIL-D / P1 | `ZCU-FL`, `ECU-EN-EFUSE`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZFL-FR-004` | `ZCU-FL` shall perform CRC-protected static route-table forwarding, FRER duplicate elimination and safe CP-to-AP signal/service translation with `safeTranslation` enabled for safety-relevant events. | Route-table CRC corruption and A/B frame replication test. | ASIL-D / P1 | `ZCU-FL`, `ECU-ZC-REF`, `ECU-NW-CGW`; `REQ-NW-FR-002`, `REQ-NW-CFG-003` | [AUTOSAR R24-11 System Template](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |

### 3.2 Performance and timing (`PERF`)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-PERF-001` | `ZCU-FL` gPTP client shall synchronise to the `ECU-NW-TSYNC` time base under [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968/) — accessed 2026-12-26 with sub-microsecond class accuracy *(illustrative target; profile per IEEE 802.1DG-2025)* and publish sync status. | Grandmaster/listener offset trace on both planes. | ASIL-D (fusion timebase) / P1 | `ZCU-FL`, `ECU-NW-TSYNC`; `REQ-NW-PERF-001` | [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968/), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZFL-PERF-002` | Critical control and gPTP frames shall be forwarded inside 802.1Qbv protected windows; FL CAN FD body bus <= 45 percent at 2 Mbit/s data phase and 1000BASE-T1 backbone <= 50 percent *(illustrative)*. | Worst-case traffic-matrix load and latency capture on HIL. | ASIL-B(D) / P1 | `ZCU-FL`, `ECU-NW-SW`; `REQ-NW-PERF-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26; [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZFL-PERF-003` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation; wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Timestamped heartbeat-loss and wake-latency bench test. | ASIL-D / P1 | `ZCU-FL`, `HPC-CENTRAL`; `REQ-NW-PERF-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZFL-PERF-004` | Emergency rail shutdown and safe-default substitution shall complete within FTTI <= 20 ms *(illustrative)*; diagnostic routing overhead <= 10 ms per direction *(illustrative)*. | Fault-injection timing measurement on HIL and DoIP-to-UDSonCAN round-trip test. | ASIL-D / P1 | `ZCU-FL`, `ECU-NW-DIAG`; `REQ-NW-PERF-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.2 |

### 3.3 Safety (ISO 26262)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-SF-001` | Loss of `ZCU-FL` shall not remove braking, steering, airbag, HV contactor, propulsion inhibition or pyrotechnic pedestrian-protection paths; those loops stay on G1/G4 local paths with independent supply and clock. | FMEA/FTA plus HIL power-cut of `ZCU-FL`; verify local paths intact. | ASIL-D / P1 | `ZCU-FL`, `ECU-CH-PED-PROT`, `ECU-SY-SAFE`; `REQ-NW-SF-001` | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-ZFL-SF-002` | `ZCU-FL` safety island shall implement lockstep / program-flow monitoring and dual-inverted safety-state detection within FTTI <= 20 ms *(illustrative)* and drive the zone to its defined safe state on detection. | Fault injection on lockstep core, clock and inverted storage. | ASIL-D / P1 | `ZCU-FL`; `REQ-NW-SF-002` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |
| `REQ-ZFL-SF-003` | An E2E or SecOC check failure on FL wheel-speed or sensor signals shall be detected before actuation or fusion forwarding; substitution by configured safe default shall be reported to Dem. | E2E CRC/counter/DataID and SecOC MAC fault injection. | ASIL-D / P1 | `ZCU-FL`, `HPC-ADAS`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) — accessed 2026-12-26 |
| `REQ-ZFL-SF-004` | Freedom from interference shall be preserved between QM `ECU-ZC-REF` baseline SWCs and ASIL-D rim/gateway functions by partition separation, TSN class-A windows and firewall rules that forbid direct QM actuator assertion. | FFI audit and resource-starvation stress test. | ASIL-B(D) / P1 | `ZCU-FL`, `ECU-ZC-REF`; `REQ-NW-SF-004` | [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) — accessed 2026-12-26 |

### 3.4 Security (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-SEC-001` | `ZCU-FL` shall verify HSM-backed secure boot and signed A/B images before executing any zone SWC; a failed signature shall block activation and retain last-known-good slot. | Tamper image flash; verify boot rejection and rollback. | ASIL-B / SEC / P1 | `ZCU-FL`, `ECU-SY-HSM`; `SEC-SDV-002` | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) — accessed 2026-12-26 |
| `REQ-ZFL-SEC-002` | Safety-relevant CAN FD PDUs and SOME/IP events shall use SecOC MAC and freshness counter; S2S translation shall break and re-secure the transport chain when payload layout changes (`secureTranslation` true). | MAC corruption and replay injection on both bus domains. | ASIL-B(D) / SEC / P1 | `ZCU-FL`, `ECU-NW-CGW`; `REQ-NW-FR-002` | [AUTOSAR R24-11 System Template §6.16.5](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf) — accessed 2026-12-26 |
| `REQ-ZFL-SEC-003` | Diagnostic write, actuator and flash services on `ZCU-FL` shall be gated by `0x29` Authentication (preferred over `0x27`), standstill < 5 km/h *(illustrative)* and voltage checks; unauthenticated requests return NRC `0x34`. | Negative UDS test of `0x2E`/`0x2F`/`0x31`/`0x34`. | ASIL-B / SEC / P1 | `ZCU-FL`, `ECU-NW-DIAG`; `REQ-NW-SEC-003` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |
| `REQ-ZFL-SEC-004` | `ZCU-FL` shall enforce deny-by-default route and service-ID allowlists and emit StbM-timestamped security events to the IDS mirror on unauthorised LIN/CAN/Ethernet frames. | Inject unlisted SOME/IP service ID and spoofed PDU; verify drop and event log. | SEC / P2 | `ZCU-FL`, `ECU-NW-FW`; `REQ-NW-SEC-004` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |

### 3.5 Diagnostics (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-DIAG-001` | `ZCU-FL` shall support UDS ISO 14229-1 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x34`-`0x37`, `0x3E`, `0x85` over UDSonCAN and routed DoIP/UDSonIP via `ECU-NW-DIAG`. | UDS service matrix test with functional and physical addressing. | ASIL-B / P1 | `ZCU-FL`, `ECU-NW-DIAG`, `ECU-ZC-REF`; `REQ-NW-DIAG-002` | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html?browse=tc), [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |
| `REQ-ZFL-DIAG-002` | `ZCU-FL` shall own its own Dem events (route CRC, E2E/SecOC, eFuse trip, heartbeat loss, sync status, LIN bus-off) and shall not generate target-ECU DTCs on proxy paths. | Disconnect FL CAN branch; verify receiver-side DTC only plus local Dem events. | ASIL-B / P2 | `ZCU-FL`; `REQ-NW-DIAG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZFL-DIAG-003` | During OTA programming, `ZCU-FL` shall honour `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension and restore `0x85 01`/`0x28 01` on session end or timeout. | Forced-abort campaign test; verify communication and DTC restore. | ASIL-B / P1 | `ZCU-FL`, `HPC-CENTRAL`; `REQ-NW-DIAG-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.5 |
| `REQ-ZFL-DIAG-004` | DIDs and Routines shall expose eFuse channel state, LIN cluster health, TSN sync status and variant manifest for workshop diagnostics, with DFC snapshot capture on safety-island trip. | DID read and RID routine execution test; snapshot freeze-frame check. | ASIL-B / P2 | `ZCU-FL`, `ECU-ZC-REF`; `IF-NET-005` | [AUTOSAR CP R24-11 Dcm](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26 |

### 3.6 Configuration and variant (`CFG`)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-CFG-001` | LIN schedule tables, eFuse channel map, Qbv gate schedule, Qci filters and FRER stream IDs shall be generated from the signed traffic matrix for `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` without changing canonical IDs. | VariantManifest review and build-matrix diff. | QM / P2 | `ZCU-FL`, `ECU-ZC-REF`; `REQ-NW-CFG-001`, `REQ-NW-CFG-002` | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| `REQ-ZFL-CFG-002` | `ZCU-FL` shall load a CRC-protected static route table with signed update and last-known-good fallback; CRC mismatch shall inhibit forwarding. | Corrupt route table on bench; verify fail-no-forward and Dem event. | ASIL-D / P1 | `ZCU-FL`; `REQ-NW-CFG-003` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZFL-CFG-003` | `ECU-ZC-REF` baseline SWCs shall be a configurable software composition on `ZCU-FL`, enableable per variant while inheriting the `ZCU-FL` partition boundary and degraded-zone safe state. | Build-matrix check and FFI audit. | ASIL-B(D) / P2 | `ZCU-FL`, `ECU-ZC-REF`; `REQ-NW-CFG-001` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZFL-CFG-004` | Diagnostic logical-address map, security-level assignment and DoIP/TLS policy shall be configurable per OEM CSMS/TARA policy *(assumption pending sign-off)*. | CSMS configuration audit and UDS negative-response matrix. | SEC / P2 | `ZCU-FL`, `ECU-NW-DIAG`; `REQ-NW-CFG-004` | [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) — accessed 2026-12-26 |

### 3.7 Interface (`IF`)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand` (100 ms timeout *(illustrative)*), `ZoneHeartbeat`, `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD payload up to 64 bytes per ISO 11898-1; LIN at 1-20 kbit/s per [ISO 17987](https://www.lin-cia.org/standards) — accessed 2026-12-26. | E2E profile conformance and bus-load measurement. | ASIL-B(D) / P1 | `ZCU-FL`, `HPC-CENTRAL`; `REQ-NW-IF-001` | [AUTOSAR CP R24-11 E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) — accessed 2026-12-26 |
| `REQ-ZFL-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation with OfferService/SubscribeEvent and eventgroups; CP-to-AP translation shall use the Translation SWC above the RTE. | SOME/IP header and S2S conformance capture. | ASIL-B / P1 | `ZCU-FL`, `ECU-NW-CGW`; `REQ-NW-IF-002`, `REQ-NW-IF-003` | [AUTOSAR FO R24-11 SOME/IP](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [SOME/IP-SD](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZFL-IF-003` | `ZCU-FL` shall consume `StbM` time from IEEE 802.1AS Sync/Follow_Up/Announce and expose synchronised timestamps to rim diagnostics and security events. | BMCA convergence and timestamp offset test. | ASIL-D / P1 | `ZCU-FL`, `ECU-NW-TSYNC`; `REQ-NW-IF-004` | [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968/) — accessed 2026-12-26 |
| `REQ-ZFL-IF-004` | LIN clusters shall use single-master schedule tables with diagnostic transport (ISO 17987-2) and Go-to-Sleep; wake-up signal definition follows [LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26. | LIN conformance and sleep/wake capture. | ASIL-B / P2 | `ZCU-FL`, `ECU-BD-DCM-FL`; `REQ-ZFL-FR-002` | [ISO 17987-2 preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+17987-2-2016.pdf) — accessed 2026-12-26 |

### 3.8 Environmental, EMC, thermal and power (`ENV`)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZFL-ENV-001` | `ZCU-FL` power envelope shall be 6-10 W nominal / 16 W peak during eFuse inrush *(illustrative)*; supply interface shall withstand 12 V system electrical loads incl. load dump and discontinuities per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26. | Bench power measurement and electrical-load qualification. | QM / P2 | `ZCU-FL`; `REQ-NW-ENV-001` | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) — accessed 2026-12-26 |
| `REQ-ZFL-ENV-002` | Parked quiescent contribution <= 5 mA *(illustrative)* via TC10 sleep, CAN FD partial networking and LIN sleep; whole-vehicle target <= 30 mA *(illustrative)*. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `ZCU-FL`; `REQ-NW-ENV-002` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |
| `REQ-ZFL-ENV-003` | `ZCU-FL` hardware shall meet [UN R10](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583) EMC and ISO 16750 / LV 124 component requirements *(variant-specific test plan pending)*; safety-island supply and consumer eFuse rails shall be physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D (supporting) / P2 | `ZCU-FL`; `REQ-NW-ENV-003` | [UN R10 (2026/2583)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583), [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) — accessed 2026-12-26 |
| `REQ-ZFL-ENV-004` | Above calibrated board temperature *(illustrative)*, non-safety comfort loads shall be derated or shed before any degradation of the safety island or TSN class-A forwarding; throttle thresholds are variant calibration *(assumption)*. | Thermal soak with stress workload; verify safety island and class-A windows remain active. | ASIL-B(D) / P2 | `ZCU-FL`; `REQ-NW-ENV-004` | [D7 domain](../domains/07-zonal-gateways-and-hpc.md) §3.8 |

---

## 4. V-Model Level Chain with Paired ATP / STP / ITP / UTP

The chain follows ASPICE 4.1 SYS.1/SYS.2/HWE/SWE.1-SWE.4 and the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1, preserving the `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP` ID schema of the v-model extension.

| Level | ID | Work product / statement | Paired test artifact | Trace to existing ID | Verification method |
|---|---|---|---|---|---|
| `DOM` | `DOM-ZFL-001` | Four-zone plus three-HPC superset, G1-G5 placement policy, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` scope | `ATP-ZFL-001` — OEM feature policy, regulatory scope and variant coverage review | `DOM-SDV-003`, `REQ-NW-CFG-001` | Acceptance review of variant matrix and placement gates |
| `SYS.1` | `SYS1-ZFL-001` | Safety goal: no single `ZCU-FL` fault shall violate braking, steering, airbag, HV or pyro safety goals; ASIL D *(illustrative)* | `ATP-ZFL-002` — vehicle-level HIL power-cut and safety-goal validation | `SF-SDV-001`, `REQ-ZFL-SF-001` | HARA/FTA and vehicle HIL safety validation |
| `SYS.1` | `SYS1-ZFL-002` | Customer-visible FL body/lighting/wake function and diagnostic usability across variants | `ATP-ZFL-003` — vehicle acceptance drive-cycle and workshop test | `UC-ZFL-001`, `UC-ZFL-002`, `UC-ZFL-008` | Vehicle acceptance test and diagnostic workshop check |
| `SYS.2` | `SYS2-ZFL-001` | TSR: FTTI <= 20 ms, heartbeat 20 ms / 3-miss debounce, safe state = comfort rails off + safety island hold *(illustrative)* | `STP-ZFL-001` — system fault-injection and timing test | `REQ-ZFL-SF-002`, `REQ-ZFL-PERF-003`, `REQ-NW-PERF-003` | System integration HIL with timestamped fault injection |
| `SYS.2` | `SYS2-ZFL-002` | Allocation to `ZCU-FL` host, rim LIN/CAN FD, dual TSN plane, `ECU-ZC-REF` baseline, G1/G4 boundaries | `STP-ZFL-002` — network topology, failover and FFI system test | `REQ-ZFL-IF-001`, `REQ-ZFL-SF-004`, `ZCU-FL` | Topology audit, plane A/B failover and FFI stress test |
| `HWE` | `HWE-ZFL-001` | Hardware requirements: lockstep safety island, independent supply/clock, HSM, smart power switches, TC10 PHY, ISO 16750/UN R10 | `ITP-ZFL-001` — hardware-in-loop electrical, EMC and fault-injection test | `REQ-ZFL-ENV-001`, `REQ-ZFL-ENV-003`, `HWE-SDV-002` | Bench electrical qualification, EMC chamber, lockstep injection |
| `SWE.1` | `SWE1-ZFL-001` | SSR: E2E/SecOC checks before actuation/forwarding, safe-default substitution, Dem reporting, secureTranslation | `ITP-ZFL-002` — SWC integration conformance and fault-injection test | `REQ-ZFL-FR-001`, `REQ-ZFL-SF-003`, `REQ-ZFL-SEC-002` | Integration test on target with corrupted PDU/MAC injection |
| `SWE.2` | `SWE2-ZFL-001` | Software architecture: 3 primary SWCs + `ECU-ZC-REF` baseline composition, RTE/VFB, CP BSW stack, partition mapping | `ITP-ZFL-003` — RTE integration, scheduling and resource headroom test | `REQ-ZFL-CFG-003`, `REQ-ZFL-SF-004`, `ARCH-ZFL-001` | RTE trace, WCET/CPU-load measurement, partition audit |
| `SWE.3` | `SWE3-ZFL-001` | Module/detailed design: runnables, state machines, dual-inverted safety storage, bounded loops, DTC/Dem contracts | `UTP-ZFL-001` — module unit tests and state-transition coverage | `REQ-ZFL-DIAG-002`, `MOD-ZFL-001` | Unit test with branch/MC-DC coverage *(ASIL-D target per ISO 26262-6)* |
| `SWE.4` | `SWE4-ZFL-001` | Code-level design: static allocation, MISRA C:2025 / CERT C guards, CRC/counter/MAC check before actuation | `UTP-ZFL-002` — code-level unit verification and static analysis | `REQ-ZFL-SF-003`, `REQ-ZFL-SEC-001` | Static analysis, unit fault injection, code review |

**Safety analysis link:** `HAZ-ZFL-001` (HARA for loss of FL zone supervision / corrupted FL wheel-speed signal / unintended eFuse rail activation) feeds `SYS1-ZFL-001`, `SYS2-ZFL-001`, `SWE1-ZFL-001` and `HWE-ZFL-001`; ASIL decomposition `D(D) + QM(D)` or `C(D) + A(D)` shall be justified by independence evidence per [ISO 26262-9](https://www.iso.org/standard/68392.html) — accessed 2026-12-26 *(decomposition scheme is an assumption pending safety case)*.

---

## 5. Per-SWC Design

Three primary SWCs are derived for `ZCU-FL`, aligned with the D7 SWC allocation (`SWC-ZC-RIM-IO`, `SWC-ZC-PWR-EFUSE`, `SWC-ZC-HB-SUP`, `SWC-NW-S2S-TRANS`, `SWC-NW-ROUTE-MATRIX`) plus the `ECU-ZC-REF` baseline composition.

| SWC | ASIL *(illustrative)* | Primary requirements | Core role |
|---|---|---|---|
| `SWC-ZFL-RIM-IO` | ASIL-D / SecOC | `REQ-ZFL-FR-001`, `REQ-ZFL-FR-002`, `REQ-ZFL-SF-003` | Regional I/O, LIN 2.2A master, actuator command supervision |
| `SWC-ZFL-PWR-EFUSE` | ASIL-D | `REQ-ZFL-FR-003`, `REQ-ZFL-ENV-002`, `REQ-ZFL-ENV-004` | Power distribution, eFuse supervision, wake/sleep sequencing |
| `SWC-ZFL-ZGW-TSN` | ASIL-D / SEC | `REQ-ZFL-FR-004`, `REQ-ZFL-PERF-001`, `REQ-ZFL-PERF-003`, `REQ-NW-SF-002` | Zone gateway, TSN bridge/FRER, gPTP client, S2S translation, heartbeat supervisor |

### 5.1 SWC-1 — `SWC-ZFL-RIM-IO` (Regional I/O & Actuator / LIN Master Control)

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  subgraph INPUTS["Upstream ports"]
    CAN["CAN FD rim PDU from PduR"]
    SOME["SOME/IP command from ZGW"]
    SENS["FL sensor signals"]
  end
  subgraph SWC["SWC-ZFL-RIM-IO ASIL-D partition"]
    E2E["E2E inverse transformer"]
    SEC["SecOC verify"]
    PL["Plausibility and debounce"]
    SAFE["Safe-default table"]
    SCH["LIN schedule master"]
    ACT["Actuator command arbiter"]
    DEM["Dem event reporter"]
  end
  subgraph OUTPUTS["Downstream ports"]
    LIN["LIN 2.2A clusters"]
    CANOUT["CAN FD rim response"]
    PUB["Zone state to ZGW"]
  end
  CAN --> E2E
  SOME --> SEC
  SENS --> PL
  E2E --> PL
  SEC --> PL
  PL -->|Valid| ACT
  PL -->|Invalid| SAFE
  SAFE --> ACT
  SAFE --> DEM
  ACT --> SCH
  ACT --> CANOUT
  SCH --> LIN
  ACT --> PUB
```

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  A["Receive rim PDU or command"] --> B{"E2E CRC counter DataID OK"}
  B -->|No| Z["Substitute configured safe default"]
  B -->|Yes| C{"SecOC MAC and freshness OK"}
  C -->|No| Z
  C -->|Yes| D{"Signal range and plausibility OK"}
  D -->|No| Z
  D -->|Yes| E{"Zone state permits actuation"}
  E -->|No| F["Hold last safe command and report block"]
  E -->|Yes| G{"eFuse rail enabled for target"}
  G -->|No| F
  G -->|Yes| H["Issue LIN schedule or CAN FD actuator frame"]
  Z --> Y["Report Dem DFC and increment error counter"]
  F --> Y
```

#### 5.1.3 Sequence diagram

```mermaid
sequenceDiagram
  participant APP as "HPC-CENTRAL or BCM logic"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant RIM as "SWC-ZFL-RIM-IO"
  participant BSW as "RTE COM PduR LinSM"
  participant SLV as "FL LIN slave actuator"
  participant DEM as "Dem"
  APP->>ZGW: SOME/IP DoorLockCommand E2E protected
  ZGW->>RIM: S/R command via VFB
  RIM->>RIM: Check E2E CRC counter DataID
  RIM->>BSW: Request LIN schedule slot
  BSW->>SLV: LIN header PID and command frame
  SLV-->>BSW: LIN response status
  BSW-->>RIM: Response timeout or checksum status
  alt Response invalid
    RIM->>DEM: Report LIN response DFC
    RIM->>ZGW: Publish safe-default actuator state
  else Response valid
    RIM->>ZGW: Publish confirmed actuator state
  end
```

#### 5.1.4 State machine view

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ACTIVE: RTE init and schedule table loaded
  ACTIVE --> DEGRADED: LIN bus-off or 3 frame errors
  ACTIVE --> SAFE_DEFAULT: E2E or SecOC or plausibility fail
  DEGRADED --> SAFE_DEFAULT: Debounce expiry
  SAFE_DEFAULT --> ACTIVE: Fault cleared and 5 valid frames
  ACTIVE --> SLEEP: LIN Go-to-Sleep and no pending command
  SLEEP --> ACTIVE: LIN wake or CAN FD partial networking wake
  SAFE_DEFAULT --> [*]: Reset or eFuse rail off
```

#### 5.1.5 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | CAN FD rim ISignalIPdus via PduR (E2E + SecOC); SOME/IP door/lock/lighting events via `SWC-ZFL-ZGW-TSN`; raw FL sensor signals; eFuse rail-enable status from `SWC-ZFL-PWR-EFUSE`; `StbM` time base |
| Outputs | LIN 2.2A master headers + command frames; CAN FD rim actuator frames; `ZoneActuatorState` and `ZoneSensorState` SOME/IP events; Dem events |
| Scheduling | 10 ms cyclic main runnable *(illustrative)* on ASIL-D partition; LIN schedule table managed by LinSM at 1-20 kbit/s per [LIN 2.2A](https://www.lin-cia.org/standards) — accessed 2026-12-26; WCET <= 2 ms *(illustrative)*; interrupt-triggered E2E/SecOC check on reception |
| Calibration *(illustrative)* | `RimDebounceCount` = 3, `SensorTimeoutMs` = 100, `PlausibilityRateLimit` per signal, `SafeDefaultSubstitute` per actuator, `LinResponseTimeoutMs` = 50 |
| Failure modes | E2E CRC/counter/DataID mismatch; SecOC MAC/freshness failure; LIN no-response or checksum error; CAN FD bus-off; stuck actuator feedback; invalid safe-default table CRC |
| Safe state | Substitute configured safe default, inhibit rim actuation, report Dem DFC; never forward invalid PDU (`REQ-ZFL-FR-001`) |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87` (lost communication with BCM), `U1001-87` (LIN cluster 1 no response), `U1002-68` (E2E/SecOC invalid PDU), `C10A1-2F` (FL lamp plausibility); services `0x19` ReadDTCInformation, `0x22` DID `0xF19A` LIN cluster health, `0x2F` I/O Control gated by `0x29` Authentication, `0x31` RID self-test |

### 5.2 SWC-2 — `SWC-ZFL-PWR-EFUSE` (Power Distribution / eFuse & Sleep-Wake Supervision)

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  subgraph WAKE["Wake sources"]
    PEPS["Authenticated PEPS wake"]
    CANW["CAN FD partial networking wake"]
    TC10["TC10 Ethernet wake"]
    TIMER["Scheduled timer"]
  end
  subgraph SWC["SWC-ZFL-PWR-EFUSE ASIL-D"]
    ATTR["Wake source attribution"]
    SEQ["Rail sequence arbiter"]
    TRIP["Overcurrent and thermal supervisor"]
    DUAL["Dual-inverted safety rail state"]
    SLEEP["Sleep readiness and quiescence"]
    DEM["Dem event reporter"]
  end
  subgraph HW["Power hardware"]
    SPI["SPI smart power switch array"]
    PMIC["PMIC and safety island supply"]
    RAILS["FL comfort and lighting rails"]
  end
  PEPS --> ATTR
  CANW --> ATTR
  TC10 --> ATTR
  TIMER --> ATTR
  ATTR --> SEQ
  SEQ --> DUAL
  TRIP --> DUAL
  DUAL --> SPI
  SPI --> RAILS
  PMIC --> SEQ
  SEQ --> SLEEP
  SLEEP --> DEM
  TRIP --> DEM
```

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  A["Wake event or cyclic supervisor tick"] --> B{"Wake source authenticated"}
  B -->|No| X["Ignore wake and keep sleep state"]
  B -->|Yes| C{"Supply voltage in valid range"}
  C -->|No| Y["Inhibit non-safety rails and report undervoltage"]
  C -->|Yes| D{"Load channel current below trip threshold"}
  D -->|No| E["Disable channel latch and isolate rail"]
  D -->|Yes| F{"Board temperature below derate threshold"}
  F -->|No| G["Shed lowest priority comfort rail"]
  F -->|Yes| H["Enable rail sequence and set dual-inverted state"]
  E --> Z["Dem eFuse trip DFC and freeze-frame"]
  G --> Z
  H --> Q{"Sleep request and all nodes quiescent"}
  Q -->|No| A
  Q -->|Yes| S["Issue LIN Go-to-Sleep and TC10 sleep"]
```

#### 5.2.3 Sequence diagram

```mermaid
sequenceDiagram
  participant SRC as "Authenticated wake source"
  participant PWR as "SWC-ZFL-PWR-EFUSE"
  participant SW as "Smart power switch array"
  participant ISL as "Safety island"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant DEM as "Dem"
  SRC->>PWR: Wake event and source ID
  PWR->>PWR: Verify authentication and supply range
  PWR->>SW: Enable safety-island and controller rails first
  SW-->>PWR: Power-good status
  PWR->>ISL: Release reset and check dual-inverted state
  PWR->>SW: Staged enable of FL comfort and lighting rails
  SW-->>PWR: Channel current and temperature telemetry
  alt Overcurrent detected
    SW-->>PWR: Trip status channel N
    PWR->>SW: Latch channel N off
    PWR->>DEM: Report eFuse trip DFC
    PWR->>ZGW: Publish degraded eFuseStatus
  else Normal
    PWR->>ZGW: Publish eFuseStatus all rails OK
  end
```

#### 5.2.4 State machine view

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> WAKE_ATTRIB: Authenticated wake event
  SLEEP --> SLEEP: Unauthenticated wake ignored
  WAKE_ATTRIB --> STAGED_ENABLE: Supply valid and wake attributed
  WAKE_ATTRIB --> UNDERVOLTAGE_HOLD: Supply out of range
  STAGED_ENABLE --> RUN: All required rails power-good
  STAGED_ENABLE --> FAULT_ISOLATED: eFuse trip during inrush
  RUN --> FAULT_ISOLATED: Channel overcurrent or overtemperature
  RUN --> THERMAL_DERATE: Board temperature above threshold
  THERMAL_DERATE --> RUN: Temperature recovered
  FAULT_ISOLATED --> RUN: Channel latched off and remaining rails healthy
  RUN --> SLEEP_PREP: Sleep request and no active load
  SLEEP_PREP --> SLEEP: LIN Go-to-Sleep and TC10 sleep confirmed
  UNDERVOLTAGE_HOLD --> STAGED_ENABLE: Supply recovered
```

#### 5.2.5 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | Wake lines / CAN FD PN / TC10 / timer; PMIC supply voltage and reset status; SPI current and temperature telemetry per eFuse channel; sleep readiness from `SWC-ZFL-RIM-IO` and `SWC-ZFL-ZGW-TSN` |
| Outputs | SPI rail-enable and latch-reset commands; `eFuseStatus` E2E-protected signal; dual-inverted safety-rail state to safety island; Dem events; wake-source attribution to `ECU-NW-CGW` |
| Scheduling | 5 ms cyclic telemetry supervision *(illustrative)*, WCET <= 1 ms *(illustrative)*, ASIL-D partition; wake attributed in interrupt context with bounded deferral; sleep check at 100 ms *(illustrative)* |
| Calibration *(illustrative)* | `RailSequenceDelayMs` per rail, `OvercurrentTripUs`, `OvertemperatureThresholdDegC`, `DerateshedPriorityTable`, `SleepDebounceMs` = 500, `QuiescentTargetMa` = 5 |
| Failure modes | SPI comm loss to smart switches; stuck-on rail MOSFET; false wake attribution; inrush overcurrent trip; board overtemperature; dual-inverted state disagreement |
| Safe state | Latch affected channel off; retain safety-island supply; dual-inverted mismatch drives zone degraded state within FTTI <= 20 ms *(illustrative)* |
| DTC / UDS *(illustrative OEM-specific mapping)* | `B11E0-13` (eFuse channel open/short), `B11E1-0B` (overtemperature derate), `U0100-87` (PMIC/SPI comm loss), `B11E2-62` (wake signal plausibility); DID `0xF190` rail state, `0xF19C` quiescence telemetry, RID `0x0302` rail isolation self-test; write services gated by `0x29` |

### 5.3 SWC-3 — `SWC-ZFL-ZGW-TSN` (Zone Gateway / TSN Bridge & Failover)

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  subgraph NORTH["Backbone and time"]
    PA["TSN plane A 1000BASE-T1"]
    PB["TSN plane B 1000BASE-T1"]
    GPTP["gPTP client and StbM"]
  end
  subgraph SWC["SWC-ZFL-ZGW-TSN ASIL-D and SEC"]
    RT["CRC-protected route table"]
    SEC["SecOC and service allowlist"]
    QBV["802.1Qbv schedule and Qci policer"]
    FRER["802.1CB FRER replicate and eliminate"]
    S2S["CP to AP Translation SWC"]
    HB["ZoneHeartbeat and 3-miss debounce"]
    DEM["Dem and security event reporter"]
  end
  subgraph SOUTH["Rim and diagnostics"]
    RIM["SWC-ZFL-RIM-IO"]
    DCM["Dcm and Dem routing"]
    REF["ECU-ZC-REF baseline SWCs"]
  end
  PA --> QBV
  PB --> QBV
  GPTP --> QBV
  QBV --> FRER
  FRER --> RT
  RT --> SEC
  SEC --> S2S
  S2S --> RIM
  S2S --> DCM
  S2S --> REF
  RIM --> S2S
  REF --> S2S
  HB --> DCM
  HB --> DEM
  RT --> DEM
  SEC --> DEM
```

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  A["Frame or SOME/IP event arrival"] --> B{"Route table CRC valid"}
  B -->|No| X["Fail-no-forward and report Dem"]
  B -->|Yes| C{"Service ID and PDU in allowlist"}
  C -->|No| Y["Drop frame and log security event"]
  C -->|Yes| D{"E2E and SecOC valid"}
  D -->|No| Z["Safe-default substitution and Dem DFC"]
  D -->|Yes| E{"gPTP sync status valid"}
  E -->|No| W["Mark timestamp untrusted and inhibit fusion forwarding"]
  E -->|Yes| F{"Plane A link healthy"}
  F -->|Yes| G["FRER replicate on A and B and schedule in Qbv window"]
  F -->|No| H["Failover to plane B and report link DFC"]
  G --> I{"Signal or service translation required"}
  I -->|Yes| J["Recalculate E2E CRC and SecOC MAC per safeTranslation"]
  I -->|No| K["Forward unchanged"]
  J --> L["Publish SOME/IP or rim PDU"]
  K --> L
```

#### 5.3.3 Sequence diagram

```mermaid
sequenceDiagram
  participant GM as "ECU-NW-TSYNC gPTP grandmaster"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant SW as "802.1Qbv gate schedule"
  participant HB as "HPC-CENTRAL heartbeat consumer"
  participant DEM as "Dem"
  GM->>ZGW: Sync and Follow_Up
  ZGW->>SW: Align local schedule to StbM time
  ZGW->>HB: ZoneHeartbeat every 20 ms E2E protected
  HB-->>ZGW: Heartbeat acknowledgement or subscription
  alt Plane A link loss
    SW->>ZGW: Link-down notification plane A
    ZGW->>SW: Failover to plane B and FRER elimination
    ZGW->>DEM: Report plane A link DFC
  else gPTP Announce timeout
    GM--xZGW: Announce missing
    ZGW->>ZGW: Enter holdover and mark time untrusted
    ZGW->>DEM: Report sync status DFC
  end
```

#### 5.3.4 Timing view (gPTP and Qbv alignment)

```mermaid
flowchart LR
  GM["ECU-NW-TSYNC gPTP grandmaster"] --> ZGW["ZCU-FL gPTP client and StbM"]
  ZGW --> SW["802.1Qbv protected class A window"]
  ZGW --> HB["HPC-CENTRAL heartbeat consumer"]
  GM --> HB
```

#### 5.3.5 State machine view

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> SYNCING: Route table CRC OK and TSN ports up
  BOOT --> NO_ROUTE: Route table CRC fail
  SYNCING --> NOMINAL: gPTP synced and BMCA converged
  SYNCING --> HOLDOVER: Announce timeout
  NOMINAL --> PLANE_B_ONLY: Plane A link loss
  PLANE_B_ONLY --> NOMINAL: Plane A recovered
  NOMINAL --> DEGRADED_ZONE: 3 heartbeat misses or safety island trip
  HOLDOVER --> DEGRADED_ZONE: Holdover timer expired
  DEGRADED_ZONE --> NOMINAL: Fault cleared and heartbeat restored
  NO_ROUTE --> [*]: Last-known-good restore or safe boot
```

#### 5.3.6 Ports, scheduling, calibration and failure modes

| Aspect | Specification |
|---|---|
| Inputs | Dual 1000BASE-T1 TSN ports (plane A/B); gPTP Sync/Follow_Up/Announce; CAN FD/LIN rim PDUs via `SWC-ZFL-RIM-IO`; `ECU-ZC-REF` baseline PDUs; signed route table and Qbv schedule; UDS diagnostic requests |
| Outputs | Time-aware scheduled frames, FRER R-TAG replicas/eliminated frames; SOME/IP events and OfferService/SubscribeEvent via SOME/IP-SD; `ZoneHeartbeat`; translated rim PDUs with recalculated E2E/SecOC; StbM-synchronised security events |
| Scheduling | gPTP event processing in TSN MAC interrupt context; `ZoneHeartbeat` 20 ms cyclic *(illustrative)*; route-table and allowlist check inline before forwarding; Qbv gate schedule generated from signed traffic matrix per [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/) — accessed 2026-12-26 |
| Calibration *(illustrative)* | `HeartbeatPeriodMs` = 20, `HeartbeatMissDebounce` = 3, `HoldoverTimeoutMs`, `FrerEliminationWindowMs`, `QbvCycleTimeUs`, `RouteTableCrcPoly`, `PolicerBucketSize` |
| Failure modes | Route-table CRC mismatch; unauthorised SOME/IP service offer; E2E/SecOC failure across S2S boundary; gPTP Announce timeout / grandmaster change; plane A or B link loss; FRER elimination gap; heartbeat loss |
| Safe state | Fail-no-forward on invalid route table; retain last-known-good table; drop unauthorised frames; zone degraded state with comfort rails off and safety island holding safe state |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U0140-87` (zone communication loss, receiver-side), `U1003-68` (route-table CRC), `U1004-68` (E2E/SecOC across translation), `U1005-87` (heartbeat loss), `U1006-1C` (gPTP sync status invalid), `U1007-87` (plane A/B link loss); DID `0xF19E` TSN sync status, `0xF19F` FRER counters, `0xF1A0` route-table CRC; RID `0x0303` FRER self-test; `0x28`/`0x85` during OTA per `REQ-ZFL-DIAG-003` |

---

## 6. Cross-SWC Interaction and Diagnostic / OTA Sequence

```mermaid
sequenceDiagram
  participant TST as "Workshop tester via ECU-NW-DIAG"
  participant DCM as "ZCU-FL Dcm"
  participant PWR as "SWC-ZFL-PWR-EFUSE"
  participant RIM as "SWC-ZFL-RIM-IO"
  participant ZGW as "SWC-ZFL-ZGW-TSN"
  participant ISL as "Safety island"
  TST->>DCM: 0x10 0x02 ProgrammingSession
  DCM->>DCM: 0x29 Authentication challenge and response
  DCM->>PWR: 0x28 disable non-safety comm and verify standstill
  DCM->>ZGW: 0x85 02 suspend DTC recording
  TST->>DCM: 0x34-0x37 signed A/B image transfer
  DCM->>ISL: Verify signature and stage inactive slot
  alt Image CRC or signature fail
    ISL->>DCM: Rollback to last-known-good slot
    DCM->>TST: Negative response 0x22 conditions not correct
  else Image valid
    DCM->>ZGW: 0x85 01 and 0x28 01 restore communication and DTC
    DCM->>TST: 0x10 0x01 and periodic reset 0x11 0x01
  end
```

*Sequence basis:* `UC-ZFL-007`, `REQ-ZFL-DIAG-003`, `REQ-ZFL-SEC-001`, `REQ-ZFL-SEC-003`.

---

## 7. Failure-Mode, Safe-State and Calibration Backlog

| Hazard / fault | Detection mechanism | FTTI *(illustrative)* | Safe state | DTC / Dem DFC |
|---|---|---|---|---|
| Corrupted E2E/SecOC PDU on FL wheel speed | E2E Transformer CRC/counter/DataID + SecOC MAC | <= 20 ms | Safe-default substitution; inhibit fusion forwarding | `U1002-68` *(illustrative)* |
| LIN cluster bus-off or slave no-response | LinSM + 3-frame debounce *(illustrative)* | <= 60 ms *(illustrative)* | Safe-default actuator state; cluster isolated | `U1001-87` *(illustrative)* |
| eFuse channel short circuit / overcurrent | Smart switch current sense and latch | Calibrated trip *(illustrative)* | Channel latched off; safety rail retained | `B11E0-13` *(illustrative)* |
| Dual-inverted safety-state mismatch | Safety island hardware comparison | <= 20 ms | Zone degraded; comfort rails off | Safety-island DFC *(illustrative)* |
| gPTP Grandmaster loss | Announce timeout + holdover timer | Holdover *(illustrative)* | Time marked untrusted; fusion inhibited | `U1006-1C` *(illustrative)* |
| Route-table CRC mismatch or unlisted service | Static CRC + allowlist before forwarding | Immediate | Fail-no-forward; last-known-good table | `U1003-68` / security event *(illustrative)* |
| Loss of `ZCU-FL` supply | Safety island independent supply / other ZCU heartbeat | 3-miss / 60 ms *(illustrative)* | Local G1/G4 paths unaffected; other zones degraded | `U0140-87` receiver-side *(illustrative)* |

**Open calibration ledger:** LIN schedule-table timing per variant; eFuse trip curves and inrush sequencing; Qbv gate-cycle and guard-band tuning; FRER elimination window; gPTP holdover budget; heartbeat debounce and wake-latency targets; thermal derate thresholds; quiescent-current allocation; ASIL decomposition independence evidence; FFI partition proof; HARA/TARA sign-off; DoIP/TLS policy enablement; ISO 16750 / LV 124 / UN R10 qualification plan. All remain *(assumption)* / *(illustrative)* pending bench, HIL and vehicle measurement.

---

## Reality Cross-Check

- The four-zone plus three-HPC topology and the `ZCU-FL` canonical entry are a **derived engineering reference architecture**, not a bill of materials of one production vehicle; variant subsets are selected from the 153-ID [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and `DOM-SDV-003`.
- **Standard-defined facts verified against primary sources:** AUTOSAR CP R24-11 places signal-to-service translation in an Application SWC (Translation Software Component) above the RTE and requires recalculation of E2E CRC/MAC and SecOC/TLS MAC when the payload byte layout changes (`safeTranslation`, `secureTranslation`); E2E Transformer is invoked by RTE and its return codes must be evaluated by the receiving SWC; IEEE 802.1AS-2025 defines gPTP timing and best timeTransmitter selection with sub-microsecond accuracy cited by IEEE SA; IEEE 802.1DG-2025 defines the automotive TSN profile; LIN 2.2A / ISO 17987 specifies single-master schedule-table communication at 1-20 kbit/s, <= 16 nodes, 40 m bus length and wake-up/Go-to-Sleep; ISO 26262-3/-4 define HARA, safety goals, TSR and technical safety concept; ISO 16750-2:2023 defines 12 V electrical loads; UN R10 governs EMC.
- **Contradiction resolved:** `ZCU-FL` is simultaneously a gateway and a regional I/O/power controller, but ASIL-D safety is **not** delegated to its Ethernet/LIN rim path. G1/G4 local safety paths stay independent, matching `REQ-NW-SF-001` and `REQ-ZFL-SF-001`; the safety island supervises the zone without being the sole actuator loop.
- **Contradiction resolved:** `ECU-ZC-REF` appears in the catalogue with host `ZCU-FL`; it is treated as a software baseline composition on the same hardware, not a second physical controller *(assumption)*, so it inherits `ZCU-FL` partition boundaries and degraded-zone safe state.
- **Contradiction resolved:** SOME/IP-SD and DDS are distinct middleware bindings; `ZCU-FL` performs allowlisted SOME/IP/S2S gateway functions and does not assume a single unified service-discovery protocol. DoIP base transport provides neither authentication nor encryption by itself; `0x29` Authentication and optional TLS on port 3496 are explicit engineering decisions in `REQ-ZFL-SEC-003`/`REQ-ZFL-CFG-004`.
- No ASIL rating, FTTI, bus load, latency, current, power, memory or threshold in this dossier is a certified OEM value; all unsourced numbers are marked *(illustrative)* or *(assumption)* and require HARA, TARA, timing, traffic-matrix, thermal and hardware-qualification verification on the selected silicon and variant.

## References

1. AUTOSAR — R24-11 CP Layered Software Architecture (Signal-Service-Translation) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR — R24-11 CP System Template §6.16 (Signal/Service Translation, `safeTranslation`, `secureTranslation`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR — R24-11 CP SWS E2E Transformer — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf> — accessed 2026-12-26.
4. AUTOSAR — R24-11 CP SWS Secure Onboard Communication — <https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
5. AUTOSAR — R24-11 CP SWS Diagnostic Communication Manager (UDS `0x29` / `0x27`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.
6. AUTOSAR — R24-11 FO SOME/IP Protocol and SOME/IP-SD — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf> ; <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf> — accessed 2026-12-26.
7. IEEE SA — IEEE 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications — <https://standards.ieee.org/ieee/802.1AS/11968/> — accessed 2026-12-26.
8. IEEE SA — IEEE 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480/> — accessed 2026-12-26.
9. IEEE 802.1 TSN Task Group — base standards incl. 802.1Qbv, 802.1Qci, 802.1CB and sub-microsecond timing note — <https://1.ieee802.org/tsn/> ; <https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications/> — accessed 2026-12-26.
10. LIN / ISO 17987 standards overview (LIN 2.2A, 1-20 kbit/s, transport and network layer services) — <https://www.lin-cia.org/standards> ; <https://webstore.ansi.org/preview-pages/ISO/preview_ISO+17987-2-2016.pdf> — accessed 2026-12-26.
11. ISO — ISO 26262-3:2018 Concept phase and ISO 26262-4:2018 Product development at the system level — <https://www.iso.org/standard/68385.html> ; <https://www.iso.org/standard/68386.html> — accessed 2026-12-26.
12. ISO — ISO 14229-1:2020 UDS and ISO 13400-2:2025 DoIP — <https://www.iso.org/standard/72439.html?browse=tc> ; <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
13. ISO — ISO/SAE 21434:2021 Road vehicle cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
14. ISO — ISO 16750-1:2023 General and ISO 16750-2:2023 Electrical loads — <https://www.iso.org/standard/77578.html> ; <https://www.iso.org/standard/76119.html> — accessed 2026-12-26.
15. EUR-Lex — UN Regulation No. 10 electromagnetic compatibility (2026/2583) — <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42026X2583> — accessed 2026-12-26.

