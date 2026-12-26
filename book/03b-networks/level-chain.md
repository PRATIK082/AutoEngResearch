# Level Chain - Vehicle Network Gateway Signal Routing and Security Zones

**Status:** Draft baseline (illustrative values labelled; confirm against OEM HARA, TARA, communication matrix and hardware datasheets)  
**Owner:** Network architecture and cybersecurity engineering  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Chain IDs:** `CH-NET-001` (Functional / Algorithmic Chain), `CH-NET-002` (Safety Chain), `CH-NET-003` (Non-Functional / Interface Chain), `CH-NET-004` (Hardware and Domain Chain); view records `CH-NET-101`..`CH-NET-107`  
**Canonical anchors:** `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`, `REQ-ZC-GATEWAY-001`..`009`, `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `SWC-ZC-GATEWAY`, `SCN-ZC-GATEWAY-001`..`007`, `SCN-BODY-SYS-020`..`023`, `SEC-NET-001`..`012`  
**Companion pages:** [Network security zones](network-security-zones.md) | [Diagnostics over network](diagnostics-over-network.md) | [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | [Diagnostics platform](../03-platform/diagnostics/README.md) | [Body diagnostics](../02-domains/body/07-diagnostics/README.md)  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434:2021, MISRA C:2025), ISO 11898-1:2024, ISO 17987, IEEE 802.3bp, IEEE 802.1AS, AUTOSAR E2E/SecOC/SOME/IP/DoIP R25-11, ISO 14229-1:2026, ISO 13400-2:2025

## Feature Scope and Assumptions

This level chain traces a concrete gateway signal-routing path from vehicle intent down to SWE.4 C code: a CAN FD `DoorLockCommand` / `VehicleSpeed` PDU emitted by the BCM is received by the front zone controller's `SWC-ZC-GATEWAY` (P1), verified for AUTOSAR E2E CRC/alive counter/DataID, freshness age and SecOC MAC where configured, looked up in a CRC-protected static routing table, and translated into a CAN FD body PDU to the door module and a SOME/IP event on the Ethernet backbone to the HPC. On invalid E2E/MAC, stale age, or unauthorised source, the gateway substitutes a configured safe default, never forwards an invalid protected value, reports a Dem event, and requests the independent safe-state gate; when BCM frames are absent beyond the receiver supervision timeout, receiving ECUs log generic `U0140-87` ("Lost Communication With Body Control Module", FTB 0x87), which is a receiver-side network DTC and not a BCM self-fault.

The safety baseline is ASIL B *(illustrative, inheriting up to ASIL D from protected signals)* with FTTI 200 ms *(illustrative)*, gateway signal timeout 100 ms *(illustrative)* and CAN FD to CAN FD forwarding <= 20 ms *(illustrative)*; cybersecurity is QM under ISO/SAE 21434 with UNECE R155 CSMS context. Non-goals: no new OEM DTC/VIN/coding values, no certified OEM TARA/HARA claim, and no duplication of OTA campaign orchestration or UDS service definitions owned in [OTA platform](../03-platform/ota/README.md) and [Diagnostics platform](../03-platform/diagnostics/README.md). Per `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, SWE.3 denotes module/detailed design and SWE.4 denotes code-level design and implementation constructs; ASPICE 4.1 assigns unit construction to SWE.3 and unit verification to SWE.4.

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-NET-001 | DOM | The vehicle architecture shall interconnect CAN FD, LIN and switched Ethernet segments through central and zonal gateways with deny-by-default segmentation between safety, body, service, diagnostic, telematics and consumer domains. | CAN is broadcast and consumer/telematics nodes are externally reachable; segmentation limits lateral movement and random-fault propagation. | QM / High | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-022`, `REQ-ZC-GATEWAY-008`; [network-security-zones.md](network-security-zones.md) | Architecture and zone-boundary review | `SCN-BODY-SYS-016`, `SCN-ZC-GATEWAY-006` |
| DOM-NET-002 | DOM | Vehicle variants shall share one canonical signal/service communication matrix with CRC-protected versioning; variant coding and routing configuration may change only in a secured diagnostic session. | Configuration drift can misroute safety signals across bus boundaries. | QM / High | `REQ-BODY-SYS-029`, `REQ-ZC-GATEWAY-009` | Configuration audit, secured-write negative test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-029` |
| DOM-NET-003 | DOM | Cybersecurity risk treatment for in-vehicle networks shall follow ISO/SAE 21434 TARA and UNECE R155 CSMS obligations; no single ECU or firewall rule shall be claimed as R155 certified. | R155 applies to vehicle type approval and manufacturer CSMS; TARA derives proportionate controls. | QM / High | `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-008` | TARA and CSMS evidence review | `SCN-BODY-SYS-016` |
| DOM-NET-004 | DOM | Network diagnostics shall remain available for workshop, end-of-line and OTA use across DoIP, UDSonCAN and UDSonLIN while respecting safety inhibits and access control. | Serviceability and update campaigns depend on gateway diagnostic reachability. | QM / High | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-030`; [diagnostics-over-network.md](diagnostics-over-network.md) | Diagnostic concept review, HIL session test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-012` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-NET-001 | SWE.1 / SWE.3 | The gateway shall look up each received PDU in a static CRC-protected route table, translate between CAN FD, LIN and SOME/IP according to the configured mapping, and publish only to authorised destinations. | Deterministic translation is the core gateway function and the boundary between bus domains. | ASIL B *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002`, `REQ-BODY-SYS-020` | HIL routing matrix test, table review | `SCN-ZC-GATEWAY-001`, `SCN-BODY-SYS-020` |
| ALG-NET-002 | SWE.1 / SWE.3 | Before any forwarding, the gateway shall verify E2E CRC, alive counter and DataID, freshness age (timeout 100 ms *(illustrative)*) and SecOC MAC/freshness where configured; on failure it shall substitute the configured safe default and never forward the invalid value. | Protects against random faults and deliberate spoofing or replay across bus boundaries. | ASIL B *(illustrative)* / High | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-020` | E2E/SecOC fault injection, spoof and replay test | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-021` |
| ALG-NET-003 | SWE.1 / SWE.3 | On bus-off or channel failure the gateway shall stop transmitting on the failed channel, keep other channels operational, mark affected signals invalid, report the fault and initiate CanSM recovery. | Contains partial network failures without cascading safe-state activation on healthy segments. | QM / High | `REQ-ZC-GATEWAY-007`, `REQ-BODY-SYS-022` | HIL bus-off injection and recovery timing | `SCN-ZC-GATEWAY-002`, `SCN-BODY-SYS-022` |
| ALG-NET-004 | SWE.1 / SWE.3 | Gateway diagnostic routing shall translate DoIP logical addresses and CAN FD identifiers into target ISO-TP channels or LIN NAD paths, wake sleeping targets, preserve P2/P2* timing, and enforce session/security allowlists. | External and workshop access must reach the correct ECU without bypassing access control. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015`, `REQ-BODY-SYS-023` | DoIP/UDS conformance and negative test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-012` |
| ALG-NET-005 | SWE.1 / SWE.3 | The gateway firewall shall evaluate deny-by-default rules on CAN IDs, SOME/IP services, DoIP addresses, payload format and token-bucket rate limits, and forward rejected events with StbM/gPTP timestamps to the security event collector. | Limits flooding, spoofing and unauthorised diagnostic traffic; supports post-production monitoring. | QM / High | `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016`, `SEC-NET-001`..`012` | Fuzz, penetration and rate-limit test | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-016` |
| ALG-NET-006 | SWE.1 / SWE.3 | A receiving ECU shall supervise expected BCM frames and, after timeout (200 ms CAN FD or 100 ms LIN *(illustrative)*), report receiver-side `U0140-87` with snapshot and request the local safe reaction; healing requires restored valid frames plus fault-free cycles. | Prevents misattribution of lost coordination to a BCM self-fault and ensures defined local degradation. | QM + ASIL B interface *(assumption)* / High | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-013`, `PP-BODY-001` | HIL frame-loss injection, DTC read and heal | `SCN-BODY-SYS-022`, `SCN-BODY-DOOR-039` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-NET-001 | SYS.2 / SWE.3 | CAN FD to CAN FD forwarding latency shall be <= 20 ms *(illustrative)*, CAN FD to SOME/IP <= 100 ms *(illustrative)*, and diagnostic routing overhead <= 10 ms per direction *(illustrative)* while preserving ISO 14229 P2/P2* budgets. | Zonal hops and protocol translation add latency that must stay inside the end-to-end FTTI and UDS timing. | ASIL B *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-015` | HIL latency measurement, WCET analysis | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-004` |
| NFR-NET-002 | SYS.2 / SWE.3 | The fast gateway routing runnable shall execute on a 5 ms task with WCET <= 2 ms *(illustrative)* and the safety monitor on a 10 ms task with WCET <= 5 ms *(illustrative)*; static RAM budget <= 256 KiB and ROM <= 1 MiB for the zone controller *(illustrative)*. | Mixed-criticality consolidation requires bounded CPU and memory with OTA/diagnostic headroom. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | Timing analysis, build resource report | `SCN-ZC-GATEWAY-001`, `SCN-BODY-SYS-026` |
| NFR-NET-003 | SYS.2 / SWE.3 | Bus-load utilisation shall remain <= 60 percent average on the CAN FD body bus and <= 50 percent on the Ethernet safety VLAN *(illustrative)*, including diagnostic and OTA bursts, with deterministic TSN priority for safety traffic. | Prevents queueing delay and denial of service under peak load. | ASIL B *(illustrative)* / High | `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-026` | Bus-load measurement, traffic-shaping audit | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-026` |
| NFR-NET-004 | SYS.2 / SWE.3 | CAN selective wake and AUTOSAR partial networking shall ignore non-matching wake frames and keep parked quiescent current within the variant budget (20 mA parked target *(illustrative)*; 100 uA gateway allocation *(illustrative)*). | Prevents battery drain from repeated wake bursts such as `PP-BODY-001`. | QM / High | `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-002`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `PP-BODY-001` | 72 h sleep-current test, HIL false-wake test | `SCN-ZC-GATEWAY-005`, `SCN-BODY-SYS-004` |
| NFR-NET-005 | SYS.2 / SWE.3 | Security event logging shall carry StbM/gPTP timestamp plus synchronisation status (synchronized, holdover, free-running) and shall not add more than 1 ms *(illustrative)* to the gateway routing path. | Tamper-evident forensic ordering without starving deterministic routing. | QM / Medium | `REQ-ZC-GATEWAY-005`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016` | Time-sync offset test, timing measurement | `SCN-ZC-GATEWAY-006`, `SCN-ZC-GATEWAY-007` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-NET-001 | SYS.2 / SWE.2 | CAN FD interfaces shall conform to ISO 11898-1:2024 (up to 64 byte payload) and ISO 11898-2:2026 high-speed PMA with partial-networking wake; LIN clusters shall conform to ISO 17987 (up to 20 kbit/s, 8 byte frames, 0x3C/0x3D diagnostic frames). | Defines the physical and data-link basis for rim connectivity and low-cost body nodes. | QM / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-004` | Bus conformance and wake-current bench test | `SCN-ZC-GATEWAY-005`, `SCN-ZC-GATEWAY-001` |
| IF-NET-002 | SYS.2 / SWE.2 | The Ethernet backbone shall use 100/1000BASE-T1 (IEEE 802.3bw/802.3bp) with VLAN separation, TSN prioritization and IEEE 802.1AS gPTP static grandmaster time base, carrying AUTOSAR SOME/IP R25-11 events, methods, fields and SOME/IP-SD. | Provides high-bandwidth, service-oriented and time-synchronised backbone connectivity. | QM / High | `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-005`, `REQ-BODY-SYS-020` | SOME/IP-SD, VLAN and gPTP conformance test | `SCN-ZC-GATEWAY-002`, `SCN-ZC-GATEWAY-007` |
| IF-NET-003 | SYS.2 / SWE.1 | Safety-related exchanged signals shall carry AUTOSAR E2E CRC, alive counter and DataID with timeout supervision (100 ms *(illustrative)*); SecOC MAC and freshness value shall protect authenticated PDU groups where TARA requires anti-spoofing. | E2E detects random faults; SecOC/MAC provides cryptographic authenticity against intentional tampering. | ASIL B up to D *(illustrative)* / High | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003`, `SEC-NET-001`, `SEC-NET-003` | E2E CRC/counter/repetition/masquerade and SecOC replay injection | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-021` |
| IF-NET-004 | SYS.2 / SWE.2 | Diagnostic transport shall route DoIP ISO 13400-2 (TCP/UDP 13400, optional TLS 3496, 0x0005/0x0006 activation, 0x8001 diagnostic message), UDSonCAN ISO 14229-3 over ISO-TP ISO 15765-2, and UDSonLIN ISO 14229-7 via 0x3C/0x3D and NAD. | Covers workshop, OBD and LIN responder access across heterogeneous segments. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-012`, `REQ-BODY-SYS-015` | DoIP, ISO-TP and LIN diagnostic conformance tests | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-012` |
| IF-NET-005 | SYS.2 / SWE.1 | DoIP/UDS routing shall enforce `SEC-NET-006`..`SEC-NET-008` allowlists and `0x27` SecurityAccess or `0x29` Authentication for `0x2E`/`0x2F`/`0x31`/`0x34`-`0x37`, with standstill (< 5 km/h *(illustrative)*) and voltage gates. | DoIP has no built-in authentication; externally reachable writes and actuator routines are high-risk assets. | QM / High | `REQ-BODY-SYS-014`, `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009` | Negative diagnostic test, NRC verification | `SCN-ZC-GATEWAY-006`, `SCN-ZC-GATEWAY-004` |
| IF-NET-006 | SYS.2 / SWE.1 | During OTA programming sessions the gateway shall preserve diagnostic routing through `0x10 0x02`, `0x28` CommunicationControl, `0x85 02` DTC suspension, `0x34`-`0x37` transfer and `0x11` reset, and require `0x85 01`/`0x28 01` restoration afterwards. | Prevents induced `U0140` and communication-loss DTCs while keeping flashing and rollback traceable. | QM / High | `REQ-BODY-SYS-030`, `REQ-ZC-GATEWAY-004`, `SCN-BODY-SYS-030` | Multi-ECU OTA HIL campaign, restore audit | `SCN-BODY-SYS-030`, `SCN-ZC-GATEWAY-004` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-NET-001 | SYS.1 | Safety Goal: the vehicle shall not execute an unintended lock, latch, window or motion command caused by corrupted, stale or spoofed gateway-routed communication signals. | HARA top-level hazard for cross-bus signal routing (ASIL B baseline, inherits up to D *(illustrative)*). | ASIL B (D) *(illustrative)* / Critical | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027`, `REQ-ZC-GATEWAY-003` | HARA review, HIL fault injection | `SCN-BODY-SYS-021`, `SCN-ZC-GATEWAY-003` |
| SF-NET-002 | SYS.2 | TSR: within FTTI 200 ms *(illustrative)* the gateway shall detect E2E/SecOC failure or signal timeout (100 ms *(illustrative)*), substitute a defined safe default, block forwarding, and notify the independent safety monitor; diagnostic and firewall actions shall not inhibit this reaction. | Implements the safety goal with bounded reaction time and freedom from interference. | ASIL B (D) *(illustrative)* / FTTI 200 ms *(illustrative)* | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-026`, `REQ-ZC-GATEWAY-003` | HIL E2E/timeout injection, FFI audit | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-026` |
| SF-NET-003 | SWE.1 | SSR: gateway software shall verify E2E CRC/counter/DataID, freshness age and SecOC status before any `Rte_Write_*` or SOME/IP publish, validate the CRC-protected route table, and report `Dem_SetEventStatus` on failure. | Software-level realisation of the TSR at the communication boundary. | ASIL B (D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-021` | SIL fault injection, E2E conformance | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-021` |
| SF-NET-004 | SWE.3 | Module safety mechanism: `Net_GwRouteSignal` shall use a bounded static const route table, dual-inverted table-enable storage, debounced fault detection and explicit safe-default substitution before forwarding any PDU. | Deterministic module-level defence against single-bit corruption and unvalidated routing. | ASIL B (D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-026` | Unit fault-injection test, design review | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-026` |
| SF-NET-005 | SWE.4 | Code-level safety guard: validate dual-inverted enable, E2E/SecOC status, counter progression and age before writing an output; on any error assert safe-state request, keep the last known-good configuration, and suppress snapshot commit on Dem API error. | Defensive MISRA C:2025 implementation of SSR and TSR. | ASIL B (D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-027` | Static analysis, unit and fault-injection test | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-027` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-NET-001 | HWE.1 | The gateway SoC/MCU shall provide lockstep real-time cores or an independent safety island, MPU/memory protection, hardware watchdog, and an HSM/SHE secure element for SecOC/freshness keys and secure boot. | Hardware basis for ASIL-B(D) monitoring and hardware-rooted cryptographic authentication. | ASIL D *(illustrative)* / High | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | Datasheet inspection, bench fault injection | `SCN-BODY-SYS-026`, `SCN-ZC-GATEWAY-006` |
| HWE-NET-002 | HWE.2 | Provide ISO 11898-2 CAN FD transceivers with partial-networking wake (ID/DLC/data mask and CRC checks), ISO 17987 LIN transceivers with sleep/wake, and 100/1000BASE-T1 Ethernet PHY/switch with TSN support *(illustrative selection)*. | Multi-bus rim connectivity with low parked quiescent current and deterministic backbone forwarding. | QM + ASIL B interface *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-004` | Bench wake/PHY link test, EMC test | `SCN-ZC-GATEWAY-005`, `SCN-ZC-GATEWAY-001` |
| HWE-NET-003 | HWE.2 | Provide hardware network acceleration or dedicated packet-forwarding/firewall engine so that rate-limited firewall inspection does not delay safety-critical routing beyond the 20 ms *(illustrative)* CAN FD to CAN FD budget. | Offloading routing keeps deterministic latency in mixed-criticality gateways. | ASIL B *(illustrative)* / High | `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-026` | HIL timing under flood load | `SCN-ZC-GATEWAY-006`, `SCN-ZC-GATEWAY-001` |
| HWE-NET-004 | HWE.3 | Provide A/B flash banks, CRC/TAM protected configuration storage, supply-voltage monitoring and reset cause registers to detect corrupted routing tables and brownout during OTA or diagnostic sessions. | Supports safe fallback to the last known-good table and diagnosed recovery. | QM / High | `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | Brownout injection, CRC corruption test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-029` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-NET-001 | SYS.1 | The vehicle shall coordinate body, chassis and powertrain signals across heterogeneous buses without unintended actuation, loss of diagnostic serviceability or unauthorised external control. | Customer-visible vehicle-level intent and regulatory safety/security expectations. | ASIL B (D) *(illustrative)* / High | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-016` | Vehicle-level HIL and field test | `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021` |
| SYS1-NET-002 | SYS.1 | Vehicle security risk treatment shall protect communication assets against spoofing, replay, flooding and unauthorised diagnostic or update access across the vehicle lifecycle. | ISO/SAE 21434 TARA and UNECE R155 CSMS vehicle-level framing. | QM / High | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017` | TARA review, vehicle penetration test | `SCN-BODY-SYS-016` |
| SYS1-NET-003 | SYS.1 | Gateway-routed communication shall preserve deterministic timing and defined safe degradation on partial network loss, including receiver-side `U0140-87` attribution when BCM frames are absent. | Avoids cascading faults and misdiagnosis in service and field patterns. | ASIL B *(illustrative)* / High | `REQ-BODY-SYS-022`, `REQ-DDM-DIAG-017`, `PP-BODY-001` | Vehicle network-loss injection | `SCN-BODY-SYS-022`, `SCN-BODY-DOOR-039` |
| SYS2-NET-001 | SYS.2 | Allocate `SWC-ZC-GATEWAY` to zone controller P1/P3 partitions, CAN FD/LIN/Ethernet transceivers and HSM to hardware, and the CRC-protected routing and firewall tables to NvM with safe fallback. | Concrete system allocation satisfying ASIL/QM freedom from interference. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009` | Architecture inspection, FFI audit | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-006` |
| SYS2-NET-002 | SYS.2 | Allocate DoIP edge routing to the gateway, UDSonCAN ISO-TP to CAN FD body ECUs, UDSonLIN 0x3C/0x3D to the LIN commander, and receiver-side `U0140-87` ownership to the receiving ECU. | Unambiguous transport and DTC ownership across network boundaries. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-012` | Multi-ECU HIL routing and DTC test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-012` |
| SYS2-NET-003 | SYS.2 | Coordinate CAN FD partial networking, LIN sleep, Ethernet NM and diagnostic/OTA sleep vetoes so a waking diagnostic session cannot trigger repeated parked wake bursts. | Balances serviceability against quiescent-current budget. | QM / High | `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-030`, `PP-BODY-001` | 72 h sleep-current and HIL NM test | `SCN-ZC-GATEWAY-005`, `SCN-BODY-SYS-023` |
| SYS2-NET-004 | SYS.2 | Define the six security zones `Z1`..`Z6` and trust boundaries `TB-1`..`TB-4` with `SEC-NET-001`..`012` deny-by-default rules and timestamped security event forwarding. | Physical broadcast buses and externally reachable interfaces require policy enforcement at every crossing. | QM / High | `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-008`; [network-security-zones.md](network-security-zones.md) | Rule review, fuzz and penetration test | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-016` |
| SYS2-NET-005 | SYS.3 | Map system requirements to ECU-ZONE-ZCU partitions P1/P2/P3/P4, communication buses and VLANs in a version-controlled baseline with FFI evidence for memory, timing and communication. | ASPICE SYS.3 allocation and ISO 26262 FFI evidence. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | Allocation review, FFI and timing audit | `SCN-BODY-SYS-026`, `SCN-ZC-GATEWAY-001` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-NET-001 | SWE.1 | `SWC-ZC-GATEWAY` shall implement CRC-protected route lookup, per-signal cycle and timeout supervision, E2E verify/recompute, and safe-default substitution on missing or invalid sources. | Software realisation of signal routing and `REQ-BODY-SYS-020`. | ASIL B *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-020` | SIL routing and timeout test | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-003` |
| SWE1-NET-002 | SWE.1 | The gateway software shall integrate SecOC MAC/freshness verification and HSM key calls through `Csm`/`CryIf`/`SecOC` without holding plaintext keys in application SWC memory. | Authenticity against deliberate tampering; key protection per `REQ-BODY-SYS-018`. | QM / High | `REQ-BODY-SYS-018`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016` | Replay/spoof test, static key audit | `SCN-ZC-GATEWAY-003`, `SCN-ZC-GATEWAY-006` |
| SWE1-NET-003 | SWE.1 | The gateway software shall implement DoIP/UDS routing with address/session allowlists, P2/P2* supervision, and `0x27`/`0x29` gating for high-privilege services. | Prevents diagnostic misuse while preserving serviceability. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` | Diagnostic conformance and negative test | `SCN-ZC-GATEWAY-004`, `SCN-ZC-GATEWAY-006` |
| SWE1-NET-004 | SWE.1 | The gateway software shall report E2E/SecOC faults, bus-off and firewall violations through Dem and security-event interfaces with StbM/gPTP timestamp status, and suppress OTA-induced lost-communication DTCs during `0x85 02`. | Traceable diagnostic and forensic evidence without spurious fault storms. | QM / High | `REQ-ZC-GATEWAY-005`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-030` | SIL/HIL event and snapshot check | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-030` |
| SWE2-NET-001 | SWE.2 | AUTOSAR Classic P1/P2 hosts `SWC-ZC-GATEWAY`, PduR, CanIf/CanTp, LinIf/LinTp, SecOC, Csm, Dem/Dcm, ComM and WdgM; P3 hosts SOME/IP proxy, DoIP edge and gPTP/StbM; P4 mediates HSM access. | Matches mixed-criticality partitioning and Classic/Adaptive coexistence. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-005`, `REQ-BODY-SYS-026` | Software architecture inspection | `SCN-ZC-GATEWAY-002`, `SCN-BODY-SYS-026` |
| SWE2-NET-002 | SWE.2 | Schedule the 5 ms fast routing task, 10 ms safety monitor task, and event-driven DoIP/diagnostic and SOME/IP tasks with static priority and bounded queue depths. | Guarantees deterministic routing latency and firewall isolation under load. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-026` | Timing analysis, integration test | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-006` |
| SWE2-NET-003 | SWE.2 | Define sender-receiver and client-server RTE/VFB ports for PDU input, translated output, safe-state request, Dem event reporting, and StbM time; Adaptive `ara::com` services publish only authorised events. | Stable interface contract across Classic and Adaptive partitions. | QM / High | `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-005`, `SWC-ZC-GATEWAY` | Interface control document review | `SCN-ZC-GATEWAY-001`, `SCN-ZC-GATEWAY-007` |
| SWE3-NET-001 | SWE.3 | Module `Net_GwRouteSignal`: bounded loop over <= 16 static const route entries *(illustrative)*, dual-inverted table-enable bytes (`0xAA`/`0x55` *(illustrative)*), explicit return codes `E_OK`/`E_NOT_OK`, and safe-default output on any validation failure. | Detailed design for deterministic, testable gateway routing. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009` | Unit test, design inspection | `SCN-ZC-GATEWAY-003`, `SCN-ZC-GATEWAY-004` |
| SWE3-NET-002 | SWE.3 | Module `Net_GwDiagRoute`: logical-address and service allowlist tables, ISO-TP channel mapping, LIN NAD delegation, P2/P2* timers, and state transitions IDLE -> WAKE_PENDING -> ACTIVE_LOCKED -> ACTIVE_AUTH -> OTA_SUSPENDED -> DEGRADED. | Deterministic diagnostic routing lifecycle with recovery. | QM / High | `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-015`, `SCN-ZC-GATEWAY-004` | State-machine coverage, HIL diagnostic test | `SCN-ZC-GATEWAY-004`, `SCN-BODY-SYS-030` |
| SWE3-NET-003 | SWE.3 | Module `Net_GwFirewall`: ordered deny/explicit-allow/default-deny evaluation over CAN IDs, SOME/IP services, DoIP addresses and token-bucket rate limits, reporting violations with StbM status. | Predictable filtering with auditable rejection reasons. | QM / High | `REQ-ZC-GATEWAY-008`, `SEC-NET-001`..`012` | Fuzz and rule-coverage unit test | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-016` |
| SWE3-NET-004 | SWE.3 | Module `Net_GwU0140Supervision`: receiver-side frame-age and E2E monitor, debounce counter, `U0140-87` snapshot capture (message age, alive counter, bus-off count, supply voltage) and healing on restored valid frames. | Concrete module design for lost-communication diagnosis. | QM + ASIL B interface *(assumption)* / High | `REQ-DDM-DIAG-017`, `REQ-BCM-DIAG-007`, `REQ-BODY-SYS-013`, `PP-BODY-001` | Unit and HIL frame-loss test | `SCN-BODY-SYS-022`, `SCN-BODY-DOOR-039` |
| SWE4-NET-001 | SWE.4 | Code shall use static allocation only, no dynamic memory, bounded loops, explicit initialisation, U-suffixed constants and MISRA C:2025 / CERT C compliant type usage in all gateway routing units. | Prevents memory faults and undefined behaviour in safety-related units. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-026` | Static analysis, MISRA check, unit test | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-026` |
| SWE4-NET-002 | SWE.4 | Code shall verify dual-inverted route-table enable, E2E/SecOC status, counter progression and freshness age before any `Rte_Write_*` or `ara::com` publish, and assert safe-state request otherwise. | Last-point defensive guard before a PDU crosses a bus boundary. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-027` | Static analysis, fault-injection unit test | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-027` |
| SWE4-NET-003 | SWE.4 | Code shall clamp debounce counters, check `Dem_SetEventStatus` return codes, keep the safe-state request asserted on Dem/RTE errors and suppress snapshot commit on error. | Prevents counter overflow and masked diagnostic failures. | ASIL B(D) *(illustrative)* / High | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-020` | Unit fault-injection test | `SCN-ZC-GATEWAY-003`, `SCN-BODY-SYS-013` |
| SWE4-NET-004 | SWE.4 | Code shall call HSM/Csm/SecOC APIs exclusively for MAC and freshness operations and shall never embed plaintext keys, seeds or hardcoded routing secrets in `.rodata` or application source. | Enforces hardware-rooted key custody and ISO/SAE 21434 key protection. | QM / High | `REQ-BODY-SYS-018`, `REQ-ZC-GATEWAY-008` | Static secret scan, key-handling review | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-016` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-NET-101 | SYS.2 / SWE.1 | Implement `SEC-NET-001`..`SEC-NET-005` zone and trust-boundary controls: deny-by-default safety allowlist, PDU matrix enforcement, SOME/IP-SD authorisation, TLS/MACsec on protected backbone links, and E2E/SecOC verification. | TARA risk treatment for spoofing, replay and lateral movement across `TB-1`..`TB-3`. | QM / High | `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-008` | Fuzz, spoof, replay and VLAN-escape test | `SCN-ZC-GATEWAY-003`, `SCN-ZC-GATEWAY-006` |
| SEC-NET-102 | SYS.2 / SWE.1 | Implement `SEC-NET-006`..`SEC-NET-008` diagnostic access control: DoIP routing activation checks, target/session allowlists, `0x29` Authentication preferred over `0x27`, NRC `0x33`/`0x34`/`0x35`/`0x36`/`0x37` handling and standstill/voltage interlocks. | DoIP has no built-in authentication and UDS writes/actuator routines are high-risk assets. | QM / High | `REQ-BODY-SYS-014`, `REQ-ZC-GATEWAY-004`, `REQ-ZC-GATEWAY-008` | Penetration and UDS negative test | `SCN-ZC-GATEWAY-006`, `SCN-ZC-GATEWAY-004` |
| SEC-NET-103 | SYS.2 / SWE.1 | Implement `SEC-NET-009`..`SEC-NET-012` border and availability controls: mutual TLS for backend sessions, signed and anti-rollback OTA packages, consumer-VLAN isolation and token-bucket rate limits. | Protects external entry points and prevents flooding or parked wake storms. | QM / High | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017`, `REQ-BODY-SYS-019`, `REQ-BODY-SYS-030`, `PP-BODY-001` | Backend spoof, rollback and flood test | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-016` |
| SEC-NET-104 | SYS.2 / SWE.1 | Store routing rules, firewall rules and security keys in CRC-protected configuration and HSM/SHE only; reject invalid configuration by falling back to last known-good table with a DTC. | Configuration integrity prevents unauthorised rule changes and misrouting. | QM / High | `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-018`, `REQ-BODY-SYS-029` | Corrupt-config and secret-scan test | `SCN-ZC-GATEWAY-006`, `SCN-BODY-SYS-029` |
| SEC-NET-105 | SYS.2 / SWE.2 | Timestamp security events using StbM/gPTP with synchronisation status, forward them to the vehicle security event collector, and preserve tamper-evident evidence for UNECE R155 post-production monitoring. | CSMS monitoring and forensic analysis require trustworthy event ordering. | QM / Medium | `REQ-ZC-GATEWAY-005`, `REQ-ZC-GATEWAY-008`, `REQ-BODY-SYS-016` | Log-integrity and grandmaster-loss test | `SCN-ZC-GATEWAY-007`, `SCN-ZC-GATEWAY-006` |
| SEC-NET-106 | SYS.2 / SWE.1 | Ensure cybersecurity countermeasures cannot bypass ISO 26262 safety inhibits: firewall drops, authentication failures and diagnostic suspension shall never assert an actuator output directly. | Freedom from interference between QM security controls and ASIL safety functions. | ASIL B(D) *(illustrative)* / High | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`, `REQ-ZC-GATEWAY-008` | Combined safety-security FFI and HIL test | `SCN-BODY-SYS-026`, `SCN-ZC-GATEWAY-006` |

## Level Chains

### Functional / Algorithmic Chain
`CH-NET-001` traces the concrete `DoorLockCommand` / `VehicleSpeed` CAN FD signal path from BCM through `SWC-ZC-GATEWAY` to door module CAN FD and HPC SOME/IP.

| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-NET-001 | Record | Chain record for gateway signal-routing functional and algorithmic decomposition | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-020` | Bidirectional trace audit |
| SYS.1 | SYS1-NET-001 | Vehicle coordinates body, chassis and powertrain signals across heterogeneous buses without unintended actuation or loss of serviceability. | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-016` | Vehicle HIL and field test |
| SYS.2 | SYS2-NET-001 | Allocate `SWC-ZC-GATEWAY`, CAN FD/LIN/Ethernet transceivers, HSM and CRC-protected route/firewall tables to the zone controller P1/P3 partitions. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-009` | Architecture review, FFI audit |
| SWE.1 | SWE1-NET-001 | Verify E2E CRC/counter/DataID, freshness age and SecOC MAC, translate by static route mapping, and substitute safe defaults on invalid data. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-020` | SIL routing and E2E fault injection |
| SWE.3 | SWE3-NET-001 | `Net_GwRouteSignal`: bounded loop over <= 16 static const route entries *(illustrative)*, dual-inverted enable, debounce, explicit `E_OK`/`E_NOT_OK` return codes. | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009` | Unit test, design inspection |
| SWE.4 | SWE4-NET-002 | Validate dual-inverted enable, E2E/SecOC status, counter progression and age before `Rte_Write_*`; assert safe-state request and report Dem event on any failure. | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-027` | Static analysis, fault-injection unit test |

### Safety Chain (ISO 26262)
`CH-NET-002` traces the safety goal for gateway-routed signals from HARA to defensive C code.

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CH-NET-002 | Record | Chain record for ISO 26262 safety goal to code guard decomposition | ASIL B (D) *(illustrative)* / FTTI 200 ms *(illustrative)* | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-ZC-GATEWAY-003` | HARA, FTA/FMEA, HIL fault injection |
| SYS.1 | SF-NET-001 | Safety Goal: no unintended lock, latch, window or motion command caused by corrupted, stale or spoofed gateway-routed signals. | ASIL B (D) *(illustrative)* | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` | HARA review, HIL fault injection |
| SYS.2 | SF-NET-002 | TSR: within FTTI 200 ms *(illustrative)* detect E2E/SecOC failure or timeout (100 ms *(illustrative)*), block forwarding, substitute safe default and notify the independent safety monitor. | ASIL B (D) *(illustrative)* / 200 ms *(illustrative)* | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-026`, `REQ-ZC-GATEWAY-003` | HIL E2E/timeout injection, FFI audit |
| SWE.1 | SF-NET-003 | SSR: verify E2E CRC/counter/DataID, freshness age and SecOC status before any RTE write or SOME/IP publish; validate route-table CRC. | ASIL B (D) *(illustrative)* | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009` | SIL fault injection, E2E conformance |
| SWE.3 | SF-NET-004 | Module safety mechanism: static const route table, dual-inverted enable storage, debounced fault detection and safe-default substitution before forwarding. | ASIL B (D) *(illustrative)* | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-026` | Unit fault-injection test |
| SWE.4 | SF-NET-005 | Code-level guard: check enable, E2E/SecOC, counter and age before output; on error assert safe-state request and suppress snapshot commit on Dem error. | ASIL B (D) *(illustrative)* | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-027` | MISRA static analysis, unit test |

### Non-Functional / Interface Chain
`CH-NET-003` traces latency, bus-load and interface budgets from vehicle level to bounded C loops.

| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CH-NET-003 | Record | Chain record for timing, interface and resource budget decomposition | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-004`, `REQ-BODY-SYS-021` | Timing analysis, HIL measurement |
| SYS.1 | NFR-NET-001 | CAN FD to CAN FD <= 20 ms *(illustrative)*, CAN FD to SOME/IP <= 100 ms *(illustrative)*, diagnostic routing overhead <= 10 ms per direction *(illustrative)* with P2/P2* preserved. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-002`, `REQ-ZC-GATEWAY-004` | HIL latency measurement |
| SYS.2 | NFR-NET-002 | 5 ms routing task with WCET <= 2 ms *(illustrative)*, 10 ms safety monitor with WCET <= 5 ms *(illustrative)*, <= 256 KiB RAM and <= 1 MiB ROM *(illustrative)*. | `REQ-ZC-GATEWAY-001`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | Timing analysis, build report |
| SWE.1 | IF-NET-003 | E2E CRC/counter/DataID with 100 ms timeout *(illustrative)* plus SecOC MAC/freshness on authenticated PDU groups; CAN FD, LIN and SOME/IP bindings per IF-NET-001/002. | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003`, `SEC-NET-003` | E2E/SecOC fault injection, bus conformance |
| SWE.3 | SWE3-NET-001 | Bounded loop over <= 16 static const route entries *(illustrative)*, static buffers only, no dynamic allocation, explicit error codes. | `REQ-ZC-GATEWAY-003`, `REQ-ZC-GATEWAY-009` | Unit test, resource analysis |
| SWE.4 | SWE4-NET-001 | Static allocation, bounded loops, explicit initialisation, U-suffixed constants and MISRA C:2025 / CERT C compliance; clamped debounce counters. | `REQ-ZC-GATEWAY-003`, `REQ-BODY-SYS-026` | Static analysis, unit test |

