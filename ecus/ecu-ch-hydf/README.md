# ECU-CH-HYDF ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hydf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hydf.md).

# ECU-CH-HYDF — Hydraulic Fallback / ETBS Energy-Reserve Controller: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-HYDF` — Hydraulic Fallback / ETBS Energy-Reserve Controller · **Catalogue status:** Wave B P0 discovery addition (proposed in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 5 and §3; not one of the 153 original entries)  
**Host:** `SAFETY-ISLAND` (independent hydraulic/energy-reserve supply domain) · **SoC class:** AURIX TC3x-class lockstep safety MCU with independent clock/reset and HSM *(illustrative selection, not a mandated part)* · **Stack:** AUTOSAR CP R26-11/R24-11 (E2E P05/P04, SecOC, Dem/Dcm, WdgM, FiM, NvM, Csm) · **Safety:** ASIL D, `B(D)+B(D)` candidate pending DFA *(illustrative pending OEM HARA)* · **Placement:** `EDGE`  
**Input provenance:** `WEB-A` (UNECE UN R13-H 02 series, EUR-Lex 42026X0502, GRVA-19-25e/16-07e, ISO 26262/21448/14229-1:2026, AUTOSAR), `WEB-B` (hydraulic-fallback and integrated-brake supplier technical dossiers, SAE technical papers), `DERIVED` (functional allocation and SWC decomposition from D2 gaps G2/G3) · **Domain SWC ancestors:** `SWC-CH-BBR-EMS`, `SWC-CH-BBR-DEM`, `SWC-CH-BBR-ACT`, `SWC-CH-BBR-MON`, `SWC-CH-BBR-DIA`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, ETBS type-approval bench and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web-evidence reality cross-check](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · Sibling redundancy dossiers: [ECU-CH-BBW](./ecu-ch-bbw.md), [ECU-CH-BBW-RED](./ecu-ch-bbw-red.md), [ECU-CH-ESC](./ecu-ch-esc.md), [ECU-CH-PED](./ecu-ch-ped.md), [ECU-CH-EPB](./ecu-ch-epb.md), [ECU-CH-VDC](./ecu-ch-vdc.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-CH-HYDF` is the dedicated **hydraulic-fallback and ETBS electrical energy-reserve controller** for D2 brake-by-wire variants in which the service-brake actuator and its energy reserve depend on electrical storage. It is neither a duplicate of [ECU-CH-BBW](./ecu-ch-bbw.md) (primary service braking, pedal feel, regen/friction blending) nor a mirror of [ECU-CH-BBW-RED](./ecu-ch-bbw-red.md) (independent clamp backup path). It owns two coupled obligations that the 153-entry catalogue under-specified in D2 gaps G2/G3 ([web-evidence G2/G3](../web-evidence/02-chassis-braking-dynamics.md); [discovery §3](../audits/missing-ecu-discovery.md)):

1. **Hydraulic fallback on total electrical loss** — isolate the electronic booster/pedal simulator and open the direct driver-pedal-to-wheel-cylinder hydraulic path so that mechanical/hydraulic braking remains available without ECU power [R8][R9].
2. **UN R13-H 02 series ETBS energy management** — monitor electrical storage with an **Energy Management System (EMS)**, assure **eight full brake applications followed by a ninth achieving secondary braking**, assert a **red warning** when service braking is no longer ensured by at least two independent circuits, assert an **acoustic signal no later than 60 s** after red, and execute a **Low Energy Emergency Function** progressively reducing speed to **at most 20 km/h within 60 s** after the acoustic signal [R1][R2][R3]. Endurance test conditions from R13-H amendment 6 are `<= 8.0 m/s²` demand, `>= 8.0 s` per actuation and `>= 5.0 s` interval [R4]; secondary braking is `>= 2.44 m/s²` and Type-0 is `6.43 m/s²` with worst-axle response `<= 0.6 s` [R5].

**Working concept in one sentence:** measure reserve and hydraulic circuit state on independent channels -> preserve direct hydraulic fallback on electrical loss -> count the 8+1 actuation envelope -> drive the yellow/red/acoustic/emergency warning ladder inside the FTTI -> fail-silent to the mechanical pedal-to-hydraulic path and request `SAFE_STOP` with `ECU-CH-EPB` hold and drive-away inhibit. All closed-loop safety timing is local to `SAFETY-ISLAND`; no `ZCU-*` or `HPC-*` scheduler participates in the fallback or emergency deceleration loop.

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-HYDF` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI, fail-safe hydraulic actuator loop | **PASS — decisive.** Direct hydraulic isolation valve and reserve monitoring local to `SAFETY-ISLAND`; independent supply and CAN FD safety bus | No Ethernet/ZCU dependency in the emergency or fallback closed loop [R6] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** Single hydraulic fallback unit plus reserve supervisory channel | Zonal hosting rejected by `G1` and supply independence |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may issue ADS/MRM deceleration within `<= 4.0 m/s²` aim [R12]; `ECU-CH-HYDF` owns final EMS ladder and fallback hydraulics | MRM command passes through `ECU-CH-VDC` authority gate and authenticated channel |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — conditional.** Separate eFuse, independent reserve storage, independent clock/reset and independent sensor reference from `ECU-CH-BBW`; `B(D)+B(D)` only after ISO 26262-9:2018 Clause 7 DFA [R6] | Safety goal never decomposed; integration verification remains ASIL D |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified hydraulic-fallback valve map or supplier EMS estimator may be reused as SEooC behind a secured gateway | Requires assumptions-of-use and integration DFA at original ASIL [R6] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, mechanically integrated with the hydraulic fallback / booster unit but on a distinct supply feed and safety CAN FD channel | Discovery §2 row 5; D2 `G1`, `G4` |
| SoC class | AURIX TC3x-class 32-bit lockstep safety MCU, independent oscillator, hardware safety monitor, HSM, redundant ADC and high-side valve drivers *(illustrative selection)* | *(illustrative)* |
| Software stack | AUTOSAR CP R26-11/R24-11: `RTE`, `E2E` Library P05/P04, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R7]; protocol §2 |
| External interfaces | Independent CAN FD safety bus; 100/1000BASE-T1 diagnostic link via `ECU-NW-DIAG` gateway (DoIP); direct battery feed `PWR-LV-BACKUP`; dual pedal-pressure sensors (PSI5 or redundant analog); hydraulic isolation/backup valves; reserve voltage/current/temperature sense; red tell-tale and acoustic driver | Catalogue D2 patterns; [R1][R7] |
| Supply voltage | 9–16 V nominal independent LV critical feed with separate eFuse and reverse-battery protection; cold-crank ride-through | *(assumption)* — pending OEM load profile and DFA |
| Electrical energy reserve | Dedicated storage sized for R13-H 02 ETBS: 8 full applications (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) then ninth secondary braking `>= 2.44 m/s²`; supply endurance 20 actuations *(illustrative capacity margin)* | [R1][R4][R5] (normative 8+1); 20 *(illustrative)* |
| Peak / quiescent power | Fallback valve and hydraulic pump class `<= 450 W` mechanical equivalent *(illustrative)*; ECU quiescent `< 2 mA` *(illustrative)* | *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; derate must preserve ninth-actuation reserve capability | *(assumption)* — pending dyno calibration + [R1] |
| EMC / environmental | UN R10 EMC, ISO 16750-2:2023 load dump and ISO 7637-2 transients, LV 124 stress; no unintended valve switching during conducted transient test | [R14]; *(test limits not reproduced here)* |
| FTTI budget | Electronic EMS/fallback supervision FTTI 20 ms *(illustrative)*; separate emergency-operation tolerance time interval for supply-dependent brake-by-wire per ISO 26262-4:2018 6.4.2 NOTE 3 [R6]; hydraulic pressure build dominates real stopping distance and is bounded by `<= 0.6 s` worst axle [R5] | 20 ms *(illustrative)*; [R5][R6] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Hydraulic-fallback BBW plus full ETBS EMS and red/acoustic/emergency ladder; regen-loss reserve replenishment supervisor | Enable `CH_HYDF_EmergencyDecel`; 8+1 reserve sized [R1][R4]; acoustic `<= 60 s` after red [R1] |
| `VAR-PSUV-001` (PSUV) | Higher gross vehicle mass reserve and accumulator pre-charge map; same regulatory warning ladder | Mass-scaled reserve estimator via variant DID; red/acoustic/emergency timings unchanged [R1] |
| `VAR-CVAN-001` (CVAN) | First-generation hydraulic-fallback emphasis: driver braking preserved on total electrical loss; EMS active only where ETBS service braking depends on electrical storage [R8][R9] | Direct hydraulic valve default fail-open; electronic emergency function gated by ETBS applicability bit; MRM lane-change support inhibited [R12] |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard-strapped board ID; CRC mismatch sets `C1A07` *(illustrative)* and inhibits electronic fallback release while leaving the direct hydraulic pedal path intact.

### 1.5 Functional block architecture

```mermaid
flowchart LR
  PED["ECU-CH-PED dual pedal demand"]
  PRI["ECU-CH-BBW primary booster"]
  VDC["ECU-CH-VDC authority arbiter"]
  HYD["ECU-CH-HYDF safety island"]
  EMS["SWC-CH-HYDF-EMS energy management"]
  RES["Independent electrical energy reserve"]
  VAL["Hydraulic isolation and fallback valves"]
  WHL["Wheel cylinders and direct pedal path"]
  EPB["ECU-CH-EPB standstill hold"]
  DRV["Red tell-tale and acoustic driver"]
  PED -- "E2E P05 mirror" --> HYD
  PRI -- "Health and pressure on separate CAN FD" --> HYD
  VDC -- "Secondary and MRM demand P04 SecOC" --> HYD
  RES --> HYD
  HYD --> EMS
  EMS --> DRV
  HYD --> VAL
  VAL --> WHL
  WHL --> EPB
  HYD -- "Fallback and EMS status" --> VDC
```

### 1.6 Power and hydraulic redundancy topology

```mermaid
flowchart TD
  BAT["Direct battery feed PWR-LV-BACKUP"]
  EF1["Independent eFuse A and reverse protection"]
  EF2["Separate eFuse B for primary BBW"]
  RES["Dedicated energy reserve storage"]
  MON["Dual channel reserve voltage current temperature sensing"]
  ISO["Normally open isolation valves"]
  FO["Normally open direct hydraulic fallback path"]
  MC["Master cylinder and pedal simulator"]
  WC["Four wheel cylinders"]
  BAT --> EF1
  BAT --> EF2
  EF1 --> RES
  RES --> MON
  MON --> EMS
  EMS --> ISO
  EMS --> FO
  MC -- "Driver pedal force without ECU power" --> FO
  FO --> WC
  ISO -- "Releases electronic booster when open" --> WC
  EF2 --> PRI
  PRI -- "Service pressure when healthy" --> WC
```

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-HYDF-001` | Total electrical loss fallback | `PWR-LV-BACKUP` / primary supply loss | Electronic booster isolated; direct pedal-to-hydraulic braking available; `ECU-CH-HYDF` fail-silent [R8][R9] | `REQ-HYDF-FUN-001`, `REQ-HYDF-SAF-003` |
| `UC-CH-HYDF-002` | ETBS 8+1 actuation endurance | Repeated full brake applications after transmission failure | Eight full actuations then ninth secondary `>= 2.44 m/s²` [R1][R4][R5] | `REQ-HYDF-PERF-003`, `REQ-HYDF-FUN-002` |
| `UC-CH-HYDF-003` | Low-reserve warning ladder | EMS reserve below red threshold | Red tell-tale; acoustic `<= 60 s` after red; progressive speed reduction to `<= 20 km/h` within 60 s after acoustic [R1][R2] | `REQ-HYDF-FUN-003`, `REQ-HYDF-DIA-003` |
| `UC-CH-HYDF-004` | ADS/MRM emergency stop on energy depletion | `ECU-CH-VDC` / `ECU-CH-CA` | MRM aim `<= 4.0 m/s²` unless severe failure [R12]; standstill, `EPB` hold, hazard lights, drive-away inhibit | `REQ-HYDF-FUN-004`, `REQ-HYDF-SAF-004` |
| `UC-CH-HYDF-005` | Reserve self-test and ageing compensation | Service / key-on self-test | 8+1 capability verified with cold and aged reserve derate; lockout if self-test fails | `REQ-HYDF-ENV-003`, `REQ-HYDF-DIA-004` |
| `UC-CH-HYDF-006` | Authenticated diagnostics and calibration | Workshop tester / OTA orchestrator | UDS `0x22`/`0x2E`/`0x31` gated by `0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026 [R13] | `REQ-HYDF-DIA-001`, `REQ-HYDF-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 29 rows)

Reference tags `[R1]`–`[R15]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

**Status**: Approved — `REQ-HYDF-FUN-001..005`, `REQ-HYDF-PERF-001..004`, `REQ-HYDF-SAF-001..004`, `REQ-HYDF-SEC-001..003`, `REQ-HYDF-DIA-001..004`, `REQ-HYDF-CFG-001..003`, `REQ-HYDF-IF-001..003`, `REQ-HYDF-ENV-001..003` are the approved requirement baseline for `ATP-CH-HYDF-SYS1-001`.  
**Implements**: `DOM-CH-001`, `REQ-CH-FUN-001`, `REQ-CH-FUN-002`, `REQ-CH-SAF-001`, `REQ-CH-SAF-002`, `REQ-CH-SEC-005`, `REQ-CH-DIA-001`, `REQ-CH-IF-001`, `REQ-CH-ENV-002`.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-HYDF-FUN-001` | Functional | On total electrical loss, de-energise isolation valves to their safe default and preserve direct driver pedal-to-wheel-cylinder hydraulic braking without ECU power | ASIL D / P0 | `UC-CH-HYDF-001`; [R8][R9] | Vehicle power-cut ATP | 001 |
| `REQ-HYDF-FUN-002` | Functional | Supervise the ETBS electrical energy reserve across the 8+1 endurance envelope: eight full applications then ninth achieving secondary braking `>= 2.44 m/s²` [R1][R5] | ASIL D / P0 | `UC-CH-HYDF-002`; `REQ-CH-PERF-004`; [R1][R4][R5] | ETBS bench + vehicle ATP | 002 |
| `REQ-HYDF-FUN-003` | Functional | Implement the low-energy warning ladder: yellow ageing warning, red warning when two independent circuits no longer assure service braking, acoustic `<= 60 s` after red, progressive speed reduction to `<= 20 km/h` within 60 s after acoustic [R1][R2] | ASIL D / P0 | `UC-CH-HYDF-003`; [R1][R2] | HIL energy-depletion ATP | 003 |
| `REQ-HYDF-FUN-004` | Functional | Accept ADS/MRM deceleration only via `ECU-CH-VDC` authority gate with aim `<= 4.0 m/s²` unless severe failure, terminate at standstill with `EPB` hold, hazard lights and drive-away inhibit [R12] | ASIL D / P0 | `UC-CH-HYDF-004`; `REQ-CH-FUN-005`; [R12] | SIL/HIL MRM scenario campaign | 004 |
| `REQ-HYDF-FUN-005` | Functional | Execute roll-away prevention and standstill parking-brake energy supervision when the low-energy emergency function reaches standstill [R1] | ASIL D / P0 | `UC-CH-HYDF-003`; [R1] | HIL standstill ATP | 003, 004 |
| `REQ-HYDF-PERF-001` | Performance / timing | Emergency supervise-and-switch FTTI 20 ms *(illustrative)* with FDTI/FRTI split; supply-dependent safe state may use a separate emergency-operation tolerance interval per ISO 26262-4:2018 6.4.2 NOTE 3 [R6] | ASIL D / P0 | `REQ-CH-SAF-002`; [R6] | HIL WCET + timing trace | 001, 003 |
| `REQ-HYDF-PERF-002` | Performance / timing | Hydraulic fallback pressure build `0–10 MPa` within 200 ms *(assumption from [R15])*; static regulation error `+/-0.1 MPa` *(assumption)*; worst-axle brake response `<= 0.6 s`, Type-0 `6.43 m/s²`, secondary `2.44 m/s²` [R5] | ASIL D / P0 | `REQ-CH-PERF-001`; [R5][R15] | Actuator rig + track ATP | 001, 002 |
| `REQ-HYDF-PERF-003` | Performance / timing | Endurance test schedule `<= 8.0 m/s²` demand, `>= 8.0 s` per actuation, `>= 5.0 s` interval for eight full applications then ninth secondary; 20 actuations supply capacity *(illustrative margin)* [R1][R4] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R4] | ETBS bench + vehicle ATP | 002, 003 |
| `REQ-HYDF-PERF-004` | Performance / timing | Reserve estimator update 20 ms *(illustrative)*; valve supervision cycle 5 ms *(illustrative)*; heartbeat timeout 2 cycles *(illustrative)* | ASIL D / P0 | `SYS2-CH-HW-003`; *(illustrative)* | HIL timing trace + ITP | 001–004 |
| `REQ-HYDF-SAF-001` | Safety (ISO 26262) | Safety Goal `SG-CH-01` prevent loss of braking: ASIL D, PMHF target `< 10 FIT` (`10^-8 /h`), SPFM `>= 99 %` and LFM `>= 90 %` *(ISO 26262-5:2018 reference targets)* [R6][R14] | ASIL D / P0 | `SF-CH-001`; [R6][R14] | HARA/FTA/FMEDA + STP | 001–004 |
| `REQ-HYDF-SAF-002` | Safety (ISO 26262) | `B(D)+B(D)` decomposition of the stop-within-distance requirement only after Clause 7 DFA proves independent supply, eFuse, clock, bus, sensor and hydraulic paths; safety goal never decomposed; integration verification at ASIL D [R6] | ASIL D / P0 | `REQ-CH-SAF-002`; [R6] | DFA + functional safety assessment | 001, 002 |
| `REQ-HYDF-SAF-003` | Safety (ISO 26262) | Dual-inverted valve enable with de-energised fail-open hydraulic default; independent hardware watchdog and lockstep compare; no single-point fault may cause unintended clamp or block mechanical fallback [R6] | ASIL D / P0 | `HWE-CH-001`; [R6] | Fault injection + UTP | 001, 003 |
| `REQ-HYDF-SAF-004` | Safety (ISO 26262 / SOTIF) | Detect transverse hydraulic pressure asymmetry `> 25 %` of the higher value at decelerations `>= 2 m/s²` [R2]; handle no-fault functional insufficiency (low friction, false-positive MRM, aged reserve misestimate) via plausibility and triggering-condition log [R11] | ASIL D / P0 | `REQ-CH-SAF-003`; [R2][R11] | HIL asymmetry injection + SOTIF scenario test | 002–004 |
| `REQ-HYDF-SEC-001` | Security (ISO/SAE 21434) | Protect primary health, VDC demand and EMS status PDUs with SecOC MAC and freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator` = Data ID | Authentic I-PDU | Freshness Value) [R7] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 003, 004 |
| `REQ-HYDF-SEC-002` | Security (ISO/SAE 21434) | Gate reserve self-test (`0x31`), calibration writes (`0x2E`) and variant DIDs behind UDS `0x27` SecurityAccess or `0x29` Authentication per ISO 14229-1:2026; sign OTA images and reject rollback under UN R156 01 series [R13] | SEC / P1 | `REQ-CH-SEC-002`; [R13] | Penetration + secure-boot test | 005, 006 |
| `REQ-HYDF-SEC-003` | Security (ISO/SAE 21434) | Store keys and verify MAC in HSM; log authentication failures and freshness rollback to tamper-evident security event memory without blocking hydraulic fallback or emergency braking [R13] | SEC / P1 | `REQ-CH-SEC-004`; UN R155 [2025/5] | Fault-injection + log audit | 001, 006 |
| `REQ-HYDF-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP (`ISO 13400`) via diagnostics gateway; `0x27` SecurityAccess and `0x29` Authentication are distinct services [R13] | P1 | `REQ-CH-DIA-001`; [R13] | UDS conformance test | 006 |
| `REQ-HYDF-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1A01` (fallback / EMS emergency activated), `C1A06` (reserve below red threshold) *(illustrative canonical D2 codes)* and `U0121` (lost communication with brake control module) *(canonical)* with freeze frame on first confirmed fault | ASIL D / P1 | `REQ-CH-DIA-002`; `Dem` | Dem fault injection + STP | 001–003 |
| `REQ-HYDF-DIA-003` | Diagnostics (ISO 14229) | Latch EMS warning-ladder state (yellow, red, acoustic elapsed time, low-energy emergency) and 8+1 actuation counter; expose reserve SOC, counter and warning elapsed time via DID and `0x19 0x02` records [R1] | ASIL D / P0 | `UC-CH-HYDF-003`; [R1] | HIL energy-depletion ATP | 002, 003 |
| `REQ-HYDF-DIA-004` | Diagnostics (ISO 14229) | Interlock `0x31` EMS reserve self-test to standstill and `0x29` authenticated extended session; log failed self-test as `C1A07` *(illustrative)* and inhibit service release | ASIL D / P1 | `UC-CH-HYDF-005`; [R13] | Routine control + security ITP | 005, 006 |
| `REQ-HYDF-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits electronic fallback release (`C1A07` *(illustrative)*) while preserving direct hydraulic path | ASIL D / P0 | `REQ-CH-VAR-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-HYDF-CFG-002` | Configuration / variant | Select hydraulic-fallback valve map, reserve capacity class and ETBS applicability bit from variant DID; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-VAR-002`; [R8][R9] | DID write/verify ITP | 001, 005 |
| `REQ-HYDF-CFG-003` | Configuration / variant | Gate ADS/MRM acceptance by variant feature bit and authenticated channel flag; `VAR-CVAN-001` inhibits MRM lane-change support [R12] | ASIL D / P1 | `REQ-CH-VAR-003`; [R12] | Variant + security ITP | 004 |
| `REQ-HYDF-IF-001` | Interface | Primary-health, pedal-mirror and EMS-status PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` per sender cycle [R7] | ASIL D / P0 | `REQ-CH-IF-001`; [R7] | E2E verdict-matrix ITP | 001, 003 |
| `REQ-HYDF-IF-002` | Interface | `ECU-CH-VDC` secondary/MRM commands use E2E Profile 4: CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header [R7]; SI units and big-endian order | ASIL D / P0 | `REQ-CH-IF-001`; [R7] | ITP CRC/counter fault injection | 004 |
| `REQ-HYDF-IF-003` | Interface | Publish `CH_HYDF_FallbackState`, `CH_HYDF_ReserveSoc`, `CH_HYDF_EMSState`, `CH_HYDF_ActuationCnt`, `CH_HYDF_SupplyOK`; timeout 2 cycles *(illustrative)* with fail-silent reaction | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-VDC` | Network trace + ITP | 001–004 |
| `REQ-HYDF-ENV-001` | Environmental / EMC / power | Comply with UN R10 EMC, ISO 16750-2:2023 and LV 124 stress; no unintended isolation-valve excursion during conducted transient test | ASIL D / P0 | `REQ-CH-ENV-001`; [R14] | EMC / environmental ATP | 001–005 |
| `REQ-HYDF-ENV-002` | Environmental / EMC / power | Dedicated `PWR-LV-BACKUP` feed, independent eFuse and monitored reserve such that one eFuse trip cannot remove both electronic and hydraulic fallback paths; ageing and cold derate included in EMS threshold margin [R1] | ASIL D / P0 | `REQ-CH-ENV-002`; `HWE-CH-003`; [R1] | Supply fault injection + STP | 001–003 |
| `REQ-HYDF-ENV-003` | Environmental / EMC / power | Thermal derate above +105 °C junction *(assumption)* with graduated reserve ceiling; ambient -40 to +85 °C *(assumption)*; preserve ninth-actuation capability across aged and cold reserve | ASIL D / P1 | `REQ-CH-ENV-003`; [R1] | Thermal chamber + ATP | 002, 003, 005 |

---

## 3. V-Model Chain with Paired Development and Test Artefacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). Every development artefact carries a `**Status**: Approved` gate before its paired test plan executes; every `**Implements**:` directive names at least one requirement or development artefact from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-HYDF-001` Domain intent | Dedicated hydraulic fallback and ETBS energy-reserve supervision with no `HPC`/`ZCU` in the fallback loop | `ATP-CH-HYDF-DOM-001` | Architecture review against UN R13-H 02 ETBS and D2 G2/G3 | `DOM-CH-001`; [R1][R3] |
| `SYS.1` | `SYS1-CH-HYDF-001` System requirements | `SG-CH-01` ASIL D; 8+1 reserve; red/acoustic `<= 60 s`; emergency `<= 20 km/h` within 60 s; direct hydraulic fallback | `ATP-CH-HYDF-SYS1-001` | Vehicle dyno/track acceptance, HARA review, ETBS type-approval tests | `REQ-CH-FUN-001`, `REQ-CH-SAF-001`; [R1][R5] |
| `HAZ` | `HAZ-CH-HYDF-002` HARA and DFA | Hazards: loss of hydraulic fallback, reserve depletion, unintended valve closure, common-cause eFuse/supply loss, security command injection | `STP-CH-HYDF-HAZ-002` | HARA/FTA/FMEDA/DFA review and safety assessment sign-off | `SF-CH-001`, `SF-CH-002`; [R6] |
| `SYS.2` | `SYS2-CH-HYDF-003` System allocation and TSR | Allocate EMS/HYD/MON/DEM/DIA to `ECU-CH-HYDF`; define independent supply, bus and FTTI 20 ms *(illustrative)* TSRs | `STP-CH-HYDF-SYS2-003` | HIL closed-loop fallback, energy depletion, supply fault injection | `SYS2-CH-HW-003`; [R6][R7] |
| `HWE` | `HWE-CH-HYDF-004` Hardware requirements | TC3x-class lockstep MCU, independent clock/reset, HSM, dual-inverted valve drivers with fail-open default, redundant reserve ADC, separate eFuse | `STP-CH-HYDF-HWE-004` | FMEDA, pin/power/clock fault injection, DFA independence proof | `HWE-CH-001`, `HWE-CH-003`; [R6][R14] |
| `SWE.1` | `SWE1-CH-HYDF-005` Software safety requirements / SSR | E2E P05/P04 + SecOC checks, 8+1 counter, red/acoustic/emergency ladder timers, fail-open valve default, DTC reporting | `ATP-CH-HYDF-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `SF-CH-001` |
| `SWE.2` | `SWE2-CH-HYDF-006` Software architecture | AUTOSAR CP SWCs (`EMS`, `HYD`, `MON`, `DEM`, `DIA`), RTE/VFB ports, 5/10/20 ms runnables, Dem/Dcm/WdgM integration | `ITP-CH-HYDF-SWE2-006` | RTE integration, scheduling trace, WCET, E2E/SecOC partition test | `SWE2-CH-FUN-004`; [R7] |
| `SWE.3` | `SWE3-CH-HYDF-007` Module / detailed design | Warning-ladder state machine, reserve estimator, hysteresis, dual-inverted valve guard, MISRA C:2025 module contracts | `UTP-CH-HYDF-SWE3-007` | Unit boundary, bit-flip, stuck-high/low, 8+1 counter rollover tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-HYDF-008` Code-level design | Static allocation, bounded loops, explicit init, E2E/SecOC verdict before actuation, MISRA C:2025 / CERT C | `UTP-CH-HYDF-SWE4-008` | Static analysis, MC/DC at ASIL D, unit fault-injection | `SF-CH-001`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-HYDF-DOM-001`, `ATP-CH-HYDF-SYS1-001`, `ATP-CH-HYDF-SWE1-005` | `DOM-CH-HYDF-001`, `SYS1-CH-HYDF-001`, `SWE1-CH-HYDF-005` | **Implements**: `REQ-HYDF-FUN-001`, `REQ-HYDF-PERF-003`, `REQ-HYDF-DIA-003` | `**Status**: Approved` on `SYS.1` and `SWE.1` | 8+1 ETBS, power-cut fallback and emergency-function tests pass; `UC-CH-HYDF-001..006` accepted |
| System | `STP-CH-HYDF-HAZ-002`, `STP-CH-HYDF-SYS2-003`, `STP-CH-HYDF-HWE-004` | `HAZ-CH-HYDF-002`, `SYS2-CH-HYDF-003`, `HWE-CH-HYDF-004` | **Implements**: `HAZ-CH-HYDF-002`, `SYS2-CH-HYDF-003`, `HWE-CH-HYDF-004` | `**Status**: Approved` on `HWE` | DFA independence evidence closed; FMEDA targets [R6][R14] met; supply/valve fault injection passes |
| Integration | `ITP-CH-HYDF-SWE2-006` | `SWE2-CH-HYDF-006` | **Implements**: `SWE1-CH-HYDF-005`, `SWE2-CH-HYDF-006` | `**Status**: Approved` on `SWE.2` | E2E/SecOC verdict matrix, 5/10/20 ms scheduling and UDS/DoIP verified |
| Unit | `UTP-CH-HYDF-SWE3-007`, `UTP-CH-HYDF-SWE4-008` | `SWE3-CH-HYDF-007`, `SWE4-CH-HYDF-008` | **Implements**: `SWE3-CH-HYDF-007`, `SWE4-CH-HYDF-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; MC/DC on dual-inverted valve and EMS ladder guards; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-HYDF-001 with ATP-CH-HYDF-DOM-001"]
  SYS1["SYS.1 SYS1-CH-HYDF-001 with ATP-CH-HYDF-SYS1-001"]
  HAZ["HAZ-CH-HYDF-002 with STP-CH-HYDF-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-HYDF-003 with STP-CH-HYDF-SYS2-003"]
  HWE["HWE HWE-CH-HYDF-004 with STP-CH-HYDF-HWE-004"]
  SWE1["SWE.1 SWE1-CH-HYDF-005 with ATP-CH-HYDF-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-HYDF-006 with ITP-CH-HYDF-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-HYDF-007 with UTP-CH-HYDF-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-HYDF-008 with UTP-CH-HYDF-SWE4-008"]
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
  CAN["Independent CAN FD safety bus plus diagnostic link"]
  DIA["SWC-CH-HYDF-DIA E2E P05 P04 SecOC and UDS"]
  RTE["AUTOSAR CP RTE and VFB"]
  MON["SWC-CH-HYDF-MON Reserve and independence supervisor"]
  EMS["SWC-CH-HYDF-EMS ETBS energy management"]
  DEM["SWC-CH-HYDF-DEM Demand and emergency arbiter"]
  HYD["SWC-CH-HYDF-HYD Hydraulic fallback and valve control"]
  BSP["Hardware safety monitor WdgM Dem Dcm NvM"]
  DRV["Dual-inverted valve drivers with fail-open default"]
  RES["Independent reserve and redundant ADC"]
  CAN --> DIA
  DIA --> RTE
  RES --> MON
  MON --> EMS
  MON --> DEM
  RTE --> EMS
  RTE --> DEM
  RTE --> DIA
  EMS -- "EMS class and warning ladder" --> DEM
  DEM -- "Authorised fallback and decel command" --> HYD
  DEM -- "Valve enable inhibit" --> HYD
  HYD --> DRV
  DRV -- "Valve current pressure and pedal feedback" --> HYD
  HYD -- "Achieved deceleration and hydraulic state" --> MON
  MON --> BSP
  EMS --> BSP
  HYD --> BSP
  DIA --> BSP
  BSP --> RTE
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-HYDF-EMS` | ETBS 8+1 actuation counter, reserve estimator, yellow/red/acoustic ladder and low-energy emergency function [R1] | ASIL D | 20 ms | AUTOSAR CP ASIL-D partition; `R_ReserveEst`, `R_ActuationCount`, `R_WarningLadder`, `R_EmergencyFunc` |
| `SWC-CH-HYDF-HYD` | Direct hydraulic fallback valve control, electronic isolation, dual-inverted driver supervision and pressure/thermal derate | ASIL D | 5 ms | AUTOSAR CP ASIL-D partition; `R_ValveRef`, `R_FailOpenDefault`, `R_PressureCtrl`, `R_HydMon` |
| `SWC-CH-HYDF-MON` | Redundant reserve measurement, independence and DFA flags, lockstep/clock/supply verdict, transverse asymmetry check [R2][R6] | ASIL D (switching excluded from decomposition [R6]) | 10 ms | AUTOSAR CP ASIL-D partition; `R_ReserveAdcCompare`, `R_IndepFlags`, `R_AsymCheck`, `R_SupervisorVerdict` |
| `SWC-CH-HYDF-DEM` | Pedal-mirror plausibility, VDC MRM cap `<= 4.0 m/s²` [R12], emergency deceleration arbitration and standstill/roll-away inhibit [R1] | ASIL D | 10 ms | AUTOSAR CP ASIL-D partition; `R_DemandMirror`, `R_EmergencyArb`, `R_MrmCap`, `R_StandstillInhibit` |
| `SWC-CH-HYDF-DIA` | E2E P05/P04 + SecOC protection, timeout verdicts, Dem/Dcm and UDS `0x27`/`0x29` dispatch [R7][R13] | ASIL D / SEC | 5 ms / event | AUTOSAR CP ASIL-D + HSM-backed SecOC; `R_E2ECheck`, `R_SecOCVerdict`, `R_DemReport`, `R_DiagDispatch` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-HYDF-EMS` — ETBS Energy Management and Warning Ladder

