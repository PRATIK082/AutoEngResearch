# ECU-CH-CA Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ca.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ca.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-CA` is the collision-avoidance prediction and minimum-risk-manoeuvre (MRM) supervision function hosted on `HPC-ADAS` with an independent ASIL-D safety evaluator on the adjacent `SAFETY-ISLAND` (`ECU-AD-CA` redundant channel in the master catalogue). It fuses perception object tracks, ego motion and map/ODD state; predicts time-to-collision and conflict trajectories; computes an AEB deceleration request (`CA_AEB_DecelReq`, m/s²) and, where permitted, an MRM steering/path request (`CA_MRM_SteerReq`, deg); and publishes them **only through the `ECU-CH-VDC` plausibility and authority gate** to `ECU-CH-BBW` / `ECU-CH-ESC` / `ECU-CH-EPS`. It never commands calipers or steering actuators directly (`REQ-CH-FUN-004`). Regulatory and safety baselines are **ISO 21448:2022 (SOTIF)** for hazardous behaviour without E/E faults ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), **UN R152** AEB performance, and **UN R13-H Annex 9 Part A / FMVSS 126 S5.1.3** on the actuator side ([EUR-Lex 42015X1222](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX%3A42015X1222%2801%29), [eCFR 49 CFR 571.126](https://www.ecfr.gov/current/title-49/section-571.126), accessed 2026-12-26).

