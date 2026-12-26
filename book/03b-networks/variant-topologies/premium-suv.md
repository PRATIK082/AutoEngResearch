# VAR-PSUV-001 - Premium SUV Network Topology

**Variant ID:** `VAR-PSUV-001`  
**Status:** Illustrative reference topology, 2026-12-26  
**Pattern:** HPC plus zone controllers plus domain controllers with redundant backbone (`NET-TOPO-012`)  
**Parent:** [Per-Variant Network Topologies](README.md) - [Network layer overview](../README.md) - [NET-TOPO catalogue](../topology-catalogue.md)

## 1. Variant Scope

`VAR-PSUV-001` is a **high-content premium SUV reference variant** with a central high-performance computer (HPC), four physical zone controllers, and dedicated domain controllers for ADAS, powertrain and chassis, and cluster and infotainment. Two independent central gateway and switch paths form a redundant dual-star Ethernet backbone *(assumption)*. Time-sensitive networking and gPTP synchronize safety-relevant sensor and control streams *(assumption)*.

The four zone controllers all instantiate the canonical design `ECU-ZONE-ZCU`; the dedicated domain controllers instantiate `ECU-ADAS-DC`, `ECU-PTW-VCU`, and `ECU-IVI-CDC`. All numeric rates beyond standard-defined limits, redundancy choices, cable lengths, and latency budgets are *(illustrative)* or *(assumption)*.

## 2. Topology Block Diagram

```mermaid
flowchart TD
    DIAG["Diagnostic connector and workshop tester"] -->|"DoIP NET-TOPO-008"| CGWA["Central Gateway and Switch A - NET-TOPO-010"]
    DIAG -->|"DoIP backup path"| CGWB["Central Gateway and Switch B - NET-TOPO-010"]
    TEL["Telematics and OTA ingress"] --> CGWA
    CGWA -->|"Redundant link A - 1000BASE-T1 NET-TOPO-004"| HPC["Central HPC and safety island"]
    CGWB -->|"Redundant link B - 1000BASE-T1 NET-TOPO-004"| HPC
    CGWA <-->|"Inter-switch sync link - TSN gPTP NET-TOPO-006"| CGWB
    CGWA -->|"1000BASE-T1 primary"| ADASDC["ADAS Domain Controller - ECU-ADAS-DC"]
    CGWB -->|"1000BASE-T1 secondary"| ADASDC
    CGWA -->|"1000BASE-T1 NET-TOPO-004"| PTWDC["Powertrain and Chassis Domain Controller - ECU-PTW-VCU"]
    CGWA -->|"1000BASE-T1 NET-TOPO-004"| IVIDC["Cluster and Infotainment Domain Controller - ECU-IVI-CDC"]
    CGWA -->|"100BASE-T1 FL"| ZFL["Front Left Zone - ECU-ZONE-ZCU"]
    CGWA -->|"100BASE-T1 FR"| ZFR["Front Right Zone - ECU-ZONE-ZCU"]
    CGWB -->|"100BASE-T1 RL"| ZRL["Rear Left Zone - ECU-ZONE-ZCU"]
    CGWB -->|"100BASE-T1 RR"| ZRR["Rear Right Zone - ECU-ZONE-ZCU"]
    ZFL -->|"CAN FD front left NET-TOPO-001"| BCM["Body Control Module - ECU-BODY-BCM"]
    ZFL -->|"LIN NET-TOPO-002"| LIGHTL["Left Lighting Drivers - ECU-BODY-LIGHT"]
    ZFR -->|"CAN FD front right NET-TOPO-001"| DDMF["Front Door Modules - ECU-BODY-DDM"]
    ZRL -->|"CAN FD rear left NET-TOPO-001"| DDMR["Rear Door Modules - ECU-BODY-DDM"]
    ZRL -->|"LIN NET-TOPO-002"| SEATL["Left Seat Modules - ECU-BODY-SEAT"]
    ZRR -->|"CAN FD rear right NET-TOPO-001"| SEATR["Right Seat Modules - ECU-BODY-SEAT"]
    ZRR -->|"LIN NET-TOPO-002"| LIGHTR["Rear Lighting Drivers - ECU-BODY-LIGHT"]
```

## 3. Backbone, Zone, and Domain Segments

