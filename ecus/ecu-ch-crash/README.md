# ECU-CH-CRASH ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

# ECU-CH-CRASH — Crash and Restraint Sensor Interface ECU Deep Dossier

**Canonical ID:** `ECU-CH-CRASH` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `SAFETY-ISLAND` (dual-microcontroller Airbag Control Unit, `ECU-CH-SRS` + `ECU-CH-CRASH` functional split) · **Placement:** `EDGE` · **Safety target:** ASIL D *(illustrative pending OEM HARA; dual-uC probabilistic model target `10^-8 /h` [R6])*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** ISO 26262:2018 Parts 4/5/6/9, PSI5 V1.3/V2.1, 49 CFR 563.5 (EDR), UNECE GRSG EDR, UN R100 Rev.3 (post-crash HV), ISO 14229-1:2026, ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series, UN R10 / LV 124  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-CRASH` is the ASIL-D crash-sensing and classification function inside the production **dual-microcontroller Airbag Control Unit (ACU)**. It acquires two-wire PSI5 satellite accelerometers (front, side and pressure sensors) plus ACU-internal longitudinal/lateral accelerometers and a safing sensor, performs crash discrimination in a main microcontroller, and feeds a safety microcontroller that holds an independent safing gate. **Pyro firing occurs only inside the dual-uC ACU boundary**: both microcontrollers must independently confirm a timely correlated crash event (AND-gated firing decision), external safing FETs open only when both controller outputs and the safing sensor agree, and a dedicated fire-energy capacitor provides 100–200 ms of autarkic operation with nominal 18 V deployment voltage if the vehicle battery is severed early in the crash [R6][R7]. This closes reality gaps G5 and G7: pyrotechnic loops are not driven by a body ZCU software partition [R3].

The `ECU-CH-CRASH` functional ID owns satellite acquisition, crash classification, the ACU safety interface and EDR deployment-time recording; `ECU-CH-SRS` owns squib/tensioner loop drive and firing capacitors in the same physical ACU. `ECU-CH-PED-PROT` hood pyro is treated as an additional safing-gated firing channel of this ACU, not a stand-alone pyro controller [R3][R7]. Irreversible deployment is blocked during all diagnostic routines unless vehicle speed is zero and safing is verified; post-crash states request HV isolation via `ECU-EN-PWR` under UN R100 and hold braking via `ECU-CH-EBCM`/`ECU-CH-EPB` [R4][R8].

Canonical SWCs from the D2 derivation: `SWC-CH-CRASH-PSI5`, `SWC-CH-CRASH-CLASS`, `SWC-CH-CRASH-IF`. This dossier derives those three plus `SWC-CH-CRASH-SAFING` (dual-µC AND gate and safing FET supervision) and `SWC-CH-CRASH-EDR` (deployment-time and pre-crash record) to make the dual-uC firing chain explicit.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-CRASH` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` dual-µC ACU; sensing-to-inflator decision stays local with no `HPC`/`ZCU` scheduler in the firing path | Sensing 10–15 ms, inflator command 2–3 ms, bag fill ~30 ms [R9] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable for pyro.** Only PSI5 satellite bus termination and sensor interfaces may be routed via regional gateways; firing FETs stay inside ACU | Reparenting pyro to a ZCU violates G4/G7 evidence [R3] |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC`/`ECU-CH-EBCM` consume post-crash brake-hold requests; `ECU-SY-OTA` orchestrates signed updates | No `HPC` dependency in crash discrimination or firing |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — dual-µC AND gate.** Main and safety microcontrollers with independent clocks, supplies, accelerometers and safing path; two isolated deployment voltage regulators | Dual-µC ACU achieves ASIL D for unintended deployment where single-µC does not [R6] |
| `G5` | Legacy certified black-box supplier algorithm | **PASS — certified ACU.** Certified crash-discrimination algorithm and ASIL-D airbag IC reused inside the ACU behind a secured CAN FD gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R1][R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND` dual-µC ACU; `ECU-CH-CRASH` + `ECU-CH-SRS` are two functional allocations in one physical enclosure | Catalogue §3, `G1`, `G4`, `G7` |
| SoC class | AURIX TC3x-class main µC + independent safety µC with lockstep, independent clock, separate deployment voltage regulators, HSM and PSI5 peripheral *(illustrative selection)* | Catalogue §3; [R6][R7] *(illustrative part class)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm`; safety µC runs partitioned ASIL-D safing supervisor | [R1][R6]; stack selection |
| External interfaces | Two independent PSI5 two-wire satellite channels (125 kbps, 189 kbps optional, 8–24 data bits + parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs MCU timestamp) [R7]; ACU internal accelerometers; CAN FD safety bus to `VDC`/`EBCM`/`EPB` and `ECU-EN-PWR`; squib/tensioner and active-hood pyro firing loops (inside ACU) [R6] | [R6][R7] |
| Supply voltage | 9–16 V nominal LV critical feed plus dedicated fire-energy capacitors providing **100–200 ms** autarkic operation; nominal **18 V** deployment rail with two fully isolated deployment voltage regulators [R6] | [R6] (production IC documentation) |
| Crash timing envelope | Sensing 10–15 ms; inflator signal 2–3 ms; bag inflation ~30 ms; 13 cm minus 30 ms criterion implies ~15–20 ms sensing at 48 km/h barrier; belt tensioner ~4 kN [R9] | [R9] (NASA EDR assessment) |
| EDR envelope | Deployment time range 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution; crash-test first-stage commands 2.5–17.5 ms [R9][R10] | [R9][R10] (49 CFR 563.5, EDR studies) |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with capacitor ESr derate at cold soak *(assumption)*; capacitor charge diagnostic latches `B0002` *(illustrative)* | *(assumption)* + [R6] |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 mechanical shock/vibration; no unintended squib firing during conducted transient or ESD test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | Unintended-deployment FTTI 10 ms *(illustrative)*; ASIL D tolerable hazard rate `10^-8 /h` cited for two-µC ACU probabilistic model [R6] | 10 ms *(illustrative)*; `10^-8 /h` [R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Full front/side/rear PSI5 satellite set, pedestrian bumper sensors and active-hood pyro channel; post-crash HV isolation | Enable `CH_PEDP_ImpactConf` routing to ACU hood firing channel; UN R100 HV disconnect request [R4] |
| `VAR-PSUV-001` (PSUV) | Higher mass crash pulse discrimination and rear-seat tensioner channels | Mass-dependent discriminator DID; dual-µC AND gate unchanged |
| `VAR-CVAN-001` (CVAN) | Frontal + side airbags and belt tensioners; pedestrian hood pyro omitted or market-gated | `PedHoodPyroEnable` bit cleared; hood loop reports `B0010` *(illustrative)* if commanded |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard straps; CRC mismatch inhibits all firing loops (`B0001` *(illustrative)*) while preserving EDR recording.

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-CRASH-001` | Frontal crash discrimination and firing | PSI5 satellites + internal accel + safing sensor | Main µC classifies, safety µC confirms safing, AND-gated dual-inverted FET fires squibs/tensioners within sensing+inflator budget [R6][R9] | `REQ-CRASH-FUN-002`, `REQ-CRASH-SAF-001` |
| `UC-CH-CRASH-002` | Side and rollover discrimination | Side satellite accel / pressure sensor | Zone-specific deployment or inhibit; no unintended opposite-side firing | `REQ-CRASH-FUN-003`, `REQ-CRASH-PERF-002` |
| `UC-CH-CRASH-003` | PSI5 satellite dropout or CRC error | Sensor wiring break / EMI | Satellite status fault, degraded discriminator or inhibited dependent firing loop, `B0003` *(illustrative)* | `REQ-CRASH-SAF-002`, `REQ-CRASH-DIA-002` |
| `UC-CH-CRASH-004` | Battery severed early in crash | Pyro capacitor autarky | 100–200 ms capacitor keeps dual-µC decision and 18 V deployment rail alive [R6] | `REQ-CRASH-ENV-002` |
| `UC-CH-CRASH-005` | Post-crash HV isolation and brake hold | Confirmed crash event | HV disconnect request to `ECU-EN-PWR` (UN R100), brake hold to `VDC`/`EBCM`, EDR snapshot [R4] | `REQ-CRASH-FUN-004`, `REQ-CRASH-DIA-003` |
| `UC-CH-CRASH-006` | Safing diagnostic and authenticated service | Workshop tester / OTA orchestrator | UDS `0x31` safing/capacitor self-test interlocked to speed zero and safing verified; `0x22` EDR read under `0x29` | `REQ-CRASH-DIA-001`, `REQ-CRASH-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 26 rows)

Reference tags `[R1]`–`[R11]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-CRASH-FUN-001` | Functional | Acquire dual parallel PSI5 satellite channels at 125 kbps (189 kbps optional), verify parity or 3-bit CRC and timestamp with 1 µs resolution [R7] | ASIL D / P0 | `UC-CH-CRASH-001`, `UC-CH-CRASH-003`; [R7] | PSI5 bus conformance + ITP | 001–003 |
| `REQ-CRASH-FUN-002` | Functional | Perform main-µC crash discrimination and safety-µC safing confirmation; AND-gated dual-inverted firing decision inside the ACU, with external safing FET interlock [R6] | ASIL D / P0 | `UC-CH-CRASH-001`; `REQ-CH-SAF-003` | HIL crash pulse replay + STP | 001 |
| `REQ-CRASH-FUN-003` | Functional | Classify frontal, side and rollover severity and select zone-specific squib/tensioner loops; inhibit loops outside their triggering conditions | ASIL D / P0 | `UC-CH-CRASH-002`; [R9] | Crash-pulse matrix ATP | 001, 002 |
| `REQ-CRASH-FUN-004` | Functional | On confirmed crash, request HV isolation via `ECU-EN-PWR` (UN R100), post-crash brake hold via `VDC`/`EBCM`/`EPB` and write tamper-evident EDR snapshot | ASIL D / P0 | `UC-CH-CRASH-005`; [R4] | Vehicle post-crash ATP | 005 |
| `REQ-CRASH-PERF-001` | Performance / timing | Complete sensing and discrimination within 10–15 ms and issue inflator command within 2–3 ms; bag inflation ~30 ms [R9] | ASIL D / P0 | `REQ-CH-PERF-002`; [R9] | Crash-pulse HIL + sled ATP | 001, 002 |
| `REQ-CRASH-PERF-002` | Performance / timing | Unintended-deployment FTTI 10 ms *(illustrative)* with dual-µC AND gating; ASIL D probabilistic target `10^-8 /h` class [R6] | ASIL D / P0 | `SF-CH-003`; [R6] | FTA/FMEDA + probabilistic model checking | 001, 002 |
| `REQ-CRASH-PERF-003` | Performance / timing | PSI5 frame rate 125 kbps nominal (189 kbps optional), 8–24 data bits + parity or 3-bit CRC, ~50 mA sensor quiescent + 20 mA data sink, 1 µs timestamp [R7] | ASIL D / P0 | `REQ-CH-IF-002`; [R7] | PSI5 physical-layer + ITP | 001, 003 |
| `REQ-CRASH-SAF-001` | Safety (ISO 26262) | Prevent unintended pyro firing: dual-µC AND decision, independent safing sensor gate, dual-inverted enable flags, external safing FETs and two isolated deployment voltage regulators [R6] | ASIL D / P0 | `SF-CH-003`; [R6] | Fault injection + probabilistic FMEA + STP | 001, 002 |
| `REQ-CRASH-SAF-002` | Safety (ISO 26262) | Detect PSI5 satellite dropout, CRC/parity error, stuck internal accelerometer and safing disagreement; inhibit affected firing loop and latch warning [R7] | ASIL D / P0 | `REQ-CH-SAF-003`; [R7] | Satellite fault injection + STP | 003 |
| `REQ-CRASH-SAF-003` | Safety (ISO 26262 / SOTIF) | Distinguish non-crash high acceleration (pothole, rough road, curb strike) from deployable crash via multi-sensor correlation and triggering-condition log to address functional insufficiency without E/E fault [R5] | ASIL D / P0 | `REQ-CH-SAF-004`; [R5] | Scenario-based SOTIF verification | 001, 002 |
| `REQ-CRASH-SEC-001` | Security (ISO/SAE 21434) | Authenticate post-crash CAN FD status and any external deployment-request or service PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator`) [R2] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R2] | STP fuzz + replay test | 005, 006 |
| `REQ-CRASH-SEC-002` | Security (ISO/SAE 21434) | Gate pyro loop diagnostic routines, discriminator calibration and EDR retrieval behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; sign OTA images under UN R156 01 series [R11] | SEC / P0 | `REQ-CH-SEC-002`, `REQ-CH-DIA-004`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-CRASH-SEC-003` | Security (ISO/SAE 21434) | Keep all squib firing independent of unauthenticated external commands; store keys and verify MAC in HSM; log security events without suppressing valid crash deployment | ASIL D / SEC / P0 | `REQ-CH-SEC-004`; [R6] | Fault-injection + log audit | 001, 006 |
| `REQ-CRASH-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP; `0x31` safing/capacitor routine aborts if speed `> 0` or safing not verified | P0 | `REQ-CH-DIA-001`, `REQ-CH-DIA-004` | UDS conformance + interlock test | 006 |
| `REQ-CRASH-DIA-002` | Diagnostics (ISO 14229) | Store DTC `B0001`–`B0050` family *(illustrative canonical ACU codes)* with freeze-frame DID on first confirmed fault; log PSI5 satellite dropout and squib resistance out of range | ASIL D / P0 | `B0001`–`B0050`; `REQ-CH-DIA-002` | Dem fault injection + STP | 003 |
| `REQ-CRASH-DIA-003` | Diagnostics (ISO 14229) | Record EDR deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; authenticate EDR retrieval and lock out pyro diagnostics until authenticated service reset | ASIL D / P0 | `REQ-CH-DIA-004`; [R9][R10] | EDR retrieval + tamper test | 005, 006 |
| `REQ-CRASH-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits firing loops (`B0001`) while keeping EDR active | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-CRASH-CFG-002` | Configuration / variant | Load variant-specific discriminator thresholds, satellite topology and enabled pyro channels from signed calibration DIDs; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; *(calibration policy)* | DID write/verify ITP | 001–003 |
| `REQ-CRASH-CFG-003` | Configuration / variant | Gate pedestrian hood pyro channel by `PedHoodPyroEnable` feature bit and variant market DID; `VAR-CVAN-001` reports `B0010` *(illustrative)* on hood command | ASIL D / P1 | `REQ-CH-CFG-003`; [R3] | Variant + security ITP | 002, 006 |
| `REQ-CRASH-IF-001` | Interface | ACU status, post-crash brake hold and HV-isolation request PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` [R2] | ASIL D / P0 | `REQ-CH-IF-001`; [R2] | E2E verdict-matrix ITP | 004, 005 |
| `REQ-CRASH-IF-002` | Interface | PSI5 two-wire unshielded link carries power and Manchester-encoded current-modulated data at 125 kbps (189 kbps optional); external satellite sensor range `+/-120/240/480 g` class *(production sensor family [R7])* | ASIL D / P0 | `REQ-CH-IF-002`; [R7] | PSI5 physical-layer ITP | 001, 003 |
| `REQ-CRASH-IF-003` | Interface | Publish `CH_CRASH_Pulse`, `CH_CRASH_Class`, `CH_CRASH_FireCmd`, `CH_CRASH_HVIsolateReq`, `CH_CRASH_EDRReady` to `VDC`, `EBCM`, `EPB` and `ECU-EN-PWR`; timeout 2 cycles *(illustrative)* | ASIL D / P0 | `REQ-CH-IF-003`; [R4] | Network trace + ITP | 005 |
| `REQ-CRASH-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 electrical/mechanical stress; no unintended firing during conducted transient, ESD or vibration test | ASIL D / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–006 |
| `REQ-CRASH-ENV-002` | Environmental / EMC / thermal / power | Fire-energy capacitor storage sized for 100–200 ms autarkic operation; nominal 18 V deployment rail, two fully isolated deployment voltage regulators, capacitor charge diagnostics [R6] | ASIL D / P0 | `HWE-CH-001`; [R6] | Battery-cut sled ATP + STP | 004 |
| `REQ-CRASH-ENV-003` | Environmental / EMC / thermal / power | Capacitor ESR and squib-loop resistance derate across -40 to +85 °C ambient *(assumption)*; start-up charge timeout latches `B0002` *(illustrative)* and inhibits deployment without hiding crash logging | ASIL D / P1 | `REQ-CH-ENV-003`; *(assumption)* + [R6] | Thermal chamber + ATP | 004, 006 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). `**Status**: Approved` gates every development artefact `DOM-CH-CRASH-001`, `SYS1-CH-CRASH-001`, `HAZ-CH-CRASH-002`, `SYS2-CH-CRASH-003`, `HWE-CH-CRASH-004`, `SWE1-CH-CRASH-005`, `SWE2-CH-CRASH-006`, `SWE3-CH-CRASH-007`, `SWE4-CH-CRASH-008` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-CRASH-001` Domain intent | Crash discrimination and pyro firing are confined to a dual-µC ACU safety island with PSI5 satellites, independent safing and autarkic fire energy | `ATP-CH-CRASH-DOM-001` | Architecture review against G1/G4/G5/G7 and UN R100 interface | `DOM-CH-001`; [R3][R4][R6] |
| `SYS.1` | `SYS1-CH-CRASH-001` System requirements | `SG-CH-03` prevent unintended deployment and missed deployment, ASIL D; sensing 10–15 ms, inflator 2–3 ms, capacitor 100–200 ms, EDR 0–250 ms [R6][R9] | `ATP-CH-CRASH-SYS1-001` | Crash sled/proving-ground acceptance, HARA sign-off | `REQ-CH-SAF-003`, `REQ-CH-DIA-004`; [R9][R10] |
| `HAZ` | `HAZ-CH-CRASH-002` HARA and FTA | Hazards: unintended airbag/pedestrian-hood deployment, missed deployment, safing disagreement, PSI5 common-cause loss, capacitor depletion, malicious firing command | `STP-CH-CRASH-HAZ-002` | HARA/FTA/FMEDA and probabilistic dual-µC model review (`10^-8 /h` class) | `SF-CH-003`; [R6] |
| `SYS.2` | `SYS2-CH-CRASH-003` System allocation and TSR | Allocate PSI5/CLASS/IF/SAFING/EDR inside dual-µC ACU; define main/safety µC independence, safing FET gate and post-crash interfaces | `STP-CH-CRASH-SYS2-003` | HIL crash pulse, satellite dropout and dual-µC disagreement injection | `SYS2-CH-FUN-004`; [R6][R7] |
| `HWE` | `HWE-CH-CRASH-004` Hardware requirements | Main + safety µC with independent clock/supply, internal accel + safing sensor, two PSI5 channels, two isolated 18 V deployment regulators, capacitors, external safing FETs, squib drivers | `STP-CH-CRASH-HWE-004` | FMEDA, pin/power/capacitor fault injection, battery-cut test | `HWE-CH-001`; [R6][R7] |
| `SWE.1` | `SWE1-CH-CRASH-005` Software requirements / SSR | PSI5 CRC/parity and timestamp checks, crash discriminator, independent safing gate, dual-inverted AND firing, EDR timing and UDS diagnostic interlocks | `ATP-CH-CRASH-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `SF-CH-003` |
| `SWE.2` | `SWE2-CH-CRASH-006` Software architecture | Five AUTOSAR CP SWCs split across main µC and safety µC with isolated RTE/VFB ports, Dem/Dcm/WdgM integration and HSM-backed SecOC | `ITP-CH-CRASH-SWE2-006` | Cross-µC integration, scheduling trace, WCET, E2E/SecOC test | `SWE2-CH-FUN-004`; [R2][R6] |
| `SWE.3` | `SWE3-CH-CRASH-007` Module / detailed design | Crash-discrimination state machine, PSI5 frame validation, dual-µC AND gate, capacitor charge estimator, EDR deployment-time capture, MISRA C:2025 contracts | `UTP-CH-CRASH-SWE3-007` | Unit boundary, bit-flip, stuck-high/low, timestamp rollover tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-CRASH-008` Code-level design | Static allocation, bounded loops, explicit init, dual-inverted AND check immediately before FET enable, MISRA C:2025 / CERT C | `UTP-CH-CRASH-SWE4-008` | Static analysis, MC/DC at ASIL D, unit fault-injection | `SF-CH-003`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-CRASH-DOM-001`, `ATP-CH-CRASH-SYS1-001`, `ATP-CH-CRASH-SWE1-005` | `DOM-CH-CRASH-001`, `SYS1-CH-CRASH-001`, `SWE1-CH-CRASH-005` | **Implements**: `REQ-CRASH-FUN-002`, `REQ-CRASH-PERF-001`, `REQ-CRASH-DIA-003` | `**Status**: Approved` on `SYS.1` and `SWE.1` | Sled and proving-ground crash matrix passes; `UC-CH-CRASH-001..006` accepted |
| System | `STP-CH-CRASH-HAZ-002`, `STP-CH-CRASH-SYS2-003`, `STP-CH-CRASH-HWE-004` | `HAZ-CH-CRASH-002`, `SYS2-CH-CRASH-003`, `HWE-CH-CRASH-004` | **Implements**: `HAZ-CH-CRASH-002`, `SYS2-CH-CRASH-003`, `HWE-CH-CRASH-004` | `**Status**: Approved` on `HWE` | Dual-µC independence and probabilistic target closed; battery-cut and PSI5 fault injection passes |
| Integration | `ITP-CH-CRASH-SWE2-006` | `SWE2-CH-CRASH-006` | **Implements**: `SWE1-CH-CRASH-005`, `SWE2-CH-CRASH-006` | `**Status**: Approved` on `SWE.2` | E2E/SecOC verdict matrix, cross-µC AND gating and UDS interlocks verified |
| Unit | `UTP-CH-CRASH-SWE3-007`, `UTP-CH-CRASH-SWE4-008` | `SWE3-CH-CRASH-007`, `SWE4-CH-CRASH-008` | **Implements**: `SWE3-CH-CRASH-007`, `SWE4-CH-CRASH-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; MC/DC on firing guard; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-CRASH-001 with ATP-CH-CRASH-DOM-001"]
  SYS1["SYS.1 SYS1-CH-CRASH-001 with ATP-CH-CRASH-SYS1-001"]
  HAZ["HAZ-CH-CRASH-002 with STP-CH-CRASH-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-CRASH-003 with STP-CH-CRASH-SYS2-003"]
  HWE["HWE HWE-CH-CRASH-004 with STP-CH-CRASH-HWE-004"]
  SWE1["SWE.1 SWE1-CH-CRASH-005 with ATP-CH-CRASH-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-CRASH-006 with ITP-CH-CRASH-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-CRASH-007 with UTP-CH-CRASH-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-CRASH-008 with UTP-CH-CRASH-SWE4-008"]
  TRACE["Bidirectional traceability and safety assessment"]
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
  SAT["PSI5 satellite accelerometers and pressure sensors"]
  INT["ACU internal accelerometers and safing sensor"]
  PSI5["SWC-CH-CRASH-PSI5 Dual channel frame validation"]
  CLASS["SWC-CH-CRASH-CLASS Main MCU crash discrimination"]
  SAFE["SWC-CH-CRASH-SAFING Safety MCU safing and AND gate"]
  EDR["SWC-CH-CRASH-EDR Deployment time and pre-crash snapshot"]
  IF["SWC-CH-CRASH-IF E2E P05 SecOC UDS"]
  RTE["AUTOSAR CP RTE on main and safety MCU"]
  BSP["WdgM Dem Dcm NvM HSM fire capacitors"]
  FET["External safing FETs and squib drivers inside ACU"]
  PYRO["Airbag belt tensioner and active hood pyro"]
  VEH["VDC EBCM EPB and ECU-EN-PWR"]
  SAT --> PSI5
  INT --> CLASS
  INT --> SAFE
  PSI5 --> RTE
  RTE --> CLASS
  RTE --> SAFE
  RTE --> EDR
  RTE --> IF
  CLASS -- "Deployment verdict" --> SAFE
  SAFE -- "AND confirmation and dual-inverted enable" --> FET
  FET --> PYRO
  PYRO --> EDR
  EDR --> IF
  CLASS --> BSP
  SAFE --> BSP
  EDR --> BSP
  IF --> BSP
  BSP --> RTE
  IF -- "Post-crash status E2E SecOC" --> VEH
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-CRASH-PSI5` | Dual PSI5 channel frame acquisition, parity/3-bit CRC check, 1 µs timestamp and satellite health | ASIL D | 1 ms / event | Main µC ASIL-D partition; `R_Psi5Rx`, `R_FrameCrc`, `R_SatHealth` |
| `SWC-CH-CRASH-CLASS` | Main-µC crash discrimination, severity/zone classification and non-crash rejection | ASIL D | 2 ms | Main µC ASIL-D partition; `R_PulseFilter`, `R_Discriminate`, `R_ZoneSelect` |
| `SWC-CH-CRASH-SAFING` | Safety-µC independent safing gate, dual-µC AND decision, dual-inverted FET enable and capacitor supervision | ASIL D | 2 ms | Safety µC ASIL-D partition; `R_SafingCheck`, `R_AndGate`, `R_CapMon` |
| `SWC-CH-CRASH-IF` | E2E P05/SecOC protection, post-crash/hv-isolation interface, UDS `0x31` interlocks and Dem dispatch | ASIL D / SEC | 10 ms / event | Main µC ASIL-D + HSM-backed SecOC; `R_E2ECheck`, `R_UdsDispatch`, `R_PostCrashTx` |
| `SWC-CH-CRASH-EDR` | Deployment-time recording (0–250 ms, `+/-2 ms`, 1 ms resolution) and tamper-evident pre-crash snapshot | ASIL D | Event / 10 ms | Safety µC ASIL-D partition; `R_TimeCapture`, `R_SnapshotStore`, `R_EdrLock` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-CRASH-PSI5` — Dual-Channel PSI5 Acquisition

**Architecture & responsibility.** `R_Psi5Rx` reads two independent parallel PSI5 channels (125 kbps nominal, 189 kbps optional) carrying power and Manchester-encoded current-modulated data over two unshielded wires [R7]. `R_FrameCrc` validates 8–24 data bits plus parity or 3-bit CRC; `R_SatHealth` monitors ~50 mA quiescent current and +20 mA logic-high sink current per satellite, time-stamping frames with 1 µs MCU resolution.

```mermaid
flowchart TD
  A["PSI5 channel A two-wire satellites"] --> B["R_Psi5Rx A Manchester decode"]
  C["PSI5 channel B two-wire satellites"] --> D["R_Psi5Rx B Manchester decode"]
  B --> E["R_FrameCrc parity or 3-bit CRC"]
  D --> E
  F["Satellite current and timing monitor"] --> G["R_SatHealth dropout and sink current"]
  E --> H{"Frame valid and within timing window"}
  H -- "Yes" --> I["Timestamped satellite accel to CLASS and SAFING"]
  H -- "No" --> J["Drop frame and Dem B0003 illustrative"]
  G --> K["Satellite status vector to CLASS"]
```

**Decision flowchart (satellite validation and fail-safe).**

```mermaid
flowchart TD
  S["1 ms PSI5 supervision"] --> A{"Channel A and B frame CRC OK"}
  A -- "No" --> B{"Single channel lost"}
  B -- "Yes" --> C["Degraded discriminator and B0003"]
  B -- "No" --> D["Inhibit dependent firing loops and B0003"]
  A -- "Yes" --> E{"Satellite current within 50 mA plus 20 mA window"}
  E -- "No" --> D
  E -- "Yes" --> F{"Timestamp delta within window"}
  F -- "No" --> C
  F -- "Yes" --> G["Publish validated satellite pulse data"]
```

**Sequence diagram (satellite dropout).**

```mermaid
sequenceDiagram
  participant SAT as PSI5 satellite accelerometer
  participant PSI as SWC-CH-CRASH-PSI5
  participant CLS as SWC-CH-CRASH-CLASS
  participant SAF as SWC-CH-CRASH-SAFING
  participant DEM as Dem
  SAT->>PSI: Manchester frames 125 kbps with 3-bit CRC
  PSI->>CLS: Timestamped acceleration 1 us resolution
  PSI->>SAF: Satellite health vector
  Note over SAT,PSI: Inject satellite wiring break
  SAT--xPSI: No frames and sink current absent
  PSI->>DEM: Report B0003 satellite dropout illustrative
  PSI->>CLS: Satellite NOT_OK degraded discriminator
  CLS->>SAF: Inhibit dependent deployment zone
```

**Interface / calibration / failure modes.** IN: two PSI5 channels, satellite current sense; OUT: timestamped acceleration pulses, `CH_CRASH_SatHealth`. Calibration: `Psi5Baud` 125/189 kbps [R7], `FrameTimeoutMs` *(assumption)*, `SinkCurrentThreshMa` 20 [R7]. Failure: CRC/parity error → drop frame + `B0003` *(illustrative)*; dual-channel loss → inhibit satellite-dependent firing loops while internal accelerometers continue EDR logging.

### 5.2 `SWC-CH-CRASH-CLASS` — Main-µC Crash Discrimination

**Architecture & responsibility.** `R_PulseFilter` integrates internal accelerometer and validated satellite pulses; `R_Discriminate` compares severity/duration/velocity-change features against signed calibration curves; `R_ZoneSelect` maps the classification to frontal, side, rollover and belt-tensioner channels. Non-crash high-g events (potholes, curb strikes) are rejected via multi-sensor correlation and triggering-condition logging (SOTIF) [R5].

```mermaid
flowchart TD
  A["Internal accelerometers and PSI5 pulses"] --> B["R_PulseFilter integration and feature extraction"]
  C["Crash discriminator calibration DIDs"] --> D["R_Discriminate severity and velocity change"]
  B --> D
  D --> E{"Deployable crash confirmed"}
  E -- "No" --> F["No firing and SOTIF triggering-condition log"]
  E -- "Yes" --> G["R_ZoneSelect front side rollover tensioner"]
  G --> H["Deployment verdict to SAFING and EDR"]
```

**State machine (crash discrimination).**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "PRE_CRASH_MONITOR" as PRE_CRASH_MONITOR
  state "CRASH_CONFIRMING" as CRASH_CONFIRMING
  state "DEPLOY_VERDICT" as DEPLOY_VERDICT
  state "NO_DEPLOY_LOG" as NO_DEPLOY_LOG
  state "POST_CRASH" as POST_CRASH
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> ARMED
  ARMED --> PRE_CRASH_MONITOR: Self test and capacitor charge pass
  PRE_CRASH_MONITOR --> CRASH_CONFIRMING: Threshold crossed within 10 to 15 ms illustrative
  CRASH_CONFIRMING --> DEPLOY_VERDICT: Multi-sensor severity confirmed
  CRASH_CONFIRMING --> NO_DEPLOY_LOG: Non-crash high g rejected
  DEPLOY_VERDICT --> POST_CRASH: AND gate fired and EDR written
  NO_DEPLOY_LOG --> PRE_CRASH_MONITOR: Triggering condition stored
  POST_CRASH --> SERVICE_LOCKOUT: HV isolation brake hold and pyro lockout
  SERVICE_LOCKOUT --> ARMED: Authenticated service reset and diagnostics clear
```

**Failure modes / DTC / UDS:** discriminator calibration CRC fail → inhibit firing and `B0001` *(illustrative)*; internal accel stuck → `B0004` *(illustrative)* and `0x19 0x02`; non-crash false-trigger condition → SOTIF log + `0x22` DID.

### 5.3 `SWC-CH-CRASH-SAFING` — Safety-µC Safing and Dual-µC AND Gate

**Architecture & responsibility.** Runs on the independent safety microcontroller with its own clock, supply and accelerometer/safing-sensor input. `R_SafingCheck` verifies safing sensor agreement, capacitor charge and squib-loop resistance; `R_AndGate` requires `MainVerdict == FIRE` AND `SafetySafing == OK` AND dual-inverted hardware enable flags before asserting external safing FETs; `R_CapMon` verifies 100–200 ms autarkic fire energy and nominal 18 V deployment rail [R6].

```mermaid
flowchart TD
  A["Independent safety MCU accel and safing sensor"] --> B["R_SafingCheck"]
  C["Fire capacitor charge and 18 V rail"] --> D["R_CapMon"]
  E["Main MCU deployment verdict"] --> F{"R_AndGate dual-MCU AND"}
  B --> F
  D --> F
  G["Dual-inverted hardware enable flags"] --> F
  F -- "No" --> H["External safing FETs closed off and no firing"]
  F -- "Yes" --> I["Safing FETs open and squib drivers enabled inside ACU"]
  I --> J["Airbag tensioner and hood pyro loops"]
  H --> K["Dem B0005 or B0002 event"]
```

**Decision flowchart (irreversible firing guard).**

```mermaid
flowchart TD
  S["2 ms safety MCU cycle"] --> A{"Capacitor charge and 18 V rail OK"}
  A -- "No" --> Z["Firing inhibit and B0002"]
  A -- "Yes" --> B{"Safing sensor agrees with safety accel"}
  B -- "No" --> Z
  B -- "Yes" --> C{"Main MCU verdict FIRE and fresh"}
  C -- "No" --> D["Standby no firing"]
  C -- "Yes" --> E{"Dual-inverted enable flags valid"}
  E -- "No" --> Z
  E -- "Yes" --> F["AND output to external safing FETs"]
  F --> G["Record deployment time in EDR"]
```

**SWE.4 MISRA/CERT-oriented C snippet (dual-µC AND firing guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-CRASH-SAFING; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { CRASH_FIRE_INHIBIT = 0U, CRASH_FIRE_ENABLE = 1U } CrashFireType;

CrashFireType Crash_AndGate(uint8_t main_fire, uint8_t safing_ok,
                            uint8_t cap_ok, uint8_t inv_a, uint8_t inv_b)
{
    CrashFireType out = CRASH_FIRE_INHIBIT;

    if ((main_fire == 1U) && (safing_ok == 1U) && (cap_ok == 1U) &&
        ((inv_a ^ inv_b) == 1U)) {
        out = CRASH_FIRE_ENABLE;
    } else {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_B0005, DEM_EVENT_STATUS_FAILED);
        out = CRASH_FIRE_INHIBIT;
    }
    return out;
}
```

**Failure modes / DTC / UDS:** safing disagreement or inverted-flag correlation → firing inhibit + `B0005` *(illustrative)*; capacitor charge fail → `B0002` *(illustrative)*; squib resistance out of range → `B0001` *(illustrative)*; `0x31` safing routine aborts if speed `> 0` or safing not verified.

### 5.4 `SWC-CH-CRASH-IF` — E2E, SecOC, Post-Crash Interface and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for ACU status, post-crash brake-hold and HV-isolation request PDUs [R2]; SecOC MAC/freshness verification over big-endian `DataToAuthenticator` [R2]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP. UDS `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026; pyro diagnostic routines and EDR retrieval require `0x29` Authentication and remain locked until an authenticated service reset [R11]. Firing logic never depends on a bus command.

Failure modes: E2E timeout/CRC error on status PDU → `U0121` *(canonical)* and conservative post-crash hold; SecOC failure → drop PDU, security event `0x19 0x30` *(illustrative)*, valid crash deployment unaffected.

### 5.5 `SWC-CH-CRASH-EDR` — Deployment-Time and Pre-Crash Recording

`R_TimeCapture` records deployment command times within 0–250 ms at `+/-2 ms` accuracy and 1 ms resolution [R9][R10]; `R_SnapshotStore` writes tamper-evident pre-crash speed, acceleration, belt status and satellite health to `ECU-SY-EDR` via authenticated CAN FD; `R_EdrLock` seals the record on crash and unlocks only after authenticated service reset. Deployment-time records support correlation of first-stage commands (2.5–17.5 ms in crash-test data [R9]) with discriminator calibration evidence.

Failure modes: non-volatile write failure → `B0006` *(illustrative)* and warning; tamper/freshness mismatch → lock EDR retrieval and log security event without affecting firing.

---

## 6. Timing View (End-to-End Crash to Deployment)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| PSI5 frame decode + 1 µs timestamp | 1 ms | `PSI5` | Parity/3-bit CRC + sink-current monitor [R7] |
| Internal accel filter + main-µC discrimination | 10–15 ms [R9] | `CLASS` | Multi-sensor correlation + calibration CRC |
| Safety-µC safing + AND gate + FET drive | 2–3 ms [R9] | `SAFING` | Dual-inverted XOR, safing sensor, capacitor [R6] |
| Fire-energy capacitor autarky | 100–200 ms [R6] | Hardware | Charge diagnostic `B0002` |
| Inflator / bag fill | ~30 ms [R9] | Pyrotechnic hardware | EDR deployment-time capture |
| Post-crash HV isolation and brake hold | 10 ms CAN FD cycle *(illustrative)* | `IF` | E2E P05 + SecOC, UN R100 interface [R4] |

Total sensing-to-inflator command budget 12–18 ms [R9]; the 10 ms *(illustrative)* unintended-deployment FTTI is bounded by dual-µC AND gating and probabilistic model-checking evidence `10^-8 /h` [R6].

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **G5/G7 closure — pyro firing inside dual-µC ACU.** Production ACUs are single self-contained safety islands with a main microcontroller plus a redundant safety microcontroller, internal accelerometers cross-checked against distributed PSI5 satellites and pressure sensors, AND-gated firing decisions, external safing FETs and 100–200 ms autarkic capacitors at nominal 18 V [R6][R7]. This dossier locates all squib, belt-tensioner and pedestrian-hood pyro drive inside that ACU boundary; `ECU-CH-CRASH` and `ECU-CH-SRS` are functional allocations of one physical ACU, and the 22-ID catalogue remains a functional superset [R3].
2. **G4 — ZCU pyro hosting rejected.** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration evidence for ASIL D partitioning [R1][R2]. Claiming a ZCU software partition for pyro firing would not satisfy that bar; `ECU-CH-PED-PROT` therefore routes its hood firing channel into the ACU [R3].
3. **ASIL D compliance is architecture-dependent.** Probabilistic model checking of a two-microcontroller ACU confirms ASIL D compliance for unintended deployment where a single-microcontroller variant does not, citing `10^-8 /h` tolerable hazard rate [R6]. Homogeneous duplication without independent clock, supply, sensor and safing path does not earn that result.
4. **PSI5 is a production reality anchor.** Two unshielded wires carry power and current-modulated Manchester data at 125 kbps (189 kbps optional), 8–24 data bits with parity or 3-bit CRC, ~50 mA quiescent and +20 mA logic-high sink, with 1 µs MCU timestamp support [R7]. Satellite accelerometer ranges `+/-120/240/480 g` are ASIL-D qualified production components [R7].
5. **UN R100 and EDR coupling (G12/G14).** Post-crash HV isolation must be coordinated between `ECU-CH-CRASH`, `ECU-EN-PWR` and D1 HV safety while brake/steering availability is preserved after HV loss [R4]; EDR deployment time 0–250 ms with `+/-2 ms` accuracy and 1 ms resolution [R9][R10] is now explicitly mapped into `SWC-CH-CRASH-EDR`.
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA and dual-µC probabilistic model; crash discriminator thresholds by variant/market; PSI5 satellite topology, Data IDs and CRC/parity handling; capacitor sizing over -40 to +85 °C; squib resistance windows; SOTIF non-crash triggering-condition catalogue (pothole, curb, rough road); EDR DID/tamper-proofing; UDS `0x31` safing interlock parameters.

---

## References

- [R1] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R2] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.5, §4 (G4, G7, G12, G14) and §5 (items 9, 12), accessed 2026-12-26.
- [R4] [UNECE — UN Regulation No. 100 Rev.3 (electric powertrain safety)](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) and [2025 amendment](https://unece.org/sites/default/files/2025-05/R100r2am5e.pdf), accessed 2026-12-26.
- [R5] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R6] [Airbag Control Unit dual-microcontroller and capacitor reserve](https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf), [Denso Ten — Development of the electronic safing system for airbag ECUs](https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf), [University of Konstanz — Probabilistic FMEA of an airbag system](https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf), and [ST L9690 ASIL-D airbag IC](https://www.st.com/en/automotive-analog-and-power/l9690.html), accessed 2026-12-26. Dual-µC AND gating, 100–200 ms capacitor reserve, nominal 18 V deployment rail, two isolated deployment voltage regulators, external safing FETs, `10^-8 /h` ASIL D hazard rate.
- [R7] [PSI5 overview and data link layer](https://www.psi5.org/overview), [Bosch SMA886 satellite accelerometer](https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886), [NXP NXLS96 PSI5 inertial sensor](https://www.nxp.com/assets/block-diagram/en/NXLS96.pdf), and [Infineon AURIX TC4x PSI5 peripheral training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf), accessed 2026-12-26. Two-wire 125/189 kbps, 8–24 data bits, parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs timestamp, `+/-120/240/480 g` sensor family.
- [R8] [EUR-Lex — UN Regulation No. 13-H 02 series (EU 2026/502)](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26. Braking availability in post-crash and ADS safety states.
- [R9] [NASA — Advanced Air Bag Technology Assessment](https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf), accessed 2026-12-26. Sensing 10–15 ms, inflator 2–3 ms, bag fill ~30 ms, 13 cm minus 30 ms criterion, belt tensioner ~4 kN.
- [R10] [US eCFR 49 CFR 563.5 EDR definitions](https://www.ecfr.gov/current/title-49/section-563.5), [UNECE GRSG EDR performance elements](https://unece.org/fileadmin/DAM/trans/doc/2020/wp29grsg/GRSG-118-13e.pdf), and [PMC Evaluation of Advanced Air Bag Deployment Algorithm Performance using EDRs](https://pmc.ncbi.nlm.nih.gov/articles/PMC3256779), accessed 2026-12-26. Deployment time 0–250 ms, `+/-2 ms` accuracy, 1 ms resolution; first-stage commands 2.5–17.5 ms.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

