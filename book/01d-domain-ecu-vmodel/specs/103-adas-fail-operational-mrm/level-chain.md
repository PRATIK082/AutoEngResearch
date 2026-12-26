# Level Chain — ADAS/ADS Perception-to-Actuation Fail-Operational Chain and Minimum-Risk Manoeuvre

**Chain record IDs:** `CH-MRM-001` (Functional / Algorithmic Chain), `CH-MRM-002` (Safety Chain), `CH-MRM-003` (Non-Functional / Interface Chain), `CH-MRM-004` (Hardware and Domain Chain)  
**Status:** Approved (illustrative thresholds, ASIL decomposition tuple, FTTI and hold-up storage are marked; confirm against OEM HARA, SOTIF, DFA and homologation plan)  
**Date:** 2026-12-26  
**Owner:** D3 ADAS & Autonomous Driving with D2 Chassis/Braking, D7 Zonal/HPC, D8 Safety/Cyber  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-MRM-FUN-001..005`, `REQ-MRM-PRF-001..005`, `REQ-MRM-SAF-001..006`, `REQ-MRM-SEC-001..004`, `REQ-MRM-DIA-001..004`, `REQ-MRM-CFG-001..004`, `REQ-MRM-IF-001..005`, `REQ-MRM-ENV-001..005`, `ATP-MRM-001..016`, `SYS-MRM-001..010`, `SYS2-MRM-001..005`, `HWE-MRM-001..004`, `ARCH-MRM-001..012`, `MOD-MRM-001..012`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1–SYS.3 / SWE.1–SWE.4 / HWE.1–HWE.3, ISO 26262:2018, ISO 21448:2022, ISO/SAE 21434:2021, MISRA C:2025, CERT C, AUTOSAR R24-11, ISO 14229, ISO 13400, UN R10)

## 1. Feature scope and assumptions

This level chain links the vehicle-level perception-to-actuation and minimum-risk manoeuvre (MRM) intent down to MISRA/CERT-oriented C guards in the five safety-related software components `SWC-MRM-FUSION-HEALTH`, `SWC-MRM-ARBITER`, `SWC-MRM-BRAKE-SUP`, `SWC-MRM-EPS-LIM` and `SWC-MRM-SI-WDG`. It spans `ECU-AD-DC`, the `SAFETY-ISLAND`-hosted `ECU-AD-CA` and `ECU-AD-CTRL` (collectively called `ECU-AD-SAFETY-ISLAND` as a role alias in the feature charter, not an extra census row), `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ZCU-FL/FR/RL/RR` and `ECU-SY-SAFE`, with evidence written to `ECU-SY-EDR` and `ECU-SY-DEM`.

The decisive production boundary is that **production L2+ ADAS is ASIL-D fail-silent without actuator redundancy** *(assumption)*; dual-compute diversity, independent evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM are **forward-looking L3/L4** and conditional on OEM HARA, ISO 26262-9:2018 Clause 5 and DFA evidence, ISO 21448:2022 SOTIF acceptance and UN R157 type approval for the declared ODD. All ASIL ratings, FTTI, timing, power, holdover and DTC numbers not explicitly sourced below are *(illustrative)* or *(assumption)*. Sourced values include UN R157 Rev.1 5.4.3.2 (escalate latest 4 s), 5.4.4.1 (MRM earliest 10 s after transition demand), 5.4.4.1.1 (immediate severe-failure MRM), 5.5.2 (deceleration aim <=4.0 m/s² and hazard lights at MRM start), 5.5.4–5.5.5 (standstill, deactivation and restart lock), ISO 26262-9:2018 Table 1 decomposition schemas, ISO 21448:2022 Clause 7 triggering conditions, ISO 23150-20:2026 supportive sensor interfaces and the UN R152 Supplement 6 draft AEBS/ADS interlock (entry into force pending). Non-goals are mechanical hydraulic fallback design, sensor ASIC design and production L3/L4 certification.

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `DOM-MRM-001` | DOM | The vehicle shall execute a bounded perception-to-actuation chain for ADAS/ADS and, for forward-looking L3 within a declared ODD, bring the vehicle to a minimum-risk standstill when the driver does not resume control or a severe failure occurs. | Vehicle-level customer and regulatory intent separating production L2+ fail-silent from L3 fail-operational. | ASIL D *(illustrative)* / P0 | `REQ-MRM-FUN-001`, `REQ-MRM-FUN-003`, `UC-MRM-001`, `UC-MRM-007`; UN R157 Rev.1 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` | Proving ground scenario acceptance and homologation review | `UC-MRM-001`, `UC-MRM-007` | `ECU-AD-DC`, `ECU-AD-ADS`, `ECU-CH-BBW` |
| `DOM-MRM-002` | DOM | Sensor degradation, timebase loss or SOTIF triggering conditions shall restrict the ODD and escalate to driver handover or MRM without relying on private degradation flags; standardised sensor performance, health and calibration interfaces shall be consumed. | ISO 23150-20 and ISO 21448 replace ad-hoc degradation signalling and address insufficiencies without E/E faults. | ASIL D *(illustrative)* / SOTIF / P0 | `REQ-MRM-FUN-002`, `REQ-MRM-SAF-004`, `UC-MRM-002`; ISO 23150-20:2026 `https://www.iso.org/standard/87976.html` | Scenario-based SOTIF V&V and sensor health fault matrix | `UC-MRM-002`, `UC-MRM-003` | `ECU-AD-SF`, `ECU-AD-DC`, `ZCU-FL` |
| `DOM-MRM-003` | DOM | While an ADS feature is active, AEBS shall be deactivated and not activatable, and automatically reactivated on ADS deactivation, subject to market applicability of the pending UN R152 Supplement 6 amendment. | Prevents conflicting braking authority between driver-assistance and automated-driving functions. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-006`, `UC-MRM-010`; UN R152 Supp 6 draft `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` | Mode-arbitration HIL test and regulatory applicability check | `UC-MRM-010` | `ECU-AD-CA`, `ECU-CH-CA`, `ECU-CH-VDC` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `FR-MRM-001` | SWE.1 / SWE.3 | Aggregate ISO 23150-20 sensor performance, health and calibration signals plus the `ara::adi::sensoritf` `CapabilityVector` checked at init; compute a per-source degradation bitmask and compare available sources against the ODD minimum set. | Standardised health signalling is a prerequisite for safe fusion degradation. | ASIL D *(illustrative)* / P0 | `REQ-MRM-FUN-002`, `REQ-MRM-IF-001`, `MOD-MRM-001`, `MOD-MRM-002`; `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` | SIL replay, capability-vector negative test and unit test | `UC-MRM-002` | `ECU-AD-SF`, `ECU-AD-DC` |
| `ALG-MRM-001` | SWE.1 / SWE.3 | Gate fusion association on StbM sync status and holdover timer; freeze fusion and publish an ODD-exit flag when holdover expires or capture skew exceeds the calibrated window. | Timebase loss silently corrupts multi-sensor association. | ASIL D *(illustrative)* / P0 | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003`, `MOD-MRM-003`; AUTOSAR FO R24-11 TSN `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` | Grandmaster failover HIL and unit boundary test | `UC-MRM-004` | `ECU-NW-TSYNC`, `ECU-AD-SF` |
| `ALG-MRM-002` | SWE.3 | Execute the MRM state machine with explicit guarded transitions across `BOOT_CALIB`, `L2_SUPERVISED`, `DEGRADED`, `ADS_IN_ODD`, `TRANSITION_DEMAND`, `MRM` and `SAFE_STOP`, enforcing UN R157 Rev.1 timers and restart lock. | Single authoritative mode and timer ownership avoids competing transitions. | ASIL D *(illustrative)* / P0 | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `MOD-MRM-005`; UN R157 Rev.1 5.4–5.5 | State-transition unit test and proving-ground acceptance | `UC-MRM-006`, `UC-MRM-007` | `ECU-AD-ADS`, `ECU-AD-CTRL` |
| `ALG-MRM-003` | SWE.3 | Check primary motion requests against actuator envelope and vehicle dynamics in an independent diverse evaluator; on mismatch, E2E error or timeout, initiate MRM rather than silently clamping the request. | ASIL-D decomposition requires each redundant channel to comply by itself. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-002`, `REQ-MRM-SAF-001`, `MOD-MRM-006`; ISO 26262-9:2018 5.4.4 `https://www.iso.org/standard/68391.html` | Fault-injection HIL and mismatch unit test | `UC-MRM-005` | `ECU-AD-CA`, `ECU-AD-CTRL` |
| `ALG-MRM-004` | SWE.3 | Detect qualified primary `ECU-CH-BBW` loss and switch to `ECU-CH-BBW-RED`, bound `ECU-CH-EPS` assist torque and steering rate, give driver override priority and hold `ECU-CH-EPB` at standstill. | Preserves braking and steering authority through a single actuator fault during MRM. | ASIL D *(illustrative)* / P0 | `REQ-MRM-FUN-004`, `REQ-MRM-FUN-005`, `MOD-MRM-008`, `MOD-MRM-009` | Brake switchover HIL and EPS clipping unit test | `UC-MRM-008`, `UC-MRM-009` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `NFR-MRM-001` | SYS.2 / SWE.3 | Meet illustrative timing budgets: capture-to-brake-request <=100–150 ms, ASIL-D evaluator sub-chain <20 ms, primary-to-backup brake switchover <=20 ms, 2 ms safety-island task with WCET <=1.0 ms and <=60 % steady-state HPC compute reservation. | Bounded latency keeps MRM within the hazard FTTI and thermal derate margin. | ASIL D *(illustrative)* / P0 | `REQ-MRM-PRF-001`, `REQ-MRM-PRF-004`, `REQ-MRM-PRF-005`, `ATP-MRM-001`, `ATP-MRM-008` | HIL timestamp trace, WCET and DVFS stress test | `UC-MRM-001`, `UC-MRM-008` | `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-SY-SAFE` |
| `NFR-MRM-002` | SYS.2 / HWE | Keep source supervision budgets: radar 60 ms timeout and 3-cycle debounce, camera 100 ms timeout and 3-frame debounce, LiDAR 150 ms timeout with partial-scan veto, fusion cycle 20 ms with >50 ms deadline-miss escalation, motion request 10 ms cycle / 30 ms timeout / 3-cycle debounce *(all illustrative)*. | Deterministic quarantine prevents stale or transient sensor data from driving actuation. | ASIL D *(illustrative)* / P0 | `REQ-MRM-PRF-002`, `REQ-MRM-DIA-002` | Fault-injection matrix and timing measurement | `UC-MRM-002` | `ECU-AD-SF`, `ZCU-FL`, `ZCU-FR` |
| `NFR-MRM-003` | SWE.3 / SWE.4 | Use static storage, bounded loops, fixed-width unsigned arithmetic, dual-inverted safety enable and explicit return codes; no dynamic allocation in ASIL-D safety runnables; ASIL-D branch/decision coverage 100 % *(assumption)* with clean MISRA C:2025 / CERT C static analysis. | Deterministic resource use and defense against stale or corrupted safety state. | ASIL D *(illustrative)* / P0 | `REQ-MRM-PRF-005`, `MOD-MRM-012`, `UTP-MRM-007`, `UTP-MRM-008` | Static analysis, unit branch coverage and stack measurement | `UC-MRM-005` | `ECU-AD-CTRL`, `ECU-SY-SAFE` |
| `NFR-MRM-004` | SYS.2 / SWE.2 | Preserve UDS `P2Server` 50 ms and `P2*` 5000 ms *(standard defaults)* across DoIP and UDSonCAN routes and store DTC freeze-frames across reset without delaying ASIL-D tasks. | Workshop diagnosability with FFI between diagnostic and safety partitions. | ASIL B / P1 | `REQ-MRM-DIA-001`, `REQ-MRM-PRF-005`; ISO 14229-1 `https://www.iso.org/standard/72439.html` | Diagnostic conformance timing and FFI stress test | `UC-MRM-014` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-AD-DC` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `IF-MRM-001` | SYS.2 / SWE.2 | Implement ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 logical sensor-to-fusion interfaces through `ara::adi::sensoritf` via `ara::com` non-platform services; verify `CapabilityVector` at init; treat raw coax video and raw point clouds as out-of-scope physical links. | Standard semantic interface with fixed optional-element presence. | ASIL D *(illustrative)* / P0 | `REQ-MRM-IF-001`, `REQ-MRM-IF-002`; ISO 23150-20:2026 `https://www.iso.org/standard/87976.html` | Schema and service-discovery conformance test | `UC-MRM-001`, `UC-MRM-002` | `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ZCU-FL` |
| `IF-MRM-002` | SYS.2 / SWE.2 | Protect safety CAN FD motion channels with AUTOSAR E2E Profile 5 (CRC-16 polynomial 0x1021, 8-bit counter, DataID) plus SecOC MAC and freshness, big-endian signals and SI units; assign consumer-owned timeout and safe-default reaction because E2E provides detection only and covers periodic or semi-periodic data. | Detection-only protection cannot by itself guarantee timeliness or reaction. | ASIL D *(illustrative)* / P0 | `REQ-MRM-IF-002`, `REQ-MRM-SEC-001`; AUTOSAR FO R24-11 E2E `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` | E2E and SecOC fault-injection integration test | `UC-MRM-001`, `UC-MRM-008` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-EPS` |
| `IF-MRM-003` | SYS.2 / SWE.2 | Distribute IEEE 802.1AS `gPTP` / StbM sync status from `ECU-NW-TSYNC`, protect streams with 802.1Qbv/Qci/FRER and authenticate the backbone with MACsec; note +/-500 ns is an AVB 7-hop target and <1 ms capture skew with 100 ms holdover remain *(assumption)*. | Shared timebase with explicit holdover and calibration-gap disclosure. | ASIL D *(illustrative)* / P0 | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003`; AUTOSAR FO R24-11 TSN `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` | BMCA failover and traffic-matrix measurement | `UC-MRM-004` | `ECU-NW-TSYNC`, `ECU-NW-SW`, `HPC-ADAS` |
| `IF-MRM-004` | SWE.2 / SWE.3 | Expose SOME/IP + SOME/IP-SD `ModeArbitration`, `SensorHealth`, `ODDStatus` and `MRMStatus` with big-endian wire format and signed allow-list; route a direct isolated CAN FD safety channel plus hard-wired safe-state I/O from `SAFETY-ISLAND` to D2 actuators, with `ZCU-*` safe-default substitution on invalid rim PDUs. | Clear separation between informational SOA services and authoritative safety channels. | ASIL B(D) / ASIL D *(illustrative)* / P0 | `REQ-MRM-IF-004`, `REQ-MRM-IF-005`, `REQ-SY-IF-001` | SOME/IP conformance and ZCU loss fault injection | `UC-MRM-011`, `UC-MRM-012` | `ECU-AD-DC`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-SAFE` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SF-MRM-001` | SYS.1 | Safety Goal `SG-MRM-001`: prevent unreasonable risk from unintended deceleration or steering and from loss of braking or steering during active ADS/MRM; ASIL D *(illustrative)* pending OEM HARA. Vehicle-level safety intent derived from `HAZ-MRM-001`..`HAZ-MRM-010`. | Stakeholder safety need; ASIL is an engineering allocation pending HARA. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-001`, `SG-MRM-001`, `HAZ-MRM-001`..`010` | HARA and safety-goal review | `UC-MRM-001`, `UC-MRM-005`, `UC-MRM-008` | `HPC-ADAS`, `ECU-AD-CTRL`, `ECU-CH-BBW` |
| `SF-MRM-002` | SYS.2 | Decompose the ASIL-D safety requirement using an ISO 26262-9:2018 Table 1 schema, illustratively `ASIL B(D) + ASIL B(D)` across HPC primary and `SAFETY-ISLAND` evaluator; each decomposed requirement shall comply with the initial requirement by itself (5.4.4), random hardware failure evaluation remains unchanged (5.4.5), and integration/verification occurs at pre-decomposition ASIL-D (5.4.12); absent DFA independence evidence both channels inherit ASIL-D. | Permitted tailoring with explicit independence and self-compliance evidence. | `ASIL B(D) + ASIL B(D)` *(conditional, illustrative)* / P0 | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002`; ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.5, 5.4.9, 5.4.12 `https://www.iso.org/standard/68391.html` | DFA, FMEDA and decomposition audit plus HIL fault injection | `UC-MRM-005` | `HPC-ADAS`, `ECU-AD-CA`, `ECU-AD-CTRL` |
| `SF-MRM-003` | SYS.2 / HWE | Provide independent unswitched 12 V supply with 10 s hold-up *(assumption)*, independent clock, lockstep core, dedicated CAN FD transceiver and `ECU-SY-SAFE` dual-inverted safe-state gate with windowed watchdog so HPC compute loss cannot disable MRM. | Eliminates single-point common-cause loss of the safety path. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-003`, `REQ-MRM-ENV-002`, `REQ-SY-SAFE-002` | Power/clock fault injection and hardware bench test | `UC-MRM-008`, `UC-MRM-011`, `UC-MRM-012` | `SAFETY-ISLAND`, `ECU-SY-SAFE`, `ECU-CH-BBW-RED` |
| `SF-MRM-004` | SWE.1 / SWE.3 | Implement mode-dependent safe states: production L2+ cancels its request (fail-silent), while forward-looking L3 performs MRM with <=4.0 m/s² aim, hazard lights at MRM start, standstill, deactivation, no move-away, reactivation only after a new engine start/run cycle and `ECU-SY-EDR` trigger. | Aligns fail-silent and fail-operational behaviour with regulatory expectations. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-005`, `REQ-MRM-DIA-003`; UN R157 Rev.1 5.5.2–5.5.5 `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` | Proving-ground MRM test and EDR evidence check | `UC-MRM-007`, `UC-MRM-009` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-EDR` |
| `SF-MRM-005` | SWE.3 / SWE.4 | Apply `MOD-MRM-012` code-level guard: validate E2E/SecOC, check dual-inverted enable, bound deceleration demand, saturate fault debounce, force fail-safe default on any non-OK verdict and report Dem event before any actuation output. | Defensive implementation of the technical safety concept per MISRA C:2025 / CERT C. | ASIL D *(illustrative)* / P0 | `REQ-MRM-SAF-001`, `REQ-MRM-IF-002`, `MOD-MRM-012` | Static analysis and unit branch/decision coverage | `UC-MRM-001`, `UC-MRM-013` | `ECU-AD-CTRL`, `ECU-SY-SAFE` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `HWE-MRM-001` | HWE.1 | Provide `HPC-ADAS` dual ADAS SoC partition class, lockstep safety MCU interface, HSM, memory protection unit and time-space partitioning with documented AUTOSAR AP SEooC assumptions of use. | Shared compute requires hardware isolation before ASIL-D integration claims. | ASIL D *(illustrative)* / P0 | `HWE-MRM-001`, `REQ-MRM-SAF-002`, `REQ-MRM-PRF-005`; `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` | Hardware architecture review and FFI stress test | `UC-MRM-005` | `HPC-ADAS`, `ECU-AD-DC` |
| `HWE-MRM-002` | HWE.2 | Provide independent unswitched 12 V branch, hold-up storage *(assumption: 10 s)*, independent clock and CAN FD transceiver for `ECU-CH-BBW-RED` and `ECU-SY-SAFE`; ensure one eFuse trip never removes both `ECU-CH-BBW` and `ECU-CH-BBW-RED`. | Prevents common-cause supply or clock failure of redundant brake paths. | ASIL D *(illustrative)* / P0 | `HWE-MRM-002`, `REQ-MRM-ENV-002`, `HAZ-MRM-010` | Supply dip, load dump and eFuse single-point fault injection | `UC-MRM-008`, `UC-MRM-012` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-SY-SAFE`, `ECU-EN-EFUSE` |
| `HWE-MRM-003` | HWE.2 | Provide `ECU-SY-SAFE` dual-inverted safety state storage, windowed watchdog, program-flow/lockstep monitoring and direct hard-wired safe-state outputs that default to safe on internal fault. | Independent hardware safe-state path survives software hang. | ASIL D *(illustrative)* / P0 | `HWE-MRM-003`, `REQ-MRM-SAF-003`, `REQ-SY-SAFE-001` | Watchdog fault injection and inverted-byte upset bench test | `UC-MRM-011` | `ECU-SY-SAFE` |
| `HWE-MRM-004` | HWE.3 | Qualify hardware to UN R10 EMC and ISO 16750 / LV 124 temperature, humidity, vibration, load dump and cold crank; enforce thermal derate priority and active power budgets *(illustrative: `HPC-ADAS` 250 W peak / 45 W cruise, safety island 8 W peak / 3 W cruise, ZCU 6–10 W each)*. | Environmental stress must not create unintended brake, steer or MRM actuation. | ASIL D *(supporting, illustrative)* / P1 | `HWE-MRM-004`, `REQ-MRM-ENV-001`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004` | EMC chamber, thermal chamber and power measurement | `UC-MRM-014` | `HPC-ADAS`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SYS1-MRM-001` | SYS.1 | Define the item and ODD using ISO 34503:2023 taxonomy, explicitly separating production L2+ fail-silent from forward-looking L3 fail-operational and declaring the UN R157 type-approval basis. | Regulated ODD and production-class boundary. | ASIL D *(illustrative)* / P0 | `SYS-MRM-001`, `REQ-MRM-FUN-001`, `REQ-MRM-CFG-002`; ISO 34503:2023 `https://www.iso.org/standard/78952.html` | Concept review and vehicle acceptance | `UC-MRM-001`, `UC-MRM-007` | `ECU-AD-DC`, `ECU-AD-ADS` |
| `SYS1-MRM-002` | SYS.1 | Establish HARA, `SG-MRM-001`, SOTIF triggering-condition analysis and UN R157 transition-demand / MRM system requirements with 4 s escalation, earliest 10 s MRM, immediate severe-failure MRM and <=4.0 m/s² aim. | Top-level hazard and regulatory derivation. | ASIL D *(illustrative)* / P0 | `SYS-MRM-002`, `SYS-MRM-005`, `SYS-MRM-008`, `HAZ-MRM-001`..`010`; UN R157 Rev.1 5.4–5.5 | HARA, SOTIF and acceptance scenario review | `UC-MRM-003`, `UC-MRM-006`, `UC-MRM-007` | `ECU-AD-ADS`, `ECU-AD-SF` |
| `SYS2-MRM-001` | SYS.2 | Allocate ISO 23150/ADI fusion and planning to `HPC-ADAS`, rim termination and eFuse to `ZCU-*`, independent evaluator to `SAFETY-ISLAND`, redundant actuation to D2 and safe-state gate to `ECU-SY-SAFE`; derive `TSR-MRM-001`..`006` and FFI/DFA evidence. | System architectural allocation with independent safety channel and FFI. | ASIL D *(illustrative)* / P0 | `SYS2-MRM-001`, `SYS2-MRM-002`, `SYS2-MRM-003`, `SYS2-MRM-004`, `SYS2-MRM-005`, `REQ-MRM-SAF-001`..`003` | System HIL fault injection, FFI and DFA audit | `UC-MRM-005`, `UC-MRM-011`, `UC-MRM-012` | `HPC-ADAS`, `SAFETY-ISLAND`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` |
| `SYS3-MRM-001` | SYS.3 | Decompose `SYS-MRM-001`..`010` and `SYS2-MRM-001`..`005` into `ARCH-MRM-001`..`012` and `MOD-MRM-001`..`012`, preserving bidirectional coverage of all 38 `REQ-MRM-*` requirements. | ASPICE 4.1 SYS.3 allocation and bidirectional traceability. | QM / P2 | `ARCH-MRM-001`..`012`, `MOD-MRM-001`..`012`, [traceability-matrix.md](./traceability-matrix.md) | Coverage audit and traceability inspection | `UC-MRM-001`..`UC-MRM-014` | All canonical anchors in Section 3 of the matrix |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SWE1-MRM-001` | SWE.1 | Specify software requirements for ISO 23150/ADI ingestion, `CapabilityVector`, sensor health bitmask, StbM timebase gate, E2E Profile 5 and SecOC checks with consumer-owned timeouts, MRM state machine, brake/steering supervision, diagnostics, security and signed variant manifest. | Software-level realisation of TSRs and interfaces. | ASIL D *(illustrative)* / P0 | `SWE1-MRM-001`..`006`, `REQ-MRM-FUN-002`, `REQ-MRM-IF-001`, `REQ-MRM-IF-002` | `ITP-MRM-001`..`ITP-MRM-012` | `UC-MRM-001`, `UC-MRM-002`, `UC-MRM-004`, `UC-MRM-014` | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-SY-DCM` |
| `SWE2-MRM-001` | SWE.2 | Partition five SWCs (`SWC-MRM-FUSION-HEALTH`, `SWC-MRM-ARBITER`, `SWC-MRM-BRAKE-SUP`, `SWC-MRM-EPS-LIM`, `SWC-MRM-SI-WDG`) across `ARCH-MRM-001`..`012` with AP `ara::com` services, CP RTE/VFB interfaces, isolated ASIL-D resource groups and firewall allow-lists. | Static real-time architecture with ASIL/QM separation and SEooC boundaries. | ASIL D *(illustrative)* / P0 | `ARCH-MRM-001`..`012`, `REQ-MRM-IF-003`, `REQ-MRM-IF-004`, `REQ-MRM-IF-005` | Integration test, schedule inspection and FFI stress | `UC-MRM-005`, `UC-MRM-011` | `HPC-ADAS`, `SAFETY-ISLAND`, `ZCU-FL` |
| `SWE3-MRM-001` | SWE.3 | Define `MOD-MRM-001`..`012` contracts with fixed-size tables, explicit return codes (`E_OK`, `E_DEGRADED_BELOW_MIN`, `E_TIMEBASE_INVALID`, `E_E2E_CRC`, `E_MISMATCH`, `E_SWITCHOVER`, `E_STATE_INVERSION_FAULT`), bounded state machine and fail-safe matrix. | Detailed design with bounded resources and explicit error propagation. | ASIL D *(illustrative)* / P0 | `MOD-MRM-001`..`012`, [design.md](./design.md) | `UTP-MRM-001`..`UTP-MRM-006` | `UC-MRM-002`, `UC-MRM-005`, `UC-MRM-008`, `UC-MRM-009` | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-SY-SAFE` |
| `SWE4-MRM-001` | SWE.4 | Implement `MOD-MRM-012` `GuardC` with MISRA C:2025 / CERT C patterns: static allocation, bounded loops, NULL checks, explicit enum defaults, CRC/counter and SecOC verdict checks, dual-inverted enable storage, Dem reporting and fail-safe default on any non-OK guard. | Code-level defense against memory corruption, stale data and silent faults. | ASIL D *(illustrative)* / P0 | `MOD-MRM-012`, `REQ-MRM-SAF-001`, `REQ-MRM-IF-002`, `UTP-MRM-007`, `UTP-MRM-008` | Static analysis, unit branch coverage and WCET measurement | `UC-MRM-001`, `UC-MRM-013` | `ECU-AD-CTRL`, `ECU-SY-SAFE` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios | Canonical ECU anchor |
|---|---|---|---|---|---|---|---|---|
| `SEC-MRM-001` | SYS.2 / SWE.1 | Enforce TARA-driven authentication: SecOC MAC and freshness on safety CAN FD, MACsec on TSN backbone, TLS 1.3 on backend links, ETSI ITS certificate chain plus `ITS-AID`/`SSP` and CRL/CTL freshness for V2X; drop unsigned, replayed or stale frames before fusion. | Unauthenticated motion or sensor data can defeat the safety chain. | CAL 3 *(assumption)* / P0 | `REQ-MRM-SEC-001`, `REQ-AD-SEC-001`, `REQ-CH-SEC-002`; ISO/SAE 21434 `https://www.iso.org/standard/70918.html` | Security negative test and network trace | `UC-MRM-013` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-NW-FW`, `ECU-AD-V2X` |
| `SEC-MRM-002` | SYS.2 / SWE.2 | Require secure boot, signed A/B images, monotonic anti-rollback and model-hash verification before ADAS partition activation; select the golden slot and log a security event on failure. | Protects perception and planning integrity across updates. | CAL 3 *(assumption)* / P0 | `REQ-MRM-SEC-002`, `REQ-SY-FUN-001`, `REQ-SY-SEC-001` | Signature and anti-rollback negative tests | `UC-MRM-014` | `HPC-ADAS`, `ECU-AD-DC`, `ECU-AD-SF`, `ECU-SY-EDR` |
| `SEC-MRM-003` | SWE.1 / SWE.3 | Gate calibration writes, MRM parameterisation and actuator routines behind UDS `0x29` Authentication; no remote or diagnostic command may suppress, inhibit or reconfigure a latched MRM; rate-limit flooding without increasing safety-heartbeat jitter. | Prevents malicious or accidental disabling of the safe state. | CAL 2 *(assumption)* / P0 | `REQ-MRM-SEC-003`, `REQ-NW-SEC-003`, `REQ-SY-DIAG-001` | UDS negative-response test and flooded-bench FFI measurement | `UC-MRM-013`, `UC-MRM-014` | `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-AD-DC` |
| `SEC-MRM-004` | SYS.2 | Enforce deny-by-default firewall rules on `ZCU-*` and `HPC-ADAS` boundaries and DFA over shared power, clock, bus and key material so security, OTA and diagnostic elements cannot assert actuator outputs or corrupt safety-plane state. | Freedom from interference between security and safety planes. | CAL 3 *(assumption)* / P0 | `REQ-MRM-SEC-004`, `REQ-SY-SAFE-004`, `REQ-NW-SEC-001`; ISO 26262-9:2018 Clause 7 | Firewall negative test and DFA review | `UC-MRM-013` | `ECU-NW-FW`, `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` |

---

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-MRM-001` | Functional and algorithmic chain record for perception-to-actuation and MRM, DOM -> SWE.4 | `REQ-MRM-FUN-001..005`; `ATP-MRM-001`, `ATP-MRM-006`..`009` | Chain trace review |
| SYS.1 | `SYS1-MRM-001` | Define item, ODD and bounded perception-to-actuation plus forward-looking L3 MRM intent; separate production L2+ fail-silent from L3 fail-operational. | `REQ-MRM-FUN-001`, `REQ-MRM-FUN-003`, `UC-MRM-001`, `UC-MRM-007` | Vehicle acceptance and concept review |
| SYS.2 | `SYS2-MRM-001` | Allocate ISO 23150 fusion and mode arbitration to `HPC-ADAS`, rim to `ZCU-*`, independent evaluator and brake/steering redundancy to `SAFETY-ISLAND` and D2. | `SYS-MRM-001`, `REQ-MRM-FUN-001`, `REQ-MRM-FUN-004`, `ARCH-MRM-001` | `STP-MRM-001`, `STP-MRM-004` |
| SWE.1 | `SWE1-MRM-001` | Specify ISO 23150/ADI capability and health ingestion, minimum-sensor-set decision, StbM timebase gate and MRM state-machine requirements. | `REQ-MRM-FUN-002`, `REQ-MRM-IF-001`, `REQ-MRM-PRF-003` | `ITP-MRM-001`, `ITP-MRM-002`, `ITP-MRM-003` |
| SWE.3 | `SWE3-MRM-001` | `MOD-MRM-002` health aggregation, `MOD-MRM-005` state machine, `MOD-MRM-006` envelope and diversity check, `MOD-MRM-008` brake switchover and `MOD-MRM-009` EPS torque limit. | `MOD-MRM-002`, `MOD-MRM-005`, `MOD-MRM-006`, `MOD-MRM-008`, `MOD-MRM-009` | `UTP-MRM-001`..`UTP-MRM-005` |
| SWE.4 | `SWE4-MRM-001` | `GuardC` validates E2E/SecOC and dual-inverted enable, clips deceleration to the 4.0 m/s² aim (UN R157 Rev.1 5.5.2), and forces fail-safe default with Dem report on non-OK verdict. | `MOD-MRM-012`, `REQ-MRM-SAF-005`, `REQ-MRM-IF-002` | `UTP-MRM-007`, static analysis and branch coverage |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | `CH-MRM-002` | ISO 26262 safety chain record for fail-operational MRM, Safety Goal -> code guard | ASIL D *(illustrative)* | `REQ-MRM-SAF-001`..`006`; `HAZ-MRM-001`..`010` | Chain trace review |
| SYS.1 | `SYS1-MRM-002` | Safety Goal `SG-MRM-001`: prevent unintended deceleration or steering and loss of braking or steering; HARA and SOTIF trigger-condition analysis. | ASIL D *(illustrative)* / FTTI <=100–150 ms *(illustrative)* | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-004` | HARA and safety-goal review |
| SYS.2 | `SYS2-MRM-001` | TSRs: `ASIL B(D) + ASIL B(D)` *(illustrative Table 1 tuple)* independent evaluator, mismatch to MRM, FFI/DFA, independent supply/clock/CAN FD, `ECU-SY-SAFE` hard-wired gate. | `ASIL B(D) + ASIL B(D)` *(conditional)* / FTTI <=20 ms *(illustrative)* | `REQ-MRM-SAF-001`..`003`, `SYS2-MRM-002`, `SYS2-MRM-005` | `STP-MRM-006`, `STP-MRM-007`, DFA/FMEDA |
| SWE.1 | `SWE1-MRM-002` | Software safety requirements for source quarantine, timebase freeze, E2E/SecOC timeout reaction, watchdog dual-inverted state and MRM safe state. | ASIL D *(illustrative)* / FTTI <=20 ms *(illustrative)* | `REQ-MRM-SAF-002`, `REQ-MRM-SAF-003`, `REQ-MRM-SAF-005` | `ITP-MRM-004`, `ITP-MRM-007`, `ITP-MRM-008` |
| SWE.3 | `SWE3-MRM-002` | `MOD-MRM-006` diverse evaluator, `MOD-MRM-008` brake switchover, `MOD-MRM-010` watchdog and dual-inverted state, `MOD-MRM-011` EDR snapshot. | ASIL D *(illustrative)* / FTTI <=20 ms *(illustrative)* | `MOD-MRM-006`, `MOD-MRM-008`, `MOD-MRM-010`, `MOD-MRM-011` | `UTP-MRM-003`..`UTP-MRM-006` |
| SWE.4 | `SWE4-MRM-002` | Dual-inverted enable coherence check, saturating fault debounce, bounded deceleration demand and fail-safe default on any non-OK guard verdict. | ASIL D *(illustrative)* / FTTI <=20 ms *(illustrative)* | `MOD-MRM-012`, `REQ-MRM-SAF-001` | `UTP-MRM-007`, `UTP-MRM-008` |

### Non-Functional / Interface Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-MRM-003` | Non-functional and interface chain record for timing, ISO 23150, gPTP, E2E and diagnostics -> code guard | `REQ-MRM-PRF-001..005`; `REQ-MRM-IF-001..005`; `REQ-MRM-DIA-001..004` | Chain trace review |
| SYS.1 | `SYS1-MRM-003` | End-to-end timing, sensor supervision, gPTP timebase, ISO 23150 health and SOTIF impairment budgets with open skew calibration. | `REQ-MRM-PRF-001`..`003`, `REQ-MRM-ENV-005`, `SYS-MRM-003` | `ATP-MRM-001`, `ATP-MRM-002`, `ATP-MRM-004` |
| SYS.2 | `SYS2-MRM-003` | `gPTP` grandmaster redundancy, StbM, Qbv/Qci/FRER, MACsec, E2E/SecOC architecture, SOME/IP allow-list and FFI partition budgets. | `REQ-MRM-IF-002`..`005`, `SYS2-MRM-003`, `SYS2-MRM-005` | `STP-MRM-003`, `STP-MRM-005`, `ITP-MRM-003`..`005` |
| SWE.1 | `SWE1-MRM-003` | Consumer-owned timeout and safe-default reaction for periodic and event-based channels; DoIP/UDS `0x29` auth, DTC/EDR DID and signed manifest rules. | `REQ-MRM-IF-002`, `REQ-MRM-DIA-001`, `REQ-MRM-DIA-002`, `REQ-MRM-SEC-003` | `ITP-MRM-004`, `ITP-MRM-011`, `ITP-MRM-012` |
| SWE.3 | `SWE3-MRM-003` | `MOD-MRM-001` capability init, `MOD-MRM-003` timebase gate, `MOD-MRM-004` E2E/SecOC guard, `MOD-MRM-011` diagnostic and EDR writer. | `MOD-MRM-001`, `MOD-MRM-003`, `MOD-MRM-004`, `MOD-MRM-011` | `UTP-MRM-001`, `UTP-MRM-002`, `UTP-MRM-006` |
| SWE.4 | `SWE4-MRM-003` | Fixed-width unsigned CRC/counter and freshness checks, bounded loops, no dynamic allocation, WCET <=1.0 ms in 2 ms task *(illustrative)*. | `MOD-MRM-012`, `REQ-MRM-PRF-005`, `REQ-MRM-IF-002` | `UTP-MRM-007`, `UTP-MRM-008` |

