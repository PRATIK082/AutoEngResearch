# ECU-AD-NV Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-NV` is the long-wave infrared (LWIR) thermal night-vision function hosted as a virtual ECU partition on `HPC-ADAS`. It performs uncooled microbolometer bias and shutter non-uniformity correction (NUC), radiometric thermal image signal processing, and pedestrian/animal vulnerable-road-user (VRU) classification in low-illumination, glare and thermal-crossover conditions. Its outputs are **object-level thermal detections and advisory HMI cues** published over DDS; they feed `ECU-AD-SF` and `ECU-AD-DC` as one modality among several and never command actuators directly. Three software components implement this dossier: `SWC-NV-BOLOMETER-CTRL` (Bolometer & Shutter Control), `SWC-NV-THERMAL-ISP` (Radiometric ISP & Time Alignment) and `SWC-NV-VRU-HEALTH` (Thermal VRU Inference & Health Supervision).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Night Vision ECU | `ECU-AD-NV`, `WEB-B`, catalogue line 94 |
| Host | `HPC-ADAS` (thermal inference partition); raw sensor front-end interface at `ZCU-FL` | Catalogue; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §9 |
| SoC class | Thermal inference SoC class with LWIR sensor interface, FPGA/NPU acceleration and lockstep safety MCU on `SAFETY-ISLAND` *(illustrative generic class; no vendor silicon)* | Catalogue line 94; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | 1000BASE-T1 (100/1000BASE-T1 sensor link), IEEE 802.1AS gPTP, AUTOSAR AP R24-11 `ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf` generic object-level binding, CAN FD E2E Profile 5 diagnostic/health bridge, DoIP + UDS/SOVD | Catalogue line 94; AUTOSAR AP R24-11 SWS SensorInterfaces; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | ASIL-B *(illustrative pending OEM HARA)* for thermal object plausibility and failure detection; QM for display enhancement; advisory-only so no ASIL-D actuation path originates here | Catalogue line 94; ISO 26262-3:2018; ISO 21448:2022 SOTIF |
| Placement | `HPC` primary with `SHARED` health reporting to safety island; governing gates **G3 + G5** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | KL30 `HPC-ADAS` domain feed with e-fuse protected bolometer/thermoelectric stabilisation branch *(assumption)*: 8–18 W nominal, 28 W peak including shutter heater; *(assumption)* thermal derate of NPU inference above 95 °C junction while preserving health reporting and diagnostic response | ISO 16750-1:2023 environmental stress framework; exact numbers are engineering assumptions, not supplier data |
| Memory / compute | *(assumption)* 4–8 GB ECC LPDDR for thermal frame buffers plus signed model/calibration slots in automotive UFS A/B; *(assumption)* 20–30 % NPU headroom for diverse VRU model | *(assumption)* platform sizing; FFI budgets measured on target |
| Timing envelope | *(assumption)* 10 Hz LWIR frame rate, 100 ms end-to-end thermal detection cycle, 300 ms sensor-fault debounce (3 frames), 500 ms quarantine-to-recovery debounce; fault detection-to-degradation indication <=1000 ms *(illustrative)*; gPTP AVB target +/-500 ns over 7 hops at 100 Mb/s is a **target**, not a capture-skew guarantee | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; AUTOSAR R24-11 TSN EXP |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-NV` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **No** — thermal night vision is advisory; emergency braking and MRM stay with `ECU-AD-CA`, `ECU-AD-CTRL` and `ECU-CH-ESC` on the island | No direct CAN FD brake/steer request originates from `ECU-AD-NV`; a thermal VRU detection is only a sensor input to `ECU-AD-SF` |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **Partial** — LWIR sensor connector and heater/e-fuse termination sit at `ZCU-FL`; inference is centralised | ZCU attaches hardware capture timestamp and link CRC; logical thermal objects cross the TSN backbone to `HPC-ADAS` |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Bolometer control, radiometric ISP and VRU inference run as isolated vECU partitions on `HPC-ADAS`; outputs feed `ECU-AD-SF` and HMI |
| **G4** | Safety redundancy or OEM variant portability required? | **No standalone redundancy**; variant portability **Yes** | Diversity is at modality level (thermal vs visible/radar), not dual-SoC redundancy; `SHARED` health path reports to `ECU-AD-DC` and `ECU-SY-DEM` |
| **G5** | Certified supplier black-box algorithm retained? | **Yes — bolometer and VRU model are SEooC** | Integration occurs at the logical object-level ISO 23150 boundary with documented assumptions of use (ISO 26262-8:2018); raw LWIR frames stay inside the G5 boundary |

### 1.2 Variant Applicability

| Variant | `ECU-AD-NV` content | Gate / calibration implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | Optional LWIR module; advisories only (pedestrian/animal highlight on HMI), not fused into AEB braking | G3 + G5; if absent, subscription refused and `NV_NOT_INSTALLED` configuration state asserted |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | LWIR fitted with NUC shutter, heated window, thermal VRU feed to `ECU-AD-SF` as non-primary modality | G3 + G5; signed NUC/flat-field calibration and SOTIF thermal-crossover trigger validation required |
| `VAR-CVAN-001` *(assumption: commercial van)* | Optional low-cost thermal pedestrian aid, reduced FOV; no L3 contribution | G3 + G1 only; UN R151/R152-oriented envelopes remain owned by radar/camera paths |

### 1.3 Relation to `ECU-AD-SF`, `ECU-AD-DC` and the Safety Island

- ISO 23150 has **no dedicated LWIR part** (the 2026 series covers radar -11, lidar -12, camera -13, ultrasonic -14 and microphone -15). Thermal detections are therefore mapped onto **generic object-level interfaces** (ISO 23150-1/-2) with explicit sensor-modality metadata and ISO 23150-20 supportive health/calibration/external-disturbance signals *(assumption pending OEM interface control document)*.
- `ECU-AD-NV` publishes `ThermalVruObjectList` and `SensorHealthInformationInterface`-derived flags to `ECU-AD-SF`; `ECU-AD-SF` applies cross-modality plausibility before any object enters a safety-relevant world model. A thermal-only detection never triggers AEB or MRM.
- `ECU-AD-DC` aggregates `NV` health into `SensorHealth` and ODD validity. On HPC power, gPTP or NUC failure, `ECU-AD-NV` transitions to fail-silent advisory suppression; the independent `SAFETY-ISLAND` (`ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-SY-SAFE`) retains its own power, clock and CAN FD channel and is unaffected.

---
