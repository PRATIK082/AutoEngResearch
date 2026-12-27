# ECU-CH-PED-PROT ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

# ECU-CH-PED-PROT — Pedestrian Protection Active Hood and AVAS ECU Deep Dossier

**Canonical ID:** `ECU-CH-PED-PROT` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `ZCU-FL` hardware-isolated safety partition for sensing/AVAS; **pyro firing channel executed inside `SAFETY-ISLAND` dual-uC ACU** · **Placement:** `EDGE-LOCAL` · **Safety target:** ASIL D (pyro) / QM–ASIL A (AVAS) *(illustrative pending OEM HARA)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** ISO 26262:2018 Parts 4/5/6/9, PSI5 V1.3/V2.1, UN R10 (EMC / AVAS), UN R100 Rev.3, ISO 14229-1:2026, ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series, 49 CFR 563.5 (EDR), LV 124 / ISO 16750  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-PED-PROT` covers two distinct functions that the canonical catalogue groups under one ID: (a) **pedestrian impact detection and active-hood pyrotechnic deployment** (ASIL D *(illustrative)*), and (b) **Acoustic Vehicle Alerting System (AVAS)** for low-speed electric operation (QM–ASIL A *(illustrative)*, UN R10 / local sound regulations). Bumper/front-impact sensors and hood-hinge or lift sensors are aggregated at `ZCU-FL`; detection confidence is computed in the ASIL-D isolation partition and forwarded over E2E/SecOC-protected CAN FD to the dual-microcontroller Airbag Control Unit (`ECU-CH-CRASH` / `ECU-CH-SRS`), where the **hood pyro firing channel lives inside the ACU** alongside airbag squibs and belt tensioners [R3][R6]. This explicitly resolves reality gap G4/G7: pyrotechnic loops are not fired from a body ZCU software partition; both ACU microcontrollers must AND-confirm the event, external safing FETs gate the loop, and 100–200 ms fire-energy capacitors at nominal 18 V preserve autarkic deployment if battery power is severed [R6].

AVAS synthesizes a compliant speed-dependent acoustic signature in the QM–ASIL A `ZCU-FL` domain with an independent hardware mute path tied to the safety partition: a partition or amplifier fault mutes AVAS safely and sets `CH_PEDP_AVAS_State`, never influencing pedestrian pyro deployment. Irreversible hood pyro diagnostic routines are interlocked to standstill and safing verification via UDS `0x31` under `0x29` Authentication, and remain locked until an authenticated service reset [R2][R11].

Canonical SWCs from the D2 derivation: `SWC-CH-PEDP-SENSE`, `SWC-CH-PEDP-PYRO`, `SWC-CH-PEDP-AVAS`, `SWC-CH-PEDP-PART`. This dossier derives all four with explicit ACU-vs-ZCU boundary contracts.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-PED-PROT` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **PASS — split boundary.** Front impact sensing and confidence class run in `ZCU-FL` ASIL-D hardware-isolated partition; final firing decision is inside `SAFETY-ISLAND` dual-µC ACU | No `HPC`/`ZCU` scheduler owns an unguarded pyro FET [R3][R6] |
| `G2` | Regional I/O, high channel count, local power switching | **PASS for sensing/AVAS.** Bumper sensors, hood hinge/lift sensors and AVAS amplifier termination are `ZCU-FL` regional I/O | AVAS amp fault is contained in QM–ASIL A domain [R3] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may consume post-deployment vehicle state; `ECU-SY-OTA` orchestrates signed updates | No `HPC` dependency in impact detection or firing |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS with reparenting.** Hardware-isolated ASIL-D partition on `ZCU-FL` for sensors plus dual-µC AND gate inside ACU for pyro; MPU/WCET/DMA/FFI evidence required for the ZCU partition | Without FFI evidence the ZCU partition inherits the highest ASIL [R1][R2]; production pyro loops live inside ACU [R6] |
| `G5` | Legacy certified black-box supplier algorithm | **PASS — ACU certified algorithm.** Certified pedestrian-impact and safing algorithms run inside the dual-µC ACU behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R1][R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `ZCU-FL` isolated partition for sensing/AVAS + `SAFETY-ISLAND` dual-µC ACU for hood pyro firing channel | Catalogue §3, `G1`, `G4`, `G7` |
| SoC class | `ZCU-FL` S32K3-class MCU with MPU, HSM, watchdog *(illustrative)*; ACU main + safety µC with independent clocks/supplies, two isolated 18 V deployment regulators and PSI5 peripheral [R6][R7] | Catalogue §3 *(illustrative)*; [R6][R7] |
| Software stack | AUTOSAR Classic Platform R24-11 on both boundaries: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`/`LinIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R2][R3]; stack selection |
| External interfaces | Bumper/impact accelerometer and hood hinge/lift sensors (PSI5 two-wire satellite bus or dedicated analogue link); CAN FD to ACU (`E2E P05 + SecOC`) and `ZCU-FL` diagnostics gateway; AVAS speaker/amplifier driver; pyro firing loop and safing FETs inside ACU [R6][R7] | Catalogue §3; [R6][R7] |
| Supply voltage | `ZCU-FL` 9–16 V nominal LV feed with isolated sensor reference; ACU fire-energy capacitor reserve providing **100–200 ms** autarkic operation and nominal **18 V** deployment rail [R6] | [R6]; `ZCU-FL` rail limits *(assumption)* |
| Pyro timing envelope | Impact confidence sent to ACU within 10 ms *(illustrative)*; ACU sensing + AND gating + inflator command 12–18 ms [R9]; hood lift actuator deployment within calibrated pedestrian-protection window *(assumption)* | 10 ms *(illustrative)*; 12–18 ms [R9] |
| AVAS envelope | Speed-dependent acoustic level and frequency profile per UN R10 and local sound regulations *(market-specific, not numerically fixed here)*; muted on amplifier fault or safety lockout | *(market calibration)*; [R4] |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C; capacitor ESR and squib-loop resistance derate at cold soak *(assumption)*; charge timeout latches `B0002` *(illustrative)* | *(assumption)* + [R6] |
| EMC / environmental | UN R10 EMC (including AVAS and pedestrian sensor immunity), ISO 16750 and LV 124 transients/mechanical stress; no unintended hood firing or AVAS spurious tone during conducted transient test | [R3][R4]; *(test limits not reproduced here)* |
| FTTI budget | Pyro unintended-deployment FTTI 10 ms *(illustrative)* with dual-µC AND gating; ASIL D probabilistic target `10^-8 /h` class [R6] | 10 ms *(illustrative)*; `10^-8 /h` [R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full pedestrian impact detection, active-hood pyro channel inside ACU and AVAS for electric operation | Enable `CH_PEDP_HoodFire` ACU channel and `AVAS_Enable`; 100–200 ms capacitor reserve [R6] |
| `VAR-PSUV-001` (PSUV) | Higher front mass bumper calibration and AVAS level map | Impact threshold and hood-lift energy DID scaled by front mass; ACU AND gate unchanged |
| `VAR-CVAN-001` (CVAN) | AVAS enabled where electric; active-hood pyro market-gated off | `PedHoodPyroEnable` cleared in ACU; spurious hood command reports `B0010` *(illustrative)*; AVAS continues under UN R10 |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch inhibits the hood firing loop (`B0001` *(illustrative)*) while preserving EDR and AVAS safe mute.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-PEDP-001` | Pedestrian impact detection and hood lift | Bumper/hood sensors + ACU safing | `ZCU-FL` confidence → ACU dual-µC AND gate → external safing FETs open → active-hood pyro fires [R6] | `REQ-PEDP-FUN-001`, `REQ-PEDP-SAF-001` |
| `UC-CH-PEDP-002` | Non-pedestrian impact rejection | Curb, pothole, animal, post impact | Multi-sensor correlation rejects deployment; triggering-condition logged for SOTIF [R5] | `REQ-PEDP-SAF-003` |
| `UC-CH-PEDP-003` | Sensor/partition fault lockout | Bumper sensor dropout or MPU violation | Hood firing loop locked, `B0003`/`B0004` *(illustrative)*, AVAS muted if partition affected | `REQ-PEDP-SAF-002`, `REQ-PEDP-DIA-002` |
| `UC-CH-PEDP-004` | Battery severed during impact | Early LV disconnect | ACU capacitor reserve 100–200 ms keeps AND gate and 18 V hood pyro rail alive [R6] | `REQ-PEDP-ENV-002` |
| `UC-CH-PEDP-005` | Low-speed AVAS acoustic alert | Electric drive speed below market threshold | Speed-dependent acoustic tone; mute on amplifier fault or safety lockout [R4] | `REQ-PEDP-FUN-004`, `REQ-PEDP-ENV-003` |
| `UC-CH-PEDP-006` | Authenticated safing diagnostic and service reset | Workshop tester / OTA orchestrator | UDS `0x31` hood-loop self-test interlocked to speed zero and safing verified; pyro lockout cleared only after `0x29` Authentication | `REQ-PEDP-DIA-001`, `REQ-PEDP-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 26 rows)

