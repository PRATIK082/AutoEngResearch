# ECU-CH-BBW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw.md).

# ECU-CH-BBW — Brake-by-Wire / Electro-Mechanical Brake ECU Deep Dossier

**Canonical ID:** `ECU-CH-BBW` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `SAFETY-ISLAND` · **Placement:** `EDGE` · **Safety target:** ASIL D *(illustrative pending OEM HARA)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** ISO 26262:2018, ISO 21448:2022, UN R13-H (02 series), UN R157, AUTOSAR CP R24-11, ISO 14229-1, ISO/SAE 21434:2021  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-BBW` is the primary ASIL-D brake actuator controller of the D2 safety island. It converts validated driver pedal demand (`ECU-CH-PED`), vehicle-dynamics friction allocation (`ECU-CH-VDC`), and ADS/AEB deceleration requests (`ECU-CH-CA`, routed through `ECU-CH-VDC`) into closed-loop clamp force / hydraulic pressure commands for the electromechanical or electro-hydraulic brake transmission. The pedal is decoupled from the wheel circuit: a pedal-travel/force simulator generates driver feel while dual redundant demand channels cross-check plausibility before any actuation enable is asserted.

The control loop is entirely local to the safety island: sensor acquisition → E2E/SecOC verification → demand arbitration → clamp-force closed loop (position, motor current, pressure or clamp-load feedback) → actuator driver with dual-inverted enable and independent hardware watchdog → achieved-force feedback to `ECU-CH-VDC`. No zonal controller (`ZCU-*`) or central compute host (`HPC-*`) participates in the closed loop. On detection of an unrecoverable primary fault, `ECU-CH-BBW` goes **fail-silent**, de-energises its actuator enable, reports `C1A00` to `Dem`, and hands deceleration authority to `ECU-CH-BBW-RED` over an independent CAN FD safety channel. If both braking paths or the electrical energy reserve fall below the emergency threshold, the vehicle commands `SAFE_STOP` with `EPB` hold in accordance with the UN R13-H 02-series electrical-transmission-braking emergency function [R1][R2] and, for ADS-equipped variants, the UN R157 minimum risk manoeuvre (MRM) [R3].

Canonical SWCs allocated in the domain baseline: `SWC-CH-BBW-PEDREQ`, `SWC-CH-BBW-FORCE`, `SWC-CH-BBW-SWITCH`, `SWC-CH-BBW-E2E`. This dossier derives four concrete SWCs with module-level contracts, scheduling, calibration and DTC/UDS behaviour.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-BBW` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative threshold)*, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` ECU; CAN FD safety PDUs plus redundant 100/1000BASE-T1 diagnostic/config link stay outside the closed-loop actuator path | Shortest braking FTTI must not depend on `HPC` or `ZCU` scheduling [R4] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** Only four wheel-corner actuator channels plus pedal/force sensing; high current is local to the brake power stage | Zonal hosting rejected per `G1` |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-CA` on `HPC-ADAS` may request deceleration, but `ECU-CH-BBW` owns the final ASIL-D actuation gate | MRM requests accepted only through E2E/SecOC-protected safety channel [R3] |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — independent backup.** `ECU-CH-BBW-RED` has independent supply, clock, CAN FD channel and actuator path; no shared eFuse trip may remove both | `B(D)+B(D)` decomposition is conditional on DFA evidence; otherwise full ASIL D inherits [R4] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified ABS/ESC clamp-slip algorithm may be reused inside `SWC-CH-BBW-FORCE` behind a secured gateway interface | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R4] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, mechanically and electrically local to brake hydraulic/electromechanical unit | Catalogue §3, `G1` |
| SoC class | AURIX TC4x dual-core lockstep safety MCU with hardware safety monitor, independent clock and HSM | Catalogue §3 *(illustrative selection, not mandated part number)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05/P04, `SecOC`, `Com`, `CanIf`/`EthIf`, `Dem`, `Dcm`, `WdgM`, `WdgIf`, `McSafe`/safety monitor, `FiM`, `NvM`, `Csm` | [R5][R6] and CP methodology *(stack selection)* |
| External interfaces | CAN FD safety PDU bus (primary + independent backup bus); redundant 100/1000BASE-T1 for diagnostics/OTA staging; PSI5 or redundant analogue pedal sensor input; 4-corner motor H-bridge / power-stage drivers; brake-fluid pressure or clamp-load sensors | Catalogue §3; [R1] |
| Supply voltage | 9–16 V nominal LV critical rail (`PWR-LV-CRITICAL`), independent eFuse from `ECU-CH-BBW-RED`; ride-through for cranking dip | *(assumption)* — pending OEM load profile |
| Electrical energy reserve | Dedicated electrical storage device sized for type-approval ETBS test: first actuation at service-braking performance, after eight full actuations (>= 8.0 s each, >= 5.0 s interval, demand <= 8.0 m/s²) the ninth must meet secondary braking | [R1][R2] (normative) |
| Peak / quiescent power | Peak actuator stage <= 450 W mechanical equivalent per booster class *(illustrative)*; ECU quiescent < 2 mA *(illustrative)*; 20 actuations in hot-performance supply test | 450 W *(illustrative)*; 20 actuations [R2]; quiescent *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; thermal model feeds clamp-force derate and DTC `C1A04` | *(assumption)* — pending dyno calibration |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 component requirements | Protocol §2; *(test limits not reproduced here)* |
| FTTI budget | Overall brake-demand-to-torque FTTI 20 ms *(illustrative)*; emergency-operation tolerance time interval explicitly required where safe state depends on power supply | 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 brake-by-wire supply example [R4] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full BBW with high regenerative blending (up to 0.3 g class *(illustrative)*) and ADS/MRM path | Enable `CA_AEB_DecelReq`, MRM deceleration cap <= 4.0 m/s² [R3], high regen-blend map, ETBS reserve sized for 8+1 static actuations [R2] |
| `VAR-PSUV-001` (PSUV) | Full BBW, reduced regen share, higher gross vehicle mass clamp map | Clamp-force-to-deceleration feedforward scaled by mass variant DID; backup `BBW-RED` threshold unchanged |
| `VAR-CVAN-001` (CVAN) | BBW with hydraulic or integrated redundant fallback emphasis; reduced ADS authority | Primary `ECU-CH-BBW` retains ETBS reserve; MRM lane-change request inhibited; `SWC-CH-BBW-SWITCH` handover timeout shortened *(assumption)* |

Variant selection is read at `LV_INIT` from `NvM` configuration block plus hard-strapped board ID; mismatched variant CRC raises `C1A07` and blocks actuation enable.

### 1.5 Relation to `ECU-CH-BBW-RED`

`ECU-CH-BBW-RED` is the independent backup/redundancy ECU (`AURIX TC3x`, independent supply, direct battery feed, CAN FD, E2E P05 + SecOC, ASIL-D `B(D)+B(D)` candidate pending DFA). Division of labour:

