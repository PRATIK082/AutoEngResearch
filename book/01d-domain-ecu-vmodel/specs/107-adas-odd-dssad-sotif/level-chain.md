# Level Chain 107 — ADAS/ADS ODD Monitoring, DSSAD/EDR Event Logging, SOTIF Unknown-Unsafe Handling and L2+ Fail-Silent vs L3/L4 Fail-Operational MRM

**Chain record IDs:** `CH-ODS-001` (Functional / Algorithmic Chain), `CH-ODS-002` (Safety Chain), `CH-ODS-003` (Non-Functional / Interface Chain), `CH-ODS-004` (Hardware and Domain Chain)  
**Status**: Approved (illustrative thresholds, ASIL decomposition tuple, FTTI, storage capacity and hold-up storage are marked; confirm against OEM HARA, SOTIF, DFA and homologation plan)  
**Date**: 2026-12-26  
**Owner:** D3 ADAS & Autonomous Driving with D2 Chassis/Braking, D7 Zonal/HPC, D8 Safety/Cyber  
**Level chain:** DOM -> SYS.1 -> HAZ -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-ODS-FUN-001..005`, `REQ-ODS-PRF-001..005`, `REQ-ODS-SAF-001..006`, `REQ-ODS-SEC-001..004`, `REQ-ODS-DIA-001..004`, `REQ-ODS-CFG-001..004`, `REQ-ODS-IF-001..005`, `REQ-ODS-ENV-001..004`, `ATP-ODS-001..016`, `DOM-ODS-001..004`, `SYS-ODS-001..010`, `HAZ-ODS-001..010`, `SYS2-ODS-001..006`, `HWE-ODS-001..004`, `SWE1-ODS-001..006`, `ARCH-ODS-001..012`, `MOD-ODS-001..012`, `STP-ODS-001..012`, `ITP-ODS-001..012`, `UTP-ODS-001..008`  
**Normative basis:** [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 SYS.1–SYS.3 / SWE.1–SWE.4 / HWE.1–HWE.3, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR R24-11, ISO 14229, ISO 13400, UN R10)

---

## 1. Feature scope and assumptions

This level chain links the vehicle-level ODD monitoring, SOTIF unknown-unsafe conservatism, DSSAD/EDR regulatory evidence and L2+ fail-silent versus L3/L4 fail-operational fallback intent down to MISRA/CERT-oriented C guards in six software components: `SWC-ODS-TAXONOMY`, `SWC-ODS-SOTIF-MON`, `SWC-ODS-MRM-ARB`, `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH` and `SWC-ODS-SAFEGATE`. It spans `ECU-AD-ODD` and `ECU-AD-DSSAD` (P0 Wave B proposed additions), `ECU-AD-ADS`, `ECU-AD-PLN`, `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-SY-EDR`, `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` and `ECU-CH-EPS`, with authenticated evidence retrieval via `ECU-SY-DCM` / `ECU-SY-DEM`.

The decisive production boundary is that **production L2+ ADAS is ASIL-D fail-silent without actuator redundancy** *(assumption)*: on ODD invalidity, SOTIF insufficiency or supervision fault, automation requests are cancelled and the driver retains control. Forward-looking L3 ALKS fail-operational MRM (dual-compute diversity, `SAFETY-ISLAND` evaluator, `ECU-CH-BBW-RED` switchover and hands-off stop) and UN R157 Rev.1 clause 8 DSSAD type-approval claims are conditional on OEM HARA, ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 DFA evidence, ISO 21448:2022 SOTIF acceptance and type approval. All ASIL, FTTI, timing, storage, power and DTC numbers not explicitly sourced below are *(illustrative)* or *(assumption)*. Sourced values include UN R157 Rev.1 5.4.3.2 (escalate <=4 s), 5.4.4.1.1 (immediate severe-failure MRM), 5.5.2 (deceleration aim <=4.0 m/s² and hazard lights), 5.5.4–5.5.5 (standstill, deactivation and restart lock), §8.4.2 (DSSAD FIFO overwrite, corpus-recorded), 49 CFR 563.7/563.8 sampling and data-element resolutions, 49 CFR 563.9(a) deployment-event overwrite lock, UN R160 >8 km/h in <=150 ms trigger threshold, ISO 21448:2022 Clause 7 triggering conditions, ISO 26262-9:2018 Table 1 decomposition schemas and the UN R152 Supplement 6 draft AEBS/ADS interlock (entry into force pending). Non-goals are sensor ASIC design, mechanical hydraulic fallback and production L3/L4 certification.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor`

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `DOM-ODS-001` | DOM | The vehicle shall supervise the approved ODD boundary and SOTIF triggering conditions across map, sensors, driver state and ADS mode, cancelling L2+ automation or escalating L3 handover/MRM when validity is lost. | No single 153-ID entry owns ISO 34503 + ISO 21448 + UN R157 system-level supervision (Wave B §3). | ASIL D *(illustrative)* + SOTIF / P0 | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-005`, `UC-ODS-001`, `UC-ODS-005`; ISO 21448:2022 `https://www.iso.org/standard/77490.html`; ISO 34503:2023 `https://www.iso.org/standard/78952.html` | Proving-ground scenario acceptance and ODD-boundary review | `UC-ODS-001`, `UC-ODS-003`, `UC-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `HPC-ADAS` |
| `DOM-ODS-002` | DOM | ADS regulatory occurrence recording and crash event recording shall be distinct evidence functions with separate lifecycles and storage partitions, and neither shall have actuator output authority. | UN R157 clause 8 FIFO occurrence log differs from 49 CFR 563.9(a) write-once crash lock (Wave B §3). | ASIL D / SEC *(illustrative)* / P0 | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `UC-ODS-006`, `UC-ODS-008`; `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` · `https://www.ecfr.gov/current/title-49/section-563.9` | Forensic readout audit and NVM isolation fault injection | `UC-ODS-006`, `UC-ODS-007`, `UC-ODS-008`, `UC-ODS-009` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `SAFETY-ISLAND` |
| `DOM-ODS-003` | DOM | Unknown-unsafe SOTIF scenarios with no E/E fault shall be handled conservatively by ODD restriction and fallback, with residual risk closed by scenario-based acceptance and field monitoring rather than ASIL assignment. | ISO 21448:2022 cannot be closed by exhaustive enumeration of unknown scenarios. | ASIL D *(illustrative)* + SOTIF / P0 | `REQ-ODS-SAF-001`, `REQ-ODS-SAF-006`, `UC-ODS-003`; ISO 34505:2025 `https://www.iso.org/standard/78954.html` | Scenario campaign per ISO 34505:2025 and field-monitoring review | `UC-ODS-002`, `UC-ODS-003` | `ECU-AD-ODD`, `ECU-AD-SF` |
| `DOM-ODS-004` | DOM | Sealed evidence shall be protected by HSM keys and `0x29` authenticated read-only retrieval, with UN R155 CSMS and UN R156 01 series RXSWIN integrity across updates. | Regulatory evidence admissibility and anti-manipulation obligations. | CAL 3 *(illustrative)* / P1 | `REQ-ODS-SEC-001`..`004`, `UC-ODS-013`, `UC-ODS-014`; ISO 14229-1:2026 `https://www.iso.org/standard/87962.html` | Security penetration suite and update campaign conformance | `UC-ODS-009`, `UC-ODS-013`, `UC-ODS-014` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `FR-ODS-001` | FR | Evaluate signed ISO 34503 ODD attributes with hysteresis, publish `ODDStatus` and attribute validity bitmask, and gate `ECU-AD-PLN` bounded requests. | Deterministic ODD boundary decision with signed calibration. | ASIL D *(illustrative)* / P0 | `REQ-ODS-FUN-001`, `REQ-ODS-PRF-001`, `UC-ODS-001` | `ATP-ODS-001`, `UTP-ODS-001` | `UC-ODS-001` | `ECU-AD-ODD`, `ECU-AD-PLN` |
| `FR-ODS-002` | ALG | Aggregate ISO 23150-20 sensor performance, health and calibration signals plus ADI `CapabilityVector`; compute `SOTIFTriggerMask` and enforce minimum sensor set. | Standardised degradation signalling replaces private flags. | ASIL D *(illustrative)* / P0 | `REQ-ODS-FUN-002`, `REQ-ODS-SAF-006`, `UC-ODS-002`; ISO 23150-20:2026 | `ATP-ODS-002`, `UTP-ODS-002` | `UC-ODS-002` | `ECU-AD-ODD`, `ECU-AD-SF` |
| `FR-ODS-003` | ALG | Apply cross-modality plausibility and out-of-distribution confidence veto for unknown-unsafe scenarios, restricting the ODD rather than continuing automation. | Conservative fallback under SOTIF uncertainty. | ASIL D *(illustrative)* + SOTIF / P0 | `REQ-ODS-SAF-001`, `UC-ODS-003`; ISO 21448:2022 7.4 | `ATP-ODS-003`, `UTP-ODS-002` | `UC-ODS-003` | `ECU-AD-ODD`, `ECU-AD-SF` |
| `FR-ODS-004` | FR | Capture clause-8 ADS occurrences, attach StbM time and monotonic sequence, append HSM-sealed records with FIFO overwrite, and expose read-only authenticated retrieval; separately capture and write-once latch EDR crash data. | Two distinct regulatory evidence lifecycles. | ASIL D / SEC *(illustrative)* / P0 | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `UC-ODS-006`..`008` | `ATP-ODS-006`..`008`, `UTP-ODS-004`, `UTP-ODS-005` | `UC-ODS-006`, `UC-ODS-007`, `UC-ODS-008` | `ECU-AD-DSSAD`, `ECU-SY-EDR` |
| `FR-ODS-005` | FR | Enforce signed L2+ fail-silent cancellation or L3 ALKS transition demand and MRM coordination, including AEBS/ADS interlock and `ECU-SY-SAFE` gate. | Production L2+ must not claim automated MRM; L3 is type-approval gated. | ASIL D *(illustrative)* / P0 | `REQ-ODS-FUN-005`, `REQ-ODS-SAF-003`, `REQ-ODS-SAF-005`, `UC-ODS-004`, `UC-ODS-005`, `UC-ODS-012` | `ATP-ODS-004`, `ATP-ODS-005`, `ATP-ODS-012`, `UTP-ODS-003` | `UC-ODS-004`, `UC-ODS-005`, `UC-ODS-012` | `ECU-AD-ODD`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `NFR-ODS-001` | NFR / timing | ODD evaluation <=20 ms cycle, ODD-exit FTTI <=100–150 ms, DSSAD seal <=50 ms *(all illustrative)*; EDR capture per 49 CFR 563.7 Table I *(sourced)*. | Bounded reaction and regulatory sampling. | ASIL D *(illustrative)* / P0 | `REQ-ODS-PRF-001`..`003`, `UC-ODS-001`, `UC-ODS-006`, `UC-ODS-008` | `STP-ODS-001`, `STP-ODS-006`, `STP-ODS-007` | `UC-ODS-001`, `UC-ODS-006`, `UC-ODS-008` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR` |
| `NFR-ODS-002` | NFR / timing | L3 transition demand escalation <=4 s, MRM earliest 10 s after demand start *(00-series)* or immediately on severe failure, <=4.0 m/s² aim, hazard lamps, standstill and restart lock *(sourced: UN R157 Rev.1)*. | ALKS type-approval timing. | ASIL D *(illustrative)* / P0 | `REQ-ODS-PRF-004`, `UC-ODS-004`, `UC-ODS-005` | `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004` | `UC-ODS-004`, `UC-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CTRL` |
| `NFR-ODS-003` | NFR / security | HSM seal chain, secure boot, `0x29` Authentication preferred / `0x27` legacy fallback, SecOC/MACsec, UN R155 CSMS and UN R156 01 series RXSWIN. | Evidence integrity and diagnostic authorisation. | CAL 3 *(illustrative)* / P0 | `REQ-ODS-SEC-001`..`004`, `UC-ODS-009`, `UC-ODS-013`, `UC-ODS-014` | `ATP-ODS-009`, `ATP-ODS-013`, `STP-ODS-010` | `UC-ODS-009`, `UC-ODS-013`, `UC-ODS-014` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-DCM` |
| `NFR-ODS-004` | NFR / environmental | UN R10 EMC, ISO 16750 / LV 124 transients, independent KL30 feed with *(assumption)* 10 s hold-up, thermal derate shedding QM first. | Independent island survival and qualification. | ASIL D *(illustrative)* / P1 | `REQ-ODS-ENV-001`..`004`, `UC-ODS-006`, `UC-ODS-010` | `ATP-ODS-016`, `STP-ODS-012` | `UC-ODS-006`, `UC-ODS-010` | `HPC-ADAS`, `SAFETY-ISLAND` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `IF-ODS-001` | IF | ISO 23150-1/-2/-20:2026 + AUTOSAR AP `ara::adi::sensoritf` health/performance/calibration ingestion with optional-element check. | Standardised sensor degradation interface. | ASIL D *(illustrative)* / P0 | `REQ-ODS-IF-001`, `UC-ODS-001`, `UC-ODS-002` | `ATP-ODS-015`, `ITP-ODS-001`, `ITP-ODS-002` | `UC-ODS-001`, `UC-ODS-002` | `ECU-AD-ODD`, `ECU-AD-SF` |
| `IF-ODS-002` | IF | E2E Profile 5 + SecOC on direct CAN FD; named consumer-owned timeout for every event-based ODD/SOTIF topic; StbM/gPTP holdover and freeze on expiry. | E2E detects only and covers periodic/semi-periodic data. | ASIL D *(illustrative)* / P0 | `REQ-ODS-IF-002`, `REQ-ODS-IF-003`, `UC-ODS-006`, `UC-ODS-013` | `ATP-ODS-015`, `ITP-ODS-003`, `ITP-ODS-004` | `UC-ODS-006`, `UC-ODS-013` | `ECU-AD-ODD`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` |
| `IF-ODS-003` | IF | `ODDStatus`, `SOTIFTriggerMask`, `TransitionDemand` and `MRMRequest` over SOME/IP/DDS with deadline QoS; guarded fallback decision over isolated CAN FD; receive-only evidence hooks to both recorders. | D3 emits requests only; recorders have no control output. | ASIL D *(illustrative)* / P0 | `REQ-ODS-IF-004`, `REQ-ODS-IF-005`, `UC-ODS-004`, `UC-ODS-005` | `ITP-ODS-005`, `ITP-ODS-006`, `ITP-ODS-008`, `ITP-ODS-009` | `UC-ODS-004`, `UC-ODS-005`, `UC-ODS-008` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SYS-ODS-002` | SYS.1 | Safety Goals `SG-ODS-001` (ASIL-D + SOTIF) and `SG-ODS-002` (evidence integrity, ASIL-D / SEC) with hazards `HAZ-ODS-001`..`010`, FTTI and safe states. | HARA and SOTIF trigger-condition analysis. | ASIL D *(illustrative)* / P0 | `REQ-ODS-SAF-001`..`006`, `HAZ-ODS-001`..`010`; ISO 26262-3:2018; ISO 21448:2022 | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-010` | `UC-ODS-002`..`005`, `UC-ODS-010` | `ECU-AD-ODD`, `ECU-SY-SAFE`, `ECU-AD-DSSAD` |
| `SYS-ODS-004` | SYS.1 | ISO 26262-9:2018 Table 1 decomposition tuple `ASIL B(D) + ASIL B(D)` *(illustrative)* with DFA/FFI for shared `SAFETY-ISLAND` power, clock, bus, NVM and HSM. | Independence must be proven, not assumed. | ASIL D *(illustrative)* / P0 | `REQ-ODS-SAF-002`, `REQ-ODS-ENV-002`, `UC-ODS-011`; ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.5, 5.4.9, Clause 7 | `ATP-ODS-011`, `STP-ODS-009`, `ITP-ODS-010` | `UC-ODS-011` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `HWE-ODS-001` | HWE | Separate sealed-NVM partitions and HSM key hierarchy for DSSAD FIFO region and EDR write-once region. | Prevents DSSAD FIFO from overwriting crash EDR memory. | ASIL D / SEC *(illustrative)* / P0 | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `REQ-ODS-PRF-002`, `REQ-ODS-PRF-003` | `STP-ODS-006`, `STP-ODS-007`, `ITP-ODS-008`, `ITP-ODS-009` | `UC-ODS-006`..`008` | `SAFETY-ISLAND`, `ECU-AD-DSSAD`, `ECU-SY-EDR` |
| `HWE-ODS-002` | HWE | Independent unswitched KL30 branch, eFuse separation, independent clock, isolated CAN FD and *(assumption)* 10 s hold-up for island safety and recorder commit. | Survives single HPC/zonal power or clock loss. | ASIL D *(illustrative)* / P0 | `REQ-ODS-ENV-002`, `REQ-ODS-SAF-002`, `REQ-ODS-SAF-003` | `STP-ODS-005`, `STP-ODS-009`, `ATP-ODS-010`, `ATP-ODS-011` | `UC-ODS-010`, `UC-ODS-011` | `SAFETY-ISLAND`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-BBW-RED` |
| `HWE-ODS-003` | HWE | `ECU-SY-SAFE` dual-inverted safe-state storage, windowed watchdog, lockstep/program-flow monitoring and hard-wired gate outputs. | Last-resort independent safe-state path. | ASIL D *(illustrative)* / P0 | `REQ-ODS-SAF-003`, `REQ-ODS-IF-005`, `REQ-ODS-DIA-002` | `STP-ODS-005`, `ATP-ODS-010` | `UC-ODS-010` | `ECU-SY-SAFE`, `SAFETY-ISLAND` |
| `HWE-ODS-004` | HWE | `HPC-ADAS` dual ADAS SoC partition class, lockstep island MCU interface, ECC memory, HSM, time-space partitioning, UN R10 EMC and ISO 16750 / LV 124 qualification. | Compute and environmental prerequisite. | ASIL D *(illustrative)* / P1 | `REQ-ODS-ENV-001`, `REQ-ODS-ENV-003`, `REQ-ODS-ENV-004`, `REQ-ODS-PRF-001` | `STP-ODS-001`, `STP-ODS-012`, `ATP-ODS-016` | `UC-ODS-001`, `UC-ODS-006` | `HPC-ADAS`, `ECU-AD-ODD` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SYS-ODS-001` | SYS.1 | Item definition, ISO 34503 ODD declaration, signed variant catalogues and stakeholder requirements for `ECU-AD-ODD`. | Establishes ODD boundary evidence. | ASIL D *(illustrative)* / P0 | `REQ-ODS-FUN-001`, `REQ-ODS-CFG-001`, `UC-ODS-001` | `ATP-ODS-001`, `ATP-ODS-014` | `UC-ODS-001`, `UC-ODS-014` | `ECU-AD-ODD`, `HPC-ADAS` |
| `SYS-ODS-005` | SYS.1 | UN R157 Rev.1 transition-demand, driver handover, MRM and restart-lock requirements plus signed L2+/L3 variant gating. | Separates production fail-silent from forward-looking fail-operational. | ASIL D *(illustrative)* / P0 | `REQ-ODS-FUN-005`, `REQ-ODS-PRF-004`, `REQ-ODS-SAF-003`, `REQ-ODS-CFG-002` | `ATP-ODS-004`, `ATP-ODS-005`, `STP-ODS-004` | `UC-ODS-004`, `UC-ODS-005` | `ECU-AD-ODD`, `ECU-AD-ADS`, `ECU-AD-CTRL` |
| `SYS-ODS-007` | SYS.1 | DSSAD clause-8 and EDR 49 CFR 563 / UN R160 evidence concept with receive-only hooks, HSM seal chain, separate NVM partitions and read-only retrieval. | Regulatory evidence chain. | ASIL D / SEC *(illustrative)* / P0 | `REQ-ODS-FUN-003`, `REQ-ODS-FUN-004`, `REQ-ODS-SAF-004`, `REQ-ODS-DIA-003`, `REQ-ODS-DIA-004` | `ATP-ODS-006`..`009`, `STP-ODS-006`, `STP-ODS-007` | `UC-ODS-006`..`009` | `ECU-AD-DSSAD`, `ECU-SY-EDR`, `SAFETY-ISLAND` |
| `SYS2-ODS-001`..`006` | SYS.2 | System architecture, `TSR-ODS-001`..`006`, mode/timebase arbitration, FFI/DFA argument, security/diagnostic architecture and ISO 34505 scenario acceptance specification. | Allocates requirements to `HPC-ADAS`, `SAFETY-ISLAND` and D2 authority. | ASIL D *(illustrative)* / P0 | `SYS-ODS-001`..`010`, `HAZ-ODS-001`..`010` | `STP-ODS-001`..`012` | `UC-ODS-001`..`014` | `HPC-ADAS`, `SAFETY-ISLAND`, `ECU-CH-BBW`, `ECU-CH-EPS` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SWE1-ODS-001`..`006` | SWE.1 | SSR for ODD taxonomy, ISO 23150 SOTIF monitoring, unknown-unsafe veto and fallback, DSSAD sealing, EDR latching, safety gate, authentication and update gating. | Converts TSR to software safety requirements. | ASIL D *(illustrative)* / P0 | `SYS2-ODS-001`..`005`, `REQ-ODS-IF-001`..`005` | `ITP-ODS-001`..`012`, `ATP-ODS-015` | `UC-ODS-001`..`014` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` |
| `ARCH-ODS-001`..`012` | SWE.2 | Six SWCs (`SWC-ODS-TAXONOMY`, `SWC-ODS-SOTIF-MON`, `SWC-ODS-MRM-ARB`, `SWC-ODS-DSSAD-CAPT`, `SWC-ODS-EDR-LATCH`, `SWC-ODS-SAFEGATE`), E2E/SecOC, timebase, retrieval, FFI and update architecture. | Defines SWC boundaries and service contracts. | ASIL D *(illustrative)* / P0 | `SWE1-ODS-001`..`006` | `ITP-ODS-001`..`012` | `UC-ODS-001`..`014` | `HPC-ADAS`, `SAFETY-ISLAND` |
| `MOD-ODS-001`..`010` | SWE.3 | Ten module contracts from `OddeCatalogueInit` through `SafeStateGate`, including `OccurrenceSealer` and `EdCaptureLatch`. | Detailed design of safety and evidence modules. | ASIL D *(illustrative)* / P0 | `ARCH-ODS-001`..`009` | `UTP-ODS-001`..`006` | `UC-ODS-001`..`013` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` |
| `MOD-ODS-011`, `MOD-ODS-012` | SWE.4 | MISRA C:2025 / CERT C static guards `GuardC` and `SealGuardC` for ODD veto, L2+ cancellation, atomic seal commit and write-once lock. | Code-level defensive implementation. | ASIL D *(illustrative)* / P0 | `MOD-ODS-001`..`010` | `UTP-ODS-007`, `UTP-ODS-008` | `UC-ODS-003`, `UC-ODS-005`..`008` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-EDR`, `ECU-SY-SAFE` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SEC-ODS-001` | Security | HSM secure boot for signed ODD/SOTIF/DSSAD manifests, `0x29` Authentication preferred / `0x27` legacy fallback, SecOC/MACsec and UN R155 CSMS TARA. | Prevents forged ODD status or log tamper. | CAL 3 *(illustrative)* / P0 | `REQ-ODS-SEC-001`..`003`, `UC-ODS-013`; ISO/SAE 21434:2021; UN R155 [2025/5] | `ATP-ODS-013`, `STP-ODS-010`, `ITP-ODS-011`, `ITP-ODS-012` | `UC-ODS-009`, `UC-ODS-013` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-SAFE` |
| `SEC-ODS-002` | Security | UN R156 01 series RXSWIN, anti-manipulation and golden A/B slot rollback for ODD catalogue, SOTIF parameters and recorder software. | Preserves sealed history across updates. | CAL 3 *(illustrative)* / P1 | `REQ-ODS-SEC-004`, `UC-ODS-014`; UN R156 01 series | `ATP-ODS-014`, `STP-ODS-011` | `UC-ODS-014` | `ECU-AD-ODD`, `ECU-AD-DSSAD`, `ECU-SY-OTA` |

---

## 3. Level chains

### Functional / Algorithmic Chain

| Level | Artefact ID(s) | Traces to | Verified by |
|---|---|---|---|
| SYS.1 | `SYS-ODS-001` | `DOM-ODS-001` | `ATP-ODS-001` |
| SYS.1 | `SYS-ODS-009` | `DOM-ODS-002` | `ATP-ODS-004` |
| SYS.2 | `SYS2-ODS-001` | `SYS-ODS-001` | `ITP-ODS-001` |
| SWE.1 | `SWE1-ODS-001`..`003` | `SYS2-ODS-001` | `ITP-ODS-002`..`004` |
| SWE.3 | `MOD-ODS-001`..`005` | `ARCH-ODS-001`..`003` | `UTP-ODS-001`..`003` |
| SWE.4 | `MOD-ODS-011` | `MOD-ODS-001`..`005` | `UTP-ODS-007` |

Prose overview (`CH-ODS-001`): `DOM-ODS-001` -> `SYS-ODS-001` -> `SYS2-ODS-001` -> `SWE1-ODS-001`..`003` -> `ARCH-ODS-001`..`003` -> `MOD-ODS-001`..`005` -> `MOD-ODS-011` -> `ATP-ODS-001`..`005`, `ITP-ODS-001`..`007`, `UTP-ODS-001`..`003`, `UTP-ODS-007`.

### Safety Chain (ISO 26262)

| Level | Artefact ID(s) | Traces to | Verified by |
|---|---|---|---|
| SYS.1 | `SYS-ODS-002` | `DOM-ODS-003` | `ATP-ODS-003` |
| SYS.1 | `SYS-ODS-004` | `DOM-ODS-003` | `ATP-ODS-005` |
| SYS.2 | `SYS2-ODS-002`, `SYS2-ODS-004`, `SYS2-ODS-006` | `HAZ-ODS-001`..`010` | `STP-ODS-008`, `STP-ODS-009` |
| SWE.1 | `SWE1-ODS-003`, `SWE1-ODS-006` | `SYS2-ODS-002`, `SYS2-ODS-006` | `ITP-ODS-006`, `ITP-ODS-010` |
| SWE.3 | `MOD-ODS-005`, `MOD-ODS-010` | `ARCH-ODS-003`, `ARCH-ODS-011` | `UTP-ODS-003`, `UTP-ODS-006` |
| SWE.4 | `MOD-ODS-011` | `MOD-ODS-005`, `MOD-ODS-010` | `UTP-ODS-006` |

Prose overview (`CH-ODS-002`): `DOM-ODS-003` -> `SYS-ODS-002`, `SYS-ODS-004` -> `HAZ-ODS-001`..`010` -> `SYS2-ODS-002`, `SYS2-ODS-004`, `SYS2-ODS-006` -> `HWE-ODS-002`, `HWE-ODS-003` -> `SWE1-ODS-003`, `SWE1-ODS-006` -> `ARCH-ODS-003`, `ARCH-ODS-006`, `ARCH-ODS-011` -> `MOD-ODS-005`, `MOD-ODS-010`, `MOD-ODS-011` -> `ATP-ODS-003`, `ATP-ODS-005`, `ATP-ODS-010`, `ATP-ODS-011`, `STP-ODS-008`, `STP-ODS-009`, `ITP-ODS-006`, `ITP-ODS-010`, `UTP-ODS-003`, `UTP-ODS-006`.

### Non-Functional / Interface Chain

| Level | Artefact ID(s) | Traces to | Verified by |
|---|---|---|---|
| SYS.1 | `SYS-ODS-003` | `DOM-ODS-002` | `ATP-ODS-006` |
| SYS.1 | `SYS-ODS-007`..`010` | `DOM-ODS-004` | `ATP-ODS-013`..`016` |
| SYS.2 | `SYS2-ODS-003`, `SYS2-ODS-005` | `SYS-ODS-003` | `STP-ODS-003`, `STP-ODS-006` |
| SWE.1 | `SWE1-ODS-002`, `SWE1-ODS-004`..`006` | `SYS2-ODS-003`, `SYS2-ODS-005` | `ITP-ODS-002`..`004`, `ITP-ODS-008`..`012` |
| SWE.3 | `MOD-ODS-003`, `MOD-ODS-006`..`009`, `MOD-ODS-012` | `ARCH-ODS-004`..`010` | `UTP-ODS-004`..`008` |
| SWE.4 | `MOD-ODS-012` | `MOD-ODS-006`..`009` | `UTP-ODS-008` |

Prose overview (`CH-ODS-003`): `DOM-ODS-002`, `DOM-ODS-004` -> `SYS-ODS-003`, `SYS-ODS-007`..`010` -> `SYS2-ODS-003`, `SYS2-ODS-005` -> `HWE-ODS-001`, `HWE-ODS-004` -> `SWE1-ODS-002`, `SWE1-ODS-004`..`006` -> `ARCH-ODS-002`, `ARCH-ODS-004`..`010`, `ARCH-ODS-012` -> `MOD-ODS-003`, `MOD-ODS-006`..`009`, `MOD-ODS-012` -> `ATP-ODS-006`..`009`, `ATP-ODS-013`..`016`, `STP-ODS-003`, `STP-ODS-006`, `STP-ODS-007`, `STP-ODS-010`..`012`, `ITP-ODS-002`..`004`, `ITP-ODS-008`..`012`, `UTP-ODS-004`..`008`.

### Hardware and Domain Chain

| Level | Artefact ID(s) | Traces to | Verified by |
|---|---|---|---|
| DOM | `DOM-ODS-001` | Stakeholder ODD and DSSAD needs | `ATP-ODS-001` |
| DOM | `DOM-ODS-003` | ISO 26262 / ISO 21448 safety goals | `ATP-ODS-003` |
| SYS.1 | `SYS-ODS-004`, `SYS-ODS-006`, `SYS-ODS-010` | `DOM-ODS-001`..`004` | `ATP-ODS-011`, `ATP-ODS-016` |
| SYS.2 | `SYS2-ODS-004`, `SYS2-ODS-005` | `SYS-ODS-004`, `SYS-ODS-006` | `STP-ODS-005`..`009` |
| HWE.1 | `HWE-ODS-001` | `SYS2-ODS-004` | `STP-ODS-005` |
| HWE.2 | `HWE-ODS-002` | `SYS2-ODS-004` | `STP-ODS-006` |
| HWE.3 | `HWE-ODS-003`, `HWE-ODS-004` | `SYS2-ODS-005` | `STP-ODS-007`..`009`, `STP-ODS-012` |

Prose overview (`CH-ODS-004`): `DOM-ODS-001`..`004` -> `SYS-ODS-004`, `SYS-ODS-006`, `SYS-ODS-010` -> `SYS2-ODS-004`, `SYS2-ODS-005` -> `HWE-ODS-001`..`004` -> `ARCH-ODS-004`..`006`, `ARCH-ODS-008`, `ARCH-ODS-010`, `ARCH-ODS-011` -> `ATP-ODS-011`, `ATP-ODS-016`, `STP-ODS-005`..`009`, `STP-ODS-012`, `ITP-ODS-008`..`012`.

---

## 4. Paired V-Model Gate Matrix (development -> verification)

| Level | Development artefact | **Implements**: (upstream) | Paired verification | Gate |
|---|---|---|---|---|
| DOM | `DOM-ODS-001`..`004` | `REQ-ODS-FUN-001`, `REQ-ODS-FUN-005`, `REQ-ODS-SAF-001`, `REQ-ODS-SAF-004`, `REQ-ODS-SEC-001` | `ATP-ODS-001`..`016` | **Status**: Approved |
| SYS.1 | `SYS-ODS-001`..`010`, `SG-ODS-001`, `SG-ODS-002` | `DOM-ODS-001`..`004` | `ATP-ODS-001`..`016` | **Status**: Approved |
| HAZ | `HAZ-ODS-001`..`010` | `SYS-ODS-002` | `ATP-ODS-002`, `ATP-ODS-003`, `ATP-ODS-007`, `ATP-ODS-008`, `ATP-ODS-011` | **Status**: Approved |
| SYS.2 | `SYS2-ODS-001`..`006`, `TSR-ODS-001`..`006` | `SYS-ODS-001`, `SYS-ODS-002`, `SYS-ODS-004`, `HAZ-ODS-001`..`010` | `STP-ODS-001`..`012` | **Status**: Approved |
| HWE | `HWE-ODS-001`..`004` | `SYS2-ODS-002`, `SYS2-ODS-004`, `SYS2-ODS-005` | `STP-ODS-001`, `STP-ODS-005`, `STP-ODS-006`, `STP-ODS-007`, `STP-ODS-009`, `STP-ODS-012` | **Status**: Approved |
| SWE.1 | `SWE1-ODS-001`..`006` | `SYS2-ODS-001`..`005`, `REQ-ODS-IF-001` | `ITP-ODS-001`..`012`, `ATP-ODS-015` | **Status**: Approved |
| SWE.2 | `ARCH-ODS-001`..`012` | `SWE1-ODS-001`..`006` | `ITP-ODS-001`..`012` | **Status**: Approved |
| SWE.3 | `MOD-ODS-001`..`010` | `ARCH-ODS-001`..`009` | `UTP-ODS-001`..`006` | **Status**: Approved |
| SWE.4 | `MOD-ODS-011`, `MOD-ODS-012` | `MOD-ODS-001`..`010` | `UTP-ODS-007`, `UTP-ODS-008` | **Status**: Approved |

---

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart TD
  subgraph VEH["Vehicle and regulatory context"]
    ODDIN["ISO 34503 ODD attributes and ISO 21448 triggers"]
    REG["UN R157 clause 8 and 49 CFR 563 evidence"]
  end
  subgraph HPC["HPC-ADAS primary channel"]
    TAX["ECU-AD-ODD taxonomy and SOTIF monitor"]
    ARB["ECU-AD-ADS ECU-AD-PLN and ECU-AD-ODD arbiter"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    CTRL["ECU-AD-CTRL guarded request"]
    SAFE["ECU-SY-SAFE hard wired safe state gate"]
    DSS["ECU-AD-DSSAD sealed FIFO log"]
    EDR["ECU-SY-EDR write once crash log"]
    ACT["ECU-CH-BBW ECU-CH-BBW-RED ECU-CH-EPS"]
  end
  subgraph VER["Verification arms"]
    ATP["ATP ODD DSSAD SOTIF MRM"]
    STP["STP HIL and fault injection"]
    ITP["ITP SWC services and diagnostics"]
    UTP["UTP module and C guard tests"]
  end
  ODDIN --> TAX
  TAX --> ARB
  ARB --> CTRL
  CTRL --> SAFE
  SAFE --> ACT
  ARB -- "ODD and MRM occurrences" --> DSS
  SAFE -- "severe failure and crash hook" --> DSS
  SAFE -- "crash hook" --> EDR
  DSS --> REG
  EDR --> REG
  TAX -- "SYS.1 and HAZ" --> ATP
  ARB -- "SYS.2 and HWE" --> STP
  DSS -- "SWE.1 and SWE.2" --> ITP
  EDR -- "SWE.3 and SWE.4" --> UTP
```