### Hardware and Domain Chain
`CH-NET-004` traces OEM/domain intent through hardware elements and hardware safety/security mechanisms of the zone gateway.

| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CH-NET-004 | Record | Chain record for domain and hardware allocation of the zone gateway | `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-008` | Architecture and hardware inspection |
| DOM | DOM-NET-001 | Deny-by-default segmentation across `Z1`..`Z6` and one canonical CRC-protected communication matrix per vehicle variant. | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-029`, `REQ-ZC-GATEWAY-008` | Domain architecture review |
| SYS.1 | SYS1-NET-003 | Deterministic cross-bus routing and defined safe degradation, including receiver-side `U0140-87` when BCM frames are absent. | `REQ-BODY-SYS-022`, `REQ-DDM-DIAG-017`, `PP-BODY-001` | Vehicle network-loss injection |
| SYS.2 | SYS2-NET-004 | Six security zones, four trust boundaries and `SEC-NET-001`..`012` firewall rules mapped to gateway interfaces and timestamps. | `REQ-ZC-GATEWAY-008`, `REQ-ZC-GATEWAY-005` | Rule review, penetration test |
| HWE.1 | HWE-NET-001 | Lockstep real-time cores or independent safety island, MPU, watchdog and HSM/SHE for SecOC keys and secure boot. | `REQ-BODY-SYS-018`, `REQ-BODY-SYS-026`, `REQ-ZC-POWER-005` | Datasheet inspection, bench fault injection |
| HWE.2 | HWE-NET-002 | ISO 11898-2 CAN FD partial-networking transceivers, ISO 17987 LIN transceivers and 100/1000BASE-T1 Ethernet PHY/switch with TSN *(illustrative selection)*. | `REQ-ZC-GATEWAY-001`, `REQ-ZC-GATEWAY-006`, `REQ-BODY-SYS-004` | Bench wake/PHY link test |
| HWE.3 | HWE-NET-004 | A/B flash banks, CRC/TAM protected configuration storage, supply-voltage monitor and reset cause registers for safe fallback. | `REQ-ZC-GATEWAY-009`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | Brownout and CRC corruption test |

## Vehicle-to-Stack Context Diagram

`CH-NET-101` traces `DOM-NET-001`, `SYS1-NET-001`, `SYS2-NET-001` and `SWE4-NET-002` from vehicle intent down to the gateway routing code guard.

```mermaid
flowchart TD
    VEH["Vehicle and Driver Intent"] --> DOM["DOM: Segmented Zonal E/E and TARA Policy"]
    DOM --> SYS1["SYS.1: Cross-Bus Coordination Without Unintended Actuation"]
    SYS1 --> SYS2["SYS.2: Zone Controller P1 / P3 Allocation"]
    SYS2 --> HWE["HWE: CAN FD / LIN / Ethernet PHY, HSM, Watchdog"]
    HWE --> BSW["AUTOSAR BSW: PduR, CanIf, SecOC, Csm, Dem, Dcm"]
    BSW --> RTE["RTE / VFB and ara::com"]
    RTE --> SWC["SWC-ZC-GATEWAY"]
    SWC --> MOD["SWE.3 Module: Net_GwRouteSignal"]
    MOD --> CODE["SWE.4 Code Guards: E2E, SecOC, Dual-Inverted Enable, Safe Default"]