**FFI / ASIL decomposition caveat (D2 gap `G8`):** Adaptive Platform compute on `HPC-ADAS` is an SEooC; ISO 26262-6:2018 7.4.8 and ISO 26262-9:2018 Clause 6 / Table 1 constrain mixed-ASIL software and decomposition. A QM/D or `C(D)` prediction pipeline on the HPC plus an independent safety evaluator on the `SAFETY-ISLAND` may claim `C(D)+A(D)`, `B(D)+B(D)` or `D(D)+QM(D)` **only with proven independence and dependent-failure analysis**; otherwise the full original ASIL D is inherited by both elements. AUTOSAR E2E is **detection-only** and its Profile 4/5 assumptions cover periodic or semi-periodic traffic; event-triggered DDS alone is insufficient for the safety channel — periodic E2E P04 frames plus consumer timeout and MaxDeltaCounter are mandatory ([AUTOSAR E2E Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26).

**Working concept in one sentence:** fuse perception and ODD -> predict conflict and assess SOTIF confidence -> compute bounded AEB/MRM request on the safety evaluator -> publish periodic E2E P04 + SecOC frames through `ECU-CH-VDC` authority gate -> cancel on ODD/confidence loss or timeout while never removing driver braking.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-CA` — Collision Avoidance ECU | Master catalogue §3 `USER-18` |
| Host | `HPC-ADAS` — ADAS SoC + physically separate `SAFETY-ISLAND` safety evaluator; `ECU-AD-CA` is the redundant safety channel | Master catalogue §3; D2 `G3`, `G4`, `G8` |
| SoC class | ADAS SoC (NPU/DSP for prediction) plus lockstep safety MCU with HSM and CAN FD / 100/1000BASE-T1 interfaces *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR Adaptive Platform R24-11 (`ara::com` DDS / SOME/IP, `ara::log`, `ara::iam`, gPTP) for planning + AUTOSAR CP R24-11 on safety island (E2E P04 + SecOC, Dem/Dcm/FiM/NvM/WdgM/Csm), MACsec on Ethernet safety status | Protocol §2; [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 |
| Safety target | `SG-CH-02` prevent unintended yaw torque / unintended deceleration; `SG-CH-06`: avoid or mitigate collision within ODD without false-positive hazardous braking *(OEM HARA / SOTIF pending)*; ASIL-D + ISO 21448:2022; hardware reference targets PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % on the island | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26; `REQ-CH-SAF-004` |
| FTTI / cycle | 50 ms prediction / MRM cycle *(illustrative — D2 §6)*; <= 100 ms *(illustrative)* heartbeat loss cancels ADAS intervention (`REQ-CH-IF-004`); end-to-end perception-to-brake FTTI 100–150 ms *(illustrative, HARA pending)* | `REQ-CH-PERF-003`, `REQ-CH-IF-004`, D2 `G11` |
| Power envelope | HPC redundant power domains with independent safety-island rail from `PWR-LV-CRITICAL`; one eFuse trip shall not remove both prediction and safety evaluation; safe-state output defaults to request cancellation | `REQ-CH-ENV-003`, `REQ-CH-SEC-003` |
| Thermal envelope | -40 to +125 C junction-grade safety MCU *(assumption)*; ADAS SoC thermal derate reduces ODD rather than issuing unvalidated requests *(assumption)* | `REQ-CH-ENV-004` |
| Compute / memory budget | ADAS SoC budget owned by `HPC-ADAS`; safety island 20–35 % CPU at 10–20 ms guard task, 2–4 MB Flash, 256–512 KB RAM *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-CEV-001` (BEV): AEB deceleration coordinated with regen-to-friction blend through `ECU-CH-VDC`; `VAR-PSUV-001` (premium SDV/ADS): full MRM and SOTIF ODD supervision with `ECU-AD-CA` independent channel; `VAR-CVAN-001` (commercial van): UN R13 Annex 21 directional/roll-over stability envelope on actuator side *(assumption)* | `REQ-CH-VAR-001..004`; D2 §6 |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-CA` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms, fail-silent actuator loop | Safety evaluator **PASS**; HPC prediction delegated | Independent ASIL-D safety evaluator lives on `SAFETY-ISLAND`, never on zonal QM compute |
| `G2` | Regional I/O, high channel count, local power switching | Not primary | Physical actuator I/O stays on `SAFETY-ISLAND` brake/steering ECUs |
| `G3` | Cross-zone fusion, ADAS optimisation, OTA orchestration | **PASS — binding** | Prediction, ODD and MRM planning on `HPC-ADAS`; final actuation gate in D2 `ECU-CH-VDC` |
| `G4` | Safety redundancy / variant portability | **PASS — binding** | `ECU-AD-CA` redundant channel, independent rail/clock and periodic E2E P04 + SecOC channel |
| `G5` | Certified legacy algorithm reuse | Conditional | Reuse certified prediction library only with signed ODD binding and SOTIF scenario evidence |

```mermaid
flowchart TD
  START["Candidate function collision avoidance prediction and MRM"] --> G1{"G1 ASIL D or FTTI under 20 ms"}
  G1 -->|"YES"| ISLAND["Assign safety evaluator to SAFETY ISLAND"]
  G1 -->|"NO"| G2{"G2 regional high count I O"}
  G2 -->|"YES"| ZCU["Host in ZCU partition"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC ADAS prediction MRM planning"]
  ISLAND --> G4{"G4 independent safety channel and FFI"}
  ZCU --> G4
  HPC --> G4
  G4 -->|"YES"| RED["Add ECU AD CA independent rail clock E2E P04 SecOC"]
  G4 -->|"NO"| REJECT["Reject mixed ASIL claim inherit highest ASIL"]
  RED --> G5{"G5 certified prediction reuse"}
  REJECT --> G5
  G5 -->|"YES"| SIGNED["Signed ODD binding and SOTIF scenario evidence"]
  G5 -->|"NO"| GATE["VDC authority gate remains final actuation boundary"]
```

```mermaid
flowchart LR
  subgraph PER["Perception and ODD inputs"]
    SENS["ADAS sensors fusion objects and lanes"]
    EGO["Ego motion IMU wheel speed and GNSS"]
    ODD["Map ODD and weather confidence"]
    FALL["ADS fallback and driver monitoring status"]
  end
  subgraph HPC["HPC ADAS AUTOSAR AP and SAFETY ISLAND"]
    PRED["SWC CH CA PRED"]
    MRM["SWC CH CA MRM"]
    REQ["SWC CH CA REQ"]
    SOTIF["SWC CH CA SOTIF"]
    GUARD["Independent safety evaluator and E2E P04 SecOC"]
    DDS["ara com DDS SOME/IP planning"]
    CAN["CAN FD periodic safety channel"]
  end
  subgraph ACT["D2 authority gate and actuators"]
    VDC["ECU CH VDC plausibility and authority gate"]
    BBW["ECU CH BBW and ECU CH ESC"]
    EPS["ECU CH EPS"]
  end
  SENS --> PRED
  EGO --> PRED
  ODD --> SOTIF
  FALL --> MRM
  PRED <--> DDS
  MRM <--> DDS
  DDS --> SOTIF
  SOTIF --> GUARD
  GUARD --> REQ
  REQ -->|"Periodic E2E P04 plus SecOC"| CAN
  CAN -->|"CA_AEB_DecelReq and CA_MRM_SteerReq"| VDC
  VDC --> BBW
  VDC --> EPS
  VDC -->|"Execution status and abort"| GUARD
```

```mermaid
flowchart LR
  subgraph AP["HPC ADAS QM or C(D) planning partition"]
    PLAN["Prediction and trajectory planning"]
    CONF["Perception confidence and ODD monitor"]
  end
  subgraph ISLAND["SAFETY ISLAND independent ASIL D partition"]
    EVAL["Independent safety evaluator"]
    GATE["Dual inverted request enable and periodic E2E P04 SecOC"]
    WDG["Cross partition watchdog and FFI monitor"]
  end
  subgraph D2["D2 final authority"]
    VDC["ECU CH VDC arbiter"]
    BRAKE["ECU CH BBW and ESC"]
    STEER["ECU CH EPS"]
  end
  PLAN -->|"Bounded request and confidence vector"| EVAL
  CONF -->|"ODD status"| EVAL
  WDG --> EVAL
  EVAL --> GATE
  GATE -->|"Periodic protected frames consumer timeout"| VDC
  VDC --> BRAKE
  VDC --> STEER
  EVAL -->|"Cancel on ODD or confidence loss"| GATE
```

---