| Segment label | Technology ID | Endpoints | Configuration | Main traffic |
|---|---|---|---|---|
| `BACKBONE-A` | `NET-TOPO-004` or `NET-TOPO-005` | Gateway A to HPC, ADAS domain controller, cluster and infotainment, powertrain domain controller | 1000BASE-T1 primary *(illustrative)*; upgrade option 2.5GBASE-T1 per IEEE 802.3ch-2020 *(assumption)* | SOME/IP services, OTA staging, diagnostic traffic, synchronized sensor streams |
| `BACKBONE-B` | `NET-TOPO-004` or `NET-TOPO-005` | Gateway B to HPC and ADAS domain controller | Independent power domain and separate cable route *(assumption)* | Failover and redundant FRER streams (IEEE 802.1CB) for safety-relevant traffic |
| `SYNC-LINK` | `NET-TOPO-006` | Gateway A to Gateway B | IEEE 802.1AS-2025 gPTP grandmaster election constrained for automotive use; IEEE 802.1DG-2025 profile *(assumption)* | Time base, scheduled traffic windows, frame preemption control |
| `ZONE-FL`, `ZONE-FR`, `ZONE-RL`, `ZONE-RR` | `NET-TOPO-003` | Gateways to four zone controllers | 100BASE-T1 point-to-point full duplex; 100 Mbit/s (IEEE 802.3bw-2015) | Signal-to-service translation, power-mode and NM coordination, UDS forwarding |
| `ZCAN-*` | `NET-TOPO-001` | Each zone controller to local CAN FD branches | 500 kbit/s arbitration, 5 Mbit/s data phase *(illustrative)* | Body, door, seat, lighting, and local chassis commands; partial networking per `REQ-BODY-SYS-004` |
| `ZLIN-*` | `NET-TOPO-002` | Zone controllers to lamp, switch, and sensor responders | LIN up to 20 kbit/s (ISO 17987-4:2025) | Rim actuator commands, switch matrices, rain/light sensing, local diagnostics |
| `SENSOR-ETH` | `NET-TOPO-003` or `NET-TOPO-004` | ADAS domain controller to cameras and radar front-end modules | 100BASE-T1 or 1000BASE-T1 links *(illustrative)*; gPTP timestamping | Time-synchronized sensor data; VLAN-isolated from body traffic |

## 4. ECU Node Allocation

