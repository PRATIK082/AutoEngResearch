# Level Chain - ADAS/AD Domain (DOM -> SWE.4)

**Status:** Draft (illustrative ASIL, FTTI, timing, DTC and threshold values labelled; confirm against OEM HARA, SOTIF analysis and project-specific architecture)  
**Owner:** ADAS/AD domain architect / ECU-ADAS-DC owner  
**Level chain:** DOM -> SYS.1 -> SYS.2 -> HWE -> SWE.1 -> SWE.2 -> SWE.3 -> SWE.4  
**Canonical anchors:** `REQ-ADAS-PERCEPT-001..012`, `REQ-ADAS-PLAN-001..012`, `REQ-ADAS-VIF-001..014`, `REQ-ADAS-DMS-001..012`, `IF-ADAS-PERCEPT-*`, `IF-ADAS-PLAN-*`, `IF-ADAS-VIF-*`, `IF-ADAS-DMS-*`, `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`, `SWC-ADAS-VIF`, `SWC-ADAS-DMS`, `SG-ADAS-01..04`, `SCN-ADAS-*`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1 SYS.1-SYS.5, HWE.1-HWE.4, SWE.1-SWE.6; ISO 26262:2018; ISO 21448:2022; ISO/SAE 21434:2021; ISO 14229-1; ISO 11898; AUTOSAR Classic/Adaptive; ISO 24089; MISRA C:2025; CERT C)

## 1. Feature scope and assumptions

This level chain expresses the ADAS/AD domain stack from vehicle/domain intent down to module design and code-level safety patterns for ECU-ADAS-DC, covering perception, sensor fusion, behaviour/trajectory planning, parking and low-speed manoeuvres, driver monitoring (DMS), the camera/radar/LiDAR/ultrasonic sensor suite, and the vehicle interface and safety island. It follows the processing chain sense -> time-synchronise -> perceive -> fuse -> localise -> check ODD and sensor health -> predict -> plan -> safety-check -> request motion -> actuate, with the driver or the safety island as fallback depending on SAE J3016 level (L0-L2 driver fallback; L3 conditional automation with a fallback-ready user and minimal risk manoeuvre; L4-L5 ADS fallback outside the current ECU baseline). Actuation, brake hydraulics, steering motor drive, power distribution and HMI rendering remain in the chassis, body and cockpit domains.

**ID provenance (honest statement).** The `REQ-ADAS-FUNC-001`, `REQ-ADAS-PERF-001`, `REQ-ADAS-SAFE-001`, `REQ-ADAS-SOTIF-001`, `REQ-ADAS-SEC-001`, `REQ-ADAS-DIAG-001`, `REQ-ADAS-IF-001`, `REQ-ADAS-ENV-001` and `REQ-ADAS-REG-001` identifiers printed in `book/02-domains/adas/README.md` section 6 are **illustrative patterns only**; no `REQ-ADAS-*` / `SCN-ADAS-*` block is allocated to that README. Every requirement row below therefore traces to **existing canonical IDs** defined in `ecus/adas-domain-controller/README.md`, `ecus/adas-domain-controller/architecture.md`, `ecus/adas-domain-controller/requirements-trace.md` and `ecus/adas-domain-controller/swcs/SWC-ADAS-*.md`. The chain IDs introduced here (`CH-ADAS-NNN` document ID and `DOM/SYS1/SYS2/HWE/SWE1/SWE2/SWE3/SWE4/NFR/IF/SF/SEC/ALG-ADAS-NNN` level tags) are additive and do not collide with those canonical IDs.

**Non-goals and assumptions.** This document is an engineering decomposition, not an ISO 26262 safety assessment, HARA, ASIL allocation or homologation approval. All ASILs, FTTIs, cycle times, debounce windows, DTC topics, pin assignments and current limits are `(illustrative)` unless quoted from a cited standard. Repository convention follows `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`: SWE.3 = module/detailed design and SWE.4 = code-level design and implementation constructs (ASPICE 4.1 assigns unit construction to SWE.3 and unit verification to SWE.4).

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

## Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-ADAS-001 | DOM | The ADAS/AD domain shall declare its ODD (road type, speed, weather, visibility, time of day and traffic characteristics) and map SAE J3016 levels L0-L5 to driver or ADS fallback responsibility before feature activation. | ODD and fallback role determine degradation and MRM obligations; ISO 21448 SOTIF and SAE J3016 define the boundary. | QM / High | `REQ-ADAS-PLAN-007`; `REQ-ADAS-PERCEPT-006` | Domain design inspection / ODD review | `SCN-ADAS-PLAN-004`; `SCN-ADAS-PERCEPT-004` |
| DOM-ADAS-002 | DOM | The domain shall satisfy applicable regulatory obligations for its markets (UN R157 ALKS including MRM lane-change capability above 60 km/h where claimed, EU GSR AEB/LKA/ISA/DDAW/ADDW/EDR, UN R155 cybersecurity and UN R156 software update). | Homologation and type-approval constraints are domain-level inputs, not ECU-only choices. | QM / High | `REQ-ADAS-VIF-011`; `REQ-ADAS-DMS-005`; `REQ-ADAS-PLAN-011` | Regulatory gap review / Inspection | `SCN-ADAS-VIF-008`; `SCN-ADAS-PLAN-002` |
| DOM-ADAS-003 | DOM | The domain shall respect cross-domain ownership: chassis executes braking and steering, powertrain executes torque and park, body/zonal owns power, cleaning and telltale hardware, connectivity owns V2X/GNSS/map delivery, and ADAS/AD supplies E2E-protected requests and HMI content. | Prevents duplicated authority and undefined arbitration between domains. | QM / High | `REQ-ADAS-VIF-001`; `REQ-ADAS-VIF-004`; `REQ-ADAS-VIF-008` | Interface review / Vehicle integration test | `SCN-ADAS-VIF-001`; `SCN-ADAS-VIF-002` |

## Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-ADAS-001 | SWE.1 / SWE.3 | The perception and fusion pipeline shall ingest camera, radar, LiDAR and ultrasonic data, verify stream integrity and sequence, align timestamps to the gPTP controller time base, drop stale frames and publish a fused environment model with covariance, lane/free-space descriptors and health flags. | A single time-aligned world model is the input to every ADAS function; stale or unsynchronised data is a SOTIF and safety hazard. | ASIL B (illustrative) | `REQ-ADAS-PERCEPT-001`; `REQ-ADAS-PERCEPT-002`; `REQ-ADAS-PERCEPT-003`; `REQ-ADAS-PERCEPT-008`; `IF-ADAS-PERCEPT-001`..`IF-ADAS-PERCEPT-008` | SIL / HIL / Sensor replay | `SCN-ADAS-PERCEPT-001`; `SCN-ADAS-PERCEPT-002`; `SCN-ADAS-PERCEPT-003` |
| ALG-ADAS-002 | SWE.1 / SWE.3 | Fusion shall apply cross-modality plausibility and kinematic consistency checks with debounce and hysteresis to reject phantom targets and shall track confirmed objects with state estimate, covariance and track age. | Single-modality false positives can cause unintended braking; false negatives can suppress AEB. | ASIL B (illustrative) | `REQ-ADAS-PERCEPT-004`; `SCN-ADAS-PERCEPT-005` | SIL scenario test / Fault injection | `SCN-ADAS-PERCEPT-004`; `SCN-ADAS-PERCEPT-005` |
| ALG-ADAS-003 | SWE.1 / SWE.3 | Planning shall generate a dynamically feasible trajectory and motion request within the configured acceleration, jerk and lane envelope, providing ACC gap control, LKA lane centring, AEB emergency deceleration and low-speed parking path requests. | Common planning core enforces consistent behaviour across L1/L2 assistance, active safety and parking manoeuvres. | ASIL D (illustrative) | `REQ-ADAS-PLAN-001`; `REQ-ADAS-PLAN-002`; `REQ-ADAS-PLAN-003`; `REQ-ADAS-PLAN-004`; `IF-ADAS-PLAN-006` | SIL / HIL / Vehicle test | `SCN-ADAS-PLAN-001`; `SCN-ADAS-PLAN-002` |
| ALG-ADAS-004 | SYS.2 / SWE.3 | Arbitration shall rank driver brake/steer and ESC/ABS intervention above AEB, then ACC/LKA, then parking/comfort; DMS shall time-filter and debounce gaze, PERCLOS and distraction indicators, and planning shall execute takeover escalation or MRM when driver response is absent. | Driver override is the highest-authority fallback; debounce avoids nuisance warnings while detecting genuine drowsiness. | ASIL D / ASIL B (illustrative) | `REQ-ADAS-PLAN-007`; `REQ-ADAS-PLAN-008`; `REQ-ADAS-VIF-004`; `REQ-ADAS-VIF-006`; `REQ-ADAS-DMS-003`; `REQ-ADAS-DMS-005` | HIL / Driver-in-loop test | `SCN-ADAS-PLAN-003`; `SCN-ADAS-PLAN-007`; `SCN-ADAS-DMS-002`; `SCN-ADAS-VIF-002` |

## Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-ADAS-001 | SYS.1 / SYS.2 | The sense-to-actuation request path shall complete within 150 ms (illustrative), with a 50 ms perception/fusion cycle (illustrative), planning result within 20 ms of a fresh fused model (illustrative), safety-island approval within 2-5 ms (illustrative) and VIF forwarding within 20 ms and jitter <= 5 ms (illustrative). | End-to-end latency directly bounds achievable FTTI and braking distance; budgets must be HARA-derived for production. | ASIL D (illustrative) | `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-PLAN-010`; `REQ-ADAS-VIF-013`; `REQ-ADAS-PERCEPT-008` | Timing analysis / HIL / WCET measurement | `SCN-ADAS-PLAN-008`; `SCN-ADAS-PERCEPT-008` |
| NFR-ADAS-002 | SWE.1 / SWE.3 | DMS shall publish `DriverState` at 10 Hz (illustrative) with frame-to-output latency <= 150 ms (illustrative) and shall report execution overruns and missed deadlines to Platform Health Management. | Takeover-readiness decisions are invalid if driver state lags the scene. | ASIL B (illustrative) | `REQ-ADAS-DMS-004`; `REQ-ADAS-DMS-011`; `IF-ADAS-DMS-005` | SIL / Timing measurement | `SCN-ADAS-DMS-001`; `SCN-ADAS-DMS-005` |
| NFR-ADAS-003 | SYS.2 / SWE.3 | Safety cycles shall be statically budgeted in CPU time, RAM and ROM (illustrative: PERCEPT 50 ms cycle split 10 ingest + 30 inference + 8 fusion + 2 publish; no dynamic allocation in safety units), and non-safety loads shall be shed before safety deadlines are missed. | Mixed-criticality SoC requires temporal and spatial isolation with bounded resource use. | ASIL D / QM (illustrative) | `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-VIF-014`; `REQ-ADAS-PLAN-010`; `SWC-ADAS-VIF` | WCET / Resource analysis / PHM fault injection | `SCN-ADAS-PERCEPT-008`; `SCN-ADAS-VIF-007` |

## Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-ADAS-001 | SYS.2 / SWE.2 | Sensor interfaces shall carry camera frames (GMSL/MIPI CSI-2), radar detection sets (CAN FD or Ethernet), LiDAR point clouds (1000BASE-T1), ultrasonic ranges (CAN FD/LIN via parking ECU) and gPTP time-base status with timeouts (illustrative: radar 60 ms, LiDAR/ultrasonic 150 ms, sync loss 150 ms) and E2E/CRC where supported. | Sensor diversity and link supervision are the foundation for degraded-mode detection. | ASIL B (illustrative) | `IF-ADAS-PERCEPT-001`; `IF-ADAS-PERCEPT-002`; `IF-ADAS-PERCEPT-003`; `IF-ADAS-PERCEPT-004`; `IF-ADAS-PERCEPT-005`; `REQ-ADAS-PERCEPT-001` | Interface test / HIL / Bus fault injection | `SCN-ADAS-PERCEPT-001`; `SCN-ADAS-PERCEPT-002`; `SCN-ADAS-PERCEPT-006` |
| IF-ADAS-002 | SYS.2 / SWE.2 | `FusedEnvironmentModel`, `SensorHealthStatus`, `DriverState` and `FeatureStatus` shall be published over Adaptive AUTOSAR `ara::com` / SOME/IP with sequence counters, timestamps and E2E where required; `MotionRequest`, `SafetyRelease` and vehicle feedback shall use CAN FD with AUTOSAR E2E profile CRC, alive counter and data ID (ISO 11898-1/2). | Service-oriented SoC communication and hard real-time vehicle buses need distinct protection and supervision. | ASIL D (illustrative) | `IF-ADAS-PLAN-001`; `IF-ADAS-PLAN-006`; `IF-ADAS-PLAN-007`; `IF-ADAS-PLAN-008`; `IF-ADAS-VIF-002`; `IF-ADAS-VIF-003`; `REQ-ADAS-PLAN-009` | Integration test / E2E fault injection | `SCN-ADAS-PLAN-006`; `SCN-ADAS-VIF-003`; `SCN-ADAS-VIF-004` |
| IF-ADAS-003 | SYS.2 / SWE.1 | Diagnostics shall provide UDS over DoIP/ISO-TP (ISO 14229-1:2026, ISO 13400-2:2025), services 0x10/0x11/0x14/0x19/0x22/0x27/0x29/0x2E/0x31/0x34-0x37/0x3E/0x85, sensor alignment and self-test routines, and DTCs with freeze-frame context after debounced sensor, E2E, planning, firewall or configuration faults. | Service and calibration access must be authenticated and fault context must support field analysis and SOTIF monitoring. | QM / High | `IF-ADAS-VIF-008`; `IF-ADAS-VIF-012`; `REQ-ADAS-VIF-011`; `REQ-ADAS-VIF-012`; `REQ-ADAS-PERCEPT-011`; `REQ-ADAS-PLAN-011` | Diagnostic conformance test / Bench test | `SCN-ADAS-VIF-008`; `SCN-ADAS-PERCEPT-007` |
| IF-ADAS-004 | SYS.2 / SWE.2 | DMS shall expose NIR frame input, IR illumination setpoint/current feedback, `DriverState` and `DmsWarning` ports with validity, timestamp and timeout supervision, and shall not export raw cabin images. | Driver-state consumers require explicit validity and privacy-preserving interfaces. | ASIL B (illustrative) | `IF-ADAS-DMS-001`; `IF-ADAS-DMS-002`; `IF-ADAS-DMS-005`; `REQ-ADAS-DMS-004`; `REQ-ADAS-DMS-008` | Integration test / Privacy audit | `SCN-ADAS-DMS-004`; `SCN-ADAS-DMS-006` |
| IF-ADAS-005 | SWE.4 | Every code-level interface read of safety-relevant data shall validate E2E CRC, alive counter, data ID, freshness timestamp and range before use, and shall write the no-request or degraded default on validation failure with a Dem event report. | Defensive consumer-side checks prevent corrupted or stale data from reaching actuation. | ASIL D (illustrative) | `REQ-ADAS-PLAN-009`; `REQ-ADAS-PLAN-006`; `REQ-ADAS-VIF-002`; `REQ-ADAS-VIF-007` | Unit test / Static analysis / Fault injection | `SCN-ADAS-PLAN-006`; `SCN-ADAS-VIF-003` |

## Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-ADAS-001 | SYS.1 | Safety Goal SG-ADAS-01: avoid unintended longitudinal or lateral motion request or actuation beyond driver intent and the vehicle-dynamics envelope (illustrative ASIL D from HARA; FTTI <= 150 ms illustrative, to be HARA-derived). | Unintended acceleration, braking or steering is the highest-severity ADAS hazard. | ASIL D (illustrative) | `SG-ADAS-01`; `REQ-ADAS-PLAN-005`; `REQ-ADAS-VIF-005`; `SCN-ADAS-PLAN-005` | HARA / FTA / HIL fault injection | `SCN-ADAS-PLAN-005`; `SCN-ADAS-VIF-005` |
| SF-ADAS-002 | SYS.1 | Safety Goal SG-ADAS-02: prevent loss of a required AEB deceleration request on a confirmed in-path hazard (illustrative ASIL D; FTTI <= 150 ms illustrative). | Failure to brake for a confirmed obstacle defeats the intended safety intervention. | ASIL D (illustrative) | `SG-ADAS-02`; `REQ-ADAS-PLAN-004`; `REQ-ADAS-PLAN-005`; `REQ-ADAS-VIF-005` | FTA / HIL scenario test | `SCN-ADAS-PLAN-002` |
| SF-ADAS-003 | SYS.2 | TSR: decompose SG-ADAS-01 into an independent ASIL B(D) primary planning/request leg and an ASIL B(D) safety-island monitor plus VIF actuator firewall (illustrative), enforcing a valid `SafetyRelease`, envelope/plausibility check, zero-request default on missing approval, driver/ESC override priority and MRM/controlled stop with FFI via hypervisor isolation. | ASIL decomposition requires demonstrated independence and dependent-failure analysis per ISO 26262-9. | ASIL B(D) + ASIL B(D) -> D (illustrative) | `REQ-ADAS-PLAN-005`; `REQ-ADAS-PLAN-006`; `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-006`; `REQ-ADAS-VIF-010`; `SWC-ADAS-VIF` | DFA / FFI review / HIL fault injection | `SCN-ADAS-PLAN-005`; `SCN-ADAS-VIF-005`; `SCN-ADAS-VIF-002` |
| SF-ADAS-004 | SWE.1 | SSR: software shall supervise sensor liveness, E2E/CRC, blockage, glare, calibration validity, time-sync quality, fused-model freshness, driver state and planning deadlines, and shall publish health/degradation and reduced-ODD flags with DTC requests after debounce (illustrative debounce 2-4 s for driver warnings, 500 ms for critical loss). | Early detection of invalid inputs prevents stale or misleading model use. | ASIL B / ASIL D (illustrative) | `REQ-ADAS-PERCEPT-005`; `REQ-ADAS-PERCEPT-006`; `REQ-ADAS-PERCEPT-008`; `REQ-ADAS-DMS-006`; `REQ-ADAS-PERCEPT-011`; `IF-ADAS-PERCEPT-008` | SIL / Unit test / HIL fault injection | `SCN-ADAS-PERCEPT-004`; `SCN-ADAS-PERCEPT-006`; `SCN-ADAS-DMS-004` |
| SF-ADAS-005 | SYS.1 / SWE.1 | SOTIF safety measure (ISO 21448): detect and report triggering conditions (fog, low sun, spray, snow, sensor contamination, heavy occlusion, out-of-domain objects, sunglasses or face covering for DMS) and withdraw or reduce speed/ODD when validated performance is unavailable. | Functional insufficiencies without E/E malfunction are outside ISO 26262 and require a separate SOTIF argument. | ASIL B / SOTIF (illustrative) | `REQ-ADAS-PERCEPT-007`; `REQ-ADAS-DMS-007`; `REQ-ADAS-PLAN-007` | Scenario-based SOTIF validation / Field monitoring | `SCN-ADAS-PERCEPT-004`; `SCN-ADAS-DMS-008`; `SCN-ADAS-PLAN-004` |
| SF-ADAS-006 | SWE.3 | Module safety mechanism: the request-guard runnable shall validate candidate motion request against input validity, vehicle-dynamics envelope, freshness and matching `SafetyRelease`, and block any out-of-envelope request by transitioning to zero-request/standby with a diagnostic event. | Module-level independent check is the software realisation of the TSR before the VIF firewall. | ASIL D (illustrative) | `REQ-ADAS-PLAN-005`; `REQ-ADAS-PLAN-006`; `REQ-ADAS-VIF-005`; `SWC-ADAS-PLAN`; `SWC-ADAS-VIF` | Unit test / SIL / Branch coverage | `SCN-ADAS-PLAN-005`; `SCN-ADAS-VIF-005` |
| SF-ADAS-007 | SWE.4 | Code-level safety guard: safety-critical enable shall use dual-inverted storage (0xA5U / 0x5AU), E2E CRC and alive counter shall be checked before any `Rte_Write`, loops shall be bounded and Dem failure status shall be reported on guard violation. | Defensive code patterns implement MISRA C:2025 / CERT C discipline and detect single-point corruption. | ASIL D (illustrative) | `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-002`; `REQ-ADAS-PLAN-009`; `REQ-ADAS-VIF-007` | Static analysis / Unit test / Fault injection | `SCN-ADAS-VIF-003`; `SCN-ADAS-VIF-005` |

## Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-ADAS-001 | HWE.1 | The sensor-suite hardware baseline shall provide camera links (GMSL/coax or MIPI CSI-2), radar CAN FD or Automotive Ethernet links, LiDAR 1000BASE-T1, ultrasonic via parking ECU (CAN FD/private/LIN), and a cabin NIR DMS camera with IR illumination current and duty-cycle limits (illustrative; exact pin numbers and current limits are OEM/sensor-datasheet dependent). | Physical sensor interfaces and optical/IR limits determine achievable availability and SOTIF boundaries. | ASIL B / QM (illustrative) | `IF-ADAS-PERCEPT-001`; `IF-ADAS-PERCEPT-002`; `IF-ADAS-PERCEPT-003`; `IF-ADAS-PERCEPT-004`; `IF-ADAS-DMS-001`; `IF-ADAS-DMS-002`; `REQ-ADAS-DMS-001` | Schematic inspection / Sensor bench test / EMC test | `SCN-ADAS-PERCEPT-001`; `SCN-ADAS-DMS-004` |
| HWE-ADAS-002 | HWE.2 | ECU-ADAS-DC shall integrate a heterogeneous compute SoC (CPU/GPU/NPU/ISP), a lockstep safety island or external safety MCU, ECC/parity memory where supported, an external watchdog/PMIC with error-pin supervision, KL30/KL15 supplies and redundant supply/inhibit paths for L3 fallback (illustrative baseline; not a selected BOM). | Mixed-criticality consolidation requires hardware separation and independent supervision of the safety path. | ASIL D (illustrative) | `REQ-ADAS-VIF-014`; `REQ-ADAS-VIF-010`; `REQ-ADAS-VIF-005`; `SWC-ADAS-VIF` | Hardware architecture review / Bench fault injection | `SCN-ADAS-VIF-007`; `SCN-ADAS-PERCEPT-008` |
| HWE-ADAS-003 | HWE.3 | Hardware safety mechanisms shall include lockstep core comparison, independent clock/reset/power domains for the safety island, PMIC/watchdog error-pin reset, hardware-gated actuator request release and undervoltage inhibit of any motion-request forwarding until self-test and policy load complete. | Independent hardware mechanisms detect random hardware faults and prevent unsafe actuation at power-up or undervoltage. | ASIL D (illustrative) | `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-014`; `REQ-ADAS-VIF-012`; `SG-ADAS-01` | FMEDA / Fault injection / Bench test | `SCN-ADAS-VIF-005`; `SCN-ADAS-VIF-007` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-ADAS-001 | SYS.1 | The vehicle shall provide ADAS/AD functions (AEB, ACC, LKA/lane centring, active safety, parking and low-speed manoeuvres, DMS warnings) within the declared ODD, using fused multi-modal perception and E2E-protected requests to chassis/powertrain/body. | Customer-visible vehicle capability expressed before ECU allocation. | ASIL D (illustrative) | `REQ-ADAS-PERCEPT-001`; `REQ-ADAS-PLAN-001`; `REQ-ADAS-PLAN-002`; `REQ-ADAS-PLAN-003`; `REQ-ADAS-PLAN-004` | Vehicle test / HIL | `SCN-ADAS-PLAN-001`; `SCN-ADAS-PLAN-002` |
| SYS1-ADAS-002 | SYS.1 | On ODD exit, unrecoverable sensor degradation, driver non-response to takeover request or safety-supervision rejection, the vehicle shall escalate warnings and execute driver handover or a minimal risk manoeuvre to a controlled stop without violating the vehicle envelope. | Vehicle-level fallback goal for L2 driver supervision and L3 conditional automation. | ASIL D (illustrative) | `REQ-ADAS-PLAN-006`; `REQ-ADAS-PLAN-007`; `REQ-ADAS-VIF-006`; `REQ-ADAS-DMS-005`; `SG-ADAS-01` | HIL / Vehicle test / Scenario simulation | `SCN-ADAS-PLAN-004`; `SCN-ADAS-PLAN-007` |
| SYS2-ADAS-001 | SYS.2 | The system shall allocate ingestion, fusion and health to `SWC-ADAS-PERCEPT`, behaviour/trajectory planning and supervision handshake to `SWC-ADAS-PLAN`, driver state to `SWC-ADAS-DMS`, and vehicle-state acquisition, arbitration, actuator firewall and gateway/FFI to `SWC-ADAS-VIF`, with independent monitor and release on the safety island. | Maps vehicle functions to concrete ECU/SWC boundaries per ASPICE SYS.3. | ASIL D / ASIL B (illustrative) | `SWC-ADAS-PERCEPT`; `SWC-ADAS-PLAN`; `SWC-ADAS-DMS`; `SWC-ADAS-VIF`; `REQ-ADAS-VIF-004`; `REQ-ADAS-VIF-005` | Architecture inspection / Integration test | `SCN-ADAS-VIF-001`; `SCN-ADAS-VIF-005` |
| SYS2-ADAS-002 | SYS.2 / SYS.3 | The system shall enforce a default-deny whitelist of services, PDUs, directions, rates and timeouts between the compute SoC and vehicle buses, isolate QM and safety partitions in memory, CPU time, interrupts and device access, and deploy VIF and the safety monitor on the ASIL D safety island/MCU. | FFI and gateway boundary are preconditions for ASIL decomposition and mixed-criticality coexistence. | ASIL B(D) + ASIL B(D) (illustrative) | `REQ-ADAS-VIF-010`; `REQ-ADAS-VIF-005`; `IF-ADAS-VIF-008`; `SG-ADAS-01` | DFA / FFI review / Penetration test | `SCN-ADAS-VIF-005`; `SCN-ADAS-VIF-008` |
| SYS2-ADAS-003 | SYS.2 | The system shall connect sensor suite, ADAS DC, chassis, powertrain, body, cockpit, connectivity and platform domains over GMSL/MIPI CSI-2, 1000BASE-T1 with gPTP, CAN FD with E2E, and UDS/DoIP diagnostics, with defined power-mode and low-voltage inhibit behaviour. | System-level network and power interfaces must be specified before SWC/HWE design. | ASIL D / QM (illustrative) | `REQ-ADAS-VIF-001`; `REQ-ADAS-VIF-008`; `REQ-ADAS-VIF-013`; `REQ-ADAS-VIF-014`; `IF-ADAS-VIF-003` | Network integration test / HIL | `SCN-ADAS-VIF-001`; `SCN-ADAS-VIF-004`; `SCN-ADAS-VIF-007` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-ADAS-001 | SWE.1 | PERCEPT software shall verify sensor stream integrity and sequence, time-align samples to the controller time base, run detection/tracking/fusion and plausibility, supervise health and SOTIF triggers, load signed calibration/model metadata and publish `FusedEnvironmentModel` and `SensorHealthStatus` with E2E protection. | Turns SYS.2 perception allocation into verifiable software requirements (SSR). | ASIL B (illustrative) | `REQ-ADAS-PERCEPT-001`; `REQ-ADAS-PERCEPT-002`; `REQ-ADAS-PERCEPT-003`; `REQ-ADAS-PERCEPT-004`; `REQ-ADAS-PERCEPT-005`; `REQ-ADAS-PERCEPT-010` | SIL / Unit test | `SCN-ADAS-PERCEPT-001`; `SCN-ADAS-PERCEPT-007` |
| SWE1-ADAS-002 | SWE.1 | PLAN and VIF software shall validate every candidate `MotionRequest` against input validity, dynamics envelope, freshness and matching `SafetyRelease`, output a zero-request default when approval or deadlines are missed, and protect all motion requests with AUTOSAR E2E CRC, counter and data ID. | Software safety requirements realising SG-ADAS-01 and SG-ADAS-02. | ASIL D (illustrative) | `REQ-ADAS-PLAN-005`; `REQ-ADAS-PLAN-006`; `REQ-ADAS-PLAN-009`; `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-002` | SIL / Unit test / E2E fault injection | `SCN-ADAS-PLAN-005`; `SCN-ADAS-PLAN-006`; `SCN-ADAS-VIF-003` |
| SWE2-ADAS-001 | SWE.2 | Software architecture shall deploy PERCEPT, PLAN and DMS as Adaptive AUTOSAR applications using `ara::com`, `ara::exec`, `ara::phm`, `ara::tsync` and `ara::ucm` in the compute safety VM, and deploy VIF CAN FD/E2E/Dem/Dcm/WdgM on the Classic AUTOSAR safety MCU, with the independent safety-island monitor guarding the single controlled `MotionRequest` path. | Matches heterogeneous SoC + safety MCU partitioning and enforces FFI. | ASIL D / ASIL B (illustrative) | `SWC-ADAS-PERCEPT`; `SWC-ADAS-PLAN`; `SWC-ADAS-DMS`; `SWC-ADAS-VIF`; `REQ-ADAS-VIF-010`; `IF-ADAS-PLAN-006` | Architecture inspection / Integration test | `SCN-ADAS-VIF-001`; `SCN-ADAS-VIF-005` |
| SWE3-ADAS-001 | SWE.3 | Module design shall define runnables, state machines, timing-protected double-buffered snapshots, bounded ring buffers for sensor frames, debounce counters, configured SOTIF trigger flags, explicit return codes (`OK`, `INVALID_INPUT`, `E2E_FAIL`, `TIMEOUT`, `ENVELOPE_VIOLATION`, `RELEASE_DENIED`) and Dem reporting for each safety-related SWC. | Detailed design must make data flow, error handling and WCET/RAM budgets inspectable before coding. | ASIL D / ASIL B (illustrative) | `REQ-ADAS-PLAN-005`; `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-VIF-012`; `REQ-ADAS-DMS-003`; `SWC-ADAS-PLAN` | Unit design review / Unit test | `SCN-ADAS-PLAN-005`; `SCN-ADAS-PERCEPT-008`; `SCN-ADAS-DMS-003` |
| SWE4-ADAS-001 | SWE.4 | Implementation shall use static allocation only, bounded loops, explicit initialisation, range-checked array indexing, dual-inverted storage for safety-critical enables, E2E CRC/counter/data ID verification before `Rte_Write`, and Dem failure reporting; code shall comply with MISRA C:2025 and CERT C rules applicable to the language used. | Prevents dynamic memory faults, out-of-bounds access and silent stale/corrupted actuation. | ASIL D (illustrative) | `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-002`; `REQ-ADAS-PLAN-009`; `REQ-ADAS-VIF-007` | Static analysis / MISRA check / Unit test | `SCN-ADAS-VIF-003`; `SCN-ADAS-VIF-005` |

## Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-ADAS-001 | SYS.2 / SWE.1 | The controller shall verify authenticity and integrity of software, perception/planning/DMS models, maps and calibration packages before activation using an HSM-backed secure boot and signed pinned triple, with A/B slots and rollback per UN R156 and ISO 24089. | Tampered models or calibration can silently disable safety or SOTIF measures. | QM / High | `REQ-ADAS-PERCEPT-010`; `REQ-ADAS-PLAN-012`; `REQ-ADAS-DMS-009`; `REQ-ADAS-DMS-012`; `IF-ADAS-PERCEPT-009` | Secure boot test / Signature negative test | `SCN-ADAS-PERCEPT-007`; `SCN-ADAS-DMS-007` |
| SEC-ADAS-002 | SYS.2 / SWE.1 | Sensor and external inputs shall be validated for integrity and plausibility against spoofing, blinding, replay and phantom projection (camera/radar/LiDAR/ultrasonic) and GNSS/V2X inputs shall be range-checked and cross-checked before fusion. | Optical phantom attacks and sensor spoofing are documented ADAS attack vectors. | ASIL B / High (illustrative) | `REQ-ADAS-PERCEPT-009`; `REQ-ADAS-PERCEPT-004`; `REQ-ADAS-VIF-001`; `SCN-ADAS-PERCEPT-005` | Fuzzing / Replay / Adversarial scenario test | `SCN-ADAS-PERCEPT-005` |
| SEC-ADAS-003 | SYS.2 / SWE.1 | Privileged diagnostic services, FFI-policy and configuration writes shall require UDS SecurityAccess (0x27) or Authentication (0x29) and safe vehicle-state gating; default-deny gateway rules, security-event logging and DMS privacy-by-design (volatile frame processing only, no raw image storage or export) shall be enforced. | UN R155 / ISO/SAE 21434 access control and privacy protection for cabin data. | QM / High | `REQ-ADAS-VIF-010`; `REQ-ADAS-VIF-011`; `REQ-ADAS-VIF-012`; `REQ-ADAS-DMS-008`; `REQ-ADAS-DMS-010`; `IF-ADAS-VIF-008` | Penetration test / Diagnostic auth test / Privacy audit | `SCN-ADAS-VIF-005`; `SCN-ADAS-VIF-008`; `SCN-ADAS-DMS-006` |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ADAS-001 | Functional and algorithmic chain record for the ADAS/AD domain, DOM -> SWE.4 | `REQ-ADAS-PERCEPT-001..012`; `REQ-ADAS-PLAN-001..012`; `REQ-ADAS-DMS-001..012` | Chain trace review |
| SYS.1 | SYS1-ADAS-001 | Vehicle provides AEB, ACC, LKA, parking and DMS functions within ODD using fused multi-modal perception and safe request execution. | `REQ-ADAS-PERCEPT-001`; `REQ-ADAS-PLAN-001`; `REQ-ADAS-PLAN-004` | Vehicle test / HIL |
| SYS.2 | SYS2-ADAS-001 | Allocate ingestion/fusion to PERCEPT, planning/supervision to PLAN, driver state to DMS, arbitration/firewall to VIF and approval to safety island. | `SWC-ADAS-PERCEPT`; `SWC-ADAS-PLAN`; `SWC-ADAS-DMS`; `SWC-ADAS-VIF` | Architecture inspection / Integration test |
| SWE.1 | SWE1-ADAS-001 | Ingest and E2E-check sensor streams, time-align, fuse with plausibility, supervise health and publish protected environment model. | `REQ-ADAS-PERCEPT-001`; `REQ-ADAS-PERCEPT-003`; `REQ-ADAS-PERCEPT-004` | SIL / Unit test |
| SWE.2 | SWE2-ADAS-001 | Deploy PERCEPT/PLAN/DMS on Adaptive AUTOSAR `ara::com` in compute safety VM; deploy VIF E2E/CAN FD/Dem on Classic AUTOSAR safety MCU. | `IF-ADAS-PLAN-006`; `IF-ADAS-VIF-002`; `REQ-ADAS-VIF-010` | Integration test / FFI review |
| SWE.3 | ALG-ADAS-003 | Implement planning runnable with feasibility checks, debounce/hysteresis for degradation flags, state machine and explicit error return codes. | `REQ-ADAS-PLAN-001`; `REQ-ADAS-PLAN-005`; `REQ-ADAS-PLAN-006` | Unit test / SIL scenario test |
| SWE.4 | SWE4-ADAS-001 | Implement static-only, bounded-loop E2E-guarded request forwarding with dual-inverted safety enable and Dem reporting. | `REQ-ADAS-VIF-002`; `REQ-ADAS-VIF-005`; `REQ-ADAS-PLAN-009` | Static analysis / Unit test |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| CHAIN | CH-ADAS-002 | ISO 26262 safety chain record for the ADAS/AD domain, Safety Goal -> code guard | `SG-ADAS-01..04`; `REQ-ADAS-PLAN-005`; `REQ-ADAS-VIF-005`; `REQ-ADAS-PERCEPT-005` | Chain trace review |
| SYS.1 | SF-ADAS-001 | SG-ADAS-01: avoid unintended longitudinal/lateral motion request beyond driver intent and vehicle envelope. | ASIL D / FTTI <= 150 ms (illustrative) | `SG-ADAS-01`; `REQ-ADAS-PLAN-005` | HARA / FTA / HIL fault injection |
| SYS.2 | SF-ADAS-003 | TSR: ASIL B(D)+B(D) decomposition into primary planning leg and independent safety-island monitor + VIF firewall; zero-request default, driver/ESC override priority, MRM/controlled stop and FFI. | ASIL B(D) + ASIL B(D) -> D / FTTI <= 150 ms (illustrative) | `REQ-ADAS-PLAN-006`; `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-010` | DFA / FFI review / HIL fault injection |
| SWE.1 | SF-ADAS-004 | SSR: E2E, plausibility, sensor health, calibration validity, time-sync quality, fused-model freshness, planning deadline supervision and reduced-ODD flags. | ASIL B / ASIL D (illustrative) | `REQ-ADAS-PERCEPT-005`; `REQ-ADAS-PERCEPT-008`; `REQ-ADAS-DMS-006` | SIL / Fault injection |
| SWE.3 | SF-ADAS-006 | Module safety mechanism: request-guard runnable checks envelope, freshness and matching `SafetyRelease` before releasing a candidate request, else transitions to zero-request/standby with diagnostic event. | ASIL D (illustrative) | `REQ-ADAS-PLAN-005`; `REQ-ADAS-PLAN-006`; `SWC-ADAS-PLAN` | Unit test / Branch coverage / SIL |
| SWE.4 | SF-ADAS-007 | Code-level guard: dual-inverted enable (0xA5U/0x5AU), E2E CRC/counter/data ID validation before `Rte_Write`, bounded loops and Dem failure reporting on guard violation. | ASIL D (illustrative) | `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-002`; `REQ-ADAS-VIF-007` | Static analysis / Unit test / Fault injection |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| CHAIN | CH-ADAS-003 | Non-functional and interface chain record for the ADAS/AD domain, timing -> code guard | `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-PLAN-010`; `REQ-ADAS-VIF-013`; `IF-ADAS-VIF-002` | Chain trace review |
| SYS.1 | NFR-ADAS-001 | End-to-end sense-to-actuation request <= 150 ms (illustrative), perception cycle 50 ms, planning response <= 20 ms, VIF forwarding <= 20 ms with jitter <= 5 ms. | `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-PLAN-010`; `REQ-ADAS-VIF-013` | Timing analysis / HIL |
| SYS.2 | IF-ADAS-002 | `ara::com` / SOME/IP services with sequence/timestamp and E2E; CAN FD E2E profile (CRC, alive counter, data ID) on vehicle motion-request and feedback signals (ISO 11898-1/2). | `IF-ADAS-PLAN-001`; `IF-ADAS-PLAN-006`; `IF-ADAS-VIF-002`; `IF-ADAS-VIF-003` | Integration test / E2E fault injection |
| SWE.1 | NFR-ADAS-002 | DMS `DriverState` 10 Hz with frame-to-output <= 150 ms (illustrative), validity/timestamp and deadline overrun reporting to PHM. | `REQ-ADAS-DMS-004`; `REQ-ADAS-DMS-011`; `IF-ADAS-DMS-005` | SIL / Timing measurement |
| SWE.3 | NFR-ADAS-003 | Static CPU/RAM/ROM budgets per runnable, double-buffered snapshots and PHM load shedding of QM loads before safety deadlines. | `REQ-ADAS-PERCEPT-012`; `REQ-ADAS-VIF-014`; `SWC-ADAS-VIF` | WCET / Resource analysis |
| SWE.4 | IF-ADAS-005 | Validate E2E CRC, alive counter, data ID, freshness timestamp and signal range on every safety-relevant read; write no-request default and report Dem event on failure. | `REQ-ADAS-PLAN-006`; `REQ-ADAS-PLAN-009`; `REQ-ADAS-VIF-007` | Unit test / Static analysis |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| CHAIN | CH-ADAS-004 | Hardware and domain chain record for the ADAS/AD domain, DOM -> HWE.3 | `REQ-ADAS-VIF-014`; `REQ-ADAS-VIF-010`; `HWE-ADAS-001..003` | Chain trace review |
| DOM | DOM-ADAS-001 | Domain ODD, SAE J3016 level/fallback policy and regulatory scope (UN R157, EU GSR, UN R155/R156). | `REQ-ADAS-PLAN-007`; `REQ-ADAS-VIF-011` | Domain review |
| SYS.1 | SYS1-ADAS-002 | Vehicle-level fallback: takeover escalation or MRM/controlled stop on ODD exit, sensor loss or driver non-response. | `REQ-ADAS-PLAN-006`; `REQ-ADAS-PLAN-007`; `SG-ADAS-01` | HIL / Vehicle test |
| SYS.2 | SYS2-ADAS-002 | Default-deny gateway/FFI boundary, ASIL B(D)+B(D) decomposition and deployment of VIF/monitor on isolated safety island. | `REQ-ADAS-VIF-010`; `REQ-ADAS-VIF-005`; `SWC-ADAS-VIF` | DFA / FFI review |
| HWE.1 | HWE-ADAS-001 | Sensor suite hardware: camera GMSL/MIPI CSI-2, radar CAN FD/Eth, LiDAR 1000BASE-T1, ultrasonic via parking ECU, NIR DMS camera and IR current limit (illustrative). | `IF-ADAS-PERCEPT-001`..`IF-ADAS-PERCEPT-004`; `IF-ADAS-DMS-001`; `REQ-ADAS-DMS-001` | Bench / EMC test |
| HWE.2 | HWE-ADAS-002 | Compute SoC, lockstep safety island/MCU, ECC/parity, PMIC/watchdog/error pin, KL30/KL15 and redundant supply/inhibit (illustrative). | `REQ-ADAS-VIF-014`; `REQ-ADAS-VIF-010`; `SWC-ADAS-VIF` | Hardware review / Bench test |
| HWE.3 | HWE-ADAS-003 | Lockstep compare, independent clock/reset/power domains, hardware release gate and undervoltage inhibit of motion-request forwarding. | `REQ-ADAS-VIF-005`; `REQ-ADAS-VIF-014`; `SG-ADAS-01` | FMEDA / Fault injection |

