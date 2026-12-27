# ECU-CH-HSA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-hsa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-hsa.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-HSA` is the ASIL-D hill-launch supervision function that prevents uncontrolled rearward rollback when a driver transitions from a standstill on an inclined road from the service brake to the drive pedal. It is a **functional vECU** in the 153-ID catalogue: production passenger cars normally implement hill-hold inside the consolidated `ECU-CH-EBCM` / `ECU-CH-ESC` hydraulic modulator rather than as a discrete metal box ([web-evidence §1.1 and G1](../web-evidence/02-chassis-braking-dynamics.md), accessed 2026-12-26). The canonical ID is retained for V-Model traceability of the grade-estimate, hold-arbitration and launch-release safety requirements.

**Working concept in one sentence:** sense grade, standstill and brake/drive demand -> decide hold eligibility -> command ESC/EBCM hydraulic pressure hold while the brake pedal is released -> release progressively once drive torque exceeds the grade-dependent launch hysteresis, or immediately release fail-safe on any plausibility or E2E fault so that brake-drive fighting and unintended hold never persist.

Regulatory anchor: parking brake hold on a **20 % gradient** (up and down) per UN R13-H Annex 3, and Type-0 service braking **6.43 m/s²** with worst-axle response **<= 0.6 s** ([EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26); HSA itself is a comfort/safety launch function whose acceptance criterion is bounded rollback *(illustrative 0.05 m on 20 % grade from `REQ-CH-FUN-003`)* and absence of drive/brake conflict. Functional-safety classification is ASIL-D *(illustrative pending OEM HARA)* because an unintended persistent hold can produce unintended deceleration or loss of drivability, and an unintended early release on a steep gradient creates a rollback hazard.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-HSA` — Hill Start Assist ECU | Master catalogue §3 `USER-19` |
| Host | `EDGE-LOCAL`, functionally merged into `SAFETY-ISLAND` `ECU-CH-ESC` / `ECU-CH-EBCM` hydraulic modulator; no ZCU or HPC in the hold/release loop | Master catalogue §3; D2 `G1`, `G5`; [web-evidence G1](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS, COM/CAN FD, E2E Profile 5 (pedal, grade, wheel-speed PDUs), Profile 4 for high-integrity IMU/ADAS PDUs, Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC, HSM secure boot | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative)*, Safety Goal `SG-CH-01/02` inherited from D2 HARA; item-level random hardware target PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % *(ASIL-D reference targets, OEM HARA pending)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-5-2018.pdf), accessed 2026-12-26; `REQ-CH-SAF-001` |
| FTTI / cycle | **Hazard-derived** FTTI, not a blanket 20 ms: unintended-hold / rollback FTTI budgeted from grade, vehicle mass and driveline response *(illustrative 40–80 ms)*, with FDTI/FRTI split and ESC hydraulic build <= 0.6 s (sourced UN R13-H); 10 ms HSA supervision cycle and 2–5 ms ESC pressure loop *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), [EUR-Lex 42026X0502](https://eur-lex.europa.eu/eli/reg/2026/502/oj/eng), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; fed from `PWR-LV-CRITICAL` independent of comfort shedding; HSA hold never inhibits the direct pedal-to-hydraulic fallback path | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient with derate above 105 C board temperature *(illustrative)* | `REQ-CH-ENV-004` |
| Compute / memory budget | ~8–12 % CPU in the merged ESC/EBCM task set, 128–256 KB Flash, 32–64 KB RAM, 8 KB NvM calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): grade-dependent launch torque from `ECU-PT-VCU` / `ECU-PT-EAXLE` with regen-to-friction blend; `VAR-PSUV-001`: ADS/MRM standstill hold requests gated by `ECU-CH-VDC`; `VAR-CVAN-001`: heavy derivative with 20 % grade and trailer-mass hysteresis *(assumption)*; all variants merge HSA into `ECU-CH-EBCM` while preserving `ECU-CH-HSA` IDs and `Implements` traces | `REQ-CH-VAR-001..004`; D2 §6 consolidation note |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-HSA` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI and direct hydraulic hold actuator loop | **PASS — binding** | Retain `EDGE-LOCAL` inside `SAFETY-ISLAND` `ECU-CH-ESC`/`ECU-CH-EBCM`; no ZCU/Ethernet dependency |
| `G2` | Regional I/O, high channel count, local power switching | Not primary (hydraulic valves local to brake ECU) | No separate zonal HSA box |
| `G3` | Cross-zone fusion, optimisation, OTA orchestration | Delegated | `ECU-CH-VDC` supplies grade-aware stability envelope; HSA executes |
| `G4` | Safety redundancy / variant portability | Conditional | Independent `PWR-LV-CRITICAL` feed and dual-inverted hold-enable storage |
| `G5` | Certified legacy ABS/ESC/HSA algorithm reuse | **PASS — packaging merge** | Merge into `ECU-CH-EBCM` with signed variant coding; never drop ASIL-D DTC ownership |

```mermaid
flowchart TD
  START["Candidate function HSA hill launch hold"] --> G1{"G1 ASIL D and hydraulic loop"}
  G1 -->|"YES"| ISLAND["Retain EDGE LOCAL SAFETY ISLAND"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC supervisor only"]
  ISLAND --> G4{"G4 redundancy or variant portability"}
  G4 -->|"YES"| IND["Add independent critical rail and dual inverted enable"]
  G4 -->|"NO"| DED["Dedicated single island ECU"]
  IND --> G5{"G5 certified legacy algorithm reuse"}
  DED --> G5
  G5 -->|"YES"| EBCM["Package merge into ECU CH EBCM keeping ASIL D traces"]
  G5 -->|"NO"| KEEP["Keep ECU CH HSA functional ID"]
```

```mermaid
flowchart LR
  subgraph SENS["Sensors and demand inputs"]
    WSS["4 wheel speed sensors from ESC"]
    IMU["IMU longitudinal accel and pitch"]
    PED["ECU CH PED dual brake demand"]
    VCU["ECU PT VCU drive torque actual"]
    VDC["ECU CH VDC stability and grade envelope"]
    SW["Driver park and drive selector"]
  end
  subgraph ECU["ECU CH HSA ASIL D functional island"]
    GRADE["SWC CH HSA GRADE"]
    HOLD["SWC CH HSA HOLD"]
    REL["SWC CH HSA REL"]
    DIA["SWC CH HSA DIA"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Hydraulic modulator shared with ESC"]
    VALVES["Inlet and outlet solenoid valves"]
    PRESS["Wheel circuit pressure sensors"]
  end
  WSS -->|"E2E P05 internal"| DIA
  IMU -->|"E2E P04 internal"| DIA
  PED -->|"Dual demand E2E P05"| DIA
  VCU -->|"Drive torque E2E P05"| DIA
  VDC -->|"Grade and launch authority E2E P04"| DIA
  SW --> DIA
  DIA --> RTE
  RTE --> GRADE
  RTE --> REL
  GRADE -->|"Grade pct standstill and mass estimate"| HOLD
  REL -->|"Launch torque release hysteresis"| HOLD
  DIA -->|"Plausibility and E2E verdict"| HOLD
  HOLD -->|"Guarded hold pressure request"| VALVES
  PRESS -->|"Pressure feedback"| GRADE
  PRESS -->|"Pressure feedback"| HOLD
  HOLD -->|"Hold state and warning"| DIA
```

---
