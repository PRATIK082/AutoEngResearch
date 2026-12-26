# D7 — Zonal Gateways, Central HPC & Networking

**Level:** DOM / SYS.1 / SYS.2 / HWE  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) · [level-chain.md](../level-chain.md) · [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md)  
**Network alignment:** [book/03b-networks/README.md](../../03b-networks/README.md) · [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md)  
**Companion:** [08-safety-cyber-ota-diagnostics.md](./08-safety-cyber-ota-diagnostics.md) · [modules/01-zone-io-and-actuation.md](../modules/01-zone-io-and-actuation.md) · [modules/02-power-modes-and-energy-orchestration.md](../modules/02-power-modes-and-energy-orchestration.md)

---

## 1. Scope and requirement trace

This page covers the **14 canonical D7 entries** of the 153-entry catalogue: four physical zonal controllers, three high-performance compute hosts, and seven networking/time/diagnostics virtual ECUs consolidated around the central compute node. D7 is the structural backbone of `DOM-SDV-001`: four corner zones, one middle orchestration HPC and two upper compute HPCs, joined by a deterministic switched Ethernet fabric. It also realises `DOM-SDV-003` (placement gates G1–G5), `DOM-SDV-004` (ISO 26262 / ISO/SAE 21434 / UNECE R155 / AUTOSAR conventions), `SYS1-SDV-001`, `SYS1-SDV-002`, `SYS2-SDV-001`, `SYS2-SDV-003`, `NFR-SDV-001`..`NFR-SDV-003`, `IF-SDV-001`..`IF-SDV-004`, `SF-SDV-001`/`SF-SDV-002`, `HWE-SDV-001`/`HWE-SDV-003`, `ALG-SDV-001`/`ALG-SDV-002`, `SWE1-SDV-001`/`SWE2-SDV-001`, and `SEC-SDV-002`. Network path and bus IDs `NET-TOPO-001`..`NET-TOPO-016` and domain requirements `DOM-NET-001`..`DOM-NET-004`, `SYS1-NET-001`..`SYS1-NET-003`, `SYS2-NET-001`..`SYS2-NET-005` follow [book/03b-networks/README.md](../../03b-networks/README.md) and its level chain `book/03b-networks/level-chain.md`, with topology variant alignment to `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.

The governing architectural rule is **determinism before consolidation**: a ZCU may aggregate regional I/O and migrate body/comfort logic, but ASIL-D *(illustrative)* braking, steering, airbag and HV contactor actuators remain locally controlled on safety-island ECUs with independent supply, clock and hard-wired safe-state outputs (`SF-SDV-002`, `HWE-SDV-002`). D7 therefore provides transport, time, segmentation, orchestration and supervision — never the sole execution path for a time-critical actuator loop.

## 2. D7 topology and inter-ECU architecture

```mermaid
flowchart LR
  subgraph UPPER["Upper HPC tier"]
    HPC_ADAS["HPC-ADAS fusion planning and ADS supervision"]
    HPC_COCKPIT["HPC-COCKPIT IVI cluster and graphics"]
  end
  subgraph MIDDLE["Middle orchestration tier"]
    HPC_CENTRAL["HPC-CENTRAL vehicle orchestration and energy"]
    CGW["ECU-NW-CGW central gateway and routing"]
    SW["ECU-NW-SW TSN switch fabric"]
    FW["ECU-NW-FW firewall and security"]
    BGW["ECU-NW-BGW service gateway vECU"]
    TSYNC["ECU-NW-TSYNC gPTP grandmaster vECU"]
    DIAG["ECU-NW-DIAG DoIP router ECU"]
  end
  subgraph ZONES["Four corner zone controllers"]
    ZCU_FL["ZCU-FL front-left I/O and gateway"]
    ZCU_FR["ZCU-FR front-right I/O and gateway"]
    ZCU_RL["ZCU-RL rear-left I/O and gateway"]
    ZCU_RR["ZCU-RR rear-right I/O and gateway"]
  end
  subgraph EDGE["Local safety island not mediated by D7"]
    ESC["ECU-CH-ESC and ECU-CH-BBW"]
    EPS["ECU-CH-EPS"]
    MCU["ECU-PT-MCU and ECU-PT-BMS"]
  end
  HPC_ADAS -- "10GBASE-T1 TSN ring A" --> SW
  HPC_COCKPIT -- "1000BASE-T1 ring A" --> SW
  HPC_CENTRAL -- "1000BASE-T1 dual uplink" --> SW
  CGW --- SW
  FW --- SW
  BGW --- SW
  TSYNC --- SW
  DIAG --- SW
  SW -- "1000BASE-T1 ring A and B" --> ZCU_FL
  SW -- "1000BASE-T1 ring A and B" --> ZCU_FR
  SW -- "1000BASE-T1 ring A and B" --> ZCU_RL
  SW -- "1000BASE-T1 ring A and B" --> ZCU_RR
  ZCU_FL -- "CAN FD and LIN front-left rim" --> ESC
  ZCU_FR -- "CAN FD and LIN front-right rim" --> EPS
  ZCU_RL -- "CAN FD and LIN rear-left rim" --> MCU
  ZCU_RR -- "CAN FD and LIN rear-right rim" --> MCU
  HPC_ADAS -. "Direct ASIL-D safety channel illustrative" .-> ESC
  HPC_ADAS -. "Direct ASIL-D safety channel illustrative" .-> EPS
  DIAG -- "OBD DoIP port" --> EXT["Workshop diagnostic tester"]
