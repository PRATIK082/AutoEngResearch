# VAR-CEV-001 - Compact EV Network Topology

**Variant ID:** `VAR-CEV-001`  
**Status:** Illustrative reference topology, 2026-12-26  
**Pattern:** Zonal with central gateway (`NET-TOPO-011`)  
**Parent:** [Per-Variant Network Topologies](README.md) - [Network layer overview](../README.md) - [NET-TOPO catalogue](../topology-catalogue.md)

## 1. Variant Scope

`VAR-CEV-001` is a **compact battery-electric reference variant** with two physical zone controllers (front and rear), one central gateway, and a modest central compute cluster. It chooses cost-conscious 100BASE-T1 zone uplinks and a 1000BASE-T1 central backbone *(illustrative)*. Body feature logic remains coordinated by the body control module (`ECU-BODY-BCM`), while the zone controllers own local I/O aggregation, power switching, and bus translation, matching the split described in [Domain vs Zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md).

Both zone controllers instantiate the same canonical zone-controller reference design `ECU-ZONE-ZCU`; the ECU ID denotes the design, not a single physical node. All timing, load, cable length, and node count figures are *(illustrative)* or *(assumption)*.

## 2. Topology Block Diagram

```mermaid
flowchart TD
    DIAG["OBD diagnostic connector and workshop tester"] -->|"DoIP NET-TOPO-008"| CGW["Central Gateway - NET-TOPO-010"]
    TEL["Telematics and OTA ingress"] -->|"100BASE-T1 NET-TOPO-003"| CGW
    CGW -->|"1000BASE-T1 NET-TOPO-004"| CCU["Central compute and cluster infotainment - ECU-IVI-CDC"]
    CGW -->|"1000BASE-T1 NET-TOPO-004"| ADAS["ADAS function host - ECU-ADAS-DC"]
    CGW -->|"100BASE-T1 zone uplink NET-TOPO-003"| ZF["Front Zone Controller - ECU-ZONE-ZCU"]
    CGW -->|"100BASE-T1 zone uplink NET-TOPO-003"| ZR["Rear Zone Controller - ECU-ZONE-ZCU"]
    ZF -->|"F-CAN-FD CAN FD NET-TOPO-001"| BCM["Body Control Module - ECU-BODY-BCM"]
    ZF -->|"F-CAN-FD CAN FD NET-TOPO-001"| VCU["Vehicle Control Unit - ECU-PTW-VCU"]
    ZF -->|"F-LIN LIN NET-TOPO-002"| LGT["Front Lighting Driver - ECU-BODY-LIGHT"]
    ZF -->|"F-LIN LIN NET-TOPO-002"| RLS["Rain and Light Sensor - LIN responder"]
    ZR -->|"R-CAN-FD CAN FD NET-TOPO-001"| DDM["Door Modules - ECU-BODY-DDM"]
    ZR -->|"R-CAN-FD CAN FD NET-TOPO-001"| SEAT["Seat Modules - ECU-BODY-SEAT"]
    ZR -->|"R-LIN LIN NET-TOPO-002"| RLT["Rear Lighting and Switch Responders"]
```

## 3. Bus Segments

| Segment label | Technology ID | Endpoints | Nominal configuration | Main traffic | Note |
|---|---|---|---|---|---|
| `ETH-CORE` | `NET-TOPO-004` | Central gateway to central compute and ADAS host | 1000BASE-T1 full duplex, 1 Gbit/s (IEEE 802.3bp-2016); no TSN scheduling on this variant *(assumption)* | SOME/IP services, OTA staging, diagnostic routing, state distribution | Single backbone; no redundant path in `VAR-CEV-001` *(assumption)* |
| `ETH-ZONE-F` | `NET-TOPO-003` | Central gateway to front zone controller | 100BASE-T1 full duplex, 100 Mbit/s (IEEE 802.3bw-2015) | CAN FD and LIN gateway translation, SOME/IP events, UDS forwarding | TC10 sleep/wake retained for parked quiescence *(assumption)* |
| `ETH-ZONE-R` | `NET-TOPO-003` | Central gateway to rear zone controller | 100BASE-T1 full duplex, 100 Mbit/s | Door, seat, and rear lighting translation; NM coordination | Mirrors `ETH-ZONE-F` behaviour |
| `F-CAN-FD` | `NET-TOPO-001` | Front zone controller, `ECU-BODY-BCM`, `ECU-PTW-VCU` | CAN FD 500 kbit/s arbitration, 2 Mbit/s data phase *(illustrative)*; approximate trunk length <= 6 m *(assumption)* | Body commands, drive readiness, energy state, power mode | Selective wake transceiver for partial networking per `REQ-BODY-SYS-004` |
| `R-CAN-FD` | `NET-TOPO-001` | Rear zone controller, door and seat modules | CAN FD 500 kbit/s arbitration, 2 Mbit/s data phase *(illustrative)*; trunk length <= 8 m *(assumption)* | Door lock and window commands, seat memory, status | E2E protection for window anti-pinch related signals per `REQ-BODY-SYS-021` |
| `F-LIN` | `NET-TOPO-002` | Front zone controller or BCM commander to front lamp drivers and rain/light sensor | LIN 20 kbit/s *(illustrative)*; 1 commander, up to 16 responders (ISO 17987) | Exterior lamp commands, sensor value frames, response status | UDSonLIN for lamp driver diagnostics per `REQ-BODY-SYS-012` |
| `R-LIN` | `NET-TOPO-002` | Rear zone controller commander to rear lighting and switch responders | LIN 20 kbit/s *(illustrative)* | Rear lighting, local switch matrix, ambient lighting | Schedule table sized for 60 percent ceiling *(illustrative)* |