### Hardware and Domain Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | `CH-MRM-004` | Hardware and domain chain record for independent supply, eFuse separation and environmental qualification, DOM -> HWE.3 | `REQ-MRM-ENV-001..005`; `REQ-MRM-SAF-003`; `ATP-MRM-016` | Chain trace review |
| DOM | `DOM-MRM-004` | Vehicle requires braking, steering and safe-state availability under single compute, single zone or single supply fault, with UN R10 EMC immunity. | `REQ-MRM-SAF-003`, `REQ-MRM-ENV-001`, `REQ-MRM-ENV-002` | `ATP-MRM-008`, `ATP-MRM-012`, `ATP-MRM-016` |
| SYS.1 | `SYS1-MRM-004` | Independent safety-plane goal and environmental qualification concept for L3 MRM with 10 s supply hold-up *(assumption)*. | `SYS-MRM-007`, `SYS-MRM-010`, `REQ-MRM-ENV-002` | `ATP-MRM-011`, `ATP-MRM-016` |
| SYS.2 | `SYS2-MRM-004` | Allocate independent unswitched 12 V branch, separate eFuse feeds, independent clock/CAN FD and hard-wired `ECU-SY-SAFE` gate; define thermal derate priority. | `SYS2-MRM-002`, `HWE-MRM-002`, `HWE-MRM-003`, `HWE-MRM-004` | `STP-MRM-007`, `STP-MRM-011` |
| HWE.1 | `HWE-MRM-001` | `HPC-ADAS` dual SoC partition class, lockstep safety MCU interface, HSM, MPU and time-space partitioning with AP SEooC assumptions. | `HWE-MRM-001`, `REQ-MRM-SAF-002`, `REQ-MRM-PRF-005` | Hardware architecture review |
| HWE.2 | `HWE-MRM-002` | Independent supply branch with 10 s hold-up *(assumption)*, eFuse separation for `ECU-CH-BBW` and `ECU-CH-BBW-RED`, and `ECU-SY-SAFE` dual-inverted hardware gate. | `HWE-MRM-002`, `HWE-MRM-003`, `REQ-MRM-ENV-002` | Supply dip, eFuse and watchdog fault injection |
| HWE.3 | `HWE-MRM-004` | UN R10, ISO 16750 / LV 124 qualification, thermal derate priority and illustrative power budgets across `HPC-ADAS`, `ZCU-*` and safety island. | `HWE-MRM-004`, `REQ-MRM-ENV-001`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004` | EMC and environmental chamber tests |

---

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart TD
  subgraph VEHICLE["Vehicle and driver context"]
    DRV["Driver availability and override"]
    ENV["ODD road weather and traffic"]
  end
  subgraph RIM["Zonal sensor rim"]
    SEN["Camera radar lidar and ultrasonic sensors"]
    ZONES["ZCU-FL ZCU-FR ZCU-RL ZCU-RR"]
  end
  subgraph BACKBONE["Backbone and timebase"]
    TSYNC["ECU-NW-TSYNC gPTP StbM"]
    SW["ECU-NW-SW Qbv Qci FRER MACsec"]
  end
  subgraph CENTRAL["HPC-ADAS primary channel"]
    DC["ECU-AD-DC mode arbitration"]
    SF["ECU-AD-SF ISO 23150 fusion"]
    ADS["ECU-AD-ADS ODD supervisor"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    CTRL["ECU-AD-CA and ECU-AD-CTRL evaluator"]
    SAFE["ECU-SY-SAFE hard wired gate"]
  end
  subgraph ACT["D2 actuation"]
    BBW["ECU-CH-BBW and ECU-CH-BBW-RED"]
    EPS["ECU-CH-EPS and ECU-CH-VDC"]
  end
  ENV --> SEN
  DRV --> ADS
  SEN --> ZONES
  ZONES --> SW
  TSYNC --> SW
  SW --> DC
  DC --> SF
  SF --> ADS
  ADS --> CTRL
  CTRL --> BBW
  CTRL --> EPS
  SAFE --> BBW
  SAFE --> EPS
```

