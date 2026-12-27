# ECU-NW-CGW Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-CGW-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-CGW-001` | Deterministic wake, boot and route-table activation | Wake source, `ZCU-*`, `ECU-NW-CGW`, `ECU-NW-TSYNC` | Authenticated door/PEPS wake or scheduled timer *(assumption)* | Partial-network wake attribution → eFuse rails stable → CRC check of route table and GCL → gPTP convergence → `SOME/IP-SD` offers | All four zones heartbeating, grandmaster elected, signed table active | `UC-NW-001`, `NFR-SDV-003` |
| `UC-CGW-002` | Signal-to-service and service-to-signal translation | CP zone SWC, `SWC-NW-S2S-TRANS`, AP HPC service | ISignal-PDU reception or SOME/IP event | E2E/SecOC check → COM-based transformer → SOME/IP serializer or reverse → E2E CRC/MAC recompute → PduR route | AP consumer sees valid event; CP actuator sees valid PDU | `UC-NW-003`, `REQ-NW-FR-002`, `REQ-NW-IF-003` |
| `UC-CGW-003` | Deterministic TSN forwarding and FRER failover | `SWC-NW-CGW-TSN`, `ECU-NW-SW`, talkers/listeners | Periodic class-A window or ring A link loss | gPTP timebase → Qbv GCL gate window → Qci per-stream policer → 802.1CB replication over rings A/B → elimination at listener | Bounded latency preserved on single-plane loss | `UC-NW-004`, `REQ-NW-FR-003` |
| `UC-CGW-004` | gPTP timebase distribution and holdover | `ECU-NW-TSYNC`, `SWC-NW-CGW-TSN`, `HPC-ADAS` | GNSS 1PPS valid or lost | BMCA / hot-standby selection → `Sync`/`Follow_Up`/`Announce` → `StbM` distribution → holdover → sync-status flag | Fusion receives valid timebase or rejects stamped frames | `UC-NW-005`, `REQ-NW-IF-004` |
| `UC-CGW-005` | Zone failure detection, isolation and degraded recovery | `ZCU-*`, `SWC-NW-CGW-FW`, `ECU-SY-SAFE` | E2E check failure, heartbeat miss or bus-off | 3-miss / 60 ms debounce *(illustrative)* → trunk isolation → safe-default substitution → bounded restart → state resync | Comfort shed in corner; safety loops retained locally | `UC-NW-006`, `ALG-SDV-002` |
| `UC-CGW-006` | Trust-zone segmentation and intrusion mitigation | `SWC-NW-CGW-FW`, `ECU-NW-FW`, IDS mirror | Inter-zone frame, SOME/IP-SD offer or DoIP activation | VLAN / CAN ID / service ID / address allowlist → MACsec/SecOC verify → token bucket → deny-by-default → security-event log | Unauthorised traffic dropped without actuation | `UC-NW-008`, `REQ-NW-SEC-001` |
| `UC-CGW-007` | DoIP/UDS diagnostic routing and authenticated writes | Workshop tester, `SWC-NW-DOIP-ROUTER`, target ECU | OBD activation line and UDP discovery | Vehicle announcement → TCP 13400 or TLS 3496 *(assumption)* → routing activation `0x0005` → `0x29` Authentication → UDS translation to UDSonCAN/UDSonLIN | Target response with P2/P2* preserved | `UC-NW-010`, `REQ-NW-DIAG-002` |
| `UC-CGW-008` | OTA campaign staging through gateway | `HPC-CENTRAL`, `ECU-SY-UCM`, `ZCU-*`, `SWC-NW-DOIP-ROUTER` | Signed campaign manifest | Inactive A/B slot staging → `0x10 0x02`, `0x28`, `0x85 02` forwarding → CRC + signature check → `0x85 01`/`0x28 01` restore | Updated slot active or last-known-good retained | `UC-NW-011`, `NFR-SDV-004` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-FR-001` | `ECU-NW-CGW` shall route CAN FD, LIN and Ethernet PDUs between four zone uplinks and `HPC-CENTRAL` according to a CRC-protected static route table. | Central gateway responsibility without dynamic black-box forwarding | ASIL-D *(illustrative)* / P1 | `REQ-NW-FR-001`, `REQ-NW-CFG-003` | `ITP-CGW-001` route-matrix conformance |
| `REQ-CGW-FR-002` | The Translation SWC shall convert CP signal-based ISignal-PDUs to SOME/IP serialized events and SOME/IP events to CP signals using PortInterfaces, COM-based transformer and SOME/IP serializer. | AP restricts communication to service-oriented paradigm; AUTOSAR CP R24-11 §6.16 | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-FR-002`, `REQ-NW-IF-003` | `STS_S2S_00001` integration test; wire capture |
| `REQ-CGW-FR-003` | Where `safeTranslation` or `secureTranslation` is configured, the Translation SWC shall terminate and recompute E2E CRC/SecOC MAC on the translated uint8 payload representation and keep both ends of a mapped pair in one SWC. | Byte-order and layout change invalidates original CRC/MAC; [TPS_SYST_03044] | ASIL-D *(illustrative)* / P1 | AUTOSAR CP R24-11 TPS §6.16.5 | `UTP-CGW-001` CRC/MAC recompute test |
| `REQ-CGW-FR-004` | The gateway shall support optional IEEE 1722 ACF_CAN / ACF_CAN_BRIEF / ACF_LIN tunneling (TSCF/NTSCF) for inter-zone bus-frame encapsulation when variant configuration enables it. | Low-latency field-bus tunneling alternative to S2S | QM / ASIL-B *(assumption)* / P3 | `REQ-NW-IF-003`; AUTOSAR CP R24-11 `IEEE1722Tp` | Bench ACF stream conformance |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-PERF-001` | PFE fast-path forwarding shall sustain up to 3 Gbps at 64-byte frames across three 2.5 Gbps Ethernet MACs; lane-aggregated gateway load <= 60 % *(assumption)*. | Sourced silicon ceiling; headroom for burst traffic | ASIL-B *(illustrative)* / P2 | S32G3 PFE2 data sheet, accessed 2026-12-26 | `STP-CGW-001` RFC-2544-like load test |
| `REQ-CGW-PERF-002` | S2S translation end-to-end latency from rim PDU to SOME/IP event shall be <= 10 ms *(illustrative)* with GCL cycle <= 1 ms *(assumption)*. | Bounded latency for zone supervision and control | ASIL-B(D) *(illustrative)* / P1 | `NFR-SDV-002`, `REQ-NW-PERF-001` | `ITP-CGW-001` timestamped HIL |
| `REQ-CGW-PERF-003` | DoIP/UDS routing shall add <= 10 ms overhead per direction while preserving ISO 14229-2 P2/P2* timing *(illustrative)*. | Workshop and OTA timeout budgets | ASIL-B *(illustrative)* / P2 | `REQ-NW-PERF-004`, `REQ-NW-DIAG-002` | `STP-CGW-002` DoIP-to-UDSonCAN timing |
| `REQ-CGW-PERF-004` | gPTP timebase distribution to `StbM` shall meet <= 1 us accuracy over <= 7 hops *(illustrative)* with holdover <= 30 s on 1PPS loss *(illustrative)*. | Fusion timestamp coherence; IEEE 802.1AS-2025 | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004` | `STP-CGW-002` gPTP calibration |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-SF-001` | No single `ECU-NW-CGW` fault shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; these remain on G1/G4 local safety islands. | Gateway is supervision path only | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-CGW-003` |
| `REQ-CGW-SF-002` | On E2E CRC/counter/DataID failure, timeout or route-table CRC mismatch, the affected PDU shall be discarded and a safe default published; invalid PDUs shall never be forwarded. | Fail-silent on transport corruption | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-002`, `REQ-NW-CFG-003` | `UTP-CGW-001` fault injection |
| `REQ-CGW-SF-003` | Gateway-mediated supervision FTTI shall be <= 20 ms *(illustrative)* with 3-frame / 60 ms heartbeat debounce *(illustrative)* before channel isolation. | Bounded detection-to-safe-state | ASIL-D *(illustrative)* / P1 | `REQ-NW-PERF-003`, `SF-SDV-002` | `STP-CGW-001` HIL fault injection |
| `REQ-CGW-SF-004` | Safety-related route/sync state shall be stored dual-inverted with independent CRC and monitored by the lockstep real-time core, with freedom from interference against QM partitions. | ISO 26262 Part 6 Annex D/E practice; XRDC isolation | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-CGW-003` MC/DC + lockstep injection |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-SEC-001` | Backbone Ethernet streams shall be protected by MACsec where supported; legacy CAN FD PDU groups shall carry SecOC freshness/MAC; gateway shall enforce deny-by-default VLAN, CAN ID, service-ID and logical-address allowlists. | ISO/SAE 21434 TARA; UN R155 critical-element rule for gateways | SEC / P1 | `REQ-NW-SEC-001`, `REQ-NW-SEC-002` | `STP-CGW-002` policy fuzz |
| `REQ-CGW-SEC-002` | External DoIP sessions shall activate only over the configured physical activation line, accept a configured `DoIPTesterSA`, and use TLS on the secured port *(assumption: TCP 3496)* for authenticated write/flash paths. | ISO 13400-2:2025 §7.3.2.3 and §10; AUTOSAR `SWS_DoIP_00101`..`00113` | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-DIAG-001` | DoIP conformance capture |
| `REQ-CGW-SEC-003` | Write, actuator and flash UDS services shall require `0x29` Authentication (preferred over `0x27`), standstill < 5 km/h *(illustrative)* and voltage checks; security events shall be logged without fabricating target-ECU DTCs. | ISO 14229-1:2026; UN R155/R156 | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-DIAG-003` | `STP-CGW-002` auth bypass test |
| `REQ-CGW-SEC-004` | Ingress floods, malformed SOME/IP-SD offers and DoIP activation storms shall be rate-limited by token bucket *(illustrative: 100 frames/s, burst 20)* and mirrored to the IDS; fail-closed with safety allowlist preserved. | Availability and intrusion mitigation | SEC / P2 | `REQ-NW-SEC-001`, `SEC-SDV-002` | `ITP-CGW-002` load + IDS log |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-DIAG-001` | `ECU-NW-CGW` shall implement mandatory ISO 13400-2:2025 gateway functions: IP assignment, vehicle announcement/discovery, basic status, connection establishment/maintenance, data routing and error handling. | Normative DoIP gateway baseline | ASIL-B *(illustrative)* / P1 | ISO 13400-2:2025, `REQ-NW-DIAG-001` | DoIP conformance suite |
| `REQ-CGW-DIAG-002` | The gateway shall map DoIP/UDSonIP to UDSonCAN (ISO 15765-2) and UDSonLIN via logical-address mapping and support `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`. | Workshop coverage across mixed buses | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-002`, `IF-NET-005` | `STP-CGW-002` UDS service sweep |
| `REQ-CGW-DIAG-003` | Proxy paths shall not generate target-ECU DTCs; receiving nodes log their own network-loss DTC such as `U0140-87` (FTB 0x87 *(illustrative OEM mapping)*), while `ECU-NW-CGW` logs only its own route/E2E/sync DFCs. | Prevent misattributed fault isolation | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-003` | DTC propagation HIL |
| `REQ-CGW-DIAG-004` | During OTA programming the gateway shall forward `0x10 0x02`, `0x28` and `0x85 02` and guarantee `0x85 01` / `0x28 01` restoration on session end or timeout <= 5 s *(illustrative)*. | UN R156 safe update and recovery | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | OTA abort/rollback test |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-CFG-001` | The gateway shall select one signed variant configuration for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the A/B active slot. | Variant portability | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-001`, `VAR-CEV-001` | `ATP-CGW-001` variant matrix |
| `REQ-CGW-CFG-002` | Qbv GCL, Qci policer and FRER stream-identification tables shall be CRC-protected and generated from measured traffic bursts; invalid schedules shall be rejected and last-known-good retained. | Production TSN field lesson: synthetic burst models cause backbone failure | ASIL-B *(illustrative)* / P1 | `REQ-NW-CFG-002`, web-evidence §2.3 | `UTP-CGW-002` invalid schedule test |
| `REQ-CGW-CFG-003` | Static route table (<= 4096 entries *(illustrative)*) shall carry CRC and signature, support signed update and last-known-good fallback, and inhibit forwarding on CRC mismatch. | Fail-closed routing | ASIL-D *(illustrative)* / P1 | `REQ-NW-CFG-003` | `UTP-CGW-001` corrupt table test |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `DoorLockCommand` (100 ms timeout *(illustrative)*), `ZoneHeartbeat` and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID, plus SecOC MAC where classified. | Integrity and freshness on safety-relevant PDUs | ASIL-D *(illustrative)* / P1 | `REQ-NW-IF-001`, `IF-SDV-001` | `UTP-CGW-001` E2E profile check |
| `REQ-CGW-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation; control path uses `BswM` and ServiceDiscovery with `controlPnc` gating offer/subscribe by partial-network clusters. | AUTOSAR CP R24-11 §6.16.3 and SOME/IP protocol | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-002` | SOME/IP-SD conformance |
| `REQ-CGW-IF-003` | `StbM` time base, `syncStatus` flag and `TimeBaseIndication` shall be distributed to AP `ara::com` and CP COM consumers; invalid `syncStatus` shall cause consumers to reject time-stamped fusion frames. | Time integrity for sensor fusion | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, `IF-SDV-004` | `ITP-CGW-002` sync-flag injection |
| `REQ-CGW-IF-004` | CAN FD channels shall operate up to 5 Mbit/s per LLCE2 capability with <= 2 Mbit/s body-bus operating rate *(assumption)*; LIN channels per ISO 17987; Ethernet 100/1000BASE-T1 per IEEE 802.3bw/bp. | Physical interface envelope | QM / P2 | S32G3 data sheet; `REQ-NW-IF-001` | `STP-CGW-003` bus load test |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-CGW-ENV-001` | Hardware shall meet UN R10 EMC, ISO 16750 environmental/electrical loads and LV 124 component requirements *(variant-specific test plan pending)*. | Regulatory and OEM qualification | ASIL-D *(illustrative)* / P1 | `REQ-NW-ENV-001`, `REQ-NW-ENV-003` | `STP-CGW-003` EMC/LV 124 |
| `REQ-CGW-ENV-002` | Junction temperature shall stay <= 125 °C at ambient up to 105 °C under peak gateway load *(illustrative envelope; silicon limit sourced)*; thermal derate shall shed non-safety trunks first. | Sourced silicon limit; protect safety trunks | ASIL-B *(illustrative)* / P1 | S32G3 data sheet; `REQ-NW-ENV-002` | `STP-CGW-003` thermal chamber |
| `REQ-CGW-ENV-003` | Safety and consumer trunks shall be physically and logically separated; sleep quiescent current <= 5 mA *(illustrative)* and cold-crank recovery from 6 V *(illustrative)* without corrupting route table. | FFI and standby drain | ASIL-D *(illustrative)* / P2 | `REQ-NW-ENV-003`, `REQ-NW-ENV-004` | `STP-CGW-003` power cycling |

### 2.3 Hardware block architecture (HWE)

```mermaid
flowchart LR
  subgraph RIM["Rim and zone interfaces"]
    CAN["16 CAN FD channels LLCE2 plus 4 FlexCAN"]
    LIN["4 LINFlexD channels"]
    T1["1000BASE-T1 and 100BASE-T1 PHYs"]
  end
  subgraph SOC["Gateway SoC S32G3 class"]
    M7["Cortex-M7 lockstep real-time safety partition"]
    A53["Cortex-A53 application cluster AP and CP-control"]
    LLCE["LLCE2 transport offload and global timestamp"]
    PFE["PFE2 3 Gbps at 64 B stateful firewall and TSN"]
    HSE["HSE_H secure boot crypto and key store"]
    XRDC["XRDC 16 isolation domains"]
    SRAM["20 MB ECC system SRAM dual-inverted safety state"]
  end
  subgraph EXT["External planes"]
    RINGA["Backbone ring A 1000BASE-T1"]
    RINGB["Backbone ring B 1000BASE-T1"]
    SAFE["ECU-SY-SAFE independent safety gate"]
    DIAG["OBD activation line and DoIP"]
  end
  CAN --> LLCE
  LIN --> LLCE
  LLCE --> M7
  M7 --> XRDC
  A53 --> XRDC
  XRDC --> SRAM
  HSE --> M7
  HSE --> A53
  M7 --> PFE
  A53 --> PFE
  PFE --> T1
  T1 --> RINGA
  T1 --> RINGB
  M7 -->|"Supervision and sync-validity only"| SAFE
  DIAG --> PFE
```

Traces `HWE-NW-001`, `REQ-CGW-SF-004`, `REQ-CGW-ENV-002`.

---