**Architecture & responsibility.** `R_ReserveEst` estimates usable reserve energy from redundant voltage/current/temperature measurements, ageing factor and discharged Ampere-hours; `R_ActuationCount` tracks the R13-H 02 eight full applications plus ninth secondary capability [R1][R4]; `R_WarningLadder` asserts yellow ageing warning, red warning when two independent circuits no longer assure service braking, and acoustic signal no later than 60 s after red [R1][R2]; `R_EmergencyFunc` progressively reduces speed to `<= 20 km/h` within 60 s after acoustic and requests `SAFE_STOP` with `EPB` hold and roll-away prevention [R1].

```mermaid
flowchart TD
  A["Dual reserve voltage current temperature and ageing"] --> B["R_ReserveEst usable energy"]
  C["Actuator current and actuation duration"] --> D["R_ActuationCount 8 plus 1 tracker"]
  B --> E{"Two independent circuits assure service braking"}
  D --> E
  E -- "Yes" --> F["EMS_NORMAL and yellow ageing check"]
  E -- "No" --> G["Red warning assertion and C1A06"]
  G --> H{"Acoustic within 60 s R13-H 02"}
  H -- "No" --> I["Acoustic timer running"]
  H -- "Yes" --> J["R_EmergencyFunc progressive decel aim"]
  J --> K{"Speed at most 20 km/h within 60 s"}
  K -- "No" --> J
  K -- "Yes" --> L["SAFE_STOP EPB hold and drive away inhibit"]
  L --> M["C1A01 and EDR snapshot"]
  B -- "Estimator divergence" --> N["Fail safe conservative voltage only threshold"]
  N --> G
```

