# ECU-NW-CGW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-cgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-cgw.md).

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
