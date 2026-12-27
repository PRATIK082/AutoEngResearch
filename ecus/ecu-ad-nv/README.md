# ECU-AD-NV ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-nv.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-nv.md).

# ECU-AD-NV — Night Vision ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-NV` · **Canonical name:** Night Vision ECU · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Coverage manifest](./COVERAGE_MANIFEST.md)

**Input provenance:** `WEB-B` (catalogue inventory entry `ECU-AD-NV`, catalogue line 94), `WEB-A##` / `USER-##` (domain-level sensor inventory cross-reference), `DERIVED` (V-cycle decomposition, SWC partitioning, SOTIF trigger catalogue and DTC allocation in this dossier).  
**Reading rules:** All ASIL, SIL, FTTI, cycle, latency, radiometric, power, temperature and DTC numbers without a cited regulatory clause are *(illustrative)* or *(assumption)* pending OEM HARA, ISO 21448:2022 SOTIF analysis, TARA, timing and thermal validation. `ECU-AD-NV` is an **ASIL-B advisory perception source** in L2+ fail-silent production class; it never owns brake, steer or torque authority and must not be the sole justification for an L3/L4 fail-operational claim. Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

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

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-AD-NV-001` | Unlit pedestrian and animal detection on a rural road at night | Driver, `ECU-AD-SF`, HMI highlight on `HPC-cockpit` host | ASIL-B *(illustrative)*; ISO 21448:2022 thermal-crossover trigger conditions | LWIR calibrated, shutter NUC valid, gPTP locked | Bounded thermal VRU object published with confidence and position uncertainty; HMI advisory | Thermal saturation or NUC drift → source quarantine, advisory suppressed, `DEGRADED_PERCEPTION` bit set |
| `UC-AD-NV-002` | Glare and high-beam resilience where visible cameras are blinded | Driver, `ECU-AD-SF`, `ECU-AD-CAM-F` | ISO 21448:2022 SOTIF external disturbance; ASIL-B *(illustrative)* | Visible-camera glare degradation flag received | Thermal modality remains available for non-primary scene confirmation | Lens contamination or external disturbance flag → downgrade thermal confidence, no single-modality actuation |
| `UC-AD-NV-003` | Cold-start shutter NUC, flat-field calibration and gPTP bring-up | Tester, `ECU-SY-OTA`, `ECU-NW-TSYNC`, `ZCU-FL` | ISO 14229-1:2026; ISO 24089; UN R156 SUMS | Secure boot, signed calibration blob, KL30 stable | NUC settles, dead-pixel map loaded, DDS subscription authorised | NUC stall or checksum mismatch → `NV_FUNCTION_DISABLED`, golden calibration slot rollback |
| `UC-AD-NV-004` | Diagnostic inspection, calibration write and OTA A/B rollback | Tester, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-OTA` | ISO 14229-1:2026 (`0x27` + `0x29`), ISO 13400, UN R156 01 series | Authenticated diagnostic session, A/B slot present | DID read of radiometric status, RID calibration verify, signed update activation | Invalid signature or routine failure → retain golden slot and fail-silent NV advisory |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NV-FUN-001` | Functional | `ECU-AD-NV` shall control bolometer bias, shutter non-uniformity correction and dead-pixel compensation, then publish radiometrically corrected LWIR frames to the thermal inference stage | ASIL-B *(illustrative)* / P1 | `REQ-AD-FUN-001`; `UC-AD-NV-001`, `UC-AD-NV-003` | `ATP-NV-001`, `ITP-NV-001` |
| `REQ-NV-FUN-002` | Functional | `ECU-AD-NV` shall classify pedestrian and animal VRU candidates and publish generic object-level thermal detections with confidence, position uncertainty, modality tag and ISO 23150-20 health signals to `ECU-AD-SF` | ASIL-B *(illustrative)* / P1 | `REQ-AD-FUN-001`; ISO 23150-1/-2/-20:2026 *(mapping assumption)*; `UC-AD-NV-001` | `ATP-NV-002`, `ITP-NV-002` |
| `REQ-NV-FUN-003` | Functional | `ECU-AD-NV` shall gate HMI advisory output on confidence and sensor-health validity and shall never emit a direct brake, steer or torque request | ASIL-B *(illustrative)* / P0 | `REQ-AD-SAF-001`; `UC-AD-NV-001`, `UC-AD-NV-002` | `ATP-NV-003`, `STP-NV-003` |
| `REQ-NV-PRF-001` | Performance / timing | Thermal detection cycle shall be <=100 ms *(assumption)*, fault-to-degradation indication <=1000 ms *(illustrative)*, and quarantine recovery shall require a debounced healthy interval of 500 ms *(assumption)* | ASIL-B *(illustrative)* / P1 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-NV-002`, `ITP-NV-003` |
| `REQ-NV-PRF-002` | Performance / timing | Frames shall be processed using the hardware capture timestamp supplied by `ZCU-FL` and aligned to the 802.1AS domain epoch; the +/-500 ns AVB gPTP target shall not be treated as a cross-modality capture-skew guarantee | ASIL-B *(illustrative)* / P1 | AUTOSAR AP R24-11 `SWS_ADI_00005`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G10 | `ITP-NV-001`, `UTP-NV-001` |
| `REQ-NV-PRF-003` | Performance / timing | NPU thermal derate shall shed non-safety enhancement and VRU inference first while retaining sensor-health reporting and UDS diagnostic responsiveness across *(assumption)* -40 °C to +85 °C ambient | ASIL-B *(illustrative)* / P2 | `REQ-AD-PRF-004`; ISO 16750-1:2023 | `STP-NV-006` |
| `REQ-NV-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-AD-NV-001` *(illustrative)*: no unreasonable risk from erroneous omission or commission of thermal VRU advisories or from undetected bolometer/NUC degradation; ASIL-B *(illustrative)* with defined fail-silent safe state | ASIL-B *(illustrative)* / P0 | `REQ-AD-SAF-001`; ISO 26262-3:2018; ISO 21448:2022 | `ATP-NV-004`, `STP-NV-001` |
| `REQ-NV-SAF-002` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF trigger conditions — thermal crossover, lens condensation/icing, sun glare, heavy rain/fog, unusual VRU posture and NUC drift — shall be monitored and mapped to confidence downgrade or source quarantine | ASIL-B / SOTIF *(illustrative)* / P1 | ISO 21448:2022; ISO 34505:2025 scenario evaluation; `REQ-AD-SAF-006` | `ATP-NV-005`, `STP-NV-004` |
| `REQ-NV-SAF-003` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-B health/plausibility partitions and QM image-enhancement or NPU model partitions via memory protection, resource-group budgets and deadline monitoring | ASIL-B *(illustrative)* / P1 | ISO 26262-6:2018; ISO 26262-9:2018 coexistence criteria | `STP-NV-005`, `ITP-NV-004` |
| `REQ-NV-SAF-004` | Safety (ISO 26262 / SOTIF) | A thermal-only VRU detection shall never be the sole input to AEB or MRM; any fusion claim shall require confirmation by an independent modality and safety-island evaluation | ASIL-B *(illustrative)* / P0 | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G2/G5; `UC-AD-NV-001` | `ATP-NV-003`, `ITP-NV-005` |
| `REQ-NV-SEC-001` | Security (ISO/SAE 21434 / UN R155) | Secure boot, signed VRU model weights, signed NUC/flat-field calibration blob and calibration-hash verification shall gate activation; invalid signature shall select the golden A/B slot and log a security event | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155 | `STP-NV-007`, `ITP-NV-006` |
| `REQ-NV-SEC-002` | Security (ISO/SAE 21434 / UN R155) | 1000BASE-T1 sensor link frames shall be protected by link CRC and MACsec on the backbone; calibration writes and diagnostic sessions shall require authenticated access (UDS `0x29` Authentication or `0x27` SecurityAccess per ISO 14229-1:2026) | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-001`; AUTOSAR R24-11 Communication Management | `ITP-NV-007`, `STP-NV-008` |
| `REQ-NV-DIA-001` | Diagnostics (UDS / DoIP / DTC / DID / RID) | `ECU-AD-NV` shall expose UDS over DoIP (ISO 13400) and CAN FD (ISO 14229-3), DID read for radiometric status/dead-pixel map version/NUC state, DTC storage and clear, and signed calibration routine `0x31` | P1 | `REQ-AD-DIA-001`; ISO 14229-1:2026; `UC-AD-NV-004` | `ITP-NV-008` |
| `REQ-NV-DIA-002` | Diagnostics (UDS / DoIP / DTC / DID / RID) | Bolometer dead-pixel cluster, shutter stall, NUC checksum, E2E counter, capture-timestamp skew and thermal cutoff shall set source-specific DTCs *(illustrative range `U1A1D`–`U1A2C`)* and the corresponding health DID bit *(assumption)* | ASIL-B *(illustrative)* / P1 | `REQ-AD-DIA-002`; `UC-AD-NV-004` | `ITP-NV-009`, `UTP-NV-003` |
| `REQ-NV-CFG-001` | Configuration / variant | Boot shall select exactly one certified parameter set for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` from a signed manifest; unknown or tampered manifest shall fail-silent the NV activation gate | ASIL-B *(illustrative)* / P1 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; `UC-AD-NV-003` | `ATP-NV-006`, `ITP-NV-010` |
| `REQ-NV-CFG-002` | Configuration / variant | When the LWIR module is not fitted, the variant manifest shall suppress `ThermalVruObjectList` publication and assert `NV_NOT_INSTALLED` without raising a spurious fault | QM / P2 | `REQ-AD-CFG-002`; `UC-AD-NV-003` | `ITP-NV-010` |
| `REQ-NV-IF-001` | Interface | Ingress shall consume hardware timestamped LWIR frames over 1000BASE-T1 from `ZCU-FL` and publish generic object-level thermal detections plus ISO 23150-20-derived supportive health/calibration signals over `ara::com` DDS/SOME/IP | ASIL-B *(illustrative)* / P1 | ISO 23150-1/-2/-20:2026; AUTOSAR AP R24-11 SWS SensorInterfaces; `REQ-AD-IF-001` | `ITP-NV-001`, `ITP-NV-002` |
| `REQ-NV-IF-002` | Interface | `ECU-AD-NV` shall expose `ThermalVruObjectList` DDS topic and `NVHealth` SOME/IP service with explicit SI units, little-endian payload encoding, E2E/CRC and an explicit timeout/liveliness reaction owner for event-based diagnostics | ASIL-B *(illustrative)* / P1 | `REQ-AD-IF-004`, `REQ-AD-IF-006`; AUTOSAR FO R24-11 E2E | `ITP-NV-002`, `ITP-NV-005` |
| `REQ-NV-ENV-001` | Environmental / EMC / thermal / power | Hardware shall meet UN R10 EMC and ISO 16750-1:2023 mounting-location stresses; lens heater and bolometer stabilisation shall be e-fuse protected via `ECU-EN-EFUSE` without affecting the safety-island power branch | ASIL-B *(illustrative)* / P1 | `REQ-AD-ENV-001`; ISO 16750-1:2023; UN R10 | `STP-NV-006`, `STP-NV-009` |
| `REQ-NV-ENV-002` | Environmental / EMC / thermal / power | Crank dip shall shed the lens heater and non-safety enhancement first; condensation and icing detection shall drive heater request and confidence downgrade rather than silent omission | ASIL-B *(illustrative)* / P2 | `REQ-AD-ENV-002`; ISO 21448:2022 trigger conditions | `STP-NV-006`, `ATP-NV-005` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 / ISO 21448 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / SOTIF work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-NV-001` Domain intent | D3 thermal night vision supplies non-primary VRU detection and glare resilience as advisory sensor input; no actuation authority | SYS.1 context | Stakeholder requirements, SOTIF ODD and trigger-condition definition | `ATP-NV-001` | Vehicle-level acceptance of night-time VRU advisory and regulatory scope | `ECU-AD-NV` |
| `SYS.1` | `SYS1-NV-001` Vehicle / system requirements | Safety Goal `SG-AD-NV-001` (ASIL-B *(illustrative)*), advisory-only constraint, SOTIF thermal-crossover and lens-contamination conditions, fault-to-degradation envelope | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger conditions and scenario catalogue | `ATP-NV-002` | Night-driving proving-ground and scenario-catalogue acceptance incl. glare and animal scenarios | `ECU-AD-NV`, `ECU-AD-SF` |
| `HAZ` | `HAZ-NV-001` Hazard and trigger-condition analysis | Erroneous omission of a pedestrian in thermal crossover, false-positive animal advisory and undetected bolometer drift; ISO 21448:2022 functional-insufficiency classification distinct from ISO 26262 faults | SYS.1 / SOTIF | HARA, FMEA/FTA, SOTIF trigger and known-unknown hazard catalogue | `ATP-NV-004`, `ATP-NV-005` | Scenario-based SOTIF validation per ISO 34505:2025 and fault-injection hazard coverage | `ECU-AD-NV` |
| `SYS.2` | `SYS2-NV-001` System allocation and TSR | Allocate LWIR termination/timestamping to `ZCU-FL` (G2), bolometer/ISP/VRU partitions to `HPC-ADAS` (G3), supplier SEooC boundary (G5), health aggregation to `ECU-AD-DC`; `TSR-NV-001` | SYS.2 / SYS.3 | TSR, system architectural design, FFI allocation | `STP-NV-001` | HIL fault injection of link loss, NUC stall, thermal cutoff and timebase loss | `ECU-AD-NV`, `ECU-AD-SF`, `ECU-AD-DC` |
| `HWE` | `HWE-NV-001` Hardware requirements | LWIR sensor interface, 1000BASE-T1 PHY, thermal inference SoC class, ECC memory, HSM, shutter/e-fuse actuator driver, independent health-report path | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms, SEooC assumption register | `STP-NV-002` | HW fault injection, EMC/power/thermal qualification, bolometer drift characterisation | `ECU-AD-NV`, `ZCU-FL` |
| `SWE.1` | `SWE1-NV-001` Software requirements / SSR | Generic ISO 23150 object semantics, ISO 23150-20 supportive health signals, capture-timestamp alignment, confidence gating, SOTIF trigger reactions, UDS `0x27`/`0x29` and signed calibration | SWE.1 | SSR, software requirements, SOTIF verification criteria | `ITP-NV-001` | Interface, safety-mechanism and capability-vector integration tests | `ECU-AD-NV`, all three SWCs |
| `SWE.2` | `SWE2-NV-001` Software architecture | Three isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME/IP with QM enhancement separated from ASIL-B health by FFI; G5 sensor SEooC wrapper | SWE.2 | Software architectural design | `ITP-NV-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-NV`, `ECU-AD-SF` |
| `SWE.3` | `SWE3-NV-001` Module / detailed design | NUC dead-pixel replacement, FPN correction, radiometric equalisation, capture-skew compensation, dual-threshold VRU confidence, bounded quarantine/recovery state machine | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-NV-001` | Module unit test with radiometric, stale-timestamp and fault-input vectors | All three SWCs |
| `SWE.4` | `SWE4-NV-001` Code-level design | Static bounded loops, explicit initialisation, finite dead-pixel table, CRC/counter guard before object publication, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-NV-002` | Static analysis, branch coverage *(assumption: 100 % ASIL-B safety guards)*, WCET measurement | All three SWCs |

### 4.1 Gate Declarations and Implements Directives

- `DOM-NV-001` — **Status**: Approved · `ATP-NV-001` **Implements**: `REQ-NV-FUN-001`, `REQ-NV-FUN-003`
- `SYS1-NV-001` — **Status**: Approved · **Implements**: `DOM-NV-001` · `ATP-NV-002` **Implements**: `REQ-NV-FUN-002`, `REQ-NV-SAF-001`
- `HAZ-NV-001` — **Status**: Approved · **Implements**: `SYS1-NV-001` · `ATP-NV-004`, `ATP-NV-005` **Implements**: `REQ-NV-SAF-001`, `REQ-NV-SAF-002`
- `SYS2-NV-001` — **Status**: Approved · **Implements**: `SYS1-NV-001`, `HAZ-NV-001` · `STP-NV-001` **Implements**: `SYS1-NV-001`, `HAZ-NV-001`
- `HWE-NV-001` — **Status**: Approved · **Implements**: `SYS2-NV-001` · `STP-NV-002` **Implements**: `SYS2-NV-001`, `HWE-NV-001`
- `SWE1-NV-001` — **Status**: Approved · **Implements**: `SYS2-NV-001` · `ITP-NV-001` **Implements**: `SWE1-NV-001`
- `SWE2-NV-001` — **Status**: Approved · **Implements**: `SWE1-NV-001` · `ITP-NV-002` **Implements**: `SWE1-NV-001`, `SWE2-NV-001`
- `SWE3-NV-001` — **Status**: Approved · **Implements**: `SWE2-NV-001` · `UTP-NV-001` **Implements**: `SWE2-NV-001`, `SWE3-NV-001`
- `SWE4-NV-001` — **Status**: Approved · **Implements**: `SWE3-NV-001` · `UTP-NV-002` **Implements**: `SWE3-NV-001`, `SWE4-NV-001`

### 4.2 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-NV-001`..`ATP-NV-006` | `DOM-NV-001`, `SYS1-NV-001`, `HAZ-NV-001` | `REQ-NV-FUN-*`, `REQ-NV-SAF-001`, `REQ-NV-SAF-002`, `REQ-NV-CFG-001` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-AD-NV-001..004` scenarios passed; SOTIF glare/thermal-crossover scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-NV-001`..`STP-NV-009` | `SYS2-NV-001`, `HWE-NV-001` | `SYS1-NV-001`, `HAZ-NV-001`, `SYS2-NV-001`, `HWE-NV-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, capture-timestamp, power/thermal and advisory-only interlock verified |
| Integration | `ITP-NV-001`..`ITP-NV-010` | `SWE1-NV-001`, `SWE2-NV-001` | `SWE1-NV-001`, `SWE2-NV-001` | `**Status**: Approved` on `SWE.2` | Generic ISO 23150 object mapping, ISO 23150-20 health signals, CRC/E2E/MACsec, UDS/DoIP and variant manifest verified |
| Unit | `UTP-NV-001`..`UTP-NV-003` | `SWE3-NV-001`, `SWE4-NV-001` | `SWE3-NV-001`, `SWE4-NV-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-B guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 100 ms cycle |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-NV-001`, `HWE-NV-001`, `REQ-NV-IF-001`, `REQ-NV-SAF-004`.

```mermaid
flowchart LR
  LWIR["LWIR microbolometer ZCU-FL sensor rim"] -->|"1000BASE-T1 raw frames and capture time"| ISP["SWC-NV-THERMAL-ISP"]
  CTRL["SWC-NV-BOLOMETER-CTRL"] -->|"Bias shutter NUC dead pixel map"| LWIR
  ISP --> VRU["SWC-NV-VRU-HEALTH"]
  GP["802.1AS gPTP and ECU-NW-TSYNC"] --> ISP
  HSM["HSM secure boot signed model and calibration"] --> VRU
  VRU -->|"ThermalVruObjectList and health DDS"| SF["ECU-AD-SF sensor fusion"]
  VRU -->|"NVHealth SOME-IP field"| DC["ECU-AD-DC mode and health"]
  SF --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  VRU -->|"Advisory only"| HMI["HPC-cockpit HMI highlight"]
  DIAG["DoIP and UDS diagnostic proxy"] --> VRU
  PWR["KL30 HPC feed and e-fuse heater branch"] --> CTRL
