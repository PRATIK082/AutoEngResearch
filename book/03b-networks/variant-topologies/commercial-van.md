# VAR-CVAN-001 - Commercial Van Network Topology

**Variant ID:** `VAR-CVAN-001`  
**Status:** Illustrative reference topology, 2026-12-26  
**Pattern:** CAN FD and LIN heavy with central gateway (`NET-TOPO-013`)  
**Parent:** [Per-Variant Network Topologies](README.md) - [Network layer overview](../README.md) - [NET-TOPO catalogue](../topology-catalogue.md)

## 1. Variant Scope

`VAR-CVAN-001` is a **commercial van reference variant** optimized for robust, serviceable body and fleet functions rather than high-bandwidth consolidated compute. Multiple CAN FD trunks carry body, chassis, powertrain, and fleet telematics traffic; LIN sub-buses serve lighting, HVAC panel, wiper, and sensor responders. A central gateway provides protocol translation, diagnostic access, and a single 100BASE-T1 uplink to the telematics control unit *(illustrative)*.

This pattern reflects the coexistence of legacy in-vehicle networks with an Ethernet backbone noted in [ITU-T X.1381](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items). All rates, trunk lengths, node counts, and timing values beyond standard-defined limits are *(illustrative)* or *(assumption)*.

## 2. Topology Block Diagram

```mermaid
flowchart TD
    FLEET["Fleet backend and cellular telematics"] -->|"IPsec tunnel assumption"| TCU["Telematics Control Unit - fleet ingress"]
    TCU -->|"100BASE-T1 NET-TOPO-003"| CGW["Central Gateway - NET-TOPO-010"]
    OBD["OBD connector and workshop tester"] -->|"DoIP NET-TOPO-008"| CGW
    CGW -->|"B-CAN-FD CAN FD NET-TOPO-001"| BCM["Body Control Module - ECU-BODY-BCM"]
    CGW -->|"P-CAN-FD CAN FD NET-TOPO-001"| VCU["Vehicle Control Unit - ECU-PTW-VCU"]
    CGW -->|"C-CAN-FD CAN FD NET-TOPO-001"| CHASSIS["Chassis and braking ECUs"]
    CGW -->|"F-CAN-FD CAN FD NET-TOPO-001"| TCU
    BCM -->|"B-CAN-FD CAN FD NET-TOPO-001"| DDM["Door Modules - ECU-BODY-DDM"]
    BCM -->|"B-CAN-FD CAN FD NET-TOPO-001"| SEAT["Seat Modules - ECU-BODY-SEAT"]
    BCM -->|"L-LIN LIN NET-TOPO-002"| LIGHT["Exterior Lighting Drivers - ECU-BODY-LIGHT"]
    BCM -->|"L-LIN LIN NET-TOPO-002"| HVAC["HVAC Panel and Blower Responders"]
    BCM -->|"W-LIN LIN NET-TOPO-002"| WIPER["Wiper and Rain Light Sensor Responders"]
    CGW -->|"100BASE-T1 NET-TOPO-003"| IVI["Cluster and Infotainment Controller - ECU-IVI-CDC"]
```

## 3. Bus Segments