Reference tags `[R1]`–`[R11]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-PEDP-FUN-001` | Functional | Acquire bumper/front impact sensors and hood hinge/lift sensors; compute pedestrian impact confidence in `ZCU-FL` ASIL-D partition and publish `CH_PEDP_ImpactConf` over E2E P05 + SecOC | ASIL D *(illustrative)* / P0 | `UC-CH-PEDP-001`; `UC-CH-011` | HIL impact-signal replay + ITP | 001, 002 |
| `REQ-PEDP-FUN-002` | Functional | Execute hood pyro firing only inside the dual-µC ACU via `SWC-CH-PEDP-PYRO` gate: requires `ZCU-FL` confidence, main-µC verdict, safety-µC safing and dual-inverted FET enable | ASIL D *(illustrative)* / P0 | `UC-CH-PEDP-001`; `REQ-CH-SAF-003`; [R6] | HIL dual-µC disagreement + STP | 001, 003 |
| `REQ-PEDP-FUN-003` | Functional | Record hood pyro deployment time and pre-impact sensor snapshot in `ECU-SY-EDR` within 0–250 ms, `+/-2 ms` accuracy and 1 ms resolution [R9][R10] | ASIL D *(illustrative)* / P0 | `UC-CH-PEDP-001`; `REQ-CH-DIA-004` | EDR retrieval + ATP | 001, 006 |
| `REQ-PEDP-FUN-004` | Functional | Generate speed-dependent AVAS acoustic signature in the QM–ASIL A domain with hardware mute path controlled by the safety partition; no acoustic output when pyro lockout is active except regulated minimum where required [R4] | QM–ASIL A *(illustrative)* / P1 | `UC-CH-PEDP-005`; [R4] | Acoustic chamber + ATP | 005 |
| `REQ-PEDP-PERF-001` | Performance / timing | Impact confidence published to ACU within 10 ms *(illustrative)*; ACU sensing + dual-µC AND gate + inflator command 12–18 ms [R9] | ASIL D *(illustrative)* / P0 | `REQ-CH-PERF-002`; [R9] | HIL timing trace + STP | 001 |
| `REQ-PEDP-PERF-002` | Performance / timing | Unintended hood pyro deployment FTTI 10 ms *(illustrative)*; ASIL D probabilistic target `10^-8 /h` class for dual-µC ACU [R6] | ASIL D *(illustrative)* / P0 | `SF-CH-003`; [R6] | FTA/FMEDA + probabilistic model checking | 001, 003 |
| `REQ-PEDP-PERF-003` | Performance / timing | PSI5 or dedicated sensor link frame validation with parity or 3-bit CRC and 1 µs timestamp where PSI5 is used; 125 kbps (189 kbps optional) [R7] | ASIL D *(illustrative)* / P0 | `REQ-CH-IF-002`; [R7] | Sensor bus ITP | 001, 003 |
| `REQ-PEDP-SAF-001` | Safety (ISO 26262) | Prevent unintended hood pyro firing: dual-µC AND decision inside ACU, independent safing sensor gate, dual-inverted enable flags, external safing FETs and isolated 18 V deployment regulator [R6] | ASIL D *(illustrative)* / P0 | `SF-CH-003`; [R6] | Fault injection + STP | 001 |
| `REQ-PEDP-SAF-002` | Safety (ISO 26262) | Enforce MPU/WCET/DMA freedom from interference between `ZCU-FL` ASIL-D sensing partition and QM zonal/AVAS software; without FFI evidence partition inherits highest ASIL [R1][R2] | ASIL D *(illustrative)* / P0 | `REQ-CH-SAF-005`; [R1][R2] | Linker/MPU audit + FFI integration test | 003, 005 |
| `REQ-PEDP-SAF-003` | Safety (ISO 26262 / SOTIF) | Reject non-pedestrian high-g events via multi-sensor correlation and log triggering conditions to address functional insufficiency without E/E fault [R5] | ASIL D *(illustrative)* / P0 | `REQ-CH-SAF-004`; [R5] | Scenario-based SOTIF verification | 002 |
| `REQ-PEDP-SEC-001` | Security (ISO/SAE 21434) | Authenticate `CH_PEDP_ImpactConf`, hood-loop status and service PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R3] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R3] | STP fuzz + replay test | 001, 006 |
| `REQ-PEDP-SEC-002` | Security (ISO/SAE 21434) | Restrict hood pyro self-test, discriminator calibration, variant and EDR retrieval behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; sign OTA images under UN R156 01 series [R11] | SEC / P0 | `REQ-CH-SEC-002`, `REQ-CH-DIA-004`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-PEDP-SEC-003` | Security (ISO/SAE 21434) | Keep all pyro firing independent of unauthenticated external commands; store keys and verify MAC in HSM; log security events without suppressing valid pedestrian deployment [R3][R6] | ASIL D / SEC / P0 | `REQ-CH-SEC-004`; [R3][R6] | Fault-injection + log audit | 001, 006 |
| `REQ-PEDP-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP; `0x31` hood-loop self-test aborts unless speed is zero and safing is verified | P0 | `REQ-CH-DIA-001`, `REQ-CH-DIA-004` | UDS conformance + interlock test | 006 |
| `REQ-PEDP-DIA-002` | Diagnostics (ISO 14229) | Store DTC `B0001`–`B0050` family *(illustrative canonical ACU hood-loop codes)* and `U0121` (lost communication with restraint/ chassis module) with freeze-frame DID snapshot | ASIL D *(illustrative)* / P0 | `B0001`–`B0050`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003 |
| `REQ-PEDP-DIA-003` | Diagnostics (ISO 14229) | Latch hood pyro lockout until an authenticated service reset, expose sensor health, FFI partition state, capacitor charge and AVAS amplifier status via DID [R6] | ASIL D *(illustrative)* / P0 | `REQ-CH-DIA-004`; [R6] | DID readback + lockout test | 003, 006 |
| `REQ-PEDP-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits hood firing (`B0001`) while keeping EDR and AVAS mute path active | ASIL D *(illustrative)* / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-PEDP-CFG-002` | Configuration / variant | Load variant-specific impact thresholds, hood-lift energy and AVAS sound profile from signed calibration DIDs; no run-time variant switching while vehicle speed `> 0` | ASIL D *(illustrative)* / P1 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001, 005 |
| `REQ-PEDP-CFG-003` | Configuration / variant | Gate hood pyro by `PedHoodPyroEnable` market bit and authenticated flag; `VAR-CVAN-001` reports `B0010` *(illustrative)* on spurious hood command while retaining AVAS | ASIL D *(illustrative)* / P1 | `REQ-CH-CFG-003`; [R3] | Variant + security ITP | 001, 006 |
| `REQ-PEDP-IF-001` | Interface | `ZCU-FL` to ACU `CH_PEDP_ImpactConf` and ACU status PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` [R2] | ASIL D *(illustrative)* / P0 | `REQ-CH-IF-001`; [R2] | E2E verdict-matrix ITP | 001, 003 |
| `REQ-PEDP-IF-002` | Interface | Hood pyro command is never issued as a raw bus actuation: `ZCU-FL` publishes confidence/status only, and ACU internally routes the safing-gated firing channel to external safing FETs [R6] | ASIL D *(illustrative)* / P0 | `REQ-CH-SEC-003`; [R6] | Architecture audit + fault injection | 001, 006 |
| `REQ-PEDP-IF-003` | Interface | Publish `CH_PEDP_ImpactConf`, `CH_PEDP_HoodFire`, `CH_PEDP_AVAS_State`, `CH_PEDP_FFI_OK` to ACU and `VDC`; timeout 2 cycles *(illustrative)* | ASIL D *(illustrative)* / P0 | `REQ-CH-IF-003` | Network trace + ITP | 001, 003, 005 |
| `REQ-PEDP-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC (pedestrian sensor and AVAS immunity), ISO 16750 and LV 124 stress; no unintended hood firing or AVAS spurious tone during conducted transient test [R4] | ASIL D *(illustrative)* / P0 | `REQ-CH-ENV-001`; [R4] | EMC / environmental ATP | 001–005 |
| `REQ-PEDP-ENV-002` | Environmental / EMC / thermal / power | ACU fire-energy capacitor sized for 100–200 ms autarkic operation at nominal 18 V with two isolated deployment voltage regulators; capacitor charge diagnostics latch `B0002` *(illustrative)* [R6] | ASIL D *(illustrative)* / P0 | `HWE-CH-001`; [R6] | Battery-cut sled ATP + STP | 004 |
| `REQ-PEDP-ENV-003` | Environmental / EMC / thermal / power | AVAS amplifier thermal/overcurrent protection with safe mute; `ZCU-FL` 12 V supply FMEA separates AVAS power from isolated ASIL-D sensor reference [R3] | QM–ASIL A *(illustrative)* / P1 | `REQ-CH-ENV-002`; [R3] | Supply fault injection + STP | 003, 005 |
| `REQ-PEDP-ENV-004` | Environmental / EMC / thermal / power | Capacitor ESR and hood-pyro loop resistance derate across -40 to +85 °C ambient *(assumption)*; cold-start charge timeout inhibits firing without hiding EDR logging | ASIL D *(illustrative)* / P1 | `REQ-CH-ENV-003`; *(assumption)* | Thermal chamber + ATP | 004, 006 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). `**Status**: Approved` gates every development artefact `DOM-CH-PEDP-001`, `SYS1-CH-PEDP-001`, `HAZ-CH-PEDP-002`, `SYS2-CH-PEDP-003`, `HWE-CH-PEDP-004`, `SWE1-CH-PEDP-005`, `SWE2-CH-PEDP-006`, `SWE3-CH-PEDP-007`, `SWE4-CH-PEDP-008` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-PEDP-001` Domain intent | Pedestrian sensing/AVAS in `ZCU-FL` isolated partition; hood pyro firing inside dual-µC ACU with safing FET and autarkic fire energy | `ATP-CH-PEDP-DOM-001` | Architecture review against G1/G4/G7 and UN R10 AVAS boundary | `DOM-CH-001`; [R3][R6] |
| `SYS.1` | `SYS1-CH-PEDP-001` System requirements | `SG-CH-03` prevent unintended pyro deployment, ASIL D; ACU sensing+AND+inflator 12–18 ms; capacitor 100–200 ms; EDR 0–250 ms [R6][R9] | `ATP-CH-PEDP-SYS1-001` | Pedestrian impact sled/proving-ground acceptance and HARA sign-off | `REQ-CH-SAF-003`, `REQ-CH-DIA-004`; [R9][R10] |
| `HAZ` | `HAZ-CH-PEDP-002` HARA and FFI | Hazards: unintended hood firing, missed deployment, ZCU partition interference, safing disagreement, capacitive energy loss, malicious confidence command, AVAS acoustic fault | `STP-CH-PEDP-HAZ-002` | HARA/FTA/FMEDA/probabilistic ACU model and ZCU FFI sign-off | `SF-CH-003`; [R1][R2][R6] |
| `SYS.2` | `SYS2-CH-PEDP-003` System allocation and TSR | Allocate SENSE/AVAS/PART to `ZCU-FL` isolated partition and PYRO firing gate to dual-µC ACU; define E2E/SecOC boundary and UDS interlocks | `STP-CH-PEDP-SYS2-003` | HIL impact scenario, dual-µC disagreement, FFI and supply fault injection | `SYS2-CH-FUN-004`; [R2][R6] |
| `HWE` | `HWE-CH-PEDP-004` Hardware requirements | `ZCU-FL` MPU/HSM/watchdog and isolated sensor reference; ACU main + safety µC, safing sensor, two PSI5 channels, two isolated 18 V regulators, capacitors and external safing FETs | `STP-CH-PEDP-HWE-004` | FMEDA, pin/power/capacitor fault injection, MPU/linker audit | `HWE-CH-001`; [R6][R7] |
| `SWE.1` | `SWE1-CH-PEDP-005` Software requirements / SSR | Sensor plausibility, impact confidence, dual-µC AND firing gate, capacitor supervision, EDR timing, AVAS mute, UDS `0x31` interlocks and DTC reporting | `ATP-CH-PEDP-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `SF-CH-003` |
| `SWE.2` | `SWE2-CH-PEDP-006` Software architecture | Four AUTOSAR CP SWCs split across `ZCU-FL` partition and ACU safety island, isolated RTE/VFB ports, Dem/Dcm/WdgM and HSM-backed SecOC | `ITP-CH-PEDP-SWE2-006` | Cross-ECU/component integration, scheduling trace, WCET, FFI and E2E test | `SWE2-CH-FUN-004`; [R2][R3] |
| `SWE.3` | `SWE3-CH-PEDP-007` Module / detailed design | Impact discriminator state machine, dual-µC AND gate, capacitor charge estimator, AVAS sound-profile scheduler, MISRA C:2025 contracts | `UTP-CH-PEDP-SWE3-007` | Unit boundary, bit-flip, stuck-high/low, debounce and EDR rollover tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-PEDP-008` Code-level design | Static allocation, bounded loops, explicit init, dual-inverted AND check immediately before FET enable, MISRA C:2025 / CERT C | `UTP-CH-PEDP-SWE4-008` | Static analysis, MC/DC at ASIL D, unit fault-injection | `SF-CH-003`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-PEDP-DOM-001`, `ATP-CH-PEDP-SYS1-001`, `ATP-CH-PEDP-SWE1-005` | `DOM-CH-PEDP-001`, `SYS1-CH-PEDP-001`, `SWE1-CH-PEDP-005` | **Implements**: `REQ-PEDP-FUN-001`, `REQ-PEDP-PERF-002`, `REQ-PEDP-DIA-001` | `**Status**: Approved` on `SYS.1` and `SWE.1` | Pedestrian impact and AVAS acoustic tests pass; `UC-CH-PEDP-001..006` accepted |
| System | `STP-CH-PEDP-HAZ-002`, `STP-CH-PEDP-SYS2-003`, `STP-CH-PEDP-HWE-004` | `HAZ-CH-PEDP-002`, `SYS2-CH-PEDP-003`, `HWE-CH-PEDP-004` | **Implements**: `HAZ-CH-PEDP-002`, `SYS2-CH-PEDP-003`, `HWE-CH-PEDP-004` | `**Status**: Approved` on `HWE` | Dual-µC AND independence and `10^-8 /h` model closed; battery-cut, FFI and sensor fault injection passes |
| Integration | `ITP-CH-PEDP-SWE2-006` | `SWE2-CH-PEDP-006` | **Implements**: `SWE1-CH-PEDP-005`, `SWE2-CH-PEDP-006` | `**Status**: Approved` on `SWE.2` | E2E/SecOC verdict matrix, ZCU-to-ACU confidence boundary and UDS interlocks verified |
| Unit | `UTP-CH-PEDP-SWE3-007`, `UTP-CH-PEDP-SWE4-008` | `SWE3-CH-PEDP-007`, `SWE4-CH-PEDP-008` | **Implements**: `SWE3-CH-PEDP-007`, `SWE4-CH-PEDP-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; MC/DC on firing guard; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-PEDP-001 with ATP-CH-PEDP-DOM-001"]
  SYS1["SYS.1 SYS1-CH-PEDP-001 with ATP-CH-PEDP-SYS1-001"]
  HAZ["HAZ-CH-PEDP-002 with STP-CH-PEDP-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-PEDP-003 with STP-CH-PEDP-SYS2-003"]
  HWE["HWE HWE-CH-PEDP-004 with STP-CH-PEDP-HWE-004"]
  SWE1["SWE.1 SWE1-CH-PEDP-005 with ATP-CH-PEDP-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-PEDP-006 with ITP-CH-PEDP-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-PEDP-007 with UTP-CH-PEDP-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-PEDP-008 with UTP-CH-PEDP-SWE4-008"]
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
  subgraph ZCU["ZCU-FL hardware-isolated partition"]
    SENSE["SWC-CH-PEDP-SENSE Impact and hinge sensing"]
    PART["SWC-CH-PEDP-PART FFI guard and AVAS mute"]
    AVAS["SWC-CH-PEDP-AVAS Acoustic alert synthesis"]
  end
  subgraph ACU["SAFETY-ISLAND dual-uC ACU"]
    PYRO["SWC-CH-PEDP-PYRO Dual-uC AND hood pyro gate"]
    FET["External safing FETs and 18 V deployment rail"]
    CAP["Fire-energy capacitor 100 to 200 ms"]
  end
  BUS["CAN FD E2E P05 plus SecOC"]
  BSP["WdgM Dem Dcm NvM HSM"]
  SENS["Bumper and hood hinge or lift sensors"]
  AMP["AVAS speaker amplifier"]
  HOOD["Active hood pyrotechnic actuator"]
  EDR["ECU-SY-EDR deployment record"]
  SENS --> SENSE
  SENSE --> PART
  PART --> AVAS
  AVAS --> AMP
  PART -- "CH_PEDP_ImpactConf" --> BUS
  BUS --> PYRO
  CAP --> FET
  PYRO -- "Dual-inverted AND confirmation" --> FET
  FET --> HOOD
  HOOD --> EDR
  PART --> BSP
  AVAS --> BSP
  PYRO --> BSP
  BSP --> BUS
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-PEDP-SENSE` | Bumper/impact and hood hinge/lift sensor acquisition, plausibility and pedestrian impact confidence | ASIL D | 2 ms | `ZCU-FL` MPU-isolated ASIL-D partition; `R_SensorAcq`, `R_PedConf`, `R_NonPedReject` |
| `SWC-CH-PEDP-PYRO` | ACU-side hood pyro firing gate: dual-µC AND, safing sensor agreement, inverted FET enable and capacitor supervision | ASIL D | 2 ms | ACU main + safety µC ASIL-D partitions; `R_SafingCheck`, `R_AndGate`, `R_CapMon` |
| `SWC-CH-PEDP-AVAS` | Speed-dependent acoustic signature synthesis and amplifier health supervision | QM–ASIL A | 10 ms | `ZCU-FL` QM–ASIL A partition; `R_SpeedProfile`, `R_AmpMon`, `R_SafeMute` |
| `SWC-CH-PEDP-PART` | MPU/WCET/DMA FFI supervision, `CH_PEDP_ImpactConf` E2E/SecOC protection, UDS interlocks and AVAS mute control | ASIL D / SEC | 5 ms / event | `ZCU-FL` ASIL-D partition + HSM-backed SecOC; `R_FfiCheck`, `R_E2EProtect`, `R_UdsDispatch` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-PEDP-SENSE` — Impact and Hinge Sensing

**Architecture & responsibility.** `R_SensorAcq` reads bumper impact accelerometers/pressure tubes and hood hinge/lift sensors over PSI5 two-wire satellite links or isolated analogue channels; `R_PedConf` correlates impact location, rise time, velocity-change proxy and hood state to produce `CH_PEDP_ImpactConf`; `R_NonPedReject` suppresses curb, pothole and post impacts and writes SOTIF triggering-condition metadata [R5].

```mermaid
flowchart TD
  A["Bumper impact sensors PSI5 or analogue"] --> B["R_SensorAcq plausibility"]
  C["Hood hinge and lift sensors"] --> B
  B --> D["R_PedConf multi-sensor correlation"]
  E["Variant impact calibration DIDs"] --> D
  D --> F{"Pedestrian impact confidence above threshold"}
  F -- "Yes" --> G["CH_PEDP_ImpactConf to PART E2E P05 SecOC"]
  F -- "No" --> H["R_NonPedReject and SOTIF triggering log"]
  B --> I{"Sensor dropout or CRC error"}
  I -- "Yes" --> J["Degraded confidence and Dem B0003 illustrative"]
