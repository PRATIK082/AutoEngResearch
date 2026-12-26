# Gateway Routing and Signal-to-Service Translation

**Layer:** `book/03b-networks/`  
**Status:** Draft baseline, 2026-12-26  
**Scope:** Gateway roles, CAN FD <-> Ethernet signal-to-service translation, SOME/IP-SD, routing table `GW-NNN`, E2E protection, and timeout and deadline handling.

This page is the detailed companion to [topology-catalogue.md](topology-catalogue.md) and [gateways-and-networks.md](../01-vehicle-ee-architecture/gateways-and-networks.md). It refines the gateway and translation rules implemented by `SWC-ZC-GATEWAY` in [ECU-ZONE-ZCU](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md) and connects them to the canonical body requirements in [requirements-catalogue.md](../02-domains/body/04-requirements/requirements-catalogue.md). Signal and service identifiers used here are defined in [signal-and-service-catalogue.md](signal-and-service-catalogue.md); timing and bus-load ceilings are detailed in [network-timing-and-load-budget.md](network-timing-and-load-budget.md).

> **Illustrative disclaimer:** all routing table IDs (`GW-NNN`), CAN identifiers, SOME/IP service IDs, instance IDs, eventgroup IDs, timer values, deadlines, and E2E profile assignments on this page are **illustrative** AutoEngResearch conventions, not an OEM database or supplier interface specification. Protocol facts carry inline citations with access dates. `GW-NNN` IDs are defined only on this page; they are distinct from the `HIL-ZC-GW-NNN` test-case IDs in `ecus/zone-controller/`.

## 1. Gateway Roles and Placement

