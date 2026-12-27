# ECU-CH-SBW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-sbw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-sbw.md).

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