```

**Decision flowchart (impact acceptance and reject).**

```mermaid
flowchart TD
  S["2 ms sensing cycle"] --> A{"Sensor CRC and range OK"}
  A -- "No" --> Z["Degraded or inhibited confidence and B0003"]
  A -- "Yes" --> B{"PART FFI_OK and variant hood enabled"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Impact signature matches pedestrian window"}
  C -- "No" --> D["Reject and log non-pedestrian trigger"]
  C -- "Yes" --> E{"Hood currently unlatched"}
  E -- "Yes" --> D
  E -- "No" --> F["Publish CH_PEDP_ImpactConf to ACU"]
```

**Sequence diagram (impact confidence to ACU).**

```mermaid
sequenceDiagram
  participant SEN as Bumper and hood sensors
  participant SNS as SWC-CH-PEDP-SENSE
  participant PRT as SWC-CH-PEDP-PART
  participant ACU as SWC-CH-PEDP-PYRO in ACU
  participant EDR as ECU-SY-EDR
  SEN->>SNS: Impact pulse and hood latch state
  Note over SEN,SNS: Inject curb-strike high g pulse
  SNS->>SNS: R_NonPedReject multi-sensor correlation
  SNS--xPRT: No pedestrian confidence and SOTIF log
  Note over SEN,SNS: Inject pedestrian impact signature
  SNS->>PRT: CH_PEDP_ImpactConf above threshold
  PRT->>ACU: E2E P05 plus SecOC confidence PDU
  ACU->>ACU: Dual-uC AND gate and safing check
  ACU->>EDR: Hood deployment time 0 to 250 ms
```

**Interface / calibration / failure modes.** IN: bumper accel/pressure, hood hinge/lift, variant DID; OUT: `CH_PEDP_ImpactConf`, sensor health. Calibration: `PedImpactWindow`, `NonPedRejectDebounceMs` *(illustrative)*, `PedConfThreshold` *(assumption)*. Failure: sensor dropout/CRC → `B0003` *(illustrative)* and inhibited confidence; FFI loss → `B0004` *(illustrative)* and AVAS mute.

### 5.2 `SWC-CH-PEDP-PYRO` — Dual-µC AND Hood Pyro Gate Inside ACU

**Architecture & responsibility.** Executes inside the `SAFETY-ISLAND` dual-µC ACU, sharing the certified safing sensors, two isolated 18 V deployment voltage regulators and 100–200 ms fire-energy capacitors with airbag and belt-tensioner loops [R6]. `R_SafingCheck` verifies independent safing sensor agreement and hood-loop resistance; `R_AndGate` requires main-µC deployment verdict AND safety-µC safing confirmation AND `CH_PEDP_ImpactConf` authenticated AND dual-inverted enable flags; `R_CapMon` supervises capacitor charge and deployment rail.

```mermaid
flowchart TD
  A["Authenticated CH_PEDP_ImpactConf E2E P05 SecOC"] --> B["R_AndGate dual-uC AND"]
  C["Main ACU uC pedestrian verdict"] --> B
  D["Safety uC safing sensor confirmation"] --> B
  E["Dual-inverted enable flags"] --> B
  F["Fire capacitor and 18 V rail"] --> G["R_CapMon"]
  G --> B
  B -- "No" --> H["Safing FETs closed off and B0005 illustrative"]
  B -- "Yes" --> I["External safing FETs open inside ACU"]
  I --> J["Active hood pyro actuator"]
  J --> K["EDR deployment-time capture"]
```

**State machine (hood firing loop supervision).**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "LOCKOUT_FAULT" as LOCKOUT_FAULT
  state "CONFIRMING" as CONFIRMING
  state "FIRE_ENABLED" as FIRE_ENABLED
  state "DEPLOYED" as DEPLOYED
  state "SERVICE_RESET" as SERVICE_RESET
  [*] --> ARMED
  ARMED --> CONFIRMING: Authenticated impact confidence above threshold
  ARMED --> LOCKOUT_FAULT: Capacitor squib loop or safing fault
  CONFIRMING --> FIRE_ENABLED: Dual-uC AND and inverted enable valid
  CONFIRMING --> ARMED: Non-pedestrian rejection
  FIRE_ENABLED --> DEPLOYED: External safing FETs open
  DEPLOYED --> SERVICE_RESET: EDR sealed and pyro lockout
  LOCKOUT_FAULT --> SERVICE_RESET: Fault stored and lockout latched
  SERVICE_RESET --> ARMED: Authenticated UDS 0x29 reset and 0x14 clear
```

**Failure modes / DTC / UDS:** capacitor charge fail → `B0002` *(illustrative)*; hood pyro short/open or resistance out of range → `B0001` *(illustrative)*; safing disagreement or inverted-flag correlation → `B0005` *(illustrative)*; market-disabled hood command → `B0010` *(illustrative)*. All pyro diagnostic routines abort if vehicle speed `> 0` or safing not verified [R2].

### 5.3 `SWC-CH-PEDP-AVAS` — Acoustic Alert in QM–ASIL A Domain

**Architecture & responsibility.** `R_SpeedProfile` synthesizes a speed-dependent acoustic signature for low-speed electric operation under UN R10 and local sound regulations [R4]; `R_AmpMon` monitors speaker impedance, amplifier current and thermal state; `R_SafeMute` drives a hardware mute path asserted by `SWC-CH-PEDP-PART` on partition, supply or safety-lockout faults, ensuring a failsilent acoustic state without affecting ACU pyro loops.

```mermaid
flowchart TD
  A["Vehicle speed and drive-ready state"] --> B["R_SpeedProfile acoustic synthesis"]
  C["Market AVAS calibration DID"] --> B
  B --> D{"PART permits acoustic output"}
  D -- "No" --> E["R_SafeMute hardware mute"]
  D -- "Yes" --> F["R_AmpMon impedance and thermal check"]
  F -- "Fault" --> E
  F -- "OK" --> G["AVAS amplifier and speaker"]
  E --> H["CH_PEDP_AVAS_State to cluster"]
  G --> H
```

**Failure modes / DTC / UDS:** amplifier short/open or over-temperature → safe mute and `B0020` *(illustrative)*; partition FFI violation → hardware mute, `B0004` *(illustrative)*; AVAS calibration CRC mismatch → default market profile and `C1A07` *(illustrative)*.

### 5.4 `SWC-CH-PEDP-PART` — ZCU Partition Guard, E2E and Diagnostics

Implements MPU/WCET/DMA FFI supervision for the `ZCU-FL` ASIL-D sensing partition against QM zonal and AVAS software [R1][R2]; protects `CH_PEDP_ImpactConf` and status PDUs with E2E Profile 5 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) and SecOC MAC/freshness over big-endian `DataToAuthenticator` [R3]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026 [R11]. `0x31` hood-loop self-test is interlocked to speed zero and safing verified, and pyro lockout clears only after an authenticated service reset [R2].

