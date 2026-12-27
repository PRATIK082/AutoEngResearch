# ECU-NW-TSYNC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-TSYNC` is the **vehicle gPTP grandmaster and time-integrity authority** of the SDV backbone. It disciplines a vehicle-wide precision clock from GNSS 1PPS with OCXO/TCXO holdover, transmits **IEEE 802.1AS-2025** `Sync`, `Follow_Up` and `Announce` over the automotive TSN profile (`802.1DG-2025`), distributes an AUTOSAR `StbM` time base and CAN time-sync reference, and — for ADS-grade variants — implements **dual-domain hot standby** per IEEE 802.1ASdm-2024 (consolidated into IEEE 802.1AS-2025 Clause 18) with a secondary domain hosted at `HPC-ADAS`, an interworking function (IWF), `Drift_Tracking` TLV and time-integrity skew rejection. Its governing rule is *invalid time is worse than no time*: on GNSS spoof/plausibility failure, phase/frequency discontinuity or dual-domain skew violation, consumers receive an explicit `syncStatus` invalidation and `HPC-ADAS` rejects time-stamped fusion frames and requests minimal-risk manoeuvre over the independent safety channel ([sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4; [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-GPTP-GM` | gPTP Primary Grandmaster & Time Transmitter | IEEE 802.1AS-2025, BTCA / external port configuration, 802.1DG-2025 | ASIL-D timebase *(illustrative)* |
| `SWC-NW-GPTP-HSBY` | Dual-Domain Hot Standby, IWF & Skew Rejection | IEEE 802.1ASdm-2024, IEEE 802.1AS-2025 Clause 18, `Drift_Tracking` TLV | ASIL-D *(ADS variant)* |
| `SWC-NW-TSYNC-GNSS` | GNSS 1PPS Plausibility & OCXO/TCXO Holdover | GNSS timing integrity *(assumption)*,IEEE 802.1AS-2025 time integrity | ASIL-D / SEC |
| `SWC-NW-TSYNC-STBM` | StbM Time Base, CAN Reference & Sync Status | AUTOSAR StbM, `TimeBaseIndication`, E2E, Dem/IdsM | ASIL-D *(assumption)* |

Operating principle: on authenticated wake (`UC-TSYNC-001`, traced to `UC-NW-001` and `UC-NW-005`), the GNSS/oscillator module qualifies 1PPS plausibility before disciplining the PHC. `SWC-NW-GPTP-GM` establishes the primary gPTP domain over statically configured ports (ADS variants) or BMCA/BTCA *(volume variants)*, while `SWC-NW-GPTP-HSBY` maintains the secondary hot-standby domain created at `HPC-ADAS`, evaluates domain quality and drift-tracking TLVs, and runs the interworking function that transforms two synchronized times into one application time. `ECU-NW-SW` transits both domains with residence-time correction; `SWC-NW-TSYNC-STBM` publishes `StbM` time, `syncStatus` (synced / holdover / free-running / invalid) and a CAN time-sync reference. On primary GM loss, the IWF selects the secondary domain without BMCA re-election; on dual-domain skew or oscillator holdover expiry, `syncStatus` becomes invalid and ADS fusion rejects stamped frames. Braking, steering, airbag, HV contactor and propulsion inhibition remain on G1/G4 local safety islands.