## System Architecture Diagram

```mermaid
flowchart TD
  subgraph EDGE["Sensor rim and zonal controllers"]
    CAM["ECU-AD-CAM-F and ECU-AD-FR"]
    ZFL["ZCU-FL and ZCU-FR eFuse and TSN access"]
    ZRL["ZCU-RL and ZCU-RR eFuse and TSN access"]
  end
  subgraph NET["TSN backbone"]
    TSYNC["ECU-NW-TSYNC and ECU-NW-SW"]
    FW["ECU-NW-FW firewall"]
  end
  subgraph HPC["HPC-ADAS ASIL-D partition"]
    ADI["ADI sensor interface"]
    FH["SWC-MRM-FUSION-HEALTH"]
    ARB["SWC-MRM-ARBITER primary"]
  end
  subgraph SAFETY["SAFETY-ISLAND independent ASIL-D"]
    ARB2["SWC-MRM-ARBITER evaluator"]
    WDG["SWC-MRM-SI-WDG and ECU-SY-SAFE"]
    BSUP["SWC-MRM-BRAKE-SUP"]
    LIM["SWC-MRM-EPS-LIM"]
  end
  subgraph D2["D2 actuation and evidence"]
    BBW["ECU-CH-BBW and ECU-CH-BBW-RED"]
    EPS["ECU-CH-EPS"]
    EDR["ECU-SY-EDR and ECU-SY-DEM"]
  end
  CAM --> ZFL
  ZFL --> TSYNC
  ZRL --> TSYNC
  FW --> TSYNC
  TSYNC --> ADI
  ADI --> FH
  FH --> ARB
  ARB -- "E2E and SecOC request" --> ARB2
  ARB2 --> BSUP
  ARB2 --> LIM
  WDG --> BSUP
  WDG --> BBW
  BSUP --> BBW
  LIM --> EPS
  ARB2 --> EDR
  WDG --> EDR
```

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  START["Sensor acquisition and gPTP timestamps"]
  CAP["Check ADI capability vector and ISO 23150 health"]
  SYNC{"Timebase synced and holdover valid"}
  MIN{"Minimum sensor set available"}
  QUAR["Quarantine source and set degraded bitmask"]
  FUSE["Time aligned fusion and cross modality plausibility"]
  ODD{"ODD valid and evaluator agrees"}
  NOM["Bounded nominal motion request"]
  TD["Issue transition demand and monitor driver"]
  DRV{"Driver resumed within demand window"}
  MRM["Start MRM with aim within 4.0 mps2 and hazard lights"]
  STOP["Standstill deactivation EDR latch and restart lock"]
  START --> CAP
  CAP --> SYNC
  SYNC -- "No" --> QUAR
  SYNC -- "Yes" --> MIN
  MIN -- "No" --> QUAR
  MIN -- "Yes" --> FUSE
  QUAR --> ODD
  FUSE --> ODD
  ODD -- "Yes" --> NOM
  ODD -- "No" --> TD
  TD --> DRV
  DRV -- "Yes" --> NOM
  DRV -- "No" --> MRM
  NOM --> STOP
  MRM --> STOP