```

Two physically separated TSN switch planes (ring A and ring B) *(assumption)* carry redundant paths for critical streams using IEEE 802.1CB frame replication and elimination (`NET-TOPO-012`). `HPC-CENTRAL` owns the orchestration plane; `ECU-NW-CGW` is the protocol-translation and diagnostic boundary; `ECU-NW-SW` performs deterministic scheduling; `ECU-NW-TSYNC` supplies the single gPTP time base; `ECU-NW-FW` and `ECU-NW-BGW` enforce deny-by-default segmentation and service visibility across the six trust zones *(assumption)* documented in `DOM-NET-001` and `SEC-NET-101`..`SEC-NET-105`.

## 3. Per-ECU canonical coverage (14 D7 IDs)

| Canonical ID | Canonical name and host | Primary inputs | Primary outputs and services | SoC class *(illustrative)* | Stack | Safety *(illustrative)* | Gate / placement |
|---|---|---|---|---|---|---|---|
| `ZCU-FL` | Front-Left Zonal Controller / Gateway · `ZCU-FL` | Left headlamp status, FL door/latch, FL wheel speed, FL radar/camera raw stream, V2X front radio | CAN FD/LIN rim actuation, eFuse group control, SOME/IP zone state, Dem/OTA staging, local power supervision | S32G / S32Z plus AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN, AUTOSAR CP | ASIL-D | G2 (+ G4 for safety-island supervision); ZCU |
| `ZCU-FR` | Front-Right Zonal Controller / Gateway · `ZCU-FR` | Right headlamp, FR door/mirror, steering-column switches, FR corner radar, front ambient temperature | Rim actuation, steering-column interface, sensor pre-aggregation, SOME/IP zone state, OTA staging | S32G / S32Z plus AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN, AUTOSAR CP | ASIL-D | G2 (+ G4 for safety-island supervision); ZCU |
| `ZCU-RL` | Rear-Left Zonal Controller / Gateway · `ZCU-RL` | RL door/seat, EPB status, fuel/supply module, RL wheel speed, rear-left lighting | Rim actuation, EPB gateway, local eFuse groups, SOME/IP zone state, OTA staging | S32G / S32Z plus AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN, AUTOSAR CP | ASIL-D | G2 (+ G4 for EPB safety gateway); ZCU |
| `ZCU-RR` | Rear-Right Zonal Controller / Gateway · `ZCU-RR` | Tailgate, RR door/seat, rear lighting, SCR/AEX modules, RR wheel speed | Rim actuation, tailgate and aftertreatment gateway, SOME/IP zone state, OTA staging | S32G / S32Z plus AURIX safety island | 1000BASE-T1, CAN FD, LIN, TSN, AUTOSAR CP | ASIL-D | G2 (+ G4 for charge-port HVIL gateway); ZCU |
| `HPC-CENTRAL` | Central Vehicle / Orchestration HPC · `HPC-CENTRAL` | Zone states, driver/vehicle mode, energy/thermal telemetry, OTA campaign manifest, security events | Power-mode arbitration, energy/thermal strategy, VHM aggregation, OTA and diagnostics orchestration, fail-safe coordination | Dual high-performance SoC plus safety MCU | AUTOSAR AP, SOME/IP, TSN, gPTP client | ASIL-D supervisor *(illustrative)* | G3 (+ G4 with `ECU-SY-SAFE`); HPC |
| `HPC-ADAS` | ADAS / Automated Driving HPC · `HPC-ADAS` | gPTP-stamped camera/radar/LiDAR feeds, HD map, V2X messages, driver-monitoring state | Sensor fusion, behaviour planning, ADS supervision, constrained torque/brake/steer requests to safety island | Dual ADAS SoC plus safety island | DDS, AUTOSAR AP, TSN, E2E | ASIL-D / SIL *(illustrative)* | G3 + G4 (supervisor on safety island); HPC |
| `HPC-COCKPIT` | Cockpit / Infotainment HPC · `HPC-COCKPIT` | Cluster/HUD/IVI requests, voice/gesture, DMS video, navigation, media | Graphics compositing, ASIL-B warning overlay, HMI state to `HPC-CENTRAL`, rear-seat services | Cockpit SoC plus hypervisor | SOME/IP, AUTOSAR AP, QNX/Linux *(assumption)* | ASIL-B | G3 (+ G4 for ASIL-B partition); HPC |
| `ECU-NW-CGW` | Central Gateway ECU · `HPC-CENTRAL` | CAN FD trunks, LIN diagnostics, DoIP frames, SOME/IP service announcements | CAN/Ethernet signal translation, PDU routing matrix, gateway firewall rules, diagnostic address mapping | S32G3 | CAN FD, LIN, Ethernet, DoIP, SecOC | ASIL-D | G3 + G4; SHARED (HPC partition plus independent safety gate) |
| `ECU-NW-FW` | Firewall & Security ECU · `HPC-CENTRAL` | All inter-zone Ethernet frames, IDS taps, DoIP activation attempts | MACsec/IPsec policy enforcement, VLAN trust-zone filtering, rate limits, security event forwarding | S32G3 plus HSM | MACsec, IPsec, SecOC, IDS | ASIL-B / SEC | G3; HPC |
| `ECU-NW-SW` | Ethernet / TSN Switch ECU · `HPC-CENTRAL` | Ingress frames from HPCs, ZCUs and diagnostic port | 802.1Qbv time-aware shaping, 802.1Qci per-stream filtering/policing, 802.1CB FRER, 802.1AS gPTP transit | TSN switch silicon | 802.1Qbv/Qci/CB, gPTP, VLAN | ASIL-B | G3; HPC |
| `ECU-NW-BGW` | Backbone / Service Gateway vECU · `HPC-CENTRAL` | SOME/IP-SD offers/subscribe events, DDS participants | Service discovery arbitration, SOME/IP↔DDS bridge, service allowlist, health of service endpoints | HPC partition | SOME/IP-SD, DDS bridge, AUTOSAR AP | ASIL-B | G3; HPC |
| `ECU-NW-TSYNC` | Time Sync / gPTP Grandmaster vECU · `HPC-CENTRAL` | GNSS 1PPS, gyro/clock holdover, 802.1AS Announce/Sync/Follow_Up | gPTP grandmaster time base, StbM time base, CAN time-sync reference, sync-status flags | HPC partition plus GNSS receiver | IEEE 802.1AS, CAN time sync, StbM | ASIL-D fusion timebase *(illustrative)* | G3; HPC |
| `ECU-NW-DIAG` | Diagnostics / DoIP Router ECU · `HPC-CENTRAL` | External DoIP discovery/routing activation, UDS requests | Logical-address routing to ZCU/edge ECUs, OBD connector gateway, diagnostic session supervision, NRC wrapping | S32G3 | DoIP ISO 13400, UDS ISO 14229, ISO-TP | ASIL-B | G3; HPC |
| `ECU-ZC-REF` | Zone Controller baseline package · `ZCU-FL` | Legacy BCM inputs retained from `ecus/zone-controller` baseline | Baseline gateway, I/O, power and update SWCs; reference for `ZCU-FL` migration | S32G / S32K3 | CAN FD, LIN, Ethernet, AUTOSAR CP | ASIL-B | G2; ZCU software partition on `ZCU-FL` |

**Derivation note:** `ECU-ZC-REF` is the **baseline software package reference** (`ecus/zone-controller` plus `USER-21` BCM) and shares the `ZCU-FL` physical host; it is counted as a distinct canonical entry for traceability and is explicitly **not a second hardware box** *(assumption)*. On `ZCU-FL`, `ECU-ZC-REF` supplies the baseline I/O, gateway, power-distribution and update SWCs that are extended by `ZCU-FL` into the four-zone SDV role; it remains non-ASIL-D and never executes a safety-actuator loop on its own (G2). `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS` and `HPC-COCKPIT` originate from `DERIVED (SDV core)` rather than `USER-01..58`; `ECU-NW-CGW` maps from `USER-55`, `ECU-NW-FW` from `USER-56`, and `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG` are derived additions required for deterministic service routing. Gate paths match [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) section 4.

### 3.1 Per-ECU components, security, OTA/diagnostics, failure mode and safe state

Every D7 canonical ID is covered below; SoC class and stack are given in section 3 and section 6, and component/power figures are *(illustrative)* / *(assumption)* pending variant BOM sign-off.

| Canonical ID | Core components *(illustrative)* | Security controls | OTA / diagnostics role | Failure mode and detection | Safe state and recovery |
|---|---|---|---|---|---|
| `ZCU-FL` | S32G/S32Z app MCU, AURIX safety island, 2x CAN FD + LIN transceivers, 1000BASE-T1 PHY with TC10, eFuse/high-side drivers, HSM, PMIC, wake receiver | Secure boot, MACsec on uplink, SecOC on rim CAN FD, eFuse channel lock | Inactive-slot staging for FL rim SWC, UDSonCAN/UDSonLIN proxy, `Dem` events, `U0140-87` receiver-side timeout | eFuse trip, bus-off, `ZoneHeartbeat` 3-miss / 60 ms *(illustrative)*, supply undervoltage | FL comfort loads off; brake/steer/HV remain on safety island; bounded restart and valid-frame resync |
| `ZCU-FR` | S32G/S32Z app MCU, AURIX safety island, CAN FD/LIN transceivers, 1000BASE-T1 PHY, eFuse drivers, HSM, PMIC | Secure boot, MACsec, SecOC, steering-column input plausibility | Inactive-slot staging for FR rim SWC, UDS proxy, `Dem` events | Rim bus-off, heartbeat loss, steering-column switch stuck/plausibility fault | FR comfort loads off; `ECU-CH-EPS` stays local; bounded restart and state resync |
| `ZCU-RL` | S32G/S32Z app MCU, AURIX safety island, CAN FD/LIN transceivers, 1000BASE-T1 PHY, eFuse groups, HSM | Secure boot, MACsec, SecOC, EPB gateway command authentication | Inactive-slot staging for RL rim SWC, UDS proxy, `Dem` events | eFuse trip, heartbeat loss, EPB gateway timeout | RL comfort loads off; EPB applied/held by `ECU-CH-EPB` local path; restart after eFuse recovery |
| `ZCU-RR` | S32G/S32Z app MCU, AURIX safety island, CAN FD/LIN transceivers, 1000BASE-T1 PHY, eFuse groups, HSM | Secure boot, MACsec, SecOC, charge-port HVIL gateway interlock | Inactive-slot staging for RR rim SWC, UDS proxy, `Dem` events | Tailgate anti-pinch fault, heartbeat loss, charge-port gateway timeout | RR comfort loads off; HV contactors controlled by `ECU-PT-HV-JB`/`ECU-PT-BMS`; bounded restart |
| `HPC-CENTRAL` | Dual high-performance SoC + safety MCU, ECC DDR, A/B UFS/eMMC, dual 1000BASE-T1 PHY, HSM/secure element, cold plate | TLS 1.3, signed manifests, HSM-backed config, hypervisor partition separation | `ECU-SY-OTA`/`UCM`, `ECU-SY-VHM`, `ECU-SY-DCM`/`DEM` host; orchestration of A/B campaigns | Heartbeat loss at `ECU-SY-SAFE`, A/B slot CRC failure, thermal throttle | Last authoritative mode held; `ECU-SY-SAFE` controls safe state; no OTA/diagnostic writes; reboot with UCM confirmation |
| `HPC-ADAS` | Dual ADAS SoC, safety island MCU, 10GBASE-T1 PHY, camera deserialisers, ECC DDR, A/B flash, cold plate | MACsec, E2E protection, HSM secure boot, direct ASIL-D channel to safety island | A/B image staging for fusion/planning; `Dem`/`DFC` fault reporting via `ECU-SY-DEM` | Sensor disagreement, gPTP timebase invalid, fusion deadline miss | MRM request to `ECU-CH-BBW`/`ECU-CH-EPS`; safe stop; EDR latch; driver acknowledgement to recover |
| `HPC-COCKPIT` | Cockpit SoC, hypervisor, GPU, display/audio bridges, 1000BASE-T1 PHY, A/B flash | Hypervisor isolation between QM and ASIL-B VM, MACsec, signed guest images | A/B staging of IVI/cluster guest; tell-tale and warning-overlay diagnostics | Compositor hang, display link loss, thermal throttle | ASIL-B warning overlay on independent safety VM; QM media shed; restart guest without touching safety plane |
| `ECU-NW-CGW` | S32G3, CAN FD/LIN/1000BASE-T1 PHYs, HSM, PDU RAM | CRC-protected static route table, SecOC, MACsec, diagnostic logical-address allowlist | DoIP/UDS address mapping, CAN FD↔SOME/IP translation, `Dem` event forwarding | Route table CRC failure, PDU E2E failure, bus-off on trunk | Never forward invalid PDU; substitute safe default; read-only diagnostics; restore signed route table |
| `ECU-NW-FW` | S32G3 + HSM, inline/tap Ethernet interfaces, TCAM rule engine | Deny-by-default VLAN/CAN ID/service ID rules, MACsec/IPsec, token buckets, IDS mirror | Security event log to `ECU-SY-SEC`/`ECU-SY-SOC`; no DTC generation for blocked traffic | Rule-engine health fault, DoIP activation flood, policy CRC mismatch | Fail-closed for external/consumer zones with safety allowlist preserved; last-known-good CRC-checked rule table |
| `ECU-NW-SW` | Two TSN switch devices (ring A/B), 1000/10GBASE-T1 PHYs, redundant supplies, mirror port | 802.1Qci per-stream policing, ingress/egress ACLs, VLAN separation | Mirror to IDS; link/FRER elimination-gap diagnostics | Plane A link loss, 802.1Qbv schedule drift, gPTP Announce loss | FRER switchover to plane B, class A protected window retained; repair plane and resync gPTP |
| `ECU-NW-BGW` | HPC partition, SOME/IP-SD stack, DDS bridge, service allowlist DB | Service authentication, TLS, allowlisted offers/subscriptions | Service-endpoint health diagnostics and `Dem` reports | Unauthorised SOME/IP-SD offer, DDS participant liveness loss | Reject unlisted service; degrade dependent non-safety services; resync after allowlist check |
| `ECU-NW-TSYNC` | GNSS receiver with 1PPS, OCXO/TCXO holdover oscillator, StbM time base | GNSS spoof plausibility check, sync-status flag (synced/holdover/free-running) | Sync-status DFC; timestamp source for `ECU-SY-DEM` and `ECU-SY-EDR` | GNSS loss/spoof, Announce timeout, oscillator fault | Holdover *(illustrative: <= 30 s)* then BMCA peer election; ADS degrades to safe stop if timebase invalid |
| `ECU-NW-DIAG` | S32G3, DoIP Ethernet PHY, OBD activation circuitry, CAN FD transceiver | Logical-address allowlist, optional TLS 3496 *(assumption)*, `0x29` Authentication gate | DoIP discovery/routing activation, UDS request routing and NRC wrapping | Routing table CRC failure, activation flood, OBD line fault | Reject activation, rate-limit, read-only workshop diagnostics; restore signed route table |
| `ECU-ZC-REF` | `ZCU-FL` baseline SWCs: BCM I/O adapters, gateway PDU table, eFuse/power SWC, update SWC on shared S32G/S32K3 | SecOC and secure boot inherited from `ZCU-FL`; no independent HSM or supply | Baseline UDS/Dem handling and update staging migrated into `ZCU-FL` OTA flow | Legacy BCM PDU timeout, baseline SWC fault on shared host | Shared `ZCU-FL` degraded-zone safe state; no separate hardware failure or safe-state box |

### 3.2 Variant superset mapping and baseline treatment

The 14 D7 IDs define the **architecture superset** of [ecu-master-catalogue.md](../ecu-master-catalogue.md); variant subsets are selected per [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) *(assumption pending variant BOM freeze)*. `ECU-ZC-REF` is always a **software baseline on `ZCU-FL`**, never a separate physical controller.

| D7 canonical ID | `VAR-CEV-001` compact EV | `VAR-PSUV-001` premium SUV | `VAR-CVAN-001` commercial van | Baseline / variant note |
|---|---|---|---|---|
| `ZCU-FL`, `ZCU-FR` | Included (reduced rim I/O) | Included (full rim I/O) | Included (front cab + work-lamp rim) | Four-zone core with `ECU-ZC-REF` SWCs on `ZCU-FL` |
| `ZCU-RL`, `ZCU-RR` | Reduced (rear zone trimmed) | Included (full rear comfort) | Optional / cargo-body dependent *(assumption)* | `ZCU-RR` hosts charge port on EV variants |
| `HPC-CENTRAL` | Included (entry orchestration tier) | Included (full orchestration tier) | Included (fleet uptime emphasis) | Hosts CGW/FW/SW/BGW/TSYNC/DIAG vECUs |
| `HPC-ADAS` | Shared with central tier *(assumption)* | Included (dual-SoC full tier) | Reduced (fleet safety functions only) *(assumption)* | G3+G4 supervisor always on safety island |
| `HPC-COCKPIT` | Included (single display tier) | Included (multi-display tier) | Included (fleet HMI tier) | ASIL-B warning VM mandatory in all variants |
| `ECU-NW-CGW`, `ECU-NW-DIAG` | Included | Included | Included | DoIP/TLS enablement per variant CSMS policy |
| `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC` | Reduced switch plane count *(assumption)* | Included (dual FRER planes) | Reduced service set *(assumption)* | Redundant ring required wherever ADS is active |
| `ECU-ZC-REF` | Baseline SWCs on `ZCU-FL` | Baseline SWCs on `ZCU-FL` | Baseline SWCs on `ZCU-FL` | Traceability anchor for `USER-21`; no separate hardware box |

## 4. Component and BOM inventory

| Assembly | Hardware components | Quantity per vehicle *(assumption)* | Notes |
|---|---|---|---|
| ZCU board, each corner | Application processor with lockstep safety island, CAN FD transceivers, LIN transceivers, 1000BASE-T1 PHY with TC10 sleep/wake, eFuse/high-side drivers, PMIC, wake receiver, HSM, crystal/clock monitor | 4 | Regional I/O termination per `HWE-SDV-001`; `ZCU-FL` additionally hosts `ECU-ZC-REF` baseline software |
| `HPC-CENTRAL` module | Dual compute SoC or SoC plus safety MCU, 1000BASE-T1 dual PHY, HSM/secure element, DDR with ECC, UFS/eMMC with A/B slots, liquid cold plate | 1 | Orchestration, CGW/FW/SW/BGW/TSYNC/DIAG vECU partitions |
| `HPC-ADAS` module | Dual ADAS SoC, safety island MCU, 10GBASE-T1 PHY, camera deserialisers, DDR ECC, A/B flash, liquid cold plate | 1 | Direct ASIL-D safety channel to `ECU-CH-BBW`/`ECU-CH-EPS` |
| `HPC-COCKPIT` module | Cockpit SoC, hypervisor, GPU, display/audio bridges, 1000BASE-T1 PHY, A/B flash | 1 | QM and ASIL-B partitions separated by hypervisor per `HWE-SDV-003` |
| `ECU-NW-SW` switch fabric | Two independent TSN switch devices, 1000BASE-T1/10GBASE-T1 PHYs, redundant supply feeds | 2 planes | Ring A and ring B with 802.1CB FRER |
| `ECU-NW-TSYNC` | GNSS receiver with 1PPS, oven-controlled or temperature-compensated oscillator holdover, StbM time base | 1 | Grandmaster election and holdover supervision |
| `ECU-NW-DIAG` and OBD interface | DoIP Ethernet PHY, OBD activation circuitry, CAN FD transceiver, ISO 13400-3 wired interface | 1 | External diagnostic boundary |
| Harness and protection | Shielded 1000BASE-T1/10GBASE-T1 pairs, CAN FD twisted pairs, LIN single wire, eFuse distribution boxes, HVIL interlock feedback | 4 zone looms plus backbone | Physical separation between safety and consumer trunks |

## 5. Signal, service and routing matrix

| Signal or service | Origin | Transport and path | Destination | Protection and supervision | Requirement trace |
|---|---|---|---|---|---|
| `DoorLockCommand` | `HPC-CENTRAL` / `ECU-BD-PEPS` | SOME/IP over TSN → `ZCU-FL/RL` → CAN FD body PDU | Door modules `ECU-BD-DCM-FL/FR/RL/RR` | E2E CRC, alive counter, DataID; timeout 100 ms *(illustrative)*; SecOC MAC where TARA requires | `IF-SDV-001`, `IF-SDV-002`, `ALG-NET-001` |
| `VehicleSpeed` | `ECU-CH-ESC` | CAN FD → `ECU-NW-CGW` → SOME/IP event | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, ZCUs | E2E profile, 20 ms period *(illustrative)*, 100 ms timeout *(illustrative)* | `IF-SDV-002`, `NFR-SDV-001` |
| `WheelSpeedFL/FR/RL/RR` and `YawRate` | Wheel sensors and `ECU-CH-ESC` | CAN FD to local ZCU, direct safety CAN to ESC | `ECU-CH-ESC`, `HPC-ADAS` | E2E + plausibility against ADS odometry | `IF-SDV-004`, `SF-SDV-002` |
| `TorqueRequestArb` and `BrakeDecelReq` | `HPC-CENTRAL`, `HPC-ADAS` | SOME/IP on safety VLAN plus direct ASIL-D channel | `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-CH-BBW` | Priority arbitration per `ALG-SDV-003`, E2E, watchdog | `ALG-SDV-003`, `SF-SDV-001` |
| `gPTP Sync`, `Follow_Up`, `Announce` | `ECU-NW-TSYNC` | IEEE 802.1AS over TSN switch planes | All HPCs and ZCUs | BMCA grandmaster election, holdover flag, sync <= 1 us *(illustrative)* | `IF-SDV-004`, `NFR-SDV-002` |
| `ZoneHeartbeat` and `eFuseStatus` | Each `ZCU-*` | SOME/IP event, 20 ms period *(illustrative)* | `HPC-CENTRAL`, `ECU-SY-SAFE` | Sequence counter; 3 missed frames / 60 ms debounce *(illustrative)* | `ALG-SDV-002`, `SF-SDV-003` |
| `DoIP RoutingActivation` and `DiagnosticMessage` | Workshop tester via OBD | TCP/UDP 13400 → `ECU-NW-DIAG` → `ECU-NW-CGW` → ZCU ISO-TP / LIN NAD | Target edge ECU | Activation type 0x0005/0x0006, logical-address allowlist, `0x29` Authentication preferred over `0x27` | `IF-SDV-003`, `NET-TOPO-014` |
| `ThermalDemand` and `CoolantValveCmd` | `HPC-CENTRAL` supervisory strategy | SOME/IP → `ZCU-*` → CAN FD / LIN | `ECU-EN-CTHERM`, `ECU-EN-PWR`, pumps | Range/plausibility check, fallback to local closed loop | `SYS2-SDV-003`, `IF-SDV-001` |

Routing follows a CRC-protected static route table in `ECU-NW-CGW` and each ZCU (`ALG-NET-001`, `ALG-NET-002`): any received PDU failing E2E CRC, alive counter, DataID, freshness age or SecOC MAC is **never forwarded**; the gateway substitutes a configured safe default, reports a Dem event and requests the safe-state gate. Receiver-side supervision of lost upstream frames logs generic `U0140-87` ("Lost Communication With Body Control Module", FTB 0x87) at the receiving node rather than accusing the absent sender.

## 6. Protocol and stack matrix

| D7 entry | Physical / link | Network / time | Transport / middleware | Diagnostics | Security | OS / AUTOSAR |
|---|---|---|---|---|---|---|
| `ZCU-FL/FR/RL/RR` | 1000/100BASE-T1, CAN FD, LIN, PWM/H-bridge | VLAN, TSN 802.1Qbv, gPTP slave | SOME/IP + SOME/IP-SD, ISO-TP, AUTOSAR PduR/Com | DoIP proxy, UDSonCAN, UDSonLIN, Dem | SecOC, MACsec, eFuse protection, secure boot | AUTOSAR CP + safety island |
| `HPC-CENTRAL` | 1000BASE-T1 dual link | TSN, gPTP client | AUTOSAR AP, SOME/IP, some DDS bridge | UDSonIP, Dem aggregator | TLS 1.3, HSM, signed manifests | AUTOSAR AP on hardened Linux *(assumption)* |
| `HPC-ADAS` | 10GBASE-T1, 1000BASE-T1, camera serial | TSN 802.1Qbv/Qci, gPTP slave | DDS, AUTOSAR AP, E2E | UDSonIP, DFC/Dem | MACsec, E2E, HSM, safety island | AUTOSAR AP + hypervisor |
| `HPC-COCKPIT` | 1000BASE-T1, display/audio links | VLAN, gPTP slave | SOME/IP, AUTOSAR AP | UDSonIP, Dem | Hypervisor isolation, MACsec | QNX/Linux guest plus safety VM *(assumption)* |
| `ECU-NW-CGW` | CAN FD, LIN, 1000BASE-T1 | VLAN, PDU routing table | ISO-TP, SOME/IP, DoIP | DoIP routing activation, UDS gateway | SecOC, MACsec, deny-by-default rules | AUTOSAR CP |
| `ECU-NW-FW` | 1000/10GBASE-T1 tap and inline | VLAN trust zones | MACsec, IPsec, IDS/IPS engine | Security event log | Rule engine, rate limiting, HSM | AUTOSAR CP/AP *(assumption)* |
| `ECU-NW-SW` | 1000BASE-T1, 10GBASE-T1 | 802.1AS gPTP, 802.1Qbv/Qci/CB, VLAN | Cut-through/store-and-forward bridge, per-stream queues | Mirror port to IDS | Frame policing, ingress/egress ACLs | RTOS switch firmware *(assumption)* |
| `ECU-NW-BGW` | Backbone Ethernet | gPTP consumer | SOME/IP-SD, DDS discovery bridge, service allowlist | Service-health diagnostics | Service authentication, TLS | AUTOSAR AP |
| `ECU-NW-TSYNC` | GNSS 1PPS, Ethernet | IEEE 802.1AS-2025 grandmaster, StbM | Time distribution, CAN time sync reference | Sync-status DFC | GNSS spoof plausibility, holdover flag | AUTOSAR CP/AP |
| `ECU-NW-DIAG` | 1000BASE-T1, CAN FD, OBD wired | VLAN diagnostic zone | DoIP ISO 13400, UDS ISO 14229, ISO-TP | Routing activation, security level gateway | Logical-address allowlist, `0x29` Authentication | AUTOSAR CP/AP |
| `ECU-ZC-REF` | 100/1000BASE-T1, CAN FD, LIN | VLAN | SOME/IP, PduR/Com | UDS, Dem | SecOC, secure boot | AUTOSAR CP |

Note that DoIP base transport has no built-in authentication or encryption (ISO 13400-2:2025 lists TLS and firewall capabilities as optional); enabling TLS on port 3496 *(assumption)* and UDS `0x29` Authentication is therefore an explicit engineering decision, not an automatic property of DoIP.

## 7. Operating modes and conditions

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> SLEEP_KEEP_ALIVE: Wake CAN selective frame or TC10
  SLEEP_KEEP_ALIVE --> WAKE_VEHICLE: IG_ON or authenticated door wake
  WAKE_VEHICLE --> BOOT: eFuse rails enabled and gPTP sync pending
  BOOT --> ACTIVE: All four ZCU heartbeats and grandmaster OK
  ACTIVE --> DEGRADED_ZONE: ZCU heartbeat loss or eFuse trip
  ACTIVE --> DEGRADED_BACKBONE: Ring A loss and FRER switchover
  ACTIVE --> DEGRADED_ADAS: HPC-ADAS fault or sensor disagreement
  DEGRADED_ZONE --> ACTIVE: Zone restart and state resync
  DEGRADED_BACKBONE --> ACTIVE: Redundant ring restored
  DEGRADED_ADAS --> SAFE_STOP: Minimal risk manoeuvre complete
  DEGRADED_ZONE --> SAFE_STOP: Braking or steering path unavailable
  ACTIVE --> PARK: IG_OFF with stay-alive retention
  PARK --> SLEEP_KEEP_ALIVE: Quiescent timer elapsed
  SLEEP_KEEP_ALIVE --> OFF: 12V low or sleep counter expired
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
```