```

### 5.2 Power, Signal Path and Modality-Diversity Topology (SYS.2 / HWE)

Traces `REQ-NV-ENV-001`, `REQ-NV-SAF-003`, `REQ-NV-SAF-004`.

```mermaid
flowchart TD
  KL30["KL30 HPC-ADAS feed"] --> EF["ECU-EN-EFUSE bolometer and heater branch"]
  EF --> SENSOR["LWIR sensor and shutter heater"]
  EF -->|"Crank dip shed heater first"| SHED["Load shed advisory only"]
  ISOPWR["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND MRM path"]
  SENSOR -->|"1000BASE-T1 frames gPTP capture stamp"| ZCU["ZCU-FL link CRC"]
  ZCU -->|"TSN Qbv FRER MACsec"| NV["ECU-AD-NV HPC partition"]
  CAM["ECU-AD-CAM-F visible camera"] --> SF["ECU-AD-SF cross modality plausibility"]
  RAD["ECU-AD-FR radar"] --> SF
  NV -->|"ThermalVruObjectList generic ISO 23150"| SF
  SF --> ND{"Independent modality confirmation"}
  ND -->|"No thermal only"| ADV["Advisory HMI only never actuate"]
  ND -->|"Yes primary modality agrees"| REQ["Bounded motion request to island"]
  ISL --> REQ
  REQ --> ACT["D2 ESC EPS BBW"]
