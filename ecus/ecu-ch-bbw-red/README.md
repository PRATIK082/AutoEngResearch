# ECU-CH-BBW-RED ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-bbw-red.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-bbw-red.md).

# ECU-CH-BBW-RED — Brake-by-Wire Redundancy and Independent Backup ECU Deep Dossier

**Canonical ID:** `ECU-CH-BBW-RED` · **Domain:** D2 Chassis, Braking & Dynamics  
**Host:** `SAFETY-ISLAND` (independent supply domain) · **Placement:** `EDGE` · **Safety target:** ASIL D, `B(D)+B(D)` candidate pending DFA *(illustrative pending OEM HARA)*  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §3; [D2 domain V-Model](../domains/02-chassis-braking-dynamics.md); [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md); [deep research protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Standard anchors:** UN R13-H 02 series (EU 2026/502, ETBS), ISO 26262:2018 Parts 4/5/6/9, ISO 21448:2022, AUTOSAR CP R24-11 E2E/SecOC, ISO 14229-1:2026, ISO/SAE 21434:2021, UN R155 [2025/5], UN R156 01 series  
**Date:** 2026-12-26 · **Status:** Approved (design-baseline derivation; numbers marked *(illustrative)* or *(assumption)* remain open calibration items)

---

## 1. ECU Working Concept and Architecture Placement

### 1.1 Working concept

`ECU-CH-BBW-RED` is the independent backup deceleration channel of the D2 brake-by-wire architecture. It is not a mirror image of `ECU-CH-BBW`: it owns a separate low-voltage supply feed, independent clock and reset, separate CAN FD safety bus, independent actuator or hydraulic-fallback path, and its own software safety monitor. Its purpose is to deliver at least secondary braking (`>= 2.44 m/s²` [R2]) and, in ADS-equipped variants, a minimum-risk stop when the primary `ECU-CH-BBW` becomes fail-silent, and to execute the UN R13-H 02 series **Electrical Transmission Braking System (ETBS)** energy-management and low-energy emergency function [R1][R3].

The backup channel continuously supervises primary heartbeats, achieved-versus-commanded clamp deviation and supply state over the independent bus without ever commanding the primary actuator. On a confirmed primary loss, an AND-gated dual-inverted handover authorises the independent actuator path. `SWC-CH-BBR-EMS` monitors the dedicated electrical energy reserve across the full 8+1 actuation endurance envelope: eight full brake applications (`>= 8.0 s` each, `>= 5.0 s` interval, demand limited to `<= 8.0 m/s²`) followed by a ninth meeting secondary braking `>= 2.44 m/s²` [R1][R3]. When reserve falls below the red threshold it drives the regulatory warning ladder — red tell-tale, acoustic signal no later than **60 s** after red, and a **Low Energy Emergency Function** progressively reducing vehicle speed to **at most 20 km/h within 60 s** after the acoustic signal [R1][R3] — then requests `SAFE_STOP` with `EPB` hold and drive-away inhibit. All electronic timing is local to the safety island; no `ZCU-*` or `HPC-*` scheduler is in the fallback closed loop.

Canonical SWCs from the D2 derivation: `SWC-CH-BBR-MON`, `SWC-CH-BBR-DEM`, `SWC-CH-BBR-ACT`, `SWC-CH-BBR-DIA`. This dossier derives those four plus `SWC-CH-BBR-EMS` for the ETBS energy-management gap G3 [R3].

### 1.2 Placement gate decision G1–G5

| Gate | Criterion (baseline) | Decision for `ECU-CH-BBW-RED` | Evidence / consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative threshold)*, fail-safe actuator loop | **PASS — decisive.** Dedicated `SAFETY-ISLAND` with direct battery feed and independent safety CAN FD; no Ethernet/ZCU dependency in handover loop | Shortest fallback FTTI must not depend on `HPC` or `ZCU` scheduling [R4] |
| `G2` | Regional I/O, high channel count, local power switching → `ZCU` | **Not applicable.** One independent booster/hydraulic fallback actuator channel plus reserve supervision | Zonal hosting rejected per `G1` and supply independence |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration → `HPC` | **Boundary only.** `ECU-CH-VDC` may issue MRM deceleration, but `ECU-CH-BBW-RED` owns final ASIL-D fallback actuation and ETBS emergency function | MRM deceleration aim capped at `<= 4.0 m/s²` unless severe failure [R5] |
| `G4` | Safety redundancy requiring shared/isolated capacity | **PASS — independent backup.** Independent supply, clock, CAN FD bus, sensor reference and actuator path; no shared eFuse trip may remove both `BBW` and `BBW-RED` | `B(D)+B(D)` decomposition conditional on DFA (ISO 26262-9:2018 Clause 7); safety goal never decomposed [R4] |
| `G5` | Legacy certified black-box supplier algorithm | **Optional.** Certified hydraulic-fallback or redundant-brake-unit control may be reused behind a secured gateway | Reuse requires SEooC assumptions-of-use and integration verification at original ASIL [R4] |

### 1.3 Host, stack, power and thermal envelope

| Attribute | Baseline / derivation | Source status |
|---|---|---|
| Physical host | `SAFETY-ISLAND`, co-located mechanically with independent brake actuator / hydraulic fallback unit but on a distinct supply and bus | Catalogue §3, `G1`, `G4` |
| SoC class | AURIX TC3x-class locking safety MCU with independent oscillator, hardware safety monitor and HSM *(illustrative selection, not mandated part number)* | Catalogue §3 *(illustrative)* |
| Software stack | AUTOSAR Classic Platform R24-11: `RTE`, `E2E` Library P05, `SecOC`, `Com`, `CanIf`, `Dem`, `Dcm`, `WdgM`, `FiM`, `NvM`, `Csm` | [R6][R7]; stack selection |
| External interfaces | Independent CAN FD safety bus; direct battery feed (`PWR-LV-BACKUP`); pedal-demand mirror and primary health PDU; 100/1000BASE-T1 diagnostic link via gateway; backup actuator H-bridge / hydraulic isolation valves; reserve state-of-charge and ambient temperature sensor | Catalogue §3; [R1][R3] |
| Supply voltage | 9–16 V nominal independent LV critical feed with separate eFuse and reverse-battery protection; ride-through for cranking dip | *(assumption)* — pending OEM load profile and DFA |
| Electrical energy reserve | Dedicated storage device sized for UN R13-H 02 ETBS type approval: eight full actuations (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) then ninth secondary braking `>= 2.44 m/s²`; 20 actuations for supply capacity [R1][R3] | [R1][R3] (normative) |
| Peak / quiescent power | Backup booster class `<= 450 W` mechanical equivalent *(illustrative)*; ECU quiescent `< 2 mA` *(illustrative)* | 450 W *(illustrative from [R8])*; quiescent *(illustrative)* |
| Thermal envelope | Ambient -40 to +85 °C *(assumption)*; junction -40 to +125 °C with derate above +105 °C *(assumption)*; derate must preserve ninth-actuation reserve capability | *(assumption)* — pending dyno calibration + [R3] |
| EMC / environmental | UN R10 EMC, ISO 16750 load dump / ISO 7637-2 transients, LV 124 component stress; no unintended clamp during conducted transient test | [R3]; *(test limits not reproduced here)* |
| FTTI budget | Backup takeover FTTI 20 ms *(illustrative)*; separate emergency-operation tolerance time interval for supply-dependentBbW per ISO 26262-4:2018 6.4.2 NOTE 3 [R4] | 20 ms *(illustrative)*; [R4] |