```mermaid
flowchart LR
  GNSS["GNSS receiver 1PPS and time-of-day"]
  OSC["OCXO TCXO holdover oscillator"]
  GM["ECU-NW-TSYNC primary grandmaster"]
  GM2["HPC-ADAS secondary gPTP domain"]
  SW["ECU-NW-SW dual-domain gPTP transit"]
  STB["AUTOSAR StbM and CAN time reference"]
  HPC["HPC-ADAS fusion and ZCU HPC end stations"]
  SAFE["ECU-SY-SAFE and G1 G4 safety islands"]
  GNSS --> GM
  OSC --> GM
  GM -->|"Primary domain Sync Follow Up Announce"| SW
  GM2 -->|"Secondary domain hot standby"| SW
  SW -->|"Dual domain time and discontinuity flags"| HPC
  GM --> STB
  HSBY["SWC-NW-GPTP-HSBY IWF and skew check"] --> STB
  STB -->|"syncStatus flag"| HPC
  STB -->|"Supervision only"| SAFE
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-005`, `UC-NW-007`, `REQ-NW-PERF-001`, `REQ-NW-IF-004`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-TSYNC` resolves to **G3 + G4 (`SHARED`)** on `HPC-CENTRAL` with an independent GNSS/oscillator board boundary and a strict G1 boundary.

| Gate | Criterion | Application to `ECU-NW-TSYNC` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Time authority enables fusion validity; it does not close brake/steer/HV loops. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; TSYNC provides a CAN time-sync reference only. |
| `G3` | Cross-zone timebase, orchestration, dual-domain arbitration | **Primary.** gPTP grandmaster, hot standby, IWF and `StbM` distribution execute on `HPC-CENTRAL`. |
| `G4` | Safety redundancy / variant portability | **Shared.** Independent GNSS/OCXO, dual-domain hot standby, holdover and explicit `syncStatus` invalidation. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy CAN time consumers receive the synchronised reference; no algorithm re-hosting. |

```mermaid
flowchart TD
  START["New timing domain or time consumer"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O"}
  G3{"Vehicle wide timebase or dual domain"}
  G4{"Redundancy and holdover required"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU"]
  TSYNC["G3 plus G4 host at ECU-NW-TSYNC"]
  REF["G5 feed CAN time reference only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| TSYNC
  G3 -->|"No"| G5
  G5 -->|"Yes"| REF
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` time-sync partition plus GNSS receiver and OCXO/TCXO holdover board | Catalogue §8; [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| SoC class | HPC partition with PHC/timestamping Ethernet MAC, GNSS 1PPS input, OCXO/TCXO, HSM for time-integrity authentication; redundant supply domain | *(illustrative class)* pending variant BOM |
| OS / stack | AUTOSAR AP R24-11 `ara::com` + StbM, `IEEE 802.1AS-2025` gPTP daemon (dual-domain, hot standby, Drift_Tracking TLV), CP `StbM` peer for CAN time reference; `Dem`/`Dcm`/IdsM | IEEE 802.1AS-2025; AUTOSAR AP R24-11, accessed 2026-12-26 |
| Bus / PHY | 100/1000BASE-T1 PHC timestamped ports through `ECU-NW-SW`; CAN FD time-sync reference to rim buses; GNSS 1PPS | IEEE 802.3bw/bp; IEEE 802.1AS-2025 |
| Electrical | Independent filtered supply for GNSS/OCXO; 9–16 V nominal, cold-crank from 6 V *(illustrative)*; <= 30 mA whole-vehicle parked target *(illustrative)* | `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / power | Time partition + GNSS/OCXO 2–5 W *(illustrative)*; junction <= 125 °C *(silicon class limit)*; shared `HPC-CENTRAL` cold plate | `REQ-NW-ENV-001`; *(illustrative)* |
| Holdover / memory | OCXO/TCXO holdover <= 30 s *(illustrative; field report shows 180 ms gPTP recovery vs 50 ms budget assumption)*; dual-inverted time-quality state | *(illustrative / assumption)* |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-TSYNC` |
|---|---|
| `VAR-CEV-001` (battery electric) | Primary GNSS-disciplined GM + secondary domain at `HPC-ADAS`, IWF, Drift_Tracking TLV, skew rejection, `StbM` + CAN reference. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Same dual-domain ADS-grade timebase *(assumption)*; extended GNSS spoof plausibility for V2X-assisted positioning. |
| `VAR-CVAN-001` (commercial van) | Single primary gPTP domain with BMCA/BTCA peer fallback and OCXO holdover; dual-domain hot standby disabled *(assumption)*. |

All variants share one `syncStatus` contract (`SYNCED`, `HOLDOVER`, `FREE_RUNNING`, `TIME_INVALID`) and one signed time-calibration parameter set; variants select configuration at boot from the active A/B slot with last-known-good fallback (`REQ-TSYNC-CFG-001`).

---