| Mode | Entry condition | D7 behaviour | Power state *(illustrative)* |
|---|---|---|---|
| `OFF` | Transport or battery disconnect | All ZCU/HPC rails off; OBD DoIP unavailable | 0 mA vehicle draw |
| `SLEEP_KEEP_ALIVE` | IG_OFF and quiescent timer started | Partial networking PNC vectors active on CAN FD; TC10 sleep on Ethernet PHYs; `ECU-NW-TSYNC` may sleep if no timed wake | <= 30 mA total vehicle, <= 5 mA per ZCU |
| `WAKE_VEHICLE` | Valid wake source with attributed origin | Wake propagation through ZCU → `ECU-NW-CGW` → `HPC-CENTRAL` within 250 ms *(illustrative)*; false wakes ignored | Ramp to active rails |
| `BOOT` | eFuse rails stable | Secure boot chain, A/B slot verification, SOME/IP-SD offers, gPTP BMCA convergence | 60–80 percent of active power |
| `ACTIVE` | Heartbeats and time sync healthy | Deterministic TSN schedule, routing matrix active, IDS streaming | Nominal active power per section 10 |
| `DEGRADED_ZONE` | 3 consecutive missed `ZoneHeartbeat` or eFuse trip *(illustrative)* | Isolate zone traffic, mark its rim signals invalid, keep braking/steering on safety island, attempt bounded restart | Zone rail may be cycled |
| `DEGRADED_BACKBONE` | Ring A link loss | `ECU-NW-SW` switches critical streams to ring B via 802.1CB FRER; `ECU-NW-TSYNC` holdover if grandmaster path lost | No additional rail |
| `SAFE_STOP` | Loss of braking/steering or ADS MRM complete | Safety supervisor asserts hard-wired safe state, DoIP limited to read and `0x29`/`0x27` diagnostic access | Safety island only |
| `PARK` | IG_OFF with retained connectivity | HPC-COCKPIT and non-essential ZCU loads shed; VHM/SEC continue supervised logging | <= 30 mA total vehicle |