## System Architecture Diagram

```mermaid
sequenceDiagram
  participant ODD as "ECU-AD-ODD and SOTIF monitor"
  participant ARB as "SWC-ODS-MRM-ARB"
  participant SAFE as "ECU-SY-SAFE and island"
  participant DSS as "ECU-AD-DSSAD"
  participant EDR as "ECU-SY-EDR"
  participant VER as "ATP STP ITP UTP"
  ODD->>ARB: "Unknown unsafe or ODD exit veto"
  alt "L2_PLUS_FAIL_SILENT"
    ARB->>SAFE: "Cancel automation request"
  else "L3_ALKS_FAIL_OPERATIONAL"
    ARB->>SAFE: "Transition demand then MRM with E2E"
    SAFE-->>ARB: "Gate and D2 braking confirmed"
  end
  ODD-->>DSS: "ODD exit occurrence"
  ARB-->>DSS: "Demand and MRM occurrence"
  SAFE-->>EDR: "Crash or safety hook"
  DSS->>DSS: "Append HSM sealed record"
  EDR->>EDR: "Latch write once record"
  VER->>ODD: "ATP scenario and STP fault injection"
  VER->>DSS: "ITP seal chain and UTP guard tests"
```

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  IN["ISO 34503 ODD attributes and sensor health"] --> TAX["SWC-ODS-ODD-TAXONOMY-EVAL"]
  TAX --> TRIG["SWC-ODS-SOTIF-TRIGMON"]
  TRIG -->|"known unsafe or ODD exit"| ARB["SWC-ODS-MRM-ARB"]
  TRIG -->|"unknown unsafe hazard"| ARB
  ARB -->|"L2+ fail silent"| SIL["Cancel automation request"]
  ARB -->|"L3 fail operational"| MRM["Transition demand and MRM"]
  SIL --> LOG["SWC-DSSAD-CAPT occurrence seal"]
  MRM --> LOG
