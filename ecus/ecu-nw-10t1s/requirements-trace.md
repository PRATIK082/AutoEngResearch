# ECU-NW-10T1S Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

## 3. Mandatory Requirement Types (8 Groups, 34 Rows)

All eight mandatory types from [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. Trace anchors are [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) and [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) gap `G11`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-FR-001` | `ECU-NW-10T1S` shall operate as IEEE 802.3cg-2019 Clause 148 PLCA coordinator node 0 on the 10BASE-T1S mixing segment, emitting BEACON and granting sequenced TO slots with configured burst count and TO timer. | Bounded shared-medium access; CSMA/CD is not deterministic | QM / ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-FR-001`, IEEE 802.3cg-2019, `NET-TOPO-018` | `STP-T1S-001` PLCA BEACON/TO conformance |
| `REQ-T1S-FR-002` | The bridge shall translate between 10BASE-T1S rim signals/services and the 100/1000BASE-T1 zone uplink via AUTOSAR CP Translation SWC + SOME/IP/SOME/IP-SD with E2E and SecOC preservation; IEEE 1722 AVTP TSCF/NTSCF ACF carriage shall be a variant-gated option only. | Production-ready S2S baseline; IEEE 1722 DRAFT/CDD limitations | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-IF-003`, `GAP-16`, `GAP-19`, `FP-07` | `ITP-T1S-001` S2S golden-vector and byte-order test |
| `REQ-T1S-FR-003` | The bridge shall provide PoDL PSE power with class arbitration, inrush scheduling, cable thermal derate and per-node eFuse isolation for 10BASE-T1S PD nodes. | Single-pair power and fault containment | QM / ASIL-B *(supporting, illustrative)* / P1 | `REQ-NW-ENV-001`, `FP-01`, `NET-TOPO-018` | `STP-T1S-003` PoDL load and short-circuit bench |
| `REQ-T1S-FR-004` | Where 802.3da-2026 multidrop timestamping is implemented, the bridge shall distribute qualified time with an explicit PLCA cycle-bound uncertainty status and shall not claim backbone-class sub-microsecond accuracy on the mixing segment. | Shared medium cycle-bound uncertainty | ASIL-B *(illustrative)* / P2 | `REQ-NW-IF-004`, IEEE 802.3da-2026 | `STP-T1S-002` time-bound measurement |
| `REQ-T1S-FR-005` | On coordinator loss, missing BEACON, repeated TO timeout or segment open/short, the bridge shall execute bounded coordinator handover or fail the affected segment silent and report local health without fabricating rim-node DTCs. | No silent partial communication | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `FP-01` | `STP-T1S-004` fault injection |

### 3.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-PERF-001` | The PLCA segment shall support >= 8 PHYs over >= 25 m trunk with stubs <= 10 cm *(OPEN Alliance interoperability suite)* and steady-state utilisation <= 40 percent of 10 Mbit/s *(illustrative)* including empty PLCA cycles, SOME/IP-SD and gPTP event traffic. | Sourced physical envelope; load target illustrative | QM / P1 | `NET-TOPO-018`; [OPEN Alliance 10BASE-T1S Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf), accessed 2026-12-26 | `STP-T1S-001` topology and load bench |
| `REQ-T1S-PERF-002` | Worst-case rim command/response latency shall be bounded by the measured PLCA cycle time (node count x TO timer + burst frames) plus translation WCET; total budget <= 30 ms *(illustrative)*, and only control loops >= 10 ms *(assumption)* shall be allocated to a single PLCA mixing segment. | 2026 PLCA CFI flags latency/jitter limits for tight loops | ASIL-B(D) *(assumption)* / P1 | `GAP-01`, `NET-TOPO-018`, 2026 IEEE 802.3 PLCA CFI | `STP-T1S-002` worst-case cycle measurement |
| `REQ-T1S-PERF-003` | Status invalidation on coordinator loss or TO starvation shall be published within <= 50 ms *(illustrative)*, with per-node TO starvation counter and coordinator handover within <= 100 ms *(illustrative)*; no ASIL-D loop depends on either bound. | Bounded fault reaction without safety claim | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-PERF-003`, `GAP-01` | `STP-T1S-004` injected beacon cut |
| `REQ-T1S-PERF-004` | Translation and E2E/SecOC checking shall add <= 5 ms *(illustrative)* per direction, and DoIP/routing overhead shall remain inside the <= 10 ms *(illustrative)* D7 gateway budget. | D7 per-hop decomposition | ASIL-B(D) *(illustrative)* / P2 | `REQ-NW-PERF-004`, `GAP-20` | `ITP-T1S-002` timestamped HIL |

### 3.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-SF-001` | No single `ECU-NW-10T1S` PLCA mixing-segment fault shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those remain on G1/G4 local islands with independent supply and clock. | Shared medium is a single point of failure (`FP-01`) | ASIL-D *(boundary, illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001`, `FP-01` | FMEA/FTA + `ATP-T1S-003` |
| `REQ-T1S-SF-002` | Corrupted, stale, replayed or E2E/SecOC-failed rim signals shall be detected and substituted by configured safe values or withheld within the measured PLCA supervision FTTI <= 50 ms *(illustrative)*; no invalid rim value shall reach a safety actuator command. | Fail-silent rim supervision | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-002`, `REQ-NW-SF-004` | `ITP-T1S-002` E2E/SecOC fault injection |
| `REQ-T1S-SF-003` | PoDL PSE overcurrent, overtemperature or inrush stall shall trip the per-node eFuse, isolate only the affected branch, and preserve parent `ZCU-*` supply; a segment-wide brownout shall inhibit all dependent rim actuation commands. | Fault containment without parent power loss | ASIL-B *(supporting, illustrative)* / P1 | `REQ-NW-ENV-001`, `FP-01` | `STP-T1S-003` eFuse isolation test |
| `REQ-T1S-SF-004` | Coordinator state, TO bitmap, burst/timer configuration and PoDL class map shall be stored dual-inverted with independent CRC and monitored by the lockstep safety core, with freedom from interference against QM translation and IEEE 1722 option workloads. | ISO 26262-6 Annex D/E; FFI | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-NW-001` | `UTP-T1S-003` MC/DC + FFI stress |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-SEC-001` | Because a 10BASE-T1S mixing segment is shared half-duplex, endpoint authenticity and freshness shall be enforced per PD by AUTOSAR SecOC MAC and E2E counter/DataID; unauthenticated or replayed rim frames shall be dropped and reported as SEv/QSEv to `ECU-NW-FW` IdsM. | No per-link MACsec boundary on a shared segment *(assumption)* | SEC / P1 | `REQ-NW-SEC-002`, ISO/SAE 21434 TARA | `ITP-T1S-003` replay and rogue-node test |
| `REQ-T1S-SEC-002` | SOME/IP-SD offers/subscriptions, node IDs and VLAN membership shall be checked against a CRC-protected signed allowlist; unlisted node IDs shall be denied TO grants and blocked at the translation firewall. | Rogue PLCA node / service injection | SEC / P1 | `REQ-NW-SEC-001`, `REQ-NW-SEC-004` | `STP-T1S-004` rogue node injection |
| `REQ-T1S-SEC-003` | PLCA schedule, PoDL class map, eFuse trip thresholds and IEEE 1722 option activation shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy workshop compatibility) and HSM-verified signed calibration with anti-rollback under UN R156 01 series. | ISO 14229-1:2026 distinct services | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-CFG-002` | `STP-T1S-005` auth bypass test |
| `REQ-T1S-SEC-004` | Optional IEEE 1722 AVTP streams shall be restricted to configured VLAN/stream identifiers with default-deny switch/eFuse policy; no external diagnostic or OTA path shall reach PLCA arbitration registers without gateway authorisation. | AVTP stream isolation and gateway firewall | SEC / P2 | `GAP-22`, `REQ-NW-SEC-001` | `ITP-T1S-004` stream allowlist test |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-DIA-001` | `ECU-NW-10T1S` shall report only its own Dem DFCs — `T1S_PLCA_BEACON_LOSS`, `T1S_PLCA_COORD_CONFLICT`, `T1S_TO_TIMEOUT`, `T1S_BABBLING_NODE`, `T1S_PODL_OVCURRENT`, `T1S_MIXING_SEGMENT_OPEN`, `T1S_FRAME_CRC_ERROR`, `T1S_LOAD_OVERRUN`, `T1S_STARVATION`, `T1S_AUTH_FAIL`, `T1S_CONFIG_CRC`, `T1S_S2S_TRANSLATION_FAULT`, `T1S_AVTP_LATE_FRAME` — via `0x19` through the diagnostic gateway. | No proxy-path target-DTC fabrication | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-T1S-005` DFC sweep |
| `REQ-T1S-DIA-002` | The bridge shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID/RID readouts for coordinator ID, node TO map, PLCA cycle time, burst count, PoDL class/current, starvation counters and translation counters *(DID `0xF7A0`..`0xF7A5`, RID `0x0318`..`0x0319` illustrative, numbers at variant freeze)*. | Field diagnosability of shared-medium health | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-002`, `NET-TOPO-018` | `STP-T1S-005` UDS sweep |
| `REQ-T1S-DIA-003` | UDSonIP at the edge node shall be routed only through `ECU-NW-DIAG`/`ZCU-*` with logical-address mapping and ISO 14229-2 P2/P2* timing preserved *(illustrative <= 10 ms routing overhead)*; rim-node DTCs are logged by those nodes themselves. | Diagnostic authority boundary | QM / ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-001`, `REQ-NW-DIAG-002` | `ITP-T1S-005` DoIP/UDSonIP routing test |
| `REQ-T1S-DIA-004` | During OTA PLCA/PoDL calibration campaigns the bridge shall stage inactive A/B configuration, verify CRC/signature, and activate at a cycle boundary with LKG rollback within <= 5 s *(illustrative)* on abort while preserving PoDL power to safety-relevant branches. | UN R156 01 series safe update | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | `STP-T1S-005` OTA abort and rollback test |

### 3.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-CFG-001` | `ECU-NW-10T1S` shall select one signed ring configuration for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the active A/B slot with LKG fallback. | Variant portability | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-CFG-001`, `REQ-NW-CFG-003`, `DOM-SDV-003` | `ATP-T1S-001` variant matrix |
| `REQ-T1S-CFG-002` | PLCA node ID map, coordinator candidate list, BEACON/TO timer, burst count, PoDL PSE class map, eFuse trip thresholds, SOME/IP service allowlist and optional IEEE 1722 AVTP stream IDs shall be signed calibration per IEEE 802.3cg-2019 / 802.3da-2026 and OPEN Alliance interoperability rules. | Production ring topology is OEM-specific | ASIL-B(D) *(assumption)* / P1 | `REQ-NW-CFG-002`, `REQ-NW-CFG-004` | Config audit + `STP-T1S-002` |
| `REQ-T1S-CFG-003` | Segment node count, trunk/stub geometry, PoDL wire gauge and measured worst-case PLCA cycle time shall be frozen per variant on target silicon; IEEE 1722 ACF carriage is a forward-compatible option, not a volume default. | Field lesson: synthetic cycle estimates are insufficient | ASIL-B(D) *(assumption)* / P1 | `GAP-01`, `GAP-16`, `NET-TOPO-018` | `STP-T1S-002` hardware measurement sign-off |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-IF-001` | The rim PHY/RS interface shall conform to IEEE 802.3cg-2019 10BASE-T1S (Clause 147) and PLCA (Clause 148), enhanced by IEEE 802.3da-2026, with coordinator node 0 BEACON, TO slot sequencing, burst count and optional 802.3da multidrop timestamping. | Primary standard baseline | QM / ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-IF-001`, IEEE 802.3cg-2019, IEEE 802.3da-2026 | `STP-T1S-001` PHY/PLCA conformance |
| `REQ-T1S-IF-002` | Signal-to-service translation shall use AUTOSAR CP R24-11 Translation SWC + SOME/IP with big-endian network byte order, explicit E2E CRC/counter/DataID and SecOC on both sides; byte-order mismatch between SOME/IP payload and Com PDU shall be covered by golden-vector tests. | Production S2S baseline and `FP-07` | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-IF-003`, `GAP-19`, `FP-07` | `ITP-T1S-001` byte-order and E2E test |
| `REQ-T1S-IF-003` | Optional IEEE 1722 AVTP TSCF/NTSCF ACF tunnel shall be gated on OEM conformance evidence because AUTOSAR AP R24-11 `RS_CM_00004`/`RS_CM_00006` are labelled DRAFT and CP `IEEE1722Tp` has CDD-only limitations without RTE; it shall not replace SOME/IP S2S. | Accurate AUTOSAR maturity boundary | QM / P3 | `REQ-NW-IF-003`, `GAP-16`, `GAP-19` | `ITP-T1S-004` ACF conformance gate |
| `REQ-T1S-IF-004` | Rim time status shall expose `StbM`-derived qualified time plus `T1S_SYNC_BOUNDED` / `T1S_SYNC_UNQUALIFIED` to rim consumers, and a CAN FD time-sync reference where legacy rim nodes are attached; invalid status shall inhibit time-stamped control decisions. | Prevent misuse of PLCA-bound time | ASIL-B *(illustrative)* / P2 | `REQ-NW-IF-004`, IEEE 802.3da-2026 | `STP-T1S-002` status propagation test |
| `REQ-T1S-IF-005` | The uplink shall connect through the regional `ZCU-*` to `ECU-NW-SW` over 100/1000BASE-T1; CAN FD (up to 64-byte payload) and LIN (8-byte data field) rim nodes connect via translation or gateway, never as an unmonitored bypass. | D7 physical-media boundary | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-IF-001`, `REQ-NW-IF-002`, `NET-TOPO-001`, `NET-TOPO-002` | `ITP-T1S-001` mixed-media test |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-T1S-ENV-001` | Bridge PHY, PoDL PSE and eFuse stages shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 qualification *(variant-specific test plan pending)*; conducted/radiated EMC shall not generate spurious BEACON loss or eFuse trips. | Regulatory and shared-medium robustness | ASIL-B *(supporting, illustrative)* / P1 | `REQ-NW-ENV-003`, `FP-01` | `STP-T1S-003` EMC/LV 124 |
| `REQ-T1S-ENV-002` | PoDL power class, cable gauge, trunk/stub geometry and ambient temperature shall be co-calibrated so worst-case I2R drop and PSE dissipation stay inside the signed thermal envelope over -40 to 105 deg C *(illustrative envelope; silicon/cable limits sourced at variant freeze)*. | Shared-pair power and thermal coupling | ASIL-B *(supporting, illustrative)* / P1 | `REQ-NW-ENV-004`, `NET-TOPO-018` | `STP-T1S-003` thermal chamber |
| `REQ-T1S-ENV-003` | The PSE shall survive cold-crank from 6 V *(illustrative)* and load-dump transients without false eFuse trip; whole-vehicle parked quiescent <= 30 mA *(illustrative, `NFR-SDV-003`)* with OPEN Alliance TC10 / partial networking sleep scheduling where supported. | Power transient immunity and quiescent budget | QM / ASIL-B *(supporting, illustrative)* / P2 | `REQ-NW-ENV-002` | `STP-T1S-003` power-cycling bench |

### 3.9 Hardware / Partition Architecture (HWE)

```mermaid
flowchart LR
  subgraph ZONE["Regional ZCU host"]
    UPLINK["100 or 1000BASE T1 uplink MAC"]
    HSM["HSM signed config and crypto"]
    M7["Lockstep safety monitor dual inverted state"]
    MPU["MPU and hypervisor isolation"]
    EFUSE["Per node eFuse and current ADC"]
    PSE["PoDL PSE power stage"]
  end
  subgraph PHY["10BASE T1S PHY and PLCA RS"]
    COORD["PLCA node 0 coordinator BEACON and TO"]
    MAC10["10 Mb s MAC CRC and E2E"]
    TS["802.3da timestamp unit"]
  end
  subgraph RIM["Shared mixing segment NET TOPO 018"]
    N1["PD node 1 sensor TO 1"]
    N2["PD node 2 switch TO 2"]
    N3["PD node 3 actuator TO 3"]
    N4["PD node 4 standby coordinator TO 4"]
  end
  UPLINK --> MPU
  MPU --> COORD
  MPU --> MAC10
  HSM --> MPU
  HSM --> M7
  M7 --> COORD
  M7 --> EFUSE
  EFUSE --> PSE
  PSE --> N1
  PSE --> N2
  PSE --> N3
  PSE --> N4
  COORD --> MAC10
  TS --> COORD
  MAC10 -->|"Single pair half duplex mixing segment"| N1
  N1 -->|"TO slot and PoDL pair"| N2
  N2 -->|"TO slot and PoDL pair"| N3
  N3 -->|"TO slot and PoDL pair"| N4
  N4 -->|"BEACON loss handover candidate"| COORD
```

Traces `HWE-NW-001`, `REQ-T1S-SF-003`, `REQ-T1S-ENV-002`, `REQ-T1S-IF-001`.

---