### 1.4 Variant applicability

| Variant | Applicability | Configuration / calibration delta |
|---|---|---|
| `VAR-CEV-001` (CEV) | Dry redundant actuator or integrated power brake + redundant brake unit; full ETBS energy monitoring and ADS/MRM handover | Enable `CH_BBR_MRM_Ack`, MRM aim `<= 4.0 m/s²` [R5], high regen-loss takeover map, 8+1 reserve sized [R1][R3] |
| `VAR-PSUV-001` (PSUV) | Redundant path with higher gross vehicle mass clamp map; same reserve threshold | Feedforward mass scale via variant DID; handover threshold unchanged; acoustic <= 60 s [R3] |
| `VAR-CVAN-001` (CVAN) | Hydraulic-fallback BBW emphasis: driver braking preserved on total electrical loss [R9] | Reserve warning ladder retained for ETBS variants; `SWC-CH-BBR-ACT` selects hydraulic isolation valve map; MRM lane-change support inhibited |

Variant selection is read at `LV_INIT` from a signed `NvM` block plus hard-strapped board ID; CRC mismatch sets `C1A07` *(illustrative)* and blocks backup enable.

### 1.5 Relation to `ECU-CH-BBW` and ETBS gap G3

`ECU-CH-BBW` owns service braking, pedal feel and regenerative friction blending; `ECU-CH-BBW-RED` owns independent secondary braking and the ETBS energy-management ladder. Production reality is a spectrum — mutually independent booster plus ESC, integrated power brake plus redundant brake unit, hydraulic-fallback BBW, or dry EMB with a Main Center Control Unit plus a redundant Backup Center Control Unit and four wheel control units [R8][R9][R10][R11]. The two-ECU split is therefore a **functional allocation superset**, not a literal production BOM. Gap G3 closes the 01c catalogue's under-specification of backup energy: a second ECU with a battery feed is not type-approvable without monitored reserves, 8+1 endurance, red/acoustic warnings and the 60 s `<= 20 km/h` emergency function, plus Annex 8 FMEA/FTA and safety-concept documentation [R1][R3].

```mermaid
flowchart LR
  PED["ECU-CH-PED dual demand"]
  PRI["ECU-CH-BBW primary actuator"]
  VDC["ECU-CH-VDC authority arbiter"]
  RED["ECU-CH-BBW-RED independent backup"]
  EMS["ETBS energy management and warning ladder"]
  RES["Independent electrical energy reserve"]
  ACT["Backup actuator or hydraulic fallback"]
  EPB["ECU-CH-EPB standstill hold"]
  DRV["Driver warning red and acoustic"]
  PED -- "E2E P05 mirror" --> RED
  PRI -- "Health and achieved clamp on separate CAN FD" --> RED
  VDC -- "Secondary and MRM demand P04 SecOC" --> RED
  RES --> RED
  RED --> EMS
  EMS --> DRV
  RED --> ACT
  ACT --> EPB
  RED -- "Backup confirmed status" --> VDC
```

---

## 2. Use Cases and Requirements

### 2.1 Use cases

| ID | Use case | Actor / trigger | End-to-end outcome | Trace |
|---|---|---|---|---|
| `UC-CH-BBR-001` | Primary-to-backup takeover | `BBW` supply, compute or clamp fault | Primary fail-silent; backup delivers secondary `>= 2.44 m/s²` [R2]; `C1A01` and driver warning | `REQ-BBR-SAF-001`, `REQ-BBR-FUN-002` |
| `UC-CH-BBR-002` | ETBS 8+1 endurance | Repeated full service actuations + single transmission failure | Eight full actuations then ninth secondary braking `>= 2.44 m/s²` [R1][R3] | `REQ-BBR-PERF-003` |
| `UC-CH-BBR-003` | Low-reserve warning ladder | EMS reserve below red threshold | Red tell-tale, acoustic `<= 60 s`, progressive reduction to `<= 20 km/h` within 60 s [R3] | `REQ-BBR-FUN-003`, `REQ-BBR-DIA-003` |
| `UC-CH-BBR-004` | ADS/MRM stop on primary loss | `ECU-CH-VDC` / `ECU-CH-CA` | MRM aim `<= 4.0 m/s²`, standstill, `EPB` hold, hazard lights, no drive-away [R5] | `REQ-BBR-FUN-004`, `REQ-BBR-SAF-004` |
| `UC-CH-BBR-005` | Hydraulic fallback on total electrical loss | `VAR-CVAN-001` total power loss | Driver pedal force reaches hydraulic wheels; backup ECU goes fail-silent [R9] | `REQ-BBR-FUN-005` |
| `UC-CH-BBR-006` | Authenticated diagnostics and calibration | Workshop tester / OTA orchestrator | UDS `0x22`/`0x31` under `0x27`/`0x29`; signed calibration with rollback | `REQ-BBR-DIA-001`, `REQ-BBR-SEC-002` |

### 2.2 Mandatory requirement types (all 8, 28 rows)

Reference tags `[R1]`–`[R11]` resolve in `## References`; canonical traces point to D2 domain baseline IDs.

