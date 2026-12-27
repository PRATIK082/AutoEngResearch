# ECU-AD-ODD ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-odd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-odd.md).

# ECU-AD-ODD — ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-ODD` · **Canonical name:** ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU · **Priority:** P0 · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) · [Missing ECU discovery](../audits/missing-ecu-discovery.md) §2–§3, §6 · [Coverage manifest](./COVERAGE_MANIFEST.md)

**Input provenance:** `DERIVED` ([missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7, §3 boundary rationale for `ECU-AD-ODD`, §6 calibration item 7), `WEB-A##` / `WEB-B##` ([D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §1.3, §2, §3, §4 G2/G6/G7/G8/G12), `USER-##` (153-ID canonical catalogue and [D3 domain spec](../domains/03-adas-autonomous-driving.md) `UC-AD-010`, `REQ-AD-SAF-005`/`008`/`009`), `DERIVED` (per-SWC V-cycle decomposition, ODD taxonomy instance, SOTIF trigger-condition catalogue and arbitration state machines in this dossier).

**Critical production-reality boundary:** `ECU-AD-ODD` is a **system-level supervisor vECU**, not a separate production metal ECU and not a second AD HPC. It is the missing regulatory evidence owner for ISO 21448:2022 + ISO 34503:2023 + UN R157 Rev.1 spanning [`ECU-AD-MAP`](./ecu-ad-map.md), [`ECU-AD-DMS`](./ecu-ad-dms.md), sensor health via [`ECU-AD-SF`](./ecu-ad-sf.md), mode arbitration via [`ECU-AD-CA`](./ecu-ad-ca.md) / [`ECU-AD-DC`](./ecu-ad-dc.md), and MRM execution through [`ECU-AD-CTRL`](./ecu-ad-ctrl.md) on `SAFETY-ISLAND`. Production L2+ domain controllers are ASIL-D **fail-silent without redundancy**; UN R157 Rev.1 type approval is an ALKS-specific ODD, not general L3/L4. All ASIL/SIL, FTTI, cycle, threshold, power and DTC figures not quoted from a cited primary source are *(illustrative)* or *(assumption)* pending OEM HARA, TARA, SOTIF, timing and homologation. Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-ODD` answers one system question that no single 153-entry ID owns: **is the current vehicle, driver, environment, map and sensor-performance combination still inside the approved ODD, and if not, who forces the transition demand, the AEBS/ADS arbitration and the minimum-risk manoeuvre (MRM)?** It implements an ISO 34503:2023 hierarchical ODD taxonomy instance, monitors ISO 21448:2022 SOTIF triggering conditions (functional insufficiencies with **no E/E fault**), aggregates driver-availability evidence from `ECU-AD-DMS` as *one* input to system-level fallback readiness, asserts the AEBS/ADS mutual-exclusion interlock under UN R152 Supplement 6, and initiates/supervises MRM without ever commanding brake, steer or torque actuators directly.

The three software components are `SWC-ODD-TAXONOMY-EVAL` (ISO 34503 ODD boundary evaluation), `SWC-ODD-SOTIF-TRIGMON` (ISO 21448 SOTIF trigger-condition and sufficiency monitor) and `SWC-ODD-ARBITR-MRM` (AEBS/ADS arbitration, driver-availability escalation and MRM supervision). The last-resort MRM envelope check is mirrored in the independent `SAFETY-ISLAND` supervisor (G1/G4) so that an HPC compute or ODD-vECU failure cannot disable the safe stop.

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | ODD / SOTIF Monitor & Minimum-Risk-Manoeuvre Supervisor vECU | [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7; §3 boundary rationale |
| Host | `HPC-ADAS` isolated ASIL-D/SIL-3 supervisor partition on [`hpc-adas.md`](./hpc-adas.md), with independent mirrored MRM-authority check on `SAFETY-ISLAND` (`SHARED`) | [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G3/G4 |
| SoC class | Supervisory partition on dual-diverse ADAS SoC class plus lockstep safety MCU on separate power/clock island *(illustrative generic class, not a new silicon BOM)* | [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 `ara::com` DDS/SOME-IP + SOME/IP-SD, `ara::adi::sensoritf` sensor health, `ara::log`/`ara::diag`, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5 to island, DoIP + UDS ISO 14229-1:2026 (`0x27` + `0x29`) | [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md); [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §2 |
| Safety target | SIL-3 / ASIL-D *(illustrative pending OEM HARA and UN R157 type approval)* for ODD-exit, SOTIF-trigger and MRM-initiation functions; ISO 26262-9:2018 clause 5.4.9 / Table 1 decomposition with `ECU-AD-CTRL` / `ECU-AD-CA`, **plus** ISO 21448:2022 SOTIF argument (ASIL/SIL is not a substitute for SOTIF) | ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022; UN R157 Rev.1 |
| Security target | CAL 3 *(assumption pending OEM TARA)*; signed ODD catalogue and signed SOTIF parameter set, UN R155 CSMS prerequisite for UN R157, UN R156 01 series (in force 2026-06-04) for ODD-catalogue updates | ISO/SAE 21434:2021; UN R155 [2025/5]; UN R156 01 series |
| Placement | `HPC` primary supervisor with `SHARED` independent island fallback mirror; governing gates **G3 + G4 + G1**, sensor and HMI boundaries at **G2 + G5** | [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) |
| Power / thermal | Independent KL30 island branch *(assumption)* 10 s hold-up; `HPC-ADAS` board *(illustrative)* 250 W peak / 45 W cruise, island 8 W peak / 3 W cruise; thermal derate sheds QM inference first, never island MRM or ODD-exit path | ISO 16750-1:2023; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 |
| Timing envelope | ODD taxonomy cycle *(assumption)* 10 ms, SOTIF trigger monitor *(assumption)* 20 ms, arbitration/MRM initiation *(assumption)* 10 ms, sensor-to-motion-request FTTI *(illustrative)* 100–150 ms with ASIL-D island sub-chain <20 ms *(illustrative)*; MRM earliest **10 s** after transition-demand start *(sourced: UN R157 00-series text, subject to applicable 01-series clause)*; MRM deceleration aim **<=4.0 m/s^2** *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3, §1.3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-ODD` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **Yes for the independent MRM mirror and interlock enforcement** | `ECU-AD-CTRL` / `ECU-AD-CA` on `SAFETY-ISLAND` own final envelope check, E2E Profile 5 CAN FD and independent safe stop; `ECU-AD-ODD` never writes to actuator drivers |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for `ECU-AD-ODD`; yes for rim capture | `ZCU-FL/FR/RL/RR` terminate GMSL2/FPD-Link, USS and corner radar and attach hardware capture timestamps consumed via ISO 23150-20 health |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | System-level ODD boundary evaluation, SOTIF trigger aggregation and AEBS/ADS arbitration run as a partitioned vECU on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes — defining gate for L3 supervision** | `SHARED` split between primary supervisor partition and `SAFETY-ISLAND` mirror; exact ASIL decomposition tuple pending OEM HARA and DFA |
| **G5** | Certified supplier black-box algorithm retained? | **Yes at map, DMS and sensor SEooC boundaries** | [`ECU-AD-MAP`](./ecu-ad-map.md), [`ECU-AD-DMS`](./ecu-ad-dms.md) and sensor front-ends remain SEooC behind documented assumptions of use and ISO 23150 logical interfaces; DMS alone is **never** the ASIL-D fallback proof (G12) |

### 1.2 Variant Applicability

| Variant | `ECU-AD-ODD` content | Homologation / gate implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | L2+ ODD/degradation flags only; MRM supervisor and AEBS/ADS interlock inhibited by signed variant manifest | G3 + G1; no ALKS or L3 claim |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Full UN R157 Rev.1 ALKS ODD taxonomy instance, SOTIF trigger catalogue, driver-availability escalation and MRM supervision | G3 + G4 + G1; UN R157 Rev.1 / UN R155 / UN R156 prerequisites; market-specific ODD bounds |
| `VAR-CVAN-001` *(assumption: commercial van)* | ALKS disabled; reduced-speed ODD and SOTIF monitor support L2+ fail-silent ADAS only | G3 + G1; load-aware SOTIF calibration *(assumption)* |

### 1.3 Supervisor Boundary vs Adjacent vECUs

| Neighbour | Owns | `ECU-AD-ODD` relationship |
|---|---|---|
| [`ECU-AD-ADS`](./ecu-ad-ads.md) | Dual-diverse perception/planning channels, diversity comparator and high-level ADS mode | `ECU-AD-ODD` consumes `DiversityVerdict` and `ODDStatus`, and is the **regulatory ODD/SOTIF/MRM arbitration owner**; boundary must be frozen in `SYS2-ODD-001` to avoid duplicate ODD logic |
| [`ECU-AD-MAP`](./ecu-ad-map.md) | Pose, HD map tile version, road attribute and map-staleness status | Supplies map attributes and tile age; `ECU-AD-ODD` decides whether staleness is an ODD-exit trigger (G8) |
| [`ECU-AD-DMS`](./ecu-ad-dms.md) | Driver gaze/head pose and attention score, typically QM/ASIL-B *(illustrative)* | One input to system-level fallback readiness; `ECU-AD-ODD` combines it with ADS health, environment and HMI acknowledgement (G12) |
| [`ECU-AD-CA`](./ecu-ad-ca.md) / [`ECU-AD-DC`](./ecu-ad-dc.md) | AEBS decision, ADAS mode arbitration, sensor health aggregation | `ECU-AD-ODD` emits `AdsActiveInterlock` for UN R152 Supp. 6 mutual exclusion and receives `SensorHealth` / `ModeStatus` |
| [`ECU-AD-CTRL`](./ecu-ad-ctrl.md) | `SAFETY-ISLAND` request firewall, independent envelope check, MRM actuator commands | `ECU-AD-ODD` issues `MRMRequest` and `TransitionDemand`; island executes and mirrors the safe-stop check |

---

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-ODD-001` | Planned motorway ODD boundary exit at a ramp with escalating transition demand | Driver, `ECU-AD-MAP`, `ECU-AD-ADS`, `ECU-AD-DMS`, `ECU-AD-CTRL`, `ECU-BD-LCM` | UN R157 Rev.1 clause 5.4 transition demand; ISO 34503:2023 road/zone taxonomy; ISO 21448:2022 | ADS active inside approved motorway ODD, fallback readiness system-level confirmed | Early escalating transition demand; driver resumes before MRM timer expiry | Driver non-response → MRM earliest 10 s after demand start *(sourced: UN R157 00-series text)* via `ECU-AD-CTRL` |
| `UC-ODD-002` | SOTIF triggering condition with no E/E fault: glare, occlusion, adverse weather or stale HD map | `ECU-AD-SF`, `ECU-AD-MAP`, `ECU-AD-CAM-F`, `ECU-AD-LID`, `ECU-AD-DC` | ISO 21448:2022 functional insufficiencies; ISO 34505:2025 scenario evaluation; D3 G6/G8 | No DTC and no ISO 26262 fault; sensor health flags nominal | Trigger-condition classification, ODD restriction or demand before unsafe scenario develops | Trigger persists beyond calibrated debounce *(assumption)* → transition demand and MRM escalation |
| `UC-ODD-003` | Driver unavailability during ALKS with system-level fallback readiness aggregation | Driver, `ECU-AD-DMS`, HMI on `HPC-COCKPIT`, `ECU-AD-CTRL` | UN R157 Rev.1 driver availability; D3 G12 (DMS not a sole ASIL-D proof) | L3 active, DMS and HMI channels available | Fallback-ready user confirmed; transition demand delivered over redundant HMI channels | Availability lost or unacknowledged → transition demand → MRM → restart lock |
| `UC-ODD-004` | AEBS/ADS mode arbitration and mutual-exclusion interlock on activation and deactivation | `ECU-AD-CA`, `ECU-AD-RC`, `ECU-AD-DC`, `ECU-AD-CTRL` | UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.3 *(adopted June 2026, entry into force pending)* | ADS activation request while AEBS is armed | AEBS deactivated on ADS activation, no AEBS activation while ADS active, automatic AEBS reactivation on ADS deactivation | Interlock mismatch or stuck latch → ADS inhibit, AEBS restored by `ECU-AD-CA`, DTC and EDR reason code |
| `UC-ODD-005` | Severe supervisor fault, OTA ODD catalogue update, diagnostics and event recording | Tester, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-OTA`, `ECU-AD-DSSAD` companion | UN R156 01 series; UN R155; ISO 14229-1:2026 (`0x27` + `0x29`); UN R157 Rev.1 | Secure boot, signed ODD catalogue, gPTP lock | Signed ODD catalogue committed or rolled back; DID/DTC readout; EDR/DSSAD trigger on MRM | Catalogue hash or signature mismatch → golden slot rollback, ADS inhibited, MRM if active |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-ODD-FUN-001` | Functional | `ECU-AD-ODD` shall evaluate an ISO 34503:2023 hierarchical ODD taxonomy instance (scenery, environmental conditions, dynamic elements, operational constraints) at every supervision cycle and publish `ODDStatus` with the specific violated element | SIL-3 / ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-009`; `UC-ODD-001`; ISO 34503:2023 | `ATP-ODD-001`, `ITP-ODD-001` |
| `REQ-ODD-FUN-002` | Functional | `ECU-AD-ODD` shall monitor ISO 21448:2022 SOTIF triggering conditions and functional insufficiencies with no E/E fault, including glare, occlusion, adverse weather, unusual objects and map/localisation staleness, and issue ODD restriction or transition demand | SIL-3 / SOTIF *(illustrative)* / P0 | `REQ-AD-SAF-006`; `UC-ODD-002`; D3 G6/G8 | `ATP-ODD-002`, `ITP-ODD-002` |
| `REQ-ODD-FUN-003` | Functional | `ECU-AD-ODD` shall aggregate `ECU-AD-DMS` availability, `ECU-AD-ADS` health, HMI acknowledgement and environmental constraints into a system-level `FallbackReadiness` verdict and escalate to transition demand when readiness is lost | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-007`; `UC-ODD-003`; D3 G12 | `ATP-ODD-003`, `STP-ODD-003` |
| `REQ-ODD-FUN-004` | Functional | `ECU-AD-ODD` shall assert `AdsActiveInterlock` to `ECU-AD-CA` / `ECU-AD-DC` such that AEBS is deactivated on ADS activation, cannot activate while ADS is active, and automatically reactivates on ADS deactivation | ASIL-D *(illustrative)* / P0 | `UC-ODD-004`; UN R152 Supp. 6 draft paras 5.4.4.1–5.4.4.3; D3 G7 | `ATP-ODD-004`, `ITP-ODD-004` |
| `REQ-ODD-PRF-001` | Performance / timing | ODD taxonomy evaluation shall run at *(assumption)* 10 ms, SOTIF trigger monitor at *(assumption)* 20 ms, arbitration/MRM supervision at *(assumption)* 10 ms; sensor-to-motion-request FTTI shall be <=100–150 ms *(illustrative)* with ASIL-D island sub-chain <20 ms *(illustrative)* | ASIL-D *(illustrative)* / P1 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-ODD-002`, `ITP-ODD-005` |
| `REQ-ODD-PRF-002` | Performance / timing | On planned ODD exit or driver non-response, MRM shall start earliest **10 s** after transition-demand start *(sourced: UN R157 00-series text, subject to applicable 01-series clause)*; on severe supervisor failure, MRM shall start immediately without waiting for the timer | ASIL-D / SIL-3 *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4–5.5; UN R157 00-series text; `UC-ODD-001`, `UC-ODD-003` | `ATP-ODD-005`, `STP-ODD-004` |
| `REQ-ODD-PRF-003` | Performance / timing | SOTIF trigger-condition debounce shall be bounded to *(assumption)* 3 consecutive supervision cycles for transient disturbance and *(assumption)* 100 ms for map/localisation staleness; thermal derate shall shed QM inference first while preserving ODD-exit and island MRM paths | ASIL-D *(illustrative)* / P2 | ISO 21448:2022; ISO 16750-1:2023; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5 | `STP-ODD-006`, `UTP-ODD-002` |
| `REQ-ODD-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-ODD-001` *(illustrative)*: no unreasonable risk from omitted or delayed ODD-exit detection, SOTIF trigger misclassification, arbitration latch fault or MRM non-initiation; ASIL-D / SIL-3 *(illustrative)* with ISO 26262-9:2018 decomposition to `ECU-AD-CTRL` and defined minimum-risk safe state | ASIL-D / SIL-3 *(illustrative)* / P0 | `REQ-AD-SAF-005`; ISO 26262-3:2018; ISO 26262-9:2018 clause 5.4.9 / Table 1 | `ATP-ODD-006`, `STP-ODD-001` |
| `REQ-ODD-SAF-002` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF verification shall demonstrate that known and reasonably foreseeable unknown triggering conditions are detected or bounded by scenario-based evaluation per ISO 34505:2025; ISO 26262 ASIL assignment shall not be used as the SOTIF sufficiency proof | SOTIF / SIL-3 *(illustrative)* / P0 | ISO 21448:2022; ISO 34505:2025; D3 G6 | `ATP-ODD-002`, `ATP-ODD-007` |
| `REQ-ODD-SAF-003` | Safety (ISO 26262 / SOTIF) | MRM initiated by `ECU-AD-ODD` shall aim for deceleration demand **<=4.0 m/s^2**, activate hazard warning lights at MRM start, bring the vehicle to standstill in a target stop area, deactivate at standstill and permit reactivation only after a new engine start/run cycle *(all sourced: UN R157 Rev.1)* | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2, 5.5.4, 5.5.5; `UC-ODD-001` | `ATP-ODD-005`, `STP-ODD-004` |
| `REQ-ODD-SAF-004` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-D ODD/arbitration partitions and QM/NPU/map-decoder partitions, including dependent-failure analysis of shared GPU/NPU/DDR, timebase and KL30 feeds; a single supervisor partition failure shall fall back to the island MRM mirror | ASIL-D *(illustrative)* / P1 | ISO 26262-6:2018; ISO 26262-9:2018; D3 G3/G4/G9 | `STP-ODD-001`, `ITP-ODD-006` |
| `REQ-ODD-SAF-005` | Safety (ISO 26262 / SOTIF) | `ECU-AD-DMS` output shall be treated as one input only; a QM/ASIL-B *(illustrative)* DMS fault shall not become the sole cause of an undetected loss of fallback readiness — HMI acknowledgement, ADS health and system-level availability shall be cross-checked | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 driver availability; D3 G12; `UC-ODD-003` | `ATP-ODD-003`, `STP-ODD-003` |
| `REQ-ODD-SEC-001` | Security (ISO/SAE 21434 / UN R155) | ODD taxonomy catalogue, SOTIF parameter set and ODD geographic polygons shall be signed and verified by HSM secure boot before ADS activation; UN R155 CSMS compliance is a type-approval prerequisite for UN R157 | CAL 3 *(assumption)* / P0 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155; UN R157 Rev.1 | `STP-ODD-007`, `ITP-ODD-007` |
| `REQ-ODD-SEC-002` | Security (ISO/SAE 21434 / UN R155) | Safety-critical ODD/SOTIF streams shall be MACsec protected on the TSN backbone and E2E Profile 5 protected on CAN FD; authenticated diagnostic writes shall use `0x29` Authentication on DoIP/OTA paths with `0x27` SecurityAccess fallback only under a documented per-variant coexistence policy *(ISO 14229-1:2026)* | CAL 3 *(assumption)* / P1 | ISO 14229-1:2026; UN R156 01 series; AUTOSAR R24-11 | `ITP-ODD-008`, `STP-ODD-008` |
| `REQ-ODD-DIA-001` | Diagnostics (DTC/UDS/DID/RID) | `ECU-AD-ODD` shall expose UDS over DoIP (ISO 13400-2) and CAN FD (ISO 14229-3), read ODD catalogue version/hash, active ODD element vector, SOTIF trigger history and MRM reason via `0x22` DIDs, clear DTCs with `0x14` only after authenticated `0x29`/`0x27` session, and verify the signed ODD catalogue via `0x31` routine | P0 | `REQ-AD-DIA-001`, `REQ-AD-DIA-004`; ISO 14229-1:2026; `UC-ODD-005` | `ITP-ODD-009` |
| `REQ-ODD-DIA-002` | Diagnostics (DTC/UDS/DID/RID) | ODD boundary exit, sustained SOTIF trigger, stale map tile, interlock mismatch, driver-availability loss, supervisor deadline miss and MRM initiation shall set source-specific DTCs *(illustrative `U1A40`–`U1A4B`)* and trigger an [`ECU-SY-EDR`](./ecu-sy-edr.md) snapshot plus MRM reason code for the UN R157 Rev.1 DSSAD companion | ASIL-D *(illustrative)* / P0 | `REQ-AD-DIA-002`, `REQ-AD-DIA-004`; `UC-ODD-005` | `ITP-ODD-010`, `UTP-ODD-003` |
| `REQ-ODD-CFG-001` | Configuration / variant | Boot shall load exactly one signed ODD taxonomy instance and SOTIF parameter set matching the variant and market manifest; unknown, tampered, expired or out-of-market ODD manifest shall inhibit ADS activation | ASIL-D *(illustrative)* / P0 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; UN R157 Rev.1 ODD approval; UN R156 01 series | `ATP-ODD-008`, `ITP-ODD-011` |
| `REQ-ODD-CFG-002` | Configuration / variant | ODD catalogue and SOTIF threshold updates shall be delivered only through signed UN R156 01-series A/B slots with RXSWIN identification and rollback to the golden slot on verification failure | ASIL-D *(illustrative)* / P1 | UN R156 01 series; [`ECU-SY-OTA`](./ecu-sy-ota.md) interface; `UC-ODD-005` | `STP-ODD-009`, `ITP-ODD-011` |
| `REQ-ODD-IF-001` | Interface | `ECU-AD-ODD` shall consume ISO 23150-1/-2/-20 logical sensor and health services via `ara::com` DDS/SOME-IP and `ara::adi::sensoritf`, `ECU-AD-MAP` pose/road/tile-age attributes and `ECU-AD-DMS` availability, and publish `ODDStatus`, `SOTIFTriggerMask`, `FallbackReadiness`, `AdsActiveInterlock`, `TransitionDemand` and `MRMRequest` | ASIL-D *(illustrative)* / P0 | ISO 23150-1/-2/-20:2026; `REQ-AD-IF-004`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G5 | `ITP-ODD-001`, `ITP-ODD-004` |
| `REQ-ODD-IF-002` | Interface | `MRMRequest` shall be delivered only to `ECU-AD-CTRL` on `SAFETY-ISLAND` over E2E Profile 5 CAN FD with explicit byte order, units and timeout-reaction owner; `ECU-AD-ODD` shall have no direct brake, steer or torque actuator interface | ASIL-D *(illustrative)* / P0 | `REQ-AD-IF-001`, `REQ-AD-IF-006`; AUTOSAR FO E2E | `ITP-ODD-005`, `STP-ODD-001` |
| `REQ-ODD-IF-003` | Interface | IEEE 802.1AS gPTP shall supply the single timebase with grandmaster redundancy and BMCA supervision; 802.1Qbv gates and 802.1CB FRER shall protect ODD/SOTIF streams; every event-triggered topic shall have an explicit liveliness/timeout owner because E2E provides detection only | ASIL-D *(illustrative)* / P1 | `REQ-AD-IF-005`, `REQ-AD-IF-006`; AUTOSAR R24-11 TSN EXP; D3 G9 | `STP-ODD-002`, `ITP-ODD-008` |
| `REQ-ODD-ENV-001` | Environmental / EMC / power | Hardware partition shall meet UN R10 EMC and ISO 16750-1:2023 stresses; independent `SAFETY-ISLAND` KL30 branch shall survive a single `HPC-ADAS` power-feed fault with *(assumption)* 10 s hold-up so MRM remains available | ASIL-D *(illustrative)* / P0 | `REQ-AD-ENV-001`; ISO 16750-1:2023; D3 G1 | `STP-ODD-006`, `STP-ODD-010` |
| `REQ-ODD-ENV-002` | Environmental / EMC / power | Crank dip shall shed QM inference and sensor heaters via `ECU-EN-EFUSE` while protecting ODD taxonomy, SOTIF trigger monitor, island MRM path and signed-catalogue NvM | ASIL-D *(illustrative)* / P1 | `REQ-AD-ENV-002`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §8 | `STP-ODD-006`, `STP-ODD-010` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 / ISO 21448 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names at least one requirement or development artefact from the immediately preceding level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / SOTIF work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-ODD-001` Domain intent | D3 shall own a system-level ODD boundary and SOTIF trigger-condition supervisor with AEBS/ADS arbitration and MRM initiation; final actuation stays with D2/D1 via `SAFETY-ISLAND` | SYS.1 context | Stakeholder requirements, SOTIF ODD definition, UN R157 scope note | `ATP-ODD-001` | Vehicle-level acceptance of ODD scope, regulatory boundary and vECU ownership split vs `ECU-AD-ADS` | `ECU-AD-ODD` |
| `SYS.1` | `SYS1-ODD-001` Vehicle / system requirements | Safety Goal `SG-ODD-001` *(illustrative)*, UN R157 Rev.1 transition-demand/MRM behaviour, ISO 34503:2023 ODD taxonomy instance, ISO 21448:2022 trigger conditions, FTTI budget | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger-condition catalogue, ODD taxonomy | `ATP-ODD-002`, `ATP-ODD-005` | Proving-ground and ISO 34505:2025 scenario-catalogue acceptance incl. transition demand, MRM and restart lock | `ECU-AD-ODD`, `ECU-AD-ADS` |
| `HAZ` | `HAZ-ODD-001` Hazard, SOTIF and arbitration analysis | Erroneous ODD overrun, missed SOTIF trigger, common-cause map/DMS misclassification, AEBS/ADS interlock latch, delayed MRM initiation; separate ISO 26262 faults from ISO 21448 functional insufficiencies | SYS.1 / SOTIF | HARA, FMEA/FTA, DFA inputs, known-unknown SOTIF hazard catalogue | `ATP-ODD-006`, `ATP-ODD-007` | Scenario-based SOTIF validation and fault-injection hazard coverage | `ECU-AD-ODD`, `ECU-AD-DMS`, `ECU-AD-MAP` |
| `SYS.2` | `SYS2-ODD-001` System allocation and TSR | ODD/SOTIF/arbitration supervisor allocated to `HPC-ADAS` (G3/G4), independent MRM mirror on `SAFETY-ISLAND` (G1), sensor rim at `ZCU-*` (G2), SEooC boundaries (G5); `TSR-ODD-001` | SYS.2 / SYS.3 | TSR, system architectural design, ASIL decomposition tuple, FFI allocation | `STP-ODD-001` | HIL fault injection of ODD exit, SOTIF trigger, DMS loss, interlock fault, HPC power loss | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-AD-CA` |
| `HWE` | `HWE-ODD-001` Hardware requirements | ASIL-D supervisor resource group, lockstep island MCU, ECC memory, HSM signed-catalogue verification, independent power/clock/CAN FD, TSN PHYs, thermal sensors | HWE.1–HWE.3 | Hardware requirements, safety mechanisms, SEooC assumption register | `STP-ODD-002` | HW fault injection, EMC/power/thermal qualification, dependent-failure analysis | `ECU-AD-ODD`, `SAFETY-ISLAND` |
| `SWE.1` | `SWE1-ODD-001` Software requirements / SSR | ISO 34503 ODD elements, SOTIF trigger thresholds, `FallbackReadiness` composition, `AdsActiveInterlock`, transition-demand timer, MRM constraints, E2E timeouts, UDS `0x27`/`0x29` | SWE.1 | SSR, software requirements, SOTIF verification criteria | `ITP-ODD-001` | Interface, ODD semantics, trigger debounce, interlock and timeout-owner integration tests | `ECU-AD-ODD`, all three SWCs |
| `SWE.2` | `SWE2-ODD-001` Software architecture | Three ASIL-D/SIL-3 isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME-IP plus CP island bridge and hypervisor resource groups | SWE.2 | Software architectural design | `ITP-ODD-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-ODD`, `ECU-AD-CTRL` |
| `SWE.3` | `SWE3-ODD-001` Module / detailed design | ODD element evaluator, SOTIF trigger classifier with debounce, fallback-readiness aggregator, interlock state machine, transition-demand timer, MRM request guard, EDR reason encoder | SWE.3 (detail design) | Software detailed design, unit specification | `UTP-ODD-001` | Unit test with ODD boundary, trigger debounce, interlock and timer vectors | All three SWCs |
| `SWE.4` | `SWE4-ODD-001` Code-level design | Static allocation, bounded loops, explicit init, CRC/counter/freshness guard before `MRMRequest`, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-ODD-002` | Static analysis, branch coverage *(assumption: 100 % ASIL-D guards)*, WCET measurement | All three SWCs |

### 4.1 Gate Declarations and Implements Directives

- `DOM-ODD-001` — **Status**: Approved · `ATP-ODD-001` **Implements**: `REQ-ODD-FUN-001`, `REQ-ODD-FUN-004`
- `SYS1-ODD-001` — **Status**: Approved · **Implements**: `DOM-ODD-001` · `ATP-ODD-002`, `ATP-ODD-005` **Implements**: `REQ-ODD-SAF-002`, `REQ-ODD-SAF-003`
- `HAZ-ODD-001` — **Status**: Approved · **Implements**: `SYS1-ODD-001` · `ATP-ODD-006`, `ATP-ODD-007` **Implements**: `REQ-ODD-SAF-001`, `REQ-ODD-SAF-002`
- `SYS2-ODD-001` — **Status**: Approved · **Implements**: `SYS1-ODD-001`, `HAZ-ODD-001` · `STP-ODD-001` **Implements**: `SYS1-ODD-001`, `HAZ-ODD-001`
- `HWE-ODD-001` — **Status**: Approved · **Implements**: `SYS2-ODD-001` · `STP-ODD-002` **Implements**: `SYS2-ODD-001`, `HWE-ODD-001`
- `SWE1-ODD-001` — **Status**: Approved · **Implements**: `SYS2-ODD-001` · `ITP-ODD-001` **Implements**: `SWE1-ODD-001`
- `SWE2-ODD-001` — **Status**: Approved · **Implements**: `SWE1-ODD-001` · `ITP-ODD-002` **Implements**: `SWE1-ODD-001`, `SWE2-ODD-001`
- `SWE3-ODD-001` — **Status**: Approved · **Implements**: `SWE2-ODD-001` · `UTP-ODD-001` **Implements**: `SWE2-ODD-001`, `SWE3-ODD-001`
- `SWE4-ODD-001` — **Status**: Approved · **Implements**: `SWE3-ODD-001` · `UTP-ODD-002` **Implements**: `SWE3-ODD-001`, `SWE4-ODD-001`

### 4.2 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-ODD-001`..`ATP-ODD-008` | `DOM-ODD-001`, `SYS1-ODD-001`, `HAZ-ODD-001` | `REQ-ODD-FUN-*`, `REQ-ODD-SAF-001`, `REQ-ODD-SAF-002`, `REQ-ODD-SAF-003`, `REQ-ODD-CFG-001` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-ODD-001..005` scenarios passed; UN R157 Rev.1 transition-demand/MRM and ISO 34505:2025 SOTIF scenario set signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-ODD-001`..`STP-ODD-010` | `SYS2-ODD-001`, `HWE-ODD-001` | `SYS1-ODD-001`, `HAZ-ODD-001`, `SYS2-ODD-001`, `HWE-ODD-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, timebase, dual-power, thermal, UN R152 Supp. 6 interlock and UN R157 MRM envelope verified; no single-point fault disabling island MRM |
| Integration | `ITP-ODD-001`..`ITP-ODD-011` | `SWE1-ODD-001`, `SWE2-ODD-001` | `SWE1-ODD-001`, `SWE2-ODD-001` | `**Status**: Approved` on `SWE.2` | ISO 23150 sensor health, `ara::adi::sensoritf`, E2E/MACsec, interlock, UDS/DoIP, signed ODD catalogue and service discovery verified |
| Unit | `UTP-ODD-001`..`UTP-ODD-003` | `SWE3-ODD-001`, `SWE4-ODD-001` | `SWE3-ODD-001`, `SWE4-ODD-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-D guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 10 ms / 20 ms budgets |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-ODD-001`, `REQ-ODD-IF-001`, `REQ-ODD-IF-002`, `REQ-ODD-FUN-004`.

```mermaid
flowchart LR
  ZCU["ZCU-FL FR RL RR ISO 23150 sensor health and capture time"] --> TSN["TSN backbone gPTP Qbv FRER MACsec"]
  TSN --> TRIG["SWC-ODD-SOTIF-TRIGMON"]
  MAP["ECU-AD-MAP pose road class tile age"] --> EVAL["SWC-ODD-TAXONOMY-EVAL"]
  TSR["ECU-AD-TSR speed limit"] --> EVAL
  TRIG -->|"SOTIFTriggerMask"| EVAL
  EVAL -->|"ODDStatus"| ARB["SWC-ODD-ARBITR-MRM"]
  DMS["ECU-AD-DMS driver availability as one input"] --> ARB
  ADS["ECU-AD-ADS diversity verdict and mode"] --> ARB
  HMI["HPC-COCKPIT acknowledgement"] --> ARB
  ARB -->|"AdsActiveInterlock"| CA["ECU-AD-CA and ECU-AD-DC AEBS arbitration"]
  ARB -->|"TransitionDemand and MRMRequest"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW RED and D1 VCU"]
  ARB -->|"MRM reason and snapshot"| EDR["ECU-SY-EDR and UN R157 DSSAD companion"]
  HSM["HSM secure boot signed ODD catalogue"] --> EVAL
```

### 5.2 Redundancy Topology and Power/Signal Isolation (SYS.2 / HWE)

Traces `REQ-ODD-SAF-004`, `REQ-ODD-ENV-001`, `REQ-ODD-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 feed A primary HPC"] --> SUP["ODD SOTIF and arbitration supervisor"]
  KL2["KL30 feed B diverse compute"] --> DIV["ECU-AD-ADS diverse channel verdict"]
  KL3["Independent KL30 island branch with holdup"] --> ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  SUP --> ENF{"Independent ODD envelope and interlock check"}
  DIV --> ENF
  ENF -- "ODD valid and interlock consistent" --> REQ["Bounded ADS motion request via island firewall"]
  ENF -- "ODD invalid SOTIF trigger or supervisor fault" --> MRM["Transition demand and MRM initiation"]
  ISL --> MIR{"Mirrored MRM authority check"}
  MRM --> MIR
  MIR -- "Pass" --> STOP["Controlled standstill aim max 4.0 m/s2 hazard lights"]
  MIR -- "Island mismatch or power loss" --> SAFE["Fail silent MRM safe stop and restart lock"]
  EF["ECU-EN-EFUSE crank dip load shed"] --> KL1
  EF --> KL2
```

### 5.3 ODD Exit, SOTIF Trigger, Interlock and MRM Sequence (SYS.2 / SWE.2)

Traces `REQ-ODD-FUN-002`, `REQ-ODD-FUN-003`, `REQ-ODD-FUN-004`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`.

```mermaid
sequenceDiagram
  participant MAP as "ECU-AD-MAP and ECU-AD-SF"
  participant TRIG as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  participant DMS as "ECU-AD-DMS"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  MAP->>TRIG: "ISO 23150 sensor health pose road class and tile age"
  TRIG->>EVAL: "SOTIFTriggerMask with debounce status"
  EVAL->>ARB: "ODDStatus all elements within bounds"
  ARB->>CA: "AdsActiveInterlock assert AEBS deactivated"
  ARB->>DMS: "Query system level fallback readiness inputs"
  DMS-->>ARB: "Availability score as one input"
  Note over MAP,ISL: "Unplanned event: glare plus stale map tile no E/E fault"
  MAP-->>TRIG: "Trigger condition sustained beyond debounce"
  TRIG->>EVAL: "SOTIFTriggerMask set for map staleness and glare"
  EVAL->>ARB: "ODDStatus invalid with violated element vector"
  ARB->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  ARB->>ISL: "TransitionDemand then MRMRequest aim <=4.0 m/s2"
  ISL->>ISL: "Mirrored envelope check and E2E Profile 5 TX"
  ISL-->>ARB: "Standstill in target stop area hazard lights active"
  ARB->>ARB: "Restart lock and EDR reason code"
```

### 5.4 Operating Mode State Machine (SWE.3)

Traces `REQ-ODD-FUN-001`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`, `REQ-ODD-CFG-001`, `UC-ODD-001`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot signed ODD catalogue gPTP" as BOOT_CALIB
  state "L2_SUPERVISED fail silent ODD flags only" as L2_SUPERVISED
  state "ACTIVE_ODD ADS inside approved ODD" as ACTIVE_ODD
  state "ODD_APPROACH boundary horizon warning" as ODD_APPROACH
  state "TRANSITION_DEMAND escalating driver demand" as TRANSITION_DEMAND
  state "MRM_INITIATED controlled stop aim max 4.0 m/s2" as MRM_INITIATED
  state "SAFE_STOP standstill hazard lights EDR lock" as SAFE_STOP
  state "SUPERVISOR_FALLBACK island mirror takeover" as SUPERVISOR_FALLBACK
  state "INHIBITED ADS locked out diagnostic service" as INHIBITED
  [*] --> BOOT_CALIB
  BOOT_CALIB --> INHIBITED : "signature ODD hash gPTP or island check failed"
  BOOT_CALIB --> L2_SUPERVISED : "self test pass and manifest valid"
  L2_SUPERVISED --> ACTIVE_ODD : "ODD valid fallback readiness and ADS request"
  ACTIVE_ODD --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ACTIVE_ODD : "route returns inside ODD"
  ODD_APPROACH --> TRANSITION_DEMAND : "ODD boundary crossed"
  ACTIVE_ODD --> TRANSITION_DEMAND : "SOTIF trigger sustained or fallback readiness lost"
  TRANSITION_DEMAND --> ACTIVE_ODD : "driver resumed and ODD valid"
  TRANSITION_DEMAND --> MRM_INITIATED : "driver non response earliest 10 s sourced"
  ACTIVE_ODD --> MRM_INITIATED : "severe supervisor or interlock failure"
  ACTIVE_ODD --> SUPERVISOR_FALLBACK : "HPC supervisor partition fault"
  SUPERVISOR_FALLBACK --> SAFE_STOP : "island mirror safe stop reached"
  MRM_INITIATED --> SAFE_STOP : "standstill hazard lights and EDR reason"
  SAFE_STOP --> INHIBITED : "reactivation only after new engine start run cycle"
  INHIBITED --> BOOT_CALIB : "authenticated service and signed slot commit"
```

### 5.5 SOTIF Trigger-Condition Evidence and Validation Loop (ISO 21448:2022 / ISO 34505:2025)

Traces `REQ-ODD-SAF-002`, `STP-ODD-003`, `ATP-ODD-007`.

```mermaid
flowchart LR
  TAX["ISO 34503 ODD taxonomy instance"] --> SCEN["ISO 34505 scenario catalogue"]
  INS["Functional insufficiency hypothesis glare occlusion weather map staleness"] --> SCEN
  SCEN --> SIM["Scenario based simulation and HIL replay"]
  SIM --> TRIG["Calibrated trigger condition thresholds signed"]
  TRIG --> MON["SWC-ODD-SOTIF-TRIGMON runtime monitor"]
  MON --> LOG["Trigger history DID and EDR reason code"]
  LOG --> GAP["Residual risk and known unknown gap ledger"]
  GAP --> TAX
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-ODD-TAXONOMY-EVAL` — ISO 34503 ODD Taxonomy & Boundary Evaluator

**Responsibility:** Load the signed ODD taxonomy instance, evaluate scenery (road class, lane topology, junction, construction), environmental conditions (weather, illumination, surface), dynamic elements (traffic, vulnerable road users, speed differential) and operational constraints (speed, geofence, time-of-day, network/localisation integrity) against the current pose, map attributes and `SOTIFTriggerMask`; publish `ODDStatus` with the exact violated element vector. SIL-3 / ASIL-D *(illustrative)*; map and localisation providers remain G5 SEooC.

#### 6.1.1 Block Architecture

Traces `REQ-ODD-FUN-001`, `REQ-ODD-CFG-001`, `SWE2-ODD-001`.

```mermaid
flowchart LR
  CAT["Signed ISO 34503 ODD catalogue"] --> VER["Catalogue hash and market verifier"]
  VER --> ELEM["Hierarchical ODD element evaluator"]
  MAP["ECU-AD-MAP pose road and tile age"] --> ELEM
  TSR["ECU-AD-TSR speed limit"] --> ELEM
  TRIG["SWC-ODD-SOTIF-TRIGMON mask"] --> ELEM
  COMP["ECU-AD-CTRL localisation integrity"] --> ELEM
  ELEM --> MASK["ViolatedElementVector and ODDStatus"]
  ELEM -->|"Any element out of bounds"| ARB["SWC-ODD-ARBITR-MRM transition demand"]
  MASK --> ARB
```

#### 6.1.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-FUN-001`, `REQ-ODD-SAF-001`, `SWE3-ODD-001`.

```mermaid
flowchart TD
  IN["Periodic ODD evaluation 10 ms assumption"] --> SIG{"Signed catalogue hash and market valid"}
  SIG -- "No" --> FAIL["Fail safe: inhibit ADS and request transition demand"]
  SIG -- "Yes" --> FRESH{"Pose map tile and sensor age within budget"}
  FRESH -- "No" --> FAIL
  FRESH -- "Yes" --> ELEM{"All ISO 34503 elements within bounds"}
  ELEM -- "No" --> EXIT["Publish ViolatedElementVector and ODDInvalid"]
  ELEM -- "Yes" --> TRIG{"SOTIFTriggerMask clear"}
  TRIG -- "No" --> EXIT
  TRIG -- "Yes" --> OK["Publish ODDStatus valid and boundary horizon"]
  FAIL --> ARB["Escalate to SWC-ODD-ARBITR-MRM"]
  EXIT --> ARB
```

#### 6.1.3 Sequence Diagram

Traces `REQ-ODD-FUN-001`, `REQ-ODD-DIA-001`, `ITP-ODD-001`.

```mermaid
sequenceDiagram
  participant HSM as "HSM secure boot"
  participant CAT as "Signed ODD catalogue"
  participant MAP as "ECU-AD-MAP"
  participant TRIG as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  HSM->>EVAL: "Verified catalogue hash and market manifest"
  CAT->>EVAL: "ISO 34503 taxonomy attributes and bounds"
  MAP->>EVAL: "Pose road class geofence and tile age"
  TRIG->>EVAL: "SOTIFTriggerMask and sufficiency status"
  EVAL->>ARB: "ODDStatus valid with boundary horizon"
  MAP-->>EVAL: "Motorway exit ramp road class change"
  EVAL->>ARB: "ODDStatus invalid ViolatedElementVector road class"
  EVAL->>EVAL: "Report U1A41 boundary exit DTC"
```

#### 6.1.4 Boundary Validity State Machine

Traces `REQ-ODD-FUN-001`, `REQ-ODD-CFG-001`, `UC-ODD-001`.

```mermaid
stateDiagram-v2
  state "CAT_VERIFY signed catalogue hash valid" as CAT_VERIFY
  state "ODD_VALID all elements inside bounds" as ODD_VALID
  state "ODD_APPROACH boundary within horizon" as ODD_APPROACH
  state "ODD_RESTRICTED reduced ODD permitted" as ODD_RESTRICTED
  state "ODD_INVALID ADS not permitted" as ODD_INVALID
  [*] --> CAT_VERIFY
  CAT_VERIFY --> ODD_INVALID : "hash market or pose invalid"
  CAT_VERIFY --> ODD_VALID : "catalogue approved and elements nominal"
  ODD_VALID --> ODD_APPROACH : "boundary within calibration horizon"
  ODD_APPROACH --> ODD_VALID : "route returns inside ODD"
  ODD_APPROACH --> ODD_INVALID : "boundary crossed"
  ODD_VALID --> ODD_RESTRICTED : "environmental margin reduced"
  ODD_RESTRICTED --> ODD_VALID : "margin recovered"
  ODD_RESTRICTED --> ODD_INVALID : "margin lost or SOTIF trigger set"
  ODD_INVALID --> CAT_VERIFY : "new run cycle and authenticated service"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | Signed ISO 34503 ODD catalogue, `ECU-AD-MAP` pose/road/tile-age, `ECU-AD-TSR`, `SOTIFTriggerMask`, localisation integrity status |
| Outputs | `ODDStatus`, `ViolatedElementVector`, `BoundaryHorizon`, Dem events |
| Units / byte order | Speed m/s or km/h with explicit unit tag, geofence polygon WGS84 degrees, tile age ms, SI units; big-endian SOME/IP |
| Scheduling | *(assumption)* 10 ms cyclic evaluation, WCET *(assumption: <=3 ms)*, ASIL-D resource group isolated from QM map tile decoding |
| Calibration | ODD element bounds and boundary horizon per market type approval; map-staleness and localisation-insufficiency thresholds from ISO 21448:2022 / ISO 34505:2025 scenario evidence |
| Failure modes | Tampered ODD catalogue, stale map tile, GNSS spoofing, misclassified road class, out-of-market geofence, pose/tile timebase skew |
| DTC / UDS *(illustrative)* | `U1A40` ODD catalogue integrity, `U1A41` ODD boundary exit, `U1A42` map/localisation staleness; DID `0xF1E0` ODD status via `0x22`; routine `0x31` ODD catalogue verify |

---

### 6.2 `SWC-ODD-SOTIF-TRIGMON` — ISO 21448 SOTIF Trigger-Condition & Insufficiency Monitor

**Responsibility:** Detect and classify triggering conditions and functional insufficiencies that produce hazardous behaviour **without an E/E fault**: glare, low reflectivity, occlusion, adverse weather, unusual road users/objects, sensor blind zones, cross-modality disagreement and map/localisation sufficiency loss. Aggregate ISO 23150-20 sensor health and capture-time plausibility, apply signed per-trigger debounce, and publish `SOTIFTriggerMask` plus a sufficiency margin to `SWC-ODD-TAXONOMY-EVAL`. SIL-3 / SOTIF *(illustrative)* — this is a **SOTIF control**, not an ASIL substitution.

#### 6.2.1 Block Architecture

Traces `REQ-ODD-FUN-002`, `REQ-ODD-SAF-002`, `SWE2-ODD-001`.

```mermaid
flowchart LR
  SEN["ISO 23150-20 sensor health and disturbance flags"] --> CLF["Trigger condition classifier"]
  CAM["ECU-AD-CAM-F glare and illumination"] --> CLF
  LID["ECU-AD-LID weather and return quality"] --> CLF
  MAP["ECU-AD-MAP tile age and pose covariance"] --> CLF
  SF["ECU-AD-SF cross modality plausibility"] --> CLF
  PAR["Signed trigger thresholds and debounce"] --> DB["Debounce and margin estimator"]
  CLF --> DB
  DB -->|"Trigger mask"| EVAL["SWC-ODD-TAXONOMY-EVAL"]
  DB -->|"Sustained trigger"| ARB["SWC-ODD-ARBITR-MRM"]
  DB --> LOG["Trigger history DID and EDR reason"]
```

#### 6.2.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-SAF-002`, `REQ-ODD-PRF-003`, `SWE3-ODD-001`.

```mermaid
flowchart TD
  IN["Periodic SOTIF evaluation 20 ms assumption"] --> FRESH{"Sensor health E2E and timestamps fresh"}
  FRESH -- "No" --> ESC["Fail safe: set sufficiency invalid and demand ODD exit"]
  FRESH -- "Yes" --> COND{"Trigger condition indicator present"}
  COND -- "No" --> OK["Publish SOTIFTriggerMask clear and margin nominal"]
  COND -- "Yes" --> DEB{"Debounce count within calibrated bound"}
  DEB -- "No" --> OK
  DEB -- "Yes" --> SEV{"Severity requires immediate ODD exit"}
  SEV -- "Yes" --> NOW["Publish sustained trigger and immediate ODD exit"]
  SEV -- "No" --> REST["Publish ODD restriction and transition demand"]
  ESC --> ARB["Escalate to SWC-ODD-ARBITR-MRM"]
  NOW --> ARB
  REST --> ARB
```

#### 6.2.3 Sequence Diagram

Traces `REQ-ODD-FUN-002`, `REQ-ODD-DIA-002`, `UC-ODD-002`.

```mermaid
sequenceDiagram
  participant SEN as "ISO 23150-20 sensor health"
  participant MAP as "ECU-AD-MAP"
  participant SF as "ECU-AD-SF plausibility"
  participant MON as "SWC-ODD-SOTIF-TRIGMON"
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  SEN->>MON: "Camera glare and lidar return quality flags"
  MAP->>MON: "Tile age and pose covariance"
  SF->>MON: "Cross modality object set plausibility"
  MON->>MON: "Classify trigger and increment debounce"
  MON->>EVAL: "SOTIFTriggerMask clear transient disturbance"
  Note over SEN,ARB: "Adverse weather plus stale tile sustained beyond debounce"
  SEN-->>MON: "Sustained occlusion and low reflectivity flags"
  MAP-->>MON: "Tile age above calibrated bound"
  MON->>EVAL: "SOTIFTriggerMask set map staleness and occlusion"
  MON->>ARB: "Immediate ODD exit trigger and U1A43 DTC"
```

#### 6.2.4 Sufficiency State Machine

Traces `REQ-ODD-FUN-002`, `REQ-ODD-SAF-002`, `UC-ODD-002`.

```mermaid
stateDiagram-v2
  state "MONITOR nominal sufficiency margin" as MONITOR
  state "TRANSIENT single trigger below debounce" as TRANSIENT
  state "RESTRICTED reduced ODD margin" as RESTRICTED
  state "TRIGGERED sustained trigger ODD exit" as TRIGGERED
  state "INSUFFICIENT health or freshness invalid" as INSUFFICIENT
  state "RECOVERED trigger cleared and margin restored" as RECOVERED
  [*] --> MONITOR
  MONITOR --> TRANSIENT : "trigger indicator present"
  TRANSIENT --> MONITOR : "cleared before debounce limit"
  TRANSIENT --> RESTRICTED : "debounce reached reduced margin"
  RESTRICTED --> MONITOR : "disturbance cleared"
  RESTRICTED --> TRIGGERED : "severity increased or second modality affected"
  MONITOR --> INSUFFICIENT : "sensor health E2E or timestamp invalid"
  INSUFFICIENT --> TRIGGERED : "fail safe ODD exit escalation"
  TRIGGERED --> RECOVERED : "new run cycle and scenario evidence"
  RECOVERED --> MONITOR : "self test pass"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | ISO 23150-1/-2/-20 logical sensor and health services, `ara::adi::sensoritf` flags, weather/illumination estimates, `ECU-AD-MAP` tile age and pose covariance, `ECU-AD-SF` plausibility |
| Outputs | `SOTIFTriggerMask`, `SufficiencyMargin`, trigger history for DID and EDR/DSSAD companion, Dem events |
| Units / byte order | Tile age ms, illuminance lux *(assumption)*, pose covariance m^2, debounce count uint8; big-endian SOME/IP |
| Scheduling | *(assumption)* 20 ms cyclic evaluation, WCET *(assumption: <=5 ms)*, ASIL-D/SOTIF partition isolated from QM inference |
| Calibration | Per-trigger thresholds and debounce counts derived from ISO 34505:2025 scenario generation and ISO 21448:2022 known-unknown analysis; signed and versioned with the ODD catalogue |
| Failure modes | False positive trigger from benign glare, missed occlusion, cross-modality common-cause blind spot, stale `sensoritf` flag, unsigned threshold tampering |
| DTC / UDS *(illustrative)* | `U1A43` sustained SOTIF trigger, `U1A44` sensor health or freshness invalid, `U1A45` sufficiency margin below bound; DID `0xF1E1` trigger history via `0x22`; routine `0x31` trigger catalogue verify |

---

### 6.3 `SWC-ODD-ARBITR-MRM` — AEBS/ADS Arbitration, Driver-Availability Escalation & MRM Supervisor

**Responsibility:** Combine `ODDStatus`, `SOTIFTriggerMask`, `FallbackReadiness` inputs (`ECU-AD-DMS` as one input) and `ECU-AD-ADS` health; assert/release `AdsActiveInterlock` for UN R152 Supp. 6 mutual exclusion; run the transition-demand timer; issue `MRMRequest` to `ECU-AD-CTRL` on `SAFETY-ISLAND`; supervise standstill, hazard lamps, restart lock and EDR/DSSAD companion reason codes. ASIL-D *(illustrative)*; no direct actuator outputs.

#### 6.3.1 Block Architecture

Traces `REQ-ODD-FUN-003`, `REQ-ODD-FUN-004`, `REQ-ODD-SAF-003`, `REQ-ODD-IF-002`.

```mermaid
flowchart LR
  ODD["SWC-ODD-TAXONOMY-EVAL ODDStatus"] --> READY["SystemFallbackReadiness Arbiter"]
  TRIG["SWC-ODD-SOTIF-TRIGMON sustained trigger"] --> READY
  DMS["ECU-AD-DMS availability one input"] --> READY
  ADS["ECU-AD-ADS health and diversity verdict"] --> READY
  HMI["HPC-COCKPIT acknowledgement"] --> READY
  READY --> INT["AdsActiveInterlock Latch"]
  INT -->|"Interlock state"| CA["ECU-AD-CA and ECU-AD-DC"]
  READY --> TIMER["TransitionDemandTimer"]
  TIMER --> SEL["TargetStopArea and MRMReason"]
  MAP["ECU-AD-MAP stop area candidates"] --> SEL
  SEL -->|"MRMRequest aim <=4.0 m/s2"| ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ISL -->|"Standstill and hazard lamps"| LOCK["RestartLock and Event Recorder"]
  LOCK --> EDR["ECU-SY-EDR and UN R157 DSSAD companion"]
```

#### 6.3.2 Decision Flowchart (with explicit fail-safe branch)

Traces `REQ-ODD-FUN-004`, `REQ-ODD-PRF-002`, `REQ-ODD-SAF-003`, `UC-ODD-003`.

```mermaid
flowchart TD
  IN["Arbitration cycle 10 ms assumption"] --> INT{"Interlock state consistent with ADS active"}
  INT -- "No" --> FAIL["Fail safe: inhibit ADS restore AEBS via ECU-AD-CA"]
  INT -- "Yes" --> ODD{"ODD valid and no sustained SOTIF trigger"}
  ODD -- "No" --> TD["Issue TransitionDemand and release interlock on exit"]
  ODD -- "Yes" --> FB{"System fallback readiness proven"}
  FB -- "No" --> TD
  FB -- "Yes" --> OK["Assert AdsActiveInterlock and permit ADS"]
  TD --> SEV{"Severe supervisor or interlock failure"}
  SEV -- "Yes" --> NOW["Start MRM immediately without timer"]
  SEV -- "No" --> TMR{"Transition timer elapsed earliest 10 s sourced"}
  TMR -- "No" --> DRV{"Driver resumed and ODD valid"}
  DRV -- "Yes" --> OK
  DRV -- "No" --> TD
  TMR -- "Yes" --> NOW
  NOW --> CMD["Send MRMRequest to island aim <=4.0 m/s2 hazard lights"]
  FAIL --> DEM["Report U1A46 DTC and EDR reason"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-ODD-SAF-003`, `REQ-ODD-DIA-002`, `ATP-ODD-005`.

```mermaid
sequenceDiagram
  participant EVAL as "SWC-ODD-TAXONOMY-EVAL"
  participant MON as "SWC-ODD-SOTIF-TRIGMON"
  participant ARB as "SWC-ODD-ARBITR-MRM"
  participant CA as "ECU-AD-CA AEBS interlock"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant LCM as "ECU-BD-LCM"
  participant EDR as "ECU-SY-EDR and DSSAD companion"
  EVAL->>ARB: "ODDStatus invalid boundary exit"
  MON->>ARB: "SOTIFTriggerMask sustained"
  ARB->>CA: "AdsActiveInterlock release AEBS reactivated on ADS deactivation"
  ARB->>ARB: "Start transition demand timer earliest 10 s sourced"
  Note over ARB,ISL: "Severe interlock mismatch escalates immediately"
  ARB->>ISL: "MRMRequest aim <=4.0 m/s2 E2E Profile 5"
  ISL->>LCM: "Activate hazard warning lights at MRM start"
  ISL->>ISL: "Mirrored envelope check and independent safe stop"
  ISL-->>ARB: "Standstill in target stop area"
  ARB->>ARB: "Deactivate ADS inhibit move away set restart lock"
  ARB->>EDR: "MRM reason code snapshot and U1A1E U1A46 DTCs"
```

#### 6.3.4 Arbitration and MRM State Machine

Traces `REQ-ODD-FUN-004`, `REQ-ODD-SAF-003`, `UC-ODD-004`.

```mermaid
stateDiagram-v2
  state "IDLE no ADS active AEBS armed" as IDLE
  state "ADS_INTERLOCK AEBS deactivated ADS permitted" as ADS_INTERLOCK
  state "TRANSITION_WAIT demand timer running" as TRANSITION_WAIT
  state "MRM_ACTIVE deceleration hazard lights" as MRM_ACTIVE
  state "SAFE_STOP standstill EDR and restart lock" as SAFE_STOP
  state "ISLAND_FALLBACK mirrored safe stop" as ISLAND_FALLBACK
  state "INHIBITED ADS locked out AEBS restored" as INHIBITED
  [*] --> IDLE
  IDLE --> ADS_INTERLOCK : "ODD valid fallback readiness interlock asserted"
  ADS_INTERLOCK --> TRANSITION_WAIT : "ODD exit SOTIF trigger or driver unavailable"
  ADS_INTERLOCK --> MRM_ACTIVE : "severe supervisor or interlock failure"
  TRANSITION_WAIT --> ADS_INTERLOCK : "driver resumed and ODD valid"
  TRANSITION_WAIT --> MRM_ACTIVE : "timer elapsed earliest 10 s sourced"
  ADS_INTERLOCK --> ISLAND_FALLBACK : "HPC supervisor partition fault"
  ISLAND_FALLBACK --> SAFE_STOP : "island standstill reached"
  MRM_ACTIVE --> SAFE_STOP : "standstill hazard lights EDR reason"
  SAFE_STOP --> INHIBITED : "move away inhibited new run cycle required"
  INHIBITED --> IDLE : "new engine start run cycle and self test pass"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ODDStatus`, `ViolatedElementVector`, `SOTIFTriggerMask`, `ECU-AD-DMS` availability, `ECU-AD-ADS` health, `ECU-AD-MAP` stop-area candidates, HMI acknowledgement, `ECU-AD-CTRL` standstill/hazard status, run-cycle status |
| Outputs | `FallbackReadiness`, `AdsActiveInterlock`, `TransitionDemand`, `MRMRequest`, `MRMReasonCode`, restart-lock state, EDR/DSSAD companion trigger, Dem events |
| Units / byte order | Deceleration m/s^2, distance m, timers ms; E2E Profile 5 CAN FD to island with explicit byte order and units |
| Scheduling | *(assumption)* 10 ms arbitration/MRM supervision cycle, WCET *(assumption: <=4 ms)*; mirrored on island lockstep MCU |
| Calibration | Transition-demand timer per market UN R157 clause, <=4.0 m/s^2 aim *(sourced)*, stop-area policy, restart-lock polarity, interlock debounce *(assumption)* |
| Failure modes | Stuck interlock latch, timer overrun, unavailable stop area, island mismatch, hazard-lamp fault, EDR trigger failure, restart-lock bypass, DMS misclassification dominating readiness |
| DTC / UDS *(illustrative)* | `U1A1E` MRM triggered, `U1A46` AEBS/ADS interlock mismatch, `U1A47` transition timer fault, `U1A48` MRMRequest rejected by island, `U1A49` restart-lock integrity; `0x19` `0x02` read, DID `0xF1E2` MRM status via `0x22`, clear `0x14` only after authenticated `0x29`/`0x27` |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented ODD-Exit & MRM Guard

```c
/* SWE4-ODD-001: ASIL-D guard for ODD-exit transition demand and UN R157 MRM.
   MISRA C:2025 / CERT C: explicit init, bounded checks, no dynamic allocation. */
#include <stdint.h>
#include <stdbool.h>

#define ODD_MRM_DECEL_AIM_MAX_100 400U /* 4.00 m/s^2 x 100, sourced UN R157 Rev.1 */
#define ODD_TRANSITION_MIN_MS    10000U /* earliest 10 s, UN R157 00-series text */

typedef struct {
    uint32_t demand_elapsed_ms;
    uint16_t decel_cmd_100;
    uint8_t  odd_valid;
    uint8_t  sotif_trigger_active;
    uint8_t  severe_failure;
    uint8_t  interlock_ok;
    uint8_t  island_verdict_ok;
    uint8_t  crc_ok;
    uint8_t  counter_ok;
} OddMrmGuard;

bool Odd_AllowMrmRequest(const OddMrmGuard *g)
{
    bool allow = false;
    bool timer_ok = false;

    if (g == NULL) {
        return false;
    }
    /* Severe failure or sustained ODD violation bypasses full transition timer. */
    timer_ok = (g->severe_failure == 1U) ||
               (g->demand_elapsed_ms >= ODD_TRANSITION_MIN_MS);

    if (timer_ok &&
        (g->odd_valid == 0U || g->sotif_trigger_active == 1U ||
         g->severe_failure == 1U) &&
        (g->decel_cmd_100 <= ODD_MRM_DECEL_AIM_MAX_100) &&
        (g->interlock_ok == 1U) &&
        (g->island_verdict_ok == 1U) &&
        (g->crc_ok == 1U) && (g->counter_ok == 1U)) {
        allow = true;
    }
    return allow;
}
```

---

## 7. Diagnostics, DTC/UDS and Security Contract

| Aspect | Contract |
|---|---|
| Diagnostic transports | UDS ISO 14229-1:2026 over DoIP ISO 13400-2 (with optional TLS port 3496) and CAN FD ISO 14229-3; routed through [`ECU-SY-DCM`](./ecu-sy-dcm.md) / [`ECU-NW-DIAG`](./ecu-nw-diag.md); `ECU-D8-SOVD` is the separate SOVD endpoint role |
| `0x27` SecurityAccess vs `0x29` Authentication | `0x27` is OEM-defined seed/key SecurityAccess and dominates fielded ECUs; `0x29` Authentication (APCE certificate exchange / ACR challenge-response, introduced in ISO 14229-1:2020 and retained in ISO 14229-1:2026) supports mutual authentication and session keys for `0x84` SecuredDataTransmission. `ECU-AD-ODD` mandates `0x29` on DoIP/OTA ODD-catalogue write and `0x31` signed-catalogue verify, with per-variant `0x27` HMAC-SHA256 per-device fallback *(illustrative)* for legacy workshop tooling; unauthenticated `0x2E`/`0x31` returns NRC `0x34` |
| DIDs / RIDs | DID `0xF1E0` ODD status and violated element vector, `0xF1E1` SOTIF trigger history, `0xF1E2` MRM status and reason code via `0x22`; routine `0x31` signed ODD catalogue verify and trigger-catalogue integrity; `0x19` `0x02` DTC read, `0x14` clear only in authenticated extended session |
| DTC set *(illustrative)* | `U1A40` catalogue integrity, `U1A41` ODD boundary exit, `U1A42` map/localisation staleness, `U1A43` sustained SOTIF trigger, `U1A44` sensor health/freshness invalid, `U1A45` sufficiency margin low, `U1A46` AEBS/ADS interlock mismatch, `U1A47` transition timer fault, `U1A48` MRMRequest rejected, `U1A49` restart-lock integrity, `U1A1E` MRM triggered; all mapped to [`ECU-SY-DEM`](./ecu-sy-dem.md) with EDR reason codes |
| Event evidence | MRM reason, `ODDStatus`, `SOTIFTriggerMask`, transition-demand start and standstill confirmation feed [`ECU-SY-EDR`](./ecu-sy-edr.md) and the UN R157 Rev.1 clause 8 [`ECU-AD-DSSAD`](./ecu-ad-dssad.md) companion data elements under access control |
| Security and update | HSM-verified signed ODD catalogue and SOTIF parameters at boot; UN R155 [2025/5] CSMS prerequisite and UN R156 01 series (in force 2026-06-04) A/B signed update with RXSWIN and rollback; MACsec on TSN backbone; E2E Profile 5 to island with explicit timeout/liveliness owner (E2E detects only) |

---

## Reality Cross-Check

- **Discovery provenance and non-claims:** `ECU-AD-ODD` is `DERIVED`, [missing-ecu-discovery](../audits/missing-ecu-discovery.md) §2 rank 7 / §3 / §6 item 7, **not a separate production metal ECU** and not a duplicate of [`ECU-AD-ADS`](./ecu-ad-ads.md). It is the system-level supervisor vECU partitioning ODD boundary, SOTIF trigger-condition monitoring, AEBS/ADS arbitration, driver-availability escalation and MRM initiation across `HPC-ADAS` and `SAFETY-ISLAND`. No public production evidence in the cited corpus demonstrates an ISO 21448:2022 + ISO 34503:2023 + UN R157 Rev.1 full evidence chain as a single shipped product.
- **Production L2+ vs ALKS L3:** production L2+ domain controllers are ASIL-D **fail-silent without redundancy**; UN R157 Rev.1 is an ALKS-specific ODD (original 2021 scope motorway below 60 km/h; 01-series extension details and market-specific speed/road limits remain an open calibration item). All SIL-3 / ASIL-D and fail-operational partitioning claims here are architectural intent pending OEM HARA, SOTIF validation and type approval.
- **Sourced numeric anchors:** MRM deceleration aim **<=4.0 m/s^2**, hazard warning lights at MRM start, standstill in a target stop area, deactivation at standstill and reactivation only after a new engine start/run cycle are from UN R157 Rev.1; MRM earliest **10 s** after transition-demand start is from the 00-series text and must be reconciled with the applicable 01-series clause per market; UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.3 require AEBS deactivated while ADS is active and automatic reactivation on ADS deactivation *(adopted June 2026, entry into force pending)*.
- **SOTIF vs functional safety:** ISO 21448:2022 addresses absence of unreasonable risk from functional insufficiencies with no E/E fault and explicitly excludes faults covered by ISO 26262, cybersecurity threats and hazards directly caused by sensor technology; ISO 34503:2023 supplies the ODD taxonomy and ISO 34505:2025 the scenario evaluation basis. ASIL or SIL assignment does not substitute for scenario-based SOTIF validation.
- **Open calibration ledger (audit §6 item 7 and §6 item 12):** ODD boundary attributes, ISO 21448:2022 trigger-condition catalogue and debounce, ISO 34503:2023 taxonomy instance, AEBS/ADS arbitration interlock timing, driver-availability evidence (DMS is one input only, G12), MRM FTTI, SOTIF localisation-insufficiency thresholds and gPTP time-integrity skew budget require OEM evidence before any type-approval claim. All cycle times, debounce counts, FTTI, ASIL/SIL/CAL ratings, power/thermal budgets and DTC hex codes above not quoted from a primary source are *(illustrative)* or *(assumption)*.
- **Architectural dependencies:** AUTOSAR AP is an SEooC; ASIL-D/SIL-3 partition claims depend on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Table 1 decomposition tuples and dependent-failure analysis for shared GPU/NPU/DDR, timebase and KL30 feeds. AUTOSAR E2E protects periodic/semi-periodic data and provides detection only, so every event-triggered ODD/SOTIF topic has an explicit timeout/liveliness owner (G9).
- **Web retrieval note:** `>=2` `websearch` queries were issued on 2026-12-26 for ISO 21448 / ISO 34503 / UN R157 Rev.1 and returned HTTP 429 rate limiting; the mandated fallback was applied via `ctx_index` URL retrieval (AUTOSAR R26-11 release event and AUTOSAR AP SWS Diagnostics R25-11 successfully indexed) plus primary URL evidence already retrieved and recorded on 2026-12-26 in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §1.3, §2, §3, §4 and [missing ECU discovery](../audits/missing-ecu-discovery.md) §2–§3, §6.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- ISO 21448:2022 (SOTIF, Edition 1): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO/WD 21448 (Edition 2 development): https://www.iso.org/standard/93071.html — accessed 2026-12-26.
- ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26.
- UNECE UN Regulation No. 157 Rev.1 (01 series, transition demand, MRM aim <=4.0 m/s^2, hazard lights, standstill, restart lock, clause 8 DSSAD): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original 00-series text (earliest 10 s MRM start): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UNECE ALKS 2021 press release (motorway below 60 km/h original scope): https://unece.org/media/press/362551 — accessed 2026-12-26.
- UNECE UN R152 Supplement 6 to 02 series draft AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3 (ECE/TRANS/WP.29/2026/84): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R155 [2025/5] CSMS: https://unece.org/sites/default/files/2021-03/R155e.pdf — accessed 2026-12-26; UN R156 01 series SUMS: https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf — accessed 2026-12-26.
- ISO 26262-3:2018 (HARA / Safety Goals): https://www.iso.org/publication/PUB200262.html — accessed 2026-12-26; ISO 26262-9:2018 clause 5.4.9 / Table 1 (ASIL decomposition, coexistence and dependent failures): https://www.iso.org/standard/68391.html — accessed 2026-12-26; ISO/SAE 21434:2021 (TARA): https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- ISO 14229-1:2026 UDS Edition 4 (`0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/87962.html — accessed 2026-12-26; ISO 13400-2:2025 DoIP: https://www.iso.org/standard/87961.html — accessed 2026-12-26; ISO 23150-1/-2/-20:2026 logical sensor and health interfaces: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Sensor Interfaces and FO R24-11 E2E / TSN Features: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26; AUTOSAR AP SWS Diagnostics R25-11 (SOVD server, UDS `0x29` context): https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf — accessed 2026-12-26; AUTOSAR R26-11 release event (published 2026-12-01): https://www.autosar.org/news-events/release-event — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [Missing ECU discovery](../audits/missing-ecu-discovery.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md), [ECU-AD-ADS](./ecu-ad-ads.md), [ECU-AD-DMS](./ecu-ad-dms.md), [ECU-AD-MAP](./ecu-ad-map.md), [ECU-AD-CA](./ecu-ad-ca.md), [ECU-AD-CTRL](./ecu-ad-ctrl.md).