## 8. Boot, wake and heartbeat supervision sequence

```mermaid
sequenceDiagram
  participant WS as Wake source PEPS or timer
  participant ZFL as ZCU-FL
  participant CGW as ECU-NW-CGW
  participant SW as ECU-NW-SW and ECU-NW-TSYNC
  participant HPC as HPC-CENTRAL
  participant SAFE as ECU-SY-SAFE
  participant EDGE as Safety island ECU
  WS->>ZFL: Partial networking wake frame with PNC vector
  ZFL->>CGW: Wake attribution and Ethernet NM wake
  CGW->>SW: Enable TSN plane and request gPTP sync
  SW->>HPC: Sync and clock valid Grandmaster elected
  HPC->>ZFL: Secure boot and slot confirmation request
  ZFL->>HPC: A slot verified and ZoneHeartbeat started
  HPC->>EDGE: Heartbeat supervision enabled via safety island
  loop Every 20 ms illustrative
    ZFL->>SAFE: ZoneHeartbeat with sequence counter
    SAFE->>EDGE: Plausibility and watchdog check
  end
  ZFL--xSAFE: Three missed heartbeats illustrative
  SAFE->>HPC: Zone fault reported and Dem event latched
  SAFE->>EDGE: Independent safe-state gate asserted if actuator path lost
  HPC->>ZFL: Bounded restart and state resync command
```