Failure modes: E2E CRC/counter or SecOC freshness failure → drop confidence PDU, `U0121` *(canonical)*, security event `0x19 0x30` *(illustrative)*, inhibit hood confidence without suppressing ACU airbag deployment; FFI violation → mute AVAS, inhibit confidence and latch `B0004` *(illustrative)*.

---

## 6. Timing View (End-to-End Pedestrian Impact)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| Bumper/hinge sensor decode and plausibility | 2 ms | `SENSE` | CRC/parity + range check [R7] |
| Multi-sensor pedestrian discrimination and confidence | 8 ms *(illustrative)* | `SENSE` | Non-pedestrian rejection + SOTIF log [R5] |
| E2E P05 + SecOC transport `ZCU-FL` to ACU | 1 ms | `PART` | Counter/freshness verdict |
| ACU dual-µC AND gate + safing FET drive | 2–3 ms [R9] | `PYRO` | Dual-inverted XOR, safing sensor, capacitor [R6] |
| Fire-energy capacitor autarky | 100–200 ms [R6] | ACU hardware | Charge diagnostic `B0002` |
| EDR deployment-time capture | 0–250 ms, `+/-2 ms`, 1 ms resolution [R9][R10] | ACU / `ECU-SY-EDR` | Sealed record after authenticated reset |