| Segment label | Technology ID | Endpoints | Configuration | Main traffic |
|---|---|---|---|---|
| `ETH-GW-TCU` | `NET-TOPO-003` | Central gateway to telematics control unit | 100BASE-T1 full duplex, 100 Mbit/s (IEEE 802.3bw-2015) | Fleet diagnostics proxy, OTA package ingress, configuration reports |
| `ETH-GW-IVI` | `NET-TOPO-003` | Central gateway to cluster and infotainment controller | 100BASE-T1 full duplex *(illustrative)* | SOME/IP vehicle state, telltales, service requests |
| `B-CAN-FD` | `NET-TOPO-001` | Central gateway, `ECU-BODY-BCM`, door and seat modules | CAN FD 500 kbit/s arbitration, 2 Mbit/s data phase *(illustrative)*; trunk length up to 15 m *(assumption)* | Door lock and latch, window control, seat status, body power modes, UDSonCAN |
| `P-CAN-FD` | `NET-TOPO-001` | Central gateway and `ECU-PTW-VCU` | CAN FD 500 kbit/s arbitration, 2 Mbit/s data phase *(illustrative)* | Drive readiness, speed, energy and charging status |
| `C-CAN-FD` | `NET-TOPO-001` | Central gateway and chassis or braking ECUs | CAN FD 500 kbit/s arbitration, 2 Mbit/s data phase *(illustrative)* | Chassis status and fleet load-related signals |
| `F-CAN-FD` | `NET-TOPO-001` | Central gateway and telematics control unit | CAN FD 500 kbit/s arbitration *(illustrative)* | Legacy fleet data bus and fallback telemetry path *(assumption)* |
| `L-LIN` | `NET-TOPO-002` | `ECU-BODY-BCM` commander to exterior lighting and HVAC responders | LIN up to 20 kbit/s (ISO 17987-4:2025); 1 commander, up to 16 responders | Lamp drive, HVAC panel switches and blower command, status feedback |
| `W-LIN` | `NET-TOPO-002` | `ECU-BODY-BCM` commander to wiper and rain/light sensor responders | LIN up to 20 kbit/s (ISO 17987-4:2025) | Wiper speed command, rain sensing, washer and wash-pump supervision |

## 4. ECU Node Allocation

| Node | Canonical ID | Attached segments | Representative SWCs | Role and constraints |
|---|---|---|---|---|
| Central gateway | `NET-TOPO-010` design | `ETH-GW-TCU`, `ETH-GW-IVI`, all CAN FD trunks | `SWC-ZC-GATEWAY` pattern *(assumption)* | CAN FD routing, DoIP routing activation, diagnostic firewall, OTA relay; default-deny table |
| Body control module | `ECU-BODY-BCM` | `B-CAN-FD`, `L-LIN`, `W-LIN` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` | Body feature owner and LIN commander; sleep/wake coordinator per `REQ-BODY-SYS-001` to `REQ-BODY-SYS-005` |
| Door modules | `ECU-BODY-DDM` | `B-CAN-FD` | `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG` | Latch, lock, window anti-pinch, fleet cargo-access status |
| Seat modules | `ECU-BODY-SEAT` | `B-CAN-FD` | `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` | Seat position and heating; occupancy status |
| Lighting drivers | `ECU-BODY-LIGHT` | `L-LIN` | `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG` | LED lamp power stages and load-fault reporting |
| Vehicle control unit | `ECU-PTW-VCU` | `P-CAN-FD` | `SWC-VCU-TORQUE`, `SWC-VCU-GEAR`, `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` | Powertrain coordination and vehicle speed source |
| Cluster and infotainment controller | `ECU-IVI-CDC` | `ETH-GW-IVI` | `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV` | Telltales, fleet driver messages, vehicle state display |
| Telematics control unit | Fleet telematics ECU *(assumption; no canonical ECU ID assigned in `ecus/`)* | `ETH-GW-TCU`, `F-CAN-FD` | Fleet telemetry and update client *(assumption)* | Backend connectivity, fleet configuration, remote diagnostics proxy, OTA download |

## 5. Fleet Diagnostics and OTA Paths

- **Workshop diagnostics (`NET-TOPO-014`)**: tester connects at the OBD connector and uses DoIP (ISO 13400-2:2025) to reach the central gateway, which activates routing and translates to UDSonCAN (ISO 14229-3:2022 with ISO 15765-2:2024) on `B-CAN-FD`, `P-CAN-FD`, or `C-CAN-FD`, and to UDSonLIN (ISO 14229-7:2022) behind `ECU-BODY-BCM`. Security access `0x27` or authentication `0x29` protects actuator overrides; `REQ-BODY-SYS-012` to `REQ-BODY-SYS-014`.
- **Fleet remote diagnostics** *(assumption)*: telematics queries selected UDS data records through the gateway with a stricter allow-list than workshop access; remote actuator control is disabled by default. This supports `REQ-BODY-SYS-016` and `StR-BODY-ACCESS-005`, and aligns with ISO/SAE 21434 and UNECE R155 security expectations.
- **Fleet OTA (`NET-TOPO-015`)**: backend pushes a signed campaign to telematics, the gateway stages and distributes packages over CAN FD (ISO-TP segmentation) with rollback supervision. Depot power and parking preconditions reduce update risk; `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`.
- **Sleep and wake (`NET-TOPO-016`)**: CAN FD selective wake on `B-CAN-FD` and partial networking preserve parked quiescent current; `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `StR-BODY-PWR-001`.