- `ECU-CH-BBW` owns normal service braking, pedal-feel emulation, clamp-force regulation and regenerative friction blending.
- `ECU-CH-BBW-RED` monitors primary health (heartbeat, achieved-vs-commanded clamp deviation, supply state) and takes over independently when `SWC-CH-BBW-SWITCH` declares primary fail-silent or when the primary channel times out at the supervisor.
- **ASIL decomposition guardrail:** ISO 26262-9:2018 Table 1 permits ASIL D → `B(D)+B(D)` only for redundant *safety requirements* allocated to sufficiently independent elements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration/verification remains at the original ASIL D [R4]. Until DFA (Clause 7) evidences independent supply, clock, bus, sensor and actuator paths, both ECUs inherit full ASIL D. Channel-selection/switching logic itself is generally excluded from decomposition [R4].

```mermaid
flowchart LR
  DRV["Driver pedal and force sensors"]
  PED["ECU-CH-PED dual demand channels"]
  ADS["ECU-CH-CA AEB and MRM planner"]
  VDC["ECU-CH-VDC friction arbiter"]
  BBW["ECU-CH-BBW primary safety island"]
  RED["ECU-CH-BBW-RED independent backup"]
  ACT["Four corner electromechanical actuators"]
  HYD["Hydraulic fallback or EPB hold"]
  RES["Electrical energy reserve ETBS"]
  DRV --> PED
  PED -- "E2E P05 dual demand" --> BBW
  ADS -- "E2E P04 plus SecOC" --> VDC
  VDC -- "Final friction allocation" --> BBW
  BBW --> ACT
  ACT --> HYD
  RES --> BBW
  RES --> RED
  BBW -- "Health and achieved clamp" --> VDC
  BBW -- "Independent status CAN FD" --> RED
  RED -- "Backup clamp path G4" --> ACT
  RED -- "SAFE_STOP and EPB hold" --> HYD
```

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-BBW-001` | Driver service braking | Pedal travel and force | Deceleration meeting UN R13-H Type-0 >= 6.43 m/s² at <= 50 daN *(normative limit)* with pedal-feel emulation | `REQ-CH-FUN-001`, `REQ-CH-PERF-001` |
| `UC-CH-BBW-002` | Regenerative braking blend | `ECU-CH-VDC` / `ECU-PT-MCU` | Friction clamp reduced by regen share without pedal-feel shift; seamless friction takeover at low speed or regen loss | `REQ-CH-FUN-002` |
| `UC-CH-BBW-003` | ABS / ESC friction intervention | Wheel-speed / yaw deviation | Per-wheel clamp modulation; ABS adhesion utilisation epsilon >= 0.75 *(normative)*; individual four-wheel braking | `REQ-CH-FUN-003` |
| `UC-CH-BBW-004` | AEB and ADS MRM deceleration | `ECU-CH-CA` via `ECU-CH-VDC` | Emergency > 5.0 m/s² and MRM aim <= 4.0 m/s² [R3]; standstill and EPB hold | `REQ-CH-SAF-001`, `REQ-CH-FUN-004` |
| `UC-CH-BBW-005` | Primary-to-backup handover | Primary supply, compute or clamp fault | Fail-silent primary within FTTI; independent `BBW-RED` slowdown; `C1A00` and driver warning | `REQ-CH-SAF-002`, `REQ-CH-IF-002` |
| `UC-CH-BBW-006` | Electrical energy reserve depletion | Repeated full actuations + single failure | 8 full actuations then 9th secondary >= 2.44 m/s²; red/acoustic warning and emergency function to <= 20 km/h within 60 s [R1][R2] | `REQ-CH-PERF-004`, `REQ-CH-ENV-002` |
| `UC-CH-BBW-007` | Diagnostics, calibration and authenticated update | Workshop tester / OTA orchestrator | UDS `0x22`/`0x2E`/`0x31` on secured session; signed calibration with rollback | `REQ-CH-DIA-001`, `REQ-CH-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 28 rows)

