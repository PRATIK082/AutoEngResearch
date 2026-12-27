# ECU-CH-RWS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-rws.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-rws.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-CH-RWS` is the ASIL-D rear-axle steering actuator controller hosted `EDGE-LOCAL` on the rear axle. It receives speed-dependent rear angle requests from `ECU-CH-VDC` / `ECU-CH-ESC` (the ESP stability coordinator), enforces a **hazard-derived, speed-dependent angle envelope** that keeps total system fault-tolerant time within the ASIL-D reaction budget, drives a dual-string electromechanical rear rack with redundant angle feedback, and commands a passive-safe neutral rear angle on any plausibility, E2E or actuator fault.

**Working concept in one sentence:** validate VDC/ESP angle request and rear-rack dual angle sensors -> clip to speed- and FTT-derived rear angle/rate limits -> close position/current loops on the rear actuator -> monitor yaw-rate residual and end-stops inside the **113 ms combined FTTI** -> return to neutral rear angle and warn on fault.

Primary normative and design anchors:
- **UN R79 (consolidated 2025/3) Annex 4 Auxiliary Steering Equipment (ASE):** failure must not cause a sudden significant change in vehicle behaviour; verified by a **100 m radius circular test at 80 km/h** for M1/N1 plus a manufacturer-defined transient test, with warnings on control cut-off, energy supply failure and external wiring break; power-assisted steering M1 effort limits **15 daN intact / 30 daN failed**, and **24 / 25 figure-of-eight** manoeuvres (40 m loop at 10 km/h) for control-energy / energy-transmission failure ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md)).
- **Hazard-derived FTTI (G-11):** a published ASIL-D rear-wheel-steering angle-limit method ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en), accessed 2026-12-26) states an RWS actuator **FTT of 13 ms** *(patent text: "for a 20% maximum RWS actuator rotation speed"; the D2 web-evidence reads 20 deg/s)* plus a **minimum 100 ms ESP FTT**, giving a **113 ms combined threshold** within which a fault must be detected and rear wheel turning stopped for ASIL-D at sufficiently low speed. The method uses a lateral-acceleration safety metric of **0.13 g** and characteristic velocity **130 km/h** to derive the speed-dependent angle limit; the D2 web-evidence records yaw-rate change bounds **< 5 deg/s below 50 km/h and < 3 deg/s above 50 km/h** *(assumption from cited design example)*. This concrete 113 ms + 100 ms decomposition replaces any blanket 10–20 ms chassis FTTI for RWS.

### 1.1 Host, SoC, stack, envelope and variant applicability