Public gateway classifications distinguish central gateways, local gateways, domain gateways, and gateways with an integrated Ethernet switch; typical capabilities are protocol translation, data routing, diagnostic routing, firewalling, and message mirroring ([NXP Automotive Gateway white paper](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf), accessed 2026-12-26; [AVnu Alliance Automotive Gateways presentation](https://avnu.org/wp-content/uploads/2014/05/AVnu-AAA2C_Automotive-Gateways_Bridge-Gateway-from-FlexRayCANLIN-to-AVB-Networks_Razvan-Mihalache.pdf), accessed 2026-12-26). ITU-T X.1381 recommends that communication between network domains pass through a central gateway that enforces policy rules, and notes that VLANs provide logical separation and prioritization while DoIP has no built-in authentication or encryption ([ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items), accessed 2026-12-26).

In the reference variants (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`, see [variant-topologies/README.md](variant-topologies/README.md)), these roles are distributed as follows *(illustrative allocation)*:

| Role | Representative node | Ingress / egress interfaces | Primary responsibilities | Canonical references |
|---|---|---|---|---|
| Central gateway and vehicle border | `ECU-ZONE-ZCU` host or central gateway compute | 1000BASE-T1 / multi-gigabit backbone, OBD/DoIP port, telematics | Default-deny inter-zone firewall, SOME/IP service routing, DoIP routing activation, OTA staging, time master | [topology-catalogue.md](topology-catalogue.md) `NET-TOPO-010`, `NET-TOPO-014`; `REQ-BODY-SYS-016`, `REQ-BODY-SYS-030` |
| Zonal gateway | Front and rear `ECU-ZONE-ZCU` instances | 100BASE-T1 or 1000BASE-T1 uplink; local CAN FD and LIN sub-buses | Signal-to-service translation, PDU routing, local E2E termination and re-protection, wake aggregation | [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md); `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021` |
| Legacy bus commander / LIN master | `ECU-BODY-BCM` or zone I/O (`SWC-ZC-IO`) | Body CAN FD, LIN masters, hardwired I/O | Schedule-table arbitration, LIN checksum and response-error supervision, sleep command | `REQ-BODY-SYS-023`; [signal-catalogue.md](../02-domains/body/06-interfaces/signal-catalogue.md) |
| Diagnostic gateway | Central gateway plus zone gateways | DoIP on port 13400, UDSonCAN, UDSonLIN | Address mapping, session and SecurityAccess policy, response timing supervision | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` |
| Time synchronization master | Central gateway or designated grandmaster | gPTP over TSN bridges, StbM time service | Grandmaster clock, sync distribution, holdover and invalid-time notification | [network-timing-and-load-budget.md](network-timing-and-load-budget.md) |

Safety-relevant routing must preserve freedom from interference between ASIL and QM traffic sharing a gateway ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-26; `REQ-BODY-SYS-026`). On Classic AUTOSAR, the PDU Router (`PduR`) decouples bus-specific interface modules and hosts cross-bus gateway mappings; on Adaptive AUTOSAR, `ara::com` network bindings handle SOME/IP service communication ([gateways-and-networks.md](../01-vehicle-ee-architecture/gateways-and-networks.md), accessed 2026-12-26).

## 2. CAN FD <-> Ethernet Signal-to-Service Translation

A translation crosses two different protection and timing domains: a broadcast frame bus (CAN FD, ISO 11898-1:2024, [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26) and a switched, service-oriented Ethernet network carrying SOME/IP ([AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-26). Translation is therefore a supervised pipeline, never a raw byte copy.

**CAN FD to Ethernet (signal to event):**

1. **Ingress filter and E2E check.** Verify CAN identifier allowlist, DLC, freshness counter, CRC, and Data ID using the configured AUTOSAR E2E profile before the signal is promoted to the RTE ([AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). Invalid or timed-out signals are flagged invalid; stale payloads are never published as fresh events (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`).
2. **Signal extraction and normalization.** `CanIf` / `Com` / `PduR` extract the signal, apply physical scaling, attach a gateway receive timestamp from the synchronized time base, and map it to the `IF-NET-NNN` interface.
3. **Policy and authorization.** The gateway checks source zone, destination service instance, and subscriber authorization before forwarding. Default is deny for unlisted mappings.
4. **SOME/IP serialization and E2E wrapper.** Pack the signal into the service event or field notifier payload (16-byte SOME/IP header plus serialized payload per R25-11), apply an E2E profile appropriate to the payload and ASIL, and stamp a freshness counter at the translation boundary.
5. **TSN queue selection and transmit.** Assign VLAN priority and TSN traffic class, then transmit over the configured 100BASE-T1 or 1000BASE-T1 uplink.

**Ethernet to CAN FD (service request/method to signal):**

1. **SD and subscription check.** Accept only offered and subscribed service instances with valid TTL.
2. **Authentication and firewall verdict.** Reject unauthorized clients; security-relevant commands additionally require authenticated origin (`REQ-BODY-SYS-017`).
3. **E2E and deadline check.** Verify SOME/IP E2E and the service-level freshness/deadline before translation.
4. **Signal packing and CAN FD E2E generation.** Pack into the target PDU, compute fresh CAN FD E2E CRC/counter/Data ID, and transmit on the destination bus through `PduR` / `CanIf`.
5. **Closed-loop supervision.** Wait for the actuator feedback signal on the same or a return path; if the deadline expires, apply the safe default and raise a diagnostic event (`REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`).

```mermaid
flowchart LR
    subgraph LEGACY["Legacy bus ingress"]
        CAN["CAN FD frame - allowlisted ID"]
        LIN["LIN sub-bus frame - commander"]
    end
    subgraph GW["Zone gateway - SWC-ZC-GATEWAY"]
        FILT["Filter and E2E receive check"]
        MAP["Signal extraction and normalization"]
        POL["Zone firewall and authorization"]
        SER["SOME/IP serialization and E2E wrapper"]
        TSN["VLAN PCP and TSN queue"]
        SAFE["Invalid flag safe default and Dem event"]
    end
    subgraph ETH["Ethernet backbone"]
        SD["SOME/IP-SD offer and subscribe"]
        EVT["SOME/IP event notification"]
    end
    subgraph APP["Consumers"]
        HPC["ADAS or cockpit domain controller"]
        BCM["Body feature owner - ECU-BODY-BCM"]
    end
    CAN --> FILT
    LIN --> FILT
    FILT -->|Pass| MAP
    FILT -->|Fail or timeout| SAFE
    MAP --> POL
    POL -->|Allowed| SER
    POL -->|Denied| SAFE
    SER --> TSN
    SD --> HPC
    TSN --> EVT
    EVT --> HPC
    HPC -->|Method or setter| POL
    POL -->|Allowed command| BCM
    SAFE --> EVT
```

## 3. Routing Tables (`GW-NNN`)

Every row is an **illustrative** default-deny routing entry. `E2E in` and `E2E out` describe protection on ingress and after translation; a change of profile requires explicit recalculation of CRC, counter, and Data ID rather than byte forwarding. Deadlines are end-to-end supervision limits at the receiving consumer *(illustrative)*.

| ID | Source segment | Destination segment | Payload / service *(illustrative)* | Translation function | E2E in / out *(illustrative)* | Consumer deadline *(illustrative)* | Security policy | Canonical IDs |
|---|---|---|---|---|---|---|---|---|
| `GW-001` | Body CAN FD `FR_DOOR_STATUS` 0x221 | 1000BASE-T1 backbone | `BodyStateService.DoorLatchStatus` event | CAN FD signal to SOME/IP event; gateway timestamp | `E2E P11` / `E2E P5` | 200 ms | Body zone to compute zone allowlist | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `IF-NET-006` |
| `GW-002` | SOME/IP `BodyCommandService.LockCmd` method | Body CAN FD `FR_DOOR_CMD` 0x220 | `BCM_Door_LockReq` | SOME/IP method to CAN FD PDU; origin authentication check | `E2E P5` / `E2E P11` | 200 ms | Compute to body zone; authenticated clients only | `REQ-BODY-DOOR-014`, `REQ-BODY-SYS-017`, `IF-NET-004` |
| `GW-003` | Body CAN FD `FR_LIGHT_STATUS` (LIN aggregated) | 100BASE-T1 zone uplink | `BodyStateService.LampStatus` event | LIN checksum ingress, CAN FD E2E, SOME/IP serialize | `LIN checksum` / `E2E P11` then `E2E P5` | 200 ms | Rim to zone to compute; no direct rim-to-core path | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-021`, `IF-NET-002` |
| `GW-004` | SOME/IP `BodyCommandService.LightCmd` | Body CAN FD then LIN-Light | `BCM_Light_LowBeamReq` | Method to CAN FD PDU to LIN schedule slot | `E2E P5` / `E2E P11` then `LIN checksum` | 300 ms | Rate-limited; safe default off on timeout | `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`, `IF-NET-001` |
| `GW-005` | Powertrain CAN FD `FR_VEH_DYN` | 1000BASE-T1 backbone | `VehicleStateService.VehicleSpeed` event | Periodic signal to SOME/IP event with gPTP timestamp | `E2E P5` / `E2E P5` | 100 ms | Safety zone to compute zone; read-only | `REQ-BODY-SYS-021`, `IF-NET-018` |
| `GW-006` | SOME/IP `ADASMotionService.LongitudinalReq` | Chassis / powertrain CAN FD | `ADAS_MotionRequest` | Event to safety CAN FD PDU; dual-channel plausibility gate | `E2E P4` / `E2E P5` | 50 ms | Safety zone firewall; independent safety monitor required | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `IF-NET-012` |
| `GW-007` | 1000BASE-T1 ADAS sensor stream | 1000BASE-T1 HPC switch port | SOME/IP or TSN stream forwarding | L2 bridge with VLAN PCP and Qbv gate control | `E2E P4` / `E2E P4` preserved | 50 ms | Same safety zone; per-stream policing | `IF-NET-014`, `IF-NET-015` |
| `GW-008` | OBD DoIP port 13400 | Body CAN FD and LIN sub-buses | `DIAG_UDS_Request` to UDSonCAN / UDSonLIN | DoIP routing activation, address mapping, ISO-TP segmentation | `None (UDS)` / `None (UDS)` | `P2Server = 50 ms`, `P2*Server = 5000 ms` | SecurityAccess 0x27 or Authentication 0x29; speed gate | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` |
| `GW-009` | CAN FD NM / partial-networking wake frame | Ethernet NM / TC10 wake or sleep | `ZC_NetworkMgmt_PN` and wake event | PNC bit-vector aggregation and sleep/wake propagation | `None (NM)` / `None (NM)` | 250 ms wake *(illustrative)* | Wake source validation; no unauthorized wake | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023` |
| `GW-010` | gPTP grandmaster port | Zone gateway StbM time service | Synchronized time base and status | [IEEE 802.1AS-2025](https://standards.ieee.org/ieee/802.1AS/11968) sync / follow-up; StbM interpolation | Time status flag | <= 1 us accuracy *(illustrative)* | Time-sync VLAN; holdover flagged to consumers | `REQ-BODY-SYS-020`, `IF-NET-027` |

**Translation invariants** *(assumption)*:

- **Never trust a translated value without a fresh E2E verdict.** A frame whose CRC or counter fails on ingress is discarded before signal extraction; the receiver consumes the safe default, not the last good value.
- **Preserve ASIL across the boundary.** Where a safety requirement is allocated to the end-to-end path, both the legacy segment and the Ethernet segment carry protection commensurate with the ASIL, and the gateway's freedom-from-interference argument covers shared buffers and CPU time (`REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`).
- **Expose validity explicitly.** A routed signal carries a validity flag and timestamp; consumers distinguish fresh, invalid, and timed-out states (`REQ-BODY-SYS-020`).

## 4. SOME/IP-SD Operation

SOME/IP Service Discovery uses UDP, the fixed Message ID `0xFFFF8100`, Protocol Version `0x01`, Interface Version `0x01`, Message Type `0x02` (NOTIFICATION), Return Code `0x00`, and default port `30490` ([AUTOSAR FO PRS SOME/IP-SD R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf), accessed 2026-12-26). Entry types used by the gateway are `OfferService`, `StopOfferService`, `FindService`, `SubscribeEventgroup`, `SubscribeEventgroupAck`, and `SubscribeEventgroupNack`.

Illustrative timer configuration *(illustrative)*:

| Timer / entry | Value | Purpose |
|---|---|---|
| Initial OfferService delay after link up | 0 to 100 ms | Stagger service announcements after boot |
| Cyclic OfferService interval | 1000 ms | Maintain availability for late clients |
| OfferService TTL | 3000 ms | Service instance considered unavailable after expiry |
| SubscribeEventgroup TTL | 15000 ms | Client subscription lifetime; refreshed cyclically |
| SD multicast scope | Per VLAN or segment | Bound multicast load as node count grows |
| StopOfferService on sleep or shutdown | Immediate | Prevent stale subscriptions during coordinated sleep |

```mermaid
sequenceDiagram
    participant CL as Client application on HPC
    participant CSD as Client SOME/IP-SD
    participant GW as Zone gateway
    participant PSD as Provider SD stack
    participant BCM as Body ECU on CAN FD
    Note over GW,BCM: CAN FD signal is periodic and E2E protected
    BCM->>GW: CAN FD FR_DOOR_STATUS with E2E P11
    GW->>GW: Verify CRC counter Data ID and deadline
    PSD->>CSD: OfferService BodyStateService instance 1 TTL 3000 ms
    CL->>CSD: FindService BodyStateService
    CSD->>PSD: FindService or cached offer
    CL->>PSD: SubscribeEventgroup DoorStatusGroup
    PSD-->>CL: SubscribeEventgroupAck
    GW->>CL: SOME/IP event DoorLatchStatus with E2E P5 and timestamp
    Note over GW,CL: Fault injection on CAN FD ingress
    BCM--xGW: Missing or CRC-failed frame
    GW->>GW: Start or refresh 200 ms timeout monitor
    GW->>CL: Event with validity INVALID and safe default
    GW->>GW: Report Dem event and security log entry
    PSD->>CSD: StopOfferService on sleep entry
```

## 5. E2E Protection, Timeout and Deadline Handling

AUTOSAR E2E profiles provide CRC, sequence counter, and Data ID checks to detect communication faults on buses that are not themselves safety-aware ([AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26). R25-11 marks Profiles 1 and 2 as legacy and recommends Profiles 11 and 22 for new projects; the profile-to-signal assignments below are **illustrative** and inherited from [signal-catalogue.md](../02-domains/body/06-interfaces/signal-catalogue.md).

| Profile | Control fields (R25-11) | Typical gateway use *(illustrative)* | Inherent limitation |
|---|---|---|---|
| `E2E P11` | 4-bit counter, CRC-8-SAE J1850, 16-bit or 12-bit Data ID | Small cyclic CAN FD body status frames and LIN-gateway aggregates | 4-bit counter wraps every 16 frames; not for large payloads |
| `E2E P22` | 4-bit counter, CRC-8 polynomial `0x2F`, 16-entry Data ID list indexed by counter | Alternative modern status-frame profile | 4-bit counter; requires synchronized Data ID list at both ends |
| `E2E P5` | 8-bit counter, CRC-16 polynomial `0x1021`, 16-bit Data ID | Safety-relevant commands, window and seat status, routed aggregates | Requires explicit E2E state machine and timeout supervision |
| `E2E P4` | 16-bit length, 16-bit counter, CRC-32 polynomial `0xF4ACFB13`, 32-bit Data ID | Larger SOME/IP event payloads and ADAS service data | Higher overhead; still requires freshness and deadline checks at application level |

`REQ-BODY-SYS-021` requires every body signal allocated to an ASIL A to D safety requirement to use an AUTOSAR E2E profile with CRC, sequence counter, and Data ID, evaluated on every reception. On Classic AUTOSAR, the E2E Library, E2E Transformer, and E2E Protection Wrapper perform these checks; on Adaptive AUTOSAR, the E2E Protection Wrapper integrates with `ara::com` ([AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26; [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), accessed 2026-12-26). E2E checks are a communication-fault detection mechanism; they do not by themselves prove freedom from interference or replace application-level plausibility and independent safety monitoring.

**Timeout and deadline rules** *(assumption, aligned to `REQ-BODY-SYS-020` and the signal catalogue)*:

| Condition *(illustrative)* | Detection | Gateway / consumer reaction | Diagnostic and trace |
|---|---|---|---|
| Missing cyclic signal beyond configured timeout (default 200 ms) | Reception deadline timer per `IF-NET-NNN` | Substitute defined safe default; publish validity INVALID | Dem event; `SCN-BODY-SYS-020` |
| E2E CRC, counter, Data ID, or repetition failure | E2E state machine on every reception | Discard payload; do not forward stale value | Dem event; `REQ-BODY-SYS-021`, `SCN-BODY-SYS-021` |
| SOME/IP-SD Offer TTL or subscription TTL expiry | SD timer | Stop sending events; client marks service unavailable | Security or diagnostic log; `GW-001`, `GW-002` |
| Command response or actuator feedback deadline expiry | End-to-end watchdog from command issue | Inhibit further motion, drive safe output state within 100 ms *(illustrative)* | `REQ-BODY-SYS-027`; `SCN-BODY-SYS-027` |
| CAN bus-off | `CanSM` state machine | Safe outputs on affected channel; fast then slow recovery; DTC after retries | `REQ-BODY-SYS-022`, `SCN-BODY-SYS-022` |
| gPTP loss or StbM holdover | Time-sync status flag | Mark timestamps not synchronized; time-dependent safety gating degrades | [network-timing-and-load-budget.md](network-timing-and-load-budget.md); [AUTOSAR FO PRS Time Synchronization over Ethernet Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf), accessed 2026-12-26 |
| NM sleep coordination timeout | CAN NM / Ethernet NM state machine | Release network request within 500 ms *(illustrative)* after last local request | `REQ-BODY-SYS-023`, `SCN-BODY-SYS-023` |

```mermaid
stateDiagram-v2
    [*] --> SLEEP
    SLEEP --> VALID : Wake frame accepted
    VALID --> INVALID : E2E fail or missing frame
    INVALID --> VALID : Fresh E2E pass
    VALID --> SAFE_DEFAULT : Deadline expired
    INVALID --> SAFE_DEFAULT : Timeout expired
    SAFE_DEFAULT --> VALID : Fresh E2E pass and recovery
    VALID --> BUSOFF_RECOVERY : Bus-off reported
    BUSOFF_RECOVERY --> SAFE_DEFAULT : Recovery retry limit reached
    BUSOFF_RECOVERY --> VALID : Channel restored
    VALID --> SLEEP : NM sleep coordination
    SAFE_DEFAULT --> SLEEP : NM sleep coordination
```

## 6. Verification and Traceability

| Verification target | Method | Canonical trace |
|---|---|---|
| Routing allowlist and default-deny policy | HIL routing matrix test with unauthorized identifier and service injection | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`; `HIL-ZC-GW-001` |
| CAN FD to SOME/IP translation and subscription | HIL SOME/IP-SD conformance and eventgroup test | `REQ-BODY-SYS-020`; `HIL-ZC-GW-003` |
| E2E fault injection across translation | CRC, counter, Data ID, repetition, and delay injection | `REQ-BODY-SYS-021`; `SCN-BODY-SYS-021`; `HIL-ZC-GW-004` |
| Timeout, safe default, and diagnostic reporting | Signal-loss injection with DTC readback | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`; `SCN-BODY-SYS-020` |
| Bus-off and coordinated sleep | Physical bus fault injection and NM state trace | `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`; `SCN-BODY-SYS-022`, `SCN-BODY-SYS-023` |
| Diagnostic routing and session timing | DoIP routing activation plus UDS P2/P2* measurement | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`; `SCN-BODY-SYS-015` |

**Open items:** production OEM E2E profile mapping, measured gateway hop latency per variant, and final SD timer tuning remain open until variant-specific databases and HIL measurements exist.

## Reality Cross-Check

| Claim | Reality / source | Notes |
|---|---|---|
| Gateways perform protocol translation, data routing, diagnostic routing, firewalling, and message mirroring | [NXP Automotive Gateway white paper](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf), [AVnu Alliance Automotive Gateways presentation](https://avnu.org/wp-content/uploads/2014/05/AVnu-AAA2C_Automotive-Gateways_Bridge-Gateway-from-FlexRayCANLIN-to-AVB-Networks_Razvan-Mihalache.pdf) | accessed 2026-12-26; vendor white paper and industry alliance presentation |
| Inter-domain communication should pass through a gateway enforcing policy rules; VLANs separate and prioritize traffic; DoIP has no built-in authentication or encryption | [ITU-T X.1381 (03/2023)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) | accessed 2026-12-26; normative ITU-T Recommendation |
| SOME/IP provides RPC, events, fields, and serialization; SOME/IP-SD uses UDP port 30490 and Message ID 0xFFFF8100 | [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), [AUTOSAR FO PRS SOME/IP-SD R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) | accessed 2026-12-26; normative AUTOSAR specifications |
| E2E Profiles 11, 22, 5, and 4 use CRC-8-SAE J1850, CRC-8 `0x2F`, CRC-16 `0x1021`, and CRC-32 `0xF4ACFB13` respectively with counter and Data ID; Profiles 1 and 2 are legacy | [AUTOSAR FO PRS E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) | accessed 2026-12-26; normative AUTOSAR specification |
| E2E communication protection is a communication-fault detection mechanism required for safety-related data on non-safety-aware buses | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) | accessed 2026-12-26; safety standard and AUTOSAR library specification |
| CAN FD supports payloads up to 64 bytes and a higher data-phase bit rate than arbitration | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html) | accessed 2026-12-26; normative ISO standard |
| UDS session timing P2Server 50 ms and P2*Server 5000 ms follow ISO 14229-2; DoIP transport is ISO 13400-2 | [ISO 14229-2:2021](https://www.iso.org/standard/77322.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2) | accessed 2026-12-26; normative ISO standards |

## References

1. [NXP - Automotive Gateway for the Secure Connected Car (white paper PDF)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) - accessed 2026-12-26.
2. [AVnu Alliance - Automotive Gateways: Bridge/Gateway from FlexRay/CAN/LIN to AVB Networks (PDF)](https://avnu.org/wp-content/uploads/2014/05/AVnu-AAA2C_Automotive-Gateways_Bridge-Gateway-from-FlexRayCANLIN-to-AVB-Networks_Razvan-Mihalache.pdf) - accessed 2026-12-26.
3. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks (PDF)](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items) - accessed 2026-12-26.
4. [AUTOSAR FO PRS SOME/IP Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-26.
5. [AUTOSAR FO PRS SOME/IP Service Discovery Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPServiceDiscoveryProtocol.pdf) - accessed 2026-12-26.
6. [AUTOSAR FO PRS E2E Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - accessed 2026-12-26.
7. [AUTOSAR CP SWS E2E Library R26-11 (PDF)](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) - accessed 2026-12-26.
8. [ISO 26262-6:2018 - Road vehicles - Functional safety - Product development at the software level](https://www.iso.org/standard/68388.html) - accessed 2026-12-26.
9. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
10. [ISO 14229-2:2021 - UDS session layer services](https://www.iso.org/standard/77322.html) - accessed 2026-12-26.
11. [ISO 13400-2:2025 - DoIP transport protocol and network layer services](https://www.iso.org/standard/13400-2) - accessed 2026-12-26.
12. [IEEE 802.1AS-2025 - Timing and Synchronization for Time-Sensitive Applications (gPTP)](https://standards.ieee.org/ieee/802.1AS/11968) - accessed 2026-12-26.
13. [AUTOSAR FO PRS Time Synchronization over Ethernet Protocol R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_TimeSyncOverEthernetProtocol.pdf) - accessed 2026-12-26.
14. [Gateways and Networks - book/01-vehicle-ee-architecture](../01-vehicle-ee-architecture/gateways-and-networks.md) - repository document, accessed 2026-12-26.