**Sequence diagram (energy depletion and emergency function).**

```mermaid
sequenceDiagram
  participant RES as Independent energy reserve
  participant MON as SWC-CH-HYDF-MON
  participant EMS as SWC-CH-HYDF-EMS
  participant DEM as SWC-CH-HYDF-DEM
  participant HYD as SWC-CH-HYDF-HYD
  participant DRV as Driver warning and cluster
  participant EPB as ECU-CH-EPB
  participant DEMEM as Dem and EDR
  RES->>MON: Dual voltage current temperature and ageing
  MON->>EMS: Verified reserve estimate and independence flags
  Note over RES,EMS: Eight full actuations per R13-H 02 endurance schedule
  EMS->>DEMEM: Log ninth secondary capability margin
  EMS->>DRV: Yellow ageing warning then red warning
  EMS->>DEMEM: C1A06 red warning latch and freeze frame
  EMS->>DRV: Acoustic signal no later than 60 s after red
  EMS->>DEM: LowEnergyEmergency class
  DEM->>HYD: Progressive deceleration request
  HYD-->>EMS: Achieved speed at most 20 km/h within 60 s
  EMS->>EPB: Standstill hold and roll away prevent request
  EMS->>DEMEM: C1A01 emergency activation and EDR snapshot
```

**State machine (EMS warning and emergency ladder).**

