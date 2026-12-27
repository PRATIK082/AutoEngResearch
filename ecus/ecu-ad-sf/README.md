# ECU-AD-SF ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-sf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-sf.md).

# ECU-AD-SF — Sensor Fusion vECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-SF` · **Canonical name:** Sensor Fusion vECU · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Coverage manifest](./COVERAGE_MANIFEST.md)

**Input provenance:** `DERIVED` (catalogue line 96, added by 01c engineering derivation), `WEB-B` / `WEB-A##` / `USER-##` (underlying sensor and ADAS HPC inventory), `DERIVED` (V-cycle decomposition, ISO 23150-20 health mapping and SWC partitioning in this dossier).  
**Important boundary:** `ECU-AD-SF` is an **ASIL-D ADAS SoC partition on `HPC-ADAS`**, *not* the independent safety island. The independent `SAFETY-ISLAND` host carries `ECU-AD-CTRL`, the redundant `ECU-AD-CA` instance and `ECU-SY-SAFE`. Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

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

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-AD-SF-001` | Time-aligned multi-modal object and free-space fusion for AEB and ACC | `ECU-AD-RC`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-DC`, `ECU-AD-PLN` | ASIL-D *(illustrative)*; ISO 23150-1/-2/-20:2026; ISO 21448:2022 glare/occlusion triggers | Sensor capability vectors match manifest, gPTP locked, calibrations signed | Single `WorldModel` with associated tracks, covariance and degradation mask | Source E2E/stale timestamp → quarantine and fusion on remaining modalities; ODD invalid → MRM via island |
| `UC-AD-SF-002` | Cross-modality plausibility against hallucinated or spoofed object | `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-DC` | ASIL-D *(illustrative)*; ISO 21448:2022 SOTIF; ISO 26262-9:2018 decomposition | At least two independent modalities active | Conflicting object downgraded/vetoed with Dem event | Single-modality-only detection flagged low confidence, never sole ASIL-D trigger |
| `UC-AD-SF-003` | gPTP holdover and TSN frame-loss survival | `ECU-NW-TSYNC`, `ZCU-*`, `ECU-AD-DC` | AUTOSAR R24-11 TSN EXP; *(assumption)* 100 ms holdover | Grandmaster redundancy and BMCA supervision active | Alignment maintained within calibrated skew budget during holdover | Holdover expiry → freeze fusion, set `DEGRADED_PERCEPTION`, cancel automation |
| `UC-AD-SF-004` | Cold start, diagnostics, calibration and OTA A/B rollback | Tester, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-NW-TSYNC` | UN R156 01 series; ISO 14229-1:2026 (`0x27` + `0x29`); ISO 13400 | Secure boot, golden slot, signed sensor extrinsics | gPTP lock, calibration hash verified, signed model activation or rollback | Hash mismatch → golden slot rollback and fusion fail-silent |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-SF-FUN-001` | Functional | `ECU-AD-SF` shall ingest ISO 23150-1/-2/-20 logical sensor services via `ara::adi::sensoritf`, validate capability vectors and E2E/freshness, and align samples using capture timestamps | ASIL-D *(illustrative)* / P0 | `REQ-AD-FUN-001`; AUTOSAR AP R24-11 SWS SensorInterfaces; `UC-AD-SF-001` | `ATP-SF-001`, `ITP-SF-001` |
| `REQ-SF-FUN-002` | Functional | `ECU-AD-SF` shall associate multi-modal detections, maintain persistent tracks with state/covariance estimates, model free space and road objects, and publish one `WorldModel` plus per-source degradation flags | ASIL-D *(illustrative)* / P0 | `REQ-AD-FUN-001`; ISO 23150-2:2026; `UC-AD-SF-001` | `ATP-SF-002`, `ITP-SF-002` |
| `REQ-SF-FUN-003` | Functional | `ECU-AD-SF` shall apply cross-modality plausibility and source quarantine so that no single-sensor object becomes the sole ASIL-D emergency trigger | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-001`; ISO 21448:2022; `UC-AD-SF-002` | `ATP-SF-003`, `STP-SF-003` |
| `REQ-SF-PRF-001` | Performance / timing | Fusion/world-model cycle shall be 20 ms *(assumption)*, deadline miss >50 ms *(assumption)* shall degrade fusion, and source fault debounce shall be 3 cycles with 500 ms *(assumption)* recovery debounce | ASIL-D *(illustrative)* / P1 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-SF-002`, `ITP-SF-003` |
| `REQ-SF-PRF-002` | Performance / timing | Capture-timestamp processing shall use sensor capture time rather than arrival time and compensate per-modality exposure/radar-chirp/LiDAR-scan latency; the +/-500 ns AVB gPTP target shall not be credited as cross-sensor skew | ASIL-D *(illustrative)* / P1 | AUTOSAR AP R24-11 `SWS_ADI_00005`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G10 | `ITP-SF-001`, `UTP-SF-001` |
| `REQ-SF-PRF-003` | Performance / timing | QM/NPU/GPU thermal derate shall shed non-safety inference first; ASIL-D fusion health, quarantine reporting and world-model deadline supervision shall remain available across *(assumption)* -40 °C to +85 °C ambient | ASIL-D *(illustrative)* / P2 | `REQ-AD-PRF-004`; ISO 16750-1:2023 | `STP-SF-006` |
| `REQ-SF-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-AD-SF-001` *(illustrative)*: no unreasonable risk from erroneous omission, commission or misassociation of fused objects or free-space estimates; ASIL-D *(illustrative)* with ISO 26262-9:2018 decomposition and defined safe state | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-001`; ISO 26262-3:2018; ISO 26262-9:2018 clause 5.4.9 / Figure 2 | `ATP-SF-004`, `STP-SF-001` |
| `REQ-SF-SAF-002` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-D fusion health/association partitions and QM/NPU/GPU/DDR partitions via spatial/temporal isolation, memory protection and resource-group budgets, with dependent-failure analysis | ASIL-D *(illustrative)* / P1 | `REQ-AD-SAF-004`; ISO 26262-6:2018; ISO 26262-9:2018 | `STP-SF-003`, `ITP-SF-004` |
| `REQ-SF-SAF-003` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF trigger conditions (glare, occlusion, adverse weather, sensor ageing, calibration drift) shall be monitored and published as ISO 23150-20-derived health/disturbance signals and degradation flags | ASIL-D *(illustrative)* / P1 | ISO 21448:2022; ISO 23150-20:2026; `REQ-AD-SAF-006` | `ATP-SF-005`, `STP-SF-004` |
| `REQ-SF-SAF-004` | Safety (ISO 26262 / SOTIF) | On gPTP holdover expiry, unrecoverable source loss or world-model deadline miss, `ECU-AD-SF` shall freeze/degrade publication and notify `ECU-AD-DC`; the independent `SAFETY-ISLAND` shall still command MRM | ASIL-D *(illustrative)* / P0 | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G3/G4; `UC-AD-SF-003` | `ATP-SF-006`, `STP-SF-005` |
| `REQ-SF-SEC-001` | Security (ISO/SAE 21434 / UN R155) | Secure boot with signed fusion models, calibration hashes and ODD/parameter set shall gate activation; invalid signature shall select the golden A/B slot and log a security event | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155 | `STP-SF-007`, `ITP-SF-006` |
| `REQ-SF-SEC-002` | Security (ISO/SAE 21434 / UN R155) | TSN backbone frames shall be MACsec protected, sensor/fusion streams E2E protected, and diagnostic/OTA sessions authenticated (UDS `0x29` Authentication or `0x27` SecurityAccess per ISO 14229-1:2026) | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-001`; AUTOSAR R24-11 Communication Management | `ITP-SF-007`, `STP-SF-008` |
| `REQ-SF-DIA-001` | Diagnostics (UDS / DoIP / DTC / DID / RID) | `ECU-AD-SF` shall expose UDS over DoIP (ISO 13400) and CAN FD (ISO 14229-3), DID read for active sources/degradation mask/timestamp skew, DTC storage and clear, and signed calibration routine `0x31` | P0 | `REQ-AD-DIA-001`; ISO 14229-1:2026; `UC-AD-SF-004` | `ITP-SF-008` |
| `REQ-SF-DIA-002` | Diagnostics (UDS / DoIP / DTC / DID / RID) | Timestamp jump, E2E CRC/counter fault, track divergence, deadline miss, capability-vector mismatch and calibration checksum shall set source-specific DTCs *(illustrative `U1A1F`, `U1A3B`–`U1A48`)* and the degradation DID bit *(assumption)* | ASIL-D *(illustrative)* / P0 | `REQ-AD-DIA-002`; `UC-AD-SF-004` | `ITP-SF-009`, `UTP-SF-003` |
| `REQ-SF-CFG-001` | Configuration / variant | Boot shall select exactly one certified sensor-set and fusion parameter manifest for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001`; unknown or tampered manifest shall fail-silent the fusion activation gate | ASIL-D *(illustrative)* / P0 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; `UC-AD-SF-004` | `ATP-SF-007`, `ITP-SF-010` |
| `REQ-SF-CFG-002` | Configuration / variant | AUTOSAR AP capability vectors for ISO 23150 optional signals shall be checked at initialisation; subscription shall be refused when required optional elements are absent | ASIL-D *(illustrative)* / P1 | AUTOSAR AP R24-11 SWS SensorInterfaces `SWS_ADI_00010`, `SWS_ADI_00012`; `REQ-AD-CFG-002` | `ITP-SF-001` |
| `REQ-SF-IF-001` | Interface | Ingress shall consume ISO 23150-1/-2/-20 and `ara::adi::sensoritf` object/feature/detection plus `SensorHealthInformationInterface`, `SensorPerformanceService` and `SensorTimeSync` signals; raw camera/LiDAR data is excluded at this boundary | ASIL-D *(illustrative)* / P0 | ISO 23150-1/-2/-20:2026; AUTOSAR AP R24-11; `REQ-AD-IF-001` | `ITP-SF-001`, `ITP-SF-002` |
| `REQ-SF-IF-002` | Interface | `ECU-AD-SF` shall publish `WorldModel` DDS with QoS deadline/liveliness and `SensorHealth` SOME/IP service; every event-based topic shall have a named timeout/liveliness reaction owner because AUTOSAR E2E is detection-only and periodic-data scoped | ASIL-D *(illustrative)* / P0 | `REQ-AD-IF-004`, `REQ-AD-IF-006`; AUTOSAR FO R24-11 E2E | `ITP-SF-002`, `ITP-SF-005` |
| `REQ-SF-IF-003` | Interface | IEEE 802.1AS gPTP shall supply the domain timebase, with 802.1Qbv gates, 802.1CB FRER and MACsec on the backbone; holdover state shall be published to consumers | ASIL-D *(illustrative)* / P1 | `REQ-AD-IF-005`; AUTOSAR R24-11 TSN EXP | `STP-SF-002`, `ITP-SF-007` |
| `REQ-SF-ENV-001` | Environmental / EMC / thermal / power | Hardware shall meet UN R10 EMC and ISO 16750-1:2023 stresses; a single HPC power-feed fault shall leave the independent island MRM path available | ASIL-D *(illustrative)* / P0 | `REQ-AD-ENV-001`; ISO 16750-1:2023; UN R10 | `STP-SF-006`, `STP-SF-009` |
| `REQ-SF-ENV-002` | Environmental / EMC / thermal / power | Crank dip shall shed lens/radar heaters via `ECU-EN-EFUSE` while protecting the fusion timebase and island branch; thermal derate shall never throttle ASIL-D health supervision | ASIL-D *(illustrative)* / P1 | `REQ-AD-ENV-002`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §8 | `STP-SF-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 / ISO 21448 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / SOTIF work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-SF-001` Domain intent | D3 fusion produces one unified time-consistent environmental model from ISO 23150 logical sensor services; final actuation stays in D2/D1 via island | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-SF-001` | Vehicle-level acceptance of fusion intent and regulatory scope | `ECU-AD-SF` |
| `SYS.1` | `SYS1-SF-001` Vehicle / system requirements | Safety Goal `SG-AD-SF-001` (ASIL-D *(illustrative)*), FTTI budget, SOTIF trigger conditions, source-quarantine and degradation behaviour | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger conditions | `ATP-SF-002` | Proving-ground and scenario-catalogue acceptance incl. glare, occlusion and sensor disagreement | `ECU-AD-SF`, `ECU-AD-DC` |
| `HAZ` | `HAZ-SF-001` Hazard and SOTIF analysis | Erroneous object omission/commission, misassociation, stale timebase, common-clock or common-power dependent failure; ISO 21448 functional insufficiencies separate from ISO 26262 faults | SYS.1 / SOTIF | HARA, FMEA/FTA, DFA inputs, SOTIF trigger catalogue | `ATP-SF-004`, `ATP-SF-005` | Scenario-based SOTIF validation per ISO 34505:2025 and fault-injection hazard coverage | `ECU-AD-SF` |
| `SYS.2` | `SYS2-SF-001` System allocation and TSR | Sensor termination at `ZCU-*` (G2), fusion partitions on `HPC-ADAS` (G3), island supervisor (G4), sensor SEooC boundary (G5); `TSR-SF-001` | SYS.2 / SYS.3 | TSR, system architectural design, decomposition and FFI allocation | `STP-SF-001` | HIL fault injection of partitioning, FFI, timebase, holdover and power-feed loss | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-CTRL` |
| `HWE` | `HWE-SF-001` Hardware requirements | ADAS SoC partition with ECC memory, HSM, TSN PHYs, gPTP-capable switches, independent island clock/power/CAN FD | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms, SEooC assumption register | `STP-SF-002` | HW fault injection, EMC/power/thermal qualification, SEooC assumption check | `ECU-AD-SF`, `SAFETY-ISLAND` |
| `SWE.1` | `SWE1-SF-001` Software requirements / SSR | ISO 23150-1/-2/-20 and `ara::adi::sensoritf` semantics, capture-timestamp alignment, capability vector, E2E + timeout owner, quarantine/recovery, UDS `0x27`/`0x29` | SWE.1 | SSR, software requirements, SOTIF verification criteria | `ITP-SF-001` | Interface, health-signal, safety-mechanism and timeout-owner integration tests | `ECU-AD-SF`, all three SWCs |
| `SWE.2` | `SWE2-SF-001` Software architecture | Three ASIL-D/B isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME/IP with CM CP health bridge and hypervisor resource groups | SWE.2 | Software architectural design | `ITP-SF-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-SF`, `ECU-AD-SF` consumers |
| `SWE.3` | `SWE3-SF-001` Module / detailed design | Alignment buffer, capability-vector gate, track association, covariance gating, occupancy grid, diverse safety-object check, bounded quarantine state machine | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-SF-001` | Module unit test with boundary, stale-timestamp, counter-jump and fault-input vectors | All three SWCs |
| `SWE.4` | `SWE4-SF-001` Code-level design | Static allocation, bounded loops, explicit init, E2E CRC/counter/freshness guard before world-model publication, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-SF-002` | Static analysis, branch coverage *(assumption: 100 % ASIL-D guards)*, WCET measurement | All three SWCs |

### 4.1 Gate Declarations and Implements Directives

- `DOM-SF-001` — **Status**: Approved · `ATP-SF-001` **Implements**: `REQ-SF-FUN-001`, `REQ-SF-FUN-002`
- `SYS1-SF-001` — **Status**: Approved · **Implements**: `DOM-SF-001` · `ATP-SF-002` **Implements**: `REQ-SF-SAF-001`, `REQ-SF-FUN-003`
- `HAZ-SF-001` — **Status**: Approved · **Implements**: `SYS1-SF-001` · `ATP-SF-004`, `ATP-SF-005` **Implements**: `REQ-SF-SAF-001`, `REQ-SF-SAF-003`
- `SYS2-SF-001` — **Status**: Approved · **Implements**: `SYS1-SF-001`, `HAZ-SF-001` · `STP-SF-001` **Implements**: `SYS1-SF-001`, `HAZ-SF-001`
- `HWE-SF-001` — **Status**: Approved · **Implements**: `SYS2-SF-001` · `STP-SF-002` **Implements**: `SYS2-SF-001`, `HWE-SF-001`
- `SWE1-SF-001` — **Status**: Approved · **Implements**: `SYS2-SF-001` · `ITP-SF-001` **Implements**: `SWE1-SF-001`
- `SWE2-SF-001` — **Status**: Approved · **Implements**: `SWE1-SF-001` · `ITP-SF-002` **Implements**: `SWE1-SF-001`, `SWE2-SF-001`
- `SWE3-SF-001` — **Status**: Approved · **Implements**: `SWE2-SF-001` · `UTP-SF-001` **Implements**: `SWE2-SF-001`, `SWE3-SF-001`
- `SWE4-SF-001` — **Status**: Approved · **Implements**: `SWE3-SF-001` · `UTP-SF-002` **Implements**: `SWE3-SF-001`, `SWE4-SF-001`

### 4.2 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-SF-001`..`ATP-SF-007` | `DOM-SF-001`, `SYS1-SF-001`, `HAZ-SF-001` | `REQ-SF-FUN-*`, `REQ-SF-SAF-001`, `REQ-SF-SAF-003`, `REQ-SF-CFG-001` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-AD-SF-001..004` scenarios passed; SOTIF glare/occlusion scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-SF-001`..`STP-SF-009` | `SYS2-SF-001`, `HWE-SF-001` | `SYS1-SF-001`, `HAZ-SF-001`, `SYS2-SF-001`, `HWE-SF-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, gPTP/holdover, power/thermal and island MRM independence verified |
| Integration | `ITP-SF-001`..`ITP-SF-010` | `SWE1-SF-001`, `SWE2-SF-001` | `SWE1-SF-001`, `SWE2-SF-001` | `**Status**: Approved` on `SWE.2` | ISO 23150-1/-2/-20 schema, `ara::adi::sensoritf` health, E2E/timeout owners, MACsec, UDS/DoIP and capability vectors verified |
| Unit | `UTP-SF-001`..`UTP-SF-003` | `SWE3-SF-001`, `SWE4-SF-001` | `SWE3-SF-001`, `SWE4-SF-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-D guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 20 ms cycle |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-SF-001`, `HWE-SF-001`, `REQ-SF-IF-001`, `REQ-SF-SAF-002`.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR sensor rim"] -->|"ISO 23150 object feature health"| TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> ING["SWC-SF-TIME-E2E"]
  GP["ECU-NW-TSYNC 802.1AS timebase"] --> ING
  ING --> FUS["SWC-SF-TRACK-FUSE"]
  MAP["ECU-AD-MAP pose and lane attributes"] --> FUS
  FUS --> WORLD["SWC-SF-HEALTH-WORLD"]
  HSM["HSM secure boot signed calibration"] --> WORLD
  WORLD -->|"WorldModel DDS and SensorHealth SOME-IP"| DC["ECU-AD-DC"]
  WORLD -->|"WorldModel"| PLN["ECU-AD-PLN ACC LKA PA"]
  WORLD -->|"Diverse safety object check"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  WORLD --> DEM["ECU-SY-DEM"]
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Fusion-to-Isolation Topology and Power/Signal Path (SYS.2 / HWE)

Traces `REQ-SF-SAF-002`, `REQ-SF-SAF-004`, `REQ-SF-ENV-001`.

```mermaid
flowchart TD
  KL1["KL30 HPC-ADAS fusion feed"] --> HPC["HPC-ADAS fusion partition"]
  KL2["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND lockstep MCU"]
  RAW["Camera radar LiDAR USS sensor rim"] --> ZCU["ZCU timestamp and link CRC"]
  ZCU -->|"TSN Qbv FRER MACsec"| HPC
  HPC --> ING["ADI ingress E2E and time align"]
  ING --> TRK["Track fusion and occupancy"]
  TRK --> OBJ["WorldModel and degradation mask"]
  OBJ --> CONS["D3 consumers DC PLN ACC LKA"]
  OBJ --> CHK{"Island diverse plausibility"}
  CHK -- "Agree" --> REQ["Bounded motion request"]
  CHK -- "Mismatch or HPC fault" --> MRM["Island MRM safe stop"]
  ISL --> CHK
  ISL --> MRM
  REQ --> ACT["E2E Profile 5 CAN FD to D2 D1"]
  EF["ECU-EN-EFUSE crank dip heater shed"] --> KL1
