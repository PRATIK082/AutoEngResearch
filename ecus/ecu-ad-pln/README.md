# ECU-AD-PLN ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pln.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pln.md).

# ECU-AD-PLN — Motion Planning / Behaviour vECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-AD-PLN` · **Canonical name:** Motion Planning / Behaviour vECU · **Domain:** D3 — ADAS & Autonomous Driving  
**Level:** DOM / SYS.1 / HAZ / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md)  
**Baseline:** [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md) · [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) · [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Coverage manifest](./COVERAGE_MANIFEST.md)

**Input provenance:** `DERIVED` (catalogue line 97, added by 01c engineering derivation), `WEB-B` / `WEB-A##` / `USER-##` (underlying ADAS HPC and actuator inventory), `DERIVED` (V-cycle decomposition, envelope guard and SWC partitioning in this dossier).  
**Reading rules:** All ASIL, FTTI, cycle, latency, curvature, acceleration, power, temperature and DTC numbers without a cited regulatory clause are *(illustrative)* or *(assumption)* pending OEM HARA, ISO 21448:2022 SOTIF analysis, TARA, timing and thermal validation. `ECU-AD-PLN` emits **bounded motion requests only**; physical brake, steer and torque authority remains with D2 (`ECU-CH-ESC`, `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`) and D1 (`ECU-PT-VCU`) after independent `SAFETY-ISLAND` evaluation. Production L2+ is ASIL-D **fail-silent**; forward-looking L3/L4 fail-operational MRM follows UN R157 Rev.1. Mermaid uses only `flowchart`, `sequenceDiagram`, `stateDiagram-v2` with quoted ASCII labels and no line breaks.

---

## 1. ECU Working Concept, Placement Gates, Host and Envelope

`ECU-AD-PLN` is the motion-planning and behaviour vECU on `HPC-ADAS`. It consumes `ECU-AD-SF` world models, `ECU-AD-MAP` pose/HD-map attributes, `ECU-AD-TSR` speed signs and ODD constraints, selects a manoeuvre, optimises a dynamically feasible trajectory within a bounded cost and horizon, checks the resulting request against actuator and comfort envelopes, and forwards an E2E-protected request to `ECU-AD-CTRL` on the `SAFETY-ISLAND`. Three software components implement this dossier: `SWC-PLN-BEHAVIOUR` (Manoeuvre & Behaviour Arbiter), `SWC-PLN-TRAJ-OPT` (Bounded Trajectory Optimiser) and `SWC-PLN-ENVELOPE-TX` (Envelope Guard & Request TX).

