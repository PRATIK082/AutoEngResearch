# ECU-CH-CAMB ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

# ECU-CH-CAMB — Active Camber / Toe Actuator ECU Deep Dossier

**Canonical ID:** `ECU-CH-CAMB` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `ZCU-RR` (rear-axle regional controller, mixed-ASIL partition) · **Placement:** `EDGE-LOCAL` · **Safety target:** ASIL B *(illustrative; HARA re-assessment required under gap G6)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** UN R79 (2025/3, Annex 4 Auxiliary Steering Equipment), UN R10, ISO 26262:2018 Parts 4/5/6/9, ISO 21448:2022, AUTOSAR CP R24-11 E2E, ISO 14229-1:2026, ISO/SAE 21434:2021, LV 124 / ISO 16750  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CAMB` commands rear-axle active camber and toe link actuators so that `ECU-CH-VDC` can shape tyre contact-patch alignment during cornering, load transfer and stability interventions. It is a **lower-authority active chassis function** compared with `ECU-CH-EPS` and `ECU-CH-RWS`: every target angle is bounded by `CH_VDC_CAMB_Limit`, a speed-dependent envelope, and an end-stop/rate limiter before any 48 V or 12 V actuator driver is enabled. Two independent angle feedback channels per corner (`CH_CAMB_ActDeg_1`, `CH_CAMB_ActDeg_2`) are compared against the kinematic reference; divergence, end-stop stall or thermal derate drives the function to **neutral camber/toe and speed-dependent inhibit**, never to an unbounded angle.

The controller is hosted on `ZCU-RR` with a hardware-protected ASIL-B partition (MPU, bounded WCET, dedicated DMA and E2E endpoint) separated from QM body/zonal I/O under ISO 26262-6:2018 7.4.9 and ISO 26262-9:2018 Clause 6 [R4][R5]. It is not in the primary brake/steer closed loop: `ECU-CH-VDC` retains final yaw authority and can cancel a camber/toe command within its own FTTI. Production reality is that active camber/toe is supplier-specific and commonly integrated into a central Electronic Chassis Platform with axle-local 48 V actuator controllers rather than a stand-alone `ZCU-RR` box [R3][R10].

Canonical SWCs from the D2 derivation: `SWC-CH-CAMB-KIN`, `SWC-CH-CAMB-CTRL`, `SWC-CH-CAMB-GUARD`. This dossier derives those three plus `SWC-CH-CAMB-DIA` for E2E, diagnostics and FFI supervision.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CAMB` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **Not primary.** Active camber/toe is ASIL B *(illustrative)*; final yaw stability stays in `ECU-CH-VDC` on `SAFETY-ISLAND` | No direct ASIL-D closed loop on `ZCU-RR` claimed [R1] |
| `G2` | Regional I/O, local bus, high channel count, local power switching | **PASS — decisive.** Rear-axle left/right actuator drivers, angle sensors and thermal monitoring are regional I/O hosted on `ZCU-RR` | Axle-local 48 V power path plus 12 V logic feed [R10] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` computes the stability envelope; `ECU-CH-CAMB` executes bounded local control | OTA orchestration stays with `ECU-SY-OTA`; no `HPC` dependency in local actuator loop |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with FFI evidence.** Hardware-isolated ASIL-B partition on `ZCU-RR`; QM zonal software cannot write actuator enable registers | Without MPU/WCET/DMA/linker evidence, partition inherits the highest ASIL [R4][R5] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified kinematic conversion may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification [R1] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-RR`, rear-axle regional controller with isolated actuator partition | Catalogue §3, `G2` |
| SoC class | S32K3-class automotive MCU with MPU, hardware watchdog, HSM and eMIOS for actuator PWM *(illustrative selection)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6][R7]; stack selection |
| External interfaces | CAN FD safety/vehicle bus to `ECU-CH-VDC` (E2E P05 + SecOC); LIN or CAN FD local actuator links; dual independent angle sensors per side; 48 V Terminal 40 actuator power stage and 12 V Terminal 30 logic supply [R10] | Catalogue §3; [R10] |
| Supply voltage | 12 V Terminal 30 logic and 48 V Terminal 40 power net *(production 48 V chassis pattern from [R10])*; undervoltage/overvoltage monitored per rail | [R10] (production pattern); rail limits *(assumption)* |
| Actuator envelope | Bounded camber/toe angle `+/-2.9°–5°` at high speed and up to `+/-10°` low-speed manoeuvring variant *(assumption adapted from RWS literature [R9])*; rate `>= 25°/s` *(assumption [R9])*; 5 ms chassis control cycle [R10] | *(assumption)* [R9]; 5 ms [R10] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; thermal model feeds angle-rate ceiling and DTC `C1B01` *(illustrative)* | *(assumption)* — pending actuator dyno |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump and ISO 7637-2 transients, LV 124 mechanical/thermal stress | [R3]; *(test limits not reproduced here)* |
| FTTI budget | 50 ms *(illustrative)* for camber/toe loss of authority; UN R79 Annex 4 ASE failure behaviour verified by 100 m radius circular test at 80 km/h plus manufacturer transient test [R2] | 50 ms *(illustrative)*; [R2] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full active camber/toe with VDC stability assist and ADS comfort/yaw shaping | Enable `CH_VDC_CAMB_Limit` high-authority map; 48 V actuator power path; 5 ms command cycle [R10] |
| `VAR-PSUV-001` (PSUV) | Reduced rear camber authority, higher rear axle load compensation | Scale kinematic feedforward by rear-axle load DID; neutral-on-fault unchanged |
| `VAR-CVAN-001` (CVAN) | Active camber/toe disabled or passive kinematic toe only | `CambEnable` feature bit cleared; `SWC-CH-CAMB-CTRL` holds neutral and reports `C1B02` *(illustrative)* if nonzero command received |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus board straps; CRC mismatch sets `C1B03` *(illustrative)* and inhibits actuator enable.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CAMB-001` | Cornering camber gain | `ECU-CH-VDC` / driver steering | Target camber applied within speed/angle envelope; dual angle sensors agree | `REQ-CAMB-FUN-001`, `REQ-CAMB-PERF-002` |
| `UC-CH-CAMB-002` | Stability toe correction | `ECU-CH-VDC` yaw residual | Bounded rear toe correction supports yaw moment without conflicting with ESC/EBCM | `REQ-CAMB-FUN-002`, `REQ-CAMB-IF-002` |
| `UC-CH-CAMB-003` | End-stop stall or dual-sensor divergence | Actuator mechanical stop / sensor fault | Neutral camber/toe, speed-dependent inhibit, `C1B00` and driver warning | `REQ-CAMB-SAF-001`, `REQ-CAMB-DIA-002` |
| `UC-CH-CAMB-004` | ZCU partition interference or E2E loss | QM co-resident task / bus fault | ASIL-B guard blocks actuator enable; `VDC` cancels camber authority | `REQ-CAMB-SAF-002`, `REQ-CAMB-IF-001` |
| `UC-CH-CAMB-005` | Thermal derate and cold soak | High ambient or -40 °C start | Graduated angle-rate ceiling; neutral hold if outside envelope | `REQ-CAMB-ENV-003` |
| `UC-CH-CAMB-006` | Workshop angle learn and authenticated update | Tester / OTA orchestrator | UDS `0x31` neutral learn under `0x27`/`0x29`; signed calibration with rollback | `REQ-CAMB-DIA-001`, `REQ-CAMB-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 24 rows)