```mermaid
stateDiagram-v2
  state "EMS_INIT" as EMS_INIT
  state "RESERVE_OK" as RESERVE_OK
  state "RED_WARNING" as RED_WARNING
  state "ACOUSTIC_ACTIVE" as ACOUSTIC_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "SAFE_STOP_EPB" as SAFE_STOP_EPB
  state "SERVICE_LOCKOUT" as SERVICE_LOCKOUT
  [*] --> EMS_INIT
  EMS_INIT --> RESERVE_OK: Self test and 8 plus 1 capability pass
  EMS_INIT --> SERVICE_LOCKOUT: Reserve self test fail
  RESERVE_OK --> RED_WARNING: Two circuits no longer assure service braking
  RED_WARNING --> ACOUSTIC_ACTIVE: Acoustic within 60 s R13-H 02
  ACOUSTIC_ACTIVE --> LOW_ENERGY_EMERGENCY: Emergency function active
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: At most 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive away
  SERVICE_LOCKOUT --> EMS_INIT: Repair reserve and UDS 0x14 clear
```

**SWE.4 MISRA/CERT-oriented C snippet (EMS ladder guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-HYDF-EMS; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { HYDF_EMS_OK = 0U, HYDF_EMS_RED = 1U, HYDF_EMS_EMERGENCY = 2U } HydfEmsClassType;

HydfEmsClassType Hydf_EmsLadderGuard(uint8_t dual_adc_ok, uint8_t two_circuits_ok,
                                     uint8_t acoustic_sent, uint8_t speed_below_limit)
{
    HydfEmsClassType cls = HYDF_EMS_OK;

    if (dual_adc_ok == 0U) {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A06, DEM_EVENT_STATUS_FAILED);
        cls = HYDF_EMS_EMERGENCY; /* conservative branch on estimator divergence */
    } else if (two_circuits_ok == 0U) {
        cls = (acoustic_sent == 1U) ? HYDF_EMS_EMERGENCY : HYDF_EMS_RED;
    } else if (speed_below_limit == 1U) {
        cls = HYDF_EMS_OK;
    } else {
        cls = HYDF_EMS_OK;
    }
    return cls;
}
```

**Interface / calibration / failure modes.** IN: dual reserve voltage/current/temperature, ageing factor, actuator current and duration, `CH_HYDF_PrimaryHealth`; OUT: `CH_HYDF_EMSState`, `CH_HYDF_RedWarnReq`, `CH_HYDF_AcousticReq`, `CH_HYDF_EmergencyDecel`, `CH_HYDF_ActuationCnt`. Calibration: `RedThresholdSocPct` *(assumption)*, `AcousticDelayS` 60 [R1], `EmergencySpeedKmh` 20 [R1], `EmergencyWindowS` 60 [R1], `FullActuationS` 8.0 [R4], `IntervalS` 5.0 [R4], `DemandCapMs2` 8.0 [R4] — regulatory limits are read-only bounds. Failure: estimator divergence → conservative voltage-only threshold + `C1A06` *(illustrative)*; non-volatile actuation-counter write failure → inhibit service release + `C1A07` *(illustrative)*; acoustic generator fault → escalate deceleration earlier without suppressing red warning.

### 5.2 `SWC-CH-HYDF-HYD` — Hydraulic Fallback and Isolation Valve Control

**Architecture & responsibility.** `R_FailOpenDefault` enforces the de-energised safe state: isolation valves default to the direct pedal-to-wheel-cylinder path so loss of all electrical power leaves mechanical/hydraulic braking [R8][R9]. `R_ValveRef` maps authorised `DEM` commands into valve and pump actuation; `R_PressureCtrl` runs a bounded pressure loop with independent redundant sensors; `R_HydMon` checks achieved deceleration, `> 25 %` transverse asymmetry [R2], stall and thermal derate.

```mermaid
flowchart TD
  A["CH_HYDF_Cmd and EMS emergency class"] --> B["R_ValveRef variant hydraulic map"]
  C["Dual pedal pressure and wheel pressure sensors"] --> D["R_PressureCtrl bounded loop"]
  B --> D
  D --> E{"Dual inverted enable active and supply OK"}
  E -- "No" --> F["Fail open direct pedal hydraulic path"]
  E -- "Yes" --> G["Isolation and backup valves energised"]
  G --> H["R_HydMon achieved decel and asymmetry"]
  H --> I["CH_HYDF_HydState and Dem events"]
  H --> J["Thermal derate above 105 C assumption"]
  J --> D
  F --> I
