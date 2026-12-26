# Feature Specification 103 — ADAS/ADS Perception-to-Actuation Fail-Operational Chain and Minimum-Risk Manoeuvre (MRM)

**Feature Branch**: `103-adas-fail-operational-mrm`  
**Created**: 2026-12-26  
**Status**: Approved  
**Spec Kit**: GitHub Spec Kit 1.5.1 (`specify`) + `spec-kit-v-model` v0.7.2 extension (both local-only toolchain installations, referenced here as plain code, never linked)  
**Domain**: D3 ADAS & Autonomous Driving with D2 Chassis/Braking, D7 Zonal/HPC and D8 Safety/Cyber interfaces  
**Baseline**: [153-ID canonical ECU census](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Deep Research Protocol](../../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D3 domain derivation](../../domains/03-adas-autonomous-driving.md) · [D2 domain derivation](../../domains/02-chassis-braking-dynamics.md) · [D7 domain derivation](../../domains/07-zonal-gateways-and-hpc.md) · [D8 domain derivation](../../domains/08-safety-cyber-ota-diagnostics.md) · [D3 web-evidence reality cross-check](../../web-evidence/03-adas-autonomous-driving.md)

**Companion artifacts**: [plan.md](./plan.md) · [tasks.md](./tasks.md) · [design.md](./design.md) · [traceability-matrix.md](./traceability-matrix.md) · [level-chain.md](./level-chain.md)

---

## 1. Feature Goal and Production Boundary

This feature specifies the end-to-end safety-relevant chain from ADAS/ADS perception through sensor fusion, ODD supervision, independent safety evaluation and redundant actuation to a controlled minimum-risk manoeuvre (MRM) and standstill. It covers sensor-fusion degradation, ISO 23150 / AUTOSAR sensor-health signalling, `gPTP` time-synchronisation loss, ISO 26262-9:2018 ASIL decomposition with freedom-from-interference (FFI), primary-to-redundant brake switchover, bounded steering torque supervision, ISO 21448:2022 SOTIF ODD exit, driver transition demand and handover, and post-MRM restart lockout.

**Decisive production boundary (read first):**
- **Production L2+ ADAS is ASIL-D fail-silent without actuator redundancy.** On a perception, compute or supervision fault, the HPC path cancels its request and retains driver control. There is no claim that a production L2+ domain controller performs an automated MRM.
- **L3/L4 fail-operational behaviour (dual-compute diversity, independent safety-island evaluator, `ECU-CH-BBW-RED` switchover and hands-off MRM) is forward-looking** and conditional on OEM HARA, ISO 26262-9:2018 Clause 5 decomposition/DFA evidence, SOTIF acceptance and UN R157 type approval for the declared ODD. All ASIL, FTTI, latency and power figures not tied to a cited source are *(illustrative)* or *(assumption)*.
- **D3 produces requests, not physical actuation authority.** Physical brake/steer authority stays in D2 (`ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-CH-VDC`), with `ECU-SY-SAFE` holding an independent hard-wired safe-state gate.

**Canonical ECU anchor set (all from the 153-ID census):**

| Canonical ID / Host | Census role | Role in this feature |
|---|---|---|
| `ECU-AD-DC` | Central ADAS Domain Controller (`HPC-ADAS`) | Mode arbitration, sensor-health aggregation, ODD validity publication |
| `ECU-AD-SF` / `ECU-AD-PLN` | Fusion / Motion Planning vECU (`HPC-ADAS`) | ISO 23150/ADI ingestion, time-aligned fusion, trajectory and MRM target selection |
| `ECU-AD-ADS`, `ECU-AD-CA`, `ECU-AD-CTRL` | ADS supervisor and redundant evaluator (`HPC-ADAS` + `SAFETY-ISLAND`) | ODD exit, transition demand, independent request check, MRM arbitration |
| `ECU-AD-SAFETY-ISLAND` / `SAFETY-ISLAND` | **Role alias, not an extra census row** | `SAFETY-ISLAND` is the canonical host token; the D3 functions allocated to it are `ECU-AD-CA` and `ECU-AD-CTRL`. Used here only as a collective role name for the independent ASIL-D island |
| `HPC-ADAS` | ADAS / Automated Driving HPC (upper) | Primary ASIL-D partition host, SEooC assumptions of use, FFI boundary |
| `ECU-CH-BBW` / `ECU-CH-BBW-RED` | Brake-by-Wire ECU / Backup ECU (`SAFETY-ISLAND`) | Primary and independent redundant friction braking path |
| `ECU-CH-EPS` | Electric Power Steering ECU (`SAFETY-ISLAND`) | Bounded steering assist and MRM path following |
| `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Zonal Controller / Gateway | Sensor rim termination, eFuse power, TSN access, zone heartbeat and safe-default substitution |
| `ECU-SY-SAFE` | Safety Supervisor / Watchdog & Fail-Safe ECU (`SAFETY-ISLAND`) | Heartbeat supervision, dual-inverted safety state, hard-wired safe-state gate |
| `ECU-SY-EDR` / `ECU-SY-DEM` / `ECU-SY-DCM` | EDR / Dem / Dcm (`SAFETY-ISLAND`) | Tamper-evident MRM evidence, DTC maturity, UDS/DoIP diagnostics |
| `ECU-NW-TSYNC` / `ECU-NW-SW` / `ECU-NW-FW` | Time sync / TSN switch / Firewall (D7) | `gPTP` grandmaster and StbM, Qbv/Qci/FRER, MACsec and deny-by-default rules |

**Out of scope:** mechanical hydraulic fallback design, sensor ASIC/RF front-end design, cloud fleet analytics, personalisation/infotainment functions, and certification of any production L3/L4 feature. See [Reality Cross-Check](#reality-cross-check) for the open calibration ledger.

---

## 2. Regulatory and Standards Anchors (accessed 2026-12-26)

| Anchor | Normative use in this feature | Primary URL |
|---|---|---|
| ISO 26262-9:2018 Clause 5, Table 1, Clause 7 | ASIL decomposition of an ASIL-D safety requirement into `ASIL B(D) + ASIL B(D)`, `ASIL C(D) + ASIL A(D)` or `ASIL D(D) + QM(D)`; each decomposed requirement must comply with the initial requirement by itself (5.4.4); random-hardware-failure evaluation unchanged (5.4.5); integration and verification at pre-decomposition ASIL (5.4.12); DFA evidence for sufficient independence (5.4.3, Clause 7) | `https://www.iso.org/standard/68391.html` |
| ISO 21448:2022 (SOTIF) | Functional insufficiencies, triggering conditions (7.3.3: ODD, weather, dirt, glare, poor reflection, EMI, alignment, fusion, authority), ODD (3.21) and acceptance criteria (7.4); excludes ISO 26262 faults and cybersecurity threats | `https://www.iso.org/standard/77490.html` |
| ISO 34503:2023 / ISO 34505:2025 | ODD taxonomy and scenario-based test-case generation for functional safety and SOTIF | `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` |
| UN R157 Rev.1 (01 series) | Transition demand escalation latest 4 s (5.4.3.2); MRM earliest 10 s after transition demand start (5.4.4.1), immediately on severe failure (5.4.4.1.1); deceleration aim not greater than 4.0 m/s², hazard lights at MRM start (5.5.2); standstill, deactivation, no movement without manual input (5.5.4); reactivation only after new engine start/run cycle (5.5.5) | `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` |
| UN R152 Supplement 6 to 02 series (WP.29 199th session, 2026; entry into force pending) | Draft paras 5.4.4.1–5.4.4.3: AEBS deactivated upon ADS activation, auto-reactivated upon deactivation; 12-month transition allowance in para 12.3.3 | `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` |
| ISO 23150-1/-2/-20:2026 | Logical sensor-to-fusion interfaces; -20 defines sensor performance, sensor health information, sensor calibration and common sensor input interfaces; electrical/mechanical and raw-data interfaces excluded | `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` |
| AUTOSAR AP R24-11 `ara::adi::sensoritf` | Non-platform sensor services via `ara::com`; `CapabilityVector`, `SensorPerformanceService`, `SensorHealthInformationService`, `SensorTimeSync`, `SensorExternallyDisturbed`, `InterfaceCycleTimeVariation`; AP at best SEooC | `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` |
| AUTOSAR FO R24-11 E2E / TSN | E2E covers periodic or semi-periodic data, provides detection only and does not trigger reactions; Profile 2 cannot detect message delay without an external timeout; IEEE 802.1AS/Qbv/Qci/CB profiling; +/-500 ns over 7 hops is an AVB target, not an automotive capture-skew guarantee | `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` |
| ISO/SAE 21434:2021, UN R155 / R156 | TARA, CSMS, SUMS, authenticated update, RXSWIN and rollback | `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` |
| ISO 14229-1 / ISO 13400-2 | UDS `0x10`/`0x19`/`0x22`/`0x29`/`0x31`/`0x84`/`0x85`, P2Server 50 ms, P2* 5000 ms *(standard defaults)*, DoIP transport | `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` |

