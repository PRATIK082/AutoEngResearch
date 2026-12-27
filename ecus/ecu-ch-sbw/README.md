# ECU-CH-SBW ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

# ECU-CH-SBW — Steer-by-Wire Actuator / Redundant Road-Wheel Controller: Deep Per-ECU V-Model Dossier

**Layer:** `01d` — living engineering handbook · **Domain:** D2 Chassis, Braking & Dynamics  
**Canonical ID:** `ECU-CH-SBW` — Steer-by-Wire Actuator / Redundant Road-Wheel Controller · **Audit provenance:** `missing-ecu-discovery.md` §2 row 15, priority **P1**, production-emerging, input provenance `DERIVED` + `WEB-A14` / `WEB-A24` / `WEB-B##` D2 evidence anchors (not in the 153-entry canonical catalogue)  
**Host / SoC class / stack / safety / placement:** `SAFETY-ISLAND` (independent local safety ECU with redundant road-wheel actuator channels and independent power feed, fallback to `ECU-CH-EPS` on `SAFETY-ISLAND`) · AURIX TC4x-class dual-core lockstep safety MCU plus independent hardware safety monitor *(illustrative selection)* · AUTOSAR Classic Platform (CP) R24-11/R26-11, CAN FD + redundant 100/1000BASE-T1 or redundant CAN FD, AUTOSAR E2E Profile 4/5, SecOC, UDS ISO 14229-1:2026, DoIP gateway · ASIL-D *(illustrative pending OEM HARA)* with FTTI 10–20 ms *(illustrative)*, fail-operational handover to `ECU-CH-EPS` on `SAFETY-ISLAND` where a backup column coupling is fitted, otherwise UN R79 full-power-steering energy-reserve safe state · `EDGE` / `SAFETY-ISLAND`  
**Status:** Active derivation on `research/complete-ecu-vcycle-and-architecture`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA, FMEDA/DFA, dyno and HIL sign-off *(assumption)*.  
**Baselines:** [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d handbook](../README.md) · [Canonical master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 domain V-Model derivation](../domains/02-chassis-braking-dynamics.md) · [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) · [Diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md). Local-only tooling is referenced as plain-code `spec-kit` and `spec-kit-v-model` (no links).  
**Sourcing rule:** All numeric values not quoted from a cited primary source are explicitly marked *(illustrative)* or *(assumption)*. Diagram labels are quoted ASCII with no HTML line-break tags; only `flowchart`, `sequenceDiagram` and `stateDiagram-v2` are used.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-SBW` is the `SAFETY-ISLAND` road-wheel steering actuator controller for a mechanically decoupled steer-by-wire architecture. It replaces the mechanical column-to-rack torque path with redundant dual road-wheel actuator channels: a driver steering-wheel sensor/force-feedback pod (`ECU-CH-EPS` host or dedicated feedback module) converts driver hand torque and wheel angle into a bounded steering demand, while `ECU-CH-SBW` closes two independent road-wheel position and torque loops on a dual-winding steering actuator with dual redundant angle sensors, dual inverter bridges and independent supply feeds. It is distinct from `ECU-CH-EPS`, which owns hydraulic/electric power steering assist over a retained mechanical column, and from `ECU-CH-RWS`, which owns rear-wheel active steering as auxiliary steering equipment ([missing-ecu-discovery.md §2–§3](../audits/missing-ecu-discovery.md); [D2 domain §6](../domains/02-chassis-braking-dynamics.md)).

**Regulatory identity:** UN R79 04 series (consolidated [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), Supplement 6 in force 2025-10) and 03 series ([UNECE R79 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf)) govern steering equipment type approval, including complex and advanced steering systems, warnings and failure behaviour. Paragraph 5.3.2.1 requires that engine stop or failure in part of the power transmission shall cause **no immediate change in steering angle**; §5.3.1.3 permits a change in average steering ratio only within the §6.2.6 M1 driver-effort limits of **15 daN intact / 30 daN with failure**; §5.3.3.3–5.3.3.6 require full-power-steering reserve capability of at least **24 "figure of eight" manoeuvres** (40 m loop diameter at 10 km/h) for control energy source failure and **25** for energy transmission failure; §5.4.1.1 and §5.4.2.1.1–5.4.2.1.4 define red/yellow warning signals, ISO 2575 symbol J 04 where used, and start-up lamp illumination until static self-test passes ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; [D2 web evidence §2](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). UN R79 Annex 4 Auxiliary Steering Equipment failure verification (100 m radius circular test at 80 km/h for M1/N1 plus a manufacturer-defined transient test, no sudden significant change in vehicle behaviour) bounds any `ECU-CH-RWS` / `ECU-CH-CAMB` coordination requested through this controller ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

**Working concept in one sentence:** acquire dual driver-hand demand channels -> plausibilise with vehicle dynamics and ADAS lateral authority -> split into two independent road-wheel angle/torque control loops -> gate both motor phases through an independent safety monitor -> on single-channel loss continue fail-operational on the surviving channel within FTTI, and on dual or common-cause loss hand over to `ECU-CH-EPS` on `SAFETY-ISLAND` (clutched mechanical backup column, *(assumption)*) or enter the regulated full-power-steering energy-reserve safe state with red warning.

### 1.1 Placement gate G1–G5 and G11 decision

| Gate | Criterion | Verdict for `ECU-CH-SBW` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative threshold from baseline)*, fail-safe actuator loop | **PASS — binding** | Retain `SAFETY-ISLAND` / `EDGE-LOCAL`; no Ethernet or ZCU in the road-wheel angle loop |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (dual-inverter and dual-sensor I/O are axle-local, not zonal) | Keep both motor bridges, current shunts and resolver/angle interfaces on the actuator ECU board |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | Delegated | Lateral trajectory and ODD supervision remain on `ECU-CH-CA` / `ECU-AD-CTRL` in `HPC-ADAS`; only bounded steering-angle requests enter `ECU-CH-SBW` |
| `G4` | Safety redundancy / variant portability | **PASS — binding** | Two independent supplies, two clocks or independent clock monitor, two CAN FD / point-to-point channels, two actuator windings; `B(D)+B(D)` claimed only after DFA proves independence |
| `G5` | Mechanical / actuator co-location and fail-safe physical path | **Conditional** | Only vehicles with a clutched backup column can use `ECU-CH-EPS` on `SAFETY-ISLAND` as a mechanical fallback; pure steer-by-wire relies on UN R79 5.3.3 energy reserve plus minimum-risk manoeuvre |
| `G11` | Per-safety-goal FTTI and packaging-independence analysis (D2 G1/G11) | **PASS — binding** | Separate FTTI budgets for `SG-CH-SBW-01` (unintended self-steering) and `SG-CH-SBW-02` (loss of lateral motion control); common-cause packaging (shared connector, shared ground, shared coolant, single collision zone) explicitly analysed |

```mermaid
flowchart TD
  START["Candidate function SBW road wheel control"] --> G1{"G1 ASIL D or short FTTI"}
  G1 -->|"YES"| ISLAND["Retain SAFETY ISLAND ECU CH SBW"]
  G1 -->|"NO"| G2{"G2 regional high count I/O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS planning only"]
  ISLAND --> G4{"G4 dual supply clock bus winding"}
  G4 -->|"YES"| DUAL["Two independent actuator channels"]
  G4 -->|"NO"| REJECT["Reject SBW approval claim"]
  DUAL --> G11{"G11 per goal FTTI and packaging independence"}
  G11 -->|"PASS"| G5{"G5 backup column fitted"}
  G11 -->|"FAIL"| REJECT
  G5 -->|"YES"| EPSFB["Fallback to ECU CH EPS on SAFETY ISLAND"]
  G5 -->|"NO"| RESERVE["UN R79 energy reserve and minimum risk stop"]