```

**Sequence diagram (total electrical loss fallback takeover).**

```mermaid
sequenceDiagram
  participant PWR as PWR-LV-BACKUP and primary supply
  participant MON as SWC-CH-HYDF-MON
  participant HYD as SWC-CH-HYDF-HYD
  participant VAL as Isolation and fallback valves
  participant PED as ECU-CH-PED hydraulic input
  participant WC as Wheel cylinders
  participant DEMEM as Dem and EDR
  PWR->>MON: Supply voltage and eFuse state
  Note over PWR,MON: Total electrical loss injection
  MON->>HYD: Supply NOT_OK and dual inverted enable zero
  HYD->>VAL: De-energise isolation valves to fail-open default
  VAL-->>HYD: Valve position feedback unavailable when unpowered
  PED->>WC: Direct driver pedal force through hydraulic fallback path
  MON->>DEMEM: C1A01 fallback activated with freeze frame
```

**Interface / calibration / failure modes.** IN: `CH_HYDF_Cmd`, `CH_HYDF_EMSState`, dual pedal and wheel pressure, valve current, supply state; OUT: `CH_HYDF_HydState`, `CH_HYDF_ClampAct`, `CH_HYDF_FallbackActive`. Calibration: `PressureBuildTargetMs` 200 *(assumption from [R15])*, `RegErrorMpa` 0.1 *(assumption)*, `AsymThresholdPct` 25 [R2], `ThermalDerateC` 105 *(assumption)*. Failure: valve coil open/short → fail-open direct hydraulic path + `C1A01` *(illustrative)*; pressure sensor divergence → ignore electronic isolation and revert to direct hydraulic path + `C1A05` *(illustrative)*; transverse asymmetry `> 25 %` → `C1A05` *(illustrative)* and EMS escalation.

### 5.3 `SWC-CH-HYDF-MON` — Energy Reserve and Independence Supervisor

**Architecture & responsibility.** `R_ReserveAdcCompare` cross-checks two independent ADC channels for reserve voltage/current/temperature; `R_IndepFlags` verifies separate eFuse, clock, bus and sensor reference status for ISO 26262-9:2018 Clause 7 DFA [R6]; `R_AsymCheck` monitors transverse hydraulic asymmetry `> 25 %` at `>= 2 m/s²` [R2]; `R_SupervisorVerdict` aggregates E2E, watchdog, lockstep and supply verdicts into a debounced `ReserveHealth` enum.

```mermaid
flowchart TD
  A["Independent CAN FD primary status P05 SecOC"] --> B["E2E P05 and SecOC verdict"]
  C["Dual reserve ADC and eFuse monitors"] --> D["R_ReserveAdcCompare"]
  E["Independent clock reset and lockstep compare"] --> F["R_IndepFlags DFA gates"]
  B --> G{"E2E SecOC and ADC agree"}
  D --> G
  G -- "No" --> H["ReserveHealth NOT_OK and fail open hydraulic default"]
  G -- "Yes" --> I{"Independence flags and watchdog healthy"}
  F --> I
  I -- "No" --> H
  I -- "Yes" --> J{"Asymmetry above 25 percent at decel at least 2 m/s2"}
  J -- "Yes" --> K["C1A05 and escalate to EMS"]
  J -- "No" --> L["ReserveHealth OK and continue supervision"]
  H --> M["C1A01 and EDR snapshot"]