```

## System Architecture Diagram

`CH-NET-102` traces `SYS2-NET-001`, `SYS2-NET-002`, `SYS2-NET-004`, `IF-NET-001`..`IF-NET-004` and `HWE-NET-001`..`HWE-NET-003`: zone gateway hardware, bus segments, safe-state path and diagnostic/OTA entry.

```mermaid
flowchart LR
    TST["External Tester and OTA Master"] -->|"DoIP 13400 or OBD CAN FD"| BGW["Border Gateway and Firewall"]
    BGW --> ETH["1000BASE-T1 Backbone VLAN: SOME/IP and gPTP"]
    BGW --> TCU["Telematics and Infotainment Zone"]
    ETH --> ZGW["Zone Controller Gateway P1 / P3 + HSM"]
    ZGW --> CANFD["CAN FD Body and Safety Segments"]
    ZGW --> LIN["LIN Cluster via Commander"]
    CANFD --> BCM["BCM Signal Source"]
    CANFD --> DDM["Door Module Signal Sink"]
    LIN --> RESP["LIN Responder"]
    ZGW --> SAFE["Independent Safety Monitor and Safe-State Gate"]
    DDM --> SAFE
    ZGW --> DEM["Dem / Dcm and Security Event Collector"]
    ZGW --> HWG["HWE: Transceivers, PHY Switch, HSM, Watchdog"]