## 6. Budgets and Assumptions

| Parameter | `VAR-CVAN-001` value | Classification |
|---|---|---|
| `B-CAN-FD`, `P-CAN-FD`, `C-CAN-FD` steady-state load | <= 50 percent at 2 Mbit/s data phase | *(illustrative)* |
| `L-LIN` and `W-LIN` schedule utilization | <= 65 percent | *(illustrative)* |
| `ETH-GW-TCU` average utilization | <= 20 percent of 100 Mbit/s | *(assumption)* |
| Body command latency from BCM to LIN responder | <= 25 ms within one CAN FD and one LIN hop | *(illustrative)* |
| Fleet remote diagnostic query response from gateway | <= 5 s including cellular link *(assumption)* | *(assumption)* |
| Fleet allow-list scope | Read-only data records and DTC snapshots; no actuator control | *(assumption)* |

## 7. Traceability

`VAR-CVAN-001` realizes `NET-TOPO-001`, `NET-TOPO-002`, `NET-TOPO-003`, `NET-TOPO-007`, `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-010`, `NET-TOPO-013`, `NET-TOPO-014`, `NET-TOPO-015`, and `NET-TOPO-016`. Requirements addressed include `REQ-BODY-SYS-001`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012` to `REQ-BODY-SYS-016`, `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`, and `REQ-BODY-SYS-030`; architecture chain `CH-EEA-001`; stakeholder needs `StR-BODY-PWR-001`, `StR-BODY-PWR-003`, `StR-BODY-PWR-004`, `StR-BODY-ACCESS-005`.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| Ethernet top-level backbone with legacy in-vehicle networks retained and central gateway policy enforcement | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; public ITU-T recommendation; the exact four CAN FD trunks are *(assumption)* |
| LIN is intended for low-cost body control such as door modules and air conditioning | [ISO 17987-3:2025](https://www.iso.org/standard/85127.html) | accessed 2026-12-26; standard catalogue page; HVAC and wiper LIN mapping is *(assumption)* |
| CAN FD frame and ISO-TP transport support UDS over CAN | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 15765-2:2024](https://www.iso.org/standard/84211.html), [ISO 14229-3:2022](https://www.iso.org/standard/77323.html) | accessed 2026-12-26; standard catalogue pages |
| DoIP provides Ethernet diagnostic transport while TLS and firewall are optional | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) | accessed 2026-12-26; standard catalogue page |
| Cybersecurity and software update processes apply to connected fleet vehicles | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | accessed 2026-12-26; normative references |

## References

1. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
2. [ISO 17987-3:2025 - LIN protocol specification](https://www.iso.org/standard/85127.html) - accessed 2026-12-26.
3. [ISO 17987-4:2025 - LIN electrical physical layer specification](https://www.iso.org/standard/85128.html) - accessed 2026-12-26.
4. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
5. [ISO 15765-2:2024 - DoCAN transport protocol](https://www.iso.org/standard/84211.html) - accessed 2026-12-26.
6. [ISO 14229-3:2022 - UDSonCAN](https://www.iso.org/standard/77323.html) - accessed 2026-12-26.
7. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-26.
8. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
9. [IEEE 802.3bw-2015 - 100BASE-T1](https://standards.ieee.org/ieee/802.3bw/5969) - accessed 2026-12-26.
10. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-26.
11. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-26.
12. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-26.