```

### 5.3 Nominal Fusion Cycle and Sensor-Fault Sequence (SYS.2 / SWE.2)

Traces `REQ-SF-FUN-001`, `REQ-SF-DIA-002`, `REQ-SF-SAF-003`.

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FL and sensor services"
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant DC as "ECU-AD-DC"
  participant DEM as "ECU-SY-DEM"
  ZCU->>ING: "ISO 23150 objects capture time health performance"
  ING->>ING: "Capability vector CRC E2E timeout and gPTP align"
  ING->>FUS: "Aligned validated sensor batch"
  FUS->>FUS: "Association tracking covariance occupancy plausibility"
  FUS->>WLD: "Fused tracks and conflict flags"
  WLD->>DC: "WorldModel and SensorHealth"
  Note over ZCU,DEM: "Fault injection: corrupt camera E2E counter and stale capture timestamp"
  ZCU-->>ING: "Invalid E2E counter frame"
  ING->>DEM: "Report U1A1F assumption source integrity DTC"
  ING-->>FUS: "Camera source quarantined and DEGRADED_PERCEPTION set"
  FUS-->>WLD: "Radar and LiDAR only scene with elevated covariance"
  WLD-->>DC: "Reduced ODD or fusion degraded status"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-SF-FUN-002`, `REQ-SF-SAF-003`, `REQ-SF-SAF-004`, `UC-AD-SF-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot calibration hash gPTP lock" as BOOT_CALIB
  state "FUSION_ACTIVE nominal multi modal world model" as FUSION_ACTIVE
  state "DEGRADED_SOURCE one or more sources quarantined" as DEGRADED_SOURCE
  state "HOLDOVER gPTP holdover active" as HOLDOVER
  state "FUSION_FROZEN deadline miss or ODD invalid" as FUSION_FROZEN
  state "LIMP_HOME fail silent D3 fusion" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> FUSION_ACTIVE : "capability vectors complete and self test pass"
  FUSION_ACTIVE --> DEGRADED_SOURCE : "source quarantined"
  DEGRADED_SOURCE --> FUSION_ACTIVE : "sources healthy 500 ms assumption"
  DEGRADED_SOURCE --> HOLDOVER : "gPTP holdover announced"
  HOLDOVER --> FUSION_ACTIVE : "timebase relocked"
  HOLDOVER --> FUSION_FROZEN : "holdover expired"
  DEGRADED_SOURCE --> FUSION_FROZEN : "deadline miss or ODD invalid"
  FUSION_ACTIVE --> FUSION_FROZEN : "world model deadline miss"
  FUSION_FROZEN --> LIMP_HOME : "recovery timeout or island mismatch"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-SF-TIME-E2E` — ADI Ingress, Time Alignment & E2E