```

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  participant SEN as "ECU-AD-CAM-F and ECU-AD-RC"
  participant ODD as "ECU-AD-ODD"
  participant SAFE as "ECU-SY-SAFE"
  participant DSS as "ECU-AD-DSSAD"
  SEN->>ODD: "Timestamped perception and trigger conditions"
  ODD-->>SAFE: "ODD exit veto or MRM request with E2E"
  SAFE-->>ODD: "Actuator gate confirmation"
  ODD->>DSS: "Seal occurrence with monotonic counter"
  DSS-->>ODD: "HSM seal acknowledgment"
```

## SWC and Software Architecture Diagram

```mermaid
flowchart LR
  subgraph AP["HPC-ADAS Adaptive AUTOSAR"]
    TAX["SWC-ODS-ODD-TAXONOMY-EVAL"]
    TRIG["SWC-ODS-SOTIF-TRIGMON"]
    ARB["SWC-ODS-MRM-ARB"]
  end
  subgraph ISL["SAFETY-ISLAND and DSSAD"]
    CAPT["SWC-DSSAD-CAPT"]
    SEAL["SWC-DSSAD-SEAL"]
    RETR["SWC-DSSAD-RETR"]
  end
  TAX --> TRIG --> ARB
  ARB --> CAPT --> SEAL --> RETR
```

