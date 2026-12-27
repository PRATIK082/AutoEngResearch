# ECU-NW-SW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-sw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-sw.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-SW` is the **deterministic TSN switch fabric** of the SDV backbone. It interconnects the four corner zone controllers (`ZCU-FL/FR/RL/RR`), `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-BGW`, `ECU-NW-TSYNC` and the three HPCs over two physically diverse backbone planes (ring A / ring B *(assumption)*). Its governing rule is *bounded latency and fail-operational transport without hosting vehicle control*: scheduled 802.1Qbv windows, 802.1Qci ingress policing, 802.1CB frame replication and elimination (FRER) and gPTP residence-time correction are transport mechanisms only; G1/G4 safety islands retain actuator loops locally ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-TSN-CFG` | Signed Traffic-Matrix & GCL Configuration Manager | IEEE 802.1DG-2025, 802.1Qbv, 802.1Qci, 802.1CB | ASIL-B / CRC |
| `SWC-NW-TSN-FWD` | Time-Aware Forwarding & Preemption Scheduler | IEEE 802.1Qbv-2015, 802.1Q-2022, 802.1Qbu / 802.3br | ASIL-B / class-A window |
| `SWC-NW-TSN-PSFP` | Per-Stream Policing & FRER Redundancy Engine | IEEE 802.1Qci-2017, 802.1CB-2017, 802.1CBdb-2021 | ASIL-B / fail-operational |
| `SWC-NW-TSN-PTIME` | gPTP Transit, PHC & Dual-Domain Time Distribution | IEEE 802.1AS-2025, 802.1ASdm-2024, 802.1DG-2025 | ASIL-D timebase transit *(assumption)* |

Operating principle: on authenticated wake (`UC-SW-001`, traced to `UC-NW-001` and `UC-NW-004`), the switch verifies the CRC of its signed traffic matrix, GCL, Qci filter and FRER stream-identification tables before enabling ports. Once `ECU-NW-TSYNC` provides a valid gPTP timescale, `SWC-NW-TSN-PTIME` aligns the per-port PHC and applies residence-time correction for both primary and secondary gPTP domains *(ADS variant)*. During `RUN`, `SWC-NW-TSN-FWD` opens 802.1Qbv class-A gates on the common timebase; `SWC-NW-TSN-PSFP` polices ingress streams against measured burst envelopes and replicates safety-critical streams over rings A/B with sequence-number-based elimination at the listener. On plane loss, schedule CRC mismatch or gPTP sync invalidation, the switch falls back to last-known-good schedules or plane B, and publishes a degraded `syncStatus` / plane-health flag; `HPC-ADAS` rejects unsynchronised sensor frames and local G1/G4 loops stay unaffected.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR zone uplinks"]
  FW["ECU-NW-FW MACsec and trust zones"]
  CGW["ECU-NW-CGW S2S and DoIP"]
  GM["ECU-NW-TSYNC primary and secondary gPTP"]
  SW["ECU-NW-SW dual TSN plane switch"]
  HPC["HPC-CENTRAL HPC-ADAS HPC-COCKPIT"]
  SAFE["G1 G4 local safety islands"]
  ZCU -->|"100 or 1000BASE-T1 ring A and B"| SW
  GM -->|"802.1AS Sync Follow Up Announce"| SW
  FW -->|"MACsec protected VLANs"| SW
  SW -->|"802.1Qbv class A gates and Qci policing"| CGW
  SW -->|"802.1CB FRER over disjoint planes"| HPC
  SW -->|"Dual domain gPTP transit and sync status"| HPC
  CGW -->|"Supervision flags only"| SAFE
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-004`, `UC-NW-005`, `REQ-NW-FR-003`, `REQ-NW-CFG-002`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-SW` resolves to **G3 + G4 (`SHARED`)** on `HPC-CENTRAL`, with a G1 boundary.

| Gate | Criterion | Application to `ECU-NW-SW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Switch schedules transport class-A frames; it never executes actuator control or safe-state arbitration. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; switch provides zone uplinks only. |
| `G3` | Cross-zone fusion, deterministic backbone, time distribution | **Primary.** Qbv/Qci/CB, gPTP transit and mirror port execute here. |
| `G4` | Safety redundancy / variant portability | **Shared.** Dual-plane FRER, CRC-protected LKG schedules, redundant supplies and dual-domain time transit. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** No algorithm hosting; legacy traffic is VLAN-policed by Qci. |

```mermaid
flowchart TD
  START["New stream or backbone path"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O channel"}
  G3{"Cross zone deterministic transport"}
  G4{"Fail operational plane redundancy"}
  G5{"Legacy certified black box"}
  EDGE["G1 retain on local safety island"]
  ZONE["G2 allocate to ZCU"]
  SWI["G3 plus G4 implement on ECU-NW-SW"]
  POL["G5 police as ingress stream only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| SWI
  G3 -->|"No"| G5
  G5 -->|"Yes"| POL
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` (dual-plane switch module or integrated switch partition) | Catalogue §8; [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3 |
| SoC class | Multi-gigabit automotive TSN switch silicon with integrated 100BASE-T1 PHYs, non-blocking switch core, TCAM, 802.1AS middleware; representative `SJA1110` | [NXP SJA1110 fact sheet](https://www.nxp.com/docs/en/fact-sheet/SJA1110AUTESFS.pdf), accessed 2026-12-26 *(illustrative silicon selection)* |
| OS / stack | AUTOSAR CP/AP switch-control partition managing IEEE 802.1Q-2022 bridge, 802.1Qbv/Qbu, 802.1Qci, 802.1CB, 802.1AS-2025; AUTOSAR StbM sync-status consumer; `Dem`/`Dcm` for own DFCs | IEEE 802.1DG-2025; AUTOSAR R24-11, accessed 2026-12-26 |
| Bus / PHY | 100BASE-T1 (802.3bw) integrated PHYs, 1000BASE-T1 (802.3bp) and optional 2.5/5/10GBASE-T1 (802.3ch) uplinks; 10GBASE-T1 restricted to ADS/premium *(assumption)* | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4, §6 G1 |
| Electrical | Dual redundant supplies; 9–16 V nominal, cold-crank recovery from 6 V *(illustrative)*; TC10 sleep with whole-vehicle quiescent <= 30 mA *(illustrative)* | `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / power | Switch planes 4–8 W total *(illustrative)*; junction <= 125 °C *(silicon class limit)*; passive heatsink or `HPC-CENTRAL` cold plate | `REQ-NW-ENV-001`; *(illustrative)* |
| Memory budget | <= 1024 GCL entries, <= 2048 Qci stream filters, <= 256 FRER stream pairs per plane *(illustrative)* | *(illustrative)* pending silicon selection |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-SW` |
|---|---|
| `VAR-CEV-001` (battery electric) | Dual TSN planes A/B with Qbv + Qci + FRER on class-A streams, dual-domain gPTP transit, 1000BASE-T1 zone uplinks, IDS mirror. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Dual planes, Qbv/Qci plus FRER on ADAS class-A flows, legacy black-box VLAN policed by Qci; 2.5GBASE-T1 sensor uplink option *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | Single backbone plane with optional FRER and reduced GCL set *(assumption)*; 100/1000BASE-T1 only; disabled dual-domain time *(assumption)*. |

All variants share one signed schedule/stream-matrix schema; variants select CRC-protected parameter sets at boot with last-known-good fallback (`REQ-SW-CFG-001`).

---