```

**Sequence diagram (independence supervision and DFA fault).**

```mermaid
sequenceDiagram
  participant RES as Dual reserve ADC
  participant CLK as Independent clock and lockstep
  participant DIA as SWC-CH-HYDF-DIA
  participant MON as SWC-CH-HYDF-MON
  participant HYD as SWC-CH-HYDF-HYD
  participant DEMEM as Dem and EDR
  RES->>MON: Channel A and channel B reserve readings
  CLK->>MON: Independent clock and lockstep compare verdict
  DIA->>MON: E2E P05 and SecOC verified primary status
  Note over RES,MON: Inject common-cause eFuse or clock fault
  MON->>MON: R_SupervisorVerdict debounce and DFA flags
  MON->>HYD: ReserveHealth NOT_OK and zero dual inverted enable
  MON->>DEMEM: C1A01 fail open hydraulic default and freeze frame
```

**Interface / calibration / failure modes.** IN: dual reserve ADC, eFuse and supply state, clock/lockstep compare, primary PDU via `DIA`; OUT: `CH_HYDF_ReserveHealth`, `CH_HYDF_DfaFlags`, `CH_HYDF_AsymFault`. Calibration: `AdcDeltaTolPct` *(illustrative)*, `HeartbeatTimeoutCycles` 2 *(illustrative)*, `PriLossDebounceMs` *(assumption)*, `AsymThresholdPct` 25 [R2]. Failure: ADC divergence → conservative voltage-only estimation + `C1A06` *(illustrative)*; independence flag loss → fail-open hydraulic default, inhibit electronic backup + `C1A08` *(illustrative)*.

### 5.4 `SWC-CH-HYDF-DEM` — Demand Plausibility and Emergency Arbiter

**Architecture & responsibility.** `R_DemandMirror` keeps an independent plausibility reference from `ECU-CH-PED` and `ECU-CH-VDC`; `R_EmergencyArb` combines `EMS` emergency class and `MON` independence flags before authorising `HYD`; `R_MrmCap` caps ADS/MRM deceleration aim at `<= 4.0 m/s²` unless severe failure [R12]; `R_StandstillInhibit` holds roll-away prevention and blocks drive-away until a repair and clear cycle [R1][R12].

```mermaid
flowchart TD
  A["Mirrored pedal demand P05"] --> B["R_DemandMirror"]
  C["VDC secondary and MRM demand P04 SecOC"] --> B
  D["CH_HYDF_ReserveHealth from MON"] --> E{"R_EmergencyArb dual condition"}
  F["CH_HYDF_EMSState from EMS"] --> E
  G["Dual inverted hardware enable flags"] --> E
  E -- "No" --> H["Fail open hydraulic default and zero electronic command"]
  E -- "Yes" --> I{"R_MrmCap envelope check"}
  B --> I
  I -- "Invalid" --> H
  I -- "Valid" --> J["CH_HYDF_Cmd to HYD and status feedback"]
  J --> K["R_StandstillInhibit at standstill"]