```

## Functional and Algorithmic Flow Diagram

`CH-NET-103` traces `ALG-NET-001`..`ALG-NET-006`, `SF-NET-002` and `SWE3-NET-001`: route-table lookup, E2E/SecOC and freshness gates, safe-default branch, Dem report and `U0140-87` receiver-side lost-communication handling.

```mermaid
flowchart TD
    RX["Received CAN FD or LIN or SOME/IP Signal"] --> LUT{"Static CRC Route Table Valid and Entry Found?"}
    LUT -- "No" --> SAFE["Safe Default and Safe-State Request"]
    LUT -- "Yes" --> E2E{"E2E CRC / Counter / DataID and Age < 100 ms Illustrative?"}
    E2E -- "No" --> SAFE
    E2E -- "Yes" --> MAC{"SecOC MAC and Freshness OK Where Required?"}
    MAC -- "No" --> SAFE
    MAC -- "Yes" --> FW{"Firewall Allowlist and Rate Limit OK?"}
    FW -- "No" --> DROP["SEC-NET-001 / 012: Drop and Log Security Event"]
    FW -- "Yes" --> FWD["Translate and Publish to CAN FD / LIN / SOME/IP"]
    SAFE --> DEB["Debounce and Dem_SetEventStatus PREFAILED / FAILED"]
    DEB --> LOST{"BCM Frame Age > 200 ms Illustrative?"}
    LOST -- "Yes" --> U0140["Receiver Logs U0140-87 with Snapshot and Local Safe Reaction"]
    LOST -- "No" --> HEAL["Restore Valid Frames: PASSED and Heal"]
    FWD --> DONE["End of Routing Cycle"]