| ID | Type | Requirement statement | ASIL / Priority | Source / Trace | Verification | Linked UCs |
|---|---|---|---|---|---|---|
| `REQ-BBR-FUN-001` | Functional | Supervise primary heartbeat, achieved clamp deviation, supply state and reserve state on an independent CAN FD channel without actuating the primary path | ASIL D / P0 | `UC-CH-004`; `REQ-CH-SAF-002` | HIL primary-fault injection + STP | 001 |
| `REQ-BBR-FUN-002` | Functional | On confirmed primary fail-silent, enable the independent backup actuator/hydraulic path and deliver secondary braking `>= 2.44 m/s²` [R2] | ASIL D / P0 | `UC-CH-004`; `REQ-CH-PERF-002`; [R2] | ATP secondary-braking dyno/track | 001 |
| `REQ-BBR-FUN-003` | Functional | Implement ETBS low-energy emergency function: red warning, acoustic `<= 60 s` after red, progressive speed reduction to `<= 20 km/h` within 60 s after acoustic [R3] | ASIL D / P0 | `UC-CH-BBR-003`; [R1][R3] | HIL energy-depletion ATP | 003 |
| `REQ-BBR-FUN-004` | Functional | Accept ADS/MRM deceleration only via `ECU-CH-VDC` authority gate with aim `<= 4.0 m/s²` unless severe failure, terminate at standstill with `EPB` hold and drive-away inhibit [R5] | ASIL D / P0 | `UC-CH-005`; [R5] | SIL/HIL MRM scenario campaign | 004 |
| `REQ-BBR-FUN-005` | Functional | For hydraulic-fallback variants, preserve driver mechanical/hydraulic braking after total electrical loss and inhibit electronic backup drive | ASIL D / P0 | `UC-CH-BBR-005`; [R9] | Vehicle power-cut ATP | 005 |
| `REQ-BBR-PERF-001` | Performance / timing | Backup takeover FTTI 20 ms *(illustrative)* with dual-inverted enable gate; separate emergency-operation tolerance interval for supply-dependent safe state [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; [R4] | HIL WCET + timing trace | 001, 004 |
| `REQ-BBR-PERF-002` | Performance / timing | Pressure build `0–10 MPa` within 200 ms *(assumption from [R12])*; static regulation error `+/-0.1 MPa` *(assumption)*; response to prescribed braking `<= 0.6 s` worst axle [R2] | ASIL D / P0 | `REQ-CH-PERF-001`; [R2][R12] | Actuator rig + track ATP | 001, 002 |
| `REQ-BBR-PERF-003` | Performance / timing | ETBS storage: first actuation Type-0 capability, then eight full actuations `>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand, ninth meets secondary `>= 2.44 m/s²`; supply capacity 20 actuations [R1][R3] | ASIL D / P0 | `REQ-CH-PERF-004`; [R1][R3] | ETBS bench + vehicle ATP | 002, 003 |
| `REQ-BBR-PERF-004` | Performance / timing | Supervision cycle 10 ms *(illustrative)*; EMS reserve estimator update 20 ms *(illustrative)*; heartbeat timeout 2 cycles *(illustrative)* | ASIL D / P0 | `SYS2-CH-HW-003`; *(illustrative)* | HIL timing trace + ITP | 001, 003 |
| `REQ-BBR-SAF-001` | Safety (ISO 26262) | Safety Goal `SG-CH-01` prevent loss of braking: backup ASIL D, PMHF target `< 10 FIT` (`10^-8 /h` class) and SPFM `>= 99 %` / LFM `>= 90 %` *(ISO 26262-5:2018 reference targets)* [R13] | ASIL D / P0 | `SF-CH-001`; [R13][R14] | HARA/FTA/FMEDA + STP | 001, 002 |
| `REQ-BBR-SAF-002` | Safety (ISO 26262) | `B(D)+B(D)` decomposition of the stop-within-distance safety requirement only after DFA proves independent supply, clock, bus, sensor and actuator paths; safety goal never decomposed; integration verification stays at ASIL D [R4] | ASIL D / P0 | `REQ-CH-SAF-002`; [R4] | DFA + functional safety assessment | 001 |
| `REQ-BBR-SAF-003` | Safety (ISO 26262) | Dual-inverted backup enable, independent hardware watchdog and lockstep/compare monitor; no single-point fault may command unintended clamp or block release | ASIL D / P0 | `HWE-CH-001`; [R13] | Fault injection + UTP | 001, 005 |
| `REQ-BBR-SAF-004` | Safety (ISO 26262 / SOTIF) | Detect transverse demand/clamp asymmetry `> 25 %` of the higher value at decelerations `>= 2 m/s²` [R3]; handle functional insufficiency without E/E fault (low-friction over-brake, false-positive MRM) via plausibility and triggering-condition log [R15] | ASIL D / P0 | `REQ-CH-SAF-003`; [R3][R15] | HIL asymmetry injection + SOTIF scenario test | 001, 004 |
| `REQ-BBR-SEC-001` | Security (ISO/SAE 21434) | Authenticate primary health, handover and VDC demand PDUs with SecOC MAC + freshness value (`16-bit SecOCDataId`, big-endian `DataToAuthenticator` = Data ID | Authentic I-PDU | Freshness Value) [R7] | ASIL D / SEC / P0 | `REQ-CH-SEC-005`; [R7] | STP fuzz + replay test | 001, 004 |
| `REQ-BBR-SEC-002` | Security (ISO/SAE 21434) | Gate calibration, variant and reserve self-test routines behind UDS `0x27` SecurityAccess / `0x29` Authentication per ISO 14229-1:2026; sign OTA images and reject rollback under UN R156 01 series [R16] | SEC / P1 | `REQ-CH-SEC-002`; UN R155/R156 | Penetration + secure-boot test | 006 |
| `REQ-BBR-SEC-003` | Security (ISO/SAE 21434) | Store keys and verify MAC in HSM; log authentication failures and freshness rollback to security event memory without blocking secondary braking | SEC / P1 | `REQ-CH-SEC-004`; [R7] | Fault-injection + log audit | 001, 006 |
| `REQ-BBR-DIA-001` | Diagnostics (ISO 14229) | Support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP (`ISO 13400`) via diagnostics gateway | P1 | `REQ-CH-DIA-001`; `Dem`/`Dcm` | UDS conformance test | 006 |
| `REQ-BBR-DIA-002` | Diagnostics (ISO 14229) | Store DTC `C1A01` (backup path activated / primary loss) and `U0121` (lost communication with brake control module) *(canonical D2 codes)* with freeze-frame DID on first confirmed fault | ASIL D / P1 | `C1A01`, `U0121`; `REQ-CH-DIA-002` | Dem fault injection + STP | 001 |
| `REQ-BBR-DIA-003` | Diagnostics (ISO 14229) | Latch ETBS warning ladder state (yellow ageing warning, red two-circuit loss, acoustic `<= 60 s` after red, low-energy emergency) and actuation counter; expose reserve SOC and warning elapsed time via DID and `0x19 0x02` records [R1][R3] | ASIL D / P0 | `UC-CH-BBR-003`; [R1][R3] | HIL energy-depletion ATP | 002, 003 |
| `REQ-BBR-CFG-001` | Configuration / variant | Resolve `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` at `LV_INIT` from signed `NvM` variant block and board straps; CRC mismatch inhibits backup enable (`C1A07` *(illustrative)*) | ASIL D / P0 | `REQ-CH-CFG-001`; `VAR-*` baseline | Variant matrix ITP | 001–006 |
| `REQ-BBR-CFG-002` | Configuration / variant | Select dry redundant actuator, integrated redundant brake unit or hydraulic-fallback map from variant DID; no run-time variant switching while vehicle is moving | ASIL D / P0 | `REQ-CH-CFG-002`; [R8][R9] | DID write/verify ITP | 001, 005 |
| `REQ-BBR-CFG-003` | Configuration / variant | Gate ADS/MRM acceptance by variant feature bit and authenticated channel flag; `VAR-CVAN-001` inhibits MRM lane-change support [R5] | ASIL D / P1 | `REQ-CH-CFG-003`; [R5] | Variant + security ITP | 004 |
| `REQ-BBR-IF-001` | Interface | Primary health, mirror demand and backup status PDUs use AUTOSAR E2E Profile 5: CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header, `MaxDeltaCounter` per sender cycle [R6] | ASIL D / P0 | `REQ-CH-IF-001`; [R6] | E2E verdict-matrix ITP | 001, 003 |
| `REQ-BBR-IF-002` | Interface | `ECU-CH-VDC` secondary/MRM commands use E2E Profile 4: CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header [R6]; SI units and big-endian order | ASIL D / P0 | `REQ-CH-IF-001`; [R6] | ITP CRC/counter fault injection | 004 |
| `REQ-BBR-IF-003` | Interface | Publish `CH_BBR_Cmd` (kN), `CH_BBR_ClampAct` (kN), `CH_BBR_SupplyOK`, `CH_BBR_ReserveSoc`, `CH_BBR_EMSState`; timeout 2 cycles *(illustrative)* with fail-silent reaction | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-VDC` | Network trace + ITP | 001–004 |
| `REQ-BBR-ENV-001` | Environmental / EMC / thermal / power | Comply with UN R10 EMC, ISO 16750 and LV 124 stress; no clamp-force excursion during conducted transient test | ASIL D / P0 | `REQ-CH-ENV-001`; [R3] | EMC / environmental ATP | 001–005 |
| `REQ-BBR-ENV-002` | Environmental / EMC / thermal / power | Dedicated `PWR-LV-BACKUP` feed and monitored energy reserve such that one eFuse trip cannot remove both braking paths; reserve ageing and cold derate are included in EMS threshold margin [R3] | ASIL D / P0 | `REQ-CH-ENV-002`; `HWE-CH-003`; [R3] | Supply fault injection + STP | 001–003 |
| `REQ-BBR-ENV-003` | Environmental / EMC / thermal / power | Thermal derate above +105 °C junction *(assumption)* with graduated clamp ceiling; ambient -40 to +85 °C *(assumption)*; preserve ETBS ninth-actuation capability | ASIL D / P1 | `REQ-CH-ENV-003`; [R3] | Thermal chamber + ATP | 002, 003 |

---

## 3. V-Model Chain with Paired Development and Test Artifacts

Development levels align with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; ISO 26262 work products). `**Status**: Approved` gates every development artefact `DOM-CH-BBR-001`, `SYS1-CH-BBR-001`, `HAZ-CH-BBR-002`, `SYS2-CH-BBR-003`, `HWE-CH-BBR-004`, `SWE1-CH-BBR-005`, `SWE2-CH-BBR-006`, `SWE3-CH-BBR-007`, `SWE4-CH-BBR-008` before its paired test plan executes; each `**Implements**:` directive names at least one requirement ID from the immediately preceding development level.

