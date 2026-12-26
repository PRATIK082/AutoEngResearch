# D3 ADAS & Autonomous Driving — Web-Evidence Reality Cross-Check

**Level:** `01d` web-evidence / domain D3  
**Date:** 2026-12-26  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Baseline:** [01c D3 domain derivation](../../01c-sdv-zonal-architecture/domains/03-adas-autonomous-driving.md) · [153-ID canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [01d README](../README.md)  
**Scope:** 22 canonical IDs `ECU-AD-*` (`ECU-AD-RC`, `LKA`, `ACC`, `BSM`, `PA`, `DMS`, `LID`, `V2X`, `SVC`, `TSR`, `CA`, `DC`, `FR`, `NV`, `ADS`, `SF`, `PLN`, `CTRL`, `CAM-F`, `CAM-R`, `USS`, `MAP`) hosted on `HPC-ADAS`, `HPC-COCKPIT`, `ZCU-*`, and `SAFETY-ISLAND`.

**Method:** primary-source web research (ISO, UNECE WP.29, AUTOSAR, ETSI, IEEE, public regulatory filings and peer-reviewed partitioning literature) cross-checked against the 01c catalogue. Every numeric value is either tied to a cited URL or explicitly marked *(illustrative)* / *(assumption)*. Access date for all web sources: **2026-12-26**.

---

## 1. Production-reality evidence: sensor ECU vs central ADAS HPC partitioning

Real production ADAS/AD E/E topologies do **not** map one-to-one to 22 discrete metal ECUs. Public system-partitioning literature describes two recurring production patterns: a *domain/topology-I* split in which a front camera ECU, a front radar ECU, a lidar ECU, a central surround radar ECU and a parking ECU each own modality-specific perception, feeding a **central fusion ECU** that hosts localisation, driving policy, motion planning and control plus a domain gateway; and a *pre-fusion/topology-II* split in which satellite pre-fusion ECUs perform front and surround perception before passing fused objects to the central fusion ECU (IS&T Electronic Imaging 2018 paper, `https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019`, accessed 2026-12-26). The 01c three-layer model (zonal/edge sensor front-ends, `HPC-ADAS` virtual ECUs, `SAFETY-ISLAND` fail-operational channel) matches topology-II plus zonal I/O aggregation, but the 22 IDs are **virtual functions and modular hardware instances**, not a bill of 22 boxes.

The functional hierarchy in production is consistently **Sense -> Think -> Act**: sensors deliver raw, pre-processed or object-level data with location and dynamic maps; the ADAS/AD domain computer builds the environmental model, localises the ego vehicle and computes path/motion decisions; braking, steering, drivetrain and body domains execute actuation (public ADAS/AD domain-controller architecture overviews and partitioning literature, `https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019` · `https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation`, accessed 2026-12-26). Public level 2+ domain-controller practice is commonly **ASIL-D fail-silent without redundancy** *(assumption)*, which is a decisive boundary against 01c's L3/L4 fail-operational claims.

Safety-island reality: high-performance perception/planning compute and the ASIL-D decision layer are separated, with an independent safety processor or lockstep safety MCU acting as a **redundant path evaluating the decision made by the ADAS compute**; this mirrors the central-fusion ECU "fail safe/operational compute" role in published topology-I partitioning (`https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019`, accessed 2026-12-26). ISO 26262-9:2018 formally governs ASIL-oriented requirements decomposition, criteria for coexistence of elements and dependent-failure analysis (`https://www.iso.org/standard/68391.html`, accessed 2026-12-26); it does not itself grant ASIL-D status to an Adaptive Platform partition. AUTOSAR explicitly states that the Adaptive Platform can in the best case be considered a **Safety Element out of Context (SEooC)** (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, accessed 2026-12-26), so 01c's ASIL-D labels on `ECU-AD-DC`/`SF`/`PLN`/`ADS` are integration-dependent assumptions until OEM HARA and assumptions-of-use are closed.

Evidence anchors for partitioning:
- Sensor-rim intelligence stays local: 76–77 GHz FMCW long-range radar modules perform chirp/FFT/detection internally and output object lists over vehicle buses, with a public regulatory filing reporting 0.36–250 m range, main beam +/-6 deg horizontal at 200 m, +/-4.5 deg vertical at 200 m, 60 ms cycle time and up to 24 detected objects (`https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF`, accessed 2026-12-26).
- Scientific IEEE radar implementation confirms 250 m detection range using 2x8 TDM-MIMO and cites the 12.5 MHz fast-chirp offset corresponding to 250 m objects (`https://ieeexplore.ieee.org/document/9328897`, accessed 2026-12-26).
- Zonal vs domain trade-off and ASIL-D safety goals for unintended braking / unavailable braking torque are analysed for both topologies in public engineering literature (`https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation`, accessed 2026-12-26).

### 1.1 Sensor interfaces: radar, camera, LiDAR, USS and V2X

The normative sensor-to-fusion boundary is **ISO 23150**, now published as a multi-part 2026 series: ISO 23150-1:2026 general information and principles (129 pages), -2:2026 object-level interfaces (potentially moving objects, road objects, static objects, free-space objects), -11:2026 radar, -12:2026 lidar, -13:2026 camera, -14:2026 ultrasonic, -15:2026 microphone, and -20:2026 supportive and sensor input interfaces (sensor performance, sensor health information, sensor calibration and common sensor input) (`https://www.iso.org/standard/87975.html`, `https://www.iso.org/standard/87971.html`, `https://www.iso.org/standard/87963.html`, `https://www.iso.org/standard/87964.html`, `https://www.iso.org/standard/87965.html`, `https://www.iso.org/standard/87966.html`, `https://www.iso.org/standard/87976.html`, all accessed 2026-12-26). Earlier ISO 23150:2021 and ISO 23150:2023 editions are **withdrawn**. Crucially, ISO 23150 specifies a *logical/semantic* interface and **explicitly excludes electrical/mechanical specifications and raw-data interfaces**; GMSL2/FPD-Link raw camera frames and MIPI CSI-2 at the deserialiser therefore sit outside ISO 23150 and remain supplier-specific physical links.

AUTOSAR AP R24-11 maps ISO 23150 into `ara::adi::sensoritf` (Specification of Sensor Interfaces), where sensor information is provided by a **non-platform service** exposed via `ara::com`; sensors may run on Classic or Adaptive Platform, while the fusion unit is an Adaptive Application on central compute (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_AutomatedDrivingInterfaces.pdf`, accessed 2026-12-26). Requirements `RS_ADI_00001`, `RS_ADI_00002` and `RS_ADI_00012` mandate support for ISO 23150 camera, lidar and all interface signals. The indexed specification includes concrete ADI data types that reality-check 01c's health/degradation model: `InformationInterface` with `TimeStamp`, `InterfaceID`, `VersionID` and `NumberOfValidServingSensors`, `SensorHealthInformationInterface` with calibration and health status, `SensorTimeSync`, `SensorExternalDisturbed` (including full disturbance), `SensorDefectReason:kThermalDefect`, `SensorInputSignalStatus:kMissing` / `kImplausible`, `StatusSensorHeating`, `StatusSensorCleaning` and `InterfaceCycleTimeVariation`. These are standardised machine-readable degradation flags that 01c currently models only as private `DEGRADED_PERCEPTION` flags.

- **Radar (`ECU-AD-FR`, `ECU-AD-RC`):** 76–77 GHz FMCW object/detection-level interface; raw Doppler/point-cloud export is an optional higher-bandwidth variant. ISO 23150-11 defines feature-level, advanced-detection-level and detection-level interfaces.
- **Camera (`ECU-AD-CAM-F/R`, `ECU-AD-SVC`, `ECU-AD-TSR`, `ECU-AD-NV`):** raw frame transport over coax serial links to a deserialiser, ISP and exposure/trigger control at the sensor rim; ISO 23150-13 covers feature/detection/advanced-detection logical outputs, not the raw video link. Thermal LWIR night vision has no dedicated ISO 23150 part and must be mapped onto generic object-level interfaces *(assumption)*.
- **LiDAR (`ECU-AD-LID`):** point-cloud or object-level UDP/DDS over Automotive Ethernet with gPTP capture stamping; ISO 23150-12 defines FLI/ADLI/DLI levels. Raw point clouds are excluded from ISO 23150 *(assumption on vendor packet format)*.
- **USS (`ECU-AD-USS`):** transducer echo processing at bumper ECU, LIN or CAN FD to zone; ISO 23150-14 defines ultrasonic logical interfaces; 01c's 8–12 transducers per zone is *(assumption)*.
- **V2X (`ECU-AD-V2X`):** ETSI TS 102 941 and TS 103 097 specify ITS certificate chains up to a trust anchor, `ITS-AID` plus `SSP` service permissions, and revocation list distribution over ITS-G5 or LTE-V2X PC5 (`https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf`, `https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf`, `https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf`, accessed 2026-12-26). V2X safety must never rest on message authenticity alone: certificate validity, freshness and cross-modality plausibility are all required.

### 1.2 Fusion, planning and control stacks

AUTOSAR AP R24-11 defines the standard division of labour: sensor data processing -> sensor fusion application (sensor time synchronisation, object tracking, false-alarm reduction and accuracy improvement) producing one unified environmental model -> automated driving functions, with `ara::rds` reserved for raw data streams and `ara::adi::sensoritf` for ISO 23150 interfaces (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SensorInterfaces.pdf`, accessed 2026-12-26). This confirms 01c's `ECU-AD-SF -> ECU-AD-PLN -> ECU-AD-CTRL` chain, but shows that a single DDS "world-model topic" is an oversimplification: production stacks separate ADI sensor interfaces, fusion environmental model, localisation/map services, behaviour/planning and a separate ASIL-D decision/supervision path.

AUTOSAR E2E Protocol R24-11 states two hard limits relevant to 01c: E2E protects **periodic or semi-periodic** communication and **does not trigger reactions** to detected faults (the consumer must implement handling); Profile 2 cannot detect message delay without an additional timeout implemented by the caller (`https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf`, accessed 2026-12-26). Therefore event-triggered SOME/IP or DDS topics in 01c cannot rely on E2E Profile 2/5 alone for timeliness.

### 1.3 ODD, MRM and safety-island fallback

- **SOTIF:** ISO 21448:2022 (Edition 1, 2022-06; 181 pages) is the published SOTIF standard, replacing withdrawn ISO/PAS 21448:2019; a second edition is under development as ISO/WD 21448 (stage 20.60, 2026-09). It addresses absence of unreasonable risk from functional insufficiencies (specification and performance insufficiencies) for levels 1–5 and emergency intervention systems, and explicitly **excludes faults covered by ISO 26262, cybersecurity threats and hazards directly caused by sensor technology** (`https://www.iso.org/standard/77490.html`, `https://www.iso.org/standard/70939.html`, `https://www.iso.org/standard/93071.html`, accessed 2026-12-26). ODD taxonomy for L3/L4 is standardised in ISO 34503:2023 (`https://www.iso.org/standard/78952.html`, accessed 2026-12-26); scenario-based SOTIF/functional-safety evaluation in ISO 34505:2025 (`https://www.iso.org/standard/78954.html`, accessed 2026-12-26).
- **ALKS / MRM:** UN Regulation No. 157 Rev.1 (01 series of amendments, 2025) defines MRM as the automatic procedure after a transition demand without driver response or after a severe ALKS/vehicle failure; MRM shall bring the vehicle to standstill in a target stop area, with an aim of **deceleration demand not greater than 4.0 m/s^2** (higher briefly for haptic alerts or severe failures), hazard warning lights activated at MRM start, deactivation at standstill and **reactivation only after a new engine start/run cycle** (`https://unece.org/sites/default/files/2025-06/R157r1e.pdf`, accessed 2026-12-26). The original 00-series text requires MRM to start **earliest 10 s after the start of the transition demand** and defines emergency manoeuvres for imminent collision (`https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2`, accessed 2026-12-26). The 2021 ALKS scope was motorways below 60 km/h (`https://unece.org/media/press/362551`, accessed 2026-12-26); later 01-series ODD extension details are an open calibration item.
- **AEBS and BSIS interaction:** UN R152 (M1/N1 AEBS) covers rear-end in-lane, pedestrian and bicycle impacts; Supplement 6 to the 02 series (document ECE/TRANS/WP.29/2026/84, adopted by WP.29 at its 199th session in June 2026, entry into force pending) inserts paragraphs 5.4.4.1–5.4.4.3 stating **the AEBS shall be deactivated upon activation of an ADS feature and shall not be able to be activated whilst an ADS feature is active**, shall be automatically reactivated upon ADS deactivation, and paragraph 5.4.3 does not apply while ADS is active (`https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf`, accessed 2026-12-26). UN R151 Amendment 1 (BSIS for bicycles) requires the information signal for bicycles at 5–20 km/h, lateral separation 0.9–4.25 m and relative longitudinal distance not more than 30 m to the rear or 7 m to the front of the front-right corner (`https://unece.org/sites/default/files/2025-05/R151am1.e.pdf`, accessed 2026-12-26). This gives concrete, homologation-relevant detection envelopes absent from the 01c quantitative tables.

---

## 2. Normative standards mapping table

| Standard / regulation | Normative scope used in D3 | Mapped canonical IDs | Primary source (accessed 2026-12-26) |
|---|---|---|---|
| ISO 26262-3:2018 | HARA, safety goals, ASIL determination | All `ECU-AD-*` | `https://www.iso.org/publication/PUB200262.html` |
| ISO 26262-9:2018 | ASIL requirements decomposition, coexistence criteria, dependent failures | `ECU-AD-DC`, `SF`, `PLN`, `CA`, `CTRL`, `ADS` | `https://www.iso.org/standard/68391.html` |
| ISO 21448:2022 (SOTIF) | Functional insufficiencies, ODD, trigger conditions, verification/validation | `ECU-AD-ADS`, `SF`, `DMS`, `MAP`, `CAM-F` | `https://www.iso.org/standard/77490.html` |
| ISO/WD 21448 (ed. 2) | Future SOTIF revision, currently stage 20.60 | Backlog watch | `https://www.iso.org/standard/93071.html` |
| ISO 34503:2023 | Hierarchical ODD taxonomy for L3/L4 ADS | `ECU-AD-ADS`, `DC`, `MAP` | `https://www.iso.org/standard/78952.html` |
| ISO 34505:2025 | Scenario evaluation and test-case generation for functional safety and SOTIF | `ECU-AD-SF`, `PLN`, `ADS` | `https://www.iso.org/standard/78954.html` |
| ISO 23150-1:2026 | General principles, modular semantic sensor-to-fusion logical interface | `ECU-AD-SF`, `RC`, `CAM-F/R`, `FR`, `LID`, `USS` | `https://www.iso.org/standard/87975.html` |
| ISO 23150-2:2026 | Object-level interfaces: moving, road, static, free-space objects | `ECU-AD-SF`, `RC`, `PLN` | `https://www.iso.org/standard/87971.html` |
| ISO 23150-11/-12/-13/-14:2026 | Radar / lidar / camera / ultrasonic technology-specific logical interfaces | `ECU-AD-FR`, `LID`, `CAM-F/R`, `TSR`, `SVC`, `USS` | `https://www.iso.org/standard/87963.html` · `https://www.iso.org/standard/87964.html` · `https://www.iso.org/standard/87965.html` · `https://www.iso.org/standard/87966.html` |
| ISO 23150-20:2026 | Sensor performance, health, calibration and common sensor input interfaces | `ECU-AD-DC`, `SF`, `CAM-F/R`, `FR`, `LID` | `https://www.iso.org/standard/87976.html` |
| AUTOSAR AP R24-11 `ara::adi::sensoritf` | ISO 23150 binding, non-platform sensor service, sensor health signals | `ECU-AD-SF`, `DC`, `CAM-F/R`, `FR`, `LID`, `USS` | `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` |
| AUTOSAR FO R24-11 E2E | Periodic/semi-periodic end-to-end protection, detection only | `ECU-AD-ACC`, `LKA`, `CA`, `CTRL`, `FR` | `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` |
| AUTOSAR FO R24-11 TSN / gPTP | IEEE 802.1AS profiling, Qbv/Qci/CB features | `ECU-AD-SF`, `LID`, `DC`, `ADS` | `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` |
| UN R157 Rev.1 (01 series) | ALKS transition demand, MRM deceleration and standstill, reactivation lock | `ECU-AD-ADS`, `PLN`, `CTRL`, `DMS` | `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` |
| UN R152 (02 series + 2026 draft) | M1/N1 AEBS scope, ADS/AEBS mutual exclusion proposal | `ECU-AD-CA`, `RC`, `SF`, `CTRL` | `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` |
| UN R151 Amendment 1 | BSIS bicycle detection envelope and EMC per UN R10 | `ECU-AD-BSM`, `FR`, `CAM-R` | `https://unece.org/sites/default/files/2025-05/R151am1.e.pdf` |
| ETSI TS 102 941 / TS 103 097 / TS 103 601 | ITS certificate chain, ITS-AID/SSP, CRL/CTL revocation over PC5 | `ECU-AD-V2X`, `ADS`, `SF` | `https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf` |
| IEEE 802.1AS / 802.1Qbv / 802.1CB | gPTP timebase, scheduled traffic, frame replication and elimination | `ECU-NW-TSYNC`, `ECU-AD-SF`, `DC` | `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` |
| ISO/SAE 21434:2021 + UN R155/R156 | CSMS, TARA, SUMS, authenticated update and rollback | All `ECU-AD-*` | `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks` (UNECE WP.29 family) |

---

## 3. Quantitative envelope table

Values marked *(illustrative)* or *(assumption)* come from the 01c baseline or engineering estimates and **must not be treated as type-approval or production limits**. Sourced values carry a URL; access date 2026-12-26 applies to all.

| Parameter | Value / envelope | Status and source |
|---|---|---|
| Long-range radar RF band | 76–77 GHz | Sourced: `https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF` |
| Long-range radar detection range | 0.36–250 m; 250 m also confirmed by IEEE 2x8 TDM-MIMO implementation | Sourced: `https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF` · `https://ieeexplore.ieee.org/document/9328897` |
| Long-range radar FOV (far beam) | +/-6 deg horizontal at 200 m, +/-4.5 deg vertical at 200 m | Sourced: `https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF` |
| Long-range radar measurement cycle | 60 ms; max 24 detected objects | Sourced: `https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF` |
| Front/corner radar object cycle (01c) | 20 ms TX, 60 ms timeout, 3-cycle debounce | *(illustrative)* — 01c section 4 |
| Camera frame rate (01c) | 30–60 fps; 100 ms frame timeout; 3-frame fault debounce | *(illustrative)* — 01c section 4 |
| LiDAR point-cloud rate (01c) | 10–20 Hz; 150 ms timeout; partial-scan veto | *(illustrative)* — 01c section 4 |
| Ultrasonic cycle (01c) | 20–50 ms; 150 ms timeout; 2-cycle echo debounce | *(illustrative)* — 01c section 4 |
| Fusion and planning cycle (01c) | 20 ms world-model/planning; deadline miss >50 ms -> degraded mode | *(illustrative)* — 01c section 4 |
| Motion-request bus cycle (01c) | 10 ms TX, 30 ms timeout, 3-cycle debounce | *(illustrative)* — 01c section 4 |
| End-to-end AEB braking chain (01c open item) | 100–150 ms total; ASIL-D sub-chain <20 ms | *(illustrative)* — 01c section 13 item 3 |
| gPTP network accuracy target | +/-500 ns between any two nodes over 7 hops for 100 Mb/s AVB links | Sourced as an **AVB target**, not an automotive capture-skew guarantee: `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` |
| Cross-sensor capture-to-fusion skew (01c) | <1 ms in-vehicle; 100 ms gPTP holdover | *(assumption)* — 01c section 4 / section 13 item 4; must include exposure and rolling-shutter skew |
| BSIS bicycle detection envelope | Bicycle 5–20 km/h, lateral separation 0.9–4.25 m, longitudinal <=30 m behind / <=7 m ahead of front-right corner | Sourced: `https://unece.org/sites/default/files/2025-05/R151am1.e.pdf` |
| AEBS coverage scope | M1/N1 rear-end in-lane collision with passenger car, pedestrian and bicycle | Sourced: `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` |
| ALKS transition demand to MRM | MRM earliest 10 s after start of transition demand (00 series) | Sourced: `https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2` |
| MRM deceleration aim | Not greater than 4.0 m/s^2; higher only briefly for haptic warning or severe failure | Sourced: `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` |
| MRM termination and restart | Standstill in target stop area; system deactivated; reactivation only after new engine start/run cycle | Sourced: `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` |
| L2+ ADAS safety integrity | ASIL-D fail-silent without redundancy | *(assumption)* for production class; ASIL-D autonomous-braking safety-goal analysis: `https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation` |
| ASIL decomposition of `ECU-AD-PLN` / `DC` vs `CA` / `CTRL` | ASIL-D item decomposed across HPC and safety MCU | *(illustrative)* — decomposition tuples must be selected from ISO 26262-9:2018 clause 5.4.9 / Figure 2 (often reproduced as "Table 1" in vendor summaries) (`https://www.iso.org/standard/68391.html`) after OEM HARA *(assumption)* |
| Safety-island hold-up after main supply loss | 10 s independent supply or hold-up storage | *(assumption)* — 01c section 8 |
| `HPC-ADAS` power envelope | 250 W peak, 45 W cruise; safety island 8 W peak / 3 W cruise | *(illustrative)* — 01c section 8 |
| UDS timing | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms | Sourced as ISO 14229 default timing in 01c section 4 *(standard)* |

---

## 4. Reality-gap ledger vs 01c catalogue

| # | 01c catalogue / D3 claim | Production or normative reality | Impact and resolution |
|---|---|---|---|
| G1 | 22 `ECU-AD-*` IDs presented as a full canonical inventory with per-ID ASIL and hardware class | Public topologies implement ~5–7 perception/fusion/parking ECU groups plus central fusion and domain gateway; many D3 IDs are virtual partitions or functions | Keep all 22 IDs as canonical functional/virtual anchors, but state explicitly that they are **not 22 production metal ECUs**; add a variant instantiation table per platform *(assumption)* |
| G2 | `ECU-AD-ADS` labelled "SIL-3 / ASIL-D" L3/L4 fail-operational host; `ACTIVE_L3_ODD` and dual-SoC diversity assumed | L2+ production domain controllers are ASIL-D **fail-silent without redundancy**; UN R157 type approval is an ALKS-specific ODD (initially motorway <60 km/h), not general L3/L4 | Mark L3/L4 dual-compute diversity as **forward-looking**, not production-proven; require OEM homologation basis and ASIL-D decomposition evidence before any L3 claim |
| G3 | ADAS HPC `ECU-AD-DC`/`SF`/`PLN`/`ADS` carry ASIL-D labels on AP partitions | AUTOSAR R24-11 AP is at best SEooC; ISO 26262-9 requires decomposition, coexistence and dependent-failure analysis; shared GPU/NPU/DDR needs FFI evidence | Add SEooC assumptions-of-use and FFI argument for shared compute; do not claim partition ASIL-D from middleware alone |
| G4 | `ECU-AD-CA` and `ECU-AD-CTRL` split "primary on HPC + independent supervisor on safety island" without specifying decomposition tuples | ISO 26262-9:2018 clause 5.4.9 / Figure 2 governs decomposition; safety processor in production acts as an independent redundant evaluator of ADAS compute decisions | Record exact decomposition tuple, independence rationale (power, clock, CAN FD, software diversity) and dependent-failure analysis *(assumption pending HARA)* |
| G5 | Sensor interface matrix uses DDS topics, CAN FD objects and GMSL/FPD-Link frames, with private sensor-health flags | ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 defines the logical sensor-to-fusion interface including sensor health, calibration, performance and time-sync signals; AUTOSAR AP R24-11 binds it via `ara::adi::sensoritf`; raw data is explicitly outside ISO 23150 | Replace private `DEGRADED_PERCEPTION` flags with ISO 23150 / ADI standard signals for public interfaces; retain GMSL2/FPD-Link as out-of-scope physical link |
| G6 | 01c protocol baseline cites "ISO/PAS 21448 (SOTIF)" (superseded 2019 PAS) | ISO 21448:2022 is the published International Standard; ISO/PAS 21448:2019 is withdrawn; ed. 2 is ISO/WD 21448 | Update all derivations to ISO 21448:2022 and track ISO/WD 21448; keep ISO 34503:2023 and ISO 34505:2025 for ODD/scenario coverage |
| G7 | AEBS (`ECU-AD-CA`/`RC`) and ADS (`ECU-AD-ADS`) coexist as parallel actuation paths | UN R152 Supplement 6 to 02 series (ECE/TRANS/WP.29/2026/84, adopted June 2026, entry into force pending) paras 5.4.4.1–5.4.4.3 require AEBS deactivated while ADS is active and automatically reactivated on ADS deactivation | Add explicit mode-arbitration interlock between AEBS and ADS (`REQ-AD-FUN-011`), plus regulatory applicability check per market |
| G8 | GNSS/IMU + HD map (`ECU-AD-MAP`) assumed for L3 localisation; no SOTIF map-staleness standard mapping | ISO 34503 ODD taxonomy and ISO 21448 trigger-condition analysis govern map staleness and localisation insufficiency; no ASIL is assigned by map presence | Add map/localisation sufficiency metrics and ODD-exit trigger conditions to `ECU-AD-MAP`/`ADS` |
| G9 | E2E Profile 2/5 on CAN FD and DDS/SOME/IP events described uniformly | AUTOSAR E2E is limited to periodic/semi-periodic data, provides **detection only**, and Profile 2 needs an external timeout for message delay | Document timeout/liveliness reaction owner for every event-based topic; never credit E2E alone for timeliness |
| G10 | gPTP offset <1 ms and 100 ms holdover *(assumption)*; no exposure-skew budget | AUTOSAR cites +/-500 ns over 7 hops as an **AVB** target; camera rolling shutter, exposure start and sensor-internal timestamping dominate real association error | Calibrate per-modality capture timestamp latency and rolling-shutter skew; re-budget fusion association window |
| G11 | V2X certificate validation and "never actuate from V2X alone" noted, but no revocation or permission model | ETSI TS 102 941 / TS 103 097 require certificate chain to trust anchor, `ITS-AID` + `SSP` permissions and CRL/CTL revocation distribution | Add `ITS-AID`/`SSP` checks, CRL/CTL freshness and HSM key rotation to `ECU-AD-V2X` |
| G12 | `HPC-COCKPIT` DMS (`ECU-AD-DMS`) used as fallback-ready-user monitor for L3 | UN R157 Rev.1 requires driver-availability monitoring and transition-demand escalation; production DMS is commonly a QM/ASIL-B driver-attention aid, not a sole ASIL-D fallback proof | Define DMS diagnostic coverage and independent driver-availability evidence; treat L3 fallback readiness as system-level, not DMS-only |
| G13 | BSIS and AEBS detection envelopes are purely *(illustrative)* | UN R151 Amendment 1 and UN R152 define concrete homologation test envelopes and speeds | Adopt R151/R152 envelopes as minimum acceptance criteria for `ECU-AD-BSM`, `RC`, `CA` calibration |

---

## 5. Open calibration checklist

1. Confirm OEM HARA safety goals and the exact ISO 26262-9:2018 clause 5.4.9 / Figure 2 ASIL decomposition tuple for `ECU-AD-PLN`/`DC`/`SF` versus `ECU-AD-CA`/`CTRL`, including FFI evidence for shared GPU/NPU/DDR and dependent-failure analysis.
2. Confirm SEooC assumptions of use for the AUTOSAR Adaptive Platform and hypervisor partition boundaries, including time-space partitioning and multicore resource budgets.
3. Measure camera exposure start / rolling-shutter skew, radar chirp-to-object timestamp latency and LiDAR scan timestamp jitter; derive the real cross-modality association window from measurements rather than the *(assumption)* <1 ms budget.
4. Validate gPTP grandmaster redundancy, BMCA behaviour and holdover time against the *(assumption)* 100 ms holdover and 10 s safety-island supply hold-up.
5. Type-approve ODD boundaries with ISO 34503:2023 taxonomy and ISO 34505:2025 scenario generation; record UN R157 01-series speed/road limits for each target market.
6. Reconcile AEBS/ADS mutual exclusion (UN R152 Supplement 6 to 02 series, paras 5.4.4.1–5.4.4.3, adopted June 2026 with entry into force pending) with `ECU-AD-CA` and `ECU-CH-CA` mode arbitration and driver override hierarchy.
7. Verify MRM deceleration <=4.0 m/s^2 aim, target stop-area selection, hazard-lamp activation and post-MRM restart lock against UN R157 Rev.1; validate the 10 s transition-demand timing from R157 00 series or its 01-series replacement clause.
8. Map every sensor and fusion signal to ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 and AUTOSAR AP R24-11 `ara::adi::sensoritf`, including SensorHealthInformationInterface, calibration status, thermal defect and external-disturbance flags.
9. Assign explicit timeout/liveliness reaction owners for all event-based SOME/IP and DDS topics; prove that E2E Profile 2/5 protection and timeout supervision cover every ASIL-D path.
10. Verify V2X certificate chain validation, `ITS-AID`/`SSP` permissions, CRL/CTL freshness, pseudonym rotation and regional PC5 spectrum applicability.
11. Complete SOTIF trigger-condition and known-unknown hazard catalogue for glare, occlusion, adverse weather, unusual objects and map staleness under ISO 21448:2022.
12. Confirm OEM UDS DID/RID assignments, security levels for calibration writes, DTC numbers, EDR trigger set and model-hash traceability.

---

## 6. Production partitioning and interface flow

```mermaid
flowchart TD
  subgraph RIM["Sensor rim and zone terminations"]
    CAM["ECU-AD-CAM-F front camera exposure and ISP"]
    RAD["ECU-AD-FR 76 to 77 GHz radar object generation"]
    LID["ECU-AD-LID lidar point cloud packetiser"]
    USS["ECU-AD-USS ultrasonic echo processing"]
    V2X["ECU-AD-V2X ITS signed message ingress"]
  end
  subgraph ZONE["Zonal aggregation"]
    ZFL["ZCU-FL and ZCU-FR power and TSN access"]
    ZRL["ZCU-RL and ZCU-RR power and TSN access"]
  end
  subgraph CENTRAL["HPC-ADAS adaptive applications"]
    ADI["ara::adi::sensoritf ISO 23150 adapter"]
    SF["ECU-AD-SF time aligned fusion and tracking"]
    PLN["ECU-AD-PLN behaviour and trajectory planning"]
    ADS["ECU-AD-ADS ODD supervisor and MRM coordinator"]
  end
  subgraph SAFETY["SAFETY-ISLAND independent ASIL-D channel"]
    SUP["ECU-AD-CA and ECU-AD-CTRL safety evaluator"]
  end
  subgraph ACT["Actuation authority in D2 and D1"]
    CH["ESC and BBW and EPS and VCU"]
  end
  CAM --> ZFL
  RAD --> ZFL
  LID --> ZFL
  USS --> ZRL
  V2X --> ZFL
  ZFL --> ADI
  ZRL --> ADI
  ADI --> SF
  SF --> PLN
  PLN --> ADS
  ADS -- "E2E protected motion request" --> SUP
  PLN -- "monitoring mirror" --> SUP
  SUP -- "redundant CAN FD direct path" --> CH
```

## 7. Sensor-to-MRM arbitration sequence

```mermaid
sequenceDiagram
  participant SEN as Camera radar and lidar front ends
  participant ADI as ISO 23150 and ADI adapter
  participant SF as ECU-AD-SF fusion vECU
  participant PLN as ECU-AD-PLN and ECU-AD-ADS
  participant SUP as ECU-AD-CA and ECU-AD-CTRL safety island
  participant CH as ESC and EPS and BBW

  SEN->>ADI: Object or detection interface with capture timestamp and health status
  ADI->>SF: Time aligned ADI signals and E2E check result
  SF->>SF: Plausibility gating and track association
  alt Sensor health degraded or ODD invalid
    SF->>PLN: Degraded status and ODD exit flag
    PLN->>PLN: Issue transition demand and escalate HMI
    PLN->>SUP: Request controlled MRM within 4.0 m/s2 aim
  else Environmental model valid
    SF->>PLN: Fused object tracks and confidence
    PLN->>SUP: Motion request with E2E counter and envelope check
  end
  SUP->>SUP: Independent decision evaluation and timeout supervision
  SUP->>CH: CAN FD E2E protected brake or steering request
  CH-->>SUP: Achieved deceleration and actuator availability
  Note over SUP,CH: AEBS deactivation during ADS and reactivation after ADS per UN R152 Supp 6 paras 5.4.4.1 and 5.4.4.2
```

## 8. ODD, transition demand and MRM state model

```mermaid
stateDiagram-v2
  [*] --> BOOT_CALIB
  BOOT_CALIB --> L2_SUPERVISED: Sensor self test and timebase valid
  BOOT_CALIB --> SAFE_STOP: Fatal sensor or calibration fault
  L2_SUPERVISED --> ADS_IN_ODD: ODD valid and fallback user confirmed
  L2_SUPERVISED --> DEGRADED: Sensor health or plausibility loss
  ADS_IN_ODD --> TRANSITION_DEMAND: ODD boundary or severe failure
  ADS_IN_ODD --> DEGRADED: Redundant evaluator mismatch
  TRANSITION_DEMAND --> ADS_IN_ODD: Driver resumes within demand window
  TRANSITION_DEMAND --> MRM: Driver unresponsive after demand window
  DEGRADED --> L2_SUPERVISED: Sources recover and self test passes
  DEGRADED --> MRM: Recovery timeout or ODD invalid
  MRM --> SAFE_STOP: Standstill reached and hazard lights active
  SAFE_STOP --> BOOT_CALIB: New engine start or run cycle and diagnostic clear
```

---

## Reality Cross-Check

- The 22 `ECU-AD-*` IDs are a **functional/superset architecture**, not a production ECU count. Public topologies place modality perception at the sensor rim or in satellite pre-fusion ECUs and consolidate world modelling, planning and supervision in central compute, matching 01c's three-layer thesis while invalidating any one-ID-one-box reading.
- ISO 23150 has moved from withdrawn single-document editions (2021, 2023) to a 2026 multi-part series, and AUTOSAR AP R24-11 binds it via `ara::adi::sensoritf`. 01c's private world-model and degradation flags are a genuine standardisation gap; its raw camera serial links are correctly outside ISO 23150 scope.
- The largest architectural contradiction is **fail-operational L3/L4 versus production L2+ fail-silent ASIL-D**. UN R157 Rev.1 provides a concrete ALKS/MRM framework (<=4.0 m/s^2 aim, standstill, restart lock) and UN R152's 2026 draft even requires AEBS to yield to active ADS; neither validates 01c's dual-SoC L3/L4 claims without OEM homologation evidence.
- gPTP +/-500 ns cited by AUTOSAR is an **AVB link target**, not an automotive cross-modality capture-skew guarantee; the 01c <1 ms and 100 ms holdover figures remain *(assumption)* pending per-sensor timestamp calibration.
- AP SEooC status, E2E detection-only limits and periodic-data restriction directly constrain 01c's ASIL-D partition claims and event-based DDS/SOME/IP safety arguments.
- All 01c numeric thresholds, ASIL assignments, DTC hex codes, power budgets and timing budgets not sourced above remain *(illustrative)* or *(assumption)* and require OEM HARA, SOTIF, timing, thermal and homologation confirmation.

## References

1. ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022, Road vehicles — Safety of the intended functionality — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
3. ISO/PAS 21448:2019 (withdrawn) and ISO/WD 21448 (ed. 2 under development) — `https://www.iso.org/standard/70939.html` · `https://www.iso.org/standard/93071.html` — accessed 2026-12-26.
4. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
5. ISO 23150-1:2026, -2:2026, -11:2026, -12:2026, -13:2026, -14:2026, -20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87963.html` · `https://www.iso.org/standard/87964.html` · `https://www.iso.org/standard/87965.html` · `https://www.iso.org/standard/87966.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
6. AUTOSAR AP R24-11, Specification of Sensor Interfaces; Requirements on Automated Driving Interfaces; Explanation of Adaptive Platform Software Architecture; Explanation of Adaptive Platform Design — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_AutomatedDrivingInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` — accessed 2026-12-26.
7. AUTOSAR FO R24-11, E2E Protocol Specification; Requirements on E2E; Explanation of Time Sensitive Network features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
8. UNECE UN Regulation No. 157 Rev.1 (01 series of amendments, 2025) — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
9. UNECE UN Regulation No. 157 original text (transition demand and MRM timing) — `https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2` · UNECE R157 landing page `https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks` — accessed 2026-12-26.
10. UNECE WP.29 draft amendment to UN Regulation No. 152 (AEBS, 2026, para 5.4.4.1) — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
11. UNECE UN Regulation No. 151 Amendment 1 (BSIS for bicycles) — `https://unece.org/sites/default/files/2025-05/R151am1.e.pdf` — accessed 2026-12-26.
12. UNECE press release on ALKS scope extension to trucks, buses and coaches (2021 motorway limit context) — `https://unece.org/media/press/362551` — accessed 2026-12-26.
13. ETSI TS 102 941 V2.2.1, TS 103 097 V2.2.1, TS 103 601 V2.1.1 (ITS trust, certificates and revocation) — `https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf` · `https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf` · `https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf` — accessed 2026-12-26.
14. IEEE Xplore, 77-GHz 8RX3TX transceiver for 250-m long-range automotive radar — `https://ieeexplore.ieee.org/document/9328897` — accessed 2026-12-26.
15. Public regulatory radar module filing (76–77 GHz FMCW, 0.36–250 m, 60 ms cycle) — `https://fccid.io/ANATEL/00716-15-03745/Manual-LRR4/31C2FFEF-4EE5-4249-953F-247858F6FF0F/PDF` — accessed 2026-12-26.
16. IS&T Electronic Imaging 2018, Understanding Vehicle E/E Architecture Topologies for Automated Driving: System Partitioning and Tradeoff Parameters — `https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019` — accessed 2026-12-26.
17. Public domain- and zonal-architecture ADAS/AD partitioning and ASIL-D braking analysis (Sense-Think-Act taxonomy; fail-safe/operational central compute class) — `https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019` · `https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation` — accessed 2026-12-26.
18. Domain versus zonal architecture ASIL-D braking analysis — `https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation` — accessed 2026-12-26.