---

## 3. Use-Case Catalogue (`UC-MRM-*`)

| Use case | Title and narrative | Primary canonical IDs | Preconditions | Successful outcome | Failure / safe-state path | Anchor |
|---|---|---|---|---|---|---|
| `UC-MRM-001` | Normal perception-to-actuation chain: capture, ISO 23150/ADI fusion, envelope-checked motion request, D2 braking/steering | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ZCU-FL/FR` | Ignition on, calibrated sensors, gPTP synced, ODD valid, driver present | Bounded motion request executed with E2E and SecOC intact | E2E or envelope failure cancels request; L2+ fail-silent, L3 escalates | ISO 23150-1:2026; ISO 26262-9:2018 |
| `UC-MRM-002` | Sensor-fusion degradation: camera glare, radar external disturbance, LiDAR partial scan or calibration drift reported via ISO 23150-20 health/performance interfaces | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-CA`, `ZCU-FL/FR/RL/RR` | Minimum redundant sensor set defined per ODD | Source quarantined, fusion degrades gracefully or exits ODD | Below minimum sensor set -> transition demand then MRM | ISO 23150-20:2026; ISO 21448:2022 7.3.3 |
| `UC-MRM-003` | Cross-modality disagreement and SOTIF false positive (for example a road sign misclassified as a lead object) without E/E fault | `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-CH-BBW` | Two independent modalities available | Plausibility gate suppresses false deceleration and flags trigger condition | Unresolved disagreement -> ODD exit, no unsafe braking | ISO 21448:2022 3.30 and 7.4 |
| `UC-MRM-004` | `gPTP` time-sync loss on the TSN backbone, grandmaster failover and holdover expiry | `ECU-NW-TSYNC`, `ECU-AD-SF`, `ECU-AD-DC`, `ZCU-*` | StbM time base active, dual TSN planes | BMCA re-converges within holdover; timestamped fusion continues | Holdover expiry -> fusion freeze, ODD exit and MRM | AUTOSAR FO R24-11 TSN; IEEE 802.1AS |
| `UC-MRM-005` | ASIL-D decomposition and FFI enforcement between primary HPC path and independent safety-island evaluator | `HPC-ADAS`, `ECU-AD-DC`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-SY-SAFE` | DFA and SEooC assumptions of use closed | `ASIL B(D) + ASIL B(D)` *(illustrative)* redundant evaluation with independent power/clock/CAN FD | Independence not proven -> both channels inherit ASIL-D; mismatch -> MRM | ISO 26262-9:2018 5.4.3, 5.4.4, 5.4.9 |
| `UC-MRM-006` | Planned ODD boundary approach: transition demand, escalation and driver handover | `ECU-AD-ADS`, `ECU-AD-DC`, `ECU-SY-DCM` | L3 ALKS feature active within declared ODD | Driver resumes within UN R157 transition window; ADS deactivates cleanly | Escalation at 4 s, MRM earliest 10 s after demand start | UN R157 Rev.1 5.4.2–5.4.4 |
| `UC-MRM-007` | Unresponsive driver: MRM to target stop area within current lane, standstill and post-MRM lockout | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-BD-LCM` | Transition demand escalated, driver no takeover | Deceleration aim <=4.0 m/s², hazard lights at MRM start, standstill, no move-away | Standstill achieved, system deactivated, reactivation only after new engine start/run cycle | UN R157 Rev.1 5.5.1–5.5.5 |
| `UC-MRM-008` | Severe failure immediate MRM and primary-to-redundant brake switchover | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-SY-SAFE` | Severe HPC, primary BBW or supply fault detected | Immediate MRM (5.4.4.1.1), backup brake takes over without torque gap, EPB hold at standstill | Both brake channels lost -> hard-wired safe-state gate and EDR latch | UN R157 Rev.1 5.4.4.1.1; ISO 26262-9:2018 |
| `UC-MRM-009` | EPS torque limiter and bounded lateral MRM path with driver override priority | `ECU-AD-CTRL`, `ECU-CH-EPS`, `ECU-CH-VDC` | Valid lane/target stop area, EPS health OK | Bounded assist torque keeps vehicle in lane or target stop area | EPS reject or driver steering override -> cancel ADAS steering, preserve manual steering | UN R157 Rev.1 5.2.6 and 6.2.5.1 |
| `UC-MRM-010` | AEBS/ADS mode-arbitration interlock | `ECU-AD-CA`, `ECU-AD-ADS`, `ECU-CH-CA`, `ECU-CH-VDC` | Both AEBS and ADS features installed | AEBS deactivated while ADS active, auto-reactivated when ADS deactivates | Conflicting brake requests suppressed by single authority gate | UN R152 Supp 6 draft 5.4.4.1–5.4.4.3 |
| `UC-MRM-011` | Independent safety supervisor hard-wired safe-state gate and EDR evidence latch | `ECU-SY-SAFE`, `ECU-AD-CTRL`, `ECU-SY-EDR`, `ECU-SY-DEM` | Independent supply and clock alive | Heartbeat timeout or dual-inverted state mismatch asserts safe-state gate; MRM reason and pre-event snapshot latched | Supervisor internal fault -> fail-safe gate asserted by hardware default | ISO 26262-9:2018; REQ-SY-SAFE-001..003 |
| `UC-MRM-012` | Single zonal controller loss with preservation of braking, steering and MRM path | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-ADAS`, `ECU-SY-SAFE` | All four ZCU heartbeats active | Zone heartbeat loss triggers safe-default substitution; G1/G4 loops intact | Lost sensor rim sources quarantine; ODD exit and MRM if minimum set lost | REQ-NW-SF-001..003 |
| `UC-MRM-013` | Security negative tests: spoofed motion request, SecOC replay, forged diagnostic inhibit of MRM | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-DCM` | HSM keys and freshness counters provisioned | Forged or replayed frames rejected; security event logged; braking preserved | Flood rate-limited without safety-heartbeat jitter; MRM inhibit impossible | ISO/SAE 21434; UN R155 |
| `UC-MRM-014` | Diagnostics, signed variant manifest, OTA gating and rollback | `ECU-AD-DC`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-OTA`, `ECU-SY-EDR` | Tester authenticated, golden A/B slot present | DoIP/UDS conformance, RXSWIN readback, campaign deferred while MRM active | Tampered manifest -> fail-silent ADAS gate; failed boot confirmation -> golden slot rollback | UN R156; ISO 14229-1; ISO 13400-2 |