| Attribute | Derivation | Basis |
|---|---|---|
| Canonical name | Motion Planning / Behaviour vECU | `ECU-AD-PLN`, `DERIVED`, catalogue line 97 |
| Host | `HPC-ADAS` (ADAS SoC partition); independent request firewall and MRM fallback on `SAFETY-ISLAND` | Catalogue line 97; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §2, §9 |
| SoC class | ADAS SoC partition with CPU/NPU acceleration and lockstep safety MCU on separate island *(illustrative generic class)* | Catalogue line 97; ISO 26262-5:2018 hardware safety mechanisms |
| Stack | AUTOSAR AP R24-11 `ara::com` DDS/SOME/IP + SD, `ara::adi::sensoritf` downstream consumer, IEEE 802.1AS gPTP, 802.1Qbv/Qci, 802.1CB FRER, MACsec, CAN FD E2E Profile 5 via island, DoIP + UDS/SOVD | Catalogue line 97; AUTOSAR AP R24-11; [protocol and stack matrix](../../01c-sdv-zonal-architecture/protocol-and-stack-matrix.md) |
| Safety target | ASIL-D *(illustrative pending OEM HARA)* for behaviour/trajectory/envelope safety; ASIL-D decomposition with `ECU-AD-CA`/`ECU-AD-CTRL` per ISO 26262-9:2018 clause 5.4.9 / Figure 2 | Catalogue line 97; ISO 26262-3:2018; ISO 26262-9:2018; ISO 21448:2022 |
| Placement | `HPC` primary with `SHARED` island request firewall; governing gates **G3 + G4** | Gates G1–G5 in `sdv-architecture-overview.md` |
| Power / thermal | KL30 `HPC-ADAS` domain feed; *(assumption)* 12–45 W nominal and 65 W peak for the fusion/planning SoC board; QM/NPU thermal derate above 95 °C junction while preserving ASIL-D envelope guard and island MRM path | ISO 16750-1:2023; exact numbers are engineering assumptions, not supplier data |
| Memory / compute | *(assumption)* 16–32 GB ECC LPDDR5, UFS A/B signed planner parameter/model slots; *(assumption)* 30–50 % compute headroom for fallback trajectory library and deadline guard | *(assumption)* platform sizing; FFI budgets measured on target |
| Timing envelope | *(assumption)* 20 ms world-model/planning cycle, deadline miss >50 ms → degraded planning, 10 ms motion-request TX with 30 ms timeout and 3-cycle debounce; sensor-to-motion-request FTTI *(illustrative)* 100–150 ms, ASIL-D island sub-chain <20 ms *(illustrative)*; MRM deceleration aim <=4.0 m/s^2 *(sourced: UN R157 Rev.1)* | [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3; UN R157 Rev.1 |

### 1.1 Placement Gate Evaluation (G1–G5)

| Gate | Question | Decision for `ECU-AD-PLN` | Consequence |
|---|---|---|---|
| **G1** | ASIL-D / FTTI <20 ms / fail-safe actuator loop? | **No for `ECU-AD-PLN` itself**; yes for downstream firewall | Planning emits requests only; `ECU-AD-CTRL` and `ECU-AD-CA` on `SAFETY-ISLAND` own the hard real-time envelope firewall, dual-channel comparison, E2E encoding and MRM fallback |
| **G2** | Regional I/O, local bus, high channel count, local power switching? | **No** for planning; yes for sensor rim | `ZCU-FL/FR/RL/RR` terminate sensors and attach hardware capture timestamps |
| **G3** | Cross-zone fusion, optimisation, ADAS planning, OTA/global state? | **Yes — primary gate** | Behaviour selection, trajectory optimisation and ODD-constrained cost evaluation run as isolated vECU partitions on `HPC-ADAS` |
| **G4** | Safety redundancy or OEM variant portability required? | **Yes** | `SHARED` split: ASIL-D planning partition plus independent island request firewall and MRM fallback; vECU portability across `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` |
| **G5** | Certified supplier black-box algorithm retained? | **Possible at optimiser/model SEooC boundary** | Any supplier planning model stays behind documented assumptions of use (ISO 26262-8:2018) with an independent envelope guard outside the black box |

### 1.2 Variant Applicability

| Variant | `ECU-AD-PLN` content | Gate / calibration implication |
|---|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | ACC/LKA/BSM-adjacent comfort planning and AEB-adjacent emergency trajectory selection; L2+ fail-silent | G3 + G4; no L3/L4 fail-operational claim; driver override always wins |
| `VAR-PSUV-001` *(assumption: premium sport utility)* | Highway assist and optional L3 ALKS trajectory planning inside motorway ODD with MRM handover to island | G3 + G4 + G1 for L3; UN R157 Rev.1 ODD and <=4.0 m/s^2 MRM aim with OEM homologation |
| `VAR-CVAN-001` *(assumption: commercial van)* | Load-aware stopping-distance and wider-envelope trajectory planning; L3 disabled | G3 + G1; UN R151/R152-oriented calibration remains with sensing and braking paths |

### 1.3 Relation to `ECU-AD-DC`, `ECU-AD-SF` and the Safety Island

- `ECU-AD-SF` supplies the `WorldModel` and degradation mask; `ECU-AD-MAP` supplies pose and HD-map lane/speed attributes; `ECU-AD-TSR` reconciles speed signs against map; `ECU-AD-DC` arbitrates mode and ODD validity.
- `ECU-AD-PLN` publishes `Trajectory` DDS and bounded motion requests to `ECU-AD-CTRL` on `SAFETY-ISLAND`. The island checks requests against an independent actuator envelope, driver override and diverse safety-object plausibility before encoding E2E Profile 5 CAN FD to D2/D1.
- On hypervisor, DDR, gPTP or power fault in `ECU-AD-PLN`, the safety island retains independent power, clock and CAN FD and transitions to MRM / SAFE_STOP independently (ISO 26262-4:2018 technical safety concept; ISO 26262-6:2018 FFI).

---

## 2. Use Cases

| Use-case ID | Use case | Actors / target systems | Regulatory and safety anchor | Preconditions | Successful outcome | Failure / safe-state path |
|---|---|---|---|---|---|---|
| `UC-AD-PLN-001` | Highway lane-centring and headway trajectory generation with ODD constraints | Driver, `ECU-AD-SF`, `ECU-AD-MAP`, `ECU-AD-ACC`, `ECU-AD-LKA`, `ECU-AD-CTRL` | ASIL-D *(illustrative)*; ISO 34503:2023 ODD; ISO 21448:2022 SOTIF | Valid world model, pose and ODD status, healthy island | Feasible bounded trajectory within lane, speed-limit and actuator envelopes | Infeasible optimisation → fallback trajectory or suppress request; island reject → cancel automation |
| `UC-AD-PLN-002` | Overtake or avoidance manoeuvre selection under occupancy and VRU uncertainty | `ECU-AD-SF`, `ECU-AD-DC`, `ECU-AD-CTRL` | ASIL-D *(illustrative)*; ISO 21448:2022 known-unknown scenario triggers | Multi-modal tracks with covariance and free space | Manoeuvre chosen only when collision-free corridor and ODD hold | Ambiguous corridor or covariance collapse → hold lane / reduce speed / cancel |
| `UC-AD-PLN-003` | Driver override and actuator-envelope rejection | Driver, `ECU-CH-EPS`, `ECU-CH-ESC`, `ECU-AD-CTRL` | ASIL-D *(illustrative)*; driver override precedence | Active L2+ or L3 assistance | Steering/braking override immediately suppresses conflicting planning request | Override signal stuck or implausible → island fail-silent / MRM |
| `UC-AD-PLN-004` | L3 ODD exit, transition demand and MRM trajectory handover | `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-CH-BBW-RED`, `ECU-SY-EDR` | UN R157 Rev.1 MRM <=4.0 m/s^2 aim *(sourced)*; ISO 34503 ODD | L3 active in approved ODD, fallback readiness proven | Planned path to target stop area or in-lane stop handed to island | Severe failure → immediate island MRM; EDR snapshot and restart lock |
| `UC-AD-PLN-005` | Cold start, diagnostics, signed planner calibration and OTA A/B rollback | Tester, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-NW-TSYNC` | UN R156 01 series; ISO 14229-1:2026 (`0x27` + `0x29`); ISO 13400 | Secure boot, golden slot, signed parameter set | gPTP lock, planner hash verified, signed update activated or rolled back | Hash mismatch → golden slot rollback and planning fail-silent |

---

## 3. Requirements — All 8 Mandatory Types

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-PLN-FUN-001` | Functional | `ECU-AD-PLN` shall select manoeuvres from `ECU-AD-SF` world model, `ECU-AD-MAP` pose/lane attributes, `ECU-AD-TSR` speed limits and `ECU-AD-DC` ODD status, and publish `Trajectory` over DDS | ASIL-D *(illustrative)* / P0 | `REQ-AD-FUN-010`; `UC-AD-PLN-001`, `UC-AD-PLN-002` | `ATP-PLN-001`, `ITP-PLN-001` |
| `REQ-PLN-FUN-002` | Functional | `ECU-AD-PLN` shall optimise kinematically and dynamically feasible trajectories under ODD constraints and shall supply a deterministic fallback trajectory library when the optimiser cannot converge | ASIL-D *(illustrative)* / P0 | `REQ-AD-FUN-010`; ISO 34503:2023; `UC-AD-PLN-002` | `ATP-PLN-002`, `ITP-PLN-002` |
| `REQ-PLN-FUN-003` | Functional | `ECU-AD-PLN` shall check every request against actuator acceleration, jerk, curvature and speed envelopes, honour driver override precedence and transmit requests only via `ECU-AD-CTRL` on `SAFETY-ISLAND` | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-001`; `UC-AD-PLN-003` | `ATP-PLN-003`, `STP-PLN-003` |
| `REQ-PLN-PRF-001` | Performance / timing | Planning cycle shall be 20 ms *(assumption)*, deadline miss >50 ms *(assumption)* shall degrade or suppress planning, and motion-request bus cycle shall be 10 ms TX with 30 ms timeout and 3-cycle debounce *(assumption)* | ASIL-D *(illustrative)* / P0 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-PLN-002`, `ITP-PLN-003` |
| `REQ-PLN-PRF-002` | Performance / timing | Sensor-to-motion-request FTTI shall be <=100–150 ms *(illustrative)* with ASIL-D island sub-chain <20 ms *(illustrative)*; planner WCET shall be bounded by a hard deadline guard independent of optimiser iteration count | ASIL-D *(illustrative)* / P0 | `REQ-AD-PRF-001`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §3 | `STP-PLN-002`, `UTP-PLN-001` |
| `REQ-PLN-PRF-003` | Performance / timing | QM/NPU thermal derate shall reduce optimiser horizon before affecting the envelope guard; planning health and island request path shall remain available across *(assumption)* -40 °C to +85 °C ambient | ASIL-D *(illustrative)* / P2 | `REQ-AD-PRF-004`; ISO 16750-1:2023 | `STP-PLN-006` |
| `REQ-PLN-SAF-001` | Safety (ISO 26262 / SOTIF) | Safety Goal `SG-AD-PLN-001` *(illustrative)*: no unreasonable risk from erroneous manoeuvre selection, infeasible trajectory or envelope violation; ASIL-D *(illustrative)* with ISO 26262-9:2018 decomposition to `ECU-AD-CA`/`ECU-AD-CTRL` and defined safe state | ASIL-D *(illustrative)* / P0 | `REQ-AD-SAF-001`; ISO 26262-3:2018; ISO 26262-9:2018 clause 5.4.9 / Figure 2 | `ATP-PLN-004`, `STP-PLN-001` |
| `REQ-PLN-SAF-002` | Safety (ISO 26262 / SOTIF) | ISO 21448:2022 SOTIF trigger conditions (occlusion, glare, adverse weather, map staleness, unusual road user behaviour) shall constrain manoeuvre selection and trigger ODD-exit or conservative fallback | ASIL-D / SOTIF *(illustrative)* / P1 | ISO 21448:2022; ISO 34505:2025; `REQ-AD-SAF-006` | `ATP-PLN-005`, `STP-PLN-004` |
| `REQ-PLN-SAF-003` | Safety (ISO 26262 / SOTIF) | FFI shall be demonstrated between ASIL-D behaviour/envelope partitions and QM/NPU optimiser partitions via spatial/temporal isolation, memory protection and resource-group budgets, with dependent-failure analysis | ASIL-D *(illustrative)* / P1 | ISO 26262-6:2018; ISO 26262-9:2018; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G3/G4 | `STP-PLN-003`, `ITP-PLN-004` |
| `REQ-PLN-SAF-004` | Safety (ISO 26262 / SOTIF) | Production L2+ planning shall fail silent on severe fault; forward-looking L3 MRM coordination shall aim at <=4.0 m/s^2 deceleration, activate hazard lights at MRM start, stop in a target stop area and lock reactivation until a new engine start/run cycle *(sourced: UN R157 Rev.1)* | ASIL-D *(illustrative)* / P0 | UN R157 Rev.1 clauses 5.4.4.1.1, 5.5.2, 5.5.4, 5.5.5; `UC-AD-PLN-004` | `ATP-PLN-006`, `STP-PLN-004` |
| `REQ-PLN-SEC-001` | Security (ISO/SAE 21434 / UN R155) | Secure boot with signed planner parameters, cost weights and ODD constraint set shall gate activation; invalid signature shall select the golden A/B slot and log a security event | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-002`; ISO/SAE 21434:2021; UN R155 | `STP-PLN-007`, `ITP-PLN-005` |
| `REQ-PLN-SEC-002` | Security (ISO/SAE 21434 / UN R155) | DDS/TSN planning streams shall be MACsec protected, motion requests E2E protected, and diagnostic/OTA sessions authenticated (UDS `0x29` Authentication or `0x27` SecurityAccess per ISO 14229-1:2026) | CAL 3 *(assumption)* / P1 | `REQ-AD-SEC-001`; AUTOSAR R24-11 Communication Management | `ITP-PLN-006`, `STP-PLN-008` |
| `REQ-PLN-DIA-001` | Diagnostics (UDS / DoIP / DTC / DID / RID) | `ECU-AD-PLN` shall expose UDS over DoIP (ISO 13400) and CAN FD (ISO 14229-3), DID read for active manoeuvre/ODD constraint hash/deadline misses, DTC storage and clear, and signed calibration routine `0x31` | P1 | `REQ-AD-DIA-001`; ISO 14229-1:2026; `UC-AD-PLN-005` | `ITP-PLN-007` |
| `REQ-PLN-DIA-002` | Diagnostics (UDS / DoIP / DTC / DID / RID) | Infeasible trajectory, optimiser timeout, envelope violation, driver override fault, stale world model and planner checksum mismatch shall set source-specific DTCs *(illustrative `U1A20`, `U1A49`–`U1A52`)* and a suppression flag in the health DID *(assumption)* | ASIL-D *(illustrative)* / P0 | `REQ-AD-DIA-002`; `UC-AD-PLN-005` | `ITP-PLN-008`, `UTP-PLN-003` |
| `REQ-PLN-CFG-001` | Configuration / variant | Boot shall select exactly one certified planner parameter and ODD-constraint set for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` from a signed manifest; unknown or tampered manifest shall fail-silent planning activation | ASIL-D *(illustrative)* / P0 | `REQ-AD-CFG-001`, `REQ-AD-CFG-004`; `UC-AD-PLN-005` | `ATP-PLN-007`, `ITP-PLN-009` |
| `REQ-PLN-CFG-002` | Configuration / variant | Variant manifest shall disable L3 MRM trajectory handover on `VAR-CEV-001` and `VAR-CVAN-001` while keeping L2+ fail-silent planning available | ASIL-D *(illustrative)* / P1 | `REQ-AD-CFG-002`; [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) G2 | `ITP-PLN-009` |
| `REQ-PLN-IF-001` | Interface | `ECU-AD-PLN` shall consume `WorldModel` DDS, `MapAttributes`/`Pose` DDS and `SpeedLimit` SOME/IP/DDS with explicit QoS deadline/liveliness and named timeout reaction owner for every event-based topic | ASIL-D *(illustrative)* / P0 | `REQ-AD-IF-004`, `REQ-AD-IF-006`; AUTOSAR FO R24-11 E2E | `ITP-PLN-001`, `ITP-PLN-002` |
| `REQ-PLN-IF-002` | Interface | Motion requests shall be forwarded as E2E Profile 5 CAN FD via `ECU-AD-CTRL` on `SAFETY-ISLAND` with explicit decel m/s^2, steer torque/angle, byte order and units; `ECU-AD-PLN` shall never directly address D2/D1 actuator ECUs | ASIL-D *(illustrative)* / P0 | `REQ-AD-IF-001`, `REQ-AD-IF-005`; `UC-AD-PLN-003` | `ITP-PLN-003`, `STP-PLN-003` |
| `REQ-PLN-ENV-001` | Environmental / EMC / thermal / power | Hardware shall meet UN R10 EMC and ISO 16750-1:2023 stresses; a single HPC power-feed fault shall leave the independent island MRM path available | ASIL-D *(illustrative)* / P0 | `REQ-AD-ENV-001`; ISO 16750-1:2023; UN R10 | `STP-PLN-006`, `STP-PLN-009` |
| `REQ-PLN-ENV-002` | Environmental / EMC / thermal / power | Crank dip shall shed QM optimisation and sensor heaters via `ECU-EN-EFUSE` while protecting envelope guard, timebase and island branch | ASIL-D *(illustrative)* / P1 | `REQ-AD-ENV-002`; [D3 domain spec](../domains/03-adas-autonomous-driving.md) §8 | `STP-PLN-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) with ASPICE 4.1 mapping and ISO 26262 / ISO 21448 work products. Every development row requires `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | ASPICE 4.1 | ISO 26262 / SOTIF work product | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|---|---|
| `DOM` | `DOM-PLN-001` Domain intent | D3 planning translates the fused world model and ODD constraints into bounded motion requests; final actuation stays with D2/D1 via island | SYS.1 context | Stakeholder requirements, SOTIF ODD definition | `ATP-PLN-001` | Vehicle-level acceptance of planning intent and regulatory scope | `ECU-AD-PLN` |
| `SYS.1` | `SYS1-PLN-001` Vehicle / system requirements | Safety Goal `SG-AD-PLN-001` (ASIL-D *(illustrative)*), FTTI budget, SOTIF manoeuvre trigger conditions, L2+ fail-silent vs L3 MRM boundary | SYS.1 Extract | HARA, Safety Goals, SOTIF trigger conditions | `ATP-PLN-002` | Proving-ground and scenario-catalogue acceptance incl. infeasible trajectory and driver override | `ECU-AD-PLN`, `ECU-AD-DC` |
| `HAZ` | `HAZ-PLN-001` Hazard and SOTIF analysis | Unsafe manoeuvre due to occlusion/map staleness, infeasible optimiser output, envelope violation, override latch, dependent failure on shared compute; ISO 21448 functional insufficiencies separate from ISO 26262 faults | SYS.1 / SOTIF | HARA, FMEA/FTA, DFA inputs, SOTIF known-unknown hazard catalogue | `ATP-PLN-004`, `ATP-PLN-005` | Scenario-based SOTIF validation per ISO 34505:2025 and fault-injection hazard coverage | `ECU-AD-PLN` |
| `SYS.2` | `SYS2-PLN-001` System allocation and TSR | World-model/fusion at `ECU-AD-SF` (G3), behaviour/optimiser/envelope on `HPC-ADAS` (G3/G4), island request firewall and MRM (G1), supplier optimiser SEooC boundary (G5); `TSR-PLN-001` | SYS.2 / SYS.3 | TSR, system architectural design, decomposition and FFI allocation | `STP-PLN-001` | HIL fault injection of partitioning, FFI, deadline, driver override and power-feed loss | `ECU-AD-PLN`, `ECU-AD-CTRL`, `ECU-AD-SF` |
| `HWE` | `HWE-PLN-001` Hardware requirements | ADAS SoC partition with ECC memory, HSM, TSN PHYs, gPTP, independent island clock/power/CAN FD | HWE.1–HWE.3 | Hardware reqs, hardware safety mechanisms, SEooC assumption register | `STP-PLN-002` | HW fault injection, EMC/power/thermal qualification, SEooC assumption check | `ECU-AD-PLN`, `SAFETY-ISLAND` |
| `SWE.1` | `SWE1-PLN-001` Software requirements / SSR | ODD-constrained behaviour semantics, fallback trajectory requirements, envelope limits, driver override precedence, E2E/timeout owners, UDS `0x27`/`0x29` | SWE.1 | SSR, software requirements, SOTIF verification criteria | `ITP-PLN-001` | Interface, safety-mechanism, envelope and timeout-owner integration tests | `ECU-AD-PLN`, all three SWCs |
| `SWE.2` | `SWE2-PLN-001` Software architecture | Three ASIL-D isolated SWCs on AUTOSAR AP `ara::com` DDS/SOME/IP plus CP island request bridge and hypervisor resource groups | SWE.2 | Software architectural design | `ITP-PLN-002` | SWC/service integration, scheduling, FFI and service-discovery test | `ECU-AD-PLN`, `ECU-AD-CTRL` |
| `SWE.3` | `SWE3-PLN-001` Module / detailed design | Manoeuvre state evaluation, bounded optimiser iteration cap, deterministic fallback library, envelope check, override gate, bounded request state machine | SWE.3 (detail design) | Software detailed design, unit spec | `UTP-PLN-001` | Module unit test with infeasible, boundary, stale-input and override vectors | All three SWCs |
| `SWE.4` | `SWE4-PLN-001` Code-level design | Static allocation, bounded loops, explicit init, E2E CRC/counter/envelope guard before request TX, MISRA C:2025 / CERT C rules | SWE.3 construction + SWE.4 verify | SW unit implementation and verification evidence | `UTP-PLN-002` | Static analysis, branch coverage *(assumption: 100 % ASIL-D guards)*, WCET measurement | All three SWCs |

### 4.1 Gate Declarations and Implements Directives

- `DOM-PLN-001` — **Status**: Approved · `ATP-PLN-001` **Implements**: `REQ-PLN-FUN-001`, `REQ-PLN-IF-002`
- `SYS1-PLN-001` — **Status**: Approved · **Implements**: `DOM-PLN-001` · `ATP-PLN-002` **Implements**: `REQ-PLN-FUN-002`, `REQ-PLN-SAF-001`
- `HAZ-PLN-001` — **Status**: Approved · **Implements**: `SYS1-PLN-001` · `ATP-PLN-004`, `ATP-PLN-005` **Implements**: `REQ-PLN-SAF-001`, `REQ-PLN-SAF-002`
- `SYS2-PLN-001` — **Status**: Approved · **Implements**: `SYS1-PLN-001`, `HAZ-PLN-001` · `STP-PLN-001` **Implements**: `SYS1-PLN-001`, `HAZ-PLN-001`
- `HWE-PLN-001` — **Status**: Approved · **Implements**: `SYS2-PLN-001` · `STP-PLN-002` **Implements**: `SYS2-PLN-001`, `HWE-PLN-001`
- `SWE1-PLN-001` — **Status**: Approved · **Implements**: `SYS2-PLN-001` · `ITP-PLN-001` **Implements**: `SWE1-PLN-001`
- `SWE2-PLN-001` — **Status**: Approved · **Implements**: `SWE1-PLN-001` · `ITP-PLN-002` **Implements**: `SWE1-PLN-001`, `SWE2-PLN-001`
- `SWE3-PLN-001` — **Status**: Approved · **Implements**: `SWE2-PLN-001` · `UTP-PLN-001` **Implements**: `SWE2-PLN-001`, `SWE3-PLN-001`
- `SWE4-PLN-001` — **Status**: Approved · **Implements**: `SWE3-PLN-001` · `UTP-PLN-002` **Implements**: `SWE3-PLN-001`, `SWE4-PLN-001`

### 4.2 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion |
|---|---|---|---|---|---|
| Acceptance | `ATP-PLN-001`..`ATP-PLN-007` | `DOM-PLN-001`, `SYS1-PLN-001`, `HAZ-PLN-001` | `REQ-PLN-FUN-*`, `REQ-PLN-SAF-001`, `REQ-PLN-SAF-002`, `REQ-PLN-SAF-004`, `REQ-PLN-CFG-001` | `**Status**: Approved` on `SYS.1` / `HAZ` | All `UC-AD-PLN-001..005` scenarios passed; SOTIF scenario set and UN R157 Rev.1 MRM handover signed off *(assumption: >=95 % known-scenario pass)* |
| System | `STP-PLN-001`..`STP-PLN-009` | `SYS2-PLN-001`, `HWE-PLN-001` | `SYS1-PLN-001`, `HAZ-PLN-001`, `SYS2-PLN-001`, `HWE-PLN-001` | `**Status**: Approved` on `SYS.2` / `HWE` | HIL fault injection passes; FFI, deadline, driver override, envelope and island MRM independence verified |
| Integration | `ITP-PLN-001`..`ITP-PLN-009` | `SWE1-PLN-001`, `SWE2-PLN-001` | `SWE1-PLN-001`, `SWE2-PLN-001` | `**Status**: Approved` on `SWE.2` | World-model/map/TSR QoS, E2E Profile 5, timeout owners, MACsec, UDS/DoIP and signed parameter set verified |
| Unit | `UTP-PLN-001`..`UTP-PLN-003` | `SWE3-PLN-001`, `SWE4-PLN-001` | `SWE3-PLN-001`, `SWE4-PLN-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean, ASIL-D guard branch coverage *(assumption: 100 %)*, WCET within *(assumption)* 20 ms cycle |

---

## 5. Global Architecture, Placement, Interaction and Operating Views

### 5.1 Block Architecture (DOM / SYS.2 / HWE)

Traces `SYS2-PLN-001`, `HWE-PLN-001`, `REQ-PLN-IF-001`, `REQ-PLN-IF-002`.

```mermaid
flowchart LR
  SF["ECU-AD-SF WorldModel and degradation mask"] --> BEH["SWC-PLN-BEHAVIOUR"]
  MAP["ECU-AD-MAP pose and HD map"] --> BEH
  TSR["ECU-AD-TSR speed limit"] --> BEH
  DC["ECU-AD-DC mode and ODD status"] --> BEH
  BEH --> OPT["SWC-PLN-TRAJ-OPT"]
  BEH --> FALL["Deterministic fallback trajectory library"]
  FALL --> ENV["SWC-PLN-ENVELOPE-TX"]
  OPT --> ENV
  DRV["Driver override and EPS ESC feedback"] --> ENV
  ENV -->|"Bounded motion request"| ISL["SAFETY-ISLAND ECU-AD-CTRL and ECU-AD-CA"]
  ISL -->|"E2E Profile 5 CAN FD"| ACT["D2 ESC EPS BBW and D1 VCU"]
  ENV -->|"Trajectory DDS and planning health"| DC
  HSM["HSM secure boot signed planner parameters"] --> BEH
  DIAG["DoIP and UDS diagnostic proxy"] --> ENV
  PWR["Independent KL30 island branch"] --> ISL
```

### 5.2 Motion-Request Firewall and Power/Signal Path (SYS.2 / HWE)

Traces `REQ-PLN-SAF-003`, `REQ-PLN-ENV-001`, `REQ-PLN-IF-002`.

```mermaid
flowchart TD
  KL1["KL30 HPC-ADAS planning feed"] --> HPC["HPC-ADAS planning partition"]
  KL2["Independent KL30 island branch"] --> ISL["SAFETY-ISLAND lockstep MCU"]
  SF["ECU-AD-SF WorldModel"] --> HPC
  HPC --> BEH["Behaviour and ODD constraints"]
  BEH --> OPT["Bounded optimiser and fallback"]
  OPT --> ENV["Envelope guard and driver override gate"]
  ENV --> CHK{"Island independent envelope check"}
  CHK -- "Agree" --> TX["E2E Profile 5 CAN FD to D2 D1"]
  CHK -- "Reject or HPC fault" --> MRM["Island MRM safe stop"]
  ISL --> CHK
  ISL --> MRM
  EF["ECU-EN-EFUSE crank dip QM shed"] --> KL1
  MRM --> ACT["D2 ESC EPS BBW RED hazard lights"]
```

### 5.3 Nominal Planning Cycle and Infeasible-Plan Sequence (SYS.2 / SWE.2)

Traces `REQ-PLN-FUN-001`, `REQ-PLN-PRF-001`, `REQ-PLN-DIA-002`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant MAP as "ECU-AD-MAP"
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  SF->>BEH: "WorldModel tracks occupancy degradation mask"
  MAP->>BEH: "Pose lane geometry speed attributes"
  BEH->>TJ: "Manoeuvre intent and ODD constraints"
  TJ->>ENV: "Feasible trajectory and cost"
  ENV->>ISL: "Bounded motion request with E2E Profile 5"
  ISL-->>ENV: "Independent envelope agreement"
  Note over SF,DEM: "Fault injection: optimiser timeout and envelope overshoot"
  TJ-->>ENV: "Hard iteration cap reached no feasible trajectory"
  ENV->>DEM: "Report U1A20 assumption infeasible plan DTC"
  ENV->>ISL: "Fallback trajectory or request suppression"
  ISL->>ISL: "Reject overshoot and hold last valid envelope"
  ISL-->>ENV: "Suppression acknowledged and HMI notified via DC"
```

### 5.4 Operating State Machine (SWE.3)

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-001`, `REQ-PLN-SAF-004`, `UC-AD-PLN-004`.

```mermaid
stateDiagram-v2
  state "BOOT_CALIB secure boot parameter hash gPTP" as BOOT_CALIB
  state "PLANNING_ACTIVE nominal bounded trajectory" as PLANNING_ACTIVE
  state "FALLBACK_TRAJ deterministic library active" as FALLBACK_TRAJ
  state "DEGRADED_PLAN reduced horizon or speed" as DEGRADED_PLAN
  state "SUPPRESSED requests cancelled" as SUPPRESSED
  state "MRM_HANDOVER target stop area to island" as MRM_HANDOVER
  state "LIMP_HOME fail silent D3 planning" as LIMP_HOME
  state "SERVICE diagnostic and OTA" as SERVICE
  [*] --> BOOT_CALIB
  BOOT_CALIB --> LIMP_HOME : "signature parameter or gPTP lock failed"
  BOOT_CALIB --> PLANNING_ACTIVE : "self test pass and manifest valid"
  PLANNING_ACTIVE --> DEGRADED_PLAN : "world model degraded or thermal derate"
  DEGRADED_PLAN --> PLANNING_ACTIVE : "inputs and budgets recovered"
  PLANNING_ACTIVE --> FALLBACK_TRAJ : "optimiser timeout or infeasible"
  FALLBACK_TRAJ --> PLANNING_ACTIVE : "nominal convergence restored"
  FALLBACK_TRAJ --> SUPPRESSED : "fallback infeasible or island reject"
  DEGRADED_PLAN --> SUPPRESSED : "deadline miss or ODD invalid"
  SUPPRESSED --> MRM_HANDOVER : "L3 active and MRM required"
  SUPPRESSED --> LIMP_HOME : "L2 fail silent recovery timeout"
  MRM_HANDOVER --> LIMP_HOME : "standstill and restart lock"
  LIMP_HOME --> SERVICE : "authenticated diagnostic session"
  SERVICE --> BOOT_CALIB : "signed A B slot or calibration committed"
```

---

## 6. Per-SWC Design (3 SWCs)

### 6.1 `SWC-PLN-BEHAVIOUR` — Manoeuvre & Behaviour Arbiter

**Responsibility:** Evaluate `WorldModel`, pose/HD-map lane and speed attributes, `SpeedLimit` signs, ODD constraints and SOTIF trigger flags to select a bounded manoeuvre intent (lane centring, headway follow, stop, conservative hold or ODD-exit handover). ASIL-D *(illustrative)*; map decoding and QM cost heuristics isolated by FFI.

#### 6.1.1 Block Architecture

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-002`, `SWE2-PLN-001`.

```mermaid
flowchart LR
  WM["ECU-AD-SF WorldModel"] --> COR["CorridorAndOccupancyEvaluator"]
  MAP["ECU-AD-MAP pose and lane attributes"] --> COR
  TSR["ECU-AD-TSR speed limit"] --> LIM["SpeedAndODDConstraintBuilder"]
  DC["ECU-AD-DC ODD status"] --> LIM
  COR --> SEL["ManoeuvreSelector"]
  LIM --> SEL
  SOTIF["SOTIF trigger flags"] --> SEL
  SEL --> INT["ManoeuvreIntent and ConstraintVector"]
  SEL -->|"ODD exit"| MRM["MRM handover to ENVELOPE-TX"]
  SEL --> DEM["Dem event reporter"]
```

#### 6.1.2 Decision Flowchart

Traces `REQ-PLN-SAF-001`, `REQ-PLN-SAF-002`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Periodic behaviour evaluation 20 ms assumption"] --> FRESH{"WorldModel pose ODD fresh"}
  FRESH -- "No" --> HOLD["Suppress intent and set planning degraded"]
  FRESH -- "Yes" --> ODD{"ODD constraints valid"}
  ODD -- "No" --> EXIT["Select ODD exit or MRM handover"]
  ODD -- "Yes" --> SOTIF{"SOTIF trigger conditions absent"}
  SOTIF -- "No" --> CONS["Select conservative hold or reduced speed"]
  SOTIF -- "Yes" --> COR{"Collision free corridor exists"}
  COR -- "No" --> STOP["Select controlled stop intent"]
  COR -- "Yes" --> SEL["Select lane centring or headway manoeuvre"]
  SEL --> OUT["Publish ManoeuvreIntent and ConstraintVector"]
  CONS --> OUT
  STOP --> OUT
  EXIT --> OUT
  HOLD --> DEM["Report U1A20 assumption stale input DTC"]
```

#### 6.1.3 Sequence Diagram

Traces `REQ-PLN-FUN-001`, `REQ-PLN-DIA-002`, `UTP-PLN-001`.

```mermaid
sequenceDiagram
  participant SF as "ECU-AD-SF"
  participant MAP as "ECU-AD-MAP"
  participant TSR as "ECU-AD-TSR"
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant DEM as "ECU-SY-DEM"
  SF->>BEH: "WorldModel tracks occupancy and SOTIF flags"
  MAP->>BEH: "Pose lane geometry and map tile version"
  TSR->>BEH: "SpeedLimit and map reconciliation result"
  BEH->>BEH: "Build corridor and ODD constraint vector"
  BEH->>TJ: "ManoeuvreIntent and ConstraintVector"
  Note over SF,DEM: "Fault injection: stale map tile and occlusion SOTIF trigger"
  MAP-->>BEH: "Map tile age beyond assumption"
  BEH->>DEM: "Report U1A49 assumption map stale DTC"
  BEH-->>TJ: "Conservative hold intent with reduced speed cap"
```

#### 6.1.4 Manoeuvre State Machine

Traces `REQ-PLN-FUN-001`, `REQ-PLN-SAF-002`.

```mermaid
stateDiagram-v2
  state "INIT waiting for fresh inputs" as INIT
  state "LANE_CENTRE nominal lane guidance" as LANE_CENTRE
  state "HEADWAY_FOLLOW adaptive speed control" as HEADWAY_FOLLOW
  state "CONSERVATIVE_HOLD reduced speed and margin" as CONSERVATIVE_HOLD
  state "CONTROLLED_STOP stop within corridor" as CONTROLLED_STOP
  state "ODD_EXIT transition demand handover" as ODD_EXIT
  state "INHIBITED planning suppressed" as INHIBITED
  [*] --> INIT
  INIT --> INHIBITED : "stale world model or invalid ODD"
  INIT --> LANE_CENTRE : "inputs fresh and ODD valid"
  LANE_CENTRE --> HEADWAY_FOLLOW : "lead object inside headway"
  HEADWAY_FOLLOW --> LANE_CENTRE : "corridor clear"
  LANE_CENTRE --> CONSERVATIVE_HOLD : "SOTIF trigger or map staleness"
  HEADWAY_FOLLOW --> CONTROLLED_STOP : "lead object stopped or corridor blocked"
  CONSERVATIVE_HOLD --> LANE_CENTRE : "trigger cleared"
  CONTROLLED_STOP --> ODD_EXIT : "L3 MRM required"
  ODD_EXIT --> INHIBITED : "stop and restart lock"
  INHIBITED --> INIT : "authenticated recovery and fresh inputs"
```

#### 6.1.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `WorldModel` DDS, `Pose`/`MapAttributes` DDS, `SpeedLimit` SOME/IP/DDS, `ODDStatus` from `ECU-AD-DC`, SOTIF trigger flags, signed ODD constraint set |
| Outputs | `ManoeuvreIntent`, `ConstraintVector` (speed/accel/lateral/corridor bounds), ODD-exit handover flag, Dem events |
| Units / byte order | m, m/s, m/s^2, deg, SI units; big-endian SOME/IP, little-endian DDS payload |
| Scheduling | 20 ms *(assumption)* cyclic runnable, WCET *(assumption: <=4 ms)*, ASIL-D partition isolated from QM map decoding |
| Calibration | Corridor margins, headway time gap, ODD constraint bounds and SOTIF conservative-hold thresholds signed in A/B parameter slots |
| Failure modes | Stale world model, map tile staleness, sign/map conflict, corridor misclassification, SOTIF false trigger, ODD status loss |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A49` stale map tile, `U1A4A` corridor conflict, `U1A4B` ODD constraint invalid; DID `0xF1E0` manoeuvre status via `0x22` |

---

### 6.2 `SWC-PLN-TRAJ-OPT` — Bounded Trajectory Optimiser

**Responsibility:** Generate a kinematically and dynamically feasible trajectory from `ManoeuvreIntent` and `ConstraintVector` using a hard iteration/deadline cap, evaluate collision, comfort and ODD cost, and select a deterministic fallback trajectory when convergence fails. ASIL-D *(illustrative)* supervision around QM/NPU optimiser kernels behind FFI.

#### 6.2.1 Block Architecture

Traces `REQ-PLN-FUN-002`, `REQ-PLN-PRF-002`, `REQ-PLN-SAF-003`.

```mermaid
flowchart LR
  INT["ManoeuvreIntent and ConstraintVector"] --> INIT["FeasibilitySeedGenerator"]
  WM["WorldModel occupancy and tracks"] --> COST["CollisionAndComfortCost"]
  INIT --> LOOP["BoundedOptimiserLoop"]
  LOOP --> COST
  CAP["Hard iteration and deadline cap"] --> LOOP
  COST --> SEL["CandidateSelector"]
  FALL["DeterministicFallbackLibrary"] --> SEL
  SEL --> OUT["Trajectory with FeasibilityFlag"]
  SEL -->|"No feasible candidate"| FBACK["SelectFallbackOrAbort"]
  FBACK --> OUT
  FBACK --> DEM["Dem event reporter"]
```

#### 6.2.2 Decision Flowchart

Traces `REQ-PLN-PRF-002`, `REQ-PLN-DIA-002`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Optimiser cycle start 20 ms assumption"] --> CAP{"Iteration and deadline budget available"}
  CAP -- "No" --> FALL["Load deterministic fallback trajectory"]
  CAP -- "Yes" --> STEP["Compute candidate and cost"]
  STEP --> FEAS{"Kinematic dynamic and collision feasible"}
  FEAS -- "No" --> CAP
  FEAS -- "Yes" --> BEST{"Cost better than current best"}
  BEST -- "Yes" --> SAVE["Store best candidate"]
  BEST -- "No" --> CAP
  SAVE --> CAP
  FALL --> VAL{"Fallback safely executable"}
  VAL -- "No" --> ABORT["Abort and request suppression"]
  VAL -- "Yes" --> OUT["Publish trajectory with FALLBACK flag"]
  ABORT --> DEM["Report U1A4C assumption optimiser timeout DTC"]
```

#### 6.2.3 Sequence Diagram

Traces `REQ-PLN-FUN-002`, `REQ-PLN-PRF-001`, `UTP-PLN-001`.

```mermaid
sequenceDiagram
  participant BEH as "SWC-PLN-BEHAVIOUR"
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant FALL as "FallbackLibrary"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant DEM as "ECU-SY-DEM"
  BEH->>TJ: "ManoeuvreIntent and ConstraintVector"
  TJ->>TJ: "Seed bounded loop with hard iteration cap"
  TJ->>ENV: "Trajectory with FEASIBLE flag"
  Note over BEH,DEM: "Fault injection: deadline budget exhausted"
  BEH-->>TJ: "Dense occupancy and tight ODD constraints"
  TJ->>FALL: "Request deterministic fallback"
  FALL-->>TJ: "Controlled stop candidate"
  TJ->>DEM: "Report U1A4C assumption optimiser timeout DTC"
  TJ-->>ENV: "Trajectory with FALLBACK flag"
```

#### 6.2.4 Optimiser State Machine

Traces `REQ-PLN-PRF-002`, `REQ-PLN-SAF-003`.

```mermaid
stateDiagram-v2
  state "IDLE awaiting manoeuvre intent" as IDLE
  state "SEEDING generate feasible seed" as SEEDING
  state "OPTIMISING bounded iterations" as OPTIMISING
  state "CONVERGED feasible candidate chosen" as CONVERGED
  state "FALLBACK deterministic library selected" as FALLBACK
  state "ABORT suppression requested" as ABORT
  [*] --> IDLE
  IDLE --> SEEDING : "intent and constraints received"
  SEEDING --> OPTIMISING : "seed valid"
  SEEDING --> FALLBACK : "no valid seed"
  OPTIMISING --> CONVERGED : "feasible candidate within budget"
  OPTIMISING --> FALLBACK : "iteration or deadline cap reached"
  CONVERGED --> IDLE : "next planning cycle"
  FALLBACK --> IDLE : "fallback validated"
  FALLBACK --> ABORT : "fallback infeasible"
  ABORT --> IDLE : "suppression acknowledged"
```

#### 6.2.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `ManoeuvreIntent`, `ConstraintVector`, `WorldModel` occupancy/tracks, hard iteration and deadline cap, deterministic fallback library |
| Outputs | `Trajectory` with feasibility/fallback flag, cost telemetry, Dem events |
| Units / byte order | Path points in m, speed m/s, accel m/s^2, jerk m/s^3, time s; SI units, little-endian DDS payload |
| Scheduling | 20 ms *(assumption)* cycle, WCET *(assumption: <=10 ms hard cap)*, ASIL-D deadline monitor independent of optimiser iteration count |
| Calibration | Cost weights, horizon, discretisation, iteration cap, fallback stop profile, comfort bounds signed in A/B parameter slots; supplier optimiser SEooC assumptions documented |
| Failure modes | Optimiser timeout, numerical divergence, infeasible constraints, cost-weight tampering, fallback corridor blocked, deadline overrun |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A4C` optimiser timeout, `U1A4D` infeasible constraints, `U1A4E` fallback rejected; routine `0x31` signed cost-weight verify |

---

### 6.3 `SWC-PLN-ENVELOPE-TX` — Envelope Guard & Request TX

**Responsibility:** Enforce actuator acceleration/jerk/curvature/speed envelopes and driver-override precedence on the selected trajectory, encode bounded motion requests for `ECU-AD-CTRL` on the `SAFETY-ISLAND` with E2E Profile 5 CRC/counter supervision, and suppress requests on envelope or deadline failure. ASIL-D *(illustrative)*.

#### 6.3.1 Block Architecture

Traces `REQ-PLN-FUN-003`, `REQ-PLN-IF-002`, `REQ-PLN-SAF-001`.

```mermaid
flowchart LR
  TRAJ["Trajectory with feasibility flag"] --> ENV["ActuatorEnvelopeChecker"]
  LIM["Signed envelope calibration"] --> ENV
  DRV["Driver override and EPS ESC feedback"] --> OVR["DriverOverrideGate"]
  OVR --> ENV
  ENV --> E2E["E2E Profile 5 CRC and counter encoder"]
  E2E --> TX["Bounded motion request to island"]
  TX --> ISL["SAFETY-ISLAND ECU-AD-CTRL"]
  ENV -->|"Violation or deadline miss"| SUP["RequestSuppression"]
  SUP --> DEM["Dem event reporter"]
  SUP --> DC["ECU-AD-DC HMI and mode"]
```

#### 6.3.2 Decision Flowchart

Traces `REQ-PLN-SAF-001`, `REQ-PLN-SAF-004`, `SWE3-PLN-001`.

```mermaid
flowchart TD
  IN["Selected trajectory and driver override status"] --> OVR{"Driver override active or implausible"}
  OVR -- "Yes" --> SUP["Suppress request and yield to driver"]
  OVR -- "No" --> ENV{"Accel jerk curvature and speed within envelope"}
  ENV -- "No" --> SUP
  ENV -- "Yes" --> FRESH{"Trajectory and world model fresh"}
  FRESH -- "No" --> SUP
  FRESH -- "Yes" --> E2E{"E2E CRC counter and island link healthy"}
  E2E -- "No" --> SUP
  E2E -- "Yes" --> TX["Encode and send bounded motion request"]
  SUP --> DEM["Report U1A20 assumption suppression DTC"]
  SUP --> DC["Notify mode arbitration"]
```

#### 6.3.3 Sequence Diagram

Traces `REQ-PLN-IF-002`, `REQ-PLN-DIA-002`, `UTP-PLN-003`.

```mermaid
sequenceDiagram
  participant TJ as "SWC-PLN-TRAJ-OPT"
  participant ENV as "SWC-PLN-ENVELOPE-TX"
  participant DRV as "Driver input and EPS feedback"
  participant ISL as "ECU-AD-CTRL SAFETY-ISLAND"
  participant DEM as "ECU-SY-DEM"
  TJ->>ENV: "Trajectory with feasibility flag"
  DRV->>ENV: "Driver override and actuator feedback"
  ENV->>ENV: "Envelope check override precedence E2E encode"
  ENV->>ISL: "Bounded motion request E2E Profile 5"
  ISL-->>ENV: "Independent envelope agreement"
  Note over TJ,DEM: "Fault injection: driver override plus envelope overshoot"
  DRV-->>ENV: "Override torque above planner demand"
  ENV->>DEM: "Report U1A20 assumption request suppressed DTC"
  ENV-->>ISL: "Cancel request and yield to driver"
```

#### 6.3.4 Request Transmission State Machine

Traces `REQ-PLN-FUN-003`, `REQ-PLN-SAF-004`.

```mermaid
stateDiagram-v2
  state "IDLE no active request" as IDLE
  state "ENVELOPE_OK request encoded and sent" as ENVELOPE_OK
  state "OVERRIDE_YIELD driver override wins" as OVERRIDE_YIELD
  state "SUPPRESSED envelope or E2E fault" as SUPPRESSED
  state "ISLAND_REJECT independent evaluator rejected" as ISLAND_REJECT
  state "MRM_HANDOVER safe stop path active" as MRM_HANDOVER
  [*] --> IDLE
  IDLE --> ENVELOPE_OK : "trajectory passes envelope and override gate"
  ENVELOPE_OK --> OVERRIDE_YIELD : "driver override detected"
  OVERRIDE_YIELD --> IDLE : "override cleared and ODD valid"
  ENVELOPE_OK --> SUPPRESSED : "envelope E2E or deadline fault"
  ENVELOPE_OK --> ISLAND_REJECT : "island independent check disagrees"
  SUPPRESSED --> MRM_HANDOVER : "L3 ODD requires MRM"
  ISLAND_REJECT --> MRM_HANDOVER : "severe failure or L3 active"
  ISLAND_REJECT --> IDLE : "L2 fail silent cancellation"
  MRM_HANDOVER --> IDLE : "standstill and new run cycle"
```

#### 6.3.5 Interfaces, Scheduling, Calibration and Failure Modes

| Aspect | Design |
|---|---|
| Inputs | `Trajectory`, signed envelope limits, driver override signal, EPS/ESC feedback, island acknowledgement, E2E status |
| Outputs | Bounded motion request via `ECU-AD-CTRL`, suppression/status to `ECU-AD-DC`, Dem events |
| Units / byte order | Decel m/s^2, steer torque Nm or angle deg, explicit unit tags; E2E Profile 5 CAN FD little-endian with CRC-16 + counter |
| Scheduling | 10 ms *(assumption)* TX cycle, 30 ms timeout and 3-cycle debounce *(assumption)*, WCET *(assumption: <=2 ms)* on ASIL-D core |
| Calibration | Max acceleration, jerk, curvature and speed per variant/road condition, driver-override thresholds, E2E counter/timeout parameters signed in A/B slots |
| Failure modes | Envelope overshoot, stuck override, stale trajectory, E2E CRC/counter mismatch, island rejection, bus timeout |
| DTC / UDS *(illustrative)* | `U1A20` planning suppressed, `U1A4F` envelope violation, `U1A50` override fault, `U1A51` E2E mismatch, `U1A52` island request rejected; read `0x19` `0x02`, DID `0xF1E1` envelope status via `0x22`, clear `0x14` after authenticated `0x29`/`0x27` session |

#### 6.3.6 Code-Level Design (SWE.4) — MISRA/CERT-Oriented Envelope Guard

```c
/* SWE4-PLN-001: ASIL-D guard before encoding a bounded motion request.
   MISRA C:2025 / CERT C: explicit init, bounded comparisons, no dynamic memory. */
#include <stdint.h>
#include <stdbool.h>

#define PLN_DECEL_MAX_100  400U /* (illustrative) 4.00 m/s^2 x 100, see UN R157 MRM aim */
#define PLN_ACCEL_MAX_100  250U /* (illustrative) 2.50 m/s^2 x 100 */
#define PLN_JERK_MAX_100   500U /* (illustrative) 5.00 m/s^3 x 100 */

typedef struct {
    uint16_t decel_cmd_100;
    uint16_t accel_cmd_100;
    uint16_t jerk_cmd_100;
    uint8_t  override_active;
    uint8_t  trajectory_fresh;
    uint8_t  e2e_ok;
    uint8_t  island_link_ok;
} PlnEnvelopeGuard;

bool Pln_AllowRequestTx(const PlnEnvelopeGuard *g)
{
    bool allow = false;

    if (g == NULL) {
        return false;
    }
    if ((g->override_active == 0U) &&
        (g->trajectory_fresh == 1U) &&
        (g->e2e_ok == 1U) && (g->island_link_ok == 1U) &&
        (g->decel_cmd_100 <= PLN_DECEL_MAX_100) &&
        (g->accel_cmd_100 <= PLN_ACCEL_MAX_100) &&
        (g->jerk_cmd_100 <= PLN_JERK_MAX_100)) {
        allow = true;
    }
    /* On false: suppress request; island retains independent MRM authority. */
    return allow;
}
```

---

## Reality Cross-Check

- `ECU-AD-PLN` is `DERIVED` in the 153-ID catalogue with `HPC-ADAS` host, ADAS SoC partition, DDS, ASIL-D, placement `HPC`. It is a **virtual ECU partition**, not a separate production metal ECU; production stacks separate ADI sensor interfaces, fusion environmental models, localisation/map services, behaviour/planning and an independent ASIL-D decision/supervision path.
- Production L2+ domain controllers are **ASIL-D fail-silent without redundancy**; `ECU-AD-PLN` in L2+ therefore cancels or suppresses requests on fault rather than continuing. Forward-looking L3/L4 fail-operational MRM follows UN R157 Rev.1 (<=4.0 m/s^2 deceleration aim, hazard lights at MRM start, target stop area, standstill, restart lock after a new engine start/run cycle) and requires OEM homologation, not planning software alone.
- AUTOSAR AP is at best an SEooC; ASIL-D on this partition depends on OEM assumptions of use, ISO 26262-9:2018 clause 5.4.9 / Figure 2 decomposition with `ECU-AD-CA`/`ECU-AD-CTRL`, FFI evidence for shared CPU/NPU/DDR and dependent-failure analysis. AUTOSAR E2E covers periodic/semi-periodic data and provides detection only, so every event-based topic has a named timeout/liveliness reaction owner.
- ISO 21448:2022 (SOTIF) governs hazards with no E/E fault (occlusion, map staleness, unusual road-user behaviour, sensor limits) and complements ISO 26262:2018; ISO 34503:2023 provides the ODD taxonomy constraining manoeuvre selection and ISO 34505:2025 the scenario evaluation basis.
- ISO 23150-1/-2/-20:2026 defines the logical sensor-to-fusion interface consumed indirectly through `ECU-AD-SF`; planner request interfaces remain an OEM/implementation choice carried as E2E Profile 5 CAN FD via `SAFETY-ISLAND`.
- Every ASIL, FTTI, cycle, timeout, acceleration, jerk, curvature, power, temperature and DTC figure above not traced to a cited clause is *(illustrative)* or *(assumption)* until OEM HARA, SOTIF, TARA, timing, thermal and homologation validation close the open calibration ledger in [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) §5.
- Neutrality: no exact-token forbidden proprietary organisation or vendor name appears in this page; silicon is described only by generic class names, and `cockpit` is used solely as the neutral HMI domain substring.

## References

- UNECE UN Regulation No. 157 Rev.1 (ALKS / MRM <=4.0 m/s^2 aim, hazard lights, standstill, restart lock): https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26; UN R157 original text (10 s transition-demand timing): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26; UN R152 Supplement 6 draft AEBS/ADS interlock: https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26.
- ISO 21448:2022 (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26; ISO 34503:2023 (ODD taxonomy): https://www.iso.org/standard/78952.html — accessed 2026-12-26; ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78954.html — accessed 2026-12-26; ISO 26262-3:2018 and ISO 26262-9:2018: https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
- ISO 23150-1/-2/-20:2026: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87976.html — accessed 2026-12-26; ISO/SAE 21434:2021: https://www.iso.org/standard/70918.html — accessed 2026-12-26.
- AUTOSAR AP R24-11 Platform Design (SEooC), Sensor Interfaces, Communication Management: https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26; FO E2E Protocol / Requirements and TSN features: https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf — accessed 2026-12-26.
- AUTOSAR AP R24-11 division of labour (sensor processing -> fusion environmental model -> automated driving functions): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SensorInterfaces.pdf — accessed 2026-12-26; public E/E topology and fail-silent/fail-operational boundary: https://library.imaging.org/admin/apis/public/api/ist/website/downloadArticle/ei/30/17/art00019 · https://embeddedcomputing.com/application/automotive/adas-autonomous-drive/engineering-for-safety-and-economy-in-driving-automation — accessed 2026-12-26; SOTIF vs functional safety: https://governancedocs.com/iso-26262-vs-sotif · https://safety-trust.com/blog/iso-21448-sotif-aeb-adas-2026 — accessed 2026-12-26.
- Web-search corroboration of UN R157 Rev.1 MRM <=4.0 m/s^2, hazard lamps, target stop area, restart lock and DSSAD: https://www.edgepedia.org/unece-regulation-no-157 · https://sdvinsight.com/glossary/un-r157 — accessed 2026-12-26; ISO 21448:2022 SOTIF and ISO 34503:2023 ODD taxonomy: https://iso26262.academy/blog/sotif-functional-safety-engineers-iso-21448-guide · https://www.nen.nl/en/iso-34503-2023-en-314040 — accessed 2026-12-26.
- Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [G1–G5 placement gates](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [Coverage manifest](./COVERAGE_MANIFEST.md).

