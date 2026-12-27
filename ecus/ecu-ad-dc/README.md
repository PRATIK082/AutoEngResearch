# ECU-AD-DC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dc.md).

# ECU-AD-DC — Central ADAS / ADS Domain Controller: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-DC` · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)

**Reading rules:** All ASIL, SIL, FTTI, cycle, latency, current, power, temperature, memory and DTC numbers without a cited regulatory clause are *(illustrative)* or *(assumption)* pending OEM HARA, SOTIF, TARA, timing and thermal validation. D3 emits E2E-protected motion **requests** only; physical brake/steer/torque authority remains with D2 (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`) and D1 (`ECU-PT-VCU`). Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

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

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-AD-001` | AEB for vehicle, pedestrian and cyclist forward collision | Driver, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-SY-EDR` | UN R152 AEBS; ASIL-D *(illustrative)*; ISO 21448 glare/occlusion triggers | Ignition on, front camera/radar calibrated, speed within ODD *(assumption)* | Timely deceleration request before collision; EDR trigger | Sensor disagreement → `DEGRADED_PERCEPTION`; island mismatch → MRM stop |
| `UC-AD-002` | ACC and stop-and-go headway regulation | Driver, `ECU-PT-VCU`, `ECU-CH-ESC` | ASIL-D *(illustrative)*; UN R157 headway concepts | Driver engagement, valid limit and object tracks | Speed/headway inside comfort and actuator envelope | Lead-object loss → freeze then cancel; timeout → driver takeover |
| `UC-AD-003` | Lane-keeping assist and lane centring | Driver, `ECU-CH-EPS`, `ECU-BD-COL` | ASIL-D *(illustrative)*; UN R157 lane-keeping concepts | Lane boundary visible or map-supported | Bounded torque/angle request; driver override wins | Lane confidence low → cancel with HMI; EPS reject → suppress request |
| `UC-AD-004` | Blind-spot and rear cross-traffic information | Driver, cabin HMI telltale on `HPC-cockpit` host | UN R151 BSIS scope (heavy vehicles) / passenger-car adaptation *(assumption)*; ASIL-B *(illustrative)* | Corner radar and rear camera calibrated | Debounced warning when monitored zone occupied | Source loss → suppress warning, set `DEGRADED_PERCEPTION`; advisory only |
| `UC-AD-005` | Automated and remote parking with USS and surround-view fusion | Driver or authorised operator, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-EPB` | ASIL-B/D decomposition *(illustrative)*; ISO 21448 low-speed VRU scenarios | Low speed, gear selected, USS array healthy | Planned trajectory executed with close-range obstacle stop | USS echo anomaly → emergency stop via safety island |
| `UC-AD-010` | Conditional L3 automated driving inside ODD with MRM | Driver, D2 brake/steer, `ECU-SY-EDR`, `ECU-AD-DMS` | UN R157 Rev.1 ALKS clause 5.4/5.5; ISO 26262 ASIL-D / SIL-3 *(illustrative)*; ISO 21448 ODD | Motorway/geofenced ODD, both compute channels healthy, DMS ready | Sustained lateral/longitudinal control with transition demand near ODD exit | ODD exit, dual-channel mismatch or supervisor fault → MRM to standstill |
| `UC-AD-011` | V2X intersection, emergency-vehicle and hazard warnings | `ECU-AD-V2X`, `ECU-NW-FW`, HMI | ISO/SAE 21434:2021, UN R155, certificate validation; ASIL-B *(illustrative)* | Valid certificate, GNSS time reference, fresh message | Authenticated ITS advisory consumed by scene model | Signature/freshness failure → discard, log security event, never actuate |
| `UC-AD-012` | Cold start, sensor bring-up, diagnostics, calibration and OTA A/B rollback | Tester, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-NW-TSYNC`, `ZCU-*` | UN R156 SUMS; ISO 14229-1:2026 / ISO 13400; ISO 24089 | Secure boot enabled, golden slot present | gPTP lock, calibration hash verified, signed update activated or rolled back | Boot/calibration hash mismatch → golden slot rollback and fail-silent D3 |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-DCDC-FUN-001` | Functional | `ECU-AD-DC` shall arbitrate ADAS/ADS mode requests, aggregate sensor health across D3 partitions and publish active mode and ODD validity to HMI and D2/D1 gateways | ASIL-D *(illustrative)* / P1 | `REQ-AD-FUN-010`; `UC-AD-010`, `UC-AD-012` | `ATP-DCDC-001`, `ITP-DCDC-003` |
| `REQ-DCDC-FUN-002` | Functional | `ECU-AD-DC` shall consolidate ISO 23150 object-level and feature-level inputs into a single time-consistent scene model with per-source degradation flags and forward it to planning vECUs | ASIL-D *(illustrative)* / P1 | `REQ-AD-FUN-001`; `UC-AD-001`, `UC-AD-005` | `ATP-DCDC-002`, `ITP-DCDC-001` |
| `REQ-DCDC-FUN-003` | Functional | On ODD exit, dual-channel disagreement, driver non-response or severe failure, `ECU-AD-DC` shall request transition demand and MRM while retaining driver override precedence | ASIL-D *(illustrative)* / P1 | `REQ-AD-SAF-005`; UN R157 Rev.1 clauses 5.4–5.5; `UC-AD-010` | `ATP-DCDC-003`, `STP-DCDC-004` |
| `REQ-DCDC-PRF-001` | Performance / timing | Sensor-to-motion-request FTTI shall be <=100–150 ms *(illustrative)* with an ASIL-D supervisor sub-chain <20 ms *(illustrative)*; DC internal fusion cycle 20 ms and MRM arbitration cycle 10 ms *(assumption)* | ASIL-D *(illustrative)* / P1 | `REQ-AD-PRF-001`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §3 | `STP-DCDC-002`, `ITP-DCDC-004` |
| `REQ-DCDC-PRF-002` | Performance / timing | `SWC-DC-SENSOR-SYNC` shall process sensor packets according to their embedded capture timestamp rather than arrival time and shall align frames to the 802.1AS domain timebase within *(assumption)* +/-2 ms equivalent vehicle-motion compensation | ASIL-D *(illustrative)* / P1 | AUTOSAR AP R24-11 `SWS_ADI_00005`; `REQ-AD-PRF-002` | `ITP-DCDC-001`, `UTP-DCDC-001` |
| `REQ-DCDC-PRF-003` | Performance / timing | QM/NPU thermal derate shall shed non-safety inference first; the safety-island MRM path shall remain available across the full *(assumption)* -40 °C to +85 °C ambient operating range | ASIL-D *(illustrative)* / P2 | `REQ-AD-PRF-004`; ISO 16750-1:2023 | `STP-DCDC-006` |
| `REQ-DCDC-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-AD-001` *(illustrative)*: no unreasonable risk from erroneous omission or commission of AEB, ACC, LKA or MRM requests; ASIL-D *(illustrative)* with TSR for independent diverse supervision and defined safe state | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-001`, `REQ-AD-SAF-002`; ISO 26262-3:2018; ISO 21448:2022 | `ATP-DCDC-004`, `STP-DCDC-001` |
| `REQ-DCDC-SAF-002` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-D mode/MRM partitions and QM/NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets | ASIL-D *(illustrative)* / P1 | `REQ-AD-SAF-004`; ISO 26262-6:2018 | `STP-DCDC-003`, `ITP-DCDC-005` |
| `REQ-DCDC-SAF-003` | Safety (ISO 26262 / SOTIF) | SOTIF ODD boundaries and trigger conditions (glare, occlusion, adverse weather, sensor ageing) shall be monitored; detection of an out-of-ODD condition shall request transition demand and MRM per UN R157 Rev.1 clause 5.4.2.3 | ASIL-D / SIL-3 *(illustrative)* / P1 | ISO 21448:2022; UN R157 Rev.1 clause 5.4.2.3; `REQ-AD-SAF-006` | `ATP-DCDC-005`, `STP-DCDC-005` |
| `REQ-DCDC-SAF-004` | Safety (ISO 26262 / SOTIF) | On severe HPC or vehicle failure, MRM may start immediately without waiting for the transition-demand timer; deceleration demand shall aim at <=4.0 m/s2 and the vehicle shall stop, activate hazard lights and inhibit move-away until manual input | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2, 5.5.4, 5.5.5 (sourced regulatory values); `UC-AD-010` | `ATP-DCDC-006`, `STP-DCDC-004` |
| `REQ-DCDC-SEC-001` | Security (ISO/SAE 21434 / UN R155) | Secure boot with signed images and model/calibration hash verification shall gate activation of perception and planning partitions; invalid signature shall select the golden A/B slot and log a security event | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155 | `STP-DCDC-007`, `ITP-DCDC-006` |
| `REQ-DCDC-SEC-002` | Security (ISO/SAE 21434 / UN R155) | TSN backbone frames shall be protected by MACsec and safety-relevant sensor streams by E2E Profile 5; diagnostic and OTA sessions shall require authenticated access (UDS `0x29`) and signed manifests | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-001`; AUTOSAR R24-11 Communication Management | `ITP-DCDC-007`, `STP-DCDC-008` |
| `REQ-DCDC-DIA-001` | Diagnostics (UDS / DoIP / DTC / DID / RID) | `ECU-AD-DC` shall expose UDS over DoIP (ISO 13400) and CAN FD (ISO 14229-3), DID read for active mode/ODD/sensor health/degradation mask, DTC storage and clear, and signed calibration routine `0x31` | P1 | `REQ-AD-DIA-001`, `REQ-AD-DIA-002`; ISO 14229-1:2026; ISO 14229-2:2021; ISO 14229-3:2022 | `ITP-DCDC-008` |
| `REQ-DCDC-DIA-002` | Diagnostics (UDS / DoIP / DTC / DID / RID) | Link CRC, E2E counter, timeout, calibration checksum and thermal faults shall set a source-specific DTC *(illustrative range `U1A10`–`U1A3F`)* and set the corresponding `DEGRADED_PERCEPTION` bit in the health DID *(assumption)* | ASIL-B/D *(illustrative)* / P1 | `REQ-AD-DIA-002`; `UC-AD-012` | `ITP-DCDC-009`, `UTP-DCDC-003` |
| `REQ-DCDC-CFG-001` | Configuration / variant | Boot shall select exactly one certified parameter set from a signed variant manifest for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001`; unknown or tampered manifest shall fail-silent the ADAS activation gate | ASIL-D *(illustrative)* / P1 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; `UC-AD-012` | `ATP-DCDC-007`, `ITP-DCDC-010` |
| `REQ-DCDC-CFG-002` | Configuration / variant | AUTOSAR AP capability vector for ISO 23150 optional signals shall be checked at initialisation and subscription refused when required optional elements are absent | ASIL-B *(illustrative)* / P2 | AUTOSAR AP R24-11 SWS SensorInterfaces `SWS_ADI_00010`, `SWS_ADI_00012`; `REQ-AD-CFG-002` | `ITP-DCDC-001` |
| `REQ-DCDC-IF-001` | Interface | Ingress shall consume ISO 23150-1/-2/-20 logical interfaces over `ara::com` (DDS/SOME-IP) with sensor performance, health and calibration supportive signals; raw data interfaces are excluded at this boundary | ASIL-D *(illustrative)* / P1 | ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026; AUTOSAR AP R24-11 SWS SensorInterfaces | `ITP-DCDC-001`, `ITP-DCDC-002` |
| `REQ-DCDC-IF-002` | Interface | `ECU-AD-DC` shall expose `ModeArbitration`, `SensorHealth` and `ODDStatus` SOME/IP + SOME/IP-SD services allow-listed in service discovery, and publish a DDS health topic; actuator requests shall use E2E Profile 5 CAN FD with explicit byte order and units | ASIL-B/D *(illustrative)* / P1 | `REQ-AD-IF-004`; `REQ-AD-IF-001` | `ITP-DCDC-003`, `ITP-DCDC-004` |
| `REQ-DCDC-IF-003` | Interface | IEEE 802.1AS gPTP shall supply the single domain timebase; TSN 802.1Qbv gates and 802.1CB FRER shall protect safety-critical streams, with MACsec on the backbone | ASIL-D *(illustrative)* / P1 | `REQ-AD-IF-005`; AUTOSAR R24-11 TSN EXP | `STP-DCDC-002`, `ITP-DCDC-007` |
| `REQ-DCDC-ENV-001` | Environmental / EMC / thermal / power | Hardware shall meet UN R10 EMC and ISO 16750-1:2023 mounting-location environmental stresses; independent KL30 supply branch for the island shall survive a single HPC power-feed fault | ASIL-D *(illustrative)* / P1 | `REQ-AD-ENV-001`; ISO 16750-1:2023; UN R10 | `STP-DCDC-006`, `STP-DCDC-009` |
| `REQ-DCDC-ENV-002` | Environmental / EMC / thermal / power | Crank dip shall shed lens/radar heaters through `ECU-EN-EFUSE` while protecting the island power branch; thermal derate shall never throttle the MRM supervisor | ASIL-D *(illustrative)* / P2 | `REQ-AD-ENV-002`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §8 | `STP-DCDC-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; the `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCDC-001` Domain intent | D3 delivers perception, ODD supervision and E2E-protected motion requests across variants; actuation stays in D2/D1 | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-DCDC-001` | Vehicle-level acceptance of `ECU-AD-DC` feature intent and regulatory scope | `ECU-AD-DC` |
| `SYS.1` | `SYS1-DCDC-001` Vehicle / system requirements | Safety Goal `SG-AD-001` (ASIL-D *(illustrative)*), UN R152/R157 behaviour, FTTI budget, SOTIF ODD | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger conditions | `ATP-DCDC-002` | Proving-ground and scenario-catalogue acceptance incl. UN R157 transition demand and MRM | `ECU-AD-DC`, `ECU-AD-ADS` |
| `SYS.2` | `SYS2-DCDC-001` System allocation and TSR | Partition fusion/planning to `HPC-ADAS` (G3), sensor termination to `ZCU-*` (G2), emergency supervision to `SAFETY-ISLAND` (G1/G4); `TSR-DCDC-001` | SYS.2 / SYS.3 | TSR, system architectural design | `STP-DCDC-001` | HIL fault injection of partitioning, FFI, timebase and power-feed loss | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-CTRL` |
| `HWE` | `HWE-DCDC-001` Hardware requirements | High-end ADAS SoC class + lockstep safety MCU, GMSL2/1000BASE-T1/CAN FD transceivers, independent power/clock, HSM, ECC memory | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms | `STP-DCDC-002` | HW fault injection, EMC/power/thermal qualification, SEooC assumption check | `ECU-AD-DC`, `ECU-AD-SF` |
| `SWE.1` | `SWE1-DCDC-001` Software requirements / SSR | ISO 23150 logical semantics, timestamp-based processing, E2E Profile 5, source quarantine, ODD/MRM reactions, UDS/SecOC behaviour | SWE.1 | SSR, software requirements | `ITP-DCDC-001` | Interface, safety-mechanism and capability-vector integration tests | `ECU-AD-DC`, all three SWCs |
| `SWE.2` | `SWE2-DCDC-001` Software architecture | Three ASIL-D/B isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME/IP, CP safety-island bridge, resource-group budgets | SWE.2 | Software architectural design | `ITP-DCDC-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-DC`, `ECU-AD-SF` |
| `SWE.3` | `SWE3-DCDC-001` Module / detailed design | Alignment buffer, capability-vector gate, track association, covariance gating, envelope checker, dual-inverted safety enable, bounded state machines | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-DCDC-001` | Module unit test with boundary, stale-timestamp and fault-input vectors | `SWC-DC-SENSOR-SYNC`, `SWC-DC-FUSION-WORLD`, `SWC-DC-PLAN-MRM` |
| `SWE.4` | `SWE4-DCDC-001` Code-level design | Static allocation, bounded loops, explicit initialisation, E2E CRC/counter guard before request encoding, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-DCDC-002` | Static analysis, branch coverage *(assumption: 100 % for ASIL-D guards)*, WCET measurement | All three SWCs |

### 4.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-DCDC-001`..`ATP-DCDC-007` | `DOM-DCDC-001`, `SYS1-DCDC-001` | `REQ-DCDC-FUN-*`, `REQ-DCDC-SAF-*`, `REQ-DCDC-CFG-001` | `**Status**: Approved` on `SYS.1` | All UC-AD-001/002/003/004/005/010/012 acceptance scenarios passed; SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-DCDC-001`..`STP-DCDC-009` | `SYS2-DCDC-001`, `HWE-DCDC-001` | `SYS1-DCDC-001`, `SYS2-DCDC-001`, `HWE-DCDC-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, gPTP/timebase, power/thermal and UN R157 MRM timing verified; no single-point fault on island MRM path |
| Integration | `ITP-DCDC-001`..`ITP-DCDC-010` | `SWE1-DCDC-001`, `SWE2-DCDC-001` | `SWE1-DCDC-001`, `SWE2-DCDC-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-1/-2/-20 schema conformance, E2E/SecOC/MACsec, UDS/DoIP, capability vector and service discovery verified |
| Unit | `UTP-DCDC-001`..`UTP-DCDC-003` | `SWE3-DCDC-001`, `SWE4-DCDC-001` | `SWE3-DCDC-001`, `SWE4-DCDC-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-D guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 20 ms / 10 ms budgets |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-DCDC-001`, `HWE-DCDC-001`, `REQ-DCDC-IF-001`, `REQ-DCDC-SAF-002`.

```mermaid
flowchart LR
  SEN["ZCU-FL FR RL RR sensor rim"] -->|"ISO 23150 object feature and health"| TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> SYNC["SWC-DC-SENSOR-SYNC"]
  SF["ECU-AD-SF fusion vECU"] -->|"World model and degradation mask"| FUS["SWC-DC-FUSION-WORLD"]
  SYNC --> FUS
  FUS --> PLAN["SWC-DC-PLAN-MRM"]
  MAP["ECU-AD-MAP pose and HD map"] --> FUS
  TSR["ECU-AD-TSR speed sign"] --> PLAN
  DMS["ECU-AD-DMS availability score"] --> PLAN
  PLAN -->|"Motion request and ODD status"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  PLAN -->|"ModeArbitration SensorHealth ODDStatus"| SVC["SOME/IP and DDS services"]
  HSM["HSM secure boot and key store"] --> SYNC
  DIAG["DoIP and UDS diagnostic proxy"] --> PLAN
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Placement Gate Decision Flowchart (SYS.2)

Traces `DOM-SDV-003`, `SYS2-DCDC-001`, `REQ-DCDC-SAF-001`.

```mermaid
flowchart TD
  REQ["Function or fault path to place"] --> G1{"ASIL-D or FTTI under 20 ms or fail-safe loop"}
  G1 -- "Yes" --> EDGE["SAFETY-ISLAND lockstep MCU G1"]
  G1 -- "No" --> G2{"Regional I/O local bus or local power"}
  G2 -- "Yes" --> ZCU["ZCU of physical zone G2"]
  G2 -- "No" --> G3{"Cross-zone fusion planning ODD or OTA"}
  G3 -- "Yes" --> HPC["HPC-ADAS ECU-AD-DC partition G3"]
  G3 -- "No" --> G4{"Redundancy or variant portability"}
  G4 -- "Yes" --> SHARED["Primary HPC plus island supervisor G4"]
  G4 -- "No" --> QM["QM ZCU partition"]
  EDGE --> G5{"Certified supplier black-box algorithm"}
  SHARED --> G5
  G5 -- "Yes" --> SEOOC["Keep sensor SEooC and integrate via ISO 23150"]
  G5 -- "No" --> INTEG["Integrate in certified DC partition"]
```

### 5.3 Nominal Cycle and Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-IF-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-DIA-002`.

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL"
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  ZCU->>SYNC: "ISO 23150 objects with capture timestamp and health"
  SYNC->>SYNC: "gPTP align CRC E2E capability vector"
  SYNC->>FUS: "Time-aligned validated sensor batch"
  FUS->>FUS: "Associate tracks check plausibility build scene model"
  FUS->>PLN: "World model and degradation mask"
  PLN->>ISL: "Bounded motion request and ODD status"
  ISL-->>PLN: "Diverse envelope agreement verdict"
  Note over ZCU,DEM: "Fault injection: corrupt camera E2E counter and stale timestamp"
  ZCU-->>SYNC: "Invalid E2E counter frame"
  SYNC->>DEM: "Report source quarantine DTC"
  SYNC-->>FUS: "Camera source excluded and DEGRADED_PERCEPTION set"
  FUS-->>PLN: "Radar-only scene with elevated uncertainty"
  PLN-->>ISL: "Reduced ODD or MRM request"
  ISL->>DEM: "Latch EDR trigger on MRM"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-DCDC-FUN-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-SAF-004`, `UC-AD-010`, `UC-AD-012`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot calibration hash gPTP lock" as BOOT_CALIB
  state "ACTIVE_L2 driver supervised assistance" as ACTIVE_L2
  state "ACTIVE_L3 conditional automation inside ODD" as ACTIVE_L3
  state "DEGRADED_PERCEPTION reduced sensor set" as DEGRADED_PERCEPTION
  state "FALLBACK_READY transition demand active" as FALLBACK_READY
  state "MRM minimal risk manoeuvre" as MRM
  state "SAFE_STOP standstill hazard lights EDR" as SAFE_STOP
  state "LIMP_HOME fail-silent D3" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> ACTIVE_L2 : "self-test pass and variant manifest valid"
  ACTIVE_L2 --> DEGRADED_PERCEPTION : "sensor source quarantined"
  DEGRADED_PERCEPTION --> ACTIVE_L2 : "sources healthy for 500 ms assumption"
  DEGRADED_PERCEPTION --> MRM : "ODD invalid or recovery timeout"
  ACTIVE_L2 --> ACTIVE_L3 : "ODD valid and DMS ready and driver request"
  ACTIVE_L3 --> FALLBACK_READY : "planned ODD exit or unplanned event or DMS inattention"
  FALLBACK_READY --> ACTIVE_L3 : "driver resumed and ODD valid"
  FALLBACK_READY --> MRM : "driver non-response earliest 10 s per UN R157"
  ACTIVE_L3 --> MRM : "severe failure or dual-channel mismatch"
  MRM --> SAFE_STOP : "standstill reached and hazard lights active"
  SAFE_STOP --> LIMP_HOME : "new run cycle reactivation lock"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A/B slot or calibration committed"
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-DC-SENSOR-SYNC` — Sensor Abstraction & Time-Sync

**Responsibility:** Terminate ISO 23150 logical sensor services from `ZCU-*` and `ECU-AD-SF`, verify capability vectors and E2E protection, resample to the 802.1AS domain timebase using capture timestamps (AUTOSAR AP R24-11 `SWS_ADI_00005`), and publish a validated sensor batch plus per-source health to `SWC-DC-FUSION-WORLD`. ASIL-D *(illustrative)* partition; QM sensor-specific decoding isolated by FFI.

#### 6.1.1 Block Architecture

Traces `REQ-DCDC-IF-001`, `REQ-DCDC-PRF-002`, `REQ-DCDC-CFG-002`.

```mermaid
flowchart LR
  COM["ara::com DDS SOME-IP subscription"] --> CAP["CapabilityVectorGate"]
  CAP --> TS["CaptureTimestampAligner"]
  GP["802.1AS gPTP timebase"] --> TS
  TS --> E2E["E2E Profile 5 and CRC check"]
  E2E --> PLAUS["Range FOV freshness plausibility"]
  PLAUS --> NORM["ISO 23150-1 -2 -20 semantic normaliser"]
  NORM --> OUT["ValidatedSensorBatch and SensorHealth"]
  E2E -->|"Failure"| QUAR["SourceQuarantine"]
  QUAR --> OUT
  QUAR --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-DCDC-DIA-002`, `SWE3-DCDC-001`.

```mermaid
flowchart TD
  IN["Sensor service event received"] --> CV{"Capability vector contains required optionals"}
  CV -- "No" --> REJ["Refuse subscription and log config DTC"]
  CV -- "Yes" --> E2E{"CRC counter and timeout valid"}
  E2E -- "No" --> QUAR["Quarantine source and set Dem event"]
  E2E -- "Yes" --> TS{"Capture timestamp within skew window assumption"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate vehicle motion to gPTP epoch"]
  ALIGN --> PHY{"FOV range and velocity plausibility pass"}
  PHY -- "No" --> QUAR
  PHY -- "Yes" --> PUB["Publish time-aligned ISO 23150 batch"]
  QUAR --> DEG["Set DEGRADED_PERCEPTION bit"]
  DEG --> REC{"Source healthy for 500 ms assumption"}
  REC -- "Yes" --> IN
  REC -- "No" --> ODD["Notify ODD supervisor"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-DCDC-IF-003`, `REQ-DCDC-PRF-002`, `UTP-DCDC-001`.

```mermaid
sequenceDiagram
  participant TSN as "TSN switch gPTP grandmaster"
  participant SEN as "Sensor service provider"
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant DEM as "ECU-SY-DEM"
  TSN->>SYNC: "802.1AS time sync and holdover status"
  SEN->>SYNC: "Subscribe ack with capability vector"
  SYNC->>SYNC: "Validate required ISO 23150 optional signals"
  SEN->>SYNC: "Periodic object feature health performance"
  SYNC->>SYNC: "Use capture timestamp not arrival time"
  SYNC->>FUS: "Aligned batch and source freshness mask"
  SEN-->>SYNC: "Frame with E2E counter jump"
  SYNC->>DEM: "Report U1A12 assumption sensor E2E DTC"
  SYNC->>FUS: "Quarantine flag and DEGRADED_PERCEPTION"
```

#### 6.1.4 Source State Machine

Traces `REQ-DCDC-DIA-002`, `SWE3-DCDC-001`.

```mermaid
stateDiagram-v2
  state "UNSUBSCRIBED no service discovery" as UNSUBSCRIBED
  state "CAP_CHECK capability vector verified" as CAP_CHECK
  state "SYNC_OK aligned and healthy" as SYNC_OK
  state "HOLDOVER gPTP degraded" as HOLDOVER
  state "QUARANTINED E2E or plausibility fault" as QUARANTINED
  state "RECOVERY debounce pending" as RECOVERY
  [*] --> UNSUBSCRIBED
  UNSUBSCRIBED --> CAP_CHECK : "service found and IAM authorised"
  CAP_CHECK --> SYNC_OK : "optionals complete and timestamp valid"
  CAP_CHECK --> QUARANTINED : "capability mismatch"
  SYNC_OK --> HOLDOVER : "gPTP holdover active"
  HOLDOVER --> SYNC_OK : "timebase relocked"
  SYNC_OK --> QUARANTINED : "E2E counter CRC or freshness fault"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> SYNC_OK : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 object, feature, detection, sensor performance and health services; 802.1AS timebase and holdover flag; variant capability manifest; IAM authorisation verdict |
| Outputs | `ValidatedSensorBatch` (DDS), `SensorHealth` SOME/IP field, `DEGRADED_PERCEPTION` bitmask, Dem events |
| Units / byte order | SI units (m, m/s, deg, s) with big-endian network encoding for SOME/IP and ISO 23150 semantic scaling; explicit time epoch in microseconds *(assumption)* |
| Scheduling | Event-driven `ara::com` callbacks with bounded queue *(assumption: 64 samples)*, periodic alignment runnable 20 ms *(assumption)*, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM decoders |
| Calibration | Sensor extrinsics/intrinsics hashes and FOV/range limits from signed calibration dataset via UDS `0x2E`/`0x31`; capability vector fixed at design time per `SWS_ADI_00010`; runtime optional presence never changes |
| Failure modes | Capability mismatch, E2E CRC/counter jump, stale capture timestamp, gPTP holdover expiry, IAM rejection, queue overrun |
| DTC / UDS *(illustrative)* | `U1A10` sensor link CRC, `U1A11` E2E counter, `U1A12` timestamp skew, `U1A13` calibration checksum, `U1A14` gPTP holdover timeout; read via `0x19` `0x02`, DID `0xF1A0` health mask via `0x22`, routine `0x31` signed calibration verify; clear via `0x14` after authenticated `0x29` session |

---

### 6.2 `SWC-DC-FUSION-WORLD` — Perception Fusion & Object/Scene Model

**Responsibility:** Consolidate the validated sensor batch with the `ECU-AD-SF` world-model publication, map pose and HD-map attributes; perform cross-modality association, persistent-object tracking, free-space and road-object modelling, and covariance/confidence estimation; publish a single domain scene model with degradation flags. ASIL-D *(illustrative)*; sensor-specific NPU inference stays in G5/QM partitions behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-002`.

```mermaid
flowchart LR
  VAL["ValidatedSensorBatch"] --> ASSOC["MultiModalAssociation"]
  SF["ECU-AD-SF world model"] --> DIVERSE["DiverseSafetyObjectCheck"]
  ASSOC --> TRACK["TrackAndStateEstimator"]
  DIVERSE --> TRACK
  MAP["ECU-AD-MAP pose and lane attributes"] --> ROAD["RoadAndFreeSpaceModel"]
  TRACK --> FUSE["ObjectLevelFusion"]
  ROAD --> FUSE
  FUSE --> COV["CovarianceAndConfidence"]
  COV --> WORLD["DomainSceneModel and DegradationMask"]
  COV -->|"Conflict"| VETO["TrackVetoAndSourceDowngrade"]
  VETO --> WORLD
  VETO --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-003`, `SWE3-DCDC-001`.

```mermaid
flowchart TD
  IN["Aligned sensor batch and SF world model"] --> SYNC{"All required modalities fresh"}
  SYNC -- "No" --> DOWN["Downgrade missing source and mark ODD degradation"]
  SYNC -- "Yes" --> ASSOC["Associate detections by position velocity class"]
  ASSOC --> PL{"Cross-modality position and velocity plausible"}
  PL -- "No" --> VETO["Veto conflicting track and quarantine disagreeing source"]
  PL -- "Yes" --> DIVERSE{"DC safety objects and ECU-AD-SF agree"}
  DIVERSE -- "No" --> VETO
  DIVERSE -- "Yes" --> FUSE["Fuse state and covariance with map constraints"]
  DOWN --> ODD{"ODD validity still holds"}
  VETO --> ODD
  FUSE --> ODD
  ODD -- "No" --> MRM["Request reduced ODD or MRM"]
  ODD -- "Yes" --> PUB["Publish DomainSceneModel with confidence"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-DCDC-FUN-002`, `REQ-DCDC-IF-001`, `ITP-DCDC-001`.

```mermaid
sequenceDiagram
  participant SYNC as "SWC-DC-SENSOR-SYNC"
  participant SF as "ECU-AD-SF"
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant MAP as "ECU-AD-MAP"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant DEM as "ECU-SY-DEM"
  SYNC->>FUS: "Time-aligned ISO 23150 batch"
  SF->>FUS: "Primary surround world model"
  MAP->>FUS: "Pose lane topology speed limit"
  FUS->>FUS: "Associate tracks and check diverse safety objects"
  FUS->>PLN: "DomainSceneModel and covariance"
  Note over SYNC,DEM: "Fault injection: radar and camera disagree on lead object range"
  FUS->>DEM: "Report cross-modality plausibility DTC"
  FUS->>PLN: "Veto unconfirmed track and raise uncertainty"
  PLN->>PLN: "Conservative speed or MRM per ODD validity"
```

#### 6.2.4 Scene Model State Machine

Traces `REQ-DCDC-SAF-003`, `REQ-DCDC-DIA-002`.

```mermaid
stateDiagram-v2
  state "INIT no validated scene" as INIT
  state "NOMINAL full modality coverage" as NOMINAL
  state "DEGRADED reduced modalities and elevated covariance" as DEGRADED
  state "CONFLICT cross-modality or SF disagreement" as CONFLICT
  state "ODD_INVALID scene insufficient for automation" as ODD_INVALID
  state "FROZEN hold last safe scene for short horizon" as FROZEN
  [*] --> INIT
  INIT --> NOMINAL : "all required sources fresh and map pose valid"
  INIT --> ODD_INVALID : "mandatory source missing at start"
  NOMINAL --> DEGRADED : "one optional source quarantined"
  DEGRADED --> NOMINAL : "all sources healthy for 500 ms assumption"
  NOMINAL --> CONFLICT : "diverse safety-object disagreement"
  DEGRADED --> CONFLICT : "remaining sources disagree"
  CONFLICT --> FROZEN : "veto track and request ODD review"
  FROZEN --> DEGRADED : "plausibility restored"
  FROZEN --> ODD_INVALID : "freeze horizon expired or ODD exit"
  DEGRADED --> ODD_INVALID : "mandatory modality lost"
  ODD_INVALID --> INIT : "new drive cycle after reset"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ValidatedSensorBatch`, `ECU-AD-SF` world model, `ECU-AD-MAP` pose/lane/speed attributes, `ECU-AD-TSR` classified limit, ODD definition dataset |
| Outputs | `DomainSceneModel` DDS topic, `DegradationMask`, per-object covariance and existence probability, track veto events |
| Units / byte order | Poses in vehicle frame (m, rad), velocities in m/s, covariances in m2; SI big-endian wire encoding *(assumption)* |
| Scheduling | Periodic 20 ms *(assumption)* fusion runnable with static track table *(assumption: <=256 tracks)*, bounded association loops, WCET *(assumption: <=8 ms)* on ASIL-D CPU core; NPU/GPU QM workloads in separate resource group |
| Calibration | Sensor extrinsics, fusion weights, association gates and SOTIF confidence thresholds stored in signed parameter set selected by variant manifest; calibration hash checked at boot and on UDS `0x31` routine |
| Failure modes | Stale map pose, association ambiguity, cross-modality disagreement, covariance divergence, track-table overflow, ECU-AD-SF world-model timeout |
| DTC / UDS *(illustrative)* | `U1A20` association gate overflow, `U1A21` SF world-model timeout, `U1A22` cross-modality plausibility conflict, `U1A23` map pose invalid, `U1A24` calibration hash mismatch; DID `0xF1A1` scene-quality flags via `0x22`, routine `0x31` calibration verify, `0x19` DTC read |

---

### 6.3 `SWC-DC-PLAN-MRM` — Planning / Control & MRM Supervisor

**Responsibility:** Select behaviour state and generate bounded longitudinal/lateral motion requests from the domain scene model, ODD status, DMS availability and V2X advisories; check requests against vehicle and actuator envelopes, driver override and dual-channel agreement before handing them to the `SAFETY-ISLAND` supervisor (`ECU-AD-CTRL` / `ECU-AD-CA` / `ECU-SY-SAFE`) for final E2E-encoded CAN FD transmission to D2/D1. ASIL-D *(illustrative)*; requests only, never direct actuator drive.

#### 6.3.1 Block Architecture

Traces `REQ-DCDC-FUN-003`, `REQ-DCDC-SAF-004`, `REQ-DCDC-IF-002`.

```mermaid
flowchart LR
  WORLD["DomainSceneModel"] --> BEH["BehaviourAndODDArbiter"]
  DMS["ECU-AD-DMS availability"] --> BEH
  V2X["Authenticated V2X advisory"] --> BEH
  TSR["ECU-AD-TSR speed limit"] --> BEH
  BEH --> PLAN["TrajectoryAndSpeedPlanner"]
  PLAN --> ENV["ActuatorEnvelopeAndOverrideGate"]
  ENV --> SUP["DualChannelAgreementGate"]
  ISL["SAFETY-ISLAND ECU-AD-CTRL"] --> SUP
  SUP -->|"Agreement"| REQ["BoundedMotionRequest to island"]
  SUP -->|"Mismatch or severe fault"| MRM["MRMCoordinator"]
  ENV -->|"OutOfEnvelope"| MRM
  BEH -->|"ODD exit"| TD["TransitionDemandGenerator"]
  TD --> MRM
  MRM --> EDR["EDR latch and hazard lights request"]
  REQ --> SVC["ModeArbitration and ODDStatus services"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-DCDC-SAF-001`, `REQ-DCDC-SAF-003`, `REQ-DCDC-SAF-004`, `UC-AD-010`.

```mermaid
flowchart TD
  IN["Scene model ODD and DMS inputs"] --> ODD{"ODD valid and DMS ready"}
  ODD -- "No planned or unplanned exit" --> TD["Issue transition demand and escalate within 4 s per UN R157"]
  ODD -- "No severe failure" --> MRM["Immediate MRM per UN R157 clause 5.4.4.1.1"]
  ODD -- "Yes" --> PLAN["Generate bounded trajectory and speed profile"]
  PLAN --> ENV{"Envelope driver override and brake capability pass"}
  ENV -- "No" --> SUPP["Suppress request and notify HMI"]
  ENV -- "Yes" --> AGREE{"Island diverse evaluator agrees"}
  AGREE -- "No" --> MRM
  AGREE -- "Yes" --> SEND["Forward E2E request to island for CAN FD encoding"]
  TD --> DRV{"Driver resumed before MRM start earliest 10 s"}
  DRV -- "Yes" --> IN
  DRV -- "No" --> MRM
  MRM --> STOP["Decelerate at most 4.0 m/s2 aim standstill hazard lights EDR"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-DCDC-SAF-004`, `REQ-DCDC-IF-002`, `STP-DCDC-004`.

```mermaid
sequenceDiagram
  participant FUS as "SWC-DC-FUSION-WORLD"
  participant DMS as "ECU-AD-DMS"
  participant PLN as "SWC-DC-PLAN-MRM"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DRV as "Driver"
  participant ACT as "D2 ESC EPS BBW"
  participant EDR as "ECU-SY-EDR"
  FUS->>PLN: "DomainSceneModel ODD valid"
  DMS->>PLN: "Driver availability score"
  PLN->>ISL: "Bounded motion request and dual-channel hash"
  ISL-->>PLN: "Agreement verdict"
  ISL->>ACT: "E2E Profile 5 CAN FD request"
  Note over DRV,EDR: "Fault injection: ODD exit with no driver response"
  FUS->>PLN: "ODD invalid at planned highway exit"
  PLN->>DRV: "Transition demand and HMI escalation within 4 s"
  DRV-->>PLN: "No takeover response"
  PLN->>ISL: "MRM request earliest 10 s after transition demand"
  ISL->>ACT: "In-lane controlled braking to standstill"
  ISL->>EDR: "Latch MRM snapshot and hazard lights"
  ACT-->>ISL: "Standstill confirmed and move-away inhibited"
```

#### 6.3.4 MRM Supervisor State Machine

Traces `REQ-DCDC-FUN-003`, `REQ-DCDC-SAF-004`, `UN R157 Rev.1 clauses 5.4–5.5`.

```mermaid
stateDiagram-v2
  state "IDLE no automated control" as IDLE
  state "ACTIVE trajectory control" as ACTIVE
  state "TRANSITION_DEMAND driver takeover requested" as TRANSITION_DEMAND
  state "ESCALATED haptic and visual escalation" as ESCALATED
  state "MRM controlled in-lane stop" as MRM
  state "SAFE_STOP standstill hazard lights EDR" as SAFE_STOP
  state "REACTIVATION_LOCK new run cycle required" as REACTIVATION_LOCK
  [*] --> IDLE
  IDLE --> ACTIVE : "ODD valid and driver activation and DMS ready"
  ACTIVE --> TRANSITION_DEMAND : "planned exit or unplanned event or system failure"
  ACTIVE --> MRM : "severe ALKS or vehicle failure immediate"
  TRANSITION_DEMAND --> ACTIVE : "driver resumed and ODD valid"
  TRANSITION_DEMAND --> ESCALATED : "4 s escalation deadline per UN R157"
  ESCALATED --> MRM : "earliest 10 s after demand start without takeover"
  MRM --> SAFE_STOP : "deceleration aim <=4.0 m/s2 and standstill"
  SAFE_STOP --> REACTIVATION_LOCK : "system deactivated hazard lights remain on"
  REACTIVATION_LOCK --> IDLE : "new engine start or run cycle only"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `DomainSceneModel`, `DegradationMask`, `ECU-AD-DMS` availability, `ECU-AD-TSR` limit, authenticated V2X advisory, driver override switches, island agreement verdict |
| Outputs | Bounded motion request to `ECU-AD-CTRL`, transition demand, MRM request, `ModeArbitration` and `ODDStatus` SOME/IP services, hazard-light and EDR trigger requests |
| Units / byte order | Acceleration in m/s2, curvature in 1/m, speed in m/s; CAN FD E2E Profile 5 with explicit byte order and signal scaling *(illustrative pending D2/D1 interface control document)* |
| Scheduling | 10 ms *(assumption)* periodic planning/MRM runnable, WCET *(assumption: <=4 ms)*; transition-demand escalation timer checked every cycle; hard state transitions with dual-inverted safety enable word *(ISO 26262-6:2018 defensive practice)* |
| Calibration | ODD polygon and road-class definitions, headway and lateral-acceleration limits, deceleration target <=4.0 m/s2 (UN R157 Rev.1 clause 5.5.2), transition and escalation timers (UN R157 clauses 5.4.3.2, 5.4.4.1); signed parameter set with hash check |
| Failure modes | Planner divergence, ODD supervisor deadlock, stale degradation mask, dual-channel mismatch, driver override lost, MRM timer overrun, E2E encode failure |
| DTC / UDS *(illustrative)* | `U1A1B` DC coordination fault, `U1A30` ODD supervisor deadlock, `U1A31` dual-channel mismatch, `U1A32` envelope rejection, `U1A33` MRM timeout, `U1A34` transition-demand supervision fault; DID `0xF1A2` active mode/ODD via `0x22`, `0x19` DTC read, `0x31` ODD parameter verification routine, `0x14` clear after `0x29` SecurityAccess |

---

## Reality Cross-Check

1. **ISO 23150 edition status.** ISO 23150:2023 is listed as withdrawn on 2026-06-29 and replaced by the published 2026 multi-part series (ISO 23150-1:2026 general principles, ISO 23150-2:2026 object-level interfaces, ISO 23150-20:2026 supportive and sensor input interfaces). Earlier repository prose citing ISO 23150:2023 as current is stale; this dossier uses the 2026 part structure while noting AUTOSAR AP R24-11 `SWS_SensorInterfaces` still references ISO 23150:2021 (accessed 2026-12-26).
2. **AUTOSAR AP R24-11 sensor-interface limits.** `SWS_ADI_00005` requires adaptive applications to process sensor data by embedded timestamp rather than arrival time; `SWS_ADI_00010` fixes optional signal presence at design time via a capability vector; section 4.1.2 states sensor control interfaces (reset, initialisation, calibration) are **not** supported. Therefore `SWC-DC-SENSOR-SYNC` cannot issue sensor calibration commands over `ara::adi::sensoritf`; calibration and reset must be routed through the separate diagnostic or UCM path, and this is reflected in the DTC/UDS tables above.
3. **SOTIF standard status.** ISO/PAS 21448:2019 was withdrawn and replaced by ISO 21448:2022, which is under revision as ISO/WD 21448. ISO 21448:2022 explicitly excludes faults covered by ISO 26262 and cybersecurity threats, so this dossier treats ISO 26262 as the fault baseline and ISO 21448 as the functional-insufficiency/ODD baseline rather than merging them (accessed 2026-12-26).
4. **UN R157 Rev.1 quantitative anchors.** MRM earliest 10 s after transition-demand start (clause 5.4.4.1), escalation latest 4 s after demand start (5.4.3.2), hazard lights within 5 s at standstill (5.4.3.1), aim for deceleration <=4.0 m/s2 (5.5.2), deactivation at end of MRM with hazard lights retained and move-away inhibited (5.5.4), reactivation only after each new engine start/run cycle (5.5.5), and immediate MRM permitted for severe ALKS or vehicle failure (5.4.4.1.1). These are sourced regulatory values, not estimates; transition timing inside a specific OEM HMI remains a calibration item *(assumption)*.
5. **UDS edition drift.** ISO 14229-1:2026 (Edition 4) supersedes ISO 14229-1:2020 and Amd 1:2022; service codes (`0x19`, `0x22`, `0x29`, `0x31`, `0x14`) remain stable but the edition citation in older handbook pages should be updated (accessed 2026-12-26).
6. **Safety-island nomenclature gap.** The canonical catalogue assigns `ECU-AD-SF` to `HPC-ADAS` as a Sensor Fusion vECU, not to `SAFETY-ISLAND`; independent safety-island supervision is carried by `ECU-AD-CTRL`, `ECU-AD-CA` (island instance) and `ECU-SY-SAFE`. The task phrasing "relation to ECU-AD-SF safety island" is resolved here as "ECU-AD-DC ↔ ECU-AD-SF world-model boundary plus ECU-AD-CTRL/ECU-SY-SAFE island supervisor" to avoid mis-declaring `ECU-AD-SF` as an independent safety MCU. This is a baseline terminology discrepancy for future catalogue review, not a renumbering.
7. **Open calibration ledger.** All ASIL/SIL ratings, the 100–150 ms FTTI, 20 ms/10 ms cycles, 12–45 W / 65 W power, -40 °C to +85 °C ambient, 95 °C/125 °C junction thresholds, DTC codes `U1A10`–`U1A34`, DID numbers and 500 ms recovery debounce are *(illustrative)* or *(assumption)* and require OEM HARA, SOTIF scenario validation, TARA, timing/WCET and thermal measurements on the target `HPC-ADAS` hardware. The 2 ms timestamp-skew compensation and 16–32 GB memory sizing are platform assumptions, not supplier specifications.
8. **Neutrality.** No exact-token forbidden proprietary organisation or vendor names appear in this page; silicon is described only by generic class names and `cockpit` is used solely as the neutral HMI domain substring.

---
`ECU-AD-DC` partitioning and acceptance coverage are grounded in `G5-013`, `G5-014`, `G2-033`, `W1-004` and `W3-018` on fusion, ODD exits, fallback ownership and ML traceability.

## References

- ISO 26262-2:2018 (functional safety management), ISO 26262-3:2018 (concept phase, HARA, safety goals), ISO 26262-4:2018 (system level, TSR and technical safety concept), ISO 26262-5:2018 (hardware level), ISO 26262-6:2018 (software level), ISO 26262-8:2018 (supporting processes, SEooC): https://www.iso.org/standard/68384.html · https://www.iso.org/standard/68385.html · https://www.iso.org/standard/68386.html · https://www.iso.org/standard/68387.html · https://www.iso.org/standard/68388.html · https://www.iso.org/standard/68390.html — accessed 2026-12-26.
- ISO 21448:2022 (Safety of the intended functionality, SOTIF) and withdrawn ISO/PAS 21448:2019; ISO/WD 21448 under development: https://www.iso.org/standard/77490.html · https://www.iso.org/standard/70939.html · https://www.iso.org/standard/93071.html — accessed 2026-12-26.
- ISO 23150 series: withdrawn ISO 23150:2023 and published 2026 parts ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026 (supportive and sensor input interfaces): https://www.iso.org/standard/83293.html · https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (01 series, ALKS), official PDF and consolidated clause text: https://unece.org/sites/default/files/2025-06/R157r1e.pdf · https://eur-lex.europa.eu/eli/reg/2021/389/oj/eng — accessed 2026-12-26.
- AUTOSAR Adaptive Platform R24-11 Release Overview (DDS protocols, deterministic TSN/IEEE 1722 signal-to-service translation, stabilization release) and Specification of Sensor Interfaces (`ara::com`, ISO 23150 mapping, `SWS_ADI_00005`, `SWS_ADI_00010`, section 4.1.2): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26.
- ISO/SAE 21434:2021 (road vehicle cybersecurity engineering, Edition 2 work item in development): https://www.iso.org/standard/70918.html · https://www.iso.org/standard/95437.html — accessed 2026-12-26.
- ISO 14229-1:2026 (UDS application layer), ISO 14229-2:2021 (session layer), ISO 14229-3:2022 (UDSonCAN): https://www.iso.org/standard/87962.html · https://www.iso.org/standard/77322.html · https://www.iso.org/standard/77323.html — accessed 2026-12-26.
- ISO 16750-1:2023 (environmental conditions and testing for electrical and electronic equipment): https://www.iso.org/standard/77578.html — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