| Level | Development ID and artefact | Statement / design constraint | Paired test ID | Verification objective | Trace to canonical ID |
|---|---|---|---|---|---|
| `DOM` | `DOM-CH-BBR-001` Domain intent | Independent backup deceleration and ETBS energy management with no `HPC`/`ZCU` dependency in the fallback loop | `ATP-CH-BBR-DOM-001` | Architecture review against UN R13-H 02 ETBS and G1/G4 | `DOM-CH-001`; [R1][R3] |
| `SYS.1` | `SYS1-CH-BBR-001` System requirements | `SG-CH-01` ASIL D; secondary `>= 2.44 m/s²`; 8+1 reserve; red/acoustic `<= 60 s`; emergency to `<= 20 km/h` within 60 s | `ATP-CH-BBR-SYS1-001` | Vehicle dyno/track acceptance, HARA review, ETBS type-approval tests | `REQ-CH-FUN-001`, `REQ-CH-SAF-001`; [R1][R2][R3] |
| `HAZ` | `HAZ-CH-BBR-002` HARA and DFA | Hazards: loss of secondary braking, unintended backup clamp, common-cause supply/bus loss, energy depletion, security command injection | `STP-CH-BBR-HAZ-002` | HARA/FTA/FMEDA/DFA review and safety assessment sign-off | `SF-CH-001`, `SF-CH-002`; [R4][R13] |
| `SYS.2` | `SYS2-CH-BBR-003` System allocation and TSR | Allocate MON/EMS/DEM/ACT/DIA to `ECU-CH-BBW-RED`; define independent supply, bus and handover TSRs with FTTI 20 ms *(illustrative)* | `STP-CH-BBR-SYS2-003` | HIL closed-loop handover, ETBS depletion, supply fault injection | `SYS2-CH-HW-003`; [R4][R6] |
| `HWE` | `HWE-CH-BBR-004` Hardware requirements | TC3x-class lockstep MCU, independent clock/reset, HSM, dual-inverted H-bridge or hydraulic isolation valves, reserve storage and separate eFuse | `STP-CH-BBR-HWE-004` | FMEDA, pin/power/clock fault injection, DFA independence proof | `HWE-CH-001`, `HWE-CH-003`; [R4][R13] |
| `SWE.1` | `SWE1-CH-BBR-005` Software safety requirements / SSR | E2E P05/P04 + SecOC checks, primary health debounce, dual-inverted handover, EMS 8+1 counter and warning ladder, DTC reporting | `ATP-CH-BBR-SWE1-005` | Software requirements review + SIL/HIL acceptance test | `NFR-CH-001`, `SF-CH-001` |
| `SWE.2` | `SWE2-CH-BBR-006` Software architecture | AUTOSAR CP SWCs (`MON`, `EMS`, `DEM`, `ACT`, `DIA`), RTE/VFB ports, 10 ms/20 ms runnables, Dem/Dcm/WdgM integration | `ITP-CH-BBR-SWE2-006` | RTE integration, scheduling trace, WCET, E2E/SecOC partition test | `SWE2-CH-FUN-004`; [R6][R7] |
| `SWE.3` | `SWE3-CH-BBR-007` Module / detailed design | Handover state machine, reserve estimator, hysteresis and warning-ladder timers, dual-inverted enable flags, MISRA C:2025 module contracts | `UTP-CH-BBR-SWE3-007` | Unit boundary, bit-flip, stuck-high/low, 8+1 counter rollover tests | `SWE3-CH-SAF-004` |
| `SWE.4` | `SWE4-CH-BBR-008` Code-level design | Static allocation, bounded loops, explicit init, E2E/SecOC verdict before actuation, MISRA C:2025 / CERT C | `UTP-CH-BBR-SWE4-008` | Static analysis, MC/DC at ASIL D, unit fault-injection | `SF-CH-001`; `ALG-CH-003` |

### 3.1 Paired Test Plan Matrix