```

## Interaction Sequence Diagram

`CH-NET-104` traces `ALG-NET-002`, `ALG-NET-004`, `IF-NET-004`, `SEC-NET-102`, `SWE3-NET-002` and `SWE3-NET-004`: normal gateway routing, injected E2E/SecOC fault with safe-state reaction, receiver-side `U0140-87`, and recovery.

```mermaid
sequenceDiagram
    participant BCM as BCM Signal Sender
    participant GW as SWC-ZC-GATEWAY
    participant SEC as SecOC and HSM
    participant DEM as Dem and Security Log
    participant DDM as Door Module Receiver
    participant HPC as HPC SOME/IP Client
    BCM->>GW: CAN FD DoorLockCommand with E2E and SecOC
    GW->>GW: Validate dual-inverted route enable and static table
    GW->>GW: E2E_P01Check CRC counter DataID and age
    GW->>SEC: VerifySecOCMessageAuthentic MAC and freshness
    SEC-->>GW: Authentic
    GW->>DDM: Forward translated CAN FD PDU
    GW->>HPC: Publish authorised SOME/IP event
    Note over BCM,GW: Fault injection: BCM frames stop
    GW->>DEM: Dem_SetEventStatus NET_E2E_LOST PREFAILED then FAILED
    GW->>DDM: Substitute configured safe default and safe-state request
    DDM->>DEM: Dem_SetEventStatus U0140 PREFAILED then FAILED with snapshot
    Note over DEM: U0140-87 receiver-side record, not a BCM self-fault
    BCM->>GW: Valid BCM frames restored
    GW->>GW: E2E and SecOC checks pass
    GW->>DDM: Forward valid DoorLockCommand
    GW->>DEM: Dem_SetEventStatus PASSED and heal
    DDM->>DEM: Dem_SetEventStatus U0140 PASSED
