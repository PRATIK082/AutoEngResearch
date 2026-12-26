# Network Timing and Load Budget

**Layer:** `book/03b-networks/`  
**Status:** Draft baseline, 2026-12-26  
**Scope:** Per-variant bus-load budgets, worst-case latency decomposition, gPTP synchronization, priority and TSN shaping, and traceability to `REQ-BODY-*` timing requirements.

This page converts the topology and routing decisions in [topology-catalogue.md](topology-catalogue.md), [variant-topologies/README.md](variant-topologies/README.md), [gateway-routing-and-s2s.md](gateway-routing-and-s2s.md), and [signal-and-service-catalogue.md](signal-and-service-catalogue.md) into quantitative engineering budgets. All budgets are **design targets, not measurements of a production vehicle**; every non-standard number is marked *(illustrative)* or *(assumption)*. CAN FD payload up to 64 bytes and higher data-phase bit rate follow [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26; LIN bit rate up to 20 kbit/s and one commander with up to 16 responders follow [ISO 17987-1:2025](https://www.iso.org/standard/85125.html) and [ISO 17987-4:2025](https://www.iso.org/standard/85128.html), accessed 2026-12-26; 100BASE-T1 and 1000BASE-T1 physical rates follow [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5969) and [IEEE 802.3bp-2016](https://standards.ieee.org/ieee/802.3bp/5925), accessed 2026-12-26.

## 1. Budget Methodology

| Metric | Definition | Target and classification |
|---|---|---|
| CAN FD steady-state bus load `U` | `U = sum(C_i / T_i)` over all cyclic and event frames on the segment, where `C_i` is worst-case arbitration plus data-phase transmission time and `T_i` is the minimum period *(illustrative formula)* | <= 40 percent (`VAR-CEV-001`), <= 45 percent (`VAR-PSUV-001`), <= 50 percent (`VAR-CVAN-001`) *(illustrative)* |
| LIN schedule utilization | Sum of frame slot times divided by the schedule-table cycle, including spare slots for event frames and sleep/wake frames | <= 60 percent (`VAR-CEV-001`, `VAR-PSUV-001`), <= 65 percent (`VAR-CVAN-001`) *(illustrative)* |
| Ethernet average utilization | SOME/IP events, SD, gPTP, DoIP, OTA staging, and TSN idle guard bands divided by line rate | <= 35 percent on `ETH-ZONE-*`, <= 40 percent on `ZONE-*`, <= 45 percent on `BACKBONE-*`, <= 20 percent on `ETH-GW-TCU` *(illustrative / assumption)* |
| CAN FD worst-case response time `WCRT_i` | `C_i` plus blocking by one lower-priority frame plus interference from all higher-priority frames `ceil((WCRT_i + J_k) / T_k) * C_k` plus gateway queueing *(illustrative scheduling model based on fixed-priority arbitration)* | Must fit inside the consumer timeout for every `IF-NET-NNN` signal; verify by HIL trace |
| End-to-end latency | Sum of sender processing, bus WCRT, gateway translation and E2E check, TSN queue wait, and receiver processing | <= 25 ms (`VAR-PSUV-001`, `VAR-CVAN-001`), <= 35 ms (`VAR-CEV-001`) from compute or BCM to rim actuator *(illustrative)* |
| Headroom | `100 percent - U` reserved for diagnostic bursts, OTA, bus-off recovery, and transient peak traffic | >= 50 percent on CAN FD, >= 35 percent on LIN, >= 55 percent on 100BASE-T1 *(illustrative)* |

**Scheduling assumptions** *(assumption)*: lower CAN identifiers carry higher arbitration priority, safety-relevant cyclic frames are short (8 to 32 bytes), diagnostic ISO-TP multi-frame transfers are non-preemptive on CAN FD and therefore budgeted inside headroom, and gateway translation adds a bounded main-function cycle ([SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), 5 ms main function *(illustrative)*). SOME/IP-SD multicast and DoIP bulk traffic are policed at the gateway so they cannot starve control traffic ([ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items), accessed 2026-12-26).

## 2. Bus-Load Budget per Variant

Segment names are taken verbatim from the per-variant topology pages so the budgets map directly to physical links.

### 2.1 `VAR-CEV-001` - Compact EV

| Segment | Technology and rate | Frame / stream basis *(illustrative)* | Load ceiling *(illustrative)* | Headroom *(illustrative)* | Worst-case hop latency *(illustrative)* | Source |
|---|---|---|---|---|---|---|
| `F-CAN-FD`, `R-CAN-FD` | CAN FD, 500 kbit/s arbitration, 2 Mbit/s data phase | About 30 cyclic frames per segment, 8 to 32 bytes, 10 to 100 ms periods | <= 40 percent | >= 60 percent | <= 6 ms WCRT per frame | [compact-ev.md](variant-topologies/compact-ev.md) |
| `F-LIN`, `R-LIN` | LIN, 20 kbit/s, <= 8 of 16 responders | 8-byte frames, 20 to 100 ms schedule slots | <= 60 percent | >= 40 percent | <= 15 ms schedule wait plus frame | [compact-ev.md](variant-topologies/compact-ev.md) |
| `ETH-ZONE-F`, `ETH-ZONE-R` | 100BASE-T1, 100 Mbit/s | SOME/IP body events, SD, UDS forwarding, TC10 wake | <= 35 percent | >= 65 percent | <= 2 ms switch and queue wait | [compact-ev.md](variant-topologies/compact-ev.md) |
| `ETH-CORE` | 1000BASE-T1, 1 Gbit/s, no TSN scheduling *(assumption)* | SOME/IP vehicle state, OTA staging, diagnostics | <= 45 percent *(assumption)* | >= 55 percent | <= 2 ms best-effort queuing | [compact-ev.md](variant-topologies/compact-ev.md) |

### 2.2 `VAR-PSUV-001` - Premium SUV

| Segment | Technology and rate | Frame / stream basis *(illustrative)* | Load ceiling *(illustrative)* | Headroom *(illustrative)* | Worst-case hop latency *(illustrative)* | Source |
|---|---|---|---|---|---|---|
| `BACKBONE-A`, `BACKBONE-B` | 1000BASE-T1 or multi-gigabit, TSN with Qbv and redundancy | ADAS sensor streams, SOME/IP services, gPTP, OTA | <= 45 percent of 1 Gbit/s | >= 55 percent | <= 1 ms scheduled hop | [premium-suv.md](variant-topologies/premium-suv.md) |
| `ZONE-FL`, `ZONE-FR`, `ZONE-RL`, `ZONE-RR` | 100BASE-T1, 100 Mbit/s | Zone service translation, NM coordination, DoIP | <= 40 percent | >= 60 percent | <= 2 ms scheduled hop | [premium-suv.md](variant-topologies/premium-suv.md) |
| `ZCAN-*` | CAN FD, 500 kbit/s arbitration, 5 Mbit/s data phase | Body, door, seat, lighting, local chassis frames | <= 45 percent | >= 55 percent | <= 4 ms WCRT per frame | [premium-suv.md](variant-topologies/premium-suv.md) |
| `ZLIN-*` | LIN, up to 20 kbit/s | Rim lamp and switch responders | <= 60 percent *(assumption)* | >= 40 percent | <= 12 ms schedule wait plus frame | [premium-suv.md](variant-topologies/premium-suv.md) |
| `SENSOR-ETH` | 100BASE-T1 or 1000BASE-T1 with gPTP timestamps | Camera, radar, LiDAR front ends | <= 50 percent *(assumption)* | >= 50 percent | <= 2 ms | [premium-suv.md](variant-topologies/premium-suv.md) |

### 2.3 `VAR-CVAN-001` - Commercial Van

| Segment | Technology and rate | Frame / stream basis *(illustrative)* | Load ceiling *(illustrative)* | Headroom *(illustrative)* | Worst-case hop latency *(illustrative)* | Source |
|---|---|---|---|---|---|---|
| `B-CAN-FD`, `P-CAN-FD`, `C-CAN-FD`, `F-CAN-FD` | CAN FD, 500 kbit/s arbitration, 2 Mbit/s data phase | Body, powertrain, chassis, fleet telemetry frames | <= 50 percent | >= 50 percent | <= 5 ms WCRT per frame | [commercial-van.md](variant-topologies/commercial-van.md) |
| `L-LIN`, `W-LIN` | LIN, up to 20 kbit/s | Lighting, HVAC panel, wiper, rain/light responders | <= 65 percent | >= 35 percent | <= 14 ms schedule wait plus frame | [commercial-van.md](variant-topologies/commercial-van.md) |
| `ETH-GW-TCU`, `ETH-GW-IVI` | 100BASE-T1, 100 Mbit/s | Fleet diagnostics proxy, OTA ingress, SOME/IP vehicle state | <= 20 percent (`ETH-GW-TCU`); <= 35 percent (`ETH-GW-IVI`) *(assumption)* | >= 65 percent / >= 65 percent | <= 3 ms | [commercial-van.md](variant-topologies/commercial-van.md) |

## 3. Worst-Case End-to-End Latency Decomposition

Command path from a compute or feature owner to a rim actuator, including gateway translation and E2E verification. All hop values are *(illustrative)* and align with the per-variant ceilings above.

| Hop | `VAR-CEV-001` *(illustrative)* | `VAR-PSUV-001` *(illustrative)* | `VAR-CVAN-001` *(illustrative)* |
|---|---|---|---|
| Sender application and SOME/IP or CAN FD serialize | 3 ms | 2 ms | 3 ms (BCM processing) |
| Ethernet switch and TSN queue wait | 2 ms | 1 ms | Not applicable (BCM local bus path) |
| Gateway E2E check, policy verdict, signal-to-service or reverse translation | 5 ms | 3 ms | Not applicable (BCM is CAN FD commander) |
| CAN FD WCRT (arbitration + data phase) | 6 ms | 4 ms | 5 ms |
| LIN schedule wait and frame transmission | 15 ms | 12 ms | 14 ms |
| Actuator driver validate, debounce, and output stage | 4 ms | 3 ms | 3 ms |
| **Worst-case total** | **35 ms** | **25 ms** | **25 ms** |

```mermaid
flowchart LR
    subgraph SRC["Command origin"]
        APP["Feature owner or HPC"]
        SER["Serialize and E2E generate"]
    end
    subgraph BUS1["Ethernet segment"]
        TSN["VLAN PCP and TSN queue"]
        SW["Switch hop"]
    end
    subgraph GW["Zone gateway"]
        VER["E2E verify and deadline check"]
        TRANS["Signal to frame translation"]
        POL["Firewall verdict"]
    end
    subgraph BUS2["Legacy rim segment"]
        CAN["CAN FD WCRT"]
        LIN["LIN schedule slot"]
    end
    subgraph ACT["Actuator"]
        DRV["Driver debounce and output"]
        FB["Feedback signal with E2E"]
    end
    APP --> SER
    SER --> TSN
    TSN --> SW
    SW --> VER
    VER -->|Pass| POL
    VER -->|Fail| SAFE["Safe default and Dem event"]
    POL -->|Allow| TRANS
    POL -->|Deny| SAFE
    TRANS --> CAN
    CAN --> LIN
    LIN --> DRV
    DRV --> FB
    FB --> GW
```

**Feedback and closed-loop deadline** *(illustrative)*: actuator status returns on the same or a dedicated status PDU within one to two periodic cycles (20 to 100 ms). The command origin supervises feedback with a 200 ms default timeout (`REQ-BODY-SYS-020`); if feedback is missing or E2E-invalid, the origin inhibits further motion and the actuator output reaches its safe state within 100 ms (`REQ-BODY-SYS-027`).

## 4. gPTP Synchronization Budget

Automotive Ethernet time synchronization builds on IEEE 1588 and its automotive profile IEEE 802.1AS gPTP ([IEEE 1588-2019](https://standards.ieee.org/ieee/1588/6825/), accessed 2026-12-26; [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968), accessed 2026-12-26), with the automotive TSN profile defined in [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), accessed 2026-12-26. AUTOSAR adapts gPTP for static automotive topologies: no Best Master Clock Algorithm, no Announce or Signaling messages, and optional omission of cyclic link-delay measurement on static links; on Classic AUTOSAR, `EthTSyn` implements the protocol and feeds the Synchronized Time-Base Manager (`StbM`) ([AUTOSAR FO PRS Time Synchronization over Ethernet Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), accessed 2026-12-26; [AUTOSAR CP SWS TimeSyncOverEthernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf), accessed 2026-12-26).

| Parameter | Value and classification | Notes |
|---|---|---|
| Sync interval | 125 ms on body and diagnostics domain; 1 ms on ADAS sensor domain *(illustrative)* | Shorter intervals reduce holdover error at higher multicast load |
| Sync accuracy within one TSN switch hop | <= 1 us *(illustrative)* | Depends on oscillator, PHY asymmetry, hop count, and bridge configuration |
| Grandmaster placement | Central gateway A on `VAR-PSUV-001`, with constrained failover to gateway B *(assumption)* | Static role per AUTOSAR automotive profile; no dynamic BMCA |
| StbM holdover threshold | 2 sync intervals without update *(illustrative)* | Status transitions from synchronized to holdover to free-running |
| Reaction to unsynchronized time | Time-dependent fusion gating disabled; timestamps flagged not synchronized | `GW-010` and `REQ-BODY-SYS-020`; consumers must not assume freshness from time alone |
| Variant deployment | `VAR-PSUV-001`: gPTP deployed; `VAR-CEV-001`: no gPTP, application-level counters only; `VAR-CVAN-001`: no TSN *(assumption)* | Aligned with [compact-ev.md](variant-topologies/compact-ev.md), [premium-suv.md](variant-topologies/premium-suv.md), [commercial-van.md](variant-topologies/commercial-van.md) |

gPTP accuracy is configuration-dependent and is not a safety mechanism by itself; sensor fusion and safety functions using timestamps require independent plausibility and freshness checks.

## 5. Priority and TSN Shaping

AUTOSAR documents TSN features including time synchronization, scheduled traffic, frame preemption, and redundancy ([AUTOSAR FO EXP Time Sensitive Network Features R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf), accessed 2026-12-26); the bridging mechanisms are specified in [IEEE 802.1Q-2022](https://standards.ieee.org/ieee/802.1Q/10323/), accessed 2026-12-26, and profiled for automotive Ethernet in [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), accessed 2026-12-26. VLAN priority code point (PCP) assignment below is *(illustrative)*; production assignment must follow the OEM VLAN and TSN configuration plan.

| Traffic class *(illustrative)* | VLAN PCP *(illustrative)* | Shaping / protection mechanism | Typical streams | Target hop latency *(illustrative)* | Canonical trace |
|---|---|---|---|---|---|
| Time synchronization | 7 | IEEE 802.1AS gPTP; Qbv fixed guarded window | gPTP Sync and Follow-Up (`GW-010`) | <= 0.5 ms | `IF-NET-026` |
| Safety-critical control | 6 | IEEE 802.1Qbv scheduled window plus IEEE 802.1Qbu / 802.3br frame preemption express queue | `ADASMotionService`, `IF-NET-012`, `GW-006` | <= 1 ms | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` |
| ADAS perception | 5 | Qbv scheduled window; per-stream filtering and policing (802.1Qci) | `IF-NET-014` LiDAR, `IF-NET-013` radar, `GW-007` | <= 2 ms | `IF-ADAS-PERCEPT-003` |
| Body command and status | 4 | Credit-based shaper or strict priority with bounded queue | `IF-NET-023`, `IF-NET-024`, `GW-001` to `GW-004` | <= 3 ms | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| Diagnostics and NM | 3 | Strict priority with rate limit | `IF-NET-027`, `IF-NET-028`, `GW-008`, `GW-009` | <= 5 ms (P2Server 50 ms at application layer) | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-023` |
| OTA and bulk logging | 2 | Best effort in unguarded window; gateway rate cap | OTA staging, log upload | >= 10 ms tolerated | `REQ-BODY-SYS-030` |

```mermaid
flowchart TD
    IN["Ingress frame - VLAN tag and PCP"]
    CLF["TSN classifier and 802.1Qci police"]
    IN --> CLF
    CLF -->|PCP 7| Q7["Queue 7 - gPTP guarded window"]
    CLF -->|PCP 6| Q6["Queue 6 - safety express preemptible"]
    CLF -->|PCP 5| Q5["Queue 5 - ADAS scheduled"]
    CLF -->|PCP 4 to 2| QB["Queues 4 to 2 - body diag bulk"]
    Q7 --> GATE["802.1Qbv gate control list"]
    Q6 --> GATE
    Q5 --> GATE
    QB --> GATE
    GATE --> PRE["802.3br express preemption mux"]
    PRE --> OUT["100BASE-T1 or 1000BASE-T1 egress"]
```

**Priority inversion guard** *(assumption)*: bulk OTA and diagnostic frames are capped at the gateway ingress so that a burst cannot occupy the unguarded Qbv window continuously; CAN FD diagnostic ISO-TP blocks are scheduled outside the highest-priority cyclic window where bus-load headroom permits. `VAR-CEV-001` and `VAR-CVAN-001` do not deploy Qbv shaping, so their priority control rests on CAN identifier ordering, LIN schedule tables, and gateway queue limits *(assumption)*.

## 6. Traceability to Body Timing Requirements

| Canonical requirement | Timing statement in canonical source | Network budget that satisfies it | Verification |
|---|---|---|---|
| `REQ-BODY-SYS-001` | Body mode transition applied to all body ECUs within 200 ms *(illustrative)* | `GW-009` NM propagation plus `IF-NET-009` / `IF-NET-020` 100 ms cyclic power status; worst-case path <= 35 ms | HIL power-mode transition trace; `SCN-BODY-SYS-001` |
| `REQ-BODY-SYS-003` | Ready to accept network commands within 100 ms after valid wake *(illustrative)* | `GW-009` wake propagation <= 250 ms *(illustrative)* for PN-to-gateway; local ECU boot and NM readiness budgeted separately | HIL wake test; `SCN-BODY-SYS-003` |
| `REQ-BODY-SYS-002`, `REQ-BODY-SYS-023` | Sleep entry and release of network request within 500 ms after last local request *(illustrative)* | CAN NM / Ethernet NM timers, `IF-NET-027` 500 ms cyclic PNC vector | HIL NM state trace; `SCN-BODY-SYS-002`, `SCN-BODY-SYS-023` |
| `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015` | UDS P2Server 50 ms, P2*Server 5000 ms, S3Server session keep-alive | `GW-008` DoIP routing activation <= 2 s *(assumption)*, diagnostic PCP 3 queue <= 5 ms hop | UDS timing conformance test; `SCN-BODY-SYS-015` |
| `REQ-BODY-SYS-020` | Safe default after missing/invalid signal for longer than configured timeout, default 200 ms *(illustrative)* | Per-signal timeout monitors on `IF-NET-001` to `IF-NET-028`; WCRT plus gateway latency fits well within 200 ms | HIL signal-loss injection; `SCN-BODY-SYS-020` |
| `REQ-BODY-SYS-021` | E2E CRC, counter, and Data ID on every reception for ASIL A to D signals | Profile selection in [signal-and-service-catalogue.md](signal-and-service-catalogue.md) and [gateway-routing-and-s2s.md](gateway-routing-and-s2s.md) | HIL E2E fault injection; `SCN-BODY-SYS-021` |
| `REQ-BODY-SYS-022` | CAN bus-off detection, safe output, fast then slow recovery, DTC after retries | Headroom >= 50 percent on CAN FD; recovery bursts isolated by gateway and driver safe state | HIL bus-off injection; `SCN-BODY-SYS-022` |
| `REQ-BODY-SYS-027` | Safe actuator output state within 100 ms after detected fault *(illustrative)* | Feedback deadline and timeout monitor in section 3; `E2E` fail branch drives safe default | HIL actuator-fault injection; `SCN-BODY-SYS-027` |
| `REQ-BODY-EXT-011` | Low beam on within 300 ms in AUTO mode *(illustrative)* | `RLS_AmbientLightLevel` 100 ms period plus `IF-NET-001` / `IF-NET-002` path <= 35 ms, leaving ample driver margin | HIL light-activation timing; `SCN-BODY-EXT-012` |

**Consistency note:** `REQ-BODY-SYS-003` (100 ms ECU readiness after wake) and the PN-to-central-gateway wake propagation target (<= 250 ms *(illustrative)*, aligned with the OPEN Alliance TC10 global wake-up objective in [gateways-and-networks.md](../01-vehicle-ee-architecture/gateways-and-networks.md)) describe different boundaries: the 250 ms figure covers network-wide wake propagation including PHY and transceiver start-up, while the 100 ms figure applies once a local ECU has received a valid wake event. Both must be verified on the selected hardware.

## 7. Verification Method and Open Items

1. **Analytical pass:** compute `U` and `WCRT_i` for every segment using the final signal catalogue periods and measured frame lengths; compare against the ceilings in section 2.
2. **HIL trace pass:** inject maximum cyclic load plus diagnostic and OTA bursts; measure latency percentiles and E2E/timeout reactions against section 3 and section 6.
3. **Time-sync pass:** measure gPTP offset across one and two bridge hops, then remove Sync frames and verify StbM holdover and invalid-time propagation.
4. **Shaping pass:** verify Qbv gate control list and frame preemption behaviour with mixed critical traffic; confirm no starvation of PCP 3 and PCP 2 classes.

**Open items:** production frame databases, measured PHY and switch residence times, oscillator tolerances, and variant-specific HARA/FTTI values are not yet available; until then all numbers in this page remain *(illustrative)* design budgets.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| CAN FD supports up to 64-byte payloads and a higher data-phase bit rate than the arbitration phase | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) | accessed 2026-12-26; normative ISO standard |
| LIN supports up to 20 kbit/s with one commander and up to 16 responders | [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [ISO 17987-4:2025](https://www.iso.org/standard/85128.html) | accessed 2026-12-26; normative ISO standards |
| 100BASE-T1 and 1000BASE-T1 provide 100 Mbit/s and 1 Gbit/s over a single balanced twisted pair | [IEEE 802.3bw-2015](https://standards.ieee.org/ieee/802.3bw/5969), [IEEE 802.3bp-2016](https://standards.ieee.org/ieee/802.3bp/5925) | accessed 2026-12-26; IEEE standards |
| gPTP is based on IEEE 1588 and IEEE 802.1AS; AUTOSAR restricts it to static topologies with no BMCA, no Announce/Signaling, and uses EthTSyn with StbM | [IEEE 1588-2019](https://standards.ieee.org/ieee/1588/6825/), [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968), [AUTOSAR FO PRS Time Synchronization over Ethernet Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), [AUTOSAR CP SWS TimeSyncOverEthernet R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf) | accessed 2026-12-26; normative standards and AUTOSAR specifications |
| TSN provides scheduled traffic, frame preemption, per-stream filtering and policing, and a profile for automotive in-vehicle Ethernet; AUTOSAR explains these features for in-vehicle use | [IEEE 802.1Q-2022](https://standards.ieee.org/ieee/802.1Q/10323/), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480), [AUTOSAR FO EXP Time Sensitive Network Features R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf) | accessed 2026-12-26; normative IEEE standards and AUTOSAR explanation |
| VLANs provide in-vehicle traffic separation and prioritization, and gateway policy limits fault and attack propagation | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; normative ITU-T Recommendation |
| UDS session timing P2Server = 50 ms and P2*Server = 5000 ms are specified in ISO 14229-2 | [ISO 14229-2:2021](https://www.iso.org/standard/77322.html) | accessed 2026-12-26; normative ISO standard |
| OPEN Alliance TC10 specifies a global wake-up objective within 250 ms including link start-up | [OPEN Alliance TC10 Sleep/Wake-up Specification](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) | accessed 2026-12-26; industry specification; objective, not guaranteed on all hardware |

## References

1. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
2. [ISO 17987-1:2025 - LIN general information and use case definition](https://www.iso.org/standard/85125.html) - accessed 2026-12-26.
3. [ISO 17987-4:2025 - LIN electrical physical layer specification](https://www.iso.org/standard/85128.html) - accessed 2026-12-26.
4. [IEEE 802.3bw-2015 - 100BASE-T1](https://standards.ieee.org/ieee/802.3bw/5969) - accessed 2026-12-26.
5. [IEEE 802.3bp-2016 - 1000BASE-T1](https://standards.ieee.org/ieee/802.3bp/5925) - accessed 2026-12-26.
6. [IEEE 1588-2019 - Precision Clock Synchronization Protocol for Networked Measurement and Control Systems](https://standards.ieee.org/ieee/1588/6825/) - accessed 2026-12-26.
7. [IEEE 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications (gPTP)](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
8. [IEEE 802.1DG-2025 - TSN Profile for Automotive In-Vehicle Ethernet Communications](https://standards.ieee.org/ieee/802.1DG/7480) - accessed 2026-12-26.
9. [IEEE 802.1Q-2022 - Bridges and Bridged Networks](https://standards.ieee.org/ieee/802.1Q/10323/) - accessed 2026-12-26.
10. [AUTOSAR FO PRS Time Synchronization over Ethernet Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) - accessed 2026-12-26.
11. [AUTOSAR CP SWS TimeSyncOverEthernet R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_TimeSyncOverEthernet.pdf) - accessed 2026-12-26.
12. [AUTOSAR FO EXP Time Sensitive Network Features R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf) - accessed 2026-12-26.
13. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks (PDF)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
14. [ISO 14229-2:2021 - UDS session layer services](https://www.iso.org/standard/77322.html) - accessed 2026-12-26.
15. [OPEN Alliance TC10 Sleep/Wake-up Specification (PDF)](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-26.
16. [Gateways and Networks - book/01-vehicle-ee-architecture](../01-vehicle-ee-architecture/gateways-and-networks.md) - repository document, accessed 2026-12-26.