| Test level | Test plan ID | Paired development artefact | `**Implements**:` directive | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-CH-BBR-DOM-001`, `ATP-CH-BBR-SYS1-001`, `ATP-CH-BBR-SWE1-005` | `DOM-CH-BBR-001`, `SYS1-CH-BBR-001`, `SWE1-CH-BBR-005` | **Implements**: `REQ-BBR-FUN-002`, `REQ-BBR-PERF-003`, `REQ-BBR-DIA-003` | `**Status**: Approved` on `SYS.1` and `SWE.1` | 8+1 ETBS and emergency-function tests pass; `UC-CH-BBR-001..006` accepted |
| System | `STP-CH-BBR-HAZ-002`, `STP-CH-BBR-SYS2-003`, `STP-CH-BBR-HWE-004` | `HAZ-CH-BBR-002`, `SYS2-CH-BBR-003`, `HWE-CH-BBR-004` | **Implements**: `HAZ-CH-BBR-002`, `SYS2-CH-BBR-003`, `HWE-CH-BBR-004` | `**Status**: Approved` on `HWE` | DFA independence evidence closed; FMEDA targets [R13] met; supply/warning fault injection passes |
| Integration | `ITP-CH-BBR-SWE2-006` | `SWE2-CH-BBR-006` | **Implements**: `SWE1-CH-BBR-005`, `SWE2-CH-BBR-006` | `**Status**: Approved` on `SWE.2` | E2E/SecOC verdict matrix, 10/20 ms scheduling and UDS/DoIP verified |
| Unit | `UTP-CH-BBR-SWE3-007`, `UTP-CH-BBR-SWE4-008` | `SWE3-CH-BBR-007`, `SWE4-CH-BBR-008` | **Implements**: `SWE3-CH-BBR-007`, `SWE4-CH-BBR-008` | `**Status**: Approved` on `SWE.3` | MISRA/CERT clean; MC/DC on inverted-enable and EMS ladder guards; WCET within budget |

```mermaid
flowchart LR
  DOM["DOM-CH-BBR-001 with ATP-CH-BBR-DOM-001"]
  SYS1["SYS.1 SYS1-CH-BBR-001 with ATP-CH-BBR-SYS1-001"]
  HAZ["HAZ-CH-BBR-002 with STP-CH-BBR-HAZ-002"]
  SYS2["SYS.2 SYS2-CH-BBR-003 with STP-CH-BBR-SYS2-003"]
  HWE["HWE HWE-CH-BBR-004 with STP-CH-BBR-HWE-004"]
  SWE1["SWE.1 SWE1-CH-BBR-005 with ATP-CH-BBR-SWE1-005"]
  SWE2["SWE.2 SWE2-CH-BBR-006 with ITP-CH-BBR-SWE2-006"]
  SWE3["SWE.3 SWE3-CH-BBR-007 with UTP-CH-BBR-SWE3-007"]
  SWE4["SWE.4 SWE4-CH-BBR-008 with UTP-CH-BBR-SWE4-008"]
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
  DIA["SWC-CH-BBR-DIA E2E P05 P04 SecOC and UDS"]
  RTE["AUTOSAR CP RTE and VFB"]
  MON["SWC-CH-BBR-MON Primary health monitor"]
  EMS["SWC-CH-BBR-EMS ETBS energy management and warning ladder"]
  DEM["SWC-CH-BBR-DEM Independent demand and handover arbiter"]
  ACT["SWC-CH-BBR-ACT Backup actuator and fallback control"]
  BSP["Hardware safety monitor WdgM Dem Dcm NvM"]
  DRV["Dual-inverted H-bridge or hydraulic isolation valves"]
  RES["Independent energy reserve and supply monitor"]
  CAN --> DIA
  DIA --> RTE
  RES --> EMS
  RTE --> MON
  RTE --> EMS
  RTE --> DEM
  RTE --> DIA
  MON -- "Primary status vector" --> DEM
  EMS -- "Reserve and emergency class" --> DEM
  DEM -- "Authorised backup command" --> ACT
  DEM -- "Enable inhibit" --> ACT
  ACT --> DRV
  DRV -- "Pressure position and current feedback" --> ACT
  ACT -- "Achieved secondary deceleration" --> MON
  MON --> BSP
  EMS --> BSP
  ACT --> BSP
  DIA --> BSP
  BSP --> RTE
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Partition / runnables |
|---|---|---|---|---|
| `SWC-CH-BBR-MON` | Primary health supervision, DFA-independent heartbeat check, lockstep and supply verdict | ASIL D (switching excluded from decomposition [R4]) | 10 ms | AUTOSAR CP ASIL-D partition; `R_PriHeartbeat`, `R_ClampCompare`, `R_SupervisorVerdict` |
| `SWC-CH-BBR-EMS` | ETBS 8+1 actuation counter, reserve estimator, red/acoustic ladder and low-energy emergency function [R3] | ASIL D | 20 ms | AUTOSAR CP ASIL-D partition; `R_ReserveEst`, `R_ActuationCount`, `R_WarningLadder`, `R_EmergencyFunc` |
| `SWC-CH-BBR-DEM` | Independent secondary/MRM demand arbitration and dual-inverted handover authorisation | ASIL D | 10 ms | AUTOSAR CP ASIL-D partition; `R_DemandMirror`, `R_HandoverAnd`, `R_MrmCap` |
| `SWC-CH-BBR-ACT` | Backup actuator closed loop, hydraulic fallback valve map, thermal derate and achieved-force reporting | ASIL D | 5 ms | AUTOSAR CP ASIL-D partition; `R_BackupRef`, `R_ClampCtrl`, `R_HydFallback`, `R_ActMon` |
| `SWC-CH-BBR-DIA` | E2E P05/P04 + SecOC protection, timeout verdicts, Dem/Dcm and UDS service dispatch | ASIL D / SEC | 5 ms / event | AUTOSAR CP ASIL-D + HSM-backed SecOC; `R_E2ECheck`, `R_SecOCVerdict`, `R_DemReport` |

---

## 5. Per-SWC Design

### 5.1 `SWC-CH-BBR-MON` — Primary Health Monitor

**Architecture & responsibility.** Receives mirrored primary status (`CH_BBW_ActState`, `CH_BBW_ClampAct`, `CH_BBW_SupplyOk`, heartbeat) over the independent CAN FD bus via `SWC-CH-BBR-DIA`. `R_PriHeartbeat` checks freshness and counter continuity; `R_ClampCompare` compares commanded versus achieved clamp and transverse asymmetry `> 25 %` of the higher value at `>= 2 m/s²` [R3]; `R_SupervisorVerdict` aggregates E2E, watchdog and supply verdicts into a debounced `PrimaryHealth` enum.

```mermaid
flowchart TD
  A["Independent CAN FD primary status P05 SecOC"] --> B["R_PriHeartbeat freshness and counter"]
  C["Backup local supply and clock monitor"] --> D["R_SupervisorVerdict"]
  B --> E{"Heartbeat and E2E valid"}
  E -- "No" --> F["PrimaryHealth NOT_OK and C1A01"]
  E -- "Yes" --> G{"Clamp deviation or asymmetry beyond threshold"}
  G -- "No" --> H["R_ClampCompare continue supervision"]
  G -- "Yes" --> I{"Persists beyond debounce assumption"}
  I -- "No" --> H
  I -- "Yes" --> F
  H --> D
  D --> J["CH_BBR_PrimaryHealth to DEM and EMS"]
  F --> J
  J --> K["Dem event and freeze frame"]
```

