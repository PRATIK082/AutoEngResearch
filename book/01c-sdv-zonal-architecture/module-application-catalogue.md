# Module → Application Catalogue — SDV Zonal ECU Layer

**Status:** Design contract for Wave B (module/application pages)  
**Date:** 2026-12-26  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md) · [sdv-architecture-overview.md](./sdv-architecture-overview.md) · [ecu-master-catalogue.md](./ecu-master-catalogue.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md)

---

## 1. Contract for every application

Every module page contains **at least 3 applications**; every application (`APP-MM-NN`) provides:

- **ID, name, host placement** (`edge ECU`, `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, or `SHARED`) and governing placement gate **G1–G5** from [sdv-architecture-overview.md](./sdv-architecture-overview.md).
- **Canonical ECU/vECU IDs** from [ecu-master-catalogue.md](./ecu-master-catalogue.md) that the application realises or serves.
- **Architecture diagram** (Mermaid `flowchart`) — software components, interfaces, OS/partition boundary.
- **Flowchart** (Mermaid `flowchart`) — decision path, alternatives, fail-safe branch.
- **Sequence diagram** (Mermaid `sequenceDiagram`) — participants, messages, timing/trigger order.
- **Trigger conditions and logic gates** — explicit preconditions, inhibit conditions, fallback/degradation, and DTC/UDS behaviour.
- **Inputs / outputs / protocols / stacks** (AUTOSAR CP/AP, SOME/IP, DDS, CAN FD, LIN, Ethernet/TSN, DoIP/UDS, SecOC/MACsec as applicable).
- **State machine or state table** where the application has distinct operational modes (Mermaid `stateDiagram-v2`).
- **`## Reality Cross-Check`** and **`## References`** with neutral public sources; all unsourced numbers marked *(illustrative)* or *(assumption)*.

Quality bar: ≥120 lines per module page, ≥3 Mermaid diagrams per module, ASCII quoted Mermaid labels, zero forbidden proprietary organisation exact-tokens.

---

## 2. Module and application index

### MOD-01 — Zone I/O and Actuation
Page: [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-01-01` | Regional digital/analog I/O acquisition and actuator command | ZCU / G2 | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` |
| `APP-01-02` | Local lighting, wiper, door/latch and HVAC actuation | ZCU / G2 | body & comfort D4 IDs |
| `APP-01-03` | Power distribution, fuse/load shedding and low-voltage recovery | ZCU / G2 + G4 | `ZCU-*`, `ECU-*` edge loads |
| `APP-01-04` | Sensor de-noising, plausibility and local fault reaction | ZCU / G2 | D2/D4 sensor IDs |

### MOD-02 — Power Modes and Energy Orchestration
Page: [modules/02-power-modes-and-energy-orchestration.md](./modules/02-power-modes-and-energy-orchestration.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-02-01` | Wake/sleep, ignition/off and power-mode state arbitration | HPC-CENTRAL + ZCU / G3 + G2 | `HPC-CENTRAL`, `ECU-PT-VCU` |
| `APP-02-02` | Torque request and regenerative-braking arbitration | Edge ECU / G1 + G4 | `ECU-PT-VCU`, `ECU-PT-MCU`, `ECU-CH-ESC` |
| `APP-02-03` | HV battery state estimation, charging and energy budgeting | Edge ECU + HPC / G1 + G3 | D1 & D6 energy IDs |
| `APP-02-04` | Thermal derate, cabin/battery heat-pump arbitration | ZCU + HPC / G2 + G3 | D6 thermal IDs |

### MOD-03 — Perception, Fusion and Localisation
Page: [modules/03-perception-fusion-and-localisation.md](./modules/03-perception-fusion-and-localisation.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-03-01` | Camera/radar/LiDAR ingestion, time sync and calibration | HPC-ADAS / G3 | D3 sensor IDs |
| `APP-03-02` | Multi-sensor object fusion and occupancy grid | HPC-ADAS / G3 | `HPC-ADAS` |
| `APP-03-03` | Ego-localisation, map matching and sensor-health supervision | HPC-ADAS / G3 + G4 | D3 + `ECU-IF-NAV` |
| `APP-03-04` | Driver monitoring and in-cabin perception | HPC-COCKPIT / G3 | `HPC-COCKPIT`, DMS ID |

### MOD-04 — ADAS Control and Fail-Operational
Page: [modules/04-adas-control-and-fail-operational.md](./modules/04-adas-control-and-fail-operational.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-04-01` | Adaptive cruise, lane centering and speed/heading planning | HPC-ADAS / G3 | `HPC-ADAS` |
| `APP-04-02` | AEB / collision mitigation and minimum-risk manoeuvre (MRM) | HPC-ADAS + edge / G3 + G1 | `HPC-ADAS`, `ECU-CH-ESC`, `ECU-CH-EPS` |
| `APP-04-03` | Automated/valet parking and surround-view trajectory | HPC-ADAS / G3 | D3 parking IDs |
| `APP-04-04` | Fail-operational supervision, degradation and independent safety monitor | SHARED / G4 + G1 | `HPC-ADAS`, `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-SRS` |

### MOD-05 — HMI and Cockpit Services
Page: [modules/05-hmi-and-cockpit-services.md](./modules/05-hmi-and-cockpit-services.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-05-01` | Cluster, HUD and telltale rendering with safety-priority arbitration | HPC-COCKPIT + edge / G3 + G1 | D5 cluster/HUD IDs |
| `APP-05-02` | Infotainment, navigation, media and rear-seat services | HPC-COCKPIT / G3 | `HPC-COCKPIT`, IVI/RSE IDs |
| `APP-05-03` | Voice, gesture and multi-modal driver interaction | HPC-COCKPIT / G3 | D5 voice/gesture IDs |
| `APP-05-04` | Climate, seat and ambient-lighting user control proxy | ZCU / G2 | D4 comfort IDs |

### MOD-06 — Connectivity and V2X
Page: [modules/06-connectivity-and-v2x.md](./modules/06-connectivity-and-v2x.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-06-01` | Cellular/V2X modem, eCall and backend TLS tunnel | HPC-CENTRAL / G3 | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `APP-06-02` | GNSS, time synchronisation (gPTP/NTP) and positioning service | HPC-CENTRAL / G3 | GNSS/NAV IDs |
| `APP-06-03` | Remote command, digital key and smartphone/IoT pairing | HPC-CENTRAL + ZCU / G3 + G2 | PEPS / telematics IDs |
| `APP-06-04` | In-vehicle network bridging, SOME/IP service discovery and gateway routing | ZCU / G2 + G4 | `ZCU-*`, `HPC-CENTRAL` |

### MOD-07 — OTA and Software Lifecycle
Page: [modules/07-ota-and-software-lifecycle.md](./modules/07-ota-and-software-lifecycle.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-07-01` | Campaign orchestration, signature verification and rollback policy | HPC-CENTRAL / G3 | `HPC-CENTRAL`, OTA ID |
| `APP-07-02` | ZCU/ECU flash programming, A/B slots and boot-chain handover | ZCU + edge / G2 + G5 | `ZCU-*`, D8/D7 IDs |
| `APP-07-03` | vECU lifecycle, container/VM deployment and configuration management | HPC / G3 + G4 | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` |
| `APP-07-04` | Version inventory, provenance and post-update verification | HPC-CENTRAL / G3 | `ECU-SY-VHM` |

### MOD-08 — Diagnostics and Vehicle Health
Page: [modules/08-diagnostics-and-vehicle-health.md](./modules/08-diagnostics-and-vehicle-health.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-08-01` | UDSonCAN / UDSonLIN / DoIP server and diagnostic routing | ZCU + HPC / G2 + G3 | `ZCU-*`, `HPC-CENTRAL` |
| `APP-08-02` | DTC detection, debounce, freeze-frame and fault isolation | Edge ECU + ZCU / G1 + G2 | all D1–D8 ECU IDs |
| `APP-08-03` | Vehicle health monitoring, predictive maintenance and cloud reporting | HPC-CENTRAL / G3 | `ECU-SY-VHM` |
| `APP-08-04` | Log/trace capture, black-box recording and crash forensic export | HPC-CENTRAL / G3 | `HPC-CENTRAL`, `ECU-CH-SRS` |

### MOD-09 — Security, Isolation and Trust
Page: [modules/09-security-isolation-and-trust.md](./modules/09-security-isolation-and-trust.md)

| App ID | Application | Typical host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-09-01` | Secure boot, measured boot and hardware root-of-trust | All hosts / G1 + G5 | all D7/D8 IDs |
| `APP-09-02` | SecOC, MACsec, authenticated diagnostics and key management | ZCU + HPC / G2 + G3 | `ZCU-*`, `HPC-CENTRAL`, firewall ID |
| `APP-09-03` | Hypervisor partition isolation, ASIL/QM freedom from interference | HPC / G3 + G4 | `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL` |
| `APP-09-04` | Intrusion detection, security incident response and IDS/IPS policy | HPC-CENTRAL + ZCU / G3 + G2 | firewall/security IDs |

---

## 3. Cross-cutting scenarios every module must reference

| Scenario | Modules expected to show the path |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | MOD-01, MOD-02, MOD-07, MOD-08 |
| Fail-silent / limp-home / minimum-risk manoeuvre | MOD-02, MOD-04, MOD-08 |
| Zone failover and central HPC degradation | MOD-01, MOD-04, MOD-06, MOD-09 |
| OTA campaign, A/B slot switch and rollback | MOD-02, MOD-07, MOD-09 |
| Cyber incident, secure diagnostic unlock and key rotation | MOD-06, MOD-07, MOD-09 |
| Thermal derate and energy/torque arbitration | MOD-02, MOD-08 |

## 4. Traceability back to the user brief

- All `APP-*` IDs are new design identifiers for the living handbook; they do not alter frozen `research/` IDs.
- Every application anchors to at least one canonical ID from [ecu-master-catalogue.md](./ecu-master-catalogue.md), which in turn maps back to `USER-01..58`, `WEB-A##`, `WEB-B##` or `DERIVED` in [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md).
- Every application is verified by an independent Wave C auditor per [audits/README.md](./audits/README.md).

---
*End of module/application contract.*
