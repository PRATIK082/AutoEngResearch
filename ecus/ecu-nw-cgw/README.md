# ECU-NW-CGW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

# ECU-NW-CGW — Central Gateway / Ethernet Backbone Switch: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-CGW` (USER-55, [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §8, domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`)  
**Research date / access date:** 2026-12-26  

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-CGW` is the central protocol and service translation gateway of the SDV backbone. It sits at the boundary between **signal-based Classic Platform zones** (`ZCU-FL/FR/RL/RR`, `ECU-ZC-REF`, rim CAN FD/LIN devices) and **service-oriented Adaptive Platform compute** (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`), and simultaneously acts as the **Ethernet backbone switch and diagnostic routing authority** for the vehicle. Its governing architectural rule is *determinism before consolidation*: `ECU-NW-CGW` transports supervision, time, translation and diagnostics, but is **never the sole execution path for a time-critical actuator loop** ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-S2S-TRANS` | Signal-to-Service (S2S) Translation & PDU Routing | AUTOSAR CP R24-11 Translation SWC, SOME/IP + SD, IEEE 1722 ACF, AUTOSAR E2E | ASIL-B(D) / SecOC + E2E |
| `SWC-NW-CGW-TSN` | TSN / GCL & gPTP Timebase Manager | IEEE 802.1AS-2025, 802.1DG-2025, 802.1Qbv/Qci/Qbu, 802.1CB FRER, AUTOSAR StbM | ASIL-D timebase distribution *(assumption)* |
| `SWC-NW-CGW-FW` | Firewall / SecOC Policy Engine | IEEE 802.1AE MACsec, AUTOSAR SecOC, ISO/SAE 21434, UN R155 | ASIL-B / SEC |
| `SWC-NW-DOIP-ROUTER` | DoIP / UDS Diagnostic Routing & Auth Gate | ISO 13400-2:2025, ISO 14229-1/-2/-5, ISO 15765-2, UDS `0x29` | ASIL-B / SEC |

Operating principle: on authenticated wake (`UC-CGW-001`, traced to `UC-NW-001`), the gateway attributes the wake source, activates the two TSN backbone planes and requests grandmaster convergence from `ECU-NW-TSYNC`. Once the `StbM` time base is valid and all four `ZoneHeartbeat` streams pass E2E checks, the gateway loads its CRC-protected static route table, enables 802.1Qbv gate control lists (GCLs) and opens `SOME/IP-SD` offers on the authorised service VLANs. During running, `SWC-NW-S2S-TRANS` converts incoming CAN FD/LIN ISignal-PDUs into SOME/IP serialized events (and reverse), recomputing E2E CRC/MAC after the byte-layout change as required by AUTOSAR CP R24-11 §6.16.5. `SWC-NW-CGW-TSN` distributes the gPTP timebase and enforces bounded-latency windows; `SWC-NW-CGW-FW` applies deny-by-default stream/service/address allowlists with MACsec/SecOC verification; `SWC-NW-DOIP-ROUTER` is the sole external diagnostic entry, gating `0x29` Authentication and UDS forwarding. On zone loss, route-CRC failure or timebase invalidation, the gateway fails silent on affected trunks and publishes a sync/route-validity flag; G1/G4 safety islands retain braking, steering, restraint, HV contactor and propulsion inhibition locally.

```mermaid
flowchart LR
  VEH["Vehicle intent and OEM feature policy"]
  ZCU["ZCU-FL FR RL RR signal based Classic zones"]
  EDGE["G1 G4 safety islands brake steering HV"]
  CGW["ECU-NW-CGW central gateway"]
  HPC["HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
  DIAG["Workshop tester DoIP"]
  VEH --> ZCU
  ZCU -->|"CAN FD and LIN rim PDUs"| CGW
  CGW -->|"SOME-IP events and DoIP"| HPC
  CGW -->|"Supervision only not actuator loop"| EDGE
  DIAG -->|"ISO 13400-2 activation line"| CGW
  HPC -->|"SOME-IP SD offers"| CGW
  CGW -->|"Translated PDUs and sync status"| ZCU
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-001`, `UC-NW-003`, `UC-NW-010`, `REQ-NW-FR-002`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-CGW` resolves to **G3 + G4 (`SHARED`)** with a G1/G5 boundary: transport orchestration is centralised, while safety-critical actuation stays on local islands and legacy black-box ECUs interwork only through the secured gateway.

| Gate | Criterion | Application to `ECU-NW-CGW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Gateway does not close brake/steer/HV loops; it forwards supervision and sync-validity flags to G1/G4 islands. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; `ECU-NW-CGW` aggregates zone uplinks, not rim drivers. |
| `G3` | Cross-zone fusion, orchestration, OTA campaign, service discovery | **Primary.** S2S translation, TSN plane management, DoIP/UDS routing and PDU firewall execute here on `HPC-CENTRAL`. |
| `G4` | Safety redundancy / variant portability | **Shared.** Route-CRC fail-closed, dual-inverted safety state, independent `ECU-SY-SAFE` safe-state gate and ring A/B FRER failover. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy ECU traffic is integrated through authenticated, allowlisted translation; no algorithm re-hosting. |

```mermaid
flowchart TD
  START["New function or transport path"]
  G1{"ASIL-D actuator loop with FTTI under 20 ms"}
  G2{"High channel count regional rim I-O"}
  G3{"Cross-zone or CP to AP service translation"}
  G4{"Redundancy or OEM variant portability"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU"]
  CGW["G3 plus G4 host on ECU-NW-CGW SHARED"]
  SEC["Integrate via secured CGW allowlist"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| CGW
  G3 -->|"No"| G5
  G5 -->|"Yes"| SEC
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` (central vehicle orchestration computer) | Catalogue §8; placement G3 + G4 (`SHARED`) |
| SoC class | Vehicle network processor with lockstep real-time cores, application cluster, hardware security subsystem, and packet/LLCE acceleration; catalogue representative `S32G3` | S32G3 data sheet Rev. 4 (2025-09-29): up to 4× Cortex-M7 lockstep complexes, up to 8× Cortex-A53, 20 MB ECC SRAM, HSE_H, XRDC 16 domains, LLCE2 16 CAN FD + 4 LIN, PFE2 3× 2.5 Gbps MAC with **3 Gbps @ 64-byte** forwarding; [datasheet](https://www.nxp.com/docs/en/data-sheet/S32G3.pdf), accessed 2026-12-26 *(illustrative silicon selection)* |
| OS / stack | AUTOSAR CP R24-11 on real-time partition (COM/PduR, CanSM/LinSM, SecOC, E2E Transformer, SOME/IP Serializer, DoIP, Dcm/Dem, StbM, IEEE1722Tp optional); AUTOSAR AP R24-11 `ara::com` peer on `HPC-CENTRAL` for SOME/IP-SD and service control | AUTOSAR CP/AP R24-11, accessed 2026-12-26 |
| Bus / PHY | 3× PFE 2.5 Gbps SGMII + 1× 1 Gbps GMAC with 802.1Qbv/Qbu; 1000BASE-T1 / 100BASE-T1 zone uplinks, dual ring A/B; CAN FD up to 5 Mbit/s per LLCE2 channel, LIN per ISO 17987 | S32G3 product brief & data sheet, accessed 2026-12-26; operating CAN FD bus rate <= 2 Mbit/s *(assumption)* |
| Electrical | 9–16 V nominal operating, cold-crank recovery down to 6 V *(illustrative)*; sleep rail quiescent <= 5 mA *(illustrative)*; LV 124 / ISO 16750 transients, UN R10 EMC | Variant-specific test plan pending *(assumption)* |
| Thermal / power | Typical 12–22 W, peak <= 28 W *(illustrative)*; ambient -40 to 105 °C, junction <= 125 °C *(sourced from S32G3 data sheet)*; passive heatsink or liquid cold plate per `HPC-CENTRAL` enclosure *(assumption)* | [S32G3 data sheet](https://www.nxp.com/docs/en/data-sheet/S32G3.pdf), accessed 2026-12-26 |
| Memory budget | <= 55 % M7 lockstep RAM, <= 65 % A53 SRAM, 4096-entry static route table *(illustrative)*; 20 MB on-chip ECC SRAM *(sourced silicon ceiling)* | Calibration ledger pending |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-CGW` |
|---|---|
| `VAR-CEV-001` (battery electric) | Full feature set: CAN FD/LIN ↔ SOME/IP S2S, dual 1000BASE-T1 rings A/B, Qbv/Qci/FRER, DoIP + `0x29`, SecOC on HV/charging PDUs. High-voltage interlock supervision remains on G1. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full feature set plus legacy powertrain CAN FD translation and G5 boundary for certified black-box engine/transmission ECUs; extra powertrain CAN FD routing entries *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | Reduced service catalogue, single backbone plane with optional FRER *(assumption)*, extended LIN and body PDU count, cost-optimised thermal envelope and disabled IEEE 1722 ACF tunnel *(assumption)*. |

All three variants share one signed route-table schema and one diagnostic address map; variants select CRC-protected parameter sets at boot, with last-known-good fallback (`REQ-NW-CFG-003`).

---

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

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

`**Status**: Approved`. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). No `Implements`-directive guard bypass is used.

| Level | Development ID | Artefact / design statement | Paired test ID | Test level and verification focus | Trace to requirements / canonical IDs | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-CGW-001` | G1–G5 placement policy, `HPC-CENTRAL` host, variant families `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-CGW-001` | Acceptance: OEM feature policy, regulatory scope, variant coverage review | `REQ-CGW-CFG-001`, `DOM-NW-001`, `ECU-NW-CGW` | **Approved** |
| `SYS.1` | `SYS1-CGW-001` | Use cases `UC-CGW-001`..`008`, vehicle-level timing and safety goals | `ATP-CGW-002` | Acceptance: vehicle HIL scenario verification of use-case outcomes | `REQ-CGW-FR-001`..`004`, `REQ-CGW-PERF-001`..`004`, `UC-NW-001`..`011` | **Approved** |
| `SYS.1` / HARA | `HAZ-CGW-001` | HARA for route-CRC loss, E2E corruption, timebase loss, firewall policy fault, DoIP misuse; ASIL targets *(illustrative)* | `ATP-CGW-003` | Acceptance: HARA/FTA/FMEA sign-off and safety-goal coverage | `REQ-CGW-SF-001`..`004`, `SF-SDV-001`..`003` | **Approved** |
| `SYS.2` | `SYS2-CGW-001` | Allocation to `ECU-NW-CGW` SWCs, TSR, FTTI, independent `ECU-SY-SAFE` gate | `STP-CGW-001` | System test: end-to-end timing, zone failover, safe-state assertion | `REQ-CGW-SF-001`..`004`, `REQ-CGW-PERF-001`..`002`, `SYS2-NW-001` | **Approved** |
| `SYS.2` | `SYS2-CGW-002` | Ring A/B topology, trust-zone segmentation, DoIP/UDS routing boundary, OTA staging | `STP-CGW-002` | System test: FRER failover, BMCA, MACsec/SecOC policy, DoIP conformance, `0x29` auth | `REQ-CGW-SEC-001`..`004`, `REQ-CGW-DIAG-001`..`004`, `NET-TOPO-012`/`014`/`015` | **Approved** |
| `HWE` | `HWE-CGW-001` | Lockstep real-time core, PFE2/LLCE2 acceleration, HSE_H, XRDC, PHYs, thermal and power envelope | `STP-CGW-003` | Hardware/system test: lockstep injection, EMC/ISO 16750/LV 124, thermal, power cycle | `REQ-CGW-ENV-001`..`003`, `REQ-CGW-SF-004`, `HWE-NW-001` | **Approved** |
| `SWE.1` | `SWE1-CGW-001` | Software requirements and SSR: E2E, route CRC, sync-status gating, `0x29` auth gate, deny-by-default policy | `STP-CGW-004` | System test of SSR and diagnostic behaviour with fault injection | `REQ-CGW-IF-001`..`004`, `REQ-CGW-DIAG-001`..`004`, `SWE1-NW-001` | **Approved** |
| `SWE.2` | `ARCH-CGW-001` (`SWE2-CGW-001`) | AUTOSAR CP/AP architecture: four SWCs, RTE/VFB, Translation SWC, COM/PduR, SOME/IP-SD, StbM, DoIP, Dcm/Dem | `ITP-CGW-001` | Integration test: SWC-to-RTE/BSW, S2S `STS_S2S_00001`, E2E recompute, DTC mapping | `REQ-CGW-FR-002`, `REQ-CGW-IF-001`..`002`, `ARCH-NW-001` | **Approved** |
| `SWE.2` | `SWE2-CGW-002` | TSN Qbv/Qci/FRER configuration pipeline, gPTP-to-StbM bridge, firewall rule engine and DoIP router partitioning | `ITP-CGW-002` | Integration test: Qbv/Qci/CB interaction, BMCA convergence, rule fallback, DoIP-to-CAN translation | `REQ-CGW-FR-003`..`004`, `REQ-CGW-PERF-003`..`004`, `REQ-CGW-SEC-001` | **Approved** |
| `SWE.3` | `MOD-CGW-001` (`SWE3-CGW-001`) | Module design: runnables, dual-inverted route/sync state, CRC-protected tables, state machines, bounded loops | `UTP-CGW-001` | Unit test: E2E CRC/counter/DataID, safe-default, dual-inverted storage, route CRC, Dem guard | `REQ-CGW-SF-002`, `REQ-CGW-CFG-003`, `MOD-NW-001` | **Approved** |
| `SWE.3` | `MOD-CGW-002` (`SWE3-CGW-002`) | Module design: BMCA/holdover, GCL validation, Qci policer, FRER sequence recovery, token bucket | `UTP-CGW-002` | Unit test: holdover expiry, BMCA tie-break, invalid GCL rejection, flood limiting | `REQ-CGW-PERF-004`, `REQ-CGW-CFG-002`, `REQ-CGW-SEC-004` | **Approved** |
| `SWE.4` | `SWE4-CGW-001` | Code-level design: static allocation, explicit initialisation, MISRA C:2025 / CERT C guards, no dynamic memory in safety units | `UTP-CGW-003` | Unit test + static analysis: MC/DC on safety guards, boundary values, no undefined behaviour | `REQ-CGW-SF-001`..`004`, `SWE4` rules of the standard | **Approved** |

Paired chain summary: `DOM/SYS.1 -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

```mermaid
flowchart LR
  subgraph CP["AUTOSAR Classic Platform real-time partition"]
    S2S["SWC-NW-S2S-TRANS Translation SWC"]
    TSN["SWC-NW-CGW-TSN GCL and StbM bridge"]
    FW["SWC-NW-CGW-FW SecOC and ACL engine"]
    DIP["SWC-NW-DOIP-ROUTER UDS gateway"]
    RTE["RTE and VFB"]
    COM["COM PduR CanSM LinSM"]
    BSW["E2E Transformer SOME-IP Serializer SecOC DoIP Dcm Dem"]
  end
  subgraph AP["AUTOSAR Adaptive Platform HPC-CENTRAL"]
    ACOM["ara::com SOME-IP and S2S binding"]
    STBM["StbM sync status"]
    UCM["UCM signed campaign"]
  end
  S2S --> RTE
  RTE --> COM
  COM --> BSW
  BSW --> S2S
  TSN --> RTE
  FW --> BSW
  DIP --> BSW
  BSW -->|"SOME-IP serialized events"| ACOM
  ACOM -->|"Events and methods"| S2S
  STBM --> TSN
  TSN -->|"syncStatus"| ACOM
  DIP -->|"0x28 and 0x85 control"| UCM
```

Traces `ARCH-CGW-001`, `REQ-CGW-FR-002`, `REQ-CGW-IF-002`.

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-S2S-TRANS` — Signal-to-Service Translation & PDU Routing

**Role:** AUTOSAR CP Application Software Component above the RTE implementing signal-service-translation and service-signal-translation per AUTOSAR CP R24-11 §6.16, plus CRC-protected static PDU routing (integrating `SWC-NW-ROUTE-MATRIX` from the D7 allocation). **Safety/security:** ASIL-B(D), `safeTranslation`/`secureTranslation`, SecOC, E2E. **PCN offer/subscribe control:** `controlPnc` via `BswM` and `SOME/IP-SD`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Signal → Service | ISignal-PDU from COM (`VehicleSpeed`, `DoorLockCommand`, `ZoneHeartbeat`, `eFuseStatus`) | SOME/IP serialized event to `ara::com` | CP packed byte order → SOME/IP big-endian; E2E CRC/counter/DataID recomputed; SecOC MAC over new layout |
| Service → Signal | SOME/IP event from AP HPC, `0x22`/`0x2E` diagnostic data | ISignal-PDU to COM/PduR on CAN FD or LIN | SOME/IP big-endian → COM packed; E2E/SecOC recomputed |
| Optional tunnel | CAN FD/LIN L-SDU to `IEEE1722Tp` | ACF_CAN / ACF_CAN_BRIEF / ACF_LIN in TSCF/NTSCF AVTP stream | AVTP presentation time; `IEEE1722Tp` forwards at main-function period *(sourced example: 5 ms)* |
| Control | Route-table CRC, `controlPnc`, `syncStatus` | Forward/inhibit decision, `Dem` events | Dual-inverted route status |

**Scheduling:** `Runnable_S2S_RxInd` event-triggered on COM/RTE reception; `Runnable_S2S_TxPeriodic` 10 ms *(illustrative)* aligned to 20 ms `VehicleSpeed` *(illustrative)*; `Runnable_RouteCrcCheck` 100 ms *(illustrative)*. Runs on lockstep M7 partition, WCET <= 1.2 ms per burst *(illustrative)*, CPU <= 25 % *(illustrative)*.

**Calibration / configuration:** `safeTranslation` boolean per `SignalServiceTranslationEventProps` (default `true` for safety events), `secureTranslation` boolean (default `true` for SecOC groups), `DataFilter` after transformation, route table max 4096 entries *(illustrative)*, `IEEE1722TpStreamAcfBusId` and collection trigger *(timeout, threshold, always-trigger)*, COM `ISignalPort.timeout`.

```mermaid
flowchart TD
  subgraph IN["Lower and upper inputs"]
    CAN["COM ISignal-PDU CAN FD or LIN"]
    ETH["SOME-IP serialized event from AP"]
    RC["CRC-protected route table"]
  end
  subgraph CORE["SWC-NW-S2S-TRANS"]
    E2EI["E2E and SecOC verification"]
    MAP["SignalServiceTranslationProps mapping"]
    SER["SOME-IP Serializer or COM-based transformer"]
    E2EO["E2E CRC and SecOC MAC recompute"]
    RT["PduR static route lookup"]
    DBG["Safe default and Dem report"]
  end
  subgraph OUT["Outputs"]
    SE["SOME-IP event to ara-com"]
    PD["ISignal-PDU to CAN FD or LIN"]
    ACF["Optional IEEE 1722 ACF stream"]
  end
  CAN --> E2EI
  ETH --> E2EI
  E2EI --> MAP
  RC --> RT
  MAP --> SER
  SER --> E2EO
  E2EO --> RT
  RT --> SE
  RT --> PD
  RT --> ACF
  E2EI -->|"Invalid CRC counter or MAC"| DBG
  RT -->|"CRC mismatch or no route"| DBG
```

```mermaid
flowchart TD
  START["PDU or event received"]
  ROUTECRC{"Route table CRC valid"}
  E2E{"E2E CRC counter DataID and SecOC MAC valid"}
  SEC{"safeTranslation or secureTranslation set"}
  TRANSLATE["Transform payload layout and serialize"]
  RECALC["Recompute E2E CRC and SecOC MAC over uint8 array"]
  ACL{"Destination route in allowlist and PNC active"}
  FWD["Forward via PduR or SOME-IP"]
  DROP["Discard PDU publish safe default report Dem"]
  START --> ROUTECRC
  ROUTECRC -->|"No"| DROP
  ROUTECRC -->|"Yes"| E2E
  E2E -->|"No"| DROP
  E2E -->|"Yes"| SEC
  SEC -->|"Yes"| TRANSLATE
  SEC -->|"No"| ACL
  TRANSLATE --> RECALC
  RECALC --> ACL
  ACL -->|"Yes"| FWD
  ACL -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL signal source"
  participant COM as "COM and E2E Transformer"
  participant S2S as "SWC-NW-S2S-TRANS"
  participant RTE as "RTE and VFB"
  participant SER as "SOME-IP Serializer"
  participant AP as "HPC-CENTRAL ara-com"
  participant DEM as "Dem"
  ZCU->>COM: "CAN FD ISignal-PDU VehicleSpeed with E2E"
  COM->>S2S: "Rte_Receive ISignalPort valid CRC and counter"
  S2S->>S2S: "Route CRC check and mapping lookup"
  S2S->>SER: "Serialized event payload big-endian"
  SER->>S2S: "SOME-IP serialized bytes"
  S2S->>S2S: "Recompute E2E CRC and SecOC MAC"
  S2S->>RTE: "Rte_Send SenderEventPort"
  RTE->>AP: "SOME-IP event over TSN VLAN"
  Note over ZCU,DEM: "Fault injection: corrupted E2E counter on second PDU"
  ZCU->>COM: "PDU with stale alive counter"
  COM->>S2S: "E2E check status E_NOT_OK"
  S2S->>DEM: "Dem_ReportErrorStatus CGW_E2E_SIGNAL_LOSS"
  S2S->>AP: "Published safe-default event with invalid flag"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> ACTIVE: "Route table CRC OK and E2E profiles loaded"
  BOOT --> ROUTE_FAULT: "Route CRC mismatch or unsigned table"
  ACTIVE --> TRANSLATING: "Valid PDU or event arrival"
  TRANSLATING --> ACTIVE: "Forward complete"
  ACTIVE --> DEGRADED_E2E: "E2E failure count reaches 3 bursts"
  DEGRADED_E2E --> ACTIVE: "Valid E2E restored with counter resync"
  ACTIVE --> DEGRADED_ROUTE: "PNC inactive or ACL deny"
  DEGRADED_ROUTE --> ACTIVE: "PNC offer or subscribe restored"
  ROUTE_FAULT --> LKG_ACTIVE: "Last-known-good signed table loaded"
  LKG_ACTIVE --> ACTIVE: "Signed table replaced and verified"
  DEGRADED_E2E --> SAFE_SILENT: "Safety-related PDU unavailable beyond FTTI"
  SAFE_SILENT --> ACTIVE: "Zone restart and state resync"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-table CRC or signature mismatch | Boot / 100 ms CRC task *(illustrative)* | Inhibit forwarding; load last-known-good; fail-closed | `CGW_ROUTE_CRC` (DFC, `0x19` read); receiver logs `U0140-87` *(illustrative)* |
| E2E CRC/counter/DataID failure or SecOC MAC mismatch | E2E Transformer / SecOC | Discard PDU, publish safe default, debounce 3 bursts *(illustrative)* | `CGW_E2E_SIGNAL_LOSS`; no target-ECU DTC fabricated |
| Byte-order / serializer mismatch | SOME/IP conformance and `STS_S2S_00001` | Drop translated event, log integration error | `CGW_S2S_SERIALIZATION` |
| IEEE 1722 ACF frame late vs AVTP presentation time | `IEEE1722Tp` / consumer presentation check | Do not forward late bus frame | `CGW_ACF_LATE_FRAME`; `0x22` DID for stream counters |
| COM timeout (`ISignalPort.timeout`) | COM reception deadline | Substitute configured safe default | `CGW_SIGNAL_TIMEOUT` |

---

### 4.2 `SWC-NW-CGW-TSN` — TSN / GCL & gPTP Timebase Manager

**Role:** Bridges the `ECU-NW-TSYNC` grandmaster timebase into `ECU-NW-CGW` `StbM`, validates and loads 802.1Qbv GCLs, configures 802.1Qci per-stream filters/policers and 802.1CB FRER stream identification, and publishes `syncStatus` to AP/CP consumers. **Standards:** IEEE 802.1AS-2025 (gPTP, best timeTransmitter selection, phase/frequency discontinuity indication), IEEE 802.1DG-2025 automotive TSN profile, 802.1Qbv/Qci/Qbu, 802.1CB, 802.1ASdm-2024 hot standby. **Safety:** ASIL-D timebase distribution *(assumption)*.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Time | gPTP `Sync`, `Follow_Up`, `Announce`, 1PPS from `ECU-NW-TSYNC`, GNSS validity | `StbM` time base, `syncStatus`, PHC timestamp to PFE/GMAC | IEEE 802.1AS-2025; `StbM` time base; drift discontinuity flag |
| Schedule | Signed Qbv GCL, Qci policer and FRER stream-ID tables | PFE/GMAC register configuration | CRC-protected; measured burst-profile derived |
| Plane | Ring A/B link status, FRER sequence numbers | Active plane selection, duplicate elimination hints | 802.1CB FRER; 802.1Qci PSFP |
| Fault | Holdover timer, GCL CRC, sync deadline | `Dem` events, degraded-mode flags | Dual-inverted sync-validity state |

**Scheduling:** `Runnable_GPTP_Rx` event-driven on PHC interrupt; `Runnable_GCL_Apply` aligned to 1 ms GCL cycle *(assumption)* on M7 lockstep; `Runnable_HoldoverMonitor` 10 ms *(illustrative)*; WCET <= 0.8 ms *(illustrative)*, CPU <= 18 % *(illustrative)*.

**Calibration / configuration:** GCL cycle 1 ms *(assumption)*, guard band 10 us *(illustrative)*, class-A window 250 us *(illustrative)*, holdover <= 30 s *(illustrative)*, sync accuracy budget <= 1 us over <= 7 hops *(illustrative; IEEE 802.1AS baseline)*, FRER path A/B stream IDs, Qci token bucket committed burst *(illustrative)*, 802.1ASdm hot-standby drift TLV enable *(assumption)*.

```mermaid
flowchart TD
  subgraph SOURCES["Time and config sources"]
    GM["ECU-NW-TSYNC gPTP grandmaster"]
    GNSS["GNSS 1PPS and holdover oscillator"]
    TBL["Signed GCL Qci and FRER tables"]
    RING["Ring A and Ring B PHY status"]
  end
  subgraph CORE["SWC-NW-CGW-TSN"]
    BMCA["BMCA and hot-standby arbitration"]
    PHC["PHC and StbM time base"]
    HOLD["Holdover and discontinuity monitor"]
    GCL["GCL validation and Qbv loader"]
    PSFP["Qci policer and FRER stream config"]
    FLAG["Dual-inverted syncStatus"]
  end
  subgraph HW["Switch fabric"]
    PFE["PFE2 and GMAC 802.1Qbv Qbu"]
    AP["HPC-ADAS fusion time check"]
  end
  GM --> BMCA
  GNSS --> HOLD
  HOLD --> BMCA
  BMCA --> PHC
  PHC --> FLAG
  TBL --> GCL
  TBL --> PSFP
  GCL --> PFE
  PSFP --> PFE
  RING --> PSFP
  PHC --> PFE
  FLAG --> AP
```

```mermaid
flowchart TD
  START["Timebase or schedule event"]
  GCLC{"Signed GCL and Qci table CRC valid"}
  BMCA{"Best timeTransmitter or hot standby healthy"}
  PPS{"GNSS 1PPS plausible"}
  HOLD{"Holdover within 30 s limit"}
  APPLY["Apply Qbv GCL and Qci policers with FRER paths"]
  SYNC["Publish StbM and syncStatus true"]
  DEGRADE["Publish syncStatus false and inhibit time-critical fusion"]
  START --> GCLC
  GCLC -->|"No"| APPLY
  GCLC -->|"Yes"| BMCA
  BMCA -->|"No"| DEGRADE
  BMCA -->|"Yes"| PPS
  PPS -->|"Yes"| SYNC
  PPS -->|"No"| HOLD
  HOLD -->|"Yes"| DEGRADE
  HOLD -->|"No"| DEGRADE
  SYNC --> APPLY
```

Note: on GCL CRC mismatch the manager retains the last-known-good schedule *(illustrative fail-closed policy)* before continuing the timebase check.

```mermaid
sequenceDiagram
  participant GNSS as "GNSS 1PPS source"
  participant TS as "ECU-NW-TSYNC grandmaster"
  participant MG as "SWC-NW-CGW-TSN"
  participant PFE as "PFE and GMAC GCL"
  participant ADS as "HPC-ADAS fusion"
  participant DEM as "Dem"
  GNSS->>TS: "1PPS and GNSS validity"
  TS->>MG: "802.1AS Sync and Follow_Up"
  MG->>MG: "BMCA select best timeTransmitter"
  MG->>PFE: "Load validated Qbv GCL and Qci policers"
  MG->>ADS: "StbM time with syncStatus true"
  Note over GNSS,DEM: "Fault injection: 1PPS loss and ring A link fault"
  GNSS--xTS: "1PPS invalid"
  TS->>MG: "Announce with discontinuity indication"
  MG->>MG: "Enter holdover within 30 s limit"
  PFE->>PFE: "802.1CB FRER failover to ring B"
  MG->>ADS: "syncStatus false and holdover flag"
  ADS->>ADS: "Reject time-stamped fusion frames"
  MG->>DEM: "Dem_ReportErrorStatus CGW_TIME_SYNC_DEGRADED"
  TS->>MG: "Peer grandmaster elected after BMCA"
  MG->>ADS: "syncStatus true after phase resync"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> GRANDMASTER_SYNC: "Best timeTransmitter selected and GCL CRC OK"
  INIT --> HOT_STANDBY: "802.1ASdm hot standby active"
  GRANDMASTER_SYNC --> HOT_STANDBY: "Peer timeTransmitter takes over"
  GRANDMASTER_SYNC --> HOLDOVER: "1PPS lost and holdover timer running"
  HOLDOVER --> GRANDMASTER_SYNC: "1PPS restored within holdover limit"
  HOLDOVER --> TIME_INVALID: "Holdover expired or phase discontinuity unrecoverable"
  HOT_STANDBY --> GRANDMASTER_SYNC: "BMCA election wins"
  TIME_INVALID --> GRANDMASTER_SYNC: "Valid timebase re-acquired"
  GRANDMASTER_SYNC --> GCL_LKG: "GCL CRC mismatch"
  GCL_LKG --> GRANDMASTER_SYNC: "Signed schedule reloaded"
  TIME_INVALID --> SAFE_GATE: "ADS active and timebase invalid"
  SAFE_GATE --> GRANDMASTER_SYNC: "Minimum risk manoeuvre complete"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| GNSS 1PPS loss | GNSS validity flag + holdover timer <= 30 s *(illustrative)* | Holdover, then BMCA peer re-election, `syncStatus false` | `CGW_TIME_SYNC_DEGRADED`; `0x22` DID for timebase state |
| Phase / frequency discontinuity | IEEE 802.1AS-2025 discontinuity TLV | Inhibit time-stamped fusion distribution until resync | `CGW_TIME_DISCONTINUITY` |
| Qbv GCL or Qci table CRC failure | Load-time CRC | Retain last-known-good GCL; shed best-effort queues first | `CGW_GCL_CRC` |
| Ring A or B loss | PHY link status + FRER sequence gap | 802.1CB FRER switchover to surviving plane | `CGW_BACKBONE_PLANE_LOSS` |
| 802.1Qci policer violation | Per-stream token bucket overflow | Drop offending stream, mirror to IDS | `CGW_STREAM_POLICE_DROP` |

---

### 4.3 `SWC-NW-CGW-FW` — Firewall / SecOC Policy Engine

**Role:** Deny-by-default PDU, VLAN, service-ID and logical-address firewall with MACsec/SecOC verification offload, token-bucket rate limiting and IDS mirroring. Interfaces with `ECU-NW-FW` for vehicle-wide policy distribution and with `SWC-NW-CGW-FW`'s local PFE2 stateful inspection and LLCE2/HSE crypto offload. **Safety/security:** ASIL-B / SEC, ISO/SAE 21434 TARA, UN R155 CSMS critical-element treatment.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | CAN FD/LIN L-SDUs, Ethernet frames, SOME/IP-SD offers, DoIP activation | Allow / deny / rate-limit verdict | VLAN PCP/VID, CAN ID, SOME/IP service/instance/event ID, MACsec SecTAG, SecOC MAC + freshness |
| Crypto | HSE_H / LLCE2 MAC and CMAC offload status | Verified PDU flag, freshness counter | SecOC SOME/IP and SecOC SignalBased use cases (`UC_001`, `UC_002`) |
| Policy | Signed rule table + variant policy set | CRC-checked active ACL table | Dual-inverted policy CRC; last-known-good fallback |
| Audit | Deny events, policer drops, replay attempts | IDS mirror records, security-event log | No target-ECU DTC fabricated |

**Scheduling:** `Runnable_FW_RuleCheck` event-driven per PFE/LLCE classification interrupt; `Runnable_FW_TokenRefill` 1 ms *(illustrative)*; `Runnable_FW_PolicyCrc` 100 ms *(illustrative)*. Safety allowlist runs on lockstep M7, WCET <= 0.6 ms per burst *(illustrative)*, CPU <= 15 % *(illustrative)*.

**Calibration / configuration:** Token bucket rate 100 frames/s, burst 20 *(illustrative)*; DoIP activation rate limit 5 attempts/10 s *(illustrative)*; MACsec cipher suite profile *(assumption)*; SecOC freshness window 3 *(illustrative)*; deny-by-default with hard-coded G1/G4 safety allowlist that cannot be disabled by OTA policy.

```mermaid
flowchart TD
  subgraph TRAFFIC["Ingress traffic"]
    CAN["CAN FD and LIN frames LLCE2"]
    ETH["Ethernet frames PFE2"]
    SD["SOME-IP-SD offers"]
    DOIP["DoIP activation and UDS"]
  end
  subgraph ENGINE["SWC-NW-CGW-FW"]
    ACL["VLAN CAN ID service ID logical-address ACL"]
    CRYPTO["MACsec and SecOC verify via HSE and LLCE2"]
    TB["Token bucket and burst limiter"]
    SAFEAL["Immutable G1 G4 safety allowlist"]
    LOG["Security-event log and IDS mirror"]
  end
  subgraph RESULT["Verdict"]
    PASS["Verified traffic to S2S or DoIP router"]
    DENY["Drop and log fail-closed"]
  end
  CAN --> CRYPTO
  ETH --> CRYPTO
  SD --> ACL
  DOIP --> ACL
  CRYPTO --> ACL
  ACL --> TB
  TB --> SAFEAL
  SAFEAL -->|"Allowed"| PASS
  SAFEAL -->|"Denied or over budget"| DENY
  ACL -->|"Policy mismatch"| LOG
  TB -->|"Flood"| LOG
  LOG --> DENY
```

```mermaid
flowchart TD
  START["Frame or service offer received"]
  POL{"Active policy table CRC valid"}
  CRYPT{"MACsec or SecOC authentication valid"}
  ALLOW{"Identifier and VLAN in allowlist"}
  SAFE{"Matches immutable safety allowlist"}
  TOKEN{"Token bucket within rate and burst"}
  PASS["Forward with authenticated flag"]
  DROP["Deny by default increment counter and log IDS"]
  START --> POL
  POL -->|"No"| SAFE
  POL -->|"Yes"| CRYPT
  CRYPT -->|"No"| DROP
  CRYPT -->|"Yes"| ALLOW
  ALLOW -->|"Yes"| TOKEN
  ALLOW -->|"No"| SAFE
  SAFE -->|"Yes"| TOKEN
  SAFE -->|"No"| DROP
  TOKEN -->|"Yes"| PASS
  TOKEN -->|"No"| DROP
```

```mermaid
sequenceDiagram
  participant T as "Unauthenticated tester or attacker"
  participant PFE as "PFE2 classifier"
  participant FW as "SWC-NW-CGW-FW"
  participant HSE as "HSE and LLCE2 crypto"
  participant IDS as "IDS mirror"
  participant DEM as "Dem"
  T->>PFE: "SOME-IP-SD OfferService on unauthorised VLAN"
  PFE->>FW: "Classification metadata service ID and VID"
  FW->>FW: "ACL lookup deny-by-default"
  FW->>IDS: "Security event SD_OFFER_DENIED"
  FW->>PFE: "Discard frame no host CPU forwarding"
  Note over T,DEM: "Fault injection: replayed SecOC PDU with stale freshness"
  T->>PFE: "CAN FD PDU with replayed SecOC MAC"
  PFE->>HSE: "MAC and freshness verification request"
  HSE-->>FW: "Freshness window violation"
  FW->>PFE: "Deny PDU"
  FW->>IDS: "Security event SECOC_REPLAY"
  FW->>DEM: "Dem_ReportErrorStatus CGW_SECOC_AUTH_FAIL"
```

```mermaid
stateDiagram-v2
  [*] --> POLICY_LOAD
  POLICY_LOAD --> ENFORCING: "Signed policy CRC OK and safety allowlist locked"
  POLICY_LOAD --> LKG_ENFORCING: "Policy CRC mismatch load last-known-good"
  LKG_ENFORCING --> ENFORCING: "Signed policy updated"
  ENFORCING --> RATE_LIMITED: "Token bucket exhausted"
  RATE_LIMITED --> ENFORCING: "Tokens refilled"
  ENFORCING --> SECURITY_ALERT: "MACsec or SecOC failure or replay"
  SECURITY_ALERT --> ENFORCING: "Event logged and stream dropped"
  ENFORCING --> FAIL_CLOSED: "Rule engine health fault"
  FAIL_CLOSED --> ENFORCING: "Lockstep restart and policy resync"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Policy rule CRC mismatch | Policy CRC task | Load last-known-good; keep immutable safety allowlist active | `CGW_POLICY_CRC`; security-event log |
| MACsec / SecOC authentication failure or replay | HSE/LLCE2 crypto status | Drop frame, rate-limit source, IDS mirror | `CGW_SECOC_AUTH_FAIL`, `CGW_MACSEC_AUTH_FAIL` |
| SOME/IP-SD offer flood | Token bucket | Deny new offers, preserve existing authorised subscriptions | `CGW_SD_FLOOD`, security-event log |
| Rule-engine health fault / lockstep mismatch | Hardware lockstep + SWT | Fail-closed except immutable safety allowlist; reset | `CGW_FW_HEALTH` |
| Diagnostic data access to policy table | `0x22` DID + `0x29` Authentication | Read-only unless authenticated in extended session | `0x29` authentication failure counter |

---

### 4.4 `SWC-NW-DOIP-ROUTER` — DoIP / UDS Diagnostic Routing & Auth Gate

**Role:** Implements ISO 13400-2:2025 mandatory DoIP gateway functions and UDS routing between the external diagnostic tester and CP/AP target ECUs, including `0x29` Authentication gating and OTA communication-control forwarding. **Standards:** ISO 13400-2:2025, ISO 14229-1:2026, ISO 14229-2 session timing, ISO 14229-5 UDSonIP, ISO 15765-2 UDSonCAN, AUTOSAR CP R24-11 `DiagnosticOverIP` (`SWS_DoIP_00101`..`00113`) and `DiagnosticCommunicationManager`. **Safety/security:** ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| External | UDP discovery / vehicle announcement, TCP 13400 or TLS 3496 *(assumption)*, routing activation `0x0005` (7 or 11 bytes) | Routing activation response (`0x10` confirmed; `0x00`/`0x02`/`0x06` negative), diagnostic power mode | ISO 13400-2:2025; configured `DoIPTesterSA` and physical activation line |
| Internal | UDS request from authenticated tester (`0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`) | UDSonCAN (ISO 15765-2) / UDSonLIN / UDSonIP to target logical address | Logical-address map; P2/P2* preserved with <= 10 ms added overhead *(illustrative)* |
| Session | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)*, `0x29` Authentication proof | Write/flash gate open or closed | UDS `0x29`; security-event log |

**Scheduling:** `Runnable_DoIP_Rx` event-driven on socket; `Runnable_DoIP_AliveCheck` per ISO 13400-2 connection maintenance; `Runnable_Dcm_Main` 10 ms *(illustrative)*; `Runnable_OtaRestoreGuard` 1 s timeout <= 5 s *(illustrative)*. Runs on M7 real-time partition, WCET <= 1.0 ms per diagnostic packet *(illustrative)*, CPU <= 12 % *(illustrative)*.

**Calibration / configuration:** activated `DoIPTesterSA` list, allowed logical-address map, TLS cipher profile *(assumption)*, routing activation max concurrent sockets *(illustrative: 2)*, `0x29` challenge/response timeout, standstill threshold 5 km/h *(illustrative)*, OTA `0x85 01`/`0x28 01` restore timeout 5 s *(illustrative)*.

```mermaid
flowchart TD
  subgraph EXT["External diagnostic boundary"]
    LINE["OBD activation line"]
    TEST["DoIP tester TCP or TLS"]
  end
  subgraph CORE["SWC-NW-DOIP-ROUTER"]
    DISC["Vehicle announcement and discovery"]
    ACT["Routing activation 0x0005 source address check"]
    SESS["Diagnostic power mode and alive check"]
    AUTH["0x29 Authentication and standstill gate"]
    LAM["Logical-address map and ISO-TP segmentation"]
    OTA["0x28 and 0x85 restore guard"]
    LOG["Security-event log"]
  end
  subgraph TARGET["Vehicle targets"]
    CAN["UDSonCAN ISO 15765-2 targets"]
    LIN["UDSonLIN targets"]
    AP["AP UDSonIP services"]
  end
  LINE --> DISC
  TEST --> ACT
  DISC --> ACT
  ACT --> SESS
  SESS --> AUTH
  AUTH --> LAM
  LAM --> CAN
  LAM --> LIN
  LAM --> AP
  OTA --> LAM
  ACT -->|"Unknown address or wrong socket"| LOG
  AUTH -->|"Authentication failed"| LOG
```

```mermaid
flowchart TD
  START["DoIP diagnostic request"]
  ACTLINE{"Activation line asserted and source address configured"}
  RA{"Routing activation 0x0005 accepted code 0x10"}
  AUTH{"0x29 Authentication satisfied for write or flash"}
  COND{"Standstill and voltage conditions met"}
  LADDR{"Target logical address in allowlist"}
  ROUTE["Forward UDS with ISO-TP segmentation and P2 budget"]
  DENY["Send DoIP negative response or UDS NRC 0x33 and log"]
  START --> ACTLINE
  ACTLINE -->|"No"| DENY
  ACTLINE -->|"Yes"| RA
  RA -->|"No"| DENY
  RA -->|"Yes"| AUTH
  AUTH -->|"No"| DENY
  AUTH -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| LADDR
  LADDR -->|"No"| DENY
  LADDR -->|"Yes"| ROUTE
```

```mermaid
sequenceDiagram
  participant T as "Workshop tester"
  participant CGW as "SWC-NW-DOIP-ROUTER"
  participant AUTH as "0x29 Authentication"
  participant ECU as "Target ECU UDSonCAN"
  participant OTA as "ECU-SY-UCM"
  T->>CGW: "Vehicle announcement and TCP 13400 connect"
  CGW->>T: "Vehicle status diagnostic power mode ready"
  T->>CGW: "Routing activation 0x0005 with configured source address"
  CGW->>T: "Routing activation response 0x10"
  T->>CGW: "0x22 ReadDataByIdentifier VIN"
  CGW->>ECU: "UDSonCAN ISO-TP 0x22"
  ECU-->>CGW: "0x62 response"
  CGW-->>T: "DoIP diagnostic message 0x8001 response"
  Note over T,OTA: "Authenticated flash path with fault injection"
  T->>CGW: "0x29 Authentication request"
  CGW->>AUTH: "Challenge and proof verification"
  AUTH-->>CGW: "Authenticated"
  CGW->>ECU: "0x10 0x02 then 0x28 then 0x85 02"
  Note over T,OTA: "Fault injection: session timeout before restore"
  CGW->>CGW: "Restore timer <= 5 s expires"
  CGW->>ECU: "0x85 01 and 0x28 01 forced restore"
  CGW->>OTA: "Abort notification and security event"
```

```mermaid
stateDiagram-v2
  [*] --> NOT_READY
  NOT_READY --> DISCOVERABLE: "Activation line asserted and IP assigned"
  DISCOVERABLE --> ROUTING_ACTIVE: "0x0005 accepted code 0x10"
  ROUTING_ACTIVE --> READ_ONLY: "0x22 and 0x19 requests"
  READ_ONLY --> AUTHENTICATED: "0x29 Authentication and conditions OK"
  AUTHENTICATED --> OTA_PROGRAMMING: "0x10 0x02 with 0x28 and 0x85 02"
  OTA_PROGRAMMING --> RESTORING: "Session end or restore timeout"
  RESTORING --> ROUTING_ACTIVE: "0x85 01 and 0x28 01 confirmed"
  ROUTING_ACTIVE --> SOCKET_CLOSED: "Alive check timeout or disconnect"
  OTA_PROGRAMMING --> SOCKET_CLOSED: "Unrecoverable fault abort"
  SOCKET_CLOSED --> DISCOVERABLE: "New connection requested"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Routing activation on wrong socket or unknown tester SA | AUTOSAR `SWS_DoIP_00101`/`00104`/`00106`/`00160` | Response `0x00`/`0x02`/`0x06` and socket close | Security-event log; no DTC |
| `0x29` Authentication failure or missing standstill | Dcm auth gate, vehicle speed signal | Deny write/flash with NRC `0x33` *(illustrative)* | `CGW_DIAG_AUTH_DENIED` |
| Target logical address absent or bus-off | Logical-address map / CanSM | Negative response and `Dem` proxy event; no fabricated target DTC | `CGW_DIAG_ROUTE_FAIL`; receiver logs own `U0140-87` *(illustrative)* |
| P2/P2* timeout on UDSonCAN path | ISO 14229-2 session timer | Report timeout to tester; restore `0x85 01`/`0x28 01` | `CGW_DIAG_RESPONSE_TIMEOUT` |
| DoIP activation storm | Token bucket 5 attempts/10 s *(illustrative)* | Reject activation and log IDS event | `CGW_DOIP_FLOOD` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DTC / UDS handling |
|---|---|---|---|
| Route-table corruption | Route + signature CRC | Inhibit forwarding, load last-known-good | `CGW_ROUTE_CRC` via `0x19`; no target DTC |
| E2E / SecOC failure | AUTOSAR E2E Transformer + SecOC/HSE | Discard PDU, safe default, 3-miss debounce *(illustrative)* | `CGW_E2E_SIGNAL_LOSS`, `CGW_SECOC_AUTH_FAIL` |
| Timebase loss or discontinuity | 802.1AS-2025 flags + holdover timer <= 30 s *(illustrative)* | `syncStatus false`; fusion rejects stamped frames | `CGW_TIME_SYNC_DEGRADED` |
| TSN plane loss | FRER sequence gap + PHY link | 802.1CB switchover to ring B | `CGW_BACKBONE_PLANE_LOSS` |
| Diagnostic misuse | Activation line, `0x29`, token bucket | Deny by default, close socket, IDS log | UDS NRC `0x33` *(illustrative)* + `CGW_DIAG_AUTH_DENIED` |
| Thermal / low-voltage | Temperature sensor, supply monitor | Shed non-safety trunks, preserve FFI | `CGW_THERMAL_DERATE`, `CGW_LV_RECOVERY` |

End-to-end worst-case path budget *(illustrative)*: rim CAN FD reception <= 2 ms + E2E/SecOC <= 0.5 ms + S2S translation and CRC recompute <= 1.2 ms + PFE Qbv wait <= 1 ms + HPC AP consume <= 2 ms = **<= 6.7 ms** inside the <= 10 ms S2S target and <= 20 ms supervision FTTI. These are engineering budgets, not measured production values.

---

## Reality Cross-Check

1. **S2S is real and normatively specified, with an important E2E caveat.** AUTOSAR CP R24-11 places signal-service-translation in an Application Software Component above the RTE, using `PortInterfaces`, COM stack, SOME/IP serializer and E2E Transformer; §6.16.5 explicitly requires breaking the E2E chain and recomputing CRC/MAC because translation changes the uint8 payload layout, and `[TPS_SYST_03044]` requires a mapped safe pair to be handled in one SWC. This dossier's `SWC-NW-S2S-TRANS` follows that rule rather than assuming transparent E2E passthrough.
2. **IEEE 1722 ACF tunneling is optional and maturity-limited.** AUTOSAR CP R24-11 `IEEE1722Tp` supports ACF_CAN, ACF_CAN_BRIEF and ACF_LIN via TSCF/NTSCF, but the RTE is not supported (CDD stream producer/consumer only), several requirements are marked DRAFT, and presentation-time accuracy is bounded by the main function period (spec example 5 ms). Therefore `REQ-CGW-FR-004` is scoped as variant-gated P3 and not a substitute for S2S or TSN Qbv.
3. **TSN deployment is selective, not universal full TSN.** IEEE 802.1DG-2025 (published 2025-06-06) and IEEE 802.1AS-2025 (published 2025-12-17) provide the automotive profile and gPTP baseline, including hot standby (802.1ASdm-2024) and time-impairment indication; field reports in [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3 warn that GCLs built from synthetic traffic models fail on production zonal backbones. `REQ-CGW-CFG-002` therefore mandates measured burst profiles and last-known-good schedules.
4. **DoIP gateway role is mandatory; TLS is optional in the base standard.** ISO 13400-2:2025 makes discovery, status, connection management, data routing and error handling mandatory for the vehicle gateway, while TLS, DoIP entity status monitoring and DoIP firewall are optional. `REQ-CGW-SEC-002` deliberately elevates TLS on authenticated write/flash paths to an OEM security requirement driven by ISO/SAE 21434 and UN R155, rather than claiming TLS is mandated by ISO 13400-2.
5. **Gateway is a UN R155 critical element.** UN R155 guidance explicitly notes that gateways may be considered critical elements for sharing information or cyber security; `SWC-NW-CGW-FW` and `SWC-NW-DOIP-ROUTER` implement the resulting deny-by-default, authentication, rate-limiting and security-event logging obligations.
6. **Open calibration gaps.** The 12–22 W typical / <= 28 W peak power envelope, <= 5 mA sleep quiescent, 6 V cold-crank recovery, 4096-entry route table, 3-miss/60 ms debounce, 30 s holdover, 100 frames/s token bucket and 6.7 ms path budget are *(illustrative)* or *(assumption)* and must be replaced with measured vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. The split of duty between `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `ECU-NW-FW` and `ECU-NW-DIAG` vECU partitions remains an OEM architecture decision.

---
`ECU-NW-CGW` gateway, time-sync and hardware-lifecycle controls address `G5-001`, `G5-002`, `W1-018`, `W2-002`, `W2-007`, `G1-038` and `G1-042` on interop, jitter, errata and PCN requalification.

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture (Signal-Service-Translation, Translation Software Component, byte-order differences) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — System Template §6.16 Signal Service Translation (`SignalServiceTranslationProps`, `safeTranslation`, `secureTranslation`, `controlPnc`, §6.16.5 E2E CRC/MAC recomputation, `[TPS_SYST_03044]`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TPS_SystemTemplate.pdf> — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of IEEE1722 Transport Protocol Module (ACF_CAN, ACF_CAN_BRIEF, ACF_LIN, TSCF/NTSCF, limitations, 5 ms main-function example) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf> — accessed 2026-12-26.
4. AUTOSAR CP R24-11 — Specification of Diagnostic over IP (routing activation `0x0005`, `SWS_DoIP_00101`..`00113`, response codes `0x00`/`0x02`/`0x06`/`0x10`) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
5. AUTOSAR FO R24-11 — Requirements on IEEE1722 and SecOC protocol use cases `UC_001` SOME/IP and `UC_002` SignalBased — <https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf> — accessed 2026-12-26.
6. IEEE SA — IEEE Std 802.1AS-2025, Timing and Synchronization for Time-Sensitive Applications (best timeTransmitter, phase/frequency discontinuity) — <https://standards.ieee.org/ieee/802.1AS/11968/> — accessed 2026-12-26.
7. IEEE SA — IEEE Std 802.1DG-2025, TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480/> — accessed 2026-12-26.
8. IEEE 802.1 TSN Task Group — base standards 802.1Q-2022, 802.1Qbv-2015, 802.1Qci-2017, 802.1CB-2017 FRER, 802.1ASdm-2024 Hot Standby — <https://1.ieee802.org/tsn/> — accessed 2026-12-26.
9. IEEE SA — IEEE Std 1722-2016, Transport Protocol for Time-Sensitive Applications in Bridged Local Area Networks (superseded by 1722-2025) — <https://standards.ieee.org/ieee/1722/5979/> — accessed 2026-12-26.
10. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP), Part 2 (mandatory gateway functions; optional TLS and DoIP firewall) — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
11. ISO — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26; UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
12. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
13. S32G3 Data Sheet Rev. 4 (2025-09-29) and S32G3 Product Brief Rev. 2 (PFE2 3 Gbps @ 64 B, 3× 2.5 Gbps MAC, 20 MB ECC SRAM, LLCE2 16× CAN FD up to 5 Mbit/s, HSE_H, XRDC 16 domains, -40 to 105 °C ambient / Tj 125 °C) — <https://www.nxp.com/docs/en/data-sheet/S32G3.pdf> ; <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf> — accessed 2026-12-26.
14. IEEE SA — TSN for Automotive (gPTP sub-microsecond accuracy range) — <https://engagestandards.ieee.org/rs/211-FYL-955/images/IEEE-SA_TSN_8.5x11_auto_flyer_2026_web.pdf?version=0> — accessed 2026-12-26; TU/e gPTP automotive measurement (±500 ns target, < ±100 ns at 3 hops) — <https://pure.tue.nl/ws/files/88856819/MSc_Thesis_Pablo_Martin_Guijo_public.pdf> — accessed 2026-12-26.

---

*End of ECU-NW-CGW dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