```

### 5.3 Nominal Thermal Cycle and SOTIF Fault-Injection Sequence (SYS.2 / SWE.2)

Traces `REQ-NV-FUN-002`, `REQ-NV-SAF-002`, `REQ-NV-DIA-002`.

```mermaid
sequenceDiagram
  participant LWIR as "ZCU-FL LWIR link"
  participant CTRL as "SWC-NV-BOLOMETER-CTRL"
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant SF as "ECU-AD-SF"
  participant DEM as "ECU-SY-DEM"
  CTRL->>LWIR: "Bias shutter NUC trigger and dead pixel map"
  LWIR->>ISP: "Frame with capture timestamp and link CRC"
  ISP->>ISP: "FPN correction bad pixel replace gPTP align"
  ISP->>VRU: "Radiometric frame and disturbance flags"
  VRU->>SF: "ThermalVruObjectList with confidence and uncertainty"
  Note over LWIR,DEM: "SOTIF fault injection: thermal crossover lens icing and NUC stall"
  LWIR-->>ISP: "Saturated frame with stale capture timestamp"
  ISP->>DEM: "Report U1A1D assumption timestamp and calibration DTC"
  ISP-->>VRU: "Confidence downgrade and external disturbance flag"
  VRU-->>SF: "Quarantine thermal source and DEGRADED_PERCEPTION"
  SF-->>VRU: "Keep visible and radar modalities for confirmation"
  VRU->>DEM: "Latch NV function disabled on shutter stall"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-NV-FUN-001`, `REQ-NV-SAF-001`, `REQ-NV-SAF-002`, `UC-AD-NV-003`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot NUC and calibration hash" as BOOT_CALIB
  state "NUC_SETTLE shutter correction running" as NUC_SETTLE
  state "ACTIVE_VRU thermal detections published" as ACTIVE_VRU
  state "DEGRADED_CONF downgraded confidence" as DEGRADED_CONF
  state "QUARANTINED source excluded" as QUARANTINED
  state "RECOVERY debounce pending" as RECOVERY
  state "NOT_INSTALLED variant without LWIR" as NOT_INSTALLED
  state "FAIL_SILENT advisory suppressed" as FAIL_SILENT
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> NOT_INSTALLED : "variant manifest has no LWIR"
  BOOT_CALIB --> FAIL_SILENT : "signature calibration or gPTP lock failed"
  BOOT_CALIB --> NUC_SETTLE : "self test pass and signed calibration valid"
  NUC_SETTLE --> ACTIVE_VRU : "NUC settled and dead pixel map applied"
  ACTIVE_VRU --> DEGRADED_CONF : "thermal crossover glare or lens icing"
  DEGRADED_CONF --> ACTIVE_VRU : "disturbance cleared"
  DEGRADED_CONF --> QUARANTINED : "NUC stall saturation or E2E fault"
  ACTIVE_VRU --> QUARANTINED : "dead pixel cluster or timestamp skew"
  QUARANTINED --> RECOVERY : "500 ms assumption healthy stream"
  RECOVERY --> ACTIVE_VRU : "debounce pass"
  RECOVERY --> QUARANTINED : "fault repeated"
  QUARANTINED --> FAIL_SILENT : "recovery timeout or thermal cutoff"
  FAIL_SILENT --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-NV-BOLOMETER-CTRL` — Bolometer & Shutter Control