## Vehicle-to-Stack Context Diagram

Source requirements: `DOM-ADAS-001`, `SYS1-ADAS-001`, `SYS2-ADAS-001`, `HWE-ADAS-002`, `SWE2-ADAS-001`, `SWE3-ADAS-001`, `SWE4-ADAS-001`.

```mermaid
flowchart TD
    V["Vehicle / Driver / ODD"] --> D["DOM-ADAS-001 Domain intent and regulation"]
    D --> S1["SYS1-ADAS-001 Vehicle ADAS function"]
    S1 --> S2["SYS2-ADAS-001 ECU-ADAS-DC allocation"]
    S2 --> HW["HWE-ADAS-002 SoC / safety island / PMIC"]
    S2 --> ARCH["SWE2-ADAS-001 Adaptive + Classic AUTOSAR"]
    HW --> SWC["SWC-ADAS-PERCEPT / PLAN / DMS / VIF"]
    ARCH --> SWC
    SWC --> MOD["SWE3-ADAS-001 Runnable / state machine / guards"]
    MOD --> CODE["SWE4-ADAS-001 E2E + Dem + dual-inverted enable"]
    CODE --> OUT["Chassis / powertrain / body / HMI requests"]
```

## System Architecture Diagram

Source requirements: `IF-ADAS-001`, `IF-ADAS-002`, `HWE-ADAS-001`, `HWE-ADAS-002`, `HWE-ADAS-003`, `SF-ADAS-003`.

```mermaid
flowchart LR
    subgraph SENS["Sensor Suite"]
        CAM["Cameras GMSL / MIPI CSI-2"]
        RAD["Radar CAN FD / Ethernet"]
        LID["LiDAR 1000BASE-T1"]
        USN["Ultrasonic via Parking ECU"]
        DMS["NIR DMS Camera + IR LED"]
    end
    subgraph NET["Networks and Time"]
        ETH["Automotive Ethernet + gPTP"]
        CAN["CAN FD Vehicle Bus + E2E"]
        BUS["Body / Chassis / Powertrain / Cockpit"]
    end
    subgraph ECU["ECU-ADAS-DC"]
        SOC["Compute SoC: PERCEPT / PLAN / DMS"]
        ISL["Safety Island + External Safety MCU"]
        VIF["SWC-ADAS-VIF Firewall and Arbitration"]
        MON["Independent Monitor + SafetyRelease"]
        SAFE["Zero-Request / Safe-State Gate"]
    end
    subgraph PWR["Power and Supervision"]
        PMIC["KL30 / KL15 + PMIC + Watchdog"]
        WDG["Independent Error Pin / Reset"]
    end
    CAM --> SOC
    RAD --> SOC
    LID --> SOC
    USN --> SOC
    DMS --> SOC
    ETH --> SOC
    CAN --> VIF
    SOC --> MON
    MON --> ISL
    ISL --> VIF
    VIF --> SAFE
    SAFE --> CAN
    VIF --> BUS
    PMIC --> ISL
    PMIC --> SOC
    WDG --> ISL
    SAFE -->|"fault or ODD exit"| BUS
```

## Functional and Algorithmic Flow Diagram

Source requirements: `ALG-ADAS-001`, `ALG-ADAS-002`, `ALG-ADAS-003`, `ALG-ADAS-004`, `SF-ADAS-004`, `SF-ADAS-005`, `SF-ADAS-006`.

```mermaid
flowchart TD
    A["Sensor Frames: Camera / Radar / LiDAR / Ultrasonic"] --> B["E2E and CRC Check + gPTP Time Alignment"]
    B -->|"stale or E2E fail"| DEG["Sensor Health Degraded + Dem Event"]
    B -->|"valid"| C["Detection / Tracking / Fusion"]
    C --> D{"Cross-Modality Plausibility and Debounce"}
    D -->|"phantom or inconsistent"| REJ["Reject Hypothesis + SOTIF Trigger Report"]
    D -->|"confirmed"| E["Fused Environment Model + ODD Flags"]
    E --> F{"ODD and Driver State Valid"}
    F -->|"trigger condition or DMS unavailable"| ESC["Restrict ODD / Takeover Escalation"]
    F -->|"valid"| G["Behaviour and Trajectory Planning"]
    G --> H{"Envelope / Freshness / SafetyRelease Guard"}
    H -->|"reject or timeout"| ZERO["Zero-Request Default + MRM / Controlled Stop"]
    H -->|"approve"| I["E2E-Protected MotionRequest to VIF"]
    I --> J{"Arbitration: Driver / ESC > AEB > ACC / LKA > Parking"}
    J -->|"override or firewall violation"| ZERO
    J -->|"forward"| K["Actuator Request to Chassis / Powertrain"]
    DEG --> ESC
    ESC -->|"driver non-response"| ZERO
    REJ --> DEG
```

## Interaction Sequence Diagram

Source requirements: `SYS1-ADAS-002`, `IF-ADAS-001`, `IF-ADAS-002`, `SF-ADAS-003`, `SF-ADAS-004`, `SF-ADAS-005`, `REQ-ADAS-PERCEPT-005`, `REQ-ADAS-PLAN-006`, `REQ-ADAS-VIF-005`.

```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant SEN as Sensor Suite
    participant RTE as RTE / ara::com
    participant PER as SWC-ADAS-PERCEPT
    participant PLAN as SWC-ADAS-PLAN
    participant ISL as Safety Island Monitor
    participant VIF as SWC-ADAS-VIF
    participant DEM as Dem / Diag
    participant TST as Tester

    DRV->>VIF: Vehicle state and driver input over CAN FD
    VIF->>RTE: Publish validated VehicleMotionState
    SEN->>PER: Camera / radar / LiDAR / ultrasonic frames with gPTP time
    PER->>RTE: Publish FusedEnvironmentModel and SensorHealthStatus
    RTE->>PLAN: Deliver E2E-checked fused model and driver state
    PLAN->>PLAN: Feasibility and envelope check
    PLAN->>ISL: Submit MotionRequest + SupervisionHeartbeat
    ISL-->>PLAN: SafetyRelease after independent plausibility check
    PLAN->>VIF: Approved MotionRequest with E2E
    VIF->>DRV: Forward motion request to chassis actuator

    Note over TST,PER: Fault injection: camera blockage / glare and stale LiDAR frame
    TST->>PER: Inject blocked camera and stale LiDAR timeout
    PER->>DEM: Report sensor blockage and SOTIF trigger with freeze frame
    PER->>RTE: Publish reduced ODD and degraded SensorHealthStatus
    RTE->>PLAN: Deliver degraded health flags
    PLAN->>DRV: Escalate takeover request via HMI
    alt Driver responds within takeover time budget
        DRV->>VIF: Driver brake / steer override
        VIF->>DRV: Yield to driver and disengage ADAS
    else Driver non-response or ODD no longer met
        PLAN->>ISL: Request MRM approval
        ISL-->>PLAN: Approve minimal risk manoeuvre release
        PLAN->>VIF: MRM controlled-stop request with E2E
        VIF->>DRV: Forward controlled stop and hazard lamp request
        VIF->>DEM: Store MRM diagnostic event
    end
```

## SWC and Software Architecture Diagram

Source requirements: `SWE2-ADAS-001`, `IF-ADAS-002`, `IF-ADAS-003`, `HWE-ADAS-002`, `SF-ADAS-003`.