Reference tags `[R1]`–`[R7]` resolve in `## References`; canonical traces point to the D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-BBW-FUN-001` | Functional | Convert dual validated pedal demand channels into command clamp force with pedal-feel torque emulation and driver-independent safe standby | ASIL D / P0 | `REQ-CH-FUN-001`; `UC-CH-BBW-001` | HIL pedal sweep + ATP | 001 |
| `REQ-BBW-FUN-002` | Functional | Blend regenerative and friction deceleration per `CH_VDC_RegenShare` with bumpless friction takeover on regen loss | ASIL D / P0 | `REQ-CH-FUN-002`; `UC-CH-BBW-002` | HIL regen-drop injection | 002 |
| `REQ-BBW-FUN-003` | Functional | Execute per-wheel ABS/ESC clamp modulation and hill-hold from `ECU-CH-VDC` allocation, epsilon >= 0.75 *(normative ABS adhesion utilisation)* | ASIL D / P0 | `REQ-CH-FUN-003`; `UC-CH-BBW-003`; [R1] | Dyno + track ATP | 003 |
| `REQ-BBW-FUN-004` | Functional | Accept ADS/AEB deceleration requests only via `ECU-CH-VDC` authority gate; enforce MRM cap <= 4.0 m/s² unless severe failure [R3] | ASIL D / P0 | `REQ-CH-FUN-004`; `UC-CH-BBW-004` | SIL + HIL scenario campaign | 004 |
| `REQ-BBW-PERF-001` | Performance / timing | Type-0 service braking MFDD >= 6.43 m/s² at pedal force <= 50 daN from 100 km/h; brake response <= 0.6 s worst axle [R1] | ASIL D / P0 | `REQ-CH-PERF-001`; [R1] | ATP dyno/track type approval | 001, 003 |
| `REQ-BBW-PERF-002` | Performance / timing | Closed-loop clamp control cycle 5 ms *(illustrative)*; demand-to-actuator-enable latency <= 10 ms *(illustrative)*; overall FTTI 20 ms *(illustrative)* | ASIL D / P0 | `REQ-CH-PERF-002`; `SYS2-CH-FUN-002` | HIL WCET + timing trace | 001–005 |
| `REQ-BBW-PERF-003` | Performance / timing | Pressure build 0–10 MPa within 200 ms *(assumption)*; static regulation error +/-0.1 MPa *(assumption)*; clamp slew limited to tyre-road stability envelope | ASIL D / P0 | `REQ-CH-PERF-003`; *(assumption)* | Actuator rig + HIL | 001, 003 |
| `REQ-BBW-PERF-004` | Performance / timing | Electrical storage: first actuation Type-0, then eight full actuations >= 8.0 s / >= 5.0 s interval / <= 8.0 m/s², ninth meets secondary >= 2.44 m/s² [R1][R2] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R2] | ETBS bench + vehicle ATP | 006 |
| `REQ-BBW-SAF-001` | Safety (ISO 26262) | Safety Goal `SG-CH-01`: prevent loss of braking; ASIL D; safe state fail-silent primary + `BBW-RED` handover → `SAFE_STOP` within FTTI 20 ms *(illustrative)* | ASIL D / P0 | `REQ-CH-SAF-001`; `SF-CH-001` | HARA/FTA/FMEDA + STP | 001, 004, 005 |
| `REQ-BBW-SAF-002` | Safety (ISO 26262) | Dual-inverted actuator enable, independent hardware watchdog and lockstep monitor; single-point fault cannot command unintended clamp or block release | ASIL D / P0 | `REQ-CH-SAF-002`; `HWE-CH-001` | Fault injection + UTP | 005 |
| `REQ-BBW-SAF-003` | Safety (ISO 26262) | `B(D)+B(D)` decomposition of the stop-within-distance requirement only after DFA proves independent supply, clock, bus and actuator path; safety goal never decomposed [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; `SF-CH-002`; [R4] | DFA + functional safety assessment | 005 |
| `REQ-BBW-SAF-004` | Safety (ISO 26262) | Detect transverse brake demand asymmetry > 25 % of higher value for decelerations >= 2 m/s² *(normative threshold)* and flag fault before yaw divergence [R2] | ASIL D / P0 | `REQ-CH-SAF-003`; [R2] | HIL asymmetric clamp injection | 003, 005 |
| `REQ-BBW-SAF-005` | Safety (ISO 26262 / SOTIF) | Handle functional insufficiency without E/E fault: false-positive AEB or low-friction over-brake via friction-estimate plausibility and triggering-condition log [R7] | ASIL D / P0 | `REQ-CH-SAF-004`; [R7] (SOTIF) | Scenario-based SOTIF verification | 004 |
| `REQ-BBW-SEC-001` | Security (ISO/SAE 21434) | Authenticate all safety command PDUs with SecOC MAC + freshness value (16-bit `SecOCDataId`, big-endian `DataToAuthenticator` = Data ID concatenated with Authentic I-PDU and Freshness Value) [R6] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R6] | STP fuzz + replay test | 004, 005 |
| `REQ-BBW-SEC-002` | Security (ISO/SAE 21434) | Restrict calibration, variant and actuator self-test routines behind UDS `0x27` SecurityAccess / `0x29` Authentication; sign OTA calibration images and reject rollback | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 interface constraint | Penetration + secure-boot test | 007 |
| `REQ-BBW-SEC-003` | Security (ISO/SAE 21434) | Key storage and MAC verification in HSM; log security events (authentication fail, freshness rollback) to security event memory without blocking braking | SEC / P1 | `REQ-CH-SEC-004`; [R6] | Fault-injection + log audit | 005, 007 |
| `REQ-BBW-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP (`ISO 13400`) via diagnostics gateway | P1 | `REQ-CH-DIA-001`; `DEM`/`DCM` | UDS conformance test | 007 |
| `REQ-BBW-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1A00` (clamp force deviation / fail-silent) and `U0121` (lost communication with brake control module) *(canonical codes from D2 table)*; freeze-frame DID snapshot on first confirmed fault | ASIL D / P1 | `C1A00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 005 |
| `REQ-BBW-DIA-003` | Diagnostics (ISO 14229) | Latch ETBS warning ladder: red warning, acoustic signal <= 60 s after red, then emergency function reducing speed to <= 20 km/h within 60 s [R1][R2] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R2] | HIL energy-depletion ATP | 006 |
| `REQ-BBW-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits enable (`C1A07`) | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–007 |
| `REQ-BBW-CFG-002` | Configuration / variant | Load variant-specific clamp-to-deceleration feedforward, regen blend ceiling and MRM authority via calibrated DIDs; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 002, 004 |
| `REQ-BBW-CFG-003` | Configuration / variant | Gate ADS/MRM request acceptance by variant feature bit and `SEC` authentication flag; `VAR-CVAN-001` inhibits MRM lane-change support | ASIL D / P1 | `REQ-CH-CFG-003`; [R3] | Variant + security ITP | 004 |
| `REQ-BBW-IF-001` | Interface | Pedal demand PDUs use AUTOSAR E2E Profile 5: CRC-16 (0x1021), 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` configured per sender cycle [R5] | ASIL D / P0 | `REQ-CH-IF-001`; `IF-CH-001`; [R5] | E2E verdict-matrix ITP | 001, 005 |
| `REQ-BBW-IF-002` | Interface | ADS/VDC friction commands use E2E Profile 4: CRC-32P4 (0xF4ACFB13), 16-bit counter, 32-bit Data ID, 12-byte header [R5]; SI units and big-endian byte order | ASIL D / P0 | `REQ-CH-IF-001`; `ALG-CH-001`; [R5] | ITP CRC/counter fault injection | 004, 005 |
| `REQ-BBW-IF-003` | Interface | Publish `CH_BBW_ClampAct` (kN per corner), `CH_BBW_ActState`, `CH_BBW_SupplyOk`, `CH_BBW_E2EState`; timeout declared as 2 cycles *(illustrative)* with fail-silent reaction | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-VDC`, `ECU-CH-BBW-RED` | Network trace + ITP | 001, 005 |
| `REQ-BBW-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no clamp-force excursion during conducted transient test | ASIL D / P0 | `REQ-CH-ENV-001`; Protocol §2 | EMC / environmental ATP | 001–006 |
| `REQ-BBW-ENV-002` | Environmental / EMC / thermal / power | Independent `PWR-LV-CRITICAL` feed and monitored electrical energy reserve such that a single eFuse trip cannot remove both `BBW` and `BBW-RED`; warning thresholds calibrated at degraded reserve state [R2] | ASIL D / P0 | `REQ-CH-ENV-002`; `HWE-CH-003`; [R2] | Supply fault injection + STP | 005, 006 |
| `REQ-BBW-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)* with graduated clamp-force ceiling; package -40 to +85 °C ambient *(assumption)*; preserve ETBS ninth-actuation capability | ASIL D / P1 | `REQ-CH-ENV-003`; *(assumption)* + [R2] | Thermal chamber + ATP | 006 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Status gate for every artifact: `**Status**: Approved`. The `Implements`-directive guard is enforced by the local v-model validators (plain-code references: `spec-kit`, `spec-kit-v-model`, `validate-artifact-status.ps1`), with bidirectional trace back to canonical D2 IDs.