This sequence implements `ALG-SDV-002`, `SF-SDV-003`, `SWE1-SDV-001` and `NFR-SDV-001`. Crucially, the heartbeat path terminates at `ECU-SY-SAFE` and the safety island, **not** exclusively at `HPC-CENTRAL`: loss of the central orchestration host cannot suppress the safe-state gate (freedom from interference per `SEC-NET-106` and `SF-SDV-002`).

## 9. Zone failure detection and failover logic

```mermaid
flowchart TD
  START["Monitor ZCU-FL heartbeat and eFuse status"] --> E2E{"E2E CRC counter and freshness valid"}
  E2E -- "No" --> SUB["Substitute configured safe default and report Dem event"]
  E2E -- "Yes" --> HB{"Three consecutive heartbeats missed within 60 ms illustrative"}
  HB -- "No" --> NOM["Continue normal routing and TSN schedule"]
  HB -- "Yes" --> EF{"eFuse overcurrent or bus-off present"}
  EF -- "Yes" --> ISOLATE["Isolate failed channel and inhibit affected rim outputs"]
  EF -- "No" --> RESTART["Attempt bounded ZCU restart with independent watchdog"]
  ISOLATE --> CHECK{"Braking steering and HV contactor paths available locally"}
  RESTART --> CHECK
  CHECK -- "Yes" --> DEGRADED["Degraded zone mode with local safety island active"]
  CHECK -- "No" --> SAFE["Assert hard-wired safe state and execute minimal risk manoeuvre"]
  DEGRADED --> RESYNC["Restore valid frames and fault-free cycles"]
  RESYNC --> NOM
  SAFE --> EDR["Latch evidence in EDR and limit DoIP to read access"]
```