**Responsibility:** Run the G5 supplier SEooC sensor front-end control loop: bolometer bias and thermoelectric stabilisation, periodic shutter non-uniformity correction, dead-pixel and flat-field map verification, lens-heater demand, and radiometric status reporting. ASIL-B *(illustrative)* health wrapper around QM sensor control; isolated by FFI from central inference.

#### 6.1.1 Block Architecture

Traces `REQ-NV-FUN-001`, `REQ-NV-ENV-002`, `SWE2-NV-001`.

```mermaid
flowchart LR
  CFG["Signed calibration and variant manifest"] --> MAP["DeadPixelAndFlatFieldMap"]
  SH["Shutter and bias command scheduler"] --> SEN["LWIR bolometer and TEC"]
  TMP["Thermal and condensation sensors"] --> SH
  SEN --> RAW["Raw 14 bit radiometric frames"]
  SEN --> NUC["Shutter NUC executor"]
  MAP --> NUC
  NUC --> STATUS["RadiometricStatus and HeaterDemand"]
  EF["ECU-EN-EFUSE heater gate"] --> SH
  STATUS --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-NV-SAF-002`, `REQ-NV-CFG-001`, `SWE3-NV-001`.

```mermaid
flowchart TD
  START["Periodic bolometer control 10 Hz assumption"] --> VER{"Calibration hash and map valid"}
  VER -- "No" --> FS["Inhibit NUC publish and set U1A1D"]
  VER -- "Yes" --> THERM{"Sensor temperature within assumption window"}
  THERM -- "No" --> HEAT["Request heater and derate confidence"]
  THERM -- "Yes" --> SHUT{"Shutter NUC due and feedback ok"}
  SHUT -- "No" --> STALL["Report shutter stall DTC"]
  SHUT -- "Yes" --> NUC["Capture shutter reference and refresh FPN map"]
  NUC --> DEAD{"Dead pixel cluster below threshold"}
  DEAD -- "No" --> FS
  DEAD -- "Yes" --> OK["Publish RadiometricStatus and HeaterDemand"]
  HEAT --> OK
  STALL --> FS
```