| Level | Development artifact ID | Requirement / design statement | Paired test artifact ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-BBW-001` | Braking is a safety-critical D2 domain function; no HPC/ZCU dependency in the closed actuator loop; retain ETBS reserve and independent backup | `ATP-CH-BBW-DOM-001` | Architecture and regulation compliance review against UN R13-H 02 and G1/G4 | `DOM-CH-001`; [R1][R2] |
| `SYS.1` | `SYS1-CH-BBW-001` | Safety Goal `SG-CH-01` prevent loss of braking, ASIL D; Type-0 >= 6.43 m/s², secondary >= 2.44 m/s², 8+1 reserve, response <= 0.6 s | `ATP-CH-BBW-SYS1-001` | Vehicle-level dyno/track acceptance, HARA review, MRM scenario acceptance | `REQ-CH-FUN-001`, `REQ-CH-SAF-001`, `REQ-CH-PERF-001`; [R1][R3] |
| `SYS.2` | `SYS2-CH-BBW-002` | Allocate pedal arbitration, clamp force control, redundancy handover and E2E/SecOC to `ECU-CH-BBW` with FTTI 20 ms *(illustrative)*; define interfaces to `PED`, `VDC`, `CA`, `BBW-RED` | `STP-CH-BBW-SYS2-002` | HIL closed-loop timing, handover, E2E verdict matrix, supply fault injection | `SYS2-CH-FUN-002`, `SYS2-CH-HW-003`; [R5][R6] |
| `HWE` | `HWE-CH-BBW-003` | Dual-core lockstep TC4x-class MCU, hardware safety monitor, independent clock, HSM, dual-inverted H-bridge enable, current/position/pressure sensing, independent supply eFuse and reserve | `STP-CH-BBW-HWE-003` | FMEDA, fault injection on pins/power/clock, DFA for `BBW-RED` independence | `HWE-CH-001`, `HWE-CH-003`; [R4] |
| `SWE.1` | `SWE1-CH-BBW-004` | Software safety requirements: E2E P05/P04 + SecOC checks, dual-channel plausibility, clamp deviation monitor, fail-silent on timeout, warning ladder, DTC reporting | `ATP-CH-BBW-SWE1-004` | Software requirements review + acceptance test on SIL/HIL | `NFR-CH-001`, `IF-CH-001`, `SF-CH-001` |
| `SWE.2` | `SWE2-CH-BBW-005` | AUTOSAR CP SWC architecture (`PEDREQ`, `FORCE`, `SWITCH`, `E2E`), RTE/VFB ports, runnable scheduling 5/10 ms *(illustrative)*, Dem/Dcm/WdgM integration | `ITP-CH-BBW-SWE2-005` | RTE integration, scheduling trace, WCET, interface and E2E partition test | `SWE2-CH-FUN-004`; [R5] |
| `SWE.3` | `SWE3-CH-BBW-006` | Module detailed design: plausibility state machines, PID/feedforward clamp law, dual-inverted enable flags, hysteresis, MISRA C:2025 module contracts | `UTP-CH-BBW-SWE3-006` | Unit boundary, bit-flip, stuck-high/stuck-low, E2E error-status unit tests | `SWE3-CH-SAF-004`; [R5] |
| `SWE.4` | `SWE4-CH-BBW-007` | Code-level constructs: static allocation, bounded loops, explicit init, CRC/counter check before actuation, dual-inverted enable, Dem event reporting | `UTP-CH-BBW-SWE4-007` | Static analysis (MISRA C:2025 / CERT C), MC/DC at ASIL D, unit fault-injection | `SF-CH-001`; `ALG-CH-003` |
| `HAZ` | `HAZ-CH-BBW-008` | HARA hazards: unintended deceleration, loss of braking, asymmetric braking, supply loss, security-induced command injection | `STP-CH-BBW-HAZ-008` | HARA/FTA/FMEDA/DFA review and safety assessment sign-off | `SF-CH-001`, `SF-CH-002`; [R4] |

```mermaid
flowchart LR
  DOM["DOM-CH-BBW-001 with ATP-CH-BBW-DOM-001"]
  SYS1["SYS.1 SYS1-CH-BBW-001 with ATP-CH-BBW-SYS1-001"]
  SYS2["SYS.2 SYS2-CH-BBW-002 with STP-CH-BBW-SYS2-002"]
  HWE["HWE HWE-CH-BBW-003 with STP-CH-BBW-HWE-003"]
  SWE1["SWE.1 SWE1-CH-BBW-004 with ATP-CH-BBW-SWE1-004"]
  SWE2["SWE.2 SWE2-CH-BBW-005 with ITP-CH-BBW-SWE2-005"]
  SWE3["SWE.3 SWE3-CH-BBW-006 with UTP-CH-BBW-SWE3-006"]
  SWE4["SWE.4 SWE4-CH-BBW-007 with UTP-CH-BBW-SWE4-007"]
  TRACE["Bidirectional traceability matrix and SAFETY ASSESSMENT"]
  DOM --> SYS1
  SYS1 --> SYS2
  SYS2 --> HWE
  SYS2 --> SWE1
  SWE1 --> SWE2
  SWE2 --> SWE3
  SWE3 --> SWE4
  HWE --> TRACE
  SWE4 --> TRACE
  TRACE -- "Verification evidence flows upward" --> SYS1
```

---

## 4. SWC Architecture Overview

```mermaid
flowchart TD
  CAN["CAN FD safety bus and redundant 100/1000BASE-T1"]
  E2E["SWC-CH-BBW-E2E"]
  SEC["SecOC and E2E Library P05 P04"]
  RTE["AUTOSAR CP RTE and VFB"]
  PEDREQ["SWC-CH-BBW-PEDREQ Driver Request and Pedal Feel Emulation"]
  FORCE["SWC-CH-BBW-FORCE Clamp Force and Pressure Control"]
  SWITCH["SWC-CH-BBW-SWITCH Redundancy and Minimum-Risk Brake Fallback"]
  DEM["Dem Dcm FiM NvM WdgM"]
  DRV["Motor H-bridge and dual-inverted enable"]
  SENS["Pedal position force and clamp pressure sensors"]
  E2E --> SEC
  CAN --> E2E
  SEC --> RTE
  RTE --> PEDREQ
  RTE --> FORCE
  RTE --> SWITCH
  PEDREQ -- "Validated decel request" --> FORCE
  PEDREQ -- "Pedal plausibility status" --> SWITCH
  FORCE -- "Achieved clamp and deviation" --> SWITCH
  SWITCH -- "Enable inhibit and safe-state gate" --> FORCE
  FORCE --> DRV
  SENS --> FORCE
  SENS --> PEDREQ
  PEDREQ --> DEM
  FORCE --> DEM
  SWITCH --> DEM
  E2E --> DEM
  DEM --> RTE
  DRV -- "Current and position feedback" --> FORCE
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-CH-BBW-PEDREQ` | Dual-channel pedal demand plausibility, feel emulation, driver/ADS request arbitration | ASIL D | 5 ms | `R_PedAcq`, `R_PedPlaus`, `R_FeelTorque`, `R_DemandArb` |
| `SWC-CH-BBW-FORCE` | Per-corner clamp-force/pressure closed loop, regen-blend subtraction, ABS/ESC modulation | ASIL D | 5 ms | `R_ClampRef`, `R_ClampCtrl`, `R_ActMonitor`, `R_ThermalDerate` |
| `SWC-CH-BBW-SWITCH` | Health supervision, fail-silent primary, `BBW-RED` handover, ETBS warning ladder, `SAFE_STOP` | ASIL D (switching excluded from decomposition [R4]) | 10 ms | `R_HealthMon`, `R_Handover`, `R_WarningLadder`, `R_SafeStop` |
| `SWC-CH-BBW-E2E` | E2E P05/P04 check/protect, SecOC freshness verification, timeout and E2E status aggregation | ASIL D | 5 ms / event | `R_E2ECheck`, `R_E2EProtect`, `R_SecOCVerdict` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-BBW-PEDREQ` — Driver Request & Pedal Feel Emulation