```

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  participant SEN as Sensor rim and ZCU gateways
  participant TSYNC as ECU-NW-TSYNC and StbM
  participant FH as SWC-MRM-FUSION-HEALTH
  participant ARB as SWC-MRM-ARBITER
  participant SUP as SWC-MRM-SI-WDG and evaluator
  participant BRAKE as SWC-MRM-BRAKE-SUP and ECU-CH-BBW-RED
  participant EDR as ECU-SY-EDR

  TSYNC->>FH: Sync status and capture timestamps
  SEN->>FH: ISO 23150 object and health interfaces
  FH->>FH: Minimum sensor set and plausibility gate
  alt Nominal ODD and synced
    FH->>ARB: Environmental model and ODD valid
    ARB->>SUP: Motion request with E2E counter and SecOC MAC
    SUP->>BRAKE: Verified brake request over isolated CAN FD
    BRAKE-->>SUP: Achieved deceleration and channel health
  else Degraded or ODD exit
    FH->>ARB: Degraded bitmask and ODD exit flag
    ARB->>SUP: MRM request with aim within 4.0 m/s2
    SUP->>BRAKE: MRM brake demand and backup readiness
    SUP->>EDR: MRM reason and decision hash snapshot
  end
```

## SWC and Software Architecture Diagram

```mermaid
flowchart TD
  subgraph AP["HPC-ADAS Adaptive Platform"]
    ADI["ADI sensor interface service adapter"]
    FH["SWC-MRM-FUSION-HEALTH"]
    ARB_P["SWC-MRM-ARBITER primary partition"]
    SOA["ModeArbitration SensorHealth ODDStatus MRMStatus"]
  end
  subgraph ISL["SAFETY-ISLAND Classic safety partition"]
    ARB_E["SWC-MRM-ARBITER independent evaluator"]
    BSUP["SWC-MRM-BRAKE-SUP"]
    LIM["SWC-MRM-EPS-LIM"]
    WDG["SWC-MRM-SI-WDG"]
  end
  subgraph MOD["SWE.3 modules"]
    M1["MOD-MRM-001 and MOD-MRM-002"]
    M3["MOD-MRM-003 and MOD-MRM-004"]
    M5["MOD-MRM-005 and MOD-MRM-006 and MOD-MRM-007"]
    M8["MOD-MRM-008 and MOD-MRM-009 and MOD-MRM-010"]
    M11["MOD-MRM-011 and MOD-MRM-012"]
  end
  ADI --> FH
  FH --> ARB_P
  ARB_P --> SOA
  ARB_P --> ARB_E
  ARB_E --> BSUP
  ARB_E --> LIM
  WDG --> BSUP
  FH --> M1
  FH --> M3
  ARB_P --> M5
  BSUP --> M8
  WDG --> M11
```