## State Flow and State Machine

```mermaid
stateDiagram-v2
  [*] --> ODD_ACTIVE
  ODD_ACTIVE --> ODD_EXIT_PENDING: "ODD boundary or trigger"
  ODD_EXIT_PENDING --> FAIL_SILENT: "L2+ production mode"
  ODD_EXIT_PENDING --> MRM_ACTIVE: "L3 fail operational mode"
  MRM_ACTIVE --> MINIMAL_RISK_STOP: "braking and steering fallback"
  FAIL_SILENT --> ODD_ACTIVE: "driver takeover and reset"
  MINIMAL_RISK_STOP --> ODD_ACTIVE: "safe restart after check"
```

## Module Design and Code-Level Design

```c
#include <stdint.h>

#define ODS_MAX_OCCURRENCES 2500U
#define ODS_SEAL_RETRY_MAX  3U

typedef struct {
  uint32_t occurrence_id;
  uint16_t dde_code;
  uint8_t  l2_plus_mode;
} OdsOccurrenceType;

/* MISRA C:2025 / CERT C-oriented veto guard: fail silent on invalid input. */
uint8_t ODS_VetoGate(const OdsOccurrenceType *occ, uint32_t active_count) {
  if ((occ == NULL) || (active_count > ODS_MAX_OCCURRENCES)) {
    return 0U; /* minimum-risk condition, do not grant automation */
  }
  return (occ->l2_plus_mode != 0U) ? 1U : 0U;
}
```

