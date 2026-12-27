# ECU-CH-CDC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

# ECU-CH-CDC — Continuous Damping Control ECU Deep Dossier

**Canonical ID:** `ECU-CH-CDC` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `ZCU-RL` (front/rear axle regional controller, mixed-ASIL partition) · **Placement:** `EDGE-LOCAL` · **Safety target:** ASIL B *(illustrative; HARA re-assessment required under gap G6)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** ISO 26262:2018 Parts 4/5/6/9, ISO 21448:2022, UN R10, UN R79 (2025/3, chassis failure envelope), AUTOSAR CP R24-11 E2E / LIN, ISO 14229-1:2026, ISO/SAE 21434:2021, LV 124 / ISO 16750  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CDC` regulates four semi-active continuous damping valves (one per corner) to modulate suspension force in real time. `SWC-CH-CDC-SKY` computes skyhook/groundhook current references from body acceleration, wheel/body relative velocity and driver mode; `SWC-CH-CDC-VALVE` converts references into current-limited PWM drive for proportional damping valves with live current feedback; `SWC-CH-CDC-DIAG` supervises valve open/short, piston-velocity sensor plausibility and UDS characterisation; `SWC-CH-CDC-FFI` maintains the MPU-backed ASIL-B partition boundary on `ZCU-RL` against co-resident QM body and lighting software [R4][R5].

Semi-active dampers cannot inject net energy: the **passive-safe state** is achieved by driving valves to a bounded passive damping current or holding the last known-safe current with a fail-safe watchdog path, never by losing damping altogether through an open-circuit driver without detection. Every current reference is bounded by a conservative damper-characteristic map and a rate limiter; `ECU-CH-VDC` retains yaw/roll authority and can cancel comfort/dynamics damping interventions. Production active chassis is organised around a central Electronic Chassis Platform coordinator plus axle-local 48 V actuator controllers with a 5 ms command cadence and 12 V Terminal 30 logic / 48 V Terminal 40 power [R10]; `ECU-CH-CDC` is a functional allocation within that platform, not necessarily a standalone box [R3].

Canonical SWCs from the D2 derivation: `SWC-CH-CDC-SKY`, `SWC-CH-CDC-VALVE`, `SWC-CH-CDC-DIAG`. This dossier derives those three plus `SWC-CH-CDC-FFI` to make zonal coexistence evidence explicit.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CDC` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **Not primary.** Damping is ASIL B *(illustrative)* and semi-active; no direct ASIL-D closed loop on `ZCU-RL` | Primary brake/steer loops stay in `SAFETY-ISLAND` [R1] |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching | **PASS — decisive.** Four proportional-valve current drivers, body/wheel accel acquisition and local LIN actuator links are regional I/O on `ZCU-RL` | Axle-local actuator electronics with 12 V/48 V supply partition [R10] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` and `ECU-CH-ARS`/`ECU-CH-ASUS` provide stability and roll coordination; `ECU-SY-OTA` owns update orchestration | No `HPC` dependency in damper current loop |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with FFI evidence.** Hardware-isolated ASIL-B partition on `ZCU-RL`; QM zonal tasks cannot overwrite valve PWM registers | Without MPU/WCET/DMA/linker evidence, partition inherits highest ASIL [R4][R5] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified skyhook/groundhook or valve-characterisation algorithm may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification [R1] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-RL`, regional controller with isolated damping partition | Catalogue §3, `G2` |
| SoC class | S32K3-class automotive MCU with MPU, HSM, watchdog and high-resolution PWM timers *(illustrative selection)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6]; stack selection |
| External interfaces | CAN FD bus to `ECU-CH-VDC` and `ECU-CH-ASUS`/`ECU-CH-ARS` (E2E P05 + SecOC); LIN or CAN FD local valve/axle links; body acceleration and piston-velocity sensors; four proportional valve current drivers; 12 V Terminal 30 logic and 48 V Terminal 40 power where 48 V active chassis is fitted [R10] | Catalogue §3; [R10] |
| Supply voltage | 9–16 V nominal 12 V Terminal 30 logic; optional 48 V Terminal 40 actuator supply for 48 V chassis variants [R10]; undervoltage/overvoltage monitored per rail | [R10] (production pattern); numeric limits *(assumption)* |
| Damper current envelope | `0–2.0 A` per proportional valve *(illustrative)* with `+/-0.05 A` regulation error *(assumption)*; 5 ms chassis command cadence [R10] | Current envelope *(illustrative/assumption)*; 5 ms [R10] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; valve coil thermal model bounds continuous duty | *(assumption)* — pending damper rig calibration |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump and ISO 7637-2 transients, LV 124 mechanical/thermal stress; no unintended damping step during conducted transient test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | 20 ms *(illustrative)* from loss of authority to passive damping; UN R79 Annex 4 ASE failure test envelope applies to chassis active systems [R2] | 20 ms *(illustrative)*; [R2] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full skyhook/groundhook with comfort, normal and dynamics modes plus VDC roll/yaw coordination | 5 ms command cadence [R10]; high damper current ceiling; `CH_CDC_Mode` from driver and `ECU-CH-VDC` |
| `VAR-PSUV-001` (PSUV) | Higher sprung mass and load-dependent compression/rebound map | Load-scaled damper characteristic DID; passive-safe current unchanged |
| `VAR-CVAN-001` (CVAN) | Passive or limited semi-active damping | `CdcEnable` feature bit cleared; `SWC-CH-CDC-VALVE` holds calibrated passive current and reports `C1C02` *(illustrative)* on nonzero command |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch sets `C1C03` *(illustrative)* and forces passive current.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CDC-001` | Skyhook body-motion damping | Road excitation / driver mode | Four valve currents track skyhook/groundhook reference within calibrated characteristic map | `REQ-CDC-FUN-001`, `REQ-CDC-PERF-002` |
| `UC-CH-CDC-002` | Stability-coordinated damping | `ECU-CH-VDC` / `ECU-CH-ARS` | Roll/pitch damping command applied inside `CH_CDC_CurrentLim` envelope without conflicting with ESC | `REQ-CDC-FUN-002`, `REQ-CDC-IF-002` |
| `UC-CH-CDC-003` | Valve open/short or sensor implausibility | Coil fault / piston-velocity sensor fault | Passive damping current or last known-safe current held, `C1C00` and driver warning | `REQ-CDC-SAF-001`, `REQ-CDC-DIA-002` |
| `UC-CH-CDC-004` | ZCU FFI violation or E2E loss | QM co-resident task / bus fault | ASIL-B guard blocks PWM writes, `ECU-CH-VDC` cancels damping coordination | `REQ-CDC-SAF-002`, `REQ-CDC-IF-001` |
| `UC-CH-CDC-005` | Thermal derate and cold soak | High duty cycle / -40 °C start | Graduated current ceiling; passive hold outside thermal envelope | `REQ-CDC-ENV-003` |
| `UC-CH-CDC-006` | Workshop valve characterisation and authenticated update | Tester / OTA orchestrator | UDS `0x31` valve learn under `0x27`/`0x29`; signed calibration with rollback | `REQ-CDC-DIA-001`, `REQ-CDC-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Reference tags `[R1]`–`[R10]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CDC-FUN-001` | Functional | Compute per-corner skyhook/groundhook valve current references from body acceleration, suspension deflection and driver mode within the calibrated damper characteristic | ASIL B *(illustrative)* / P1 | `UC-CH-CDC-001`; `REQ-CH-FUN-007` | HIL body-motion sweep + ATP | 001 |
| `REQ-CDC-FUN-002` | Functional | Apply `ECU-CH-VDC`/`ECU-CH-ARS` stability damping coordination bounded by `CH_CDC_CurrentLim` without opposing ESC yaw/roll authority | ASIL B *(illustrative)* / P1 | `UC-CH-CDC-002`; `REQ-CH-IF-004` | HIL stability scenario campaign | 002 |
| `REQ-CDC-FUN-003` | Functional | On confirmed valve, sensor or supervision fault, transition to calibrated passive damping current within FTTI and latch warning | ASIL B *(illustrative)* / P0 | `REQ-CH-FUN-007`; [R2] | Fault injection + STP | 003, 004 |
| `REQ-CDC-PERF-001` | Performance / timing | FTTI 20 ms *(illustrative)* from loss of authority to passive damping; chassis command cycle 5 ms [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-002`; [R10] | HIL WCET + timing trace | 001–004 |
| `REQ-CDC-PERF-002` | Performance / timing | Valve current tracking error within `+/-0.05 A` *(assumption)*; valve response within 20 ms *(assumption)*; current slew limited to prevent damping step disturbance | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-003`; *(assumption)* | Damper rig + ITP | 001, 003 |
| `REQ-CDC-PERF-003` | Performance / timing | Chassis active-element failure behaviour under UN R79 Annex 4 ASE envelope: no sudden significant change in vehicle behaviour [R2] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-004`; [R2] | Vehicle acceptance ATP | 001–003 |
| `REQ-CDC-SAF-001` | Safety (ISO 26262) | Detect proportional-valve open/short, current-regulator saturation, piston-velocity sensor implausibility and body-accel stuck faults; passive damping within FTTI [R1] | ASIL B *(illustrative)* / P0 | `SF-CH-004`; [R1] | FMEA/FTA + STP fault injection | 003 |
| `REQ-CDC-SAF-002` | Safety (ISO 26262) | Enforce MPU-backed freedom from interference between ASIL-B damping partition and QM zonal software; without FFI evidence the partition inherits highest ASIL [R4][R5] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-005`; [R4][R5] | Linker/MPU audit + FFI integration test | 004 |
| `REQ-CDC-SAF-003` | Safety (ISO 26262 / SOTIF) | Bound functional insufficiency without E/E fault (damper characteristic drift, split-mu body-accel bias) by current envelope and triggering-condition log [R8] | ASIL B *(illustrative)* / P1 | `REQ-CH-SAF-004`; [R8] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CDC-SEC-001` | Security (ISO/SAE 21434) | Authenticate `CH_CDC_CurrentLim` and stability damping PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R7] | SEC / P1 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 002, 004 |
| `REQ-CDC-SEC-002` | Security (ISO/SAE 21434) | Protect valve characterisation, variant and calibration DIDs behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; gate OTA by safe state under UN R156 01 series [R11] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CDC-SEC-003` | Security (ISO/SAE 21434) | Store keys and verify MAC in HSM; log authentication failures and freshness rollback without blocking passive damping or brake/steer paths | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 004, 006 |
| `REQ-CDC-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP via diagnostics gateway; `0x31` valve characterisation interlocked to standstill and authenticated session | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance + interlock test | 006 |
| `REQ-CDC-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1C00` (damping valve circuit / performance fault) and `U0121` (lost communication with chassis control module) *(canonical D2 family)* with freeze-frame DID snapshot | ASIL B *(illustrative)* / P1 | `C1C00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003, 004 |
| `REQ-CDC-DIA-003` | Diagnostics (ISO 14229) | Expose per-corner `CH_CDC_ValveCurrent_1..4`, `CH_CDC_BodyAccel`, coil temperature and FFI partition state via DID; latch `C1C01` on thermal derate and `C1C03` on variant CRC mismatch *(illustrative)* | P2 | `REQ-CH-DIA-002`; *(illustrative)* | DID readback + ITP | 003, 005 |
| `REQ-CDC-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch forces passive current (`C1C03`) | ASIL B *(illustrative)* / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CDC-CFG-002` | Configuration / variant | Load variant-specific damper characteristic, passive fallback current and mode gain schedule from calibrated DIDs; no run-time variant switching while vehicle speed `> 0` | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001, 002 |
| `REQ-CDC-CFG-003` | Configuration / variant | Gate active damping authority by variant feature bit and authenticated flag; `VAR-CVAN-001` holds passive current and reports `C1C02` on nonzero command | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-003`; *(variant policy)* | Variant + security ITP | 002, 006 |
| `REQ-CDC-IF-001` | Interface | `CH_CDC_CurrentLim`, `CH_CDC_Mode` and stability damping requests use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` for 5 ms cycle [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 004 |
| `REQ-CDC-IF-002` | Interface | Publish `CH_CDC_ValveCurrent_1..4` (A), `CH_CDC_BodyAccel` (m/s²), `CH_CDC_State`, `CH_CDC_FFI_OK` to `ECU-CH-VDC`; E2E detection-only requires consumer timeout and reaction [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-004`; [R6] | Network trace + ITP | 002, 004 |
| `REQ-CDC-IF-003` | Interface | Local LIN or CAN FD link carries per-corner valve current command, actual current and coil temperature with galvanic isolation from 48 V power stage where fitted [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-IF-004`; [R10] | Bus trace + ITP | 001, 003 |
| `REQ-CDC-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended damping current step during conducted transient test | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-CDC-ENV-002` | Environmental / EMC / thermal / power | Separate 12 V Terminal 30 logic and 48 V Terminal 40 power feeds [R10]; common-cause eFuse analysis with other `ZCU-RL` functions; watchdog hardware holds passive current on logic loss | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-002`; [R10] | Supply fault injection + STP | 003, 004 |
| `REQ-CDC-ENV-003` | Environmental / EMC / thermal / power | Coil/junction thermal derate above +105 °C *(assumption)*; cold-soak to -40 °C *(assumption)*; passive current hold if thermal envelope cannot be maintained | ASIL B *(illustrative)* / P1 | `REQ-CH-ENV-003`; *(assumption)* | Thermal chamber + ATP | 005 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). `**Status**: Approved` gates every development artefact `DOM-CH-CDC-001`, `SYS1-CH-CDC-001`, `HAZ-CH-CDC-002`, `SYS2-CH-CDC-003`, `HWE-CH-CDC-004`, `SWE1-CH-CDC-005`, `SWE2-CH-CDC-006`, `SWE3-CH-CDC-007`, `SWE4-CH-CDC-008` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-CDC-001` Domain intent | Continuous damping is a bounded `ZCU-RL` semi-active chassis function under `ECU-CH-VDC` stability authority with passive-safe failure | `ATP-CH-CDC-DOM-001` | Architecture and UN R79 ASE envelope review | `DOM-CH-001`; [R2] |
| `SYS.1` | `SYS1-CH-CDC-001` System requirements | ASIL B *(illustrative)*; 20 ms *(illustrative)* FTTI; no sudden significant behaviour change on failure [R2]; passive damping safe state | `ATP-CH-CDC-SYS1-001` | Vehicle ASE acceptance and HARA review | `REQ-CH-FUN-007`, `REQ-CH-SAF-004`; [R2] |
| `HAZ` | `HAZ-CH-CDC-002` HARA and FFI | Hazards: unintended damping step, loss of damping, ZCU partition interference, common-cause 12 V/48 V supply loss | `STP-CH-CDC-HAZ-002` | HARA/FTA/FMEDA/DFA and FFI assessment sign-off | `SF-CH-004`; [R4][R5] |
| `SYS.2` | `SYS2-CH-CDC-003` System allocation and TSR | Allocate SKY/VALVE/DIAG/FFI to `ZCU-RL` isolated partition; define `CH_CDC_CurrentLim` and passive-current TSRs | `STP-CH-CDC-SYS2-003` | HIL envelope, valve fault and supply fault injection | `SYS2-CH-FUN-004`; [R2][R4] |
| `HWE` | `HWE-CH-CDC-004` Hardware requirements | S32K3-class MCU with MPU, HSM, watchdog, body/deflection ADC, four proportional-valve current drivers and 12 V/48 V isolation | `STP-CH-CDC-HWE-004` | FMEDA, pin/power fault injection, MPU/linker audit | `HWE-CH-002`; [R4][R10] |
| `SWE.1` | `SWE1-CH-CDC-005` Software requirements / SSR | E2E P05 + SecOC verdict, skyhook/groundhook envelope, current-limiter, valve fault detection, passive-current hold and DTC reporting | `ATP-CH-CDC-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `IF-CH-004` |
| `SWE.2` | `SWE2-CH-CDC-006` Software architecture | Four AUTOSAR CP SWCs, RTE/VFB ports, 5 ms runnables, Dem/Dcm/WdgM/FiM integration, MPU partition ports | `ITP-CH-CDC-SWE2-006` | RTE integration, scheduling trace, WCET, FFI and E2E test | `SWE2-CH-FUN-004`; [R6] |
| `SWE.3` | `SWE3-CH-CDC-007` Module / detailed design | Skyhook/groundhook state gains, bounded PI current loop, coil thermal model, valve open/short debounce, MISRA C:2025 contracts | `UTP-CH-CDC-SWE3-007` | Unit boundary, stuck-sensor, open/short and slew tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-CDC-008` Code-level design | Static allocation, bounded loops, explicit init, E2E verdict before PWM enable, MISRA C:2025 / CERT C | `UTP-CH-CDC-SWE4-008` | Static analysis, branch coverage on guards, WCET measurement | `SF-CH-004`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-CDC-DOM-001`, `ATP-CH-CDC-SYS1-001`, `ATP-CH-CDC-SWE1-005` | `DOM-CH-CDC-001`, `SYS1-CH-CDC-001`, `SWE1-CH-CDC-005` | **Implements**: `REQ-CDC-FUN-001`, `REQ-CDC-PERF-003`, `REQ-CDC-DIA-001` | `**Status**: Approved` on `SYS.1` and `SWE.1` | UN R79 ASE acceptance passes; `UC-CH-CDC-001..006` accepted |
| System | `STP-CH-CDC-HAZ-002`, `STP-CH-CDC-SYS2-003`, `STP-CH-CDC-HWE-004` | `HAZ-CH-CDC-002`, `SYS2-CH-CDC-003`, `HWE-CH-CDC-004` | **Implements**: `HAZ-CH-CDC-002`, `SYS2-CH-CDC-003`, `HWE-CH-CDC-004` | `**Status**: Approved` on `HWE` | FFI/MPU evidence closed; valve open/short and supply fault injection passes |
| Integration | `ITP-CH-CDC-SWE2-006` | `SWE2-CH-CDC-006` | **Implements**: `SWE1-CH-CDC-005`, `SWE2-CH-CDC-006` | `**Status**: Approved` on `SWE.2` | E2E verdict matrix, 5 ms scheduling and UDS/DoIP verified |
| Unit | `UTP-CH-CDC-SWE3-007`, `UTP-CH-CDC-SWE4-008` | `SWE3-CH-CDC-007`, `SWE4-CH-CDC-008` | **Implements**: `SWE3-CH-CDC-007`, `SWE4-CH-CDC-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; branch coverage on limiter and guard; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-CDC-001 with ATP-CH-CDC-DOM-001"]
  SYS1["SYS.1 SYS1-CH-CDC-001 with ATP-CH-CDC-SYS1-001"]
  HAZ["HAZ-CH-CDC-002 with STP-CH-CDC-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-CDC-003 with STP-CH-CDC-SYS2-003"]
  HWE["HWE HWE-CH-CDC-004 with STP-CH-CDC-HWE-004"]
  SWE1["SWE.1 SWE1-CH-CDC-005 with ATP-CH-CDC-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-CDC-006 with ITP-CH-CDC-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-CDC-007 with UTP-CH-CDC-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-CDC-008 with UTP-CH-CDC-SWE4-008"]
  TRACE["Bidirectional traceability and FFI assessment"]
  DOM --> SYS1
  SYS1 --> HAZ
  SYS1 --> SYS2
  HAZ --> SYS2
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
  VDC["ECU-CH-VDC and ECU-CH-ARS"]
  CAN["CAN FD and LIN regional bus"]
  DIA["SWC-CH-CDC-DIAG E2E P05 SecOC UDS"]
  RTE["AUTOSAR CP RTE and MPU-protected partition"]
  SKY["SWC-CH-CDC-SKY Skyhook and groundhook law"]
  VALVE["SWC-CH-CDC-VALVE Proportional valve current drivers"]
  FFI["SWC-CH-CDC-FFI Partition guard and passive hold"]
  BSP["WdgM Dem Dcm NvM FFI monitor"]
  DRV["Four proportional damper valve drivers"]
  SENS["Body accel deflection piston velocity and current sensors"]
  VDC --> CAN
  CAN --> DIA
  DIA --> RTE
  RTE --> SKY
  RTE --> FFI
  RTE --> DIA
  SKY --> VALVE
  FFI -- "Enable gate and passive current" --> VALVE
  VALVE --> DRV
  SENS --> SKY
  SENS --> VALVE
  SENS --> FFI
  VALVE -- "Achieved current and fault flags" --> FFI
  FFI --> BSP
  VALVE --> BSP
  DIA --> BSP
  BSP --> RTE
  FFI -- "CH_CDC_State and FFI_OK" --> DIA
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-CDC-SKY` | Skyhook/groundhook current computation, mode scheduling and stability coordination envelope | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_BodyEst`, `R_SkyGround`, `R_ModeSched` |
| `SWC-CH-CDC-VALVE` | Per-corner current closed loop, PWM drive, coil thermal derate and valve open/short detection | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_CurrentLoop`, `R_PwmDrive`, `R_CoilThermal`, `R_ValveMon` |
| `SWC-CH-CDC-DIAG` | E2E P05/SecOC protection, timeout handling, Dem/Dcm dispatch and UDS `0x31` valve learn interlock | ASIL B / SEC | 5 ms / event | AUTOSAR CP ASIL-B + HSM-backed SecOC; `R_E2ECheck`, `R_SecOCVerdict`, `R_UdsDispatch` |
| `SWC-CH-CDC-FFI` | MPU/WCET/DMA FFI supervision, watchdog agreement, passive-current hold and safe-state reporting | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_FfiCheck`, `R_PassiveHold`, `R_SafeStateReport` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-CDC-SKY` — Skyhook / Groundhook Law

**Architecture & responsibility.** `R_BodyEst` filters body acceleration, suspension deflection and piston-velocity sensor inputs; `R_SkyGround` computes rebound/compression damping current per corner using skyhook (body velocity) and groundhook (wheel velocity) terms; `R_ModeSched` blends driver comfort/normal/dynamics gains with `ECU-CH-VDC` stability demand, then saturates to `CH_CDC_CurrentLim`.

```mermaid
flowchart TD
  A["Body accel and deflection sensors"] --> B["R_BodyEst filtering and plausibility"]
  C["Piston velocity and wheel accel"] --> B
  D["CH_CDC_Mode and CH_CDC_CurrentLim E2E P05"] --> E["R_ModeSched gain blend"]
  B --> F["R_SkyGround per-corner current law"]
  E --> F
  F --> G{"Current within calibrated characteristic"}
  G -- "Yes" --> H["Slew-limited CH_CDC_Ref to VALVE"]
  G -- "No" --> I["Saturate to conservative bound and flag"]
  I --> H
```

**Decision flowchart (law selection and fail-safe).**

```mermaid
flowchart TD
  S["5 ms damping cycle"] --> A{"E2E P05 and SecOC valid"}
  A -- "No" --> Z["Passive current reference and Dem U0121"]
  A -- "Yes" --> B{"Sensors plausible and FFI_OK"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Stability coordination active"}
  C -- "Yes" --> D["Groundhook weighted current within VDC limit"]
  C -- "No" --> E["Driver mode skyhook weighted current"]
  D --> F["Apply current slew and passive lower bound"]
  E --> F
  F --> G["Publish CH_CDC_Ref"]
```

**Sequence diagram (sensor plausibility fault).**

```mermaid
sequenceDiagram
  participant SEN as Body and piston velocity sensors
  participant SKY as SWC-CH-CDC-SKY
  participant FFI as SWC-CH-CDC-FFI
  participant VAL as SWC-CH-CDC-VALVE
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  SEN->>SKY: Body acceleration and piston velocity
  Note over SEN,SKY: Inject stuck piston velocity sensor
  SKY->>FFI: Sensor plausibility NOT_OK
  FFI->>VAL: Passive current hold
  SKY->>DEM: Report C1C00 valve sensor implausibility illustrative
  VAL-->>VDC: CH_CDC_ValveCurrent_1..4 at passive current
```

**Interface / calibration / failure modes.** IN: `CH_CDC_Mode`, `CH_CDC_CurrentLim`, body accel, deflection, piston velocity; OUT: `CH_CDC_Ref` (A per corner). Calibration: `SkyKBody`, `GroundKWheel`, `SlewLimAS` *(illustrative)*, `PassiveCurrentA` *(assumption)*. Failure: sensor implausibility → passive hold + `C1C00` *(illustrative)*; stale VDC limit → passive hold + `U0121`.

### 5.2 `SWC-CH-CDC-VALVE` — Proportional Valve Current Drivers

**Architecture & responsibility.** `R_CurrentLoop` runs bounded PI current regulation per corner against current-sense feedback; `R_PwmDrive` generates high-frequency PWM with dual-inverted hardware enable; `R_CoilThermal` integrates coil temperature to limit continuous duty; `R_ValveMon` detects open circuit ( commanded current with near-zero feedback), short circuit (feedback saturation) and regulator saturation.

```mermaid
flowchart TD
  A["CH_CDC_Ref from SKY"] --> B["R_CurrentLoop bounded PI"]
  C["Valve current sense and coil temperature"] --> B
  C --> D["R_ValveMon open short and saturation"]
  C --> E["R_CoilThermal duty ceiling"]
  E --> B
  B --> F{"FFI enable gate active"}
  F -- "No" --> G["Passive current hardware path and zero PWM"]
  F -- "Yes" --> H["R_PwmDrive dual-inverted enable"]
  H --> I["Four proportional damping valves"]
  I --> J["CH_CDC_ValveCurrent_1..4 and Dem events"]
  D --> K["C1C00 valve fault to Dem and FFI"]
```

**State machine (valve driver modes).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "PASSIVE_HOLD" as PASSIVE_HOLD
  state "REGULATING" as REGULATING
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "LAST_SAFE_HOLD" as LAST_SAFE_HOLD
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> PASSIVE_HOLD: Current sense and supply pass
  INIT --> LAST_SAFE_HOLD: Self test fail
  PASSIVE_HOLD --> REGULATING: FFI_OK and valid reference
  REGULATING --> THERMAL_DERATED: Coil or junction above 105 C assumption
  THERMAL_DERATED --> REGULATING: Temperature recovered
  REGULATING --> PASSIVE_HOLD: Demand passive and speed low
  REGULATING --> LAST_SAFE_HOLD: Valve open short or FFI loss
  THERMAL_DERATED --> LAST_SAFE_HOLD: Regulator saturation
  LAST_SAFE_HOLD --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Failure modes / DTC / UDS:** valve open/short or current deviation → `C1C00` *(illustrative)*, passive/last-safe hold, `0x19 0x02`; coil thermal derate → `C1C01` *(illustrative)*, `0x22` live DID; variant mismatch → `C1C03` *(illustrative)*.

### 5.3 `SWC-CH-CDC-FFI` — Partition Guard and Passive Hold

**Architecture & responsibility.** `R_FfiCheck` verifies MPU region settings, linker-map isolation of valve PWM registers, DMA channel ownership and `WdgM` alive counters; `R_PassiveHold` drives the hardware passive-current fallback path when the ASIL-B partition or its supply is compromised; `R_SafeStateReport` publishes `CH_CDC_FFI_OK` and `CH_CDC_State` over E2E-protected CAN FD [R4][R5].

```mermaid
flowchart TD
  A["MPU and linker partition audit"] --> B["R_FfiCheck"]
  C["WdgM alive and supply monitors"] --> B
  D["Valve fault flags from VALVE"] --> B
  B --> E{"FFI and valve health OK"}
  E -- "Yes" --> F["CH_CDC_FFI_OK true"]
  E -- "No" --> G["R_PassiveHold hardware passive current"]
  G --> H["Dem C1C00 or C1C04 FFI violation"]
  F --> I["CH_CDC_State to DIA and VDC"]
  H --> I
```

**Sequence diagram (FFI violation).**

```mermaid
sequenceDiagram
  participant QM as QM zonal co-resident task
  participant FFI as SWC-CH-CDC-FFI
  participant VAL as SWC-CH-CDC-VALVE
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  QM->>FFI: Unauthorised PWM register access
  Note over QM,FFI: MPU trap asserts partition violation
  FFI->>FFI: R_FfiCheck sets FFI_NOT_OK
  FFI->>VAL: Dual-inverted enable off and passive current path
  FFI->>DEM: Report C1C04 FFI violation illustrative
  FFI->>VDC: CH_CDC_FFI_OK false with E2E P05
  VAL-->>VDC: CH_CDC_ValveCurrent_1..4 at passive current within 20 ms illustrative
```

**Failure modes / DTC / UDS:** MPU/WCET/DMA FFI violation → `C1C04` *(illustrative)* and lockout until authenticated `0x14` clear; watchdog timeout → hardware passive-current path; 12 V logic loss → passive damping via hardware default.

### 5.4 `SWC-CH-CDC-DIAG` — E2E, SecOC and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for `CH_CDC_CurrentLim`, `CH_CDC_Mode` and status PDUs [R6], plus SecOC MAC and freshness verification over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x31` valve characterisation is interlocked to standstill, passive current and `0x29` Authentication per ISO 14229-1:2026, with `0x27` SecurityAccess kept distinct [R11].

Failure modes: E2E CRC/counter timeout → drop PDU, `U0121`, passive current; SecOC MAC/freshness failure → drop PDU, security event `0x19 0x30` *(illustrative)* without blocking passive damping or brake/steer functions.

---

## 6. Timing View (End-to-End Damping Command)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| CAN FD reception + E2E P05/SecOC verdict | 1 ms | `DIAG` | `E2E_P05Check` + freshness value |
| Body estimation + skyhook/groundhook law | 1 ms | `SKY` | Sensor plausibility + current envelope |
| FFI and passive-hold decision | 1 ms | `FFI` | MPU trap, `WdgM` alive |
| Current PI loop + PWM update | 2 ms | `VALVE` | Open/short detect, thermal derate |
| Valve hydraulic response to passive current | `<= 20 ms` *(illustrative FTTI)* | Valve / damper hardware | Current feedback, `C1C00` |

Chassis command cadence is 5 ms, matching public 48 V active chassis control documentation [R10]; final yaw/roll authority remains with `ECU-CH-VDC` and ESC/EBCM.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Function superset, not a standalone box (G1).** `ECU-CH-CDC` is commonly integrated into a central Electronic Chassis Platform with axle-local 48 V actuator controllers rather than a discrete `ZCU-RL` ECU [R3][R10]. The canonical ID is retained for V-Model traceability under explicit packaging variants.
2. **ASIL B requires HARA re-derivation (G6).** Active chassis actuators on 48 V nets can create significant yaw/roll disturbances; UN R79 Annex 4 ASE failure envelopes apply [R2][R3]. ASIL B here is *(illustrative)*, not a settled OEM classification.
3. **Zonal FFI requires evidence (G4).** ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 require MPU-equivalent partitioning plus integration verification [R4][R5]; `SWC-CH-CDC-FFI` and `REQ-CDC-SAF-002` gate that evidence rather than assume it.
4. **Supply common cause (G13).** 12 V Terminal 30 logic and 48 V Terminal 40 power paths share vehicle energy sources [R10]; a single eFuse trip must not remove both active damping and its passive fallback supervision, so `REQ-CDC-ENV-002` requires explicit supply FMEA and hardware passive-current default.
5. **SOTIF boundary.** Damper-characteristic drift or split-mu body-acceleration bias without E/E fault is an ISO 21448:2022 functional-insufficiency case [R8]; envelope limiting and triggering-condition logging require scenario validation.
6. **Open calibration and evidence ledger.** Skyhook/groundhook gains and mode blend, valve current characteristic and open/short thresholds, passive fallback current, coil thermal model, 12 V/48 V rail sizing, E2E Data IDs and `MaxDeltaCounter`, SecOC freshness sync, UDS DID/routine map, MPU/WCET/DMA FFI evidence, and UN R79 ASE transient test profile.

---

## References

- [R1] [ISO 26262-2/3/4:2018 — Functional safety lifecycle, HARA and system development](https://www.iso.org/standard/68383.html), accessed 2026-12-26; [ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26.
- [R2] [EUR-Lex — UN Regulation No. 79, Steering equipment (consolidated 2025/3, incl. Annex 4 Auxiliary Steering Equipment)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.4, §4 (G1, G4, G6, G13) and §5 (items 8, 10), accessed 2026-12-26; primary sources: [Audi Technology Portal 48 V active chassis](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), [NHTSA 48 V active suspension technical bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R4] [ISO 26262-9:2018 (Clause 6 coexistence, Clause 7 dependent failure)](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R5] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 5 CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, detection-only semantics.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R8] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R9] [UNECE — UN R10 EMC and vehicle regulations portal](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26.
- [R10] [NHTSA Technical Service Bulletin MC-10172997-0001 — 48 V active suspension control architecture (5 ms command cycle, 12 V Terminal 30 / 48 V Terminal 40)](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