```mermaid
flowchart TD
    subgraph AP["Adaptive AUTOSAR Platform on Compute Safety VM"]
        A1["SWC-ADAS-PERCEPT: Ingest / TimeAlign / Fusion / Health Runnables"]
        A2["SWC-ADAS-PLAN: Behaviour / Trajectory / Guard / StateMachine Runnables"]
        A3["SWC-ADAS-DMS: NIR Capture / Classification / Privacy Runnables"]
        APB["ara::com / ara::exec / ara::phm / ara::tsync / ara::ucm"]
    end
    subgraph RTEV["Communication Abstraction"]
        VFB["RTE / VFB and SOME/IP Service Discovery"]
        E2E["AUTOSAR E2E Profile: CRC / Counter / Data ID"]
    end
    subgraph CP["Classic AUTOSAR on Safety MCU"]
        C1["SWC-ADAS-VIF: VehicleState / Arbitration / Firewall Runnables"]
        C2["Independent Safety Monitor Runnable"]
        BSW["Com / E2E / Dem / Dcm / WdgM / EcuM / CanIf / SoAd"]
        MCAL["MCAL / CAN FD / Ethernet / PMIC Drivers"]
    end
    subgraph HV["Hypervisor and Hardware"]
        HYP["Hypervisor Spatial / Temporal Isolation + IOMMU"]
        HW2["SoC / Safety Island / Lockstep MCU / HSM"]
    end
    A1 --> APB
    A2 --> APB
    A3 --> APB
    APB --> VFB
    VFB --> E2E
    E2E --> C1
    E2E --> C2
    C2 -->|"SafetyRelease"| C1
    C1 --> BSW
    C2 --> BSW
    BSW --> MCAL
    APB --> HYP
    BSW --> HYP
    HYP --> HW2
```

## State Flow and State Machine

Source requirements: `DOM-ADAS-001`, `SYS1-ADAS-002`, `SF-ADAS-003`, `SF-ADAS-004`, `ALG-ADAS-004`, `SWE3-ADAS-001`.

```mermaid
stateDiagram-v2
    [*] --> INIT
    INIT --> STANDBY: self_test_ok and policy_loaded
    INIT --> SAFE_STATE: e2e_fail or undervoltage
    STANDBY --> ACTIVE_NOMINAL: odi_met and sensors_healthy and driver_ready
    STANDBY --> SERVICE_DIAG: uds_authenticated and vehicle_stationary
    ACTIVE_NOMINAL --> ACTIVE_DEGRADED: one_modality_degraded and reduced_odd_valid
    ACTIVE_NOMINAL --> TAKEOVER_PENDING: odd_exit or drowsiness or deadline_miss
    ACTIVE_NOMINAL --> SAFE_STATE: envelope_violation or approval_timeout
    ACTIVE_DEGRADED --> ACTIVE_NOMINAL: all_sensors_recovered and odi_met
    ACTIVE_DEGRADED --> TAKEOVER_PENDING: reduced_odd_exceeded
    ACTIVE_DEGRADED --> SAFE_STATE: safety_release_denied
    TAKEOVER_PENDING --> ACTIVE_NOMINAL: driver_acknowledged and odi_met
    TAKEOVER_PENDING --> MRM: driver_non_response or l3_odm_exit
    MRM --> SAFE_STATE: controlled_stop_reached
    SAFE_STATE --> STANDBY: fault_healed and self_test_ok
    SERVICE_DIAG --> STANDBY: session_closed and calibration_valid
    SERVICE_DIAG --> SAFE_STATE: calibration_invalid
```

Note: `odi_met` means ODD conditions met; `odm_exit` means ODD exit. All state transitions and guards are `(illustrative)` and derive from `REQ-ADAS-PLAN-007`, `REQ-ADAS-PERCEPT-006`, `REQ-ADAS-VIF-005` and `REQ-ADAS-VIF-014`.

## Module Design and Code-Level Design

**SWE.3 module contract (illustrative; `SWE3-ADAS-001`, `SF-ADAS-006`, `IF-ADAS-005`):**

| Attribute | Contract |
|---|---|
| Module / runnable | `MotionRequestGuard_Run` in `SWC-ADAS-VIF` on Classic AUTOSAR safety MCU, period 20 ms, WCET budget <= 2 ms (illustrative) |
| Required ports | `Rte_Read_MotionRequest` (request ID, timestamp, accel/steer/curvature, E2E CRC/counter/data ID), `Rte_Read_SafetyRelease` (release token, request ID, challenge-response), `Rte_Read_VehicleEnvelope` (speed, yaw rate, steering angle, limits), `Rte_Read_DriverOverride` |
| Provided ports | `Rte_Write_ActuatorMotionRequest` (zero-request default when unapproved), `Rte_Write_GuardStatus`, `Dem_SetEventStatus` |
| Internal data | Static double-buffered `MotionRequestSnapshot`; `uint16` alive counter; `uint16` debounce counter; dual-inverted enable `u16_EnableA = 0xA5U`, `u16_EnableB = 0x5AU`; static `const` envelope lookup table (no dynamic allocation) |
| Error handling / return codes | `GUARD_OK`, `GUARD_ERR_E2E`, `GUARD_ERR_TIMEOUT`, `GUARD_ERR_ENVELOPE`, `GUARD_ERR_RELEASE_DENIED`, `GUARD_ERR_OVERRIDE`; every non-OK code forces zero-request output and reports a Dem event after configured debounce |
| Budget | RAM <= 1 KiB static (illustrative), ROM <= 16 KiB (illustrative), bounded loops only, no blocking I/O |

**SWE.4 code-level pattern (MISRA C:2025 / CERT C - illustrative; `SWE4-ADAS-001`, `SF-ADAS-007`, `IF-ADAS-005`):**

```c
/* Static allocation only; no malloc/free; bounded loops; dual-inverted enable. */
#include "Rte_MotionRequestGuard.h"
#include "Dem.h"

#define GUARD_ENABLE_A (0xA5U)
#define GUARD_ENABLE_B (0x5AU)
#define GUARD_E2E_DATA_ID (0x1234U)
#define GUARD_MAX_AGE_MS (30U)
#define GUARD_DEBOUNCE_LIMIT (3U)

typedef enum {
    GUARD_OK = 0,
    GUARD_ERR_E2E = 1,
    GUARD_ERR_TIMEOUT = 2,
    GUARD_ERR_ENVELOPE = 3,
    GUARD_ERR_RELEASE_DENIED = 4
} GuardResultType;

static uint16 s_AliveCounter = 0U;
static uint16 s_FaultDebounce = 0U;
static uint16 s_EnableA = GUARD_ENABLE_A;
static uint16 s_EnableB = (uint16)(~GUARD_ENABLE_A);

static GuardResultType Guard_CheckInput(const MotionRequestType *const p_Req,
                                        const SafetyReleaseType *const p_Rel,
                                        const uint32 u32_NowMs)
{
    GuardResultType e_Result = GUARD_OK;

    if ((p_Req == NULL_PTR) || (p_Rel == NULL_PTR)) {
        e_Result = GUARD_ERR_E2E;
    } else if (p_Req->u16_DataId != GUARD_E2E_DATA_ID) {
        e_Result = GUARD_ERR_E2E;
    } else if (p_Req->u8_Crc != E2E_CalcCrc8(p_Req)) {
        e_Result = GUARD_ERR_E2E;
    } else if (p_Req->u8_Counter != s_AliveCounter) {
        e_Result = GUARD_ERR_E2E;
    } else if ((u32_NowMs < p_Req->u32_TimestampMs) ||
               ((u32_NowMs - p_Req->u32_TimestampMs) > GUARD_MAX_AGE_MS)) {
        e_Result = GUARD_ERR_TIMEOUT;
    } else if ((p_Rel->u32_RequestId != p_Req->u32_RequestId) ||
               (p_Rel->e_Status != RELEASE_APPROVED)) {
        e_Result = GUARD_ERR_RELEASE_DENIED;
    } else if ((p_Req->s16_AccelReq < ENVELOPE_MIN_ACCEL) ||
               (p_Req->s16_AccelReq > ENVELOPE_MAX_ACCEL)) {
        e_Result = GUARD_ERR_ENVELOPE;
    } else {
        /* All guards passed; keep dual-inverted enable consistent. */
        s_EnableA = GUARD_ENABLE_A;
        s_EnableB = (uint16)(~GUARD_ENABLE_A);
    }
    s_AliveCounter = (uint16)((s_AliveCounter + 1U) & 0x0FU);
    return e_Result;
}

void MotionRequestGuard_Run(void)
{
    MotionRequestType s_Req;
    SafetyReleaseType s_Rel;
    uint32 u32_NowMs = Rte_Read_TimeBaseMs();
    GuardResultType e_Result;

    (void)Rte_Read_MotionRequest(&s_Req);
    (void)Rte_Read_SafetyRelease(&s_Rel);
    e_Result = Guard_CheckInput(&s_Req, &s_Rel, u32_NowMs);

    if ((s_EnableA != GUARD_ENABLE_A) || (s_EnableB != (uint16)(~GUARD_ENABLE_A))) {
        e_Result = GUARD_ERR_RELEASE_DENIED;
    }

    if (e_Result == GUARD_OK) {
        s_FaultDebounce = 0U;
        (void)Dem_SetEventStatus(DEM_MRG_E2E_OR_ENVELOPE, DEM_EVENT_STATUS_PASSED);
        (void)Rte_Write_ActuatorMotionRequest(&s_Req);
    } else {
        MotionRequestType s_ZeroReq;
        s_ZeroReq.u32_RequestId = s_Req.u32_RequestId;
        s_ZeroReq.s16_AccelReq = 0;
        s_ZeroReq.s16_SteerReq = 0;
        s_ZeroReq.u8_Validity = REQUEST_INVALID;
        (void)Rte_Write_ActuatorMotionRequest(&s_ZeroReq);
        if (s_FaultDebounce < GUARD_DEBOUNCE_LIMIT) {
            s_FaultDebounce++;
        }
        if (s_FaultDebounce >= GUARD_DEBOUNCE_LIMIT) {
            (void)Dem_SetEventStatus(DEM_MRG_E2E_OR_ENVELOPE, DEM_EVENT_STATUS_FAILED);
        }
    }
    (void)Rte_Write_GuardStatus((uint8)e_Result);
}
```