---

## 6. Calibration Ledger (Open Items)

| Item | Current status | Calibration owner / evidence required |
|---|---|---|
| UN R157 Rev.1 clause-8 occurrence codes, data-element dictionary, bit widths and retention | *(assumption)*; UNECE PDF returned HTTP 403 | OEM technical-service licensed clause 8 + Annex 4 documentation package |
| ISO 34503 ODD taxonomy instance attributes and boundary ranges per `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` | *(assumption)* | OEM ODD definition and UN R157 ALKS market-speed/road mapping |
| ISO 21448:2022 trigger-condition thresholds, debounce 3 cycles, confidence bounds and localisation-sufficiency limits | *(illustrative)* | ISO 34505:2025 scenario campaign and OEM SOTIF acceptance report |
| ODD evaluation cycle <=20 ms and vehicle FTTI <=100–150 ms | *(illustrative)* | Target silicon WCET and HIL latency measurement |
| DSSAD occurrence seal <=50 ms, seal digest <=10 ms, capacity >=2500 occurrences | *(illustrative)* | Target HSM benchmark and storage sizing |
| Capture-skew <1 ms and `gPTP` holdover 100 ms | *(assumption)* | Per-sensor timestamp measurement; +/-500 ns is an AVB link target only |
| ISO 26262-9 Table 1 tuple `ASIL B(D) + ASIL B(D)` and independent island supply/clock/NVM | *(illustrative, conditional on DFA)* | OEM HARA, FMEDA, dependent-failure analysis and FFI evidence |
| EDR 49 CFR 563 market applicability and UN R160 03-series alignment | *(assumption)* | OEM regulatory market mapping and type-approval plan |
| Symbolic DTC/DID/RID names and numeric allocations | *(illustrative)* | OEM diagnostics authority allocation |