| Node | Canonical ID | Attached segments | Representative SWCs | Role |
|---|---|---|---|---|
| Central gateway and switch A | `NET-TOPO-010` design | `BACKBONE-A`, `ZONE-FL`, `ZONE-FR`, diagnostic connector | `SWC-ZC-GATEWAY` pattern *(assumption)* | Primary routing activation, firewall, SOME/IP routing, gPTP time source |
| Central gateway and switch B | `NET-TOPO-010` design | `BACKBONE-B`, `ZONE-RL`, `ZONE-RR`, diagnostic backup | `SWC-ZC-GATEWAY` pattern *(assumption)* | Independent redundant path; takes over critical routes on A failure *(assumption)* |
| Central HPC | Platform HPC design in [HPC software stack](../../03-platform/hpc/hpc-software-stack.md) | `BACKBONE-A`, `BACKBONE-B` | Mixed-criticality vehicle functions *(assumption)* | Cross-domain coordination, OTA orchestration, safety island separation per `REQ-BODY-SYS-026` |
| ADAS domain controller | `ECU-ADAS-DC` | `BACKBONE-A`, `BACKBONE-B`, `SENSOR-ETH` | `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS` | Fusion and motion requests; gPTP consumer and TSN scheduled streams |
| Powertrain and chassis domain controller | `ECU-PTW-VCU` | `BACKBONE-A` plus legacy CAN FD branch *(assumption)* | `SWC-VCU-TORQUE`, `SWC-VCU-GEAR`, `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` | Torque coordination and speed source; safety zone separated from infotainment |
| Cluster and infotainment domain controller | `ECU-IVI-CDC` | `BACKBONE-A` | `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV` | Telltales and HMI; SOME/IP service consumer, no direct rim actuation |
| Front and rear zone controllers | `ECU-ZONE-ZCU` (four instances) | `ZONE-*`, `ZCAN-*`, `ZLIN-*` | `SWC-ZC-IO`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | Zonal I/O, smart power distribution, CAN FD and LIN translation, update relay |
| Body control module | `ECU-BODY-BCM` | `ZCAN-FL` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` | Body feature coordination in the front-left zone |
| Door, seat, and lighting ECUs | `ECU-BODY-DDM`, `ECU-BODY-SEAT`, `ECU-BODY-LIGHT` | `ZCAN-*`, `ZLIN-*` | `SWC-DDM-*`, `SWC-SEAT-*`, `SWC-LIGHT-*` | Local actuation, sensing, and fault reporting |

## 5. Redundancy, Security, and Timing

- **Redundancy** *(assumption)*: critical streams between the HPC and ADAS domain controller use IEEE 802.1CB frame replication over `BACKBONE-A` and `BACKBONE-B`, with elimination at the receiver. Gateway A and B have independent power feeds and wake paths; switchover target <= 50 ms *(illustrative)*, not a safety mechanism proof.
- **Synchronization** *(assumption)*: gPTP over `SYNC-LINK` distributes one time base to zone and domain controllers; TSN scheduled traffic (IEEE 802.1Q-2022) and frame preemption protect time-critical control frames from bulk OTA or infotainment traffic.
- **Security zones** *(assumption)*: external diagnostic, central compute, ADAS and safety, powertrain and chassis, body and comfort, and infotainment. Only the gateway firewall permits inter-zone SOME/IP service discovery and UDS routing. DoIP TLS is enabled explicitly because ISO 13400-2:2025 lists TLS as optional; this supports `REQ-BODY-SYS-016` and `StR-BODY-ACCESS-005`.
- **Diagnostics (`NET-TOPO-014`)**: DoIP routing activation is accepted on both gateways, with a single active diagnostic session per target logical address *(assumption)*; translation to UDSonCAN or UDSonLIN occurs at the owning zone controller.
- **OTA (`NET-TOPO-015`)**: campaign staging on the HPC and gateways, then coordinated multi-ECU flashing over `ZONE-*` and `ZCAN-*`. Rollback timers and power preconditions follow [OTA update lifecycle](../../03-platform/ota/update-lifecycle.md) and UNECE R156.

## 6. Budgets and Assumptions

| Parameter | `VAR-PSUV-001` value | Classification |
|---|---|---|
| `BACKBONE-A` and `BACKBONE-B` average utilization | <= 45 percent of 1 Gbit/s each | *(illustrative)* |
| `ZONE-*` average utilization | <= 40 percent of 100 Mbit/s | *(illustrative)* |
| `ZCAN-*` steady-state load | <= 45 percent at 5 Mbit/s data phase | *(illustrative)* |
| gPTP synchronization accuracy across one switch hop | <= 1 us on the synchronized TSN domain | *(illustrative)* |
| End-to-end body command latency, HPC to rim actuator | <= 25 ms via one Ethernet, one CAN FD, and one LIN hop | *(illustrative)* |
| Redundant path switchover target | <= 50 ms for non-safety services | *(assumption)* |
| Zone controller count | 4 (front left, front right, rear left, rear right) | *(assumption)* |

## 7. Traceability

`VAR-PSUV-001` realizes `NET-TOPO-001`, `NET-TOPO-002`, `NET-TOPO-003`, `NET-TOPO-004`, `NET-TOPO-005`, `NET-TOPO-006`, `NET-TOPO-007`, `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-010`, `NET-TOPO-012`, `NET-TOPO-014`, `NET-TOPO-015`, and `NET-TOPO-016`. Requirements addressed include `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012` to `REQ-BODY-SYS-016`, `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-029`, and `REQ-BODY-SYS-030`; architecture chain `CH-EEA-001`; stakeholder needs `StR-BODY-PWR-001`, `StR-BODY-PWR-004`, `StR-BODY-ACCESS-005`.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| IEEE 802.1DG-2025 defines a TSN profile for automotive in-vehicle Ethernet; IEEE 802.1AS-2025 defines gPTP; IEEE 802.1CB defines frame replication and elimination | [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968), [IEEE 802.1 TSN Task Group](https://1.ieee802.org/tsn/) | accessed 2026-12-26; IEEE SA and IEEE 802.1 pages; the dual-star implementation is *(assumption)* |
| Multi-gigabit single-pair automotive PHY rates are 2.5, 5, and 10 Gbit/s | [IEEE 802.3ch-2020](https://standards.ieee.org/ieee/802.3ch/7058) | accessed 2026-12-26; IEEE SA standard page; 1000BASE-T1 primary selection is *(illustrative)* |
| SOME/IP and SOME/IP-SD are AUTOSAR Foundation specifications for service-oriented communication | [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR FO PRS SOME/IP Service Discovery R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | accessed 2026-12-26; AUTOSAR Foundation documents |
| DoIP TLS support is optional in ISO 13400-2:2025 and network segmentation is recommended for Ethernet in-vehicle networks | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; normative and recommendation sources |
| High-content vehicles combine central compute, zone controllers, and domain controllers | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-26; vendor position paper; four-zone split is *(assumption)* |

## References

1. [IEEE 802.1DG-2025 - TSN Profile for Automotive In-Vehicle Ethernet Communications](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26.
2. [IEEE 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications (gPTP)](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
3. [IEEE 802.1 TSN Task Group](https://1.ieee802.org/tsn/) - accessed 2026-12-26.
4. [IEEE 802.3ch-2020 - 2.5 Gb/s, 5 Gb/s, and 10 Gb/s Automotive Electrical Ethernet](https://standards.ieee.org/ieee/802.3ch/7058) - accessed 2026-12-26.
5. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-26.
6. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-26.
7. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
8. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
9. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
