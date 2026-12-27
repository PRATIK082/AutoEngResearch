# ECU-AD-SF Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-SF` is the central time-aligned sensor-fusion vECU on `HPC-ADAS`. It subscribes to ISO 23150-1/-2/-20 logical sensor services via AUTOSAR AP `ara::adi::sensoritf`, validates capability vectors and E2E/freshness, compensates sensor capture timestamps to the 802.1AS domain timebase, associates multi-modal detections into persistent tracks and free-space/occupancy grids, and publishes a single `WorldModel` with per-source degradation flags. Three software components implement this dossier: `SWC-SF-TIME-E2E` (ADI Ingress, Time Alignment & E2E), `SWC-SF-TRACK-FUSE` (Multi-Modal Association & Track Fusion) and `SWC-SF-HEALTH-WORLD` (World Model & Health Publication).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Sensor Fusion vECU | `ECU-AD-SF`, `DERIVED`, catalogue line 96 |
| Host | `HPC-ADAS` (ADAS SoC partition); independent emergency evaluation on `SAFETY-ISLAND` | Catalogue line 96; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9 |
| SoC class | ADAS SoC partition with NPU/GPU and lockstep safety MCU on separate island *(illustrative generic class)* | Catalogue line 96; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 `ara::com` (DDS + SOME/IP + SD), `ara::adi::sensoritf`, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5 bridge, DoIP + UDS/SOVD | Catalogue line 96; AUTOSAR AP R24-11 SWS SensorInterfaces; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for fusion integrity and safe-state output; ASIL-B/D decomposition for perception with `ECU-AD-CA`/`ECU-AD-CTRL` per ISO 26262-9:2018 clause 5.4.9 / Figure 2 | Catalogue line 96; ISO 26262-9:2018; ISO 21448:2022 SOTIF |
| Placement | `HPC` primary with `SHARED` island supervision; governing gates **G3 + G4** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | KL30 `HPC-ADAS` domain feed; *(assumption)* 12–45 W nominal and 65 W peak for the fusion/SoC board; QM/NPU thermal derate above 95 °C junction while preserving ASIL-D fusion health and island | ISO 16750-1:2023; exact numbers are engineering assumptions, not supplier data |
| Memory / compute | *(assumption)* 16–32 GB ECC LPDDR5, 256 GB UFS A/B slots for signed fusion models/calibration; hypervisor resource-group budgets for track capacity *(assumption: 256 tracks, 2048 detections/cycle)* | *(assumption)* platform sizing; FFI measured on target |
| Timing envelope | *(assumption)* 20 ms fusion/world-model cycle, >50 ms deadline miss → degraded mode, 3-cycle fault debounce, 500 ms quarantine recovery debounce; sensor-to-motion-request FTTI *(illustrative)* 100–150 ms; gPTP +/-500 ns over 7 hops at 100 Mb/s is an **AVB target**, not a capture-skew guarantee | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; AUTOSAR R24-11 TSN EXP |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-SF` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **No for `ECU-AD-SF` itself**; yes for downstream supervisor | Fusion publishes `WorldModel` only; `ECU-AD-CTRL` and `ECU-AD-CA` on `SAFETY-ISLAND` own the hard real-time emergency path with separate power, clock and CAN FD |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for fusion; yes for sensor rim | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps; ISO 23150 logical objects travel over TSN |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Time-aligned surround fusion, track management, occupancy modelling and world-model publication run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes** | `SHARED` split: ASIL-D fusion partition plus independent island diverse safety-object plausibility; vECU portability across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at sensor SEooC boundary** | Sensor front-end object generation stays in G5 partitions; integration occurs at the ISO 23150 logical interface with documented assumptions of use (ISO 26262-8:2018) |

### 1.2 Variant Applicability

| Variant | `ECU-AD-SF` fusion content | Gate / calibration implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | Front camera + front/corner radar + USS; core front/surround object fusion | G3 + G4; LiDAR/thermal optional subscriptions refused when absent from signed capability manifest |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Full sensor suite incl. LiDAR and surround cameras; higher track capacity and ODD-enriched occupancy model | G3 + G4; measured per-sensor capture-skew budget and FFI on shared GPU/NPU/DDR required |
| `VAR-CVAN-001` *(assumption: commercial van)* | Radar/camera/USS focus, load-aware stopping-distance calibration, UN R151/R152-oriented object classes | G3 + G1; G5 supplier SEooC reuse at commercial braking interface |

### 1.3 Relation to `ECU-AD-DC` and the Safety Island

- `ECU-AD-SF` publishes the primary ISO 23150-derived surround/world model to `ECU-AD-DC`, `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-LKA` and `ECU-AD-PA`, with `SensorHealthInformationInterface`-derived per-source health and calibration status.
- `ECU-AD-DC` consolidates domain-level mode/ODD health; `ECU-AD-CTRL` and the redundant `ECU-AD-CA` instance on `SAFETY-ISLAND` perform independent envelope checking and dual-channel comparison of downstream motion requests. No single `ECU-AD-SF` object is trusted for an ASIL-D emergency path without cross-modality evidence and island evaluation.
- On hypervisor, DDR, gPTP or power fault in `ECU-AD-SF`, the safety island retains independent power/clock/CAN FD and transitions to MRM / SAFE_STOP independently (ISO 26262-4:2018 technical safety concept; ISO 26262-6:2018 FFI).

---