Unintended-deployment FTTI 10 ms *(illustrative)* is bounded by the dual-µC AND gate and probabilistic model-checking evidence `10^-8 /h` [R6]; AVAS runs on a decoupled 10 ms QM–ASIL A cycle with hardware mute.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **G4/G7 closure — pyro firing inside dual-µC ACU.** Production airbag control units are self-contained dual-microcontroller safety islands with AND-gated firing decisions, external safing FETs, independent deployment voltage regulators and 100–200 ms autarkic capacitors at nominal 18 V [R6]. Pedestrian protection active-hood actuators are pyrotechnic or spring-driven and must be safed like squib loops; public crash-sensing literature treats pedestrian impact detection as a satellite-sensor input to the ACU [R3][R7]. `SWC-CH-PEDP-PYRO` therefore executes inside the ACU; `ZCU-FL` publishes confidence/status only and never energises a pyro FET directly.
2. **ZCU ASIL-D partition needs evidence.** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration verification [R1][R2]. `SWC-CH-PEDP-PART` and `REQ-PEDP-SAF-002` make MPU/WCET/DMA/linker evidence an explicit gate for the `ZCU-FL` sensing partition and its coexistence with QM AVAS.
3. **AVAS regulatory scope.** UN R10 covers EMC for acoustic and electronic components and local sound-pressure/frequency regulations govern AVAS profiles [R4]; numeric AVAS emission levels are market-specific and deliberately not asserted here.
4. **EDR and diagnostic lockout.** 49 CFR 563.5 and UNECE GRSG define deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; D2 `REQ-CH-DIA-004` requires tamper-evident pre-crash snapshots to `ECU-SY-EDR` and pyro diagnostic disable until an authenticated service reset, implemented in `REQ-PEDP-DIA-003`.
5. **UN R100 post-crash coupling.** Confirmed pedestrian/crash events may require HV isolation and braking availability coordination with `ECU-EN-PWR`, `ECU-CH-EBCM` and `ECU-CH-EPB` [R8]; this dossier keeps AVAS mute and pyro lockout independent of HV state.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA and dual-µC probabilistic model; pedestrian impact discriminator vs curb/pothole/animal SOTIF triggering catalogue; bumper/hood sensor topology, PSI5 Data IDs and CRC/parity handling; hood-lift energy and capacitor sizing over -40 to +85 °C; squib resistance windows; market AVAS sound profiles and thresholds; UDS DID/routine interlocks; `ZCU-FL` MPU/WCET/DMA FFI evidence.