**Block architecture.** Dual pedal channels (`CH_PED_Demand_a`, `CH_PED_Demand_b` in m/s², E2E P05 [R5]) enter `R_PedAcq`; `R_PedPlaus` applies divergence and stuck-sensor checks *(illustrative 10 % / 30 ms hysteresis per `ALG-CH-003`)*; `R_FeelTorque` drives the pedal simulator motor/spring model; `R_DemandArb` merges the validated driver demand with stability-limited `CH_VDC_FrictionCmd` and gates ADS/AEB requests through the authority arbiter.

```mermaid
flowchart TD
  A["CH_PED_Demand_a and b E2E P05"] --> B["R_PedAcq debounce and range check"]
  C["Pedal travel and force analogue"] --> B
  B --> D["R_PedPlaus dual-channel divergence and stuck detection"]
  D --> E{"Plausible within 10 percent for 30 ms illustrative"}
  E -- "Yes" --> F["R_FeelTorque simulator force law"]
  E -- "No" --> G["Fail-silent demand and Dem C1A01"]
  F --> H["R_DemandArb min driver and VDC envelope"]
  I["CH_VDC_FrictionCmd E2E P04"] --> H
  J["CA_AEB_DecelReq via VDC SecOC"] --> H
  H --> K["CH_BBW_DecelReq to FORCE"]
  K --> L["CH_BBW_PedStatus to SWITCH"]
```

**Decision flowchart (plausibility and arbitration).**

```mermaid
flowchart TD
  S["Start 5 ms task"] --> T{"E2E P05 status OK or OKSOMELOST"}
  T -- "No" --> U["E2E error and Dem U0121"]
  T -- "Yes" --> V{"Channel a minus b within 10 percent illustrative"}
  V -- "No" --> W{"Divergence persists over 30 ms illustrative"}
  W -- "No" --> X["Debounce hold last valid demand"]
  W -- "Yes" --> Y["Demand invalid and C1A01"]
  V -- "Yes" --> Z{"Sensor stuck or out of range"}
  Z -- "Yes" --> Y
  Z -- "No" --> AA["Mean of a and b with rate limit"]
  AA --> AB{"ADS request authenticated and VDC granted"}
  AB -- "Yes" --> AC["Take maximum of driver and ADS bounded by VDC envelope"]
  AB -- "No" --> AD["Driver demand only"]
  AC --> AE["Publish CH_BBW_DecelReq"]
  AD --> AE
  U --> AF["Fail-silent demand zero"]
  Y --> AF
```

**Interaction sequence diagram.**

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant PED as ECU-CH-PED
  participant E2E as SWC-CH-BBW-E2E
  participant REQ as SWC-CH-BBW-PEDREQ
  participant FRC as SWC-CH-BBW-FORCE
  participant DEM as Dem
  DRV->>PED: Pedal travel and force
  PED->>E2E: CH_PED_Demand_a and b with E2E P05
  E2E->>REQ: Verified dual demand and status
  REQ->>REQ: Plausibility and feel emulation
  REQ->>FRC: CH_BBW_DecelReq with ARB state
  Note over REQ,DEM: Inject single-channel stuck demand fault
  REQ->>DEM: Report C1A01 divergence confirmed
  REQ->>FRC: Fail-silent demand zero
  FRC-->>REQ: Achieved clamp and vehicle deceleration
  REQ-->>PED: Pedal feel torque fade on degraded mode
```

**State machine (pedal demand supervision).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "DUAL_VALID" as DUAL_VALID
  state "DEBOUNCE_HOLD" as DEBOUNCE_HOLD
  state "SINGLE_CHANNEL_DEGRADED" as SINGLE_CHANNEL_DEGRADED
  state "FAIL_SILENT" as FAIL_SILENT
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> DUAL_VALID: Both E2E P05 channels OK
  INIT --> FAIL_SILENT: Self-test or E2E failure
  DUAL_VALID --> DEBOUNCE_HOLD: Divergence within 30 ms illustrative
  DEBOUNCE_HOLD --> DUAL_VALID: Channels reconverge
  DEBOUNCE_HOLD --> FAIL_SILENT: Divergence persists
  DUAL_VALID --> SINGLE_CHANNEL_DEGRADED: One channel lost and variance confirmed
  SINGLE_CHANNEL_DEGRADED --> DUAL_VALID: Both channels healthy again
  SINGLE_CHANNEL_DEGRADED --> FAIL_SILENT: Secondary loss
  FAIL_SILENT --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_PED_Demand_a`, `CH_PED_Demand_b` | m/s²; E2E P05 CRC-16 + 8-bit counter + Data ID [R5] | 5 ms |
| IN | Pedal travel, pedal force, simulator motor current | mm, N, A; dual ADC with independent reference | 5 ms |
| IN | `CH_VDC_FrictionCmd`, `CA_AEB_DecelReq` | m/s²; E2E P04 + SecOC [R5][R6] | 5 / 10 ms |
| OUT | `CH_BBW_DecelReq` (to `FORCE`), `CH_BBW_PedStatus` (to `SWITCH`) | m/s² + enum; internal RTE with E2E on external mirror | 5 ms |
| Calibration | `PedDivergencePct` 10 % *(illustrative)*, `PedDebounceMs` 30 ms *(illustrative)*, `FeelSpringK`, `FeelDamping`, `FeelFadeRate` *(illustrative)* | Signed `NvM` DIDs via `0x2E` under `0x27`/`0x29` | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Pedal channel divergence / stuck | Dual-channel comparison + rate-of-change | Fail-silent demand, fade feel torque, `BBW-RED` handover | `C1A01` *(illustrative)*, `0x19 0x02`, freeze-frame via `0x22` |
| E2E P05 CRC / counter / timeout | `E2E_P05Check` status `ERROR`, `WRONGSEQUENCE`, `NONEWDATA` [R5] | Ignore frame, count consecutive errors, inhibit demand after threshold | `U0121` (canonical), `0x19 0x04` |
| Simulator actuator short / open | Current vs commanded feel torque | Disable feel motor; mechanical pedal stop retained | `C1A02` *(illustrative)*, `0x31` routine self-test |

### 5.2 `SWC-CH-BBW-FORCE` — Clamp Force / Pressure Control