#### 6.1.3 Sequence Diagram

Traces `REQ-NV-FUN-001`, `REQ-NV-DIA-002`, `UTP-NV-001`.

```mermaid
sequenceDiagram
  participant HSM as "HSM and calibration store"
  participant CTRL as "SWC-NV-BOLOMETER-CTRL"
  participant SEN as "LWIR bolometer and shutter"
  participant EF as "ECU-EN-EFUSE"
  participant DEM as "ECU-SY-DEM"
  HSM->>CTRL: "Signed NUC and dead pixel map hash"
  CTRL->>CTRL: "Verify hash against variant manifest"
  CTRL->>SEN: "Bias TEC setpoint and shutter trigger"
  SEN-->>CTRL: "Shutter feedback and die temperature"
  EF-->>CTRL: "Heater supply availability"
  SEN-->>CTRL: "Dead pixel cluster above threshold"
  CTRL->>DEM: "Report U1A1D assumption NUC integrity DTC"
  CTRL-->>SEN: "Inhibit advisories and hold heater within budget"
```

#### 6.1.4 Source State Machine

Traces `REQ-NV-ENV-002`, `SWE3-NV-001`.

```mermaid
stateDiagram-v2
  state "UNINIT no calibration hash" as UNINIT
  state "CAL_OK map verified" as CAL_OK
  state "NUC_ACTIVE shutter running" as NUC_ACTIVE
  state "HEATER_DEMAND condensation mitigation" as HEATER_DEMAND
  state "DRIFT_WARN FPN drift detected" as DRIFT_WARN
  state "LOCKED_OUT NUC or map fault" as LOCKED_OUT
  [*] --> UNINIT
  UNINIT --> CAL_OK : "signed hash verified"
  UNINIT --> LOCKED_OUT : "tampered calibration"
  CAL_OK --> NUC_ACTIVE : "periodic NUC trigger"
  NUC_ACTIVE --> CAL_OK : "shutter reference accepted"
  NUC_ACTIVE --> LOCKED_OUT : "shutter stall"
  CAL_OK --> HEATER_DEMAND : "condensation or icing detected"
  HEATER_DEMAND --> CAL_OK : "lens clear and supply nominal"
  CAL_OK --> DRIFT_WARN : "FPN drift above limit"
  DRIFT_WARN --> NUC_ACTIVE : "recalibration requested"
  DRIFT_WARN --> LOCKED_OUT : "recalibration failed"
  LOCKED_OUT --> UNINIT : "authenticated service recovery"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed NUC/flat-field/dead-pixel calibration dataset, die and lens temperature, shutter end-stop feedback, e-fuse heater availability, KL30 supply status |
| Outputs | Bolometer bias/TEC/shutter commands, heater demand, `RadiometricStatus`, Dem events |
| Units / byte order | Temperature in degC, bias in V, frame depth 14 bit *(assumption)*; internal integer fixed-point, little-endian over 1000BASE-T1 link |
| Scheduling | 10 Hz bounded control runnable *(assumption)*, WCET *(assumption: <=2 ms)*, NUC burst *(assumption: <=40 ms)* on ASIL-B health resource group separate from QM inference |
| Calibration | Flat-field and dead-pixel maps signed and stored in A/B slots; writes require UDS `0x2E`/`0x31` with `0x29` Authentication or `0x27` SecurityAccess (ISO 14229-1:2026) |
| Failure modes | Shutter motor stall, bolometer dead-pixel cluster, TEC runaway, calibration hash mismatch, heater e-fuse trip, crank dip |
| DTC / UDS *(illustrative)* | `U1A1D` NV function disabled, `U1A1E` NUC integrity, `U1A1F` shutter stall, `U1A20` dead-pixel cluster, `U1A21` TEC thermal out of range; DID `0xF1C0` radiometric status via `0x22`; routine `0x31` NUC verify; clear `0x14` after authenticated session |

---

### 6.2 `SWC-NV-THERMAL-ISP` — Radiometric ISP & Time Alignment

**Responsibility:** Convert corrected LWIR frames into radiometrically consistent imagery and standardised object-level metadata: bad-pixel replacement, temporal noise reduction, automatic gain control, external-disturbance tagging (glare, rain, fog, condensation), hardware capture-timestamp alignment to the 802.1AS domain epoch, and CRC/E2E verification of the incoming ZCU link. ASIL-B *(illustrative)* for timestamp and integrity gating; QM for visual enhancement.

#### 6.2.1 Block Architecture

Traces `REQ-NV-PRF-002`, `REQ-NV-IF-001`, `REQ-NV-SAF-002`.

```mermaid
flowchart LR
  RX["ZCU-FL 1000BASE-T1 frame ingress"] --> CRC["Link CRC and E2E counter check"]
  CRC --> BP["Bad pixel replacement from signed map"]
  BP --> TNR["Temporal noise reduction and AGC"]
  TNR --> DIST["External disturbance classifier"]
  GP["802.1AS gPTP timebase"] --> ALIGN["Capture timestamp aligner"]
  CRC --> ALIGN
  DIST --> OUT["RadiometricFrame and DisturbanceFlags"]
  ALIGN --> OUT
  CRC -->|"Integrity fault"| QUAR["Frame quarantine"]
  QUAR --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-NV-PRF-001`, `REQ-NV-DIA-002`, `SWE3-NV-001`.

```mermaid
flowchart TD
  IN["Radiometric frame received"] --> CRC{"Link CRC and counter valid"}
  CRC -- "No" --> QUAR["Quarantine frame and Dem event"]
  CRC -- "Yes" --> TS{"Capture timestamp within skew budget assumption"}
  TS -- "No" --> QUAR
  TS -- "Yes" --> ALIGN["Compensate capture latency to gPTP epoch"]
  ALIGN --> SAT{"Radiometric saturation or thermal cutoff"}
  SAT -- "Yes" --> DIST["Set thermal crossover disturbance flag"]
  SAT -- "No" --> ENH["Apply bad pixel and temporal filtering"]
  DIST --> OUT["Publish downgraded frame and flags"]
  ENH --> OUT
  QUAR --> REC{"3 frames assumption healthy"}
  REC -- "Yes" --> IN
  REC -- "No" --> VETO["Notify VRU health quarantine"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-NV-PRF-002`, `REQ-NV-IF-002`, `UTP-NV-001`.

```mermaid
sequenceDiagram
  participant TSN as "ECU-NW-TSYNC gPTP grandmaster"
  participant ZCU as "ZCU-FL"
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant DEM as "ECU-SY-DEM"
  TSN->>ISP: "802.1AS timebase and holdover status"
  ZCU->>ISP: "LWIR frame capture timestamp CRC counter"
  ISP->>ISP: "Use capture time not arrival time"
  ISP->>VRU: "RadiometricFrame with DisturbanceFlags"
  ZCU-->>ISP: "Frame with E2E counter jump and stale timestamp"
  ISP->>DEM: "Report U1A22 assumption timestamp skew DTC"
  ISP-->>VRU: "Frame quarantined and degrade bit set"
  VRU->>DEM: "Latch 3 frame debounce quarantine"
```

#### 6.2.4 Frame Pipeline State Machine

Traces `REQ-NV-PRF-001`, `REQ-NV-SAF-002`.

```mermaid
stateDiagram-v2
  state "WAIT_FRAME link idle" as WAIT_FRAME
  state "VALIDATED CRC and counter ok" as VALIDATED
  state "ALIGNED capture time compensated" as ALIGNED
  state "DISTURBED glare fog or saturation" as DISTURBED
  state "HOLDOVER gPTP degraded" as HOLDOVER
  state "QUARANTINED integrity fault" as QUARANTINED
  [*] --> WAIT_FRAME
  WAIT_FRAME --> VALIDATED : "frame with valid CRC counter"
  WAIT_FRAME --> QUARANTINED : "CRC or counter fault"
  VALIDATED --> ALIGNED : "capture timestamp in skew budget"
  VALIDATED --> QUARANTINED : "stale timestamp"
  ALIGNED --> DISTURBED : "external disturbance detected"
  ALIGNED --> HOLDOVER : "gPTP holdover active"
  DISTURBED --> ALIGNED : "disturbance cleared"
  HOLDOVER --> ALIGNED : "timebase relocked"
  HOLDOVER --> QUARANTINED : "holdover expired"
  QUARANTINED --> WAIT_FRAME : "3 frame debounce assumption pass"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Corrected LWIR frames over 1000BASE-T1, hardware capture timestamp, gPTP timebase and holdover flag, signed bad-pixel map, variant FOV/range limits |
| Outputs | `RadiometricFrame`, `DisturbanceFlags`, `SensorPerformance` and `SensorExternalDisturbed` aligned with ISO 23150-20 semantics |
| Units / byte order | Radiometric counts 14 bit, time in microseconds, temperature in degC; big-endian network encoding for SOME/IP, SI units for DDS |
| Scheduling | Event-driven bounded queue *(assumption: 16 frames)* with periodic 100 ms *(assumption)* pipeline, WCET *(assumption: <=8 ms/frame)*, CRC/counter check on ASIL-B core |
| Calibration | Per-module capture-latency offset and rolling-shutter-like readout skew measured at end-of-line and stored in signed calibration DID; AVB +/-500 ns not used as skew budget |
| Failure modes | Link CRC/counter jump, stale capture timestamp, gPTP holdover expiry, radiometric saturation, lens icing, queue overrun |
| DTC / UDS *(illustrative)* | `U1A22` timestamp skew, `U1A23` frame CRC/counter, `U1A24` gPTP holdover timeout, `U1A25` external disturbance sustained; DID `0xF1C1` frame status via `0x22`; routine `0x31` capture-latency verify |

---

### 6.3 `SWC-NV-VRU-HEALTH` — Thermal VRU Inference & Health Supervision

**Responsibility:** Run dual-threshold pedestrian/animal VRU inference on radiometric frames, map detections onto generic ISO 23150 object-level semantics with confidence and uncertainty, manage SOTIF trigger conditions and source quarantine/recovery, and publish `ThermalVruObjectList`, `NVHealth` and Dem events. ASIL-B *(illustrative)* supervision around QM/NPU inference, separated by FFI.

#### 6.3.1 Block Architecture

Traces `REQ-NV-FUN-002`, `REQ-NV-SAF-001`, `REQ-NV-SAF-004`.

```mermaid
flowchart LR
  RAD["RadiometricFrame and DisturbanceFlags"] --> INF["ThermalVruInfer QM NPU"]
  SIG["Signed VRU model weights"] --> INF
  INF --> DUAL["DualThresholdConfidenceFilter"]
  DIST["DisturbanceFlags"] --> DUAL
  DUAL --> MAP["Generic ISO 23150 Object Level Mapper"]
  GP["SensorHealthInformationInterface semantics"] --> HLTH["HealthAndQuarantineManager"]
  MAP --> OBJ["ThermalVruObjectList DDS"]
  HLTH --> OBJ
  HLTH --> SVC["NVHealth SOME-IP service"]
  HLTH --> DEM["ECU-SY-DEM"]
  HLTH -->|"Advisory gate"| HMI["HMI advisory allow"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-NV-SAF-002`, `REQ-NV-SAF-004`, `SWE3-NV-001`.

```mermaid
flowchart TD
  IN["Filtered VRU candidate list"] --> H{"Sensor health valid and no sustained disturbance"}
  H -- "No" --> SUP["Suppress advisories and set DEGRADED_PERCEPTION"]
  H -- "Yes" --> C{"Dual threshold confidence pass"}
  C -- "No" --> DROP["Discard candidate and log low confidence rate"]
  C -- "Yes" --> MOD{"Independent modality confirmation available"}
  MOD -- "No" --> ADV["Publish thermal advisory only never actuate"]
  MOD -- "Yes" --> FUSE["Publish object to ECU-AD-SF for plausibility"]
  SUP --> Q{"500 ms assumption healthy stream"}
  Q -- "Yes" --> IN
  Q -- "No" --> DIS["NV_FUNCTION_DISABLED and fail silent"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-NV-IF-002`, `REQ-NV-DIA-002`, `UTP-NV-003`.

```mermaid
sequenceDiagram
  participant ISP as "SWC-NV-THERMAL-ISP"
  participant VRU as "SWC-NV-VRU-HEALTH"
  participant SF as "ECU-AD-SF"
  participant DC as "ECU-AD-DC"
  participant DEM as "ECU-SY-DEM"
  ISP->>VRU: "RadiometricFrame and DisturbanceFlags"
  VRU->>VRU: "Dual threshold inference and confidence gating"
  VRU->>SF: "ThermalVruObjectList generic ISO 23150 objects"
  VRU->>DC: "NVHealth and DEGRADED_PERCEPTION bit"
  Note over ISP,DEM: "Diagnostic sequence: signed calibration and model hash verification"
  DEM->>VRU: "UDS 0x29 Authentication and 0x31 routine"
  VRU->>VRU: "Verify model and calibration hash"
  VRU-->>DEM: "Routine result and U1A1D status availability"
```

#### 6.3.4 Health and Advisory State Machine

Traces `REQ-NV-FUN-003`, `REQ-NV-SAF-001`, `UC-AD-NV-001`.

```mermaid
stateDiagram-v2
  state "MODEL_VERIFY signed weights and calibration" as MODEL_VERIFY
  state "INFER_ACTIVE bounded VRU inference" as INFER_ACTIVE
  state "SOTIF_DOWNGRADE trigger condition active" as SOTIF_DOWNGRADE
  state "QUARANTINED source excluded" as QUARANTINED
  state "ADVISORY_SUPPRESSED fail silent" as ADVISORY_SUPPRESSED
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> MODEL_VERIFY
  MODEL_VERIFY --> ADVISORY_SUPPRESSED : "hash mismatch or tampered model"
  MODEL_VERIFY --> INFER_ACTIVE : "model and health nominal"
  INFER_ACTIVE --> SOTIF_DOWNGRADE : "thermal crossover glare fog or icing"
  SOTIF_DOWNGRADE --> INFER_ACTIVE : "trigger cleared and debounce pass"
  SOTIF_DOWNGRADE --> QUARANTINED : "sustained disturbance or low confidence rate"
  INFER_ACTIVE --> QUARANTINED : "health DID invalid"
  QUARANTINED --> INFER_ACTIVE : "500 ms assumption healthy stream"
  QUARANTINED --> ADVISORY_SUPPRESSED : "recovery timeout or thermal cutoff"
  ADVISORY_SUPPRESSED --> SERVICE : "authenticated diagnostic session"
  SERVICE --> MODEL_VERIFY : "signed A B slot committed"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `RadiometricFrame`, `DisturbanceFlags`, signed model weights, ISO 23150-20 health flags, `ECU-AD-SF` modality confirmation status |
| Outputs | `ThermalVruObjectList` DDS topic, `NVHealth` SOME/IP service, `DEGRADED_PERCEPTION` bit, Dem events, HMI advisory allow |
| Units / byte order | Object position in m, velocity in m/s, confidence 0..100 %, SI units, little-endian DDS payload, explicit gPTP timestamp epoch |
| Scheduling | 100 ms *(assumption)* inference cycle, WCET *(assumption: <=35 ms)* on NPU with ASIL-B supervisor watchdog; deadline miss >200 ms *(assumption)* → quarantine |
| Calibration | Model and calibration hash in signed A/B slots; SOTIF trigger thresholds calibrated with ISO 34505:2025 scenario set and restored via UDS `0x2E`/`0x31` |
| Failure modes | Model hash mismatch, thermal-crossover false negative, sustained glare/fog disturbance, low-confidence latch, deadline miss, NPU thermal derate |
| DTC / UDS *(illustrative)* | `U1A1D` NV function disabled, `U1A26` thermal crossover sustained, `U1A27` low confidence rate, `U1A28` inference deadline miss; read `0x19` `0x02`, DID `0xF1C2` health via `0x22`, routine `0x31` model verify; clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented Publication Guard

```c
/* SWE4-NV-001: ASIL-B guard before publishing a thermal VRU object.
   MISRA C:2025 / CERT C: bounded loops, no dynamic allocation, explicit init. */
#include <stdint.h>
#include <stdbool.h>

#define NV_MAX_OBJECTS 32U
#define NV_CONF_MIN_PCT 60U   /* (illustrative) dual-threshold low bound */

typedef struct {
    uint32_t capture_us;
    uint16_t confidence_pct;
    uint8_t  disturbance_mask;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
    uint8_t  health_valid;
} NvObjectGuard;

bool Nv_PublishGuard(const NvObjectGuard *obj, uint32_t now_us, uint32_t max_age_us)
{
    bool publish = false;
    uint32_t age_us = 0U;

    if (obj == NULL) {
        return false;
    }
    /* Explicit freshness check using capture time, never arrival time. */
    if (now_us >= obj->capture_us) {
        age_us = now_us - obj->capture_us;
    } else {
        return false; /* capture timestamp in future: reject */
    }
    if ((age_us <= max_age_us) &&
        (obj->crc_ok == 1U) && (obj->counter_ok == 1U) &&
        (obj->health_valid == 1U) &&
        (obj->disturbance_mask == 0U) &&
        (obj->confidence_pct >= NV_CONF_MIN_PCT)) {
        publish = true;
    }
    /* Never sets brake, steer or torque request; advisory only. */
    return publish;
}
```

---

## Reality Cross-Check

- The catalogue `ECU-AD-NV` entry is `WEB-B` provenance with `HPC-ADAS` host, thermal inference SoC, 1000BASE-T1 + DDS, ASIL-B, placement `HPC`. It is a **functional/virtual partition**, not evidence of a standalone metal ECU in every vehicle; low-cost variants omit LWIR entirely (`VAR-CEV-001` option).
- ISO 23150-1/-2/-11/-12/-13/-14/-15/-20:2026 has **no LWIR-specific part**; mapping thermal VRU outputs onto generic object-level interfaces plus ISO 23150-20 supportive health signals is an explicit *(assumption)* interface-control decision, not a standard-mandated binding. Raw 14-bit LWIR frames stay outside ISO 23150.
- ISO 21448:2022 (SOTIF) is essential here because the dominant night-vision hazards (thermal crossover, unusual VRU posture, lens condensation) are functional insufficiencies with **no E/E fault**; ISO 26262 ASIL-B alone does not close them. SOTIF validation must use scenario-based evaluation consistent with ISO 34505:2025 and an ODD/trigger-condition taxonomy aligned with ISO 34503:2023 when ADS consumes thermal input.
- Production L2+ night-vision practice is **fail-silent advisory** (ASIL-D braking remains with `ECU-AD-CA` / `ECU-CH-CA` and `ECU-CH-ESC` on the safety island). Any L3/L4 fail-operational claim depends on dual-compute diversity and OEM homologation under UN R157 Rev.1, not on adding an LWIR sensor.
- AUTOSAR AP is at best an SEooC; ASIL-B partition claims require documented assumptions of use, FFI evidence for shared NPU/DDR and ISO 26262-9:2018 coexistence/dependent-failure analysis. AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**, so event-based diagnostic topics need an explicit timeout/liveliness owner.
- Every ASIL, FTTI, cycle, latency, radiometric threshold, power, temperature and DTC figure above is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 (ed. 2 under development): https://www.iso.org/standard/93071.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026 (logical sensor-to-fusion interface and supportive health/calibration signals): https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; withdrawn ISO 23150:2023 catalogue status: https://www.iso.org/standard/83293.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SensorHealthInformationInterface`, `SWS_ADI_00005`, capability vectors): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf — accessed 2026-12-26; AP Platform Design (SEooC statement): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf — accessed 2026-12-26; FO E2E Protocol: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM framework): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 14229-1:2026 (`0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 DoIP, ISO 16750-1:2023, UN R10, UN R155, UN R156 01 series: https://www.iso.org/committee/5383636/x/catalogue/p/1/u/1/w/0/d/0 — accessed 2026-12-26; SOTIF vs functional-safety boundary: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of ISO 21448:2022 SOTIF trigger conditions / scenario quadrants and ISO 34503:2023 ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.drivingresearch.com/standards/iso-34503-2023 · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26; UN R157 Rev.1 L3 ALKS/MRM scope: https://www.edgepedia.org/unece-regulation-no-157 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).