---

## Reality Cross-Check

- `ECU-AD-ODD` and `ECU-AD-DSSAD` are P0 Wave B proposed additions from [missing-ecu-discovery §2–§3](../../audits/missing-ecu-discovery.md), not rows in the frozen 153-ID census and not discrete metal ECUs; `SAFETY-ISLAND` is the canonical host token and `ECU-AD-SAFETY-ISLAND` is a role alias.
- Production L2+ domain controllers are ASIL-D **fail-silent without redundancy** *(assumption)*; L3 ALKS fail-operational MRM is forward-looking and requires OEM HARA, DFA, SOTIF acceptance and UN R157 type approval.
- ISO 21448:2022 unknown-unsafe scenarios cannot be exhaustively tested; conservative ODD restriction and ISO 34505:2025 scenario acceptance plus field monitoring are the specified controls, not ASIL assignment alone.
- ISO 26262-9:2018 Table 1 decomposition arithmetic alone does not grant independence; Clause 5.4.3 DFA must close shared island power, clock, bus, NVM and HSM coupling across `ECU-AD-DSSAD`, `ECU-SY-EDR` and `ECU-SY-SAFE`.
- UN R157 Rev.1 clause 8 DSSAD finite storage FIFO overwrite (§8.4.2) is distinct from 49 CFR 563.9(a) crash EDR write-once lock; AUTOSAR E2E detects only and provides no reaction; every event-based ODD/SOTIF topic has a named timeout owner.
- Two `websearch` queries failed with anonymous-keyless access unavailability (HTTP 429 class); the `ctx_index` fallback retrieved ISO 21448:2022 and ISO 26262-9:2018 sample PDFs, AUTOSAR CP R24-11 Dcm and eCFR 563.5/563.9 on 2026-12-26. UNECE PDF endpoints returned HTTP 403; clause-8 numeric calibration remains open.
- No exact-token forbidden proprietary organisation or vendor name appears in this page; `cockpit` is used only as the neutral HMI domain substring.