## State Flow and State Machine

```mermaid
stateDiagram-v2
  [*] --> BOOT_CALIB
  BOOT_CALIB --> L2_SUPERVISED: Sync valid and manifest signed
  BOOT_CALIB --> SAFE_STOP: Fatal calibration or manifest fault
  L2_SUPERVISED --> ADS_IN_ODD: L3 variant and fallback user ready
  L2_SUPERVISED --> DEGRADED: Sensor or timebase degraded
  ADS_IN_ODD --> TRANSITION_DEMAND: ODD exit or evaluator mismatch
  ADS_IN_ODD --> MRM: Severe failure immediate
  DEGRADED --> L2_SUPERVISED: Sources recover
  DEGRADED --> MRM: Recovery timeout in L3
  TRANSITION_DEMAND --> ADS_IN_ODD: Driver resumes
  TRANSITION_DEMAND --> MRM: Driver unresponsive after demand window
  MRM --> SAFE_STOP: Standstill and hazard lights active
  SAFE_STOP --> BOOT_CALIB: New engine start run cycle
```

## Module Design and Code-Level Design

```mermaid
flowchart TD
  PDU["E2E Profile 5 and SecOC PDU"]
  GUARD["MOD-MRM-004 E2eSecocGuard"]
  ENC["Dual inverted enable coherence"]
  DEB["Saturating fault debounce"]
  CLIP["Clip deceleration to 4.0 mps2 aim"]
  SW["MOD-MRM-008 BrakeSwitchover"]
  OUT["Verified brake and steering command"]
  DEM["MOD-MRM-011 Dem and EDR report"]
  SAFE["Fail safe default inhibit actuation"]
  PDU --> GUARD
  GUARD --> ENC
  ENC --> DEB
  DEB -- "Fault or mismatch" --> SAFE
  DEB -- "Verdict OK" --> CLIP
  CLIP --> SW
  SW --> OUT
  SAFE --> DEM
  OUT --> DEM
```