## 4. ECU Node Allocation

| Node | Canonical ID | Attached segments | SWCs *(representative)* | Role and constraints |
|---|---|---|---|---|
| Central gateway | `NET-TOPO-010` design; gateway function hosted in central compute or dedicated gateway MCU *(assumption)* | `ETH-CORE`, `ETH-ZONE-F`, `ETH-ZONE-R`, diagnostic connector | `SWC-ZC-GATEWAY` pattern *(assumption)* | DoIP routing activation, firewall, SOME/IP routing, OTA relay; default-deny forwarding |
| Front zone controller | `ECU-ZONE-ZCU` | `ETH-ZONE-F`, `F-CAN-FD`, `F-LIN` | `SWC-ZC-IO`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | Front power distribution and I/O aggregation, CAN FD to LIN translation, partial-networking gateway |
| Rear zone controller | `ECU-ZONE-ZCU` | `ETH-ZONE-R`, `R-CAN-FD`, `R-LIN` | `SWC-ZC-IO`, `SWC-ZC-GATEWAY`, `SWC-ZC-POWER`, `SWC-ZC-UPDATE` | Rear I/O aggregation, door and seat bus gateway, load switching |
| Body control module | `ECU-BODY-BCM` | `F-CAN-FD`, `F-LIN` | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-PWR`, `SWC-BCM-DIAG` | Body feature owner: lighting coordination, access supervision, power modes, sleep and wake |
| Door modules | `ECU-BODY-DDM` | `R-CAN-FD` | `SWC-DDM-LOCK`, `SWC-DDM-WIN`, `SWC-DDM-MIR`, `SWC-DDM-DIAG` | Latch, lock, window anti-pinch, mirror local control |
| Seat modules | `ECU-BODY-SEAT` | `R-CAN-FD` | `SWC-SEAT-POS`, `SWC-SEAT-MEM`, `SWC-SEAT-HVAC`, `SWC-SEAT-OCC` | Seat motion and comfort; LIN sub-panel where fitted *(assumption)* |
| Lighting drivers | `ECU-BODY-LIGHT` | `F-LIN`, `R-LIN` | `SWC-LIGHT-BEAM`, `SWC-LIGHT-TURN`, `SWC-LIGHT-WELCOME`, `SWC-LIGHT-DIAG` | Lamp power stages and open-load or short-circuit diagnostics |
| Vehicle control unit | `ECU-PTW-VCU` | `F-CAN-FD` | `SWC-VCU-TORQUE`, `SWC-VCU-GEAR`, `SWC-VCU-ENERGY`, `SWC-VCU-THERMAL` | Drive readiness, torque coordination, speed source for body and ADAS |
| Cluster and infotainment controller | `ECU-IVI-CDC` | `ETH-CORE` | `SWC-CDC-HMI`, `SWC-CDC-VSTATE`, `SWC-CDC-AUDIO`, `SWC-CDC-NAV` | HMI, telltales, vehicle state presentation; SOME/IP consumer |
| ADAS function host | `ECU-ADAS-DC` | `ETH-CORE` | `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS` | Sensor fusion and motion requests; gPTP not required in this variant *(assumption)* |

## 5. Diagnostic and OTA Paths

- **Diagnostics (`NET-TOPO-014`)**: workshop tester reaches the central gateway via DoIP over the OBD connector (ISO 13400-2:2025, port 13400). The gateway checks routing activation and maps the logical address to `ETH-ZONE-F` or `ETH-ZONE-R`; the zone gateway translates to UDSonCAN (ISO 14229-3:2022 with ISO-TP) or UDSonLIN (ISO 14229-7:2022). Security access `0x27` or authentication `0x29` is enforced at the target ECU; `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`.
- **OTA (`NET-TOPO-015`)**: telematics receives the campaign package, the central gateway stages images on the compute and zone controllers, and zone controllers flash downstream CAN FD and LIN ECUs with rollback supervision. Battery, parking, and power-mode preconditions follow [OTA update lifecycle](../../03-platform/ota/update-lifecycle.md) and `REQ-BODY-SYS-030`.
- **Sleep and wake (`NET-TOPO-016`)**: CAN FD partial networking on `F-CAN-FD` and `R-CAN-FD` wakes the relevant zone controller; upstream links use TC10 or UdpNm to wake the central gateway only when required by the wake source. Quiescent-current allocation follows `REQ-BODY-SYS-005` and `StR-BODY-PWR-001`.

## 6. Budgets and Assumptions

| Parameter | `VAR-CEV-001` value | Classification |
|---|---|---|
| `F-CAN-FD` and `R-CAN-FD` steady-state load | <= 40 percent at 2 Mbit/s data phase | *(illustrative)* |
| `F-LIN` and `R-LIN` schedule utilization | <= 60 percent | *(illustrative)* |
| `ETH-ZONE-F` and `ETH-ZONE-R` average utilization | <= 35 percent of 100 Mbit/s | *(assumption)* |
| Body command latency from central compute to rim actuator | <= 35 ms including one Ethernet, one CAN FD, and one LIN hop | *(illustrative)* |
| gPTP time synchronization | Not deployed on this variant; timestamping limited to application-level counters | *(assumption)* |
| Diagnostic routing activation timeout | Workshop default per ISO 13400-2:2025; configured upper bound <= 2 s response | *(assumption)* |
| Number of LIN responders per sub-bus | <= 8 of the 16 supported by ISO 17987 | *(illustrative)* |

## 7. Traceability

`VAR-CEV-001` realizes `NET-TOPO-001`, `NET-TOPO-002`, `NET-TOPO-003`, `NET-TOPO-004`, `NET-TOPO-007`, `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-010`, `NET-TOPO-011`, `NET-TOPO-014`, `NET-TOPO-015`, and `NET-TOPO-016`. Requirements addressed include `REQ-BODY-SYS-001`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012` to `REQ-BODY-SYS-014`, `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`, and `REQ-BODY-SYS-030`; architecture chain `CH-EEA-001`; stakeholder needs `StR-BODY-PWR-001`, `StR-BODY-PWR-003`, `StR-BODY-PWR-004`, `StR-BODY-ACCESS-005`.

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| 100BASE-T1 and 1000BASE-T1 PHY rates are 100 Mbit/s and 1 Gbit/s over a single balanced pair | [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5969), [IEEE 802.3bp-2016](https://standards.ieee.org/ieee/802.3bp/5925) | accessed 2026-12-26; IEEE SA standard pages; the split of uplinks versus backbone is *(illustrative)* |
| CAN FD and LIN standard limits used in the segment table | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html) | accessed 2026-12-26; standard catalogue pages; bit-rate and trunk-length choices are *(illustrative)* |
| DoIP and UDS bus profiles apply to the diagnostic path | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-3:2022](https://www.iso.org/standard/77323.html), [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) | accessed 2026-12-26; standard catalogue pages |
| Zone-oriented gateway and power-distribution role is an industry architecture direction | [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) | accessed 2026-12-26; vendor position paper; two-zone layout is *(assumption)* |

## References

1. [IEEE 802.3bw-2015 - 100BASE-T1](https://standards.ieee.org/ieee/802.3bw/5969) - accessed 2026-12-26.
2. [IEEE 802.3bp-2016 - 1000BASE-T1](https://standards.ieee.org/ieee/802.3bp/5925) - accessed 2026-12-26.
3. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
4. [ISO 17987-4:2025 - LIN electrical physical layer specification](https://www.iso.org/standard/85128.html) - accessed 2026-12-26.
5. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
6. [ISO 14229-3:2022 - UDSonCAN](https://www.iso.org/standard/77323.html) - accessed 2026-12-26.
7. [ISO 14229-7:2022 - UDSonLIN](https://www.iso.org/standard/81381.html) - accessed 2026-12-26.
8. [Bosch - The E/E architecture of the future](https://www.bosch-mobility.com/en/mobility-topics/ee-architecture/) - accessed 2026-12-26.