**Decision flowchart (independence guard).**

```mermaid
flowchart TD
  S["10 ms supervision cycle"] --> T{"Own supply and lockstep OK"}
  T -- "No" --> U["Backup fail-silent and inhibit dual-inverted enable"]
  T -- "Yes" --> V{"Primary heartbeat within 2 cycles illustrative"}
  V -- "No" --> W["Confirm primary loss over debounce"]
  V -- "Yes" --> X{"Achieved clamp matches primary command"}
  X -- "No" --> W
  X -- "Yes" --> Y["PrimaryHealthy and standby"]
  W --> Z{"DFA independence flags valid"}
  Z -- "No" --> U
  Z -- "Yes" --> AA["Request handover to DEM and report C1A01"]
```

**Sequence diagram (primary loss detection).**

```mermaid
sequenceDiagram
  participant PRI as ECU-CH-BBW primary
  participant BUS as Independent CAN FD safety bus
  participant DIA as SWC-CH-BBR-DIA
  participant MON as SWC-CH-BBR-MON
  participant DEM as SWC-CH-BBR-DEM
  participant DEMEM as Dem and EDR
  PRI->>BUS: CH_BBW_ActState and heartbeat P05 SecOC
  BUS->>DIA: Verified primary status
  DIA->>MON: PrimaryHealth inputs
  Note over PRI,MON: Inject primary supply loss and lockstep fault
  PRI--xBUS: Heartbeat stops
  DIA->>MON: NONEWDATA and freshness fail
  MON->>DEMEM: Report C1A01 with freeze frame
  MON->>DEM: PrimaryHealth NOT_OK after debounce
  DEM->>DEM: Dual-inverted handover authorisation
```

**Interface / calibration / failure modes.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | `CH_BBW_ActState`, `CH_BBW_ClampAct`, `CH_BBW_SupplyOk`, `CH_BBW_Heartbeat` | enum, kN, bool, counter; E2E P05 + SecOC [R6][R7] | 5 / 10 ms |
| IN | Own supply voltage, clock monitor, lockstep compare, `WdgM` alive | V, bool, bool; hardware safety monitor | 10 ms |
| OUT | `CH_BBR_PrimaryHealth` (to `DEM`, `EMS`) | enum; internal RTE with E2E mirror | 10 ms |
| Calibration | `HeartbeatTimeoutCycles` 2 *(illustrative)*, `ClampDevTolPct` *(illustrative)*, `PriLossDebounceMs` *(assumption)*, `AsymThresholdPct` 25 % [R3] | Signed `NvM` DIDs via `0x2E` under `0x27`/`0x29` | At `LV_INIT` / service |

Failure modes: primary PDU CRC/counter error or freshness rollback → ignore frame, `U0121` *(canonical)*, `0x19 0x04`; own lockstep or clock fault → backup fail-silent, `C1A08` *(illustrative)*; persistent asymmetric clamp → `C1A05` *(illustrative)* and escalation to EMS emergency function.

### 5.2 `SWC-CH-BBR-EMS` — ETBS Energy Management and Warning Ladder

**Architecture & responsibility.** `R_ReserveEst` estimates usable energy from reserve voltage, temperature, ageing and discharged Ampere-hours; `R_ActuationCount` tracks the UN R13-H 02 eight full actuations plus ninth secondary capability [R1][R3]; `R_WarningLadder` asserts the red tell-tale and acoustic signal no later than 60 s after red; `R_EmergencyFunc` commands progressive deceleration to `<= 20 km/h` within 60 s after the acoustic signal [R3].

```mermaid
flowchart TD
  A["Reserve voltage current temperature and ageing"] --> B["R_ReserveEst usable energy"]
  C["Actuator current and actuation duration"] --> D["R_ActuationCount 8 plus 1 tracker"]
  B --> E{"Service braking ensured by two independent circuits"}
  D --> E
  E -- "Yes" --> F["EMS_NORMAL"]
  E -- "No" --> G["Red warning assertion"]
  G --> H{"Acoustic within 60 s R13-H 02"}
  H -- "No" --> I["Acoustic timer running"]
  H -- "Yes" --> J["R_EmergencyFunc progressive decel aim"]
  J --> K{"Speed at or below 20 km/h within 60 s"}
  K -- "No" --> J
  K -- "Yes" --> L["SAFE_STOP and EPB hold request"]
  L --> M["C1A06 and EDR snapshot"]
```

**Sequence diagram (energy depletion and emergency function).**

```mermaid
sequenceDiagram
  participant RES as Electrical energy reserve
  participant EMS as SWC-CH-BBR-EMS
  participant DEM as SWC-CH-BBR-DEM
  participant ACT as SWC-CH-BBR-ACT
  participant DRV as Driver warning and cluster
  participant EPB as ECU-CH-EPB
  participant DEMEM as Dem and EDR
  RES->>EMS: Voltage SOC temperature and actuation count
  Note over RES,EMS: Eight full actuations at 8.0 s each R13-H 02
  EMS->>DEMEM: Log ninth secondary capability margin
  EMS->>DRV: Red warning when two circuits no longer assured
  EMS->>DRV: Acoustic signal no later than 60 s after red
  EMS->>DEM: LowEnergyEmergency class
  DEM->>ACT: Progressive deceleration request
  ACT-->>EMS: Achieved speed at or below 20 km/h within 60 s
  EMS->>EPB: Standstill hold request
  EMS->>DEMEM: C1A06 and freeze frame
```

**State machine (ETBS warning and emergency ladder).**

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
  RESERVE_OK --> RED_WARNING: Two independent circuits no longer assured
  RED_WARNING --> ACOUSTIC_ACTIVE: Acoustic within 60 s R13-H 02
  ACOUSTIC_ACTIVE --> LOW_ENERGY_EMERGENCY: Emergency function active
  LOW_ENERGY_EMERGENCY --> SAFE_STOP_EPB: At or below 20 km/h then standstill
  SAFE_STOP_EPB --> SERVICE_LOCKOUT: Hazard lights and no drive away
  SERVICE_LOCKOUT --> EMS_INIT: Repair reserve and UDS 0x14 clear