```

## SWC and Software Architecture Diagram

`CH-NET-105` traces `SWE2-NET-001`..`SWE2-NET-003` and `SEC-NET-105`: AUTOSAR Classic P1/P2/P3/P4 partitioning, RTE/VFB ports, BSW communication and security stack, and Adaptive `ara::com` publishing.

```mermaid
flowchart TD
    APP["Application SWC-ZC-GATEWAY<br/>Net_GwRouteSignal / Net_GwDiagRoute"] --> RTE["AUTOSAR RTE / VFB<br/>Sender-Receiver and Client-Server Ports"]
    RTE --> PDU["PduR: Signal and PDU Routing"]
    PDU --> CAN["CanIf / CanTp / CanSM / LinIf / LinTp"]
    PDU --> SOE["SOME/IP and SOME/IP-SD"]
    RTE --> DCM["Dcm DSL / DSD / DSP and DoIP Edge"]
    RTE --> DEM["Dem / FiM / NvM"]
    RTE --> STM["StbM and EthTSyn"]
    PDU --> E2E["E2E Protection and SecOC"]
    E2E --> CRY["Csm / CryIf / KeyM -> HSM P4"]
    CAN --> MCAL["MCAL: CAN FD / LIN / Eth / Watchdog"]
    DCM --> LOG["Security Event Collector and IDS"]
    ADAPT["Adaptive Platform P3: ara::com and Diagnostic Management"] --> SOE