**Block architecture.** `R_ClampRef` converts `CH_BBW_DecelReq` (m/s²) minus regenerative share into per-corner clamp reference (kN), scaled by variant mass/load and friction estimate. `R_ClampCtrl` executes feedforward + bounded PI closed-loop with position/pressure/clamp-load feedback; `R_ActMonitor` checks achieved-vs-commanded deviation, transverse asymmetry > 25 % of higher value for decelerations >= 2 m/s² [R2], motor stall and supply undervoltage; `R_ThermalDerate` applies the calibrated junction-temperature clamp ceiling.

```mermaid
flowchart TD
  A["CH_BBW_DecelReq and CH_VDC_RegenShare"] --> B["R_ClampRef per-corner force allocation"]
  C["Variant mass and friction estimate"] --> B
  B --> D["R_ThermalDerate clamp ceiling"]
  D --> E["R_ClampCtrl feedforward plus bounded PI"]
  F["Pressure position and clamp sensors"] --> E
  G["Motor current feedback"] --> E
  E --> H["Dual-inverted actuator enable and H-bridge command"]
  H --> I["Four wheel-corner brakes"]
  I --> J["R_ActMonitor deviation asymmetry stall checks"]
  J --> K["CH_BBW_ClampAct and CH_BBW_ActState"]
  J --> L["Dem events and SWITCH health flags"]
```

**Decision flowchart (control and deviation handling).**

```mermaid
flowchart TD
  A["5 ms clamp cycle"] --> B{"SWITCH enable gate active"}
  B -- "No" --> C["Dual-inverted enable off and zero torque"]
  B -- "Yes" --> D{"Supply and thermal within bounds"}
  D -- "No" --> E["Thermal or UV derate of clamp ceiling"]
  D -- "Yes" --> F["Compute clamp reference minus regen share"]
  E --> F
  F --> G{"Achieved minus reference within tolerance"}
  G -- "Yes" --> H["Continue closed-loop regulation"]
  G -- "No" --> I{"Deviation beyond fault threshold or 25 percent asymmetry"}
  I -- "No" --> J["Increase closed-loop gain within stability limit"]
  I -- "Yes" --> K["Latch clamp deviation Dem C1A00"]
  K --> L["Fail-silent primary and notify SWITCH"]
```

**Interaction sequence diagram.**

```mermaid
sequenceDiagram
  participant VDC as ECU-CH-VDC
  participant REQ as SWC-CH-BBW-PEDREQ
  participant FRC as SWC-CH-BBW-FORCE
  participant DRV as Power stage and actuators
  participant SW as SWC-CH-BBW-SWITCH
  participant DEM as Dem
  VDC->>REQ: Friction allocation and regen share E2E P04
  REQ->>FRC: CH_BBW_DecelReq 5 ms
  FRC->>DRV: Dual-inverted enable and four-corner current commands
  DRV-->>FRC: Pressure position current and clamp feedback
  FRC-->>VDC: CH_BBW_ClampAct within 120 to 200 ms illustrative
  Note over FRC,DEM: Inject one-corner actuator stall fault
  FRC->>DEM: Report C1A00 clamp deviation
  FRC->>SW: Primary actuator health NOT_OK
  SW->>DRV: Primary enable off via independent safety path
```

Wait — avoid non-ASCII in Mermaid label (`断`). I'll fix that in the final write/edit: use `Primary enable off via independent safety path`. Let me continue drafting and then correct.

**State machine (clamp actuator control).**

```mermaid
stateDiagram-v2
  state "RELEASED" as RELEASED
  state "PRECHARGE" as PRECHARGE
  state "REGULATING" as REGULATING
  state "ABS_SCAN" as ABS_SCAN
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "FAIL_SILENT" as FAIL_SILENT
  state "SERVICE" as SERVICE
  [*] --> RELEASED
  RELEASED --> PRECHARGE: Enable gate and decel demand above zero
  PRECHARGE --> REGULATING: Pressure and position within window
  REGULATING --> ABS_SCAN: Wheel slip or ESC request from VDC
  ABS_SCAN --> REGULATING: Slip cleared
  REGULATING --> THERMAL_DERATED: Junction above 105 C assumption
  THERMAL_DERATED --> REGULATING: Temperature recovered
  REGULATING --> RELEASED: Demand zero and standstill release
  REGULATING --> FAIL_SILENT: Clamp deviation or asymmetry confirmed
  THERMAL_DERATED --> FAIL_SILENT: Supply undervoltage
  FAIL_SILENT --> SERVICE: Fault stored and tester clear
  SERVICE --> RELEASED: IG_ON after repair
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_DecelReq`, `CH_VDC_RegenShare`, `CH_VDC_ABSMod` | m/s², fraction, per-wheel mask; E2E P04 [R5] | 5 ms |
| IN | Pressure, spindle position, motor current, clamp-load sensor *(if equipped)*, junction temperature | kPa, mm, A, kN, °C; redundant ADC | 5 ms |
| OUT | `CH_BBW_ClampAct` (per corner), `CH_BBW_ActState`, PWM + dual-inverted enable | kN, enum, digital | 5 ms |
| Calibration | `FeedforwardMassScale`, `PI_Kp`, `PI_Ki`, `ClampTolKpct` *(illustrative)*, `AsymThresholdPct` 25 % [R2], `DerateStartC` +105 °C *(assumption)* | `NvM` DIDs, variant-dependent | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Clamp force deviation / actuator stall | Achieved vs reference beyond calibrated window | Fail-silent, `BBW-RED` handover | `C1A00` (canonical), `0x19 0x02` |
| Thermal over-limit / overcurrent | Junction model + phase-current monitor | Graduated derate, then inhibit | `C1A04` *(illustrative)*, `0x22` DID live data |
| Transverse asymmetry > 25 % *(normative)* [R2] | Left/right clamp comparison above 2 m/s² | Fault latch and stability warning | `C1A05` *(illustrative)*, `0x19 0x02` |

### 5.3 `SWC-CH-BBW-SWITCH` — Redundancy & Minimum-Risk Brake Fallback

**Block architecture.** `R_HealthMon` aggregates E2E verdicts, `FORCE` deviation, supply/energy-reserve state and watchdog status; `R_Handover` drives fail-silent primary and confirms `BBW-RED` takeover over the independent CAN FD channel; `R_WarningLadder` implements the UN R13-H 02 red → acoustic ≤ 60 s → emergency function to ≤ 20 km/h within 60 s sequence [R1][R2]; `R_SafeStop` issues `SAFE_STOP` + `EPB` hold and, for ADS variants, reports MRM termination [R3].