```

**Interface / calibration / failure modes.**

| Direction | Signal / port | Unit / protection | Cycle *(illustrative)* |
|---|---|---|---|
| IN | Reserve voltage, current, temperature, ageing factor, brake pressure demand | V, A, C, fraction, MPa; redundant ADC | 20 ms |
| IN | `CH_BBR_PrimaryHealth`, `CH_BBR_ActState` | enum; internal RTE + E2E mirror | 10 ms |
| OUT | `CH_BBR_EMSState`, `CH_BBR_RedWarnReq`, `CH_BBR_AcousticReq`, `CH_BBR_EmergencyDecel` | enum, bool, m/s²; E2E P05 + SecOC on external bus | 10 / 20 ms |
| Calibration | `RedThresholdSocPct` *(assumption)*, `AcousticDelayS` 60 [R3], `EmergencySpeedKmh` 20 [R3], `EmergencyWindowS` 60 [R3], `FullActuationS` 8.0 [R3], `IntervalS` 5.0 [R3] | Signed `NvM` DIDs; regulatory limits are read-only bounds | At `LV_INIT` / type approval |

Failure modes: reserve estimator divergence → fall back to conservative voltage-only threshold and `C1A06` *(illustrative)*; actuation counter non-volatile write failure → inhibit service release and set `C1A07` *(illustrative)*; acoustic generator fault → escalate deceleration earlier and log `C1A09` *(illustrative)* without suppressing red warning.

### 5.3 `SWC-CH-BBR-DEM` — Independent Demand and Handover Arbiter

**Architecture & responsibility.** `R_DemandMirror` keeps an independent plausibility reference from `ECU-CH-PED` and `ECU-CH-VDC`; `R_HandoverAnd` requires both `PrimaryHealth NOT_OK` and valid DFA independence flags plus dual-inverted command flags before enabling `SWC-CH-BBR-ACT`; `R_MrmCap` caps ADS/MRM deceleration aim at `<= 4.0 m/s²` unless a severe failure requires an emergency manoeuvre `> 5.0 m/s²` [R5].

```mermaid
flowchart TD
  A["Mirrored pedal demand P05"] --> B["R_DemandMirror"]
  C["VDC secondary and MRM demand P04 SecOC"] --> B
  D["CH_BBR_PrimaryHealth from MON"] --> E{"R_HandoverAnd dual condition"}
  F["CH_BBR_EMSState from EMS"] --> E
  G["Dual-inverted hardware enable flags"] --> E
  E -- "No" --> H["Backup inhibit and zero command"]
  E -- "Yes" --> I["R_MrmCap envelope check"]
  B --> I
  I --> J["CH_BBR_Cmd to ACT and CH_BBR_EMSState feedback"]
```

**Decision flowchart (dual-inverted handover).**

```mermaid
flowchart TD
  S["10 ms handover cycle"] --> A{"Own supply clock and lockstep healthy"}
  A -- "No" --> Z["Fail-silent backup and zero dual-inverted enable"]
  A -- "Yes" --> B{"PrimaryHealth NOT_OK confirmed"}
  B -- "No" --> C["Standby monitor only"]
  B -- "Yes" --> D{"DFA independence and SecOC freshness valid"}
  D -- "No" --> Z
  D -- "Yes" --> E{"EMS class normal or low-energy emergency"}
  E -- "Normal" --> F["Secondary braking at least 2.44 m/s2"]
  E -- "Low-energy emergency" --> G["Progressive decel to at most 20 km/h in 60 s"]
  F --> H["Publish CH_BBR_Cmd with inverted enables"]
  G --> H
```

**SWE.4 MISRA/CERT-oriented C snippet (handover guard).**

```c
/* Illustrative SWE.4 pattern for SWC-CH-BBR-DEM; not production-certified. */
#include <stdint.h>
#include "Dem.h"

typedef enum { BBR_INHIBIT = 0U, BBR_SECONDARY = 1U, BBR_EMERGENCY = 2U } BbrModeType;

BbrModeType Bbr_HandoverGuard(uint8_t inv_a, uint8_t inv_b,
                              uint8_t primary_not_ok, uint8_t dfa_ok,
                              uint8_t secoc_ok, uint8_t ems_emergency)
{
    BbrModeType mode = BBR_INHIBIT;

    if (((inv_a ^ inv_b) == 1U) && (primary_not_ok == 1U) &&
        (dfa_ok == 1U) && (secoc_ok == 1U)) {
        mode = (ems_emergency == 1U) ? BBR_EMERGENCY : BBR_SECONDARY;
    } else {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A01, DEM_EVENT_STATUS_FAILED);
        mode = BBR_INHIBIT;
    }
    return mode;
}
```

**Interface / calibration / failure modes.** IN: `CH_BBR_PrimaryHealth`, `CH_BBR_EMSState`, mirrored demand, inverted enable flags; OUT: `CH_BBR_Cmd` (kN), `CH_BBR_HandoverAck`. Calibration: `MrmDecelCap` 4.0 m/s² [R5], `SecondaryDecelMin` 2.44 m/s² [R2], `HandoverDebounceMs` *(assumption)*. Failure: inverted-flag correlation (both equal) → inhibit + `C1A08` *(illustrative)*; stale mirrored demand → ignore + `U0121`.

### 5.4 `SWC-CH-BBR-ACT` — Backup Actuator and Fallback Control

**Architecture & responsibility.** `R_BackupRef` converts `CH_BBR_Cmd` into independent actuator force or hydraulic isolation-valve commands; `R_ClampCtrl` runs a bounded PI loop with independent pressure/spindle/current sensing; `R_HydFallback` selects the `VAR-CVAN-001` mechanical/hydraulic fallback valve map [R9]; `R_ActMon` checks achieved secondary deceleration, `> 25 %` transverse asymmetry [R3], stall and thermal derate.

```mermaid
flowchart TD
  A["CH_BBR_Cmd and EMS emergency class"] --> B["R_BackupRef variant actuator map"]
  C["Independent pressure spindle current sensors"] --> D["R_ClampCtrl bounded PI"]
  B --> D
  D --> E{"Dual-inverted enable active"}
  E -- "No" --> F["Zero torque and mechanical release"]
  E -- "Yes" --> G["Backup H-bridge or hydraulic isolation valves"]
  G --> H["R_ActMon achieved deceleration and asymmetry"]
  H --> I["CH_BBR_ClampAct and Dem events"]
  H --> J["Thermal derate above 105 C assumption"]
  J --> D
```

**Failure modes / DTC / UDS:** backup actuator stall or clamp deviation → `C1A01` *(canonical)* and `0x19 0x02`; thermal/overcurrent → graduated derate then inhibit, `C1A04` *(illustrative)* and `0x22` DID; transverse asymmetry `> 25 %` → `C1A05` *(illustrative)*. Pressure build `0–10 MPa` in 200 ms *(assumption from [R12])*, static error `+/-0.1 MPa` *(assumption)*.

### 5.5 `SWC-CH-BBR-DIA` — Communication Protection and Diagnostics

Implements E2E P05 (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for primary-health and backup-status PDUs and E2E P04 (CRC-32P4 `0xF4ACFB13`, 16-bit counter, 32-bit Data ID, 12-byte header) for VDC secondary/MRM commands [R6]; SecOC verifies MAC and freshness over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and DoIP; `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026 [R16]. `0x31` EMS reserve self-test is interlocked to standstill and `0x29` authenticated service session; failed authentication logs a security event without blocking secondary braking.

Failure modes / DTC / UDS: E2E `ERROR`/`WRONGSEQUENCE`/`NONEWDATA` [R6] and SecOC MAC/freshness failure → drop PDU, `U0121` *(canonical)*, security event record `0x19 0x30` *(illustrative)*, escalate to safe state per `REQ-BBR-SEC-003`.

---

## 6. Timing View (End-to-End Backup Demand)