---

## 4. Requirements (All 8 Mandatory Types)

Numeric values are *(illustrative)* or *(assumption)* unless the cited primary source is named in the requirement or in [Section 2](#2-regulatory-and-standards-anchors-accessed-2026-12-26). Priority P0 = safety-critical gate, P1 = required, P2 = supporting.

### 4.1 Functional Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-FUN-001` | `ECU-AD-DC` and `ECU-AD-SF` shall ingest time-aligned ISO 23150/ADI sensor interfaces, publish an environmental model and ODD status, and `ECU-AD-CTRL` shall forward only envelope-checked motion requests over the direct safety channel to `ECU-CH-BBW` and `ECU-CH-EPS`. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-001`, `STP-MRM-001`, `ITP-MRM-001` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-AD-CTRL`, `HPC-ADAS`; `UC-MRM-001` |
| `REQ-MRM-FUN-002` | The fusion health monitor shall aggregate `SensorPerformanceInterface`, `SensorHealthInformationInterface` and `SensorCalibrationInterface` signals plus ADI `CapabilityVector`, compute a per-source degradation bitmask and compare the available sensor set against the ODD minimum set. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-002`, `ITP-MRM-002`, `UTP-MRM-001` | `ECU-AD-SF`, `ECU-AD-DC`; `UC-MRM-002` |
| `REQ-MRM-FUN-003` | The MRM arbitrator shall manage `NOMINAL`, `DEGRADED`, `TRANSITION_DEMAND`, `MRM` and `SAFE_STOP`, select a target stop area, command deceleration and hazard-lamp activation at MRM start, and hold standstill until the UN R157 Rev.1 restart condition. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-006`, `ATP-MRM-007`; UN R157 Rev.1 5.4–5.5 | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-AD-DC`; `UC-MRM-006`, `UC-MRM-007` |
| `REQ-MRM-FUN-004` | The redundant brake supervisor shall detect primary `ECU-CH-BBW` loss and command `ECU-CH-BBW-RED` with continuous deceleration demand, preserving achieved braking without a torque gap and applying `ECU-CH-EPB` hold at standstill. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-008`, `STP-MRM-004`, `ITP-MRM-004` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPB`, `ECU-SY-SAFE`; `UC-MRM-008` |
| `REQ-MRM-FUN-005` | The EPS torque limiter shall bound lateral assist torque and steering-rate demand during MRM, support trajectory following to the target stop area, give immediate priority to driver steering override and fall passive-safe on `ECU-CH-EPS` rejection. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-009`, `ITP-MRM-005` | `ECU-CH-EPS`, `ECU-AD-CTRL`, `ECU-CH-VDC`; `UC-MRM-009` |

### 4.2 Performance / Timing Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-PRF-001` | End-to-end capture-to-brake-request latency shall be <=100–150 ms *(illustrative)*, with the ASIL-D safety-island evaluator sub-chain <20 ms *(illustrative)* and worst-axle brake response <=0.6 s *(sourced from UN R13-H summary cited in the D2 domain derivation)*. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-001`, `STP-MRM-001` (HIL timestamp trace) | `ECU-AD-SF`, `ECU-AD-CTRL`, `ECU-CH-BBW`; `UC-MRM-001` |
| `REQ-MRM-PRF-002` | Source supervision budgets *(illustrative)*: radar 20 ms TX / 60 ms timeout / 3-cycle debounce; camera 30–60 fps / 100 ms timeout / 3-frame debounce; LiDAR 10–20 Hz / 150 ms timeout / partial-scan veto; fusion cycle 20 ms with >50 ms deadline-miss escalation; motion request 10 ms cycle / 30 ms timeout / 3-cycle debounce. | ASIL-D *(illustrative)* / P0 | `STP-MRM-002`, `ITP-MRM-002` | `ECU-AD-SF`, `ECU-AD-DC`, `ZCU-FL/FR/RL/RR`; `UC-MRM-002` |
| `REQ-MRM-PRF-003` | `ECU-NW-TSYNC` shall distribute the IEEE 802.1AS `gPTP` timebase via StbM; +/-500 ns over 7 hops is cited as an AVB target *(sourced)*, while cross-modality capture skew <1 ms and 100 ms holdover before fusion freeze are *(assumption)* pending per-sensor exposure/chirp/scan timestamp calibration. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-004`, `STP-MRM-003` | `ECU-NW-TSYNC`, `ECU-AD-SF`, `HPC-ADAS`; `UC-MRM-004` |
| `REQ-MRM-PRF-004` | UN R157 Rev.1 timing: transition demand escalation latest 4 s after demand start (5.4.3.2), MRM earliest 10 s after demand start (5.4.4.1) and immediately on severe failure (5.4.4.1.1), deceleration aim <=4.0 m/s² (5.5.2); primary-to-backup brake switchover <=20 ms *(illustrative)* and no lane-change start within the first 3 s of MRM unless needed to reach the target stop area (5.2.6.5.2.3). | ASIL-D *(illustrative; regulatory values sourced)* / P0 | `ATP-MRM-006`, `ATP-MRM-007`, `ATP-MRM-008`; `STP-MRM-004` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`; `UC-MRM-006`..`009` |
| `REQ-MRM-PRF-005` | ASIL-D safety-island task period 2 ms with WCET <=1.0 ms, HPC steady-state compute reservation <=60 % *(illustrative/assumption)* to survive thermal derate; UDS P2Server 50 ms and P2* 5000 ms *(standard defaults)*. | ASIL-D *(illustrative)* / P1 | `STP-MRM-005`, `ITP-MRM-006`, `UTP-MRM-005` | `ECU-AD-SAFETY-ISLAND` role (`ECU-AD-CA`, `ECU-AD-CTRL`), `ECU-SY-SAFE`; `UC-MRM-005`, `UC-MRM-014` |

### 4.3 Safety Requirements (ISO 26262 / ISO 21448 SOTIF)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-SAF-001` | Safety Goal `SG-MRM-001`: prevent unreasonable risk from unintended deceleration or steering and from loss of braking or steering during an active ADS/MRM. ISO 26262-9:2018 Table 1 permits decomposing the ASIL-D requirement into `ASIL B(D) + ASIL B(D)` across HPC primary and safety-island evaluator *(illustrative tuple)*; each decomposed requirement shall comply with the initial requirement by itself (5.4.4), random hardware failure evaluation remains unchanged (5.4.5) and independence shall be proven by DFA (5.4.3), otherwise both inherit ASIL-D. | ASIL-D / `ASIL B(D) + ASIL B(D)` *(conditional, illustrative)* / P0 | `ATP-MRM-005`, `STP-MRM-006`, DFA and FMEDA review | `HPC-ADAS`, `ECU-AD-CA`, `ECU-AD-CTRL`, `ECU-SY-SAFE`; `UC-MRM-005` |
| `REQ-MRM-SAF-002` | Technical Safety Requirement `TSR-MRM-002`: the independent evaluator shall check primary motion requests against actuator envelope, vehicle dynamics and a diverse second channel; mismatch or timeout shall initiate MRM via `ECU-CH-BBW-RED` and `ECU-CH-EPS`; FFI between ASIL-D and QM/NPU/GPU/DDR shall be proven by spatial/temporal partitioning and resource-group budgets. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-005`, `STP-MRM-006`, `ITP-MRM-007` | `ECU-AD-CTRL`, `ECU-AD-CA`, `HPC-ADAS`; `UC-MRM-005` |
| `REQ-MRM-SAF-003` | `SAFETY-ISLAND` shall have an independent unswitched supply with hold-up storage *(assumption: 10 s)*, independent clock, lockstep core, dedicated CAN FD transceiver and hard-wired safe-state I/O; `ECU-SY-SAFE` shall use dual-inverted safety state and a windowed watchdog so loss of HPC compute cannot disable MRM. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-011`, `ATP-MRM-012`, `STP-MRM-007`, `HWE-MRM-002` | `ECU-AD-SAFETY-ISLAND` role, `ECU-SY-SAFE`, `ECU-CH-BBW-RED`; `UC-MRM-011`, `UC-MRM-012` |
| `REQ-MRM-SAF-004` | SOTIF measures per ISO 21448:2022 shall cover ODD boundaries, glare, occlusion, adverse weather, dirt, condensation, poor reflection, radar/LiDAR interference, sensor misalignment, multi-sensor fusion limits and map staleness via cross-modality plausibility, degradation flags and ODD exit, with no E/E fault present. | ASIL-B/D *(illustrative)* + SOTIF / P0 | `ATP-MRM-002`, `ATP-MRM-003`, scenario V&V per ISO 34505:2025 | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-ADS`; `UC-MRM-002`, `UC-MRM-003` |
| `REQ-MRM-SAF-005` | Safe state shall be mode-dependent: production L2+ ADAS cancels its request (fail-silent, driver retains control); forward-looking L3/L4 fails operationally into MRM with deceleration aim <=4.0 m/s², hazard lights at MRM start, standstill, system deactivation, no move-away without manual input and reactivation only after a new engine start/run cycle (UN R157 Rev.1 5.5.2–5.5.5), with `ECU-SY-EDR` trigger. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-007`, `ATP-MRM-009`, `STP-MRM-008` | `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-SY-EDR`; `UC-MRM-007` |
| `REQ-MRM-SAF-006` | Mode arbitration shall enforce the UN R152 Supplement 6 draft interlock: AEBS deactivated upon ADS activation and not activatable while ADS is active, automatically reactivated on ADS deactivation (paras 5.4.4.1–5.4.4.3), with a market applicability check because entry into force is pending and a 12-month transition exists (12.3.3). | ASIL-D *(illustrative)* / P0 | `ATP-MRM-010`, `ITP-MRM-008` | `ECU-AD-CA`, `ECU-AD-ADS`, `ECU-CH-CA`, `ECU-CH-VDC`; `UC-MRM-010` |

### 4.4 Security Requirements (ISO/SAE 21434 / UN R155)

| ID | Requirement statement | CAL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-SEC-001` | TARA-driven authentication shall protect all external and motion-request paths: SecOC MAC plus freshness on safety CAN FD, MACsec on the TSN backbone, TLS 1.3 for backend links, and ETSI ITS certificate chain to trust anchor plus `ITS-AID`/`SSP` and CRL/CTL freshness for V2X; unauthenticated, replayed or stale frames shall be dropped before fusion. | CAL 3 *(assumption)* / P0 | `ATP-MRM-013`, `STP-MRM-009`, `ITP-MRM-009` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-NW-FW`, `ECU-AD-V2X`; `UC-MRM-013` |
| `REQ-MRM-SEC-002` | Secure boot with signed images, monotonic anti-rollback counters and perception-model hash verification shall gate activation of ADAS partitions; failure shall select the signed golden A/B slot and log a security event to `ECU-SY-SOC` / `ECU-SY-EDR`. | CAL 3 *(assumption)* / P0 | `ATP-MRM-013`, `ATP-MRM-015`, `ITP-MRM-010` | `HPC-ADAS`, `ECU-AD-DC`, `ECU-AD-SF`; `UC-MRM-014` |
| `REQ-MRM-SEC-003` | UDS `0x29` Authentication (preferred over `0x27`) shall gate calibration writes, MRM parameterisation and actuator test routines; no unauthenticated diagnostic path may suppress, inhibit or reconfigure an active MRM; security traffic flooding shall be rate-limited without increasing safety-heartbeat jitter. | CAL 2 *(assumption)* / P0 | `ATP-MRM-013`, `ITP-MRM-011`, `UTP-MRM-006` | `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-AD-DC`; `UC-MRM-013`, `UC-MRM-014` |
| `REQ-MRM-SEC-004` | Deny-by-default firewall rules on `ZCU-*` and `HPC-ADAS` boundaries shall prevent security, OTA and diagnostic elements from asserting actuator outputs or corrupting safety-plane state; dependent failure analysis shall cover shared power, clock, bus and key material. | CAL 3 *(assumption)* / P0 | `ATP-MRM-013`, `STP-MRM-010`, DFA review | `ECU-NW-FW`, `ECU-SY-SAFE`, `ZCU-FL/FR/RL/RR`; `UC-MRM-013` |

### 4.5 Diagnostics Requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-DIA-001` | All participating ECUs shall be reachable via DoIP ISO 13400-2 and UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x29`, `0x2E`, `0x31`, `0x84`, `0x85` with authenticated session gating and P2/P2* budgets; DTC freeze-frames and DID/RID allow-lists shall be verified across ZCU gateway routes. | ASIL-B / P1 | `ATP-MRM-014`, `ITP-MRM-011` | `ECU-AD-DC`, `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-SY-DCM`, `ZCU-*`; `UC-MRM-014` |
| `REQ-MRM-DIA-002` | Sensor health, calibration checksum, thermal defect, external disturbance, E2E CRC/counter, gPTP holdover and zone heartbeat faults shall set source-specific DTCs *(illustrative numbering `U1A10`–`U1A3F`)* and update the `DEGRADED_PERCEPTION` bitmask in the `ECU-AD-DC` health DID; `ECU-SY-DEM` shall debounce, mature and heal entries. | ASIL-B/D *(illustrative)* / P0 | `ATP-MRM-002`, `ATP-MRM-014`, `STP-MRM-011` | `ECU-AD-DC`, `ECU-AD-SF`, `ECU-SY-DEM`; `UC-MRM-002`, `UC-MRM-014` |
| `REQ-MRM-DIA-003` | `ECU-AD-ADS` and `ECU-AD-CTRL` shall expose MRM reason, transition-demand timestamp, achieved deceleration, redundancy switchover count and safety-island decision hash DIDs to `ECU-SY-EDR`, which writes a tamper-evident pre-event snapshot retrievable only in a secured diagnostic session. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-011`, `ATP-MRM-014`, `STP-MRM-012` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-SY-EDR`; `UC-MRM-011` |
| `REQ-MRM-DIA-004` | OTA campaign execution shall be gated on RXSWIN and signed manifest, blocked while `TRANSITION_DEMAND` or `MRM` is active *(assumption)*, and shall restore `0x85 01` / `0x28 01` on abort or rollback. | ASIL-B / SEC / P1 | `ATP-MRM-015`, `ITP-MRM-012` | `ECU-SY-OTA`, `ECU-SY-DCM`, `HPC-ADAS`; `UC-MRM-014` |

### 4.6 Configuration / Variant Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-CFG-001` | `VAR-CEV-001` *(assumption: base electric vehicle)* instantiates L2+ fail-silent ADAS with `ECU-CH-BBW` and `ECU-CH-BBW-RED` hardware present *(assumption)* but L3 `ECU-AD-ADS` MRM disabled by signed variant manifest. | QM / P1 | `ATP-MRM-015` (variant matrix) | `ECU-AD-DC`, `ECU-CH-BBW-RED`; `UC-MRM-014` |
| `REQ-MRM-CFG-002` | `VAR-PSUV-001` *(assumption: premium SDV)* enables forward-looking L3 fail-operational dual-compute diversity, ISO 23150-20 full sensor health reporting and UN R157 ALKS ODD parameters with MRM target stop-area policy. | ASIL-D *(illustrative)* / P1 | `ATP-MRM-015`, `STP-MRM-006` | `ECU-AD-ADS`, `ECU-AD-CTRL`, `HPC-ADAS`; `UC-MRM-005`, `UC-MRM-007` |
| `REQ-MRM-CFG-003` | `VAR-CVAN-001` *(assumption: commercial van)* selects UN R151 BSIS and UN R152 AEBS parameter sets with a heavy-vehicle MRM deceleration and stopping-distance calibration *(assumption)*; parking and night vision are disabled. | ASIL-B/D *(illustrative)* / P2 | `ATP-MRM-015` | `ECU-AD-DC`, `ECU-AD-CA`, `ECU-CH-BBW`; `UC-MRM-010`, `UC-MRM-014` |
| `REQ-MRM-CFG-004` | A signed variant manifest at boot selects the certified calibration and parameter set; an unknown, mismatched or tampered manifest shall fail-silent the ADAS activation gate; static route, fusion and supervisor tables shall be CRC-protected with last-known-good fallback. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-015`, `ITP-MRM-013` | `ECU-AD-DC`, `ECU-AD-ADS`, `ZCU-*`; `UC-MRM-014` |

### 4.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-IF-001` | Sensor-to-fusion interfaces shall implement ISO 23150-1/-2/-11/-12/-13/-14/-20:2026 semantics and AUTOSAR AP R24-11 `ara::adi::sensoritf` via `ara::com` non-platform services, checking `CapabilityVector` at initialisation; mandatory health signals include `SensorHealthInformationInterface`, `SensorPerformanceInterface`, `SensorTimeSync`, `SensorExternallyDisturbed` and `InterfaceCycleTimeVariation`; raw coax camera video and raw point clouds are explicitly outside ISO 23150. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-002`, `ITP-MRM-001`, `ITP-MRM-002` | `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`, `ZCU-FL/FR`; `UC-MRM-001`, `UC-MRM-002` |
| `REQ-MRM-IF-002` | Safety CAN FD motion channels shall use AUTOSAR E2E Profile 5 (CRC-16 polynomial 0x1021, 8-bit counter, explicit DataID) plus SecOC MAC/freshness, big-endian signal byte order and SI units (m, m/s², rad, Nm, s); DDS topics shall carry QoS deadline and liveliness; E2E is detection-only for periodic/semi-periodic data and the consumer owns timeout and safe-default reaction. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-001`, `ITP-MRM-003`, `UTP-MRM-002` | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`; `UC-MRM-001`, `UC-MRM-008` |
| `REQ-MRM-IF-003` | `ECU-NW-TSYNC` shall distribute the IEEE 802.1AS `gPTP` timebase and StbM, publish sync status (`SYNCED`, `HOLDOVER`, `FREE_RUNNING`), and `ECU-NW-SW` shall protect safety streams with 802.1Qbv gates, 802.1Qci policing and 802.1CB FRER over dual TSN planes with MACsec on the backbone. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-004`, `STP-MRM-003`, `ITP-MRM-004` | `ECU-NW-TSYNC`, `ECU-NW-SW`, `HPC-ADAS`, `ZCU-*`; `UC-MRM-004` |
| `REQ-MRM-IF-004` | `ECU-AD-DC` shall expose SOME/IP + SOME/IP-SD services `ModeArbitration`, `SensorHealth`, `ODDStatus` and `MRMStatus` using big-endian wire serialisation and a signed service-discovery allow-list; CP-to-AP signal-to-service translation shall occur at `ZCU-*` / gateway boundaries. | ASIL-B/D *(illustrative)* / P1 | `ITP-MRM-005`, `ITP-MRM-006` | `ECU-AD-DC`, `ECU-AD-ADS`, `ZCU-FL/FR/RL/RR`; `UC-MRM-006`, `UC-MRM-011` |
| `REQ-MRM-IF-005` | A direct ASIL-D safety channel from `ECU-AD-CTRL` / `ECU-AD-CA` on `SAFETY-ISLAND` to `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-SY-SAFE` shall use isolated CAN FD plus hard-wired safe-state I/O; `ZCU-*` shall expose zone heartbeat and eFuse status and substitute configured safe defaults for invalid rim PDUs. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-011`, `ATP-MRM-012`, `ITP-MRM-007` | `ECU-AD-CA`, `ECU-AD-CTRL`, `ZCU-FL/FR/RL/RR`, `ECU-SY-SAFE`; `UC-MRM-008`, `UC-MRM-012` |

### 4.8 Environmental, EMC, Thermal and Power Requirements

| ID | Requirement statement | ASIL / Priority | Acceptance / Verification | Trace (canonical ID / UC) |
|---|---|---|---|---|
| `REQ-MRM-ENV-001` | All participating hardware shall satisfy UN R10 EMC immunity and emissions and ISO 16750 / LV 124 mechanical, temperature, humidity and electrical loading so radiated or conducted disturbances cannot cause unintended brake, steer or MRM actuation. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-016`, `STP-MRM-011` (EMC chamber with live actuator monitoring) | `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ZCU-*`; `UC-MRM-001`..`014` |
| `REQ-MRM-ENV-002` | `SAFETY-ISLAND`, `ECU-CH-BBW-RED` and `ECU-SY-SAFE` shall use an independent unswitched 12 V branch with independent clock, CAN FD transceiver and hold-up storage *(assumption: 10 s)*; a single eFuse trip shall never remove both `ECU-CH-BBW` and `ECU-CH-BBW-RED`; cold-crank dip and load dump shall not reset the safety path. | ASIL-D *(illustrative)* / P0 | `ATP-MRM-008`, `ATP-MRM-012`, `ATP-MRM-016`, `STP-MRM-007` | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-SY-SAFE`, `ZCU-*`; `UC-MRM-008`, `UC-MRM-012` |
| `REQ-MRM-ENV-003` | Active power budgets *(illustrative)*: `HPC-ADAS` 250 W peak / 45 W cruise, safety island 8 W peak / 3 W cruise, each `ZCU-*` 6–10 W; sensor heaters shall be load-shed during crank dip while the independent safety branch stays supplied; parked quiescent target <=30 mA *(illustrative)*. | QM / ASIL-D *(supporting)* / P2 | `ATP-MRM-016`, `STP-MRM-011` (power measurement) | `HPC-ADAS`, `ECU-AD-SAFETY-ISLAND` role, `ZCU-*`, `ECU-EN-EFUSE`; `UC-MRM-008`, `UC-MRM-014` |
| `REQ-MRM-ENV-004` | Thermal derating shall shed QM inference and comfort loads first; the ASIL-D MRM compute and actuation reserve shall never be throttled; operating temperature range -40 C to +85 C *(illustrative OEM target)* with thermal shock and humidity qualification. | ASIL-D *(illustrative)* / P1 | `ATP-MRM-016`, `STP-MRM-011` (thermal chamber and DVFS stress) | `HPC-ADAS`, `ECU-CH-BBW`, `ECU-CH-EPS`; `UC-MRM-005`, `UC-MRM-014` |
| `REQ-MRM-ENV-005` | Environmental impairments (glare, rain, snow, dirt, condensation, icing, poor reflection, inter-vehicle radar/LiDAR interference, EMI, vibration and misalignment) shall be mapped to ISO 23150-20 sensor performance/health signals and to ODD-exit trigger conditions per ISO 21448:2022 7.3.3. | ASIL-B/D *(illustrative)* + SOTIF / P0 | `ATP-MRM-002`, `ATP-MRM-003`, `ATP-MRM-016` | `ECU-AD-SF`, `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`; `UC-MRM-002`, `UC-MRM-003` |

---
`REQ-MRM-ENV-001` and its adverse-weather acceptance cases respond to `W3-046` on per-modality sensor degradation.

`REQ-MRM-IF-001` cites `W7-013` and `G5-001` for E2E signal integrity and gateway translation correctness on the fallback path.

`REQ-MRM-CFG-001` constrains ODD/calibration variant binding against `W7-024` and `W1-011`.

`REQ-MRM-DIA-001` specifies fault reporting and boundary-value diagnostics per `W3-044` and `W3-041`.

`REQ-MRM-SEC-001` limits the ADAS attack surface and in-vehicle security-stack gaps documented in `G2-024` and `W2-028`.

`REQ-MRM-SAF-001` resolves actuator-conflict, FFI and unknown-unsafe-scenario risks recorded in `G2-032`, `W7-006`, `W7-007` and `W4-017`.

`REQ-MRM-PRF-001` sets FTTI and latency budgets against `G2-002`, `W1-010` and `W7-015` on ADAS priority assignment and multicore timing analysis.

`REQ-MRM-FUN-001` addresses the perception/fusion-to-actuation chain, ODD exit and L3-versus-L4 fallback ownership gaps in `G5-013`, `G5-014` and `G2-033`.

## 5. Acceptance Criteria (`ATP-MRM-*`) and Status Gates

Each acceptance criterion carries an explicit `Implements` directive naming the requirements it verifies and `**Status**: Approved` before its paired verification phase may execute.

| ATP ID | Acceptance criterion and pass condition | **Implements**: | Paired development artefact | Gate |
|---|---|---|---|---|
| `ATP-MRM-001` | Vehicle/HIL closed-loop perception-to-brake: ISO 23150/ADI frames, fusion, envelope-checked request, E2E/SecOC and achieved brake demand within PRF-001 latency; no unintended deceleration. | `REQ-MRM-FUN-001`, `REQ-MRM-PRF-001`, `REQ-MRM-IF-001`, `REQ-MRM-IF-002` | `SYS-MRM-001`, `SYS-MRM-002` | **Status**: Approved |
| `ATP-MRM-002` | Fault-injection matrix of ISO 23150-20 sensor performance/health/calibration degradation; source quarantine, bitmask DID and DTC reporting; ODD minimum-set decision correct in every case. | `REQ-MRM-FUN-002`, `REQ-MRM-PRF-002`, `REQ-MRM-SAF-004`, `REQ-MRM-DIA-002`, `REQ-MRM-IF-001`, `REQ-MRM-ENV-005` | `SYS-MRM-002`, `SYS-MRM-008` | **Status**: Approved |
| `ATP-MRM-003` | SOTIF scenario campaign (glare, occlusion, adverse weather, road sign as lead object, map staleness) per ISO 21448:2022 and ISO 34505:2025: cross-modality plausibility blocks false braking and triggers ODD exit when confidence insufficient. | `REQ-MRM-SAF-004` | `SYS-MRM-008` | **Status**: Approved |
| `ATP-MRM-004` | `gPTP` grandmaster failover, Qbv/FRER protection and holdover expiry: fusion continues within skew budget during holdover, freezes on expiry, publishes sync status and initiates ODD exit/MRM. | `REQ-MRM-PRF-003`, `REQ-MRM-IF-003` | `SYS-MRM-003`, `ARCH-MRM-004` | **Status**: Approved |
| `ATP-MRM-005` | ISO 26262-9:2018 Clause 5 decomposition review: Table 1 tuple justified, 5.4.4 self-compliance of each path, 5.4.5 PMHF unchanged, DFA and FFI evidence for power/clock/CAN FD/compute, mismatch triggers MRM. | `REQ-MRM-SAF-001`, `REQ-MRM-SAF-002` | `SYS-MRM-004`, `SYS-MRM-007` | **Status**: Approved |
| `ATP-MRM-006` | Transition demand and handover: planned ODD exit demand precedes event, escalation latest 4 s (UN R157 Rev.1 5.4.3.2), MRM earliest 10 s after demand start (5.4.4.1), driver takeover cancels MRM cleanly. | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-IF-004` | `SYS-MRM-005`, `ARCH-MRM-005` | **Status**: Approved |
| `ATP-MRM-007` | Unresponsive driver MRM: deceleration aim <=4.0 m/s² and hazard lights at MRM start (UN R157 Rev.1 5.5.2), target stop area or current lane, standstill, deactivation, no move-away without manual input, reactivation only after new engine start/run cycle (5.5.4–5.5.5), EDR trigger. | `REQ-MRM-FUN-003`, `REQ-MRM-PRF-004`, `REQ-MRM-SAF-005`, `REQ-MRM-DIA-003` | `SYS-MRM-005`, `SYS-MRM-009` | **Status**: Approved |
| `ATP-MRM-008` | Severe failure immediate MRM and brake redundancy: primary `ECU-CH-BBW` loss switches to `ECU-CH-BBW-RED` within 20 ms *(illustrative)* with no torque gap; EPB hold at standstill; independent supply survives single eFuse trip. | `REQ-MRM-FUN-004`, `REQ-MRM-PRF-004`, `REQ-MRM-IF-002`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` | `SYS-MRM-006`, `HWE-MRM-002` | **Status**: Approved |
| `ATP-MRM-009` | EPS torque limiter: bounded assist and steering rate in MRM, lane departure avoided, immediate driver steering override priority, passive-safe on EPS rejection. | `REQ-MRM-FUN-005`, `REQ-MRM-SAF-005` | `SYS-MRM-006`, `ARCH-MRM-006` | **Status**: Approved |
| `ATP-MRM-010` | AEBS/ADS arbitration: AEBS deactivated on ADS activation, no simultaneous AEBS braking, auto-reactivation on ADS deactivation; market applicability of UN R152 Supp 6 recorded. | `REQ-MRM-SAF-006` | `SYS-MRM-010`, `ARCH-MRM-005` | **Status**: Approved |
| `ATP-MRM-011` | Safety supervisor and evidence: heartbeat loss or dual-inverted state mismatch asserts hard-wired safe-state gate within FTTI; MRM reason, achieved deceleration, switchover count and decision hash latched in `ECU-SY-EDR`. | `REQ-MRM-SAF-003`, `REQ-MRM-DIA-003`, `REQ-MRM-IF-005` | `SYS-MRM-007`, `HWE-MRM-003` | **Status**: Approved |
| `ATP-MRM-012` | Single `ZCU-FL/FR/RL/RR` power-cut: safe-default substitution, no loss of braking/steering/MRM, sensor rim degradation triggers ODD exit when minimum set lost. | `REQ-MRM-SAF-003`, `REQ-MRM-IF-005`, `REQ-MRM-ENV-002` | `SYS-MRM-007`, `SYS-MRM-003` | **Status**: Approved |
| `ATP-MRM-013` | Security negative suite: forged/replayed SecOC motion frames, MACsec tamper, V2X certificate/permission/revocation failures, unauthenticated UDS MRM inhibit and traffic flooding all rejected without safety-heartbeat jitter increase. | `REQ-MRM-SEC-001`, `REQ-MRM-SEC-002`, `REQ-MRM-SEC-003`, `REQ-MRM-SEC-004` | `SYS-MRM-010`, `ARCH-MRM-010` | **Status**: Approved |
| `ATP-MRM-014` | Diagnostic conformance: DoIP/UDS session and service matrix, NRC handling, P2/P2* timing, DTC freeze-frame and healing, secured EDR readback. | `REQ-MRM-DIA-001`, `REQ-MRM-DIA-002`, `REQ-MRM-DIA-003` | `SYS-MRM-011`, `ARCH-MRM-011` | **Status**: Approved |
| `ATP-MRM-015` | Variant and update matrix: `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` feature gating, tampered manifest fail-silent, OTA deferral during MRM, RXSWIN readback and golden-slot rollback. | `REQ-MRM-DIA-004`, `REQ-MRM-CFG-001`, `REQ-MRM-CFG-002`, `REQ-MRM-CFG-003`, `REQ-MRM-CFG-004` | `SYS-MRM-011`, `ARCH-MRM-012` | **Status**: Approved |
| `ATP-MRM-016` | Qualification: UN R10 EMC, ISO 16750 / LV 124 environmental and supply transients, thermal derate priority, power and quiescent budgets, timestamp calibration evidence for the *(assumption)* skew budget. | `REQ-MRM-ENV-001`, `REQ-MRM-ENV-002`, `REQ-MRM-ENV-003`, `REQ-MRM-ENV-004`, `REQ-MRM-ENV-005`, `REQ-MRM-PRF-005` | `HWE-MRM-001`..`HWE-MRM-004` | **Status**: Approved |

---

## 6. Hazard Catalogue (`HAZ-MRM-*`)

| Hazard ID | Hazardous event / trigger condition | Safety goal / ASIL *(illustrative)* | FTTI *(illustrative)* | Safe state / mitigation | Source anchor |
|---|---|---|---|---|---|
| `HAZ-MRM-001` | Unintended deceleration from false obstacle or road-sign misclassification (SOTIF trigger: glare, occlusion, unusual object) | `SG-MRM-001` ASIL-D + SOTIF | <=100–150 ms | Cross-modality plausibility gate, request cancellation, ODD exit | ISO 21448:2022 3.30; UN R152 |
| `HAZ-MRM-002` | Loss of braking torque during MRM due to `ECU-CH-BBW` compute, supply or E2E failure | `SG-MRM-001` ASIL-D | <=20 ms | Switchover to `ECU-CH-BBW-RED`, EPB hold at standstill | ISO 26262-9:2018 Table 1 |
| `HAZ-MRM-003` | Unintended steering torque or lane departure during MRM | `SG-MRM-001` ASIL-D | <=20 ms | EPS torque limiter, driver override priority, passive-safe EPS | UN R157 Rev.1 5.2.6 and 6.2.5.1 |
| `HAZ-MRM-004` | Fusion mis-association from `gPTP` timebase loss or uncalibrated capture skew | `SG-MRM-001` ASIL-D | <=100 ms holdover *(assumption)* | Fusion freeze, ODD exit, MRM | AUTOSAR FO R24-11 TSN |
| `HAZ-MRM-005` | Delayed or missing transition demand and driver handover at ODD boundary | `SG-MRM-001` ASIL-D | escalate <=4 s; MRM earliest 10 s | Planned early demand, escalation, unresponsive -> MRM | UN R157 Rev.1 5.4.2–5.4.4 |
| `HAZ-MRM-006` | Loss of `HPC-ADAS` compute disables the MRM path | `SG-MRM-001` ASIL-D | <=20 ms | Independent `SAFETY-ISLAND` evaluator and `ECU-SY-SAFE` hard-wired gate | ISO 26262-9:2018 5.4.3 |
| `HAZ-MRM-007` | QM/NPU/GPU/DDR interference corrupts ASIL-D supervisor timing or data | `SG-MRM-001` ASIL-D | <=20 ms | Hypervisor/MPU isolation, resource groups, FFI and DFA evidence | ISO 26262-9:2018 Clause 7 |
| `HAZ-MRM-008` | Spoofed or replayed brake/steer motion request or forged MRM inhibit | `SG-MRM-001` ASIL-D + CAL 3 | <=20 ms | SecOC/MACsec, `0x29` auth, firewall deny-by-default | ISO/SAE 21434; UN R155 |
| `HAZ-MRM-009` | Conflicting AEBS and ADS braking commands | `SG-MRM-001` ASIL-D | <=20 ms | Single authority gate; AEBS deactivated while ADS active | UN R152 Supp 6 draft 5.4.4.1 |
| `HAZ-MRM-010` | Common-cause power or clock loss removes both `ECU-CH-BBW` and `ECU-CH-BBW-RED` | `SG-MRM-001` ASIL-D | <=20 ms | Independent unswitched feed, eFuse separation, DFA sign-off | ISO 26262-9:2018 5.4.3, Clause 7 |

---

## 7. V-Model Status Gates and `Implements` Directive Contract

Per `spec-kit-v-model` v0.7.2, every development artefact carries `**Status**: Approved` before its paired verification artefact runs, and every verification artefact carries an explicit **Implements**: directive naming at least one ID from the immediately preceding development level. See [plan.md](./plan.md) and [tasks.md](./tasks.md) for the full work-product decomposition.

| Phase | Development artefact | **Implements**: (upstream level) | Paired verification | Gate |
|---|---|---|---|---|
| Concept / SYS.1 | `SYS-MRM-001`..`SYS-MRM-010` (Safety Goals, HARA, SOTIF ODD) | `REQ-MRM-FUN-001`, `REQ-MRM-SAF-001`, `REQ-MRM-SAF-004` | `ATP-MRM-001`..`ATP-MRM-016` | **Status**: Approved |
| System / SYS.2 | `SYS-MRM-002`, `SYS-MRM-004`..`SYS-MRM-007`, `ARCH-MRM-001`..`ARCH-MRM-012` | `SYS-MRM-001`, `SYS-MRM-005`, `REQ-MRM-SAF-001` | `STP-MRM-001`..`STP-MRM-012` | **Status**: Approved |
| Hardware / HWE | `HWE-MRM-001`..`HWE-MRM-004` | `SYS-MRM-006`, `SYS-MRM-007`, `REQ-MRM-ENV-002` | `STP-MRM-007`, `STP-MRM-011` | **Status**: Approved |
| Software / SWE.1 | `SWE1-MRM-001`..`SWE1-MRM-006` | `SYS-MRM-002`, `SYS-MRM-004`, `REQ-MRM-IF-001` | `ITP-MRM-001`..`ITP-MRM-004` | **Status**: Approved |
| Software / SWE.2 | `ARCH-MRM-001`..`ARCH-MRM-012` (SWC and service architecture) | `SWE1-MRM-001`, `SWE1-MRM-003`, `REQ-MRM-IF-004` | `ITP-MRM-005`..`ITP-MRM-012` | **Status**: Approved |
| Software / SWE.3 | `MOD-MRM-001`..`MOD-MRM-012` (module contracts) | `ARCH-MRM-002`..`ARCH-MRM-009` | `UTP-MRM-001`..`UTP-MRM-006` | **Status**: Approved |
| Software / SWE.4 | `MOD-MRM-009`..`MOD-MRM-012` (C guard implementation) | `MOD-MRM-001`..`MOD-MRM-008` | `UTP-MRM-007`, `UTP-MRM-008` | **Status**: Approved |
| Trace / Sign-off | [traceability-matrix.md](./traceability-matrix.md), [level-chain.md](./level-chain.md) | All `REQ-MRM-*` and `ATP-MRM-*` | Bidirectional coverage audit | **Status**: Approved |

**Implements**: `REQ-MRM-FUN-001`, `REQ-MRM-PRF-001`, `REQ-MRM-SAF-001`, `REQ-MRM-SEC-001`, `REQ-MRM-DIA-001`, `REQ-MRM-CFG-001`, `REQ-MRM-IF-001`, `REQ-MRM-ENV-001` across the paired `ATP-MRM-001`..`ATP-MRM-016` directives above.

---

## 8. Architecture, Decision and State Views

```mermaid
flowchart TD
  subgraph RIM["Sensor rim and zonal termination"]
    CAM["ECU-AD-CAM-F and ECU-AD-CAM-R"]
    RAD["ECU-AD-FR and ECU-AD-RC"]
    LID["ECU-AD-LID and ECU-AD-USS"]
    ZONES["ZCU-FL ZCU-FR ZCU-RL ZCU-RR"]
  end
  subgraph BACKBONE["TSN backbone"]
    TSYNC["ECU-NW-TSYNC gPTP and StbM"]
    SWITCH["ECU-NW-SW Qbv Qci FRER MACsec"]
  end
  subgraph HPC["HPC-ADAS primary ASIL-D partition"]
    DC["ECU-AD-DC mode and health"]
    SF["ECU-AD-SF ISO 23150 fusion"]
    PLN["ECU-AD-PLN and ECU-AD-ADS ODD and MRM"]
  end
  subgraph ISLAND["SAFETY-ISLAND independent channel"]
    CTRL["ECU-AD-CTRL and ECU-AD-CA evaluator"]
    SAFE["ECU-SY-SAFE watchdog and safe state"]
  end
  subgraph ACT["Actuation and evidence"]
    BBW["ECU-CH-BBW and ECU-CH-BBW-RED"]
    EPS["ECU-CH-EPS and ECU-CH-VDC"]
    EDR["ECU-SY-EDR and ECU-SY-DEM"]
  end
  CAM --> ZONES
  RAD --> ZONES
  LID --> ZONES
  ZONES --> SWITCH
  TSYNC --> SWITCH
  SWITCH --> DC
  DC --> SF
  SF --> PLN
  PLN -- "E2E and SecOC request" --> CTRL
  CTRL -- "direct isolated CAN FD" --> BBW
  CTRL -- "bounded torque request" --> EPS
  SAFE -- "hard wired safe state gate" --> BBW
  CTRL --> EDR
  SAFE --> EDR
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_CALIB
  BOOT_CALIB --> L2_SUPERVISED: gPTP valid and manifest signed
  BOOT_CALIB --> SAFE_STOP: fatal calibration or manifest fault
  L2_SUPERVISED --> ADS_IN_ODD: L3 variant and fallback user ready
  L2_SUPERVISED --> DEGRADED: sensor degradation or sync loss
  ADS_IN_ODD --> TRANSITION_DEMAND: ODD exit or channel mismatch
  TRANSITION_DEMAND --> ADS_IN_ODD: driver resumes
  TRANSITION_DEMAND --> MRM: driver unresponsive or severe failure
  DEGRADED --> L2_SUPERVISED: sources recover
  DEGRADED --> MRM: recovery timeout in L3
  MRM --> SAFE_STOP: standstill reached and hazard lights active
  SAFE_STOP --> BOOT_CALIB: new engine start run cycle
```

---

## Reality Cross-Check

- The 22 `ECU-AD-*` IDs and the wider 153-ID census are **functional and virtual anchors, not 22 or 153 metal ECUs**; public partitioning places modality perception at the sensor rim and consolidates fusion, planning and supervision on central compute plus a safety island.
- `ECU-AD-SAFETY-ISLAND` is **not a census row**. The canonical host token is `SAFETY-ISLAND`, and the canonical D3 IDs hosted there are `ECU-AD-CA` and `ECU-AD-CTRL`. This feature uses the longer token strictly as a role alias with no effect on the 153-ID count.
- Production L2+ domain controllers are generally ASIL-D **fail-silent without redundancy** *(assumption)*. L3/L4 fail-operational MRM, dual-compute diversity and `ECU-CH-BBW-RED` switchover are forward-looking and require OEM HARA, ISO 26262-9:2018 Table 1 and DFA evidence plus UN R157 type approval before any production claim.
- AUTOSAR AP R24-11 is at best a **Safety Element out of Context**; ASIL-D labels on `ECU-AD-DC`/`SF`/`PLN`/`ADS` are integration-dependent until assumptions of use and FFI are closed.
- AUTOSAR E2E protects only periodic or semi-periodic data and provides **detection only**; every event-based topic and every timeout reaction needs a named consumer owner.
- ISO 23150-20:2026 and `ara::adi::sensoritf` replace private degradation flags with standardised sensor performance, health and calibration interfaces; raw coax video and raw point clouds remain outside ISO 23150.
- The +/-500 ns gPTP figure is an **AVB link target**, not a cross-modality capture-skew guarantee; the <1 ms skew and 100 ms holdover remain *(assumption)* pending per-sensor timestamp measurement.
- UN R152 Supplement 6 (paras 5.4.4.1–5.4.4.3) was adopted at WP.29 session 199 in June 2026 with entry into force pending and a 12-month transition; the AEBS/ADS interlock is therefore a market-gated requirement.
- All numeric thresholds not explicitly cited above are *(illustrative)* or *(assumption)* and are recorded as open calibration gaps in [level-chain.md](./level-chain.md).

## References

1. ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses — `https://www.iso.org/standard/68391.html` — accessed 2026-12-26.
2. ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation) — `https://www.iso.org/standard/78952.html` · `https://www.iso.org/standard/78954.html` — accessed 2026-12-26.
4. UNECE UN Regulation No. 157 Rev.1 (01 series of amendments, 2025), paras 5.2.6, 5.4, 5.5, 6.2 — `https://unece.org/sites/default/files/2025-06/R157r1e.pdf` — accessed 2026-12-26.
5. UNECE WP.29 ECE/TRANS/WP.29/2026/84, Proposal for Supplement 6 to the 02 series of amendments to UN Regulation No. 152 (AEBS), paras 5.4.4.1–5.4.4.3, 12.3.3 — `https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf` — accessed 2026-12-26.
6. ISO 23150-1:2026, ISO 23150-2:2026, ISO 23150-20:2026 — `https://www.iso.org/standard/87975.html` · `https://www.iso.org/standard/87971.html` · `https://www.iso.org/standard/87976.html` — accessed 2026-12-26.
7. AUTOSAR AP R24-11, Specification of Sensor Interfaces (`ara::adi::sensoritf`) and Explanation of Adaptive Platform Design (SEooC) — `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf` — accessed 2026-12-26.
8. AUTOSAR FO R24-11, E2E Protocol Specification and Explanation of Time Sensitive Network features — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf` — accessed 2026-12-26.
9. ISO/SAE 21434:2021 and UNECE UN R155 / R156 — `https://www.iso.org/standard/70918.html` · `https://unece.org/transport/vehicle-regulations` — accessed 2026-12-26.
10. ISO 14229-1:2020 (UDS) and ISO 13400-2:2025 (DoIP) — `https://www.iso.org/standard/72439.html` · `https://www.iso.org/standard/87961.html` — accessed 2026-12-26.
11. D3 web-evidence reality cross-check — [03-adas-autonomous-driving.md](../../web-evidence/03-adas-autonomous-driving.md) — accessed 2026-12-26.
[Frozen research evidence index](../../../../research/KNOWLEDGE_INDEX.md)