SWE.4 `MOD-MRM-012` `GuardC` concept snippet (MISRA C:2025 / CERT C-oriented; constants *(illustrative)*):

```c
#include <stdint.h>
#include <stdbool.h>

#define MRM_ENABLE_OK_U8         (0xAAU)
#define MRM_ENABLE_INV_U8        (0x55U)
#define MRM_DEBOUNCE_LIMIT_U8    (3U)
#define MRM_DECEL_LIMIT_MPS2_X10 (40U) /* 4.0 m/s2 UN R157 Rev.1 5.5.2 aim */

typedef enum {
  MRM_OK = 0,
  MRM_DEGRADED = 1,
  MRM_FAULT = 2
} MrmStatus;

typedef struct {
  uint16_t crc16;
  uint8_t  counter;
  uint8_t  dataId;
  uint8_t  secocOk;
} MrmGuardPdu;

typedef struct {
  uint8_t  enable;
  uint8_t  enableInv;
  uint8_t  faultDebounce;
  uint16_t decelReqX10;
} MrmGuardState;

static MrmGuardState mrmGuard;

static bool Mrm_Coherent(const MrmGuardState *s)
{
  return ((s != NULL) && (s->enable == MRM_ENABLE_OK_U8) &&
          (s->enableInv == MRM_ENABLE_INV_U8));
}

static MrmStatus Mrm_CheckPdu(const MrmGuardPdu *p, uint8_t dataId,
                              uint8_t lastCounter)
{
  uint8_t delta = 0U;
  MrmStatus st = MRM_FAULT;
  if (p != NULL) {
    if ((p->dataId == dataId) && (p->secocOk != 0U)) {
      delta = (uint8_t)(p->counter - lastCounter);
      if ((delta != 0U) && (delta <= MRM_DEBOUNCE_LIMIT_U8)) {
        st = (p->crc16 != 0U) ? MRM_OK : MRM_DEGRADED;
      }
    }
  }
  return st;
}

void Mrm_Guard(const MrmGuardPdu *p, uint8_t dataId, uint8_t lastCounter,
               uint16_t decelReqX10, uint8_t *demStatus)
{
  MrmStatus st = Mrm_CheckPdu(p, dataId, lastCounter);
  if (demStatus != NULL) {
    *demStatus = 0U;
  }
  if ((st == MRM_FAULT) || (!Mrm_Coherent(&mrmGuard))) {
    mrmGuard.faultDebounce = (uint8_t)(
      (mrmGuard.faultDebounce < MRM_DEBOUNCE_LIMIT_U8) ?
      (mrmGuard.faultDebounce + 1U) : MRM_DEBOUNCE_LIMIT_U8);
  } else {
    mrmGuard.faultDebounce = 0U;
  }
  if ((mrmGuard.faultDebounce >= MRM_DEBOUNCE_LIMIT_U8) ||
      (!Mrm_Coherent(&mrmGuard))) {
    mrmGuard.enable = 0U;
    mrmGuard.enableInv = 0U;
    mrmGuard.decelReqX10 = 0U;
    if (demStatus != NULL) {
      *demStatus = 1U;
    }
  } else {
    mrmGuard.decelReqX10 = (decelReqX10 <= MRM_DECEL_LIMIT_MPS2_X10) ?
                           decelReqX10 : MRM_DECEL_LIMIT_MPS2_X10;
    mrmGuard.enable = MRM_ENABLE_OK_U8;
    mrmGuard.enableInv = MRM_ENABLE_INV_U8;
  }
}
```