| Attribute | Value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-CH-RWS` — Rear-Wheel Steering Controller | Master catalogue §3 `WEB-B` |
| Host | `EDGE-LOCAL`, rear-axle dedicated ECU with local power stage and dual angle sensors; `ECU-CH-VDC` / ESP retains stability authority | Master catalogue §3; D2 `G1`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) |
| SoC class | AURIX TC3x-class 32-bit safety MCU with lockstep core pair, hardware safety monitor, resolver/angle-sensor interfaces and HSM *(illustrative selection, not a mandated part)* | Master catalogue §3 |
| Stack | AUTOSAR CP R24-11/R23-11: OSEK/AUTOSAR OS with timing protection, COM/CAN FD, E2E Profile 5 (angle request/feedback) and Profile 4 (VDC/ADAS safety channel), Dem/Dcm, FiM, NvM, WdgM, Csm/SecOC | Protocol §2; [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Safety target | ASIL-D *(illustrative pending OEM HARA)*; `SG-CH-02` prevent unintended yaw torque / loss of directional stability; item-level target PMHF < 10 FIT (10^-8/h), SPFM >= 99 %, LFM >= 90 % *(ASIL-D reference targets)* | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| FTTI / cycle | **Hazard-derived and source-backed:** actuator FTT **13 ms** + ESP FTT **100 ms** = **113 ms** combined ASIL-D reaction threshold ([EP2999614A1](https://patents.google.com/patent/EP2999614A1/en)); allocate FDTI/FRTI across VDC, CAN FD and actuator; 2–5 ms angle control and 5–10 ms plausibility supervision *(illustrative)* | [web-evidence G11](../web-evidence/02-chassis-braking-dynamics.md), [ISO 26262-4:2018 6.4.2](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf), accessed 2026-12-26 |
| Power envelope | 12 V nominal LV supply; 9–16 V full performance *(assumption)*; cold-crank dip to 6 V *(illustrative)*; fed from `PWR-LV-CRITICAL` independent of comfort shedding; actuator peak current 30–60 A *(illustrative)*; passive return-to-neutral without power *(assumption dependent on mechanical design)* | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; ISO 16750 / LV 124 qualification target |
| Thermal envelope | -40 to +125 C junction-grade semiconductor *(assumption)*; -40 to +85 C operating ambient; PMSM/inverter derate above 105 C board temperature *(illustrative)*; derate must preserve return-to-neutral capability | `REQ-CH-ENV-004` |
| Compute / memory budget | ~20–30 % CPU at 2–5 ms position loop, 512 KB–1 MB Flash, 128–256 KB RAM, 32 KB NvM angle-limit calibration and freeze frames *(illustrative)* | *(illustrative)* |
| Variant applicability | `VAR-PSUV-001` (premium SDV/ADS): full ±2.9° to ±5° high-speed rear steer envelope and up to ±10° low-speed manoeuvring variant *(illustrative from cited studies)* with SOTIF ODD gating; `VAR-CEV-001`: yaw-authority coordination with dual-motor eAxle torque vectoring; `VAR-CVAN-001`: RWS disabled or bounded-to-zero on heavy derivative *(assumption)* | `REQ-CH-VAR-001..004`; [web-evidence §1.3](../web-evidence/02-chassis-braking-dynamics.md) |

### 1.2 Placement gate G1–G5 decision

| Gate | Criterion | Verdict for `ECU-CH-RWS` | Consequence |
|---|---|---|---|
| `G1` | ASIL-D, hazard-derived FTTI < 20 ms locally (13 ms actuator FTT), fail-safe rear-angle actuator loop | **PASS — binding** | Retain `EDGE-LOCAL` rear-axle ECU; no ZCU/HPC in the rear-angle closed loop |
| `G2` | Regional rear I/O, high current local power switching | Secondary | Local rear-rack inverter and dual angle sensors stay on the RWS board |
| `G3` | Cross-zone fusion, optimisation, ADAS planning | Delegated | `ECU-CH-VDC` / ESP computes stability demand and 100 ms FTT safety evaluator |
| `G4` | Safety redundancy / variant portability | Conditional | Dual independent angle channels, dual-inverted drive enable, independent critical rail |
| `G5` | Certified legacy algorithm reuse | Not applicable | Rear-angle limiter and passive-neutral behaviour derived from UN R79 and [EP2999614A1](https://patents.google.com/patent/EP2999614A1/en) |

```mermaid
flowchart TD
  START["Candidate function RWS rear axle steering"] --> G1{"G1 ASIL D and 13 ms actuator FTT"}
  G1 -->|"YES"| EDGE["Retain EDGE LOCAL rear axle ECU"]
  G1 -->|"NO"| G2{"G2 regional rear I O"}
  G2 -->|"YES"| ZCU["Host in ZCU RR"]
  G2 -->|"NO"| G3{"G3 cross zone fusion"}
  G3 -->|"YES"| HPC["HPC planning only"]
  EDGE --> G4{"G4 dual sensors and critical rail"}
  G4 -->|"YES"| DUAL["Add dual angle channels and dual inverted enable"]
  G4 -->|"NO"| SINGLE["Single channel with external ESP supervision"]
  DUAL --> G5{"G5 certified legacy reuse"}
  SINGLE --> G5
  G5 -->|"YES"| REUSE["Reuse certified limiter under signed coding"]
  G5 -->|"NO"| KEEP["Keep ECU CH RWS dedicated limiter"]
```

```mermaid
flowchart LR
  subgraph INP["Stability demand and sensing"]
    VDC["ECU CH VDC and ESP angle request"]
    SAS["Front steering angle and wheel speed"]
    IMU["IMU yaw rate and lateral accel"]
    A1["Rear angle sensor channel 1"]
    A2["Rear angle sensor channel 2"]
  end
  subgraph ECU["ECU CH RWS ASIL D EDGE LOCAL"]
    LIM["SWC CH RWS LIM speed and FTT envelope"]
    CTRL["SWC CH RWS CTRL position and current loop"]
    PLAUS["SWC CH RWS PLAUS dual angle and yaw monitor"]
    DIA["SWC CH RWS DIA E2E diagnostics and calibration"]
    RTE["AUTOSAR CP RTE and E2E Transformer"]
  end
  subgraph ACT["Rear steering actuator"]
    INV["PMSM inverter and motor"]
    RACK["Rear steering rack and mechanical return"]
    END["End stop and current sensors"]
  end
  VDC -->|"CAN FD E2E P04 and SecOC"| DIA
  SAS -->|"CAN FD E2E P05"| DIA
  IMU -->|"CAN FD E2E P04"| DIA
  DIA --> RTE
  RTE --> LIM
  RTE --> PLAUS
  LIM -->|"Clipped rear angle target"| CTRL
  PLAUS -->|"Plausibility and yaw residual"| CTRL
  CTRL -->|"Guarded torque and current request"| INV
  INV --> RACK
  A1 --> PLAUS
  A2 --> PLAUS
  END --> CTRL
  RACK -->|"Dual angle feedback"| PLAUS
  PLAUS -->|"Neutral return and warning"| DIA
```

---
