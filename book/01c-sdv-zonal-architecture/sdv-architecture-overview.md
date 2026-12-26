# SDV Four-Zone + Dual-HPC Architecture Overview

**Level:** DOM / SYS.1 / SYS.2  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Related:** [Zonal allocation matrix](./zonal-allocation-matrix.md), [SoC and compute platforms](./soc-and-compute-platforms.md), [Protocol and stack matrix](./protocol-and-stack-matrix.md), [Vehicle flows and sequence diagrams](./vehicle-flows-and-sequence-diagrams.md), [Level chain](./level-chain.md), [Domain vs zonal](../01-vehicle-ee-architecture/domain-vs-zonal.md), [Power modes](../01-vehicle-ee-architecture/power-modes.md), [Vehicle variants](../01b-vehicle-variants/README.md), [Network topologies](../03b-networks/README.md)

---

## 1. Architecture thesis

A legacy luxury vehicle distributes 70–150 functions across standalone ECUs, one box per feature, wired point-to-point across CAN, LIN, FlexRay and MOST. An SDV zonal architecture consolidates **I/O termination and local actuation into four zonal controllers** (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`), places **high-performance compute in two upper HPCs plus one middle orchestration HPC** (`HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL`), and keeps **safety-critical, time-deterministic and high-current control local** (braking, steering, airbag, HV energy) so that latency, ASIL isolation and fail-safe behaviour remain certifiable.

The consequence is a three-way software placement decision for every application:

1. **Edge-local (ECU):** hard real-time control, sensor pre-processing, actuator closed loop, safety watchdog, fail-safe state (e.g. ESC, SRS, MCU, EPS, EPB, matrix headlight driver).
2. **Zonal controller (ZCU):** regional I/O aggregation, LIN/CAN FD gateway, local power distribution and eFuse, body/comfort logic migrated from discrete ECUs, local diagnostics and OTA staging, zone-level fail-operational supervision.
3. **HPC / central compute (HPC-CENTRAL, HPC-ADAS, HPC-COCKPIT):** sensor fusion, ADAS/ADS planning, vehicle orchestration, energy/thermal optimisation, cockpit graphics/services, OTA campaign management, fleet connectivity, vehicle health and cybersecurity analytics.
4. **Shared / distributed logic:** state machines and safety monitors split across hosts with explicit arbitration, e.g. torque request arbitration (`VCU` + `HPC-CENTRAL` + `ESC`), drive-mode state (`HPC-CENTRAL` + `ZCU-*`), or fail-operational braking (`HPC-ADAS` request + `BBW` local execution + `BBW-RED` backup).

## 2. Physical topology

```mermaid
flowchart TB
  subgraph UPPER["Upper HPC tier (high-performance compute)"]
    HPC_ADAS["HPC-ADAS / ADAS / ADS fusion, planning, fail-operational"]
    HPC_COCKPIT["HPC-COCKPIT / IVI, cluster, HUD, RSE, graphics"]
  end
  subgraph MIDDLE["Middle orchestration tier"]
    HPC_CENTRAL["HPC-CENTRAL / Vehicle orchestration, energy, OTA, VHM, CGW"]
    BB["Backbone Ethernet TSN 10G / 1G / gPTP grandmaster, redundant ring"]
  end
  subgraph ZONES["Four zonal controllers"]
    ZCU_FL["ZCU-FL / front-left I/O, lighting, door, seat"]
    ZCU_FR["ZCU-FR / front-right I/O, heat pump, front radar and camera rim"]
    ZCU_RL["ZCU-RL / rear-left I/O, door, seat, EPB"]
    ZCU_RR["ZCU-RR / rear-right I/O, tailgate, rear lighting"]
  end
  subgraph SAFETY["Deterministic safety island (local, hard-wired)"]
    ESC["ECU-CH-ESC / ABS"]
    SRS["ECU-CH-SRS / ACM"]
    EPS["ECU-CH-EPS"]
    BBW["ECU-CH-BBW + ECU-CH-BBW-RED"]
    MCU["ECU-PT-MCU + ECU-PT-BMS"]
  end
  HPC_ADAS -- "10GBASE-T1 TSN" --> BB
  HPC_COCKPIT -- "1/10GBASE-T1" --> BB
  HPC_CENTRAL -- "1/10GBASE-T1" --> BB
  BB -- "1000/100BASE-T1" --> ZCU_FL
  BB -- "1000/100BASE-T1" --> ZCU_FR
  BB -- "1000/100BASE-T1" --> ZCU_RL
  BB -- "1000/100BASE-T1" --> ZCU_RR
  ZCU_FL -- "CAN FD / LIN" --> SAFETY
  ZCU_FR -- "CAN FD / LIN" --> SAFETY
  ZCU_RL -- "CAN FD / LIN" --> SAFETY
  ZCU_RR -- "CAN FD / LIN" --> SAFETY
  HPC_ADAS -. "Direct ASIL-D safety channel" .-> BBW
  HPC_ADAS -. "Direct ASIL-D safety channel" .-> EPS
  MCU -- "HV safety interlock + CAN FD" --> ESC
```

**Reference IDs:** `DOM-SDV-001`, `SYS1-SDV-001`, `SYS2-SDV-001` in [level-chain.md](./level-chain.md). Topologies `NET-TOPO-001..016` are catalogued in [book/03b-networks/README.md](../03b-networks/README.md); variant mappings `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` are in [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md).

## 3. Software placement decision rule

For each application `A`, evaluate the following ordered gates (documented per entry in [zonal-allocation-matrix.md](./zonal-allocation-matrix.md)):

| Gate | Question | If yes |
|---|---|---|
| G1 | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Edge ECU** (local real-time, no Ethernet dependency) |
| G2 | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching? | **ZCU** of that physical zone |
| G3 | Cross-zone fusion, optimisation, graphics, cloud/PKI, OTA campaign or ADAS planning? | **HPC** (`HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`) |
| G4 | Safety redundancy or OEM variant portability required? | **Shared**: primary on HPC/ZCU, supervisor/backup on edge ECU with independent power and clock |
| G5 | Legacy supplier black-box algorithm with certified ASIL? | **Keep on dedicated ECU**, integrate via secured gateway (avoid recertification) |

Illustrative FTTI and latency gates: ASIL-D braking/steering < 10–20 ms *(illustrative)*, body comfort 50–300 ms *(illustrative)*, infotainment 100–1000 ms *(illustrative)*; confirm against OEM HARA/TARA and timing analysis.

## 4. Network and compute hierarchy

| Tier | Technology | Typical rate | Safety / security | Primary users |
|---|---|---|---|---|
| Backbone | Automotive Ethernet 10GBASE-T1 / 1000BASE-T1, TSN (802.1Qbv, 802.1Qci, 802.1AS gPTP), redundant ring | 1–10 Gbit/s | MACsec, E2E, frame replication/elimination (802.1CB) | HPC↔HPC, HPC↔ZCU |
| Zone access | 1000/100BASE-T1, CAN FD (ISO 11898-1), CAN XL where required | 0.1–1 Gbit/s / 0.5–8 Mbit/s | SecOC, CAN E2E profile, per-zone VLAN | ZCU↔smart sensors/actuators |
| Edge / sensor | LIN 2.2A (ISO 17987), CAN FD, FlexRay (legacy), GMSL/FPD-Link or automotive camera serial | 19.2 kbit/s–10+ Gbit/s | Local CRC / parity / frame counter | switches, motors, lighting, cameras, radar |
| Service layer | SOME/IP + SOME/IP-SD, DDS (ADS), DoIP (ISO 13400), UDS (ISO 14229), gPTP, TSN | — | TLS 1.3, SecOC, MACsec, UCM signed packages | service discovery, diagnostics, OTA |

See [protocol-and-stack-matrix.md](./protocol-and-stack-matrix.md) for the full stack per ECU family.

## 5. Power modes, failover and safe state

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_VEHICLE: Wake CAN/Ethernet + IG_ON
  BOOT_VEHICLE --> ACTIVE: All ZCU + HPC heartbeats OK
  ACTIVE --> DEGRADED_ZONE: ZCU heartbeat loss / eFuse trip
  ACTIVE --> DEGRADED_ADAS: HPC-ADAS fault / sensor disagreement
  DEGRADED_ZONE --> ACTIVE: Zone restart + state resync
  DEGRADED_ADAS --> SAFE_STOP: Minimal Risk Manoeuvre complete
  DEGRADED_ZONE --> SAFE_STOP: Braking/steering path unavailable
  ACTIVE --> PARK: IG_OFF + stay-alive retention
  PARK --> OFF: Quiescent timer / 12V low
  SAFE_STOP --> PARK: Hazard cleared + driver acknowledgement
```

- **Power modes:** `OFF`, `BOOT_VEHICLE`, `ACTIVE`, `DEGRADED_ZONE`, `DEGRADED_ADAS`, `SAFE_STOP`, `PARK`; detailed transitions and quiescent budgets in [modules/02-power-modes-and-energy-orchestration.md](./modules/02-power-modes-and-energy-orchestration.md).
- **Zone failover:** a ZCU loss must not remove braking, steering or propulsion control; deterministic channels remain on local ECUs with independent supply. See [modules/01-zone-io-and-actuation.md](./modules/01-zone-io-and-actuation.md) and [vehicle-flows-and-sequence-diagrams.md](./vehicle-flows-and-sequence-diagrams.md).
- **OTA and rollback:** signed A/B slots per HPC and ZCU, UCM orchestration, golden image fallback; see [modules/07-ota-and-software-lifecycle.md](./modules/07-ota-and-software-lifecycle.md).

## 6. Why 153 canonical entries (and not 58)

The user's 58-item list is a strong functional starting point but omits: (a) redundant safety channels required for fail-operational braking/steering, (b) multi-instance ECUs in real cars (four door modules, three seat modules, left/right matrix headlights, multi-cell BMS slaves), (c) SDV-native virtual ECUs and service-oriented compute partitions, (d) central networking/time-sync/cybersecurity/OTA/diagnostics hosts, and (e) charging, thermal-loop and low-voltage power orchestration required by modern EVs. Deduplicating the two supplied high-end inventories and adding these derived functions produces **153 canonical entries** — ~2.64× the user's baseline. Every derivation is listed in [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md) and [ecu-master-catalogue.md](./ecu-master-catalogue.md).

## 7. Reality cross-check

- Production high-end vehicles commonly contain 70–150 ECUs depending on consolidation level; the 153-entry catalogue is an **architecture-level engineering superset** covering ICE, HEV, BEV and SDV variants, not a claim about any single production model.
- Exact SoC part numbers, ASIL ratings, FTTI values, bus loads and quiescent currents are **illustrative** unless a specific public datasheet or regulation is cited; see [soc-and-compute-platforms.md](./soc-and-compute-platforms.md) and [docs/reality-check/REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md).
- Consolidation trends (domain → zonal → central HPC) and virtual ECUs are consistent with the prior research corpus (`research/` 289 records) and [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md).

## 8. References

- ISO 26262:2018 (Road vehicles — Functional safety), ISO/SAE 21434:2021 (Cybersecurity engineering), UNECE R155/R156, ISO 14229 (UDS), ISO 13400 (DoIP), ISO 11898 (CAN FD / CAN XL), ISO 17987 (LIN), IEEE 802.1AS / 802.1Qbv / 802.1Qci / 802.1CB (TSN), AUTOSAR Classic Platform & Adaptive Platform specifications (accessed 2026-12-26).
- Public SoC and platform documentation: Infineon AURIX TC3x/TC4x, NXP S32E/S32G/S32Z, Renesas R-Car, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride (accessed 2026-12-26); catalogued in [soc-and-compute-platforms.md](./soc-and-compute-platforms.md).
