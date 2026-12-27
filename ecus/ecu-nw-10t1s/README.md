# ECU-NW-10T1S ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

# ECU-NW-10T1S — 10BASE-T1S Multidrop Rim Bridge / Sensor-Ring Gateway vECU Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-10T1S` · **Canonical name:** 10BASE-T1S Multidrop Rim Bridge / Sensor-Ring Gateway · **Domain:** `D7 — Zonal Gateways, Central HPC & Networking` · **Layer:** `01d` living engineering handbook · **Priority:** `P1` · **Maturity:** `Production-emerging` · **Provenance:** `DERIVED` (Wave B addition)
**Baseline / provenance:** [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md) · [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 9, §2.1 (`P1`), §6 row 9; anchored to D7 gap `G11` in [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) and `GAP-01` / `FP-01` / `NET-TOPO-018` in [network-topology-gap-analysis.md](../audits/network-topology-gap-analysis.md) and [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md)
**Parent derivation:** [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) · **Reality ledger:** [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md) gap `G11` · **Canonical catalogue:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, measured PLCA cycle budget, PoDL thermal sign-off and programme calibration *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-NW-10T1S` is the **10 Mb/s single-pair multidrop rim bridge and sensor-ring gateway** that extends Ethernet to cost-down body, comfort, lighting, park-assist and powertrain-edge sensor/actuator nodes over one shared half-duplex twisted pair. It is **not** a second backbone switch and **not** a new physical control unit bolted onto every ring segment: it is a functionally separated, PLCA-coordinated `EDGE-LOCAL` / `ZCU`-hosted bridge partition that terminates the 100/1000BASE-T1 zone uplink on one side and a 10BASE-T1S mixing segment on the other, using **IEEE 802.3cg-2019** (10 Mb/s single-pair PHY, Clause 147, and Physical Layer Collision Avoidance, Clause 148), enhanced by **IEEE 802.3da-2026** (10 Mb/s single-pair multidrop segment enhancements, approved by the IEEE-SA Standards Board on 2026-02-12). Power is delivered over the same pair via **PoDL** (Power over Data Lines) with per-node eFuse isolation, and the 2026 OEM edge architecture trend toward 10BASE-T1S plus **IEEE 1722** AVTP signal-to-service carriage is supported as a variant-gated, forward-compatible option rather than a series baseline.

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 9 and D7 gap `G11` record that all 153 catalogue rim links are 100/1000BASE-T1 point-to-point plus CAN FD/LIN; no multidrop 10 Mb/s PLCA bridge ID exists for the cost-down sensor/actuator ring with PoDL and IEEE 1722 S2S. `ECU-NW-CGW` owns CP↔AP signal-to-service translation at the zone backbone boundary, `ECU-NW-SW` owns full-duplex TSN backbone transit, and `ZCU-*` owns regional CAN FD/LIN I/O; none of them owns a shared-medium PLCA coordinator, TO-slot schedule, PoDL PSE budget or babbling-node isolation on a 10BASE-T1S mixing segment. `ECU-NW-10T1S` supplies that **single shared-medium rim arbitration and power authority** (`NET-TOPO-018`).

**Working concept in one paragraph.** After HSM-backed authenticated boot and signed ring-configuration binding, `SWC-NW-T1S-PLCA` acts as PLCA coordinator node 0 on the mixing segment, emits `BEACON` at the PLCA cycle boundary, and grants sequenced Transmit Opportunities (TO) so that rim nodes transmit collision-free with configured burst count and TO timer; on beacon loss or coordinator fault it executes a bounded coordinator handover to an eligible standby node or fails the segment silent. `SWC-NW-T1S-PODL` manages the PoDL Power Source Equipment (PSE) classes, inrush, cable/wire-gauge thermal derate and per-node eFuse current limiting, isolating a shorted or babbling node without collapsing the parent `ZCU-*` supply. `SWC-NW-T1S-S2S` performs rim signal-to-service translation between 10BASE-T1S IPv4/UDP/SOME/IP (baseline CP Translation SWC + SOME/IP + E2E + SecOC) and the 100/1000BASE-T1 zone uplink, with optional IEEE 1722 AVTP TSCF/NTSCF ACF carrier for CAN/LIN frame tunnelling gated on conformance evidence. `SWC-NW-T1S-TSYNC` distributes a qualified time base over the multidrop PHY where 802.3da-2026 timestamping is enabled and, critically, accounts for **PLCA cycle-bound latency and jitter** rather than assuming backbone TSN determinism; it publishes an explicit `T1S_SYNC_BOUNDED` / `T1S_SYNC_UNQUALIFIED` status. `SWC-NW-T1S-DIAG` owns local Dem/Dcm events, UDS `0x27` SecurityAccess / `0x29` Authentication gating (distinct services per ISO 14229-1:2026), signed PLCA/PoDL calibration activation with LKG rollback, and health reporting to `ECU-NW-DIAG`. On coordinator loss, PoDL overcurrent, TO starvation, E2E/SecOC failure or segment cut, the bridge fails **fail-silent on the affected mixing segment** (no fabricated node data, no stale actuation command), isolates the offending branch via eFuse where possible, and leaves braking, steering, airbag, HV contactor and propulsion-inhibition loops on G1/G4 local safety islands.

### 1.1 Placement gate G1–G5 decision for `ECU-NW-10T1S`

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) §1.

| Gate | Criterion | Assessment for `ECU-NW-10T1S` | Placement consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** The 2026 IEEE 802.3 PLCA CFI documents that PLCA worst-case access delay and jitter are unsuitable for tightly bounded control loops; no ASIL-D actuation is closed over a single mixing segment | Tight loops remain on G1/G4 local islands, CAN FD `NET-TOPO-001` or TSN-scheduled `NET-TOPO-021`; PLCA loops restricted to >= 10 ms *(assumption)* |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | **Primary.** Cost-down regional rim connectivity, PoDL power delivery and per-node eFuse isolation are edge-zone responsibilities | Instantiate `ECU-NW-10T1S` as a bridge partition on the regional `ZCU-*` / edge gateway host, not on `HPC-CENTRAL` |
| `G3` | Cross-zone timebase, orchestration, dual-domain arbitration | **Interface only.** Consumes `ECU-NW-TSYNC` `StbM` / gPTP and translates zone services; does not arbitrate vehicle-wide time | `ECU-NW-SW` and `ECU-NW-TSYNC` retain backbone timing authority |
| `G4` | Safety redundancy / variant portability | **Constrained.** Single shared mixing segment has no link-level FRER (`FP-01`); redundancy is by segment split, coordinator handover and eFuse isolation | Safety-relevant branches use two PLCA buses or dedicated 100BASE-T1 fallback *(assumption)*; never claim ring redundancy |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Wraps CAN FD/LIN rim ECUs through translation or optional IEEE 1722 ACF without re-hosting certified algorithms | Legacy rim nodes remain untouched behind the bridge firewall |

```mermaid
flowchart TD
  START["New rim sensor or actuator link"]
  G1{"ASIL D loop under 20 ms"}
  G2{"Regional rim I O and PoDL power"}
  G3{"Vehicle wide time or cross zone arbitration"}
  G4{"Redundancy or variant split"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island or CAN FD"]
  T1S["G2 plus G4 host ECU NW 10T1S PLCA bridge"]
  ZONE["G3 anchor on ZCU and ECU NW SW"]
  LEG["G5 wrap behind translation firewall"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| G4
  G4 -->|"Safety relevant"| EDGE
  G4 -->|"Body comfort or slow loop"| T1S
  G2 -->|"No"| G3
  G3 -->|"Yes"| ZONE
  G3 -->|"No"| G5
  G5 -->|"Yes"| LEG
```

Traces `DOM-NW-001`, `REQ-NW-SF-001`, `REQ-NW-IF-001`, `NET-TOPO-018`, `GAP-01`, `FP-01`.

### 1.2 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `EDGE-LOCAL` bridge partition on regional `ZCU-*` / edge gateway, with PoDL PSE and per-node eFuse power stage | Catalogue D7 rows; `GAP-01` / `NET-TOPO-018`; [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md) §2 |
| SoC class | Automotive MCU/SoC with 10BASE-T1S 10 Mb/s single-pair PHY + PLCA RS (node 0 capable), 100/1000BASE-T1 uplink MAC, HSM, eFuse/ADC supervision, MPU-guarded ASIL-B(D) partition *(illustrative class pending BOM)* | IEEE 802.3cg-2019; IEEE 802.3da-2026; *(illustrative)* |
| Bus / PHY | Shared half-duplex 10BASE-T1S mixing segment with PLCA (Clause 148), PoDL PSE/PD over the same pair; 100/1000BASE-T1 zone uplink; CAN FD/LIN via node-side translation where fitted; SOME/IP + SOME/IP-SD over IPv4/UDP baseline; optional IEEE 1722 AVTP TSCF/NTSCF ACF | IEEE 802.3cg-2019, 802.3da-2026; AUTOSAR CP R24-11; `NET-TOPO-018` |
| Segment topology | >= 8 PHYs over >= 25 m trunk with stubs <= 10 cm per OPEN Alliance interoperability suite; steady-state <= 40 percent of 10 Mbit/s aggregated including empty PLCA cycles and SOME/IP-SD *(illustrative load target; >= 8 PHYs and >= 25 m sourced from repository topology addendum)* | [OPEN Alliance 10BASE-T1S Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf), accessed 2026-12-26; `NET-TOPO-018` |
| Electrical | 12 V nominal, 9–16 V functional, cold-crank from 6 V *(illustrative)*; PoDL PSE per-node current-limited with eFuse trip and inrush scheduling *(class and wattage per variant BOM, assumption)*; parked quiescent contribution within zone budget <= 30 mA whole-vehicle *(illustrative, `NFR-SDV-003`)* | `REQ-NW-ENV-002`; *(illustrative / assumption)* |
| Thermal / power | Bridge + PoDL PSE incremental 1–3 W host share *(illustrative)*; junction <= 125 deg C *(silicon class limit)*; derate PoDL class before dropping bridge supervision; I2C/ADC thermal telemetry to `ZCU-*` | `REQ-NW-ENV-001`; *(illustrative)* |
| Safety target | ASIL-B(D) *(illustrative pending OEM HARA)* for translation, timeout supervision and segment fail-silent; QM for body/comfort rim data; ISO 26262-9:2018 Clause 5.4.9 / Table 1 SEooC-FFI caveats apply | `REQ-NW-SF-001`..`004`; `GAP-01`, `FP-01` |
| Security target | SEC P1 under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed PLCA/PoDL calibration and RXSWIN | `REQ-NW-SEC-001`..`004`; ISO 14229-1:2026 |

### 1.3 Variant applicability

| Variant | `ECU-NW-10T1S` configuration *(assumption)* | Active SWC set and topology |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Cost-down body/comfort sensor ring on `ZCU-FL`/`ZCU-RL`; 10BASE-T1S PLCA segment with PoDL for low-power sensors and switches; baseline CP Translation SWC + SOME/IP | All 5 SWCs active; IEEE 1722 ACF option disabled; separate PLCA segment for any safety-relevant branch |
| `VAR-PSUV-001` (premium SUV) | Optional 10BASE-T1S sensor ring alongside 100/1000BASE-T1 and CAN FD rim; dual PLCA segments for lamp/body clusters; IEEE 1722 AVTP evaluation option gated on conformance evidence *(assumption)* | All 5 SWCs active on two segment instances; `SWC-NW-T1S-S2S` ACF carrier variant-gated |
| `VAR-CVAN-001` (commercial van) | Extended node count and longer trunk within 802.3cg/OPEN Alliance envelope, higher PoDL PSE budget for cargo/body nodes, extended diagnostic DID set and depot readout *(assumption)* | All 5 SWCs active; conservative PLCA burst count and measured cycle budget sign-off mandatory |

All variants share one signed PLCA/PoDL configuration dataset with CRC, anti-rollback and last-known-good fallback (`REQ-T1S-CFG-001`), one DFC/DID contract, and one fail-silent rule for unqualified shared-medium data.

---

## 2. Use-Case Catalogue (`UC-T1S-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-T1S-01` | PLCA coordinator startup and node enumeration | `SWC-NW-T1S-PLCA`, rim PDUs, `ZCU-*` | Authenticated boot, signed ring map, PoDL rails stable | Coordinator node 0 emits `BEACON`; node IDs assigned; TO slots and burst timer active; SOME/IP-SD offers restricted to allowlisted services | No beacon and no TO grants; segment marked `T1S_SEGMENT_DOWN` and no rim data consumed | `REQ-T1S-FR-001`, `REQ-T1S-PERF-001`; `NET-TOPO-018` |
| `UC-T1S-02` | Bounded rim signal aggregation and translation | `SWC-NW-T1S-S2S`, `ECU-NW-CGW`, `ZCU-*` | Valid E2E/SecOC rim PDUs, PLCA cycle inside measured budget | Sensor/actuator signals translated to SOME/IP events with byte-order, CRC and freshness preservation; forwarded on zone uplink | Substitute configured safe value or withhold signal on E2E/SecOC/timeout fault; no stale command forwarded | `REQ-T1S-FR-002`, `REQ-T1S-IF-002`, `REQ-T1S-SF-002` |
| `UC-T1S-03` | PoDL power-up, class arbitration and babbling-node isolation | `SWC-NW-T1S-PODL`, PoDL PD nodes, zone eFuse | PSE budget calculated from signed node class map; inrush scheduling enabled | PoDL rails energised per class; per-node current and thermal supervision active; overcurrent branch isolated without parent zone power loss | Trip branch eFuse, mark node `T1S_PODL_OVCURRENT`, keep remaining segment alive where physically possible | `REQ-T1S-FR-003`, `REQ-T1S-ENV-003`, `REQ-T1S-SF-003` |
| `UC-T1S-04` | Time distribution and PLCA cycle-budget accounting | `SWC-NW-T1S-TSYNC`, `ECU-NW-TSYNC`, rim nodes | 802.3da-2026 timestamping available on selected PHY; `StbM` status qualified | Rim nodes receive qualified time with explicit PLCA cycle-bound uncertainty; `T1S_SYNC_BOUNDED` or `T1S_SYNC_UNQUALIFIED` published | `T1S_SYNC_UNQUALIFIED`; consumers reject PLCA-time-stamped control decisions and use zone-level reference | `REQ-T1S-FR-004`, `REQ-T1S-PERF-003`, `REQ-T1S-IF-004` |
| `UC-T1S-05` | Coordinator loss, TO starvation and segment fault diagnosis | `SWC-NW-T1S-PLCA`, `SWC-NW-T1S-DIAG`, `ECU-NW-DIAG` | Coordinator heartbeat and per-node TO counters monitored | Bounded coordinator handover or fail-silent; local DFC logged; health reported through `0x19` without fabricating target-node DTCs | Fail-silent on affected mixing segment; safety-relevant branches already split or on independent path | `REQ-T1S-FR-005`, `REQ-T1S-DIA-001`, `REQ-T1S-SF-001` |
| `UC-T1S-06` | Authenticated PLCA/PoDL calibration and optional AVTP option activation | Authorised tester, `ECU-SY-UCM`, `SWC-NW-T1S-DIAG` | `0x29` Authentication preferred (`0x27` legacy only), standstill, A/B slot verified | Signed TO/burst/PoDL class map or AVTP option activated with anti-rollback; LKG fallback on abort | Roll back to LKG slot; retain previous TO schedule and PoDL class limits | `REQ-T1S-SEC-003`, `REQ-T1S-CFG-002`, `REQ-T1S-DIA-004` |

---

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

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1, ISO 26262 work products). Every development artefact carries `**Status**: Approved` before its paired test plan executes; every `**Implements**:` directive names requirement or design IDs from the immediately preceding development level. Local toolchain references (`spec-kit-v-model` v0.7.2) are plain-code notes only.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | `**Implements**:` target | Gate |
|---|---|---|---|---|---|
| `DOM` | `DOM-T1S-001` Domain intent | Cost-down 10BASE-T1S PLCA rim bridge with PoDL on `ZCU-*`, bounded control-loop scope >= 10 ms *(assumption)*, G1/G4 safety-island firewall, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001` | `ATP-T1S-001`, `ATP-T1S-003` | `REQ-T1S-CFG-001`, `REQ-T1S-CFG-003`, `REQ-T1S-SF-001`, `NET-TOPO-018` | **Status**: Approved |
| `SYS.1` | `SYS1-T1S-001` Stakeholder + vehicle goals | `UC-T1S-01`..`06`; bounded rim latency and fail-silent segment behaviour; no ASIL-D actuation on single mixing segment | `ATP-T1S-002`, `ATP-T1S-003` | `DOM-T1S-001`, `REQ-T1S-FR-001`..`005`, `REQ-T1S-PERF-001`..`004` | **Status**: Approved |
| `HAZ` | `HAZ-T1S-001` HARA / hazard analysis | Unintended rim actuation from stale or replayed PLCA frame, babbling node starving safety signals, PoDL overcurrent collapsing parent zone supply, coordinator loss and false AVTP presentation time; ASIL-B(D) *(illustrative pending OEM HARA)* | `ATP-T1S-003` | `SYS1-T1S-001`, `REQ-T1S-SF-001`..`004`, `SF-SDV-002` | **Status**: Approved |
| `SYS.2` | `SYS2-T1S-001` TSR + allocation | Allocate `SWC-NW-T1S-PLCA/PODL/S2S/TSYNC/DIAG` to `ZCU-*` bridge partition; PLCA node 0, PoDL PSE/eFuse, SOME/IP baseline, `0x27`/`0x29` gate, no target-DTC fabrication | `STP-T1S-001`, `STP-T1S-002`, `STP-T1S-004` | `SYS1-T1S-001`, `HAZ-T1S-001`, `REQ-T1S-SF-002`, `REQ-T1S-DIA-001` | **Status**: Approved |
| `HWE` | `HWE-T1S-001` Hardware requirements | 10BASE-T1S PHY + PLCA RS, PoDL PSE, eFuse/current ADC, 100/1000BASE-T1 uplink, lockstep monitor, HSM, UN R10 / ISO 16750 / LV 124 envelope | `STP-T1S-003` | `SYS2-T1S-001`, `REQ-T1S-ENV-001`..`003`, `REQ-T1S-SF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-T1S-001` SSR | BEACON/TO supervision, E2E/SecOC rim validation, safe-value substitution, PoDL class enforcement, time-bound status, local DFC and QSEv reporting | `ITP-T1S-001`, `ITP-T1S-002`, `ITP-T1S-003` | `SYS2-T1S-001`, `REQ-T1S-IF-001`..`005`, `REQ-T1S-SEC-001`..`002` | **Status**: Approved |
| `SWE.2` | `SWE2-T1S-001` SW architecture | 5 AUTOSAR CP R24-11 SWCs on `ZCU-*` bridge partition; CP Translation SWC + SOME/IP baseline; optional `IEEE1722Tp` ACF; FFI from ASIL control tasks | `ITP-T1S-004`, `ITP-T1S-005` | `SWE1-T1S-001`, `REQ-T1S-FR-002`, `REQ-T1S-SEC-003`, `REQ-T1S-DIA-004` | **Status**: Approved |
| `SWE.3` | `SWE3-T1S-001` Module / detailed design | `PlcaCoord_Run`, `PodlGuard_Run`, `T1sTranslate_Run`, `T1sTimeBound_Run`, `T1sDiag_Run` with bounded ring buffers, TO bitmap, dual-inverted coordinator state and explicit fail-silent enums | `UTP-T1S-001`, `UTP-T1S-002` | `SWE2-T1S-001`, `REQ-T1S-PERF-002`, `REQ-T1S-SF-004` | **Status**: Approved |
| `SWE.4` | `SWE4-T1S-001` Code-level design | Static allocation, bounded loops, dual-inverted TO/PoDL enable words, checked TO-starvation counters, E2E return-code check before signal use, MISRA C:2025 / CERT C | `UTP-T1S-003` | `SWE3-T1S-001`, `REQ-T1S-SF-002`, `REQ-T1S-SF-004` | **Status**: Approved |

Paired chain summary: `DOM/SYS.1/HAZ -> ATP`, `SYS.2/HWE -> STP`, `SWE.1/SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

`**Implements directives:**` `SYS1-T1S-001` **Implements**: `DOM-T1S-001`; `HAZ-T1S-001` **Implements**: `SYS1-T1S-001`; `SYS2-T1S-001` **Implements**: `HAZ-T1S-001`; `HWE-T1S-001` **Implements**: `SYS2-T1S-001`; `SWE1-T1S-001` **Implements**: `SYS2-T1S-001`; `SWE2-T1S-001` **Implements**: `SWE1-T1S-001`; `SWE3-T1S-001` **Implements**: `SWE2-T1S-001`; `SWE4-T1S-001` **Implements**: `SWE3-T1S-001`. **Status**: Approved *(pending OEM HARA/TARA, measured PLCA cycle budget and PoDL thermal sign-off)*.

```mermaid
flowchart LR
    DOM["DOM T1S 001"] --> S1["SYS1 T1S 001"]
    S1 --> HAZ["HAZ T1S 001"]
    HAZ --> S2["SYS2 T1S 001"]
    S2 --> HWE["HWE T1S 001"]
    S2 --> W1["SWE1 T1S 001"]
    W1 --> W2["SWE2 T1S 001"]
    W2 --> W3["SWE3 T1S 001"]
    W3 --> W4["SWE4 T1S 001"]
    ATP["ATP T1S 001 to 003"] -. verifies .-> S1
    ATP -. verifies .-> HAZ
    STP["STP T1S 001 to 005"] -. verifies .-> S2
    STP -. verifies .-> HWE
    ITP["ITP T1S 001 to 005"] -. verifies .-> W2
    UTP["UTP T1S 001 to 003"] -. verifies .-> W4
```

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-T1S-001`..`003` | `DOM-T1S-001`, `SYS1-T1S-001`, `HAZ-T1S-001` | `REQ-T1S-CFG-001`, `REQ-T1S-PERF-002`, `REQ-T1S-SF-001` | `**Status**: Approved` on `SYS.1` and `HAZ` | Vehicle HIL proves sole PLCA coordinator and PoDL authority on `NET-TOPO-018`, measured cycle budget inside >= 10 ms loop allocation, and no ASIL-D actuation over mixing segment |
| System | `STP-T1S-001`..`005` | `SYS2-T1S-001`, `HWE-T1S-001` | `REQ-T1S-FR-001`, `REQ-T1S-FR-003`, `REQ-T1S-SF-003`, `REQ-T1S-DIA-001` | `**Status**: Approved` on `HWE` | IEEE 802.3cg PLCA BEACON/TO conformance on >= 8 PHYs / >= 25 m, PoDL short isolation without parent loss, coordinator handover, `0x29`/`0x27` separation, DFC sweep |
| Integration | `ITP-T1S-001`..`005` | `SWE1-T1S-001`, `SWE2-T1S-001` | `REQ-T1S-IF-002`, `REQ-T1S-IF-003`, `REQ-T1S-SEC-001`, `REQ-T1S-DIA-002` | `**Status**: Approved` on `SWE.2` | SOME/IP vs Com PDU byte-order golden vectors, E2E/SecOC replay drop, AVTP option gate, DID `0xF7A0`..`0xF7A5` and RID `0x0318`..`0x0319` |
| Unit | `UTP-T1S-001`..`003` | `SWE3-T1S-001`, `SWE4-T1S-001` | `REQ-T1S-SF-002`, `REQ-T1S-SF-004`, `REQ-T1S-PERF-003` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; inverted-enable mismatch or TO-starvation threshold blocks rim publication; 100 percent branch coverage on ASIL-B(D) guards *(illustrative target)* |

### 4.2 SWE.4 MISRA C:2025 / CERT C excerpt — PLCA TO starvation and PoDL enable guard

Illustrative production-shaped excerpt for `SWC-NW-T1S-PLCA` / `SWC-NW-T1S-PODL`; symbol names are generic and all calibration constants are *(illustrative)* or *(assumption)* pending OEM sign-off.

```c
/* MISRA C:2025 / CERT C oriented: static allocation, no dynamic memory, bounded loops */
#include <stdint.h>
#include <stdbool.h>

#define T1S_TO_NODE_MAX          32U       /* illustrative signed node map size */
#define T1S_STARVATION_LIMIT     3U        /* consecutive missed TO opportunities, illustrative */
#define T1S_ENABLED_WORD         0x5A3CU   /* dual-inverted enable storage, illustrative */
#define T1S_SEGMENT_UNQUALIFIED  0U
#define T1S_SEGMENT_BOUNDED      1U

typedef enum {
    T1S_FRAME_OK = 0U,
    T1S_FRAME_E2E_FAIL = 1U,
    T1S_FRAME_SECOC_FAIL = 2U,
    T1S_FRAME_STARVED = 3U
} T1sFrameStatusType;

typedef struct {
    uint16_t enable_word;
    uint16_t enable_inverse;
    uint8_t  node_count;
    uint8_t  starvation[T1S_TO_NODE_MAX];
    uint32_t cycle_count;
} T1sPlcaStateType;

static T1sPlcaStateType plca_active;
static T1sPlcaStateType plca_shadow;

static bool T1sPlca_StateValid(const T1sPlcaStateType *state)
{
    return ((state->enable_word == T1S_ENABLED_WORD) &&
            (state->enable_inverse == (uint16_t)(~T1S_ENABLED_WORD)) &&
            (state->node_count <= T1S_TO_NODE_MAX));
}

static void T1sPlca_CommitShadow(void)
{
    if (T1sPlca_StateValid(&plca_shadow)) {
        plca_active = plca_shadow; /* bounded struct copy, atomic commit at cycle boundary */
    }
}

/* Implements SWE3-T1S-001 / REQ-T1S-SF-002: never publish a starved or unverified rim frame */
static T1sFrameStatusType T1sPlca_GuardFrame(uint8_t node_id, bool e2e_ok, bool secoc_ok)
{
    T1sFrameStatusType result = T1S_FRAME_STARVED;
    if (!T1sPlca_StateValid(&plca_active) || (node_id >= plca_active.node_count)) {
        (void)T1sDiag_ReportLocalFault(0xF7A1U); /* T1S_CONFIG_CRC or node map fault */
        return T1S_FRAME_STARVED;
    }
    if (plca_active.starvation[node_id] >= T1S_STARVATION_LIMIT) {
        (void)T1sDiag_ReportLocalFault(0xF7A2U); /* T1S_STARVATION */
        return T1S_FRAME_STARVED;
    }
    if (!e2e_ok) {
        result = T1S_FRAME_E2E_FAIL;
    } else if (!secoc_ok) {
        result = T1S_FRAME_SECOC_FAIL;
    } else {
        result = T1S_FRAME_OK;
    }
    return result;
}

/* Implements REQ-T1S-FR-005: bounded coordinator handover only from signed standby list */
static bool T1sPlca_HandoverAllowed(uint8_t candidate_id, bool standby_allowlisted,
                                    bool beacon_timeout, bool coord_crc_ok)
{
    bool allow = false;
    if (beacon_timeout && coord_crc_ok && standby_allowlisted &&
        (candidate_id < plca_active.node_count) && T1sPlca_StateValid(&plca_active)) {
        allow = true;
    }
    return allow;
}
```

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
    ZCU["ZCU FL RL RR regional host"] -->|"100 or 1000BASE T1 uplink"| T1S["ECU NW 10T1S bridge partition"]
    T1S --> PLCA["SWC NW T1S PLCA coordinator node 0"]
    T1S --> PODL["SWC NW T1S PODL PSE and eFuse"]
    T1S --> S2S["SWC NW T1S S2S translation firewall"]
    T1S --> TIME["SWC NW T1S TSYNC cycle bound"]
    T1S --> DIAG["SWC NW T1S DIAG local Dem Dcm"]
    PLCA -->|"BEACON and TO slots"| SEG["10BASE T1S mixing segment NET TOPO 018"]
    PODL -->|"PoDL power and branch isolation"| SEG
    SEG -->|"E2E SecOC rim PDUs"| S2S
    S2S -->|"SOME/IP events and SD"| CGW["ECU NW CGW and ECU NW SW"]
    TIME -->|"StbM and T1S_SYNC status"| TSYNC["ECU NW TSYNC"]
    DIAG -->|"Local DFC and DID 0x19 0x22"| NDIAG["ECU NW DIAG and ZCU gateway"]
    CGW -->|"Zone backbone"| HPC["HPC CENTRAL and HPC ADAS"]
    TSYNC -->|"Qualified time"| HPC
    NDIAG -->|"DoIP UDS 0x27 and 0x29"| OBD["Diagnostic tester"]
    SAFE["ECU SY SAFE and G1 G4 safety islands"] -.->|"Supervision only no actuator path"| T1S
```

Traces `SWE2-T1S-001`, `REQ-T1S-FR-001`..`005`.

```mermaid
flowchart LR
  subgraph CP["AUTOSAR CP R24-11 on ZCU bridge partition"]
    PLCAW["SWC NW T1S PLCA"]
    PODLW["SWC NW T1S PODL"]
    S2SW["SWC NW T1S S2S"]
    TIMEW["SWC NW T1S TSYNC"]
    DIAGW["SWC NW T1S DIAG"]
    TRANS["CP Translation SWC and SOME IP"]
    E2E["E2E Transformer and SecOC"]
    IEEE["IEEE1722Tp optional CDD only"]
    DEM["Dem Dcm NvM WdgM"]
  end
  subgraph HW["10BASE T1S PHY and power"]
    RS["PLCA RS node 0"]
    PSE["PoDL PSE and per node eFuse"]
    HSM["HSM signed configuration"]
  end
  PLCAW --> RS
  PODLW --> PSE
  S2SW --> TRANS
  S2SW --> E2E
  S2SW --> IEEE
  TIMEW --> RS
  DIAGW --> DEM
  DIAGW --> HSM
  HSM --> PLCAW
  HSM --> PODLW
  E2E --> TRANS
```

Traces `ARCH-T1S-001`, `REQ-T1S-IF-002`, `REQ-T1S-IF-003`, `REQ-T1S-SEC-003`.

Operating-mode state machine for `ECU-NW-10T1S` (`SWE.3`):

```mermaid
stateDiagram-v2
    [*] --> BOOT_VERIFY
    BOOT_VERIFY --> CONFIG_LOAD : hsm_auth_ok
    BOOT_VERIFY --> LKG_FALLBACK : auth_fail
    LKG_FALLBACK --> CONFIG_LOAD : lkg_crc_ok
    CONFIG_LOAD --> PODL_INRUSH : signed_map_ok
    CONFIG_LOAD --> SEGMENT_FAIL_SILENT : map_invalid
    PODL_INRUSH --> COORD_ACTIVE : rails_stable
    PODL_INRUSH --> BRANCH_ISOLATED : efuse_trip
    BRANCH_ISOLATED --> COORD_ACTIVE : remaining_nodes_ok
    COORD_ACTIVE --> HANDOVER_PENDING : beacon_timeout
    HANDOVER_PENDING --> COORD_ACTIVE : standby_allowlisted
    HANDOVER_PENDING --> SEGMENT_FAIL_SILENT : handover_timeout
    COORD_ACTIVE --> DEGRADED_BOUNDED : starvation_or_load_overrun
    DEGRADED_BOUNDED --> COORD_ACTIVE : counters_recovered
    DEGRADED_BOUNDED --> SEGMENT_FAIL_SILENT : fail_silent_threshold
    SEGMENT_FAIL_SILENT --> COORD_ACTIVE : reset_and_auth_ok
    SEGMENT_FAIL_SILENT --> [*] : shutdown
```

Traces `REQ-T1S-FR-005`, `REQ-T1S-SF-001`, `REQ-T1S-PERF-003`, `UC-T1S-05`.

---

## 6. Per-SWC Design (5 SWCs)

### 6.1 `SWC-NW-T1S-PLCA` — PLCA Coordinator, TO Scheduling & Babbling-Node Supervision

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** IEEE 802.3cg-2019 Clause 148 coordinator node 0 BEACON generation, TO slot sequencing, burst count / TO timer supervision, per-node starvation accounting and bounded coordinator handover.

#### Block architecture

```mermaid
flowchart LR
    MAP["Signed node ID and TO slot map"] --> COORD["PLCA node 0 BEACON generator"]
    TMR["Burst count and TO timer"] --> COORD
    COORD --> SEG["10BASE T1S mixing segment"]
    SEG --> MON["TO response and CRC monitor"]
    MON --> STARVE["Per node starvation counter"]
    MON --> BABBLE["Babbling node detector"]
    STARVE --> HANDOVER["Coordinator handover arbiter"]
    BABBLE --> EFUSE["Request branch eFuse isolation"]
    HANDOVER --> STATUS["Segment status and Dem events"]
    EFUSE --> STATUS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PlcaCoord_Run per cycle"] --> BEACON["Coordinator CRC and signed map valid"]
    BEACON -->|no| FAIL["Fail segment silent and log T1S_CONFIG_CRC"]
    BEACON -->|yes| MASK["Build TO bitmap from allowlisted node IDs"]
    MASK --> GRANT["Emit BEACON and grant TO slots"]
    GRANT --> OBS["All granted nodes answered within TO window"]
    OBS -->|no| STARVE["Increment starvation counter and check limit"]
    STARVE -->|below limit| NEXT["Advance cycle and publish cycle time"]
    STARVE -->|at limit| ISOLATE["Log T1S_STARVATION and request eFuse isolation"]
    OBS -->|yes| BABBLE["Frame length and burst within calibrated bound"]
    BABBLE -->|no| ISOLATE
    BABBLE -->|yes| NEXT
    NEXT --> BEACON_LOSS["Own BEACON timeout detected"]
    BEACON_LOSS -->|yes| CAND["Standby coordinator allowlisted and CRC ok"]
    CAND -->|yes| HOVER["Hand over node 0 role"]
    CAND -->|no| FAIL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant C0 as "SWC NW T1S PLCA node 0"
    participant PSE as "SWC NW T1S PODL"
    participant N1 as "Rim PD node 1"
    participant N2 as "Rim PD node 2"
    participant DIAG as "SWC NW T1S DIAG"
    C0->>N1: "BEACON and TO grant 1"
    N1->>C0: "Bounded burst frame within TO window"
    C0->>N2: "TO grant 2"
    alt Node 2 silent for configured TO windows
        C0->>DIAG: "T1S_STARVATION with node 2 ID"
        C0->>PSE: "Request branch current check and eFuse isolation"
        PSE-->>C0: "Branch isolated and remaining segment powered"
    else Node 2 responds
        C0->>DIAG: "Cycle time and starvation counters reset for node 2"
    end
```

#### State / timing view (PLCA cycle supervision)

```mermaid
stateDiagram-v2
    [*] --> COORD_INIT
    COORD_INIT --> COORD_RUN : signed_map_valid
    COORD_INIT --> CONFIG_FAULT : crc_mismatch
    COORD_RUN --> TO_STARVED : to_window_expired
    TO_STARVED --> COORD_RUN : below_limit
    TO_STARVED --> BABBLE_QUARANTINE : at_limit
    BABBLE_QUARANTINE --> COORD_RUN : efuse_isolated
    COORD_RUN --> STANDBY_HANDOVER : beacon_timeout
    STANDBY_HANDOVER --> COORD_RUN : standby_allowlisted
    STANDBY_HANDOVER --> SEGMENT_SILENT : no_eligible_standby
    CONFIG_FAULT --> SEGMENT_SILENT : lkg_exhausted
    SEGMENT_SILENT --> COORD_INIT : authenticated_reset
```

| Aspect | Specification |
|---|---|
| Inputs | Signed node/TO map, burst count, TO timer, PHY CRC/status, per-node current telemetry, coordinator CRC word |
| Outputs | BEACON, TO grants, `PlcaCycleTime`, `StarvationBitmap`, `SegmentStatus`, local DFCs |
| Scheduling | Cycle-boundary task driven by 10BASE-T1S PHY/PLCA RS; WCET <= 0.5 ms *(assumption)*; cycle-time target <= 30 ms *(illustrative)* |
| Calibration | `BurstCount`, `ToTimerTicks`, `StarvationLimit`, `BabbleFrameLenMax`, node count >= 8 *(sourced envelope)*; trunk >= 25 m, stubs <= 10 cm *(OPEN Alliance suite)* |
| Failure modes | BEACON loss, coordinator conflict, TO starvation, babbling node, segment open/short, unsigned TO map |
| DTC / UDS | `T1S_PLCA_BEACON_LOSS`, `T1S_PLCA_COORD_CONFLICT`, `T1S_TO_TIMEOUT`, `T1S_BABBLING_NODE`, `T1S_STARVATION`, `T1S_CONFIG_CRC`; DID `0xF7A0`..`0xF7A2` *(illustrative)* |

### 6.2 `SWC-NW-T1S-PODL` — PoDL PSE Budget, Class Arbitration & eFuse Isolation

**ASIL:** ASIL-B *(supporting, illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** PoDL PSE class arbitration, inrush sequencing, cable/wire-gauge thermal derate and per-node eFuse current/thermal supervision for the shared 10BASE-T1S pair.

#### Block architecture

```mermaid
flowchart LR
    CLASS["Signed PoDL class map"] --> BUDGET["PSE power budget calculator"]
    THERM["Cable and ambient thermal model"] --> BUDGET
    BUDGET --> INRUSH["Inrush scheduler"]
    INRUSH --> PSE["PoDL PSE output stage"]
    PSE --> ADC["Per node current and voltage ADC"]
    ADC --> TRIP["eFuse overcurrent comparator"]
    TRIP -->|"trip"| ISOLATE["Branch eFuse open"]
    TRIP -->|"normal"| RAIL["Rail status to PLCA and DIAG"]
    ISOLATE --> DIAG["T1S_PODL_OVCURRENT DFC"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["PodlGuard_Run 10 ms"] --> MAP["Signed class map CRC valid"]
    MAP -->|no| SAFE["Inhibit PoDL energisation and log T1S_CONFIG_CRC"]
    MAP -->|yes| BUD["Sum requested class power within thermal derate"]
    BUD -->|over| SHED["Deny start of non safety branch and recompute"]
    BUD -->|within| SEQ["Stagger inrush per branch"]
    SEQ --> CUR["Branch current and temperature within signed window"]
    CUR -->|no| TRIP["Open branch eFuse and report T1S_PODL_OVCURRENT"]
    CUR -->|yes| OK["Publish rail status and thermal margin"]
    SHED --> BUD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant PODL as "SWC NW T1S PODL"
    participant PSE as "PoDL PSE hardware"
    participant EF as "Per node eFuse array"
    participant N1 as "Rim PD node 1"
    participant DIAG as "SWC NW T1S DIAG"
    PODL->>PSE: "Apply signed class map and staggered inrush"
    PSE->>N1: "PoDL power over single pair"
    PSE->>EF: "Sample branch current and temperature"
    alt Branch overcurrent or thermal limit exceeded
        EF->>PSE: "Hardware trip branch only"
        PSE->>PODL: "Branch fault status"
        PODL->>DIAG: "T1S_PODL_OVCURRENT with branch ID"
    else Supply nominal
        EF->>PODL: "Current and voltage within window"
        PODL->>DIAG: "Rail health and thermal margin update"
    end
```

#### State / timing view (per-branch PoDL power)

```mermaid
stateDiagram-v2
    [*] --> PSE_OFF
    PSE_OFF --> INRUSH_STAGGER : map_crc_ok
    PSE_OFF --> CONFIG_FAULT : map_crc_fail
    INRUSH_STAGGER --> PSE_ON : branch_current_nominal
    INRUSH_STAGGER --> BRANCH_TRIP : overcurrent
    PSE_ON --> BRANCH_TRIP : overcurrent_or_overtemp
    PSE_ON --> THERMAL_DERATE : ambient_limit_reached
    THERMAL_DERATE --> PSE_ON : temperature_recovered
    THERMAL_DERATE --> BRANCH_TRIP : derate_exhausted
    BRANCH_TRIP --> INRUSH_STAGGER : authenticated_retry
    CONFIG_FAULT --> PSE_OFF : lkg_loaded
```

| Aspect | Specification |
|---|---|
| Inputs | Signed PoDL class map, per-branch current/voltage/temperature ADC, ambient thermal telemetry, supply voltage |
| Outputs | PSE enable/inrush commands, eFuse trip commands, rail health, thermal margin, `T1S_PODL_OVCURRENT` |
| Scheduling | 10 ms supervision *(illustrative)*; hardware comparator trip is asynchronous and independent of software |
| Calibration | PoDL class/power per node *(assumption pending BOM)*, wire gauge and trunk/stub thermal model, `InrushDelay_ms`, eFuse trip threshold *(all illustrative)* |
| Failure modes | PD short, cable pinch, inrush surge at cold temperature, PSE thermal saturation, parent zone brownout |
| DTC / UDS | `T1S_PODL_OVCURRENT`, `T1S_PODL_UNDERVOLT`, `T1S_CONFIG_CRC`; DID `0xF7A3` *(illustrative)*; eFuse reset only under `0x29`/`0x27` gate |

### 6.3 `SWC-NW-T1S-S2S` — Rim Signal-to-Service Translation & E2E/SecOC Firewall

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** translate between 10BASE-T1S rim IPv4/UDP/SOME/IP and zone-level signals/services with byte-order, E2E and SecOC preservation; optional IEEE 1722 AVTP TSCF/NTSCF ACF carriage is variant-gated.

#### Block architecture

```mermaid
flowchart LR
    RIM["10BASE T1S rim PDUs with E2E and SecOC"] --> PDU["COM PDU decode and timeouts"]
    PDU --> E2E["E2E CRC counter DataID check"]
    E2E --> SEC["SecOC MAC and freshness check"]
    SEC --> TRANS["CP Translation SWC and SOME IP serializer"]
    TRANS --> ALLOW["Service and signal allowlist"]
    ALLOW --> UPLINK["100 or 1000BASE T1 zone uplink"]
    SEC -->|"fail"| SAFE["Safe value substitution and QSEv"]
    ALLOW -->|"deny"| SAFE
    ACF["Optional IEEE1722Tp ACF TSCF NTSCF"] -->|"variant gated"| TRANS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["T1sTranslate_Run event driven"] --> ALLOW["Source node ID and service ID allowlisted"]
    ALLOW -->|no| DENY["Drop frame and report QSEv"]
    ALLOW -->|yes| E2E["E2E CRC counter and DataID valid"]
    E2E -->|no| SUBST["Substitute configured safe value and log S2S fault"]
    E2E -->|yes| SEC["SecOC MAC and freshness valid"]
    SEC -->|no| SUBST
    SEC -->|yes| BYTE["Explicit big endian SOME IP and Com PDU byte order"]
    BYTE --> FRESH["Recompute E2E and SecOC on translated side"]
    FRESH --> PUB["Publish to zone uplink with timestamp"]
    PUB --> LATE["Optional AVTP presentation time within bound"]
    LATE -->|no| DROPLATE["Drop late ACF frame and log T1S_AVTP_LATE_FRAME"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant N1 as "Rim PD node 1"
    participant RTE as "RTE E2E and SecOC"
    participant S2S as "SWC NW T1S S2S"
    participant ZCU as "ZCU backbone gateway"
    N1->>RTE: "Rim signal PDU with E2E P4 and SecOC MAC"
    RTE->>S2S: "Verified I Signal and E2E status"
    alt Verification fails
        S2S->>ZCU: "Withhold event and apply configured safe value"
        S2S->>RTE: "T1S_S2S_TRANSLATION_FAULT and QSEv"
    else Verification passes
        S2S->>ZCU: "SOME/IP event big endian with recomputed E2E"
        ZCU-->>S2S: "Translation ack and sequence counter"
    end
```

#### State / timing view (per-signal translation)

```mermaid
stateDiagram-v2
    [*] --> WAIT_PDU
    WAIT_PDU --> CHECK_ALLOW : pdu_received
    WAIT_PDU --> TIMEOUT_SAFE : receive_timeout
    CHECK_ALLOW --> CHECK_E2E : allowlisted
    CHECK_ALLOW --> DENY : not_allowlisted
    CHECK_E2E --> CHECK_SECOC : e2e_ok
    CHECK_E2E --> SAFE_VALUE : e2e_fail
    CHECK_SECOC --> TRANSLATE : mac_fresh_ok
    CHECK_SECOC --> SAFE_VALUE : secoc_fail
    TRANSLATE --> PUBLISHED : byte_order_and_e2e_ok
    PUBLISHED --> WAIT_PDU : next_event
    SAFE_VALUE --> WAIT_PDU : fault_logged
    TIMEOUT_SAFE --> WAIT_PDU : safe_value_sent
    DENY --> WAIT_PDU : qsev_logged
```

| Aspect | Specification |
|---|---|
| Inputs | 10BASE-T1S rim PDUs, E2E/SecOC status, signed service allowlist, optional AVTP ACF streams |
| Outputs | SOME/IP events and SOME/IP-SD offers, safe-value substitutions, `T1S_S2S_TRANSLATION_FAULT`, QSEv |
| Scheduling | Event-driven + 10 ms timeout supervision *(illustrative)*; translation WCET <= 1 ms *(assumption)* |
| Calibration | PDU-to-service map, byte-order table, safe-value table, E2E profile per PDU, AVTP stream IDs *(all illustrative)* |
| Failure modes | SOME/IP vs Com PDU byte-order mismatch (`FP-07`), lost E2E at translation, replayed rim PDU, late AVTP frame |
| DTC / UDS | `T1S_S2S_TRANSLATION_FAULT`, `T1S_AVTP_LATE_FRAME`, `T1S_AUTH_FAIL`; DID `0xF7A4` *(illustrative)* |

### 6.4 `SWC-NW-T1S-TSYNC` — Shared-Medium Time Distribution & PLCA Cycle-Bound Accounting

**ASIL:** ASIL-B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** consume `ECU-NW-TSYNC` `StbM` / gPTP time, distribute time over 802.3da-2026 multidrop timestamping where available, and publish explicit PLCA cycle-bound uncertainty so no consumer mistakes shared-medium timing for backbone TSN accuracy.

#### Block architecture

```mermaid
flowchart LR
    STBM["ECU NW TSYNC StbM and syncStatus"] --> QUAL["Time quality gate"]
    TS802["802.3da multidrop timestamp unit"] --> QUAL
    CYCLE["Measured PLCA cycle time"] --> BOUND["Cycle bound uncertainty calculator"]
    QUAL --> BOUND
    BOUND --> STATUS["T1S_SYNC_BOUNDED or UNQUALIFIED"]
    STATUS --> RIM["Rim nodes and CAN FD time reference"]
    STATUS --> DIAG["Dem and DID time health"]
    TS802 -->|"PHY timestamp fault"| UNQUAL["Invalidate time status"]
    UNQUAL --> STATUS
```

#### Decision flowchart

```mermaid
flowchart TD
    START["T1sTimeBound_Run 20 ms"] --> SRC["StbM syncStatus valid and 802.3da timestamp healthy"]
    SRC -->|no| UNQ["Publish T1S_SYNC_UNQUALIFIED"]
    SRC -->|yes| CYC["Measured PLCA cycle time inside signed bound"]
    CYC -->|no| UNQ
    CYC -->|yes| JIT["Publish bounded uncertainty and StbM time"]
    JIT --> HOLD["No ASIL D actuation depends on PLCA time"]
    UNQ --> HOLD
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TSYNC as "ECU NW TSYNC"
    participant TIME as "SWC NW T1S TSYNC"
    participant PLCA as "SWC NW T1S PLCA"
    participant RIM as "Rim PD nodes"
    TSYNC->>TIME: "StbM time and syncStatus over ZCU uplink"
    PLCA->>TIME: "Measured PLCA cycle time and jitter"
    alt Cycle bound exceeds signed calibration
        TIME->>RIM: "T1S_SYNC_UNQUALIFIED and no time stamped control"
        TIME->>TSYNC: "Time quality event for IDS mirror"
    else Cycle bound within calibration
        TIME->>RIM: "Qualified StbM time plus PLCA bound uncertainty"
        TIME->>TSYNC: "Rim time health ack"
    end
```

#### State / timing view (rim time quality)

```mermaid
stateDiagram-v2
    [*] --> TIME_INVALID
    TIME_INVALID --> HOLDOVER : stbm_valid
    HOLDOVER --> BOUNDED : cycle_bound_within_limit
    HOLDOVER --> TIME_INVALID : stbm_lost
    BOUNDED --> UNQUALIFIED : cycle_bound_exceeded
    UNQUALIFIED --> BOUNDED : cycle_and_stbm_recovered
    UNQUALIFIED --> TIME_INVALID : timestamp_fault
```

| Aspect | Specification |
|---|---|
| Inputs | `StbM` time and `syncStatus`, 802.3da multidrop timestamp status, measured PLCA cycle time and jitter |
| Outputs | Rim time publication, `T1S_SYNC_BOUNDED` / `T1S_SYNC_UNQUALIFIED`, optional CAN FD time reference, local DFC |
| Scheduling | 20 ms status cage *(illustrative)*; WCET <= 0.5 ms *(assumption)* |
| Calibration | Signed maximum PLCA cycle bound, jitter margin, asymmetry compensation *(all illustrative; hardware measurement gate)* |
| Failure modes | StbM loss, 802.3da PHY timestamp fault, PLCA cycle overrun, unsynchronised rim node |
| DTC / UDS | `T1S_TIME_UNQUALIFIED`, `T1S_PLCA_CYCLE_OVERRUN`; DID `0xF7A5` *(illustrative)* |

### 6.5 `SWC-NW-T1S-DIAG` — Local Dem/Dcm, UDS Security Gate & Calibration Activation

**ASIL:** ASIL-B *(illustrative)* · **Partition:** AUTOSAR CP R24-11 on `ZCU-*` bridge partition · **Function:** own local Dem DFCs/DIDs/RIDs, enforce `0x29` Authentication / `0x27` SecurityAccess separation, stage and activate signed PLCA/PoDL calibration with LKG rollback, and report QSEv without fabricating target-node DTCs.

#### Block architecture

```mermaid
flowchart LR
    UDS["UDS over DoIP or UDSonIP via ZCU gateway"] --> AUTH["0x29 Authentication and 0x27 SecurityAccess"]
    AUTH --> DCM["Dcm service dispatcher"]
    DCM --> DEM["Dem local DFC and DID readout"]
    DCM --> NVM["NvM A B slot and LKG"]
    NVM --> HSM["HSM signature and anti rollback"]
    HSM --> ACT["Signed calibration activation"]
    DEM --> IDS["IdsM QSEv to ECU NW FW"]
    AUTH -->|"failed"| AUDIT["T1S_AUTH_FAIL and deny write"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["Diag request received"] --> SVC["Read service or write service"]
    SVC -->|"read 0x19 0x22"| LOCAL["Serve only own DFC and DID records"]
    SVC -->|"write 0x2E 0x31 0x14"| AUTH["0x29 Authentication passed or legacy 0x27"]
    AUTH -->|"no"| DENY["Deny and log T1S_AUTH_FAIL QSEv"]
    AUTH -->|"yes"| COND["Standstill and session conditions met"]
    COND -->|"no"| DENY
    COND -->|"yes"| VERIFY["HSM signature and anti rollback check"]
    VERIFY -->|"no"| ROLL["Activate LKG and report T1S_CONFIG_CRC"]
    VERIFY -->|"yes"| STAGE["Stage inactive A B slot and activate at cycle boundary"]
    STAGE --> MON["Monitor new TO and PoDL budget"]
    MON -->|"abort"| ROLL
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised diagnostic tester"
    participant GW as "ECU NW DIAG and ZCU gateway"
    participant DIAG as "SWC NW T1S DIAG"
    participant HSM as "HSM"
    TST->>GW: "UDS 0x29 Authentication then 0x2E write PLCA map"
    GW->>DIAG: "Authenticated routing activation and DID write"
    DIAG->>HSM: "Verify signature and anti rollback counter"
    alt Signature or version invalid
        HSM-->>DIAG: "Reject and keep LKG slot"
        DIAG->>GW: "NRC 0x22 and T1S_CONFIG_CRC DFC"
    else Signature valid
        HSM-->>DIAG: "Activation token"
        DIAG->>GW: "Positive response after cycle boundary commit"
        GW->>TST: "0x2E positive response and DFC 0x19 readout"
    end
```

#### State / timing view (diagnostic session and activation)

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_SESSION : diagnostic_request
    EXTENDED_SESSION --> AUTH_PENDING : write_or_reset_request
    AUTH_PENDING --> DEFAULT_SESSION : auth_failed
    AUTH_PENDING --> STAGING : auth_29_or_27_ok
    STAGING --> ACTIVATED : hsm_sig_and_conditions_ok
    STAGING --> LKG_ROLLBACK : abort_or_rollback
    ACTIVATED --> DEFAULT_SESSION : cycle_boundary_committed
    LKG_ROLLBACK --> DEFAULT_SESSION : lkg_active
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-DIAG`/`ZCU-*`, Dem event bitmap, HSM verification result, standstill signal |
| Outputs | Local DFC/DID/RID responses, QSEv mirror, calibration activation/rollback commands |
| Scheduling | Event-driven; activation only at PLCA cycle boundary; LKG rollback <= 5 s *(illustrative)* |
| Calibration | DID `0xF7A0`..`0xF7A5`, RID `0x0318`..`0x0319`, security-level assignment *(all illustrative pending OEM service database)* |
| Failure modes | Auth bypass attempt, unsigned calibration, NvM CRC mismatch, proxy target-DTC fabrication |
| DTC / UDS | `T1S_AUTH_FAIL`, `T1S_CONFIG_CRC`; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `T1S_PLCA_BEACON_LOSS` | Coordinator BEACON missing beyond calibrated tolerance *(illustrative)* | `SWC-NW-T1S-PLCA` | Bounded handover to allowlisted standby; else fail segment silent | `0x19` local Dem; DID `0xF7A0` *(illustrative)* |
| `T1S_PLCA_COORD_CONFLICT` | Two nodes assert node 0 coordinator role | `SWC-NW-T1S-PLCA` | Suspend conflicting node TO grants; fail segment silent until arbitration | `0x19`; QSEv to `ECU-NW-FW` |
| `T1S_TO_TIMEOUT` / `T1S_STARVATION` | Granted node fails to answer within TO window or repeated starvation limit reached | `SWC-NW-T1S-PLCA` | Withhold affected node signals; request branch eFuse check | `0x19`; DID `0xF7A1`, `0xF7A2` |
| `T1S_BABBLING_NODE` | Frame length or burst exceeds signed PLCA bound | `SWC-NW-T1S-PLCA` + eFuse | Isolate branch via per-node eFuse, keep remaining segment powered where possible | `0x19`; eFuse reset gated by `0x29`/`0x27` |
| `T1S_PODL_OVCURRENT` | PoDL branch current or temperature above signed window | `SWC-NW-T1S-PODL` | Hardware eFuse trip on branch only; parent `ZCU-*` supply preserved | `0x19`; DID `0xF7A3` |
| `T1S_MIXING_SEGMENT_OPEN` | Segment impedance/cycle supervision indicates open or cut | `SWC-NW-T1S-PLCA` | Fail segment silent; no stale rim actuation commands | `0x19`; no FRER claim on mixing segment (`FP-01`) |
| `T1S_FRAME_CRC_ERROR` | 10BASE-T1S MAC/PHY CRC error counter exceeds signed threshold *(illustrative)* | `SWC-NW-T1S-PLCA` / `SWC-NW-T1S-S2S` | Drop affected frame; E2E safe-value substitution | `0x19` |
| `T1S_LOAD_OVERRUN` | Aggregated segment utilisation exceeds <= 40 percent *(illustrative)* | `SWC-NW-T1S-PLCA` | Police non-safety SOME/IP-SD and AVTP traffic; defer non-safety events | `0x19`; cycle-time telemetry |
| `T1S_TIME_UNQUALIFIED` / `T1S_PLCA_CYCLE_OVERRUN` | `StbM` invalid, 802.3da timestamp fault or measured PLCA cycle above bound | `SWC-NW-T1S-TSYNC` | `T1S_SYNC_UNQUALIFIED`; consumers reject PLCA-time-stamped control decisions | `0x19`; DID `0xF7A5` |
| `T1S_S2S_TRANSLATION_FAULT` / `T1S_AVTP_LATE_FRAME` | E2E/SecOC failure, byte-order mismatch or optional AVTP presentation-time miss | `SWC-NW-T1S-S2S` | Safe-value substitution or drop late frame; recompute E2E/SecOC on translate | `0x19`; DID `0xF7A4` |
| `T1S_AUTH_FAIL` | Failed `0x29` Authentication / `0x27` SecurityAccess or unsigned calibration | `SWC-NW-T1S-DIAG` | Deny write/actuation/flash; retain LKG slot | `0x19`; ISO 14229-1:2026 security event |
| `T1S_CONFIG_CRC` | Signed node/TO/PoDL map CRC or dual-inverted enable mismatch | `SWC-NW-T1S-PLCA` / `SWC-NW-T1S-PODL` / `SWC-NW-T1S-DIAG` | Load LKG signed map; fail segment silent if none valid | `0x19`; UN R156 01 series anti-rollback |

Engineering budget *(illustrative)*: BEACON/TO arbitration overhead <= 0.5 ms + PLCA worst-case node opportunities within measured cycle budget <= 30 ms + translation and E2E/SecOC check <= 5 ms + fail-silent status propagation <= 50 ms. **All cycle-time, burst, jitter and PoDL thermal values are calibration gates**: the 2026 IEEE 802.3 PLCA CFI explicitly flags latency/jitter/scalability limits, so control loops faster than the measured bound stay on CAN FD or TSN-scheduled links (`GAP-01`).

---

## Reality Cross-Check

1. **Standards baseline and approval dates verified from primary task-force pages.** [IEEE P802.3cg Task Force home page](https://www.ieee802.org/3/cg/index.html) confirms IEEE Std 802.3cg-2019 was approved by the IEEE-SA Standards Board on **2019-11-07**; [IEEE P802.3da Task Force home page](https://www.ieee802.org/3/da/index.html) confirms IEEE Std 802.3da-2026 was approved on **2026-02-12**, completing the 10 Mb/s Single Pair Multidrop Segments Enhancement. Therefore 10BASE-T1S + PLCA + multidrop enhancements are published standards, not research concepts, and `ECU-NW-10T1S` replaces the 01c assumption that every rim link is point-to-point 100/1000BASE-T1 or CAN FD/LIN (D7 gap `G11`).
2. **Physical envelope and topology are interoperability-tested, not unlimited.** `NET-TOPO-018` in [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md) records >= 8 PHYs over >= 25 m trunk with stubs <= 10 cm from the [OPEN Alliance 10BASE-T1S Interoperability Test Suite v1.5](https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf), and the shared segment requires PLCA (Clause 148) for bounded access rather than CSMA/CD. PoDL PSE class, wire gauge and thermal margin remain programme calibration items *(assumption)*.
3. **PLCA latency/jitter is the governing safety constraint.** The [2026 IEEE 802.3 July PLCA Call For Interest](https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf) documents that PLCA worst-case access delay, jitter and scalability are too large for tightly bounded control loops; `GAP-01` therefore restricts a single PLCA mixing segment to loops >= 10 ms *(assumption)* and `FP-01` forbids claiming link-level FRER redundancy on a shared mixing segment. Braking, steering, airbag and HV loops remain on G1/G4 islands or CAN FD / TSN scheduled links.
4. **IEEE 1722 S2S is a forward-compatible option, not a series baseline.** The [2026 OEM IEEE Ethernet & IP Automotive Technology Day presentation](https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf) documents OEM convergence on 10BASE-T1S and IEEE 1722, but AUTOSAR R24-11 AP `RS_CM_00004`/`RS_CM_00006` are labelled DRAFT and CP `IEEE1722Tp` is CDD-only without RTE (`GAP-16`, `GAP-19`, `FP-07`). `REQ-T1S-FR-002` and `REQ-T1S-IF-003` therefore keep CP Translation SWC + SOME/IP + E2E + SecOC as baseline and gate ACF TSCF/NTSCF carriage on measured conformance.
5. **Shared-medium security cannot rely on per-link MACsec.** Because the 10BASE-T1S segment is half-duplex and shared, endpoint authenticity and freshness are enforced per PDU with AUTOSAR SecOC MAC plus E2E CRC/counter/DataID, and node IDs/services are restricted by a signed allowlist. UDS writes and calibration changes use `0x29` Authentication (preferred) or `0x27` SecurityAccess (legacy) under [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), which keeps the two services distinct; DoIP routing follows [ISO 13400-2:2025](https://www.iso.org/standard/87961.html) with TLS enablement per OEM CSMS/TARA.
6. **Catalogue deviation and governance.** `ECU-NW-10T1S` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is allocated to the existing `ZCU-*` / edge gateway host as a bridge partition rather than an invented physical ECU. `ECU-NW-CGW` remains the CP/AP S2S authority, `ECU-NW-SW` remains the TSN backbone switch, and `ECU-NW-TSYNC` remains the vehicle time authority.
7. **Open calibration ledger.** Signed node/TO map, coordinator candidate list, BEACON/TO timer, burst count, starvation limit, PoDL class/wattage, cable gauge, eFuse trip threshold, thermal derate table, measured PLCA cycle time and jitter, <= 40 percent load target, <= 30 ms loop budget, <= 50 ms status FTTI, time uncertainty bound, DID `0xF7A0`..`0xF7A5` / RID `0x0318`..`0x0319`, and ASIL-B(D) allocation are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, silicon selection and vehicle HIL measurement. ASIL targets and FFI follow ISO 26262-9:2018 Clause 5.4.9 / Table 1 SEooC caveats; ISO 21448:2022 SOTIF informs false-negative rim-signal detection *(assumption)*; UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS and signed calibration/RXSWIN.
8. **Live web verification limitation.** Two `websearch` calls for 10BASE-T1S/PLCA/PoDL/IEEE 1722 returned HTTP 429 during this session; `ctx_index` URL fetches to `standards.ieee.org` returned HTTP 403. Primary HTML pages at `ieee802.org` and the OPEN Alliance interoperability PDF were retrieved successfully via `ctx_index` fallback; all other primary URLs are carried from the repository's 2026-12-26 web-verified corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md), [network-topology-gap-analysis.md](../audits/network-topology-gap-analysis.md), [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md), [07-zonal-gateways-and-hpc.md](../web-evidence/07-zonal-gateways-and-hpc.md)). Direct clause-level re-verification of IEEE 802.3cg-2019 Clauses 147/148, IEEE 802.3da-2026 and the 2026 PLCA CFI text remains an open evidence gap.

---

## References

All sources accessed **2026-12-26**. Standards-body, consortium and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. IEEE 802.3cg Task Force — home page (approval of IEEE Std 802.3cg-2019 on 2019-11-07) — https://www.ieee802.org/3/cg/index.html (accessed 2026-12-26)
2. IEEE 802.3da Task Force — home page (approval of IEEE Std 802.3da-2026 on 2026-02-12, 10 Mb/s Single Pair Multidrop Segments Enhancement) — https://www.ieee802.org/3/da/index.html ; objectives — https://www.ieee802.org/3/da/802d3da_objectives.pdf (accessed 2026-12-26)
3. IEEE SA — IEEE Std 802.3cg-2019, 10 Mb/s Single Pair Ethernet (10BASE-T1S/T1L PHY, PLCA) — https://standards.ieee.org/ieee/802.3cg/7308/ (accessed 2026-12-26)
4. IEEE SA — IEEE Std 802.3da-2026, 10 Mb/s Single Pair Multidrop Segments Enhancement — https://standards.ieee.org/ieee/802.3da/10282/ (accessed 2026-12-26)
5. IEEE 802.3 — July 2026 PLCA Multidrop Latency, Jitter and Scalability Enhancements Call For Interest — https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf (accessed 2026-12-26)
6. OPEN Alliance — 10BASE-T1S Interoperability Test Suite v1.5 (>= 8 PHYs, >= 25 m trunk, stubs <= 10 cm, PLCA configuration) — https://opensig.org/wp-content/uploads/2024/03/OA_10BASE-T1S_Interoperability_Test_Suite_v1.5.pdf (accessed 2026-12-26)
7. IEEE Ethernet & IP Automotive Technology Day 2026 — OEMs' EE Architectures getting closer to adopt 10BASE-T1S and IEEE 1722 — https://standards.ieee.org/wp-content/uploads/2026/10/D1_09_Hari-Parmar_OEMs-EE-Architectures-getting-closer-to-adopt-10BASE-T1S-and-IEEE-1722.pdf (accessed 2026-12-26)
8. IEEE SA — IEEE Std 1722-2016 (superseded by 1722-2025), AVTP transport for time-sensitive applications — https://ieeexplore.ieee.org/document/7782716 ; https://standards.ieee.org/ieee/1722/5979/ (accessed 2026-12-26)
9. IEEE SA — IEEE Std 802.1AS-2025 (gPTP), IEEE Std 802.1DG-2025 (automotive TSN profile) — https://standards.ieee.org/ieee/802.1AS/11968 ; https://standards.ieee.org/ieee/802.1DG/7480 (accessed 2026-12-26)
10. IEEE SA — IEEE Std 802.3bu (PoDL), IEEE Std 802.3bw-2015 (100BASE-T1), IEEE Std 802.3bp-2016 (1000BASE-T1) automotive Ethernet overview — https://standards.ieee.org/beyond-standards/time-sensitive-networking-for-automotive-in-vehicle-communications (accessed 2026-12-26)
11. AUTOSAR R24-11 — Explanation of Layered Software Architecture (CP Translation Software Component, byte-order note) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
12. AUTOSAR R24-11 — Requirements on Communication Management (`RS_CM_00004`, `RS_CM_00006` labelled DRAFT) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf (accessed 2026-12-26)
13. AUTOSAR R24-11 — Specification of IEEE1722 Transport Protocol Module (`IEEE1722Tp`, CDD-only limitation, no RTE) — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf ; FO Requirements on IEEE 1722 — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_IEEE1722.pdf (accessed 2026-12-26)
14. AUTOSAR FO R24-11 — E2E Protocol Specification and CP Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf ; https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
15. AUTOSAR AP R24-11 — Release Overview (current release R26-11 published 2026-12-01) — https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf (accessed 2026-12-26)
16. ISO — ISO 14229-1:2026, Unified diagnostic services (`0x27` SecurityAccess distinct from `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
17. ISO — ISO 13400-2:2025, DoIP (routing activation, optional TLS) — https://www.iso.org/standard/87961.html ; ISO 15765-2 UDSonCAN — https://www.iso.org/standard/43640.html (accessed 2026-12-26)
18. ISO — ISO 26262-3:2018, ISO 26262-4:2018, ISO 26262-9:2018 Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68391.html (accessed 2026-12-26)
19. ISO — ISO 21448:2022 (SOTIF) — https://www.iso.org/standard/77490.html ; ISO/SAE 21434:2021 (cybersecurity engineering) — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE — UN Regulation No. 155 [2025/5] (CSMS) — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
21. UNECE — UN Regulation No. 156 01 series (SUMS, in force 2026-06-04) — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
22. UNECE — UN Regulation No. 10, EMC — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO — ISO 16750-1:2023 and ISO 16750-2:2023 (environmental and electrical loads) — https://www.iso.org/standard/77578.html ; https://www.iso.org/standard/76119.html (accessed 2026-12-26)

---

*End of ECU-NW-10T1S dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/check_repo.mjs`, `scripts/validate-mermaid.mjs`, `scripts/check-forbidden-tokens.mjs`.*