```

### 1.2 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-SBW` — Steer-by-Wire Actuator / Redundant Road-Wheel Controller | `missing-ecu-discovery.md` §2 row 15 |
| Host | `SAFETY-ISLAND` — dedicated physically separate ECU mounted on the front axle/subframe with separated channel-A and channel-B connector and supply domains; fallback target `ECU-CH-EPS` on `SAFETY-ISLAND` for clutched-column variants *(assumption)* | `missing-ecu-discovery.md` §2; D2 `G1`, `G4`, `G5`; [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) |
| SoC class | AURIX TC4x-class 32-bit multicore safety MCU with lockstep core pair, hardware safety monitor, HSM, redundant ADC/resolver/SENT interfaces and dual ePWM units *(illustrative selection, not a mandated part)* | *(illustrative)*; [D2 domain §6](../domains/02-chassis-braking-dynamics.md) |
| Stack | AUTOSAR CP R24-11/R26-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (driver demand and actuator status) and Profile 4 (high-integrity angle/torque and ADAS request PDUs), SecOC on ADAS path, Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative pending OEM HARA)*; `SG-CH-SBW-01` prevent unintended self-steering, `SG-CH-SBW-02` prevent loss of lateral motion control; PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % ASIL-D hardware targets from public ISO 26262-5 summaries; decomposition `B(D)+B(D)` only with proven independence | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 |
| FTTI / cycle | Per-goal FTTI 10–20 ms *(illustrative)* for unintended self-steering and 20–50 ms *(illustrative)* for loss of lateral motion control; 2–5 ms angle/torque control task, 5 ms demand plausibility task *(illustrative)*; published rear-steer actuator FTT 13 ms plus ESP 100 ms = 113 ms combined reaction budget with yaw-rate change limits < 5 deg/s below 50 km/h and < 3 deg/s above 50 km/h *(published patent example, advisory only, not a normative SBW limit)* | D2 `G11`; [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26; [D2 web evidence §2](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| Power envelope | Dual independent 12 V feeds `PWR-LV-CRITICAL-A` and `PWR-LV-CRITICAL-B`; 9–16 V full-performance window *(assumption)*; cold-crank dip to 6 V *(illustrative)*; load-dump survival per ISO 16750-2 / LV 124 *(qualification target)*; peak per-winding phase current 60–90 A for <= 2 s *(illustrative)*; quiescent < 2 mA after sleep *(illustrative)*; UN R79 5.3.3 energy reserve of 24 / 25 figure-of-eight manoeuvres is a sourced type-approval requirement for full-power steering | `REQ-SBW-ENV-002`, `REQ-SBW-PERF-004`; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient with continuous torque derate above 105 C inverter board temperature *(illustrative)*; thermal shutdown of one winding must not disable the other winding's steering authority | `REQ-SBW-ENV-004` *(illustrative)* |
| Compute / memory budget | ~30–40 % CPU load at 5 ms dual-loop task, 2–4 MB Flash, 256–512 KB RAM, 64 KB NvM calibration + DTC freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): single-winding cost-reduced SBW with UN R79 energy reserve, no direct ADAS steer channel; `VAR-PSUV-001` (premium SDV/ADS): full dual-winding fail-operational SBW, direct ASIL-D ADAS channel, `ECU-CH-EPS` clutched-column fallback on `SAFETY-ISLAND`, `ECU-CH-RWS` yaw coordination, SOTIF confidence gate; `VAR-CVAN-001` (commercial van): higher rack load and crosswind map, 24 V option *(assumption)*, same dual-channel safety monitor | `REQ-SBW-VAR-001..004`; D2 §6 consolidation note |

```mermaid
flowchart LR
  subgraph DRIVER["Driver and feedback pod"]
    SW["Steering wheel dual angle and torque sensors"]
    FFB["Force feedback motor and variable ratio pod"]
    EPSFB["ECU CH EPS on SAFETY ISLAND backup column assist"]
  end
  subgraph POWER["Independent power domains"]
    PWRA["PWR LV CRITICAL A eFuse A"]
    PWRB["PWR LV CRITICAL B eFuse B"]
    ES["Full power steering energy storage"]
  end
  subgraph ECU["ECU CH SBW SAFETY ISLAND"]
    CHA["Channel A control and inverter bridge"]
    CHB["Channel B control and inverter bridge"]
    MON["Independent safety monitor and dual inverted enable"]
    DIA["E2E SecOC UDS Dem and variant coding"]
  end
  subgraph ACT["Dual road wheel actuator"]
    WINA["Winding A resolver and motor"]
    WINB["Winding B resolver and motor"]
    RACK["Steering rack and road wheels"]
    CLUTCH["Optional backup column clutch"]
  end
  SW -->|"Dual demand E2E P05"| DIA
  DIA --> CHA
  DIA --> CHB
  PWRA --> CHA
  PWRB --> CHB
  ES --> PWRA
  ES --> PWRB
  CHA -->|"Guarded phase PWM"| WINA
  CHB -->|"Guarded phase PWM"| WINB
  WINA --> RACK
  WINB --> RACK
  WINA -->|"Angle and current feedback"| MON
  WINB -->|"Angle and current feedback"| MON
  MON -->|"Enable A and enable B"| CHA
  MON -->|"Enable A and enable B"| CHB
  DIA -->|"Fallback request"| EPSFB
  EPSFB -->|"Clutched mechanical column when fitted"| CLUTCH
  CLUTCH --> RACK
  FFB <-->|"Road wheel reaction and feel model"| DIA
```

### 1.3 Operating-mode state machine

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Startup self test and dual angle zero learn pass
  INIT --> SAFE_RESERVE: Self test failure or dual channel fault at IG_ON
  ARMED --> DUAL_ACTIVE: Both channels healthy and driver demand valid
  ARMED --> DEGRADED: Single channel fault confirmed after debounce
  DUAL_ACTIVE --> DEGRADED: Channel B angle or current fault
  DUAL_ACTIVE --> DEGRADED: Channel A angle or current fault
  DUAL_ACTIVE --> SAFE_RESERVE: Common cause bus supply or monitor fault
  DEGRADED --> DUAL_ACTIVE: Channel recovers after diagnostic reset
  DEGRADED --> SAFE_RESERVE: Second independent channel fault
  DEGRADED --> EPS_FALLBACK: Backup column fitted and ECU CH EPS ready
  SAFE_RESERVE --> EPS_FALLBACK: Backup column engagement verified
  EPS_FALLBACK --> SERVICE: Minimum risk stop and workshop repair
  SAFE_RESERVE --> SERVICE: UN R79 energy reserve exhausted
  SERVICE --> INIT: Authenticated repair and ignition cycle
```

---

## 2. Use Cases

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Trace to domain and canonical IDs |
|---|---|---|---|---|---|---|
| `UC-SBW-001` | Low-speed parking steering with variable steering ratio | Driver | IG_ON, `DUAL_ACTIVE`, vehicle speed < 15 km/h *(illustrative)* | Dual hand-angle/torque demand -> ratio map -> dual road-wheel angle loops -> twin windings drive rack | ASIL-D | `UC-CH-008`, `REQ-CH-FUN-003`, `ECU-CH-SBW` |
| `UC-SBW-002` | High-speed lane change and active return-to-centre | Driver + road | Speed > 80 km/h *(illustrative)*, driver releases wheel | Speed-dependent angle limit -> return-to-centre and damping -> force-feedback pod update | ASIL-D | `UC-CH-008`, `REQ-CH-FUN-003`, `ECU-CH-VDC` |
| `UC-SBW-003` | ADAS lateral-control / MRM steering request arbitration | `ECU-CH-CA` / `ECU-AD-CTRL` | ODD valid, confidence above threshold *(assumption)* | E2E + SecOC check -> bounded request -> authority arbiter under driver override -> dual actuator loops | ASIL-D + SOTIF | `UC-CH-005`, `REQ-CH-FUN-004`, `ECU-CH-CA`, `ECU-CH-EPS` |
| `UC-SBW-004` | SOTIF false-positive ADAS steer on faded lane markings | Perception insufficiency, no E/E fault | ADAS confidence or ODD drops below gate | Monotonic ramp-out of ADAS angle request -> driver authority restored, deactivation telltale | ASIL-D + ISO 21448:2022 | `UC-CH-005`, `REQ-SBW-SAF-004` |
| `UC-SBW-005` | Single actuator-channel fault, fail-operational continuation | Hardware fault injection | Channel B winding open or resolver fault | `MON` isolates channel B within FTTI, channel A continues bounded steering with derated limit, red warning per UN R79 5.4.2.1.1, DTC freeze frame | ASIL-D | `UC-CH-012`, `REQ-SBW-SAF-002`, `REQ-SBW-DIA-002` |
| `UC-SBW-006` | Dual channel or common-cause loss with `ECU-CH-EPS` fallback | Supply, bus or monitor fault | Backup column fitted *(assumption)*, `ECU-CH-EPS` on `SAFETY-ISLAND` healthy | Verify clutch engagement -> hand over lateral authority to `ECU-CH-EPS` mechanical column path -> minimum-risk stop and red warning | ASIL-D | `UC-CH-012`, `REQ-SBW-SAF-003`, `ECU-CH-EPS` |
| `UC-SBW-007` | Pure steer-by-wire energy-reserve and minimum-risk stop | Full-power steering supply loss, no backup column | UN R79 5.3.3 conditions, >= 24 / 25 figure-of-eight reserve available | Energy-management warning -> bounded hold / drift compensation -> controlled minimum-risk deceleration via `ECU-CH-ESC` / `ECU-CH-BBW` | ASIL-D | `UC-CH-012`, `REQ-SBW-PERF-004`, `ECU-CH-ESC`, `ECU-CH-BBW` |
| `UC-SBW-008` | Workshop angle zero learn, end-stop learn and authenticated calibration | Workshop tester | Standstill, wheel straight, UDS `0x27`/`0x29` authentication passed | `0x31` routines with safing interlock -> signed NvM calibration commit -> `0x19` clear DTC | ASIL-D / SEC | `UC-CH-012`, `REQ-SBW-DIA-003`, `REQ-SBW-SEC-003` |
| `UC-SBW-009` | Cold crank, load dump, thermal derate and EMC immunity | Environmental stress | 6 V dip *(illustrative)* / load dump / 105 C board *(illustrative)* | No immediate steering angle change per UN R79 5.3.2.1, smooth torque derate, warning if reserve impaired | ASIL-D | `UC-CH-012`, `REQ-SBW-ENV-001..004` |

```mermaid
flowchart TD
  DRV["Dual driver hand angle and torque demand"] --> PLAUS["Dual channel plausibility and ratio map"]
  ADAS["ADAS bounded steer request E2E and SecOC"] --> AUTH["Authority arbiter and SOTIF confidence gate"]
  PLAUS --> AUTH
  AUTH --> SPLIT["Split to channel A and channel B set points"]
  SPLIT --> CLOOP["Independent angle and torque closed loops"]
  CLOOP --> GATE{"MON dual inverted enable gate pass"}
  GATE -->|"YES"| ACT["Dual winding road wheel actuation"]
  GATE -->|"NO"| SINGLE{"Only one channel fault"}
  SINGLE -->|"YES"| DEG["Fail operational single channel with derated limit and red warning"]
  SINGLE -->|"NO"| BACKUP{"Backup column fitted and ECU CH EPS ready"}
  BACKUP -->|"YES"| EPS["Handover to ECU CH EPS on SAFETY ISLAND"]
  BACKUP -->|"NO"| RES["UN R79 5.3.3 energy reserve and minimum risk stop"]
  ACT --> FB["Resolver angle and phase current feedback"]
  FB --> CLOOP
  DEG --> FB
```

---

## 3. Mandatory Requirement Types (8 Types, 36 Rows)

All rows use the 8-column level-chain record format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §2 and trace to canonical D2 IDs. Verification IDs pair with §4 (`ATP` acceptance, `STP` system/fault-injection, `ITP` integration, `UTP` unit). All numeric values not quoted from a cited primary source are marked *(illustrative)* or *(assumption)*.

### 3.1 Type 1 — Functional Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-FUN-001` | SYS.1 / SWE.1 | Convert dual driver steering-wheel angle and hand-torque demands into a bounded road-wheel angle set point with speed-dependent variable ratio and active return-to-centre / damping | Mechanically decoupled steering requires a validated driver-demand model | ASIL-D / P0 | `REQ-CH-FUN-003`, `UC-CH-008` | `ATP-SBW-001` vehicle track; `UTP-SBW-DEM-001` | `UC-SBW-001`, `UC-SBW-002` |
| `REQ-SBW-FUN-002` | SYS.2 / SWE.1 | Close two independent road-wheel angle and rack-force control loops on separate actuator windings, resolvers and inverter bridges, each able to hold lateral control within the single-failure envelope | Fail-operational road-wheel actuation without mechanical linkage | ASIL-D / P0 | `REQ-CH-SAF-003`, D2 `G4` | `ITP-SBW-CTRL-001` dyno; `STP-SBW-002` channel loss | `UC-SBW-005` |
| `REQ-SBW-FUN-003` | SWE.1 / SWE.3 | Arbitrative blending of driver demand, `ECU-CH-VDC` stability limits, `ECU-CH-RWS` yaw coordination and `ECU-CH-CA` / `ECU-AD-CTRL` lateral requests with unconditional driver override | Bounded external authority on safety-critical steering | ASIL-D + SOTIF / P0 | `REQ-CH-FUN-004`, `REQ-CH-IF-004` | `ITP-SBW-002` bus integration; `STP-SBW-007` SOTIF trigger | `UC-SBW-003`, `UC-SBW-004` |
| `REQ-SBW-FUN-004` | SYS.1 / SWE.2 | On confirmed dual-channel or common-cause failure, engage `ECU-CH-EPS` on `SAFETY-ISLAND` fallback where a backup column clutch is fitted, otherwise execute UN R79 5.3.3 energy-reserve minimum-risk stop | Regulated fail-operational / safe-state behaviour | ASIL-D / P0 | `REQ-CH-SAF-001`, `REQ-CH-SAF-003` | `STP-SBW-003` fault injection; `ATP-SBW-003` track | `UC-SBW-006`, `UC-SBW-007` |
| `REQ-SBW-FUN-005` | SWE.1 | Drive a variable steering-wheel force-feedback pod so driver hand torque reflects road-wheel reaction, end-stop and friction cues without masking an actuator fault | Driver controllability and UN R79 §6.2.6 effort envelope | ASIL-D / P1 | `REQ-CH-FUN-003`; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26 | `ITP-SBW-003` pod bench; `ATP-SBW-001` | `UC-SBW-001`, `UC-SBW-002` |

### 3.2 Type 2 — Performance / Timing Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-PERF-001` | SYS.1 | Prevent unintended self-steering within FTTI 10–20 ms *(illustrative)* and loss of lateral motion control within 20–50 ms *(illustrative)*, per-goal via D2 `G11` | Hazard-derived FTTI, not a blanket budget | ASIL-D / P0 | `REQ-CH-PERF-003`, `REQ-CH-SAF-001` | `STP-SBW-003` HIL fault injection | `UC-SBW-005`, `UC-SBW-006` |
| `REQ-SBW-PERF-002` | SYS.2 / SWE.2 | Run dual angle/torque loops at 2–5 ms and demand plausibility at 5 ms with bounded jitter and no task overrun *(illustrative)* | Loop latency consumes FTTI budget | ASIL-D / P0 | `REQ-CH-PERF-003` | `ITP-SBW-004` OS timing trace; `STP-SBW-004` CPU load injection | `UC-SBW-001`, `UC-SBW-005` |
| `REQ-SBW-PERF-003` | SYS.2 / SWE.3 | Execute monitored channel isolation and handover to `ECU-CH-EPS` fallback or energy-reserve mode within <= 20 ms *(illustrative)* of confirmed fault detection, with no immediate steering angle step | UN R79 5.3.2.1 no immediate steering-angle change | ASIL-D / P0 | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1, accessed 2026-12-26; `REQ-CH-SAF-003` | `STP-SBW-003` HIL transition capture | `UC-SBW-005`, `UC-SBW-006` |
| `REQ-SBW-PERF-004` | SYS.1 | Sustain at least **24 figure-of-eight manoeuvres** (40 m diameter at 10 km/h) under control energy source failure and **25** under energy transmission failure for full-power-steering variants, plus energy-management warning per UN R79 5.3.3 | Sourced type-approval energy-reserve requirement | ASIL-D / P0 | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.3.3–5.3.3.6, accessed 2026-12-26; [WP.29 2025/62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26 | `ATP-SBW-004` energy-reserve track | `UC-SBW-007` |
| `REQ-SBW-PERF-005` | SYS.1 | Keep M1 steering effort within **15 daN intact** and **30 daN with failure**, and verify no sudden significant behaviour change under UN R79 Annex 4 ASE envelope (100 m radius at 80 km/h for M1/N1) where auxiliary steering is coordinated | Sourced UN R79 effort and ASE limits | ASIL-D / P0 | [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 6.2.6 and Annex 4, accessed 2026-12-26; `REQ-CH-SAF-004` | `ATP-SBW-005` effort and ASE track | `UC-SBW-002`, `UC-SBW-007` |

### 3.3 Type 3 — Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-SAF-001` | SYS.1 | `SG-CH-SBW-01`: prevent unintended self-steering / lane departure from an uncommanded road-wheel angle; `SG-CH-SBW-02`: prevent loss of lateral motion control; FTTI per goal 10–20 ms / 20–50 ms *(illustrative)* | Public generic SBW FSA assigns ASIL-D to unintended self-steering, insufficient lateral motion, loss of lateral control and intermittent driver response | ASIL-D / P0 | `REQ-CH-SAF-001`, `HAZ-SBW-001`, `HAZ-SBW-002`; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 | `ATP-SBW-SYS1-001`, `STP-SBW-003` | `UC-SBW-005`, `UC-SBW-006`, `UC-SBW-007` |
| `REQ-SBW-SAF-002` | SYS.2 / HWE | Achieve ASIL-D hardware targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % *(public ISO 26262-5 summaries)* with lockstep core, independent safety monitor, dual supply/clock supervision, resolver and phase-current feedback; `B(D)+B(D)` only after DFA proves independence of both channels | Random hardware fault targets and conditional decomposition | ASIL-D / P0 | `REQ-CH-SAF-002`, `REQ-CH-PERF-005`; [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 | `STP-SBW-005` FMEDA and fault injection | `UC-SBW-005`, `UC-SBW-006` |
| `REQ-SBW-SAF-003` | SWE.1 / SWE.3 | Dual-inverted storage of per-channel enable words, independent monitor check of both angle loops against driver demand and yaw-rate plausibility, resolver redundancy and E2E CRC/counter check before any phase PWM enable | ASIL-D defensive gate and freedom from interference | ASIL-D / P0 | `REQ-CH-SAF-001`, `MOD-CH-001` | `UTP-SBW-MON-001`, `ITP-SBW-005` | `UC-SBW-003`, `UC-SBW-005` |
| `REQ-SBW-SAF-004` | SYS.2 | Gate `ECU-CH-CA` / `ECU-AD-CTRL` lateral requests by ODD and perception confidence per ISO 21448:2022 with monotonic ramp-out, and prevent bus-off or zonal QM tasks from delaying SBW closed-loop tasks through `SAFETY-ISLAND` isolation and FFI budget | SOTIF functional insufficiency + ISO 26262 FFI | ASIL-D + SOTIF / P0 | `REQ-CH-SAF-004`, D2 `G1`, `G11`; [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26 | `STP-SBW-007` trigger injection; `STP-SBW-006` bus-load test | `UC-SBW-003`, `UC-SBW-004` |
| `REQ-SBW-SAF-005` | SYS.1 / HWE | Prevent shared-cause loss of both channels from a single connector, ground stud, coolant loop, mechanical impact zone or shared firmware image; verify packaging independence by DFA and physical review | D2 `G11` packaging-independence requirement | ASIL-D / P0 | `REQ-CH-SAF-005`, D2 `G11` | `STP-SBW-005` DFA + physical review | `UC-SBW-006`, `UC-SBW-007` |

### 3.4 Type 4 — Security Requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-SEC-001` | SYS.2 / HWE | Enforce HSM-rooted secure boot with signature-verified A/B images and rollback protection before enabling either road-wheel inverter | UN R155 / ISO/SAE 21434 against malicious steering calibration or firmware | ASIL-D / SEC-P0 | `REQ-CH-SEC-001`; [UN R155 / UNECE vehicle regulations](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26 | `STP-SBW-008` signed/unsigned image test | `UC-SBW-008` |
| `REQ-SBW-SEC-002` | SYS.2 / SWE.2 | Protect ADAS lateral steering requests with SecOC MAC + freshness value; protect driver demand, VDC limit and actuator status PDUs with AUTOSAR E2E P04/P05; reject replayed or forged frames within the supervision window *(assumption)* | Spoofing / replay TARA on steering command path | ASIL-D / SEC-P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001` | `ITP-SBW-006` replay and MAC mismatch | `UC-SBW-003`, `UC-SBW-008` |
| `REQ-SBW-SEC-003` | SWE.1 / SWE.3 | Reject `0x2E` calibration writes and `0x31` actuator/angle-learn routines unless UDS `0x27` SecurityAccess (seed/key) **or** `0x29` Authentication (certificate-based, ISO 14229-1:2026) passes and standstill safing is satisfied *(assumption)*; log denial events | Distinguish legacy `0x27` from certificate-based `0x29`; workshop safing | ASIL-D / SEC-P1 | `REQ-CH-SEC-004`; [ISO 14229-1:2026](https://www.iso.org/standard/86449.html), accessed 2026-12-26 *(verify canonical ISO page in References)* | `ITP-SBW-007` negative-response test | `UC-SBW-008` |
| `REQ-SBW-SEC-004` | SYS.2 | Block OTA activation while `DUAL_ACTIVE`, `DEGRADED` or `EPS_FALLBACK` is set; report RXSWIN, signed calibration hash and security events to `ECU-SY-VHM` / `ECU-SY-UCM` / `ECU-SY-EDR` | UN R156 01 series safe-state update gate (in force 2026-06-04) | ASIL-D / SEC-P1 | `REQ-CH-SEC-003`; [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 | `ATP-SBW-006` OTA inhibition test | `UC-SBW-008` |

### 3.5 Type 5 — Diagnostics Requirements (DTC / UDS / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-DIA-001` | SWE.1 / SWE.2 | Implement UDS ISO 14229-1:2026 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD and via DoIP ISO 13400 gateway; `0x27` and `0x29` are distinct authentication mechanisms, never interchangeable | `REQ-CH-DIA-001`; workshop and flash access | ASIL-D / P1 | `REQ-CH-DIA-001` | `ITP-SBW-007` UDS conformance | `UC-SBW-008` |
| `REQ-SBW-DIA-002` | SWE.1 | Store DTC plus freeze frame for dual angle/torque sensor divergence, resolver fault, winding open/short, inverter desat/overcurrent, E2E/SecOC loss, supply undervoltage, monitor/lockstep fault and lost communication with the feedback pod; drive RED warning for failures impairing main steering and YELLOW for electrical defects per UN R79 5.4.2.1.1–5.4.2.1.4, with start-up bulb check until static self-test passes | UN R79 warning obligations; `REQ-CH-DIA-002`; public SBW FSA lists 145 candidate DTCs | ASIL-D / P0 | `REQ-CH-DIA-002`, [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 | `STP-SBW-003` fault injection; `ATP-SBW-007` lamp check | `UC-SBW-005`, `UC-SBW-006`, `UC-SBW-008` |
| `REQ-SBW-DIA-003` | SWE.3 | Provide `0x31` RoutineControl for dual-channel zero-point learn, end-stop learn, inverter current-offset learn and backup-clutch engagement test only under authenticated standstill safing *(assumption)* | `REQ-CH-DIA-003` | ASIL-D / P1 | `REQ-CH-DIA-003` | `ITP-SBW-008` routine test | `UC-SBW-008` |
| `REQ-SBW-DIA-004` | SYS.2 | Report RXSWIN, part number, calibration signature and energy-storage state-of-health DIDs so `ECU-SY-VHM` / `ECU-SY-UCM` gate campaigns on certified steering software and monitor UN R79 energy reserve | `REQ-CH-DIA-005`, UN R156, [WP.29 2025/62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26 | ASIL-D / P1 | `REQ-CH-DIA-005` | `ATP-SBW-006` RXSWIN check | `UC-SBW-007`, `UC-SBW-008` |

### 3.6 Type 6 — Configuration / Variant Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-VAR-001` | SYS.1 / SWE.1 | In `VAR-CEV-001`, configure single-winding fail-silent SBW with UN R79 5.3.3 energy reserve and no direct ADAS steer channel | Cost-reduced variant still needs regulatory failure behaviour | ASIL-D / P0 | `REQ-CH-VAR-001` | `ATP-SBW-005` effort and reserve check | `UC-SBW-007` |
| `REQ-SBW-VAR-002` | SYS.1 / SWE.1 | In `VAR-PSUV-001`, enable dual-winding fail-operational SBW, direct ASIL-D ADAS channel, `ECU-CH-EPS` clutched-column fallback on `SAFETY-ISLAND`, `ECU-CH-RWS` coordination and SOTIF confidence gate | Premium SDV/ADS envelopment | ASIL-D / P0 | `REQ-CH-VAR-002`, ISO 21448:2022 | `STP-SBW-003`, `STP-SBW-007` | `UC-SBW-003`, `UC-SBW-006` |
| `REQ-SBW-VAR-003` | SYS.2 | In `VAR-CVAN-001`, configure higher rack-load assist map, crosswind compensation, revised thermal derate and optional 24 V supply *(assumption)* via signed variant coding | Commercial van load envelope | ASIL-D / P0 | `REQ-CH-VAR-003` | `ATP-SBW-008` variant dyno | `UC-SBW-002` |
| `REQ-SBW-VAR-004` | SWE.2 / SWE.3 | Maintain a single signed variant-coding source of truth so fallback ownership between `ECU-CH-SBW` and `ECU-CH-EPS` never drops safety goals, DTC ownership or `Implements` traces | D2 packaging consolidation rule | ASIL-D / P0 | `REQ-CH-VAR-004` | `ITP-SBW-009` variant-matrix audit | `UC-SBW-006`, `UC-SBW-008` |

### 3.7 Type 7 — Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-IF-001` | SYS.2 / SWE.2 | Protect steering demand, actuator status and VDC limit PDUs with AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter, implicit 16-bit Data ID) or Profile 4 (CRC-32P4 poly 0x1F4ACFB13, 16-bit counter, 16-bit length, 32-bit explicit Data ID), little-endian byte order | [AUTOSAR E2E Protocol Specification R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-26; `REQ-CH-IF-001` | ASIL-D / P0 | `REQ-CH-IF-001` | `ITP-SBW-006` CRC/counter fault injection | `UC-SBW-001`, `UC-SBW-003` |
| `REQ-SBW-IF-002` | SWE.1 | Supervise dual driver demand channels `SBW_HandAngle_a/b` (deg) and `SBW_HandTorque_a/b` (Nm) with independent E2E Data IDs; divergence > 2 deg or > 0.8 Nm for > 20 ms *(illustrative)* sets plausibility fault and degrades to fail-operational single-source hold or safe state | Dual-channel defence against single sensor fault | ASIL-D / P0 | `REQ-CH-IF-002` | `UTP-SBW-DEM-004`, `STP-SBW-003` | `UC-SBW-001`, `UC-SBW-005` |
| `REQ-SBW-IF-003` | SWE.2 | Publish `SBW_RoadAngle_A/B` (deg), `SBW_RackForce_A/B` (N), `SBW_ActState`, `SBW_ReserveState` and `SBW_FallbackReq` with explicit units, integer scaling and timeout supervision | D2 §6 signal contract extension | ASIL-D / P0 | `REQ-CH-IF-003`, D2 §6 | `ITP-SBW-004` signal matrix check | `UC-SBW-005`, `UC-SBW-006` |
| `REQ-SBW-IF-004` | SWE.1 | Accept `CA_MRM_SteerReq` (deg) and `VDC_YawLimit` (deg/s) only with valid E2E + SecOC and heartbeat <= 100 ms *(illustrative)*; on timeout or ODD loss cancel ADAS request without cancelling driver steering | `REQ-CH-IF-004`; SOTIF boundary | ASIL-D / P0 | `REQ-CH-IF-004` | `STP-SBW-007` heartbeat loss | `UC-SBW-003`, `UC-SBW-004` |
| `REQ-SBW-IF-005` | SYS.2 / HWE | Terminate dual resolver/SENT angle channels, dual phase-current shunts, dual CAN FD or redundant point-to-point links and an independent `EPS_Fallback_Ready` heartbeat from `ECU-CH-EPS` on `SAFETY-ISLAND` | Physical channel separation for DFA | ASIL-D / P0 | `REQ-CH-IF-005`, `G4`, `G11` | `STP-SBW-005` DFA; `ITP-SBW-002` integration | `UC-SBW-006` |

### 3.8 Type 8 — Environmental / EMC / Thermal / Power Requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SBW-ENV-001` | SYS.2 / HWE | Demonstrate UN R10 EMC immunity and emissions so radiated or conducted disturbance cannot cause unintended road-wheel angle change or loss of driver demand | UN R79 5.4.1.4 EMC context; `REQ-CH-ENV-001` | ASIL-D / P0 | `REQ-CH-ENV-001` | `STP-SBW-009` EMC chamber | `UC-SBW-009` |
| `REQ-SBW-ENV-002` | HWE | Survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start without NvM corruption or an immediate steering-angle change; maintain UN R79 5.3.2.1 no-angle-step behaviour on supply interruption | `REQ-CH-ENV-002`; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1, accessed 2026-12-26 | ASIL-D / P0 | `REQ-CH-ENV-002` | `STP-SBW-010` supply transient bench | `UC-SBW-009` |
| `REQ-SBW-ENV-003` | SYS.2 / HWE | Feed channel A and channel B from separate `PWR-LV-CRITICAL` eFuses with independent energy-storage supervision; one eFuse trip shall never remove both steering channels or the fallback activation feed | `REQ-CH-ENV-003`, `G4`, `G11` | ASIL-D / P0 | `REQ-CH-ENV-003` | `STP-SBW-005` power fault injection | `UC-SBW-005`, `UC-SBW-006` |
| `REQ-SBW-ENV-004` | HWE / SWE.1 | Thermally derate continuous rack force above 105 C board temperature *(illustrative)* while prioritising driver steering over ADAS comfort functions; derate one winding shall not disable the other winding's authority | `REQ-CH-ENV-004` *(illustrative)* | ASIL-D / P0 | `REQ-CH-ENV-004` | `ATP-SBW-009` thermal soak | `UC-SBW-002`, `UC-SBW-009` |

---

## 4. Full V-Model Level Chain with Paired ATP / STP / ITP / UTP

Pairing rule: every `REQ-SBW-*` has an `ATP-SBW-*` acceptance criterion at SYS.1; every `SYS-SBW-*` / `HAZ-SBW-*` has an `STP-SBW-*` system or fault-injection test; every `ARCH-SBW-*` has an `ITP-SBW-*` target-bus integration test; every `MOD-SBW-*` has a `UTP-SBW-*` unit test. All gates are *target* `**Status**: Approved` pending OEM HARA, FMEDA/DFA and HIL sign-off *(assumption)*. `**Implements**:` directives bind each artefact to the requirement or safety goal it satisfies.

| Level | ASPICE 4.1 / ISO 26262 work product | Development artifact ID | Paired test plan ID | **Implements**: / objective and pass gate | Status |
|---|---|---|---|---|---|
| `DOM` | SYS.1 extraction context; stakeholder and regulatory requirements | `DOM-SBW-001` | `ATP-SBW-DOM-001` | `**Implements**:` UN R79 04 series 5.3.1–5.4.3 / Annex 4, UN R155/R156, D2 `DOM-CH-001` | **Status**: Approved *(target)* |
| `SYS.1` | SYS.1 Extract System Requirements; item definition and HARA | `SYS1-SBW-001` | `ATP-SBW-SYS1-001` | `**Implements**:` `REQ-SBW-FUN-001`, `REQ-SBW-PERF-004`, `REQ-SBW-PERF-005`; effort 15/30 daN, 24/25 reserve loops | **Status**: Approved *(target)* |
| `HAZ` | ISO 26262-3 HARA, safety goals `SG-CH-SBW-01/02`, FTTI allocation | `HAZ-SBW-001`, `HAZ-SBW-002` | `STP-SBW-HAZ-001` | `**Implements**:` `REQ-SBW-SAF-001`; ASIL-D per NHTSA generic SBW FSA; FTTI 10–20 / 20–50 ms *(illustrative)* | **Status**: Approved *(target)* |
| `SYS.2` | SYS.2 Analyze / SYS.3 Allocate; TSR, FTTI, safe state, FFI, DFA | `SYS2-SBW-001` | `STP-SBW-SYS2-001` | `**Implements**:` `REQ-SBW-SAF-002`, `REQ-SBW-SAF-005`; allocation to four SWCs + `ECU-CH-EPS` fallback | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3 hardware safety mechanisms, dual supply/inverter | `HWE-SBW-001` | `STP-SBW-HWE-001` | `**Implements**:` `REQ-SBW-ENV-001..004`, `REQ-SBW-SAF-002`; lockstep, dual resolver, desat, UN R10 / LV 124 | **Status**: Approved *(target)* |
| `SWE.1` | SWE.1 Specify Software Requirements; SSR | `REQ-SBW-SWE1-001` | `ITP-SBW-SWE1-001` | `**Implements**:` `REQ-SBW-FUN-001..005`, `REQ-SBW-SAF-003`, `REQ-SBW-DIA-001..004` | **Status**: Approved *(target)* |
| `SWE.2` | SWE.2 Design Software Architecture; SWC/RTE/VFB | `ARCH-SBW-002` | `ITP-SBW-SWE2-001` | `**Implements**:` `REQ-SBW-IF-001..005`, `REQ-SBW-PERF-002`; 4-SWC partition, E2E/SecOC, CP layers | **Status**: Approved *(target)* |
| `SWE.3` | SWE.3 Detail Software Design (repository convention) | `MOD-SBW-003` | `UTP-SBW-SWE3-001` | `**Implements**:` `REQ-SBW-PERF-003`, `REQ-SBW-SAF-003`; dual-loop runnables, angle-limit state machines, dual-inverted enable | **Status**: Approved *(target)* |
| `SWE.4` | SWE.3 construction + SWE.4 Verify Software Units | `MOD-SBW-CODE-004` | `UTP-SBW-SWE4-001` | `**Implements**:` `REQ-SBW-SAF-003`, `REQ-SBW-SEC-003`; MISRA C:2025 / CERT C, static allocation, guarded PWM | **Status**: Approved *(target)* |

```mermaid
flowchart LR
  DOM["DOM DOM SBW 001"] -->|"ATP SBW DOM 001"| S1["SYS 1 SYS1 SBW 001"]
  S1 -->|"ATP SBW SYS1 001"| HAZ["HAZ HAZ SBW 001 and 002"]
  HAZ -->|"STP SBW HAZ 001"| S2["SYS 2 SYS2 SBW 001"]
  S2 -->|"STP SBW SYS2 001"| HW["HWE HWE SBW 001"]
  HW -->|"STP SBW HWE 001"| SW1["SWE 1 REQ SBW SWE1 001"]
  SW1 -->|"ITP SBW SWE1 001"| SW2["SWE 2 ARCH SBW 002"]
  SW2 -->|"ITP SBW SWE2 001"| SW3["SWE 3 MOD SBW 003"]
  SW3 -->|"UTP SBW SWE3 001"| SW4["SWE 4 MOD SBW CODE 004"]
  SW4 -->|"UTP SBW SWE4 001"| REL["Release gate and trace closure"]
```

### 4.1 HARA and Safety Goal Chain (HAZ)

| Level | ID | Hazard / safety goal / TSR | ASIL / FTTI | **Implements**: / Trace | Verification |
|---|---|---|---|---|---|
| `HAZ` | `HAZ-SBW-001` | Unintended self-steering or uncommanded road-wheel angle step (lane departure, loss of controllability); safety goal `SG-CH-SBW-01` prevent unintended self-steering | ASIL-D *(illustrative pending OEM HARA)* / 10–20 ms *(illustrative)* | `REQ-SBW-SAF-001`; [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26 | `STP-SBW-HAZ-001`, `STP-SBW-003` |
| `HAZ` | `HAZ-SBW-002` | Loss of lateral motion control or intermittent response to driver steering input; safety goal `SG-CH-SBW-02` prevent loss of lateral motion control | ASIL-D *(illustrative pending OEM HARA)* / 20–50 ms *(illustrative)* | `REQ-SBW-SAF-001`, `REQ-SBW-PERF-004` | `STP-SBW-HAZ-001`, `ATP-SBW-004` |
| `SYS.1` | `SYS1-SBW-SAF-001` | Maintain driver command authority and no immediate steering-angle change on supply or transmission failure; regulated red/yellow warnings | ASIL-D | `REQ-SBW-SAF-001`, `REQ-SBW-PERF-003`; [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) 5.3.2.1 / 5.4.2.1, accessed 2026-12-26 | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-SAF-001` | TSR: independent monitor core, dual rails, dual resolvers, channel isolation, `B(D)+B(D)` only with DFA, fallback to `ECU-CH-EPS` or energy reserve | ASIL-D / 10–20 ms *(illustrative)* | `REQ-SBW-SAF-002`, `REQ-SBW-SAF-005` | `STP-SBW-SYS2-001`, `STP-SBW-005` |
| `SWE.1` | `SWE1-SBW-SAF-001` | SSR: E2E P04/P05, SecOC, dual demand divergence, dual resolver agreement, phase-current window and yaw plausibility before any PWM enable | ASIL-D / 5 ms *(illustrative)* | `REQ-SBW-SAF-003`, `REQ-SBW-SEC-002` | `ITP-SBW-SWE1-001` |
| `SWE.3` | `SWE3-SBW-SAF-001` | Dual-inverted `EnableA/EnableInvA` and `EnableB/EnableInvB`, independent monitor task, Dem report, red/yellow lamp drive, fallback handshake | ASIL-D / 5 ms *(illustrative)* | `MOD-SBW-003`, `REQ-SBW-SAF-003` | `UTP-SBW-MON-001` |
| `SWE.4` | `SWE4-SBW-SAF-001` | Guarded actuation `if ((EnableA == MAGIC_A) && (EnableInvA == INV_A) && E2E_OK)` before each bridge PWM write | ASIL-D | `REQ-SBW-SAF-003` | `UTP-SBW-SWE4-001` |

### 4.2 Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-SBW-001` | Provide driver-commanded road-wheel steering across the full speed envelope with variable ratio, force feedback and UN R79 effort limits | `REQ-CH-FUN-003`, `REQ-SBW-FUN-001` | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-001` | Allocate demand plausibility to `SWC-CH-SBW-DEM`, dual control loops to `SWC-CH-SBW-CTRL`, safety gate to `SWC-CH-SBW-MON`, diagnostics to `SWC-CH-SBW-DIA` | `REQ-CH-FUN-004`, `REQ-SBW-FUN-002` | `STP-SBW-SYS2-001` |
| `SWE.1` | `SWE1-SBW-001` | Compute road-wheel angle target, Ackermann split, speed-dependent angle ceiling and torque feed-forward from dual hand channels | `REQ-SBW-FUN-001`, `REQ-SBW-FUN-002` | `ITP-SBW-SWE1-001` |
| `SWE.3` | `SWE3-SBW-001` | Dual PI angle loops with resolver redundancy, rack-force observer, rate limiter and anti-windup saturation | `MOD-SBW-003` | `UTP-SBW-CTRL-001` |
| `SWE.4` | `SWE4-SBW-001` | Static fixed-point arrays, bounded loops, saturated arithmetic, dual-inverted enable words, no dynamic allocation | `REQ-SBW-SAF-003` | `UTP-SBW-SWE4-001` |

### 4.3 Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `SYS.1` | `SYS1-SBW-NFR-001` | UN R79 15/30 daN effort, 24/25 figure-of-eight reserve, no immediate angle change | `REQ-SBW-PERF-003`, `REQ-SBW-PERF-004`, `REQ-SBW-PERF-005` | `ATP-SBW-004`, `ATP-SBW-005` |
| `SYS.2` | `SYS2-SBW-IF-001` | Dual CAN FD / point-to-point channels E2E P04/P05, SecOC on ADAS path, independent supply feeds | `REQ-SBW-IF-001`, `REQ-SBW-SEC-002`, `REQ-SBW-ENV-003` | `STP-SBW-006`, `ITP-SBW-006` |
| `SWE.1` | `SWE1-SBW-NFR-001` | 2–5 ms dual-loop task, <= 5 ms demand task, 30–40 % CPU load *(illustrative)* | `REQ-SBW-PERF-002` | `ITP-SBW-SWE2-001` |
| `SWE.3` | `SWE3-SBW-IF-001` | RTE/VFB port scaling, little-endian byte order, E2E state and timeout per PDU | `REQ-SBW-IF-003` | `UTP-SBW-DIA-001` |
| `SWE.4` | `SWE4-SBW-IF-001` | Static const ratio and angle-limit maps, bounded CRC loop, no heap | `REQ-SBW-IF-001` | `UTP-SBW-SWE4-001` |

### 4.4 Hardware and Domain Chain

| Level | ID | Statement | **Implements**: / Trace | Verification |
|---|---|---|---|---|
| `DOM` | `DOM-SBW-001` | UN R79 04 series steering-equipment approval, UN R10 EMC, UN R155/R156 governance | `REQ-CH-FUN-003`, Protocol §2 | `ATP-SBW-DOM-001` |
| `SYS.1` | `SYS1-SBW-HW-001` | Dedicated `SAFETY-ISLAND` actuator ECU with dual winding, dual resolver, dual supply and optional backup-column handover to `ECU-CH-EPS` | `G1`, `G4`, `G5`, `G11` | `ATP-SBW-SYS1-001` |
| `SYS.2` | `SYS2-SBW-HW-001` | HW/SW allocation: dual MOSFET bridges, current shunts, resolver/SENT interface, HSM, lockstep MCU, independent watchdog, energy-storage supervisor | `REQ-SBW-SAF-002`, `REQ-SBW-ENV-003` | `STP-SBW-HWE-001` |
| `HWE.1` | `HWE1-SBW-001` | Dual resolver/SENT inputs with open/short detection; phase current sense with desat and flyback clamp | `REQ-SBW-IF-005`, `REQ-SBW-ENV-001` | `STP-SBW-003`, `STP-SBW-009` |
| `HWE.2` | `HWE2-SBW-001` | Dual-rail eFuse power, load-dump clamp, separate clock domains or monitored independent clock, lockstep core pair, hardware watchdog | `REQ-SBW-SAF-002`, `REQ-SBW-ENV-002` | `STP-SBW-010`, `STP-SBW-005` |
| `HWE.3` | `HWE3-SBW-001` | UN R10 EMC layout, physically separated channel-A/B connectors and cooling paths, thermal derate sensor, packaging-independence DFA | `REQ-SBW-SAF-005`, `REQ-SBW-ENV-004` | `ATP-SBW-009`, `STP-SBW-005` |

---

## 5. Software Architecture and SWC Inventory

AUTOSAR CP layered architecture: application SWCs -> RTE/VFB (E2E Transformer, SecOC) -> Services (Dem, Dcm, FiM, NvM, WdgM, Csm) -> ECU Abstraction (dual resolver driver, dual inverter/gate-driver abstraction, dual CAN FD) -> Microcontroller Drivers (ADC, ePWM, SENT, SPI, CAN FD, GPT). Four ASIL-D SWCs are derived below; each maps to `SWE.2`/`SWE.3` and dedicated `ITP`/`UTP` test plans.

```mermaid
flowchart TD
  subgraph APP["AUTOSAR CP Application Layer ASIL D"]
    DEM["SWC CH SBW DEM driver demand and feedback pod"]
    CTRL["SWC CH SBW CTRL dual angle and torque loops"]
    MON["SWC CH SBW MON safety monitor and fallback"]
    DIA["SWC CH SBW DIA E2E SecOC UDS and calibration"]
  end
  subgraph RTE["RTE and VFB"]
    E2ET["E2E Transformer P04 and P05"]
    SECOC["SecOC PDU layer"]
    VFB["VFB ports and runnables"]
  end
  subgraph BSW["BSW Services"]
    DEMB["Dem and FiM"]
    DCMB["Dcm UDS and DoIP"]
    NVMB["NvM calibration and variant coding"]
    WDGB["WdgM and WdgIf"]
  end
  subgraph ECUAL["ECU Abstraction and MCAL"]
    RESD["Dual resolver and SENT angle driver"]
    INVD["Dual inverter gate driver and current sense"]
    CANFD["Dual CAN FD driver"]
  end
  DIA <--> E2ET
  E2ET <--> SECOC
  SECOC <--> VFB
  VFB <--> DEM
  VFB <--> CTRL
  VFB <--> MON
  VFB <--> DIA
  DEM -->|"Road angle set point and ratio"| CTRL
  CTRL -->|"Raw phase duty A and B"| MON
  MON -->|"Guarded PWM enables A and B"| INVD
  RESD --> DEM
  RESD --> CTRL
  RESD --> MON
  CANFD --> DIA
  DEMB <--> MON
  DEMB <--> DIA
  DCMB <--> DIA
  NVMB <--> DIA
  WDGB --> MON
```

| SWC ID | Role | ASIL | Task and period *(illustrative)* | WCET budget *(illustrative)* |
|---|---|---|---|---|
| `SWC-CH-SBW-DEM` | Dual steering-wheel angle/torque plausibility, variable ratio, force-feedback model and UN R79 effort limiter | ASIL-D | `Task_Demand` 5 ms | 1.0 ms |
| `SWC-CH-SBW-CTRL` | Dual independent road-wheel angle and rack-force control loops, authority arbitration, SOTIF request ramp-out | ASIL-D | `Task_CtrlA` / `Task_CtrlB` 2–5 ms on isolated cores | 1.6 ms per channel |
| `SWC-CH-SBW-MON` | Independent safety monitor, dual-inverted per-channel enable gates, fallback to `ECU-CH-EPS`, warning lamp drive | ASIL-D | `Task_Mon` 5 ms on lockstep monitor path | 0.9 ms |
| `SWC-CH-SBW-DIA` | E2E/SecOC port supervision, UDS `0x27`/`0x29`, Dem/FiM, signed calibration, RXSWIN and variant coding | ASIL-D / SEC | `Task_Dia` 10 ms + event-triggered UDS | 0.8 ms |

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-CH-SBW-DEM` — Driver Demand and Force-Feedback Plausibility

**Purpose:** acquire dual steering-wheel angle and hand-torque sensor channels over redundant interfaces, plausibilise divergence, apply speed-dependent variable steering ratio and UN R79 §6.2.6 effort limits (15 daN intact / 30 daN failed for M1), and drive the force-feedback pod with a road-reaction and end-stop model that never masks a steering fault.

```mermaid
flowchart LR
  SA["Hand angle channel A"] --> PLAUS["Dual channel plausibility and debounce"]
  SB["Hand angle channel B"] --> PLAUS
  TA["Hand torque channel A"] --> PLAUS
  TB["Hand torque channel B"] --> PLAUS
  VSPD["Vehicle speed and IMU yaw"] --> RATIO["Speed dependent ratio and effort limit"]
  PLAUS --> RATIO
  RATIO --> SET["Road wheel angle set point and rate limit"]
  SET --> OUT["Port SBW_RoadAngleTarget"]
  FB["Road angle A and rack force"] --> FFB["Force feedback and end stop model"]
  RATIO --> FFB
  FFB --> POD["Steering wheel feedback pod torque"]
  PLAUS --> STATE["Port SBW_DemandState"]
```

```mermaid
flowchart TD
  ST["5 ms demand runnable"] --> DUAL{"Both hand channels plausible"}
  DUAL -->|"YES"| AVG["Conservative average angle and torque"]
  DUAL -->|"NO"| DIV{"Divergence over threshold and debounce"}
  DIV -->|"NO"| HOLD["Hold last valid demand during short debounce"]
  DIV -->|"YES"| SINGLE{"One channel valid"}
  SINGLE -->|"YES"| ONE["Single channel derated demand and yellow warning"]
  SINGLE -->|"NO"| FAIL["Demand invalid request MON degraded or safe state"]
  AVG --> LIM{"Within UN R79 effort and speed angle envelope"}
  LIM -->|"YES"| SET["Publish road angle target"]
  LIM -->|"NO"| CLAMP["Saturate to calibrated angle ceiling and warn"]
  HOLD --> SET
  ONE --> SET
  SET --> FFB["Compute feedback torque and end stop cues"]
  FAIL --> SAFE["Fail safe branch no new steering demand"]
```

```mermaid
sequenceDiagram
  autonumber
  participant POD as Feedback pod sensors
  participant DEM as SWC CH SBW DEM
  participant DIA as SWC CH SBW DIA
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  POD->>DEM: Dual angle and hand torque frames
  DEM->>DIA: Request E2E status and speed plausibility
  DIA-->>DEM: Valid E2E P05 and vehicle speed
  DEM->>DEM: Divergence debounce and variable ratio map
  DEM->>CTRL: SBW_RoadAngleTarget and rate limit
  DEM->>POD: Feedback torque with road reaction
  Note over POD,MON: Inject hand angle channel B stuck fault
  POD-->>DEM: Channel B frozen while channel A turns
  DEM->>DEM: Divergence exceeds 2 deg for 20 ms illustrative
  DEM->>DIA: Dem event dual sensor divergence
  DEM->>MON: Demand degraded single channel state
  MON->>CTRL: Allow bounded single source hold with warning
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> DUAL_OK: Dual zero learn and plausibility pass
  INIT --> DEMAND_FAIL: Dual invalid at startup
  DUAL_OK --> SINGLE_OK: One channel invalid after debounce
  SINGLE_OK --> DUAL_OK: Both channels recovered
  SINGLE_OK --> DEMAND_FAIL: Remaining channel invalid
  DUAL_OK --> CLAMPED: Target beyond speed or effort envelope
  CLAMPED --> DUAL_OK: Demand returns inside envelope
  DUAL_OK --> DEMAND_FAIL: Common cause sensor or E2E loss
  DEMAND_FAIL --> INIT: Authenticated repair and ignition cycle
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_HandAngle_a/b`, `SBW_HandTorque_a/b` | deg, Nm | Independent E2E Data IDs, divergence > 2 deg / > 0.8 Nm for > 20 ms *(illustrative)* | 5 ms *(illustrative)* |
| In | `CH_ESC_RefSpeed`, `CH_IMU_YawRate` | m/s, deg/s | E2E P05 / P04 via `SWC-CH-SBW-DIA` | 5 ms *(illustrative)* |
| Out | `SBW_RoadAngleTarget`, `SBW_RateLimit` | deg, deg/s | Internal ASIL-D VFB -> `CTRL` | 5 ms *(illustrative)* |
| Out | `SBW_FeedbackTrq`, `SBW_DemandState` | Nm, bitfield | To feedback pod and `MON` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Demand` 5 ms *(illustrative)*, WCET 1.0 ms *(illustrative)*; calibration: variable-ratio curve vs speed, M1 15 daN / 30 daN effort ceilings sourced from UN R79 §6.2.6, divergence debounce 20 ms *(illustrative)*, feedback stiffness/damping and end-stop gradient *(illustrative)*; signed NvM storage with variant binding.

**Failure modes and DTC / UDS** *(hex codes illustrative pending OEM J2012 matrix)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Hand angle or torque channel open/short | Dual divergence / sensor diagnostics | Single-channel derated demand, yellow warning | `C0460`, `C0461`, `0x19` freeze frame |
| Dual demand implausible or E2E loss | Both channels invalid / CRC counter fail | No new steering demand, request `MON` degraded or safe state | `U0100`, `U0121`, `C0462` *(illustrative)* |
| Feedback pod motor overcurrent | Current sense and thermal model | Reduce feedback torque, preserve road-wheel control | `C0470` *(illustrative)* |
| Steering effort beyond UN R79 envelope | Effort estimator vs 15/30 daN | Saturate assist/feedback and warn driver | `C0465` *(illustrative)*, lamp check |

### 6.2 `SWC-CH-SBW-CTRL` — Dual Road-Wheel Angle and Torque Control Loops

**Purpose:** run two physically and logically independent closed loops on channel A and channel B windings; convert the bounded angle set point into dual resolver-validated motor commands with rack-force observer, anti-windup and speed-dependent angle ceiling; arbitrate `ECU-CH-VDC` stability limits, `ECU-CH-RWS` yaw coordination and `ECU-CH-CA` / `ECU-AD-CTRL` requests with monotonic SOTIF ramp-out.

```mermaid
flowchart LR
  TGT["SBW RoadAngleTarget"] --> ARB["Authority arbiter and VDC envelope"]
  ADAS["CA MRM SteerReq E2E SecOC"] --> SOTIF["ODD and confidence gate"]
  SOTIF --> ARB
  VDC["VDC YawLimit and RWS limit"] --> ARB
  ARB --> LIM["Speed dependent angle and rate limiter"]
  LIM --> LOOPA["Loop A angle and torque PI"]
  LIM --> LOOPB["Loop B angle and torque PI"]
  RESA["Resolver A and current A"] --> LOOPA
  RESB["Resolver B and current B"] --> LOOPB
  LOOPA --> RAWA["Raw duty A"]
  LOOPB --> RAWB["Raw duty B"]
  RAWA --> MONOUT["Request MON guarded enable"]
  RAWB --> MONOUT
```

```mermaid
flowchart TD
  ST["2 to 5 ms dual loop runnable"] --> EN{"Driver demand valid and MON enabled"}
  EN -->|"NO"| SAFE["Zero phase duty both channels"]
  EN -->|"YES"| CHA{"Channel A resolver and current plausible"}
  EN -->|"YES"| CHB{"Channel B resolver and current plausible"}
  CHA -->|"NO"| ISOA["Isolate channel A request MON single channel B"]
  CHA -->|"YES"| PIAA["Loop A PI with anti windup and saturation"]
  CHB -->|"NO"| ISOB["Isolate channel B request MON single channel A"]
  CHB -->|"YES"| PIBB["Loop B PI with anti windup and saturation"]
  PIAA --> AGREE{"Angle A and B agree within threshold"}
  PIBB --> AGREE
  AGREE -->|"YES"| BOTH["Balanced dual winding torque split"]
  AGREE -->|"NO"| DIVG["Angle divergence fault request MON"]
  ISOA --> SINGLE["Single channel derated angle ceiling"]
  ISOB --> SINGLE
  BOTH --> PWM["Raw duty A and B to MON"]
  SINGLE --> PWM
  DIVG --> SAFE
```

```mermaid
sequenceDiagram
  autonumber
  participant DEM as SWC CH SBW DEM
  participant DIA as SWC CH SBW DIA
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant INV as Dual inverter and rack
  DEM->>CTRL: Road angle target 12 deg illustrative
  DIA->>CTRL: VDC limit and ADAS SecOC status valid
  CTRL->>CTRL: Split set point and run loop A and loop B
  CTRL->>MON: Raw duty A and duty B with angle agreement OK
  MON->>INV: Guarded enable A and B plus PWM
  INV-->>CTRL: Resolver angle A and B plus phase currents
  Note over INV,MON: Inject channel B resolver open circuit
  INV-->>CTRL: Channel B angle invalid and current window fail
  CTRL->>MON: Channel B isolated, request single channel A continuation
  MON->>INV: Clear enable B keep enable A with derated angle ceiling
  MON->>DIA: Request Dem C0481 and red warning
```

```mermaid
stateDiagram-v2
  [*] --> PASSIVE
  PASSIVE --> DUAL_TRACK: Driver demand above zero and dual resolver healthy
  DUAL_TRACK --> ARB_ACTIVE: ADAS authority granted within ODD
  ARB_ACTIVE --> DUAL_TRACK: ADAS ramp out or driver override
  DUAL_TRACK --> SINGLE_TRACK: One winding or resolver isolated
  SINGLE_TRACK --> DUAL_TRACK: Fault cleared and diagnostic reset
  SINGLE_TRACK --> FAULT_SAFE: Second independent channel fault
  DUAL_TRACK --> FAULT_SAFE: Dual resolver divergence common cause
  ARB_ACTIVE --> FAULT_SAFE: Unbounded authority conflict
  FAULT_SAFE --> PASSIVE: Minimum risk stop and workshop repair
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_RoadAngleTarget`, `SBW_RateLimit` | deg, deg/s | Internal VFB from `DEM` | 5 ms *(illustrative)* |
| In | `CA_MRM_SteerReq`, `VDC_YawLimit`, `VDC_RWS_Limit` | deg, deg/s, deg | E2E P04 + SecOC via `DIA` | 5 ms *(illustrative)* |
| In | `SBW_ResolverA/B`, `SBW_PhaseCurrentA/B` | deg, A | Dual SENT/resolver + ADC diagnostic | 2–5 ms *(illustrative)* |
| Out | `SBW_RawDutyA/B`, `SBW_AngleAgreement`, `SBW_ActState` | duty %, bool, enum | Internal VFB -> `MON` | 2–5 ms *(illustrative)* |
| Out | `SBW_RoadAngle_A/B`, `SBW_RackForce_A/B` | deg, N | E2E P05/P04 via `DIA` | 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_CtrlA` / `Task_CtrlB` 2–5 ms on isolated cores *(illustrative)*, WCET 1.6 ms each *(illustrative)*; calibration: dual-loop PI gains per winding, rack-force observer limits, resolver divergence threshold and debounce *(illustrative)*, speed-dependent angle ceiling, SOTIF confidence ramp-out rate *(assumption)*, thermal derate above 105 C board *(illustrative)*. UN R79 Annex 4 ASE 100 m radius / 80 km/h and 15/30 daN effort are sourced acceptance targets, not calibration constants.

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Winding A or B open / short / desat | Phase current window, desat, resolver loss | Isolate affected winding, continue on surviving channel with derated ceiling | `C0471`–`C0485` per winding, `0x31` inverter self-test |
| Dual resolver angle divergence | Independent angle comparison > threshold *(illustrative)* | Inhibit both PWM bridges, request `MON` safe state | `C0480`, `C0481` *(illustrative)* |
| End-stop stall or mechanical jam | Angle not tracking duty, current spike | Limit duty, de-energise both bridges, red warning | `C0486` *(illustrative)*, freeze frame |
| ADAS authority conflict or stale request | E2E/SecOC timeout, ODD/confidence loss | Monotonic ADAS ramp-out, driver authority restored | `U0293`, `C1A10` *(illustrative)* |

### 6.3 `SWC-CH-SBW-MON` — Safety Monitor and `ECU-CH-EPS` Fallback Gate

**Purpose:** run an independent monitor path that verifies `DEM` demand plausibility, `CTRL` angle agreement and yaw-rate feedback, E2E/SecOC status, watchdog, supply/energy reserve and winding current feedback; gate each bridge with dual-inverted per-channel enable words; isolate a single faulty channel within FTTI; and on dual or common-cause loss arbitrate fallback to `ECU-CH-EPS` on `SAFETY-ISLAND` (clutched backup column) or the UN R79 5.3.3 energy-reserve minimum-risk stop. This SWC is the primary technical-safety mechanism for `SG-CH-SBW-01` / `SG-CH-SBW-02`.

```mermaid
flowchart LR
  DEM["DEM demand state"] --> CHK["Independent plausibility checks"]
  CTRL["CTRL raw duty A and B"] --> CHK
  DIA["DIA E2E SecOC supply and energy status"] --> CHK
  RES["Dual resolver and current feedback"] --> CHK
  WDG["WdgM alive supervision"] --> CHK
  CHK --> DEC{"All ASIL D gates pass"}
  DEC -->|"YES"| DUAL["Dual inverted enable A and B magic words"]
  DEC -->|"NO"| SINGLE{"Only channel A or B faulty"}
  SINGLE -->|"YES"| ISO["Clear faulty enable retain healthy bridge"]
  SINGLE -->|"NO"| FB{"Backup column and ECU CH EPS ready"}
  FB -->|"YES"| EPS["Handover to ECU CH EPS on SAFETY ISLAND"]
  FB -->|"NO"| RESERVE["Clear both enables energy reserve and red warning"]
  DUAL --> DRV["Guarded PWM outputs A and B"]
  ISO --> DRV
  EPS --> WARN["Red warning and EDR snapshot"]
  RESERVE --> WARN
```

```mermaid
flowchart TD
  TOP["5 ms monitor runnable"] --> E2E{"E2E CRC counter and Data ID OK"}
  E2E -->|"NO"| FAIL["Set dual channel safe state"]
  E2E -->|"YES"| WDG{"WdgM and lockstep OK"}
  WDG -->|"NO"| FAIL
  WDG -->|"YES"| DEMOK{"Dual hand demand plausible"}
  DEMOK -->|"NO"| FAIL
  DEMOK -->|"YES"| RESOK{"Resolver A and B agree"}
  RESOK -->|"NO"| CHISO{"Single resolver fault confirmed"}
  CHISO -->|"YES"| ONE["Clear faulty bridge enable keep other bridge"]
  CHISO -->|"NO"| FAIL
  RESOK -->|"YES"| CUR{"Phase current in expected window"}
  CUR -->|"NO"| CHISO
  CUR -->|"YES"| YAW{"Steering direction reduces yaw error"}
  YAW -->|"NO"| FAIL
  YAW -->|"YES"| PWR{"Dual supply and energy reserve OK"}
  PWR -->|"NO"| ENRES["Energy management warning and reserve mode"]
  PWR -->|"YES"| PASS["Write EnableA 0xA55A InvA 0x5AA5 EnableB 0x5A5A InvB 0xA5A5"]
  ONE --> PASS
  ENRES --> PASS
  FAIL --> CLEAR["Clear all enable words and request fallback decision"]
  PASS --> OUT["Release guarded PWM per healthy channel"]
  CLEAR --> DEM["Dem event red warning lamp and EDR snapshot"]
```

```mermaid
sequenceDiagram
  autonumber
  participant SENS as Resolvers and E2E
  participant DEM as SWC CH SBW DEM
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant DIA as SWC CH SBW DIA
  participant EPS as ECU CH EPS on SAFETY ISLAND
  participant DRV as Dual inverter bridges
  DEM->>MON: Dual demand state
  CTRL->>MON: Raw duty A and B with angle agreement OK
  SENS->>DIA: E2E protected PDUs and resolver diagnostics
  DIA->>MON: E2E SecOC supply and energy reserve status
  MON->>MON: Independent yaw direction and angle plausibility check
  MON->>DRV: Dual inverted enables A and B plus guarded PWM
  DRV-->>MON: Phase current feedback
  Note over SENS,DRV: Inject common cause channel A and B supply loss
  DIA->>MON: Supply A FAIL and Supply B FAIL
  MON->>DRV: Clear all enable words de energise both bridges
  MON->>EPS: Query EPS_Fallback_Ready and request clutch engagement
  EPS-->>MON: Backup column ready within 20 ms illustrative
  MON->>EPS: Grant lateral control authority and engage clutch
  MON->>DIA: Request red warning Dem C0490 and EDR snapshot
  Note over MON,EPS: If no backup column fitted enter UN R79 energy reserve minimum risk stop
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ARMED: Power on self test E2E healthy and zero learn pass
  INIT --> SAFE_RESERVE: Self test failure
  ARMED --> DUAL_GATED: Both channel enable words valid
  ARMED --> SINGLE_GATED: One channel isolated after fault
  DUAL_GATED --> SINGLE_GATED: Single channel angle or current fault within FTTI
  SINGLE_GATED --> DUAL_GATED: Fault cleared and diagnostic reset pass
  SINGLE_GATED --> EPS_HANDOVER: Second independent fault and backup column ready
  DUAL_GATED --> SAFE_RESERVE: Common cause bus supply or monitor fault
  EPS_HANDOVER --> MIN_RISK: Minimum risk stop completed
  SAFE_RESERVE --> MIN_RISK: UN R79 energy reserve exhausted
  SAFE_RESERVE --> INIT: Authenticated repair and ignition cycle
  MIN_RISK --> SERVICE: Workshop repair
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | `SBW_RawDutyA/B`, `SBW_AngleAgreement` | duty %, bool | Internal VFB from `CTRL` | 2–5 ms *(illustrative)* |
| In | `SBW_DemandState`, `CH_E2E_Status`, `CH_SecOC_Status`, `SBW_ReserveState` | bitfields, enum | From `DEM` / `DIA` / HW | 5 ms *(illustrative)* |
| In | `SBW_ResolverA/B`, `SBW_PhaseCurrentA/B`, `WdgM_Mode` | deg, A, enum | Dual SENT/resolver + ADC / WdgM | 2–5 ms *(illustrative)* |
| Out | `SBW_EnableA`, `SBW_EnableInvA`, `SBW_EnableB`, `SBW_EnableInvB` | 0xA55A / 0x5AA5 / 0x5A5A / 0xA5A5 | Dual-inverted storage + hardware monitor | 2–5 ms *(illustrative)* |
| Out | `SBW_FallbackReq`, `EPS_Fallback_Ready`, `SBW_WarningLamp`, `SBW_SafeState` | bool, bool, enum, enum | To `ECU-CH-EPS`, DIA / EDR | Event / 5 ms *(illustrative)* |

**Scheduling & calibration:** `Task_Mon` 5 ms on independent monitor path *(illustrative)*, WCET 0.9 ms *(illustrative)*; watchdog alive/timeout window 10–20 ms *(illustrative)*; resolver divergence threshold and debounce *(illustrative)*; phase-current window *(illustrative)*; fallback handshake timeout 20 ms *(illustrative)*; red/yellow warning lamp activation obeying UN R79 5.4.2.1.1–5.4.2.1.4 and start-up bulb check per 5.4.2.1.4 ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Monitor core / lockstep mismatch | Hardware lockstep and WdgM | Hardware reset, all bridges de-energised, fallback or energy reserve | `B1342` ECU internal fault |
| Dual resolver divergence or common-cause E2E/SecOC failure | Independent comparison / CRC MAC fail | Clear all enables, handover to `ECU-CH-EPS` or UN R79 reserve, red warning | `C0480`, `U0100`, `U1A00` *(illustrative)* |
| Both supply eFuses or energy storage fail | Dual rail supervision | No immediate angle change, energy-reserve warning, minimum-risk stop | `C0490` *(illustrative)*, `0x19` |
| Fallback handshake timeout to `ECU-CH-EPS` | `EPS_Fallback_Ready` heartbeat loss | Do not release brake/steer conflict; execute minimum-risk stop with `ECU-CH-ESC` | `U0121`, `C0491` *(illustrative)* |

### 6.4 `SWC-CH-SBW-DIA` — E2E, Diagnostics, Authentication and Calibration Gateway

**Purpose:** terminate RTE/VFB E2E Transformer and SecOC PDU checks, translate UDS ISO 14229-1:2026 requests over CAN FD and DoIP, keep `0x27` SecurityAccess (seed/key) strictly distinct from `0x29` Authentication (certificate/PKI-based role authentication), manage Dem/FiM events and freeze frames, store signed calibration and variant coding in NvM, report RXSWIN and energy-storage state, and enforce workshop safing interlocks.

```mermaid
flowchart LR
  CAN["Dual CAN FD PDUs DEM CTRL MON EPS"] --> E2E["E2E P04 P05 Check and Protect"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> PORT["RTE VFB port status"]
  UDS["Dcm UDS 0x10 0x19 0x22 0x27 0x28 0x29 0x2E 0x31 0x3E"] --> AUTH["0x27 seed key and 0x29 certificate separate roles"]
  AUTH --> ROUTE["DID RID and routine dispatch"]
  ROUTE --> NVM["NvM signed calibration and variant coding"]
  ROUTE --> DEM["Dem and FiM events and freeze frames"]
  ROUTE --> RID["0x31 zero learn end stop learn clutch test"]
  PORT --> MON["E2E SecOC supply and energy status to MON"]
  DEM --> LAMP["Red yellow warning and EDR snapshot"]
  NVM --> VARIANT["VAR CEV 001 PSUV 001 CVAN 001"]
```

```mermaid
sequenceDiagram
  autonumber
  participant TST as Workshop tester
  participant GW as Gateway DoIP ISO 13400
  participant DIA as SWC CH SBW DIA
  participant MON as SWC CH SBW MON
  participant NVM as NvM and HSM
  participant DEM as Dem and Dcm
  TST->>GW: UDS 0x22 read RXSWIN part number and energy state DID
  GW->>DIA: Routed UDS request
  DIA->>NVM: Read signed RXSWIN DID
  DIA-->>TST: Positive response with RXSWIN and energy state
  TST->>DIA: UDS 0x27 SecurityAccess requestSeed
  DIA-->>TST: Seed from HSM
  TST->>DIA: UDS 0x27 sendKey legacy workshop role
  DIA->>DIA: Verify key and role permissions
  TST->>DIA: UDS 0x29 Authentication certificate for OEM diagnostic role
  DIA->>NVM: Verify certificate chain and HSM signature
  alt Certificate and safing satisfied
    TST->>DIA: UDS 0x2E write angle zero calibration
    DIA->>MON: Query DUAL_ACTIVE DEGRADED EPS_FALLBACK and standstill
    MON-->>DIA: Standstill and no active steering
    DIA->>NVM: Commit signed calibration
    DIA-->>TST: 0x2E positive response
  else Signature invalid or active steering
    DIA-->>TST: NRC 0x22 conditionsNotCorrect or 0x33 securityAccessDenied
    DIA->>DEM: Log security event
  end
  TST->>DIA: UDS 0x31 RoutineControl zero learn and end stop learn
  DIA->>MON: Request guarded isolated actuator test
  MON-->>DIA: Test result and resolver feedback
  DEM-->>TST: 0x19 DTC and freeze frame readout
```

**Inputs / outputs**

| Direction | Name | Unit / encoding | E2E / supervision | Update |
|---|---|---|---|---|
| In | Dual CAN FD PDUs from `DEM`, `VDC`, `CA`, `ECU-CH-EPS` | AUTOSAR PDU, little-endian | E2E P04/P05 + SecOC MAC/freshness | 2–10 ms *(illustrative)* |
| In | UDS requests `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` | ISO 14229-1:2026 | `0x27` seed/key or `0x29` certificate auth + safing | Event |
| Out | `CH_E2E_Status`, `CH_SecOC_Status`, `SBW_ReserveState`, `SBW_DemandState` | bitfields, enum | To `DEM` / `CTRL` / `MON` | 5 ms *(illustrative)* |
| Out | `SBW_Dem_EventReq`, `SBW_WarningLamp`, `SBW_RXSWIN` | event, enum, string | To `MON`, `ECU-SY-EDR`, gateway | Event / on request |

**Scheduling & calibration:** `Task_Dia` 10 ms *(illustrative)* plus event-triggered UDS handler; E2E MaxDeltaCounter per PDU *(illustrative, bound to bus cycle)*; SecOC freshness resynchronisation policy *(assumption)*; calibration signature public-key hash stored in HSM; OTA activation blocked while `DUAL_ACTIVE` / `DEGRADED` / `EPS_FALLBACK` (`REQ-SBW-SEC-004`).

**Failure modes and DTC / UDS** *(hex codes illustrative)*

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| E2E CRC / counter / timeout | AUTOSAR E2E Check status | PDU discarded; `MON` degrades affected function | `U0100`, `U0121`, `U0140` |
| SecOC MAC or freshness failure | SecOC verify status | Cancel ADAS request; log security event | `U1A00` *(illustrative)*, `0x29` auth event |
| Unsigned or mismatched calibration / variant coding | HSM signature and variant hash at boot | Refuse actuator enable, retain fallback or reserve mode | `U0300`, NRC `0x33` / `0x22` |
| Lost communication with feedback pod or `ECU-CH-EPS` | Timeout supervision | Degrade demand or inhibit fallback handshake, minimum-risk stop | `U0100`, `U0121`, `C0491` *(illustrative)* |

---

## 7. End-to-End Fault Injection and Recovery Sequence

```mermaid
sequenceDiagram
  autonumber
  participant DRV as Driver
  participant POD as Feedback pod and ECU CH EPS
  participant DEM as SWC CH SBW DEM
  participant CTRL as SWC CH SBW CTRL
  participant MON as SWC CH SBW MON
  participant DIA as SWC CH SBW DIA
  participant INV as Dual road wheel inverter
  DRV->>POD: Steer wheel and apply hand torque
  POD->>DIA: Dual angle and torque E2E P05
  DIA->>DEM: Validated demand and vehicle speed
  DEM->>CTRL: Road angle target and rate limit
  CTRL->>MON: Raw duty A and B with angle agreement OK
  MON->>INV: Dual inverted enables and guarded PWM
  INV-->>CTRL: Resolver angle A and B and phase currents
  Note over DEM,INV: Inject channel B winding open plus common supply B undervoltage
  CTRL->>MON: Channel B resolver and current fault
  MON->>INV: Clear enable B retain enable A and derate angle ceiling
  MON->>DIA: Request Dem C0481 and red warning
  Note over MON,POD: Inject second fault channel A supply undervoltage
  DIA->>MON: Supply A and B both failed
  MON->>INV: Clear enable A and enable B within FTTI
  MON->>POD: Query EPS_Fallback_Ready on SAFETY ISLAND
  POD-->>MON: Backup column ready and clutch closed
  MON->>POD: Grant lateral authority to ECU CH EPS fallback
  DIA-->>DRV: Red steering warning per UN R79 5.4.2.1.1
  POD-->>DRV: Mechanical column and EPS assist steer vehicle to minimum risk stop
  DIA->>DIA: Freeze frame and EDR safety snapshot
  Note over MON,DIA: Ignition cycle and authenticated workshop repair
  DIA->>DEM: E2E healthy calibration signature verified
  DEM->>CTRL: Dual plausibility restored
  MON->>INV: Re enable guarded dual bridges after self test
```

---

## 8. Module Design and Code-Level Design (SWE.3 / SWE.4)

**SWE.3 module contract (`SBW_Mon_Gate`):** ports `RawDutyA`, `RawDutyB`, `DemandStateBitfield`, `E2EStatus`, `SecOCStatus`, `ResolverA/B`, `PhaseCurrentA/B`, `SupplyState`; runnable `RE_MonGate_5ms`; internal data `uint16 enable_a`, `uint16 enable_inv_a`, `uint16 enable_b`, `uint16 enable_inv_b`, `uint16 dem_bitmask`; return codes `SBW_OK (0)`, `SBW_NOT_OK (1)`, `SBW_DEGRADED (2)`, `SBW_FALLBACK (3)`; error handling = clear affected or both enable words, request Dem event, raise fallback or UN R79 energy-reserve flag; no dynamic allocation and all loops bounded by compile-time constant `SBW_NUM_CHANNELS`.

**SWE.4 code-level pattern** — MISRA C:2025 / CERT C oriented, static allocation, dual-inverted per-channel safety storage, E2E and Dem guards:

```c
#include "E2E.h"
#include "Dem.h"
#include "Sbw_Types.h"

#define SBW_NUM_CHANNELS        (2U)
#define SBW_ENABLE_A_MAGIC      (0xA55AU)
#define SBW_ENABLE_A_INVERSE    (0x5AA5U)
#define SBW_ENABLE_B_MAGIC      (0x5A5AU)
#define SBW_ENABLE_B_INVERSE    (0xA5A5U)
#define SBW_OK                  (0U)
#define SBW_NOT_OK              (1U)
#define SBW_DEGRADED            (2U)
#define SBW_FALLBACK            (3U)

static uint16 Sbw_EnableA;
static uint16 Sbw_EnableInvA;
static uint16 Sbw_EnableB;
static uint16 Sbw_EnableInvB;

static void Sbw_ClearAllEnable(void)
{
    Sbw_EnableA = 0U;
    Sbw_EnableInvA = 0xFFFFU; /* dual-inverted invalid pattern */
    Sbw_EnableB = 0U;
    Sbw_EnableInvB = 0xFFFFU;
}

uint8 Sbw_MonGate_5ms(const Sbw_RawReqType *req,
                      const Sbw_PlhType *plh,
                      uint16 e2e_status,
                      const uint16 resolver_delta,
                      const uint16 channel_current[SBW_NUM_CHANNELS])
{
    uint8 idx;
    uint8 ret = SBW_OK;

    if ((req == NULL_PTR) || (plh == NULL_PTR) || (channel_current == NULL_PTR)) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_B1342, DEM_EVENT_STATUS_FAILED);
        return SBW_NOT_OK;
    }
    if (e2e_status != E2E_OK) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_E2E, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    if (resolver_delta > SBW_RESOLVER_DELTA_MAX) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_RES_DIV, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    for (idx = 0U; idx < SBW_NUM_CHANNELS; ++idx) {
        if ((req->Duty[idx] > SBW_DUTY_MAX) ||
            (channel_current[idx] > SBW_CURRENT_MAX)) {
            Sbw_ClearAllEnable();
            Dem_ReportErrorStatus(DEM_EVENT_SBW_INV, DEM_EVENT_STATUS_FAILED);
            return SBW_DEGRADED;
        }
    }
    if (plh->DemandState != SBW_DEMAND_OK) {
        Sbw_ClearAllEnable();
        Dem_ReportErrorStatus(DEM_EVENT_SBW_DEMAND, DEM_EVENT_STATUS_FAILED);
        return SBW_FALLBACK;
    }
    Sbw_EnableA = SBW_ENABLE_A_MAGIC;
    Sbw_EnableInvA = SBW_ENABLE_A_INVERSE;
    Sbw_EnableB = SBW_ENABLE_B_MAGIC;
    Sbw_EnableInvB = SBW_ENABLE_B_INVERSE;
    return ret;
}
```

---

## Reality Cross-Check

- **UN R79 04 series is the binding type-approval anchor, and its failure criteria are numeric and observable.** [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) (04 series, Supplement 6 in force 2025-10) and [UN R79 Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf) require no immediate steering-angle change on engine stop or transmission failure (5.3.2.1), M1 steering effort 15 daN intact / 30 daN failed (6.2.6), 24 / 25 figure-of-eight manoeuvres at 10 km/h with 40 m loops for full-power-steering energy reserve (5.3.3.3–5.3.3.6), red/yellow warnings and start-up lamp verification (5.4.2.1.1–5.4.2.1.4), and Annex 4 ASE verification at 100 m radius / 80 km/h ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [WP.29 2025/62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26). A "fail-silent = zero torque" design is therefore **not** automatically acceptable for mechanically decoupled SBW: the dossier keeps a managed handover to `ECU-CH-EPS` where a backup column exists and otherwise a regulated energy-reserve path.
- **ASIL-D for SBW is supported by a public safety assessment, not just the catalogue.** [NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) (generic steer-by-wire functional safety assessment) assigns ASIL-D to unintended self-steering, insufficient lateral motion, loss of lateral motion control and intermittent response to driver input, and derives 81 functional safety requirements and 145 candidate DTCs (accessed 2026-12-26). This dossier's four-SWC partition and DTC table are a derived superset, not a production certification claim; OEM HARA and item-level safety goals remain open *(assumption)*.
- **FTTI must be goal- and speed-dependent, not a copied EPS budget.** A public rear-steer angle-limit patent documents a 13 ms actuator FTT at 20 deg/s maximum rotation speed plus a 100 ms ESP FTT, giving a 113 ms combined reaction budget and speed-dependent yaw-rate change limits below 5 deg/s under 50 km/h and below 3 deg/s above 50 km/h ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26; [D2 web evidence §2](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). Those numbers are advisory context for D2 `G11` per-goal FTTI, not normative front-SBW limits; the 10–20 ms / 20–50 ms budgets in this dossier are *(illustrative)*.
- **`0x27` and `0x29` are different UDS security mechanisms.** ISO 14229-1:2026 retains `0x27` SecurityAccess based on seed/key challenge-response while defining `0x29` Authentication with certificate-based, role-scoped authentication and `0x29` subfunctions for certificate transfer and verification (see [ISO 14229-1:2026](https://www.iso.org/standard/86449.html), accessed 2026-12-26). A dossier must state which mechanism gates which diagnostic role; conflating them hides TARA gaps on a steering actuator where unauthenticated `0x2E` / `0x31` calibration and angle-learn writes are a direct safety threat.
- **ASIL decomposition depends on physical independence, not diagram separation.** ISO 26262-9:2018 Clause 5.4.9 / Table 1 permits `B(D)+B(D)` decomposition for ASIL D, while Clause 7 dependent-failure analysis and ISO 26262-5 hardware targets (public summaries: PMHF < 10 FIT / 10^-8/h, SPFM >= 99 %, LFM >= 90 %) require demonstrated independence ([ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26). Shared 12 V feed, shared crystal, shared connector, shared coolant loop or identical firmware on both channels invalidates the decomposition; D2 `G11` packaging-independence analysis is therefore a prerequisite for any `B(D)+B(D)` claim.
- **SOTIF and security are adjacent but non-substitutable.** ISO 21448:2022 covers functional insufficiencies without E/E faults (perception limits, triggering conditions, foreseeable misuse, mode confusion) and excludes random E/E faults handled by ISO 26262 and malicious attacks handled by ISO/SAE 21434 ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26). `ECU-CH-SBW` is the ISO 26262 actuator item, but any `ECU-CH-CA` / `ECU-AD-CTRL` lateral request entering it requires ODD/confidence ramp-out (`REQ-SBW-SAF-004`) plus E2E/SecOC (`REQ-SBW-SEC-002`).
- **Fallback to `ECU-CH-EPS` is a variant-dependent architecture option, not a universal mechanical linkage.** The audit adds `ECU-CH-SBW` precisely because `ECU-CH-EPS` owns the mechanically coupled assist path. The fallback in this dossier assumes a clutched backup column and `ECU-CH-EPS` on `SAFETY-ISLAND` in `VAR-PSUV-001` *(assumption)*; pure steer-by-wire variants without a backup column must satisfy UN R79 5.3.3 energy-reserve and minimum-risk manoeuvre obligations instead, and this distinction must be settled at item definition before HARA sign-off.
- **Web-search rate limit disclosure.** Primary-source retrieval for this dossier used `ctx_index` fallback on the indexed AUTOSAR E2E specification, EP2999614A1 and MDPI 4WS study after `websearch` returned HTTP 429 / keyless-access errors; regulatory numeric claims are consistent with the project's [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md) and [EPS dossier](./ecu-ch-eps.md) records accessed 2026-12-26.

## References

1. UN Regulation No. 79 — Uniform provisions concerning the approval of vehicles with regard to steering equipment, 04 series consolidated [EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng) and [EUR-Lex PDF](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng/pdf) (5.3.1–5.3.3, 5.4.1–5.4.2, 6.2.6, Annex 4 ASE; Supplement 6 in force 2025-10) — accessed 2026-12-26.
2. UN Regulation No. 79 — 03 series baseline [UNECE R079r3e](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R079r3e.pdf), 04 series [UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf) and [R079r5am6e](https://unece.org/sites/default/files/2025-03/R079r5am6e.pdf) — accessed 2026-12-26.
3. UNECE WP.29 ECE-TRANS/WP.29/2025/62 — Proposal for Supplement 8 to the 04 series of UN R79 (electrical storage energy management and warning signals) — [unece.org PDF](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf) — accessed 2026-12-26.
4. NHTSA / Volpe DOT HS 812 576 (2018) — Functional Safety Assessment of a Generic Steer-by-Wire Steering System With Active Steering and Four-Wheel Steering Features (ASIL D goals, 81 FSRs, 145 candidate DTCs) — [nhtsa.gov PDF](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) — accessed 2026-12-26.
5. ISO 26262-3:2018 / ISO 26262-5:2018 / ISO 26262-9:2018 — HARA and safety goals, hardware safety mechanisms and PMHF/SPFM/LFM, ASIL decomposition (Clause 5.4.9 / Table 1) and dependent failures (Clause 7) — [iso.org Part 3](https://www.iso.org/standard/68385.html), [Part 5](https://www.iso.org/standard/68387.html), [Part 5 ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), [Part 9](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
6. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf) — accessed 2026-12-26.
7. ISO 14229-1:2026 — Road vehicles, Unified diagnostic services (UDS), `0x27` SecurityAccess versus `0x29` Authentication — [iso.org](https://www.iso.org/standard/86449.html) — accessed 2026-12-26.
8. AUTOSAR — E2E Protocol Specification R22-11, CP E2E Library, E2E Transformer and SecOC — [AUTOSAR E2E PRS](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), [CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [CP SWS E2ETransformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) — accessed 2026-12-26.
9. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html); UNECE UN R155 [2025/5], UN R156 01 series (in force 2026-06-04) — [UNECE vehicle regulations](https://unece.org/transport/vehicle-regulations), [UN R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
10. EP2999614A1 — Method of controlling a maximum steering angle of a rear wheel of a vehicle (13 ms actuator FTT at 20 deg/s, 100 ms ESP FTT, 113 ms combined, speed-dependent yaw-rate limits) — [patents.google.com](https://patents.google.com/patent/EP2999614A1/en) — accessed 2026-12-26.
11. MDPI Energies 2021, 14(19), 6306 — coordinated 4WS / AFS / RWS / ESC yaw-moment control study (advisory angle envelope context) — [mdpi.com](https://www.mdpi.com/1996-1073/14/19/6306) — accessed 2026-12-26.
12. Repository baselines — [Discovery audit §2–§3](../audits/missing-ecu-discovery.md), [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 domain derivation](../domains/02-chassis-braking-dynamics.md), [D2 web evidence](../web-evidence/02-chassis-braking-dynamics.md), [D2 EPS dossier](./ecu-ch-eps.md), [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) — accessed 2026-12-26.

## Gaps and Calibration Ledger

- OEM HARA, item definition, safety goals `SG-CH-SBW-01/02`, ASIL-D classification, per-goal FTTI (10–20 ms / 20–50 ms) and `B(D)+B(D)` independence claims are *(illustrative)* / *(assumption)* pending OEM sign-off and DFA.
- Backup-column availability and `ECU-CH-EPS` on `SAFETY-ISLAND` fallback clutch/heartbeat architecture are *(assumption)*; pure SBW variants must instead prove UN R79 5.3.3 energy-reserve and minimum-risk behaviour.
- All DTC hex codes beyond the baseline families `C0460`/`U0100`/`U0121`, E2E Data IDs, SecOC freshness values, calibration thresholds (hand-demand divergence 2 deg / 0.8 Nm / 20 ms, resolver divergence, inverter current window, thermal derate at 105 C, SOTIF ramp-out rate, fallback handshake 20 ms), peak phase current 60–90 A, supply windows 9–16 V / 6 V dip and CPU/memory budgets are *(illustrative)* / *(assumption)*.
- Exact E2E profile assignment per PDU (P04 vs P05), `0x27` vs `0x29` role matrix per diagnostic service, DoIP gateway routing, RXSWIN DID numbers, 24 V van qualification and UN R79 Supplement 8 adoption status require system-level integration agreement with the D2 domain owner and regional type-approval authority.
- The SWE.4 C snippet is an illustrative MISRA/CERT-oriented pattern, not production-certified code; `ISO 14229-1:2026` and `NHTSA DOT HS 812 576` URLs were carried from the project's 2026-12-26 evidence baseline because live web fetch returned 403 / 429 during this session.

