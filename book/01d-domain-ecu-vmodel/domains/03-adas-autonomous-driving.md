# D3 — ADAS & Autonomous Driving: Spec Kit + V-Model Domain Specification

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Date:** 2026-12-26  
**Domain:** D3 — ADAS & Autonomous Driving, 22 canonical `ECU-AD-*` IDs  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 architecture derivation](../../01c-sdv-zonal-architecture/domains/03-adas-autonomous-driving.md) · [Protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) · [Zonal architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

---

## 1. Scope, Toolchain Contract and Reading Rules

This page derives a full Spec Kit + v-model compliant V-Model specification for domain D3. It translates OEM/vehicle intent (`DOM`, `SYS.1`) into system allocation (`SYS.2`), hardware constraints (`HWE`), software requirements and architecture (`SWE.1`, `SWE.2`), module and code-level design (`SWE.3`, `SWE.4`), and pairs every development level with its acceptance, system, integration and unit test plan (`ATP`, `STP`, `ITP`, `UTP`). The canonical 22-ID inventory is unchanged; this page adds derivation, not renumbering.

Toolchain alignment uses **GitHub Spec Kit** (`/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`) for feature/plan/task scaffolding and **spec-kit-v-model v0.7.2** for the regulated V-Model artifact chain (`requirements` → `acceptance` → `system-design` → `system-test` → `hazard-analysis` → `architecture-design` → `integration-test` → `module-design` → `unit-test` → `trace`), `**Status**: Approved` gates, the `**Implements**:` directive guard, and bidirectional `Implements`/`Verifies` traceability. Both toolchain installations are local-only and are referenced here as plain code, never as links.

Governing primary standards and regulations used throughout: ISO 26262:2018 (Parts 2–9), ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation), ISO/SAE 21434:2021, ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 (logical sensor-to-fusion interface; replaces withdrawn ISO 23150:2023), ISO 14229-1:2026 / -7 (UDS / UDSonLIN), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 17987 (LIN), ISO 16750, ISO 24089, UN R151 Amd.1 (BSIS), UN R152 02 series + Supplement 6 (AEBS/ADS mutual exclusion), UN R157 Rev.1 / 01 series (ALKS/MRM), UN R155/R156, UN R10, ETSI TS 102 941 / TS 103 097 / TS 103 601 (V2X trust), Automotive SPICE 4.1, AUTOSAR Classic and Adaptive Platform R24-11, IEEE 802.1AS/Qbv/Qci/CB. Full URLs and access date are in [References](#references).

**Reading rules:**
- All ASIL/SIL ratings, FTTI, latency, cycle, timeout, power, memory, current and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation, except explicitly cited regulatory values.
- D3 produces perception, intent and E2E-protected motion **requests** only. Physical actuation authority stays with D2 (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-VDC`) and D1 (`ECU-PT-VCU`), which arbitrate against driver input, vehicle stability and their own diagnostics.
- Only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` Mermaid blocks with quoted ASCII labels are used; no line breaks inside labels.

---

## 2. Placement Gates G1–G5 and Runtime Partitioning

The 22 canonical IDs are three runtime layers rather than 22 discrete metal boxes: zone/edge sensor terminations, HPC virtual ECU partitions, and a shared fail-operational safety channel. Placement follows gates G1–G5 from [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md):

| Gate | Decision rule | D3 IDs governed | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration and emergency steering supervision must live on an independent, lockstep safety MCU with separate power, clock and CAN FD channel | `ECU-AD-CA`, `ECU-AD-CTRL` | Survives a single high-performance SoC compute, memory or hypervisor fault; ASIL-D *(illustrative)* |
| **G2** | Terminate analogue/RF/short-reach sensors in the nearest zone controller | `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-AD-USS`, `ECU-AD-V2X` | Minimises analogue loss and harness length; ZCU supplies eFuse power and hardware capture timestamps |
| **G3** | Centralise compute-bound fusion, world model, planning and localisation on `HPC-ADAS` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-MAP`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-BSM`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-RC`, `ECU-AD-NV`, `ECU-AD-LID`, `ECU-AD-ADS` | Shared 802.1AS timebase, object/model bus and diversity across sensor modalities |
| **G4** | Split L3/L4 fail-operational functions across primary HPC partition and independent safety-island supervisor | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-AD-CA` | Dual-compute diversity, hypervisor isolation and independent MRM path |
| **G5** | Keep supplier-certified front-end object generation inside its own partition and integrate through a secured gateway | `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-DMS` | Preserves sensor SEooC assumptions of use; ISO 23150 logical interface at the fusion boundary |

`ECU-AD-DMS` and `ECU-AD-SVC` are hosted on `HPC-COCKPIT` with cabin-facing HMI sharing; raw image frames remain in a restricted partition behind a privacy gate. `ECU-AD-NV` is optional on `VAR-CEV-001` base trims.

---

## 3. Use-Case Catalogue (UC-AD-*)

| Use-case ID | Use case | Primary D3 IDs | Actors / target systems | Regulatory / safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|---|
| `UC-AD-001` | Automatic emergency braking for vehicle, pedestrian and cyclist forward collision | `ECU-AD-RC`, `ECU-AD-CA`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL` | Driver, `ECU-CH-ESC`, `ECU-CH-BBW` | UN R152 AEBS; ISO 26262 ASIL-D *(illustrative)*; ISO 21448 glare/occlusion triggering conditions | Ignition on, front camera/radar calibrated, speed within ODD *(assumption)* | Timely deceleration request before collision; EDR trigger if intervention occurs | Sensor disagreement → `DEGRADED_PERCEPTION`; supervisor mismatch → MRM stop; brake fault → D2 fail-safe |
| `UC-AD-002` | Adaptive cruise control and stop-and-go headway regulation | `ECU-AD-ACC`, `ECU-AD-SF`, `ECU-AD-MAP`, `ECU-AD-TSR` | Driver, `ECU-PT-VCU`, `ECU-CH-ESC` | ISO 26262 ASIL-D *(illustrative)*; UN R157 headway concepts | Driver engagement, valid speed limit and object tracks | Speed/headway profile within comfort and actuator envelope | Lead-object loss → freeze headway then cancel; timeout → driver takeover |
| `UC-AD-003` | Lane-keeping assist and highway lane centring | `ECU-AD-LKA`, `ECU-AD-SF`, `ECU-AD-PLN` | Driver, `ECU-CH-EPS`, `ECU-BD-COL` | ISO 26262 ASIL-D *(illustrative)*; UN R157 lane-keeping concepts | Lane markings or map-supported lane boundary visible | Bounded torque/angle request; driver override always wins | Lane confidence below threshold → cancel with HMI; EPS reject → suppress request |
| `UC-AD-004` | Blind-spot and rear cross-traffic information | `ECU-AD-BSM`, `ECU-AD-FR`, `ECU-AD-CAM-R` | Driver, `HPC-COCKPIT` telltale | UN R151 Amd.1 BSIS bicycle envelope: 5–20 km/h, lateral 0.9–4.25 m, <=30 m rear / <=7 m ahead of front-right corner; passenger-car adaptation *(assumption)*; ASIL-B *(illustrative)* | Corner radar and rear camera calibrated | Warning with false-alarm debounce when monitored zone occupied | Source loss → suppress warning and report `DEGRADED_PERCEPTION`; never actuates |
| `UC-AD-005` | Automated and remote parking with USS and surround-view fusion | `ECU-AD-PA`, `ECU-AD-USS`, `ECU-AD-SVC`, `ECU-AD-CAM-R` | Driver or authorised operator, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-BD-LCM` | ASIL-B/D decomposition *(illustrative)*; ISO 21448 low-speed VRU scenarios | Low speed, gear selected, USS array health OK | Planned trajectory executed with close-range obstacle stop | USS echo anomaly → emergency stop via safety island |
| `UC-AD-006` | Driver monitoring, fatigue and L3 fallback readiness | `ECU-AD-DMS`, `ECU-AD-ADS` | Driver, `HPC-COCKPIT`, alert path | UN R157 driver availability recognition; ASIL-B *(illustrative)* | Cabin NIR illumination within limits, face detected | Continuous availability score and transition-demand eligibility | Gaze/head pose unavailable → transition demand and MRM |
| `UC-AD-007` | Traffic-sign recognition and speed-limit assist | `ECU-AD-TSR`, `ECU-AD-MAP`, `ECU-AD-ACC` | Driver, cluster/HUD | ASIL-B *(illustrative)*; ISO 21448 adverse weather/occlusion | Front camera calibrated, map tile available | Classified limit reconciled with map and fed to ACC/PLN | Confidence low or map/sign conflict → conservative limit and HMI note |
| `UC-AD-008` | Surround-view stitching and 360-degree display feed | `ECU-AD-SVC`, `ECU-AD-CAM-R` | Driver, `HPC-COCKPIT` display | ASIL-B *(illustrative)*; display is advisory only | 4–6 cameras calibrated *(assumption)* | Seamless projected view with calibration validity flag | Camera loss → occluded region marked, warning telltale, no control impact |
| `UC-AD-009` | Night-vision pedestrian and animal warning | `ECU-AD-NV`, `ECU-AD-SF` | Driver, `HPC-COCKPIT`, `ECU-AD-PLN` | ASIL-B *(illustrative)*; ISO 21448 thermal contrast limits | Optional hardware present, shutter calibration valid | Thermal object class and deceleration hint | Bolometer shutter fault → disable function and report DTC |
| `UC-AD-010` | Conditional L3 automated driving inside ODD with MRM | `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-CA` | Driver, D2 brake/steer, `ECU-SY-EDR`, `ECU-BD-LCM` | UN R157 Rev.1 / 01 series ALKS (<=130 km/h; MRM deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, reactivation only after new engine start/run cycle); UN R152 Supp.6 AEBS/ADS mutual exclusion; ISO 26262 ASIL-D / SIL-3 *(illustrative)*; ISO 21448:2022 ODD | Motorway/geofenced ODD, both compute channels healthy, DMS ready, AEBS path deactivated while ADS active | Sustained lateral/longitudinal control with transition demand when ODD exit approaches | ODD exit, dual-channel mismatch or supervisor fault → MRM to safe stop; AEBS automatically reactivated when ADS deactivates |
| `UC-AD-011` | V2X intersection, emergency-vehicle and hazard warnings | `ECU-AD-V2X`, `ECU-AD-ADS`, `ECU-AD-SF` | External road users, `ECU-NW-FW`, HMI | ISO/SAE 21434, UN R155, certificate validation; ASIL-B *(illustrative)* | Valid V2X certificate, GNSS time reference, message freshness | Authenticated ITS message consumed as advisory input | Signature/freshness failure → discard, log security event, never command actuation |
| `UC-AD-012` | Cold start, sensor bring-up, diagnostics, calibration and OTA A/B rollback | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-ADS`, all sensor IDs | Tester, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-NW-TSYNC`, `ZCU-*` | UN R156 SUMS; ISO 14229 / ISO 13400; ISO 24089 | Secure boot enabled, golden slot present | gPTP lock, calibration hash verified, signed update activated or rolled back | Boot/calibration hash mismatch → golden slot rollback and fail-silent D3 |

---

## 4. Requirements (All 8 Mandatory Types)

Requirement IDs use `REQ-AD-<TYPE>-NNN` and trace to canonical IDs and use cases. All numeric values are *(illustrative)* or *(assumption)* unless a cited regulation is named.

### 4.1 Functional Requirements

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-FUN-001` | `ECU-AD-SF` shall ingest time-aligned radar, camera, LiDAR, ultrasonic and V2X inputs and publish a unified world model with object tracks, occupancy grid and per-source degradation flags. | ASIL-D *(illustrative)* / P1 | `ATP-AD-001`, `STP-AD-002`, `ITP-AD-002` | `ECU-AD-SF`; `UC-AD-001`, `UC-AD-002`, `UC-AD-003` |
| `REQ-AD-FUN-002` | `ECU-AD-RC` shall associate front radar objects with front camera detections and output a fused front-object list with covariance before downstream AEB/ACC consumers. | ASIL-D *(illustrative)* / P1 | `STP-AD-003`, `ITP-AD-003` | `ECU-AD-RC`; `UC-AD-001` |
| `REQ-AD-FUN-003` | `ECU-AD-ACC` shall regulate target headway and speed profile against the lead object and speed-limit input, emitting torque and deceleration requests within the D2 actuator envelope. | ASIL-D *(illustrative)* / P1 | `ATP-AD-002`, `STP-AD-004` | `ECU-AD-ACC`; `UC-AD-002` |
| `REQ-AD-FUN-004` | `ECU-AD-LKA` shall compute a bounded lane-centring torque or angle request and immediately suppress it on driver override detected by `ECU-BD-COL`. | ASIL-D *(illustrative)* / P1 | `ATP-AD-003`, `STP-AD-005` | `ECU-AD-LKA`; `UC-AD-003` |
| `REQ-AD-FUN-005` | `ECU-AD-BSM` shall evaluate corner-radar and rear-camera zone occupancy with debounce and issue a visual/tactile warning without any actuation authority. | ASIL-B *(illustrative)* / P2 | `ATP-AD-004`, `STP-AD-006` | `ECU-AD-BSM`; `UC-AD-004` |
| `REQ-AD-FUN-006` | `ECU-AD-PA` shall detect parking slots, generate a low-speed trajectory from USS and surround-view inputs, and request an immediate stop when close-range obstacles violate the safety corridor. | ASIL-B/D *(illustrative)* / P1 | `ATP-AD-005`, `STP-AD-007` | `ECU-AD-PA`; `UC-AD-005` |
| `REQ-AD-FUN-007` | `ECU-AD-DMS` shall classify driver gaze, head pose and fatigue from cabin NIR imagery and publish an availability score to `ECU-AD-ADS`. | ASIL-B *(illustrative)* / P1 | `STP-AD-008` | `ECU-AD-DMS`; `UC-AD-006` |
| `REQ-AD-FUN-008` | `ECU-AD-TSR` shall detect and classify traffic signs, reconcile with `ECU-AD-MAP` speed attributes, and publish the conservative limit to `ECU-AD-ACC` and `ECU-AD-PLN`. | ASIL-B *(illustrative)* / P2 | `STP-AD-009` | `ECU-AD-TSR`; `UC-AD-007` |
| `REQ-AD-FUN-009` | `ECU-AD-ADS` shall supervise ODD boundaries, dual-compute diversity and fallback-ready-user state, and coordinate a minimal risk manoeuvre (MRM) on ODD exit or channel disagreement. | SIL-3 / ASIL-D *(illustrative)* / P1 | `ATP-AD-006`, `STP-AD-010`, `ITP-AD-006` | `ECU-AD-ADS`; `UC-AD-010` |
| `REQ-AD-FUN-010` | `ECU-AD-DC` shall arbitrate ADAS mode requests, aggregate sensor health from all D3 partitions, and publish the active mode and ODD validity to HMI and D2/D1 gateways. | ASIL-D *(illustrative)* / P1 | `ATP-AD-007`, `ITP-AD-007` | `ECU-AD-DC`; `UC-AD-010`, `UC-AD-012` |
| `REQ-AD-FUN-011` | `ECU-AD-DC` shall deactivate the AEBS path (`ECU-AD-CA` / `ECU-AD-RC` / `ECU-AD-CTRL` contribution to `ECU-CH-CA`) upon activation of an ADS feature, prevent AEBS activation while the ADS feature is active, and automatically reactivate AEBS upon ADS deactivation, per UN R152 02 series Supplement 6 draft paras 5.4.4.1–5.4.4.2. | ASIL-D *(illustrative)* / P1 | `ATP-AD-006`, `STP-AD-031` | `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-AD-CA`; `UC-AD-001`, `UC-AD-010` |

### 4.2 Performance and Timing Requirements

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-PRF-001` | End-to-end braking chain from camera/radar capture to D2 brake request shall complete within the FTTI budget of 100–150 ms *(illustrative)*, with the ASIL-D supervisor sub-chain <20 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `STP-AD-011` (HIL + trace timestamping) | `ECU-AD-RC`, `ECU-AD-CA`, `ECU-AD-CTRL`; `UC-AD-001` |
| `REQ-AD-PRF-002` | `ECU-AD-SF` world-model publication cycle shall be 20 ms *(illustrative)* with a deadline-miss escalation after >50 ms *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `ITP-AD-002` | `ECU-AD-SF`; `UC-AD-001` |
| `REQ-AD-PRF-003` | gPTP capture-timestamp alignment across sensor modalities shall be <1 ms *(assumption)* with 100 ms holdover *(assumption)* before fusion freezes. | ASIL-D *(illustrative)* / P1 | `STP-AD-012` | `ECU-AD-LID`, `ECU-AD-SF`, `ECU-NW-TSYNC`; `UC-AD-012` |
| `REQ-AD-PRF-004` | Motion-request CAN FD frames shall transmit at 10 ms cycle with 30 ms reception timeout and 3-cycle debounce *(illustrative)*. | ASIL-D *(illustrative)* / P1 | `ITP-AD-004` | `ECU-AD-CTRL`, `ECU-AD-LKA`, `ECU-AD-ACC`; `UC-AD-001` |
| `REQ-AD-PRF-005` | Camera serial frames shall run at 30–60 fps *(illustrative)*; a 100 ms frame timeout *(illustrative)* or 3-frame sensor fault debounce *(illustrative)* shall quarantine the source. | ASIL-B/D *(illustrative)* / P2 | `STP-AD-013` | `ECU-AD-CAM-F`, `ECU-AD-CAM-R`; `UC-AD-001` |
| `REQ-AD-PRF-006` | LiDAR point-cloud input shall run at 10–20 Hz *(illustrative)* with a 150 ms timeout *(illustrative)* and partial-scan veto. | ASIL-B *(illustrative)* / P2 | `STP-AD-014` | `ECU-AD-LID`, `ECU-AD-SF`; `UC-AD-010` |
| `REQ-AD-PRF-007` | Each ASIL-D HPC partition shall reserve worst-case CPU and NPU execution time with a static resource group *(assumption: <=60 % steady-state compute)* so safety-island and planning tasks remain schedulable under thermal derate. | ASIL-D *(illustrative)* / P1 | `ITP-AD-008` (load and DVFS stress) | `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`; `UC-AD-012` |

### 4.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-SAF-001` | Safety Goal `SG-AD-001`: the D3 domain shall not issue an unintended deceleration or steering request that leads to an unreasonable risk; ASIL-D *(illustrative)* decomposition between `HPC-ADAS` primary path and `SAFETY-ISLAND` independent evaluator. | ASIL-D *(illustrative)* / P1 | `ATP-AD-008`, `STP-AD-015`, fault injection | `ECU-AD-CA`, `ECU-AD-CTRL`; `UC-AD-001`, `UC-AD-010` |
| `REQ-AD-SAF-002` | Technical Safety Requirement `TSR-AD-001`: `ECU-AD-CTRL` and `ECU-AD-CA` shall independently check primary motion requests against actuator envelope, vehicle dynamics and a second diverse channel before forwarding; mismatch shall command MRM via `ECU-CH-BBW-RED` and `ECU-CH-EPS`. | ASIL-D *(illustrative)* / P1 | `STP-AD-016`, `ITP-AD-005` | `ECU-AD-CTRL`, `ECU-AD-CA`; `UC-AD-010` |
| `REQ-AD-SAF-003` | `SAFETY-ISLAND` shall be supplied from an independent unswitched power branch with independent clock, lockstep core and dedicated CAN FD transceiver; loss of HPC compute shall not disable the MRM path. | ASIL-D *(illustrative)* / P1 | `STP-AD-017` (power/clock fault injection) | `ECU-AD-CTRL`, `ECU-AD-CA`; `UC-AD-010` |
| `REQ-AD-SAF-004` | Freedom from interference (FFI) shall be demonstrated between ASIL-D partitions and QM/NPU/GPU/DDR partitions through spatial/temporal isolation, memory protection and resource-group budgets per ISO 26262 Part 6 practice. | ASIL-D *(illustrative)* / P1 | `STP-AD-018`, `ITP-AD-009` | `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-AD-SF`; `UC-AD-010` |
| `REQ-AD-SAF-005` | Safe state for AEB/LKA/ACC is request cancellation (fail-silent on the HPC path) with driver control retained; safe state for active L3 is MRM to a controlled stop with hazard lights and `ECU-SY-EDR` trigger. | ASIL-D *(illustrative)* / P1 | `ATP-AD-009`, `STP-AD-019` | `ECU-AD-CTRL`, `ECU-AD-ADS`; `UC-AD-001`, `UC-AD-010` |
| `REQ-AD-SAF-006` | SOTIF measures per ISO 21448 shall cover glare, low reflectivity, adverse weather, occlusion and sensor blind zones by cross-modality plausibility, ODD restriction and degradation flags when no E/E fault is present. | ASIL-B/D *(illustrative)* / P1 | `ATP-AD-010` (scenario-based V&V), `STP-AD-020` | `ECU-AD-SF`, `ECU-AD-RC`, `ECU-AD-NV`; `UC-AD-001`, `UC-AD-009` |
| `REQ-AD-SAF-007` | `ECU-AD-DMS` unavailability or driver inattention during L3 shall raise a transition demand and escalate to MRM if availability is not restored within the OEM-calibrated window *(assumption)*; fallback readiness shall be proven at system level and not from DMS output alone. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-021` | `ECU-AD-DMS`, `ECU-AD-ADS`; `UC-AD-006` |
| `REQ-AD-SAF-008` | MRM commanded by `ECU-AD-CTRL` under UN R157 Rev.1 (01 series) shall aim for deceleration demand <=4.0 m/s^2 except briefly for haptic warning or severe failure, activate hazard warning lights at MRM start, bring the vehicle to standstill in a target stop area, deactivate at standstill, and permit reactivation only after a new engine start/run cycle; the 00-series earliest MRM start of 10 s after transition demand shall be respected where applicable. | ASIL-D *(illustrative)* / P1 | `ATP-AD-006`, `STP-AD-032` | `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-BD-LCM`; `UC-AD-010` |
| `REQ-AD-SAF-009` | ODD definition and triggering conditions for map staleness, glare, occlusion and adverse weather shall follow the ISO 34503:2023 hierarchical ODD taxonomy and be verified with scenario-based evaluation per ISO 34505:2025 under ISO 21448:2022. | ASIL-B/D *(illustrative)* / P1 | `ATP-AD-010`, `STP-AD-033` | `ECU-AD-ADS`, `ECU-AD-MAP`, `ECU-AD-SF`; `UC-AD-010` |

### 4.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-SEC-001` | All external-facing D3 interfaces shall perform TARA-driven authentication: V2X certificate signature and freshness verification in the HSM, TLS 1.3 for backend links, MACsec on the TSN backbone and SecOC on CAN FD motion channels. | CAL 3 *(assumption)* / P1 | `STP-AD-022`, `ITP-AD-010` | `ECU-AD-V2X`, `ECU-AD-SF`, `ECU-AD-CTRL`; `UC-AD-011` |
| `REQ-AD-SEC-002` | Secure boot with signed images and model-hash verification shall gate activation of perception/planning partitions; an invalid signature shall select the golden A/B slot and log a security event to `ECU-SY-DEM`. | CAL 3 *(assumption)* / P1 | `STP-AD-023`, `ITP-AD-011` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`; `UC-AD-012` |
| `REQ-AD-SEC-003` | D3 SWCs shall implement an input-authenticity guard: unsigned, replayed or out-of-freshness-window sensor or V2X frames shall be dropped before fusion and never reach the motion-request path. | CAL 3 *(assumption)* / P1 | `UTP-AD-005`, `ITP-AD-012` | `ECU-AD-SF`, `ECU-AD-V2X`; `UC-AD-011` |
| `REQ-AD-SEC-004` | Diagnostic calibration writes and sensor parameter changes shall be gated by UDS `0x27` SecurityAccess (seed/key) or `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026 and role-based authorisation; all attempts shall be audit-logged per UN R155/R156. | CAL 2 *(assumption)* / P2 | `ITP-AD-013` | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-SVC`; `UC-AD-012` |
| `REQ-AD-SEC-005` | `ECU-AD-V2X` shall verify the ITS certificate chain to a trust anchor, `ITS-AID` and `SSP` permissions, CRL/CTL revocation freshness and pseudonym rotation per ETSI TS 102 941 / TS 103 097 / TS 103 601 before any message reaches fusion. | CAL 3 *(assumption)* / P1 | `ITP-AD-022` | `ECU-AD-V2X`, `ECU-AD-SF`; `UC-AD-011` |

### 4.5 Diagnostics Requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-DIA-001` | Every D3 canonical ID shall be reachable via DoIP ISO 13400 and UDS ISO 14229-1 services `0x19` (ReadDTCInformation), `0x22` (ReadDataByIdentifier), `0x2E` (WriteDataByIdentifier), `0x31` (RoutineControl), `0x34`–`0x37` (Download/Transfer/Exit) with `P2Server` 50 ms and `P2*` 5000 ms *(standard)*. | QM–ASIL-D / P1 | `ITP-AD-014` | All 22 `ECU-AD-*` IDs; `UC-AD-012` |
| `REQ-AD-DIA-002` | Sensor integrity faults (link CRC, E2E counter, timeout, calibration checksum, thermal) shall set a source-specific DTC *(illustrative numbering: `U1A10`–`U1A3F`)* and set the corresponding `DEGRADED_PERCEPTION` bit in `ECU-AD-DC` health DID *(assumption)*. | ASIL-B/D *(illustrative)* / P1 | `STP-AD-024`, `ITP-AD-015` | `ECU-AD-SF`, `ECU-AD-DC`, sensor IDs; `UC-AD-001` |
| `REQ-AD-DIA-003` | Calibration routines (`0x31`) for camera intrinsics, radar alignment and extrinsic 360-degree stitching shall verify a signed payload and checksum before committing to non-volatile storage; failed commit shall retain the previous valid calibration. | ASIL-B *(illustrative)* / P2 | `ITP-AD-016` | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-SVC`; `UC-AD-012` |
| `REQ-AD-DIA-004` | `ECU-AD-ADS` and `ECU-AD-CTRL` shall expose EDR trigger and MRM reason DIDs to `ECU-SY-EDR` and record the last pre-event object list and safety-island decision hash *(assumption)*. | ASIL-D *(illustrative)* / P1 | `STP-AD-025` | `ECU-AD-ADS`, `ECU-AD-CTRL`; `UC-AD-010` |

### 4.6 Configuration and Variant Requirements

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-CFG-001` | Variant `VAR-CEV-001` *(assumption: base electric vehicle)* shall instantiate front camera, front/corner radar, USS, DMS, TSR, SVC and L2 ADAS functions; LiDAR, NV and L3 `ECU-AD-ADS` dual-compute channel are optional. | QM / P1 | `ATP-AD-011` (variant matrix) | `ECU-AD-DC`, `ECU-AD-ADS`; `UC-AD-001`, `UC-AD-010` |
| `REQ-AD-CFG-002` | Variant `VAR-PSUV-001` *(assumption: premium SUV)* shall enable the full 22-ID superset including LiDAR, NV, V2X and L3 fail-operational `ECU-AD-ADS`/`ECU-AD-CTRL`. | QM / P1 | `ATP-AD-012` | All 22 `ECU-AD-*` IDs; `UC-AD-010` |
| `REQ-AD-CFG-003` | Variant `VAR-CVAN-001` *(assumption: commercial van)* shall enable UN R151 BSIS and UN R152 AEBS parameter sets with heavy-vehicle blind-spot monitoring zones; parking and night vision are disabled by configuration. | QM / P2 | `ATP-AD-013` | `ECU-AD-BSM`, `ECU-AD-RC`, `ECU-AD-CA`; `UC-AD-001`, `UC-AD-004` |
| `REQ-AD-CFG-004` | All D3 variants shall select one of the certified parameter sets by signed variant manifest at boot; an unknown or tampered manifest shall fail-silent the ADAS activation gate. | ASIL-D *(illustrative)* / P1 | `ITP-AD-017` | `ECU-AD-DC`, `ECU-AD-ADS`; `UC-AD-012` |

### 4.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-IF-001` | Sensor-to-fusion logical interface shall follow ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 semantics (which replaced withdrawn ISO 23150:2023) for radar, LiDAR, camera and ultrasonic object, feature and detection structures, bound in AUTOSAR AP R24-11 via `ara::adi::sensoritf`, including `TimeStamp`, coordinate frame, existence probability and standardised `SensorHealthInformationInterface`, calibration, thermal-defect and external-disturbance flags; raw camera serial links remain outside ISO 23150 scope. | ASIL-D *(illustrative)* / P1 | `ITP-AD-018` (conformance + schema test) | `ECU-AD-SF`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-CAM-F`; `UC-AD-001` |
| `REQ-AD-IF-002` | Object attributes shall use SI units (m, m/s, s, rad) with little-endian byte order on automotive Ethernet and explicit network byte order on SOME/IP payloads; DDS topics shall carry QoS deadline and liveliness. | ASIL-D *(illustrative)* / P1 | `ITP-AD-019` | `ECU-AD-SF`, `ECU-AD-PLN`; `UC-AD-002` |
| `REQ-AD-IF-003` | CAN FD motion requests shall use AUTOSAR E2E Profile 5 with CRC-16 and counter, 10 ms cycle *(illustrative)* and 30 ms timeout *(illustrative)*; Ethernet world-model topics shall use DDS QoS deadline plus CRC-32 payload integrity. | ASIL-D *(illustrative)* / P1 | `ITP-AD-020` (fault injection) | `ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-AD-SF`; `UC-AD-001` |
| `REQ-AD-IF-004` | `ECU-AD-DC` shall expose SOME/IP + SOME/IP-SD services for `ModeArbitration`, `SensorHealth` and `ODDStatus`; `ECU-AD-V2X` shall expose an authenticated `ITSMessage` service; all services shall be registered in the service discovery allow-list. | ASIL-B/D *(illustrative)* / P2 | `ITP-AD-021` | `ECU-AD-DC`, `ECU-AD-V2X`, `ECU-AD-ADS`; `UC-AD-010`, `UC-AD-011` |
| `REQ-AD-IF-005` | IEEE 802.1AS gPTP shall provide the single domain timebase; TSN 802.1Qbv gates and 802.1CB FRER shall protect safety-critical streams, with MACsec on the backbone. The +/-500 ns 7-hop figure cited by AUTOSAR is an AVB link target and not an automotive capture-skew guarantee; per-modality exposure and rolling-shutter skew shall be calibrated separately. | ASIL-D *(illustrative)* / P1 | `STP-AD-026` | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-NW-TSYNC`; `UC-AD-010` |
| `REQ-AD-IF-006` | AUTOSAR E2E Profiles 2/5 protect only periodic or semi-periodic data and provide **detection only**; for every event-triggered SOME/IP or DDS topic an explicit timeout/liveliness reaction owner shall supervise timeliness, and the E2E consumer (not the E2E library) shall execute quarantine or MRM. | ASIL-D *(illustrative)* / P1 | `ITP-AD-023` | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-AD-DC`; `UC-AD-001`, `UC-AD-010` |

### 4.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | ASIL / Priority | Verification | Trace |
|---|---|---|---|---|
| `REQ-AD-ENV-001` | D3 hardware shall meet UN R10 electromagnetic compatibility and ISO 16750 mechanical, temperature, humidity and chemical loading for under-hood, cabin and exterior sensor mounting locations. | QM–ASIL-D / P1 | `STP-AD-027` (environmental qualification) | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-USS`, `ECU-AD-LID`; `UC-AD-012` |
| `REQ-AD-ENV-002` | Sensor heaters (camera lens, radar radome, LiDAR window) shall be load-shed by `ECU-EN-EFUSE` during crank dip while the `SAFETY-ISLAND` branch and redundant CAN FD remain supplied with hold-up storage *(assumption: 10 s)*. | ASIL-D *(illustrative)* / P1 | `STP-AD-028` (crank-dip test) | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-CTRL`; `UC-AD-012` |
| `REQ-AD-ENV-003` | `HPC-ADAS` thermal derate shall shed QM inference and non-safety perception first under `ECU-EN-TSUP` cooling priority; the safety-island compute reserve is never throttled. | ASIL-D *(illustrative)* / P1 | `STP-AD-029` | `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-CTRL`; `UC-AD-012` |
| `REQ-AD-ENV-004` | Nominal subsystem power budgets *(illustrative)*: front camera 4–8 W, radar 3–6 W per head, LiDAR 8–15 W, USS <2 W per zone, V2X 3–5 W, NV 4–7 W, DMS 2–4 W, `HPC-ADAS` 120–250 W peak / 25–45 W cruise, safety island 3–8 W. | QM / P2 | `STP-AD-030` (power measurement) | All 22 `ECU-AD-*` IDs; `UC-AD-012` |

---

## 5. V-Model Level Chain and Paired ATP / STP / ITP / UTP

Development levels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 work products. `**Status**: Approved` is required at every gate before the paired test plan may verify its artefact; the `**Implements**:` directive must name at least one development ID from the immediately preceding level (DOM → SYS.1 → HAZ → SYS.2 → HWE → SWE.1 → SWE.2 → SWE.3 → SWE.4).

| Level | Development ID and artefact | `**Implements**:` directive (preceding level) | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace to canonical ID | Gate status |
|---|---|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-AD-001` Domain intent | `**Implements**:` `DOM-AD-001` (root vehicle intent) | D3 delivers perception, ODD supervision and E2E-protected motion requests across variants; actuation stays in D2/D1 | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-AD-001` | Vehicle-level acceptance of ADAS feature intent and regulatory scope | All 22 `ECU-AD-*` | `**Status**: Approved` |
| `SYS.1` | `SYS1-AD-001` Vehicle/system requirements | `**Implements**:` `DOM-AD-001` | Safety Goal `SG-AD-001` (ASIL-D *(illustrative)*), UN R152/R151/R157 regulatory behaviour, end-to-end FTTI budget | SYS.1 Extract | HARA, Safety Goals | `ATP-AD-002` | Vehicle acceptance on proving ground and scenario catalogues | `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-AD-CA` | `**Status**: Approved` |
| `HAZ` | `HAZ-AD-001` HARA, SOTIF and FMEA | `**Implements**:` `SYS1-AD-001` | Safety Goal `SG-AD-001`; ISO 21448:2022 triggering conditions, ISO 34503:2023 ODD taxonomy and ISO 34505:2025 scenario set; UN R152 AEBS/ADS mutual exclusion hazard | SYS.1 / SYS.2 hazard analysis | HARA, Safety Goals, SOTIF hazard analysis | `ATP-AD-008`, `ATP-AD-010` | Hazard review, scenario-based V&V and dependent-failure analysis | `ECU-AD-ADS`, `ECU-AD-CA`, `ECU-AD-SF`, `ECU-AD-DC` | `**Status**: Approved` |
| `SYS.2` | `SYS2-AD-001` System allocation and TSR | `**Implements**:` `HAZ-AD-001`, `SYS1-AD-001` | Allocate fusion to `HPC-ADAS`, sensor termination to `ZCU-*`, independent supervisor to `SAFETY-ISLAND`; `TSR-AD-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-AD-001` | System/HIL test of partitioning, FFI and fault reactions | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-AD-CA` | `**Status**: Approved` |
| `HWE` | `HWE-AD-001` Hardware requirements | `**Implements**:` `SYS2-AD-001` | Dual ADAS SoC class + lockstep safety MCU, GMSL2/1000BASE-T1/CAN FD transceivers, independent power/clock, HSM | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-AD-002` | HW fault injection, EMC/power/temperature qualification | `ECU-AD-DC`, `ECU-AD-CTRL`, `ECU-AD-FR` | `**Status**: Approved` |
| `SWE.1` | `SWE1-AD-001` Software requirements / SSR | `**Implements**:` `SYS2-AD-001`, `HWE-AD-001` | E2E Profile 5 detection-only guard plus explicit timeout owner, ISO 23150-1/-20:2026 / `ara::adi::sensoritf` health semantics, plausibility, source quarantine, DTC reporting, UDS `0x27`/`0x29` and SecOC behaviour | SWE.1 | SSR, software requirements | `ITP-AD-001` | Interface and safety-mechanism integration test | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-AD-DC` | `**Status**: Approved` |
| `SWE.2` | `SWE2-AD-001` Software architecture | `**Implements**:` `SWE1-AD-001` | AUTOSAR Adaptive SWCs on `ara::com` DDS/SOME/IP and `ara::adi::sensoritf`, Classic SWCs on RTE/VFB at sensor rim, isolated ASIL-D partitions declared as SEooC with assumptions of use | SWE.2 | Software architectural design | `ITP-AD-002` | SWC/service integration, scheduling and FFI test | All 22 `ECU-AD-*` | `**Status**: Approved` |
| `SWE.3` | `SWE3-AD-001` Module / detailed design | `**Implements**:` `SWE2-AD-001` | Runnables, alignment buffer, track association, envelope checker, dual-inverted safety enable, bounded state machine | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-AD-001` | Module unit test with boundary and fault-input vectors | `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL` | `**Status**: Approved` |
| `SWE.4` | `SWE4-AD-001` Code-level design | `**Implements**:` `SWE3-AD-001` | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter guard before actuation, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-AD-002` | Static analysis, unit coverage, memory/timing measurement | `ECU-AD-CTRL`, `ECU-AD-CA`, `ECU-AD-SF` | `**Status**: Approved` |

### 5.1 Paired Test Plan Matrix (spec-kit-v-model)

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion (illustrative coverage) |
|---|---|---|---|---|---|
| Acceptance | `ATP-AD-001`..`ATP-AD-013` | `DOM-AD-001`, `SYS1-AD-001`, `HAZ-AD-001` | `**Implements**:` `DOM-AD-001`, `SYS1-AD-001`, `HAZ-AD-001`; verifies `REQ-AD-FUN-*`, `REQ-AD-SAF-005`/`008`/`009`, `REQ-AD-CFG-001..004` | `**Status**: Approved` on `HAZ` / `SYS.1` | All UC-AD-001..012 acceptance scenarios passed; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-AD-001`..`STP-AD-033` | `SYS2-AD-001`, `HWE-AD-001` | `**Implements**:` `SYS1-AD-001`, `HAZ-AD-001`, `SYS2-AD-001`, `HWE-AD-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, timebase and power/thermal budgets verified; no unhandled single-point fault on MRM path; UN R157 MRM envelope and UN R152 AEBS/ADS exclusion verified |
| Integration | `ITP-AD-001`..`ITP-AD-023` | `SWE1-AD-001`, `SWE2-AD-001` | `**Implements**:` `SWE1-AD-001`, `SWE2-AD-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-1/-20:2026 / ADI schema conformance, E2E timeout ownership, SecOC/MACsec, UDS `0x27`/`0x29`, ETSI V2X trust and service discovery verified |
| Unit | `UTP-AD-001`..`UTP-AD-006` | `SWE3-AD-001`, `SWE4-AD-001` | `**Implements**:` `SWE3-AD-001`, `SWE4-AD-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, branch coverage *(assumption: 100 % for ASIL-D safety guards)*, WCET within budget |

Bidirectional traceability is maintained in the Spec Kit `v-model/traceability-matrix.md` artifact with `Implements` (development → test) and `Verifies` (test → requirement) links; this domain page is the single source of truth for requirement IDs and canonical ID references.

---

## 6. Architecture, Decision, Sequence and State Views

### 6.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-AD-001`, `HWE-AD-001`, `REQ-AD-IF-005`, `REQ-AD-SAF-003`.

```mermaid
flowchart TD
  subgraph EDGE["Zone and edge sensor terminations G2 and G5"]
    CAMF["ECU-AD-CAM-F front camera"]
    CAMR["ECU-AD-CAM-R rear and side cameras"]
    FR["ECU-AD-FR front and corner radar"]
    LID["ECU-AD-LID LiDAR point cloud"]
    USS["ECU-AD-USS ultrasonic array"]
    V2X["ECU-AD-V2X C-V2X PC5 radio"]
    NV["ECU-AD-NV thermal night camera"]
  end
  subgraph ZONES["Zonal controllers"]
    ZFL["ZCU-FL front-left eFuse and aggregation"]
    ZFR["ZCU-FR front-right eFuse and aggregation"]
    ZRL["ZCU-RL rear-left eFuse and aggregation"]
    ZRR["ZCU-RR rear-right eFuse and aggregation"]
  end
  subgraph NET["Redundant TSN backbone"]
    SW["TSN switches gPTP grandmaster MACsec FRER"]
  end
  subgraph HPC["HPC-ADAS virtual ECU partitions G3"]
    DC["ECU-AD-DC mode arbitration and sensor health"]
    RC["ECU-AD-RC radar and camera association"]
    SF["ECU-AD-SF world model fusion"]
    MAP["ECU-AD-MAP HD map and localisation"]
    TSR["ECU-AD-TSR traffic sign recognition"]
    PLN["ECU-AD-PLN behaviour and trajectory planning"]
    ACC["ECU-AD-ACC longitudinal control"]
    LKA["ECU-AD-LKA lateral assistance"]
    BSM["ECU-AD-BSM blind spot warning"]
    PA["ECU-AD-PA parking assist"]
    ADS["ECU-AD-ADS L3 ODD supervisor"]
    CA1["ECU-AD-CA primary evaluator"]
  end
  subgraph COCKPIT["HPC-COCKPIT vision and HMI"]
    DMS["ECU-AD-DMS driver monitoring"]
    SVC["ECU-AD-SVC surround view stitching"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent ASIL-D G1 and G4"]
    CTRL["ECU-AD-CTRL request firewall and MRM"]
    CA2["ECU-AD-CA redundant evaluator"]
  end
  subgraph ACT["Actuator island D2 and D1"]
    ESC["ECU-CH-ESC and ECU-CH-BBW"]
    RED["ECU-CH-BBW-RED and ECU-CH-EPS"]
    VCU["ECU-PT-VCU"]
    HMI["Cluster and HUD warnings"]
  end
  CAMF --> ZFL
  FR --> ZFL
  FR --> ZFR
  LID --> ZFL
  USS --> ZFL
  USS --> ZRR
  V2X --> ZFL
  NV --> ZFL
  CAMR --> ZRL
  CAMR --> ZRR
  ZFL --> SW
  ZFR --> SW
  ZRL --> SW
  ZRR --> SW
  SW --> DC
  DC --> RC
  DC --> SF
  RC --> SF
  MAP --> SF
  TSR --> PLN
  SF --> PLN
  PLN --> ACC
  PLN --> LKA
  PLN --> PA
  PLN --> ADS
  BSM --> SF
  SF --> SVC
  DMS --> ADS
  ADS --> CA1
  CA1 --> CTRL
  CA2 --> CTRL
  ACC --> VCU
  LKA --> ESC
  CTRL -- "CAN FD E2E Profile 5 direct safety channel" --> RED
  CTRL -- "MRM brake request" --> ESC
  SVC --> HMI
  BSM --> HMI
```

### 6.2 Functional and Algorithmic Decision Flow (FR / ALG)

Traces `REQ-AD-FUN-001`, `REQ-AD-SAF-002`, `REQ-AD-SAF-006`, `REQ-AD-IF-003`, `SWE3-AD-001`.

```mermaid
flowchart TD
  START["Sensor frame or radar object ingress"] --> TS["Apply gPTP capture timestamp"]
  TS --> INTEG{"Link CRC E2E counter and freshness valid"}
  INTEG -->|"No"| QUAR["Quarantine source and set Dem event"]
  QUAR --> DEG["DEGRADED_PERCEPTION"]
  INTEG -->|"Yes"| PL["ISO 23150 plausibility gate: FOV range velocity sensor agreement"]
  PL -->|"Disagreement"| VETO["Veto track and flag sensor degradation"]
  VETO --> DEG
  PL -->|"Pass"| FUSE["Fuse into world model with covariance"]
  FUSE --> ODD{"ODD and localisation valid"}
  ODD -->|"No"| MRM["Request minimal risk manoeuvre"]
  DEG --> RECOV{"Degraded sources healthy for 500 ms assumption"}
  RECOV -->|"Yes"| START
  RECOV -->|"No"| MRM
  ODD -->|"Yes"| PLAN["Behaviour state and trajectory optimisation"]
  PLAN --> ADSCHK{"ADS feature active"}
  ADSCHK -->|"Yes"| AEBS_OFF["Deactivate AEBS path per UN R152 5.4.4.1"]
  ADSCHK -->|"No"| AEBS_ON["Reactivate AEBS per UN R152 5.4.4.2"]
  AEBS_OFF --> ENV{"Actuator envelope and driver override check"}
  AEBS_ON --> ENV
  ENV -->|"Reject"| SUPP["Suppress request and notify HMI"]
  ENV -->|"Accept"| E2E["Encode E2E Profile 5 request"]
  E2E --> SUP{"Safety island and redundant evaluator agree"}
  SUP -->|"Mismatch"| MRM
  SUP -->|"Match"| ACT["CAN FD direct channel to ESC EPS BBW VCU"]
  MRM --> STOP["SAFE_STOP and driver takeover demand"]
```

### 6.3 Sensor-to-Actuation and Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `REQ-AD-PRF-001`, `REQ-AD-SAF-002`, `REQ-AD-DIA-002`, `STP-AD-015`.

```mermaid
sequenceDiagram
  participant SEN as "ECU-AD-CAM-F and ECU-AD-FR"
  participant ZCU as "ZCU-FL"
  participant SF as "ECU-AD-SF"
  participant PLN as "ECU-AD-PLN"
  participant CTRL as "ECU-AD-CTRL"
  participant ISL as "SAFETY-ISLAND CA"
  participant CH as "ECU-CH-BBW and ECU-CH-EPS"
  participant DEM as "ECU-SY-DEM"
  SEN->>ZCU: "Frame and object with hardware capture timestamp"
  ZCU->>SF: "ISO 23150 logical interface over TSN"
  SF->>SF: "gPTP align CRC E2E plausibility fuse"
  SF->>PLN: "World model with degradation flags"
  PLN->>CTRL: "Motion request and ODD status"
  CTRL->>ISL: "Dual-channel independent plausibility check"
  ISL-->>CTRL: "Agreement verdict"
  CTRL->>CH: "E2E Profile 5 CAN FD request"
  Note over SEN,CH: "Fault injection: corrupt camera E2E counter"
  SEN-->>SF: "Invalid E2E counter frame"
  SF->>DEM: "Report source quarantine DTC"
  SF-->>PLN: "DEGRADED_PERCEPTION and radar-only track"
  PLN-->>CTRL: "Reduced ODD or MRM request"
  CTRL->>CH: "Cancel request or MRM brake command"
  CH-->>CTRL: "Actuator acknowledgment and envelope status"
```

### 6.4 SWC and Software Architecture (SWE.2 / AUTOSAR R24-11)

Traces `SWE2-AD-001`, `REQ-AD-IF-001`..`REQ-AD-IF-006`, `REQ-AD-SAF-004`. Adaptive Platform R24-11 adds DDS protocols, E2E extensions over `ara::com` and DDS, IEEE 1722 Signal-Service-Translation, MACsec support, and ISO 23150-1/-20:2026 sensor-interface enablement through `ara::adi::sensoritf` (a non-platform service exposed via `ara::com`; AP itself is an SEooC); Classic Platform handles hard real-time sensor rim and safety-island SWCs.

```mermaid
flowchart LR
  subgraph AP["HPC-ADAS AUTOSAR Adaptive Platform R24-11"]
    EM["Execution Management and State Management"]
    CM["Communication Management ara::com"]
    DDS["DDS RTPS with deadline and liveliness QoS"]
    SIP["SOME/IP and SOME/IP-SD"]
    S2S["Signal to Service Translation and ISO 23150"]
    E2EAP["E2E protection and SecOC"]
    CRY["Crypto API and HSM abstraction"]
    SWCD["SWC DC_ModeArbiter"]
    SWCS["SWC SF_WorldModel"]
    SWCP["SWC PLN_Trajectory"]
    SWCA["SWC ADS_ODDSupervisor"]
    SWCC["SWC CTRL_Firewall"]
  end
  subgraph CP["ZCU and SAFETY-ISLAND AUTOSAR Classic Platform"]
    RTE["RTE and VFB"]
    COM["Com PduR and E2E Profile 5"]
    CAN["CanIf and CAN FD driver"]
    DEM["Dem and Dcm"]
    SWCR["SWC SensorGateway"]
    SWCM["SWC CA_Supervisor"]
  end
  EM --> SWCD
  SWCD --> CM
  CM --> DDS
  CM --> SIP
  CM --> S2S
  DDS --> E2EAP
  SIP --> E2EAP
  E2EAP --> CRY
  SWCS --> CM
  SWCP --> CM
  SWCA --> CM
  SWCC --> COM
  COM --> CAN
  SWCR --> RTE
  RTE --> COM
  SWCM --> RTE
  DEM --> SWCC
```

### 6.5 Operating State Machine (SWE.3)

Traces `REQ-AD-SAF-005`, `REQ-AD-DIA-001`, `UC-AD-010`, `UC-AD-012`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot and sensor self-test" as BOOT_CALIB
  state "ACTIVE_L2 driver supervised assistance" as ACTIVE_L2
  state "ACTIVE_L3 conditional automation inside ODD" as ACTIVE_L3
  state "DEGRADED_PERCEPTION reduced sensor set" as DEGRADED_PERCEPTION
  state "FALLBACK_READY transition demand active" as FALLBACK_READY
  state "MRM minimal risk manoeuvre" as MRM
  state "SAFE_STOP controlled stop and EDR" as SAFE_STOP
  state "LIMP_HOME fail-silent D3" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "calibration hash or gPTP lock failed"
  BOOT_CALIB --> ACTIVE_L2 : "self-test pass and variant manifest valid"
  ACTIVE_L2 --> DEGRADED_PERCEPTION : "sensor quarantine"
  DEGRADED_PERCEPTION --> ACTIVE_L2 : "sources recovered for 500 ms assumption"
  DEGRADED_PERCEPTION --> LIMP_HOME : "recovery timeout"
  ACTIVE_L2 --> ACTIVE_L3 : "ODD valid and DMS ready and driver request"
  ACTIVE_L3 --> DEGRADED_PERCEPTION : "single source degraded"
  ACTIVE_L3 --> FALLBACK_READY : "ODD exit or DMS inattention"
  FALLBACK_READY --> ACTIVE_L3 : "driver resumed and ODD valid"
  FALLBACK_READY --> MRM : "transition demand timeout assumption"
  DEGRADED_PERCEPTION --> MRM : "ODD invalid"
  ACTIVE_L3 --> MRM : "dual-channel mismatch"
  MRM --> SAFE_STOP : "vehicle stopped and hazard lights on"
  SAFE_STOP --> LIMP_HOME : "new engine start or run cycle and diagnostic reset per UN R157"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A/B slot or calibration committed"
```

### 6.6 Safety-Island Independent Supervisor State Machine (HWE / SWE.3)

Traces `REQ-AD-SAF-001`, `REQ-AD-SAF-002`, `REQ-AD-SAF-003`, `REQ-AD-IF-003`.

```mermaid
stateDiagram-v2
  state "ISLAND_INIT lockstep self-test and independent supply check" as ISLAND_INIT
  state "MONITOR dual-channel agreement" as MONITOR
  state "ENABLE_GATE motion request forwarded" as ENABLE_GATE
  state "REQUEST_CANCEL fail-silent cancellation" as REQUEST_CANCEL
  state "MRM_COMMAND independent brake and steering fallback" as MRM_COMMAND
  state "ISLAND_FAULT safe hardware output" as ISLAND_FAULT
  [*] --> ISLAND_INIT
  ISLAND_INIT --> ISLAND_FAULT : "watchdog or lockstep mismatch"
  ISLAND_INIT --> MONITOR : "self-test pass"
  MONITOR --> ENABLE_GATE : "E2E CRC counter and envelope match"
  MONITOR --> REQUEST_CANCEL : "E2E error or timeout"
  MONITOR --> MRM_COMMAND : "primary and redundant verdict mismatch"
  ENABLE_GATE --> MONITOR : "next 10 ms cycle assumption"
  REQUEST_CANCEL --> MONITOR : "healthy frame restored"
  MRM_COMMAND --> ISLAND_FAULT : "actuator feedback absent"
  ISLAND_FAULT --> [*] : "hardware reset and EDR log"
```

### 6.7 Module Dataflow and Diagnostic Path (SWE.3)

Traces `SWE3-AD-001`, `REQ-AD-DIA-002`, `REQ-AD-SAF-006`.

```mermaid
flowchart TD
  IN["ISO 23150 sensor input buffer"] --> ALN["MOD-AD-SF-ALIGN gPTP retimestamp and frame slot"]
  ALN --> CHK["MOD-AD-SF-INTEG CRC E2E counter freshness"]
  CHK -->|"Invalid"| DEM["Dem event and source quarantine mask"]
  CHK -->|"Valid"| PL["MOD-AD-SF-PLAUS plausibility and modality agreement"]
  PL -->|"Conflict"| DEM
  PL -->|"Pass"| FUS["MOD-AD-SF-FUSE track association and occupancy grid"]
  FUS --> PUB["DDS DataWriter world model with QoS deadline"]
  PUB --> ODD["MOD-AD-DC-ODD ODD boundary and health mask"]
  ODD --> PLAN["MOD-AD-PLN-ENV actuator envelope and cost check"]
  PLAN --> CTRL["MOD-AD-CTRL-E2E dual-inverted enable and CRC"]
  CTRL --> OUT["CAN FD safety channel"]
  DEM --> DC["MOD-AD-DC-HEALTH degraded bitmask DID"]
```

### 6.8 Diagnostics, Calibration and OTA A/B Rollback Sequence (SWE.2 / UN R156)

Traces `REQ-AD-DIA-001`, `REQ-AD-DIA-003`, `REQ-AD-SEC-002`, `REQ-AD-CFG-004`, `UC-AD-012`.

```mermaid
sequenceDiagram
  participant TST as "Diagnostic tester"
  participant DCM as "ECU-SY-DCM over DoIP"
  participant DC as "ECU-AD-DC"
  participant SENS as "ECU-AD-CAM-F and ECU-AD-FR"
  participant OTA as "ECU-SY-OTA"
  TST->>DCM: "UDS 0x27 SecurityAccess request seed or 0x29 Authentication challenge"
  DCM-->>TST: "Seed or certificate challenge from HSM"
  TST->>DCM: "Signed key or certificate proof response"
  DCM->>DC: "Authorise calibration or update session"
  TST->>SENS: "UDS 0x31 RoutineControl calibration write"
  SENS->>SENS: "Verify signature checksum and commit or retain old slot"
  SENS-->>TST: "Positive response or NRC"
  OTA->>DC: "Signed A/B image and model hash"
  DC->>DC: "Silent boot new slot with golden fallback"
  Note over DC,OTA: "Fault injection: corrupted model hash"
  DC-->>OTA: "Rollback to golden slot and log security event"
  DC->>DCM: "Update RXSWIN and DTC status"
```

---

## 7. Function and Module Design

### 7.1 SWC Decomposition by Function Cluster

| Function cluster | Primary SWCs (Adaptive / Classic) | Key inputs | Key outputs | CANONICAL ID owners |
|---|---|---|---|---|
| Sensor termination and front-end | `SN-GMSL-Deser`, `SN-ISP-Exposure`, `SN-Radar-ObjGen`, `SN-LiDAR-Packetise`, `SN-USS-Echo`, `SN-V2X-Auth` | Raw optics/RF/MEMS, PTP pulse | ISO 23150-1/-2/-11..-14:2026 logical objects with capture timestamp and -20 health status (raw GMSL2 link remains outside ISO 23150) | `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-USS`, `ECU-AD-V2X`, `ECU-AD-NV` |
| Fusion and world model | `SF-TP-Align`, `SF-E2E-Check`, `SF-Plausibility`, `SF-TrackFuse`, `SF-Occupancy`, `SF-Health` | Sensor objects, map pose, V2X advisory | `WorldModel` DDS topic, source degradation mask | `ECU-AD-SF`, `ECU-AD-RC`, `ECU-AD-DC` |
| Planning and lateral/longitudinal | `PLN-Behaviour`, `PLN-Trajectory`, `PLN-Envelope`, `ACC-Headway`, `LKA-LanePath`, `PA-SlotTraj`, `TSR-SignReconcile` | World model, localisation, speed limit, driver intent | Motion requests, HMI advisories | `ECU-AD-PLN`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-PA`, `ECU-AD-TSR`, `ECU-AD-MAP` |
| Domain arbitration and ADS supervision | `DC-ModeArbiter`, `DC-ODDManager`, `DC-SensorHealth`, `ADS-DiversityMon`, `ADS-DMSClient`, `ADS-MRMCoor` | Function requests, ODD, DMS score | Active mode, ODD status, transition demand, MRM command | `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-AD-DMS` |
| Fail-operational safety channel | `CTRL-RequestFirewall`, `CTRL-DualInvertEnable`, `CA-IndependentEval`, `CA-Watchdog` | Primary request, independent evaluator verdict | E2E-protected CAN FD brake/steer request, MRM fallback | `ECU-AD-CTRL`, `ECU-AD-CA` |
| Cabin vision and HMI | `DMS-GazeInfer`, `DMS-PrivacyGate`, `SVC-Stitch`, `SVC-CalibStore` | Cabin/camera frames, extrinsic calibration | Availability score, 360-degree feed, warnings | `ECU-AD-DMS`, `ECU-AD-SVC` |

### 7.2 Module Contracts (SWE.3)

| Module ID | Runnable / trigger | Ports (input → output) | Internal data structures | Error handling / return codes | Safety / ASIL |
|---|---|---|---|---|---|
| `MOD-AD-SF-ALIGN` | `RE_SF_Align` on sensor frame reception | ISO 23150 frame + `gPTP_TimeNs` → `AlignedSlot` | Fixed ring buffer *(assumption: 64 slots)*, per-source time-offset table | `E_SF_TIME_JUMP`, `E_SF_SLOT_OVERFLOW` → quarantine source | ASIL-D *(illustrative)* |
| `MOD-AD-SF-INTEG` | `RE_SF_Integrity` on aligned slot | `AlignedSlot` + E2E metadata → `ValidSlot` or `QuarantineFlag` | CRC-32/Counter state, rolling freshness window | `E_E2E_CRC`, `E_E2E_COUNTER`, `E_FRESHNESS` → `Dem_SetEventStatus` | ASIL-D *(illustrative)* |
| `MOD-AD-SF-PLAUS` | `RE_SF_Plausibility` on valid slot | `ValidSlot` + cross-sensor tracks → `PlausibleObject` + `DegradeMask` | FOV/range/velocity bound table, modality agreement matrix | `E_PLAUS_FOV`, `E_PLAUS_DISAGREE` → veto track, degrade source | ASIL-D *(illustrative)* |
| `MOD-AD-PLN-ENV` | `RE_PLN_Envelope` 20 ms *(illustrative)* | Trajectory + `VehicleDynamics` + `DriverOverride` → `BoundedRequest` or `Suppress` | Static constraint lookup table, envelope hysteresis state | `E_ENV_DRIVER_OVERRIDE`, `E_ENV_LIMIT` → cancel request | ASIL-D *(illustrative)* |
| `MOD-AD-CTRL-E2E` | `RE_CTRL_Send` 10 ms *(illustrative)* | `BoundedRequest` + supervisor verdict → `CANFD_MotionTx` | Dual-inverted 16-bit safety enable, E2E Profile 5 counter/CRC | `E_CTRL_MISMATCH`, `E_CTRL_TIMEOUT` → MRM command | ASIL-D *(illustrative)* |
| `MOD-AD-DC-ODD` | `RE_DC_ODD` 20 ms *(illustrative)* | `WorldModel` + `Pose` + `DMS_Status` → `ODDStatus` + `Mode` | Geofence bitmap, ODD rule table, debounce counters | `E_ODD_BOUNDARY`, `E_ODD_LOCALISATION` → transition demand/MRM | ASIL-D *(illustrative)* |

### 7.3 Code-Level Design (SWE.4) — Defensive E2E Guard Pattern

Safety-related units shall use static allocation, bounded loops, explicit initialisation, no dynamic memory, dual-inverted storage for safety enables, E2E CRC/counter verification before actuation, and MISRA C:2025 / CERT C compliance. Illustrative C-like pattern for `MOD-AD-CTRL-E2E` *(illustrative)*:

```c
/* SWE4-AD-001: illustrative defensive guard for ASIL-D motion request */
typedef struct {
    uint16_t enable;
    uint16_t enable_inv;   /* dual-inverted safety storage */
    uint16_t e2e_counter;
} AdCtrlSafetyState;

static AdCtrlSafetyState ctrl_state = {0U, 0xFFFFU, 0U};

static bool AdCtrl_RequestValid(const AdMotionReq *req,
                                const AdSupervisorVerdict *sup)
{
    bool ok = false;
    if ((req == NULL) || (sup == NULL)) {
        return false;
    }
    if ((ctrl_state.enable ^ ctrl_state.enable_inv) != 0xFFFFU) {
        return false; /* dual-inverted storage corrupted */
    }
    if (E2E_CheckProfile5(req->payload, req->crc, req->counter) != E_OK) {
        return false; /* CRC or counter failure */
    }
    if (sup->agreement != AD_AGREE_OK) {
        return false; /* independent evaluator mismatch */
    }
    ok = (req->decel <= AD_ENVELOPE_DECEL_MAX) &&
         (req->steer <= AD_ENVELOPE_STEER_MAX);
    return ok;
}
```

Every rejection path reports a Dem event and transitions the D3 state machine per [Section 6.5](#65-operating-state-machine-swe3); no rejection path may fall through to CAN FD transmission.

---

## 8. Working Concept

**Nominal L2/AEB cycle.** `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID` and `ECU-AD-USS` terminate raw data at the nearest `ZCU-*`, attach hardware capture timestamps and forward ISO 23150 logical objects over the gPTP-synchronised TSN backbone with MACsec and 802.1CB FRER. `ECU-AD-SF` aligns frames, validates CRC/E2E/freshness, applies cross-modality plausibility, and publishes a world model with per-source degradation flags. `ECU-AD-MAP` supplies pose and HD-map lane/speed attributes; `ECU-AD-TSR` reconciles signs against map speed; `ECU-AD-PLN`, `ECU-AD-ACC` and `ECU-AD-LKA` generate bounded motion requests. `ECU-AD-DC` arbitrates mode and sensor health. Before any request leaves D3, `ECU-AD-CTRL` and the `ECU-AD-CA` independent evaluator check it against the actuator envelope, driver override and a second diverse channel, then encode an E2E Profile 5 CAN FD frame that D2/D1 arbitrate before physical actuation.

**Nominal L3 cycle inside ODD (forward-looking; not production-proven L3/L4).** `ECU-AD-ADS` runs dual-diverse inference pipelines and a hypervisor-isolated ODD supervisor following ISO 34503:2023 ODD taxonomy; `ECU-AD-DMS` continuously scores driver availability per UN R157 Rev.1 transition-demand expectations, with fallback readiness proven at system level rather than by DMS alone. `ECU-AD-DC` deactivates the AEBS path on ADS activation and reactivates it on ADS deactivation per UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.2. On ODD boundary approach or DMS unavailability, a transition demand is issued; if the driver does not resume, `ECU-AD-CTRL` on the `SAFETY-ISLAND` commands MRM with `ECU-CH-BBW-RED` and `ECU-CH-EPS` aiming at <=4.0 m/s^2 deceleration, activates hazard warning lights via `ECU-BD-LCM`, brings the vehicle to standstill in a target stop area, locks reactivation until a new engine start/run cycle, and records an `ECU-SY-EDR` snapshot.

**Degradation and fault reaction.** A corrupt E2E counter, glare-induced camera dropout or LiDAR partial scan quarantines that source and sets `DEGRADED_PERCEPTION` with a Dem DTC. Fusion continues on the remaining modalities if ODD validity holds; recovery requires a debounced healthy interval *(assumption: 500 ms)*. If ODD validity fails or the safety-island evaluator disagrees with the primary request, the domain escalates to `MRM` → `SAFE_STOP` → `LIMP_HOME`. A failed HPC compute or power/clock fault leaves the independently supplied `SAFETY-ISLAND` able to command MRM.

**Cold start, diagnostics, OTA and thermal/energy arbitration.** `BOOT_CALIB` holds ADAS activation until secure boot, calibration hash checks and gPTP lock succeed. Crank dip sheds lens/radar heaters through `ECU-EN-EFUSE` while protecting the safety-island branch. Calibration writes require UDS `0x27` SecurityAccess or `0x29` Authentication and signed routines; UN R156-compliant A/B OTA activates a signed image or rolls back to the golden slot on model-hash failure. Thermal derate sheds QM inference first and never throttles the safety island.

---

## 9. Per-Canonical-ID Derivation (All 22 `ECU-AD-*` IDs)

Safety ratings, SoC classes, SWCs, signals, gate assignments and DTC numbers are *(illustrative)* or *(assumption)* pending OEM HARA/TARA/SOTIF; Host and Stack reproduce [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md).

| ID | Role | Host | SoC class *(illustrative)* | Stack | SWCs | Safety *(illustrative)* | Gate | Signals / services | Failure modes / DTC *(assumption)* |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-AD-RC` | Radar and camera combined perception cluster and object association | `HPC-ADAS` | ADAS SoC + safety MCU | DDS, SOME/IP, CAN FD, gPTP | `RC-RadarAssoc`, `RC-CamFuse`, `RC-FrontObj`, `RC-Health` | ASIL-D | G3, G5 | ISO 23150 front objects, `FrontObjectList` DDS, gPTP timestamp | E2E counter/CRC fail, radar-camera disagreement; `U1A10` front-fusion integrity |
| `ECU-AD-LKA` | Lane-keeping assist and lane-centring torque/angle request generation | `HPC-ADAS` | ADAS SoC partition | DDS, CAN FD EPS gateway | `LKA-LanePath`, `LKA-TorqueLimit`, `LKA-OverrideGate`, `LKA-ReqTx` | ASIL-D | G3 | Lane model DDS, EPS request CAN FD E2E Profile 5, driver-override signal | Lane confidence loss, EPS reject, override stuck; `U1A11` LKA suppressed |
| `ECU-AD-ACC` | Adaptive cruise control, headway and speed-profile request generation | `HPC-ADAS` | ADAS SoC partition | DDS, SOME/IP | `ACC-Headway`, `ACC-SpeedProfile`, `ACC-Arbiter`, `ACC-ReqTx` | ASIL-D | G3 | Lead object DDS, `SpeedLimit` SOME/IP, VCU/ESC torque request | Lead target drop, headway timer expiry, implausible limit; `U1A12` ACC cancelled |
| `ECU-AD-BSM` | Blind-spot and rear cross-traffic warning | `HPC-ADAS` | ADAS SoC + corner-radar front-end | DDS, CAN FD | `BSM-ZoneOcc`, `BSM-Debounce`, `BSM-WarnTx`, `BSM-Health` | ASIL-B | G3 | Corner radar objects, rear camera objects, HMI warning service | Corner radar loss, warning false-positive latch; `U1A13` BSM unavailable |
| `ECU-AD-PA` | Parking assist, trajectory generation, low-speed automated parking and USS fusion | `HPC-ADAS` | ADAS SoC partition | DDS, USS gateway, CAN FD | `PA-SlotDet`, `PA-TrajPlan`, `PA-SafetyCorridor`, `PA-StopGate` | ASIL-B/D | G3 | USS obstacle map, surround-view feed, EPS/BBW low-speed request | USS echo anomaly, corridor violation, trajectory timeout; `U1A14` PA emergency stop |
| `ECU-AD-DMS` | Cabin IR camera driver gaze, head pose, fatigue and distraction scoring | `HPC-COCKPIT` | Vision SoC / HPC partition | SOME/IP, DDS | `DMS-NIRCapture`, `DMS-GazeInfer`, `DMS-Availability`, `DMS-PrivacyGate` | ASIL-B | G5 | `DriverAvailability` DDS/SOME/IP, transition-demand input to `ECU-AD-ADS` | Face lost, IR LED fault, privacy gate closed; `U1A15` DMS unavailable |
| `ECU-AD-LID` | LiDAR sensor front-end, point-cloud formatting and hardware timestamping | `HPC-ADAS` | FPGA / ADAS SoC | 1000BASE-T1, gPTP, DDS | `LID-LaserCtrl`, `LID-TDC`, `LID-Packetise`, `LID-PtpStamp` | ASIL-B | G5 | Point-cloud DDS over 1000BASE-T1, gPTP capture time, thermal status | Partial scan, laser/APD fault, timestamp jump; `U1A16` LiDAR degraded |
| `ECU-AD-V2X` | C-V2X PC5 radio, ITS message encoding, security and signature validation | `ZCU-FL` | V2X SoC with HSM | 100BASE-T1, SOME/IP | `V2X-PC5`, `V2X-ITSCodec`, `V2X-CertVerify`, `V2X-Freshness` | ASIL-B | G2 | `ITSMessage` SOME/IP service, GNSS time, HSM certificate store | Invalid signature, replay, certificate revocation, GNSS loss; `U1A17` V2X rejected |
| `ECU-AD-SVC` | Surround-view camera stitching, calibration and 360-degree display feed | `HPC-COCKPIT` / `HPC-ADAS` | Vision SoC | GMSL/FPD-Link, SOME/IP | `SVC-Deser`, `SVC-ISP`, `SVC-ExtrinsicCal`, `SVC-Stitch`, `SVC-DisplayTx` | ASIL-B | G3, G5 | 4–6 camera feeds, projected view SOME/IP, calibration DID | Deserialiser lock loss, extrinsic checksum fail; `U1A18` SVC camera missing |
| `ECU-AD-TSR` | Traffic-sign detection, classification and speed-limit semantic output | `HPC-ADAS` | Vision SoC partition | DDS | `TSR-SignDet`, `TSR-Classify`, `TSR-ConfFilter`, `TSR-MapCompare` | ASIL-B | G3 | `SpeedLimit` DDS, HMI sign service | Misclassification, low confidence, map conflict; `U1A19` TSR low confidence |
| `ECU-AD-CA` | Collision-avoidance redundant channel to `ECU-CH-CA`, independent evaluator | `HPC-ADAS` + `SAFETY-ISLAND` | Safety MCU | CAN FD, direct brake and EPS channel | `CA-IndependentEval`, `CA-DecelCheck`, `CA-SteerCheck`, `CA-Watchdog` | ASIL-D | G1, G4 | Dual-channel decel/steer plausibility, direct CAN FD safety channel | Channel mismatch, watchdog timeout, lockstep fault; `U1A1A` CA disagreement |
| `ECU-AD-DC` | Central ADAS domain coordinator, mode arbitration and sensor-health orchestration | `HPC-ADAS` | High-end ADAS SoC | DDS, TSN, SOME/IP | `DC-ModeArbiter`, `DC-ODDManager`, `DC-SensorHealth`, `DC-DiagProxy` | ASIL-D | G3 | `ModeArbitration`, `SensorHealth`, `ODDStatus` SOME/IP services; DDS health topic | Mode arbitration deadlock, health mask stale, service discovery failure; `U1A1B` DC coordination fault |
| `ECU-AD-FR` | Front and corner radar multi-instance, object and raw-Doppler generation | `ZCU-FL` / `ZCU-FR` | Radar MMIC + MCU | CAN FD / 100BASE-T1 | `FR-MMICCtrl`, `FR-DopplerDSP`, `FR-ObjGen`, `FR-E2ETx` | ASIL-B | G2, G5 | CAN FD radar objects or 100BASE-T1 raw Doppler, heating control | MMIC fault, radome blockage, E2E error; `U1A1C` radar object invalid |
| `ECU-AD-NV` | Thermal night-vision sensing and pedestrian/animal classification | `HPC-ADAS` | Thermal inference SoC | 1000BASE-T1, DDS | `NV-Bolometer`, `NV-ShutterCal`, `NV-ThermalISP`, `NV-VRUInfer` | ASIL-B | G3 | Thermal object DDS, HMI advisory | Bolometer dead pixel, shutter calibration fail; `U1A1D` NV function disabled |
| `ECU-AD-ADS` | Automated driving HPC (L3/L4 fail-operational) and ODD supervisor | `HPC-ADAS` | Dual ADAS SoC + safety island | DDS, TSN, SOME/IP | `ADS-DiversityMon`, `ADS-ODDSupervisor`, `ADS-DMSClient`, `ADS-MRMCoor`, `ADS-EDRHook` | SIL-3 / ASIL-D | G3, G4 | Dual DDS inference topics, ODD status, transition demand, MRM command | Dual-channel divergence, ODD violation, hypervisor fault; `U1A1E` ADS MRM triggered |
| `ECU-AD-SF` | Sensor fusion vECU, time-aligned world model and track management | `HPC-ADAS` | ADAS SoC partition | DDS, gPTP | `SF-TP-Align`, `SF-E2E-Check`, `SF-Plausibility`, `SF-TrackFuse`, `SF-Occupancy`, `SF-Health` | ASIL-D | G3 | `WorldModel` DDS topic, ISO 23150-1/-2/-20:2026 / `ara::adi::sensoritf` ingress, gPTP alignment | Timestamp jump, E2E fault, track divergence, deadline miss; `U1A1F` fusion degraded |
| `ECU-AD-PLN` | Motion planning / behaviour vECU, manoeuvre selection and trajectory optimisation | `HPC-ADAS` | ADAS SoC partition | DDS | `PLN-Behaviour`, `PLN-TrajOpt`, `PLN-CostEval`, `PLN-Envelope` | ASIL-D | G3 | `Trajectory` DDS, ODD constraint input, motion request output | Infeasible trajectory, optimiser timeout, envelope violation; `U1A20` planning suppressed |
| `ECU-AD-CTRL` | ADS vehicle control / fail-operational vECU, request firewall and MRM fallback | `HPC-ADAS` + `SAFETY-ISLAND` | Safety MCU | CAN FD, DDS | `CTRL-RequestFirewall`, `CTRL-DualInvertEnable`, `CTRL-E2ETx`, `CTRL-MRM` | ASIL-D | G1, G4 | E2E Profile 5 CAN FD brake/steer request, MRM command, DDS status | E2E mismatch, supervisor disagreement, independent supply loss; `U1A21` MRM or fail-silent |
| `ECU-AD-CAM-F` | Front camera module, stereo or mono sensing and initial detection | `ZCU-FL` | Vision SoC | GMSL2, 100BASE-T1 | `CAMF-Exposure`, `CAMF-ISP`, `CAMF-Det`, `CAMF-GMSL`, `CAMF-Heater` | ASIL-B | G2, G5 | GMSL2 frames, ISO 23150 camera objects, hardware trigger | Frame timeout, lens icing, ISP CRC fault; `U1A22` front camera degraded |
| `ECU-AD-CAM-R` | Rear and side camera multi-instance, parking and mirror-substitute feeds | `ZCU-RL` / `ZCU-RR` | Vision SoC | GMSL2, 100BASE-T1 | `CAMR-Exposure`, `CAMR-ISP`, `CAMR-GMSL`, `CAMR-Heater` | ASIL-B | G2, G5 | GMSL2 frames to `ECU-AD-SVC` / `ECU-AD-PA`, trigger sync | Deserialiser loss, frame CRC error; `U1A23` rear or side camera degraded |
| `ECU-AD-USS` | Ultrasonic / parking sensor ECU, echo processing and close-range obstacle map | `ZCU-FL/FR/RL/RR` | Sensor MCU | LIN / CAN FD | `USS-XcvrDrive`, `USS-EchoDSP`, `USS-ObstacleMap`, `USS-E2ETx` | ASIL-B | G2 | LIN/CAN FD echo distance, zone obstacle map to `ECU-AD-PA` | Transducer open/short, echo crosstalk, timeout; `U1A24` USS zone unavailable |
| `ECU-AD-MAP` | HD Map / Localisation vECU, GNSS/IMU fusion and map-matching | `HPC-ADAS` | ADAS SoC + GNSS/IMU | SOME/IP, DDS | `MAP-GNSS`, `MAP-IMUFuse`, `MAP-TileCache`, `MAP-PosePub` | ASIL-B | G3 | `Pose` and `MapAttributes` DDS, map tile SOME/IP service | GNSS spoofing/jamming, IMU drift, stale map tile; `U1A25` localisation degraded |

---

## 10. Signal, Service and Diagnostic Cross-Reference

| Interface class | Producer → consumer | Payload / units / byte order | Protection | Safe default on loss |
|---|---|---|---|---|
| Camera serial | `ECU-AD-CAM-F/R` → `ZCU-FL/RL/RR` → `HPC-ADAS` | GMSL2 frames, MIPI CSI-2 at deserialiser, hardware capture timestamp *(30–60 fps illustrative)* | Link CRC, frame counter, CRC-16 metadata | Quarantine source, `DEGRADED_PERCEPTION` |
| Radar objects | `ECU-AD-FR` → `ECU-AD-RC` / `ECU-AD-SF` | ISO 23150 object list, m / m/s / s, little-endian *(20 ms cycle illustrative)* | AUTOSAR E2E Profile 2 or 5, SecOC MAC | Freeze track, 3-cycle debounce *(illustrative)* then degrade |
| LiDAR point cloud | `ECU-AD-LID` → `ECU-AD-SF` | Point cloud + gPTP capture time over 1000BASE-T1 *(10–20 Hz illustrative)* | DDS QoS deadline, CRC-32, MACsec | Partial-scan veto, source quarantine |
| USS obstacle map | `ECU-AD-USS` → `ECU-AD-PA` | Distance in m over LIN/CAN FD *(20–50 ms illustrative)* | LIN checksum / E2E Profile 1 | Inhibit automated parking, emergency stop if corridor violated |
| V2X ITS messages | `ECU-AD-V2X` → `ECU-AD-SF` / `ECU-AD-ADS` | Authenticated ITS container, validity TTL 500 ms *(assumption)* | HSM signature, freshness, replay window 5 s *(assumption)* | Discard message, security event log |
| World model | `ECU-AD-SF` → `ECU-AD-PLN` / `ECU-AD-ACC` / `ECU-AD-LKA` / `ECU-AD-SVC` | `WorldModel` DDS topic, SI units, QoS deadline/liveliness *(20 ms cycle illustrative)* | CRC-32, partition-level FFI, gPTP timebase | Freeze fusion, cancel automation after >50 ms *(illustrative)* |
| Motion request | `ECU-AD-PLN`/`ACC`/`LKA`/`CA`/`CTRL` → D2/D1 via `SAFETY-ISLAND` | Decel in m/s^2, steer torque/angle, CAN FD *(10 ms TX, 30 ms timeout illustrative)* | E2E Profile 5 CRC-16 + counter, SecOC, dual-channel check | Request cancellation or MRM, never direct actuation |
| Diagnostics and OTA | Tester / `ECU-SY-OTA` → all 22 D3 IDs | UDS `0x19`/`0x22`/`0x2E`/`0x31`/`0x34`–`0x37` over DoIP; signed A/B image | UDS `0x27` SecurityAccess or `0x29` Authentication (ISO 14229-1:2026), TLS 1.3, signed manifest, model hash | Retain golden slot, log `ECU-SY-DEM` event |

---

## Reality Cross-Check

- The 22 `ECU-AD-*` entries are an architecture-level superset derived from the user/A/B inventories plus fail-operational and ADS-native additions; no single production vehicle implements all 22 as separate metal ECUs. Several are virtual ECU partitions sharing `HPC-ADAS` compute, while `ECU-AD-DMS` and `ECU-AD-SVC` share `HPC-COCKPIT`.
- ISO 26262:2018 governs faults; ISO 21448:2022 (SOTIF) governs hazards with no E/E fault (glare, occlusion, sensor limits, misuse), so D3 requires both safety arguments plus a statistical/completeness scenario argument rather than a single ASIL number. Published guidance confirms SOTIF complements ISO 26262 rather than replacing it (see [governancedocs](https://governancedocs.com/iso-26262-vs-sotif) and [STS](https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026), accessed 2026-12-26).
- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 (published 2026-06) define the modular logical/semantic interface between environmental perception sensors and the data fusion unit, including object/feature/detection levels and standardised sensor health, calibration, time-sync and external-disturbance signals; ISO 23150:2023 was withdrawn on 2026-06-29. CAN FD/Ethernet transport, GMSL2 raw frames and AUTOSAR `ara::adi::sensoritf` bindings are implementation choices, not part of the logical interface itself.
- UN R152 (AEBS M1/N1), UN R151 Amd.1 (BSIS, mainly N2/N3 heavy vehicles) and UN R157 Rev.1 / 01 series (ALKS) impose scenario and performance requirements. UN R157's original 00 series limited ALKS to 60 km/h and the 01 series of amendments (entry into force 4 January 2023) raised the ceiling to 130 km/h with driver availability recognition, MRM deceleration aim <=4.0 m/s^2, hazard lamps at MRM start and restart lock; UN R152 Supplement 6 to the 02 series (adopted by WP.29 in June 2026, entry into force pending) adds paras 5.4.4.1–5.4.4.3 requiring AEBS deactivation during active ADS and automatic reactivation on ADS deactivation. UN R157 approval also requires UN R155 cybersecurity and UN R156 software-update compliance. Passenger-car application of UN R151 BSIS and L3/L4 dual-compute fail-operational operation remain *(assumption)* / forward-looking until OEM homologation.
- AUTOSAR Adaptive Platform R24-11 (published 2024-11-27) adds DDS protocols, E2E extensions in `ara::com` and DDS, IEEE 1722 Signal-Service-Translation network binding, MACsec cryptographic protection, transport-fault handling and ISO 23150 sensor-interface enablement; AP API stabilisation fixed 366 identified issues *(source: AUTOSAR R24-11 release introduction, accessed 2026-12-26)*. AP is at best an SEooC; ASIL-D partition claims therefore depend on OEM assumptions of use, FFI evidence and ISO 26262-9 decomposition tuples, not on middleware alone. R24-11 citations here are release-pinned evidence; AUTOSAR R26-11 (2026-12-01) is the current release per the protocol audit. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-based topic needs an explicit timeout/liveliness reaction owner.
- **Web-evidence gap disposition (G1–G13):** see [D3 web-evidence reality cross-check](../web-evidence/03-adas-autonomous-driving.md). G1/G2 keep the 22 IDs as virtual functions and mark dual-SoC L3/L4 forward-looking; G3/G4 require SEooC assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 ASIL decomposition and dependent-failure analysis; G5/G10 map sensor health to ISO 23150-20 / `ara::adi::sensoritf` and calibrate capture-skew separately from the +/-500 ns AVB gPTP target; G6 fixes ISO 21448:2022; G7 adds the UN R152 AEBS/ADS interlock (`REQ-AD-FUN-011`); G8 adds ISO 34503:2023 ODD taxonomy and ISO 34505:2025 scenario evaluation; G9 assigns E2E timeout owners (`REQ-AD-IF-006`); G11 adds ETSI certificate/`ITS-AID`/`SSP`/CRL/CTL checks (`REQ-AD-SEC-005`); G12 treats DMS as one input to system-level fallback readiness; G13 adopts the UN R151 Amd.1 BSIS envelope.
- Reality gap: D3 does not own brake/steering motors; AEB/LKA/ADS requests are arbitrated by D2/D1. Fusion latency, DDS/SOME/IP jitter, gPTP holdover, thermal derate and FFI on shared GPU/NPU/DDR are integration risks that must be measured on the target platform. Every ASIL, FTTI, cycle, timeout, power and DTC figure above is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing and thermal validation close the open calibration ledger in [the D3 baseline](../../01c-sdv-zonal-architecture/domains/03-adas-autonomous-driving.md).
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.
The ADAS/ADS functional, safety and environmental chains (`REQ-AD-FUN-001`, `REQ-AD-SAF-001`, `REQ-AD-ENV-001`) address `G5-013`, `G5-014`, `G5-015`, `G2-001`, `G2-002`, `G2-033`, `W3-018`, `W3-046`, `W1-004` and `W4-017` on fusion pipelines, ODD-exit and fallback ownership, latency budgets, weather/lighting sensor degradation and ML traceability.

## References

- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 — Logical interface between sensors and data fusion unit for automated driving functions: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87964.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 catalogue status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-2:2018 and ISO/SAE 21434:2021: https://www.iso.org/committee/5383636/x/catalogue/p/1/u/1/w/0/d/0 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- ISO 26262 vs ISO 21448 boundary and SOTIF scenario validation: https://governancedocs.com/iso-26262-vs-sotif — accessed 2026-12-26; https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- UNECE UN Regulation No. 157 (ALKS) official document page: https://unece.org/transport/documents/2021/03/standards/un-regulation-no-157-automated-lane-keeping-systems-alks — accessed 2026-12-26; ALKS 60/130 km/h, driver availability and R155/R156 linkage: https://www.edgepedia.org/unece-regulation-no-157 — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (01 series, <=130 km/h, MRM <=4.0 m/s^2 aim and restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; ALKS extension and driver availability recognition: https://unece.org/sustainable-development/press/un-regulation-automated-lane-keeping-systems-alks-extended-trucks — accessed 2026-12-26; UN R152 Supplement 6 to 02 series draft AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R151 Amd.1 BSIS bicycle envelope: https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R151/R152 regulation listing: https://unece.org/2020-16 — accessed 2026-12-26; GRVA AEBS/BSIS status: https://unece.org/sites/default/files/2026-04/ECE-TRANS-WP.29-GRVA-2026-11e_0.pdf — accessed 2026-12-26; ETSI TS 102 941 / TS 103 097 / TS 103 601 ITS trust and revocation: https://www.etsi.org/deliver/etsi_ts/102900_102999/102941/02.02.01_60/ts_102941v020201p.pdf · https://etsi.org/deliver/etsi_ts/103000_103099/103097/02.02.01_60/ts_103097v020201p.pdf · https://www.etsi.org/deliver/etsi_ts/103600_103699/103601/02.01.01_60/ts_103601v020101p.pdf — accessed 2026-12-26.
- AUTOSAR AP R24-11 Specification of Communication Management (IEEE 1722 Signal-Service-Translation, MACsec, transport fault handling): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; Requirements on Communication Management: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf — accessed 2026-12-26; R24-11 release overview (DDS protocols, E2E extensions, ISO 23150 enablement): https://www.autosar.org/fileadmin/user_upload/Events_News/2025/Hubs/AUTOSAR_R24-11_Release_Event_Introduction.pdf — accessed 2026-12-26; SOME/IP R24-11 protocol updates: https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf — accessed 2026-12-26.
- AUTOSAR AP R24-11 Sensor Interfaces (`ara::adi::sensoritf`) and FO E2E Protocol specification: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 web-evidence reality cross-check](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 architecture derivation](../../01c-sdv-zonal-architecture/domains/03-adas-autonomous-driving.md), [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