---

## References

- [R1] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R2] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.5, §4 (G4, G7, G14) and §5 (items 9, 10), accessed 2026-12-26.
- [R4] [UNECE — UN R10 EMC and vehicle regulations portal](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26. EMC basis for AVAS and pedestrian sensor electronics; local market sound regulations apply for acoustic levels.
- [R5] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26. Functional insufficiencies and triggering conditions for pedestrian impact discrimination without E/E fault.
- [R6] [Airbag Control Unit dual-microcontroller and capacitor reserve](https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf), [Denso Ten — Development of the electronic safing system for airbag ECUs](https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf), [University of Konstanz — Probabilistic FMEA of an airbag system](https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf), and [ST L9690 ASIL-D airbag IC](https://www.st.com/en/automotive-analog-and-power/l9690.html), accessed 2026-12-26. Dual-µC AND gating, 100–200 ms capacitor reserve, nominal 18 V deployment rail, external safing FETs, `10^-8 /h` ASIL D hazard rate.
- [R7] [PSI5 overview and data link layer](https://www.psi5.org/overview), [Bosch SMA886 satellite accelerometer](https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886), and [Infineon AURIX TC4x PSI5 peripheral training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf), accessed 2026-12-26. Two-wire 125/189 kbps, 8–24 data bits, parity or 3-bit CRC, 1 µs timestamp.
- [R8] [UNECE — UN Regulation No. 100 Rev.3 (electric powertrain safety)](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf), accessed 2026-12-26.
- [R9] [NASA — Advanced Air Bag Technology Assessment](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf), accessed 2026-12-26. Sensing 10–15 ms, inflator 2–3 ms, bag fill ~30 ms.
- [R10] [US eCFR 49 CFR 563.5 EDR definitions](https://www.ecfr.gov/current/title-49/section-563.5) and [UNECE GRSG EDR performance elements](https://unece.org/fileadmin/DAM/trans/doc/2020/wp29grsg/GRSG-118-13e.pdf), accessed 2026-12-26. Deployment time 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