**Responsibility:** Terminate ISO 23150 logical sensor services via `ara::adi::sensoritf`, validate `SWS_ADI_00010`/`SWS_ADI_00012` capability vectors, check CRC/counter/timeout and IAM authorisation, align every sample to the 802.1AS epoch using its capture timestamp plus calibrated modality latency, and output a validated sensor batch with per-source health. ASIL-D *(illustrative)*; sensor-specific decoding stays in G5/QM partitions behind FFI.

#### 6.1.1 Block Architecture

Traces `REQ-SF-FUN-001`, `REQ-SF-PRF-002`, `REQ-SF-CFG-002`.

```mermaid
flowchart LR
  COM["ara::com DDS SOME-IP subscription"] --> CAP["CapabilityVectorGate"]
  CAP --> E2E["E2E Profile 5 CRC and counter check"]
  TMO["Explicit timeout and liveliness owner"] --> E2E
  E2E --> TS["CaptureTimestampAligner"]
  GP["802.1AS gPTP and holdover"] --> TS
  TS --> LAT["ModalityLatencyCompensator"]
  LAT --> NORM["ISO 23150-1 -2 -20 normaliser"]
  NORM --> OUT["ValidatedSensorBatch and SensorHealth"]
  E2E -->|"Fault"| QUAR["SourceQuarantine"]
  QUAR --> OUT
  QUAR --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-SF-DIA-002`, `REQ-SF-IF-002`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["Sensor service sample received"] --> CV{"Capability vector contains required optionals"}
  CV -- "No" --> REJ["Refuse subscription and log config DTC"]
  CV -- "Yes" --> E2E{"CRC counter and timeout valid"}
  E2E -- "No" --> QUAR["Quarantine source and set Dem event"]
  E2E -- "Yes" --> TS{"Capture timestamp within calibrated skew"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate modality latency to gPTP epoch"]
  ALIGN --> PHY{"Range FOV velocity plausibility pass"}
  PHY -- "No" --> QUAR
  PHY -- "Yes" --> PUB["Publish time aligned ISO 23150 batch"]
  QUAR --> DEG["Set DEGRADED_PERCEPTION bit"]
  DEG --> REC{"Source healthy 500 ms assumption"}
  REC -- "Yes" --> IN
  REC -- "No" --> ODD["Notify health world and ODD supervisor"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-SF-IF-001`, `REQ-SF-PRF-002`, `UTP-SF-001`.

```mermaid
sequenceDiagram
  participant TSN as "TSN switch gPTP grandmaster"
  participant SEN as "ISO 23150 sensor service"
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant DEM as "ECU-SY-DEM"
  TSN->>ING: "802.1AS time sync and holdover status"
  SEN->>ING: "Subscribe ack with capability vector"
  ING->>ING: "Validate required ISO 23150 optional signals"
  SEN->>ING: "Object feature health performance with capture time"
  ING->>ING: "Use capture time not arrival time and check E2E"
  ING->>FUS: "Aligned batch and source freshness mask"
  SEN-->>ING: "Frame with E2E counter jump"
  ING->>DEM: "Report U1A1F assumption sensor E2E DTC"
  ING->>FUS: "Quarantine flag and DEGRADED_PERCEPTION"
```

#### 6.1.4 Source Alignment State Machine

Traces `REQ-SF-DIA-002`, `SWE3-SF-001`.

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
  SYNC_OK --> QUARANTINED : "E2E counter CRC or timeout fault"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> SYNC_OK : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 object/feature/detection and `SensorHealthInformationInterface`, `SensorPerformanceService`, `SensorTimeSync`, `SensorExternalDisturbed`, 802.1AS timebase, variant capability manifest, IAM verdict |
| Outputs | `ValidatedSensorBatch` (DDS), `SensorHealth` SOME/IP field, `DEGRADED_PERCEPTION` bitmask, Dem events |
| Units / byte order | SI units (m, m/s, deg, s), big-endian network encoding for SOME/IP, ISO 23150 semantic scaling, explicit time epoch in microseconds *(assumption)* |
| Scheduling | Event-driven `ara::com` callbacks with bounded queue *(assumption: 64 samples)*, periodic alignment runnable 20 ms *(assumption)*, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM decoders |
| Calibration | Per-sensor capture latency, radar chirp-to-object delay and camera rolling-shutter skew measured at end-of-line and stored in signed calibration DID; AVB +/-500 ns is not used as skew budget |
| Failure modes | Capability mismatch, E2E CRC/counter jump, stale capture timestamp, gPTP holdover expiry, IAM rejection, queue overrun, event-topic delay without external timeout |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A3B` sensor link CRC, `U1A3C` E2E counter, `U1A3D` timestamp skew, `U1A3E` calibration checksum, `U1A3F` gPTP holdover timeout; DID `0xF1A0` health mask via `0x22`; routine `0x31` signed calibration verify; clear `0x14` after authenticated `0x29` session |

---

### 6.2 `SWC-SF-TRACK-FUSE` — Multi-Modal Association & Track Fusion

**Responsibility:** Associate validated detections across camera, radar, LiDAR and USS modalities, maintain persistent object tracks with state and covariance estimates, build occupancy and free-space models, and execute a diverse safety-object plausibility check so no single-modality object becomes an unconfirmed ASIL-D emergency trigger. ASIL-D *(illustrative)*; NPU/GPU inference behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-SF-FUN-002`, `REQ-SF-SAF-001`, `REQ-SF-SAF-002`.

```mermaid
flowchart LR
  VAL["ValidatedSensorBatch"] --> GATE["Covariance and FOV gate"]
  GATE --> ASSOC["MultiModalAssociation"]
  ASSOC --> TRACK["TrackAndStateEstimator"]
  SENS["ECU-AD-SF sensor health mask"] --> DIV["DiverseSafetyObjectCheck"]
  TRACK --> FUSE["ObjectLevelFusion"]
  MAP["ECU-AD-MAP pose and road attributes"] --> ROAD["RoadAndFreeSpaceModel"]
  FUSE --> COV["CovarianceAndConfidence"]
  ROAD --> COV
  DIV --> COV
  COV --> OUT["FusedTracks and OccupancyGrid"]
  COV -->|"Conflict"| VETO["TrackVetoAndSourceDowngrade"]
  VETO --> OUT
  VETO --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-SF-SAF-001`, `REQ-SF-SAF-003`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["Aligned sensor batch and health mask"] --> SYNC{"All required modalities fresh"}
  SYNC -- "No" --> DOWN["Downgrade missing source and mark ODD degradation"]
  SYNC -- "Yes" --> GATE{"Gating distance and covariance pass"}
  GATE -- "No" --> NEW["Initiate tentative track"]
  GATE -- "Yes" --> ASSOC["Associate to existing track"]
  ASSOC --> DIV{"Cross modality safety plausibility pass"}
  NEW --> DIV
  DOWN --> DIV
  DIV -- "No" --> VETO["Veto track and downgrade single source"]
  DIV -- "Yes" --> EST["Update state covariance and confidence"]
  EST --> OUT["Publish FusedTracks and OccupancyGrid"]
  VETO --> DEM["Report U1A1F assumption plausibility DTC"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-SF-FUN-003`, `REQ-SF-SAF-002`, `ITP-SF-002`.

```mermaid
sequenceDiagram
  participant ING as "SWC-SF-TIME-E2E"
  participant FUS as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant ISL as "SAFETY-ISLAND ECU-AD-CA"
  participant DEM as "ECU-SY-DEM"
  ING->>FUS: "Aligned camera radar LiDAR detections and health"
  FUS->>FUS: "Gate associate update covariance occupancy"
  FUS->>WLD: "FusedTracks and conflict mask"
  Note over ING,DEM: "Fault injection: single camera false positive object"
  ING-->>FUS: "Camera only pedestrian at 120 m assumption"
  FUS->>FUS: "Diverse plausibility finds no radar or LiDAR support"
  FUS->>WLD: "Veto track and downgrade camera confidence"
  FUS->>DEM: "Report U1A1F assumption plausibility DTC"
  WLD-->>ISL: "World model without unconfirmed safety object"
```

#### 6.2.4 Track Lifecycle State Machine

Traces `REQ-SF-FUN-002`, `SWE3-SF-001`.

```mermaid
stateDiagram-v2
  state "TENTATIVE single cycle unconfirmed" as TENTATIVE
  state "CONFIRMED multi modality associated" as CONFIRMED
  state "COASTING missed updates within budget" as COASTING
  state "CONFLICT cross modality disagreement" as CONFLICT
  state "DEGRADED elevated covariance" as DEGRADED
  state "DELETED aged out or vetoed" as DELETED
  [*] --> TENTATIVE
  TENTATIVE --> CONFIRMED : "M of N cycles assumption and plausibility pass"
  TENTATIVE --> DELETED : "not confirmed within budget"
  CONFIRMED --> COASTING : "update missed within deadline"
  COASTING --> CONFIRMED : "update resumed"
  COASTING --> DELETED : "timeout expired"
  CONFIRMED --> CONFLICT : "diverse safety check disagreement"
  CONFLICT --> DEGRADED : "source downgraded and track retained"
  CONFLICT --> DELETED : "veto confirmed"
  DEGRADED --> CONFIRMED : "cross modality agreement restored"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ValidatedSensorBatch`, `SensorHealth`, `ECU-AD-MAP` pose/road attributes, signed gating/covariance calibration |
| Outputs | `FusedTracks`, `OccupancyGrid`, `FreeSpace`, conflict/degradation mask, Dem events |
| Units / byte order | Position m, velocity m/s, covariance m^2, SI units, little-endian DDS payload, explicit gPTP epoch |
| Scheduling | 20 ms *(assumption)* cyclic runnable, WCET *(assumption: <=12 ms)* for *(assumption)* 256 tracks / 2048 detections, ASIL-D resource group |
| Calibration | Mahalanobis gating thresholds, M-of-N confirmation, track lifetime, occupancy resolution and diverse safety-object plausibility thresholds signed in A/B slots |
| Failure modes | Misassociation, track divergence, covariance collapse, occupancy hole, single-modality hallucination, deadline miss |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A40` track divergence, `U1A41` plausibility veto rate, `U1A42` fusion deadline miss; DID `0xF1A1` track/degradation status via `0x22` |

---

### 6.3 `SWC-SF-HEALTH-WORLD` — World Model & Health Publication

**Responsibility:** Assemble `WorldModel` with per-source ISO 23150-20-derived health/calibration/external-disturbance signals, enforce DDS QoS deadline/liveliness and explicit timeout/liveliness reaction ownership, manage quarantine-to-recovery debounce, publish `SensorHealth` SOME/IP service, and report Dem/UDS diagnostics. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-SF-IF-002`, `REQ-SF-DIA-001`, `REQ-SF-SAF-004`.

```mermaid
flowchart LR
  TRK["FusedTracks and OccupancyGrid"] --> ASM["WorldModelAssembler"]
  MASK["SourceHealth and DegradationMask"] --> ASM
  CAT["Signed ISO 23150-20 health semantics"] --> MASK
  ASM --> QOS["DDS QoS deadline and liveliness guard"]
  TMO["Named timeout reaction owner table"] --> QOS
  QOS --> WM["WorldModel DDS topic"]
  QOS --> SVC["SensorHealth SOME-IP service"]
  QOS --> DEM["Dem event reporter"]
  HSM["HSM secure boot and model hash"] --> ASM
```

#### 6.3.2 Decision Flowchart

Traces `REQ-SF-SAF-004`, `REQ-SF-DIA-002`, `SWE3-SF-001`.

```mermaid
flowchart TD
  IN["World model publication due 20 ms assumption"] --> H{"Health mask and calibration valid"}
  H -- "No" --> SUP["Suppress safety relevant publication and set DTC"]
  H -- "Yes" --> DL{"DDS deadline and liveliness within budget"}
  DL -- "No" --> FRZ["Freeze world model and degrade ODD"]
  DL -- "Yes" --> ODD{"ODD validity and required modalities held"}
  ODD -- "No" --> DEG["Publish degraded world model and notify DC"]
  ODD -- "Yes" --> PUB["Publish WorldModel and SensorHealth"]
  SUP --> DEM["Report U1A1F assumption and health DTC"]
  FRZ --> DEM
  DEG --> DEM
```

#### 6.3.3 Sequence Diagram

Traces `REQ-SF-IF-002`, `REQ-SF-DIA-001`, `ITP-SF-008`.

```mermaid
sequenceDiagram
  participant TRK as "SWC-SF-TRACK-FUSE"
  participant WLD as "SWC-SF-HEALTH-WORLD"
  participant DC as "ECU-AD-DC"
  participant PLN as "ECU-AD-PLN"
  participant DEM as "ECU-SY-DEM"
  participant TST as "Diagnostic tester"
  TRK->>WLD: "FusedTracks and conflict mask"
  WLD->>DC: "WorldModel DDS and SensorHealth SOME-IP"
  WLD->>PLN: "WorldModel DDS with QoS deadline"
  TST->>WLD: "UDS 0x29 Authentication and 0x22 DID read"
  WLD-->>TST: "Health mask timestamp skew and U1A1F status"
  Note over WLD,DEM: "Event topic timeout with named reaction owner"
  WLD-->>PLN: "Liveliness lost beyond 50 ms assumption"
  WLD->>DEM: "Report U1A43 liveliness DTC and notify DC"
  DC->>DC: "Cancel automation or request MRM via island"
```

#### 6.3.4 Publication State Machine

Traces `REQ-SF-IF-002`, `REQ-SF-SAF-004`.

```mermaid
stateDiagram-v2
  state "INIT service discovery pending" as INIT
  state "PUBLISH nominal WorldModel" as PUBLISH
  state "DEGRADED reduced modalities published" as DEGRADED
  state "FROZEN deadline or liveliness lost" as FROZEN
  state "FAIL_SILENT supervision cancelled" as FAIL_SILENT
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> INIT
  INIT --> PUBLISH : "QoS contracts and health mask valid"
  PUBLISH --> DEGRADED : "source quarantined or ODD degraded"
  DEGRADED --> PUBLISH : "recovery debounce pass"
  DEGRADED --> FROZEN : "deadline miss or holdover expired"
  PUBLISH --> FROZEN : "liveliness lost"
  FROZEN --> FAIL_SILENT : "island mismatch or recovery timeout"
  FAIL_SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> INIT : "signed A B slot or calibration committed"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `FusedTracks`, `OccupancyGrid`, source health mask, ISO 23150-20 health semantics, signed calibration dataset, QoS/timeout owner table |
| Outputs | `WorldModel` DDS topic, `SensorHealth` SOME/IP service, `DEGRADED_PERCEPTION` bit, Dem events |
| Units / byte order | SI units, big-endian SOME/IP, little-endian DDS payload, explicit gPTP epoch and sequence counter |
| Scheduling | 20 ms *(assumption)* publication, WCET *(assumption: <=3 ms)*; DDS deadline/liveliness *(assumption: 50 ms)* with explicit named reaction owner per topic |
| Calibration | Per-source health mapping to `SensorHealthInformationInterface` / `SensorDefectReason` / `SensorExternalDisturbed`, QoS profiles, recovery debounce |
| Failure modes | Stale health mask, QoS deadline miss, event-topic delay without timeout owner, calibration checksum fail, service-discovery failure |
| DTC / UDS *(illustrative)* | `U1A1F` fusion degraded, `U1A43` liveliness lost, `U1A44` health mask stale, `U1A45` calibration checksum; read `0x19` `0x02`, DID `0xF1A0` via `0x22`, routine `0x31` calibration verify; clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented World-Model Publication Guard

```c
/* SWE4-SF-001: ASIL-D E2E and freshness guard before WorldModel publication.
   MISRA C:2025 / CERT C: explicit init, bounded arithmetic, no dynamic memory. */
#include <stdint.h>
#include <stdbool.h>

#define SF_MAX_AGE_US    50000U /* (assumption) 50 ms DDS deadline */

typedef struct {
    uint32_t capture_us;
    uint32_t now_us;
    uint16_t crc_ok;
    uint16_t counter_ok;
    uint16_t health_valid;
    uint16_t qos_alive;
    uint16_t required_modalities_ok;
} SfPubGuard;

bool Sf_AllowWorldModelPublish(const SfPubGuard *g)
{
    bool allow = false;
    uint32_t age_us = 0U;

    if (g == NULL) {
        return false;
    }
    if (g->now_us >= g->capture_us) {
        age_us = g->now_us - g->capture_us;
    } else {
        return false; /* future timestamp invalid */
    }
    if ((age_us <= SF_MAX_AGE_US) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U) &&
        (g->health_valid == 1U) && (g->qos_alive == 1U) &&
        (g->required_modalities_ok == 1U)) {
        allow = true;
    }
    /* On false: caller freezes publication and notifies ECU-AD-DC. */
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-SF` is `DERIVED` in the 153-ID catalogue with `HPC-ADAS` host, ADAS SoC partition, DDS + gPTP, ASIL-D, placement `HPC`. It is a **virtual ECU partition**, not a separate metal ECU; production topologies consolidate fusion in a central fusion compute while sensor-rim or satellite pre-fusion ECUs own modality perception.
- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 defines the **logical/semantic** sensor-to-fusion interface, explicitly excluding electrical/mechanical and raw-data interfaces; AUTOSAR AP R24-11 binds it via `ara::adi::sensoritf` with `SensorHealthInformationInterface`, `SensorPerformanceService`, `SensorTimeSync` and `SensorExternalDisturbed`. Private `DEGRADED_PERCEPTION` flags in older 01c prose are replaced at the public boundary by these standard signals.
- **Safety-island distinction:** `ECU-AD-SF` is not the independent safety island. AUTOSAR AP is at best an SEooC, so ASIL-D on this partition requires OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition, FFI evidence for shared GPU/NPU/DDR and dependent-failure analysis — not middleware alone.
- AUTOSAR E2E protects **periodic or semi-periodic** data and provides **detection only**; Profile 2 cannot detect message delay without an external timeout, so every event-based SOME/IP or DDS topic in `ECU-AD-SF` has a named timeout/liveliness reaction owner (G9).
- The +/-500 ns gPTP figure is an **AVB link target**, not an automotive capture-skew guarantee; camera rolling-shutter, exposure start, radar chirp-to-object latency and LiDAR scan timestamps dominate association error and must be measured before the calibrated skew budget is frozen (G10).
- **Production L2+ vs forward-looking L3/L4:** L2+ production fusion is ASIL-D fail-silent without redundancy; dual-diverse fail-operational L3/L4 with UN R157 Rev.1 MRM is forward-looking and requires OEM homologation. ISO 21448:2022 SOTIF complements ISO 26262:2018 for glare, occlusion and sensor-limit hazards.
- Every ASIL, FTTI, cycle, timeout, track count, power, temperature and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 23150-1/-2/-20:2026 (logical sensor-to-fusion interface and supportive health/calibration signals): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; technology-specific parts -11/-12/-13/-14: https://www.iso.org/standard/87963.html · https://www.iso.org/standard/87964.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html — accessed 2026-12-26; withdrawn ISO 23150:2023 status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, capability vectors, `SWS_ADI_00005`/`00010`/`00012`), Platform Design (SEooC), Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol / Requirements and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- ISO 26262-3:2018, ISO 26262-9:2018 (decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34503:2023 and ISO 34505:2025: https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- Public E/E topology partitioning and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional safety: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of ISO 21448:2022 SOTIF functional-insufficiency/trigger-condition framework and ISO 34503:2023 hierarchical ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26; UN R157 Rev.1 MRM and DSSAD context: https://www.edgepedia.org/unece-regulation-no-157 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).