Failover decisions are fail-silent on the failed zone and fail-operational on the vehicle: a single ZCU loss removes comfort loads in that corner but never removes braking, steering, HV isolation or propulsion inhibition (`SYS1-SDV-002`, `SF-SDV-001`). Non-safety comfort I/O ownership may be reassigned to a peer ZCU through `HPC-CENTRAL` after heartbeat debounce *(illustrative: 3 missed frames / 60 ms, aligned with `ALG-SDV-002` in this page)* with an output interlock to prevent dual-drive, consistent with `modules/01-zone-io-and-actuation.md`. Cross-zone substitution of an **ASIL-D actuator loop** through the backbone is explicitly prohibited because the Ethernet path is not independent of the TSN fabric (`HWE-SDV-002`); those loops remain on local safety-island ECUs under G1/G4.

## 10. Time synchronisation and TSN scheduling

```mermaid
stateDiagram-v2
  [*] --> FREE_RUN: Power-on before GNSS lock
  FREE_RUN --> GRANDMASTER: GNSS 1PPS valid and BMCA won
  GRANDMASTER --> HOLDOVER: GNSS lost or Announce interval expired
  HOLDOVER --> GRANDMASTER: 1PPS and Announce restored within 30 s illustrative
  HOLDOVER --> BMCA_REELECT: Holdover timer expired illustrative
  BMCA_REELECT --> SLAVE: Peer elected as new grandmaster
  BMCA_REELECT --> GRANDMASTER: Local clock wins BMCA
  SLAVE --> GRANDMASTER: Peer failure and local holdover valid
  GRANDMASTER --> FREE_RUN: Clock fault or sync status invalid
```

`ECU-NW-TSYNC` distributes the `StbM` time base for sensor timestamping, log ordering and 802.1Qbv gate schedules. Four traffic classes *(assumption)* are scheduled on `ECU-NW-SW`: class A safety control and gPTP with 802.1Qbv protected windows; class B ADAS sensor fusion; class C body/service SOME/IP; class D best-effort diagnostics, OTA staging and consumer traffic. `ECU-NW-FW` applies 802.1Qci per-stream filters and token-bucket policing so a misbehaving consumer endpoint cannot starve class A. All schedule parameters remain *(illustrative)* pending traffic-matrix measurement and IEEE 802.1DG-2025 profile tuning.

## 11. Power and thermal budgets

| D7 entry | Active power *(illustrative)* | Peak power *(illustrative)* | Sleep current *(illustrative)* | Thermal path *(assumption)* | Notes |
|---|---:|---:|---:|---|---|
| `ZCU-FL/FR/RL/RR` | 6–10 W each | 16 W each during eFuse inrush | <= 5 mA each | Conduction through zone housing and body metal | Budget includes CAN FD/LIN PHYs and local sensor supply |
| `HPC-CENTRAL` | 25–45 W | 65 W | <= 10 mA retained wake logic | Liquid cold plate or forced air | Hosts CGW/FW/SW/BGW/TSYNC/DIAG vECUs |
| `HPC-ADAS` | 60–110 W | 160 W | <= 10 mA | Liquid cold plate mandatory | Dual ADAS SoC plus safety island |
| `HPC-COCKPIT` | 35–70 W | 95 W | <= 10 mA | Liquid cold plate or heatsink | Graphics peak dominates |
| `ECU-NW-SW` switch planes | 4–8 W total | 12 W total | <= 2 mA | Board-level conduction | Two planes for FRER redundancy |
| `ECU-NW-TSYNC` | 2–4 W | 5 W | <= 1 mA | Conduction | GNSS and holdover oscillator |
| `ECU-NW-DIAG` | 3–5 W | 8 W | <= 1 mA | Conduction | OBD interface retention |
| `ECU-ZC-REF` | Software partition of `ZCU-FL` | Shared with `ZCU-FL` | Shared | Shared | Not a separate thermal source |