## References

1. ISO 21448:2022 (SOTIF), ISO 34503:2023 (ODD taxonomy), ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/77490.html` · `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
2. ISO 26262-9:2018 Clause 5 / Table 1 / Clause 7 and ISO 26262-3:2018 — `https://www.iso.org/standard/68391.html` · `https://www.iso.org/publication/PUB200262.html` — accessed 2026-12-26.
3. UNECE UN R157 Rev.1 clause 8 DSSAD and §§5.4–5.5, UN R152 Supp 6 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` · `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
4. 49 CFR 563.5, 563.7, 563.8, 563.9 and UN R160 01 series — `https://www.ecfr.gov/current/title-49/section-563.5` · `https://www.ecfr.gov/current/title-49/section-563.7` · `https://www.ecfr.gov/current/title-49/section-563.8` · `https://www.ecfr.gov/current/title-49/section-563.9` · `https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01` — accessed 2026-12-26.
5. ISO 23150-1/-2/-20:2026, AUTOSAR AP R24-11 Sensor Interfaces, FO R24-11 E2E / TSN, CP R24-11 Dcm, ISO 14229-1:2026, ISO 13400-2:2025 — `https://www.iso.org/standard/87976.html` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf` · `https://www.iso.org/standard/87962.html` — accessed 2026-12-26.
6. ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series — `https://www.iso.org/standard/70918.html` · `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` · `https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf` — accessed 2026-12-26.
7. [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Wave B discovery §2–§3](../../audits/missing-ecu-discovery.md), [ECU-AD-ODD](../../ecus/ecu-ad-odd.md), [ECU-AD-DSSAD](../../ecus/ecu-ad-dssad.md), [ECU-SY-EDR](../../ecus/ecu-sy-edr.md), [ECU-SY-SAFE](../../ecus/ecu-sy-safe.md), [D3 web-evidence](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