```mermaid
flowchart TD
  A["Health inputs from PEDREQ FORCE E2E and WdgM"] --> B["R_HealthMon fault aggregation"]
  C["Supply voltage and ETBS reserve estimate"] --> B
  B --> D{"Primary recoverable"}
  D -- "Yes" --> E["Continue primary with degraded envelope"]
  D -- "No" --> F["Assert primary fail-silent"]
  F --> G["R_Handover request to ECU-CH-BBW-RED"]
  G --> H{"Backup confirmed within handover window assumption"}
  H -- "Yes" --> I["Backup braking active and monitor decel"]
  H -- "No" --> J["R_WarningLadder red and acoustic"]
  J --> K["Emergency function to standstill and EPB hold"]
  C --> L{"Reserve below red threshold R13-H 02"}
  L -- "Yes" --> J
  I --> M["R_SafeStop at standstill"]
  K --> M
  M --> N["ADS MRM terminated hazard lights and no drive-away R157"]
```

**Decision flowchart (handover and minimum-risk path).**

```mermaid
flowchart TD
  A["10 ms supervision cycle"] --> B{"Primary supply lockstep and E2E OK"}
  B -- "Yes" --> C{"Clamp deviation within threshold"}
  C -- "Yes" --> D["NORMAL_PRIMARY"]
  C -- "No" --> E{"Deviation recoverable within FTTI 20 ms illustrative"}
  E -- "Yes" --> D
  E -- "No" --> F["Primary fail-silent and C1A00"]
  B -- "No" --> F
  F --> G{"BBW-RED heartbeat and takeover confirmed"}
  G -- "Yes" --> H["BACKUP_BRAKING_ACTIVE"]
  G -- "No" --> I{"ETBS reserve above warning threshold"}
  I -- "Yes" --> I2["Repeat takeover request and red warning"]
  I -- "No" --> J["Acoustic within 60 s and emergency function to 20 km/h within 60 s"]
  H --> K{"Standstill reached"}
  J --> K
  K --> L["SAFE_STOP with EPB hold and drive-away inhibit"]
```

**Interaction sequence diagram (fault injection and recovery).**

```mermaid
sequenceDiagram
  participant PED as ECU-CH-PED
  participant BBW as ECU-CH-BBW
  participant SW as SWC-CH-BBW-SWITCH
  participant RED as ECU-CH-BBW-RED
  participant VDC as ECU-CH-VDC
  participant DEM as Dem and EDR
  PED->>BBW: Redundant demand with E2E P05
  BBW->>VDC: Achieved clamp and actuator health
  Note over BBW,SW: Inject primary supply loss and lockstep fault
  SW->>BBW: Dual-inverted enable off and fail-silent
  BBW-->>DEM: Report C1A00 and freeze frame
  SW->>RED: Independent handover request on backup CAN FD
  RED-->>SW: Takeover confirmed and backup clamp active
  VDC->>RED: MRM deceleration request capped at 4.0 m/s2 R157
  RED-->>VDC: Achieved deceleration to standstill
  SW->>DEM: Warning ladder red then acoustic then EPB hold
  Note over SW,RED: Drive-away inhibited until service reset R157
```

**State machine (supervision and minimum-risk states).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PRIMARY_ACTIVE" as PRIMARY_ACTIVE
  state "PRIMARY_DEGRADED" as PRIMARY_DEGRADED
  state "BACKUP_ACTIVE" as BACKUP_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "SAFE_STOP_EPB" as SAFE_STOP_EPB
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> INIT
  INIT --> PRIMARY_ACTIVE: Lockstep supply and E2E healthy
  INIT --> LOW_ENERGY_EMERGENCY: Reserve at warning threshold
  PRIMARY_ACTIVE --> PRIMARY_DEGRADED: Single recoverable fault
  PRIMARY_DEGRADED --> PRIMARY_ACTIVE: Fault cleared
  PRIMARY_ACTIVE --> BACKUP_ACTIVE: Primary fail-silent and RED confirmed
  PRIMARY_DEGRADED --> BACKUP_ACTIVE: Fault escalates
  PRIMARY_ACTIVE --> LOW_ENERGY_EMERGENCY: ETBS reserve below red threshold
  BACKUP_ACTIVE --> LOW_ENERGY_EMERGENCY: Backup reserve depleted
  BACKUP_ACTIVE --> SAFE_STOP_EPB: Standstill and EPB hold
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: Reduced to 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive-away
  SERVICE_LOCKOUT --> INIT: Repair and UDS 0x14 clear
```

**Inputs / outputs, scheduling, calibration.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_ActState`, `CH_BBW_PedStatus`, E2E status vector, `WdgM` alive, supply voltage, reserve SOC | enum, bool, V, %; internal + E2E P05 on backup link | 10 ms |
| OUT | `CH_BBW_EnableGate`, `CH_BBW_HandoverReq`, `CH_BBW_WarnLamp`, `CH_BBW_AcousticReq`, `CH_BBW_MRMState` | bool / enum; E2E P05 + SecOC on external bus | 10 ms / event |
| Calibration | `HandoverTimeoutMs` *(assumption)*, `RedWarningSocPct` *(assumption)*, `AcousticDelayS` 60 [R2], `EmergencySpeedKmh` 20 [R2], `MrmDecelCap` 4.0 m/s² [R3] | `NvM` DIDs via `0x2E` under authentication | At `LV_INIT` / service |

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Reaction | DTC / UDS |
|---|---|---|---|
| Primary fail-silent / loss of braking | Lockstep, watchdog, supply or clamp deviation | Handover to `BBW-RED`, then emergency function | `C1A00` (canonical), `0x19 0x02`, EDR snapshot |
| Loss of communication with backup path | E2E P05 timeout + SecOC freshness fail | Escalate to `SAFE_STOP` / `EPB` hold | `U0121` (canonical), `0x19 0x04` |
| ETBS reserve below warning threshold | Energy-reserve estimator vs calibrated threshold [R2] | Red lamp, acoustic <= 60 s, emergency speed <= 20 km/h within 60 s | `C1A06` *(illustrative)*, `0x22` DID, `0x31` reserve test |

### 5.4 `SWC-CH-BBW-E2E` — Communication Protection Guard

Fourth SWC from the canonical allocation, ensuring no unauthenticated or corrupted safety command reaches `PEDREQ`, `FORCE` or `SWITCH`. Implements `E2E_P05Check`/`E2E_P05Protect` (CRC-16 0x1021, 8-bit counter, 16-bit Data ID, 3-byte header) for pedal and backup PDUs and `E2E_P04Check` (CRC-32P4 0xF4ACFB13, 16-bit counter, 32-bit Data ID, 12-byte header) for ADS/VDC PDUs [R5]; SecOC verifies MAC and freshness over `DataToAuthenticator` = 16-bit `SecOCDataId` | Authentic I-PDU | Freshness Value in big-endian order [R6].

```mermaid
flowchart TD
  RX["Incoming CAN FD safety PDU"] --> P05{"Profile 5 PDU"}
  P05 -- "Yes" --> C5["E2E_P05Check CRC16 counter DataID"]
  P05 -- "No" --> C4["E2E_P04Check CRC32P4 counter DataID"]
  C5 --> SC{"SecOC MAC and freshness valid"}
  C4 --> SC
  SC -- "No" --> REJ["Drop PDU set E2E status Dem U0121 and security event"]
  SC -- "Yes" --> RTE["RTE protected port to consumer SWC"]
  TX["Outgoing CH_BBW_ClampAct and status"] --> PR["E2E Protect and SecOC sign"]
  PR --> BUS["CAN FD safety bus"]
```