Total vehicle parked quiescent target <= 30 mA *(illustrative, `NFR-SDV-003`)*. Backbone steady-state utilisation target <= 50 percent of 1 Gbit/s *(assumption)*, zone uplink <= 40 percent of 100 Mbit/s *(illustrative)*, CAN FD body bus <= 45 percent at 2 Mbit/s data phase *(illustrative)*, and LIN sub-bus <= 60 percent at 20 kbit/s *(illustrative)*; these align with the budget table in `book/03b-networks/topology-catalogue.md` section 9. Junction-temperature and thermal-throttle thresholds are left to variant calibration *(assumption)*.

## 12. Safety mechanisms

| Hazard / fault | Mechanism | Owner | ASIL / FTTI *(illustrative)* | Requirement trace |
|---|---|---|---|---|
| Random hardware fault in ZCU routing | Lockstep safety island, program-flow monitoring, dual-inverted safety state | `ZCU-*` safety island | ASIL-D / <= 20 ms | `SF-SDV-004`, `SWE3-SDV-001` |
| Corrupted or stale transmitted signal | AUTOSAR E2E CRC, alive counter, DataID, freshness age 100 ms | `ECU-NW-CGW`, `ZCU-*` | ASIL-B up to D / 100 ms | `IF-SDV-001`, `IF-SDV-002` |
| Single backbone segment or switch plane loss | 802.1CB FRER over ring A/B, 802.1Qci filtering | `ECU-NW-SW` | ASIL-B / 50 ms *(illustrative)* | `NFR-SDV-002`, `NET-TOPO-012` |
| Loss of common time base for sensor fusion | gPTP grandmaster holdover and BMCA re-election; fusion rejects unsynchronised frames | `ECU-NW-TSYNC`, `HPC-ADAS` | ASIL-D / 20 ms | `IF-SDV-004`, `NFR-SDV-002` |
| ZCU eFuse trip or CAN bus-off | Channel isolation, CanSM recovery, local fail-safe outputs, Dem event | `ZCU-*`, `ECU-SY-SAFE` | ASIL-D / <= 20 ms | `ALG-SDV-002`, `SF-SDV-003` |
| Freedom from interference between QM services and ASIL control | Hypervisor/partition separation, TSN class A protected windows, firewall cannot assert actuators directly | `HPC-CENTRAL`, `ECU-NW-FW`, `ECU-NW-SW` | ASIL-B(D) | `HWE-SDV-003`, `SEC-NET-106` |
| Safety supervisor or orchestration HPC loss | Independent `ECU-SY-SAFE` power/clock and hard-wired safe-state outputs | `ECU-SY-SAFE`, safety island | ASIL-D / <= 20 ms | `SF-SDV-001`, `SF-SDV-002`, `HWE-SDV-002` |

## 13. Cybersecurity mechanisms

Trust zones *(assumption)* are external/diagnostic, central compute, powertrain/chassis safety, body/comfort and rim actuator sub-buses. `ECU-NW-FW` enforces deny-by-default rules on CAN IDs, SOME/IP service IDs, DoIP logical addresses, VLAN membership and token-bucket rate limits; `ECU-NW-BGW` restricts SOME/IP-SD offers and subscriptions to an authorised service matrix; `ECU-SY-SEC` consumes mirrored traffic for IDS/IPS. MACsec protects authenticated backbone links, SecOC protects legacy CAN FD PDU groups, and TLS 1.3 protects backend-facing sessions. All firewall and routing rules are CRC-protected and stored in HSM-backed configuration with last-known-good fallback, preventing configuration drift (`DOM-NET-002`, `SEC-NET-104`, `SEC-SDV-002`). Security event timestamps carry StbM/gPTP synchronisation status — synchronised, holdover or free-running — so post-production monitoring under UNECE R155 preserves trustworthy event ordering (`SEC-NET-105`).

## 14. Diagnostics