| Stage | Budget *(illustrative)* | Owner | Watchdog / guard |
|---|---|---|---|
| Primary fault detection + E2E P05/SecOC verdict | 5 ms | `MON`, `DIA` | `E2E_P05Check` + freshness value |
| Debounce + dual-inverted handover authorisation | 5 ms | `MON`, `DEM` | DFA independence flags, inverted-flag XOR |
| Backup clamp reference + closed loop | 5 ms | `ACT` | Deviation/asymmetry monitor, `C1A01` |
| Pressure build / mechanical fallback engagement | 120–200 ms *(assumption [R12])* | Actuator hardware | Achieved-force feedback, `<= 0.6 s` worst axle [R2] |
| EMS reserve estimator + warning ladder | 20 ms cycle *(illustrative)* | `EMS` | 8+1 counter, red/acoustic 60 s timers [R3] |

Electronic backup takeover FTTI budget 20 ms *(illustrative)*; ISO 26262-4:2018 6.4.2 NOTE 3 explicitly permits a separate emergency-operation tolerance time interval for a brake-by-wire system whose safety mechanism depends on the power supply [R4].

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Gap G2/G3 closure.** The 01c catalogue defined `BBW-RED` only as an independent actuator path with direct battery feed. UN R13-H 02 ETBS (paragraph 5.2.24, Annex 4 Part B, Annex 8) additionally requires an Energy Management System, 8+1 actuation endurance, a yellow ageing warning, red warning when two independent circuits no longer assure service braking, acoustic signal `<= 60 s` after red, a low-energy emergency function reducing speed to `<= 20 km/h` within 60 s after the acoustic signal, roll-away prevention and parking-brake energy at standstill, plus Annex 8 FMEA/FTA safety-concept documentation [R1][R3]. `SWC-CH-BBR-EMS` and `REQ-BBR-PERF-003`/`REQ-BBR-DIA-003` close the functional gap; reserve sizing, thresholds and switchover time remain *(assumption)* pending type-approval calibration.
2. **Redundancy topology is a choice, not a single BOM.** Production alternatives include electromechanical booster + regenerative-capable ESC, integrated power brake + redundant brake unit, hydraulic-fallback BBW that preserves driver braking on total electrical loss, and dry EMB with a Main Center Control Unit plus a redundant Backup Center Control Unit and four wheel control units [R8][R9][R10][R11]. `VAR-CVAN-001` maps the hydraulic-fallback topology; `VAR-CEV-001` maps an independent electronic redundant unit.
3. **ASIL decomposition is conditional, not automatic.** ISO 26262-9:2018 Table 1 permits `B(D)+B(D)` only for sufficiently independent redundant safety requirements; safety goals are never decomposed, homogeneous duplication alone is insufficient, and integration verification stays at ASIL D [R4]. Until DFA (Clause 7) proves independent supply, clock, bus, sensor and actuator paths, both `ECU-CH-BBW` and `ECU-CH-BBW-RED` inherit full ASIL D with a `10 FIT`-class random-hardware benchmark *(ISO 26262-5:2018 reference target)* [R13][R14].
4. **Blanket FTTI not defensible.** The 20 ms electronic FTTI is *(illustrative)* and must be re-derived per hazard from OEM HARA and HIL measurement; hydraulic pressure build (120–200 ms *(assumption)*) dominates real stopping distance and is bounded by the `<= 0.6 s` regulatory response [R2][R12].
5. **ADS/MRM and security coupling.** UN R157 caps MRM deceleration aim at `<= 4.0 m/s²` unless severe failure, requires hazard lights at standstill and blocks reactivation without a new engine start/run cycle [R5]; UN R155 [2025/5] and UN R156 01 series constrain authenticated diagnostics and signed OTA calibration [R16].
6. **Open calibration and evidence ledger.** OEM HARA/FTA/FMEDA/DFA; ETBS storage capacity, ageing and cold derate; 8+1 counter non-volatile strategy; red/acoustic/emergency thresholds; independent bus Data IDs and `MaxDeltaCounter`; SecOC freshness sync and key provisioning; hydraulic-fallback pedal-force map; SOTIF triggering-condition catalogue for low-friction and false-positive MRM [R15].

---

## References

- [R1] [EUR-Lex — UN Regulation No 13-H, 02 series of amendments (EU 2026/502), ETBS chapter and Annex 8](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502), accessed 2026-12-26. Eight full applications then ninth secondary, Energy Management System, red warning, acoustic `<= 60 s`, low-energy emergency function to `<= 20 km/h` within 60 s, FMEA/FTA safety concept.
- [R2] [EUR-Lex — UN Regulation No 13-H consolidated 2023/401](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401), accessed 2026-12-26. Type-0 `6.43 m/s²`, secondary `2.44 m/s²`, response `<= 0.6 s`, ABS `epsilon >= 0.75`, ESC individual four-wheel braking.
- [R3] [UNECE — UN R13-H Amendment 6 (electrical transmission braking endurance)](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), [GRVA-16-07e (two independent brake circuits and energy reserves)](https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf), and [public summary of UN R13-H 02 ETBS warning ladder and emergency function](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026), accessed 2026-12-26. Eight full actuations (`>= 8.0 s`, `>= 5.0 s` interval, `<= 8.0 m/s²` demand) plus ninth secondary braking, `25 %` transverse asymmetry threshold, yellow ageing / red / acoustic warning ladder and emergency function.
- [R4] [ISO 26262-9:2018 preview (Table 1, Clauses 5–7)](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-4:2018 6.4.2 NOTE 3](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26.
- [R5] [UNECE — UN Regulation No. 157 Revision 1, 01 series (ALKS)](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 4 and Profile 5 parameters, detection-only semantics and consumer timeout responsibility.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26. `SecOCDataId`, `DataToAuthenticator` big-endian concatenation and freshness value handling.
- [R8] [Bosch iBooster technical characteristics](https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf) and [ATZ Electromechanical Brake Booster](https://doi.org/10.1007/s38311-018-0009-8), accessed 2026-12-26.
- [R9] [Continental — Brake Systems of the Future (hydraulic fallback and HAD redundant fallback)](https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future), accessed 2026-12-26.
- [R10] [SAE 2026-01-0801 — Technical Safety Concept Design and Verification in EMB Brake-by-Wire Systems](https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801) and [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), accessed 2026-12-26.
- [R11] [Bosch — Integrated Power Brake and redundant brake unit](https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake/), accessed 2026-12-26.
- [R12] [Chinese Journal of Mechanical Engineering — Adaptive Pressure Estimation and Control for Integrated Electro-Hydraulic Brake](https://link.springer.com/article/10.1186/s10033-024-01175-6), accessed 2026-12-26. `0–10 MPa` within 200 ms, `+/-0.1 MPa` static error *(academic actuator target)*.
- [R13] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R14] [Brake-by-Wire loss-of-braking analysis (ASIL D 10 FIT target)](https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems), accessed 2026-12-26.
- [R15] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R16] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