**Failure modes and DTC / UDS:** CRC/counter error or message repetition → `E2E_P05STATUS_ERROR` / `REPEATED` / `WRONGSEQUENCE` [R5], ignore PDU, `U0121`; MAC or freshness failure → drop + security event log (`REQ-BBW-SEC-003`), UDS `0x19 0x30` security DTC record *(illustrative)*.

---

## 6. Timing View (End-to-End Brake Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Pedal acquisition + E2E P05 check | 2 ms | `PEDREQ`, `E2E` | `E2E_P05Check` + `WdgM` alive |
| Plausibility + arbitration | 2 ms | `PEDREQ` | Dual-channel divergence debounce |
| Clamp reference + closed loop | 3 ms | `FORCE` | Dual-inverted enable, deviation monitor |
| Power-stage response + pressure build | 120–200 ms *(assumption / sourced range [R1]/web evidence)* | Actuator hardware | Achieved-force feedback, `C1A00` |
| Supervision + handover decision | 10 ms cycle *(illustrative)* | `SWITCH` | Independent `BBW-RED` heartbeat |

Total electronic FTTI budget 20 ms *(illustrative)*; actuator mechanical response is outside the electronic FTTI and bounded by the UN R13-H response <= 0.6 s worst axle [R1]. ISO 26262-4:2018 6.4.2 NOTE 3 explicitly cites a brake-by-wire application whose safety mechanism depends on the power supply for specifying the emergency operation tolerance time interval [R4].

---

## Reality Cross-Check

1. **Production-readiness of BBW.** Brake-by-wire is production-real but **not** a single uniform architecture. Series-production M1 vehicles use dual independent electro-hydraulic actuators (electromechanical booster plus stability-control hydraulic unit), integrated power-brake modules with a redundant brake unit, or hydraulic-fallback BBW that preserves driver braking on total electrical loss; dry electromechanical braking (EMB) with centre control units and wheel-corner actuators remains a lower-volume / emerging implementation. The 153-ID catalogue's `ECU-CH-BBW` + `ECU-CH-BBW-RED` pair is therefore a **functional superset**, not a literal production bill of materials [R1][R2]. Type approval of electrical-transmission braking is now matured: UN R13-H 02 series (in force 12 June 2025; consolidated EU 2026/502) defines electrical storage device performance and the 8+1 actuation reserve test, electrical supply capacity over 20 actuations, red/acoustic warning ladder and emergency function [R1][R2].
2. **Catalogue gap G2 / G3 (redundancy under-specified).** A second ASIL-D ECU with an independent battery feed is insufficient by itself; type approval requires monitored electrical energy reserves, tested 8+1 applications, warning ladder and low-energy emergency deceleration [R2]. `SWC-CH-BBW-SWITCH` closes the functional gap, but reserve sizing, warning thresholds and `BBW-RED` switchover time remain *(assumption)* pending OEM type-approval calibration.
3. **ASIL decomposition is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only with DFA-proven independence; homogeneous redundancy does not justify ASIL reduction, safety goals are never decomposed, and integration activities stay at original ASIL D [R4]. Until DFA closes, both `ECU-CH-BBW` and `ECU-CH-BBW-RED` inherit full ASIL D.
4. **FTTI blanket value not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be derived per hazard from OEM HARA and HIL measurement; the mechanical pressure-build budget (120–200 ms) dominates real stopping distance and is bounded by the 0.6 s regulatory response [R1].
5. **ADS coupling.** UN R157 requires immediate transition demand and may start MRM immediately on severe vehicle failure, caps MRM deceleration aim at <= 4.0 m/s², requires hazard lights within 5 s at standstill and permits reactivation only after a new engine start/run cycle [R3]. These are mapped into `REQ-BBW-FUN-004` and `SWC-CH-BBW-SWITCH`.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS reserve capacity and energy estimator thresholds; per-E2E PDU Data ID assignments and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; pedal divergence/debounce thresholds; clamp tolerance and asymmetry hysteresis; thermal derate curve; 12 V rail sizing; SOTIF triggering-condition catalogue for low-friction and false-positive AEB [R7].

---
`ECU-CH-BBW` redundancy and fallback architecture is anchored in `G2-007`, `G2-014`, `G4-010` and `W7-004` on brake-by-wire fault tolerance, actuator coordination and ASIL-D evidence.

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments, EU 2026/502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26. Clause 5.2.4.5 (8+1 actuations after a single transmission failure), Annex 4 Part B (electrical storage device test: 8.0 s full actuations, >= 5.0 s intervals, <= 8.0 m/s² demand, ninth secondary braking), electrical supply 20 actuations, warning ladder and emergency function.
- [R2] [UNECE — UN R13-H Revision 4 Amendment 6 (E/ECE/324/Rev.2/Add.12H/Rev.4/Amend.6)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26. Electrical transmission braking storage and 25 % transverse pressure/demand asymmetry threshold; secondary braking >= 2.44 m/s² (see also [EUR-Lex 2023/401](https://eur-lex.europa.eu/eli/reg/2023/401/oj/eng), accessed 2026-12-26).
- [R3] [UNECE — UN Regulation No. 157 Revision 1, 01 series of amendments (ALKS)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26. Clauses 2.7, 5.3, 5.4, 5.5: MRM definition, emergency manoeuvre > 5.0 m/s², MRM aim <= 4.0 m/s², immediate MRM on severe failure, 4.0 m/s² lane-change deceleration cap, standstill/hazard lights and reactivation constraints.
- [R4] [ISO/IEC — ISO 26262-9:2018 preview (ASIL-oriented and ASIL-decomposition safety analyses)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26. Clauses 5.2, 5.4.3, 5.4.9 Table 1, 5.4.12, 7: permitted ASIL D decompositions, sufficient independence, DFA, integration at original ASIL; ISO 26262-4:2018 6.4.2 NOTE 3 brake-by-wire supply-dependent emergency operation tolerance time interval.
- [R5] [AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26. E2E Profile 5 (CRC-16, 8-bit counter, 16-bit Data ID, `MaxDeltaCounter`, status enum) and Profile 4 (CRC-32P4 0xF4ACFB13, 16-bit counter, 32-bit Data ID).
- [R6] [AUTOSAR FO R24-11 — Specification of Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) and [AUTOSAR CP R24-11 — SWS SecureOnboardCommunication](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26. 16-bit `SecOCDataId`, `DataToAuthenticator` concatenation and big-endian encoding, authenticator truncation and freshness value handling.
- [R7] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26. Functional insufficiencies without E/E malfunction, triggering conditions and residual-risk argument for ADS/AEB deceleration requests.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