```

## State Flow and State Machine

`CH-NET-106` traces `SWE3-NET-001`, `SWE3-NET-002`, `SF-NET-004` and `ALG-NET-003`: gateway routing, diagnostic session and degraded/safe-state transitions.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> ACTIVE: CRC protected route table valid
    INIT --> SAFE_DEFAULT: route table CRC invalid or enable corrupted
    ACTIVE --> ACTIVE: valid E2E and SecOC signal forwarded
    ACTIVE --> SAFE_DEFAULT: E2E or SecOC failure or timeout
    SAFE_DEFAULT --> ACTIVE: valid frames restored and debounce cleared
    ACTIVE --> DEGRADED: bus off or channel failure
    DEGRADED --> ACTIVE: CanSM recovery and valid frames
    ACTIVE --> DIAG_LOCKED: DoIP routing activation and UDS session
    DIAG_LOCKED --> DIAG_AUTH: 0x27 seed key or 0x29 authentication
    DIAG_AUTH --> OTA_SUSPENDED: 0x10 0x02 and 0x85 02
    OTA_SUSPENDED --> DIAG_LOCKED: 0x85 01 and 0x28 01 restored
    OTA_SUSPENDED --> SAFE_DEFAULT: power loss or MAC failure
    DIAG_AUTH --> ACTIVE: S3Server expiry or default session
```

## Module Design and Code-Level Design

`CH-NET-107` traces `SWE3-NET-001`..`SWE3-NET-004` and `SWE4-NET-001`..`SWE4-NET-004` to the concrete gateway signal-routing implementation below.

