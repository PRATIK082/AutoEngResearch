# ECU-NW-10T1S Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-10t1s.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-10t1s.md).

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