The C snippet uses illustrative symbolic constants (`ENVELOPE_MIN_ACCEL`, `ENVELOPE_MAX_ACCEL`, `DEM_MRG_E2E_OR_ENVELOPE`, `E2E_CalcCrc8`, `Rte_Read_TimeBaseMs`), which must be replaced by project-calibrated values and AUTOSAR-generated interfaces; thresholds, request IDs and DTC numbers are `(illustrative)`.

## Reality Cross-Check

| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ISO 26262:2018 defines the functional-safety lifecycle; ASIL is assigned to safety goals from HARA (severity, exposure, controllability); Part 9 covers ASIL decomposition, coexistence of elements and dependent failure analysis; Part 6 covers software safety and freedom from interference. | [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25) | Standard |
| ASIL decomposition into independent ASIL B(D) legs and QM/ASIL coexistence on mixed-criticality ADAS SoCs require demonstrated independence and DFA; public examples show TI Jacinto 7 ASIL-B main domain plus ASIL-D MCU island and AUTOSAR HAD 2 x ASIL B(D) redundancy. | [AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf); [ADAS domain README](README.md) section 5.1 (accessed 2026-12-25) | Verified / Vendor claim (platform-specific; not a compliance claim for ECU-ADAS-DC) |
| ISO 21448:2022 (SOTIF) addresses absence of unreasonable risk due to hazards caused by functional insufficiencies and reasonably foreseeable misuse, complementing (not replacing) ISO 26262 malfunction safety; ISO/PAS 8800:2024 addresses AI elements. | [ISO 21448:2022](https://www.iso.org/standard/77490.html); [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) (accessed 2026-12-25) | Standard |
| SAE J3016 defines levels 0-5 and separates the DDT from DDT fallback: L2 driver supervises, L3 ADS performs DDT within ODD while a fallback-ready user responds to intervention requests, L4-L5 ADS performs DDT fallback. | [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles); [SAE J3016_202104 PDF via UNECE](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2) (accessed 2026-12-25) | Standard |
| ASPICE 4.1 defines SYS.1-SYS.5, HWE.1-HWE.4 and SWE.1-SWE.6; this repository documents SWE.3 = module/detailed design and SWE.4 = code-level design and implementation constructs as an explicit convention. | [Automotive SPICE](https://www.automotivespice.com/); [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (accessed 2026-12-26) | Standard / Verified (repository convention) |
| UN R157 01 series (in force 4 January 2023) permits specified maximum speeds above 60 km/h only with MRM lane-change capability and specifies forward detection range tied to speed and deceleration; EU GSR mandates AEB, LKA, ISA, DDAW and EDR. | [UNECE R157 01 series proposal](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf); [European Commission GSR](https://ec.europa.eu/commission/presscorner/detail/en/ip_22_4312) (accessed 2026-12-25) | Standard / Verified |
| ISO/SAE 21434:2021 governs cybersecurity engineering; UN R155/R156 and ISO 24089:2023 govern CSMS/SUMS and software update engineering; ISO 14229-1:2026 is the current UDS application-layer edition. | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html); [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (accessed 2026-12-25) | Standard |
| AUTOSAR Adaptive targets service-oriented high-performance applications with ara::com while Classic AUTOSAR provides hard real-time CAN FD/E2E/Dem on safety MCUs; AUTOSAR is not a complete safe solution by itself. | [AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-25) | Standard / Vendor claim |
| Split-second phantom projection attacks caused a Tesla Model X Autopilot to brake and a Mobileye 630 to issue false notifications, motivating cross-modality plausibility and sensor input validation. | [Nassi et al., ACM CCS 2020](https://dl.acm.org/doi/10.1145/3372297.3423359); [IACR ePrint 2020/085](https://eprint.iacr.org/2020/085.pdf) (accessed 2026-12-25) | Verified |
| ASIL D, FTTI <= 150 ms, 50 ms perception cycle, 10 Hz DMS output, 20 ms VIF forwarding, dual-inverted 0xA5U/0x5AU enables, debounce windows, DTC topics and RAM/ROM budgets in this chain. | [ECU-ADAS-DC architecture section 7](../../../ecus/adas-domain-controller/architecture.md); [ECU-ADAS-DC README section 6.1](../../../ecus/adas-domain-controller/README.md) (accessed 2026-12-26) | (illustrative) - HARA / WCET / OEM datasheet confirmation required |

## References

1. [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - accessed 2026-12-26.
2. [Level-Chain Template](../../../templates/level-chain-template.md) - accessed 2026-12-26.
3. [ADAS/AD Domain README](README.md) - accessed 2026-12-26.
4. [ECU-ADAS-DC README](../../../ecus/adas-domain-controller/README.md) - accessed 2026-12-26.
5. [ECU-ADAS-DC Architecture](../../../ecus/adas-domain-controller/architecture.md) - accessed 2026-12-26.
6. [ECU-ADAS-DC Requirements Traceability](../../../ecus/adas-domain-controller/requirements-trace.md) - accessed 2026-12-26.
7. [SWC-ADAS-PERCEPT](../../../ecus/adas-domain-controller/swcs/SWC-ADAS-PERCEPT.md) - accessed 2026-12-26.
8. [SWC-ADAS-PLAN](../../../ecus/adas-domain-controller/swcs/SWC-ADAS-PLAN.md) - accessed 2026-12-26.
9. [SWC-ADAS-VIF](../../../ecus/adas-domain-controller/swcs/SWC-ADAS-VIF.md) - accessed 2026-12-26.
10. [SWC-ADAS-DMS](../../../ecus/adas-domain-controller/swcs/SWC-ADAS-DMS.md) - accessed 2026-12-26.
11. [ISO 26262:2018 Roadmap](../../../book/08-standards/iso-26262-roadmap.md) - accessed 2026-12-26.
12. [ASPICE 4.1](https://www.automotivespice.com/) - accessed 2026-12-25.
13. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) and [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) - accessed 2026-12-25.
14. [ISO 21448:2022 SOTIF](https://www.iso.org/standard/77490.html) and [ISO/PAS 8800:2024](https://www.iso.org/standard/83303.html) - accessed 2026-12-25.
15. [SAE J3016_202609](https://www.sae.org/standards/j3016_202609-taxonomy-definitions-terms-related-driving-automation-systems-road-motor-vehicles) and [SAE J3016_202104 PDF](https://wiki.unece.org/download/attachments/128418539/SAE%20J3016_202104.pdf?api=v2) - accessed 2026-12-25.
16. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
17. [AUTOSAR Safety Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) - accessed 2026-12-25.
18. [UNECE UN R157 01 series proposal](https://unece.org/sites/default/files/2025-03/ECE_TRANS_WP.29_2022_59_Rev.1e.pdf) - accessed 2026-12-25.
19. [Nassi et al., Phantom of the ADAS (ACM CCS 2020)](https://dl.acm.org/doi/10.1145/3372297.3423359) - accessed 2026-12-25.
20. [MISRA](https://www.misra.org.uk/) (MISRA C:2025) - accessed 2026-12-26.

---
*See also: [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) | [Reality-check sources](../../../docs/reality-check/SOURCES.md)*