**SWE.3 module contract (`Net_GwRouteSignal`):**
- Runnable period: 5 ms fast routing task *(illustrative)*; WCET <= 2 ms *(illustrative)*; RAM <= 1 KiB *(illustrative)*; no dynamic allocation; bounded loop over `NET_GW_ROUTE_MAX_U8 = 16U` route entries *(illustrative)*.
- Input ports: `Rte_Read_GwSrcPduId`, `Rte_Read_GwValue`, `Rte_Read_GwE2EState`, `Rte_Read_GwSecOCState`, `Rte_Read_GwCounter`, `Rte_Read_GwFrameAge_ms` *(illustrative port names)*; full E2E Profile 1/2+ check and SecOC MAC/freshness verification are provided by AUTOSAR BSW libraries (`E2E_P01Check`, `SecOC_VerifyStatus`) and passed in as status.
- Output ports: `Rte_Write_GwOutValue`, `Rte_Write_NetGwSafeStateReq`, `Dem_SetEventStatus(DEM_EVENT_ID_NET_E2E_LOST, ...)` *(illustrative event ID)*.
- Internal static data: `s_aRouteTable[16]` const with CRC/version checked at initialisation, dual-inverted `s_u8_RouteEnable`/`s_u8_RouteEnableInv` (`0xAA`/`0x55` *(illustrative)*), `s_u8_FaultDebounce` clamped to 5U *(illustrative)*, `s_u8_LastCounter`.
- Error handling and return codes: `E_OK` on validated forwarding, `E_NOT_OK` on invalid table enable, unknown source, E2E/SecOC/age failure or Dem/RTE error; on any error keep safe-state request asserted, substitute `u8_DefaultValue` from the last known-good table, and report `DEM_EVENT_STATUS_PREFAILED`/`FAILED`.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C, illustrative; traces `SWE4-NET-001`, `SWE4-NET-002`, `SWE4-NET-003`, `SF-NET-005`):**
```c
/* Static allocation only; no malloc; bounded loops; explicit initialization */
#include "Dem.h"
#include "Rte_Gw.h"
#include "SecOC.h"

#define NET_GW_ROUTE_MAX_U8      (16U)
#define NET_GW_TIMEOUT_MS_U16    (100U)
#define NET_GW_DEBOUNCE_MAX_U8   (5U)
#define NET_GW_ENABLE_OK_U8      (0xAAU)
#define NET_GW_ENABLE_INV_U8     (0x55U)
#define NET_GW_STATUS_OK_U8      (0U)

typedef struct
{
    uint16 u16_SrcId;
    uint16 u16_DstId;
    uint8  u8_DataId;
    uint8  u8_DefaultValue;
    uint8  u8_SecRequired;
} Net_GwRouteCfgType;

/* Remaining entries are zero-initialized and therefore never match an active source */
static const Net_GwRouteCfgType s_aRouteTable[NET_GW_ROUTE_MAX_U8] =
{
    { 0x0101U, 0x2201U, 0x11U, 0x00U, 1U },
    { 0x0102U, 0x2202U, 0x12U, 0x00U, 0U },
    { 0x0103U, 0x3201U, 0x13U, 0x00U, 1U }
};

static uint8 s_u8_RouteEnable = NET_GW_ENABLE_OK_U8;
static uint8 s_u8_RouteEnableInv = NET_GW_ENABLE_INV_U8;
static uint8 s_u8_FaultDebounce = 0U;
static uint8 s_u8_LastCounter = 0xFFU;

static uint8 Net_GwProtectionOk(uint8 u8_E2EState,
                                uint8 u8_SecOCState,
                                uint8 u8_Counter,
                                uint16 u16_Age_ms,
                                uint8 u8_SecRequired)
{
    uint8 u8_Ok = 0U;

    if ((u8_E2EState == NET_GW_STATUS_OK_U8) &&
        (u16_Age_ms < NET_GW_TIMEOUT_MS_U16) &&
        (u8_Counter != s_u8_LastCounter))
    {
        if ((u8_SecRequired == 0U) || (u8_SecOCState == NET_GW_STATUS_OK_U8))
        {
            u8_Ok = 1U;
        }
    }
    return u8_Ok;
}

Std_ReturnType Net_GwRouteSignal(uint16 u16_SrcPduId,
                                 uint8 u8_Value,
                                 uint8 u8_E2EState,
                                 uint8 u8_SecOCState,
                                 uint8 u8_Counter,
                                 uint16 u16_Age_ms)
{
    Std_ReturnType e_Ret = E_NOT_OK;
    uint8 u8_Idx = 0U;
    uint8 u8_Found = 0U;
    uint8 u8_TableOk = 0U;
    uint8 u8_Fault = 1U;
    uint8 u8_OutValue = 0U;
    uint16 u16_DstPduId = 0U;
    Dem_EventStatusType e_EventStatus = DEM_EVENT_STATUS_PREFAILED;

    if ((s_u8_RouteEnable == NET_GW_ENABLE_OK_U8) &&
        (s_u8_RouteEnableInv == NET_GW_ENABLE_INV_U8))
    {
        u8_TableOk = 1U;
    }

    for (u8_Idx = 0U; u8_Idx < NET_GW_ROUTE_MAX_U8; u8_Idx++)
    {
        if ((u8_TableOk == 1U) && (u8_Found == 0U) &&
            (s_aRouteTable[u8_Idx].u16_SrcId == u16_SrcPduId))
        {
            u16_DstPduId = s_aRouteTable[u8_Idx].u16_DstPduId;
            u8_Found = 1U;
            if (Net_GwProtectionOk(u8_E2EState, u8_SecOCState, u8_Counter,
                                   u16_Age_ms, s_aRouteTable[u8_Idx].u8_SecRequired) == 1U)
            {
                u8_OutValue = u8_Value;
                s_u8_LastCounter = u8_Counter;
                u8_Fault = 0U;
            }
            else
            {
                u8_OutValue = s_aRouteTable[u8_Idx].u8_DefaultValue;
            }
        }
    }

    if (u8_Fault == 0U)
    {
        if (s_u8_FaultDebounce > 0U)
        {
            s_u8_FaultDebounce--;
        }
        e_EventStatus = DEM_EVENT_STATUS_PASSED;
        (void)Dem_SetEventStatus(DEM_EVENT_ID_NET_E2E_LOST, e_EventStatus);
        (void)Rte_Write_GwOutValue(u16_DstPduId, u8_OutValue);
        (void)Rte_Write_NetGwSafeStateReq(0U);
        e_Ret = E_OK;
    }
    else
    {
        if (s_u8_FaultDebounce < NET_GW_DEBOUNCE_MAX_U8)
        {
            s_u8_FaultDebounce++;
        }
        if (s_u8_FaultDebounce >= NET_GW_DEBOUNCE_MAX_U8)
        {
            e_EventStatus = DEM_EVENT_STATUS_FAILED;
        }
        (void)Dem_SetEventStatus(DEM_EVENT_ID_NET_E2E_LOST, e_EventStatus);
        (void)Rte_Write_NetGwSafeStateReq(1U);
        e_Ret = E_NOT_OK;
    }

    return e_Ret;
}
```
Note: `u8_DataId` is carried in `s_aRouteTable` for the BSW E2E configuration binding; the code-level guard consumes the BSW-produced E2E/SecOC status (`REQ-ZC-GATEWAY-003`, `SWE4-NET-002`). Counter wrap-around window and freshness resynchronisation are configured in the BSW E2E/SecOC profile, not hardcoded in this application unit *(assumption)*.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ASPICE 4.1 SYS.1-SYS.5, SWE.1-SWE.6, HWE.1-HWE.4; ISO 26262 HARA -> Safety Goal -> TSR -> SSR -> module mechanism -> code guard; MISRA C:2025 static allocation and bounded-loop practices | [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ASPICE 4.1](https://www.automotivespice.com/) | Standard / (assumption) for ASIL and code pattern |
| CAN FD up to 64 byte payload, ISO 11898-1:2024 and ISO 11898-2:2026; LIN ISO 17987 up to 20 kbit/s and 8 byte frames; 100/1000BASE-T1 and AUTOSAR SOME/IP R25-11 | [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), [ISO 11898-2:2026](https://www.iso.org/standard/90697.html), [ISO 17987-1:2025](https://www.iso.org/standard/85125.html), [AUTOSAR SOME/IP R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) | Standard / Verified |
| AUTOSAR SecOC provides MAC and freshness protection; in R25-11 SecOC requirements moved to the Foundation standard; E2E is separate and detects random faults | [AUTOSAR CP TR Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) | Standard / Verified |
| ITU-T X.1381 recommends bus/VLAN segmentation and firewall gateways; CAN is broadcast and DoIP has no built-in authentication or encryption | [ITU-T X.1381 (03/2023) PDF](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) | Standard / Verified |
| ISO/SAE 21434 TARA lifecycle and UNECE R155 CSMS type-approval frame; security and safety FFI must be preserved | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UNECE R155 PDF](https://unece.org/sites/default/files/2021-03/R155e.pdf) | Standard / Verified |
| `U0140` is a generic receiver-side "Lost Communication With Body Control Module" DTC, not a BCM self-fault; `U0140-87` uses FTB 0x87; AUTOSAR Dem separates SAE J2012_4 and UDS formats | [OBD-Codes U0140](https://www.obd-codes.com/u0140), [AUTOSAR CP SWS Dem R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) | Verified (repo) / Reference (secondary) |
| DoIP ISO 13400-2:2025 on TCP/UDP 13400 with optional TLS 3496; UDS ISO 14229-1:2026; P2 50 ms, P2* 5000 ms, S3Server 5000 ms defaults; `0x27` weakness and `0x29` Authentication with NRC 0x34 | [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html), [ACM Formal Security Analysis](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) | Standard / Verified / Peer-reviewed |
| Gateway capabilities include protocol translation, routing, diagnostic routing, firewall and message mirroring; routing/switching hardware offload supports deterministic latency | [NXP Automotive Gateway white paper](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf), [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md) | Vendor claim / Verified (repo) |
| ASIL B (inheriting up to D), FTTI 200 ms, 100 ms timeout, 5 ms/10 ms tasks, <= 2 ms/5 ms WCET, <= 16 route entries, <= 60 percent bus load, 20 mA parked target, 0xAA/0x55 dual-inverted enable, 5-step debounce, 5 km/h standstill | [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), [Zone controller level chain](../../ecus/zone-controller/level-chain.md), [Network security zones](network-security-zones.md) | (illustrative) / (assumption) |

## References

1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26, Standard (repo baseline).
2. Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26, Standard (repo baseline).
3. [Reality-check report](../../docs/reality-check/REALITY_CHECK_REPORT.md) and [SOURCES.md](../../docs/reality-check/SOURCES.md) - accessed 2026-12-25, Verified source register.
4. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25, Standard.
5. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) - accessed 2026-12-25, Standard.
6. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25, Standard.
7. [UNECE Regulation No. 155 - Cyber security and cyber security management system](https://unece.org/sites/default/files/2021-03/R155e.pdf) - accessed 2026-12-25, Standard.
8. [ISO 11898-1:2024 - CAN data link layer and physical coding sublayer](https://www.iso.org/standard/86384.html) - accessed 2026-12-25, Standard.
9. [ISO 11898-2:2026 - CAN high-speed physical medium attachment](https://www.iso.org/standard/90697.html) - accessed 2026-12-25, Standard.
10. [ISO 17987-1:2025 - Local Interconnect Network (LIN)](https://www.iso.org/standard/85125.html) - accessed 2026-12-25, Standard.
11. [AUTOSAR FO SOME/IP Protocol Specification R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25, Standard.
12. [AUTOSAR CP TR Release Overview R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf) - accessed 2026-12-25, Standard.
13. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25, Standard.
14. [AUTOSAR CP SWS Diagnostic Event Manager R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25, Standard.
15. [ITU-T X.1381 (03/2023) - Security guidelines for Ethernet-based in-vehicle networks](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&lang=e&type=items) - accessed 2026-12-25, Standard.
16. [ISO 14229-1:2026 - Unified diagnostic services - Application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25, Standard.
17. [ISO 13400-2:2025 - Diagnostic communication over Internet Protocol](https://www.iso.org/standard/13400-2) - accessed 2026-12-25, Standard.
18. [py-uds Time Parameters](https://uds.readthedocs.io/en/stable/pages/knowledge_base/time_parameters.html) - accessed 2026-12-25, Verified documentation.
19. [ACM - Formal Security Analysis of Vehicle Diagnostic Protocols](https://dl.acm.org/doi/fullHtml/10.1145/3600160.3600184) - accessed 2026-12-25, Peer-reviewed analysis.
20. [OBD-Codes - U0140 Lost Communication With Body Control Module](https://www.obd-codes.com/u0140) - accessed 2026-12-25, Reference (secondary).
21. [NXP - Automotive Gateway for the Secure Connected Car (white paper)](https://www.nxp.com/docs/en/white-paper/AUTOGWDEVWPUS.pdf) - accessed 2026-12-25, Vendor white paper.
22. Repository baseline: [Gateways and networks](../01-vehicle-ee-architecture/gateways-and-networks.md), [Diagnostics platform](../03-platform/diagnostics/README.md), [Body diagnostics](../02-domains/body/07-diagnostics/README.md), [SWC-ZC-GATEWAY](../../ecus/zone-controller/swcs/SWC-ZC-GATEWAY.md), [Zone controller level chain](../../ecus/zone-controller/level-chain.md), [Network security zones](network-security-zones.md), [Diagnostics over network](diagnostics-over-network.md) - accessed 2026-12-26, Verified repo sources.
