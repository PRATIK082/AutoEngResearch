# ECU-AD-DC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-DC` is the central ADAS/ADS domain coordinator and compute host on `HPC-ADAS`. It consolidates ISO 23150 logical sensor streams, builds a domain-level object and scene model, arbitrates active ADAS/ADS modes and ODD validity, and supervises planning/control requests up to a minimal risk manoeuvre (MRM). Three primary software components implement this dossier: `SWC-DC-SENSOR-SYNC` (Sensor Abstraction & Time-Sync), `SWC-DC-FUSION-WORLD` (Perception Fusion & Object/Scene Model) and `SWC-DC-PLAN-MRM` (Planning/Control & MRM Supervisor).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Central ADAS Domain Controller | `ECU-AD-DC`, `WEB-B` inventory, catalogue line 92 |
| Host | `HPC-ADAS` (upper compute); supervisor path on `SAFETY-ISLAND` | Catalogue; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2 |
| SoC class | High-end ADAS SoC class, multi-CPU/NPU/GPU + lockstep safety MCU on separate island; generic class only *(illustrative selection)* | Catalogue; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 (`ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf`), AUTOSAR CP on safety island and ZCU rim, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5, DoIP + UDS/SOVD | AUTOSAR AP R24-11 Release Overview and SWS SensorInterfaces; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for mode/ODD/MRM arbitration; ASIL-B/D decomposition for perception; SIL-3 *(illustrative)* when L3 `ECU-AD-ADS` channel is active | ISO 26262-3:2018; ISO 21448:2022; UN R157 Rev.1 |
| Placement | `HPC` primary with `SHARED` supervisor; governing gates **G3 + G1 + G4** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | KL30 domain feed plus independent safety-island KL30 branch; *(assumption)* 12–45 W nominal and 65 W peak for the ADAS SoC board; *(assumption)* thermal derate of QM/NPU inference above 95 °C junction and safety-island-preserving shutdown at 125 °C; cold-crank dip rides through on bulk capacitance *(assumption: >=10 ms)* | ISO 16750-1:2023 environmental stress framework; exact numbers are engineering assumptions, not supplier data |
| Memory / compute | *(assumption)* 16–32 GB LPDDR5 with ECC and 256 GB automotive eMMC/UFS A/B slots; *(assumption)* 30–50 % NPU headroom reserved for L3 dual-diverse inference | *(assumption)* platform sizing; FFI budgets must be measured on target |
| Timing envelope | Sensor-to-motion-request FTTI *(illustrative)* 100–150 ms end-to-end, ASIL-D supervisor sub-chain <20 ms *(illustrative)*; DC internal cycle *(assumption)* 20 ms for sync/fusion, 10 ms for planning/MRM boundary; gPTP AVB target +/-500 ns over 7 hops at 100 Mb/s (sourced as AVB target, not a capture-skew guarantee) | [D3 domain spec](../domains/03-adas-autonomous-driving.md) §3 quantitative envelope; AUTOSAR R24-11 TSN EXP |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-DC` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **Yes for the MRM arbitration and supervisor boundary**; no for raw sensor ingestion and comfort ADAS | The hard real-time emergency path executes on the independent lockstep `SAFETY-ISLAND` (`ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-SY-SAFE`) with separate power, clock and CAN FD channel; `ECU-AD-DC` never owns final brake/steer authority |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for `ECU-AD-DC`; yes for sensor terminations | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps; ISO 23150 logical objects travel over TSN |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Cross-zone sensor fusion, scene model, mode arbitration, ODD management and planner run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes for L3/L4 and variant portability** | `SHARED` split: `ECU-AD-DC` primary HPC partition plus independent island supervisor; vECU portability across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` manifests |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at the sensor SEooC boundary** | Sensor front-end object generation stays inside G5 sensor partitions; integration occurs at the ISO 23150 logical interface with documented assumptions of use (ISO 26262-8:2018) |

### 1.2 Variant Applicability

| Variant | ADAS/ADS content on `ECU-AD-DC` | Supervisor / gate implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | Front camera + front/corner radar + USS; L2 AEB/ACC/LKA/BSM/parking, TSR and SVC advisory; LiDAR, night vision and L3 dual-compute `ECU-AD-ADS` optional | G3 primary; G1 island remains mandatory for AEB emergency supervision |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Full sensor suite including LiDAR and surround cameras; L2+ highway assist; optional L3 ALKS inside motorway ODD | G3 + G4 with dual-diverse inference and DMS readiness gate |
| `VAR-CVAN-001` *(assumption: commercial van)* | Radar/camera/USS focus, load-aware stopping-distance calibration, UN R151/R152-oriented BSIS/AEBS tuning; L3 disabled | G3 + G1; G5 supplier SEooC reuse for commercial braking interface |

### 1.3 Relation to `ECU-AD-SF` and the Safety Island

The catalogue defines `ECU-AD-SF` as a **Sensor Fusion vECU** on an `HPC-ADAS` ADAS SoC partition (ASIL-D, DDS + gPTP, placement `HPC`), *not* the independent safety island. The independent safety island is the separate `SAFETY-ISLAND` host carrying `ECU-AD-CTRL`, the redundant `ECU-AD-CA` instance and `ECU-SY-SAFE`. The boundary is therefore:

- `ECU-AD-SF` publishes the primary ISO 23150-derived surround/world model to `ECU-AD-DC`; `SWC-DC-SENSOR-SYNC` performs ingress validation and `SWC-DC-FUSION-WORLD` performs domain-level consolidation plus a diverse safety-object plausibility check (no single ECU-AD-SF object is trusted without cross-modality evidence).
- `ECU-AD-DC` publishes `ModeArbitration`, `SensorHealth` and `ODDStatus` SOME/IP services plus the DDS health topic; `ECU-AD-CTRL` on the island performs independent envelope checking, dual-channel comparison and MRM command encoding.
- On HPC SoC, hypervisor, DDR, gPTP or power fault in `ECU-AD-DC` or `ECU-AD-SF`, the safety island retains its own clock, power branch and CAN FD transceiver and transitions to MRM / SAFE_STOP independently (ISO 26262-4:2018 technical safety concept, freedom from interference per ISO 26262-6:2018 practice).

---