Reference tags `[R1]`–`[R10]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CAMB-FUN-001` | Functional | Convert `CH_CAMB_TargetDeg` into left/right actuator position commands with dual-angle closed loop and kinematic cross-coupling compensation | ASIL B *(illustrative)* / P1 | `UC-CH-CAMB-001`; `REQ-CH-FUN-006` | HIL angle sweep + ATP | 001 |
| `REQ-CAMB-FUN-002` | Functional | Execute `ECU-CH-VDC` bounded rear toe correction without exceeding `CH_VDC_CAMB_Limit` or conflicting with ESC/EBCM yaw authority | ASIL B *(illustrative)* / P1 | `UC-CH-CAMB-002`; `REQ-CH-IF-004` | HIL yaw scenario campaign | 002 |
| `REQ-CAMB-FUN-003` | Functional | Return to neutral camber/toe and inhibit actuation above the speed-dependent safety limit on any confirmed actuator or supervision fault | ASIL B *(illustrative)* / P0 | `REQ-CH-FUN-006`; [R2] | Fault injection + STP | 003, 004 |
| `REQ-CAMB-PERF-001` | Performance / timing | FTTI 50 ms *(illustrative)* from loss of authority to neutral/inhibit; actuator control cycle 5 ms [R10] | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-002`; [R10] | HIL WCET + timing trace | 001–004 |
| `REQ-CAMB-PERF-002` | Performance / timing | Angle tracking error within `+/-0.3 deg` *(assumption)* and dual-channel divergence alarm above `0.5 deg` for `>= 30 ms` *(illustrative)*; actuator rate `>= 25 deg/s` *(assumption [R9])* | ASIL B *(illustrative)* / P1 | `REQ-CH-PERF-003`; *(assumption)* [R9] | Actuator rig + ITP | 001, 003 |
| `REQ-CAMB-PERF-003` | Performance / timing | UN R79 Annex 4 Auxiliary Steering Equipment failure behaviour: no sudden significant change in vehicle behaviour, verified by 100 m radius circular test at 80 km/h plus manufacturer transient test [R2] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-004`; [R2] | Vehicle ASE acceptance ATP | 001–003 |
| `REQ-CAMB-SAF-001` | Safety (ISO 26262) | Detect end-stop stall, dual angle divergence, stuck actuator and driver short/open; transition to neutral camber/toe within FTTI with `C1B00` [R1] | ASIL B *(illustrative)* / P0 | `SF-CH-004`; [R1] | FMEA/FTA + STP fault injection | 003 |
| `REQ-CAMB-SAF-002` | Safety (ISO 26262) | Enforce MPU-backed freedom from interference between ASIL-B actuator partition and QM zonal software; without FFI evidence the full ZCU inherits the highest ASIL [R4][R5] | ASIL B *(illustrative)* / P0 | `REQ-CH-SAF-005`; [R4][R5] | Linker/MPU audit + FFI integration test | 004 |
| `REQ-CAMB-SAF-003` | Safety (ISO 26262 / SOTIF) | Bound unintended camber/toe change from functional insufficiency without E/E fault (kinematic model bias, split-mu misestimate) by envelope limiter and triggering-condition log [R8] | ASIL B *(illustrative)* / P1 | `REQ-CH-SAF-004`; [R8] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CAMB-SEC-001` | Security (ISO/SAE 21434) | Authenticate `CH_VDC_CAMB_Limit` and target angle PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R7] | SEC / P1 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 001, 004 |
| `REQ-CAMB-SEC-002` | Security (ISO/SAE 21434) | Protect neutral-angle learn, variant and calibration writes behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; gate OTA by safe state under UN R156 01 series [R11] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CAMB-SEC-003` | Security (ISO/SAE 21434) | Perform key storage and MAC verification in HSM; log authentication failures and freshness rollback without blocking neutral return or brake/steer functions | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 004, 006 |
| `REQ-CAMB-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP via diagnostics gateway; `0x31` neutral learn interlocked to standstill and authenticated session | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance + interlock test | 006 |
| `REQ-CAMB-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1B00` (camber/toe actuator position fault) and `U0121` (lost communication with brake/ chassis control module) *(canonical D2 family)* with freeze-frame DID snapshot | ASIL B *(illustrative)* / P1 | `C1B00`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003, 004 |
| `REQ-CAMB-DIA-003` | Diagnostics (ISO 14229) | Expose `CH_CAMB_ActDeg_1/2`, actuator current, junction temperature and FFI partition state via DID; latch `C1B01` on thermal derate and `C1B03` on variant CRC mismatch *(illustrative)* | P2 | `REQ-CH-DIA-002`; *(illustrative)* | DID readback + ITP | 003, 005 |
| `REQ-CAMB-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits enable (`C1B03`) | ASIL B *(illustrative)* / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CAMB-CFG-002` | Configuration / variant | Load variant-specific angle envelope, rear-axle load scale and rate limit from calibrated DIDs; inhibit run-time variant switching while vehicle speed `> 0` | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001, 002 |
| `REQ-CAMB-CFG-003` | Configuration / variant | Gate camber authority by variant feature bit and `0x29` authenticated flag; `VAR-CVAN-001` forces neutral with `C1B02` if nonzero command received | ASIL B *(illustrative)* / P1 | `REQ-CH-CFG-003`; *(variant policy)* | Variant + security ITP | 002, 006 |
| `REQ-CAMB-IF-001` | Interface | `CH_CAMB_TargetDeg` and `CH_VDC_CAMB_Limit` use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` configured for 5 ms cycle [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 004 |
| `REQ-CAMB-IF-002` | Interface | Publish `CH_CAMB_ActDeg_1`, `CH_CAMB_ActDeg_2` (deg), `CH_CAMB_State`, `CH_CAMB_FFI_OK` to `ECU-CH-VDC`; E2E detection-only requires consumer timeout and reaction [R6] | ASIL B *(illustrative)* / P0 | `REQ-CH-IF-004`; [R6] | Network trace + ITP | 002, 004 |
| `REQ-CAMB-IF-003` | Interface | Local LIN or CAN FD actuator link carries per-corner command, dual angle feedback, current and temperature with galvanic isolation from 48 V power stage | ASIL B *(illustrative)* / P1 | `REQ-CH-IF-004`; [R10] | Bus trace + ITP | 001, 003 |
| `REQ-CAMB-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended angle excursion during conducted transient test | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-CAMB-ENV-002` | Environmental / EMC / thermal / power | Separate 12 V Terminal 30 logic and 48 V Terminal 40 actuator power feeds [R10]; common-cause eFuse analysis with other `ZCU-RR` functions and independent hold of neutral on logic loss | ASIL B *(illustrative)* / P0 | `REQ-CH-ENV-002`; [R10] | Supply fault injection + STP | 003, 004 |
| `REQ-CAMB-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)*; cold-soak operation to -40 °C *(assumption)* with neutral return if rate ceiling cannot be met | ASIL B *(illustrative)* / P1 | `REQ-CH-ENV-003`; *(assumption)* | Thermal chamber + ATP | 005 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). `**Status**: Approved` gates every development artefact `DOM-CH-CAMB-001`, `SYS1-CH-CAMB-001`, `HAZ-CH-CAMB-002`, `SYS2-CH-CAMB-003`, `HWE-CH-CAMB-004`, `SWE1-CH-CAMB-005`, `SWE2-CH-CAMB-006`, `SWE3-CH-CAMB-007`, `SWE4-CH-CAMB-008` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-CAMB-001` Domain intent | Rear active camber/toe is a bounded `ZCU-RR` chassis function under `ECU-CH-VDC` yaw authority with neutral-safe failure | `ATP-CH-CAMB-DOM-001` | Architecture and UN R79 ASE envelope review | `DOM-CH-001`; [R2] |
| `SYS.1` | `SYS1-CH-CAMB-001` System requirements | ASIL B *(illustrative)*; 50 ms *(illustrative)* FTTI; UN R79 100 m radius / 80 km/h ASE failure test; neutral camber/toe safe state | `ATP-CH-CAMB-SYS1-001` | Vehicle ASE circular test and HARA acceptance review | `REQ-CH-FUN-006`, `REQ-CH-SAF-004`; [R2] |
| `HAZ` | `HAZ-CH-CAMB-002` HARA and FFI | Hazards: unintended rear camber/toe change, loss of authority, ZCU partition interference, common-cause 12 V/48 V supply loss | `STP-CH-CAMB-HAZ-002` | HARA/FTA/FMEDA/DFA and FFI assessment sign-off | `SF-CH-004`; [R4][R5] |
| `SYS.2` | `SYS2-CH-CAMB-003` System allocation and TSR | Allocate KIN/CTRL/GUARD/DIA to `ZCU-RR` isolated partition; define `CH_VDC_CAMB_Limit` and neutral-return TSRs | `STP-CH-CAMB-SYS2-003` | HIL envelope, stall, divergence and supply fault injection | `SYS2-CH-FUN-004`; [R2][R4] |
| `HWE` | `HWE-CH-CAMB-004` Hardware requirements | S32K3-class MCU with MPU, HSM, watchdog, dual angle ADC, 48 V power stage with 12 V logic isolation and H-bridge Current monitoring | `STP-CH-CAMB-HWE-004` | FMEDA, pin/power fault injection, MPU/linker partition audit | `HWE-CH-002`; [R4][R10] |
| `SWE.1` | `SWE1-CH-CAMB-005` Software requirements / SSR | E2E P05 + SecOC verdict, speed-dependent limiter, dual-angle plausibility, end-stop/thermal derate, neutral-return and DTC reporting | `ATP-CH-CAMB-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `IF-CH-004` |
| `SWE.2` | `SWE2-CH-CAMB-006` Software architecture | Four AUTOSAR CP SWCs, RTE/VFB ports, 5 ms runnables, Dem/Dcm/WdgM/FiM integration, MPU partition ports | `ITP-CH-CAMB-SWE2-006` | RTE integration, scheduling trace, WCET, FFI and E2E test | `SWE2-CH-FUN-004`; [R6] |
| `SWE.3` | `SWE3-CH-CAMB-007` Module / detailed design | Kinematic lookup, bounded PI angle loop, divergence debounce state machine, end-stop detection, MISRA C:2025 contracts | `UTP-CH-CAMB-SWE3-007` | Unit boundary, stuck-sensor, stall and rate-limit tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-CAMB-008` Code-level design | Static allocation, bounded loops, explicit init, E2E verdict before actuator enable, MISRA C:2025 / CERT C | `UTP-CH-CAMB-SWE4-008` | Static analysis, branch coverage on guards, WCET measurement | `SF-CH-004`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-CAMB-DOM-001`, `ATP-CH-CAMB-SYS1-001`, `ATP-CH-CAMB-SWE1-005` | `DOM-CH-CAMB-001`, `SYS1-CH-CAMB-001`, `SWE1-CH-CAMB-005` | **Implements**: `REQ-CAMB-FUN-001`, `REQ-CAMB-PERF-003`, `REQ-CAMB-DIA-001` | `**Status**: Approved` on `SYS.1` and `SWE.1` | UN R79 ASE circular test passes; `UC-CH-CAMB-001..006` accepted |
| System | `STP-CH-CAMB-HAZ-002`, `STP-CH-CAMB-SYS2-003`, `STP-CH-CAMB-HWE-004` | `HAZ-CH-CAMB-002`, `SYS2-CH-CAMB-003`, `HWE-CH-CAMB-004` | **Implements**: `HAZ-CH-CAMB-002`, `SYS2-CH-CAMB-003`, `HWE-CH-CAMB-004` | `**Status**: Approved` on `HWE` | FFI/MPU evidence closed; stall, divergence and 12 V/48 V fault injection passes |
| Integration | `ITP-CH-CAMB-SWE2-006` | `SWE2-CH-CAMB-006` | **Implements**: `SWE1-CH-CAMB-005`, `SWE2-CH-CAMB-006` | `**Status**: Approved` on `SWE.2` | E2E verdict matrix, 5 ms scheduling and UDS/DoIP verified |
| Unit | `UTP-CH-CAMB-SWE3-007`, `UTP-CH-CAMB-SWE4-008` | `SWE3-CH-CAMB-007`, `SWE4-CH-CAMB-008` | **Implements**: `SWE3-CH-CAMB-007`, `SWE4-CH-CAMB-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; branch coverage on limiter and guard; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-CAMB-001 with ATP-CH-CAMB-DOM-001"]
  SYS1["SYS.1 SYS1-CH-CAMB-001 with ATP-CH-CAMB-SYS1-001"]
  HAZ["HAZ-CH-CAMB-002 with STP-CH-CAMB-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-CAMB-003 with STP-CH-CAMB-SYS2-003"]
  HWE["HWE HWE-CH-CAMB-004 with STP-CH-CAMB-HWE-004"]
  SWE1["SWE.1 SWE1-CH-CAMB-005 with ATP-CH-CAMB-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-CAMB-006 with ITP-CH-CAMB-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-CAMB-007 with UTP-CH-CAMB-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-CAMB-008 with UTP-CH-CAMB-SWE4-008"]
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
  VDC["ECU-CH-VDC yaw authority"]
  CAN["CAN FD and LIN regional bus"]
  DIA["SWC-CH-CAMB-DIA E2E P05 SecOC UDS"]
  RTE["AUTOSAR CP RTE and MPU-protected partition"]
  KIN["SWC-CH-CAMB-KIN Kinematics and envelope"]
  CTRL["SWC-CH-CAMB-CTRL Actuator closed loop"]
  GUARD["SWC-CH-CAMB-GUARD Safety guard and neutral return"]
  BSP["WdgM Dem Dcm NvM FFI monitor"]
  DRV["48 V actuator H-bridge and LIN amplifier"]
  SENS["Dual angle current and temperature sensors"]
  VDC --> CAN
  CAN --> DIA
  DIA --> RTE
  RTE --> KIN
  RTE --> GUARD
  RTE --> DIA
  KIN --> CTRL
  GUARD -- "Enable gate and neutral command" --> CTRL
  CTRL --> DRV
  SENS --> CTRL
  SENS --> GUARD
  CTRL -- "Achieved angle and fault flags" --> GUARD
  GUARD --> BSP
  CTRL --> BSP
  DIA --> BSP
  BSP --> RTE
  GUARD -- "CH_CAMB_State and FFI_OK" --> DIA
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-CAMB-KIN` | Target-to-kinematic conversion, speed-dependent angle envelope and `CH_VDC_CAMB_Limit` saturation | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_KinConvert`, `R_SpeedLimit`, `R_TargetSlew` |
| `SWC-CH-CAMB-CTRL` | Dual-angle closed-loop control, current limiting, thermal derate and end-stop detection | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_AngleLoop`, `R_CurrentLimit`, `R_ThermalDerate`, `R_EndStop` |
| `SWC-CH-CAMB-GUARD` | Dual-channel plausibility, stall/divergence supervision, FFI state, neutral return and speed inhibit | ASIL B | 5 ms | AUTOSAR CP ASIL-B partition; `R_DualAnglePlaus`, `R_FfiCheck`, `R_NeutralReturn` |
| `SWC-CH-CAMB-DIA` | E2E P05/SecOC protection, timeout handling, Dem/Dcm dispatch and UDS `0x31` neutral learn interlock | ASIL B / SEC | 5 ms / event | AUTOSAR CP ASIL-B + HSM-backed SecOC; `R_E2ECheck`, `R_SecOCVerdict`, `R_UdsDispatch` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-CAMB-KIN` — Kinematics and Envelope Limiter

**Architecture & responsibility.** Converts `CH_CAMB_TargetDeg` and `CH_VDC_CAMB_Limit` from `ECU-CH-VDC` into left/right camber and toe references. `R_SpeedLimit` enforces the speed-dependent envelope (`+/-2.9°–5°` high speed, up to `+/-10°` low-speed variant *(assumption adapted from [R9])*); `R_TargetSlew` bounds angle rate to `>= 25°/s` actuator capability *(assumption [R9])* with hysteresis to avoid chatter across speed thresholds.

```mermaid
flowchart TD
  A["CH_CAMB_TargetDeg E2E P05 SecOC"] --> B["R_KinConvert left and right geometry"]
  C["CH_VDC_CAMB_Limit and vehicle speed"] --> D["R_SpeedLimit envelope"]
  B --> D
  D --> E{"Target within speed and VDC envelope"}
  E -- "Yes" --> F["R_TargetSlew rate limited reference"]
  E -- "No" --> G["Saturate to envelope and set C1B02 status"]
  G --> F
  F --> H["CH_CAMB_Ref to CTRL and GUARD"]
```

**Decision flowchart (envelope saturation and fail-safe).**

```mermaid
flowchart TD
  S["5 ms kinematics cycle"] --> A{"E2E P05 and SecOC valid"}
  A -- "No" --> Z["Neutral reference and Dem U0121"]
  A -- "Yes" --> B{"Variant camber feature enabled"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Absolute target within speed envelope"}
  C -- "No" --> D["Saturate target and flag limit active"]
  C -- "Yes" --> E["Apply rate limit"]
  D --> E
  E --> F{"GUARD permits actuation"}
  F -- "No" --> Z
  F -- "Yes" --> G["Publish CH_CAMB_Ref"]
```

**Sequence diagram (target saturation on loss of VDC envelope).**

```mermaid
sequenceDiagram
  participant VDC as ECU-CH-VDC
  participant DIA as SWC-CH-CAMB-DIA
  participant KIN as SWC-CH-CAMB-KIN
  participant GRD as SWC-CH-CAMB-GUARD
  participant CTL as SWC-CH-CAMB-CTRL
  participant DEM as Dem
  VDC->>DIA: CH_CAMB_TargetDeg and CH_VDC_CAMB_Limit P05 SecOC
  DIA->>KIN: Verified target and envelope
  KIN->>GRD: Requested reference and speed
  Note over VDC,KIN: Inject stale VDC envelope and high-speed target
  DIA->>DEM: Report U0121 on timeout
  GRD-->>KIN: Actuation inhibit and neutral reference
  KIN->>CTL: CH_CAMB_Ref neutral
  CTL-->>VDC: CH_CAMB_ActDeg_1 and 2 at neutral
```

**Interface / calibration / failure modes.** IN: `CH_CAMB_TargetDeg`, `CH_VDC_CAMB_Limit`, vehicle speed, variant DID; OUT: `CH_CAMB_Ref` (deg, per side). Calibration: `SpeedAngleTable` *(assumption from [R9])*, `TargetRateLimDegS` 25 *(assumption)*, `SaturateHysteresisDeg` *(illustrative)*. Failure: stale VDC command → neutral + `U0121`; variant mismatch → neutral + `C1B03` *(illustrative)*.

### 5.2 `SWC-CH-CAMB-CTRL` — Actuator Closed Loop

**Architecture & responsibility.** `R_AngleLoop` executes a bounded PI position loop on dual angle sensors with `R_CurrentLimit` motor-current protection and `R_ThermalDerate` junction-temperature ceiling; `R_EndStop` compares position progression against commanded motion to detect mechanical end-stop stall without relying solely on current threshold.

```mermaid
flowchart TD
  A["CH_CAMB_Ref from KIN"] --> B["R_AngleLoop bounded PI"]
  C["Dual angle sensors and motor current"] --> B
  C --> D["R_EndStop stall detection"]
  C --> E["R_ThermalDerate ceiling"]
  E --> B
  B --> F{"GUARD enable gate active"}
  F -- "No" --> G["Zero PWM and mechanical neutral return"]
  F -- "Yes" --> H["48 V H-bridge or LIN actuator command"]
  H --> I["Left and right camber toe actuators"]
  I --> J["CH_CAMB_ActDeg_1 and 2 plus current"]
  D --> K["C1B00 stall event to Dem and GUARD"]
```

**State machine (actuator control modes).**

```mermaid
stateDiagram-v2
  state "INIT" as INIT
  state "NEUTRAL_HOLD" as NEUTRAL_HOLD
  state "TRACKING" as TRACKING
  state "RATE_DERATED" as RATE_DERATED
  state "THERMAL_DERATED" as THERMAL_DERATED
  state "NEUTRAL_FAILSAFE" as NEUTRAL_FAILSAFE
  state "SERVICE" as SERVICE
  [*] --> INIT
  INIT --> NEUTRAL_HOLD: Dual angle sensors and supply pass
  INIT --> NEUTRAL_FAILSAFE: Self test fail
  NEUTRAL_HOLD --> TRACKING: GUARD enable and valid reference
  TRACKING --> RATE_DERATED: Rate or current ceiling active
  TRACKING --> THERMAL_DERATED: Junction above 105 C assumption
  RATE_DERATED --> TRACKING: Ceiling cleared
  THERMAL_DERATED --> TRACKING: Temperature recovered
  TRACKING --> NEUTRAL_HOLD: Target neutral and speed low
  TRACKING --> NEUTRAL_FAILSAFE: Stall divergence or supply loss
  RATE_DERATED --> NEUTRAL_FAILSAFE: Stall confirmed
  THERMAL_DERATED --> NEUTRAL_FAILSAFE: Overcurrent
  NEUTRAL_FAILSAFE --> SERVICE: Fault stored and tester clear
  SERVICE --> INIT: IG_ON after repair
```

**Failure modes / DTC / UDS:** end-stop stall or position deviation → `C1B00` *(illustrative)*, neutral return, `0x19 0x02`; thermal derate → `C1B01` *(illustrative)*, DID live data; 48 V undervoltage / 12 V logic loss → neutral hold and `U0121` where communication lost.

### 5.3 `SWC-CH-CAMB-GUARD` — Safety Guard and Neutral Return

**Architecture & responsibility.** `R_DualAnglePlaus` compares `CH_CAMB_ActDeg_1/2` with `> 0.5 deg` divergence for `>= 30 ms` *(illustrative)*; `R_FfiCheck` verifies MPU partition configuration, watchdog alive and absence of QM writes to actuator registers; `R_NeutralReturn` drives dual-inverted actuator enable off and neutral command on any confirmed fault, reporting `CH_CAMB_FFI_OK` to `ECU-CH-VDC` [R4][R5].

```mermaid
flowchart TD
  A["Dual angle feedback current and temperature"] --> B["R_DualAnglePlaus"]
  C["MPU and WdgM partition status"] --> D["R_FfiCheck"]
  B --> E{"Plausible and stall free"}
  D --> E
  E -- "Yes" --> F["Actuation enable permitted"]
  E -- "No" --> G["R_NeutralReturn dual-inverted enable off"]
  G --> H["Dem C1B00 or C1B04 FFI violation"]
  F --> I["CH_CAMB_GuardState to CTRL and DIA"]
  H --> I
```

**Sequence diagram (FFI violation and neutral return).**

```mermaid
sequenceDiagram
  participant QM as QM zonal co-resident task
  participant GRD as SWC-CH-CAMB-GUARD
  participant CTL as SWC-CH-CAMB-CTRL
  participant VDC as ECU-CH-VDC
  participant DEM as Dem
  QM->>GRD: Illegal actuator register write attempt
  Note over QM,GRD: MPU trap and WdgM supervises partition
  GRD->>GRD: R_FfiCheck sets FFI_NOT_OK
  GRD->>CTL: Dual-inverted enable off and neutral reference
  GRD->>DEM: Report C1B04 FFI violation illustrative
  GRD->>VDC: CH_CAMB_FFI_OK false with E2E P05
  CTL-->>VDC: Achieved angle neutral within 50 ms illustrative
```

**Failure modes / DTC / UDS:** angle divergence → `C1B00` *(illustrative)* and `0x19`; MPU/WCET/FFI violation → `C1B04` *(illustrative)* and safe-state lockout until authenticated `0x14` clear; watchdog timeout → `WdgM` hardware neutral path.

### 5.4 `SWC-CH-CAMB-DIA` — E2E, SecOC and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for `CH_CAMB_TargetDeg`, `CH_VDC_CAMB_Limit` and status PDUs [R6]; SecOC MAC and freshness verification uses `16-bit SecOCDataId` and big-endian `DataToAuthenticator` [R7]. Diagnostics provides `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x31` neutral-angle learn is interlocked to vehicle standstill, neutral position and `0x29` Authentication per ISO 14229-1:2026. `0x27` SecurityAccess remains a separate legacy service and is not treated as equivalent to `0x29` [R11].

Failure modes: E2E CRC/counter timeout → drop PDU, `U0121`, neutral return; SecOC freshness rollback → drop PDU, security event log `0x19 0x30` *(illustrative)* without blocking `ECU-CH-VDC` braking/steering paths.

---

## 6. Timing View (End-to-End Camber Command)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| CAN FD reception + E2E P05/SecOC verdict | 1 ms | `DIA` | `E2E_P05Check` + freshness value |
| Kinematic conversion + speed envelope saturation | 1 ms | `KIN` | Rate and angle envelope |
| Dual-angle plausibility + FFI check | 1 ms | `GUARD` | Divergence debounce, MPU trap |
| Bounded PI + current limiting + PWM update | 2 ms | `CTRL` | End-stop/thermal derate |
| Actuator mechanical response to neutral | `<= 50 ms` *(illustrative FTTI)* | Actuator hardware | Achieved-angle feedback, `C1B00` |

Chassis command cycle is 5 ms, matching the 48 V active chassis command cadence reported in public service documentation [R10]; final yaw stability remains with `ECU-CH-VDC` and ESC/EBCM.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Function superset, not a 22-box BOM (G1).** Active camber/toe is supplier-specific and commonly integrated into a central Electronic Chassis Platform coordinator with axle-local 48 V actuator controllers rather than a dedicated `ZCU-RR` ECU [R3][R10]. The `ECU-CH-CAMB` ID is retained as a functional allocation for V-Model traceability, with packaging variants explicit.
2. **ASIL B is not a settled classification (G6).** Public 48 V active roll actuators deliver up to 1,400 Nm and are subject to UN R79 Annex 4 ASE failure tests at 100 m radius / 80 km/h [R2][R3]. Although camber/toe authority is lower, OEM HARA must re-derive the ASIL rather than carry ASIL B as an assumption; this dossier marks ASIL B *(illustrative)* throughout.
3. **ZCU partition requires evidence, not assertion (G4).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration evidence [R4][R5]. `SWC-CH-CAMB-GUARD` and `REQ-CAMB-SAF-002` make FFI a gated artefact rather than a claim.
4. **Supply common cause (G13).** 48 V active chassis controllers use 12 V Terminal 30 for logic and 48 V Terminal 40 for power, with high peak axle power [R10]. A shared 12 V eFuse trip can remove logic and backup simultaneously; `REQ-CAMB-ENV-002` requires explicit supply FMEA across `PWR-LV-CRITICAL`, ZCU rails and the 48 V DC/DC.
5. **SOTIF boundary.** Unintended camber change without E/E malfunction (kinematic model bias, split-mu misestimate) is an ISO 21448:2022 functional-insufficiency concern [R8]; envelope limiting and triggering-condition logging are design derivations requiring scenario validation.
6. **Open calibration and evidence ledger.** Angle/rate envelope per variant, dual-sensor divergence threshold and debounce, end-stop current/position signature, thermal derate curve, 12 V/48 V rail sizing, E2E Data IDs and `MaxDeltaCounter`, SecOC freshness sync, UDS DID map, MPU/WCET/DMA FFI evidence, and UN R79 ASE transient test profile.

---

## References

- [R1] [ISO 26262-2/3/4:2018 — Functional safety lifecycle, HARA and system development](https://www.iso.org/standard/68383.html), accessed 2026-12-26; [ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26.
- [R2] [EUR-Lex — UN Regulation No. 79, Steering equipment (consolidated 2025/3, incl. Annex 4 Auxiliary Steering Equipment)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26. ASE 100 m radius circular test at 80 km/h, no sudden significant behaviour change on failure, control-cut-off and wiring-break warnings.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.4, §4 (G4, G6, G13) and §5 (items 8, 10), accessed 2026-12-26; primary sources: [Audi Technology Portal 48 V active chassis](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), [ZF Electromechanical Roll Control](https://www.zf.com/products/en/cars/products_64236.html), [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf), accessed 2026-12-26.
- [R4] [ISO 26262-9:2018 (Clause 6 coexistence, Clause 7 dependent failure)](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R5] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 5 CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, detection-only semantics.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R8] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R9] [EP2999614A1 — Rear wheel steering control (speed-dependent angle and yaw-rate limits)](https://patents.google.com/patent/EP2999614A1/en) and [MDPI Vehicles 2021 — 4WS/ESC/TVD angle bounds](https://www.mdpi.com/1996-1073/14/19/6306), accessed 2026-12-26. Source of *(assumption)* angle/rate envelope adapted for camber/toe.
- [R10] [NHTSA Technical Service Bulletin MC-10172997-0001 — 48 V active suspension control architecture (5 ms control, 12 V Terminal 30 / 48 V Terminal 40)](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

