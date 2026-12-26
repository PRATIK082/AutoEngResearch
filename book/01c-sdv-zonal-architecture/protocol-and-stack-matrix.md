# Repository-Wide Protocol and Stack Matrix — SDV Zonal Architecture

**Level:** SYS.2 / SWE.1 / SWE.2  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Baseline:** [SDV architecture overview](./sdv-architecture-overview.md) · [Canonical ECU master catalogue](./ecu-master-catalogue.md) · [User ECU derivation trace](./user-ecu-derivation-trace.md) · [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Scope:** All physical links, TSN mechanisms, middleware, diagnostics, security and AUTOSAR platform layers used by the 153 canonical entries across D1–D8. Date: 2026-12-26.

---

## 1. Layering thesis

The SDV zonal network is a **three-tier, mixed-criticality protocol fabric**: a deterministic high-bandwidth Ethernet backbone connecting HPCs and the four ZCUs; regional zone access combining 1000/100BASE-T1, CAN FD, CAN XL and LIN 2.2A; and edge/sensor links including FlexRay (legacy), GMSL2, FPD-Link III, A2B and PSI5. No single protocol spans the whole vehicle: the ZCU is the protocol translation and policy boundary between signal-oriented Classic ECUs and service-oriented Adaptive/HPC partitions.

Three invariants govern every stack choice:

1. **Safety traffic is bounded locally.** ASIL-D braking, steering and airbag loops terminate on edge ECUs with CAN FD or dedicated channels; Ethernet/SOA is never the sole path for a <20 ms *(illustrative)* FTTI loop.
2. **Time is a shared resource.** IEEE 802.1AS gPTP distributes a single vehicle timebase from the backbone grandmaster to HPC, ZCU and sensor front-ends, with hardware timestamps at camera, radar and LiDAR capture points.
3. **Every cross-domain boundary is authenticated and E2E-protected.** SecOC on CAN FD/CAN XL, MACsec on Ethernet, TLS 1.3 to backend, and AUTOSAR E2E profiles on safety-relevant signals; diagnostic writes require UDS 0x29 authentication.

```mermaid
flowchart TD
  subgraph APP["Application and functions D1 to D8"]
    FUNC["ADAS fusion and planning, body comfort, powertrain, energy, cockpit, security"]
    DIAGAPP["UDS diagnostic services and EOL routines"]
    OTAAPP["UCM OTA campaign and signed package install"]
  end
  subgraph PLAT["Platform runtime"]
    CP["AUTOSAR Classic OS, RTE and VFB, SWC and BSW"]
    AP["AUTOSAR Adaptive ara com, ara diag, ara ucm, ara sm, ara crypto"]
    NONAUT["Non-AUTOSAR Linux or QNX or safety hypervisor guests"]
  end
  subgraph MW["Middleware and services"]
    SOMEIP["SOME/IP and SOME/IP SD"]
    DDS["DDS RTPS and QoS"]
    DOIP["DoIP ISO 13400"]
    E2E["AUTOSAR E2E profiles and SecOC"]
    GPTP["gPTP 802.1AS time sync"]
  end
  subgraph SEC["Security and diagnostics"]
    MACSEC["MACsec 802.1AE"]
    IPSEC["IPsec ESP and IKEv2"]
    TLS["TLS 1.3"]
    DCMDEM["DCM and Dem with NVM DTC memory"]
    HSM["HSM secure boot and key store"]
  end
  subgraph TSN["TSN switching and link scheduling"]
    QBV["802.1Qbv time-aware shaper"]
    QCI["802.1Qci per-stream filtering and policing"]
    CB["802.1CB FRER replication and elimination"]
    VLAN["VLAN priority and ingress policing"]
  end
  subgraph PHY["Physical and link tiers"]
    ETH["10GBASE-T1 and 1000BASE-T1 and 100BASE-T1"]
    CAN["CAN FD and CAN XL"]
    LIN["LIN 2.2A"]
    FR["FlexRay legacy"]
    SER["GMSL2, FPD-Link III, A2B, PSI5"]
    V2G["ISO 15118 V2G PLC"]
  end

  FUNC --> CP
  FUNC --> AP
  FUNC --> NONAUT
  DIAGAPP --> DCMDEM
  OTAAPP --> AP
  CP --> E2E
  AP --> SOMEIP
  AP --> DDS
  CP --> SOMEIP
  DCMDEM --> DOIP
  DOIP --> TLS
  E2E --> SEC
  SOMEIP --> GPTP
  DDS --> GPTP
  SOMEIP --> QBV
  DDS --> QCI
  DOIP --> QCI
  GPTP --> CB
  QBV --> ETH
  QCI --> ETH
  CB --> ETH
  E2E --> CAN
  E2E --> LIN
  E2E --> FR
  MACSEC --> ETH
  IPSEC --> TLS
  TLS --> SOMEIP
  HSM --> MACSEC
  HSM --> E2E
  FUNC --> SER
  FUNC --> V2G
```

## 2. Physical and link-layer matrix

Normative constants are cited in the standard column; all rates, topology lengths, cycle times and utilization targets not mandated by a standard are *(illustrative)* or *(assumption)*.

| Technology | Standard | Rate / frame *(normative unless noted)* | Topology | Tier and typical users | Design notes |
|---|---|---|---|---|---|
| CAN FD | ISO 11898-1/-2 | Up to 64 byte payload; arbitration 0.5 Mbit/s and data phase 2–5 Mbit/s typical *(illustrative)* | Multi-drop bus, 2 wire, terminated | Zone access and safety island: ESC, EPS, BBW, SRS, BCM, DCM | SecOC and AUTOSAR E2E; dominant-state fault and bus-off recovery supervision |
| CAN XL | ISO 11898-1:2024 | Up to 2048 byte payload; data phase 10 Mbit/s class *(illustrative deployment)* | Multi-drop bus | Emerging zone-to-HPC and high-payload diagnostic tunnel | Enables Ethernet-frame tunnelling and larger secured PDUs; transceiver ecosystem still maturing *(assumption)* |
| LIN 2.2A | ISO 17987 series / LIN 2.2A | 20 kbit/s max, 19.2 kbit/s typical; 8 byte frames; single master, up to 16 slaves | Single wire, multi-drop | Edge body: DCM, RLS, AMB, USS, SUNSH, KICK | Scheduled frames, checksum, wake pulse 250 us–5 ms *(normative)*, UDSonLIN `0x3C`/`0x3D` |
| FlexRay | ISO 10681 series | 10 Mbit/s per channel, dual-channel redundancy; static and dynamic segments | Multi-drop or star, 2 channels | Legacy chassis safety island: ESC/EPS/BBW carry-over variants | Deterministic static segment; retained only for carry-over platforms, not new SDV zones *(assumption)* |
| 100BASE-T1 | IEEE 802.3bw | 100 Mbit/s, single balanced pair | Point-to-point | Zone access: V2X, camera modules, corner radar, USS gateway | PoDL IEEE 802.3bu optional *(assumption)*; low-cost PHY for sensor heads |
| 1000BASE-T1 | IEEE 802.3bp | 1000 Mbit/s, single balanced pair | Point-to-point, switched | ZCU-to-backbone, LiDAR, night vision, HPC peripheral | PoDL IEEE 802.3bu; TSN capable PHY/MAC with hardware timestamp |
| 10GBASE-T1 | IEEE 802.3cy | 10 Gbit/s, single balanced pair | Point-to-point, redundant ring | HPC-ADAS to HPC-CENTRAL and backbone switch fabric | Sensor raw-stream aggregation and OTA bursts; thermal/PHY power budget *(illustrative)* |
| GMSL2 | Public serialiser/deserialiser interface datasheets | 6 Gbit/s forward and 187.5 Mbit/s reverse class *(vendor datasheet)* | Point-to-point coax with power over coax | Front/surround/rear camera modules `ECU-AD-CAM-F/R`, `ECU-AD-SVC` | MIPI CSI-2 payload, hardware trigger, camera control over reverse channel |
| FPD-Link III | Public serialiser/deserialiser interface datasheets | 3–4.16 Gbit/s class *(vendor datasheet)* | Point-to-point coax or STP with power over coax | Alternative camera and display serial links | Frame integrity info and embedded control channel; lane count scales with camera count |
| A2B | Public automotive audio bus datasheets | 50 Mbit/s class, TDM transport, up to 32 nodes *(vendor datasheet)* | Daisy-chain UTP or coax, phantom power | Cabin microphone arrays `ECU-IF-MIC`, ANC `ECU-IF-ANC`, amplifier | Deterministic TDM audio and control; synchronous sampling for beamforming |
| PSI5 | PSI5 specification | 125 or 189 kbit/s class, 2-wire current-modulated *(specification)* | Point-to-point or bus | Restraint sensors and `ECU-CH-SRS`, crash/impact sensors, torque/pedal sensors | Sensor-powered two-wire interface with time-division slots and CRC |
| ISO 15118 V2G | ISO 15118-2, -20 | PLCHomePlug Green PHY, EXI XML over TLS | Point-to-point EVSE | `ECU-EN-ISO15118`, `ECU-PT-BMS`, `ECU-EN-OBC` | Plug and Charge certificate handling; -20 bidirectional power transfer and DC |

## 3. Concrete frame and service examples

All identifiers, ports and byte layouts below are *(illustrative)* engineering examples, not production database values.

| Example | Layout / payload | Protection | Sender to receiver |
|---|---|---|---|
| CAN FD motion request `ADAS_DecelReq` *(illustrative ID 0x1A0)* | 8–16 bytes: DecelRequest, RequestCounter, DriverOverrideVeto, ODDValid, Reserved *(illustrative)* | AUTOSAR E2E Profile 5: CRC-16, 8 bit counter, 16 bit Data ID; plus SecOC truncated MAC and freshness value | `ECU-AD-CTRL` to `ECU-CH-ESC`, `ECU-CH-BBW` |
| CAN FD body lock command `Body_LockCmd` *(illustrative ID 0x2C1)* | 4 bytes: LockMode, KeysOutsideBitmap, AuthTokenShort, Counter *(illustrative)* | E2E Profile 2 plus SecOC freshness/MAC | `ECU-BD-PEPS` via `ZCU-FL` to `ECU-BD-DCM-*` |
| LIN 2.2A door command `DDM_LockCmd` *(illustrative frame 0x20)* | 8 bytes: WalkAwayLockReq, DeadlockReq, ChildLockReq, Counter, CRC *(illustrative)* | LIN checksum plus payload counter, end-of-travel current signature feedback on `DDM_DoorStatus` `0x21` | `ZCU-FL` LIN master to `ECU-BD-DCM-FL` |
| FlexRay static frame *(legacy)* | 8–12 byte brake/steering command in static slot of 10 ms cycle *(assumption)* | E2E Profile 1 or 6 plus dual-channel redundancy comparison | Legacy `ECU-CH-ESC` to `ECU-CH-EPS` |
| SOME/IP-SD `OfferService` | Service ID `0x1234`, Instance `0x0001`, Major/Minor Version, TTL 3 s *(assumption)*, IPv4 endpoint and UDP/TCP port *(illustrative)* | UDP multicast, secured by VLAN/ingress filter and application-level freshness | `ZCU-FL` to `HPC-CENTRAL` |
| SOME/IP-SD `SubscribeEventgroup` | Client subscription to `VehicleState` eventgroup with initial data request *(illustrative)* | Eventgroup TTL supervision and event sequence counter | `HPC-COCKPIT` to `ZCU-FL` |
| SOME/IP `VehiclePowerMode` event | PowerMode enum, KL15 state, DriveMode, timestamp, sequence counter *(illustrative)* | MACsec on backbone, application sequence counter | `HPC-CENTRAL` to all ZCU and HPC |
| DDS `WorldModelObjects` Topic | Object track array, covariance, sensor source bitmap, gPTP capture timestamp *(illustrative)* | QoS: Reliability RELIABLE, Deadline 20 ms, Liveliness AUTOMATIC, History KEEP_LAST *(illustrative)*, CRC-32 payload check | `ECU-AD-SF` to `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-LKA` |
| DoIP `RoutingActivationRequest` | 0x0005 with activation type and source address *(normative per ISO 13400-2)* | TCP 13400 *(normative)*, diagnostic gateway allow-list | Tester to `ECU-NW-DIAG` / `ECU-SY-DCM` |
| UDS `0x22` ReadDataByIdentifier over DoIP | DID `0xF190` VIN or OEM DID for calibration hash *(illustrative)* | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(normative per ISO 14229-1)* | Tester to `HPC-ADAS` or ZCU-routed ECU |
| UDS `0x31` RoutineControl and `0x29` SecurityAccess | RoutineIdentifier for camera self-test or window anti-pinch learn; seed/key challenge with HSM derivation *(illustrative)* | Security level gating, signed diagnostic certificate *(assumption)* | Tester to D3/D4 ECU |
| UDSonLIN `0x3C`/`0x3D` | Single-frame and multi-frame segmentation with NAD *(illustrative NAD 0x21)* | LIN checksum and scheduling slot ownership | `ZCU-FL` to `ECU-BD-DCM-FL` |
| SecOC authenticated PDU | Secured PDU = original PDU + truncated freshness value + truncated CMAC *(AUTOSAR SecOC)* | AES-CMAC using HSM key; freshness counter and resynchronisation window *(illustrative: 4–8 byte MAC)* | Any safety or access-critical CAN FD link |
| ISO 15118 `V2GMessage` | EXI-encoded SessionSetup, ServiceDiscovery, ChargeParameterDiscovery, Authorization *(normative structure)* | TLS 1.3 / certificate-based Plug and Charge | `ECU-EN-ISO15118` to EVSE |

## 4. TSN, time synchronisation and redundancy matrix

| Mechanism | Standard | Function | Configuration guidance *(illustrative)* | Primary consumers |
|---|---|---|---|---|
| gPTP | IEEE 802.1AS-2020 | Grandmaster election, path-delay measurement, synchronised hardware clock | Grandmaster on `HPC-CENTRAL`/`ECU-NW-TSYNC`; sync interval 2 ms; in-vehicle accuracy target <1 us to 10 us *(illustrative)*; holdover 100 ms *(assumption)* | `ECU-AD-SF`, `ECU-AD-LID`, `ECU-AD-CAM-F`, `ECU-AD-ADS` |
| TAS | IEEE 802.1Qbv | Time-aware shaper with gate-control lists per priority queue | Cycle 10 ms; guard band 10–30 us *(illustrative)*; reserved window for ASIL-D motion and gPTP | Backbone switch, `HPC-ADAS`, `ZCU-*` |
| PSFP | IEEE 802.1Qci | Per-stream filtering and policing: stream gate, token bucket, frame dropping | Max burst sized to 1–2 frames per stream *(assumption)*; drop and count misbehaving streams | Backbone switch, `ECU-NW-FW` IDS |
| FRER | IEEE 802.1CB | Frame replication and elimination over disjoint paths | Two disjoint paths through redundant ring; sequence recovery window 50 frames *(illustrative)* | `HPC-ADAS` to `HPC-CENTRAL` and `ZCU-FL/FR` |
| Frame preemption | IEEE 802.1Qbu / 802.3br | Express vs preemptable MAC queues | Express for control and time sync; preemptable for OTA and diagnostics | Backbone switch fabric |
| Configuration | IEEE 802.1Qcc / AUTOSAR TSN | Centralised or distributed stream reservation and schedule generation | Offline generated gate-control lists signed and installed via `ECU-SY-UCM` | `ECU-NW-TSYNC`, `ZCU-*` |
| Link security | IEEE 802.1AE MACsec | Hop-by-hop encryption and integrity with GCM | Rekey period and key server via `ECU-SY-HSM`; optional on sensor VLANs *(assumption)* | Backbone and HPC-to-ZCU links |

## 5. Middleware and SOA matrix

| Middleware | Specification | Transport and discovery | QoS / timing behaviour | Where used |
|---|---|---|---|---|
| SOME/IP + SOME/IP-SD | AUTOSAR SOME/IP Protocol and Service Discovery specifications | UDP for events, TCP for large RPC; SD multicast 224.244.224.245 port 30490 *(normative)* | No built-in hard real-time guarantee; discovery latency depends on TTL, repetitions and multicast health; TSN reduces jitter *(lab references in `research/` corpus)* | `HPC-CENTRAL`, `HPC-COCKPIT`, `ZCU-*`, D4 comfort services, D6/D8 orchestration |
| DDS | OMG DDS 1.4 and RTPS 2.3 | UDP multicast/unicast, RTPS discovery | Rich QoS: Deadline, Liveliness, Reliability, Durability, Ownership, Lifespan; implementation-specific thread scheduling requires CPU isolation and deadline monitoring | `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS`, `ECU-AD-DC`, sensor topic bus |
| DoIP | ISO 13400 series | TCP 13400 and UDP 13400 *(normative)*; routing activation required | Diagnostic priority above bulk traffic; gateway throttles to protect safety streams *(assumption)* | `ECU-NW-DIAG`, `ECU-SY-DCM`, all UDS endpoints |
| Signal-to-service bridge | AUTOSAR CP/AP gateway patterns | Classic Com/PduR signals to Adaptive ara::com services | Must preserve atomicity of signal groups and append E2E on conversion; gateway is a latency and failure boundary | `ZCU-*` and `ECU-NW-CGW` |

## 6. Security, diagnostics and lifecycle matrix

| Layer | Standard | Mechanism | Key / trust anchor | Notes |
|---|---|---|---|---|
| SecOC | AUTOSAR SecOC | Freshness value plus truncated MAC on CAN FD / CAN XL / LIN payloads | Symmetric key in HSM, freshness counter with resync | Used for PEPS lock, ADAS motion requests, chassis arbitration |
| MACsec | IEEE 802.1AE | Hop-by-hop authenticated encryption on Ethernet | Group connectivity association key from `ECU-SY-HSM` | Protects against on-wire injection and passive eavesdropping |
| IPsec | RFC 4301, IKEv2 RFC 7296 | Network-layer ESP tunnel for IP traffic | Certificate or pre-shared key in HSM | Backend VPN tunnel via TCU `ECU-IF-TEL`; optional internal zone segmentation *(assumption)* |
| TLS | RFC 8446 TLS 1.3 | Transport security for DoIP backend, OTA download, ISO 15118 | PKI certificate chain from `ECU-SY-PKI`, HSM private keys | Mutual authentication for backend and charging station |
| UDS | ISO 14229-1/-2/-3/-7 | Diagnostic sessions, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x29`, `0x34`–`0x37`, `0x85` | `0x29` SecurityAccess seed/key with HSM | Over CAN FD, LIN (ISO 14229-7) and DoIP |
| DCM | AUTOSAR Diagnostic Communication Manager | UDS protocol handling, session and security state, routing | Configured diagnostic descriptions | Classic BSW module; Adaptive has `ara::diag` UDS handling |
| Dem | AUTOSAR Diagnostic Event Manager | Fault event monitoring, debounce, DTC and freeze-frame storage in NVM | Event-to-DTC mapping and healing criteria | Shares fault matrix with `ECU-SY-DEM` and `ECU-SY-EDR` |
| UCM | AUTOSAR Update and Configuration Manager | Signed A/B slot installation, activation in safe state, rollback | Signature verification via HSM and `ECU-SY-PKI` | Coordinated by `ECU-SY-OTA`; UN R156 conformity |
| V2G security | ISO 15118-2/-20 | Plug and Charge certificates, EXI over TLS | OEM and charging PKI | `ECU-EN-ISO15118` and `ECU-PT-BMS` |

## 7. AUTOSAR Classic and Adaptive platform matrix

| Aspect | AUTOSAR Classic Platform | AUTOSAR Adaptive Platform |
|---|---|---|
| Runtime and OS | Fixed-priority OSEK-based AUTOSAR OS, static schedule tables, partitioned OS-Applications | POSIX OS with C++17 *(R25-11 minimum)*, dynamic threads, hypervisor guests |
| Application interface | Software Components SWC, runnables, ports; RTE implements the VFB | Adaptive Applications using `ara::com`, `ara::diag`, `ara::ucm`, `ara::sm`, `ara::log`, `ara::crypto`, `ara::phm`, `ara::exec` |
| Communication model | Signal-based, statically routed through Com/PduR/CanIf/LinIf/EthIf/SoAd | Service-oriented SOME/IP and event-driven ara::com; DDS used via middleware integration |
| Safety capability | ASIL-D capable with well-established MCAL, WdgM and E2E | Mixed-criticality with hypervisor/partition isolation; certification evidence needed per integration |
| Diagnostics and update | DCM, Dem, NVM, bootloader outside AUTOSAR scope, UDS on CAN/LIN/DoIP | `ara::diag` UDS, UCM with signed packages, Persistency, State Management |
| Typical hosts | `ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-SRS`, `ECU-PT-ECM`, `ECU-BD-BCM`, `ECU-BD-DCM-*` and all ZCU Classic partitions | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS` |
| Engineering risk | Multicore BSW distribution and ARXML complexity; late timing spikes | Middleware jitter, discovery latency and freedom-from-interference evidence on shared SoC |

## 8. E2E profiles and timeout / debounce guidance

Profile selection follows the AUTOSAR E2E specification; CRC polynomial and counter widths are normative per profile, while the mapping to signals below is *(illustrative)*.

| E2E profile | Integrity mechanism | Typical use *(illustrative)* | Timeout / debounce guidance *(illustrative)* |
|---|---|---|---|
| Profile 1 | CRC-8H2F, 4 bit sequence counter, Data ID | Short CAN FD status frames, low-criticality body signals | Timeout 150–300 ms *(illustrative)*; debounce 3 frames *(illustrative)* |
| Profile 2 | CRC-16, 4 bit counter, 16 bit Data ID | Radar objects, lighting/ADB commands, lock commands | Timeout 60–100 ms *(illustrative)*; debounce 2–3 cycles *(illustrative)* |
| Profile 5 | CRC-16, 8 bit counter, 16 bit Data ID | ASIL-D brake, steering and torque requests *(illustrative)* | Timeout 20–30 ms *(illustrative)*; immediate veto on counter jump; MRM on 3 misses *(illustrative)* |
| Profile 6 | CRC-64, 16 bit counter, 32 bit Data ID | Long safety payloads and FlexRay carry-over | Timeout 20–50 ms *(illustrative)*; debounce 2 cycles *(illustrative)* |
| Profile 7 | CRC-8, 4 bit counter, no Data ID | Point-to-point private links with fixed data ID | Timeout 100 ms *(illustrative)*; debounce 3 frames *(illustrative)* |
| Profile 11 | CRC-32, 16 bit counter, 32 bit Data ID | Large CAN FD or Ethernet safety PDUs, configuration data | Timeout 50–150 ms *(illustrative)*; debounce 2 cycles *(illustrative)* |
| SecOC | Truncated MAC plus freshness counter | Authentication against deliberate spoofing on CAN FD/CAN XL | Freshness resync window and replay window *(assumption: 5 s)* |

**Debounce philosophy:** safety-critical loss of supervision uses short timeouts with immediate safe-state fallback; comfort switch inputs use 10–30 ms *(illustrative)* glitch debounce; sensor plausibility and degradation flags require 2–3 consecutive bad cycles *(illustrative)* to avoid nuisance MRM; DTC storage requires OEM-specific maturity and healing counters *(illustrative: 3 consecutive faults to set, 10 consecutive passes to heal)*.

## 9. Bus-load topology per tier

All utilization, frame-size and cycle numbers are *(illustrative)* or *(assumption)* and must be confirmed by message-schedule and network-calculus analysis on the selected hardware.

| Tier | Link technology | Topology | Cycle / frame budget *(illustrative)* | Target utilization *(illustrative)* | Redundancy and QoS |
|---|---|---|---|---|---|
| Backbone | 10GBASE-T1 and 1000BASE-T1 with TSN | Redundant dual ring between `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL` and four ZCU | Control 10 ms, sensor 20 ms, OTA bulk best-effort *(illustrative)* | <45% reserved/static, <70% peak burst *(illustrative)* | 802.1CB FRER on disjoint paths, 802.1Qbv guards, 802.1Qci policers |
| Zone access | 1000BASE-T1 plus CAN FD and CAN XL | Star from each ZCU to regional smart sensors/actuators | CAN FD 10–100 ms; zone Ethernet 20–50 ms *(illustrative)* | CAN FD <60%; Ethernet <50% *(illustrative)* | eFuse segmentation, per-zone VLAN, SecOC on CAN FD |
| Edge body | LIN 2.2A | Single-master sub-bus per ZCU, up to 16 slaves | 20–100 ms schedule slots *(illustrative)* | <70% schedule table occupancy *(assumption)* | Checksum, frame counter, LIN sleep/wake |
| Safety island | Dedicated CAN FD plus hardwired channels | Point-to-point or short bus between `SAFETY-ISLAND`, ESC, EPS, BBW, SRS | 10 ms ASIL-D request and status *(illustrative)* | <40% to leave burst margin *(illustrative)* | Dual-inverted safety enable, independent power and clock, E2E Profile 5 |
| Sensor serial | GMSL2 / FPD-Link III / A2B / PSI5 | Point-to-point or daisy-chain to ZCU or HPC deserialiser | Camera 30–60 fps; A2B TDM frame 1 ms; PSI5 slot 250 us *(illustrative)* | Link bandwidth sized for 1.3× peak burst *(assumption)* | Link CRC, frame counter, trigger sync to gPTP |
| Charging | ISO 15118 PLC | Dedicated EVSE-to-EV link | Session messages event-driven | Dedicated medium, no vehicle bus contention | TLS 1.3 and certificate chain |

## 10. Interaction sequence: service call, time sync and diagnostic routing

```mermaid
sequenceDiagram
  participant TSC as ECU-NW-TSYNC grandmaster
  participant ADAS as HPC-ADAS ECU-AD-SF
  participant SW as TSN switch fabric
  participant ZCU as ZCU-FL
  participant SEN as ECU-AD-CAM-F and ECU-AD-FR
  participant DIAG as ECU-SY-DCM and tester

  TSC->>SW: gPTP Sync and Follow_Up with hardware timestamp
  SW->>ADAS: gPTP privilege port correction
  SW->>ZCU: gPTP correction and PTP to local sensor trigger
  ZCU->>SEN: Hardware trigger aligned to gPTP epoch
  SEN->>ZCU: GMSL2 frame and radar object with capture timestamp
  ZCU->>SW: SOME/IP event or CAN FD E2E Profile 2 with SecOC MAC
  SW->>SW: 802.1Qci policer and 802.1Qbv gate and MACsec check
  SW->>ADAS: 802.1CB replicated frames with FRER elimination
  ADAS->>ADAS: Validate E2E and timestamp alignment, publish DDS topic
  DIAG->>SW: DoIP RoutingActivationRequest and UDS 0x22 read
  SW->>ZCU: Routed UDS request under 802.1Qci diagnostic bandwidth cap
  ZCU-->>DIAG: DID response within P2Server 50 ms
  Note over SW,ADAS: If MACsec or E2E fails, frame is dropped and Dem event is raised with security log
```

## 11. Bus-load and failover topology view

```mermaid
flowchart LR
  subgraph UPPER["Upper and central compute"]
    A["HPC-ADAS dual 10GBASE-T1"]
    C["HPC-COCKPIT 1000BASE-T1"]
    M["HPC-CENTRAL grandmaster and OTA"]
  end
  subgraph RING["Redundant TSN backbone ring A and ring B"]
    SA["Switch A path"]
    SB["Switch B path"]
  end
  subgraph ZONE["Four zone access nodes"]
    Z1["ZCU-FL CAN FD and LIN and 1000BASE-T1"]
    Z2["ZCU-FR CAN FD and LIN and 1000BASE-T1"]
    Z3["ZCU-RL CAN FD and LIN and 1000BASE-T1"]
    Z4["ZCU-RR CAN FD and LIN and 1000BASE-T1"]
  end
  subgraph EDGE["Safety island and edge buses"]
    SI["Dedicated ASIL-D CAN FD safety channel"]
    CAN["CAN FD body and powertrain bus"]
    LIN["LIN 2.2A sub-buses"]
    SER["GMSL2 and FPD-Link and A2B and PSI5"]
  end

  A -- "10GBASE-T1 plus FRER" --> SA
  A -- "10GBASE-T1 plus FRER" --> SB
  M -- "1000BASE-T1" --> SA
  C -- "1000BASE-T1" --> SB
  SA --> Z1
  SA --> Z3
  SB --> Z2
  SB --> Z4
  Z1 --> SI
  Z2 --> SI
  Z1 --> CAN
  Z2 --> CAN
  Z3 --> CAN
  Z4 --> CAN
  Z1 --> LIN
  Z4 --> LIN
  Z1 --> SER
  Z2 --> SER
  Z3 --> SER
  Z4 --> SER
```

## 12. Link supervision and failover state machine

```mermaid
stateDiagram-v2
  [*] --> LINK_DOWN
  LINK_DOWN --> SYNCING: PHY link up and gPTP announce received
  SYNCING --> NOMINAL: gPTP locked and E2E error ratio below threshold
  SYNCING --> DEGRADED: gPTP timeout or excessive E2E errors
  NOMINAL --> DEGRADED: Stream policing drop or single path loss
  NOMINAL --> SECURITY_ALERT: MACsec or SecOC authentication failure
  DEGRADED --> NOMINAL: FRER alternate path healthy and policer clear
  DEGRADED --> SAFE_CHANNEL: Dual path loss or grandmaster holdover expired
  SECURITY_ALERT --> NOMINAL: Key rotation and intrusion event cleared
  SECURITY_ALERT --> SAFE_CHANNEL: Persistent spoofing on safety stream
  SAFE_CHANNEL --> NOMINAL: Independent supervisor confirms recovery
  SAFE_CHANNEL --> SAFE_STOP: Safety island request rejected
```

## 13. Stack allocation by ECU family

| Domain / host family | Physical tier | Middleware | OS / platform | Safety and security essentials |
|---|---|---|---|---|
| D1 Powertrain and D2 Chassis safety island | CAN FD, FlexRay legacy, dedicated channels | Signal-based Com/PduR, SOME/IP at gateway | AUTOSAR Classic, lockstep MCU | E2E Profile 5, SecOC, WdgM, independent power/clock |
| D3 ADAS and ADS | GMSL2/FPD-Link, 100/1000BASE-T1, 10GBASE-T1 backbone | DDS internal, SOME/IP external, gPTP | AUTOSAR Adaptive plus hypervisor plus safety MCU | E2E Profile 5 on requests, MACsec, SOTIF ODD monitor |
| D4 Body and Lighting | LIN 2.2A, CAN FD, 1000BASE-T1 | Signal-based in zone, SOME/IP to HPC | AUTOSAR Classic on S32K3-class MCU | E2E Profile 1/2, SecOC on lock/ADB, UDSonLIN |
| D5 Infotainment and Connectivity | 1000BASE-T1, A2B, GMSL2, 5G/GNSS/Wi-Fi | SOME/IP + SD, TLS 1.3, media streams | Adaptive or QNX/Linux QM partition | MACsec/VLAN isolation from safety, PKI, firewall |
| D6 Energy and Charging | CAN FD, 100BASE-T1, ISO 15118 PLC | SOME/IP, ISO 15118 EXI | Classic plus Adaptive supervisory | HVIL, TLS 1.3/V2G certificates, SecOC on HV enable |
| D7 ZCU and HPC networking | 10GBASE-T1, 1000BASE-T1, CAN FD, LIN | SOME/IP + SD, DoIP routing, TSN | Mixed Classic and Adaptive | 802.1AS/Qbv/Qci/CB, MACsec, gateway firewall |
| D8 Safety, Cyber, OTA, Diagnostics | Backbone and all bus routers | DoIP, UDS, UCM, Dem/DCM | Adaptive plus Classic plus HSM | PKI, signed update chain, IDS, EDR, 0x29 |

## 14. Open calibration items

1. TSN gate-control-list schedules, stream priorities, guard bands and FRER path disjointness per vehicle variant *(all illustrative here)*.
2. gPTP grandmaster redundancy, holdover behaviour and sensor hardware timestamp accuracy on the selected PHY/MAC and camera/radar front-ends.
3. Message databases, E2E profile/Data ID assignments, SecOC freshness-bit widths and key-rotation intervals.
4. CAN FD and LIN bus-load measurements under worst-case simultaneous actuator events (e.g. crash plus welcome lighting plus window anti-pinch).
5. SOME/IP-SD TTL/repetition parameters and DDS QoS profiles on the production Adaptive implementation, including measured jitter under congestion.
6. MACsec enablement scope per VLAN and IPsec tunnel termination points, subject to TARA and backend architecture.
7. UDS security levels, diagnostic routing allow-lists, Dem debounce/healing counters and DoIP gateway bandwidth caps.

## 14. Cross-domain interface handoffs and lifecycle use-case matrix

All cycle times, timeouts, utilization targets and debounce values below are *(illustrative)* or *(assumption)* unless attributed to a cited standard in §2, §4 or §8. This section makes the protocol-level handoffs explicit so every domain-to-backbone, power, thermal and lifecycle boundary has an owning mechanism and safe default.

| Handoff class | Source → target | Protocol / service contract | Safe default on loss | Owning lifecycle IDs |
|---|---|---|---|---|
| Signal-to-service translation | `ZCU-*` Classic ECUs ↔ `HPC-*` Adaptive partitions | CP Com/PduR/CanIf/LinIf to ara::com SOME/IP + SOME/IP-SD; SOME/IP-SD TTL 3 s *(assumption)*; E2E appended at conversion | Atomic signal groups preserved; stale service offer rejected, last verified local state held | `ZCU-FL/FR/RL/RR`, `ECU-NW-CGW`, `ECU-NW-BGW` |
| Deterministic safety channel | `SAFETY-ISLAND` ↔ `HPC-ADAS` safety island and D1/D2 edge ECUs | Dedicated CAN FD, E2E Profile 5, SecOC, dual-inverted safety enable; 10 ms TX / 30 ms timeout *(illustrative)* | Reject frame on counter jump or MAC mismatch; torque zero, brake hold or MRM | `ECU-CH-VDC`, `ECU-CH-BBW`, `ECU-PT-VCU`, `ECU-AD-CTRL` |
| Timebase and sensor capture | `ECU-NW-TSYNC` → `HPC-ADAS`, `ZCU-*`, sensor front-ends | gPTP 802.1AS grandmaster with ZCU backup; 2 ms sync interval, holdover 100 ms *(illustrative / assumption)* | Freeze cross-sensor fusion alignment and inhibit L3 on holdover expiry | `ECU-AD-SF`, `ECU-AD-LID`, `ECU-AD-CAM-F`, `ECU-NW-TSYNC` |
| Power-mode and bus scheduling | `ECU-EN-PWR`/`ECU-EN-EFUSE` → `ZCU-*`, `HPC-*` | SOME/IP `VehiclePowerMode` event, CAN FD partial-networking wake, 802.1Qbv gate schedules | QM/SOA traffic shed before critical rail; safety VLAN queue retained | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-NW-SW` |
| Thermal derate and QoS shedding | `ECU-EN-TSUP` → `HPC-CENTRAL`/`HPC-ADAS`/`HPC-COCKPIT` | 802.1Qci policers and 802.1Qbv gates cap bulk OTA/diagnostics; partition CPU/GPU limits | Control and gPTP queues retain bandwidth; ASIL-D island never throttled | `ECU-EN-TSUP`, `ECU-NW-SW`, `HPC-ADAS` |
| OTA and secure update | `ECU-SY-OTA`/`ECU-SY-UCM` → all UDS endpoints | UDS `0x34`–`0x37` TransferData, signed A/B manifest, anti-rollback via HSM, TLS 1.3 download | Rollback to golden slot on CRC/boot failure; activation only in certified safe state | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-PKI` |
| Diagnostics routing | Tester → `ECU-NW-DIAG`/`ECU-SY-DCM` → `ECU-SY-DEM` and ECUs | DoIP ISO 13400 TCP/UDP 13400, RoutingActivationRequest allow-list, UDS `0x22`/`0x19`/`0x14`/`0x2E`/`0x31`, UDSonLIN `0x3C`/`0x3D` | 802.1Qci caps diagnostic bursts; safety streams unaffected; freeze frames in Dem/NVM | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR` |
| Security incident and key lifecycle | `ECU-NW-FW`/`ECU-SY-SEC`/`ECU-SY-HSM` → all buses | MACsec 802.1AE, SecOC freshness/MAC, IPsec/TLS 1.3, IDS alert and HSM key rotation | Drop and count unauthenticated frames (`LINK_DOWN`/`SECURITY_ALERT` → `SAFE_CHANNEL`), quarantine VLAN | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-SOC` |
| Calibration backlog | Domain calibration items → gateway and diagnostic databases | ARXML/DBC/LDF, E2E Data IDs, SecOC freshness widths, TSN gate-control lists signed via `ECU-SY-UCM` | Unsigned or inconsistent database rejected; previous signed schedule retained | D1–D8 §Open calibration items, `ECU-SY-DEM` |

| Lifecycle use case | Protocol sequence | Safe state / verification gate |
|---|---|---|
| Cold start and crank dip | Critical rail boot → CAN FD/LIN partial networking wake → SOME/IP-SD offer/subscribe → gPTP lock → E2E counter resync *(assumption)* | Safety island and critical CAN FD active before SOA; stale offers ignored |
| Low-voltage recovery after jump-start | Re-run PHY link up, secure boot, freshness resync and DoIP routing activation; verify Dem reset events | No actuator command accepted until E2E/SecOC freshness and timebase valid |
| Fail-silent and limp-home | E2E timeout or `SECURITY_ALERT` drives `SAFE_CHANNEL`; gateway isolates faulty ECU | Independent brake/steer/torque fallback; fail-silent transmitter |
| Zone and backbone failover | 802.1CB FRER alternate path or adjacent ZCU heartbeat; SOME/IP-SD rebinds service endpoints *(illustrative)* | Single path loss → `DEGRADED`; dual path loss or grandmaster holdover expiry → `SAFE_CHANNEL` |
| OTA rollback | HSM verifies A/B manifest and anti-rollback counter; atomic activation; boot failure reverts slot | Golden image retained; update blocked under active safety or thermal/power limits |
| Cyber incident | MACsec/SecOC failure counted by PSFP and IDS; key rotation, VLAN quarantine, secure-debug lockout | Persistent spoofing on safety stream → `SAFE_CHANNEL`; security event logged to `ECU-SY-DEM` |
| Diagnostics routing | DoIP RoutingActivationRequest allow-list → `ECU-SY-DCM` gateway → UDS `0x29` gate before `0x2E`/`0x31` writes | 802.1Qci bandwidth cap; pyro/HV routines require workshop interlocks |
| Thermal derate and energy arbitration | `ECU-EN-PWR` `shed_level` + 802.1Qbv gates deprioritise bulk traffic and QM guests | Control, time sync and ASIL-D queues retain reserved bandwidth |
| Sensor and actuator faults | Link CRC, E2E counter, LIN checksum and device diagnostics raise Dem events | Source quarantined; degraded mode or MRM per domain safe state |

## Reality Cross-Check

- Normative values stated above are attributed to ISO, IEEE, AUTOSAR, OMG, IETF or public interface specifications; all other rates, timings, utilization targets, ASIL assignments, E2E profile selections and byte layouts are *(illustrative)* or *(assumption)*.
- CAN XL, 10GBASE-T1 and TSN full deployment are architecture-forward choices; production adoption varies by programme and supplier ecosystem. FlexRay is carried only for legacy platform reuse.
- Middleware determinism is a known integration risk: SOME/IP-SD discovery latency, DDS thread scheduling and Classic-to-Adaptive gateway translation require platform-specific measurement and are not solved by specification alone.
- The `cockpit` substring refers only to the neutral cockpit/HMI domain; no proprietary organisation token appears in this page.

## References

- ISO 11898-1/-2 (CAN FD and CAN XL), ISO 17987 and LIN 2.2A Specification Package, ISO 10681 (FlexRay), ISO 14229-1/-2/-3/-7 (UDS and UDSonLIN), ISO 13400 (DoIP), ISO 15118-2/-20 (V2G), ISO 26262:2018, ISO/SAE 21434:2021, ISO 21448:2022 — accessed 2026-12-26.
- IEEE 802.3bw (100BASE-T1), IEEE 802.3bp (1000BASE-T1), IEEE 802.3cy (10GBASE-T1), IEEE 802.3bu (PoDL), IEEE 802.1AS-2020 (gPTP), IEEE 802.1Qbv, 802.1Qci, 802.1CB, 802.1Qbu, 802.1Qcc, IEEE 802.1AE (MACsec) — accessed 2026-12-26.
- AUTOSAR Classic Platform, Adaptive Platform R24-11/R25-11/R26-11, SOME/IP Protocol and Service Discovery, E2E Protocol, SecOC, DCM, Dem, UCM specifications — accessed 2026-12-26.
- OMG DDS 1.4 and RTPS 2.3; IETF RFC 4301 (IPsec), RFC 7296 (IKEv2), RFC 8446 (TLS 1.3); PSI5 specification; public GMSL2, FPD-Link III and A2B interface datasheets — accessed 2026-12-26.
- Repository baseline: [book/01c-sdv-zonal-architecture/README.md](./README.md), [sdv-architecture-overview.md](./sdv-architecture-overview.md), [ecu-master-catalogue.md](./ecu-master-catalogue.md), [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md), [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — accessed 2026-12-26.