```

**State machine (overall ECU operating modes).**

```mermaid
stateDiagram-v2
  state "HYDF_INIT" as HYDF_INIT
  state "STANDBY_SUPERVISION" as STANDBY_SUPERVISION
  state "HYDRAULIC_FALLBACK" as HYDRAULIC_FALLBACK
  state "EMS_EMERGENCY" as EMS_EMERGENCY
  state "SAFE_STOP_HOLD" as SAFE_STOP_HOLD
  state "FAIL_SILENT_LOCKOUT" as FAIL_SILENT_LOCKOUT
  [*] --> HYDF_INIT
  HYDF_INIT --> STANDBY_SUPERVISION: Variant CRC and reserve self test pass
  HYDF_INIT --> FAIL_SILENT_LOCKOUT: Variant CRC or self test fail
  STANDBY_SUPERVISION --> HYDRAULIC_FALLBACK: Total electrical loss of primary BBW
  STANDBY_SUPERVISION --> EMS_EMERGENCY: Reserve red and acoustic ladder elapsed
  HYDRAULIC_FALLBACK --> SAFE_STOP_HOLD: Direct pedal braking to standstill
  EMS_EMERGENCY --> SAFE_STOP_HOLD: At most 20 km/h then standstill and EPB hold
  SAFE_STOP_HOLD --> FAIL_SILENT_LOCKOUT: No drive away until repair
  FAIL_SILENT_LOCKOUT --> HYDF_INIT: UDS 0x14 clear and power cycle
```

**Interface / calibration / failure modes.** IN: `CH_HYDF_ReserveHealth`, `CH_HYDF_EMSState`, mirrored demand, inverted enable flags; OUT: `CH_HYDF_Cmd` (kN/MPa equivalent), `CH_HYDF_FallbackAck`. Calibration: `MrmDecelCap` 4.0 m/s² [R12], `SecondaryDecelMin` 2.44 m/s² [R5], `HandoverDebounceMs` *(assumption)*. Failure: inverted-flag correlation (both equal) → inhibit + `C1A08` *(illustrative)*; stale mirrored demand → ignore + `U0121` *(canonical)*.

### 5.5 `SWC-CH-HYDF-DIA` — Communication Protection and Diagnostics

**Architecture & responsibility.** Implements E2E P05 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for primary-health and EMS-status PDUs and E2E P04 (CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header) for VDC secondary/MRM commands [R7]; SecOC verifies MAC and freshness over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP. `0x27` SecurityAccess (seed/key) and `0x29` Authentication (APCE/ACR, mutual authentication and optional session key for `0x84`) are **distinct UDS services** in ISO 14229-1:2026 [R13]; `0x29` is preferred on the DoIP/OTA programming path while `0x27` HMAC-SHA256 per-device fallback retains workshop compatibility *(assumption)*.

```mermaid
flowchart TD
  A["CAN FD safety bus and DoIP diagnostic frames"] --> B{"E2E P05 or P04 CRC and counter valid"}
  B -- "No" --> C["Drop PDU and report U0121"]
  B -- "Yes" --> D{"SecOC MAC and freshness valid"}
  D -- "No" --> E["Drop PDU and log security event"]
  D -- "Yes" --> F["Route to RTE ports"]
  A --> G{"UDS 0x27 or 0x29 authorised"}
  G -- "No" --> H["Reject 0x2E and 0x31 and log security event"]
  G -- "Yes" --> I["Dispatch 0x22 0x2E 0x31 0x14 to Dem and Dcm"]
  C --> J["Fail safe hydraulic default unaffected"]
  E --> J
  H --> J