---

## Reality Cross-Check

- **Production versus forward-looking:** production L2+ ADAS is ASIL-D fail-silent without actuator redundancy *(assumption)*; the dual-compute `SAFETY-ISLAND`, `ECU-CH-BBW-RED` switchover and hands-off MRM chain are forward-looking L3/L4 and require OEM HARA, DFA and UN R157 type approval before any production claim.
- **ASIL decomposition:** ISO 26262-9:2018 Table 1 permits `ASIL D -> ASIL B(D) + ASIL B(D)`, `ASIL C(D) + ASIL A(D)` or `ASIL D(D) + QM(D)`, while 5.4.3 requires DFA evidence of technical independence, 5.4.4 requires each decomposed requirement to comply by itself and 5.4.5 keeps random hardware failure evaluation unchanged. Homogenous redundancy alone does not lower ASIL.
- **SEooC and FFI:** AUTOSAR AP R24-11 is at best an SEooC; ASIL-D labels on AP-hosted `ECU-AD-DC`/`SF`/`PLN`/`ADS` partitions are integration-dependent until shared GPU/NPU/DDR FFI and time-space partitioning are demonstrated.
- **Sensor interfaces:** ISO 23150-20:2026 and `ara::adi::sensoritf` provide standardised performance, health and calibration interfaces; raw coax video and raw point clouds are outside ISO 23150; `CapabilityVector` optional elements are fixed at init.
- **E2E and timebase:** AUTOSAR E2E protects periodic or semi-periodic data, provides detection only and needs consumer-owned timeout reactions; the +/-500 ns gPTP AVB target is not an automotive capture-skew guarantee, so <1 ms skew and 100 ms holdover remain *(assumption)* pending per-sensor measurement.
- **Regulatory status:** UN R157 Rev.1 5.4/5.5 timing and deceleration aim are sourced; UN R152 Supplement 6 draft paras 5.4.4.1–5.4.4.3 were adopted at WP.29 session 199 in June 2026 with entry into force pending and a 12-month transition allowance.
- **Canonical census:** `ECU-AD-SAFETY-ISLAND` is a role alias for `ECU-AD-CA` and `ECU-AD-CTRL`; `SAFETY-ISLAND` is the canonical host token and no 154th ID is introduced.
- **Open calibration gaps:** (1) OEM HARA and exact Table 1 decomposition tuple with DFA; (2) measured camera exposure/rolling-shutter, radar chirp and LiDAR scan timestamp skew replacing the <1 ms *(assumption)*; (3) gPTP grandmaster redundancy and 100 ms holdover validation; (4) safety-island 10 s independent supply hold-up; (5) UN R157 01-series ODD speed/road limits per market and UN R152 Supp 6 entry-into-force date; (6) OEM DTC numbers, DID/RID assignments, RXSWIN and EDR trigger set; (7) `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` feature and calibration freeze.

## References

1. ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
4. UNECE UN Regulation No. 157 Rev.1 (01 series of amendments, 2025) — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
5. UNECE WP.29 ECE/TRANS/WP.29/2026/84, Proposal for Supplement 6 to the 02 series of amendments to UN Regulation No. 152 (AEBS) — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
6. ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
7. AUTOSAR AP R24-11 Specification of Sensor Interfaces and Explanation of Adaptive Platform Design — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` — accessed 2026-12-26.
8. AUTOSAR FO R24-11 E2E Protocol Specification and Explanation of Time Sensitive Network features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
9. ISO/SAE 21434:2021, UN R155 / R156, ISO 14229-1, ISO 13400-2 — `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` · `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26.
10. [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and [D3 web-evidence reality cross-check](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