`ECU-NW-DIAG` terminates ISO 13400-2 DoIP on the OBD connector (UDP discovery, TCP/UDP 13400 routing activation, optional TLS 3496) and maps tester logical addresses to `ECU-NW-CGW` route entries. `ECU-NW-CGW` translates DoIP/UDSonIP into UDSonCAN (ISO 14229-3 over ISO 15765-2) or UDSonLIN (ISO 14229-7 via `0x3C`/`0x3D` and NAD), waking sleeping targets and preserving ISO 14229-2 P2/P2* timing with <= 10 ms routing overhead per direction *(illustrative)*. Write and actuator services (`0x2E`, `0x2F`, `0x31`, `0x34`–`0x37`) require `0x29` Authentication preferred over `0x27` SecurityAccess plus standstill (< 5 km/h *(illustrative)*) and voltage gates (`IF-NET-005`, `SEC-SDV-003`). During OTA programming, `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension are routed with subsequent `0x85 01` / `0x28 01` restoration (`IF-NET-006`). Diagnostic routing belongs to `ECU-NW-DIAG` and `ECU-SY-DCM`; the ZCU forwards without generating target-ECU DTCs, and receiving nodes log their own `U0140-87` network loss events.

## 15. Failure modes and safe state

| Failure | Detection | Immediate reaction | Safe state | Recovery |
|---|---|---|---|---|
| Single ZCU power loss or eFuse trip | `ZoneHeartbeat` timeout, eFuse status, bus guardian | Isolate rim outputs, mark signals invalid, Dem/EDR event | Corner comfort off; braking/steering/HV on local safety island | Bounded restart, valid-frame and fault-free cycle check |
| `HPC-CENTRAL` loss | Heartbeat loss at `ECU-SY-SAFE` and ZCUs | Freeze orchestration, retain last authoritative mode, safety supervisor controls safe state | Controlled deceleration via `ECU-CH-BBW`/`ESC`; no OTA or diagnostics writes | Redundant compute or reboot with UCM confirmation |
| `HPC-ADAS` loss or sensor disagreement | Safety-island cross-check, DDS participant liveness, gPTP status | Minimal risk manoeuvre request to `ECU-CH-BBW` and `ECU-CH-EPS` | Safe stop with hazard lamps via independent path | Driver acknowledgement and fault clearance |
| `ECU-NW-SW` plane A failure | Link down, FRER elimination gap, 802.1AS Announce loss | Switch critical streams to plane B; holdover time base | Degraded bandwidth; ASIL-D local loops unaffected | Replace switch plane, resync gPTP |
| `ECU-NW-TSYNC` grandmaster loss | GNSS spoof/plausibility fault, Announce timeout | Holdover then BMCA re-election; fusion marks unsynchronised frames invalid | ADS degrades to safe stop if timebase invalid | Restore 1PPS or elect peer grandmaster |
| `ECU-NW-FW` policy engine fault | Fail-silent health check | Deny-by-default fail-closed for external and consumer zones; safety allowlist preserved | No external writes; local safety unaffected | Last-known-good CRC-checked rule table |
| `ECU-NW-DIAG` / CGW routing fault | Routing table CRC failure, DoIP activation flood | Reject activation, rate-limit, log security event | Read-only diagnostics at workshop port | Restore signed routing table |
| CAN FD bus-off at ZCU rim | CANSM / bus-off interrupt | Stop transmission on that channel only, substitute defaults | Affected rim actuators hold or release per safe-state table | CanSM bus-off recovery sequence |

## 16. Use-case coverage

| Vehicle flow | D7 participation | Requirement trace |
|---|---|---|
| (a) Boot and wake-up / power modes | Wake attribution, eFuse sequencing, secure boot, gPTP convergence, NM sleep | `NFR-SDV-003`, `NET-TOPO-016`, `ALG-SDV-002` |
| (b) ADAS sensor-to-actuator and MRM | 10GBASE-T1 sensor transport, DDS/SOME/IP, direct safety channel preserved | `SYS2-SDV-002`, `SF-SDV-002`, `IF-SDV-004` |
| (c) Zone failure and failover | Heartbeat supervision, channel isolation, ring B FRER, safe-state path | `SYS1-SDV-002`, `SF-SDV-001`, `ALG-SDV-002` |
| (d) OTA campaign and rollback | A/B slot staging at ZCU and HPC, CGW flash routing, DoIP session preservation | `NFR-SDV-004`, `ALG-SDV-004`, `NET-TOPO-015` |
| (e) Diagnostic routing DoIP/UDS | `ECU-NW-DIAG` activation and `ECU-NW-CGW` address/transport translation | `IF-SDV-003`, `NET-TOPO-014` |
| (f) Security incident / SecOC / key rotation | MACsec/SecOC enforcement, VLAN segmentation, IDS mirror, rate limits | `SEC-SDV-002`, `SEC-NET-101`..`105` |
| (g) Torque and energy arbitration | SOME/IP distribution of arbited torque and energy requests, E2E on safety VLAN | `ALG-SDV-003`, `SYS2-SDV-003` |
| (h) Thermal management arbitration | Supervisory thermal demand distribution via ZCU rim buses to local loops | `SYS2-SDV-003`, `IF-SDV-001` |

## 17. Open calibration items

- Confirm zone-to-HPC uplink data rate, switch plane count and TSN 802.1Qbv gate schedules from the measured production traffic matrix *(illustrative values above)*.
- Calibrate heartbeat period, debounce window and receiver supervision timeouts against OEM HARA FTTI and ISO 26262 timing analysis.
- Confirm gPTP grandmaster selection boundary, GNSS holdover duration and PHY asymmetry compensation per IEEE 802.1AS-2025 and IEEE 802.1DG-2025.
- Fix DoIP TLS enablement, routing-activation policy, UDS security-level assignment and diagnostic logical-address map with the OEM CSMS/TARA team.
- Measure active and quiescent currents of selected SoCs, PHYs and switch silicon; validate thermal path and liquid-cooling duty cycle at worst-case ambient temperature.
- Confirm the exact vECU partition split between `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC` and `ECU-NW-DIAG` per variant `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`.

## Reality Cross-Check

- The four-zone plus three-HPC topology is a **derived engineering reference architecture**, not a bill of materials of a single production vehicle; variant subsets are selected per [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and the 153-entry [ecu-master-catalogue.md](../ecu-master-catalogue.md).
- Standard-defined facts (CAN FD 64-byte payload per ISO 11898-1, LIN 20 kbit/s per ISO 17987, 100/1000/10GBASE-T1 per IEEE 802.3bw/bp/ch, gPTP per IEEE 802.1AS, DoIP optional TLS per ISO 13400-2) are distinguished from architectural selections, which are all marked *(illustrative)* or *(assumption)*.
- No ASIL rating, FTTI, bus load, latency, power or memory figure in this page is a certified OEM value; all require HARA, TARA, timing and thermal verification on the selected silicon and variant.
- Keeping ASIL-D actuation local while consolidating comfort and orchestration onto ZCU/HPC matches the placement gates G1–G5 in [sdv-architecture-overview.md](../sdv-architecture-overview.md) and `DOM-SDV-003`.
- Dual-domain gPTP hot standby (IEEE 802.1ASdm-2024 / 802.1AS-2025, interoperable time interface and skew rejection) is the reference choice for grandmaster redundancy; holdover duration and BMCA boundaries remain *(illustrative)* pending OEM timing validation.
- AUTOSAR AP R24-11 `RS_CM_00004` / `RS_CM_00006` IEEE 1722 S2S tunnelling is marked **DRAFT**, and CP `IEEE1722Tp` is CDD-only; production S2S support is an *(assumption)* pending a published release and silicon validation.

## References

1. ISO 26262:2018 (Road vehicles — Functional safety), Parts 3–6 — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
2. ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering) — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
3. UNECE R155 (Cyber security and CSMS) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
4. UNECE R156 (Software update and SUMS) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
5. IEEE 802.1AS-2025 (gPTP), IEEE 802.1Q-2022 (TSN), IEEE 802.1DG-2025 (Automotive TSN profile), IEEE 802.1CB (FRER) — <https://standards.ieee.org/ieee/802.1AS/>/ <https://standards.ieee.org/ieee/802.1DG/> — accessed 2026-12-26.
6. IEEE 802.3bw-2015 (100BASE-T1), IEEE 802.3bp-2016 (1000BASE-T1), IEEE 802.3ch-2020 (multi-gigabit automotive Ethernet) — <https://standards.ieee.org/ieee/802.3bp/> — accessed 2026-12-26.
7. ISO 11898-1:2024 / ISO 11898-2:2026 (CAN FD), ISO 17987 (LIN), ISO 13400-2:2025 (DoIP), ISO 14229-1:2026 / 14229-3 (UDS), ISO 15765-2:2024 (ISO-TP) — <https://www.iso.org/standard/86373.html>, <https://www.iso.org/standard/74846.html>, <https://www.iso.org/standard/76744.html> — accessed 2026-12-26.
8. AUTOSAR Classic Platform and Adaptive Platform R25-11, Foundation PRS SOME/IP and SOME/IP-SD — <https://www.autosar.org/standards/> — accessed 2026-12-26.
9. Public silicon documentation: Infineon AURIX TC3x/TC4x, NXP S32G3/S32Z/S32K3, Renesas R-Car, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride — <https://www.infineon.com/>, <https://www.nxp.com/>, <https://www.renesas.com/> — accessed 2026-12-26.
10. ITU-T X.1381 (03/2023) Security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
11. Repository baseline: [level-chain.md](../level-chain.md), [book/03b-networks/README.md](../../03b-networks/README.md) and [modules/01-zone-io-and-actuation.md](../modules/01-zone-io-and-actuation.md) — repository documents, 2026-12-26.