```

**Failure modes / DTC / UDS.** E2E `ERROR`/`WRONGSEQUENCE`/`NONEWDATA` [R7] and SecOC MAC/freshness failure → drop PDU, `U0121` *(canonical)*, security event record `0x19 0x30` *(illustrative)*, escalate to fail-open hydraulic default per `REQ-HYDF-SEC-003`; failed `0x31` reserve self-test → `C1A07` *(illustrative)* and service lockout.

---

## 6. Timing View (End-to-End Emergency Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Primary fault detection + E2E P05/SecOC verdict | 5 ms | `MON`, `DIA` | `E2E_P05Check` + freshness value |
| Debounce + reserve/DFA independence verdict | 5 ms | `MON`, `DEM` | DFA independence flags, inverted-flag XOR |
| EMS warning ladder + progressive decel request | 20 ms cycle *(illustrative)* | `EMS`, `DEM` | 8+1 counter, acoustic 60 s and 20 km/h/60 s timers [R1] |
| Hydraulic valve switch and pressure build | 120–200 ms *(assumption [R15])* | Valve/hydraulic hardware | Fail-open default, `<= 0.6 s` worst axle [R5] |
| Reserve estimator + ageing/cold derate | 20 ms cycle *(illustrative)* | `EMS` | Dual-ADC compare, conservative voltage-only fallback |

Electronic emergency supervision FTTI budget 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 explicitly permits a separate emergency-operation tolerance time interval for a brake-by-wire system whose safety mechanism depends on the power supply [R6]. Hydraulic pressure build dominates stopping distance and stays bounded by the `<= 0.6 s` regulatory response [R5].

---

## 7. Diagnostics, Failure Modes and Safe-State Ledger

| Code / service | Meaning | Detection / trigger | Safe-state reaction |
|---|---|---|---|
| `C1A01` *(illustrative canonical D2 code)* | Hydraulic fallback or EMS low-energy emergency activated | Supply loss, dual-inverted enable fault, emergency deceleration | Fail-open direct hydraulic path; `EPB` hold at standstill; EDR snapshot |
| `C1A05` *(illustrative)* | Transverse hydraulic asymmetry `> 25 %` at `>= 2 m/s²` [R2] | `MON` pressure/decel compare | Revert to direct hydraulic path; EMS escalation; `0x19 0x02` |
| `C1A06` *(illustrative)* | EMS reserve below red threshold or estimator divergence | Dual-ADC compare / 8+1 margin | Red tell-tale; acoustic `<= 60 s` after red; emergency ladder [R1] |
| `C1A07` *(illustrative)* | Variant CRC mismatch or `0x31` reserve self-test failure | `LV_INIT` / service routine | Inhibit electronic fallback release; keep direct hydraulic pedal path |
| `C1A08` *(illustrative)* | DFA independence or inverted-flag correlation fault | `MON` / `DEM` | Fail-silent electronic channel, fail-open valves |
| `U0121` *(canonical)* | Lost communication with brake control module | E2E `NONEWDATA` / SecOC freshness fail | Ignore stale PDU; fail-open hydraulic default; `0x19 0x04` |
| `0x27` vs `0x29` [R13] | SecurityAccess (seed/key) vs Authentication (APCE/ACR) | Diagnostic session / routine `0x31` / DID `0x2E` | Reject privileged write/routine; log security event `0x19 0x30` *(illustrative)* without blocking braking |

Fail-silent / limp-home / minimum-risk behaviour: a loss of `PWR-LV-BACKUP` or `ECU-CH-HYDF` compute leaves the **de-energised fail-open hydraulic default** available to the driver [R8][R9]; a surviving reserve but depleted storage triggers the regulatory low-energy emergency function to `<= 20 km/h` within 60 s after acoustic, then `SAFE_STOP` with `EPB` hold, hazard lights and drive-away inhibit [R1][R12]. No SOTIF no-fault hazard (low friction, false-positive AEB/MRM, aged reserve misestimate) is handled by hardware failure monitors alone; `ISO 21448:2022` trigger-condition logging and plausibility are required [R11].

---

## Reality Cross-Check

1. **Gap G2/G3 closure with a distinct ECU boundary.** The 01c catalogue assigned hydraulic backup to `ECU-CH-BBW-RED` as an independent clamp path only, while first-generation BBW in production still relies on hydraulic fallback [R8][R9]. UN R13-H 02 ETBS additionally mandates a monitored EMS, 8+1 endurance, warning ladder and low-energy emergency function [R1][R2]. `ECU-CH-HYDF` owns the hydraulic-fallback valve/supply chain and the regulatory EMS ladder; `ECU-CH-BBW` owns primary booster/blending and `ECU-CH-BBW-RED` owns an independent electronic clamp channel where present. The three-ID split is a **functional allocation superset**, not a literal production BOM; vehicles may combine these roles in one integrated power-brake module.
2. **Normative numbers vs calibration numbers.** Eight full applications then ninth secondary, red warning, acoustic `<= 60 s` after red, `<= 20 km/h` within 60 s after acoustic [R1][R2], `<= 8.0 m/s²`, `>= 8.0 s`, `>= 5.0 s` [R4], Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, `<= 0.6 s` [R5] and `<= 4.0 m/s²` MRM aim [R12] are sourced. Reserve capacity, SOC thresholds, ADC tolerance, 20 ms FTTI, 200 ms pressure build and thermal derate setpoints remain *(illustrative)* / *(assumption)* pending OEM HARA and type-approval calibration.
3. **DFA is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only for sufficiently independent redundant safety requirements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration verification remains at ASIL D [R6]. Until Clause 7 DFA proves independent supply/eFuse, clock, bus, sensor and hydraulic paths, `ECU-CH-HYDF` inherits full ASIL D with a `10 FIT`-class random-hardware benchmark *(ISO 26262-5:2018 reference target)* [R6][R14].
4. **Blanket FTTI is not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be re-derived per hazard from OEM HARA and HIL measurement; ISO 26262-4:2018 6.4.2 NOTE 3 permits a separate emergency-operation tolerance interval for supply-dependent brake-by-wire [R6], while hydraulic build dominates actual stopping distance [R5][R15].
5. **Regulatory timing and market applicability.** UN R13-H 02 series is published via EUR-Lex 42026X0502 [R1] and its exact entry-into-force and grandfathering per market/traffic regime remain type-approval-authority and OEM programme decisions *(assumption)*. ETBS provisions apply where service braking depends exclusively on electrical storage; pure hydraulic-fallback variants may invoke the ETBS applicability bit to gate the electronic emergency function while keeping driver mechanical braking.
6. **Diagnostic security coexistence.** ISO 14229-1:2026 retains both `0x27` SecurityAccess and `0x29` Authentication [R13]; a pure `0x29` mandate breaks legacy workshop tooling and requires PKI/certificate revocation, so an explicit per-variant coexistence and migration policy is needed *(assumption)* under UN R155 [2025/5] and UN R156 01 series.
7. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS reserve sizing, ageing and cold derate; 8+1 non-volatile counter strategy; red/acoustic/emergency thresholds; independent bus Data IDs and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; fail-open valve default mechanical characterisation; SOTIF triggering-condition catalogue for low friction and false-positive MRM [R11]; Annex 8 FMEA/FTA safety-concept documentation [R1][R2].

---

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments (EU 2026/502)](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng) · [official OJ PDF](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502) · [UNECE R13-H 02 series](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/R13hr2e.pdf), accessed 2026-12-26. ETBS chapter, EMS, 8+1 applications, red/acoustic warning ladder, low-energy emergency function to `<= 20 km/h` within 60 s, Annex 8 safety concept.
- [R2] [UNECE — GRVA-19-25e (EMS definition for ETBS)](https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf) · [GRVA-16-07e (two independent brake circuits and energy reserves)](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), accessed 2026-12-26.
- [R3] [D2 web-evidence reality cross-check (G2/G3, ETBS ladder)](../web-evidence/02-chassis-braking-dynamics.md) · [Missing ECU discovery §2 row 5 and §3](../audits/missing-ecu-discovery.md), accessed 2026-12-26.
- [R4] [UNECE — UN R13-H Amendment 6 (electrical transmission braking endurance)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26. `<= 8.0 m/s²` demand cap, `>= 8.0 s` actuations, `>= 5.0 s` interval.
- [R5] [EUR-Lex — UN R13-H consolidated 2023/401](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401), accessed 2026-12-26. Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, response `<= 0.6 s`, ABS `epsilon >= 0.75`.
- [R6] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7 DFA)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) · [ISO 26262-4:2018 6.4.2 NOTE 3](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf) · [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26.
- [R7] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) · [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) · [AUTOSAR standards portal (R26-11 release 2026-12-01)](https://www.autosar.org/standards/), accessed 2026-12-26.
- [R8] [Continental — Brake Systems of the Future (hydraulic fallback)](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future) · [MK C1 HAD redundant fall-back level](https://continental.com/en/press/press-releases/cutting-edge-brake-technology-mk-c1), accessed 2026-12-26.
- [R9] [Bosch — iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf) · [Integrated Power Brake](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake/), accessed 2026-12-26.
- [R10] [SAE 2026-01-0801 — Technical Safety Concept Design and Verification in EMB Brake-by-Wire Systems](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801) · [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), accessed 2026-12-26.
- [R11] [ISO 21448:2022 — Safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R12] [UNECE — UN Regulation No. 157 Revision 1, 01 series (ALKS, MRM deceleration cap)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26.
- [R13] [ISO 14229-1:2026 (Edition 4) — Unified diagnostic services](https://www.iso.org/standard/87962.html) · [ISO 14229-1:2026 edition change analysis (`0x27` vs `0x29`)](https://diadrom.com/insights/iso-14229-1-2026-what-changed) · [UN R155 consolidated 2025/5](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) · [UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26.
- [R14] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf) · [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) · [UN R10 07 series](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), accessed 2026-12-26.
- [R15] [Chinese Journal of Mechanical Engineering — Adaptive Pressure Estimation and Control for Integrated Electro-Hydraulic Brake](https://link.springer.com/article/10.1186/s10033-024-01175-6), accessed 2026-12-26. `0–10 MPa` within 200 ms, `+/-0.1 MPa` static error *(academic actuator target)*.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

